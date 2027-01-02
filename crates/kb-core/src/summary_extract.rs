//! 摘录式自动摘要纯函数（移植 Electron 版 src/shared/summary.ts，C92 五步管线）。
//! 零模型零 IO：块清洗 → 分句 → 词频 → 句评分 → 选句拼接；分词经依赖倒置注入
//! （2-gram 口径单一来源 = `tokenizer::tokenize`，调用方注入函数）。
//!
//! 五步口径逐条对照 TS 版：
//! ① 块清洗：围栏剥除 / 标题行剥除 / 表格行与媒体引用行剥除 / 链接取锚文本 / 反引号剥记号；
//! ② 分句：按 。！？；!?; 及换行边界切分 → trim → <4 码点碎句过滤 → 同句去重保留首现；
//! ③ 词频：清洗后选句池全文经注入分词 → 频次表；标题 token 权重 ×2；
//! ④ 句评分：score = (Σ 句内 token 频次[标题词×2]) / √(句码点数)；首句加成 +1.5（分子加法
//!    读法——TS 版偏差登记口径照搬）；平手按句序前者优先；
//! ⑤ 选句拼接：top maxSentences（缺省 2、上限 3 钳制）按原句序恢复排列；总长 ≤ maxChars
//!    句界截断（整句粒度取舍零半句残留）；清洗后零句 → { text: '', degraded: true }。
//!
//! 确定性：同输入恒同输出（Set 迭代序 = 首现序 + 全序比较器）。

use std::collections::{HashMap, HashSet};

/// 摘要输出（degraded=true 时 text 恒空串；「无文本内容」文案由调用方呈现）。
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct SummaryOutput {
    /// 摘要文本（选句拼接；degraded=true 时恒空串）。
    pub text: String,
    /// 降级标记：空笔记/纯媒体笔记——无可摘文本（不报错数据面）。
    pub degraded: bool,
}

/// 碎句下限（码点）：<4 弃、=4 保留（TS 版夹具钉死边界）。
const MIN_SENTENCE_CODEPOINTS: usize = 4;
/// 选句数上限（显式传值亦钳——防摘要过长）。
const MAX_SENTENCES_CAP: usize = 3;
/// 缺省选句数（SUMMARY_MAX_SENTENCES）。
pub const SUMMARY_MAX_SENTENCES: usize = 2;
/// 缺省摘要最大字符数（SUMMARY_MAX_CHARS，句界截断）。
pub const SUMMARY_MAX_CHARS: usize = 160;
/// 首句加成（加法分值——第一段第一句导语语义）。
const FIRST_SENTENCE_BONUS: f64 = 1.5;
/// 标题词权重（§5.1 步 3/步 4 锁定 ×2）。
const TITLE_TOKEN_WEIGHT: f64 = 2.0;
/// 句界字符集：中英句号/问号/叹号/分号 + 换行。
const SENTENCE_SPLIT_CHARS: [char; 8] = ['。', '！', '？', '；', '!', '?', ';', '\n'];
/// 音视频扩展名（链接目标判定——小写无点）。
const AUDIO_VIDEO_EXTS: [&str; 13] = [
    "mp4", "webm", "mov", "mkv", "avi", "m4v", "mp3", "m4a", "flac", "wav", "ogg", "opus", "aac",
];

/// 摘录式摘要（缺省参数入口）：maxChars=160 句界截断；maxSentences=2（上限 3 钳制）。
pub fn extract_summary(title: &str, body: &str, tokenize: &dyn Fn(&str) -> Vec<String>) -> SummaryOutput {
    extract_summary_opts(title, body, tokenize, SUMMARY_MAX_CHARS, SUMMARY_MAX_SENTENCES)
}

