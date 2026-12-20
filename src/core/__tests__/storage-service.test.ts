/**
 * StorageService 测试：存储体检报告、孤儿媒体清理、回收站清空。
 * 依据：0.5.0 存储体检功能设计（三目录字节数 + 笔记/回收站计数 + 孤儿清单）。
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { promises as fsp } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { StorageService } from '../storage-service';
import { VaultService } from '../vault';
import type { Note } from '../../shared/types';
import { createTestEnv, type TestEnv } from './fixtures';

let env: TestEnv;
let storage: StorageService;

beforeEach(async () => {
  env = await createTestEnv();
  storage = env.storage;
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

/** 新建一条正文为 body 的活跃笔记（经 NoteService 落盘，与真实写入路径一致） */
async function createNote(body: string): Promise<Note> {
  return env.notes.create(draftNote({ body }));
}

/** 当前孤儿媒体的相对路径列表（便于断言） */
async function orphanPaths(): Promise<string[]> {
  const report = await storage.inspect();
  return report.orphans.map((o) => o.relPath);
}

describe('StorageService.inspect（存储体检）', () => {
  it('返回三目录字节数 + 笔记/回收站计数', async () => {
    await createNote('笔记1');
    await createNote('笔记2');

    const report = await storage.inspect();
    expect(report.dirSizes.notes).toBeGreaterThan(0);
    expect(report.dirSizes.media).toBe(0); // 空媒体目录
    expect(report.dirSizes.trash).toBe(0); // 空回收站
    expect(report.totalBytes).toBe(report.dirSizes.notes);
    expect(report.noteCount).toBe(2);
    expect(report.trashCount).toBe(0);
    expect(report.orphans).toEqual([]);
  });

  it('媒体目录字节数递归汇总（跳过 .tmp）', async () => {
    await fsp.writeFile(`${env.vault.imageDir()}/test.png`, 'test');
    await fsp.writeFile(`${env.vault.imageDir()}/test.tmp`, 'temp');

    const report = await storage.inspect();
    // .tmp 文件被跳过，只计入 test.png（'test' 为 4 字节）
    expect(report.dirSizes.media).toBe(4);
    expect(report.totalBytes).toBe(
      report.dirSizes.notes + report.dirSizes.media + report.dirSizes.trash
    );
  });

  it('孤儿媒体检测：未被引用的媒体文件', async () => {
    await createNote('![图](media/images/ref.png)');
    await fsp.writeFile(`${env.vault.imageDir()}/ref.png`, 'ref');
    await fsp.writeFile(`${env.vault.imageDir()}/orphan.png`, 'orphan');

    const report = await storage.inspect();
    // 'orphan' 为 6 字节
    expect(report.orphans).toEqual([{ relPath: 'media/images/orphan.png', size: 6 }]);
  });

  it('孤儿扫描覆盖 images / videos / audio 三个子目录，Markdown 与 HTML 写法的引用均被识别', async () => {
    await createNote(
      '![图](media/images/i.png)\n\n<video controls src="media/videos/v.mp4"></video>\n\n![](media/audio/a.mp3)'
    );
    await fsp.writeFile(`${env.vault.imageDir()}/i.png`, 'i');
    await fsp.writeFile(`${env.vault.videoDir()}/v.mp4`, 'vv');
    await fsp.writeFile(`${env.vault.audioDir()}/a.mp3`, 'aaa');
    await fsp.writeFile(`${env.vault.imageDir()}/i-orphan.png`, 'io');
    await fsp.writeFile(`${env.vault.videoDir()}/v-orphan.mp4`, 'vo');
    await fsp.writeFile(`${env.vault.audioDir()}/a-orphan.mp3`, 'ao');

    expect((await orphanPaths()).sort()).toEqual([
      'media/audio/a-orphan.mp3',
      'media/images/i-orphan.png',
      'media/videos/v-orphan.mp4'
    ]);
  });

  it('引用路径后紧跟中文标点/正文时不误判为孤儿', async () => {
    await createNote(
      '见 ![图](media/images/cjk.png)，如图所示；另见 ![图](media/images/dot.png)。'
    );
    await fsp.writeFile(`${env.vault.imageDir()}/cjk.png`, 'cjk');
    await fsp.writeFile(`${env.vault.imageDir()}/dot.png`, 'dot');
    await fsp.writeFile(`${env.vault.imageDir()}/orphan.png`, 'orphan');

    expect(await orphanPaths()).toEqual(['media/images/orphan.png']);
  });

  it('非 ASCII 文件名（中文）被引用时不误判为孤儿', async () => {
    await createNote('![封面](media/images/封面图.png)');
    await fsp.writeFile(`${env.vault.imageDir()}/封面图.png`, 'cover');
    await fsp.writeFile(`${env.vault.imageDir()}/孤儿.png`, 'orphan');

    expect(await orphanPaths()).toEqual(['media/images/孤儿.png']);
  });

  it('仅文件名前缀相同不算引用（a.png 不被 a.pngx 掩护）', async () => {
    await createNote('![](media/images/a.pngx)');
    await fsp.writeFile(`${env.vault.imageDir()}/a.png`, 'a');

    expect(await orphanPaths()).toEqual(['media/images/a.png']);
  });

  it('回收站内笔记的引用仍然有效（还原后媒体不丢）', async () => {
    const note = await createNote('![](media/images/kept.png)');
    await fsp.writeFile(`${env.vault.imageDir()}/kept.png`, 'kept');
    await env.notes.delete(note.meta.id);

    expect(await orphanPaths()).toEqual([]);
  });

  it('媒体细分 mediaDetail：三 fixed 子目录各自字节（C71）', async () => {
    await fsp.writeFile(`${env.vault.imageDir()}/i.png`, 'iiii');
    await fsp.writeFile(`${env.vault.videoDir()}/v.mp4`, 'vvvvv');
    await fsp.writeFile(`${env.vault.audioDir()}/a.mp3`, 'aaaa');

    const report = await storage.inspect();
    expect(report.mediaDetail).toEqual({ images: 4, videos: 5, audio: 4 });
  });

  it('媒体细分 mediaDetail：fixed 布局恒等——三子目录之和 = dirSizes.media（C71 分解自洽）', async () => {
    await fsp.writeFile(`${env.vault.imageDir()}/i.png`, 'iiii');
    await fsp.writeFile(`${env.vault.videoDir()}/v.mp4`, 'vvvvv');
    await fsp.writeFile(`${env.vault.audioDir()}/a.mp3`, 'aaaa');

    const report = await storage.inspect();
    const detail = report.mediaDetail;
    expect(detail).toBeDefined();
    expect(detail!.images + detail!.videos + detail!.audio).toBe(report.dirSizes.media);
  });

  it('媒体细分 mediaDetail：缺失子目录 = 0（dirBytes 缺失 = 0 口径同款）', async () => {
    await fsp.rm(env.vault.imageDir(), { recursive: true, force: true });
    await fsp.writeFile(`${env.vault.videoDir()}/v.mp4`, 'vvvvv');

    const report = await storage.inspect();
    expect(report.mediaDetail).toEqual({ images: 0, videos: 5, audio: 0 });
  });

  it('媒体细分 mediaDetail：空媒体目录三值 0（全零诚实形态）', async () => {
    const report = await storage.inspect();
    expect(report.mediaDetail).toEqual({ images: 0, videos: 0, audio: 0 });
  });

  it('媒体细分 mediaDetail：flat 布局三值 0（无子目录——诚实口径，C71/UNCLEAR-5）', async () => {
    const flatRoot = await fsp.mkdtemp(join(tmpdir(), 'kb-flat-'));
    try {
      const flatVault = new VaultService(flatRoot, { mediaLayout: 'flat' });
      const flatStorage = new StorageService(flatVault);
      await fsp.mkdir(join(flatRoot, 'media'), { recursive: true });
      await fsp.writeFile(join(flatRoot, 'media', 'x.png'), 'xxxxx');

      const report = await flatStorage.inspect();
      // flat 布局下媒体直落 media/ 根——三 fixed 子目录不存在 → 三值 0；media 合计仍如实
      expect(report.mediaDetail).toEqual({ images: 0, videos: 0, audio: 0 });
      expect(report.dirSizes.media).toBe(5);
    } finally {
      await fsp.rm(flatRoot, { recursive: true, force: true });
    }
  });

  it('媒体细分为只读统计：inspect 前后目录字节零变化零写入（C71 只读断言）', async () => {
    await fsp.writeFile(`${env.vault.imageDir()}/i.png`, 'iiii');
    const before = (await storage.inspect()).dirSizes.media;
    await storage.inspect();
    const after = (await storage.inspect()).dirSizes.media;
    expect(after).toBe(before);
    // 只读：媒体目录文件清单不变（无新增临时/产物文件）
    const entries = await fsp.readdir(env.vault.imageDir());
    expect(entries).toEqual(['i.png']);
  });
});

