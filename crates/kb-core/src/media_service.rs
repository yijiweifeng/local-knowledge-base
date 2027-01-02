//! MediaService（移植 Electron 版 src/core/media-service.ts）：图片本地化、视频/音频
//! 「复制/引用/bytes」保存模式。图片按归属笔记命名（<noteId>-<n>.<ext>）避免冲突；
//! 大文件用流式复制（先写 tmp 再 rename，中途失败不留半截文件）。
//!
//! 取消口径（CANCELLED_MESSAGE='已取消' + VALIDATION 码）：signal 触发时中止复制、
//! 删除半截 tmp 后抛「已取消」；Rust 侧以 AtomicBool 取消旗标承载（句柄 drop 即关闭，
//! 删 tmp 无句柄占用——TS 侧等流关闭的兜底在 Rust 结构下天然满足）。
//! 偏差登记：pathToFileURL 百分号编码取「unreserved + / : 保留」子集（node 口径更宽，
//!  exotic 字符编码差异不影响可播放性）。

use std::fs::File;
use std::io::{Read, Write};
use std::path::Path;
use std::sync::atomic::{AtomicBool, Ordering};

use crate::error::{CoreError, Result};
use crate::safe_fs::atomic_write;
use crate::vault::VaultService;

/// 允许的视频扩展名（白名单单一来源 shared/constants——渲染层 drop-media 与 core 双端同源）。
pub const VIDEO_EXTS: [&str; 6] = [".mp4", ".webm", ".mov", ".mkv", ".avi", ".m4v"];
/// 允许的音频扩展名（mp3 为 yt-dlp 提取产物，其余覆盖本地音频入库场景）。
pub const AUDIO_EXTS: [&str; 7] = [".mp3", ".m4a", ".flac", ".wav", ".ogg", ".opus", ".aac"];

/// 用户主动取消的共享契约文案（渲染层据此判定「已取消」不弹红色错误）。
pub const CANCELLED_MESSAGE: &str = "已取消";

pub struct MediaService {
    vault: VaultService,
}

impl MediaService {
    pub fn new(vault: VaultService) -> Self {
        Self { vault }
    }

    /// 图片本地化：按归属笔记命名落盘到媒体目录。ext 省略时按魔数探测。
    /// 返回媒体相对路径（POSIX，如 media/images/<noteId>-0.png）。
    pub fn save_image(&self, note_rel: &str, buffer: &[u8], ext: Option<&str>) -> Result<String> {
        if buffer.is_empty() {
            return Err(CoreError::Validation("图片内容为空".into()));
        }
        let note_id = self.vault.note_id_from_file_name(&safe_note_base_name(note_rel)?)?;
        let detected = detect_image_ext(buffer);
        let final_ext = normalize_ext(ext).or_else(|| detected.map(|d| format!(".{d}")));
        let final_ext = match final_ext {
            Some(e) => e,
            None => {
                return Err(CoreError::Validation("无法识别图片格式（支持 png/jpeg/gif/webp/bmp）".into()));
            }
        };
        let dir = self.vault.image_dir();
        std::fs::create_dir_all(&dir)?;
        let index = next_index(&dir, &format!("{note_id}-"));
        let rel = self.vault.image_rel_path(&note_id, index as u32, final_ext.trim_start_matches('.'));
        let abs = self.vault.resolve_safe(&rel)?;
        atomic_write(&abs, buffer)?;
        Ok(rel)
    }

    /// 视频保存 · 复制模式（自包含）：流式复制到媒体目录，迁移知识库不丢。
    /// cancel 触发时删除半截临时文件并抛出「已取消」。
    pub fn save_video_by_copy(&self, src_path: &str, note_rel: &str, cancel: Option<&AtomicBool>) -> Result<String> {
        self.save_media_by_copy(src_path, note_rel, cancel, false)
    }

    /// 音频保存 · 复制模式（自包含）：流式复制到媒体音频目录，迁移知识库不丢。
    pub fn save_audio_by_copy(&self, src_path: &str, note_rel: &str, cancel: Option<&AtomicBool>) -> Result<String> {
        self.save_media_by_copy(src_path, note_rel, cancel, true)
    }

