//! C109 网页剪藏主进程编排（Electron src/main/clip-service.ts 移植）。
//!
//! fetch 面（clip:fetch）：URL 校验（scheme 白名单 http/https——危险协议阻断；私网地址
//! 不拦截——单人本地工具语义）+ ureq 限长限时抓取（FETCH_* 常量单源复用——Electron
//! constants 同款纪律）+ 元数据提取（lib.rs link-fetcher 词族复用：decode_body/
//! extract_title/extract_favicon）+ 任何失败降级 ok 信封零抛错（仅 URL 校验 VALIDATION
//! 抛错面）。标题口径：失败面 title 空 = 渲染层错误态判别；非 HTML/空正文 = title
//! hostname 兜底携带。clip 无 og:title 回退（link-fetcher 才有——词族差异如实登记）。
//!
//! save 面（clip:save——§4.5 写序编排）：① build_clip_note 草稿（空 bodyMarkdown =
//! 提取失败降级面推断——payload 零 degraded 键唯一诚实判别）→ favicon 既有键携带 →
//! create（降级 = link 型零图本地化直接返回；正常 = body 合成披露首行 + 远程图 URL
//! 暂存）→ read_with_mtime fresh 基准；② 逐图：scan_remote_image_urls（预标记
//! degradedImages 跳过）→ download_clip_image → media.save_image 魔数探测本地化 →
//! 收集映射（单图失败降级保留远程 URL 零阻断）；③ 零映射 = skip update（零 pointless
//! write 零历史快照噪音）；有映射 = rewrite_remote_images + update（mtime 乐观锁）→
//! best-effort 重读基准（失败零阻断——update 响应为兜底真值）。

use std::collections::{HashMap, HashSet};
use std::io::Read;
use std::time::Duration;

use kb_core::clip::{build_clip_note, rewrite_remote_images, scan_remote_image_urls, ClipSnapshot};
use kb_core::media_service::MediaService;
use kb_core::note_service::{NoteService, WriteOptions};
use kb_core::types::Note;
use kb_core::CoreError;
use serde::{Deserialize, Serialize};

use crate::{decode_body, extract_favicon, extract_title, FETCH_ACCEPT, FETCH_MAX_BYTES, FETCH_TIMEOUT_MS, FETCH_UA};

// ---- 频道载荷（ipc.ts ClipFetchPayload/ClipFetchResult/ClipSavePayload 同形）----

/// clip:fetch 载荷（目标网页地址——scheme 白名单主进程校验面）。
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ClipFetchPayloadRust {
    #[serde(default)]
    pub url: String,
}

/// clip:fetch 结果（ok 信封降级面——抓取失败/正文不可用零抛错；可选键缺省不携）。
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ClipFetchResult {
    /// 来源链接（URL 构造归一后——笔记 meta.url 同源）。
    pub source_url: String,
    /// 页面标题（extract_title ?? hostname——失败面空串 = 渲染层错误态判别）。
    pub title: String,
    /// favicon（link[rel*=icon] 优先回退站点根 /favicon.ico——既有键有则携带）。
    #[serde(skip_serializing_if = "Option::is_none")]
    pub favicon: Option<String>,
    /// 原始 HTML（限长后全文——提取在渲染层 §4.4 两层分离）。
    #[serde(skip_serializing_if = "Option::is_none")]
    pub body_html: Option<String>,
    /// 降级标记（抓取失败/非 HTML/空正文面——C02 元数据行为基线；缺省 = 正常在位）。
    #[serde(skip_serializing_if = "Option::is_none")]
    pub degraded: Option<bool>,
    /// 降级原因（中文——HTTP 状态码/超时/网络/非 HTML/空正文词族）。
    #[serde(skip_serializing_if = "Option::is_none")]
    pub degrade_reason: Option<String>,
}

/// clip:save 载荷（落笔记编排 §4.5——零 degraded 键：空 bodyMarkdown = 提取失败降级面推断）。
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ClipSavePayloadRust {
    /// 来源链接（meta.url 既有键复用——零 front-matter 新键）。
    #[serde(default)]
    pub source_url: String,
    /// 笔记标题（页面标题可改——空 → URL 兜底词族 build_clip_note fallback）。
    #[serde(default)]
    pub title: String,
    /// favicon（既有键有则携带 §4.5——零自动打标 tags 零触达）。
    #[serde(default)]
    pub favicon: Option<String>,
    /// 提取 Markdown 原文（渲染层序列化产物——字节级落笔记 body；远程图 URL 暂存待本地化）。
    #[serde(default)]
    pub body_markdown: String,
    /// 提取期已标记降级图（渲染层预标记 URL 清单——跳过本地化远程保留）。
    #[serde(default)]
    pub degraded_images: Option<Vec<String>>,
}

