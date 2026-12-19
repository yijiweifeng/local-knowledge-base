/**
 * SyncPlanner 单元测试（设计 1.7 / 1.8 / 1.9 / 1.16）：
 * P0-04 三连推、同标题两篇互不覆盖、四种变更组合、冲突识别、大规模阈值、
 * 六条删除保护逐条（含阈值边界 100 删 9 不触发/删 10 触发、50% 更低以 50% 为准、
 * 记录丢失后零删除、笔记本未勾选零删除、本地已删不复活）、删除跟随按方向恢复、
 * 含子文档不删的护栏位（身份复核）、笔记本已关闭 vs 悬挂、lossy 默认跳过、
 * 自动推送永不删除、SQL 拼接拒绝非法 ID（S9）、inbound-refs 全套（S11）、
 * 以及 T02 完成判定第 2 条（源码 import 列表白名单断言）。
 *
 * 说明：「删除确认按钮与 decision 的映射」（confirm/skip-deletes/proceed-with-delete
 * 如何作用于执行）属于管理器/引擎职责，计划器只产出 batchDeleteProtected 与
 * deleteAllowed 两个判定位；decision 映射的完整用例在 T03 的 manager/engine 测试中。
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import type { Note, SiyuanThresholds, SyncPlan } from '../../../shared/types';
import type { SyncItemRecord } from '../siyuan-sync-store';
import {
  buildIdInClause,
  computeDeletePermit,
  evaluateProtections,
  noteFingerprint,
  planSync,
  type DeleteGuardContext,
  type PlanInput,
  type PlanRemoteDoc
} from '../siyuan-sync-planner';

// ---- 夹具 ----

const U0 = '2026-01-01T00:00:00.000Z';
const U1 = '2026-01-02T00:00:00.000Z';

/** 合法思源文档 ID：14 位时间戳 + 7 位 [0-9a-z]（n=1..9999 内唯一） */
function docId(n: number): string {
  return `2026010100${String(n).padStart(4, '0')}-abc${String(n).padStart(4, '0')}`;
}

function makeNote(
  id: string,
  title: string,
  overrides: { body?: string; updatedAt?: string; tags?: string[] } = {}
): Note {
  return {
    meta: {
      id,
      type: 'note',
      title,
      tags: overrides.tags ?? [],
      createdAt: U0,
      updatedAt: overrides.updatedAt ?? U0
    },
    body: overrides.body ?? '',
    relativePath: `notes/${id}.md`
  };
}

/** 记录条目本身不含 noteId 字段（计划器以 noteId 为键挂在 items 上），此参数仅作调用点自说明 */
function makeItem(_noteId: string, id: string, overrides: Partial<SyncItemRecord> = {}): SyncItemRecord {
  return {
    docId: id,
    notebookId: 'nb1',
    hPath: '/文档',
    origin: 'push',
    state: 'synced',
    syncedHash: '',
    syncedRemoteUpdated: '',
    syncedAt: U0,
    rebuilt: false,
    flags: { lossy: false, mediaIncomplete: false },
    ...overrides
  };
}

function guards(overrides: Partial<DeleteGuardContext> = {}): DeleteGuardContext {
  return {
    direction: 'push',
    trustDeleteFollow: true,
    rebuilt: false,
    endpointMatches: true,
    listComplete: true,
    identitiesVerified: true,
    ...overrides
  };
}

const THRESHOLDS: SiyuanThresholds = {
  largeUpdateCount: 30,
  largeCreateCount: 100,
  batchDeleteCount: 10,
  batchDeleteRatio: 0.5
};

function remoteDoc(id: string, updated: string, overrides: Partial<PlanRemoteDoc> = {}): PlanRemoteDoc {
  return { docId: id, notebookId: 'nb1', hPath: '/文档', updated, ...overrides };
}

function baseInput(overrides: Partial<PlanInput> = {}): PlanInput {
  return {
    direction: 'push',
    mode: 'manual',
    notes: [],
    fingerprints: {},
    trashNoteIds: [],
    record: { target: 'nb1', items: {}, tombstones: {} },
    remoteDocs: [],
    notebooks: [
      { id: 'nb1', closed: false, encrypted: false, selected: true },
      { id: 'nb2', closed: false, encrypted: false, selected: false }
    ],
    thresholds: THRESHOLDS,
    guards: guards(),
    ...overrides
  };
}

/**
 * 构造「全部已同步、无变化」的夹具：count 篇笔记均有记录且两侧一致；
 * 末尾 deletedLocally 篇模拟本地已删除（不在 notes/，记录与思源文档仍在）→ 删除候选。
 */
function syncedFixture(count: number, deletedLocally = 0): {
  notes: Note[];
  items: Record<string, SyncItemRecord>;
  remoteDocs: PlanRemoteDoc[];
} {
  const notes: Note[] = [];
  const items: Record<string, SyncItemRecord> = {};
  const remoteDocs: PlanRemoteDoc[] = [];
  for (let i = 1; i <= count; i++) {
    const id = `n${i}`;
    const note = makeNote(id, `标题${i}`);
    const fp = noteFingerprint(note);
    items[id] = makeItem(id, docId(i), { syncedHash: fp, syncedRemoteUpdated: U0 });
    remoteDocs.push(remoteDoc(docId(i), U0));
    if (i <= count - deletedLocally) notes.push(note);
  }
  return { notes, items, remoteDocs };
}

/** 构造带 n 个删除候选的计划（evaluateProtections 直测用） */
function planWithDeletes(n: number): SyncPlan {
  return {
    direction: 'pull',
    items: Array.from({ length: n }, (_, i) => ({
      noteId: `n${i + 1}`,
      action: 'trash-local' as const,
      docId: docId(i + 1)
    })),
    counts: { added: 0, updated: 0, deleted: n, conflicts: 0, skipped: 0 },
    confirmReasons: [],
    deleteAllowed: true,
    batchDeleteProtected: false
  };
}

// ---- P0-04 三连推与同标题 ----

