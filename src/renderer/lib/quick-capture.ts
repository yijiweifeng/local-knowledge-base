/**
 * C44 快速收集追加行纯函数模块（0.13.0 批次 5-2 T08，设计 1.11/D4）：零依赖、零 DOM、
 * 零 store——node 环境直接单测。允许同层纯函数互引（批次 1 daily-note 先例）：
 * localTimeLabel 单一来源直接复用（templates.ts——本地时区 24 小时制 HH:mm 零填充）。
 *
 * 口径（D4 定夺 + 单测钉死）：
 * - 捕获行 = 普通 `- ` 列表行 `- {HH:mm} {碎片文本}`——非 `- [ ]`（不污染待办视图，
 *   collectTodos 正则 `- [ ]` 形态不命中普通列表行——跨模块口径联动单测钉死）；
 * - text trim 空 → null（空内容 Enter no-op 不落错误——浮层保持焦点）；
 * - appendCaptureLine：body 空（或纯空白行尾归一后为空）→ line；否则 body 去尾部空行
 *   + '\n' + line（连续捕获行距稳定口径）。
 */
import { localTimeLabel } from './templates';

/** 收件箱笔记标题约定值（OQ2 代理裁定：用户既有同名笔记天然兼容直接追加——pickDailyNote 精确匹配口径） */
export const INBOX_TITLE = '收件箱';

/**
 * 捕获行格式化：text trim 空 → null（no-op）；否则 `- {HH:mm} {text}`。
 * @param now 时钟注入（固定时钟单测——时区口径/零填充/跨零点边界经注入钉死）
 * @param text 碎片文本（trim 后入列；原样保留内部空格）
 */
export function captureLine(now: Date, text: string): string | null {
  const trimmed = text.trim();
  if (trimmed.length === 0) return null;
  return `- ${localTimeLabel(now)} ${trimmed}`;
}

/**
 * 追加行拼接：body 空（或去尾部空行后为空）→ 直返 line；否则 body 去尾部空行
 * + '\n' + line（连续捕获行距稳定——尾随空行不累积）。
 */
export function appendCaptureLine(body: string, line: string): string {
  // 去尾部空行族（尾随 \n + 空白行的序列归一——连续捕获行距稳定，尾随空行不累积）
  const trimmedBody = body.replace(/(\r?\n[ \t]*)+$/, '');
  if (trimmedBody.trim().length === 0) return line;
  return `${trimmedBody}\n${line}`;
}