/// 摘录式摘要（全参入口）：maxSentences 钳制 1..=3（显式传值亦钳——TS 版 Math.min/Math.max 同款）。
pub fn extract_summary_opts(
    title: &str,
    body: &str,
    tokenize: &dyn Fn(&str) -> Vec<String>,
    max_chars: usize,
    max_sentences: usize,
) -> SummaryOutput {
    let max_sentences = max_sentences.clamp(1, MAX_SENTENCES_CAP);

    // ---- 步 1 块清洗（围栏 → 逐行：标题/表格/媒体剥除；链接锚文本；反引号剥记号）----
    let cleaned: Vec<String> = strip_fenced_blocks(body).iter().filter_map(|line| clean_line(line)).collect();

    // ---- 步 2 分句（符集切分 → trim → 碎句过滤 → 同句去重保留首现）----
    let pool = split_sentences(&cleaned.join("\n"));
    if pool.is_empty() {
        return SummaryOutput { text: String::new(), degraded: true };
    }

    // ---- 步 3 词频（选句池全文注入分词 → 频次表；标题 token 集合 ×2 权重素材）----
    let mut freq: HashMap<String, u32> = HashMap::new();
    for token in tokenize(&cleaned.join("\n")) {
        *freq.entry(token).or_insert(0) += 1;
    }
    let title_tokens: HashSet<String> = tokenize(title).into_iter().collect();

    // ---- 步 4 句评分（Σ 句内 token 频次[标题词×2] / √句码点数；首句加成 +1.5 分子加法口径）----
    // token 去重按首现序（TS Set 迭代序同款——f64 求和序一致保确定性）
    let mut scored: Vec<(f64, usize, String)> = Vec::with_capacity(pool.len());
    for (index, sentence) in pool.iter().enumerate() {
        let mut sum = 0.0f64;
        let tokens = tokenize(sentence);
        let mut seen = HashSet::new();
        for token in tokens {
            if !seen.insert(token.clone()) {
                continue;
            }
            let weight = if title_tokens.contains(&token) { TITLE_TOKEN_WEIGHT } else { 1.0 };
            sum += f64::from(freq.get(&token).copied().unwrap_or(0)) * weight;
        }
        if index == 0 {
            sum += FIRST_SENTENCE_BONUS;
        }
        let len = sentence.chars().count() as f64;
        scored.push((sum / len.sqrt(), index, sentence.clone()));
    }

    // ---- 步 5 选句与拼接（top N → 原句序恢复 → 句界截断）----
    // 平手句序前者优先（score 降序 + index 升序全序）
    scored.sort_by(|a, b| {
        b.0.partial_cmp(&a.0)
            .unwrap_or(std::cmp::Ordering::Equal)
            .then(a.1.cmp(&b.1))
    });
    let mut selected: Vec<(f64, usize, String)> = scored.into_iter().take(max_sentences).collect();
    selected.sort_by_key(|item| item.1); // 原句序恢复排列
    let mut text = String::new();
    for (_, _, sentence) in &selected {
        let candidate = format!("{text}{sentence}");
        if candidate.chars().count() > max_chars {
            break; // 句界截断：整句粒度取舍零半句残留
        }
        text = candidate;
    }
    if text.is_empty() {
        return SummaryOutput { text: String::new(), degraded: true };
    }
    SummaryOutput { text, degraded: false }
}

/// 围栏整段移除（含开闭围栏行本身；未闭合围栏至文本尾全部移除）。
/// 开围栏 = ≤3 前导空格 + ≥3 连续同字符（反引号或波浪号）；闭围栏 = 同字符且长度 ≥ 开围栏 + 仅尾随空白。
fn strip_fenced_blocks(body: &str) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    let mut close: Option<(char, usize)> = None; // (围栏字符, 最小长度)
    for line in body.split('\n') {
        if let Some((ch, min_len)) = close {
            if is_fence_close(line, ch, min_len) {
                close = None;
            }
            continue;
        }
        match fence_open(line) {
            Some(spec) => close = Some(spec),
            None => out.push(line.to_string()),
        }
    }
    out
}

fn fence_open(line: &str) -> Option<(char, usize)> {
    let chars: Vec<char> = line.chars().collect();
    let mut i = 0;
    while i < chars.len() && chars[i] == ' ' {
        i += 1;
    }
    if i > 3 || i >= chars.len() {
        return None; // 前导空格 >3 或空行 → 非围栏
    }
    let ch = chars[i];
    if ch != '`' && ch != '~' {
        return None;
    }
    let mut run = 0;
    while i + run < chars.len() && chars[i + run] == ch {
        run += 1;
    }
    if run >= 3 {
        Some((ch, run))
    } else {
        None
    }
}

