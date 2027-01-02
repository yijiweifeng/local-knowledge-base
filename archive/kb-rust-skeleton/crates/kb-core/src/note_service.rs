//! NoteService：笔记 CRUD（原子写 + mtime 乐观锁）。
//! 与 Electron 版 src/core/note-service.ts 对齐。应用与 MCP 双入口共用本服务。

use std::path::PathBuf;

use crate::error::{CoreError, Result};
use crate::frontmatter::FrontmatterCodec;
use crate::safe_fs::{atomic_write_str, file_exists, read_with_mtime};
use crate::types::{Note, NoteType};
use crate::vault::{note_id_from_note_rel, VaultService};

/// create / update 的可选行为。
#[derive(Debug, Clone, Default)]
pub struct WriteOptions {
    /// 以传入的 meta.updatedAt 为准（拉取时保留更新时间）。
    pub preserve_updated_at: bool,
}

/// read_with_mtime 的返回结构。
#[derive(Debug, Clone)]
pub struct NoteWithMtime {
    pub note: Note,
    pub mtime: u64,
}

pub struct NoteService {
    vault: VaultService,
}

impl NoteService {
    pub fn new(vault: VaultService) -> Self {
        Self { vault }
    }

    fn now_iso(&self) -> String {
        chrono::Utc::now().to_rfc3339_opts(chrono::SecondsFormat::Millis, true)
    }

    /// 新建笔记：补全元数据 → 原子写 → 回调索引。已存在同 id 笔记时报校验错误。
    pub fn create(&self, note: &Note, options: &WriteOptions) -> Result<Note> {
        let m = &note.meta;
        let meta = FrontmatterCodec::build_meta(
            Some(&m.id),
            Some(m.note_type),
            &m.title,
            &m.tags,
            Some(&m.created_at),
            m.url.as_deref(),
            m.summary.as_deref(),
            m.favicon.as_deref(),
            &m.custom,
        )?;
        let meta = if options.preserve_updated_at && !m.updated_at.is_empty() {
            let mut meta = meta;
            meta.updated_at = m.updated_at.clone();
            meta
        } else {
            meta
        };
        let rel = self.vault.note_rel_path(&meta.id)?;
        let abs = self.vault.resolve_safe(&rel)?;
        if file_exists(&abs) {
            return Err(CoreError::Validation(format!("笔记已存在: {}", meta.id)));
        }
        atomic_write_str(&abs, &FrontmatterCodec::serialize(&meta, &note.body))?;
        self.notify_index(&meta.id);
        Ok(Note {
            meta,
            body: note.body.clone(),
            relative_path: rel,
            absolute_path: Some(abs.to_string_lossy().to_string()),
            encrypted: None,
        })
    }

    /// 按 id 读取笔记（不存在抛 NotFoundError）。
    pub fn read(&self, id: &str) -> Result<Note> {
        let abs = self.require_note_abs_path(id)?;
        let raw = std::fs::read_to_string(&abs)?;
        self.to_note(&abs, &raw, None)
    }

    /// 按 id 读取笔记并附带文件 mtime（乐观锁基准）。
    pub fn read_with_mtime(&self, id: &str) -> Result<NoteWithMtime> {
        let abs = self.require_note_abs_path(id)?;
        let (content, mtime) = read_with_mtime(&abs)?;
        let note = self.to_note(&abs, &content, None)?;
        Ok(NoteWithMtime { note, mtime })
    }

    /// 更新笔记（mtime 乐观锁）：base_mtime 与磁盘当前 mtime 不一致 → ConflictError。
    /// id / createdAt / type 不可变；tags / title / url / summary / favicon / custom / body 按 patch 覆盖。
    pub fn update(&self, id: &str, patch: &Note, base_mtime: u64) -> Result<Note> {
        let abs = self.require_note_abs_path(id)?;
        let (content, mtime) = read_with_mtime(&abs)?;
        if mtime != base_mtime {
            return Err(CoreError::Conflict { base: base_mtime, current: mtime });
        }
        let current = FrontmatterCodec::parse_full(&content)?;
        let merged = self.merge_patch(&current.meta, &patch.meta)?;
        // Rust 版约定：调用方传完整 Note，body 即新值（TS 版 patch.body !== undefined 才覆盖）。
        let body = patch.body.clone();
        atomic_write_str(&abs, &FrontmatterCodec::serialize(&merged, &body))?;
        self.notify_index(id);
        Ok(Note {
            meta: merged,
            body,
            relative_path: self.vault.note_rel_path(id)?,
            absolute_path: Some(abs.to_string_lossy().to_string()),
            encrypted: None,
        })
    }

    /// patch 合并：id/createdAt/type 不可变 + 可变字段覆盖 + 标题非空闸 + tags 清洗 + custom 严写闸。
    fn merge_patch(&self, current: &crate::types::FrontMatter, patch: &crate::types::FrontMatter) -> Result<crate::types::FrontMatter> {
        let mut merged = current.clone();
        if !patch.title.is_empty() {
            merged.title = patch.title.clone();
        }
        if !patch.tags.is_empty() {
            merged.tags = patch.tags.clone();
        }
        merged.url = patch.url.clone().or(current.url.clone());
        merged.summary = patch.summary.clone().or(current.summary.clone());
        merged.favicon = patch.favicon.clone().or(current.favicon.clone());
        merged.custom = patch.custom.clone().or(current.custom.clone());
        merged.updated_at = self.now_iso();
        merged.title = merged.title.trim().to_string();
        if merged.title.is_empty() {
            return Err(CoreError::Validation("笔记标题不能为空".into()));
        }
        merged.tags = FrontmatterCodec::sanitize_tags(&merged.tags);
        FrontmatterCodec::validate_custom(&merged.custom)?;
        Ok(merged)
    }

