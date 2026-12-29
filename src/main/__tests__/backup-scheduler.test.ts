/**
 * C91 定时备份 — 主进程调度器行为测试先写（v0.17.0 批 1；QA「严过关」撰写，写测试角色 ≠ 写代码角色）。
 * 落位对齐 system-design §8 测试落位清单：main/__tests__/backup-scheduler.test.ts（注入时钟先例）。
 *
 * 依据（EARS 回溯，spec.md §9 C91 + system-design §2.2-§2.5 锁定设计）：
 * - EARS-①「When 定时策略启用且到达计划时刻且无编辑锁冲突，系统必须自动执行备份（复用 C06 格式，
 *   manifest 可校验）并经状态栏与「最近备份」披露成败。」
 * - EARS-②「If 自动备份与手动备份/编辑并发，系统必须单任务锁互斥披露、不得并发写损坏。」
 * - EARS-③「If 磁盘不足或目标不可写，系统必须分类披露错误（SafeFs 错误族）并于下次计划重试、不静默。」
 * - EARS-④「While 保留策略启用，系统必须滚动淘汰超 N 代（N≥1 校验）。」
 * 设计锁定机制（§2.2）：截止时刻制（daily=本地日历日界 / weekly=本地周一 00:00 周界；非定点时刻制——
 * Schema 无时刻键）；锚点 = prefs.lastBackupAt（手动成功同刷——「今日已手动备份」当日不再自动重复）；
 * setInterval 30s tick + 注册后立即首查（启动补齐）；执行前三道门（备份任务占用/写任务占用/编辑活跃
 * 信号=history 快照 ts 距今 <60s）+ 避让去重防 30s 刷屏；失败按周期键入内存失败集（同周期不重试、
 * 下次计划时刻自动重试、不静默）；保留淘汰 = cfg.dir 内命名式匹配 + manifest 身份门禁 + 字典序保留最近 N。
 *
 * 契约镜像（QA 提出、Phase 3 落地——system-design §2.2 deps 注入清单同构，test-plan.md 已登记）：
 * main/backup-scheduler.ts 导出 class BackupScheduler { constructor(deps); start(); stop(); }；
 * deps = { getConfig（ConfigStore 内存态）; getServices（当前服务容器访问器闭包——backup/prefs）;
 * isWriteTaskBusy（三管理器运行态闭包）; broadcast（broadcastBackupProgress 复用注入）; now?（注入时钟）}。
 * BackupService 侧需暴露 isBusy()（既有单任务锁的只读查询面——Phase 3 增量；本测试以镜像接口约束）。
 *
 * 测试手法：vitest fake timers（30s tick 驱动）+ 注入时钟（fakeNow 变量）+ 真实临时目录（保留淘汰/
 * history 快照门为文件系统语义）+ deps 替身（backup.start stub——C06 备份本体由受保护基线
 * backup-service.test.ts 31 例承担，本文件只钉调度面）。红相位预期红：模块未建整体收集失败。
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { BackupScheduler } from '../backup-scheduler';
import { ConflictError, NotFoundError, ValidationError } from '../../core/safe-fs';
import {
  SIYUAN_BATCH_DELETE_COUNT,
  SIYUAN_BATCH_DELETE_RATIO,
  SIYUAN_LARGE_CREATE_COUNT,
  SIYUAN_LARGE_UPDATE_COUNT
} from '../../shared/constants';
import type { AppConfig } from '../../shared/types';

/** 契约镜像类型（本地定义——main/backup-scheduler.ts 落地后结构一致即兼容） */
interface BackupProgressLike {
  phase?: string;
  message?: string;
}
interface ManifestLike {
  version?: number;
  noteCount?: number;
  mediaCount?: number;
  bytes?: number;
  failCount?: number;
}
interface RunResultLike {
  cancelled: boolean;
  manifest: ManifestLike | null;
}
interface SchedulerBackupService {
  start(payload: { dir: string }, ctx: { signal: AbortSignal; onProgress?: (e: unknown) => void }): Promise<RunResultLike>;
  isBusy(): boolean;
}
interface SchedulerPrefs {
  get(): { lastBackupAt: string | null };
}
interface SchedulerDeps {
  getConfig: () => AppConfig;
  getServices: () => { backup: SchedulerBackupService; prefs: SchedulerPrefs };
  isWriteTaskBusy: () => boolean;
  broadcast: (event: BackupProgressLike) => void;
  now?: () => number;
}
interface BackupScheduleSegmentMirror {
  enabled?: boolean;
  frequency?: 'daily' | 'weekly';
  retention?: number;
  dir?: string;
}
type ConfigWithBackup = AppConfig & { backup?: BackupScheduleSegmentMirror };

