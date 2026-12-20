/**
 * lineDiff LCS 行级差异单测（0.16.0 批次 5 C74，T09，设计 §1.4/§1.7——全形态钉死）：
 * 纯增/纯删/混合/单空/双空/完全相同/重复行歧义（LCS 标准语义）/保序子序列正确性/
 * prevIndex·nextIndex 归属；计数行文案组合（+0/−0/无变化）。
 * 分支来源口径（batch2 P3-2 纪律）：add/del/same/无变化以 kind + 计数文案逐字区分。
 */
import { describe, it, expect } from 'vitest';
import { lineDiff, buildDiffSummaryLine, DIFF_LEGEND_LINE, type DiffRow } from '../text-diff';

/** 取 kind 序列（形态断言便捷） */
function kinds(rows: DiffRow[]): string[] {
  return rows.map((r) => r.kind);
}

describe('lineDiff 边界形态（C74）', () => {
  it('双空 → []（零行零差异）', () => {
    expect(lineDiff([], [])).toEqual([]);
  });

  it('单空：prev 空 → 全 add；next 空 → 全 del', () => {
    const addAll = lineDiff([], ['a', 'b']);
    expect(kinds(addAll)).toEqual(['add', 'add']);
    expect(addAll.map((r) => r.text)).toEqual(['a', 'b']);
    expect(addAll[0]!.nextIndex).toBe(0);
    expect(addAll[0]!.prevIndex).toBeUndefined();
    const delAll = lineDiff(['a', 'b'], []);
    expect(kinds(delAll)).toEqual(['del', 'del']);
    expect(delAll[0]!.prevIndex).toBe(0);
    expect(delAll[0]!.nextIndex).toBeUndefined();
  });

  it('完全相同 → 全 same（prevIndex/nextIndex 双归属）', () => {
    const rows = lineDiff(['a', 'b', 'c'], ['a', 'b', 'c']);
    expect(kinds(rows)).toEqual(['same', 'same', 'same']);
    expect(rows[2]).toEqual({ kind: 'same', text: 'c', prevIndex: 2, nextIndex: 2 });
  });

  it('纯增（中段插入）：same 前后包裹 + add 归属', () => {
    const rows = lineDiff(['a', 'c'], ['a', 'b', 'c']);
    expect(kinds(rows)).toEqual(['same', 'add', 'same']);
    expect(rows[1]).toEqual({ kind: 'add', text: 'b', nextIndex: 1 });
  });

  it('纯删（中段删除）：del 归属 + same 包裹', () => {
    const rows = lineDiff(['a', 'b', 'c'], ['a', 'c']);
    expect(kinds(rows)).toEqual(['same', 'del', 'same']);
    expect(rows[1]).toEqual({ kind: 'del', text: 'b', prevIndex: 1 });
  });
});

describe('lineDiff LCS 正确性（保序子序列钉死）', () => {
  it('混合增删：同文行序保持（LCS 保序——子序列不重排）', () => {
    const prev = ['标题', '正文一', '正文二', '结尾'];
    const next = ['标题', '正文一改', '正文二', '新增行', '结尾'];
    const rows = lineDiff(prev, next);
    expect(kinds(rows)).toEqual(['same', 'del', 'add', 'same', 'add', 'same']);
    // same 行文本序 = 两侧公共子序列（标题/正文二/结尾 保序）
    expect(rows.filter((r) => r.kind === 'same').map((r) => r.text)).toEqual(['标题', '正文二', '结尾']);
  });

  it('重复行歧义：LCS 标准语义（重复行按最长公共子序列匹配，不贪心错位）', () => {
    // prev 两个 'x'、next 一个 'x'——LCS = 1；输出 1 same + 1 del（另一 x 判 del）
    const rows = lineDiff(['x', 'x'], ['x']);
    expect(kinds(rows)).toEqual(['same', 'del']);
    // 经典交叉例：a-b vs b-a（LCS = 1——保序而非贪心）
    const cross = lineDiff(['a', 'b'], ['b', 'a']);
    const sameCount = cross.filter((r) => r.kind === 'same').length;
    expect(sameCount).toBe(1); // LCS(['a','b'],['b','a']) = 1
  });

  it('多段增删交错：kind 序列与索引归属一致（头部增 + 公共段 + 尾部删增）', () => {
    const prev = ['p1', 'p2', 'p3'];
    const next = ['n0', 'p1', 'p2', 'n3'];
    const rows = lineDiff(prev, next);
    expect(kinds(rows)).toEqual(['add', 'same', 'same', 'del', 'add']); // p3 删与 n3 增在尾部分列
    expect(rows[0]!.nextIndex).toBe(0); // 头部 add n0
    expect(rows[1]!.prevIndex).toBe(0);
    expect(rows[1]!.nextIndex).toBe(1);
    expect(rows[3]!.prevIndex).toBe(2); // del p3
    expect(rows[4]!.nextIndex).toBe(3); // add n3
  });

  it('空白差异如实呈现：空白行与实义行零归一（OQ2⑦ 诚实口径）', () => {
    const rows = lineDiff(['a', ''], ['a', ' ']); // 空串 vs 单空格 → del + add
    expect(kinds(rows)).toEqual(['same', 'del', 'add']);
  });
});

describe('计数行/图例行文案（C74 定稿逐字）', () => {
  it('+0/−0 → 「与当前版本对比：无内容变化」', () => {
    expect(buildDiffSummaryLine(0, 0)).toBe('与当前版本对比：无内容变化');
  });

  it('有变化 → 「与当前版本对比：新增 {n} 行 · 删除 {m} 行」（含单侧为零形态）', () => {
    expect(buildDiffSummaryLine(3, 2)).toBe('与当前版本对比：新增 3 行 · 删除 2 行');
    expect(buildDiffSummaryLine(1, 0)).toBe('与当前版本对比：新增 1 行 · 删除 0 行');
    expect(buildDiffSummaryLine(0, 1)).toBe('与当前版本对比：新增 0 行 · 删除 1 行');
  });

  it('图例行定稿逐字', () => {
    expect(DIFF_LEGEND_LINE).toBe('− 为快照有而当前无 · + 为当前新增（快照 → 当前）');
  });

  it('lineDiff 计数与文案组合：全形态计数正确', () => {
    const rows = lineDiff(['a', 'b'], ['b', 'c']);
    expect(buildDiffSummaryLine(
      rows.filter((r) => r.kind === 'add').length,
      rows.filter((r) => r.kind === 'del').length
    )).toBe('与当前版本对比：新增 1 行 · 删除 1 行');
  });
});