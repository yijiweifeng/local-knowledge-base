/**
 * 还原同名复检单测（0.15.0 批次 4 C67，迭代 37/T07；设计 D3/§1.8）：
 * findTitleCollisions 纯函数（集外同名/集内互同名/零冲突/excludeIds 排除/大小写敏感/
 * 空集/空候选/trim 口径）+ restoreDisclosedMessage 族文案（null 现状逐字/定稿模板）
 * + store 编排直测（shortcuts.test 传递 import 先例——window.kb 桩注入）：
 * 单条零冲突/有冲突/异常降级 + 批量 m 计数/同 id 跳过不计/零追加/取消态不聚合/重置纪律。
 * 受保护基线：note-service 30 例 / bulk-service 31 例零弱化（两文件零 diff——零 core 改动红线）。
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { findTitleCollisions, restoreDisclosedMessage } from '../title-collision';
import { handleBulkProgress, restoreFromTrash, store } from '../../state/store';
import type { Note } from '../../../shared/types';

/** 测试笔记构造 */
function mkNote(id: string, title: string): Note {
  return {
    meta: { id, type: 'note', title, tags: [], createdAt: '', updatedAt: '2025-01-01T00:00:00.000Z' },
    body: '',
    relativePath: `notes/${id}.md`
  };
}

describe('findTitleCollisions（同名冲突判定——还原后多重度 ≥2 统一口径）', () => {
  it('集外同名：活跃库存在同名 → 冲突', () => {
    const active = [mkNote('a1', '周报')];
    expect(findTitleCollisions(active, ['周报'], ['t1'])).toEqual(['周报']);
  });

  it('集内互同名：候选集两篇同名 → 冲突（多重度口径自然捕获）', () => {
    expect(findTitleCollisions([], ['周报', '周报', '日报'], [])).toEqual(['周报']);
  });

  it('零冲突：唯一标题不冲突', () => {
    const active = [mkNote('a1', '甲')];
    expect(findTitleCollisions(active, ['乙'], [])).toEqual([]);
  });

  it('excludeIds 排除：还原集自身 id 不计入活跃侧多重度', () => {
    const active = [mkNote('x1', '周报'), mkNote('x2', '其他')];
    // x1 在 excludeIds → 活跃侧不计 → 1+1=2 仍冲突（候选 + 集内）；单候选场景：
    expect(findTitleCollisions(active, ['周报'], ['x1'])).toEqual([]); // 活跃侧排除后仅候选 1
  });

  it('大小写敏感精确（C01/wiki-links trim 精确口径族）', () => {
    const active = [mkNote('a1', 'Weekly')];
    expect(findTitleCollisions(active, ['weekly'], [])).toEqual([]); // 大小写不同 → 不冲突
  });

  it('空集与空候选：双空 → []；空活跃 + 单候选 → []', () => {
    expect(findTitleCollisions([], [], [])).toEqual([]);
    expect(findTitleCollisions([], ['甲'], [])).toEqual([]);
  });

  it('候选标题 trim 口径（先行 trim 后精确比较）', () => {
    const active = [mkNote('a1', '周报')];
    expect(findTitleCollisions(active, [' 周报 '], [])).toEqual(['周报']);
  });
});

describe('restoreDisclosedMessage（族文案单一来源——PRD 定稿逐字）', () => {
  it('null → 「已还原」现状逐字零回归', () => {
    expect(restoreDisclosedMessage(null)).toBe('已还原');
  });
  it('非 null → 定稿模板（C43 + C56 [[标题]] 族）', () => {
    expect(restoreDisclosedMessage('周报')).toBe('已还原。库中已存在同名笔记「周报」，[[周报]] 相关链接将无法自动解析。');
  });
});

// ---- store 编排直测（window.kb 桩注入——shortcuts.test 传递 import 先例）----

/** window.kb（preload 原始 API）桩——ok 信封形态（unwrap 拆信封口径）；
 *  记录 restoreNote 调用序（还原通道零改动断言用） */
interface KbStubCalls {
  restoreNoteCalls: string[];
}

function installKbStub(): KbStubCalls {
  const calls: KbStubCalls = { restoreNoteCalls: [] };
  const ok = <T>(data: T) => Promise.resolve({ ok: true as const, data });
  const kb = {
    noteRestore: (id: string) => {
      calls.restoreNoteCalls.push(id);
      return ok(mkNote('x', '桩'));
    },
    noteList: () => ok([] as Note[]),
    tagList: () => ok([] as string[]),
    noteListTrash: () => ok([] as Note[]),
    prefsGet: () => ok({ version: 2, pins: [], recent: [], tagColors: {}, queries: [], lastBackupAt: null, locks: [] })
  };
  (globalThis as unknown as { window: unknown }).window = { kb };
  return calls;
}

beforeEach(() => {
  store.set({
    notes: [],
    trashNotes: [],
    statusMessage: null,
    pendingBulkRequest: null,
    bulkResult: null,
    bulkRestoreCollisions: 0,
    viewTrash: false
  });
});