// ---- URL 校验（fetch/save 两域共用前置）----

/// URL 校验：构造校验 + scheme 白名单 http/https——危险协议阻断（javascript:/file:/data:
/// 构造可达但协议拒绝）；私网地址不拦截（单人本地工具语义——link-fetcher 现状同族）。
/// 非法 → Validation 中文（渲染层近场校验前置 + 主进程防御双层）。
fn validate_clip_url(raw: &str) -> Result<url::Url, CoreError> {
    let trimmed = raw.trim();
    let parsed = url::Url::parse(trimmed).map_err(|_| CoreError::Validation("地址格式无效".into()))?;
    if parsed.scheme() != "http" && parsed.scheme() != "https" {
        return Err(CoreError::Validation("仅支持 http/https 网页地址".into()));
    }
    Ok(parsed)
}

// ---- 超时判别（ureq 口径——ai_client 同族：source 链 io::Error TimedOut 或消息含 timed out）----

fn is_timeout_err(e: &ureq::Error) -> bool {
    match e {
        ureq::Error::Transport(t) => is_transport_timeout(t),
        ureq::Error::Status(_, _) => false, // 状态响应非超时族
    }
}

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

fn is_io_timeout(e: &std::io::Error) -> bool {
    e.kind() == std::io::ErrorKind::TimedOut || e.to_string().contains("timed out")
}

/// 降级结果构造（fetch 面统一出口——degraded=true + 中文原因 + title 按口径携带）。
fn degraded_result(href: &str, title: &str, favicon: Option<String>, reason: &str) -> ClipFetchResult {
    ClipFetchResult {
        source_url: href.to_string(),
        title: title.to_string(),
        favicon,
        body_html: None,
        degraded: Some(true),
        degrade_reason: Some(reason.to_string()),
    }
}

// ---- clip:fetch 编排 ----

/// fetchClipSnapshot 移植——用户显式触发出网（§10 数据边界①：触发 = 用户输入 URL +
/// 点击抓取，应用零主动行为）。任何失败降级 ok 信封零抛错；仅 URL 非法 VALIDATION 抛错。
pub fn fetch_clip_snapshot(url_raw: &str) -> Result<ClipFetchResult, CoreError> {
    let parsed = validate_clip_url(url_raw)?;
    let href = parsed.as_str().to_string(); // = TS parsed.href（URL 构造归一）
    let origin = parsed.origin().ascii_serialization();
    let host = parsed.host_str().unwrap_or("").to_string();
    let agent = ureq::AgentBuilder::new()
        .timeout(Duration::from_millis(FETCH_TIMEOUT_MS))
        .build();
    let resp = match agent
        .get(&href)
        .set("User-Agent", FETCH_UA)
        .set("Accept", FETCH_ACCEPT)
        .call()
    {
        Ok(r) => r,
        Err(e) => {
            // ureq 2.x 口径：非 2xx → Err(Status)（HTTP 状态码词族）；Transport → 超时/网络判别。
            // 降级元数据面（C02 行为基线）；title 空 = 渲染层错误态判别
            let reason = match &e {
                ureq::Error::Status(status, _) => format!("HTTP {status}"),
                ureq::Error::Transport(_) => {
                    if is_timeout_err(&e) { "请求超时".to_string() } else { "网络不可达或请求失败".to_string() }
                }
            };
            return Ok(degraded_result(&href, "", None, &reason));
        }
    };
    if !(200..300).contains(&resp.status()) {
        return Ok(degraded_result(&href, "", None, &format!("HTTP {}", resp.status())));
    }
    let content_type = resp.header("content-type").map(|s| s.to_string());
    let mut buf = Vec::new();
    if let Err(e) = resp.into_reader().by_ref().take(FETCH_MAX_BYTES as u64).read_to_end(&mut buf) {
        let reason = if is_io_timeout(&e) { "请求超时" } else { "网络不可达或请求失败" };
        return Ok(degraded_result(&href, "", None, reason));
    }
    // 非 HTML 资源：元数据面携带（hostname 标题 + 默认 favicon——link-fetcher 同族），
    // 正文不可用降级（渲染层降级卡面——link 收藏元数据行为可达）
    if let Some(ct) = content_type.as_deref() {
        let ct_lower = ct.to_ascii_lowercase();
        if !(ct_lower.contains("text/html") || ct_lower.contains("application/xhtml")) {
            return Ok(degraded_result(
                &href,
                &host,
                Some(extract_favicon("", &origin)),
                "目标不是 HTML 页面，正文不可用",
            ));
        }
    }
    let html = decode_body(&buf, content_type.as_deref());
    if html.trim().is_empty() {
        return Ok(degraded_result(
            &href,
            &host,
            Some(extract_favicon("", &origin)),
            "页面正文为空",
        ));
    }
    Ok(ClipFetchResult {
        source_url: href,
        title: extract_title(&html).unwrap_or(host),
        favicon: Some(extract_favicon(&html, &origin)),
        body_html: Some(html),
        degraded: None,
        degrade_reason: None,
    })
}