describe('StorageService.cleanOrphans（孤儿清理）', () => {
  it('孤儿媒体移入 .trash/media/<文件名>，被引用的媒体原地保留', async () => {
    await createNote('![](media/images/ref.png)');
    const imagesDir = env.vault.imageDir();
    await fsp.writeFile(`${imagesDir}/ref.png`, 'ref');
    await fsp.writeFile(`${imagesDir}/orphan.png`, 'orphan');

    const result = await storage.cleanOrphans();
    expect(result.moved).toBe(1);
    expect(await fileExists(`${env.vault.trashMediaDir()}/orphan.png`)).toBe(true);
    expect(await fileExists(`${imagesDir}/orphan.png`)).toBe(false);
    expect(await fileExists(`${imagesDir}/ref.png`)).toBe(true);
    // 清理后体检无孤儿
    expect(await orphanPaths()).toEqual([]);
  });

  it('无孤儿媒体时返回 moved=0', async () => {
    expect(await storage.cleanOrphans()).toEqual({ moved: 0 });
  });

  it('.trash/media/ 缺失（旧版本知识库）时自动补建', async () => {
    await fsp.rm(env.vault.trashMediaDir(), { recursive: true, force: true });
    await fsp.writeFile(`${env.vault.imageDir()}/orphan.png`, 'orphan');

    expect(await storage.cleanOrphans()).toEqual({ moved: 1 });
    expect(await fileExists(`${env.vault.trashMediaDir()}/orphan.png`)).toBe(true);
  });

  it('回收站内已有同名文件时不覆盖（已回收的文件始终可恢复）', async () => {
    const trashMedia = env.vault.trashMediaDir();
    await fsp.writeFile(`${trashMedia}/orphan.png`, '较早回收');
    await fsp.writeFile(`${env.vault.imageDir()}/orphan.png`, '本次清理');

    expect(await storage.cleanOrphans()).toEqual({ moved: 1 });
    expect(await fsp.readFile(`${trashMedia}/orphan.png`, 'utf8')).toBe('较早回收');
    expect(await fsp.readFile(`${trashMedia}/orphan-1.png`, 'utf8')).toBe('本次清理');
  });
});

