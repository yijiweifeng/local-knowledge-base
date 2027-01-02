//! BackupService：一键全库备份与保守还原（阶段 4 批 4，移植 Electron src/core/backup-service.ts）。
//!
//! 备份 = 字节级白名单递归复制（忠实副本，不解析不改写，坏文件也原样保留现场）：
//! - 白名单：notes/ 整树（.md）+ media/ 整树（全部文件，含孤儿媒体）+ .kbmeta/siyuan-sync.json +
//!   .kbmeta/prefs.json + .kbmeta/templates/ 整树；排除 .kbmeta/history/（不枚举即排除）、.trash/、
//!   userData config.json、文件名含 .corrupt- 的隔离现场（枚举滤除）；
//! - 枚举序确定性：notes → media → .kbmeta（各类内相对路径字典序）；
//! - 产物 = <用户目录>/<库根目录名>-backup-<yyyyMMdd-HHmmss>[-序号]/，目录树按相对路径镜像；
//! - manifest 写入时机：复制循环完整跑完（未取消）才原子写 backup-manifest.json——取消或任务级
//!   致命失败不写（不完整产物无身份）；单文件失败计 failCount/issues 但不阻断 manifest；
//! - P1 自检：manifest 写入后重扫产物目录（文件数与字节和）与 manifest 计数/字节比对，差异披露。
//!
//! 还原 = 保守合并（只触碰 notes/ 与 media/，四重兜底）：manifest 门禁 → 逐篇 codec 解析（坏文件跳过）→
//! id 已存在走 safety 快照 + update（mtime 乐观锁 + Conflict 中文透传不强覆）；id 不存在走 create
//! 保留原 id 与 createdAt；媒体同名跳过、缺失才流式复制；先笔记后媒体；永不删除。
//!
//! 编排口径参照 BulkService.run_serial 而不复用代码（私有串行驱动）；单任务锁：备份与还原互斥
//! （占用中发起另一任务 → ValidationError「已有备份/还原任务进行中」）；取消 = 内部取消位
//! （cancel() 置位，运行结束清除——幂等）。
//!
//! 偏差登记：TS AbortSignal/promise 流 → Rust 同步 + AtomicBool 取消位 + 分块流式复制；
//! TS `history.create(noteId,'safety')` → Rust HistoryService::create_from_note（读当前全文写快照）。

use std::fs;
use std::io::{Read, Write};
use std::path::{Component, Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};

use serde::{Deserialize, Serialize};

use crate::error::{CoreError, Result};
use crate::frontmatter::FrontmatterCodec;
use crate::history::{HistoryService, HistorySource};
use crate::note_service::{NoteService, WriteOptions};
use crate::prefs::PrefsService;
use crate::safe_fs::{atomic_write_str, file_exists, to_posix};
use crate::types::Note;
use crate::vault::{is_uuid, VaultService};

// ---- 常量（shared/constants.ts 对齐）----

const CORRUPT_MARKER: &str = ".corrupt-";
const BACKUP_DIR_SUFFIX: &str = "-backup";
const BACKUP_MANIFEST_FILE: &str = "backup-manifest.json";
const SIYUAN_SYNC_RECORD_FILE: &str = "siyuan-sync.json";
const PREFS_FILE_NAME: &str = "prefs.json";
const TEMPLATES_DIR: &str = "templates";
const NOTE_FILE_EXT: &str = ".md";
const CANCELLED_MESSAGE: &str = "已取消";

// ---- IPC 面类型（shared/types.ts backup 族对齐；camelCase 序列化）----

/// 备份枚举项类别（manifest 分类计数）
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum BackupItemKind {
    Note,
    Media,
    Meta,
}

/// 还原条目类别（笔记/媒体分路）
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum RestoreItemKind {
    Note,
    Media,
}

/// 备份/还原问题清单单条（相对路径 + 简体中文原因）
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BackupIssue {
    pub path: String,
    pub message: String,
}

/// 备份清单（manifest；写入产物目录根 backup-manifest.json）
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BackupManifest {
    pub version: u32,
    pub created_at: String,
    pub app_version: String,
    pub vault_name: String,
    pub note_count: u64,
    pub media_count: u64,
    pub bytes: u64,
    pub duration_ms: u64,
    pub fail_count: u64,
    pub issues: Vec<BackupIssue>,
}

/// P1 自检结果（仅披露不修正）
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BackupSelfCheck {
    pub ok: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub diff: Option<String>,
}

/// 备份终态（backup_start 返回 + backup-progress 终态附带）
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BackupRunResult {
    pub target_dir: String,
    pub cancelled: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub manifest: Option<BackupManifest>,
    pub done_count: u64,
    pub total_count: u64,
    pub bytes_copied: u64,
    pub issues: Vec<BackupIssue>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub self_check: Option<BackupSelfCheck>,
}

