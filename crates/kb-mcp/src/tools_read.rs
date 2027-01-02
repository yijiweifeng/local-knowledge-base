//! MCP 只读工具（13 枚）：search_knowledge / get_note / list_notes / list_tags / list_todos /
//! list_trash / get_backlinks / get_forwardlinks / random_note / get_related / get_summaries /
//! get_vault_stats / list_due_cards。描述与 schema 与 Electron 版 src/mcp/tools-read.ts 逐字对齐。
//!
//! 口径登记（与 TS 版差）：
//! - siyuan 关联信息恒 null（SiyuanSyncStore 阶段 4 批 6 装配前——get_note 字段形状保留）；
//! - list_tags 平手排序 localeCompare('zh') → Rust 简单字节序 cmp；
//! - zod 校验差见 server.rs 头注（取参函数前置承接，isError 中文结果）。

use std::collections::HashMap;
use std::path::Path;

use serde_json::{Value, json, Map};

use kb_core::error::{CoreError, Result};
use kb_core::related_notes::{build_related_index, score_related};
use kb_core::search_syntax::{build_operator_hits, filter_hits_by_syntax, parse_search_syntax};
use kb_core::srs::{SRS_DUE_MAX, filter_due_cards, parse_srs_cards, today_iso};
use kb_core::summary_extract::extract_summary;
use kb_core::todo_extract::extract_todos;
use kb_core::tokenizer::tokenize;
use kb_core::types::{Note, NoteSummary, NoteType, SearchHit};
use kb_core::wiki_links::build_link_graph;

use crate::server::{ToolContext, ToolResult, error_result, text_result};

/// 检索缺省条数（SEARCH_DEFAULT_LIMIT 单一来源）。
const SEARCH_DEFAULT_LIMIT: u64 = 50;
/// 相关笔记缺省条数（RELATED_TOP_N 单一来源）。
const RELATED_TOP_N: u64 = 8;
/// 媒体图片扩展名白名单（get_vault_stats 分类——siyuan-convert IMAGE_EXTS 同口径词族）。
const IMAGE_EXTS_LOCAL: [&str; 9] = [".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg", ".bmp", ".ico", ".avif"];
/// 视频扩展名（VIDEO_EXTS 单一来源）。
const VIDEO_EXTS: [&str; 6] = [".mp4", ".webm", ".mov", ".mkv", ".avi", ".m4v"];
/// 音频扩展名（AUDIO_EXTS 单一来源）。
const AUDIO_EXTS: [&str; 7] = [".mp3", ".m4a", ".flac", ".wav", ".ogg", ".opus", ".aac"];

fn now_iso_ms() -> String {
    chrono::Utc::now().to_rfc3339_opts(chrono::SecondsFormat::Millis, true)
}

// ---- 取参助手（zod 校验的 Rust 承接面）----

pub(crate) fn get_str(args: &Value, key: &str) -> Option<String> {
    args.get(key).and_then(|v| v.as_str()).map(|s| s.to_string())
}

/// 必填非空字符串（TS z.string().min(1) 承接：缺失/空串 → Validation 中文）。
pub(crate) fn get_str_req(args: &Value, key: &str) -> Result<String> {
    match get_str(args, key) {
        Some(s) if !s.is_empty() => Ok(s),
        _ => Err(CoreError::Validation(format!("{key} 不能为空"))),
    }
}

fn get_u64(args: &Value, key: &str) -> Option<u64> {
    args.get(key).and_then(|v| v.as_u64())
}

fn get_bool(args: &Value, key: &str) -> bool {
    args.get(key).and_then(|v| v.as_bool()) == Some(true)
}

pub(crate) fn get_str_array(args: &Value, key: &str) -> Option<Vec<String>> {
    args.get(key)
        .and_then(|v| v.as_array())
        .map(|arr| arr.iter().filter_map(|x| x.as_str().map(String::from)).collect())
}

/// 可选键插入（Some 才携带——TS undefined 键经 JSON.stringify 天然省略同款）。
fn insert_if_some(obj: &mut Map<String, Value>, key: &str, value: Option<Value>) {
    if let Some(v) = value {
        obj.insert(key.to_string(), v);
    }
}

