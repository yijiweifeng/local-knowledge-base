//! MCP 18 工具定义与处理器（13 读 + 5 写），与 Electron 版 src/mcp/tools-{read,write}.ts 对齐。
//! 所有工具返回 { content: [{type:'text', text: JSON}] }；core 业务异常转 isError 结果。

use std::collections::HashMap;

use serde_json::{json, Value};

use kb_core::error::{CoreError, Result};
use kb_core::todo_extract::extract_todos;
use kb_core::types::NoteType;
use kb_core::wiki_links::build_link_graph;

use crate::server::{text_result, ToolDef, ToolResult};

// ---- 参数提取辅助 ----

fn get_str<'a>(args: &'a Value, key: &str) -> Option<&'a str> {
    args.get(key).and_then(|v| v.as_str())
}

fn get_str_req<'a>(args: &'a Value, key: &str) -> Result<&'a str> {
    get_str(args, key).filter(|s| !s.is_empty()).ok_or_else(|| {
        CoreError::Validation(format!("{key} 不能为空"))
    })
}

fn get_u64(args: &Value, key: &str, default: u64) -> u64 {
    args.get(key).and_then(|v| v.as_u64()).unwrap_or(default)
}

fn get_str_array(args: &Value, key: &str) -> Vec<String> {
    args.get(key)
        .and_then(|v| v.as_array())
        .map(|arr| arr.iter().filter_map(|v| v.as_str().map(|s| s.to_string())).collect())
        .unwrap_or_default()
}

fn get_bool(args: &Value, key: &str) -> bool {
    args.get(key).and_then(|v| v.as_bool()).unwrap_or(false)
}

// ---- 只读工具 ----

