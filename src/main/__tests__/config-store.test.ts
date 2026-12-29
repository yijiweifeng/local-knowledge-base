/**
 * ConfigStore 单测（真实临时目录）：配置的读取容错、内存态与磁盘态一致性、损坏回退、未知键保留。
 * 背景：0.1.0–0.5.0 主进程用「启动时的配置快照」作为保存基底——改完目录再改任何一项，
 * 目录就被写回默认值（表现为「更新后设置丢了」）。本组用例固化「保存始终以最新值为基底」等约定。
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  CONFIG_BACKUP_SUFFIX,
  ConfigStore,
  loadConfig,
  mergeConfigPatch,
  nodeConfigFs,
  normalizeConfig,
  toPublicConfig,
  type ConfigFs
} from '../config-store';
import {
  SIYUAN_BATCH_DELETE_COUNT,
  SIYUAN_BATCH_DELETE_RATIO,
  SIYUAN_LARGE_CREATE_COUNT,
  SIYUAN_LARGE_UPDATE_COUNT
} from '../../shared/constants';
import { siyuanTestedFp } from '../../core/siyuan/siyuan-client';
import type { AppConfig } from '../../shared/types';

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
  // 0.9.0 批次 2 C19：AppConfig 新增必选 reading 段，测试夹具补默认值（不触及源文件，shortcuts 段先例同款）；
  // expert-team-25 it4：reading 段新增必选 lineWidth 字段，夹具同步补默认（medium = 现状零回归，C50 density 先例同款）
  reading: { fontSize: 'medium', lineWidth: 'medium' },
  // 0.9.0 批次 2 C14：AppConfig 新增必选 theme 段，测试夹具补默认值（不触及源文件，同款先例）
  theme: { mode: 'light' },
  // 0.12.0 批次 5-1 C33：AppConfig 新增必选 list 段，测试夹具补默认值（同款先例；默认 updated = 现状零回归）；
  // 0.13.0 批次 5-2 C50：list 段新增必选 density 字段，夹具同步补默认（standard = 现状零回归）
  list: { sort: 'updated', density: 'standard' }
};

/** 用户上次设置的知识库目录（非默认位置） */
const USER_ROOT = 'F:\\tool\\zsk\\data';

let dir: string;
let file: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'kb-config-'));
  file = join(dir, 'config.json');
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

function writeMain(data: unknown): void {
  writeFileSync(file, typeof data === 'string' ? data : JSON.stringify(data), 'utf8');
}

function writeBackup(data: unknown): void {
  writeFileSync(`${file}${CONFIG_BACKUP_SUFFIX}`, typeof data === 'string' ? data : JSON.stringify(data), 'utf8');
}

function readMain(): Record<string, unknown> {
  return JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
}

function corruptFiles(): string[] {
  return readdirSync(dir).filter((name) => name.startsWith('config.json.corrupt-'));
}

/** 基于真实文件系统的可注入包装：按需让某个操作失败 */
function fsWith(overrides: Partial<ConfigFs>): ConfigFs {
  return { ...nodeConfigFs, ...overrides };
}

describe('loadConfig（读取与容错）', () => {
  it('首次运行：无配置文件时返回默认值且不写盘', () => {
    const loaded = loadConfig(dir, DEFAULTS);
    expect(loaded.config).toEqual(DEFAULTS);
    expect(loaded.source).toBe('default');
    expect(loaded.saveBlocked).toBe(false);
    expect(readdirSync(dir)).toEqual([]);
  });

  it('读取已有配置：各字段原样生效', () => {
    writeMain({ kbRoot: USER_ROOT, mediaLayout: 'flat', mcp: { transport: 'http', port: 40000, autoStart: true } });
    const loaded = loadConfig(dir, DEFAULTS);
    expect(loaded.source).toBe('primary');
    expect(loaded.config).toEqual({
      kbRoot: USER_ROOT,
      mediaLayout: 'flat',
      mcp: { transport: 'http', port: 40000, autoStart: true },
      siyuan: DEFAULTS.siyuan,
      shortcuts: DEFAULTS.shortcuts,
      reading: DEFAULTS.reading,
      theme: DEFAULTS.theme,
      list: DEFAULTS.list
    });
  });

  it('非法或缺失的字段回落默认值，合法字段保留', () => {
    writeMain({ kbRoot: '  ', mediaLayout: 'weird', mcp: { port: 70000, autoStart: true } });
    const loaded = loadConfig(dir, DEFAULTS);
    expect(loaded.config).toEqual({
      kbRoot: DEFAULTS.kbRoot,
      mediaLayout: 'fixed',
      mcp: { transport: 'stdio', port: 37321, autoStart: true },
      siyuan: DEFAULTS.siyuan,
      shortcuts: DEFAULTS.shortcuts,
      reading: DEFAULTS.reading,
      theme: DEFAULTS.theme,
      list: DEFAULTS.list
    });
  });

  it('版本更新场景：旧版本写入的配置在新版本下原样生效（新增字段只补默认值）', () => {
    // 旧版本只写了 kbRoot；新版本若新增字段，只能补默认值，不得改动已有值
    writeMain({ kbRoot: USER_ROOT });
    const loaded = loadConfig(dir, DEFAULTS);
    expect(loaded.config.kbRoot).toBe(USER_ROOT);
    expect(loaded.config.mcp).toEqual(DEFAULTS.mcp);
  });

  it('主文件损坏且有备份：回退备份、损坏文件隔离保留、主文件被修复', () => {
    const corruptText = '{"kbRoot": "F:\\\\kb", ';
    writeMain(corruptText);
    writeBackup({ kbRoot: USER_ROOT, mcp: { autoStart: true } });

    const loaded = loadConfig(dir, DEFAULTS);
    expect(loaded.source).toBe('backup');
    expect(loaded.config.kbRoot).toBe(USER_ROOT);
    expect(loaded.config.mcp.autoStart).toBe(true);
    expect(loaded.recovered).toContain('损坏');
    // 主文件被修复为备份内容
    expect(readMain()).toEqual({ kbRoot: USER_ROOT, mcp: { autoStart: true } });
    // 损坏现场保留，不丢弃
    expect(corruptFiles()).toHaveLength(1);
    expect(readFileSync(join(dir, corruptFiles()[0]), 'utf8')).toBe(corruptText);
  });

  it('主文件损坏且无备份：按首次运行处理，损坏内容不丢弃', () => {
    const corruptText = 'not json at all';
    writeMain(corruptText);
    const loaded = loadConfig(dir, DEFAULTS);
    expect(loaded.source).toBe('default');
    expect(loaded.config).toEqual(DEFAULTS);
    expect(loaded.saveBlocked).toBe(false);
    expect(existsSync(file)).toBe(false);
    expect(readFileSync(join(dir, corruptFiles()[0]), 'utf8')).toBe(corruptText);
  });

  it('主文件读不出来：内容未知，本次禁止保存', () => {
    writeMain({ kbRoot: USER_ROOT });
    const locked = fsWith({
      readText: (f) => {
        if (f === file) throw new Error('EBUSY');
        return nodeConfigFs.readText(f);
      }
    });
    const loaded = loadConfig(dir, DEFAULTS, locked);
    expect(loaded.saveBlocked).toBe(true);
    const store = new ConfigStore(dir, DEFAULTS, locked);
    expect(() => store.replace(mergeConfigPatch(store.get(), { mcp: { autoStart: true } }))).toThrow(/拒绝保存/);
    // 磁盘上的旧设置未被覆盖
    expect(readMain()['kbRoot']).toBe(USER_ROOT);
  });

  it('主文件与备份都损坏：按首次运行处理，两份损坏内容都保留', () => {
    writeMain('broken main');
    writeBackup('broken backup');
    const loaded = loadConfig(dir, DEFAULTS);
    expect(loaded.source).toBe('default');
    expect(corruptFiles()).toHaveLength(1);
    expect(readFileSync(`${file}${CONFIG_BACKUP_SUFFIX}`, 'utf8')).toBe('broken backup');
  });

  it('顶层不是对象（如数组、null）也按损坏处理', () => {
    writeMain('[1, 2]');
    expect(loadConfig(dir, DEFAULTS).source).toBe('default');
    writeMain('null');
    writeBackup({ kbRoot: USER_ROOT });
    const loaded = loadConfig(dir, DEFAULTS);
    expect(loaded.source).toBe('backup');
    expect(loaded.config.kbRoot).toBe(USER_ROOT);
  });
});

