//! 批 9 媒体本地 HTTP 服务器（Windows WebView2 视频/图片真流式面）。
//!
//! 为什么不走 wry 自定义协议：wry 0.58 WebView2 响应转换走 SHCreateMemStream
//! （windows crate：`cbinit: u32` + `slice.len().try_into().unwrap()`）——
//! ① 响应体 >4GB 必 TryFromIntError(PosOverflow) panic（no-unwind 上下文 → 进程
//! abort，实证 6.7GB 视频秒崩）；② 整体内存缓冲 + memstream 复制 = RAM 峰值 2×
//! 文件大小。Electron `stream: true` 特权流式面 wry 无等价物（asset 协议亦
//! read_to_end 整体缓冲）——127.0.0.1 本地 HTTP 服务器真流式补位：Chromium 网络栈
//! 原生流式 + Range（seek / moov 尾读不受影响）+ 零尺寸上限。
//!
//! 纪律：零新增依赖（std::net + std::thread）；仅 bind 127.0.0.1（零对外暴露面）；
//! 穿越防护/MIME/Range 与 kbmedia handler 同口径（纯函数复用同源防漂移）；bind 失败
//! 披露降级（eprintln——媒体面中断，托盘/主窗/其余功能不受影响）；kb_root = 独立
//! Arc 面（config_set 服务束重建不触碰，Electron currentKbRoot 动态读同缝）。

use std::io::{BufRead, BufReader, BufWriter, Read, Seek, Write};
use std::net::{TcpListener, TcpStream};
use std::path::PathBuf;
use std::sync::{Arc, Mutex};
use std::thread;

use crate::{kbmedia_mime, parse_byte_range, percent_decode};

/// 媒体端口（MCP 37321 相邻族——渲染层 toMediaUrl 同值注释锚点）。
pub const MEDIA_HTTP_PORT: u16 = 37322;
/// 请求头上限（畸形/超大头防御）。
const MAX_HEADER_BYTES: usize = 8 * 1024;
/// 流式块（64KB——kbmedia handler 读块同口径）。
const CHUNK: usize = 64 * 1024;

/// 启动（bind 失败 → Err，调用侧披露降级；连接 = thread-per-connection——媒体
/// 请求并发极低，无需池）。
pub fn start(kb_root: Arc<Mutex<String>>) -> std::io::Result<()> {
    let listener = TcpListener::bind(("127.0.0.1", MEDIA_HTTP_PORT))?;
    spawn(listener, kb_root)
}

/// 监听器面独立（测试 ephemeral 端口注入缝）。
fn spawn(listener: TcpListener, kb_root: Arc<Mutex<String>>) -> std::io::Result<()> {
    thread::spawn(move || {
        for stream in listener.incoming() {
            match stream {
                Ok(s) => {
                    let root = Arc::clone(&kb_root);
                    thread::spawn(move || {
                        let _ = serve(s, root);
                    });
                }
                Err(_) => break,
            }
        }
    });
    Ok(())
}

/// 单连接服务：请求行+头解析 → 文件决议 → 206/200 流式响应（Connection: close）。
fn serve(stream: TcpStream, kb_root: Arc<Mutex<String>>) -> std::io::Result<()> {
    let mut reader = BufReader::new(stream.try_clone()?);
    // 请求行 + 头行（读到空行 \r\n；8KB 上限——超限即弃）
    let mut head = Vec::new();
    let mut line = String::new();
    loop {
        line.clear();
        if reader.read_line(&mut line)? == 0 {
            return Ok(()); // 连接已关
        }
        head.extend_from_slice(line.as_bytes());
        if head.len() > MAX_HEADER_BYTES {
            return Ok(());
        }
        if line == "\r\n" {
            break;
        }
    }
    let head_text = String::from_utf8_lossy(&head);
    let mut lines = head_text.lines();
    let mut words = lines.next().unwrap_or("").split_whitespace();
    let method = words.next().unwrap_or("");
    let target = words.next().unwrap_or("");
    let mut range_header: Option<String> = None;
    for l in lines {
        if let Some((k, v)) = l.split_once(':') {
            if k.trim().eq_ignore_ascii_case("range") {
                range_header = Some(v.trim().to_string());
            }
        }
    }
    let mut w = BufWriter::new(stream);
    if method != "GET" {
        write_head(&mut w, 405, "Method Not Allowed", None, 0, None)?;
        return w.flush().map_err(Into::into);
    }
    // pathname → 文件（百分号解码 + 穿越段拒绝 + 边界闸 + is_file——kbmedia handler 同口径）
    let (abs, size, mime) = match resolve_file(target, &kb_root) {
        Some(t) => t,
        None => {
            write_head(&mut w, 404, "Not Found", None, 0, None)?;
            return w.flush().map_err(Into::into);
        }
    };
    let range = range_header.as_deref().and_then(|h| parse_byte_range(h, size));
    match range {
        // 206 区间流式（seek / moov 尾读面——Electron parseByteRange 同构）
        Some((start, end)) => {
            let want = end - start + 1;
            write_head(
                &mut w,
                206,
                "Partial Content",
                Some(mime),
                want,
                Some(format!("bytes {start}-{end}/{size}")),
            )?;
            stream_range(&mut w, &abs, start, want)?;
        }
        // 200 全量流式（Accept-Ranges 宣告 + Content-Length）
        None => {
            write_head(&mut w, 200, "OK", Some(mime), size, None)?;
            stream_range(&mut w, &abs, 0, size)?;
        }
    }
    w.flush().map_err(Into::into)
}

