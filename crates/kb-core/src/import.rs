//! ImportService：外部 Markdown 导入生态（阶段 4 批 5，移植 Electron src/core/import-service.ts）。
//!
//! 纯域逻辑不依赖 tauri；NoteService/MediaService 构造注入（依赖倒置惯例）——导入落盘仅经
//! 既有公共路径（NoteService.create / MediaService.saveImage/saveVideoByCopy/saveAudioByCopy），
//! 零新写路径；源文件夹只读；既有笔记零触碰（纯新增零合并）。
//!
//! 扫描（scan）：递归枚举 .md（扩展名大小写不敏感，.md/.markdown 均收）；跳过点号开头隐藏目录
//! （.git/.trash/.kbmeta/node_modules 等——遍历每层先滤）；结果按相对路径字典序（确定性）；
//! insideVault = 选中目录位于 kbRoot 内（Windows 大小写不敏感）→ 预览警示「导入将产生重复笔记」
//! （警示不拦截——纯新增可逆）。
//!
//! 宽限解析：外部文件通常无 id，parse_full 严格校验不适用——front-matter 块级切分 + 字段逐个采纳
//! （title 非空字符串；type 非法回落 note；tags 经 sanitizeTags 同口径；url/summary/favicon 非空
//! 字符串；非法字段忽略不整文件拒绝）；块缺失/未闭合 → 全文件作 body、元数据字段全空（永不丢内容）。
//! 偏差登记：gray-matter 全量 YAML（含块级列表/嵌套）→ 本实现行级 key:value（flow 数组与内联标量）；
//! 块级列表行（`- item` 无冒号）不采纳为字段——内容永不丢，仅字段级降级。
//!
//! 标题四级回退链：frontmatter.title → 正文首个 H1（extract_first_h1 围栏感知行扫描，口径镜像
//! 渲染层 headings.ts——重复登记共享约定并单测钉死）→ 文件名主干（ExportNaming.sanitize_file_stem
//! 清洗口径，core 同层直接复用）→ 「未命名笔记」（非空兜底）。时间戳 = 导入时间（build_meta 补全
//! 语义；id 恒新 UUID）。
//!
//! 媒体本地化（导出媒体复制的逆操作）：三形态引用提取（图片语法/链接语法/HTML src——正则族镜像
//! ExportNaming 约定，但不限 media/ 前缀：源文件相对引用 ./img/a.png、assets/x.png 也要收；
//! 外部 URL（带协议 scheme:// 与 #锚点与 data:）不收）按源 .md 所在目录解析；识别与落盘委托
//! MediaService 单一事实源——图片扩展名 → 读 buffer → save_image（魔数探测，扩展名是图片但内容
//! 非图片 → 捕获后引用原样保留计未识别不中断）；视频/音频扩展名白名单 → save_video_by_copy/
//! save_audio_by_copy（流式 + 取消）；缺失 → 引用原样保留 + 缺失计数披露；命中 → 返回值（库根相对
//! POSIX 路径）改写原引用目标（同目标多处出现全部改写）。
//!
//! 执行（run）：dir 或 file 二选一（dir 模式重读保证一致性——scan 只读源不缓存）；私有串行驱动
//! （口径参照 BackupService.run_serial 不复用代码）：读文件失败 → fail issue「读取失败：<原因>」
//! 不中断 → 宽限解析 → 标题回退链 → build_meta → 媒体本地化 → create（纯新增）。取消 = 内部取消位
//! （cancel() 置位；取消后已完成部分保留、终态 cancelled 如实报告）。单任务锁：占用中发起 →
//! ValidationError 中文。is_busy = BackupScheduler 门2 写任务占用判定面（与 bulk 并列，思源批扩）。

use std::collections::{HashMap, HashSet};
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex, OnceLock};

use regex::{Captures, Regex};
use serde::Serialize;

use crate::bulk::sanitize_file_stem;
use crate::error::{CoreError, Result};
use crate::frontmatter::{parse_yaml_value, FrontmatterCodec, YamlValue};
use crate::media_service::{MediaService, AUDIO_EXTS, CANCELLED_MESSAGE, VIDEO_EXTS};
use crate::note_service::{NoteService, WriteOptions};
use crate::safe_fs::to_posix;
use crate::types::{Note, NoteType};
use crate::vault::VaultService;

// ---- 常量（shared/constants.ts 对齐）----

/// 扫描样本上限（前 N 条 relPath+title 预览）
const IMPORT_SCAN_SAMPLE_MAX: usize = 10;
/// 文件数警示阈值（> 警示「文件较多，请确认范围」）
const IMPORT_WARN_FILE_MAX: u64 = 500;

/// 可本地化的图片扩展名（魔数五类同族；落盘识别以 MediaService.save_image 魔数探测为单一事实源）
const IMAGE_EXTS: [&str; 6] = [".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp"];

