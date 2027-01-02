//! 核心错误类型（与 Electron 版 CoreErrorCode 对齐：CONFLICT / INVALID_PATH / NOT_FOUND / VALIDATION / INTERNAL）。

use thiserror::Error;

/// 核心层错误：携带错误码，供 IPC / MCP 层映射。
/// Serialize：Tauri IPC 命令的 Result 错误类型要求可序列化。
#[derive(Debug, Error, serde::Serialize)]
pub enum CoreError {
    /// 并发写冲突：baseMtime 与磁盘当前 mtime 不一致（提示而非自动合并）。
    #[error("笔记已被其他进程修改（基准 mtime={base}，当前={current}），请重新加载后再保存")]
    Conflict { base: u64, current: u64 },

    /// 自定义文案冲突（模板同名覆盖确认等——信封码 CONFLICT，消息逐字携带 TS 侧文案）。
    #[error("{0}")]
    ConflictMessage(String),

    /// 密文数据损坏（note-crypto 三分类②：base64 解析失败/载荷长度不足/iv-tag 越界——
    /// 码 INTERNAL，文案逐字携带 TS 侧词族「密文数据损坏」）。
    #[error("{0}")]
    CryptoCorrupt(String),

    /// 加密版本不支持（note-crypto 三分类③：哨兵版本段 ≠ 1——码 INTERNAL，文案逐字）。
    #[error("{0}")]
    CryptoUnsupportedVersion(String),

    /// 路径非法 / 穿越尝试。
    #[error("路径非法: {0}")]
    InvalidPath(String),

    /// 目标不存在。
    #[error("{0}")]
    NotFound(String),

    /// 入参 / 数据校验失败。
    #[error("{0}")]
    Validation(String),

    /// 内部错误。
    #[error("内部错误: {0}")]
    Internal(String),

    /// IO 错误（文件系统操作失败）。
    #[error("IO 错误: {0}")]
    Io(String),
}

impl CoreError {
    /// 错误码（与 Electron 版 CoreErrorCode 字符串对齐）。
    pub fn code(&self) -> &'static str {
        match self {
            CoreError::Conflict { .. } => "CONFLICT",
            CoreError::ConflictMessage(_) => "CONFLICT",
            CoreError::CryptoCorrupt(_) => "INTERNAL",
            CoreError::CryptoUnsupportedVersion(_) => "INTERNAL",
            CoreError::InvalidPath(_) => "INVALID_PATH",
            CoreError::NotFound(_) => "NOT_FOUND",
            CoreError::Validation(_) => "VALIDATION",
            CoreError::Internal(_) => "INTERNAL",
            CoreError::Io(_) => "INTERNAL",
        }
    }
}

impl From<std::io::Error> for CoreError {
    fn from(e: std::io::Error) -> Self {
        CoreError::Io(e.to_string())
    }
}

impl From<serde_json::Error> for CoreError {
    fn from(e: serde_json::Error) -> Self {
        CoreError::Internal(format!("JSON 错误: {e}"))
    }
}

pub type Result<T> = std::result::Result<T, CoreError>;
