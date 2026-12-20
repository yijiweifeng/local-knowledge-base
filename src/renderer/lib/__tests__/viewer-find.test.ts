/**
 * C37 文内搜索匹配规划纯函数单测（50 迭代计划批次 1 T05，设计 1.8.1 口径钉死）：
 * 大小写不敏感子串、多命中区间计划（文档序/连续命中不重叠）、空查询 → []、
 * formatFindCount 两态（'3/17'/'未找到匹配内容'；空查询空串态为 ViewerFindBar 组件层规则）、
 * next/prev 环绕流转（total=0 原值/边界回绕）、CJK 与 UTF-16 偏移口径。
 */
import { describe, it, expect } from 'vitest';
import { planTextMatches, countTextMatches, formatFindCount, nextCurrent, prevCurrent, validateFindQuery } from '../viewer-find';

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

// ---- 0.14.0 批次 3 C54 增量（设计 1.9.1）：options 第三参只增不改——缺省 = 现状口径
// 字节级零回归；caseSensitive 敏感子串；regex gi/g flags（默认不敏感、Aa 叠加去 i）；
// 无效正则 []；零宽防御；特殊字符正则语义；中英混排 UTF-16 偏移；普通词一致性迁移安全网 ----

describe('planTextMatches/countTextMatches options 三态（0.14.0 批次 3 C54）', () => {
  it('缺省 options = 现状口径字节级零回归（大小写不敏感子串——C37 行为钉死）', () => {
    expect(planTextMatches('Hello World hello', 'hello')).toEqual([[0, 5], [12, 17]]);
    expect(planTextMatches('Hello World hello', 'hello', undefined)).toEqual([[0, 5], [12, 17]]);
    expect(planTextMatches('Hello World hello', 'hello', {})).toEqual([[0, 5], [12, 17]]);
    expect(countTextMatches('Hello hello', 'hello')).toBe(2);
  });

  it('caseSensitive 敏感子串：大小写不同形不命中（Aa 开关）', () => {
    expect(planTextMatches('Work work WORK', 'work', { caseSensitive: true })).toEqual([[5, 9]]);
    expect(planTextMatches('Work work', 'Work', { caseSensitive: true })).toEqual([[0, 4]]);
  });

  it('敏感与缺省对照：仅大小写差异命中消失（缺省全命中）', () => {
    expect(countTextMatches('colouR Color color', 'color')).toBe(2); // 缺省不敏感 → Color/color 2 处（colouR 含 u 非 color 形）
    expect(countTextMatches('colouR Color color', 'color', { caseSensitive: true })).toBe(1); // 仅末位全等
  });

  it('regex 默认 gi（不敏感全局）：colou?r 量词语义命中两形态 + 大写形态', () => {
    expect(planTextMatches('color colour COLORS', 'colou?r', { regex: true })).toEqual([[0, 5], [6, 12], [13, 18]]);
  });

  it('regex + caseSensitive 叠加去 i（g flag）：仅精确大小写命中（OQ2 口径）', () => {
    expect(planTextMatches('color COLOR', 'colou?r', { regex: true, caseSensitive: true })).toEqual([[0, 5]]);
  });

  it('无效正则 → []（不抛——构造异常捕获；有效性信号由 validateFindQuery 承载）', () => {
    expect(planTextMatches('abc', '([', { regex: true })).toEqual([]);
    expect(countTextMatches('abc', '([', { regex: true })).toBe(0);
    expect(planTextMatches('abc', '*', { regex: true })).toEqual([]);
  });

  it('零宽匹配防御：空匹配跳过不产出区间（lastIndex 推进防死循环——口径单测钉死）', () => {
    // 'ba' 查 'a*'：位置 0 零宽空匹配（防御跳过）→ 位置 1 命中 'a' → 末位零宽（防御跳过）
    expect(planTextMatches('ba', 'a*', { regex: true })).toEqual([[1, 2]]);
    // 前瞻零宽：'a(?=x)' 仅 'ax' 处产出实区间
    expect(planTextMatches('ay ax', 'a(?=x)', { regex: true })).toEqual([[3, 4]]);
  });

  it('正则特殊字符按正则语义原文（不转义——query 原文作 pattern；子串口径字面 0 命中对照）', () => {
    expect(planTextMatches('color colour', 'colou?r')).toEqual([]); // 缺省子串：'?' 字面 → 无命中
    expect(planTextMatches('color colour', 'colou?r', { regex: true })).toEqual([[0, 5], [6, 12]]);
    expect(planTextMatches('abc aXC', 'a.c', { regex: true })).toEqual([[0, 3], [4, 7]]); // . 通配
  });

  it('中英混排 UTF-16 偏移口径与子串同构（代理对计数；span 包裹机制零改动复用基础）', () => {
    const text = '报销🚀流程'; // 🚀 U+1F680 = 2 个 UTF-16 单元（索引 2-3）
    expect(planTextMatches(text, '流程')).toEqual([[4, 6]]); // 子串缺省
    expect(planTextMatches(text, '流程', { regex: true })).toEqual([[4, 6]]); // 正则同构
    expect(planTextMatches(text, '报销', { caseSensitive: true })).toEqual([[0, 2]]);
  });

  it('正则与普通词一致性断言：无正则元字符词上 regex 模式与缺省口径命中对完全一致（迁移安全网）', () => {
    const text = 'Hello World hello world';
    expect(planTextMatches(text, 'hello', { regex: true })).toEqual(planTextMatches(text, 'hello'));
    expect(planTextMatches(text, 'Hello', { regex: true })).toEqual(planTextMatches(text, 'Hello'));
    expect(planTextMatches(text, 'world', { regex: true, caseSensitive: true })).toEqual(
      planTextMatches(text, 'world', { caseSensitive: true })
    );
  });

  it('空查询三态一致：trim 空 → []（各模式口径不变）', () => {
    expect(planTextMatches('abc', '   ', { regex: true })).toEqual([]);
    expect(planTextMatches('abc', '', { caseSensitive: true })).toEqual([]);
    expect(planTextMatches('abc', '  ', { regex: true, caseSensitive: true })).toEqual([]);
  });

  it('countTextMatches options 透传同构（重放与计数区共用口径）', () => {
    expect(countTextMatches('color colour', 'colou?r', { regex: true })).toBe(2);
    expect(countTextMatches('Work work', 'work', { caseSensitive: true })).toBe(1);
  });
});

describe('validateFindQuery（0.14.0 批次 3 C54 正则有效性判定——组件层文案单一来源）', () => {
  it('regex 未开 → 恒 true（子串模式无构造异常——Aa 单独开亦 true）', () => {
    expect(validateFindQuery('([')).toBe(true);
    expect(validateFindQuery('([', { caseSensitive: true })).toBe(true);
    expect(validateFindQuery('([', undefined)).toBe(true);
  });

  it('regex 开 + 合法 pattern → true', () => {
    expect(validateFindQuery('colou?r', { regex: true })).toBe(true);
    expect(validateFindQuery('[a-z]+', { regex: true })).toBe(true);
  });

  it('regex 开 + 无效 pattern → false（「正则表达式无效」文案判定基础）', () => {
    expect(validateFindQuery('([', { regex: true })).toBe(false);
    expect(validateFindQuery('*', { regex: true })).toBe(false);
    expect(validateFindQuery('[', { regex: true })).toBe(false);
    expect(validateFindQuery('a{2,1}', { regex: true })).toBe(false);
  });

  it('trim 口径与 planTextMatches 同构（首尾空白包裹的合法 pattern 仍有效）', () => {
    expect(validateFindQuery('  a+  ', { regex: true })).toBe(true);
  });
});