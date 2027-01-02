//! SiyuanSyncEngine：同步引擎编排（设计 1.4 / 1.6–1.12，T03）。
//!
//! 硬约束（与 Electron 版一致）：
//! - 不依赖 electron；一切 IO 经 EngineDeps 注入（客户端、同步记录、笔记/媒体/目录服务、时钟、睡眠）。
//! - Token 不经过本模块（客户端内部经 tokenProvider 惰性取用）。
//! - 每个远端写操作先落盘意图（state）再发请求，完成后落盘结果（S5）。
//! - 覆盖前 createDocHistory + searchHistory 确认快照入索引，确认不了就不覆盖该篇（S1）。
//! - 删除前 getBlockAttrs 复核身份、含子文档不删（S2 与护栏）。
//! - 自动推送（mode=auto）永不删除；命中任何保护条件零写入并给出常驻提示（S10/S11）。
//! - 失败原因一律映射为简体中文，不透出思源的英文原始报错。
//!
//! 登记偏差（与 TS 版 siyuan-sync-engine.ts 对照）：
//! 1. 媒体进度：TS 版上传流式回调逐 tick 推送；Rust 版 ureq 上传无流式回调位，
//!    改为「每文件上传前推一条」（current=mediaCount, total=mediaCount+1, currentItem=文件名）。
//! 2. 取消信号：TS 版 AbortSignal 可中止在途请求；Rust 版 ureq 无法中止在途请求，
//!    以 Arc<AtomicBool> 标志在逐篇/逐文件边界检查（在途请求跑完当前一条）。
//! 3. attrs JSON 键序：TS 版按插入序；Rust 版 BTreeMap 字母序——思源侧属性无序，语义等价。
//! 4. stampToIso 非法日期：TS 版 Date.UTC 自动进位（如 13 月滚到次年）；Rust 版校验失败返回空串。
//! 5. 运行期 store.save() 失败：TS 版 void/catch 静默；Rust 版在收尾路径以 ? 上抛（failRun 兜底）。

use std::collections::{BTreeMap, HashSet};
use std::io::{BufReader, Read};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use chrono::{DateTime, Local, NaiveDate, NaiveTime, TimeZone, Utc};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use sha2::{Digest, Sha256};
use uuid::Uuid;

use crate::error::CoreError;
use crate::media_service::MediaService;
use crate::note_service::{NoteService, NoteWithMtime, WriteOptions};
use crate::safe_fs;
use crate::types::{FrontMatter, Note, NoteType};
use crate::vault::{is_uuid, VaultService};
use super::client::{
    sha256_hex, CallOpts, CreateDocRequest, DownloadFileOptions, SiyuanClient, SiyuanError,
    SiyuanErrorKind, SiyuanNotebook, UploadAssetOptions,
};
use super::convert::{
    compose_siyuan_body, extract_local_media_refs, extract_remote_asset_refs, from_siyuan_markdown,
    new_doc_id, sanitize_doc_title, sanitize_tags, to_siyuan_markdown, ConversionResult, MediaKind,
    MediaMapping, RemoteAssetRef,
};
use super::planner::{
    compute_delete_permit, note_fingerprint, plan_sync, ConflictChoice,
    DeleteGuardContext, PlanInput, PlanNotebook, PlanRecord, PlanRemoteDoc, SyncConfirmReason,
    SyncPlan, SyncPlanAction, SyncPlanItem, REASON_ORDER,
};
use super::store::{
    PullScope, SyncItemFlags, SyncItemRecord, SyncItemState, SyncOrigin, SyncRecordAsset,
    SyncRecordMediaLocal, SyncRecordTombstone, SyncRunCounts, SyncRunSummary, SiyuanSyncRecord,
    SiyuanSyncStore, TombstoneKind,
};
use super::{
    SyncDirection, SyncMode, SyncRunState, SiyuanThresholds, ATTR_CREATED_AT, ATTR_NOTE_ID,
    ATTR_SUMMARY, ATTR_SYNCED_HASH, ATTR_SYNCED_UPDATED, ATTR_TYPE, ATTR_URL, ATTR_VAULT_ID,
    DOC_ID_PATTERN, LAST_RUNS_MAX, SQL_IN_BATCH,
};

// ---- 错误 ----

/// 引擎错误：思源调用 / 整体性中止 / 校验 / 其他。用户可读文案一律经 map_error_message。
#[derive(Debug)]
pub enum EngineError {
    /// 思源调用失败（客户端分类错误）
    Siyuan(SiyuanError),
    /// 整体性中止（连接失败、只读、清单不可读等：整次 failed，message 原样透出）
    Abort(String),
    /// 校验失败（用户输入类错误，message 原样透出）
    Validation(String),
    /// 其他未知错误（message 为空时兜底「同步失败：发生未知错误」）
    Other(String),
}

impl From<SiyuanError> for EngineError {
    fn from(e: SiyuanError) -> Self {
        EngineError::Siyuan(e)
    }
}

impl From<CoreError> for EngineError {
    fn from(e: CoreError) -> Self {
        match e {
            CoreError::Validation(s) | CoreError::ConflictMessage(s) | CoreError::NotFound(s) => {
                EngineError::Validation(s)
            }
            other => EngineError::Other(other.to_string()),
        }
    }
}

/// 错误 → 简体中文用户可读说明（不透出思源英文原始报错，设计 8）。公开供测试与复用。
pub fn map_error_message(err: &EngineError) -> String {
    match err {
        EngineError::Abort(m) | EngineError::Validation(m) => m.clone(),
        EngineError::Siyuan(e) => match e.kind {
            SiyuanErrorKind::Auth => "无法连接思源：Token 无效，请检查设置中的 API Token".to_string(),
            SiyuanErrorKind::RateLimited => "无法连接思源：认证失败次数过多，思源暂时拒绝了连接".to_string(),
            SiyuanErrorKind::Timeout => "无法连接思源：请求超时，请检查思源地址与网络".to_string(),
            SiyuanErrorKind::Unreachable => "无法连接思源：请检查地址与端口是否正确、思源是否已启动".to_string(),
            SiyuanErrorKind::Aborted => "请求已取消".to_string(),
            SiyuanErrorKind::Api => match e.api_msg.as_deref().filter(|m| !m.is_empty()) {
                Some(m) => format!("思源返回错误：{m}"),
                None => "思源接口返回错误".to_string(),
            },
            SiyuanErrorKind::Http => format!(
                "思源接口返回 HTTP {}",
                e.http_status.map(|s| s.to_string()).unwrap_or_else(|| "未知".to_string())
            ),
        },
        EngineError::Other(m) => {
            if m.is_empty() { "同步失败：发生未知错误".to_string() } else { m.clone() }
        }
    }
}

fn is_aborted(err: &EngineError) -> bool {
    matches!(err, EngineError::Siyuan(e) if e.kind == SiyuanErrorKind::Aborted)
}

// ---- 对外类型 ----

/// 同步阶段（进度推送的 phase 字段）
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum SyncPhase {
    Connect,
    Scan,
    Media,
    Write,
    Verify,
    Done,
}

/// 进度推送（siyuan:progress 事件载荷；节流每 300ms 至多一条，P0-20）
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SyncProgress {
    pub run_id: String,
    pub phase: SyncPhase,
    /// 当前项序号（i/n 的 i）
    pub current: u64,
    /// 总项数（i/n 的 n）
    pub total: u64,
    /// 0-100；未知时为 null
    pub percent: Option<u64>,
    pub success_count: u64,
    pub fail_count: u64,
    /// 当前项说明（笔记标题或媒体文件名）
    #[serde(skip_serializing_if = "Option::is_none")]
    pub current_item: Option<String>,
    /// 面向用户的阶段说明
    #[serde(skip_serializing_if = "Option::is_none")]
    pub message: Option<String>,
}

/// 问题项（失败/冲突/降级/跳过；预览与结果都展示，设计 1.12）
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SyncRunIssue {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub note_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub doc_id: Option<String>,
    /// 笔记标题或文档标题（展示用）
    #[serde(skip_serializing_if = "Option::is_none")]
    pub title: Option<String>,
    /// 简体中文说明
    pub message: String,
}

/// 内部块被引用的逐篇明细（预览逐篇展开文档标题与引用处数、可点击定位，S11）
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SyncInboundDoc {
    pub note_id: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub doc_id: Option<String>,
    /// 文档标题（思源侧标题优先，回退本地笔记标题）
    #[serde(skip_serializing_if = "Option::is_none")]
    pub title: Option<String>,
    /// 该文档内部块被引用的处数
    pub ref_count: u64,
}

/// 一次同步运行的快照（precheck/resume 返回；管理器映射给界面）
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SyncRunSnapshot {
    pub run_id: String,
    pub direction: SyncDirection,
    pub mode: SyncMode,
    pub state: SyncRunState,
    pub started_at: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub finished_at: Option<String>,
    /// state=waiting-confirm 时非空：停下等确认的原因
    pub confirm_reasons: Vec<SyncConfirmReason>,
    pub counts: SyncRunCounts,
    /// 内部块被其他文档引用的篇数与处数（inbound-refs 预览，S11）
    pub docs_with_inbound_refs: u64,
    pub inbound_ref_count: u64,
    /// inbound-refs 逐篇明细（S11）
    #[serde(skip_serializing_if = "Option::is_none")]
    pub inbound_docs: Option<Vec<SyncInboundDoc>>,
    /// 最近一次进度（running 期间随推送更新）
    #[serde(skip_serializing_if = "Option::is_none")]
    pub progress: Option<SyncProgress>,
    /// 失败/取消/完成的用户可读说明（简体中文）
    #[serde(skip_serializing_if = "Option::is_none")]
    pub message: Option<String>,
    /// 待手动处理事项（自动推送零写入场景的常驻提示，如「N 篇删除待手动推送」）
    #[serde(skip_serializing_if = "Option::is_none")]
    pub pending: Option<Vec<String>>,
    /// 问题项列表（预览与结果都展示）
    #[serde(skip_serializing_if = "Option::is_none")]
    pub issues: Option<Vec<SyncRunIssue>>,
}

/// waiting-confirm 后的用户决定（1.7 按钮映射）
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum ConfirmDecision {
    Confirm,
    SkipDeletes,
    ProceedWithDelete,
}

/// 一次同步的发起参数（管理器从配置与面板输入汇总）
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SyncEngineOptions {
    pub direction: SyncDirection,
    pub mode: SyncMode,
    /// 拉取范围：勾选的笔记本 ID（pull 必填；P0-15）
    #[serde(skip_serializing_if = "Option::is_none")]
    pub notebook_ids: Option<Vec<String>>,
    /// 保护阈值（来自配置，P1-05 可调）
    pub thresholds: SiyuanThresholds,
    /// 当前思源地址指纹（守卫 endpointMatches 的输入；由主进程按配置计算）
    pub endpoint_fp: String,
}

/// waiting-confirm 之后的用户决定（1.7 按钮映射 + 冲突取舍 + S8/S11 覆盖选项）
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SyncEngineDecision {
    pub decision: ConfirmDecision,
    /// 冲突取舍：local=以本地为准；siyuan=以思源为准（P0-11）
    #[serde(skip_serializing_if = "Option::is_none")]
    pub conflict_choice: Option<ConflictChoice>,
    /// 含不完整内容的笔记是否仍然覆盖（S8，默认不覆盖）
    #[serde(skip_serializing_if = "Option::is_none")]
    pub overwrite_lossy: Option<bool>,
    /// 命中 target-unconfirmed 时必填的去向笔记本（P0-07）
    #[serde(skip_serializing_if = "Option::is_none")]
    pub target_notebook_id: Option<String>,
    /// 命中 inbound-refs 时须为 true（「继续覆盖」，S11）
    #[serde(skip_serializing_if = "Option::is_none")]
    pub overwrite_with_refs: Option<bool>,
}

/// 引擎依赖（全部构造注入；测试以假思源与真实临时目录装配）
pub struct EngineDeps {
    pub store: SiyuanSyncStore,
    pub client: SiyuanClient,
    pub notes: NoteService,
    pub media: MediaService,
    pub vault: VaultService,
    /// 下载临时目录（默认系统临时目录）
    pub temp_dir: Option<PathBuf>,
    pub progress_throttle_ms: u64,
    pub on_progress: Arc<dyn Fn(SyncProgress) + Send + Sync>,
    /// 时钟注入（时间戳与进度节流）
    pub now: Option<Arc<dyn Fn() -> DateTime<Local> + Send + Sync>>,
    /// 文档 ID 生成（幂等重试以笔记 ID 作 entropy）
    pub new_doc_id: Option<Arc<dyn Fn(&DateTime<Local>, Option<&str>) -> String + Send + Sync>>,
    /// 毫秒睡眠（删除后等待历史索引提交；测试注入 0）
    pub sleep: Option<Arc<dyn Fn(u64) + Send + Sync>>,
}

/// 运行期借用的依赖切片（&mut 拆分借用：store 可变，其余共享）
struct Parts<'a> {
    client: &'a SiyuanClient,
    store: &'a mut SiyuanSyncStore,
    notes: &'a NoteService,
    media: &'a MediaService,
    vault: &'a VaultService,
    on_progress: &'a (dyn Fn(SyncProgress) + Send + Sync),
    throttle_ms: u64,
    now: Option<&'a (dyn Fn() -> DateTime<Local> + Send + Sync)>,
    new_doc_id: Option<&'a (dyn Fn(&DateTime<Local>, Option<&str>) -> String + Send + Sync)>,
    sleep: Option<&'a (dyn Fn(u64) + Send + Sync)>,
    temp_dir: Option<&'a Path>,
}

macro_rules! borrow_parts {
    ($self:expr) => {
        Parts {
            client: &$self.deps.client,
            store: &mut $self.deps.store,
            notes: &$self.deps.notes,
            media: &$self.deps.media,
            vault: &$self.deps.vault,
            on_progress: $self.deps.on_progress.as_ref(),
            throttle_ms: $self.deps.progress_throttle_ms,
            now: $self.deps.now.as_deref(),
            new_doc_id: $self.deps.new_doc_id.as_deref(),
            sleep: $self.deps.sleep.as_deref(),
            temp_dir: $self.deps.temp_dir.as_deref(),
        }
    };
}// ---- 运行上下文 ----

struct RunContext {
    run_id: String,
    direction: SyncDirection,
    mode: SyncMode,
    options: SyncEngineOptions,
    snapshot: SyncRunSnapshot,
    /// 预检产出（waiting-confirm 时留存，确认后按用户选择重规划）
    plan: Option<SyncPlan>,
    /// 预检时的笔记本快照（resume 刷新去向复核用）
    notebooks: Vec<SiyuanNotebook>,
    notebooks_plan: Vec<PlanNotebook>,
    /// scan 时的本地笔记快照（媒体预检与写入阶段复用）
    notes: Vec<Note>,
    /// 剔除加密笔记后的计划器供给面（C106 范围排除 §5.6①）
    planner_notes: Vec<Note>,
    note_titles: BTreeMap<String, String>,
    /// docId → 思源当前标题（改名比较，P0-06）
    doc_titles: BTreeMap<String, String>,
    encrypted_ids: Vec<String>,
    fingerprints: BTreeMap<String, String>,
    /// 本地回收站中的笔记 ID（trash-local 幂等判定）
    trash_note_ids: Vec<String>,
    /// docId → 思源快照文档行（拉取建笔记与推送写回位置用）
    remote_docs: BTreeMap<String, PlanRemoteDoc>,
    remote_docs_ordered: Vec<PlanRemoteDoc>,
    /// 内部块引用数（docId → 处数；仅 push 预检查询）
    inbound_refs: Option<BTreeMap<String, u64>>,
    guards: DeleteGuardContext,
    identity_untrusted: bool,
    rebuilt_this_run: bool,
    tz_offset_minutes: i64,
    decision: Option<SyncEngineDecision>,
    overwrite_with_refs: bool,
    /// 本次已删除的思源文档 ID（删除后数据历史复核用，S1）
    deleted_doc_ids: Vec<String>,
    issues: Vec<SyncRunIssue>,
    media_count: u64,
    media_bytes: u64,
    /// 本次拉取命中的降级检测篇数（P0-14 结果消息汇总）
    lossy_doc_count: u64,
    success_count: u64,
    fail_count: u64,
    done_count: u64,
    total_write: usize,
    phase: SyncPhase,
    last_progress_at: u64,
    cancel: Arc<AtomicBool>,
    finished: bool,
}

