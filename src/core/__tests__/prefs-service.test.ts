/**
 * PrefsService 单测（0.8.0 C25 置顶与最近；createTestEnv 临时知识库惯例，测后清理）：
 * 读写往返 / 原子写（无半截文件、tmp 清理）/ MRU 去重前置与容量淘汰 / 剪枝（读写两侧）/
 * 损坏隔离降级 / 版本不符降级 / 缺失空态 / 非法 id ValidationError / pins 不剪枝 /
 * 串行化并发收敛 / 零侵入三断言（notes/*.md 字节 hash、siyuan-sync.json、noteFingerprint 不变）。
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { promises as fsp } from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { PrefsService } from '../prefs-service';
import { ValidationError } from '../safe-fs';
import { noteFingerprint } from '../siyuan/siyuan-sync-planner';
import { PREFS_FILE_NAME, PREFS_VERSION, RECENT_MAX } from '../../shared/constants';
import { createTestEnv, type TestEnv } from './fixtures';
import type { Note } from '../../shared/types';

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

function draftNote(title: string): Note {
  return {
    meta: {
      id: randomUUID(),
      type: 'note',
      title,
      tags: [],
      createdAt: '2025-01-01T00:00:00.000Z',
      updatedAt: '2025-01-01T00:00:00.000Z'
    },
    body: `正文：${title}`,
    relativePath: ''
  };
}

async function sha256File(path: string): Promise<string> {
  return createHash('sha256').update(await fsp.readFile(path)).digest('hex');
}

/** notes/ 目录全部 .md 的字节 hash 串联（零侵入断言基准） */
async function notesDigest(): Promise<string> {
  const files = (await fsp.readdir(join(env.root, 'notes'))).sort();
  const parts: string[] = [];
  for (const f of files) parts.push(await sha256File(join(env.root, 'notes', f)));
  return parts.join('|');
}

describe('PrefsService 加载与空态', () => {
  it('文件缺失 → 空态（version/pins/recent 默认）', async () => {
    const prefs = new PrefsService(env.root);
    await prefs.load();
    expect(prefs.getData()).toEqual({ version: PREFS_VERSION, pins: [], recent: [], tagColors: {}, noteColors: {}, queries: [], lastBackupAt: null, locks: [], mediaPositions: {}, mediaVolume: 1, smartFolders: [], viewState: { viewMode: 'list', dbSubView: 'table' } });
  });

  it('getData 返回副本：调用方改动不影响内部状态', async () => {
    const prefs = new PrefsService(env.root);
    await prefs.load();
    const snapshot = prefs.getData();
    snapshot.pins.push('hack');
    snapshot.recent.push('hack');
    expect(prefs.getData().pins).toEqual([]);
    expect(prefs.getData().recent).toEqual([]);
  });

  it('损坏文件（非法 JSON）→ 隔离 *.corrupt-* + 静默空态', async () => {
    await fsp.mkdir(join(env.root, '.kbmeta'), { recursive: true });
    await fsp.writeFile(prefsPath(), '{ broken json', 'utf8');
    const prefs = new PrefsService(env.root);
    await prefs.load();
    expect(prefs.getData()).toEqual({ version: PREFS_VERSION, pins: [], recent: [], tagColors: {}, noteColors: {}, queries: [], lastBackupAt: null, locks: [], mediaPositions: {}, mediaVolume: 1, smartFolders: [], viewState: { viewMode: 'list', dbSubView: 'table' } });
    const files = await fsp.readdir(join(env.root, '.kbmeta'));
    expect(files.filter((f) => f.startsWith(`${PREFS_FILE_NAME}.corrupt-`))).toHaveLength(1);
    expect(files).not.toContain(PREFS_FILE_NAME); // 现场已隔离，原路径让位
  });

  it('顶层非对象（数组/null）→ 同隔离降级', async () => {
    await fsp.mkdir(join(env.root, '.kbmeta'), { recursive: true });
    await fsp.writeFile(prefsPath(), '[1,2,3]', 'utf8');
    const prefs = new PrefsService(env.root);
    await prefs.load();
    expect(prefs.getData().pins).toEqual([]);
    const files = await fsp.readdir(join(env.root, '.kbmeta'));
    expect(files.filter((f) => f.startsWith(`${PREFS_FILE_NAME}.corrupt-`))).toHaveLength(1);
  });

  it('版本不符 → 隔离 + 空态（不猜测内容）', async () => {
    await fsp.mkdir(join(env.root, '.kbmeta'), { recursive: true });
    await fsp.writeFile(
      prefsPath(),
      JSON.stringify({ version: PREFS_VERSION + 999, pins: [randomUUID()], recent: [] }),
      'utf8'
    );
    const prefs = new PrefsService(env.root);
    await prefs.load();
    expect(prefs.getData()).toEqual({ version: PREFS_VERSION, pins: [], recent: [], tagColors: {}, noteColors: {}, queries: [], lastBackupAt: null, locks: [], mediaPositions: {}, mediaVolume: 1, smartFolders: [], viewState: { viewMode: 'list', dbSubView: 'table' } });
    const files = await fsp.readdir(join(env.root, '.kbmeta'));
    expect(files.filter((f) => f.startsWith(`${PREFS_FILE_NAME}.corrupt-`))).toHaveLength(1);
  });

  it('读写往返：togglePin/recordRecent 落盘后重新 load 一致', async () => {
    const note = await env.notes.create(draftNote('往返'));
    const id = note.meta.id;
    const writer = new PrefsService(env.root);
    await writer.load();
    await writer.togglePin(id);
    await writer.recordRecent(id);

    const reader = new PrefsService(env.root);
    await reader.load();
    expect(reader.getData()).toEqual({ version: PREFS_VERSION, pins: [id], recent: [id], tagColors: {}, noteColors: {}, queries: [], lastBackupAt: null, locks: [], mediaPositions: {}, mediaVolume: 1, smartFolders: [], viewState: { viewMode: 'list', dbSubView: 'table' } });
  });
});