// ---- IPC 面类型（shared/types.ts import 族对齐；camelCase 序列化）----

/// 扫描样本条目（rel_path = 选中文件夹内相对 POSIX 路径；title = 回退链解析结果）
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ImportScanItem {
    pub rel_path: String,
    pub title: String,
}

/// 扫描结果（文件夹导入一律经此预览确认——防呆；inside_vault 警示不拦截）
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ImportScanResult {
    /// 选中文件夹（绝对路径，trim 后原样回传）
    pub dir: String,
    /// 选中目录位于知识库内（规范化、Windows 大小写不敏感）
    pub inside_vault: bool,
    /// 枚举到的 Markdown 文件数（递归、大小写不敏感、跳过点号隐藏目录）
    pub file_count: u64,
    /// 前 10 条样本（相对路径字典序）
    pub samples: Vec<ImportScanItem>,
    /// 可本地化媒体引用总数（三形态提取、按源目录解析存在性判定，全量扫描）
    pub media_ref_count: u64,
    /// 与库内标题同名计数（信息性披露——精确匹配不清洗不归一）
    pub duplicate_title_count: u64,
    /// file_count > 500 警示
    pub too_many_files: bool,
}

/// 逐条问题（source = 源相对路径；简体中文原因）
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ImportIssue {
    pub source: String,
    pub message: String,
}

/// 导入终态结果（纯新增零合并：既有笔记零触碰；源文件夹只读）
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ImportRunResult {
    /// 是否被取消（取消后已完成部分保留）
    pub cancelled: bool,
    /// 成功新建篇数（id 恒新 UUID）
    pub created_count: u64,
    /// 失败篇数（逐条 issues 简体中文原因）
    pub failed_count: u64,
    /// 媒体本地化成功数（改写为库根相对 media/ 路径）
    pub media_copied: u64,
    /// 缺失媒体引用数（引用原样保留）
    pub media_missing: u64,
    /// 逐条问题清单
    pub issues: Vec<ImportIssue>,
}

/// 导入执行上下文：逐条进度回调（done/total/title；Rust 同步模型取消走服务内部位）
pub struct ImportRunContext {
    pub on_progress: Arc<dyn Fn(u64, u64, String) + Send + Sync>,
}

// ---- 内部结构 ----

/// 枚举到的源文件（abs = 绝对路径；rel = 相对选中目录的 POSIX 路径，进度与问题清单展示用）
struct SourceFile {
    abs: PathBuf,
    rel: String,
}

/// 单次 run 的可变累计状态（媒体计数与问题清单跨条目共享）
#[derive(Default)]
struct RunState {
    created: u64,
    failed: u64,
    media_copied: u64,
    media_missing: u64,
    issues: Vec<ImportIssue>,
}

/// 串行驱动终态汇总（导入域：done/cancelled——failedCount 在 RunState，Electron agg.failCount
/// 不参与终态，忠实不携带）
struct ImportSerialAgg {
    cancelled: bool,
    done_count: u64,
}

/// 字段级采纳结果（非法字段忽略不整文件拒绝）
struct Adopted {
    title: Option<String>,
    note_type: Option<NoteType>,
    tags: Option<Vec<String>>,
    url: Option<String>,
    summary: Option<String>,
    favicon: Option<String>,
}

// ---- 正则族（OnceLock 懒编译，与 bulk.rs/video.rs 同式）----

/// 图片语法：![alt](target "title"?)
fn re_image() -> &'static Regex {
    static R: OnceLock<Regex> = OnceLock::new();
    R.get_or_init(|| Regex::new(r#"!\[([^\]]*)\]\(([^()\s]+)((?:\s+\"[^\"]*\")?)\)"#).unwrap())
}

/// 链接语法（排除图片语法）：[alt](target "title"?)——Rust 正则无前视，
/// 以「前一字符非 !」过滤实现（(?<!!) 等价面）
fn re_link() -> &'static Regex {
    static R: OnceLock<Regex> = OnceLock::new();
    R.get_or_init(|| Regex::new(r#"\[([^\]]*)\]\(([^()\s]+)((?:\s+\"[^\"]*\")?)\)"#).unwrap())
}

/// HTML src 属性（video/audio/img/iframe/source）：组1=前缀（含标签名与 src=），组2=目标
fn re_html_src() -> &'static Regex {
    static R: OnceLock<Regex> = OnceLock::new();
    R.get_or_init(|| {
        Regex::new(r#"(?i)(<(?:video|audio|img|iframe|source)\b[^>]*?\bsrc\s*=\s*)"([^"]+)""#).unwrap()
    })
}

/// 外部协议 scheme（file://、http(s)://、siyuan:// 等）
fn re_scheme() -> &'static Regex {
    static R: OnceLock<Regex> = OnceLock::new();
    R.get_or_init(|| Regex::new(r"^[a-zA-Z][a-zA-Z0-9+.\-]*://").unwrap())
}

/// data: URI
fn re_data_uri() -> &'static Regex {
    static R: OnceLock<Regex> = OnceLock::new();
    R.get_or_init(|| Regex::new(r"(?i)^data:").unwrap())
}