/// pathname 决议（失败 None → 404 同口径；纯函数面可测）。
fn resolve_file(target: &str, kb_root: &Arc<Mutex<String>>) -> Option<(PathBuf, u64, &'static str)> {
    let rel = percent_decode(target)?;
    let rel = rel.trim_start_matches('/');
    if rel.is_empty() || rel.split('/').any(|seg| seg == "..") {
        return None;
    }
    let root_str = kb_root.lock().ok()?.clone();
    if root_str.is_empty() {
        return None;
    }
    let root = PathBuf::from(root_str);
    let abs = root.join(rel);
    // 边界校验（drive 前缀注入亦被此闸拦截——kbmedia handler 同口径）
    if !abs.starts_with(&root) {
        return None;
    }
    let meta = std::fs::metadata(&abs).ok()?;
    if !meta.is_file() {
        return None;
    }
    Some((abs, meta.len(), kbmedia_mime(rel)))
}

/// 响应头（状态行 + 媒体头族 + Connection: close）。
fn write_head<W: Write>(
    w: &mut W,
    status: u16,
    reason: &str,
    mime: Option<&str>,
    length: u64,
    content_range: Option<String>,
) -> std::io::Result<()> {
    write!(w, "HTTP/1.1 {status} {reason}\r\n")?;
    if let Some(m) = mime {
        write!(w, "Content-Type: {m}\r\n")?;
    }
    write!(w, "Content-Length: {length}\r\nAccept-Ranges: bytes\r\n")?;
    if let Some(cr) = content_range {
        write!(w, "Content-Range: {cr}\r\n")?;
    }
    write!(w, "Connection: close\r\n\r\n")
}

/// 区间流式读（seek → 64KB 块 read→write_all——真流式零整体缓冲）。
fn stream_range<W: Write>(w: &mut W, path: &std::path::Path, start: u64, want: u64) -> std::io::Result<()> {
    let mut f = std::fs::File::open(path)?;
    f.seek(std::io::SeekFrom::Start(start))?;
    let mut left = want;
    let mut tmp = vec![0u8; CHUNK];
    while left > 0 {
        let chunk = (left as usize).min(CHUNK);
        let n = f.read(&mut tmp[..chunk])?;
        if n == 0 {
            break;
        }
        w.write_all(&tmp[..n])?;
        left -= n as u64;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::net::TcpStream;

    /// it1 常量锚点（渲染层 toMediaUrl 同值）。
    #[test]
    fn constant_anchors() {
        assert_eq!(MEDIA_HTTP_PORT, 37322);
    }

    /// 测试服务器（tempdir + ephemeral 端口——spawn 注入缝）。
    fn spawn_test_server(files: &[(&str, &[u8])]) -> (u16, tempfile::TempDir) {
        let dir = tempfile::tempdir().unwrap();
        for (name, content) in files {
            let p = dir.path().join(name);
            if let Some(parent) = p.parent() {
                std::fs::create_dir_all(parent).unwrap();
            }
            std::fs::write(p, content).unwrap();
        }
        let root = Arc::new(Mutex::new(dir.path().to_string_lossy().to_string()));
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let port = listener.local_addr().unwrap().port();
        spawn(listener, root).unwrap();
        (port, dir)
    }

    /// 回环客户端（GET + 可选 Range → (status, body)）。
    fn get(port: u16, path: &str, range: Option<&str>) -> (u16, Vec<u8>) {
        let mut s = TcpStream::connect(("127.0.0.1", port)).unwrap();
        let mut req = format!("GET {path} HTTP/1.1\r\nHost: 127.0.0.1\r\n");
        if let Some(r) = range {
            req.push_str(&format!("Range: {r}\r\n"));
        }
        req.push_str("\r\n");
        s.write_all(req.as_bytes()).unwrap();
        let mut buf = Vec::new();
        s.read_to_end(&mut buf).unwrap();
        let split = buf.windows(4).position(|w| w == b"\r\n\r\n").unwrap_or(buf.len());
        let head = String::from_utf8_lossy(&buf[..split]).to_string();
        let status: u16 = head
            .lines()
            .next()
            .unwrap()
            .split_whitespace()
            .nth(1)
            .unwrap()
            .parse()
            .unwrap();
        (status, buf[split + 4..].to_vec())
    }

    /// it2 206 区间流式（bytes=2-5 → "ell"）。
    #[test]
    fn loopback_206_slice() {
        let (port, _dir) = spawn_test_server(&[("media/a.mp4", b"hello world")]);
        let (status, body) = get(port, "/media/a.mp4", Some("bytes=2-5"));
        assert_eq!(status, 206);
        assert_eq!(body, b"llo ".to_vec()); // bytes=2-5 双端含 → 4 字节（inclusive 语义自证）
    }

    /// it3 200 全量流式（无 Range）。
    #[test]
    fn loopback_200_full() {
        let (port, _dir) = spawn_test_server(&[("media/a.mp4", b"hello world")]);
        let (status, body) = get(port, "/media/a.mp4", None);
        assert_eq!(status, 200);
        assert_eq!(body, b"hello world".to_vec());
    }

    /// it4 穿越防护（.. 段 → 404）。
    #[test]
    fn loopback_traversal_404() {
        let (port, _dir) = spawn_test_server(&[("media/a.mp4", b"x")]);
        let (status, _) = get(port, "/../secret", None);
        assert_eq!(status, 404);
    }

    /// it5 百分号解码还原（中文文件名段——encodeURIComponent 逐段编码同口径）。
    #[test]
    fn loopback_percent_decode() {
        let (port, _dir) = spawn_test_server(&[("视图.mp4", b"abc")]);
        let (status, body) = get(port, "/%E8%A7%86%E5%9B%BE.mp4", None);
        assert_eq!(status, 200);
        assert_eq!(body, b"abc".to_vec());
    }
}