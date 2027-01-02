//! MarkdownConverter：本地 Markdown ↔ 思源 Markdown 的内容转换（设计 1.10，纯函数）。
//!
//! 硬约束（设计 8 / T02 完成判定）：本模块不做任何 IO——全部规则以集中常量表呈现
//! （风险 R8：真实环境取样后只改这里）。转换失败不抛错：原位置留占位、逐条列入
//! issues（简体中文），不连坐其他内容（P0-19）。
//!
//! regex 引擎不支持后行断言（?<!）：链接语法的「前面不是 !」用 map_links_no_bang
//! 手动扫描模拟（匹配前一字节为 `!` 即图片形态，跳过原样保留），与 TS 版 lookbehind 等价。

use std::collections::{HashMap, HashSet};
use std::sync::OnceLock;

use regex::{Captures, Regex};

// ---- 规则表（R8：集中管理，取样后调整只改这里） ----

/// 视频扩展名（小写，不含点）；与 MediaService 的视频白名单一致
const VIDEO_EXTS: &[&str] = &["mp4", "webm", "mov", "mkv", "avi", "m4v"];
/// 音频扩展名（小写，不含点）
const AUDIO_EXTS: &[&str] = &["mp3", "wav", "m4a", "ogg", "opus", "aac", "flac"];
/// 图片扩展名（小写，不含点）；其余附件一律按「其他」处理
const IMAGE_EXTS: &[&str] = &["png", "jpg", "jpeg", "gif", "webp", "svg", "bmp", "ico", "avif"];

/// 思源文档标题上限（码点；内核规范化限制 512，设计 1.10）
const TITLE_MAX_CODEPOINTS: usize = 512;

fn re_invisible() -> &'static Regex {
    static R: OnceLock<Regex> = OnceLock::new();
    // 零宽与不可见字符（标题清洗用）：软连字符/ZWSP/ZWNJ/ZWJ/LRM/RLM/word-joiner 系列/BOM
    R.get_or_init(|| Regex::new(r"[\u{00AD}\u{200B}-\u{200F}\u{2060}-\u{2064}\u{FEFF}]").expect("invisible"))
}

fn re_private_use() -> &'static Regex {
    static R: OnceLock<Regex> = OnceLock::new();
    // 私用区字符（标题清洗用）：BMP 私用区 + 两个补充私用区
    R.get_or_init(|| {
        Regex::new(r"[\u{E000}-\u{F8FF}\u{F0000}-\u{FFFFD}\u{100000}-\u{10FFFD}]").expect("private-use")
    })
}

fn re_tag_comma() -> &'static Regex {
    static R: OnceLock<Regex> = OnceLock::new();
    // 标签内逗号 → 「、」（P0-05：思源按逗号切分标签）
    R.get_or_init(|| Regex::new("[,，]").expect("tag-comma"))
}

fn re_image() -> &'static Regex {
    static R: OnceLock<Regex> = OnceLock::new();
    // Markdown 图片语法：![alt](target "title")；target 不允许含空白与右括号（本应用的媒体路径均无空格）
    R.get_or_init(|| Regex::new(r#"!\[([^\]]*)\]\(([^()\s]+)(?:\s+"[^"]*")?\)"#).expect("image"))
}

fn re_link() -> &'static Regex {
    static R: OnceLock<Regex> = OnceLock::new();
    // Markdown 链接语法（图片形态由 map_links_no_bang 按前一字节排除，等价 TS 的 (?<!!)）
    R.get_or_init(|| Regex::new(r#"\[([^\]]*)\]\(([^()\s]+)(?:\s+"[^"]*")?\)"#).expect("link"))
}

fn re_html_src() -> &'static Regex {
    static R: OnceLock<Regex> = OnceLock::new();
    // HTML 的 src 属性（video/audio/img/iframe/source；仅提取用）
    R.get_or_init(|| {
        Regex::new(r#"(?i)<(video|audio|img|iframe|source)\b[^>]*?\bsrc\s*=\s*"([^"]+)""#).expect("html-src")
    })
}

fn re_html_video() -> &'static Regex {
    static R: OnceLock<Regex> = OnceLock::new();
    // 完整的 <video> 元素（转换用：整标签替换为本地图片语法引用）
    R.get_or_init(|| {
        Regex::new(r#"(?i)<video\b[^>]*\bsrc\s*=\s*"([^"]+)"[^>]*>(?:\s*</video>)?"#).expect("html-video")
    })
}

fn re_html_audio() -> &'static Regex {
    static R: OnceLock<Regex> = OnceLock::new();
    // 完整的 <audio> 元素（转换用）
    R.get_or_init(|| {
        Regex::new(r#"(?i)<audio\b[^>]*\bsrc\s*=\s*"([^"]+)"[^>]*>(?:\s*</audio>)?"#).expect("html-audio")
    })
}

fn re_assets_path() -> &'static Regex {
    static R: OnceLock<Regex> = OnceLock::new();
    // 思源资源路径：assets/ 开头（导出形态可能带前导 / 或 ./）
    R.get_or_init(|| Regex::new(r"(?i)^\.?/?assets/").expect("assets-path"))
}

fn re_html_block_ok() -> &'static Regex {
    static R: OnceLock<Regex> = OnceLock::new();
    // 已是 HTML 块形态、思源会直接识别的标签（设计 1.10）
    R.get_or_init(|| Regex::new(r"(?i)^<(div|video|audio|iframe)[\s>/]").expect("html-block-ok"))
}

