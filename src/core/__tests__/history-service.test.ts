/**
 * HistoryService 集成测试（批次 3 T02，设计 1.11 表 T02 行；createTestEnv 临时知识库惯例）：
 * 快照落盘路径与内容完整性 / 文件名 ts 排序与 source 解析 / cap 20 淘汰最旧 /
 * 自动快照去重两规则 / skip 旁路 / 损坏降级 / 手动·批量·安全恒写 /
 * 还原语义（内容一致 + 不可变字段 + updatedAt 更新 + safety 快照 + mtime 冲突 + 路径穿越拒绝）/
 * 钩子异常不断写路径 / 零侵入断言（notes/+.trash/ hash、索引与 noteFingerprint、MCP listAll 不可见）/
 * 串行化并发收敛 / stats 孤儿清单（只列不删）。
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Note } from '../../shared/types';
import { createTestEnv, type TestEnv } from './fixtures';
import { HistoryService } from '../history-service';
import { NoteService, type WriteOptions } from '../note-service';
import { ConflictError, NotFoundError, ValidationError } from '../safe-fs';
import { noteFingerprint } from '../siyuan/siyuan-sync-planner';

let env: TestEnv;

beforeEach(async () => {
  env = await createTestEnv();
});

afterEach(async () => {
  await env.cleanup();
});

/** 建笔记（create 自动补 id 与时间戳） */
async function createNote(title: string, body: string): Promise<Note> {
  return env.notes.create({
    meta: { id: '', type: 'note', title, tags: [], createdAt: '', updatedAt: '' },
    body,
    relativePath: '',
    absolutePath: undefined
  });
}

/** 更新正文（readWithMtime 乐观锁基准；options 透传） */
async function updateBody(id: string, body: string, options?: { history?: 'skip' }): Promise<Note> {
  const { note, mtimeMs } = await env.notes.readWithMtime(id);
  return env.notes.update(id, { ...note, body }, mtimeMs, options);
}

/** 更新标题（纯元数据变更：body 不变） */
async function updateTitle(id: string, title: string): Promise<Note> {
  const { note, mtimeMs } = await env.notes.readWithMtime(id);
  return env.notes.update(id, { ...note, meta: { ...note.meta, title } }, mtimeMs);
}

/** 笔记快照目录绝对路径 */
function historyDirOf(id: string): string {
  return join(env.root, '.kbmeta', 'history', id);
}

/** 目录内快照文件名清单（升序） */
async function snapshotFiles(id: string): Promise<string[]> {
  try {
    const files = await readdir(historyDirOf(id));
    return files.sort();
  } catch {
    return [];
  }
}

/** 毫秒级等待（快照 ts 排序断言的确定性间隔） */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** notes/ 与 .trash/ 全量字节 hash（零侵入断言基准；跳过目录项——.trash/media/ 为结构目录） */
async function vaultHash(): Promise<string> {
  const hash = createHash('sha256');
  for (const rel of ['notes', '.trash']) {
    const dir = join(env.root, rel);
    try {
      const dirents = (await readdir(dir, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name));
      for (const dirent of dirents) {
        if (!dirent.isFile()) continue; // 目录项跳过（.trash/media/ 结构目录）
        hash.update(`${rel}/${dirent.name}`);
        hash.update(await readFile(join(dir, dirent.name)));
      }
    } catch {
      continue;
    }
  }
  return hash.digest('hex');
}