/// 自定义属性输出判据（C83 §3.7）：仅非空时携带。
fn custom_attr_value(note: &Note) -> Option<Value> {
    note.meta
        .custom
        .as_ref()
        .filter(|m| !m.is_empty())
        .map(|m| serde_json::to_value(m).unwrap_or(Value::Null))
}

/// 媒体目录文件分类计数（get_vault_stats）：递归遍历 + 扩展名白名单分类；.tmp 跳过；
/// 目录缺失 = 全零；白名单外文件计入 total（三分类为 total 子集——诚实口径）。
#[derive(Default)]
struct MediaCounts {
    images: u64,
    videos: u64,
    audio: u64,
    total: u64,
}

fn scan_media_files(media_abs: &Path) -> MediaCounts {
    let mut counts = MediaCounts::default();
    walk_media(media_abs, &mut counts);
    counts
}

fn walk_media(dir: &Path, counts: &mut MediaCounts) {
    let entries = match std::fs::read_dir(dir) {
        Ok(e) => e,
        Err(_) => return, // 目录缺失/不可读 = 全零（TS catch(() => null) 同款）
    };
    for entry in entries.flatten() {
        let name = entry.file_name().to_string_lossy().to_string();
        if name.to_lowercase().ends_with(".tmp") {
            continue;
        }
        let Ok(file_type) = entry.file_type() else { continue };
        if file_type.is_dir() {
            walk_media(&entry.path(), counts);
            continue;
        }
        if !file_type.is_file() {
            continue;
        }
        counts.total += 1;
        let ext = name
            .rsplit_once('.')
            .map(|(_, e)| format!(".{}", e.to_lowercase()))
            .unwrap_or_default();
        if VIDEO_EXTS.contains(&ext.as_str()) {
            counts.videos += 1;
        } else if AUDIO_EXTS.contains(&ext.as_str()) {
            counts.audio += 1;
        } else if IMAGE_EXTS_LOCAL.contains(&ext.as_str()) {
            counts.images += 1;
        }
    }
}