describe('PrefsService 置顶切换', () => {
  it('置顶增删：同一 id 两次 toggle 回到未置顶；不同 id 累积', async () => {
    const a = (await env.notes.create(draftNote('A'))).meta.id;
    const b = (await env.notes.create(draftNote('B'))).meta.id;
    const prefs = new PrefsService(env.root);
    await prefs.load();

    await prefs.togglePin(a);
    expect(prefs.getData().pins).toEqual([a]);
    await prefs.togglePin(b);
    expect(prefs.getData().pins).toEqual([a, b]);
    await prefs.togglePin(a); // 取消置顶
    expect(prefs.getData().pins).toEqual([b]);
  });

  it('非法 id（非 UUID 形态）→ ValidationError（IPC 信封 VALIDATION）', async () => {
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await expect(prefs.togglePin('not-a-uuid')).rejects.toThrow(ValidationError);
    await expect(prefs.recordRecent('')).rejects.toThrow(ValidationError);
    await expect(prefs.togglePin('../../../etc')).rejects.toThrow(ValidationError);
  });

  it('pins 不剪枝：笔记删除后置顶保留（还原可恢复置顶，UNCLEAR-2 裁定）', async () => {
    const note = await env.notes.create(draftNote('待删'));
    const id = note.meta.id;
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await prefs.togglePin(id);
    await env.notes.delete(id); // 软删除进回收站：notes/<id>.md 消失
    const data = await prefs.get();
    expect(data.pins).toContain(id); // pins 不随删除剪枝
  });
});

describe('PrefsService 最近访问', () => {
  it('MRU 去重前置：重复记录移到最前', async () => {
    const a = (await env.notes.create(draftNote('A'))).meta.id;
    const b = (await env.notes.create(draftNote('B'))).meta.id;
    const c = (await env.notes.create(draftNote('C'))).meta.id;
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await prefs.recordRecent(a);
    await prefs.recordRecent(b);
    await prefs.recordRecent(c);
    expect(prefs.getData().recent).toEqual([c, b, a]);
    await prefs.recordRecent(a); // 重新打开 A → 前置
    expect(prefs.getData().recent).toEqual([a, c, b]);
  });

  it(`容量 ${RECENT_MAX}：超限淘汰最旧，最前为最新`, async () => {
    const ids: string[] = [];
    for (let i = 0; i < RECENT_MAX + 3; i++) {
      ids.push((await env.notes.create(draftNote(`N${i}`))).meta.id);
    }
    const prefs = new PrefsService(env.root);
    await prefs.load();
    for (const id of ids) await prefs.recordRecent(id);
    const recent = prefs.getData().recent;
    expect(recent).toHaveLength(RECENT_MAX);
    expect(recent[0]).toBe(ids[ids.length - 1]); // 最新在最前
    expect(recent).not.toContain(ids[0]); // 最早记录被淘汰
    expect(recent).not.toContain(ids[1]);
    expect(recent[recent.length - 1]).toBe(ids[ids.length - RECENT_MAX]);
  });

  it('读侧剪枝：笔记被删除（进回收站）后 get() 即剔除', async () => {
    const a = (await env.notes.create(draftNote('A'))).meta.id;
    const b = (await env.notes.create(draftNote('B'))).meta.id;
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await prefs.recordRecent(a);
    await prefs.recordRecent(b);
    await env.notes.delete(b);
    const data = await prefs.get();
    expect(data.recent).toEqual([a]); // 已删除 id 读出即剔除
  });

  it('写侧剪枝：陈旧 recent 在落盘写操作前被剔除', async () => {
    // 直接构造含陈旧 id 的 prefs.json（模拟外部损坏前的历史数据/手工编辑）
    const staleId = randomUUID();
    const real = (await env.notes.create(draftNote('真实'))).meta.id;
    await fsp.mkdir(join(env.root, '.kbmeta'), { recursive: true });
    await fsp.writeFile(
      prefsPath(),
      JSON.stringify({ version: PREFS_VERSION, pins: [], recent: [staleId, real] }),
      'utf8'
    );
    const prefs = new PrefsService(env.root);
    await prefs.load(); // load 不剪枝（内存原样）
    expect(prefs.getData().recent).toEqual([staleId, real]);
    await prefs.togglePin(real); // 写操作 → 落盘前剪枝
    const onDisk = JSON.parse(await fsp.readFile(prefsPath(), 'utf8')) as { pins: string[]; recent: string[] };
    expect(onDisk.recent).toEqual([real]); // 陈旧 id 已剔除
    expect(onDisk.pins).toEqual([real]);
  });
});