describe('快照落盘与内容完整性', () => {
  it('正文更新触发自动快照：路径 .kbmeta/history/<id>/、内容为前态完整序列化副本', async () => {
    const note = await createNote('标题A', '第一版正文');
    await updateBody(note.meta.id, '第二版正文');
    const entries = await env.history.list(note.meta.id);
    expect(entries).toHaveLength(1);
    expect(entries[0].source).toBe('auto');
    // 内容恒为完整序列化副本（front-matter + 前态 body）
    const raw = await readFile(join(historyDirOf(note.meta.id), entries[0].file), 'utf8');
    expect(raw).toContain('---');
    expect(raw).toContain(`id: "${note.meta.id}"`);
    expect(raw).toContain('第一版正文');
    expect(raw).not.toContain('第二版正文');
  });

  it('create 无快照（新建无前态可快照——钩子只挂 update）', async () => {
    const note = await createNote('标题A', '正文');
    expect(await env.history.list(note.meta.id)).toHaveLength(0);
  });

  it('手动快照恒写不去重：同内容连续两次 manual 产生两条', async () => {
    const note = await createNote('标题A', '正文');
    const e1 = await env.history.create(note.meta.id, 'manual');
    const e2 = await env.history.create(note.meta.id, 'manual');
    expect(e1.source).toBe('manual');
    expect(e2.source).toBe('manual');
    expect(await snapshotFiles(note.meta.id)).toHaveLength(2);
  });

  it('文件名 ts 排序（字典序即时间序）与 source 解析；list 倒序新→旧', async () => {
    const note = await createNote('标题A', '正文');
    await env.history.create(note.meta.id, 'manual');
    await sleep(5); // 毫秒间隔：保证三份快照 ts 确定不同（排序断言确定性）
    await updateBody(note.meta.id, '改一版'); // auto 快照（ts 更晚）
    await sleep(5);
    await env.history.create(note.meta.id, 'bulk');
    const entries = await env.history.list(note.meta.id);
    expect(entries.map((e) => e.source)).toEqual(['bulk', 'auto', 'manual']);
    // 文件名形态钉死：<yyyyMMdd-HHmmss-SSS>__<source>.md
    for (const e of entries) {
      expect(e.file).toMatch(/^\d{8}-\d{6}-\d{3}__(auto|manual|bulk|safety)\.md$/);
    }
    // ts 为 ISO 8601 且倒序递减
    for (let i = 1; i < entries.length; i++) {
      expect(Date.parse(entries[i - 1].ts)).toBeGreaterThanOrEqual(Date.parse(entries[i].ts));
      expect(Number.isNaN(Date.parse(entries[i].ts))).toBe(false);
    }
  });

  it('read 返回快照 body（codec 解析）；缺失抛 NotFoundError', async () => {
    const note = await createNote('标题A', '快照正文');
    const entry = await env.history.create(note.meta.id, 'manual');
    expect(await env.history.read(note.meta.id, entry.file)).toBe('快照正文');
    // 文件名合法但快照不存在 → NotFoundError 中文
    await expect(env.history.read(note.meta.id, '20260101-000000-000__manual.md')).rejects.toThrow(NotFoundError);
  });

  it('bytes 为快照字节数', async () => {
    const note = await createNote('标题A', '正文');
    const entry = await env.history.create(note.meta.id, 'manual');
    const raw = await readFile(join(historyDirOf(note.meta.id), entry.file));
    expect(entry.bytes).toBe(raw.byteLength);
  });
});

describe('cap 淘汰（HISTORY_KEEP_MAX=20）', () => {
  it('连续 21 次手动快照：保留最新 20 份、最旧被淘汰', async () => {
    const note = await createNote('标题A', '正文');
    for (let i = 0; i < 21; i++) {
      await env.history.create(note.meta.id, 'manual');
    }
    const files = await snapshotFiles(note.meta.id);
    expect(files).toHaveLength(20);
    const entries = await env.history.list(note.meta.id);
    expect(entries).toHaveLength(20);
    // 全部为 manual（无其他来源干扰）
    expect(entries.every((e) => e.source === 'manual')).toBe(true);
  });
});

