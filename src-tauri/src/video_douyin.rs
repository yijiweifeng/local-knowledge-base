//! 抖音隐窗引导（Electron video-cookies.ts + video-douyin.ts 对等移植，Tauri 隐窗等价面）。
//!
//! cookie 引导：隐藏 WebviewWindow 加载 douyin.com，轮询导出 Argus 关键 cookie
//! （s_v_web_id/ttwid——页面 JS 异步设置）为 Netscape cookies.txt 供 yt-dlp --cookies 透传。
//! 自写解析：隐窗加载真实视频页，initialization_script 注入 fetch/XHR hook 捕获页面
//! 自己收到的 detail 响应（真浏览器指纹 + 页面自带签名，绕过一切校验），取 play_addr
//! 无水印直链；验证码中间页显示窗口交用户过验证并延长等待。
//! 失败/超时/无数据一律返回 None 交回退（yt-dlp + cookie 引导），不阻断、不弹窗。
//!
//! 偏差登记：①Electron 的 bytedance:// 等外部协议拦截未移植（Tauri 导航钩子面差异——
//! 验证码通过后页面可能拉起系统「打开方式」对话框，不影响解析结果）；②cookie 过滤按
//! 域名含 douyin（Electron session 全量导出等价面）。

use std::sync::atomic::{AtomicUsize, Ordering};
use std::time::{Duration, Instant};

use kb_core::video::{DouyinResolved, parse_douyin_detail};

use crate::video_fetcher::mkdtemp;

/// 隐窗加载默认超时（弱网放宽；超时即降级，不等页面）
const COOKIE_LOAD_TIMEOUT: Duration = Duration::from_millis(20_000);
/// 加载完成后额外等待 JS cookie 落地的轮询上限
const ARGUS_WAIT: Duration = Duration::from_millis(6_000);
const POLL: Duration = Duration::from_millis(300);
/// Argus 校验关键 cookie 名
const ARGUS_COOKIE_NAMES: [&str; 2] = ["s_v_web_id", "ttwid"];

/// 隐窗抓取 detail 响应的轮询上限（弱网放宽）
const RESOLVE_TIMEOUT: Duration = Duration::from_millis(20_000);
/// 出现验证码后交用户过验证的额外等待上限
const CAPTCHA_WAIT: Duration = Duration::from_millis(180_000);
/// 验证码检测起点（3s 内标题未稳定属正常加载）
const CAPTCHA_DETECT_AFTER: Duration = Duration::from_millis(3_000);

/// eval_with_callback 结果回传等待上限（webview 线程卡死防御）
const EVAL_RECV_TIMEOUT: Duration = Duration::from_millis(2_000);

static WINDOW_SEQ: AtomicUsize = AtomicUsize::new(0);

fn next_label(prefix: &str) -> String {
    format!(
        "{prefix}-{}-{}",
        std::process::id(),
        WINDOW_SEQ.fetch_add(1, Ordering::SeqCst)
    )
}

/// 页面上下文 hook：拦截 fetch/XHR，把 detail 响应体存到 window.__kbDetail
/// （Electron HOOK_SRC 逐字——initialization_script 于页面脚本前注入主世界）。
const HOOK_SRC: &str = r#"window.__kbDetail = '';
try {
  var of = window.fetch;
  window.fetch = function () {
    var p = of.apply(this, arguments);
    p.then(function (r) { try { if (r.url && r.url.indexOf('aweme/v1/web/aweme/detail') >= 0) r.clone().text().then(function (t) { window.__kbDetail = t; }); } catch (e) {} });
    return p;
  };
  var oo = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (m, u) { this.__u = String(u); return oo.apply(this, arguments); };
  var os = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send = function () {
    this.addEventListener('load', function () { try { if (this.__u && this.__u.indexOf('aweme/v1/web/aweme/detail') >= 0 && this.responseType !== 'blob') window.__kbDetail = this.responseText; } catch (e) {} });
    return os.apply(this, arguments);
  };
} catch (e) {}
"#;

/// 单条 cookie → Netscape 格式行（制表符分隔：域/子域标志/路径/secure/过期/名/值）
fn to_netscape_line(c: &tauri::webview::cookie::Cookie<'_>) -> String {
    let domain = c.domain().unwrap_or("");
    let include_subdomains = if domain.starts_with('.') { "TRUE" } else { "FALSE" };
    // 会话 cookie（无过期）→ 0（Netscape 口径：永不过期）
    let expiration = c
        .expires()
        .and_then(|e| e.datetime())
        .map(|dt| dt.unix_timestamp())
        .unwrap_or(0);
    format!(
        "{domain}\t{include_subdomains}\t{}\t{}\t{expiration}\t{}\t{}",
        c.path().unwrap_or("/"),
        if c.secure() == Some(true) { "TRUE" } else { "FALSE" },
        c.name(),
        c.value()
    )
}

