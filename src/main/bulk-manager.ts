/**
 * BulkManager：主进程批量操作唯一编排点（设计 1.3 / 1.8，对标 SiyuanSyncManager 的角色但轻量）。
 * 职责：载荷校验、单任务约束、runId、AbortController 取消、进度推送（经注入的 pushProgress
 * 回调，与 broadcastSiyuanProgress 同做法）。不依赖 electron：dialog/shell 等能力留在
 * ipc-handlers；BulkService/ExportService 为纯 TS core 服务，每次运行按当前服务包重建
 * （kbRoot 切换后服务包原地替换，构造时机在运行开始，自动跟随——同 SiyuanSyncManager.makeEngine）。
 *
 * IPC 契约（设计第 3 节）：
 * - start 校验通过立即返回 { runId, total }，执行异步进行，invoke 不等完成；
 * - 执行期间每完成一条经 pushProgress 推 running；终态（completed/cancelled/failed）附 result；
 * - cancel 的 runId 不匹配或无运行时为空操作（与 siyuan:cancel 语义一致）；
 * - 取消不经过错误信封（与视频下载 CANCELLED_MESSAGE 契约不同），终态由推送表达。
 */
import { randomUUID } from 'node:crypto';
import type { BulkOperation, BulkProgress, BulkResult, BulkRunContext, BulkTrashCounts } from '../shared/types';
import type { BulkStartPayload, BulkStartResult, BulkUndoPayload } from '../shared/ipc';
import { CoreError, SafeFs, ValidationError } from '../core/safe-fs';
import { FrontmatterCodec } from '../core/frontmatter';
import { BulkService } from '../core/bulk/bulk-service';
import { ExportService } from '../core/bulk/export-service';
import type { HistoryService } from '../core/history-service';
import type { NoteService } from '../core/note-service';
import type { VaultService } from '../core/vault';

/** 批量操作所需的核心服务子集（与 CoreServiceBundle 结构兼容；根目录切换后字段原地替换） */
export interface BulkServices {
  vault: VaultService;
  notes: NoteService;
  /** 版本历史服务（0.10.0 批次 3 C27：打标任务前快照与撤销还原；makeServices 注入 BulkService） */
  history: HistoryService;
}

export interface BulkManagerDeps {
  /** 核心服务包（运行开始时读取，kbRoot 切换后自动跟随） */
  services: BulkServices;
  /** 进度推送（主进程注入窗口广播；本地操作逐条推送，不做节流） */
  pushProgress: (progress: BulkProgress) => void;
}

/** 合法的操作类型集合（运行时校验，IPC 载荷不可信） */
const VALID_OPERATIONS: readonly BulkOperation[] = ['trash', 'tag', 'restore', 'export'];

/** 运行中的任务（单任务约束的占用凭据） */
interface ActiveRun {
  runId: string;
  operation: BulkOperation;
  abort: AbortController;
}

export class BulkManager {
  private readonly deps: BulkManagerDeps;
  /** 当前运行（null = 空闲；单任务约束） */
  private current: ActiveRun | null = null;

  constructor(deps: BulkManagerDeps) {
    this.deps = deps;
  }

  /**
   * 发起批量操作：校验载荷与单任务约束，登记运行后立即返回 { runId, total }。
   * 校验失败抛中文 CoreError（经 IPC 信封透传渲染层）；执行在 run() 内异步完成。
   */
  async start(payload: BulkStartPayload): Promise<BulkStartResult> {
    const operation = payload?.operation;
    if (operation === undefined || !VALID_OPERATIONS.includes(operation)) {
      throw new ValidationError('不支持的批量操作类型');
    }
    const ids = Array.isArray(payload.ids) ? payload.ids : [];
    if (ids.length === 0) {
      throw new ValidationError('请至少选择一条要操作的笔记');
    }
    if (operation === 'tag') {
      const tags = (payload.tags ?? []).filter((t): t is string => typeof t === 'string' && t.trim().length > 0);
      if (tags.length === 0) {
        throw new ValidationError('请至少填写或选择一个标签');
      }
      if (payload.tagMode !== 'add' && payload.tagMode !== 'remove') {
        throw new ValidationError('打标模式无效');
      }
    }
    if (operation === 'export') {
      const dir = typeof payload.dir === 'string' ? payload.dir.trim() : '';
      if (dir.length === 0) {
        throw new ValidationError('请先选择导出目录');
      }
    }
    // 单任务约束（UNCLEAR 5 裁定：同一时刻仅一个批量任务）
    if (this.current !== null) {
      throw new ValidationError('已有批量操作正在进行');
    }
    const runId = randomUUID();
    const abort = new AbortController();
    this.current = { runId, operation, abort };
    // 执行不阻塞 invoke 返回（设计 1.3（4）：bulk:start 立即返回）；
    // run() 内部已捕获全部异常并推送终态，此处 catch 仅为最后兜底
    void this.run(payload, runId, abort).catch((err: unknown) => {
      console.error('[bulk] 批量任务意外异常:', err);
    });
    return { runId, total: ids.length };
  }