impl RunContext {
    fn new(run_id: String, options: SyncEngineOptions, now: DateTime<Local>) -> Self {
        // 默认时区偏移 = 本机（东正西负，分钟）；探测成功后被思源侧偏移覆盖
        let tz_offset_minutes = now.offset().local_minus_utc() / 60;
        Self {
            snapshot: SyncRunSnapshot {
                run_id: run_id.clone(),
                direction: options.direction,
                mode: options.mode,
                state: SyncRunState::Prechecking,
                started_at: now.with_timezone(&Utc).to_rfc3339_opts(chrono::SecondsFormat::Millis, true),
                finished_at: None,
                confirm_reasons: Vec::new(),
                counts: empty_counts(),
                docs_with_inbound_refs: 0,
                inbound_ref_count: 0,
                inbound_docs: None,
                progress: None,
                message: None,
                pending: None,
                issues: None,
            },
            plan: None,
            notebooks: Vec::new(),
            notebooks_plan: Vec::new(),
            notes: Vec::new(),
            planner_notes: Vec::new(),
            note_titles: BTreeMap::new(),
            doc_titles: BTreeMap::new(),
            encrypted_ids: Vec::new(),
            fingerprints: BTreeMap::new(),
            trash_note_ids: Vec::new(),
            remote_docs: BTreeMap::new(),
            remote_docs_ordered: Vec::new(),
            inbound_refs: None,
            guards: DeleteGuardContext {
                direction: options.direction,
                trust_delete_follow: false,
                rebuilt: false,
                endpoint_matches: false,
                list_complete: false,
                identities_verified: false,
            },
            identity_untrusted: false,
            rebuilt_this_run: false,
            tz_offset_minutes: tz_offset_minutes.into(),
            decision: None,
            overwrite_with_refs: false,
            deleted_doc_ids: Vec::new(),
            issues: Vec::new(),
            media_count: 0,
            media_bytes: 0,
            lossy_doc_count: 0,
            success_count: 0,
            fail_count: 0,
            done_count: 0,
            total_write: 0,
            phase: SyncPhase::Connect,
            last_progress_at: 0,
            cancel: Arc::new(AtomicBool::new(false)),
            finished: false,
            run_id,
            direction: options.direction,
            mode: options.mode,
            options,
        }
    }
}

// ---- 纯辅助 ----

fn now_ms() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_millis() as u64).unwrap_or(0)
}

fn now_of(parts: &Parts) -> DateTime<Local> {
    match parts.now {
        Some(f) => f(),
        None => Local::now(),
    }
}

/// ISO 8601 UTC 毫秒（与 JS toISOString 同形态：…T…Z）
fn now_iso(parts: &Parts) -> String {
    now_of(parts).with_timezone(&Utc).to_rfc3339_opts(chrono::SecondsFormat::Millis, true)
}

fn new_doc_id_of(parts: &Parts, now: &DateTime<Local>, entropy: Option<&str>) -> String {
    match parts.new_doc_id {
        Some(f) => f(now, entropy),
        None => new_doc_id(now, entropy),
    }
}

fn sleep_ms(parts: &Parts, ms: u64) {
    match parts.sleep {
        Some(f) => f(ms),
        None => std::thread::sleep(Duration::from_millis(ms)),
    }
}

/// 思源 14 位本地时间戳 → ISO 8601 UTC（按思源机器时区偏移换算，P0-17）。非法/越界返回空串。
pub fn stamp_to_iso(stamp: &str, offset_minutes: i64) -> String {
    if stamp.len() != 14 || !stamp.bytes().all(|b| b.is_ascii_digit()) {
        return String::new();
    }
    let parse = |range: std::ops::Range<usize>| -> Option<i32> { stamp[range].parse().ok() };
    let (Some(y), Some(mo), Some(d), Some(h), Some(mi), Some(s)) =
        (parse(0..4), parse(4..6), parse(6..8), parse(8..10), parse(10..12), parse(12..14))
    else {
        return String::new();
    };
    let (Some(date), Some(time)) = (NaiveDate::from_ymd_opt(y, mo as u32, d as u32), NaiveTime::from_hms_opt(h as u32, mi as u32, s as u32)) else {
        return String::new();
    };
    let ts = date.and_time(time).and_utc().timestamp() - offset_minutes * 60;
    match Utc.timestamp_opt(ts, 0).single() {
        Some(dt) => dt.to_rfc3339_opts(chrono::SecondsFormat::Millis, true),
        None => String::new(),
    }
}

fn empty_counts() -> SyncRunCounts {
    SyncRunCounts { added: 0, updated: 0, deleted: 0, conflicts: 0, skipped: 0, media_count: 0, media_bytes: 0 }
}

fn counts_from_plan(plan: &SyncPlan) -> SyncRunCounts {
    SyncRunCounts {
        added: plan.counts.added,
        updated: plan.counts.updated,
        deleted: plan.counts.deleted,
        conflicts: plan.counts.conflicts,
        skipped: plan.counts.skipped,
        media_count: 0,
        media_bytes: 0,
    }
}

/// ID 列表按单批上限切分（S9：每批 ≤ SQL_IN_BATCH）
fn chunk_ids(ids: &[String]) -> Vec<Vec<String>> {
    let mut out: Vec<Vec<String>> = Vec::new();
    let mut start = 0;
    while start < ids.len() {
        let end = (start + SQL_IN_BATCH).min(ids.len());
        out.push(ids[start..end].to_vec());
        start = end;
    }
    out
}

fn re_doc_id() -> &'static regex::Regex {
    static R: std::sync::OnceLock<regex::Regex> = std::sync::OnceLock::new();
    R.get_or_init(|| regex::Regex::new(DOC_ID_PATTERN).expect("doc-id pattern"))
}

fn re_attr_name() -> &'static regex::Regex {
    static R: std::sync::OnceLock<regex::Regex> = std::sync::OnceLock::new();
    R.get_or_init(|| regex::Regex::new(r"^custom-kb-[a-z-]+$").expect("attr-name"))
}

fn re_riff_attr() -> &'static regex::Regex {
    static R: std::sync::OnceLock<regex::Regex> = std::sync::OnceLock::new();
    R.get_or_init(|| regex::Regex::new(r"^custom-[a-z-]+$").expect("riff-attr"))
}

/// S9：单 ID 拼入 SQL 前必须通过形态校验
fn assert_doc_id(id: &str) -> Result<String, EngineError> {
    if !re_doc_id().is_match(id) {
        return Err(EngineError::Validation(format!("思源文档 ID 不合法，拒绝拼接 SQL：{id}")));
    }
    Ok(id.to_string())
}

fn row_str(row: &Value, key: &str) -> String {
    row.get(key).and_then(|v| v.as_str()).unwrap_or("").to_string()
}

fn row_i64(row: &Value, key: &str) -> i64 {
    row.get(key).and_then(|v| v.as_i64()).unwrap_or(0)
}

/// 文件 size + mtime（毫秒）；不可读返回 None（TS stat().catch(() => null) 同口径）
fn stat_info(path: &Path) -> Option<(u64, u64)> {
    let meta = std::fs::metadata(path).ok()?;
    let size = meta.len();
    let mtime = safe_fs::mtime_ms(path).ok()?;
    Some((size, mtime))
}

/// 流式 SHA-256（大视频文件不进内存）
fn file_sha256(path: &Path) -> Result<String, EngineError> {
    let mut hasher = Sha256::new();
    let file = std::fs::File::open(path).map_err(|e| CoreError::Io(e.to_string()))?;
    let mut reader = BufReader::new(file);
    let mut buf = vec![0u8; 64 * 1024];
    loop {
        let n = reader.read(&mut buf).map_err(|e| CoreError::Io(e.to_string()))?;
        if n == 0 {
            break;
        }
        hasher.update(&buf[..n]);
    }
    Ok(hasher.finalize().iter().map(|b| format!("{b:02x}")).collect())
}

fn sha256_hex_bytes(bytes: &[u8]) -> String {
    let mut hasher = Sha256::new();
    hasher.update(bytes);
    hasher.finalize().iter().map(|b| format!("{b:02x}")).collect()
}

/// CallOpts 构造：cancel 用克隆的 Arc 保活，取其中 &AtomicBool（避免跨可变调用的 E0502）
fn call_opts(cancel: &Arc<AtomicBool>) -> CallOpts<'_> {
    CallOpts { cancel: Some(&**cancel), ..Default::default() }
}

fn extname(path: &str) -> String {
    let base = path.rsplit(['/', '\\']).next().unwrap_or("");
    match base.rfind('.') {
        Some(idx) if idx > 0 => base[idx..].to_string(),
        _ => String::new(),
    }
}

// ---- P0-14 降级检测规则表（设计 1.9 / R8：集中可改，真实环境取样后只改这些常量与 SQL 模板） ----

/// 无法用本地 Markdown 完整表达的块类型（思源 blocks 表 type 列取值；设计 1.9 逐字清单）
const LOSSY_BLOCK_TYPES: [&str; 8] = ["s", "av", "iframe", "widget", "query_embed", "mindmap", "tabs", "callout"];

/// 块类型 → 中文标签（措辞取样后可集中调整）
fn lossy_label(block_type: &str) -> &str {
    match block_type {
        "s" => "超级块",
        "av" => "音视频块",
        "iframe" => "嵌入块",
        "widget" => "挂件",
        "query_embed" => "数据库",
        "mindmap" => "画板",
        "tabs" => "超级块分组",
        "callout" => "提示块",
        other => other,
    }
}

/// 闪卡属性名（设计 1.9：attributes 中 custom-riff-decks 的计数）。
/// v3.9.0 同期引入的新闪卡格式存储方式【未核实】，真实环境取样后在此调整（验证清单 C2）。
const RIFF_DECK_ATTR: &str = "custom-riff-decks";

/// 正文顶部降级说明的固定标记（幂等识别：重复拉取或远端带回旧说明时替换而不是叠加）
const LOSSY_NOTICE_MARKER: &str = "【拉取降级说明】";

/// P0-14 降级检测结果（设计 1.9：三类汇总检测任一命中 → lossy）
struct LossyDetection {
    lossy: bool,
    /// 命中明细（简体中文「类型：N 处」，进正文说明与结果条目）
    details: Vec<String>,
}

/// 组装正文顶部的可见说明（设计 1.9：固定标记行 + 逐条类型与数量）
fn build_lossy_notice(details: &[String]) -> String {
    let mut lines = vec![format!(
        "> {LOSSY_NOTICE_MARKER}本篇含未能完整转换的内容，已按可读文本保留；请在思源中核对原文，推送本篇默认会被跳过。"
    )];
    for d in details {
        lines.push(format!("> - {d}"));
    }
    lines.join("\n")
}

/// 剥离正文顶部已有的降级说明（按固定标记识别；说明块 = 标记行起连续的引用行）
fn strip_lossy_notice(markdown: &str) -> String {
    let lines: Vec<&str> = markdown.split('\n').collect();
    let mut i = 0;
    while i < lines.len() && lines[i].trim().is_empty() {
        i += 1; // 跳过开头空行
    }
    if i >= lines.len() || !lines[i].contains(LOSSY_NOTICE_MARKER) {
        return markdown.to_string();
    }
    let mut j = i;
    while j < lines.len() && lines[j].trim_start().starts_with('>') {
        j += 1;
    }
    let rest = &lines[j..];
    let mut k = 0;
    while k < rest.len() && rest[k].trim().is_empty() {
        k += 1; // 去掉说明块后残留的开头空行
    }
    rest[k..].join("\n")
}

/// 统一说明条目：SQL 检测明细 + 静态识别兜底。
/// siyuan:// 超链接不进 refs 表（设计 1.9 边界表），refs 检测未覆盖时以静态计数补一行。
fn lossy_notice_parts(conv: &ConversionResult, detection: &LossyDetection) -> Vec<String> {
    let mut parts = detection.details.clone();
    let ref_covered = detection.details.iter().any(|d| d.starts_with("指向文档外的块引用"));
    if conv.lossy && !ref_covered {
        let static_count = conv.issues.iter().filter(|m| m.starts_with("含思源块引用")).count();
        parts.push(if static_count > 0 {
            format!("思源块引用/嵌入链接：{static_count} 处")
        } else {
            "思源专有形态（块引用/嵌入等）".to_string()
        });
    }
    parts
}

/// 结果列表的降级说明条目（设计 1.12 issues 通道）
fn lossy_issue_message(parts: &[String]) -> String {
    format!("含未能完整转换的内容：{}；正文顶部已加说明，推送本篇默认会被跳过", parts.join("；"))
}

/// 思源侧标签串 → 本地标签列表（拉取方向；分隔符兼容「、」与逗号）
fn parse_remote_tags(raw: Option<&str>) -> Vec<String> {
    match raw.map(str::trim) {
        None | Some("") => Vec::new(),
        Some(t) => t
            .split(['、', ','])
            .map(str::trim)
            .filter(|t| !t.is_empty())
            .map(str::to_string)
            .collect(),
    }
}

/// custom-kb-type 属性 → 笔记类型（非法值回退 note）
fn parse_note_type(raw: Option<&str>) -> NoteType {
    match raw.unwrap_or("note") {
        "note" => NoteType::Note,
        "link" => NoteType::Link,
        "video" => NoteType::Video,
        "music" => NoteType::Music,
        _ => NoteType::Note,
    }
}

// ---- 引擎 SQL 模板（与假思源 simSql 的形态一一对应；IN 列表只经 build_id_in_clause 校验拼接） ----

mod tpl {
    use super::{assert_doc_id, re_attr_name, re_riff_attr, EngineError, LOSSY_BLOCK_TYPES, RIFF_DECK_ATTR, SQL_IN_BATCH};
    use crate::siyuan::planner::build_id_in_clause;

    fn in_clause(ids: &[String]) -> Result<String, EngineError> {
        build_id_in_clause(ids).map_err(EngineError::from)
    }

    /// ① 按 ID 取文档行（更新/标题/标记列）
    pub fn doc_rows_by_ids(ids: &[String]) -> Result<String, EngineError> {
        Ok(format!(
            "SELECT id, updated, content AS title, box, hpath, parent_id FROM blocks \
             WHERE type = 'd' AND id IN ({}) ORDER BY id LIMIT {}",
            in_clause(ids)?,
            SQL_IN_BATCH
        ))
    }

    /// ② 按笔记本取文档行（分页）
    pub fn doc_rows_by_boxes(box_ids: &[String], offset: u64) -> Result<String, EngineError> {
        Ok(format!(
            "SELECT id, updated, content AS title, box, hpath, parent_id FROM blocks \
             WHERE type = 'd' AND box IN ({}) ORDER BY id LIMIT {} OFFSET {}",
            in_clause(box_ids)?,
            SQL_IN_BATCH,
            offset
        ))
    }

    /// ③ 按属性名取全部标记行（分页）；属性名必须过 custom-kb-* 形态校验
    pub fn attrs_by_name(name: &str, offset: u64) -> Result<String, EngineError> {
        if !re_attr_name().is_match(name) {
            return Err(EngineError::Validation(format!("属性名不合法，拒绝拼接 SQL：{name}")));
        }
        Ok(format!(
            "SELECT block_id, name, value FROM attributes WHERE name = '{name}' \
             ORDER BY block_id LIMIT {SQL_IN_BATCH} OFFSET {offset}"
        ))
    }

    /// ④ 文档被内部块引用的处数（def_block_id <> def_block_root_id 排除自引用）
    pub fn refs_by_doc_ids(ids: &[String]) -> Result<String, EngineError> {
        Ok(format!(
            "SELECT def_block_root_id AS doc_id, COUNT(DISTINCT block_id) AS ref_count FROM refs \
             WHERE def_block_root_id IN ({}) AND def_block_id <> def_block_root_id \
             AND root_id <> def_block_root_id GROUP BY def_block_root_id ORDER BY def_block_root_id LIMIT {SQL_IN_BATCH}",
            in_clause(ids)?
        ))
    }

    /// ⑤ 子文档计数（删除护栏）
    pub fn child_count(doc_id: &str) -> Result<String, EngineError> {
        let id = assert_doc_id(doc_id)?;
        Ok(format!("SELECT COUNT(*) AS child_count FROM blocks WHERE parent_id = '{id}' LIMIT 1"))
    }

    /// ⑥ 按文档 ID 批量取属性（身份重建用；每批 40 个文档）
    pub fn attrs_by_block_ids(ids: &[String]) -> Result<String, EngineError> {
        Ok(format!(
            "SELECT block_id, name, value FROM attributes WHERE block_id IN ({}) \
             ORDER BY block_id, name LIMIT {SQL_IN_BATCH}",
            in_clause(ids)?
        ))
    }

    /// ⑦ 无法完整转换的块类型计数（blocks 表 root_id 列归属文档；类型清单见 LOSSY_BLOCK_TYPES）
    pub fn lossy_block_type_counts(doc_id: &str) -> Result<String, EngineError> {
        let id = assert_doc_id(doc_id)?;
        let type_list = LOSSY_BLOCK_TYPES.iter().map(|t| format!("'{t}'")).collect::<Vec<_>>().join(", ");
        Ok(format!(
            "SELECT type AS block_type, COUNT(*) AS cnt FROM blocks \
             WHERE root_id = '{id}' AND type IN ({type_list}) \
             GROUP BY type ORDER BY type LIMIT {}",
            LOSSY_BLOCK_TYPES.len()
        ))
    }