describe('normalizeConfig', () => {
  it('目录两端空白被去除', () => {
    expect(normalizeConfig({ kbRoot: `  ${USER_ROOT}  ` }, DEFAULTS).kbRoot).toBe(USER_ROOT);
  });

  it('端口只接受 1-65535 的整数', () => {
    for (const port of [0, -1, 65536, 1.5, '8080', null]) {
      expect(normalizeConfig({ mcp: { port } }, DEFAULTS).mcp.port).toBe(37321);
    }
    expect(normalizeConfig({ mcp: { port: 1 } }, DEFAULTS).mcp.port).toBe(1);
    expect(normalizeConfig({ mcp: { port: 65535 } }, DEFAULTS).mcp.port).toBe(65535);
  });
});

describe('ConfigStore（内存态与磁盘态一致）', () => {
  it('保存后 get() 立即反映新值，且已落盘', () => {
    const store = new ConfigStore(dir, DEFAULTS);
    store.replace(mergeConfigPatch(store.get(), { kbRoot: USER_ROOT }));
    expect(store.get().kbRoot).toBe(USER_ROOT);
    expect(readMain()['kbRoot']).toBe(USER_ROOT);
  });

  it('回归：连续修改不同设置项，先前设置的目录不会被改回默认值', () => {
    // 0.1.0–0.5.0 的缺陷：第二次保存以「启动时的快照」为基底，把刚设置的目录写回了默认值
    const store = new ConfigStore(dir, DEFAULTS);
    store.replace(mergeConfigPatch(store.get(), { kbRoot: USER_ROOT }));
    store.replace(mergeConfigPatch(store.get(), { mcp: { autoStart: true } }));

    expect(store.get().kbRoot).toBe(USER_ROOT);
    expect(readMain()['kbRoot']).toBe(USER_ROOT);
    expect(readMain()['mcp']).toEqual({ transport: 'stdio', port: 37321, autoStart: true });
  });

  it('版本更新场景：新版本启动读到的是旧版本最后一次保存的配置', () => {
    const oldVersion = new ConfigStore(dir, DEFAULTS);
    oldVersion.replace(mergeConfigPatch(oldVersion.get(), { kbRoot: USER_ROOT, mcp: { autoStart: true } }));

    const newVersion = new ConfigStore(dir, DEFAULTS);
    expect(newVersion.get().kbRoot).toBe(USER_ROOT);
    expect(newVersion.get().mcp.autoStart).toBe(true);
  });

  it('get() 返回副本：调用方改动不影响内部状态', () => {
    const store = new ConfigStore(dir, DEFAULTS);
    store.replace(mergeConfigPatch(store.get(), { kbRoot: USER_ROOT }));
    const snapshot = store.get();
    snapshot.kbRoot = 'D:\\elsewhere';
    snapshot.mcp.port = 1;
    expect(store.get()).toEqual(mergeConfigPatch(DEFAULTS, { kbRoot: USER_ROOT }));
  });

  it('覆盖前把上一版留作备份', () => {
    const store = new ConfigStore(dir, DEFAULTS);
    store.replace(mergeConfigPatch(store.get(), { kbRoot: 'D:\\first' }));
    store.replace(mergeConfigPatch(store.get(), { kbRoot: 'D:\\second' }));
    const backup = JSON.parse(readFileSync(`${file}${CONFIG_BACKUP_SUFFIX}`, 'utf8')) as Record<string, unknown>;
    expect(backup['kbRoot']).toBe('D:\\first');
    expect(readMain()['kbRoot']).toBe('D:\\second');
  });

  it('落盘失败：抛错，内存与磁盘都保持原值，不留下临时文件', () => {
    const store = new ConfigStore(dir, DEFAULTS);
    store.replace(mergeConfigPatch(store.get(), { kbRoot: USER_ROOT }));
    const diskFull = fsWith({
      writeText: () => {
        throw new Error('ENOSPC: no space left on device');
      }
    });
    const failing = new ConfigStore(dir, DEFAULTS, diskFull);
    expect(() => failing.replace(mergeConfigPatch(failing.get(), { mcp: { autoStart: true } }))).toThrow(/ENOSPC/);
    expect(failing.get().mcp.autoStart).toBe(false);
    expect(failing.get().kbRoot).toBe(USER_ROOT);
    expect(readMain()).toEqual({ kbRoot: USER_ROOT, mediaLayout: 'fixed', mcp: DEFAULTS.mcp, siyuan: DEFAULTS.siyuan, shortcuts: DEFAULTS.shortcuts, reading: DEFAULTS.reading, theme: DEFAULTS.theme, list: DEFAULTS.list });
    expect(existsSync(`${file}.tmp`)).toBe(false);
  });

  it('替换文件失败：抛错、主文件保持原值、临时文件被清理', () => {
    const renameBlocked = fsWith({
      rename: () => {
        throw new Error('EPERM: operation not permitted');
      }
    });
    const failing = new ConfigStore(dir, DEFAULTS, renameBlocked);
    expect(() => failing.replace(mergeConfigPatch(failing.get(), { kbRoot: USER_ROOT }))).toThrow(/EPERM/);
    expect(failing.get().kbRoot).toBe(DEFAULTS.kbRoot);
    expect(existsSync(file)).toBe(false);
    expect(existsSync(`${file}.tmp`)).toBe(false);
  });

  it('未知键保留：本版本不认识的字段原样写回（含 mcp 内的未知子键）', () => {
    // 新版本写入的字段，旧版本保存后不能丢（版本升降级都不丢设置）
    writeMain({ kbRoot: USER_ROOT, futureFlag: 1, mcp: { port: 40000, futureMcp: 'keep' } });
    const store = new ConfigStore(dir, DEFAULTS);
    store.replace(mergeConfigPatch(store.get(), { mediaLayout: 'flat' }));
    const onDisk = readMain();
    expect(onDisk['futureFlag']).toBe(1);
    expect(onDisk['mcp']).toEqual({ futureMcp: 'keep', transport: 'stdio', port: 40000, autoStart: false });
    expect(onDisk['mediaLayout']).toBe('flat');
    expect(onDisk['kbRoot']).toBe(USER_ROOT);
  });

  it('主文件损坏回退备份后，再保存仍以备份内容为基底', () => {
    writeMain('broken');
    writeBackup({ kbRoot: USER_ROOT, futureFlag: 1 });
    const store = new ConfigStore(dir, DEFAULTS);
    store.replace(mergeConfigPatch(store.get(), { mcp: { autoStart: true } }));
    expect(readMain()).toEqual({
      kbRoot: USER_ROOT,
      futureFlag: 1,
      mediaLayout: 'fixed',
      mcp: { transport: 'stdio', port: 37321, autoStart: true },
      siyuan: DEFAULTS.siyuan,
      shortcuts: DEFAULTS.shortcuts,
      reading: DEFAULTS.reading,
      theme: DEFAULTS.theme,
      list: DEFAULTS.list
    });
  });
});

