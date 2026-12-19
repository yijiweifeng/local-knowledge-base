/**
 * C27 批量撤销记录纯函数单测（批次 3 T04，设计 1.11 表 T04 行；node 环境零 DOM）：
 * buildUndoRecord 成功 id 计算（请求 − issues）、tag snapshots 对齐、successCount=0 → null、
 * restore/export → null；undoConfirmText 条数与策略文案；undoHintText 提示文案。
 */
import { describe, it, expect } from 'vitest';
import type { BulkResult } from '../../../shared/types';
import { buildUndoRecord, undoConfirmText, undoHintText } from '../bulk-undo';

/** 终态结果构造器（缺省零计数空 issues） */
function resultOf(partial: Partial<BulkResult> & Pick<BulkResult, 'operation'>): BulkResult {
  return { successCount: 0, skipCount: 0, failCount: 0, issues: [], ...partial };
}

describe('buildUndoRecord 撤销记录构建', () => {
  it('trash：成功 id = 请求 ids − issues（skip+fail）id 集，保持请求序', () => {
    const request = { operation: 'trash' as const, ids: ['c', 'a', 'b', 'd'] };
    const result = resultOf({
      operation: 'trash',
      successCount: 2,
      skipCount: 0,
      failCount: 2,
      issues: [
        { id: 'c', message: '文件被占用' },
        { id: 'b', message: '笔记不存在' }
      ]
    });
    const record = buildUndoRecord(request, result);
    expect(record).not.toBeNull();
    expect(record!.operation).toBe('trash');
    expect(record!.ids).toEqual(['a', 'd']); // 请求序保持（c/b 剔除）
    expect(record!.snapshots).toEqual([]); // trash 类恒空（回收站语义唯一事实源，OQ8）
  });

  it('tag：成功 id 计算 + snapshots 取 result.undoSnapshots（还原唯一依据）', () => {
    const request = { operation: 'tag' as const, ids: ['a', 'b', 'c'] };
    const result = resultOf({
      operation: 'tag',
      successCount: 2,
      skipCount: 1,
      failCount: 0,
      issues: [{ id: 'c', message: '未包含所选标签，跳过' }],
      undoSnapshots: [
        { id: 'a', file: '20260101-000000-000__bulk.md' },
        { id: 'b', file: '20260101-000001-000__bulk.md' }
      ]
    });
    const record = buildUndoRecord(request, result);
    expect(record!.operation).toBe('tag');
    expect(record!.ids).toEqual(['a', 'b']);
    expect(record!.snapshots).toEqual(result.undoSnapshots);
  });

  it('tag：snapshots 与成功 id 不齐以 snapshots 为准（快照是还原的唯一依据）', () => {
    const request = { operation: 'tag' as const, ids: ['a', 'b'] };
    const result = resultOf({
      operation: 'tag',
      successCount: 1,
      issues: [{ id: 'b', message: '笔记已被其他程序修改' }],
      // 快照集与成功 id 不一致（异常场景防御）：原样取用不过滤
      undoSnapshots: [{ id: 'a', file: 'f1' }, { id: 'x', file: 'fx' }]
    });
    const record = buildUndoRecord(request, result);
    expect(record!.ids).toEqual(['a']);
    expect(record!.snapshots).toEqual([{ id: 'a', file: 'f1' }, { id: 'x', file: 'fx' }]);
  });

  it('tag 无 undoSnapshots 字段 → snapshots 空数组', () => {
    const record = buildUndoRecord({ operation: 'tag', ids: ['a'] }, resultOf({ operation: 'tag', successCount: 1 }));
    expect(record!.snapshots).toEqual([]);
  });

  it('successCount = 0 → null（全跳过/全失败无撤销对象）', () => {
    expect(
      buildUndoRecord({ operation: 'trash', ids: ['a'] }, resultOf({ operation: 'trash', issues: [{ id: 'a', message: 'x' }] }))
    ).toBeNull();
    expect(buildUndoRecord({ operation: 'tag', ids: ['a'] }, resultOf({ operation: 'tag' }))).toBeNull();
  });

  it('成功 id 集为空（issues 全覆盖）→ null', () => {
    const result = resultOf({
      operation: 'trash',
      successCount: 0,
      failCount: 1,
      issues: [{ id: 'a', message: 'x' }]
    });
    expect(buildUndoRecord({ operation: 'trash', ids: ['a'] }, result)).toBeNull();
  });

  it('restore / export 终态 → null（导出/还原任务结果栏无撤销按钮）', () => {
    expect(buildUndoRecord({ operation: 'restore', ids: ['a'] }, resultOf({ operation: 'restore', successCount: 3 }))).toBeNull();
    expect(buildUndoRecord({ operation: 'export', ids: ['a'] }, resultOf({ operation: 'export', successCount: 3 }))).toBeNull();
    expect(buildUndoRecord({ operation: 'undo', ids: ['a'] }, resultOf({ operation: 'undo', successCount: 3 }))).toBeNull();
  });

  it('trash 终态携带 undoSnapshots（异常数据）→ 记录 snapshots 仍恒空', () => {
    const result = resultOf({
      operation: 'trash',
      successCount: 1,
      undoSnapshots: [{ id: 'a', file: 'f' }]
    });
    expect(buildUndoRecord({ operation: 'trash', ids: ['a'] }, result)!.snapshots).toEqual([]);
  });
});

describe('undoConfirmText 确认框文案', () => {
  it('tag：条数 + 恢复语义 + 覆盖提示 + 安全快照提示', () => {
    const text = undoConfirmText({ operation: 'tag', ids: ['a', 'b', 'c'], snapshots: [] });
    expect(text).toContain('3 篇');
    expect(text).toContain('标签恢复为操作前状态');
    expect(text).toContain('还原将覆盖当前内容');
    expect(text).toContain('安全快照');
  });

  it('trash：条数 + 移回语义 + 同 id 冲突跳过策略', () => {
    const text = undoConfirmText({ operation: 'trash', ids: ['a', 'b'], snapshots: [] });
    expect(text).toContain('2 篇');
    expect(text).toContain('移回活跃区');
    expect(text).toContain('已存在同 id 笔记的条目将被跳过');
  });
});

describe('undoHintText P1 提示文案', () => {
  it('tag 终态 →「可撤销：批量打标（N 篇）」', () => {
    expect(undoHintText(resultOf({ operation: 'tag', successCount: 5 }))).toBe('可撤销：批量打标（5 篇）');
  });

  it('trash 终态 →「可撤销：移入回收站（N 篇）」', () => {
    expect(undoHintText(resultOf({ operation: 'trash', successCount: 2 }))).toBe('可撤销：移入回收站（2 篇）');
  });

  it('restore / export / 零成功 → null', () => {
    expect(undoHintText(resultOf({ operation: 'restore', successCount: 3 }))).toBeNull();
    expect(undoHintText(resultOf({ operation: 'export', successCount: 3 }))).toBeNull();
    expect(undoHintText(resultOf({ operation: 'undo', successCount: 3 }))).toBeNull();
    expect(undoHintText(resultOf({ operation: 'tag' }))).toBeNull();
  });
});