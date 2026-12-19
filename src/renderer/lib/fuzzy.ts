/**
 * 模糊匹配纯函数（C22 命令面板 / C24 快速切换器共享，v0.8.0 批次 1）：
 * 码点级子序列/子串/前缀打分，零 DOM、零 store、零 electron 依赖（node 可单测）。
 * 打分层级恒序：全等 > 前缀 > 子串 > 子序列（层级差 ≫ 位置/长度罚分，次序恒成立）；
 * 操作码点数组（Array.from）防代理对切断中文/emoji；两侧 toLowerCase()；query trim()。
 * 单测断言次序关系而非绝对分值。
 */

/** 待匹配条目：text 为匹配文本，value 为携带的原值 */
export interface FuzzyItem<T> {
  text: string;
  value: T;
}

/** 匹配结果：命中原值 + 分数 */
export interface FuzzyMatch<T> {
  item: T;
  score: number;
}

/** 打分层级基分（层级差 10000 ≫ 任何位置/长度罚分） */
const BASE_EXACT = 100000;
const BASE_PREFIX = 90000;
const BASE_SUBSTRING = 80000;
const BASE_SUBSEQUENCE = 70000;

/**
 * 打分：null=不匹配；数值越大越优先。
 * 空查询（trim 后为空）返回 0（基线分，调用方自定默认内容）。
 * 层级：全等 q===t → 100000-(t.length-q.length)；前缀 → 90000-长度差；
 * 子串 → 80000-首命中位置*100-长度差；子序列（贪心左到右全命中）→ 70000-首命中位置*100-跳过字符数*10-长度差。
 * 长度均按码点数计（防代理对干扰）。
 */
export function fuzzyScore(query: string, target: string): number | null {
  const q = query.trim().toLowerCase();
  const t = target.toLowerCase();
  if (q.length === 0) return 0; // 空查询：基线分
  if (q === t) return BASE_EXACT;
  const qc = Array.from(q);
  const tc = Array.from(t);
  const lenDiff = tc.length - qc.length;
  // 前缀：目标以查询开头
  if (tc.length >= qc.length) {
    let isPrefix = true;
    for (let i = 0; i < qc.length; i++) {
      if (tc[i] !== qc[i]) {
        isPrefix = false;
        break;
      }
    }
    if (isPrefix) return BASE_PREFIX - lenDiff;
  }
  // 子串：码点级首次完整命中位置
  let subIdx = -1;
  for (let i = 0; i + qc.length <= tc.length && subIdx < 0; i++) {
    let ok = true;
    for (let j = 0; j < qc.length; j++) {
      if (tc[i + j] !== qc[j]) {
        ok = false;
        break;
      }
    }
    if (ok) subIdx = i;
  }
  if (subIdx >= 0) return BASE_SUBSTRING - subIdx * 100 - lenDiff;
  // 子序列：贪心左到右，查询字符按序全部命中
  let ti = 0;
  let firstIdx = -1;
  let gaps = 0;
  for (let qi = 0; qi < qc.length; qi++) {
    let found = false;
    while (ti < tc.length) {
      if (tc[ti] === qc[qi]) {
        if (firstIdx < 0) firstIdx = ti;
        ti++;
        found = true;
        break;
      }
      ti++;
      gaps++;
    }
    if (!found) return null;
  }
  return BASE_SUBSEQUENCE - firstIdx * 100 - gaps * 10 - lenDiff;
}

/**
 * 排序截断：按 score 降序（同分稳定保持输入序），返回前 limit 条。
 * 空查询：全部条目返回基线分 0、保持输入序、不截断（默认内容由调用方自定）。
 * 不匹配（score=null）的条目剔除。
 */
export function fuzzyRank<T>(query: string, items: FuzzyItem<T>[], limit: number): FuzzyMatch<T>[] {
  const q = query.trim().toLowerCase();
  if (q.length === 0) {
    return items.map((it) => ({ item: it.value, score: 0 }));
  }
  const scored: Array<{ item: T; score: number; order: number }> = [];
  items.forEach((it, order) => {
    const score = fuzzyScore(q, it.text);
    if (score !== null) scored.push({ item: it.value, score, order });
  });
  // 同分稳定：显式以输入序做次级键（不依赖引擎排序稳定性）
  scored.sort((a, b) => b.score - a.score || a.order - b.order);
  return scored.slice(0, limit).map(({ item, score }) => ({ item, score }));
}