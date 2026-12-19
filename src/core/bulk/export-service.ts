/**
 * ExportService：批量导出编排（设计 1.6，P0-04）。纯 TS、不依赖 electron。
 * 导出 = 只读知识库 + 写用户选定的导出目录：
 * - 不触碰 notes/、.trash/、索引与同步记录，不触发 watcher；
 * - .md 落在导出目录根，媒体按原相对结构复制到 <导出目录>/media/<子目录>/<文件>；
 * - 正文媒体引用「仅归一、不改路径语义」（见 export-naming.ts）；
 * - front-matter 经 FrontmatterCodec 往返（键序与格式同应用写入口径）；
 * - 文件经 SafeFs.atomicWrite 写入（tmp + rename，取消/失败不留半写文件）。
 *
 * 依赖说明（对设计类图的已记录偏差）：类图列出 vault/safeFs/codec 三个依赖，
 * 但设计 1.6 步骤 1 明确「NoteService.read(id) 取笔记」——为复用既有单条读取路径
 * （统一的 NotFoundError 中文消息与解析口径），构造器增注 NoteService。
 */
import { promises as fsp } from 'node:fs';
import { dirname, join } from 'node:path';
import type { BulkIssue, BulkOutcome, BulkRunContext, Note } from '../../shared/types';
import { SafeFs, ValidationError } from '../safe-fs';
import { FrontmatterCodec } from '../frontmatter';
import { NoteService } from '../note-service';
import { VaultService } from '../vault';
import { ExportNaming } from './export-naming';
import { issueMessage } from './bulk-service';

/** 导出选项（BulkManager 经 bulk:start 载荷构造） */
export interface ExportOptions {
  /** 导出目录（绝对路径，非空） */
  dir: string;
  /** 包含关联媒体：复制到 <dir>/media/… 并归一引用；false 时不复制、引用保持原样（设计 1.3（3）） */
  includeMedia: boolean;
}

/** 导出结果统计：在通用批量统计之上附导出特有字段（仅导出有值） */
export interface ExportOutcome extends BulkOutcome {
  /** 导出目录 */
  exportDir: string;
  /** 复制的媒体文件数（本次运行实际复制数；目标已存在跳过不重复计） */
  mediaCopied: number;
  /** 存在缺失媒体引用的笔记篇数（该篇仍导出、引用保留，设计 1.3（3）） */
  mediaMissingNotes: number;
}

/** 单篇导出结果（内部） */
interface ExportItemResult {
  status: 'success' | 'fail';
  /** 导出文件名（成功时给出） */
  fileName?: string;
  /** 笔记标题（进度与问题清单展示） */
  title?: string;
  /** 本篇复制的媒体文件数（失败前已复制的也如实计数） */
  mediaCopied: number;
  /** 本篇是否存在缺失媒体引用 */
  mediaMissing: boolean;
  /** 失败原因（简体中文） */
  message?: string;
}

/** 文件/目录是否存在（不存在返回 false；其余错误经 err 返回供调用方区分） */
async function tryStat(p: string): Promise<{ exists: boolean; err?: NodeJS.ErrnoException }> {
  try {
    await fsp.stat(p);
    return { exists: true };
  } catch (err) {
    return { exists: false, err: err as NodeJS.ErrnoException };
  }
}

export class ExportService {
  constructor(
    private readonly vault: VaultService,
    private readonly notes: NoteService,
    private readonly safeFs: SafeFs,
    private readonly codec: FrontmatterCodec = new FrontmatterCodec()
  ) {}

