//! 思源同步管理器（Electron src/main/siyuan-sync-manager.ts 对等移植）：
//! 单任务约束（预检/执行/等待确认全程占用）+ 引擎装配 + siyuan-progress 推送 +
//! 自动推送 30 秒防抖（连续改动合并为一次）+ 自动推送常驻提示（getOverview.autoPushHint）。
//!
//! 不依赖 tauri：配置/服务/推送全部经 deps 闭包注入（lib.rs 接线时以 AppHandle 状态提供），
//! 测试可注入短防抖值与假思源。Token 只在本进程内经 get_config 读取，不回传渲染层、
//! 不打日志、不进同步记录（S7）。
//!
//! 并发口径（对照 TS 单线程语义）：
//! - 占用登记（inner）与引擎调用（engine 锁）分离：预检期间 confirm/cancel 可进入，
//!   按 runId 未登记/不匹配给出与 TS 一致的校验错误，而不是阻塞等待。
//! - 锁序恒为 inner → engine（或 meta），任何路径不反向持有，无死锁环。
//! - on_progress 回调只触 run_id 登记锁与 push，不碰 inner/engine 锁（预检持锁期间可安全回调）。

use std::collections::BTreeMap;
use std::path::Path;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, Mutex};
use std::thread;
use std::time::Duration;

use kb_core::error::CoreError;
use kb_core::media_service::MediaService;
use kb_core::note_service::NoteService;
use kb_core::siyuan::client::{
    siyuan_endpoint_fp, siyuan_tested_fp, CallOpts, SiyuanClient, SiyuanError, SiyuanErrorKind, SiyuanNotebook,
};
use kb_core::siyuan::engine::{
    map_error_message, ConfirmDecision, EngineDeps, EngineError, SiyuanSyncEngine, SyncEngineDecision,
    SyncEngineOptions, SyncProgress, SyncRunSnapshot,
};
use kb_core::siyuan::store::{SiyuanSyncStore, SyncAssociation, SyncRunSummary};
use kb_core::siyuan::{
    ConnectionKind, ConnectionResult, SiyuanThresholds, SyncDirection, SyncMode, SyncRunState,
    AUTO_PUSH_DEBOUNCE_MS, PROGRESS_THROTTLE_MS,
};
use kb_core::vault::VaultService;

// ---- 配置切片（管理器只读这些字段；lib.rs 接线时从 AppConfig 映射） ----

/// 连接状态切片（config.siyuan.connection；字段与 TS SiyuanConnectionState 对齐）
#[derive(Debug, Clone, Default)]
pub struct ConnectionSlice {
    pub tested_fp: String,
    pub version: String,
    pub notebook_count: u32,
    pub readonly: bool,
    pub tested_at: String,
}

/// 同步所需配置切片（每次装配引擎时重读——kbRoot/地址/Token 变更后自动跟随）
#[derive(Clone)]
pub struct ConfigSlice {
    pub base_url: String,
    pub token: String,
    pub auto_push: bool,
    pub kb_root: String,
    pub thresholds: SiyuanThresholds,
    pub connection: ConnectionSlice,
}

/// 同步所需核心服务（与 TS SyncServices 同构；notes/media 由 vault 廉价重建，
/// 引擎计划阶段已剔除加密笔记（encrypted_ids），会话密钥库与同步无关）
pub struct SyncServices {
    pub vault: VaultService,
}

/// 管理器依赖（全部闭包注入；落盘失败在 persist_connection 实现侧静默吞掉——TS 同口径）
pub struct SiyuanManagerDeps {
    /// 当前配置（始终为最近一次成功保存的值）
    pub get_config: Arc<dyn Fn() -> ConfigSlice + Send + Sync>,
    /// 持久化连接状态（整体替换 connection 段；落盘失败静默）
    pub persist_connection: Arc<dyn Fn(ConnectionSlice) + Send + Sync>,
    /// 核心服务包（每次装配引擎时读取，kbRoot 切换后自动跟随）
    pub get_services: Arc<dyn Fn() -> SyncServices + Send + Sync>,
    /// 进度推送（lib.rs 注入 siyuan-progress 事件广播；节流至多每 300ms 一条由引擎侧保证，P0-20）
    pub push: Arc<dyn Fn(SyncProgress) + Send + Sync>,
    /// 自动推送防抖毫秒（默认 AUTO_PUSH_DEBOUNCE_MS=30 秒；测试可注入短值）
    pub auto_push_debounce_ms: Option<u64>,
}

// ---- 内部状态 ----

/// 运行中的任务（单任务约束的占用凭据；预检中 runId 尚未知，等待确认期间保持占用）
struct ActiveRun {
    engine: Arc<Mutex<SiyuanSyncEngine>>,
    run_id: Arc<Mutex<Option<String>>>,
    mode: SyncMode,
}

/// 跨运行的展示态（最近快照 + 自动推送常驻提示）
#[derive(Default)]
struct Meta {
    last_snapshot: Option<SyncRunSnapshot>,
    last_auto_pending: Option<Vec<String>>,
}

/// 思源同步管理器（Clone 共享同一占用/展示态；门2 避让判定与防抖定时器线程各持一份克隆）
#[derive(Clone)]
pub struct SiyuanSyncManager {
    deps: Arc<SiyuanManagerDeps>,
    inner: Arc<Mutex<Option<ActiveRun>>>,
    meta: Arc<Mutex<Meta>>,
    /// 防抖世代号：每次调度 +1，到点时世代不符 = 已被新事件/退出处置取代
    auto_gen: Arc<AtomicU64>,
}

/// 运行是否已到终态（终态后释放单任务占用）
fn is_terminal(state: SyncRunState) -> bool {
    matches!(
        state,
        SyncRunState::Completed | SyncRunState::Cancelled | SyncRunState::Failed | SyncRunState::Interrupted
    )
}

/// 引擎错误 → CoreError（消息经 map_error_message 中文化；校验类保 VALIDATION 码）
fn engine_err(e: EngineError) -> CoreError {
    let msg = map_error_message(&e);
    match e {
        EngineError::Validation(_) => CoreError::Validation(msg),
        _ => CoreError::Internal(msg),
    }
}

/// 客户端错误 → CoreError（列表/新建笔记本入口；消息中文化，码 INTERNAL）。
/// 客户端侧校验错误（如空名）api_msg 为空、message 即用户文案，直接透出；
/// 服务端错误（api_msg 有值）走引擎映射，避免内核原始 msg 之外的文案丢失。
fn siyuan_err(e: SiyuanError) -> CoreError {
    if e.kind == SiyuanErrorKind::Api && e.api_msg.is_none() {
        return CoreError::Internal(e.message);
    }
    CoreError::Internal(map_error_message(&EngineError::Siyuan(e)))
}

/// 最近一次运行汇总 → 快照（无引擎内存态时的兜底展示）
fn snapshot_from_summary(summary: &SyncRunSummary) -> SyncRunSnapshot {
    SyncRunSnapshot {
        run_id: summary.run_id.clone(),
        direction: summary.direction,
        mode: summary.mode,
        state: summary.state,
        started_at: summary.started_at.clone(),
        finished_at: summary.finished_at.clone(),
        confirm_reasons: Vec::new(),
        counts: summary.counts,
        docs_with_inbound_refs: 0,
        inbound_ref_count: 0,
        inbound_docs: None,
        progress: None,
        message: summary.message.clone(),
        pending: None,
        issues: None,
    }
}

/// 同步总览（getOverview 返回；run/last_runs 由命令层序列化为 Value）
pub struct SyncOverviewView {
    pub run: Option<SyncRunSnapshot>,
    pub last_runs: Vec<SyncRunSummary>,
    pub auto_push_hint: Option<String>,
}

/// siyuan:confirm 载荷（解析后的引擎决定；runId 匹配校验在管理器）
pub struct ConfirmRequest {
    pub run_id: String,
    pub decision: ConfirmDecision,
    pub conflict_choice: Option<ConflictChoiceAlias>,
    pub overwrite_lossy: Option<bool>,
    pub target_notebook_id: Option<String>,
    pub overwrite_with_refs: Option<bool>,
}

/// 冲突取舍别名（planner 类型在命令层解析后传入）
pub use kb_core::siyuan::planner::ConflictChoice as ConflictChoiceAlias;

impl SiyuanSyncManager {
    pub fn new(deps: SiyuanManagerDeps) -> Self {
        SiyuanSyncManager {
            deps: Arc::new(deps),
            inner: Arc::new(Mutex::new(None)),
            meta: Arc::new(Mutex::new(Meta::default())),
            auto_gen: Arc::new(AtomicU64::new(0)),
        }
    }

    /// 运行态只读查询（自动备份避让门2 判定；active 单任务占用语义同源，
    /// waiting-confirm 期间保持占用同口径）
    pub fn is_busy(&self) -> bool {
        self.inner.lock().unwrap().is_some()
    }

    // ---- 装配 ----

    /// 按当前配置构造客户端；未配置地址抛中文校验错误（未配置时不发任何网络请求）
    fn make_client(&self) -> Result<SiyuanClient, CoreError> {
        let base_url = (self.deps.get_config)().base_url.trim().to_string();
        if base_url.is_empty() {
            return Err(CoreError::Validation("请先在设置中填写思源地址".into()));
        }
        let gc = self.deps.get_config.clone();
        Ok(SiyuanClient::new(&base_url, Arc::new(move || (gc)().token), None)?)
    }

