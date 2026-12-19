/**
 * VaultService：知识库根目录初始化、目录结构管理、路径合法性校验。
 * 目录结构约定（设计 Part B 第 8 节）：
 *   <root>/notes/        所有 .md 笔记（note/link/video 扁平存放）
 *   <root>/media/images/ 图片（fixed 布局）
 *   <root>/media/videos/ 复制模式视频（fixed 布局）
 *   <root>/.kbmeta/      知识库级元信息（不放笔记内容）
 *   <root>/.trash/       回收站（软删除落点；.trash/media/ 存孤儿媒体清理结果）
 */
import { promises as fsp } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import {
  AUDIO_SUBDIR,
  IMAGES_SUBDIR,
  MEDIA_DIR,
  META_DIR,
  NOTES_DIR,
  NOTE_FILE_EXT,
  TRASH_DIR,
  TRASH_MEDIA_SUBDIR,
  UUID_PATTERN,
  VIDEOS_SUBDIR
} from '../shared/constants';
import type { MediaLayout } from '../shared/types';
import { assertNoTraversal, toPosix, ValidationError } from './safe-fs';

export interface VaultOptions {
  /** 媒体目录布局，默认 fixed（设计假设 3：P0 固定结构） */
  mediaLayout?: MediaLayout;
}

export class VaultService {
  private readonly rootDir: string;
  private readonly mediaLayout: MediaLayout;

  constructor(rootDir: string, options: VaultOptions = {}) {
    if (!rootDir || rootDir.trim().length === 0) {
      throw new ValidationError('知识库根目录不能为空');
    }
    this.rootDir = resolve(rootDir);
    this.mediaLayout = options.mediaLayout ?? 'fixed';
  }

  /** 知识库根目录（绝对路径） */
  getRootDir(): string {
    return this.rootDir;
  }

  /** 当前媒体目录布局 */
  getMediaLayout(): MediaLayout {
    return this.mediaLayout;
  }

  /** 笔记目录绝对路径 */
  notesDir(): string {
    return join(this.rootDir, NOTES_DIR);
  }

  /** 图片目录绝对路径（fixed: media/images；flat: media） */
  imageDir(): string {
    return this.mediaLayout === 'fixed' ? join(this.rootDir, MEDIA_DIR, IMAGES_SUBDIR) : join(this.rootDir, MEDIA_DIR);
  }

  /** 视频目录绝对路径（fixed: media/videos；flat: media） */
  videoDir(): string {
    return this.mediaLayout === 'fixed' ? join(this.rootDir, MEDIA_DIR, VIDEOS_SUBDIR) : join(this.rootDir, MEDIA_DIR);
  }

  /** 音频目录绝对路径（fixed: media/audio；flat: media） */
  audioDir(): string {
    return this.mediaLayout === 'fixed' ? join(this.rootDir, MEDIA_DIR, AUDIO_SUBDIR) : join(this.rootDir, MEDIA_DIR);
  }

  /** 回收站目录绝对路径（知识库根目录下 .trash/，卸载应用后数据仍存活） */
  trashDir(): string {
    return join(this.rootDir, TRASH_DIR);
  }

  /** 回收站孤儿媒体落点子目录绝对路径（.trash/media/） */
  trashMediaDir(): string {
    return join(this.trashDir(), TRASH_MEDIA_SUBDIR);
  }

  /** 初始化目录结构（幂等，已存在则跳过） */
  async init(): Promise<void> {
    await fsp.mkdir(this.notesDir(), { recursive: true });
    await fsp.mkdir(this.imageDir(), { recursive: true });
    await fsp.mkdir(this.videoDir(), { recursive: true });
    await fsp.mkdir(this.audioDir(), { recursive: true });
    await fsp.mkdir(join(this.rootDir, META_DIR), { recursive: true });
    await fsp.mkdir(this.trashDir(), { recursive: true });
    await fsp.mkdir(this.trashMediaDir(), { recursive: true });
  }

