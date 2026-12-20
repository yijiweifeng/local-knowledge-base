/**
 * RenameRefsService：笔记重命名引用批量同步（0.13.0 批次 5-2 C43，D1 定夺——OQ1 已批准）。
 * 纯 Node 零 electron 依赖（ipc-contract 显式断言钉死——tag-governance 先例同款）；
 * NoteService 构造注入（单参——只改 body 不触标签规范化，FrontmatterCodec 不需要）。
 *
 * 本批唯一批量写库服务的三重兜底（C40 纪律同款）：
 * - 私有串行循环不复用 BulkService.runSerial（批次 4 D1/批次 1 D4 同款定夺：private +
 *   批量域类型耦合）；单条失败计 issues 简体中文不中断、已完成部分保留；P0 无取消/进度
 *  （C40 UNCLEAR-7 同款顺延——单人工具规模秒级）；
 * - mtime 乐观锁：逐篇 readWithMtime 取磁盘当前态 fresh 改写（防快照竞态）；readWithMtime
 *   与 update 间被外部改动 → ConflictError 中文计 issues 不中断；
 * - busy 单任务锁：占用中发起 → ValidationError「已有引用同步任务进行中」（tagGovern 先例同款；
 *   与 TagGovernanceService 各自独立锁面——同刻并发治理+改名场景由 mtime 乐观锁兜底，UNCLEAR-12）。
 *
 * 快照口径辨析（D1，与 C40 相反方向如实登记）：引用改写 body 有变 → NoteService.historyHook
 * 收到 nextBody !== previousContent → 自动快照合法触发（去重规则②不命中——history-service
 * 既有语义零改动达成）；每篇被改笔记可经历史面板还原（PRD P0 可还原性）。
 *
 * 零侵入红线：只改被引用笔记 body 中的链接字面（标题已由渲染层 commitDraft 先存——本服务
 * update 传 fresh 原样 meta，只覆盖 body）；id/type/createdAt 不可变口径沿用；置顶/最近
 * （prefs.json）零触碰；siyuan-sync.json 结构不变；title/body ∈ noteFingerprint → 受影响
 * 笔记下次同步按「本地改动」重推（既有语义，非破坏）。
 */
import { rewriteWikiTitleRefs } from '../shared/wiki-refs';
import type { RenameRefsResult } from '../shared/types';
import { NoteService } from './note-service';
import { ValidationError } from './safe-fs';

export class RenameRefsService {
  /** 单任务锁（busy 标志；占用中发起 → ValidationError 中文，tagGovern/backup 先例同款） */
  private busy = false;

  constructor(private readonly notes: NoteService) {}

  /**
   * 批量改写引用（渲染层检测确认后的执行入口——标题已由 commitDraft 先存）：
   * ids 空 → {0,0,[]}；oldTitle/newTitle trim 后空或相同 → ValidationError 中文；
   * busy 占用 → ValidationError「已有引用同步任务进行中」；
   * 串行逐篇：readWithMtime → rewriteWikiTitleRefs(fresh.body, old, new)
   * （replaced===0 → 计 skip 不计 fail——并发已改）→ notes.update(id, { ...fresh, body: rewritten }, mtimeMs)
   * （meta 传 fresh 原样 = 标题已先存，本次只改 body）→ 成功 successCount++；
   * 异常（ConflictError/NotFoundError 等）计 fail + issues 简体中文不中断。
   */
  async rewrite(payload: { ids: string[]; oldTitle: string; newTitle: string }): Promise<RenameRefsResult> {
    const ids = Array.isArray(payload?.ids) ? payload.ids.filter((id) => typeof id === 'string' && id.length > 0) : [];
    const oldTitle = typeof payload?.oldTitle === 'string' ? payload.oldTitle.trim() : '';
    const newTitle = typeof payload?.newTitle === 'string' ? payload.newTitle.trim() : '';
    if (oldTitle.length === 0 || newTitle.length === 0) {
      throw new ValidationError('旧标题与新标题不能为空');
    }
    if (oldTitle === newTitle) {
      throw new ValidationError('旧标题与新标题不能相同');
    }
    if (this.busy) {
      throw new ValidationError('已有引用同步任务进行中');
    }
    this.busy = true;
    try {
      const result: RenameRefsResult = { successCount: 0, failCount: 0, issues: [] };
      for (const id of ids) {
        try {
          // fresh 态改写（防快照竞态）；replaced=0 → 并发已改，计 skip 不计 fail
          const { note: fresh, mtimeMs } = await this.notes.readWithMtime(id);
          const { body: rewritten, replaced } = rewriteWikiTitleRefs(fresh.body, oldTitle, newTitle);
          if (replaced === 0) continue;
          // meta 传 fresh 原样（标题已先存——本次只改 body；body 有变 → 自动快照合法触发）
          await this.notes.update(id, { ...fresh, body: rewritten }, mtimeMs);
          result.successCount += 1;
        } catch (err) {
          result.failCount += 1;
          const issue: { id: string; title?: string; message: string } = {
            id,
            message: err instanceof Error ? err.message : String(err)
          };
          // title 尽力补全（读取失败时省略——TagGovernResult 形态同款容错）
          try {
            const fresh = await this.notes.read(id);
            if (fresh.meta.title.length > 0) issue.title = fresh.meta.title;
          } catch {
            // 标题读取失败：省略 title（渲染层面板可显示 id）
          }
          result.issues.push(issue);
        }
      }
      return result;
    } finally {
      this.busy = false;
    }
  }
}