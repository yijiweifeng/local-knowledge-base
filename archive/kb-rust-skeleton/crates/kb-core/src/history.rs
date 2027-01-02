//! HistoryService：本地版本历史快照（.kbmeta/history/<noteId>/<ts>__<source>.md，
//! 与 Electron 版 src/core/history-service.ts 对齐）。单篇上限 HISTORY_KEEP_MAX=20。

use std::path::PathBuf;

use serde::Serialize;

use crate::error::Result;
use crate::safe_fs::atomic_write_str;
use crate::vault::VaultService;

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
    pub ts: String,
    pub source: String,
    pub bytes: u64,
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

    /// 创建快照（atomicWrite 前调用）。同毫秒冲突追加 -2/-3 序号。
    pub fn create_snapshot(&self, note_id: &str, content: &str, source: HistorySource) -> Result<()> {
        let dir = self.note_dir(note_id);
        std::fs::create_dir_all(&dir)?;
        let now = chrono::Local::now();
        let ts = now.format("%Y%m%d-%H%M%S-%3f").to_string();
        let mut file_name = format!("{ts}__{}.md", source.as_str());
        let mut path = dir.join(&file_name);
        // 同毫秒冲突追加序号
        let mut seq = 2;
        while path.exists() {
            file_name = format!("{ts}__{}-{seq}.md", source.as_str());
            path = dir.join(&file_name);
            seq += 1;
        }
        atomic_write_str(&path, content)?;
        // 淘汰最旧（按文件名序）
        self.evict_old(&dir)?;
        Ok(())
    }

    fn evict_old(&self, dir: &PathBuf) -> Result<()> {
        let mut entries: Vec<PathBuf> = std::fs::read_dir(dir)?
            .flatten()
            .map(|e| e.path())
            .filter(|p| p.extension().map(|e| e == "md").unwrap_or(false))
            .collect();
        if entries.len() <= HISTORY_KEEP_MAX {
            return Ok(());
        }
        entries.sort();
        for old in entries.iter().take(entries.len() - HISTORY_KEEP_MAX) {
            let _ = std::fs::remove_file(old);
        }
        Ok(())
    }

    /// 列出某篇笔记的快照（按文件名序）。
    pub fn list(&self, note_id: &str) -> Result<Vec<HistoryEntry>> {
        let dir = self.note_dir(note_id);
        if !dir.exists() {
            return Ok(Vec::new());
        }
        let mut entries = Vec::new();
        for path in std::fs::read_dir(&dir)?.flatten().map(|e| e.path()) {
            if path.extension().map(|e| e != "md").unwrap_or(true) {
                continue;
            }
            let file_name = path.file_name().unwrap_or_default().to_string_lossy().to_string();
            let bytes = std::fs::metadata(&path).map(|m| m.len()).unwrap_or(0);
            // 解析 ts 与 source：<yyyyMMdd-HHmmss-SSS>__<source>[-seq].md
            let (ts, source) = parse_snapshot_name(&file_name);
            entries.push(HistoryEntry {
                file: file_name,
                ts,
                source,
                bytes,
            });
        }
        entries.sort_by(|a, b| a.file.cmp(&b.file));
        Ok(entries)
    }

    /// 读取快照内容。
    pub fn read(&self, note_id: &str, file: &str) -> Result<String> {
        let path = self.note_dir(note_id).join(file);
        Ok(std::fs::read_to_string(path)?)
    }
}

/// 解析快照文件名 → (ts ISO, source)。
fn parse_snapshot_name(file_name: &str) -> (String, String) {
    let stem = file_name.strip_suffix(".md").unwrap_or(file_name);
    let mut parts = stem.splitn(2, "__");
    let ts_raw = parts.next().unwrap_or("");
    let source_raw = parts.next().unwrap_or("auto");
    // 去序号后缀
    let source = source_raw
        .split('-')
        .next()
        .unwrap_or(source_raw)
        .to_string();
    // ts 转 ISO（本地时间）
    let ts = if ts_raw.len() >= 15 {
        format!(
            "{}-{}-{}T{}:{}:{}",
            &ts_raw[0..4],
            &ts_raw[4..6],
            &ts_raw[6..8],
            &ts_raw[9..11],
            &ts_raw[11..13],
            &ts_raw[13..15]
        )
    } else {
        ts_raw.to_string()
    };
    (ts, source)
}
