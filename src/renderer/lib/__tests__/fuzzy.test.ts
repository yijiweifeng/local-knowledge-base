/**
 * 模糊匹配纯函数单测（C22/C24 共享模块，T03；node 环境零依赖）：
 * 打分次序恒序（全等 > 前缀 > 子串 > 子序列，断言次序关系而非绝对分值）、大小写不敏感、
 * 中文标题字符子序列（含混合中英）、空查询基线不截断、fuzzyRank limit 截断与同分稳定序、
 * 不匹配返回 null、代理对字符（emoji）不切断。
 */
import { describe, it, expect } from 'vitest';
import { fuzzyRank, fuzzyScore, type FuzzyItem } from '../fuzzy';

describe('fuzzyScore 打分层级恒序', () => {
  const target = '中文标题测试';

  it('全等 > 前缀 > 子串 > 子序列（同一目标、不同命中层级）', () => {
    const exact = fuzzyScore('中文标题测试', target)!;
    const prefix = fuzzyScore('中文', target)!;
    const substring = fuzzyScore('标题', target)!;
    const subsequence = fuzzyScore('中试', target)!;
    expect(subsequence).not.toBeNull();
    expect(exact).toBeGreaterThan(prefix);
    expect(prefix).toBeGreaterThan(substring);
    expect(substring).toBeGreaterThan(subsequence);
    expect(exact).toBe(100000); // 全等无长度罚分
  });

  it('层级差远大于位置/长度罚分（前缀命中即使靠后也胜过子串深位）', () => {
    // 前缀罚分最多为长度差；子串位置罚分 idx*100 —— 构造长目标验证层级恒定
    const long = 'aaaaaaaaaab';
    const prefixHit = fuzzyScore('a', long)!; // 前缀，位置 0
    const substringDeep = fuzzyScore('ab', 'aaaaaaaaab')!; // 子串，深位
    expect(prefixHit).toBeGreaterThan(substringDeep);
    expect(fuzzyScore('b', 'bbbbbbbbab')!).toBeGreaterThan(fuzzyScore('bb', 'bbbbab')! - 1000);
  });

  it('不匹配返回 null', () => {
    expect(fuzzyScore('xyz', '中文标题测试')).toBeNull();
    expect(fuzzyScore('中销', '中文标题测试')).toBeNull(); // 顺序颠倒的子序列不命中
    expect(fuzzyScore('abc', '')).toBeNull(); // 空目标不匹配非空查询
  });

  it('空查询（含纯空白）返回基线分 0', () => {
    expect(fuzzyScore('', '任何文本')).toBe(0);
    expect(fuzzyScore('   ', '任何文本')).toBe(0);
  });

  it('query 两端空白被 trim 后参与打分', () => {
    expect(fuzzyScore(' 中文 ', '中文标题测试')).toBe(fuzzyScore('中文', '中文标题测试'));
  });
});

describe('fuzzyScore 大小写与字符集', () => {
  it('大小写不敏感（两侧 toLowerCase）', () => {
    expect(fuzzyScore('ABC', 'abc')).toBe(100000);
    expect(fuzzyScore('abc', 'ABC')).toBe(100000);
    const upper = fuzzyScore('mod', 'MyModule')!;
    const lower = fuzzyScore('mod', 'mymodule')!;
    expect(upper).toBe(lower);
    expect(upper).not.toBeNull();
  });

  it('中文标题按字符子序列命中（混合中英）', () => {
    // 纯中文子序列
    expect(fuzzyScore('报销', '本月报销流程说明')).not.toBeNull();
    // 中英混合子序列：V…3…程
    const mixed = fuzzyScore('v3程', 'Vue3 入门教程');
    expect(mixed).not.toBeNull();
    expect(mixed!).toBeGreaterThan(0);
    // 中文前缀 > 中文子串 > 中文子序列
    const exact = fuzzyScore('报销流程', '报销流程')!;
    const prefix = fuzzyScore('报销', '报销流程说明')!;
    const substring = fuzzyScore('流程', '本月报销流程说明')!;
    const subsequence = fuzzyScore('报程', '报销流程说明')!;
    expect(exact).toBeGreaterThan(prefix);
    expect(prefix).toBeGreaterThan(substring);
    expect(substring).toBeGreaterThan(subsequence);
  });

  it('代理对字符（emoji）不切断：码点级操作', () => {
    // 🚀 是代理对；按码点子序列应命中「任…划」且 emoji 整体作为一个码点参与
    const score = fuzzyScore('任划', '任务🚀划');
    expect(score).not.toBeNull();
    // emoji 本身作为查询应子串命中（若按 UTF-16 单元迭代会被切断而失配）
    expect(fuzzyScore('🚀', '任务🚀计划')).not.toBeNull();
    expect(fuzzyScore('划', '任务🚀计划')).not.toBeNull();
  });
});

describe('fuzzyRank 排序与截断', () => {
  const items: FuzzyItem<number>[] = [
    { text: '报销流程', value: 1 },
    { text: '本月报销单', value: 2 },
    { text: '差旅报销', value: 3 },
    { text: '会议记录', value: 4 } // 不匹配，应被剔除
  ];

  it('按分数降序，不匹配条目剔除', () => {
    const ranked = fuzzyRank('报销', items, 10);
    // 报销流程（前缀 89998）> 差旅报销（子串 idx2，目标短长度罚分小 79798）> 本月报销单（子串 idx2，罚分大 79797）
    expect(ranked.map((m) => m.item)).toEqual([1, 3, 2]);
    const scores = ranked.map((m) => m.score);
    expect(scores[0]).toBeGreaterThanOrEqual(scores[1]);
    expect(scores[1]).toBeGreaterThanOrEqual(scores[2]);
  });

  it('limit 截断：只返回前 limit 条', () => {
    const ranked = fuzzyRank('报销', items, 2);
    expect(ranked).toHaveLength(2);
    expect(ranked[0].score).toBeGreaterThanOrEqual(ranked[1].score);
  });

  it('同分稳定：保持输入序', () => {
    const same: FuzzyItem<string>[] = [
      { text: 'aaa', value: 'first' },
      { text: 'aaa', value: 'second' },
      { text: 'aaa', value: 'third' }
    ];
    const ranked = fuzzyRank('aaa', same, 10);
    expect(ranked.map((m) => m.item)).toEqual(['first', 'second', 'third']);
  });

  it('空查询：全部条目基线分 0、保持输入序、不截断（默认内容由调用方自定）', () => {
    const ranked = fuzzyRank('', items, 2);
    expect(ranked).toHaveLength(items.length); // 不截断
    expect(ranked.map((m) => m.item)).toEqual([1, 2, 3, 4]);
    expect(ranked.every((m) => m.score === 0)).toBe(true);
  });

  it('携带原值：value 为原始对象引用', () => {
    const notes = [{ id: 'a' }, { id: 'b' }];
    const ranked = fuzzyRank('a', notes.map((n) => ({ text: n.id, value: n })), 5);
    expect(ranked[0].item).toBe(notes[0]);
  });
});