    /// 软删除笔记（可恢复）：.md 文件从 notes/ 移入 .trash/<id>.md，索引同步移除。
    pub fn delete(&self, id: &str) -> Result<()> {
        let abs = self.require_note_abs_path(id)?;
        let trash_rel = self.vault.trash_rel_path(id)?;
        let trash_abs = self.vault.resolve_safe(&trash_rel)?;
        std::fs::rename(&abs, &trash_abs)?;
        self.notify_index(id);
        Ok(())
    }

    /// 从回收站还原笔记：.trash/<id>.md 移回 notes/<id>.md，索引重建。
    pub fn restore(&self, id: &str) -> Result<Note> {
        self.vault.assert_note_id(id)?;
        let trash_rel = self.vault.trash_rel_path(id)?;
        let trash_abs = self.vault.resolve_safe(&trash_rel)?;
        if !file_exists(&trash_abs) {
            return Err(CoreError::NotFound(format!("回收站内不存在: {id}")));
        }
        let note_rel = self.vault.note_rel_path(id)?;
        let note_abs = self.vault.resolve_safe(&note_rel)?;
        if file_exists(&note_abs) {
            return Err(CoreError::Validation(format!("笔记已存在，无法还原: {id}")));
        }
        std::fs::rename(&trash_abs, &note_abs)?;
        self.notify_index(id);
        let raw = std::fs::read_to_string(&note_abs)?;
        self.to_note(&note_abs, &raw, Some(&note_rel))
    }

    /// 列出回收站笔记（按 updatedAt 倒序）。
    pub fn list_trash(&self) -> Result<Vec<Note>> {
        let files = self.vault.list_trash_files()?;
        let mut notes = Vec::new();
        for rel in files {
            let abs = self.vault.resolve_safe(&rel)?;
            if let Ok(raw) = std::fs::read_to_string(&abs) {
                if let Ok(note) = self.to_note(&abs, &raw, Some(&rel)) {
                    notes.push(note);
                }
            }
        }
        notes.sort_by(|a, b| b.meta.updated_at.cmp(&a.meta.updated_at));
        Ok(notes)
    }

    /// 列出全部笔记（按 updatedAt 倒序）。
    pub fn list_all(&self) -> Result<Vec<Note>> {
        let files = self.vault.list_note_files()?;
        let mut notes = Vec::new();
        for rel in files {
            let abs = self.vault.resolve_safe(&rel)?;
            if let Ok(raw) = std::fs::read_to_string(&abs) {
                if let Ok(note) = self.to_note(&abs, &raw, Some(&rel)) {
                    notes.push(note);
                }
            }
        }
        notes.sort_by(|a, b| b.meta.updated_at.cmp(&a.meta.updated_at));
        Ok(notes)
    }

    /// 按标签过滤。
    pub fn list_by_tag(&self, tag: &str) -> Result<Vec<Note>> {
        let all = self.list_all()?;
        Ok(all.into_iter().filter(|n| n.meta.tags.iter().any(|t| t == tag)).collect())
    }

    /// 按类型过滤。
    pub fn list_by_type(&self, note_type: NoteType) -> Result<Vec<Note>> {
        let all = self.list_all()?;
        Ok(all.into_iter().filter(|n| n.meta.note_type == note_type).collect())
    }

    /// 按 id 查相对路径。
    pub fn find_path_by_id(&self, id: &str) -> Result<String> {
        self.require_note_abs_path(id)?;
        self.vault.note_rel_path(id)
    }

    /// 解析笔记绝对路径并确认存在。
    fn require_note_abs_path(&self, id: &str) -> Result<PathBuf> {
        self.vault.assert_note_id(id)?;
        let rel = self.vault.note_rel_path(id)?;
        let abs = self.vault.resolve_safe(&rel)?;
        if !file_exists(&abs) {
            return Err(CoreError::NotFound(format!("笔记不存在: {id}")));
        }
        Ok(abs)
    }

    /// 原始文本 → Note 模型。
    fn to_note(&self, abs: &PathBuf, raw: &str, rel: Option<&str>) -> Result<Note> {
        let parsed = FrontmatterCodec::parse_full(raw)?;
        let relative_path = rel
            .map(|s| s.to_string())
            .unwrap_or(self.vault.note_rel_path(&parsed.meta.id)?);
        Ok(Note {
            meta: parsed.meta,
            body: parsed.body,
            relative_path,
            absolute_path: Some(abs.to_string_lossy().to_string()),
            encrypted: None,
        })
    }

    /// 索引刷新由应用层显式驱动（SearchService::reindex_doc）——NoteService 保持纯 CRUD，
    /// 避免 NoteService↔SearchService 的 Arc 循环引用。此方法保留为 no-op 占位。
    fn notify_index(&self, _id: &str) {}

    /// 由笔记相对路径提取归属笔记 id。
    pub fn note_id_from_note_rel(&self, note_rel: &str) -> Result<String> {
        note_id_from_note_rel(note_rel)
    }

    pub fn vault(&self) -> &VaultService {
        &self.vault
    }
}