describe('P0-04 三连推（只改 updatedAt 不算变化）', () => {
  it('第一次推送：无记录 → 全部新增', () => {
    const n1 = makeNote('n1', '标题');
    const plan = planSync(baseInput({ notes: [n1], fingerprints: { n1: noteFingerprint(n1) } }));
    expect(plan.counts.added).toBe(1);
    expect(plan.items[0]).toMatchObject({ noteId: 'n1', action: 'create' });
    expect(plan.confirmReasons).toContain('first-sync');
  });

  it('第二次推送：记录一致 → 计划为空（零写入）', () => {
    const n1 = makeNote('n1', '标题');
    const fp = noteFingerprint(n1);
    const plan = planSync(
      baseInput({
        notes: [n1],
        fingerprints: { n1: fp },
        record: {
          target: 'nb1',
          items: { n1: makeItem('n1', docId(1), { syncedHash: fp, syncedRemoteUpdated: U0 }) },
          tombstones: {}
        },
        remoteDocs: [remoteDoc(docId(1), U0)]
      })
    );
    expect(plan.items).toHaveLength(0);
    expect(plan.counts).toMatchObject({ added: 0, updated: 0, deleted: 0, conflicts: 0, skipped: 0 });
  });

  it('第三次推送：只改 updatedAt、内容没变 → 指纹不变 → 仍零写入', () => {
    const v1 = makeNote('n1', '标题');
    const v2 = makeNote('n1', '标题', { updatedAt: U1 });
    expect(noteFingerprint(v2)).toBe(noteFingerprint(v1));
    const fp = noteFingerprint(v1);
    const plan = planSync(
      baseInput({
        notes: [v2],
        fingerprints: { n1: noteFingerprint(v2) },
        record: {
          target: 'nb1',
          items: { n1: makeItem('n1', docId(1), { syncedHash: fp, syncedRemoteUpdated: U0 }) },
          tombstones: {}
        },
        remoteDocs: [remoteDoc(docId(1), U0)]
      })
    );
    expect(plan.items).toHaveLength(0);
  });

  it('内容真改了 → 更新（第四次推送有动作）', () => {
    const v2 = makeNote('n1', '标题', { body: '新内容', updatedAt: U1 });
    const fpOld = noteFingerprint(makeNote('n1', '标题'));
    const plan = planSync(
      baseInput({
        notes: [v2],
        fingerprints: { n1: noteFingerprint(v2) },
        record: {
          target: 'nb1',
          items: { n1: makeItem('n1', docId(1), { syncedHash: fpOld, syncedRemoteUpdated: U0 }) },
          tombstones: {}
        },
        remoteDocs: [remoteDoc(docId(1), U0)]
      })
    );
    expect(plan.counts.updated).toBe(1);
    expect(plan.items[0]).toMatchObject({ noteId: 'n1', action: 'update', docId: docId(1) });
  });
});

describe('同标题两篇互不覆盖（身份按笔记 ID，不靠标题推断，P0-08）', () => {
  it('两篇同名笔记：一篇已同步未变化、一篇未记录 → 各自独立处理', () => {
    const a = makeNote('n1', '同名');
    const b = makeNote('n2', '同名');
    const fpA = noteFingerprint(a);
    const fpB = noteFingerprint(b);
    const plan = planSync(
      baseInput({
        notes: [a, b],
        fingerprints: { n1: fpA, n2: fpB },
        record: {
          target: 'nb1',
          items: { n1: makeItem('n1', docId(1), { syncedHash: fpA, syncedRemoteUpdated: U0 }) },
          tombstones: {}
        },
        remoteDocs: [remoteDoc(docId(1), U0)]
      })
    );
    // n1 未变化不进计划；n2 无关联 → create；两篇互不影响
    expect(plan.items).toHaveLength(1);
    expect(plan.items[0]).toMatchObject({ noteId: 'n2', action: 'create' });
  });

  it('两篇同名都改过 → 各自更新到各自的 docId', () => {
    const a = makeNote('n1', '同名', { body: 'a 改了' });
    const b = makeNote('n2', '同名', { body: 'b 改了' });
    const plan = planSync(
      baseInput({
        notes: [a, b],
        fingerprints: { n1: noteFingerprint(a), n2: noteFingerprint(b) },
        record: {
          target: 'nb1',
          items: {
            n1: makeItem('n1', docId(1), { syncedHash: 'old1', syncedRemoteUpdated: U0 }),
            n2: makeItem('n2', docId(2), { syncedHash: 'old2', syncedRemoteUpdated: U0 })
          },
          tombstones: {}
        },
        remoteDocs: [remoteDoc(docId(1), U0), remoteDoc(docId(2), U0)]
      })
    );
    expect(plan.counts.updated).toBe(2);
    expect(plan.items.map((i) => i.docId).sort()).toEqual([docId(1), docId(2)].sort());
  });
});

// ---- 四种变更组合（1.9 表） ----

