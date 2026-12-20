/**
 * 选区 URL 粘贴链接化判定（0.16.0 批次 5 C78，T03，设计 D3——Obsidian 1.11.0 直证）：
 * 四条件全满足才触发（任一不满足零干预——不猜语法意图，诚实克制）：
 * ① 选区 trim 后非空（空选区零干预——Obsidian 同口径选区前提）；
 * ② 选区单行（不含换行——多行选区零干预，避免语法歧义）；
 * ③ 剪贴板文本 trim 后为 http/https URL（`^https?://\S+$`——ftp/mailto/相对路径/普通文本
 *    零干预；含空格 URL 零干预如实登记 UNCLEAR-6——%20 编码 URL 正常触发）；
 * ④ 选区不含 `[`、`]`、`(`、`)`（含则零干预——括号语法歧义不猜）。
 * 返回 `[sel](url)` 拼接串（sel/url 均 trim 后值）否则 null。零写零 IPC 零文案
 * （草稿层行为——保存由用户 commitDraft 决策既有通道）。
 */

/** URL 判定正则（PRD 定稿口径 `^https?://\S+$`——trim 后匹配） */
const URL_PATTERN = /^https?:\/\/\S+$/;

/**
 * 判定纯函数（node 可单测；lib 零 DOM 约定）。
 * @param selection 当前选中文本（textarea value.slice(selectionStart, selectionEnd)）
 * @param clipText 剪贴板文本（clipboardData.getData('text') 纯文本口径）
 * @returns 链接串 `[sel](url)`（双 trim）；任一条件不满足返回 null（零干预）
 */
export function buildSelectionLinkPaste(selection: string, clipText: string): string | null {
  const sel = selection.trim();
  // ① 选区 trim 后非空
  if (sel.length === 0) return null;
  // ② 选区单行（\r\n 与 \n 双口径——多行零干预）
  if (sel.includes('\n') || sel.includes('\r')) return null;
  // ③ 剪贴板 trim 后为 http/https URL（\S+ 口径——含空格文本零干预）
  const url = clipText.trim();
  if (!URL_PATTERN.test(url)) return null;
  // ④ 选区不含 Markdown 链接语法字符（不猜语法意图）
  if (sel.includes('[') || sel.includes(']') || sel.includes('(') || sel.includes(')')) return null;
  return `[${sel}](${url})`;
}