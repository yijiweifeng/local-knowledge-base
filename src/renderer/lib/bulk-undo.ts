/**
 * C27 批量撤销记录纯函数模块（批次 3 T04，设计 1.7.1）：零依赖、零 DOM、零 store——
 * node 环境直接单测。
 *
 * 撤销记录 = 渲染层会话态（store.lastBulkUndo，不落盘；新任务开始/应用重启即失效；
 * 撤销完成即清——一次性语义 UNCLEAR-12）。BulkResult 只含 issues 不含成功清单，
 * 成功 id = 请求 ids − issues（skip+fail）id 集（纯函数集合差运算，可单测）。
 */
import type { BulkOperation, BulkResult } from '../../shared/types';

/** 撤销记录（会话态结构：仅最近一次已完成 trash/tag 任务；snapshots 仅 tag 类有值） */
export interface BulkUndoRecord {
  operation: 'trash' | 'tag';
  /** 成功条目的笔记 id（保持请求序；trash 撤销逐 id 移回，tag 撤销以 snapshots 为准） */
  ids: string[];
  /** 任务前快照引用（tag 类：还原的唯一依据；trash 类恒空——回收站语义唯一事实源，OQ8） */
  snapshots: Array<{ id: string; file: string }>;
}

/**
 * 终态构建撤销记录：仅 trash/tag 且 successCount > 0 时构建；
 * 成功 id = 请求 ids − issues（skip+fail）id 集（保持请求序）；
 * tag 类 snapshots = result.undoSnapshots ?? []（与成功 id 不齐以 snapshots 为准——
 * 快照是还原的唯一依据）；trash 类 snapshots = []。
 * restore/export 终态与零成功 → null（导出/还原任务结果栏无撤销按钮）。
 */
export function buildUndoRecord(
  request: { operation: BulkOperation; ids: string[] },
  result: BulkResult
): BulkUndoRecord | null {
  if (result.operation !== 'trash' && result.operation !== 'tag') return null;
  if (result.successCount <= 0) return null;
  const issueIds = new Set(result.issues.map((issue) => issue.id));
  const ids = request.ids.filter((id) => !issueIds.has(id));
  if (ids.length === 0) return null;
  const snapshots = result.operation === 'tag' ? result.undoSnapshots ?? [] : [];
  return { operation: result.operation, ids, snapshots };
}

/** 确认框文案（条数 + 冲突策略 + 安全快照提示；设计 1.7.3 逐字口径） */
export function undoConfirmText(record: BulkUndoRecord): string {
  if (record.operation === 'tag') {
    return `将把 ${record.ids.length} 篇笔记的标签恢复为操作前状态；还原将覆盖当前内容，还原前会自动保存安全快照。`;
  }
  return `将把 ${record.ids.length} 篇笔记移回活跃区；活跃区已存在同 id 笔记的条目将被跳过。`;
}

/** P1 提示文案（「可撤销：批量打标（N 篇）」；不可撤销终态返回 null） */
export function undoHintText(result: BulkResult): string | null {
  if ((result.operation !== 'trash' && result.operation !== 'tag') || result.successCount <= 0) return null;
  const label = result.operation === 'tag' ? '批量打标' : '移入回收站';
  return `可撤销：${label}（${result.successCount} 篇）`;
}