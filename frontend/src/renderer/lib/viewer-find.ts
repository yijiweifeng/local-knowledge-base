/**
 * C37 文内搜索匹配规划纯函数模块（50 迭代计划批次 1 T05，设计 1.8.1/D2）：零依赖、零 DOM、
 * 零 store——node 环境直接单测。DOM 遍历与 span 包裹留组件层（ViewerEditor 高亮重放），
 * lib 零 DOM 约定不破；本模块承担全部可测逻辑（T06/T10 定位复用的共享地基）。
 *
 * 匹配口径（D2 定夺）：大小写不敏感子串——toLowerCase 双侧归一 + indexOf 循环
 * （ItemList Highlighted 组件同款口径——该组件是搜索列表 <mark> 高亮的既有单一来源，
 * 本模块是正文高亮的对应物）；UTF-16 偏移口径（DOM 文本节点即 UTF-16 字符串，
 * indexOf 直接可用）；单文本节点独立匹配（跨内联元素边界不计，UNCLEAR-1）。
 *
 * 0.14.0 批次 3 C54 扩展（设计 1.9.1，只增不改）：三函数同构增 options 第三参
 * `{ caseSensitive?, regex? }`——缺省 = 现状口径（大小写不敏感子串，行为字节级零回归）；
 * caseSensitive=true → 敏感子串；regex=true → query trim 原文作 pattern（不转义——JS 内置
 * RegExp 零依赖；flags：caseSensitive ? 'g' : 'gi'——正则默认大小写不敏感、与 Aa 叠加去 i，
 * OQ2 口径）；无效正则 → 捕获构造异常返回 []（不抛——有效性信号由 validateFindQuery 承载）；
 * 命中对与子串口径同构 [start, end) UTF-16 偏移（ViewerEditor span 包裹机制零改动复用）。
 */

/** 匹配选项（0.14.0 批次 3 C54）：缺省 = 现状大小写不敏感子串口径（字节级零回归） */
export interface FindMatchOptions {
  /** 大小写敏感子串（Aa 开关）；缺省 false */
  caseSensitive?: boolean;
  /** 正则表达式模式（.* 开关）；缺省 false */
  regex?: boolean;
}

/**
 * 单文本匹配计划：返回 [start, end) UTF-16 偏移区间数组（文档序、连续命中不重叠——
 * 子串口径游标随命中推进）；空查询（trim 空）→ []（三态口径一致）。
 * 正则模式零宽匹配防御：match[0] 空 → lastIndex 推进并跳过（不产出空命中——防死循环）。
 */
export function planTextMatches(text: string, query: string, options?: FindMatchOptions): Array<[number, number]> {
  const trimmed = query.trim();
  if (trimmed.length === 0) return [];
  const result: Array<[number, number]> = [];
  if (options?.regex === true) {
    // 正则模式：query trim 原文作 pattern（不转义）；无效正则捕获构造异常返回 []（不抛）
    let re: RegExp;
    try {
      re = new RegExp(trimmed, options.caseSensitive === true ? 'g' : 'gi');
    } catch {
      return []; // 无效正则：[]（有效性文案由 validateFindQuery 承载——组件层判定单一来源）
    }
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      if (m[0].length === 0) {
        re.lastIndex += 1; // 零宽匹配防御：推进 lastIndex 防死循环（口径单测钉死）
        continue; // 空命中不产出区间（计数不虚增）
      }
      result.push([m.index, m.index + m[0].length]);
    }
    return result;
  }
  // 子串模式：caseSensitive → 敏感子串；缺省 → 大小写不敏感（现状口径字节级零回归）
  const sensitive = options?.caseSensitive === true;
  const hay = sensitive ? text : text.toLowerCase();
  const needle = sensitive ? trimmed : trimmed.toLowerCase();
  let cursor = 0;
  let idx = hay.indexOf(needle, cursor);
  while (idx >= 0) {
    result.push([idx, idx + needle.length]);
    cursor = idx + needle.length;
    idx = hay.indexOf(needle, cursor);
  }
  return result;
}

/** 命中总数（planTextMatches 区间计数——ViewerEditor 重放与计数区共用口径；三态 options 同构） */
export function countTextMatches(text: string, query: string, options?: FindMatchOptions): number {
  return planTextMatches(text, query, options).length;
}

/**
 * 正则有效性判定（0.14.0 批次 3 C54，设计 1.9.1）：regex 未开 → true（恒有效——子串模式
 * 无构造异常）；开 → try new RegExp 构造（无效正则 false）。组件层「正则表达式无效」
 * 计数区文案判定单一来源（ViewerFindBar 消费；total 按 0 处理——流转按钮天然 no-op）。
 */
export function validateFindQuery(query: string, options?: FindMatchOptions): boolean {
  if (options?.regex !== true) return true;
  try {
    new RegExp(query.trim());
    return true;
  } catch {
    return false;
  }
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