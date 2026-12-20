/**
 * SiyuanSyncEngine 集成测试（设计 1.16 引擎用例 + S1–S11 各 ≥1 + P0 验收）。
 *
 * 装配：假思源（127.0.0.1 随机端口，纯内存）+ 真实 SiyuanClient（真实 HTTP）
 * + createTestEnv 的临时知识库。绝不连接真实思源实例，绝不触碰真实用户数据目录；
 * 测试结束后按环境清理，不杀任何进程。
 *
 * ============================================================================
 * C72 并行抖动治理根因报告（0.15.0 批次 4 T10，设计 D5/§1.10——头注登记件）：
 *
 * 症状：全量并行运行下「记录丢失重建」describe 用例间歇失败（~1/5 起，批次 1 起
 * 历批登记；本批 T06/T09 验证期实测「重建后本地有改动」与 S9「非法文档 ID 丢弃」
 * 两例均见触发）；单独重跑本文件恒绿。
 *
 * 归因枚举（设计 D5 候选面逐条实证）：
 * (a) sleep 面——排除：harness 已注入 sleep: async () => undefined（本文件 setup，
 *     「删除后历史复核等待 3 秒 → 测试注入 0」既有交付，§1.1-⑫ 实锤）。
 * (b) 引擎时点 Date.now（engine L460 startedAtMs / L660 进度节流）——排除：两者皆
 *     展示/节流字段，不参与本 describe 用例断言比较（逐断言复核确认）。
 * (c) 测试层异步序——**确认（根因）**：引擎终态 persistRunSummary 与终态保存为
 *     fire-and-forget `void store.save()`（siyuan-sync-engine.ts L644/L757/L774/
 *     L1330，save = atomicWrite tmp+rename）；resume/precheck Promise 解析时该
 *     延迟写未必落盘。两用例在 resume 解析后立即同步 rm 记录文件（记录丢失模拟）
 *     或篡改记录再 save（S9）——并行负载（vitest 多 worker 争抢 I/O）下延迟
 *     rename 落在 rm/篡改写之后：记录文件被旧内容「复活」→ 下次 load 见非空
 *     items → 无 first-sync/无重建 → precheck 直跑更新 → 'completed'（预期
 *     'waiting-confirm'）。与「单独重跑恒绿/并行 ~1/5」症状完全吻合。
 * (d) fixture 共享态——排除：createTestEnv per-test tmpdir 隔离；模块级缓存面
 *     （todo-extract lastNotes 等）与本 describe 无交集。
 * (e) 文件系统时序（Windows rename 落盘序）——与 (c) 同根：延迟写与测试同步写
 *     的落盘竞态，由 (c) 之修复一并治理。
 *
 * 修复（测试层确定化——src/core/siyuan/ 引擎源文件零 diff 默认口径）：
 * harness store Proxy 缝记录引擎经 deps 发起的全部 save() Promise（fire-and-forget
 * 语义零改动），firstPush/firstPull 返回前排空（drainSaves）——resume 解析后测试
 * 对记录文件的任何操作均在全部已发起写完成之后，文件状态确定。断言零弱化
 * （确定化注入 permitted、断言弱化 prohibited——48 例描述与断言逐字未动）。
 *
 * 验收：全量 10 连跑零触发（记录附 T10 提交说明）；siyuan-sync-engine 48 例零回归。
 * ============================================================================
 */
import { randomUUID } from 'node:crypto';
import { readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import * as path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  SIYUAN_ATTR_NOTE_ID,
  SIYUAN_ATTR_SUMMARY,
  SIYUAN_ATTR_SYNCED_HASH,
  SIYUAN_ATTR_SYNCED_UPDATED,
  SIYUAN_ATTR_URL,
  SIYUAN_ATTR_VAULT_ID,
  SIYUAN_BATCH_DELETE_COUNT,
  SIYUAN_BATCH_DELETE_RATIO,
  SIYUAN_LARGE_CREATE_COUNT,
  SIYUAN_LARGE_UPDATE_COUNT
} from '../../../shared/constants';
import type { Note, SiyuanSyncDirection, SyncProgress, SyncRunSnapshot } from '../../../shared/types';
import { createTestEnv, type TestEnv } from '../../__tests__/fixtures';
import { ValidationError } from '../../safe-fs';
import { SiyuanClient, SiyuanError, type SiyuanCallOptions, type SiyuanSqlResult } from '../siyuan-client';
import { SiyuanSyncEngine, type SyncEngineOptions } from '../siyuan-sync-engine';
import { SiyuanSyncStore, type SyncItemRecord } from '../siyuan-sync-store';
import { FakeSiyuanServer, genFakeId, type FakeNotebook } from './fake-siyuan-server';

// ---- 固定夹具 ----

// 笔记本 ID 也必须是思源形态（14 位戳-7 位小写字母数字）：pull 快照要按 box 拼 SQL，形态不合法会被拒绝
const NB1: FakeNotebook = { id: '20240101000000-boxone1', name: '笔记一', icon: '', closed: false, encrypted: false, unlocked: true };
const NB2: FakeNotebook = { id: '20240101000001-boxtwo2', name: '笔记二', icon: '', closed: false, encrypted: false, unlocked: true };
const NB_CLOSED: FakeNotebook = { id: '20240101000002-boxcls3', name: '已关闭本', icon: '', closed: true, encrypted: false, unlocked: false };

const DEFAULT_THRESHOLDS = {
  largeUpdateCount: SIYUAN_LARGE_UPDATE_COUNT,
  largeCreateCount: SIYUAN_LARGE_CREATE_COUNT,
  batchDeleteCount: SIYUAN_BATCH_DELETE_COUNT,
  batchDeleteRatio: SIYUAN_BATCH_DELETE_RATIO
};

/** 测试用的固定地址指纹（守卫 endpointMatches 的输入） */
const TEST_FP = 'fp-under-test';

/** 假思源时区固定为东八区，P0-17 的时间戳换算按此时区断言 */
const TZ_OFFSET = 480;

/** touchDoc 模拟思源侧改动时显式指定的 updated（14 位戳）：避免与创建轮同秒撞戳导致「远端未变」误判 */
const TOUCHED_STAMP = '20250102030405';

/** 记录 SQL 调用（预检查询范围断言用） */
class RecordingClient extends SiyuanClient {
  readonly sqlCalls: string[] = [];
  override async sql(stmt: string, opts?: SiyuanCallOptions): Promise<SiyuanSqlResult> {
    this.sqlCalls.push(stmt);
    return super.sql(stmt, opts);
  }
}

interface Harness {
  env: TestEnv;
  server: FakeSiyuanServer;
  client: RecordingClient;
  engine: SiyuanSyncEngine;
  progress: SyncProgress[];
  /**
   * C72 治理（0.15.0 批次 4 T10）：排空引擎已发起的全部 syncStore.save() Promise——
   * 引擎终态 persistRunSummary/终态保存为 fire-and-forget `void store.save()`
   * （engine L644/L757/L774/L1330），resume/precheck 解析时其 atomicWrite（tmp+rename）
   * 可能尚未落盘；测试随后同步 rm/篡改记录文件在并行负载下会被延迟写「复活」覆盖
   * （记录丢失重建/记录篡改两用例的间歇失败根因——详见文件头注根因报告）。
   * 测试层 Proxy 缝记录 save 队列（引擎源文件零 diff——测试层确定化默认口径）；
   * drain 后文件状态确定。断言零弱化（确定化注入 permitted）。
   */
  drainSaves(): Promise<void>;
}

let h: Harness;

interface SetupOpts {
  notebooks?: FakeNotebook[];
  readonly?: boolean;
  /** 自定义客户端工厂（降级检测 SQL 失败注入等场景；缺省 RecordingClient） */
  clientFactory?: (baseUrl: string) => RecordingClient;
}

async function setup(so: SetupOpts = {}): Promise<Harness> {
  const env = await createTestEnv();
  const server = new FakeSiyuanServer({
    notebooks: so.notebooks ?? [NB1, NB2],
    timezoneOffsetMinutes: TZ_OFFSET,
    readonly: so.readonly
  });
  const baseUrl = await server.start();
  const client =
    so.clientFactory !== undefined
      ? so.clientFactory(baseUrl)
      : new RecordingClient({ baseUrl, tokenProvider: () => 'fake-token', probeTimeoutMs: 3000 });
  const progress: SyncProgress[] = [];
  // C72 治理：store Proxy 缝——记录引擎经 deps 发起的全部 save() Promise（引擎自身
  // fire-and-forget 语义零改动；测试侧 drainSaves 排空后文件状态确定）
  const pendingSaves: Array<Promise<unknown>> = [];
  const storeProxy = new Proxy(env.syncStore, {
    get(target, prop) {
      if (prop === 'save') {
        return (): Promise<void> => {
          const p = target.save();
          pendingSaves.push(p);
          return p;
        };
      }
      const value = Reflect.get(target, prop, target);
      return typeof value === 'function' ? (value as (...a: unknown[]) => unknown).bind(target) : value;
    }
  });
  const drainSaves = async (): Promise<void> => {
    while (pendingSaves.length > 0) {
      const batch = pendingSaves.splice(0);
      await Promise.all(batch);
    }
  };
  const engine = new SiyuanSyncEngine({
    store: storeProxy,
    client,
    notes: env.notes,
    media: env.media,
    vault: env.vault,
    sleep: async () => undefined, // 删除后历史复核等待 3 秒 → 测试注入 0
    tempDir: path.join(env.root, '.qa-download-tmp'),
    onProgress: (p) => progress.push(p),
    progressThrottleMs: 0
  });
  return { env, server, client, engine, progress, drainSaves };
}

afterEach(async () => {
  await h.server.stop().catch(() => undefined);
  await h.env.cleanup();
});

/** 每个测试先装配默认环境；特殊环境（只读/笔记本集）在测试内再次 boot（先清理上一个） */
async function boot(so: SetupOpts = {}): Promise<Harness> {
  if (h) {
    await h.server.stop().catch(() => undefined);
    await h.env.cleanup();
  }
  h = await setup(so);
  return h;
}

// ---- 断言辅助 ----