pub fn register_read_tools() -> Vec<ToolDef> {
    vec![
        ToolDef {
            name: "search_knowledge",
            description: "全文检索本地知识库（倒排索引，中文按双字切分，多词 AND 语义）。",
            input_schema: json!({
                "type": "object",
                "properties": {
                    "query": { "type": "string", "minLength": 1, "description": "检索关键词，支持中英文" },
                    "limit": { "type": "integer", "minimum": 1, "maximum": 200, "description": "最大返回条数，默认 50" }
                },
                "required": ["query"]
            }),
            handler: |ctx, args| {
                let query = get_str_req(args, "query")?;
                let limit = get_u64(args, "limit", 50) as usize;
                let hits = ctx.search.search(query, limit)?;
                let mut hit_items = Vec::new();
                for hit in &hits {
                    let rel = ctx.notes.find_path_by_id(&hit.id).ok();
                    hit_items.push(json!({
                        "id": hit.id, "score": hit.score, "snippet": hit.snippet, "relativePath": rel
                    }));
                }
                Ok(text_result(&json!({ "query": query, "total": hit_items.len(), "hits": hit_items })))
            },
        },
        ToolDef {
            name: "get_note",
            description: "按 id 读取笔记全文（front-matter 元数据 + Markdown 正文 + 相对路径）。",
            input_schema: json!({
                "type": "object",
                "properties": { "id": { "type": "string", "description": "笔记 id（UUID）" } },
                "required": ["id"]
            }),
            handler: |ctx, args| {
                let id = get_str_req(args, "id")?;
                let note = ctx.notes.read(id)?;
                ctx.search.reindex_doc(id).ok();
                let custom = note.meta.custom.as_ref().filter(|m| !m.is_empty());
                Ok(text_result(&json!({
                    "id": note.meta.id, "type": note.meta.note_type, "title": note.meta.title,
                    "tags": note.meta.tags, "url": note.meta.url, "summary": note.meta.summary,
                    "favicon": note.meta.favicon, "customAttributes": custom,
                    "createdAt": note.meta.created_at, "updatedAt": note.meta.updated_at,
                    "relativePath": note.relative_path, "body": note.body, "siyuan": null
                })))
            },
        },
        ToolDef {
            name: "list_notes",
            description: "列出笔记摘要（按更新时间倒序），可按类型与标签过滤。",
            input_schema: json!({
                "type": "object",
                "properties": {
                    "type": { "type": "string", "enum": ["note","link","video","music"] },
                    "tag": { "type": "string" },
                    "limit": { "type": "integer", "minimum": 1, "maximum": 500 }
                }
            }),
            handler: |ctx, args| {
                let type_filter = get_str(args, "type").and_then(NoteType::parse);
                let tag_filter = get_str(args, "tag");
                let limit = get_u64(args, "limit", 100) as usize;
                let mut notes = ctx.notes.list_all()?;
                if let Some(t) = type_filter {
                    notes.retain(|n| n.meta.note_type == t);
                }
                if let Some(tag) = tag_filter {
                    notes.retain(|n| n.meta.tags.iter().any(|t| t == tag));
                }
                let total = notes.len();
                let items: Vec<Value> = notes.iter().take(limit).map(|n| serde_json::to_value(kb_core::types::NoteSummary::from_note(n)).unwrap()).collect();
                Ok(text_result(&json!({ "total": total, "notes": items })))
            },
        },
        ToolDef {
            name: "list_tags",
            description: "列出全部标签及使用计数（按计数降序）。",
            input_schema: json!({ "type": "object", "properties": {} }),
            handler: |ctx, _args| {
                let counter = ctx.tags.count_by_tag()?;
                let mut items: Vec<Value> = counter.iter().map(|(tag, count)| json!({ "tag": tag, "count": count })).collect();
                items.sort_by(|a, b| {
                    let ca = a["count"].as_u64().unwrap_or(0);
                    let cb = b["count"].as_u64().unwrap_or(0);
                    cb.cmp(&ca).then_with(|| a["tag"].as_str().unwrap().cmp(b["tag"].as_str().unwrap()))
                });
                let total = items.len();
                Ok(text_result(&json!({ "total": total, "tags": items })))
            },
        },
        ToolDef {
            name: "list_todos",
            description: "汇总全部活跃笔记的 GFM 清单项（默认仅未完成项），可按类型与标签过滤。零写入。",
            input_schema: json!({
                "type": "object",
                "properties": {
                    "type": { "type": "string", "enum": ["note","link","video","music"] },
                    "tag": { "type": "string" },
                    "includeCompleted": { "type": "boolean" }
                }
            }),
            handler: |ctx, args| {
                let type_filter = get_str(args, "type").and_then(NoteType::parse);
                let tag_filter = get_str(args, "tag");
                let include_completed = get_bool(args, "includeCompleted");
                let mut notes = ctx.notes.list_all()?;
                if let Some(t) = type_filter {
                    notes.retain(|n| n.meta.note_type == t);
                }
                if let Some(tag) = tag_filter {
                    notes.retain(|n| n.meta.tags.iter().any(|t| t == tag));
                }
                let mut todos = Vec::new();
                for note in &notes {
                    for item in extract_todos(&note.meta.id, &note.body) {
                        if item.checked && !include_completed {
                            continue;
                        }
                        todos.push(json!({
                            "noteId": item.note_id, "noteTitle": note.meta.title, "text": item.text,
                            "checked": item.checked, "indentLevel": item.indent_level, "orderIndex": item.order_index
                        }));
                    }
                }
                let total = todos.len();
                Ok(text_result(&json!({ "total": total, "todos": todos })))
            },
        },
        ToolDef {
            name: "list_trash",
            description: "列出回收站笔记摘要（.trash/ 软删除落点，按更新时间倒序）。",
            input_schema: json!({
                "type": "object",
                "properties": {
                    "type": { "type": "string", "enum": ["note","link","video","music"] },
                    "tag": { "type": "string" },
                    "limit": { "type": "integer", "minimum": 1, "maximum": 500 }
                }
            }),
            handler: |ctx, args| {
                let type_filter = get_str(args, "type").and_then(NoteType::parse);
                let tag_filter = get_str(args, "tag");
                let limit = get_u64(args, "limit", 100) as usize;
                let mut notes = ctx.notes.list_trash()?;
                if let Some(t) = type_filter {
                    notes.retain(|n| n.meta.note_type == t);
                }
                if let Some(tag) = tag_filter {
                    notes.retain(|n| n.meta.tags.iter().any(|t| t == tag));
                }
                let total = notes.len();
                let items: Vec<Value> = notes.iter().take(limit).map(|n| serde_json::to_value(kb_core::types::NoteSummary::from_note(n)).unwrap()).collect();
                Ok(text_result(&json!({ "total": total, "notes": items })))
            },
        },
        ToolDef {
            name: "get_backlinks",
            description: "查询某篇笔记的反链清单（哪些笔记以 [[标题]] 或 Markdown 链接引用了它）。零写入。",
            input_schema: json!({
                "type": "object",
                "properties": { "id": { "type": "string" } },
                "required": ["id"]
            }),
            handler: |ctx, args| {
                let id = get_str_req(args, "id")?;
                let notes = ctx.notes.list_all()?;
                if !notes.iter().any(|n| n.meta.id == id) {
                    return Err(CoreError::NotFound(format!("笔记不存在: {id}")));
                }
                let graph = build_link_graph(&notes);
                let refs = graph.in_by_target.get(id).cloned().unwrap_or_default();
                let mut counter: HashMap<String, (String, u32)> = HashMap::new();
                for r in &refs {
                    let entry = counter.entry(r.source_id.clone()).or_insert((r.source_title.clone(), 0));
                    entry.1 += 1;
                }
                let backlinks: Vec<Value> = counter.iter().map(|(note_id, (title, count))| json!({
                    "noteId": note_id, "noteTitle": title, "refCount": count
                })).collect();
                let total = backlinks.len();
                Ok(text_result(&json!({ "id": id, "total": total, "backlinks": backlinks })))
            },
        },
        ToolDef {
            name: "get_forwardlinks",
            description: "查询某篇笔记的出链清单（它以 [[标题]] 或 Markdown 链接引用了哪些笔记）。零写入。",
            input_schema: json!({
                "type": "object",
                "properties": { "id": { "type": "string" } },
                "required": ["id"]
            }),
            handler: |ctx, args| {
                let id = get_str_req(args, "id")?;
                let notes = ctx.notes.list_all()?;
                if !notes.iter().any(|n| n.meta.id == id) {
                    return Err(CoreError::NotFound(format!("笔记不存在: {id}")));
                }
                let graph = build_link_graph(&notes);
                let links = graph.out_by_source.get(id).cloned().unwrap_or_default();
                let title_by_id: HashMap<String, String> = notes.iter().map(|n| (n.meta.id.clone(), n.meta.title.clone())).collect();
                let mut counter: HashMap<String, (String, u32)> = HashMap::new();
                for l in &links {
                    let title = title_by_id.get(&l.target_id).cloned().unwrap_or_default();
                    let entry = counter.entry(l.target_id.clone()).or_insert((title, 0));
                    entry.1 += 1;
                }
                let forwardlinks: Vec<Value> = counter.iter().map(|(target_id, (title, count))| json!({
                    "targetId": target_id, "targetTitle": title, "refCount": count
                })).collect();
                let total = forwardlinks.len();
                Ok(text_result(&json!({ "id": id, "total": total, "links": forwardlinks })))
            },
        },
        ToolDef {
            name: "random_note",
            description: "从全部活跃笔记中均匀随机抽取一篇完整笔记用于回顾。零写入。",
            input_schema: json!({ "type": "object", "properties": {} }),
            handler: |ctx, _args| {
                let notes = ctx.notes.list_all()?;
                if notes.is_empty() {
                    return Ok(ToolResult {
                        content: vec![crate::server::ContentBlock {
                            kind: "text".into(),
                            text: "暂无可回顾的笔记".into(),
                        }],
                        is_error: true,
                    });
                }
                use rand::Rng;
                let idx = rand::thread_rng().gen_range(0..notes.len());
                let note = &notes[idx];
                Ok(text_result(&json!({ "meta": note.meta, "body": note.body })))
            },
        },
        ToolDef {
            name: "get_related",
            description: "查询某篇笔记的智能相关笔记（共标签/词面重叠加权评分）。零写入。",
            input_schema: json!({
                "type": "object",
                "properties": {
                    "id": { "type": "string" },
                    "limit": { "type": "integer", "minimum": 1, "maximum": 50 }
                },
                "required": ["id"]
            }),
            handler: |ctx, args| {
                let id = get_str_req(args, "id")?;
                let limit = get_u64(args, "limit", 8) as usize;
                let notes = ctx.notes.list_all()?;
                let target = notes.iter().find(|n| n.meta.id == id)
                    .ok_or_else(|| CoreError::NotFound(format!("笔记不存在: {id}")))?;
                let target_tags: std::collections::HashSet<String> = target.meta.tags.iter().cloned().collect();
                let target_tokens: std::collections::HashSet<String> =
                    kb_core::tokenizer::tokenize(&format!("{}\n{}", target.meta.title, target.body)).into_iter().collect();
                let mut scored: Vec<(String, u32)> = Vec::new();
                for note in &notes {
                    if note.meta.id == id {
                        continue;
                    }
                    let mut score = 0u32;
                    score += note.meta.tags.iter().filter(|t| target_tags.contains(*t)).count() as u32 * 2;
                    let note_tokens: std::collections::HashSet<String> =
                        kb_core::tokenizer::tokenize(&format!("{}\n{}", note.meta.title, note.body)).into_iter().collect();
                    score += target_tokens.intersection(&note_tokens).count() as u32;
                    if score > 0 {
                        scored.push((note.meta.id.clone(), score));
                    }
                }
                scored.sort_by(|a, b| b.1.cmp(&a.1).then_with(|| a.0.cmp(&b.0)));
                let title_by_id: HashMap<String, String> = notes.iter().map(|n| (n.meta.id.clone(), n.meta.title.clone())).collect();
                let items: Vec<Value> = scored.iter().take(limit).map(|(nid, score)| json!({
                    "id": nid, "title": title_by_id.get(nid).cloned().unwrap_or_default(), "score": score
                })).collect();
                let total = scored.len();
                Ok(text_result(&json!({ "id": id, "total": total, "items": items })))
            },
        },
        ToolDef {
            name: "get_summaries",
            description: "批量读取笔记摘要（手动摘要优先；缺省时回落摘录式自动摘要）。零写入。",
            input_schema: json!({
                "type": "object",
                "properties": {
                    "noteIds": { "type": "array", "items": { "type": "string" }, "maxItems": 100 },
                    "limit": { "type": "integer", "minimum": 1, "maximum": 100 }
                }
            }),
            handler: |ctx, args| {
                let limit = get_u64(args, "limit", 20) as usize;
                let note_ids = args.get("noteIds").and_then(|v| v.as_array()).map(|arr| {
                    arr.iter().filter_map(|v| v.as_str().map(|s| s.to_string())).collect::<Vec<String>>()
                });
                let notes = ctx.notes.list_all()?;
                let selected: Vec<&kb_core::types::Note> = match note_ids {
                    Some(ids) => ids.iter().filter_map(|id| notes.iter().find(|n| n.meta.id == *id)).collect(),
                    None => notes.iter().collect(),
                };
                let summaries: Vec<Value> = selected.iter().take(limit).map(|n| {
                    let manual = n.meta.summary.as_ref().filter(|s| !s.trim().is_empty());
                    if let Some(m) = manual {
                        json!({ "id": n.meta.id, "title": n.meta.title, "text": m, "degraded": false })
                    } else {
                        let text = extractive_summary(&n.body);
                        json!({ "id": n.meta.id, "title": n.meta.title, "text": text, "degraded": text.is_empty() })
                    }
                }).collect();
                let total = summaries.len();
                Ok(text_result(&json!({ "total": total, "summaries": summaries })))
            },
        },
        ToolDef {
            name: "get_vault_stats",
            description: "库统计：活跃/回收站笔记数、标签唯一数、四类型分组计数、媒体目录文件分类计数。零写入。",
            input_schema: json!({
                "type": "object",
                "properties": { "includeStorage": { "type": "boolean" } }
            }),
            handler: |ctx, args| {
                let _include_storage = get_bool(args, "includeStorage");
                let notes = ctx.notes.list_all()?;
                let trash = ctx.notes.list_trash()?;
                let mut by_type = [0u32; 4];
                for n in &notes {
                    let idx = match n.meta.note_type {
                        NoteType::Note => 0,
                        NoteType::Link => 1,
                        NoteType::Video => 2,
                        NoteType::Music => 3,
                    };
                    by_type[idx] += 1;
                }
                let tag_counter = ctx.tags.count_by_tag()?;
                let media = scan_media_files(&ctx.notes.vault().media_dir());
                Ok(text_result(&json!({
                    "noteCount": notes.len(), "trashCount": trash.len(), "tagCount": tag_counter.len(),
                    "byType": { "note": by_type[0], "link": by_type[1], "video": by_type[2], "music": by_type[3] },
                    "media": media,
                    "generatedAt": chrono::Utc::now().to_rfc3339_opts(chrono::SecondsFormat::Millis, true)
                })))
            },
        },
        ToolDef {
            name: "list_due_cards",
            description: "今日复习队列（SRS 到期卡片）。零写入。",
            input_schema: json!({
                "type": "object",
                "properties": { "limit": { "type": "integer", "minimum": 1, "maximum": 200 } }
            }),
            handler: |_ctx, _args| {
                // SRS 服务在 Rust 重构版尚未移植——缺席容错披露（与 TS 版 ctx.srs 缺席同口径）
                Ok(ToolResult {
                    content: vec![crate::server::ContentBlock {
                        kind: "text".into(),
                        text: "SRS 服务不可用".into(),
                    }],
                    is_error: true,
                })
            },
        },
    ]
}

