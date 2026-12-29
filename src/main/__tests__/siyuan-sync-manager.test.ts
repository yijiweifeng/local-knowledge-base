/**
 * SiyuanSyncManager 集成测试（设计 1.16 管理器用例）：
 * 假思源（127.0.0.1 随机端口，纯内存）+ 真实 SiyuanClient + createTestEnv 的临时知识库。
 * 绝不连接真实思源实例，绝不触碰真实用户数据目录；测试结束后按环境清理，不杀任何进程。
 * 防抖时长注入短值（30ms）代替真实 30 秒，语义与 SIYUAN_AUTO_PUSH_DEBOUNCE_MS 一致。
 */
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import {
  SIYUAN_BATCH_DELETE_COUNT,
  SIYUAN_BATCH_DELETE_RATIO,
  SIYUAN_LARGE_CREATE_COUNT,
  SIYUAN_LARGE_UPDATE_COUNT
} from '../../shared/constants';
import type { AppConfig, Note, SiyuanConfig, SyncProgress } from '../../shared/types';
import { createTestEnv, type TestEnv } from '../../core/__tests__/fixtures';
import { siyuanTestedFp } from '../../core/siyuan/siyuan-client';
import { SiyuanSyncStore } from '../../core/siyuan/siyuan-sync-store';
import { FakeSiyuanServer, genFakeId, type FakeNotebook } from '../../core/siyuan/__tests__/fake-siyuan-server';
import { SiyuanSyncManager } from '../siyuan-sync-manager';

const NB1: FakeNotebook = { id: '20240101000000-boxone1', name: '笔记一', icon: '', closed: false, encrypted: false, unlocked: true };

/** 防抖注入短值：语义与 30 秒一致（每次事件重置，连续改动合并为一次） */
const DEBOUNCE_MS = 30;

interface MHarness {
  env: TestEnv;
  server: FakeSiyuanServer;
  manager: SiyuanSyncManager;
  /** 可变配置持有者：saveConfig 整体替换（persistConnection 等会写回） */
  holder: { config: AppConfig };
  progress: SyncProgress[];
}

let h: MHarness;

function baseConfig(root: string, overrides: Partial<SiyuanConfig> = {}): AppConfig {
  return {
    kbRoot: root,
    mediaLayout: 'fixed',
    mcp: { transport: 'stdio', port: 16810, autoStart: false },
    // 0.8.0 C23：AppConfig 新增必选 shortcuts 段，测试夹具补默认值（不触及同步源文件）
    shortcuts: { enabled: true },
    // 0.9.0 批次 2 C19：AppConfig 新增必选 reading 段，测试夹具补默认值（不触及同步源文件，同款先例）；
    // expert-team-25 it4：lineWidth 字段只增，夹具同步补默认（medium = 现状零回归）
    reading: { fontSize: 'medium', lineWidth: 'medium' },
    // 0.9.0 批次 2 C14：AppConfig 新增必选 theme 段，测试夹具补默认值（不触及同步源文件，同款先例）
    theme: { mode: 'light' },
    // 0.12.0 批次 5-1 C33：AppConfig 新增必选 list 段，测试夹具补默认值（不触及同步源文件，同款先例）；
    // 0.13.0 批次 5-2 C50：list 段新增必选 density 字段，夹具同步补默认（standard = 现状零回归）
    list: { sort: 'updated', density: 'standard' },
    siyuan: {
      baseUrl: '',
      token: '',
      autoPush: false,
      thresholds: {
        largeUpdateCount: SIYUAN_LARGE_UPDATE_COUNT,
        largeCreateCount: SIYUAN_LARGE_CREATE_COUNT,
        batchDeleteCount: SIYUAN_BATCH_DELETE_COUNT,
        batchDeleteRatio: SIYUAN_BATCH_DELETE_RATIO
      },
      connection: { testedFp: '', version: '', notebookCount: 0, readonly: false, testedAt: '' },
      ...overrides
    }
  };
}

interface BootOpts {
  autoPush?: boolean;
  /** null = 未配置地址（不发网络请求的场景）；缺省 = 假思源地址 */
  baseUrl?: string | null;
}

