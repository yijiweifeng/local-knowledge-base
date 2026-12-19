/**
 * ExportService 集成测试（设计 1.11 测试表）：真实临时知识库 + 独立临时导出目录（os.tmpdir()），测后清理。
 * 覆盖：媒体复制与相对路径可解析、缺失媒体仍导出并记录、同名 (2) 序号与既有目录基准、
 * 取消保留已导出、越界引用被拒、front-matter 往返一致、includeMedia 关闭两态、单篇容错。
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { promises as fsp } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import type { BulkRunContext, Note } from '../../../shared/types';
import { FRONTMATTER_KEYS } from '../../../shared/constants';
import { createTestEnv, type TestEnv } from '../../__tests__/fixtures';
import { FrontmatterCodec } from '../../frontmatter';
import { ExportService } from '../export-service';

let env: TestEnv;
let exportDir: string;
const codec = new FrontmatterCodec();

beforeEach(async () => {
  env = await createTestEnv();
  exportDir = await mkdtemp(join(tmpdir(), 'kb-bulk-export-'));
});

afterEach(async () => {
  await rm(exportDir, { recursive: true, force: true, maxRetries: 3 }).catch(() => undefined);
  await env.cleanup();
});

function makeService(): ExportService {
  return new ExportService(env.vault, env.notes, env.safeFs, codec);
}

async function createNote(title: string, body = ''): Promise<Note> {
  return env.notes.create({
    meta: { id: '', type: 'note', title, tags: [], createdAt: '', updatedAt: '' },
    body,
    relativePath: '',
    absolutePath: undefined
  });
}

/** 在知识库 media/ 下写一个媒体文件（内容可辨识），返回库根相对路径 */
async function writeMedia(rel: string, content: string): Promise<string> {
  const abs = join(env.root, ...rel.split('/'));
  await fsp.mkdir(dirname(abs), { recursive: true });
  await fsp.writeFile(abs, content, 'utf8');
  return rel;
}

function plainCtx(): BulkRunContext {
  return { signal: new AbortController().signal };
}

async function readExportFile(name: string): Promise<string> {
  return fsp.readFile(join(exportDir, name), 'utf8');
}