    /// 按当前配置装配同步引擎（每次运行新实例：store 读当前 kbRoot，服务包跟随重建）。
    /// run_id_cap：首条进度事件即回传 runId——常规运行的 precheck 直到终态才 resolve，
    /// 若等 resolve 才登记 runId，运行期间 getOverview 只能拿到旧快照（顶栏无法显示进行中）。
    fn make_engine(&self, run_id_cap: Option<Arc<Mutex<Option<String>>>>) -> Result<SiyuanSyncEngine, CoreError> {
        let cfg = (self.deps.get_config)();
        let store = SiyuanSyncStore::new(Path::new(&cfg.kb_root));
        let client = self.make_client()?;
        let vault = (self.deps.get_services)().vault;
        let push = self.deps.push.clone();
        let on_progress: Arc<dyn Fn(SyncProgress) + Send + Sync> = Arc::new(move |p: SyncProgress| {
            if let Some(cap) = &run_id_cap {
                let mut rid = cap.lock().unwrap();
                if rid.is_none() {
                    *rid = Some(p.run_id.clone());
                }
            }
            push(p);
        });
        Ok(SiyuanSyncEngine::new(EngineDeps {
            store,
            client,
            notes: NoteService::new(vault.clone()),
            media: MediaService::new(vault.clone()),
            vault,
            temp_dir: None,
            progress_throttle_ms: PROGRESS_THROTTLE_MS,
            on_progress,
            now: None,
            new_doc_id: None,
            sleep: None,
        }))
    }

    /// 引擎选项：阈值与地址指纹都按当前配置计算（endpointFp 只含地址，守卫 endpointMatches 用）
    fn engine_options(
        &self,
        direction: SyncDirection,
        mode: SyncMode,
        notebook_ids: Option<Vec<String>>,
    ) -> SyncEngineOptions {
        let cfg = (self.deps.get_config)();
        SyncEngineOptions {
            direction,
            mode,
            notebook_ids,
            thresholds: cfg.thresholds,
            endpoint_fp: siyuan_endpoint_fp(cfg.base_url.trim()),
        }
    }

    /// 运行收尾：记快照；终态释放单任务占用；自动运行刷新常驻提示
    fn track(&self, snap: SyncRunSnapshot, mode: SyncMode) -> SyncRunSnapshot {
        {
            let mut m = self.meta.lock().unwrap();
            m.last_snapshot = Some(snap.clone());
        }
        if is_terminal(snap.state) {
            // 常驻提示只在自动运行后重算（手动运行不清除：待手动推送事项仍在，下一次自动推送会再评估）
            if mode == SyncMode::Auto {
                let mut m = self.meta.lock().unwrap();
                m.last_auto_pending = snap.pending.clone();
            }
            let mut inner = self.inner.lock().unwrap();
            *inner = None;
        }
        snap
    }

    // ---- 连接与笔记本 ----

    /// 测试连接（用已保存的地址与 Token）：结果分类见设计 1.13，并持久化连接状态
    pub fn test_connection(&self) -> ConnectionResult {
        let cfg = (self.deps.get_config)();
        let base_url = cfg.base_url.trim().to_string();
        let fail = |kind: ConnectionKind, message: &str| ConnectionResult {
            ok: false,
            kind,
            message: message.to_string(),
            version: None,
            notebook_count: None,
            readonly: None,
            timezone_offset_minutes: None,
            timezone_note: None,
        };
        if base_url.is_empty() {
            return fail(ConnectionKind::Unreachable, "无法连接思源：请先在设置中填写思源地址。");
        }
        let client = match self.make_client() {
            Ok(c) => c,
            Err(_) => {
                return fail(
                    ConnectionKind::Unreachable,
                    "无法连接思源：请检查地址与端口是否正确、思源是否已启动。",
                );
            }
        };
        let caps = match client.probe_capabilities(None) {
            Ok(c) => c,
            Err(e) => {
                // 预期内失败 probe 内部已归为 caps（ok=false + kind）；Err 只剩取消/意外路径
                let kind = match e.kind {
                    SiyuanErrorKind::Auth => ConnectionKind::TokenInvalid,
                    SiyuanErrorKind::RateLimited => ConnectionKind::RateLimited,
                    SiyuanErrorKind::Timeout => ConnectionKind::Timeout,
                    _ => ConnectionKind::Unreachable,
                };
                return fail(kind, &map_error_message(&EngineError::Siyuan(e)));
            }
        };
        let result = SiyuanClient::build_connection_result(&caps);
        self.persist_connection(&cfg, &result);
        result
    }

    /// 持久化连接状态：testedFp 只在测试成功时写入（只读与版本过低同样视为未通过，P0-03）；
    /// testedAt 含失败的测试（设置页展示用）。落盘失败不影响测试结果返回（deps 侧静默）。
    fn persist_connection(&self, cfg: &ConfigSlice, result: &ConnectionResult) {
        let conn = ConnectionSlice {
            tested_fp: if result.ok {
                siyuan_tested_fp(cfg.base_url.trim(), &cfg.token)
            } else {
                cfg.connection.tested_fp.clone()
            },
            version: match &result.version {
                Some(v) => v.clone(),
                None => cfg.connection.version.clone(),
            },
            notebook_count: if result.ok {
                result.notebook_count.unwrap_or(0) as u32
            } else {
                cfg.connection.notebook_count
            },
            readonly: if result.kind == ConnectionKind::Readonly {
                true
            } else if result.ok {
                false
            } else {
                cfg.connection.readonly
            },
            tested_at: chrono::Utc::now().to_rfc3339_opts(chrono::SecondsFormat::Millis, true),
        };
        (self.deps.persist_connection)(conn);
    }

    /// 笔记本列表（同步面板打开时拉取；已关闭/已加密标记原样透出）
    pub fn list_notebooks(&self) -> Result<Vec<SiyuanNotebook>, CoreError> {
        let client = self.make_client()?;
        client.ls_notebooks(&CallOpts::default()).map_err(siyuan_err)
    }

    /// 新建笔记本：唯一入口（P0-07），仅用户点击「新建专用笔记本」时经 IPC 到达；不经任何同步路径
    pub fn create_notebook(&self, name: &str) -> Result<SiyuanNotebook, CoreError> {
        let client = self.make_client()?;
        client.create_notebook(name, &CallOpts::default()).map_err(siyuan_err)
    }

    // ---- 同步运行（单任务约束：预检、执行与等待确认期间都占用） ----

    /// 发起同步：预检后返回快照；命中保护时状态为 waiting-confirm（保持占用直到确认或取消）
    pub fn start(
        &self,
        direction: SyncDirection,
        mode: SyncMode,
        notebook_ids: Option<Vec<String>>,
    ) -> Result<SyncRunSnapshot, CoreError> {
        // 单任务约束：检查与登记在同一把锁内完成（引擎构造在登记前——地址校验失败不占名额）
        {
            let inner = self.inner.lock().unwrap();
            if inner.is_some() {
                return Err(CoreError::Validation("已有同步任务在进行".into()));
            }
        }
        let cap: Arc<Mutex<Option<String>>> = Arc::new(Mutex::new(None));
        let engine = self.make_engine(Some(cap.clone()))?;
        {
            let mut inner = self.inner.lock().unwrap();
            if inner.is_some() {
                return Err(CoreError::Validation("已有同步任务在进行".into()));
            }
            *inner = Some(ActiveRun {
                engine: Arc::new(Mutex::new(engine)),
                run_id: cap.clone(),
                mode,
            });
        }
        let opts = self.engine_options(direction, mode, notebook_ids);
        let engine_arc = {
            let inner = self.inner.lock().unwrap();
            inner.as_ref().expect("just registered").engine.clone()
        };
        let precheck = engine_arc.lock().unwrap().precheck(opts);
        match precheck {
            Ok(snap) => {
                // runId 登记双通道兜底：首条进度事件已捕获时这里同值覆写
                *cap.lock().unwrap() = Some(snap.run_id.clone());
                Ok(self.track(snap, mode))
            }
            Err(e) => {
                self.release_if_active();
                Err(engine_err(e))
            }
        }
    }

    /// 确认 waiting-confirm 的运行：decision/targetNotebookId/overwriteWithRefs 的校验在引擎侧（中文文案）
    pub fn confirm(&self, req: ConfirmRequest) -> Result<SyncRunSnapshot, CoreError> {
        let (engine, mode) = {
            let inner = self.inner.lock().unwrap();
            let active = inner
                .as_ref()
                .ok_or_else(|| CoreError::Validation("当前没有等待确认的同步任务".into()))?;
            let rid = active.run_id.lock().unwrap().clone();
            if rid.as_deref() != Some(req.run_id.as_str()) {
                return Err(CoreError::Validation("同步运行不存在或不在等待确认状态".into()));
            }
            (active.engine.clone(), active.mode)
        };
        let decision = SyncEngineDecision {
            decision: req.decision,
            conflict_choice: req.conflict_choice,
            overwrite_lossy: req.overwrite_lossy,
            target_notebook_id: req.target_notebook_id,
            overwrite_with_refs: req.overwrite_with_refs,
        };
        // 校验失败（缺去向/缺冲突取舍/缺「继续覆盖」）由引擎抛出，运行保持 waiting-confirm
        let snap = engine.lock().unwrap().resume(&req.run_id, decision).map_err(engine_err)?;
        Ok(self.track(snap, mode))
    }

    /// 取消运行：runId 不匹配或无运行时为空操作（幂等）
    pub fn cancel(&self, run_id: &str) {
        let engine = {
            let inner = self.inner.lock().unwrap();
            match inner.as_ref() {
                None => return,
                Some(a) => {
                    let rid = a.run_id.lock().unwrap().clone();
                    if rid.as_deref() != Some(run_id) {
                        return; // 预检中（runId 未登记）或不匹配：空操作
                    }
                    a.engine.clone()
                }
            }
        };
        let snap = {
            let mut e = engine.lock().unwrap();
            e.cancel(run_id);
            e.get_run(run_id)
        };
        if let Some(snap) = snap {
            {
                let mut m = self.meta.lock().unwrap();
                m.last_snapshot = Some(snap.clone());
            }
            if is_terminal(snap.state) {
                let mut inner = self.inner.lock().unwrap();
                if let Some(a) = inner.as_ref() {
                    if a.run_id.lock().unwrap().as_deref() == Some(run_id) {
                        *inner = None;
                    }
                }
            }
        }
    }

    /// 应用启动时调度一次自动推送（UNCLEAR 11 裁定：覆盖应用关闭期间的改动）；开关关闭则不调度
    pub fn on_app_ready(&self) {
        if !(self.deps.get_config)().auto_push {
            return;
        }
        self.schedule_auto_push();
    }