/// ATX 收尾 # 串剥离（H1 标题文本清洗）
fn re_closing_hashes() -> &'static Regex {
    static R: OnceLock<Regex> = OnceLock::new();
    R.get_or_init(|| Regex::new(r"[ \t]+#+[ \t]*$").unwrap())
}

// ---- 纯函数助手 ----

/// 是否外部 URL：带协议的绝对 URL、页内锚点或 data: URI
fn is_external_url(target: &str) -> bool {
    re_scheme().is_match(target) || target.starts_with('#') || re_data_uri().is_match(target)
}

/// Markdown 扩展名判定（大小写不敏感；.md 与 .markdown 均收）
fn is_markdown_file(name: &str) -> bool {
    let lower = name.to_lowercase();
    lower.ends_with(".md") || lower.ends_with(".markdown")
}

/// 相对引用目标归一（映射键口径）：反斜杠统一、去前导 ./——'./img/a.png' 与 'img/a.png' 同一映射
fn norm_target(target: &str) -> String {
    let p = to_posix(target);
    p.strip_prefix("./").unwrap_or(&p).to_string()
}

/// 路径扩展名（小写含点；无扩展名空串）
fn ext_of(path: &Path) -> String {
    match path.extension() {
        Some(e) => format!(".{}", e.to_string_lossy().to_lowercase()),
        None => String::new(),
    }
}

/// 错误 → 简体中文原因（bulk/backup issue_message 同口径：Io 包中文外壳，其余 CoreError 中文透传）
fn issue_message(err: &CoreError, action: &str) -> String {
    match err {
        CoreError::Io(m) => {
            if m.is_empty() {
                format!("{action}失败")
            } else {
                format!("{action}失败：{m}")
            }
        }
        other => other.to_string(),
    }
}

/// 前导空格数
fn count_leading_spaces(line: &str) -> usize {
    line.chars().take_while(|c| *c == ' ').count()
}

/// 代码围栏开（≤3 前导空格 + ≥3 连续 ` 或 ~）→ (字符, 长度)
fn fence_open(line: &str) -> Option<(char, usize)> {
    let n = count_leading_spaces(line);
    if n > 3 {
        return None;
    }
    let rest = &line[n..];
    let ch = rest.chars().next()?;
    if ch != '`' && ch != '~' {
        return None;
    }
    let run = rest.chars().take_while(|c| *c == ch).count();
    if run >= 3 {
        Some((ch, run))
    } else {
        None
    }
}

/// 代码围栏闭（≤3 前导空格 + 同字符 ≥ 开长度 + 仅尾随空白）
fn fence_close(line: &str, ch: char, len: usize) -> bool {
    let n = count_leading_spaces(line);
    if n > 3 {
        return false;
    }
    let rest = &line[n..];
    let run = rest.chars().take_while(|c| *c == ch).count();
    if run < len {
        return false;
    }
    let byte_run: usize = rest.chars().take(run).map(|c| c.len_utf8()).sum();
    rest[byte_run..].trim().is_empty()
}

/// ATX 标题行（≤3 前导空格 + 1-6 个 # + 后随空白或行尾）→ (hash 数, 匹配消耗字节)
fn atx_head(line: &str) -> Option<(usize, usize)> {
    let n = count_leading_spaces(line);
    if n > 3 {
        return None;
    }
    let rest = &line[n..];
    let hashes = rest.chars().take_while(|c| *c == '#').count();
    if hashes == 0 || hashes > 6 {
        return None;
    }
    let after = &rest[hashes..];
    if !(after.is_empty() || after.starts_with(char::is_whitespace)) {
        return None;
    }
    Some((hashes, n + hashes))
}

/// Setext H1 下划线行（≤3 前导空格 + 全 = + 仅尾随空白）
fn setext_h1(line: &str) -> bool {
    let n = count_leading_spaces(line);
    if n > 3 {
        return false;
    }
    let rest = &line[n..];
    let run = rest.chars().take_while(|c| *c == '=').count();
    if run == 0 {
        return false;
    }
    rest[run..].trim().is_empty()
}

