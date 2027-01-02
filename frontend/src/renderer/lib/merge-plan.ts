/**
 * 笔记合并计划纯函数（0.16.0 批次 5 C73，T10，设计 D7——渲染层串行编排语义支撑件）：
 * - findDuplicateMergeTitles：同名前置拦截（所选集标题 trim 精确、大小写敏感 C01 口径——
 *   含目标与源、源与源互重；歧义标题下 rewrite 不可靠诚实拦截——C01「歧义标题不建链」联动）；
 * - buildSeparatorBlock：分隔段定稿「\n\n---\n\n## 来源：{源题}\n\n{源body}」
 *   （水平线 + 二级标题——OutlinePanel 大纲可导航协同；OQ1② 定稿 S2 维持 PRD 案）；
 * - buildMergeDoneText：成功终态两态（k>0 含引用改写披露 / k=0 诚实零引用文案）；
 * - buildMergeFailedText：失败中断「{reason} = 既有中文错误消息原样 + 已完成部分保留 C25 纪律」。
 * 零依赖零 DOM（node 可单测）；k 计数与 refIds 重扫口径经 shared/wiki-refs 复用（store 编排层）。
 */

/** 同名拦截状态栏文案（PRD 定稿逐字——零写拦截零确认框） */
export const DUPLICATE_MERGE_MESSAGE = '无法合并：所选笔记中存在同名笔记。';

/**
 * 同名前置拦截检测：所选集标题（trim 后精确、大小写敏感）存在重复 → 返回重复标题清单
 * （去重、首次出现序——供诊断；消费方仅判空即拦截）；零重复 → []。
 * @param titles 所选集全部标题（目标 + 源，选择序）
 */
export function findDuplicateMergeTitles(titles: string[]): string[] {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const raw of titles) {
    const key = raw.trim();
    if (seen.has(key)) duplicates.add(key);
    else seen.add(key);
  }
  return [...duplicates];
}

/**
 * 分隔段组合（OQ1② 定稿逐字）：目标 body 既有内容之后追加「\n\n---\n\n## 来源：{源题}\n\n{源body}」。
 * @param sourceTitle 源笔记标题
 * @param sourceBody 源笔记正文（非空——空源调用侧跳过分隔追加仍移回收站）
 */
export function buildSeparatorBlock(sourceTitle: string, sourceBody: string): string {
  return `\n\n---\n\n## 来源：${sourceTitle}\n\n${sourceBody}`;
}

/**
 * 成功终态文案（PRD 定稿两态逐字）：
 * k>0 →「合并完成：{n} 篇源笔记已合并入《{t}》并移入回收站（可还原）；{k} 篇笔记的引用已同步改写。」
 * k=0 →「合并完成：{n} 篇源笔记已合并入《{t}》并移入回收站（可还原）。」
 * @param n 源篇数（空源跳过分隔仍移回收站——n 计数含之 OQ1④）
 * @param targetTitle 目标篇标题（首选中）
 * @param k 合并前披露的外部引用笔记数（引用改写篇数）
 */
export function buildMergeDoneText(n: number, targetTitle: string, k: number): string {
  const base = `合并完成：${n} 篇源笔记已合并入《${targetTitle}》并移入回收站（可还原）`;
  return k > 0 ? `${base}；${k} 篇笔记的引用已同步改写。` : `${base}。`;
}

/**
 * 失败中断文案（PRD 定稿逐字）：「合并失败：{reason}（已完成部分保留）」——
 * reason = 既有中文错误消息原样（note-service/safe-fs 族）；已移回收站源可还原、
 * 已改写引用笔记快照可还原（historyHook 自动快照 D1 语义）。
 */
export function buildMergeFailedText(reason: string): string {
  return `合并失败：${reason}（已完成部分保留）`;
}