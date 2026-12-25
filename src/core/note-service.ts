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
// C106 加密面（0.20.0 批 4 iter-5——system-design §5.3/§5.4：三读写面钩子消费哨兵判别与
// 加解密纯函数；钩子加性挂载——既有 30 例受保护基线未加密路径零变更零弱化）
import { decryptNote, encryptNote, isEncryptedFile, EncryptedNoteError } from './note-crypto';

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

/**
 * C106 会话密钥库接口（0.20.0 批 4 iter-5——依赖倒置：NoteHistoryHook/IndexWriter 同族晚注入
 * 惯例；main 侧 Map 实现 = main/note-key-store.ts NoteKeyStoreMemory——ADR-007 会话内存主案
 * 进程生命周期零磁盘面；MCP 进程零注入 = 零密钥面天然不可达 §5.6——密文对外部工具不可读）。
 * 密钥材料 = 用户口令（salt 随机存文件头明文非敏感面——解密侧 scryptSync 再派生 §5.2）；
 * 渲染层零密钥材料纪律：本接口实例仅存 main 进程内存面，IPC 载荷面 passphrase 传输即弃。
 * 生命周期（§5.2）：encrypt 成功/unlock 成功 = set 注册；文件级 decrypt 成功 = delete 注销
 * （明文笔记零密钥驻留——状态一致性）；应用退出 = 零出（内存面天然——before-quit 链零触碰）。
 */
export interface NoteKeyStore {
  /** 会话密钥读取——锁定态（密钥缺）返回 undefined */
  get(id: string): string | undefined;
  /** 会话密钥注册（encrypt/unlock 成功面） */
  set(id: string, passphrase: string): void;
  /** 会话密钥注销（文件级 decrypt 成功面——明文态零驻留） */
  delete(id: string): void;
}

/** readWithMtime 的返回结构 */
export interface NoteWithMtime {
  note: Note;
  mtimeMs: number;
}

/**
 * C106 加密行占位 meta 单一来源（0.21.0 iter-5b D-1 受控修复接线面——extract 重构零行为变化）：
 * listAll 占位面（encryptedPlaceholder）与搜索索引占位面（search-service reindexDoc/refreshChanged
 * 加密收敛）共用——标题词族「加密笔记」零双源漂移（C94 双端同源纪律同款）。body/tags/url/summary
 * 零明文承载面由消费方约定（listAll：body=''；索引 toDoc：content 由 meta+body 合成零明文）。
 * createdAt/updatedAt = 调用方传入的 mtime 派生 ISO（密文内真时间戳不可读诚实登记）。
 */
