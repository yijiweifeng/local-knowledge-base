//! 批量操作编排层（Electron src/main/bulk-manager.ts 对等移植）：
//! 单任务约束（runId 占用凭据）+ 异步执行 + bulk-progress 推送 + 取消/退出处置。
//! core 执行在 kb_core::bulk（BulkService/ExportService）；本层只做校验、编排、推送。
//!
//! 设计 1.3（4）：bulk:start 立即返回 { runId, total }，执行在后台线程；
//! 终态（completed/cancelled/failed）经 bulk-progress 推送并附 result。
//! 单任务约束（UNCLEAR 5）：start 与 undo 共用同一 current 占用，互斥。

use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::thread;

use serde::Deserialize;
use uuid::Uuid;

use kb_core::bulk::{
    BulkOutcome, BulkProgress, BulkResult, BulkRunContext, BulkService, BulkTagMode, BulkTrashCounts,
    ExportOptions, ExportService, ItemStatus, SnapshotRef,
};
use kb_core::error::CoreError;
use kb_core::history::HistoryService;
use kb_core::note_service::NoteService;
use kb_core::vault::VaultService;

/// 批量执行依赖（每次运行开始时重建 core 服务——kbRoot 切换后自动跟随，TS makeServices 同口径）
#[derive(Clone)]
pub struct BulkDeps {
    pub vault: VaultService,
    pub notes: Arc<NoteService>,
}

/// bulk:start 载荷（与 shared/ipc.ts BulkStartPayload 对齐）
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BulkStartPayload {
    pub operation: String,
    pub ids: Vec<String>,
    #[serde(default)]
    pub tags: Vec<String>,
    #[serde(default)]
    pub tag_mode: Option<String>,
    #[serde(default)]
    pub dir: Option<String>,
    #[serde(default)]
    pub include_media: Option<bool>,
}

/// bulk:undo 载荷（与 shared/ipc.ts BulkUndoPayload 对齐）
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BulkUndoPayload {
    pub operation: String,
    #[serde(default)]
    pub ids: Vec<String>,
    #[serde(default)]
    pub snapshots: Vec<SnapshotRef>,
}

/// 运行中的任务（单任务约束的占用凭据）
struct ActiveRun {
    run_id: String,
    #[allow(dead_code)]
    operation: String,
    cancel: Arc<AtomicBool>,
}

/// 批量操作管理器（app.manage 单例；Clone 共享同一 current 占用）
#[derive(Clone)]
pub struct BulkManager {
    current: Arc<Mutex<Option<ActiveRun>>>,
    push: Arc<dyn Fn(BulkProgress) + Send + Sync>,
}

impl BulkManager {
    pub fn new(push: impl Fn(BulkProgress) + Send + Sync + 'static) -> Self {
        BulkManager {
            current: Arc::new(Mutex::new(None)),
            push: Arc::new(push),
        }
    }

