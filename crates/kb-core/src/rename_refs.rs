//! RenameRefsService（移植 Electron 版 src/core/rename-refs-service.ts）：笔记重命名引用批量同步。
//! 三重兜底：私有串行循环（单条失败计 issues 简体中文不中断）；mtime 乐观锁（逐篇 read_with_mtime
//! fresh 改写，外部改动 → Conflict 计 issues 不中断）；busy 单任务锁（占用中发起 → Validation 中文）。
//! 零侵入：只改被引用笔记 body 中的链接字面（标题已由渲染层先存——update 传 fresh 原样 meta）。

use std::sync::atomic::{AtomicBool, Ordering};

use serde::Serialize;

use crate::error::{CoreError, Result};
use crate::note_service::NoteService;
use crate::wiki_refs::rewrite_wiki_title_refs;

/// 批量结果（successCount/failCount/issues 简体中文——TagGovernResult 同族形）。
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RenameRefsResult {
    pub success_count: usize,
    pub fail_count: usize,
    pub issues: Vec<RenameRefsIssue>,
}

#[derive(Debug, Clone, Serialize)]
pub struct RenameRefsIssue {
    pub id: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub title: Option<String>,
    pub message: String,
}

pub struct RenameRefsService {
    notes: std::sync::Arc<NoteService>,
    busy: AtomicBool,
}

impl RenameRefsService {
    pub fn new(notes: std::sync::Arc<NoteService>) -> Self {
        Self { notes, busy: AtomicBool::new(false) }
    }

    /// 批量改写引用：ids 空 → {0,0,[]}；old/new trim 后空或相同 → Validation；busy 占用 → Validation；
    /// 串行逐篇 fresh 改写（replaced=0 → 计 skip 不计 fail）；异常计 fail + issues 不中断。
    pub fn rewrite(&self, ids: &[String], old_title: &str, new_title: &str) -> Result<RenameRefsResult> {
        let old_title = old_title.trim();
        let new_title = new_title.trim();
        if old_title.is_empty() || new_title.is_empty() {
            return Err(CoreError::Validation("旧标题与新标题不能为空".into()));
        }
        if old_title == new_title {
            return Err(CoreError::Validation("旧标题与新标题不能相同".into()));
        }
        if self.busy.swap(true, Ordering::SeqCst) {
            return Err(CoreError::Validation("已有引用同步任务进行中".into()));
        }
        let mut result = RenameRefsResult { success_count: 0, fail_count: 0, issues: Vec::new() };
        for id in ids.iter().filter(|i| !i.is_empty()) {
            match self.notes.read_with_mtime(id) {
                Ok(fresh) => {
                    let (rewritten, replaced) =
                        rewrite_wiki_title_refs(&fresh.note.body, old_title, new_title);
                    if replaced == 0 {
                        continue; // 并发已改：计 skip 不计 fail
                    }
                    let mut patch = fresh.note.clone();
                    patch.body = rewritten;
                    match self.notes.update(id, &patch, fresh.mtime) {
                        Ok(_) => result.success_count += 1,
                        Err(e) => {
                            result.fail_count += 1;
                            result.issues.push(RenameRefsIssue {
                                id: id.clone(),
                                title: self.title_of(id),
                                message: e.to_string(),
                            });
                        }
                    }
                }
                Err(e) => {
                    result.fail_count += 1;
                    result.issues.push(RenameRefsIssue {
                        id: id.clone(),
                        title: self.title_of(id),
                        message: e.to_string(),
                    });
                }
            }
        }
        self.busy.store(false, Ordering::SeqCst);
        Ok(result)
    }

    /// 标题尽力补全（读取失败时省略——渲染层面板可显示 id）。
    fn title_of(&self, id: &str) -> Option<String> {
        self.notes.read(id).ok().map(|n| n.meta.title).filter(|t| !t.is_empty())
    }
}