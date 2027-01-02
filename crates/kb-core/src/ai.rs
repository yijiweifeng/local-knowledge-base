//! C95/C96 AI 问答纯函数面（Electron src/shared/ai-sse.ts + ai-answer.ts + ai-key.ts 移植）。
//!
//! 零 DOM 零网络纯函数：SSE 行缓冲状态机 + 错误三分类 + RAG top-k 上下文 + 来源引用格式化
//! + 密钥脱敏/补丁三分支。真实 fetch 编排归 src-tauri ai_client（Electron main/ai-client.ts
//! 同构）；测试面 24 例移植自 ai-sse.test（12）+ ai-answer.test（12）。
//!
//! AiSseParser 状态机口径（OpenAI 兼容端点 SSE）：
//! - 增量缓冲：跨 chunk 半帧累积（字节边界透明）；
//! - 帧终止 = 空行（\n\n 或 \r\n\r\n——CRLF 跨平台兼容，\r 剥除）；
//! - data 多行以 \n 连接（SSE 规范）；字段值单导前空格剥除；
//! - event 字段可选透出（错误帧承载面）；注释行（: 前缀）丢弃；id/retry/未知字段跳过；
//! - data 值 [DONE] → done 事件（流终止哨兵）。

use serde::Serialize;

use crate::types::SearchHit;

// ---- 常量（shared/constants.ts 同值）----

/// RAG 检索 top-k 缺省（buildAiContext 钳制 [1,20] 下界缺省值）。
pub const AI_RAG_TOP_K: i64 = 5;
/// 问题字数上限（码点口径——超限 VALIDATION 前置披露）。
pub const AI_MAX_QUESTION_CHARS: usize = 2000;
/// 首字节超时毫秒（ureq read_timeout 承载——偏差登记：任意读间隔超限即触发，非仅首字节）。
pub const AI_FIRST_BYTE_TIMEOUT_MS: u64 = 30_000;

// ---- SSE 自解析 ----

/// SSE 事件（feed 产出单元——普通帧携 data；错误帧携 event+data；终止哨兵帧 done=true）。
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct AiSseEvent {
    /// data 字段值（多行 data 以 \n 连接；[DONE] 哨兵帧不携）。
    pub data: Option<String>,
    /// event 字段值（可选透出——错误帧承载面）。
    pub event: Option<String>,
    /// data 值 [DONE] → true（流终止标记——消费端据此收尾流式渲染）。
    pub done: bool,
}

/// SSE 行缓冲解析器（增量状态机——每实例独立缓冲，零状态泄漏；feed 可任意切分喂入）。
#[derive(Debug, Default)]
pub struct AiSseParser {
    /// 未达帧终止的残余缓冲（半帧累积面——跨 chunk 拼接）。
    buffer: String,
    /// 当前帧 data 行缓冲（多行以 \n 连接——帧终止时派发并清空）。
    data_lines: Vec<String>,
    /// 当前帧 event 字段值（帧终止时随派发消费并清零——帧语义隔离）。
    event_value: Option<String>,
}

impl AiSseParser {
    pub fn new() -> Self {
        Self::default()
    }

    /// 喂入一个 chunk（解码文本或任意字符串片段）：返回本次新合成完成的事件数组
    /// （半帧保持零事件——不得发半帧；空输入幂等零事件）。
    pub fn feed(&mut self, chunk: &str) -> Vec<AiSseEvent> {
        self.buffer.push_str(chunk);
        let mut events: Vec<AiSseEvent> = Vec::new();
        // 完整行提取：\n 为行终止（CRLF 纪律——\r 尾随剥除）
        while let Some(idx) = self.buffer.find('\n') {
            let mut line = self.buffer[..idx].to_string();
            self.buffer.drain(..=idx);
            if line.ends_with('\r') {
                line.pop();
            }
            if line.is_empty() {
                // 帧终止（空行）：data 缓冲非空才派发（SSE 规范——event-only 空帧零派发）
                if !self.data_lines.is_empty() {
                    let data = self.data_lines.join("\n");
                    if data == "[DONE]" {
                        events.push(AiSseEvent { data: None, event: None, done: true });
                    } else {
                        events.push(AiSseEvent { data: Some(data), event: self.event_value.take(), done: false });
                    }
                    self.data_lines.clear();
                    self.event_value = None;
                } else {
                    self.event_value = None; // 空帧：event 残留清零（帧间语义隔离）
                }
                continue;
            }
            if line.starts_with(':') {
                continue; // 注释行（心跳保活噪声免疫——SSE 注释语义）
            }
            let (field, value) = match line.find(':') {
                Some(colon) => (&line[..colon], &line[colon + 1..]),
                None => (line.as_str(), ""),
            };
            let value = value.strip_prefix(' ').unwrap_or(value); // 单导前空格剥除（SSE 规范）
            if field == "data" {
                self.data_lines.push(value.to_string());
            } else if field == "event" {
                self.event_value = Some(value.to_string());
            }
            // id/retry/未知字段：跳过（非 data 行跳过纪律）
        }
        events
    }
}

// ---- 错误三分类 + 取消语义 ----

/// AI 错误分类五值（kebab-case 序列化——invalid-key 与 TS 契约同形）。
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum AiErrorKind {
    /// 端点不可达（网络层失败/服务端不可用族——离线降级引导态数据面）。
    Unreachable,
    /// 密钥无效（401/403 族——修键面）。
    InvalidKey,
    /// 请求超时（首字节超时族——ureq 口径：任意读间隔超限）。
    Timeout,
    /// 用户取消（非错误态——EARS「可取消」取消语义数据面）。
    Aborted,
    /// 兜底档（披露面口径）。
    Unknown,
}

