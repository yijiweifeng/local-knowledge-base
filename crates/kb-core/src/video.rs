//! 视频下载纯函数面（Electron src/main/video-fetcher.ts + src/shared/video-note.ts 移植）。
//!
//! 零 Electron / 零 IO 依赖：yt-dlp 输出行解析、链接校验与抖音归一、错误中文映射、
//! 时长/日期格式化、抖音 detail JSON 解析。编排面（spawn/引擎下载/取消）在 src-tauri
//! video_fetcher 承载，本模块供其与其单测共用。

use std::sync::OnceLock;

use regex::Regex;

use serde::{Deserialize, Serialize};

/// 取消文案（Electron shared/cancel.ts CANCELLED_MESSAGE 同款）
pub const CANCELLED_MESSAGE: &str = "已取消";

/// 下载格式选择（Electron video-fetcher FORMAT_SPEC 逐字）：
/// 优先 H.264(avc1)+AAC 的 MP4 合并档 → 任意 best 合并转 MP4 → avc1 优先单文件 → 最佳单文件。
/// 倒数第二档 avc1 护栏：抖音 play_addr 单文件流可能 h265/bytevc1，<video> 无 h265 解码会黑屏。
pub const FORMAT_SPEC: &str =
    "bv*[vcodec^=avc1][ext=mp4]+ba[acodec^=mp4a][ext=m4a]/bv*[ext=mp4]+ba[ext=m4a]/b[vcodec^=avc1][ext=mp4]/b";

/// 抖音视频页元数据（自写解析产出；video-fetcher 与 douyin 模块共用）
#[derive(Debug, Clone)]
pub struct DouyinResolved {
    pub aweme_id: String,
    pub title: String,
    pub author: Option<String>,
    pub duration_seconds: Option<u64>,
    pub upload_date: Option<String>,
    pub description: Option<String>,
    pub webpage_url: String,
    /// play_addr 无水印直链（可能多条 CDN，取首条）
    pub play_urls: Vec<String>,
}

/// 视频元数据（IPC 面；Electron shared/types.ts VideoInfo 对齐）
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct VideoInfo {
    /// 用户输入的原始链接（归一后）
    pub url: String,
    pub title: String,
    /// 上传者/频道名
    #[serde(skip_serializing_if = "Option::is_none")]
    pub uploader: Option<String>,
    /// 时长（秒）
    #[serde(skip_serializing_if = "Option::is_none")]
    pub duration_seconds: Option<u64>,
    /// 发布日期（YYYY-MM-DD，已尽力格式化）
    #[serde(skip_serializing_if = "Option::is_none")]
    pub upload_date: Option<String>,
    /// 内容简介（站点原文，可能较长）
    #[serde(skip_serializing_if = "Option::is_none")]
    pub description: Option<String>,
    /// 官方页面地址（与输入链接可能不同）
    #[serde(skip_serializing_if = "Option::is_none")]
    pub webpage_url: Option<String>,
}

/// 视频下载/引擎准备进度（IPC 事件面；Electron shared/types.ts VideoProgress 对齐）
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct VideoProgress {
    /// engine=下载引擎 parse=解析元数据 download=下载视频 merge=合并转码 copy=入库复制
    pub phase: String,
    /// 0-100；未知时为 null（UI 显示不确定态动画）——恒序列化（null 不省略）
    pub percent: Option<f64>,
    /// 下载速度（如 1.23MiB/s）
    #[serde(skip_serializing_if = "Option::is_none")]
    pub speed: Option<String>,
    /// 剩余时间（如 00:12）
    #[serde(skip_serializing_if = "Option::is_none")]
    pub eta: Option<String>,
    /// 面向用户的阶段说明
    #[serde(skip_serializing_if = "Option::is_none")]
    pub message: Option<String>,
}

impl VideoProgress {
    pub fn new(phase: &str) -> Self {
        VideoProgress {
            phase: phase.to_string(),
            percent: None,
            speed: None,
            eta: None,
            message: None,
        }
    }
    pub fn with_message(mut self, message: &str) -> Self {
        self.message = Some(message.to_string());
        self
    }
    pub fn with_percent(mut self, percent: Option<f64>) -> Self {
        self.percent = percent;
        self
    }
}

