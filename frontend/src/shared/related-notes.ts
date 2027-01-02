/**
 * C88 智能相关笔记——零模型共现纯函数模块（0.17.0 批次 1；system-design §4.1/§4.2 锁定；ADR-001 方案 B）。
 * 双端同源：main note:related IPC 与批 3 MCP get_related 同源消费（shared 纯函数零漂移——
 * wiki-links/search-syntax 迁移先例 C49/C66）。
 *
 * 算法口径（三维 + 加权评分 + top-N；权重表与强度/tie-break 逐格钉死于 related-notes.test.ts）：
 * - shared-tag = |tags(A) ∩ tags(B)| ×3/标签；shared-link = |outLinkIds(A) ∩ outLinkIds(B)| ×2/条
 *   （出链目标交集——「共链邻居的邻居」；单方向直链不构成本维度）；
 *   token-overlap = |tokens(A) ∩ tokens(B)| ×1/个（标题+正文 2-gram token 集，去重）。
 * - 候选剪枝：三维集合交集均空 → 零分不候选（不得呈虚假关联——EARS C88-③）。
 * - 强度：维度数 ≥2 → strong；恰 1 且非 token-overlap → medium；仅 token-overlap → weak
 *   （孤立笔记 token 兜底披露档——UI「文本相似（弱关联）」数据源，EARS C88-③）。
 * - 排序 tie-break：score 降序 → updatedAt 降序 → id 字典序（确定性排序纪律——§11 坑 #10 防线）。
 * - top-N 缺省 RELATED_TOP_N（constants.ts 单一来源）；limit 参数可覆盖缺省。
 *
 * 模块纪律（§4.1 硬约束；related-notes.test.ts 纯度用例逐条钉死）：
 * - 零 IO / 零 Electron / 零 DOM / 零 node: 内建（esbuild MCP bundle 可达性硬约束）；
 * - 零 core import（方向纪律——分词经 TokenizeFn 依赖倒置注入，2-gram 口径单一来源
 *   = core/search/tokenizer，调用方注入实例方法）；
 * - 纯函数零副作用：输入只读（深冻结输入不抛错）、同输入恒同输出（确定性——增量刷新零漂移）。
 *
 * 设计缺口最小补齐登记：NoteFeature 较 §4.1 签名表多 updatedAt 一字段——§4.2 tie-break
 * （updatedAt 降序）在 scoreRelated 阶段需要该数据源而签名表未携带，只增字段为最小补齐
 * （测试钉死断言面零破坏；批 3 MCP 消费面同构不受影响）。
 */
import { RELATED_TOP_N } from './constants';
import type { Note } from './types';
import { buildLinkGraph } from './wiki-links';

/** 分词器注入签名（依赖倒置——shared 不得 import core；调用方注入实例方法，2-gram 口径单一来源） */
export type TokenizeFn = (text: string) => string[];

/** 单篇共现特征（buildRelatedIndex 产物） */
export interface NoteFeature {
  id: string;
  title: string;
  /** 标签列表透传（共标签维度数据源——meta.tags 只读引用零拷贝） */
  tags: string[];
  /** 解析成功出链目标 id 集（LinkGraph.outBySource 口径——仅出链；单方向直链不反注入链侧） */
  outLinkIds: Set<string>;
  /** 标题+正文 token 集（注入分词 2-gram 口径，去重；标题与正文按各自 CJK run 切分不拼接） */
  tokens: Set<string>;
  /** 最后更新时间（tie-break 数据源——§4.2 排序口径；签名表缺口最小补齐只增字段，见文件头登记） */
  updatedAt: string;
}

/** 共现索引（全库一次构建；core 增量缓存服务属 §4.3 落位——本迭代任务范围外，缺口披露） */
export interface RelatedIndex {
  features: Map<string, NoteFeature>;
  /** 构建时间（ISO 8601 UTC） */
  builtAt: string;
}

/** 理由维度（EARS C88：共链/共标签/token 重叠维度标注） */
export type RelatedDimension = 'shared-link' | 'shared-tag' | 'token-overlap';

/** 理由（可解释理由的「解释」本体——简体中文可读明细） */
export interface RelatedReason {
  dimension: RelatedDimension;
  /** 简体中文可读明细（共标签名 / 共链 N 条 / 重叠 token 计数——渲染层展示口径转换数据源） */
  detail: string;
}

/** 理由强度（EARS「孤立笔记 token 兜底须披露理由强度、不得呈虚假关联」） */
export type RelatedStrength = 'strong' | 'medium' | 'weak';

