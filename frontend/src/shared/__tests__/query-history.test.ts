/**
 * pushQuery 纯函数单测（0.13.0 批次 5-2 C47，设计 1.8.1 口径逐项钉死）：
 * trim 空串忽略返原引用 / 去重（大小写敏感、新入置顶原样）/ 上限 QUERY_HISTORY_MAX 截断 /
 * 不可变（新数组）/ 连续推送序。
 * removeQuery 单测（0.14.0 批次 3 C61，设计 1.4.2）：存在剔除新数组 / 不存在原引用直返 /
 * trim 口径 / 大小写敏感 / 不可变。
 */
import { describe, it, expect } from 'vitest';
import { pushQuery, removeQuery } from '../query-history';
import { QUERY_HISTORY_MAX } from '../constants';

describe('pushQuery（0.13.0 批次 5-2 C47 搜索历史维护）', () => {
  it('空串/纯空白 trim 后为空 → 原数组引用直返（不写入语义）', () => {
    const history = ['报销'];
    expect(pushQuery(history, '')).toBe(history); // 原引用（非新数组）
    expect(pushQuery(history, '   ')).toBe(history);
    const empty: string[] = [];
    expect(pushQuery(empty, '  ')).toBe(empty); // 空历史同规则（原引用直返）
  });

  it('trim 后入列：前后空白剥离、原样保留（新入置顶）', () => {
    const next = pushQuery(['季度'], '  报销流程  ');
    expect(next).toEqual(['报销流程', '季度']);
  });

  it('去重 = trim 后大小写敏感比对：重复词前置置顶、其余原样保留', () => {
    const next = pushQuery(['报销', '季度', '报销流程'], '报销');
    expect(next).toEqual(['报销', '季度', '报销流程']);
    // 大小写敏感：'ABC' 与 'abc' 视为不同词（各自保留）
    const mixed = pushQuery(['ABC'], 'abc');
    expect(mixed).toEqual(['abc', 'ABC']);
  });

  it('去重为 trim 后全等比对：内部空格不同的词各自保留；全等词旧项被新入 trim 形态替换置顶', () => {
    // '报销 流程' 与 '报销流程' trim 后仍不等（内部空格保留）→ 各自成词
    expect(pushQuery(['报销 流程', '季度'], ' 报销流程 ')).toEqual(['报销流程', '报销 流程', '季度']);
    // 全等去重：新入项以 trim 形态置顶（历史项本就为 trim 形态，替换后位置最前）
    expect(pushQuery(['报销流程', '季度'], '  报销流程 ')).toEqual(['报销流程', '季度']);
  });

  it(`上限 ${QUERY_HISTORY_MAX}：超限截断最旧，最近在前`, () => {
    let history: string[] = [];
    for (let i = 1; i <= QUERY_HISTORY_MAX + 3; i++) {
      history = pushQuery(history, `q${i}`);
    }
    expect(history).toHaveLength(QUERY_HISTORY_MAX);
    expect(history[0]).toBe(`q${QUERY_HISTORY_MAX + 3}`); // 最新在最前
    expect(history).not.toContain('q1'); // 最早记录被淘汰
    expect(history).not.toContain('q2');
    expect(history[QUERY_HISTORY_MAX - 1]).toBe('q4');
  });

  it('不可变：输入数组零改动（返回新数组；原地修改红线）', () => {
    const history = ['季度', '报销'];
    const snapshot = [...history];
    const next = pushQuery(history, '年度');
    expect(history).toEqual(snapshot); // 输入原样
    expect(next).not.toBe(history); // 新数组
    expect(next[0]).toBe('年度');
  });

  it('连续推送序：MRU 语义（每次新入置顶，既有项相对序保持）', () => {
    let history: string[] = [];
    history = pushQuery(history, 'a');
    history = pushQuery(history, 'b');
    history = pushQuery(history, 'c');
    expect(history).toEqual(['c', 'b', 'a']);
    history = pushQuery(history, 'a'); // 重推 a → 置顶
    expect(history).toEqual(['a', 'c', 'b']);
  });
});

describe('removeQuery（0.14.0 批次 3 C61 搜索历史单项删除）', () => {
  it('存在 → 剔除后新数组；其余项相对序保持', () => {
    const next = removeQuery(['报销', '季度', '报销流程'], '季度');
    expect(next).toEqual(['报销', '报销流程']);
  });

  it('不存在 → 原数组引用直返（no-op，零 IO 语义）', () => {
    const history = ['报销', '季度'];
    expect(removeQuery(history, '不存在')).toBe(history); // 原引用（非新数组）
  });

  it('trim 口径：前后空白剥离后比对（与 pushQuery 同款）', () => {
    expect(removeQuery(['报销', '季度'], ' 报销 ')).toEqual(['季度']);
  });

  it('大小写敏感：不同大小写视为不同词（pushQuery 去重口径同款）', () => {
    const history = ['ABC', 'abc'];
    expect(removeQuery(history, 'abc')).toEqual(['ABC']); // 仅剔 abc
    expect(removeQuery(history, 'ABC')).toEqual(['abc']); // 仅剔 ABC
  });

  it('trim 空串/纯空白 → no-op 原引用直返', () => {
    const history = ['报销'];
    expect(removeQuery(history, '')).toBe(history);
    expect(removeQuery(history, '   ')).toBe(history);
  });

  it('不可变：输入数组零改动（命中时返回新数组；原地修改红线）', () => {
    const history = ['季度', '报销'];
    const snapshot = [...history];
    const next = removeQuery(history, '季度');
    expect(history).toEqual(snapshot); // 输入原样
    expect(next).not.toBe(history); // 新数组
  });
});