describe('PrefsService 原子写与串行化', () => {
  it('原子写：落盘后无 *.tmp 残留、文件为完整合法 JSON', async () => {
    const note = await env.notes.create(draftNote('原子'));
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await prefs.togglePin(note.meta.id);
    const metaDir = join(env.root, '.kbmeta');
    const files = await fsp.readdir(metaDir);
    expect(files.filter((f) => f.endsWith('.tmp'))).toHaveLength(0);
    const parsed = JSON.parse(await fsp.readFile(prefsPath(), 'utf8')) as { version: number };
    expect(parsed.version).toBe(PREFS_VERSION);
  });

  it('串行化：并发切换同一 id 结果收敛无丢失（偶数次回到未置顶）', async () => {
    const note = await env.notes.create(draftNote('并发'));
    const id = note.meta.id;
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await Promise.all(Array.from({ length: 10 }, () => prefs.togglePin(id)));
    expect(prefs.getData().pins).not.toContain(id); // 10 次 toggle 串行执行 → 抵消
    const onDisk = JSON.parse(await fsp.readFile(prefsPath(), 'utf8')) as { pins: string[] };
    expect(onDisk.pins).not.toContain(id); // 磁盘与内存一致
  });

  it('串行化：并发记录不同 id 全部保留（无互相覆盖）', async () => {
    const ids: string[] = [];
    for (let i = 0; i < 5; i++) ids.push((await env.notes.create(draftNote(`P${i}`))).meta.id);
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await Promise.all(ids.map((id) => prefs.recordRecent(id)));
    expect(prefs.getData().recent).toHaveLength(5);
    expect(new Set(prefs.getData().recent)).toEqual(new Set(ids));
  });
});

describe('PrefsService 零侵入（笔记 .md / 同步记录 / 指纹不变）', () => {
  it('置顶/最近操作前后：notes/*.md 字节 hash、siyuan-sync.json、noteFingerprint 均不变', async () => {
    const noteA = await env.notes.create(draftNote('零侵入A'));
    const noteB = await env.notes.create(draftNote('零侵入B'));

    // 写入一份同步记录（经 fixtures syncStore），作为「不得被触碰」的对照物
    const record = env.syncStore.getRecord();
    record.vaultId = 'zero-touch-vault';
    await env.syncStore.save();
    const syncPath = join(env.root, '.kbmeta', 'siyuan-sync.json');

    const notesBefore = await notesDigest();
    const syncBefore = await sha256File(syncPath);
    const fpBeforeA = noteFingerprint(noteA);
    const fpBeforeB = noteFingerprint(noteB);

    // 各类置顶/最近操作
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await prefs.togglePin(noteA.meta.id);
    await prefs.recordRecent(noteB.meta.id);
    await prefs.recordRecent(noteA.meta.id);
    await prefs.togglePin(noteA.meta.id); // 再切回未置顶
    await prefs.get();

    // 三断言：全部不变
    expect(await notesDigest()).toBe(notesBefore);
    expect(await sha256File(syncPath)).toBe(syncBefore);
    expect(noteFingerprint(noteA)).toBe(fpBeforeA);
    expect(noteFingerprint(noteB)).toBe(fpBeforeB);
    // 落盘物只有 prefs.json 与既有同步记录（无额外文件、无隔离现场）
    const metaFiles = (await fsp.readdir(join(env.root, '.kbmeta'))).sort();
    expect(metaFiles).toEqual([PREFS_FILE_NAME, 'siyuan-sync.json']);
  });
});

describe('Prefs v2 迁移（0.13.0 批次 5-2 C46，D3 红线：v1 读齐零丢失 + quarantine 不误伤）', () => {
  /** 写入指定 JSON 内容的 prefs.json（构造 v1/v2 历史形态样本） */
  async function writePrefsRaw(json: unknown): Promise<void> {
    await fsp.mkdir(join(env.root, '.kbmeta'), { recursive: true });
    await fsp.writeFile(prefsPath(), JSON.stringify(json), 'utf8');
  }

  it('v1 文件读齐零丢失：pins/recent 原样 + tagColors 回落 {} + 立即回写当前版本 + 零 corrupt 产生（红线；0.18.0 批 2 C85 PREFS_VERSION 2→3——v1→v3 直达读齐）', async () => {
    const id = randomUUID();
    // version: 1 为迁移源版本字面量（PREFS_VERSION 现 3——0.18.0 批 2 C85 viewState bump；v1→v3 直达）
    await writePrefsRaw({ version: 1, pins: [id], recent: [id] });
    const prefs = new PrefsService(env.root);
    await prefs.load();
    expect(prefs.getData()).toEqual({ version: PREFS_VERSION, pins: [id], recent: [id], tagColors: {}, noteColors: {}, queries: [], lastBackupAt: null, locks: [], mediaPositions: {}, mediaVolume: 1, smartFolders: [], viewState: { viewMode: 'list', dbSubView: 'table' } });
    // 立即回写当前版本（原地升级——0.18.0 批 2 C85 PREFS_VERSION=3；viewState 零键增量不主动补写，盘上无此键 → getData 读齐回落）
    const onDisk = JSON.parse(await fsp.readFile(prefsPath(), 'utf8')) as Record<string, unknown>;
    expect(onDisk).toEqual({ version: PREFS_VERSION, pins: [id], recent: [id], tagColors: {}, noteColors: {}, queries: [], lastBackupAt: null, locks: [], mediaPositions: {}, mediaVolume: 1, smartFolders: [] });
    // quarantine 红线：v1 读路径零 *.corrupt-* 产生
    const files = await fsp.readdir(join(env.root, '.kbmeta'));
    expect(files.filter((f) => f.startsWith(`${PREFS_FILE_NAME}.corrupt-`))).toHaveLength(0);
    expect(files).toContain(PREFS_FILE_NAME);
  });

  it('v1 迁移后写操作沿用：togglePin 落盘保 tagColors 且置顶语义零改动', async () => {
    await writePrefsRaw({ version: 1, pins: [], recent: [] });
    const note = await env.notes.create(draftNote('迁移后'));
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await prefs.setTagColor('工作', 'red');
    await prefs.togglePin(note.meta.id);
    const onDisk = JSON.parse(await fsp.readFile(prefsPath(), 'utf8')) as { version: number; pins: string[]; tagColors: Record<string, string> };
    expect(onDisk.version).toBe(PREFS_VERSION);
    expect(onDisk.pins).toEqual([note.meta.id]);
    expect(onDisk.tagColors).toEqual({ 工作: 'red' }); // 重建对象保 tagColors（迁移后写路径）
  });

  it('v2 文件缺 tagColors 字段：补默认 {}（字段级 normalize 惯例）', async () => {
    await writePrefsRaw({ version: 2, pins: [], recent: [] });
    const prefs = new PrefsService(env.root);
    await prefs.load();
    expect(prefs.getData().tagColors).toEqual({});
  });

  it('非法色键剔除回落无色；空键剔除；合法键原样（陈旧标签保留——回归即恢复颜色）', async () => {
    await writePrefsRaw({ version: 2, pins: [], recent: [], tagColors: { 工作: 'red', 坏键: 'neon', 数字: 42, 空值键: '' } });
    const prefs = new PrefsService(env.root);
    await prefs.load();
    expect(prefs.getData().tagColors).toEqual({ 工作: 'red' });
  });

  it('未知版本（PREFS_VERSION+999）仍隔离；version 缺失/0/4 同隔离（quarantine 行为不变；0.18.0 批 2 C85 PREFS_VERSION=3——原探针字面量 3 现为合法版本，改探针 4）', async () => {
    for (const version of [PREFS_VERSION + 999, 0, 4, undefined]) {
      await fsp.rm(prefsPath(), { force: true });
      await writePrefsRaw(version === undefined ? { pins: [], recent: [] } : { version, pins: [], recent: [] });
      const prefs = new PrefsService(env.root);
      await prefs.load();
      expect(prefs.getData()).toEqual({ version: PREFS_VERSION, pins: [], recent: [], tagColors: {}, noteColors: {}, queries: [], lastBackupAt: null, locks: [], mediaPositions: {}, mediaVolume: 1, smartFolders: [], viewState: { viewMode: 'list', dbSubView: 'table' } });
      const files = await fsp.readdir(join(env.root, '.kbmeta'));
      expect(files.filter((f) => f.startsWith(`${PREFS_FILE_NAME}.corrupt-`)).length).toBeGreaterThanOrEqual(1);
    }
  });
});

