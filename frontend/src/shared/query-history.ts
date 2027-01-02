/**
 * 搜索历史维护纯函数（0.13.0 批次 5-2 C47，设计 1.8.1）：零依赖、零 DOM、零 store——
 * node 环境直接单测。落位 shared/ 判定（UNCLEAR-8）：唯一强制口径消费方为 core
 * PrefsService.recordQuery（服务端与渲染层同源，recordRecent MRU+截断同款纪律）；
 * core 不得反向 import renderer 为硬约定——落 renderer/lib 将产生口径双实现。
 *
 * 口径（PRD 倾向项采纳 + 单测钉死）：
 * - trim 空串忽略：返回原数组引用（不产生新数组——空查询不写入语义的纯函数表达）；
 * - 去重 = trim 后大小写敏感比对（与标题匹配口径族一致）；新入置顶原样保留（trim 后形态）；
 * - 截断上限 QUERY_HISTORY_MAX（最近在前）；
 * - 返回新数组不可变（永不原地修改）。
 */
import { QUERY_HISTORY_MAX } from './constants';

/**
 * 历史维护：q trim 后入列（去重 + 置顶 + 截断）。
 * @param history 现有历史（MRU 序，最近在前）
 * @param q 本次搜索词（trim 空串 → 原数组引用直返，不写入）
 * @returns 新数组（不可变；空查询时返回原引用）
 */
export function pushQuery(history: string[], q: string): string[] {
  const trimmed = q.trim();
  if (trimmed.length === 0) return history; // 空串忽略：原数组引用直返
  // 去重（trim 后大小写敏感比对）→ 新入置顶原样保留 → 截断上限
  const next = [trimmed, ...history.filter((item) => item !== trimmed)];
  return next.slice(0, QUERY_HISTORY_MAX);
}

/**
 * 单项删除（0.14.0 批次 3 C61，设计 1.4.2）：q trim 后与历史项大小写敏感比对
 * （pushQuery 去重口径同款）；命中 → 返回剔除后的新数组（不可变）；不存在 →
 * 原数组引用直返（pushQuery 空写入先例同款 no-op）；trim 空 → no-op 原引用。
 * @param history 现有历史（MRU 序，最近在前）
 * @param q 待删除词（trim 后比对）
 * @returns 新数组（不可变；不存在或空查询时返回原引用）
 */
export function removeQuery(history: string[], q: string): string[] {
  const trimmed = q.trim();
  if (trimmed.length === 0) return history; // trim 空：no-op 原引用直返
  if (!history.includes(trimmed)) return history; // 不存在：原引用直返（零 IO 语义的纯函数表达）
  return history.filter((item) => item !== trimmed);
}