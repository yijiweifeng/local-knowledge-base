//! 思源同步 批 6b：HTTP 客户端契约测试（假思源走真实 HTTP，对照 Electron 版
//! siyuan-client.ts 的探测六步 / 错误分类 / 流式上传下载语义）。

use std::io::{BufRead, BufReader, Read, Write};
use std::net::{TcpListener, TcpStream};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Duration;

use serde_json::{json, Value};

use kb_core::siyuan::client::{
    compare_versions, is_readonly_error, normalize_siyuan_base_url, sha256_hex, siyuan_endpoint_fp,
    siyuan_tested_fp, CallOpts, CreateDocRequest, DownloadFileOptions, SiyuanClient, SiyuanErrorKind,
    UploadAssetOptions,
};

type Handler = Arc<dyn Fn(&str, Vec<u8>) -> (u16, Vec<u8>) + Send + Sync>;

fn ok_json(data: Value) -> Vec<u8> {
    serde_json::to_vec(&json!({ "code": 0, "msg": "", "data": data })).unwrap()
}

/// 假思源：单线程 accept 循环（非阻塞轮询 + 短睡），按 path 分路由响应；Connection: close
fn spawn_fake(handler: Handler) -> (u16, Arc<AtomicBool>) {
    let listener = TcpListener::bind("127.0.0.1:0").unwrap();
    let port = listener.local_addr().unwrap().port();
    let shutdown = Arc::new(AtomicBool::new(false));
    let sd = shutdown.clone();
    std::thread::spawn(move || {
        listener.set_nonblocking(true).unwrap();
        while !sd.load(Ordering::Relaxed) {
            match listener.accept() {
                Ok((mut stream, _)) => {
                    let _ = handle_conn(&mut stream, &handler);
                }
                Err(_) => std::thread::sleep(Duration::from_millis(10)),
            }
        }
    });
    (port, shutdown)
}

fn handle_conn(stream: &mut TcpStream, handler: &Handler) -> std::io::Result<()> {
    let mut reader = BufReader::new(stream.try_clone()?);
    let mut line = String::new();
    if reader.read_line(&mut line)? == 0 {
        return Ok(());
    }
    let mut parts = line.split_whitespace();
    let _method = parts.next().unwrap_or("");
    let path = parts.next().unwrap_or("").to_string();
    let mut content_length = 0usize;
    loop {
        let mut h = String::new();
        if reader.read_line(&mut h)? == 0 {
            break;
        }
        let h = h.trim_end().to_string();
        if h.is_empty() {
            break;
        }
        if let Some((k, v)) = h.split_once(':') {
            if k.trim().eq_ignore_ascii_case("content-length") {
                content_length = v.trim().parse().unwrap_or(0);
            }
        }
    }
    let mut body = vec![0u8; content_length];
    if content_length > 0 {
        reader.read_exact(&mut body)?;
    }
    let (status, resp_body) = handler(&path, body);
    let head = format!(
        "HTTP/1.1 {} X\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
        status,
        resp_body.len()
    );
    stream.write_all(head.as_bytes())?;
    stream.write_all(&resp_body)?;
    stream.flush()?;
    Ok(())
}

fn client_at(port: u16) -> SiyuanClient {
    SiyuanClient::new(
        &format!("http://127.0.0.1:{port}"),
        Arc::new(|| "test-token".to_string()),
        Some(5_000),
    )
    .unwrap()
}

fn tz_row_handler(now_utc: i64, now_local: &str) -> Handler {
    let now_local = now_local.to_string();
    Arc::new(move |path: &str, body: Vec<u8>| -> (u16, Vec<u8>) {
        match path {
            "/api/system/version" => (200, ok_json(json!("3.9.0"))),
            "/api/notebook/lsNotebooks" => (
                200,
                ok_json(json!({ "notebooks": [
                    { "id": "nb1", "name": "笔记本", "icon": "x", "closed": false, "encrypted": false, "unlocked": true }
                ] })),
            ),
            "/api/query/sql" => {
                let body_str = String::from_utf8_lossy(&body).to_string();
                if body_str.contains("strftime") {
                    (
                        200,
                        ok_json(json!([{ "now_utc": now_utc, "now_local": now_local }])),
                    )
                } else {
                    (200, ok_json(json!([{ "probe": 1 }])))
                }
            }
            "/api/sqlite/flushTransaction" => (200, ok_json(Value::Null)),
            _ => (404, ok_json(Value::Null)),
        }
    })
}