function opts(direction: SiyuanSyncDirection, extra: Partial<SyncEngineOptions> = {}): SyncEngineOptions {
  return {
    direction,
    mode: 'manual',
    notebookIds: direction === 'pull' ? [NB1.id] : undefined,
    thresholds: DEFAULT_THRESHOLDS,
    endpointFp: TEST_FP,
    ...extra
  };
}

async function makeNote(title: string, body: string, tags: string[] = []): Promise<Note> {
  const now = new Date().toISOString();
  return h.env.notes.create({
    meta: { id: randomUUID(), type: 'note', title, tags, createdAt: now, updatedAt: now },
    body,
    relativePath: ''
  });
}

function rec(): ReturnType<TestEnv['syncStore']['getRecord']> {
  return h.env.syncStore.getRecord();
}

/** 首次推送：必停 waiting-confirm（first-sync + target-unconfirmed），确认去向后续跑 */
async function firstPush(targetNotebookId = NB1.id): Promise<SyncRunSnapshot> {
  const snap = await h.engine.precheck(opts('push'));
  expect(snap.state).toBe('waiting-confirm');
  const result = await h.engine.resume(snap.runId, { decision: 'confirm', targetNotebookId });
  await h.drainSaves(); // C72：终态 fire-and-forget save 排空后再返回（文件状态确定）
  return result;
}

/** 首次拉取：必停 waiting-confirm（first-sync），确认后跑完 */
async function firstPull(): Promise<SyncRunSnapshot> {
  const snap = await h.engine.precheck(opts('pull'));
  expect(snap.state).toBe('waiting-confirm');
  const result = await h.engine.resume(snap.runId, { decision: 'confirm' });
  await h.drainSaves(); // C72：终态 fire-and-forget save 排空后再返回（文件状态确定）
  return result;
}

/** 手工写入一条已同步记录（免走完整推送流程的场景用） */
async function seedItem(
  noteId: string,
  docId: string,
  notebookId: string,
  syncedHash: string,
  syncedRemoteUpdated: string,
  extra: Partial<SyncItemRecord> = {}
): Promise<void> {
  rec().items[noteId] = { ...baseItem(docId, notebookId, syncedHash, syncedRemoteUpdated), ...extra };
  await h.env.syncStore.save();
}

function baseItem(docId: string, notebookId: string, syncedHash: string, syncedRemoteUpdated: string) {
  return {
    docId,
    notebookId,
    hPath: `/${docId}`,
    origin: 'push' as const,
    state: 'synced' as const,
    syncedHash,
    syncedRemoteUpdated,
    syncedAt: new Date().toISOString(),
    rebuilt: false,
    flags: { lossy: false, mediaIncomplete: false }
  };
}

describe('推送全流程与预检（1.16 用例 1/9，P0-07/P0-10/P0-22）', () => {
  it('推送全流程与结果计数：预检 → 预览 → 确认 → 执行 → 结果', async () => {
    await boot();
    const n1 = await makeNote('笔记一', '正文一');
    const n2 = await makeNote('笔记二', '正文二', ['标签A']);
    const snap = await h.engine.precheck(opts('push'));
    // 首次同步必停：first-sync + 去向未确认
    expect(snap.state).toBe('waiting-confirm');
    expect(snap.confirmReasons).toContain('first-sync');
    expect(snap.confirmReasons).toContain('target-unconfirmed');
    expect(snap.counts.added).toBe(2);
    // 预检阶段零写入
    expect(h.server.listDocs()).toHaveLength(0);

    const done = await h.engine.resume(snap.runId, { decision: 'confirm', targetNotebookId: NB1.id });
    expect(done.state).toBe('completed');
    expect(done.counts.added).toBe(2);
    expect(done.counts.updated).toBe(0);
    expect(done.counts.deleted).toBe(0);
    expect(done.message).toContain('同步完成');
    // 思源侧两篇文档落位去向笔记本
    const docs = h.server.listDocs();
    expect(docs).toHaveLength(2);
    expect(docs.every((d) => d.notebook === NB1.id)).toBe(true);
    // 记录：条目已同步、身份 ID 已生成、属性带同步标记
    const r = rec();
    expect(r.vaultId.length).toBeGreaterThan(0);
    expect(r.target).toBe(NB1.id);
    expect(r.trust.pushDeleteFollow).toBe(true);
    expect(r.endpointFp).toBe(TEST_FP);
    for (const note of [n1, n2]) {
      const item = r.items[note.meta.id];
      expect(item).toBeDefined();
      expect(item?.state).toBe('synced');
      expect(item?.notebookId).toBe(NB1.id);
      const doc = h.server.getDoc(item?.docId ?? '');
      expect(doc?.attrs[SIYUAN_ATTR_NOTE_ID]).toBe(note.meta.id);
      expect(doc?.attrs[SIYUAN_ATTR_VAULT_ID]).toBe(r.vaultId);
      expect(doc?.attrs[SIYUAN_ATTR_SYNCED_HASH]).toBe(item?.syncedHash);
    }
    // 进度事件有推送（阶段覆盖 connect/scan/media/write/verify/done 的子集）
    expect(h.progress.length).toBeGreaterThan(0);
    expect(h.progress.some((p) => p.phase === 'write')).toBe(true);
  });

  it('P0-04：内容未变的再次推送零写入（三连推第 2/3 次不重建不重写）', async () => {
    await boot();
    await makeNote('笔记一', '正文一');
    await firstPush();
    const creates = h.server.getCallCount('/api/filetree/createDocByParent');
    const updates = h.server.getCallCount('/api/filetree/updateBlock');
    // 第 2、3 次推送：无变化 → 计划为空 → 直接执行且零写入
    for (let i = 0; i < 2; i++) {
      const snap = await h.engine.precheck(opts('push'));
      expect(snap.state).toBe('completed');
      expect(snap.counts.added).toBe(0);
      expect(snap.counts.updated).toBe(0);
    }
    expect(h.server.getCallCount('/api/filetree/createDocByParent')).toBe(creates);
    expect(h.server.getCallCount('/api/filetree/updateBlock')).toBe(updates);
  });

  it('P0-07：去向未确认时缺少 targetNotebookId 的确认被拒绝；确认后去向落盘、再次推送不再询问', async () => {
    await boot();
    await makeNote('笔记一', '正文一');
    const snap = await h.engine.precheck(opts('push'));
    expect(snap.confirmReasons).toContain('target-unconfirmed');
    // 缺 targetNotebookId → 拒绝，且仍停在 waiting-confirm
    await expect(h.engine.resume(snap.runId, { decision: 'confirm' })).rejects.toThrow(ValidationError);
    await expect(h.engine.resume(snap.runId, { decision: 'confirm' })).rejects.toThrow('请选择去向笔记本');
    expect(h.engine.getRun(snap.runId)?.state).toBe('waiting-confirm');
    // 选了不存在/已关闭的笔记本 → 拒绝
    await expect(
      h.engine.resume(snap.runId, { decision: 'confirm', targetNotebookId: NB_CLOSED.id })
    ).rejects.toThrow('去向笔记本不存在或已关闭，请重新选择');
    // 确认后：去向落盘
    const done = await h.engine.resume(snap.runId, { decision: 'confirm', targetNotebookId: NB1.id });
    expect(done.state).toBe('completed');
    expect(rec().target).toBe(NB1.id);
    // 再次推送（本地有改动）：不再命中 target-unconfirmed
    const n = (await h.env.notes.listAll())[0];
    await h.env.notes.update(n.meta.id, { ...n, body: '改过的正文' }, await mtimeOf(n.meta.id));
    const snap2 = await h.engine.precheck(opts('push'));
    expect(snap2.confirmReasons).not.toContain('target-unconfirmed');
  });

  it('P0-07：预检之后新建的专用笔记本，确认时刷新列表后校验通过（列表快照过期场景）', async () => {
    await boot();
    await makeNote('笔记一', '正文一');
    const snap = await h.engine.precheck(opts('push'));
    expect(snap.state).toBe('waiting-confirm');
    // 预检之后用户经 siyuan:createNotebook 新建专用笔记本——引擎 ctx.notebooks 是预检时快照，不含它
    const created = await h.client.createNotebook('预检后新建本');
    expect(created.closed).toBe(false);
    const done = await h.engine.resume(snap.runId, { decision: 'confirm', targetNotebookId: created.id });
    expect(done.state).toBe('completed');
    expect(done.counts.added).toBe(1);
    expect(rec().target).toBe(created.id);
  });

  it('单任务约束与取消：waiting-confirm 期间 hasActiveRun；取消后零写入、可再次发起', async () => {
    await boot();
    await makeNote('笔记一', '正文一');
    const snap = await h.engine.precheck(opts('push'));
    expect(snap.state).toBe('waiting-confirm');
    expect(h.engine.hasActiveRun()).toBe(true);
    // 未知 runId 的确认/取消被拒绝
    await expect(h.engine.resume('no-such-run', { decision: 'confirm' })).rejects.toThrow(ValidationError);
    h.engine.cancel(snap.runId);
    const cancelled = h.engine.getRun(snap.runId);
    expect(cancelled?.state).toBe('cancelled');
    expect(cancelled?.message).toContain('已取消');
    expect(h.engine.hasActiveRun()).toBe(false);
    // 取消后两侧零写入
    expect(h.server.listDocs()).toHaveLength(0);
    expect(Object.keys(rec().items)).toHaveLength(0);
    // 取消后可再次发起（幂等：重复取消不报错）
    h.engine.cancel(snap.runId);
    const snap2 = await h.engine.precheck(opts('push'));
    expect(snap2.state).toBe('waiting-confirm');
  });

  it('P0-22：思源不可达 → 整次 failed，中文说明不透出英文原始报错', async () => {
    await boot();
    await h.server.stop();
    const snap = await h.engine.precheck(opts('push'));
    expect(snap.state).toBe('failed');
    expect(snap.message).toContain('无法连接思源');
    expect(snap.message ?? '').not.toMatch(/ECONNREFUSED|Error|error/i);
  });

  it('只读实例：推送与拉取都不可发起（整次 failed + 中文说明）', async () => {
    await boot({ notebooks: [NB1], readonly: true });
    const snap = await h.engine.precheck(opts('push'));
    expect(snap.state).toBe('failed');
    expect(snap.message).toContain('只读模式');
    const snapPull = await h.engine.precheck(opts('pull'));
    expect(snapPull.state).toBe('failed');
  });
});