// ---- 写入工具 ----

pub fn register_write_tools() -> Vec<ToolDef> {
    vec![
        ToolDef {
            name: "save_note",
            description: "新建笔记（Markdown 图文 / 收藏链接 / 视频条目 / 音乐条目）。title 必填，返回新笔记 id 与相对路径。",
            input_schema: json!({
                "type": "object",
                "properties": {
                    "title": { "type": "string", "minLength": 1, "description": "标题" },
                    "content": { "type": "string", "description": "Markdown 正文" },
                    "tags": { "type": "array", "items": { "type": "string" } },
                    "type": { "type": "string", "enum": ["note","link","video","music"] },
                    "url": { "type": "string" },
                    "summary": { "type": "string" },
                    "favicon": { "type": "string" }
                },
                "required": ["title"]
            }),
            handler: |ctx, args| {
                if !ctx.write_tools_enabled {
                    return Ok(write_denied());
                }
                let title = get_str_req(args, "title")?;
                let content = get_str(args, "content").unwrap_or("");
                let tags = get_str_array(args, "tags");
                let note_type = get_str(args, "type").and_then(NoteType::parse);
                let now = chrono::Utc::now().to_rfc3339_opts(chrono::SecondsFormat::Millis, true);
                let meta = kb_core::frontmatter::FrontmatterCodec::build_meta(
                    None, note_type, title, &tags, None,
                    get_str(args, "url"), get_str(args, "summary"), get_str(args, "favicon"),
                    &None,
                )?;
                let note = kb_core::types::Note {
                    meta,
                    body: content.to_string(),
                    relative_path: String::new(),
                    absolute_path: None,
                    encrypted: None,
                };
                let _ = now;
                let created = ctx.notes.create(&note, &Default::default())?;
                ctx.search.reindex_doc(&created.meta.id).ok();
                Ok(text_result(&json!({
                    "id": created.meta.id, "title": created.meta.title,
                    "relativePath": created.relative_path, "createdAt": created.meta.created_at
                })))
            },
        },
        ToolDef {
            name: "update_note",
            description: "更新已有笔记的标题/正文/标签/摘要（至少提供一个字段）。id/type/createdAt 不可变；更新前先读取文件 mtime 作为乐观锁基准。",
            input_schema: json!({
                "type": "object",
                "properties": {
                    "id": { "type": "string" },
                    "title": { "type": "string", "minLength": 1 },
                    "content": { "type": "string" },
                    "tags": { "type": "array", "items": { "type": "string" } },
                    "summary": { "type": "string" }
                },
                "required": ["id"]
            }),
            handler: |ctx, args| {
                if !ctx.write_tools_enabled {
                    return Ok(write_denied());
                }
                let id = get_str_req(args, "id")?;
                let title = get_str(args, "title");
                let content = get_str(args, "content");
                let tags = args.get("tags").and_then(|v| v.as_array()).map(|_| get_str_array(args, "tags"));
                let summary = get_str(args, "summary");
                if title.is_none() && content.is_none() && tags.is_none() && summary.is_none() {
                    return Err(CoreError::Validation("update_note 至少需要提供一个可更新字段".into()));
                }
                let existing = ctx.notes.read_with_mtime(id)?;
                let mut patch_meta = existing.note.meta.clone();
                if let Some(t) = title {
                    patch_meta.title = t.to_string();
                }
                if let Some(tg) = tags {
                    patch_meta.tags = tg;
                }
                if let Some(s) = summary {
                    patch_meta.summary = Some(s.to_string());
                }
                let patch = kb_core::types::Note {
                    meta: patch_meta,
                    body: content.unwrap_or(&existing.note.body).to_string(),
                    relative_path: String::new(),
                    absolute_path: None,
                    encrypted: None,
                };
                let updated = ctx.notes.update(id, &patch, existing.mtime)?;
                ctx.search.reindex_doc(id).ok();
                Ok(text_result(&json!({
                    "id": updated.meta.id, "title": updated.meta.title,
                    "relativePath": updated.relative_path, "updatedAt": updated.meta.updated_at
                })))
            },
        },
        ToolDef {
            name: "delete_note",
            description: "按 id 删除笔记（软删除：移入 .trash/ 回收站，可经 restore_note 还原）。",
            input_schema: json!({
                "type": "object",
                "properties": { "id": { "type": "string" } },
                "required": ["id"]
            }),
            handler: |ctx, args| {
                if !ctx.write_tools_enabled {
                    return Ok(write_denied());
                }
                let id = get_str_req(args, "id")?;
                let note = ctx.notes.read(id)?;
                ctx.notes.delete(id)?;
                ctx.search.reindex_doc(id).ok();
                Ok(text_result(&json!({
                    "deleted": id, "title": note.meta.title, "relativePath": note.relative_path
                })))
            },
        },
        ToolDef {
            name: "restore_note",
            description: "按 id 还原回收站笔记（移回 notes/）。同 id 活跃笔记存在时报校验错误。",
            input_schema: json!({
                "type": "object",
                "properties": { "id": { "type": "string" } },
                "required": ["id"]
            }),
            handler: |ctx, args| {
                if !ctx.write_tools_enabled {
                    return Ok(write_denied());
                }
                let id = get_str_req(args, "id")?;
                let note = ctx.notes.restore(id)?;
                ctx.search.reindex_doc(id).ok();
                Ok(text_result(&json!({
                    "id": note.meta.id, "title": note.meta.title,
                    "relativePath": note.relative_path, "updatedAt": note.meta.updated_at
                })))
            },
        },
        ToolDef {
            name: "rename_tag",
            description: "重命名标签（全部笔记）。to 为既有标签时自动转合并语义。单条失败逐条报告不中断。",
            input_schema: json!({
                "type": "object",
                "properties": {
                    "from": { "type": "string", "minLength": 1 },
                    "to": { "type": "string", "minLength": 1 }
                },
                "required": ["from", "to"]
            }),
            handler: |ctx, args| {
                if !ctx.write_tools_enabled {
                    return Ok(write_denied());
                }
                let from = get_str_req(args, "from")?;
                let to = get_str_req(args, "to")?;
                if from == to {
                    return Err(CoreError::Validation("from 与 to 不能相同".into()));
                }
                let notes = ctx.notes.list_all()?;
                let mut success = 0u32;
                let mut fail = 0u32;
                let mut issues = Vec::new();
                for note in &notes {
                    if !note.meta.tags.iter().any(|t| t == from) {
                        continue;
                    }
                    let mut new_tags: Vec<String> = note.meta.tags.iter()
                        .map(|t| if t == from { to.to_string() } else { t.clone() })
                        .collect();
                    // 合并去重
                    new_tags = kb_core::frontmatter::FrontmatterCodec::sanitize_tags(&new_tags);
                    let mut patch_meta = note.meta.clone();
                    patch_meta.tags = new_tags;
                    let patch = kb_core::types::Note {
                        meta: patch_meta,
                        body: note.body.clone(),
                        relative_path: String::new(),
                        absolute_path: None,
                        encrypted: None,
                    };
                    // 读-改-写（乐观锁）
                    match ctx.notes.read_with_mtime(&note.meta.id) {
                        Ok(with_mtime) => {
                            match ctx.notes.update(&note.meta.id, &patch, with_mtime.mtime) {
                                Ok(_) => {
                                    success += 1;
                                    ctx.search.reindex_doc(&note.meta.id).ok();
                                }
                                Err(e) => {
                                    fail += 1;
                                    issues.push(json!({ "id": note.meta.id, "title": note.meta.title, "message": e.to_string() }));
                                }
                            }
                        }
                        Err(e) => {
                            fail += 1;
                            issues.push(json!({ "id": note.meta.id, "title": note.meta.title, "message": e.to_string() }));
                        }
                    }
                }
                Ok(text_result(&json!({ "successCount": success, "failCount": fail, "issues": issues })))
            },
        },
    ]
}

