//! C95/C96 AI 问答编排面（Electron src/main/ai-client.ts 移植；阶段 4 批 7a）。
//!
//! 层级纪律承用（ADR-004）：HTTP 请求发生于主进程（Rust 侧）——渲染层永不见真实密钥
//! （密钥链 = 会话内存 AiKeyState，note_keys 先例同口径；**偏差登记**：Electron safeStorage
//! DPAPI 加密持久化 vs Rust 会话内存——重启后需重输，keyDegraded=true 诚实披露）。
//!
//! 编排链：校验闸（VALIDATION 中文）→ 受理即返回 → 后台线程编排（检索 RAG + 标题补全 +
//! 选中全文 → sources 流首 → ureq POST + SSE 行读 → delta/done/error 推送 ai-stream）。
//!
//! 取消/超时口径（**偏差登记**——ureq 同步 HTTP vs Electron fetch+AbortController）：
//! - 取消 = AtomicBool 标志，读行间检查（阻塞读不可即时中断——取消生效延迟 ≤ 当前读块）；
//! - 超时 = read_timeout(30s) 逐读间隔上限（Electron 仅首字节 30s——首块到达后清定时器；
//!   Rust 口径任意读间隔超限即 timeout，文案承用「首字节超时」逐字）；
//! - 超时判别 = 错误源链 io TimedOut 或消息含 "timed out"（ureq 2.12 无专用 Timeout ErrorKind）。
//!
//! 错误映射五 kind（classifyAiError 消费——aborted 用户动作非错误）；提示词逐字移植
//! （知识库助手纪律 + 选区处理纪律 + 动作指令模板词族）。
//!
//! 测试面：校验闸中文文案 + 假 SSE 服务器（127.0.0.1 随机端口）全链路（sources/delta/done/
//! 取消 aborted/401 invalid-key/不可达）+ 提示词拼装体断言；零真实外网。

use std::collections::HashMap;
use std::io::{BufRead, BufReader};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Duration;

use kb_core::ai::{
    classify_ai_error, AiErrorInput, AiErrorKind, AiSseParser, AI_FIRST_BYTE_TIMEOUT_MS, AI_MAX_QUESTION_CHARS,
    AI_RAG_TOP_K,
};
use kb_core::error::CoreError;
use kb_core::tokenizer::tokenize;
use serde::{Deserialize, Serialize};

// ---- 载荷（shared/ipc.ts AiAskPayload/AiCancelPayload 同形）----

#[derive(Debug, Clone, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct AiAskPayload {
    pub request_id: String,
    #[serde(default)]
    pub question: String,
    #[serde(default)]
    pub mode: String,
    #[serde(default)]
    pub note_ids: Option<Vec<String>>,
    #[serde(default)]
    pub selection_text: Option<String>,
    #[serde(default)]
    pub action_type: Option<String>,
    #[serde(default)]
    pub instruction: Option<String>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AiCancelPayload {
    pub request_id: String,
}

/// 受理信封载荷（IpcResult<{requestId}>）。
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AiAskAck {
    pub request_id: String,
}

