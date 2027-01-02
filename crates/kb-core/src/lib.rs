//! 本地笔记本知识库核心域（Rust 重构版）。
//!
//! 从 Electron 版 `src/core/` 忠实移植：笔记 CRUD（原子写 + mtime 乐观锁）、
//! 倒排索引全文检索（中文 2-gram + 拉丁词）、标签、回收站、版本历史、双向链接。
//! 数据格式（Markdown + front-matter + 媒体目录）与 Electron 版完全兼容——
//! 可直接打开同一知识库目录。

pub mod ai;
pub mod backup;
pub mod bulk;
pub mod clip;
pub mod error;
pub mod frontmatter;
pub mod history;
pub mod import;
pub mod link_service;
pub mod media_service;
pub mod note_crypto;
pub mod note_service;
pub mod prefs;
pub mod related_notes;
pub mod rename_refs;
pub mod safe_fs;
pub mod search;
pub mod search_syntax;
pub mod siyuan;
pub mod srs;
pub mod srs_service;
pub mod storage_service;
pub mod summary_extract;
pub mod summary_service;
pub mod tag_governance;
pub mod tag_service;
pub mod template_name;
pub mod template_service;
pub mod todo_extract;
pub mod tokenizer;
pub mod types;
pub mod vault;
pub mod vault_watcher;
pub mod video;
pub mod wiki_links;
pub mod wiki_refs;

pub use error::CoreError;
pub use frontmatter::FrontmatterCodec;
pub use note_service::NoteService;
pub use search::{InvertedIndex, SearchService};
pub use summary_extract::{SummaryOutput, extract_summary};
pub use types::{Doc, FrontMatter, Note, NoteType, SearchHit};
pub use vault::VaultService;