fn re_html_block_start() -> &'static Regex {
    static R: OnceLock<Regex> = OnceLock::new();
    // HTML 块起始行：<字母 开头且不是上述四种
    R.get_or_init(|| Regex::new("^<[a-zA-Z]").expect("html-block-start"))
}

fn re_front_matter() -> &'static Regex {
    static R: OnceLock<Regex> = OnceLock::new();
    // 思源导出可能带的 YAML front-matter（yfm=false 时一般没有，出现即剥离；连同其后空行一起剥）
    R.get_or_init(|| Regex::new(r"^---\r?\n[\s\S]*?\r?\n---\r?\n(?:\r?\n)?").expect("front-matter"))
}

fn re_scheme() -> &'static Regex {
    static R: OnceLock<Regex> = OnceLock::new();
    R.get_or_init(|| Regex::new(r"^[a-zA-Z][a-zA-Z0-9+.\-]*://").expect("scheme"))
}

fn re_fallback_strip() -> &'static Regex {
    static R: OnceLock<Regex> = OnceLock::new();
    // 兜底标题：只保留字母、数字、汉字与空格
    R.get_or_init(|| Regex::new(r"[^\p{L}\p{N} ]").expect("fallback-strip"))
}

fn re_ws_plus() -> &'static Regex {
    static R: OnceLock<Regex> = OnceLock::new();
    R.get_or_init(|| Regex::new(r"\s+").expect("ws-plus"))
}

// ---- 公开类型 ----

/// 媒体映射：本地相对路径 ↔ 思源资源路径（引擎在上传/下载成功后写入；失败时带中文原因）
#[derive(Debug, Clone, Default)]
pub struct MediaMapping {
    /// 本地相对路径（POSIX，如 media/images/<笔记ID>-1.png）
    pub local_rel: String,
    /// 思源资源路径（上传返回的 succFiles[].path 或导出中的 assets 路径）；成功时给出
    pub remote_path: Option<String>,
    /// 失败原因（简体中文，如「上传失败」「下载失败」）；失败时给出
    pub error: Option<String>,
}

/// 转换结果：产物 + 结果条目 + 两个不完整标记
#[derive(Debug, Clone, Default)]
pub struct ConversionResult {
    /// 转换产物
    pub markdown: String,
    /// 结果条目（简体中文，逐条进预览/结果列表：占位、被清洗的标题与标签、外部引用等）
    pub issues: Vec<String>,
    /// 媒体不完整（上传/下载失败留了占位，P0-19）
    pub media_incomplete: bool,
    /// 含不完整内容（降级转换：块引用等思源专有形态按可读文本保留，P0-14）
    pub lossy: bool,
}

/// 媒体种类
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum MediaKind {
    Image,
    Video,
    Audio,
    /// 非图片/视频/音频的附件（留「附件未同步」占位）
    Other,
}

/// 本地媒体引用（extract_local_media_refs 产物；引擎据此上传，P0-18 去重）
#[derive(Debug, Clone)]
pub struct LocalMediaRef {
    /// 原文中书写的相对路径
    pub raw: String,
    /// 媒体种类（按扩展名判定）
    pub kind: MediaKind,
}