describe('StorageService.emptyTrash（清空回收站）', () => {
  it('永久删除 .trash/ 内全部文件（含 .trash/media/），保留目录结构', async () => {
    const trashDir = env.vault.trashDir();
    const trashedNote = `${trashDir}/${randomUUID()}.md`;
    const trashedMedia = `${env.vault.trashMediaDir()}/orphan.png`;
    await fsp.writeFile(trashedNote, '回收站笔记');
    await fsp.writeFile(trashedMedia, '孤儿媒体');

    await storage.emptyTrash();

    expect(await fileExists(trashedNote)).toBe(false);
    expect(await fileExists(trashedMedia)).toBe(false);
    expect(await fileExists(trashDir)).toBe(true);
    expect(await fileExists(env.vault.trashMediaDir())).toBe(true);
  });

  it('清空回收站不影响 notes/ 与 media/ 内的活跃数据', async () => {
    const note = await createNote('![](media/images/active.png)');
    await fsp.writeFile(`${env.vault.imageDir()}/active.png`, 'active');
    await fsp.writeFile(`${env.vault.trashDir()}/${randomUUID()}.md`, '回收站笔记');

    await storage.emptyTrash();

    expect(await fileExists(`${env.vault.notesDir()}/${note.meta.id}.md`)).toBe(true);
    expect(await fileExists(`${env.vault.imageDir()}/active.png`)).toBe(true);
    expect(await orphanPaths()).toEqual([]);
  });

  it('回收站为空时不报错', async () => {
    await expect(storage.emptyTrash()).resolves.toBeUndefined();
  });
});