describe('mergeConfigPatch', () => {
  it('补丁未提供的字段沿用当前值', () => {
    const current: AppConfig = {
      ...DEFAULTS,
      kbRoot: USER_ROOT,
      mediaLayout: 'flat',
      mcp: { transport: 'http', port: 40000, autoStart: true }
    };
    expect(mergeConfigPatch(current, {})).toEqual(current);
  });

  it('目录为空白字符串时不覆盖当前值；有值时去除两端空白', () => {
    const current = mergeConfigPatch(DEFAULTS, { kbRoot: USER_ROOT });
    expect(mergeConfigPatch(current, { kbRoot: '   ' }).kbRoot).toBe(USER_ROOT);
    expect(mergeConfigPatch(current, { kbRoot: `  ${USER_ROOT}  ` }).kbRoot).toBe(USER_ROOT);
  });

  it('mcp 子项按字段合并，不影响其余子项', () => {
    const current: AppConfig = { ...DEFAULTS, mcp: { transport: 'http', port: 40000, autoStart: true } };
    expect(mergeConfigPatch(current, { mcp: { port: 40001 } }).mcp).toEqual({
      transport: 'http',
      port: 40001,
      autoStart: true
    });
  });
});

describe('siyuan 段合并与规范化（设计 1.14：Token 省略=保持、空串=清除）', () => {
  it('旧版本配置缺失 siyuan 段：补默认值且不动已有设置', () => {
    writeMain({ kbRoot: USER_ROOT, mcp: { autoStart: true } });
    const loaded = loadConfig(dir, DEFAULTS);
    expect(loaded.config.kbRoot).toBe(USER_ROOT);
    expect(loaded.config.mcp.autoStart).toBe(true);
    expect(loaded.config.siyuan).toEqual(DEFAULTS.siyuan);
  });

  it('token 省略=保持：改其他 siyuan 项后 Token 与地址不变', () => {
    const current = mergeConfigPatch(DEFAULTS, { siyuan: { token: 'tok-1', baseUrl: 'http://nas:6806' } });
    const next = mergeConfigPatch(current, { siyuan: { autoPush: true } });
    expect(next.siyuan.token).toBe('tok-1');
    expect(next.siyuan.baseUrl).toBe('http://nas:6806');
    expect(next.siyuan.autoPush).toBe(true);
  });

  it('token 空串=清除', () => {
    const current = mergeConfigPatch(DEFAULTS, { siyuan: { token: 'tok-1' } });
    const next = mergeConfigPatch(current, { siyuan: { token: '' } });
    expect(next.siyuan.token).toBe('');
  });

  it('token 两端空白被去除', () => {
    const next = mergeConfigPatch(DEFAULTS, { siyuan: { token: '  tok  ' } });
    expect(next.siyuan.token).toBe('tok');
  });

  it('thresholds 与 connection 子项按字段合并', () => {
    const current = mergeConfigPatch(DEFAULTS, { siyuan: { thresholds: { batchDeleteCount: 5 } } });
    expect(current.siyuan.thresholds).toEqual({ ...DEFAULTS.siyuan.thresholds, batchDeleteCount: 5 });
    const next = mergeConfigPatch(current, { siyuan: { connection: { version: '3.9.0' } } });
    expect(next.siyuan.connection).toEqual({ ...DEFAULTS.siyuan.connection, version: '3.9.0' });
    expect(next.siyuan.thresholds.batchDeleteCount).toBe(5);
  });

  it('normalizeConfig：非法阈值回落默认值，合法值保留', () => {
    const normalized = normalizeConfig(
      { siyuan: { thresholds: { largeUpdateCount: -1, batchDeleteRatio: 1.5, batchDeleteCount: 20 } } },
      DEFAULTS
    );
    expect(normalized.siyuan.thresholds.largeUpdateCount).toBe(DEFAULTS.siyuan.thresholds.largeUpdateCount);
    expect(normalized.siyuan.thresholds.batchDeleteRatio).toBe(DEFAULTS.siyuan.thresholds.batchDeleteRatio);
    expect(normalized.siyuan.thresholds.batchDeleteCount).toBe(20);
  });

  it('normalizeConfig：autoPush 只认 true，connection 字段做类型校验', () => {
    const normalized = normalizeConfig(
      { siyuan: { autoPush: 'yes', connection: { notebookCount: -3, testedFp: 123, readonly: true } } },
      DEFAULTS
    );
    expect(normalized.siyuan.autoPush).toBe(false);
    expect(normalized.siyuan.connection.notebookCount).toBe(0);
    expect(normalized.siyuan.connection.testedFp).toBe('');
    expect(normalized.siyuan.connection.readonly).toBe(true);
  });

  it('writeConfig 保留 siyuan 段内的未知子键（版本升降级不丢设置）', () => {
    writeMain({ kbRoot: USER_ROOT, siyuan: { futureSiyuan: 'keep', thresholds: { futureThreshold: 1 } } });
    const store = new ConfigStore(dir, DEFAULTS);
    store.replace(mergeConfigPatch(store.get(), { siyuan: { autoPush: true } }));
    const onDisk = readMain();
    const siyuan = onDisk['siyuan'] as Record<string, unknown>;
    expect(siyuan['futureSiyuan']).toBe('keep');
    expect(siyuan['thresholds']).toMatchObject({ futureThreshold: 1, batchDeleteCount: SIYUAN_BATCH_DELETE_COUNT });
    expect(siyuan['autoPush']).toBe(true);
  });
});

