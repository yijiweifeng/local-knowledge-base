/**
 * MediaService 集成测试：图片本地化（魔数探测/命名）、视频复制/引用两种模式。
 * 依据：PRD P0「视频保存两种模式」「图片自动本地化」；设计 C5、4.6 流程。
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { createTestEnv, type TestEnv } from './fixtures';
import { ValidationError } from '../safe-fs';

let env: TestEnv;
let scratch: string;
let noteId: string;
let noteRel: string;

/** 最小合法 PNG 头（魔数 + 足够长度） */
const PNG_BUF = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4, 5, 6, 7, 8]);
/** 最小 JPEG 头 */
const JPG_BUF = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);
/** GIF 头 */
const GIF_BUF = Buffer.from([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 1, 2]);

beforeEach(async () => {
  env = await createTestEnv();
  scratch = await mkdtemp(join(tmpdir(), 'kb-media-src-'));
  noteId = randomUUID();
  noteRel = `notes/${noteId}.md`;
});

afterEach(async () => {
  const { rm } = await import('node:fs/promises');
  await env.cleanup();
  await rm(scratch, { recursive: true, force: true });
});

describe('MediaService.saveImage（图片本地化）', () => {
  it('PNG 魔数探测扩展名，按笔记命名落盘 media/images/', async () => {
    const rel = await env.media.saveImage(noteRel, PNG_BUF);
    expect(rel).toBe(`media/images/${noteId}-0.png`);
    const abs = join(env.root, 'media', 'images', `${noteId}-0.png`);
    const data = await readFile(abs);
    expect([...data]).toEqual([...PNG_BUF]);
  });

  it('多张图片序号递增，不覆盖', async () => {
    const rel0 = await env.media.saveImage(noteRel, PNG_BUF);
    const rel1 = await env.media.saveImage(noteRel, JPG_BUF);
    const rel2 = await env.media.saveImage(noteRel, GIF_BUF);
    expect(rel0).toBe(`media/images/${noteId}-0.png`);
    expect(rel1).toBe(`media/images/${noteId}-1.jpg`);
    expect(rel2).toBe(`media/images/${noteId}-2.gif`);
  });

  it('显式扩展名优先于魔数探测', async () => {
    const rel = await env.media.saveImage(noteRel, PNG_BUF, 'jpeg');
    expect(rel).toBe(`media/images/${noteId}-0.jpeg`);
  });

  it('无法识别的图片（无魔数且无扩展名）抛 ValidationError', async () => {
    await expect(env.media.saveImage(noteRel, Buffer.from('not an image'))).rejects.toThrow(ValidationError);
  });

  it('空 buffer 抛 ValidationError', async () => {
    await expect(env.media.saveImage(noteRel, Buffer.alloc(0))).rejects.toThrow(ValidationError);
  });

  it('非法 noteRel 抛 ValidationError', async () => {
    await expect(env.media.saveImage('../evil.md', PNG_BUF)).rejects.toThrow(ValidationError);
    await expect(env.media.saveImage('', PNG_BUF)).rejects.toThrow(ValidationError);
  });
});

describe('MediaService.saveVideoByCopy（复制模式：自包含）', () => {
  it('流式复制到 media/videos/ 且内容一致，返回相对路径', async () => {
    const src = join(scratch, 'demo video.mp4');
    const content = Buffer.from('fake video bytes'.repeat(100));
    await writeFile(src, content);

    const rel = await env.media.saveVideoByCopy(src, noteRel);
    expect(rel).toBe(`media/videos/${noteId}-0.mp4`);
    const copied = await readFile(join(env.root, 'media', 'videos', `${noteId}-0.mp4`));
    expect(copied.equals(content)).toBe(true);
    // 复制模式不残留 tmp 文件
    const { readdir } = await import('node:fs/promises');
    const entries = await readdir(join(env.root, 'media', 'videos'));
    expect(entries.filter((n) => n.endsWith('.tmp'))).toEqual([]);
  });

  it('不支持的视频格式抛 ValidationError', async () => {
    const src = join(scratch, 'doc.txt');
    await writeFile(src, 'x');
    await expect(env.media.saveVideoByCopy(src, noteRel)).rejects.toThrow(/不支持的视频格式/);
  });

  it('源文件不存在抛 ValidationError', async () => {
    await expect(
      env.media.saveVideoByCopy(join(scratch, 'missing.mp4'), noteRel)
    ).rejects.toThrow(ValidationError);
  });
});

