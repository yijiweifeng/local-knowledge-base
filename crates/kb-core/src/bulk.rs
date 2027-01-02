//! 批量操作核心域（Electron src/core/bulk/ 对等移植）：批量移入回收站 / 打标 / 还原 /
//! 撤销（打标快照还原）/ 回收站计数 + 批量导出（ExportService + ExportNaming）。
//!
//! 执行模式（设计 1.3（2））：串行循环逐条复用既有单条路径——
//! 删除 = NoteService.delete（软删除可还原）；打标 = read_with_mtime + update（mtime 乐观锁）；
//! 还原 = NoteService.restore（活跃区同 id 冲突跳过报告）。每条之间检查取消标志；
//! 单条失败计 issues（简体中文原因）不中断；取消后已完成部分保留。
//! 批量层禁止绕过 NoteService 直接改 notes/ 或 .trash/ 文件；不写同步记录、不调思源模块。
//!
//! 打标撤销（C27）：打标在「有变化、即将 update」前经 HistoryService 显式快照（来源=bulk），
//! 快照引用随 outcome.undo_snapshots 回传；撤销还原 = undo_tag 逐 ref 走 HistoryService.restore
//! / trash 撤销复用既有 restore。严格口径（UNCLEAR-5）：history 缺失或快照失败 → 该篇计
//! fail「快照失败，无法保证可撤销」，不静默降级。
//!
//! 导出（设计 1.6）：只读知识库 + 写用户选定目录——不触碰 notes/、.trash/、索引与同步记录；
//! .md 落导出目录根，媒体按原相对结构复制到 <dir>/media/<子目录>/<文件>；正文引用「仅归一、
//! 不改路径语义」；front-matter 经 FrontmatterCodec 往返；文件经 safe_fs 原子写。

use std::collections::HashSet;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;

use std::sync::OnceLock;
use regex::Regex;
use serde::{Deserialize, Serialize};

use crate::error::{CoreError, Result};
use crate::frontmatter::FrontmatterCodec;
use crate::history::{HistoryService, HistorySource};
use crate::note_service::NoteService;
use crate::note_service::NoteWithMtime;
use crate::safe_fs::{atomic_write_str, to_posix};
use crate::types::Note;
use crate::vault::{is_uuid, VaultService};

// ---- IPC 面类型（与 Electron shared/types.ts bulk 族对齐；camelCase 序列化）----

/// 批量操作单条结果状态（run_serial 内部 + 进度回调参数）
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ItemStatus {
    Success,
    Skip,
    Fail,
}

/// 任务前快照引用（打标撤销还原依据；Electron { id, file } 对齐）
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SnapshotRef {
    pub id: String,
    pub file: String,
}

/// 批量结果中的单条问题（失败或跳过，简体中文原因）
#[derive(Debug, Clone, Serialize)]
pub struct BulkIssue {
    pub id: String,
    /// 笔记标题（展示用；读取不到时省略）
    #[serde(skip_serializing_if = "Option::is_none")]
    pub title: Option<String>,
    pub message: String,
}

/// 批量操作终态结果（bulk-progress 终态推送附带）
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BulkResult {
    pub operation: String,
    pub success_count: u64,
    pub skip_count: u64,
    pub fail_count: u64,
    pub issues: Vec<BulkIssue>,
    /// 仅导出：导出目录（绝对路径）
    #[serde(skip_serializing_if = "Option::is_none")]
    pub export_dir: Option<String>,
    /// 仅导出：复制的媒体文件数
    #[serde(skip_serializing_if = "Option::is_none")]
    pub media_copied: Option<u64>,
    /// 仅导出：存在缺失媒体引用的笔记篇数
    #[serde(skip_serializing_if = "Option::is_none")]
    pub media_missing_notes: Option<u64>,
    /// 仅打标成功篇：任务前快照引用（渲染层撤销记录的唯一还原依据）
    #[serde(skip_serializing_if = "Option::is_none")]
    pub undo_snapshots: Option<Vec<SnapshotRef>>,
}