    /// ⑧ 指向文档外的块引用计数（root_id=发起文档，def_block_root_id=被引用块所在文档）
    pub fn outbound_ref_count(doc_id: &str) -> Result<String, EngineError> {
        let id = assert_doc_id(doc_id)?;
        Ok(format!(
            "SELECT COUNT(*) AS outbound_ref_count FROM refs \
             WHERE root_id = '{id}' AND def_block_root_id <> '{id}' LIMIT 1"
        ))
    }

    /// ⑨ 闪卡属性计数（attributes 表 name=闪卡属性、root_id=文档）
    pub fn riff_deck_attr_count(doc_id: &str) -> Result<String, EngineError> {
        if !re_riff_attr().is_match(RIFF_DECK_ATTR) {
            return Err(EngineError::Validation(format!("属性名不合法，拒绝拼接 SQL：{RIFF_DECK_ATTR}")));
        }
        let id = assert_doc_id(doc_id)?;
        Ok(format!(
            "SELECT COUNT(*) AS riff_deck_count FROM attributes \
             WHERE name = '{RIFF_DECK_ATTR}' AND root_id = '{id}' LIMIT 1"
        ))
    }
}// ---- 引擎 ----

/// 同步引擎（管理器单任务约束：同一时刻至多一个进行中运行）
pub struct SiyuanSyncEngine {
    deps: EngineDeps,
    contexts: BTreeMap<String, RunContext>,
    current_run_id: Option<String>,
}

impl SiyuanSyncEngine {
    pub fn new(deps: EngineDeps) -> Self {
        Self { deps, contexts: BTreeMap::new(), current_run_id: None }
    }

    /// 是否有进行中的运行（管理器单任务约束用）
    pub fn has_active_run(&self) -> bool {
        self.current_run_id.is_some()
    }

    pub fn get_run(&self, run_id: &str) -> Option<SyncRunSnapshot> {
        self.contexts.get(run_id).map(|ctx| ctx.snapshot.clone())
    }

    /// 当前运行 ID（管理器映射快照用）
    pub fn get_current_run_id(&self) -> Option<&str> {
        self.current_run_id.as_deref()
    }

    // ---- 预检（设计 1.4：connect → scan；命中保护停 waiting-confirm，否则直接执行） ----

    pub fn precheck(&mut self, options: SyncEngineOptions) -> Result<SyncRunSnapshot, EngineError> {
        if options.direction == SyncDirection::Pull && options.notebook_ids.as_ref().map_or(true, |v| v.is_empty()) {
            return Err(EngineError::Validation("请至少勾选一个笔记本再开始拉取".into()));
        }
        let run_id = Uuid::new_v4().to_string();
        let mut parts = borrow_parts!(self);
        let now = now_of(&parts);
        let ctx = RunContext::new(run_id.clone(), options, now);
        self.contexts.insert(run_id.clone(), ctx);
        self.current_run_id = Some(run_id.clone());
        let ctx = self.contexts.get_mut(&run_id).expect("run just inserted");
        Ok(precheck_flow(ctx, &mut parts, &mut self.current_run_id))
    }

    // ---- 确认后续跑（waiting-confirm → running → completed） ----

    pub fn resume(&mut self, run_id: &str, decision: SyncEngineDecision) -> Result<SyncRunSnapshot, EngineError> {
        let mut parts = borrow_parts!(self);
        let ctx = self
            .contexts
            .get_mut(run_id)
            .ok_or_else(|| EngineError::Validation("同步运行不存在或不在等待确认状态".into()))?;
        if ctx.snapshot.state != SyncRunState::WaitingConfirm || ctx.plan.is_none() {
            return Err(EngineError::Validation("同步运行不存在或不在等待确认状态".into()));
        }
        let reasons = ctx.plan.as_ref().expect("checked above").confirm_reasons.clone();

        // S11：命中内部块引用必须带「继续覆盖」，否则拒绝并停留在 waiting-confirm
        if reasons.contains(&SyncConfirmReason::InboundRefs) && decision.overwrite_with_refs != Some(true) {
            return Err(EngineError::Validation("该运行包含内部块被引用的文档，请点击「继续覆盖」确认后才会写入".into()));
        }
        // 冲突未取舍：必须选「以本地为准 / 以思源为准」（一次选择作用于全部冲突篇，P0-11）
        if reasons.contains(&SyncConfirmReason::Conflict) && decision.conflict_choice.is_none() {
            return Err(EngineError::Validation("请选择冲突处理方向：以本地为准还是以思源为准".into()));
        }
        // P0-07：去向未确认时必须带 targetNotebookId
        let mut target_notebook_id: Option<String> = None;
        if reasons.contains(&SyncConfirmReason::TargetUnconfirmed) {
            let t = decision.target_notebook_id.as_deref().unwrap_or("").trim().to_string();
            if t.is_empty() {
                return Err(EngineError::Validation("请选择去向笔记本".into()));
            }
            // ctx.notebooks 是预检时的快照：去向可能是预检之后新建的专用笔记本 → 查不到时刷新一次再复核
            if !is_notebook_usable(ctx, &t) {
                ctx.notebooks = parts
                    .client
                    .ls_notebooks(&CallOpts { cancel: Some(&*ctx.cancel), ..Default::default() })?;
            }
            if !is_notebook_usable(ctx, &t) {
                return Err(EngineError::Validation("去向笔记本不存在或已关闭，请重新选择".into()));
            }
            target_notebook_id = Some(t);
        }
        // 删除决定映射（1.7 表）：skip-deletes 与阈值下的 confirm 都由 deletes_excluded 统一剔除
        let has_deletes = ctx.plan.as_ref().expect("checked above").counts.deleted > 0;

        ctx.decision = Some(SyncEngineDecision {
            decision: decision.decision,
            conflict_choice: decision.conflict_choice,
            overwrite_lossy: decision.overwrite_lossy,
            target_notebook_id: target_notebook_id.clone(),
            overwrite_with_refs: decision.overwrite_with_refs,
        });
        ctx.overwrite_with_refs = decision.overwrite_with_refs == Some(true);
        if target_notebook_id.is_some() {
            ctx.snapshot.message = None;
        }

        // 按用户选择重规划（计划器是纯函数，重放成本低）
        let replanned = {
            let rec = parts.store.record();
            let overwrite_lossy = decision.overwrite_lossy == Some(true);
            let input = build_plan_input(ctx, rec, target_notebook_id.as_deref(), decision.conflict_choice, overwrite_lossy);
            plan_sync(&input)
        };
        ctx.plan = Some(replanned.clone());
        apply_plan_to_snapshot(ctx, &replanned, ctx.rebuilt_this_run);

        // 删除项按决定剔除（skip-deletes / 阈值下的 confirm）
        if has_deletes && deletes_excluded(ctx) {
            let removed: Vec<SyncPlanItem> = replanned
                .items
                .iter()
                .filter(|i| i.action == SyncPlanAction::DeleteRemote || i.action == SyncPlanAction::TrashLocal)
                .cloned()
                .collect();
            let mut plan = replanned.clone();
            plan.items.retain(|i| i.action != SyncPlanAction::DeleteRemote && i.action != SyncPlanAction::TrashLocal);
            let permit_reason = delete_blocked_reason(ctx);
            for item in &removed {
                add_issue(
                    ctx,
                    Some(&item.note_id),
                    item.doc_id.as_deref(),
                    permit_reason.as_deref().unwrap_or("按你的选择，本次未执行删除"),
                );
            }
            ctx.plan = Some(plan);
            ctx.snapshot.counts = counts_from_plan(ctx.plan.as_ref().expect("just set"));
        } else if !replanned.delete_allowed && replanned.counts.deleted > 0 {
            // deleteAllowed=false：删除候选全部不执行，结果说明原因（保护①③④⑤）
            let permit_reason = delete_blocked_reason(ctx);
            let mut plan = replanned.clone();
            for item in plan
                .items
                .iter()
                .filter(|i| i.action == SyncPlanAction::DeleteRemote || i.action == SyncPlanAction::TrashLocal)
            {
                add_issue(ctx, Some(&item.note_id), item.doc_id.as_deref(), permit_reason.as_deref().unwrap_or("本次未执行删除"));
            }
            plan.items.retain(|i| i.action != SyncPlanAction::DeleteRemote && i.action != SyncPlanAction::TrashLocal);
            ctx.plan = Some(plan);
            ctx.snapshot.counts = counts_from_plan(ctx.plan.as_ref().expect("just set"));
        }

        Ok(execute_flow(ctx, &mut parts, &mut self.current_run_id))
    }

    /// 取消（幂等；waiting-confirm 与 running 都适用）
    pub fn cancel(&mut self, run_id: &str) {
        let mut parts = borrow_parts!(self);
        let Some(ctx) = self.contexts.get_mut(run_id) else { return };
        if ctx.finished {
            return;
        }
        if self.current_run_id.as_deref() == Some(run_id) {
            self.current_run_id = None;
        }
        if ctx.snapshot.state == SyncRunState::WaitingConfirm {
            ctx.snapshot.state = SyncRunState::Cancelled;
            ctx.snapshot.finished_at = Some(now_iso(&parts));
            ctx.snapshot.message = Some("已取消，两侧零写入".into());
            ctx.finished = true;
            persist_run_summary(ctx, &mut parts);
            return;
        }
        ctx.cancel.store(true, Ordering::Relaxed);
    }

    /// 应用退出前处置：运行落为 interrupted（下次启动可见，再次同步即续跑，1.12）
    pub fn mark_interrupted(&mut self) {
        let Some(run_id) = self.current_run_id.clone() else { return };
        let mut parts = borrow_parts!(self);
        let Some(ctx) = self.contexts.get_mut(&run_id) else { return };
        if ctx.finished {
            return;
        }
        ctx.cancel.store(true, Ordering::Relaxed);
        ctx.snapshot.state = SyncRunState::Interrupted;
        ctx.snapshot.finished_at = Some(now_iso(&parts));
        ctx.snapshot.message = Some(format!("上次同步被中断（已完成 {}/{}）", ctx.done_count, ctx.total_write));
        ctx.finished = true;
        self.current_run_id = None;
        persist_run_summary(ctx, &mut parts);
    }

    pub fn dispose(&mut self) {
        self.mark_interrupted();
        self.contexts.clear();
    }
}

// ---- 预检流程 ----

fn precheck_flow(ctx: &mut RunContext, parts: &mut Parts, current: &mut Option<String>) -> SyncRunSnapshot {
    emit(ctx, parts, SyncPhase::Connect, 0, 0, Some("正在连接思源…"), None);
    match run_precheck_inner(ctx, parts, current) {
        Ok(snapshot) => snapshot,
        Err(err) => fail_run(ctx, parts, current, &err),
    }
}

fn run_precheck_inner(ctx: &mut RunContext, parts: &mut Parts, current: &mut Option<String>) -> Result<SyncRunSnapshot, EngineError> {
    // connect：探测能力（只读实例推送与拉取都不可发起，UNCLEAR 第 5 条）
    let caps = parts.client.probe_capabilities(Some(&*ctx.cancel))?;
    if !caps.ok {
        let result = SiyuanClient::build_connection_result(&caps);
        return Err(EngineError::Abort(if result.ok {
            "无法连接思源".to_string()
        } else {
            result.message
        }));
    }
    if caps.readonly {
        return Err(EngineError::Abort("已连接，但该实例为只读模式：无法推送，也无法拉取".into()));
    }
    if let Some(offset) = caps.timezone_offset_minutes {
        ctx.tz_offset_minutes = offset;
    }
    ctx.notebooks = caps.notebooks;

    // scan：同步记录、本地清单、思源快照、保护上下文
    set_phase(ctx, SyncPhase::Scan);
    scan(ctx, parts)?;
    let record_target = parts.store.record().target.clone();
    let rebuilt_claimed = ctx.rebuilt_this_run;

    let mut plan = {
        let rec = parts.store.record();
        let input = build_plan_input(ctx, rec, None, None, false);
        plan_sync(&input)
    };

    // 裁定⑭：去向笔记本已被关闭或删除 → 引擎级 target-unconfirmed（计划器只管空去向）
    if ctx.direction == SyncDirection::Push && !record_target.is_empty() && !is_notebook_usable(ctx, &record_target) {
        if !plan.confirm_reasons.contains(&SyncConfirmReason::TargetUnconfirmed) {
            plan.confirm_reasons.push(SyncConfirmReason::TargetUnconfirmed);
            plan.confirm_reasons.sort_by_key(|r| REASON_ORDER.iter().position(|x| x == r).unwrap_or(usize::MAX));
        }
    }
    ctx.plan = Some(plan.clone());
    apply_plan_to_snapshot(ctx, &plan, rebuilt_claimed);
    // 推送方向的媒体预检：需要上传的文件数与总字节（预览与结果都展示）
    if ctx.direction == SyncDirection::Push {
        let (count, bytes) = count_planned_media(&plan, ctx, parts)?;
        ctx.media_count = count;
        ctx.media_bytes = bytes;
        ctx.snapshot.counts.media_count = count;
        ctx.snapshot.counts.media_bytes = bytes;
    }

    let reasons = plan.confirm_reasons.clone();
    if reasons.is_empty() {
        // 常规小范围变更：自动继续执行（P0-10「一次点击即完成」）
        return Ok(execute_flow(ctx, parts, current));
    }
    if ctx.mode == SyncMode::Auto {
        // S10/S11：自动推送命中任何保护 → 零写入 + 常驻提示
        return Ok(pause_auto(ctx, &plan, parts, current));
    }
    // 等待确认：运行保持「进行中」（currentRunId 不清、不写 lastRuns），
    // 单任务约束与退出中断标记都依赖它；取消与确认路径各自收尾。
    ctx.snapshot.state = SyncRunState::WaitingConfirm;
    ctx.snapshot.finished_at = None;
    ctx.snapshot.issues = Some(preview_issues(ctx, &plan.items));
    Ok(ctx.snapshot.clone())
}

/// 自动推送命中保护：零写入 + 常驻提示（S10/S11）
fn pause_auto(ctx: &mut RunContext, plan: &SyncPlan, parts: &mut Parts, current: &mut Option<String>) -> SyncRunSnapshot {
    let mut pending: Vec<String> = Vec::new();
    if plan.counts.deleted > 0 {
        pending.push(format!("{} 篇删除待手动推送", plan.counts.deleted));
    }
    if plan.counts.conflicts > 0 {
        pending.push(format!("自动推送已暂停：{} 篇冲突待处理", plan.counts.conflicts));
    }
    let docs_with_refs = plan
        .items
        .iter()
        .filter(|i| (i.action == SyncPlanAction::Update || i.conflict) && i.inbound_ref_count.unwrap_or(0) > 0)
        .count();
    if docs_with_refs > 0 {
        pending.push(format!("自动推送已暂停：{docs_with_refs} 篇文档的内部段落被引用，待手动推送确认"));
    }
    if plan.confirm_reasons.contains(&SyncConfirmReason::FirstSync) {
        pending.push("自动推送已暂停：首次同步需手动确认".into());
    }
    if plan.confirm_reasons.contains(&SyncConfirmReason::TargetUnconfirmed) {
        pending.push("自动推送已暂停：请先确认推送去向笔记本".into());
    }
    if plan.confirm_reasons.contains(&SyncConfirmReason::LargeScale) {
        pending.push(format!(
            "自动推送已暂停：变更规模较大（更新 {} 篇 / 新增 {} 篇），需手动确认",
            plan.counts.updated, plan.counts.added
        ));
    }
    ctx.snapshot.state = SyncRunState::Completed;
    ctx.snapshot.counts = empty_counts();
    ctx.snapshot.pending = Some(pending.clone());
    ctx.snapshot.issues = Some(preview_issues(ctx, &plan.items));
    ctx.snapshot.message = Some(pending.first().cloned().unwrap_or_else(|| "自动推送已暂停".to_string()));
    ctx.finished = true;
    *current = None;
    persist_run_summary(ctx, parts);
    ctx.snapshot.clone()
}// ---- 执行（设计 1.4：running → completed / cancelled / failed；逐篇兜底不连坐） ----

fn execute_flow(ctx: &mut RunContext, parts: &mut Parts, current: &mut Option<String>) -> SyncRunSnapshot {
    match run_execute_inner(ctx, parts) {
        Ok(true) => {
            cancel_run(ctx, parts, current);
        }
        Ok(false) => {
            if *current == Some(ctx.run_id.clone()) {
                *current = None;
            }
            persist_run_summary(ctx, parts);
        }
        Err(err) => {
            if ctx.cancel.load(Ordering::Relaxed) || is_aborted(&err) {
                cancel_run(ctx, parts, current);
            } else {
                fail_run(ctx, parts, current, &err);
            }
        }
    }
    ctx.snapshot.clone()
}

