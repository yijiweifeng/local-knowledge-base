//! StorageService（移植 Electron 版 src/core/storage-service.ts）：存储体检与孤儿媒体清理。
//! 体检报告 = 三目录字节数（notes/media/trash 递归汇总，.tmp 临时文件跳过）+ 笔记/回收站计数
//! + 正文未被引用的孤儿媒体清单；清理把孤儿移入 .trash/media/（可恢复，不永久删）；
//! 清空回收站为永久删除（保留目录结构，后续软删除仍可用）。
//!
//! 历史注入面：TS 侧 HistoryService 缺省 null = 报告不含 history 字段（行为与现状一致）；
//! Rust 版暂不移植 history.stats——与缺省语义相同（偏差登记：阶段 3 视需要补注入口径）。
//! 媒体细分（C71）：三 fixed 子目录常量路径直构只读统计，不经 vault.image_dir() 等方法
//! （flat 布局下方法返回 media 根会重复计入）；dirSizes.media 既有合计口径零变更。

use std::collections::HashSet;
use std::path::{Path, PathBuf};

use serde::Serialize;

use crate::error::Result;
use crate::vault::VaultService;

/// 媒体目录内临时文件后缀（下载管线中间产物，体检与清理均跳过；大小写不敏感）。
const TMP_SUFFIX: &str = ".tmp";