const DEFAULTS: AppConfig = {
  kbRoot: '',
  mediaLayout: 'fixed',
  mcp: { transport: 'stdio', port: 37321, autoStart: false },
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
    connection: { testedFp: '', version: '', notebookCount: 0, readonly: false, testedAt: '' }
  },
  shortcuts: { enabled: true },
  reading: { fontSize: 'medium', lineWidth: 'medium' }, // it4 字段只增——夹具补默认（C50 density 先例同款）
  theme: { mode: 'light' },
  list: { sort: 'updated', density: 'standard' }
};

const TICK_MS = 30_000;

let kbRoot: string;
let backupDir: string;
let fakeNow: number;
let deps: SchedulerDeps & {
  getConfig: ReturnType<typeof vi.fn>;
  isWriteTaskBusy: ReturnType<typeof vi.fn>;
  broadcast: ReturnType<typeof vi.fn>;
};
let backupStub: { start: ReturnType<typeof vi.fn>; isBusy: ReturnType<typeof vi.fn> };
// 类型标注收敛（Phase 3 迭代 2 最小修正——TS2740 噪声：初始对象字面量（L124-129）为普通方法、
// L130 再赋 vi.fn，联合类型同时容纳两种赋值形态；断言语义与运行时行为零改动）
let prefsStub: {
  get: ReturnType<typeof vi.fn> | (() => { lastBackupAt: string | null });
  lastBackupAt: string | null;
};

beforeEach(async () => {
  vi.useFakeTimers();
  kbRoot = await mkdtemp(join(tmpdir(), 'kb-c91-vault-'));
  backupDir = await mkdtemp(join(tmpdir(), 'kb-c91-dir-'));
  fakeNow = new Date(2026, 11, 23, 10, 0, 0).getTime(); // 本地时钟锚点（截止时刻制 = 本机时区口径）
  backupStub = {
    start: vi.fn(async () => ({ cancelled: false, manifest: { version: 1, noteCount: 1, mediaCount: 0, bytes: 10, failCount: 0 } })),
    isBusy: vi.fn(() => false)
  };
  prefsStub = {
    lastBackupAt: null,
    get() {
      return { lastBackupAt: prefsStub.lastBackupAt };
    }
  };
  prefsStub.get = vi.fn(() => ({ lastBackupAt: prefsStub.lastBackupAt }));
  deps = {
    getConfig: vi.fn((): ConfigWithBackup => ({ ...DEFAULTS, kbRoot })),
    getServices: vi.fn(() => ({ backup: backupStub, prefs: prefsStub })),
    isWriteTaskBusy: vi.fn(() => false),
    broadcast: vi.fn((_e: BackupProgressLike) => {}),
    now: () => fakeNow
  };
  vi.setSystemTime(new Date(fakeNow));
});

afterEach(async () => {
  vi.useRealTimers();
  await rm(kbRoot, { recursive: true, force: true, maxRetries: 3 }).catch(() => undefined);
  await rm(backupDir, { recursive: true, force: true, maxRetries: 3 }).catch(() => undefined);
});