    /// 发起批量操作：校验载荷与单任务约束，登记运行后立即返回 (runId, total)。
    /// 校验失败抛中文 CoreError（经 IPC 信封透传渲染层）；执行在后台线程完成。
    pub fn start(&self, deps: BulkDeps, payload: BulkStartPayload) -> Result<(String, usize), CoreError> {
        let operation = payload.operation.clone();
        if !matches!(operation.as_str(), "trash" | "tag" | "restore" | "export") {
            return Err(CoreError::Validation("不支持的批量操作类型".into()));
        }
        if payload.ids.is_empty() {
            return Err(CoreError::Validation("请至少选择一条要操作的笔记".into()));
        }
        if operation == "tag" {
            let valid = payload.tags.iter().filter(|t| !t.trim().is_empty()).count();
            if valid == 0 {
                return Err(CoreError::Validation("请至少填写或选择一个标签".into()));
            }
            if payload.tag_mode.as_deref() != Some("add") && payload.tag_mode.as_deref() != Some("remove") {
                return Err(CoreError::Validation("打标模式无效".into()));
            }
        }
        if operation == "export" {
            let dir = payload.dir.as_deref().unwrap_or("").trim();
            if dir.is_empty() {
                return Err(CoreError::Validation("请先选择导出目录".into()));
            }
        }
        // 单任务约束（同一时刻仅一个批量任务）：检查与登记在同一把锁内完成
        let run_id = Uuid::new_v4().to_string();
        let cancel = Arc::new(AtomicBool::new(false));
        {
            let mut cur = self.current.lock().unwrap();
            if cur.is_some() {
                return Err(CoreError::Validation("已有批量操作正在进行".into()));
            }
            *cur = Some(ActiveRun {
                run_id: run_id.clone(),
                operation: operation.clone(),
                cancel: cancel.clone(),
            });
        }
        let total = payload.ids.len();
        let push = self.push.clone();
        let current = self.current.clone();
        // 执行不阻塞命令返回；run_task 内部已捕获全部异常并推送终态
        let run_id_thread = run_id.clone();
        thread::spawn(move || {
            run_task(deps, payload, operation, run_id_thread, total, cancel, push, current);
        });
        Ok((run_id, total))
    }

    /// 取消运行：runId 不匹配或无运行时为空操作（幂等）；进行中那条完成或放弃后不再开始下一条
    pub fn cancel(&self, run_id: &str) {
        let cur = self.current.lock().unwrap();
        if let Some(active) = cur.as_ref() {
            if active.run_id == run_id {
                active.cancel.store(true, Ordering::SeqCst);
            }
        }
    }

    /// 运行态只读查询（自动备份避让门2 判定；与 current 单任务占用语义同源）
    /// 阶段 4 批 4（一键备份）接入 BackupScheduler 时使用——当前仅导出未消费
    #[allow(dead_code)]
    pub fn is_busy(&self) -> bool {
        self.current.lock().unwrap().is_some()
    }

    /// 应用退出前处置（与 MCP stop_immediate 并列）：取消进行中任务
    pub fn dispose(&self) {
        let active = self.current.lock().unwrap().take();
        if let Some(a) = active {
            a.cancel.store(true, Ordering::SeqCst);
        }
    }

    /// 回收站计数（清空回收站确认弹窗用）：无任务约束的只读查询，经 BulkService 直查
    pub fn trash_counts(deps: &BulkDeps) -> BulkTrashCounts {
        let bulk = BulkService::new(deps.vault.clone(), deps.notes.clone(), None);
        bulk.trash_counts()
    }

    /// 发起批量撤销：trash 撤销 = 逐 id 经既有 restore 移回活跃区；
    /// tag 撤销 = 以 snapshots 为准逐 ref 经 HistoryService.restore 还原。
    /// 终态口径与既有批量任务完全一致（operation: 'undo' 经 bulk-progress 推送）。
    pub fn undo(&self, deps: BulkDeps, payload: BulkUndoPayload) -> Result<(String, usize), CoreError> {
        let operation = payload.operation.clone();
        if operation != "trash" && operation != "tag" {
            return Err(CoreError::Validation("不支持的撤销操作类型".into()));
        }
        let ids: Vec<String> = payload.ids.iter().filter(|id| !id.is_empty()).cloned().collect();
        let snapshots: Vec<SnapshotRef> = payload.snapshots.iter().filter(|s| !s.id.is_empty()).cloned().collect();
        if operation == "trash" && ids.is_empty() {
            return Err(CoreError::Validation("没有可撤销的笔记".into()));
        }
        if operation == "tag" && snapshots.is_empty() {
            return Err(CoreError::Validation("任务前快照缺失，无法撤销".into()));
        }
        // 单任务约束（与 start 同一 current 占用——撤销与批量任务互斥）
        let run_id = Uuid::new_v4().to_string();
        let cancel = Arc::new(AtomicBool::new(false));
        let total = if operation == "tag" { snapshots.len() } else { ids.len() };
        {
            let mut cur = self.current.lock().unwrap();
            if cur.is_some() {
                return Err(CoreError::Validation("已有批量操作正在进行".into()));
            }
            *cur = Some(ActiveRun {
                run_id: run_id.clone(),
                operation: "undo".to_string(),
                cancel: cancel.clone(),
            });
        }
        let push = self.push.clone();
        let current = self.current.clone();
        let run_id_thread = run_id.clone();
        thread::spawn(move || {
            run_undo(deps, operation, ids, snapshots, run_id_thread, total, cancel, push, current);
        });
        Ok((run_id, total))
    }
}

