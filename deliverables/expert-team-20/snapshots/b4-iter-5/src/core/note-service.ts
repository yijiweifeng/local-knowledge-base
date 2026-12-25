/**
 * NoteService：笔记 CRUD（原子写 + mtime 乐观锁）。
 * 应用与 MCP 双入口共用本服务，保证行为一致（设计 Part B 安全约定）。
 */
import { promises as fsp } from 'node:fs';
import { randomUUID } from 'node:crypto';
import * as path from 'node:path';
import type { FrontMatter, Note, NoteType } from '../shared/types';
import { NOTE_FILE_EXT } from '../shared/constants';
import { ConflictError, NotFoundError, SafeFs, ValidationError } from './safe-fs';
import { FrontmatterCodec } from './frontmatter';
import { VaultService } from './vault';

/**
 * 索引写入器接口（依赖倒置）：NoteService 在 create/update/delete 后回调，
 * 不直接依赖具体索引实现，保持可独立测试（设计类图关键关系）。
 * 约定：reindexDoc 对已不存在的 id 应执行「从索引移除」。
 */
export interface IndexWriter {
  reindexDoc(id: string): Promise<void>;
}

/**
 * 版本历史钩子接口（0.10.0 批次 3 C05，IndexWriter 同款依赖倒置晚注入）：
 * NoteService.update 在 atomicWrite 前回调，HistoryService 实现（setHistoryHook 注入）。
 * 约定：钩子内部 IO 错误向上抛给 NoteService 捕获仅日志——绝不断主写路径；
 * options.history === 'skip' 时钩子应直接返回（思源拉取覆盖与还原路径显式旁路）。
 */
export interface NoteHistoryHook {
  onBeforeOverwrite(id: string, previousContent: string, nextBody: string, options?: WriteOptions): Promise<void>;
}

/** readWithMtime 的返回结构 */
export interface NoteWithMtime {
  note: Note;
  mtimeMs: number;
}

/**
 * create / update 的可选行为（设计第 3 节「对现有代码的最小改动点」）。
 * preserveUpdatedAt：以传入的 meta.updatedAt 为准（拉取时保留思源的更新时间，P0-17）；
 * 缺省（false）时行为与旧版完全一致——updatedAt 一律写当前时间。
 * history（0.10.0 批次 3 C05 只增字段）：'skip' = 本次写入不产生自动快照
 * （思源拉取覆盖与版本还原路径显式传入——前者保持既有回收站快照独立、后者安全快照已覆盖当前态防双份）；
 * 缺省 = 自动快照语义（应用保存与 MCP 写入同经本服务，双入口行为一致）。
 */
export interface WriteOptions {
  preserveUpdatedAt?: boolean;
  history?: 'skip';
}

/** 文件是否存在（不存在返回 false） */
async function fileExists(file: string): Promise<boolean> {
  try {
    await fsp.stat(file);
    return true;
  } catch {
    return false;
  }
}

export class NoteService {
  private indexer: IndexWriter | null = null;
  /** 版本历史钩子（0.10.0 批次 3 C05；IndexWriter 同款晚注入，缺省 null = 零行为变化） */
  private historyHook: NoteHistoryHook | null = null;

  constructor(
    private readonly vault: VaultService,
    private readonly safeFs: SafeFs,
    private readonly codec: FrontmatterCodec = new FrontmatterCodec()
  ) {}

  /** 注入索引写入器（可晚于构造注入；传 null 移除） */
  setIndexWriter(indexer: IndexWriter | null): void {
    this.indexer = indexer;
  }

  /** 注入版本历史钩子（可晚于构造注入；传 null 移除——与 setIndexWriter 同序惯例） */
  setHistoryHook(hook: NoteHistoryHook | null): void {
    this.historyHook = hook;
  }

  /** 当前时间戳（ISO 8601 UTC） */
  private nowIso(): string {
    return new Date().toISOString();
  }

  /** 新建笔记：补全元数据 → 原子写 → 回调索引。已存在同 id 笔记时报校验错误。 */
  async create(note: Note, options?: WriteOptions): Promise<Note> {
    const meta = this.codec.buildMeta({
      ...(note.meta ?? ({} as Partial<FrontMatter>)),
      title: note.meta?.title ?? ''
    });
    if (options?.preserveUpdatedAt === true && typeof note.meta?.updatedAt === 'string' && note.meta.updatedAt.length > 0) {
      meta.updatedAt = note.meta.updatedAt;
    }
    const rel = this.vault.noteRelPath(meta.id);
    const abs = this.vault.resolveSafe(rel);
    if (await fileExists(abs)) {
      throw new ValidationError(`笔记已存在: ${meta.id}`);
    }
    await this.safeFs.atomicWrite(abs, this.codec.serialize(meta, note.body ?? ''));
    await this.notifyIndex(meta.id);
    return { meta, body: note.body ?? '', relativePath: rel, absolutePath: abs };
  }

  /** 按 id 读取笔记（不存在抛 NotFoundError） */
  async read(id: string): Promise<Note> {
    const abs = await this.requireNoteAbsPath(id);
    const raw = await fsp.readFile(abs, 'utf8');
    return this.toNote(abs, raw);
  }