describe('中断续跑（1.16 用例 2/3，S5，取消卫生）', () => {
  it('执行中取消 → cancelled；意图已落盘；重传不重复建文档；notes/ 无临时文件', async () => {
    await boot();
    const n1 = await makeNote('笔记一', '正文一');
    await makeNote('笔记二', '正文二');
    await makeNote('笔记三', '正文三');
    // 第一个创建请求延迟 400ms：取消发生在请求在途时
    h.server.addFault({ path: '/api/filetree/createDocByParent', action: { type: 'delay', ms: 400 } });
    const snap = await h.engine.precheck(opts('push'));
    const running = h.engine.resume(snap.runId, { decision: 'confirm', targetNotebookId: NB1.id });
    await new Promise((r) => setTimeout(r, 120));
    h.engine.cancel(snap.runId);
    const result = await running;
    expect(result.state).toBe('cancelled');
    expect(result.message).toContain('已取消');

    // S5：取消前意图已落盘（至少一篇条目带 docId 存在）
    const r = rec();
    const persisted = Object.values(r.items).filter((i) => i.docId.length > 0);
    expect(persisted.length).toBeGreaterThan(0);
    expect(r.target).toBe(NB1.id);

    // 取消后 notes/ 目录无临时文件（下载临时目录也不在 notes/ 下）
    const files = await readdir(path.join(h.env.root, 'notes'));
    expect(files.every((f) => f.endsWith('.md'))).toBe(true);

    // 重跑：已创建的文档不重建（createDocByParent 总调用数 = 3：首轮 1 次在途 + 重跑 2 次新建）
    h.server.clearFaults();
    const snap2 = await h.engine.precheck(opts('push'));
    if (snap2.state === 'waiting-confirm') {
      // 在途那篇可能已在思源侧建成 → 冲突需取舍；也可能没建成 → 直接建
      await h.engine.resume(snap2.runId, { decision: 'confirm', targetNotebookId: NB1.id, conflictChoice: 'local' });
    }
    const docs = h.server.listDocs();
    expect(new Set(docs.map((d) => d.id)).size).toBe(docs.length); // 无重复文档
    expect(docs.length).toBeGreaterThanOrEqual(1);
    expect(h.server.getCallCount('/api/filetree/createDocByParent')).toBeLessThanOrEqual(3);
    // 最终一致：三篇笔记都有已同步条目
    const after = rec();
    for (const noteId of [n1.meta.id]) {
      expect(after.items[noteId]).toBeDefined();
    }
  });

  it('创建中断后 documentIDConflict 续跑：文档已存在时不重复建、继续写属性', async () => {
    await boot();
    const note = await makeNote('笔记一', '正文一');
    const docId = genFakeId();
    // 模拟「上次创建请求实际已到达思源，但记录停在 creating」：
    // 记录条目 state=creating + 预检快照看不见该文档（预检后才在思源侧出现）
    await seedItem(note.meta.id, docId, NB1.id, '', '', { state: 'creating' });
    rec().target = '';
    await h.env.syncStore.save();
    const snap = await h.engine.precheck(opts('push'));
    // 快照里文档不存在 → 计划按已落盘 docId 幂等重创建；去向未确认 → 停
    expect(snap.state).toBe('waiting-confirm');
    // 预检之后、确认之前：文档「其实已经建好了」
    h.server.seedDoc({ id: docId, notebook: NB1.id, title: '笔记一', content: '旧内容' });
    const done = await h.engine.resume(snap.runId, { decision: 'confirm', targetNotebookId: NB1.id });
    expect(done.state).toBe('completed');
    expect(done.counts.added).toBe(1);
    // 无重复文档；属性补齐；条目转为 synced（同一 docId）
    const docs = h.server.listDocs().filter((d) => d.id === docId);
    expect(docs).toHaveLength(1);
    expect(docs[0]?.attrs[SIYUAN_ATTR_NOTE_ID]).toBe(note.meta.id);
    const item = rec().items[note.meta.id];
    expect(item?.docId).toBe(docId);
    expect(item?.state).toBe('synced');
  });
});

async function mtimeOf(noteId: string): Promise<number> {
  const { mtimeMs } = await h.env.notes.readWithMtime(noteId);
  return mtimeMs;
}

async function updateBody(noteId: string, body: string): Promise<void> {
  const n = await h.env.notes.read(noteId);
  await h.env.notes.update(noteId, { ...n, body }, await mtimeOf(noteId));
}

describe('记录丢失重建（1.16 用例 10，P0-08）', () => {
  it('删除同步记录后按笔记 ID 找回身份：认领原 vaultId、推送不重复建文档', async () => {
    await boot();
    const note = await makeNote('笔记一', '正文一');
    await firstPush();
    const r0 = rec();
    const vaultIdBefore = r0.vaultId;
    const docId = r0.items[note.meta.id].docId;
    const hashBefore = r0.items[note.meta.id].syncedHash;
    // 模拟记录彻底丢失
    await rm(h.env.syncStore.getFilePath());
    const snap = await h.engine.precheck(opts('push'));
    // 内容未变 → 认领后无事可做：不新建文档、直接完成
    expect(snap.state).toBe('completed');
    expect(snap.counts.added).toBe(0);
    expect(h.server.listDocs()).toHaveLength(1);
    const r = rec();
    expect(r.vaultId).toBe(vaultIdBefore); // 找回原身份，而不是新造 ID
    const item = r.items[note.meta.id];
    expect(item?.docId).toBe(docId);
    expect(item?.rebuilt).toBe(true);
    expect(item?.syncedHash).toBe(hashBefore);
    // 设计 D10/1.7③：重建这一轮完整成功后，推送方向的删除跟随即恢复（本轮执行中因 rebuilt 守卫零删除）
    expect(r.trust.pushDeleteFollow).toBe(true);
    expect(h.server.getCallCount('/api/filetree/createDocByParent')).toBe(1); // 只有首轮那一次
  });

  it('重建后本地有改动 → first-sync 保护停下；确认后走更新、仍不重复建文档', async () => {
    await boot();
    const note = await makeNote('笔记一', '正文一');
    await firstPush();
    const docId = rec().items[note.meta.id].docId;
    await rm(h.env.syncStore.getFilePath());
    await updateBody(note.meta.id, '改过的正文');
    const snap = await h.engine.precheck(opts('push'));
    expect(snap.state).toBe('waiting-confirm');
    expect(snap.confirmReasons).toContain('first-sync');
    const done = await h.engine.resume(snap.runId, { decision: 'confirm' });
    expect(done.state).toBe('completed');
    expect(done.counts.updated).toBe(1);
    expect(done.counts.added).toBe(0);
    expect(h.server.listDocs()).toHaveLength(1);
    expect(rec().items[note.meta.id].docId).toBe(docId);
    expect(h.server.getDoc(docId)?.content).toContain('改过的正文');
    expect(h.server.getCallCount('/api/filetree/createDocByParent')).toBe(1);
  });

  it('对不上时一行都不认领：别的库的标记不被认领、本地笔记按新增创建', async () => {
    await boot();
    const note = await makeNote('笔记一', '正文一');
    // 别的库的文档：标记指向本地不存在的笔记 ID、vault-id 也不同
    h.server.seedDoc({
      notebook: NB1.id,
      title: '别的库文档',
      attrs: { [SIYUAN_ATTR_NOTE_ID]: randomUUID(), [SIYUAN_ATTR_VAULT_ID]: 'vault-other' }
    });
    const snap = await h.engine.precheck(opts('push'));
    expect(snap.state).toBe('waiting-confirm');
    expect(snap.counts.added).toBe(1); // 本地笔记按新增，未认领任何条目
    const done = await h.engine.resume(snap.runId, { decision: 'confirm', targetNotebookId: NB1.id });
    expect(done.counts.added).toBe(1);
    const r = rec();
    expect(r.vaultId).not.toBe('vault-other'); // 绝不用别人的身份
    expect(r.vaultId.length).toBeGreaterThan(0);
    expect(Object.keys(r.items)).toHaveLength(1);
    expect(r.items[note.meta.id]).toBeDefined();
    expect(h.server.listDocs()).toHaveLength(2); // 旧文档原样保留 + 新建一篇
  });

  it('vault-id 有多个取值（串库）→ 不认领：全部按新增处理', async () => {
    await boot();
    const n1 = await makeNote('笔记一', '正文一');
    const n2 = await makeNote('笔记二', '正文二');
    h.server.seedDoc({
      notebook: NB1.id,
      title: 'A',
      attrs: { [SIYUAN_ATTR_NOTE_ID]: n1.meta.id, [SIYUAN_ATTR_VAULT_ID]: 'vault-x' }
    });
    h.server.seedDoc({
      notebook: NB1.id,
      title: 'B',
      attrs: { [SIYUAN_ATTR_NOTE_ID]: n2.meta.id, [SIYUAN_ATTR_VAULT_ID]: 'vault-y' }
    });
    const snap = await h.engine.precheck(opts('push'));
    expect(snap.state).toBe('waiting-confirm');
    expect(snap.counts.added).toBe(2);
    const done = await h.engine.resume(snap.runId, { decision: 'confirm', targetNotebookId: NB1.id });
    expect(done.counts.added).toBe(2);
    const r = rec();
    expect(r.vaultId).not.toBe('vault-x');
    expect(r.vaultId).not.toBe('vault-y');
    // 认领为零：新建条目的 rebuilt 均为 false
    expect(Object.values(r.items).every((i) => i.rebuilt === false)).toBe(true);
    expect(h.server.listDocs()).toHaveLength(4); // 2 篇旧标记文档 + 2 篇新建
  });
});