  /** 校验笔记 id（UUID 形态），非法则抛 ValidationError */
  assertNoteId(id: string): void {
    if (!UUID_PATTERN.test(id)) {
      throw new ValidationError(`非法的笔记 id: ${id}`);
    }
  }

  /** 笔记相对路径（POSIX 风格）：notes/<id>.md */
  noteRelPath(id: string): string {
    this.assertNoteId(id);
    return `${toPosix(NOTES_DIR)}/${id}${NOTE_FILE_EXT}`;
  }

  /** 回收站笔记相对路径（POSIX 风格）：.trash/<id>.md */
  trashRelPath(id: string): string {
    this.assertNoteId(id);
    return `${toPosix(TRASH_DIR)}/${id}${NOTE_FILE_EXT}`;
  }

  /** 由文件名（不含扩展名）提取笔记 id */
  noteIdFromFileName(fileName: string): string {
    const id = fileName.replace(new RegExp(`${NOTE_FILE_EXT}$`, 'i'), '');
    this.assertNoteId(id);
    return id;
  }

  /** 路径合法性校验（外部/Agent 传入路径的入口检查） */
  validateRelPath(p: string): boolean {
    try {
      assertNoTraversal(p);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * 把知识库内相对路径解析为绝对路径，并二次确认结果仍在根目录内（防越界）。
   */
  resolveSafe(relPath: string): string {
    assertNoTraversal(relPath);
    const abs = resolve(this.rootDir, relPath);
    if (abs !== this.rootDir && !abs.startsWith(this.rootDir + sep)) {
      throw new ValidationError(`路径越出知识库根目录: ${relPath}`);
    }
    return abs;
  }

  /** 列出全部笔记文件，返回相对路径数组（POSIX 风格，如 notes/<id>.md），按文件名排序 */
  async listNoteFiles(): Promise<string[]> {
    let entries: string[];
    try {
      entries = await fsp.readdir(this.notesDir());
    } catch {
      // notes 目录不存在视为空库
      return [];
    }
    return entries
      .filter((name) => name.toLowerCase().endsWith(NOTE_FILE_EXT))
      .map((name) => `${toPosix(NOTES_DIR)}/${name}`)
      .sort();
  }

  /** 列出回收站笔记文件，返回相对路径数组（POSIX 风格，如 .trash/<id>.md），按文件名排序 */
  async listTrashFiles(): Promise<string[]> {
    let entries: string[];
    try {
      entries = await fsp.readdir(this.trashDir());
    } catch {
      // .trash 目录不存在视为空回收站
      return [];
    }
    return entries
      .filter((name) => name.toLowerCase().endsWith(NOTE_FILE_EXT))
      .map((name) => `${toPosix(TRASH_DIR)}/${name}`)
      .sort();
  }

  /** 生成图片相对路径：media/images/<noteId>-<n>.<ext>（fixed 布局） */
  imageRelPath(noteId: string, index: number, ext: string): string {
    return `${toPosix(MEDIA_DIR)}/${this.mediaLayout === 'fixed' ? `${IMAGES_SUBDIR}/` : ''}${noteId}-${index}.${ext}`;
  }

  /** 生成视频相对路径：media/videos/<noteId>-<n>.<ext>（fixed 布局） */
  videoRelPath(noteId: string, index: number, ext: string): string {
    return `${toPosix(MEDIA_DIR)}/${this.mediaLayout === 'fixed' ? `${VIDEOS_SUBDIR}/` : ''}${noteId}-${index}.${ext}`;
  }

  /** 生成音频相对路径：media/audio/<noteId>-<n>.<ext>（fixed 布局） */
  audioRelPath(noteId: string, index: number, ext: string): string {
    return `${toPosix(MEDIA_DIR)}/${this.mediaLayout === 'fixed' ? `${AUDIO_SUBDIR}/` : ''}${noteId}-${index}.${ext}`;
  }

  /** 解析图片/视频相对路径为绝对路径（带穿越防护） */
  resolveMediaRel(relPath: string): string {
    return this.resolveSafe(relPath);
  }
}