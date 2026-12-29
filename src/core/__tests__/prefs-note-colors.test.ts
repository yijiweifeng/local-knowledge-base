/**
 * 笔记颜色 prefs 持久化面单测（0.35.0 expert-team-25 it5——design §5；夹具 =
 * prefs-service.test.ts createTestEnv 临时知识库惯例，smart-folders 同族，测后清理）。
 * 字段只增不 bump 口径（C46/C47 先例族）：老 v4 文件缺键 → normalize 回落 {} 现状零回归；
 * setNoteColor 写面往返一致 + 域 VALIDATION + 清除语义（null/'' 双态）。
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { promises as fsp } from 'node:fs';
import { join } from 'node:path';
import { PrefsService } from '../prefs-service';
import { PREFS_FILE_NAME } from '../../shared/constants';
import { createTestEnv, type TestEnv } from './fixtures';
import { ValidationError } from '../safe-fs';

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

/** 老 v4 形状文件底座（noteColors 键可覆写——缺键夹具与宽容夹具共用） */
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

describe('笔记颜色 prefs 持久化（it5——字段只增不 bump）', () => {
  it('缺键空态：新库 load → getData().noteColors = {}（emptyPrefs 字段补齐）', async () => {
    const svc = new PrefsService(env.root);
    await svc.load();
    expect(svc.getData().noteColors).toEqual({});
  });

  it('老 v4 文件缺新键：normalize 回落 {} + 既有字段零损（pins 读齐）', async () => {
    await writeRawPrefs(v4Base({ pins: ['a'] }));
    const svc = new PrefsService(env.root);
    await svc.load();
    expect(svc.getData().noteColors).toEqual({});
    expect(svc.getData().pins).toEqual(['a']); // 既有字段读齐零损
  });

  it('setNoteColor 写入 + 磁盘往返（重载一致 + 原始文件落盘）', async () => {
    const svc = new PrefsService(env.root);
    await svc.load();
    await svc.setNoteColor('n-1', 'red');
    expect(svc.getData().noteColors).toEqual({ 'n-1': 'red' });
    const reloaded = new PrefsService(env.root);
    await reloaded.load();
    expect(reloaded.getData().noteColors).toEqual({ 'n-1': 'red' });
    const raw = JSON.parse(await fsp.readFile(prefsPath(), 'utf8')) as { noteColors: Record<string, string> };
    expect(raw.noteColors['n-1']).toBe('red');
  });

  it('域 VALIDATION：空 id / 域外色键 → ValidationError；读取域外键剔除（回落无色）', async () => {
    const svc = new PrefsService(env.root);
    await svc.load();
    await expect(svc.setNoteColor('  ', 'red')).rejects.toThrow(ValidationError);
    await expect(svc.setNoteColor('n-1', 'neon')).rejects.toThrow(ValidationError);
    await writeRawPrefs(v4Base({ noteColors: { 'n-1': 'red', bad: 'neon', num: 42 } }));
    const svc2 = new PrefsService(env.root);
    await svc2.load();
    expect(svc2.getData().noteColors).toEqual({ 'n-1': 'red' }); // 域外/非字符串剔除
  });

  it('清除语义：null 与空串双态均删除该键（清除无色）', async () => {
    const svc = new PrefsService(env.root);
    await svc.load();
    await svc.setNoteColor('n-1', 'sky');
    await svc.setNoteColor('n-1', null);
    expect(svc.getData().noteColors).toEqual({});
    await svc.setNoteColor('n-1', 'pink');
    await svc.setNoteColor('n-1', '');
    expect(svc.getData().noteColors).toEqual({});
  });
});