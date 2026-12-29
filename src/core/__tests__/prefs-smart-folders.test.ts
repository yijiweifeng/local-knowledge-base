/**
 * 智能文件夹 prefs 持久化面单测（expert-team-25 it3 v0.33.0——design §5；夹具 =
 * prefs-service.test.ts createTestEnv 临时知识库惯例同族，测后清理）。
 * 字段只增不 bump 口径（C46/C47/C55/iter50-post5 先例族）：老 v4 文件缺键 → normalize
 * 回落 [] 现状零回归；setSmartFolders 全量替换写 + 磁盘往返一致。
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { promises as fsp } from 'node:fs';
import { join } from 'node:path';
import { PrefsService } from '../prefs-service';
import { PREFS_FILE_NAME } from '../../shared/constants';
import { createTestEnv, type TestEnv } from './fixtures';
import type { SmartFolder } from '../../shared/types';

let env: TestEnv;

beforeEach(async () => {
  env = await createTestEnv();
});

afterEach(async () => {
  await env.cleanup();
});

function prefsPath(): string {
  return join(env.root, '.kbmeta', PREFS_FILE_NAME);
}

/** 老 v4 形状文件底座（smartFolders 键可覆写——缺键夹具与宽容夹具共用） */
function v4Base(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    version: 4,
    pins: [],
    recent: [],
    tagColors: {},
    queries: [],
    lastBackupAt: null,
    locks: [],
    mediaPositions: {},
    mediaVolume: 1,
    ...overrides
  };
}

async function writeRawPrefs(obj: unknown): Promise<void> {
  await fsp.mkdir(join(env.root, '.kbmeta'), { recursive: true });
  await fsp.writeFile(prefsPath(), JSON.stringify(obj), 'utf8');
}

const FOLDER: SmartFolder = { id: 'sf-1', name: '工作笔记', type: 'note', tag: '工作', query: '周报' };

describe('智能文件夹 prefs 持久化（it3——字段只增不 bump）', () => {
  it('缺键空态：新库 load → getData().smartFolders = []（emptyPrefs 字段补齐）', async () => {
    const svc = new PrefsService(env.root);
    await svc.load();
    expect(svc.getData().smartFolders).toEqual([]);
  });

  it('老 v4 文件缺新键：normalize 回落 [] + 既有字段零损（mediaPositions 同口径零回归）', async () => {
    await writeRawPrefs(v4Base({ pins: ['a'] }));
    const svc = new PrefsService(env.root);
    await svc.load();
    expect(svc.getData().smartFolders).toEqual([]);
    expect(svc.getData().pins).toEqual(['a']); // 既有字段读齐零损
  });

  it('setSmartFolders 全量替换 + 磁盘往返（重载一致 + 原始文件落盘）', async () => {
    const svc = new PrefsService(env.root);
    await svc.load();
    await svc.setSmartFolders([FOLDER]);
    expect(svc.getData().smartFolders).toEqual([FOLDER]);
    const reloaded = new PrefsService(env.root);
    await reloaded.load();
    expect(reloaded.getData().smartFolders).toEqual([FOLDER]);
    const raw = JSON.parse(await fsp.readFile(prefsPath(), 'utf8')) as { smartFolders: SmartFolder[] };
    expect(raw.smartFolders).toHaveLength(1);
    expect(raw.smartFolders[0].name).toBe('工作笔记');
  });

  it('空数组合法终态（清空语义——全量替换空数组照常落盘）', async () => {
    const svc = new PrefsService(env.root);
    await svc.load();
    await svc.setSmartFolders([FOLDER]);
    await svc.setSmartFolders([]);
    expect(svc.getData().smartFolders).toEqual([]);
    const raw = JSON.parse(await fsp.readFile(prefsPath(), 'utf8')) as { smartFolders: SmartFolder[] };
    expect(raw.smartFolders).toEqual([]);
  });

  it('宽松 normalize：非数组回落 []', async () => {
    await writeRawPrefs(v4Base({ smartFolders: 'bogus' }));
    const svc = new PrefsService(env.root);
    await svc.load();
    expect(svc.getData().smartFolders).toEqual([]);
  });

  it('宽松 normalize：非法项剔除 + name trim + type 域外→null + tag/query 形态回落', async () => {
    await writeRawPrefs(
      v4Base({
        smartFolders: [
          { id: '', name: 'x', type: 'note', tag: null, query: '' }, // id 非法 → 剔除
          { id: 's2', name: '   ', type: 'note', tag: null, query: '' }, // name trim 空 → 剔除
          { id: 's3', name: '  正常  ', type: 'bogus', tag: 5, query: null } // 收：trim/type→null/tag→null/query→''
        ]
      })
    );
    const svc = new PrefsService(env.root);
    await svc.load();
    expect(svc.getData().smartFolders).toEqual([{ id: 's3', name: '正常', type: null, tag: null, query: '' }]);
  });

  it('宽松 normalize：合法多项保序全收（MRU 序读取侧零重排）', async () => {
    await writeRawPrefs(
      v4Base({
        smartFolders: [
          { id: 'a', name: 'A', type: 'link', tag: null, query: 'q1' },
          { id: 'b', name: 'B', type: null, tag: 't', query: '' }
        ]
      })
    );
    const svc = new PrefsService(env.root);
    await svc.load();
    expect(svc.getData().smartFolders.map((f) => f.id)).toEqual(['a', 'b']);
  });
});