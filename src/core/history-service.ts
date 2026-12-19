/**
 * HistoryService（0.10.0 批次 3 C05 本地版本历史快照）：<kbRoot>/.kbmeta/history/<noteId>/<ts>__<source>.md
 * - 快照内容恒为完整序列化副本（front-matter + body）；source 编码于文件名（零 sidecar）；
 *   ts = yyyyMMdd-HHmmss-SSS（字典序即时间序），同毫秒冲突追加序号 -2/-3 至不冲突；
 * - cap HISTORY_KEEP_MAX=20/篇：写后列目录按文件名序淘汰最旧（删除失败静默不阻断）；
 * - 自动快照去重两规则（onBeforeOverwrite）：skip 标志直接返回；纯元数据变更
 *   （nextBody === 磁盘前态 body）跳过；与最新快照 body 相同跳过；手动/批量/安全快照恒写；
 * - 还原序列：快照解析 → safety 安全快照（恒写当前态）→ NoteService.readWithMtime
 *   → notes.update(patch, mtimeMs, { history: 'skip' })——走正常保存链：watcher 实时刷新、
 *   mtime 乐观锁冲突 ConflictError 中文透传不强覆、id/type/createdAt 不可变由既有 update 保证；
 * - 容错与惯例全套（PrefsService 同款）：原子写 SafeFs.atomicWrite、目录不可读 → 空列表、
 *   单文件损坏 → 列表跳过该条目 / read 抛 NotFoundError、promise 链串行化；
 * - 纯 Node 实现，不依赖 electron（ipc-contract 显式断言钉死）；SafeFs 可注入以便测试；
 * - 写权限归属：.kbmeta/history/ 归本服务独占（bulk 快照经注入的本服务方法写入，
 *   不直接触碰目录；bulk-service「不写 .kbmeta/」头注明细指同步记录，不受影响）。
 * 快照对 watcher / 倒排索引 / noteFingerprint / MCP listAll 天然不可见（.kbmeta/ 口径）。
 */
import { promises as fsp } from 'node:fs';
import { join } from 'node:path';
import {
  HISTORY_DIR,
  HISTORY_KEEP_MAX,
  META_DIR,
  NOTE_FILE_EXT,
  NOTES_DIR,
  TRASH_DIR,
  UUID_PATTERN
} from '../shared/constants';
import type { FrontMatter, HistoryEntry, HistorySource, HistoryStats, Note } from '../shared/types';
import { NotFoundError, SafeFs, ValidationError } from './safe-fs';
import { FrontmatterCodec } from './frontmatter';
import type { NoteService, WriteOptions } from './note-service';

/** 快照文件名解析（<ts>__<source>.md，ts 可带 -N 冲突序号）；不匹配返回 null（列表跳过） */
const ENTRY_RE = /^(\d{8}-\d{6}-\d{3})(?:-(\d+))?__(auto|manual|bulk|safety)\.md$/;

/** 文件名 ts 部（本地时间）→ ISO 8601（条目对外契约） */
function tsToIso(stamp: string): string {
  const year = Number(stamp.slice(0, 4));
  const month = Number(stamp.slice(4, 6));
  const day = Number(stamp.slice(6, 8));
  const hour = Number(stamp.slice(9, 11));
  const minute = Number(stamp.slice(11, 13));
  const second = Number(stamp.slice(13, 15));
  const ms = Number(stamp.slice(16, 19));
  return new Date(year, month - 1, day, hour, minute, second, ms).toISOString();
}

/** 当前时间 → 文件名 ts 部（字典序即时间序） */
function tsStamp(date: Date): string {
  const pad = (value: number, width = 2): string => String(value).padStart(width, '0');
  return (
    `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}` +
    `-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}` +
    `-${pad(date.getMilliseconds(), 3)}`
  );
}

/** noteId 校验：非 UUID 形态抛 ValidationError（IPC 信封 VALIDATION 码） */
function assertValidId(id: string): void {
  if (typeof id !== 'string' || !UUID_PATTERN.test(id)) {
    throw new ValidationError(`笔记 id 非法（须为 UUID 形态）：${String(id)}`);
  }
}

