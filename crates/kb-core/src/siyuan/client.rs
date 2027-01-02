//! 思源笔记 HTTP 客户端（设计 siyuan-client.ts / 1.11 / 1.13）。
//!
//! - 传输走 ureq 同步 HTTP：大文件上传用手工拼装 multipart + 流式 reader 发送
//!   （ureq Request::send + 显式 Content-Length），下载流式直接落盘；
//! - 错误分类产出中文消息（网络/超时/HTTP 状态/内核 code），不透传思源原始英文错误
//!   （设计 S7）；内核原始 msg 只留在内部字段供只读判定与排查，永不直接展示；
//! - Token 经 token_provider() 惰性获取，本模块不持久化配置、不打日志；
//! - 登记偏差：
//!   1. ureq 2 无逐请求超时——探测 6 步以全局超时（REQUEST_TIMEOUT_MS）+ 步间
//!      deadline 检查收敛；AbortSignal 以 AtomicBool cancel 标志等价（请求前检查 +
//!      上传/下载流内检查）；
//!   2. 本地校验（文档 ID 形态、笔记本名长度等）TS 版抛 ValidationError，本模块
//!      以 SiyuanError(Api) 承载同样文案；命令层的 Validation 语义由管理器把关；
//!   3. call_data 形状不符按「无法解析的内容」收敛（TS 版 JS 宽松取值不会失败）。
//!
//! 取消语义：cancel 标志置位后，请求前检查直接 aborted；流式传输中 reader 报 io 错，
//! 按 cancel 标志归类 aborted。

use std::collections::BTreeMap;
use std::fmt;
use std::fs::File;
use std::io::{self, Cursor, Read, Write};
use std::path::Path;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use std::time::{Duration, Instant};

use serde::Serialize;
use serde_json::{json, Value};
use sha2::{Digest, Sha256};

use crate::error::CoreError;
use super::{ConnectionKind, ConnectionResult, DOC_ID_PATTERN, MIN_VERSION, NOTEBOOK_NAME_MAX, PROBE_TIMEOUT_MS, REQUEST_TIMEOUT_MS};

// ---- 错误模型 ----

/// 错误分类：网络层（unreachable/timeout/aborted）与 HTTP/内核层（auth/rate-limited/http/api）
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum SiyuanErrorKind {
    Unreachable,
    Timeout,
    Aborted,
    Auth,
    RateLimited,
    Http,
    Api,
}

/// 思源调用失败：message 一律由本应用生成（简体中文）；其余字段供内部分类与诊断，不直接展示
#[derive(Debug, Clone)]
pub struct SiyuanError {
    pub kind: SiyuanErrorKind,
    pub message: String,
    pub http_status: Option<u16>,
    pub api_code: Option<i64>,
    /// 内核原始 msg：只读判定与内部排查用（可能含英文/路径），永不直接给用户
    pub api_msg: Option<String>,
    /// 内核失败 data.reason（如 documentIDConflict，幂等续跑依赖，设计 1.8）
    pub api_reason: Option<String>,
    /// 内核失败 data.commitState（none|committed|unknown）
    pub api_commit_state: Option<String>,
    /// 内部诊断细节（底层网络错误原文等）：仅排查用，永不直接展示
    pub detail: Option<String>,
}

impl SiyuanError {
    pub fn new(kind: SiyuanErrorKind, message: impl Into<String>) -> Self {
        Self {
            kind,
            message: message.into(),
            http_status: None,
            api_code: None,
            api_msg: None,
            api_reason: None,
            api_commit_state: None,
            detail: None,
        }
    }
}

impl fmt::Display for SiyuanError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{}", self.message)
    }
}

impl std::error::Error for SiyuanError {}

impl From<SiyuanError> for CoreError {
    fn from(e: SiyuanError) -> Self {
        CoreError::Io(e.message)
    }
}

/// 是否内核只读拒绝（CheckReadonly：HTTP 200 + code -1 + 只读提示，kernel/model/session.go）
pub fn is_readonly_error(err: &SiyuanError) -> bool {
    err.api_code == Some(-1)
        && err
            .api_msg
            .as_deref()
            .map(|m| re_readonly().is_match(m))
            .unwrap_or(false)
}

fn re_readonly() -> &'static regex::Regex {
    static R: std::sync::OnceLock<regex::Regex> = std::sync::OnceLock::new();
    R.get_or_init(|| regex::Regex::new("(?i)只读|read.?only").expect("readonly"))
}

// ---- 地址与指纹 ----

const DEFAULT_MAX_RESPONSE_BYTES: u64 = 64 * 1024 * 1024;

/// 地址规范化：去首尾空白与末尾斜杠（指纹计算与请求拼接共用）
fn normalize_endpoint(raw: &str) -> String {
    raw.trim().trim_end_matches('/').to_string()
}

/// 严格校验并规范化思源地址（客户端构造用）
pub fn normalize_siyuan_base_url(raw: &str) -> crate::error::Result<String> {
    let trimmed = normalize_endpoint(raw);
    if !re_base_url().is_match(&trimmed) {
        return Err(CoreError::Validation(
            "思源地址必须以 http:// 或 https:// 开头，且不能包含空格".into(),
        ));
    }
    Ok(trimmed)
}

fn re_base_url() -> &'static regex::Regex {
    static R: std::sync::OnceLock<regex::Regex> = std::sync::OnceLock::new();
    R.get_or_init(|| regex::Regex::new("(?i)^https?://[^\\s]+$").expect("base-url"))
}

/// SHA-256 十六进制（笔记内容指纹与地址/Token 指纹共用）
pub fn sha256_hex(text: &str) -> String {
    let mut h = Sha256::new();
    h.update(text.as_bytes());
    h.finalize().iter().map(|b| format!("{b:02x}")).collect()
}

/// 思源地址指纹（不含 Token）：同步记录 endpointFp 用，地址变了即视为换了实例
pub fn siyuan_endpoint_fp(base_url: &str) -> String {
    sha256_hex(&normalize_endpoint(base_url))
}

/// 「地址+Token」指纹：连接状态 testedFp 用；任一变化即视为未测试（P0-03）
pub fn siyuan_tested_fp(base_url: &str, token: &str) -> String {
    sha256_hex(&format!("{}\n{token}", normalize_endpoint(base_url)))
}

// ---- 版本比较 ----