/// 运行中计数（onItemDone 逐条累计）：success / skip / fail
type Counters = Arc<Mutex<(u64, u64, u64)>>;

/// 构造逐条进度推送上下文（取消标志 + onItemDone 回调；TS BulkRunContext 契约等价面）
fn make_ctx(
    cancel: &Arc<AtomicBool>,
    push: &Arc<dyn Fn(BulkProgress) + Send + Sync>,
    counters: &Counters,
    run_id: &str,
    operation: &str,
    total: u64,
) -> BulkRunContext {
    let push = push.clone();
    let counters = counters.clone();
    let run_id = run_id.to_string();
    let operation = operation.to_string();
    BulkRunContext {
        cancel: cancel.clone(),
        on_item_done: Arc::new(move |done, _total, current_item, status: ItemStatus| {
            let (s, k, f) = {
                let mut c = counters.lock().unwrap();
                match status {
                    ItemStatus::Success => c.0 += 1,
                    ItemStatus::Skip => c.1 += 1,
                    ItemStatus::Fail => c.2 += 1,
                }
                (c.0, c.1, c.2)
            };
            push(BulkProgress {
                run_id: run_id.clone(),
                operation: operation.clone(),
                state: "running".to_string(),
                current: done,
                total,
                success_count: s,
                skip_count: k,
                fail_count: f,
                current_item,
                message: None,
                result: None,
            });
        }),
    }
}

/// 释放单任务占用（仅当仍是本次运行；dispose 已置空时不重复处理）
fn release(current: &Arc<Mutex<Option<ActiveRun>>>, run_id: &str) {
    let mut cur = current.lock().unwrap();
    if let Some(a) = cur.as_ref() {
        if a.run_id == run_id {
            *cur = None;
        }
    }
}

/// 终态推送（current = success+skip+fail，与 TS 同口径）
fn push_final(
    push: &Arc<dyn Fn(BulkProgress) + Send + Sync>,
    run_id: &str,
    operation: &str,
    state: &str,
    total: u64,
    counters: &Counters,
    message: String,
    result: BulkResult,
) {
    let (s, k, f) = *counters.lock().unwrap();
    push(BulkProgress {
        run_id: run_id.to_string(),
        operation: operation.to_string(),
        state: state.to_string(),
        current: s + k + f,
        total,
        success_count: s,
        skip_count: k,
        fail_count: f,
        current_item: None,
        message: Some(message),
        result: Some(result),
    });
}

