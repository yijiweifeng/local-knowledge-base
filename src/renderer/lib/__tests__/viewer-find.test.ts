/**
 * C37 文内搜索匹配规划纯函数单测（50 迭代计划批次 1 T05，设计 1.8.1 口径钉死）：
 * 大小写不敏感子串、多命中区间计划（文档序/连续命中不重叠）、空查询 → []、
 * formatFindCount 两态（'3/17'/'未找到匹配内容'；空查询空串态为 ViewerFindBar 组件层规则）、
 * next/prev 环绕流转（total=0 原值/边界回绕）、CJK 与 UTF-16 偏移口径。
 */
import { describe, it, expect } from 'vitest';
import { planTextMatches, countTextMatches, formatFindCount, nextCurrent, prevCurrent } from '../viewer-find';

describe('planTextMatches（大小写不敏感子串匹配计划）', () => {
  it('大小写不敏感子串命中（双侧归一）', () => {
    expect(planTextMatches('Hello World hello', 'hello')).toEqual([[0, 5], [12, 17]]);
    expect(planTextMatches('报销流程', '报销')).toEqual([[0, 2]]);
  });

  it('多命中区间计划：文档序、连续命中不重叠（游标随命中推进）', () => {
    // 'aaa' 查 'aa'：[0,2) 命中后游标推进到 2，剩余 'a' 不足 → 单区间（不重叠口径）
    expect(planTextMatches('aaa', 'aa')).toEqual([[0, 2]]);
    // 多段命中按文档序
    expect(planTextMatches('x报销y报销z', '报销')).toEqual([[1, 3], [4, 6]]);
  });

  it('空查询 → []（空串与纯空白同口径）', () => {
    expect(planTextMatches('任意文本', '')).toEqual([]);
    expect(planTextMatches('任意文本', '   ')).toEqual([]);
  });

  it('无命中 → []；查询长于文本 → []', () => {
    expect(planTextMatches('abc', 'xyz')).toEqual([]);
    expect(planTextMatches('ab', 'abcdef')).toEqual([]);
  });

  it('CJK 与 UTF-16 偏移口径：中文命中区间为 UTF-16 码元偏移（切片可直接回取原文）', () => {
    const text = '前言报销后语';
    const plan = planTextMatches(text, '报销');
    expect(plan).toEqual([[2, 4]]);
    // UTF-16 偏移直接切片回取命中原文（DOM 文本节点口径）
    expect(text.slice(plan[0][0], plan[0][1])).toBe('报销');
  });

  it('emoji（代理对）不切断：查询不含 emoji 时偏移口径稳定', () => {
    const text = '😀报销';
    const plan = planTextMatches(text, '报销');
    expect(plan).toEqual([[2, 4]]); // 😀 = 2 个 UTF-16 码元
    expect(text.slice(plan[0][0], plan[0][1])).toBe('报销');
  });
});

describe('countTextMatches', () => {
  it('命中计数与区间计划一致', () => {
    expect(countTextMatches('x报销y报销z', '报销')).toBe(2);
    expect(countTextMatches('无命中', '报销')).toBe(0);
    expect(countTextMatches('任意', '')).toBe(0);
  });
});

describe('formatFindCount（计数文案定稿）', () => {
  it("「{当前+1}/{总数}」形态（'3/17' 示例）", () => {
    expect(formatFindCount(2, 17)).toBe('3/17');
    expect(formatFindCount(0, 1)).toBe('1/1');
  });

  it('total=0 → 「未找到匹配内容」（查询非空口径；空查询空串为组件层规则）', () => {
    expect(formatFindCount(0, 0)).toBe('未找到匹配内容');
  });
});

describe('nextCurrent / prevCurrent（环绕流转）', () => {
  it('next 递增、末位回绕到首位', () => {
    expect(nextCurrent(0, 3)).toBe(1);
    expect(nextCurrent(2, 3)).toBe(0);
  });

  it('prev 递减、首位回绕到末位', () => {
    expect(prevCurrent(2, 3)).toBe(1);
    expect(prevCurrent(0, 3)).toBe(2);
  });

  it('total=0 → 原值返回（无命中不流转）', () => {
    expect(nextCurrent(0, 0)).toBe(0);
    expect(prevCurrent(0, 0)).toBe(0);
    expect(nextCurrent(5, 0)).toBe(5);
  });

  it('单命中恒原位', () => {
    expect(nextCurrent(0, 1)).toBe(0);
    expect(prevCurrent(0, 1)).toBe(0);
  });
});