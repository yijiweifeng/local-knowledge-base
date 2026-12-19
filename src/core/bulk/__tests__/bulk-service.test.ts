/**
 * BulkService 集成测试（设计 1.11 测试表）：真实临时知识库文件系统（createTestEnv）。
 * 覆盖：trash 30 条规模/逐条容错/取消保留/同步记录零接触；tag 幂等/差集/冲突/清洗口径；
 * restore 冲突跳过/正常还原/不存在计失败；trashCounts 递归媒体计数。
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { promises as fsp } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import type { BulkRunContext, Note } from '../../../shared/types';
import { createTestEnv, type TestEnv } from '../../__tests__/fixtures';
import { BulkService } from '../bulk-service';

let env: TestEnv;
let bulk: BulkService;
/** 索引写入记录（替换真实索引器，验证 delete/restore 的索引回调） */
let indexed: string[];

beforeEach(async () => {
  env = await createTestEnv();
  bulk = new BulkService(env.vault, env.notes);
  indexed = [];
  env.notes.setIndexWriter({
    reindexDoc: async (id: string): Promise<void> => {
      indexed.push(id);
    }
  });
});

afterEach(async () => {
  await env.cleanup();
});

/** 建一条笔记（create 自动补 id 与时间戳） */
async function createNote(title: string, tags: string[] = [], body = ''): Promise<Note> {
  return env.notes.create({
    meta: { id: '', type: 'note', title, tags, createdAt: '', updatedAt: '' },
    body,
    relativePath: '',
    absolutePath: undefined
  });
}

function plainCtx(): BulkRunContext {
  return { signal: new AbortController().signal };
}

async function fileExists(p: string): Promise<boolean> {
  try {
    await fsp.access(p);
    return true;
  } catch {
    return false;
  }
}

describe('BulkService.trash（批量移入回收站）', () => {
  it('30 条全入 .trash/、notes/ 消失、索引逐条剔除', async () => {
    const notes: Note[] = [];
    for (let i = 0; i < 30; i += 1) {
      notes.push(await createNote(`批量笔记 ${i}`));
    }
    const outcome = await bulk.trash(notes.map((n) => n.meta.id), plainCtx());
    expect(outcome.successCount).toBe(30);
    expect(outcome.failCount).toBe(0);
    expect(outcome.cancelled).toBe(false);
    // notes/ 清空、.trash/ 满 30
    expect(await env.vault.listNoteFiles()).toHaveLength(0);
    expect(await env.vault.listTrashFiles()).toHaveLength(30);
    for (const n of notes) {
      expect(await fileExists(join(env.root, '.trash', `${n.meta.id}.md`))).toBe(true);
    }
    // 索引剔除：每条 delete 都触发 reindexDoc
    for (const n of notes) {
      expect(indexed).toContain(n.meta.id);
    }
  });

  it('单条失败（目标文件被先行删除）不中断其余，issues 含中文原因', async () => {
    const notes: Note[] = [];
    for (let i = 0; i < 5; i += 1) {
      notes.push(await createNote(`容错笔记 ${i}`));
    }
    // 构造 1 条失败：预先删除目标文件 → NoteService.delete 抛 NotFoundError
    await fsp.rm(join(env.root, 'notes', `${notes[2].meta.id}.md`));
    const outcome = await bulk.trash(notes.map((n) => n.meta.id), plainCtx());
    expect(outcome.successCount).toBe(4);
    expect(outcome.failCount).toBe(1);
    expect(outcome.issues).toHaveLength(1);
    expect(outcome.issues[0].id).toBe(notes[2].meta.id);
    expect(outcome.issues[0].message).toContain('笔记不存在');
  });

  it('取消后已完成保留、剩余未动', async () => {
    const notes: Note[] = [];
    for (let i = 0; i < 6; i += 1) {
      notes.push(await createNote(`取消笔记 ${i}`));
    }
    const controller = new AbortController();
    const ctx: BulkRunContext = {
      signal: controller.signal,
      onItemDone: (done: number): void => {
        // 第 2 条完成后取消：后续条目不再开始
        if (done >= 2) controller.abort();
      }
    };
    const outcome = await bulk.trash(notes.map((n) => n.meta.id), ctx);
    expect(outcome.cancelled).toBe(true);
    expect(outcome.successCount).toBe(2);
    expect(outcome.doneCount).toBe(2);
    // 前 2 条已入回收站，后 4 条仍在 notes/
    expect(await env.vault.listTrashFiles()).toHaveLength(2);
    expect(await env.vault.listNoteFiles()).toHaveLength(4);
    expect(await fileExists(join(env.root, 'notes', `${notes[5].meta.id}.md`))).toBe(true);
  });

  it('批量删除后 .kbmeta/siyuan-sync.json 逐字节不变', async () => {
    const recordPath = join(env.root, '.kbmeta', 'siyuan-sync.json');
    const sentinel = '{"version":1,"records":{"fake-id":{"docId":"20240101000000-abc1234"}}}';
    await fsp.writeFile(recordPath, sentinel, 'utf8');
    const note = await createNote('已同步笔记');
    const outcome = await bulk.trash([note.meta.id], plainCtx());
    expect(outcome.successCount).toBe(1);
    const after = await fsp.readFile(recordPath, 'utf8');
    expect(after).toBe(sentinel);
  });

  it('批量删除后媒体文件留在 media/ 不删（既有单条删除行为不变，设计 1.4）', async () => {
    const mediaAbs = join(env.root, 'media', 'images', 'keep.png');
    await fsp.mkdir(join(env.root, 'media', 'images'), { recursive: true });
    await fsp.writeFile(mediaAbs, 'keep-me', 'utf8');
    const note = await createNote('含图笔记', [], '![x](media/images/keep.png)');
    const outcome = await bulk.trash([note.meta.id], plainCtx());
    expect(outcome.successCount).toBe(1);
    // 笔记入回收站，其引用的媒体文件原样保留在 media/（与单条删除一致）
    expect(await fileExists(join(env.root, '.trash', `${note.meta.id}.md`))).toBe(true);
    expect(await fileExists(mediaAbs)).toBe(true);
  });
});

