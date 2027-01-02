//! TagGovernanceService（移植 Electron 版 src/core/tag-governance-service.ts）：标签重命名与合并治理。
//! rename/merge 共用 govern 序列：list_all 活跃区全量 → 受影响集（tags 含 source）→ 私有串行循环
//! 逐篇 read_with_mtime fresh 重算 → update（body 传 fresh.body → 零快照噪音）；三重兜底同
//! RenameRefsService（串行不中断 / mtime 乐观锁 / busy 单任务锁）。
//! 同源合并语义：rename 时 target 已存在 → 自动转 merge（compute_next_tags 替换+去重天然同构）。

use std::sync::atomic::{AtomicBool, Ordering};

use serde::Serialize;

use crate::error::{CoreError, Result};
use crate::frontmatter::FrontmatterCodec;
use crate::note_service::NoteService;

/// 新标签集纯函数：source 原位替换为 target（保序）；规范化沿用 sanitize_tags 口径；
/// 无变化 → None（调用方计 skip 不计 fail）。
pub fn compute_next_tags(tags: &[String], source: &str, target: &str) -> Option<Vec<String>> {
    let source_tag = source.trim();
    let target_tag = target.trim();
    let mapped: Vec<String> = tags
        .iter()
        .map(|t| if t.trim() == source_tag { target_tag.to_string() } else { t.clone() })
        .collect();
    let next = FrontmatterCodec::sanitize_tags(&mapped);
    let current = FrontmatterCodec::sanitize_tags(tags);
    if next == current {
        None
    } else {
        Some(next)
    }
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TagGovernResult {
    pub success_count: usize,
    pub fail_count: usize,
    pub issues: Vec<TagGovernIssue>,
}

#[derive(Debug, Clone, Serialize)]
pub struct TagGovernIssue {
    pub id: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub title: Option<String>,
    pub message: String,
}

pub struct TagGovernanceService {
    notes: std::sync::Arc<NoteService>,
    busy: AtomicBool,
}

impl TagGovernanceService {
    pub fn new(notes: std::sync::Arc<NoteService>) -> Self {
        Self { notes, busy: AtomicBool::new(false) }
    }

    /// 重命名：source → target 原位替换（target 已存在自动转合并语义——compute_next_tags 同构）。
    pub fn rename(&self, source: &str, target: &str) -> Result<TagGovernResult> {
        self.govern(source, target)
    }

    /// 合并：source 在每篇中被 target 替换（已含 target 者仅移除 source——去重）。
    pub fn merge(&self, source: &str, target: &str) -> Result<TagGovernResult> {
        self.govern(source, target)
    }

    /// 入参校验 + 单任务锁 + govern 执行序列（rename/merge 共用）。
    fn govern(&self, source: &str, target: &str) -> Result<TagGovernResult> {
        let source = source.trim();
        let target = target.trim();
        if source.is_empty() {
            return Err(CoreError::Validation("源标签不能为空".into()));
        }
        if target.is_empty() {
            return Err(CoreError::Validation("目标标签不能为空".into()));
        }
        if source == target {
            return Err(CoreError::Validation("源标签与目标标签不能相同".into()));
        }
        if self.busy.swap(true, Ordering::SeqCst) {
            return Err(CoreError::Validation("已有标签治理任务进行中".into()));
        }
        let mut result = TagGovernResult { success_count: 0, fail_count: 0, issues: Vec::new() };
        let all = self.notes.list_all()?;
        for note in all.iter().filter(|n| n.meta.tags.iter().any(|t| t.trim() == source)) {
            let id = note.meta.id.clone();
            let title = if note.meta.title.is_empty() { None } else { Some(note.meta.title.clone()) };
            match self.notes.read_with_mtime(&id) {
                Ok(fresh) => {
                    match compute_next_tags(&fresh.note.meta.tags, source, target) {
                        None => continue, // 规范化后无变化（并发已改）：计 skip 不计 fail
                        Some(next_tags) => {
                            // 只改 tags 字段：body 传 fresh.body → historyHook 去重规则②零快照噪音
                            let mut patch = fresh.note.clone();
                            patch.meta.tags = next_tags;
                            match self.notes.update(&id, &patch, fresh.mtime) {
                                Ok(_) => result.success_count += 1,
                                Err(e) => {
                                    result.fail_count += 1;
                                    result.issues.push(TagGovernIssue {
                                        id: id.clone(),
                                        title: title.clone(),
                                        message: e.to_string(),
                                    });
                                }
                            }
                        }
                    }
                }
                Err(e) => {
                    result.fail_count += 1;
                    result.issues.push(TagGovernIssue {
                        id: id.clone(),
                        title: title.clone(),
                        message: e.to_string(),
                    });
                }
            }
        }
        self.busy.store(false, Ordering::SeqCst);
        Ok(result)
    }
}