describe('自动快照去重两规则与 skip 旁路', () => {
  it('纯打标/元数据变更（body 未变）不产生快照', async () => {
    const note = await createNote('标题A', '正文');
    await updateTitle(note.meta.id, '标题B');
    expect(await env.history.list(note.meta.id)).toHaveLength(0);
  });

  it('与最新快照 body 相同（重复内容）跳过', async () => {
    const note = await createNote('标题A', 'v1');
    await updateBody(note.meta.id, 'v2'); // 快照 v1
    expect(await env.history.list(note.meta.id)).toHaveLength(1);
    await updateBody(note.meta.id, 'v1'); // nextBody === 最新快照 body（v1）→ 跳过
    expect(await env.history.list(note.meta.id)).toHaveLength(1);
  });

  it('skip 标志（还原/拉取旁路）：body 变化也不产生快照', async () => {
    const note = await createNote('标题A', 'v1');
    await updateBody(note.meta.id, 'v2', { history: 'skip' });
    expect(await env.history.list(note.meta.id)).toHaveLength(0);
    // 去掉 skip 后正常快照
    await updateBody(note.meta.id, 'v3');
    expect(await env.history.list(note.meta.id)).toHaveLength(1);
  });

  it('钩子异常不断主写路径（NoteService 侧 try/catch 仅日志）', async () => {
    const note = await createNote('标题A', 'v1');
    env.notes.setHistoryHook({
      onBeforeOverwrite: async (): Promise<void> => {
        throw new Error('快照钩子炸了');
      }
    });
    const updated = await updateBody(note.meta.id, 'v2'); // 不抛错
    expect(updated.body).toBe('v2');
    const readBack = await env.notes.read(note.meta.id);
    expect(readBack.body).toBe('v2'); // 写路径完好
  });
});

describe('损坏降级容错', () => {
  it('目录缺失 → 空列表（静默降级）', async () => {
    const note = await createNote('标题A', '正文');
    expect(await env.history.list(note.meta.id)).toEqual([]);
    expect(await env.history.stats()).toEqual({ dirs: 0, files: 0, bytes: 0, orphanIds: [] });
  });

  it('非快照文件名跳过；损坏快照文件列表跳过、read 抛 NotFoundError', async () => {
    const note = await createNote('标题A', '正文');
    const dir = historyDirOf(note.meta.id);
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, 'notes.txt'), '临时残留', 'utf8'); // 非快照名：跳过
    await writeFile(join(dir, '20260101-000000-000__manual.md'), '这不是 front-matter 的垃圾内容', 'utf8'); // 坏项：跳过
    expect(await env.history.list(note.meta.id)).toEqual([]);
    await expect(env.history.read(note.meta.id, '20260101-000000-000__manual.md')).rejects.toThrow(NotFoundError);
  });

  it('noteId 非法（非 UUID）→ ValidationError；file 路径穿越 → ValidationError', async () => {
    await expect(env.history.list('not-a-uuid')).rejects.toThrow(ValidationError);
    const note = await createNote('标题A', '正文');
    await expect(env.history.read(note.meta.id, '../secret.md')).rejects.toThrow(ValidationError);
    await expect(env.history.read(note.meta.id, 'a/b.md')).rejects.toThrow(ValidationError);
    await expect(env.history.read(note.meta.id, '..')).rejects.toThrow(ValidationError);
    await expect(env.history.restore(note.meta.id, '../secret.md')).rejects.toThrow(ValidationError);
    await expect(env.history.restore('not-a-uuid', '20260101-000000-000__manual.md')).rejects.toThrow(ValidationError);
  });
});

