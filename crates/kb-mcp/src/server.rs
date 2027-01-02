//! MCP 服务器：JSON-RPC 2.0 协议 + 工具注册表（与 Electron 版 src/mcp/server.ts 对齐）。
//! stdio / Streamable HTTP 双传输；协议版本 2024-11-05；工具定义先登记到注册表再分发。
//!
//! 与旧骨架/TS 版的口径差登记：
//! - zod 校验（min(1)/enum/int 范围）在 Rust 侧以 handler 前置取参函数承接——错误统一为
//!   isError 中文结果（TS 侧 zod 错误经 SDK 协议层抛出，形态差如实记录，语义一致：拒收 + 中文原因）；
//! - 通知（无 id）不回响应；未知方法 -32601；未知工具 NotFound 中文信封。

use std::sync::{Arc, Mutex};

use serde_json::{json, Value};

use kb_core::error::{CoreError, Result};
use kb_core::history::HistoryService;
use kb_core::note_service::NoteService;
use kb_core::search::SearchService;
use kb_core::storage_service::StorageService;
use kb_core::srs_service::SrsService;
use kb_core::tag_governance::TagGovernanceService;
use kb_core::tag_service::TagService;
use kb_core::vault::VaultService;

/// MCP 工具处理器入参上下文（core 服务集合；应用与 MCP 双入口共用同一域层）。
pub struct ToolContext {
    pub notes: Arc<NoteService>,
    pub search: Arc<SearchService>,
    pub tags: Arc<TagService>,
    pub vault: VaultService,
    pub storage: StorageService,
    pub srs: Mutex<SrsService>,
    pub tag_governance: Arc<TagGovernanceService>,
    pub history: HistoryService,
    /// C94 读写权限开关：false = 写工具调用期拒绝（tools/list 稳定可发现性零变化）。
    pub write_tools_enabled: bool,
}

/// MCP 工具结果（CallToolResult 子集）。
#[derive(Debug, Clone)]
pub struct ToolResult {
    pub content: Vec<ContentBlock>,
    pub is_error: bool,
}

#[derive(Debug, Clone)]
pub struct ContentBlock {
    pub kind: String,
    pub text: String,
}

impl ToolResult {
    pub fn to_json(&self) -> Value {
        let content: Vec<Value> = self
            .content
            .iter()
            .map(|b| json!({ "type": b.kind, "text": b.text }))
            .collect();
        let mut obj = json!({ "content": content });
        if self.is_error {
            obj["isError"] = json!(true);
        }
        obj
    }
}

/// 成功结果：字符串原样透传；对象序列化为 pretty JSON 文本（TS JSON.stringify(x, null, 2) 同款）。
pub fn text_result(data: &Value) -> ToolResult {
    let text = if data.is_string() {
        data.as_str().unwrap_or_default().to_string()
    } else {
        serde_json::to_string_pretty(data).unwrap_or_else(|_| data.to_string())
    };
    ToolResult {
        content: vec![ContentBlock { kind: "text".into(), text }],
        is_error: false,
    }
}

/// isError 结果（中文单文本块）。
pub fn error_result(text: &str) -> ToolResult {
    ToolResult {
        content: vec![ContentBlock { kind: "text".into(), text: text.to_string() }],
        is_error: true,
    }
}

/// 工具定义（注册表条目）。
pub struct ToolDef {
    pub name: &'static str,
    pub description: &'static str,
    pub input_schema: Value,
    pub handler: fn(&ToolContext, &Value) -> Result<ToolResult>,
}

/// 全部工具注册表（13 读 + 5 写；读前写后序与 Electron 版一致）。
pub fn tool_registry() -> Vec<ToolDef> {
    let mut defs = crate::tools_read::register_read_tools();
    defs.extend(crate::tools_write::register_write_tools());
    defs
}

/// 处理单条 JSON-RPC 消息；通知（无 id）返回 None（无响应）。
pub fn handle_message(ctx: &ToolContext, msg: &Value) -> Option<Value> {
    let method = msg.get("method").and_then(|m| m.as_str())?;
    let id = msg.get("id").cloned()?; // 无 id = 通知 → 不响应
    let params = msg.get("params").cloned().unwrap_or_else(|| json!({}));

    let result = match method {
        "initialize" => Ok(json!({
            "protocolVersion": "2024-11-05",
            "capabilities": { "tools": {} },
            "serverInfo": { "name": "local-knowledge-base", "version": "0.1.0" }
        })),
        "ping" => Ok(json!({})),
        "tools/list" => {
            let tools: Vec<Value> = tool_registry()
                .iter()
                .map(|d| {
                    json!({
                        "name": d.name,
                        "description": d.description,
                        "inputSchema": d.input_schema
                    })
                })
                .collect();
            Ok(json!({ "tools": tools }))
        }
        "tools/call" => {
            let name = params.get("name").and_then(|n| n.as_str()).unwrap_or("");
            let args = params.get("arguments").cloned().unwrap_or_else(|| json!({}));
            match dispatch_tool(ctx, name, &args) {
                Ok(result) => Ok(result.to_json()),
                // 业务异常 → isError 中文结果（guard 语义：CoreError 全量承接）
                Err(e) => Ok(error_result(&format!("操作失败（{}）：{}", e.code(), e)).to_json()),
            }
        }
        _ => Err(json!({
            "code": -32601,
            "message": format!("Method not found: {method}")
        })),
    };

    match result {
        Ok(value) => Some(json!({ "jsonrpc": "2.0", "id": id, "result": value })),
        Err(err_resp) => Some(json!({ "jsonrpc": "2.0", "id": id, "error": err_resp })),
    }
}

/// 工具分发（未知工具 → NotFound 中文信封，与 TS dispatchTool 同款）。
fn dispatch_tool(ctx: &ToolContext, name: &str, args: &Value) -> Result<ToolResult> {
    for def in tool_registry() {
        if def.name == name {
            return (def.handler)(ctx, args);
        }
    }
    Err(CoreError::NotFound(format!("未知工具: {name}")))
}