  /**
   * 批量导出（串行、逐条容错、每条之间检查取消）：
   * 1. NoteService.read(id) 取笔记（不存在 → fail）；
   * 2. 规划文件名（既有目录文件名 ∪ 本批次已规划名，大小写不敏感）；
   * 3. includeMedia 开启时复制站内媒体（缺失 → 记数、引用保留；越界 → 该篇失败）；
   * 4. 正文引用归一改写 + front-matter 经 codec 往返 + atomicWrite 落盘；
   * 5. 单篇任何一步失败 → 计入 issues，不中断其余；取消后已导出文件保留。
   */
  async exportNotes(ids: string[], opts: ExportOptions, ctx: BulkRunContext): Promise<ExportOutcome> {
    const dir = opts.dir.trim();
    if (dir.length === 0) {
      throw new ValidationError('导出目录不能为空');
    }
    const outcome: ExportOutcome = {
      successCount: 0,
      skipCount: 0, // 导出无跳过语义（每篇要么导出要么失败），恒为 0，保持 BulkResult 同构
      failCount: 0,
      issues: [],
      cancelled: false,
      doneCount: 0,
      exportDir: dir,
      mediaCopied: 0,
      mediaMissingNotes: 0
    };
    // 同名比对基准：导出目录既有 .md 文件名（小写形态，大小写不敏感适配 Windows）
    const taken = new Set<string>(
      (await this.listExistingMdNames(dir)).map((name) => name.toLowerCase())
    );
    const total = ids.length;
    for (const id of ids) {
      if (ctx.signal.aborted) {
        outcome.cancelled = true;
        break;
      }
      let note: Note;
      try {
        note = await this.notes.read(id);
      } catch (err) {
        outcome.doneCount += 1;
        outcome.failCount += 1;
        outcome.issues.push({ id, message: issueMessage(err, '导出') });
        ctx.onItemDone?.(outcome.doneCount, total, id, 'fail');
        continue;
      }
      const item = await this.exportOne(note, { ...opts, dir }, taken);
      outcome.doneCount += 1;
      outcome.mediaCopied += item.mediaCopied;
      if (item.status === 'success') {
        outcome.successCount += 1;
        if (item.mediaMissing) outcome.mediaMissingNotes += 1;
      } else {
        outcome.failCount += 1;
        const issue: BulkIssue = { id, message: item.message ?? '导出失败' };
        if (item.title !== undefined) issue.title = item.title;
        outcome.issues.push(issue);
      }
      ctx.onItemDone?.(outcome.doneCount, total, item.title ?? note.meta.title, item.status);
    }
    return outcome;
  }

  /**
   * 单篇导出（设计 1.6 步骤 2～5）：命名规划 → 媒体复制 → 引用改写 → front-matter 往返 → 原子写。
   * 本方法不抛出：任何一步失败都转为 fail 结果（含已复制媒体数的如实统计）。
   */
  private async exportOne(note: Note, opts: ExportOptions, taken: Set<string>): Promise<ExportItemResult> {
    const title = note.meta.title;
    // 命名规划：非法字符/控制字符清洗、空标题回退 id、同名追加序号（本批次规划名即时入基准）
    const stem = ExportNaming.sanitizeFileStem(title, note.meta.id);
    const fileName = ExportNaming.uniqueFileName(stem, taken);
    taken.add(fileName.toLowerCase());

    // 媒体复制（includeMedia 开启时）
    let mediaCopied = 0;
    let mediaMissing = false;
    if (opts.includeMedia) {
      const refs = ExportNaming.extractMediaRefs(note.body);
      for (const ref of refs) {
        try {
          // resolveSafe 防越界：穿越引用直接抛出 → 该篇计入失败（安全优先，不静默跳过）
          const abs = this.vault.resolveSafe(ref);
          const src = await tryStat(abs);
          if (!src.exists) {
            // 库内缺失：引用保留原样、该篇仍导出，计入 mediaMissingNotes（不中断）
            if (src.err?.code === 'ENOENT') {
              mediaMissing = true;
              continue;
            }
            throw src.err ?? new Error(`媒体文件不可读: ${ref}`);
          }
          const target = join(opts.dir, ...ref.split('/'));
          const dst = await tryStat(target);
          if (dst.exists) {
            // 目标已存在：跳过复制（同批次共用媒体不重复写）
            continue;
          }
          await fsp.mkdir(dirname(target), { recursive: true });
          await fsp.copyFile(abs, target);
          mediaCopied += 1;
        } catch (err) {
          return { status: 'fail', title, mediaCopied, mediaMissing, message: issueMessage(err, '复制媒体') };
        }
      }
    }

    // 引用改写 + front-matter 往返 + 原子写
    try {
      const body = ExportNaming.rewriteMediaRefs(note.body, opts.includeMedia);
      const content = this.codec.serialize(note.meta, body);
      await this.safeFs.atomicWrite(join(opts.dir, fileName), content);
      return { status: 'success', fileName, title, mediaCopied, mediaMissing };
    } catch (err) {
      return { status: 'fail', title, mediaCopied, mediaMissing, message: issueMessage(err, '导出写入') };
    }
  }

  /** 导出目录既有 .md 文件名清单（目录不存在视为空基准，写入时按需创建） */
  private async listExistingMdNames(dir: string): Promise<string[]> {
    let entries: string[];
    try {
      entries = await fsp.readdir(dir);
    } catch {
      return [];
    }
    return entries.filter((name) => name.toLowerCase().endsWith('.md'));
  }
}