/** 配置便捷改写（backup 段 + kbRoot） */
function withBackup(backup: BackupScheduleSegmentMirror | undefined): void {
  (deps.getConfig as ReturnType<typeof vi.fn>).mockImplementation(
    (): ConfigWithBackup => ({ ...DEFAULTS, kbRoot, ...(backup !== undefined ? { backup } : {}) })
  );
}

/** 微任务冲刷（stub  promise 链落地——断言前置） */
async function flush(): Promise<void> {
  for (let i = 0; i < 8; i += 1) await Promise.resolve();
}

/** start() + 首查冲刷（注册后立即首查一次——§2.2） */
async function startAndFlush(): Promise<BackupScheduler> {
  const scheduler = new BackupScheduler(deps);
  scheduler.start();
  await flush();
  await vi.advanceTimersByTimeAsync(0);
  await flush();
  return scheduler;
}

/** 单 tick 推进 + 冲刷 */
async function tick(): Promise<void> {
  await vi.advanceTimersByTimeAsync(TICK_MS);
  await flush();
}

/** broadcast 全部消息拼接（披露断言用） */
function broadcastMessages(): string {
  return (deps.broadcast.mock.calls as Array<[BackupProgressLike]>).map((c) => c[0]?.message ?? '').join('\n');
}

/** 本地时间 → history 快照文件名 ts 部（yyyyMMdd-HHmmss-SSS，history-service ENTRY_RE 同口径） */
function snapStamp(date: Date): string {
  const pad = (v: number, w = 2): string => String(v).padStart(w, '0');
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}-${pad(date.getMinutes())}-${pad(date.getSeconds())}-${pad(date.getMilliseconds(), 3)}`;
}

/** history 快照种子（编辑活跃信号——门 3 数据源：文件名 ts，零笔记内容读取） */
async function seedHistorySnapshot(ageMs: number): Promise<void> {
  const dir = join(kbRoot, '.kbmeta', 'history', 'note-seed');
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, `${snapStamp(new Date(fakeNow - ageMs))}__auto.md`), '# seed', 'utf8');
}

/** 备份世代目录种子（保留淘汰语义：命名式 <vault>-backup-<yyyyMMdd-HHmmss>[-序号] + manifest 身份门禁） */
async function seedGeneration(seq: number, withManifest = true): Promise<string> {
  const name = `${basename(kbRoot)}-backup-202601${String(seq).padStart(2, '0')}-000000`;
  const dir = join(backupDir, name);
  await mkdir(dir, { recursive: true });
  if (withManifest) {
    await writeFile(join(dir, 'backup-manifest.json'), JSON.stringify({ version: 1, noteCount: 1 }), 'utf8');
  }
  return name;
}

/** 本周一 00:00（本地周界——weekly 到期判定锚） */
function thisMonday(): Date {
  const d = new Date(fakeNow);
  const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  monday.setHours(0, 0, 0, 0);
  return monday;
}

describe('C91 计划到期判定（截止时刻制——system-design §2.2；EARS-①「到达计划时刻」）', () => {
  it('daily：从未备份（lastAt=null）→ 首查即触发（启动补齐语义）', async () => {
    withBackup({ enabled: true, frequency: 'daily', dir: backupDir });
    prefsStub.lastBackupAt = null;
    const scheduler = await startAndFlush();
    expect(backupStub.start.mock.calls.length, 'lastAt=null（从未备份）计划时刻视为已到——首查应触发自动备份').toBe(1);
    scheduler.stop();
  });

  it('daily：当日已有备份（lastAt=今日 09:00，now=今日 10:00）→ 不触发（「今日已手动备份」当日不再自动重复——手动成功同刷 lastAt 诚实口径）', async () => {
    withBackup({ enabled: true, frequency: 'daily', dir: backupDir });
    prefsStub.lastBackupAt = new Date(2026, 11, 23, 9, 0, 0).toISOString();
    const scheduler = await startAndFlush();
    await tick();
    await tick();
    expect(backupStub.start.mock.calls.length, '本地日历日界内已有成功备份 → 当日不再自动重复').toBe(0);
    scheduler.stop();
  });

  it('daily：跨日界（lastAt=昨日 23:00）→ 到期触发；成功终态后同日后续 tick 不重复', async () => {
    withBackup({ enabled: true, frequency: 'daily', dir: backupDir });
    prefsStub.lastBackupAt = new Date(2026, 11, 22, 23, 0, 0).toISOString();
    backupStub.start = vi.fn(async () => {
      prefsStub.lastBackupAt = new Date(fakeNow).toISOString(); // 成功终态刷 lastAt（BackupService 既有语义镜像）
      return { cancelled: false, manifest: { version: 1, noteCount: 1, mediaCount: 0, bytes: 10, failCount: 0 } };
    });
    (deps.getServices as ReturnType<typeof vi.fn>).mockImplementation(() => ({ backup: backupStub, prefs: prefsStub }));
    const scheduler = await startAndFlush();
    expect(backupStub.start.mock.calls.length, '昨日备份（日界已过）→ 首查到期触发').toBe(1);
    await tick();
    await tick();
    expect(backupStub.start.mock.calls.length, '成功刷新 lastAt 后同日不再重复').toBe(1);
    scheduler.stop();
  });

  it('weekly：本周一 00:00 后已有备份 → 不触发；上周日备份 → 到期触发（本地周界口径）', async () => {
    withBackup({ enabled: true, frequency: 'weekly', dir: backupDir });
    const monday = thisMonday();
    prefsStub.lastBackupAt = new Date(monday.getTime() + 60 * 60 * 1000).toISOString(); // 周一 01:00
    const s1 = await startAndFlush();
    expect(backupStub.start.mock.calls.length, 'weekly 本周内已有备份 → 不触发').toBe(0);
    s1.stop();
    backupStub.start = vi.fn(async () => ({ cancelled: false, manifest: { version: 1, noteCount: 1, mediaCount: 0, bytes: 10, failCount: 0 } }));
    (deps.getServices as ReturnType<typeof vi.fn>).mockImplementation(() => ({ backup: backupStub, prefs: prefsStub }));
    prefsStub.lastBackupAt = new Date(monday.getTime() - 60 * 1000).toISOString(); // 上周日 23:59
    const s2 = await startAndFlush();
    expect(backupStub.start.mock.calls.length, 'weekly 上周备份（周界已过）→ 首查到期触发').toBe(1);
    s2.stop();
  });

  it('执行载荷：backup.start 收到 {dir: cfg.backup.dir}（C06 同一路径——busy 锁/manifest/白名单全复用零新写路径）', async () => {
    withBackup({ enabled: true, frequency: 'daily', dir: backupDir });
    const scheduler = await startAndFlush();
    expect(backupStub.start.mock.calls.length, '到期应触发').toBe(1);
    const payload = (backupStub.start.mock.calls[0] as Array<unknown>)[0] as { dir: string };
    expect(payload.dir, '自动备份目标目录 = config backup 段 dir（C-6 持久化目录；产物父目录语义）').toBe(backupDir);
    scheduler.stop();
  });
});

describe('C91 策略未启用与生命周期（§2.2 tick 判定首行：零 IO 跳过；stop 清理）', () => {
  it('enabled=false / frequency 缺省 / dir 缺省 / 段缺省 → 不注册触发（零 IO 跳过——零键增量「无记录」口径）', async () => {
    const cases: Array<[string, BackupScheduleSegmentMirror | undefined]> = [
      ['enabled=false', { enabled: false, frequency: 'daily', dir: backupDir }],
      ['frequency 缺省', { enabled: true, dir: backupDir }],
      ['dir 缺省', { enabled: true, frequency: 'daily' }],
      ['段缺省（零键增量）', undefined]
    ];
    for (const [scene, backup] of cases) {
      backupStub.start = vi.fn(async () => ({ cancelled: false, manifest: null }));
      (deps.getServices as ReturnType<typeof vi.fn>).mockImplementation(() => ({ backup: backupStub, prefs: prefsStub }));
      withBackup(backup);
      const scheduler = new BackupScheduler(deps);
      scheduler.start();
      await flush();
      await vi.advanceTimersByTimeAsync(2 * TICK_MS + 1000);
      await flush();
      expect(backupStub.start.mock.calls.length, `${scene}：策略未启用不得触发自动备份`).toBe(0);
      scheduler.stop();
    }
  });

  it('stop()：停止后 tick 推进不再触发（before-quit 清理面——定时器与 MCP 回收同址先例）', async () => {
    withBackup({ enabled: true, frequency: 'daily', dir: backupDir });
    const scheduler = await startAndFlush();
    expect(backupStub.start.mock.calls.length, '停止前应已首查触发').toBe(1);
    scheduler.stop();
    await vi.advanceTimersByTimeAsync(4 * TICK_MS);
    await flush();
    expect(backupStub.start.mock.calls.length, 'stop() 后不得再触发（interval 已清理）').toBe(1);
  });
});

describe('C91 执行前三道门（EARS-①编辑锁避让 + EARS-②单任务锁互斥；§2.2 三门表）', () => {
  it('门 1 备份任务占用（手动备份进行中）：本轮推迟 + 一次性披露「手动备份进行中，自动备份已推迟」+ 去重防 30s 刷屏 + 空闲后恢复', async () => {
    withBackup({ enabled: true, frequency: 'daily', dir: backupDir });
    backupStub.isBusy = vi.fn(() => true);
    (deps.getServices as ReturnType<typeof vi.fn>).mockImplementation(() => ({ backup: backupStub, prefs: prefsStub }));
    const scheduler = await startAndFlush();
    expect(backupStub.start.mock.calls.length, '门 1 占用时不得发起备份（单任务锁互斥——不并发写损坏）').toBe(0);
    expect(broadcastMessages(), '门 1 避让必须披露（不静默）：「手动备份进行中，自动备份已推迟」').toContain('手动备份进行中');
    await tick();
    await tick();
    const disclosed = (broadcastMessages().match(/手动备份进行中/g) ?? []).length;
    expect(disclosed, `门 1 避让披露应去重（每 occurrence 一次防 30s 刷屏；实得 ${disclosed} 次）`).toBe(1);
    backupStub.isBusy = vi.fn(() => false);
    await tick();
    expect(backupStub.start.mock.calls.length, '门 1 空闲后下一 tick 应恢复执行（推迟非放弃）').toBe(1);
    scheduler.stop();
  });

  it('门 2 写任务占用（bulk/导入/思源拉取运行态）：推迟 + 披露「知识库正在执行批量任务，自动备份已推迟」', async () => {
    withBackup({ enabled: true, frequency: 'daily', dir: backupDir });
    deps.isWriteTaskBusy = vi.fn(() => true);
    const scheduler = await startAndFlush();
    expect(backupStub.start.mock.calls.length, '门 2 写任务占用时不得发起备份').toBe(0);
    expect(broadcastMessages(), '门 2 避让必须披露（不静默）').toContain('批量任务');
    scheduler.stop();
  });

  it('门 3 编辑活跃信号：history 快照 ts 距今 <60s → 推迟 + 披露「知识库正在编辑中，自动备份已推迟」', async () => {
    withBackup({ enabled: true, frequency: 'daily', dir: backupDir });
    await seedHistorySnapshot(30_000); // 30s 前快照 = 编辑活跃
    const scheduler = await startAndFlush();
    expect(backupStub.start.mock.calls.length, '门 3 编辑活跃时不得发起备份（编辑锁避让——EARS-①「无编辑锁冲突」前置）').toBe(0);
    expect(broadcastMessages(), '门 3 避让必须披露（不静默）').toContain('编辑中');
    scheduler.stop();
  });

  it('门 3 反面：快照距今 >60s（非编辑活跃）→ 不避让照常执行', async () => {
    withBackup({ enabled: true, frequency: 'daily', dir: backupDir });
    await seedHistorySnapshot(120_000); // 120s 前快照 = 编辑不活跃
    const scheduler = await startAndFlush();
    expect(backupStub.start.mock.calls.length, '陈旧快照不构成编辑活跃信号——应照常执行').toBe(1);
    scheduler.stop();
  });

  it('执行期目录复核：dir 位于知识库内 → 不执行 + 披露「备份目录已位于知识库内或不可用」（C-6 约束 1 双闸之执行闸）', async () => {
    withBackup({ enabled: true, frequency: 'daily', dir: join(kbRoot, 'inside-backups') });
    const scheduler = await startAndFlush();
    expect(backupStub.start.mock.calls.length, 'dir 库内失格不得执行（库外约束——执行期以当前 kbRoot 复核）').toBe(0);
    expect(broadcastMessages(), '目录失格必须披露（INVALID_PATH 族文案——「请重新设置」引导）').toContain('知识库内');
    // 修复配置（dir 改库外绝对路径）后应恢复执行
    withBackup({ enabled: true, frequency: 'daily', dir: backupDir });
    await tick();
    expect(backupStub.start.mock.calls.length, '目录修复后下一 tick 应恢复执行').toBe(1);
    scheduler.stop();
  });

  it('执行期目录复核：dir 相对路径 → 失格不执行（绝对路径硬约束——C-6 约束 1）', async () => {
    withBackup({ enabled: true, frequency: 'daily', dir: 'relative/backups' });
    const scheduler = await startAndFlush();
    expect(backupStub.start.mock.calls.length, '相对路径 dir 失格不得执行').toBe(0);
    expect(broadcastMessages(), '相对路径失格应披露').toContain('请重新设置');
    scheduler.stop();
  });
});

describe('C91 失败分类披露与重试（EARS-③：分类披露、下次计划重试、不静默；§2.4 文案表）', () => {
  it('磁盘不足（ENOSPC）：披露「磁盘空间不足」+ 同周期不重试 + 下次计划时刻自动重试', async () => {
    withBackup({ enabled: true, frequency: 'daily', dir: backupDir });
    backupStub.start = vi.fn(async () => {
      throw Object.assign(new Error('disk full'), { code: 'ENOSPC' });
    });
    (deps.getServices as ReturnType<typeof vi.fn>).mockImplementation(() => ({ backup: backupStub, prefs: prefsStub }));
    const scheduler = await startAndFlush();
    expect(backupStub.start.mock.calls.length, '到期应尝试执行').toBe(1);
    expect(broadcastMessages(), '磁盘不足必须分类披露（SafeFs 错误族——「自动备份失败：磁盘空间不足」）').toContain('磁盘空间不足');
    await tick();
    await tick();
    expect(backupStub.start.mock.calls.length, '失败记入本周期失败集——同周期不重试（防 30s 刷屏）').toBe(1);
    // 跨日界（新周期键 daily:<次日>）→ 自动重试
    fakeNow = new Date(2026, 11, 24, 10, 0, 0).getTime();
    vi.setSystemTime(new Date(fakeNow));
    await tick();
    expect(backupStub.start.mock.calls.length, '下次计划时刻自动重试（EARS-③「并于下次计划重试、不静默」）').toBe(2);
    scheduler.stop();
  });

  it('目标不可写（EPERM/EACCES/ENOTDIR）：披露「备份目录不可写」', async () => {
    for (const code of ['EPERM', 'EACCES', 'ENOTDIR']) {
      backupStub.start = vi.fn(async () => {
        throw Object.assign(new Error(`fs ${code}`), { code });
      });
      (deps.getServices as ReturnType<typeof vi.fn>).mockImplementation(() => ({ backup: backupStub, prefs: prefsStub }));
      withBackup({ enabled: true, frequency: 'daily', dir: backupDir });
      const scheduler = new BackupScheduler(deps);
      scheduler.start();
      await flush();
      expect(broadcastMessages(), `${code}（目标不可写族）必须分类披露（§2.4 文案表）`).toContain('不可写');
      scheduler.stop();
      (deps.broadcast as ReturnType<typeof vi.fn>).mockClear();
    }
  });

  it('其他 core 异常：中文原因透传披露「自动备份失败：<原因>」（err.message 已中文——ipc-handlers 同口径）', async () => {
    backupStub.start = vi.fn(async () => {
      throw new NotFoundError('知识库根目录不存在');
    });
    (deps.getServices as ReturnType<typeof vi.fn>).mockImplementation(() => ({ backup: backupStub, prefs: prefsStub }));
    withBackup({ enabled: true, frequency: 'daily', dir: backupDir });
    const scheduler = await startAndFlush();
    const messages = broadcastMessages();
    expect(messages, 'core 异常失败必须披露（不静默）且中文原因透传').toContain('自动备份失败');
    expect(messages, 'core 异常中文原因应透传（NotFoundError 中文消息既有族）').toContain('知识库根目录不存在');
    scheduler.stop();
  });

  it('单文件失败终态（任务级成功 manifest failCount>0）：披露「自动备份完成」+ 失败计数（忠实副本语义——失败如实披露）', async () => {
    backupStub.start = vi.fn(async () => ({
      cancelled: false,
      manifest: { version: 1, noteCount: 2, mediaCount: 1, bytes: 100, failCount: 1 }
    }));
    (deps.getServices as ReturnType<typeof vi.fn>).mockImplementation(() => ({ backup: backupStub, prefs: prefsStub }));
    withBackup({ enabled: true, frequency: 'daily', dir: backupDir });
    const scheduler = await startAndFlush();
    const messages = broadcastMessages();
    expect(messages, '任务级成功（failCount>0）终态应披露完成摘要（「自动备份」来源前缀 + 完成语义）').toContain('自动备份');
    expect(messages, '单文件失败计数必须如实披露（「失败 K 条」）').toMatch(/失败\s*1\s*条|1\s*条失败/);
    scheduler.stop();
  });

  it('成功终态披露「自动备份」来源前缀（自动来源判别——载荷类型零变更，message 自由文本先例）', async () => {
    withBackup({ enabled: true, frequency: 'daily', dir: backupDir });
    const scheduler = await startAndFlush();
    expect(broadcastMessages(), '成功终态 message 应自带「自动备份」前缀（渲染层状态栏按 message 呈现——零载荷字段变更）').toContain('自动备份');
    scheduler.stop();
  });
});

describe('C91 保留 N 代滚动淘汰（EARS-④；§2.3 命名式匹配 + manifest 身份门禁 + 字典序保留最近 N）', () => {
  it('retention=2：成功终态后淘汰最旧 2 代、保留最新 2 代（真实目录 + manifest 身份门禁）', async () => {
    const gens = [await seedGeneration(1), await seedGeneration(2), await seedGeneration(3), await seedGeneration(4)];
    withBackup({ enabled: true, frequency: 'daily', dir: backupDir, retention: 2 });
    const scheduler = await startAndFlush();
    expect(backupStub.start.mock.calls.length, '前置：到期已触发执行').toBe(1);
    for (const gone of [gens[0], gens[1]]) {
      expect(existsSync(join(backupDir, gone)), `最旧世代 ${gone} 应被滚动淘汰（保留最新 2 代）`).toBe(false);
    }
    for (const kept of [gens[2], gens[3]]) {
      expect(existsSync(join(backupDir, kept)), `最新世代 ${kept} 应保留`).toBe(true);
    }
    scheduler.stop();
  });

  it('manifest 身份门禁：无 manifest 的匹配目录不删（身份不明——防误删用户目录硬前置）+ 披露', async () => {
    const noManifest = await seedGeneration(1, false);
    const withManifest = [await seedGeneration(2), await seedGeneration(3)];
    withBackup({ enabled: true, frequency: 'daily', dir: backupDir, retention: 1 });
    const scheduler = await startAndFlush();
    expect(existsSync(join(backupDir, noManifest)), '无 manifest 目录不得淘汰（身份门禁——rm recursive 不可逆，manifest 是硬前置）').toBe(true);
    for (const kept of withManifest.slice(1)) {
      expect(existsSync(join(backupDir, kept)), '有 manifest 的最新世代应保留').toBe(true);
    }
    expect(existsSync(join(backupDir, withManifest[0])), 'retention=1：较旧有身份世代应淘汰').toBe(false);
    scheduler.stop();
  });

  it('retention 缺省（零键增量：不启用滚动淘汰）→ 成功终态后零淘汰（全保留）', async () => {
    const gens = [await seedGeneration(1), await seedGeneration(2), await seedGeneration(3)];
    withBackup({ enabled: true, frequency: 'daily', dir: backupDir });
    const scheduler = await startAndFlush();
    expect(backupStub.start.mock.calls.length, '前置：已触发执行').toBe(1);
    for (const g of gens) {
      expect(existsSync(join(backupDir, g)), `retention 缺省时世代 ${g} 不得淘汰（「While 保留策略启用」前置）`).toBe(true);
    }
    scheduler.stop();
  });

  it('非匹配命名目录不触碰（命名式 ^<vault>-backup-<ts>[-序号]$ 之外的用户目录零风险）', async () => {
    const userDir = 'my-personal-files';
    await mkdir(join(backupDir, userDir), { recursive: true });
    const gens = [await seedGeneration(1), await seedGeneration(2), await seedGeneration(3)];
    withBackup({ enabled: true, frequency: 'daily', dir: backupDir, retention: 1 });
    const scheduler = await startAndFlush();
    expect(existsSync(join(backupDir, userDir)), '非备份命名式目录不得触碰（淘汰范围披露：只作用 cfg.dir 内命名式产物）').toBe(true);
    for (const g of gens.slice(0, 2)) {
      expect(existsSync(join(backupDir, g)), `较旧有身份世代 ${g} 应淘汰（retention=1）`).toBe(false);
    }
    scheduler.stop();
  });
});

describe('C91 调度器错误族依赖（ConflictError 等 core 异常同走分类披露——SafeFs 错误族对齐）', () => {
  it('ConflictError（并发冲突族）失败：披露中文原因不静默（错误族兜底口径）', async () => {
    backupStub.start = vi.fn(async () => {
      throw new ConflictError('笔记已被其他进程修改', 123);
    });
    (deps.getServices as ReturnType<typeof vi.fn>).mockImplementation(() => ({ backup: backupStub, prefs: prefsStub }));
    withBackup({ enabled: true, frequency: 'daily', dir: backupDir });
    const scheduler = await startAndFlush();
    const messages = broadcastMessages();
    expect(messages, 'ConflictError 应披露「自动备份失败」中文外壳（不静默）').toContain('自动备份失败');
    expect(messages, 'ConflictError 中文原因应透传').toContain('其他进程修改');
    scheduler.stop();
  });

  it('ValidationError（busy 文案竞态兜底）：即便三门预检漏判，start 抛出占用错误仍走互斥披露（双保险——不并发写损坏）', async () => {
    backupStub.isBusy = vi.fn(() => false); // 预检放行（竞态窗口）
    backupStub.start = vi.fn(async () => {
      throw new ValidationError('已有备份/还原任务进行中');
    });
    (deps.getServices as ReturnType<typeof vi.fn>).mockImplementation(() => ({ backup: backupStub, prefs: prefsStub }));
    withBackup({ enabled: true, frequency: 'daily', dir: backupDir });
    const scheduler = await startAndFlush();
    expect(broadcastMessages(), '占用类 ValidationError 必须披露（互斥语义——不得静默并发）').toMatch(/进行中|推迟|自动备份失败/);
    scheduler.stop();
  });
});