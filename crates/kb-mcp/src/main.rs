//! kb-mcp：本地笔记本知识库 MCP 服务器（Rust 重构版）。
//! stdio / Streamable HTTP 双传输；独立进程，外部 Agent 可在应用关闭后继续检索/写入知识库。
//!
//! CLI（与 Electron 版 src/mcp/bin.ts parseCliArgs 对齐）：
//!   kb-mcp --root <知识库根目录> [--transport stdio|http] [--port <n>] [--index-dir <目录>] [--no-write-tools]
//!
//! HTTP 语义（Electron server.ts runHttp 对等）：仅绑定 127.0.0.1；全响应携 CORS 头；
//! OPTIONS → 204；非 /mcp → 404；非 POST → 405（Allow: POST, OPTIONS）；
//! 请求体 > 4MB → 400「请求体超过大小上限」；非法 JSON → 400「请求体不是合法 JSON」。

use std::sync::{Arc, Mutex};

use serde_json::{Value, json};

use kb_core::history::HistoryService;
use kb_core::note_service::NoteService;
use kb_core::search::SearchService;
use kb_core::storage_service::StorageService;
use kb_core::srs_service::SrsService;
use kb_core::tag_governance::TagGovernanceService;
use kb_core::tag_service::TagService;
use kb_core::vault::{MediaLayout, VaultService};

use kb_mcp::server;
use server::ToolContext;

/// HTTP 请求体大小上限（防御超大 payload——Electron MAX_BODY_BYTES 同款）。
const MAX_BODY_BYTES: usize = 4 * 1024 * 1024;

const USAGE: &str = "用法: kb-mcp --root <知识库根目录> [选项]

选项:
  --root <dir>        知识库根目录（必填）
  --transport <t>     传输方式：stdio（默认）或 http
  --port <n>          http 模式监听端口（默认 37321，仅绑定 127.0.0.1）
  --index-dir <dir>   索引目录（默认 <应用数据目录>/index，与应用共享索引）
  --no-write-tools    关闭写工具（读写权限开关关闭——写工具调用被拒绝并披露；只读工具不受影响）
  --help              显示本帮助
";

struct CliOptions {
    root: String,
    transport: String,
    port: u16,
    index_dir: String,
    write_tools_enabled: bool,
}

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let opts = match parse_cli(&args) {
        Ok(Some(opts)) => opts,
        Ok(None) => {
            eprint!("{USAGE}");
            std::process::exit(1);
        }
        Err(e) => {
            eprintln!("[mcp] 启动失败: {e}");
            std::process::exit(1);
        }
    };

    // 初始化知识库（目录不存在时自动创建结构）
    let vault = match VaultService::new(&opts.root, MediaLayout::Fixed) {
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

    // 服务装配（bin.ts 对等：MCP 进程只拿 --root，不接触应用配置与 Token；
    // 会话密钥库不注入——加密笔记对外部工具不可读为设计内口径 C106）
    let notes = Arc::new(NoteService::new(vault.clone()));
    let search = Arc::new(SearchService::new(notes.clone(), &opts.index_dir));
    let tags = Arc::new(TagService::new(notes.clone()));
    let history = HistoryService::new(vault.clone());
    let storage = StorageService::new(vault.clone());
    // SRS 进度只读消费面：load 缺失 = 空态零抛错、损坏 = 隔离降级（服务内纪律——启动期零阻断）
    let mut srs = SrsService::new(&opts.root);
    let _ = srs.load();
    let tag_governance = Arc::new(TagGovernanceService::new(notes.clone()));

    let ctx = ToolContext {
        notes,
        search,
        tags,
        vault,
        storage,
        srs: Mutex::new(srs),
        tag_governance,
        history,
        write_tools_enabled: opts.write_tools_enabled,
    };

    if opts.transport == "http" {
        run_http(ctx, opts.port);
    } else {
        run_stdio(&ctx);
    }
}

/// 解析命令行参数；--root 缺失返回 Ok(None)（调用方披露用法退出）；非法参数 Err（中文消息）。
fn parse_cli(argv: &[String]) -> Result<Option<CliOptions>, String> {
    let mut root = String::new();
    let mut transport = "stdio".to_string();
    let mut port: u16 = 37321;
    let mut index_dir = String::new();
    let mut write_tools_enabled = true;

    let mut i = 0;
    while i < argv.len() {
        let arg = argv[i].as_str();
        match arg {
            "--help" | "-h" => {
                print!("{USAGE}");
                std::process::exit(0);
            }
            "--root" => {
                i += 1;
                root = argv.get(i).cloned().unwrap_or_default();
            }
            "--transport" => {
                i += 1;
                let t = argv.get(i).cloned().unwrap_or_default();
                if t != "stdio" && t != "http" {
                    return Err(format!("--transport 仅支持 stdio/http，收到: {t}"));
                }
                transport = t;
            }
            "--port" => {
                i += 1;
                let raw = argv.get(i).cloned().unwrap_or_default();
                match raw.parse::<u16>() {
                    Ok(n) if n > 0 => port = n,
                    _ => return Err(format!("--port 需为 1-65535 的整数，收到: {raw}")),
                }
            }
            "--index-dir" => {
                i += 1;
                index_dir = argv.get(i).cloned().unwrap_or_default();
            }
            "--no-write-tools" => write_tools_enabled = false,
            other => return Err(format!("未知参数: {other}")),
        }
        i += 1;
    }

    if root.is_empty() {
        return Ok(None);
    }
    let index_dir = if index_dir.is_empty() {
        format!("{}/index", default_user_data_dir())
    } else {
        index_dir
    };
    Ok(Some(CliOptions { root, transport, port, index_dir, write_tools_enabled }))
}