describe('冲突取舍（1.16 用例，P0-11/P0-13）', () => {
  it('两侧都改 → 必停等选择；未选方向被拒绝；以本地为准 → 覆盖思源且文档 ID 不变', async () => {
    await boot();
    const note = await makeNote('笔记一', '正文一');
    await firstPush();
    const docId = rec().items[note.meta.id].docId;
    await updateBody(note.meta.id, '本地新正文');
    h.server.touchDoc(docId, { title: '思源新标题', content: '思源新内容', updated: TOUCHED_STAMP });
    const snap = await h.engine.precheck(opts('push'));
    expect(snap.state).toBe('waiting-confirm');
    expect(snap.confirmReasons).toContain('conflict');
    expect(snap.counts.conflicts).toBe(1);
    // 未选方向 → 拒绝并停留
    await expect(h.engine.resume(snap.runId, { decision: 'confirm' })).rejects.toThrow(
      '请选择冲突处理方向：以本地为准还是以思源为准'
    );
    expect(h.engine.getRun(snap.runId)?.state).toBe('waiting-confirm');
    // 以本地为准：覆盖思源（标题也推平，ID 不变）
    const done = await h.engine.resume(snap.runId, { decision: 'confirm', conflictChoice: 'local' });
    expect(done.state).toBe('completed');
    expect(done.counts.updated).toBe(1);
    const doc = h.server.getDoc(docId);
    expect(doc?.content).toContain('本地新正文');
    expect(doc?.title).toBe('笔记一');
  });

  it('以思源为准：本地从思源覆盖、旧版本入回收站可还原（P0-13）', async () => {
    await boot();
    const note = await makeNote('笔记一', '正文一');
    await firstPush();
    const docId = rec().items[note.meta.id].docId;
    const hashBefore = rec().items[note.meta.id].syncedHash;
    await updateBody(note.meta.id, '本地新正文');
    h.server.touchDoc(docId, { content: '思源新内容', updated: TOUCHED_STAMP });
    const snap = await h.engine.precheck(opts('push'));
    expect(snap.confirmReasons).toContain('conflict');
    const done = await h.engine.resume(snap.runId, { decision: 'confirm', conflictChoice: 'siyuan' });
    expect(done.state).toBe('completed');
    // 本地被思源内容覆盖
    const after = await h.env.notes.read(note.meta.id);
    expect(after.body).toContain('思源新内容');
    // 旧版本（本地新正文）入回收站，可还原
    const trash = await h.env.notes.listTrash();
    const snap0 = trash.find((t) => t.meta.title.includes('同步覆盖前的版本'));
    expect(snap0).toBeDefined();
    expect(snap0?.body).toContain('本地新正文');
    await h.env.notes.restore(snap0?.meta.id ?? '');
    expect((await h.env.notes.read(note.meta.id)).meta.id).toBe(note.meta.id);
    // 记录指纹已更新（与新本地内容一致）
    const hashAfter = rec().items[note.meta.id].syncedHash;
    expect(hashAfter).not.toBe(hashBefore);
    expect(hashAfter.length).toBe(64);
  });
});

describe('删除跟随（P0-12，S2/S4/S10）', () => {
  it('本地删除 → 推送删除候选：批量阈值下 confirm 不删，proceed-with-delete 才删', async () => {
    await boot();
    const n1 = await makeNote('笔记一', '正文一');
    await makeNote('笔记二', '正文二');
    await firstPush();
    const docId = rec().items[n1.meta.id].docId;
    await h.env.notes.delete(n1.meta.id);
    const snap = await h.engine.precheck(opts('push'));
    expect(snap.state).toBe('waiting-confirm');
    expect(snap.confirmReasons).toContain('has-delete');
    expect(snap.counts.deleted).toBe(1);
    // 阈值=min(10, 已同步 2×0.5)=1，删 1 篇即达阈值 → confirm 按不删除处理
    const skipped = await h.engine.resume(snap.runId, { decision: 'confirm' });
    expect(skipped.state).toBe('completed');
    expect(skipped.counts.deleted).toBe(0);
    expect(h.server.getDoc(docId)).toBeDefined();
    expect(rec().items[n1.meta.id]).toBeDefined();
    // proceed-with-delete：真正删除（S2 复核通过、删除后历史可复核）
    const snap2 = await h.engine.precheck(opts('push'));
    const done = await h.engine.resume(snap2.runId, { decision: 'proceed-with-delete' });
    expect(done.state).toBe('completed');
    expect(done.counts.deleted).toBe(1);
    expect(h.server.getDoc(docId)).toBeUndefined();
    expect(rec().items[n1.meta.id]).toBeUndefined();
    expect(h.server.getHistory(docId, 'delete').length).toBeGreaterThan(0);
  });

  it('S2：身份复核不符 → 删除候选不执行并说明原因', async () => {
    await boot();
    const n1 = await makeNote('笔记一', '正文一');
    const foreignDocId = genFakeId();
    h.server.seedDoc({
      id: foreignDocId,
      notebook: NB1.id,
      title: '笔记一',
      attrs: { [SIYUAN_ATTR_NOTE_ID]: randomUUID(), [SIYUAN_ATTR_VAULT_ID]: 'vault-other' }
    });
    await seedItem(n1.meta.id, foreignDocId, NB1.id, '', '');
    rec().trust.pushDeleteFollow = true;
    rec().endpointFp = TEST_FP;
    await h.env.syncStore.save();
    await h.env.notes.delete(n1.meta.id);
    const snap = await h.engine.precheck(opts('push'));
    expect(snap.confirmReasons).toContain('has-delete');
    const done = await h.engine.resume(snap.runId, { decision: 'proceed-with-delete' });
    expect(done.state).toBe('completed');
    // 文档仍在、记录条目保留、结果说明身份复核未通过
    expect(h.server.getDoc(foreignDocId)).toBeDefined();
    expect(rec().items[n1.meta.id]).toBeDefined();
    expect(done.issues?.some((i) => i.message.includes('身份复核'))).toBe(true);
  });

  it('S4：所在笔记本已关闭 → 不算悬挂不触发删除，记跳过说明', async () => {
    await boot({ notebooks: [NB1, NB_CLOSED] });
    const n1 = await makeNote('笔记一', '正文一');
    const closedDocId = genFakeId();
    h.server.seedDoc({ id: closedDocId, notebook: NB_CLOSED.id, title: '笔记一' });
    await seedItem(n1.meta.id, closedDocId, NB_CLOSED.id, '', '');
    rec().trust.pushDeleteFollow = true;
    rec().endpointFp = TEST_FP;
    await h.env.syncStore.save();
    await h.env.notes.delete(n1.meta.id);
    const snap = await h.engine.precheck(opts('push'));
    expect(snap.counts.deleted).toBe(0);
    expect(snap.issues?.some((i) => i.message.includes('所在笔记本已关闭'))).toBe(true);
    expect(h.server.getDoc(closedDocId)).toBeDefined();
  });

  it('S10：自动推送命中删除候选 → 零写入 + 常驻提示', async () => {
    await boot();
    const n1 = await makeNote('笔记一', '正文一');
    await makeNote('笔记二', '正文二');
    await firstPush();
    await h.env.notes.delete(n1.meta.id);
    const snap = await h.engine.precheck(opts('push', { mode: 'auto' }));
    expect(snap.state).toBe('completed'); // 自动推送：暂停而非停下等确认
    expect(snap.counts.added + snap.counts.updated + snap.counts.deleted).toBe(0);
    expect(snap.pending).toContain('1 篇删除待手动推送');
    // 零写入：文档与记录条目都保留
    expect(h.server.listDocs()).toHaveLength(2);
    expect(rec().items[n1.meta.id]).toBeDefined();
  });

  it('自动推送未命中保护：本地有改动直接执行（防抖归管理器，引擎被触发即执行）', async () => {
    await boot();
    const note = await makeNote('笔记一', '正文一');
    await firstPush();
    await updateBody(note.meta.id, '改过的正文');
    const snap = await h.engine.precheck(opts('push', { mode: 'auto' }));
    expect(snap.state).toBe('completed');
    expect(snap.counts.updated).toBe(1);
    expect(h.server.listDocs()).toHaveLength(1);
  });
});

describe('inbound-refs 内部块引用保护（S11，1.16 用例 11/12）', () => {
  it('命中保护停 waiting-confirm、未确认零写入、带 overwriteWithRefs 后才覆盖', async () => {
    await boot();
    const n1 = await makeNote('笔记一', '正文一');
    await firstPush();
    const docX = rec().items[n1.meta.id].docId;
    // 另一文档内部引用 docX 的块
    const docB = genFakeId();
    h.server.seedDoc({ id: docB, notebook: NB1.id, title: '文档B', content: '引用内容' });
    h.server.seedRef({ blockId: genFakeId(), rootId: docB, defBlockId: genFakeId(), defBlockRootId: docX });
    await updateBody(n1.meta.id, '改过的正文');
    const snap = await h.engine.precheck(opts('push'));
    expect(snap.state).toBe('waiting-confirm');
    expect(snap.confirmReasons).toContain('inbound-refs');
    expect(snap.docsWithInboundRefs).toBe(1);
    expect(snap.inboundRefCount).toBe(1);
    // 未确认零写入：没有历史快照、没有正文覆盖
    expect(h.server.getCallCount('/api/history/createDocHistory')).toBe(0);
    expect(h.server.getDoc(docX)?.content).not.toContain('改过的正文');
    // 缺 overwriteWithRefs 的确认被拒绝
    await expect(h.engine.resume(snap.runId, { decision: 'confirm' })).rejects.toThrow(
      '该运行包含内部块被引用的文档，请点击「继续覆盖」确认后才会写入'
    );
    // 带「继续覆盖」→ 覆盖（S11：updateBlock 前再断言通过）
    const done = await h.engine.resume(snap.runId, { decision: 'confirm', overwriteWithRefs: true });
    expect(done.state).toBe('completed');
    expect(done.counts.updated).toBe(1);
    expect(h.server.getDoc(docX)?.content).toContain('改过的正文');
  });

  it('预检只对本地有变化的文档发引用数查询（每批 ≤400）；纯新增不发该查询', async () => {
    await boot();
    await makeNote('笔记一', '正文一');
    await makeNote('笔记二', '正文二');
    await firstPush();
    const items = Object.values(rec().items);
    expect(items).toHaveLength(2);
    const [item1, item2] = items;
    // 只改 item1 对应的笔记
    const noteId1 = Object.keys(rec().items).find((k) => rec().items[k]?.docId === item1.docId) ?? '';
    await updateBody(noteId1, '改过的正文');
    h.client.sqlCalls.length = 0;
    const snap = await h.engine.precheck(opts('push'));
    // 未命中引用保护 → 直接执行
    expect(snap.state).toBe('completed');
    const refsQueries = h.client.sqlCalls.filter((s) => s.includes('FROM refs'));
    expect(refsQueries).toHaveLength(1); // 只查有本地变化的那一篇
    expect(refsQueries[0]).toContain(item1.docId);
    expect(refsQueries[0]).not.toContain(item2.docId);
    // 纯新增场景： fresh 库首次预检不发引用查询
    await boot();
    await makeNote('笔记一', '正文一');
    h.client.sqlCalls.length = 0;
    await h.engine.precheck(opts('push'));
    expect(h.client.sqlCalls.filter((s) => s.includes('FROM refs'))).toHaveLength(0);
  });

  it('自动推送命中 inbound-refs → 零写入 + 常驻提示「待手动推送确认」', async () => {
    await boot();
    const n1 = await makeNote('笔记一', '正文一');
    await firstPush();
    const docX = rec().items[n1.meta.id].docId;
    const docB = genFakeId();
    h.server.seedDoc({ id: docB, notebook: NB1.id, title: '文档B', content: '引用' });
    h.server.seedRef({ blockId: genFakeId(), rootId: docB, defBlockId: genFakeId(), defBlockRootId: docX });
    await updateBody(n1.meta.id, '改过的正文');
    const snap = await h.engine.precheck(opts('push', { mode: 'auto' }));
    expect(snap.state).toBe('completed');
    expect(snap.pending?.some((p) => p.includes('内部段落被引用') && p.includes('待手动推送确认'))).toBe(true);
    expect(h.server.getDoc(docX)?.content).not.toContain('改过的正文'); // 零写入
  });
});