#[test]
fn probe_success_maps_capabilities_and_result() {
    let now_utc: i64 = 1_767_225_600;
    let now_local = "2027-01-01 09:00:00";
    let (port, shutdown) = spawn_fake(tz_row_handler(now_utc, now_local));
    let client = client_at(port);
    let caps = client.probe_capabilities(None).unwrap();
    assert!(caps.ok);
    assert_eq!(caps.version.as_deref(), Some("3.9.0"));
    assert_eq!(caps.notebooks.len(), 1);
    assert!(!caps.readonly);
    assert!(!caps.timezone_probe_failed);
    // 偏移 = round((local_ms/1000 - utc_sec)/60)（与实现同式，验证管线接通）
    let local_ms = chrono::NaiveDate::from_ymd_opt(2027, 1, 1)
        .unwrap()
        .and_hms_opt(9, 0, 0)
        .unwrap()
        .and_utc()
        .timestamp_millis();
    let expected = (((local_ms as f64 / 1000.0) - now_utc as f64) / 60.0).round() as i64;
    assert_eq!(caps.timezone_offset_minutes, Some(expected));

    let result = SiyuanClient::build_connection_result(&caps);
    assert!(result.ok);
    assert!(result.message.starts_with("已连接 · 思源 3.9.0 · 1 个笔记本"));
    assert_eq!(result.notebook_count, Some(1));
    assert_eq!(result.readonly, Some(false));
    drop(shutdown);
}

#[test]
fn probe_version_too_low() {
    let handler: Handler = Arc::new(|path: &str, _body: Vec<u8>| match path {
        "/api/system/version" => (200, ok_json(json!("3.8.1"))),
        "/api/notebook/lsNotebooks" => (200, ok_json(json!({ "notebooks": [] }))),
        _ => (200, ok_json(Value::Null)),
    });
    let (port, _shutdown) = spawn_fake(handler);
    let client = client_at(port);
    let caps = client.probe_capabilities(None).unwrap();
    assert!(!caps.ok);
    assert_eq!(caps.kind, kb_core::siyuan::ConnectionKind::VersionTooLow);
    let result = SiyuanClient::build_connection_result(&caps);
    assert!(result.message.contains("版本过低"));
    assert!(result.message.contains("3.8.1"));
}

#[test]
fn probe_unreachable_and_token_invalid() {
    // 端口关闭 → unreachable
    let listener = TcpListener::bind("127.0.0.1:0").unwrap();
    let dead_port = listener.local_addr().unwrap().port();
    drop(listener);
    let client = client_at(dead_port);
    let caps = client.probe_capabilities(None).unwrap();
    assert!(!caps.ok);
    assert_eq!(caps.kind, kb_core::siyuan::ConnectionKind::Unreachable);
    let result = SiyuanClient::build_connection_result(&caps);
    assert!(result.message.contains("无法连接思源"));

    // lsNotebooks 401 → token-invalid
    let handler: Handler = Arc::new(|path: &str, _body: Vec<u8>| match path {
        "/api/system/version" => (200, ok_json(json!("3.9.0"))),
        "/api/notebook/lsNotebooks" => (401, b"{}".to_vec()),
        _ => (200, ok_json(Value::Null)),
    });
    let (port, _shutdown) = spawn_fake(handler);
    let client = client_at(port);
    let caps = client.probe_capabilities(None).unwrap();
    assert!(!caps.ok);
    assert_eq!(caps.kind, kb_core::siyuan::ConnectionKind::TokenInvalid);
    let result = SiyuanClient::build_connection_result(&caps);
    assert!(result.message.contains("Token 无效"));
}