/// bulk-progress 推送载荷（执行期间逐条推送；终态附带 result）
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BulkProgress {
    pub run_id: String,
    pub operation: String,
    /// running=执行中；completed/cancelled/failed=终态
    pub state: String,
    /// 当前项序号（i/n 的 i）
    pub current: u64,
    /// 总条数（i/n 的 n）
    pub total: u64,
    pub success_count: u64,
    pub skip_count: u64,
    pub fail_count: u64,
    /// 当前项说明（笔记标题或 id）
    #[serde(skip_serializing_if = "Option::is_none")]
    pub current_item: Option<String>,
    /// 面向用户的说明（终态附带）
    #[serde(skip_serializing_if = "Option::is_none")]
    pub message: Option<String>,
    /// 终态附带的结果
    #[serde(skip_serializing_if = "Option::is_none")]
    pub result: Option<BulkResult>,
}

/// 回收站计数（清空回收站确认弹窗用）
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BulkTrashCounts {
    pub note_count: usize,
    pub media_count: usize,
}

/// 批量标签模式：add=并集（幂等）；remove=差集（只删指定标签）
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum BulkTagMode {
    Add,
    Remove,
}

// ---- 执行上下文与内部结果 ----

/// 批量执行上下文（Rust 等价面：AbortSignal → 取消标志；onItemDone → 回调）
pub struct BulkRunContext {
    pub cancel: Arc<AtomicBool>,
    /// 单条完成回调：done=已处理条数、total=总条数、current_item=标题或 id、status=该条结果
    pub on_item_done: Arc<dyn Fn(u64, u64, Option<String>, ItemStatus) + Send + Sync>,
}

/// 单条执行结果（run_serial 内部）
enum StepResult {
    Success {
        title: Option<String>,
        snapshot: Option<SnapshotRef>,
    },
    Skip {
        message: String,
        title: Option<String>,
    },
    Fail {
        message: String,
        title: Option<String>,
    },
}

/// 批量执行统计（BulkService 产出；编排层据此转 BulkProgress/BulkResult）
#[derive(Debug, Default)]
pub struct BulkOutcome {
    pub success_count: u64,
    pub skip_count: u64,
    pub fail_count: u64,
    pub issues: Vec<BulkIssue>,
    /// 是否被取消（取消后已完成部分保留）
    pub cancelled: bool,
    pub done_count: u64,
    pub undo_snapshots: Option<Vec<SnapshotRef>>,
}

/// 导出结果统计（通用批量统计之上附导出特有字段）
#[derive(Debug, Default)]
pub struct ExportOutcome {
    pub base: BulkOutcome,
    pub export_dir: String,
    pub media_copied: u64,
    pub media_missing_notes: u64,
}

/// 导出选项
pub struct ExportOptions {
    /// 导出目录（绝对路径，非空）
    pub dir: String,
    /// 包含关联媒体：复制到 <dir>/media/… 并归一引用；false 时引用保持原样
    pub include_media: bool,
}

/// 错误 → 简体中文原因：CoreError 消息本身中文直接透传；IO 外壳包中文动作前缀
/// （Electron issueMessage 口径：非 CoreError 异常 → 「{action}失败：{detail}」）。
fn issue_message(err: &CoreError, action: &str) -> String {
    match err {
        CoreError::Io(m) => {
            if m.is_empty() {
                format!("{action}失败")
            } else {
                format!("{action}失败：{m}")
            }
        }
        other => other.to_string(),
    }
}

fn io_err(action: &str, e: &std::io::Error) -> CoreError {
    CoreError::Io(format!("{action}失败：{e}"))
}

// ---- BulkService ----

/// .trash/media/ 临时文件后缀（计数跳过，与存储体检口径一致）
const TMP_SUFFIX: &str = ".tmp";

pub struct BulkService {
    vault: VaultService,
    notes: Arc<NoteService>,
    /// 版本历史服务（打标任务前快照与撤销还原；严格口径——缺失时打标计 fail 不降级）
    history: Option<HistoryService>,
}

impl BulkService {
    pub fn new(vault: VaultService, notes: Arc<NoteService>, history: Option<HistoryService>) -> Self {
        BulkService { vault, notes, history }
    }

    /// 批量移入回收站：串行逐条 NoteService.delete；单条失败计 issues 不中断。
    pub fn trash(&self, ids: &[String], ctx: &BulkRunContext) -> BulkOutcome {
        self.run_serial(ids, ctx, &|id| match self.notes.delete(id) {
            Ok(()) => StepResult::Success { title: None, snapshot: None },
            Err(e) => StepResult::Fail { message: issue_message(&e, "移入回收站"), title: None },
        })
    }