/// 思源资源引用（extract_remote_asset_refs 产物；引擎据此下载）
#[derive(Debug, Clone)]
pub struct RemoteAssetRef {
    /// 原文中的资源路径（assets/… 形态，原样保留）
    pub remote_path: String,
    /// 媒体种类（按扩展名判定；非图片/视频/音频为 Other）
    pub kind: MediaKind,
}

/// 标题清洗结果（设计 1.10 标题行）
#[derive(Debug, Clone, Default)]
pub struct TitleResult {
    /// 清洗后的标题
    pub title: String,
    /// 是否做过实质调整（清除不可见字符 / 点号改名 / 空标题改名 / 截断）；调整过要逐条列入结果
    pub adjusted: bool,
    /// 调整说明（简体中文，进结果条目）
    pub issue: Option<String>,
    /// 退一步的兜底标题：只保留字母、数字、汉字与空格。
    /// 思源仍判 invalidTitle 时引擎用它重试（设计 1.10）；与清洗后标题相同或为空时为 None。
    pub fallback_title: Option<String>,
}

/// 标签清洗结果（P0-05）
#[derive(Debug, Clone, Default)]
pub struct TagsResult {
    /// 清洗后的标签列表（逗号已替换为「、」，空白标签已剔除）
    pub tags: Vec<String>,
    /// 逐条替换说明（简体中文，进结果列表）
    pub issues: Vec<String>,
}

// ---- 内部工具 ----

/// 取扩展名（小写，不含点）；无扩展名返回空串
fn ext_of(path: &str) -> String {
    let base = path.rsplit(['/', '\\']).next().unwrap_or("");
    match base.rfind('.') {
        Some(dot) => base[dot + 1..].to_lowercase(),
        None => String::new(),
    }
}

/// 按扩展名判定媒体种类；未知扩展名返回 Other（调用方决定兜底）
fn kind_by_ext(path: &str) -> MediaKind {
    let ext = ext_of(path);
    if VIDEO_EXTS.contains(&ext.as_str()) {
        MediaKind::Video
    } else if AUDIO_EXTS.contains(&ext.as_str()) {
        MediaKind::Audio
    } else if IMAGE_EXTS.contains(&ext.as_str()) {
        MediaKind::Image
    } else {
        MediaKind::Other
    }
}

/// 路径归一：统一反斜杠、去前导 ./ 与 /，用于映射查表比较（各至多剥一次，与 TS 同款）
fn norm_path(p: &str) -> String {
    let s = p.replace('\\', "/");
    let s = s.strip_prefix("./").unwrap_or(&s).to_string();
    let s = s.strip_prefix('/').unwrap_or(&s).to_string();
    s
}

/// 是否外部 URL（带协议的绝对 URL、页内锚点、siyuan://）
fn is_external_url(target: &str) -> bool {
    re_scheme().is_match(target) || target.starts_with('#') || target.starts_with("siyuan://")
}

/// 是否本地媒体路径：media/ 目录开头（fixed 与 flat 布局都在 media/ 下），或裸的媒体扩展名文件
fn is_local_media_path(target: &str) -> bool {
    let norm = norm_path(target);
    if norm.starts_with("media/") {
        return true;
    }
    let ext = ext_of(&norm);
    VIDEO_EXTS.contains(&ext.as_str())
        || AUDIO_EXTS.contains(&ext.as_str())
        || IMAGE_EXTS.contains(&ext.as_str())
}

/// 占位行文本（设计 1.10：`> 图片缺失：<路径>（原因）`）
fn placeholder(kind_label: &str, path: &str, reason: &str) -> String {
    format!("> {kind_label}缺失：{path}（{reason}）")
}

/// 媒体种类的中文标签
fn kind_label(kind: MediaKind) -> &'static str {
    match kind {
        MediaKind::Video => "视频",
        MediaKind::Audio => "音频",
        _ => "图片",
    }
}