describe('PrefsService.setTagColor（0.13.0 批次 5-2 C46）', () => {
  it('设色/改色/清除（null 与空串两态）：tagColors 增删改与落盘一致', async () => {
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await prefs.setTagColor('工作', 'red');
    expect(prefs.getData().tagColors).toEqual({ 工作: 'red' });
    await prefs.setTagColor('工作', 'sky');
    expect(prefs.getData().tagColors).toEqual({ 工作: 'sky' });
    await prefs.setTagColor('工作', null);
    expect(prefs.getData().tagColors).toEqual({});
    await prefs.setTagColor('工作', 'pink');
    await prefs.setTagColor('工作', ''); // 空串 = 清除（一态同义）
    expect(prefs.getData().tagColors).toEqual({});
    const onDisk = JSON.parse(await fsp.readFile(prefsPath(), 'utf8')) as { tagColors: Record<string, string> };
    expect(onDisk.tagColors).toEqual({});
  });

  it('tag trim 后空 → ValidationError「标签不能为空」；色键 ∉ TAG_COLOR_KEYS → ValidationError「无效的颜色键」', async () => {
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await expect(prefs.setTagColor('', 'red')).rejects.toThrow(ValidationError);
    await expect(prefs.setTagColor('   ', 'red')).rejects.toThrow(ValidationError);
    await expect(prefs.setTagColor('工作', 'neon')).rejects.toThrow(ValidationError);
    await expect(prefs.setTagColor('工作', 'RED')).rejects.toThrow(ValidationError); // 大小写敏感（键为稳定标识）
  });

  it('串行化：并发设色收敛（同 tag 后写覆盖先写，无中间态残留）', async () => {
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await Promise.all([
      prefs.setTagColor('工作', 'red'),
      prefs.setTagColor('工作', 'green'),
      prefs.setTagColor('报销', 'sky')
    ]);
    const data = prefs.getData();
    expect(data.tagColors['工作']).toBe('green'); // 同 tag 最后入队者胜
    expect(data.tagColors['报销']).toBe('sky');
  });

  it('零侵入沿用：setTagColor 前后笔记 .md 字节 hash 不变（颜色仅存本地 prefs）', async () => {
    const note = await env.notes.create(draftNote('色板零侵入'));
    const before = await notesDigest();
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await prefs.setTagColor(note.meta.title, 'violet');
    expect(await notesDigest()).toBe(before);
  });
});