/// 返回 Ok(true)=已取消；Ok(false)=已完成；Err=失败（由 execute_flow 分流收尾）
fn run_execute_inner(ctx: &mut RunContext, parts: &mut Parts) -> Result<bool, EngineError> {
    let plan_items: Vec<SyncPlanItem> = match &ctx.plan {
        Some(p) => p.items.clone(),
        None => return Err(EngineError::Validation("同步计划不存在".into())),
    };
    // 用户决定落盘：push 去向（P0-07）与拉取范围（P0-15）
    {
        let rec = parts.store.record_mut();
        if ctx.direction == SyncDirection::Push {
            if let Some(t) = ctx.decision.as_ref().and_then(|d| d.target_notebook_id.as_ref()).filter(|t| !t.is_empty()) {
                rec.target = t.clone();
            }
        }
        if ctx.direction == SyncDirection::Pull {
            if let Some(ids) = &ctx.options.notebook_ids {
                rec.pull_scope = PullScope { notebook_ids: ids.clone() };
            }
        }
    }
    ctx.snapshot.state = SyncRunState::Running;
    ctx.snapshot.finished_at = None;
    // push「以思源为准」冲突：计划器给 skip，引擎执行本地覆盖（P0-13）
    let writable: Vec<SyncPlanItem> = plan_items.iter().filter(|i| i.action != SyncPlanAction::Skip).cloned().collect();
    let siyuan_priority: Vec<SyncPlanItem> = if ctx.direction == SyncDirection::Push {
        plan_items
            .iter()
            .filter(|i| {
                i.action == SyncPlanAction::Skip
                    && i.conflict
                    && i.reason.as_deref().unwrap_or("").starts_with("以思源为准")
            })
            .cloned()
            .collect()
    } else {
        Vec::new()
    };
    let item_key = |i: &SyncPlanItem| format!("{}:{}", i.note_id, i.doc_id.clone().unwrap_or_default());
    let siyuan_priority_keys: HashSet<String> = siyuan_priority.iter().map(&item_key).collect();
    ctx.total_write = writable.len() + siyuan_priority.len();
    ctx.done_count = 0;
    ctx.success_count = 0;
    ctx.fail_count = 0;
    ctx.snapshot.counts = empty_counts();
    let mut media_by_note: BTreeMap<String, Vec<MediaMapping>> = BTreeMap::new();

    // media 阶段（push）：上传新增/变化的媒体，逐文件落盘（P0-09）
    if ctx.direction == SyncDirection::Push {
        set_phase(ctx, SyncPhase::Media);
        ctx.media_count = 0;
        ctx.media_bytes = 0;
        let plan = ctx.plan.clone().expect("plan checked above");
        let (planned_count, _) = count_planned_media(&plan, ctx, parts)?;
        let msg = if planned_count > 0 { Some(format!("正在上传 {planned_count} 个媒体文件…")) } else { None };
        emit(ctx, parts, SyncPhase::Media, 0, planned_count, msg.as_deref(), None);
        for item in &writable {
            if item.action != SyncPlanAction::Create && item.action != SyncPlanAction::Update {
                continue;
            }
            if ctx.cancel.load(Ordering::Relaxed) {
                break;
            }
            let note = match parts.notes.read(&item.note_id) {
                Ok(n) => n,
                Err(_) => continue, // 笔记消失：write 阶段兜底记问题
            };
            upload_note_media(ctx, parts, &note, &mut media_by_note)?;
        }
        ctx.snapshot.counts.media_count = ctx.media_count;
        ctx.snapshot.counts.media_bytes = ctx.media_bytes;
    }

    // write 阶段：逐篇执行，单篇失败不连坐（S5 意图先落盘）
    set_phase(ctx, SyncPhase::Write);
    let total_msg = if ctx.total_write > 0 { Some(format!("正在写入 {} 篇…", ctx.total_write)) } else { None };
    emit(ctx, parts, SyncPhase::Write, 0, ctx.total_write as u64, total_msg.as_deref(), None);
    let mut index = 0u64;
    for item in &writable {
        if ctx.cancel.load(Ordering::Relaxed) {
            break;
        }
        index += 1;
        run_one(ctx, parts, index, item, &mut media_by_note, false)?;
    }
    for item in &siyuan_priority {
        if ctx.cancel.load(Ordering::Relaxed) {
            break;
        }
        index += 1;
        run_one(ctx, parts, index, item, &mut media_by_note, true)?;
    }

    // 未写入的冲突/跳过计数（「以思源为准」已执行的除外）
    let mut planner_conflicts = 0u64;
    let mut planner_skips = 0u64;
    for item in &plan_items {
        if item.action != SyncPlanAction::Skip {
            continue;
        }
        if siyuan_priority_keys.contains(&item_key(item)) {
            continue;
        }
        if item.conflict {
            planner_conflicts += 1;
        } else {
            planner_skips += 1;
        }
    }
    ctx.snapshot.counts.conflicts = planner_conflicts;
    ctx.snapshot.counts.skipped += planner_skips;

    // S1：删除后等历史索引提交，复核可在思源数据历史找回（复核不到给显著提示，不回滚）
    if !ctx.deleted_doc_ids.is_empty() {
        sleep_ms(parts, 3000);
        for doc_id in ctx.deleted_doc_ids.clone() {
            let recoverable = parts
                .client
                .count_history(&doc_id, "delete", &CallOpts { cancel: Some(&*ctx.cancel), ..Default::default() })
                .unwrap_or(0)
                > 0;
            if !recoverable {
                add_issue_raw(
                    ctx,
                    None,
                    Some(&doc_id),
                    "文档已删除，但未能在思源数据历史中复核到备份，请到思源中确认",
                );
            }
        }
    }
    // 取消（逐篇检查信号 + 中止在途请求）
    if ctx.cancel.load(Ordering::Relaxed) {
        return Ok(true);
    }

    // verify 阶段：刷新写队列后收尾
    set_phase(ctx, SyncPhase::Verify);
    emit(ctx, parts, SyncPhase::Verify, ctx.total_write as u64, ctx.total_write as u64, Some("正在校验同步结果…"), None);
    let _ = parts.client.flush_transaction(Some(&*ctx.cancel)); // 每篇写入后已各自 flush，兜底刷新失败不改变完成状态

    // done
    set_phase(ctx, SyncPhase::Done);
    ctx.snapshot.state = SyncRunState::Completed;
    ctx.snapshot.finished_at = Some(now_iso(parts));
    // S3：该方向完整成功一次才置删除跟随信任；失败/取消/中断不恢复
    {
        let rec = parts.store.record_mut();
        if ctx.direction == SyncDirection::Push {
            rec.trust.push_delete_follow = ctx.fail_count == 0;
        } else {
            rec.trust.pull_delete_follow = ctx.fail_count == 0;
        }
        rec.endpoint_fp = ctx.options.endpoint_fp.clone();
    }
    ctx.snapshot.issues = Some(collect_issues(ctx, &plan_items, &siyuan_priority_keys));
    ctx.snapshot.message = Some(result_message(ctx));
    parts.store.save()?;
    ctx.finished = true;
    Ok(false)
}

fn run_one(
    ctx: &mut RunContext,
    parts: &mut Parts,
    index: u64,
    item: &SyncPlanItem,
    media_by_note: &mut BTreeMap<String, Vec<MediaMapping>>,
    force_local_update: bool,
) -> Result<(), EngineError> {
    let title = ctx.note_titles.get(&item.note_id).cloned();
    emit(ctx, parts, SyncPhase::Write, index, ctx.total_write as u64, None, title.as_deref());
    ctx.done_count += 1;
    let result = if force_local_update {
        apply_local_update(ctx, parts, item)
    } else {
        write_item(ctx, parts, item, media_by_note)
    };
    match result {
        Ok(()) => Ok(()),
        Err(err) => {
            if ctx.cancel.load(Ordering::Relaxed) || is_aborted(&err) {
                Err(err)
            } else {
                ctx.fail_count += 1;
                add_issue(ctx, Some(&item.note_id), item.doc_id.as_deref(), map_error_message(&err));
                Ok(())
            }
        }
    }
}

fn write_item(
    ctx: &mut RunContext,
    parts: &mut Parts,
    item: &SyncPlanItem,
    media_by_note: &mut BTreeMap<String, Vec<MediaMapping>>,
) -> Result<(), EngineError> {
    if ctx.direction == SyncDirection::Push {
        match item.action {
            SyncPlanAction::Create => apply_remote_create(ctx, parts, item, media_by_note),
            SyncPlanAction::Update => apply_remote_update(ctx, parts, item, media_by_note),
            SyncPlanAction::DeleteRemote => apply_remote_delete(ctx, parts, item),
            _ => Ok(()),
        }
    } else {
        match item.action {
            SyncPlanAction::Create => apply_local_create(ctx, parts, item),
            SyncPlanAction::Update => apply_local_update(ctx, parts, item),
            SyncPlanAction::TrashLocal => apply_local_trash(ctx, parts, item),
            _ => Ok(()),
        }
    }
}

// ---- 收尾 ----

fn cancel_run(ctx: &mut RunContext, parts: &mut Parts, current: &mut Option<String>) {
    ctx.snapshot.state = SyncRunState::Cancelled;
    ctx.snapshot.finished_at = Some(now_iso(parts));
    ctx.snapshot.message = Some(format!("已取消，已完成 {}/{} 篇", ctx.done_count, ctx.total_write));
    ctx.finished = true;
    if *current == Some(ctx.run_id.clone()) {
        *current = None;
    }
    persist_run_summary(ctx, parts);
}

fn fail_run(ctx: &mut RunContext, parts: &mut Parts, current: &mut Option<String>, err: &EngineError) -> SyncRunSnapshot {
    ctx.snapshot.state = SyncRunState::Failed;
    ctx.snapshot.finished_at = Some(now_iso(parts));
    ctx.snapshot.message = Some(map_error_message(err));
    ctx.finished = true;
    if *current == Some(ctx.run_id.clone()) {
        *current = None;
    }
    persist_run_summary(ctx, parts);
    ctx.snapshot.clone()
}

fn persist_run_summary(ctx: &mut RunContext, parts: &mut Parts) {
    {
        let rec = parts.store.record_mut();
        let summary = SyncRunSummary {
            run_id: ctx.run_id.clone(),
            direction: ctx.direction,
            mode: ctx.mode,
            state: ctx.snapshot.state,
            started_at: ctx.snapshot.started_at.clone(),
            finished_at: ctx.snapshot.finished_at.clone(),
            counts: ctx.snapshot.counts,
            message: ctx.snapshot.message.clone(),
        };
        rec.last_runs.insert(0, summary);
        rec.last_runs.truncate(LAST_RUNS_MAX);
    }
    let _ = parts.store.save();
}

// ---- 进度与快照辅助 ----

fn set_phase(ctx: &mut RunContext, phase: SyncPhase) {
    ctx.phase = phase;
}

fn emit(
    ctx: &mut RunContext,
    parts: &Parts,
    phase: SyncPhase,
    current: u64,
    total: u64,
    message: Option<&str>,
    current_item: Option<&str>,
) {
    let now = now_ms();
    // 阶段切换与最后一帧不节流，常规进度每 300ms 至多一条（P0-20）
    if !ctx.finished && now.saturating_sub(ctx.last_progress_at) < parts.throttle_ms && message.is_none() {
        return;
    }
    ctx.last_progress_at = now;
    let percent = if total > 0 {
        Some((((current as f64 / total as f64) * 100.0).round()).min(100.0) as u64)
    } else {
        None
    };
    let progress = SyncProgress {
        run_id: ctx.run_id.clone(),
        phase,
        current,
        total,
        percent,
        success_count: ctx.success_count,
        fail_count: ctx.fail_count,
        current_item: current_item.map(str::to_string),
        message: message.map(str::to_string),
    };
    ctx.snapshot.progress = Some(progress.clone());
    (parts.on_progress)(progress);
}

fn apply_plan_to_snapshot(ctx: &mut RunContext, plan: &SyncPlan, rebuilt_claimed: bool) {
    ctx.snapshot.confirm_reasons = plan.confirm_reasons.clone();
    ctx.snapshot.counts = counts_from_plan(plan);
    let inbound_items: Vec<&SyncPlanItem> = plan
        .items
        .iter()
        .filter(|i| (i.action == SyncPlanAction::Update || i.conflict) && i.inbound_ref_count.unwrap_or(0) > 0)
        .collect();
    ctx.snapshot.docs_with_inbound_refs = inbound_items.len() as u64;
    ctx.snapshot.inbound_ref_count = inbound_items.iter().map(|i| i.inbound_ref_count.unwrap_or(0)).sum();
    // 逐篇明细（预览可展开文档标题与引用处数、点击定位，S11）
    ctx.snapshot.inbound_docs = Some(
        inbound_items
            .iter()
            .map(|i| SyncInboundDoc {
                note_id: i.note_id.clone(),
                doc_id: i.doc_id.clone(),
                title: i
                    .doc_id
                    .as_deref()
                    .and_then(|d| ctx.doc_titles.get(d))
                    .or_else(|| ctx.note_titles.get(&i.note_id))
                    .cloned(),
                ref_count: i.inbound_ref_count.unwrap_or(0),
            })
            .collect(),
    );
    if rebuilt_claimed {
        ctx.snapshot.message = None; // 预览提示文案由管理器汇总（UNCLEAR 第 3 条）
    }
}

/// 只记问题、不计入跳过数（标题/标签清洗说明、转换降级说明等）
fn add_issue_raw(ctx: &mut RunContext, note_id: Option<&str>, doc_id: Option<&str>, message: impl Into<String>) {
    let title = note_id.and_then(|nid| ctx.note_titles.get(nid).cloned());
    ctx.issues.push(SyncRunIssue {
        note_id: note_id.map(str::to_string),
        doc_id: doc_id.map(str::to_string),
        title,
        message: message.into(),
    });
}

fn add_issue(ctx: &mut RunContext, note_id: Option<&str>, doc_id: Option<&str>, message: impl Into<String>) {
    add_issue_raw(ctx, note_id, doc_id, message);
    ctx.snapshot.counts.skipped += 1;
}

fn is_notebook_usable(ctx: &RunContext, notebook_id: &str) -> bool {
    ctx.notebooks.iter().any(|nb| nb.id == notebook_id && !nb.closed && !nb.encrypted)
}

/// 删除项是否被用户决定剔除（skip-deletes；阈值下 confirm 等同不删除）
fn deletes_excluded(ctx: &RunContext) -> bool {
    match ctx.decision.as_ref().map(|d| d.decision) {
        Some(ConfirmDecision::SkipDeletes) => true,
        Some(ConfirmDecision::Confirm) => ctx.plan.as_ref().map(|p| p.batch_delete_protected).unwrap_or(false),
        _ => false,
    }
}

/// deleteAllowed=false 时的中文原因（复用计划器的许可判定）
fn delete_blocked_reason(ctx: &RunContext) -> Option<String> {
    compute_delete_permit(&ctx.guards).reason
}

/// 计划器输入组装（scan 产出 + 记录切片 + 用户决定覆盖）
fn build_plan_input<'a>(
    ctx: &'a RunContext,
    rec: &'a SiyuanSyncRecord,
    target_override: Option<&'a str>,
    conflict_choice: Option<ConflictChoice>,
    overwrite_lossy: bool,
) -> PlanInput<'a> {
    PlanInput {
        direction: ctx.direction,
        mode: ctx.mode,
        // C106 范围排除供给面：加密笔记剔除（encryptedIds 空集 = notes 原引用零回归快路径）
        notes: &ctx.planner_notes,
        encrypted_ids: &ctx.encrypted_ids,
        fingerprints: &ctx.fingerprints,
        trash_note_ids: &ctx.trash_note_ids,
        record: PlanRecord {
            target: target_override.unwrap_or(&rec.target),
            items: &rec.items,
            tombstones: &rec.tombstones,
        },
        remote_docs: &ctx.remote_docs_ordered,
        notebooks: &ctx.notebooks_plan,
        thresholds: &ctx.options.thresholds,
        guards: ctx.guards,
        inbound_refs: ctx.inbound_refs.as_ref(),
        identity_untrusted: ctx.identity_untrusted,
        conflict_choice,
        overwrite_lossy,
    }
}

/// 预览问题项：计划器的跳过/冲突说明（预览与结果都展示，设计 1.12）
fn preview_issues(ctx: &RunContext, items: &[SyncPlanItem]) -> Vec<SyncRunIssue> {
    items
        .iter()
        .filter(|i| i.action == SyncPlanAction::Skip && !i.reason.as_deref().unwrap_or("").is_empty())
        .map(|i| SyncRunIssue {
            note_id: Some(i.note_id.clone()),
            doc_id: i.doc_id.clone(),
            title: ctx.note_titles.get(&i.note_id).cloned(),
            message: i.reason.clone().unwrap_or_default(),
        })
        .collect()
}

