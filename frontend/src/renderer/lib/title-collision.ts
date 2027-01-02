/**
 * 还原同名冲突判定纯函数（0.15.0 批次 4 C67，迭代 37/T07，设计 D3/§1.8）：
 * 零依赖、零 DOM、零 store——node 环境直接单测。渲染层内存预检（store.notes +
 * trashNotes 全量在内存——C01 全量扫描先例），零 IPC 零落盘。
 *
 * 口径 = **还原后活跃库同名多重度 ≥2 的标题清单**（统一口径：既覆盖「还原集外活跃
 * 同名」也覆盖「还原集内互同名」——集内互同名经多重度自然捕获）；标题精确匹配
 * （大小写敏感——C01/wiki-links trim 精确口径族）；候选标题先行 trim。
 * 单条/批量两消费方同源（变体 B 事后披露零步增——OQ4 代理裁定）。
 */
import type { Note } from '../../shared/types';

/**
 * 同名冲突判定：返回冲突标题清单（保序去重——候选集首现序）。
 * 多重度 = 活跃库（排除 excludeIds）中出现数 + 候选集中出现数；总数 ≥2 → 冲突。
 * @param activeNotes 活跃笔记全量（store.notes——回收站笔记不在其中）
 * @param candidateTitles 候选标题清单（单条 = 回收站该条标题；批量 = 成功还原集标题）
 * @param excludeIds 还原集自身 id（防御排除——集内互同名经多重度口径自然捕获）
 */
export function findTitleCollisions(activeNotes: Note[], candidateTitles: string[], excludeIds: string[]): string[] {
  const excluded = new Set(excludeIds);
  const trimmed = candidateTitles.map((title) => title.trim());
  // 活跃库中标题命中候选集的计数（排除 excludeIds）
  const activeCount = new Map<string, number>();
  for (const note of activeNotes) {
    if (excluded.has(note.meta.id)) continue;
    const t = note.meta.title.trim();
    if (trimmed.includes(t)) activeCount.set(t, (activeCount.get(t) ?? 0) + 1);
  }
  // 候选集内计数（集内互同名捕获）
  const candidateCount = new Map<string, number>();
  for (const t of trimmed) candidateCount.set(t, (candidateCount.get(t) ?? 0) + 1);
  // 冲突 = 总多重度 ≥2（保序去重——首现序）
  const collisions: string[] = [];
  const seen = new Set<string>();
  for (const t of trimmed) {
    if (seen.has(t)) continue;
    seen.add(t);
    const total = (activeCount.get(t) ?? 0) + (candidateCount.get(t) ?? 0);
    if (total >= 2) collisions.push(t);
  }
  return collisions;
}

/**
 * 还原披露状态栏文案（族文案单一来源——PRD 定稿逐字；C43 RenameConfirmDialog
 * 「库中已存在同名笔记」+ C56 [[标题]] 族一致）：
 * null = 零冲突「已还原」（现状逐字零回归）；非 null = 有冲突定稿（首个冲突标题）。
 */
export function restoreDisclosedMessage(title: string | null): string {
  if (title === null) return '已还原';
  return `已还原。库中已存在同名笔记「${title}」，[[${title}]] 相关链接将无法自动解析。`;
}