/// 「前面不是 !」的链接语法替换（等价 TS 的 (?<!!) lookbehind）：
/// 匹配前一字节为 `!` 即图片形态——跳过原样保留（图片语法由图片遍处理）。
/// 闭包 (alt, target, whole) → Some(替换文本) 或 None（原样保留）。
fn map_links_no_bang<F>(markdown: &str, mut f: F) -> String
where
    F: FnMut(&str, &str, &str) -> Option<String>,
{
    let mut out = String::with_capacity(markdown.len());
    let mut last = 0;
    for caps in re_link().captures_iter(markdown) {
        let m = caps.get(0).expect("whole match");
        if m.start() > 0 && markdown.as_bytes()[m.start() - 1] == b'!' {
            continue;
        }
        out.push_str(&markdown[last..m.start()]);
        let whole = m.as_str();
        let alt = caps.get(1).map(|g| g.as_str()).unwrap_or("");
        let target = caps.get(2).map(|g| g.as_str()).unwrap_or("");
        match f(alt, target, whole) {
            Some(rep) => out.push_str(&rep),
            None => out.push_str(whole),
        }
        last = m.end();
    }
    out.push_str(&markdown[last..]);
    out
}

// ---- 标题与标签清洗 ----

/// 思源文档标题清洗（设计 1.10 标题行）：
/// 去零宽字符与私用区字符 → 去首尾空白 → `.`/`..` 与空标题用「未命名」→ 截断到 512 码点。
/// 被实质调整的标题逐条列入结果（issue）；同时给出兜底标题（invalidTitle 重试用）。
pub fn sanitize_doc_title(raw_title: &str) -> TitleResult {
    let mut issues: Vec<String> = Vec::new();
    let mut title = raw_title.to_string();
    let mut adjusted = false;

    // 不可见字符与私用区字符：replace 后比较
    let cleaned = re_invisible().replace_all(&title, "").to_string();
    let cleaned = re_private_use().replace_all(&cleaned, "").to_string();
    if cleaned != title {
        title = cleaned;
        adjusted = true;
        issues.push("标题含不可见字符或私用区字符，已清除".to_string());
    }
    title = title.trim().to_string();
    if title == "." || title == ".." {
        title = "未命名".to_string();
        adjusted = true;
        issues.push("标题仅为点号，已改为「未命名」".to_string());
    } else if title.is_empty() {
        title = "未命名".to_string();
        adjusted = true;
        issues.push("标题为空，已改为「未命名」".to_string());
    }
    let cps: Vec<char> = title.chars().collect();
    if cps.len() > TITLE_MAX_CODEPOINTS {
        let truncated: String = cps[..TITLE_MAX_CODEPOINTS].iter().collect();
        title = truncated;
        adjusted = true;
        issues.push(format!("标题过长，已截断到 {TITLE_MAX_CODEPOINTS} 个字符"));
    }

    // 兜底标题：只保留字母、数字、汉字与空格（设计 1.10「退一步」重试）
    let fallback = re_fallback_strip().replace_all(&title, "").to_string();
    let fallback = re_ws_plus().replace_all(&fallback, " ").to_string();
    let fallback = fallback.trim().to_string();
    let mut fallback_title = None;
    if !fallback.is_empty() && fallback != title {
        let fcp: Vec<char> = fallback.chars().collect();
        fallback_title = Some(if fcp.len() > TITLE_MAX_CODEPOINTS {
            fcp[..TITLE_MAX_CODEPOINTS].iter().collect()
        } else {
            fallback
        });
    }

    TitleResult {
        title,
        adjusted,
        issue: if issues.is_empty() {
            None
        } else {
            Some(issues.join("；"))
        },
        fallback_title,
    }
}

/// 标签清洗（P0-05）：含英文或中文逗号的标签替换为「、」（思源按逗号切分标签），
/// 逐条列入结果；顺带去首尾空白、剔除空标签。
pub fn sanitize_tags(tags: &[String]) -> TagsResult {
    let mut issues: Vec<String> = Vec::new();
    let mut result: Vec<String> = Vec::new();
    for tag in tags {
        let trimmed = tag.trim();
        if trimmed.is_empty() {
            continue;
        }
        let replaced = re_tag_comma().replace_all(trimmed, "、").to_string();
        if replaced != trimmed {
            issues.push(format!("标签「{trimmed}」含逗号，已替换为「、」"));
        }
        result.push(replaced);
    }
    TagsResult { tags: result, issues }
}

// ---- 引用提取 ----