describe('restoreFromTrash 编排（C67 单条披露——变体 B 零步增）', () => {
  it('零冲突：状态栏「已还原」现状逐字', async () => {
    installKbStub();
    store.set({ notes: [mkNote('a1', '甲')], trashNotes: [mkNote('t1', '乙')] });
    await restoreFromTrash('t1');
    expect(store.getSnapshot().statusMessage?.text).toBe('已还原');
  });

  it('有冲突：状态栏定稿文案（首个冲突标题）', async () => {
    installKbStub();
    store.set({ notes: [mkNote('a1', '周报')], trashNotes: [mkNote('t1', '周报')] });
    await restoreFromTrash('t1');
    expect(store.getSnapshot().statusMessage?.text).toBe('已还原。库中已存在同名笔记「周报」，[[周报]] 相关链接将无法自动解析。');
  });

  it('候选缺失（trashNotes 无该 id）→ 走现状文案不阻断（预检防御路径——还原通道照常执行）', async () => {
    const stub = installKbStub();
    // 预检候选数据源缺失（beforeEach 已重置 trashNotes 为空）→ 无候选标题 → collisionTitle null
    store.set({ notes: [mkNote('a1', '甲')] });
    await restoreFromTrash('t1');
    expect(store.getSnapshot().statusMessage?.text).toBe('已还原');
    expect(stub.restoreNoteCalls).toEqual(['t1']); // 还原通道零改动照常执行
  });
});

describe('handleBulkProgress restore 聚合（C67 批量披露——成功集差口径）', () => {
  const completedRestore = (result: { successCount: number; issues: Array<{ id: string; message: string }> }) => ({
    runId: 'r1',
    operation: 'restore' as const,
    state: 'completed' as const,
    current: 2,
    total: 2,
    successCount: result.successCount,
    skipCount: result.issues.length,
    failCount: 0,
    result: { operation: 'restore' as const, successCount: result.successCount, skipCount: result.issues.length, failCount: 0, issues: result.issues }
  });

  it('m 计数：成功集含同名 → bulkRestoreCollisions = 冲突篇数', () => {
    installKbStub();
    store.set({
      notes: [mkNote('a1', '周报')],
      trashNotes: [mkNote('t1', '周报'), mkNote('t2', '日报')],
      pendingBulkRequest: { operation: 'restore', ids: ['t1', 't2'] }
    });
    handleBulkProgress(completedRestore({ successCount: 2, issues: [] }));
    expect(store.getSnapshot().bulkRestoreCollisions).toBe(1); // 仅 t1 冲突
  });

  it('同 id 跳过不计：skip 项经 issues id 集排除', () => {
    installKbStub();
    store.set({
      notes: [mkNote('a1', '周报')],
      trashNotes: [mkNote('t1', '周报')],
      pendingBulkRequest: { operation: 'restore', ids: ['t1'] }
    });
    handleBulkProgress(completedRestore({ successCount: 0, issues: [{ id: 't1', message: '笔记已存在，无法还原: t1' }] }));
    expect(store.getSnapshot().bulkRestoreCollisions).toBe(0); // t1 被跳过 → 成功集空 → 不聚合
  });

  it('集内互同名：成功集两篇同名 → m = 2', () => {
    installKbStub();
    store.set({
      notes: [],
      trashNotes: [mkNote('t1', '周报'), mkNote('t2', '周报')],
      pendingBulkRequest: { operation: 'restore', ids: ['t1', 't2'] }
    });
    handleBulkProgress(completedRestore({ successCount: 2, issues: [] }));
    expect(store.getSnapshot().bulkRestoreCollisions).toBe(2);
  });

  it('零追加：无同名 → 0（现状零回归）', () => {
    installKbStub();
    store.set({
      notes: [mkNote('a1', '甲')],
      trashNotes: [mkNote('t1', '乙')],
      pendingBulkRequest: { operation: 'restore', ids: ['t1'] }
    });
    handleBulkProgress(completedRestore({ successCount: 1, issues: [] }));
    expect(store.getSnapshot().bulkRestoreCollisions).toBe(0);
  });

  it('取消态不聚合：cancelled 终态跳过（UNCLEAR-4 诚实口径）', () => {
    installKbStub();
    store.set({
      notes: [mkNote('a1', '周报')],
      trashNotes: [mkNote('t1', '周报')],
      pendingBulkRequest: { operation: 'restore', ids: ['t1'] }
    });
    handleBulkProgress({ ...completedRestore({ successCount: 0, issues: [] }), state: 'cancelled', result: undefined });
    expect(store.getSnapshot().bulkRestoreCollisions).toBe(0);
  });

  it('非 restore 终态重置：trash 终态归零防陈旧残留', () => {
    installKbStub();
    store.set({
      bulkRestoreCollisions: 5,
      notes: [],
      trashNotes: [],
      pendingBulkRequest: { operation: 'trash', ids: ['n1'] }
    });
    handleBulkProgress({
      runId: 'r2', operation: 'trash', state: 'completed', current: 1, total: 1,
      successCount: 1, skipCount: 0, failCount: 0,
      result: { operation: 'trash', successCount: 1, skipCount: 0, failCount: 0, issues: [] }
    });
    expect(store.getSnapshot().bulkRestoreCollisions).toBe(0);
  });
});