/// 正文首个 H1 提取（围栏感知行扫描，口径镜像渲染层 headings.ts——重复登记共享约定并单测钉死）：
/// ATX（`# 标题`，可带收尾 # 串）/ Setext（段落行 + 全 = 下划线）/ 代码围栏内一律排除；无 H1 返回 None。
pub fn extract_first_h1(body: &str) -> Option<String> {
    let mut fence: Option<(char, usize)> = None;
    let mut para_lines: Vec<String> = Vec::new();
    for line in body.lines() {
        // ---- 围栏内：跳过直到闭围栏 ----
        if let Some((ch, len)) = fence {
            para_lines.clear();
            if fence_close(line, ch, len) {
                fence = None;
            }
            continue;
        }
        // ---- 围栏开 ----
        if let Some(token) = fence_open(line) {
            fence = Some(token);
            para_lines.clear();
            continue;
        }
        // ---- ATX 标题：H1 即候选；其余层级断段落 ----
        if let Some((hashes, consumed)) = atx_head(line) {
            if hashes == 1 {
                let text = re_closing_hashes()
                    .replace_all(line[consumed..].trim(), "")
                    .trim()
                    .to_string();
                if !text.is_empty() {
                    return Some(text);
                }
            }
            para_lines.clear();
            continue;
        }
        // ---- Setext H1 下划线：上一行为段落行才判标题 ----
        if setext_h1(line) {
            if !para_lines.is_empty() {
                let text = para_lines.iter().map(|l| l.trim()).collect::<Vec<_>>().join(" ");
                para_lines.clear();
                if !text.is_empty() {
                    return Some(text);
                }
            }
            continue;
        }
        // ---- 其余：非空行记段落行（Setext 候选）；空行断开 ----
        if !line.trim().is_empty() {
            para_lines.push(line.to_string());
        } else {
            para_lines.clear();
        }
    }
    None
}

/// 三形态引用提取（去重按出现顺序；外部 URL/锚点/data: 不收——不限 media/ 前缀）
fn extract_refs(body: &str) -> Vec<String> {
    let mut refs: Vec<String> = Vec::new();
    let mut seen: HashSet<String> = HashSet::new();
    let collect = |target: &str, refs: &mut Vec<String>, seen: &mut HashSet<String>| {
        if is_external_url(target) || seen.contains(target) {
            return;
        }
        seen.insert(target.to_string());
        refs.push(target.to_string());
    };
    for caps in re_image().captures_iter(body) {
        collect(&caps[2], &mut refs, &mut seen);
    }
    // 链接语法排除图片语法：前一字符为 ! 的匹配跳过（(?<!!) 等价面）
    for caps in re_link().captures_iter(body) {
        let m = caps.get(0).unwrap();
        let preceded_by_bang = m.start() > 0 && body.as_bytes()[m.start() - 1] == b'!';
        if preceded_by_bang {
            continue;
        }
        collect(&caps[2], &mut refs, &mut seen);
    }
    for caps in re_html_src().captures_iter(body) {
        collect(&caps[2], &mut refs, &mut seen);
    }
    refs
}

/// 三形态正则回调映射改写（命中引用的归一目标 → 新 media/ 相对路径；同目标多处出现全部改写）
fn rewrite_refs(body: &str, map: &HashMap<String, String>) -> String {
    if map.is_empty() {
        return body.to_string();
    }
    let mut out = re_image()
        .replace_all(body, |caps: &Captures| {
            let alt = &caps[1];
            let target = &caps[2];
            let title = caps.get(3).map(|m| m.as_str()).unwrap_or("");
            match map.get(&norm_target(target)) {
                Some(next) => format!("![{alt}]({next}{title})"),
                None => caps[0].to_string(),
            }
        })
        .into_owned();
    // 链接改写无需「前一字符非 !」过滤：图片轮已先行处理——凡 ! 紧邻的链接形态，其目标与图片
    // 同串同键，图片命中即已整体替换（链接形态消失），图片未命中即目标不在 map（链接轮必 no-op）
    out = re_link()
        .replace_all(&out, |caps: &Captures| {
            let alt = &caps[1];
            let target = &caps[2];
            let title = caps.get(3).map(|m| m.as_str()).unwrap_or("");
            match map.get(&norm_target(target)) {
                Some(next) => format!("[{alt}]({next}{title})"),
                None => caps[0].to_string(),
            }
        })
        .into_owned();
    out = re_html_src()
        .replace_all(&out, |caps: &Captures| {
            let prefix = &caps[1];
            let target = &caps[2];
            match map.get(&norm_target(target)) {
                Some(next) => format!("{prefix}\"{next}\""),
                None => caps[0].to_string(),
            }
        })
        .into_owned();
    out
}