    /// 视频保存 · bytes 模式（拖拽场景）：bytes 经 IPC 结构化克隆 → tmp+rename 落盘；
    /// 校验口径镜像 save_video_by_copy（白名单 + 中文文案）；护栏语义 = 渲染层前置 200MB。
    pub fn save_video_bytes(&self, note_rel: &str, buffer: &[u8], file_name: &str) -> Result<String> {
        self.save_media_bytes(note_rel, buffer, file_name, false)
    }

    /// 音频保存 · bytes 模式：save_video_bytes 同构镜像。
    pub fn save_audio_bytes(&self, note_rel: &str, buffer: &[u8], file_name: &str) -> Result<String> {
        self.save_media_bytes(note_rel, buffer, file_name, true)
    }

    /// 视频保存 · 引用模式（省空间）：不复制文件，返回原路径的 file:// 引用。
    pub fn save_video_by_ref(&self, src_path: &str) -> Result<String> {
        let meta = std::fs::metadata(src_path).map_err(|_| CoreError::Validation(format!("视频源文件不存在: {src_path}")))?;
        if !meta.is_file() {
            return Err(CoreError::Validation(format!("视频源文件不存在: {src_path}")));
        }
        Ok(path_to_file_url(Path::new(src_path)))
    }

    /// 复制模式共用实现（audio=true 走音频白名单/目录/文案）。
    fn save_media_by_copy(&self, src_path: &str, note_rel: &str, cancel: Option<&AtomicBool>, audio: bool) -> Result<String> {
        let (whitelist, kind, dir) = if audio {
            (&AUDIO_EXTS[..], "音频", self.vault.audio_dir())
        } else {
            (&VIDEO_EXTS[..], "视频", self.vault.video_dir())
        };
        let meta = std::fs::metadata(src_path).map_err(|_| CoreError::Validation(format!("{kind}源文件不存在: {src_path}")))?;
        if !meta.is_file() {
            return Err(CoreError::Validation(format!("{kind}源文件不存在: {src_path}")));
        }
        let ext = extname_of(src_path).to_lowercase();
        if !whitelist.contains(&ext.as_str()) {
            return Err(CoreError::Validation(format!(
                "不支持的{kind}格式: {}，支持 {}",
                if ext.is_empty() { "(无扩展名)" } else { &ext },
                whitelist.join(", ")
            )));
        }
        let note_id = self.vault.note_id_from_file_name(&safe_note_base_name(note_rel)?)?;
        std::fs::create_dir_all(&dir)?;
        let index = next_index(&dir, &format!("{note_id}-"));
        let rel = if audio {
            self.vault.audio_rel_path(&note_id, index as u32, ext.trim_start_matches('.'))
        } else {
            self.vault.video_rel_path(&note_id, index as u32, ext.trim_start_matches('.'))
        };
        let abs = self.vault.resolve_safe(&rel)?;
        // 先写 tmp 再 rename，保证中途失败不留半截文件
        let tmp = format!("{}.{}{}.tmp", abs.to_string_lossy(), std::process::id(), now_ms());
        match cancelable_copy(Path::new(src_path), Path::new(&tmp), cancel) {
            Ok(()) => std::fs::rename(&tmp, &abs)?,
            Err(e) => {
                let _ = std::fs::remove_file(&tmp); // force 口径：失败静默
                if cancel.map(|c| c.load(Ordering::SeqCst)).unwrap_or(false) {
                    return Err(CoreError::Validation(CANCELLED_MESSAGE.into()));
                }
                return Err(e);
            }
        }
        Ok(rel)
    }

