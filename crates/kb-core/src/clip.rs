//! C109 网页剪藏快照——快照模型/构造规则 + 远程图扫描/重写纯函数面
//! （Electron src/shared/clip-snapshot.ts 移植）。
//!
//! 零 DOM 零 IO 纯函数：buildClipNote 草稿构造 + scanRemoteImageUrls/rewriteRemoteImages
//! （main 编排双端同源面）。ClipBlock 九族 + serializeClipBlocks 序列化层为渲染层消费
//! 纯函数（renderer/lib/clip-extract.ts 直接 import shared TS——前端 verbatim 消费，
//! Rust 侧零移植，ai-selection 同款裁定）；fetch/save 编排归 src-tauri clip.rs
//! （Electron main/clip-service.ts 同构）。
//!
//! 测试面：clip-snapshot.test.ts 10 例移植（buildClipNote 契约全集——it1 七键形状锁 /
//! it2 正常构造 / it3 模型合规 / it4 重复独立 / it5 透传契约 / it6-it7 降级路径 /
//! it8-it10 校验拒绝面）+ scan/rewrite 补充例（Rust 侧新增——TS 测试面零覆盖，
//! 编排面支撑）。
//!
//! 思源兼容：剪藏笔记 = 普通 Markdown 笔记（front-matter 零新键 OQ7 零触发；favicon
//! 既有键携带归 src-tauri 编排面）。

use std::collections::{HashMap, HashSet};

use regex::Regex;

use crate::types::{FrontMatter, Note, NoteType};

// ---- 快照模型（it1 七键钉死面——Rust struct 键集编译期保证，degrade_reason 仅降级携带）----

/// 剪藏快照（七键模型——degrade_reason 仅降级形态可选携带）。
#[derive(Debug, Clone)]
pub struct ClipSnapshot {
    /// 来源链接（url trim 空 → build_clip_note Err 校验拒绝面——it8 契约）。
    pub url: String,
    /// 页面标题（空串 → URL 兜底词族 fallback 非空——it9）。
    pub title: String,
    /// 抓取/编排时间（ISO 8601——\d{4}-\d{2}-\d{2}T 判别族 it10）。
    pub fetched_at: String,
    /// 提取 Markdown 原文（body 字节级透传渲染输入契约——it5 零改写；降级形态空串）。
    pub markdown: String,
    /// 媒体引用清单（远程图 URL 盘点——scan_remote_image_urls 同源填充）。
    pub media_refs: Vec<String>,
    /// 降级标记（true = 提取失败 → link 型 C02 元数据行为——it6/it7）。
    pub degraded: bool,
    /// 降级原因（仅 degraded=true 形态携带——it1 七键全集判别面）。
    pub degrade_reason: Option<String>,
}

// ---- 构造规则（build_clip_note——测试契约权威面）----

/// 剪藏快照 → Note 草稿构造（纯函数零 IO——落盘编排归 src-tauri clip）。
/// - 正常：type=note + meta.url 来源链接 + title 透传 + body=markdown 字节级透传（it2/it5）；
/// - 降级：type=link（C02 元数据行为同族——link:save 先例口径）+ url/title 保留 +
///   body=披露标记文案非空（失败事实披露载体——「不得丢内容」数据面）；
/// - id=UUID（it3/it4 两 id 互异零去重）；created_at/updated_at=now_iso 注入（固定时钟
///   单测纪律）；relative_path=''（草稿形态——落盘时补全）；tags 零自动打标。
/// - url trim 空 → Err 中文校验拒绝（shared 零 core import 方向纪律的 Rust 对等——
///   校验拒绝语义承载，错误类型 = String 消息）。
pub fn build_clip_note(snapshot: &ClipSnapshot, now_iso: &str) -> Result<Note, String> {
    let url = snapshot.url.trim();
    if url.is_empty() {
        return Err("剪藏快照缺少来源链接（url 为空）——校验拒绝面（it8 契约）".into());
    }
    let title_raw = snapshot.title.trim();
    let title = if title_raw.is_empty() { url.to_string() } else { title_raw.to_string() }; // 空标题 → URL 兜底词族（it9）
    let meta = FrontMatter {
        id: uuid::Uuid::new_v4().to_string(),
        note_type: if snapshot.degraded { NoteType::Link } else { NoteType::Note },
        title,
        tags: vec![],
        url: Some(url.to_string()),
        summary: None,
        favicon: None,
        created_at: now_iso.to_string(),
        updated_at: now_iso.to_string(),
        custom: None,
    };
    let body = if snapshot.degraded {
        // 降级 = link 型 C02 元数据行为（EARS「降级为既有 C02 元数据行为并披露、不得丢内容
        // 不得报错崩溃」）：body = 来源披露 + 元数据（标题/URL/抓取时间）披露文案（§4.5
        // verbatim 要素齐备；非空 it6）
        [
            "> 网页剪藏降级笔记：正文提取失败，已保留元数据——可手动编辑补充。".to_string(),
            format!("> 标题：{}", meta.title),
            format!("> 来源：{}", url),
            format!("> 抓取时间：{}", snapshot.fetched_at),
        ]
        .join("\n")
    } else {
        snapshot.markdown.clone() // 字节级透传（渲染输入契约零改写——it2/it5）
    };
    Ok(Note { meta, body, relative_path: String::new(), absolute_path: None, encrypted: None })
}

// ---- 远程图扫描/重写（§4.5 写序编排纯函数面——main 与渲染层双端同源）----

/// 图片语法正则（扫描面——alt 任意 + http/https src；TS /!\[[^\]]*\]\((https?:\/\/[^)\s]+)\)/g 同口径）。
fn image_scan_re() -> Regex {
    Regex::new(r"!\[[^\]]*\]\((https?://[^)\s]+)\)").expect("图片扫描正则编译")
}

/// 远程图 URL 扫描：图片语法内 http/https src（去重保序；data:/相对路径/非图片语法链接
/// 零触达——桌面推演 scan 族四例收敛口径）。
pub fn scan_remote_image_urls(markdown: &str) -> Vec<String> {
    let re = image_scan_re();
    let mut seen = HashSet::new();
    let mut out = Vec::new();
    for caps in re.captures_iter(markdown) {
        let src = caps[1].to_string();
        if seen.insert(src.clone()) {
            out.push(src);
        }
    }
    out
}

/// 图片语法正则（重写面——alt 捕获 + http/https src；TS /!\[([^\]]*)\]\((https?:\/\/[^)\s]+)\)/g 同口径）。
fn image_rewrite_re() -> Regex {
    Regex::new(r"!\[([^\]]*)\]\((https?://[^)\s]+)\)").expect("图片重写正则编译")
}

/// body 重写：远程图 URL → 本地相对路径（仅图片语法内替换——同 URL 的普通链接不误伤；
/// 未映射 URL 与 alt 原样保留——单图失败降级「保留远程 URL」数据面）。
pub fn rewrite_remote_images(markdown: &str, mapping: &HashMap<String, String>) -> String {
    let re = image_rewrite_re();
    re.replace_all(markdown, |caps: &regex::Captures| {
        let alt = &caps[1];
        let src = &caps[2];
        match mapping.get(src) {
            Some(local) => format!("![{alt}]({local})"),
            None => caps[0].to_string(),
        }
    })
    .into_owned()
}