describe('BulkService.tag（批量打标签）', () => {
  it('添加幂等：已有该标签的笔记计跳过，其余成功', async () => {
    const a = await createNote('笔记 A', ['工作']);
    const b = await createNote('笔记 B', []);
    const outcome = await bulk.tag([a.meta.id, b.meta.id], ['工作'], 'add', plainCtx());
    expect(outcome.skipCount).toBe(1);
    expect(outcome.successCount).toBe(1);
    expect(outcome.failCount).toBe(0);
    expect(outcome.issues).toHaveLength(1);
    expect(outcome.issues[0].id).toBe(a.meta.id);
    // 未变化的笔记内容不动（updatedAt 不因跳过而刷新）
    const freshA = await env.notes.read(a.meta.id);
    expect(freshA.meta.tags).toEqual(['工作']);
  });

  it('移除只删指定标签、不动其他', async () => {
    const a = await createNote('笔记 A', ['工作', '归档']);
    const outcome = await bulk.tag([a.meta.id], ['工作'], 'remove', plainCtx());
    expect(outcome.successCount).toBe(1);
    const fresh = await env.notes.read(a.meta.id);
    expect(fresh.meta.tags).toEqual(['归档']);
  });

  it('PRD P0-03 场景：5 篇（2 篇已有「工作」）添加「工作」+「归档」→ 逐篇判定全部成功', async () => {
    const notes: Note[] = [];
    for (let i = 0; i < 5; i += 1) {
      notes.push(await createNote(`打标笔记 ${i}`, i < 2 ? ['工作'] : []));
    }
    const outcome = await bulk.tag(notes.map((n) => n.meta.id), ['工作', '归档'], 'add', plainCtx());
    // 逐篇口径（UNCLEAR 7）：2 篇已有「工作」但缺「归档」→ 有变化计 success；3 篇两标签都缺 → success
    expect(outcome.successCount).toBe(5);
    expect(outcome.skipCount).toBe(0);
    for (const n of notes) {
      const fresh = await env.notes.read(n.meta.id);
      expect(fresh.meta.tags).toEqual(expect.arrayContaining(['工作', '归档']));
    }
  });

  it('全部已有标签时零变化计跳过（与 P1-03 预览同口径）', async () => {
    const a = await createNote('笔记 A', ['工作', '归档']);
    const b = await createNote('笔记 B', ['工作', '归档']);
    const outcome = await bulk.tag([a.meta.id, b.meta.id], ['工作'], 'add', plainCtx());
    expect(outcome.skipCount).toBe(2);
    expect(outcome.successCount).toBe(0);
  });

  it('构造 mtime 冲突 → 该篇 fail 其余成功', async () => {
    const a = await createNote('冲突笔记');
    const b = await createNote('正常笔记');
    const targetAbs = join(env.root, 'notes', `${a.meta.id}.md`);
    // 在 BulkService 读取 mtime 之后、写回之前模拟并发修改：把 mtime 推到未来
    const original = env.notes.readWithMtime.bind(env.notes);
    vi.spyOn(env.notes, 'readWithMtime').mockImplementation(async (id: string) => {
      const result = await original(id);
      if (id === a.meta.id) {
        const future = new Date(Date.now() + 60_000);
        await fsp.utimes(targetAbs, future, future);
      }
      return result;
    });
    const outcome = await bulk.tag([a.meta.id, b.meta.id], ['归档'], 'add', plainCtx());
    expect(outcome.failCount).toBe(1);
    expect(outcome.successCount).toBe(1);
    const failIssue = outcome.issues.find((issue) => issue.id === a.meta.id);
    expect(failIssue?.message).toBe('笔记已被其他程序修改');
    vi.mocked(env.notes.readWithMtime).mockRestore();
  });

  it('新建标签名清洗口径与 FrontmatterCodec.sanitizeTags 一致（空格/空串/重复）', async () => {
    const a = await createNote('笔记 A');
    const outcome = await bulk.tag([a.meta.id], [' 工作 ', '', '工作', ' 归档'], 'add', plainCtx());
    expect(outcome.successCount).toBe(1);
    const fresh = await env.notes.read(a.meta.id);
    expect(fresh.meta.tags).toEqual(['工作', '归档']);
    // 全为无效标签（空串/空白）→ 计跳过且不写盘
    const before = await env.notes.readWithMtime(a.meta.id);
    const outcome2 = await bulk.tag([a.meta.id], ['  ', ''], 'add', plainCtx());
    expect(outcome2.skipCount).toBe(1);
    const after = await env.notes.readWithMtime(a.meta.id);
    expect(after.mtimeMs).toBe(before.mtimeMs);
  });

  it('笔记不存在 → 该篇 fail（中文原因），其余照常', async () => {
    const a = await createNote('正常笔记');
    const outcome = await bulk.tag([randomUUID(), a.meta.id], ['归档'], 'add', plainCtx());
    expect(outcome.failCount).toBe(1);
    expect(outcome.successCount).toBe(1);
    expect(outcome.issues[0].message).toContain('笔记不存在');
  });

  it('移除模式：笔记未包含所选标签 → 计跳过且不写盘（mtime 不变）', async () => {
    const a = await createNote('笔记 A', ['工作']);
    const before = await env.notes.readWithMtime(a.meta.id);
    const outcome = await bulk.tag([a.meta.id], ['归档'], 'remove', plainCtx());
    expect(outcome.skipCount).toBe(1);
    expect(outcome.successCount).toBe(0);
    expect(outcome.issues).toHaveLength(1);
    expect(outcome.issues[0].id).toBe(a.meta.id);
    expect(outcome.issues[0].message).toContain('未包含所选标签');
    // 原标签不受影响，且未发生写盘
    const fresh = await env.notes.read(a.meta.id);
    expect(fresh.meta.tags).toEqual(['工作']);
    const after = await env.notes.readWithMtime(a.meta.id);
    expect(after.mtimeMs).toBe(before.mtimeMs);
  });
});