/// 还原预览（restore_preview 返回；只读不触碰库）
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RestorePreview {
    pub valid: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub reason: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub backup_created_at: Option<String>,
    pub overwrite_count: u64,
    pub new_count: u64,
    pub media_total: u64,
    pub media_to_copy: u64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub bad_count: Option<u64>,
}

/// 还原终态（backup_restore 返回 + backup-progress 终态附带）
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RestoreResult {
    pub cancelled: bool,
    pub updated_count: u64,
    pub created_count: u64,
    pub media_copied: u64,
    pub media_skipped: u64,
    pub issues: Vec<BackupIssue>,
}

/// 备份执行上下文（onProgress 回调；取消走服务内部 current_cancel，cancel() 置位）
pub struct BackupRunContext {
    /// 逐条进度回调：done=已处理条数、total=总条数、bytes_copied=累计字节、title=当前条目相对路径
    pub on_progress: Arc<dyn Fn(u64, u64, u64, String) + Send + Sync>,
}

// ---- 内部串行驱动类型 ----

/// 串行驱动单条产出：ok=false 且 skipped=true = 跳过（不计失败）；bytes = 本条复制字节
#[derive(Debug, Clone)]
struct SerialStepOutcome {
    ok: bool,
    skipped: bool,
    message: Option<String>,
    bytes: Option<u64>,
}

impl SerialStepOutcome {
    fn ok() -> Self {
        Self { ok: true, skipped: false, message: None, bytes: None }
    }
    fn ok_bytes(bytes: u64) -> Self {
        Self { ok: true, skipped: false, message: None, bytes: Some(bytes) }
    }
    fn skip(message: &str) -> Self {
        Self { ok: false, skipped: true, message: Some(message.into()), bytes: None }
    }
    fn fail(message: &str) -> Self {
        Self { ok: false, skipped: false, message: Some(message.into()), bytes: None }
    }
}

/// 串行驱动步骤结果：Outcome=正常产出；Cancelled=取消落在条目中途（不计失败、不推进 done）
enum StepResult {
    Outcome(SerialStepOutcome),
    Cancelled,
}

/// 串行驱动终态汇总
#[derive(Debug, Default)]
struct SerialAgg {
    cancelled: bool,
    done_count: u64,
    fail_count: u64,
    skip_count: u64,
    bytes_copied: u64,
    issues: Vec<BackupIssue>,
}

/// 备份枚举项（rel = 库根相对 POSIX 路径；kind 供分类计数）
struct BackupItem {
    rel: String,
    kind: BackupItemKind,
}

/// 还原条目（rel = 备份内相对 POSIX 路径）
struct RestoreItem {
    rel: String,
    kind: RestoreItemKind,
}

/// 错误 → 简体中文原因（bulk issue_message 同口径：Io 包中文外壳，其余 CoreError 中文透传）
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

/// 当前时间 → 产物目录时间戳部（yyyyMMdd-HHmmss，本地时间；字典序即时间序）
fn ts_stamp() -> String {
    chrono::Local::now().format("%Y%m%d-%H%M%S").to_string()
}

/// 绝对路径 → 相对基准目录的 POSIX 路径（不在基准内返回 None）
fn to_rel(base: &Path, abs: &Path) -> Option<String> {
    abs.strip_prefix(base).ok().map(|p| to_posix(&p.to_string_lossy()))
}

/// 文件是否存在（不存在返回 false）
fn dir_exists(dir: &Path) -> bool {
    fs::metadata(dir).map(|m| m.is_dir()).unwrap_or(false)
}

// ---- BackupService ----

pub struct BackupService {
    vault: VaultService,
    notes: Arc<NoteService>,
    /// 还原安全快照依赖（None 时还原逐篇 fail「无法保证可回退，已跳过」——严格口径不静默降级）
    history: Option<HistoryService>,
    prefs: Option<Arc<PrefsService>>,
    app_version: String,
    /// 单任务锁（备份与还原互斥；Electron busy 同构）
    busy: AtomicBool,
    /// 当前运行取消位（cancel() 置位；start/restore 每次新建——运行结束置 None；幂等）
    current_cancel: Mutex<Option<Arc<AtomicBool>>>,
}

impl BackupService {
    pub fn new(
        vault: VaultService,
        notes: Arc<NoteService>,
        history: Option<HistoryService>,
        prefs: Option<Arc<PrefsService>>,
        app_version: &str,
    ) -> Self {
        Self {
            vault,
            notes,
            history,
            prefs,
            app_version: app_version.to_string(),
            busy: AtomicBool::new(false),
            current_cancel: Mutex::new(None),
        }
    }

