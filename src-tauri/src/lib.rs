//! 本地笔记本知识库桌面应用（Rust + Tauri 重构版）——IPC 命令层。
//!
//! 契约对齐 Electron 版：统一信封 `IpcResult<T> = {ok:true,data} | {ok:false,error:{code,message}}`；
//! 前端为 Electron 版 React 渲染层原样接入（window.kb shim → Tauri invoke，组件零改动）。
//! 本文件为阶段 1 POC：笔记 CRUD / 检索 / 标签 / 回收站 / 配置 / prefs / 目录选择的纵向切片；
//! 其余 IPC 面（媒体/视频/导入导出/备份/批量/思源/AI/SRS/剪藏/托盘等）在阶段 2-4 补齐。

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::collections::{BTreeMap, HashMap};
use std::io::{Read, Seek};
use std::path::PathBuf;
use std::sync::{Arc, Mutex};

use base64::{engine::general_purpose::STANDARD as B64, Engine as _};
use serde::{Deserialize, Serialize};
use tauri::{Emitter, Manager};
use tauri_plugin_dialog::DialogExt;

use kb_core::error::{CoreError, Result};
use kb_core::history::{HistoryService, HistorySource};
use kb_core::link_service::{FetchMeta, LinkFetcher, LinkMetaInput, LinkService};
use kb_core::media_service::MediaService;
use kb_core::note_crypto::{decrypt_note, encrypt_note, is_encrypted_file};
use kb_core::note_service::{NoteService, WriteOptions};
use kb_core::prefs::{PrefsService, SplitPatch, SmartFolder, ViewStatePatch};
use kb_core::related_notes::{build_related_index, score_related};
use kb_core::rename_refs::RenameRefsService;
use kb_core::search::SearchService;
use kb_core::srs::{filter_due_cards, parse_srs_cards, today_iso, SrsGrade, SRS_DUE_MAX};
use kb_core::srs_service::SrsService;
use kb_core::storage_service::StorageService;
use kb_core::summary_service::SummaryService;
use kb_core::tag_governance::TagGovernanceService;
use kb_core::tag_service::TagService;
use kb_core::template_service::TemplateService;
use kb_core::tokenizer::tokenize;
use kb_core::types::{Note, NoteType, SearchHit};
use kb_core::siyuan::client::SiyuanNotebook;
use kb_core::siyuan::engine::{ConfirmDecision, SyncProgress};
use kb_core::siyuan::planner::ConflictChoice;
use kb_core::siyuan::{ConnectionResult, SyncDirection, SyncMode};
use kb_core::vault::{MediaLayout, VaultService};
use kb_core::vault_watcher::VaultWatcher;
use kb_core::video::{DouyinResolved, VideoInfo, VideoProgress};

mod ai_client;
use ai_client::{AiAskAck, AiAskPayload, AiCancelPayload, AiClient, AiClientDeps, AiConfigSlice, AiKeyState};
mod clip;
use clip::{ClipFetchPayloadRust, ClipFetchResult, ClipSavePayloadRust};
mod backup_scheduler;
use backup_scheduler::{format_bytes_short, BackupProgressRust, BackupScheduleView, BackupScheduler, BackupSchedulerDeps};
use kb_core::backup::{is_backup_dir_valid, BackupRunContext, BackupService, RestorePreview};
mod bulk_manager;
use bulk_manager::{BulkDeps, BulkManager, BulkStartPayload, BulkUndoPayload};
use kb_core::bulk::{BulkProgress, BulkTrashCounts};
use kb_core::import::{ImportRunContext, ImportRunResult, ImportScanResult, ImportService};
mod export;
use export::{ExportHtmlPayloadRust, ExportHtmlResultRust, ExportPdfResultRust, NoteExportPdfPayloadRust};
mod summary_scheduler;
use summary_scheduler::{SummaryScheduler, SummarySchedulerDeps};
mod update_check;
use update_check::{check_for_update, fetch_latest_release_tag, UpdateCheckResultRust};
mod app_logger;
use app_logger::AppLogger;
mod window_bounds;
use window_bounds::{clamp_window_bounds, WindowBoundsInput, WorkArea};
mod shell;
mod media_server;
mod mcp_manager;
use mcp_manager::McpManager;
mod siyuan_manager;
use siyuan_manager::{ConfirmRequest, ConfigSlice, ConnectionSlice, SiyuanManagerDeps, SiyuanSyncManager, SyncServices};
mod video_douyin;
mod video_fetcher;
use video_fetcher::VideoFetcher;

// ---- IPC 信封（与 Electron src/shared/ipc.ts IpcResult 对齐）----

#[derive(Debug, Serialize)]
struct IpcError {
    code: String,
    message: String,
}

#[derive(Debug, Serialize)]
#[serde(untagged)]
enum Envelope<T> {
    Ok { ok: bool, data: T },
    Err { ok: bool, error: IpcError },
}

impl<T> Envelope<T> {
    fn ok(data: T) -> Self {
        Envelope::Ok { ok: true, data }
    }
    fn err(code: &str, message: impl Into<String>) -> Self {
        Envelope::Err {
            ok: false,
            error: IpcError {
                code: code.to_string(),
                message: message.into(),
            },
        }
    }
}

/// 统一吞错包装：命令体返回 Result，错误映射为信封（渲染层 unwrap 拆信封抛 KbError）。
fn wrap<T, F: FnOnce() -> Result<T>>(f: F) -> Envelope<T> {
    match f() {
        Ok(data) => Envelope::ok(data),
        Err(e) => Envelope::err(e.code(), e.to_string()),
    }
}

// ---- 应用配置（config.json；与 Electron AppConfig/AppConfigPublic 对齐）----

const DEFAULT_MCP_PORT: u16 = 37321;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct McpConfigRust {
    transport: String,
    port: u16,
    auto_start: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    allow_writes: Option<bool>,
}