describe('BulkRunContext.onItemDone 回调契约（实现决策 1：第 4 参 status）', () => {
  it('每条判定后按序调用：done/total/currentItem/status 四参', async () => {
    const a = await createNote('笔记 A', ['工作']);
    const b = await createNote('笔记 B');
    const calls: Array<[number, number, string | undefined, string | undefined]> = [];
    const ctx: BulkRunContext = {
      signal: new AbortController().signal,
      onItemDone: (done, total, currentItem, status) => {
        calls.push([done, total, currentItem, status]);
      }
    };
    const outcome = await bulk.tag([a.meta.id, b.meta.id], ['工作'], 'add', ctx);
    expect(outcome.successCount).toBe(1);
    expect(outcome.skipCount).toBe(1);
    // a 已有「工作」→ skip；b 无标签 → success；currentItem 为笔记标题
    expect(calls).toEqual([
      [1, 2, '笔记 A', 'skip'],
      [2, 2, '笔记 B', 'success']
    ]);
  });
});

describe('BulkService.restore（批量还原）', () => {
  it('正常还原回 notes/ 且索引重建', async () => {
    const note = await createNote('待还原笔记');
    await env.notes.delete(note.meta.id);
    expect(await env.vault.listTrashFiles()).toHaveLength(1);
    indexed.length = 0;
    const outcome = await bulk.restore([note.meta.id], plainCtx());
    expect(outcome.successCount).toBe(1);
    expect(outcome.failCount).toBe(0);
    expect(await env.vault.listNoteFiles()).toHaveLength(1);
    expect(await env.vault.listTrashFiles()).toHaveLength(0);
    expect(indexed).toContain(note.meta.id);
  });

  it('活跃区同 id 冲突 → 跳过并报告（不覆盖）', async () => {
    const note = await createNote('回收站笔记');
    await env.notes.delete(note.meta.id);
    // 构造冲突：手工把同 id 文件放回活跃区（模拟外部写入）
    const raw = await fsp.readFile(join(env.root, '.trash', `${note.meta.id}.md`), 'utf8');
    await fsp.writeFile(join(env.root, 'notes', `${note.meta.id}.md`), raw, 'utf8');
    const outcome = await bulk.restore([note.meta.id], plainCtx());
    expect(outcome.skipCount).toBe(1);
    expect(outcome.successCount).toBe(0);
    expect(outcome.issues[0].message).toContain('笔记已存在');
    // 活跃区文件未被覆盖（仍在），回收站条目也未被移走
    expect(await fileExists(join(env.root, 'notes', `${note.meta.id}.md`))).toBe(true);
    expect(await fileExists(join(env.root, '.trash', `${note.meta.id}.md`))).toBe(true);
  });

  it('「回收站内不存在」计失败（异常情况，如并发清空）', async () => {
    const ghost = randomUUID();
    const outcome = await bulk.restore([ghost], plainCtx());
    expect(outcome.failCount).toBe(1);
    expect(outcome.issues[0].message).toContain('回收站内不存在');
  });

  it('混合场景：2 条可还原 + 1 条冲突 → 2 成功 1 跳过', async () => {
    const ok1 = await createNote('可还原 1');
    const ok2 = await createNote('可还原 2');
    const conflict = await createNote('冲突条目');
    await env.notes.delete(ok1.meta.id);
    await env.notes.delete(ok2.meta.id);
    await env.notes.delete(conflict.meta.id);
    const raw = await fsp.readFile(join(env.root, '.trash', `${conflict.meta.id}.md`), 'utf8');
    await fsp.writeFile(join(env.root, 'notes', `${conflict.meta.id}.md`), raw, 'utf8');
    const outcome = await bulk.restore([ok1.meta.id, ok2.meta.id, conflict.meta.id], plainCtx());
    expect(outcome.successCount).toBe(2);
    expect(outcome.skipCount).toBe(1);
    expect(outcome.failCount).toBe(0);
  });

  it('非法 id 形态（非 UUID，IPC 载荷不可信防御）→ 该条 fail，不影响其余', async () => {
    const ok = await createNote('可还原');
    await env.notes.delete(ok.meta.id);
    const outcome = await bulk.restore([ok.meta.id, 'not-a-uuid', ''], plainCtx());
    expect(outcome.successCount).toBe(1);
    expect(outcome.failCount).toBe(2);
    const badIssues = outcome.issues.filter((i) => i.message.includes('非法的笔记 id'));
    expect(badIssues).toHaveLength(2);
    // 合法条目照常还原（活跃区 1 条）
    expect(await env.vault.listNoteFiles()).toHaveLength(1);
  });
});