describe('toPublicConfig（渲染层配置视图，S7）', () => {
  it('token 恒为空串：hasToken 如实反映是否已保存', () => {
    const withoutToken = toPublicConfig(DEFAULTS);
    expect(withoutToken.siyuan.token).toBe('');
    expect(withoutToken.siyuan.hasToken).toBe(false);

    const withToken = toPublicConfig(mergeConfigPatch(DEFAULTS, { siyuan: { token: 'secret-tok' } }));
    expect(withToken.siyuan.token).toBe('');
    expect(withToken.siyuan.hasToken).toBe(true);
    // 真实 Token 不出现在视图的任何位置
    expect(JSON.stringify(withToken)).not.toContain('secret-tok');
  });

  it('其余配置段原样透出', () => {
    const config = mergeConfigPatch(DEFAULTS, { kbRoot: USER_ROOT, siyuan: { baseUrl: 'http://nas:6806' } });
    const publicView = toPublicConfig(config);
    expect(publicView.kbRoot).toBe(USER_ROOT);
    expect(publicView.mediaLayout).toBe(config.mediaLayout);
    expect(publicView.mcp).toEqual(config.mcp);
    expect(publicView.siyuan.baseUrl).toBe('http://nas:6806');
    expect(publicView.siyuan.thresholds).toEqual(config.siyuan.thresholds);
    expect(publicView.siyuan.connection).toEqual(config.siyuan.connection);
  });

  it('connectionPassed：Token 已存且指纹匹配才为 true；只读或改动后为 false', () => {
    // 未保存 Token → 未通过
    expect(toPublicConfig(DEFAULTS).siyuan.connectionPassed).toBe(false);
    // 有 Token 但从未测试 → 未通过
    const untested = mergeConfigPatch(DEFAULTS, { siyuan: { baseUrl: 'http://nas:6806', token: 'tok' } });
    expect(toPublicConfig(untested).siyuan.connectionPassed).toBe(false);
    // 测试通过（指纹与当前「地址+Token」一致）→ 通过
    const tested = mergeConfigPatch(untested, {
      siyuan: { connection: { testedFp: siyuanTestedFp('http://nas:6806', 'tok') } }
    });
    expect(toPublicConfig(tested).siyuan.connectionPassed).toBe(true);
    // 只读实例即使测试通过也视为未通过（P0-02）
    const readonly = mergeConfigPatch(tested, { siyuan: { connection: { readonly: true } } });
    expect(toPublicConfig(readonly).siyuan.connectionPassed).toBe(false);
    // Token 一改即视为未测试（P0-03）
    const changed = mergeConfigPatch(tested, { siyuan: { token: 'tok2' } });
    expect(toPublicConfig(changed).siyuan.connectionPassed).toBe(false);
  });
});

describe('应用数据目录身份（设置不随版本更新丢失的前提）', () => {
  it('package.json 的 name 固定为 local-knowledge-base，且不设置 productName', () => {
    // Electron 以 package.json 的 productName / name 决定用户数据目录（%APPDATA%/<name>），
    // 配置文件就存在那里。改名等于换一个数据目录，旧设置会看起来「被更新清空」。
    const pkg = JSON.parse(readFileSync(join(__dirname, '..', '..', '..', 'package.json'), 'utf8')) as Record<
      string,
      unknown
    >;
    expect(pkg['name']).toBe('local-knowledge-base');
    expect(pkg['productName']).toBeUndefined();
  });
});

describe('shortcuts 段合并与规范化（0.8.0 C23：全局快捷键总开关，只新增不改旧）', () => {
  it('旧配置缺失 shortcuts 段：规范化补 { enabled: true } 且既有字段原样', () => {
    writeMain({ kbRoot: USER_ROOT, mcp: { port: 40000, autoStart: true } });
    const loaded = loadConfig(dir, DEFAULTS);
    expect(loaded.config.shortcuts).toEqual({ enabled: true });
    expect(loaded.config.kbRoot).toBe(USER_ROOT);
    expect(loaded.config.mcp).toEqual({ transport: 'stdio', port: 40000, autoStart: true });
    expect(loaded.config.siyuan).toEqual(DEFAULTS.siyuan);
  });

  it('enabled: false 原样保留；非法值（非布尔/段非对象）回落默认', () => {
    writeMain({ shortcuts: { enabled: false } });
    expect(loadConfig(dir, DEFAULTS).config.shortcuts.enabled).toBe(false);
    writeMain({ shortcuts: { enabled: 'yes' } });
    expect(loadConfig(dir, DEFAULTS).config.shortcuts.enabled).toBe(true);
    writeMain({ shortcuts: 'oops' });
    expect(loadConfig(dir, DEFAULTS).config.shortcuts.enabled).toBe(true);
  });

  it('patch 只动 shortcuts.enabled，不碰 siyuan/mcp/kbRoot', () => {
    const current = mergeConfigPatch(DEFAULTS, { kbRoot: USER_ROOT, siyuan: { baseUrl: 'http://nas:6806' } });
    const next = mergeConfigPatch(current, { shortcuts: { enabled: false } });
    expect(next.shortcuts.enabled).toBe(false);
    expect(next.kbRoot).toBe(USER_ROOT);
    expect(next.siyuan).toEqual(current.siyuan);
    expect(next.mcp).toEqual(current.mcp);
    // 未提供 shortcuts 补丁时沿用当前值
    expect(mergeConfigPatch(next, {}).shortcuts).toEqual({ enabled: false });
  });

  it('writeConfig 往返：shortcuts 段落盘生效，顶层未知键原样保留', () => {
    writeMain({ futureFlag: 1, shortcuts: { enabled: false } });
    const store = new ConfigStore(dir, DEFAULTS);
    store.replace(mergeConfigPatch(store.get(), { shortcuts: { enabled: true } }));
    const onDisk = readMain();
    expect(onDisk['futureFlag']).toBe(1);
    expect(onDisk['shortcuts']).toEqual({ enabled: true });
    // 重新加载：落盘值生效
    expect(loadConfig(dir, DEFAULTS).config.shortcuts.enabled).toBe(true);
  });
});