describe('四种变更组合（1.9）', () => {
  const fpSynced = noteFingerprint(makeNote('n1', '标题'));
  const fpChanged = noteFingerprint(makeNote('n1', '标题', { body: '改了' }));
  const item = (hash: string, updated: string) =>
    makeItem('n1', docId(1), { syncedHash: hash, syncedRemoteUpdated: updated });

  it('否/否：未变化，不进计划（两方向）', () => {
    for (const direction of ['push', 'pull'] as const) {
      const plan = planSync(
        baseInput({
          direction,
          notes: [makeNote('n1', '标题')],
          fingerprints: { n1: fpSynced },
          record: { target: 'nb1', items: { n1: item(fpSynced, U0) }, tombstones: {} },
          remoteDocs: [remoteDoc(docId(1), U0)]
        })
      );
      expect(plan.items).toHaveLength(0);
    }
  });

  it('是/否：推送＝更新思源；拉取＝未变化（本地改动留待推送）', () => {
    const push = planSync(
      baseInput({
        direction: 'push',
        notes: [makeNote('n1', '标题', { body: '改了' })],
        fingerprints: { n1: fpChanged },
        record: { target: 'nb1', items: { n1: item(fpSynced, U0) }, tombstones: {} },
        remoteDocs: [remoteDoc(docId(1), U0)]
      })
    );
    expect(push.counts.updated).toBe(1);
    expect(push.items[0]).toMatchObject({ action: 'update', docId: docId(1) });

    const pull = planSync(
      baseInput({
        direction: 'pull',
        notes: [makeNote('n1', '标题', { body: '改了' })],
        fingerprints: { n1: fpChanged },
        record: { target: 'nb1', items: { n1: item(fpSynced, U0) }, tombstones: {} },
        remoteDocs: [remoteDoc(docId(1), U0)]
      })
    );
    expect(pull.items).toHaveLength(0);
  });

  it('否/是：推送＝未变化；拉取＝更新本地（旧版本入回收站）', () => {
    const push = planSync(
      baseInput({
        direction: 'push',
        notes: [makeNote('n1', '标题')],
        fingerprints: { n1: fpSynced },
        record: { target: 'nb1', items: { n1: item(fpSynced, U0) }, tombstones: {} },
        remoteDocs: [remoteDoc(docId(1), U1)]
      })
    );
    expect(push.items).toHaveLength(0);

    const pull = planSync(
      baseInput({
        direction: 'pull',
        notes: [makeNote('n1', '标题')],
        fingerprints: { n1: fpSynced },
        record: { target: 'nb1', items: { n1: item(fpSynced, U0) }, tombstones: {} },
        remoteDocs: [remoteDoc(docId(1), U1)]
      })
    );
    expect(pull.counts.updated).toBe(1);
    expect(pull.items[0]).toMatchObject({ action: 'update', docId: docId(1) });
    expect(pull.items[0].reason).toContain('回收站');
  });

  it('是/是：冲突，跳过并停下等选择（两方向）', () => {
    for (const direction of ['push', 'pull'] as const) {
      const plan = planSync(
        baseInput({
          direction,
          notes: [makeNote('n1', '标题', { body: '改了' })],
          fingerprints: { n1: fpChanged },
          record: { target: 'nb1', items: { n1: item(fpSynced, U0) }, tombstones: {} },
          remoteDocs: [remoteDoc(docId(1), U1)]
        })
      );
      expect(plan.counts.conflicts).toBe(1);
      expect(plan.confirmReasons).toContain('conflict');
      const conflictItem = plan.items.find((i) => i.conflict === true);
      expect(conflictItem?.action).toBe('skip');
      expect(conflictItem?.reason).toContain('以哪侧为准');
    }
  });

  it('冲突选「以本地为准」：推送覆盖思源、拉取保留本地（一次选择作用全部冲突篇，P0-11）', () => {
    const push = planSync(
      baseInput({
        direction: 'push',
        conflictChoice: 'local',
        notes: [makeNote('n1', '标题', { body: '改了' })],
        fingerprints: { n1: fpChanged },
        record: { target: 'nb1', items: { n1: item(fpSynced, U0) }, tombstones: {} },
        remoteDocs: [remoteDoc(docId(1), U1)]
      })
    );
    expect(push.counts.updated).toBe(1);
    expect(push.items[0]).toMatchObject({ action: 'update', conflict: true });
    expect(push.confirmReasons).not.toContain('conflict');

    const pull = planSync(
      baseInput({
        direction: 'pull',
        conflictChoice: 'local',
        notes: [makeNote('n1', '标题', { body: '改了' })],
        fingerprints: { n1: fpChanged },
        record: { target: 'nb1', items: { n1: item(fpSynced, U0) }, tombstones: {} },
        remoteDocs: [remoteDoc(docId(1), U1)]
      })
    );
    expect(pull.counts.updated).toBe(0);
    expect(pull.items.find((i) => i.conflict === true)?.action).toBe('skip');
  });

  it('冲突选「以思源为准」：推送不覆盖思源、本地将从思源覆盖；拉取更新本地', () => {
    const push = planSync(
      baseInput({
        direction: 'push',
        conflictChoice: 'siyuan',
        notes: [makeNote('n1', '标题', { body: '改了' })],
        fingerprints: { n1: fpChanged },
        record: { target: 'nb1', items: { n1: item(fpSynced, U0) }, tombstones: {} },
        remoteDocs: [remoteDoc(docId(1), U1)]
      })
    );
    expect(push.counts.updated).toBe(0);
    const pushItem = push.items.find((i) => i.conflict === true);
    expect(pushItem?.action).toBe('skip');
    expect(pushItem?.reason).toContain('以思源为准');

    const pull = planSync(
      baseInput({
        direction: 'pull',
        conflictChoice: 'siyuan',
        notes: [makeNote('n1', '标题', { body: '改了' })],
        fingerprints: { n1: fpChanged },
        record: { target: 'nb1', items: { n1: item(fpSynced, U0) }, tombstones: {} },
        remoteDocs: [remoteDoc(docId(1), U1)]
      })
    );
    expect(pull.counts.updated).toBe(1);
    expect(pull.items.find((i) => i.conflict === true)?.action).toBe('update');
  });
});

// ---- 大规模保护（P0-10 / OQ3，阈值可调 P1-05） ----

describe('大规模保护', () => {
  /** 构造 count 篇「本地已改、记录在、思源未变」的更新场景 */
  function updatesFixture(count: number): PlanInput {
    const notes: Note[] = [];
    const items: Record<string, SyncItemRecord> = {};
    const remoteDocs: PlanRemoteDoc[] = [];
    const fingerprints: Record<string, string> = {};
    for (let i = 1; i <= count; i++) {
      const id = `n${i}`;
      const changed = makeNote(id, `标题${i}`, { body: '改了' });
      notes.push(changed);
      fingerprints[id] = noteFingerprint(changed);
      items[id] = makeItem(id, docId(i), {
        syncedHash: noteFingerprint(makeNote(id, `标题${i}`)),
        syncedRemoteUpdated: U0
      });
      remoteDocs.push(remoteDoc(docId(i), U0));
    }
    return baseInput({ notes, fingerprints, record: { target: 'nb1', items, tombstones: {} }, remoteDocs });
  }

  it('更新 ≥ 30 篇触发 large-scale；29 篇不触发', () => {
    expect(planSync(updatesFixture(30)).confirmReasons).toContain('large-scale');
    expect(planSync(updatesFixture(29)).confirmReasons).not.toContain('large-scale');
  });

  it('新增 ≥ 100 篇触发 large-scale', () => {
    const notes = Array.from({ length: 100 }, (_, i) => makeNote(`n${i + 1}`, `标题${i + 1}`));
    const fingerprints: Record<string, string> = {};
    for (const n of notes) fingerprints[n.meta.id] = noteFingerprint(n);
    const plan = planSync(baseInput({ notes, fingerprints }));
    expect(plan.counts.added).toBe(100);
    expect(plan.confirmReasons).toContain('large-scale');
  });

  it('阈值可在设置里调（P1-05）：largeUpdateCount=5 时 5 篇更新即触发', () => {
    const thresholds = { ...THRESHOLDS, largeUpdateCount: 5 };
    const plan = planSync({ ...updatesFixture(5), thresholds });
    expect(plan.confirmReasons).toContain('large-scale');
  });
});

// ---- 六条删除保护（设计 1.7） ----