// ---- 流事件（ai:stream 推送载荷——AiStreamEvent 同形；渲染层按 requestId 路由）----

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AiSourceRef {
    pub id: String,
    pub title: String,
    /// 命中片段（snippet 级——显式选中笔记无片段 → 微行缺席诚实退化）。
    #[serde(skip_serializing_if = "Option::is_none")]
    pub snippet: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
pub struct AiErrorBody {
    pub kind: AiErrorKind,
    pub message: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AiStreamEvent {
    pub request_id: String,
    /// 来源清单（流首一次性——chat 路径；空数组 = 「未检索到库内来源」明示数据面）。
    #[serde(skip_serializing_if = "Option::is_none")]
    pub sources: Option<Vec<AiSourceRef>>,
    /// 增量文本（delta 累积——流式渲染渐进呈现）。
    #[serde(skip_serializing_if = "Option::is_none")]
    pub delta: Option<String>,
    /// 终态标记（done=true——[DONE] 哨兵/流自然结束 graceful 收尾）。
    #[serde(skip_serializing_if = "Option::is_none")]
    pub done: Option<bool>,
    /// 错误面（AiErrorKind 五分类——aborted = 用户动作非错误取消语义）。
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<AiErrorBody>,
}

impl AiStreamEvent {
    fn sources(request_id: &str, sources: Vec<AiSourceRef>) -> Self {
        Self { request_id: request_id.into(), sources: Some(sources), delta: None, done: None, error: None }
    }
    fn delta(request_id: &str, delta: &str) -> Self {
        Self { request_id: request_id.into(), sources: None, delta: Some(delta.into()), done: None, error: None }
    }
    fn done(request_id: &str) -> Self {
        Self { request_id: request_id.into(), sources: None, delta: None, done: Some(true), error: None }
    }
    fn error(request_id: &str, kind: AiErrorKind, message: &str) -> Self {
        Self {
            request_id: request_id.into(),
            sources: None,
            delta: None,
            done: None,
            error: Some(AiErrorBody { kind, message: message.into() }),
        }
    }
}

// ---- 依赖注入面（AiClientDeps 结构收窄——BulkManager/SiyuanManager deps 注入先例同族）----

/// 配置切片（ai 段启用态/端点/模型判据源——getter 口径防陈旧引用）。
#[derive(Debug, Clone)]
pub struct AiConfigSlice {
    pub enabled: bool,
    pub base_url: String,
    pub model: String,
}

pub struct AiClientDeps {
    /// 当前配置（始终最近一次成功保存值）。
    pub get_config: Arc<dyn Fn() -> AiConfigSlice + Send + Sync>,
    /// 检索面（SearchService.search 结构收窄——倒排 top-k 复用）。
    pub search: Arc<dyn Fn(&str, usize) -> Result<Vec<kb_core::types::SearchHit>, String> + Send + Sync>,
    /// 笔记读取面（NoteService.read 结构收窄——标题补全 k≤5 低频 + 选中全文消费）。
    pub read_note: Arc<dyn Fn(&str) -> Result<kb_core::types::Note, String> + Send + Sync>,
    /// 密钥面（会话内存密钥链——load 现值；降级披露恒 true 归 to_public 面）。
    pub key_load: Arc<dyn Fn() -> String + Send + Sync>,
    /// 流事件推送（broadcastAiStream 注入——ai-stream 推送频道）。
    pub push: Arc<dyn Fn(AiStreamEvent) + Send + Sync>,
}

/// 会话密钥状态（Tauri manage 载体——Arc 共享给 deps 闭包与命令层；note_keys 同口径）。
#[derive(Clone)]
pub struct AiKeyState(pub Arc<Mutex<String>>);

// ---- 显式选中笔记全文块 ----

struct SelectedNoteBlock {
    id: String,
    title: String,
    body: String,
}

// ---- 在途请求面 ----

/// 在途条目清理守卫（完成/取消/异常即清理——finally 语义承载，含 panic 路径）。
struct InFlightGuard {
    map: Arc<Mutex<HashMap<String, Arc<AtomicBool>>>>,
    id: String,
}

impl Drop for InFlightGuard {
    fn drop(&mut self) {
        self.map.lock().unwrap().remove(&self.id);
    }
}

pub struct AiClient {
    deps: Arc<AiClientDeps>,
    /// 在途请求面（requestId 多路复用——完成/取消/异常即清理）。
    in_flight: Arc<Mutex<HashMap<String, Arc<AtomicBool>>>>,
}

impl AiClient {
    pub fn new(deps: AiClientDeps) -> Self {
        Self { deps: Arc::new(deps), in_flight: Arc::new(Mutex::new(HashMap::new())) }
    }

    /// 提问受理（ai:ask 入口）：校验闸 → 受理成功返回 requestId → 后台线程编排启动。
    /// 校验闸（VALIDATION 中文——引导态数据面）：ai 段已启用且端点配置齐备 + 模式分支校验
    /// （chat=question 非空/码点上限；selection=选区三面）+ requestId 唯一防御。
    pub fn ask(&self, payload: AiAskPayload) -> Result<String, CoreError> {
        let cfg = (self.deps.get_config)();
        let base_url = cfg.base_url.trim();
        let model = cfg.model.trim();
        if !cfg.enabled || base_url.is_empty() || model.is_empty() {
            return Err(CoreError::Validation("AI 端点未配置或不可用".into()));
        }
        let question = payload.question.trim().to_string();
        if payload.mode == "selection" {
            validate_selection_payload(&payload)?;
        } else {
            if question.is_empty() {
                return Err(CoreError::Validation("问题内容不能为空".into()));
            }
            if question.chars().count() > AI_MAX_QUESTION_CHARS {
                return Err(CoreError::Validation(format!(
                    "问题过长（上限 {} 字），请精简后重试",
                    AI_MAX_QUESTION_CHARS
                )));
            }
        }
        let cancel = Arc::new(AtomicBool::new(false));
        {
            let mut inflight = self.in_flight.lock().unwrap();
            if inflight.contains_key(&payload.request_id) {
                return Err(CoreError::Validation("重复的请求标识".into())); // 防御面（渲染层 randomUUID 天然唯一）
            }
            inflight.insert(payload.request_id.clone(), cancel.clone());
        }
        // 受理后启动编排（后台线程——异常兜底推 error 面，不破坏受理信封语义）
        let deps = self.deps.clone();
        let map = self.in_flight.clone();
        let rid = payload.request_id.clone();
        match std::thread::Builder::new().name(format!("ai-{rid}")).spawn(move || {
            run(deps, payload, question, cancel, map);
        }) {
            Ok(_) => {}
            Err(e) => {
                self.in_flight.lock().unwrap().remove(&rid);
                return Err(CoreError::Internal(format!("AI 请求线程启动失败: {e}")));
            }
        }
        Ok(rid)
    }

    /// 中止流（ai:cancel 入口——幂等：重复 cancel no-op；标志置位 + 在途面清理）。
    pub fn cancel(&self, request_id: &str) {
        let mut inflight = self.in_flight.lock().unwrap();
        if let Some(flag) = inflight.remove(request_id) {
            flag.store(true, Ordering::SeqCst);
        }
    }

    /// 应用退出全量中止（RunEvent::Exit 调用——取消信号全链承载坑 #7）。
    pub fn abort_all(&self) {
        let mut inflight = self.in_flight.lock().unwrap();
        for flag in inflight.values() {
            flag.store(true, Ordering::SeqCst);
        }
        inflight.clear();
    }
}

// ---- 编排主体 ----

/// 编排失败形态（映射面消费——终态必达：done/error 恰好一次）。
enum RunFail {
    /// HTTP 非 2xx（状态码承载明细 message）。
    Http(u16),
    /// 传输层错误（网络不可达/超时族——timed_out 判别标志）。
    Net { message: String, timed_out: bool },
    /// 前置组装失败（检索失败族——unknown 兜底档）。
    Assemble(String),
}

fn run(
    deps: Arc<AiClientDeps>,
    payload: AiAskPayload,
    question: String,
    cancel: Arc<AtomicBool>,
    map: Arc<Mutex<HashMap<String, Arc<AtomicBool>>>>,
) {
    let _guard = InFlightGuard { map, id: payload.request_id.clone() };
    let rid = payload.request_id.clone();
    let push = |event: AiStreamEvent| (deps.push)(event);
    let is_selection = payload.mode == "selection";
    let cfg = (deps.get_config)();
    let base_url = cfg.base_url.trim().to_string();
    let model = cfg.model.trim().to_string();
    let outcome = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
        // ---- 0. 模式分支拼装面（selection 零检索零 sources——chat 路径步骤序保持）----
        let request_body = if is_selection {
            serde_json::to_string(&serde_json::json!({
                "model": model,
                "messages": build_selection_messages(&payload),
                "stream": true
            }))
            .map_err(|e| RunFail::Assemble(e.to_string()))?
        } else {
            // ---- 1. 检索编排（倒排 top-k 复用——发送面最小化：snippet 级自动命中）----
            let tokens = tokenize(&question);
            let query = tokens.join(" ");
            let hits = if query.is_empty() {
                Vec::new()
            } else {
                (deps.search)(&query, AI_RAG_TOP_K as usize).map_err(RunFail::Assemble)?
            };
            let ctx = kb_core::ai::build_ai_context(&question, &hits, None);
            // ---- 2. 标题补全（read 批量 k≤5 低频可接受；失败回落 id 诚实退化）----
            let mut titles: HashMap<String, String> = HashMap::new();
            for hit in &ctx.hits {
                match (deps.read_note)(&hit.id) {
                    Ok(note) => {
                        titles.insert(hit.id.clone(), note.meta.title.clone());
                    }
                    Err(_) => {
                        titles.insert(hit.id.clone(), hit.id.clone());
                    }
                }
            }
            // ---- 3. 显式选中笔记全文面（noteIds——用户选中内容字面兑现；best-effort 缺篇跳过）----
            let mut selected: Vec<SelectedNoteBlock> = Vec::new();
            for id in payload.note_ids.as_deref().unwrap_or(&[]) {
                if let Ok(note) = (deps.read_note)(id) {
                    selected.push(SelectedNoteBlock { id: id.clone(), title: note.meta.title.clone(), body: note.body.clone() });
                }
            }
            // ---- 4. 流首 sources 推送（检索命中 + 显式选中清单；空数组 = 空源明示数据面）----
            let sources: Vec<AiSourceRef> = ctx
                .hits
                .iter()
                .map(|hit| AiSourceRef {
                    id: hit.id.clone(),
                    title: titles.get(&hit.id).cloned().unwrap_or_else(|| hit.id.clone()),
                    snippet: Some(hit.snippet.clone()),
                })
                .chain(selected.iter().map(|n| AiSourceRef { id: n.id.clone(), title: n.title.clone(), snippet: None }))
                .collect();
            push(AiStreamEvent::sources(&rid, sources));
            serde_json::to_string(&serde_json::json!({
                "model": model,
                "messages": [
                    { "role": "system", "content": build_system_prompt(&ctx, &titles, &selected) },
                    { "role": "user", "content": question }
                ],
                "stream": true
            }))
            .map_err(|e| RunFail::Assemble(e.to_string()))?
        };
        // ---- 5. 密钥取用（会话内存密钥链；降级披露恒 true 归公开面）----
        let key = (deps.key_load)();
        // ---- 6. 请求组装（OpenAI 兼容端点拼接规则：baseUrl 去尾斜杠 + /chat/completions）----
        let url = format!("{}/chat/completions", base_url.trim_end_matches('/'));
        // 超时口径（偏差登记）：connect 30s + 逐读间隔 30s（ureq Agent 面；Electron 首字节
        // 30s 后清定时器——Rust 口径任意读块超限即 timeout，文案承用首字节超时逐字）
        let agent = ureq::AgentBuilder::new()
            .timeout_connect(Duration::from_millis(AI_FIRST_BYTE_TIMEOUT_MS))
            .timeout_read(Duration::from_millis(AI_FIRST_BYTE_TIMEOUT_MS))
            .build();
        let mut req = agent.post(&url).set("Content-Type", "application/json");
        if !key.is_empty() {
            req = req.set("Authorization", &format!("Bearer {key}")); // 本地无密钥端点兼容面
        }
        // ---- 7. 发送（ureq 同步——超时口径偏差登记见模块头注）----
        let resp = match req.send_string(&request_body) {
            Ok(r) => r,
            Err(ureq::Error::Status(code, _)) => return Err(RunFail::Http(code)),
            Err(ureq::Error::Transport(t)) => {
                return Err(RunFail::Net { message: t.to_string(), timed_out: is_transport_timeout(&t) })
            }
        };
        // ---- 8. SSE 自解析（行读 + AiSseParser 缓冲；取消标志读行间检查）----
        let mut reader = BufReader::new(resp.into_reader());
        let mut parser = AiSseParser::new();
        let mut line = String::new();
        loop {
            if cancel.load(Ordering::SeqCst) {
                push(AiStreamEvent::error(&rid, AiErrorKind::Aborted, "已停止生成"));
                return Ok(());
            }
            line.clear();
            let n = reader.read_line(&mut line).map_err(|e| RunFail::Net {
                message: e.to_string(),
                timed_out: e.kind() == std::io::ErrorKind::TimedOut || e.to_string().contains("timed out"),
            })?;
            // 读返回后复查（阻塞期间取消到达——取消优先于后续帧处理）
            if cancel.load(Ordering::SeqCst) {
                push(AiStreamEvent::error(&rid, AiErrorKind::Aborted, "已停止生成"));
                return Ok(());
            }
            if n == 0 {
                break; // 流自然结束（EOF graceful 收尾——终态必达）
            }
            for event in parser.feed(&line) {
                if event.done {
                    push(AiStreamEvent::done(&rid)); // [DONE] 哨兵终止
                    return Ok(());
                }
                let Some(data) = event.data else { continue };
                // OpenAI 兼容增量提取：choices[0].delta.content；解析失败行跳过不中断（容错纪律）
                if let Ok(value) = serde_json::from_str::<serde_json::Value>(&data) {
                    if let Some(content) = value
                        .get("choices")
                        .and_then(|c| c.get(0))
                        .and_then(|d| d.get("delta"))
                        .and_then(|delta| delta.get("content"))
                        .and_then(|c| c.as_str())
                    {
                        if !content.is_empty() {
                            push(AiStreamEvent::delta(&rid, content));
                        }
                    }
                }
            }
        }
        // 流自然结束（无 [DONE] 哨兵——graceful 收尾终态必达）
        push(AiStreamEvent::done(&rid));
        Ok(())
    }));
    // panic 兜底（终态必达——线程异常落 unknown 兜底档；guard 经 unwinding 已清理在途面）
    let result: Result<(), RunFail> = match outcome {
        Ok(inner) => inner,
        Err(p) => Err(RunFail::Assemble(panic_message(&p))),
    };
    if let Err(fail) = result {
        // ---- 9. 错误映射（五 kind——aborted 用户动作非错误；取消标志优先判别）----
        if cancel.load(Ordering::SeqCst) {
            push(AiStreamEvent::error(&rid, AiErrorKind::Aborted, "已停止生成"));
        } else {
            match fail {
                RunFail::Http(status) => {
                    let kind = classify_ai_error(&AiErrorInput::HttpStatus(status));
                    let message = if kind == AiErrorKind::InvalidKey {
                        format!("端点鉴权失败（HTTP {status}）——请检查 API 密钥")
                    } else {
                        format!("端点返回错误状态码 {status}")
                    };
                    push(AiStreamEvent::error(&rid, kind, &message));
                }
                RunFail::Net { message, timed_out } => {
                    if timed_out {
                        push(AiStreamEvent::error(
                            &rid,
                            AiErrorKind::Timeout,
                            &format!("首字节超时：端点 {} 秒未响应", AI_FIRST_BYTE_TIMEOUT_MS / 1000),
                        ));
                    } else {
                        push(AiStreamEvent::error(&rid, AiErrorKind::Unreachable, &format!("端点不可达：{message}")));
                    }
                }
                RunFail::Assemble(message) => {
                    push(AiStreamEvent::error(&rid, AiErrorKind::Unknown, &message));
                }
            }
        }
    }
}