async function boot(so: BootOpts = {}): Promise<MHarness> {
  if (h) {
    h.manager.dispose();
    await h.server.stop().catch(() => undefined);
    await h.env.cleanup();
  }
  const env = await createTestEnv();
  const server = new FakeSiyuanServer({ notebooks: [NB1], timezoneOffsetMinutes: 480 });
  const startedUrl = await server.start();
  const baseUrl = so.baseUrl === null ? '' : so.baseUrl ?? startedUrl;
  const holder = {
    config: baseConfig(env.root, {
      autoPush: so.autoPush ?? false,
      baseUrl,
      token: baseUrl.length > 0 ? 'fake-token' : ''
    })
  };
  const progress: SyncProgress[] = [];
  const manager = new SiyuanSyncManager({
    getConfig: () => holder.config,
    saveConfig: (next) => {
      holder.config = next;
    },
    pushProgress: (p) => progress.push(p),
    services: env,
    autoPushDebounceMs: DEBOUNCE_MS
  });
  h = { env, server, manager, holder, progress };
  return h;
}

afterEach(async () => {
  h.manager.dispose(); // 清理防抖定时器与运行中任务
  await h.server.stop().catch(() => undefined);
  await h.env.cleanup();
});

// ---- 断言辅助 ----

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

async function waitFor(predicate: () => boolean | Promise<boolean>, timeoutMs = 5000): Promise<void> {
  const start = Date.now();
  while (!(await predicate())) {
    if (Date.now() - start > timeoutMs) throw new Error('waitFor 超时');
    await sleep(20);
  }
}

async function makeNote(title: string, body: string): Promise<Note> {
  const now = new Date().toISOString();
  // 笔记 ID 必须是 UUID 形态（vault 目录与同步记录约定）
  return h.env.notes.create({
    meta: { id: randomUUID(), type: 'note', title, tags: [], createdAt: now, updatedAt: now },
    body,
    relativePath: ''
  });
}

async function mtimeOf(noteId: string): Promise<number> {
  const { mtimeMs } = await h.env.notes.readWithMtime(noteId);
  return mtimeMs;
}

async function updateBody(noteId: string, body: string): Promise<void> {
  const n = await h.env.notes.read(noteId);
  await h.env.notes.update(noteId, { ...n, body }, await mtimeOf(noteId));
}

/** 每次运行预检都会探测一次版本接口：以探测次数计运行轮数 */
function runsSoFar(): number {
  return h.server.getCallCount('/api/system/version');
}

/** 手动首推建立身份与去向（自动推送用例的前置：否则自动推送停在 first-sync） */
async function manualFirstPush(): Promise<string> {
  const snap = await h.manager.start({ direction: 'push', mode: 'manual' });
  expect(snap.state).toBe('waiting-confirm');
  const done = await h.manager.confirm({ runId: snap.runId, decision: 'confirm', targetNotebookId: NB1.id });
  expect(done.state).toBe('completed');
  return h.server.listDocs()[0].id;
}

