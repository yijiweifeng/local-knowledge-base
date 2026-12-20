/**
 * MediaService：图片本地化、视频「复制/引用」两种保存模式。
 * 图片按归属笔记命名（<noteId>-<n>.<ext>）避免冲突；
 * 视频大文件用流式复制（设计 C5 / 依赖选型说明）。
 */
import { createReadStream, createWriteStream, promises as fsp } from 'node:fs';
import { basename, extname } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { pathToFileURL } from 'node:url';
import { CANCELLED_MESSAGE } from '../shared/cancel';
import { AUDIO_EXTS as SHARED_AUDIO_EXTS, VIDEO_EXTS as SHARED_VIDEO_EXTS } from '../shared/constants';
import { CoreError, SafeFs, ValidationError } from './safe-fs';
import { VaultService } from './vault';

/** 流式复制的可选项 */
export interface CopyOptions {
  /** 取消信号：触发后复制立即中止，删除半截临时文件并以「已取消」抛出 */
  signal?: AbortSignal;
}

/**
 * 可取消的流式复制：signal 触发时销毁读写两端，pipeline 随即报错；
 * 调用方据 signal.aborted 把错误统一映射为「已取消」。
 * 取消后等待两端流真正关闭再抛错——否则调用方删除半截 tmp 时流还在异步打开，
 * 删掉的文件会被重新创建（Windows 上还会因句柄占用删不掉）。
 */
async function cancelablePipeline(srcPath: string, tmp: string, signal?: AbortSignal): Promise<void> {
  const abortError = (): Error => Object.assign(new Error(CANCELLED_MESSAGE), { name: 'AbortError' });
  // 先查取消：已取消时连流都不创建，不落任何文件
  if (signal?.aborted) throw abortError();
  const reader = createReadStream(srcPath);
  const writer = createWriteStream(tmp);
  /** 两端流都关闭的信号（取消路径下调用方删 tmp 前必须等到它） */
  const bothClosed = new Promise<void>((resolve) => {
    let closed = 0;
    const onClosed = (): void => {
      closed += 1;
      if (closed >= 2) resolve();
    };
    reader.once('close', onClosed);
    writer.once('close', onClosed);
  });
  const abort = (): void => {
    reader.destroy();
    writer.destroy();
  };
  if (signal) signal.addEventListener('abort', abort, { once: true });
  try {
    await pipeline(reader, writer);
  } catch (err) {
    if (signal?.aborted) {
      // 等流关闭（最多 1 秒兜底），保证调用方删 tmp 时没有句柄占用
      await Promise.race([bothClosed, new Promise((resolve) => setTimeout(resolve, 1_000))]);
      throw abortError();
    }
    throw err;
  } finally {
    if (signal) signal.removeEventListener('abort', abort);
  }
}

