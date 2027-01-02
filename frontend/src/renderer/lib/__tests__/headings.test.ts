/**
 * C03 标题提取与折叠纯函数单测（批次 2 T01，设计 1.11 表 T01 行全覆盖；node 环境零 DOM）：
 * ATX/Setext 识别、围栏与行内代码排除、缩进代码、orderIndex 不合并、空态、
 * normalizeHeadingText 剥离口径、headingKey 格式、computeCollapseSpans 折叠区间、
 * findContainingCollapsedKeys 包含判定、computeActiveHeadingIndex 阈值语义。
 */
import { describe, it, expect } from 'vitest';
import {
  computeActiveHeadingIndex,
  computeCollapseSpans,
  extractHeadings,
  findContainingCollapsedKeys,
  headingKey,
  normalizeHeadingText,
  type HeadingInfo
} from '../headings';

/** 构造测试用标题条目（key 走单一事实源函数） */
function mk(level: number, text: string, orderIndex = 0): HeadingInfo {
  return { level, text, orderIndex, key: headingKey(level, text, orderIndex) };
}

describe('extractHeadings · ATX 记法', () => {
  it('H1–H6 全层级识别（层级与文本正确）', () => {
    const body = ['# 一', '## 二', '### 三', '#### 四', '##### 五', '###### 六'].join('\n');
    const headings = extractHeadings(body);
    expect(headings.map((h) => h.level)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(headings.map((h) => h.text)).toEqual(['一', '二', '三', '四', '五', '六']);
  });

  it('≤3 前导空格合法；7 个以上 # 不是标题；# 后无空格不是标题', () => {
    expect(extractHeadings('   # 三空格').map((h) => h.level)).toEqual([1]);
    expect(extractHeadings('    # 四空格缩进代码')).toEqual([]);
    expect(extractHeadings('####### 七个井号')).toEqual([]);
    expect(extractHeadings('#紧挨无空格')).toEqual([]);
  });

  it('收尾 # 串去除（## 标题 ## 合法）；纯 # 内容记空文本仍为标题', () => {
    const headings = extractHeadings('## 标题 ##\n#\n## ###');
    expect(headings.map((h) => h.text)).toEqual(['标题', '', '']);
    expect(headings.map((h) => h.level)).toEqual([2, 1, 2]);
  });
});

describe('extractHeadings · Setext 记法', () => {
  it('= 下划线 → H1；- 下划线 → H2', () => {
    const headings = extractHeadings('标题一\n=====\n标题二\n-----');
    expect(headings).toEqual([
      mk(1, '标题一'),
      mk(2, '标题二')
    ]);
  });

  it('下划线可带 ≤3 前导空格与尾随空白；4 空格缩进下划线不是标题', () => {
    expect(extractHeadings('标题\n===  ').map((h) => h.level)).toEqual([1]);
    expect(extractHeadings('   标题\n   ---').map((h) => h.level)).toEqual([2]);
    expect(extractHeadings('标题\n    ---')).toEqual([]); // 缩进代码口径
  });

  it('`---` 前为空行/文档首行 → thematic break 不判标题', () => {
    expect(extractHeadings('---\n正文')).toEqual([]); // 文档首行
    expect(extractHeadings('正文\n\n---')).toEqual([]); // 空行相隔
    expect(extractHeadings('正文\n   \n---')).toEqual([]); // 纯空白行
  });

  it('上方为标题/下划线/围栏行时不判 Setext 标题', () => {
    expect(extractHeadings('# 标题\n---')).toEqual([mk(1, '标题')]); // --- 是 hr 不是下划线
    expect(extractHeadings('A\n===\n---')).toEqual([mk(1, 'A')]); // 连续下划线：第二个不是标题
  });

  it('懒延续多行段落合并为一条标题（remark 整段成标题同口径）', () => {
    const headings = extractHeadings('第一行\n第二行\n===');
    expect(headings).toEqual([mk(1, '第一行 第二行')]);
    expect(extractHeadings('段落一\n\n段落二\n---')).toEqual([mk(2, '段落二')]); // 空行隔断：只合并紧邻行
  });
});

describe('extractHeadings · 代码围栏与行内代码排除', () => {
  it('``` 围栏内 # 行与 Setext 下划线一律排除', () => {
    const body = ['# 真实', '', '```js', '# 假标题', '===', '```', '', '## 真实二'].join('\n');
    const headings = extractHeadings(body);
    expect(headings.map((h) => h.text)).toEqual(['真实', '真实二']);
  });

  it('~~~ 围栏同样排除；闭围栏须同字符且长度 ≥ 开围栏', () => {
    expect(extractHeadings(['~~~', '# 假', '~~~', '# 真'].join('\n')).map((h) => h.text)).toEqual(['真']);
    // 开 4 闭 3：长度不足不闭合 → 后续全部在围栏内
    expect(extractHeadings(['````', '# 假', '```', '# 也在围栏内'].join('\n'))).toEqual([]);
    // 开 ``` 闭 ~~~：字符不匹配不闭合
    expect(extractHeadings(['```', '# 假', '~~~', '# 也在围栏内'].join('\n'))).toEqual([]);
    // 开 ``` 闭 ````：长度 ≥ 即闭合
    expect(extractHeadings(['```', '# 假', '````', '# 真'].join('\n')).map((h) => h.text)).toEqual(['真']);
  });

  it('未闭合围栏：其后所有行排除至文档尾', () => {
    expect(extractHeadings(['# 真', '```', '# 假'].join('\n')).map((h) => h.text)).toEqual(['真']);
  });

  it('行内代码中的 # 不构成误提取（含跨行反引号场景）', () => {
    expect(extractHeadings('`# 示例`')).toEqual([]);
    expect(extractHeadings('`# 第一行\n第二行`')).toEqual([]);
    // ATX 标题内的行内代码：文本保留反引号原文，归一化后剥离（两侧同口径）
    const headings = extractHeadings('# `code`');
    expect(headings).toEqual([mk(1, '`code`')]);
    expect(headings[0].key).toBe('1|code|0');
  });
});

describe('extractHeadings · orderIndex 与空态', () => {
  it('同名标题按出现次序递增 orderIndex，不合并（OQ1）', () => {
    const headings = extractHeadings('## A\n正文\n## A\n正文\n## A');
    expect(headings.map((h) => h.orderIndex)).toEqual([0, 1, 2]);
    expect(headings.map((h) => h.key)).toEqual(['2|A|0', '2|A|1', '2|A|2']);
  });

  it('同文本不同层级：各自分组独立计数', () => {
    const headings = extractHeadings('# A\n## A\n### A');
    expect(headings.map((h) => h.key)).toEqual(['1|A|0', '2|A|0', '3|A|0']);
  });

  it('空正文/纯文本/无标题/仅围栏 → 空数组', () => {
    expect(extractHeadings('')).toEqual([]);
    expect(extractHeadings('普通段落\n另一段')).toEqual([]);
    expect(extractHeadings(['```', '无标题', '```'].join('\n'))).toEqual([]);
  });
});

describe('normalizeHeadingText（提取器与 rehype 插件共用口径）', () => {
  it('剥离强调/删除线/行内代码记号', () => {
    expect(normalizeHeadingText('**粗** 与 *斜*')).toBe('粗 与 斜');
    expect(normalizeHeadingText('__下__ ~~删~~')).toBe('下 删');
    expect(normalizeHeadingText('`code` 文本')).toBe('code 文本');
  });

  it('图片整段弃；链接保留锚文本', () => {
    expect(normalizeHeadingText('![alt](media/a.png)')).toBe('');
    expect(normalizeHeadingText('前 ![alt](media/a.png) 后')).toBe('前 后');
    expect(normalizeHeadingText('[锚文本](http://example.com)')).toBe('锚文本');
  });

  it('HTML 标签剥离；行首标题/引用/列表记号剥离', () => {
    expect(normalizeHeadingText('<b>加粗</b>文本')).toBe('加粗文本');
    expect(normalizeHeadingText('# 残留井号')).toBe('残留井号');
    expect(normalizeHeadingText('> 引用行')).toBe('引用行');
    expect(normalizeHeadingText('- 列表项')).toBe('列表项');
    expect(normalizeHeadingText('1. 有序项')).toBe('有序项');
  });

  it('折叠连续空白为单空格并 trim', () => {
    expect(normalizeHeadingText('  a   b\t\nc  ')).toBe('a b c');
  });

  it('综合：提取器原始行与插件 textContent 两侧归一后一致', () => {
    // 提取器侧输入原始行文本；插件侧输入渲染后 textContent（**bold** → bold）
    expect(normalizeHeadingText('**bold** 与 `code`')).toBe(normalizeHeadingText('bold 与 code'));
    expect(normalizeHeadingText('[link](http://x) done')).toBe(normalizeHeadingText('link done'));
  });
});

describe('headingKey 格式（单一事实源）', () => {
  it('<level>|<归一化文本>|<orderIndex>', () => {
    expect(headingKey(2, '标题', 0)).toBe('2|标题|0');
    expect(headingKey(1, '**粗**', 3)).toBe('1|粗|3'); // 文本经归一化
  });
});

describe('computeCollapseSpans（折叠区间）', () => {
  // A(1) → B(2) → C(2) → D(1)
  const hs = [mk(1, 'A'), mk(2, 'B'), mk(2, 'C'), mk(1, 'D')];

  it('折叠 H2：隐藏至下一同级/更高级标题（B → 止于 C）', () => {
    expect(computeCollapseSpans(hs, [hs[1].key])).toEqual([{ startKey: hs[1].key, stopKey: hs[2].key }]);
  });

  it('折叠末标题：无下一标题 → stopKey=null（至文档尾）', () => {
    expect(computeCollapseSpans(hs, [hs[3].key])).toEqual([{ startKey: hs[3].key, stopKey: null }]);
  });

  it('折叠 H1：跨同级子节隐藏至下一 H1（A → 止于 D）', () => {
    expect(computeCollapseSpans(hs, [hs[0].key])).toEqual([{ startKey: hs[0].key, stopKey: hs[3].key }]);
  });

  it('折叠 C：止于更高级 D', () => {
    expect(computeCollapseSpans(hs, [hs[2].key])).toEqual([{ startKey: hs[2].key, stopKey: hs[3].key }]);
  });

  it('多折叠并存：逐 key 各出一 span；同名标题边界按 key 精确区分', () => {
    const dup = [mk(2, 'A', 0), mk(2, 'A', 1), mk(1, 'B')];
    expect(computeCollapseSpans(dup, [dup[0].key])).toEqual([{ startKey: '2|A|0', stopKey: '2|A|1' }]);
    expect(computeCollapseSpans(hs, [hs[1].key, hs[3].key])).toHaveLength(2);
  });

  it('未折叠/不存在的 key：无 span', () => {
    expect(computeCollapseSpans(hs, [])).toEqual([]);
    expect(computeCollapseSpans(hs, ['9|不存在|0'])).toEqual([]);
  });
});

describe('findContainingCollapsedKeys（大纲点击自动展开判定）', () => {
  // A(1) → B(2) → X(3) → Y(3) → C(2) → D(1)
  const hs = [mk(1, 'A'), mk(2, 'B'), mk(3, 'X'), mk(3, 'Y'), mk(2, 'C'), mk(1, 'D')];

  it('目标在折叠区间内：命中该折叠 key', () => {
    // 折叠 B（H2）：隐藏 B 后至下一 level≤2 标题（C）前 → X、Y 均在区间内
    expect(findContainingCollapsedKeys(hs[2].key, [hs[1].key], hs)).toEqual([hs[1].key]);
    expect(findContainingCollapsedKeys(hs[3].key, [hs[1].key], hs)).toEqual([hs[1].key]);
  });

  it('目标是折叠边界标题本身：不在隐藏区间（边界恒可见）→ 空', () => {
    expect(findContainingCollapsedKeys(hs[4].key, [hs[1].key], hs)).toEqual([]); // C 是 B 的 stop 边界
  });

  it('目标不在任何折叠区间内 / 未折叠 / key 不存在 → 空', () => {
    expect(findContainingCollapsedKeys(hs[2].key, [], hs)).toEqual([]);
    expect(findContainingCollapsedKeys('9|无|0', [hs[1].key], hs)).toEqual([]);
  });

  it('折叠更高级标题：区间覆盖其下全部子节', () => {
    // 折叠 A（H1）：隐藏至下一 level≤1 标题（D）前 → X、Y、C 均命中
    expect(findContainingCollapsedKeys(hs[4].key, [hs[0].key], hs)).toEqual([hs[0].key]);
    expect(findContainingCollapsedKeys(hs[2].key, [hs[0].key], hs)).toEqual([hs[0].key]);
  });

  it('嵌套折叠并存：同时命中外层与内层（逐层展开）', () => {
    // A(1) → B(2) → X(3) → Y(4) → C(2)：折叠 B（止于 C）与 X（止于 C），Y 处于两者区间内
    const nested = [mk(1, 'A'), mk(2, 'B'), mk(3, 'X'), mk(4, 'Y'), mk(2, 'C')];
    const result = findContainingCollapsedKeys(nested[3].key, [nested[1].key, nested[2].key], nested);
    expect(result).toEqual([nested[1].key, nested[2].key]);
  });
});

describe('computeActiveHeadingIndex（scroll spy 阈值语义）', () => {
  const tops = [10, 50, 90];

  it('最后一个 top ≤ 视口顶 + 阈值的索引', () => {
    expect(computeActiveHeadingIndex(tops, 0, 24)).toBe(0); // 10 ≤ 24，50 > 24
    expect(computeActiveHeadingIndex(tops, 40, 24)).toBe(1); // 50 ≤ 64，90 > 64
    expect(computeActiveHeadingIndex(tops, 100, 24)).toBe(2); // 全部 ≤ 124
  });

  it('无命中 → -1（面板层高亮首项）；空数组 → -1', () => {
    expect(computeActiveHeadingIndex(tops, -100, 24)).toBe(-1);
    expect(computeActiveHeadingIndex([], 0, 24)).toBe(-1);
  });
});