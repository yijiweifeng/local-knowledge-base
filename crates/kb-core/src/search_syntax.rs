//! 搜索语法操作符解析与后置过滤纯函数族（移植 Electron 版 src/shared/search-syntax.ts，
//! C53/C63/C64/C65 口径钉死）。零依赖纯函数：索引层零触碰——操作符解析与后置过滤全部
//! 纯函数下沉本模块；token 路径经既有检索得候选后内存过滤；索引路径后置过滤后条数可能
//! 缩减——如实缩减非缺陷。
//!
//! 词法口径（C63 收口）：
//! - `"` 起至下一 `"` 止 = 一个短语（引号内允许空格、一律字面取值）；引号作 token 边界；
//! - 未闭合引号 → 该 `"` 按普通字符并入当前累积段继续扫描（容错形态）；
//! - 非引号文本按空白切分；普通查询恒等：textTokens = 原词、其余空；
//! - tag:/type: 前缀判定仅施于非引号 token（大小写不敏感）；值 = 前缀后剩余段 trim；
//!   空值/非法枚举值 → emptyTag/emptyType 标志；
//! - `-词` 排除（C64）：同型多值 = 合取否定 AND；`-tag:值` 值口径与 tag: 一致；
//! - task:/task-todo:/task-done:（C65）：三前缀同族 OR——scope 三态 × term 不敏感子串；
//! - 组合语义：跨类型 AND、同类型多值 OR；empty 标志任一 true → 整体空候选集。
//!
//! 匹配口径（matches_syntax 单一来源——filter 与 build 共用）：
//! - tag = 精确大小写敏感包含；type = 枚举包含；短语 = body 大小写不敏感子串（围栏不排除）；
//! - 排除 = body 不敏感子串合取否定（任一命中即排除）；excludedTags 精确匹配；
//! - 任务条件经 extract_todos 资产口径联动（围栏排除/GFM 两态）。

use std::collections::HashMap;

use crate::todo_extract::extract_todos;
use crate::types::{Note, NoteType, SearchHit};

/// 任务条件 scope 三态。
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum TaskScope {
    Any,
    Todo,
    Done,
}

/// 单个任务条件（scope × term）。
#[derive(Debug, Clone)]
pub struct TaskCondition {
    pub scope: TaskScope,
    pub term: String,
}

/// 解析产物 AST（empty 标志为「空候选集贡献」——AND 短路语义）。
#[derive(Debug, Clone, Default)]
pub struct SearchSyntaxAst {
    /// 普通文本词（保持输入序——供索引路径 join(' ') 原样下发）。
    pub text_tokens: Vec<String>,
    /// tag: 值清单（同型多值 OR；大小写敏感精确匹配）。
    pub tags: Vec<String>,
    /// type: 值清单（同型多值 OR；枚举 NoteType）。
    pub types: Vec<NoteType>,
    /// "精确短语" 清单（同型多值 OR；body 大小写不敏感子串）。
    pub phrases: Vec<String>,
    /// -词 排除清单（同型多值 = 合取否定 AND）。
    pub excludes: Vec<String>,
    /// -tag:值 排除清单（值口径与 tag: 一致）。
    pub excluded_tags: Vec<String>,
    /// task: 族任务条件清单（同族 OR）。
    pub tasks: Vec<TaskCondition>,
    /// tag: 空值标志（true → 整体空候选集）。
    pub empty_tag: bool,
    /// type: 空值/非法枚举值标志。
    pub empty_type: bool,
    /// 排除空值标志（`-`/`-tag:` 空值）。
    pub empty_exclude: bool,
    /// 任务空值标志（task: 空 term）。
    pub empty_task: bool,
}

/// 词法扫描 token：text = 段字面；quoted = true 时引号内短语（可含空格）。
struct ScanToken {
    text: String,
    quoted: bool,
}