    /// watcher 外部变更通知（界面保存或 MCP 写入）：开关开启时进入 30 秒防抖（每次事件重置，连续改动合并为一次）
    pub fn notify_local_changed(&self, _files: &[String]) {
        if !(self.deps.get_config)().auto_push {
            return;
        }
        self.schedule_auto_push();
    }

    fn schedule_auto_push(&self) {
        let gen = self.auto_gen.fetch_add(1, Ordering::SeqCst) + 1;
        let debounce = self.deps.auto_push_debounce_ms.unwrap_or(AUTO_PUSH_DEBOUNCE_MS);
        let mgr = self.clone();
        thread::spawn(move || {
            thread::sleep(Duration::from_millis(debounce));
            // 世代不符 = 已被更新的事件（重新调度）或 dispose 取代：静默放弃
            if mgr.auto_gen.load(Ordering::SeqCst) == gen {
                mgr.run_auto_push();
            }
        });
    }

    /// 到点自动推送：单任务占用中或未配置时静默跳过（下一次 watcher 事件会重新调度）
    fn run_auto_push(&self) {
        if self.inner.lock().unwrap().is_some() {
            return;
        }
        let cfg = (self.deps.get_config)();
        if cfg.base_url.trim().is_empty() || cfg.token.trim().is_empty() {
            return; // 未配置不发网络请求
        }
        drop(cfg);
        let cap: Arc<Mutex<Option<String>>> = Arc::new(Mutex::new(None));
        let engine = match self.make_engine(Some(cap.clone())) {
            Ok(e) => e,
            Err(_) => return, // 地址非法等：自动推送静默（下一次事件重新调度）
        };
        {
            let mut inner = self.inner.lock().unwrap();
            if inner.is_some() {
                return; // 手动运行抢先登记
            }
            *inner = Some(ActiveRun {
                engine: Arc::new(Mutex::new(engine)),
                run_id: cap.clone(),
                mode: SyncMode::Auto,
            });
        }
        let opts = self.engine_options(SyncDirection::Push, SyncMode::Auto, None);
        let engine_arc = {
            let inner = self.inner.lock().unwrap();
            inner.as_ref().expect("just registered").engine.clone()
        };
        let precheck = engine_arc.lock().unwrap().precheck(opts);
        match precheck {
            Ok(snap) => {
                *cap.lock().unwrap() = Some(snap.run_id.clone());
                self.track(snap, SyncMode::Auto);
            }
            Err(_) => {
                // 自动推送失败不弹窗：原因进结果面板与常驻提示，下次事件重新调度
                self.release_if_active();
            }
        }
    }

    /// 释放占用（仅当仍是本次登记的任务；start/runAutoPush 的失败路径用）
    fn release_if_active(&self) {
        let mut inner = self.inner.lock().unwrap();
        *inner = None;
    }

    // ---- 同步记录 ----

    fn load_store(&self) -> Result<SiyuanSyncStore, CoreError> {
        let kb_root = (self.deps.get_config)().kb_root;
        let mut store = SiyuanSyncStore::new(Path::new(&kb_root));
        store.load()?;
        Ok(store)
    }

    /// 同步总览：运行态（进行中取引擎实时快照，否则取最近快照/汇总）+ 最近 20 次 + 自动推送常驻提示
    pub fn get_overview(&self) -> Result<SyncOverviewView, CoreError> {
        let store = self.load_store()?;
        let last_runs = store.record().last_runs.clone();
        let latest = last_runs.first(); // lastRuns 按新→旧存储（引擎 prepend），最近一次在头部
        let live_run = {
            let inner = self.inner.lock().unwrap();
            match inner.as_ref() {
                Some(a) => {
                    let rid = a.run_id.lock().unwrap().clone();
                    match rid {
                        Some(id) => {
                            let snap = a.engine.lock().unwrap().get_run(&id);
                            snap.or_else(|| self.meta.lock().unwrap().last_snapshot.clone())
                        }
                        None => self.meta.lock().unwrap().last_snapshot.clone(),
                    }
                }
                None => self.meta.lock().unwrap().last_snapshot.clone(),
            }
        };
        let run = live_run.or_else(|| latest.map(snapshot_from_summary));
        let auto_push_hint = {
            let m = self.meta.lock().unwrap();
            m.last_auto_pending
                .as_ref()
                .filter(|v| !v.is_empty())
                .map(|v| v.join("；"))
        };
        Ok(SyncOverviewView {
            run,
            last_runs,
            auto_push_hint,
        })
    }

    /// 批量取笔记的思源关联；未同步的笔记不在返回对象中
    pub fn get_associations(&self, ids: &[String]) -> Result<BTreeMap<String, SyncAssociation>, CoreError> {
        let store = self.load_store()?;
        let mut out = BTreeMap::new();
        for id in ids {
            if let Some(assoc) = store.get_association(id) {
                out.insert(id.clone(), assoc);
            }
        }
        Ok(out)
    }

    /// 应用退出前处置（before-quit）：清理防抖定时器；运行中任务记为 interrupted（下次启动可见、再次同步即续跑）
    pub fn dispose(&self) {
        self.auto_gen.fetch_add(1, Ordering::SeqCst); // 使未到点的防抖定时器作废
        let active = {
            let mut inner = self.inner.lock().unwrap();
            inner.take()
        };
        if let Some(a) = active {
            a.engine.lock().unwrap().dispose();
        }
    }
}

// ===========================================================================
// 集成测试（移植 Electron siyuan-sync-manager.test.ts 17 用例）：
// 假思源（127.0.0.1 随机端口纯内存，仅推送流端点 + 连接探测面）+ 真实客户端
// + 临时知识库；绝不连接真实思源实例。防抖注入 30ms 短值。
// 假思源底座与 kb-core 引擎测试同款（含 Windows accept 非阻塞继承修复）。
// ===========================================================================

#[cfg(test)]
mod tests {
    #![allow(non_snake_case)] // 中文测试名 = 用例文案口径（与 kb-core 引擎测试同约定）

    use std::io::{BufRead, BufReader, Read, Write};
    use std::net::{TcpListener, TcpStream};
    use std::path::PathBuf;
    use std::sync::atomic::{AtomicBool, Ordering};
    use std::time::{Duration, SystemTime, UNIX_EPOCH};

    use chrono::DateTime;
    use regex::Regex;
    use serde_json::{json, Value};
    use tempfile::TempDir;

    use super::*;
    use kb_core::note_service::{NoteWithMtime, WriteOptions};
    use kb_core::siyuan::planner::SyncConfirmReason;
    use kb_core::siyuan::DOC_ID_PATTERN;
    use kb_core::types::{FrontMatter, Note, NoteType};
    use kb_core::vault::MediaLayout;

    // ---- 固定夹具（与 TS 版一致）----

    const NB1_ID: &str = "20240101000000-boxone1";
    /// 假思源时区固定为东八区
    const TZ_OFFSET: i64 = 480;
    const FAKE_TOKEN: &str = "fake-token";
    /// 防抖注入短值：语义与 30 秒一致（每次事件重置，连续改动合并为一次）
    const DEBOUNCE_MS: u64 = 30;
    const READONLY_MSG: &str = "只读模式下不支持该操作";
    /// 内核 search.limit 默认值（无自带 LIMIT 的语句按此截断）
    const KERNEL_SEARCH_LIMIT: usize = 64;

    fn nb1() -> FakeNotebook {
        FakeNotebook {
            id: NB1_ID.to_string(),
            name: "笔记一".to_string(),
            icon: String::new(),
            closed: false,
            encrypted: false,
            unlocked: true,
        }
    }

    fn sleep(ms: u64) {
        thread::sleep(Duration::from_millis(ms));
    }

    fn wait_for(predicate: impl Fn() -> bool, timeout_ms: u64) {
        let start = SystemTime::now();
        while !predicate() {
            if start.elapsed().unwrap().as_millis() > timeout_ms as u128 {
                panic!("waitFor 超时");
            }
            thread::sleep(Duration::from_millis(20));
        }
    }

    fn now_utc_sec() -> i64 {
        SystemTime::now().duration_since(UNIX_EPOCH).unwrap().as_secs() as i64
    }

    fn stamp_fmt(secs: i64, fmt: &str) -> String {
        DateTime::from_timestamp(secs, 0).expect("valid timestamp").naive_utc().format(fmt).to_string()
    }

    /// 思源形态 ID（14 位戳-7 位小写字母数字）：计数器保唯一（测试内无需随机性）
    fn gen_fake_id() -> String {
        static COUNTER: AtomicU64 = AtomicU64::new(0);
        let n = COUNTER.fetch_add(1, Ordering::SeqCst);
        format!("{}-{:07}", stamp_fmt(now_utc_sec(), "%Y%m%d%H%M%S"), n)
    }

    fn make_note(title: &str, body: &str) -> Note {
        let now = chrono::Utc::now().to_rfc3339_opts(chrono::SecondsFormat::Millis, true);
        Note {
            meta: FrontMatter {
                id: uuid::Uuid::new_v4().to_string(),
                note_type: NoteType::Note,
                title: title.to_string(),
                tags: Vec::new(),
                url: None,
                summary: None,
                favicon: None,
                created_at: now.clone(),
                updated_at: now,
                custom: None,
            },
            body: body.to_string(),
            relative_path: String::new(),
            absolute_path: None,
            encrypted: None,
        }
    }

    // ---- 假思源内存模型（推送流 + 连接探测面；无故障注入/资源下载）----

    #[derive(Clone, serde::Serialize)]
    struct FakeNotebook {
        id: String,
        name: String,
        icon: String,
        closed: bool,
        encrypted: bool,
        unlocked: bool,
    }

    #[derive(Clone)]
    struct FakeDoc {
        id: String,
        notebook: String,
        parent_id: Option<String>,
        hpath: String,
        title: String,
        content: String,
        /// 14 位本地时间戳（思源时间形态）
        updated: String,
        attrs: BTreeMap<String, String>,
        block_types: Vec<String>,
    }

    #[derive(Clone)]
    struct FakeRefRow {
        block_id: String,
        root_id: String,
        def_block_id: String,
        def_block_root_id: String,
    }