describe('手动同步（P0-07 去向确认流、单任务约束）', () => {
  it(
    'P0-07：缺去向的确认被拒绝；确认后去向落盘、再次推送不再询问；单任务约束与进度推送',
    async () => {
      await boot();
      const note = await makeNote('笔记一', '正文一');
      const snap = await h.manager.start({ direction: 'push', mode: 'manual' });
      expect(snap.state).toBe('waiting-confirm');
      expect(snap.confirmReasons).toContain('target-unconfirmed');
      // 单任务约束：等待确认期间再次发起被拒绝
      await expect(h.manager.start({ direction: 'push', mode: 'manual' })).rejects.toThrow('已有同步任务在进行');
      // 缺 targetNotebookId 的确认被拒绝，且仍停在 waiting-confirm
      await expect(h.manager.confirm({ runId: snap.runId, decision: 'confirm' })).rejects.toThrow('请选择去向笔记本');
      expect((await h.manager.getOverview()).run?.state).toBe('waiting-confirm');
      // 确认后：去向落盘、同步完成
      const done = await h.manager.confirm({ runId: snap.runId, decision: 'confirm', targetNotebookId: NB1.id });
      expect(done.state).toBe('completed');
      expect(done.counts.added).toBe(1);
      expect(h.server.listDocs()).toHaveLength(1);
      // 进度经管理器透传（节流由引擎侧保证，P0-20）
      expect(h.progress.length).toBeGreaterThan(0);
      // 再次推送（本地有改动）：不再询问去向
      await updateBody(note.meta.id, '改过的正文');
      const snap2 = await h.manager.start({ direction: 'push', mode: 'manual' });
      expect(snap2.confirmReasons).not.toContain('target-unconfirmed');
      expect(snap2.state).toBe('completed');
      expect(snap2.counts.updated).toBe(1);
      // 单任务已释放：可再次发起
      const snap3 = await h.manager.start({ direction: 'push', mode: 'manual' });
      expect(snap3.state).toBe('completed');
    },
    20000
  );

  it(
    'cancel：等待确认的运行取消成功并释放单任务；重复/未知 runId 的取消为空操作',
    async () => {
      await boot();
      await makeNote('笔记一', '正文一');
      const snap = await h.manager.start({ direction: 'push', mode: 'manual' });
      await h.manager.cancel({ runId: snap.runId });
      const overview = await h.manager.getOverview();
      expect(overview.run?.state).toBe('cancelled');
      expect(overview.run?.message).toContain('已取消');
      // 重复取消、未知 runId → 幂等空操作（不抛错）
      await h.manager.cancel({ runId: snap.runId });
      await h.manager.cancel({ runId: 'no-such-run' });
      // 单任务已释放：可再次发起
      const snap2 = await h.manager.start({ direction: 'push', mode: 'manual' });
      expect(snap2.state).toBe('waiting-confirm');
      await h.manager.cancel({ runId: snap2.runId });
    },
    20000
  );

  it(
    '无运行时的 confirm 被拒绝、cancel 空操作',
    async () => {
      await boot();
      await expect(h.manager.confirm({ runId: 'x', decision: 'confirm' })).rejects.toThrow('当前没有等待确认的同步任务');
      await h.manager.cancel({ runId: 'x' }); // 空操作
    },
    20000
  );

  it(
    '重启后总览兜底取最近一次运行汇总（lastRuns 按新→旧存储，getOverview 取头部）',
    async () => {
      await boot();
      const note = await makeNote('笔记一', '正文一');
      // 运行 1：首推（确认去向）→ 新增 1
      const snap1 = await h.manager.start({ direction: 'push', mode: 'manual' });
      const done1 = await h.manager.confirm({ runId: snap1.runId, decision: 'confirm', targetNotebookId: NB1.id });
      expect(done1.state).toBe('completed');
      expect(done1.counts.added).toBe(1);
      // 运行 2：改正文再推 → 更新 1
      await updateBody(note.meta.id, '改过的正文');
      const snap2 = await h.manager.start({ direction: 'push', mode: 'manual' });
      expect(snap2.state).toBe('completed');
      expect(snap2.counts.updated).toBe(1);
      // persistRunSummary 为非阻塞落盘（不阻塞终态响应）：等两条汇总都落盘再模拟重启
      const probe = new SiyuanSyncStore(h.env.root);
      await waitFor(async () => {
        await probe.load();
        return probe.getRecord().lastRuns.length === 2;
      });
      // 模拟应用重启：全新管理器（内存态清零，从同一同步记录读取）
      const manager2 = new SiyuanSyncManager({
        getConfig: () => h.holder.config,
        saveConfig: (next) => {
          h.holder.config = next;
        },
        pushProgress: () => undefined,
        services: h.env,
        autoPushDebounceMs: DEBOUNCE_MS
      });
      try {
        const overview = await manager2.getOverview();
        expect(overview.lastRuns).toHaveLength(2);
        // 必须取最近一次（更新 1），而非最早一次（新增 1）
        expect(overview.run?.state).toBe('completed');
        expect(overview.run?.counts.updated).toBe(1);
        expect(overview.run?.counts.added).toBe(0);
      } finally {
        manager2.dispose();
      }
    },
    20000
  );

  it(
    '未配置（地址为空）：start 被拒绝、自动推送不发任何网络请求',
    async () => {
      await boot({ autoPush: true, baseUrl: null });
      await expect(h.manager.start({ direction: 'push', mode: 'manual' })).rejects.toThrow('请先在设置中填写思源地址');
      expect(runsSoFar()).toBe(0);
      h.manager.onAppReady();
      h.manager.notifyLocalChanged(['notes/a.md']);
      await sleep(DEBOUNCE_MS * 3);
      expect(runsSoFar()).toBe(0); // 依旧零请求
    },
    20000
  );
});