/**
 * 快照文件名校验（主进程侧防目录穿越）：仅接受 <ts>__<source>.md 严格形态
 * （不含路径分隔符与 `..`）；非法抛 ValidationError。
 */
function assertSafeSnapshotFile(file: string): void {
  if (typeof file !== 'string' || ENTRY_RE.test(file) === false) {
    throw new ValidationError(`快照文件名非法：${String(file)}`);
  }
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

export class HistoryService {
  private readonly historyDir: string;
  private readonly fs: SafeFs;
  private readonly codec: FrontmatterCodec;
  /** 串行化 promise 链：读改写排队执行（链尾恒 resolve，单次失败不断后续——PrefsService 同惯例） */
  private queue: Promise<unknown> = Promise.resolve();

  constructor(
    private readonly kbRoot: string,
    private readonly notes: NoteService,
    opts?: { fs?: SafeFs }
  ) {
    this.historyDir = join(kbRoot, META_DIR, HISTORY_DIR);
    this.fs = opts?.fs ?? new SafeFs();
    this.codec = new FrontmatterCodec();
  }

  /** 笔记快照目录绝对路径 */
  private noteDir(noteId: string): string {
    return join(this.historyDir, noteId);
  }

  /**
   * 快照列表（倒序：新 → 旧，文件名字典序即时间序）。
   * 目录缺失/损坏 → 空列表（静默降级）；非快照文件与坏条目跳过。
   */
  async list(noteId: string): Promise<HistoryEntry[]> {
    assertValidId(noteId);
    return this.enqueue(async () => this.listInner(noteId));
  }

  /** list 的无串行化实体（restore 内部复用，避免 promise 链自嵌套死锁） */
  private async listInner(noteId: string): Promise<HistoryEntry[]> {
    const dir = this.noteDir(noteId);
    let files: string[];
    try {
      files = await fsp.readdir(dir);
    } catch {
      return []; // 目录缺失/不可读：空态
    }
    const entries: HistoryEntry[] = [];
    for (const file of files) {
      const parsed = ENTRY_RE.exec(file);
      if (parsed === null) continue; // 非快照文件（临时残留等）：跳过
      const abs = join(dir, file);
      const stat = await fsp.stat(abs).catch(() => null);
      if (stat === null || !stat.isFile()) continue; // 坏条目：跳过
      // 损坏降级（设计 1.5.1 容错惯例）：codec 解析失败的文件跳过该条目（read 侧抛 NotFoundError）
      try {
        const raw = await fsp.readFile(abs, 'utf8');
        this.codec.parseFull(raw);
      } catch {
        continue;
      }
      entries.push({
        file,
        ts: tsToIso(parsed[1]),
        source: parsed[3] as HistorySource,
        bytes: stat.size
      });
    }
    // 倒序（新 → 旧）：文件名字典序反转
    entries.sort((a, b) => (a.file < b.file ? 1 : a.file > b.file ? -1 : 0));
    return entries;
  }

  /**
   * 读取快照正文（codec 解析后返回 body）。
   * 缺失/损坏 → NotFoundError 中文；file 非法（路径穿越）→ ValidationError。
   */
  async read(noteId: string, file: string): Promise<string> {
    assertValidId(noteId);
    assertSafeSnapshotFile(file);
    return this.enqueue(async () => {
      const snapshot = await this.readSnapshotInner(noteId, file);
      return snapshot.body;
    });
  }

  /** read 的无串行化实体：快照文件读取与 codec 解析（restore 内部复用） */
  private async readSnapshotInner(noteId: string, file: string): Promise<{ meta: FrontMatter; body: string }> {
    const abs = join(this.noteDir(noteId), file);
    let raw: string;
    try {
      raw = await fsp.readFile(abs, 'utf8');
    } catch {
      throw new NotFoundError(`快照不存在或无法读取：${file}`);
    }
    try {
      const parsed = this.codec.parseFull(raw);
      return { meta: parsed.meta, body: parsed.body };
    } catch {
      throw new NotFoundError(`快照已损坏，无法解析：${file}`);
    }
  }

  /**
   * 写入快照（手动/批量/安全恒写入口，不去重）。
   * 读取笔记当前全文序列化 → 原子写 → cap 淘汰；返回新条目。笔记不存在抛 NotFoundError。
   */
  async create(noteId: string, source: HistorySource = 'manual'): Promise<HistoryEntry> {
    assertValidId(noteId);
    if (!VALID_SOURCES.has(source)) {
      throw new ValidationError(`快照来源非法：${String(source)}`);
    }
    return this.enqueue(async () => {
      const note = await this.notes.read(noteId); // NotFoundError 中文透传
      const content = this.codec.serialize(note.meta, note.body);
      const file = await this.writeSnapshotInner(noteId, content, source);
      return this.entryOf(noteId, file);
    });
  }

  /**
   * 还原到指定版本（设计 1.5.1 restore 序列）：
   * ① 快照读取与解析（缺失/损坏 NotFoundError 中文）→ ② safety 安全快照（恒写当前态，
   * 还原覆盖前留档）→ ③ readWithMtime → notes.update（history:'skip' 防双份；
   * mtime 乐观锁 ConflictError 中文透传不强覆；id/type/createdAt 不可变由既有 update 保证；
   * watcher 天然触发——写 notes/<id>.md 走正常保存链）。
   */
  async restore(noteId: string, file: string): Promise<Note> {
    assertValidId(noteId);
    assertSafeSnapshotFile(file);
    return this.enqueue(async () => {
      const snapshot = await this.readSnapshotInner(noteId, file);
      // 安全快照：恒写当前态（内部复用 create 的无串行化实体，防 promise 链自嵌套）
      const current = await this.notes.read(noteId);
      await this.writeSnapshotInner(noteId, this.codec.serialize(current.meta, current.body), 'safety');
      const { mtimeMs } = await this.notes.readWithMtime(noteId);
      // 可变 meta（title/tags/url/summary/favicon）与 body 经正常 update 链覆盖；
      // 快照未定义的字段沿用 update 既有合并语义（只覆盖已定义字段）
      const patch: Note = {
        meta: snapshot.meta,
        body: snapshot.body,
        relativePath: current.relativePath,
        absolutePath: current.absolutePath
      };
      return this.notes.update(noteId, patch, mtimeMs, { history: 'skip' });
    });
  }

  /**
   * NoteHistoryHook 实现（NoteService.update 在 atomicWrite 前回调）：
   * 自动快照（source=auto），去重两规则——
   * ① options.history === 'skip' → 直接返回（思源拉取覆盖 / 还原路径旁路）；
   * ② nextBody === 磁盘前态 body（纯打标/元数据变更）→ 跳过；
   * ③ nextBody === 最新快照 body（重复内容）→ 跳过；否则写 previousContent 全文。
   * 内部 IO 错误向上抛给 NoteService 捕获日志（绝不断主写路径）。
   */
  async onBeforeOverwrite(
    id: string,
    previousContent: string,
    nextBody: string,
    options?: WriteOptions
  ): Promise<void> {
    if (options?.history === 'skip') return; // 旁路标志：不产生快照
    return this.enqueue(async () => {
      // 去重规则②：纯元数据变更（body 未变）跳过
      let prevBody: string | null = null;
      try {
        prevBody = this.codec.parseFull(previousContent).body;
      } catch {
        prevBody = null; // 磁盘前态损坏：去重不可判，走快照留档（宁多勿漏）
      }
      if (prevBody !== null && nextBody === prevBody) return;
      // 去重规则③：与最新快照 body 相同（重复内容）跳过
      const entries = await this.listInner(id);
      if (entries.length > 0) {
        try {
          const latest = await this.readSnapshotInner(id, entries[0].file);
          if (latest.body === nextBody) return;
        } catch {
          // 最新快照损坏：比对基准不可得，走快照写入
        }
      }
      await this.writeSnapshotInner(id, previousContent, 'auto');
    });
  }

  /**
   * P1 存储体检：篇数/份数/字节数/孤儿目录 id 清单。
   * 孤儿 = .kbmeta/history/ 子目录 id 在 notes/ 与 .trash/ 均不存在——仅列清单不自动删除（OQ4 保守裁定）。
   * 目录缺失 → 全零空报告；孤儿目录计入总量（占用空间事实），另列清单。
   */
  async stats(): Promise<HistoryStats> {
    return this.enqueue(async () => {
      const stats: HistoryStats = { dirs: 0, files: 0, bytes: 0, orphanIds: [] };
      let dirNames: string[];
      try {
        dirNames = await fsp.readdir(this.historyDir);
      } catch {
        return stats; // 目录缺失：空报告
      }
      for (const name of dirNames) {
        const dirAbs = join(this.historyDir, name);
        const stat = await fsp.stat(dirAbs).catch(() => null);
        if (stat === null || !stat.isDirectory()) continue; // 非目录项跳过
        stats.dirs += 1;
        const inNotes = await fileExists(join(this.kbRoot, NOTES_DIR, `${name}${NOTE_FILE_EXT}`));
        const inTrash = await fileExists(join(this.kbRoot, TRASH_DIR, `${name}${NOTE_FILE_EXT}`));
        if (!inNotes && !inTrash) stats.orphanIds.push(name);
        let fileNames: string[];
        try {
          fileNames = await fsp.readdir(dirAbs);
        } catch {
          continue; // 子目录不可读：篇数已计，份数/字节跳过
        }
        for (const file of fileNames) {
          if (ENTRY_RE.test(file) === false) continue;
          const fileStat = await fsp.stat(join(dirAbs, file)).catch(() => null);
          if (fileStat === null || !fileStat.isFile()) continue;
          stats.files += 1;
          stats.bytes += fileStat.size;
        }
      }
      return stats;
    });
  }

  /**
   * 写快照实体（无串行化——调用方已持链）：原子写 + 同毫秒冲突序号 + cap 淘汰。
   * 返回文件名。
   */
  private async writeSnapshotInner(noteId: string, content: string, source: HistorySource): Promise<string> {
    const dir = this.noteDir(noteId);
    const stamp = tsStamp(new Date());
    let file = `${stamp}__${source}.md`;
    // 同毫秒冲突：追加序号 -2/-3 至不冲突（promise 链串行化下窗口极小）
    for (let n = 2; ; n += 1) {
      if (!(await fileExists(join(dir, file)))) break;
      file = `${stamp}-${n}__${source}.md`;
    }
    await this.fs.atomicWrite(join(dir, file), content);
    await this.pruneOverCap(noteId);
    return file;
  }

  /** cap 淘汰：写后列目录，> HISTORY_KEEP_MAX 按文件名序（字典序即时间序）删最旧；删除失败静默不阻断 */
  private async pruneOverCap(noteId: string): Promise<void> {
    const dir = this.noteDir(noteId);
    let files: string[];
    try {
      files = await fsp.readdir(dir);
    } catch {
      return; // 目录不可读：静默降级
    }
    const valid = files.filter((f) => ENTRY_RE.test(f)).sort();
    if (valid.length <= HISTORY_KEEP_MAX) return;
    for (const file of valid.slice(0, valid.length - HISTORY_KEEP_MAX)) {
      await fsp.unlink(join(dir, file)).catch(() => undefined);
    }
  }

  /** 文件名 → 条目（bytes 实读；stat 失败按 0 兜底——列表侧已过滤坏条目，此处为 create 返回值） */
  private async entryOf(noteId: string, file: string): Promise<HistoryEntry> {
    const parsed = ENTRY_RE.exec(file);
    const stat = await fsp.stat(join(this.noteDir(noteId), file)).catch(() => null);
    return {
      file,
      ts: parsed !== null ? tsToIso(parsed[1]) : new Date().toISOString(),
      source: (parsed?.[3] ?? 'manual') as HistorySource,
      bytes: stat?.size ?? 0
    };
  }

  /** promise 链串行化：包裹读改写，防连击竞态（PrefsService 同款） */
  private enqueue<T>(task: () => Promise<T>): Promise<T> {
    const next = this.queue.then(task, task);
    this.queue = next.catch(() => undefined);
    return next;
  }
}

/** 合法快照来源集合（create 入参校验） */
const VALID_SOURCES: ReadonlySet<string> = new Set(['auto', 'manual', 'bulk', 'safety']);