  /** 取消运行：runId 不匹配或无运行时为空操作（幂等）；进行中那条完成或放弃后不再开始下一条 */
  async cancel(runId: string): Promise<void> {
    const active = this.current;
    if (active === null || active.runId !== runId) return;
    active.abort.abort();
  }

  /** 运行态只读查询（0.17.0 批次 1 C91——自动备份避让门2 判定；current 单任务占用语义同源） */
  isBusy(): boolean {
    return this.current !== null;
  }

  /**
   * 发起批量撤销（0.10.0 批次 3 C27，设计 1.7.2）：校验载荷与单任务约束（与 start 同一
   * current 占用——撤销与批量任务互斥），登记运行后立即返回 { runId, total }，执行异步。
   * trash 撤销 = 逐 id 经既有 restore 移回活跃区（回收站语义唯一事实源，OQ8）；
   * tag 撤销 = 以 snapshots 为准逐 ref 经 HistoryService.restore 还原（安全快照 + mtime 乐观锁）。
   * 终态口径与既有批量任务完全一致（operation: 'undo' 经 bulk:progress 推送）。
   */
  async undo(payload: BulkUndoPayload): Promise<BulkStartResult> {
    const operation = payload?.operation;
    if (operation !== 'trash' && operation !== 'tag') {
      throw new ValidationError('不支持的撤销操作类型');
    }
    const ids = Array.isArray(payload.ids)
      ? payload.ids.filter((id): id is string => typeof id === 'string' && id.length > 0)
      : [];
    const snapshots = Array.isArray(payload.snapshots)
      ? payload.snapshots.filter(
          (s): s is { id: string; file: string } =>
            typeof s === 'object' && s !== null && typeof s.id === 'string' && typeof s.file === 'string' && s.id.length > 0
        )
      : [];
    if (operation === 'trash' && ids.length === 0) {
      throw new ValidationError('没有可撤销的笔记');
    }
    if (operation === 'tag' && snapshots.length === 0) {
      throw new ValidationError('任务前快照缺失，无法撤销');
    }
    // 单任务约束（与 start 同一 current 占用——撤销与批量任务互斥）
    if (this.current !== null) {
      throw new ValidationError('已有批量操作正在进行');
    }
    const runId = randomUUID();
    const abort = new AbortController();
    this.current = { runId, operation: 'undo', abort };
    const total = operation === 'tag' ? snapshots.length : ids.length;
    // 执行不阻塞 invoke 返回（与 start 同构）；runUndo 内部已捕获全部异常并推送终态
    void this.runUndo(payload, runId, abort, total).catch((err: unknown) => {
      console.error('[bulk] 撤销任务意外异常:', err);
    });
    return { runId, total };
  }

  /** 回收站计数（清空回收站确认弹窗用）：无任务约束的只读查询，经 BulkService 直查 */
  async trashCounts(): Promise<BulkTrashCounts> {
    const { vault, notes, history } = this.deps.services;
    return new BulkService(vault, notes, history).trashCounts();
  }

  /** 应用退出前处置（before-quit，与 syncManager.dispose() 并列）：取消进行中任务 */
  dispose(): void {
    const active = this.current;
    this.current = null;
    active?.abort.abort();
  }

  /**
   * 按当前服务包创建 core 服务（类图字段 bulk/exporter 的实体；kbRoot 切换后服务包
   * 原地替换，故每次运行开始时重建、自动跟随——同 SiyuanSyncManager.makeEngine 的做法）。
   */
  private makeServices(): { bulk: BulkService; exporter: ExportService } {
    const { vault, notes, history } = this.deps.services;
    return {
      bulk: new BulkService(vault, notes, history),
      exporter: new ExportService(vault, notes, new SafeFs(), new FrontmatterCodec())
    };
  }

