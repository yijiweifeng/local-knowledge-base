/**
 * lib/srs-due-hint.ts — 复习到期位/排期披露文案纯函数（0.21.0 expert-team-21 iter-3；
 * DESIGN §7.1/§7.5 到期位文案表 + §4.4/§4.8 排期轻提示——C-8 零点击语义纯文本先例 +
 * video-task buildDownloadStatusText 文案单点纪律 §8 同族）。
 *
 * 零 DOM 零 IPC 零 Date 解析纯函数（node 可单测——srs-due-hint.test 承载；ISO 日期算术
 * 本地时区口径 shared/srs 同族纪律——纯字符串切片零解析）。
 */

/**
 * 到期位文案（「今日 {n} 卡待复习」逐字——DESIGN §7.5 文案表定稿）。
 * n ≤ 0 / 非整数 → null 零渲染（AC-06「When 到期卡数>0」条件面逐字——零值不显示 = 噪声纪律；
 * SRS_DUE_MAX=200 上限口径自然承载——n 为主侧 total 截断前全量计数，上界校验单一来源主侧
 * normalizeSrsLimit/filterDueCards 承载 §3.4）。中文无数形变化——N=1 单数面同模板诚实呈现。
 */
export function buildDueHintText(total: number): string | null {
  if (!Number.isInteger(total) || total <= 0) return null;
  return `今日 ${total} 卡待复习`;
}

/**
 * 排期轻提示日期文案（「下次复习：{M月d日}」的日期段——DESIGN §4.4/§4.8 本轮增量①）。
 * ISO yyyy-MM-dd 纯字符串切片算式零 Date 解析（srs 字典序纪律同族；CalendarView
 * monthDayLabel 同款切片技术面——族内单点承载）；跨年面「M月d日」诚实简化登记（全式
 * 「{yyyy年}M月d日」长式 = 扩展面 S4 触发）；非法形态（段数/位数/值域防御）→ null 零披露
 * （主侧 scheduleCard nextDue 恒合法 yyyy-MM-dd——防御面宽容）。
 */
export function formatNextDueLabel(iso: string): string | null {
  const parts = iso.split('-');
  if (parts.length !== 3) return null;
  const [year, month, day] = parts;
  if (!/^\d{4}$/.test(year) || !/^\d{2}$/.test(month) || !/^\d{2}$/.test(day)) return null;
  const m = Number(month);
  const d = Number(day);
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  return `${m}月${d}日`;
}