    /// bytes 模式共用实现（audio=true 走音频白名单/目录/文案）。
    fn save_media_bytes(&self, note_rel: &str, buffer: &[u8], file_name: &str, audio: bool) -> Result<String> {
        let (whitelist, kind, dir) = if audio {
            (&AUDIO_EXTS[..], "音频", self.vault.audio_dir())
        } else {
            (&VIDEO_EXTS[..], "视频", self.vault.video_dir())
        };
        let ext = extname_of(file_name).to_lowercase();
        if !whitelist.contains(&ext.as_str()) {
            return Err(CoreError::Validation(format!(
                "不支持的{kind}格式: {}，支持 {}",
                if ext.is_empty() { "(无扩展名)" } else { &ext },
                whitelist.join(", ")
            )));
        }
        if buffer.is_empty() {
            return Err(CoreError::Validation(format!("{kind}内容为空")));
        }
        let note_id = self.vault.note_id_from_file_name(&safe_note_base_name(note_rel)?)?;
        std::fs::create_dir_all(&dir)?;
        let index = next_index(&dir, &format!("{note_id}-"));
        let rel = if audio {
            self.vault.audio_rel_path(&note_id, index as u32, ext.trim_start_matches('.'))
        } else {
            self.vault.video_rel_path(&note_id, index as u32, ext.trim_start_matches('.'))
        };
        let abs = self.vault.resolve_safe(&rel)?;
        atomic_write(&abs, buffer)?;
        Ok(rel)
    }
}

/// 目录内已有同前缀文件的数量，作为下一个序号（目录不存在视为 0）。
fn next_index(dir: &Path, prefix: &str) -> usize {
    match std::fs::read_dir(dir) {
        Ok(entries) => entries
            .flatten()
            .filter(|e| e.file_name().to_string_lossy().starts_with(prefix))
            .count(),
        Err(_) => 0,
    }
}

/// 支持的图片魔数特征 → 扩展名；未识别返回 None。
fn detect_image_ext(buffer: &[u8]) -> Option<&'static str> {
    if buffer.len() > 8 && buffer[0] == 0x89 && buffer[1] == 0x50 && buffer[2] == 0x4e && buffer[3] == 0x47 {
        return Some("png");
    }
    if buffer.len() > 3 && buffer[0] == 0xff && buffer[1] == 0xd8 && buffer[2] == 0xff {
        return Some("jpg");
    }
    if buffer.len() > 6 && buffer[0] == 0x47 && buffer[1] == 0x49 && buffer[2] == 0x46 && buffer[3] == 0x38 {
        return Some("gif");
    }
    if buffer.len() > 12
        && buffer[0] == 0x52 && buffer[1] == 0x49 && buffer[2] == 0x46 && buffer[3] == 0x46
        && buffer[8] == 0x57 && buffer[9] == 0x45 && buffer[10] == 0x42 && buffer[11] == 0x50
    {
        return Some("webp");
    }
    if buffer.len() > 2 && buffer[0] == 0x42 && buffer[1] == 0x4d {
        return Some("bmp");
    }
    None
}

/// 规范化扩展名（小写、带点、限长 1-5 位 [a-z0-9]）；不合法 → None。
fn normalize_ext(ext: Option<&str>) -> Option<String> {
    let raw = ext?.trim();
    let clean = raw.trim_start_matches('.').to_lowercase();
    if clean.is_empty() || clean.len() > 5 || !clean.bytes().all(|b| b.is_ascii_lowercase() || b.is_ascii_digit()) {
        return None;
    }
    Some(format!(".{clean}"))
}

/// 从笔记相对路径取不带扩展名的文件名，并做基本合法性检查。
fn safe_note_base_name(note_rel: &str) -> Result<String> {
    if note_rel.is_empty() {
        return Err(CoreError::Validation("noteRel 不能为空".into()));
    }
    let normalized = note_rel.replace('\\', "/");
    let base = normalized.rsplit('/').next().unwrap_or("");
    if base.is_empty() || base.contains("..") {
        return Err(CoreError::Validation(format!("非法的笔记路径: {note_rel}")));
    }
    Ok(base.to_string())
}

/// node extname 口径（全路径）：basename 内最后一个 '.' 起含点后缀；无点 → 空串。
fn extname_of(path: &str) -> String {
    let normalized = path.replace('\\', "/");
    let base = normalized.rsplit('/').next().unwrap_or("");
    match base.rfind('.') {
        Some(idx) => base[idx..].to_string(),
        None => String::new(),
    }
}