fn is_fence_close(line: &str, ch: char, min_len: usize) -> bool {
    let chars: Vec<char> = line.chars().collect();
    let mut i = 0;
    while i < chars.len() && chars[i] == ' ' {
        i += 1;
    }
    if i > 3 {
        return false;
    }
    let mut run = 0;
    while i + run < chars.len() && chars[i + run] == ch {
        run += 1;
    }
    if run < min_len {
        return false;
    }
    chars[i + run..].iter().all(|c| c.is_whitespace())
}

/// 单行清洗：标题行/表格行/HTML 媒体标签行整行剥除；图片语法剥记号；
/// media/ 路径或音视频扩展名链接目标残留整行剥除；链接取锚文本；反引号剥记号留文本。
/// 返回 None = 整行剥除；返回 Some(work) = 剥后文本（TS 版未 trim 原样返回口径照搬）。
fn clean_line(line: &str) -> Option<String> {
    let trimmed = line.trim();
    if trimmed.is_empty() {
        return None;
    }
    if is_heading_line(trimmed) {
        return None;
    }
    if trimmed.starts_with('|') {
        return None; // 表格行（GFM 行首竖线口径）
    }
    if is_html_media_tag_line(trimmed) {
        return None;
    }
    let mut work = remove_image_syntax(line);
    if work.contains("media/") {
        return None; // media/ 路径引用（TS MEDIA_PATH_RE 无锚定 contains 口径等价）
    }
    for target in link_targets(&work) {
        let base = target.split(['#', '?']).next().unwrap_or("");
        if has_av_ext(base) {
            return None;
        }
    }
    work = replace_link_anchors(&work);
    work = work.replace('`', "");
    if work.trim().is_empty() {
        None
    } else {
        Some(work)
    }
}

/// ATX 标题行判定：`^#{1,6}([ \t]|$)`。
fn is_heading_line(trimmed: &str) -> bool {
    let chars: Vec<char> = trimmed.chars().collect();
    let mut i = 0;
    while i < chars.len() && chars[i] == '#' {
        i += 1;
    }
    if i == 0 || i > 6 {
        return false;
    }
    i >= chars.len() || chars[i] == ' ' || chars[i] == '\t'
}

/// HTML 媒体标签行首判定：`^<(video|audio|img|source)\b`（大小写不敏感；\b = 后续字符非 ASCII 词字符）。
fn is_html_media_tag_line(trimmed: &str) -> bool {
    let lower = trimmed.to_lowercase();
    for tag in ["video", "audio", "img", "source"] {
        if let Some(rest) = lower.strip_prefix(&format!("<{tag}")) {
            match rest.chars().next() {
                None => return true,
                Some(c) if !(c.is_ascii_alphanumeric() || c == '_') => return true,
                _ => {}
            }
        }
    }
    false
}

/// 图片语法剥除：`!\[[^\]]*\](\([^)]*\)|\[[^\]]*\])` 整段移除（剥记号留空——TS 版 replace '' 同款）。
fn remove_image_syntax(s: &str) -> String {
    let chars: Vec<char> = s.chars().collect();
    let mut out = String::new();
    let mut i = 0;
    while i < chars.len() {
        if chars[i] == '!' && i + 1 < chars.len() && chars[i + 1] == '[' {
            if let Some(end) = bracket_span_end(&chars, i + 1) {
                i = end;
                continue;
            }
        }
        out.push(chars[i]);
        i += 1;
    }
    out
}

/// 链接语法取锚文本：`\[([^\]]*)\](\([^)]*\)|\[[^\]]*\])` → 以组 1（锚文本）替换整段。
fn replace_link_anchors(s: &str) -> String {
    let chars: Vec<char> = s.chars().collect();
    let mut out = String::new();
    let mut i = 0;
    while i < chars.len() {
        if chars[i] == '[' {
            if let Some((anchor, end)) = bracket_span_with_anchor(&chars, i) {
                out.push_str(&anchor);
                i = end;
                continue;
            }
        }
        out.push(chars[i]);
        i += 1;
    }
    out
}