// ---- clip:save 编排 ----

/// 单图下载（FETCH_TIMEOUT_MS/FETCH_MAX_BYTES 复用——扩展名判定归 media.save_image
/// 魔数探测面——未识别格式 Err 入失败降级计数）。
fn download_clip_image(url: &str) -> Result<Vec<u8>, String> {
    let agent = ureq::AgentBuilder::new()
        .timeout(Duration::from_millis(FETCH_TIMEOUT_MS))
        .build();
    let resp = match agent.get(url).set("User-Agent", FETCH_UA).call() {
        Ok(r) => r,
        // ureq 2.x 口径：非 2xx → Err(Status)（Electron ValidationError 词族对等）
        Err(ureq::Error::Status(status, _)) => return Err(format!("图片下载失败: HTTP {status}")),
        Err(e) => return Err(format!("图片下载失败: {e}")),
    };
    if !(200..300).contains(&resp.status()) {
        return Err(format!("图片下载失败: HTTP {}", resp.status()));
    }
    let mut buf = Vec::new();
    resp.into_reader()
        .by_ref()
        .take(FETCH_MAX_BYTES as u64)
        .read_to_end(&mut buf)
        .map_err(|e| format!("图片下载失败: {e}"))?;
    if buf.is_empty() {
        return Err("图片内容为空".into());
    }
    Ok(buf)
}