    #[derive(Clone)]
    #[allow(dead_code)] // at：假思源历史时间戳（构造即写，测试只按 doc/op 过滤）
    struct FakeHistoryEntry {
        id: String,
        doc_id: String,
        op: String,
        at: String,
    }

    struct FakeState {
        token: String,
        version: String,
        readonly: bool,
        tz_offset: i64,
        notebooks: Vec<FakeNotebook>,
        docs: BTreeMap<String, FakeDoc>,
        ref_rows: Vec<FakeRefRow>,
        history: Vec<FakeHistoryEntry>,
        /// 请求计数（零写入断言用）；键 = 路径
        counters: BTreeMap<String, usize>,
    }

    struct FakeSiyuan {
        state: Arc<Mutex<FakeState>>,
        shutdown: Arc<AtomicBool>,
        base_url: String,
    }

    impl Drop for FakeSiyuan {
        fn drop(&mut self) {
            self.shutdown.store(true, Ordering::Relaxed);
        }
    }

    fn ok_json(data: Value) -> Vec<u8> {
        serde_json::to_vec(&json!({ "code": 0, "msg": "", "data": data })).unwrap()
    }

    fn err_json(msg: &str, data: Value) -> Vec<u8> {
        serde_json::to_vec(&json!({ "code": -1, "msg": msg, "data": data })).unwrap()
    }

    // ---- HTTP 底座（单线程 accept 循环；Connection: close）----

    enum Resp {
        Bytes(u16, Vec<u8>),
    }

    struct ReqHeaders {
        authorization: String,
    }

