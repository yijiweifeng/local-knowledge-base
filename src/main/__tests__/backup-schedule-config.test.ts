/**
 * C91 定时备份 — config backup 段 Schema 测试先写（v0.17.0 批 1；QA「严过关」撰写，写测试角色 ≠ 写代码角色）。
 *
 * 依据（契约回溯）：
 * - spec.md §6 存储清单：config backup 段 = userData/config.json 可选段（零键增量惯例；N≥1 校验）
 *   ｜ConfigStore 四纪律（最新已存值为基底/原子写/.bak/未知键保留）。
 * - system-design §2.1 Schema 终稿（C-6 目标目录锁定裁定）：BackupScheduleConfig =
 *   {enabled?: boolean; frequency?: 'daily'|'weekly'; retention?: number 整数 1-99; dir?: string 绝对路径库外}；
 *   AppConfig 追加 backup?: 段；零键增量先例 = window/templates 段（main/index.ts:120-124 口径）。
 * - system-design §2.1 校验规则汇总：保存期 validateBackupPatch（main/ipc-handlers.ts，validateSiyuanPatch
 *   先例同族）——组合规则「enabled=true 而 frequency/dir 缺失 → 拒绝保存」为保存期 ValidationError 闸；
 *   normalizeConfig 读侧为字段级宽容归一（非法字段省略键，不抛错——ConfigStore 容错惯例）。
 * - spec.md §9 C91 EARS-④：「While 保留策略启用，系统必须滚动淘汰超 N 代（N≥1 校验）」——校验层。
 *
 * 红绿预期：正向保留/新键类用例红相位预期红（normalizeConfig 现丢弃未知段）；零键省略类当前即绿
 * （守护——防「补默认键」式 naive 实现违反零键增量惯例）。逐条状态见 test-plan.md。
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ConfigStore,
  loadConfig,
  mergeConfigPatch,
  normalizeConfig
} from '../config-store';
import {
  SIYUAN_BATCH_DELETE_COUNT,
  SIYUAN_BATCH_DELETE_RATIO,
  SIYUAN_LARGE_CREATE_COUNT,
  SIYUAN_LARGE_UPDATE_COUNT
} from '../../shared/constants';
import type { AppConfig } from '../../shared/types';
import type { ConfigPatch } from '../../shared/ipc';

/** 批 1 Schema 终稿镜像（system-design §2.1——Phase 3 类型落地后结构一致） */
interface BackupScheduleSegment {
  enabled?: boolean;
  frequency?: 'daily' | 'weekly';
  retention?: number;
  dir?: string;
}
type AppConfigWithBackup = AppConfig & { backup?: BackupScheduleSegment };

/** DEFAULTS 夹具（config-store.test.ts 同构——不 import 测试文件，独立夹具惯例） */
const DEFAULTS: AppConfig = {
  kbRoot: 'C:\\Users\\me\\AppData\\Roaming\\local-knowledge-base\\kb',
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

let dir: string;
let file: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'kb-c91-config-'));
  file = join(dir, 'config.json');
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

/** 规范化视图的 backup 段读取（红相位 AppConfig 未增补——经联合类型安全访问） */
function backupOf(config: AppConfig): BackupScheduleSegment | undefined {
  return (config as AppConfigWithBackup).backup;
}