/// panic 载荷消息提取（兜底档 message 承载——非 str/String 载荷回落固定文案）。
fn panic_message(p: &Box<dyn std::any::Any + Send>) -> String {
    p.downcast_ref::<&str>().map(|s| (*s).to_string())
        .or_else(|| p.downcast_ref::<String>().cloned())
        .unwrap_or_else(|| "AI 编排线程异常".into())
}

/// ureq 超时判别（无专用 ErrorKind——源链 io TimedOut 或消息含 "timed out"）。
fn is_transport_timeout(t: &ureq::Transport) -> bool {
    use std::error::Error as _;
    let mut cur = t.source();
    while let Some(e) = cur {
        if e.downcast_ref::<std::io::Error>().map(|io| io.kind() == std::io::ErrorKind::TimedOut).unwrap_or(false) {
            return true;
        }
        cur = e.source();
    }
    t.message().unwrap_or("").contains("timed out")
}

// ---- 提示词拼装（逐字移植——EARS 禁编造条款提示词承载）----

fn build_system_prompt(
    ctx: &kb_core::ai::AiContext,
    titles: &HashMap<String, String>,
    selected: &[SelectedNoteBlock],
) -> String {
    let discipline = [
        "你是本地笔记本知识库的知识库助手（端点为用户自配）。",
        "纪律：仅依据提供的库内上下文回答；无来源时明示「未检索到库内来源」——禁止编造库内事实或笔记内容。",
        "回答语言随用户提问的语言。",
    ]
    .join("\n");
    let mut blocks: Vec<String> = Vec::new();
    if !ctx.hits.is_empty() {
        let lines: Vec<String> = ctx
            .hits
            .iter()
            .map(|hit| format!("【笔记：{}】{}", titles.get(&hit.id).unwrap_or(&hit.id), hit.snippet))
            .collect();
        blocks.push(format!("库内检索命中（snippet 级）：\n{}", lines.join("\n")));
    } else {
        blocks.push("库内检索命中：无——回答时明示「未检索到库内来源」。".into());
    }
    if !selected.is_empty() {
        let parts: Vec<String> = selected.iter().map(|n| format!("【笔记：{}】\n{}", n.title, n.body)).collect();
        blocks.push(format!("用户显式选中的笔记（全文级）：\n{}", parts.join("\n\n")));
    }
    format!("{}\n\n{}", discipline, blocks.join("\n\n"))
}