describe('删除保护①：有删除候选必停 waiting-confirm', () => {
  it('deleteCount > 0 → confirmReasons 必含 has-delete', () => {
    const fx = syncedFixture(3, 1);
    const plan = planSync(
      baseInput({ notes: fx.notes, record: { target: 'nb1', items: fx.items, tombstones: {} }, remoteDocs: fx.remoteDocs })
    );
    expect(plan.counts.deleted).toBe(1);
    expect(plan.confirmReasons).toContain('has-delete');
  });

  it('没有删除候选时不出现 has-delete', () => {
    const fx = syncedFixture(3);
    const plan = planSync(
      baseInput({ notes: fx.notes, record: { target: 'nb1', items: fx.items, tombstones: {} }, remoteDocs: fx.remoteDocs })
    );
    expect(plan.counts.deleted).toBe(0);
    expect(plan.confirmReasons).not.toContain('has-delete');
  });
});

describe('删除保护②：批量删除阈值（min(10, 已同步篇数 × 50%)）', () => {
  it('evaluateProtections 阈值公式：100 篇已同步 → min(10, 50) = 10', () => {
    expect(evaluateProtections(planWithDeletes(9), THRESHOLDS, 100).threshold).toBe(10);
    expect(evaluateProtections(planWithDeletes(9), THRESHOLDS, 100).batchDeleteProtected).toBe(false);
    expect(evaluateProtections(planWithDeletes(10), THRESHOLDS, 100).batchDeleteProtected).toBe(true);
  });

  it('50% 更低时以 50% 为准：10 篇已同步 → 阈值 5', () => {
    expect(evaluateProtections(planWithDeletes(4), THRESHOLDS, 10).threshold).toBe(5);
    expect(evaluateProtections(planWithDeletes(4), THRESHOLDS, 10).batchDeleteProtected).toBe(false);
    expect(evaluateProtections(planWithDeletes(5), THRESHOLDS, 10).batchDeleteProtected).toBe(true);
  });

  it('无删除候选时恒不触发（即使阈值为 0）', () => {
    expect(evaluateProtections(planWithDeletes(0), THRESHOLDS, 0).batchDeleteProtected).toBe(false);
  });

  it('端到端边界：100 篇已同步删 9 篇不触发、删 10 篇触发', () => {
    const fx9 = syncedFixture(100, 9);
    const plan9 = planSync(
      baseInput({ notes: fx9.notes, record: { target: 'nb1', items: fx9.items, tombstones: {} }, remoteDocs: fx9.remoteDocs })
    );
    expect(plan9.counts.deleted).toBe(9);
    expect(plan9.batchDeleteProtected).toBe(false);
    expect(plan9.confirmReasons).toContain('has-delete');
    expect(plan9.confirmReasons).not.toContain('batch-delete');

    const fx10 = syncedFixture(100, 10);
    const plan10 = planSync(
      baseInput({ notes: fx10.notes, record: { target: 'nb1', items: fx10.items, tombstones: {} }, remoteDocs: fx10.remoteDocs })
    );
    expect(plan10.counts.deleted).toBe(10);
    expect(plan10.batchDeleteProtected).toBe(true);
    expect(plan10.confirmReasons).toContain('batch-delete');
  });
});

describe('删除保护③：computeDeletePermit 四项输入（S3）', () => {
  it('四项全过 → deleteAllowed=true', () => {
    expect(computeDeletePermit(guards()).deleteAllowed).toBe(true);
  });

  it('任一不满足 → deleteAllowed=false 且给出中文原因', () => {
    const cases: [Partial<DeleteGuardContext>, string][] = [
      [{ trustDeleteFollow: false }, '删除跟随'],
      [{ rebuilt: true }, '重建'],
      [{ endpointMatches: false }, '地址'],
      [{ listComplete: false }, '清单不完整'],
      [{ identitiesVerified: false }, '身份复核']
    ];
    for (const [patch, keyword] of cases) {
      const permit = computeDeletePermit(guards(patch));
      expect(permit.deleteAllowed).toBe(false);
      expect(permit.reason).toContain(keyword);
    }
  });

  it('删除跟随按方向恢复：推送完整成功后，拉取方向未成功过仍零删除', () => {
    // 推送方向 trust.pushDeleteFollow=true → 允许
    expect(computeDeletePermit(guards({ direction: 'push', trustDeleteFollow: true })).deleteAllowed).toBe(true);
    // 拉取方向 trust.pullDeleteFollow 仍为 false（取消/失败/中断不恢复）→ 拒绝
    const pull = computeDeletePermit(guards({ direction: 'pull', trustDeleteFollow: false }));
    expect(pull.deleteAllowed).toBe(false);
    // 一次拉取完整成功后才恢复
    expect(computeDeletePermit(guards({ direction: 'pull', trustDeleteFollow: true })).deleteAllowed).toBe(true);
  });

  it('身份不符不删不覆盖：identitiesVerified=false → 候选仍列出但 deleteAllowed=false', () => {
    const fx = syncedFixture(3, 2);
    const plan = planSync(
      baseInput({
        notes: fx.notes,
        record: { target: 'nb1', items: fx.items, tombstones: {} },
        remoteDocs: fx.remoteDocs,
        guards: guards({ identitiesVerified: false })
      })
    );
    expect(plan.counts.deleted).toBe(2);
    expect(plan.deleteAllowed).toBe(false);
    expect(plan.items.filter((i) => i.action === 'delete-remote')).toHaveLength(2);
  });
});

describe('删除保护④：清单不完整（S4）', () => {
  it('listComplete=false → deleteAllowed=false，删除候选不执行', () => {
    const fx = syncedFixture(3, 1);
    const plan = planSync(
      baseInput({
        notes: fx.notes,
        record: { target: 'nb1', items: fx.items, tombstones: {} },
        remoteDocs: fx.remoteDocs,
        guards: guards({ listComplete: false })
      })
    );
    expect(plan.deleteAllowed).toBe(false);
    expect(plan.counts.deleted).toBe(1);
  });

  it('笔记本未勾选零删除（pull）：文档只是被移到未勾选笔记本，不算删除', () => {
    // 记录的文档在 nb2（未勾选）：快照里没有它 → 不得当作「思源已删除」
    const plan = planSync(
      baseInput({
        direction: 'pull',
        notes: [],
        record: {
          target: 'nb1',
          items: { n1: makeItem('n1', docId(1), { notebookId: 'nb2' }) },
          tombstones: {}
        },
        remoteDocs: [],
        notebooks: [
          { id: 'nb1', closed: false, encrypted: false, selected: true },
          { id: 'nb2', closed: false, encrypted: false, selected: false }
        ]
      })
    );
    expect(plan.items.filter((i) => i.action === 'trash-local')).toHaveLength(0);
    expect(plan.counts.deleted).toBe(0);
  });

  it('记录丢失后零删除：记录为空时没有任何删除候选', () => {
    const plan = planSync(
      baseInput({ notes: [], record: { target: '', items: {}, tombstones: {} }, remoteDocs: [] })
    );
    expect(plan.counts.deleted).toBe(0);
    expect(plan.confirmReasons).not.toContain('has-delete');
  });
});

