/**
 * 笔记副本标题递增纯函数（0.16.0 批次 5 C82，T05——OQ10② 定稿）：
 * 首选 `base + "（复制）"`（全角括号——note-service snapshotToTrash 标题追加「（label）」文化一致）；
 * 已存在 → `base + "（复制 2）"`、`（复制 3）`… 递增序号直至未占用；existingTitles 空集 → 首选即得。
 * 匹配口径 = trim 后精确（大小写敏感——C01 标题精确口径同款）。
 */

/** 递增后缀候选：序号 1 → 「（复制）」；序号 ≥2 → 「（复制 2）」「（复制 3）」… */
function suffixFor(index: number): string {
  return index === 1 ? '（复制）' : `（复制 ${index}）`;
}

/**
 * 计算未占用的副本标题（纯函数——node 可单测；lib 零 DOM 约定）。
 * @param existingTitles 库内既有标题集（store.notes 全量——含 base 自身）
 * @param base 源笔记标题
 */
export function uniqueCopyTitle(existingTitles: string[], base: string): string {
  const taken = new Set(existingTitles.map((t) => t.trim()));
  let index = 1;
  while (taken.has(`${base.trim()}${suffixFor(index)}`)) {
    index += 1;
  }
  return `${base.trim()}${suffixFor(index)}`;
}