    // ---- 公开 API ----

    /// 发起备份（dir 空校验先于锁；占用中抛 ValidationError 中文）
    pub fn start(&self, dir_raw: &str, ctx: &BackupRunContext) -> Result<BackupRunResult> {
        let dir = self.prepare_dir(dir_raw)?;
        if self
            .busy
            .compare_exchange(false, true, Ordering::SeqCst, Ordering::SeqCst)
            .is_err()
        {
            return Err(CoreError::Validation("已有备份/还原任务进行中".into()));
        }
        let cancel = Arc::new(AtomicBool::new(false));
        *self.current_cancel.lock().unwrap() = Some(cancel.clone());
        let result = self.start_inner(&dir, &cancel, ctx);
        *self.current_cancel.lock().unwrap() = None;
        self.busy.store(false, Ordering::SeqCst);
        result
    }

    /// 还原预览（manifest 门禁 + 统计；只读不触碰库；不占任务锁）
    pub fn restore_preview(&self, dir_raw: &str) -> Result<RestorePreview> {
        let target = dir_raw.trim();
        if target.is_empty() {
            return Err(CoreError::Validation("备份目录不能为空".into()));
        }
        let target = PathBuf::from(target);
        let manifest = self.read_manifest(&target);
        let backup_notes_dir = target.join("notes");
        if manifest.is_none() || !dir_exists(&backup_notes_dir) {
            return Ok(RestorePreview {
                valid: false,
                reason: Some("该目录不是有效的备份".into()),
                backup_created_at: None,
                overwrite_count: 0,
                new_count: 0,
                media_total: 0,
                media_to_copy: 0,
                bad_count: None,
            });
        }
        // 备份 notes/ 全部 .md：codec 解析取 id（坏文件/非 UUID id 计入不可恢复披露）
        let mut backup_note_abs = Vec::new();
        self.list_files_recursive(
            &backup_notes_dir,
            Some(&|name: &str| name.to_lowercase().ends_with(NOTE_FILE_EXT)),
            &mut backup_note_abs,
        );
        let mut backup_ids: std::collections::HashSet<String> = std::collections::HashSet::new();
        let mut bad_count: u64 = 0;
        for abs in &backup_note_abs {
            match fs::read_to_string(abs) {
                Ok(raw) => match FrontmatterCodec::parse_full(&raw) {
                    Ok(parsed) => {
                        if is_uuid(&parsed.meta.id) {
                            backup_ids.insert(parsed.meta.id);
                        } else {
                            bad_count += 1;
                        }
                    }
                    Err(_) => bad_count += 1,
                },
                Err(_) => bad_count += 1,
            }
        }
        // 当前库 id 集合（notes/ 目录枚举，UUID 形态文件名）
        let mut current_note_abs = Vec::new();
        self.list_files_recursive(
            &self.vault.notes_dir(),
            Some(&|name: &str| name.to_lowercase().ends_with(NOTE_FILE_EXT)),
            &mut current_note_abs,
        );
        let mut current_ids: std::collections::HashSet<String> = std::collections::HashSet::new();
        for abs in &current_note_abs {
            if let Some(stem) = abs.file_stem().and_then(|s| s.to_str()) {
                if is_uuid(stem) {
                    current_ids.insert(stem.to_string());
                }
            }
        }
        let mut overwrite_count = 0u64;
        let mut new_count = 0u64;
        for id in &backup_ids {
            if current_ids.contains(id) {
                overwrite_count += 1;
            } else {
                new_count += 1;
            }
        }
        // media 枚举 → 总数 / 当前库缺失待复制数（按库根相对路径比对存在性）
        let mut backup_media_abs = Vec::new();
        self.list_files_recursive(&target.join("media"), None, &mut backup_media_abs);
        let mut media_to_copy = 0u64;
        for abs in &backup_media_abs {
            if let Some(rel) = to_rel(&target, abs) {
                if !file_exists(&self.vault.root_dir().join(&rel)) {
                    media_to_copy += 1;
                }
            }
        }
        let mut preview = RestorePreview {
            valid: true,
            reason: None,
            backup_created_at: manifest.and_then(|m| m.get("createdAt").and_then(|v| v.as_str()).map(str::to_string)),
            overwrite_count,
            new_count,
            media_total: backup_media_abs.len() as u64,
            media_to_copy,
            bad_count: None,
        };
        if bad_count > 0 {
            preview.bad_count = Some(bad_count);
        }
        Ok(preview)
    }

