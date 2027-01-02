//! InvertedIndex：进程内常驻内存倒排索引 + SearchService。
//! 与 Electron 版 src/core/search/{index,search-service}.ts 对齐。
//! - 冷启动全量重建（reindex_all），万级 Markdown < 1s
//! - 序列化到 <indexDir>/<hashOfKbRoot>.idx.json（按知识库路径分库）
//! - 写入端增量更新（reindex_doc），只读端容忍陈旧、按需刷新（ensure_fresh）
//!
//! Rust 版设计：SearchService 持有 Arc<NoteService>（单向依赖，无 Arc 环）；
//! NoteService 保持纯 CRUD，索引刷新由应用层在笔记变更后显式调用 reindex_doc 驱动。

use std::collections::{HashMap, HashSet};
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex};

use serde::{Deserialize, Serialize};

use crate::error::{CoreError, Result};
use crate::note_service::NoteService;
use crate::safe_fs::mtime_nanos;
use crate::tokenizer::tokenize;
use crate::types::{Doc, Note, SearchHit};
use crate::vault::VaultService;

const INDEX_FILE_VERSION: u32 = 1;
const SNIPPET_RADIUS: usize = 60;
const SEARCH_DEFAULT_LIMIT: usize = 50;

/// 索引文件磁盘结构。
#[derive(Serialize, Deserialize)]
struct IndexFile {
    version: u32,
    built_at: String,
    docs: HashMap<String, Doc>,
    stamps: HashMap<String, u64>,
    postings: HashMap<String, Vec<String>>,
}

/// 知识库路径 → 索引文件名 hash（sha256 前 16 位）。
fn hash_key(value: &str) -> String {
    use sha2::{Digest, Sha256};
    let normalized = value.replace('\\', "/").trim_end_matches('/').to_lowercase();
    let mut hasher = Sha256::new();
    hasher.update(normalized.as_bytes());
    let hex = hasher.finalize();
    let hex_str: String = hex.iter().map(|b| format!("{:02x}", b)).collect();
    hex_str[..16].to_string()
}

pub struct InvertedIndex {
    postings: HashMap<String, HashSet<String>>,
    docs: HashMap<String, Doc>,
    stamps: HashMap<String, u64>,
    db_path: PathBuf,
    built_at: String,
}

impl InvertedIndex {
    pub fn new(index_dir: &str, kb_root: &str) -> Self {
        let db_path = Path::new(index_dir).join(format!("{}.idx.json", hash_key(kb_root)));
        Self {
            postings: HashMap::new(),
            docs: HashMap::new(),
            stamps: HashMap::new(),
            db_path,
            built_at: String::new(),
        }
    }

    pub fn db_path(&self) -> &Path {
        &self.db_path
    }

    /// 全量重建索引。
    pub fn build_all(&mut self, docs: &[Doc]) {
        self.postings.clear();
        self.docs.clear();
        self.stamps.clear();
        for doc in docs {
            self.add_doc(doc);
        }
    }

    fn add_doc(&mut self, doc: &Doc) {
        self.docs.insert(doc.id.clone(), doc.clone());
        let text = format!("{}\n{}", doc.title, doc.content);
        let tokens = tokenize(&text);
        let seen: HashSet<String> = tokens.into_iter().collect();
        for token in seen {
            self.postings
                .entry(token)
                .or_default()
                .insert(doc.id.clone());
        }
    }

    /// 尝试从磁盘加载索引。true=加载成功；false=文件缺失/损坏/版本不符。
    pub fn load(&mut self) -> bool {
        let raw = match std::fs::read_to_string(&self.db_path) {
            Ok(r) => r,
            Err(_) => return false,
        };
        let parsed: IndexFile = match serde_json::from_str(&raw) {
            Ok(p) => p,
            Err(_) => return false,
        };
        if parsed.version != INDEX_FILE_VERSION {
            return false;
        }
        self.postings.clear();
        self.docs.clear();
        self.stamps.clear();
        for (id, doc) in parsed.docs {
            self.docs.insert(id, doc);
        }
        for (token, ids) in parsed.postings {
            self.postings.insert(token, ids.into_iter().collect());
        }
        self.stamps = parsed.stamps;
        self.built_at = parsed.built_at;
        true
    }

    /// 增量更新单文档。
    pub fn upsert(&mut self, doc: &Doc) {
        self.remove(&doc.id);
        self.add_doc(doc);
    }

    /// 从索引移除文档。
    pub fn remove(&mut self, id: &str) {
        if self.docs.remove(id).is_none() {
            return;
        }
        self.stamps.remove(id);
        self.postings.retain(|_, set| {
            set.remove(id);
            !set.is_empty()
        });
    }

    pub fn set_stamp(&mut self, id: &str, mtime: u64) {
        self.stamps.insert(id.to_string(), mtime);
    }

    pub fn get_stamp(&self, id: &str) -> u64 {
        *self.stamps.get(id).unwrap_or(&0)
    }

    pub fn has_doc(&self, id: &str) -> bool {
        self.docs.contains_key(id)
    }

    pub fn is_empty(&self) -> bool {
        self.docs.is_empty()
    }