/// 从 `[` 起解析括号段：`]` 前为锚文本；`]` 后须跟 `(...)` 或 `[...]` 才成段。
/// 返回 (锚文本, 段末下一位置)；不成段返回 None。
fn bracket_span_with_anchor(chars: &[char], start: usize) -> Option<(String, usize)> {
    debug_assert_eq!(chars[start], '[');
    let mut j = start + 1;
    while j < chars.len() && chars[j] != ']' {
        j += 1;
    }
    if j >= chars.len() {
        return None;
    }
    let anchor: String = chars[start + 1..j].iter().collect();
    let end = match chars.get(j + 1) {
        Some('(') => closing_pos(chars, j + 1)?,
        Some('[') => closing_pos(chars, j + 1)?,
        _ => return None,
    };
    Some((anchor, end))
}

/// 图片语法段末判定（`![...]` 形态；锚文本不参与输出）。
fn bracket_span_end(chars: &[char], bracket_start: usize) -> Option<usize> {
    bracket_span_with_anchor(chars, bracket_start).map(|(_, end)| end)
}

/// 从开括号位置起找最近闭括号，返回其后一位置；无闭括号 None。
fn closing_pos(chars: &[char], open: usize) -> Option<usize> {
    let close = match chars[open] {
        '(' => ')',
        '[' => ']',
        _ => return None,
    };
    let mut j = open + 1;
    while j < chars.len() && chars[j] != close {
        j += 1;
    }
    if j < chars.len() {
        Some(j + 1)
    } else {
        None
    }
}

/// 链接目标提取：`\]\(([^)]*)\)` 全部匹配的目标串（无闭括号的 `](` 不成段——扫描续行同款）。
fn link_targets(s: &str) -> Vec<String> {
    let chars: Vec<char> = s.chars().collect();
    let mut targets = Vec::new();
    let mut i = 0;
    while i + 1 < chars.len() {
        if chars[i] == ']' && chars[i + 1] == '(' {
            if let Some(end) = closing_pos(&chars, i + 1) {
                targets.push(chars[i + 2..end - 1].iter().collect());
                i = end;
                continue;
            }
        }
        i += 1;
    }
    targets
}

fn has_av_ext(target: &str) -> bool {
    let lower = target.to_lowercase();
    AUDIO_VIDEO_EXTS.iter().any(|ext| lower.ends_with(&format!(".{ext}")))
}

/// 分句：符集切分（连续分隔符并合）→ trim → 碎句过滤 → 同句去重保留首现。
fn split_sentences(text: &str) -> Vec<String> {
    let mut pool: Vec<String> = Vec::new();
    let mut seen: HashSet<String> = HashSet::new();
    let mut cur = String::new();
    for ch in text.chars() {
        if SENTENCE_SPLIT_CHARS.contains(&ch) {
            push_sentence(&mut cur, &mut pool, &mut seen);
        } else {
            cur.push(ch);
        }
    }
    push_sentence(&mut cur, &mut pool, &mut seen);
    pool
}

fn push_sentence(cur: &mut String, pool: &mut Vec<String>, seen: &mut HashSet<String>) {
    let sentence = cur.trim().to_string();
    cur.clear();
    if sentence.chars().count() < MIN_SENTENCE_CODEPOINTS {
        return;
    }
    if seen.contains(&sentence) {
        return;
    }
    seen.insert(sentence.clone());
    pool.push(sentence);
}

#[cfg(test)]
mod tests {
    #![allow(non_snake_case)] // 中文测试名（语义即文档）
    use super::*;
    use crate::tokenizer::tokenize;

    fn tok(text: &str) -> Vec<String> {
        tokenize(text)
    }
    fn extract(body: &str) -> SummaryOutput {
        extract_summary("标题", body, &tok)
    }

    #[test]
    fn 空正文降级() {
        let out = extract("");
        assert!(out.degraded);
        assert_eq!(out.text, "");
        let out2 = extract_summary("标题", "```\n只有围栏\n```", &tok);
        assert!(out2.degraded);
    }

    #[test]
    fn 碎句过滤与分句切分() {
        // 「好」= 1 码点 <4 → 弃；其余保留（TS 分句剥句读标点——选句无尾 punctuation）
        let out = extract("今天天气不错。好。明天也还行吧。");
        assert!(!out.degraded);
        assert!(out.text.contains("今天天气不错"));
        assert!(!out.text.contains("好明天"), "碎句「好」应被过滤");
    }

