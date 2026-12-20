/**
 * C48 命中段落提取纯函数单测（0.13.0 批次 5-2 T07，设计 1.10.1 口径逐项钉死）：
 * ATX/Setext 标题块边界 / 无标题空行回落 / 围栏内命中不计 / 空 body 空查询 [] /
 * 摘录 ±40 截断省略号 / excerptMarks 偏移 / hitCount / cumulativeBefore /
 * 与 viewer-find planTextMatches 口径一致性断言。
 */
import { describe, it, expect } from 'vitest';
import { splitHitParagraphs } from '../hit-preview';
import { planTextMatches } from '../viewer-find';

describe('splitHitParagraphs · 分段口径（0.13.0 批次 5-2 C48）', () => {
  it('ATX 标题块边界：标题行开启新段（标题命中归标题段；正文命中归正文段）', () => {
    const body = '# 报销流程\n\n第一段正文含报销字样\n\n## 子节\n\n第二段正文含报销字样';
    const paras = splitHitParagraphs(body, '报销');
    // 命中段 = 标题「# 报销流程」/ 第一段正文 / 第二段正文（「## 子节」无命中不入列）
    expect(paras).toHaveLength(3);
    expect(paras[0].excerpt).toContain('# 报销流程');
    expect(paras[1].excerpt).toContain('第一段正文');
    expect(paras[2].excerpt).toContain('第二段正文');
    expect(paras.every((p) => p.hitCount === 1)).toBe(true);
  });

  it('Setext 下划线行开启新段（标题 + 下划线同段）', () => {
    const body = '季度总结\n====\n\n正文一段';
    const paras = splitHitParagraphs(body, '总结');
    expect(paras).toHaveLength(1);
    expect(paras[0].excerpt).toContain('季度总结');
    expect(paras[0].excerpt).toContain('====');
    // 行界：标题段 startLine=0、endLine=1（含下划线行）
    expect(paras[0].startLine).toBe(0);
    expect(paras[0].endLine).toBe(1);
  });

  it('无标题文档回落空行分段：空行切段、连续空行不产生空段', () => {
    const body = '第一段关键词\n\n第二段关键词\n\n\n\n第三段关键词';
    const paras = splitHitParagraphs(body, '关键词');
    expect(paras).toHaveLength(3);
    expect(paras.map((p) => p.excerpt.split('…')[0].trim())).toEqual(['第一段关键词', '第二段关键词', '第三段关键词']);
  });

  it('代码围栏排除：围栏内命中不计入 hitCount（围栏外命中正常计）', () => {
    const body = '正文命中\n\n```\n围栏内命中\n```\n\n尾行命中';
    const paras = splitHitParagraphs(body, '命中');
    // 围栏行并入当前段（段文本保留），但命中判定跳过围栏内行——首段 hitCount 仅围栏外命中
    const totalHits = paras.reduce((sum, p) => sum + p.hitCount, 0);
    expect(totalHits).toBe(2); // 正文命中 + 尾行命中（围栏内命中被排除）
    // 围栏内文本不入任何摘录
    expect(paras.some((p) => p.excerpt.includes('围栏内命中'))).toBe(false);
  });

  it('空查询 → []；空 body → []', () => {
    expect(splitHitParagraphs('正文', '')).toEqual([]);
    expect(splitHitParagraphs('正文', '   ')).toEqual([]);
    expect(splitHitParagraphs('', '报销')).toEqual([]);
  });

  it('无命中段不入列；全段零命中 → []', () => {
    const body = '# 标题\n\n无关正文\n\n## 二\n\n还是无关';
    expect(splitHitParagraphs(body, '报销')).toEqual([]);
  });
});

describe('splitHitParagraphs · 摘录与计数口径', () => {
  it('摘录 ±40 字符：左侧不足 40 从段起不加「…」、右侧不足 40 至段尾不加「…」', () => {
    const body = '开头报销结尾'; // 命中在短段中部，两侧均不足 40
    const paras = splitHitParagraphs(body, '报销');
    expect(paras).toHaveLength(1);
    expect(paras[0].excerpt).toBe('开头报销结尾'); // 无省略号
    expect(paras[0].excerptMarks).toEqual([[2, 4]]); // UTF-16 偏移
  });

  it('长段摘录：首命中前后各约 40 字符，两侧加省略号「…」；marks 为首命中映射', () => {
    const long = 'A'.repeat(100) + '目标词' + 'B'.repeat(100);
    const paras = splitHitParagraphs(long, '目标词');
    expect(paras).toHaveLength(1);
    const p = paras[0];
    expect(p.excerpt.startsWith('…')).toBe(true);
    expect(p.excerpt.endsWith('…')).toBe(true);
    // 摘录本体 = 首命中 [100,103) 前后各 40：A×40 + 目标词 + B×40（含两侧省略号）
    expect(p.excerpt).toBe('…' + 'A'.repeat(40) + '目标词' + 'B'.repeat(40) + '…');
    expect(p.excerptMarks).toEqual([[40, 43]]); // 命中区间映射进摘录坐标
  });

  it('hitCount：段内多命中全计（大小写不敏感）；cumulativeBefore = 前序命中段累计', () => {
    const body = '报销 报销 报销\n\n报销\n\n无关\n\n报销';
    const paras = splitHitParagraphs(body, '报销');
    expect(paras.map((p) => p.hitCount)).toEqual([3, 1, 1]);
    expect(paras.map((p) => p.cumulativeBefore)).toEqual([0, 3, 4]);
    // index 为命中段序（0 起）
    expect(paras.map((p) => p.index)).toEqual([0, 1, 2]);
  });

  it('大小写不敏感子串：Latin 词大小写混排命中', () => {
    const paras = splitHitParagraphs('Hello world REPORT here', 'report');
    expect(paras).toHaveLength(1);
    expect(paras[0].hitCount).toBe(1);
    expect(paras[0].excerptMarks).toEqual([[12, 18]]);
  });

  it('与 viewer-find planTextMatches 口径一致性：同文本同查询命中数相等（围栏外逐行合计）', () => {
    const body = [
      '# 标题 Report',
      '',
      '第一段 REPORT 与 report 并存',
      '',
      '```',
      '围栏 report 不计',
      '```',
      '',
      '尾段 Report'
    ].join('\n');
    const paras = splitHitParagraphs(body, 'report');
    // 一致性断言：围栏状态机排除围栏行后逐行 planTextMatches 合计 = 纯函数 hitCount 合计
    let expected = 0;
    let inFence = false;
    for (const line of body.split('\n')) {
      if (inFence) {
        if (/^ {0,3}`{3,}\s*$/.test(line)) inFence = false;
        continue;
      }
      if (/^ {0,3}(`{3,}|~{3,})/.test(line)) {
        inFence = true;
        continue;
      }
      expected += planTextMatches(line, 'report').length;
    }
    expect(expected).toBe(4); // 标题 1 + 第一段 2 + 尾段 1（围栏内不计）
    expect(paras.reduce((sum, p) => sum + p.hitCount, 0)).toBe(expected);
  });

  it('段行界：startLine/endLine 指向原文行号（标题段含标题行）', () => {
    const body = ['第一行', '第二行含词', '第三行', '', '# 标题词', '正文行'].join('\n');
    const paras = splitHitParagraphs(body, '行');
    // 段1 = 行0-2（无标题回落前的整段——空行前）；段2 = 行4-5（标题+正文）
    expect(paras).toHaveLength(2);
    expect([paras[0].startLine, paras[0].endLine]).toEqual([0, 2]);
    expect([paras[1].startLine, paras[1].endLine]).toEqual([4, 5]);
  });
});