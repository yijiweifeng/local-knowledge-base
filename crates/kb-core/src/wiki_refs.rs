//! C43 双链引用扫描与改写纯函数（移植 Electron 版 src/shared/wiki-refs.ts，口径逐字对齐）。
//!
//! 扫描口径与 C01 解析口径对齐：`[[标题]]` 精确匹配（内文本 trim 后全等，大小写敏感）；
//! `[[旧标题|别名]]` 前缀匹配（首 `|` 前段 trim 后全等）；代码围栏排除（开围栏 ≤3 前导空格 +
//! ≥3 连续 ` 或 ~；闭围栏须同字符且长度 ≥ 开围栏；未闭合至文档尾全部排除）；行内代码跨度排除
//! （反引号串按长度配对，代码跨度内容替换为等长空格；未闭合开串至行尾保守口径）；`![[` 嵌入块排除。
//!
//! C86 块锚扩展：[[note#anchor]] 计入标题引用（parse_block_anchor 单源），改写面锚段就地保留。
//! 字节口径说明：TS 侧索引为 UTF-16 单元、Rust 侧为 UTF-8 字节——掩码以等长空格替换字节跨度、
//! 命中位置以字节偏移切片原文，两侧内部自洽一致（掩码不改变跨度长度，定位不漂移）。

/// 单行命中（掩码行内）：位置 + 长度 + 块锚段（None = 无锚）。
#[derive(Debug, Clone)]
pub struct WikiHit {
    pub at: usize,
    pub length: usize,
    pub anchor: Option<String>,
}

/// 块锚切分结果（title 段 trim；anchor 仅含 '#' 输入存在）。
#[derive(Debug, Clone)]
pub struct ParsedBlockAnchor {
    pub title: String,
    pub anchor: Option<String>,
}

/// [[内文本]] 块锚切分词法单源（C86）：'#' 首段 split + 两段 trim；'|'（别名词法）/空段组合 → None。
pub fn parse_block_anchor(link: &str) -> Option<ParsedBlockAnchor> {
    if link.is_empty() {
        return None;
    }
    if link.contains('|') {
        return None; // 别名词法字面量退化
    }
    match link.find('#') {
        None => {
            let title = link.trim();
            if title.is_empty() {
                None
            } else {
                Some(ParsedBlockAnchor { title: title.to_string(), anchor: None })
            }
        }
        Some(hash_at) => {
            let title = link[..hash_at].trim().to_string();
            let anchor = link[hash_at + 1..].trim().to_string();
            if title.is_empty() || anchor.is_empty() {
                None // 空段组合 → 字面量退化信号
            } else {
                Some(ParsedBlockAnchor { title, anchor: Some(anchor) })
            }
        }
    }
}

/// 行内代码跨度掩码（口径镜像 wiki-links.ts maskInlineCode）：反引号串按长度配对，
/// 代码跨度内容替换为等长空格；未闭合开串至行尾保守口径。
fn mask_inline_code(line: &str) -> String {
    struct Run {
        start: usize,
        end: usize,
        len: usize,
    }
    let bytes = line.as_bytes();
    let mut runs: Vec<Run> = Vec::new();
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'`' {
            let start = i;
            while i < bytes.len() && bytes[i] == b'`' {
                i += 1;
            }
            runs.push(Run { start, end: i, len: i - start });
        } else {
            i += 1;
        }
    }
    if runs.is_empty() {
        return line.to_string();
    }
    // 按长度分栈配对（弹栈成对；余栈至行尾）
    let mut stacks: std::collections::BTreeMap<usize, Vec<Run>> = std::collections::BTreeMap::new();
    let mut regions: Vec<(usize, usize)> = Vec::new();
    for run in &runs {
        let entry = stacks.entry(run.len).or_default();
        if !entry.is_empty() {
            let opener = entry.pop().unwrap();
            regions.push((opener.end, run.start));
        } else {
            entry.push(Run { start: run.start, end: run.end, len: run.len });
        }
    }
    for stack in stacks.values() {
        for opener in stack {
            regions.push((opener.end, bytes.len()));
        }
    }
    if regions.is_empty() {
        return line.to_string();
    }
    let mut chars: Vec<u8> = bytes.to_vec();
    for (from, to) in regions {
        for k in from..to {
            if k < chars.len() {
                chars[k] = b' ';
            }
        }
    }
    String::from_utf8(chars).unwrap_or_else(|_| line.to_string())
}