fn re_version_segments() -> &'static regex::Regex {
    static R: std::sync::OnceLock<regex::Regex> = std::sync::OnceLock::new();
    R.get_or_init(|| regex::Regex::new(r"(\d+)\.(\d+)(?:\.(\d+))?").expect("version"))
}

/// 版本串归一化：取前三段数字（"3.9.0" / "v3.9.0" / "3.9.0-nightly" 均可解析）；解析不出返回 None
fn normalize_version(raw: &str) -> Option<String> {
    let caps = re_version_segments().captures(raw.trim())?;
    let third = caps.get(3).map(|m| m.as_str()).unwrap_or("0");
    Some(format!("{}.{}.{}", &caps[1], &caps[2], third))
}

/// 版本号比较：a<b → -1，a=b → 0，a>b → 1（按数值段比较；TS 版 `a1-b1 || a2-b2 || a3-b3` 同口径）
pub fn compare_versions(a: &str, b: &str) -> i32 {
    let (Some(pa), Some(pb)) = (normalize_version(a), normalize_version(b)) else {
        return 0;
    };
    let seg = |s: &str, i: usize| -> i32 {
        s.split('.').nth(i).and_then(|x| x.parse().ok()).unwrap_or(0)
    };
    let a1 = seg(&pa, 0);
    let a2 = seg(&pa, 1);
    let a3 = seg(&pa, 2);
    let b1 = seg(&pb, 0);
    let b2 = seg(&pb, 1);
    let b3 = seg(&pb, 2);
    let d1 = a1 - b1;
    if d1 != 0 {
        return d1;
    }
    let d2 = a2 - b2;
    if d2 != 0 {
        return d2;
    }
    a3 - b3
}

// ---- 公开类型 ----

/// 思源笔记本（ls_notebooks / create_notebook 的公开字段；已关闭与已加密在界面置灰）
#[derive(Debug, Clone, Serialize, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SiyuanNotebook {
    pub id: String,
    pub name: String,
    pub icon: String,
    /// 已关闭的笔记本不在索引中，其中的文档 SQL 查不到（不算悬挂，不触发删除）
    pub closed: bool,
    /// 加密笔记本本期不支持（界面置灰并标注）
    pub encrypted: bool,
    pub unlocked: bool,
}

/// SQL 模式：readonly（默认，单条只读语句）/ multiple（多条语句）
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum SqlMode {
    Readonly,
    Multiple,
}

/// 各方法的可选调用参数（timeout 走全局 agent 超时——登记偏差 1，见模块头）
#[derive(Debug, Clone, Default)]
pub struct CallOpts<'a> {
    pub mode: Option<SqlMode>,
    pub cancel: Option<&'a AtomicBool>,
}

/// SQL 查询结果：rows 列名为语句别名；limit/truncated 来自信封顶层（设计 8 保护④依赖 truncated）
#[derive(Debug, Clone)]
pub struct SiyuanSqlResult {
    pub rows: Vec<Value>,
    /// 内核实际应用的行数上限（自带 LIMIT 的语句为 0）
    pub limit: u64,
    /// 是否被内核 search.limit 截断
    pub truncated: bool,
}

/// createDocByParent 请求（标题固定 plain 格式；tags 逗号分隔字符串，设计 1.2 5b）
#[derive(Debug, Clone)]
pub struct CreateDocRequest {
    pub notebook: String,
    pub parent_id: Option<String>,
    /// 文档 ID：必须匹配 DOC_ID_PATTERN（14 位时间戳-7 位随机）
    pub id: String,
    pub title: String,
    pub markdown: String,
    pub tags: Option<String>,
}

/// 内核返回的文档路径信息（DocumentPath 子集）
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DocPathInfo {
    pub notebook: String,
    pub id: String,
    pub parent_id: Option<String>,
    pub path: String,
    pub display_path: String,
    pub revision: Option<String>,
}

#[derive(Debug, Clone)]
pub struct CreatedDocInfo {
    pub id: String,
    pub document: DocPathInfo,
}

/// exportMdContent 结果
#[derive(Debug, Clone)]
pub struct ExportMdResult {
    pub h_path: String,
    pub content: String,
}

/// 上传单个资源的参数
pub struct UploadAssetOptions<'a> {
    /// 本地文件绝对路径
    pub local_path: &'a Path,
    /// 上传文件名（默认取本地文件名；思源对重名自动调整，以返回路径为准）
    pub file_name: Option<&'a str>,
    pub cancel: Option<Arc<AtomicBool>>,
    /// 进度：已写字节/总字节（按实际写入计，设计 1.11）
    pub on_progress: Option<Arc<dyn Fn(u64, u64) + Send + Sync>>,
}

#[derive(Debug, Clone)]
pub struct UploadAssetResult {
    /// 思源资源路径（succFiles[].path；重名时内核会调整，以此为准）
    pub path: String,
    pub name: String,
    pub index: u64,
}

/// 下载参数
pub struct DownloadFileOptions {
    pub cancel: Option<Arc<AtomicBool>>,
    /// 进度：已收字节/总字节（总字节来自 content-length，可能缺失记 0）
    pub on_progress: Option<Arc<dyn Fn(u64, u64) + Send + Sync>>,
}

/// 探测能力快照（probe_capabilities 产出；build_connection_result 映射为用户结果）
#[derive(Debug, Clone)]
pub struct SiyuanCapabilities {
    pub ok: bool,
    pub kind: ConnectionKind,
    pub version: Option<String>,
    pub notebooks: Vec<SiyuanNotebook>,
    pub readonly: bool,
    /// 时区偏移分钟（东正西负）；None=探测失败
    pub timezone_offset_minutes: Option<i64>,
    pub timezone_probe_failed: bool,
}

/// 时区探测 SQL：%s 取 UTC 秒、localtime 取思源机器墙钟；差值即偏移（P0-17 要求误差 ≤1 秒）
const TZ_SQL: &str =
    "SELECT strftime('%s','now') AS now_utc, strftime('%Y-%m-%d %H:%M:%S','now','localtime') AS now_local LIMIT 1";

fn jstr(v: &Value, key: &str) -> String {
    v.get(key).and_then(|x| x.as_str()).unwrap_or("").to_string()
}

fn jbool(v: &Value, key: &str) -> bool {
    v.get(key).and_then(|x| x.as_bool()) == Some(true)
}

fn to_notebook(raw: &Value) -> SiyuanNotebook {
    SiyuanNotebook {
        id: jstr(raw, "id"),
        name: jstr(raw, "name"),
        icon: jstr(raw, "icon"),
        closed: jbool(raw, "closed"),
        encrypted: jbool(raw, "encrypted"),
        unlocked: jbool(raw, "unlocked"),
    }
}

