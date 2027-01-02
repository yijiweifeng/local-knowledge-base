//! C88 智能相关笔记——零模型共现纯函数面（移植 Electron 版 src/shared/related-notes.ts）。
//!
//! 三维 + 加权评分 + top-N：shared-tag = |tags(A)∩tags(B)|×3/标签；shared-link =
//! |outLinkIds(A)∩outLinkIds(B)|×2/条（出链目标交集——「共链邻居的邻居」；单方向直链不构成本维度）；
//! token-overlap = |tokens(A)∩tokens(B)|×1/个（标题+正文 token 集去重）。
//! 候选剪枝：三维交集均空 → 零分不候选（不得呈虚假关联）。
//! 强度：维度数 ≥2 → strong；恰 1 且非 token-overlap → medium；仅 token-overlap → weak。
//! 排序 tie-break：score 降序 → updatedAt 降序 → id 字典序（确定性纪律——同输入恒同输出）。
//! top-N 缺省 RELATED_TOP_N=8（constants 单一来源）；limit 参数可覆盖。
//! 分词经注入（2-gram 口径单一来源 = core/search/tokenizer；调用方传 tokenize 函数）。

use std::collections::{HashMap, HashSet};

use serde::Serialize;

use crate::types::Note;
use crate::wiki_links::build_link_graph;

/// 相关项缺省 top-N（constants.ts RELATED_TOP_N 单一来源）。
pub const RELATED_TOP_N: usize = 8;

/// 单篇共现特征（build_related_index 产物）。
#[derive(Debug, Clone)]
pub struct NoteFeature {
    pub id: String,
    pub title: String,
    pub tags: Vec<String>,
    /// 解析成功出链目标 id 集（LinkGraph.outBySource 口径——仅出链）。
    pub out_link_ids: HashSet<String>,
    /// 标题+正文 token 集（注入分词，去重；标题与正文按各自 CJK run 切分不拼接）。
    pub tokens: HashSet<String>,
    pub updated_at: String,
}

/// 共现索引（全库一次构建）。
#[derive(Debug, Clone)]
pub struct RelatedIndex {
    pub features: HashMap<String, NoteFeature>,
    /// 构建时间（ISO 8601 UTC）。
    pub built_at: String,
}

/// 理由维度（EARS C88：共链/共标签/token 重叠维度标注）。
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum RelatedDimension {
    SharedLink,
    SharedTag,
    TokenOverlap,
}

/// 理由（可解释理由的「解释」本体——简体中文可读明细）。
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RelatedReason {
    pub dimension: RelatedDimension,
    /// 共标签名 / 共链 N 条 / 重叠 token 计数——渲染层展示口径转换数据源。
    pub detail: String,
}

/// 理由强度（EARS「孤立笔记 token 兜底须披露理由强度、不得呈虚假关联」）。
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum RelatedStrength {
    Strong,
    Medium,
    Weak,
}

/// top-N 单项（note:related 载荷元素；MCP get_related 同构复用）。
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RelatedItem {
    pub id: String,
    pub title: String,
    /// 三维加权和（shared-tag ×3 + shared-link ×2 + token-overlap ×1）。
    pub score: u32,
    pub strength: RelatedStrength,
    pub reasons: Vec<RelatedReason>,
}

/// 构建全库索引（内部 buildLinkGraph 一次；分词经注入）。
pub fn build_related_index(notes: &[Note], tokenize: &dyn Fn(&str) -> Vec<String>) -> RelatedIndex {
    let graph = build_link_graph(notes);
    let mut features: HashMap<String, NoteFeature> = HashMap::new();
    for note in notes {
        let id = note.meta.id.clone();
        let mut out_link_ids: HashSet<String> = HashSet::new();
        if let Some(links) = graph.out_by_source.get(&id) {
            for link in links {
                out_link_ids.insert(link.target_id.clone());
            }
        }
        // 标题与正文按各自 CJK run 切分后并入集合（去重——跨边界连续段不拼接）
        let mut tokens: HashSet<String> = tokenize(&note.meta.title).into_iter().collect();
        for token in tokenize(&note.body) {
            tokens.insert(token);
        }
        features.insert(
            id.clone(),
            NoteFeature {
                id,
                title: note.meta.title.clone(),
                tags: note.meta.tags.clone(),
                out_link_ids,
                tokens,
                updated_at: note.meta.updated_at.clone(),
            },
        );
    }
    RelatedIndex {
        features,
        built_at: chrono::Utc::now().to_rfc3339_opts(chrono::SecondsFormat::Millis, true),
    }
}

