/**
 * reading-stats 纯函数测试（expert-team-25 it2 v0.32.0——design §6 测试设计）。
 */
import { describe, expect, it } from 'vitest';
import { CHARS_PER_MINUTE, computeReadingStats } from '../reading-stats';

describe('computeReadingStats', () => {
  it('CJK 一字一计 + 空白/换行排除', () => {
    const stats = computeReadingStats('你好\n世界');
    expect(stats.chars).toBe(4);
  });

  it('英文按字符计（空格不计）', () => {
    const stats = computeReadingStats('hello world'); // hello=5 + world=5
    expect(stats.chars).toBe(10);
  });

  it('minutes 边界：全空白→0 / 1 字→1 / 400 字→1 / 600 字→2（round 口径）', () => {
    expect(computeReadingStats('').minutes).toBe(0);
    expect(computeReadingStats('   \n ').minutes).toBe(0); // 全空白 → 0 字 → 0 分钟
    expect(computeReadingStats('字').minutes).toBe(1);
    expect(computeReadingStats('字'.repeat(400)).minutes).toBe(1);
    expect(computeReadingStats('字'.repeat(600)).minutes).toBe(2); // round(1.5)=2
    expect(CHARS_PER_MINUTE).toBe(400); // 口径常量登记
  });

  it('入参零改动（纯函数）', () => {
    const body = '测试文本 content';
    computeReadingStats(body);
    expect(body).toBe('测试文本 content');
  });
});