/// saveClipNote 移植（§4.5 写序）——正常 = note 型全文笔记，降级 = link 型 C02 元数据
/// 笔记。失败保内容：URL/元数据必落（create 必成功面）。
pub fn save_clip_note(notes: &NoteService, media: &MediaService, payload: ClipSavePayloadRust) -> Result<Note, CoreError> {
    let parsed = validate_clip_url(&payload.source_url)?;
    let href = parsed.as_str().to_string();
    let markdown = payload.body_markdown;
    // 空 body = 提取失败降级面推断（payload 零 degraded 键——§4.3 verbatim 契约内唯一诚实判别）
    let degraded = markdown.trim().is_empty();
    let fetched_at = chrono::Utc::now().to_rfc3339_opts(chrono::SecondsFormat::Millis, true); // 保存编排时刻口径
    let media_refs = scan_remote_image_urls(&markdown);
    let snapshot = ClipSnapshot {
        url: href.clone(),
        title: payload.title,
        fetched_at: fetched_at.clone(),
        markdown: markdown.clone(),
        media_refs,
        degraded,
        degrade_reason: degraded.then(|| "正文提取失败".to_string()),
    };
    let mut draft = build_clip_note(&snapshot, &fetched_at).map_err(CoreError::Validation)?;
    // favicon 既有键有则携带（§4.5——零新键；build_clip_note 契约面外编排补充）
    let favicon = payload.favicon.unwrap_or_default();
    let favicon = favicon.trim();
    if !favicon.is_empty() {
        draft.meta.favicon = Some(favicon.to_string());
    }

    if degraded {
        // 降级笔记：link 型元数据面——创建必成功（EARS）；零图本地化（空 body 零图可扫）
        return notes.create(&draft, &WriteOptions::default());
    }

    // ① create——body = 来源披露首行 + 提取 Markdown 原文（远程图 URL 暂存；披露行在
    //    快照组装期合成，非构造后改写——build_clip_note 字节级透传契约不变）
    let composed = format!("> 来源：{href} · 剪藏时间：{fetched_at}\n\n{markdown}");
    draft.body = composed.clone();
    let created = notes.create(&draft, &WriteOptions::default())?;
    let note_id = created.meta.id.clone();
    let note_rel = created.relative_path.clone();
    // mtime 基准（§4.5——create 响应不携 mtime：create 后即读 fresh 基准；图片下载窗口期
    // 外部写 → 乐观锁 Conflict 诚实信封）
    let base = notes.read_with_mtime(&note_id)?;

    // ② 逐图本地化（预标记 degradedImages——渲染层提取期面 v1 零产出契约完整性预留：
    //    预标记图跳过下载保留远程并计入披露计数）
    let pre_marked: HashSet<String> = payload.degraded_images.unwrap_or_default().into_iter().collect();
    let targets: Vec<String> = scan_remote_image_urls(&composed).into_iter().filter(|u| !pre_marked.contains(u)).collect();
    let mut mapping: HashMap<String, String> = HashMap::new();
    for image_url in &targets {
        match download_clip_image(image_url).and_then(|buf| media.save_image(&note_rel, &buf, None).map_err(|e| e.to_string())) {
            Ok(rel) => {
                mapping.insert(image_url.clone(), rel);
            }
            Err(_) => {
                // 单图失败降级：保留远程 URL（不丢内容——正文文本完整图引用退化远程面 §4.5）
            }
        }
    }
    // 零本地图 = body 零改动 → skip update（零 pointless write 零历史快照噪音；
    // 失败/预标记图保留远程由渲染层剩余计数披露承载）
    if mapping.is_empty() {
        return Ok(created);
    }

    // ③ body 重写 + update（mtime 乐观锁——基准 fresh）
    let rewritten = rewrite_remote_images(&composed, &mapping);
    let mut patch = created.clone();
    patch.body = rewritten;
    let updated = notes.update(&note_id, &patch, base.mtime)?;
    // 写成功后 best-effort 重读基准纪律（§4.5——失败零阻断：update 响应为兜底真值）
    match notes.read_with_mtime(&note_id) {
        Ok(fresh) => Ok(fresh.note),
        Err(_) => Ok(updated),
    }
}

// ---- 测试（本地 HTTP 服务器夹具——零真实网络纪律）----

#[cfg(test)]
mod tests {
    #![allow(non_snake_case)]

    use super::*;
    use kb_core::types::NoteType;
    use kb_core::vault::{MediaLayout, VaultService};
    use std::io::Write;
    use std::net::TcpListener;

    /// 本地 HTTP 服务器夹具：按路径路由响应（GET 无 body——读到 \r\n\r\n 即响应）。
    fn start_server(route: impl Fn(&str) -> Vec<u8> + Send + 'static) -> String {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let addr = listener.local_addr().unwrap();
        std::thread::spawn(move || {
            for stream in listener.incoming() {
                let mut stream = match stream {
                    Ok(s) => s,
                    Err(_) => break,
                };
                let mut buf = Vec::new();
                let mut tmp = [0u8; 1024];
                loop {
                    match stream.read(&mut tmp) {
                        Ok(0) => break,
                        Ok(n) => {
                            buf.extend_from_slice(&tmp[..n]);
                            if buf.windows(4).any(|w| w == b"\r\n\r\n") || buf.len() > 65536 {
                                break;
                            }
                        }
                        Err(_) => break,
                    }
                }
                let req = String::from_utf8_lossy(&buf).to_string();
                let path = req
                    .lines()
                    .next()
                    .and_then(|l| l.split(' ').nth(1))
                    .unwrap_or("/")
                    .to_string();
                let resp = route(&path);
                let _ = stream.write_all(&resp);
                let _ = stream.flush();
            }
        });
        format!("http://{}", addr)
    }

    /// HTTP 响应构造（状态行 + 可选 Content-Type + Content-Length + body）。
    fn http_resp(status: &str, ctype: Option<&str>, body: &[u8]) -> Vec<u8> {
        let mut out = format!("HTTP/1.1 {status}\r\n").into_bytes();
        if let Some(ct) = ctype {
            out.extend_from_slice(format!("Content-Type: {ct}\r\n").as_bytes());
        }
        out.extend_from_slice(format!("Content-Length: {}\r\n\r\n", body.len()).as_bytes());
        out.extend_from_slice(body);
        out
    }