/// 引号感知单遍扫描（C63 词法收口）：闭合引号对产出短语 token（引号作边界，邻接不产生空
/// token）；未闭合引号按普通字符并入当前段；普通态按空白切分。
fn scan_tokens(raw: &str) -> Vec<ScanToken> {
    let chars: Vec<char> = raw.chars().collect();
    let mut tokens: Vec<ScanToken> = Vec::new();
    let mut i = 0;
    let mut cur = String::new();
    while i < chars.len() {
        let ch = chars[i];
        if ch == '"' {
            match chars[i + 1..].iter().position(|&c| c == '"') {
                None => {
                    // 未闭合：引号按普通字符并入当前累积段继续扫描（容错形态）
                    cur.push('"');
                    i += 1;
                }
                Some(off) => {
                    let close = i + 1 + off;
                    if !cur.is_empty() {
                        tokens.push(ScanToken { text: std::mem::take(&mut cur), quoted: false });
                    }
                    tokens.push(ScanToken { text: chars[i + 1..close].iter().collect(), quoted: true });
                    i = close + 1;
                }
            }
        } else if ch.is_whitespace() {
            if !cur.is_empty() {
                tokens.push(ScanToken { text: std::mem::take(&mut cur), quoted: false });
            }
            i += 1;
        } else {
            cur.push(ch);
            i += 1;
        }
    }
    if !cur.is_empty() {
        tokens.push(ScanToken { text: cur, quoted: false });
    }
    tokens
}

/// 解析原始查询串为 AST（纯提取零过滤——普通查询恒等：textTokens = 原词、其余空）。
pub fn parse_search_syntax(raw: &str) -> SearchSyntaxAst {
    let mut ast = SearchSyntaxAst::default();
    for token in scan_tokens(raw) {
        if token.quoted {
            // 引号内一律按字面取值（含 tag:/type: 前缀字面、保留字与 `-` 字面——无转义语法）
            ast.phrases.push(token.text);
            continue;
        }
        let text = &token.text;
        let lower = text.to_lowercase();
        if lower.starts_with("tag:") {
            let value = text[4..].trim().to_string();
            if value.is_empty() {
                ast.empty_tag = true;
            } else {
                ast.tags.push(value);
            }
            continue;
        }
        if lower.starts_with("type:") {
            let value = text[5..].trim().to_string();
            if value.is_empty() {
                ast.empty_type = true;
                continue;
            }
            let normalized = value.to_lowercase();
            match NoteType::parse(&normalized) {
                Some(note_type) => ast.types.push(note_type),
                None => ast.empty_type = true, // 非法枚举值归并 emptyType（与空值同空集）
            }
            continue;
        }
        // `-` 前缀排除判定（C64）：引号感知词法地基——quoted 永不进本支；`--词` 仅剥首个 `-`
        if text.starts_with('-') {
            let rest = &text[1..];
            if rest.to_lowercase().starts_with("tag:") {
                let value = rest[4..].trim().to_string();
                if value.is_empty() {
                    ast.empty_exclude = true;
                } else {
                    ast.excluded_tags.push(value);
                }
                continue;
            }
            if rest.is_empty() {
                ast.empty_exclude = true; // `-` 裸词 → 空候选集诚实
            } else {
                ast.excludes.push(rest.to_string());
            }
            continue;
        }
        // task 三前缀判定（C65）：长前缀先判（task-todo:/task-done: 先于 task:）；lowercase 域判定
        let (prefix_len, scope) = if lower.starts_with("task-todo:") {
            (10, TaskScope::Todo)
        } else if lower.starts_with("task-done:") {
            (10, TaskScope::Done)
        } else if lower.starts_with("task:") {
            (5, TaskScope::Any)
        } else {
            ast.text_tokens.push(text.clone());
            continue;
        };
        let term = text[prefix_len..].trim().to_string();
        if term.is_empty() {
            ast.empty_task = true;
        } else {
            ast.tasks.push(TaskCondition { scope, term });
        }
    }
    ast
}

