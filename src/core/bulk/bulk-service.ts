/**
 * BulkService：批量移入回收站 / 批量打标签 / 批量还原 / 回收站计数（设计 1.4～1.7）。
 * 纯 TS、不依赖 electron：一切 IO 经构造注入的既有服务（VaultService / NoteService）完成。
 *
 * 执行模式（设计 1.3（2））：主进程串行循环逐条复用既有单条路径——
 * - 删除 = NoteService.delete（软删除，可还原；媒体文件留在 media/ 不动）
 * - 打标 = NoteService.readWithMtime + update（mtime 乐观锁）
 * - 还原 = NoteService.restore（活跃区同 id 冲突报 ValidationError）
 * 每条之间检查取消信号；单条失败计入 issues（简体中文原因）不中断；取消后已完成部分保留。
 * 批量层禁止绕过 NoteService 直接改 notes/ 或 .trash/ 文件；不写 .kbmeta/（同步记录）、
 * 不调用思源同步模块（与单条操作产生的文件事件完全相同，watcher 链路零改动）。
 */
import { promises as fsp } from 'node:fs';
import { join } from 'node:path';
import type { BulkIssue, BulkOutcome, BulkRunContext, BulkTagMode, BulkTrashCounts, Note } from '../../shared/types';
import { UUID_PATTERN } from '../../shared/constants';
import { ConflictError, CoreError, ValidationError } from '../safe-fs';
import { FrontmatterCodec } from '../frontmatter';
import { NoteService } from '../note-service';
import { VaultService } from '../vault';

/** 标签清洗口径与 FrontmatterCodec.sanitizeTags 一致（trim、去空、去重）；模块级共享实例（纯函数无状态） */
const TAG_CODEC = new FrontmatterCodec();

/** .trash/media/ 临时文件后缀（计数跳过，与存储体检口径一致） */
const TMP_SUFFIX = '.tmp';

/** 单条执行结果（runSerial 内部）：skip/fail 附简体中文原因，title 供进度与问题清单展示 */
type StepResult =
  | { status: 'success'; title?: string }
  | { status: 'skip'; message: string; title?: string }
  | { status: 'fail'; message: string; title?: string };

/** 错误 → 简体中文原因：CoreError 消息本身中文直接透传；其余异常包中文外壳（不外显英文堆栈）。
 *  导出（bulk-service 同目录）共用本口径。 */
export function issueMessage(err: unknown, action: string): string {
  if (err instanceof CoreError) return err.message;
  const detail = err instanceof Error ? err.message : String(err);
  return detail.length > 0 ? `${action}失败：${detail}` : `${action}失败`;
}

export class BulkService {
  constructor(
    private readonly vault: VaultService,
    private readonly notes: NoteService
  ) {}

  /**
   * 批量移入回收站（P0-02）：串行逐条 NoteService.delete。
   * 单条失败（如文件被占用、笔记不存在）不中断，计入 issues；取消后已完成部分保留。
   */
  async trash(ids: string[], ctx: BulkRunContext): Promise<BulkOutcome> {
    return this.runSerial(ids, ctx, async (id) => {
      try {
        await this.notes.delete(id);
        return { status: 'success' };
      } catch (err) {
        return { status: 'fail', message: issueMessage(err, '移入回收站') };
      }
    });
  }

  /**
   * 批量打标签（P0-03）：逐篇 readWithMtime 取最新内容与 mtime → 计算新标签集 →
   * 零变化计跳过；有变化构造完整 patch 经 update（mtime 乐观锁）写回。
   * 添加=并集（幂等）；移除=差集（只删指定标签、不动其他）。
   * ConflictError（并发修改）→ 该篇计失败「笔记已被其他程序修改」，不中断其余。
   */
  async tag(ids: string[], tags: string[], mode: BulkTagMode, ctx: BulkRunContext): Promise<BulkOutcome> {
    const cleaned = TAG_CODEC.sanitizeTags(tags);
    return this.runSerial(ids, ctx, async (id) => {
      let note: Note;
      let mtimeMs: number;
      try {
        ({ note, mtimeMs } = await this.notes.readWithMtime(id));
      } catch (err) {
        return { status: 'fail', message: issueMessage(err, '读取笔记') };
      }
      const existing = note.meta.tags;
      let next: string[];
      if (mode === 'add') {
        const added = cleaned.filter((t) => !existing.includes(t));
        if (added.length === 0) {
          return {
            status: 'skip',
            message: cleaned.length === 0 ? '未提供有效标签，跳过' : '已有全部所选标签，跳过',
            title: note.meta.title
          };
        }
        next = [...existing, ...added];
      } else {
        const removed = existing.filter((t) => cleaned.includes(t));
        if (removed.length === 0) {
          return {
            status: 'skip',
            message: cleaned.length === 0 ? '未提供有效标签，跳过' : '未包含所选标签，跳过',
            title: note.meta.title
          };
        }
        next = existing.filter((t) => !cleaned.includes(t));
      }
      try {
        await this.notes.update(id, { ...note, meta: { ...note.meta, tags: next } }, mtimeMs);
        return { status: 'success', title: note.meta.title };
      } catch (err) {
        if (err instanceof ConflictError) {
          return { status: 'fail', message: '笔记已被其他程序修改', title: note.meta.title };
        }
        return { status: 'fail', message: issueMessage(err, '写入标签'), title: note.meta.title };
      }
    });
  }