    /// PNG 魔数夹具（detect_image_ext：len>8 + \x89PNG 头——媒体本地化魔数探测面）。
    fn png_bytes() -> Vec<u8> {
        let mut v = vec![0x89, b'P', b'N', b'G', 0x0d, 0x0a, 0x1a, 0x0a];
        v.extend(std::iter::repeat(0u8).take(16));
        v
    }

    fn test_vault() -> (VaultService, NoteService, MediaService) {
        let dir = tempfile::tempdir().unwrap();
        // dir 生命周期：tempdir guard drop 即删目录——测试内保活（Arc 持有路径字符串无济于事，
        // 用 leak 语义替代：std::mem::forget 不释放 guard）
        let path = dir.path().to_str().unwrap().to_string();
        let vault = VaultService::new(&path, MediaLayout::Flat).unwrap();
        vault.init().unwrap();
        let notes = NoteService::new(vault.clone());
        let media = MediaService::new(vault.clone());
        std::mem::forget(dir); // 测试进程级目录——进程退出 OS 回收
        (vault, notes, media)
    }

    fn save_payload(source_url: &str, title: &str, markdown: &str) -> ClipSavePayloadRust {
        ClipSavePayloadRust {
            source_url: source_url.into(),
            title: title.into(),
            favicon: None,
            body_markdown: markdown.into(),
            degraded_images: None,
        }
    }

    #[test]
    fn fetch_正常_html_标题_favicon_body() {
        let base = start_server(|path| {
            if path == "/article" {
                http_resp(
                    "200 OK",
                    Some("text/html; charset=utf-8"),
                    b"<html><head><title>\xe7\xb4\xab\xe6\xb0\xb4\xe6\x99\xb6\xe6\xb4\x9e</title><link rel=\"icon\" href=\"/icon.png\"></head><body><p>hi</p></body></html>",
                )
            } else {
                http_resp("404 Not Found", None, b"")
            }
        });
        let url = format!("{base}/article");
        let result = fetch_clip_snapshot(&url).unwrap();
        assert_eq!(result.source_url, url, "sourceUrl = URL 构造归一");
        assert_eq!(result.title, "紫水晶洞", "extract_title 词族复用");
        assert!(result.degraded.is_none(), "正常面 degraded 缺省不携");
        assert!(result.body_html.as_deref().unwrap().contains("<p>hi</p>"), "bodyHtml 原文");
        assert!(
            result.favicon.as_deref().unwrap().ends_with("/icon.png"),
            "favicon link[rel*=icon] 解析: {:?}",
            result.favicon
        );
    }

    #[test]
    fn fetch_http_500_降级() {
        let base = start_server(|_| http_resp("500 Internal Server Error", None, b""));
        let result = fetch_clip_snapshot(&format!("{base}/x")).unwrap();
        assert_eq!(result.degraded, Some(true));
        assert_eq!(result.degrade_reason.as_deref(), Some("HTTP 500"), "HTTP 状态码词族逐字");
        assert_eq!(result.title, "", "失败面 title 空 = 渲染层错误态判别");
        assert!(result.body_html.is_none());
    }

    #[test]
    fn fetch_非html_降级_hostname_携带() {
        let base = start_server(|_| http_resp("200 OK", Some("image/png"), &png_bytes()));
        let result = fetch_clip_snapshot(&format!("{base}/pic.png")).unwrap();
        assert_eq!(result.degraded, Some(true));
        assert_eq!(result.degrade_reason.as_deref(), Some("目标不是 HTML 页面，正文不可用"));
        assert_eq!(result.title, "127.0.0.1", "hostname 标题兜底");
        assert_eq!(result.favicon.as_deref(), Some(format!("{base}/favicon.ico").as_str()), "默认 favicon 回退");
    }

    #[test]
    fn fetch_空正文_降级() {
        let base = start_server(|_| http_resp("200 OK", Some("text/html"), b"   \n  "));
        let result = fetch_clip_snapshot(&format!("{base}/empty")).unwrap();
        assert_eq!(result.degraded, Some(true));
        assert_eq!(result.degrade_reason.as_deref(), Some("页面正文为空"));
        assert_eq!(result.title, "127.0.0.1", "hostname 兜底携带");
    }