/// 选区动作类型四值（shared/ipc AiAskPayload.actionType 同口径——main 侧校验闸消费）。
const SELECTION_ACTION_TYPES: [&str; 4] = ["summarize", "expand", "translate", "custom"];

/// C96 选区校验闸（VALIDATION 中文——受理面引导数据）：selectionText 非空（trim 判别）+
/// actionType 四值域 + custom 指令非空。选区长度零 cap（system-design §3.5 裁定面）。
fn validate_selection_payload(payload: &AiAskPayload) -> Result<(), CoreError> {
    if payload.selection_text.as_deref().unwrap_or("").trim().is_empty() {
        return Err(CoreError::Validation("选区内容不能为空".into()));
    }
    if !SELECTION_ACTION_TYPES.contains(&payload.action_type.as_deref().unwrap_or("")) {
        return Err(CoreError::Validation("选区动作类型无效".into()));
    }
    if payload.action_type.as_deref() == Some("custom") && payload.instruction.as_deref().unwrap_or("").trim().is_empty() {
        return Err(CoreError::Validation("指令内容不能为空".into()));
    }
    Ok(())
}

/// 选区动作指令模板（summarize/expand/translate 中文指令词族；custom = 用户指令原文）。
fn build_selection_instruction(payload: &AiAskPayload) -> String {
    match payload.action_type.as_deref() {
        Some("summarize") => "请为以下选区文本生成一份简洁的摘要，直接输出摘要内容。".to_string(),
        Some("expand") => "请在保持原意的基础上扩写以下选区文本，使内容更加完整流畅，直接输出扩写后的内容。".to_string(),
        Some("translate") => "请将以下选区文本翻译成中文，保持原意与术语准确，直接输出译文。".to_string(),
        // custom：用户指令原文（校验闸保证非空——受理面前提）
        _ => payload.instruction.as_deref().unwrap_or("").trim().to_string(),
    }
}