  /** 按 id 读取笔记并附带文件 mtime（乐观锁基准，供编辑场景） */
  async readWithMtime(id: string): Promise<NoteWithMtime> {
    const abs = await this.requireNoteAbsPath(id);
    const { content, mtimeMs } = await this.safeFs.readWithMtime(abs);
    return { note: this.toNote(abs, content), mtimeMs };
  }

  /**
   * 更新笔记（mtime 乐观锁）：
   * baseMtimeMs 与磁盘当前 mtime 不一致 → 抛 ConflictError（附当前 mtime）。
   * id / createdAt / type 不可变；tags / title / url / summary / favicon / custom / body 按 patch 覆盖
   * （custom = 整对象替换语义，0.17.0 批次 1 C83——{} 清空/缺键不动/携带全量替换）。
   */
  async update(id: string, patch: Note, baseMtimeMs: number, options?: WriteOptions): Promise<Note> {
    const abs = await this.requireNoteAbsPath(id);
    const { content, mtimeMs } = await this.safeFs.readWithMtime(abs);
    if (mtimeMs !== baseMtimeMs) {
      throw new ConflictError(
        `笔记已被其他进程修改（基准 mtime=${baseMtimeMs}，当前=${mtimeMs}），请重新加载后再保存`,
        mtimeMs
      );
    }
    const current = this.codec.parseFull(content);
    const requested = options?.preserveUpdatedAt === true ? patch.meta?.updatedAt : undefined;
    const merged: FrontMatter = {
      ...current.meta,
      ...this.pickMutableMeta(patch.meta),
      id: current.meta.id,
      type: current.meta.type,
      createdAt: current.meta.createdAt,
      updatedAt: typeof requested === 'string' && requested.length > 0 ? requested : this.nowIso()
    };
    merged.title = merged.title.trim();
    if (merged.title.length === 0) {
      throw new ValidationError('笔记标题不能为空');
    }
    merged.tags = this.codec.sanitizeTags(merged.tags);
    // 自定义属性严写闸（C83 §3.3）：非法即 ValidationError（VALIDATION 信封中文）——置于
    // 历史钩子与 atomicWrite 之前：不写半态（EARS C83-②），被拒写入也不产生空快照
    this.codec.validateCustom(merged.custom);
    const body = patch.body !== undefined ? patch.body : current.body;
    // 版本历史自动快照（0.10.0 批次 3 C05）：atomicWrite 前回调钩子——
    // content 为磁盘当前完整序列化文本、body 为即将写入的正文（钩子两态齐备）；
    // 钩子异常 try/catch 仅日志，绝不断主写路径（skip 标志由钩子内部判定）
    if (this.historyHook) {
      try {
        await this.historyHook.onBeforeOverwrite(id, content, body, options);
      } catch (err) {
        console.error(`[note-service] 版本历史快照钩子失败（id=${id}）:`, err);
      }
    }
    await this.safeFs.atomicWrite(abs, this.codec.serialize(merged, body));
    await this.notifyIndex(id);
    return { meta: merged, body, relativePath: this.vault.noteRelPath(id), absolutePath: abs };
  }

  /** 仅取可变的 front-matter 字段（已定义者） */
  private pickMutableMeta(meta: Partial<FrontMatter> | undefined): Partial<FrontMatter> {
    if (!meta) return {};
    const result: Partial<FrontMatter> = {};
    if (meta.title !== undefined) result.title = meta.title;
    if (meta.tags !== undefined) result.tags = meta.tags;
    if (meta.url !== undefined) result.url = meta.url;
    if (meta.summary !== undefined) result.summary = meta.summary;
    if (meta.favicon !== undefined) result.favicon = meta.favicon;
    // 自定义属性（C83 §3.3）：整对象替换语义——patch 携带 custom 键（含 {} 清空）= 全量替换；
    // 缺键 = 本次不动（磁盘既有 custom 经 merged 展开链存活——思源拉取覆盖兼容关键，§3.6）
    if (meta.custom !== undefined) result.custom = meta.custom;
    return result;
  }

  /**
   * 软删除笔记（可恢复）：.md 文件从 notes/ 移入 .trash/<id>.md，
   * 索引同步移除；其引用的媒体文件留在 media/（还原后引用恢复有效）。
   * 不存在抛 NotFoundError。
   */
  async delete(id: string): Promise<void> {
    const abs = await this.requireNoteAbsPath(id);
    const trashAbs = this.vault.resolveSafe(this.vault.trashRelPath(id));
    await fsp.rename(abs, trashAbs);
    await this.notifyIndex(id);
  }

