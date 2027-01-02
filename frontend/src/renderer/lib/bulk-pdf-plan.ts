/**
 * 批量 PDF 导出文案组合纯函数（0.15.0 批次 4 C69，迭代 39/T09，设计 D4④/§1.9）：
 * 零依赖、零 DOM、零 store——node 环境直接单测（drop-media 文案组合先例同构）。
 * 文案 PRD 定稿逐字；进度 = 状态栏与 BulkActionBar 进度区双呈现同源。
 */

/** 单篇失败原因条目（终态卡逐条列出——含笔记标题定位） */
export interface PdfFailReason {
  title: string;
  reason: string;
}

/** 批量 PDF 终态结果（store 会话字段 pdfBatchResult 类型——设计 §3 接口补充） */
export interface PdfBatchResult {
  okCount: number;
  failCount: number;
  failReasons: PdfFailReason[];
  dir: string;
}

/** 进度文案（PRD 定稿逐字）：「正在导出 PDF {i}/{N}…」 */
export function buildProgressText(i: number, total: number): string {
  return `正在导出 PDF ${i}/${total}…`;
}

/** 终态文案（PRD 定稿逐字）：「PDF 导出完成：成功 {n} 个 · 失败 {m} 个」 */
export function buildDoneText(okCount: number, failCount: number): string {
  return `PDF 导出完成：成功 ${okCount} 个 · 失败 ${failCount} 个`;
}

/** 取消终态文案（PRD 定稿逐字——BackupDialog L234「已完成部分保留」族一致；C25 纪律） */
export function buildCancelledText(doneCount: number): string {
  return `已取消：已完成部分保留（已导出 ${doneCount} 个文件）`;
}

/** 失败原因行构造（终态卡逐条列出：「{title}：{reason}」——title 空时仅 reason） */
export function buildFailReasonLines(failReasons: PdfFailReason[]): string[] {
  return failReasons.map((item) => (item.title.length > 0 ? `${item.title}：${item.reason}` : item.reason));
}