describe('还原语义（设计 1.5.1 restore 序列）', () => {
  it('还原写回：内容一致、updatedAt 更新、id/type/createdAt 不可变、还原前 safety 快照生成', async () => {
    const note = await createNote('标题A', 'v1 正文');
    await updateBody(note.meta.id, 'v2 正文'); // auto 快照（前态 v1）
    const entries = await env.history.list(note.meta.id);
    const autoEntry = entries.find((e) => e.source === 'auto');
    expect(autoEntry).toBeDefined();

    const before = await env.notes.read(note.meta.id);
    const restored = await env.history.restore(note.meta.id, autoEntry!.file);

    // 内容一致（快照 body 覆盖）
    expect(restored.body).toBe('v1 正文');
    const after = await env.notes.read(note.meta.id);
    expect(after.body).toBe('v1 正文');
    // 不可变字段
    expect(after.meta.id).toBe(before.meta.id);
    expect(after.meta.type).toBe(before.meta.type);
    expect(after.meta.createdAt).toBe(before.meta.createdAt);
    // updatedAt 更新（正常保存链写当前时间；还原与创建间隔 ≥ 0，允许相等）
    expect(Date.parse(after.meta.updatedAt)).toBeGreaterThanOrEqual(Date.parse(before.meta.updatedAt));
    // 还原前 safety 快照生成（恒写当前态 v2）
    const afterEntries = await env.history.list(note.meta.id);
    const safety = afterEntries.find((e) => e.source === 'safety');
    expect(safety).toBeDefined();
    expect(await env.history.read(note.meta.id, safety!.file)).toBe('v2 正文');
  });

  it('还原走正常保存链：history skip（安全快照之外不产生 auto 快照）', async () => {
    const note = await createNote('标题A', 'v1');
    await updateBody(note.meta.id, 'v2');
    const entries = await env.history.list(note.meta.id);
    const autoEntry = entries.find((e) => e.source === 'auto')!;
    await env.history.restore(note.meta.id, autoEntry.file);
    const final = await env.history.list(note.meta.id);
    // 仅原有 auto + 新增 safety（update 传 history:'skip' 防双份）
    expect(final.filter((e) => e.source === 'auto')).toHaveLength(1);
    expect(final.filter((e) => e.source === 'safety')).toHaveLength(1);
  });

  it('mtime 乐观锁冲突：ConflictError 中文透传不强覆（safety 快照已先行留档）', async () => {
    const note = await createNote('标题A', 'v1');
    await updateBody(note.meta.id, 'v2');
    const entries = await env.history.list(note.meta.id);
    const autoEntry = entries.find((e) => e.source === 'auto')!;

    // 冲突注入：update 阶段抛 ConflictError（模拟还原窗口内被其他程序修改）
    class ConflictOnceNoteService extends NoteService {
      public failNextUpdate = false;
      async update(id: string, patch: Note, baseMtimeMs: number, options?: WriteOptions): Promise<Note> {
        if (this.failNextUpdate) {
          this.failNextUpdate = false;
          throw new ConflictError('笔记已被其他进程修改（基准 mtime=1，当前=2），请重新加载后再保存', 2);
        }
        return super.update(id, patch, baseMtimeMs, options);
      }
    }
    const conflictNotes = new ConflictOnceNoteService(env.vault, env.safeFs);
    const history2 = new HistoryService(env.root, conflictNotes);
    conflictNotes.failNextUpdate = true;
    await expect(history2.restore(note.meta.id, autoEntry.file)).rejects.toThrow(ConflictError);
    conflictNotes.failNextUpdate = true;
    await expect(history2.restore(note.meta.id, autoEntry.file)).rejects.toThrow(/笔记已被其他进程修改/);
    // 安全快照已先行留档（两次 restore 各写一份 safety——恒写语义）
    const files = await env.history.list(note.meta.id);
    expect(files.filter((e) => e.source === 'safety').length).toBeGreaterThanOrEqual(2);
    // 笔记内容未被覆盖（v2 保持）
    expect((await env.notes.read(note.meta.id)).body).toBe('v2');
  });

  it('快照缺失 → NotFoundError；笔记不存在（快照文件先判）→ NotFoundError', async () => {
    const note = await createNote('标题A', '正文');
    await expect(env.history.restore(note.meta.id, '20260101-000000-000__manual.md')).rejects.toThrow(NotFoundError);
    // 笔记不存在：快照读取先行失败（快照目录亦不存在）→ NotFoundError
    const ghost = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
    await expect(env.history.restore(ghost, '20260101-000000-000__manual.md')).rejects.toThrow(NotFoundError);
  });
});