    pub fn ids(&self) -> Vec<String> {
        self.docs.keys().cloned().collect()
    }

    pub fn doc_count(&self) -> usize {
        self.docs.len()
    }

    pub fn built_at(&self) -> &str {
        &self.built_at
    }

    /// 查询：term 分词后按 AND 语义求交集；得分 = 命中的不同 token 数 + 标题命中加成。
    pub fn query(&self, term: &str) -> Vec<SearchHit> {
        let tokens_vec = tokenize(term);
        let mut tokens: Vec<String> = Vec::new();
        for t in tokens_vec {
            if !tokens.contains(&t) {
                tokens.push(t);
            }
        }
        if tokens.is_empty() {
            return Vec::new();
        }

        // 逐 token 求交集
        let mut candidates: Option<HashSet<String>> = None;
        for token in &tokens {
            let set = match self.postings.get(token) {
                Some(s) if !s.is_empty() => s,
                _ => return Vec::new(),
            };
            match &mut candidates {
                None => {
                    candidates = Some(set.clone());
                }
                Some(cand) => {
                    cand.retain(|id| set.contains(id));
                    if cand.is_empty() {
                        return Vec::new();
                    }
                }
            }
        }
        let candidates = match candidates {
            Some(c) => c,
            None => return Vec::new(),
        };

        // 打分
        let mut scored: Vec<(String, u32)> = Vec::new();
        for id in &candidates {
            let doc = match self.docs.get(id) {
                Some(d) => d,
                None => continue,
            };
            let mut score = tokens.len() as u32;
            let title_lower = doc.title.to_lowercase();
            for token in &tokens {
                if title_lower.contains(token.as_str()) {
                    score += 2;
                    break;
                }
            }
            scored.push((id.clone(), score));
        }

        // 排序：得分降序、id 字典序升序
        scored.sort_by(|a, b| b.1.cmp(&a.1).then_with(|| a.0.cmp(&b.0)));

        scored
            .into_iter()
            .map(|(id, score)| {
                let snippet = self
                    .docs
                    .get(&id)
                    .map(|doc| build_snippet(doc, &tokens))
                    .unwrap_or_default();
                SearchHit { id, snippet, score }
            })
            .collect()
    }

    /// 持久化索引到磁盘（tmp + rename 原子写）。
    pub fn persist(&self) -> Result<()> {
        let docs: HashMap<String, Doc> = self.docs.clone();
        let stamps: HashMap<String, u64> = self.stamps.clone();
        let mut postings: HashMap<String, Vec<String>> = HashMap::new();
        for (token, set) in &self.postings {
            let mut ids: Vec<String> = set.iter().cloned().collect();
            ids.sort();
            postings.insert(token.clone(), ids);
        }
        let file = IndexFile {
            version: INDEX_FILE_VERSION,
            built_at: chrono::Utc::now().to_rfc3339_opts(chrono::SecondsFormat::Millis, true),
            docs,
            stamps,
            postings,
        };
        if let Some(parent) = self.db_path.parent() {
            std::fs::create_dir_all(parent)?;
        }
        let json = serde_json::to_string(&file)?;
        crate::safe_fs::atomic_write_str(&self.db_path, &json)?;
        Ok(())
    }
}

/// 命中片段：定位首个命中 token，取前后 SNIPPET_RADIUS 字符上下文。
fn build_snippet(doc: &Doc, tokens: &[String]) -> String {
    let content = &doc.content;
    let lower = content.to_lowercase();
    let mut first: Option<usize> = None;
    for token in tokens {
        if let Some(idx) = lower.find(token.as_str()) {
            if first.is_none() || idx < first.unwrap() {
                first = Some(idx);
            }
        }
    }
    let first = match first {
        Some(f) => f,
        None => {
            let end = content.len().min(SNIPPET_RADIUS * 2);
            let end = ceil_char_boundary(content, end);
            return collapse_whitespace(&content[..end]);
        }
    };
    let start_byte = first.saturating_sub(SNIPPET_RADIUS);
    let end_byte = (first + SNIPPET_RADIUS).min(content.len());
    let start = floor_char_boundary(content, start_byte);
    let end = ceil_char_boundary(content, end_byte);
    let prefix = if start > 0 { "…" } else { "" };
    let suffix = if end < content.len() { "…" } else { "" };
    format!(
        "{}{}{}",
        prefix,
        collapse_whitespace(&content[start..end]),
        suffix
    )
}

fn floor_char_boundary(s: &str, mut i: usize) -> usize {
    while i > 0 && !s.is_char_boundary(i) {
        i -= 1;
    }
    i
}

fn ceil_char_boundary(s: &str, mut i: usize) -> usize {
    while i < s.len() && !s.is_char_boundary(i) {
        i += 1;
    }
    i
}

fn collapse_whitespace(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    let mut prev_space = false;
    for c in s.chars() {
        if c.is_whitespace() {
            if !prev_space && !out.is_empty() {
                out.push(' ');
                prev_space = true;
            }
        } else {
            out.push(c);
            prev_space = false;
        }
    }
    out.trim().to_string()
}