// ---- 辅助 ----

fn write_denied() -> ToolResult {
    ToolResult {
        content: vec![crate::server::ContentBlock {
            kind: "text".into(),
            text: "写权限已关闭：该工具需要写入权限，请在 设置 → MCP 服务 中开启。".into(),
        }],
        is_error: true,
    }
}

/// 摘录式自动摘要：取正文首句（至多 160 字符）。
fn extractive_summary(body: &str) -> String {
    let cleaned = body
        .lines()
        .map(|l| l.trim())
        .filter(|l| !l.is_empty() && !l.starts_with('#') && !l.starts_with('-') && !l.starts_with('*'))
        .collect::<Vec<_>>()
        .join(" ");
    let cleaned = cleaned.split_whitespace().collect::<Vec<_>>().join(" ");
    if cleaned.chars().count() <= 160 {
        return cleaned;
    }
    // 句界截断
    let mut result = String::new();
    for ch in cleaned.chars() {
        if result.chars().count() >= 157 {
            break;
        }
        result.push(ch);
        if ch == '。' || ch == '.' || ch == '！' || ch == '？' {
            break;
        }
    }
    result
}

/// 媒体目录文件分类计数。
fn scan_media_files(media_dir: &std::path::Path) -> Value {
    let video_exts = [".mp4", ".webm", ".mov", ".mkv", ".avi", ".m4v"];
    let audio_exts = [".mp3", ".m4a", ".flac", ".wav", ".ogg", ".opus", ".aac"];
    let image_exts = [".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg", ".bmp", ".ico", ".avif"];
    let mut images = 0u32;
    let mut videos = 0u32;
    let mut audio = 0u32;
    let mut total = 0u32;
    fn walk(dir: &std::path::Path, images: &mut u32, videos: &mut u32, audio: &mut u32, total: &mut u32,
            video_exts: &[&str], audio_exts: &[&str], image_exts: &[&str]) {
        let entries = match std::fs::read_dir(dir) {
            Ok(e) => e,
            Err(_) => return,
        };
        for entry in entries.flatten() {
            let name = entry.file_name().to_string_lossy().to_string();
            if name.to_lowercase().ends_with(".tmp") {
                continue;
            }
            if entry.path().is_dir() {
                walk(&entry.path(), images, videos, audio, total, video_exts, audio_exts, image_exts);
                continue;
            }
            *total += 1;
            let ext = std::path::Path::new(&name)
                .extension()
                .map(|e| format!(".{}", e.to_string_lossy().to_lowercase()))
                .unwrap_or_default();
            if video_exts.contains(&ext.as_str()) {
                *videos += 1;
            } else if audio_exts.contains(&ext.as_str()) {
                *audio += 1;
            } else if image_exts.contains(&ext.as_str()) {
                *images += 1;
            }
        }
    }
    walk(media_dir, &mut images, &mut videos, &mut audio, &mut total, &video_exts, &audio_exts, &image_exts);
    json!({ "images": images, "videos": videos, "audio": audio, "total": total })
}
