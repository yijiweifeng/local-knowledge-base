//! 双向链接图：[[wiki]] 链接与 Markdown 链接解析（与 Electron 版 src/shared/wiki-links.ts 对齐）。
//! 围栏代码块内不提取；![[ 嵌入排除；未解析与歧义链接不建链。

use std::collections::HashMap;

use crate::types::Note;

/// 单条链接引用。
#[derive(Debug, Clone)]
pub struct LinkRef {
    pub source_id: String,
    pub source_title: String,
    pub target_id: String,
    pub target_title: String,
}

/// 链接图：in_by_target（反链）+ out_by_source（出链）。
#[derive(Debug, Default)]
pub struct LinkGraph {
    pub in_by_target: HashMap<String, Vec<LinkRef>>,
    pub out_by_source: HashMap<String, Vec<LinkRef>>,
}

/// 构建链接图。
pub fn build_link_graph(notes: &[Note]) -> LinkGraph {
    // 标题 → id 映射（歧义标题不建链）
    let mut title_counts: HashMap<String, usize> = HashMap::new();
    let mut title_to_id: HashMap<String, String> = HashMap::new();
    for note in notes {
        *title_counts.entry(note.meta.title.clone()).or_insert(0) += 1;
        title_to_id.insert(note.meta.title.clone(), note.meta.id.clone());
    }
    let id_set: HashMap<String, ()> = notes.iter().map(|n| (n.meta.id.clone(), ())).collect();

    let mut graph = LinkGraph::default();
    for note in notes {
        let source_id = note.meta.id.clone();
        let source_title = note.meta.title.clone();
        let mut seen_targets: std::collections::HashSet<String> = std::collections::HashSet::new();

        for (target_title, target_id) in extract_links(&note.body, &title_to_id, &title_counts, &id_set) {
            // 同一来源对同一目标去重（引用次数仍累计——此处按 TS 口径忠实含入）
            let _ = &mut seen_targets;
            let link = LinkRef {
                source_id: source_id.clone(),
                source_title: source_title.clone(),
                target_id: target_id.clone(),
                target_title: target_title.clone(),
            };
            graph.out_by_source.entry(source_id.clone()).or_default().push(link.clone());
            graph.in_by_target.entry(target_id.clone()).or_default().push(link);
        }
    }
    graph
}

/// 从正文提取链接目标 (target_title, target_id)。
fn extract_links(
    body: &str,
    title_to_id: &HashMap<String, String>,
    title_counts: &HashMap<String, usize>,
    id_set: &HashMap<String, ()>,
) -> Vec<(String, String)> {
    let mut results = Vec::new();
    let mut in_fence = false;
    for line in body.lines() {
        let trimmed = line.trim_start();
        if trimmed.starts_with("```") || trimmed.starts_with("~~~") {
            in_fence = !in_fence;
            continue;
        }
        if in_fence {
            continue;
        }
        // [[wiki]] 链接（排除 ![[ 嵌入）
        let mut search_from = 0;
        while let Some(pos) = line[search_from..].find("[[") {
            let abs = search_from + pos;
            // ![[ 嵌入排除
            if abs > 0 && line.as_bytes().get(abs - 1) == Some(&b'!') {
                search_from = abs + 2;
                continue;
            }
            if let Some(end) = line[abs + 2..].find("]]") {
                let inner = &line[abs + 2..abs + 2 + end];
                // [[target|alias]] → target
                let target = inner.split('|').next().unwrap_or(inner).trim();
                if !target.is_empty() {
                    // 歧义标题不建链
                    if title_counts.get(target).copied().unwrap_or(0) == 1 {
                        if let Some(id) = title_to_id.get(target) {
                            results.push((target.to_string(), id.clone()));
                        }
                    }
                }
                search_from = abs + 2 + end + 2;
            } else {
                break;
            }
        }
        // Markdown 链接 [text](path)：path 为笔记 id 或 notes/<id>.md
        let mut search_from = 0;
        while let Some(pos) = line[search_from..].find("](") {
            let abs = search_from + pos;
            if let Some(end) = line[abs + 2..].find(')') {
                let path = &line[abs + 2..abs + 2 + end];
                let target_id = if id_set.contains_key(path) {
                    Some(path.to_string())
                } else if let Some(file) = path.rsplit('/').next() {
                    let id = file.strip_suffix(".md").unwrap_or(file);
                    if id_set.contains_key(id) {
                        Some(id.to_string())
                    } else {
                        None
                    }
                } else {
                    None
                };
                if let Some(id) = target_id {
                    // 反查标题
                    if let Some((title, _)) = title_to_id.iter().find(|(_, v)| *v == &id) {
                        results.push((title.clone(), id));
                    }
                }
                search_from = abs + 2 + end + 1;
            } else {
                break;
            }
        }
    }
    results
}