/// 提取本地媒体引用（引擎上传前调用；同一文件被多篇笔记引用只上传一次，P0-18）。
/// 只收相对路径的媒体引用；http(s)/file:// 外部引用与 siyuan:// 链接不收。按出现顺序去重。
pub fn extract_local_media_refs(markdown: &str) -> Vec<LocalMediaRef> {
    let mut refs: Vec<LocalMediaRef> = Vec::new();
    let mut seen: HashSet<String> = HashSet::new();
    let mut collect = |target: &str| {
        if is_external_url(target) {
            return;
        }
        if !is_local_media_path(target) {
            return;
        }
        let key = norm_path(target);
        if !seen.insert(key.clone()) {
            return;
        }
        let kind = kind_by_ext(&key);
        // 未知扩展名的本地文件按图片处理（本应用的媒体命名都带已知扩展名，这里是兜底）
        let kind = if kind == MediaKind::Other { MediaKind::Image } else { kind };
        refs.push(LocalMediaRef { raw: target.to_string(), kind });
    };
    for caps in re_image().captures_iter(markdown) {
        collect(&caps[2]);
    }
    map_links_no_bang(markdown, |_alt, target, _whole| {
        collect(target);
        None
    });
    for caps in re_html_src().captures_iter(markdown) {
        collect(&caps[2]);
    }
    refs
}

/// 提取思源导出中的资源引用（assets/… 形态；引擎下载前调用）。
/// 覆盖图片语法、链接语法与 HTML src 属性；按出现顺序去重。
pub fn extract_remote_asset_refs(markdown: &str) -> Vec<RemoteAssetRef> {
    let mut refs: Vec<RemoteAssetRef> = Vec::new();
    let mut seen: HashSet<String> = HashSet::new();
    let mut collect = |target: &str| {
        let norm = norm_path(target);
        if !re_assets_path().is_match(&norm) {
            return;
        }
        let key = format!("/{norm}");
        if !seen.insert(key) {
            return;
        }
        refs.push(RemoteAssetRef {
            remote_path: target.to_string(),
            kind: kind_by_ext(&norm),
        });
    };
    for caps in re_image().captures_iter(markdown) {
        collect(&caps[2]);
    }
    map_links_no_bang(markdown, |_alt, target, _whole| {
        collect(target);
        None
    });
    for caps in re_html_src().captures_iter(markdown) {
        collect(&caps[2]);
    }
    refs
}

// ---- 本地 → 思源 ----