impl Default for McpConfigRust {
    fn default() -> Self {
        Self {
            transport: "stdio".into(),
            port: DEFAULT_MCP_PORT,
            auto_start: false,
            allow_writes: None,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct SiyuanThresholdsRust {
    large_update_count: u32,
    large_create_count: u32,
    batch_delete_count: u32,
    batch_delete_ratio: f64,
}

impl Default for SiyuanThresholdsRust {
    fn default() -> Self {
        Self {
            large_update_count: 30,
            large_create_count: 100,
            batch_delete_count: 10,
            batch_delete_ratio: 0.5,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase", default)]
struct SiyuanConnectionRust {
    tested_fp: String,
    version: String,
    notebook_count: u32,
    readonly: bool,
    tested_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct SiyuanConfigRust {
    base_url: String,
    token: String,
    auto_push: bool,
    thresholds: SiyuanThresholdsRust,
    connection: SiyuanConnectionRust,
}

impl Default for SiyuanConfigRust {
    fn default() -> Self {
        Self {
            base_url: String::new(),
            token: String::new(),
            auto_push: false,
            thresholds: SiyuanThresholdsRust::default(),
            connection: SiyuanConnectionRust::default(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct ShortcutsRust {
    enabled: bool,
}

impl Default for ShortcutsRust {
    fn default() -> Self {
        Self { enabled: true }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct ReadingRust {
    font_size: String,
    line_width: String,
}

impl Default for ReadingRust {
    fn default() -> Self {
        Self {
            font_size: "medium".into(),
            line_width: "medium".into(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct ThemeRust {
    mode: String,
}

impl Default for ThemeRust {
    fn default() -> Self {
        Self { mode: "light".into() }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct ListRust {
    sort: String,
    density: String,
}

impl Default for ListRust {
    fn default() -> Self {
        Self {
            sort: "updated".into(),
            density: "standard".into(),
        }
    }
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct WindowBoundsRust {
    x: Option<f64>,
    y: Option<f64>,
    width: u32,
    height: u32,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct TemplatesRust {
    default_template: Option<String>,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct BackupRust {
    enabled: Option<bool>,
    frequency: Option<String>,
    retention: Option<u32>,
    dir: Option<String>,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct AiRust {
    enabled: Option<bool>,
    base_url: Option<String>,
    model: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct AppConfigRust {
    kb_root: String,
    media_layout: String,
    mcp: McpConfigRust,
    siyuan: SiyuanConfigRust,
    shortcuts: ShortcutsRust,
    reading: ReadingRust,
    theme: ThemeRust,
    list: ListRust,
    #[serde(skip_serializing_if = "Option::is_none")]
    window: Option<WindowBoundsRust>,
    #[serde(skip_serializing_if = "Option::is_none")]
    templates: Option<TemplatesRust>,
    #[serde(skip_serializing_if = "Option::is_none")]
    backup: Option<BackupRust>,
    #[serde(skip_serializing_if = "Option::is_none")]
    ai: Option<AiRust>,
}

impl Default for AppConfigRust {
    fn default() -> Self {
        Self {
            kb_root: String::new(),
            media_layout: "fixed".into(),
            mcp: McpConfigRust::default(),
            siyuan: SiyuanConfigRust::default(),
            shortcuts: ShortcutsRust::default(),
            reading: ReadingRust::default(),
            theme: ThemeRust::default(),
            list: ListRust::default(),
            window: None,
            templates: None,
            backup: None,
            ai: None,
        }
    }
}

/// 渲染层可见配置视图（siyuan token 掩码 + hasToken；ai apiKey 掩码 + hasKey）。
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct AppConfigPublicRust {
    kb_root: String,
    media_layout: String,
    mcp: McpConfigRust,
    siyuan: SiyuanConfigPublicRust,
    shortcuts: ShortcutsRust,
    reading: ReadingRust,
    theme: ThemeRust,
    list: ListRust,
    #[serde(skip_serializing_if = "Option::is_none")]
    window: Option<WindowBoundsRust>,
    #[serde(skip_serializing_if = "Option::is_none")]
    templates: Option<TemplatesRust>,
    #[serde(skip_serializing_if = "Option::is_none")]
    backup: Option<BackupRust>,
    #[serde(skip_serializing_if = "Option::is_none")]
    ai: Option<AiConfigPublicRust>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct SiyuanConfigPublicRust {
    base_url: String,
    token: &'static str,
    has_token: bool,
    connection_passed: bool,
    auto_push: bool,
    thresholds: SiyuanThresholdsRust,
    connection: SiyuanConnectionRust,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct AiConfigPublicRust {
    enabled: bool,
    base_url: String,
    model: String,
    api_key: &'static str,
    has_key: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    key_degraded: Option<bool>,
}

impl AppConfigRust {
    fn to_public(&self, ai_key_present: bool) -> AppConfigPublicRust {
        let has_token = !self.siyuan.token.is_empty();
        AppConfigPublicRust {
            kb_root: self.kb_root.clone(),
            media_layout: self.media_layout.clone(),
            mcp: self.mcp.clone(),
            siyuan: SiyuanConfigPublicRust {
                base_url: self.siyuan.base_url.clone(),
                token: "",
                has_token,
                // 思源未移植（阶段 4）：连接测试指纹未实现，恒 false（只读实例同口径视为未通过）
                connection_passed: false,
                auto_push: self.siyuan.auto_push,
                thresholds: self.siyuan.thresholds.clone(),
                connection: self.siyuan.connection.clone(),
            },
            shortcuts: self.shortcuts.clone(),
            reading: self.reading.clone(),
            theme: self.theme.clone(),
            list: self.list.clone(),
            window: self.window.clone(),
            templates: self.templates.clone(),
            backup: self.backup.clone(),
            ai: Some(AiConfigPublicRust {
                enabled: self.ai.as_ref().and_then(|a| a.enabled).unwrap_or(false),
                base_url: self.ai.as_ref().and_then(|a| a.base_url.clone()).unwrap_or_default(),
                model: self.ai.as_ref().and_then(|a| a.model.clone()).unwrap_or_default(),
                api_key: "",
                // 密钥存在性布尔披露（真实值仅存会话内存密钥链——渲染层接口面零残留）
                has_key: ai_key_present,
                // 偏差登记：Rust 无 safeStorage/DPAPI 加密持久化——密钥会话内存承载
                // （note_keys 同口径），keyDegraded=true 诚实披露「仅本次会话有效」
                key_degraded: Some(true),
            }),
        }
    }
}

/// 配置补丁（ConfigPatch 子集——POC 实现常用段；未知键忽略）。
#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct ConfigPatchRust {
    kb_root: Option<String>,
    media_layout: Option<String>,
    mcp: Option<McpConfigPatchRust>,
    list: Option<ListRustPatch>,
    theme: Option<ThemeRustPatch>,
    reading: Option<ReadingRustPatch>,
    shortcuts: Option<ShortcutsRustPatch>,
    templates: Option<TemplatesPatchRust>,
    backup: Option<BackupPatchRust>,
    ai: Option<AiPatchRust>,
    siyuan: Option<SiyuanPatchRust>,
}

/// 思源配置补丁（阶段 4 批 6d）：token 语义「省略=保持、空串=清除」——赋值语义天然满足
#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct SiyuanPatchRust {
    base_url: Option<String>,
    token: Option<String>,
    auto_push: Option<bool>,
    thresholds: Option<SiyuanThresholdsPatchRust>,
}

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct SiyuanThresholdsPatchRust {
    large_update_count: Option<u32>,
    large_create_count: Option<u32>,
    batch_delete_count: Option<u32>,
    batch_delete_ratio: Option<f64>,
}

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct TemplatesPatchRust {
    default_template: Option<String>,
}

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct BackupPatchRust {
    enabled: Option<bool>,
    frequency: Option<String>,
    retention: Option<u32>,
    dir: Option<String>,
}

/// AI 配置补丁（apiKey 专档 ai-secret.enc 阶段 4 承载：本补丁面忽略密钥字段）。
#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct AiPatchRust {
    enabled: Option<bool>,
    base_url: Option<String>,
    model: Option<String>,
    /// 密钥补丁三分支（省略=保持 / 空串=清除 / 非空=保存）——会话内存密钥链承载，
    /// config.json 永不落密钥（AiRust 无该字段——写侧天然剥离）。
    api_key: Option<String>,
}

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct McpConfigPatchRust {
    transport: Option<String>,
    port: Option<u16>,
    auto_start: Option<bool>,
    allow_writes: Option<Option<bool>>,
}

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct ListRustPatch {
    sort: Option<String>,
    density: Option<String>,
}

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct ThemeRustPatch {
    mode: Option<String>,
}

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct ReadingRustPatch {
    font_size: Option<String>,
    line_width: Option<String>,
}

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct ShortcutsRustPatch {
    enabled: Option<bool>,
}

// ---- 命令载荷/响应形状 ----

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct NoteListFilterRust {
    r#type: Option<NoteType>,
    tag: Option<String>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct NoteUpdatePayloadRust {
    id: String,
    patch: Note,
    base_mtime_ms: f64,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct NoteReadResultRust {
    note: Note,
    mtime_ms: u64,
    #[serde(skip_serializing_if = "Option::is_none")]
    auto_summary: Option<serde_json::Value>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct NoteListPayloadRust {
    notes: Vec<Note>,
    #[serde(skip_serializing_if = "Option::is_none")]
    auto_summaries: Option<BTreeMap<String, serde_json::Value>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    summary_gen: Option<serde_json::Value>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct McpStatusRust {
    pub running: bool,
    pub transport: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub port: Option<u16>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub pid: Option<u64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub detail: Option<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct SyncOverviewRust {
    run: Option<serde_json::Value>,
    last_runs: Vec<serde_json::Value>,
    auto_push_hint: Option<String>,
}

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct DialogChooseDirOptionsRust {
    title: Option<String>,
    default_path: Option<String>,
}

// ---- 应用状态 ----

struct AppState {
    notes: Arc<NoteService>,
    search: Arc<SearchService>,
    prefs: Arc<PrefsService>,
    tags: Arc<TagService>,
    history: HistoryService,
    summaries: Arc<SummaryService>,
    srs: Mutex<SrsService>,
    storage: StorageService,
    templates: TemplateService,
    tag_governance: TagGovernanceService,
    rename_refs: RenameRefsService,
    link: LinkService,
    link_fetcher: Arc<UreqFetcher>,
    media: Arc<MediaService>,
    /// 视频下载编排器（阶段 4 批 2；长任务面——命令层先 clone 出锁外执行）
    video: Arc<VideoFetcher>,
    /// 一键备份服务（阶段 4 批 4；单任务锁 + 白名单备份 + 保守还原——命令层先 clone 出锁外执行）
    backup: Arc<BackupService>,
    /// 导入生态服务（阶段 4 批 5；单任务锁 + 宽限解析 + 媒体本地化——命令层先 clone 出锁外执行）
    import: Arc<ImportService>,
    vault: VaultService,
    watcher: Option<VaultWatcher>,
    /// C106 会话密钥库（noteId → passphrase；kbRoot 变更重建时随服务束清空——TS 同口径）。
    note_keys: Arc<Mutex<HashMap<String, String>>>,
    config: AppConfigRust,
}

type Shared = Mutex<AppState>;

fn config_path(app: &tauri::AppHandle) -> PathBuf {
    app.path()
        .app_config_dir()
        .unwrap_or_else(|_| PathBuf::from("."))
        .join("config.json")
}

fn index_dir(app: &tauri::AppHandle) -> PathBuf {
    app.path()
        .app_config_dir()
        .unwrap_or_else(|_| PathBuf::from("."))
        .join("index")
}

fn media_layout_of(s: &str) -> MediaLayout {
    if s == "flat" {
        MediaLayout::Flat
    } else {
        MediaLayout::Fixed
    }
}

fn build_services(app: &tauri::AppHandle, cfg: &AppConfigRust) -> Result<AppState> {
    let vault = VaultService::new(&cfg.kb_root, media_layout_of(&cfg.media_layout))?;
    vault.init()?;
    let note_keys = Arc::new(Mutex::new(HashMap::new()));
    let notes = Arc::new(NoteService::with_key_store(vault.clone(), note_keys.clone()));
    let search = Arc::new(SearchService::new(
        notes.clone(),
        index_dir(app).to_string_lossy().as_ref(),
    ));
    let prefs = Arc::new(PrefsService::new(vault.clone()));
    let tags = Arc::new(TagService::new(notes.clone()));
    let kb_root = cfg.kb_root.clone();
    let mut srs = SrsService::new(&kb_root);
    let _ = srs.load(); // 侧车缺失 → 空集；损坏 → 隔离降级（服务内纪律）
    let link_fetcher = Arc::new(UreqFetcher);
    let video = build_video_fetcher(app);
    let backup = build_backup_service(&vault, &notes, &prefs);
    let media = Arc::new(MediaService::new(vault.clone()));
    let import = Arc::new(ImportService::new(vault.clone(), notes.clone(), media.clone()));
    Ok(AppState {
        search,
        prefs,
        tags,
        history: HistoryService::new(vault.clone()),
        summaries: Arc::new(SummaryService::new(&kb_root)),
        srs: Mutex::new(srs),
        storage: StorageService::new(vault.clone()),
        templates: TemplateService::new(&kb_root),
        tag_governance: TagGovernanceService::new(notes.clone()),
        rename_refs: RenameRefsService::new(notes.clone()),
        link: LinkService::new(notes.clone(), Some(link_fetcher.clone())),
        link_fetcher,
        media,
        video,
        backup,
        import,
        vault: vault.clone(),
        watcher: None,
        note_keys,
        config: cfg.clone(),
        notes, // 置尾：前置字段经 notes.clone() 派生（结构体字面量按书写序求值）
    })
}

/// 视频下载编排器构建（Electron video-fetcher 的 DI 注入面）：engines 目录 = 应用配置目录/engines，
/// 进度事件 → video-progress 推送渲染层；cookie/抖音隐窗 provider 注入（video_douyin 模块）。
fn build_video_fetcher(app: &tauri::AppHandle) -> Arc<VideoFetcher> {
    let engines_dir = index_dir(app).with_file_name("engines");
    let app_emit = app.clone();
    let emit: Arc<dyn Fn(VideoProgress) + Send + Sync> = Arc::new(move |p: VideoProgress| {
        let _ = app_emit.emit("video-progress", p);
    });
    let app_cookie = app.clone();
    let cookie_provider: Arc<dyn Fn() -> Option<String> + Send + Sync> =
        Arc::new(move || video_douyin::export_douyin_cookies(&app_cookie));
    let app_douyin = app.clone();
    let douyin_resolver: Arc<dyn Fn(&str, &dyn Fn()) -> Option<DouyinResolved> + Send + Sync> =
        Arc::new(move |url: &str, on_captcha: &dyn Fn()| {
            video_douyin::resolve_douyin(&app_douyin, url, on_captcha)
        });
    Arc::new(VideoFetcher::new(
        engines_dir,
        emit,
        Some(cookie_provider),
        Some(douyin_resolver),
    ))
}

/// 一键备份服务构建（阶段 4 批 4）：history 注入 = 还原安全快照依赖（None 时还原逐篇 fail
/// 「无法保证可回退」——严格口径）；prefs 注入 = 备份成功终态 best-effort 记录 lastBackupAt。
fn build_backup_service(vault: &VaultService, notes: &Arc<NoteService>, prefs: &Arc<PrefsService>) -> Arc<BackupService> {
    Arc::new(BackupService::new(
        vault.clone(),
        notes.clone(),
        Some(HistoryService::new(vault.clone())),
        Some(prefs.clone()),
        env!("CARGO_PKG_VERSION"),
    ))
}

/// 目录监听（TS attachWatcher 同构）：外部变更 → 摘要缓存失效 + kb-changed 推送渲染层。
fn make_watcher(app: &tauri::AppHandle, vault: &VaultService, summaries: Arc<SummaryService>) -> VaultWatcher {
    let handle = app.clone();
    let cb: kb_core::vault_watcher::ChangeCallback = Arc::new(move |info| {
        summaries.invalidate_changed(&info.files);
        let _ = handle.emit("kb-changed", info.files.clone());
        // 思源自动推送防抖入口（批 6d）：开关判定在管理器内；未登记（启动早期）静默跳过
        if let Some(mgr) = handle.try_state::<SiyuanSyncManager>() {
            mgr.notify_local_changed(&info.files);
        }
        // 摘要首算增量续算（批 7d/C92）：watcher 失效链完成后按变更 id 入队（未登记 = 调度器未就绪，静默跳过）
        if let Some(sum_sched) = handle.try_state::<Arc<SummaryScheduler>>() {
            sum_sched.on_notes_changed(&info.files);
        }
    });
    VaultWatcher::new(vault.clone(), 300, cb)
}

/// 加载配置：Tauri config.json → 首启从 Electron 版 config.json 继承（一次性种子）→ 默认值。
fn load_config(app: &tauri::AppHandle) -> AppConfigRust {
    let path = config_path(app);
    if path.exists() {
        if let Ok(raw) = std::fs::read_to_string(&path) {
            if let Ok(mut cfg) = serde_json::from_str::<AppConfigRust>(&raw) {
                if !cfg.kb_root.is_empty() {
                    return cfg;
                }
                cfg.kb_root = default_kb_root(app);
                return cfg;
            }
        }
    }
    // 首启种子：读 Electron 版 userData 配置（%APPDATA%/local-knowledge-base/config.json），
    // 继承 kbRoot 等设置实现数据对拍；读不到则用默认。
    let seeded = electron_config_seed().and_then(|raw| serde_json::from_str::<AppConfigRust>(&raw).ok());
    let mut cfg = seeded.unwrap_or_default();
    if cfg.kb_root.is_empty() {
        cfg.kb_root = default_kb_root(app);
    }
    // 落盘为 Tauri 版配置（后续读写归本应用）
    save_config(app, &cfg);
    cfg
}

fn electron_config_seed() -> Option<String> {
    let appdata = std::env::var("APPDATA").ok()?;
    let path = PathBuf::from(appdata).join("local-knowledge-base").join("config.json");
    std::fs::read_to_string(path).ok()
}

fn default_kb_root(app: &tauri::AppHandle) -> String {
    app.path()
        .app_config_dir()
        .unwrap_or_else(|_| PathBuf::from("."))
        .join("kb-data")
        .to_string_lossy()
        .to_string()
}

fn save_config(app: &tauri::AppHandle, cfg: &AppConfigRust) {
    let path = config_path(app);
    if let Some(parent) = path.parent() {
        let _ = std::fs::create_dir_all(parent);
    }
    if let Ok(json) = serde_json::to_string_pretty(cfg) {
        let _ = std::fs::write(&path, json);
    }
}

/// C79 bounds 立即落盘（批 8c——Electron persistWindowBoundsNow 同构：outer bounds →
/// config.window 段 → save；best-effort 静默不阻断调用方）。防抖线程与 close 末次写共用。
fn persist_window_bounds_now(win: &tauri::WebviewWindow, app: &tauri::AppHandle) {
    let (Ok(pos), Ok(size)) = (win.outer_position(), win.outer_size()) else {
        return;
    };
    let st = app.state::<Shared>();
    let mut cfg = {
        let guard = st.lock().unwrap(); // 显式绑定（E0597 纪律：块尾 guard 临时值 drop 序）
        guard.config.clone()
    };
    cfg.window = Some(WindowBoundsRust {
        x: Some(pos.x as f64),
        y: Some(pos.y as f64),
        width: size.width,
        height: size.height,
    });
    save_config(app, &cfg);
    st.lock().unwrap().config = cfg;
}

fn build_state(app: &tauri::AppHandle) -> AppState {
    let cfg = load_config(app);
    let mut state = match build_services(app, &cfg) {
        Ok(s) => s,
        Err(e) => {
            // 知识库目录不可用时回落空目录服务（命令层报信封错误，不阻塞启动）
            eprintln!("[kb-rust] 服务构建失败: {e}");
            let vault = VaultService::new(".", MediaLayout::Fixed).unwrap();
            let note_keys = Arc::new(Mutex::new(HashMap::new()));
            let notes = Arc::new(NoteService::with_key_store(vault.clone(), note_keys.clone()));
            let search = Arc::new(SearchService::new(
                notes.clone(),
                index_dir(app).to_string_lossy().as_ref(),
            ));
            let link_fetcher = Arc::new(UreqFetcher);
            let prefs_fb = Arc::new(PrefsService::new(vault.clone()));
            let backup = build_backup_service(&vault, &notes, &prefs_fb);
            let media_fb = Arc::new(MediaService::new(vault.clone()));
            let import = Arc::new(ImportService::new(vault.clone(), notes.clone(), media_fb.clone()));
            AppState {
                search,
                prefs: prefs_fb,
                tags: Arc::new(TagService::new(notes.clone())),
                history: HistoryService::new(vault.clone()),
                summaries: Arc::new(SummaryService::new(".")),
                srs: Mutex::new(SrsService::new(".")),
                storage: StorageService::new(vault.clone()),
                templates: TemplateService::new("."),
                tag_governance: TagGovernanceService::new(notes.clone()),
                rename_refs: RenameRefsService::new(notes.clone()),
                link: LinkService::new(notes.clone(), Some(link_fetcher.clone())),
                link_fetcher,
                media: media_fb,
                video: build_video_fetcher(app),
                backup,
                import,
                vault,
                watcher: None,
                note_keys,
                config: cfg.clone(),
                notes, // 置尾：前置字段经 notes.clone() 派生
            }
        }
    };
    // 目录监听挂载（回落路径同样挂载——"." 目录监听无害降级）
    state.watcher = Some(make_watcher(app, &state.vault, state.summaries.clone()));
    if let Some(w) = state.watcher.as_mut() {
        w.start();
    }
    state
}

// ---- IPC 命令（POC 纵向切片）----

#[tauri::command]
fn config_get(
    _app: tauri::AppHandle,
    state: tauri::State<Shared>,
    ai_keys: tauri::State<AiKeyState>,
) -> Envelope<AppConfigPublicRust> {
    let s = state.lock().unwrap();
    let has_key = !ai_keys.0.lock().unwrap().is_empty();
    Envelope::ok(s.config.to_public(has_key))
}

/// ai 段保存前校验（validateAiPatch 同口径：baseUrl http/https scheme + 无空白——危险协议
/// 阻断坑 #8 纪律；空串 = 清除语义合法）。类型校验（model/enabled/apiKey 形态）由 serde
/// 类型面承载——UI 仅送形态正确值，类型错面走 invoke reject 非 VALIDATION 信封（偏差登记）。
fn validate_ai_patch(patch: &ConfigPatchRust) -> std::result::Result<(), CoreError> {
    if let Some(ai) = &patch.ai {
        if let Some(base_url) = &ai.base_url {
            let trimmed = base_url.trim();
            if !trimmed.is_empty() && !is_http_url(trimmed) {
                return Err(CoreError::Validation("AI 端点地址必须以 http:// 或 https:// 开头".into()));
            }
        }
    }
    Ok(())
}

/// http/https scheme + 非空无空白余部（^https?:\/\/\S+$ 同口径——大小写不敏感）。
fn is_http_url(s: &str) -> bool {
    let lower = s.to_ascii_lowercase();
    let rest = lower.strip_prefix("http://").or_else(|| lower.strip_prefix("https://")).unwrap_or("");
    !rest.is_empty() && !rest.chars().any(char::is_whitespace)
}

/// backup 段保存前校验（validateBackupPatch 同口径：字段值域 + dir 绝对路径库外第一闸 +
/// 组合规则 enabled=true 而 frequency/dir 缺失 → 拒绝保存；中文 ValidationError → VALIDATION 信封，
/// 渲染层近场披露不写半态）。dir 库外判定与 BackupScheduler 执行闸共用 is_backup_dir_valid 单一来源。
fn validate_backup_patch(current: &AppConfigRust, patch: &ConfigPatchRust) -> std::result::Result<(), CoreError> {
    let backup_patch = match &patch.backup {
        Some(b) => b,
        None => return Ok(()),
    };
    // frequency 值域（enabled 为 Option<bool> 类型恒合法——零运行时类型检查）
    if let Some(f) = &backup_patch.frequency {
        if f != "daily" && f != "weekly" {
            return Err(CoreError::Validation("备份频率仅支持每日或每周".into()));
        }
    }
    // retention 值域（u32 类型恒整数——仅值域检查）
    if let Some(n) = backup_patch.retention {
        if n < 1 || n > 99 {
            return Err(CoreError::Validation("保留代数需为 1-99 的整数".into()));
        }
    }
    // kbRoot 生效值（补丁可同时改 kbRoot——取新值；trim 后非空即采用）
    let kb_root = match &patch.kb_root {
        Some(k) if !k.trim().is_empty() => k.trim().to_string(),
        _ => current.kb_root.clone(),
    };
    // dir 校验：绝对路径硬约束 + 库外
    if let Some(d) = &backup_patch.dir {
        let dir = d.trim();
        if dir.is_empty() || !std::path::Path::new(dir).is_absolute() {
            return Err(CoreError::Validation("备份目录须为绝对路径".into()));
        }
        if !is_backup_dir_valid(&kb_root, dir) {
            return Err(CoreError::Validation("备份目录不能在知识库内，请选择库外目录".into()));
        }
    }
    // 组合规则：合并后 enabled=true 要求 frequency 与 dir 齐备（零键增量语义——缺键 = 缺失）
    let current_backup = current.backup.as_ref();
    let merged_enabled = backup_patch.enabled.or_else(|| current_backup.and_then(|b| b.enabled));
    if merged_enabled == Some(true) {
        let merged_frequency = backup_patch
            .frequency
            .clone()
            .or_else(|| current_backup.and_then(|b| b.frequency.clone()));
        if merged_frequency.is_none() {
            return Err(CoreError::Validation("开启定时备份前请先选择备份频率".into()));
        }
        let merged_dir = backup_patch
            .dir
            .clone()
            .or_else(|| current_backup.and_then(|b| b.dir.clone()))
            .unwrap_or_default();
        let dir = merged_dir.trim().to_string();
        if dir.is_empty() || !std::path::Path::new(&dir).is_absolute() {
            return Err(CoreError::Validation("开启定时备份前请先选择备份目录".into()));
        }
        if !is_backup_dir_valid(&kb_root, &dir) {
            return Err(CoreError::Validation("备份目录不能在知识库内，请选择库外目录".into()));
        }
    }
    Ok(())
}

#[tauri::command]
fn config_set(
    app: tauri::AppHandle,
    patch: ConfigPatchRust,
    state: tauri::State<Shared>,
    mcp: tauri::State<Mutex<McpManager>>,
    ai_keys: tauri::State<AiKeyState>,
    media_root: tauri::State<Arc<Mutex<String>>>,
) -> Envelope<AppConfigPublicRust> {
    // 重建需求在 patch 字段被 filter 移动前捕获（E0382 修复）
    let need_rebuild = patch.kb_root.is_some() || patch.media_layout.is_some();
    let mut s = state.lock().unwrap();
    // backup 段保存前校验（validateBackupPatch 同口径：先于字段合并——校验失败不写半态）
    if let Err(e) = validate_backup_patch(&s.config, &patch) {
        return Envelope::err(e.code(), e.to_string());
    }
    // ai 段保存前校验（validateAiPatch 同口径——baseUrl 危险协议阻断）
    if let Err(e) = validate_ai_patch(&patch) {
        return Envelope::err(e.code(), e.to_string());
    }
    // 写权限开关变更探测（两侧 ?? true 归一——Electron followMcp 触发条件之一；先于 patch.mcp 移动捕获）
    let write_perm_changed = patch
        .mcp
        .as_ref()
        .and_then(|m| m.allow_writes)
        .map(|inner| inner.unwrap_or(true) != s.config.mcp.allow_writes.unwrap_or(true))
        .unwrap_or(false);
    let cfg = &mut s.config;
    if let Some(kb_root) = patch.kb_root.filter(|k| !k.trim().is_empty()) {
        cfg.kb_root = kb_root.clone();
        // 媒体服务器 Arc 面同步（独立于服务束重建——Electron currentKbRoot 动态读同缝）
        *media_root.lock().unwrap() = kb_root;
    }
    if let Some(ml) = patch.media_layout.filter(|m| m == "fixed" || m == "flat") {
        cfg.media_layout = ml;
    }
    if let Some(mcp) = patch.mcp {
        if let Some(t) = mcp.transport.filter(|t| t == "stdio" || t == "http") {
            cfg.mcp.transport = t;
        }
        if let Some(p) = mcp.port {
            cfg.mcp.port = p;
        }
        if let Some(a) = mcp.auto_start {
            cfg.mcp.auto_start = a;
        }
        if let Some(aw) = mcp.allow_writes {
            cfg.mcp.allow_writes = aw;
        }
    }
    if let Some(list) = patch.list {
        if let Some(sort) = list.sort.filter(|v| v == "updated" || v == "created" || v == "title") {
            cfg.list.sort = sort;
        }
        if let Some(d) = list.density.filter(|v| v == "compact" || v == "standard" || v == "loose") {
            cfg.list.density = d;
        }
    }
    if let Some(theme) = patch.theme {
        if let Some(mode) = theme.mode.filter(|v| v == "light" || v == "dark" || v == "system") {
            cfg.theme.mode = mode;
        }
    }
    if let Some(reading) = patch.reading {
        if let Some(fs) = reading.font_size.filter(|v| v == "compact" || v == "medium" || v == "large") {
            cfg.reading.font_size = fs;
        }
        if let Some(lw) = reading.line_width.filter(|v| v == "compact" || v == "medium" || v == "wide") {
            cfg.reading.line_width = lw;
        }
    }
    if let Some(shortcuts) = patch.shortcuts {
        if let Some(enabled) = shortcuts.enabled {
            cfg.shortcuts.enabled = enabled;
        }
    }
    if let Some(templates) = patch.templates {
        if let Some(dt) = templates.default_template {
            cfg.templates.get_or_insert_with(Default::default).default_template = Some(dt);
        }
    }
    if let Some(backup) = patch.backup {
        let b = cfg.backup.get_or_insert_with(Default::default);
        if let Some(v) = backup.enabled {
            b.enabled = Some(v);
        }
        if let Some(v) = backup.frequency {
            b.frequency = Some(v);
        }
        if let Some(v) = backup.retention {
            b.retention = Some(v);
        }
        if let Some(v) = backup.dir {
            b.dir = Some(v);
        }
    }
    if let Some(ai) = patch.ai {
        let a = cfg.ai.get_or_insert_with(Default::default);
        if let Some(v) = ai.enabled {
            a.enabled = Some(v);
        }
        if let Some(v) = ai.base_url {
            a.base_url = Some(v);
        }
        if let Some(v) = ai.model {
            a.model = Some(v);
        }
        // apiKey 三分支（resolveAiKeyPatch 纯函数前置：省略=保持 / 空串=清除 / 非空=保存）——
        // 会话内存密钥链承载；config.json 永不落密钥（AiRust 无该字段——写侧天然剥离）
        if let Some(api_key) = ai.api_key {
            let current = ai_keys.0.lock().unwrap().clone();
            let resolved = kb_core::ai::resolve_ai_key_patch(&current, Some(&api_key));
            *ai_keys.0.lock().unwrap() = resolved;
        }
    }
    if let Some(siy) = patch.siyuan {
        let c = &mut cfg.siyuan;
        if let Some(v) = siy.base_url {
            c.base_url = v;
        }
        if let Some(v) = siy.token {
            c.token = v;
        }
        if let Some(v) = siy.auto_push {
            c.auto_push = v;
        }
        if let Some(t) = siy.thresholds {
            if let Some(v) = t.large_update_count {
                c.thresholds.large_update_count = v;
            }
            if let Some(v) = t.large_create_count {
                c.thresholds.large_create_count = v;
            }
            if let Some(v) = t.batch_delete_count {
                c.thresholds.batch_delete_count = v;
            }
            if let Some(v) = t.batch_delete_ratio {
                c.thresholds.batch_delete_ratio = v;
            }
        }
    }
    save_config(&app, cfg); // cfg 借用最后一次使用（此后经 s.config 直接访问，E0499 修复）
    // kbRoot / mediaLayout 变更 → 重建服务束（含会话密钥库清空——TS CoreServiceBundle 同口径）
    if need_rebuild {
        let cfg_snapshot = s.config.clone();
        match build_services(&app, &cfg_snapshot) {
            Ok(fresh) => {
                *s = fresh;
                let vault = s.vault.clone();
                let summaries = s.summaries.clone();
                s.watcher = Some(make_watcher(&app, &vault, summaries));
                if let Some(w) = s.watcher.as_mut() {
                    w.start();
                }
            }
            Err(e) => {
                return Envelope::err(e.code(), e.to_string());
            }
        }
    }
    // MCP 跟随（Electron followMcp 同口径）：运行中且（目录/布局重建成功 或 写权限开关变更）→
    // 以新参数重启；失败只记日志不阻断配置保存。transport/port 变更仅手动启停生效（TS 同口径）。
    if need_rebuild || write_perm_changed {
        let kb_root = s.config.kb_root.clone();
        let (transport, port, allow_writes) =
            (s.config.mcp.transport.clone(), s.config.mcp.port, s.config.mcp.allow_writes);
        let index_dir = index_dir(&app).to_string_lossy().to_string();
        let mut mgr = mcp.lock().unwrap();
        if let Err(e) = mgr.follow(&kb_root, &index_dir, &transport, port, allow_writes) {
            eprintln!("[mcp] 配置变更后重启失败: {e}");
        }
    }
    // C95：aiKeys 注入——保存后公开面回携 hasKey 最新态（密钥行占位「已保存（不回显）」即时跟随）
    let has_key = !ai_keys.0.lock().unwrap().is_empty();
    Envelope::ok(s.config.to_public(has_key))
}

#[tauri::command]
fn tag_list(state: tauri::State<Shared>) -> Envelope<Vec<String>> {
    wrap(|| {
        let s = state.lock().unwrap();
        let counts = s.tags.count_by_tag()?;
        Ok(counts.into_keys().collect())
    })
}

#[tauri::command]
fn mcp_status(mcp: tauri::State<Mutex<McpManager>>) -> Envelope<McpStatusRust> {
    let mut mgr = mcp.lock().unwrap();
    Envelope::ok(mgr.build_status())
}

#[tauri::command]
fn siyuan_get_overview(mgr: tauri::State<SiyuanSyncManager>) -> Envelope<SyncOverviewRust> {
    match mgr.get_overview() {
        Ok(view) => Envelope::ok(SyncOverviewRust {
            run: view.run.and_then(|s| serde_json::to_value(s).ok()),
            last_runs: view.last_runs.iter().filter_map(|r| serde_json::to_value(r).ok()).collect(),
            auto_push_hint: view.auto_push_hint,
        }),
        Err(e) => Envelope::err(e.code(), e.to_string()),
    }
}

#[tauri::command]
fn prefs_get(state: tauri::State<Shared>) -> Envelope<kb_core::prefs::PrefsData> {
    wrap(|| {
        let s = state.lock().unwrap();
        s.prefs.get()
    })
}

#[tauri::command]
fn prefs_record_recent(id: String, state: tauri::State<Shared>) -> Envelope<kb_core::prefs::PrefsData> {
    wrap(|| {
        let s = state.lock().unwrap();
        s.prefs.record_recent(&id)
    })
}

#[tauri::command]
fn note_list(
    filter: Option<NoteListFilterRust>,
    state: tauri::State<Shared>,
    sched: tauri::State<Arc<SummaryScheduler>>,
) -> Envelope<NoteListPayloadRust> {
    wrap(|| {
        let s = state.lock().unwrap();
        let mut notes = s.notes.list_all()?;
        if let Some(f) = &filter {
            if let Some(t) = f.r#type {
                notes.retain(|n| n.meta.note_type == t);
            }
            if let Some(tag) = &f.tag {
                notes.retain(|n| n.meta.tags.iter().any(|t| t == tag));
            }
        }
        // C92 载荷扩展：autoSummaries 仅携带有效缓存条目（列表路径不做逐篇 mtime 比对——
        // 热点纪律；失效由 watcher 主链保证）；summaryGen 首算进度 = 调度器 get_progress（批 7d 已承载）
        let ids: Vec<String> = notes.iter().map(|n| n.meta.id.clone()).collect();
        let cache = s.summaries.get_many(&ids);
        let mut auto_summaries = BTreeMap::new();
        for (note_id, entry) in cache {
            auto_summaries.insert(
                note_id,
                serde_json::json!({ "text": entry.text, "generatedAt": entry.generated_at }),
            );
        }
        // summaryGen：None = 空闲无任务（指示位自清）；运行中 = {done,total}（Electron 同形）
        let summary_gen = sched
            .get_progress()
            .map(|(done, total)| serde_json::json!({ "done": done, "total": total }));
        Ok(NoteListPayloadRust {
            notes,
            auto_summaries: Some(auto_summaries),
            summary_gen,
        })
    })
}

#[tauri::command]
fn note_read(id: String, state: tauri::State<Shared>) -> Envelope<NoteReadResultRust> {
    wrap(|| {
        let s = state.lock().unwrap();
        let r = s.notes.read_with_mtime(&id)?;
        // 自动摘要：缓存命中 + mtime 一致 → 携带；不一致 → null（AI 重算调度器阶段 4+ 承载——
        // 陈旧缓存不呈旧摘要，渲染层 autoSummary 缺省态诚实披露）
        let auto_summary = s
            .summaries
            .get(&id)
            .filter(|e| e.source_mtime_ms == r.mtime)
            .map(|e| serde_json::json!({ "text": e.text, "generatedAt": e.generated_at }));
        Ok(NoteReadResultRust {
            note: r.note,
            mtime_ms: r.mtime,
            auto_summary,
        })
    })
}

#[tauri::command]
fn note_create(note: Note, state: tauri::State<Shared>) -> Envelope<Note> {
    wrap(|| {
        let s = state.lock().unwrap();
        s.notes.create(&note, &WriteOptions::default())
    })
}

#[tauri::command]
fn note_update(payload: NoteUpdatePayloadRust, state: tauri::State<Shared>) -> Envelope<Note> {
    wrap(|| {
        let s = state.lock().unwrap();
        // 契约单位为毫秒（u64 整数）；渲染层回传 note_read 给出的整数值，round 精确无损
        let base = payload.base_mtime_ms.round() as u64;
        s.notes.update(&payload.id, &payload.patch, base)
    })
}

#[tauri::command]
fn note_delete(id: String, state: tauri::State<Shared>) -> Envelope<()> {
    wrap(|| {
        let s = state.lock().unwrap();
        s.notes.delete(&id)
    })
}

#[tauri::command]
fn note_list_by_tag(tag: String, state: tauri::State<Shared>) -> Envelope<Vec<Note>> {
    wrap(|| {
        let s = state.lock().unwrap();
        s.notes.list_by_tag(&tag)
    })
}

#[tauri::command]
fn note_list_trash(state: tauri::State<Shared>) -> Envelope<Vec<Note>> {
    wrap(|| {
        let s = state.lock().unwrap();
        s.notes.list_trash()
    })
}

#[tauri::command]
fn note_restore(id: String, state: tauri::State<Shared>) -> Envelope<Note> {
    wrap(|| {
        let s = state.lock().unwrap();
        s.notes.restore(&id)
    })
}

#[tauri::command]
fn search_query(q: String, state: tauri::State<Shared>) -> Envelope<Vec<SearchHit>> {
    wrap(|| {
        let s = state.lock().unwrap();
        s.search.search(&q, 50)
    })
}

#[tauri::command]
fn dialog_choose_dir(
    app: tauri::AppHandle,
    options: Option<DialogChooseDirOptionsRust>,
) -> Envelope<Option<String>> {
    let _title = options.and_then(|o| o.title);
    match app.dialog().file().blocking_pick_folder() {
        // into_path 在本版本返回 Result（tauri-plugin-fs 错误面）：转换失败按「未选择」披露
        Some(fp) => Envelope::ok(fp.into_path().ok().map(|p| p.to_string_lossy().to_string())),
        None => Envelope::ok(None),
    }
}

/// C75 应答载荷（bridge windowCloseRespond {allow}——WindowCloseResponsePayload 同构）。
#[derive(Debug, Deserialize)]
struct WindowCloseRespondPayloadRust {
    allow: bool,
}

#[tauri::command]
fn window_close_respond(
    app: tauri::AppHandle,
    handshake: tauri::State<Mutex<shell::CloseHandshake>>,
    payload: WindowCloseRespondPayloadRust,
) -> Envelope<()> {
    // C75 respond 通道（批 8d——D5④）：allow=true → quitting 置位 + close 重入放行
    // （窗口不在位防御 = 忽略，Electron win === null return 同构）；allow=false → 首段
    // 握手复位（BugFix #2——对话框阶段用户驱动无超时，3s 超时线程因 pending 复位跳过）。
    if payload.allow {
        {
            let mut g = handshake.lock().unwrap(); // 显式绑定（E0597 纪律）
            g.quitting = true;
            g.pending = false;
        }
        if let Some(w) = app.get_webview_window("main") {
            let _ = w.close();
        }
    } else {
        let mut g = handshake.lock().unwrap();
        g.pending = false;
    }
    Envelope::ok(())
}

#[tauri::command]
fn report_error(payload: serde_json::Value, logger: tauri::State<Arc<AppLogger>>) -> Envelope<()> {
    // CR-05 渲染层报错通道（批 8b——Electron ipc-handlers ReportError 同构）：source/message/stack
    // 三字段防御解析 → logger.error('renderer', …) 落盘 logs/app.log（POC renderer-errors.log
    // 诊断面由正式通道承接）。fire-and-forget：logger best-effort 全吞错，上报失败不回流异常。
    let source = payload
        .get("source")
        .and_then(|v| v.as_str())
        .filter(|s| !s.is_empty())
        .unwrap_or("unknown");
    let message = payload.get("message").and_then(|v| v.as_str()).unwrap_or("");
    let stack = payload.get("stack").and_then(|v| v.as_str());
    logger.error("renderer", &format!("渲染层错误 [{source}]: {message}"), stack);
    Envelope::ok(())
}

// ---- 阶段 3b 命令载荷/响应形状 ----

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct RenameRefsPayloadRust {
    ids: Vec<String>,
    old_title: String,
    new_title: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct NoteEncryptPayloadRust {
    note_id: String,
    passphrase: String,
}

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct NoteDecryptPayloadRust {
    note_id: String,
    passphrase: String,
    mode: Option<String>,
}

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct SaveLinkPayloadRust {
    url: String,
    meta: LinkMetaPartialRust,
}

/// Partial<FrontMatter> 宽松面（渲染层手动收藏/链接保存仅携带已填字段；缺省字段经
/// LinkService 内部 fallback 链补全——id UUID / createdAt now / tags 空）。
#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct LinkMetaPartialRust {
    id: Option<String>,
    title: Option<String>,
    tags: Option<Vec<String>>,
    summary: Option<String>,
    favicon: Option<String>,
    url: Option<String>,
    created_at: Option<String>,
    updated_at: Option<String>,
    custom: Option<BTreeMap<String, kb_core::types::CustomAttrValue>>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct SaveImagePayloadRust {
    note_rel: String,
    /// base64（bridge 编码——IPC JSON 面载体；渲染层 Uint8Array 结构化克隆的 Tauri 等价面）
    data: String,
    ext: Option<String>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct MediaSaveMediaBytesPayloadRust {
    note_rel: String,
    kind: String,
    file_name: String,
    data: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct SaveVideoCopyPayloadRust {
    src_path: String,
    note_rel: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct TagGovernPayloadRust {
    source: String,
    target: String,
}

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct PrefsTagColorPayloadRust {
    tag: String,
    color_key: Option<String>,
}

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct PrefsSetNoteColorPayloadRust {
    id: String,
    color: Option<String>,
}

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct PrefsQueryPayloadRust {
    query: Option<String>,
    clear: Option<bool>,
}

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct PrefsRemoveQueryPayloadRust {
    query: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct PrefsSetLockPayloadRust {
    id: String,
    locked: bool,
}

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct PrefsSetMediaStatePayloadRust {
    positions: Option<BTreeMap<String, f64>>,
    volume: Option<f64>,
}

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct PrefsViewStatePayloadRust {
    view_mode: Option<String>,
    db_sub_view: Option<String>,
    split: Option<SplitPatchPayloadRust>,
}

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct SplitPatchPayloadRust {
    enabled: Option<bool>,
    ratio: Option<f64>,
}

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct SmartFolderPayloadRust {
    id: String,
    name: String,
    r#type: Option<NoteType>,
    tag: Option<String>,
    query: Option<String>,
}

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct PrefsSetSmartFoldersPayloadRust {
    folders: Vec<SmartFolderPayloadRust>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct HistoryNotePayloadRust {
    note_id: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct HistoryReadPayloadRust {
    note_id: String,
    file: String,
}

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct HistoryCreatePayloadRust {
    note_id: String,
    source: Option<String>,
}

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct TemplateCreatePayloadRust {
    name: String,
    content: String,
    overwrite: Option<bool>,
}

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct SrsDuePayloadRust {
    limit: Option<i64>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct SrsGradePayloadRust {
    card_id: String,
    grade: String,
}

/// srs:due 呈现卡面（进度面 SrsDueCard + noteTitle/questionExcerpt——TS srsDueCardView 同构）。
#[derive(Debug, Serialize)]
struct SrsDueCardViewRust {
    #[serde(flatten)]
    card: kb_core::srs::SrsDueCard,
    note_title: String,
    question_excerpt: Option<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct SrsDueResultRust {
    due: Vec<SrsDueCardViewRust>,
    total: usize,
    generated_at: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct SrsGradeResultRust {
    card_id: String,
    next_due: String,
    interval: u32,
    repetitions: u32,
    due_remaining: usize,
}

// ---- 链接元信息抓取器（TS main/link-fetcher 移植：ureq 同步抓取 + 手写 HTML 元信息提取）----

pub(crate) const FETCH_TIMEOUT_MS: u64 = 10_000;
pub(crate) const FETCH_MAX_BYTES: usize = 1024 * 1024;
pub(crate) const FETCH_UA: &str = "Mozilla/5.0 (compatible; LocalKnowledgeBase/0.1)";
pub(crate) const FETCH_ACCEPT: &str = "text/html,application/xhtml+xml";

struct UreqFetcher;

impl LinkFetcher for UreqFetcher {
    fn fetch_meta(&self, url: &str) -> Option<FetchMeta> {
        let (origin, host) = parse_http_origin(url)?;
        let agent = ureq::AgentBuilder::new()
            .timeout(std::time::Duration::from_millis(FETCH_TIMEOUT_MS))
            .build();
        let resp = agent
            .get(url)
            .set("User-Agent", FETCH_UA)
            .set("Accept", FETCH_ACCEPT)
            .call()
            .ok()?;
        if !(200..300).contains(&resp.status()) {
            return None;
        }
        let content_type = resp.header("content-type").map(|s| s.to_string());
        let mut buf = Vec::new();
        resp.into_reader()
            .by_ref()
            .take(FETCH_MAX_BYTES as u64)
            .read_to_end(&mut buf)
            .ok()?;
        // 非 HTML 资源：仅回标题为域名（TS 同口径）
        if let Some(ct) = content_type.as_deref() {
            let ct_lower = ct.to_ascii_lowercase();
            if !ct_lower.contains("text/html") && !ct_lower.contains("application/xhtml") {
                return Some(FetchMeta {
                    title: host,
                    summary: None,
                    favicon: Some(extract_favicon("", &origin)),
                });
            }
        }
        let html = decode_body(&buf, content_type.as_deref());
        let title = extract_title(&html)
            .or_else(|| extract_meta(&html, "og:title"))
            .unwrap_or(host);
        let summary = extract_meta(&html, "og:description").or_else(|| extract_meta(&html, "description"));
        Some(FetchMeta {
            title,
            summary,
            favicon: Some(extract_favicon(&html, &origin)),
        })
    }
}

/// URL 合法性 + origin/host 提取（TS new URL 校验同口径：非法/非 http(s) → None）。
fn parse_http_origin(url: &str) -> Option<(String, String)> {
    let parsed = url::Url::parse(url).ok()?;
    if parsed.scheme() != "http" && parsed.scheme() != "https" {
        return None;
    }
    let host = parsed.host_str()?.to_string();
    Some((parsed.origin().ascii_serialization(), host))
}

/// 字符集解码（content-type charset 优先，其次前 4096 字节 meta charset 扫描；未知回退 UTF-8）。
pub(crate) fn decode_body(buf: &[u8], content_type: Option<&str>) -> String {
    let mut charset: Option<String> = None;
    if let Some(ct) = content_type {
        if let Some(pos) = ct.to_ascii_lowercase().find("charset=") {
            let rest = &ct[pos + 8..];
            let end = rest.find(|c: char| c == ';' || c.is_whitespace()).unwrap_or(rest.len());
            if !rest[..end].is_empty() {
                charset = Some(rest[..end].to_string());
            }
        }
    }
    if charset.is_none() {
        let head = String::from_utf8_lossy(&buf[..buf.len().min(4096)]).to_ascii_lowercase();
        if let Some(pos) = head.find("charset=") {
            let rest = &head[pos + 8..];
            let end = rest
                .find(|c: char| c == '>' || c == '"' || c == '\'' || c == ';' || c.is_whitespace())
                .unwrap_or(rest.len());
            if !rest[..end].is_empty() {
                charset = Some(rest[..end].to_string());
            }
        }
    }
    match charset.as_deref() {
        None => String::from_utf8_lossy(buf).into_owned(),
        Some(cs) => match encoding_rs::Encoding::for_label(cs.as_bytes()) {
            Some(enc) => {
                let (decoded, _, _) = enc.decode(buf);
                decoded.into_owned()
            }
            None => String::from_utf8_lossy(buf).into_owned(),
        },
    }
}

/// <title> 提取（大小写不敏感；squash + 实体解码后空 → None）。
pub(crate) fn extract_title(html: &str) -> Option<String> {
    let lower = html.to_ascii_lowercase();
    let start = lower.find("<title")? + "<title".len();
    let gt = lower[start..].find('>')? + start + 1;
    let close = lower[gt..].find("</title>")? + gt;
    let decoded = squash(&decode_entities(&html[gt..close]));
    if decoded.is_empty() {
        None
    } else {
        Some(decoded)
    }
}

/// <meta> 内容提取：name/property == key（大小写不敏感）→ content（两序形态统一扫描）。
fn extract_meta(html: &str, key: &str) -> Option<String> {
    let key_l = key.to_ascii_lowercase();
    let lower = html.to_ascii_lowercase();
    let mut from = 0;
    while let Some(rel) = lower[from..].find("<meta") {
        let tag_start = from + rel;
        let tag_end = lower[tag_start..]
            .find('>')
            .map(|p| tag_start + p + 1)
            .unwrap_or(html.len());
        let tag = &html[tag_start..tag_end];
        let name = attr_value(tag, "name").or_else(|| attr_value(tag, "property"));
        if let Some(n) = name {
            if n.to_ascii_lowercase() == key_l {
                if let Some(content) = attr_value(tag, "content") {
                    let decoded = squash(&decode_entities(&content));
                    if !decoded.is_empty() {
                        return Some(decoded);
                    }
                }
            }
        }
        from = tag_end;
    }
    None
}

/// favicon：首个 rel*=icon 的 link href 解析（非法回退 origin/favicon.ico——TS 同口径）。
pub(crate) fn extract_favicon(html: &str, origin: &str) -> String {
    let lower = html.to_ascii_lowercase();
    let mut from = 0;
    while let Some(rel) = lower[from..].find("<link") {
        let tag_start = from + rel;
        let tag_end = lower[tag_start..]
            .find('>')
            .map(|p| tag_start + p + 1)
            .unwrap_or(html.len());
        let tag = &html[tag_start..tag_end];
        from = tag_end;
        if let Some(rel_attr) = attr_value(tag, "rel") {
            if rel_attr.to_ascii_lowercase().contains("icon") {
                if let Some(href) = attr_value(tag, "href") {
                    let resolved = resolve_url(&decode_entities(&href), origin);
                    if !resolved.is_empty() {
                        return resolved;
                    }
                }
                break; // 仅首个 icon 候选（TS 同口径：href 非法回退默认）
            }
        }
    }
    format!("{origin}/favicon.ico")
}

/// 标签内属性值提取（name="x" / name='x' / name=x 三形态；属性名须处 token 边界）。
fn attr_value(tag: &str, attr: &str) -> Option<String> {
    let lower = tag.to_ascii_lowercase();
    let attr_l = attr.to_ascii_lowercase();
    let bytes = tag.as_bytes();
    let mut i = 0;
    while i + attr_l.len() <= bytes.len() {
        if &lower[i..i + attr_l.len()] == attr_l {
            let before_ok = i == 0 || bytes[i - 1].is_ascii_whitespace();
            if before_ok {
                let after = lower[i + attr_l.len()..].trim_start();
                if let Some(rest) = after.strip_prefix('=') {
                    let rest = rest.trim_start();
                    let value = if rest.starts_with('"') || rest.starts_with('\'') {
                        let q = rest.chars().next().unwrap_or('"');
                        rest[1..].find(q).map(|e| &rest[1..1 + e])
                    } else {
                        rest.find(|c: char| c.is_whitespace() || c == '>').map(|e| &rest[..e])
                    };
                    if let Some(v) = value {
                        return Some(v.to_string());
                    }
                }
            }
        }
        i += 1;
    }
    None
}

/// URL 解析（绝对 http(s) 直取；相对经 origin join——TS new URL(href, pageUrl) 同口径）。
fn resolve_url(href: &str, origin: &str) -> String {
    let trimmed = href.trim();
    if trimmed.is_empty() {
        return String::new();
    }
    if let Ok(u) = url::Url::parse(trimmed) {
        if u.scheme() == "http" || u.scheme() == "https" {
            return u.to_string();
        }
        return String::new();
    }
    if let Ok(base) = url::Url::parse(origin) {
        if let Ok(joined) = base.join(trimmed) {
            if joined.scheme() == "http" || joined.scheme() == "https" {
                return joined.to_string();
            }
        }
    }
    String::new()
}

/// HTML 实体解码（常见集合 + 数字码点；TS decodeEntities 同口径）。
fn decode_entities(text: &str) -> String {
    let mut out = String::with_capacity(text.len());
    let mut rest = text;
    while let Some(pos) = rest.find('&') {
        out.push_str(&rest[..pos]);
        let after = &rest[pos..];
        let (decoded, len): (&str, usize) = if after.starts_with("&amp;") {
            ("&", 5)
        } else if after.starts_with("&lt;") {
            ("<", 4)
        } else if after.starts_with("&gt;") {
            (">", 4)
        } else if after.starts_with("&quot;") {
            ("\"", 6)
        } else if after.starts_with("&#039;") {
            ("'", 5)
        } else if after.starts_with("&apos;") {
            ("'", 5)
        } else if after.starts_with("&nbsp;") {
            (" ", 6)
        } else if let Some(mapped) = decode_numeric_entity(after) {
            out.push_str(&mapped.0);
            rest = &after[mapped.1..];
            continue;
        } else {
            ("&", 1)
        };
        out.push_str(decoded);
        rest = &after[len..];
    }
    out.push_str(rest);
    out
}

/// 数字码点实体 &#1234;（0 < code ≤ 0x10FFFF；非法回退原样 '&'）。
fn decode_numeric_entity(after: &str) -> Option<(String, usize)> {
    let body = after.strip_prefix("&#")?;
    let semi = body.find(';')?;
    let digits = &body[..semi];
    if digits.is_empty() || !digits.bytes().all(|b| b.is_ascii_digit()) {
        return None;
    }
    let code: u32 = digits.parse().ok()?;
    match char::from_u32(code) {
        Some(ch) if code > 0 => Some((ch.to_string(), 2 + semi + 1)),
        _ => None,
    }
}

/// 压缩连续空白（TS squash 同口径：trim 语义由调用方空判承载）。
fn squash(text: &str) -> String {
    let mut out = String::with_capacity(text.len());
    let mut pending_space = false;
    for c in text.chars() {
        if c.is_whitespace() {
            pending_space = !out.is_empty();
        } else {
            if pending_space {
                out.push(' ');
                pending_space = false;
            }
            out.push(c);
        }
    }
    out
}

// ---- 阶段 3b：本地命令面（36 枚——TS ipc-handlers 同语义移植）----

#[tauri::command]
fn note_rewrite_refs(payload: RenameRefsPayloadRust, state: tauri::State<Shared>) -> Envelope<kb_core::rename_refs::RenameRefsResult> {
    wrap(|| {
        let s = state.lock().unwrap();
        s.rename_refs.rewrite(&payload.ids, &payload.old_title, &payload.new_title)
    })
}

#[tauri::command]
fn note_reveal(id: String, state: tauri::State<Shared>) -> Envelope<()> {
    wrap(|| {
        let s = state.lock().unwrap();
        let note = s.notes.read(&id)?;
        let file_path = note.absolute_path.clone().unwrap_or_default();
        if file_path.is_empty() {
            return Err(CoreError::Internal("笔记文件路径不可用".into()));
        }
        // Windows 资源管理器选中态（TS shell.showItemInFolder 同效）
        std::process::Command::new("explorer")
            .arg(format!("/select,{file_path}"))
            .spawn()?;
        Ok(())
    })
}

#[tauri::command]
fn note_copy_path(id: String, state: tauri::State<Shared>) -> Envelope<()> {
    wrap(|| {
        let s = state.lock().unwrap();
        let note = s.notes.read(&id)?;
        let file_path = note.absolute_path.clone().unwrap_or_default();
        if file_path.is_empty() {
            return Err(CoreError::Internal("笔记文件路径不可用".into()));
        }
        let mut clipboard = arboard::Clipboard::new().map_err(|e| CoreError::Internal(format!("剪贴板不可用: {e}")))?;
        clipboard
            .set_text(file_path)
            .map_err(|e| CoreError::Internal(format!("剪贴板写入失败: {e}")))?;
        Ok(())
    })
}

#[tauri::command]
fn note_related(note_id: String, state: tauri::State<Shared>) -> Envelope<Vec<kb_core::related_notes::RelatedItem>> {
    wrap(|| {
        let s = state.lock().unwrap();
        let notes = s.notes.list_all()?;
        if !notes.iter().any(|n| n.meta.id == note_id) {
            return Err(CoreError::NotFound(format!("笔记不存在: {note_id}")));
        }
        let index = build_related_index(&notes, &|t: &str| tokenize(t));
        Ok(score_related(&index, &note_id, None))
    })
}

/// 加密面公共前置：noteId/passphrase 空校验 → UUID 闸 → 原面包读取（缺失 NotFound 中文）。
fn read_note_raw_for_crypto(s: &AppState, note_id: &str) -> Result<PathBuf> {
    s.vault.assert_note_id(note_id)?;
    let rel = s.vault.note_rel_path(note_id)?;
    let abs = s.vault.resolve_safe(&rel)?;
    if !file_exists_note(&abs) {
        return Err(CoreError::NotFound(format!("笔记不存在: {note_id}")));
    }
    Ok(abs)
}

fn file_exists_note(abs: &PathBuf) -> bool {
    abs.is_file()
}

#[tauri::command]
fn note_encrypt(payload: NoteEncryptPayloadRust, state: tauri::State<Shared>) -> Envelope<serde_json::Value> {
    wrap(|| {
        if payload.note_id.is_empty() {
            return Err(CoreError::Validation("笔记 ID 不能为空".into()));
        }
        if payload.passphrase.is_empty() {
            return Err(CoreError::Validation("密钥不能为空".into()));
        }
        let s = state.lock().unwrap();
        let abs = read_note_raw_for_crypto(&s, &payload.note_id)?;
        let raw = std::fs::read_to_string(&abs)
            .map_err(|_| CoreError::NotFound(format!("笔记不存在: {}", payload.note_id)))?;
        if is_encrypted_file(&raw) {
            return Err(CoreError::Validation("笔记已加密——请先解密或经解密面处理".into()));
        }
        let encrypted = encrypt_note(&raw, &payload.passphrase)?;
        kb_core::safe_fs::atomic_write_str(&abs, &encrypted.file_content)?;
        // 加密成功 = 会话密钥注册（加密后本会话仍可读：note:read 透明解密面可达）
        s.note_keys.lock().unwrap().insert(payload.note_id.clone(), payload.passphrase.clone());
        // 定向索引刷新（best-effort——密文占位收敛；索引失败不回滚已落盘密文）
        let _ = s.search.reindex_doc(&payload.note_id);
        Ok(serde_json::json!({ "noteId": payload.note_id }))
    })
}

#[tauri::command]
fn note_decrypt(payload: NoteDecryptPayloadRust, state: tauri::State<Shared>) -> Envelope<serde_json::Value> {
    wrap(|| {
        if payload.note_id.is_empty() {
            return Err(CoreError::Validation("笔记 ID 不能为空".into()));
        }
        if payload.passphrase.is_empty() {
            return Err(CoreError::Validation("密钥不能为空".into()));
        }
        let mode_decrypt = payload.mode.as_deref() == Some("decrypt");
        let s = state.lock().unwrap();
        // 幂等面：unlock 密钥已在 = 成功 no-op（文件面零触达）
        if !mode_decrypt && s.note_keys.lock().unwrap().contains_key(&payload.note_id) {
            return Ok(serde_json::json!({ "noteId": payload.note_id }));
        }
        let abs = read_note_raw_for_crypto(&s, &payload.note_id)?;
        let raw = std::fs::read_to_string(&abs)
            .map_err(|_| CoreError::NotFound(format!("笔记不存在: {}", payload.note_id)))?;
        if !is_encrypted_file(&raw) {
            return Err(CoreError::Validation("笔记未加密".into()));
        }
        if mode_decrypt {
            // 文件级解密落盘（原子写明文）→ 会话密钥删除（明文态零驻留）
            let plain = decrypt_note(&raw, &payload.passphrase)?;
            kb_core::safe_fs::atomic_write_str(&abs, &plain)?;
            s.note_keys.lock().unwrap().remove(&payload.note_id);
        } else {
            // 解锁：密钥校验（authTag 试验——文件保持密文）→ 会话密钥注册
            decrypt_note(&raw, &payload.passphrase)?;
            s.note_keys.lock().unwrap().insert(payload.note_id.clone(), payload.passphrase.clone());
        }
        Ok(serde_json::json!({ "noteId": payload.note_id }))
    })
}

#[tauri::command]
fn link_fetch(url: String, state: tauri::State<Shared>) -> Envelope<Option<FetchMeta>> {
    let s = state.lock().unwrap();
    Envelope::ok(s.link_fetcher.fetch_meta(&url))
}

#[tauri::command]
fn link_save(payload: SaveLinkPayloadRust, state: tauri::State<Shared>) -> Envelope<Note> {
    wrap(|| {
        let s = state.lock().unwrap();
        let input = LinkMetaInput {
            id: payload.meta.id.clone(),
            title: payload.meta.title.clone(),
            tags: payload.meta.tags.clone(),
            summary: payload.meta.summary.clone(),
            favicon: payload.meta.favicon.clone(),
        };
        s.link.save_from_url(&payload.url, &input)
    })
}

#[tauri::command]
fn link_save_manual(meta: LinkMetaPartialRust, state: tauri::State<Shared>) -> Envelope<Note> {
    wrap(|| {
        let s = state.lock().unwrap();
        let fm = kb_core::types::FrontMatter {
            id: meta.id.clone().unwrap_or_default(),
            note_type: NoteType::Link,
            title: meta.title.clone().unwrap_or_default(),
            tags: meta.tags.clone().unwrap_or_default(),
            url: meta.url.clone(),
            summary: meta.summary.clone(),
            favicon: meta.favicon.clone(),
            created_at: meta.created_at.clone().unwrap_or_default(),
            updated_at: meta.updated_at.clone().unwrap_or_default(),
            custom: meta.custom.clone(),
        };
        s.link.fallback_manual(&fm)
    })
}

#[tauri::command]
fn media_save_image(payload: SaveImagePayloadRust, state: tauri::State<Shared>) -> Envelope<String> {
    wrap(|| {
        let s = state.lock().unwrap();
        let bytes = B64
            .decode(payload.data.as_bytes())
            .map_err(|_| CoreError::Internal("媒体数据解码失败".into()))?;
        s.media.save_image(&payload.note_rel, &bytes, payload.ext.as_deref())
    })
}

#[tauri::command]
fn media_save_media_bytes(payload: MediaSaveMediaBytesPayloadRust, state: tauri::State<Shared>) -> Envelope<String> {
    wrap(|| {
        let s = state.lock().unwrap();
        let bytes = B64
            .decode(payload.data.as_bytes())
            .map_err(|_| CoreError::Internal("媒体数据解码失败".into()))?;
        if payload.kind == "video" {
            s.media.save_video_bytes(&payload.note_rel, &bytes, &payload.file_name)
        } else {
            s.media.save_audio_bytes(&payload.note_rel, &bytes, &payload.file_name)
        }
    })
}

#[tauri::command]
fn media_save_video_copy(payload: SaveVideoCopyPayloadRust, state: tauri::State<Shared>) -> Envelope<String> {
    wrap(|| {
        let s = state.lock().unwrap();
        s.media.save_video_by_copy(&payload.src_path, &payload.note_rel, None)
    })
}

#[tauri::command]
fn media_save_video_ref(src_path: String, state: tauri::State<Shared>) -> Envelope<String> {
    wrap(|| {
        let s = state.lock().unwrap();
        s.media.save_video_by_ref(&src_path)
    })
}

#[tauri::command]
fn media_pick_video(app: tauri::AppHandle) -> Envelope<Option<String>> {
    // 消耗型 builder 链（tauri-plugin-dialog 2.x：set_title/add_filter 取 self 返 Self）
    let picked = app
        .dialog()
        .file()
        .set_title("选择视频文件")
        .add_filter("视频文件", &["mp4", "webm", "mov", "mkv", "avi", "m4v"])
        .add_filter("所有文件", &["*"])
        .blocking_pick_file();
    match picked {
        Some(fp) => Envelope::ok(fp.into_path().ok().map(|p| p.to_string_lossy().to_string())),
        None => Envelope::ok(None),
    }
}

#[tauri::command]
fn storage_inspect(state: tauri::State<Shared>) -> Envelope<kb_core::storage_service::StorageReport> {
    wrap(|| {
        let s = state.lock().unwrap();
        s.storage.inspect()
    })
}

#[tauri::command]
fn clean_orphan_media(state: tauri::State<Shared>) -> Envelope<kb_core::storage_service::StorageCleanResult> {
    wrap(|| {
        let s = state.lock().unwrap();
        s.storage.clean_orphans()
    })
}

#[tauri::command]
fn empty_trash(state: tauri::State<Shared>) -> Envelope<()> {
    wrap(|| {
        let s = state.lock().unwrap();
        s.storage.empty_trash()
    })
}

#[tauri::command]
fn template_list(state: tauri::State<Shared>) -> Envelope<Vec<kb_core::template_service::TemplateEntry>> {
    wrap(|| {
        let s = state.lock().unwrap();
        s.templates.list()
    })
}

#[tauri::command]
fn template_create(payload: TemplateCreatePayloadRust, state: tauri::State<Shared>) -> Envelope<kb_core::template_service::TemplateEntry> {
    wrap(|| {
        let s = state.lock().unwrap();
        s.templates.create(&payload.name, &payload.content, payload.overwrite.unwrap_or(false))
    })
}

#[tauri::command]
fn tag_rename(payload: TagGovernPayloadRust, state: tauri::State<Shared>) -> Envelope<kb_core::tag_governance::TagGovernResult> {
    wrap(|| {
        let s = state.lock().unwrap();
        s.tag_governance.rename(&payload.source, &payload.target)
    })
}

#[tauri::command]
fn tag_merge(payload: TagGovernPayloadRust, state: tauri::State<Shared>) -> Envelope<kb_core::tag_governance::TagGovernResult> {
    wrap(|| {
        let s = state.lock().unwrap();
        s.tag_governance.merge(&payload.source, &payload.target)
    })
}

#[tauri::command]
fn prefs_toggle_pin(id: String, state: tauri::State<Shared>) -> Envelope<kb_core::prefs::PrefsData> {
    wrap(|| {
        let s = state.lock().unwrap();
        s.prefs.toggle_pin(&id)
    })
}

#[tauri::command]
fn prefs_set_tag_color(payload: PrefsTagColorPayloadRust, state: tauri::State<Shared>) -> Envelope<kb_core::prefs::PrefsData> {
    wrap(|| {
        let s = state.lock().unwrap();
        s.prefs.set_tag_color(&payload.tag, payload.color_key.as_deref())
    })
}

#[tauri::command]
fn prefs_set_note_color(payload: PrefsSetNoteColorPayloadRust, state: tauri::State<Shared>) -> Envelope<kb_core::prefs::PrefsData> {
    wrap(|| {
        let s = state.lock().unwrap();
        s.prefs.set_note_color(&payload.id, payload.color.as_deref())
    })
}

#[tauri::command]
fn prefs_record_query(payload: PrefsQueryPayloadRust, state: tauri::State<Shared>) -> Envelope<kb_core::prefs::PrefsData> {
    wrap(|| {
        let s = state.lock().unwrap();
        s.prefs.record_query(payload.query.as_deref().unwrap_or(""), payload.clear == Some(true))
    })
}

#[tauri::command]
fn prefs_remove_query(payload: PrefsRemoveQueryPayloadRust, state: tauri::State<Shared>) -> Envelope<kb_core::prefs::PrefsData> {
    wrap(|| {
        let s = state.lock().unwrap();
        s.prefs.remove_query(&payload.query)
    })
}

#[tauri::command]
fn prefs_set_lock(payload: PrefsSetLockPayloadRust, state: tauri::State<Shared>) -> Envelope<kb_core::prefs::PrefsData> {
    wrap(|| {
        let s = state.lock().unwrap();
        s.prefs.set_lock(&payload.id, payload.locked)
    })
}

#[tauri::command]
fn prefs_set_media_state(payload: PrefsSetMediaStatePayloadRust, state: tauri::State<Shared>) -> Envelope<kb_core::prefs::PrefsData> {
    wrap(|| {
        let s = state.lock().unwrap();
        s.prefs.set_media_state(payload.positions.as_ref(), payload.volume)
    })
}

#[tauri::command]
fn prefs_set_view_state(payload: PrefsViewStatePayloadRust, state: tauri::State<Shared>) -> Envelope<kb_core::prefs::PrefsData> {
    wrap(|| {
        let s = state.lock().unwrap();
        let split = payload.split.map(|sp| SplitPatch {
            enabled: sp.enabled,
            ratio: sp.ratio,
        });
        s.prefs.set_view_state(&ViewStatePatch {
            view_mode: payload.view_mode,
            db_sub_view: payload.db_sub_view,
            split,
        })
    })
}

#[tauri::command]
fn prefs_set_smart_folders(payload: PrefsSetSmartFoldersPayloadRust, state: tauri::State<Shared>) -> Envelope<kb_core::prefs::PrefsData> {
    wrap(|| {
        let s = state.lock().unwrap();
        let folders: Vec<SmartFolder> = payload
            .folders
            .iter()
            .map(|f| SmartFolder {
                id: f.id.clone(),
                name: f.name.clone(),
                r#type: f.r#type,
                tag: f.tag.clone(),
                query: f.query.clone().unwrap_or_default(),
            })
            .collect();
        s.prefs.set_smart_folders(&folders)
    })
}

#[tauri::command]
fn history_list(payload: HistoryNotePayloadRust, state: tauri::State<Shared>) -> Envelope<Vec<kb_core::history::HistoryEntry>> {
    wrap(|| {
        let s = state.lock().unwrap();
        s.history.list(&payload.note_id)
    })
}

#[tauri::command]
fn history_read(payload: HistoryReadPayloadRust, state: tauri::State<Shared>) -> Envelope<serde_json::Value> {
    wrap(|| {
        let s = state.lock().unwrap();
        let body = s.history.read(&payload.note_id, &payload.file)?;
        Ok(serde_json::json!({ "body": body }))
    })
}

#[tauri::command]
fn history_create(payload: HistoryCreatePayloadRust, state: tauri::State<Shared>) -> Envelope<kb_core::history::HistoryEntry> {
    wrap(|| {
        let s = state.lock().unwrap();
        let source = match payload.source.as_deref() {
            None | Some("manual") => HistorySource::Manual,
            Some("auto") => HistorySource::Auto,
            Some("bulk") => HistorySource::Bulk,
            Some("safety") => HistorySource::Safety,
            Some(other) => return Err(CoreError::Validation(format!("快照来源非法：{other}"))),
        };
        s.history.create_from_note(&payload.note_id, source, &s.notes)
    })
}

#[tauri::command]
fn history_restore(payload: HistoryReadPayloadRust, state: tauri::State<Shared>) -> Envelope<Note> {
    wrap(|| {
        let s = state.lock().unwrap();
        s.history.restore(&payload.note_id, &payload.file, &s.notes)
    })
}

#[tauri::command]
fn srs_due(payload: Option<SrsDuePayloadRust>, state: tauri::State<Shared>) -> Envelope<SrsDueResultRust> {
    wrap(|| {
        // normalizeSrsLimit：缺省 SRS_DUE_MAX；越界 VALIDATION 中文
        let limit = match payload.as_ref().and_then(|p| p.limit) {
            None => SRS_DUE_MAX,
            Some(l) if (1..=SRS_DUE_MAX as i64).contains(&l) => l as usize,
            Some(_) => return Err(CoreError::Validation(format!("复习队列上限需为 1-{SRS_DUE_MAX} 的整数"))),
        };
        let today = today_iso();
        let s = state.lock().unwrap();
        let notes = s.notes.list_all()?;
        let by_id: HashMap<String, Note> = notes.into_iter().map(|n| (n.meta.id.clone(), n)).collect();
        // F-1 注册装配：due 拉取前全库调和注册（best-effort——失败下次注册幂等重试补偿）
        {
            let mut srs = s.srs.lock().unwrap();
            for n in by_id.values() {
                let _ = srs.register_cards_from_mark(&n.meta.id, &n.body, &today);
            }
        }
        let active: Vec<kb_core::srs::SrsCardState> = s
            .srs
            .lock()
            .unwrap()
            .get_cards()
            .into_iter()
            .filter(|c| by_id.contains_key(&c.note_id))
            .collect();
        // total = 全量到期数截断前口径；due = limit 截断队列（TS filterDueCards 同编排）
        let due_all = filter_due_cards(&active, &today, usize::MAX);
        let total = due_all.len();
        let due = due_all
            .into_iter()
            .take(limit)
            .filter_map(|c| {
                let note = by_id.get(&c.note_id)?;
                let mark = parse_srs_cards(&note.body).into_iter().find(|m| m.ordinal as u32 == c.ordinal);
                Some(SrsDueCardViewRust {
                    note_title: note.meta.title.clone(),
                    question_excerpt: mark.map(|m| m.question.chars().take(120).collect()),
                    card: c,
                })
            })
            .collect();
        Ok(SrsDueResultRust {
            due,
            total,
            generated_at: chrono::Utc::now().to_rfc3339_opts(chrono::SecondsFormat::Millis, true),
        })
    })
}

#[tauri::command]
fn srs_grade(payload: SrsGradePayloadRust, state: tauri::State<Shared>) -> Envelope<SrsGradeResultRust> {
    wrap(|| {
        let grade = match payload.grade.as_str() {
            "again" => SrsGrade::Again,
            "hard" => SrsGrade::Hard,
            "good" => SrsGrade::Good,
            _ => return Err(CoreError::Validation("评分档位非法（仅支持 again/hard/good 三档）".into())),
        };
        let today = today_iso();
        let s = state.lock().unwrap();
        let graded = {
            let mut srs = s.srs.lock().unwrap();
            srs.grade(&payload.card_id, grade, &today)?
        };
        // dueRemaining = 评分后今日剩余队列数（活跃过滤 + nextDue ≤ 今日）
        let notes = s.notes.list_all()?;
        let active_ids: std::collections::HashSet<String> = notes.iter().map(|n| n.meta.id.clone()).collect();
        let due_remaining = s
            .srs
            .lock()
            .unwrap()
            .get_cards()
            .into_iter()
            .filter(|c| active_ids.contains(&c.note_id) && c.next_due <= today)
            .count();
        Ok(SrsGradeResultRust {
            card_id: payload.card_id.clone(),
            next_due: graded.next_due,
            interval: graded.interval,
            repetitions: graded.repetitions,
            due_remaining,
        })
    })
}

// ---- 阶段 4 桩全部移植完毕（批 8a 起 check_update 为末枚，phase4_stub 宏已删除）----

#[tauri::command]
fn mcp_start(
    app: tauri::AppHandle,
    state: tauri::State<Shared>,
    mcp: tauri::State<Mutex<McpManager>>,
) -> Envelope<McpStatusRust> {
    let (kb_root, transport, port, allow_writes) = {
        let s = state.lock().unwrap();
        (
            s.config.kb_root.clone(),
            s.config.mcp.transport.clone(),
            s.config.mcp.port,
            s.config.mcp.allow_writes,
        )
    };
    let index_dir = index_dir(&app).to_string_lossy().to_string();
    let mut mgr = mcp.lock().unwrap();
    match mgr.start(&kb_root, &index_dir, &transport, port, allow_writes) {
        Ok(status) => Envelope::ok(status),
        Err(msg) => Envelope::err("INTERNAL", msg),
    }
}
#[tauri::command]
fn mcp_stop(mcp: tauri::State<Mutex<McpManager>>) -> Envelope<McpStatusRust> {
    let mut mgr = mcp.lock().unwrap();
    mgr.stop();
    Envelope::ok(mgr.build_status())
}
// ---- 思源同步（阶段 4 批 6d：管理器实装；载荷解析中文校验经信封透传） ----

fn parse_siyuan_direction(s: &str) -> Result<SyncDirection> {
    match s {
        "push" => Ok(SyncDirection::Push),
        "pull" => Ok(SyncDirection::Pull),
        _ => Err(CoreError::Validation("同步方向无效".into())),
    }
}

fn parse_siyuan_mode(s: &str) -> Result<SyncMode> {
    match s {
        "manual" => Ok(SyncMode::Manual),
        "auto" => Ok(SyncMode::Auto),
        _ => Err(CoreError::Validation("同步模式无效".into())),
    }
}

fn parse_confirm_decision(s: &str) -> Result<ConfirmDecision> {
    match s {
        "confirm" => Ok(ConfirmDecision::Confirm),
        "skip-deletes" => Ok(ConfirmDecision::SkipDeletes),
        "proceed-with-delete" => Ok(ConfirmDecision::ProceedWithDelete),
        _ => Err(CoreError::Validation("确认决定无效".into())),
    }
}

fn parse_conflict_choice(s: &str) -> Result<ConflictChoice> {
    match s {
        "local" => Ok(ConflictChoice::Local),
        "siyuan" => Ok(ConflictChoice::Siyuan),
        _ => Err(CoreError::Validation("冲突处理方向无效".into())),
    }
}

#[tauri::command]
fn siyuan_test_connection(mgr: tauri::State<SiyuanSyncManager>) -> Envelope<ConnectionResult> {
    Envelope::ok(mgr.test_connection())
}

#[tauri::command]
fn siyuan_list_notebooks(mgr: tauri::State<SiyuanSyncManager>) -> Envelope<Vec<SiyuanNotebook>> {
    match mgr.list_notebooks() {
        Ok(v) => Envelope::ok(v),
        Err(e) => Envelope::err(e.code(), e.to_string()),
    }
}

#[tauri::command]
fn siyuan_create_notebook(mgr: tauri::State<SiyuanSyncManager>, name: String) -> Envelope<SiyuanNotebook> {
    match mgr.create_notebook(&name) {
        Ok(v) => Envelope::ok(v),
        Err(e) => Envelope::err(e.code(), e.to_string()),
    }
}

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct SiyuanStartPayloadRust {
    direction: String,
    mode: String,
    notebook_ids: Option<Vec<String>>,
}

#[tauri::command]
fn siyuan_start(
    mgr: tauri::State<SiyuanSyncManager>,
    payload: SiyuanStartPayloadRust,
) -> Envelope<serde_json::Value> {
    let parsed = parse_siyuan_direction(&payload.direction).and_then(|d| parse_siyuan_mode(&payload.mode).map(|m| (d, m)));
    match parsed {
        Err(e) => Envelope::err(e.code(), e.to_string()),
        Ok((direction, mode)) => match mgr.start(direction, mode, payload.notebook_ids) {
            Ok(snap) => Envelope::ok(serde_json::to_value(snap).unwrap_or_default()),
            Err(e) => Envelope::err(e.code(), e.to_string()),
        },
    }
}

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct SiyuanConfirmPayloadRust {
    run_id: String,
    decision: String,
    conflict_choice: Option<String>,
    overwrite_lossy: Option<bool>,
    target_notebook_id: Option<String>,
    overwrite_with_refs: Option<bool>,
}

#[tauri::command]
fn siyuan_confirm(
    mgr: tauri::State<SiyuanSyncManager>,
    payload: SiyuanConfirmPayloadRust,
) -> Envelope<serde_json::Value> {
    let choice: Result<Option<ConflictChoice>> = match payload.conflict_choice.as_deref() {
        Some(c) => parse_conflict_choice(c).map(Some),
        None => Ok(None),
    };
    let parsed = parse_confirm_decision(&payload.decision).and_then(|d| choice.map(|c| (d, c)));
    match parsed {
        Err(e) => Envelope::err(e.code(), e.to_string()),
        Ok((decision, conflict_choice)) => {
            let req = ConfirmRequest {
                run_id: payload.run_id,
                decision,
                conflict_choice,
                overwrite_lossy: payload.overwrite_lossy,
                target_notebook_id: payload.target_notebook_id,
                overwrite_with_refs: payload.overwrite_with_refs,
            };
            match mgr.confirm(req) {
                Ok(snap) => Envelope::ok(serde_json::to_value(snap).unwrap_or_default()),
                Err(e) => Envelope::err(e.code(), e.to_string()),
            }
        }
    }
}

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct SiyuanCancelPayloadRust {
    run_id: String,
}

#[tauri::command]
fn siyuan_cancel(mgr: tauri::State<SiyuanSyncManager>, payload: SiyuanCancelPayloadRust) -> Envelope<()> {
    mgr.cancel(&payload.run_id);
    Envelope::ok(())
}

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct SiyuanAssociationsPayloadRust {
    ids: Vec<String>,
}

#[tauri::command]
fn siyuan_get_associations(
    mgr: tauri::State<SiyuanSyncManager>,
    payload: SiyuanAssociationsPayloadRust,
) -> Envelope<serde_json::Value> {
    match mgr.get_associations(&payload.ids) {
        Ok(map) => Envelope::ok(serde_json::to_value(map).unwrap_or_default()),
        Err(e) => Envelope::err(e.code(), e.to_string()),
    }
}
/// 批量操作发起（设计 1.3（4）：立即返回 runId/total；执行后台线程 + bulk-progress 推送）
#[tauri::command]
fn bulk_start(
    bulk: tauri::State<BulkManager>,
    state: tauri::State<Shared>,
    payload: BulkStartPayload,
) -> Envelope<BulkStartOutRust> {
    let deps = {
        let s = state.lock().unwrap();
        BulkDeps {
            vault: s.vault.clone(),
            notes: s.notes.clone(),
        }
    };
    match bulk.start(deps, payload) {
        Ok((run_id, total)) => Envelope::ok(BulkStartOutRust { run_id, total }),
        Err(e) => Envelope::err(e.code(), e.to_string()),
    }
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct BulkCancelPayloadRust {
    run_id: String,
}

#[tauri::command]
fn bulk_cancel(bulk: tauri::State<BulkManager>, payload: BulkCancelPayloadRust) -> Envelope<()> {
    bulk.cancel(&payload.run_id);
    Envelope::ok(())
}

#[tauri::command]
fn bulk_trash_counts(state: tauri::State<Shared>) -> Envelope<BulkTrashCounts> {
    let deps = {
        let s = state.lock().unwrap();
        BulkDeps {
            vault: s.vault.clone(),
            notes: s.notes.clone(),
        }
    };
    Envelope::ok(BulkManager::trash_counts(&deps))
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct BulkRevealPayloadRust {
    dir: String,
}

/// 打开导出目录（Electron shell.openPath 同效；空目录 → VALIDATION，启动失败 → INTERNAL）
#[tauri::command]
fn bulk_reveal(payload: BulkRevealPayloadRust) -> Envelope<()> {
    let dir = payload.dir.trim();
    if dir.is_empty() {
        return Envelope::err("VALIDATION", "导出目录无效");
    }
    match std::process::Command::new("explorer").arg(dir).spawn() {
        Ok(_) => Envelope::ok(()),
        Err(e) => Envelope::err("INTERNAL", format!("打开目录失败：{e}")),
    }
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct BulkStartOutRust {
    run_id: String,
    total: usize,
}

#[tauri::command]
fn bulk_undo(
    bulk: tauri::State<BulkManager>,
    state: tauri::State<Shared>,
    payload: BulkUndoPayload,
) -> Envelope<BulkStartOutRust> {
    let deps = {
        let s = state.lock().unwrap();
        BulkDeps {
            vault: s.vault.clone(),
            notes: s.notes.clone(),
        }
    };
    match bulk.undo(deps, payload) {
        Ok((run_id, total)) => Envelope::ok(BulkStartOutRust { run_id, total }),
        Err(e) => Envelope::err(e.code(), e.to_string()),
    }
}
#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct BackupDirPayloadRust {
    dir: Option<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct BackupTotalOutRust {
    total: u64,
}

/// 一键备份发起（Electron backup:start 同口径：同步执行至终态 + backup-progress 推送 + 返回 total）
#[tauri::command]
fn backup_start(
    app: tauri::AppHandle,
    state: tauri::State<Shared>,
    payload: BackupDirPayloadRust,
) -> Envelope<BackupTotalOutRust> {
    let backup = state.lock().unwrap().backup.clone();
    let app_emit = app.clone();
    let progress_emit = app.clone();
    let last_done = Arc::new(std::sync::atomic::AtomicU64::new(0));
    let last_total = Arc::new(std::sync::atomic::AtomicU64::new(0));
    let ld = last_done.clone();
    let lt = last_total.clone();
    let on_progress: Arc<dyn Fn(u64, u64, u64, String) + Send + Sync> = Arc::new(move |done, total, bytes, title| {
        ld.store(done, std::sync::atomic::Ordering::SeqCst);
        lt.store(total, std::sync::atomic::Ordering::SeqCst);
        let _ = progress_emit.emit(
            "backup-progress",
            BackupProgressRust { phase: "running", done, total, bytes_copied: bytes, title, result: None, message: None },
        );
    });
    let ctx = BackupRunContext { on_progress };
    let dir = payload.dir.unwrap_or_default();
    match backup.start(&dir, &ctx) {
        Ok(result) => {
            let manifest = result.manifest.as_ref();
            let message = if result.cancelled {
                format!(
                    "已取消：已复制 {}/{}) 条，产物不完整（无 manifest），请勿当作完整备份",
                    result.done_count, result.total_count
                )
            } else {
                let mut parts = vec![format!(
                    "备份完成：笔记 {} · 媒体 {} · {}",
                    manifest.map(|m| m.note_count).unwrap_or(0),
                    manifest.map(|m| m.media_count).unwrap_or(0),
                    format_bytes_short(result.bytes_copied)
                )];
                let fail = manifest.map(|m| m.fail_count).unwrap_or(0);
                if fail > 0 {
                    parts.push(format!("失败 {fail} 条（详见清单）"));
                }
                if let Some(sc) = result.self_check.as_ref() {
                    if !sc.ok {
                        parts.push(format!("自检差异：{}", sc.diff.as_deref().unwrap_or("")));
                    }
                }
                parts.join(" · ")
            };
            let _ = app_emit.emit(
                "backup-progress",
                BackupProgressRust {
                    phase: if result.cancelled { "cancelled" } else { "done" },
                    done: result.done_count,
                    total: result.total_count,
                    bytes_copied: result.bytes_copied,
                    title: String::new(),
                    result: serde_json::to_value(&result).ok(),
                    message: Some(message),
                },
            );
            Envelope::ok(BackupTotalOutRust { total: result.total_count })
        }
        Err(e) => {
            let _ = app_emit.emit(
                "backup-progress",
                BackupProgressRust {
                    phase: "error",
                    done: last_done.load(std::sync::atomic::Ordering::SeqCst),
                    total: last_total.load(std::sync::atomic::Ordering::SeqCst),
                    bytes_copied: 0,
                    title: String::new(),
                    result: None,
                    message: Some(e.to_string()),
                },
            );
            Envelope::err(e.code(), e.to_string())
        }
    }
}

/// 取消进行中的备份/还原（幂等；终态由 backup-progress 推送表达——不走错误信封）
#[tauri::command]
fn backup_cancel(state: tauri::State<Shared>) -> Envelope<()> {
    state.lock().unwrap().backup.cancel();
    Envelope::ok(())
}

/// 还原预览（manifest 门禁 + 统计；只读不触碰库）
#[tauri::command]
fn backup_restore_preview(state: tauri::State<Shared>, payload: BackupDirPayloadRust) -> Envelope<RestorePreview> {
    let backup = state.lock().unwrap().backup.clone();
    let dir = payload.dir.unwrap_or_default();
    match backup.restore_preview(&dir) {
        Ok(preview) => Envelope::ok(preview),
        Err(e) => Envelope::err(e.code(), e.to_string()),
    }
}

/// 还原发起（Electron backup:restore 同口径：同步执行至终态 + backup-progress 推送 + 返回 total）
#[tauri::command]
fn backup_restore(
    app: tauri::AppHandle,
    state: tauri::State<Shared>,
    payload: BackupDirPayloadRust,
) -> Envelope<BackupTotalOutRust> {
    let backup = state.lock().unwrap().backup.clone();
    let app_emit = app.clone();
    let progress_emit = app.clone();
    let last_done = Arc::new(std::sync::atomic::AtomicU64::new(0));
    let last_total = Arc::new(std::sync::atomic::AtomicU64::new(0));
    let last_bytes = Arc::new(std::sync::atomic::AtomicU64::new(0));
    let ld = last_done.clone();
    let lt = last_total.clone();
    let lb = last_bytes.clone();
    let on_progress: Arc<dyn Fn(u64, u64, u64, String) + Send + Sync> = Arc::new(move |done, total, bytes, title| {
        ld.store(done, std::sync::atomic::Ordering::SeqCst);
        lt.store(total, std::sync::atomic::Ordering::SeqCst);
        lb.store(bytes, std::sync::atomic::Ordering::SeqCst);
        let _ = progress_emit.emit(
            "backup-progress",
            BackupProgressRust { phase: "running", done, total, bytes_copied: bytes, title, result: None, message: None },
        );
    });
    let ctx = BackupRunContext { on_progress };
    let dir = payload.dir.unwrap_or_default();
    match backup.restore(&dir, &ctx) {
        Ok(result) => {
            let message = if result.cancelled {
                format!("已取消：已完成部分保留（更新 {} · 新增 {}）", result.updated_count, result.created_count)
            } else {
                let mut parts = vec![format!(
                    "还原完成：更新 {} · 新增 {} · 媒体复制 {} · 跳过 {}",
                    result.updated_count, result.created_count, result.media_copied, result.media_skipped
                )];
                if !result.issues.is_empty() {
                    parts.push(format!("问题 {} 条（详见清单）", result.issues.len()));
                }
                parts.join(" · ")
            };
            let _ = app_emit.emit(
                "backup-progress",
                BackupProgressRust {
                    phase: if result.cancelled { "cancelled" } else { "done" },
                    done: last_done.load(std::sync::atomic::Ordering::SeqCst),
                    total: last_total.load(std::sync::atomic::Ordering::SeqCst),
                    bytes_copied: last_bytes.load(std::sync::atomic::Ordering::SeqCst),
                    title: String::new(),
                    result: serde_json::to_value(&result).ok(),
                    message: Some(message),
                },
            );
            Envelope::ok(BackupTotalOutRust { total: last_total.load(std::sync::atomic::Ordering::SeqCst) })
        }
        Err(e) => {
            let _ = app_emit.emit(
                "backup-progress",
                BackupProgressRust {
                    phase: "error",
                    done: last_done.load(std::sync::atomic::Ordering::SeqCst),
                    total: last_total.load(std::sync::atomic::Ordering::SeqCst),
                    bytes_copied: last_bytes.load(std::sync::atomic::Ordering::SeqCst),
                    title: String::new(),
                    result: None,
                    message: Some(e.to_string()),
                },
            );
            Envelope::err(e.code(), e.to_string())
        }
    }
}
// ---- 导入生态（阶段 4 批 5；进度与终态统一经 import-progress 广播——bulk/backup 同款口径）----

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct ImportScanPayloadRust {
    dir: Option<String>,
}

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct ImportRunPayloadRust {
    dir: Option<String>,
    file: Option<String>,
}

#[derive(Debug, Serialize)]
struct ImportTotalOutRust {
    total: u64,
}

/// import-progress 推送载荷（执行期间逐条推送；终态附带 result 与摘要）
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct ImportProgressRust {
    phase: &'static str,
    done: u64,
    total: u64,
    title: String,
    result: Option<ImportRunResult>,
    message: Option<String>,
}

/// 导入扫描（只读预览：枚举 + 宽限解析统计 + 媒体引用计数 + 同名计数——不占任务锁）
#[tauri::command]
fn import_scan(state: tauri::State<Shared>, payload: ImportScanPayloadRust) -> Envelope<ImportScanResult> {
    let import = state.lock().unwrap().import.clone();
    let dir = payload.dir.unwrap_or_default();
    match import.scan(&dir) {
        Ok(result) => Envelope::ok(result),
        Err(e) => Envelope::err(e.code(), e.to_string()),
    }
}

/// 导入发起（Electron import:run 同口径：同步执行至终态 + import-progress 推送 + 返回 total；
/// dir/file 二选一校验在服务内——单一事实源）
#[tauri::command]
fn import_run(
    app: tauri::AppHandle,
    state: tauri::State<Shared>,
    payload: ImportRunPayloadRust,
) -> Envelope<ImportTotalOutRust> {
    let import = state.lock().unwrap().import.clone();
    let app_emit = app.clone();
    let progress_emit = app.clone();
    let last_done = Arc::new(std::sync::atomic::AtomicU64::new(0));
    let last_total = Arc::new(std::sync::atomic::AtomicU64::new(0));
    let ld = last_done.clone();
    let lt = last_total.clone();
    let on_progress: Arc<dyn Fn(u64, u64, String) + Send + Sync> = Arc::new(move |done, total, title| {
        ld.store(done, std::sync::atomic::Ordering::SeqCst);
        lt.store(total, std::sync::atomic::Ordering::SeqCst);
        let _ = progress_emit.emit(
            "import-progress",
            ImportProgressRust { phase: "running", done, total, title, result: None, message: None },
        );
    });
    let ctx = ImportRunContext { on_progress };
    let dir = payload.dir.unwrap_or_default();
    let file = payload.file.unwrap_or_default();
    match import.run(&dir, &file, &ctx) {
        Ok(result) => {
            let message = if result.cancelled {
                format!("已取消：已导入 {} 篇，已完成部分保留", result.created_count)
            } else {
                let mut parts = vec![format!("导入完成：新增 {} 篇", result.created_count)];
                if result.failed_count > 0 {
                    parts.push(format!("失败 {} 篇（详见清单）", result.failed_count));
                }
                if result.media_missing > 0 {
                    parts.push(format!("缺失媒体 {} 处（引用保留）", result.media_missing));
                }
                parts.join(" · ")
            };
            let _ = app_emit.emit(
                "import-progress",
                ImportProgressRust {
                    phase: if result.cancelled { "cancelled" } else { "done" },
                    done: last_done.load(std::sync::atomic::Ordering::SeqCst),
                    total: last_total.load(std::sync::atomic::Ordering::SeqCst),
                    title: String::new(),
                    result: Some(result),
                    message: Some(message),
                },
            );
            Envelope::ok(ImportTotalOutRust { total: last_total.load(std::sync::atomic::Ordering::SeqCst) })
        }
        Err(e) => {
            let _ = app_emit.emit(
                "import-progress",
                ImportProgressRust {
                    phase: "error",
                    done: last_done.load(std::sync::atomic::Ordering::SeqCst),
                    total: last_total.load(std::sync::atomic::Ordering::SeqCst),
                    title: String::new(),
                    result: None,
                    message: Some(e.to_string()),
                },
            );
            Envelope::err(e.code(), e.to_string())
        }
    }
}

/// 取消进行中的导入任务（幂等；终态由 import-progress 推送表达——不走错误信封）
#[tauri::command]
fn import_cancel(state: tauri::State<Shared>) -> Envelope<()> {
    state.lock().unwrap().import.cancel();
    Envelope::ok(())
}

/// 选择 Markdown 文件（单文件直接执行；media_pick_video 先例形态——独立 import:pickFile 不重载）
#[tauri::command]
fn import_pick_file(app: tauri::AppHandle) -> Envelope<Option<String>> {
    let picked = app
        .dialog()
        .file()
        .set_title("选择 Markdown 文件")
        .add_filter("Markdown 文件", &["md", "markdown"])
        .add_filter("所有文件", &["*"])
        .blocking_pick_file();
    match picked {
        Some(fp) => Envelope::ok(fp.into_path().ok().map(|p| p.to_string_lossy().to_string())),
        None => Envelope::ok(None),
    }
}
#[tauri::command]
fn export_html(payload: ExportHtmlPayloadRust) -> Envelope<ExportHtmlResultRust> {
    match export::export_html(&payload) {
        Ok(r) => Envelope::ok(r),
        Err(e) => Envelope::err(e.code(), e.to_string()),
    }
}
/// PDF 导出（一频道两态薄委托 export 模块）：渲染缝 = Edge headless（偏差登记——
/// Tauri webview 无进程内静默打印面）；对话框缝 = tauri 保存对话框（defaultPath 全表达）。
#[tauri::command]
fn note_export_pdf(payload: NoteExportPdfPayloadRust, app: tauri::AppHandle) -> Envelope<Option<ExportPdfResultRust>> {
    let result = export::note_export_pdf(&payload, &export::render_pdf_edge, &|default| {
        let dir = default.parent()?;
        let name = default.file_name()?.to_string_lossy().to_string();
        match app
            .dialog()
            .file()
            .set_directory(dir)
            .set_file_name(name)
            .add_filter("PDF 文件", &["pdf"])
            .blocking_save_file()
        {
            Some(fp) => fp.into_path().ok(),
            None => None,
        }
    });
    match result {
        Ok(Some(file_name)) => Envelope::ok(Some(ExportPdfResultRust { file_name })),
        Ok(None) => Envelope::ok(None), // 取消 → null 静默（dialog cancel 语义）
        Err(e) => Envelope::err(e.code(), e.to_string()),
    }
}
#[tauri::command]
fn ai_ask(payload: AiAskPayload, ai: tauri::State<AiClient>) -> Envelope<AiAskAck> {
    // 校验闸失败 → VALIDATION 中文信封（引导态数据面）；受理成功 → {requestId} 立即返回
    match ai.ask(payload) {
        Ok(request_id) => Envelope::ok(AiAskAck { request_id }),
        Err(e) => Envelope::err(e.code(), e.to_string()),
    }
}
#[tauri::command]
fn ai_cancel(payload: AiCancelPayload, ai: tauri::State<AiClient>) -> Envelope<()> {
    ai.cancel(&payload.request_id); // 幂等——重复 cancel no-op（AiClient 内判定）
    Envelope::ok(())
}
#[tauri::command]
fn clip_fetch(payload: ClipFetchPayloadRust) -> Envelope<ClipFetchResult> {
    // 任何失败降级 ok 信封零抛错（degraded 字段承载）；仅 URL 校验 VALIDATION 抛错面
    match clip::fetch_clip_snapshot(&payload.url) {
        Ok(result) => Envelope::ok(result),
        Err(e) => Envelope::err(e.code(), e.to_string()),
    }
}
/// 长任务纪律：先 clone Arc 出锁外执行——create/逐图下载/重写/update 全程不持 Shared 锁。
#[tauri::command]
fn clip_save(payload: ClipSavePayloadRust, state: tauri::State<Shared>) -> Envelope<Note> {
    let (notes, media) = {
        let s = state.lock().unwrap();
        (s.notes.clone(), s.media.clone())
    };
    match clip::save_clip_note(&notes, &media, payload) {
        Ok(note) => Envelope::ok(note),
        Err(e) => Envelope::err(e.code(), e.to_string()),
    }
}
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct VideoDownloadCopyPayloadRust {
    url: String,
    note_rel: String,
}

/// 长任务纪律：先 clone Arc 出锁外执行——解析/下载/入库全程不持 Shared 锁（Electron 无全局锁同构）。
#[tauri::command]
fn video_parse(state: tauri::State<Shared>, url: String) -> Envelope<VideoInfo> {
    let video = { state.lock().unwrap().video.clone() };
    match video.parse_video(&url) {
        Ok(info) => Envelope::ok(info),
        Err(e) => Envelope::err(e.code(), e.message().to_string()),
    }
}

/// 视频下载 → 入库复制 → 临时目录清理（Electron video:downloadCopy 的 finally 语义对等：
/// 成败都清临时目录；入库复制走 MediaService save_video_by_copy 并挂 save_abort 取消标志）。
#[tauri::command]
fn video_download_copy(state: tauri::State<Shared>, payload: VideoDownloadCopyPayloadRust) -> Envelope<String> {
    let (video, media) = {
        let s = state.lock().unwrap();
        (s.video.clone(), s.media.clone())
    };
    // 每次保存新建中断令牌（Electron saveAbort 同口径）：下载期的取消也触达随后的入库复制
    video.begin_copy();
    let temp_path = match video.download_video(&payload.url) {
        Ok(t) => t,
        Err(e) => return Envelope::err(e.code(), e.message().to_string()),
    };
    video.report_progress(VideoProgress::new("copy").with_message("正在保存到知识库…"));
    let save_abort = video.save_abort_flag();
    let rel = media.save_video_by_copy(&temp_path, &payload.note_rel, Some(&save_abort));
    if let Some(dir) = PathBuf::from(&temp_path).parent() {
        let _ = std::fs::remove_dir_all(dir);
    }
    match rel {
        Ok(r) => Envelope::ok(r),
        Err(e) => Envelope::err(e.code(), e.to_string()),
    }
}

/// 音频下载（bestaudio + mp3 转码）→ 入库复制，同视频面契约。
#[tauri::command]
fn video_audio_download_copy(state: tauri::State<Shared>, payload: VideoDownloadCopyPayloadRust) -> Envelope<String> {
    let (video, media) = {
        let s = state.lock().unwrap();
        (s.video.clone(), s.media.clone())
    };
    video.begin_copy();
    let temp_path = match video.download_audio(&payload.url) {
        Ok(t) => t,
        Err(e) => return Envelope::err(e.code(), e.message().to_string()),
    };
    video.report_progress(VideoProgress::new("copy").with_message("正在保存到知识库…"));
    let save_abort = video.save_abort_flag();
    let rel = media.save_audio_by_copy(&temp_path, &payload.note_rel, Some(&save_abort));
    if let Some(dir) = PathBuf::from(&temp_path).parent() {
        let _ = std::fs::remove_dir_all(dir);
    }
    match rel {
        Ok(r) => Envelope::ok(r),
        Err(e) => Envelope::err(e.code(), e.to_string()),
    }
}

#[tauri::command]
fn video_cancel(state: tauri::State<Shared>) -> Envelope<()> {
    let video = { state.lock().unwrap().video.clone() };
    video.cancel();
    Envelope::ok(())
}

/// 丢弃随视频生成的笔记（Electron video:discardNote：删笔记文件，媒体文件留回收站口径由 MediaService 管）。
#[tauri::command]
fn video_discard_note(state: tauri::State<Shared>, id: String) -> Envelope<()> {
    wrap(|| {
        let s = state.lock().unwrap();
        s.notes.delete(&id)
    })
}
#[tauri::command]
fn check_update() -> Envelope<UpdateCheckResultRust> {
    // CR-03 轻量更新检查（批 8a）：手动触发零后台轮询；currentVersion = 包版本单一来源
    // （Electron app.getVersion 同位——阶段 5 打包版本 bump 后自动同源）
    let current = env!("CARGO_PKG_VERSION");
    // Result 全路径（lib.rs 作用域内 Result = kb-core 1 参别名——批 6 坑 5 同族）
    let result = check_for_update(current, &|| -> std::result::Result<Option<String>, ()> {
        Ok(fetch_latest_release_tag())
    });
    Envelope::ok(result)
}

// ---- kbmedia:// 自定义协议（笔记内媒体加载面；Electron main handleMediaRequest 同构移植）----
//
// Electron 版以 registerSchemesAsPrivileged（standard/secure/supportFetchAPI/stream）注册
// kbmedia:// 并由 protocol.handle 流式响应；Tauri 2 等价面 = Builder::register_uri_scheme_protocol。
// 平台差异（wry WebView2 workaround）：Windows 侧自定义 scheme 的子资源请求必须呈
// http://kbmedia.localhost/<path> 形态才被资源过滤器拦截（wry 还原为 kbmedia://localhost/<path>
// 后入 handler，pathname 口径一致）；macOS/Linux 原生注册 scheme，kbmedia://localhost/<path> 直达。
// 渲染层 toMediaUrl 按平台产出对应形态（frontend/src/renderer/api/kb.ts，唯一偏离「渲染层原样」处）。
// 偏差登记：Electron 流式响应；Tauri 2 协议 handler 为同步面，整文件读入内存（Range 请求仍按
// 区间切片读取，<video> 拖动进度条 / moov 尾部 MP4 的 206 语义完整保留）。

/// 扩展名 → MIME（Electron main extensionMime 同表；未知扩展 application/octet-stream）。
pub(crate) fn kbmedia_mime(rel: &str) -> &'static str {
    let ext = rel.rsplit_once('.').map(|(_, e)| e).unwrap_or("");
    match ext.to_ascii_lowercase().as_str() {
        "mp4" => "video/mp4",
        "webm" => "video/webm",
        "mov" => "video/quicktime",
        "mkv" => "video/x-matroska",
        "avi" => "video/x-msvideo",
        "m4v" => "video/x-m4v",
        "mp3" => "audio/mpeg",
        "m4a" => "audio/mp4",
        "flac" => "audio/flac",
        "wav" => "audio/wav",
        "ogg" => "audio/ogg",
        "opus" => "audio/ogg",
        "aac" => "audio/aac",
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "gif" => "image/gif",
        "webp" => "image/webp",
        "svg" => "image/svg+xml",
        "bmp" => "image/bmp",
        "ico" => "image/x-icon",
        _ => "application/octet-stream",
    }
}

/// 百分号解码（%XX → UTF-8 字节；toMediaUrl 侧 encodeURIComponent 逐段编码的还原面）。
/// 非法 % 序列 / 非 UTF-8 字节 → None（Electron decodeURIComponent 抛错 → 404 同口径）。
pub(crate) fn percent_decode(input: &str) -> Option<String> {
    let bytes = input.as_bytes();
    let mut out: Vec<u8> = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%' && i + 2 < bytes.len() {
            let hi = (bytes[i + 1] as char).to_digit(16)?;
            let lo = (bytes[i + 2] as char).to_digit(16)?;
            out.push((hi * 16 + lo) as u8);
            i += 3;
        } else {
            out.push(bytes[i]);
            i += 1;
        }
    }
    String::from_utf8(out).ok()
}

/// 解析 bytes=a-b / bytes=a- / bytes=-n 形式 Range 头；非法返回 None（Electron parseByteRange 同构，
/// 含后缀区间与 end 截断到 size-1；非法 → None → 回退 200 全量响应）。
pub(crate) fn parse_byte_range(header: &str, size: u64) -> Option<(u64, u64)> {
    let spec = header.trim().strip_prefix("bytes=")?;
    let (start_s, end_s) = spec.split_once('-')?;
    if start_s.is_empty() && end_s.is_empty() {
        return None;
    }
    let (start, end) = if start_s.is_empty() {
        // 后缀区间：最后 n 字节
        let suffix: u64 = end_s.parse::<u64>().ok()?;
        if suffix == 0 {
            return None;
        }
        (size.saturating_sub(suffix), size.saturating_sub(1))
    } else {
        let start: u64 = start_s.parse::<u64>().ok()?;
        let end: u64 = if end_s.is_empty() {
            size.saturating_sub(1)
        } else {
            end_s.parse::<u64>().ok()?.min(size.saturating_sub(1))
        };
        (start, end)
    };
    if start > end || start >= size {
        return None;
    }
    Some((start, end))
}

/// kbmedia:// 协议 handler：pathname → 知识库内文件响应（路径穿越防护 + Range 206 + MIME 表）。
/// host 忽略（kb/localhost 形态兼容）；kb_root 动态读取（Electron currentKbRoot 同缝——设置切换即时生效）。
fn kbmedia_protocol(
    ctx: tauri::UriSchemeContext<'_, tauri::Wry>,
    request: tauri::http::Request<Vec<u8>>,
) -> tauri::http::Response<Vec<u8>> {
    let not_found = || -> tauri::http::Response<Vec<u8>> {
        tauri::http::Response::builder()
            .status(tauri::http::StatusCode::NOT_FOUND)
            .body(Vec::new())
            .unwrap_or_else(|_| tauri::http::Response::new(Vec::new()))
    };
    // pathname 还原（百分号解码 + 去前导斜杠；decodeURIComponent 同口径）
    let rel = match percent_decode(request.uri().path()) {
        Some(r) => r.trim_start_matches('/').to_string(),
        None => return not_found(),
    };
    if rel.is_empty() {
        return not_found();
    }
    // 穿越防护：.. 段拒绝（assertNoTraversal 同口径）
    if rel.split('/').any(|seg| seg == "..") {
        return not_found();
    }
    // kb_root 动态读取（设置切换即时生效缝）
    let kb_root = ctx
        .app_handle()
        .state::<Mutex<AppState>>()
        .lock()
        .ok()
        .map(|s| s.config.kb_root.clone())
        .filter(|r| !r.is_empty());
    let Some(kb_root) = kb_root else {
        return not_found();
    };
    let root = PathBuf::from(&kb_root);
    let abs = root.join(&rel);
    // 边界校验：解析路径必须仍在知识库根内（媒体路径越界同口径；drive 前缀注入亦被此闸拦截）
    if !abs.starts_with(&root) {
        return not_found();
    }
    let meta = match std::fs::metadata(&abs) {
        Ok(m) if m.is_file() => m,
        _ => return not_found(),
    };
    let size = meta.len();
    let mime = kbmedia_mime(&rel);
    let range = request
        .headers()
        .get(tauri::http::header::RANGE)
        .and_then(|v| v.to_str().ok())
        .and_then(|h| parse_byte_range(h, size));
    let builder = tauri::http::Response::builder()
        .header(tauri::http::header::CONTENT_TYPE, mime)
        .header(tauri::http::header::ACCEPT_RANGES, "bytes");
    let response = match range {
        // 206 部分内容：<video> 拖动进度条 / moov 元数据在文件尾部的 MP4 必需（seek + 区间读）
        Some((start, end)) => {
            let mut file = match std::fs::File::open(&abs) {
                Ok(f) => f,
                Err(_) => return not_found(),
            };
            if file.seek(std::io::SeekFrom::Start(start)).is_err() {
                return not_found();
            }
            let want = (end - start + 1) as usize;
            let mut buf: Vec<u8> = Vec::with_capacity(want);
            let mut tmp = [0u8; 64 * 1024];
            while buf.len() < want {
                let n = want - buf.len();
                let chunk = n.min(tmp.len());
                match file.read(&mut tmp[..chunk]) {
                    Ok(0) => break,
                    Ok(k) => buf.extend_from_slice(&tmp[..k]),
                    Err(_) => return not_found(),
                }
            }
            builder
                .status(tauri::http::StatusCode::PARTIAL_CONTENT)
                .header(tauri::http::header::CONTENT_LENGTH, buf.len().to_string())
                .header(
                    tauri::http::header::CONTENT_RANGE,
                    format!("bytes {start}-{end}/{size}"),
                )
                .body(buf)
        }
        // 200 全量响应（Accept-Ranges 宣告 + Content-Length）
        None => match std::fs::read(&abs) {
            Ok(buf) => builder
                .header(tauri::http::header::CONTENT_LENGTH, buf.len().to_string())
                .body(buf),
            Err(_) => return not_found(),
        },
    };
    response.unwrap_or_else(|_| not_found())
}

// ---- 入口 ----

pub fn run() {
    let app = tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        // 单实例锁（批 8d——Electron requestSingleInstanceLock/second-instance 同构：
        // 二次启动 → 聚焦既有主窗，零第二进程）
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(w) = app.get_webview_window("main") {
                let _ = w.unminimize();
                let _ = w.show();
                let _ = w.set_focus();
            }
        }))
        // 全局快捷键（C-18 Ctrl+Alt+J 切换收集窗——键位注册在 setup 走 shell::register_capture_shortcut，
        // 此处仅挂事件分发：Pressed → toggle_capture_window）
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, _shortcut, event| {
                    if event.state == tauri_plugin_global_shortcut::ShortcutState::Pressed {
                        shell::toggle_capture_window(app);
                    }
                })
                .build(),
        )
        .register_uri_scheme_protocol("kbmedia", kbmedia_protocol)
        .setup(|app| {
            let state = build_state(app.handle());
            // autoStart 参数先取（state 移动进 manage 前）
            let auto_start = state.config.mcp.auto_start;
            let (kb_root, transport, port, allow_writes) = (
                state.config.kb_root.clone(),
                state.config.mcp.transport.clone(),
                state.config.mcp.port,
                state.config.mcp.allow_writes,
            );
            let index_dir = index_dir(app.handle()).to_string_lossy().to_string();
            app.manage(Mutex::new(state));
            // 媒体本地 HTTP 服务器（批 9）：独立 Arc 面（config_set 服务束重建不触碰）+ 启动
            // bind（失败披露降级——媒体面中断，托盘/主窗/其余功能不受影响）
            let media_root = Arc::new(Mutex::new(kb_root.clone()));
            app.manage(media_root.clone());
            if let Err(e) = media_server::start(media_root) {
                eprintln!(
                    "[media] 媒体本地服务器启动失败（视频/图片面降级，检查端口 {} 占用）: {e}",
                    media_server::MEDIA_HTTP_PORT
                );
            }
            app.manage(Mutex::new(McpManager::new()));
            // 批量操作管理器（阶段 4 批 3）：bulk-progress 推送 + 单任务占用
            let bulk_handle = app.handle().clone();
            let bulk_manager = BulkManager::new(move |p: BulkProgress| {
                let _ = bulk_handle.emit("bulk-progress", p);
            });
            // 门2 写任务占用判定用克隆（BackupScheduler is_write_task_busy——bulk + 导入 + 思源并列）
            let bulk_for_sched = bulk_manager.clone();
            app.manage(bulk_manager);
            // 思源同步管理器（阶段 4 批 6d）：siyuan-progress 推送 + 单任务占用 + 自动推送 30s 防抖
            // + 常驻提示；配置/服务/推送全部闭包注入（getter 口径——rebuildVault 切换 kbRoot 后不持陈旧引用）
            let siy_app = app.handle().clone();
            let siy_app2 = app.handle().clone();
            let siy_app3 = app.handle().clone();
            let siy_push_app = app.handle().clone();
            let siyuan_manager = SiyuanSyncManager::new(SiyuanManagerDeps {
                get_config: Arc::new(move || {
                    let st = siy_app.state::<Shared>();
                    let s = st.lock().unwrap();
                    ConfigSlice {
                        base_url: s.config.siyuan.base_url.clone(),
                        token: s.config.siyuan.token.clone(),
                        auto_push: s.config.siyuan.auto_push,
                        kb_root: s.config.kb_root.clone(),
                        thresholds: kb_core::siyuan::SiyuanThresholds {
                            large_update_count: s.config.siyuan.thresholds.large_update_count,
                            large_create_count: s.config.siyuan.thresholds.large_create_count,
                            batch_delete_count: s.config.siyuan.thresholds.batch_delete_count,
                            batch_delete_ratio: s.config.siyuan.thresholds.batch_delete_ratio,
                        },
                        connection: ConnectionSlice {
                            tested_fp: s.config.siyuan.connection.tested_fp.clone(),
                            version: s.config.siyuan.connection.version.clone(),
                            notebook_count: s.config.siyuan.connection.notebook_count,
                            readonly: s.config.siyuan.connection.readonly,
                            tested_at: s.config.siyuan.connection.tested_at.clone(),
                        },
                    }
                }),
                persist_connection: Arc::new(move |conn: ConnectionSlice| {
                    let st = siy_app2.state::<Shared>();
                    let mut s = st.lock().unwrap();
                    s.config.siyuan.connection.tested_fp = conn.tested_fp;
                    s.config.siyuan.connection.version = conn.version;
                    s.config.siyuan.connection.notebook_count = conn.notebook_count;
                    s.config.siyuan.connection.readonly = conn.readonly;
                    s.config.siyuan.connection.tested_at = conn.tested_at;
                    save_config(&siy_app2, &s.config);
                }),
                get_services: Arc::new(move || {
                    let st = siy_app3.state::<Shared>();
                    let s = st.lock().unwrap();
                    SyncServices { vault: s.vault.clone() }
                }),
                push: Arc::new(move |p: SyncProgress| {
                    let _ = siy_push_app.emit("siyuan-progress", p);
                }),
                auto_push_debounce_ms: None,
            });
            let siy_for_sched = siyuan_manager.clone();
            app.manage(siyuan_manager.clone());
            // 启动调度一次自动推送（UNCLEAR 11 裁定：覆盖应用关闭期间的改动；开关关闭则不调度）
            siyuan_manager.on_app_ready();
            // 定时备份调度器（阶段 4 批 4）：30s tick + 三门避让 + 保留淘汰；deps 闭包注入
            // （getter 口径——rebuildVault 切换 kbRoot 后不持陈旧 backup/prefs/config 引用）
            let sched_app = app.handle().clone();
            let get_config: Arc<dyn Fn() -> (Option<BackupScheduleView>, String) + Send + Sync> = Arc::new(move || {
                let st = sched_app.state::<Shared>();
                let g = st.lock().unwrap();
                let view = g.config.backup.as_ref().map(|b| BackupScheduleView {
                    enabled: b.enabled.unwrap_or(false),
                    frequency: b.frequency.clone().unwrap_or_default(),
                    retention: b.retention,
                    dir: b.dir.clone().unwrap_or_default(),
                });
                (view, g.config.kb_root.clone())
            });
            let sched_app2 = app.handle().clone();
            let get_last_backup_at: Arc<dyn Fn() -> Option<String> + Send + Sync> = Arc::new(move || {
                let st = sched_app2.state::<Shared>();
                let g = st.lock().unwrap();
                g.prefs.get().ok().and_then(|p| p.last_backup_at)
            });
            let sched_app3 = app.handle().clone();
            let get_backup: Arc<dyn Fn() -> Arc<BackupService> + Send + Sync> = Arc::new(move || {
                sched_app3.state::<Shared>().lock().unwrap().backup.clone()
            });
            let sched_app4 = app.handle().clone();
            let is_write_task_busy: Arc<dyn Fn() -> bool + Send + Sync> = Arc::new(move || {
                if bulk_for_sched.is_busy() {
                    return true;
                }
                if siy_for_sched.is_busy() {
                    return true;
                }
                sched_app4.state::<Shared>().lock().unwrap().import.is_busy()
            });
            let broadcast_app = app.handle().clone();
            let broadcast: Arc<dyn Fn(BackupProgressRust) + Send + Sync> = Arc::new(move |e: BackupProgressRust| {
                let _ = broadcast_app.emit("backup-progress", e);
            });
            let scheduler = BackupScheduler::start(BackupSchedulerDeps {
                get_config,
                get_last_backup_at,
                get_backup,
                is_write_task_busy,
                broadcast,
            });
            app.manage(scheduler);
            // AI 问答客户端（阶段 4 批 7a）：ai-stream 推送 + 会话内存密钥链（note_keys 同口径
            // ——偏差登记：无 safeStorage/DPAPI 加密持久化，keyDegraded=true 诚实披露）；
            // deps 全闭包注入（getter 口径——rebuildVault 切换 kbRoot 后不持陈旧 search/notes 引用）
            let ai_key_store = Arc::new(Mutex::new(String::new()));
            app.manage(AiKeyState(ai_key_store.clone()));
            let ai_app = app.handle().clone();
            let ai_app2 = app.handle().clone();
            let ai_app3 = app.handle().clone();
            let ai_push_app = app.handle().clone();
            let ai_client = AiClient::new(AiClientDeps {
                get_config: Arc::new(move || {
                    let st = ai_app.state::<Shared>();
                    let s = st.lock().unwrap();
                    AiConfigSlice {
                        enabled: s.config.ai.as_ref().and_then(|a| a.enabled).unwrap_or(false),
                        base_url: s.config.ai.as_ref().and_then(|a| a.base_url.clone()).unwrap_or_default(),
                        model: s.config.ai.as_ref().and_then(|a| a.model.clone()).unwrap_or_default(),
                    }
                }),
                search: Arc::new(move |q: &str, limit: usize| {
                    let st = ai_app2.state::<Shared>();
                    let search = st.lock().unwrap().search.clone();
                    search.search(q, limit).map_err(|e| e.to_string())
                }),
                read_note: Arc::new(move |id: &str| {
                    let st = ai_app3.state::<Shared>();
                    let notes = st.lock().unwrap().notes.clone();
                    notes.read(id).map_err(|e| e.to_string())
                }),
                key_load: {
                    let ks = ai_key_store.clone();
                    Arc::new(move || ks.lock().unwrap().clone())
                },
                push: Arc::new(move |e: ai_client::AiStreamEvent| {
                    let _ = ai_push_app.emit("ai-stream", e);
                }),
            });
            app.manage(ai_client);
            // CR-05 主进程日志（批 8b）：零依赖落盘 + 1MB×4 代轮转（决策 #4）；启动 info +
            // panic 钩子 error（Electron uncaughtException 同族；render/child-process-gone
            // 无 Tauri 对等钩子——偏差登记）
            {
                // crate:: 路径绕开 setup 闭包内同名局部绑定遮蔽（index_dir: String，:3248）
                let log_dir = crate::index_dir(&app.handle());
                let logger = Arc::new(AppLogger::new(log_dir));
                logger.info("main", &format!("应用启动 v{}", env!("CARGO_PKG_VERSION")));
                let panic_logger = logger.clone();
                std::panic::set_hook(Box::new(move |info| {
                    let payload = info.payload_as_str().unwrap_or("unknown panic");
                    // 位置 + backtrace 补记（payload 单独不含崩溃位置——视频笔记打开即崩
                    // TryFromIntError(PosOverflow) 排障需 file:line 定位）
                    let loc = info
                        .location()
                        .map(|l| format!("{}:{}:{}", l.file(), l.line(), l.column()))
                        .unwrap_or_else(|| "?".to_string());
                    let bt = std::backtrace::Backtrace::force_capture().to_string();
                    panic_logger.error("main", &format!("未捕获 panic：{payload} @ {loc}"), Some(&bt));
                }));
                app.manage(logger);
            }
            // C79 窗口边界记忆（批 8c）：启动 clamp 应用（主 monitor）+ moved/resized 防抖 500ms
            // 落盘 + close 末次写（Electron index.ts boundsSaveTimer/persistWindowBoundsNow 同构）。
            // 偏差登记：workArea → 全屏尺寸（Tauri Monitor 无 workArea 面）；conf 窗口先建后 clamp
            // （Electron 创建前 clamp——首帧瞬时默认尺寸）；set_size inner 与持久化 outer 框差。
            if let Some(win) = app.get_webview_window("main") {
                // ① 启动 clamp（无记录 → 系统默认居中不传坐标——首启零回归）
                let recorded = {
                    let st = app.state::<Shared>();
                    let guard = st.lock().unwrap(); // 显式绑定（E0597 纪律同 persist_window_bounds_now）
                    guard.config.window.clone()
                };
                // primary_monitor() = Result<Option<Monitor>>（tauri 2.13 新 API）——ok().flatten()
                if let (Some(b), Some(mon)) = (recorded, win.primary_monitor().ok().flatten()) {
                    let wa = WorkArea {
                        x: mon.position().x as f64,
                        y: mon.position().y as f64,
                        width: mon.size().width as f64,
                        height: mon.size().height as f64,
                    };
                    let clamped = clamp_window_bounds(
                        Some(WindowBoundsInput { x: b.x, y: b.y, width: b.width as f64, height: b.height as f64 }),
                        &wa,
                        960.0,
                        600.0,
                    );
                    let _ = win.set_size(tauri::PhysicalSize::new(
                        clamped.width.round() as u32,
                        clamped.height.round() as u32,
                    ));
                    if let (Some(x), Some(y)) = (clamped.x, clamped.y) {
                        let _ = win.set_position(tauri::PhysicalPosition::new(x.round() as i32, y.round() as i32));
                    }
                }
                // ② 防抖落盘线程（mpsc + recv_timeout 500ms 合并——Electron boundsSaveTimer 同构；
                //    事件侧唯一发送端 = 监听器闭包，drop(tx) 后线程随通道关闭退出）
                let (tx, rx) = std::sync::mpsc::channel::<()>();
                let persist_win = win.clone();
                let persist_app = app.handle().clone();
                std::thread::spawn(move || {
                    loop {
                        if rx.recv().is_err() {
                            break;
                        }
                        loop {
                            match rx.recv_timeout(std::time::Duration::from_millis(500)) {
                                Ok(()) => continue,
                                Err(std::sync::mpsc::RecvTimeoutError::Timeout) => break,
                                Err(std::sync::mpsc::RecvTimeoutError::Disconnected) => return,
                            }
                        }
                        persist_window_bounds_now(&persist_win, &persist_app);
                    }
                });
                // ③ 事件订阅：moved/resized 触发防抖；close 末次写同步直落（拦截裁决 = 批 8d 监听器）
                let tx_move = tx.clone();
                let close_win = win.clone();
                let close_app = app.handle().clone();
                win.on_window_event(move |event| {
                    match event {
                        tauri::WindowEvent::Moved(_) | tauri::WindowEvent::Resized(_) => {
                            let _ = tx_move.send(());
                        }
                        tauri::WindowEvent::CloseRequested { .. } => {
                            persist_window_bounds_now(&close_win, &close_app);
                        }
                        _ => {}
                    }
                });
                drop(tx);
            }
            // 摘要首算调度器（批 7d/C92）：deps 全注入 + spawn 缝 = std::thread::spawn（片间让出天然不阻 UI/IPC）；
            // watcher 就绪后经 on_notes_changed 增量续算；note:list summaryGen 进度消费面
            {
                let sum_notes = app.state::<Shared>().lock().unwrap().notes.clone();
                let sum_summaries = app.state::<Shared>().lock().unwrap().summaries.clone();
                let sum_push_app = app.handle().clone();
                // Arc 克隆前置（move 闭包各持一份所有权——多闭包共享同 Arc 的 E0382 纪律）
                let sum_list_all_notes = sum_notes.clone();
                let sum_read_notes = sum_notes.clone();
                let sum_get_summaries = sum_summaries.clone();
                let sum_set_summaries = sum_summaries.clone();
                let sum_deps = SummarySchedulerDeps {
                    list_all: Arc::new(move || sum_list_all_notes.list_all()),
                    read_note: Arc::new(move |id: &str| {
                        sum_read_notes.read_with_mtime(id).map(|w| (w.note, w.mtime))
                    }),
                    summary_get: Arc::new(move |id: &str| sum_get_summaries.get(id)),
                    summary_set: Arc::new(move |id: &str, text: &str, generated_at: &str, mtime: u64| {
                        sum_set_summaries.set(id, text, generated_at, mtime)
                    }),
                    push_progress: Arc::new(move |files: Vec<String>| {
                        let _ = sum_push_app.emit("kb-changed", files);
                    }),
                    spawn: Arc::new(|f: Box<dyn FnOnce() + Send>| {
                        std::thread::spawn(f);
                    }),
                };
                let sum_sched = SummaryScheduler::new(sum_deps);
                app.manage(sum_sched.clone());
                sum_sched.start();
            }
            // C102 全局收集外壳 + C75 退出握手（批 8d——shell.rs 承载，lib.rs 仅接线增量）：
            // 托盘构造（左键切换收集窗/右键菜单三项，失败披露降级）→ 全局快捷键注册（失败降级
            // 披露）→ 握手态 manage → CloseRequested 拦截接线（bounds 末次写已由上方监听器先行，
            // 拦截裁决后置——T04 时序）
            {
                shell::setup_tray(app.handle());
                shell::register_capture_shortcut(app.handle());
                app.manage(Mutex::new(shell::CloseHandshake::default()));
                shell::setup_close_handshake(app.handle());
            }
            // autoStart（Electron index.ts setup 同口径）：失败只记日志，不阻断应用启动
            if auto_start {
                let mgr = app.state::<Mutex<McpManager>>();
                let mut m = mgr.lock().unwrap();
                if let Err(e) = m.start(&kb_root, &index_dir, &transport, port, allow_writes) {
                    eprintln!("[mcp] 自动启动失败: {e}");
                }
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            config_get,
            config_set,
            tag_list,
            mcp_status,
            siyuan_get_overview,
            prefs_get,
            prefs_record_recent,
            note_list,
            note_read,
            note_create,
            note_update,
            note_delete,
            note_list_by_tag,
            note_list_trash,
            note_restore,
            search_query,
            dialog_choose_dir,
            window_close_respond,
            report_error,
            // ---- 阶段 3b 本地命令面（36 枚）----
            note_rewrite_refs,
            note_reveal,
            note_copy_path,
            note_related,
            note_encrypt,
            note_decrypt,
            link_fetch,
            link_save,
            link_save_manual,
            media_save_image,
            media_save_media_bytes,
            media_save_video_copy,
            media_save_video_ref,
            media_pick_video,
            storage_inspect,
            clean_orphan_media,
            empty_trash,
            template_list,
            template_create,
            tag_rename,
            tag_merge,
            prefs_toggle_pin,
            prefs_set_tag_color,
            prefs_set_note_color,
            prefs_record_query,
            prefs_remove_query,
            prefs_set_lock,
            prefs_set_media_state,
            prefs_set_view_state,
            prefs_set_smart_folders,
            history_list,
            history_read,
            history_create,
            history_restore,
            srs_due,
            srs_grade,
            // ---- 阶段 4 桩（34 枚）----
            mcp_start,
            mcp_stop,
            siyuan_test_connection,
            siyuan_list_notebooks,
            siyuan_create_notebook,
            siyuan_start,
            siyuan_confirm,
            siyuan_cancel,
            siyuan_get_associations,
            bulk_start,
            bulk_cancel,
            bulk_trash_counts,
            bulk_reveal,
            bulk_undo,
            backup_start,
            backup_cancel,
            backup_restore_preview,
            backup_restore,
            import_scan,
            import_run,
            import_cancel,
            import_pick_file,
            export_html,
            note_export_pdf,
            ai_ask,
            ai_cancel,
            clip_fetch,
            clip_save,
            video_parse,
            video_download_copy,
            video_audio_download_copy,
            video_cancel,
            video_discard_note,
            check_update
        ])
        .build(tauri::generate_context!())
        .expect("error while building tauri application");
    // 应用退出 → 立即停 MCP 子进程（Electron before-quit stopImmediate 同口径：不等待）
    app.run(|handle, event| {
        if let tauri::RunEvent::Exit = event {
            if let Some(mgr) = handle.try_state::<Mutex<McpManager>>() {
                mgr.lock().unwrap().stop_immediate();
            }
            // 批量任务退出处置（与 MCP 停止并列；Electron before-quit dispose 同口径）
            if let Some(bulk) = handle.try_state::<BulkManager>() {
                bulk.dispose();
            }
            // 定时备份调度器退出（Electron before-quit backupScheduler.stop() 同口径：清 tick 线程）
            if let Some(sched) = handle.try_state::<BackupScheduler>() {
                sched.stop();
            }
            // 摘要调度器退出（批 7d）：轮次线程终止；已写缓存天然保留（逐篇原子写，中断零半态——下次启动队列续算）
            if let Some(sum_sched) = handle.try_state::<Arc<SummaryScheduler>>() {
                sum_sched.stop();
            }
            // 思源同步退出处置（Electron before-quit dispose() 同口径：清防抖定时器 + 运行中任务落 interrupted）
            if let Some(siy) = handle.try_state::<SiyuanSyncManager>() {
                siy.dispose();
            }
            // AI 在途流退出处置（Electron before-quit abortAll() 同口径——取消信号全链承载坑 #7）
            if let Some(ai) = handle.try_state::<AiClient>() {
                ai.abort_all();
            }
        }
    });
}
#[cfg(test)]
mod kbmedia_tests {
    use super::{kbmedia_mime, parse_byte_range, percent_decode};

    #[test]
    fn percent_decode_ascii_and_utf8() {
        assert_eq!(percent_decode("/media/a%20b.mp4").unwrap(), "/media/a b.mp4");
        assert_eq!(percent_decode("%E4%B8%AD%E6%96%87.mp4").unwrap(), "中文.mp4");
        assert_eq!(percent_decode("/media/x.png").unwrap(), "/media/x.png");
    }

    #[test]
    fn percent_decode_invalid() {
        assert!(percent_decode("/media/%zz.mp4").is_none());
        assert!(percent_decode("/media/%2.mp4").is_none());
    }

    #[test]
    fn range_forms() {
        assert_eq!(parse_byte_range("bytes=0-99", 1000), Some((0, 99)));
        assert_eq!(parse_byte_range("bytes=500-", 1000), Some((500, 999)));
        assert_eq!(parse_byte_range("bytes=-100", 1000), Some((900, 999)));
        // end 截断到 size-1
        assert_eq!(parse_byte_range("bytes=900-5000", 1000), Some((900, 999)));
    }

    #[test]
    fn range_invalid() {
        assert_eq!(parse_byte_range("bytes=1000-", 1000), None); // start >= size
        assert_eq!(parse_byte_range("bytes=-0", 1000), None); // 后缀 0 非法
        assert_eq!(parse_byte_range("items=0-99", 1000), None); // 非 bytes= 前缀
        assert_eq!(parse_byte_range("bytes=", 1000), None);
        assert_eq!(parse_byte_range("bytes=50-10", 1000), None); // start > end
    }

    #[test]
    fn mime_map() {
        assert_eq!(kbmedia_mime("media/a.MP4"), "video/mp4");
        assert_eq!(kbmedia_mime("media/x.webm"), "video/webm");
        assert_eq!(kbmedia_mime("media/a.opus"), "audio/ogg");
        assert_eq!(kbmedia_mime("media/x.unknown"), "application/octet-stream");
        assert_eq!(kbmedia_mime("media/noext"), "application/octet-stream");
    }
}