/// 宽限解析：front-matter 块级切分（首行 --- + 闭合 ---）+ 行级 key:value；
/// 块缺失/未闭合 → (空字段, 全文件作 body)；正文去掉首个空行（\r?\n 前导剥除）
fn lenient_parse(raw: &str) -> (Vec<(String, String)>, String) {
    // split('\n') 保留 \r（正文忠实副本；lines() 会吞 \r 致 CRLF 源内容降级）
    let lines: Vec<&str> = raw.split('\n').collect();
    if lines.is_empty() || lines[0].trim() != "---" {
        return (Vec::new(), raw.to_string());
    }
    let close_idx = match lines.iter().enumerate().skip(1).find(|(_, l)| l.trim() == "---") {
        Some((i, _)) => i,
        None => return (Vec::new(), raw.to_string()),
    };
    let mut key_values: Vec<(String, String)> = Vec::new();
    for line in &lines[1..close_idx] {
        if line.trim().is_empty() || line.trim_start().starts_with('#') {
            continue;
        }
        if let Some(colon) = line.find(':') {
            let key = line[..colon].trim().to_string();
            let value = line[colon + 1..].trim().to_string();
            if !key.is_empty() {
                key_values.push((key, value));
            }
        }
    }
    let mut body = lines[close_idx + 1..].join("\n");
    if let Some(stripped) = body.strip_prefix("\r\n").or_else(|| body.strip_prefix('\n')) {
        body = stripped.to_string();
    }
    (key_values, body)
}

/// 字段级采纳（非法字段忽略不整文件拒绝；type 非法回落由 build_meta 缺省 note 承接）
fn adopt_fields(key_values: &[(String, String)]) -> Adopted {
    let get = |key: &str| key_values.iter().find(|(k, _)| k == key).map(|(_, v)| v);
    let mut out = Adopted { title: None, note_type: None, tags: None, url: None, summary: None, favicon: None };
    if let Some(v) = get("title") {
        if let YamlValue::Str(s) = parse_yaml_value(v) {
            let t = s.trim();
            if !t.is_empty() {
                out.title = Some(t.to_string());
            }
        }
    }
    if let Some(v) = get("type") {
        if let YamlValue::Str(s) = parse_yaml_value(v) {
            out.note_type = NoteType::parse(&s);
        }
    }
    if let Some(v) = get("tags") {
        if let YamlValue::Array(arr) = parse_yaml_value(v) {
            out.tags = Some(FrontmatterCodec::sanitize_tags(&arr));
        }
    }
    for (key, slot) in [("url", 0usize), ("summary", 1), ("favicon", 2)] {
        if let Some(v) = get(key) {
            if let YamlValue::Str(s) = parse_yaml_value(v) {
                if !s.is_empty() {
                    match slot {
                        0 => out.url = Some(s),
                        1 => out.summary = Some(s),
                        _ => out.favicon = Some(s),
                    }
                }
            }
        }
    }
    out
}

/// 标题四级回退链：frontmatter.title → 正文首个 H1 → 文件名主干（清洗）→ 「未命名笔记」
fn resolve_title(adopted: &Adopted, body: &str, source_abs: &Path) -> String {
    if let Some(t) = &adopted.title {
        if !t.is_empty() {
            return t.clone();
        }
    }
    if let Some(h1) = extract_first_h1(body) {
        return h1;
    }
    // 文件名主干（sanitize_file_stem 清洗口径）；id 兜底传 trim 后主干——
    // 纯空白/纯非法字符主干清洗为空时落入第四级「未命名笔记」
    let stem_raw = source_abs
        .file_stem()
        .map(|s| s.to_string_lossy().to_string())
        .unwrap_or_default();
    let stem = sanitize_file_stem(&stem_raw, stem_raw.trim());
    if !stem.is_empty() {
        return stem;
    }
    "未命名笔记".to_string()
}

// ---- ImportService ----

pub struct ImportService {
    vault: VaultService,
    notes: Arc<NoteService>,
    media: Arc<MediaService>,
    /// 单任务锁（自身互斥）
    busy: AtomicBool,
    /// 当前运行的取消位（cancel() 置位；运行结束清除——幂等）
    current_cancel: Mutex<Option<Arc<AtomicBool>>>,
}

impl ImportService {
    pub fn new(vault: VaultService, notes: Arc<NoteService>, media: Arc<MediaService>) -> Self {
        Self { vault, notes, media, busy: AtomicBool::new(false), current_cancel: Mutex::new(None) }
    }

    // ---- 公开 API ----