/** 支持的图片魔数特征 → 扩展名 */
const IMAGE_SIGNATURES: ReadonlyArray<{ ext: string; test: (b: Buffer) => boolean }> = [
  { ext: 'png', test: (b) => b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  { ext: 'jpg', test: (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { ext: 'gif', test: (b) => b.length > 6 && b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38 },
  {
    ext: 'webp',
    test: (b) =>
      b.length > 12 &&
      b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 &&
      b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50
  },
  { ext: 'bmp', test: (b) => b.length > 2 && b[0] === 0x42 && b[1] === 0x4d }
];

/** 允许的视频扩展名（白名单单一来源迁 shared/constants——0.14.0 批次 3 C59/D4：渲染层 drop-media
 *  与 core 双端同源，core import shared 方向合法；export const 别名保留 0.11.0 ImportService
 *  引用路径与 ipc-contract 断言形态——纯别名零行为变化。原 0.11.0 批次 4 T02 增 export 沿革同上） */
export const VIDEO_EXTS = SHARED_VIDEO_EXTS;

/** 允许的音频扩展名（mp3 为 yt-dlp 提取产物，其余覆盖本地音频入库场景；别名纪律同上） */
export const AUDIO_EXTS = SHARED_AUDIO_EXTS;

/** 按魔数探测图片扩展名；未识别返回 null */
function detectImageExt(buffer: Buffer): string | null {
  for (const sig of IMAGE_SIGNATURES) {
    if (sig.test(buffer)) return sig.ext;
  }
  return null;
}

/** 规范化扩展名（小写、带点、限长） */
function normalizeExt(ext: string | undefined): string | null {
  if (!ext) return null;
  const clean = ext.trim().toLowerCase().replace(/^\.+/, '');
  if (!/^[a-z0-9]{1,5}$/.test(clean)) return null;
  return `.${clean}`;
}

export class MediaService {
  constructor(
    private readonly vault: VaultService,
    private readonly safeFs: SafeFs
  ) {}

  /** 目录内已有同前缀文件的数量，作为下一个序号 */
  private async nextIndex(dir: string, prefix: string): Promise<number> {
    let entries: string[];
    try {
      entries = await fsp.readdir(dir);
    } catch {
      return 0;
    }
    return entries.filter((name) => name.startsWith(prefix)).length;
  }

  /**
   * 图片本地化：按归属笔记命名落盘到媒体目录。
   * @param noteRel 归属笔记相对路径（notes/<id>.md）
   * @param buffer  图片二进制
   * @param ext     可选扩展名；省略时按魔数探测
   * @returns 媒体相对路径（POSIX，如 media/images/<noteId>-0.png）
   */
  async saveImage(noteRel: string, buffer: Buffer, ext?: string): Promise<string> {
    if (!buffer || buffer.length === 0) {
      throw new ValidationError('图片内容为空');
    }
    const noteId = this.vault.noteIdFromFileName(this.safeNoteBaseName(noteRel));
    const detected = detectImageExt(buffer);
    const finalExt = normalizeExt(ext) ?? (detected ? `.${detected}` : null);
    if (!finalExt) {
      throw new ValidationError('无法识别图片格式（支持 png/jpeg/gif/webp/bmp）');
    }
    const dir = this.vault.imageDir();
    await fsp.mkdir(dir, { recursive: true });
    const index = await this.nextIndex(dir, `${noteId}-`);
    const rel = this.vault.imageRelPath(noteId, index, finalExt.slice(1));
    const abs = this.vault.resolveSafe(rel);
    await this.safeFs.writeBufferAtomic(abs, buffer);
    return rel;
  }

  /**
   * 视频保存 · 复制模式（自包含）：流式复制到媒体目录，迁移知识库不丢。
   * @param opts.signal 取消信号；取消时删除半截临时文件并抛出「已取消」
   * @returns 媒体相对路径（POSIX）
   */
  async saveVideoByCopy(srcPath: string, noteRel: string, opts?: CopyOptions): Promise<string> {
    const stat = await fsp.stat(srcPath).catch(() => null);
    if (!stat || !stat.isFile()) {
      throw new ValidationError(`视频源文件不存在: ${srcPath}`);
    }
    const ext = extname(srcPath).toLowerCase();
    if (!VIDEO_EXTS.has(ext)) {
      throw new ValidationError(`不支持的视频格式: ${ext || '(无扩展名)'}，支持 ${[...VIDEO_EXTS].join(', ')}`);
    }
    const noteId = this.vault.noteIdFromFileName(this.safeNoteBaseName(noteRel));
    const dir = this.vault.videoDir();
    await fsp.mkdir(dir, { recursive: true });
    const index = await this.nextIndex(dir, `${noteId}-`);
    const rel = this.vault.videoRelPath(noteId, index, ext.slice(1));
    const abs = this.vault.resolveSafe(rel);
    // 先写 tmp 再 rename，保证中途失败不留半截文件
    const tmp = `${abs}.${process.pid}.${Date.now()}.tmp`;
    try {
      await cancelablePipeline(srcPath, tmp, opts?.signal);
      await fsp.rename(tmp, abs);
    } catch (err) {
      await fsp.rm(tmp, { force: true }).catch(() => undefined);
      if (opts?.signal?.aborted) {
        throw new CoreError(CANCELLED_MESSAGE, 'VALIDATION');
      }
      throw err;
    }
    return rel;
  }

  /**
   * 音频保存 · 复制模式（自包含）：流式复制到媒体音频目录，迁移知识库不丢。
   * @param opts.signal 取消信号；取消时删除半截临时文件并抛出「已取消」
   * @returns 媒体相对路径（POSIX，如 media/audio/<noteId>-0.mp3）
   */
  async saveAudioByCopy(srcPath: string, noteRel: string, opts?: CopyOptions): Promise<string> {
    const stat = await fsp.stat(srcPath).catch(() => null);
    if (!stat || !stat.isFile()) {
      throw new ValidationError(`音频源文件不存在: ${srcPath}`);
    }
    const ext = extname(srcPath).toLowerCase();
    if (!AUDIO_EXTS.has(ext)) {
      throw new ValidationError(`不支持的音频格式: ${ext || '(无扩展名)'}，支持 ${[...AUDIO_EXTS].join(', ')}`);
    }
    const noteId = this.vault.noteIdFromFileName(this.safeNoteBaseName(noteRel));
    const dir = this.vault.audioDir();
    await fsp.mkdir(dir, { recursive: true });
    const index = await this.nextIndex(dir, `${noteId}-`);
    const rel = this.vault.audioRelPath(noteId, index, ext.slice(1));
    const abs = this.vault.resolveSafe(rel);
    // 先写 tmp 再 rename，保证中途失败不留半截文件
    const tmp = `${abs}.${process.pid}.${Date.now()}.tmp`;
    try {
      await cancelablePipeline(srcPath, tmp, opts?.signal);
      await fsp.rename(tmp, abs);
    } catch (err) {
      await fsp.rm(tmp, { force: true }).catch(() => undefined);
      if (opts?.signal?.aborted) {
        throw new CoreError(CANCELLED_MESSAGE, 'VALIDATION');
      }
      throw err;
    }
    return rel;
  }

  /**
   * 视频保存 · bytes 模式（0.14.0 批次 3 C59，D4 定夺——拖拽场景）：File bytes 经 IPC 结构化克隆
   * （saveImage 先例）→ safeFs.writeBufferAtomic tmp+rename 落盘（bytes 已在内存无流式管线）；
   * 校验口径镜像 saveVideoByCopy（extname(fileName).toLowerCase() ∈ VIDEO_EXTS 白名单否则
   * ValidationError 中文同文案口径——大小写不敏感 .MP4/.WAV 大写形态入流程）与命名
   * （nextIndex + vault.videoRelPath + mkdir）。saveVideoByCopy 等路径式函数零改动。
   * 护栏语义 = 渲染层前置 200MB（交互护栏非安全边界，UNCLEAR-8——主进程不重复限长）。
   * @param noteRel 归属笔记相对路径（notes/<id>.md）
   * @param buffer 视频字节（非空）
   * @param fileName 拖入文件原名（扩展名判定唯一来源）
   * @returns 媒体相对路径（POSIX，如 media/videos/<noteId>-<i>.mp4）
   */
  async saveVideoBytes(noteRel: string, buffer: Buffer, fileName: string): Promise<string> {
    const ext = extname(typeof fileName === 'string' ? fileName : '').toLowerCase();
    if (!VIDEO_EXTS.has(ext)) {
      throw new ValidationError(`不支持的视频格式: ${ext || '(无扩展名)'}，支持 ${[...VIDEO_EXTS].join(', ')}`);
    }
    if (!buffer || buffer.length === 0) {
      throw new ValidationError('视频内容为空');
    }
    const noteId = this.vault.noteIdFromFileName(this.safeNoteBaseName(noteRel));
    const dir = this.vault.videoDir();
    await fsp.mkdir(dir, { recursive: true });
    const index = await this.nextIndex(dir, `${noteId}-`);
    const rel = this.vault.videoRelPath(noteId, index, ext.slice(1));
    const abs = this.vault.resolveSafe(rel);
    await this.safeFs.writeBufferAtomic(abs, buffer);
    return rel;
  }

  /**
   * 音频保存 · bytes 模式（0.14.0 批次 3 C59，D4 定夺）：saveVideoBytes 同构镜像
   * （AUDIO_EXTS 白名单中文校验 + audioDir/audioRelPath 命名 + writeBufferAtomic）。
   * @param noteRel 归属笔记相对路径（notes/<id>.md）
   * @param buffer 音频字节（非空）
   * @param fileName 拖入文件原名（扩展名判定唯一来源）
   * @returns 媒体相对路径（POSIX，如 media/audio/<noteId>-<i>.mp3）
   */
  async saveAudioBytes(noteRel: string, buffer: Buffer, fileName: string): Promise<string> {
    const ext = extname(typeof fileName === 'string' ? fileName : '').toLowerCase();
    if (!AUDIO_EXTS.has(ext)) {
      throw new ValidationError(`不支持的音频格式: ${ext || '(无扩展名)'}，支持 ${[...AUDIO_EXTS].join(', ')}`);
    }
    if (!buffer || buffer.length === 0) {
      throw new ValidationError('音频内容为空');
    }
    const noteId = this.vault.noteIdFromFileName(this.safeNoteBaseName(noteRel));
    const dir = this.vault.audioDir();
    await fsp.mkdir(dir, { recursive: true });
    const index = await this.nextIndex(dir, `${noteId}-`);
    const rel = this.vault.audioRelPath(noteId, index, ext.slice(1));
    const abs = this.vault.resolveSafe(rel);
    await this.safeFs.writeBufferAtomic(abs, buffer);
    return rel;
  }

  /**
   * 视频保存 · 引用模式（省空间）：不复制文件，返回原路径的 file:// 引用。
   * @returns file:// URI（POSIX 编码，跨平台可播放）
   */
  async saveVideoByRef(srcPath: string): Promise<string> {
    const stat = await fsp.stat(srcPath).catch(() => null);
    if (!stat || !stat.isFile()) {
      throw new ValidationError(`视频源文件不存在: ${srcPath}`);
    }
    return pathToFileURL(srcPath).href;
  }

  /** 从笔记相对路径取不带扩展名的文件名，并做基本合法性检查 */
  private safeNoteBaseName(noteRel: string): string {
    if (typeof noteRel !== 'string' || noteRel.length === 0) {
      throw new ValidationError('noteRel 不能为空');
    }
    const base = basename(noteRel.replace(/\\/g, '/'));
    if (base.length === 0 || base.includes('..')) {
      throw new ValidationError(`非法的笔记路径: ${noteRel}`);
    }
    return base;
  }
}