describe('删除保护⑤：思源侧可恢复性（SIYUAN_REMOTE_DELETE_RECOVERABLE）', () => {
  it('常量为 true（架构核实结论：可恢复）→ 推送方向删除放行', () => {
    expect(computeDeletePermit(guards({ direction: 'push' })).deleteAllowed).toBe(true);
  });

  it('常量为 false 时整体关闭推送方向删除并说明；拉取方向不受影响', async () => {
    vi.resetModules();
    vi.doMock('../../../shared/constants', async (importOriginal) => {
      const actual = await importOriginal<typeof import('../../../shared/constants')>();
      return { ...actual, SIYUAN_REMOTE_DELETE_RECOVERABLE: false };
    });
    try {
      const planner = await import('../siyuan-sync-planner');
      const push = planner.computeDeletePermit(guards({ direction: 'push' }));
      expect(push.deleteAllowed).toBe(false);
      expect(push.reason).toBe('思源侧删除不可恢复，本应用不执行删除');
      const pull = planner.computeDeletePermit(guards({ direction: 'pull' }));
      expect(pull.deleteAllowed).toBe(true);
    } finally {
      vi.doUnmock('../../../shared/constants');
      vi.resetModules();
    }
  });
});

describe('删除保护⑥：不复活（三层）', () => {
  it('第一层/第二层：本地已删（回收站）的笔记，拉取方向不复活', () => {
    const plan = planSync(
      baseInput({
        direction: 'pull',
        notes: [],
        trashNoteIds: ['n1'],
        record: {
          target: 'nb1',
          items: { n1: makeItem('n1', docId(1), { syncedHash: 'h', syncedRemoteUpdated: U0 }) },
          tombstones: {}
        },
        remoteDocs: [remoteDoc(docId(1), U1)]
      })
    );
    expect(plan.counts.added).toBe(0);
    expect(plan.counts.updated).toBe(0);
    const skipItem = plan.items.find((i) => i.noteId === 'n1');
    expect(skipItem?.action).toBe('skip');
    expect(skipItem?.reason).toContain('本地已删除');
  });

  it('第三层：带同步标记但本地没有对应笔记 → 永不自动拉取，只在结果中列出', () => {
    const plan = planSync(
      baseInput({
        direction: 'pull',
        notes: [],
        record: { target: 'nb1', items: {}, tombstones: {} },
        remoteDocs: [remoteDoc(docId(1), U1, { noteIdMark: 'ghost-note' })]
      })
    );
    expect(plan.counts.added).toBe(0);
    const skipItem = plan.items.find((i) => i.docId === docId(1));
    expect(skipItem?.action).toBe('skip');
    expect(skipItem?.noteId).toBe('ghost-note');
    expect(skipItem?.reason).toContain('本地没有对应笔记');
  });

  it('带标记、笔记在回收站 → 不复活（第二层）', () => {
    const plan = planSync(
      baseInput({
        direction: 'pull',
        notes: [],
        trashNoteIds: ['ghost-note'],
        record: { target: 'nb1', items: {}, tombstones: {} },
        remoteDocs: [remoteDoc(docId(1), U1, { noteIdMark: 'ghost-note' })]
      })
    );
    expect(plan.counts.added).toBe(0);
    expect(plan.items.find((i) => i.docId === docId(1))?.reason).toContain('回收站');
  });

  it('标记指向本地活跃笔记但记录未恢复关联 → 不认领、不拉取', () => {
    const plan = planSync(
      baseInput({
        direction: 'pull',
        notes: [makeNote('n1', '标题')],
        record: { target: 'nb1', items: {}, tombstones: {} },
        remoteDocs: [remoteDoc(docId(1), U1, { noteIdMark: 'n1' })]
      })
    );
    expect(plan.counts.added).toBe(0);
    const skipItem = plan.items.find((i) => i.noteId === 'n1');
    expect(skipItem?.action).toBe('skip');
    expect(skipItem?.reason).toContain('未认领');
  });

  it('本地还原后再推送（墓碑 remote-deleted）：按悬挂跳过并标记，不做任何删除', () => {
    const n1 = makeNote('n1', '标题');
    const plan = planSync(
      baseInput({
        notes: [n1],
        fingerprints: { n1: noteFingerprint(n1) },
        record: {
          target: 'nb1',
          items: { n1: makeItem('n1', docId(1), { syncedHash: 'h', syncedRemoteUpdated: U0 }) },
          tombstones: { n1: { kind: 'remote-deleted', at: U0, docId: docId(1) } }
        },
        remoteDocs: []
      })
    );
    expect(plan.counts.deleted).toBe(0);
    const skipItem = plan.items.find((i) => i.noteId === 'n1');
    expect(skipItem?.action).toBe('skip');
    expect(skipItem?.reason).toContain('已跳过');
  });
});

// ---- 关闭笔记本 vs 悬挂（1.9 两种「查不到」） ----

