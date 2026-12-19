/**
 * VaultService 单元测试：目录结构初始化、id/路径校验、resolveSafe 越界防护。
 * 依据：设计 Part B 第 8 节目录结构约定 + 安全约定。
 */
import { describe, it, expect, afterEach } from 'vitest';
import { access, mkdir, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { VaultService } from '../vault';
import { ValidationError } from '../safe-fs';
import { createTestEnv, type TestEnv } from './fixtures';

let env: TestEnv | null = null;

afterEach(async () => {
  if (env) {
    await env.cleanup();
    env = null;
  }
});

async function dirExists(p: string): Promise<boolean> {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

describe('VaultService.init（目录结构）', () => {
  it('创建 notes/ media/images/ media/videos/ media/audio/ .kbmeta/ .trash/ .trash/media/ 结构', async () => {
    env = await createTestEnv();
    const root = env.root;
    expect(await dirExists(join(root, 'notes'))).toBe(true);
    expect(await dirExists(join(root, 'media', 'images'))).toBe(true);
    expect(await dirExists(join(root, 'media', 'videos'))).toBe(true);
    expect(await dirExists(join(root, 'media', 'audio'))).toBe(true);
    expect(await dirExists(join(root, '.kbmeta'))).toBe(true);
    expect(await dirExists(join(root, '.trash'))).toBe(true);
    expect(await dirExists(join(root, '.trash', 'media'))).toBe(true);
  });

  it('init 幂等（重复调用不报错）', async () => {
    env = await createTestEnv();
    await expect(env.vault.init()).resolves.toBeUndefined();
  });

  it('根目录为空抛 ValidationError', () => {
    expect(() => new VaultService('   ')).toThrow(ValidationError);
  });
});

describe('VaultService 笔记 id / 路径', () => {
  it('noteRelPath 生成 POSIX 相对路径', async () => {
    env = await createTestEnv();
    const id = randomUUID();
    expect(env.vault.noteRelPath(id)).toBe(`notes/${id}.md`);
  });

  it('assertNoteId 拒绝非 UUID', async () => {
    const e = (env = await createTestEnv());
    expect(() => e.vault.assertNoteId('../../etc/passwd')).toThrow(ValidationError);
    expect(() => e.vault.assertNoteId('not-a-uuid')).toThrow(ValidationError);
    expect(() => e.vault.assertNoteId(randomUUID())).not.toThrow();
  });

  it('noteIdFromFileName 提取文件名中的 id', async () => {
    env = await createTestEnv();
    const id = randomUUID();
    expect(env.vault.noteIdFromFileName(`${id}.md`)).toBe(id);
  });

  it('validateRelPath 对合法/非法路径返回布尔', async () => {
    env = await createTestEnv();
    expect(env.vault.validateRelPath('notes/a.md')).toBe(true);
    expect(env.vault.validateRelPath('../escape.md')).toBe(false);
    expect(env.vault.validateRelPath('C:\\Windows')).toBe(false);
  });
});

describe('VaultService.resolveSafe（越界防护）', () => {
  it('合法相对路径解析为根目录内绝对路径', async () => {
    env = await createTestEnv();
    const abs = env.vault.resolveSafe('notes/a.md');
    expect(abs.startsWith(env.vault.getRootDir())).toBe(true);
    expect(abs.endsWith(join('notes', 'a.md'))).toBe(true);
  });

  it('拒绝 .. 穿越', async () => {
    const e = (env = await createTestEnv());
    expect(() => e.vault.resolveSafe('../../outside.md')).toThrow();
  });

  it('listNoteFiles 只列 .md、POSIX 相对路径、按名排序；notes 不存在时返回空', async () => {
    env = await createTestEnv();
    const id2 = randomUUID();
    await writeFile(join(env.root, 'notes', `${id2}.md`), 'x');
    await writeFile(join(env.root, 'notes', 'readme.txt'), 'x');
    await mkdir(join(env.root, 'notes', 'sub'), { recursive: true });
    const files = await env.vault.listNoteFiles();
    expect(files).toEqual([`notes/${id2}.md`]);

    // notes 目录不存在 → 空数组（空库容错）
    const empty = new VaultService(join(env.root, 'nonexistent-vault'));
    expect(await empty.listNoteFiles()).toEqual([]);
  });
});

describe('VaultService 媒体相对路径（POSIX，设计 C5）', () => {
  it('imageRelPath / videoRelPath / audioRelPath 按 fixed 布局生成', async () => {
    env = await createTestEnv();
    const id = randomUUID();
    expect(env.vault.imageRelPath(id, 0, 'png')).toBe(`media/images/${id}-0.png`);
    expect(env.vault.videoRelPath(id, 2, 'mp4')).toBe(`media/videos/${id}-2.mp4`);
    expect(env.vault.audioRelPath(id, 1, 'mp3')).toBe(`media/audio/${id}-1.mp3`);
  });

  it('flat 布局下媒体路径为 media/ 平铺', async () => {
    const root = join(process.cwd(), '.qa-flat-not-used');
    const vault = new VaultService(root, { mediaLayout: 'flat' });
    const id = randomUUID();
    expect(vault.imageRelPath(id, 0, 'png')).toBe(`media/${id}-0.png`);
    expect(vault.videoDir().endsWith(join('media'))).toBe(true);
  });
});