    /// 批量打标签：逐篇 read_with_mtime → 计算新标签集 → 零变化计跳过；
    /// 有变化先快照（来源=bulk）再 update（mtime 乐观锁）。
    /// 添加=并集（幂等）；移除=差集（只删指定标签）。冲突 → 「笔记已被其他程序修改」。
    pub fn tag(&self, ids: &[String], tags: &[String], mode: BulkTagMode, ctx: &BulkRunContext) -> BulkOutcome {
        let cleaned = FrontmatterCodec::sanitize_tags(tags);
        self.run_serial(ids, ctx, &|id| {
            let wm: NoteWithMtime = match self.notes.read_with_mtime(id) {
                Ok(w) => w,
                Err(e) => return StepResult::Fail { message: issue_message(&e, "读取笔记"), title: None },
            };
            let note = wm.note;
            let existing = &note.meta.tags;
            let title = note.meta.title.clone();
            let (next, skip_msg): (Vec<String>, Option<&str>) = match mode {
                BulkTagMode::Add => {
                    let added: Vec<String> = cleaned
                        .iter()
                        .filter(|t| !existing.contains(t))
                        .cloned()
                        .collect();
                    if added.is_empty() {
                        (Vec::new(), Some(if cleaned.is_empty() { "未提供有效标签，跳过" } else { "已有全部所选标签，跳过" }))
                    } else {
                        let mut v = existing.clone();
                        v.extend(added);
                        (v, None)
                    }
                }
                BulkTagMode::Remove => {
                    let removed: Vec<&String> = existing.iter().filter(|t| cleaned.contains(t)).collect();
                    if removed.is_empty() {
                        (Vec::new(), Some(if cleaned.is_empty() { "未提供有效标签，跳过" } else { "未包含所选标签，跳过" }))
                    } else {
                        (existing.iter().filter(|t| !cleaned.contains(t)).cloned().collect(), None)
                    }
                }
            };
            if let Some(msg) = skip_msg {
                return StepResult::Skip { message: msg.to_string(), title: Some(title) };
            }
            // 任务前快照（有变化、即将 update 之前；跳过篇不快照——防 cap 噪音）。
            // 严格口径：history 缺失或快照失败 → 该篇计 fail，不静默降级。
            let history = match self.history.as_ref() {
                Some(h) => h,
                None => {
                    return StepResult::Fail { message: "快照失败，无法保证可撤销".into(), title: Some(title) }
                }
            };
            let snapshot_file = match history.create_from_note(id, HistorySource::Bulk, &self.notes) {
                Ok(entry) => entry.file,
                Err(_) => {
                    return StepResult::Fail { message: "快照失败，无法保证可撤销".into(), title: Some(title) }
                }
            };
            let mut patch = note;
            patch.meta.tags = next;
            match self.notes.update(id, &patch, wm.mtime) {
                Ok(_) => StepResult::Success {
                    title: Some(title),
                    snapshot: Some(SnapshotRef { id: id.to_string(), file: snapshot_file }),
                },
                Err(e) => match e {
                    CoreError::Conflict { .. } | CoreError::ConflictMessage(_) => StepResult::Fail {
                        message: "笔记已被其他程序修改".into(),
                        title: Some(title),
                    },
                    other => StepResult::Fail { message: issue_message(&other, "写入标签"), title: Some(title) },
                },
            }
        })
    }

    /// 批量还原：id 形态预检（非法 → fail）；活跃区同 id 冲突（Validation）→ 跳过报告（不覆盖）；
    /// 其余错误（如回收站内不存在）→ 计失败。
    pub fn restore(&self, ids: &[String], ctx: &BulkRunContext) -> BulkOutcome {
        self.run_serial(ids, ctx, &|id| {
            if !is_uuid(id) {
                return StepResult::Fail { message: format!("非法的笔记 id: {id}"), title: None };
            }
            match self.notes.restore(id) {
                Ok(restored) => StepResult::Success { title: Some(restored.meta.title), snapshot: None },
                Err(e) => match e {
                    CoreError::Validation(ref m) => StepResult::Skip { message: m.clone(), title: None },
                    other => StepResult::Fail { message: issue_message(&other, "还原笔记"), title: None },
                },
            }
        })
    }