describe('PrefsService queries 搜索历史（0.13.0 批次 5-2 C47，设计 1.8.1）', () => {
  /** 写入指定 JSON 内容的 prefs.json（构造 v2 历史形态样本） */
  async function writePrefsRaw(json: unknown): Promise<void> {
    await fsp.mkdir(join(env.root, '.kbmeta'), { recursive: true });
    await fsp.writeFile(prefsPath(), JSON.stringify(json), 'utf8');
  }

  it('v2 文件缺 queries 字段：补默认 []（字段级 normalize 惯例）', async () => {
    await writePrefsRaw({ version: 2, pins: [], recent: [], tagColors: {} });
    const prefs = new PrefsService(env.root);
    await prefs.load();
    expect(prefs.getData().queries).toEqual([]);
  });

  it('queries 字段级 normalize：trim 空项剔除、大小写敏感去重（首见保留）、上限截断', async () => {
    const many = Array.from({ length: 15 }, (_, i) => `q${i}`);
    await writePrefsRaw({ version: 2, pins: [], recent: [], tagColors: {}, noteColors: {}, queries: [' 报销 ', '', '报销', 'ABC', 'abc', ...many] });
    const prefs = new PrefsService(env.root);
    await prefs.load();
    const queries = prefs.getData().queries;
    expect(queries).toEqual(['报销', 'ABC', 'abc', ...many.slice(0, 7)]); // 上限 10 截断
  });

  it('recordQuery：空串/纯空白不落盘（原样返回）；非空入列置顶去重', async () => {
    const prefs = new PrefsService(env.root);
    await prefs.load();
    const before = await fsp.readFile(prefsPath(), 'utf8').catch(() => null);
    expect(before).toBeNull(); // 空查询路径不创建文件（不写入语义）
    await prefs.recordQuery('');
    await prefs.recordQuery('   ');
    expect(prefs.getData().queries).toEqual([]);
    await prefs.recordQuery(' 报销 ');
    await prefs.recordQuery('季度');
    await prefs.recordQuery('报销'); // 去重置顶（trim 形态）
    expect(prefs.getData().queries).toEqual(['报销', '季度']);
  });

  it('recordQuery 服务端强制上限：超 QUERY_HISTORY_MAX 截断最旧', async () => {
    const prefs = new PrefsService(env.root);
    await prefs.load();
    for (let i = 1; i <= 12; i++) await prefs.recordQuery(`q${i}`);
    const queries = prefs.getData().queries;
    expect(queries).toHaveLength(10);
    expect(queries[0]).toBe('q12');
    expect(queries).not.toContain('q1');
    expect(queries).not.toContain('q2');
  });

  it('clear=true 置空落盘（一频道两态；清除后重新记录正常）', async () => {
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await prefs.recordQuery('报销');
    await prefs.recordQuery('', true); // clear 态：query 忽略
    expect(prefs.getData().queries).toEqual([]);
    const onDisk = JSON.parse(await fsp.readFile(prefsPath(), 'utf8')) as { queries: string[] };
    expect(onDisk.queries).toEqual([]);
    await prefs.recordQuery('季度');
    expect(prefs.getData().queries).toEqual(['季度']);
  });

  it('写路径字段保全：togglePin/recordRecent/setTagColor 均不丢 queries', async () => {
    const note = await env.notes.create(draftNote('保全'));
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await prefs.recordQuery('报销');
    await prefs.setTagColor('工作', 'red');
    await prefs.togglePin(note.meta.id);
    await prefs.recordRecent(note.meta.id);
    expect(prefs.getData().queries).toEqual(['报销']);
  });
});

describe('PrefsService.removeQuery 单项删除（0.14.0 批次 3 C61，设计 1.4.2）', () => {
  /** 写入指定 JSON 内容的 prefs.json（构造 v2 历史形态样本） */
  async function writePrefsRaw(json: unknown): Promise<void> {
    await fsp.mkdir(join(env.root, '.kbmeta'), { recursive: true });
    await fsp.writeFile(prefsPath(), JSON.stringify(json), 'utf8');
  }

  it('存在项删除：内存与落盘一致剔除，其余项相对序保持', async () => {
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await prefs.recordQuery('报销');
    await prefs.recordQuery('季度');
    await prefs.recordQuery('报销流程');
    await prefs.removeQuery('季度');
    expect(prefs.getData().queries).toEqual(['报销流程', '报销']);
    const onDisk = JSON.parse(await fsp.readFile(prefsPath(), 'utf8')) as { queries: string[] };
    expect(onDisk.queries).toEqual(['报销流程', '报销']);
  });

  it('不存在项：原样返回不落盘（零 IO——文件内容不变）', async () => {
    await writePrefsRaw({ version: 2, pins: [], recent: [], tagColors: {}, noteColors: {}, queries: ['报销'] });
    const prefs = new PrefsService(env.root);
    await prefs.load();
    const before = await fsp.readFile(prefsPath(), 'utf8');
    const data = await prefs.removeQuery('不存在');
    expect(data.queries).toEqual(['报销']); // 原样返回
    expect(await fsp.readFile(prefsPath(), 'utf8')).toBe(before); // 零 IO：文件字节不变
  });

  it('trim 口径：前后空白剥离后比对（removeQuery 纯函数同款）', async () => {
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await prefs.recordQuery('报销');
    await prefs.removeQuery(' 报销 ');
    expect(prefs.getData().queries).toEqual([]);
  });

  it('大小写敏感：不同大小写视为不同词（仅剔全等项）', async () => {
    await writePrefsRaw({ version: 2, pins: [], recent: [], tagColors: {}, noteColors: {}, queries: ['ABC', 'abc'] });
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await prefs.removeQuery('abc');
    expect(prefs.getData().queries).toEqual(['ABC']);
  });

  it('trim 空串/纯空白：no-op 原样返回不落盘', async () => {
    await writePrefsRaw({ version: 2, pins: [], recent: [], tagColors: {}, noteColors: {}, queries: ['报销'] });
    const prefs = new PrefsService(env.root);
    await prefs.load();
    const before = await fsp.readFile(prefsPath(), 'utf8');
    expect((await prefs.removeQuery('')).queries).toEqual(['报销']);
    expect((await prefs.removeQuery('   ')).queries).toEqual(['报销']);
    expect(await fsp.readFile(prefsPath(), 'utf8')).toBe(before); // 零 IO
  });

  it('串行化：并发删除与记录收敛（同词后写覆盖先删语义一致，无中间态残留）', async () => {
    await writePrefsRaw({ version: 2, pins: [], recent: [], tagColors: {}, noteColors: {}, queries: ['报销'] });
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await Promise.all([prefs.removeQuery('报销'), prefs.recordQuery('季度'), prefs.removeQuery('报销')]);
    // 串行执行：删报销 → 记季度 → 删报销（no-op 不存在）→ 最终 ['季度']
    expect(prefs.getData().queries).toEqual(['季度']);
    const onDisk = JSON.parse(await fsp.readFile(prefsPath(), 'utf8')) as { queries: string[] };
    expect(onDisk.queries).toEqual(['季度']);
  });

  it('写路径字段保全：removeQuery 不丢 pins/recent/tagColors', async () => {
    const note = await env.notes.create(draftNote('保全删'));
    await writePrefsRaw({ version: 2, pins: [], recent: [], tagColors: {}, noteColors: {}, queries: ['报销', '季度'] });
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await prefs.togglePin(note.meta.id);
    await prefs.removeQuery('报销');
    expect(prefs.getData().queries).toEqual(['季度']);
    expect(prefs.getData().pins).toEqual([note.meta.id]); // 字段保全
  });
});