/// 执行编排：逐条进度推送 + 终态（含 result）推送；释放单任务占用
fn run_task(
    deps: BulkDeps,
    payload: BulkStartPayload,
    operation: String,
    run_id: String,
    total: usize,
    cancel: Arc<AtomicBool>,
    push: Arc<dyn Fn(BulkProgress) + Send + Sync>,
    current: Arc<Mutex<Option<ActiveRun>>>,
) {
    let vault = deps.vault.clone();
    let notes = deps.notes.clone();
    let bulk = BulkService::new(vault.clone(), notes.clone(), Some(HistoryService::new(vault.clone())));
    let exporter = ExportService::new(vault, notes);

    let counters: Counters = Arc::new(Mutex::new((0, 0, 0)));
    let ctx = make_ctx(&cancel, &push, &counters, &run_id, &operation, total as u64);

    let ids = payload.ids.clone();
    let total_u64 = total as u64;

    let (state, message, result) = match operation.as_str() {
        "export" => {
            let dir = payload.dir.as_deref().unwrap_or("").trim().to_string();
            // 包含关联媒体默认开启（设计 1.6：复选框默认开启；省略即 true）
            let include_media = payload.include_media.unwrap_or(true);
            match exporter.export_notes(&ids, &ExportOptions { dir, include_media }, &ctx) {
                Ok(outcome) => {
                    let done_count = outcome.base.done_count;
                    let state = if outcome.base.cancelled { "cancelled" } else { "completed" };
                    let result = BulkResult {
                        operation: operation.clone(),
                        success_count: outcome.base.success_count,
                        skip_count: outcome.base.skip_count,
                        fail_count: outcome.base.fail_count,
                        issues: outcome.base.issues,
                        export_dir: Some(outcome.export_dir),
                        media_copied: Some(outcome.media_copied),
                        media_missing_notes: Some(outcome.media_missing_notes),
                        undo_snapshots: None,
                    };
                    let message = if state == "cancelled" {
                        format!("已取消：已导出 {done_count}/{total_u64} 篇，已导出文件保留")
                    } else {
                        let mut parts = vec![format!("已导出 {} 篇笔记", outcome.base.success_count)];
                        if outcome.base.fail_count > 0 {
                            parts.push(format!("失败 {} 篇", outcome.base.fail_count));
                        }
                        if !include_media {
                            parts.push("未导出媒体，引用保持原样".to_string());
                        } else if outcome.media_missing_notes > 0 {
                            parts.push(format!("{} 篇缺失媒体（引用保留）", outcome.media_missing_notes));
                        }
                        parts.join(" · ")
                    };
                    (state, message, result)
                }
                Err(e) => {
                    // 顶层意外异常（core 逐条容错之外的错误）→ failed 终态
                    let (s, k, f) = *counters.lock().unwrap();
                    let result = BulkResult {
                        operation: operation.clone(),
                        success_count: s,
                        skip_count: k,
                        fail_count: f,
                        issues: Vec::new(),
                        export_dir: None,
                        media_copied: None,
                        media_missing_notes: None,
                        undo_snapshots: None,
                    };
                    ("failed", e.to_string(), result)
                }
            }
        }
        "trash" => {
            let outcome = bulk.trash(&ids, &ctx);
            let state = if outcome.cancelled { "cancelled" } else { "completed" };
            let result = plain_result(&operation, &outcome);
            let message = if state == "cancelled" {
                format!("已取消：已处理 {}/{total_u64} 条，已移入部分保留", outcome.done_count)
            } else {
                let mut parts = vec![format!("已移入回收站 {} 条", outcome.success_count)];
                if outcome.fail_count > 0 {
                    parts.push(format!("失败 {} 条", outcome.fail_count));
                }
                parts.join(" · ")
            };
            (state, message, result)
        }
        "tag" => {
            let mode = match payload.tag_mode.as_deref() {
                Some("remove") => BulkTagMode::Remove,
                _ => BulkTagMode::Add,
            };
            let outcome = bulk.tag(&ids, &payload.tags, mode, &ctx);
            let state = if outcome.cancelled { "cancelled" } else { "completed" };
            let result = BulkResult {
                undo_snapshots: outcome.undo_snapshots.clone(),
                ..plain_result(&operation, &outcome)
            };
            let message = if state == "cancelled" {
                format!("已取消：已处理 {}/{total_u64} 篇，已完成部分保留", outcome.done_count)
            } else {
                format!(
                    "打标完成：成功 {} · 跳过 {} · 失败 {}",
                    outcome.success_count, outcome.skip_count, outcome.fail_count
                )
            };
            (state, message, result)
        }
        _ => {
            // restore（operation 已在 start 校验为四者之一）
            let outcome = bulk.restore(&ids, &ctx);
            let state = if outcome.cancelled { "cancelled" } else { "completed" };
            let result = plain_result(&operation, &outcome);
            let message = if state == "cancelled" {
                format!("已取消：已处理 {}/{total_u64} 条，已还原部分保留", outcome.done_count)
            } else {
                let mut parts = vec![format!("已还原 {} 条", outcome.success_count)];
                if outcome.skip_count > 0 {
                    parts.push(format!("跳过 {} 条", outcome.skip_count));
                }
                if outcome.fail_count > 0 {
                    parts.push(format!("失败 {} 条", outcome.fail_count));
                }
                parts.join(" · ")
            };
            (state, message, result)
        }
    };

    release(&current, &run_id);
    push_final(&push, &run_id, &operation, state, total_u64, &counters, message, result);
}