/// 存储体检报告（StorageReport 契约面）。
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StorageReport {
    pub dir_sizes: DirSizes,
    pub total_bytes: u64,
    pub note_count: usize,
    pub trash_count: usize,
    pub orphans: Vec<OrphanMedia>,
    pub media_detail: MediaDetail,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DirSizes {
    pub notes: u64,
    pub media: u64,
    pub trash: u64,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct OrphanMedia {
    pub rel_path: String,
    pub size: u64,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MediaDetail {
    pub images: u64,
    pub videos: u64,
    pub audio: u64,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StorageCleanResult {
    pub moved: usize,
}

pub struct StorageService {
    vault: VaultService,
}

impl StorageService {
    pub fn new(vault: VaultService) -> Self {
        Self { vault }
    }

    /// 存储体检：三目录字节数 + 笔记/回收站计数 + 孤儿媒体清单。
    pub fn inspect(&self) -> Result<StorageReport> {
        let notes_bytes = dir_bytes(&self.vault.notes_dir());
        let media_abs = self.vault.resolve_safe("media")?;
        let media_bytes = dir_bytes(&media_abs);
        let trash_bytes = dir_bytes(&self.vault.trash_dir());
        let note_count = self.vault.list_note_files()?.len();
        let trash_count = self.vault.list_trash_files()?.len();

        let referenced = self.referenced_media()?;
        let mut orphans: Vec<OrphanMedia> = Vec::new();
        scan_orphans(&media_abs, &media_abs, &referenced, &mut orphans);

        let media_detail = MediaDetail {
            images: dir_bytes(&media_abs.join("images")),
            videos: dir_bytes(&media_abs.join("videos")),
            audio: dir_bytes(&media_abs.join("audio")),
        };
        Ok(StorageReport {
            dir_sizes: DirSizes { notes: notes_bytes, media: media_bytes, trash: trash_bytes },
            total_bytes: notes_bytes + media_bytes + trash_bytes,
            note_count,
            trash_count,
            orphans,
            media_detail,
        })
    }

    /// 孤儿媒体清理：未被引用的媒体移入 .trash/media/<basename>（可恢复；同名换名落盘）。
    pub fn clean_orphans(&self) -> Result<StorageCleanResult> {
        let report = self.inspect()?;
        let trash_media = self.vault.trash_media_dir();
        // 旧版本知识库可能尚未初始化 .trash/media/：按需补建，保证清理落点存在
        std::fs::create_dir_all(&trash_media)?;
        let mut moved = 0;
        for orphan in &report.orphans {
            let abs = match self.vault.resolve_safe(&orphan.rel_path) {
                Ok(p) => p,
                Err(_) => continue, // 单个路径异常不阻断整体清理
            };
            let target = available_target(&trash_media, &basename_of(&orphan.rel_path));
            if std::fs::rename(&abs, &target).is_ok() {
                moved += 1;
            }
            // 单个文件移动失败不阻断整体清理（如权限/占用）
        }
        Ok(StorageCleanResult { moved })
    }

    /// 清空回收站：永久删除 .trash/ 内全部文件（保留目录结构；缺失目录 = no-op）。
    pub fn empty_trash(&self) -> Result<()> {
        let trash = self.vault.trash_dir();
        let entries = match std::fs::read_dir(&trash) {
            Ok(e) => e,
            Err(_) => return Ok(()),
        };
        for entry in entries.flatten() {
            let abs = entry.path();
            let meta = match std::fs::metadata(&abs) {
                Ok(m) => m,
                Err(_) => continue,
            };
            if meta.is_dir() {
                std::fs::remove_dir_all(&abs)?;
            } else {
                std::fs::remove_file(&abs)?;
            }
        }
        // 目录结构保留（.trash/ 与 .trash/media/ 空目录仍存在）
        std::fs::create_dir_all(self.vault.trash_media_dir())?;
        Ok(())
    }

    /// 收集全部笔记（活跃 + 回收站）正文中的媒体引用集合。
    fn referenced_media(&self) -> Result<HashSet<String>> {
        let mut referenced = HashSet::new();
        let mut files = self.vault.list_note_files()?;
        files.extend(self.vault.list_trash_files()?);
        for rel in files {
            let abs = match self.vault.resolve_safe(&rel) {
                Ok(p) => p,
                Err(_) => continue,
            };
            let raw = match std::fs::read_to_string(&abs) {
                Ok(raw) => raw,
                Err(_) => continue, // 单个坏文件不影响整体引用收集
            };
            for cap in scan_media_refs(&raw) {
                referenced.insert(cap.clone());
                // 引用后紧跟标点或正文时整段捕获会带尾巴：补齐到每个非路径字符为止的前缀，
                // 避免把仍被引用的媒体误判为孤儿
                for (idx, ch) in cap.char_indices() {
                    if !is_path_char(ch) {
                        referenced.insert(cap[..idx].to_string());
                    }
                }
            }
        }
        Ok(referenced)
    }
}

/// 目录字节数递归汇总（跳过 .tmp 临时文件；目录不存在视为 0）。
fn dir_bytes(dir: &Path) -> u64 {
    let entries = match std::fs::read_dir(dir) {
        Ok(e) => e,
        Err(_) => return 0,
    };
    let mut total = 0u64;
    for entry in entries.flatten() {
        let name = entry.file_name().to_string_lossy().to_string();
        if name.to_lowercase().ends_with(TMP_SUFFIX) {
            continue;
        }
        let abs = entry.path();
        let meta = match std::fs::metadata(&abs) {
            Ok(m) => m,
            Err(_) => continue,
        };
        if meta.is_file() {
            total += meta.len();
        } else if meta.is_dir() {
            total += dir_bytes(&abs);
        }
    }
    total
}

/// media/ 递归扫描孤儿（跳过 .tmp；relPath 相对 media 根、POSIX 风格）。
fn scan_orphans(dir: &Path, media_abs: &Path, referenced: &HashSet<String>, out: &mut Vec<OrphanMedia>) {
    let entries = match std::fs::read_dir(dir) {
        Ok(e) => e,
        Err(_) => return,
    };
    for entry in entries.flatten() {
        let name = entry.file_name().to_string_lossy().to_string();
        if name.to_lowercase().ends_with(TMP_SUFFIX) {
            continue;
        }
        let abs = entry.path();
        let meta = match std::fs::metadata(&abs) {
            Ok(m) => m,
            Err(_) => continue,
        };
        if meta.is_dir() {
            scan_orphans(&abs, media_abs, referenced, out);
            continue;
        }
        let rel = match abs.strip_prefix(media_abs) {
            Ok(r) => r.to_string_lossy().replace('\\', "/"),
            Err(_) => continue,
        };
        if !referenced.contains(&rel) {
            out.push(OrphanMedia { rel_path: format!("media/{rel}"), size: meta.len() });
        }
    }
}

/// MEDIA_REF_PATTERN 口径：`media/` 后连续「非终止符」字符为一次捕获（终止符 =
/// 空白/引号/尖括号/圆括号/方括号/反斜杠/竖线/反引号；兼容中文等非 ASCII 文件名）。
/// matchAll 自上一捕获尾后续扫；空捕获（紧邻终止符）不成匹配、引擎前进一字符。
fn scan_media_refs(raw: &str) -> Vec<String> {
    let mut refs: Vec<String> = Vec::new();
    let bytes = raw.as_bytes();
    let mut i = 0;
    while i + 6 <= bytes.len() {
        if &bytes[i..i + 6] != b"media/" {
            i += 1;
            continue;
        }
        let start = i + 6;
        let rest = &raw[start..];
        let mut end = 0usize;
        for (idx, ch) in rest.char_indices() {
            if is_ref_terminator(ch) {
                break;
            }
            end = idx + ch.len_utf8();
        }
        if end == 0 {
            i += 1;
            continue;
        }
        refs.push(rest[..end].to_string());
        i = start + end;
    }
    refs
}

fn is_ref_terminator(ch: char) -> bool {
    ch.is_whitespace() || matches!(ch, '"' | '\'' | '<' | '>' | '(' | ')' | '[' | ']' | '\\' | '|' | '`')
}

/// PATH_CHAR_PATTERN 口径：路径构成字符 = 字母数字 + . _ -（其余字符触发前缀截断）。
fn is_path_char(ch: char) -> bool {
    ch.is_ascii_alphanumeric() || matches!(ch, '.' | '_' | '-')
}

/// POSIX 相对路径取 basename（最后一段）。
fn basename_of(rel_path: &str) -> String {
    rel_path.rsplit('/').next().unwrap_or(rel_path).to_string()
}

/// node extname 口径：最后一个 '.' 起含点后缀；前导点文件（.gitignore）与无点 → 空后缀。
fn split_ext(file_name: &str) -> (&str, &str) {
    match file_name.rfind('.') {
        Some(idx) if idx > 0 => (&file_name[..idx], &file_name[idx..]),
        _ => (file_name, ""),
    }
}

/// 回收站内可用落点：目标已存在时依次尝试 <name>-1<ext>、<name>-2<ext>…（不覆盖已有文件）。
fn available_target(dir: &Path, file_name: &str) -> PathBuf {
    let (stem, ext) = split_ext(file_name);
    let mut n = 0;
    loop {
        let candidate = if n == 0 {
            dir.join(file_name)
        } else {
            dir.join(format!("{stem}-{n}{ext}"))
        };
        if !candidate.exists() {
            return candidate;
        }
        n += 1;
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn media_ref_capture_and_prefix() {
        // 常规捕获
        assert_eq!(scan_media_refs("![](media/images/a.png)"), vec!["images/a.png"]);
        // 终止符集：空白/引号/括号/竖线/反引号
        assert_eq!(scan_media_refs("media/videos/v.mp4 后"), vec!["videos/v.mp4"]);
        assert_eq!(scan_media_refs("\"media/audio/x.mp3\""), vec!["audio/x.mp3"]);
        // 中文文件名整体捕获（非 ASCII 非终止符）
        assert_eq!(scan_media_refs("media/images/截图.png"), vec!["images/截图.png"]);
        // 空捕获不成匹配（紧邻终止符）
        assert!(scan_media_refs("media/ 后").is_empty());
        // 多处捕获
        assert_eq!(scan_media_refs("media/a.png 与 media/b.png"), vec!["a.png", "b.png"]);
    }

    #[test]
    fn path_char_truncation() {
        assert!(is_path_char('a'));
        assert!(is_path_char('9'));
        assert!(is_path_char('.'));
        assert!(is_path_char('_'));
        assert!(is_path_char('-'));
        assert!(!is_path_char('/')); // 斜杠非路径字符 → 前缀截断点
        assert!(!is_path_char('中'));
    }

    #[test]
    fn extname_and_basename() {
        assert_eq!(split_ext("a.png"), ("a", ".png"));
        assert_eq!(split_ext(".gitignore"), (".gitignore", ""));
        assert_eq!(split_ext("noext"), ("noext", ""));
        assert_eq!(basename_of("media/images/x.png"), "x.png");
    }
}