describe('ExportService.exportNotes（批量导出）', () => {
  it('3 篇含图笔记导出 → md + media/images/ 对应文件、引用相对导出文件可解析', async () => {
    await writeMedia('media/images/a.png', 'png-a');
    await writeMedia('media/images/b.png', 'png-b');
    await writeMedia('media/videos/c.mp4', 'vid-c');
    const n1 = await createNote('图文一', '看图 ![甲](media/images/a.png)');
    const n2 = await createNote('图文二', '![乙](./media/images/b.png)');
    const n3 = await createNote('视频条目', '<video src="media/videos/c.mp4"></video>');
    const outcome = await makeService().exportNotes(
      [n1.meta.id, n2.meta.id, n3.meta.id],
      { dir: exportDir, includeMedia: true },
      plainCtx()
    );
    expect(outcome.successCount).toBe(3);
    expect(outcome.failCount).toBe(0);
    expect(outcome.skipCount).toBe(0); // 导出无跳过语义，恒 0（实现决策 9）
    expect(outcome.cancelled).toBe(false);
    expect(outcome.mediaCopied).toBe(3);
    expect(outcome.mediaMissingNotes).toBe(0);
    // md 落在导出目录根
    expect(await readExportFile('图文一.md')).toContain('![甲](media/images/a.png)');
    expect(await readExportFile('图文二.md')).toContain('![乙](media/images/b.png)');
    expect(await readExportFile('视频条目.md')).toContain('<video src="media/videos/c.mp4"></video>');
    // 媒体按原相对结构复制，内容一致；相对导出文件位置的引用可解析
    expect(await fsp.readFile(join(exportDir, 'media', 'images', 'a.png'), 'utf8')).toBe('png-a');
    expect(await fsp.readFile(join(exportDir, 'media', 'images', 'b.png'), 'utf8')).toBe('png-b');
    expect(await fsp.readFile(join(exportDir, 'media', 'videos', 'c.mp4'), 'utf8')).toBe('vid-c');
    for (const rel of ['media/images/a.png', 'media/images/b.png', 'media/videos/c.mp4']) {
      await expect(fsp.access(join(exportDir, ...rel.split('/')))).resolves.toBeUndefined();
    }
  });

  it('缺失媒体 → 该篇仍导出、引用保留、计入 mediaMissingNotes，不中断其余', async () => {
    await writeMedia('media/images/real.png', 'real');
    const missing = await createNote('缺图笔记', '![缺](./media/images/ghost.png) ![真](media/images/real.png)');
    const normal = await createNote('正常笔记', '无引用');
    const outcome = await makeService().exportNotes(
      [missing.meta.id, normal.meta.id],
      { dir: exportDir, includeMedia: true },
      plainCtx()
    );
    expect(outcome.successCount).toBe(2);
    expect(outcome.failCount).toBe(0);
    expect(outcome.mediaMissingNotes).toBe(1);
    expect(outcome.mediaCopied).toBe(1); // 仅 real.png 被复制
    // 缺失引用保留（归一后仍在正文，未被删除或替换为占位），该篇照常导出
    const content = await readExportFile('缺图笔记.md');
    expect(content).toContain('![缺](media/images/ghost.png)');
    expect(content).toContain('![真](media/images/real.png)');
    expect(await fsp.readFile(join(exportDir, 'media', 'images', 'real.png'), 'utf8')).toBe('real');
  });

  it('同名文件追加 (2) 序号；导出目录既有文件名参与比对', async () => {
    // 导出目录已有「同名笔记.md」（既有基准）
    await fsp.writeFile(join(exportDir, '同名笔记.md'), '既有内容', 'utf8');
    const n1 = await createNote('同名笔记', '第一篇');
    const n2 = await createNote('同名笔记', '第二篇');
    const outcome = await makeService().exportNotes([n1.meta.id, n2.meta.id], { dir: exportDir, includeMedia: true }, plainCtx());
    expect(outcome.successCount).toBe(2);
    // 既有「同名笔记.md」不覆盖；两篇导出为 (2)、(3)（同批次规划名参与比对）
    expect(await readExportFile('同名笔记.md')).toBe('既有内容');
    const second = await readExportFile('同名笔记 (2).md');
    const third = await readExportFile('同名笔记 (3).md');
    expect(second).toContain('第一篇');
    expect(third).toContain('第二篇');
  });

  it('大小写不敏感：既有 Foo.md 时导出 foo 标题 → Foo (2).md', async () => {
    await fsp.writeFile(join(exportDir, 'Foo.md'), 'x', 'utf8');
    const n = await createNote('foo', 'y');
    await makeService().exportNotes([n.meta.id], { dir: exportDir, includeMedia: true }, plainCtx());
    expect(await readExportFile('Foo.md')).toBe('x');
    expect(await readExportFile('foo (2).md')).toContain('y');
  });

  it('取消 → 已导出文件保留、终态计数一致', async () => {
    const notes: Note[] = [];
    for (let i = 0; i < 5; i += 1) {
      notes.push(await createNote(`导出笔记 ${i}`, `正文 ${i}`));
    }
    const controller = new AbortController();
    const ctx: BulkRunContext = {
      signal: controller.signal,
      onItemDone: (done: number): void => {
        if (done >= 2) controller.abort();
      }
    };
    const outcome = await makeService().exportNotes(notes.map((n) => n.meta.id), { dir: exportDir, includeMedia: true }, ctx);
    expect(outcome.cancelled).toBe(true);
    expect(outcome.successCount).toBe(2);
    expect(outcome.doneCount).toBe(2);
    // 已导出 2 篇保留，其余未导出
    const entries = await fsp.readdir(exportDir);
    const files = entries.filter((f) => f.endsWith('.md'));
    expect(files).toHaveLength(2);
    expect(files).toContain('导出笔记 0.md');
    expect(files).toContain('导出笔记 1.md');
    // 原子写无半写文件：取消后导出目录无 *.tmp 残留（T02 完成判定 2）
    expect(entries.filter((f) => f.endsWith('.tmp'))).toHaveLength(0);
  });

  it('导出目录外越界引用被拒（resolveSafe），该篇失败不中断其余', async () => {
    const evil = await createNote('越界笔记', '![x](media/../../secret.png)');
    const normal = await createNote('正常笔记', '普通正文');
    const outcome = await makeService().exportNotes([evil.meta.id, normal.meta.id], { dir: exportDir, includeMedia: true }, plainCtx());
    expect(outcome.failCount).toBe(1);
    expect(outcome.successCount).toBe(1);
    expect(outcome.issues[0].id).toBe(evil.meta.id);
    expect(outcome.issues[0].message).toContain('路径穿越被拒绝');
    // 越界篇未落盘，正常篇照常导出
    expect((await fsp.readdir(exportDir)).filter((f) => f.endsWith('.md'))).toEqual(['正常笔记.md']);
  });

  it('front-matter 往返与原文件一致（应用写入口径，键序固定）', async () => {
    const note = await createNote('往返笔记', '正文内容\n第二行');
    const originalRaw = await fsp.readFile(join(env.root, 'notes', `${note.meta.id}.md`), 'utf8');
    await makeService().exportNotes([note.meta.id], { dir: exportDir, includeMedia: false }, plainCtx());
    const exportedRaw = await readExportFile('往返笔记.md');
    // 应用写入口径：导出内容与应用落盘逐字一致（无媒体改写时）
    expect(exportedRaw).toBe(originalRaw);
    const parsed = codec.parseFull(exportedRaw);
    expect(parsed.meta.id).toBe(note.meta.id);
    expect(parsed.meta.title).toBe('往返笔记');
    // 键序与 FRONTMATTER_KEYS 一致
    const keyLines = exportedRaw.split('---')[1].split('\n').filter((l) => l.includes(':'));
    const keys = keyLines.map((l) => l.slice(0, l.indexOf(':')));
    expect(keys).toEqual(FRONTMATTER_KEYS.filter((k) => keys.includes(k)));
  });

  it('includeMedia=false：不复制媒体、引用一律保持原样（连归一也不做）', async () => {
    await writeMedia('media/images/a.png', 'png-a');
    const note = await createNote('无媒体笔记', '![a](./media/images/a.png) 与 [b](/media/images/a.png)');
    const outcome = await makeService().exportNotes([note.meta.id], { dir: exportDir, includeMedia: false }, plainCtx());
    expect(outcome.successCount).toBe(1);
    expect(outcome.mediaCopied).toBe(0);
    const content = await readExportFile('无媒体笔记.md');
    expect(content).toContain('![a](./media/images/a.png)');
    expect(content).toContain('[b](/media/images/a.png)');
    // 导出目录无 media/ 复制产物
    await expect(fsp.access(join(exportDir, 'media'))).rejects.toThrow();
  });

  it('同批次共用媒体只复制一次（目标已存在跳过）', async () => {
    await writeMedia('media/images/shared.png', 'shared');
    const n1 = await createNote('共用一', '![s](media/images/shared.png)');
    const n2 = await createNote('共用二', '![s](media/images/shared.png)');
    const outcome = await makeService().exportNotes([n1.meta.id, n2.meta.id], { dir: exportDir, includeMedia: true }, plainCtx());
    expect(outcome.mediaCopied).toBe(1);
    expect(outcome.successCount).toBe(2);
    expect(await fsp.readFile(join(exportDir, 'media', 'images', 'shared.png'), 'utf8')).toBe('shared');
  });

  it('笔记不存在 → 该篇 fail（中文原因），其余照常', async () => {
    const good = await createNote('正常笔记', 'x');
    const outcome = await makeService().exportNotes([randomGhostId(), good.meta.id], { dir: exportDir, includeMedia: true }, plainCtx());
    expect(outcome.failCount).toBe(1);
    expect(outcome.successCount).toBe(1);
    expect(outcome.issues[0].message).toContain('笔记不存在');
  });

  it('导出目录不存在时按需创建（dialog createDirectory 之外的兜底）', async () => {
    const subDir = join(exportDir, 'nested', 'target');
    const note = await createNote('子目录笔记', 'x');
    const outcome = await makeService().exportNotes([note.meta.id], { dir: subDir, includeMedia: true }, plainCtx());
    expect(outcome.successCount).toBe(1);
    expect(await fsp.readFile(join(subDir, '子目录笔记.md'), 'utf8')).toContain('子目录笔记');
  });

  it('空目录参数 → 校验错误', async () => {
    const note = await createNote('x');
    await expect(
      makeService().exportNotes([note.meta.id], { dir: '   ', includeMedia: true }, plainCtx())
    ).rejects.toThrow('导出目录不能为空');
  });

});

function randomGhostId(): string {
  // 合法 UUID 形态但不存在（与 vault.assertNoteId 兼容，走 NotFoundError 路径）
  return '00000000-0000-4000-8000-000000000000';
}