/// 选区路径 messages 拼装（system = 选区处理纪律；user = 动作指令 + 选区文本块）。
/// 零检索零 RAG：选区文本即全部上下文。
fn build_selection_messages(payload: &AiAskPayload) -> Vec<serde_json::Value> {
    vec![
        serde_json::json!({
            "role": "system",
            "content": "你是本地笔记本知识库的选区处理助手（端点为用户自配）。纪律：仅针对用户提供的选区文本执行指定处理；直接输出处理结果，不附加解释、前言或后记。"
        }),
        serde_json::json!({
            "role": "user",
            "content": format!("{}\n\n选区文本：\n{}", build_selection_instruction(payload), payload.selection_text.as_deref().unwrap_or(""))
        }),
    ]
}

#[cfg(test)]
mod tests {
    #![allow(non_snake_case)]
    use super::*;
    use std::io::{Read, Write};
    use std::net::{TcpListener, TcpStream};

    fn base_deps(cfg: AiConfigSlice, events: Arc<Mutex<Vec<AiStreamEvent>>>) -> AiClientDeps {
        AiClientDeps {
            get_config: Arc::new(move || cfg.clone()),
            search: Arc::new(|_q, _l| Ok(Vec::new())),
            read_note: Arc::new(|_id| Err("not-found".into())),
            key_load: Arc::new(|| String::new()),
            push: Arc::new(move |e: AiStreamEvent| events.lock().unwrap().push(e)),
        }
    }

    fn cfg_ok() -> AiConfigSlice {
        AiConfigSlice { enabled: true, base_url: String::new(), model: String::new() }
    }

    fn payload(question: &str) -> AiAskPayload {
        AiAskPayload {
            request_id: "req-1".into(),
            question: question.into(),
            mode: "chat".into(),
            note_ids: None,
            selection_text: None,
            action_type: None,
            instruction: None,
        }
    }

    fn taken(events: &Arc<Mutex<Vec<AiStreamEvent>>>) -> Vec<AiStreamEvent> {
        let mut guard = events.lock().unwrap();
        let out = guard.clone();
        guard.clear();
        out
    }

