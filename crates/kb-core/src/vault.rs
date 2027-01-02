//! VaultService：知识库根目录初始化、目录结构管理、路径合法性校验。
//! 与 Electron 版 src/core/vault.ts 对齐。
//!
//! 目录结构约定：
//!   <root>/notes/        所有 .md 笔记（note/link/video/music 扁平存放）
//!   <root>/media/images/ 图片（fixed 布局）
//!   <root>/media/videos/ 视频（fixed 布局）
//!   <root>/media/audio/  音频（fixed 布局）
//!   <root>/.kbmeta/      知识库级元信息
//!   <root>/.trash/       回收站（软删除落点）

use std::path::{Path, PathBuf};

use crate::error::{CoreError, Result};
use crate::safe_fs::assert_no_traversal;

/// 媒体目录布局：fixed=media/images+videos+audio 固定结构；flat=media/ 平铺。
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum MediaLayout {
    #[default]
    Fixed,
    Flat,
}

#[derive(Clone)]
pub struct VaultService {
    root_dir: PathBuf,
    media_layout: MediaLayout,
}

impl VaultService {
    pub fn new(root_dir: &str, media_layout: MediaLayout) -> Result<Self> {
        if root_dir.trim().is_empty() {
            return Err(CoreError::Validation("知识库根目录不能为空".into()));
        }
        Ok(Self {
            root_dir: PathBuf::from(root_dir),
            media_layout,
        })
    }

    pub fn root_dir(&self) -> &Path {
        &self.root_dir
    }

    pub fn media_layout(&self) -> MediaLayout {
        self.media_layout
    }

    pub fn notes_dir(&self) -> PathBuf {
        self.root_dir.join("notes")
    }

    pub fn image_dir(&self) -> PathBuf {
        match self.media_layout {
            MediaLayout::Fixed => self.root_dir.join("media").join("images"),
            MediaLayout::Flat => self.root_dir.join("media"),
        }
    }

    pub fn video_dir(&self) -> PathBuf {
        match self.media_layout {
            MediaLayout::Fixed => self.root_dir.join("media").join("videos"),
            MediaLayout::Flat => self.root_dir.join("media"),
        }
    }

    pub fn audio_dir(&self) -> PathBuf {
        match self.media_layout {
            MediaLayout::Fixed => self.root_dir.join("media").join("audio"),
            MediaLayout::Flat => self.root_dir.join("media"),
        }
    }

    pub fn media_dir(&self) -> PathBuf {
        self.root_dir.join("media")
    }

    pub fn meta_dir(&self) -> PathBuf {
        self.root_dir.join(".kbmeta")
    }

    pub fn trash_dir(&self) -> PathBuf {
        self.root_dir.join(".trash")
    }

    pub fn trash_media_dir(&self) -> PathBuf {
        self.trash_dir().join("media")
    }

    /// 初始化目录结构（幂等）。
    pub fn init(&self) -> Result<()> {
        for dir in [
            self.notes_dir(),
            self.image_dir(),
            self.video_dir(),
            self.audio_dir(),
            self.meta_dir(),
            self.trash_dir(),
            self.trash_media_dir(),
        ] {
            std::fs::create_dir_all(&dir)?;
        }
        Ok(())
    }

    /// 校验笔记 id（UUID 形态）。
    pub fn assert_note_id(&self, id: &str) -> Result<()> {
        if !is_uuid(id) {
            return Err(CoreError::Validation(format!("非法的笔记 id: {id}")));
        }
        Ok(())
    }

    /// 笔记相对路径（POSIX 风格）：notes/<id>.md。
    pub fn note_rel_path(&self, id: &str) -> Result<String> {
        self.assert_note_id(id)?;
        Ok(format!("notes/{id}.md"))
    }

    /// 回收站笔记相对路径：.trash/<id>.md。
    pub fn trash_rel_path(&self, id: &str) -> Result<String> {
        self.assert_note_id(id)?;
        Ok(format!(".trash/{id}.md"))
    }