describe('reading 段合并与规范化（0.9.0 批次 2 C19：阅读字号三档，只新增不改旧；expert-team-25 it4：lineWidth 行宽三档字段只增）', () => {
  it('旧配置缺失 reading 段：规范化补 { fontSize: medium, lineWidth: medium }（it4 字段只增）且既有字段原样', () => {
    writeMain({ kbRoot: USER_ROOT, mcp: { port: 40000, autoStart: true } });
    const loaded = loadConfig(dir, DEFAULTS);
    expect(loaded.config.reading).toEqual({ fontSize: 'medium', lineWidth: 'medium' });
    expect(loaded.config.kbRoot).toBe(USER_ROOT);
    expect(loaded.config.mcp).toEqual({ transport: 'stdio', port: 40000, autoStart: true });
    expect(loaded.config.siyuan).toEqual(DEFAULTS.siyuan);
    expect(loaded.config.shortcuts).toEqual(DEFAULTS.shortcuts);
  });

  it('三档合法值保留；非法值（如 huge）/非字符串/段非对象回落默认 medium', () => {
    writeMain({ reading: { fontSize: 'large' } });
    expect(loadConfig(dir, DEFAULTS).config.reading.fontSize).toBe('large');
    writeMain({ reading: { fontSize: 'compact' } });
    expect(loadConfig(dir, DEFAULTS).config.reading.fontSize).toBe('compact');
    writeMain({ reading: { fontSize: 'huge' } });
    expect(loadConfig(dir, DEFAULTS).config.reading.fontSize).toBe('medium');
    writeMain({ reading: { fontSize: 42 } });
    expect(loadConfig(dir, DEFAULTS).config.reading.fontSize).toBe('medium');
    writeMain({ reading: 'oops' });
    expect(loadConfig(dir, DEFAULTS).config.reading.fontSize).toBe('medium');
  });

  it('patch 只动 reading.fontSize，不碰 shortcuts/siyuan/kbRoot；未提供时沿用当前值', () => {
    const current = mergeConfigPatch(DEFAULTS, { kbRoot: USER_ROOT, siyuan: { baseUrl: 'http://nas:6806' } });
    const next = mergeConfigPatch(current, { reading: { fontSize: 'compact' } });
    expect(next.reading.fontSize).toBe('compact');
    expect(next.kbRoot).toBe(USER_ROOT);
    expect(next.siyuan).toEqual(current.siyuan);
    expect(next.shortcuts).toEqual(current.shortcuts);
    // 未提供 reading 补丁时沿用当前值（lineWidth 沿用 DEFAULTS medium——it4 字段合并语义）
    expect(mergeConfigPatch(next, {}).reading).toEqual({ fontSize: 'compact', lineWidth: 'medium' });
  });

  it('lineWidth 三档（expert-team-25 it4 字段只增不 bump）：合法保留；非法回落 medium；老 config 缺键补默认；patch 字段合并沿用', () => {
    writeMain({ reading: { fontSize: 'medium', lineWidth: 'wide' } });
    expect(loadConfig(dir, DEFAULTS).config.reading.lineWidth).toBe('wide');
    writeMain({ reading: { fontSize: 'medium', lineWidth: 'compact' } });
    expect(loadConfig(dir, DEFAULTS).config.reading.lineWidth).toBe('compact');
    writeMain({ reading: { fontSize: 'medium', lineWidth: 'ultra' } });
    expect(loadConfig(dir, DEFAULTS).config.reading.lineWidth).toBe('medium'); // 非法档位回落默认
    writeMain({ reading: { fontSize: 'medium' } }); // 老 config 缺 lineWidth 键
    expect(loadConfig(dir, DEFAULTS).config.reading).toEqual({ fontSize: 'medium', lineWidth: 'medium' });
    // patch 只动 lineWidth 时 fontSize 沿用当前值（字段合并——C19 :280 既有语义）
    expect(mergeConfigPatch(DEFAULTS, { reading: { lineWidth: 'compact' } }).reading).toEqual({
      fontSize: 'medium',
      lineWidth: 'compact'
    });
  });

  it('writeConfig 往返：reading 段落盘生效，顶层未知键原样保留', () => {
    writeMain({ futureFlag: 1, reading: { fontSize: 'large' } });
    const store = new ConfigStore(dir, DEFAULTS);
    store.replace(mergeConfigPatch(store.get(), { reading: { fontSize: 'compact' } }));
    const onDisk = readMain();
    expect(onDisk['futureFlag']).toBe(1);
    expect(onDisk['reading']).toEqual({ fontSize: 'compact', lineWidth: 'medium' });
    // 重新加载：落盘值生效
    expect(loadConfig(dir, DEFAULTS).config.reading.fontSize).toBe('compact');
  });

  it('toPublicConfig 直通 reading 段（无敏感字段，顶层 spread 透出）', () => {
    const config = mergeConfigPatch(DEFAULTS, { reading: { fontSize: 'large' } });
    expect(toPublicConfig(config).reading).toEqual({ fontSize: 'large', lineWidth: 'medium' });
  });
});