/// 错误分类输入（实现面观测形态——网络层失败/HTTP 状态码/超时/中止四观测族）。
#[derive(Debug, Clone, Copy)]
pub enum AiErrorInput {
    /// fetch 网络异常（TypeError/ENOTFOUND/ECONNREFUSED 族）。
    Network,
    /// 非 2xx 响应（携带状态码——401/403 → invalid-key 族判别）。
    HttpStatus(u16),
    /// 首字节超时/读超时。
    Timeout,
    /// 用户取消中止。
    Abort,
}

/// 错误分类映射（纯函数——五输入互斥各归其位）：
/// network → unreachable；401/403 → invalid-key；其余 status → unreachable（服务端不可用族）；
/// timeout → timeout；abort → aborted（用户动作非错误）。
pub fn classify_ai_error(input: &AiErrorInput) -> AiErrorKind {
    match input {
        AiErrorInput::Network => AiErrorKind::Unreachable,
        AiErrorInput::HttpStatus(status) => {
            if *status == 401 || *status == 403 {
                AiErrorKind::InvalidKey
            } else {
                AiErrorKind::Unreachable
            }
        }
        AiErrorInput::Timeout => AiErrorKind::Timeout,
        AiErrorInput::Abort => AiErrorKind::Aborted,
    }
}

/// 可重试性判定（重试按钮数据面）：unreachable/timeout → true；
/// invalid-key/aborted/unknown → false。同输入恒同输出——纯函数零随机纪律。
pub fn is_ai_error_retryable(kind: &AiErrorKind) -> bool {
    matches!(kind, AiErrorKind::Unreachable | AiErrorKind::Timeout)
}

// ---- 来源引用 + RAG 上下文 ----

/// 引用源条目（format_ai_citations 输入——noteId/title 双键）。
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AiCitationSource {
    pub note_id: String,
    pub title: String,
}

/// 引用条目（输出形状锁——键集恰 [noteId, title]：点击定位锚定数据面）。
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AiCitationItem {
    pub note_id: String,
    pub title: String,
}

/// 引用列表视图（非空：items 计数等式 + empty=false + hint=null；空：items=[] +
/// empty=true + hint=EARS 逐字文案）。
#[derive(Debug, Clone, Serialize)]
pub struct AiCitationList {
    pub items: Vec<AiCitationItem>,
    pub empty: bool,
    pub hint: Option<String>,
}

/// 来源引用格式化（禁编造计数等式 + 空源明示文案——EARS C95 逐字）。
pub fn format_ai_citations(sources: &[AiCitationSource]) -> AiCitationList {
    if sources.is_empty() {
        // 空源明示：零条目不得以空壳条目充数——hint 文案逐字
        AiCitationList { items: Vec::new(), empty: true, hint: Some("未检索到库内来源".into()) }
    } else {
        // 非空：计数等式（输入 N → 输出 N）+ 双键透传（零虚构 noteId——输出可导性自证）
        AiCitationList {
            items: sources
                .iter()
                .map(|s| AiCitationItem { note_id: s.note_id.clone(), title: s.title.clone() })
                .collect(),
            empty: false,
            hint: None,
        }
    }
}

/// RAG 上下文（build_ai_context 产出——question 透传 + hits 原序截断）。
#[derive(Debug, Clone)]
pub struct AiContext {
    pub question: String,
    pub hits: Vec<SearchHit>,
}

/// RAG top-k 上下文构建（检索管线复用同源——倒排 top-k 既有面零重排零再过滤）。
/// top_k 缺省 AI_RAG_TOP_K=5；钳制 [1,20]（min(max(k,1),20)——有符号入参钉负值钳 1 口径）。
pub fn build_ai_context(question: &str, hits: &[SearchHit], top_k: Option<i64>) -> AiContext {
    let clamped = top_k.unwrap_or(AI_RAG_TOP_K).clamp(1, 20) as usize;
    AiContext { question: question.to_string(), hits: hits.iter().take(clamped).cloned().collect() }
}

// ---- 密钥安全面 ----

/// 脱敏公开面（apiKey 恒空串 + hasKey 布尔——真实值仅存主进程密钥链；渲染层接口面零残留）。
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AiPublicCore {
    pub enabled: bool,
    pub base_url: String,
    pub model: String,
    /// 恒空串（脱敏不变量——任何携带路径即破坏）。
    pub api_key: &'static str,
    /// 真实值非空（存在性布尔披露——「未配置」引导态判据源）。
    pub has_key: bool,
}

/// 脱敏公开面派生（enabled ?? false / baseUrl ?? '' / model ?? '' 归一由调用方完成——
/// Rust 侧 Option 解包在 lib.rs to_public 已做，本函数收已解包值）。
pub fn to_ai_config_public(enabled: bool, base_url: &str, model: &str, api_key: &str) -> AiPublicCore {
    AiPublicCore {
        enabled,
        base_url: base_url.to_string(),
        model: model.to_string(),
        api_key: "",
        has_key: !api_key.is_empty(),
    }
}

/// 密钥补丁三分支解析（思源 Token 同款语义族）：
/// patch None → 保持现值 current（省略=保持）；Some('') → 清除（空串=清除语义）；
/// Some(非空) → 替换（主进程密钥链入参）。
pub fn resolve_ai_key_patch(current: &str, patch: Option<&str>) -> String {
    match patch {
        None => current.to_string(),
        Some(p) => p.to_string(),
    }
}