/// 注册全部只读工具，返回工具定义列表。
pub fn register_read_tools() -> Vec<crate::server::ToolDef> {
    use crate::server::ToolDef;
    vec![
        ToolDef {
            name: "search_knowledge",
            description: "全文检索本地知识库（倒排索引，中文按双字切分，多词 AND 语义）。支持 tag:/type:/task: 操作符与 \"精确短语\" 组合（同型 OR 跨型 AND，- 排除）。",
            input_schema: json!({
                "type": "object",
                "properties": {
                    "query": { "type": "string", "minLength": 1, "description": "检索关键词，支持中英文与操作符语法" },
                    "limit": { "type": "integer", "minimum": 1, "maximum": 200, "description": "最大返回条数，默认 50" }
                },
                "required": ["query"]
            }),
            handler: search_knowledge,
        },
        ToolDef {
            name: "get_note",
            description: "按 id 读取笔记全文（front-matter 元数据 + Markdown 正文 + 相对路径）；已同步笔记附带 siyuan 关联信息（来源路径等），未同步为 null；含自定义属性的笔记附带 customAttributes（本地元数据：不参与检索、不随思源同步推送）。",
            input_schema: json!({
                "type": "object",
                "properties": {
                    "id": { "type": "string", "minLength": 1, "description": "笔记 id（UUID）" }
                },
                "required": ["id"]
            }),
            handler: get_note,
        },
        ToolDef {
            name: "list_notes",
            description: "列出笔记摘要（按更新时间倒序），可按类型与标签过滤。",
            input_schema: json!({
                "type": "object",
                "properties": {
                    "type": { "type": "string", "enum": ["note", "link", "video", "music"], "description": "按类型过滤：note=图文笔记，link=收藏链接，video=视频条目，music=音乐条目" },
                    "tag": { "type": "string", "description": "按标签过滤（精确匹配）" },
                    "limit": { "type": "integer", "minimum": 1, "maximum": 500, "description": "最大返回条数，默认 100" }
                }
            }),
            handler: list_notes,
        },
        ToolDef {
            name: "list_tags",
            description: "列出全部标签及使用计数（按计数降序）。",
            input_schema: json!({ "type": "object", "properties": {} }),
            handler: list_tags,
        },
        ToolDef {
            name: "list_todos",
            description: "汇总全部活跃笔记（不含回收站）的 GFM 清单项（默认仅未完成项；includeCompleted=true 时含已完成项），可按类型与标签过滤。零写入。",
            input_schema: json!({
                "type": "object",
                "properties": {
                    "type": { "type": "string", "enum": ["note", "link", "video", "music"], "description": "按类型过滤" },
                    "tag": { "type": "string", "description": "按标签过滤（精确匹配）" },
                    "includeCompleted": { "type": "boolean", "description": "包含已完成项（缺省 false 仅未完成——C51 桌面待办视图口径）" }
                }
            }),
            handler: list_todos,
        },
        ToolDef {
            name: "list_trash",
            description: "列出回收站笔记摘要（.trash/ 软删除落点，按更新时间倒序），可按类型与标签过滤。",
            input_schema: json!({
                "type": "object",
                "properties": {
                    "type": { "type": "string", "enum": ["note", "link", "video", "music"], "description": "按类型过滤" },
                    "tag": { "type": "string", "description": "按标签过滤（精确匹配）" },
                    "limit": { "type": "integer", "minimum": 1, "maximum": 500, "description": "最大返回条数，默认 100" }
                }
            }),
            handler: list_trash,
        },
        ToolDef {
            name: "get_backlinks",
            description: "查询某篇笔记的反链清单（哪些笔记以 [[标题]] 或 Markdown 链接引用了它）。去重笔记清单 + 每目标引用次数。零写入。",
            input_schema: json!({
                "type": "object",
                "properties": {
                    "id": { "type": "string", "minLength": 1, "description": "笔记 id（UUID）" }
                },
                "required": ["id"]
            }),
            handler: get_backlinks,
        },
        ToolDef {
            name: "get_forwardlinks",
            description: "查询某篇笔记的出链清单（它以 [[标题]] 或 Markdown 链接引用了哪些笔记）。去重笔记清单 + 每目标引用次数；未解析与歧义链接不建链（与链接面板同口径）。零写入。",
            input_schema: json!({
                "type": "object",
                "properties": {
                    "id": { "type": "string", "minLength": 1, "description": "笔记 id（UUID）" }
                },
                "required": ["id"]
            }),
            handler: get_forwardlinks,
        },
        ToolDef {
            name: "random_note",
            description: "从全部活跃笔记（不含回收站）中均匀随机抽取一篇完整笔记用于回顾。零写入。",
            input_schema: json!({ "type": "object", "properties": {} }),
            handler: random_note,
        },
        ToolDef {
            name: "get_related",
            description: "查询某篇笔记的智能相关笔记（共链/共标签/词面重叠三维共现加权评分，附可解释理由与强度；builtAt = 索引构建时刻披露）。零写入。",
            input_schema: json!({
                "type": "object",
                "properties": {
                    "id": { "type": "string", "minLength": 1, "description": "笔记 id（UUID）" },
                    "limit": { "type": "integer", "minimum": 1, "maximum": 50, "description": "最大返回条数，默认 8（RELATED_TOP_N 单一来源）" }
                },
                "required": ["id"]
            }),
            handler: get_related,
        },
        ToolDef {
            name: "get_summaries",
            description: "批量读取笔记摘要（手动摘要优先；缺省时回落摘录式自动摘要——与桌面端同纯函数同源；空笔记返回降级条目不报错）。零写入。",
            input_schema: json!({
                "type": "object",
                "properties": {
                    "noteIds": { "type": "array", "items": { "type": "string" }, "maxItems": 100, "description": "指定笔记 id 列表（至多 100；缺省 = 全部活跃笔记）" },
                    "limit": { "type": "integer", "minimum": 1, "maximum": 100, "description": "最大返回条数，默认 20" }
                }
            }),
            handler: get_summaries,
        },
        ToolDef {
            name: "get_vault_stats",
            description: "库统计：活跃/回收站笔记数、标签唯一数、四类型分组计数、媒体目录文件分类计数；includeStorage=true 时附存储字节统计（需逐文件遍历，昂贵面显式启用）。零写入。",
            input_schema: json!({
                "type": "object",
                "properties": {
                    "includeStorage": { "type": "boolean", "description": "true 时附存储字节统计（需遍历媒体目录，默认关闭）" }
                }
            }),
            handler: get_vault_stats,
        },
        ToolDef {
            name: "list_due_cards",
            description: "今日复习队列（SRS 到期卡片——SM-2 简化调度；nextDue ≤ 今日按（到期日升序，笔记 id 升序）排序 + limit 截断；卡面摘录 = 正文 ```srs 围栏解析）。零写入。",
            input_schema: json!({
                "type": "object",
                "properties": {
                    "limit": { "type": "integer", "minimum": 1, "maximum": 200, "description": "最大返回条数，默认 200（SRS_DUE_MAX 单一来源）" }
                }
            }),
            handler: list_due_cards,
        },
    ]
}