    /// 扫描导入源（只读；不占任务锁）：枚举 + 宽限解析统计 + 媒体引用计数 + 同名计数
    pub fn scan(&self, dir_raw: &str) -> Result<ImportScanResult> {
        let dir = dir_raw.trim();
        if dir.is_empty() {
            return Err(CoreError::Validation("请选择要导入的文件夹".into()));
        }
        let target = PathBuf::from(dir);
        match fs::metadata(&target) {
            Ok(m) if m.is_dir() => {}
            _ => return Err(CoreError::Validation("文件夹不存在".into())),
        }
        let files = self.list_markdown_files(&target);
        // 全量读文件做统计（个人库 KB 级规模可承受；只读源、不缓存——run 重读保证一致性）
        let mut titles: Vec<String> = Vec::new();
        let mut samples: Vec<ImportScanItem> = Vec::new();
        let mut media_ref_count: u64 = 0;
        for abs in &files {
            let rel = self.to_rel_for(&target, abs);
            let raw = fs::read_to_string(abs).unwrap_or_default(); // 读取失败：标题走回退链，媒体计数 0
            let (key_values, body) = lenient_parse(&raw);
            let adopted = adopt_fields(&key_values);
            let title = resolve_title(&adopted, &body, abs);
            titles.push(title.clone());
            if samples.len() < IMPORT_SCAN_SAMPLE_MAX {
                samples.push(ImportScanItem { rel_path: rel, title });
            }
            media_ref_count += count_localizable_refs(&body, abs);
        }
        // 同名计数：导入标题 ∩ 当前库标题集合（精确匹配，信息性披露）
        let vault_titles: HashSet<String> = self.notes.list_all()?.into_iter().map(|n| n.meta.title).collect();
        let duplicate_title_count = titles.iter().filter(|t| vault_titles.contains(*t)).count() as u64;
        Ok(ImportScanResult {
            dir: dir.to_string(),
            inside_vault: self.is_inside_vault(dir),
            file_count: files.len() as u64,
            samples,
            media_ref_count,
            duplicate_title_count,
            too_many_files: files.len() as u64 > IMPORT_WARN_FILE_MAX,
        })
    }

    /// 发起导入（dir/file 二选一校验先于锁；占用中抛 ValidationError 中文）
    pub fn run(&self, dir_raw: &str, file_raw: &str, ctx: &ImportRunContext) -> Result<ImportRunResult> {
        let dir = dir_raw.trim();
        let file = file_raw.trim();
        if (dir.is_empty()) == (file.is_empty()) {
            return Err(CoreError::Validation("请选择导入来源（文件夹或单个文件，二选一）".into()));
        }
        if self.busy.compare_exchange(false, true, Ordering::SeqCst, Ordering::SeqCst).is_err() {
            return Err(CoreError::Validation("已有导入任务进行中".into()));
        }
        let cancel = Arc::new(AtomicBool::new(false));
        *self.current_cancel.lock().unwrap() = Some(cancel.clone());
        let result = self.run_inner(dir, file, &cancel, ctx);
        *self.current_cancel.lock().unwrap() = None;
        self.busy.store(false, Ordering::SeqCst);
        result
    }

    /// 取消进行中的导入任务（无运行时为空操作——幂等）
    pub fn cancel(&self) {
        if let Some(c) = self.current_cancel.lock().unwrap().as_ref() {
            c.store(true, Ordering::SeqCst);
        }
    }

    /// 单任务锁只读查询面（BackupScheduler 门2 写任务占用判定——与 bulk 并列）
    pub fn is_busy(&self) -> bool {
        self.busy.load(Ordering::SeqCst)
    }

    // ---- 执行主体 ----

    fn run_inner(&self, dir: &str, file: &str, cancel: &AtomicBool, ctx: &ImportRunContext) -> Result<ImportRunResult> {
        // 枚举（dir 模式重读保证一致性；file 模式单条）
        let mut files: Vec<SourceFile> = Vec::new();
        if !file.is_empty() {
            let p = PathBuf::from(file);
            match fs::metadata(&p) {
                Ok(m) if m.is_file() => {}
                _ => return Err(CoreError::Validation("文件不存在".into())),
            }
            let rel = p.file_name().map(|n| n.to_string_lossy().to_string()).unwrap_or_default();
            files.push(SourceFile { abs: p, rel });
        } else {
            let d = PathBuf::from(dir);
            match fs::metadata(&d) {
                Ok(m) if m.is_dir() => {}
                _ => return Err(CoreError::Validation("文件夹不存在".into())),
            }
            for abs in self.list_markdown_files(&d) {
                let rel = self.to_rel_for(&d, &abs);
                files.push(SourceFile { abs, rel });
            }
        }
        let mut state = RunState::default();
        let agg = run_serial(
            &files,
            &|item: &SourceFile| item.rel.clone(),
            &*ctx.on_progress,
            cancel,
            &mut |item: &SourceFile| self.import_one(item, &mut state, cancel),
        );
        Ok(ImportRunResult {
            cancelled: agg.cancelled,
            created_count: state.created,
            failed_count: state.failed,
            media_copied: state.media_copied,
            media_missing: state.media_missing,
            issues: state.issues,
        })
    }

