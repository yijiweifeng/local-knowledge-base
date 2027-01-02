//! SummaryService（移植 Electron 版 src/core/summary-service.ts）：摘录式摘要缓存侧车
//! （.kbmeta/summaries/<noteId>.json 独占写）。红线：摘要只落侧车、notes/ 零触碰；
//! mtime 失效链双保险（watcher 联动 invalidateChanged 主链 + 读侧比对兜底）；
//! 损坏隔离 *.corrupt-<ts> 保留现场后 null 降级；缺失 null 不抛错；原子写零 tmp 残渣。

use std::collections::HashMap;
use std::path::PathBuf;

use serde::{Deserialize, Serialize};

use crate::safe_fs::atomic_write_str;

const SUMMARIES_DIR: &str = "summaries";
const SUMMARY_CACHE_VERSION: u32 = 1;

/// 摘要缓存条目（text 空串 = 降级标记条目——有效缓存非错误）。
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SummaryCacheEntry {
    pub version: u32,
    pub note_id: String,
    pub text: String,
    pub generated_at: String,
    pub source_mtime_ms: u64,
}

/// 变更路径 → 笔记 id：notes/<id>.md 主形态；裸 <uuid>.md 才视为笔记变更；其余 null no-op
/// （media/、.trash/、.kbmeta/ 进度标记路径零触碰——P0 防线）。
fn note_id_from_changed_path(rel: &str) -> Option<String> {
    let normalized = rel.replace('\\', "/");
    if let Some(rest) = normalized.strip_prefix("notes/") {
        if let Some(id) = rest.strip_suffix(".md") {
            return if id.is_empty() { None } else { Some(id.to_string()) };
        }
        return None;
    }
    if let Some(stem) = normalized.strip_suffix(".md") {
        return if is_uuid_pattern(stem) { Some(stem.to_string()) } else { None };
    }
    None
}

/// UUID 形态判定（UUID_PATTERN 单一来源：8-4-4-4-12 hex，大小写不敏感）。
fn is_uuid_pattern(s: &str) -> bool {
    let b: Vec<char> = s.chars().collect();
    if b.len() != 36 {
        return false;
    }
    let seg_lens = [8usize, 4, 4, 4, 12];
    let mut pos = 0usize;
    for (i, len) in seg_lens.iter().enumerate() {
        if i > 0 {
            if b.get(pos) != Some(&'-') {
                return false;
            }
            pos += 1;
        }
        for k in 0..*len {
            match b.get(pos + k).copied() {
                Some(c) if c.is_ascii_hexdigit() => {}
                _ => return false,
            }
        }
        pos += len;
    }
    pos == 36
}

pub struct SummaryService {
    kb_root: PathBuf,
}

impl SummaryService {
    pub fn new(kb_root: &str) -> Self {
        Self { kb_root: PathBuf::from(kb_root) }
    }

    fn cache_file(&self, note_id: &str) -> PathBuf {
        self.kb_root.join(".kbmeta").join(SUMMARIES_DIR).join(format!("{note_id}.json"))
    }

    /// 原子写（version 恒量；目录不存在自动创建）。
    pub fn set(&self, note_id: &str, text: &str, generated_at: &str, source_mtime_ms: u64) -> std::result::Result<(), crate::error::CoreError> {
        let record = SummaryCacheEntry {
            version: SUMMARY_CACHE_VERSION,
            note_id: note_id.to_string(),
            text: text.to_string(),
            generated_at: generated_at.to_string(),
            source_mtime_ms,
        };
        let file = self.cache_file(note_id);
        if let Some(parent) = file.parent() {
            std::fs::create_dir_all(parent)?;
        }
        atomic_write_str(&file, &serde_json::to_string(&record)?)
    }

    /// 读缓存：缺失 null 不抛错；损坏隔离后 null（不丢弃）。
    pub fn get(&self, note_id: &str) -> Option<SummaryCacheEntry> {
        let file = self.cache_file(note_id);
        let raw = match std::fs::read_to_string(&file) {
            Ok(raw) => raw,
            Err(_) => return None,
        };
        match normalize_entry(&raw) {
            Some(entry) => Some(entry),
            None => {
                self.quarantine(&file);
                None
            }
        }
    }

    /// 批量读（note:list 载荷合并消费面）：缺失/损坏跳过不报错。
    pub fn get_many(&self, ids: &[String]) -> HashMap<String, SummaryCacheEntry> {
        let mut map = HashMap::new();
        for id in ids {
            if let Some(entry) = self.get(id) {
                map.insert(id.clone(), entry);
            }
        }
        map
    }

    /// watcher 联动失效（主链）：删除对应缓存文件；best-effort 失败静默；非笔记路径 no-op。
    pub fn invalidate_changed(&self, rel_paths: &[String]) {
        for rel in rel_paths {
            if let Some(note_id) = note_id_from_changed_path(rel) {
                let _ = std::fs::remove_file(self.cache_file(&note_id));
            }
        }
    }

    /// 隔离改名 *.corrupt-<ts> 保留现场；失败静默不阻断。
    fn quarantine(&self, file: &std::path::Path) {
        let ts = chrono::Utc::now().format("%Y-%m-%dT%H-%M-%S%.3fZ").to_string();
        let target = format!("{}.corrupt-{}", file.to_string_lossy(), ts);
        let _ = std::fs::rename(file, target);
    }
}

/// 盘上 JSON → 条目结构校验（version 恒量/字符串三段/mtime 有限数）；不符 → None。
fn normalize_entry(raw: &str) -> Option<SummaryCacheEntry> {
    let parsed: serde_json::Value = serde_json::from_str(raw).ok()?;
    let obj = parsed.as_object()?;
    if obj.get("version")?.as_u64()? != SUMMARY_CACHE_VERSION as u64 {
        return None;
    }
    let note_id = obj.get("noteId")?.as_str()?.to_string();
    let text = obj.get("text")?.as_str()?.to_string();
    let generated_at = obj.get("generatedAt")?.as_str()?.to_string();
    let mtime = obj.get("sourceMtimeMs")?.as_u64()?;
    Some(SummaryCacheEntry { version: SUMMARY_CACHE_VERSION, note_id, text, generated_at, source_mtime_ms: mtime })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn changed_path_mapping() {
        assert_eq!(note_id_from_changed_path("notes/abc.md").as_deref(), Some("abc"));
        assert_eq!(note_id_from_changed_path("notes\\abc.md").as_deref(), Some("abc"));
        assert_eq!(note_id_from_changed_path("550e8400-e29b-41d4-a716-446655440000.md").as_deref(), Some("550e8400-e29b-41d4-a716-446655440000"));
        assert_eq!(note_id_from_changed_path("README.md"), None);
        assert_eq!(note_id_from_changed_path("media/images/a.png"), None);
        assert_eq!(note_id_from_changed_path(".kbmeta/summaries/x.json"), None);
    }

    #[test]
    fn uuid_pattern_strict() {
        assert!(is_uuid_pattern("550e8400-e29b-41d4-a716-446655440000"));
        assert!(!is_uuid_pattern("not-a-uuid-at-all-xx"));
        assert!(!is_uuid_pattern("550e8400e29b41d4a716446655440000"));
    }
}