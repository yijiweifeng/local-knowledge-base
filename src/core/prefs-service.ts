/**
 * PrefsService（0.8.0 C25 置顶与最近）：<kbRoot>/.kbmeta/prefs.json。
 * - 结构 {version, pins[], recent[]}（PREFS_VERSION 版本化；写权限归本服务独占）；
 * - 原子写：SafeFs.atomicWrite（tmp + rename，目录自动创建）——与 SiyuanSyncStore.save() 同惯例；
 * - 损坏容错（复刻 sync-store 隔离惯例，用户无感）：JSON 解析失败 / 顶层非对象 / 版本不符 →
 *   现场隔离为 *.corrupt-<时间戳>（失败也不阻断）+ 静默降级空态；缺失 → 空态；
 *   其余 IO 错误（占用/权限）向上抛 → IPC 信封 → 渲染层静默 catch（不打扰主流程）；
 * - 剪枝口径：recent 中 id 对应 notes/<id>.md 不存在即剔除（入回收站/被删均剪枝；
 *   还原后不再自动回最近——重新打开即回来）；读（get）与写（togglePin/recordRecent 落盘前）都剪枝；
 *   pins 不剪枝（笔记入回收站后还原可恢复置顶，UNCLEAR-2 裁定）；
 * - 串行化：进程内 promise 链包裹读改写，防双击/连击竞态；
 * - 纯 Node 实现，不依赖 electron（ipc-contract 显式断言钉死）；SafeFs 可注入以便测试。
 */
import { readFile, rename, stat } from 'node:fs/promises';
import { join } from 'node:path';
import {
  META_DIR,
  NOTES_DIR,
  NOTE_FILE_EXT,
  PREFS_FILE_NAME,
  PREFS_VERSION,
  RECENT_MAX,
  UUID_PATTERN
} from '../shared/constants';
import type { PrefsData } from '../shared/types';
import { SafeFs, ValidationError } from './safe-fs';

/** 空态数据（缺失/损坏降级共用） */
function emptyPrefs(): PrefsData {
  return { version: PREFS_VERSION, pins: [], recent: [] };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** 字符串数组防御性提取（仅收非空字符串项；非数组返回空） */
function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is string => typeof v === 'string' && v.length > 0);
}

/** id 校验：非 UUID 形态抛 ValidationError（IPC 信封 VALIDATION 码） */
function assertValidId(id: string): void {
  if (typeof id !== 'string' || !UUID_PATTERN.test(id)) {
    throw new ValidationError(`笔记 id 非法（须为 UUID 形态）：${String(id)}`);
  }
}

export class PrefsService {
  private readonly filePath: string;
  private readonly notesDir: string;
  private readonly fs: SafeFs;
  private data: PrefsData = emptyPrefs();
  /** 串行化 promise 链：读改写排队执行（链尾恒 resolve，单次失败不断后续） */
  private queue: Promise<unknown> = Promise.resolve();

  constructor(kbRoot: string, opts?: { fs?: SafeFs }) {
    this.filePath = join(kbRoot, META_DIR, PREFS_FILE_NAME);
    this.notesDir = join(kbRoot, NOTES_DIR);
    this.fs = opts?.fs ?? new SafeFs();
  }

  /** prefs.json 绝对路径（测试与诊断用） */
  getFilePath(): string {
    return this.filePath;
  }

  /**
   * 加载：缺失 → 空态；损坏/版本不符 → 隔离 *.corrupt-<时间戳> + 空态（全程静默）；
   * 其余 IO 错误（占用/权限）向上抛（不猜测内容，sync-store 同款分层）。
   */
  async load(): Promise<void> {
    let text: string | null = null;
    try {
      text = await readFile(this.filePath, 'utf8');
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err;
      text = null;
    }
    if (text === null) {
      this.data = emptyPrefs();
      return;
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
    if (!isPlainObject(parsed) || parsed['version'] !== PREFS_VERSION) {
      await this.quarantine();
      this.data = emptyPrefs();
      return;
    }
    this.data = {
      version: PREFS_VERSION,
      pins: toStringArray(parsed['pins']),
      recent: toStringArray(parsed['recent'])
    };
  }

  /** 把损坏/版本不符的文件移到 *.corrupt-<时间戳>（保留现场）；失败返回 null（不阻断降级） */
  private async quarantine(): Promise<string | null> {
    const target = `${this.filePath}.corrupt-${new Date().toISOString().replace(/[:.]/g, '-')}`;
    try {
      await rename(this.filePath, target);
      return target;
    } catch {
      return null;
    }
  }

  /** 内存快照副本（不剪枝；选择器返回值引用稳定口径由调用方 set 时整体替换保证） */
  getData(): PrefsData {
    return { version: this.data.version, pins: [...this.data.pins], recent: [...this.data.recent] };
  }

  /**
   * 获取（recent 剪枝后返回副本）：剪枝结果同步回内存（读操作不落盘——
   * 剪枝跟随写操作或下次 load 自然生效）。
   */
  async get(): Promise<PrefsData> {
    return this.enqueue(async () => {
      this.data = { ...this.data, recent: await this.pruneRecent(this.data.recent) };
      return this.getData();
    });
  }

  /** 切换置顶：UUID 校验 → 增删 → recent 剪枝 → 串行化落盘 → 返回更新数据 */
  async togglePin(id: string): Promise<PrefsData> {
    assertValidId(id);
    return this.enqueue(async () => {
      const pins = this.data.pins.includes(id)
        ? this.data.pins.filter((p) => p !== id)
        : [...this.data.pins, id];
      this.data = { version: PREFS_VERSION, pins, recent: await this.pruneRecent(this.data.recent) };
      await this.save();
      return this.getData();
    });
  }

  /** 记录最近：UUID 校验 → MRU 去重前置 → 截断 RECENT_MAX → 剪枝 → 落盘 → 返回更新数据 */
  async recordRecent(id: string): Promise<PrefsData> {
    assertValidId(id);
    return this.enqueue(async () => {
      const merged = [id, ...this.data.recent.filter((r) => r !== id)].slice(0, RECENT_MAX);
      this.data = { version: PREFS_VERSION, pins: this.data.pins, recent: await this.pruneRecent(merged) };
      await this.save();
      return this.getData();
    });
  }

  /** recent 剪枝：notes/<id>.md 不存在即剔除（≤RECENT_MAX 次 stat，廉价；不解析 front-matter） */
  private async pruneRecent(ids: string[]): Promise<string[]> {
    const result: string[] = [];
    for (const id of ids) {
      if (await this.noteExists(id)) result.push(id);
    }
    return result;
  }

  private async noteExists(id: string): Promise<boolean> {
    try {
      await stat(join(this.notesDir, `${id}${NOTE_FILE_EXT}`));
      return true;
    } catch {
      return false;
    }
  }

  /** 原子写盘（tmp + rename，目录自动创建）；version 恒为当前结构版本 */
  private async save(): Promise<void> {
    await this.fs.atomicWrite(this.filePath, JSON.stringify(this.data, null, 2));
  }

  /** promise 链串行化：包裹读改写，防双击/连击竞态 */
  private enqueue<T>(task: () => Promise<T>): Promise<T> {
    const next = this.queue.then(task, task);
    this.queue = next.catch(() => undefined);
    return next;
  }
}