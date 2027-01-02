/**
 * 搜索截断披露纯函数单测（0.16.0 批次 5 C76，T02，设计 D2/§1.7）：
 * 触发矩阵 49/50/51 × token 直通路径/混合 token 路径/纯操作符路径（tag:/type:/排除/任务/空值
 * 五族）× 空短路（hits=0）；文案定稿逐字与 n 常量注入；SEARCH_DEFAULT_LIMIT 单一来源。
 * 分支来源口径（batch2 P3-2 纪律）：提示显示/不显示/操作符抑制以查询形态 + 返回值逐字区分。
 */
import { describe, it, expect } from 'vitest';
import { buildTruncationNotice } from '../search-truncation';
import { SEARCH_DEFAULT_LIMIT } from '../../../shared/constants';

/** 造 n 个占位命中数（本纯函数只消费 length——无需真实 SearchHit 形态） */
const N = SEARCH_DEFAULT_LIMIT; // 50

describe('buildTruncationNotice 触发矩阵（C76）', () => {
  it('常量单一来源：SEARCH_DEFAULT_LIMIT = 50（constants.ts 零触碰基线）', () => {
    expect(N).toBe(50);
  });

  it('边界 49/50/51 × token 直通路径：49 零提示；50/51 提示（恰 50 诚实登记 OQ4②）', () => {
    expect(buildTruncationNotice(49, '报销')).toBeNull();
    expect(buildTruncationNotice(50, '报销')).toBe('已显示前 50 条结果，细化搜索词可更精确。');
    expect(buildTruncationNotice(51, '报销')).toBe('已显示前 50 条结果，细化搜索词可更精确。');
  });

  it('混合查询（token 派生串 join 形态）≥50 → 提示（重解析必判「可截断」——D2 论证）', () => {
    expect(buildTruncationNotice(50, '报销 季度')).toBe('已显示前 50 条结果，细化搜索词可更精确。');
  });

  it('纯操作符路径（tag:/type:/排除/任务/空值五族）≥50 → 零提示（buildOperatorHits 全量无截断）', () => {
    expect(buildTruncationNotice(60, 'tag:报销')).toBeNull();
    expect(buildTruncationNotice(60, 'type:link')).toBeNull();
    expect(buildTruncationNotice(60, '-foo')).toBeNull();
    expect(buildTruncationNotice(60, 'tag:')).toBeNull();
    expect(buildTruncationNotice(60, 'type:')).toBeNull();
    expect(buildTruncationNotice(60, '-')).toBeNull();
    expect(buildTruncationNotice(60, 'task:')).toBeNull();
  });

  it('操作符 + token 混合路径 ≥50 → 提示（token 路径经索引可截断）', () => {
    expect(buildTruncationNotice(50, 'tag:报销 季度')).toBe('已显示前 50 条结果，细化搜索词可更精确。');
  });

  it('空短路（hits = 0）与空查询 → 零提示（天然不触发）', () => {
    expect(buildTruncationNotice(0, '报销')).toBeNull();
    expect(buildTruncationNotice(0, '')).toBeNull();
  });

  it('文案定稿逐字 + n 注入（PRD 定稿——「已显示前 {n} 条结果，细化搜索词可更精确。」）', () => {
    expect(buildTruncationNotice(50, 'x')).toBe('已显示前 50 条结果，细化搜索词可更精确。');
    expect(buildTruncationNotice(50, 'x')).toContain(String(SEARCH_DEFAULT_LIMIT));
  });

  it('引号短语纯操作符形态（闭合短语 phrases 命中 hasOps ∧ 零 textTokens）≥50 → 零提示；未闭合引号容错为文本 token → 提示（scanTokens 口径）', () => {
    expect(buildTruncationNotice(50, '"季度总结"')).toBeNull(); // 闭合短语 = 纯操作符路径
    expect(buildTruncationNotice(50, '"季度 总结')).toBe('已显示前 50 条结果，细化搜索词可更精确。'); // 未闭合容错为文本（search-syntax L16 口径）
  });
});