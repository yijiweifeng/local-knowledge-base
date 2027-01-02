//! NoteService：笔记 CRUD（原子写 + mtime 乐观锁）。
//! 与 Electron 版 src/core/note-service.ts 对齐。应用与 MCP 双入口共用本服务。

use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::{Arc, Mutex};

use crate::error::{CoreError, Result};
use crate::frontmatter::FrontmatterCodec;
use crate::note_crypto::{decrypt_note, encrypt_note, is_encrypted_file};
use crate::safe_fs::{atomic_write_str, file_exists, mtime_ms, read_with_mtime};
use crate::types::{FrontMatter, Note, NoteType};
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
    pub mtime: u64, // Unix 毫秒（与 IPC 契约 mtimeMs 同单位）
}

pub struct NoteService {
    vault: VaultService,
    /// C106 会话密钥库（noteId → passphrase 明文口令；应用层注入——MCP 进程不注入天然不可达）。
    key_store: Option<Arc<Mutex<HashMap<String, String>>>>,
}

impl NoteService {
    pub fn new(vault: VaultService) -> Self {
        Self { vault, key_store: None }
    }

    /// 注入会话密钥库（C106：encrypt/decrypt/unlock 面注册；read 透明解密依赖）。
    pub fn with_key_store(vault: VaultService, key_store: Arc<Mutex<HashMap<String, String>>>) -> Self {
        Self { vault, key_store: Some(key_store) }
    }

