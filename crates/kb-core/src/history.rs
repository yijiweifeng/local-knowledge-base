//! HistoryService：本地版本历史快照（.kbmeta/history/<noteId>/<ts>__<source>.md，
//! 与 Electron 版 src/core/history-service.ts 对齐）。单篇上限 HISTORY_KEEP_MAX=20。
//!
//! 文件名契约（ENTRY_RE 词法）：`<yyyyMMdd-HHmmss-SSS>[-N]__<auto|manual|bulk|safety>.md`
//! ——ts 字典序即时间序；同毫秒冲突追加 -2/-3 序号（序号在 ts 与 `__` 之间）。
//! 快照内容恒为完整序列化副本（front-matter + body）；source 编码于文件名（零 sidecar）。
//!
//! 还原序列（restore）：① 快照读取与解析（缺失/损坏 NotFoundError 中文）→ ② safety 安全快照
//! （恒写当前态，还原覆盖前留档）→ ③ NoteService.read_with_mtime → notes.update（mtime 乐观锁；
//! TS 版 history:'skip' 旁路在 Rust 无对应——NoteService 无自动快照钩子，自动快照编排在
//! 应用层，见 src-tauri）。
//!
//! 偏差登记：TS 进程内 promise 链串行化——Rust 单命令同步执行天然串行；list 的 codec 解析
//! 预检（损坏条目跳过）保留同口径；stats（P1 存储体检）非 IPC 频道，暂不移植。

use std::path::{Path, PathBuf};

use serde::Serialize;

use crate::error::{CoreError, Result};
use crate::frontmatter::FrontmatterCodec;
use crate::note_service::NoteService;
use crate::safe_fs::atomic_write_str;
use crate::types::{FrontMatter, Note};
use crate::vault::{is_uuid, VaultService};

const HISTORY_KEEP_MAX: usize = 20;

/// 快照来源。
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum HistorySource {
    Auto,
    Manual,
    Bulk,
    Safety,
}

impl HistorySource {
    fn as_str(&self) -> &'static str {
        match self {
            HistorySource::Auto => "auto",
            HistorySource::Manual => "manual",
            HistorySource::Bulk => "bulk",
            HistorySource::Safety => "safety",
        }
    }
}

/// 单条版本快照条目。
#[derive(Debug, Clone, Serialize)]
pub struct HistoryEntry {
    pub file: String,
    /// ts（ISO 8601 UTC——文件名本地时间 ts 部转换，条目对外契约）。
    pub ts: String,
    pub source: String,
    pub bytes: u64,
}

/// assertValidId（与 prefs 同文案——history 频道入口校验）。
fn assert_valid_note_id(note_id: &str) -> Result<()> {
    if !is_uuid(note_id) {
        return Err(CoreError::Validation(format!("笔记 id 非法（须为 UUID 形态）：{note_id}")));
    }
    Ok(())
}

/// ENTRY_RE 词法解析：`<yyyyMMdd-HHmmss-SSS>[-N]__<source>.md` → (ts 部, source)。
/// 不匹配（含路径分隔符/`..` 形态——模式天然排除）返回 None（列表跳过 / 校验拒绝）。
fn parse_entry_name(file: &str) -> Option<(&str, &str)> {
    let stem = file.strip_suffix(".md")?;
    let (ts_part, source) = stem.split_once("__")?;
    if !matches!(source, "auto" | "manual" | "bulk" | "safety") {
        return None;
    }
    let parts: Vec<&str> = ts_part.split('-').collect();
    if parts.len() != 3 && parts.len() != 4 {
        return None;
    }
    if parts[0].len() != 8 || !parts[0].bytes().all(|b| b.is_ascii_digit()) {
        return None;
    }
    if parts[1].len() != 6 || !parts[1].bytes().all(|b| b.is_ascii_digit()) {
        return None;
    }
    if parts[2].len() != 3 || !parts[2].bytes().all(|b| b.is_ascii_digit()) {
        return None;
    }
    if parts.len() == 4 && (!parts[3].bytes().all(|b| b.is_ascii_digit()) || parts[3].is_empty()) {
        return None;
    }
    Some((ts_part, source))
}