/// 最终问题列表：引擎运行问题 + 计划器跳过说明（去重；已执行的「以思源为准」除外）
fn collect_issues(ctx: &RunContext, plan_items: &[SyncPlanItem], exclude_keys: &HashSet<String>) -> Vec<SyncRunIssue> {
    let issue_key = |issue: &SyncRunIssue| {
        format!(
            "{}:{}:{}",
            issue.note_id.clone().unwrap_or_default(),
            issue.doc_id.clone().unwrap_or_default(),
            issue.message
        )
    };
    let mut out: Vec<SyncRunIssue> = Vec::new();
    let mut seen: HashSet<String> = HashSet::new();
    for issue in &ctx.issues {
        let key = issue_key(issue);
        if seen.contains(&key) {
            continue;
        }
        seen.insert(key);
        out.push(issue.clone());
    }
    for issue in preview_issues(ctx, plan_items) {
        let excl_key = format!(
            "{}:{}",
            issue.note_id.clone().unwrap_or_default(),
            issue.doc_id.clone().unwrap_or_default()
        );
        if exclude_keys.contains(&excl_key) {
            continue;
        }
        let key = issue_key(&issue);
        if seen.contains(&key) {
            continue;
        }
        seen.insert(key);
        out.push(issue);
    }
    out
}

fn result_message(ctx: &RunContext) -> String {
    let c = &ctx.snapshot.counts;
    let mut parts = vec![format!("同步完成：新增 {} 篇、更新 {} 篇、删除 {} 篇", c.added, c.updated, c.deleted)];
    if c.conflicts > 0 {
        parts.push(format!("{} 篇冲突按你的选择未覆盖", c.conflicts));
    }
    if c.skipped > 0 {
        parts.push(format!("{} 篇跳过或失败（详见列表）", c.skipped));
    }
    // P0-14（设计 1.12）：拉取命中的降级篇数汇总；逐篇明细在问题列表可点击定位
    if ctx.lossy_doc_count > 0 {
        parts.push(format!("{} 篇含未能完整转换的内容", ctx.lossy_doc_count));
    }
    if c.media_count > 0 {
        parts.push(format!("媒体 {} 个文件", c.media_count));
    }
    parts.join("；")
}// ---- scan：本地清单、身份重建、思源快照、护栏上下文（设计 1.4/1.8/1.9，S2–S4） ----

fn scan(ctx: &mut RunContext, parts: &mut Parts) -> Result<(), EngineError> {
    let load = parts.store.load()?;
    ctx.identity_untrusted = load.identity_untrusted;
    // 首次同步生成本库身份 ID（P0-08：记录丢失后也是先新造、再按 1.8 尝试找回；
    // 找回失败就带着新 ID 继续，绝不认领未经确认的身份）
    {
        let rec = parts.store.record_mut();
        if rec.vault_id.is_empty() {
            rec.vault_id = Uuid::new_v4().to_string();
        }
    }

    // 本地清单：列目录失败属整次同步失败（S4：清单不全不得删除）
    let notes = match parts.notes.list_all() {
        Ok(n) => n,
        Err(_) => return Err(EngineError::Abort("无法读取本地笔记目录，本次同步失败".into())),
    };
    ctx.notes = notes;
    for n in &ctx.notes {
        ctx.note_titles.insert(n.meta.id.clone(), n.meta.title.clone());
    }
    let trash_files = parts.vault.list_trash_files()?;
    ctx.trash_note_ids = trash_files
        .iter()
        .filter_map(|rel| {
            let stem = Path::new(rel).file_stem().map(|s| s.to_string_lossy().to_string())?;
            if is_uuid(&stem) {
                Some(stem)
            } else {
                None
            }
        })
        .collect();
    let active_ids: HashSet<String> = ctx.notes.iter().map(|n| n.meta.id.clone()).collect();
    let trash_ids: HashSet<String> = ctx.trash_note_ids.iter().cloned().collect();
    // C106 范围排除（§5.6①②）：加密笔记剔除出计划器供给面；ctx.notes/note_titles 维持全面
    // （skip 披露标题解析 + 身份重建可认领 + S2 复核天然豁免）。
    ctx.encrypted_ids = ctx.notes.iter().filter(|n| n.encrypted == Some(true)).map(|n| n.meta.id.clone()).collect();
    ctx.planner_notes = ctx.notes.iter().filter(|n| n.encrypted != Some(true)).cloned().collect();

    // 记录丢失/损坏 → 先按思源侧同步标记重建身份（1.8，P0-08），再取快照
    let items_empty = parts.store.record().items.is_empty();
    if load.identity_untrusted || items_empty {
        let claimed = recover_identity(ctx, parts, &active_ids, &trash_ids)?;
        ctx.rebuilt_this_run = claimed;
    }

    // 内容指纹（1.9：媒体 size+mtime 变化 → 视同笔记有变化，P0-04）
    let mut fingerprints: BTreeMap<String, String> = BTreeMap::new();
    for note in &ctx.notes {
        let mut fp = note_fingerprint(note);
        let refs = extract_local_media_refs(&note.body);
        if !refs.is_empty() {
            let mut changed: Vec<String> = Vec::new();
            for r in &refs {
                let asset = match parts.store.record().assets.get(&r.raw) {
                    Some(a) => a.clone(),
                    None => continue,
                };
                let abs = match parts.vault.resolve_safe(&r.raw) {
                    Ok(p) => p,
                    Err(_) => continue,
                };
                let st = match stat_info(&abs) {
                    Some(s) => s,
                    None => continue,
                };
                if st.0 != asset.size || st.1 != asset.mtime_ms {
                    changed.push(r.raw.clone());
                }
            }
            if !changed.is_empty() {
                fp = sha256_hex(&format!("{fp}|{}", changed.join(",")));
            }
        }
        fingerprints.insert(note.meta.id.clone(), fp);
    }
    ctx.fingerprints = fingerprints;

    // 笔记本状态与本次勾选
    let selected: HashSet<String> = if ctx.direction == SyncDirection::Pull {
        ctx.options.notebook_ids.clone().unwrap_or_default().into_iter().collect()
    } else {
        HashSet::new()
    };
    ctx.notebooks_plan = ctx
        .notebooks
        .iter()
        .map(|nb| PlanNotebook { id: nb.id.clone(), closed: nb.closed, encrypted: nb.encrypted, selected: selected.contains(&nb.id) })
        .collect();

    // 思源快照：push 只查记录涉及的文档；pull 取全部已打开笔记本的完整清单（分页取全）
    let mut remote_docs_ordered: Vec<PlanRemoteDoc> = Vec::new();
    let mut pagination_complete = true;
    if ctx.direction == SyncDirection::Push {
        let doc_ids: Vec<String> = parts
            .store
            .record()
            .items
            .values()
            .map(|i| i.doc_id.clone())
            .filter(|id| re_doc_id().is_match(id))
            .collect();
        for batch in chunk_ids(&doc_ids) {
            let res = parts.client.sql(&tpl::doc_rows_by_ids(&batch)?, None, Some(&*ctx.cancel))?;
            if res.truncated {
                pagination_complete = false;
            }
            for row in &res.rows {
                if let Some(doc) = row_to_remote_doc(row, ctx.tz_offset_minutes, &mut ctx.doc_titles) {
                    remote_docs_ordered.push(doc);
                }
            }
        }
    } else {
        let open_box_ids: Vec<String> = ctx
            .notebooks
            .iter()
            .filter(|nb| !nb.closed && !nb.encrypted)
            .map(|nb| nb.id.clone())
            .collect();
        for batch in chunk_ids(&open_box_ids) {
            let mut offset = 0u64;
            loop {
                let res = parts.client.sql(&tpl::doc_rows_by_boxes(&batch, offset)?, None, Some(&*ctx.cancel))?;
                if res.truncated {
                    pagination_complete = false;
                }
                for row in &res.rows {
                    if let Some(doc) = row_to_remote_doc(row, ctx.tz_offset_minutes, &mut ctx.doc_titles) {
                        remote_docs_ordered.push(doc);
                    }
                }
                if (res.rows.len() as u64) < SQL_IN_BATCH as u64 {
                    break;
                }
                offset += SQL_IN_BATCH as u64;
            }
        }
        // custom-kb-note-id 标记（分页）：拉取的不复活判定与记录重建认领用
        let mut marks: BTreeMap<String, String> = BTreeMap::new();
        let mut offset = 0u64;
        loop {
            let res = parts.client.sql(&tpl::attrs_by_name(ATTR_NOTE_ID, offset)?, None, Some(&*ctx.cancel))?;
            if res.truncated {
                pagination_complete = false;
            }
            for row in &res.rows {
                let block_id = row_str(row, "block_id");
                let value = row_str(row, "value");
                if !block_id.is_empty() && !value.is_empty() {
                    marks.insert(block_id, value);
                }
            }
            if (res.rows.len() as u64) < SQL_IN_BATCH as u64 {
                break;
            }
            offset += SQL_IN_BATCH as u64;
        }
        for doc in &mut remote_docs_ordered {
            doc.note_id_mark = marks.get(&doc.doc_id).cloned();
        }
    }
    ctx.remote_docs = remote_docs_ordered.iter().map(|d| (d.doc_id.clone(), d.clone())).collect();
    ctx.remote_docs_ordered = remote_docs_ordered;

    // 上次中断残留的单项状态收敛（1.4：再次同步即续跑）
    normalize_interrupted(ctx, parts, &active_ids, &trash_ids)?;

    // inbound-refs（仅 push）：只对「本地有变化且已有 docId」的文档查引用数（1.16，S11）；
    // 查询失败属整次预检失败（拿不到引用数就无法履行 S11 保护）。
    if ctx.direction == SyncDirection::Push {
        let mut candidates: Vec<String> = Vec::new();
        for note in &ctx.notes {
            let item = match parts.store.record().items.get(&note.meta.id) {
                Some(i) => i,
                None => continue, // 纯新增不发该查询
            };
            if item.doc_id.is_empty() {
                continue;
            }
            if ctx.fingerprints.get(&note.meta.id).map(|fp| *fp == item.synced_hash).unwrap_or(false) {
                continue; // 本地无变化不查
            }
            candidates.push(item.doc_id.clone());
        }
        if !candidates.is_empty() {
            let mut inbound_refs: BTreeMap<String, u64> = BTreeMap::new();
            for batch in chunk_ids(&candidates) {
                let res = match parts.client.sql(&tpl::refs_by_doc_ids(&batch)?, None, Some(&*ctx.cancel)) {
                    Ok(r) => r,
                    Err(e) => {
                        return Err(EngineError::Abort(format!(
                            "内部块引用查询失败：{}",
                            map_error_message(&EngineError::from(e))
                        )))
                    }
                };
                if res.truncated {
                    pagination_complete = false;
                }
                for row in &res.rows {
                    let doc_id = row_str(row, "doc_id");
                    if !doc_id.is_empty() {
                        inbound_refs.insert(doc_id, row_i64(row, "ref_count").max(0) as u64);
                    }
                }
            }
            ctx.inbound_refs = Some(inbound_refs);
        }
    }

    // S4：清单完整性（笔记本关闭/被删、分页未取全、truncated → false）
    let mut list_complete = pagination_complete;
    let mut box_ids: Vec<String> = parts
        .store
        .record()
        .items
        .values()
        .map(|i| i.notebook_id.clone())
        .filter(|s| !s.is_empty())
        .collect();
    box_ids.sort();
    box_ids.dedup();
    for box_id in &box_ids {
        match ctx.notebooks.iter().find(|n| &n.id == box_id) {
            None => list_complete = false,
            Some(nb) => {
                if nb.closed {
                    list_complete = false;
                }
            }
        }
    }
    if ctx.direction == SyncDirection::Pull {
        for nb_id in &selected {
            match ctx.notebooks.iter().find(|n| &n.id == nb_id) {
                None => list_complete = false,
                Some(nb) => {
                    if nb.closed || nb.encrypted {
                        list_complete = false;
                    }
                }
            }
        }
    }

    // S2：push 删除候选逐一复核身份（笔记标记与本库标记都必须一致）；pull 无此复核
    let mut identities_verified = true;
    if ctx.direction == SyncDirection::Push {
        let entries: Vec<(String, String, String)> = parts
            .store
            .record()
            .items
            .iter()
            .map(|(note_id, item)| (note_id.clone(), item.doc_id.clone(), item.notebook_id.clone()))
            .collect();
        let vault_id = parts.store.record().vault_id.clone();
        for (note_id, doc_id, notebook_id) in entries {
            if active_ids.contains(&note_id) {
                continue; // 只有本地已删的笔记才产生 push 删除候选
            }
            if let Some(nb) = ctx.notebooks.iter().find(|n| n.id == notebook_id) {
                if nb.closed {
                    continue; // 已关闭笔记本不产生候选
                }
            }
            if !ctx.remote_docs.contains_key(&doc_id) {
                continue; // 文档已不存在，无需删除
            }
            match parts.client.get_block_attrs(&doc_id, &CallOpts { cancel: Some(&*ctx.cancel), ..Default::default() }) {
                Ok(attrs) => {
                    let note_ok = attrs.get(ATTR_NOTE_ID).map(String::as_str) == Some(note_id.as_str());
                    let vault_ok = attrs.get(ATTR_VAULT_ID).map(String::as_str) == Some(vault_id.as_str());
                    if !note_ok || !vault_ok {
                        identities_verified = false;
                    }
                }
                Err(_) => identities_verified = false,
            }
        }
    }

    let trust_delete_follow = if ctx.direction == SyncDirection::Push {
        parts.store.record().trust.push_delete_follow
    } else {
        parts.store.record().trust.pull_delete_follow
    };
    let endpoint_matches = parts.store.record().endpoint_fp == ctx.options.endpoint_fp;
    ctx.guards = DeleteGuardContext {
        direction: ctx.direction,
        trust_delete_follow,
        rebuilt: ctx.rebuilt_this_run,
        endpoint_matches,
        list_complete,
        identities_verified,
    };
    Ok(())
}

/// 快照文档行 → PlanRemoteDoc（ID 非法的行跳过；标题进 docTitles 供改名比较）
fn row_to_remote_doc(row: &Value, tz_offset_minutes: i64, doc_titles: &mut BTreeMap<String, String>) -> Option<PlanRemoteDoc> {
    let doc_id = row_str(row, "id");
    if !re_doc_id().is_match(&doc_id) {
        return None;
    }
    let title = row_str(row, "title");
    doc_titles.insert(doc_id.clone(), title);
    Some(PlanRemoteDoc {
        doc_id,
        notebook_id: row_str(row, "box"),
        h_path: row_str(row, "hpath"),
        updated: stamp_to_iso(&row_str(row, "updated"), tz_offset_minutes),
        note_id_mark: None,
    })
}