describe('PrefsService lastBackupAt 备份状态字段（0.14.0 批次 3 C58，D3）', () => {
  /** 写入指定 JSON 内容的 prefs.json（构造 v2 历史形态样本） */
  async function writePrefsRaw(json: unknown): Promise<void> {
    await fsp.mkdir(join(env.root, '.kbmeta'), { recursive: true });
    await fsp.writeFile(prefsPath(), JSON.stringify(json), 'utf8');
  }

  it('v2 文件缺 lastBackupAt 字段：补默认 null（字段级 normalize 惯例——C46/C47 模式复用）', async () => {
    await writePrefsRaw({ version: 2, pins: [], recent: [], tagColors: {}, noteColors: {}, queries: [] });
    const prefs = new PrefsService(env.root);
    await prefs.load();
    expect(prefs.getData().lastBackupAt).toBeNull();
  });

  it('非法 lastBackupAt（非字符串：数字/对象/数组）回落 null（宽松口径——时间串格式不校验）', async () => {
    await writePrefsRaw({ version: 2, pins: [], recent: [], tagColors: {}, noteColors: {}, queries: [], lastBackupAt: 12345 });
    const prefs = new PrefsService(env.root);
    await prefs.load();
    expect(prefs.getData().lastBackupAt).toBeNull();
    await writePrefsRaw({ version: 2, pins: [], recent: [], tagColors: {}, noteColors: {}, queries: [], lastBackupAt: { iso: 'x' } });
    const prefs2 = new PrefsService(env.root);
    await prefs2.load();
    expect(prefs2.getData().lastBackupAt).toBeNull();
  });

  it('合法时间串原样保留（ISO 8601 UTC 读回往返一致）', async () => {
    const iso = '2026-12-18T01:30:00.000Z';
    await writePrefsRaw({ version: 2, pins: [], recent: [], tagColors: {}, noteColors: {}, queries: [], lastBackupAt: iso });
    const prefs = new PrefsService(env.root);
    await prefs.load();
    expect(prefs.getData().lastBackupAt).toBe(iso);
  });

  it('setLastBackupAt 落盘 + 重新 load 一致 + 覆盖写（后写胜出——enqueue 串行）', async () => {
    const prefs = new PrefsService(env.root);
    await prefs.load();
    const first = '2026-12-18T01:30:00.000Z';
    await prefs.setLastBackupAt(first);
    expect(prefs.getData().lastBackupAt).toBe(first);
    const onDisk = JSON.parse(await fsp.readFile(prefsPath(), 'utf8')) as { lastBackupAt: string | null };
    expect(onDisk.lastBackupAt).toBe(first);
    // 覆盖写（再次备份成功终态）
    const second = '2026-12-20T05:00:00.000Z';
    await prefs.setLastBackupAt(second);
    const reloaded = new PrefsService(env.root);
    await reloaded.load();
    expect(reloaded.getData().lastBackupAt).toBe(second); // 后写胜出
  });

  it('null 写入允许（语义保留位——宽松写入无校验）', async () => {
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await prefs.setLastBackupAt('2026-12-18T01:30:00.000Z');
    await prefs.setLastBackupAt(null);
    expect(prefs.getData().lastBackupAt).toBeNull();
  });

  it('写路径字段保全：togglePin/recordRecent/setTagColor/recordQuery 均不丢 lastBackupAt', async () => {
    const note = await env.notes.create(draftNote('保全'));
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await prefs.setLastBackupAt('2026-12-18T01:30:00.000Z');
    await prefs.togglePin(note.meta.id);
    await prefs.recordRecent(note.meta.id);
    await prefs.setTagColor('工作', 'red');
    await prefs.recordQuery('报销');
    expect(prefs.getData().lastBackupAt).toBe('2026-12-18T01:30:00.000Z'); // 字段保全
  });

  it('v1 迁移回落后 setLastBackupAt 正常（迁移分支字段补齐——lastBackupAt null 起点）', async () => {
    await writePrefsRaw({ version: 1, pins: [], recent: [] });
    const prefs = new PrefsService(env.root);
    await prefs.load();
    expect(prefs.getData().lastBackupAt).toBeNull();
    await prefs.setLastBackupAt('2026-12-20T05:00:00.000Z');
    expect(prefs.getData().lastBackupAt).toBe('2026-12-20T05:00:00.000Z');
  });
});

