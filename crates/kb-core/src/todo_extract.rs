//! 待办提取：GFM 清单项（与 Electron 版 src/shared/todo-extract.ts 对齐）。
//! 围栏代码块内不提取；缩进折算为 indentLevel。

/// 单条待办项。
#[derive(Debug, Clone, serde::Serialize)]
pub struct TodoItem {
    #[serde(rename = "noteId")]
    pub note_id: String,
    pub text: String,
    pub checked: bool,
    #[serde(rename = "indentLevel")]
    pub indent_level: u32,
    #[serde(rename = "orderIndex")]
    pub order_index: u32,
}

/// 从笔记正文提取 GFM 清单项。
/// 格式：`- [ ] text` / `* [ ] text` / `- [x] text`（可带前导缩进）。
pub fn extract_todos(note_id: &str, body: &str) -> Vec<TodoItem> {
    let mut todos = Vec::new();
    let mut in_fence = false;
    let mut order = 0u32;
    for line in body.lines() {
        let trimmed = line.trim_start();
        // 围栏代码块检测（``` 或 ~~~）
        if trimmed.starts_with("```") || trimmed.starts_with("~~~") {
            in_fence = !in_fence;
            continue;
        }
        if in_fence {
            continue;
        }
        // 缩进折算（每 2 空格 = 1 级）
        let indent = line.len() - trimmed.len();
        let indent_level = (indent / 2) as u32;
        if let Some((text, checked)) = parse_task_line(trimmed) {
            todos.push(TodoItem {
                note_id: note_id.to_string(),
                text: text.trim().to_string(),
                checked,
                indent_level,
                order_index: order,
            });
            order += 1;
        }
    }
    todos
}

/// 解析 `- [ ]` / `* [x]` 前缀，返回 (剩余文本, checked)；非任务项返回 None。
fn parse_task_line(s: &str) -> Option<(String, bool)> {
    let mut chars = s.chars();
    let bullet = chars.next()?;
    if bullet != '-' && bullet != '*' {
        return None;
    }
    let rest: String = chars.collect();
    let rest = rest.trim_start();
    if !rest.starts_with('[') {
        return None;
    }
    let close = rest.find(']')?;
    let marker = &rest[1..close];
    if marker != " " && marker != "x" && marker != "X" {
        return None;
    }
    let checked = marker == "x" || marker == "X";
    Some((rest[close + 1..].to_string(), checked))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn extracts_tasks() {
        let body = "- [ ] 任务一\n- [x] 已完成\n普通文本\n  - [ ] 子任务";
        let todos = extract_todos("n1", body);
        assert_eq!(todos.len(), 3);
        assert_eq!(todos[0].text, "任务一");
        assert!(!todos[0].checked);
        assert!(todos[1].checked);
        assert_eq!(todos[2].indent_level, 1);
    }

    #[test]
    fn skips_fenced() {
        let body = "```\n- [ ] 围栏内\n```\n- [ ] 围栏外";
        let todos = extract_todos("n1", body);
        assert_eq!(todos.len(), 1);
        assert_eq!(todos[0].text, "围栏外");
    }
}
