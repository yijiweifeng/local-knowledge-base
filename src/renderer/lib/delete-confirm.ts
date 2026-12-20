/**
 * 删除确认文案与引用计数纯函数（0.14.0 批次 3 C56，设计 1.8.1）：零 DOM、零 store——
 * node 环境直接单测。scanWikiTitleRefs 复用 shared/wiki-refs（C43 交付资产，围栏/行内代码/
 * `![[` 排除口径零改动；renderer → shared 跨层方向合法——共享知识硬约定）。
 *
 * 披露语义（OQ4 批准口径）：只增披露信息、不增交互步骤、不改删除行为——零引用（现状单行
 * 字节级零回归）与有引用（两行模板 \n 分隔）文案差异为唯一增量；披露计算异常降级现状文案
 * 不阻断删除（防御口径）；歧义同名标题按 C01 口径如实计入（引用同标题者均计入——宁多勿漏
 * 诚实披露）；计数排除被删笔记自身（自引用不计入「另有 N 篇」——C43 含自身口径的差异点）；
 * 回收站天然排除（数据源 = store.notes 活跃区全量，trashNotes 独立切片）。
 */
import { scanWikiTitleRefs } from '../../shared/wiki-refs';
import type { Note } from '../../shared/types';

/**
 * 删除确认文案（PRD 定稿逐字）：refCount=0（含负数防御）→ 现状文案字节级零回归；
 * >0 → 追加警示行（\n 分隔——window.confirm 呈现为隔离手工验证项）。
 * @param title 被删笔记标题
 * @param refCount 引用篇数（去重后、排除自身）
 */
export function buildDeleteConfirmText(title: string, refCount: number): string {
  const base = `确认删除「${title}」？将移入回收站，可一键还原。`;
  if (refCount <= 0) return base;
  return `${base}\n另有 ${refCount} 篇笔记引用了 [[${title}]]，删除后这些链接将成为未解析链接。`;
}

/**
 * 引用计数薄包装（编排单测免 store 依赖）：scanWikiTitleRefs 扫描活跃笔记（围栏/行内代码/
 * `![[` 排除口径零改动复用）→ 排除被删笔记自身 → n = 过滤后去重 id 数
 * （scanWikiTitleRefs 产出已去重保序）。
 * @param notes 活跃笔记全量（store.notes——含 body 零 IPC，C01 全量扫描先例）
 * @param title 被删笔记标题
 * @param excludeId 被删笔记 id（自身排除）
 */
export function countTitleRefs(notes: Note[], title: string, excludeId: string): number {
  const refIds = scanWikiTitleRefs(notes, title).filter((refId) => refId !== excludeId);
  return refIds.length;
}