describe('PrefsService locks 笔记锁定字段（0.14.0 批次 3 C55，设计 1.7.1）', () => {
  /** 写入指定 JSON 内容的 prefs.json（构造 v2 历史形态样本） */
  async function writePrefsRaw(json: unknown): Promise<void> {
    await fsp.mkdir(join(env.root, '.kbmeta'), { recursive: true });
    await fsp.writeFile(prefsPath(), JSON.stringify(json), 'utf8');
  }

  it('v2 文件缺 locks 字段：补默认 []（字段级 normalize 惯例——默认未锁定零回归）', async () => {
    await writePrefsRaw({ version: 2, pins: [], recent: [], tagColors: {}, noteColors: {}, queries: [] });
    const prefs = new PrefsService(env.root);
    await prefs.load();
    expect(prefs.getData().locks).toEqual([]);
  });

  it('locks 字段级 normalize：非字符串项剔除；陈旧 id 无害保留不剪枝（口径单测钉死）', async () => {
    const staleId = randomUUID(); // 模拟已删笔记的陈旧锁定 id（不剪枝——剪枝需删除路径挂钩收益低）
    await writePrefsRaw({ version: 2, pins: [], recent: [], tagColors: {}, noteColors: {}, queries: [], locks: [staleId, '合法id', 42, null, ''] });
    const prefs = new PrefsService(env.root);
    await prefs.load();
    // toStringArray 同款：非字符串与空串剔除；陈旧 id 原样保留
    expect(prefs.getData().locks).toEqual([staleId, '合法id']);
  });

  it('setLock 两态：锁定 push / 解锁剔除；幂等（重复锁定/解锁 no-op 仍落盘一致）', async () => {
    const id = randomUUID();
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await prefs.setLock(id, true);
    expect(prefs.getData().locks).toEqual([id]);
    await prefs.setLock(id, true); // 幂等：重复锁定 no-op（仍落盘一致）
    expect(prefs.getData().locks).toEqual([id]);
    await prefs.setLock(id, false);
    expect(prefs.getData().locks).toEqual([]);
    await prefs.setLock(id, false); // 幂等：重复解锁 no-op
    expect(prefs.getData().locks).toEqual([]);
    const onDisk = JSON.parse(await fsp.readFile(prefsPath(), 'utf8')) as { locks: string[] };
    expect(onDisk.locks).toEqual([]); // 落盘与内存一致
  });

  it('多 id 锁定独立：A 锁定不影响 B（清单语义——守卫按 id 精确判定）', async () => {
    const a = randomUUID();
    const b = randomUUID();
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await prefs.setLock(a, true);
    await prefs.setLock(b, true);
    expect(prefs.getData().locks).toEqual([a, b]);
    await prefs.setLock(a, false);
    expect(prefs.getData().locks).toEqual([b]); // 仅剔 A
  });

  it('非法 id（非 UUID 形态）→ ValidationError（IPC 信封 VALIDATION——togglePin 先例同款）', async () => {
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await expect(prefs.setLock('not-a-uuid', true)).rejects.toThrow(ValidationError);
    await expect(prefs.setLock('', false)).rejects.toThrow(ValidationError);
  });

  it('串行化：并发 setLock 收敛（enqueue 串行——无中间态残留，磁盘与内存一致）', async () => {
    const id = randomUUID();
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await Promise.all(Array.from({ length: 6 }, () => prefs.setLock(id, true)));
    expect(prefs.getData().locks).toEqual([id]); // 6 次锁定串行 → 单元素幂等
    const onDisk = JSON.parse(await fsp.readFile(prefsPath(), 'utf8')) as { locks: string[] };
    expect(onDisk.locks).toEqual([id]);
  });

  it('写路径字段保全：togglePin/recordRecent/setTagColor/recordQuery/setLastBackupAt 均不丢 locks', async () => {
    const note = await env.notes.create(draftNote('锁定保全'));
    const id = note.meta.id;
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await prefs.setLock(id, true);
    await prefs.togglePin(randomUUID());
    await prefs.recordRecent(randomUUID());
    await prefs.setTagColor('工作', 'red');
    await prefs.recordQuery('报销');
    await prefs.setLastBackupAt('2026-12-20T05:00:00.000Z');
    expect(prefs.getData().locks).toEqual([id]); // 字段保全
  });

  it('零侵入沿用：setLock 前后笔记 .md 字节 hash 不变（锁定态仅存本地 prefs——思源零破坏红线）', async () => {
    const note = await env.notes.create(draftNote('锁定零侵入'));
    const before = await notesDigest();
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await prefs.setLock(note.meta.id, true);
    await prefs.setLock(note.meta.id, false);
    expect(await notesDigest()).toBe(before);
  });
});