/// 记录丢失/损坏后的身份重建（设计 1.8，P0-08）：
/// 按思源文档上的 custom-kb-note-id 标记匹配本地笔记；匹配行的 custom-kb-vault-id
/// 只有唯一取值时才认领先份（写回 record.vaultId），否则一行都不认领、保留新造 ID。
/// 重建后 trust 两方向均置 false（本次绝不删除）；返回是否发生了认领。
fn recover_identity(
    ctx: &mut RunContext,
    parts: &mut Parts,
    active_ids: &HashSet<String>,
    trash_ids: &HashSet<String>,
) -> Result<bool, EngineError> {
    // 1. 分页取全部 custom-kb-note-id 标记行
    let mut marks: Vec<(String, String)> = Vec::new(); // (blockId, noteId)
    let mut offset = 0u64;
    loop {
        let res = parts.client.sql(&tpl::attrs_by_name(ATTR_NOTE_ID, offset)?, None, Some(&*ctx.cancel))?;
        for row in &res.rows {
            let block_id = row_str(row, "block_id");
            let value = row_str(row, "value");
            if re_doc_id().is_match(&block_id) && !value.is_empty() {
                marks.push((block_id, value));
            }
        }
        if (res.rows.len() as u64) < SQL_IN_BATCH as u64 {
            break;
        }
        offset += SQL_IN_BATCH as u64;
    }
    if marks.is_empty() {
        parts.store.mark_identity_trusted();
        return Ok(false);
    }
    // 2. 先定归属再认领：与本地笔记（含回收站）对得上的行，vault-id 唯一取值才采用
    let matched: Vec<(String, String)> = marks
        .iter()
        .filter(|(_, note_id)| active_ids.contains(note_id) || trash_ids.contains(note_id))
        .cloned()
        .collect();
    let mut valid_ids: Vec<String> = matched.iter().map(|(b, _)| b.clone()).collect();
    valid_ids.sort();
    valid_ids.dedup();
    let mut attrs_by_doc: BTreeMap<String, BTreeMap<String, String>> = BTreeMap::new();
    for batch in valid_ids.chunks(40) {
        // 每批 40 个文档，属性行不会触及单批上限
        let res = parts.client.sql(&tpl::attrs_by_block_ids(batch)?, None, Some(&*ctx.cancel))?;
        for row in &res.rows {
            let block_id = row_str(row, "block_id");
            if block_id.is_empty() {
                continue;
            }
            let name = row_str(row, "name");
            let value = row_str(row, "value");
            attrs_by_doc.entry(block_id).or_default().insert(name, value);
        }
    }
    let mut vault_ids: HashSet<String> = HashSet::new();
    for (block_id, _) in &matched {
        if let Some(v) = attrs_by_doc.get(block_id).and_then(|m| m.get(ATTR_VAULT_ID)) {
            if !v.is_empty() {
                vault_ids.insert(v.clone());
            }
        }
    }
    let mut adopted_vault_id: Option<String> = if vault_ids.len() == 1 { vault_ids.into_iter().next() } else { None };
    if adopted_vault_id.is_none() {
        let rec = parts.store.record();
        // 设计 1.8 第 2 步：记录已有身份且已有条目（部分丢失场景）→ 沿用原 vaultId
        if !rec.vault_id.is_empty() && !rec.items.is_empty() {
            adopted_vault_id = Some(rec.vault_id.clone());
        }
    }
    let adopted_vault_id = match adopted_vault_id {
        Some(v) => v,
        // 找不回身份：保留新造 ID，一行都不认领（预览给出「未找回」提示）
        None => {
            parts.store.mark_identity_trusted();
            return Ok(false);
        }
    };
    parts.store.record_mut().vault_id = adopted_vault_id.clone();
    // 3. 认领 vault-id 与本库一致的标记行（笔记活跃 → 认领条目；在回收站 → 留墓碑）
    let claimed_docs: Vec<(String, String)> = matched
        .iter()
        .filter(|(block_id, _)| {
            attrs_by_doc
                .get(block_id)
                .and_then(|m| m.get(ATTR_VAULT_ID))
                .map(|v| *v == adopted_vault_id)
                .unwrap_or(false)
        })
        .cloned()
        .collect();
    if claimed_docs.is_empty() {
        parts.store.mark_identity_trusted();
        return Ok(false);
    }
    let mut doc_rows: BTreeMap<String, Value> = BTreeMap::new();
    for batch in chunk_ids(&claimed_docs.iter().map(|(b, _)| b.clone()).collect::<Vec<_>>()) {
        let res = parts.client.sql(&tpl::doc_rows_by_ids(&batch)?, None, Some(&*ctx.cancel))?;
        for row in &res.rows {
            let id = row_str(row, "id");
            if !id.is_empty() {
                doc_rows.insert(id, row.clone());
            }
        }
    }
    let mut claimed = 0u64;
    for (block_id, note_id) in &claimed_docs {
        let row = match doc_rows.get(block_id) {
            Some(r) => r,
            None => continue, // 标记对不上实际文档：不认领
        };
        let attrs = attrs_by_doc.get(block_id).cloned().unwrap_or_default();
        let synced_updated_attr = attrs.get(ATTR_SYNCED_UPDATED).filter(|s| !s.is_empty()).cloned();
        let updated_iso = synced_updated_attr.unwrap_or_else(|| stamp_to_iso(&row_str(row, "updated"), ctx.tz_offset_minutes));
        let synced_at = now_iso(parts);
        if active_ids.contains(note_id) {
            let item = SyncItemRecord {
                doc_id: block_id.clone(),
                notebook_id: row_str(row, "box"),
                h_path: row_str(row, "hpath"),
                origin: SyncOrigin::Push,
                state: SyncItemState::Synced,
                synced_hash: attrs.get(ATTR_SYNCED_HASH).cloned().unwrap_or_default(),
                synced_remote_updated: updated_iso,
                synced_at,
                rebuilt: true,
                flags: SyncItemFlags { lossy: false, media_incomplete: false },
            };
            parts.store.record_mut().items.insert(note_id.clone(), item);
            claimed += 1;
        } else if trash_ids.contains(note_id) {
            let tombstone = SyncRecordTombstone { kind: TombstoneKind::LocalDeleted, at: synced_at, doc_id: block_id.clone() };
            parts.store.record_mut().tombstones.insert(note_id.clone(), tombstone);
            claimed += 1;
        }
    }
    // 重建后删除跟随两方向均不信任（设计 1.8④）
    {
        let rec = parts.store.record_mut();
        rec.trust.push_delete_follow = false;
        rec.trust.pull_delete_follow = false;
    }
    parts.store.save()?;
    parts.store.mark_identity_trusted();
    Ok(claimed > 0)
}

/// 上次中断残留的单项状态收敛（设计 1.4；push creating 与 deleting-remote 由计划器/执行幂等处理）
fn normalize_interrupted(
    ctx: &mut RunContext,
    parts: &mut Parts,
    active_ids: &HashSet<String>,
    trash_ids: &HashSet<String>,
) -> Result<(), EngineError> {
    let mut changed = false;
    let note_ids: Vec<String> = parts.store.record().items.keys().cloned().collect();
    for note_id in note_ids {
        let Some(mut item) = parts.store.record().items.get(&note_id).cloned() else { continue };
        if item.state == SyncItemState::Creating && ctx.direction == SyncDirection::Pull {
            if !active_ids.contains(&note_id) {
                // 笔记从未落盘：丢弃关联（拉取 noteId 是计划器新造的 UUID，丢弃安全，下次重拉）
                parts.store.record_mut().items.remove(&note_id);
                changed = true;
            } else if ctx.remote_docs.contains_key(&item.doc_id) {
                // 笔记已落盘但记录未完成：幂等补全记录（不重复写内容）
                let note = match parts.notes.read(&note_id) {
                    Ok(n) => n,
                    Err(_) => continue,
                };
                item.state = SyncItemState::Synced;
                item.synced_hash = note_fingerprint(&note);
                if let Some(doc) = ctx.remote_docs.get(&item.doc_id) {
                    item.synced_remote_updated = doc.updated.clone();
                }
                item.synced_at = now_iso(parts);
                parts.store.record_mut().items.insert(note_id.clone(), item);
                changed = true;
            } else {
                // 文档也不存在：视为从未同步，丢弃关联
                parts.store.record_mut().items.remove(&note_id);
                changed = true;
            }
        } else if item.state == SyncItemState::TrashingLocal {
            if trash_ids.contains(&note_id) {
                // 笔记已移入回收站：补墓碑并移除关联
                let tombstone = SyncRecordTombstone {
                    kind: TombstoneKind::RemoteDeleted,
                    at: now_iso(parts),
                    doc_id: item.doc_id.clone(),
                };
                parts.store.record_mut().tombstones.insert(note_id.clone(), tombstone);
                parts.store.record_mut().items.remove(&note_id);
                changed = true;
            }
            // 笔记仍活跃：保留条目，计划器会重新给出 trash-local
        }
    }
    if changed {
        parts.store.save()?;
    }
    Ok(())
}// ---- 单项写入（顺序约定见设计 1.2；每步失败只影响该篇） ----

fn apply_remote_create(
    ctx: &mut RunContext,
    parts: &mut Parts,
    item: &SyncPlanItem,
    media_by_note: &BTreeMap<String, Vec<MediaMapping>>,
) -> Result<(), EngineError> {
    let target_notebook_id = parts.store.record().target.clone();
    if target_notebook_id.is_empty() || !is_notebook_usable(ctx, &target_notebook_id) {
        return Err(EngineError::Validation("请先选择去向笔记本再同步".into()));
    }
    let note = match parts.notes.read(&item.note_id) {
        Ok(n) => n,
        Err(_) => {
            add_issue(ctx, Some(&item.note_id), item.doc_id.as_deref(), "本地笔记已不存在，跳过");
            return Ok(());
        }
    };
    let now = now_of(parts);
    let doc_id = item
        .doc_id
        .clone()
        .filter(|s| !s.is_empty())
        .unwrap_or_else(|| new_doc_id_of(parts, &now, Some(&item.note_id)));
    // S5：先落盘意图（state=creating）再发第一个远端写请求；中断重跑按同一 docId 幂等续传
    let existing = parts.store.record().items.get(&item.note_id).cloned();
    let existing_rebuilt = existing.as_ref().map(|e| e.rebuilt).unwrap_or(false);
    let existing_flags = existing.map(|e| e.flags).unwrap_or(SyncItemFlags { lossy: false, media_incomplete: false });
    let synced_at = now_iso(parts);
    {
        let rec = parts.store.record_mut();
        rec.items.insert(
            item.note_id.clone(),
            SyncItemRecord {
                doc_id: doc_id.clone(),
                notebook_id: target_notebook_id.clone(),
                h_path: String::new(),
                origin: SyncOrigin::Push,
                state: SyncItemState::Creating,
                synced_hash: String::new(),
                synced_remote_updated: String::new(),
                synced_at: synced_at.clone(),
                rebuilt: existing_rebuilt,
                flags: existing_flags.clone(),
            },
        );
    }
    parts.store.save()?;

    let title_result = sanitize_doc_title(&note.meta.title);
    let tags_result = sanitize_tags(&note.meta.tags);
    if title_result.adjusted {
        if let Some(issue) = title_result.issue.as_ref() {
            add_issue_raw(ctx, Some(&item.note_id), item.doc_id.as_deref(), issue.clone());
        }
    }
    for issue in &tags_result.issues {
        add_issue_raw(ctx, Some(&item.note_id), item.doc_id.as_deref(), issue.clone());
    }
    let body = compose_siyuan_body(
        note.meta.note_type.as_str(),
        &note.body,
        note.meta.url.as_deref(),
        note.meta.summary.as_deref(),
    );
    let media = media_by_note.get(&item.note_id).cloned().unwrap_or_default();
    let conv = to_siyuan_markdown(&body, &media);
    for issue in &conv.issues {
        add_issue_raw(ctx, Some(&item.note_id), item.doc_id.as_deref(), issue.clone());
    }
    let tags_str = tags_result.tags.join(",");

    // 创建；invalidTitle 时用兜底标题重试一次（设计 1.10）；documentIDConflict 视为上次已创建
    let opts = CallOpts { cancel: Some(&*ctx.cancel), ..Default::default() };
    let mut attempt_title = title_result.title.clone();
    let created = loop {
        match parts.client.create_doc_by_parent(
            &CreateDocRequest {
                notebook: target_notebook_id.clone(),
                parent_id: None,
                id: doc_id.clone(),
                title: attempt_title.clone(),
                markdown: conv.markdown.clone(),
                tags: if tags_str.is_empty() { None } else { Some(tags_str.clone()) },
            },
            &opts,
        ) {
            Ok(c) => break Some(c),
            Err(e) => {
                // 幂等续跑：上次已创建，继续写属性
                if e.api_reason.as_deref() == Some("documentIDConflict") || e.api_commit_state.as_deref() == Some("documentIDConflict") {
                    break None;
                }
                if e.api_reason.as_deref() == Some("invalidTitle") {
                    if let Some(fb) = title_result.fallback_title.as_deref().filter(|fb| *fb != attempt_title.as_str()) {
                        attempt_title = fb.to_string();
                        continue;
                    }
                }
                return Err(e.into());
            }
        }
    };

    parts.client.flush_transaction(Some(&*ctx.cancel))?;
    let updated = reread_updated(ctx, parts, &doc_id)?;
    let fp = item.local_hash.clone().unwrap_or_else(|| note_fingerprint(&note));
    // 身份与元数据属性（S7：不含任何 Token/地址信息）
    let vault_id = parts.store.record().vault_id.clone();
    let mut attrs: BTreeMap<String, String> = BTreeMap::new();
    attrs.insert(ATTR_NOTE_ID.to_string(), note.meta.id.clone());
    attrs.insert(ATTR_VAULT_ID.to_string(), vault_id);
    attrs.insert(ATTR_TYPE.to_string(), note.meta.note_type.as_str().to_string());
    attrs.insert(ATTR_SYNCED_HASH.to_string(), fp.clone());
    attrs.insert(ATTR_SYNCED_UPDATED.to_string(), updated.clone());
    if !tags_str.is_empty() {
        attrs.insert("tags".to_string(), tags_str.clone());
    }
    if !note.meta.created_at.is_empty() {
        attrs.insert(ATTR_CREATED_AT.to_string(), note.meta.created_at.clone());
    }
    if let Some(url) = note.meta.url.as_deref().filter(|u| !u.is_empty()) {
        attrs.insert(ATTR_URL.to_string(), url.to_string());
    }
    if let Some(summary) = note.meta.summary.as_deref().filter(|s| !s.is_empty()) {
        attrs.insert(ATTR_SUMMARY.to_string(), summary.to_string());
    }
    parts.client.set_block_attrs(&doc_id, &attrs, &opts)?;
    let display_path = created.as_ref().map(|c| c.document.display_path.clone()).unwrap_or_default();
    let h_path = if !display_path.is_empty() { display_path } else { format!("/{}", title_result.title) };
    {
        let rec = parts.store.record_mut();
        rec.items.insert(
            item.note_id.clone(),
            SyncItemRecord {
                doc_id: doc_id.clone(),
                notebook_id: target_notebook_id.clone(),
                h_path,
                origin: SyncOrigin::Push,
                state: SyncItemState::Synced,
                synced_hash: fp.clone(),
                synced_remote_updated: updated,
                synced_at,
                rebuilt: existing_rebuilt,
                flags: SyncItemFlags { lossy: conv.lossy, media_incomplete: conv.media_incomplete },
            },
        );
    }
    parts.store.save()?;
    ctx.success_count += 1;
    ctx.snapshot.counts.added += 1;
    Ok(())
}

fn apply_remote_update(
    ctx: &mut RunContext,
    parts: &mut Parts,
    item: &SyncPlanItem,
    media_by_note: &BTreeMap<String, Vec<MediaMapping>>,
) -> Result<(), EngineError> {
    let doc_id = match item.doc_id.as_deref().filter(|s| re_doc_id().is_match(s)) {
        Some(s) => s.to_string(),
        None => return Err(EngineError::Validation("缺少有效的文档 ID，无法更新".into())),
    };
    let note = match parts.notes.read(&item.note_id) {
        Ok(n) => n,
        Err(_) => {
            add_issue(ctx, Some(&item.note_id), item.doc_id.as_deref(), "本地笔记已不存在，跳过");
            return Ok(());
        }
    };
    // S1：覆盖前确认历史快照已入索引；确认不了就不覆盖该篇
    if !ensure_history(&doc_id, ctx, parts) {
        add_issue(ctx, Some(&item.note_id), item.doc_id.as_deref(), "无法确认覆盖前快照（历史索引未收录），未覆盖该篇");
        return Ok(());
    }
    // S11：updateBlock 前再断言内部块引用保护
    if item.inbound_ref_count.unwrap_or(0) > 0 && !ctx.overwrite_with_refs {
        add_issue(ctx, Some(&item.note_id), item.doc_id.as_deref(), "内部块被引用且未确认「继续覆盖」，该篇未写入");
        return Ok(());
    }
    // S5：先落盘意图
    let existing = parts.store.record().items.get(&item.note_id).cloned();
    {
        let rec = parts.store.record_mut();
        if let Some(e) = rec.items.get_mut(&item.note_id) {
            e.state = SyncItemState::Updating;
        }
    }
    parts.store.save()?;

    let title_result = sanitize_doc_title(&note.meta.title);
    let tags_result = sanitize_tags(&note.meta.tags);
    if title_result.adjusted {
        if let Some(issue) = title_result.issue.as_ref() {
            add_issue_raw(ctx, Some(&item.note_id), item.doc_id.as_deref(), issue.clone());
        }
    }
    for issue in &tags_result.issues {
        add_issue_raw(ctx, Some(&item.note_id), item.doc_id.as_deref(), issue.clone());
    }
    let body = compose_siyuan_body(
        note.meta.note_type.as_str(),
        &note.body,
        note.meta.url.as_deref(),
        note.meta.summary.as_deref(),
    );
    let media = media_by_note.get(&item.note_id).cloned().unwrap_or_default();
    let conv = to_siyuan_markdown(&body, &media);
    for issue in &conv.issues {
        add_issue_raw(ctx, Some(&item.note_id), item.doc_id.as_deref(), issue.clone());
    }
    let tags_str = tags_result.tags.join(",");

    let cancel = ctx.cancel.clone();
    parts.client.update_block(&doc_id, &conv.markdown, &call_opts(&cancel))?;

    // 标题变化 → 改名（P0-06：文档 ID 不变）；笔记本根文档不能改名；改名失败只记问题
    let mut rename_failed = false;
    let remote_doc = ctx.remote_docs.get(&doc_id).cloned();
    let is_notebook_root = remote_doc.as_ref().map(|d| d.notebook_id == doc_id).unwrap_or(false);
    let snapshot_title = ctx.doc_titles.get(&doc_id).cloned().unwrap_or_default();
    if !is_notebook_root && title_result.title != snapshot_title {
        if let Err(e) = parts.client.rename_doc_by_id(&doc_id, &title_result.title, &call_opts(&cancel)) {
            let mut recovered = false;
            if e.api_reason.as_deref() == Some("invalidTitle") {
                if let Some(fb) = title_result.fallback_title.as_deref() {
                    if parts.client.rename_doc_by_id(&doc_id, fb, &call_opts(&cancel)).is_ok() {
                        recovered = true;
                    }
                }
            }
            if !recovered {
                rename_failed = true;
                add_issue_raw(
                    ctx,
                    Some(&item.note_id),
                    item.doc_id.as_deref(),
                    format!("正文已更新、标题未更新：{}", map_error_message(&EngineError::from(e))),
                );
            }
        }
    }

    parts.client.flush_transaction(Some(&*ctx.cancel))?;
    // 先重读 updated 再写属性：setBlockAttrs 不刷新 updated，这样 synced-updated 镜像即最新值
    let updated = reread_updated(ctx, parts, &doc_id)?;
    let fp = item.local_hash.clone().unwrap_or_else(|| note_fingerprint(&note));
    // 改名失败：不写回 syncedHash（下次推送整篇重做，设计 1.6）
    let write_back_hash = if rename_failed {
        existing.as_ref().map(|e| e.synced_hash.clone()).unwrap_or_default()
    } else {
        fp.clone()
    };
    let vault_id = parts.store.record().vault_id.clone();
    let mut attrs: BTreeMap<String, String> = BTreeMap::new();
    attrs.insert(ATTR_NOTE_ID.to_string(), note.meta.id.clone());
    attrs.insert(ATTR_VAULT_ID.to_string(), vault_id);
    attrs.insert(ATTR_TYPE.to_string(), note.meta.note_type.as_str().to_string());
    attrs.insert(ATTR_SYNCED_HASH.to_string(), write_back_hash.clone());
    attrs.insert(ATTR_SYNCED_UPDATED.to_string(), updated.clone());
    if !tags_str.is_empty() {
        attrs.insert("tags".to_string(), tags_str.clone());
    }
    if !note.meta.created_at.is_empty() {
        attrs.insert(ATTR_CREATED_AT.to_string(), note.meta.created_at.clone());
    }
    if let Some(url) = note.meta.url.as_deref().filter(|u| !u.is_empty()) {
        attrs.insert(ATTR_URL.to_string(), url.to_string());
    }
    if let Some(summary) = note.meta.summary.as_deref().filter(|s| !s.is_empty()) {
        attrs.insert(ATTR_SUMMARY.to_string(), summary.to_string());
    }
    parts.client.set_block_attrs(&doc_id, &attrs, &call_opts(&cancel))?;

    // 位置以思源当前所在为准（P0-06）
    let target = parts.store.record().target.clone();
    let notebook_id = remote_doc
        .as_ref()
        .map(|d| d.notebook_id.clone())
        .or_else(|| existing.as_ref().map(|e| e.notebook_id.clone()))
        .unwrap_or(target);
    let h_path = remote_doc
        .as_ref()
        .map(|d| d.h_path.clone())
        .or_else(|| existing.as_ref().map(|e| e.h_path.clone()))
        .unwrap_or_else(|| format!("/{}", title_result.title));
    let origin = existing.as_ref().map(|e| e.origin).unwrap_or(SyncOrigin::Push);
    let rebuilt = existing.as_ref().map(|e| e.rebuilt).unwrap_or(false);
    let synced_at = now_iso(parts);
    {
        let rec = parts.store.record_mut();
        rec.items.insert(
            item.note_id.clone(),
            SyncItemRecord {
                doc_id: doc_id.clone(),
                notebook_id,
                h_path,
                origin,
                state: SyncItemState::Synced,
                synced_hash: write_back_hash.clone(),
                synced_remote_updated: updated,
                synced_at,
                rebuilt,
                flags: SyncItemFlags { lossy: conv.lossy, media_incomplete: conv.media_incomplete },
            },
        );
    }
    parts.store.save()?;
    ctx.success_count += 1;
    ctx.snapshot.counts.updated += 1;
    Ok(())
}