/// 普通批量结果（无导出/快照特有字段）
fn plain_result(operation: &str, outcome: &BulkOutcome) -> BulkResult {
    BulkResult {
        operation: operation.to_string(),
        success_count: outcome.success_count,
        skip_count: outcome.skip_count,
        fail_count: outcome.fail_count,
        issues: outcome.issues.clone(),
        export_dir: None,
        media_copied: None,
        media_missing_notes: None,
        undo_snapshots: None,
    }
}

/// 撤销执行编排：复用 BulkService 的 run_serial 骨架（取消逐条检查、单条失败计 issues
/// 不中断、onItemDone 进度推送、已完成部分保留——终态口径与批量任务一致）。
/// trash → bulk.restore（同 id 冲突 skip 报告）；tag → bulk.undo_tag（HistoryService 还原）。
fn run_undo(
    deps: BulkDeps,
    operation: String,
    ids: Vec<String>,
    snapshots: Vec<SnapshotRef>,
    run_id: String,
    total: usize,
    cancel: Arc<AtomicBool>,
    push: Arc<dyn Fn(BulkProgress) + Send + Sync>,
    current: Arc<Mutex<Option<ActiveRun>>>,
) {
    let bulk = BulkService::new(
        deps.vault.clone(),
        deps.notes.clone(),
        Some(HistoryService::new(deps.vault.clone())),
    );
    let counters: Counters = Arc::new(Mutex::new((0, 0, 0)));
    let ctx = make_ctx(&cancel, &push, &counters, &run_id, "undo", total as u64);

    let outcome = if operation == "tag" {
        bulk.undo_tag(&snapshots, &ctx)
    } else {
        bulk.restore(&ids, &ctx)
    };
    let state = if outcome.cancelled { "cancelled" } else { "completed" };
    let total_u64 = total as u64;
    let result = BulkResult {
        operation: "undo".to_string(),
        success_count: outcome.success_count,
        skip_count: outcome.skip_count,
        fail_count: outcome.fail_count,
        issues: outcome.issues.clone(),
        export_dir: None,
        media_copied: None,
        media_missing_notes: None,
        undo_snapshots: None,
    };
    let message = if state == "cancelled" {
        format!("已取消：已处理 {}/{total_u64} 条，已完成部分保留", outcome.done_count)
    } else if operation == "tag" {
        let mut parts = vec![format!("撤销完成：还原 {} 篇", outcome.success_count)];
        if outcome.skip_count > 0 {
            parts.push(format!("跳过 {}", outcome.skip_count));
        }
        if outcome.fail_count > 0 {
            parts.push(format!("失败 {}", outcome.fail_count));
        }
        parts.join(" · ")
    } else {
        let mut parts = vec![format!("已移回 {} 条", outcome.success_count)];
        if outcome.skip_count > 0 {
            parts.push(format!("跳过 {} 条（活跃区已存在同 id 笔记）", outcome.skip_count));
        }
        if outcome.fail_count > 0 {
            parts.push(format!("失败 {} 条", outcome.fail_count));
        }
        parts.join(" · ")
    };

    release(&current, &run_id);
    push_final(&push, &run_id, "undo", state, total_u64, &counters, message, result);
}