/// yt-dlp 输出行解析结果（Electron YtDlpLineUpdate 对齐）
#[derive(Debug, Clone)]
pub struct YtDlpLineUpdate {
    /// "download" | "merge"
    pub phase: &'static str,
    pub percent: Option<f64>,
    pub speed: Option<String>,
    pub eta: Option<String>,
    pub message: Option<String>,
}

// ---- 正则族（OnceLock 懒编译；模式与 Electron 逐字）----

fn re_progress_pct() -> &'static Regex {
    static R: OnceLock<Regex> = OnceLock::new();
    R.get_or_init(|| Regex::new(r"\[download\]\s+([\d.]+)%").unwrap())
}
fn re_speed() -> &'static Regex {
    static R: OnceLock<Regex> = OnceLock::new();
    R.get_or_init(|| Regex::new(r"(?i)\bat\s+([\d.]+\s*[KMGT]i?B/s)").unwrap())
}
fn re_eta() -> &'static Regex {
    static R: OnceLock<Regex> = OnceLock::new();
    R.get_or_init(|| Regex::new(r"ETA\s+([\d:-]+)").unwrap())
}
fn re_fragment() -> &'static Regex {
    static R: OnceLock<Regex> = OnceLock::new();
    R.get_or_init(|| Regex::new(r"\[download\]\s+Fragment\s+(\d+)\s+of\s+(\d+)").unwrap())
}
fn re_merge() -> &'static Regex {
    static R: OnceLock<Regex> = OnceLock::new();
    R.get_or_init(|| Regex::new(r"(?i)\[(Merger|Merging formats|XWorker)\]").unwrap())
}
fn re_extract_audio() -> &'static Regex {
    static R: OnceLock<Regex> = OnceLock::new();
    R.get_or_init(|| Regex::new(r"(?i)\[ExtractAudio\]").unwrap())
}
fn re_error() -> &'static Regex {
    static R: OnceLock<Regex> = OnceLock::new();
    R.get_or_init(|| Regex::new(r"(?s)^\s*\[ERROR\]:\s*(.+)$").unwrap())
}
fn re_printed_path() -> &'static Regex {
    static R: OnceLock<Regex> = OnceLock::new();
    R.get_or_init(|| Regex::new(r"^(?:[A-Za-z]:[\\/].*|^\/.*).\.[A-Za-z0-9]{2,4}$").unwrap())
}

/// 解析 yt-dlp 单行输出为进度更新（无进度信息返回 null）。
/// 覆盖：百分比进度行、HLS 分片行、合并/转码行、ERROR 行（message 透传）；
/// 成品路径行（--print after_move:filepath 输出）返回 null——由调用方单独识别。
pub fn parse_yt_dlp_line(line: &str) -> Option<YtDlpLineUpdate> {
    if re_printed_path().is_match(line.trim()) {
        return None;
    }
    if let Some(c) = re_fragment().captures(line) {
        let cur: u64 = c[1].parse().unwrap_or(0);
        let total: u64 = c[2].parse().unwrap_or(0);
        return Some(YtDlpLineUpdate {
            phase: "download",
            percent: if total > 0 { Some((cur as f64 / total as f64 * 100.0).round()) } else { None },
            speed: None,
            eta: None,
            message: Some(format!("下载分片 {cur}/{total}")),
        });
    }
    if let Some(c) = re_progress_pct().captures(line) {
        if let Ok(value) = c[1].parse::<f64>() {
            if value.is_finite() {
                return Some(YtDlpLineUpdate {
                    phase: "download",
                    // TS 口径：Math.min(100, Math.round(value * 10) / 10)——一位小数舍入后钳制
                    percent: Some(((value * 10.0).round() / 10.0).min(100.0)),
                    speed: re_speed().captures(line).map(|m| m[1].to_string()),
                    eta: re_eta().captures(line).map(|m| m[1].to_string()),
                    message: None,
                });
            }
        }
    }
    if re_extract_audio().is_match(line) {
        return Some(YtDlpLineUpdate {
            phase: "merge",
            percent: Some(100.0),
            speed: None,
            eta: None,
            message: Some("提取音频并转 MP3…".into()),
        });
    }
    if re_merge().is_match(line) {
        return Some(YtDlpLineUpdate {
            phase: "merge",
            percent: Some(100.0),
            speed: None,
            eta: None,
            message: Some("合并音视频并转 MP4…".into()),
        });
    }
    if let Some(c) = re_error().captures(line) {
        return Some(YtDlpLineUpdate {
            phase: "download",
            percent: None,
            speed: None,
            eta: None,
            message: Some(c[1].trim().to_string()),
        });
    }
    None
}

