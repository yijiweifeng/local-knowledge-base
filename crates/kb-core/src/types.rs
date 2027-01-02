//! 全局共享类型（与 Electron 版 src/shared/types.ts 对齐；JSON 键 camelCase 兼容）。

use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

/// 笔记类型：note=图文笔记；link=收藏链接；video=视频条目；music=音乐条目。
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum NoteType {
    Note,
    Link,
    Video,
    Music,
}

impl NoteType {
    pub const ALL: [NoteType; 4] = [NoteType::Note, NoteType::Link, NoteType::Video, NoteType::Music];

    pub fn as_str(&self) -> &'static str {
        match self {
            NoteType::Note => "note",
            NoteType::Link => "link",
            NoteType::Video => "video",
            NoteType::Music => "music",
        }
    }

    pub fn parse(s: &str) -> Option<NoteType> {
        match s {
            "note" => Some(NoteType::Note),
            "link" => Some(NoteType::Link),
            "video" => Some(NoteType::Video),
            "music" => Some(NoteType::Music),
            _ => None,
        }
    }
}

/// 自定义属性值（v1 标量三型：string / number / boolean）。
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(untagged)]
pub enum CustomAttrValue {
    String(String),
    Number(f64),
    Bool(bool),
}

/// 笔记 front-matter 元数据（持久化在 .md 文件头部的 YAML 块中）。
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FrontMatter {
    pub id: String,
    #[serde(rename = "type")]
    pub note_type: NoteType,
    pub title: String,
    pub tags: Vec<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub url: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub summary: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub favicon: Option<String>,
    #[serde(rename = "createdAt")]
    pub created_at: String,
    #[serde(rename = "updatedAt")]
    pub updated_at: String,
    /// 自定义属性（BTreeMap 保证字母序——diff 稳定纪律）。
    #[serde(skip_serializing_if = "Option::is_none")]
    pub custom: Option<BTreeMap<String, CustomAttrValue>>,
}

/// 笔记内存模型 = front-matter 元数据 + Markdown 正文 + 路径信息。
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Note {
    pub meta: FrontMatter,
    /// Markdown 正文（不含 front-matter）。
    pub body: String,
    /// 相对知识库根目录的 POSIX 风格路径，如 notes/<id>.md。
    #[serde(rename = "relativePath", default)]
    pub relative_path: String,
    #[serde(rename = "absolutePath", skip_serializing_if = "Option::is_none")]
    pub absolute_path: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub encrypted: Option<bool>,
}

/// 检索索引中的文档单元。
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Doc {
    pub id: String,
    pub title: String,
    /// 参与分词的全文（front-matter 摘要/标签 + 正文）。
    pub content: String,
    #[serde(rename = "updatedAt")]
    pub updated_at: String,
}

/// 单条搜索命中。
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SearchHit {
    pub id: String,
    /// 命中片段（含上下文，用于 UI 高亮定位）。
    pub snippet: String,
    /// 相关性得分（越大越相关）。
    pub score: u32,
}

/// 列表用笔记摘要（MCP list_notes / list_trash 共用，不含正文）。
#[derive(Debug, Clone, Serialize)]
pub struct NoteSummary {
    pub id: String,
    #[serde(rename = "type")]
    pub note_type: NoteType,
    pub title: String,
    pub tags: Vec<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub url: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub summary: Option<String>,
    #[serde(rename = "customAttributes", skip_serializing_if = "Option::is_none")]
    pub custom_attributes: Option<BTreeMap<String, CustomAttrValue>>,
    #[serde(rename = "updatedAt")]
    pub updated_at: String,
}

impl NoteSummary {
    pub fn from_note(note: &Note) -> Self {
        let custom = note
            .meta
            .custom
            .as_ref()
            .filter(|m| !m.is_empty())
            .cloned();
        NoteSummary {
            id: note.meta.id.clone(),
            note_type: note.meta.note_type,
            title: note.meta.title.clone(),
            tags: note.meta.tags.clone(),
            url: note.meta.url.clone(),
            summary: note.meta.summary.clone(),
            custom_attributes: custom,
            updated_at: note.meta.updated_at.clone(),
        }
    }
}
