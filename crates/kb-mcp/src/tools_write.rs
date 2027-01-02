//! MCP 写入工具（5 枚）：save_note / update_note / delete_note / rename_tag / restore_note。
//! 写入路径全部经 core 服务（VaultService 路径校验 + SafeFs 原子写），与桌面应用行为一致；
//! 描述与 schema 与 Electron 版 src/mcp/tools-write.ts 逐字对齐。
//!
//! 口径登记（与 TS 版差）：
//! - Electron 经 NoteService 钩子链（setIndexWriter + setHistoryHook）驱动索引与快照；Rust 版
//!   NoteService 保持纯 CRUD——索引由 SearchService::ensure_fresh 惰性自愈（写后首次检索
//!   增量补齐，调用方视角行为等价），历史快照在 update_note 内显式承接（前态内容 + Auto 源）；
//! - 自动快照去重规则①（纯元数据变更 body 未变 → 跳过）照搬；规则②（与最新快照同 body）
//!   未承接——重复同 body 更新会产生冗余快照（噪声面如实登记，还原语义零影响）；
//! - 快照失败不阻断写入（best-effort——Electron 钩子链串行容错同款语义）。

use serde_json::{Value, json};

use kb_core::error::{CoreError, Result};
use kb_core::frontmatter::FrontmatterCodec;
use kb_core::history::HistorySource;
use kb_core::note_service::WriteOptions;
use kb_core::types::{FrontMatter, Note, NoteType};

use crate::server::{ToolContext, ToolResult, error_result, text_result};
use crate::tools_read::{get_str, get_str_array, get_str_req};

/// C94 写权限闸拒绝文案（DESIGN §1.2 定稿框架——逐字保持）。
const WRITE_DENIED_TEXT: &str = "写权限已关闭：该工具需要写入权限，请在 设置 → MCP 服务 中开启。";

/// 权限闸判定（五写工具 handler 前置统一入口）：缺省/true = 放行（零回归）；false = 拒绝。
fn write_denied(ctx: &ToolContext) -> Option<ToolResult> {
    if ctx.write_tools_enabled {
        None
    } else {
        Some(error_result(WRITE_DENIED_TEXT))
    }
}

fn now_iso_ms() -> String {
    chrono::Utc::now().to_rfc3339_opts(chrono::SecondsFormat::Millis, true)
}

/// 用调用方字段构造 Note 模型（id/时间戳由 NoteService.build_meta 补全；id 缺省 = UUID v4）。
fn draft_note(args: &Value) -> Note {
    let note_type = get_str(args, "type").and_then(|t| NoteType::parse(&t)).unwrap_or(NoteType::Note);
    let now = now_iso_ms();
    Note {
        meta: FrontMatter {
            id: uuid::Uuid::new_v4().to_string(),
            note_type,
            title: get_str(args, "title").unwrap_or_default(),
            tags: get_str_array(args, "tags").unwrap_or_default(),
            url: get_str(args, "url"),
            summary: get_str(args, "summary"),
            favicon: get_str(args, "favicon"),
            created_at: now.clone(),
            updated_at: now,
            custom: None,
        },
        body: get_str(args, "content").unwrap_or_default(),
        relative_path: String::new(),
        absolute_path: None,
        encrypted: None,
    }
}

/// 注册全部写入工具，返回工具定义列表。
pub fn register_write_tools() -> Vec<crate::server::ToolDef> {
    use crate::server::ToolDef;
    vec![
        ToolDef {
            name: "save_note",
            description: "新建笔记（Markdown 图文 / 收藏链接 / 视频条目 / 音乐条目）。title 必填，返回新笔记 id 与相对路径。已存在同 id 时报校验错误。",
            input_schema: json!({
                "type": "object",
                "properties": {
                    "title": { "type": "string", "minLength": 1, "description": "标题" },
                    "content": { "type": "string", "description": "Markdown 正文" },
                    "tags": { "type": "array", "items": { "type": "string" }, "description": "标签列表" },
                    "type": { "type": "string", "enum": ["note", "link", "video", "music"], "description": "条目类型，默认 note；music=音乐条目（音频/MV）" },
                    "url": { "type": "string", "description": "原始链接（link 类型）" },
                    "summary": { "type": "string", "description": "摘要/备注" },
                    "favicon": { "type": "string", "description": "favicon URL（尽力而为）" }
                },
                "required": ["title"]
            }),
            handler: save_note,
        },
        ToolDef {
            name: "update_note",
            description: "更新已有笔记的标题/正文/标签/摘要（至少提供一个字段）。id/type/createdAt 不可变；更新前先读取文件 mtime 作为乐观锁基准。",
            input_schema: json!({
                "type": "object",
                "properties": {
                    "id": { "type": "string", "minLength": 1, "description": "笔记 id（UUID）" },
                    "title": { "type": "string", "minLength": 1, "description": "新标题" },
                    "content": { "type": "string", "description": "新 Markdown 正文" },
                    "tags": { "type": "array", "items": { "type": "string" }, "description": "新标签列表（整体替换）" },
                    "summary": { "type": "string", "description": "新摘要/备注" }
                },
                "required": ["id"]
            }),
            handler: update_note,
        },
        ToolDef {
            name: "delete_note",
            description: "按 id 删除笔记（软删除：移入 .trash/ 回收站，可经 restore_note 一键还原；其引用的媒体文件保留在 media/ 目录）。",
            input_schema: json!({
                "type": "object",
                "properties": {
                    "id": { "type": "string", "minLength": 1, "description": "笔记 id（UUID）" }
                },
                "required": ["id"]
            }),
            handler: delete_note,
        },
        ToolDef {
            name: "rename_tag",
            description: "重命名标签（全部笔记）。to 为既有标签时自动转合并语义。串行 + mtime 乐观锁，单条失败逐条报告不中断。",
            input_schema: json!({
                "type": "object",
                "properties": {
                    "from": { "type": "string", "minLength": 1, "description": "原标签名" },
                    "to": { "type": "string", "minLength": 1, "description": "新标签名（已存在时自动转合并）" }
                },
                "required": ["from", "to"]
            }),
            handler: rename_tag,
        },
        ToolDef {
            name: "restore_note",
            description: "按 id 还原回收站笔记（移回 notes/）。同 id 活跃笔记存在时报校验错误；回收站内不存在时报 NOT_FOUND。",
            input_schema: json!({
                "type": "object",
                "properties": {
                    "id": { "type": "string", "minLength": 1, "description": "笔记 id（UUID）" }
                },
                "required": ["id"]
            }),
            handler: restore_note,
        },
    ]
}