    /// 发起还原（dir 空校验先于锁；占用中抛 ValidationError 中文；manifest 门禁不过抛中文校验错误）
    pub fn restore(&self, dir_raw: &str, ctx: &BackupRunContext) -> Result<RestoreResult> {
        let dir = self.prepare_dir(dir_raw)?;
        if self
            .busy
            .compare_exchange(false, true, Ordering::SeqCst, Ordering::SeqCst)
            .is_err()
        {
            return Err(CoreError::Validation("已有备份/还原任务进行中".into()));
        }
        let cancel = Arc::new(AtomicBool::new(false));
        *self.current_cancel.lock().unwrap() = Some(cancel.clone());
        let result = self.restore_inner(&dir, &cancel, ctx);
        *self.current_cancel.lock().unwrap() = None;
        self.busy.store(false, Ordering::SeqCst);
        result
    }

    /// 取消进行中的任务（备份/还原共用；无运行时为空操作——幂等）
    pub fn cancel(&self) {
        if let Some(c) = self.current_cancel.lock().unwrap().as_ref() {
            c.store(true, Ordering::SeqCst);
        }
    }

    /// 单任务锁只读查询面（BackupScheduler 门1 避让判定）
    pub fn is_busy(&self) -> bool {
        self.busy.load(Ordering::SeqCst)
    }

    // ---- 运行骨架 ----

    fn prepare_dir(&self, dir_raw: &str) -> Result<PathBuf> {
        let dir = dir_raw.trim();
        if dir.is_empty() {
            return Err(CoreError::Validation("备份目录不能为空".into()));
        }
        Ok(PathBuf::from(dir))
    }

    // ---- 备份主链路 ----

    fn start_inner(&self, dir: &Path, cancel: &AtomicBool, ctx: &BackupRunContext) -> Result<BackupRunResult> {
        if !dir_exists(dir) {
            return Err(CoreError::Validation("备份目录不存在，请重新选择".into()));
        }
        let started = std::time::Instant::now();
        // 白名单枚举（任务级：枚举崩溃向上抛——不写 manifest，无身份产物）
        let items = self.enumerate_backup_items();
        // 产物目录：<dir>/<库根目录名>-backup-<yyyyMMdd-HHmmss>[-序号]
        let vault_name = self
            .vault
            .root_dir()
            .file_name()
            .map(|n| n.to_string_lossy().to_string())
            .unwrap_or_default();
        let base_name = format!("{vault_name}{BACKUP_DIR_SUFFIX}-{}", ts_stamp());
        let mut target_dir = dir.join(&base_name);
        let mut n = 2u32;
        while dir_exists(&target_dir) {
            target_dir = dir.join(format!("{base_name}-{n}"));
            n += 1;
        }
        fs::create_dir_all(&target_dir)?; // 不可写 → 任务级失败向上抛（不写 manifest）

        // 分类计数（manifest 与自检用；成功复制才计）
        let mut note_copied = 0u64;
        let mut media_copied = 0u64;
        let mut meta_copied = 0u64;

        let agg = run_serial(
            &items,
            &|item: &BackupItem| item.rel.clone(),
            &*ctx.on_progress,
            cancel,
            &mut |item: &BackupItem| -> StepResult {
                let src = self.vault.root_dir().join(&item.rel);
                let dest = target_dir.join(&item.rel);
                match self.stream_copy(&src, &dest, cancel) {
                    Ok(bytes) => {
                        match item.kind {
                            BackupItemKind::Note => note_copied += 1,
                            BackupItemKind::Media => media_copied += 1,
                            BackupItemKind::Meta => meta_copied += 1,
                        }
                        StepResult::Outcome(SerialStepOutcome::ok_bytes(bytes))
                    }
                    Err(_) if cancel.load(Ordering::SeqCst) => StepResult::Cancelled,
                    Err(e) => StepResult::Outcome(SerialStepOutcome::fail(&issue_message(&e, "复制文件"))),
                }
            },
        );

        // manifest 写入时机：循环完整跑完（未取消）才写；取消 → 不写（不完整产物无身份）
        let mut manifest: Option<BackupManifest> = None;
        let mut self_check: Option<BackupSelfCheck> = None;
        if !agg.cancelled {
            let m = BackupManifest {
                version: 1,
                created_at: chrono::Utc::now().to_rfc3339_opts(chrono::SecondsFormat::Millis, true),
                app_version: self.app_version.clone(),
                vault_name: vault_name.clone(),
                note_count: note_copied,
                media_count: media_copied,
                bytes: agg.bytes_copied,
                duration_ms: started.elapsed().as_millis() as u64,
                fail_count: agg.fail_count,
                issues: agg.issues.clone(),
            };
            let json = serde_json::to_string_pretty(&m)?;
            atomic_write_str(&target_dir.join(BACKUP_MANIFEST_FILE), &json)?;
            manifest = Some(m);
            // lastBackupAt 记录：仅备份成功终态——best-effort（吞错：备份成功不因 prefs 写失败而失败）
            if let Some(prefs) = &self.prefs {
                let _ = prefs.set_last_backup_at(&chrono::Utc::now().to_rfc3339_opts(chrono::SecondsFormat::Millis, true));
            }
            // P1 自检：重扫产物目录与 manifest 计数/字节比对（仅披露不修正）
            self_check = Some(self_check_scan(&target_dir, agg.bytes_copied, note_copied + media_copied + meta_copied));
        }

        let mut result = BackupRunResult {
            target_dir: target_dir.to_string_lossy().to_string(),
            cancelled: agg.cancelled,
            manifest: manifest.clone(),
            done_count: agg.done_count,
            total_count: items.len() as u64,
            bytes_copied: agg.bytes_copied,
            issues: agg.issues,
            self_check: None,
        };
        result.self_check = self_check;
        Ok(result)
    }