fn search_knowledge(ctx: &ToolContext, args: &Value) -> Result<ToolResult> {
    let query = get_str_req(args, "query")?;
    let limit = get_u64(args, "limit").unwrap_or(SEARCH_DEFAULT_LIMIT) as usize;
    // C66 操作符感知（桌面三路径同源编排：matchesSyntax 单一来源双端零漂移）
    let ast = parse_search_syntax(&query);
    let hits: Vec<SearchHit> = if ast.empty_tag || ast.empty_type || ast.empty_exclude || ast.empty_task {
        Vec::new() // 空候选集诚实——不发索引请求（桌面空短路同源）
    } else if !ast.text_tokens.is_empty() {
        // token 路径：索引候选 + 内存后置过滤（桌面同源）
        let raw = ctx.search.search(&ast.text_tokens.join(" "), limit)?;
        filter_hits_by_syntax(&raw, &ctx.notes.list_all()?, &ast)
    } else {
        // 纯操作符路径：全活跃笔记过滤 + limit 截断（参数语义忠实「最大返回条数」）
        let mut hits = build_operator_hits(&ctx.notes.list_all()?, &ast);
        hits.truncate(limit);
        hits
    };
    // 溯源：为每条命中补相对路径（读取失败省略路径而非整体失败）
    let enriched: Vec<Value> = hits
        .iter()
        .map(|hit| {
            let mut obj = Map::new();
            obj.insert("id".into(), json!(hit.id));
            obj.insert("score".into(), json!(hit.score));
            obj.insert("snippet".into(), json!(hit.snippet));
            insert_if_some(&mut obj, "relativePath", ctx.notes.find_path_by_id(&hit.id).ok().map(Value::String));
            Value::Object(obj)
        })
        .collect();
    Ok(text_result(&json!({ "query": query, "total": enriched.len(), "hits": enriched })))
}

fn get_note(ctx: &ToolContext, args: &Value) -> Result<ToolResult> {
    let id = get_str_req(args, "id")?;
    let note = ctx.notes.read(&id)?;
    let mut obj = Map::new();
    obj.insert("id".into(), json!(note.meta.id));
    obj.insert("type".into(), json!(note.meta.note_type));
    obj.insert("title".into(), json!(note.meta.title));
    obj.insert("tags".into(), json!(note.meta.tags));
    insert_if_some(&mut obj, "url", note.meta.url.clone().map(Value::String));
    insert_if_some(&mut obj, "summary", note.meta.summary.clone().map(Value::String));
    insert_if_some(&mut obj, "favicon", note.meta.favicon.clone().map(Value::String));
    insert_if_some(&mut obj, "customAttributes", custom_attr_value(&note));
    obj.insert("createdAt".into(), json!(note.meta.created_at));
    obj.insert("updatedAt".into(), json!(note.meta.updated_at));
    obj.insert("relativePath".into(), json!(note.relative_path));
    obj.insert("body".into(), json!(note.body));
    // 思源关联信息（P1-11）：只读同步记录；同步读取器未装配（阶段 4 批 6）恒 null——未同步口径
    obj.insert("siyuan".into(), Value::Null);
    Ok(text_result(&Value::Object(obj)))
}

/// type/tag 过滤（tag 空串按 TS falsy 口径不过滤）。
fn filter_notes(notes: &mut Vec<Note>, note_type: Option<NoteType>, tag: Option<&str>) {
    if let Some(t) = note_type {
        notes.retain(|n| n.meta.note_type == t);
    }
    if let Some(tag) = tag.filter(|t| !t.is_empty()) {
        notes.retain(|n| n.meta.tags.iter().any(|x| x == tag));
    }
}