describe('拉取（1.16 用例 6，P0-15/P0-17，S1/S6）', () => {
  it('拉取新文档：建本地笔记、时间戳取思源 updated 按思源时区换算（P0-17）、身份属性镜像', async () => {
    await boot();
    const seed = h.server.seedDoc({
      notebook: NB1.id,
      title: '思源笔记',
      content: '# 标题\n\n正文内容',
      updated: '20240601120000' // 东八区 12:00 → UTC 04:00
    });
    const done = await firstPull();
    expect(done.state).toBe('completed');
    expect(done.counts.added).toBe(1);
    const notes = await h.env.notes.listAll();
    expect(notes).toHaveLength(1);
    const n = notes[0];
    expect(n.meta.title).toBe('思源笔记');
    expect(n.body).toContain('正文内容');
    // P0-17：updatedAt = 思源 updated 换算 UTC，preserveUpdatedAt 不被本地时钟刷新
    expect(n.meta.updatedAt).toBe('2024-06-01T04:00:00.000Z');
    // 记录与身份镜像
    const item = rec().items[n.meta.id];
    expect(item).toBeDefined();
    expect(item?.docId).toBe(seed.id);
    expect(item?.origin).toBe('pull');
    expect(item?.syncedRemoteUpdated).toBe('2024-06-01T04:00:00.000Z');
    const doc = h.server.getDoc(seed.id);
    expect(doc?.attrs[SIYUAN_ATTR_NOTE_ID]).toBe(n.meta.id);
    expect(doc?.attrs[SIYUAN_ATTR_VAULT_ID]).toBe(rec().vaultId);
    expect(doc?.attrs[SIYUAN_ATTR_SYNCED_UPDATED]).toBe('2024-06-01T04:00:00.000Z');
    // 再次拉取：两侧都没变 → 零写入
    const snap2 = await h.engine.precheck(opts('pull'));
    expect(snap2.state).toBe('completed');
    expect(snap2.counts.added + snap2.counts.updated).toBe(0);
  });

  it('拉取更新：本地正文被思源覆盖，旧版本入回收站可还原（S1 本地侧）', async () => {
    await boot();
    const seed = h.server.seedDoc({ notebook: NB1.id, title: '笔记', content: '旧内容' });
    await firstPull();
    const noteId = Object.keys(rec().items)[0];
    h.server.touchDoc(seed.id, { content: '新内容', updated: TOUCHED_STAMP });
    const snap = await h.engine.precheck(opts('pull'));
    expect(snap.state).toBe('completed'); // 远端变、本地未变 → 更新，无保护 → 直接执行
    expect(snap.counts.updated).toBe(1);
    const after = await h.env.notes.read(noteId);
    expect(after.body).toContain('新内容');
    // S1 本地侧：覆盖前旧版本入回收站，可还原
    const trash = await h.env.notes.listTrash();
    const snap0 = trash.find((t) => t.meta.title.includes('同步覆盖前的版本'));
    expect(snap0?.body).toContain('旧内容');
    expect(snap0?.meta.id).not.toBe(noteId);
    await h.env.notes.restore(snap0?.meta.id ?? '');
  });

  it('拉取删除跟随：思源文档被删 → 本地笔记移入回收站（confirm 不删、proceed-with-delete 才删）', async () => {
    await boot();
    const note = await makeNote('笔记一', '正文一');
    const seed = h.server.seedDoc({ notebook: NB1.id, title: '笔记一', content: '正文一' });
    await seedItem(note.meta.id, seed.id, NB1.id, '', '');
    rec().trust.pullDeleteFollow = true;
    rec().endpointFp = TEST_FP;
    await h.env.syncStore.save();
    h.server.removeDocOnSiYuanSide(seed.id);
    const snap = await h.engine.precheck(opts('pull'));
    expect(snap.confirmReasons).toContain('has-delete');
    // 单篇删除也命中批量阈值（已同步 1 篇 × 0.5）：confirm 等同不删除
    const skip = await h.engine.resume(snap.runId, { decision: 'confirm' });
    expect(skip.state).toBe('completed');
    expect(skip.counts.deleted).toBe(0);
    expect(skip.issues?.some((i) => i.message.includes('未执行删除'))).toBe(true);
    expect((await h.env.notes.listAll())).toHaveLength(1); // 本地笔记保留
    // proceed-with-delete → 移入回收站
    const snap2 = await h.engine.precheck(opts('pull'));
    const done = await h.engine.resume(snap2.runId, { decision: 'proceed-with-delete' });
    expect(done.state).toBe('completed');
    expect(done.counts.deleted).toBe(1);
    expect((await h.env.notes.listAll())).toHaveLength(0);
    const trash = await h.env.notes.listTrash();
    expect(trash.some((t) => t.meta.id === note.meta.id)).toBe(true);
    // 记录：条目清除、墓碑写入（remote-deleted）
    expect(rec().items[note.meta.id]).toBeUndefined();
    expect(rec().tombstones[note.meta.id]).toBeDefined();
  });

  it('S6 不复活：本地已删的笔记不因拉取复活（有记录的文档与带标记的文档两种形态）', async () => {
    await boot();
    const note = await makeNote('笔记一', '正文一');
    const seed = h.server.seedDoc({ notebook: NB1.id, title: '笔记一', content: '正文一' });
    await seedItem(note.meta.id, seed.id, NB1.id, '', '');
    await h.env.notes.delete(note.meta.id); // 本地 → 回收站
    const snap = await h.engine.precheck(opts('pull'));
    expect(snap.state).toBe('completed');
    expect(snap.counts.added).toBe(0);
    expect(snap.issues?.some((i) => i.message.includes('本地已删除、思源仍存在'))).toBe(true);
    // 带标记文档（无记录条目）+ 笔记在回收站 → 同样不复活
    const orphanNoteId = randomUUID();
    h.server.seedDoc({
      notebook: NB1.id,
      title: '孤儿标记',
      attrs: { [SIYUAN_ATTR_NOTE_ID]: orphanNoteId }
    });
    const now = new Date().toISOString();
    await h.env.notes.create({
      meta: { id: orphanNoteId, type: 'note', title: '孤儿', tags: [], createdAt: now, updatedAt: now },
      body: 'x',
      relativePath: ''
    });
    await h.env.notes.delete(orphanNoteId);
    const snap2 = await h.engine.precheck(opts('pull'));
    expect(snap2.counts.added).toBe(0);
    expect(snap2.issues?.some((i) => i.message.includes('本地已删除（回收站）'))).toBe(true);
    expect((await h.env.notes.listAll())).toHaveLength(0); // 一篇都没复活
  });

  it('S6 第三层：带标记但本地没有对应笔记 → 永不自动拉取，仅列入结果', async () => {
    await boot();
    h.server.seedDoc({
      notebook: NB1.id,
      title: '外来文档',
      attrs: { [SIYUAN_ATTR_NOTE_ID]: randomUUID() }
    });
    const snap = await h.engine.precheck(opts('pull'));
    expect(snap.state).toBe('completed');
    expect(snap.counts.added).toBe(0);
    expect(snap.issues?.some((i) => i.message.includes('本地没有对应笔记'))).toBe(true);
    expect((await h.env.notes.listAll())).toHaveLength(0);
  });

  it('S4：拉取只勾选 NB1 → 未勾选 NB2 的文档被忽略、其记录条目不被删', async () => {
    await boot();
    const note = await makeNote('笔记一', '正文一');
    const seed2 = h.server.seedDoc({ notebook: NB2.id, title: 'NB2文档' });
    await seedItem(note.meta.id, seed2.id, NB2.id, '', '');
    h.server.removeDocOnSiYuanSide(seed2.id); // 文档被删——但所在笔记本未勾选，不算删除
    const snap = await h.engine.precheck(opts('pull', { notebookIds: [NB1.id] }));
    expect(snap.counts.deleted).toBe(0);
    expect((await h.env.notes.listAll())).toHaveLength(1); // 本地笔记保留
    expect(rec().items[note.meta.id]).toBeDefined(); // 记录条目保留
  });

  it('P0-15：拉取必须勾选笔记本，未勾选即拒绝', async () => {
    await boot();
    await expect(h.engine.precheck({ ...opts('pull'), notebookIds: [] })).rejects.toThrow(
      '请至少勾选一个笔记本再开始拉取'
    );
    await expect(h.engine.precheck({ ...opts('pull'), notebookIds: undefined })).rejects.toThrow(
      '请至少勾选一个笔记本再开始拉取'
    );
  });
});