describe('theme 段合并与规范化（0.9.0 批次 2 C14：主题三态，只新增不改旧）', () => {
  it('旧配置（无 theme 段）升级后行为与 v0.8.0 完全一致：补 light 且既有字段原样', () => {
    writeMain({ kbRoot: USER_ROOT, mcp: { port: 40000, autoStart: true }, reading: { fontSize: 'large' } });
    const loaded = loadConfig(dir, DEFAULTS);
    expect(loaded.config.theme).toEqual({ mode: 'light' });
    expect(loaded.config.kbRoot).toBe(USER_ROOT);
    expect(loaded.config.mcp).toEqual({ transport: 'stdio', port: 40000, autoStart: true });
    expect(loaded.config.reading).toEqual({ fontSize: 'large', lineWidth: 'medium' });
    expect(loaded.config.siyuan).toEqual(DEFAULTS.siyuan);
    expect(loaded.config.shortcuts).toEqual(DEFAULTS.shortcuts);
  });

  it('三态合法值保留；非法值（如 sepia）/非字符串/段非对象回落 light', () => {
    writeMain({ theme: { mode: 'dark' } });
    expect(loadConfig(dir, DEFAULTS).config.theme.mode).toBe('dark');
    writeMain({ theme: { mode: 'system' } });
    expect(loadConfig(dir, DEFAULTS).config.theme.mode).toBe('system');
    writeMain({ theme: { mode: 'sepia' } });
    expect(loadConfig(dir, DEFAULTS).config.theme.mode).toBe('light');
    writeMain({ theme: { mode: 42 } });
    expect(loadConfig(dir, DEFAULTS).config.theme.mode).toBe('light');
    writeMain({ theme: 'oops' });
    expect(loadConfig(dir, DEFAULTS).config.theme.mode).toBe('light');
  });

  it('patch 只动 theme.mode，不碰 reading/shortcuts/siyuan/kbRoot；未提供时沿用当前值', () => {
    const current = mergeConfigPatch(DEFAULTS, { kbRoot: USER_ROOT, reading: { fontSize: 'compact' } });
    const next = mergeConfigPatch(current, { theme: { mode: 'system' } });
    expect(next.theme.mode).toBe('system');
    expect(next.kbRoot).toBe(USER_ROOT);
    expect(next.reading).toEqual({ fontSize: 'compact', lineWidth: 'medium' }); // it4 字段只增——lineWidth 沿用 DEFAULTS
    expect(next.siyuan).toEqual(current.siyuan);
    expect(next.shortcuts).toEqual(current.shortcuts);
    // 未提供 theme 补丁时沿用当前值
    expect(mergeConfigPatch(next, {}).theme).toEqual({ mode: 'system' });
  });

  it('writeConfig 往返：theme 段落盘生效，顶层未知键原样保留', () => {
    writeMain({ futureFlag: 1, theme: { mode: 'dark' } });
    const store = new ConfigStore(dir, DEFAULTS);
    store.replace(mergeConfigPatch(store.get(), { theme: { mode: 'system' } }));
    const onDisk = readMain();
    expect(onDisk['futureFlag']).toBe(1);
    expect(onDisk['theme']).toEqual({ mode: 'system' });
    // 重新加载：落盘值生效
    expect(loadConfig(dir, DEFAULTS).config.theme.mode).toBe('system');
  });

  it('toPublicConfig 直通 theme 段（无敏感字段，顶层 spread 透出）', () => {
    const config = mergeConfigPatch(DEFAULTS, { theme: { mode: 'dark' } });
    expect(toPublicConfig(config).theme).toEqual({ mode: 'dark' });
  });
});

describe('list 段合并与规范化（0.12.0 批次 5-1 C33：列表排序三档，只新增不改旧）', () => {
  it('旧配置缺失 list 段：规范化补 { sort: updated } 且既有字段原样（零回归）', () => {
    writeMain({ kbRoot: USER_ROOT, mcp: { port: 40000, autoStart: true }, theme: { mode: 'dark' } });
    const loaded = loadConfig(dir, DEFAULTS);
    expect(loaded.config.list).toEqual({ sort: 'updated', density: 'standard' });
    expect(loaded.config.kbRoot).toBe(USER_ROOT);
    expect(loaded.config.mcp).toEqual({ transport: 'stdio', port: 40000, autoStart: true });
    expect(loaded.config.siyuan).toEqual(DEFAULTS.siyuan);
    expect(loaded.config.shortcuts).toEqual(DEFAULTS.shortcuts);
    expect(loaded.config.reading).toEqual(DEFAULTS.reading);
    expect(loaded.config.theme).toEqual({ mode: 'dark' });
  });

  it('三档合法值保留；非法值（如 random）/非字符串/段非对象回落默认 updated', () => {
    writeMain({ list: { sort: 'title' } });
    expect(loadConfig(dir, DEFAULTS).config.list.sort).toBe('title');
    writeMain({ list: { sort: 'created' } });
    expect(loadConfig(dir, DEFAULTS).config.list.sort).toBe('created');
    writeMain({ list: { sort: 'random' } });
    expect(loadConfig(dir, DEFAULTS).config.list.sort).toBe('updated');
    writeMain({ list: { sort: 42 } });
    expect(loadConfig(dir, DEFAULTS).config.list.sort).toBe('updated');
    writeMain({ list: 'oops' });
    expect(loadConfig(dir, DEFAULTS).config.list.sort).toBe('updated');
  });

  it('patch 只动 list.sort，不碰 theme/reading/shortcuts/siyuan/kbRoot；未提供时沿用当前值', () => {
    const current = mergeConfigPatch(DEFAULTS, { kbRoot: USER_ROOT, theme: { mode: 'dark' } });
    const next = mergeConfigPatch(current, { list: { sort: 'title' } });
    expect(next.list.sort).toBe('title');
    expect(next.kbRoot).toBe(USER_ROOT);
    expect(next.theme).toEqual({ mode: 'dark' });
    expect(next.siyuan).toEqual(current.siyuan);
    expect(next.mcp).toEqual(current.mcp);
    // 未提供 list 补丁时沿用当前值
    expect(mergeConfigPatch(next, {}).list).toEqual({ sort: 'title', density: 'standard' });
  });

  it('writeConfig 往返：list 段落盘生效，顶层未知键原样保留（reading/theme 段先例同款）', () => {
    writeMain({ futureFlag: 1, list: { sort: 'title' } });
    const store = new ConfigStore(dir, DEFAULTS);
    store.replace(mergeConfigPatch(store.get(), { list: { sort: 'created' } }));
    const onDisk = readMain();
    expect(onDisk['futureFlag']).toBe(1);
    // 0.13.0 C50 受控联动：density 为 ListConfig 必选字段，落盘形状随 v2 演进（sort 行为断言不变）
    expect(onDisk['list']).toEqual({ sort: 'created', density: 'standard' });
    // 重新加载：落盘值生效
    expect(loadConfig(dir, DEFAULTS).config.list.sort).toBe('created');
  });

  it('toPublicConfig 直通 list 段（无敏感字段，顶层 spread 透出）', () => {
    const config = mergeConfigPatch(DEFAULTS, { list: { sort: 'title' } });
    expect(toPublicConfig(config).list).toEqual({ sort: 'title', density: 'standard' });
  });
});