/// 快照文件名校验（防目录穿越）：仅接受 ENTRY_RE 严格形态；非法抛「快照文件名非法：{file}」。
fn assert_safe_snapshot_file(file: &str) -> Result<()> {
    if parse_entry_name(file).is_none() {
        return Err(CoreError::Validation(format!("快照文件名非法：{file}")));
    }
    Ok(())
}

/// 文件名 ts 部（本地时间）→ ISO 8601（条目对外契约）。
/// 固定偏移：年(0..4) 月(4..6) 日(6..8) 时(9..11) 分(11..13) 秒(13..15) 毫秒(16..19)
/// ——序号后缀在 19 位之后，不影响毫秒取值。非法日期回落原串（防御口径）。
fn ts_to_iso(stamp: &str) -> String {
    use chrono::TimeZone;
    let num = |a: usize, len: usize| -> u32 {
        stamp.get(a..a + len).and_then(|s| s.parse().ok()).unwrap_or(0)
    };
    let local = chrono::Local
        .with_ymd_and_hms(num(0, 4) as i32, num(4, 2), num(6, 2), num(9, 2), num(11, 2), num(13, 2))
        .single();
    match local {
        Some(dt) => (dt + chrono::Duration::milliseconds(num(16, 3) as i64))
            .with_timezone(&chrono::Utc)
            .to_rfc3339_opts(chrono::SecondsFormat::Millis, true),
        None => stamp.to_string(),
    }
}

pub struct HistoryService {
    vault: VaultService,
}

impl HistoryService {
    pub fn new(vault: VaultService) -> Self {
        Self { vault }
    }

    fn history_dir(&self) -> PathBuf {
        self.vault.meta_dir().join("history")
    }

    fn note_dir(&self, note_id: &str) -> PathBuf {
        self.history_dir().join(note_id)
    }

    /// 列出快照（倒序：新 → 旧，文件名字典序即时间序）。
    /// 目录缺失 → 空列表；非快照文件/坏条目/损坏文件跳过（codec 解析预检同 TS 口径）。
    pub fn list(&self, note_id: &str) -> Result<Vec<HistoryEntry>> {
        assert_valid_note_id(note_id)?;
        let dir = self.note_dir(note_id);
        if !dir.exists() {
            return Ok(Vec::new());
        }
        let mut entries = Vec::new();
        for path in std::fs::read_dir(&dir)?.flatten().map(|e| e.path()) {
            let file_name = match path.file_name().and_then(|n| n.to_str()) {
                Some(n) => n.to_string(),
                None => continue,
            };
            let parsed = match parse_entry_name(&file_name) {
                Some(p) => p,
                None => continue, // 非快照文件（临时残留等）：跳过
            };
            let meta = match std::fs::metadata(&path) {
                Ok(m) if m.is_file() => m,
                _ => continue, // 坏条目：跳过
            };
            // 损坏降级：codec 解析失败的文件跳过该条目（read 侧抛 NotFoundError）
            let raw = match std::fs::read_to_string(&path) {
                Ok(r) => r,
                Err(_) => continue,
            };
            if FrontmatterCodec::parse_full(&raw).is_err() {
                continue;
            }
            let ts = ts_to_iso(parsed.0);
            let source = parsed.1.to_string();
            entries.push(HistoryEntry {
                file: file_name,
                ts,
                source,
                bytes: meta.len(),
            });
        }
        // 倒序（新 → 旧）：文件名字典序反转
        entries.sort_by(|a, b| b.file.cmp(&a.file));
        Ok(entries)
    }

    /// 写入快照（恒写不去重；atomicWrite 前调用由上层编排）。返回新条目。
    /// 同毫秒冲突追加 -2/-3 序号（序号位于 ts 与 `__` 之间——ENTRY_RE 契约）。
    pub fn create_snapshot(&self, note_id: &str, content: &str, source: HistorySource) -> Result<HistoryEntry> {
        assert_valid_note_id(note_id)?;
        let dir = self.note_dir(note_id);
        std::fs::create_dir_all(&dir)?;
        let ts = chrono::Local::now().format("%Y%m%d-%H%M%S-%3f").to_string();
        let mut file_name = format!("{ts}__{}.md", source.as_str());
        let mut path = dir.join(&file_name);
        let mut seq = 2;
        while path.exists() {
            file_name = format!("{ts}-{seq}__{}.md", source.as_str());
            path = dir.join(&file_name);
            seq += 1;
        }
        atomic_write_str(&path, content)?;
        self.evict_old(&dir)?;
        let bytes = std::fs::metadata(&path).map(|m| m.len()).unwrap_or(0);
        Ok(HistoryEntry {
            file: file_name,
            ts: ts_to_iso(&ts),
            source: source.as_str().to_string(),
            bytes,
        })
    }