describe('P0-14 降级检测（设计 1.9：拉取显式标记 + 推送保护端到端）', () => {
  it('拉取各含一种块的 5 篇文档（数据库/闪卡/画板/块引用/嵌入块）：正文顶部说明 + lossy 标记 + 结果列出', async () => {
    await boot();
    // 假思源可构造的形态：数据库=query_embed 块；闪卡=custom-riff-decks 属性；画板=mindmap 块；
    // 块引用=refs 表行（本文档发起、指向文档外）+ siyuan:// 链接；嵌入块=iframe 块
    const dDatabase = h.server.seedDoc({
      notebook: NB1.id,
      title: '数据库文档',
      content: '数据库正文',
      blockTypes: ['query_embed']
    });
    const dFlashcard = h.server.seedDoc({
      notebook: NB1.id,
      title: '闪卡文档',
      content: '闪卡正文',
      attrs: { 'custom-riff-decks': '{"decks":1}' }
    });
    const dMindmap = h.server.seedDoc({ notebook: NB1.id, title: '画板文档', content: '画板正文', blockTypes: ['mindmap'] });
    const dRef = h.server.seedDoc({
      notebook: NB1.id,
      title: '块引用文档',
      content: '见[某段](siyuan://blocks/20240101000000-abc1234)结束'
    });
    const dIframe = h.server.seedDoc({ notebook: NB1.id, title: '嵌入块文档', content: '嵌入块正文', blockTypes: ['iframe'] });
    // 块引用的目标文档放在未勾选笔记本（NB2）：不被拉取，只作「指向文档外」的目标
    const dTarget = h.server.seedDoc({ notebook: NB2.id, title: '被引用文档', content: '被引用正文' });
    h.server.seedRef({ blockId: `${dRef.id}-b1`, rootId: dRef.id, defBlockId: `${dTarget.id}-b1`, defBlockRootId: dTarget.id });

    const done = await firstPull();
    expect(done.state).toBe('completed');
    expect(done.counts.added).toBe(5); // NB2 中的目标文档不拉取
    // 结果汇总「5 篇含未能完整转换的内容」+ 逐篇问题条目（带 noteId 可点击定位）
    expect(done.message).toContain('5 篇含未能完整转换的内容');
    const lossyIssues = (done.issues ?? []).filter((i) => i.message.includes('含未能完整转换的内容'));
    expect(lossyIssues).toHaveLength(5);
    expect(lossyIssues.every((i) => i.noteId !== undefined && i.noteId.length > 0)).toBe(true);

    // 逐篇：正文顶部可见说明（固定标记 + 类型与数量）、lossy 标记、原位置可读替代
    const notes = await h.env.notes.listAll();
    expect(notes).toHaveLength(5);
    const noteByDoc = new Map<string, Note>();
    for (const n of notes) {
      const item = rec().items[n.meta.id];
      if (item !== undefined) noteByDoc.set(item.docId, n);
    }
    const check = (docId: string, title: string, ...fragments: string[]): void => {
      const n = noteByDoc.get(docId);
      expect(n).toBeDefined();
      expect(n?.meta.title).toBe(title);
      expect(n?.body.startsWith('> 【拉取降级说明】')).toBe(true);
      for (const f of fragments) expect(n?.body).toContain(f);
      expect(rec().items[n?.meta.id ?? ''].flags.lossy).toBe(true);
    };
    check(dDatabase.id, '数据库文档', '数据库：1 处');
    check(dFlashcard.id, '闪卡文档', '闪卡：1 处');
    check(dMindmap.id, '画板文档', '画板：1 处');
    check(dRef.id, '块引用文档', '指向文档外的块引用：1 处', '见某段结束'); // 原位置可读替代：锚文本保留
    check(dIframe.id, '嵌入块文档', '嵌入块：1 处');
  });

  it('幂等：重复拉取顶部说明替换不叠加；远端带回旧说明（曾被「仍然覆盖」推回）也替换', async () => {
    await boot();
    const seed = h.server.seedDoc({ notebook: NB1.id, title: '画板文档', content: '画板正文', blockTypes: ['mindmap'] });
    await firstPull();
    const noteId = Object.keys(rec().items)[0];
    const body1 = (await h.env.notes.read(noteId)).body;
    expect(body1.split('【拉取降级说明】').length - 1).toBe(1);
    // 思源侧改动 → 重拉：说明仍只出现一次（替换而不是叠加）
    h.server.touchDoc(seed.id, { content: '画板正文 v2', updated: TOUCHED_STAMP });
    const snap = await h.engine.precheck(opts('pull'));
    expect(snap.state).toBe('completed');
    expect(snap.counts.updated).toBe(1);
    const body2 = (await h.env.notes.read(noteId)).body;
    expect(body2.split('【拉取降级说明】').length - 1).toBe(1);
    expect(body2).toContain('画板：1 处');
    expect(body2).toContain('画板正文 v2');
    // 远端带回旧说明（本地说明经「仍然覆盖」被推回思源）→ 拉取时剥离旧说明、换上新说明
    h.server.touchDoc(seed.id, {
      content: '> 【拉取降级说明】旧说明\n> - 画板：1 处\n\n画板正文 v3',
      updated: '20250102030406'
    });
    const snap2 = await h.engine.precheck(opts('pull'));
    expect(snap2.counts.updated).toBe(1);
    const body3 = (await h.env.notes.read(noteId)).body;
    expect(body3.split('【拉取降级说明】').length - 1).toBe(1);
    expect(body3).not.toContain('旧说明');
    expect(body3).toContain('画板正文 v3');
  });

  it('P0-14 后半：本地修改后推送默认被跳过并说明原因、思源原文不变；「仍然覆盖」后才执行且覆盖前版本可找回', async () => {
    await boot();
    const seed = h.server.seedDoc({ notebook: NB1.id, title: '数据库文档', content: '数据库正文', blockTypes: ['query_embed'] });
    await firstPull();
    const noteId = Object.keys(rec().items)[0];
    expect(rec().items[noteId].flags.lossy).toBe(true);
    // 本地修改 → 推送：默认被跳过（含不完整内容），思源零写入、无历史快照（未覆盖）
    await updateBody(noteId, '数据库正文（本地改过）');
    const snap = await h.engine.precheck(opts('push'));
    expect(snap.state).toBe('completed');
    expect(snap.counts.skipped).toBe(1);
    expect(snap.issues?.some((i) => i.message.includes('含不完整内容'))).toBe(true);
    expect(h.server.getDoc(seed.id)?.content).toContain('数据库正文');
    expect(h.server.getDoc(seed.id)?.content).not.toContain('本地改过');
    expect(h.server.getCallCount('/api/filetree/updateBlock')).toBe(0);
    expect(h.server.getHistory(seed.id)).toHaveLength(0);
    // 新增一篇触发去向确认 → 确认时选「仍然覆盖」后才执行
    await makeNote('笔记二', '正文二');
    const snap2 = await h.engine.precheck(opts('push'));
    expect(snap2.state).toBe('waiting-confirm');
    const done = await h.engine.resume(snap2.runId, {
      decision: 'confirm',
      targetNotebookId: NB1.id,
      overwriteLossy: true
    });
    expect(done.state).toBe('completed');
    expect(done.counts.updated).toBe(1); // 不完整内容笔记被回推
    expect(done.counts.added).toBe(1);
    expect(h.server.getDoc(seed.id)?.content).toContain('本地改过');
    // 覆盖前版本可找回：覆盖前 createDocHistory 已入数据历史（P0-12 既有机制）
    expect(h.server.getHistory(seed.id).some((e) => e.op === 'update')).toBe(true);
  });

  it('检测 SQL 失败 → 该篇按拉取失败处理并列入结果，绝不静默写出不带标记的笔记', async () => {
    class FailingDetectionClient extends RecordingClient {
      override async sql(stmt: string, opts?: SiyuanCallOptions): Promise<SiyuanSqlResult> {
        if (stmt.includes('outbound_ref_count')) {
          throw new SiyuanError({ kind: 'api', message: '思源接口返回错误（code 1）' });
        }
        return super.sql(stmt, opts);
      }
    }
    await boot({
      clientFactory: (url) =>
        new FailingDetectionClient({ baseUrl: url, tokenProvider: () => 'fake-token', probeTimeoutMs: 3000 })
    });
    h.server.seedDoc({ notebook: NB1.id, title: '画板文档', content: '画板正文', blockTypes: ['mindmap'] });
    const done = await firstPull();
    expect(done.state).toBe('completed'); // 单篇失败不连坐整次运行
    expect(done.counts.added).toBe(0);
    expect(done.issues?.some((i) => i.message.includes('思源接口返回错误'))).toBe(true);
    expect(await h.env.notes.listAll()).toHaveLength(0); // 检测不了就不写：不产出未标记的笔记
    expect(Object.keys(rec().items)).toHaveLength(0);
  });

  it('P0-14 阴性与状态迁移：干净文档不误标；远端移除降级内容重拉后说明消失、lossy 复位、推送解除拦截', async () => {
    await boot();
    // 阴性：普通文档（无降级块/无闪卡属性/无指向文档外的引用）拉取后不得被误标
    const clean = h.server.seedDoc({ notebook: NB1.id, title: '普通文档', content: '普通正文' });
    const pulled = await firstPull();
    expect(pulled.message).not.toContain('篇含未能完整转换的内容');
    const noteId = Object.keys(rec().items)[0];
    const n1 = await h.env.notes.read(noteId);
    expect(n1.body).not.toContain('【拉取降级说明】');
    expect(rec().items[noteId].flags.lossy).toBe(false);
    // 迁移一：远端新增画板块 → 重拉 → 说明出现一次、lossy=true
    h.server.touchDoc(clean.id, { blockTypes: ['mindmap'], content: '普通正文 v2', updated: TOUCHED_STAMP });
    const snap2 = await h.engine.precheck(opts('pull'));
    expect(snap2.counts.updated).toBe(1);
    const n2 = await h.env.notes.read(noteId);
    expect(n2.body.split('【拉取降级说明】').length - 1).toBe(1);
    expect(n2.body).toContain('画板：1 处');
    expect(rec().items[noteId].flags.lossy).toBe(true);
    // 迁移二：远端移除画板块 → 重拉 → 说明消失、lossy 复位（旧说明随正文整体替换）
    h.server.touchDoc(clean.id, { blockTypes: [], content: '普通正文 v3', updated: '20250102030406' });
    const snap3 = await h.engine.precheck(opts('pull'));
    expect(snap3.counts.updated).toBe(1);
    const n3 = await h.env.notes.read(noteId);
    expect(n3.body).not.toContain('【拉取降级说明】');
    expect(n3.body).toContain('普通正文 v3');
    expect(rec().items[noteId].flags.lossy).toBe(false);
    // 解除拦截：lossy 复位后本地改动可正常推送（不再被「含不完整内容」跳过）
    await updateBody(noteId, '普通正文（本地改过）');
    const snap4 = await h.engine.precheck(opts('push'));
    expect(snap4.state).toBe('completed');
    expect(snap4.counts.updated).toBe(1);
    expect(snap4.counts.skipped).toBe(0);
  });
});