export function encryptedPlaceholderMeta(id: string, updatedAtIso: string): FrontMatter {
  return {
    id,
    type: 'note', // 真实类型在密文内不可读——缺省 note（listByType 过滤自然面登记）
    title: '加密笔记',
    tags: [],
    createdAt: updatedAtIso,
    updatedAt: updatedAtIso
  };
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
  /** C106 会话密钥库（0.20.0 批 4 iter-5；可选依赖注入面——坑 #12 纪律：键缺失 = 现状零回归；
   *  哨兵判别面 isEncryptedFile 恒活跃（纯函数零依赖）——密钥缺的加密文件 read/update =
   *  EncryptedNoteError('locked')（MCP 零密钥面天然不可达 §5.6；listAll 占位面零密钥依赖） */
  private keyStore: NoteKeyStore | null = null;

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

  /** 注入 C106 会话密钥库（可晚于构造注入；传 null 移除——setIndexWriter/setHistoryHook 同序惯例；
   *  main 侧 createCoreServices 装配 NoteKeyStoreMemory，随 kbRoot 切换重建自动跟随 §5.2） */
  setNoteKeyStore(store: NoteKeyStore | null): void {
    this.keyStore = store;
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

  /** 按 id 读取笔记（不存在抛 NotFoundError；C106 read 面钩子——加密文件透明解密或锁定态错误） */
  async read(id: string): Promise<Note> {
    const abs = await this.requireNoteAbsPath(id);
    const raw = await fsp.readFile(abs, 'utf8');
    return this.toNoteWithCrypto(id, abs, raw);
  }

  /** 按 id 读取笔记并附带文件 mtime（乐观锁基准，供编辑场景；C106 read 面钩子同源） */
  async readWithMtime(id: string): Promise<NoteWithMtime> {
    const abs = await this.requireNoteAbsPath(id);
    const { content, mtimeMs } = await this.safeFs.readWithMtime(abs);
    return { note: this.toNoteWithCrypto(id, abs, content), mtimeMs };
  }

  /**
   * C106 read 面钩子（§5.4）：哨兵判定 → 命中 + 会话密钥在 = note-crypto.decryptNote 透明解密
   * （body/front-matter 还原——渲染层零感知既有 Note 形态；encrypted 派生标志携带 additive——
   * 列表徽标/阅读区施工轮消费面）；密钥缺 = EncryptedNoteError('locked') 分类错误（UI 路由解锁
   * 浮层 §5.5；MCP 进程零密钥面天然不可达 §5.6）。未命中 = 既有 toNote 链零变更（受保护基线
   * 30 例未加密夹具零回归自证面）。
   */
  private toNoteWithCrypto(id: string, abs: string, raw: string): Note {
    if (!isEncryptedFile(raw)) {
      return this.toNote(abs, raw);
    }
    const passphrase = this.keyStore?.get(id);
    if (passphrase === undefined) {
      throw new EncryptedNoteError();
    }
    const note = this.toNote(abs, decryptNote(raw, passphrase));
    return { ...note, encrypted: true };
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
    // C106 update 面钩子（§5.4）：写前检测文件当前态哨兵 → 命中 = 再加密语义（编辑透明承载
    // ——用户无感编辑加密笔记；mtime 乐观锁既有链零触碰：加密写仍走上方 readWithMtime 基准
    // 比对）；密钥缺 = EncryptedNoteError('locked') 锁定态零写（解锁前置 §5.5）。未命中 =
    // 既有明文链零变更（受保护基线 30 例零弱化）。
    if (isEncryptedFile(content)) {
      return this.updateEncrypted(id, abs, content, patch, options);
    }
    const current = this.codec.parseFull(content);
    const { merged, body } = this.mergePatch(current, patch, options);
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

  /**
   * patch 合并纯判定面（C106 提取重构——update 明文链与 updateEncrypted 再加密链共用单一来源，
   * 语义零变更：id/createdAt/type 不可变 + 可变字段覆盖 + 标题非空闸 + tags 清洗 + custom 严写闸
   * （C83 §3.3——非法即 ValidationError 置于历史钩子与 atomicWrite 之前：不写半态，被拒写入也不
   * 产生空快照）；受保护基线 30 例行为全等自证面）。
   */
  private mergePatch(
    current: { meta: FrontMatter; body: string },
    patch: Note,
    options?: WriteOptions
  ): { merged: FrontMatter; body: string } {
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
    this.codec.validateCustom(merged.custom);
    const body = patch.body !== undefined ? patch.body : current.body;
    return { merged, body };
  }

  /**
   * C106 update 面再加密链（§5.4）：解密当前态（会话密钥 = 注册时校验过——NoteCryptoError
   * 三分类透传零吞）→ 明文 patch 合并（mergePatch 单一来源）→ 序列化 → encryptNote 再加密 →
   * 原子写（写入三纪律全量沿用：tmp+rename 原子写 / mtime 乐观锁基准比对调用方已做 / 路径穿越
   * 防护 requireNoteAbsPath）。历史钩子 content 参数 = 磁盘当前完整序列化文本（密文态——快照
   * 忠实副本语义 §5.6「备份含密文零明文泄漏」）。
   */
  private async updateEncrypted(
    id: string,
    abs: string,
    cipherContent: string,
    patch: Note,
    options?: WriteOptions
  ): Promise<Note> {
    const passphrase = this.keyStore?.get(id);
    if (passphrase === undefined) {
      throw new EncryptedNoteError(); // 锁定态零写——解锁前置（§5.5 编辑态锁定面）
    }
    const current = this.codec.parseFull(decryptNote(cipherContent, passphrase));
    const { merged, body } = this.mergePatch(current, patch, options);
    if (this.historyHook) {
      try {
        await this.historyHook.onBeforeOverwrite(id, cipherContent, body, options);
      } catch (err) {
        console.error(`[note-service] 版本历史快照钩子失败（id=${id}）:`, err);
      }
    }
    const { fileContent } = encryptNote(this.codec.serialize(merged, body), passphrase);
    await this.safeFs.atomicWrite(abs, fileContent);
    await this.notifyIndex(id);
    return { meta: merged, body, encrypted: true, relativePath: this.vault.noteRelPath(id), absolutePath: abs };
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

  /** 列出全部笔记（按 updatedAt 倒序）。P0 单人工具规模下全量读取可接受。
   *  C106 listAll 面钩子（§5.4）：加密行 = 占位 Note（encrypted 标志思源排除面数据源 §5.6①）。 */
  async listAll(): Promise<Note[]> {
    const files = await this.vault.listNoteFiles();
    const notes: Note[] = [];
    for (const rel of files) {
      const abs = this.vault.resolveSafe(rel);
      try {
        const raw = await fsp.readFile(abs, 'utf8');
        // C106 哨兵先判——加密行占位面零 front-matter 解析触达（解析链零触发 §5.4）
        if (isEncryptedFile(raw)) {
          notes.push(await this.encryptedPlaceholder(abs, rel));
          continue;
        }
        notes.push(this.toNote(abs, raw));
      } catch {
        // 单个坏文件不阻断整体列表（与思源导入的容错取向一致）
        continue;
      }
    }
    notes.sort((a, b) => (a.meta.updatedAt < b.meta.updatedAt ? 1 : -1));
    return notes;
  }

  /**
   * C106 加密行占位 Note（§5.4 listAll 面）：meta.title = 「加密笔记」占位词族 +
   * Note.encrypted = true + body = ''（密文不可检索诚实边界——索引 buildAll/摘要调度器
   * body='' 天然零命中面 §5.6）+ createdAt/updatedAt = 文件 mtime 派生面（密文内真时间戳
   * 不可读诚实登记）。id = 文件名派生（noteIdFromNoteRel 同源——notes/<id>.md）。
   * 消费面：渲染层列表 badge-lock「已加密」徽标（ItemList 施工轮承载）+ 思源 engine 范围
   * 过滤 n.encrypted 剔除（§5.6①）+ MCP list_notes 占位行（§5.6）。
   */
  private async encryptedPlaceholder(abs: string, rel: string): Promise<Note> {
    const id = this.noteIdFromNoteRel(rel);
    const stat = await fsp.stat(abs);
    const iso = new Date(stat.mtimeMs).toISOString();
    // iter-5b D-1 受控修复：meta 构造提取至 encryptedPlaceholderMeta 单一来源（零行为变化——
    // 受保护基线 30 例未加密路径零触；listAll 占位面输出全等自证）
    const meta = encryptedPlaceholderMeta(id, iso);
    return { meta, body: '', encrypted: true, relativePath: rel, absolutePath: abs };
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