/// SearchService：组合倒排索引与笔记服务，供 UI 与 MCP 复用。
pub struct SearchService {
    index: Mutex<InvertedIndex>,
    notes: Arc<NoteService>,
    loaded: std::sync::atomic::AtomicBool,
}

impl SearchService {
    pub fn new(notes: Arc<NoteService>, index_dir: &str) -> Self {
        let kb_root = notes.vault().root_dir().to_string_lossy().to_string();
        let index = InvertedIndex::new(index_dir, &kb_root);
        Self {
            index: Mutex::new(index),
            notes,
            loaded: std::sync::atomic::AtomicBool::new(false),
        }
    }

    pub fn vault(&self) -> &VaultService {
        self.notes.vault()
    }

    /// 笔记 → 索引文档：正文 + 标题/摘要/标签/URL 全部参与分词。
    fn to_doc(&self, note: &Note) -> Doc {
        let meta = &note.meta;
        let mut content_parts = Vec::new();
        if let Some(s) = &meta.summary {
            content_parts.push(s.clone());
        }
        content_parts.push(meta.tags.join(" "));
        if let Some(u) = &meta.url {
            content_parts.push(u.clone());
        }
        content_parts.push(note.body.clone());
        Doc {
            id: meta.id.clone(),
            title: meta.title.clone(),
            content: content_parts.join("\n"),
            updated_at: meta.updated_at.clone(),
        }
    }

    /// 全量重建索引并持久化。
    pub fn reindex_all(&self) -> Result<()> {
        let notes = self.notes.list_all()?;
        let docs: Vec<Doc> = notes.iter().map(|n| self.to_doc(n)).collect();
        let mut index = self.index.lock().unwrap();
        index.build_all(&docs);
        let files = self.vault().list_note_files()?;
        for rel in files {
            if let Some(id) = rel.rsplit('/').next().and_then(|f| f.strip_suffix(".md")) {
                let abs = self.vault().resolve_safe(&rel)?;
                if let Ok(mtime) = mtime_nanos(&abs) {
                    index.set_stamp(id, mtime);
                }
            }
        }
        index.persist()?;
        self.loaded.store(true, std::sync::atomic::Ordering::SeqCst);
        Ok(())
    }

    /// 单文档增量重建：笔记存在 → upsert；不存在 → 从索引移除。
    pub fn reindex_doc(&self, id: &str) -> Result<()> {
        let mut index = self.index.lock().unwrap();
        match self.notes.read(id) {
            Ok(note) => {
                index.upsert(&self.to_doc(&note));
                let rel = self.vault().note_rel_path(id)?;
                let abs = self.vault().resolve_safe(&rel)?;
                if let Ok(mtime) = mtime_nanos(&abs) {
                    index.set_stamp(id, mtime);
                }
            }
            Err(CoreError::NotFound(_)) => {
                index.remove(id);
            }
            Err(e) => return Err(e),
        }
        index.persist()?;
        self.loaded.store(true, std::sync::atomic::Ordering::SeqCst);
        Ok(())
    }

    /// 确保索引新鲜：首次调用懒加载；之后按文件 mtime 增量同步。
    pub fn ensure_fresh(&self) -> Result<()> {
        if !self.loaded.load(std::sync::atomic::Ordering::SeqCst) {
            self.loaded.store(true, std::sync::atomic::Ordering::SeqCst);
            let need_rebuild = {
                let mut index = self.index.lock().unwrap();
                !index.load() || index.is_empty()
            };
            if need_rebuild {
                return self.reindex_all();
            }
        }
        self.refresh_changed()
    }

    /// 按 mtime 戳对比，增量同步新增/修改/删除的文档。
    fn refresh_changed(&self) -> Result<()> {
        let notes = self.notes.list_all()?;
        let mut index = self.index.lock().unwrap();
        let mut seen: HashSet<String> = HashSet::new();
        let mut dirty = false;

        for note in &notes {
            let id = &note.meta.id;
            seen.insert(id.clone());
            let rel = self.vault().note_rel_path(id)?;
            let abs = self.vault().resolve_safe(&rel)?;
            let mtime = match mtime_nanos(&abs) {
                Ok(m) => m,
                Err(_) => continue,
            };
            if index.get_stamp(id) == mtime && index.has_doc(id) {
                continue;
            }
            index.upsert(&self.to_doc(note));
            index.set_stamp(id, mtime);
            dirty = true;
        }

        let existing: Vec<String> = index.ids();
        for id in existing {
            if !seen.contains(&id) {
                index.remove(&id);
                dirty = true;
            }
        }

        if dirty {
            index.persist()?;
        }
        Ok(())
    }

    /// 全文检索。
    pub fn search(&self, q: &str, limit: usize) -> Result<Vec<SearchHit>> {
        self.ensure_fresh()?;
        let trimmed = q.trim();
        if trimmed.is_empty() {
            return Ok(Vec::new());
        }
        let index = self.index.lock().unwrap();
        let mut hits = index.query(trimmed);
        hits.truncate(limit.min(SEARCH_DEFAULT_LIMIT).max(1));
        Ok(hits)
    }
}