/// stdio 传输：逐行读取 JSON-RPC 消息（支持批处理数组），处理后写回 stdout。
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
                let resp = json!({
                    "jsonrpc": "2.0", "id": null,
                    "error": { "code": -32700, "message": format!("Parse error: {e}") }
                });
                let _ = writeln!(stdout, "{resp}");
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
                let _ = writeln!(stdout, "{}", serde_json::to_string(&responses).unwrap_or_default());
                let _ = stdout.flush();
            }
        } else if let Some(resp) = server::handle_message(ctx, &msg) {
            let _ = writeln!(stdout, "{}", serde_json::to_string(&resp).unwrap_or_default());
            let _ = stdout.flush();
        }
    }
}

/// Streamable HTTP 传输（无状态模式）：仅响应 POST /mcp，绑定 127.0.0.1。
fn run_http(ctx: ToolContext, port: u16) {
    let rt = tokio::runtime::Runtime::new().expect("tokio runtime");
    rt.block_on(async move {
        let ctx = Arc::new(ctx);
        let app = axum::Router::new()
            .route("/mcp", axum::routing::any(handle_mcp))
            .fallback(not_found)
            .layer(axum::extract::DefaultBodyLimit::disable()) // 4MB 上限由 handler 自查（400 中文口径）
            .with_state(ctx);
        let addr = std::net::SocketAddr::from(([127, 0, 0, 1], port));
        // stdout 被 MCP 客户端用作 stdio 通道，日志一律走 stderr
        eprintln!("[mcp] Streamable HTTP 已启动: http://127.0.0.1:{port}/mcp");
        let listener = match tokio::net::TcpListener::bind(addr).await {
            Ok(l) => l,
            Err(e) => {
                eprintln!("[mcp] 端口绑定失败 127.0.0.1:{port}: {e}");
                std::process::exit(1);
            }
        };
        if let Err(e) = axum::serve(listener, app).await {
            eprintln!("[mcp] 服务异常退出: {e}");
            std::process::exit(1);
        }
    });
}

use axum::body::Body;
use axum::extract::State;
use axum::http::StatusCode;
use axum::response::Response;

/// 全响应 CORS 头（Electron setHeader 四件套——每个分支前置同一份）。
fn with_cors(mut resp: Response) -> Response {
    let headers = resp.headers_mut();
    headers.insert("access-control-allow-origin", "*".parse().unwrap());
    headers.insert("access-control-allow-methods", "POST, OPTIONS".parse().unwrap());
    headers.insert(
        "access-control-allow-headers",
        "Content-Type, mcp-session-id, mcp-protocol-version".parse().unwrap(),
    );
    headers.insert("access-control-expose-headers", "mcp-session-id".parse().unwrap());
    resp
}

fn json_body(status: StatusCode, value: Value) -> Response {
    let resp = Response::builder()
        .status(status)
        .header(axum::http::header::CONTENT_TYPE, "application/json")
        .body(Body::from(value.to_string()))
        .unwrap();
    with_cors(resp)
}

async fn not_found() -> Response {
    with_cors(json_body(StatusCode::NOT_FOUND, json!({ "error": "Not Found" })))
}

/// POST /mcp 主处理；OPTIONS → 204；非 POST → 405（无状态模式仅支持 POST）。
async fn handle_mcp(State(ctx): State<Arc<ToolContext>>, req: axum::extract::Request) -> Response {
    let method = req.method().clone();
    if method == axum::http::Method::OPTIONS {
        return with_cors(Response::builder().status(StatusCode::NO_CONTENT).body(Body::empty()).unwrap());
    }
    if method != axum::http::Method::POST {
        let mut resp = json_body(
            StatusCode::METHOD_NOT_ALLOWED,
            json!({ "error": "Method Not Allowed（无状态模式仅支持 POST）" }),
        );
        resp.headers_mut().insert("allow", "POST, OPTIONS".parse().unwrap());
        return with_cors(resp);
    }
    // 请求体读取（上限 +1 字节探测——超限走 400 中文口径而非 axum 默认 413）
    let body = match axum::body::to_bytes(req.into_body(), MAX_BODY_BYTES + 1).await {
        Ok(b) => b,
        Err(_) => return with_cors(json_body(StatusCode::BAD_REQUEST, json!({ "error": "请求体超过大小上限" }))),
    };
    if body.len() > MAX_BODY_BYTES {
        return with_cors(json_body(StatusCode::BAD_REQUEST, json!({ "error": "请求体超过大小上限" })));
    }
    let msg: Value = match serde_json::from_slice::<Value>(&body) {
        Ok(v) => v,
        Err(_) => return with_cors(json_body(StatusCode::BAD_REQUEST, json!({ "error": "请求体不是合法 JSON" }))),
    };
    // 批处理数组支持（与 stdio 同口径）
    let resp = if let Some(arr) = msg.as_array() {
        let responses: Vec<Value> = arr.iter().filter_map(|item| server::handle_message(&ctx, item)).collect();
        if responses.is_empty() {
            json!({})
        } else {
            json!(responses)
        }
    } else {
        match server::handle_message(&ctx, &msg) {
            Some(resp) => resp,
            None => json!({}),
        }
    };
    with_cors(json_body(StatusCode::OK, resp))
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