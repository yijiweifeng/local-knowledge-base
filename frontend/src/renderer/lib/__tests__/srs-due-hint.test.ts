/**
 * lib/srs-due-hint.ts 到期位/排期披露文案纯函数单测（0.21.0 expert-team-21 iter-3——
 * test-plan §3 iter-3 AC-06 A 档文案纯函数 4 例 + formatNextDueLabel 排期文案追加 2 例 = 6 例
 * （只增零弱化——偏差登记 ITERATION-NOTES）；体例 = video-task buildDownloadStatusText 文案
 * 单点纪律 §8 A 档纯函数直测——零 DOM 零 IPC 零 Date 解析，node 可收集）。
 */
import { describe, it, expect } from 'vitest';
import { buildDueHintText, formatNextDueLabel } from '../srs-due-hint';

describe('srs-due-hint 到期位/排期披露文案纯函数（AC-06——DESIGN §7.5/§4.4 文案表定稿逐字）', () => {
  it('例1 buildDueHintText N=0/负数/非整数 → null（零渲染噪声纪律——AC-06「When 到期卡数>0」条件面逐字）', () => {
    expect(buildDueHintText(0), 'N=0 零渲染（total===0 零显示 = 噪声纪律）').toBeNull();
    expect(buildDueHintText(-1), '负数防御').toBeNull();
    expect(buildDueHintText(1.5), '非整数防御').toBeNull();
    expect(buildDueHintText(Number.NaN), 'NaN 防御').toBeNull();
  });

  it('例2 buildDueHintText N>0 →「今日 {n} 卡待复习」逐字（DESIGN §7.5 文案表定稿——C-8 零点击语义纯文本）', () => {
    expect(buildDueHintText(5)).toBe('今日 5 卡待复习');
  });

  it('例3 buildDueHintText N=1 单数面（中文无数形变化——同模板诚实呈现；零单复数分支零文案分叉）', () => {
    expect(buildDueHintText(1)).toBe('今日 1 卡待复习');
  });

  it('例4 buildDueHintText SRS_DUE_MAX 边界口径（N=200 上限渲染——上界校验主侧承载；渲染层透传零判别）', () => {
    expect(buildDueHintText(200), '上限口径渲染（constants.ts:275 SRS_DUE_MAX=200——主侧 normalizeSrsLimit 承载）').toBe('今日 200 卡待复习');
    expect(buildDueHintText(201), '超上限形态渲染层不判别（主侧截断后 total 恒 ≤ 全量到期数）').toBe('今日 201 卡待复习');
  });

  it('例5 formatNextDueLabel 合法 ISO →「M月d日」（零填充月日去零——纯字符串切片零 Date 解析；srs 字典序纪律同族）', () => {
    expect(formatNextDueLabel('2026-12-25')).toBe('12月25日');
    expect(formatNextDueLabel('2026-01-05'), '前导零去除（01 → 1 / 05 → 5）').toBe('1月5日');
    expect(formatNextDueLabel('2027-12-31'), '跨年面诚实简化（全式「{yyyy年}M月d日」长式 = 扩展面 S4 触发）').toBe('12月31日');
  });

  it('例6 formatNextDueLabel 非法形态 → null（段数/位数/值域防御——主侧 scheduleCard nextDue 恒合法 yyyy-MM-dd 宽容面）', () => {
    expect(formatNextDueLabel('2026-13-01'), '月值域防御').toBeNull();
    expect(formatNextDueLabel('2026-12-32'), '日值域防御').toBeNull();
    expect(formatNextDueLabel('2026-1-5'), '段位数防御').toBeNull();
    expect(formatNextDueLabel('not-a-date'), '段数防御').toBeNull();
    expect(formatNextDueLabel(''), '空串防御').toBeNull();
  });
});