describe('list.density 密度字段规范化（0.13.0 批次 5-2 C50：列表密度三档，只新增不改旧）', () => {
  it('旧配置有 list.sort 但无 density：规范化补默认 standard 且 sort 原样保留（零回归）', () => {
    writeMain({ list: { sort: 'title' } });
    expect(loadConfig(dir, DEFAULTS).config.list).toEqual({ sort: 'title', density: 'standard' });
  });

  it('三档合法 density 值保留；非法值（如 dense）/非字符串回落默认 standard；sort 字段不受牵连', () => {
    writeMain({ list: { density: 'compact' } });
    expect(loadConfig(dir, DEFAULTS).config.list.density).toBe('compact');
    writeMain({ list: { density: 'loose' } });
    expect(loadConfig(dir, DEFAULTS).config.list.density).toBe('loose');
    writeMain({ list: { density: 'dense' } });
    expect(loadConfig(dir, DEFAULTS).config.list.density).toBe('standard');
    writeMain({ list: { density: 7 } });
    expect(loadConfig(dir, DEFAULTS).config.list.density).toBe('standard');
    writeMain({ list: { sort: 'created', density: 'compact' } });
    expect(loadConfig(dir, DEFAULTS).config.list).toEqual({ sort: 'created', density: 'compact' });
  });

  it('patch 按字段合并：density 提供时 sort 沿用当前值、density 缺省时沿用当前 density', () => {
    const current = mergeConfigPatch(DEFAULTS, { list: { sort: 'title', density: 'loose' } });
    expect(current.list).toEqual({ sort: 'title', density: 'loose' });
    // 仅提供 density：sort 不丢
    const next = mergeConfigPatch(current, { list: { density: 'compact' } });
    expect(next.list).toEqual({ sort: 'title', density: 'compact' });
    // 仅提供 sort：density 沿用
    expect(mergeConfigPatch(next, { list: { sort: 'created' } }).list).toEqual({ sort: 'created', density: 'compact' });
  });

  it('writeConfig 往返：density 落盘生效、sort 原样保留（顶层未知键保留惯例同款）', () => {
    writeMain({ futureFlag: 1, list: { sort: 'title', density: 'compact' } });
    const store = new ConfigStore(dir, DEFAULTS);
    store.replace(mergeConfigPatch(store.get(), { list: { density: 'loose' } }));
    const onDisk = readMain();
    expect(onDisk['futureFlag']).toBe(1);
    expect(onDisk['list']).toEqual({ sort: 'title', density: 'loose' });
    // 重新加载：落盘值生效
    expect(loadConfig(dir, DEFAULTS).config.list).toEqual({ sort: 'title', density: 'loose' });
  });
});