/// 是否成品路径行（下载编排单独识别；Electron RE_PRINTED_PATH 同口径）
pub fn is_printed_path(line: &str) -> bool {
    re_printed_path().is_match(line.trim())
}

/// ERROR 行内容提取（下载编排错误收集；Electron RE_ERROR 同口径）
pub fn error_line_message(line: &str) -> Option<String> {
    re_error().captures(line).map(|c| c[1].trim().to_string())
}

/// 校验 http(s) 链接，非法 Err（中文文案逐字；Electron validateHttpUrl 同口径）
pub fn validate_http_url(raw: &str) -> Result<String, String> {
    let url = raw.trim();
    match url::Url::parse(url) {
        Ok(parsed) if parsed.scheme() == "http" || parsed.scheme() == "https" => Ok(parsed.as_str().to_string()),
        _ => Err("请输入合法的视频链接（http/https）".into()),
    }
}

/// 抖音 modal 链归一：任意 douyin.com 路径带 ?modal_id=<id> → www.douyin.com/video/<id>
/// （DouyinIE _VALID_URL 仅匹配 /video/<id>）；非该形态原样返回。
pub fn normalize_douyin_url(raw: &str) -> String {
    if let Ok(u) = url::Url::parse(raw) {
        let host = u.host_str().unwrap_or("");
        if host == "www.douyin.com" || host == "douyin.com" || host == "m.douyin.com" {
            if let Some((_key, value)) = u.query_pairs().find(|(k, _)| k == "modal_id") {
                let mid = value.into_owned();
                if !mid.is_empty() && mid.chars().all(|c| c.is_ascii_digit()) {
                    return format!("https://www.douyin.com/video/{mid}");
                }
            }
        }
    }
    raw.to_string()
}

/// 是否抖音域名链接（douyin.com 及子域；短链 v.douyin.com 同域）
pub fn is_douyin_url(url_str: &str) -> bool {
    match url::Url::parse(url_str) {
        Ok(u) => match u.host_str() {
            Some(h) => {
                static R: OnceLock<Regex> = OnceLock::new();
                let re = R.get_or_init(|| Regex::new(r"(^|\.)douyin\.com$").unwrap());
                re.is_match(h)
            }
            None => false,
        },
        Err(_) => false,
    }
}

/// 取文本尾部（错误信息展示用，避免超长 stderr 刷屏；字符口径）
pub fn tail(text: &str, max: usize) -> String {
    let t = text.trim();
    let chars: Vec<char> = t.chars().collect();
    if chars.len() <= max {
        t.to_string()
    } else {
        format!("…{}", chars[chars.len() - max..].iter().collect::<String>())
    }
}