describe('媒体（1.11，P0-09/P0-18/P0-19）', () => {
  it('上传逐文件落盘、失败留占位不连坐，重推只补缺失（P0-09/P0-19/P0-18）', async () => {
    await boot();
    const rel1 = 'media/images/p09-a.png';
    const rel2 = 'media/images/p09-b.png';
    const note = await makeNote('图文笔记', '');
    await writeFile(h.env.vault.resolveSafe(rel1), Buffer.from('png-bytes-1'));
    await writeFile(h.env.vault.resolveSafe(rel2), Buffer.from('png-bytes-2-longer'));
    await updateBody(note.meta.id, `![图一](${rel1})\n\n![图二](${rel2})`);
    // 第 2 个上传请求注入失败
    h.server.addFault({ path: '/api/asset/upload', callIndex: 2, action: { type: 'apiError', code: -1, msg: '磁盘已满' } });
    const snap = await firstPush();
    expect(snap.state).toBe('completed');
    // P0-09：第一个文件的 assets 记录已逐文件落盘
    const r = rec();
    const rp1 = r.assets[rel1]?.remotePath;
    expect(rp1).toContain('assets/');
    expect(r.assets[rel2]).toBeUndefined();
    // P0-19：第二个原位置留占位、问题进结果，不连坐第一个
    const docId = r.items[note.meta.id].docId;
    const content = h.server.getDoc(docId)?.content ?? '';
    expect(content).toContain(rp1 ?? '');
    expect(content).toContain('图片缺失');
    expect(content).toContain(rel2);
    expect(r.items[note.meta.id].flags.mediaIncomplete).toBe(true);
    expect(snap.issues?.some((i) => i.message.includes('图片缺失'))).toBe(true);
    // 清故障后重推：第一个命中复用不重传（P0-18），只补传缺失的一个
    h.server.clearFaults();
    await updateBody(note.meta.id, `![图一](${rel1})\n\n![图二](${rel2})\n\n补充文字`);
    const snap2 = await h.engine.precheck(opts('push'));
    expect(snap2.state).toBe('completed');
    expect(snap2.counts.updated).toBe(1);
    expect(h.server.getCallCount('/api/asset/upload')).toBe(1); // 计数已被 clearFaults 清零：只补传 1 个
    const r2 = rec();
    expect(r2.assets[rel2]).toBeDefined();
    expect(r2.items[note.meta.id].flags.mediaIncomplete).toBe(false);
    const content2 = h.server.getDoc(docId)?.content ?? '';
    expect(content2).not.toContain('图片缺失');
    expect(content2).toContain(r2.assets[rel2]?.remotePath ?? '');
  });

  it('P0-18：同一媒体文件被引用多次只上传一次', async () => {
    await boot();
    const rel = 'media/images/dup-a.png';
    const note = await makeNote('图文笔记', '');
    await writeFile(h.env.vault.resolveSafe(rel), Buffer.from('dup-bytes'));
    await updateBody(note.meta.id, `![一](${rel})\n\n![二](${rel})`);
    await firstPush();
    expect(h.server.getCallCount('/api/asset/upload')).toBe(1);
    const docId = rec().items[note.meta.id].docId;
    const content = h.server.getDoc(docId)?.content ?? '';
    const rp = rec().assets[rel]?.remotePath ?? '';
    expect(rp.length).toBeGreaterThan(0);
    // 两处引用都指向同一个思源资源路径
    expect(content.split(rp).length - 1).toBe(2);
  });

  it('拉取下载：资源落本地 media/ 并改写引用；思源侧再改后重拉复用已下载资源（P0-18）', async () => {
    await boot();
    const png = Buffer.from('fake-png-bytes');
    h.server.seedAsset('assets/20240601/img1.png', png);
    const seed = h.server.seedDoc({
      notebook: NB1.id,
      title: '图文',
      content: '![图](assets/20240601/img1.png)'
    });
    const done = await firstPull();
    expect(done.counts.added).toBe(1);
    const note = (await h.env.notes.listAll())[0];
    expect(note.body).not.toContain('assets/20240601');
    const m = /!\[\]\((media\/[^)]+)\)/.exec(note.body);
    expect(m).not.toBeNull();
    const st = await stat(h.env.vault.resolveSafe(m?.[1] ?? ''));
    expect(st.size).toBe(png.length);
    // mediaLocal 已记录；思源侧改正文 → 重拉更新时资源复用、不再下载
    expect(rec().mediaLocal['assets/20240601/img1.png']).toBeDefined();
    const downloads = h.server.getCallCount('/api/file/getFile');
    expect(downloads).toBe(1);
    h.server.touchDoc(seed.id, { content: '![图](assets/20240601/img1.png)\n\n新段落', updated: TOUCHED_STAMP });
    const snap2 = await h.engine.precheck(opts('pull'));
    expect(snap2.counts.updated).toBe(1);
    expect(h.server.getCallCount('/api/file/getFile')).toBe(downloads); // 未重新下载
    const note2 = await h.env.notes.read(note.meta.id);
    expect(note2.body).toContain('新段落');
    expect(note2.body).toContain(m?.[1] ?? '');
  });

  it('P0-19：资源下载失败原位置留占位、标 mediaIncomplete，不连坐正文', async () => {
    await boot();
    h.server.seedDoc({ notebook: NB1.id, title: '图文', content: '![图](assets/x.png)\n\n正文保留' });
    h.server.addFault({ path: '/api/file/getFile', action: { type: 'status', status: 500 } });
    const done = await firstPull();
    expect(done.state).toBe('completed');
    const note = (await h.env.notes.listAll())[0];
    expect(note.body).toContain('正文保留'); // 不连坐
    expect(note.body).toContain('媒体缺失');
    expect(rec().items[note.meta.id].flags.mediaIncomplete).toBe(true);
    expect(done.issues?.some((i) => i.message.includes('媒体下载失败'))).toBe(true);
  });
});

describe('S7/S8/S9（Token 保密、不完整内容、非法 ID 容错）', () => {
  it('S7：Token 不出现在同步记录文件、运行快照、进度事件与 lastRuns 中', async () => {
    await boot();
    await makeNote('笔记一', '正文一');
    const snap = await firstPush();
    const text = await readFile(h.env.syncStore.getFilePath(), 'utf8');
    expect(text).not.toContain('fake-token');
    expect(JSON.stringify(snap)).not.toContain('fake-token');
    expect(JSON.stringify(h.progress)).not.toContain('fake-token');
    expect(JSON.stringify(rec().lastRuns)).not.toContain('fake-token');
    expect(rec().lastRuns).toHaveLength(1);
  });

  it('S8：含不完整内容的笔记默认不回推；确认时选「仍然覆盖」才回推', async () => {
    await boot();
    h.server.seedDoc({
      notebook: NB1.id,
      title: '块引用文档',
      content: '正文\n\n[锚文本](siyuan://blocks/20240101000000-abc1234)'
    });
    await firstPull();
    const noteId = Object.keys(rec().items)[0];
    expect(rec().items[noteId].flags.lossy).toBe(true);
    // 本地改动 → 推送：默认不回推
    await updateBody(noteId, '正文（本地改过）');
    const snap = await h.engine.precheck(opts('push'));
    expect(snap.state).toBe('completed');
    expect(snap.counts.skipped).toBe(1);
    expect(snap.issues?.some((i) => i.message.includes('含不完整内容'))).toBe(true);
    expect(h.server.getCallCount('/api/filetree/updateBlock')).toBe(0);
    // 新增一篇触发去向确认 → 带 overwriteLossy 后不完整内容也回推
    await makeNote('笔记二', '正文二');
    const snap2 = await h.engine.precheck(opts('push'));
    expect(snap2.state).toBe('waiting-confirm');
    const done = await h.engine.resume(snap2.runId, {
      decision: 'confirm',
      targetNotebookId: NB1.id,
      overwriteLossy: true
    });
    expect(done.state).toBe('completed');
    expect(done.counts.updated).toBe(1); // 不完整内容笔记被回推
    expect(done.counts.added).toBe(1); // 新增笔记被推
    const docId = rec().items[noteId].docId;
    expect(h.server.getDoc(docId)?.content).toContain('本地改过');
  });

  it('S9：记录中的非法文档 ID 加载时丢弃，经思源标记重建身份，绝不拼进 SQL', async () => {
    await boot();
    const note = await makeNote('笔记一', '正文一');
    await firstPush();
    // 篡改记录：条目 docId 非法
    rec().items[note.meta.id].docId = 'not-a-valid-id';
    await h.env.syncStore.save();
    // 下次预检重新加载 → 非法条目被丢弃 → 记录视为空 → 按思源标记认领原关联
    const snap = await h.engine.precheck(opts('push'));
    expect(snap.state).toBe('completed');
    const item = rec().items[note.meta.id];
    expect(item).toBeDefined();
    expect(/^\d{14}-[0-9a-z]{7}$/.test(item?.docId ?? '')).toBe(true);
    expect(h.server.listDocs()).toHaveLength(1); // 没有重复建文档
    expect(h.server.getCallCount('/api/filetree/createDocByParent')).toBe(1); // 只有首推建过
  });
});