/// 围栏开判定：≤3 前导空格 + ≥3 连续 ` 或 ~；返回 (字符, 长度)。
fn fence_open(line: &str) -> Option<(char, usize)> {
    let mut spaces = 0;
    let mut idx = 0;
    let bytes = line.as_bytes();
    while idx < bytes.len() && bytes[idx] == b' ' {
        spaces += 1;
        idx += 1;
    }
    if spaces > 3 {
        return None;
    }
    let c = *bytes.get(idx)?;
    if c != b'`' && c != b'~' {
        return None;
    }
    let mut len = 0;
    while idx + len < bytes.len() && bytes[idx + len] == c {
        len += 1;
    }
    if len < 3 {
        return None;
    }
    Some((c as char, len))
}

/// 围栏闭判定：≤3 前导空格 + 同字符 ≥ fence_len + 至行尾仅空白。
fn fence_close(line: &str, fence_char: char, fence_len: usize) -> bool {
    let mut spaces = 0;
    let mut idx = 0;
    let bytes = line.as_bytes();
    while idx < bytes.len() && bytes[idx] == b' ' {
        spaces += 1;
        idx += 1;
    }
    if spaces > 3 {
        return false;
    }
    let mut count = 0;
    while idx + count < bytes.len() && bytes[idx + count] as char == fence_char {
        count += 1;
    }
    if count < fence_len {
        return false;
    }
    line[idx + count..].trim().is_empty()
}

/// 单行命中扫描（掩码行）：`[[…]]` 内文本首 `|` 前段经 parse_block_anchor 判定标题全等。
fn scan_line(masked: &str, old_title: &str) -> Vec<WikiHit> {
    let bytes = masked.as_bytes();
    let mut found = Vec::new();
    let mut i = 0;
    while i + 1 < bytes.len() {
        if bytes[i] == b'[' && bytes[i + 1] == b'[' {
            // 嵌入块排除：前一字符 '!'
            if i > 0 && bytes[i - 1] == b'!' {
                i += 2;
                continue;
            }
            // 内文本 = [[ 后首个 bracket-free 段；须以 ]] 收口
            let mut j = i + 2;
            let inner_start = j;
            while j < bytes.len() && bytes[j] != b'[' && bytes[j] != b']' {
                j += 1;
            }
            if j + 1 < bytes.len() && bytes[j] == b']' && bytes[j + 1] == b']' && j > inner_start {
                let inner = &masked[inner_start..j];
                let title_part = match inner.find('|') {
                    Some(pipe) => &inner[..pipe],
                    None => inner,
                };
                if let Some(parsed) = parse_block_anchor(title_part) {
                    if parsed.title == old_title {
                        found.push(WikiHit {
                            at: i,
                            length: j + 2 - i,
                            anchor: parsed.anchor,
                        });
                    }
                }
                i = j + 2;
                continue;
            }
            i += 2;
            continue;
        }
        i += 1;
    }
    found
}

/// 单篇 body 内的旧标题引用命中数（围栏/行内代码/`![[` 排除口径见头注）。
pub fn count_wiki_title_refs(body: &str, old_title: &str) -> usize {
    let mut fence_char: Option<(char, usize)> = None;
    let mut count = 0;
    for line in body.split('\n') {
        if let Some((fc, fl)) = fence_char {
            if fence_close(line, fc, fl) {
                fence_char = None;
            }
            continue;
        }
        if let Some((fc, fl)) = fence_open(line) {
            fence_char = Some((fc, fl));
            continue;
        }
        let masked = mask_inline_code(line);
        count += scan_line(&masked, old_title).len();
    }
    count
}

