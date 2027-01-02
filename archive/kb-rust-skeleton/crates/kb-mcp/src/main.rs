//! kb-mcp：本地笔记本知识库 MCP 服务器（Rust 重构版）。
//! stdio / Streamable HTTP 双传输；独立进程，外部 Agent 可在应用关闭后继续检索/写入知识库。

use std::sync::Arc;

use serde_json::Value;

use kb_core::note_service::NoteService;
use kb_core::search::SearchService;
use kb_core::tag_service::TagService;
use kb_core::vault::{MediaLayout, VaultService};

mod server;
mod tools;

use server::ToolContext;

fn main() {
    let args: Vec<String> = std::env::args().collect();
    let mut root: Option<String> = None;
    let mut transport = "stdio".to_string();
    let mut port: u16 = 37321;
    let mut write_tools_enabled = true;
    let mut index_dir: Option<String> = None;

    let mut i = 1;
    while i < args.len() {
        match args[i].as_str() {
            "--root" => {
                i += 1;
                root = args.get(i).cloned();
            }
            "--transport" => {
                i += 1;
                transport = args.get(i).cloned().unwrap_or_else(|| "stdio".into());
            }
            "--port" => {
                i += 1;
                port = args.get(i).and_then(|p| p.parse().ok()).unwrap_or(37321);
            }
            "--index-dir" => {
                i += 1;
                index_dir = args.get(i).cloned();
            }
            "--no-write-tools" => write_tools_enabled = false,
            _ => {}
        }
        i += 1;
    }

    let root = match root {
        Some(r) if !r.is_empty() => r,
        _ => {
            eprintln!("用法: kb-mcp --root <知识库根目录> [--transport stdio|http] [--port <n>] [--no-write-tools]");
            std::process::exit(1);
        }
    };

    // 索引目录：默认 <userData>/index（与 Electron 版共享索引目录规则一致）
    let index_dir = index_dir.unwrap_or_else(|| {
        format!("{}/index", default_user_data_dir())
    });

    // 服务装配
    let vault = match VaultService::new(&root, MediaLayout::Fixed) {
        Ok(v) => v,
        Err(e) => {
            eprintln!("知识库根目录非法: {e}");
            std::process::exit(1);
        }
    };
    if let Err(e) = vault.init() {
        eprintln!("目录初始化失败: {e}");
        std::process::exit(1);
    }
    let notes = Arc::new(NoteService::new(vault));
    let search = Arc::new(SearchService::new(notes.clone(), &index_dir));
    let tags = Arc::new(TagService::new(notes.clone()));
    let ctx = ToolContext {
        notes,
        search,
        tags,
        write_tools_enabled,
    };

    match transport.as_str() {
        "http" => run_http(&ctx, port),
        _ => run_stdio(&ctx),
    }
}

/// stdio 传输：逐行读取 JSON-RPC 消息，处理后写回 stdout。
fn run_stdio(ctx: &ToolContext) {
    use std::io::{BufRead, Write};
    let stdin = std::io::stdin();
    let mut stdout = std::io::stdout();
    for line in stdin.lock().lines() {
        let line = match line {
            Ok(l) => l,
            Err(_) => break,
        };
        let line = line.trim().to_string();
        if line.is_empty() {
            continue;
        }
        let msg: Value = match serde_json::from_str(&line) {
            Ok(v) => v,
            Err(e) => {
                let resp = serde_json::json!({
                    "jsonrpc": "2.0", "id": null,
                    "error": { "code": -32700, "message": format!("Parse error: {e}") }
                });
                let _ = writeln!(stdout, "{}", resp);
                let _ = stdout.flush();
                continue;
            }
        };
        // 批处理支持（数组）
        if let Some(arr) = msg.as_array() {
            let mut responses = Vec::new();
            for item in arr {
                if let Some(resp) = server::handle_message(ctx, item) {
                    responses.push(resp);
                }
            }
            if !responses.is_empty() {
                let _ = writeln!(stdout, "{}", serde_json::to_string(&responses).unwrap());
                let _ = stdout.flush();
            }
        } else if let Some(resp) = server::handle_message(ctx, &msg) {
            let _ = writeln!(stdout, "{}", serde_json::to_string(&resp).unwrap());
            let _ = stdout.flush();
        }
    }
}

/// Streamable HTTP 传输（无状态模式）：仅响应 POST /mcp，绑定 127.0.0.1。
fn run_http(ctx: &ToolContext, port: u16) {
    let rt = tokio::runtime::Runtime::new().expect("tokio runtime");
    rt.block_on(async {
        let ctx = Arc::new(ToolContext {
            notes: ctx.notes.clone(),
            search: ctx.search.clone(),
            tags: ctx.tags.clone(),
            write_tools_enabled: ctx.write_tools_enabled,
        });
        let app = axum::Router::new().route(
            "/mcp",
            axum::routing::post(move |body: String| {
                let ctx = ctx.clone();
                async move {
                    let msg: Value = match serde_json::from_str(&body) {
                        Ok(v) => v,
                        Err(e) => {
                            return (
                                axum::http::StatusCode::BAD_REQUEST,
                                serde_json::json!({ "error": format!("Bad Request: {e}") }).to_string(),
                            )
                        }
                    };
                    match server::handle_message(&ctx, &msg) {
                        Some(resp) => (
                            axum::http::StatusCode::OK,
                            serde_json::to_string(&resp).unwrap(),
                        ),
                        None => (
                            axum::http::StatusCode::OK,
                            "{}".to_string(),
                        ),
                    }
                }
            }),
        );
        let addr = std::net::SocketAddr::from(([127, 0, 0, 1], port));
        eprintln!("MCP Streamable HTTP 监听 127.0.0.1:{port}/mcp");
        let listener = tokio::net::TcpListener::bind(addr).await.expect("bind failed");
        axum::serve(listener, app).await.expect("serve failed");
    });
}

/// 推算应用数据目录（与 Electron 版 defaultUserDataDir 规则一致）。
/// Windows: %APPDATA%/local-knowledge-base；可用 KB_USER_DATA_DIR 覆盖。
fn default_user_data_dir() -> String {
    if let Ok(override_dir) = std::env::var("KB_USER_DATA_DIR") {
        if !override_dir.is_empty() {
            return override_dir;
        }
    }
    if cfg!(windows) {
        let appdata = std::env::var("APPDATA").unwrap_or_else(|_| {
            format!("{}/AppData/Roaming", std::env::var("USERPROFILE").unwrap_or_else(|_| ".".into()))
        });
        format!("{appdata}/local-knowledge-base")
    } else {
        format!("{}/.config/local-knowledge-base", std::env::var("HOME").unwrap_or_else(|_| ".".into()))
    }
}
