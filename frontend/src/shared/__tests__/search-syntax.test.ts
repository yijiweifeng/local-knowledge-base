/**
 * search-syntax 纯函数族单测（0.14.0 批次 3 C53 P0，设计 1.10/D1 口径逐项钉死）：
 * parseSearchSyntax（操作符提取/值 trim/操作符名大小写不敏感/未闭合引号容错/引号内保留字字面/
 * 空值标志/非法 type 归并 emptyType/同型多值/普通查询恒等零回归）；matchesSyntax（tag 精确
 * 大小写敏感/type 枚举/短语不敏感子串含围栏内命中/跨型 AND 同型 OR/空标志空集）；
 * filterHitsBySyntax（token 路径后置过滤/缺笔记剔除）；buildOperatorHits（全量过滤/
 * updatedAt 倒序/snippet 空串/score 0）。索引层零触碰——本族全部纯函数 node 可测。
 */
import { describe, it, expect } from 'vitest';
import { parseSearchSyntax, matchesSyntax, filterHitsBySyntax, buildOperatorHits } from '../search-syntax';
import type { Note, NoteType, SearchHit } from '../types';

/** 构造测试笔记（id/tags/type/body/updatedAt 全参数） */
function note(id: string, tags: string[], type: NoteType, body: string, updatedAt = '2025-01-01T00:00:00.000Z'): Note {
  return {
    meta: { id, type, title: `标题${id}`, tags, createdAt: '2025-01-01T00:00:00.000Z', updatedAt },
    body,
    relativePath: `notes/${id}.md`
  };
}

describe('parseSearchSyntax（0.14.0 批次 3 C53 词法解析）', () => {
  it('普通查询恒等零回归：textTokens = 原词保持输入序，其余全空', () => {
    expect(parseSearchSyntax('报销 流程')).toEqual({
      textTokens: ['报销', '流程'],
      tags: [],
      types: [],
      phrases: [],
      excludes: [],
      excludedTags: [],
      tasks: [],
      emptyTag: false,
      emptyType: false,
      emptyExclude: false,
      emptyTask: false
    });
    expect(parseSearchSyntax('单字').textTokens).toEqual(['单字']);
    expect(parseSearchSyntax('').textTokens).toEqual([]);
  });

  it('tag: 提取：操作符名大小写不敏感（TAG:/Tag: 均合法）；值 = 前缀后剩余段', () => {
    expect(parseSearchSyntax('tag:报销').tags).toEqual(['报销']);
    expect(parseSearchSyntax('  tag:报销流程  ').tags).toEqual(['报销流程']); // 查询首尾空白切分天然剥离
    expect(parseSearchSyntax('TAG:报销').tags).toEqual(['报销']);
    expect(parseSearchSyntax('Tag:报销').tags).toEqual(['报销']);
  });

  it('tag 值大小写敏感精确（值原样保留——匹配口径由 matchesSyntax 承担）', () => {
    expect(parseSearchSyntax('tag:ABC').tags).toEqual(['ABC']);
    expect(parseSearchSyntax('tag:abc').tags).toEqual(['abc']);
  });

  it('type: 提取：值大小写不敏感归一枚举（Type:NOTE → note）', () => {
    expect(parseSearchSyntax('type:note').types).toEqual(['note']);
    expect(parseSearchSyntax('Type:NOTE').types).toEqual(['note']);
    expect(parseSearchSyntax('type:link type:video').types).toEqual(['link', 'video']);
  });

  it('type 非法枚举值归并 emptyType（空值/非法值两态口径分列——同空集）', () => {
    expect(parseSearchSyntax('type:pdf').emptyType).toBe(true);
    expect(parseSearchSyntax('type:pdf').types).toEqual([]);
    expect(parseSearchSyntax('type:').emptyType).toBe(true); // 空值
    expect(parseSearchSyntax('type:   ').emptyType).toBe(true); // 纯空白值
    expect(parseSearchSyntax('type:Note').emptyType).toBe(false); // 合法（大小写归一）
  });

  it('tag 空值 → emptyTag 标志（空候选集贡献）', () => {
    expect(parseSearchSyntax('tag:').emptyTag).toBe(true);
    expect(parseSearchSyntax('tag:   ').emptyTag).toBe(true);
    expect(parseSearchSyntax('tag:报销 tag:').emptyTag).toBe(true); // 混合：有值但含空值项 → 仍空集
  });

  it('「精确短语」提取：引号内字面（含 tag:/type: 前缀字面与保留字——无转义语法）', () => {
    expect(parseSearchSyntax('"季度总结"').phrases).toEqual(['季度总结']);
    expect(parseSearchSyntax('"tag:报销"').phrases).toEqual(['tag:报销']); // 前缀字面不作操作符
    expect(parseSearchSyntax('"type:note"').phrases).toEqual(['type:note']);
    expect(parseSearchSyntax('tag:报销 "季度总结"').phrases).toEqual(['季度总结']); // 混合查询
  });

  it('未闭合引号容错：该 token 原样为普通 textToken，不吞后续已切分 token', () => {
    const ast = parseSearchSyntax('报销 "季度 总结');
    expect(ast.textTokens).toEqual(['报销', '"季度', '总结']); // 切分先行——"季度 原样、总结 独立
    expect(ast.phrases).toEqual([]);
  });

  it('同型多值：tags/types/phrases 各自成列（组合语义 OR 由 matchesSyntax 承担）', () => {
    const ast = parseSearchSyntax('tag:a tag:b type:note type:link "短语一" "短语二"');
    expect(ast.tags).toEqual(['a', 'b']);
    expect(ast.types).toEqual(['note', 'link']);
    expect(ast.phrases).toEqual(['短语一', '短语二']);
  });

  it('混合查询全形态：tag:报销 "季度总结" 流程 → tokens/tags/phrases 三列各就位', () => {
    const ast = parseSearchSyntax('tag:报销 "季度总结" 流程');
    expect(ast).toEqual({
      textTokens: ['流程'],
      tags: ['报销'],
      types: [],
      phrases: ['季度总结'],
      excludes: [],
      excludedTags: [],
      tasks: [],
      emptyTag: false,
      emptyType: false,
      emptyExclude: false,
      emptyTask: false
    });
  });
});