/// yt-dlp 英文报错 → 中文可行动文案（分支顺序即优先级；未命中 None 保留原文）。
/// 小红书 300031 的报错也含「302」，必须先于抖音短链 redirect 分支判定。
pub fn map_video_error(detail: &str) -> Option<&'static str> {
    static R1: OnceLock<Regex> = OnceLock::new();
    let r1 = R1.get_or_init(|| Regex::new(r"(?i)may be deleted or geo-restricted").unwrap());
    if r1.is_match(detail) {
        return Some("视频不存在、已删除，或受地区/登录限制，请更换其他视频链接试试");
    }
    static R2: OnceLock<Regex> = OnceLock::new();
    let r2 = R2.get_or_init(|| Regex::new(r"300031|当前笔记暂时无法浏览").unwrap());
    if r2.is_match(detail) {
        return Some("该笔记暂无法浏览（链接缺少访问令牌或已下架），请粘贴 App 分享链接");
    }
    static R3: OnceLock<Regex> = OnceLock::new();
    let r3 = R3.get_or_init(|| Regex::new(r"(?i)No video formats").unwrap());
    if r3.is_match(detail) {
        return Some("该链接没有可下载的视频（图文笔记或视频已下架）");
    }
    static R4: OnceLock<Regex> = OnceLock::new();
    let r4 = R4.get_or_init(|| Regex::new(r"(?i)kuaishou").unwrap());
    if r4.is_match(detail) {
        return Some("暂不支持快手链接，抖音 / 小红书 / B 站 链接可正常下载");
    }
    static R5: OnceLock<Regex> = OnceLock::new();
    let r5 = R5.get_or_init(|| Regex::new(r"(?i)channels\.weixin|weixin\.qq\.com").unwrap());
    if r5.is_match(detail) {
        return Some("暂不支持微信视频号链接，抖音 / 小红书 / B 站 链接可正常下载");
    }
    static R6: OnceLock<Regex> = OnceLock::new();
    let r6 = R6.get_or_init(|| Regex::new(r"(?i)fresh cookies|cookies are needed|cookies are required").unwrap());
    if r6.is_match(detail) {
        return Some("抖音暂时需要登录校验，请稍后重试，或更换一条视频链接");
    }
    static R7: OnceLock<Regex> = OnceLock::new();
    let r7 = R7.get_or_init(|| Regex::new(r"(?i)signature expired|unable to refresh").unwrap());
    if r7.is_match(detail) {
        return Some("视频链接签名已过期，请重新复制抖音分享链接再试");
    }
    static R8: OnceLock<Regex> = OnceLock::new();
    let r8 = R8
        .get_or_init(|| Regex::new(r"v\.douyin\.com[^\n]*(?:redirect|302|location)|(?:redirect|302|location)[^\n]*v\.douyin\.com").unwrap());
    if r8.is_match(detail) {
        return Some("抖音短链接跳转失败，请检查网络后重试，或改用 www.douyin.com 长链接");
    }
    None
}

/// 秒 → h:mm:ss / m:ss；非法值返回 None（Electron formatDuration 同口径）
pub fn format_duration(seconds: Option<f64>) -> Option<String> {
    let seconds = seconds?;
    if !seconds.is_finite() || seconds <= 0.0 {
        return None;
    }
    let total = seconds.floor() as i64;
    let h = total / 3600;
    let m = (total % 3600) / 60;
    let s = total % 60;
    Some(if h > 0 {
        format!("{h}:{m:02}:{s:02}")
    } else {
        format!("{m}:{s:02}")
    })
}

/// yt-dlp upload_date（YYYYMMDD）→ YYYY-MM-DD；非 8 位数字原样返回，空值返回 None
pub fn format_upload_date(raw: Option<&str>) -> Option<String> {
    let v = raw?.trim();
    if v.is_empty() {
        return None;
    }
    static R: OnceLock<Regex> = OnceLock::new();
    let re = R.get_or_init(|| Regex::new(r"^(\d{4})(\d{2})(\d{2})$").unwrap());
    match re.captures(v) {
        Some(c) => Some(format!("{}-{}-{}", &c[1], &c[2], &c[3])),
        None => Some(v.to_string()),
    }
}

/// 从抖音链接取 aweme id（/video/<id> 或 ?modal_id=<id>）；短链 v.douyin.com 无 id 返回 None
pub fn extract_douyin_aweme_id(url_str: &str) -> Option<String> {
    let u = url::Url::parse(url_str).ok()?;
    static R: OnceLock<Regex> = OnceLock::new();
    let re = R.get_or_init(|| Regex::new(r"/video/(\d+)").unwrap());
    if let Some(c) = re.captures(u.path()) {
        return Some(c[1].to_string());
    }
    for (k, v) in u.query_pairs() {
        if k == "modal_id" && !v.is_empty() && v.chars().all(|c| c.is_ascii_digit()) {
            return Some(v.into_owned());
        }
    }
    None
}

fn str_field(v: &serde_json::Value) -> Option<String> {
    v.as_str().map(|s| s.trim()).filter(|s| !s.is_empty()).map(|s| s.to_string())
}

/// 抖音 create_time（秒）→ YYYY-MM-DD（本地时区口径——Electron new Date 同语义）
fn format_date_local(ts: i64) -> String {
    match chrono::DateTime::<chrono::Utc>::from_timestamp(ts, 0) {
        Some(dt) => dt.with_timezone(&chrono::Local).format("%Y-%m-%d").to_string(),
        None => String::new(),
    }
}