fn http_kind_for(status: u16) -> SiyuanErrorKind {
    if status == 401 {
        SiyuanErrorKind::Auth
    } else if status == 429 {
        SiyuanErrorKind::RateLimited
    } else {
        SiyuanErrorKind::Http
    }
}

fn http_status_message(status: u16) -> String {
    if status == 401 {
        "Token 无效".to_string()
    } else if status == 429 {
        "认证失败次数过多：思源暂时拒绝了连接".to_string()
    } else {
        format!("思源接口返回 HTTP {status}")
    }
}

fn envelope_error(env: &Value, http_status: Option<u16>) -> SiyuanError {
    let code = env.get("code").and_then(|v| v.as_i64()).unwrap_or(0);
    let data = env.get("data").filter(|v| v.is_object());
    let mut err = SiyuanError::new(SiyuanErrorKind::Api, format!("思源接口返回错误（code {code}）"));
    err.http_status = http_status;
    err.api_code = Some(code);
    err.api_msg = env.get("msg").and_then(|v| v.as_str()).map(str::to_string);
    err.api_reason = data.and_then(|d| d.get("reason")).and_then(|v| v.as_str()).map(str::to_string);
    err.api_commit_state = data
        .and_then(|d| d.get("commitState"))
        .and_then(|v| v.as_str())
        .map(str::to_string);
    err
}