fn apply_remote_delete(ctx: &mut RunContext, parts: &mut Parts, item: &SyncPlanItem) -> Result<(), EngineError> {
    let note_id = &item.note_id;
    let doc_id = match item.doc_id.as_deref().filter(|s| re_doc_id().is_match(s)) {
        Some(s) => s.to_string(),
        None => {
            add_issue(ctx, Some(note_id), item.doc_id.as_deref(), "缺少有效的文档 ID，未删除");
            return Ok(());
        }
    };
    // 护栏：文档在思源中含子文档时不删（级联删除对用户不可恢复）
    let child_res = parts.client.sql(&tpl::child_count(&doc_id)?, None, Some(&*ctx.cancel))?;
    let child_count = child_res.rows.first().map(|r| row_i64(r, "child_count").max(0) as u64).unwrap_or(0);
    if child_count > 0 {
        add_issue(
            ctx,
            Some(note_id),
            item.doc_id.as_deref(),
            format!("该文档在思源中含有 {child_count} 篇子文档，未删除，请手动处理"),
        );
        return Ok(());
    }
    // S2：删除前复核身份属性（笔记标记与本库标记都必须一致）
    let attrs = parts.client.get_block_attrs(&doc_id, &CallOpts { cancel: Some(&*ctx.cancel), ..Default::default() })?;
    let vault_id = parts.store.record().vault_id.clone();
    let note_ok = attrs.get(ATTR_NOTE_ID).map(String::as_str) == Some(note_id.as_str());
    let vault_ok = attrs.get(ATTR_VAULT_ID).map(String::as_str) == Some(vault_id.as_str());
    if !note_ok || !vault_ok {
        add_issue(ctx, Some(note_id), item.doc_id.as_deref(), "身份复核未通过（笔记标记或库标记不一致），未删除");
        return Ok(());
    }
    // S5：先落盘意图（deleting-remote 重做幂等）
    {
        let rec = parts.store.record_mut();
        if let Some(e) = rec.items.get_mut(note_id) {
            e.state = SyncItemState::DeletingRemote;
        }
    }
    parts.store.save()?;
    if let Err(e) = parts.client.remove_doc_by_id(&doc_id, &CallOpts { cancel: Some(&*ctx.cancel), ..Default::default() }) {
        // 幂等续跑：快照里已没有该文档（上轮已删）→ 视为已删除
        let gone_from_snapshot = !ctx.remote_docs.contains_key(&doc_id);
        if !(e.kind == SiyuanErrorKind::Api && gone_from_snapshot) {
            return Err(e.into());
        }
    }
    // 删除记录条目：本地笔记与文档不再有关联
    parts.store.record_mut().items.remove(note_id);
    parts.store.save()?;
    ctx.success_count += 1;
    ctx.snapshot.counts.deleted += 1;
    ctx.deleted_doc_ids.push(doc_id);
    Ok(())
}

fn apply_local_trash(ctx: &mut RunContext, parts: &mut Parts, item: &SyncPlanItem) -> Result<(), EngineError> {
    let note_id = &item.note_id;
    let doc_id = match item.doc_id.as_deref().filter(|s| !s.is_empty()) {
        Some(s) => s.to_string(),
        None => {
            add_issue(ctx, Some(note_id), item.doc_id.as_deref(), "缺少文档 ID，未移入回收站");
            return Ok(());
        }
    };
    // 复核文档确实不存在（按 ID 在全部已打开笔记本复查；仍存在就不移入回收站）
    let res = parts.client.sql(
        &tpl::doc_rows_by_ids(&[doc_id.clone()])?,
        None,
        Some(&*ctx.cancel),
    )?;
    if !res.rows.is_empty() {
        add_issue(ctx, Some(note_id), item.doc_id.as_deref(), "文档仍存在于思源，未移入回收站");
        return Ok(());
    }
    // S5：先落盘意图（trashing-local 重做幂等）
    let at = now_iso(parts);
    {
        let rec = parts.store.record_mut();
        if let Some(e) = rec.items.get_mut(note_id) {
            e.state = SyncItemState::TrashingLocal;
        }
    }
    parts.store.save()?;
    // 本地删除即进 .trash（可还原；原子 rename，不在 notes/ 留临时文件）
    if !ctx.trash_note_ids.contains(note_id) {
        parts.notes.delete(note_id)?;
    }
    {
        let rec = parts.store.record_mut();
        rec.tombstones.insert(
            note_id.clone(),
            SyncRecordTombstone { kind: TombstoneKind::RemoteDeleted, at, doc_id: doc_id.clone() },
        );
        rec.items.remove(note_id);
    }
    parts.store.save()?;
    ctx.success_count += 1;
    ctx.snapshot.counts.deleted += 1;
    Ok(())
}

fn apply_local_create(ctx: &mut RunContext, parts: &mut Parts, item: &SyncPlanItem) -> Result<(), EngineError> {
    let note_id = &item.note_id;
    let doc_id = match item.doc_id.as_deref().filter(|s| re_doc_id().is_match(s)) {
        Some(s) => s.to_string(),
        None => return Err(EngineError::Validation("文档 ID 不合法，无法拉取".into())),
    };
    let doc = match ctx.remote_docs.get(&doc_id) {
        Some(d) => d.clone(),
        None => return Err(EngineError::Validation("文档在思源中不存在，无法拉取".into())),
    };
    let cancel = ctx.cancel.clone();
    let attrs = parts.client.get_block_attrs(&doc_id, &call_opts(&cancel))?;
    let exported = parts.client.export_md_content(&doc_id, &call_opts(&cancel))?;
    // P0-14 降级检测（设计 1.9 时序：导出后先检测，再下载资源）
    let detection = detect_lossy(&doc_id, ctx, parts)?;
    let refs = extract_remote_asset_refs(&exported.content);
    let mappings = download_note_assets(note_id, &refs, ctx, parts)?;
    let conv = from_siyuan_markdown(&exported.content, &mappings);
    let lossy = conv.lossy || detection.lossy;
    let raw_title = ctx.doc_titles.get(&doc_id).cloned().unwrap_or_else(|| {
        doc.h_path.trim_start_matches('/').split('/').next().unwrap_or("").to_string()
    });
    let title_result = sanitize_doc_title(&raw_title);
    if title_result.adjusted {
        if let Some(issue) = title_result.issue.as_ref() {
            add_issue_raw(ctx, Some(note_id), item.doc_id.as_deref(), issue.clone());
        }
    }
    for issue in &conv.issues {
        add_issue_raw(ctx, Some(note_id), item.doc_id.as_deref(), issue.clone());
    }
    // P0-17：updatedAt 取思源 updated（按思源时区换算），preserveUpdatedAt 防止本地时钟刷新
    let updated_at = if !doc.updated.is_empty() { doc.updated.clone() } else { now_iso(parts) };
    let url = attrs.get(ATTR_URL).filter(|s| !s.is_empty()).cloned();
    let summary = attrs.get(ATTR_SUMMARY).filter(|s| !s.is_empty()).cloned();
    let created_at_attr = attrs.get(ATTR_CREATED_AT).filter(|s| !s.is_empty()).cloned();
    // P0-14：先剥离顶部旧说明（远端可能带回曾被推回的说明），命中再在正文顶部加可见说明
    let mut body = strip_lossy_notice(&conv.markdown);
    if lossy {
        let notice_parts = lossy_notice_parts(&conv, &detection);
        body = format!("{}\n\n{}", build_lossy_notice(&notice_parts), body);
        ctx.lossy_doc_count += 1;
        add_issue_raw(ctx, Some(note_id), item.doc_id.as_deref(), lossy_issue_message(&notice_parts));
    }
    let note_rel = parts.vault.note_rel_path(note_id)?;
    let note_payload = Note {
        meta: FrontMatter {
            id: note_id.clone(),
            note_type: parse_note_type(attrs.get(ATTR_TYPE).map(String::as_str)),
            title: title_result.title.clone(),
            tags: parse_remote_tags(attrs.get("tags").map(String::as_str)),
            url,
            summary,
            favicon: None,
            created_at: created_at_attr.unwrap_or_else(|| now_iso(parts)),
            updated_at: updated_at.clone(),
            custom: None,
        },
        body,
        relative_path: note_rel.clone(),
        absolute_path: None,
        encrypted: None,
    };
    // S5：先落盘意图（state=creating）；中断重跑幂等
    let existing = parts.store.record().items.get(note_id).cloned();
    let is_resume = existing.as_ref().map(|e| e.doc_id == doc_id).unwrap_or(false);
    if !is_resume {
        let rec = SyncItemRecord {
            doc_id: doc_id.clone(),
            notebook_id: doc.notebook_id.clone(),
            h_path: doc.h_path.clone(),
            origin: SyncOrigin::Pull,
            state: SyncItemState::Creating,
            synced_hash: String::new(),
            synced_remote_updated: String::new(),
            synced_at: now_iso(parts),
            rebuilt: false,
            flags: SyncItemFlags { lossy, media_incomplete: conv.media_incomplete },
        };
        parts.store.record_mut().items.insert(note_id.clone(), rec);
        parts.store.save()?;
    }
    // 幂等兜底：笔记已落盘（上轮中断前写过）→ 走更新路径，不重复写一篇
    let note_abs = parts.vault.resolve_safe(&note_rel)?;
    if note_abs.exists() {
        let mut forced = item.clone();
        forced.doc_id = Some(doc_id.clone());
        return apply_local_update(ctx, parts, &forced);
    }
    parts.notes.create(&note_payload, &WriteOptions { preserve_updated_at: true })?;
    let fp = note_fingerprint(&note_payload);
    // 镜像身份属性（note-id/vault-id/指纹/updated），记录丢失后据此重建（1.8）
    let vault_id = parts.store.record().vault_id.clone();
    let mut mirror: BTreeMap<String, String> = BTreeMap::new();
    mirror.insert(ATTR_NOTE_ID.to_string(), note_id.clone());
    mirror.insert(ATTR_VAULT_ID.to_string(), vault_id);
    mirror.insert(ATTR_SYNCED_HASH.to_string(), fp.clone());
    mirror.insert(ATTR_SYNCED_UPDATED.to_string(), updated_at.clone());
    parts.client.set_block_attrs(&doc_id, &mirror, &call_opts(&cancel))?;
    parts.client.flush_transaction(Some(&*ctx.cancel))?;
    {
        let synced_at = now_iso(parts);
        let rec = parts.store.record_mut();
        if let Some(r) = rec.items.get_mut(note_id) {
            r.notebook_id = doc.notebook_id.clone();
            r.h_path = doc.h_path.clone();
            r.state = SyncItemState::Synced;
            r.synced_hash = fp.clone();
            r.synced_remote_updated = updated_at.clone();
            r.synced_at = synced_at;
            r.flags = SyncItemFlags { lossy, media_incomplete: conv.media_incomplete };
        }
    }
    parts.store.save()?;
    ctx.success_count += 1;
    ctx.snapshot.counts.added += 1;
    Ok(())
}