fn save_note(ctx: &ToolContext, args: &Value) -> Result<ToolResult> {
    if let Some(denied) = write_denied(ctx) {
        return Ok(denied);
    }
    get_str_req(args, "title")?; // title 必填闸（zod min(1) 承接——空串拒收）
    let note = draft_note(args);
    let created = ctx.notes.create(&note, &WriteOptions::default())?;
    Ok(text_result(&json!({
        "id": created.meta.id,
        "title": created.meta.title,
        "relativePath": created.relative_path,
        "createdAt": created.meta.created_at
    })))
}

fn update_note(ctx: &ToolContext, args: &Value) -> Result<ToolResult> {
    if let Some(denied) = write_denied(ctx) {
        return Ok(denied);
    }
    let id = get_str_req(args, "id")?;
    let title = get_str(args, "title");
    let content = get_str(args, "content");
    let tags = get_str_array(args, "tags");
    let summary = get_str(args, "summary");
    if title.is_none() && content.is_none() && tags.is_none() && summary.is_none() {
        return Err(CoreError::Validation("update_note 至少需要提供一个可更新字段".into()));
    }
    // 读-改-写：以刚读到的文件状态为乐观锁基准
    let wm = ctx.notes.read_with_mtime(&id)?;
    let existing = wm.note;
    // 自动快照（Electron setHistoryHook 对等承接）：body 将变 → 前态内容快照（Auto 源）；
    // 去重规则①：纯元数据变更（新 body == 前态 body）跳过；best-effort 零阻断
    if let Some(new_body) = &content {
        if new_body != &existing.body {
            let previous = FrontmatterCodec::serialize(&existing.meta, &existing.body);
            let _ = ctx.history.create_snapshot(&id, &previous, HistorySource::Auto);
        }
    }
    let mut patch_meta = existing.meta.clone();
    if let Some(t) = title {
        patch_meta.title = t;
    }
    if let Some(ts) = tags {
        patch_meta.tags = ts;
    }
    if let Some(s) = summary {
        patch_meta.summary = Some(s);
    }
    let patch = Note {
        meta: patch_meta,
        body: content.unwrap_or_else(|| existing.body.clone()),
        relative_path: existing.relative_path.clone(),
        absolute_path: existing.absolute_path.clone(),
        encrypted: None,
    };
    let updated = ctx.notes.update(&id, &patch, wm.mtime)?;
    Ok(text_result(&json!({
        "id": updated.meta.id,
        "title": updated.meta.title,
        "relativePath": updated.relative_path,
        "updatedAt": updated.meta.updated_at
    })))
}

fn delete_note(ctx: &ToolContext, args: &Value) -> Result<ToolResult> {
    if let Some(denied) = write_denied(ctx) {
        return Ok(denied);
    }
    let id = get_str_req(args, "id")?;
    let note = ctx.notes.read(&id)?; // 不存在 → NotFound 中文；取标题/路径回显
    ctx.notes.delete(&id)?;
    Ok(text_result(&json!({
        "deleted": id,
        "title": note.meta.title,
        "relativePath": note.relative_path
    })))
}

fn rename_tag(ctx: &ToolContext, args: &Value) -> Result<ToolResult> {
    if let Some(denied) = write_denied(ctx) {
        return Ok(denied);
    }
    let from = get_str_req(args, "from")?;
    let to = get_str_req(args, "to")?;
    // 空校验/同名校验由 TagGovernanceService 既有防御（ValidationError → isError 中文信封）
    let result = ctx.tag_governance.rename(&from, &to)?;
    Ok(text_result(&serde_json::to_value(&result).unwrap_or(Value::Null)))
}

fn restore_note(ctx: &ToolContext, args: &Value) -> Result<ToolResult> {
    if let Some(denied) = write_denied(ctx) {
        return Ok(denied);
    }
    let id = get_str_req(args, "id")?;
    let note = ctx.notes.restore(&id)?;
    Ok(text_result(&json!({
        "id": note.meta.id,
        "title": note.meta.title,
        "relativePath": note.relative_path,
        "updatedAt": note.meta.updated_at
    })))
}