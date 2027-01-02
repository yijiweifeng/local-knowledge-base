/**
 * typewriter 纯核测试（expert-team-25 it4 v0.34.0——design §5）：命中/间隙最近中心/
 * 空表/单块/越界首尾接管/平距文档序先者。
 */
import { describe, expect, it } from 'vitest';
import { pickActiveBlockIndex, type BlockRect } from '../typewriter';

const BLOCKS: BlockRect[] = [
  { top: 0, height: 100 }, // [0,100)
  { top: 100, height: 100 }, // [100,200)
  { top: 250, height: 50 } // [250,300)——与上一块间 50px 间隙
];

describe('typewriter pickActiveBlockIndex（design §2 纯核）', () => {
  it('命中区间：阅读线落于块内 → 该块索引', () => {
    expect(pickActiveBlockIndex(BLOCKS, 0)).toBe(0);
    expect(pickActiveBlockIndex(BLOCKS, 99)).toBe(0);
    expect(pickActiveBlockIndex(BLOCKS, 100)).toBe(1); // 区间左闭右开
    expect(pickActiveBlockIndex(BLOCKS, 275)).toBe(2);
  });

  it('间隙：阅读线落两块之间 → 块中心距最近者（225 → 块1中心150 距75 vs 块2中心275 距50 → 2）', () => {
    expect(pickActiveBlockIndex(BLOCKS, 225)).toBe(2);
    expect(pickActiveBlockIndex(BLOCKS, 210)).toBe(1); // 中心150 距60 < 中心275 距65
  });

  it('空表 → -1（调用方零标记）', () => {
    expect(pickActiveBlockIndex([], 100)).toBe(-1);
  });

  it('单块：任何线 → 0', () => {
    expect(pickActiveBlockIndex([{ top: 50, height: 20 }], 0)).toBe(0);
    expect(pickActiveBlockIndex([{ top: 50, height: 20 }], 500)).toBe(0);
  });

  it('越界：线在首块前/末块后 → 首尾块接管（中心距最近）', () => {
    expect(pickActiveBlockIndex(BLOCKS, -50)).toBe(0); // 中心50 距100 最近
    expect(pickActiveBlockIndex(BLOCKS, 1000)).toBe(2); // 中心275 距725 最近
  });

  it('平距：两侧中心等距 → 文档序先者（<= 严格小于即停）', () => {
    const pair: BlockRect[] = [
      { top: 0, height: 100 }, // 中心 50
      { top: 200, height: 100 } // 中心 250——线 150 等距
    ];
    expect(pickActiveBlockIndex(pair, 150)).toBe(0);
  });
});