  /** 执行编排：逐条进度推送 + 终态（含 result）推送；释放单任务占用 */
  private async run(payload: BulkStartPayload, runId: string, abort: AbortController): Promise<void> {
    const operation = payload.operation;
    const ids = payload.ids;
    const total = ids.length;
    const { bulk, exporter } = this.makeServices();

    // 运行中计数：onItemDone 逐条累计（BulkRunContext 契约的 status 参数）
    let successCount = 0;
    let skipCount = 0;
    let failCount = 0;
    const ctx: BulkRunContext = {
      signal: abort.signal,
      onItemDone: (done, _total, currentItem, status) => {
        if (status === 'success') successCount += 1;
        else if (status === 'skip') skipCount += 1;
        else if (status === 'fail') failCount += 1;
        this.deps.pushProgress({
          runId,
          operation,
          state: 'running',
          current: done,
          total,
          successCount,
          skipCount,
          failCount,
          ...(currentItem !== undefined ? { currentItem } : {})
        });
      }
    };

    let state: 'completed' | 'cancelled' | 'failed' = 'completed';
    let message = '';
    let result: BulkResult | null = null;
    try {
      if (operation === 'export') {
        const dir = (payload.dir ?? '').trim();
        // 包含关联媒体默认开启（设计 1.6：复选框默认开启；省略即 true）
        const includeMedia = payload.includeMedia !== false;
        const outcome = await exporter.exportNotes(ids, { dir, includeMedia }, ctx);
        const doneCount = outcome.doneCount;
        state = outcome.cancelled ? 'cancelled' : 'completed';
        result = {
          operation,
          successCount: outcome.successCount,
          skipCount: outcome.skipCount,
          failCount: outcome.failCount,
          issues: outcome.issues,
          exportDir: outcome.exportDir,
          mediaCopied: outcome.mediaCopied,
          mediaMissingNotes: outcome.mediaMissingNotes
        };
        if (state === 'cancelled') {
          message = `已取消：已导出 ${doneCount}/${total} 篇，已导出文件保留`;
        } else {
          const parts = [`已导出 ${outcome.successCount} 篇笔记`];
          if (outcome.failCount > 0) parts.push(`失败 ${outcome.failCount} 篇`);
          if (!includeMedia) parts.push('未导出媒体，引用保持原样');
          else if (outcome.mediaMissingNotes > 0) parts.push(`${outcome.mediaMissingNotes} 篇缺失媒体（引用保留）`);
          message = parts.join(' · ');
        }
      } else if (operation === 'trash') {
        const outcome = await bulk.trash(ids, ctx);
        state = outcome.cancelled ? 'cancelled' : 'completed';
        result = {
          operation,
          successCount: outcome.successCount,
          skipCount: outcome.skipCount,
          failCount: outcome.failCount,
          issues: outcome.issues
        };
        message = state === 'cancelled'
          ? `已取消：已处理 ${outcome.doneCount}/${total} 条，已移入部分保留`
          : [`已移入回收站 ${outcome.successCount} 条`, outcome.failCount > 0 ? `失败 ${outcome.failCount} 条` : ''].filter((s) => s.length > 0).join(' · ');
      } else if (operation === 'tag') {
        const outcome = await bulk.tag(ids, payload.tags ?? [], payload.tagMode ?? 'add', ctx);
        state = outcome.cancelled ? 'cancelled' : 'completed';
        result = {
          operation,
          successCount: outcome.successCount,
          skipCount: outcome.skipCount,
          failCount: outcome.failCount,
          issues: outcome.issues,
          // 任务前快照引用透传（0.10.0 批次 3 C27）：渲染层撤销记录的唯一还原依据
          ...(outcome.undoSnapshots !== undefined ? { undoSnapshots: outcome.undoSnapshots } : {})
        };
        message = state === 'cancelled'
          ? `已取消：已处理 ${outcome.doneCount}/${total} 篇，已完成部分保留`
          : `打标完成：成功 ${outcome.successCount} · 跳过 ${outcome.skipCount} · 失败 ${outcome.failCount}`;
      } else {
        // restore（operation 已在 start 校验为四者之一）
        const outcome = await bulk.restore(ids, ctx);
        state = outcome.cancelled ? 'cancelled' : 'completed';
        result = {
          operation,
          successCount: outcome.successCount,
          skipCount: outcome.skipCount,
          failCount: outcome.failCount,
          issues: outcome.issues
        };
        if (state === 'cancelled') {
          message = `已取消：已处理 ${outcome.doneCount}/${total} 条，已还原部分保留`;
        } else {
          const parts = [`已还原 ${outcome.successCount} 条`];
          if (outcome.skipCount > 0) parts.push(`跳过 ${outcome.skipCount} 条`);
          if (outcome.failCount > 0) parts.push(`失败 ${outcome.failCount} 条`);
          message = parts.join(' · ');
        }
      }
    } catch (err) {
      // 顶层意外异常（core 服务逐条容错之外的错误）→ failed 终态
      state = 'failed';
      message = err instanceof CoreError ? err.message : `批量操作执行异常：${err instanceof Error ? err.message : String(err)}`;
      result = { operation, successCount, skipCount, failCount, issues: [] };
    } finally {
      // 释放单任务占用（仅当仍是本次运行；dispose 已置空时不重复处理）
      if (this.current !== null && this.current.runId === runId) {
        this.current = null;
      }
    }

    this.deps.pushProgress({
      runId,
      operation,
      state,
      current: successCount + skipCount + failCount,
      total,
      successCount,
      skipCount,
      failCount,
      message,
      ...(result !== null ? { result } : {})
    });
  }

