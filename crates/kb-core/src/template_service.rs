//! TemplateService（移植 Electron 版 src/core/template-service.ts）：<kbRoot>/.kbmeta/templates/*.md。
//! 口径：目录缺失 → 空列表；只收 *.md；单文件读失败跳过；list 携带 body；create 清洗名 →
//! 同名冲突检查（overwrite !== true 时存在即 Conflict）→ 原子写。
//! 偏差登记：list 排序 Electron 侧 localeCompare('zh-CN')（拼音序），Rust 侧码点序——
//! 模板列表 UI 序差异，非字节契约面（front-matter 字节级兼容纪律不涉 .kbmeta 列表序）。

use std::path::PathBuf;

use serde::Serialize;

use crate::error::{CoreError, Result};
use crate::safe_fs::atomic_write_str;
use crate::template_name::sanitize_template_name;

/// 模板条目（list/create 返回形——name 不含扩展名）。
#[derive(Debug, Clone, Serialize)]
pub struct TemplateEntry {
    pub name: String,
    pub bytes: usize,
    pub body: String,
}

pub struct TemplateService {
    templates_dir: PathBuf,
}

impl TemplateService {
    pub fn new(kb_root: &str) -> Self {
        Self { templates_dir: PathBuf::from(kb_root).join(".kbmeta").join("templates") }
    }

    /// 自定义模板列表（文件名升序；目录缺失/不可读 → 空列表；坏文件跳过不阻断）。
    pub fn list(&self) -> Result<Vec<TemplateEntry>> {
        let mut names: Vec<String> = Vec::new();
        let entries = match std::fs::read_dir(&self.templates_dir) {
            Ok(rd) => rd,
            Err(_) => return Ok(Vec::new()), // 目录缺失/不可读：空态（静默降级）
        };
        for entry in entries.flatten() {
            let name = entry.file_name().to_string_lossy().to_string();
            if entry.path().is_file() && name.to_lowercase().ends_with(".md") {
                names.push(name);
            }
        }
        names.sort();
        let mut out = Vec::new();
        for name in names {
            let abs = self.templates_dir.join(&name);
            match std::fs::read_to_string(&abs) {
                Ok(body) => out.push(TemplateEntry {
                    name: name[..name.len() - 3].to_string(),
                    bytes: body.len(),
                    body,
                }),
                Err(_) => continue, // 单文件读失败：跳过（容错惯例）
            }
        }
        Ok(out)
    }

    /// 创建模板：清洗名 → 同名冲突检查（overwrite !== true 时存在即 Conflict）→ 原子写。
    pub fn create(&self, name: &str, content: &str, overwrite: bool) -> Result<TemplateEntry> {
        let clean = sanitize_template_name(name).map_err(CoreError::Validation)?;
        let file = self.templates_dir.join(format!("{clean}.md"));
        if !overwrite && file.exists() {
            return Err(CoreError::ConflictMessage(format!("已存在同名模板：{clean}，确认覆盖？")));
        }
        std::fs::create_dir_all(&self.templates_dir)?;
        atomic_write_str(&file, content)?;
        Ok(TemplateEntry { name: clean, bytes: content.len(), body: content.to_string() })
    }
}