    #[test]
    fn 同句去重保留首现() {
        let out = extract("重复的句子内容。重复的句子内容。别的内容在此。");
        assert_eq!(out.text.matches("重复的句子内容").count(), 1);
    }

    #[test]
    fn 围栏与标题与表格剥除() {
        let body = "# 章节标题不应入摘要\n```\n围栏内的代码内容abc\n```\n| 表格 | 行 |\n正文第一句内容在此。正文第二句内容也在此处。";
        let out = extract(body);
        assert!(!out.text.contains("章节标题"));
        assert!(!out.text.contains("围栏内"));
        assert!(!out.text.contains("表格"));
        assert!(out.text.contains("正文第一句内容在此"));
    }

    #[test]
    fn 媒体行与链接锚文本() {
        // 三句池（maxSentences=3 全入选）：图片语法剥除行 / 链接锚文本行 / HTML 媒体行剥除 / 正常句
        let body = "视频引用如下![图片说明](media/a.png)\n[链接文本](https://example.com/page)\n嵌入视频：<video src=\"media/b.mp4\"></video>\n正常句子内容保留在此处";
        let out = extract_summary_opts("标题", body, &tok, 160, 3);
        assert!(out.text.contains("链接文本"), "链接应取锚文本");
        assert!(!out.text.contains("example.com"), "URL 不应入摘要");
        assert!(!out.text.contains("图片说明"), "图片整段剥除");
        assert!(!out.text.contains("video"), "HTML 媒体行剥除");
        assert!(out.text.contains("正常句子内容保留在此处"));
    }

    #[test]
    fn 音视频链接目标整行剥除() {
        let body = "正常内容句子在此。下载链接见附件 [资源](files/demo.mp4)。\n另一句正常内容也存在。";
        let out = extract(body);
        assert!(!out.text.contains("附件"), "含音视频目标的行整行剥除");
        assert!(out.text.contains("另一句正常内容也存在"));
    }

    #[test]
    fn 首句加成与平手句序() {
        // 两句词频对称——首句加成 +1.5 使首句胜出；选句按原句序拼接（TS 分句剥标点——无尾句号）
        let body = "第一句话内容甲。第二句话内容乙。";
        let out = extract(body);
        assert_eq!(out.text, "第一句话内容甲第二句话内容乙", "两句均入选且按原句序");
        let out3 = extract_summary_opts("标题", "第一句话内容甲。第二句话内容乙。第三句话内容丙。", &tok, 160, 3);
        assert_eq!(out3.text, "第一句话内容甲第二句话内容乙第三句话内容丙");
    }

    #[test]
    fn 标题词权重倍增() {
        // 标题词「安全」在句 2 出现多次（×2 权重）vs 句 1 常见词——句 2 应入选（maxSentences=1 单句）
        let body = "常见词常见词常见词常见词在此句。安全安全安全安全安全在此句。";
        let out = extract_summary_opts("安全手册", body, &tok, 160, 1);
        assert!(out.text.contains("安全安全安全"), "标题词权重 ×2 应使含标题词句入选");
    }

    #[test]
    fn 句界截断零半句残留() {
        let body = "第一句足够长的内容。第二句足够长的内容也在此。第三句足够长的内容存在。";
        let out = extract_summary_opts("标题", body, &tok, 12, 3);
        assert!(out.text.chars().count() <= 12);
        // 首句 9 码点入选；拼接第二句（+9=18）超 12 → 整句舍弃（零半句残留）
        assert_eq!(out.text, "第一句足够长的内容");
    }

    #[test]
    fn 反引号剥记号留文本() {
        let out = extract("代码 `foo` 与正文混合的一句。");
        assert!(out.text.contains("代码 foo 与正文混合的一句"));
        assert!(!out.text.contains('`'));
    }

    #[test]
    fn 确定性同输入同输出() {
        let body = "确定性测试句子一。确定性测试句子二。确定性测试句子三。";
        let a = extract(body);
        let b = extract(body);
        assert_eq!(a, b);
    }
}