    /// 会话密钥查询（缺失 = EncryptedNoteError 同口径 Validation——UI 路由解锁浮层）。
    fn lookup_key(&self, id: &str) -> Result<String> {
        self.key_store
            .as_ref()
            .and_then(|store| store.lock().ok().and_then(|s| s.get(id).cloned()))
            .ok_or_else(|| CoreError::Validation("笔记已加密，密文对外部工具不可读".into()))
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

    /// 按 id 读取笔记（不存在抛 NotFoundError）。C106 read 面钩子：密文 + 会话密钥在 = 透明解密。
    pub fn read(&self, id: &str) -> Result<Note> {
        let abs = self.require_note_abs_path(id)?;
        let raw = std::fs::read_to_string(&abs)?;
        self.to_note_with_crypto(id, &abs, &raw, None)
    }

    /// 按 id 读取笔记并附带文件 mtime（乐观锁基准；C106 read 面钩子同源）。
    pub fn read_with_mtime(&self, id: &str) -> Result<NoteWithMtime> {
        let abs = self.require_note_abs_path(id)?;
        let (content, mtime) = read_with_mtime(&abs)?;
        let note = self.to_note_with_crypto(id, &abs, &content, None)?;
        Ok(NoteWithMtime { note, mtime })
    }

    /// C106 read 面钩子（§5.4）：哨兵判定 → 命中 + 会话密钥在 = 透明解密（encrypted:true 携带）；
    /// 密钥缺 = Validation「笔记已加密，密文对外部工具不可读」。未命中 = 既有 to_note 链零变更。
    fn to_note_with_crypto(&self, id: &str, abs: &PathBuf, raw: &str, rel: Option<&str>) -> Result<Note> {
        if !is_encrypted_file(raw) {
            return self.to_note(abs, raw, rel);
        }
        let passphrase = self.lookup_key(id)?;
        let note = self.to_note(abs, &decrypt_note(raw, &passphrase)?, rel)?;
        Ok(Note { encrypted: Some(true), ..note })
    }

    /// 更新笔记（mtime 乐观锁）：base_mtime 与磁盘当前 mtime 不一致 → ConflictError。
    /// id / createdAt / type 不可变；tags / title / url / summary / favicon / custom / body 按 patch 覆盖。
    pub fn update(&self, id: &str, patch: &Note, base_mtime: u64) -> Result<Note> {
        self.update_with_options(id, patch, base_mtime, &WriteOptions::default())
    }

    /// 带选项更新（思源同步拉取覆盖用）：preserve_updated_at = 以 patch.meta.updatedAt 为准，
    /// 不用本机时钟刷新（P0-17：本地 updatedAt 镜像思源 updated）。
    pub fn update_with_options(&self, id: &str, patch: &Note, base_mtime: u64, options: &WriteOptions) -> Result<Note> {
        let abs = self.require_note_abs_path(id)?;
        let (content, mtime) = read_with_mtime(&abs)?;
        if mtime != base_mtime {
            return Err(CoreError::Conflict { base: base_mtime, current: mtime });
        }
        // C106 update 面再加密链：密文态 → 解密合并再加密（密钥缺 = 锁定态零写，解锁前置）
        if is_encrypted_file(&content) {
            return self.update_encrypted(id, &abs, &content, patch, options);
        }
        let current = FrontmatterCodec::parse_full(&content)?;
        let mut merged = self.merge_patch(&current.meta, &patch.meta)?;
        if options.preserve_updated_at && !patch.meta.updated_at.is_empty() {
            merged.updated_at = patch.meta.updated_at.clone();
        }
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

    /// 同步覆盖前的快照入回收站（S1 / siyuan-engine snapshotToTrash 移植）：
    /// 以新 UUID 命名的副本写 .trash/<新id>.md（标题追加「（label）」），原笔记不动；
    /// 副本可经界面还原（回收站按文件名 id 还原，必须用新 ID 命名）。
    pub fn snapshot_to_trash(&self, note: &Note, label: &str) -> Result<Note> {
        let snapshot_id = uuid::Uuid::new_v4().to_string();
        let mut meta = note.meta.clone();
        meta.id = snapshot_id.clone();
        meta.title = format!("{}（{label}）", note.meta.title);
        let rel = self.vault.trash_rel_path(&snapshot_id)?;
        let abs = self.vault.resolve_safe(&rel)?;
        atomic_write_str(&abs, &FrontmatterCodec::serialize(&meta, &note.body))?;
        Ok(Note {
            meta,
            body: note.body.clone(),
            relative_path: rel,
            absolute_path: Some(abs.to_string_lossy().to_string()),
            encrypted: None,
        })
    }

    /// C106 update 面再加密链（§5.4）：解密当前态（会话密钥 = 注册时校验过）→ 明文 patch 合并
    /// （merge_patch 单一来源）→ 序列化 → encrypt_note 再加密 → 原子写（写入纪律全量沿用）。
    fn update_encrypted(&self, id: &str, abs: &PathBuf, cipher: &str, patch: &Note, options: &WriteOptions) -> Result<Note> {
        let passphrase = self.lookup_key(id)?;
        let current = FrontmatterCodec::parse_full(&decrypt_note(cipher, &passphrase)?)?;
        let mut merged = self.merge_patch(&current.meta, &patch.meta)?;
        if options.preserve_updated_at && !patch.meta.updated_at.is_empty() {
            merged.updated_at = patch.meta.updated_at.clone();
        }
        let body = patch.body.clone();
        let plain = FrontmatterCodec::serialize(&merged, &body);
        let encrypted = encrypt_note(&plain, &passphrase)?;
        atomic_write_str(abs, &encrypted.file_content)?;
        self.notify_index(id);
        Ok(Note {
            meta: merged,
            body,
            relative_path: self.vault.note_rel_path(id)?,
            absolute_path: Some(abs.to_string_lossy().to_string()),
            encrypted: Some(true),
        })
    }

    /// C106 listAll/listTrash 占位面（§5.4）：密文行零 front-matter 解析触达——标题「加密笔记」/
    /// body 空/type 缺省 note/createdAt=updatedAt = mtime 派生 ISO（密文内真时间戳不可读诚实登记）。
    fn encrypted_placeholder(&self, abs: &PathBuf, rel: &str) -> Result<Note> {
        let id = note_id_from_note_rel(rel)?;
        let mtime = mtime_ms(abs)?;
        let iso = chrono::DateTime::from_timestamp_millis(mtime as i64)
            .map(|dt| dt.to_rfc3339_opts(chrono::SecondsFormat::Millis, true))
            .unwrap_or_else(|| self.now_iso());
        Ok(Note {
            meta: FrontMatter {
                id,
                note_type: NoteType::Note,
                title: "加密笔记".into(),
                tags: Vec::new(),
                url: None,
                summary: None,
                favicon: None,
                created_at: iso.clone(),
                updated_at: iso,
                custom: None,
            },
            body: String::new(),
            relative_path: rel.to_string(),
            absolute_path: Some(abs.to_string_lossy().to_string()),
            encrypted: Some(true),
        })
    }

    /// patch 合并：id/createdAt/type 不可变 + 可变字段覆盖 + 标题非空闸 + tags 清洗 + custom 严写闸。
    fn merge_patch(&self, current: &crate::types::FrontMatter, patch: &crate::types::FrontMatter) -> Result<crate::types::FrontMatter> {
        let mut merged = current.clone();
        if !patch.title.is_empty() {
            merged.title = patch.title.clone();
        }
        // tags 覆盖语义对齐 Electron pickMutableMeta（tags !== undefined → 覆盖）。Rust Vec 恒 present，
        // 空数组 = 显式清空——批量移除全部标签、还原空标签快照、UI 清空标签均依赖此语义；
        // 全部调用方均先 clone 完整笔记再改（rename_refs/link_service/tag_governance）或显式置值（bulk/history），
        // 无「默认空 tags 意图不动」的调用方面。
        merged.tags = patch.tags.clone();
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
        self.to_note_with_crypto(id, &note_abs, &raw, Some(&note_rel))
    }

    /// 列出回收站笔记（按 updatedAt 倒序）。
    pub fn list_trash(&self) -> Result<Vec<Note>> {
        let files = self.vault.list_trash_files()?;
        let mut notes = Vec::new();
        for rel in files {
            let abs = self.vault.resolve_safe(&rel)?;
            if let Ok(raw) = std::fs::read_to_string(&abs) {
                // C106 哨兵先判——加密行占位面零解析触达
                if is_encrypted_file(&raw) {
                    if let Ok(note) = self.encrypted_placeholder(&abs, &rel) {
                        notes.push(note);
                    }
                    continue;
                }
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
                // C106 哨兵先判——加密行占位面零解析触达
                if is_encrypted_file(&raw) {
                    if let Ok(note) = self.encrypted_placeholder(&abs, &rel) {
                        notes.push(note);
                    }
                    continue;
                }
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