/// 解析本地媒体引用目标的裁决（resolveTarget 产物）
enum Resolved {
    /// 上传成功，给出思源资源路径
    Remote(String),
    /// 上传失败或未提供映射：原位置留占位（P0-19 不连坐），标 mediaIncomplete
    Fail(&'static str, String),
}

/// 本地 Markdown → 思源 Markdown（设计 1.10 上半表）：
/// - `![alt](media/…)` 图片 → `![alt](<思源资源路径>)`；上传失败原位置留「图片缺失」占位并标 mediaIncomplete；
/// - 视频/音频（图片语法或链接语法指向媒体文件）→ `<video>`/`<audio>` 块（本应用用图片语法引用视频，思源需要视频块）；
/// - file:// 外部引用的视频/音频 → 原样保留为文本 + 一行「该视频/音频为外部引用，未同步」；
/// - 不以 <div/<video/<audio/<iframe 开头的原始 HTML 块 → 整块包进 <div>…</div>（1.2 的 6b）。
///
/// 说明：「转换失败的标签逐条列入结果」需要思源侧实时反馈（哪些标签被内核拒绝），
/// 纯函数无法静态判定，由引擎在 createDocByParent/updateBlock 失败时按 reason 补记（T03）。
pub fn to_siyuan_markdown(markdown: &str, media: &[MediaMapping]) -> ConversionResult {
    let mut issues: Vec<String> = Vec::new();
    let mut media_incomplete = false;
    let mut by_local: HashMap<String, &MediaMapping> = HashMap::new();
    for m in media {
        by_local.insert(norm_path(&m.local_rel), m);
    }

    /// file:// 外部引用的视频/音频：原样保留为文本 + 一行说明（引用模式保存的视频不在知识库内）
    fn external_note(target: &str, issues: &mut Vec<String>) -> Option<String> {
        if !target.to_lowercase().starts_with("file://") {
            return None;
        }
        let kind = kind_by_ext(target);
        if kind != MediaKind::Video && kind != MediaKind::Audio {
            return None;
        }
        let label = if kind == MediaKind::Video { "视频" } else { "音频" };
        issues.push(format!("{label}为外部引用，未同步：{target}"));
        Some(format!("> 该{label}为外部引用，未同步"))
    }

    /// 解析本地媒体引用目标：None = 非本地媒体引用（外链等），原样保留
    fn resolve_target(
        target: &str,
        by_local: &HashMap<String, &MediaMapping>,
        media_incomplete: &mut bool,
        issues: &mut Vec<String>,
    ) -> Option<Resolved> {
        if is_external_url(target) {
            return None;
        }
        if !is_local_media_path(target) {
            return None;
        }
        let mapping = by_local.get(&norm_path(target));
        let kind = kind_by_ext(target);
        let label = kind_label(kind);
        if let Some(m) = mapping {
            if let Some(rp) = &m.remote_path {
                return Some(Resolved::Remote(rp.clone()));
            }
        }
        *media_incomplete = true;
        let fail_reason = mapping
            .and_then(|m| m.error.clone())
            .unwrap_or_else(|| "原因未知".to_string());
        issues.push(format!("{label}缺失：{target}（{fail_reason}）"));
        Some(Resolved::Fail(label, fail_reason))
    }

    // 第一遍：图片语法
    let out = re_image()
        .replace_all(markdown, |caps: &Captures| -> String {
            let whole = caps.get(0).expect("whole").as_str();
            let alt = &caps[1];
            let target = &caps[2];
            if let Some(note) = external_note(target, &mut issues) {
                return format!("{whole}\n{note}");
            }
            match resolve_target(target, &by_local, &mut media_incomplete, &mut issues) {
                None => whole.to_string(),
                Some(Resolved::Remote(rp)) => {
                    // 视频/音频转块元素，图片保持图片语法
                    match kind_by_ext(target) {
                        MediaKind::Video => format!(r#"<video src="{rp}"></video>"#),
                        MediaKind::Audio => format!(r#"<audio src="{rp}"></audio>"#),
                        _ => format!("![{alt}]({rp})"),
                    }
                }
                Some(Resolved::Fail(label, reason)) => placeholder(label, target, &reason),
            }
        })
        .to_string();

    // 第二遍：链接语法——指向视频/音频的转块元素；指向图片的保持链接语法、仅替换资源路径
    // （否则思源端留下指向不存在本地路径的死链）；其余外链原样保留
    let out = map_links_no_bang(&out, |alt, target, whole| {
        if let Some(note) = external_note(target, &mut issues) {
            return Some(format!("{whole}\n{note}"));
        }
        match resolve_target(target, &by_local, &mut media_incomplete, &mut issues) {
            None => None,
            Some(Resolved::Remote(rp)) => {
                match kind_by_ext(target) {
                    MediaKind::Video => Some(format!(r#"<video src="{rp}"></video>"#)),
                    MediaKind::Audio => Some(format!(r#"<audio src="{rp}"></audio>"#)),
                    _ => Some(format!("[{alt}]({rp})")),
                }
            }
            Some(Resolved::Fail(label, reason)) => Some(placeholder(label, target, &reason)),
        }
    });

    // 第三遍：原始 HTML 块包裹（逐行扫描）
    let out = wrap_raw_html_blocks(&out, &mut issues);

    ConversionResult {
        markdown: out,
        issues,
        media_incomplete,
        lossy: false,
    }
}

/// 把「不以 <div/<video/<audio/<iframe 开头」的原始 HTML 块整块包进 <div>…</div>。
/// 块 = 从 HTML 起始行开始的、以 < 开头的连续非空行段（其后混排正文的段落不动，避免误包）。
fn wrap_raw_html_blocks(markdown: &str, issues: &mut Vec<String>) -> String {
    let lines: Vec<&str> = markdown.split('\n').collect();
    let mut out: Vec<String> = Vec::with_capacity(lines.len() + 8);
    let mut i = 0;
    while i < lines.len() {
        let line = lines[i];
        if re_html_block_start().is_match(line) && !re_html_block_ok().is_match(line) {
            let mut block: Vec<String> = vec![line.to_string()];
            let mut j = i + 1;
            while j < lines.len() && !lines[j].trim().is_empty() && lines[j].trim_start().starts_with('<') {
                block.push(lines[j].to_string());
                j += 1;
            }
            out.push("<div>".to_string());
            out.append(&mut block);
            out.push("</div>".to_string());
            i = j;
            continue;
        }
        out.push(line.to_string());
        i += 1;
    }
    let wrapped = out.join("\n");
    if wrapped != markdown {
        issues.push("含原始 HTML 块，已包进 <div> 以便思源识别".to_string());
    }
    wrapped
}

/// 推送正文组装（设计 1.10 link 类型行）：link 类型笔记正文首行 `[原文链接](url)`，
/// 摘要在其下作引用块；其余类型原样返回。custom-kb-* 属性由引擎另行写入（setBlockAttrs）。
pub fn compose_siyuan_body(note_type: &str, body: &str, url: Option<&str>, summary: Option<&str>) -> String {
    if note_type != "link" {
        return body.to_string();
    }
    let mut head: Vec<String> = Vec::new();
    if let Some(u) = url.map(str::trim).filter(|s| !s.is_empty()) {
        head.push(format!("[原文链接]({u})"));
    }
    if let Some(s) = summary.map(str::trim).filter(|s| !s.is_empty()) {
        let quoted: Vec<String> = s.split('\n').map(|l| format!("> {l}")).collect();
        head.push(quoted.join("\n"));
    }
    if head.is_empty() {
        return body.to_string();
    }
    let head_joined = head.join("\n");
    if !body.trim().is_empty() {
        format!("{head_joined}\n\n{body}")
    } else {
        head_joined
    }
}

// ---- 思源 → 本地 ----

/// 思源导出 Markdown → 本地 Markdown（设计 1.10 下半表）：
/// - 剥离思源导出可能带的 front-matter；
/// - `![alt](assets/…)`、`<video src="assets/…">`、`<audio src="assets/…">` → 下载后写本地 media/ 路径（映射由引擎给出）；
/// - 下载失败的资源原位置留占位并计入结果（P0-19），不连坐其他内容；
/// - 图片/视频/音频之外的附件 → 「附件未同步」占位，标 mediaIncomplete；
/// - `[锚文本](siyuan://blocks/…)` 等思源专有链接 → 保留锚文本为可读文本，标 lossy
///   （它们的 lossy 标记主要来自引擎侧的降级检测 SQL（1.9），此处只处理可静态识别的 siyuan:// 形态）；
/// - 画板占位规则待真实环境取样后补充（R8【未核实】，集中改这里）。
pub fn from_siyuan_markdown(markdown: &str, media: &[MediaMapping]) -> ConversionResult {
    let mut issues: Vec<String> = Vec::new();
    let mut media_incomplete = false;
    let mut lossy = false;
    let mut by_remote: HashMap<String, &MediaMapping> = HashMap::new();
    for m in media {
        if let Some(rp) = &m.remote_path {
            by_remote.insert(norm_path(rp), m);
        }
    }

    // front-matter 剥离（只剥开头一块）
    let mut body = re_front_matter().replace(markdown, "").to_string();

    /// 查思源资源映射并生成替换；返回 None 表示原样保留
    fn resolve_remote(
        target: &str,
        by_remote: &HashMap<String, &MediaMapping>,
        media_incomplete: &mut bool,
        issues: &mut Vec<String>,
    ) -> Option<String> {
        let norm = norm_path(target);
        if !re_assets_path().is_match(&norm) {
            return None;
        }
        let mapping = by_remote.get(&norm);
        let kind = kind_by_ext(&norm);
        if let Some(m) = mapping {
            if !m.local_rel.is_empty() {
                // 成功：图片/视频/音频一律写本地图片语法引用（目标名 <笔记ID>-<n>.<ext> 由引擎在映射里给出）
                return Some(format!("![]({})", m.local_rel));
            }
            if let Some(err) = &m.error {
                // 下载失败：原位置留占位并计入结果（P0-19），不连坐其他内容
                *media_incomplete = true;
                issues.push(format!("媒体下载失败：{target}（{err}）"));
                return Some(placeholder("媒体", target, err));
            }
        }
        if kind == MediaKind::Other {
            // 非媒体附件：本地知识库只同步图片、视频、音频
            let name = norm.rsplit('/').next().unwrap_or(target);
            *media_incomplete = true;
            issues.push(format!("附件未同步：{name}（本地知识库仅同步图片、视频、音频）"));
            return Some(format!("> 附件未同步：{name}（本地知识库仅同步图片、视频、音频）"));
        }
        // 是媒体但引擎没给映射（漏下载）：留占位，标不完整
        *media_incomplete = true;
        let label = kind_label(kind);
        issues.push(format!("{label}未下载：{target}"));
        Some(placeholder(label, target, "未下载"))
    }

    // <video>/<audio> 整元素 → 本地图片语法引用
    body = re_html_video()
        .replace_all(&body, |caps: &Captures| -> String {
            let whole = caps.get(0).expect("whole").as_str();
            let target = &caps[1];
            match resolve_remote(target, &by_remote, &mut media_incomplete, &mut issues) {
                Some(r) => r,
                None => whole.to_string(),
            }
        })
        .to_string();
    body = re_html_audio()
        .replace_all(&body, |caps: &Captures| -> String {
            let whole = caps.get(0).expect("whole").as_str();
            let target = &caps[1];
            match resolve_remote(target, &by_remote, &mut media_incomplete, &mut issues) {
                Some(r) => r,
                None => whole.to_string(),
            }
        })
        .to_string();
    // 图片语法
    body = re_image()
        .replace_all(&body, |caps: &Captures| -> String {
            let whole = caps.get(0).expect("whole").as_str();
            let target = &caps[2];
            match resolve_remote(target, &by_remote, &mut media_incomplete, &mut issues) {
                Some(r) => r,
                None => whole.to_string(),
            }
        })
        .to_string();
    // 链接语法（assets 资源链接；siyuan:// 块引用单独处理）
    body = map_links_no_bang(&body, |alt, target, _whole| {
        if target.starts_with("siyuan://") {
            // 块引用/嵌入：保留锚文本为可读文本，标 lossy（设计 1.10）
            lossy = true;
            let text = if !alt.trim().is_empty() {
                alt.to_string()
            } else {
                format!("块引用 {target}")
            };
            issues.push(format!("含思源块引用，已按可读文本保留：{target}"));
            return Some(text);
        }
        resolve_remote(target, &by_remote, &mut media_incomplete, &mut issues)
    });

    if lossy {
        issues.insert(0, "含思源专有形态（块引用/嵌入等），已按可读文本保留，内容可能不完整".to_string());
    }

    ConversionResult { markdown: body, issues, media_incomplete, lossy }
}

// ---- 文档 ID ----

/// 思源文档 ID 的随机段字符表（36 进制：0-9a-z，与内核 ID 形态一致）
const ID_ALPHABET: &[u8] = b"0123456789abcdefghijklmnopqrstuvwxyz";

/// 生成思源文档 ID（`yyyyMMddHHmmss-xxxxxxx`，本机时间 14 位 + 7 位随机；S9 的 ID 形态校验同源）。
///
/// entropy 为调用方提供的随机串（如 UUID）：给出时按确定性方式派生 7 个字符
/// ——同一时刻 + 同一 entropy 得到同一 ID，供幂等重试（1.8「中断后重试用同一 ID」）与测试使用；
/// 省略时用系统随机数。引擎在创建前先把 ID 写入记录（state=creating），中断后重读记录复用，
/// 因此幂等性由记录保证，不依赖本函数的确定性。
pub fn new_doc_id(now: &chrono::DateTime<chrono::Local>, entropy: Option<&str>) -> String {
    let stamp = now.format("%Y%m%d%H%M%S").to_string();
    let mut chars: Vec<char> = Vec::with_capacity(7);
    match entropy {
        Some(e) if !e.is_empty() => {
            // djb2 派生：确定性挑 7 个字符（h = h*33 + c，mod 2^32，与 JS (h<<5)+h+c >>> 0 同值）
            let mut h: u32 = 5381;
            for ch in e.chars() {
                h = h.wrapping_mul(33).wrapping_add(ch as u32);
            }
            for i in 0..7u32 {
                h = h.wrapping_mul(33).wrapping_add(i);
                chars.push(ID_ALPHABET[(h % 36) as usize] as char);
            }
        }
        _ => {
            // 系统随机（Math.random 等价）：两枚 v4 UUID 取 160 位种子，逐字符 djb2 派生
            let seed: u128 = uuid::Uuid::new_v4().as_u128() ^ (uuid::Uuid::new_v4().as_u128() << 64);
            let mut h: u32 = 5381;
            for i in 0..7usize {
                h = h.wrapping_mul(33).wrapping_add(((seed >> (i * 16)) & 0xFFFF) as u32);
                chars.push(ID_ALPHABET[(h % 36) as usize] as char);
            }
        }
    }
    format!("{stamp}-{}", chars.iter().collect::<String>())
}