/// 单笔记判定单一来源（filter 与 build 共用——口径漂移零风险）：
/// empty 标志首检 → tag 精确（同型 OR）→ type 枚举（同型 OR）→ 短语 body 不敏感子串（OR）
/// → 排除（合取否定 AND）→ 任务条件（同族 OR × scope 三态）→ true。跨类型 AND。
pub fn matches_syntax(note: &Note, ast: &SearchSyntaxAst) -> bool {
    if ast.empty_tag || ast.empty_type || ast.empty_exclude || ast.empty_task {
        return false; // 空值 → 整体空候选集（AND 短路）
    }
    if !ast.tags.is_empty() && !ast.tags.iter().any(|tag| note.meta.tags.iter().any(|t| t == tag)) {
        return false;
    }
    if !ast.types.is_empty() && !ast.types.contains(&note.meta.note_type) {
        return false;
    }
    if !ast.phrases.is_empty() {
        let lower_body = note.body.to_lowercase();
        if !ast.phrases.iter().any(|phrase| lower_body.contains(&phrase.to_lowercase())) {
            return false;
        }
    }
    // 排除检查（合取否定——`-a -b` = 不含 a 且不含 b，任一命中即排除）
    if !ast.excludes.is_empty() {
        let lower_body = note.body.to_lowercase();
        if ast.excludes.iter().any(|word| lower_body.contains(&word.to_lowercase())) {
            return false;
        }
    }
    if !ast.excluded_tags.is_empty()
        && ast.excluded_tags.iter().any(|tag| note.meta.tags.iter().any(|t| t == tag))
    {
        return false;
    }
    // 任务条件（C65）：extract_todos 单笔记单调用——多 task 条件复用同数组；
    // scope 三态 × term 不敏感子串；同族 OR = any 语义；围栏排除 = 资产口径联动
    if !ast.tasks.is_empty() {
        let items = extract_todos(&note.meta.id, &note.body);
        let ok = ast.tasks.iter().any(|t| {
            let lower_term = t.term.to_lowercase();
            items.iter().any(|item| {
                match t.scope {
                    TaskScope::Todo if item.checked => return false,
                    TaskScope::Done if !item.checked => return false,
                    _ => {}
                }
                item.text.to_lowercase().contains(&lower_term)
            })
        });
        if !ok {
            return false;
        }
    }
    true
}

/// token 路径后置过滤：既有检索候选经 matches_syntax 逐一过滤；命中而内存无对应笔记
/// （极端竞态）→ 剔除（诚实口径）。返回新数组（不可变）。
pub fn filter_hits_by_syntax(hits: &[SearchHit], notes: &[Note], ast: &SearchSyntaxAst) -> Vec<SearchHit> {
    let by_id: HashMap<&str, &Note> = notes.iter().map(|n| (n.meta.id.as_str(), n)).collect();
    hits.iter()
        .filter(|hit| by_id.get(hit.id.as_str()).map_or(false, |note| matches_syntax(note, ast)))
        .cloned()
        .collect()
}

/// 纯操作符路径候选构造：全活跃笔记经 matches_syntax 过滤 → 映射 { id, snippet: '', score: 0 }
/// → 显式按 updatedAt 倒序排序（稳定排序——相等保持原序）。
pub fn build_operator_hits(notes: &[Note], ast: &SearchSyntaxAst) -> Vec<SearchHit> {
    let mut matched: Vec<&Note> = notes.iter().filter(|note| matches_syntax(note, ast)).collect();
    matched.sort_by(|a, b| b.meta.updated_at.cmp(&a.meta.updated_at));
    matched
        .into_iter()
        .map(|note| SearchHit { id: note.meta.id.clone(), snippet: String::new(), score: 0 })
        .collect()
}

#[cfg(test)]
mod tests {
    #![allow(non_snake_case)] // 中文测试名（语义即文档）
    use super::*;
    use crate::types::{FrontMatter, Note};

