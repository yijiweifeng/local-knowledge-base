/**
 * C92 摘要显示链纯函数（0.17.0 批次 1——DESIGN §5.3/§5.4 优先表渲染层单点；
 * test-plan §7「手动优先链渲染呈现」rig 缺口面的源码级结构可测形态——文案单点纪律
 * video-task lib 先例同款：组件零内联新增文案字面量）。
 *
 * 优先链（§5.3 表序）：
 * 1. 手动 meta.summary 非空 → 手动摘要无标注（既有行为零回归——「用户内容自明」§5.4）；
 * 2. 自动摘录条目 text 非空 → 摘要 +「自动生成」标注（列表卡 meta 行首微标 / 详情摘要行首
 *    微标——同词同族两表面一处配方 §5.3）；
 * 3. 缓存缺失 → 列表卡回落既有正文前 60 字符切片（§5.3 表序 3 窗口期行为零回归）/
 *    详情行隐藏（展示面无加载态——「缓存命中即同步读取」§5.5）；
 * 4. 降级条目（text 空串：空笔记/纯媒体）→ 详情「无文本内容」（text-faint 无标注）/
 *    列表卡 snippet 隐藏（附录 C-3 裁定：扫描面零噪音 + 既有「无摘要即无 snippet 行」
 *    行为零回归）。
 */
import type { AutoSummaryEntry } from '../../shared/ipc';

/** 摘要显示形态（§5.3 优先表四态——渲染面消费口径） */
export type SummaryDisplayKind = 'manual' | 'auto' | 'degraded' | 'none';

export interface SummaryDisplay {
  kind: SummaryDisplayKind;
  /** 显示文本（manual = front-matter summary 原样；auto = 摘录文本；degraded/none 空串） */
  text: string;
}

/** 标注微标文案（「自动生成」锁定——spec EARS 原文；文本通道双通道纪律 §5.3：
 *  摘要来源披露不靠颜色单通道；禁 badge 化禁图标化禁加粗——组头弱化先例排版） */
export const SUMMARY_AUTO_LABEL = '自动生成';
/** 降级空态文案（PRD 定稿「无文本内容」——具体诚实非空洞占位 §5.7；详情 text-faint 无标注） */
export const SUMMARY_DEGRADED_TEXT = '无文本内容';

/** 优先链解析（纯函数零 IO——手动判定「非空」口径 §5.3 表序 1：trim 后非空即手动，
 *  空串/纯空白视为无手动回落链（既有 `meta.summary ?? 切片` 对空串渲染空行的形态
 *  随之收敛——迭代 5 登记）；降级判定 = 缓存条目在携 text 空串（有效标记非错误） */
export function resolveSummaryDisplay(
  metaSummary: string | undefined,
  entry: AutoSummaryEntry | null | undefined
): SummaryDisplay {
  if (typeof metaSummary === 'string' && metaSummary.trim().length > 0) {
    return { kind: 'manual', text: metaSummary };
  }
  if (entry === null || entry === undefined) return { kind: 'none', text: '' };
  if (entry.text.length > 0) return { kind: 'auto', text: entry.text };
  return { kind: 'degraded', text: '' };
}

/** 状态栏指示位文案（纯函数单点——「正在生成摘要 {n}/{N}」§5.5 加载态逐字；
 *  不加取消按钮 C-8 裁定：系统内部计算非用户发起批量操作） */
export function summaryGenText(done: number, total: number): string {
  return `正在生成摘要 ${done}/${total}`;
}