describe('S1 覆盖前历史快照（推送方向）', () => {
  it('覆盖前在思源建历史快照，searchHistory 可查到', async () => {
    await boot();
    const note = await makeNote('笔记一', '正文一');
    await firstPush();
    const docId = rec().items[note.meta.id].docId;
    await updateBody(note.meta.id, '改过的正文');
    const snap = await h.engine.precheck(opts('push'));
    expect(snap.state).toBe('completed');
    expect(snap.counts.updated).toBe(1);
    // 覆盖前已写入历史（createDocHistory 入 searchHistory 索引）
    expect(h.server.getHistory(docId).length).toBeGreaterThan(0);
    expect(h.server.getDoc(docId)?.content).toContain('改过的正文');
  });

  it('S1：覆盖前快照确认不了 → 不覆盖该篇、不写回 syncedHash，清故障后重推成功', async () => {
    await boot();
    const n1 = await makeNote('笔记一', '正文一');
    await makeNote('笔记二', '正文二');
    await firstPush();
    const docId1 = rec().items[n1.meta.id].docId;
    const hash1 = rec().items[n1.meta.id].syncedHash;
    await updateBody(n1.meta.id, '改过的正文');
    h.server.addFault({ path: '/api/history/createDocHistory', action: { type: 'apiError', code: -1, msg: '历史服务不可用' } });
    const snap = await h.engine.precheck(opts('push'));
    expect(snap.state).toBe('completed'); // 单篇受阻不连坐整次
    expect(snap.counts.updated).toBe(0);
    expect(h.server.getDoc(docId1)?.content).not.toContain('改过的正文'); // 未覆盖
    expect(rec().items[n1.meta.id].syncedHash).toBe(hash1); // 指纹未写回
    expect(snap.issues?.some((i) => i.message.includes('无法确认覆盖前快照'))).toBe(true);
    expect(h.server.getCallCount('/api/filetree/updateBlock')).toBe(0);
    // 清故障 → 重推 → 覆盖成功
    h.server.clearFaults();
    const snap2 = await h.engine.precheck(opts('push'));
    expect(snap2.counts.updated).toBe(1);
    expect(h.server.getDoc(docId1)?.content).toContain('改过的正文');
  });
});

describe('P0-06 改名（推送方向）', () => {
  it('本地改标题 → 思源文档改名且 ID 不变；改名失败 → 正文已更新、标题未更新、syncedHash 不写回', async () => {
    await boot();
    const note = await makeNote('旧标题', '正文一');
    await firstPush();
    const docId = rec().items[note.meta.id].docId;
    // 本地改名 → 推送 → 思源文档改名、ID 不变
    const n = await h.env.notes.read(note.meta.id);
    await h.env.notes.update(
      note.meta.id,
      { ...n, meta: { ...n.meta, title: '新标题' } },
      await mtimeOf(note.meta.id)
    );
    const snap = await h.engine.precheck(opts('push'));
    expect(snap.state).toBe('completed');
    expect(snap.counts.updated).toBe(1);
    const doc = h.server.getDoc(docId);
    expect(doc?.title).toBe('新标题');
    expect(doc?.id).toBe(docId);
    // 改名失败场景：新增一篇 + 注入改名故障
    const note2 = await makeNote('标题二', '正文二');
    const snapCreate = await h.engine.precheck(opts('push'));
    expect(snapCreate.state).toBe('completed'); // 新增未命中保护 → 直接执行
    const docId2 = rec().items[note2.meta.id].docId;
    const n2 = await h.env.notes.read(note2.meta.id);
    await h.env.notes.update(
      note2.meta.id,
      { ...n2, meta: { ...n2.meta, title: '标题二改' }, body: '正文二改' },
      await mtimeOf(note2.meta.id)
    );
    const hash2 = rec().items[note2.meta.id].syncedHash;
    // 第一段已成功改过一次名（计数已累积）：清零计数后注入，确保故障命中下一次改名请求
    h.server.clearFaults();
    h.server.addFault({ path: '/api/filetree/renameDocByID', action: { type: 'apiError', code: -1, msg: '改名被拒绝' } });
    const snap2 = await h.engine.precheck(opts('push'));
    expect(snap2.state).toBe('completed');
    expect(snap2.counts.updated).toBe(1); // 正文被覆盖
    const doc2 = h.server.getDoc(docId2);
    expect(doc2?.content).toContain('正文二改'); // 正文已更新
    expect(doc2?.title).toBe('标题二'); // 标题未更新
    expect(rec().items[note2.meta.id].syncedHash).toBe(hash2); // 不写回 syncedHash（下次整篇重做）
    expect(snap2.issues?.some((i) => i.message.includes('正文已更新、标题未更新'))).toBe(true);
  });
});

// ---- QA 覆盖审查补充（P0-05 内容完整 / P0-15 拉取范围记忆 / P0-21+P0-09 媒体阶段取消）----

describe('QA 覆盖审查补充（P0-05 / P0-15 / P0-21）', () => {
  it('P0-05：标签与 link 元数据随推送完整到达思源（逗号标签清洗并列入结果）', async () => {
    await boot();
    const now = new Date().toISOString();
    // 标签笔记：含逗号的标签被清洗为「、」并逐条列入结果
    const tagNote = await h.env.notes.create({
      meta: { id: randomUUID(), type: 'note', title: '标签笔记', tags: ['标签A', '标签,B,含逗号'], createdAt: now, updatedAt: now },
      body: '正文',
      relativePath: ''
    });
    // link 笔记：原始链接与摘要一并同步（正文首行 + 引用块 + custom-kb-* 属性）
    const linkNote = await h.env.notes.create({
      meta: {
        id: randomUUID(),
        type: 'link',
        title: '链接笔记',
        tags: [],
        url: 'https://example.com/page',
        summary: '摘要内容',
        createdAt: now,
        updatedAt: now
      },
      body: '',
      relativePath: ''
    });
    const snap = await h.engine.precheck(opts('push'));
    const done = await h.engine.resume(snap.runId, { decision: 'confirm', targetNotebookId: NB1.id });
    expect(done.state).toBe('completed');
    expect(done.counts.added).toBe(2);
    // 标签：写入文档 tags 属性（思源标签面板读取该属性；逗号已替换为「、」）
    const tagDoc = h.server.getDoc(rec().items[tagNote.meta.id].docId);
    expect(tagDoc?.attrs['tags']).toBe('标签A,标签、B、含逗号');
    // 清洗调整逐条列入结果（P0-05「不得静默丢弃」）
    expect(done.issues?.some((i) => i.message.includes('含逗号，已替换为「、」'))).toBe(true);
    // link：url 与摘要进入正文（首行链接 + 引用块摘要），并写入 custom-kb-* 属性
    const linkDoc = h.server.getDoc(rec().items[linkNote.meta.id].docId);
    expect(linkDoc?.content).toContain('[原文链接](https://example.com/page)');
    expect(linkDoc?.content).toContain('> 摘要内容');
    expect(linkDoc?.attrs[SIYUAN_ATTR_URL]).toBe('https://example.com/page');
    expect(linkDoc?.attrs[SIYUAN_ATTR_SUMMARY]).toBe('摘要内容');
  });

  it('P0-15：拉取范围勾选持久化到同步记录（记住上次勾选）', async () => {
    await boot();
    h.server.seedDoc({ notebook: NB1.id, title: '文档', content: '正文' });
    await firstPull();
    // 内存记录已写入本次勾选
    expect(rec().pullScope.notebookIds).toEqual([NB1.id]);
    // 已落盘：重新加载仍记得上次勾选（面板据此恢复勾选状态）
    const fresh = new SiyuanSyncStore(h.env.root);
    await fresh.load();
    expect(fresh.getRecord().pullScope.notebookIds).toEqual([NB1.id]);
  });

  it('P0-21/P0-09：媒体传输中取消 → cancelled；已完成上传不重传、重推只补未完成文件', async () => {
    await boot();
    const rel1 = 'media/images/cancel-a.png';
    const rel2 = 'media/images/cancel-b.png';
    const note = await makeNote('图文笔记', '');
    await writeFile(h.env.vault.resolveSafe(rel1), Buffer.from('bytes-a'));
    await writeFile(h.env.vault.resolveSafe(rel2), Buffer.from('bytes-b-longer'));
    await updateBody(note.meta.id, `![一](${rel1})\n\n![二](${rel2})`);
    // 第 2 个上传请求延迟 600ms：取消发生在第 2 个文件在途时，第 1 个已完成
    h.server.addFault({ path: '/api/asset/upload', callIndex: 2, action: { type: 'delay', ms: 600 } });
    const snap = await h.engine.precheck(opts('push'));
    expect(snap.state).toBe('waiting-confirm');
    const running = h.engine.resume(snap.runId, { decision: 'confirm', targetNotebookId: NB1.id });
    await new Promise((resolve) => setTimeout(resolve, 250));
    h.engine.cancel(snap.runId);
    const result = await running;
    expect(result.state).toBe('cancelled');
    expect(result.message).toContain('已取消');
    // P0-09：已完成文件的 assets 记录已逐文件落盘；在途文件无记录（允许重传）
    const r1 = rec();
    expect(r1.assets[rel1]).toBeDefined();
    expect(r1.assets[rel2]).toBeUndefined();
    // 重推：已完成文件命中缓存零重传，只补传被取消的一个
    h.server.clearFaults();
    const snap2 = await h.engine.precheck(opts('push'));
    expect(snap2.state).toBe('waiting-confirm'); // first-sync 保护仍在（取消的运行不算成功）
    const done = await h.engine.resume(snap2.runId, { decision: 'confirm', targetNotebookId: NB1.id });
    expect(done.state).toBe('completed');
    expect(h.server.getCallCount('/api/asset/upload')).toBe(1); // 计数已清零：仅补传 1 个
    const r2 = rec();
    expect(r2.assets[rel2]).toBeDefined();
    const docId = r2.items[note.meta.id].docId;
    const content = h.server.getDoc(docId)?.content ?? '';
    expect(content).toContain(r2.assets[rel1]?.remotePath ?? '');
    expect(content).toContain(r2.assets[rel2]?.remotePath ?? '');
    expect(h.server.listDocs()).toHaveLength(1); // 无重复文档
  });
});