    /// 白名单枚举：notes/ 整树（.md）→ media/ 整树（全部文件）→ .kbmeta 资产
    /// （siyuan-sync.json → prefs.json → templates/ 整树）。各类内相对路径字典序。
    fn enumerate_backup_items(&self) -> Vec<BackupItem> {
        let mut out: Vec<BackupItem> = Vec::new();
        let not_corrupt = |name: &str| !name.contains(CORRUPT_MARKER);
        let is_md = |name: &str| name.to_lowercase().ends_with(NOTE_FILE_EXT);
        let root = self.vault.root_dir();
        // notes/ 整树（.md，大小写不敏感）
        let mut note_files = Vec::new();
        self.list_files_recursive(
            &self.vault.notes_dir(),
            Some(&|name: &str| is_md(name) && not_corrupt(name)),
            &mut note_files,
        );
        for abs in note_files {
            if let Some(rel) = to_rel(&root, &abs) {
                out.push(BackupItem { rel, kind: BackupItemKind::Note });
            }
        }
        // media/ 整树（全部文件，含孤儿媒体——忠实副本）
        let mut media_files = Vec::new();
        self.list_files_recursive(&self.vault.media_dir(), Some(&|name: &str| not_corrupt(name)), &mut media_files);
        for abs in media_files {
            if let Some(rel) = to_rel(&root, &abs) {
                out.push(BackupItem { rel, kind: BackupItemKind::Media });
            }
        }
        // .kbmeta 白名单资产（顺序：siyuan-sync.json → prefs.json → templates/ 整树）
        let meta_dir = self.vault.meta_dir();
        let sync_file = meta_dir.join(SIYUAN_SYNC_RECORD_FILE);
        if file_exists(&sync_file) {
            if let Some(rel) = to_rel(&root, &sync_file) {
                out.push(BackupItem { rel, kind: BackupItemKind::Meta });
            }
        }
        let prefs_file = meta_dir.join(PREFS_FILE_NAME);
        if file_exists(&prefs_file) {
            if let Some(rel) = to_rel(&root, &prefs_file) {
                out.push(BackupItem { rel, kind: BackupItemKind::Meta });
            }
        }
        let mut template_files = Vec::new();
        self.list_files_recursive(&meta_dir.join(TEMPLATES_DIR), Some(&|name: &str| not_corrupt(name)), &mut template_files);
        for abs in template_files {
            if let Some(rel) = to_rel(&root, &abs) {
                out.push(BackupItem { rel, kind: BackupItemKind::Meta });
            }
        }
        out
    }

    // ---- 还原全链路 ----