/// 全量笔记扫描：返回引用旧标题的笔记 id 清单（去重、保序、含被改名笔记自身）。
pub fn scan_wiki_title_refs(notes: &[crate::types::Note], old_title: &str) -> Vec<String> {
    let mut result: Vec<String> = Vec::new();
    for note in notes {
        if count_wiki_title_refs(&note.body, old_title) > 0 && !result.contains(&note.meta.id) {
            result.push(note.meta.id.clone());
        }
    }
    result
}

/// 引用改写：命中处 `[[旧]]`/`[[旧|别名]]` 整段替换为 `[[新]]`（别名丢弃）；块锚引用锚段就地保留；
/// 排除口径同扫描；返回 (body, replaced)——replaced=0 时 body 原样返回。
pub fn rewrite_wiki_title_refs(body: &str, old_title: &str, new_title: &str) -> (String, usize) {
    let mut fence_char: Option<(char, usize)> = None;
    let mut replaced = 0usize;
    let mut out: Vec<String> = Vec::new();
    for line in body.split('\n') {
        if let Some((fc, fl)) = fence_char {
            out.push(line.to_string());
            if fence_close(line, fc, fl) {
                fence_char = None;
            }
            continue;
        }
        if let Some((fc, fl)) = fence_open(line) {
            fence_char = Some((fc, fl));
            out.push(line.to_string());
            continue;
        }
        let masked = mask_inline_code(line);
        let hits = scan_line(&masked, old_title);
        if hits.is_empty() {
            out.push(line.to_string());
            continue;
        }
        let mut rewritten = String::new();
        let mut cursor = 0usize;
        for hit in &hits {
            rewritten.push_str(&line[cursor..hit.at]);
            match &hit.anchor {
                Some(anchor) => rewritten.push_str(&format!("[[{new_title}#{anchor}]]")),
                None => rewritten.push_str(&format!("[[{new_title}]]")),
            }
            cursor = hit.at + hit.length;
            replaced += 1;
        }
        rewritten.push_str(&line[cursor..]);
        out.push(rewritten);
    }
    if replaced == 0 {
        (body.to_string(), 0)
    } else {
        (out.join("\n"), replaced)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn exact_and_alias_match() {
        assert_eq!(count_wiki_title_refs("见 [[旧标题]] 与 [[旧标题|别名]]", "旧标题"), 2);
        assert_eq!(count_wiki_title_refs("见 [[旧标题x]]", "旧标题"), 0);
    }

    #[test]
    fn fence_and_inline_code_excluded() {
        assert_eq!(count_wiki_title_refs("```\n[[旧]]\n```", "旧"), 0);
        assert_eq!(count_wiki_title_refs("行内 `[[旧]]` 排除", "旧"), 0);
        assert_eq!(count_wiki_title_refs("![[旧]]", "旧"), 0);
    }

    #[test]
    fn rewrite_keeps_anchor_and_drops_alias() {
        let (body, n) = rewrite_wiki_title_refs("[[旧#锚]] 与 [[旧|别名]]", "旧", "新");
        assert_eq!(n, 2);
        assert_eq!(body, "[[新#锚]] 与 [[新]]");
        // 零命中原样返回
        let (same, n0) = rewrite_wiki_title_refs("无引用", "旧", "新");
        assert_eq!(same, "无引用");
        assert_eq!(n0, 0);
    }

    #[test]
    fn block_anchor_lexical() {
        assert_eq!(parse_block_anchor("标题#锚").unwrap().anchor.as_deref(), Some("锚"));
        assert!(parse_block_anchor("a|b").is_none());
        assert!(parse_block_anchor("#锚").is_none());
        assert_eq!(parse_block_anchor("纯标题").unwrap().anchor, None);
    }
}