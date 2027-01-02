//! TagService：标签计数（与 Electron 版 src/core/tag-service.ts 对齐）。

use std::collections::BTreeMap;

use crate::error::Result;
use crate::note_service::NoteService;

pub struct TagService {
    notes: std::sync::Arc<NoteService>,
}

impl TagService {
    pub fn new(notes: std::sync::Arc<NoteService>) -> Self {
        Self { notes }
    }

    /// 按标签计数（BTreeMap 保证标签字典序）。
    pub fn count_by_tag(&self) -> Result<BTreeMap<String, u32>> {
        let notes = self.notes.list_all()?;
        let mut counter: BTreeMap<String, u32> = BTreeMap::new();
        for note in &notes {
            for tag in &note.meta.tags {
                *counter.entry(tag.clone()).or_insert(0) += 1;
            }
        }
        Ok(counter)
    }
}