/// eval_with_callback 取 JS 表达式结果（JSON 序列化回传——字符串带引号，反序列化还原）
fn eval_string(win: &tauri::webview::WebviewWindow, js: &str) -> String {
    let (tx, rx) = std::sync::mpsc::channel();
    if win.eval_with_callback(js, move |v| {
        let _ = tx.send(v);
    })
    .is_err() {
        return String::new();
    }
    let raw = rx.recv_timeout(EVAL_RECV_TIMEOUT).unwrap_or_default();
    // 结果被序列化为 JSON 字符串（"..."）——还原；非合法 JSON 原样返回（数字等形态防御）
    serde_json::from_str::<String>(&raw).unwrap_or(raw)
}

/// 隐窗加载 douyin.com 并导出 cookie 为 Netscape cookies.txt。
/// 加载失败/超时/无 cookie 一律返回 None（交降级，不抛错）。
pub fn export_douyin_cookies(app: &tauri::AppHandle) -> Option<String> {
    let label = next_label("kb-douyin-cookies");
    let win = tauri::WebviewWindowBuilder::new(
        app,
        &label,
        tauri::WebviewUrl::External("https://www.douyin.com".parse().ok()?),
    )
    .visible(false)
    .build()
    .ok()?;

    // 轮询 cookie 直至 Argus 关键 cookie 落地或总窗口用尽（加载 20s + 落地 6s）
    let deadline = Instant::now() + COOKIE_LOAD_TIMEOUT + ARGUS_WAIT;
    let mut cookies: Vec<tauri::webview::cookie::Cookie<'static>> = Vec::new();
    loop {
        if let Ok(all) = win.cookies() {
            let filtered: Vec<_> = all
                .into_iter()
                .filter(|c| c.domain().unwrap_or("").contains("douyin"))
                .collect();
            if filtered.iter().any(|c| ARGUS_COOKIE_NAMES.contains(&c.name())) || Instant::now() >= deadline {
                cookies = filtered;
                break;
            }
        }
        if Instant::now() >= deadline {
            break;
        }
        std::thread::sleep(POLL);
    }
    let _ = win.destroy();

    if cookies.is_empty() {
        return None;
    }
    let dir = mkdtemp("kb-douyin-cookies-");
    let file = dir.join("cookies.txt");
    let header = "# Netscape HTTP Cookie File\n# 由 exportDouyinCookies 隐窗引导导出（抖音 Argus 凭证）";
    let mut content = String::from(header);
    content.push('\n');
    for c in &cookies {
        content.push_str(&to_netscape_line(c));
        content.push('\n');
    }
    std::fs::write(&file, content).ok()?;
    Some(file.to_string_lossy().to_string())
}

/// 隐窗加载抖音视频页并捕获 detail 响应，返回无水印直链等元数据。
/// 抖音风控验证码中间页：检测到即显示窗口交用户过验证并延长等待（验证后页面自动继续）。
/// 加载失败/超时/无数据返回 None（交回退，不抛错）。
pub fn resolve_douyin(app: &tauri::AppHandle, url: &str, on_captcha: &dyn Fn()) -> Option<DouyinResolved> {
    let label = next_label("kb-douyin-hook");
    let win = tauri::WebviewWindowBuilder::new(
        app,
        &label,
        tauri::WebviewUrl::External(url.parse().ok()?),
    )
    .visible(false)
    .initialization_script(HOOK_SRC)
    .build()
    .ok()?;

    let start = Instant::now();
    let mut deadline = start + RESOLVE_TIMEOUT;
    let mut captcha_shown = false;
    let mut raw = String::new();
    while Instant::now() < deadline {
        raw = eval_string(&win, "window.__kbDetail || ''");
        if !raw.is_empty() {
            break;
        }
        // 抖音风控验证码中间页：显示窗口交用户过验证，并延长等待（验证后页面自动继续）
        if !captcha_shown && start.elapsed() >= CAPTCHA_DETECT_AFTER {
            let title = eval_string(&win, "document.title || ''");
            if title.contains("验证码") {
                captcha_shown = true;
                on_captcha();
                let _ = win.show();
                let _ = win.set_focus();
                deadline = Instant::now() + CAPTCHA_WAIT;
            }
        }
        std::thread::sleep(POLL);
    }
    let _ = win.destroy();
    if raw.is_empty() {
        return None;
    }
    parse_douyin_detail(&raw, url)
}