describe('C91 config backup 段 Schema（零键增量 + 类型校验 + N≥1；spec §6 / system-design §2.1 / EARS C91-④校验层）', () => {
  it('backup 段无记录 = 键不存在（零键增量惯例——window/templates 段先例，不补默认键）', () => {
    const config = normalizeConfig({ kbRoot: DEFAULTS.kbRoot }, DEFAULTS);
    expect(Object.prototype.hasOwnProperty.call(config, 'backup'), '无记录时 normalizeConfig 不应产生 backup 键（零键增量——naive 补默认即违规）').toBe(false);
    expect(backupOf(config), '无记录时 backup 段应为 undefined').toBeUndefined();
  });

  it('合法段四键逐字段保留：enabled/frequency/retention/dir（EARS C91-①④配置面 + C-6 目录锁定）', () => {
    const config = normalizeConfig(
      { backup: { enabled: true, frequency: 'daily', retention: 3, dir: 'F:\\backups\\kb' } },
      DEFAULTS
    );
    const backup = backupOf(config);
    expect(backup, '合法 backup 段未透出（normalizeConfig 未接线 backup 段——红相位预期红）').toBeDefined();
    expect(backup!.enabled, 'enabled=true 应保留').toBe(true);
    expect(backup!.frequency, 'frequency=daily 应保留').toBe('daily');
    expect(backup!.retention, 'retention=3 应保留').toBe(3);
    expect(backup!.dir, 'dir=F:\\backups\\kb 应保留（C-6 目标目录持久化键）').toBe('F:\\backups\\kb');
  });

  it('enabled 严格布尔：非布尔值（字符串/数字/null）省略该键，同段其余字段不受累', () => {
    const config = backupOf(normalizeConfig(
      { backup: { enabled: 'yes', frequency: 'weekly', retention: 2 } },
      DEFAULTS
    ));
    expect(config, '段内存在合法字段时 backup 段应透出').toBeDefined();
    expect(config && Object.prototype.hasOwnProperty.call(config, 'enabled'), "enabled='yes'（非布尔）应省略键而非透传脏值").toBe(false);
    expect(config!.frequency, 'enabled 非法不应连累 frequency（字段级容错——window 段 posInt 先例）').toBe('weekly');
    expect(config!.retention, 'enabled 非法不应连累 retention').toBe(2);
  });

  it('frequency 值域 daily/weekly（PRD 锁定两档）；非法值省略该键', () => {
    const daily = backupOf(normalizeConfig({ backup: { frequency: 'daily' } }, DEFAULTS));
    expect(daily?.frequency, 'frequency=daily 应保留').toBe('daily');
    const weekly = backupOf(normalizeConfig({ backup: { frequency: 'weekly' } }, DEFAULTS));
    expect(weekly?.frequency, 'frequency=weekly 应保留').toBe('weekly');
    for (const bad of ['hourly', 'abc', 1, null]) {
      const config = backupOf(normalizeConfig({ backup: { frequency: bad, retention: 5 } }, DEFAULTS));
      expect(config && Object.prototype.hasOwnProperty.call(config, 'frequency'), `frequency=${String(bad)}（非法值域）应省略键`).toBe(false);
      expect(config?.retention, `frequency 非法不应连累 retention（值=${String(bad)}）`).toBe(5);
    }
  });

  it('retention N≥1 校验 + 上界 99：1/99 保留；0/负数/小数/超上界/字符串/null 省略该键（EARS C91-④ + §2.1 校验表）', () => {
    for (const good of [1, 7, 50, 99]) {
      const config = backupOf(normalizeConfig({ backup: { retention: good } }, DEFAULTS));
      expect(config?.retention, `retention=${good}（合法整数 1-99）应保留`).toBe(good);
    }
    for (const bad of [0, -1, 1.5, 100, '3', null]) {
      const config = backupOf(normalizeConfig({ backup: { retention: bad, enabled: true } }, DEFAULTS));
      expect(config && Object.prototype.hasOwnProperty.call(config, 'retention'), `retention=${String(bad)}（违反 N≥1 或上界 99）应省略键而非透传`).toBe(false);
      expect(config?.enabled, `retention 非法不应连累 enabled（值=${String(bad)}）`).toBe(true);
    }
  });

  it('dir 键：非空字符串保留（trim 口径）；空串/空白/非字符串省略该键', () => {
    const kept = backupOf(normalizeConfig({ backup: { dir: '  F:\\backups  ' } }, DEFAULTS));
    expect(kept?.dir, 'dir 非空字符串应保留（trim 口径）').toBe('F:\\backups');
    for (const bad of ['', '   ', 42, null]) {
      const config = backupOf(normalizeConfig({ backup: { dir: bad, enabled: true } }, DEFAULTS));
      expect(config && Object.prototype.hasOwnProperty.call(config, 'dir'), `dir=${JSON.stringify(bad)}（非法目录值）应省略键`).toBe(false);
      expect(config?.enabled, `dir 非法不应连累 enabled（值=${JSON.stringify(bad)}）`).toBe(true);
    }
  });

  it('段空/全非法/非对象 → 段键整体省略（不落空对象——window 段「键整体省略」先例）', () => {
    expect(backupOf(normalizeConfig({ backup: {} }, DEFAULTS)), '空对象段应整体省略（不落空对象）').toBeUndefined();
    expect(backupOf(normalizeConfig({ backup: { enabled: 'x', frequency: 'y', retention: 0, dir: '' } }, DEFAULTS)), '全字段非法应整体省略段键').toBeUndefined();
    expect(backupOf(normalizeConfig({ backup: null }, DEFAULTS)), 'backup=null 非对象应省略段键').toBeUndefined();
    expect(backupOf(normalizeConfig({ backup: [1] }, DEFAULTS)), 'backup=数组非对象应省略段键').toBeUndefined();
  });

  it('writeConfig 磁盘往返：backup 段持久化且读回一致（ConfigStore 四纪律——内存态与磁盘态一致）', () => {
    writeFileSync(file, JSON.stringify({ backup: { enabled: true, frequency: 'daily', retention: 3, dir: 'F:\\backups\\kb' } }), 'utf8');
    const loaded = loadConfig(dir, DEFAULTS);
    expect(backupOf(loaded.config), '磁盘已存 backup 段但规范化视图未透出（红相位预期红——normalizeConfig 未接线）').toBeDefined();
    expect(backupOf(loaded.config)?.enabled, '读回应保留 enabled=true').toBe(true);
    const store = new ConfigStore(dir, DEFAULTS);
    const next = { ...store.get() } as AppConfigWithBackup;
    next.backup = { enabled: true, frequency: 'daily', retention: 3, dir: 'F:\\backups\\kb' };
    store.replace(next);
    const onDisk = JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
    expect(onDisk['backup'], 'replace 后磁盘应含 backup 段').toBeDefined();
    expect(backupOf(loadConfig(dir, DEFAULTS).config), '替换后重新加载应读回 backup 段').toBeDefined();
  });

  it('backup 段未知子键磁盘保留（ConfigStore 四纪律：未知键保留——mcp/siyuan 段显式再合并先例）', () => {
    writeFileSync(file, JSON.stringify({ backup: { enabled: true, futureKey: 'x' } }), 'utf8');
    const store = new ConfigStore(dir, DEFAULTS);
    const next = { ...store.get() } as AppConfigWithBackup;
    next.backup = { enabled: true };
    store.replace(next);
    const onDisk = JSON.parse(readFileSync(file, 'utf8')) as { backup?: Record<string, unknown> };
    expect(onDisk['backup']?.['futureKey'], 'backup 段未知子键 futureKey 应原样保留（版本升降级不丢设置——writeConfig mcp/siyuan 再合并同款纪律）').toBe('x');
  });
});