fn list_tool_args(args: &Value) -> (Option<NoteType>, Option<String>, u64) {
    let note_type = get_str(args, "type").and_then(|t| NoteType::parse(&t));
    let tag = get_str(args, "tag");
    let limit = get_u64(args, "limit").unwrap_or(100);
    (note_type, tag, limit)
}

fn summaries_of(notes: &[Note], limit: u64) -> Value {
    let out: Vec<Value> = notes
        .iter()
        .take(limit as usize)
        .map(|n| serde_json::to_value(NoteSummary::from_note(n)).unwrap_or(Value::Null))
        .collect();
    json!({ "total": notes.len(), "notes": out })
}

fn list_notes(ctx: &ToolContext, args: &Value) -> Result<ToolResult> {
    let (note_type, tag, limit) = list_tool_args(args);
    let mut notes = ctx.notes.list_all()?;
    filter_notes(&mut notes, note_type, tag.as_deref());
    Ok(text_result(&summaries_of(&notes, limit)))
}

fn list_trash(ctx: &ToolContext, args: &Value) -> Result<ToolResult> {
    let (note_type, tag, limit) = list_tool_args(args);
    let mut notes = ctx.notes.list_trash()?;
    filter_notes(&mut notes, note_type, tag.as_deref());
    Ok(text_result(&summaries_of(&notes, limit)))
}

fn list_tags(ctx: &ToolContext, _args: &Value) -> Result<ToolResult> {
    let counter = ctx.tags.count_by_tag()?;
    // 计数降序；平手标签升序（TS localeCompare('zh') → 简单 cmp——偏差登记）
    let mut items: Vec<(String, u32)> = counter.into_iter().collect();
    items.sort_by(|a, b| b.1.cmp(&a.1).then_with(|| a.0.cmp(&b.0)));
    let total = items.len();
    let tags: Vec<Value> = items.into_iter().map(|(tag, count)| json!({ "tag": tag, "count": count })).collect();
    Ok(text_result(&json!({ "total": total, "tags": tags })))
}

fn list_todos(ctx: &ToolContext, args: &Value) -> Result<ToolResult> {
    let note_type = get_str(args, "type").and_then(|t| NoteType::parse(&t));
    let tag = get_str(args, "tag");
    let include_completed = get_bool(args, "includeCompleted");
    let mut notes = ctx.notes.list_all()?;
    filter_notes(&mut notes, note_type, tag.as_deref());
    // 默认仅未完成项（!checked——C51 桌面待办视图口径联动）；回收站天然不含（list_all 活跃区）
    let mut todos: Vec<Value> = Vec::new();
    for note in &notes {
        for item in extract_todos(&note.meta.id, &note.body) {
            if item.checked && !include_completed {
                continue;
            }
            todos.push(json!({
                "noteId": note.meta.id,
                "noteTitle": note.meta.title,
                "text": item.text,
                "checked": item.checked,
                "indentLevel": item.indent_level,
                "orderIndex": item.order_index
            }));
        }
    }
    let total = todos.len();
    Ok(text_result(&json!({ "total": total, "todos": todos })))
}

fn get_backlinks(ctx: &ToolContext, args: &Value) -> Result<ToolResult> {
    let id = get_str_req(args, "id")?;
    let notes = ctx.notes.list_all()?; // 活跃区直读（回收站笔记不可为目标）
    if !notes.iter().any(|n| n.meta.id == id) {
        return Err(CoreError::NotFound(format!("笔记不存在: {id}")));
    }
    let refs = build_link_graph(&notes).in_by_target.get(&id).cloned().unwrap_or_default();
    // 按来源笔记去重聚合（首现序保序：Vec 序 + HashMap 索引——HashMap 直出丢序缺陷规避）
    let mut order: Vec<String> = Vec::new();
    let mut counter: HashMap<String, (String, usize)> = HashMap::new();
    for r in &refs {
        match counter.get_mut(&r.source_id) {
            Some(entry) => entry.1 += 1,
            None => {
                order.push(r.source_id.clone());
                counter.insert(r.source_id.clone(), (r.source_title.clone(), 1));
            }
        }
    }
    let backlinks: Vec<Value> = order
        .iter()
        .map(|sid| {
            let (title, count) = &counter[sid];
            json!({ "noteId": sid, "noteTitle": title, "refCount": count })
        })
        .collect();
    let total = backlinks.len();
    Ok(text_result(&json!({ "id": id, "total": total, "backlinks": backlinks })))
}