describe('BulkService.trashCounts（回收站计数）', () => {
  it('笔记数 + .trash/media/ 递归媒体数（含子目录、跳过 .tmp）', async () => {
    const a = await createNote('回收 1');
    const b = await createNote('回收 2');
    await env.notes.delete(a.meta.id);
    await env.notes.delete(b.meta.id);
    // 媒体：根级 1 个 + 子目录 2 个 + .tmp 1 个（跳过）
    await fsp.writeFile(join(env.vault.trashMediaDir(), 'orphan-1.png'), 'x');
    await fsp.mkdir(join(env.vault.trashMediaDir(), 'images'), { recursive: true });
    await fsp.writeFile(join(env.vault.trashMediaDir(), 'images', 'orphan-2.png'), 'x');
    await fsp.writeFile(join(env.vault.trashMediaDir(), 'images', 'orphan-3.png'), 'x');
    await fsp.writeFile(join(env.vault.trashMediaDir(), 'leftover.tmp'), 'x');
    const counts = await bulk.trashCounts();
    expect(counts.noteCount).toBe(2);
    expect(counts.mediaCount).toBe(3);
  });

  it('空回收站 → 0/0', async () => {
    const counts = await bulk.trashCounts();
    expect(counts).toEqual({ noteCount: 0, mediaCount: 0 });
  });
});