describe('笔记本已关闭 vs 悬挂', () => {
  const closedNotebooks = [
    { id: 'nb1', closed: false, encrypted: false, selected: true },
    { id: 'nbc', closed: true, encrypted: false, selected: false }
  ];

  it('记录所在笔记本已关闭（push）：记「笔记本已关闭」而非悬挂，不触发删除', () => {
    const n1 = makeNote('n1', '标题');
    const plan = planSync(
      baseInput({
        notes: [n1],
        fingerprints: { n1: noteFingerprint(n1) },
        notebooks: closedNotebooks,
        record: {
          target: 'nb1',
          items: { n1: makeItem('n1', docId(1), { notebookId: 'nbc', syncedHash: 'h', syncedRemoteUpdated: U0 }) },
          tombstones: {}
        },
        remoteDocs: []
      })
    );
    const skipItem = plan.items.find((i) => i.noteId === 'n1');
    expect(skipItem?.action).toBe('skip');
    expect(skipItem?.reason).toBe('所在笔记本已关闭，已跳过');
    expect(skipItem?.reason).not.toContain('悬挂');
    expect(plan.counts.deleted).toBe(0);
  });

  it('笔记本开着但按 ID 查不到（push）：悬挂，跳过等待手动处理', () => {
    const n1 = makeNote('n1', '标题');
    const plan = planSync(
      baseInput({
        notes: [n1],
        fingerprints: { n1: noteFingerprint(n1) },
        record: {
          target: 'nb1',
          items: { n1: makeItem('n1', docId(1), { syncedHash: 'h', syncedRemoteUpdated: U0 }) },
          tombstones: {}
        },
        remoteDocs: []
      })
    );
    const skipItem = plan.items.find((i) => i.noteId === 'n1');
    expect(skipItem?.action).toBe('skip');
    expect(skipItem?.reason).toContain('悬挂');
    expect(plan.counts.skipped).toBe(1);
  });

  it('本地已删 + 所在笔记本已关闭：不产生删除候选', () => {
    const plan = planSync(
      baseInput({
        notes: [],
        notebooks: closedNotebooks,
        record: {
          target: 'nb1',
          items: { n1: makeItem('n1', docId(1), { notebookId: 'nbc' }) },
          tombstones: {}
        },
        remoteDocs: []
      })
    );
    expect(plan.counts.deleted).toBe(0);
    expect(plan.items.find((i) => i.noteId === 'n1')?.reason).toContain('已关闭');
  });

  it('笔记本开着、已勾选，文档查不到（pull）：待删除候选（trash-local）', () => {
    const plan = planSync(
      baseInput({
        direction: 'pull',
        notes: [makeNote('n1', '标题')],
        record: {
          target: 'nb1',
          items: { n1: makeItem('n1', docId(1), { syncedHash: 'h', syncedRemoteUpdated: U0 }) },
          tombstones: {}
        },
        remoteDocs: []
      })
    );
    expect(plan.counts.deleted).toBe(1);
    expect(plan.items.find((i) => i.action === 'trash-local')?.reason).toContain('回收站');
  });
});

// ---- 中断续跑与 lossy、自动推送 ----

describe('中断续跑（state=creating 幂等重做，1.12）', () => {
  it('记录里 state=creating 且文档没建成 → 按已落盘 docId 续建（不新建 ID）', () => {
    const n1 = makeNote('n1', '标题');
    const plan = planSync(
      baseInput({
        notes: [n1],
        fingerprints: { n1: noteFingerprint(n1) },
        record: {
          target: 'nb1',
          items: { n1: makeItem('n1', docId(7), { state: 'creating', syncedHash: '', syncedRemoteUpdated: '' }) },
          tombstones: {}
        },
        remoteDocs: []
      })
    );
    expect(plan.items[0]).toMatchObject({ noteId: 'n1', action: 'create', docId: docId(7) });
  });

  it('state=creating 但文档已建成（上次中断在写记录之后）→ 按正常增量处理', () => {
    const n1 = makeNote('n1', '标题');
    const fp = noteFingerprint(n1);
    const plan = planSync(
      baseInput({
        notes: [n1],
        fingerprints: { n1: fp },
        record: {
          target: 'nb1',
          items: { n1: makeItem('n1', docId(7), { state: 'creating', syncedHash: fp, syncedRemoteUpdated: U0 }) },
          tombstones: {}
        },
        remoteDocs: [remoteDoc(docId(7), U0)]
      })
    );
    expect(plan.items).toHaveLength(0);
  });
});

describe('lossy 默认跳过（S8）', () => {
  const lossyInput = (overrides: Partial<PlanInput> = {}): PlanInput => {
    const n1 = makeNote('n1', '标题', { body: '改了' });
    return baseInput({
      notes: [n1],
      fingerprints: { n1: noteFingerprint(n1) },
      record: {
        target: 'nb1',
        items: {
          n1: makeItem('n1', docId(1), {
            syncedHash: noteFingerprint(makeNote('n1', '标题')),
            syncedRemoteUpdated: U0,
            flags: { lossy: true, mediaIncomplete: false }
          })
        },
        tombstones: {}
      },
      remoteDocs: [remoteDoc(docId(1), U0)],
      ...overrides
    });
  };

  it('含不完整内容的笔记默认不回推', () => {
    const plan = planSync(lossyInput());
    expect(plan.counts.updated).toBe(0);
    const skipItem = plan.items.find((i) => i.noteId === 'n1');
    expect(skipItem?.action).toBe('skip');
    expect(skipItem?.reason).toContain('含不完整内容');
  });

  it('用户选「仍然覆盖」（overwriteLossy=true）后才执行', () => {
    const plan = planSync(lossyInput({ overwriteLossy: true }));
    expect(plan.counts.updated).toBe(1);
  });

  it('lossy 且两侧都没变 → 不进计划', () => {
    const n1 = makeNote('n1', '标题');
    const plan = planSync(
      baseInput({
        notes: [n1],
        fingerprints: { n1: noteFingerprint(n1) },
        record: {
          target: 'nb1',
          items: {
            n1: makeItem('n1', docId(1), {
              syncedHash: noteFingerprint(n1),
              syncedRemoteUpdated: U0,
              flags: { lossy: true, mediaIncomplete: false }
            })
          },
          tombstones: {}
        },
        remoteDocs: [remoteDoc(docId(1), U0)]
      })
    );
    expect(plan.items).toHaveLength(0);
  });
});

describe('自动推送永不删除（S10）', () => {
  it('mode=auto：删除候选进计划供报数，但 deleteAllowed 强制 false', () => {
    const fx = syncedFixture(3, 2);
    const plan = planSync(
      baseInput({
        mode: 'auto',
        notes: fx.notes,
        record: { target: 'nb1', items: fx.items, tombstones: {} },
        remoteDocs: fx.remoteDocs
      })
    );
    expect(plan.counts.deleted).toBe(2);
    expect(plan.deleteAllowed).toBe(false);
    expect(plan.confirmReasons).toContain('has-delete');
  });
});

// ---- 首次同步保护与去向未确认 ----