fn get_forwardlinks(ctx: &ToolContext, args: &Value) -> Result<ToolResult> {
    let id = get_str_req(args, "id")?;
    let notes = ctx.notes.list_all()?;
    if !notes.iter().any(|n| n.meta.id == id) {
        return Err(CoreError::NotFound(format!("笔记不存在: {id}")));
    }
    let links = build_link_graph(&notes).out_by_source.get(&id).cloned().unwrap_or_default();
    let title_by_id: HashMap<&str, &str> = notes.iter().map(|n| (n.meta.id.as_str(), n.meta.title.as_str())).collect();
    // 按目标聚合（首现序保序——get_backlinks counter 同款手法镜像；anchorText 别名多样性丢失如实记录）
    let mut order: Vec<String> = Vec::new();
    let mut counter: HashMap<String, usize> = HashMap::new();
    for link in &links {
        match counter.get_mut(&link.target_id) {
            Some(count) => *count += 1,
            None => {
                order.push(link.target_id.clone());
                counter.insert(link.target_id.clone(), 1);
            }
        }
    }
    let forward_links: Vec<Value> = order
        .iter()
        .map(|tid| {
            let count = counter[tid];
            let title = title_by_id.get(tid.as_str()).copied().unwrap_or("");
            json!({ "targetId": tid, "targetTitle": title, "refCount": count })
        })
        .collect();
    let total = forward_links.len();
    Ok(text_result(&json!({ "id": id, "total": total, "links": forward_links })))
}

fn random_note(ctx: &ToolContext, _args: &Value) -> Result<ToolResult> {
    use rand::Rng;
    let notes = ctx.notes.list_all()?;
    if notes.is_empty() {
        // 空池 → isError 中文（C36 桌面状态栏文案同源）
        return Ok(error_result("暂无可回顾的笔记"));
    }
    let idx = rand::thread_rng().gen_range(0..notes.len());
    let note = &notes[idx];
    Ok(text_result(&json!({ "meta": note.meta, "body": note.body })))
}

fn get_related(ctx: &ToolContext, args: &Value) -> Result<ToolResult> {
    let id = get_str_req(args, "id")?;
    let limit = get_u64(args, "limit").unwrap_or(RELATED_TOP_N) as usize;
    let notes = ctx.notes.list_all()?;
    if !notes.iter().any(|n| n.meta.id == id) {
        return Err(CoreError::NotFound(format!("笔记不存在: {id}")));
    }
    let index = build_related_index(&notes, &tokenize);
    // 全候选排序（零截断）→ limit slice：total = 候选数（截断前口径）
    let all = score_related(&index, &id, None);
    let total = all.len();
    let items: Vec<Value> = all
        .into_iter()
        .take(limit)
        .map(|item| serde_json::to_value(&item).unwrap_or(Value::Null))
        .collect();
    Ok(text_result(&json!({ "id": id, "total": total, "items": items, "builtAt": index.built_at })))
}

fn get_summaries(ctx: &ToolContext, args: &Value) -> Result<ToolResult> {
    let note_ids = get_str_array(args, "noteIds");
    let limit = get_u64(args, "limit").unwrap_or(20) as usize;
    let notes = ctx.notes.list_all()?; // 活跃区（updatedAt 倒序——list_notes 同口径）
    let selected: Vec<Note> = match note_ids {
        Some(ids) => {
            // 给定向；缺失 id 跳过不报错（「部分失效不拖垮整批」纪律同款）
            let by_id: HashMap<String, Note> = notes.into_iter().map(|n| (n.meta.id.clone(), n)).collect();
            ids.iter().filter_map(|id| by_id.get(id).cloned()).collect()
        }
        None => notes,
    };
    let summaries: Vec<Value> = selected
        .into_iter()
        .take(limit)
        .map(|n| {
            // 手动优先：meta.summary 非空 → manual 文本（原样不 trim——TS text: manual 同款）；
            // 否则 extract_summary 同源计算（text 空 = degraded——「不得报错」降级口径）
            if let Some(manual) = &n.meta.summary {
                if !manual.trim().is_empty() {
                    return json!({ "id": n.meta.id, "title": n.meta.title, "text": manual, "degraded": false });
                }
            }
            let out = extract_summary(&n.meta.title, &n.body, &tokenize);
            json!({ "id": n.meta.id, "title": n.meta.title, "text": out.text, "degraded": out.degraded })
        })
        .collect();
    let total = summaries.len();
    Ok(text_result(&json!({ "total": total, "summaries": summaries })))
}