/// 可取消的流式复制：cancel 旗标触发时立即中止（句柄 drop 即关闭——调用方删 tmp 安全）；
/// 先查取消：已取消时连文件都不创建，不落任何文件。
fn cancelable_copy(src: &Path, tmp: &Path, cancel: Option<&AtomicBool>) -> Result<()> {
    let cancelled = || CoreError::Validation(CANCELLED_MESSAGE.into());
    if cancel.map(|c| c.load(Ordering::SeqCst)).unwrap_or(false) {
        return Err(cancelled());
    }
    let mut reader = File::open(src)?;
    let mut writer = File::create(tmp)?;
    let mut buf = vec![0u8; 64 * 1024];
    loop {
        if cancel.map(|c| c.load(Ordering::SeqCst)).unwrap_or(false) {
            drop(writer);
            drop(reader);
            return Err(cancelled());
        }
        let n = reader.read(&mut buf)?;
        if n == 0 {
            break;
        }
        writer.write_all(&buf[..n])?;
    }
    writer.flush()?;
    drop(writer);
    drop(reader);
    Ok(())
}

/// pathToFileURL 口径：file:// + POSIX 化路径（Windows 盘符 → /E:/...；百分号编码
/// unreserved + / : 保留子集）。
fn path_to_file_url(path: &Path) -> String {
    let s = path.to_string_lossy().replace('\\', "/");
    let encoded = percent_encode(&s);
    let first = s.chars().next().unwrap_or('/');
    if first.is_ascii_alphabetic() {
        format!("file:///{encoded}") // Windows 盘符形态 E:/...
    } else {
        format!("file://{encoded}") // POSIX 绝对路径以 / 起头
    }
}

fn percent_encode(s: &str) -> String {
    let mut out = String::new();
    for b in s.bytes() {
        let c = b as char;
        if c.is_ascii_alphanumeric() || matches!(c, '-' | '.' | '_' | '~' | '/' | ':') {
            out.push(c);
        } else {
            out.push_str(&format!("%{b:02X}"));
        }
    }
    out
}

fn now_ms() -> i64 {
    chrono::Utc::now().timestamp_millis()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn image_magic_detection() {
        assert_eq!(detect_image_ext(&[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]), Some("png"));
        assert_eq!(detect_image_ext(&[0xff, 0xd8, 0xff, 0xe0]), Some("jpg"));
        assert_eq!(detect_image_ext(b"GIF89a\x00\x00"), Some("gif"));
        assert_eq!(detect_image_ext(&[0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 0]), Some("webp"));
        assert_eq!(detect_image_ext(&[0x42, 0x4d, 0]), Some("bmp"));
        assert_eq!(detect_image_ext(&[1, 2, 3, 4]), None);
    }

    #[test]
    fn ext_normalization() {
        assert_eq!(normalize_ext(Some("PNG")), Some(".png".into()));
        assert_eq!(normalize_ext(Some(".JPG")), Some(".jpg".into()));
        assert_eq!(normalize_ext(Some("toolongext")), None); // >5
        assert_eq!(normalize_ext(Some("p@g")), None); // 非 [a-z0-9]
        assert_eq!(normalize_ext(None), None);
    }

    #[test]
    fn extname_and_url() {
        assert_eq!(extname_of("E:\\videos\\a.MP4"), ".MP4");
        assert_eq!(extname_of("/tmp/noext"), "");
        assert_eq!(path_to_file_url(Path::new("/a b.mp4")), "file:///a%20b.mp4");
        assert!(path_to_file_url(Path::new("E:/x/y.mp4")).starts_with("file:///E:/"));
    }

    #[test]
    fn base_name_validation() {
        assert!(safe_note_base_name("").is_err());
        // TS 口径：basename 取末段——父段 .. 不影响 base；base 内含 .. 才非法
        assert_eq!(safe_note_base_name("notes/../evil.md").unwrap(), "evil.md");
        assert!(safe_note_base_name("notes/..").is_err());
        assert_eq!(safe_note_base_name("notes\\abc.md").unwrap(), "abc.md");
    }
}