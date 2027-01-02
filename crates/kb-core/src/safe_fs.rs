//! 安全文件系统工具：原子写（tmp + rename）、路径穿越防护、mtime 读取。
//! 与 Electron 版 src/core/safe-fs.ts 对齐。

use std::fs;
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};

use crate::error::{CoreError, Result};

/// 文件 mtime（Unix 毫秒，与 Electron 契约 mtimeMs 同单位；乐观锁基准）。SystemTime 早于 epoch 时回落 0。
pub fn mtime_ms(path: &Path) -> std::io::Result<u64> {
    let meta = fs::metadata(path)?;
    let modified = meta.modified()?;
    Ok(modified
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0))
}

/// Windows 保留设备名（不允许作为文件名首段）。
fn is_reserved_name(seg: &str) -> bool {
    let lower = seg.to_lowercase();
    let stem = lower.split('.').next().unwrap_or("");
    ["con", "prn", "aux", "nul"]
        .contains(&stem)
        || (stem.len() == 4
            && (stem.starts_with("com") || stem.starts_with("lpt"))
            && stem[3..].chars().all(|c| ('1'..='9').contains(&c)))
}

/// 文件名字符黑名单（Windows 非法字符 + 控制字符 + 空字节）。
fn has_illegal_chars(s: &str) -> bool {
    s.chars().any(|c| {
        (c as u32) <= 0x1f
            || matches!(c, '<' | '>' | ':' | '"' | '|' | '?' | '*')
            || c == '\0'
    })
}

/// 断言相对路径安全：拒绝空路径、绝对路径、`..` 穿越、非法字符、Windows 保留名。
/// 所有外部/Agent 传入的路径必须先过本函数（设计 Part B 安全约定）。
pub fn assert_no_traversal(rel: &str) -> Result<()> {
    if rel.is_empty() {
        return Err(CoreError::InvalidPath("路径不能为空".into()));
    }
    if rel.contains('\0') || has_illegal_chars(rel) {
        return Err(CoreError::InvalidPath(format!("路径包含非法字符: {rel}")));
    }
    let normalized = rel.replace('\\', "/");
    if normalized.starts_with('/') || is_windows_absolute(&normalized) {
        return Err(CoreError::InvalidPath(format!("不允许绝对路径: {rel}")));
    }
    for seg in normalized.split('/') {
        if seg == ".." {
            return Err(CoreError::InvalidPath(format!("路径穿越被拒绝: {rel}")));
        }
        if seg == "." || seg.is_empty() {
            continue;
        }
        if is_reserved_name(seg) {
            return Err(CoreError::InvalidPath(format!("保留设备名被拒绝: {seg}")));
        }
    }
    Ok(())
}

fn is_windows_absolute(s: &str) -> bool {
    let bytes = s.as_bytes();
    bytes.len() >= 2 && bytes[0].is_ascii_alphabetic() && bytes[1] == b':'
}

/// 转为 POSIX 风格路径（媒体引用统一 POSIX）。
pub fn to_posix(p: &str) -> String {
    p.replace('\\', "/")
}

/// 原子写文本文件：先写同目录 *.tmp，再 rename 覆盖。目录不存在时自动创建。
pub fn atomic_write(file: &Path, data: &[u8]) -> Result<()> {
    if let Some(parent) = file.parent() {
        fs::create_dir_all(parent)?;
    }
    let tmp = tmp_path(file);
    if let Err(e) = fs::write(&tmp, data) {
        let _ = fs::remove_file(&tmp);
        return Err(CoreError::Internal(format!("原子写失败: {e}")));
    }
    if let Err(e) = fs::rename(&tmp, file) {
        let _ = fs::remove_file(&tmp);
        return Err(CoreError::Internal(format!("原子写 rename 失败: {e}")));
    }
    Ok(())
}

/// 原子写文本（UTF-8）。
pub fn atomic_write_str(file: &Path, data: &str) -> Result<()> {
    atomic_write(file, data.as_bytes())
}

fn tmp_path(file: &Path) -> PathBuf {
    let pid = std::process::id();
    let now = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis())
        .unwrap_or(0);
    let mut name = file.as_os_str().to_os_string();
    name.push(format!(".{pid}.{now}.tmp"));
    PathBuf::from(name)
}

/// 读取文件内容与 mtime（乐观锁基准）。
pub fn read_with_mtime(file: &Path) -> Result<(String, u64)> {
    let content = fs::read_to_string(file)?;
    let mtime = mtime_ms(file)?;
    Ok((content, mtime))
}

/// 文件是否存在。
pub fn file_exists(path: &Path) -> bool {
    fs::metadata(path).is_ok()
}