    fn restore_inner(&self, dir: &Path, cancel: &AtomicBool, ctx: &BackupRunContext) -> Result<RestoreResult> {
        // manifest 门禁（与 restore_preview 同口径；restore 时再验一次）
        let manifest = self.read_manifest(dir);
        let backup_notes_dir = dir.join("notes");
        if manifest.is_none() || !dir_exists(&backup_notes_dir) {
            return Err(CoreError::Validation("该目录不是有效的备份".into()));
        }
        let mut result = RestoreResult {
            cancelled: false,
            updated_count: 0,
            created_count: 0,
            media_copied: 0,
            media_skipped: 0,
            issues: Vec::new(),
        };
        // 先笔记后媒体：单一串行列表保证全局 done/total 与顺序语义
        let mut backup_note_abs = Vec::new();
        self.list_files_recursive(
            &backup_notes_dir,
            Some(&|name: &str| name.to_lowercase().ends_with(NOTE_FILE_EXT)),
            &mut backup_note_abs,
        );
        let mut backup_media_abs = Vec::new();
        self.list_files_recursive(&dir.join("media"), None, &mut backup_media_abs);
        let mut items: Vec<RestoreItem> = Vec::new();
        for abs in &backup_note_abs {
            if let Some(rel) = to_rel(dir, abs) {
                items.push(RestoreItem { rel, kind: RestoreItemKind::Note });
            }
        }
        for abs in &backup_media_abs {
            if let Some(rel) = to_rel(dir, abs) {
                items.push(RestoreItem { rel, kind: RestoreItemKind::Media });
            }
        }
        let agg = run_serial(
            &items,
            &|item: &RestoreItem| item.rel.clone(),
            &*ctx.on_progress,
            cancel,
            &mut |item: &RestoreItem| -> StepResult {
                match item.kind {
                    RestoreItemKind::Note => self.restore_one_note(dir, &item.rel, &mut result, cancel),
                    RestoreItemKind::Media => self.restore_one_media(dir, &item.rel, &mut result, cancel),
                }
            },
        );
        result.cancelled = agg.cancelled;
        Ok(result)
    }

    /// 还原单篇笔记：codec 解析（坏文件跳过）→ id 已存在走 safety 快照 + update；
    /// id 不存在走 create 保留原 id 与 createdAt。失败逐条计 result.issues 不中断。
    fn restore_one_note(&self, dir: &Path, rel: &str, result: &mut RestoreResult, _cancel: &AtomicBool) -> StepResult {
        let skip = |r: &mut RestoreResult, msg: &str| {
            r.issues.push(BackupIssue { path: rel.to_string(), message: msg.to_string() });
            StepResult::Outcome(SerialStepOutcome::skip(msg))
        };
        let fail = |r: &mut RestoreResult, msg: &str| {
            r.issues.push(BackupIssue { path: rel.to_string(), message: msg.to_string() });
            StepResult::Outcome(SerialStepOutcome::fail(msg))
        };
        let raw = match fs::read_to_string(dir.join(rel)) {
            Ok(r) => r,
            Err(_) => return skip(result, "文件损坏，已跳过"),
        };
        let parsed = match FrontmatterCodec::parse_full(&raw) {
            Ok(p) => p,
            Err(_) => return skip(result, "文件损坏，已跳过"),
        };
        let meta = parsed.meta;
        let body = parsed.body;
        if !is_uuid(&meta.id) {
            return skip(result, "文件损坏，已跳过");
        }
        let id = meta.id.clone();
        let exists = file_exists(&self.vault.notes_dir().join(format!("{id}{NOTE_FILE_EXT}")));
        if exists {
            // 覆盖路径：安全快照是还原前置条件（history 未注入 → 该篇 fail，不静默降级）
            let history = match &self.history {
                Some(h) => h,
                None => return fail(result, "无法保证可回退，已跳过"),
            };
            if let Err(e) = history.create_from_note(&id, HistorySource::Safety, &self.notes) {
                let msg = format!("安全快照失败：{}", issue_message(&e, "快照"));
                return fail(result, &msg);
            }
            let with_mtime = match self.notes.read_with_mtime(&id) {
                Ok(w) => w,
                Err(e) => {
                    let msg = issue_message(&e, "写入笔记");
                    return fail(result, &msg);
                }
            };
            let patch = Note {
                meta,
                body,
                relative_path: format!("notes/{id}{NOTE_FILE_EXT}"),
                absolute_path: None,
                encrypted: None,
            };
            match self.notes.update(&id, &patch, with_mtime.mtime) {
                Ok(_) => {
                    result.updated_count += 1;
                    StepResult::Outcome(SerialStepOutcome::ok())
                }
                Err(e) => {
                    let msg = issue_message(&e, "写入笔记");
                    fail(result, &msg)
                }
            }
        } else {
            // 新增路径：create 保留原 id 与 createdAt（type 防御由 NoteType 枚举保证——非法类型
            // 在 codec 解析期即报「文件损坏」，枚举无非法态，无需显式回落）
            let note = Note {
                meta,
                body,
                relative_path: String::new(),
                absolute_path: None,
                encrypted: None,
            };
            match self.notes.create(&note, &WriteOptions::default()) {
                Ok(_) => {
                    result.created_count += 1;
                    StepResult::Outcome(SerialStepOutcome::ok())
                }
                Err(e) => {
                    let msg = issue_message(&e, "写入笔记");
                    fail(result, &msg)
                }
            }
        }
    }