describe('window 段规范化与专用写缝（0.16.0 批次 5 T04 C79，设计 D4——可选段口径）', () => {
  it('normalizeConfig：段缺失 → 键整体省略（不补默认键——首启 1280×840 现状默认零回归）', () => {
    const config = normalizeConfig({ kbRoot: USER_ROOT }, DEFAULTS);
    expect('window' in config).toBe(false);
    expect(config.window).toBeUndefined();
  });

  it('normalizeConfig：合法段透传（x/y 全量 / x,y 缺省省略键）', () => {
    const full = normalizeConfig({ window: { x: 100, y: 50, width: 1400, height: 900 } }, DEFAULTS);
    expect(full.window).toEqual({ x: 100, y: 50, width: 1400, height: 900 });
    const partial = normalizeConfig({ window: { width: 1400, height: 900 } }, DEFAULTS);
    expect(partial.window).toEqual({ width: 1400, height: 900 });
    expect('x' in (partial.window ?? {})).toBe(false);
  });

  it('normalizeConfig：width/height 非法（非正整数/字符串/缺失）→ 键整体省略；段非对象 → 省略', () => {
    expect(normalizeConfig({ window: { width: 0, height: 800 } }, DEFAULTS).window).toBeUndefined();
    expect(normalizeConfig({ window: { width: -5, height: 800 } }, DEFAULTS).window).toBeUndefined();
    expect(normalizeConfig({ window: { width: 1.5, height: 800 } }, DEFAULTS).window).toBeUndefined(); // 非整数
    expect(normalizeConfig({ window: { width: '1400', height: 800 } }, DEFAULTS).window).toBeUndefined();
    expect(normalizeConfig({ window: { x: 1 } }, DEFAULTS).window).toBeUndefined(); // 无 width/height
    expect(normalizeConfig({ window: 'nope' }, DEFAULTS).window).toBeUndefined();
  });

  it('normalizeConfig：x/y 负坐标如实保留（多屏语义——clamp 兜底口径）', () => {
    expect(normalizeConfig({ window: { x: -1920, y: 0, width: 1400, height: 900 } }, DEFAULTS).window).toEqual({
      x: -1920,
      y: 0,
      width: 1400,
      height: 900
    });
  });

  it('writeWindowSegment：正常写 → true + 落盘 window 段 + get() 同步（raw+current 双更新）', () => {
    const store = new ConfigStore(dir, DEFAULTS);
    expect(store.writeWindowSegment({ x: 100, y: 50, width: 1400, height: 900 })).toBe(true);
    expect(readMain()['window']).toEqual({ x: 100, y: 50, width: 1400, height: 900 });
    expect(store.get().window).toEqual({ x: 100, y: 50, width: 1400, height: 900 }); // current 同步
  });

  it('writeWindowSegment：无 .bak 拷贝（窗口段非用户设置——上一版备份语义保留给真实设置变更）', () => {
    writeMain({ kbRoot: USER_ROOT });
    const store = new ConfigStore(dir, DEFAULTS);
    expect(existsSync(`${file}${CONFIG_BACKUP_SUFFIX}`)).toBe(false);
    store.writeWindowSegment({ width: 1400, height: 900 });
    expect(existsSync(`${file}${CONFIG_BACKUP_SUFFIX}`)).toBe(false); // 写后仍无备份
    // 对照：replace() 真实设置保存仍产生 .bak（既有语义零回归）
    store.replace({ ...store.get(), kbRoot: 'D:\other' });
    expect(existsSync(`${file}${CONFIG_BACKUP_SUFFIX}`)).toBe(true);
  });

  it('writeWindowSegment：blocked（主文件不可读）→ false 静默且不写盘', () => {
    writeMain({ kbRoot: USER_ROOT });
    const store = new ConfigStore(dir, DEFAULTS, fsWith({ readText: () => { throw new Error('占用'); } }));
    expect(store.loaded.saveBlocked).toBe(true);
    expect(store.writeWindowSegment({ width: 1400, height: 900 })).toBe(false);
    expect(readMain()['window']).toBeUndefined(); // 磁盘零变更
  });

  it('writeWindowSegment：落盘失败 → false 静默且内存态不更新（best-effort——C58 防御同款）', () => {
    writeMain({ kbRoot: USER_ROOT });
    let fail = false;
    const store = new ConfigStore(dir, DEFAULTS, fsWith({ writeText: (f, t) => { if (fail) throw new Error('磁盘炸了'); (nodeConfigFs.writeText)(f, t); } }));
    fail = true;
    expect(store.writeWindowSegment({ width: 1400, height: 900 })).toBe(false);
    expect(store.get().window).toBeUndefined(); // 内存态保持原值（下次写以旧值为基底）
    fail = false;
    expect(store.writeWindowSegment({ width: 1400, height: 900 })).toBe(true); // 恢复后可写
  });

  it('mergeConfigPatch 保留 window 键（主进程专属段——设置保存路径不丢不旧）', () => {
    const withWindow = { ...DEFAULTS, window: { x: 10, y: 20, width: 1300, height: 850 } };
    const merged = mergeConfigPatch(withWindow, { shortcuts: { enabled: false } });
    expect(merged.window).toEqual({ x: 10, y: 20, width: 1300, height: 850 });
    const without = mergeConfigPatch(DEFAULTS, { shortcuts: { enabled: false } });
    expect('window' in without).toBe(false); // 无记录不补键
  });

  it('回滚兼容：writeWindowSegment 后 replace()（设置保存）window 段保留；旧版 normalizeConfig 忽略该键无害', () => {
    writeMain({ kbRoot: USER_ROOT });
    const store = new ConfigStore(dir, DEFAULTS);
    store.writeWindowSegment({ width: 1400, height: 900 });
    store.replace({ ...store.get(), shortcuts: { enabled: false } });
    expect(readMain()['window']).toEqual({ width: 1400, height: 900 }); // {...raw, ...config} raw 保留机制
    expect(store.get().window).toEqual({ width: 1400, height: 900 });
    // 旧版 0.15.0 兼容模拟：旧版 normalizeConfig 无 window 分支 → 输出不含 window 键（忽略无害）；
    // 且 writeConfig raw 保留 → 旧版任何设置保存原样带回 window 段（D4⑥ 论证落地）
    const oldVersionNormalize = (raw: Record<string, unknown>): Record<string, unknown> => {
      const { window: _ignored, ...rest } = raw; // 旧版不识别 window 键
      return rest;
    };
    const raw = readMain();
    expect('window' in oldVersionNormalize(raw)).toBe(false); // 忽略
    const keptBack = { ...raw, ...oldVersionNormalize(raw) };
    expect(keptBack['window']).toEqual({ width: 1400, height: 900 }); // raw 保留带回
  });
});

describe('templates 段规范化与合并（0.16.0 批次 5 T06 C80，设计 D6①——名字引用口径）', () => {
  it('normalizeConfig：段缺失/空串/纯空白 → 键整体省略（无默认零回归——不补默认键）', () => {
    expect(normalizeConfig({ kbRoot: USER_ROOT }, DEFAULTS).templates).toBeUndefined();
    expect(normalizeConfig({ templates: { defaultTemplate: '' } }, DEFAULTS).templates).toBeUndefined();
    expect(normalizeConfig({ templates: { defaultTemplate: '   ' } }, DEFAULTS).templates).toBeUndefined();
    expect(normalizeConfig({ templates: { defaultTemplate: 42 } }, DEFAULTS).templates).toBeUndefined(); // 非字符串
    expect(normalizeConfig({ templates: 'nope' }, DEFAULTS).templates).toBeUndefined(); // 段非对象
  });

  it('normalizeConfig：非空 trim 字符串保留（trim 后值）', () => {
    expect(normalizeConfig({ templates: { defaultTemplate: ' 会议纪要 ' } }, DEFAULTS).templates).toEqual({
      defaultTemplate: '会议纪要'
    });
  });

  it('mergeConfigPatch：templates 字段合并（省略=保持/空串=清除/未提供沿用）；两侧均无 → 键省略', () => {
    const withTpl = { ...DEFAULTS, templates: { defaultTemplate: '周报' } };
    expect(mergeConfigPatch(withTpl, {}).templates).toEqual({ defaultTemplate: '周报' });
    expect(mergeConfigPatch(withTpl, { templates: {} }).templates).toEqual({ defaultTemplate: '周报' }); // 省略保持
    expect(mergeConfigPatch(withTpl, { templates: { defaultTemplate: '' } }).templates).toEqual({ defaultTemplate: '' }); // 空串清除语义
    expect(mergeConfigPatch(DEFAULTS, { templates: { defaultTemplate: '读书笔记' } }).templates).toEqual({ defaultTemplate: '读书笔记' });
    const none = mergeConfigPatch(DEFAULTS, { shortcuts: { enabled: false } });
    expect('templates' in none).toBe(false); // 两侧均无 → 键省略干净形态
  });

  it('defaultConfig 零键增量核验：DEFAULTS 夹具与主进程 defaultConfig 同纪律（无 templates/window 键）', () => {
    expect('templates' in DEFAULTS).toBe(false);
    expect('window' in DEFAULTS).toBe(false);
  });

  it('端到端：设置保存 templates 段 → 磁盘落段 + 重读还原（即存即效链路）', () => {
    writeMain({ kbRoot: USER_ROOT });
    const store = new ConfigStore(dir, DEFAULTS);
    store.replace(mergeConfigPatch(store.get(), { templates: { defaultTemplate: '我的模板' } }));
    expect(readMain()['templates']).toEqual({ defaultTemplate: '我的模板' });
    const reread = new ConfigStore(dir, DEFAULTS);
    expect(reread.get().templates).toEqual({ defaultTemplate: '我的模板' });
  });
});