  /**
   * 同步覆盖前的版本快照（S1，设计 1.6）：以新 UUID 生成一条回收站条目，
   * 标题追加「（label）」。不能直接写 .trash/<原ID>.md——restore(id) 只认
   * .trash/<id>.md 文件名，副本必须用自己的新 ID 命名才能经界面还原。
   * 原笔记不动；返回快照条目（其 id 为新生成的 UUID）。
   */
  async snapshotToTrash(note: Note, label: string): Promise<Note> {
    const snapshotId = randomUUID();
    const meta: FrontMatter = {
      ...note.meta,
      id: snapshotId,
      title: `${note.meta.title}（${label}）`
    };
    const rel = this.vault.trashRelPath(snapshotId);
    const abs = this.vault.resolveSafe(rel);
    await this.safeFs.atomicWrite(abs, this.codec.serialize(meta, note.body ?? ''));
    return { meta, body: note.body ?? '', relativePath: rel, absolutePath: abs };
  }

  /**
   * 从回收站还原笔记：.trash/<id>.md 移回 notes/<id>.md，索引重建。
   * notes/ 下已存在同 id 笔记时报校验错误（避免覆盖活跃笔记）。
   */
  async restore(id: string): Promise<Note> {
    this.vault.assertNoteId(id);
    const trashAbs = this.vault.resolveSafe(this.vault.trashRelPath(id));
    if (!(await fileExists(trashAbs))) {
      throw new NotFoundError(`回收站内不存在: ${id}`);
    }
    const noteAbs = this.vault.resolveSafe(this.vault.noteRelPath(id));
    if (await fileExists(noteAbs)) {
      throw new ValidationError(`笔记已存在，无法还原: ${id}`);
    }
    await fsp.rename(trashAbs, noteAbs);
    await this.notifyIndex(id);
    const raw = await fsp.readFile(noteAbs, 'utf8');
    return this.toNote(noteAbs, raw);
  }

  /** 列出回收站笔记（按 updatedAt 倒序），供 UI 回收站视图与 MCP list_trash 共用 */
  async listTrash(): Promise<Note[]> {
    const files = await this.vault.listTrashFiles();
    const notes: Note[] = [];
    for (const rel of files) {
      const abs = this.vault.resolveSafe(rel);
      try {
        const raw = await fsp.readFile(abs, 'utf8');
        notes.push(this.toNote(abs, raw, rel));
      } catch {
        // 单个坏文件不阻断整体回收站列表
        continue;
      }
    }
    notes.sort((a, b) => (a.meta.updatedAt < b.meta.updatedAt ? 1 : -1));
    return notes;
  }

  /** 列出全部笔记（按 updatedAt 倒序）。P0 单人工具规模下全量读取可接受。 */
  async listAll(): Promise<Note[]> {
    const files = await this.vault.listNoteFiles();
    const notes: Note[] = [];
    for (const rel of files) {
      const abs = this.vault.resolveSafe(rel);
      try {
        const raw = await fsp.readFile(abs, 'utf8');
        notes.push(this.toNote(abs, raw));
      } catch {
        // 单个坏文件不阻断整体列表（与思源导入的容错取向一致）
        continue;
      }
    }
    notes.sort((a, b) => (a.meta.updatedAt < b.meta.updatedAt ? 1 : -1));
    return notes;
  }

  /** 按标签过滤（含该标签的全部笔记） */
  async listByTag(tag: string): Promise<Note[]> {
    const all = await this.listAll();
    return all.filter((n) => n.meta.tags.includes(tag));
  }

  /** 按类型过滤 */
  async listByType(type: NoteType): Promise<Note[]> {
    const all = await this.listAll();
    return all.filter((n) => n.meta.type === type);
  }

  /** 按 id 查相对路径（供 MCP 结果溯源；不存在抛 NotFoundError） */
  async findPathById(id: string): Promise<string> {
    await this.requireNoteAbsPath(id);
    return this.vault.noteRelPath(id);
  }

  /** 解析笔记绝对路径并确认存在，否则 NotFoundError */
  private async requireNoteAbsPath(id: string): Promise<string> {
    this.vault.assertNoteId(id);
    const abs = this.vault.resolveSafe(this.vault.noteRelPath(id));
    if (!(await fileExists(abs))) {
      throw new NotFoundError(`笔记不存在: ${id}`);
    }
    return abs;
  }

  /**
   * 原始文本 → Note 模型。
   * rel 为文件的真实相对路径（默认 notes/<id>.md；回收站条目传 .trash/<id>.md，保证溯源路径准确）。
   */
  private toNote(abs: string, raw: string, rel?: string): Note {
    const { meta, body } = this.codec.parseFull(raw);
    return { meta, body, relativePath: rel ?? this.vault.noteRelPath(meta.id), absolutePath: abs };
  }

  /**
   * 通知索引重建。索引失败不回滚已落盘的笔记内容
   * （检索端 ensureFresh 会在下次查询时增量修复）。
   */
  private async notifyIndex(id: string): Promise<void> {
    if (!this.indexer) return;
    try {
      await this.indexer.reindexDoc(id);
    } catch (err) {
      console.error(`[note-service] 索引更新失败（id=${id}）:`, err);
    }
  }

  /** 由笔记相对路径提取归属笔记 id（媒体命名用）；非法时抛 ValidationError */
  noteIdFromNoteRel(noteRel: string): string {
    const base = path.basename(noteRel, NOTE_FILE_EXT);
    this.vault.assertNoteId(base);
    return base;
  }
}