describe('matchesSyntax（判定单一来源——filter/build 共用）', () => {
  it('tag 精确大小写敏感：全等命中、大小写差异与包含形态不命中', () => {
    const n = note('id-1', ['报销', '工作'], 'note', '正文');
    expect(matchesSyntax(n, parseSearchSyntax('tag:报销'))).toBe(true);
    expect(matchesSyntax(n, parseSearchSyntax('tag:工作'))).toBe(true);
    expect(matchesSyntax(n, parseSearchSyntax('tag:报销x'))).toBe(false); // 包含形态不命中（精确）
    expect(matchesSyntax(note('id-2', ['ABC'], 'note', ''), parseSearchSyntax('tag:abc'))).toBe(false); // 大小写敏感
    expect(matchesSyntax(note('id-3', ['abc'], 'note', ''), parseSearchSyntax('tag:abc'))).toBe(true);
  });

  it('type 枚举：命中/不命中；同型多值 OR', () => {
    const n = note('id-1', [], 'video', '正文');
    expect(matchesSyntax(n, parseSearchSyntax('type:video'))).toBe(true);
    expect(matchesSyntax(n, parseSearchSyntax('type:note'))).toBe(false);
    expect(matchesSyntax(n, parseSearchSyntax('type:note type:video'))).toBe(true); // OR
  });

  it('短语大小写不敏感子串 + 围栏内命中（全文语义——C37 口径一致不做围栏排除）', () => {
    const fenced = note('id-1', [], 'note', '```\n季度总结\n```'); // 围栏内短语
    expect(matchesSyntax(fenced, parseSearchSyntax('"季度总结"'))).toBe(true);
    const mixedCase = note('id-2', [], 'note', 'Quarterly Report 正文');
    expect(matchesSyntax(mixedCase, parseSearchSyntax('"quarterly report"'))).toBe(true); // 不敏感
    expect(matchesSyntax(mixedCase, parseSearchSyntax('"不存在"'))).toBe(false);
  });

  it('跨类型 AND：tag ∧ type ∧ 短语须同时满足', () => {
    const n = note('id-1', ['报销'], 'note', '含季度总结内容');
    expect(matchesSyntax(n, parseSearchSyntax('tag:报销 type:note "季度总结"'))).toBe(true);
    expect(matchesSyntax(n, parseSearchSyntax('tag:报销 type:link'))).toBe(false); // type 不满足
    expect(matchesSyntax(n, parseSearchSyntax('tag:工作 type:note'))).toBe(false); // tag 不满足
  });

  it('同型 OR：tag:a tag:b 命中其一即过；短语任一命中即过', () => {
    const n = note('id-1', ['b标签'], 'note', '正文短语一');
    expect(matchesSyntax(n, parseSearchSyntax('tag:a tag:b标签'))).toBe(true);
    expect(matchesSyntax(n, parseSearchSyntax('"短语一" "短语二"'))).toBe(true);
  });

  it('emptyTag/emptyType → false（整体空候选集——零结果诚实 AND 短路）', () => {
    const n = note('id-1', ['报销'], 'note', '正文');
    expect(matchesSyntax(n, parseSearchSyntax('tag:'))).toBe(false);
    expect(matchesSyntax(n, parseSearchSyntax('type:pdf'))).toBe(false);
    expect(matchesSyntax(n, parseSearchSyntax('tag:报销 type:'))).toBe(false); // 混合含空标志仍空集
  });

  it('纯 textTokens（无操作符无标志）→ 恒 true（判定只辖操作符——token 路径索引承载）', () => {
    const n = note('id-1', [], 'note', '正文');
    expect(matchesSyntax(n, parseSearchSyntax('报销 流程'))).toBe(true);
  });
});