    /// 还原单个媒体（同名跳过不覆盖现有字节；缺失才流式复制——可取消）
    fn restore_one_media(&self, dir: &Path, rel: &str, result: &mut RestoreResult, cancel: &AtomicBool) -> StepResult {
        let target_abs = self.vault.root_dir().join(rel);
        if file_exists(&target_abs) {
            result.media_skipped += 1;
            return StepResult::Outcome(SerialStepOutcome { ok: true, skipped: true, message: None, bytes: None });
        }
        match self.stream_copy(&dir.join(rel), &target_abs, cancel) {
            Ok(bytes) => {
                result.media_copied += 1;
                StepResult::Outcome(SerialStepOutcome::ok_bytes(bytes))
            }
            Err(_) if cancel.load(Ordering::SeqCst) => StepResult::Cancelled,
            Err(e) => {
                let msg = issue_message(&e, "复制媒体");
                result.issues.push(BackupIssue { path: rel.to_string(), message: msg.clone() });
                StepResult::Outcome(SerialStepOutcome::fail(&msg))
            }
        }
    }

    // ---- 私有助手 ----

    /// 可取消的流式复制：分块读写，取消中断时删除半截产物并抛「已取消」；返回复制字节数。
    fn stream_copy(&self, src: &Path, dest: &Path, cancel: &AtomicBool) -> Result<u64> {
        if cancel.load(Ordering::SeqCst) {
            return Err(CoreError::Io(CANCELLED_MESSAGE.into()));
        }
        if let Some(parent) = dest.parent() {
            fs::create_dir_all(parent)?;
        }
        let mut reader = fs::File::open(src)?;
        let mut writer = fs::File::create(dest)?;
        let mut buf = vec![0u8; 64 * 1024];
        let mut total = 0u64;
        let outcome = loop {
            if cancel.load(Ordering::SeqCst) {
                break Err(CoreError::Io(CANCELLED_MESSAGE.into()));
            }
            let n = match reader.read(&mut buf) {
                Ok(n) => n,
                Err(e) => break Err(CoreError::Io(e.to_string())),
            };
            if n == 0 {
                break Ok(total);
            }
            if let Err(e) = writer.write_all(&buf[..n]) {
                break Err(CoreError::Io(e.to_string()));
            }
            total += n as u64;
        };
        // 取消/失败：删除半截产物（备份取消删半截；还原媒体同口径）
        if outcome.is_err() {
            let _ = fs::remove_file(dest);
        } else if let Err(e) = writer.flush() {
            let _ = fs::remove_file(dest);
            return Err(CoreError::Io(e.to_string()));
        }
        outcome
    }

    /// 读取备份清单（不存在/不可解析/必备字段不齐 version/createdAt/noteCount → None——门禁拒绝依据）
    fn read_manifest(&self, dir: &Path) -> Option<serde_json::Value> {
        let raw = fs::read_to_string(dir.join(BACKUP_MANIFEST_FILE)).ok()?;
        let data: serde_json::Value = serde_json::from_str(&raw).ok()?;
        if data.get("version").and_then(|v| v.as_u64()).is_none() {
            return None;
        }
        match data.get("createdAt").and_then(|v| v.as_str()) {
            Some(s) if !s.is_empty() => {}
            _ => return None,
        }
        if data.get("noteCount").and_then(|v| v.as_u64()).is_none() {
            return None;
        }
        Some(data)
    }

    /// 递归枚举目录下文件（绝对路径；每层按名称字典序保证确定性；filter 滤除；目录缺失/不可读 → 空）
    fn list_files_recursive(&self, dir: &Path, filter: Option<&dyn Fn(&str) -> bool>, out: &mut Vec<PathBuf>) {
        let entries = match fs::read_dir(dir) {
            Ok(e) => e,
            Err(_) => return, // 目录缺失/不可读：空（忠实副本对缺失目录不报错）
        };
        let mut paths: Vec<PathBuf> = entries.flatten().map(|e| e.path()).collect();
        // 字典序确定性（按文件名）
        paths.sort_by_key(|p| p.file_name().map(|n| n.to_string_lossy().to_string()).unwrap_or_default());
        for path in paths {
            let name = match path.file_name().and_then(|n| n.to_str()) {
                Some(n) => n.to_string(),
                None => continue,
            };
            if let Some(f) = filter {
                if !f(&name) {
                    continue;
                }
            }
            let meta = match fs::symlink_metadata(&path) {
                Ok(m) => m,
                Err(_) => continue,
            };
            if meta.is_dir() {
                self.list_files_recursive(&path, filter, out);
            } else if meta.is_file() {
                out.push(path);
            }
        }
    }
}

// ---- 自由函数 ----

