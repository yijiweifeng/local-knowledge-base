/**
 * NoteService 集成测试（真实临时文件系统）：CRUD + mtime 乐观锁 + 索引回调。
 * 依据：设计 4.2 笔记 CRUD 流程、Part B 数据格式约定、PRD P0 冲突策略。
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { promises as fsp } from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import { NoteService, type IndexWriter } from '../note-service';
import { FrontmatterCodec } from '../frontmatter';
import { ConflictError, NotFoundError, ValidationError } from '../safe-fs';
import { createTestEnv, type TestEnv } from './fixtures';
import type { Note } from '../../shared/types';

let env: TestEnv;
let notes: NoteService;
const codec = new FrontmatterCodec();

beforeEach(async () => {
  env = await createTestEnv();
  notes = env.notes;
});

afterEach(async () => {
  await env.cleanup();
});

async function fileExists(p: string): Promise<boolean> {
  try {
    await fsp.access(p);
    return true;
  } catch {
    return false;
  }
}

function draftNote(overrides: Partial<Note> = {}): Note {
  return {
    meta: {
      id: randomUUID(),
      type: 'note',
      title: '标题',
      tags: [],
      createdAt: '2025-01-01T00:00:00.000Z',
      updatedAt: '2025-01-01T00:00:00.000Z'
    },
    body: '正文',
    relativePath: '',
    ...overrides
  };
}

describe('NoteService.create', () => {
  it('创建笔记：文件落盘 notes/<id>.md，返回相对路径', async () => {
    const note = draftNote();
    const created = await notes.create(note);
    expect(created.meta.id).toBe(note.meta.id);
    expect(created.relativePath).toBe(`notes/${note.meta.id}.md`);
    expect(await fileExists(created.absolutePath!)).toBe(true);

    // 落盘内容为 front-matter + body，可被解析回读
    const raw = await fsp.readFile(created.absolutePath!, 'utf8');
    expect(raw.startsWith('---')).toBe(true);
    expect(raw).toContain(note.meta.id);
  });

  it('未提供 id 时自动生成 UUID', async () => {
    const note = draftNote({ meta: { ...draftNote().meta, id: '' } });
    const created = await notes.create(note);
    expect(created.meta.id).toMatch(/^[0-9a-f-]{36}$/i);
  });

  it('同 id 重复创建抛 ValidationError', async () => {
    const note = draftNote();
    await notes.create(note);
    await expect(notes.create(note)).rejects.toThrow(ValidationError);
  });

  it('create 后回调 IndexWriter.reindexDoc', async () => {
    const calls: string[] = [];
    const writer: IndexWriter = {
      reindexDoc: async (id) => {
        calls.push(id);
      }
    };
    notes.setIndexWriter(writer);
    const note = draftNote();
    await notes.create(note);
    expect(calls).toEqual([note.meta.id]);
  });

  it('索引回调失败不回滚已落盘的笔记', async () => {
    const writer: IndexWriter = {
      reindexDoc: async () => {
        throw new Error('索引炸了');
      }
    };
    notes.setIndexWriter(writer);
    const note = draftNote();
    const created = await notes.create(note);
    expect(await fileExists(created.absolutePath!)).toBe(true);
  });
});

describe('NoteService.read / readWithMtime', () => {
  it('read 返回元数据与正文', async () => {
    const note = draftNote({ body: '# 内容\n第二行' });
    const created = await notes.create(note);
    const read = await notes.read(created.meta.id);
    expect(read.meta.title).toBe(created.meta.title);
    expect(read.body).toBe('# 内容\n第二行');
    expect(read.relativePath).toBe(`notes/${created.meta.id}.md`);
  });

  it('read 不存在的 id 抛 NotFoundError', async () => {
    await expect(notes.read(randomUUID())).rejects.toThrow(NotFoundError);
  });

  it('read 非法 id（非 UUID）抛 ValidationError', async () => {
    await expect(notes.read('../evil')).rejects.toThrow(ValidationError);
  });

  it('readWithMtime 返回 mtime 基准', async () => {
    const created = await notes.create(draftNote());
    const { note, mtimeMs } = await notes.readWithMtime(created.meta.id);
    expect(note.meta.id).toBe(created.meta.id);
    expect(mtimeMs).toBeGreaterThan(0);
  });
});

describe('NoteService.update（mtime 乐观锁）', () => {
  it('mtime 一致时更新成功：body/title/tags 覆盖，id/createdAt/type 不可变', async () => {
    const created = await notes.create(
      draftNote({ meta: { ...draftNote().meta, type: 'link', tags: ['旧'] } })
    );
    const { mtimeMs } = await notes.readWithMtime(created.meta.id);

    const patch: Note = {
      meta: {
        ...created.meta,
        id: randomUUID(), // 试图改 id —— 应被忽略
        type: 'video' as const, // 试图改 type —— 应被忽略
        title: ' 新标题 ',
        tags: ['新1', '新1', ' 新2 ']
      },
      body: '新正文',
      relativePath: ''
    };
    const updated = await notes.update(created.meta.id, patch, mtimeMs);

    expect(updated.meta.id).toBe(created.meta.id);
    expect(updated.meta.type).toBe('link');
    expect(updated.meta.createdAt).toBe(created.meta.createdAt);
    expect(updated.meta.title).toBe('新标题');
    expect(updated.meta.tags).toEqual(['新1', '新2']);
    expect(updated.body).toBe('新正文');
    expect(Date.parse(updated.meta.updatedAt) >= Date.parse(created.meta.updatedAt)).toBe(true);

    // 再次读回验证落盘
    const reread = await notes.read(created.meta.id);
    expect(reread.meta.title).toBe('新标题');
    expect(reread.body).toBe('新正文');
  });

  it('mtime 不一致抛 ConflictError（CONFLICT），并携带当前 mtime', async () => {
    const created = await notes.create(draftNote());
    const { mtimeMs } = await notes.readWithMtime(created.meta.id);

    // 模拟其他进程（如 MCP）改写文件
    await env.safeFs.atomicWrite(created.absolutePath!, '外部修改的内容');

    try {
      await notes.update(created.meta.id, draftNote(), mtimeMs);
      expect.unreachable('应当抛出 ConflictError');
    } catch (err) {
      expect(err).toBeInstanceOf(ConflictError);
      const conflict = err as ConflictError;
      expect(conflict.code).toBe('CONFLICT');
      expect(conflict.currentMtimeMs).not.toBe(mtimeMs);
    }
  });

  it('patch 不含 body 时保留原正文', async () => {
    const created = await notes.create(draftNote({ body: '原文' }));
    const { mtimeMs } = await notes.readWithMtime(created.meta.id);
    const updated = await notes.update(
      created.meta.id,
      // 有意不提供 body 键（Note 类型要求必填，故断言为部分补丁形态）
      { meta: { ...created.meta, title: '改名' }, relativePath: '' } as unknown as Note,
      mtimeMs
    );
    expect(updated.body).toBe('原文');
    expect(updated.meta.title).toBe('改名');
  });

  it('更新不存在的笔记抛 NotFoundError', async () => {
    await expect(notes.update(randomUUID(), draftNote(), 1)).rejects.toThrow(NotFoundError);
  });
});

describe('NoteService.delete（软删除）', () => {
  it('软删除：文件移入 .trash/<id>.md，回调索引移除', async () => {
    const removed: string[] = [];
    notes.setIndexWriter({
      reindexDoc: async (id) => {
        removed.push(id);
      }
    });
    const created = await notes.create(draftNote());
    await notes.delete(created.meta.id);
    // 软删除：文件移入 .trash/<id>.md，notes/ 内不再存在
    expect(await fileExists(created.absolutePath!)).toBe(false);
    expect(await fileExists(`${env.vault.trashDir()}/${created.meta.id}.md`)).toBe(true);
    expect(removed).toContain(created.meta.id);
  });

  it('删除不存在的笔记抛 NotFoundError', async () => {
    await expect(notes.delete(randomUUID())).rejects.toThrow(NotFoundError);
  });
});

describe('NoteService.restore（还原回收站）', () => {
  it('还原回收站笔记：文件移回 notes/<id>.md', async () => {
    const created = await notes.create(draftNote());
    await notes.delete(created.meta.id);
    // 文件在回收站内
    const trashPath = `${env.vault.trashDir()}/${created.meta.id}.md`;
    expect(await fileExists(trashPath)).toBe(true);

    const restored = await notes.restore(created.meta.id);
    expect(restored.meta.id).toBe(created.meta.id);
    expect(restored.meta.title).toBe(created.meta.title);
    expect(restored.relativePath).toBe(`notes/${created.meta.id}.md`);
    // 文件移回 notes/
    expect(await fileExists(created.absolutePath!)).toBe(true);
    expect(await fileExists(trashPath)).toBe(false);
  });

  it('回收站内不存在的 id 抛 NotFoundError', async () => {
    await expect(notes.restore(randomUUID())).rejects.toThrow(NotFoundError);
  });

  it('活跃笔记已存在时抛 ValidationError', async () => {
    // 手动构造：同一 id 同时存在于 notes/ 和 .trash/
    const id = randomUUID();
    await fsp.writeFile(`${env.vault.notesDir()}/${id}.md`, '活跃笔记');
    await fsp.writeFile(`${env.vault.trashDir()}/${id}.md`, '回收站笔记');
    await expect(notes.restore(id)).rejects.toThrow(ValidationError);
  });
});

describe('NoteService.listTrash（回收站列表）', () => {
  it('listTrash 返回回收站笔记，按 updatedAt 倒序', async () => {
    // 手工放置两个时间戳固定的笔记文件到回收站
    const oldId = randomUUID();
    const newId = randomUUID();
    await fsp.writeFile(
      `${env.vault.trashDir()}/${oldId}.md`,
      codec.serialize(
        {
          id: oldId,
          type: 'note',
          title: '旧笔记',
          tags: [],
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-01T00:00:00.000Z'
        },
        'old'
      )
    );
    await fsp.writeFile(
      `${env.vault.trashDir()}/${newId}.md`,
      codec.serialize(
        {
          id: newId,
          type: 'note',
          title: '新笔记',
          tags: [],
          createdAt: '2025-06-01T00:00:00.000Z',
          updatedAt: '2025-06-01T00:00:00.000Z'
        },
        'new'
      )
    );
    // 坏文件（无 front-matter）——应被跳过
    await fsp.writeFile(`${env.vault.trashDir()}/${randomUUID()}.md`, '这不是合法笔记');

    const trash = await notes.listTrash();
    expect(trash.map((n) => n.meta.id)).toEqual([newId, oldId]);
    // 回收站条目的相对路径指向真实落点 .trash/（溯源准确，不伪装成 notes/）
    expect(trash.map((n) => n.relativePath)).toEqual([`.trash/${newId}.md`, `.trash/${oldId}.md`]);
  });
});

describe('NoteService.listAll / listByTag / listByType', () => {
  it('listAll 按 updatedAt 倒序；坏文件不阻断列表', async () => {
    // 手工放置两个时间戳固定的笔记文件
    const oldId = randomUUID();
    const newId = randomUUID();
    await fsp.writeFile(
      `${env.vault.notesDir()}/${oldId}.md`,
      codec.serialize(
        {
          id: oldId,
          type: 'note',
          title: '旧笔记',
          tags: [],
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-01T00:00:00.000Z'
        },
        'old'
      )
    );
    await fsp.writeFile(
      `${env.vault.notesDir()}/${newId}.md`,
      codec.serialize(
        {
          id: newId,
          type: 'note',
          title: '新笔记',
          tags: [],
          createdAt: '2025-06-01T00:00:00.000Z',
          updatedAt: '2025-06-01T00:00:00.000Z'
        },
        'new'
      )
    );
    // 坏文件（无 front-matter）——应被跳过
    await fsp.writeFile(`${env.vault.notesDir()}/${randomUUID()}.md`, '这不是合法笔记');

    const all = await notes.listAll();
    expect(all.map((n) => n.meta.id)).toEqual([newId, oldId]);
  });

  it('listByTag 返回含该标签的全部笔记', async () => {
    const a = await notes.create(draftNote({ meta: { ...draftNote().meta, tags: ['x', 'y'] } }));
    const b = await notes.create(draftNote({ meta: { ...draftNote().meta, tags: ['y'] } }));
    await notes.create(draftNote({ meta: { ...draftNote().meta, tags: ['z'] } }));
    const hits = await notes.listByTag('y');
    expect(hits.map((n) => n.meta.id).sort()).toEqual([a.meta.id, b.meta.id].sort());
    expect(hits).toHaveLength(2);
  });

  it('listByType 按类型过滤', async () => {
    await notes.create(draftNote({ meta: { ...draftNote().meta, type: 'link', url: 'https://a.b' } }));
    await notes.create(draftNote());
    const links = await notes.listByType('link');
    expect(links).toHaveLength(1);
    expect(links[0].meta.type).toBe('link');
  });
});

describe('WriteOptions.preserveUpdatedAt（拉取保留思源时间，P0-17）', () => {
  const SIYUAN_TIME = '2026-06-01T08:30:00.000Z';

  it('create 缺省时行为不变：updatedAt 为当前时间而非传入值', async () => {
    const note = draftNote({ meta: { ...draftNote().meta, updatedAt: SIYUAN_TIME } });
    const created = await notes.create(note);
    expect(created.meta.updatedAt).not.toBe(SIYUAN_TIME);
  });

  it('create 带 preserveUpdatedAt：保留传入的更新时间', async () => {
    const note = draftNote({ meta: { ...draftNote().meta, updatedAt: SIYUAN_TIME } });
    const created = await notes.create(note, { preserveUpdatedAt: true });
    expect(created.meta.updatedAt).toBe(SIYUAN_TIME);
    // 落盘内容可回读且时间一致
    const reread = await notes.read(created.meta.id);
    expect(reread.meta.updatedAt).toBe(SIYUAN_TIME);
  });

  it('update 缺省时行为不变：updatedAt 刷新为当前时间', async () => {
    const created = await notes.create(draftNote());
    const { mtimeMs } = await env.safeFs.readWithMtime(created.absolutePath!);
    const updated = await notes.update(
      created.meta.id,
      { ...draftNote(), meta: { ...created.meta, title: '新标题', updatedAt: SIYUAN_TIME } },
      mtimeMs
    );
    expect(updated.meta.updatedAt).not.toBe(SIYUAN_TIME);
  });

  it('update 带 preserveUpdatedAt：保留传入的更新时间（思源时间换算结果）', async () => {
    const created = await notes.create(draftNote());
    const { mtimeMs } = await env.safeFs.readWithMtime(created.absolutePath!);
    const updated = await notes.update(
      created.meta.id,
      { ...draftNote(), meta: { ...created.meta, title: '新标题', updatedAt: SIYUAN_TIME } },
      mtimeMs,
      { preserveUpdatedAt: true }
    );
    expect(updated.meta.updatedAt).toBe(SIYUAN_TIME);
  });

  it('preserveUpdatedAt 但传入时间为空串：回退当前时间', async () => {
    const created = await notes.create(draftNote());
    const { mtimeMs } = await env.safeFs.readWithMtime(created.absolutePath!);
    const updated = await notes.update(
      created.meta.id,
      { ...draftNote(), meta: { ...created.meta, title: '新标题', updatedAt: '' } },
      mtimeMs,
      { preserveUpdatedAt: true }
    );
    expect(updated.meta.updatedAt.length).toBeGreaterThan(0);
    expect(updated.meta.updatedAt).not.toBe('');
  });
});

describe('NoteService.snapshotToTrash（S1：覆盖前旧版本可找回）', () => {
  it('以新 UUID 生成回收站条目，标题追加 label，原笔记不受影响', async () => {
    const created = await notes.create(draftNote());
    const snapshot = await notes.snapshotToTrash(created, '同步覆盖前的版本');
    expect(snapshot.meta.id).not.toBe(created.meta.id);
    expect(snapshot.meta.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
    expect(snapshot.meta.title).toBe('标题（同步覆盖前的版本）');
    expect(snapshot.body).toBe(created.body);
    // 落点为 .trash/<新ID>.md
    expect(snapshot.relativePath).toBe(`.trash/${snapshot.meta.id}.md`);
    expect(await fileExists(snapshot.absolutePath!)).toBe(true);
    // 原笔记仍在 notes/ 且内容不变
    const original = await notes.read(created.meta.id);
    expect(original.meta.title).toBe('标题');
  });

  it('快照条目可经现有回收站流程还原（restore 认 .trash/<id>.md 文件名）', async () => {
    const created = await notes.create(draftNote());
    const snapshot = await notes.snapshotToTrash(created, '同步覆盖前的版本');
    const trash = await notes.listTrash();
    expect(trash.map((n) => n.meta.id)).toContain(snapshot.meta.id);
    const restored = await notes.restore(snapshot.meta.id);
    expect(restored.meta.id).toBe(snapshot.meta.id);
    expect(restored.meta.title).toBe('标题（同步覆盖前的版本）');
    expect(await fileExists(`${env.vault.trashDir()}/${snapshot.meta.id}.md`)).toBe(false);
  });
});

describe('P0-25：未配置思源时笔记文件哈希不变（升级回归，F3）', () => {
  it('临时知识库上：常规读写操作与同步记录加载不改变 notes/ 文件哈希', async () => {
    const created = await notes.create(draftNote({ body: '正文' }));
    const filePath = `${env.vault.notesDir()}/${created.meta.id}.md`;
    const before = createHash('sha256').update(await fsp.readFile(filePath)).digest('hex');

    // 常规操作（全部只读路径；未配置思源 = 无任何同步配置与记录）
    await notes.read(created.meta.id);
    await notes.listAll();
    await env.tags.countByTag();
    await notes.listTrash();
    // 同步记录加载：文件不存在时返回空记录，不产生任何写入
    await env.syncStore.load();

    const after = createHash('sha256').update(await fsp.readFile(filePath)).digest('hex');
    expect(after).toBe(before);
    // 未配置/未同步时同步记录文件不落盘
    expect(await fileExists(env.syncStore.getFilePath())).toBe(false);
  });
});