describe('零侵入验收（设计 1.9 / T02 完成判定 2）', () => {
  it('快照操作前后 notes/ 与 .trash/ 清单与字节 hash 不变', async () => {
    const note = await createNote('标题A', '正文');
    const before = await vaultHash();
    await env.history.create(note.meta.id, 'manual');
    await env.history.list(note.meta.id);
    const entries = await env.history.list(note.meta.id);
    await env.history.read(note.meta.id, entries[0].file);
    await env.history.stats();
    const after = await vaultHash();
    expect(after).toBe(before); // 快照只落 .kbmeta/history/
  });

  it('索引与 noteFingerprint 输出不变；MCP listAll 不可见快照', async () => {
    const note = await createNote('唯一词甲乙', '正文内容');
    const hitsBefore = await env.search.search('唯一词');
    const fpBefore = noteFingerprint(await env.notes.read(note.meta.id));
    const listBefore = (await env.notes.listAll()).length;

    // 纯快照操作（写/列/读/体检）：对笔记本体与索引零接触
    await env.history.create(note.meta.id, 'manual');
    const entries = await env.history.list(note.meta.id);
    await env.history.read(note.meta.id, entries[0].file);
    await env.history.stats();

    expect(noteFingerprint(await env.notes.read(note.meta.id))).toBe(fpBefore); // 指纹不变
    expect((await env.notes.listAll()).length).toBe(listBefore); // listAll 不可见快照
    const hitsAfter = await env.search.search('唯一词');
    expect(hitsAfter.map((h) => h.id)).toEqual(hitsBefore.map((h) => h.id)); // 索引输出不变
    expect(await snapshotFiles(note.meta.id)).toHaveLength(1); // 快照操作确实生效（已落 .kbmeta/history/）
  });
});

describe('串行化与并发', () => {
  it('并发 create 收敛：promise 链串行化下 5 份快照全部落盘（同毫秒冲突序号兜底）', async () => {
    const note = await createNote('标题A', '正文');
    await Promise.all([
      env.history.create(note.meta.id, 'manual'),
      env.history.create(note.meta.id, 'manual'),
      env.history.create(note.meta.id, 'manual'),
      env.history.create(note.meta.id, 'manual'),
      env.history.create(note.meta.id, 'manual')
    ]);
    const files = await snapshotFiles(note.meta.id);
    expect(files).toHaveLength(5);
    // 全部可解析（无写坏文件）
    for (const file of files) {
      const raw = await readFile(join(historyDirOf(note.meta.id), file), 'utf8');
      expect(raw).toContain('正文');
    }
  });

  it('更新与快照并发不损坏笔记主文件', async () => {
    const note = await createNote('标题A', 'v1');
    await Promise.all([
      updateBody(note.meta.id, 'v2'),
      env.history.create(note.meta.id, 'manual'),
      updateBody(note.meta.id, 'v3').catch(() => undefined) // mtime 竞争可能冲突：允许失败
    ]);
    const final = await env.notes.read(note.meta.id);
    expect(['v2', 'v3']).toContain(final.body); // 主文件完好且为某次合法写入
  });
});

describe('stats 存储体检（P1）', () => {
  it('篇数/份数/字节数统计正确；孤儿目录仅列清单不删除', async () => {
    const noteA = await createNote('标题A', '正文A');
    const noteB = await createNote('标题B', '正文B');
    await env.history.create(noteA.meta.id, 'manual');
    await updateBody(noteA.meta.id, '改一版'); // auto
    await env.history.create(noteB.meta.id, 'manual');

    const stats = await env.history.stats();
    expect(stats.dirs).toBe(2);
    expect(stats.files).toBe(3);
    expect(stats.bytes).toBeGreaterThan(0);
    expect(stats.orphanIds).toEqual([]);

    // 笔记文件被外部硬删除（未经回收站）→ 快照目录成孤儿
    await rm(join(env.root, 'notes', `${noteA.meta.id}.md`));
    const stats2 = await env.history.stats();
    expect(stats2.orphanIds).toEqual([noteA.meta.id]);
    // 仅列清单不自动删除：孤儿目录与其快照仍在
    expect(await snapshotFiles(noteA.meta.id)).toHaveLength(2);
  });

  it('目录缺失 → 全零空报告', async () => {
    expect(await env.history.stats()).toEqual({ dirs: 0, files: 0, bytes: 0, orphanIds: [] });
  });
});