    fn spawn_fake(state: Arc<Mutex<FakeState>>) -> (String, Arc<AtomicBool>) {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let port = listener.local_addr().unwrap().port();
        let shutdown = Arc::new(AtomicBool::new(false));
        let sd = shutdown.clone();
        std::thread::spawn(move || {
            listener.set_nonblocking(true).unwrap();
            while !sd.load(Ordering::Relaxed) {
                match listener.accept() {
                    Ok((mut stream, _)) => {
                        // Windows 下 accept 出的套接字可能继承非阻塞模式：读请求未齐时
                        // read_line/read_exact 立即返回 WSAEWOULDBLOCK(10035) → 连接被弃 →
                        // 客户端「无法连接」。强制阻塞模式，读满请求再响应。
                        let _ = stream.set_nonblocking(false);
                        let r = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
                            handle_conn(&mut stream, &state)
                        }));
                        match r {
                            Ok(Ok(())) => {}
                            Ok(Err(e)) => eprintln!("[fake] handle_conn error: {e:?}"),
                            Err(_) => eprintln!("[fake] handle_conn PANIC"),
                        }
                    }
                    Err(_) => std::thread::sleep(Duration::from_millis(5)),
                }
            }
        });
        (format!("http://127.0.0.1:{port}"), shutdown)
    }

    fn handle_conn(stream: &mut TcpStream, state: &Arc<Mutex<FakeState>>) -> std::io::Result<()> {
        let conn = stream.try_clone()?;
        let _ = conn.set_nonblocking(false);
        let mut reader = BufReader::new(conn);
        let mut line = String::new();
        if reader.read_line(&mut line)? == 0 {
            return Ok(());
        }
        let mut parts = line.split_whitespace();
        let _method = parts.next().unwrap_or("");
        let path = parts.next().unwrap_or("").to_string();
        let mut content_length = 0usize;
        let mut headers = ReqHeaders { authorization: String::new() };
        loop {
            let mut h = String::new();
            if reader.read_line(&mut h)? == 0 {
                break;
            }
            let h = h.trim_end().to_string();
            if h.is_empty() {
                break;
            }
            if let Some((k, v)) = h.split_once(':') {
                let k = k.trim().to_ascii_lowercase();
                let v = v.trim().to_string();
                match k.as_str() {
                    "content-length" => content_length = v.parse().unwrap_or(0),
                    "authorization" => headers.authorization = v,
                    _ => {}
                }
            }
        }
        let mut body = vec![0u8; content_length];
        if content_length > 0 {
            reader.read_exact(&mut body)?;
        }
        let resp = {
            let mut st = state.lock().unwrap_or_else(|e| e.into_inner());
            match std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| dispatch(&mut st, &path, &headers, body))) {
                Ok(r) => r,
                Err(_) => {
                    eprintln!("[fake] dispatch PANIC on path={path}");
                    Resp::Bytes(500, Vec::new())
                }
            }
        };
        match resp {
            Resp::Bytes(status, resp_body) => {
                let head = format!(
                    "HTTP/1.1 {} X\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
                    status,
                    resp_body.len()
                );
                stream.write_all(head.as_bytes())?;
                stream.write_all(&resp_body)?;
                stream.flush()?;
                Ok(())
            }
        }
    }

    // ---- 端点实现（仅推送流与连接探测面）----

    fn dispatch(st: &mut FakeState, path: &str, headers: &ReqHeaders, body: Vec<u8>) -> Resp {
        *st.counters.entry(path.to_string()).or_insert(0) += 1;

        // version 为公开接口（无需 Token）
        if path == "/api/system/version" {
            let version = st.version.clone();
            return Resp::Bytes(200, ok_json(json!(version)));
        }

        // Token 校验：^(token|bearer)\s+(.+)$（大小写不敏感）
        let auth_ok = {
            let m = Regex::new(r"(?i)^(?:token|bearer)\s+(.+)$").unwrap().captures(headers.authorization.trim());
            m.map(|c| c[1].to_string())
        };
        if auth_ok.as_deref() != Some(st.token.as_str()) {
            return Resp::Bytes(
                401,
                serde_json::to_vec(&json!({ "code": 401, "msg": "Token 无效", "data": Value::Null })).unwrap(),
            );
        }

        let body_str = String::from_utf8_lossy(&body).to_string();
        let parsed: Value = serde_json::from_str(body_str.trim()).unwrap_or(json!({}));
        let body_obj = if parsed.is_object() { parsed } else { json!({}) };

        match path {
            "/api/notebook/lsNotebooks" => {
                Resp::Bytes(200, ok_json(json!({ "notebooks": st.notebooks, "boxDocEnabled": false })))
            }
            "/api/notebook/createNotebook" => {
                if st.readonly {
                    return send_readonly();
                }
                let name = body_obj["name"].as_str().unwrap_or("").trim().to_string();
                if name.is_empty() {
                    Resp::Bytes(200, err_json("笔记本名称不能为空", Value::Null))
                } else if st.notebooks.iter().any(|nb| nb.name == name) {
                    Resp::Bytes(200, err_json("已存在同名笔记本", Value::Null))
                } else {
                    let nb = FakeNotebook {
                        id: gen_fake_id(),
                        name,
                        icon: String::new(),
                        closed: false,
                        encrypted: false,
                        unlocked: true,
                    };
                    st.notebooks.push(nb.clone());
                    Resp::Bytes(200, ok_json(json!({ "notebook": nb })))
                }
            }
            "/api/query/sql" => handle_sql(st, &body_obj),
            "/api/sqlite/flushTransaction" => {
                if st.readonly {
                    return send_readonly();
                }
                Resp::Bytes(200, ok_json(Value::Null))
            }
            "/api/filetree/createDocByParent" => {
                if st.readonly {
                    return send_readonly();
                }
                handle_create_doc(st, &body_obj)
            }
            "/api/block/updateBlock" => {
                if st.readonly {
                    return send_readonly();
                }
                handle_update_block(st, &body_obj)
            }
            "/api/filetree/renameDocByID" => {
                if st.readonly {
                    return send_readonly();
                }
                handle_rename_doc(st, &body_obj)
            }
            "/api/filetree/removeDocByID" => {
                if st.readonly {
                    return send_readonly();
                }
                handle_remove_doc(st, &body_obj)
            }
            "/api/attr/setBlockAttrs" => {
                if st.readonly {
                    return send_readonly();
                }
                handle_set_block_attrs(st, &body_obj)
            }
            "/api/attr/getBlockAttrs" => handle_get_block_attrs(st, &body_obj),
            "/api/history/createDocHistory" => {
                if st.readonly {
                    return send_readonly();
                }
                handle_create_doc_history(st, &body_obj)
            }
            "/api/history/searchHistory" => handle_search_history(st, &body_obj),
            _ => Resp::Bytes(
                404,
                serde_json::to_vec(&json!({ "code": 404, "msg": "not found", "data": Value::Null })).unwrap(),
            ),
        }
    }

    fn send_readonly() -> Resp {
        // 内核 CheckReadonly：HTTP 200 + code -1 + 只读提示
        Resp::Bytes(
            200,
            serde_json::to_vec(&json!({ "code": -1, "msg": READONLY_MSG, "data": { "closeTimeout": 5000 } })).unwrap(),
        )
    }

    fn handle_sql(st: &mut FakeState, body: &Value) -> Resp {
        if st.readonly {
            return send_readonly();
        }
        let stmt = body["stmt"].as_str().unwrap_or("").to_string();
        if stmt.trim().is_empty() {
            return Resp::Bytes(200, err_json("SQL 语句不能为空", Value::Null));
        }
        // 时区探测语句仿真：now_utc 为数字（Rust client as_f64 解析）、now_local 为墙钟文本
        if stmt.contains("strftime") {
            let utc = now_utc_sec();
            let local = stamp_fmt(utc + st.tz_offset * 60, "%Y-%m-%d %H:%M:%S");
            return Resp::Bytes(200, ok_json(json!([{ "now_utc": utc, "now_local": local }])));
        }
        // 引擎语句模板仿真（未命中 = 空结果）
        let rows = sim_sql(st, &stmt).unwrap_or_default();
        // 内核截断语义：自带 LIMIT 不截断（limit:0）；无 LIMIT 按 search.limit=64 截断
        if Regex::new(r"(?i)\bLIMIT\b").unwrap().is_match(&stmt) {
            Resp::Bytes(200, sql_env(rows, 0, false))
        } else {
            let truncated = rows.len() > KERNEL_SEARCH_LIMIT;
            let rows = rows.into_iter().take(KERNEL_SEARCH_LIMIT).collect();
            Resp::Bytes(200, sql_env(rows, KERNEL_SEARCH_LIMIT as u64, truncated))
        }
    }

    fn sql_env(rows: Vec<Value>, limit: u64, truncated: bool) -> Vec<u8> {
        serde_json::to_vec(&json!({ "code": 0, "msg": "", "data": rows, "limit": limit, "truncated": truncated }))
            .unwrap()
    }

    // ---- SQL 仿真（引擎语句模板 → 内存库行集）----

    fn extract_in_list(stmt: &str, keyword: &str) -> Option<Vec<String>> {
        let re = Regex::new(&format!(r"(?i){keyword}\s+IN\s*\(([^)]*)\)")).unwrap();
        let m = re.captures(stmt)?;
        let inner = &m[1];
        Some(Regex::new(r"'([^']*)'").unwrap().captures_iter(inner).map(|c| c[1].to_string()).collect())
    }

    fn extract_offset(stmt: &str) -> usize {
        Regex::new(r"(?i)\bOFFSET\s+(\d+)")
            .unwrap()
            .captures(stmt)
            .map(|c| c[1].parse().unwrap_or(0))
            .unwrap_or(0)
    }

    fn doc_row(doc: &FakeDoc) -> Value {
        json!({
            "id": doc.id,
            "updated": doc.updated,
            "title": doc.title,
            "box": doc.notebook,
            "hpath": doc.hpath,
            "parent_id": doc.parent_id,
        })
    }

    /// 引擎 SQL 模板仿真：按语句形态识别并投影内存库；null = 非已知模板（空结果）。
    fn sim_sql(st: &FakeState, stmt: &str) -> Option<Vec<Value>> {
        // ① 无法完整转换的块类型计数
        let re_lossy =
            Regex::new(r"(?i)COUNT\(\*\)\s+AS\s+cnt\s+FROM\s+blocks\s+WHERE\s+root_id\s*=\s*'([^']+)'\s+AND\s+type\s+IN\s*\(([^)]+)\)\s+GROUP\s+BY\s+type").unwrap();
        if let Some(c) = re_lossy.captures(stmt) {
            let root_id = &c[1];
            let wanted: Vec<String> = Regex::new(r"'([^']*)'").unwrap().captures_iter(&c[2]).map(|m| m[1].to_string()).collect();
            let mut counts: BTreeMap<String, usize> = BTreeMap::new();
            if let Some(doc) = st.docs.get(root_id) {
                for t in &doc.block_types {
                    if wanted.iter().any(|w| w == t) {
                        *counts.entry(t.clone()).or_insert(0) += 1;
                    }
                }
            }
            return Some(counts.into_iter().map(|(t, n)| json!({ "block_type": t, "cnt": n })).collect());
        }
        // ② 指向文档外的块引用计数
        let re_out = Regex::new(r"(?i)COUNT\(\*\)\s+AS\s+outbound_ref_count\s+FROM\s+refs\s+WHERE\s+root_id\s*=\s*'([^']+)'\s+AND\s+def_block_root_id\s*<>\s*'([^']+)'").unwrap();
        if let Some(c) = re_out.captures(stmt) {
            let doc_id = &c[1];
            let n = st.ref_rows.iter().filter(|r| r.root_id == *doc_id && r.def_block_root_id != *doc_id).count();
            return Some(vec![json!({ "outbound_ref_count": n })]);
        }
        // ③ 闪卡属性计数
        let re_riff = Regex::new(r"(?i)COUNT\(\*\)\s+AS\s+riff_deck_count\s+FROM\s+attributes\s+WHERE\s+name\s*=\s*'([^']+)'\s+AND\s+root_id\s*=\s*'([^']+)'").unwrap();
        if let Some(c) = re_riff.captures(stmt) {
            let n = st.docs.get(&c[2]).map(|d| d.attrs.contains_key(&c[1].to_string())).unwrap_or(false);
            return Some(vec![json!({ "riff_deck_count": if n { 1 } else { 0 } })]);
        }
        // ④ 子文档计数（删除护栏）
        let re_child = Regex::new(r"(?i)COUNT\(\*\)\s+AS\s+child_count\s+FROM\s+blocks\s+WHERE\s+parent_id\s*=\s*'([^']+)'").unwrap();
        if let Some(c) = re_child.captures(stmt) {
            let n = st.docs.values().filter(|d| d.parent_id.as_deref() == Some(&c[1])).count();
            return Some(vec![json!({ "child_count": n })]);
        }
        // ⑤ refs 引用聚合（S11 inbound-refs；排除自引用与同文档自引）
        if let Some(ref_ids) = extract_in_list(stmt, "def_block_root_id") {
            if Regex::new(r"(?i)FROM\s+refs").unwrap().is_match(stmt) {
                let id_set: Vec<String> = ref_ids.clone();
                let mut counts: BTreeMap<String, std::collections::HashSet<String>> = BTreeMap::new();
                for row in &st.ref_rows {
                    if !id_set.contains(&row.def_block_root_id) {
                        continue;
                    }
                    if row.def_block_id == row.def_block_root_id {
                        continue;
                    }
                    if row.root_id == row.def_block_root_id {
                        continue;
                    }
                    counts.entry(row.def_block_root_id.clone()).or_default().insert(row.block_id.clone());
                }
                return Some(
                    counts
                        .into_iter()
                        .map(|(doc_id, set)| json!({ "doc_id": doc_id, "ref_count": set.len() }))
                        .collect(),
                );
            }
        }
        // ⑥ attributes 查询（重建认领 / 身份属性 / 按名取标记）
        if Regex::new(r"(?i)FROM\s+attributes").unwrap().is_match(stmt) {
            let name_match = Regex::new(r"(?i)name\s*=\s*'([^']+)'").unwrap().captures(stmt).map(|c| c[1].to_string());
            let block_ids = extract_in_list(stmt, "block_id");
            let mut rows: Vec<Value> = Vec::new();
            for doc in st.docs.values() {
                for (name, value) in &doc.attrs {
                    if let Some(nm) = &name_match {
                        if name != nm {
                            continue;
                        }
                    }
                    if let Some(ids) = &block_ids {
                        if !ids.contains(&doc.id) {
                            continue;
                        }
                    }
                    rows.push(json!({ "block_id": doc.id, "name": name, "value": value }));
                }
            }
            rows.sort_by(|a, b| {
                let ka = (a["block_id"].as_str().unwrap_or(""), a["name"].as_str().unwrap_or(""));
                let kb = (b["block_id"].as_str().unwrap_or(""), b["name"].as_str().unwrap_or(""));
                ka.cmp(&kb)
            });
            let offset = extract_offset(stmt);
            return Some(rows.into_iter().skip(offset).collect());
        }
        // ⑦ 按文档 ID 取文档行（push 快照 / 删除前复查）
        if let Some(by_id) = extract_in_list(stmt, "id") {
            let is_blocks = Regex::new(r"(?i)FROM\s+blocks").unwrap().is_match(stmt);
            let is_doc_type = Regex::new(r"(?i)type\s*=\s*'d'").unwrap().is_match(stmt);
            if is_blocks && is_doc_type {
                let mut rows: Vec<Value> = by_id.iter().filter_map(|id| st.docs.get(id)).map(doc_row).collect();
                rows.sort_by(|a, b| a["id"].as_str().unwrap_or("").cmp(b["id"].as_str().unwrap_or("")));
                return Some(rows);
            }
        }
        // ⑧ 按笔记本取文档行（pull 全量清单，分页）
        if let Some(by_box) = extract_in_list(stmt, "box") {
            let is_blocks = Regex::new(r"(?i)FROM\s+blocks").unwrap().is_match(stmt);
            let is_doc_type = Regex::new(r"(?i)type\s*=\s*'d'").unwrap().is_match(stmt);
            if is_blocks && is_doc_type {
                let offset = extract_offset(stmt);
                let rows: Vec<Value> = st
                    .docs
                    .values()
                    .filter(|d| by_box.contains(&d.notebook))
                    .map(doc_row)
                    .collect::<Vec<_>>()
                    .into_iter()
                    .skip(offset)
                    .collect();
                return Some(rows);
            }
        }
        None
    }

    // ---- 文档端点 ----

    fn handle_create_doc(st: &mut FakeState, body: &Value) -> Resp {
        let notebook = body["notebook"].as_str().unwrap_or("").to_string();
        let id = body["id"].as_str().unwrap_or("").to_string();
        let title_raw = &body["title"];
        let title = match title_raw.as_str() {
            Some(s) => s.to_string(),
            None => title_raw.get("text").and_then(|v| v.as_str()).unwrap_or("").to_string(),
        };
        let markdown = body["markdown"].as_str().unwrap_or("").to_string();
        let parent_id = body["parentID"].as_str().map(str::to_string);
        if !st.notebooks.iter().any(|n| n.id == notebook && !n.closed) {
            return Resp::Bytes(200, err_json("笔记本不存在或已关闭", Value::Null));
        }
        if !Regex::new(DOC_ID_PATTERN).unwrap().is_match(&id) {
            return Resp::Bytes(200, err_json("文档 ID 不合法", Value::Null));
        }
        if st.docs.contains_key(&id) {
            // 幂等续跑契约：reason/commitState 供引擎判定「上次已创建」
            return Resp::Bytes(
                200,
                err_json("文档已存在", json!({ "reason": "documentIDConflict", "commitState": "documentIDConflict" })),
            );
        }
        if title.trim().is_empty() {
            return Resp::Bytes(200, err_json("文档标题不能为空", Value::Null));
        }
        let stamp = stamp_fmt(now_utc_sec() + st.tz_offset * 60, "%Y%m%d%H%M%S");
        let doc = FakeDoc {
            id: id.clone(),
            notebook: notebook.clone(),
            parent_id: parent_id.clone(),
            hpath: format!("/{title}"),
            title: title.clone(),
            content: markdown,
            updated: stamp.clone(),
            attrs: BTreeMap::new(),
            block_types: Vec::new(),
        };
        st.docs.insert(id.clone(), doc);
        st.history.push(FakeHistoryEntry { id: gen_fake_id(), doc_id: id.clone(), op: "create".into(), at: stamp });
        Resp::Bytes(
            200,
            ok_json(json!({
                "id": id,
                "document": {
                    "notebook": notebook,
                    "id": id,
                    "parentID": parent_id,
                    "path": format!("/{id}.sy"),
                    "displayPath": format!("/{title}"),
                    "rootID": notebook
                }
            })),
        )
    }

    fn handle_update_block(st: &mut FakeState, body: &Value) -> Resp {
        let id = body["id"].as_str().unwrap_or("").to_string();
        if !st.docs.contains_key(&id) {
            return Resp::Bytes(200, err_json("文档不存在", Value::Null));
        }
        let doc = st.docs.get_mut(&id).unwrap();
        doc.content = body["data"].as_str().unwrap_or("").to_string();
        doc.updated = stamp_fmt(now_utc_sec() + st.tz_offset * 60, "%Y%m%d%H%M%S");
        let at = doc.updated.clone();
        st.history.push(FakeHistoryEntry { id: gen_fake_id(), doc_id: id, op: "update".into(), at });
        Resp::Bytes(200, ok_json(Value::Null))
    }

    fn handle_rename_doc(st: &mut FakeState, body: &Value) -> Resp {
        let id = body["id"].as_str().unwrap_or("").to_string();
        let title = body["title"].as_str().unwrap_or("").to_string();
        if !st.docs.contains_key(&id) {
            return Resp::Bytes(200, err_json("文档不存在", Value::Null));
        }
        if st.docs[&id].notebook == id {
            return Resp::Bytes(200, err_json("笔记本文档不能重命名", Value::Null));
        }
        if title.trim().is_empty() {
            return Resp::Bytes(200, err_json("文档标题不能为空", Value::Null));
        }
        let doc = st.docs.get_mut(&id).unwrap();
        doc.title = title;
        doc.hpath = format!("/{}", doc.title);
        doc.updated = stamp_fmt(now_utc_sec() + st.tz_offset * 60, "%Y%m%d%H%M%S");
        let at = doc.updated.clone();
        st.history.push(FakeHistoryEntry { id: gen_fake_id(), doc_id: id, op: "rename".into(), at });
        Resp::Bytes(200, ok_json(Value::Null))
    }

    fn handle_remove_doc(st: &mut FakeState, body: &Value) -> Resp {
        let id = body["id"].as_str().unwrap_or("").to_string();
        if !st.docs.contains_key(&id) {
            return Resp::Bytes(200, err_json("文档不存在", Value::Null));
        }
        if st.docs[&id].notebook == id {
            return Resp::Bytes(200, err_json("笔记本文档不能删除", Value::Null));
        }
        let targets: Vec<String> = {
            let mut v = vec![id.clone()];
            v.extend(
                st.docs
                    .values()
                    .filter(|d| d.parent_id.as_deref() == Some(id.as_str()))
                    .map(|d| d.id.clone()),
            );
            v
        };
        let at = stamp_fmt(now_utc_sec() + st.tz_offset * 60, "%Y%m%d%H%M%S");
        for t in &targets {
            st.docs.remove(t);
            st.history.push(FakeHistoryEntry { id: gen_fake_id(), doc_id: t.clone(), op: "delete".into(), at: at.clone() });
        }
        Resp::Bytes(200, ok_json(Value::Null))
    }

    fn handle_set_block_attrs(st: &mut FakeState, body: &Value) -> Resp {
        let id = body["id"].as_str().unwrap_or("").to_string();
        if !st.docs.contains_key(&id) {
            return Resp::Bytes(200, err_json("文档不存在", Value::Null));
        }
        if let Some(attrs) = body["attrs"].as_object() {
            let doc = st.docs.get_mut(&id).unwrap();
            for (k, v) in attrs {
                if let Some(s) = v.as_str() {
                    doc.attrs.insert(k.clone(), s.to_string());
                }
            }
        }
        Resp::Bytes(200, ok_json(Value::Null))
    }

    fn handle_get_block_attrs(st: &mut FakeState, body: &Value) -> Resp {
        let id = body["id"].as_str().unwrap_or("").to_string();
        let Some(doc) = st.docs.get(&id) else {
            return Resp::Bytes(200, err_json("文档不存在", Value::Null));
        };
        let mut data: BTreeMap<String, String> = doc.attrs.clone();
        data.insert("id".to_string(), id);
        Resp::Bytes(200, ok_json(json!(data)))
    }

    fn handle_create_doc_history(st: &mut FakeState, body: &Value) -> Resp {
        let id = body["id"].as_str().unwrap_or("").to_string();
        if !st.docs.contains_key(&id) {
            return Resp::Bytes(200, err_json("文档不存在", Value::Null));
        }
        let at = stamp_fmt(now_utc_sec() + st.tz_offset * 60, "%Y%m%d%H%M%S");
        st.history.push(FakeHistoryEntry { id: gen_fake_id(), doc_id: id, op: "update".into(), at });
        Resp::Bytes(200, ok_json(Value::Null))
    }

    fn handle_search_history(st: &mut FakeState, body: &Value) -> Resp {
        let query = body["query"].as_str().unwrap_or("").to_string();
        let op = body["op"].as_str().unwrap_or("all").to_string();
        let ids: Vec<String> = st
            .history
            .iter()
            .filter(|h| query.is_empty() || h.doc_id.contains(&query))
            .filter(|h| op == "all" || h.op == op)
            .map(|h| h.id.clone())
            .collect();
        let total = ids.len();
        Resp::Bytes(
            200,
            ok_json(json!({ "itemCounts": total, "histories": ids, "pageCount": 1, "totalCount": total })),
        )
    }

    // ---- 假思源夹具 API ----

    impl FakeSiyuan {
        fn new(notebooks: Vec<FakeNotebook>, readonly: bool, tz_offset: i64, version: &str, token: &str) -> Self {
            let state = Arc::new(Mutex::new(FakeState {
                token: token.to_string(),
                version: version.to_string(),
                readonly,
                tz_offset,
                notebooks,
                docs: BTreeMap::new(),
                ref_rows: Vec::new(),
                history: Vec::new(),
                counters: BTreeMap::new(),
            }));
            let (base_url, shutdown) = spawn_fake(state.clone());
            Self { state, shutdown, base_url }
        }

        fn base_url(&self) -> &str {
            &self.base_url
        }

        fn seed_doc(
            &self,
            id: Option<&str>,
            notebook: &str,
            title: &str,
            content: &str,
            updated: Option<&str>,
        ) -> FakeDoc {
            let mut st = self.state.lock().unwrap();
            let id = id.map(str::to_string).unwrap_or_else(gen_fake_id);
            let updated = updated
                .map(str::to_string)
                .unwrap_or_else(|| stamp_fmt(now_utc_sec() + st.tz_offset * 60, "%Y%m%d%H%M%S"));
            let doc = FakeDoc {
                id: id.clone(),
                notebook: notebook.to_string(),
                parent_id: None,
                hpath: format!("/{title}"),
                title: title.to_string(),
                content: content.to_string(),
                updated,
                attrs: BTreeMap::new(),
                block_types: Vec::new(),
            };
            st.docs.insert(id.clone(), doc.clone());
            doc
        }

        fn seed_ref(&self, row: FakeRefRow) {
            self.state.lock().unwrap().ref_rows.push(row);
        }

        fn get_doc(&self, id: &str) -> Option<FakeDoc> {
            self.state.lock().unwrap().docs.get(id).cloned()
        }

        fn list_docs(&self) -> Vec<FakeDoc> {
            self.state.lock().unwrap().docs.values().cloned().collect()
        }

        /// 某路径的请求次数（零写入/零请求断言用）
        fn get_call_count(&self, path: &str) -> usize {
            self.state.lock().unwrap().counters.get(path).copied().unwrap_or(0)
        }
    }

    // ---- 测试装配 ----

    fn make_deps(
        config: Arc<Mutex<ConfigSlice>>,
        vault: VaultService,
        progress: Arc<Mutex<Vec<SyncProgress>>>,
        debounce: Option<u64>,
    ) -> SiyuanManagerDeps {
        let c1 = config.clone();
        let c2 = config.clone();
        let p = progress.clone();
        SiyuanManagerDeps {
            get_config: Arc::new(move || c1.lock().unwrap().clone()),
            persist_connection: Arc::new(move |conn: ConnectionSlice| {
                c2.lock().unwrap().connection = conn;
            }),
            get_services: Arc::new(move || SyncServices { vault: vault.clone() }),
            push: Arc::new(move |p2: SyncProgress| {
                p.lock().unwrap().push(p2);
            }),
            auto_push_debounce_ms: debounce,
        }
    }

    struct Harness {
        #[allow(dead_code)] // TempDir 守护字段（保活即可，从不读取）
        dir: TempDir,
        fake: FakeSiyuan,
        root: PathBuf,
        vault: VaultService,
        /// 可变配置持有者（persistConnection 等会写回 connection 段）
        config: Arc<Mutex<ConfigSlice>>,
        progress: Arc<Mutex<Vec<SyncProgress>>>,
        manager: SiyuanSyncManager,
    }

    impl Drop for Harness {
        fn drop(&mut self) {
            self.manager.dispose(); // 清理防抖定时器与运行中任务
        }
    }

    impl Harness {
        /// base_url：None = 假思源地址；Some(s) = 指定地址（空串 = 未配置，不发网络请求）
        fn boot(auto_push: bool, base_url: Option<&str>) -> Self {
            let fake = FakeSiyuan::new(vec![nb1()], false, TZ_OFFSET, "3.9.0", FAKE_TOKEN);
            let url = match base_url {
                None => fake.base_url().to_string(),
                Some(s) => s.to_string(),
            };
            let token = if url.is_empty() { String::new() } else { FAKE_TOKEN.to_string() };
            let dir = TempDir::new().unwrap();
            let root = dir.path().to_path_buf();
            let vault = VaultService::new(root.to_str().unwrap(), MediaLayout::Fixed).unwrap();
            vault.init().unwrap();
            let config = Arc::new(Mutex::new(ConfigSlice {
                base_url: url,
                token,
                auto_push,
                kb_root: root.to_str().unwrap().to_string(),
                thresholds: SiyuanThresholds::default(),
                connection: ConnectionSlice::default(),
            }));
            let progress = Arc::new(Mutex::new(Vec::new()));
            let manager = SiyuanSyncManager::new(make_deps(
                config.clone(),
                vault.clone(),
                progress.clone(),
                Some(DEBOUNCE_MS),
            ));
            Self { dir, fake, root, vault, config, progress, manager }
        }

        /// 每次运行预检都会探测一次版本接口：以探测次数计运行轮数
        fn runs_so_far(&self) -> usize {
            self.fake.get_call_count("/api/system/version")
        }

        fn make_note(&self, title: &str, body: &str) -> Note {
            NoteService::new(self.vault.clone())
                .create(&make_note(title, body), &WriteOptions { preserve_updated_at: false })
                .unwrap()
        }

        fn update_body(&self, id: &str, body: &str) {
            let notes = NoteService::new(self.vault.clone());
            let NoteWithMtime { note: mut existing, mtime } = notes.read_with_mtime(id).unwrap();
            existing.body = body.to_string();
            notes
                .update_with_options(id, &existing, mtime, &WriteOptions { preserve_updated_at: true })
                .unwrap();
        }

        fn delete_note(&self, id: &str) {
            NoteService::new(self.vault.clone()).delete(id).unwrap();
        }

        /// 手动首推建立身份与去向（自动推送用例的前置：否则自动推送停在 first-sync）
        fn manual_first_push(&self) -> String {
            let snap = self.manager.start(SyncDirection::Push, SyncMode::Manual, None).unwrap();
            self.expect_state(&snap, SyncRunState::WaitingConfirm);
            let done = self
                .manager
                .confirm(ConfirmRequest {
                    run_id: snap.run_id.clone(),
                    decision: ConfirmDecision::Confirm,
                    conflict_choice: None,
                    overwrite_lossy: None,
                    target_notebook_id: Some(NB1_ID.to_string()),
                    overwrite_with_refs: None,
                })
                .unwrap();
            self.expect_state(&done, SyncRunState::Completed);
            self.fake.list_docs()[0].id.clone()
        }

        fn expect_state(&self, snap: &SyncRunSnapshot, expected: SyncRunState) {
            if snap.state != expected {
                panic!("expect state {expected:?}, got {:?}, message={:?}", snap.state, snap.message);
            }
        }
    }

    fn confirm_req(run_id: &str, target: Option<&str>, overwrite_with_refs: Option<bool>) -> ConfirmRequest {
        ConfirmRequest {
            run_id: run_id.to_string(),
            decision: ConfirmDecision::Confirm,
            conflict_choice: None,
            overwrite_lossy: None,
            target_notebook_id: target.map(str::to_string),
            overwrite_with_refs,
        }
    }

    // ---- 手动同步（P0-07 去向确认流、单任务约束）----

    #[test]
    fn 手动同步_P0_07_去向确认流_单任务约束_进度透传() {
        let h = Harness::boot(false, None);
        let note = h.make_note("笔记一", "正文一");
        let snap = h.manager.start(SyncDirection::Push, SyncMode::Manual, None).unwrap();
        h.expect_state(&snap, SyncRunState::WaitingConfirm);
        assert!(snap.confirm_reasons.contains(&SyncConfirmReason::TargetUnconfirmed));
        // 单任务约束：等待确认期间再次发起被拒绝
        let err = h.manager.start(SyncDirection::Push, SyncMode::Manual, None).unwrap_err();
        assert!(err.to_string().contains("已有同步任务在进行"));
        // 缺 targetNotebookId 的确认被拒绝，且仍停在 waiting-confirm
        let err = h.manager.confirm(confirm_req(&snap.run_id, None, None)).unwrap_err();
        assert!(err.to_string().contains("请选择去向笔记本"));
        assert_eq!(
            h.manager.get_overview().unwrap().run.as_ref().map(|s| s.state),
            Some(SyncRunState::WaitingConfirm)
        );
        // 确认后：去向落盘、同步完成
        let done = h.manager.confirm(confirm_req(&snap.run_id, Some(NB1_ID), None)).unwrap();
        h.expect_state(&done, SyncRunState::Completed);
        assert_eq!(done.counts.added, 1);
        assert_eq!(h.fake.list_docs().len(), 1);
        // 进度经管理器透传（节流由引擎侧保证，P0-20）
        assert!(!h.progress.lock().unwrap().is_empty());
        // 再次推送（本地有改动）：不再询问去向
        h.update_body(&note.meta.id, "改过的正文");
        let snap2 = h.manager.start(SyncDirection::Push, SyncMode::Manual, None).unwrap();
        assert!(!snap2.confirm_reasons.contains(&SyncConfirmReason::TargetUnconfirmed));
        h.expect_state(&snap2, SyncRunState::Completed);
        assert_eq!(snap2.counts.updated, 1);
        // 单任务已释放：可再次发起
        let snap3 = h.manager.start(SyncDirection::Push, SyncMode::Manual, None).unwrap();
        h.expect_state(&snap3, SyncRunState::Completed);
    }

    #[test]
    fn cancel_取消等待确认的运行_重复与未知为空操作() {
        let h = Harness::boot(false, None);
        h.make_note("笔记一", "正文一");
        let snap = h.manager.start(SyncDirection::Push, SyncMode::Manual, None).unwrap();
        h.manager.cancel(&snap.run_id);
        let overview = h.manager.get_overview().unwrap();
        assert_eq!(overview.run.as_ref().map(|s| s.state), Some(SyncRunState::Cancelled));
        assert!(overview.run.as_ref().and_then(|s| s.message.as_deref()).unwrap_or("").contains("已取消"));
        // 重复取消、未知 runId → 幂等空操作（不抛错）
        h.manager.cancel(&snap.run_id);
        h.manager.cancel("no-such-run");
        // 单任务已释放：可再次发起
        let snap2 = h.manager.start(SyncDirection::Push, SyncMode::Manual, None).unwrap();
        h.expect_state(&snap2, SyncRunState::WaitingConfirm);
        h.manager.cancel(&snap2.run_id);
    }

    #[test]
    fn 无运行时_confirm_被拒绝_cancel_空操作() {
        let h = Harness::boot(false, None);
        let err = h.manager.confirm(confirm_req("x", None, None)).unwrap_err();
        assert!(err.to_string().contains("当前没有等待确认的同步任务"));
        h.manager.cancel("x"); // 空操作
    }

    #[test]
    fn 重启后总览兜底取最近一次运行汇总() {
        let h = Harness::boot(false, None);
        let note = h.make_note("笔记一", "正文一");
        // 运行 1：首推（确认去向）→ 新增 1
        let snap1 = h.manager.start(SyncDirection::Push, SyncMode::Manual, None).unwrap();
        let done1 = h.manager.confirm(confirm_req(&snap1.run_id, Some(NB1_ID), None)).unwrap();
        h.expect_state(&done1, SyncRunState::Completed);
        assert_eq!(done1.counts.added, 1);
        // 运行 2：改正文再推 → 更新 1（Rust 侧汇总落盘同步，无需等待）
        h.update_body(&note.meta.id, "改过的正文");
        let snap2 = h.manager.start(SyncDirection::Push, SyncMode::Manual, None).unwrap();
        h.expect_state(&snap2, SyncRunState::Completed);
        assert_eq!(snap2.counts.updated, 1);
        // 模拟应用重启：全新管理器（内存态清零，从同一同步记录读取）
        let manager2 =
            SiyuanSyncManager::new(make_deps(h.config.clone(), h.vault.clone(), h.progress.clone(), Some(DEBOUNCE_MS)));
        let overview = manager2.get_overview().unwrap();
        assert_eq!(overview.last_runs.len(), 2);
        // 必须取最近一次（更新 1），而非最早一次（新增 1）
        assert_eq!(overview.run.as_ref().map(|s| s.state), Some(SyncRunState::Completed));
        assert_eq!(overview.run.as_ref().map(|s| s.counts.updated), Some(1));
        assert_eq!(overview.run.as_ref().map(|s| s.counts.added), Some(0));
        manager2.dispose();
    }

    #[test]
    fn 未配置_零网络请求() {
        let h = Harness::boot(true, Some(""));
        let err = h.manager.start(SyncDirection::Push, SyncMode::Manual, None).unwrap_err();
        assert!(err.to_string().contains("请先在设置中填写思源地址"));
        assert_eq!(h.runs_so_far(), 0);
        h.manager.on_app_ready();
        h.manager.notify_local_changed(&["notes/a.md".to_string()]);
        sleep(DEBOUNCE_MS * 3);
        assert_eq!(h.runs_so_far(), 0); // 依旧零请求
    }

    // ---- 自动推送（30 秒防抖、S10/S11 常驻提示、UNCLEAR 11）----

    #[test]
    fn 防抖_连续五次改动合并为一次推送() {
        let h = Harness::boot(true, None);
        let note = h.make_note("笔记一", "正文一");
        let doc_id = h.manual_first_push();
        // 本地改动（模拟界面/MCP 的 5 次保存事件）
        h.update_body(&note.meta.id, "改过的正文");
        let runs0 = h.runs_so_far();
        for _ in 0..5 {
            h.manager.notify_local_changed(&["notes/a.md".to_string()]);
            sleep(5); // 全部事件都落在防抖窗口内
        }
        // 防抖到点后只执行了一次推送
        wait_for(|| h.fake.get_doc(&doc_id).map(|d| d.content.contains("改过的正文")).unwrap_or(false), 5000);
        assert_eq!(h.runs_so_far(), runs0 + 1);
        // 之后没有新改动 → 不再触发
        sleep(DEBOUNCE_MS * 3);
        assert_eq!(h.runs_so_far(), runs0 + 1);
    }

    #[test]
    fn S10_自动推送删除保护_零写入_常驻提示() {
        let h = Harness::boot(true, None);
        let n1 = h.make_note("笔记一", "正文一");
        let _n2 = h.make_note("笔记二", "正文二");
        h.manual_first_push();
        // 本地删除一篇（watcher 事件）；常驻提示在自动运行收尾时写入 → 直接轮询提示出现
        h.delete_note(&n1.meta.id);
        h.manager.notify_local_changed(&["notes/x.md".to_string()]);
        wait_for(
            || {
                h.manager
                    .get_overview()
                    .ok()
                    .and_then(|o| o.auto_push_hint)
                    .map(|s| s.contains("1 篇删除待手动推送"))
                    .unwrap_or(false)
            },
            5000,
        );
        let overview = h.manager.get_overview().unwrap();
        assert_eq!(overview.run.as_ref().map(|s| s.state), Some(SyncRunState::Completed)); // 自动推送：暂停而非停下等确认
        assert!(overview.auto_push_hint.unwrap().contains("1 篇删除待手动推送"));
        assert_eq!(h.fake.list_docs().len(), 2); // 零写入
    }

    #[test]
    fn S11_自动推送内部块引用_零写入_常驻提示_手动确认() {
        let h = Harness::boot(true, None);
        let n1 = h.make_note("笔记一", "正文一");
        let doc_x = h.manual_first_push();
        // 另一文档引用 docX 的内部块
        let doc_b = gen_fake_id();
        h.fake.seed_doc(Some(&doc_b), NB1_ID, "文档B", "引用内容", None);
        h.fake.seed_ref(FakeRefRow {
            block_id: gen_fake_id(),
            root_id: doc_b,
            def_block_id: gen_fake_id(),
            def_block_root_id: doc_x.clone(),
        });
        h.update_body(&n1.meta.id, "改过的正文");
        // 自动推送 → 零写入 + 常驻提示（轮询提示出现即代表自动运行已收尾）
        h.manager.notify_local_changed(&["notes/a.md".to_string()]);
        wait_for(
            || {
                h.manager
                    .get_overview()
                    .ok()
                    .and_then(|o| o.auto_push_hint)
                    .map(|s| s.contains("内部段落被引用"))
                    .unwrap_or(false)
            },
            5000,
        );
        let overview = h.manager.get_overview().unwrap();
        let hint = overview.auto_push_hint.unwrap();
        assert!(hint.contains("内部段落被引用"));
        assert!(hint.contains("待手动推送确认"));
        assert!(!h.fake.get_doc(&doc_x).unwrap().content.contains("改过的正文")); // 零写入
        // 手动推送 → 停 waiting-confirm；缺「继续覆盖」的确认被拒绝并停留
        let snap2 = h.manager.start(SyncDirection::Push, SyncMode::Manual, None).unwrap();
        h.expect_state(&snap2, SyncRunState::WaitingConfirm);
        assert!(snap2.confirm_reasons.contains(&SyncConfirmReason::InboundRefs));
        let err = h.manager.confirm(confirm_req(&snap2.run_id, None, None)).unwrap_err();
        assert!(err.to_string().contains("该运行包含内部块被引用的文档，请点击「继续覆盖」确认后才会写入"));
        // 带「继续覆盖」→ 覆盖成功
        let done = h.manager.confirm(confirm_req(&snap2.run_id, None, Some(true))).unwrap();
        h.expect_state(&done, SyncRunState::Completed);
        assert!(h.fake.get_doc(&doc_x).unwrap().content.contains("改过的正文"));
    }

    #[test]
    fn UNCLEAR_11_启动调度一次_开关关闭不触发() {
        let h = Harness::boot(true, None);
        let note = h.make_note("笔记一", "正文一");
        let doc_id = h.manual_first_push();
        h.update_body(&note.meta.id, "启动前改过");
        let runs0 = h.runs_so_far();
        h.manager.on_app_ready(); // 启动调度一次
        wait_for(|| h.fake.get_doc(&doc_id).map(|d| d.content.contains("启动前改过")).unwrap_or(false), 5000);
        assert_eq!(h.runs_so_far(), runs0 + 1); // 只调度了一次
        // 关闭开关：onAppReady 与 watcher 事件都不再触发
        h.config.lock().unwrap().auto_push = false;
        h.update_body(&note.meta.id, "关闭后再改");
        let runs1 = h.runs_so_far();
        h.manager.on_app_ready();
        h.manager.notify_local_changed(&["notes/a.md".to_string()]);
        sleep(DEBOUNCE_MS * 3);
        assert_eq!(h.runs_so_far(), runs1); // 零新增运行
        assert!(!h.fake.get_doc(&doc_id).unwrap().content.contains("关闭后再改"));
    }

    // ---- 退出处置 ----

    #[test]
    fn dispose_清理防抖定时器_运行落为_interrupted() {
        let h = Harness::boot(true, None);
        h.make_note("笔记一", "正文一");
        let snap = h.manager.start(SyncDirection::Push, SyncMode::Manual, None).unwrap();
        h.expect_state(&snap, SyncRunState::WaitingConfirm);
        // 调度一次防抖（dispose 应清掉它：退出后不再出现自动推送）
        h.manager.notify_local_changed(&["notes/a.md".to_string()]);
        h.manager.dispose();
        let runs0 = h.runs_so_far();
        sleep(DEBOUNCE_MS * 3);
        assert_eq!(h.runs_so_far(), runs0); // 定时器已清理
        // 运行记为 interrupted 并落盘（Rust 侧 save 同步，直接读；persist_run_summary 一律前插）
        let mut store = SiyuanSyncStore::new(&h.root);
        store.load().unwrap();
        let last_runs = store.record().last_runs.clone();
        assert_eq!(last_runs.first().map(|r| r.state), Some(SyncRunState::Interrupted));
    }

    // ---- 测试连接与笔记本入口（P0-02 / P0-03 / P0-07）----

    #[test]
    fn test_connection_成功_持久化_tested_fp() {
        let h = Harness::boot(false, None);
        let result = h.manager.test_connection();
        assert!(result.ok);
        assert_eq!(result.kind, ConnectionKind::Success);
        assert_eq!(result.version.as_deref(), Some("3.9.0"));
        assert_eq!(result.notebook_count, Some(1));
        assert!(result.message.contains("已连接"));
        // 连接状态持久化：testedFp = 地址+Token 指纹（config:get 据此判定入口是否可用，P0-03）
        let cfg = h.config.lock().unwrap().clone();
        assert_eq!(cfg.connection.tested_fp, siyuan_tested_fp(&cfg.base_url, &cfg.token));
        assert_eq!(cfg.connection.readonly, false);
    }

    #[test]
    fn test_connection_未配置地址_中文提示零请求() {
        let h = Harness::boot(false, Some(""));
        let result = h.manager.test_connection();
        assert!(!result.ok);
        assert_eq!(result.kind, ConnectionKind::Unreachable);
        assert!(result.message.contains("请先在设置中填写思源地址"));
        assert_eq!(h.runs_so_far(), 0); // 零网络请求
    }

    #[test]
    fn test_connection_非法地址_中文原因不透出英文() {
        let h = Harness::boot(false, None);
        h.config.lock().unwrap().base_url = "nas.local:6806".to_string();
        let result = h.manager.test_connection();
        assert!(!result.ok);
        assert!(result.message.contains("无法连接思源"));
        assert!(result.message.contains("请检查地址与端口"));
        // 无英文堆栈透传（P0-22/P0-24）
        assert!(!result.message.contains("Error"));
        assert!(!result.message.contains("error"));
        assert!(!result.message.contains("Trace"));
    }

    #[test]
    fn test_connection_只读实例_未通过_readonly_落盘() {
        let h = Harness::boot(false, None);
        let ro = FakeSiyuan::new(vec![nb1()], true, TZ_OFFSET, "3.9.0", FAKE_TOKEN);
        let ro_url = ro.base_url().to_string();
        h.config.lock().unwrap().base_url = ro_url.clone();
        let result = h.manager.test_connection();
        assert!(!result.ok);
        assert_eq!(result.kind, ConnectionKind::Readonly);
        assert_eq!(result.readonly, Some(true));
        assert!(result.message.contains("只读模式"));
        let cfg = h.config.lock().unwrap();
        // 未通过 → testedFp 不写入；readonly 落盘
        assert_ne!(cfg.connection.tested_fp, siyuan_tested_fp(&ro_url, &cfg.token));
        assert!(cfg.connection.readonly);
    }

    #[test]
    fn test_connection_版本过低_提示升级() {
        let h = Harness::boot(false, None);
        let old = FakeSiyuan::new(vec![nb1()], false, TZ_OFFSET, "3.8.2", FAKE_TOKEN);
        let old_url = old.base_url().to_string();
        h.config.lock().unwrap().base_url = old_url.clone();
        let result = h.manager.test_connection();
        assert!(!result.ok);
        assert_eq!(result.kind, ConnectionKind::VersionTooLow);
        assert!(result.message.contains("思源版本过低"));
        assert!(result.message.contains("3.9.0"));
        let cfg = h.config.lock().unwrap();
        assert_ne!(cfg.connection.tested_fp, siyuan_tested_fp(&old_url, &cfg.token)); // 未通过 → 不写入
    }

    #[test]
    fn 笔记本入口_列表_创建_空名拒绝() {
        let h = Harness::boot(false, None);
        let nbs = h.manager.list_notebooks().unwrap();
        assert_eq!(nbs.iter().map(|n| n.id.as_str()).collect::<Vec<_>>(), vec![NB1_ID]);
        let created = h.manager.create_notebook("专用笔记本").unwrap();
        assert_eq!(created.name, "专用笔记本");
        let names: Vec<String> = h.manager.list_notebooks().unwrap().into_iter().map(|n| n.name).collect();
        assert!(names.contains(&"专用笔记本".to_string()));
        let err = h.manager.create_notebook("   ").unwrap_err();
        assert!(err.to_string().contains("笔记本名称不能为空"));
    }

    #[test]
    fn 静态契约_同步引擎计划器转换器不引用_create_notebook() {
        // cwd = src-tauri（cargo test 约定）：相对路径指向 kb-core 源码
        for file in ["engine.rs", "planner.rs", "convert.rs"] {
            let path = format!("../crates/kb-core/src/siyuan/{file}");
            let src = std::fs::read_to_string(&path).unwrap_or_else(|e| panic!("read {path}: {e}"));
            assert!(!src.contains("create_notebook"), "{file} 不得引用 create_notebook");
        }
    }
}