    fn note(id: &str, note_type: NoteType, title: &str, tags: &[&str], body: &str, updated_at: &str) -> Note {
        Note {
            meta: FrontMatter {
                id: id.into(),
                note_type,
                title: title.into(),
                tags: tags.iter().map(|s| s.to_string()).collect(),
                url: None,
                summary: None,
                favicon: None,
                created_at: updated_at.into(),
                updated_at: updated_at.into(),
                custom: None,
            },
            body: body.into(),
            relative_path: format!("notes/{id}.md"),
            absolute_path: None,
            encrypted: None,
        }
    }

    #[test]
    fn 普通查询恒等() {
        let ast = parse_search_syntax("报销 季度");
        assert_eq!(ast.text_tokens, vec!["报销".to_string(), "季度".to_string()]);
        assert!(ast.tags.is_empty() && ast.types.is_empty() && ast.phrases.is_empty());
        assert!(!ast.empty_tag && !ast.empty_type && !ast.empty_exclude && !ast.empty_task);
    }

    #[test]
    fn 引号短语允许空格() {
        let ast = parse_search_syntax("\"star wars\" 电影");
        assert_eq!(ast.phrases, vec!["star wars".to_string()]);
        assert_eq!(ast.text_tokens, vec!["电影".to_string()]);
    }

    #[test]
    fn 引号作边界邻接不产生空词() {
        let ast = parse_search_syntax("a\"b c\"d");
        assert_eq!(ast.text_tokens, vec!["a".to_string(), "d".to_string()]);
        assert_eq!(ast.phrases, vec!["b c".to_string()]);
    }

    #[test]
    fn 未闭合引号容错形态() {
        let ast = parse_search_syntax("报销 \"季度 总结");
        assert_eq!(ast.text_tokens, vec!["报销".to_string(), "\"季度".to_string(), "总结".to_string()]);
        assert!(ast.phrases.is_empty());
    }

    #[test]
    fn 前缀大小写不敏感与空值标志() {
        let ast = parse_search_syntax("TAG:报销 Type:LINK type: tag:");
        assert_eq!(ast.tags, vec!["报销".to_string()]);
        assert_eq!(ast.types, vec![NoteType::Link]);
        assert!(ast.empty_type, "空 type 值 → 标志");
        assert!(ast.empty_tag, "空 tag 值 → 标志");
    }

    #[test]
    fn 非法枚举归并空候选集() {
        let ast = parse_search_syntax("type:unknown");
        assert!(ast.empty_type);
        assert!(ast.types.is_empty());
    }

    #[test]
    fn 排除操作符族() {
        let ast = parse_search_syntax("-敏感 -tag:私密 --双横");
        assert_eq!(ast.excludes, vec!["敏感".to_string(), "-双横".to_string()]);
        assert_eq!(ast.excluded_tags, vec!["私密".to_string()]);
        assert!(!ast.empty_exclude);
        let bare = parse_search_syntax("-");
        assert!(bare.empty_exclude);
        let empty_tag = parse_search_syntax("-tag:");
        assert!(empty_tag.empty_exclude);
    }

    #[test]
    fn 任务三前缀() {
        let ast = parse_search_syntax("task-todo:买 TASK-DONE:写 task:");
        assert_eq!(ast.tasks.len(), 2);
        assert_eq!(ast.tasks[0].scope, TaskScope::Todo);
        assert_eq!(ast.tasks[0].term, "买");
        assert_eq!(ast.tasks[1].scope, TaskScope::Done);
        assert!(ast.empty_task, "空 term → 标志");
    }