/// 解析页面捕获的 detail JSON → 结构化结果；结构异常返回 None
pub fn parse_douyin_detail(raw: &str, page_url: &str) -> Option<DouyinResolved> {
    let j: serde_json::Value = serde_json::from_str(raw).ok()?;
    let v = j.get("aweme_detail")?.as_object()?;
    let video = v.get("video").and_then(|x| x.as_object());
    let play_urls: Vec<String> = video
        .and_then(|x| x.get("play_addr"))
        .and_then(|x| x.get("url_list"))
        .and_then(|x| x.as_array())
        .map(|arr| arr.iter().filter_map(|u| u.as_str().map(|s| s.to_string()).filter(|s| !s.is_empty())).collect())
        .unwrap_or_default();
    let aweme_id = v
        .get("aweme_id")
        .and_then(str_field)
        .or_else(|| extract_douyin_aweme_id(page_url))
        .unwrap_or_default();
    let author = v.get("author").and_then(|a| a.get("nickname")).and_then(str_field);
    let desc = v.get("desc").and_then(str_field);
    let duration_seconds = v
        .get("duration")
        .and_then(|x| x.as_f64())
        .filter(|x| x.is_finite())
        .map(|ms| (ms / 1000.0).round() as u64);
    let upload_date = v
        .get("create_time")
        .and_then(|x| x.as_i64())
        .map(format_date_local)
        .filter(|s| !s.is_empty());
    Some(DouyinResolved {
        aweme_id: aweme_id.clone(),
        title: desc.clone().unwrap_or_else(|| "抖音视频".into()),
        author,
        duration_seconds,
        upload_date,
        description: desc,
        webpage_url: if aweme_id.is_empty() {
            page_url.to_string()
        } else {
            format!("https://www.douyin.com/video/{aweme_id}")
        },
        play_urls,
    })
}

#[cfg(test)]
mod tests {
    #![allow(non_snake_case)] // 中文测试名（语义即文档）
    use super::*;

    #[test]
    fn parse_yt_dlp_line_百分比进度行() {
        let upd = parse_yt_dlp_line("[download]  45.2% of 100.00MiB at  1.23MiB/s ETA 00:12").unwrap();
        assert_eq!(upd.phase, "download");
        assert_eq!(upd.percent, Some(45.2));
        assert_eq!(upd.speed.as_deref(), Some("1.23MiB/s"));
        assert_eq!(upd.eta.as_deref(), Some("00:12"));
    }

    #[test]
    fn parse_yt_dlp_line_无速度进度行与钳制() {
        let upd = parse_yt_dlp_line("[download] 100% of 10.50MiB").unwrap();
        assert_eq!(upd.percent, Some(100.0));
        assert_eq!(upd.speed, None);
        let upd = parse_yt_dlp_line("[download] 150.0% of 1.00MiB").unwrap();
        assert_eq!(upd.percent, Some(100.0), "百分比超过 100 时钳制");
    }

    #[test]
    fn parse_yt_dlp_line_HLS分片与合并与音频提取与ERROR() {
        let upd = parse_yt_dlp_line("[download] Fragment 3 of 10").unwrap();
        assert_eq!(upd.phase, "download");
        assert_eq!(upd.percent, Some(30.0));
        assert!(upd.message.unwrap().contains("3/10"));
        let upd = parse_yt_dlp_line("[Merger] Merging formats into \"download.mp4\"").unwrap();
        assert_eq!(upd.phase, "merge");
        assert!(upd.message.unwrap().contains("MP4"));
        let upd = parse_yt_dlp_line("[ExtractAudio] Destination: /tmp/kb-audio-xxx/audio.mp3").unwrap();
        assert_eq!(upd.phase, "merge");
        assert!(upd.message.unwrap().contains("MP3"));
        let upd = parse_yt_dlp_line("[ERROR]: unable to download webpage: HTTP Error 403").unwrap();
        assert!(upd.message.unwrap().contains("HTTP Error 403"));
    }