describe('MediaService.saveAudioByCopy（音乐条目音频入库）', () => {
  it('复制到 media/audio/ 且内容一致，返回相对路径', async () => {
    const src = join(scratch, 'song.mp3');
    const content = Buffer.from('fake audio bytes'.repeat(100));
    await writeFile(src, content);

    const rel = await env.media.saveAudioByCopy(src, noteRel);
    expect(rel).toBe(`media/audio/${noteId}-0.mp3`);
    const copied = await readFile(join(env.root, 'media', 'audio', `${noteId}-0.mp3`));
    expect(copied.equals(content)).toBe(true);
    // 不残留 tmp 文件
    const { readdir } = await import('node:fs/promises');
    const entries = await readdir(join(env.root, 'media', 'audio'));
    expect(entries.filter((n) => n.endsWith('.tmp'))).toEqual([]);
  });

  it('多次入库序号递增，不覆盖', async () => {
    const a = join(scratch, 'a.mp3');
    const b = join(scratch, 'b.flac');
    await writeFile(a, 'aaa');
    await writeFile(b, 'bbb');
    expect(await env.media.saveAudioByCopy(a, noteRel)).toBe(`media/audio/${noteId}-0.mp3`);
    expect(await env.media.saveAudioByCopy(b, noteRel)).toBe(`media/audio/${noteId}-1.flac`);
  });

  it('不支持的格式（视频文件）抛 ValidationError', async () => {
    const src = join(scratch, 'movie.mp4');
    await writeFile(src, 'x');
    await expect(env.media.saveAudioByCopy(src, noteRel)).rejects.toThrow(/不支持的音频格式/);
  });

  it('源文件不存在抛 ValidationError', async () => {
    await expect(
      env.media.saveAudioByCopy(join(scratch, 'missing.mp3'), noteRel)
    ).rejects.toThrow(ValidationError);
  });
});