#[test]
fn probe_cancel_before_start_is_aborted() {
    let (port, _shutdown) = spawn_fake(tz_row_handler(1_767_225_600, "2027-01-01 09:00:00"));
    let client = client_at(port);
    let cancel = AtomicBool::new(true);
    let err = client.probe_capabilities(Some(&cancel)).unwrap_err();
    assert_eq!(err.kind, SiyuanErrorKind::Aborted);
    assert_eq!(err.message, "请求已取消");
}

#[test]
fn sql_envelope_error_and_readonly_detection() {
    let handler: Handler = Arc::new(|_path: &str, _body: Vec<u8>| {
        (
            200,
            serde_json::to_vec(&json!({
                "code": -1,
                "msg": "当前实例为只读模式",
                "data": { "reason": "readonly", "commitState": "none" }
            }))
            .unwrap(),
        )
    });
    let (port, _shutdown) = spawn_fake(handler);
    let client = client_at(port);
    let err = client.sql("SELECT 1 AS probe LIMIT 1", None, None).unwrap_err();
    assert_eq!(err.kind, SiyuanErrorKind::Api);
    assert_eq!(err.message, "思源接口返回错误（code -1）");
    assert_eq!(err.api_code, Some(-1));
    assert_eq!(err.api_reason.as_deref(), Some("readonly"));
    assert_eq!(err.api_commit_state.as_deref(), Some("none"));
    assert!(is_readonly_error(&err));
    // 非只读 msg 的同 code 错误不算只读
    let handler2: Handler = Arc::new(|_path: &str, _body: Vec<u8>| {
        (200, serde_json::to_vec(&json!({ "code": -1, "msg": "其他错误", "data": null })).unwrap())
    });
    let (port2, _shutdown2) = spawn_fake(handler2);
    let client2 = client_at(port2);
    let err2 = client2.sql("SELECT 1 AS probe LIMIT 1", None, None).unwrap_err();
    assert!(!is_readonly_error(&err2));
}

#[test]
fn unparseable_response_and_bad_doc_id() {
    let handler: Handler = Arc::new(|_path: &str, _body: Vec<u8>| (200, b"not json".to_vec()));
    let (port, _shutdown) = spawn_fake(handler);
    let client = client_at(port);
    let err = client.sql("SELECT 1 AS probe LIMIT 1", None, None).unwrap_err();
    assert_eq!(err.message, "思源接口返回了无法解析的内容");

    // 文档 ID 形态校验先于网络调用
    let err = client
        .create_doc_by_parent(
            &CreateDocRequest {
                notebook: "nb".into(),
                parent_id: None,
                id: "bad-id".into(),
                title: "t".into(),
                markdown: "m".into(),
                tags: None,
            },
            &CallOpts::default(),
        )
        .unwrap_err();
    assert!(err.message.contains("思源文档 ID 不合法"));
}

