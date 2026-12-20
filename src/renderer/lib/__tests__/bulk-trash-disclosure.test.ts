/**
 * bulkTrashSelected/handleBulkProgress trash 披露编排单测（0.15.0 批次 4 C68，迭代 38/T08；
 * 设计 D6/§1.8）：window.kb（preload 原始 API）信封桩 + window.confirm mock 捕获（node 环境
 * globalThis.window 注入——delete-confirm.test 编排面先例同款）：
 * >20 确认文案（N=0 逐字/N>0 模板）/取消行为零变更/≤20 直通；bulkTrashRefCount/
 * bulkTrashPreDisclosed 生命周期；trash 终态追加行触发口径（每路径恰一次——>20 不追加/
 * ≤20 追加/取消追加）；异常降级 0。受保护基线：bulk-service 31 例零弱化（零 core 改动）。
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { bulkTrashSelected, handleBulkProgress, store } from '../../state/store';
import { buildBulkTrashConfirmText } from '../delete-confirm';
import type { Note } from '../../../shared/types';

/** 构造测试笔记 */
function mkNote(id: string, title: string, body = ''): Note {
  return {
    meta: { id, type: 'note', title, tags: [], createdAt: '', updatedAt: '2025-01-01T00:00:00.000Z' },
    body,
    relativePath: `notes/${id}.md`
  };
}

interface Harness {
  confirmCalls: string[];
  confirmResult: boolean;
}

let harness: Harness;
const savedWindow = (globalThis as unknown as { window?: unknown }).window;

beforeEach(() => {
  harness = { confirmCalls: [], confirmResult: true };
  const ok = <T>(data: T) => Promise.resolve({ ok: true as const, data });
  const kb = {
    noteList: () => ok([] as Note[]),
    tagList: () => ok([] as string[]),
    noteListTrash: () => ok([] as Note[]),
    prefsGet: () => ok({ version: 2, pins: [], recent: [], tagColors: {}, queries: [], lastBackupAt: null, locks: [] }),
    bulkStart: () => ok({ runId: 'r1', total: 0 })
  };
  (globalThis as unknown as { window: unknown }).window = {
    kb,
    confirm: (text: string) => {
      harness.confirmCalls.push(text);
      return harness.confirmResult;
    }
  };
  store.set({
    notes: [],
    bulkSelectedIds: [],
    bulkMode: true,
    bulkProgress: null,
    bulkResult: null,
    pendingBulkRequest: null,
    statusMessage: null,
    viewTrash: false,
    viewTodos: false,
    searchHits: null,
    filterType: null,
    filterTag: null,
    bulkRestoreCollisions: 0,
    bulkTrashRefCount: 0,
    bulkTrashPreDisclosed: false
  });
});

afterEach(() => {
  (globalThis as unknown as { window?: unknown }).window = savedWindow;
});

/** 造 N 篇选中笔记（可选被外部引用） */
function seedBulk(n: number, refFromExternal: number): void {
  const notes: Note[] = [];
  for (let i = 0; i < n; i++) notes.push(mkNote(`s${i}`, `选中${i}`));
  for (let i = 0; i < refFromExternal; i++) notes.push(mkNote(`r${i}`, `引用者${i}`, `[[选中0]]`));
  store.set({ notes, bulkSelectedIds: notes.filter((x) => x.meta.id.startsWith('s')).map((x) => x.meta.id) });
}

const trashCompleted = (state: 'completed' | 'cancelled') => ({
  runId: 'r1',
  operation: 'trash' as const,
  state,
  current: 1,
  total: 1,
  successCount: 1,
  skipCount: 0,
  failCount: 0,
  result: { operation: 'trash' as const, successCount: 1, skipCount: 0, failCount: 0, issues: [] }
});

