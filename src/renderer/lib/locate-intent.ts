/**
 * C38 定位意图状态机纯函数模块（50 迭代计划批次 1 T06，设计 1.9/D2）：零依赖、零 DOM、零 store——
 * node 环境直接单测。store `locateIntent` 会话态的时机语义单一来源。
 *
 * OQ9 代理裁定（高亮保持口径）：consume → 保留（高亮持续至切换笔记或发起新搜索，无定时器淡出
 * ——克制且实现最简、无竞态）；switchNote/newSearch/degrade → 清除。watcher 正文变化后命中消失
 * 同走 degrade（降级为正常打开）。
 */

/** 定位意图（搜索命中行点击/待办行点击携带的查询词；trim 后非空才成立） */
export interface LocateIntent {
  query: string;
}

/**
 * 创建定位意图：trim 后空 → null（空查询不产生定位意图——普通打开口径零回归）。
 */
export function createLocateIntent(query: string): LocateIntent | null {
  const trimmed = query.trim();
  if (trimmed.length === 0) return null;
  return { query: trimmed };
}

/** 意图事件（时机语义四态）：consume=消费保留 / switchNote=切换笔记 / newSearch=新搜索 / degrade=零命中降级 */
export type LocateEvent = 'consume' | 'switchNote' | 'newSearch' | 'degrade';

/**
 * 意图归约（时机语义单一来源，OQ9）：consume → 保留原意图（同引用）；
 * switchNote/newSearch/degrade → 清除（null）。null 输入任何事件 → null（null 安全）。
 */
export function reduceLocateIntent(intent: LocateIntent | null, event: LocateEvent): LocateIntent | null {
  if (intent === null) return null;
  return event === 'consume' ? intent : null;
}