#[test]
fn upload_asset_streams_multipart_with_progress() {
    let file_bytes: Vec<u8> = (0..5000u32).map(|i| (i % 251) as u8).collect();
    let dir = tempfile::TempDir::new().unwrap();
    let src = dir.path().join("a.png");
    std::fs::write(&src, &file_bytes).unwrap();

    let recorded = Arc::new(Mutex::new(Vec::<u8>::new()));
    let rec = recorded.clone();
    let handler: Handler = Arc::new(move |_path: &str, body: Vec<u8>| {
        *rec.lock().unwrap() = body;
        (
            200,
            ok_json(json!({ "succFiles": [
                { "index": 0, "name": "a.png", "path": "/assets/20270102/a.png" }
            ] })),
        )
    });
    let (port, _shutdown) = spawn_fake(handler);
    let client = client_at(port);

    let last = Arc::new(Mutex::new((0u64, 0u64)));
    let last_cb = last.clone();
    let progress: Arc<dyn Fn(u64, u64) + Send + Sync> =
        Arc::new(move |written, total| *last_cb.lock().unwrap() = (written, total));

    let result = client
        .upload_asset(UploadAssetOptions {
            local_path: &src,
            file_name: None,
            cancel: None,
            on_progress: Some(progress),
        })
        .unwrap();
    assert_eq!(result.path, "/assets/20270102/a.png");
    assert_eq!(result.name, "a.png");

    // 服务端收到的 body：multipart 头 + 文件字节 + 尾；Content-Length 与进度 total 一致
    let body = recorded.lock().unwrap().clone();
    let body_str = String::from_utf8_lossy(&body).to_string();
    assert!(body_str.contains(r#"filename="a.png""#));
    assert!(body_str.contains("Content-Disposition: form-data; name=\"file[]\""));
    // 尾界：footer 形态 "\r\n--{boundary}--\r\n"
    assert!(body.ends_with(b"--\r\n"));
    // 文件字节完整落在 body 中
    let file_start = body_str.find("application/octet-stream\r\n\r\n").unwrap() + "application/octet-stream\r\n\r\n".len();
    assert_eq!(&body[file_start..file_start + file_bytes.len()], file_bytes.as_slice());
    // 进度：最终 written == size，total == header + size + footer
    let (written, total) = *last.lock().unwrap();
    assert_eq!(written, file_bytes.len() as u64);
    assert_eq!(total as usize, body.len());
}

#[test]
fn download_file_writes_bytes_and_no_tmp_leftover() {
    let dir = tempfile::TempDir::new().unwrap();
    let dest = dir.path().join("assets").join("x.png");
    let payload: Vec<u8> = vec![0xDE, 0xAD, 0xBE, 0xEF, 1, 2, 3];
    let expected = payload.clone();
    let handler: Handler = Arc::new(move |_path: &str, _body: Vec<u8>| (200, payload.clone()));
    let (port, _shutdown) = spawn_fake(handler);
    let client = client_at(port);
    client
        .download_file(
            "/assets/20270102/x.png",
            &dest,
            &DownloadFileOptions { cancel: None, on_progress: None },
        )
        .unwrap();
    assert_eq!(std::fs::read(&dest).unwrap(), expected);
    // 无 tmp 残留
    let leftovers: Vec<_> = std::fs::read_dir(dir.path().join("assets"))
        .unwrap()
        .filter_map(|e| e.ok())
        .filter(|e| e.file_name().to_string_lossy().contains(".tmp"))
        .collect();
    assert!(leftovers.is_empty());
}

#[test]
fn pure_helpers_versions_fingerprints_and_url() {
    assert_eq!(compare_versions("3.9.0", "3.9.0"), 0);
    assert_eq!(compare_versions("3.10.1", "3.9.0"), 1);
    assert_eq!(compare_versions("v3.9", "3.9.0"), 0);
    assert_eq!(compare_versions("3.9.0-nightly", "3.9.0"), 0);
    assert_eq!(compare_versions("garbage", "3.9.0"), 0);

    assert_eq!(
        sha256_hex("abc"),
        "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
    );
    // 地址指纹：末尾斜杠归一后同值；Token 指纹随 Token 变
    assert_eq!(siyuan_endpoint_fp("http://h:6806/"), siyuan_endpoint_fp("http://h:6806"));
    assert_ne!(siyuan_tested_fp("http://h:6806", "t1"), siyuan_tested_fp("http://h:6806", "t2"));
    assert_eq!(siyuan_tested_fp("http://h:6806/", "t"), siyuan_tested_fp("http://h:6806", "t"));

    assert!(normalize_siyuan_base_url("ftp://x").is_err());
    assert!(normalize_siyuan_base_url("http://h:6806 a").is_err());
    assert_eq!(normalize_siyuan_base_url("  http://h:6806/  ").unwrap(), "http://h:6806");
}