    /// 假 SSE 服务器：接受一连接 → 读尽请求头+体 → 回调写响应。返回基址 + 请求捕获槽。
    fn start_server(f: impl FnOnce(&mut TcpStream) + Send + 'static) -> (String, Arc<Mutex<String>>) {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let addr = listener.local_addr().unwrap();
        let captured = Arc::new(Mutex::new(String::new()));
        let cap = captured.clone();
        std::thread::spawn(move || {
            if let Ok((mut stream, _)) = listener.accept() {
                // 读请求：头（至 \r\n\r\n）+ Content-Length 体（字节累积后一次转码——多字节 CJK 跨 chunk 安全）
                let mut buf = Vec::new();
                let mut chunk = [0u8; 4096];
                let mut header_end: Option<usize> = None;
                loop {
                    match stream.read(&mut chunk) {
                        Ok(0) => break,
                        Ok(n) => {
                            buf.extend_from_slice(&chunk[..n]);
                            if let Some(pos) = find_sub(&buf, b"\r\n\r\n") {
                                header_end = Some(pos);
                                break;
                            }
                            if buf.len() > 262144 {
                                break;
                            }
                        }
                        Err(_) => break,
                    }
                }
                let head_end = header_end.unwrap_or(buf.len());
                let head = String::from_utf8_lossy(&buf[..head_end]).to_string();
                let mut body_bytes: Vec<u8> = buf[head_end + 4..].to_vec();
                // Content-Length 体读取
                if let Some(line) = head.lines().find(|l| l.to_ascii_lowercase().starts_with("content-length:")) {
                    if let Ok(len) = line.split(':').nth(1).unwrap_or("").trim().parse::<usize>() {
                        while body_bytes.len() < len {
                            match stream.read(&mut chunk) {
                                Ok(0) => break,
                                Ok(n) => body_bytes.extend_from_slice(&chunk[..n]),
                                Err(_) => break,
                            }
                        }
                        body_bytes.truncate(len.min(body_bytes.len()));
                    }
                }
                let body = String::from_utf8_lossy(&body_bytes).to_string();
                *cap.lock().unwrap() = format!("{head}\n\n{body}");
                f(&mut stream);
            }
        });
        (format!("http://{addr}"), captured)
    }

    fn find_sub(hay: &[u8], needle: &[u8]) -> Option<usize> {
        hay.windows(needle.len()).position(|w| w == needle)
    }

    fn sse_frames(frames: &[&str]) -> Vec<u8> {
        let mut out = b"HTTP/1.1 200 OK\r\nContent-Type: text/event-stream\r\n\r\n".to_vec();
        for f in frames {
            out.extend_from_slice(f.as_bytes());
        }
        out
    }

    // ---- 校验闸（VALIDATION 中文——引导态数据面）----

    #[test]
    fn 未配置_ai_段缺失_拒绝() {
        let events = Arc::new(Mutex::new(Vec::new()));
        let client = AiClient::new(base_deps(AiConfigSlice { enabled: true, ..cfg_ok() }, events.clone()));
        let err = client.ask(payload("紫水晶洞是什么")).unwrap_err();
        assert!(err.to_string().contains("AI 端点未配置或不可用"), "ai 段缺失（base_url/model 空）→ 未配置引导态: {err}");
    }

    #[test]
    fn 未启用_enabled_false_拒绝() {
        let events = Arc::new(Mutex::new(Vec::new()));
        let client = AiClient::new(base_deps(AiConfigSlice { enabled: false, base_url: "http://x".into(), model: "m".into() }, events.clone()));
        let err = client.ask(payload("q")).unwrap_err();
        assert!(err.to_string().contains("AI 端点未配置或不可用"));
    }

    #[test]
    fn chat_问题空_拒绝() {
        let events = Arc::new(Mutex::new(Vec::new()));
        let client = AiClient::new(base_deps(AiConfigSlice { enabled: true, base_url: "http://x".into(), model: "m".into() }, events.clone()));
        let err = client.ask(payload("   ")).unwrap_err();
        assert!(err.to_string().contains("问题内容不能为空"));
    }

    #[test]
    fn chat_问题超上限_拒绝() {
        let events = Arc::new(Mutex::new(Vec::new()));
        let client = AiClient::new(base_deps(AiConfigSlice { enabled: true, base_url: "http://x".into(), model: "m".into() }, events.clone()));
        let long = "啊".repeat(AI_MAX_QUESTION_CHARS + 1);
        let err = client.ask(payload(&long)).unwrap_err();
        assert!(err.to_string().contains(&format!("问题过长（上限 {} 字），请精简后重试", AI_MAX_QUESTION_CHARS)));
        // 恰上限 = 合法（边界态）
        let exact = "啊".repeat(AI_MAX_QUESTION_CHARS);
        assert!(client.ask(AiAskPayload { request_id: "req-exact".into(), ..payload(&exact) }).is_ok());
    }

    #[test]
    fn 重复请求标识_拒绝() {
        // 保持型服务器（受理 1.5s 内不响应——在途面驻留，重复判定确定性）
        let (base, _captured) = start_server(|stream| {
            let mut chunk = [0u8; 1024];
            let _ = stream.read(&mut chunk); // 读一笔请求即可
            std::thread::sleep(Duration::from_millis(1500));
        });
        let events = Arc::new(Mutex::new(Vec::new()));
        let client = AiClient::new(base_deps(AiConfigSlice { enabled: true, base_url: base, model: "m".into() }, events.clone()));
        assert!(client.ask(payload("q")).is_ok());
        let err = client.ask(payload("q")).unwrap_err();
        assert!(err.to_string().contains("重复的请求标识"));
    }