describe('filterHitsBySyntax（token 路径后置过滤——索引候选 + 内存谓词）', () => {
  const notes = [
    note('id-1', ['报销'], 'note', '季度总结正文'),
    note('id-2', ['工作'], 'note', '其他内容'),
    note('id-3', ['报销'], 'link', '链接笔记')
  ];
  const hits: SearchHit[] = [
    { id: 'id-1', snippet: 's1', score: 9 },
    { id: 'id-2', snippet: 's2', score: 8 },
    { id: 'id-3', snippet: 's3', score: 7 }
  ];

  it('tag 过滤：候选经谓词缩减（id-2 无标签被剔）；snippet/score 原样保留', () => {
    const out = filterHitsBySyntax(hits, notes, parseSearchSyntax('tag:报销'));
    expect(out.map((h) => h.id)).toEqual(['id-1', 'id-3']);
    expect(out[0]).toEqual({ id: 'id-1', snippet: 's1', score: 9 }); // 原形态保留（<mark> 高亮对齐）
  });

  it('跨型 AND 组合过滤：tag ∧ type 双条件', () => {
    const out = filterHitsBySyntax(hits, notes, parseSearchSyntax('tag:报销 type:note'));
    expect(out.map((h) => h.id)).toEqual(['id-1']);
  });

  it('命中而内存无对应笔记（极端竞态）→ 剔除（诚实口径）', () => {
    const out = filterHitsBySyntax(hits, [notes[0]], parseSearchSyntax('tag:报销'));
    expect(out.map((h) => h.id)).toEqual(['id-1']); // id-3 无笔记剔除、id-2 谓词剔除
  });

  it('空候选集短路：emptyTag/emptyType AST → []（不发索引请求的纯函数对偶）', () => {
    expect(filterHitsBySyntax(hits, notes, parseSearchSyntax('tag:'))).toEqual([]);
    expect(filterHitsBySyntax(hits, notes, parseSearchSyntax('type:pdf'))).toEqual([]);
  });

  it('空 hits → []（索引零命中直通）', () => {
    expect(filterHitsBySyntax([], notes, parseSearchSyntax('tag:报销'))).toEqual([]);
  });
});