describe('first-sync 与 target-unconfirmed（P0-10 / P0-07）', () => {
  it('记录为空且有实际动作 → first-sync', () => {
    const n1 = makeNote('n1', '标题');
    const plan = planSync(baseInput({ notes: [n1], fingerprints: { n1: noteFingerprint(n1) } }));
    expect(plan.confirmReasons).toContain('first-sync');
  });

  it('记录不可信（损坏/重建）且有动作 → 同样 first-sync（1.8④）', () => {
    const n1 = makeNote('n1', '标题', { body: '改了' });
    const plan = planSync(
      baseInput({
        notes: [n1],
        fingerprints: { n1: noteFingerprint(n1) },
        identityUntrusted: true,
        record: {
          target: 'nb1',
          items: { n1: makeItem('n1', docId(1), { syncedHash: 'h', syncedRemoteUpdated: U0, rebuilt: true }) },
          tombstones: {}
        },
        remoteDocs: [remoteDoc(docId(1), U0)],
        guards: guards({ rebuilt: true, trustDeleteFollow: false })
      })
    );
    expect(plan.confirmReasons).toContain('first-sync');
    expect(plan.deleteAllowed).toBe(false);
  });

  it('记录为空但无任何动作（无笔记无文档）→ 不停留', () => {
    const plan = planSync(baseInput({}));
    expect(plan.items).toHaveLength(0);
    expect(plan.confirmReasons).toHaveLength(0);
  });

  it('去向未确认（target 为空）且有新增 → target-unconfirmed；无新增则不触发', () => {
    const n1 = makeNote('n1', '标题');
    const withCreate = planSync(
      baseInput({ notes: [n1], fingerprints: { n1: noteFingerprint(n1) }, record: { target: '', items: {}, tombstones: {} } })
    );
    expect(withCreate.confirmReasons).toContain('target-unconfirmed');

    const fx = syncedFixture(2);
    const noCreate = planSync(
      baseInput({ notes: fx.notes, record: { target: '', items: fx.items, tombstones: {} }, remoteDocs: fx.remoteDocs })
    );
    expect(noCreate.confirmReasons).not.toContain('target-unconfirmed');
  });

  it('拉取方向不因 target 为空触发去向确认', () => {
    const plan = planSync(
      baseInput({
        direction: 'pull',
        record: { target: '', items: {}, tombstones: {} },
        remoteDocs: [remoteDoc(docId(1), U1)]
      })
    );
    expect(plan.counts.added).toBe(1);
    expect(plan.confirmReasons).not.toContain('target-unconfirmed');
    expect(plan.confirmReasons).toContain('first-sync');
  });
});