    #[test]
    fn selection_选区三面校验() {
        let events = Arc::new(Mutex::new(Vec::new()));
        let client = AiClient::new(base_deps(AiConfigSlice { enabled: true, base_url: "http://x".into(), model: "m".into() }, events.clone()));
        let mut p = AiAskPayload { request_id: "s1".into(), mode: "selection".into(), ..payload("") };
        // 选区空
        p.selection_text = Some("   ".into());
        p.action_type = Some("summarize".into());
        assert!(client.ask(p.clone()).unwrap_err().to_string().contains("选区内容不能为空"));
        // 动作类型无效
        p.selection_text = Some("文本".into());
        p.action_type = Some("bogus".into());
        assert!(client.ask(p.clone()).unwrap_err().to_string().contains("选区动作类型无效"));
        p.action_type = None;
        assert!(client.ask(p.clone()).unwrap_err().to_string().contains("选区动作类型无效"));
        // custom 指令空
        p.action_type = Some("custom".into());
        p.instruction = Some("  ".into());
        assert!(client.ask(p.clone()).unwrap_err().to_string().contains("指令内容不能为空"));
        // 合法 custom → 受理
        p.instruction = Some("润色".into());
        assert!(client.ask(AiAskPayload { request_id: "s2".into(), ..p }).is_ok());
    }

    #[test]
    fn cancel_未知标识幂等() {
        let events = Arc::new(Mutex::new(Vec::new()));
        let client = AiClient::new(base_deps(cfg_ok(), events));
        client.cancel("no-such-id"); // 不 panic 即幂等
        client.cancel("no-such-id");
    }

    // ---- 全链路（假 SSE 服务器——受理 → RAG/选区拼装 → 流式推送 → 终态）----

    #[test]
    fn chat_全链路_sources_delta_done() {
        let (base, captured) = start_server(|stream| {
            let _ = stream.write_all(&sse_frames(&[
                "data: {\"choices\":[{\"delta\":{\"content\":\"你好\"}}]}\r\n\r\n",
                "data: {\"choices\":[{\"delta\":{\"content\":\"世界\"}}]}\r\n\r\n",
                "data: [DONE]\r\n\r\n",
            ]));
        });
        let events = Arc::new(Mutex::new(Vec::new()));
        let client = AiClient::new(base_deps(AiConfigSlice { enabled: true, base_url: base, model: "test-model".into() }, events.clone()));
        let rid = client.ask(payload("紫水晶洞是什么")).unwrap();
        wait_for(&events, 4, 5000);
        let evs = taken(&events);
        assert_eq!(evs.len(), 4, "sources + delta×2 + done");
        assert!(evs[0].sources.is_some(), "流首 sources 一次性");
        assert!(evs[0].sources.as_ref().unwrap().is_empty(), "空检索 → 空源数组（未检索到库内来源明示数据面）");
        assert_eq!(evs[1].delta.as_deref(), Some("你好"));
        assert_eq!(evs[2].delta.as_deref(), Some("世界"));
        assert_eq!(evs[3].done, Some(true), "[DONE] 哨兵终态");
        assert_eq!(evs[0].request_id, rid);
        // 请求体断言（提示词拼装忠实面）
        let req = captured.lock().unwrap().clone();
        assert!(req.contains("POST /chat/completions"), "端点拼接规则: {req}");
        assert!(req.contains("test-model"), "model 透传");
        assert!(req.contains("你是本地笔记本知识库的知识库助手（端点为用户自配）。"), "system 纪律逐字");
        assert!(req.contains("禁止编造库内事实或笔记内容"), "禁编造条款承载");
        assert!(req.contains("库内检索命中：无——回答时明示「未检索到库内来源」。"), "空命中块");
        assert!(req.contains("紫水晶洞是什么"), "user = question 原文");
        assert!(req.contains("\"stream\":true") || req.contains("\"stream\": true"), "stream=true");
        assert!(!req.contains("Authorization"), "无密钥端点不携 Authorization");
    }

    #[test]
    fn chat_取消_在途流_已停止生成() {
        // 服务器：首帧后即发 → 600ms 保持 → [DONE]；客户端收首 delta 后取消 → EOF 前标志拦截
        let (base, _captured) = start_server(|stream| {
            let _ = stream.write_all(b"HTTP/1.1 200 OK\r\nContent-Type: text/event-stream\r\n\r\n");
            let _ = stream.write_all("data: {\"choices\":[{\"delta\":{\"content\":\"首段\"}}]}\r\n\r\n".as_bytes());
            let _ = stream.flush();
            std::thread::sleep(Duration::from_millis(600));
            let _ = stream.write_all(b"data: [DONE]\r\n\r\n");
            let _ = stream.flush();
        });
        let events = Arc::new(Mutex::new(Vec::new()));
        let client = AiClient::new(base_deps(AiConfigSlice { enabled: true, base_url: base, model: "m".into() }, events.clone()));
        client.ask(payload("q")).unwrap();
        wait_for_delta(&events, 2, 5000); // sources + delta
        client.cancel("req-1");
        wait_for(&events, 3, 5000);
        let evs = taken(&events);
        assert_eq!(evs.len(), 3, "sources + delta + error（[DONE] 帧被取消标志拦截不处理）");
        let err = evs[2].error.as_ref().expect("error 面");
        assert_eq!(err.kind, AiErrorKind::Aborted);
        assert_eq!(err.message, "已停止生成");
    }