    /// 批量撤销 · 打标还原：逐 ref 经 HistoryService.restore 从任务前 bulk 快照还原
    /// （还原链自带 safety 快照 + mtime 乐观锁，走正常保存链）。
    pub fn undo_tag(&self, refs: &[SnapshotRef], ctx: &BulkRunContext) -> BulkOutcome {
        let ids: Vec<String> = refs.iter().map(|r| r.id.clone()).collect();
        self.run_serial(&ids, ctx, &|id| {
            let history = match self.history.as_ref() {
                Some(h) => h,
                None => return StepResult::Fail { message: "快照失败，无法保证可撤销".into(), title: None },
            };
            let file = match refs.iter().find(|r| r.id == id) {
                Some(r) => r.file.clone(),
                None => return StepResult::Fail { message: "任务前快照缺失，无法还原".into(), title: None },
            };
            match history.restore(id, &file, &self.notes) {
                Ok(restored) => StepResult::Success { title: Some(restored.meta.title), snapshot: None },
                Err(e) => match e {
                    CoreError::Conflict { .. } | CoreError::ConflictMessage(_) => StepResult::Fail {
                        message: "笔记已被其他程序修改".into(),
                        title: None,
                    },
                    CoreError::NotFound(_) => StepResult::Fail {
                        message: format!("快照缺失或损坏：{file}"),
                        title: None,
                    },
                    other => StepResult::Fail { message: issue_message(&other, "还原笔记"), title: None },
                },
            }
        })
    }

    /// 回收站计数：笔记数 + .trash/media/ 递归媒体数（跳过 .tmp；目录不存在视为 0）
    pub fn trash_counts(&self) -> BulkTrashCounts {
        let note_count = self.vault.list_trash_files().map(|v| v.len()).unwrap_or(0);
        let media_count = count_media_files(&self.vault.trash_media_dir());
        BulkTrashCounts { note_count, media_count }
    }

    /// 串行执行骨架：每条之间检查取消标志（取消即停、已完成保留）；
    /// 每条判定后回调 on_item_done（编排层据此推送进度）。
    fn run_serial(&self, ids: &[String], ctx: &BulkRunContext, step: &dyn Fn(&str) -> StepResult) -> BulkOutcome {
        let mut outcome = BulkOutcome::default();
        let total = ids.len() as u64;
        for id in ids {
            if ctx.cancel.load(Ordering::SeqCst) {
                outcome.cancelled = true;
                break;
            }
            let result = step(id);
            outcome.done_count += 1;
            match result {
                StepResult::Success { title, snapshot } => {
                    outcome.success_count += 1;
                    if let Some(s) = snapshot {
                        outcome.undo_snapshots.get_or_insert_with(Vec::new).push(s);
                    }
                    (ctx.on_item_done)(
                        outcome.done_count,
                        total,
                        Some(title.unwrap_or_else(|| id.clone())),
                        ItemStatus::Success,
                    );
                }
                StepResult::Skip { message, title } => {
                    outcome.skip_count += 1;
                    outcome.issues.push(BulkIssue { id: id.clone(), title: title.clone(), message });
                    (ctx.on_item_done)(
                        outcome.done_count,
                        total,
                        Some(title.unwrap_or_else(|| id.clone())),
                        ItemStatus::Skip,
                    );
                }
                StepResult::Fail { message, title } => {
                    outcome.fail_count += 1;
                    outcome.issues.push(BulkIssue { id: id.clone(), title: title.clone(), message });
                    (ctx.on_item_done)(
                        outcome.done_count,
                        total,
                        Some(title.unwrap_or_else(|| id.clone())),
                        ItemStatus::Fail,
                    );
                }
            }
        }
        outcome
    }
}

/// 递归统计目录内文件数（跳过 .tmp；目录不存在视为 0）
fn count_media_files(dir: &Path) -> usize {
    let entries = match std::fs::read_dir(dir) {
        Ok(e) => e,
        Err(_) => return 0,
    };
    let mut count = 0;
    for entry in entries.flatten() {
        let path = entry.path();
        let name = entry.file_name().to_string_lossy().to_string();
        match entry.metadata() {
            Ok(m) if m.is_file() => {
                if !name.to_lowercase().ends_with(TMP_SUFFIX) {
                    count += 1;
                }
            }
            Ok(m) if m.is_dir() => count += count_media_files(&path),
            _ => {}
        }
    }
    count
}

// ---- ExportNaming（纯函数；设计 1.3（3）/1.6；OnceLock 懒编译，与 video.rs 同式）----