    #[test]
    fn fetch_连接拒绝_降级() {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let dead = format!("http://{}", listener.local_addr().unwrap());
        drop(listener);
        let result = fetch_clip_snapshot(&dead).unwrap();
        assert_eq!(result.degraded, Some(true));
        assert_eq!(result.degrade_reason.as_deref(), Some("网络不可达或请求失败"), "网络异常族词族逐字");
        assert_eq!(result.title, "");
    }

    #[test]
    fn fetch_校验拒绝_双面() {
        let err = fetch_clip_snapshot("javascript:alert(1)").unwrap_err();
        assert_eq!(err.to_string(), "仅支持 http/https 网页地址", "危险协议拒绝逐字");
        let err2 = fetch_clip_snapshot("not a url").unwrap_err();
        assert_eq!(err2.to_string(), "地址格式无效", "构造失败拒绝逐字");
    }

    #[test]
    fn save_降级_空正文_link型_零本地图() {
        let (_vault, notes, media) = test_vault();
        let payload = ClipSavePayloadRust {
            favicon: Some(" http://x.example/icon.ico ".into()), // trim 后携带
            ..save_payload("https://example.com/broken", "降级页", "  ")
        };
        let note = save_clip_note(&notes, &media, payload).unwrap();
        assert_eq!(note.meta.note_type, NoteType::Link, "降级 = link 型 C02 元数据行为");
        assert_eq!(note.meta.url.as_deref(), Some("https://example.com/broken"));
        assert!(note.body.starts_with("> 网页剪藏降级笔记"), "披露 body 在位");
        assert_eq!(note.meta.favicon.as_deref(), Some("http://x.example/icon.ico"), "favicon trim 携带");
    }

    #[test]
    fn save_正常_单图本地化_重写() {
        let png = png_bytes();
        let base = start_server(move |path| {
            if path == "/a.png" {
                http_resp("200 OK", Some("image/png"), &png)
            } else {
                http_resp("404 Not Found", None, b"")
            }
        });
        let (_vault, notes, media) = test_vault();
        let md = format!("![图]({base}/a.png)\n\n正文。\n");
        let note = save_clip_note(&notes, &media, save_payload(&format!("{base}/page"), "标题", &md)).unwrap();
        assert_eq!(note.meta.note_type, NoteType::Note, "正常 = note 型");
        assert!(note.body.starts_with(&format!("> 来源：{base}/page · 剪藏时间：")), "披露首行合成");
        // Flat 布局媒体路径 = media/<noteId>-<n>.<ext>（非 Flat 布局的 media/images/ 前缀）
        assert!(note.body.contains("media/") && note.body.contains("-0.png"), "远程 URL → 本地相对路径: {}", note.body);
        assert!(!note.body.contains("/a.png"), "重写后零远程残留");
    }

    #[test]
    fn save_图片下载失败_保留远程_skip_update() {
        let base = start_server(|_| http_resp("404 Not Found", None, b""));
        let (_vault, notes, media) = test_vault();
        let md = format!("![图]({base}/a.png)\n");
        let note = save_clip_note(&notes, &media, save_payload(&format!("{base}/page"), "标题", &md)).unwrap();
        assert!(note.body.contains("/a.png"), "单图失败降级：保留远程 URL（不丢内容）");
        assert!(!note.body.contains("media/"), "零映射 skip update——零 pointless write");
    }

    #[test]
    fn save_预标记图_跳过本地化() {
        let png = png_bytes();
        let base = start_server(move |path| {
            if path == "/a.png" {
                http_resp("200 OK", Some("image/png"), &png)
            } else {
                http_resp("404 Not Found", None, b"")
            }
        });
        let img_url = format!("{base}/a.png");
        let (_vault, notes, media) = test_vault();
        let md = format!("![图]({img_url})\n");
        let payload = ClipSavePayloadRust {
            degraded_images: Some(vec![img_url.clone()]),
            ..save_payload(&format!("{base}/page"), "标题", &md)
        };
        let note = save_clip_note(&notes, &media, payload).unwrap();
        assert!(note.body.contains(&img_url), "预标记图保留远程 URL");
        assert!(!note.body.contains("media/"), "预标记跳过下载——零本地化");
    }
}