/** top-N 单项（note:related 载荷元素；MCP get_related 同构复用——批 3） */
export interface RelatedItem {
  id: string;
  title: string;
  /** 三维加权和（shared-tag ×3 + shared-link ×2 + token-overlap ×1） */
  score: number;
  strength: RelatedStrength;
  reasons: RelatedReason[];
}

/** 构建全库索引（内部 buildLinkGraph 一次——单条目缓存同源复用；分词经注入） */
export function buildRelatedIndex(notes: Note[], tokenize: TokenizeFn): RelatedIndex {
  const graph = buildLinkGraph(notes);
  const features = new Map<string, NoteFeature>();
  for (const note of notes) {
    const id = note.meta.id;
    const links = graph.outBySource.get(id);
    const outLinkIds = new Set<string>();
    if (links !== undefined) {
      for (const link of links) outLinkIds.add(link.targetId);
    }
    // 标题与正文按各自 CJK run 切分后并入集合（去重——跨边界连续段不拼接）
    const tokens = new Set<string>(tokenize(note.meta.title));
    for (const token of tokenize(note.body)) tokens.add(token);
    features.set(id, {
      id,
      title: note.meta.title,
      tags: note.meta.tags,
      outLinkIds,
      tokens,
      updatedAt: note.meta.updatedAt
    });
  }
  return { features, builtAt: new Date().toISOString() };
}

/** 对目标笔记评分排序，返回 top-N（N 缺省 = RELATED_TOP_N；limit 可覆盖；目标不在索引 → 空数组不抛错） */
export function scoreRelated(index: RelatedIndex, targetId: string, limit?: number): RelatedItem[] {
  const target = index.features.get(targetId);
  if (target === undefined) return [];
  const scored: Array<{ item: RelatedItem; updatedAt: string }> = [];
  for (const feature of index.features.values()) {
    if (feature.id === targetId) continue; // 自身排除（含自指链接也不得入结果——DESIGN §4.2 架构纪律）
    // ---- 三维交集（候选剪枝：三维均空 → 零分不候选——不得呈虚假关联）----
    const candidateTags = new Set(feature.tags);
    const sharedTags: string[] = [];
    for (const tag of target.tags) {
      if (candidateTags.has(tag)) sharedTags.push(tag);
    }
    const sharedLinks: string[] = [];
    for (const linkId of target.outLinkIds) {
      if (feature.outLinkIds.has(linkId)) sharedLinks.push(linkId);
    }
    const overlapTokens: string[] = [];
    for (const token of target.tokens) {
      if (feature.tokens.has(token)) overlapTokens.push(token);
    }
    if (sharedTags.length === 0 && sharedLinks.length === 0 && overlapTokens.length === 0) continue;
    // ---- 加权评分（权重表 §4.2 逐格钉死：×3/×2/×1）----
    const score = sharedTags.length * 3 + sharedLinks.length * 2 + overlapTokens.length;
    // 理由固定维度序（shared-tag → shared-link → token-overlap——§4.2 表序；各维至多一条）
    const reasons: RelatedReason[] = [];
    if (sharedTags.length > 0) reasons.push({ dimension: 'shared-tag', detail: `共标签：${sharedTags.join('、')}` });
    if (sharedLinks.length > 0) reasons.push({ dimension: 'shared-link', detail: `共引用 ${sharedLinks.length} 篇笔记` });
    if (overlapTokens.length > 0) reasons.push({ dimension: 'token-overlap', detail: `词面重叠 ${overlapTokens.length} 处` });
    // 强度判定：≥2 维 strong；恰 1 维非重叠 medium；仅重叠 weak（EARS ③ 兜底披露档）
    const strength: RelatedStrength =
      reasons.length >= 2 ? 'strong' : reasons[0].dimension === 'token-overlap' ? 'weak' : 'medium';
    scored.push({
      item: { id: feature.id, title: feature.title, score, strength, reasons },
      updatedAt: feature.updatedAt
    });
  }
  // ---- 三级 tie-break：score 降序 → updatedAt 降序 → id 字典序（确定性纪律——同输入恒同输出）----
  scored.sort((a, b) => {
    if (a.item.score !== b.item.score) return b.item.score - a.item.score;
    if (a.updatedAt !== b.updatedAt) return a.updatedAt < b.updatedAt ? 1 : -1;
    if (a.item.id === b.item.id) return 0;
    return a.item.id < b.item.id ? -1 : 1;
  });
  return scored.slice(0, Math.max(0, limit ?? RELATED_TOP_N)).map((entry) => entry.item);
}