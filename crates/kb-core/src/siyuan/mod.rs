//! 思源笔记双向同步（阶段 4 批 6）：记录存储、内容转换、HTTP 客户端、计划器、引擎与同步管理器。
//!
//! 从 Electron 版 `src/core/siyuan/` 忠实移植（siyuan-sync-store / siyuan-convert /
//! siyuan-client / siyuan-planner / siyuan-engine / siyuan-sync-manager）；
//! 数据面与 Electron 版 `.kbmeta/siyuan-sync.json` 完全兼容——可直接打开同一知识库目录。

pub mod client;
pub mod convert;
pub mod engine;
pub mod planner;
pub mod store;

use serde::{Deserialize, Serialize};

// ---- 常量（与 Electron src/shared/constants.ts 对应，单一来源） ----

/// 同步记录文件结构版本（修改结构时递增）
pub const RECORD_VERSION: u32 = 1;
/// 记录文件名（<kbRoot>/.kbmeta/siyuan-sync.json）
pub const SYNC_RECORD_FILE: &str = "siyuan-sync.json";
/// 支持的思源内核最低版本
pub const MIN_VERSION: &str = "3.9.0";
/// 思源文档 ID 形态（14 位时间戳-7 位随机）
pub const DOC_ID_PATTERN: &str = r"^\d{14}-[0-9a-z]{7}$";
/// 最近运行汇总最多保留条数
pub const LAST_RUNS_MAX: usize = 20;
/// SQL IN 子句批量大小
pub const SQL_IN_BATCH: usize = 400;
/// 大规模保护默认阈值（可在设置中调整）
pub const LARGE_UPDATE_COUNT_DEFAULT: u32 = 30;
/// 单次新增 ≥ N 篇触发大规模保护（默认）
pub const LARGE_CREATE_COUNT_DEFAULT: u32 = 100;
/// 批量删除保护：候选数 ≥ min(batchDeleteCount, 已同步篇数 × ratio) 默认不删除（数量默认）
pub const BATCH_DELETE_COUNT_DEFAULT: u32 = 10;
/// 批量删除保护比例（默认）
pub const BATCH_DELETE_RATIO_DEFAULT: f64 = 0.5;
/// 连接探测超时（毫秒）
pub const PROBE_TIMEOUT_MS: u64 = 10_000;
/// API 请求超时（毫秒）
pub const REQUEST_TIMEOUT_MS: u64 = 10_000;
/// 自动推送去抖（毫秒）
pub const AUTO_PUSH_DEBOUNCE_MS: u64 = 30_000;
/// 进度推送节流（毫秒）
pub const PROGRESS_THROTTLE_MS: u64 = 300;
/// 笔记本名最大长度（码点）
pub const NOTEBOOK_NAME_MAX: usize = 512;

/// 保护阈值设置（设计 1.9 / 1.7②，均可在设置中调整；默认值与 Electron 版一致）
#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SiyuanThresholds {
    /// 单次更新 ≥ N 篇触发大规模保护
    pub large_update_count: u32,
    /// 单次新增 ≥ N 篇触发大规模保护
    pub large_create_count: u32,
    /// 批量删除保护：候选数 ≥ min(batchDeleteCount, 已同步篇数 × batchDeleteRatio) 时默认不删除
    pub batch_delete_count: u32,
    pub batch_delete_ratio: f64,
}

impl Default for SiyuanThresholds {
    fn default() -> Self {
        Self {
            large_update_count: LARGE_UPDATE_COUNT_DEFAULT,
            large_create_count: LARGE_CREATE_COUNT_DEFAULT,
            batch_delete_count: BATCH_DELETE_COUNT_DEFAULT,
            batch_delete_ratio: BATCH_DELETE_RATIO_DEFAULT,
        }
    }
}
/// 远端删除是否可恢复（内核回收站语义）
pub const REMOTE_DELETE_RECOVERABLE: bool = true;

// ---- 写入思源侧的自定义属性键（身份命名空间 custom-kb-*，防未来互通歧义） ----

pub const ATTR_NOTE_ID: &str = "custom-kb-note-id";
pub const ATTR_VAULT_ID: &str = "custom-kb-vault-id";
pub const ATTR_SYNCED_HASH: &str = "custom-kb-synced-hash";
pub const ATTR_SYNCED_UPDATED: &str = "custom-kb-synced-updated";
pub const ATTR_TYPE: &str = "custom-kb-type";
pub const ATTR_URL: &str = "custom-kb-url";
pub const ATTR_SUMMARY: &str = "custom-kb-summary";
pub const ATTR_CREATED_AT: &str = "custom-kb-created-at";

// ---- 跨子模块共享枚举（记录存储与同步管理器共用） ----

/// 同步方向：push=本地→思源；pull=思源→本地
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum SyncDirection {
    Push,
    Pull,
}

/// 同步模式：manual=用户发起；auto=自动推送（默认关闭）
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum SyncMode {
    Manual,
    Auto,
}

/// 同步运行状态机；interrupted=应用退出/被强杀，下次启动可见、再次同步即续跑
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum SyncRunState {
    Prechecking,
    WaitingConfirm,
    Running,
    Completed,
    Cancelled,
    Failed,
    Interrupted,
}

/// 「测试连接」结果分类（六种用户可感知结果 + 限流；文案见设计 1.13）
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum ConnectionKind {
    Success,
    TokenInvalid,
    RateLimited,
    Timeout,
    Unreachable,
    VersionTooLow,
    Readonly,
    SqlUnavailable,
}

/// 「测试连接」结果（siyuan:testConnection 响应）。
/// 登记偏差：TS 版 success 且时区探测失败时 timezoneOffsetMinutes 显式为 null，
/// Rust 版 None 序列化省略（缺席）——渲染层 ?? / != null 口径下两者等价。
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ConnectionResult {
    pub ok: bool,
    pub kind: ConnectionKind,
    /// 面向用户的说明（简体中文，文案与设计 1.13 一致）
    pub message: String,
    /// 思源版本号（探测到时给出）
    #[serde(skip_serializing_if = "Option::is_none")]
    pub version: Option<String>,
    /// 笔记本数（成功时给出）
    #[serde(skip_serializing_if = "Option::is_none")]
    pub notebook_count: Option<u64>,
    /// 是否只读实例
    #[serde(skip_serializing_if = "Option::is_none")]
    pub readonly: Option<bool>,
    /// 思源所在机器的时区偏移（分钟，东正西负）；None=探测失败，退回按本机时区换算
    #[serde(skip_serializing_if = "Option::is_none")]
    pub timezone_offset_minutes: Option<i64>,
    /// 时区探测失败退回本机时区时的说明
    #[serde(skip_serializing_if = "Option::is_none")]
    pub timezone_note: Option<String>,
}