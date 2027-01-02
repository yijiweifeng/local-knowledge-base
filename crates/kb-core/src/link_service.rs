//! LinkService（移植 Electron 版 src/core/link-service.ts）：链接条目 CRUD。
//! 抓取能力通过 LinkFetcher trait 注入（core 不依赖主进程实现，MCP 进程可传 None 跳过抓取）；
//! 抓取失败由调用方降级为 fallback_manual 手动填写（PRD 默认决策）。
//!
//! 标题合并链（save_from_url）：用户已填 title（trim 后非空才取）→ 抓取 title（非空才取）
//! → 去空白 URL 本体（JS truthiness 口径逐字）；最终 title trim 后为空 → 「链接标题不能为空」。

use std::sync::Arc;

use url::Url;

use crate::error::{CoreError, Result};
use crate::note_service::{NoteService, WriteOptions};
use crate::types::{FrontMatter, Note, NoteType};

/// 网页抓取器接口（main/link-fetcher 实现；MCP 独立进程可不注入）。
/// TS 侧异步 fetchMeta；Rust 侧同步 trait（抓取编排在阶段 4 主进程侧承载）。
pub trait LinkFetcher: Send + Sync {
    /// 抓取 URL 元信息；失败/超时返回 None（触发手动降级）。
    fn fetch_meta(&self, url: &str) -> Option<FetchMeta>;
}

/// 链接抓取结果（抓取失败时返回 None，触发手动填写降级）。
#[derive(Debug, Clone, serde::Serialize)]
pub struct FetchMeta {
    pub title: String,
    pub summary: Option<String>,
    pub favicon: Option<String>,
}

/// save_from_url 的用户已填字段面（Partial<FrontMatter> 口径：仅链接收藏相关字段）。
#[derive(Debug, Clone, Default)]
pub struct LinkMetaInput {
    pub id: Option<String>,
    pub title: Option<String>,
    pub tags: Option<Vec<String>>,
    pub summary: Option<String>,
    pub favicon: Option<String>,
}

/// update_link_meta 的补丁面（tags/summary/title 三字段可选）。
#[derive(Debug, Clone, Default)]
pub struct LinkMetaPatch {
    pub title: Option<String>,
    pub tags: Option<Vec<String>>,
    pub summary: Option<String>,
}

pub struct LinkService {
    notes: Arc<NoteService>,
    fetcher: Option<Arc<dyn LinkFetcher>>,
}

impl LinkService {
    pub fn new(notes: Arc<NoteService>, fetcher: Option<Arc<dyn LinkFetcher>>) -> Self {
        Self { notes, fetcher }
    }

    /// 从 URL 收藏链接：优先用 fetcher 抓取补全标题/摘要/favicon，
    /// 抓取结果与用户已填字段合并（用户输入优先）。
    pub fn save_from_url(&self, url: &str, meta: &LinkMetaInput) -> Result<Note> {
        let trimmed = url.trim();
        if !is_valid_url(trimmed) {
            return Err(CoreError::Validation(format!("非法的链接地址: {url}"))); // 原文案携带原 url（未 trim）
        }
        let fetched = self.fetcher.as_ref().and_then(|f| f.fetch_meta(trimmed));
        let title = non_empty_trimmed(meta.title.as_deref())
            .or_else(|| fetched.as_ref().map(|f| f.title.clone()).filter(|t| !t.is_empty()))
            .unwrap_or_else(|| trimmed.to_string());
        let now = now_iso();
        let note = Note {
            meta: FrontMatter {
                id: meta.id.clone().filter(|s| !s.is_empty()).unwrap_or_else(new_uuid),
                note_type: NoteType::Link,
                title: title.clone(),
                tags: meta.tags.clone().unwrap_or_default(),
                url: Some(trimmed.to_string()),
                summary: meta.summary.clone().or_else(|| fetched.as_ref().and_then(|f| f.summary.clone())),
                favicon: meta.favicon.clone().or_else(|| fetched.as_ref().and_then(|f| f.favicon.clone())),
                created_at: now.clone(),
                updated_at: now,
                custom: None,
            },
            body: quote_body(meta.summary.as_deref()),
            relative_path: String::new(),
            absolute_path: None,
            encrypted: None,
        };
        if note.meta.title.trim().is_empty() {
            return Err(CoreError::Validation("链接标题不能为空".into()));
        }
        self.notes.create(&note, &WriteOptions::default())
    }

    /// 手动降级保存：抓取失败时由用户填写标题/摘要后调用。type 固定 link；url 必填。
    pub fn fallback_manual(&self, meta: &FrontMatter) -> Result<Note> {
        let url = meta.url.as_deref().unwrap_or("");
        if url.is_empty() || !is_valid_url(url) {
            return Err(CoreError::Validation("手动收藏链接必须提供合法 URL".into()));
        }
        let now = now_iso();
        let created = if meta.created_at.trim().is_empty() { now.clone() } else { meta.created_at.clone() };
        let note = Note {
            meta: FrontMatter {
                id: if meta.id.is_empty() { new_uuid() } else { meta.id.clone() },
                note_type: NoteType::Link,
                title: meta.title.trim().to_string(),
                tags: meta.tags.clone(),
                url: Some(url.to_string()),
                summary: meta.summary.clone(),
                favicon: meta.favicon.clone(),
                created_at: created,
                updated_at: now,
                custom: meta.custom.clone(),
            },
            body: quote_body(meta.summary.as_deref()),
            relative_path: String::new(),
            absolute_path: None,
            encrypted: None,
        };
        if note.meta.title.trim().is_empty() {
            return Err(CoreError::Validation("链接标题不能为空".into()));
        }
        self.notes.create(&note, &WriteOptions::default())
    }

    /// 按 id 更新链接条目的标签/摘要/备注（调用方未持有 mtime 时，用刚读到的文件状态作为
    /// 乐观锁基准——读-改窗口极小）。
    pub fn update_link_meta(&self, id: &str, patch: &LinkMetaPatch) -> Result<Note> {
        let existing = self.notes.read(id)?;
        let mut next = existing.clone();
        if let Some(title) = &patch.title {
            next.meta.title = title.clone();
        }
        if let Some(tags) = &patch.tags {
            next.meta.tags = tags.clone();
        }
        if let Some(summary) = &patch.summary {
            next.meta.summary = Some(summary.clone());
        }
        let mtime = self.notes.read_with_mtime(id)?.mtime;
        self.notes.update(id, &next, mtime)
    }
}

/// URL 基本合法性校验（new URL 口径：可解析 + http/https 协议）。
fn is_valid_url(url: &str) -> bool {
    match Url::parse(url) {
        Ok(parsed) => {
            let scheme = parsed.scheme();
            scheme == "http" || scheme == "https"
        }
        Err(_) => false,
    }
}

/// JS truthiness 口径：trim 后非空才取值（"  x  " → "x"；" " → None）。
fn non_empty_trimmed(s: Option<&str>) -> Option<String> {
    let t = s?.trim();
    if t.is_empty() {
        None
    } else {
        Some(t.to_string())
    }
}

/// 摘要引用块体：`> ${summary.split('\n').join('\n> ')}\n`；无摘要 → 空串。
fn quote_body(summary: Option<&str>) -> String {
    match summary {
        Some(s) => format!("> {}\n", s.replace('\n', "\n> ")),
        None => String::new(),
    }
}

fn now_iso() -> String {
    chrono::Utc::now().to_rfc3339_opts(chrono::SecondsFormat::Millis, true)
}

fn new_uuid() -> String {
    uuid::Uuid::new_v4().to_string()
}