  /**
   * 撤销执行编排（0.10.0 批次 3 C27）：复用 BulkService 的 runSerial 骨架（取消信号逐条检查、
   * 单条失败计 issues 不中断、onItemDone 进度推送、已完成部分保留——终态口径与批量任务一致）。
   * trash → bulk.restore（同 id 冲突 skip 报告）；tag → bulk.undoTag（HistoryService 还原）。
   */
  private async runUndo(payload: BulkUndoPayload, runId: string, abort: AbortController, total: number): Promise<void> {
    const operation = payload.operation; // 'trash' | 'tag'（undo 入口已校验收窄）
    const { bulk } = this.makeServices();

    // 运行中计数：onItemDone 逐条累计（与 run 同构）
    let successCount = 0;
    let skipCount = 0;
    let failCount = 0;
    const ctx: BulkRunContext = {
      signal: abort.signal,
      onItemDone: (done, _total, currentItem, status) => {
        if (status === 'success') successCount += 1;
        else if (status === 'skip') skipCount += 1;
        else if (status === 'fail') failCount += 1;
        this.deps.pushProgress({
          runId,
          operation: 'undo',
          state: 'running',
          current: done,
          total,
          successCount,
          skipCount,
          failCount,
          ...(currentItem !== undefined ? { currentItem } : {})
        });
      }
    };

    let state: 'completed' | 'cancelled' | 'failed' = 'completed';
    let message = '';
    let result: BulkResult | null = null;
    try {
      const outcome =
        operation === 'tag' ? await bulk.undoTag(payload.snapshots, ctx) : await bulk.restore(payload.ids, ctx);
      state = outcome.cancelled ? 'cancelled' : 'completed';
      result = {
        operation: 'undo',
        successCount: outcome.successCount,
        skipCount: outcome.skipCount,
        failCount: outcome.failCount,
        issues: outcome.issues
      };
      if (state === 'cancelled') {
        message = `已取消：已处理 ${outcome.doneCount}/${total} 条，已完成部分保留`;
      } else if (operation === 'tag') {
        const parts = [`撤销完成：还原 ${outcome.successCount} 篇`];
        if (outcome.skipCount > 0) parts.push(`跳过 ${outcome.skipCount}`);
        if (outcome.failCount > 0) parts.push(`失败 ${outcome.failCount}`);
        message = parts.join(' · ');
      } else {
        const parts = [`已移回 ${outcome.successCount} 条`];
        if (outcome.skipCount > 0) parts.push(`跳过 ${outcome.skipCount} 条（活跃区已存在同 id 笔记）`);
        if (outcome.failCount > 0) parts.push(`失败 ${outcome.failCount} 条`);
        message = parts.join(' · ');
      }
    } catch (err) {
      // 顶层意外异常（core 服务逐条容错之外的错误）→ failed 终态
      state = 'failed';
      message = err instanceof CoreError ? err.message : `撤销执行异常：${err instanceof Error ? err.message : String(err)}`;
      result = { operation: 'undo', successCount, skipCount, failCount, issues: [] };
    } finally {
      // 释放单任务占用（仅当仍是本次运行；dispose 已置空时不重复处理）
      if (this.current !== null && this.current.runId === runId) {
        this.current = null;
      }
    }

    this.deps.pushProgress({
      runId,
      operation: 'undo',
      state,
      current: successCount + skipCount + failCount,
      total,
      successCount,
      skipCount,
      failCount,
      message,
      ...(result !== null ? { result } : {})
    });
  }
}