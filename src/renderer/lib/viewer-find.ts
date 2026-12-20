/**
 * C37 文内搜索匹配规划纯函数模块（50 迭代计划批次 1 T05，设计 1.8.1/D2）：零依赖、零 DOM、
 * 零 store——node 环境直接单测。DOM 遍历与 span 包裹留组件层（ViewerEditor 高亮重放），
 * lib 零 DOM 约定不破；本模块承担全部可测逻辑（T06/T10 定位复用的共享地基）。
 *
 * 匹配口径（D2 定夺）：大小写不敏感子串——toLowerCase 双侧归一 + indexOf 循环
 * （ItemList Highlighted 组件同款口径——该组件是搜索列表 <mark> 高亮的既有单一来源，
 * 本模块是正文高亮的对应物）；UTF-16 偏移口径（DOM 文本节点即 UTF-16 字符串，
 * indexOf 直接可用）；单文本节点独立匹配（跨内联元素边界不计，UNCLEAR-1）。
 */

/**
 * 单文本大小写不敏感子串匹配计划：返回 [start, end) UTF-16 偏移区间数组（文档序、
 * 连续命中不重叠——子串口径游标随命中推进）；空查询（trim 空）→ []。
 */
export function planTextMatches(text: string, query: string): Array<[number, number]> {
  const trimmed = query.trim();
  if (trimmed.length === 0) return [];
  const result: Array<[number, number]> = [];
  const lowerText = text.toLowerCase();
  const lowerQuery = trimmed.toLowerCase();
  let cursor = 0;
  let idx = lowerText.indexOf(lowerQuery, cursor);
  while (idx >= 0) {
    result.push([idx, idx + lowerQuery.length]);
    cursor = idx + lowerQuery.length;
    idx = lowerText.indexOf(lowerQuery, cursor);
  }
  return result;
}

/** 命中总数（planTextMatches 区间计数——ViewerEditor 重放与计数区共用口径） */
export function countTextMatches(text: string, query: string): number {
  return planTextMatches(text, query).length;
}

/**
 * 计数文案（定稿「3/17」形态）：total=0 → 「未找到匹配内容」；否则 「{current+1}/{total}」。
 * 空查询空串态在组件层达成（ViewerFindBar 对 trim 空查询渲染空串——纯函数二参签名
 * 按设计 1.8.1，不携查询信息；口径登记见 T05 提交偏差记录）。
 */
export function formatFindCount(current: number, total: number): string {
  if (total <= 0) return '未找到匹配内容';
  return `${current + 1}/${total}`;
}

/** 下一处流转（环绕；total=0 → 原值） */
export function nextCurrent(current: number, total: number): number {
  if (total <= 0) return current;
  return (current + 1) % total;
}

/** 上一处流转（环绕；total=0 → 原值；末位回绕到首位） */
export function prevCurrent(current: number, total: number): number {
  if (total <= 0) return current;
  return (current - 1 + total) % total;
}