describe('MediaService.saveVideoByRef（引用模式：省空间）', () => {
  it('返回 file:// 引用，不复制文件', async () => {
    const src = join(scratch, 'ref.mp4');
    await writeFile(src, 'x');
    const ref = await env.media.saveVideoByRef(src);
    expect(ref.startsWith('file:///')).toBe(true);
    // 引用模式不产生媒体目录文件
    const { readdir } = await import('node:fs/promises');
    const entries = await readdir(join(env.root, 'media', 'videos'));
    expect(entries).toEqual([]);
  });

  it('源文件不存在抛 ValidationError', async () => {
    await expect(env.media.saveVideoByRef(join(scratch, 'missing.mp4'))).rejects.toThrow(ValidationError);
  });
});
describe('MediaService 复制模式取消（signal）', () => {
  /** 写一个大媒体源文件（复制耗时足以在途中取消） */
  async function bigSource(name: string, mb = 2): Promise<string> {
    const src = join(scratch, name);
    const buf = Buffer.alloc(mb * 1024 * 1024, 0x61);
    await writeFile(src, buf);
    return src;
  }

  /** 轮询等待 media 子目录下出现 tmp 文件（复制进行中）；超时抛错 */
  async function waitTmpFile(dir: string, timeoutMs = 3_000): Promise<string> {
    const { readdir } = await import('node:fs/promises');
    const deadline = Date.now() + timeoutMs;
    for (;;) {
      const entries = await readdir(join(env.root, 'media', dir));
      const tmp = entries.find((f) => f.includes('.tmp'));
      if (tmp) return tmp;
      if (Date.now() > deadline) throw new Error(`等待 tmp 文件出现超时（${dir}）`);
      await new Promise((r) => setTimeout(r, 2));
    }
  }

  it('视频复制进行中取消：抛「已取消」，半截 tmp 被清理，不产生成品', async () => {
    const src = await bigSource('cancel.mp4', 32);
    const ctrl = new AbortController();
    const task = env.media.saveVideoByCopy(src, noteRel, { signal: ctrl.signal });
    // 确定性时机：等 tmp 文件出现（复制确实在途中）再取消
    await waitTmpFile('videos');
    ctrl.abort();
    await expect(task).rejects.toMatchObject({ message: '已取消', code: 'VALIDATION' });
    const { readdir } = await import('node:fs/promises');
    const videos = await readdir(join(env.root, 'media', 'videos'));
    expect(videos).toEqual([]);
  });

  it('音频复制开始前已取消：立即抛「已取消」，不产生成品', async () => {
    const src = await bigSource('cancel.mp3');
    const ctrl = new AbortController();
    ctrl.abort();
    await expect(env.media.saveAudioByCopy(src, noteRel, { signal: ctrl.signal })).rejects.toMatchObject({
      message: '已取消',
      code: 'VALIDATION'
    });
    const { readdir } = await import('node:fs/promises');
    const audio = await readdir(join(env.root, 'media', 'audio'));
    expect(audio).toEqual([]);
  });

  it('未取消时复制行为不变（向后兼容，可选参数缺省）', async () => {
    const src = await bigSource('plain.mp4');
    const rel = await env.media.saveVideoByCopy(src, noteRel);
    expect(rel).toBe(`media/videos/${noteId}-0.mp4`);
  });

  it('复制正常完成后再取消：成品保留（操作已成功）', async () => {
    const src = await bigSource('done.mp4');
    const ctrl = new AbortController();
    const rel = await env.media.saveVideoByCopy(src, noteRel, { signal: ctrl.signal });
    ctrl.abort(); // 完成后的取消不影响已落盘成品
    const { readFile } = await import('node:fs/promises');
    const data = await readFile(join(env.root, rel.replace(/\//g, String.fromCharCode(92))));
    expect(data.length).toBe(2 * 1024 * 1024);
  });
});

// ---- 0.14.0 批次 3 C59 增量（设计 1.11/D4）：bytes 模式保存函数——白名单校验中文/命名
// nextIndex 序号/目录落盘/空 buffer ValidationError/非目标文件零触碰；白名单迁 shared/constants
// 后既有断言零改动（export const 别名再导出保 0.11.0 契约形态）----

describe('MediaService.saveVideoBytes / saveAudioBytes（0.14.0 批次 3 C59 bytes 模式）', () => {
  it('视频 bytes 落盘 media/videos/：命名 <noteId>-<i>.mp4 + 字节一致 + 序号递增不覆盖', async () => {
    const content = Buffer.from('fake video bytes'.repeat(50));
    const rel0 = await env.media.saveVideoBytes(noteRel, content, 'demo.mp4');
    expect(rel0).toBe(`media/videos/${noteId}-0.mp4`);
    const data = await readFile(join(env.root, 'media', 'videos', `${noteId}-0.mp4`));
    expect(data.equals(content)).toBe(true);
    // 序号递增：第二次落盘 -1（nextIndex 口径镜像路径式函数）
    const rel1 = await env.media.saveVideoBytes(noteRel, content, 'demo2.mp4');
    expect(rel1).toBe(`media/videos/${noteId}-1.mp4`);
    // 无 tmp 残留（writeBufferAtomic tmp+rename 纪律）
    const { readdir } = await import('node:fs/promises');
    const entries = await readdir(join(env.root, 'media', 'videos'));
    expect(entries.filter((n) => n.endsWith('.tmp'))).toEqual([]);
  });

  it('大写扩展名 .MP4/.WAV 命中白名单（extname toLowerCase 口径——大小写不敏感）', async () => {
    const rel = await env.media.saveVideoBytes(noteRel, Buffer.from('x'), 'CLIP.MP4');
    expect(rel).toBe(`media/videos/${noteId}-0.mp4`); // 落盘扩展名小写归一
    const relA = await env.media.saveAudioBytes(noteRel, Buffer.from('y'), 'SOUND.WAV');
    expect(relA).toBe(`media/audio/${noteId}-0.wav`);
  });

  it('白名单校验中文（视频 .txt / 音频 .mp4 交叉拒绝——同文案口径镜像路径式函数）', async () => {
    await expect(env.media.saveVideoBytes(noteRel, Buffer.from('x'), 'doc.txt'))
      .rejects.toThrow(/不支持的视频格式/);
    await expect(env.media.saveVideoBytes(noteRel, Buffer.from('x'), 'noext'))
      .rejects.toThrow(/不支持的视频格式/);
    await expect(env.media.saveAudioBytes(noteRel, Buffer.from('x'), 'movie.mp4'))
      .rejects.toThrow(/不支持的音频格式/);
  });

  it('空 buffer ValidationError（视频/音频内容为空——saveImage 同款口径）', async () => {
    await expect(env.media.saveVideoBytes(noteRel, Buffer.alloc(0), 'demo.mp4'))
      .rejects.toThrow(ValidationError);
    await expect(env.media.saveVideoBytes(noteRel, Buffer.alloc(0), 'demo.mp4'))
      .rejects.toThrow(/视频内容为空/);
    await expect(env.media.saveAudioBytes(noteRel, Buffer.alloc(0), 'demo.mp3'))
      .rejects.toThrow(/音频内容为空/);
  });

  it('非法 noteRel ValidationError（safeNoteBaseName 口径镜像——saveImage 同款防御）', async () => {
    await expect(env.media.saveVideoBytes('', Buffer.from('x'), 'demo.mp4'))
      .rejects.toThrow(ValidationError);
    await expect(env.media.saveAudioBytes('notes/../evil.mp3', Buffer.from('x'), 'demo.mp3'))
      .rejects.toThrow(ValidationError);
  });

  it('非目标文件零触碰：bytes 落盘前后笔记 .md 与既有媒体目录字节不变', async () => {
    const noteFile = join(env.root, 'notes', `${noteId}.md`);
    // 预置笔记文件与既有图片（对照物）
    const { mkdir, writeFile: wf } = await import('node:fs/promises');
    await mkdir(join(env.root, 'notes'), { recursive: true });
    await wf(noteFile, '# 既有笔记\n正文', 'utf8');
    await env.media.saveImage(noteRel, PNG_BUF);
    const { createHash } = await import('node:crypto');
    const hashOf = async (p: string): Promise<string> =>
      createHash('sha256').update(await readFile(p)).digest('hex');
    const noteBefore = await hashOf(noteFile);
    const imgBefore = await hashOf(join(env.root, 'media', 'images', `${noteId}-0.png`));
    // bytes 落盘视频与音频
    await env.media.saveVideoBytes(noteRel, Buffer.from('video bytes'), 'demo.mp4');
    await env.media.saveAudioBytes(noteRel, Buffer.from('audio bytes'), 'demo.mp3');
    // 非目标文件不变（仅新增 videos/audio 目录文件）
    expect(await hashOf(noteFile)).toBe(noteBefore);
    expect(await hashOf(join(env.root, 'media', 'images', `${noteId}-0.png`))).toBe(imgBefore);
    // 目标产物存在
    const { stat } = await import('node:fs/promises');
    await stat(join(env.root, 'media', 'videos', `${noteId}-0.mp4`));
    await stat(join(env.root, 'media', 'audio', `${noteId}-0.mp3`));
  });
});