describe('buildOperatorHits（纯操作符路径——全活跃笔记过滤构造）', () => {
  const notes = [
    note('id-1', ['报销'], 'note', '正文一', '2025-03-01T00:00:00.000Z'),
    note('id-2', ['工作'], 'note', '正文二', '2025-01-01T00:00:00.000Z'),
    note('id-3', ['报销'], 'link', '正文三', '2025-02-01T00:00:00.000Z')
  ];

  it('全量过滤 + updatedAt 倒序显式排序（乱序输入 → 时间倒序输出）', () => {
    const out = buildOperatorHits(notes, parseSearchSyntax('tag:报销'));
    expect(out.map((h) => h.id)).toEqual(['id-1', 'id-3']); // 03-01 前于 02-01
  });

  it('snippet 恒空串 + score 恒 0（不产生新 snippet 路径——ItemList Highlighted 空摘要行）', () => {
    const out = buildOperatorHits(notes, parseSearchSyntax('tag:报销'));
    for (const hit of out) {
      expect(hit.snippet).toBe('');
      expect(hit.score).toBe(0);
    }
  });

  it('纯 type 操作符：枚举过滤倒序', () => {
    const out = buildOperatorHits(notes, parseSearchSyntax('type:note'));
    expect(out.map((h) => h.id)).toEqual(['id-1', 'id-2']); // 03-01 前于 01-01（id-3 是 link 剔除）
  });

  it('空候选集：emptyTag/emptyType → []；无笔记全过 → 全量倒序', () => {
    expect(buildOperatorHits(notes, parseSearchSyntax('tag:'))).toEqual([]);
    const all = buildOperatorHits(notes, parseSearchSyntax('type:note type:link'));
    expect(all.map((h) => h.id)).toEqual(['id-1', 'id-3', 'id-2']); // 03-01/02-01/01-01 倒序
  });

  it(' updatedAt 相等 → 稳定保序（原序即 store.notes updatedAt 倒序——防御性排序不扰动）', () => {
    const same = [
      note('id-a', ['报销'], 'note', 'x', '2025-01-01T00:00:00.000Z'),
      note('id-b', ['报销'], 'note', 'y', '2025-01-01T00:00:00.000Z')
    ];
    expect(buildOperatorHits(same, parseSearchSyntax('tag:报销')).map((h) => h.id)).toEqual(['id-a', 'id-b']);
  });

  it('输入不可变：输入数组零改动（filter 副本排序——store.notes 原序红线）', () => {
    const input = [...notes];
    buildOperatorHits(input, parseSearchSyntax('tag:报销'));
    expect(input.map((n) => n.meta.id)).toEqual(['id-1', 'id-2', 'id-3']); // 原序原样
  });
});
describe('引号感知词法收口（0.15.0 批次 4 C63，设计 D1/§1.6——scanTokens 单遍扫描）', () => {
  it('多词短语含空格：`"季度 总结"` = 一个短语（Obsidian "star wars" 口径）', () => {
    const ast = parseSearchSyntax('"季度 总结"');
    expect(ast.phrases).toEqual(['季度 总结']);
    expect(ast.textTokens).toEqual([]);
  });

  it('多词短语命中/未命中：body 含带空格短语命中；两词分散不命中（提取→匹配联动）', () => {
    const hit = note('id-p1', [], 'note', '本季度 总结 汇报正文');
    const miss = note('id-p2', [], 'note', '季度 汇报 总结 分散');
    const ast = parseSearchSyntax('"季度 总结"');
    expect(matchesSyntax(hit, ast)).toBe(true);
    expect(matchesSyntax(miss, ast)).toBe(false);
  });

  it('引号空格混合组合：`"a b" tag:x` → 短语 + tag 各就位', () => {
    const ast = parseSearchSyntax('"a b" tag:x');
    expect(ast.phrases).toEqual(['a b']);
    expect(ast.tags).toEqual(['x']);
    expect(ast.textTokens).toEqual([]);
  });

  it('引号作 token 边界：`a"b c"d` → 普通段 a + 短语 b c + 普通段 d', () => {
    const ast = parseSearchSyntax('a"b c"d');
    expect(ast.textTokens).toEqual(['a', 'd']);
    expect(ast.phrases).toEqual(['b c']);
  });

  it('引号邻接多段：`"a"b"c"` → 短语 a + 词 b + 短语 c（收口有意变更——§1.1-① 登记分列钉死）', () => {
    const ast = parseSearchSyntax('"a"b"c"');
    expect(ast.phrases).toEqual(['a', 'c']);
    expect(ast.textTokens).toEqual(['b']);
  });

  it('未闭合引号容错零回归：`报销 "季度 总结` → 三普通 textToken 逐字（既有形态锚）', () => {
    const ast = parseSearchSyntax('报销 "季度 总结');
    expect(ast.textTokens).toEqual(['报销', '"季度', '总结']);
    expect(ast.phrases).toEqual([]);
  });

  it('未闭合引号 + 后续引号交互：`"a b"c"` → 短语 a b + 普通段 c"（尾引号按普通字符）', () => {
    const ast = parseSearchSyntax('"a b"c"');
    expect(ast.phrases).toEqual(['a b']);
    expect(ast.textTokens).toEqual(['c"']);
  });

  it('引号内 `-`/tag:/type: 字面不作操作符（引号段跳过前缀判定——字面口径零变更）', () => {
    expect(parseSearchSyntax('"-x"').phrases).toEqual(['-x']);
    expect(parseSearchSyntax('"tag:报销"').phrases).toEqual(['tag:报销']);
    expect(parseSearchSyntax('"type:note"').phrases).toEqual(['type:note']);
  });

  it('空短语边界：`""` → 空串短语（body.includes("") 恒 true 等价无约束——不抛错，UNCLEAR-13）', () => {
    const ast = parseSearchSyntax('""');
    expect(ast.phrases).toEqual(['']);
    expect(matchesSyntax(note('id-e', [], 'note', '任意正文'), ast)).toBe(true);
  });

  it('引号邻接不产生空 token：`a""` → 词 a + 空短语（普通段非空才产出）', () => {
    const ast = parseSearchSyntax('a""');
    expect(ast.textTokens).toEqual(['a']);
    expect(ast.phrases).toEqual(['']);
  });

  it('普通查询恒等主断言（无引号零回归）：scanTokens 全普通 token → 与 v0.14.0 口径恒等', () => {
    expect(parseSearchSyntax('报销 流程 meeting')).toEqual({
      textTokens: ['报销', '流程', 'meeting'],
      tags: [],
      types: [],
      phrases: [],
      excludes: [],
      excludedTags: [],
      tasks: [],
      emptyTag: false,
      emptyType: false,
      emptyExclude: false,
      emptyTask: false
    });
  });

  it('buildOperatorHits 纯短语路径：全活跃笔记短语过滤（同型 OR）', () => {
    const ns = [
      note('id-1', [], 'note', '季度 总结 汇报', '2025-01-03T00:00:00.000Z'),
      note('id-2', [], 'note', '季度 汇报 总结', '2025-01-02T00:00:00.000Z')
    ];
    const hits = buildOperatorHits(ns, parseSearchSyntax('"季度 总结"'));
    expect(hits.map((h) => h.id)).toEqual(['id-1']);
    expect(hits[0].snippet).toBe('');
  });
});