    #[test]
    fn http_401_密钥无效() {
        let (base, _captured) = start_server(|stream| {
            let _ = stream.write_all(b"HTTP/1.1 401 Unauthorized\r\nContent-Length: 0\r\n\r\n");
        });
        let events = Arc::new(Mutex::new(Vec::new()));
        let client = AiClient::new(base_deps(AiConfigSlice { enabled: true, base_url: base, model: "m".into() }, events.clone()));
        client.ask(payload("q")).unwrap();
        wait_for(&events, 2, 5000); // sources + error
        let evs = taken(&events);
        let err = evs[1].error.as_ref().expect("error 面");
        assert_eq!(err.kind, AiErrorKind::InvalidKey);
        assert_eq!(err.message, "端点鉴权失败（HTTP 401）——请检查 API 密钥");
    }

    #[test]
    fn http_404_不可达族() {
        let (base, _captured) = start_server(|stream| {
            let _ = stream.write_all(b"HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\n\r\n");
        });
        let events = Arc::new(Mutex::new(Vec::new()));
        let client = AiClient::new(base_deps(AiConfigSlice { enabled: true, base_url: base, model: "m".into() }, events.clone()));
        client.ask(payload("q")).unwrap();
        wait_for(&events, 2, 5000);
        let evs = taken(&events);
        let err = evs[1].error.as_ref().expect("error 面");
        assert_eq!(err.kind, AiErrorKind::Unreachable);
        assert_eq!(err.message, "端点返回错误状态码 404");
    }

    #[test]
    fn 端点不可达_连接拒绝() {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let dead = format!("http://{}", listener.local_addr().unwrap());
        drop(listener);
        let events = Arc::new(Mutex::new(Vec::new()));
        let client = AiClient::new(base_deps(AiConfigSlice { enabled: true, base_url: dead, model: "m".into() }, events.clone()));
        client.ask(payload("q")).unwrap();
        wait_for(&events, 2, 5000);
        let evs = taken(&events);
        let err = evs[1].error.as_ref().expect("error 面");
        assert_eq!(err.kind, AiErrorKind::Unreachable);
        assert!(err.message.starts_with("端点不可达："), "网络异常族消息: {}", err.message);
    }

    #[test]
    fn selection_全链路_指令模板与选区块() {
        let (base, captured) = start_server(|stream| {
            let _ = stream.write_all(&sse_frames(&["data: {\"choices\":[{\"delta\":{\"content\":\"摘要结果\"}}]}\r\n\r\n", "data: [DONE]\r\n\r\n"]));
        });
        let events = Arc::new(Mutex::new(Vec::new()));
        let client = AiClient::new(base_deps(AiConfigSlice { enabled: true, base_url: base, model: "m".into() }, events.clone()));
        let p = AiAskPayload {
            request_id: "sel-1".into(),
            mode: "selection".into(),
            selection_text: Some("紫水晶洞在高温高压下形成。".into()),
            action_type: Some("summarize".into()),
            ..payload("")
        };
        client.ask(p).unwrap();
        wait_for(&events, 2, 5000); // delta + done（selection 零 sources）
        let evs = taken(&events);
        assert_eq!(evs.len(), 2);
        assert!(evs.iter().all(|e| e.sources.is_none()), "selection 路径零 sources 推送");
        assert_eq!(evs[0].delta.as_deref(), Some("摘要结果"));
        assert_eq!(evs[1].done, Some(true));
        let req = captured.lock().unwrap().clone();
        assert!(req.contains("你是本地笔记本知识库的选区处理助手（端点为用户自配）。"), "选区 system 纪律逐字");
        assert!(req.contains("请为以下选区文本生成一份简洁的摘要，直接输出摘要内容。"), "summarize 指令模板逐字");
        // 原始请求体为 JSON 序列化产物：消息内真实换行被 serde_json 转义为字面 \n（两字符）
        assert!(req.contains("选区文本：\\n紫水晶洞在高温高压下形成。"), "选区文本块");
    }

    fn wait_for(events: &Arc<Mutex<Vec<AiStreamEvent>>>, count: usize, timeout_ms: u64) {
        let deadline = std::time::Instant::now() + Duration::from_millis(timeout_ms);
        while std::time::Instant::now() < deadline {
            if events.lock().unwrap().len() >= count {
                return;
            }
            std::thread::sleep(Duration::from_millis(20));
        }
        panic!("等待 {count} 事件超时（{}ms）", timeout_ms);
    }

    fn wait_for_delta(events: &Arc<Mutex<Vec<AiStreamEvent>>>, count: usize, timeout_ms: u64) {
        let deadline = std::time::Instant::now() + Duration::from_millis(timeout_ms);
        while std::time::Instant::now() < deadline {
            let evs = events.lock().unwrap();
            if evs.len() >= count && evs.iter().any(|e| e.delta.is_some()) {
                return;
            }
            std::thread::sleep(Duration::from_millis(10));
        }
        panic!("等待 delta 事件超时（{}ms）", timeout_ms);
    }
}