    #[test]
    fn 组合语义跨型AND同型OR() {
        let n1 = note("n1", NoteType::Note, "甲", &["工作"], "报销流程说明", "2027-01-01T00:00:00.000Z");
        let n2 = note("n2", NoteType::Link, "乙", &["生活"], "报销记录", "2027-01-02T00:00:00.000Z");
        let n3 = note("n3", NoteType::Note, "丙", &["工作"], "其他内容", "2027-01-03T00:00:00.000Z");
        let notes = vec![n1, n2, n3];
        // tag OR：工作|生活 → 全中
        let ast = parse_search_syntax("tag:工作 tag:生活");
        assert_eq!(build_operator_hits(&notes, &ast).len(), 3);
        // 跨型 AND：type:note + tag:工作 → n1/n3（两篇均 Note 型且带工作标签）
        let ast = parse_search_syntax("type:note tag:工作");
        let hits = build_operator_hits(&notes, &ast);
        assert_eq!(hits.len(), 2);
        // 排除：-tag:生活 → n2 出局
        let ast = parse_search_syntax("-tag:生活");
        assert_eq!(build_operator_hits(&notes, &ast).len(), 2);
        // 排除词合取否定：-报销 → n1/n2 出局
        let ast = parse_search_syntax("-报销");
        let hits = build_operator_hits(&notes, &ast);
        assert_eq!(hits.len(), 1);
        assert_eq!(hits[0].id, "n3");
    }

    #[test]
    fn empty标志整体空候选集() {
        let n = note("n1", NoteType::Note, "甲", &[], "内容", "2027-01-01T00:00:00.000Z");
        let notes = vec![n];
        for raw in ["tag:", "type:", "-", "task:", "type:bad"] {
            let ast = parse_search_syntax(raw);
            assert!(!matches_syntax(&notes[0], &ast), "{raw} → 空候选集");
            assert!(build_operator_hits(&notes, &ast).is_empty());
        }
    }

    #[test]
    fn 短语与任务匹配() {
        let n = note("n1", NoteType::Note, "甲", &[], "- [ ] 买牛奶\n- [x] 已写完\n正文含 Star Wars 台词", "2027-01-01T00:00:00.000Z");
        let notes = vec![n];
        let ast = parse_search_syntax("\"star wars\"");
        assert!(matches_syntax(&notes[0], &ast), "短语大小写不敏感子串");
        let ast = parse_search_syntax("task-todo:买");
        assert!(matches_syntax(&notes[0], &ast), "TODO 项含关键词");
        let ast = parse_search_syntax("task-done:写");
        assert!(matches_syntax(&notes[0], &ast), "DONE 项含关键词");
        let ast = parse_search_syntax("task-todo:写");
        assert!(!matches_syntax(&notes[0], &ast), "scope todo 不含已完成项");
    }

    #[test]
    fn 操作符候选按更新时间倒序() {
        let notes = vec![
            note("a", NoteType::Note, "甲", &[], "x", "2027-01-01T00:00:00.000Z"),
            note("b", NoteType::Note, "乙", &[], "x", "2027-01-03T00:00:00.000Z"),
            note("c", NoteType::Note, "丙", &[], "x", "2027-01-02T00:00:00.000Z"),
        ];
        let ast = parse_search_syntax("");
        let hits = build_operator_hits(&notes, &ast);
        let ids: Vec<&str> = hits.iter().map(|h| h.id.as_str()).collect();
        assert_eq!(ids, vec!["b", "c", "a"]);
        assert!(hits.iter().all(|h| h.snippet.is_empty() && h.score == 0));
    }

    #[test]
    fn 后置过滤剔除无主命中() {
        let notes = vec![note("n1", NoteType::Note, "甲", &["工作"], "内容", "2027-01-01T00:00:00.000Z")];
        let hits = vec![
            SearchHit { id: "n1".into(), snippet: "s".into(), score: 3 },
            SearchHit { id: "ghost".into(), snippet: "s".into(), score: 1 },
        ];
        let ast = parse_search_syntax("tag:工作");
        let filtered = filter_hits_by_syntax(&hits, &notes, &ast);
        assert_eq!(filtered.len(), 1);
        assert_eq!(filtered[0].id, "n1");
    }
}