describe('排除语法（0.15.0 批次 4 C64，设计 D2/§1.6——AST 只增 + matchesSyntax 合取否定）', () => {
  it('-词 提取：excludes 承载排除词（--词 仅剥首个 - 余下原样；词中 - 普通词）', () => {
    expect(parseSearchSyntax('meeting -work').excludes).toEqual(['work']);
    expect(parseSearchSyntax('--meetup').excludes).toEqual(['-meetup']);
    expect(parseSearchSyntax('abc-def').textTokens).toEqual(['abc-def']); // 词中 - 零变更
    expect(parseSearchSyntax('-work').textTokens).toEqual([]);
  });

  it('-词 排除：body 大小写不敏感子串（含围栏内同排除——body 全文口径联动）', () => {
    const ast = parseSearchSyntax('-work');
    expect(matchesSyntax(note('id-x1', [], 'note', 'meeting WORK plan'), ast)).toBe(false);
    expect(matchesSyntax(note('id-x2', [], 'note', 'meeting plan'), ast)).toBe(true);
    const fenced = note('id-x3', [], 'note', '```\n-work\n```');
    expect(matchesSyntax(fenced, ast)).toBe(false); // 围栏不排除——与短语同族口径
  });

  it('-tag:值 提取：值口径与 tag: 一致（trim + 大小写敏感精确）；空值 → emptyExclude', () => {
    const ast = parseSearchSyntax('-tag:工作');
    expect(ast.excludedTags).toEqual(['工作']);
    expect(ast.emptyExclude).toBe(false);
    expect(parseSearchSyntax('-tag:').emptyExclude).toBe(true);
    expect(parseSearchSyntax('-tag:   ').emptyExclude).toBe(true); // 空白值同族诚实
  });

  it('-tag:值 排除：tags 精确大小写敏感（不敏感不命中）', () => {
    const n = note('id-t1', ['工作'], 'note', '正文');
    expect(matchesSyntax(n, parseSearchSyntax('-tag:工作'))).toBe(false);
    expect(matchesSyntax(n, parseSearchSyntax('-tag:  工作'))).toBe(false); // 值 trim 口径与 tag: 一致
    expect(matchesSyntax(n, parseSearchSyntax('-tag:WORK'))).toBe(true); // 大小写敏感——不命中不排除
  });

  it('同型合取否定：-a -b = 不含 a 且不含 b（逐条件破坏——与正向同型 OR 区分）', () => {
    const ast = parseSearchSyntax('-a -b');
    expect(matchesSyntax(note('id-a1', [], 'note', '含 a 无 b'), ast)).toBe(false); // 破坏条件一
    expect(matchesSyntax(note('id-a2', [], 'note', '无 a 含 b'), ast)).toBe(false); // 破坏条件二
    expect(matchesSyntax(note('id-a3', [], 'note', 'a 和 b 都有'), ast)).toBe(false);
    expect(matchesSyntax(note('id-a4', [], 'note', '干净正文'), ast)).toBe(true);
    expect(parseSearchSyntax('meeting -work -meetup').excludes).toEqual(['work', 'meetup']); // Obsidian 原文口径
  });

  it('跨族 AND：tag:报销 -归档（tag 命中且 body 不含归档才通过）', () => {
    const ast = parseSearchSyntax('tag:报销 -归档');
    expect(matchesSyntax(note('id-m1', ['报销'], 'note', '正文干净'), ast)).toBe(true);
    expect(matchesSyntax(note('id-m2', ['报销'], 'note', '归档相关'), ast)).toBe(false);
    expect(matchesSyntax(note('id-m3', ['其他'], 'note', '正文干净'), ast)).toBe(false);
  });

  it('空值诚实：- / -tag: → emptyExclude → matchesSyntax false + buildOperatorHits []', () => {
    expect(parseSearchSyntax('-').emptyExclude).toBe(true);
    expect(matchesSyntax(note('id-e1', [], 'note', '任意'), parseSearchSyntax('-'))).toBe(false);
    expect(buildOperatorHits([note('id-e2', [], 'note', '任意')], parseSearchSyntax('-'))).toEqual([]);
  });

  it('引号内 - 字面："-x" 为短语非排除（T03 词法地基——quoted 永不进 - 判定）', () => {
    const ast = parseSearchSyntax('"-x"');
    expect(ast.phrases).toEqual(['-x']);
    expect(ast.excludes).toEqual([]);
    expect(ast.emptyExclude).toBe(false);
  });

  it('混合查询：meeting -work → textTokens + excludes 各就位（token 路径过滤语义）', () => {
    const ast = parseSearchSyntax('meeting -work');
    expect(ast.textTokens).toEqual(['meeting']);
    expect(ast.excludes).toEqual(['work']);
  });

  it('纯排除路径：buildOperatorHits 全活跃笔记减法（updatedAt 倒序 + snippet 空串）', () => {
    const ns = [
      note('id-p1', [], 'note', '含 work 的正文', '2025-01-03T00:00:00.000Z'),
      note('id-p2', [], 'note', '干净正文', '2025-01-02T00:00:00.000Z'),
      note('id-p3', [], 'note', '也干净', '2025-01-01T00:00:00.000Z')
    ];
    const hits = buildOperatorHits(ns, parseSearchSyntax('-work'));
    expect(hits.map((h) => h.id)).toEqual(['id-p2', 'id-p3']);
    expect(hits.every((h) => h.snippet === '' && h.score === 0)).toBe(true);
  });

  it('SearchBar hasOps/emptyResult 结构断言（源码级——第一次增量形态钉死，T05 第二次增量联动）', async () => {
    const { readFile } = await import('node:fs/promises');
    const { dirname, join } = await import('node:path');
    const { fileURLToPath } = await import('node:url');
    const here = dirname(fileURLToPath(import.meta.url));
    const barSrc = await readFile(join(here, '..', '..', 'renderer', 'components', 'SearchBar.tsx'), 'utf8');
    expect(barSrc).toContain('ast.excludes.length > 0 || ast.excludedTags.length > 0 || ast.emptyExclude');
    expect(barSrc).toContain('const emptyResult = ast.emptyTag || ast.emptyType || ast.emptyExclude'); // T05 后族扩展含 emptyTask（完整形态断言见下块）
  });
});