    /// 由文件名（不含扩展名）提取笔记 id。
    pub fn note_id_from_file_name(&self, file_name: &str) -> Result<String> {
        let id = file_name
            .strip_suffix(".md")
            .or_else(|| file_name.strip_suffix(".MD"))
            .unwrap_or(file_name);
        self.assert_note_id(id)?;
        Ok(id.to_string())
    }

    /// 把知识库内相对路径解析为绝对路径，并二次确认结果仍在根目录内（防越界）。
    pub fn resolve_safe(&self, rel_path: &str) -> Result<PathBuf> {
        assert_no_traversal(rel_path)?;
        let abs = self.root_dir.join(rel_path);
        // 规范化后确认仍在根目录内
        let abs_str = abs.to_string_lossy().replace('\\', "/");
        let root_str = self.root_dir.to_string_lossy().replace('\\', "/");
        if abs_str != root_str && !abs_str.starts_with(&format!("{root_str}/")) {
            return Err(CoreError::Validation(format!(
                "路径越出知识库根目录: {rel_path}"
            )));
        }
        Ok(abs)
    }

    /// 列出全部笔记文件相对路径（POSIX 风格，按文件名排序）。
    pub fn list_note_files(&self) -> Result<Vec<String>> {
        self.list_dir_files(&self.notes_dir(), "notes")
    }

    /// 列出回收站笔记文件相对路径。
    pub fn list_trash_files(&self) -> Result<Vec<String>> {
        self.list_dir_files(&self.trash_dir(), ".trash")
    }

    fn list_dir_files(&self, dir: &Path, prefix: &str) -> Result<Vec<String>> {
        let mut result = Vec::new();
        let entries = match std::fs::read_dir(dir) {
            Ok(e) => e,
            Err(_) => return Ok(result), // 目录不存在视为空
        };
        for entry in entries.flatten() {
            let name = entry.file_name().to_string_lossy().to_string();
            if name.to_lowercase().ends_with(".md") {
                result.push(format!("{prefix}/{name}"));
            }
        }
        result.sort();
        Ok(result)
    }

    /// 生成图片相对路径：media/images/<noteId>-<n>.<ext>（fixed 布局）。
    pub fn image_rel_path(&self, note_id: &str, index: u32, ext: &str) -> String {
        let sub = match self.media_layout {
            MediaLayout::Fixed => "images/",
            MediaLayout::Flat => "",
        };
        format!("media/{sub}{note_id}-{index}.{ext}")
    }

    /// 生成视频相对路径。
    pub fn video_rel_path(&self, note_id: &str, index: u32, ext: &str) -> String {
        let sub = match self.media_layout {
            MediaLayout::Fixed => "videos/",
            MediaLayout::Flat => "",
        };
        format!("media/{sub}{note_id}-{index}.{ext}")
    }

    /// 生成音频相对路径。
    pub fn audio_rel_path(&self, note_id: &str, index: u32, ext: &str) -> String {
        let sub = match self.media_layout {
            MediaLayout::Fixed => "audio/",
            MediaLayout::Flat => "",
        };
        format!("media/{sub}{note_id}-{index}.{ext}")
    }
}

/// UUID 形态校验（8-4-4-4-12 十六进制 + 连字符，与 UUID_PATTERN 对齐）。
pub fn is_uuid(s: &str) -> bool {
    let bytes = s.as_bytes();
    if bytes.len() != 36 {
        return false;
    }
    if bytes[8] != b'-' || bytes[13] != b'-' || bytes[18] != b'-' || bytes[23] != b'-' {
        return false;
    }
    for (start, len) in [(0usize, 8usize), (9, 4), (14, 4), (19, 4), (24, 12)] {
        if !bytes[start..start + len].iter().all(|b| b.is_ascii_hexdigit()) {
            return false;
        }
    }
    true
}

/// 由笔记相对路径提取归属笔记 id。
pub fn note_id_from_note_rel(note_rel: &str) -> Result<String> {
    let base = note_rel
        .rsplit('/')
        .next()
        .unwrap_or(note_rel)
        .strip_suffix(".md")
        .unwrap_or(note_rel);
    if !is_uuid(base) {
        return Err(CoreError::Validation(format!("非法的笔记 id: {base}")));
    }
    Ok(base.to_string())
}