    #[test]
    fn parse_yt_dlp_line_成品路径与无关行() {
        assert!(parse_yt_dlp_line(r"C:\Users\test\Downloads\download.mp4").is_none());
        assert!(parse_yt_dlp_line("/tmp/kb-video-abc/download.mp4").is_none());
        assert!(parse_yt_dlp_line("[info] Requesting raw json").is_none());
        assert!(parse_yt_dlp_line("").is_none());
        assert!(parse_yt_dlp_line("some random log line").is_none());
        // is_printed_path / error_line_message 编排面同款
        assert!(is_printed_path("/tmp/kb-video-abc/download.mp4"));
        assert_eq!(error_line_message("[ERROR]: boom").as_deref(), Some("boom"));
    }

    #[test]
    fn validate_http_url_放行与拒绝() {
        assert_eq!(validate_http_url("  https://example.com/video/1  ").unwrap(), "https://example.com/video/1");
        assert_eq!(validate_http_url("http://a.b/c?d=1").unwrap(), "http://a.b/c?d=1");
        for bad in ["ftp://example.com/a.mp4", "file:///C:/a.mp4", "not a url", ""] {
            assert_eq!(validate_http_url(bad).unwrap_err(), "请输入合法的视频链接（http/https）");
        }
    }

    #[test]
    fn tail_短文本与超长截尾() {
        assert_eq!(tail("  boom  ", 300), "boom");
        let long = "x".repeat(500);
        let t = tail(&long, 100);
        assert!(t.starts_with('…'));
        assert_eq!(t.chars().count(), 101);
        assert!(t.ends_with('x'));
    }

    #[test]
    fn map_video_error_中文映射逐字() {
        // 解析期分支（error-map.test.ts 逐字）
        assert_eq!(
            map_video_error("ERROR: [Douyin] 7703565610995185238: Fresh cookies (not necessarily logged in) are needed"),
            Some("抖音暂时需要登录校验，请稍后重试，或更换一条视频链接")
        );
        assert_eq!(
            map_video_error("ERROR: [Douyin] 7703: play_addr signature expired unable to refresh"),
            Some("视频链接签名已过期，请重新复制抖音分享链接再试")
        );
        assert_eq!(
            map_video_error("ERROR: [Douyin] v.douyin.com redirect 302 location 跳转失败"),
            Some("抖音短链接跳转失败，请检查网络后重试，或改用 www.douyin.com 长链接")
        );
        assert_eq!(
            map_video_error("ERROR: Unsupported URL: https://v.kuaishou.com/abc"),
            Some("暂不支持快手链接，抖音 / 小红书 / B 站 链接可正常下载")
        );
        assert_eq!(
            map_video_error("ERROR: Unsupported URL: https://channels.weixin.qq.com/x"),
            Some("暂不支持微信视频号链接，抖音 / 小红书 / B 站 链接可正常下载")
        );
        // 小红书 300031 含「302」——分支顺序护栏：必须先归小红书
        assert_eq!(
            map_video_error("ERROR: [XiaoHongShu] 68faf889: HTTP 302 /404/sec_ error_code=300031 当前笔记暂时无法浏览"),
            Some("该笔记暂无法浏览（链接缺少访问令牌或已下架），请粘贴 App 分享链接")
        );
        assert_eq!(
            map_video_error("ERROR: [XiaoHongShu] 644f0a20: No video formats found!"),
            Some("该链接没有可下载的视频（图文笔记或视频已下架）")
        );
        assert_eq!(
            map_video_error("ERROR: [Generic] may be deleted or geo-restricted"),
            Some("视频不存在、已删除，或受地区/登录限制，请更换其他视频链接试试")
        );
        assert_eq!(map_video_error("完全无关的报错"), None, "未命中保留原文");
    }

    #[test]
    fn normalize_douyin_url_modal归一() {
        assert_eq!(
            normalize_douyin_url("https://www.douyin.com/jingxuan?modal_id=7720879889452141862"),
            "https://www.douyin.com/video/7720879889452141862"
        );
        assert_eq!(
            normalize_douyin_url("https://www.douyin.com/user/self?from_tab_name=main&modal_id=7723200781658246436&showSubTab="),
            "https://www.douyin.com/video/7723200781658246436"
        );
        assert_eq!(normalize_douyin_url("https://www.douyin.com/discover?modal_id=123"), "https://www.douyin.com/video/123");
        // 非 modal 形态原样返回
        assert_eq!(normalize_douyin_url("https://www.douyin.com/video/123"), "https://www.douyin.com/video/123");
        assert_eq!(normalize_douyin_url("https://v.douyin.com/abc/"), "https://v.douyin.com/abc/");
        assert_eq!(normalize_douyin_url("https://www.bilibili.com/video/BV1"), "https://www.bilibili.com/video/BV1");
        // modal_id 非纯数字或非法 URL 原样返回
        assert_eq!(normalize_douyin_url("https://www.douyin.com/jingxuan?modal_id=abc"), "https://www.douyin.com/jingxuan?modal_id=abc");
        assert_eq!(normalize_douyin_url("not a url"), "not a url");
    }