describe('任务操作符（0.15.0 批次 4 C65，设计 D2/§1.6——AST 两字段 + extractTodos 复用同族 OR）', () => {
  const todoBody = '- [ ] 报销差旅费\n- [x] 提交周报\n';

  it('三前缀提取：task:/task-todo:/task-done: scope 三态（判定序长前缀先判——互斥无碰撞）', () => {
    expect(parseSearchSyntax('task:报销').tasks).toEqual([{ scope: 'any', term: '报销' }]);
    expect(parseSearchSyntax('task-todo:报销').tasks).toEqual([{ scope: 'todo', term: '报销' }]);
    expect(parseSearchSyntax('task-done:报销').tasks).toEqual([{ scope: 'done', term: '报销' }]);
    // 三前缀互斥：task-todo: 第 7 字符 - ≠ : ——不被 task: 误判（scope any 不出现）
    expect(parseSearchSyntax('task-todo:x').tasks[0].scope).toBe('todo');
  });

  it('操作符名大小写不敏感（TASK:/Task-Todo:/Task-Done: 合法——tag: 族口径）', () => {
    expect(parseSearchSyntax('TASK:报销').tasks).toEqual([{ scope: 'any', term: '报销' }]);
    expect(parseSearchSyntax('Task-Todo:报销').tasks).toEqual([{ scope: 'todo', term: '报销' }]);
    expect(parseSearchSyntax('Task-Done:报销').tasks).toEqual([{ scope: 'done', term: '报销' }]);
  });

  it('scope 三态 × 命中/未命中（task 全含/todo 仅未完成/done 仅已完成）', () => {
    const n = note('id-k1', [], 'note', todoBody);
    expect(matchesSyntax(n, parseSearchSyntax('task:报销'))).toBe(true);
    expect(matchesSyntax(n, parseSearchSyntax('task:周报'))).toBe(true); // any 含已完成项
    expect(matchesSyntax(n, parseSearchSyntax('task-todo:报销'))).toBe(true);
    expect(matchesSyntax(n, parseSearchSyntax('task-todo:周报'))).toBe(false); // 已完成项不满足 todo
    expect(matchesSyntax(n, parseSearchSyntax('task-done:周报'))).toBe(true);
    expect(matchesSyntax(n, parseSearchSyntax('task-done:报销'))).toBe(false); // 未完成项不满足 done
  });

  it('checked 两态 x|X（GFM 口径联动——[X] 大写同为已完成）', () => {
    const upper = note('id-k2', [], 'note', '- [X] 大写完成\n');
    expect(matchesSyntax(upper, parseSearchSyntax('task-done:大写'))).toBe(true);
    expect(matchesSyntax(upper, parseSearchSyntax('task-todo:大写'))).toBe(false);
  });

  it('围栏内任务行排除联动（extractTodos 资产口径——围栏内不提取即不命中）', () => {
    const fenced = note('id-k3', [], 'note', '```\n- [ ] 围栏报销\n```\n');
    expect(matchesSyntax(fenced, parseSearchSyntax('task:围栏报销'))).toBe(false);
  });

  it('term 子串大小写不敏感（任务文本同族口径）', () => {
    const n = note('id-k4', [], 'note', '- [ ] 报销 Reimbursement 费用\n');
    expect(matchesSyntax(n, parseSearchSyntax('task-todo:reimbursement'))).toBe(true);
    expect(matchesSyntax(n, parseSearchSyntax('task-todo:REIMBURSE'))).toBe(true);
  });

  it('同族 OR：task:a task-todo:b = 含任务 a 或 含未完成任务 b', () => {
    const ast = parseSearchSyntax('task:a task-todo:b');
    expect(ast.tasks).toHaveLength(2);
    expect(matchesSyntax(note('id-k5', [], 'note', '- [x] 完成 a'), ast)).toBe(true); // any 命中已完成 a
    expect(matchesSyntax(note('id-k6', [], 'note', '- [ ] 待办 b'), ast)).toBe(true); // todo 命中
    expect(matchesSyntax(note('id-k7', [], 'note', '- [x] 完成 b'), ast)).toBe(false); // 均不满足
  });

  it('跨族 AND：tag:工作 task:报销（两族同时满足才通过）', () => {
    const ast = parseSearchSyntax('tag:工作 task:报销');
    expect(matchesSyntax(note('id-k8', ['工作'], 'note', '- [ ] 报销差旅'), ast)).toBe(true);
    expect(matchesSyntax(note('id-k9', ['其他'], 'note', '- [ ] 报销差旅'), ast)).toBe(false);
    expect(matchesSyntax(note('id-k10', ['工作'], 'note', '- [ ] 写周报'), ast)).toBe(false);
  });

  it('空值诚实：task: 空 term → emptyTask → 空候选集（matchesSyntax false + buildOperatorHits []）', () => {
    expect(parseSearchSyntax('task:').emptyTask).toBe(true);
    expect(matchesSyntax(note('id-k11', [], 'note', todoBody), parseSearchSyntax('task:'))).toBe(false);
    expect(buildOperatorHits([note('id-k12', [], 'note', todoBody)], parseSearchSyntax('task:'))).toEqual([]);
  });

  it('混合查询：tag:工作 task-todo:报销 → tags/tasks 各就位；纯任务路径全活跃过滤', () => {
    const ast = parseSearchSyntax('tag:工作 task-todo:报销');
    expect(ast.tags).toEqual(['工作']);
    expect(ast.tasks).toEqual([{ scope: 'todo', term: '报销' }]);
    const ns = [
      note('id-k13', ['工作'], 'note', '- [ ] 报销差旅', '2025-01-02T00:00:00.000Z'),
      note('id-k14', ['工作'], 'note', '- [x] 报销完成', '2025-01-01T00:00:00.000Z')
    ];
    const hits = buildOperatorHits(ns, ast);
    expect(hits.map((h) => h.id)).toEqual(['id-k13']);
  });

  it('SearchBar hasOps/emptyResult 第二次增量形态钉死（源码级结构断言）', async () => {
    const { readFile } = await import('node:fs/promises');
    const { dirname, join } = await import('node:path');
    const { fileURLToPath } = await import('node:url');
    const here = dirname(fileURLToPath(import.meta.url));
    const barSrc = await readFile(join(here, '..', '..', 'renderer', 'components', 'SearchBar.tsx'), 'utf8');
    expect(barSrc).toContain('ast.tasks.length > 0 || ast.emptyTask;');
    expect(barSrc).toContain('const emptyResult = ast.emptyTag || ast.emptyType || ast.emptyExclude || ast.emptyTask;');
  });
});
