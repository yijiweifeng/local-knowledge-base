/**
 * TagGovernanceService：标签重命名与合并治理（0.12.0 批次 5-1 C40，设计 1.11.1/D4）。
 * 纯 Node 零 electron 依赖（ipc-contract 显式断言钉死——history/backup/import 先例同款）；
 * NoteService/FrontmatterCodec 构造注入（IndexWriter/HistoryService 装配同款）。
 *
 * 本批唯一批量写库特性——三重兜底：
 * - 串行编排 = 私有循环参照 runSerial 口径不复用代码（批次 4 D1 同款定夺：BulkService.runSerial
 *   为 private 且签名耦合批量域类型，参数化泛型改造收益低于耦合成本）；单条失败计 issues
 *   简体中文不中断、已完成部分保留；P0 无取消频道（UNCLEAR-7）；
 * - mtime 乐观锁：逐篇 readWithMtime 取磁盘当前态 fresh 重算标签（防 listAll 快照竞态）；
 *   readWithMtime 与 update 间被外部改动 → ConflictError 中文计 issues 不中断；
 * - 零快照噪音：update 传 fresh.body → NoteService.historyHook 收到 nextBody === previousContent
 *   解析 body → HistoryService 去重规则②（纯元数据变更跳过）天然不产生快照——零改动达成。
 *
 * 零侵入红线：只改 tags 字段（body/id/type/createdAt 不变，updatedAt 更新为内容操作的合理语义
 * 与既有 update 一致）；置顶/最近（prefs.json）零触碰；siyuan-sync.json 结构不变；零新增
 * custom-kb-* 属性零转换逻辑；tags ∈ noteFingerprint → 受影响笔记下次同步按「本地改动」重推（既有语义）。
 *
 * 同源合并语义（OQ5 代理裁定采纳）：rename 时 target 已存在于全量标签集 → 自动转 merge 语义
 * （computeNextTags 替换+去重天然同构，两动作共用；预览文案如实披露影响篇数——渲染层内存计数）。
 */
import type { TagGovernResult } from '../shared/types';
import { NoteService } from './note-service';
import { FrontmatterCodec } from './frontmatter';
import { ValidationError } from './safe-fs';

/** 规范化单一来源实例（FrontmatterCodec.sanitizeTags = trim/去空/去重保序——D4/UNCLEAR-8
 *  「规范化沿用 sanitizeTags 口径」字面达成；模块级复用，实例无状态） */
const normalizeCodec = new FrontmatterCodec();

/**
 * 新标签集纯函数（D4/UNCLEAR-8）：source 原位替换为 target（保序）；笔记已含 target →
 * 仅移除 source（去重——替换后 sanitizeTags 去重天然达成）；规范化沿用 sanitizeTags 口径
 * （trim/去空/去重保序，不排序——frontmatter.ts L111 实证无排序）；normalize 后无变化 → null
 * （调用方计 skip 不计 fail——并发已改）。
 */
export function computeNextTags(tags: string[], source: string, target: string): string[] | null {
  const sourceTag = source.trim();
  const targetTag = target.trim();
  // 替换在原位进行保序；规范化经 sanitizeTags 单一来源
  const mapped = tags.map((t) => (t.trim() === sourceTag ? targetTag : t));
  const next = normalizeCodec.sanitizeTags(mapped);
  const current = normalizeCodec.sanitizeTags(tags);
  // 无变化 → null（source 不在规范化标签集等：并发已改/陈旧快照——计 skip）
  if (next.length === current.length && next.every((t, i) => t === current[i])) return null;
  return next;
}

export class TagGovernanceService {
  /** 单任务锁（busy 标志；占用中发起 → ValidationError 中文，backup/import 先例同款） */
  private busy = false;

  constructor(
    private readonly notes: NoteService,
    /** 公开只读（设计构造签名 (notes, codec) 注入惯例——IndexWriter/HistoryService 装配同款；
     *  规范化经 computeNextTags → sanitizeTags 单一来源，本实例为装配契约持有） */
    readonly codec: FrontmatterCodec
  ) {}

  /**
   * 重命名：source → target 原位替换（保序）；target 已存在于全量标签集 → 自动转合并语义
   * （OQ5——computeNextTags 替换+去重同构天然达成）；source/target 空或相同 → ValidationError。
   */
  async rename(payload: { source: string; target: string }): Promise<TagGovernResult> {
    const { source, target } = this.acquire(payload);
    return this.govern(source, target);
  }

  /**
   * 合并：source 在每篇中被 target 替换（已含 target 者仅移除 source——去重）；
   * source 因无引用自然消失（无空标签残留）；同校验。
   */
  async merge(payload: { source: string; target: string }): Promise<TagGovernResult> {
    const { source, target } = this.acquire(payload);
    return this.govern(source, target);
  }

  /**
   * 入参校验 + 单任务锁获取（同步段——与 govern 的 busy 置位之间无 await 让出点，
   * JS 单线程下并发调用必在其一被拒）：source/target trim 后空或相同 → ValidationError 中文
   * （渲染层对话框校验前置 + core 防御双层）；busy 占用 → ValidationError 中文。
   */
  private acquire(payload: { source: string; target: string }): { source: string; target: string } {
    if (this.busy) {
      throw new ValidationError('已有标签治理任务进行中');
    }
    const source = typeof payload?.source === 'string' ? payload.source.trim() : '';
    const target = typeof payload?.target === 'string' ? payload.target.trim() : '';
    if (source.length === 0) {
      throw new ValidationError('源标签不能为空');
    }
    if (target.length === 0) {
      throw new ValidationError('目标标签不能为空');
    }
    if (source === target) {
      throw new ValidationError('源标签与目标标签不能相同');
    }
    return { source, target };
  }

  /**
   * 治理执行序列（rename/merge 共用）：busy 锁 → listAll 活跃区全量 → 受影响集 = tags 含
   * source 者（保 listAll 序）→ 私有串行循环逐篇 readWithMtime fresh 重算 → update（body 传
   * fresh.body → 零快照噪音）→ 成功 successCount++；单条异常（ConflictError/NotFoundError 等）
   * 计 fail + issues 中文原因不中断 → 终态 TagGovernResult。
   */
  private async govern(source: string, target: string): Promise<TagGovernResult> {
    this.busy = true;
    try {
      const result: TagGovernResult = { successCount: 0, failCount: 0, issues: [] };
      const all = await this.notes.listAll();
      const affected = all.filter((n) => n.meta.tags.some((t) => t.trim() === source));
      for (const note of affected) {
        try {
          // fresh 态重算（防 listAll 快照竞态）；null → 规范化后无变化（并发已改）计 skip 不计 fail
          const { note: fresh, mtimeMs } = await this.notes.readWithMtime(note.meta.id);
          const nextTags = computeNextTags(fresh.meta.tags, source, target);
          if (nextTags === null) continue;
          // 只改 tags 字段：patch 以 fresh 全量为基底、仅覆盖 meta.tags；body 传 fresh.body
          // → historyHook 去重规则②天然跳过 → 零快照噪音（D4）；mtime 乐观锁兜底
          await this.notes.update(
            fresh.meta.id,
            { ...fresh, meta: { ...fresh.meta, tags: nextTags } },
            mtimeMs
          );
          result.successCount += 1;
        } catch (err) {
          result.failCount += 1;
          const issue: { id: string; title?: string; message: string } = {
            id: note.meta.id,
            message: err instanceof Error ? err.message : String(err)
          };
          if (note.meta.title.length > 0) issue.title = note.meta.title;
          result.issues.push(issue);
        }
      }
      return result;
    } finally {
      this.busy = false;
    }
  }
}