    /// 导入单篇（失败路径逐条计 issues 不中断；取消异常向上抛由驱动判定 cancelled）
    fn import_one(&self, item: &SourceFile, state: &mut RunState, cancel: &AtomicBool) -> Result<()> {
        // 读文件（失败/编码异常 → fail issue 不中断）
        let raw = match fs::read_to_string(&item.abs) {
            Ok(s) => s,
            Err(e) => {
                state.failed += 1;
                state.issues.push(ImportIssue { source: item.rel.clone(), message: format!("读取失败：{e}") });
                return Ok(());
            }
        };
        match self.import_one_rest(item, &raw, state, cancel) {
            Ok(()) => Ok(()),
            Err(e) => {
                if cancel.load(Ordering::SeqCst) {
                    return Err(e); // 取消中途：驱动判定 cancelled
                }
                state.failed += 1;
                state
                    .issues
                    .push(ImportIssue { source: item.rel.clone(), message: issue_message(&e, "导入") });
                Ok(())
            }
        }
    }

    /// 导入单篇主体：宽限解析 → 标题回退链 → build_meta → 媒体本地化 → create（纯新增）
    fn import_one_rest(&self, item: &SourceFile, raw: &str, state: &mut RunState, cancel: &AtomicBool) -> Result<()> {
        let (key_values, body) = lenient_parse(raw);
        let adopted = adopt_fields(&key_values);
        let title = resolve_title(&adopted, &body, &item.abs);
        // build_meta：id 恒新 UUID、createdAt/updatedAt = 导入时间（补全语义）
        let meta = FrontmatterCodec::build_meta(
            None,
            adopted.note_type,
            &title,
            &adopted.tags.clone().unwrap_or_default(),
            None,
            adopted.url.as_deref(),
            adopted.summary.as_deref(),
            adopted.favicon.as_deref(),
            &None,
        )?;
        let note_rel = self.vault.note_rel_path(&meta.id)?;
        // 媒体本地化（三形态提取 → 源目录解析 → MediaService 落位 → 引用改写；缺失计数）
        let body = self.localize_media(&body, &note_rel, &item.abs, state, cancel)?;
        // 纯新增落盘（既有笔记零触碰；同 id 冲突理论上不可能——新 UUID）
        self.notes.create(
            &Note { meta, body, relative_path: String::new(), absolute_path: None, encrypted: None },
            &WriteOptions::default(),
        )?;
        state.created += 1;
        Ok(())
    }

    /// 媒体本地化：三形态提取 → 按源目录解析 → 存在性检查（缺失计数 + 引用保留）→
    /// 扩展名分路委托 MediaService → 命中改写（同目标多处出现全部改写）。取消异常向上抛。
    fn localize_media(
        &self,
        body: &str,
        note_rel: &str,
        source_abs: &Path,
        state: &mut RunState,
        cancel: &AtomicBool,
    ) -> Result<String> {
        let refs = extract_refs(body);
        if refs.is_empty() {
            return Ok(body.to_string());
        }
        let mut map: HashMap<String, String> = HashMap::new();
        let mut processed: HashSet<String> = HashSet::new();
        let source_dir = source_abs.parent().unwrap_or(Path::new("."));
        for target in &refs {
            if cancel.load(Ordering::SeqCst) {
                return Err(CoreError::Validation(CANCELLED_MESSAGE.into()));
            }
            // 解析按原始目标（join 语义：绝对目标替换，等价 path.resolve），映射键按归一目标
            let key = norm_target(target);
            if processed.contains(&key) {
                continue;
            }
            processed.insert(key.clone());
            let abs = source_dir.join(target);
            let meta = match fs::metadata(&abs) {
                Ok(m) => m,
                Err(_) => {
                    // 缺失 → 引用原样保留 + 缺失计数披露
                    state.media_missing += 1;
                    continue;
                }
            };
            if !meta.is_file() {
                continue; // 非文件（目录等）：引用保留不计数
            }
            let ext = ext_of(&abs);
            if IMAGE_EXTS.contains(&ext.as_str()) {
                // 不传 ext——落盘扩展名以 MediaService 内部魔数探测为单一事实源
                let buffer = fs::read(&abs).map_err(|e| CoreError::Io(e.to_string()))?;
                match self.media.save_image(note_rel, &buffer, None) {
                    Ok(new_rel) => {
                        map.insert(key, new_rel);
                        state.media_copied += 1;
                    }
                    Err(e) => {
                        if cancel.load(Ordering::SeqCst) {
                            return Err(e);
                        }
                        if matches!(e, CoreError::Validation(_)) {
                            // 魔数探测不符（扩展名是图片但内容不是）→ 引用原样保留计未识别，不中断
                            continue;
                        }
                        return Err(e);
                    }
                }
            } else if VIDEO_EXTS.contains(&ext.as_str()) {
                let new_rel = self
                    .media
                    .save_video_by_copy(&abs.to_string_lossy(), note_rel, Some(cancel))?;
                map.insert(key, new_rel);
                state.media_copied += 1;
            } else if AUDIO_EXTS.contains(&ext.as_str()) {
                let new_rel = self
                    .media
                    .save_audio_by_copy(&abs.to_string_lossy(), note_rel, Some(cancel))?;
                map.insert(key, new_rel);
                state.media_copied += 1;
            }
            // 其余扩展名未识别 → 引用原样保留（不计数、不中断）
        }
        Ok(rewrite_refs(body, &map))
    }