fn get_vault_stats(ctx: &ToolContext, args: &Value) -> Result<ToolResult> {
    let include_storage = get_bool(args, "includeStorage");
    let notes = ctx.notes.list_all()?;
    let trash = ctx.notes.list_trash()?;
    // byType 四类型键全携含零值（VALID_NOTE_TYPES 同源——形状锁面）
    let mut by_type = [0u32; 4];
    for n in &notes {
        let idx = NoteType::ALL.iter().position(|t| *t == n.meta.note_type).unwrap_or(0);
        by_type[idx] += 1;
    }
    let tag_counter = ctx.tags.count_by_tag()?;
    let media = scan_media_files(&ctx.vault.media_dir());
    let mut obj = Map::new();
    obj.insert("noteCount".into(), json!(notes.len()));
    obj.insert("trashCount".into(), json!(trash.len()));
    obj.insert("tagCount".into(), json!(tag_counter.len()));
    obj.insert(
        "byType".into(),
        json!({
            NoteType::Note.as_str(): by_type[0],
            NoteType::Link.as_str(): by_type[1],
            NoteType::Video.as_str(): by_type[2],
            NoteType::Music.as_str(): by_type[3]
        }),
    );
    obj.insert(
        "media".into(),
        json!({ "images": media.images, "videos": media.videos, "audio": media.audio, "total": media.total }),
    );
    // includeStorage 显式启用面（stat 遍历昂贵面——缺省关闭诚实披露）
    if include_storage {
        let report = ctx.storage.inspect()?;
        obj.insert(
            "storage".into(),
            json!({
                "notesBytes": report.dir_sizes.notes,
                "mediaBytes": report.dir_sizes.media,
                "trashBytes": report.dir_sizes.trash,
                "totalBytes": report.total_bytes
            }),
        );
    }
    obj.insert("generatedAt".into(), json!(now_iso_ms()));
    Ok(text_result(&Value::Object(obj)))
}

fn list_due_cards(ctx: &ToolContext, args: &Value) -> Result<ToolResult> {
    let limit = get_u64(args, "limit").unwrap_or(SRS_DUE_MAX as u64) as usize;
    let today = today_iso();
    let notes = ctx.notes.list_all()?; // 队列面 = 仅活跃笔记（回收站零入队）
    let by_id: HashMap<String, Note> = notes.iter().cloned().map(|n| (n.meta.id.clone(), n)).collect();
    // 注册装配：due 拉取前全库调和注册（best-effort——失败下次注册幂等重试补偿；grade 写仍应用独占）
    {
        let mut srs = ctx.srs.lock().unwrap();
        for n in &notes {
            let _ = srs.register_cards_from_mark(&n.meta.id, &n.body, &today);
        }
    }
    let active = ctx
        .srs
        .lock()
        .unwrap()
        .get_cards()
        .into_iter()
        .filter(|c| by_id.contains_key(&c.note_id))
        .collect::<Vec<_>>();
    // total = 全量到期数截断前口径；due = limit 截断队列（桌面 srs_due 同编排同源）
    let due_all = filter_due_cards(&active, &today, usize::MAX);
    let total = due_all.len();
    let due: Vec<Value> = due_all
        .into_iter()
        .take(limit)
        .filter_map(|c| {
            let note = by_id.get(&c.note_id)?;
            let mark = parse_srs_cards(&note.body).into_iter().find(|m| m.ordinal as u32 == c.ordinal);
            let mut v = serde_json::to_value(&c).ok()?;
            if let Some(o) = v.as_object_mut() {
                o.insert("noteTitle".into(), json!(note.meta.title));
                o.insert(
                    "questionExcerpt".into(),
                    match mark {
                        Some(m) => json!(m.question.chars().take(120).collect::<String>()),
                        None => Value::Null,
                    },
                );
            }
            Some(v)
        })
        .collect();
    Ok(text_result(&json!({ "due": due, "total": total, "generatedAt": now_iso_ms() })))
}