  /**
   * 批量还原（P0-05）：串行逐条 NoteService.restore。
   * 活跃区同 id 冲突（ValidationError「笔记已存在，无法还原」）→ 跳过并报告（不覆盖）；
   * 「回收站内不存在」（NotFoundError，如执行期间被并发清空）→ 计入失败。
   */
  async restore(ids: string[], ctx: BulkRunContext): Promise<BulkOutcome> {
    return this.runSerial(ids, ctx, async (id) => {
      // id 形态预检：restore 内部唯一的其它 ValidationError 来源被前置拦截，
      // 此后捕获到的 ValidationError 必为「笔记已存在，无法还原」冲突 → 跳过
      if (!UUID_PATTERN.test(id)) {
        return { status: 'fail', message: `非法的笔记 id: ${id}` };
      }
      try {
        const restored = await this.notes.restore(id);
        return { status: 'success', title: restored.meta.title };
      } catch (err) {
        if (err instanceof ValidationError) {
          // 活跃区同 id 冲突：跳过并报告（不覆盖）。此时笔记未还原，标题不可得，省略
          return { status: 'skip', message: err.message };
        }
        return { status: 'fail', message: issueMessage(err, '还原笔记') };
      }
    });
  }

  /** 回收站计数（清空回收站确认弹窗用）：笔记数 + .trash/media/ 递归媒体数（跳过 .tmp） */
  async trashCounts(): Promise<BulkTrashCounts> {
    const noteCount = (await this.vault.listTrashFiles()).length;
    const mediaCount = await this.countMediaFiles(this.vault.trashMediaDir());
    return { noteCount, mediaCount };
  }

  /** 递归统计目录内文件数（跳过 .tmp 临时文件；目录不存在视为 0） */
  private async countMediaFiles(dir: string): Promise<number> {
    let entries: string[];
    try {
      entries = await fsp.readdir(dir);
    } catch {
      return 0;
    }
    let count = 0;
    for (const name of entries) {
      const abs = join(dir, name);
      const stat = await fsp.stat(abs).catch(() => null);
      if (!stat) continue;
      if (stat.isFile()) {
        if (!name.toLowerCase().endsWith(TMP_SUFFIX)) count += 1;
      } else if (stat.isDirectory()) {
        count += await this.countMediaFiles(abs);
      }
    }
    return count;
  }

  /**
   * 串行执行骨架：每条之间检查取消信号（取消即停、已完成保留）；
   * 单条异常兜底捕获计失败不中断；每条判定后调用 onItemDone（编排层据此推送进度）。
   */
  private async runSerial(
    ids: string[],
    ctx: BulkRunContext,
    step: (id: string) => Promise<StepResult>
  ): Promise<BulkOutcome> {
    const outcome: BulkOutcome = {
      successCount: 0,
      skipCount: 0,
      failCount: 0,
      issues: [],
      cancelled: false,
      doneCount: 0
    };
    const total = ids.length;
    for (const id of ids) {
      if (ctx.signal.aborted) {
        outcome.cancelled = true;
        break;
      }
      let result: StepResult;
      try {
        result = await step(id);
      } catch (err) {
        // 兜底：step 实现应自行捕获；此处仅防未预期异常中断整批
        result = { status: 'fail', message: issueMessage(err, '操作') };
      }
      outcome.doneCount += 1;
      if (result.status === 'success') {
        outcome.successCount += 1;
      } else {
        if (result.status === 'skip') outcome.skipCount += 1;
        else outcome.failCount += 1;
        const issue: BulkIssue = { id, message: result.message };
        if (result.title !== undefined) issue.title = result.title;
        outcome.issues.push(issue);
      }
      ctx.onItemDone?.(outcome.doneCount, total, result.title ?? id, result.status);
    }
    return outcome;
  }
}