describe('自动推送（30 秒防抖、S10/S11 常驻提示、UNCLEAR 11）', () => {
  it(
    '30 秒防抖：连续 5 次改动合并为一次推送（1.16 管理器用例 1）',
    async () => {
      await boot({ autoPush: true });
      const note = await makeNote('笔记一', '正文一');
      const docId = await manualFirstPush();
      // 本地改动（模拟界面/MCP 的 5 次保存事件）
      await updateBody(note.meta.id, '改过的正文');
      const runs0 = runsSoFar();
      for (let i = 0; i < 5; i++) {
        h.manager.notifyLocalChanged(['notes/a.md']);
        await sleep(5); // 全部事件都落在防抖窗口内
      }
      // 防抖到点后只执行了一次推送
      await waitFor(() => (h.server.getDoc(docId)?.content ?? '').includes('改过的正文'));
      expect(runsSoFar()).toBe(runs0 + 1);
      // 之后没有新改动 → 不再触发
      await sleep(DEBOUNCE_MS * 3);
      expect(runsSoFar()).toBe(runs0 + 1);
    },
    20000
  );

  it(
    'S10：自动推送命中删除保护 → 零写入 + getOverview 常驻提示',
    async () => {
      await boot({ autoPush: true });
      const n1 = await makeNote('笔记一', '正文一');
      await makeNote('笔记二', '正文二');
      await manualFirstPush();
      // 本地删除一篇（watcher 事件）；常驻提示在自动运行收尾时写入 → 直接轮询提示出现
      await h.env.notes.delete(n1.meta.id);
      h.manager.notifyLocalChanged(['notes/x.md']);
      await waitFor(async () => (await h.manager.getOverview()).autoPushHint?.includes('1 篇删除待手动推送') === true);
      const overview = await h.manager.getOverview();
      expect(overview.run?.state).toBe('completed'); // 自动推送：暂停而非停下等确认
      expect(overview.autoPushHint).toContain('1 篇删除待手动推送');
      expect(h.server.listDocs()).toHaveLength(2); // 零写入
    },
    20000
  );

  it(
    'S11：自动推送命中 inbound-refs → 零写入 + 常驻提示；手动确认缺 overwriteWithRefs 被拒绝',
    async () => {
      await boot({ autoPush: true });
      const n1 = await makeNote('笔记一', '正文一');
      const docX = await manualFirstPush();
      // 另一文档引用 docX 的内部块
      const docB = genFakeId();
      h.server.seedDoc({ id: docB, notebook: NB1.id, title: '文档B', content: '引用内容' });
      h.server.seedRef({ blockId: genFakeId(), rootId: docB, defBlockId: genFakeId(), defBlockRootId: docX });
      await updateBody(n1.meta.id, '改过的正文');
      // 自动推送 → 零写入 + 常驻提示（轮询提示出现即代表自动运行已收尾）
      h.manager.notifyLocalChanged(['notes/a.md']);
      await waitFor(async () => (await h.manager.getOverview()).autoPushHint?.includes('内部段落被引用') === true);
      const overview = await h.manager.getOverview();
      expect(overview.autoPushHint).toContain('内部段落被引用');
      expect(overview.autoPushHint).toContain('待手动推送确认');
      expect(h.server.getDoc(docX)?.content).not.toContain('改过的正文'); // 零写入
      // 手动推送 → 停 waiting-confirm；缺 overwriteWithRefs 的确认被拒绝并停留
      const snap2 = await h.manager.start({ direction: 'push', mode: 'manual' });
      expect(snap2.confirmReasons).toContain('inbound-refs');
      await expect(h.manager.confirm({ runId: snap2.runId, decision: 'confirm' })).rejects.toThrow(
        '该运行包含内部块被引用的文档，请点击「继续覆盖」确认后才会写入'
      );
      // 带「继续覆盖」→ 覆盖成功
      const done = await h.manager.confirm({ runId: snap2.runId, decision: 'confirm', overwriteWithRefs: true });
      expect(done.state).toBe('completed');
      expect(h.server.getDoc(docX)?.content).toContain('改过的正文');
    },
    20000
  );

  it(
    'UNCLEAR 11：开关开启时启动调度一次推送；开关关闭后启动与 watcher 均不触发',
    async () => {
      await boot({ autoPush: true });
      const note = await makeNote('笔记一', '正文一');
      const docId = await manualFirstPush();
      await updateBody(note.meta.id, '启动前改过');
      const runs0 = runsSoFar();
      h.manager.onAppReady(); // 启动调度一次
      await waitFor(() => (h.server.getDoc(docId)?.content ?? '').includes('启动前改过'));
      expect(runsSoFar()).toBe(runs0 + 1); // 只调度了一次
      // 关闭开关：onAppReady 与 watcher 事件都不再触发
      h.holder.config.siyuan.autoPush = false;
      await updateBody(note.meta.id, '关闭后再改');
      const runs1 = runsSoFar();
      h.manager.onAppReady();
      h.manager.notifyLocalChanged(['notes/a.md']);
      await sleep(DEBOUNCE_MS * 3);
      expect(runsSoFar()).toBe(runs1); // 零新增运行
      expect(h.server.getDoc(docId)?.content).not.toContain('关闭后再改');
    },
    20000
  );
});