describe('C91 mergeConfigPatch backup 段字段级合并（templates 段先例：未提供字段沿用当前值）', () => {
  it('补丁无 backup → 当前 backup 段原样保留（设置保存路径零回归）', () => {
    const current = { ...DEFAULTS, backup: { enabled: true, frequency: 'daily', retention: 3, dir: 'F:\\b' } } as AppConfigWithBackup;
    const merged = mergeConfigPatch(current, {} as ConfigPatch) as AppConfigWithBackup;
    expect(merged.backup, '补丁未触碰 backup 时段应保留（templates 段先例——未提供字段沿用当前值）')
      .toEqual({ enabled: true, frequency: 'daily', retention: 3, dir: 'F:\\b' });
  });

  it('补丁提供 backup 部分字段 → 字段级合并（enabled=false 覆盖，其余沿用）', () => {
    const current = { ...DEFAULTS, backup: { enabled: true, frequency: 'weekly', retention: 5, dir: 'F:\\b' } } as AppConfigWithBackup;
    const merged = mergeConfigPatch(current, { backup: { enabled: false } } as unknown as ConfigPatch) as AppConfigWithBackup;
    expect(merged.backup, '字段级合并结果错误（enabled 覆盖 + 其余沿用——templates 段同款语义）')
      .toEqual({ enabled: false, frequency: 'weekly', retention: 5, dir: 'F:\\b' });
  });

  it('两侧均无 backup → 输出无 backup 键（零键增量——不落空对象）', () => {
    const merged = mergeConfigPatch(DEFAULTS, {} as ConfigPatch) as AppConfigWithBackup;
    expect(Object.prototype.hasOwnProperty.call(merged, 'backup'), '两侧均无 backup 时输出不应含 backup 键').toBe(false);
  });
});

describe('C91 保存期校验闸接线（system-design §2.1 validateBackupPatch——ipc-handlers 不可单测 import，源码级接线守护）', () => {
  it('ipc-handlers.ts 含 validateBackupPatch 校验函数与 config:set 接线（保存期 ValidationError 闸——组合规则/dir 库外校验宿主）', async () => {
    const handlersPath = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'main', 'ipc-handlers.ts');
    const src = await readFile(handlersPath, 'utf8');
    expect(src, 'main/ipc-handlers.ts 缺 validateBackupPatch（§2.1 保存期校验闸——enabled/frequency/retention 1-99/dir 绝对路径库外/组合规则 ValidationError；validateSiyuanPatch 先例同族）').toMatch(/validateBackupPatch/);
  });
});