fn apply_local_update(ctx: &mut RunContext, parts: &mut Parts, item: &SyncPlanItem) -> Result<(), EngineError> {
    let note_id = &item.note_id;
    let doc_id = match item.doc_id.as_deref().filter(|s| re_doc_id().is_match(s)) {
        Some(s) => s.to_string(),
        None => return Err(EngineError::Validation("文档 ID 不合法，无法更新本地".into())),
    };
    let doc = ctx.remote_docs.get(&doc_id).cloned();
    // 乐观锁基准先读（与用户编辑的竞争窗口最小化）
    let NoteWithMtime { note: existing, mtime } = parts.notes.read_with_mtime(note_id)?;
    let cancel = ctx.cancel.clone();
    let exported = parts.client.export_md_content(&doc_id, &call_opts(&cancel))?;
    // P0-14 降级检测（设计 1.9 时序：导出后先检测，再下载资源）
    let detection = detect_lossy(&doc_id, ctx, parts)?;
    let refs = extract_remote_asset_refs(&exported.content);
    let mappings = download_note_assets(note_id, &refs, ctx, parts)?;
    let conv = from_siyuan_markdown(&exported.content, &mappings);
    let lossy = conv.lossy || detection.lossy;
    // 属性读取失败不阻断正文更新（身份已由记录确认）
    let attrs = parts.client.get_block_attrs(&doc_id, &call_opts(&cancel)).unwrap_or_default();
    let snapshot_title = ctx
        .doc_titles
        .get(&doc_id)
        .cloned()
        .unwrap_or_else(|| existing.meta.title.clone());
    let title_result = sanitize_doc_title(&snapshot_title);
    if title_result.adjusted {
        if let Some(issue) = title_result.issue.as_ref() {
            add_issue_raw(ctx, Some(note_id), item.doc_id.as_deref(), issue.clone());
        }
    }
    for issue in &conv.issues {
        add_issue_raw(ctx, Some(note_id), item.doc_id.as_deref(), issue.clone());
    }
    let updated_at = doc
        .as_ref()
        .map(|d| d.updated.clone())
        .filter(|s| !s.is_empty())
        .unwrap_or_else(|| now_iso(parts));
    // P0-14：先剥离顶部旧说明（重复拉取/远端带回旧说明时替换而不是叠加），命中再加新说明
    let mut body = strip_lossy_notice(&conv.markdown);
    if lossy {
        let notice_parts = lossy_notice_parts(&conv, &detection);
        body = format!("{}\n\n{}", build_lossy_notice(&notice_parts), body);
        ctx.lossy_doc_count += 1;
        add_issue_raw(ctx, Some(note_id), item.doc_id.as_deref(), lossy_issue_message(&notice_parts));
    }
    // S1：覆盖前旧版本入回收站（可经界面还原；标签可检索）
    parts.notes.snapshot_to_trash(&existing, "同步覆盖前的版本")?;
    let patch = Note {
        meta: FrontMatter {
            id: note_id.clone(),
            note_type: existing.meta.note_type,
            title: title_result.title.clone(),
            tags: attrs
                .get("tags")
                .map(|s| parse_remote_tags(Some(s.as_str())))
                .unwrap_or_else(|| existing.meta.tags.clone()),
            url: attrs
                .get(ATTR_URL)
                .filter(|s| !s.is_empty())
                .cloned()
                .or_else(|| existing.meta.url.clone()),
            summary: attrs
                .get(ATTR_SUMMARY)
                .filter(|s| !s.is_empty())
                .cloned()
                .or_else(|| existing.meta.summary.clone()),
            created_at: existing.meta.created_at.clone(),
            updated_at: updated_at.clone(),
            favicon: None,
            custom: None,
        },
        body,
        relative_path: existing.relative_path.clone(),
        absolute_path: None,
        encrypted: None,
    };
    match parts.notes.update_with_options(note_id, &patch, mtime, &WriteOptions { preserve_updated_at: true }) {
        Ok(_) => {}
        // 用户正在编辑：不覆盖（已入回收站的快照保留了本次同步前状态，无害）
        Err(CoreError::Conflict { .. }) | Err(CoreError::ConflictMessage(_)) => {
            add_issue(ctx, Some(note_id), item.doc_id.as_deref(), "本地编辑中，已跳过");
            return Ok(());
        }
        Err(e) => return Err(e.into()),
    }
    // 指纹以实际落盘内容为准
    let written = parts.notes.read(note_id)?;
    let fp = note_fingerprint(&written);
    let vault_id = parts.store.record().vault_id.clone();
    let mut mirror: BTreeMap<String, String> = BTreeMap::new();
    mirror.insert(ATTR_NOTE_ID.to_string(), note_id.clone());
    mirror.insert(ATTR_VAULT_ID.to_string(), vault_id);
    mirror.insert(ATTR_SYNCED_HASH.to_string(), fp.clone());
    mirror.insert(ATTR_SYNCED_UPDATED.to_string(), updated_at.clone());
    parts.client.set_block_attrs(&doc_id, &mirror, &call_opts(&cancel))?;
    parts.client.flush_transaction(Some(&*ctx.cancel))?;
    {
        let base = parts.store.record().items.get(note_id).cloned();
        let notebook_id = doc
            .as_ref()
            .map(|d| d.notebook_id.clone())
            .or_else(|| base.as_ref().map(|b| b.notebook_id.clone()))
            .unwrap_or_default();
        let h_path = doc
            .as_ref()
            .map(|d| d.h_path.clone())
            .or_else(|| base.as_ref().map(|b| b.h_path.clone()))
            .unwrap_or_default();
        let origin = base.as_ref().map(|b| b.origin).unwrap_or(SyncOrigin::Pull);
        let rebuilt = base.as_ref().map(|b| b.rebuilt).unwrap_or(false);
        let synced_at = now_iso(parts);
        let rec = parts.store.record_mut();
        rec.items.insert(
            note_id.clone(),
            SyncItemRecord {
                doc_id: doc_id.clone(),
                notebook_id,
                h_path,
                origin,
                state: SyncItemState::Synced,
                synced_hash: fp.clone(),
                synced_remote_updated: updated_at.clone(),
                synced_at,
                rebuilt,
                flags: SyncItemFlags { lossy, media_incomplete: conv.media_incomplete },
            },
        );
    }
    parts.store.save()?;
    ctx.success_count += 1;
    ctx.snapshot.counts.updated += 1;
    Ok(())
}

// ---- 降级检测（P0-14，设计 1.9） ----

/// 对本次拉取的一篇文档跑降级检测：三条汇总 SQL（tpl 集中管理，R8）——
/// ① 无法完整转换的块类型计数；② refs 表中指向文档外的块引用计数；③ 闪卡属性计数。
/// 任一命中 → lossy（调用方据此写标记与正文说明）。
/// 查询失败向上抛：由逐篇兜底记为失败、不写该篇——检测不了就不能确认「非降级」，
/// 静默放行会让未标记的降级笔记被回推覆盖思源原文（P0-14 的底线）。
fn detect_lossy(doc_id: &str, ctx: &RunContext, parts: &mut Parts) -> Result<LossyDetection, EngineError> {
    let mut details: Vec<String> = Vec::new();
    let type_res = parts.client.sql(&tpl::lossy_block_type_counts(doc_id)?, None, Some(&*ctx.cancel))?;
    for row in &type_res.rows {
        let block_type = row_str(row, "block_type");
        let cnt = row_i64(row, "cnt");
        if block_type.is_empty() || cnt <= 0 {
            continue;
        }
        details.push(format!("{}：{cnt} 处", lossy_label(&block_type)));
    }
    let ref_res = parts.client.sql(&tpl::outbound_ref_count(doc_id)?, None, Some(&*ctx.cancel))?;
    let ref_count = ref_res.rows.first().map(|r| row_i64(r, "outbound_ref_count")).unwrap_or(0);
    if ref_count > 0 {
        details.push(format!("指向文档外的块引用：{ref_count} 处"));
    }
    let riff_res = parts.client.sql(&tpl::riff_deck_attr_count(doc_id)?, None, Some(&*ctx.cancel))?;
    let riff_count = riff_res.rows.first().map(|r| row_i64(r, "riff_deck_count")).unwrap_or(0);
    if riff_count > 0 {
        details.push(format!("闪卡：{riff_count} 处"));
    }
    Ok(LossyDetection { lossy: !details.is_empty(), details })
}

// ---- 历史与重读 ----

/// S1：覆盖前建历史快照并确认已入 searchHistory 索引；确认不了返回 false（调用方不得覆盖）
fn ensure_history(doc_id: &str, ctx: &RunContext, parts: &mut Parts) -> bool {
    let opts = CallOpts { cancel: Some(&*ctx.cancel), ..Default::default() };
    if parts.client.create_doc_history(doc_id, &opts).is_err() {
        return false;
    }
    match parts.client.count_history(doc_id, "all", &opts) {
        Ok(total) => total > 0,
        Err(_) => false,
    }
}

/// 重读思源 updated（调用前须已 flushTransaction），按思源时区换算为 ISO
fn reread_updated(ctx: &RunContext, parts: &mut Parts, doc_id: &str) -> Result<String, EngineError> {
    let res = parts.client.sql(
        &tpl::doc_rows_by_ids(&[doc_id.to_string()])?,
        None,
        Some(&*ctx.cancel),
    )?;
    let row = match res.rows.first() {
        Some(r) => r,
        None => return Ok(String::new()),
    };
    Ok(stamp_to_iso(&row_str(row, "updated"), ctx.tz_offset_minutes))
}

// ---- 媒体（设计 1.11：流式传输、逐文件落盘、失败留占位不连坐） ----

/// 本次需要上传的媒体文件数与总字节（assets 命中且 size+mtime 未变的复用，不重传）
fn count_planned_media(plan: &SyncPlan, ctx: &RunContext, parts: &mut Parts) -> Result<(u64, u64), EngineError> {
    let candidate_ids: HashSet<String> = plan
        .items
        .iter()
        .filter(|i| i.action == SyncPlanAction::Create || i.action == SyncPlanAction::Update)
        .map(|i| i.note_id.clone())
        .collect();
    let mut refs: HashSet<String> = HashSet::new();
    for note in &ctx.notes {
        if !candidate_ids.contains(&note.meta.id) {
            continue;
        }
        for r in extract_local_media_refs(&note.body) {
            refs.insert(r.raw);
        }
    }
    let mut count = 0u64;
    let mut bytes = 0u64;
    for r in &refs {
        let abs = match parts.vault.resolve_safe(r) {
            Ok(p) => p,
            Err(_) => continue,
        };
        let st = match stat_info(&abs) {
            Some(s) => s,
            None => continue,
        };
        if let Some(asset) = parts.store.record().assets.get(r) {
            if !asset.remote_path.is_empty() && asset.size == st.0 && asset.mtime_ms == st.1 {
                continue; // 命中：不重传（P0-18）
            }
        }
        count += 1;
        bytes += st.0;
    }
    Ok((count, bytes))
}

fn file_base_name(path: &str) -> String {
    path.rsplit(['/', '\\']).next().unwrap_or("").to_string()
}

/// 上传一篇笔记的媒体：assets 记录命中即复用；每上传一个文件立即落盘记录（P0-09）
fn upload_note_media(
    ctx: &mut RunContext,
    parts: &mut Parts,
    note: &Note,
    media_by_note: &mut BTreeMap<String, Vec<MediaMapping>>,
) -> Result<(), EngineError> {
    let refs = extract_local_media_refs(&note.body);
    let mut mappings: Vec<MediaMapping> = Vec::new();
    if refs.is_empty() {
        media_by_note.insert(note.meta.id.clone(), mappings);
        return Ok(());
    }
    for r in &refs {
        if ctx.cancel.load(Ordering::Relaxed) {
            return Err(SiyuanError::new(SiyuanErrorKind::Aborted, "已取消").into());
        }
        let abs = parts.vault.resolve_safe(&r.raw)?;
        let st = match stat_info(&abs) {
            Some(s) => s,
            None => {
                mappings.push(MediaMapping { local_rel: r.raw.clone(), remote_path: None, error: Some("媒体文件不存在".into()) });
                continue;
            }
        };
        if let Some(asset) = parts.store.record().assets.get(&r.raw) {
            if !asset.remote_path.is_empty() && asset.size == st.0 && asset.mtime_ms == st.1 {
                // 命中：不重传（P0-18）
                mappings.push(MediaMapping { local_rel: r.raw.clone(), remote_path: Some(asset.remote_path.clone()), error: None });
                continue;
            }
        }
        // 登记偏差 1：每文件上传前推一条进度（TS 版为流式回调逐 tick）
        emit(
            ctx,
            parts,
            SyncPhase::Media,
            ctx.media_count,
            ctx.media_count + 1,
            None,
            Some(&file_base_name(&r.raw)),
        );
        match upload_one_media(parts, &r.raw, &abs, st, &ctx.cancel) {
            Ok(remote_path) => {
                ctx.media_count += 1;
                ctx.media_bytes += st.0;
                mappings.push(MediaMapping { local_rel: r.raw.clone(), remote_path: Some(remote_path), error: None });
            }
            Err(err) => {
                if ctx.cancel.load(Ordering::Relaxed) || is_aborted(&err) {
                    media_by_note.insert(note.meta.id.clone(), mappings);
                    return Err(err);
                }
                // 上传失败：原位置留占位并计入结果，不连坐其他内容（P0-19）
                let msg = match &err {
                    EngineError::Siyuan(se) if !se.message.is_empty() => se.message.clone(),
                    _ => "上传失败".to_string(),
                };
                mappings.push(MediaMapping { local_rel: r.raw.clone(), remote_path: None, error: Some(msg) });
            }
        }
    }
    media_by_note.insert(note.meta.id.clone(), mappings);
    Ok(())
}

fn upload_one_media(parts: &mut Parts, rel: &str, abs: &Path, st: (u64, u64), cancel: &Arc<AtomicBool>) -> Result<String, EngineError> {
    let sha = file_sha256(abs)?;
    let up = parts.client.upload_asset(UploadAssetOptions {
        local_path: abs,
        file_name: None,
        cancel: Some(cancel.clone()),
        on_progress: None,
    })?;
    {
        let rec = parts.store.record_mut();
        rec.assets.insert(
            rel.to_string(),
            SyncRecordAsset { sha256: sha, size: st.0, mtime_ms: st.1, remote_path: up.path.clone() },
        );
    }
    // 逐文件落盘：中断重跑不重传已完成文件（P0-09）
    parts.store.save()?;
    Ok(up.path)
}

/// 下载一篇笔记引用的思源资源：mediaLocal 命中且本地文件存在即复用；失败留占位（P0-19）
fn download_note_assets(
    note_id: &str,
    refs: &[RemoteAssetRef],
    ctx: &mut RunContext,
    parts: &mut Parts,
) -> Result<Vec<MediaMapping>, EngineError> {
    let mut mappings: Vec<MediaMapping> = Vec::new();
    if refs.is_empty() {
        return Ok(mappings);
    }
    let note_rel = parts.vault.note_rel_path(note_id)?;
    let temp_dir = ensure_temp_dir(parts)?;
    let mut seen: HashSet<String> = HashSet::new();
    for r in refs {
        if r.kind == MediaKind::Other {
            continue; // 附件：转换器留「附件未同步」占位
        }
        if seen.contains(&r.remote_path) {
            continue;
        }
        seen.insert(r.remote_path.clone());
        if ctx.cancel.load(Ordering::Relaxed) {
            return Err(SiyuanError::new(SiyuanErrorKind::Aborted, "已取消").into());
        }
        // 已拉取过且本地文件存在：直接复用（P0-18）
        let local = parts.store.record().media_local.get(&r.remote_path).cloned();
        if let Some(local) = local {
            if parts.vault.resolve_safe(&local.local_rel).map(|p| p.exists()).unwrap_or(false) {
                mappings.push(MediaMapping { local_rel: local.local_rel, remote_path: Some(r.remote_path.clone()), error: None });
                continue;
            }
        }
        let base_name = file_base_name(&r.remote_path);
        let file_name = if base_name.is_empty() { format!("asset-{}", seen.len()) } else { base_name };
        let temp_path = temp_dir.join(file_name);
        // 登记偏差 6：记录落盘失败按整篇失败上抛（TS 版落盘失败按媒体占位兜底）
        let outcome = download_one_asset(r, &temp_path, &note_rel, ctx, parts);
        match outcome {
            Ok((rel, sha, size)) => {
                let ml = SyncRecordMediaLocal { local_rel: rel.clone(), sha256: sha, size };
                parts.store.record_mut().media_local.insert(r.remote_path.clone(), ml);
                parts.store.save()?; // 逐文件落盘（P0-09 镜像）
                mappings.push(MediaMapping { local_rel: rel, remote_path: Some(r.remote_path.clone()), error: None });
            }
            Err(err) => {
                if ctx.cancel.load(Ordering::Relaxed) || is_aborted(&err) {
                    return Err(err);
                }
                let msg = match &err {
                    EngineError::Siyuan(se) if !se.message.is_empty() => se.message.clone(),
                    _ => "下载失败".to_string(),
                };
                mappings.push(MediaMapping { local_rel: String::new(), remote_path: Some(r.remote_path.clone()), error: Some(msg) });
            }
        }
        // 临时文件不进 notes/（取消后 notes/ 无临时文件，1.16 用例）
        let _ = std::fs::remove_file(&temp_path);
    }
    Ok(mappings)
}

fn download_one_asset(
    r: &RemoteAssetRef,
    temp_path: &Path,
    note_rel: &str,
    ctx: &RunContext,
    parts: &mut Parts,
) -> Result<(String, String, u64), EngineError> {
    parts.client.download_file(
        &r.remote_path,
        temp_path,
        &DownloadFileOptions { cancel: Some(ctx.cancel.clone()), on_progress: None },
    )?;
    let size = std::fs::metadata(temp_path).map_err(|e| CoreError::Io(e.to_string()))?.len();
    let temp_str = temp_path.to_string_lossy().to_string();
    let (rel, sha) = match r.kind {
        MediaKind::Image => {
            let buffer = std::fs::read(temp_path).map_err(|e| CoreError::Io(e.to_string()))?;
            let ext = extname(&r.remote_path);
            let rel = parts.media.save_image(note_rel, &buffer, if ext.is_empty() { None } else { Some(&ext) })?;
            (rel, sha256_hex_bytes(&buffer))
        }
        MediaKind::Video => {
            let rel = parts.media.save_video_by_copy(&temp_str, note_rel, Some(&*ctx.cancel))?;
            (rel, file_sha256(temp_path)?)
        }
        MediaKind::Audio => {
            let rel = parts.media.save_audio_by_copy(&temp_str, note_rel, Some(&*ctx.cancel))?;
            (rel, file_sha256(temp_path)?)
        }
        MediaKind::Other => return Err(EngineError::Other("附件类型不应进入下载".into())),
    };
    Ok((rel, sha, size))
}

fn ensure_temp_dir(parts: &Parts) -> Result<PathBuf, EngineError> {
    let dir = match parts.temp_dir {
        Some(d) => d.to_path_buf(),
        None => std::env::temp_dir().join(format!("kb-siyuan-{}", Uuid::new_v4())),
    };
    std::fs::create_dir_all(&dir).map_err(|e| CoreError::Io(e.to_string()))?;
    Ok(dir)
}