describe('退出处置', () => {
  it(
    'dispose：清理防抖定时器，运行落为 interrupted 并持久化（下次启动可见）',
    async () => {
      await boot({ autoPush: true });
      await makeNote('笔记一', '正文一');
      const snap = await h.manager.start({ direction: 'push', mode: 'manual' });
      expect(snap.state).toBe('waiting-confirm');
      // 调度一次防抖（dispose 应清掉它：退出后不再出现自动推送）
      h.manager.notifyLocalChanged(['notes/a.md']);
      h.manager.dispose();
      const runs0 = runsSoFar();
      await sleep(DEBOUNCE_MS * 3);
      expect(runsSoFar()).toBe(runs0); // 定时器已清理
      // 运行记为 interrupted 并落盘（markInterrupted 的 save 是异步的，稍候再读）
      await sleep(50);
      const store = new SiyuanSyncStore(h.env.root);
      await store.load();
      const lastRuns = store.getRecord().lastRuns;
      expect(lastRuns[lastRuns.length - 1]?.state).toBe('interrupted');
    },
    20000
  );
});

describe('测试连接与笔记本入口（P0-02 / P0-03 / P0-07，QA 覆盖审查补充）', () => {
  it(
    'testConnection 成功：返回版本与笔记本数并持久化 testedFp（通过测试才解锁同步入口）',
    async () => {
      await boot();
      const result = await h.manager.testConnection();
      expect(result.ok).toBe(true);
      expect(result.kind).toBe('success');
      expect(result.version).toBe('3.9.0');
      expect(result.notebookCount).toBe(1);
      expect(result.message).toContain('已连接');
      // 连接状态持久化：testedFp = 地址+Token 指纹（config:get 据此判定入口是否可用，P0-03）
      const cfg = h.holder.config.siyuan;
      expect(cfg.connection.testedFp).toBe(siyuanTestedFp(cfg.baseUrl, cfg.token));
      expect(cfg.connection.readonly).toBe(false);
    },
    20000
  );

  it(
    'testConnection 未配置地址：中文提示且零网络请求（P0-03：未配置不发起同步）',
    async () => {
      await boot({ baseUrl: null });
      const result = await h.manager.testConnection();
      expect(result.ok).toBe(false);
      expect(result.kind).toBe('unreachable');
      expect(result.message).toContain('请先在设置中填写思源地址');
      expect(h.server.getCallCount('/api/system/version')).toBe(0); // 零网络请求
    },
    20000
  );

  it(
    'testConnection 非法地址：中文原因，不透出英文原始报错（P0-22/P0-24）',
    async () => {
      await boot();
      h.holder.config = { ...h.holder.config, siyuan: { ...h.holder.config.siyuan, baseUrl: 'nas.local:6806' } };
      const result = await h.manager.testConnection();
      expect(result.ok).toBe(false);
      expect(result.message).toContain('无法连接思源');
      expect(result.message).toContain('请检查地址与端口');
      expect(result.message).not.toMatch(/Error|error|Trace/); // 无英文堆栈透传
    },
    20000
  );

  it(
    'testConnection 只读实例：视为未通过——testedFp 不写入、readonly 落盘（P0-02/P0-03）',
    async () => {
      await boot();
      const ro = new FakeSiyuanServer({ notebooks: [NB1], timezoneOffsetMinutes: 480, readonly: true });
      const roUrl = await ro.start();
      try {
        h.holder.config = { ...h.holder.config, siyuan: { ...h.holder.config.siyuan, baseUrl: roUrl } };
        const result = await h.manager.testConnection();
        expect(result.ok).toBe(false);
        expect(result.kind).toBe('readonly');
        expect(result.readonly).toBe(true);
        expect(result.message).toContain('只读模式');
        const cfg = h.holder.config.siyuan;
        expect(cfg.connection.testedFp).not.toBe(siyuanTestedFp(roUrl, cfg.token)); // 未通过 → 不写入
        expect(cfg.connection.readonly).toBe(true);
      } finally {
        await ro.stop().catch(() => undefined);
      }
    },
    20000
  );

  it(
    'testConnection 版本过低实例：视为未通过并提示升级（P0-02）',
    async () => {
      await boot();
      const old = new FakeSiyuanServer({ notebooks: [NB1], timezoneOffsetMinutes: 480, version: '3.8.2' });
      const oldUrl = await old.start();
      try {
        h.holder.config = { ...h.holder.config, siyuan: { ...h.holder.config.siyuan, baseUrl: oldUrl } };
        const result = await h.manager.testConnection();
        expect(result.ok).toBe(false);
        expect(result.kind).toBe('version-too-low');
        expect(result.message).toContain('思源版本过低');
        expect(result.message).toContain('3.9.0');
        const cfg = h.holder.config.siyuan;
        expect(cfg.connection.testedFp).not.toBe(siyuanTestedFp(oldUrl, cfg.token)); // 未通过 → 不写入
      } finally {
        await old.stop().catch(() => undefined);
      }
    },
    20000
  );

  it(
    '笔记本入口：listNotebooks 透出；createNotebook 可创建并进入列表；空名中文拒绝',
    async () => {
      await boot();
      const nbs = await h.manager.listNotebooks();
      expect(nbs.map((n) => n.id)).toEqual([NB1.id]);
      const created = await h.manager.createNotebook('专用笔记本');
      expect(created.name).toBe('专用笔记本');
      expect((await h.manager.listNotebooks()).map((n) => n.name)).toContain('专用笔记本');
      await expect(h.manager.createNotebook('   ')).rejects.toThrow('笔记本名称不能为空');
    },
    20000
  );

  it(
    '静态契约：同步引擎/计划器/转换器源码不引用 createNotebook（P0-07：仅用户点击的专用频道可新建笔记本）',
    async () => {
      const here = dirname(fileURLToPath(import.meta.url));
      const siyuanDir = join(here, '..', '..', 'core', 'siyuan');
      for (const file of ['siyuan-sync-engine.ts', 'siyuan-sync-planner.ts', 'siyuan-convert.ts']) {
        const src = await readFile(join(siyuanDir, file), 'utf8');
        expect(src, `${file} 不得引用 createNotebook`).not.toMatch(/createNotebook/);
      }
    },
    20000
  );
});