    // ---- 助手 ----

    /// 绝对路径 → 相对基准目录的 POSIX 路径（不在基准内回退全路径）
    fn to_rel_for(&self, base: &Path, abs: &Path) -> String {
        match abs.strip_prefix(base) {
            Ok(p) => to_posix(&p.to_string_lossy()),
            Err(_) => to_posix(&abs.to_string_lossy()),
        }
    }

    /// insideVault 判定：选中目录（规范化、Windows 大小写不敏感）位于 kbRoot 内（警示不拦截）
    fn is_inside_vault(&self, dir: &str) -> bool {
        let norm = |p: &Path| {
            let resolved = if p.is_absolute() {
                p.to_path_buf()
            } else {
                std::env::current_dir().map(|c| c.join(p)).unwrap_or_else(|_| p.to_path_buf())
            };
            let s = to_posix(&resolved.to_string_lossy());
            if cfg!(windows) {
                s.to_lowercase()
            } else {
                s
            }
        };
        let root = norm(self.vault.root_dir());
        let target = norm(Path::new(dir));
        target == root || target.starts_with(&format!("{root}/"))
    }

    /// 递归枚举 Markdown 文件（绝对路径）：跳过点号开头隐藏目录与文件；结果按相对路径字典序（确定性）
    fn list_markdown_files(&self, abs_dir: &Path) -> Vec<PathBuf> {
        let mut out: Vec<PathBuf> = Vec::new();
        let mut stack = vec![abs_dir.to_path_buf()];
        while let Some(dir) = stack.pop() {
            let entries = match fs::read_dir(&dir) {
                Ok(e) => e,
                Err(_) => continue, // 目录不可读：空
            };
            for entry in entries.flatten() {
                let name = entry.file_name().to_string_lossy().to_string();
                if name.starts_with('.') {
                    continue; // 点号开头隐藏目录/文件：每层先滤
                }
                let path = entry.path();
                let meta = match fs::metadata(&path) {
                    Ok(m) => m,
                    Err(_) => continue,
                };
                if meta.is_dir() {
                    stack.push(path);
                } else if meta.is_file() && is_markdown_file(&name) {
                    out.push(path);
                }
            }
        }
        // 相对路径字典序（确定性）
        out.sort_by(|a, b| self.to_rel_for(abs_dir, a).cmp(&self.to_rel_for(abs_dir, b)));
        out
    }
}

/// 扫描期媒体引用计数（可本地化 = 存在 + 识别扩展名；按源目录解析）
fn count_localizable_refs(body: &str, source_abs: &Path) -> u64 {
    let refs = extract_refs(body);
    let source_dir = source_abs.parent().unwrap_or(Path::new("."));
    let mut count = 0u64;
    for target in refs {
        let abs = source_dir.join(&target);
        let meta = match fs::metadata(&abs) {
            Ok(m) => m,
            Err(_) => continue,
        };
        if !meta.is_file() {
            continue;
        }
        let ext = ext_of(&abs);
        if IMAGE_EXTS.contains(&ext.as_str()) || VIDEO_EXTS.contains(&ext.as_str()) || AUDIO_EXTS.contains(&ext.as_str()) {
            count += 1;
        }
    }
    count
}

/// 私有串行驱动（口径参照 BackupService.run_serial 不复用代码）：逐条检查取消（取消即停、
/// 已完成保留）→ 单条异常捕获计 done 不中断（取消中途异常判 cancelled）→ onProgress(done, total, title)
fn run_serial(
    items: &[SourceFile],
    title_of: &dyn Fn(&SourceFile) -> String,
    on_progress: &dyn Fn(u64, u64, String),
    cancel: &AtomicBool,
    mut step: impl FnMut(&SourceFile) -> Result<()>,
) -> ImportSerialAgg {
    let mut agg = ImportSerialAgg { cancelled: false, done_count: 0 };
    let total = items.len() as u64;
    for item in items {
        if cancel.load(Ordering::SeqCst) {
            agg.cancelled = true;
            break;
        }
        let title = title_of(item);
        match step(item) {
            Ok(()) => {
                agg.done_count += 1;
                on_progress(agg.done_count, total, title);
            }
            Err(_) if cancel.load(Ordering::SeqCst) => {
                agg.cancelled = true; // 取消落在条目中途：已完成部分保留，本条不计
                break;
            }
            Err(_) => {
                // 兜底口径（import_one 内部已消化非取消异常——理论不达）：计 done 不中断
                agg.done_count += 1;
                on_progress(agg.done_count, total, title);
            }
        }
    }
    agg
}