/// 对目标笔记评分排序，返回 top-N（limit 可覆盖缺省；目标不在索引 → 空数组不抛错）。
pub fn score_related(index: &RelatedIndex, target_id: &str, limit: Option<usize>) -> Vec<RelatedItem> {
    let target = match index.features.get(target_id) {
        Some(t) => t,
        None => return Vec::new(),
    };
    let mut scored: Vec<(RelatedItem, String)> = Vec::new();
    for feature in index.features.values() {
        if feature.id == target_id {
            continue; // 自身排除（含自指链接也不得入结果）
        }
        // ---- 三维交集（候选剪枝：三维均空 → 零分不候选）----
        let candidate_tags: HashSet<&String> = feature.tags.iter().collect();
        let shared_tags: Vec<String> = target.tags.iter().filter(|t| candidate_tags.contains(*t)).cloned().collect();
        let shared_links: Vec<String> = target.out_link_ids.iter().filter(|l| feature.out_link_ids.contains(*l)).cloned().collect();
        let overlap_tokens: Vec<String> = target.tokens.iter().filter(|t| feature.tokens.contains(*t)).cloned().collect();
        if shared_tags.is_empty() && shared_links.is_empty() && overlap_tokens.is_empty() {
            continue;
        }
        // ---- 加权评分（权重表逐格钉死：×3/×2/×1）----
        let score = (shared_tags.len() * 3 + shared_links.len() * 2 + overlap_tokens.len()) as u32;
        // 理由固定维度序（shared-tag → shared-link → token-overlap；各维至多一条）
        let mut reasons: Vec<RelatedReason> = Vec::new();
        if !shared_tags.is_empty() {
            reasons.push(RelatedReason {
                dimension: RelatedDimension::SharedTag,
                detail: format!("共标签：{}", shared_tags.join("、")),
            });
        }
        if !shared_links.is_empty() {
            reasons.push(RelatedReason {
                dimension: RelatedDimension::SharedLink,
                detail: format!("共引用 {} 篇笔记", shared_links.len()),
            });
        }
        if !overlap_tokens.is_empty() {
            reasons.push(RelatedReason {
                dimension: RelatedDimension::TokenOverlap,
                detail: format!("词面重叠 {} 处", overlap_tokens.len()),
            });
        }
        // 强度：≥2 维 strong；恰 1 维非重叠 medium；仅重叠 weak（兜底披露档）
        let strength = if reasons.len() >= 2 {
            RelatedStrength::Strong
        } else if reasons[0].dimension == RelatedDimension::TokenOverlap {
            RelatedStrength::Weak
        } else {
            RelatedStrength::Medium
        };
        scored.push((
            RelatedItem {
                id: feature.id.clone(),
                title: feature.title.clone(),
                score,
                strength,
                reasons,
            },
            feature.updated_at.clone(),
        ));
    }
    // ---- 三级 tie-break：score 降序 → updatedAt 降序 → id 字典序 ----
    scored.sort_by(|a, b| {
        b.0.score
            .cmp(&a.0.score)
            .then_with(|| b.1.cmp(&a.1))
            .then_with(|| a.0.id.cmp(&b.0.id))
    });
    scored
        .into_iter()
        .take(limit.unwrap_or(RELATED_TOP_N))
        .map(|(item, _)| item)
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::types::{FrontMatter, NoteType};

    fn note(id: &str, title: &str, tags: Vec<&str>, body: &str, updated: &str) -> Note {
        Note {
            meta: FrontMatter {
                id: id.into(),
                note_type: NoteType::Note,
                title: title.into(),
                tags: tags.into_iter().map(|t| t.into()).collect(),
                url: None,
                summary: None,
                favicon: None,
                created_at: updated.into(),
                updated_at: updated.into(),
                custom: None,
            },
            body: body.into(),
            relative_path: format!("notes/{id}.md"),
            absolute_path: None,
            encrypted: None,
        }
    }

    fn index_of(notes: &[Note]) -> RelatedIndex {
        build_related_index(notes, &|t: &str| crate::tokenizer::tokenize(t))
    }

    #[test]
    fn scoring_dimensions_strength_and_pruning() {
        let notes = vec![
            note("11111111-1111-1111-1111-111111111111", "甲", vec!["工作"], "见 [[乙]] alpha", "2027-01-01T00:00:00.000Z"),
            note("22222222-2222-2222-2222-222222222222", "乙", vec!["工作"], "beta alpha", "2027-01-02T00:00:00.000Z"),
            note("33333333-3333-3333-3333-333333333333", "丙", vec!["生活"], "omega zeta", "2027-01-03T00:00:00.000Z"),
        ];
        let index = index_of(&notes);
        let items = score_related(&index, "11111111-1111-1111-1111-111111111111", None);
        // 乙：共标签（工作）+ token 重叠（乙/alpha——[[乙]] 的 CJK run 切出「乙」独立 token）
        // → 2 维 strong；score = 1×3 + 0 + 2×1 = 5
        assert_eq!(items.len(), 1); // 丙三维均空不候选
        assert_eq!(items[0].id, "22222222-2222-2222-2222-222222222222");
        assert_eq!(items[0].score, 5);
        assert_eq!(items[0].strength, RelatedStrength::Strong);
        assert_eq!(items[0].reasons.len(), 2);
        assert_eq!(items[0].reasons[0].dimension, RelatedDimension::SharedTag);
        assert_eq!(items[0].reasons[0].detail, "共标签：工作");
        assert_eq!(items[0].reasons[1].dimension, RelatedDimension::TokenOverlap);
        assert_eq!(items[0].reasons[1].detail, "词面重叠 2 处");
    }

    #[test]
    fn weak_strength_for_token_only_and_self_exclusion() {
        let notes = vec![
            note("11111111-1111-1111-1111-111111111111", "甲", vec!["工作"], "alpha", "2027-01-01T00:00:00.000Z"),
            note("22222222-2222-2222-2222-222222222222", "乙", vec!["生活"], "alpha beta", "2027-01-02T00:00:00.000Z"),
        ];
        let index = index_of(&notes);
        let items = score_related(&index, "11111111-1111-1111-1111-111111111111", None);
        assert_eq!(items.len(), 1); // 自身排除
        assert_eq!(items[0].strength, RelatedStrength::Weak); // 仅 token-overlap
        assert_eq!(items[0].score, 1);
        // 目标不在索引 → 空数组不抛错
        assert!(score_related(&index, "ghost", None).is_empty());
    }

    #[test]
    fn tie_break_and_limit() {
        let notes = vec![
            note("11111111-1111-1111-1111-111111111111", "甲", vec![], "alpha", "2027-01-01T00:00:00.000Z"),
            note("22222222-2222-2222-2222-222222222222", "乙", vec![], "alpha", "2027-01-02T00:00:00.000Z"),
            note("33333333-3333-3333-3333-333333333333", "丙", vec![], "alpha", "2027-01-03T00:00:00.000Z"),
            note("44444444-4444-4444-4444-444444444444", "丁", vec![], "alpha", "2027-01-03T00:00:00.000Z"),
        ];
        let index = index_of(&notes);
        let items = score_related(&index, "11111111-1111-1111-1111-111111111111", None);
        // 同分（score=1）→ updatedAt 降序（丙/丁 01-03 在前，乙 01-02 次之）→ 同 updated 则 id 字典序升序（33333 < 44444）
        assert_eq!(items[0].id, "33333333-3333-3333-3333-333333333333");
        assert_eq!(items[1].id, "44444444-4444-4444-4444-444444444444");
        assert_eq!(items[2].id, "22222222-2222-2222-2222-222222222222");
        let limited = score_related(&index, "11111111-1111-1111-1111-111111111111", Some(1));
        assert_eq!(limited.len(), 1);
    }
}