/// P1 自检：重扫产物目录（清单文件自身除外）与实际复制文件数、manifest 字节比对（仅披露不修正）
fn self_check_scan(target_dir: &Path, manifest_bytes: u64, copied_file_count: u64) -> BackupSelfCheck {
    let mut files = 0u64;
    let mut bytes = 0u64;
    fn walk(dir: &Path, files: &mut u64, bytes: &mut u64) {
        let entries = match fs::read_dir(dir) {
            Ok(e) => e,
            Err(_) => return,
        };
        for entry in entries.flatten() {
            let path = entry.path();
            let name = entry.file_name().to_string_lossy().to_string();
            let meta = match fs::metadata(&path) {
                Ok(m) => m,
                Err(_) => continue,
            };
            if meta.is_dir() {
                walk(&path, files, bytes);
            } else if meta.is_file() {
                if name == BACKUP_MANIFEST_FILE {
                    continue; // 清单自身不参与比对
                }
                *files += 1;
                *bytes += meta.len();
            }
        }
    }
    walk(target_dir, &mut files, &mut bytes);
    let mut diffs: Vec<String> = Vec::new();
    if files != copied_file_count {
        diffs.push(format!("文件数：产物 {files} / 预期 {copied_file_count}"));
    }
    if bytes != manifest_bytes {
        diffs.push(format!("字节数：产物 {bytes} / manifest {manifest_bytes}"));
    }
    if diffs.is_empty() {
        BackupSelfCheck { ok: true, diff: None }
    } else {
        BackupSelfCheck { ok: false, diff: Some(diffs.join("；")) }
    }
}

/// 私有串行驱动（备份/还原共用，参照 run_serial 口径不复用代码）：逐条检查取消（取消即停、
/// 已完成保留）→ 单条失败计 issues 不中断（取消中途 Cancelled 不计失败不推进 done）→
/// on_progress(done, total, bytes_copied, title) 回调 → 终态汇总。
fn run_serial<T>(
    items: &[T],
    title_of: &dyn Fn(&T) -> String,
    on_progress: &dyn Fn(u64, u64, u64, String),
    cancel: &AtomicBool,
    mut step: impl FnMut(&T) -> StepResult,
) -> SerialAgg {
    let mut agg = SerialAgg::default();
    let total = items.len() as u64;
    for item in items {
        if cancel.load(Ordering::SeqCst) {
            agg.cancelled = true;
            break;
        }
        let title = title_of(item);
        match step(item) {
            StepResult::Cancelled => {
                agg.cancelled = true;
                break;
            }
            StepResult::Outcome(outcome) => {
                agg.done_count += 1;
                if !outcome.ok {
                    if outcome.skipped {
                        agg.skip_count += 1;
                    } else {
                        agg.fail_count += 1;
                        agg
                            .issues
                            .push(BackupIssue { path: title.clone(), message: outcome.message.unwrap_or_else(|| "操作失败".into()) });
                    }
                }
                if let Some(b) = outcome.bytes {
                    agg.bytes_copied += b;
                }
                on_progress(agg.done_count, total, agg.bytes_copied, title);
            }
        }
    }
    agg
}

/// 备份目录库外校验（validateBackupPatch 与 BackupScheduler 执行闸共用同一判定）：
/// 绝对路径硬约束；库外 ⟺ relative(kbRoot, dir) 以 .. 开头（向上穿越）或为绝对路径（跨盘符）；
/// dir === kbRoot 或库内相对路径 = 库内失格。
pub fn is_backup_dir_valid(kb_root: &str, dir: &str) -> bool {
    let dir_path = Path::new(dir);
    if !dir_path.is_absolute() {
        return false;
    }
    let rel = relative_path(Path::new(kb_root), dir_path);
    if rel.is_empty() {
        return false; // dir === kbRoot：库内
    }
    if rel.starts_with("..") {
        return true; // 向上穿越：库外
    }
    Path::new(&rel).is_absolute() // 跨盘符 = 库外；纯相对路径 = 库内
}

/// 相对路径计算（from → to 的相对形态；无公共前缀段以 .. 上溯）。Windows 跨盘符自然产出 .. 前缀。
fn relative_path(from: &Path, to: &Path) -> String {
    let from_components: Vec<Component> = from.components().collect();
    let to_components: Vec<Component> = to.components().collect();
    let mut i = 0;
    while i < from_components.len() && i < to_components.len() && from_components[i] == to_components[i] {
        i += 1;
    }
    let mut parts: Vec<String> = Vec::new();
    for _ in i..from_components.len() {
        parts.push("..".to_string());
    }
    for c in &to_components[i..] {
        parts.push(c.as_os_str().to_string_lossy().to_string());
    }
    parts.join("/")
}