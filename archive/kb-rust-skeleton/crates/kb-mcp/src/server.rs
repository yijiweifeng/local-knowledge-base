//! MCP 服务器：JSON-RPC 2.0 协议 + 工具注册表（与 Electron 版 src/mcp/server.ts 对齐）。
//! stdio / Streamable HTTP 双传输；工具定义先登记到注册表，再由各传输重放。

use std::sync::Arc;

use serde_json::{json, Value};

use kb_core::error::{CoreError, Result};
use kb_core::note_service::NoteService;
use kb_core::search::SearchService;
use kb_core::tag_service::TagService;

/// MCP 工具处理器入参上下文（core 服务集合）。
pub struct ToolContext {
    pub notes: Arc<NoteService>,
    pub search: Arc<SearchService>,
    pub tags: Arc<TagService>,
    /// C94 读写权限开关：false = 写工具调用期拒绝（tools/list 稳定）。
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

/// 成功结果：对象序列化为 JSON 文本。
pub fn text_result(data: &Value) -> ToolResult {
    let text = if data.is_string() {
        data.as_str().unwrap().to_string()
    } else {
        serde_json::to_string_pretty(data).unwrap_or_else(|_| data.to_string())
    };
    ToolResult {
        content: vec![ContentBlock {
            kind: "text".into(),
            text,
        }],
        is_error: false,
    }
}

/// 工具定义（注册表条目）。
pub struct ToolDef {
    pub name: &'static str,
    pub description: &'static str,
    pub input_schema: Value,
    pub handler: fn(&ToolContext, &Value) -> Result<ToolResult>,
}

/// 全部工具注册表（13 读 + 5 写）。
pub fn tool_registry() -> Vec<ToolDef> {
    let mut defs = crate::tools::register_read_tools();
    defs.extend(crate::tools::register_write_tools());
    defs
}

/// 处理单条 JSON-RPC 消息；通知返回 None（无响应）。
pub fn handle_message(ctx: &ToolContext, msg: &Value) -> Option<Value> {
    let method = msg.get("method").and_then(|m| m.as_str())?;
    let id = msg.get("id").cloned();
    let params = msg.get("params").cloned().unwrap_or_else(|| json!({}));

    // 通知（无 id）：notifications/initialized 等——无需响应
    if id.is_none() {
        return None;
    }
    let id = id.unwrap();

    let result = match method {
        "initialize" => Ok(json!({
            "protocolVersion": "2024-11-05",
            "capabilities": { "tools": {} },
            "serverInfo": { "name": "local-knowledge-base", "version": "0.1.0" }
        })),
        "ping" => Ok(json!({})),
        "tools/list" => {
            let defs = tool_registry();
            let tools: Vec<Value> = defs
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
                Err(e) => Ok(ToolResult {
                    content: vec![ContentBlock {
                        kind: "text".into(),
                        text: format!("操作失败（{}）：{}", e.code(), e),
                    }],
                    is_error: true,
                }
                .to_json()),
            }
        }
        _ => Err(json!({
            "code": -32601,
            "message": format!("Method not found: {method}")
        })),
    };

    match result {
        Ok(value) => Some(json!({ "jsonrpc": "2.0", "id": id, "result": value })),
        Err(err_resp) => Some(json!({
            "jsonrpc": "2.0",
            "id": id,
            "error": err_resp
        })),
    }
}

/// 工具分发。
fn dispatch_tool(ctx: &ToolContext, name: &str, args: &Value) -> Result<ToolResult> {
    let defs = tool_registry();
    for def in defs {
        if def.name == name {
            return (def.handler)(ctx, args);
        }
    }
    Err(CoreError::NotFound(format!("未知工具: {name}")))
}