/// 图片语法：![alt](target "title"?)
fn re_image() -> &'static Regex {
    static R: OnceLock<Regex> = OnceLock::new();
    R.get_or_init(|| Regex::new(r#"!\[([^\]]*)\]\(([^()\s]+)((?:\s+\"[^\"]*\")?)\)"#).unwrap())
}

/// 链接语法（排除图片语法）：[alt](target "title"?)——Rust 正则无前视，
/// 以「前一字符非 !」过滤实现（(?<!!) 等价面；图片匹配已先行消费 !… 形态）。
fn re_link() -> &'static Regex {
    static R: OnceLock<Regex> = OnceLock::new();
    R.get_or_init(|| Regex::new(r#"\[([^\]]*)\]\(([^()\s]+)((?:\s+\"[^\"]*\")?)\)"#).unwrap())
}

/// HTML src 属性（video/audio/img/iframe/source）：组1=前缀（含标签名与 src=），组2=目标
fn re_html_src() -> &'static Regex {
    static R: OnceLock<Regex> = OnceLock::new();
    R.get_or_init(|| {
        Regex::new(r#"(?i)(<(?:video|audio|img|iframe|source)\b[^>]*?\bsrc\s*=\s*)"([^"]+)""#).unwrap()
    })
}

/// Windows 文件名非法字符（\ / : * ? " < > |）+ 控制字符（<0x20，含 TAB/换行）→ 替换为 _
fn re_illegal_stem() -> &'static Regex {
    static R: OnceLock<Regex> = OnceLock::new();
    R.get_or_init(|| Regex::new(r#"[\x00-\x1f\\/:"*?<>|]"#).unwrap())
}

/// 是否外部 URL：带协议的绝对 URL（file://、http(s)://、siyuan:// 等）或页内锚点
fn is_external_url(target: &str) -> bool {
    static R: OnceLock<Regex> = OnceLock::new();
    let re = R.get_or_init(|| Regex::new(r"^[a-zA-Z][a-zA-Z0-9+.\-]*://").unwrap());
    re.is_match(target) || target.starts_with('#')
}

/// 路径归一：统一反斜杠、去前导 ./ 与 /（与 siyuan-convert normPath 同规则）
fn norm_path(p: &str) -> String {
    let p = to_posix(p);
    let p = p.strip_prefix("./").unwrap_or(&p);
    let p = p.strip_prefix('/').unwrap_or(p);
    p.to_string()
}

/// 站内媒体引用判定：归一后以 media/ 开头（fixed 与 flat 布局都在 media/ 下）
fn is_media_ref(target: &str) -> bool {
    if is_external_url(target) {
        return false;
    }
    norm_path(target).starts_with("media/")
}

/// 文件名主干清洗：非法字符/控制字符 → _；去首尾空白；空标题回退 id
pub fn sanitize_file_stem(title: &str, id: &str) -> String {
    let cleaned = re_illegal_stem().replace_all(title, "_").trim().to_string();
    if cleaned.is_empty() {
        id.to_string()
    } else {
        cleaned
    }
}

/// 同名冲突去重：基准名已占用时追加序号 `<stem> (2)<ext>`、(3)……
/// taken 为小写形态集合（大小写不敏感适配 Windows）；本函数不修改 taken，
/// 调用方须把返回值加入 taken。ext 缺省 '.md'（HTML 导出传 '.html'——C11 只增参数）。
pub fn unique_file_name(stem: &str, taken: &HashSet<String>, ext: &str) -> String {
    let base = format!("{stem}{ext}");
    if !taken.contains(&base.to_lowercase()) {
        return base;
    }
    let mut n = 2u32;
    loop {
        let candidate = format!("{stem} ({n}){ext}");
        if !taken.contains(&candidate.to_lowercase()) {
            return candidate;
        }
        n += 1;
    }
}

/// 提取正文中的站内媒体引用：图片/链接/HTML src 三形态；按出现顺序去重；
/// ./media/… 与 /media/… 归一为 media/…；外部 URL 与非 media/ 路径不提取。
pub fn extract_media_refs(body: &str) -> Vec<String> {
    let mut refs: Vec<String> = Vec::new();
    let mut seen: HashSet<String> = HashSet::new();
    let collect = |target: &str, seen: &mut HashSet<String>, refs: &mut Vec<String>| {
        if !is_media_ref(target) {
            return;
        }
        let norm = norm_path(target);
        if seen.contains(&norm) {
            return;
        }
        seen.insert(norm.clone());
        refs.push(norm);
    };
    for m in re_image().captures_iter(body) {
        collect(&m[2], &mut seen, &mut refs);
    }
    for m in re_link().captures_iter(body) {
        // 前一字符为 ! → 图片语法（图片轮已收），跳过（(?<!!) 等价面）
        let start = m.get(0).unwrap().start();
        if body.as_bytes().get(start.saturating_sub(1)) == Some(&b'!') {
            continue;
        }
        collect(&m[2], &mut seen, &mut refs);
    }
    for m in re_html_src().captures_iter(body) {
        collect(&m[2], &mut seen, &mut refs);
    }
    refs
}

/// 正文媒体引用改写：include_media=true → 仅归一站内引用，其余原样；
/// false → 逐字返回（连归一也不做）。外部引用任何情况下不处理。
pub fn rewrite_media_refs(body: &str, include_media: bool) -> String {
    if !include_media {
        return body.to_string();
    }
    let rewrite = |target: &str| -> String {
        if is_media_ref(target) {
            norm_path(target)
        } else {
            target.to_string()
        }
    };
    let out = re_image().replace_all(body, |caps: &regex::Captures| {
        let target = &caps[2];
        let next = rewrite(target);
        if next == target {
            caps[0].to_string()
        } else {
            format!("![{}]({}{})", &caps[1], next, &caps[3])
        }
    });
    let out = re_link().replace_all(&out, |caps: &regex::Captures| {
        // 图片形态（前一字符 !）已由图片轮处理，链接轮跳过保持逐字
        let whole = caps.get(0).unwrap();
        let preceded_by_bang = out.as_bytes().get(whole.start().saturating_sub(1)) == Some(&b'!');
        if preceded_by_bang {
            return caps[0].to_string();
        }
        let target = &caps[2];
        let next = rewrite(target);
        if next == target {
            caps[0].to_string()
        } else {
            format!("[{}]({}{})", &caps[1], next, &caps[3])
        }
    });
    let out = re_html_src().replace_all(&out, |caps: &regex::Captures| {
        let target = &caps[2];
        let next = rewrite(target);
        if next == target {
            caps[0].to_string()
        } else {
            format!("{}\"{next}\"", &caps[1])
        }
    });
    out.into_owned()
}

// ---- ExportService ----

pub struct ExportService {
    vault: VaultService,
    notes: Arc<NoteService>,
}

/// 单篇导出结果（内部）
struct ExportItemResult {
    success: bool,
    title: String,
    media_copied: u64,
    media_missing: bool,
    message: Option<String>,
}

impl ExportService {
    pub fn new(vault: VaultService, notes: Arc<NoteService>) -> Self {
        ExportService { vault, notes }
    }

    /// 批量导出（串行、逐条容错、每条之间检查取消）：读笔记 → 命名规划 → 媒体复制 →
    /// 引用改写 + front-matter 往返 + 原子写。单篇失败计 issues 不中断；取消后已导出保留。
    pub fn export_notes(&self, ids: &[String], opts: &ExportOptions, ctx: &BulkRunContext) -> Result<ExportOutcome> {
        let dir = opts.dir.trim().to_string();
        if dir.is_empty() {
            return Err(CoreError::Validation("导出目录不能为空".into()));
        }
        let mut outcome = ExportOutcome::default();
        outcome.base.cancelled = false;
        outcome.export_dir = dir.clone();
        // 同名比对基准：导出目录既有 .md 文件名（小写形态，大小写不敏感适配 Windows）
        let mut taken: HashSet<String> = HashSet::new();
        for name in list_existing_md_names(&dir)? {
            taken.insert(name.to_lowercase());
        }
        let total = ids.len() as u64;
        for id in ids {
            if ctx.cancel.load(Ordering::SeqCst) {
                outcome.base.cancelled = true;
                break;
            }
            let note = match self.notes.read(id) {
                Ok(n) => n,
                Err(e) => {
                    outcome.base.done_count += 1;
                    outcome.base.fail_count += 1;
                    outcome.base.issues.push(BulkIssue { id: id.clone(), title: None, message: issue_message(&e, "导出") });
                    (ctx.on_item_done)(outcome.base.done_count, total, Some(id.clone()), ItemStatus::Fail);
                    continue;
                }
            };
            let item = export_one(&self.vault, &note, &dir, opts.include_media, &mut taken);
            outcome.base.done_count += 1;
            outcome.media_copied += item.media_copied;
            if item.success {
                outcome.base.success_count += 1;
                if item.media_missing {
                    outcome.media_missing_notes += 1;
                }
            } else {
                outcome.base.fail_count += 1;
                outcome.base.issues.push(BulkIssue {
                    id: id.clone(),
                    title: Some(item.title.clone()),
                    message: item.message.unwrap_or_else(|| "导出失败".into()),
                });
            }
            (ctx.on_item_done)(
                outcome.base.done_count,
                total,
                Some(item.title.clone()),
                if item.success { ItemStatus::Success } else { ItemStatus::Fail },
            );
        }
        Ok(outcome)
    }
}

/// 单篇导出：命名规划 → 媒体复制 → 引用改写 → front-matter 往返 → 原子写。
/// 本函数不抛出：任何一步失败都转为 fail 结果（含已复制媒体数的如实统计）。
fn export_one(vault: &VaultService, note: &Note, dir: &str, include_media: bool, taken: &mut HashSet<String>) -> ExportItemResult {
    let title = note.meta.title.clone();
    let stem = sanitize_file_stem(&title, &note.meta.id);
    let file_name = unique_file_name(&stem, taken, ".md");
    taken.insert(file_name.to_lowercase());

    let mut media_copied: u64 = 0;
    let mut media_missing = false;
    if include_media {
        for r in extract_media_refs(&note.body) {
            // resolve_safe 防越界：穿越引用直接失败（安全优先，不静默跳过）；
            // 库内缺失 → 记数、引用保留、该篇仍导出（不中断）
            let abs = match vault.resolve_safe(&r) {
                Ok(p) => p,
                Err(e) => {
                    return ExportItemResult {
                        success: false,
                        title,
                        media_copied,
                        media_missing,
                        message: Some(issue_message(&e, "复制媒体")),
                    }
                }
            };
            if !abs.exists() {
                media_missing = true;
                continue;
            }
            let target = dir_media_target(dir, &r);
            if target.exists() {
                // 目标已存在：跳过复制（同批次共用媒体不重复写）
                continue;
            }
            if let Some(parent) = target.parent() {
                if let Err(e) = std::fs::create_dir_all(parent) {
                    return ExportItemResult {
                        success: false,
                        title,
                        media_copied,
                        media_missing,
                        message: Some(issue_message(&io_err("复制媒体", &e), "复制媒体")),
                    };
                }
            }
            if let Err(e) = std::fs::copy(&abs, &target) {
                return ExportItemResult {
                    success: false,
                    title,
                    media_copied,
                    media_missing,
                    message: Some(issue_message(&io_err("复制媒体", &e), "复制媒体")),
                };
            }
            media_copied += 1;
        }
    }

    // 引用改写 + front-matter 往返 + 原子写
    let body = rewrite_media_refs(&note.body, include_media);
    let content = FrontmatterCodec::serialize(&note.meta, &body);
    match atomic_write_str(&PathBuf::from(dir).join(&file_name), &content) {
        Ok(()) => ExportItemResult { success: true, title, media_copied, media_missing, message: None },
        Err(e) => ExportItemResult {
            success: false,
            title,
            media_copied,
            media_missing,
            message: Some(issue_message(&e, "导出写入")),
        },
    }
}

/// 媒体目标路径：<导出目录>/<归一引用的各段>（库根相对路径 = 导出文件位置的相对路径）
fn dir_media_target(dir: &str, norm_ref: &str) -> PathBuf {
    let mut p = PathBuf::from(dir);
    for seg in norm_ref.split('/') {
        p.push(seg);
    }
    p
}

/// 导出目录既有 .md 文件名清单（目录不存在视为空基准，写入时按需创建）
fn list_existing_md_names(dir: &str) -> Result<Vec<String>> {
    let entries = match std::fs::read_dir(dir) {
        Ok(e) => e,
        Err(_) => return Ok(Vec::new()),
    };
    let mut names = Vec::new();
    for entry in entries.flatten() {
        let name = entry.file_name().to_string_lossy().to_string();
        if name.to_lowercase().ends_with(".md") {
            names.push(name);
        }
    }
    Ok(names)
}