describe('拉取新建：本地笔记 ID 由计划器生成（引擎先落盘再执行，幂等）', () => {
  it('无标记新文档 → create，noteId 为合法 UUID、docId 为快照文档', () => {
    const plan = planSync(
      baseInput({
        direction: 'pull',
        record: { target: 'nb1', items: {}, tombstones: {} },
        remoteDocs: [remoteDoc(docId(3), U1)]
      })
    );
    expect(plan.counts.added).toBe(1);
    const item = plan.items[0];
    expect(item.action).toBe('create');
    expect(item.docId).toBe(docId(3));
    expect(item.noteId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
  });
});

// ---- noteFingerprint（1.9） ----

describe('noteFingerprint：内容指纹', () => {
  it('固定字段顺序的确定性：同内容同指纹，同输入两次一致', () => {
    const a = makeNote('n1', '标题', { body: '正文', tags: ['b', 'a'] });
    expect(noteFingerprint(a)).toBe(noteFingerprint(a));
  });

  it('只改 updatedAt → 指纹不变（P0-04）', () => {
    const a = makeNote('n1', '标题');
    const b = makeNote('n1', '标题', { updatedAt: U1 });
    expect(noteFingerprint(a)).toBe(noteFingerprint(b));
  });

  it('标签顺序不影响指纹（排序后参与）', () => {
    const a = makeNote('n1', '标题', { tags: ['x', 'y'] });
    const b = makeNote('n1', '标题', { tags: ['y', 'x'] });
    expect(noteFingerprint(a)).toBe(noteFingerprint(b));
  });

  it('正文行尾差异不影响指纹（规范化为 \\n）', () => {
    const a: Note = { ...makeNote('n1', '标题'), body: '第一行\n第二行' };
    const b: Note = { ...makeNote('n1', '标题'), body: '第一行\r\n第二行' };
    expect(noteFingerprint(a)).toBe(noteFingerprint(b));
  });

  it('标题/正文/类型/链接/摘要/创建时间任一变化 → 指纹不同', () => {
    const base = makeNote('n1', '标题', { body: '正文' });
    const baseFp = noteFingerprint(base);
    const variants: Note[] = [
      { ...base, meta: { ...base.meta, title: '改题' } },
      { ...base, body: '改文' },
      { ...base, meta: { ...base.meta, type: 'link' } },
      { ...base, meta: { ...base.meta, url: 'https://e.com' } },
      { ...base, meta: { ...base.meta, summary: '摘要' } },
      { ...base, meta: { ...base.meta, createdAt: U1 } }
    ];
    for (const v of variants) expect(noteFingerprint(v)).not.toBe(baseFp);
  });
});

// ---- SQL 拼接（S9） ----

describe('buildIdInClause：SQL IN 子句拼接（S9）', () => {
  it('合法 ID 列表 → 带引号逗号分隔', () => {
    expect(buildIdInClause([docId(1), docId(2)])).toBe(`'${docId(1)}', '${docId(2)}'`);
  });

  it('不符合 ^\\d{14}-[0-9a-z]{7}$ 的 ID 一律抛错', () => {
    const bad = [
      'not-an-id',
      "20260101000001-abc00' OR 1=1 --",
      '20260101000001-ABC0001', // 大写
      '20260101000001-abc0001 ', // 尾随空格
      '2026010100001-abc0001', // 13 位时间戳
      '202601010000001-abc0001', // 15 位
      '20260101000001-abc000', // 6 位随机段
      '20260101000001-abc00012' // 8 位随机段
    ];
    for (const id of bad) {
      expect(() => buildIdInClause([id])).toThrow(/不合法/);
      expect(() => buildIdInClause([id])).toThrow(id.length > 30 ? /SQL/ : /不合法/);
    }
  });

  it('空列表抛错', () => {
    expect(() => buildIdInClause([])).toThrow(/为空/);
  });

  it('超过单批上限 400 抛错（调用方必须分批）', () => {
    const many = Array.from({ length: 401 }, (_, i) => docId(i + 1));
    expect(() => buildIdInClause(many)).toThrow(/最多 400/);
    expect(buildIdInClause(Array.from({ length: 400 }, (_, i) => docId(i + 1)))).toContain("'");
  });
});

// ---- inbound-refs（S11） ----

describe('inbound-refs 覆盖前内部块引用保护（S11）', () => {
  /** 两篇都将更新的推送计划；inboundRefs 由调用方给定 */
  function twoUpdates(inboundRefs?: Record<string, number>): { plan: SyncPlan; items: Record<string, SyncItemRecord> } {
    const notes = [makeNote('n1', '一', { body: '改了' }), makeNote('n2', '二', { body: '改了' })];
    const items: Record<string, SyncItemRecord> = {
      n1: makeItem('n1', docId(1), { syncedHash: 'old1', syncedRemoteUpdated: U0 }),
      n2: makeItem('n2', docId(2), { syncedHash: 'old2', syncedRemoteUpdated: U0 })
    };
    const fingerprints = { n1: noteFingerprint(notes[0]), n2: noteFingerprint(notes[1]) };
    const plan = planSync(
      baseInput({
        notes,
        fingerprints,
        record: { target: 'nb1', items, tombstones: {} },
        remoteDocs: [remoteDoc(docId(1), U0), remoteDoc(docId(2), U0)],
        inboundRefs
      })
    );
    return { plan, items };
  }

  it('命中：将更新文档引用数 > 0 → confirmReasons 含 inbound-refs，逐篇计数正确、未命中为 0', () => {
    const { plan } = twoUpdates({ [docId(1)]: 3 });
    expect(plan.confirmReasons).toContain('inbound-refs');
    expect(plan.items.find((i) => i.noteId === 'n1')?.inboundRefCount).toBe(3);
    expect(plan.items.find((i) => i.noteId === 'n2')?.inboundRefCount).toBe(0);
  });

  it('仅有指向文档本身的引用/同文档自引用时不命中（引擎 SQL 已排除，映射里不会出现）', () => {
    const { plan } = twoUpdates({});
    expect(plan.confirmReasons).not.toContain('inbound-refs');
    expect(plan.items.every((i) => (i.inboundRefCount ?? 0) === 0)).toBe(true);
  });

  it('冲突篇计入篇数与处数（选「以本地为准」也会覆盖它们）', () => {
    const notes = [makeNote('n1', '一', { body: '改了' })];
    const plan = planSync(
      baseInput({
        notes,
        fingerprints: { n1: noteFingerprint(notes[0]) },
        record: {
          target: 'nb1',
          items: { n1: makeItem('n1', docId(1), { syncedHash: 'old', syncedRemoteUpdated: U0 }) },
          tombstones: {}
        },
        remoteDocs: [remoteDoc(docId(1), U1)],
        inboundRefs: { [docId(1)]: 2 }
      })
    );
    expect(plan.confirmReasons).toContain('conflict');
    expect(plan.confirmReasons).toContain('inbound-refs');
    expect(plan.items.find((i) => i.conflict === true)?.inboundRefCount).toBe(2);
  });

  it('纯新增的计划不出现该原因（新文档没有入站引用，也不发查询）', () => {
    const n1 = makeNote('n1', '标题');
    const plan = planSync(
      baseInput({
        notes: [n1],
        fingerprints: { n1: noteFingerprint(n1) },
        // 即使误传了映射，新增条目没有 docId，也不会计数
        inboundRefs: { [docId(9)]: 5 }
      })
    );
    expect(plan.counts.added).toBe(1);
    expect(plan.confirmReasons).not.toContain('inbound-refs');
    expect(plan.items[0].inboundRefCount).toBeUndefined();
  });

  it('拉取方向的计划不出现该原因', () => {
    const n1 = makeNote('n1', '标题');
    const plan = planSync(
      baseInput({
        direction: 'pull',
        notes: [n1],
        fingerprints: { n1: noteFingerprint(n1) },
        record: {
          target: 'nb1',
          items: { n1: makeItem('n1', docId(1), { syncedHash: noteFingerprint(n1), syncedRemoteUpdated: U0 }) },
          tombstones: {}
        },
        remoteDocs: [remoteDoc(docId(1), U1)],
        inboundRefs: { [docId(1)]: 7 }
      })
    );
    expect(plan.counts.updated).toBe(1);
    expect(plan.confirmReasons).not.toContain('inbound-refs');
    expect(plan.items.find((i) => i.noteId === 'n1')?.inboundRefCount).toBeUndefined();
  });

  it('解决冲突选「以本地为准」后仍是更新项 → 引用计数照常携带', () => {
    const notes = [makeNote('n1', '一', { body: '改了' })];
    const plan = planSync(
      baseInput({
        direction: 'push',
        conflictChoice: 'local',
        notes,
        fingerprints: { n1: noteFingerprint(notes[0]) },
        record: {
          target: 'nb1',
          items: { n1: makeItem('n1', docId(1), { syncedHash: 'old', syncedRemoteUpdated: U0 }) },
          tombstones: {}
        },
        remoteDocs: [remoteDoc(docId(1), U1)],
        inboundRefs: { [docId(1)]: 4 }
      })
    );
    const item = plan.items.find((i) => i.noteId === 'n1');
    expect(item?.action).toBe('update');
    expect(item?.inboundRefCount).toBe(4);
    expect(plan.confirmReasons).toContain('inbound-refs');
  });
});

// ---- T02 完成判定 2：源码 import 白名单 ----

describe('T02 完成判定 2：siyuan-sync-planner.ts 不 import 任何做 IO 的模块', () => {
  it('运行时 import 仅 node:crypto 与 shared/constants；type import 仅 shared/types 与同步记录', () => {
    const src = readFileSync(fileURLToPath(new URL('../siyuan-sync-planner.ts', import.meta.url)), 'utf8');
    // 去掉注释后再解析，避免注释里提到的模块名造成误报
    const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
    const imports = [...code.matchAll(/\bimport\s+(type\s+)?[^;]*?from\s*'([^']+)'/g)].map((m) => ({
      spec: m[2],
      typeOnly: m[1] !== undefined
    }));
    const runtime = imports.filter((i) => !i.typeOnly).map((i) => i.spec).sort();
    const typeOnly = imports.filter((i) => i.typeOnly).map((i) => i.spec).sort();
    expect(runtime).toEqual(['../../shared/constants', 'node:crypto']);
    expect(typeOnly).toEqual(['../../shared/types', './siyuan-sync-store']);
    // 任何做 IO 的模块名都不得出现（含 type import）
    for (const bad of ['node:fs', 'node:net', 'node:http', 'node:https', 'electron', 'safe-fs', 'siyuan-client']) {
      expect(imports.some((i) => i.spec.includes(bad))).toBe(false);
    }
  });
});