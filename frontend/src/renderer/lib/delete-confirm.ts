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
/**
 * 批量移入回收站引用计数（0.15.0 批次 4 C68，设计 D6）：外部引用者并集计数——
 * 逐选中笔记以 countTitleRefs 同族口径（scanWikiTitleRefs 复用——围栏/行内代码/`![[`
 * 排除零改动）扫描活跃笔记 → 引用者 id 并集去重 − 选中集自身（批内互引非外部损害）
 * → N = 并集 size。同名歧义标题经标题扫描天然覆盖；零引用 → 0 → 零披露。
 * 计数异常降级归编排层（调用侧 try/catch——纯函数内不吞错，两口径登记单测分列）。
 * @param notes 活跃笔记全量（store.notes——C01 全量扫描先例）
 * @param selectedIds 选中集 id 清单
 */
export function countBulkTitleRefs(notes: Note[], selectedIds: string[]): number {
  const selected = new Set(selectedIds);
  const union = new Set<string>();
  for (const id of selectedIds) {
    const note = notes.find((n) => n.meta.id === id);
    if (note === undefined) continue; // 选中集外防御（不可达——UI 选中 ∩ 可见）
    for (const refId of scanWikiTitleRefs(notes, note.meta.title)) union.add(refId);
  }
  // 选中集自身排除（批内互引不计——选中 A 引用选中 B 非外部损害）
  for (const id of selected) union.delete(id);
  return union.size;
}

/**
 * 批量移入回收站确认文案（PRD C68 定稿逐字——与单篇 buildDeleteConfirmText 并存不同源：
 * 基线文案 = bulkTrashSelected 既有 confirm 文案，两函数各自单一来源，§1.1-⑭ 实读）。
 * refCount=0（含负数防御）→ 现状文案字节级零回归；>0 → 追加警示行（\n 分隔——
 * window.confirm 呈现为隔离手工验证项，C56 T05 先例）。零新增确认框零交互步增
 * （只增披露信息不改确认/取消行为——C56 OQ4① 批准口径同族）。
 * @param n 移入回收站条数
 * @param refCount 外部引用者并集数（去重、排除选中集自身）
 */
export function buildBulkTrashConfirmText(n: number, refCount: number): string {
  const base = `将移入回收站 ${n} 条笔记。回收站中的笔记可逐条还原。是否继续？`;
  if (refCount <= 0) return base;
  return `${base}\n另有 ${refCount} 篇笔记引用了本批笔记，删除后这些链接将成为未解析链接。`;
}

/**
 * 批量移入回收站终态结果面追加行文案（PRD C68 定稿逐字——事后披露，≤20 路径与取消路径；
 * >20 路径事前已披露终态不重复追加，每路径恰一次口径由编排层 bulkTrashPreDisclosed 控制）。
 * 措辞「已成为未解析链接」（成功移入部分已成删除事实——取消路径同族成立，UNCLEAR-6）。
 */
export function buildBulkTrashResultLine(refCount: number): string {
  return `另有 ${refCount} 篇笔记引用了本批笔记，这些链接已成为未解析链接。`;
}