    #[test]
    fn is_douyin_url_域判定() {
        assert!(is_douyin_url("https://www.douyin.com/video/1"));
        assert!(is_douyin_url("https://v.douyin.com/abc/"));
        assert!(is_douyin_url("https://douyin.com/x"));
        assert!(!is_douyin_url("https://www.bilibili.com/video/BV1"));
        assert!(!is_douyin_url("not a url"));
        assert!(!is_douyin_url("https://douyin.com.evil.com/x"), "后缀伪装不算抖音域");
    }

    #[test]
    fn 日期时长格式化() {
        assert_eq!(format_upload_date(Some("20240315")).as_deref(), Some("2024-03-15"));
        assert_eq!(format_upload_date(Some(" 20240315 ")).as_deref(), Some("2024-03-15"));
        assert_eq!(format_upload_date(Some("not-a-date")).as_deref(), Some("not-a-date"));
        assert_eq!(format_upload_date(Some("   ")), None);
        assert_eq!(format_upload_date(None), None);
        assert_eq!(format_duration(Some(75.0)).as_deref(), Some("1:15"));
        assert_eq!(format_duration(Some(3671.0)).as_deref(), Some("1:01:11"));
        assert_eq!(format_duration(Some(0.0)), None);
        assert_eq!(format_duration(None), None);
    }

    #[test]
    fn extract_douyin_aweme_id_双形态() {
        assert_eq!(extract_douyin_aweme_id("https://www.douyin.com/video/7720879889452141862").as_deref(), Some("7720879889452141862"));
        assert_eq!(extract_douyin_aweme_id("https://www.douyin.com/jingxuan?modal_id=123").as_deref(), Some("123"));
        assert_eq!(extract_douyin_aweme_id("https://v.douyin.com/abc/"), None, "短链无 id");
        assert_eq!(extract_douyin_aweme_id("not a url"), None);
    }

    #[test]
    fn parse_douyin_detail_结构化() {
        let raw = r#"{"aweme_detail":{"aweme_id":"7703","desc":"描述文","author":{"nickname":"某UP"},"duration":15400,"create_time":1735689600,"video":{"play_addr":{"url_list":["https://cdn.a/play.mp4","","https://cdn.b/play.mp4"]}}}}"#;
        let d = parse_douyin_detail(raw, "https://www.douyin.com/video/7703").unwrap();
        assert_eq!(d.aweme_id, "7703");
        assert_eq!(d.title, "描述文");
        assert_eq!(d.author.as_deref(), Some("某UP"));
        assert_eq!(d.duration_seconds, Some(15));
        assert_eq!(d.play_urls, vec!["https://cdn.a/play.mp4".to_string(), "https://cdn.b/play.mp4".to_string()]);
        assert_eq!(d.webpage_url, "https://www.douyin.com/video/7703");
        // 无 desc → 默认标题；结构异常 → None
        let raw2 = r#"{"aweme_detail":{}}"#;
        let d2 = parse_douyin_detail(raw2, "https://www.douyin.com/video/9").unwrap();
        assert_eq!(d2.title, "抖音视频");
        assert!(d2.play_urls.is_empty());
        assert!(parse_douyin_detail("not json", "https://x/").is_none());
        assert!(parse_douyin_detail(r#"{"other":1}"#, "https://x/").is_none());
    }

    #[test]
    fn format_spec_avc1护栏() {
        // AC-2：首档（首个 / 之前）必须含 avc1 优先护栏；整串也必须出现 avc1
        assert!(FORMAT_SPEC.split('/').next().unwrap().contains("avc1"));
        assert!(FORMAT_SPEC.contains("avc1"));
    }
}