/// multipart 头里的 filename 不能含引号/换行/反斜杠，替换为下划线（本应用媒体名均为 ASCII）
fn sanitize_file_name(name: &str) -> String {
    static R: std::sync::OnceLock<regex::Regex> = std::sync::OnceLock::new();
    let re = R.get_or_init(|| regex::Regex::new(r#"[\r\n"\\]"#).expect("fn-sanitize"));
    let cleaned = re.replace_all(name, "_").to_string();
    if cleaned.is_empty() { "file".to_string() } else { cleaned }
}

fn re_doc_id() -> &'static regex::Regex {
    static R: std::sync::OnceLock<regex::Regex> = std::sync::OnceLock::new();
    R.get_or_init(|| regex::Regex::new(DOC_ID_PATTERN).expect("doc-id"))
}

fn validate_doc_id(id: &str) -> std::result::Result<(), SiyuanError> {
    if !re_doc_id().is_match(id) {
        return Err(SiyuanError::new(SiyuanErrorKind::Api, format!("思源文档 ID 不合法：{id}")));
    }
    Ok(())
}

/// 路径的末段文件名（POSIX/Windows 分隔符都认）
fn file_base_name(p: &Path) -> String {
    p.file_name().map(|n| n.to_string_lossy().to_string()).unwrap_or_default()
}

/// ureq Transport 超时判定：source 链中找 io::ErrorKind::TimedOut（ureq 2 的 ErrorKind 无超时变体）
fn transport_is_timeout(t: &ureq::Transport) -> bool {
    use std::error::Error as _;
    let mut src = t.source();
    let mut depth = 0;
    while let Some(e) = src {
        depth += 1;
        if depth > 4 {
            break;
        }
        if let Some(io_err) = e.downcast_ref::<io::Error>() {
            if io_err.kind() == io::ErrorKind::TimedOut {
                return true;
            }
        }
        src = e.source();
    }
    false
}

/// 探测中网络层错误的归类（只读/SQL 不可用等内核层错误不在这里处理）
fn probe_network_kind(err: &SiyuanError) -> ConnectionKind {
    match err.kind {
        SiyuanErrorKind::Timeout => ConnectionKind::Timeout,
        SiyuanErrorKind::Auth => ConnectionKind::TokenInvalid,
        SiyuanErrorKind::RateLimited => ConnectionKind::RateLimited,
        _ => ConnectionKind::Unreachable,
    }
}

// ---- 客户端 ----

pub struct SiyuanClient {
    base_url: String,
    token_provider: Arc<dyn Fn() -> String + Send + Sync>,
    probe_timeout_ms: u64,
    agent: ureq::Agent,
}

impl SiyuanClient {
    /// base_url 非法时返回 Validation 错误
    pub fn new(
        base_url: &str,
        token_provider: Arc<dyn Fn() -> String + Send + Sync>,
        probe_timeout_ms: Option<u64>,
    ) -> crate::error::Result<Self> {
        let base_url = normalize_siyuan_base_url(base_url)?;
        let agent = ureq::AgentBuilder::new()
            .timeout(Duration::from_millis(REQUEST_TIMEOUT_MS))
            .build();
        Ok(Self {
            base_url,
            token_provider,
            probe_timeout_ms: probe_timeout_ms.filter(|t| *t > 0).unwrap_or(PROBE_TIMEOUT_MS),
            agent,
        })
    }

    /// Authorization 头：内核接受 Token 等多种前缀，本应用统一 "Token "（设计 1.13）
    fn auth_headers(&self, req: ureq::Request) -> ureq::Request {
        let token = (self.token_provider)();
        if token.is_empty() {
            req
        } else {
            req.set("Authorization", &format!("Token {token}"))
        }
    }

    fn cancel_set(cancel: Option<&AtomicBool>) -> bool {
        cancel.map(|c| c.load(Ordering::Relaxed)).unwrap_or(false)
    }

    fn aborted() -> SiyuanError {
        SiyuanError::new(SiyuanErrorKind::Aborted, "请求已取消")
    }

    /// ureq 错误 → SiyuanError 分类（网络/超时/取消/HTTP 状态）
    fn classify_ureq_error(&self, err: ureq::Error, cancel: Option<&AtomicBool>) -> SiyuanError {
        match err {
            ureq::Error::Transport(t) => {
                if Self::cancel_set(cancel) {
                    Self::aborted()
                } else if transport_is_timeout(&t) {
                    SiyuanError::new(SiyuanErrorKind::Timeout, "请求思源接口超时")
                } else {
                    let mut e = SiyuanError::new(
                        SiyuanErrorKind::Unreachable,
                        "无法连接思源服务，请检查地址与端口是否正确、思源是否已启动。",
                    );
                    let detail = t.message().unwrap_or("").to_string();
                    e.detail = Some(if detail.is_empty() { t.to_string() } else { detail });
                    e
                }
            }
            ureq::Error::Status(status, _resp) => {
                let mut e = SiyuanError::new(http_kind_for(status), http_status_message(status));
                e.http_status = Some(status);
                e
            }
        }
    }

    /// POST JSON 接口并解析信封；非 2xx / code!=0 抛 SiyuanError。返回信封 Value。
    fn request_json(
        &self,
        path: &str,
        body: &Value,
        opts: &CallOpts<'_>,
    ) -> std::result::Result<Value, SiyuanError> {
        if Self::cancel_set(opts.cancel) {
            return Err(Self::aborted());
        }
        let url = format!("{}{}", self.base_url, path);
        let json_str = serde_json::to_string(body).map_err(|e| {
            let mut err = SiyuanError::new(SiyuanErrorKind::Api, "思源接口返回了无法解析的内容");
            err.detail = Some(e.to_string());
            err
        })?;
        let req = self
            .auth_headers(self.agent.post(&url))
            .set("Content-Type", "application/json");
        let resp = match req.send_string(&json_str) {
            Ok(r) => r,
            Err(e) => return Err(self.classify_ureq_error(e, opts.cancel)),
        };
        let status = resp.status();
        // 读响应体（64MB 上限防御病态大响应；宽松 UTF-8）
        let mut reader = resp.into_reader().take(DEFAULT_MAX_RESPONSE_BYTES + 1);
        let mut buf: Vec<u8> = Vec::new();
        if let Err(io_err) = reader.read_to_end(&mut buf) {
            if Self::cancel_set(opts.cancel) {
                return Err(Self::aborted());
            }
            let mut e = SiyuanError::new(
                SiyuanErrorKind::Unreachable,
                "无法连接思源服务，请检查地址与端口是否正确、思源是否已启动。",
            );
            e.detail = Some(io_err.to_string());
            return Err(e);
        }
        if buf.len() as u64 > DEFAULT_MAX_RESPONSE_BYTES {
            let mut e = SiyuanError::new(
                SiyuanErrorKind::Http,
                format!("思源接口返回内容过大（超过 {DEFAULT_MAX_RESPONSE_BYTES} 字节）"),
            );
            e.http_status = Some(status);
            return Err(e);
        }
        let text = String::from_utf8_lossy(&buf);
        let env: Value = serde_json::from_str(&text)
            .map_err(|_| SiyuanError::new(SiyuanErrorKind::Api, "思源接口返回了无法解析的内容"))?;
        let code = match env.get("code").and_then(|v| v.as_i64()) {
            Some(c) => c,
            None => {
                let mut e = SiyuanError::new(SiyuanErrorKind::Api, "思源接口返回了无法解析的内容");
                e.http_status = Some(status);
                return Err(e);
            }
        };
        if code != 0 {
            return Err(envelope_error(&env, Some(status)));
        }
        Ok(env)
    }

    /// 调用并取 data 段（形状不符按「无法解析的内容」收敛——登记偏差 3）
    fn call_data(
        &self,
        path: &str,
        body: &Value,
        opts: &CallOpts<'_>,
    ) -> std::result::Result<Value, SiyuanError> {
        let env = self.request_json(path, body, opts)?;
        Ok(env.get("data").cloned().unwrap_or(Value::Null))
    }

    // ---- 探测与连接（设计 1.13：6 步顺序，全程 SIYUAN_PROBE_TIMEOUT_MS 时限）----

    /// 连接探测：版本（公开）→ 笔记本列表（401/429）→ 版本比较 → SQL 只读探测 →
    /// flushTransaction（只读签名）→ 时区偏移。只读签名在第 4、5 步都会检查
    /// （query/sql 与 flushTransaction 都是 WritableAccess）。
    /// cancel 置位时向上抛 SiyuanError(Aborted)，由调用方按取消处理。
    pub fn probe_capabilities(
        &self,
        cancel: Option<&AtomicBool>,
    ) -> std::result::Result<SiyuanCapabilities, SiyuanError> {
        let deadline = Instant::now() + Duration::from_millis(self.probe_timeout_ms);
        let fail = |kind: ConnectionKind| SiyuanCapabilities {
            ok: false,
            kind,
            version: None,
            notebooks: Vec::new(),
            readonly: false,
            timezone_offset_minutes: None,
            timezone_probe_failed: false,
        };
        // 步间 deadline 检查（登记偏差 1：ureq 2 无逐请求超时，以全局超时 + 本检查收敛）
        let deadline_hit = || Instant::now() >= deadline;

        // 1. 版本（公开接口，无需 Token；失败 → 网络错误/超时）
        let version: String = {
            if Self::cancel_set(cancel) {
                return Err(Self::aborted());
            }
            if deadline_hit() {
                return Ok(fail(ConnectionKind::Timeout));
            }
            let data = match self.call_data("/api/system/version", &json!({}), &CallOpts { cancel, ..Default::default() }) {
                Ok(d) => d,
                Err(e) => {
                    if e.kind == SiyuanErrorKind::Aborted {
                        return Err(e);
                    }
                    return Ok(fail(probe_network_kind(&e)));
                }
            };
            match data.as_str().and_then(normalize_version) {
                Some(v) => v,
                // 返回内容不像思源（被代理劫持或异常古老版本），按无法连接处理
                None => return Ok(fail(ConnectionKind::Unreachable)),
            }
        };

        // 2. 笔记本列表（需要 Token；401 → Token 无效，429 → 限流）
        let notebooks = {
            if Self::cancel_set(cancel) {
                return Err(Self::aborted());
            }
            if deadline_hit() {
                return Ok(SiyuanCapabilities {
                    kind: ConnectionKind::Timeout,
                    version: Some(version.clone()),
                    ..fail(ConnectionKind::Timeout)
                });
            }
            match self.ls_notebooks(&CallOpts { cancel, ..Default::default() }) {
                Ok(nb) => nb,
                Err(e) => {
                    if e.kind == SiyuanErrorKind::Aborted {
                        return Err(e);
                    }
                    let kind = probe_network_kind(&e);
                    return Ok(SiyuanCapabilities { kind, version: Some(version.clone()), ..fail(kind) });
                }
            }
        };

        // 3. 版本比较（低于 MIN_VERSION → 版本过低）
        if compare_versions(&version, MIN_VERSION) < 0 {
            return Ok(SiyuanCapabilities {
                kind: ConnectionKind::VersionTooLow,
                version: Some(version.clone()),
                ..fail(ConnectionKind::VersionTooLow)
            });
        }

        // 4/5 步共用的失败归类：只读签名 → readonly；网络层 → 对应分类；
        // 其余（接口被拒、code!=0）→ SQL 不可用（发布模式等）
        let step_failure = |e: &SiyuanError| -> SiyuanCapabilities {
            let kind = if is_readonly_error(e) {
                ConnectionKind::Readonly
            } else if e.kind == SiyuanErrorKind::Timeout {
                ConnectionKind::Timeout
            } else if e.kind == SiyuanErrorKind::Unreachable {
                ConnectionKind::Unreachable
            } else {
                ConnectionKind::SqlUnavailable
            };
            let mut caps = fail(kind);
            caps.version = Some(version.clone());
            caps.notebooks = notebooks.clone();
            if is_readonly_error(e) {
                caps.readonly = true;
            }
            caps
        };

        // 4. SQL 探测（mode=readonly；只读实例在此即被拒 → readonly）
        if let Err(e) = self.sql("SELECT 1 AS probe LIMIT 1", Some(SqlMode::Readonly), cancel) {
            if e.kind == SiyuanErrorKind::Aborted {
                return Err(e);
            }
            return Ok(step_failure(&e));
        }

        // 5. flushTransaction（只读实例的第二处只读签名）
        if let Err(e) = self.flush_transaction(cancel) {
            if e.kind == SiyuanErrorKind::Aborted {
                return Err(e);
            }
            return Ok(step_failure(&e));
        }

        // 6. 时区偏移（失败不影响整体结论：退回本机时区换算，P0-17）
        let mut timezone_offset_minutes: Option<i64> = None;
        let mut timezone_probe_failed = false;
        match self.sql(TZ_SQL, Some(SqlMode::Readonly), cancel) {
            Ok(result) => {
                let row = result.rows.first();
                let utc_sec = row.and_then(|r| r.get("now_utc")).and_then(|v| v.as_f64());
                let local_raw = row.and_then(|r| r.get("now_local")).and_then(|v| v.as_str());
                let local_ms = local_raw.and_then(|s| {
                    chrono::NaiveDateTime::parse_from_str(&s.replace(' ', "T"), "%Y-%m-%dT%H:%M:%S%.f")
                        .ok()
                        .map(|dt| dt.and_utc().timestamp_millis())
                });
                match (utc_sec, local_ms) {
                    (Some(utc), Some(local)) if utc > 0.0 => {
                        timezone_offset_minutes = Some((((local as f64 / 1000.0) - utc) / 60.0).round() as i64);
                    }
                    _ => timezone_probe_failed = true,
                }
            }
            Err(e) => {
                if e.kind == SiyuanErrorKind::Aborted {
                    return Err(e);
                }
                timezone_probe_failed = true;
            }
        }

        Ok(SiyuanCapabilities {
            ok: true,
            kind: ConnectionKind::Success,
            version: Some(version),
            notebooks,
            readonly: false,
            timezone_offset_minutes,
            timezone_probe_failed,
        })
    }

    /// 探测事实 → 用户可见结果（文案逐字取自设计 1.13）
    pub fn build_connection_result(caps: &SiyuanCapabilities) -> ConnectionResult {
        let version = caps.version.clone();
        match caps.kind {
            ConnectionKind::Success => ConnectionResult {
                ok: true,
                kind: ConnectionKind::Success,
                message: format!(
                    "已连接 · 思源 {} · {} 个笔记本",
                    caps.version.as_deref().unwrap_or(""),
                    caps.notebooks.len()
                ),
                version,
                notebook_count: Some(caps.notebooks.len() as u64),
                readonly: Some(false),
                timezone_offset_minutes: caps.timezone_offset_minutes,
                timezone_note: caps
                    .timezone_probe_failed
                    .then(|| "未能探测思源所在时区，时间换算暂按本机时区处理。".to_string()),
            },
            ConnectionKind::VersionTooLow => ConnectionResult {
                ok: false,
                kind: ConnectionKind::VersionTooLow,
                message: format!(
                    "思源版本过低：当前 {}，本功能需要思源 v{MIN_VERSION} 或更高版本。请先在 NAS 上升级思源笔记，再点击「测试连接」。",
                    caps.version.as_deref().unwrap_or("")
                ),
                version,
                notebook_count: None,
                readonly: None,
                timezone_offset_minutes: None,
                timezone_note: None,
            },
            ConnectionKind::Readonly => ConnectionResult {
                ok: false,
                kind: ConnectionKind::Readonly,
                message: "已连接，但该实例为只读模式：无法推送，也无法拉取。请关闭思源的只读模式后再试。".to_string(),
                version,
                notebook_count: None,
                readonly: Some(true),
                timezone_offset_minutes: None,
                timezone_note: None,
            },
            ConnectionKind::TokenInvalid => ConnectionResult {
                ok: false,
                kind: ConnectionKind::TokenInvalid,
                message: "Token 无效：请核对思源「设置 → 关于」中的 API token 后重新填写。".to_string(),
                version: None,
                notebook_count: None,
                readonly: None,
                timezone_offset_minutes: None,
                timezone_note: None,
            },
            ConnectionKind::RateLimited => ConnectionResult {
                ok: false,
                kind: ConnectionKind::RateLimited,
                message: "认证失败次数过多：思源暂时拒绝了连接，请稍后再试。".to_string(),
                version: None,
                notebook_count: None,
                readonly: None,
                timezone_offset_minutes: None,
                timezone_note: None,
            },
            ConnectionKind::SqlUnavailable => ConnectionResult {
                ok: false,
                kind: ConnectionKind::SqlUnavailable,
                message: format!(
                    "已连接（思源 {}），但缺少同步所需的接口（发布模式下不可用）。请在普通模式下使用。",
                    caps.version.as_deref().unwrap_or("")
                ),
                version,
                notebook_count: None,
                readonly: None,
                timezone_offset_minutes: None,
                timezone_note: None,
            },
            // timeout / unreachable 共用「无法连接」文案（设计 1.13）
            ConnectionKind::Timeout | ConnectionKind::Unreachable => ConnectionResult {
                ok: false,
                kind: caps.kind,
                message: "无法连接思源：请检查地址与端口是否正确、思源是否已启动。".to_string(),
                version: None,
                notebook_count: None,
                readonly: None,
                timezone_offset_minutes: None,
                timezone_note: None,
            },
        }
    }

    // ---- 笔记本 ----

    /// 笔记本列表（已关闭/已加密在界面置灰；closed 笔记本不参与 SQL 扫描）
    pub fn ls_notebooks(&self, opts: &CallOpts<'_>) -> std::result::Result<Vec<SiyuanNotebook>, SiyuanError> {
        let data = self.call_data("/api/notebook/lsNotebooks", &json!({}), opts)?;
        let list = data.get("notebooks").and_then(|v| v.as_array()).cloned().unwrap_or_default();
        Ok(list.iter().map(to_notebook).collect())
    }

    /// 新建笔记本：仅由用户在去向选择里点「新建专用笔记本」触发（P0-07），
    /// 同步引擎与管理器不得调用。名称超 512 码点或实例只读时给出中文原因。
    pub fn create_notebook(
        &self,
        name: &str,
        opts: &CallOpts<'_>,
    ) -> std::result::Result<SiyuanNotebook, SiyuanError> {
        let trimmed = name.trim();
        if trimmed.is_empty() {
            return Err(SiyuanError::new(SiyuanErrorKind::Api, "笔记本名称不能为空"));
        }
        if trimmed.chars().count() > NOTEBOOK_NAME_MAX {
            return Err(SiyuanError::new(
                SiyuanErrorKind::Api,
                format!("笔记本名称过长：最多 {NOTEBOOK_NAME_MAX} 个字符"),
            ));
        }
        match self.call_data("/api/notebook/createNotebook", &json!({ "name": trimmed }), opts) {
            Ok(data) => {
                let nb = data.get("notebook").cloned().unwrap_or(Value::Null);
                Ok(to_notebook(&nb))
            }
            Err(e) => {
                if is_readonly_error(&e) {
                    let mut err = SiyuanError::new(
                        SiyuanErrorKind::Api,
                        "思源实例为只读模式，无法新建笔记本。请关闭思源的只读模式后再试。",
                    );
                    err.api_code = e.api_code;
                    err.api_msg = e.api_msg;
                    return Err(err);
                }
                Err(e)
            }
        }
    }

    // ---- SQL 与事务 ----

    /// SQL 查询：本应用发出的语句一律自带 LIMIT（设计 8）；结果列名为语句别名。
    /// mode 缺省 readonly（单条只读语句）；truncated=true 表示被内核 search.limit 截断。
    pub fn sql(
        &self,
        stmt: &str,
        mode: Option<SqlMode>,
        cancel: Option<&AtomicBool>,
    ) -> std::result::Result<SiyuanSqlResult, SiyuanError> {
        if stmt.trim().is_empty() {
            return Err(SiyuanError::new(SiyuanErrorKind::Api, "SQL 语句不能为空"));
        }
        let mode_str = match mode {
            Some(SqlMode::Multiple) => "multiple",
            _ => "readonly",
        };
        let env = self.request_json(
            "/api/query/sql",
            &json!({ "stmt": stmt, "mode": mode_str }),
            &CallOpts { cancel, ..Default::default() },
        )?;
        let rows = env.get("data").and_then(|v| v.as_array()).cloned().unwrap_or_default();
        Ok(SiyuanSqlResult {
            rows,
            limit: env.get("limit").and_then(|v| v.as_u64()).unwrap_or(0),
            truncated: jbool(&env, "truncated"),
        })
    }

    /// 刷新写队列：写操作后需立即 SQL 读取时先调用（设计 8；只读实例会报只读错误）
    pub fn flush_transaction(&self, cancel: Option<&AtomicBool>) -> std::result::Result<(), SiyuanError> {
        self.call_data("/api/sqlite/flushTransaction", &json!({}), &CallOpts { cancel, ..Default::default() })?;
        Ok(())
    }

    // ---- 文档写入（顺序约定见设计 1.2：createDocHistory → updateBlock →(标题变)renameDocByID → setBlockAttrs → 重读）----

    /// 以指定 ID 创建文档（v3.9.0 起可用）。documentIDConflict 表示「上次已创建」，
    /// 引擎据此幂等续跑（1.8）；apiCommitState 指明落盘状态。
    pub fn create_doc_by_parent(
        &self,
        req: &CreateDocRequest,
        opts: &CallOpts<'_>,
    ) -> std::result::Result<CreatedDocInfo, SiyuanError> {
        validate_doc_id(&req.id)?;
        let mut body = json!({
            "notebook": req.notebook,
            "parentID": req.parent_id,
            "id": req.id,
            "title": { "format": "plain", "text": req.title },
            "markdown": req.markdown,
        });
        if let Some(tags) = &req.tags {
            if !tags.is_empty() {
                body["tags"] = json!(tags);
            }
        }
        let data = self.call_data("/api/filetree/createDocByParent", &body, opts)?;
        let doc = data.get("document").filter(|v| v.is_object()).cloned().unwrap_or(Value::Null);
        Ok(CreatedDocInfo {
            id: doc.get("id").and_then(|v| v.as_str()).unwrap_or(req.id.as_str()).to_string(),
            document: DocPathInfo {
                notebook: doc.get("notebook").and_then(|v| v.as_str()).unwrap_or(req.notebook.as_str()).to_string(),
                id: doc.get("id").and_then(|v| v.as_str()).unwrap_or(req.id.as_str()).to_string(),
                parent_id: doc.get("parentID").and_then(|v| v.as_str()).map(str::to_string),
                path: jstr(&doc, "path"),
                display_path: jstr(&doc, "displayPath"),
                revision: doc.get("revision").and_then(|v| v.as_str()).map(str::to_string),
            },
        })
    }

    /// 覆盖文档正文：内核在同事务内「校验 → 删除子块 → appendInsert」，文档 ID/标题/属性不变（1.2 1）
    pub fn update_block(&self, doc_id: &str, markdown: &str, opts: &CallOpts<'_>) -> std::result::Result<(), SiyuanError> {
        validate_doc_id(doc_id)?;
        self.call_data(
            "/api/block/updateBlock",
            &json!({ "id": doc_id, "data": markdown, "dataType": "markdown" }),
            opts,
        )?;
        Ok(())
    }

    /// 重命名文档（会刷新 updated，故必须放在读取 updated 之前；笔记本根文档不得调用）
    pub fn rename_doc_by_id(&self, doc_id: &str, title: &str, opts: &CallOpts<'_>) -> std::result::Result<(), SiyuanError> {
        validate_doc_id(doc_id)?;
        self.call_data("/api/filetree/renameDocByID", &json!({ "id": doc_id, "title": title }), opts)?;
        Ok(())
    }

    /// 删除文档：内核无条件先备份进历史，备份失败即中止删除（1.2 2a，P0-12⑤ 的依据）
    pub fn remove_doc_by_id(&self, doc_id: &str, opts: &CallOpts<'_>) -> std::result::Result<(), SiyuanError> {
        validate_doc_id(doc_id)?;
        self.call_data("/api/filetree/removeDocByID", &json!({ "id": doc_id }), opts)?;
        Ok(())
    }

    /// 写块属性（custom-kb-* 身份与状态属性；不刷新 updated，1.2 5e）
    pub fn set_block_attrs(
        &self,
        doc_id: &str,
        attrs: &BTreeMap<String, String>,
        opts: &CallOpts<'_>,
    ) -> std::result::Result<(), SiyuanError> {
        validate_doc_id(doc_id)?;
        self.call_data("/api/attr/setBlockAttrs", &json!({ "id": doc_id, "attrs": attrs }), opts)?;
        Ok(())
    }

    /// 读块属性（S2 删除前复核身份用）
    pub fn get_block_attrs(&self, doc_id: &str, opts: &CallOpts<'_>) -> std::result::Result<BTreeMap<String, String>, SiyuanError> {
        validate_doc_id(doc_id)?;
        let data = self.call_data("/api/attr/getBlockAttrs", &json!({ "id": doc_id }), opts)?;
        let mut out = BTreeMap::new();
        if let Some(obj) = data.as_object() {
            for (k, v) in obj {
                if let Some(s) = v.as_str() {
                    out.insert(k.clone(), s.to_string());
                }
            }
        }
        Ok(out)
    }

    /// 导出文档为 Markdown。固定参数（设计 1.2 5d）：yfm:false、addTitle:false、
    /// headingNumber:false、refMode:2（引用按思源原样保留）。
    pub fn export_md_content(&self, doc_id: &str, opts: &CallOpts<'_>) -> std::result::Result<ExportMdResult, SiyuanError> {
        validate_doc_id(doc_id)?;
        let data = self.call_data(
            "/api/export/exportMdContent",
            &json!({ "id": doc_id, "yfm": false, "addTitle": false, "headingNumber": false, "refMode": 2 }),
            opts,
        )?;
        Ok(ExportMdResult { h_path: jstr(&data, "hPath"), content: jstr(&data, "content") })
    }

    // ---- 历史（可恢复性依据，1.7 / S1）----

    /// 覆盖前主动快照：不受周期历史开关影响（1.2 2b）
    pub fn create_doc_history(&self, doc_id: &str, opts: &CallOpts<'_>) -> std::result::Result<(), SiyuanError> {
        validate_doc_id(doc_id)?;
        self.call_data("/api/history/createDocHistory", &json!({ "id": doc_id }), opts)?;
        Ok(())
    }

    /// 按文档 ID 复核历史条数（type=3 按文档 ID 匹配；op：all/update/delete）
    pub fn count_history(&self, doc_id: &str, op: &str, opts: &CallOpts<'_>) -> std::result::Result<u64, SiyuanError> {
        let data = self.call_data(
            "/api/history/searchHistory",
            &json!({ "query": doc_id, "type": 3, "op": op, "page": 1 }),
            opts,
        )?;
        Ok(data.get("totalCount").and_then(|v| v.as_u64()).unwrap_or(0))
    }

    // ---- 资源（流式上传/下载，设计 1.11）----

    /// 上传单个资源文件：手工拼装 multipart（字段名 file[]），文件流式发送不进内存。
    /// 内核 code=0 但逐文件失败时会回报 failedFiles，此处一并检查（asset_test.go 先例）。
    pub fn upload_asset(&self, opts: UploadAssetOptions<'_>) -> std::result::Result<UploadAssetResult, SiyuanError> {
        let local_path = opts.local_path;
        let default_name = file_base_name(local_path);
        let size = std::fs::metadata(local_path)
            .map_err(|_| SiyuanError::new(SiyuanErrorKind::Api, format!("本地文件不存在或不可读：{default_name}")))?
            .len();
        let name = sanitize_file_name(opts.file_name.unwrap_or(&default_name));
        let boundary = {
            use rand::RngCore;
            let mut bytes = [0u8; 12];
            rand::thread_rng().fill_bytes(&mut bytes);
            bytes.iter().map(|b| format!("{b:02x}")).collect::<String>()
        };
        let header = format!(
            "--{boundary}\r\nContent-Disposition: form-data; name=\"file[]\"; filename=\"{name}\"\r\nContent-Type: application/octet-stream\r\n\r\n"
        )
        .into_bytes();
        let footer = format!("\r\n--{boundary}--\r\n").into_bytes();
        let cancel = opts.cancel;
        if Self::cancel_set(cancel.as_deref()) {
            return Err(Self::aborted());
        }

        let file = File::open(local_path)
            .map_err(|_| SiyuanError::new(SiyuanErrorKind::Api, format!("本地文件不存在或不可读：{default_name}")))?;
        let total = header.len() as u64 + size + footer.len() as u64;
        let body = UploadBodyReader {
            stage: 0,
            header: Cursor::new(header),
            file,
            footer: Cursor::new(footer),
            written: 0,
            total,
            cancel: cancel.clone(),
            on_progress: opts.on_progress,
        };

        let url = format!("{}/api/asset/upload", self.base_url);
        let content_type = format!("multipart/form-data; boundary={boundary}");
        let req = self
            .auth_headers(self.agent.post(&url))
            .set("Content-Type", &content_type)
            .set("Content-Length", &total.to_string());
        let resp = match req.send(body) {
            Ok(r) => r,
            Err(e) => {
                if Self::cancel_set(cancel.as_deref()) {
                    return Err(Self::aborted());
                }
                return Err(self.classify_ureq_error(e, cancel.as_deref()));
            }
        };
        let status = resp.status();
        if status != 200 {
            let mut e = SiyuanError::new(http_kind_for(status), http_status_message(status));
            e.http_status = Some(status);
            return Err(e);
        }
        let mut buf: Vec<u8> = Vec::new();
        resp.into_reader()
            .take(DEFAULT_MAX_RESPONSE_BYTES + 1)
            .read_to_end(&mut buf)
            .map_err(|io_err| SiyuanError::new(SiyuanErrorKind::Unreachable, io_err.to_string()))?;
        let text = String::from_utf8_lossy(&buf);
        let env: Value = serde_json::from_str(&text)
            .map_err(|_| SiyuanError::new(SiyuanErrorKind::Api, "思源接口返回了无法解析的内容"))?;
        if env.get("code").and_then(|v| v.as_i64()) != Some(0) {
            return Err(envelope_error(&env, Some(status)));
        }
        let data = env.get("data").cloned().unwrap_or(Value::Null);
        if let Some(succ) = data.get("succFiles").and_then(|v| v.as_array()).and_then(|a| a.first()) {
            let path = jstr(succ, "path");
            if !path.is_empty() {
                return Ok(UploadAssetResult {
                    path,
                    name: succ.get("name").and_then(|v| v.as_str()).unwrap_or(name.as_str()).to_string(),
                    index: succ.get("index").and_then(|v| v.as_u64()).unwrap_or(0),
                });
            }
        }
        // code 0 但单文件失败：不能只看外层 code
        let failed_name = data
            .get("failedFiles")
            .and_then(|v| v.as_array())
            .and_then(|a| a.first())
            .map(|f| jstr(f, "name"))
            .unwrap_or(name);
        let mut e = SiyuanError::new(SiyuanErrorKind::Api, format!("资源上传失败：{failed_name}"));
        e.http_status = Some(status);
        e.api_code = env.get("code").and_then(|v| v.as_i64());
        e.api_msg = env.get("msg").and_then(|v| v.as_str()).map(str::to_string);
        Err(e)
    }

    /// 下载思源资源到本地（remote_path 为工作空间相对路径，如 /assets/20261213/xxx.png，
    /// 原样透传内核返回的路径）。流式落盘：临时文件 + 改名，失败/取消不留半截文件。
    pub fn download_file(
        &self,
        remote_path: &str,
        local_path: &Path,
        opts: &DownloadFileOptions,
    ) -> std::result::Result<(), SiyuanError> {
        if Self::cancel_set(opts.cancel.as_deref()) {
            return Err(Self::aborted());
        }
        let url = format!("{}/api/file/getFile", self.base_url);
        let req = self.auth_headers(self.agent.post(&url)).set("Content-Type", "application/json");
        let resp = match req.send_string(&json!({ "path": remote_path }).to_string()) {
            Ok(r) => r,
            Err(e) => {
                if Self::cancel_set(opts.cancel.as_deref()) {
                    return Err(Self::aborted());
                }
                return Err(self.classify_ureq_error(e, opts.cancel.as_deref()));
            }
        };
        let status = resp.status();
        if status != 200 {
            let mut e = SiyuanError::new(http_kind_for(status), http_status_message(status));
            e.http_status = Some(status);
            return Err(e);
        }
        let total = resp
            .header("content-length")
            .and_then(|s| s.parse::<u64>().ok())
            .filter(|t| *t > 0)
            .unwrap_or(0);
        let tmp_path = format!("{}.{}.tmp", local_path.display(), std::process::id());
        let result = self.stream_to_file(resp, &tmp_path, total, opts);
        match result {
            Ok(()) => {
                // 双保险：取消与流结束竞态时，以取消信号为准（流可能恰好结束而未报错）
                if Self::cancel_set(opts.cancel.as_deref()) {
                    let _ = std::fs::remove_file(&tmp_path);
                    return Err(Self::aborted());
                }
                std::fs::rename(&tmp_path, local_path).map_err(|e| {
                    SiyuanError::new(SiyuanErrorKind::Http, format!("写入本地文件失败：{e}"))
                })?;
                Ok(())
            }
            Err(e) => {
                let _ = std::fs::remove_file(&tmp_path);
                if Self::cancel_set(opts.cancel.as_deref()) {
                    return Err(Self::aborted());
                }
                Err(e)
            }
        }
    }

    fn stream_to_file(
        &self,
        resp: ureq::Response,
        tmp_path: &str,
        total: u64,
        opts: &DownloadFileOptions,
    ) -> std::result::Result<(), SiyuanError> {
        if let Some(parent) = Path::new(tmp_path).parent() {
            let _ = std::fs::create_dir_all(parent);
        }
        let mut out = File::create(tmp_path)
            .map_err(|e| SiyuanError::new(SiyuanErrorKind::Http, format!("写入本地文件失败：{e}")))?;
        let mut reader = resp.into_reader();
        let mut buf = vec![0u8; 64 * 1024];
        let mut written: u64 = 0;
        loop {
            if Self::cancel_set(opts.cancel.as_deref()) {
                return Err(Self::aborted());
            }
            match reader.read(&mut buf) {
                Ok(0) => break,
                Ok(n) => {
                    out.write_all(&buf[..n])
                        .map_err(|e| SiyuanError::new(SiyuanErrorKind::Http, format!("写入本地文件失败：{e}")))?;
                    written += n as u64;
                    if let Some(p) = &opts.on_progress {
                        p(written, total);
                    }
                }
                Err(e) => {
                    if Self::cancel_set(opts.cancel.as_deref()) {
                        return Err(Self::aborted());
                    }
                    return Err(SiyuanError::new(SiyuanErrorKind::Unreachable, e.to_string()));
                }
            }
        }
        Ok(())
    }
}

/// 上传流：header → 文件（带进度与取消检查）→ footer
struct UploadBodyReader {
    stage: u8,
    header: Cursor<Vec<u8>>,
    file: File,
    footer: Cursor<Vec<u8>>,
    written: u64,
    total: u64,
    cancel: Option<Arc<AtomicBool>>,
    on_progress: Option<Arc<dyn Fn(u64, u64) + Send + Sync>>,
}

impl Read for UploadBodyReader {
    fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
        loop {
            match self.stage {
                0 => {
                    let n = self.header.read(buf)?;
                    if n > 0 {
                        return Ok(n);
                    }
                    self.stage = 1;
                }
                1 => {
                    if self.cancel.as_deref().map(|c| c.load(Ordering::Relaxed)).unwrap_or(false) {
                        return Err(io::Error::new(io::ErrorKind::Other, "请求已取消"));
                    }
                    let n = self.file.read(buf)?;
                    if n > 0 {
                        self.written += n as u64;
                        if let Some(p) = &self.on_progress {
                            p(self.written, self.total);
                        }
                        return Ok(n);
                    }
                    self.stage = 2;
                }
                _ => {
                    let n = self.footer.read(buf)?;
                    if n > 0 {
                        return Ok(n);
                    }
                    return Ok(0);
                }
            }
        }
    }
}