describe('bulkTrashSelected 编排（C68 事前披露——>20 确认追加行/≤20 直通）', () => {
  it('>20 零引用：确认文案现状逐字（L1261 基线零回归）+ preDisclosed=false', async () => {
    seedBulk(25, 0);
    await bulkTrashSelected();
    expect(harness.confirmCalls).toHaveLength(1);
    expect(harness.confirmCalls[0]).toBe(buildBulkTrashConfirmText(25, 0));
    expect(harness.confirmCalls[0]).toBe('将移入回收站 25 条笔记。回收站中的笔记可逐条还原。是否继续？');
    expect(store.getSnapshot().bulkTrashPreDisclosed).toBe(false);
    expect(store.getSnapshot().bulkTrashRefCount).toBe(0);
  });

  it('>20 有引用：确认文案追加行（N>0 模板）+ preDisclosed=true + refCount 缓存', async () => {
    seedBulk(25, 2); // 25 选中 + 2 引用者（均引用选中0）→ N = 2
    await bulkTrashSelected();
    expect(harness.confirmCalls[0]).toBe(buildBulkTrashConfirmText(25, 2));
    expect(harness.confirmCalls[0]).toContain('另有 2 篇笔记引用了本批笔记，删除后这些链接将成为未解析链接。');
    expect(store.getSnapshot().bulkTrashPreDisclosed).toBe(true);
    expect(store.getSnapshot().bulkTrashRefCount).toBe(2);
  });

  it('>20 取消：不发起任务、行为零变更（既有 return 语义）', async () => {
    harness.confirmResult = false;
    seedBulk(25, 1);
    await bulkTrashSelected();
    expect(harness.confirmCalls).toHaveLength(1);
    expect(store.getSnapshot().bulkProgress).toBeNull(); // 未发起（无运行态）
    expect(store.getSnapshot().pendingBulkRequest).toBeNull(); // 取消即 return——未登记
    expect(store.getSnapshot().bulkTrashRefCount).toBe(0); // 取消不置披露字段（发起前 return）
  });

  it('≤20 直通：零确认框（裁定 5 文化）+ refCount 缓存 + preDisclosed=false', async () => {
    seedBulk(3, 1);
    await bulkTrashSelected();
    expect(harness.confirmCalls).toHaveLength(0); // 零新增确认框零交互步增
    expect(store.getSnapshot().bulkTrashRefCount).toBe(1);
    expect(store.getSnapshot().bulkTrashPreDisclosed).toBe(false);
    expect(store.getSnapshot().pendingBulkRequest?.operation).toBe('trash');
  });
});

describe('handleBulkProgress trash 终态追加行触发口径（每路径恰一次）', () => {
  it('≤20 事后：终态保留 refCount（BulkResultSummary 消费）且 preDisclosed=false', async () => {
    seedBulk(3, 1);
    await bulkTrashSelected();
    handleBulkProgress(trashCompleted('completed'));
    const s = store.getSnapshot();
    expect(s.bulkTrashRefCount).toBe(1); // trash 终态保留（startBulkRun 已重置后由发起登记覆盖）
    expect(s.bulkTrashPreDisclosed).toBe(false);
  });

  it('>20 事前已披露：终态不重复（preDisclosed=true → 组件不渲染追加行）', async () => {
    seedBulk(25, 2);
    await bulkTrashSelected();
    handleBulkProgress(trashCompleted('completed'));
    const s = store.getSnapshot();
    expect(s.bulkTrashPreDisclosed).toBe(true); // 组件条件 !preDisclosed → 不渲染（每路径恰一次）
    expect(s.bulkTrashRefCount).toBe(2);
  });

  it('取消终态：追加行照旧口径（refCount 保留——成功移入部分已成删除事实 UNCLEAR-6）', async () => {
    seedBulk(3, 1);
    await bulkTrashSelected();
    handleBulkProgress({ ...trashCompleted('cancelled'), result: undefined });
    const s = store.getSnapshot();
    expect(s.bulkTrashRefCount).toBe(1); // 取消态保留（trash 终态不重置）
  });

  it('非 trash 终态重置：restore/tag 终态归零防陈旧残留', async () => {
    seedBulk(3, 1);
    await bulkTrashSelected();
    store.set({ pendingBulkRequest: { operation: 'restore', ids: ['s0'] } });
    handleBulkProgress({
      runId: 'r2', operation: 'restore', state: 'completed', current: 1, total: 1,
      successCount: 1, skipCount: 0, failCount: 0,
      result: { operation: 'restore', successCount: 1, skipCount: 0, failCount: 0, issues: [] }
    });
    expect(store.getSnapshot().bulkTrashRefCount).toBe(0);
    expect(store.getSnapshot().bulkTrashPreDisclosed).toBe(false);
  });
});