describe('PrefsService 媒体播放状态（iter50-post5：setMediaState + 字段级 normalize）', () => {
  it('setMediaState positions：整体替换 mediaPositions 且落盘一致（重新 load 读出）', async () => {
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await prefs.setMediaState({ positions: { 'media/videos/a.mp4': 42.5, 'media/music/b.mp3': 7 } });
    expect(prefs.getData().mediaPositions).toEqual({ 'media/videos/a.mp4': 42.5, 'media/music/b.mp3': 7 });
    const reader = new PrefsService(env.root);
    await reader.load();
    expect(reader.getData().mediaPositions).toEqual({ 'media/videos/a.mp4': 42.5, 'media/music/b.mp3': 7 });
    expect(reader.getData().mediaVolume).toBe(1); // volume 未提供 → 默认保持
  });

  it('setMediaState volume：置 mediaVolume 且 positions 不受扰（部分合并语义）', async () => {
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await prefs.setMediaState({ positions: { 'media/x.mp4': 30 } });
    await prefs.setMediaState({ volume: 0.35 });
    expect(prefs.getData().mediaVolume).toBe(0.35);
    expect(prefs.getData().mediaPositions).toEqual({ 'media/x.mp4': 30 }); // 字段保全
    expect(prefs.getData().pins).toEqual([]); // 其余字段保全（...this.data 展开纪律）
  });

  it('setMediaState volume=0 合法（静音是有效音量——[0,1] 闭区间）', async () => {
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await prefs.setMediaState({ volume: 0 });
    expect(prefs.getData().mediaVolume).toBe(0);
  });

  it('setMediaState 空写入零 IO：两字段皆缺 → 原样返回不落盘（removeQuery trim 空同款防御）', async () => {
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await fsp.mkdir(join(env.root, '.kbmeta'), { recursive: true });
    await fsp.writeFile(prefsPath(), JSON.stringify({ version: PREFS_VERSION, pins: [], recent: [] }), 'utf8');
    const before = await fsp.readFile(prefsPath(), 'utf8');
    const data = await prefs.setMediaState({});
    expect(data.mediaPositions).toEqual({});
    expect(data.mediaVolume).toBe(1);
    expect(await fsp.readFile(prefsPath(), 'utf8')).toBe(before); // 文件字节不变 = 未落盘
  });

  it('setMediaState 非法 volume 静默忽略该字段（宽松写入——setLastBackupAt 同口径）', async () => {
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await prefs.setMediaState({ volume: 1.5 }); // 越界
    expect(prefs.getData().mediaVolume).toBe(1); // 回落默认不落盘非法值
    await prefs.setMediaState({ volume: -0.2 });
    expect(prefs.getData().mediaVolume).toBe(1);
    await prefs.setMediaState({ volume: Number.NaN });
    expect(prefs.getData().mediaVolume).toBe(1);
  });

  it('setMediaState positions 脏数据剔除：非有限/负值/空键不收（normalize 同 load 口径）', async () => {
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await prefs.setMediaState({
      positions: {
        'media/ok.mp4': 12,
        'media/neg.mp4': -3,
        'media/nan.mp4': Number.NaN,
        '': 99,
        'media/str.mp4': '12' as unknown as number
      }
    });
    expect(prefs.getData().mediaPositions).toEqual({ 'media/ok.mp4': 12 });
  });

  it('老 v2 文件缺新键 → 回落默认（{} / 1——回落现状零回归，用户裁定口径）', async () => {
    await fsp.mkdir(join(env.root, '.kbmeta'), { recursive: true });
    await fsp.writeFile(
      prefsPath(),
      JSON.stringify({ version: 2, pins: [], recent: [], tagColors: {}, noteColors: {}, queries: [], lastBackupAt: null, locks: [] }),
      'utf8'
    );
    const prefs = new PrefsService(env.root);
    await prefs.load();
    expect(prefs.getData().mediaPositions).toEqual({});
    expect(prefs.getData().mediaVolume).toBe(1);
  });

  it('v2 文件脏 mediaPositions/mediaVolume → 字段级回落（非法键值剔除/越界回落 1）', async () => {
    await fsp.mkdir(join(env.root, '.kbmeta'), { recursive: true });
    await fsp.writeFile(
      prefsPath(),
      JSON.stringify({
        version: 2,
        pins: [],
        recent: [],
        mediaPositions: { 'media/ok.mp4': 8, 'media/neg.mp4': -1, '': 5, 'media/inf.mp4': null },
        mediaVolume: 3.7
      }),
      'utf8'
    );
    const prefs = new PrefsService(env.root);
    await prefs.load();
    expect(prefs.getData().mediaPositions).toEqual({ 'media/ok.mp4': 8 });
    expect(prefs.getData().mediaVolume).toBe(1); // 越界回落默认
  });

  it('v1 迁移补齐新字段默认（{} / 1——迁移语义字段补齐，C55/C58 同款）', async () => {
    await fsp.mkdir(join(env.root, '.kbmeta'), { recursive: true });
    await fsp.writeFile(prefsPath(), JSON.stringify({ version: 1, pins: [], recent: [] }), 'utf8');
    const prefs = new PrefsService(env.root);
    await prefs.load();
    expect(prefs.getData().mediaPositions).toEqual({});
    expect(prefs.getData().mediaVolume).toBe(1);
  });

  it('写路径字段保全：既有写方法（togglePin/recordRecent/setTagColor/setLock）均不丢媒体状态两字段', async () => {
    const note = await env.notes.create(draftNote('媒体保全'));
    const id = note.meta.id;
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await prefs.setMediaState({ positions: { 'media/x.mp4': 20 }, volume: 0.6 });
    await prefs.togglePin(randomUUID());
    await prefs.recordRecent(randomUUID());
    await prefs.setTagColor('工作', 'red');
    await prefs.setLock(id, true);
    expect(prefs.getData().mediaPositions).toEqual({ 'media/x.mp4': 20 }); // ...this.data 展开保全
    expect(prefs.getData().mediaVolume).toBe(0.6);
  });

  it('零侵入沿用：setMediaState 前后笔记 .md 字节 hash 不变（媒体状态仅存本地 prefs）', async () => {
    await env.notes.create(draftNote('媒体零侵入'));
    const before = await notesDigest();
    expect(before.length).toBeGreaterThan(0); // 摘要非空集（防恒等空转）
    const prefs = new PrefsService(env.root);
    await prefs.load();
    await prefs.setMediaState({ positions: { 'media/x.mp4': 20 }, volume: 0.6 });
    expect(await notesDigest()).toBe(before);
  });
});