    /// 手动/批量入口：读取笔记当前全文序列化 → 写快照。笔记不存在 NotFound 中文透传。
    pub fn create_from_note(&self, note_id: &str, source: HistorySource, notes: &NoteService) -> Result<HistoryEntry> {
        assert_valid_note_id(note_id)?;
        let note = notes.read(note_id)?;
        let content = FrontmatterCodec::serialize(&note.meta, &note.body);
        self.create_snapshot(note_id, &content, source)
    }

    /// 读取快照正文（codec 解析后返回 body）。缺失 → NotFound「快照不存在或无法读取」；
    /// 损坏 → NotFound「快照已损坏，无法解析」；file 非法 → Validation。
    pub fn read(&self, note_id: &str, file: &str) -> Result<String> {
        assert_valid_note_id(note_id)?;
        assert_safe_snapshot_file(file)?;
        let (_meta, body) = self.read_parsed(note_id, file)?;
        Ok(body)
    }

    /// read 的解析实体：快照文件读取与 codec 解析（restore 内部复用）。
    fn read_parsed(&self, note_id: &str, file: &str) -> Result<(FrontMatter, String)> {
        let path = self.note_dir(note_id).join(file);
        let raw = std::fs::read_to_string(&path)
            .map_err(|_| CoreError::NotFound(format!("快照不存在或无法读取：{file}")))?;
        let parsed = FrontmatterCodec::parse_full(&raw)
            .map_err(|_| CoreError::NotFound(format!("快照已损坏，无法解析：{file}")))?;
        Ok((parsed.meta, parsed.body))
    }

    /// 还原到指定版本：① 快照解析 → ② safety 安全快照（恒写当前态）→
    /// ③ read_with_mtime → notes.update（mtime 乐观锁；可变 meta 与 body 经正常更新链覆盖）。
    pub fn restore(&self, note_id: &str, file: &str, notes: &NoteService) -> Result<Note> {
        assert_valid_note_id(note_id)?;
        assert_safe_snapshot_file(file)?;
        let (snapshot_meta, snapshot_body) = self.read_parsed(note_id, file)?;
        // 安全快照：恒写当前态（还原覆盖前留档）
        let current = notes.read(note_id)?;
        let content = FrontmatterCodec::serialize(&current.meta, &current.body);
        self.create_snapshot(note_id, &content, HistorySource::Safety)?;
        let mtime = notes.read_with_mtime(note_id)?.mtime;
        let patch = Note {
            meta: snapshot_meta,
            body: snapshot_body,
            relative_path: current.relative_path.clone(),
            absolute_path: current.absolute_path.clone(),
            encrypted: None,
        };
        notes.update(note_id, &patch, mtime)
    }

    /// cap 淘汰：写后列目录，> HISTORY_KEEP_MAX 按文件名序（字典序即时间序）删最旧；
    /// 删除失败静默不阻断。
    fn evict_old(&self, dir: &Path) -> Result<()> {
        let mut entries: Vec<(String, PathBuf)> = std::fs::read_dir(dir)?
            .flatten()
            .map(|e| e.path())
            .filter_map(|p| {
                let name = p.file_name().and_then(|n| n.to_str()).map(|s| s.to_string())?;
                if parse_entry_name(&name).is_some() {
                    Some((name, p))
                } else {
                    None
                }
            })
            .collect();
        if entries.len() <= HISTORY_KEEP_MAX {
            return Ok(());
        }
        entries.sort_by(|a, b| a.0.cmp(&b.0));
        for (_, old) in entries.iter().take(entries.len() - HISTORY_KEEP_MAX) {
            let _ = std::fs::remove_file(old);
        }
        Ok(())
    }
}