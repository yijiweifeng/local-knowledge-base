/**
 * C87 文内查询块 — shared/query-block.ts 纯函数测试先写（v0.18.0 批 2；QA「严过关」撰写，
 * 写测试角色 ≠ 写代码角色）。围栏识别（query info-string）+ search-syntax 复用执行 + 错误态/cap。
 *
 * 依据（EARS 回溯，spec.md §9 C87 + batch2/DESIGN.md §3）：
 * - ①「When 正文含查询块标记（Spec 锁定语法），渲染层必须解析并替换为结果列表（点击跳转，复用
 *   search-syntax AST 与 SearchService）。」——语法载体 = info string 为 query 的 fenced code block
 *   （DESIGN §3.1 C-4 提案锁定 + 编排者 2026-12-23 预裁定确认——spec §9「Spec 锁定语法」缺口闭合；
 *   ::query:: 行内记法否决理由在册）。结果计算两路编排复用（§3.3）：含 textTokens → kb.search 索引路径
 *   + filterHitsBySyntax 后置过滤（渲染层编排面——rig/e2e 缺口披露）；纯操作符 → buildOperatorHits
 *   内存路径（本文件纯函数面）。点击跳转零定位 = 渲染层 rig 面。
 * - ②「While 思源同步，查询块标记必须退化纯文本并披露。」——DESIGN §3.1②/§4.9：围栏 = GFM 既有约定，
 *   思源侧按普通代码块渲染（纯文本零信息丢失，优雅降级无需转换）+ 标记字节原样保留（零转换——同步引擎
 *   纪律）。披露面：渲染层脚注每块一行（§3.2 文案「查询块在本地实时渲染；思源侧此标记以纯文本显示」）
 *   + 状态栏主案 C-6 架构域未定——缺口披露 test-plan §7。
 * - ③「If 查询无效，系统必须呈错误态文案、不得阻断其余正文渲染。」——错误态数据面 = 空值标记族
 *   （emptyTag/emptyType/emptyExclude/emptyTask——search-syntax AST 标志）→ status 'error' + errorKind；
 *   块级隔离（不阻断其余正文）= 渲染结构面（components 层拦截 + try/catch 兜底 §3.2——rig 走查）；
 *   本文件钉异常安全数据面（runQueryBlock 全形态零抛错）。
 *
 * 契约（QA 提案口径——模块落位 shared/query-block.ts 为 spec §5 锁定（「C87 解析」）；API 签名为
 * 提案，设计轮确认为准；批 1 D-1 纪律：冲突时机械改址语义零改动）：
 * - extractQueryBlocks(body): QueryBlockMarker[]——{ query(围栏内容整体原样零 trim——scanTokens 空白
 *   切分天然兼容), info('query'), lineIndex(围栏起始行 0 起——extractBodyLinks lineIndex 同族),
 *   orderIndex(文档序 0 起) }；FENCE_RE 状态机口径沿 wiki-refs/wiki-links 逐模块同口径副本先例。
 * - runQueryBlock(notes, query): { status: 'ok'|'error'; hits: SearchHit[]; errorKind?; truncated }——
 *   纯操作符路径（buildOperatorHits 同源——sort/shape 既有口径）；QUERY_BLOCK_RESULT_LIMIT = 10
 *   （C-5 设计侧建议值，架构常量可校——若校值本夹具随动，头注登记）。
 *
 * 夹具算术披露（桌面验算）：
 * - 排序口径：buildOperatorHits 显式 updatedAt 倒序（search-syntax.ts:263-271 既有）——夹具 updatedAt
 *   本地日 12-20..12-23 互异，命中序 = n3(12-23) → n1(12-22) → n4(12-20) 可精确钉死。
 * - tag 精确 = 大小写敏感（meta.tags.includes）；phrase = body 大小写不敏感子串（matchesSyntax 口径）；
 *   -排除 = body 不敏感子串合取否定；task-todo: = extractTodos 未勾选 + term 不敏感子串。
 * - cap 样本：12 篇同标签笔记 → 命中 12 > LIMIT 10 → hits 10 + truncated true；3 篇 → false。
 * - 边界值：'1000000000000000' 类码点算术不适用本文件（无值域断言面）。
 * - 夹具互检：错误态夹具（空值标记 'tag:' 等）与合法查询夹具（'tag:reading'）键空间 disjoint；
 *   cap 夹具（bulk 标签 12 篇）与主样本夹具（reading/project 标签）零交集——无同输入双断言矛盾。
 * - 设计待定项登记（本文件不钉——test-plan §7）：①空查询围栏（```query 空内容）语义（全命中 vs
 *   错误态）未定；②未闭合围栏（```query 无闭）语义未定；③info string 大小写口径未定（本案钉
 *   'query' 精确，变体零命中为提案口径）。
 *
 * 红绿预期：query-block.ts 未建——本文件收集失败即红相位预期红（TS2307 同族 typecheck 噪声纪律：
 * 禁删 import/删测试消除）；绿守护 it（siyuan-convert 零转换面）处收集失败侧——红相位不跑、
 * Phase 3 建模块后激活（台账「绿守护休眠侧」体例）。跨层披露：core/siyuan/siyuan-convert 导入
 * = 测试侧特权（related-notes.test Tokenizer 注入先例同口径——被测模块本体零 core 依赖）。
 */
import { describe, it, expect } from 'vitest';
import { extractQueryBlocks, runQueryBlock, QUERY_BLOCK_RESULT_LIMIT } from '../query-block';
import { parseSearchSyntax, buildOperatorHits } from '../search-syntax';
import { toSiyuanMarkdown } from '../../core/siyuan/siyuan-convert';
import type { Note } from '../types';

/** 笔记夹具（Note 模型直构；updatedAt 本地日互异——排序断言可精确钉死） */
function note(id: string, title: string, opts: { type?: Note['meta']['type']; tags?: string[]; body?: string; updatedAt?: Date } = {}): Note {
  return {
    meta: {
      id,
      type: opts.type ?? 'note',
      title,
      tags: opts.tags ?? [],
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: (opts.updatedAt ?? new Date(2026, 11, 20, 8, 0)).toISOString()
    },
    body: opts.body ?? '',
    relativePath: `notes/${id}.md`
  };
}

/** 主样本四篇（夹具算术：updatedAt 倒序 = n3 12-23 > n1 12-22 > n2 12-21 > n4 12-20） */
function sampleNotes(): Note[] {
  return [
    note('n1', '阅读计划', { tags: ['reading'], body: '年度阅读清单与复盘笔记。', updatedAt: new Date(2026, 11, 22, 10, 0) }),
    note('n2', '项目提案', { type: 'link', tags: ['project'], body: '提案文档链接。', updatedAt: new Date(2026, 11, 21, 10, 0) }),
    note('n3', 'Rust 学习笔记', { tags: ['reading'], body: '编程 rust 所有权笔记。', updatedAt: new Date(2026, 11, 23, 10, 0) }),
    note('n4', '杂货清单', { tags: [], body: '- [ ] 买牛奶\n- [x] 已完成项', updatedAt: new Date(2026, 11, 20, 10, 0) })
  ];
}

describe('C87-① 查询块标记识别（spec §9 C87「正文含查询块标记（Spec 锁定语法）」；DESIGN §3.1 C-4 裁定——info string=query 围栏，编排者预裁定在案）', () => {
  it('```query 围栏命中：query = 围栏内容整体原样 + info/lineIndex/orderIndex（0 起文档序——extractBodyLinks 同族口径）', () => {
    const body = '# 标题\n\n前文段\n\n```query\ntag:reading\n```\n\n后文段';
    const blocks = extractQueryBlocks(body);
    expect(blocks, 'query info-string 围栏应识别为恰 1 个查询块').toHaveLength(1);
    expect(blocks[0]!.query, '查询文本 = 围栏内容整体原样（零 trim——scanTokens 空白切分天然兼容）').toBe('tag:reading');
    expect(blocks[0]!.info, 'info string 钉死 query（C-4 裁定——language-query 围栏判定数据面）').toBe('query');
    expect(blocks[0]!.lineIndex, 'lineIndex = 围栏起始行（0 起——前文 4 行：# 标题/空/前文段/空 → 索引 4）').toBe(4);
    expect(blocks[0]!.orderIndex, '单块 orderIndex = 0（文档序 0 起）').toBe(0);
  });

  it('非 query info 零识别（```js 代码围栏/``` 无 info/```queryx 近似名——info=query 精确判定，正文代码块零误吞）', () => {
    const body = '```js\nconst a = 1;\n```\n\n```\nplain\n```\n\n```queryx\ntag:reading\n```\n\n```query\n tag:reading \n```';
    const blocks = extractQueryBlocks(body);
    expect(blocks, '仅末块 info=query 精确命中（js/无 info/queryx 皆零识别——普通代码块回归正文渲染）').toHaveLength(1);
    expect(blocks[0]!.query, '命中块内容原样（前后空格原样保留——scanTokens 词法层消化）').toBe(' tag:reading ');
  });

  it('~~~ 波浪线变体同族识别（FENCE_RE ~{3,} 同口径——wiki-refs/wiki-links 逐模块副本先例；QA 提案口径披露）', () => {
    const body = '~~~query\ntype:note\n~~~';
    const blocks = extractQueryBlocks(body);
    expect(blocks, '~~~query 变体应识别（围栏开闭同字符口径沿 FENCE_RE 状态机族）').toHaveLength(1);
    expect(blocks[0]!.query, '波浪围栏内容同口径原样').toBe('type:note');
  });

  it('同文多查询块独立提取（每块独立——§3.4 边界「同文多查询块（每块独立状态独立披露）」数据面；order/lineIndex 各自正确）', () => {
    const body = '第一块\n\n```query\ntag:reading\n```\n\n中段文本\n\n```query\ntype:link\n```\n\n尾段';
    const blocks = extractQueryBlocks(body);
    expect(blocks, '两查询块各提取').toHaveLength(2);
    expect(blocks.map((b) => b.query), '内容序 = 文档序').toEqual(['tag:reading', 'type:link']);
    expect(blocks.map((b) => b.orderIndex), 'orderIndex 文档序 0/1').toEqual([0, 1]);
    expect(blocks[0]!.lineIndex, '首块起始行 2（0 第一块/1 空行/2 围栏开——桌面验算在册）').toBe(2);
    // 次块行号桌面验算：3 内容/4 围栏闭/5 空/6 中段文本/7 空/8 次块围栏开
    expect(blocks[1]!.lineIndex, '次块起始行 8（首块内容/闭围栏/空行/中段文本/空行之后——0 起逐行验算）').toBe(8);
  });
});

describe('C87-② search-syntax 复用与结果执行（spec §9 C87「复用 search-syntax AST 与 SearchService」；DESIGN §3.3 两路编排——纯操作符路径 buildOperatorHits 同源）', () => {
  it('操作符族命中语义同源（tag 精确大小写敏感/type 枚举/phrase body 不敏感子串/-排除合取否定/task-todo extractTodos 联动——夹具 updatedAt 倒序精确钉死）', () => {
    const notes = sampleNotes();
    const ids = (q: string): string[] => runQueryBlock(notes, q).hits.map((h) => h.id);
    expect(ids('tag:reading'), 'tag: 精确匹配 n1+n3，updatedAt 倒序 = n3(12-23) → n1(12-22)').toEqual(['n3', 'n1']);
    expect(ids('type:link'), 'type: 枚举命中 n2').toEqual(['n2']);
    expect(ids('"rust 所有权"'), 'phrase body 大小写不敏感子串命中 n3').toEqual(['n3']);
    expect(ids('"RUST 所有权"'), 'phrase 大小写不敏感口径（matchesSyntax lowerBody 既有）').toEqual(['n3']);
    expect(ids('-tag:project'), '-排除合取否定：n2 排除 → n3/n1/n4（倒序）').toEqual(['n3', 'n1', 'n4']);
    expect(ids('tag:reading type:note'), '跨类型 AND：n1+n3 皆 note+reading').toEqual(['n3', 'n1']);
    expect(ids('task-todo:买'), 'task-todo: 三前缀族联动 extractTodos——n4 未勾选「买牛奶」term 子串命中').toEqual(['n4']);
  });

  it('复用证明（oracle 等价）：runQueryBlock hits 与 buildOperatorHits(notes, parseSearchSyntax(query)) 逐 id 相等 + SearchHit 形状 {id, snippet 空串, score 0} + updatedAt 倒序（同源零重实现）', () => {
    const notes = sampleNotes();
    for (const query of ['tag:reading', 'type:link', '-tag:project', 'tag:reading type:note', 'task-todo:买']) {
      const mine = runQueryBlock(notes, query).hits;
      const oracle = buildOperatorHits(notes, parseSearchSyntax(query));
      expect(mine.map((h) => h.id), `query「${query}」命中序应与 shared 纯函数编排逐位一致（复用零重实现）`).toEqual(oracle.map((h) => h.id));
      for (const hit of mine) {
        expect(hit.snippet, 'SearchHit.snippet 恒空串（buildOperatorHits 既有口径——不产生新 snippet 路径）').toBe('');
        expect(hit.score, 'SearchHit.score 恒 0（内存路径零打分——既有口径）').toBe(0);
      }
    }
  });

  it('多行查询内容 = 单行同语义（scanTokens 空白切分零特判——"tag:reading\\ntype:note" ≡ "tag:reading type:note"；DESIGN §3.2 查询文本口径）', () => {
    const notes = sampleNotes();
    const multiline = runQueryBlock(notes, 'tag:reading\ntype:note').hits.map((h) => h.id);
    const singleline = runQueryBlock(notes, 'tag:reading type:note').hits.map((h) => h.id);
    expect(multiline, '多行围栏内容经空白切分与单行同语义').toEqual(singleline);
    expect(multiline, '样本命中序精确（n3 → n1）').toEqual(['n3', 'n1']);
  });
});

describe('C87-③ 错误态披露与结果上限（spec §9 C87「If 查询无效，系统必须呈错误态文案、不得阻断其余正文渲染」；DESIGN §3.4 五态/§3.2 cap）', () => {
  it('空值标记族 → error + errorKind 四形态各归其位（tag:/type:/-/task: 空值 + 非法 type 值归并 emptyType——「查询条件不完整：{前缀} 需要值」族文案 = 渲染层面）', () => {
    const notes = sampleNotes();
    const cases: Array<[string, 'emptyTag' | 'emptyType' | 'emptyExclude' | 'emptyTask']> = [
      ['tag:', 'emptyTag'],
      ['type:', 'emptyType'],
      ['-', 'emptyExclude'],
      ['-tag:', 'emptyExclude'],
      ['task:', 'emptyTask'],
      ['type:bogus', 'emptyType']
    ];
    for (const [query, kind] of cases) {
      const result = runQueryBlock(notes, query);
      expect(result.status, `查询「${query}」空值/非法标记应呈错误态（不得静默全量命中）`).toBe('error');
      expect(result.errorKind, `查询「${query}」errorKind 应归并 ${kind}（search-syntax AST 标志同源——非法 type 值归并 emptyType 既有口径）`).toBe(kind);
      expect(result.hits, `查询「${query}」错误态零命中（AND 短路——空候选集诚实）`).toEqual([]);
    }
  });

  it('零命中 ≠ 错误：合法查询零命中 → status ok + hits 空（「没有匹配的笔记」轻文本数据面——loading≠empty≠error 语义区分 §3.4）；runQueryBlock 全形态零抛错（块级隔离异常安全数据面）', () => {
    const notes = sampleNotes();
    const empty = runQueryBlock(notes, 'tag:不存在标签');
    expect(empty.status, '合法查询零命中是 ok 态非 error（空态文案「没有匹配的笔记」数据前提）').toBe('ok');
    expect(empty.hits, '零命中空数组').toEqual([]);
    expect(empty.truncated, '零命中零截断').toBe(false);
    // 异常安全：错误族/零命中/正常三形态皆返回值零抛错——「不得阻断其余正文渲染」的纯函数侧前提
    expect(() => runQueryBlock(notes, 'tag:')).not.toThrow();
    expect(() => runQueryBlock(notes, 'tag:reading')).not.toThrow();
    expect(() => runQueryBlock([], 'tag:reading')).not.toThrow();
  });

  it('cap 上限：12 篇命中 > LIMIT 10 → hits 10 + truncated true（「仅显示前 10 条结果」弱文本数据面——C76 截断披露同哲学禁虚构全量）；≤10 → truncated false；LIMIT=10 C-5 建议值钉死（架构常量可校——校值则夹具随动）', () => {
    expect(QUERY_BLOCK_RESULT_LIMIT, '结果上限常量 = 10（C-5 设计侧建议值——架构常量可校，头注披露）').toBe(10);
    const bulk = Array.from({ length: 12 }, (_, i) =>
      note(`c${String(i + 1).padStart(2, '0')}`, `批量笔记 ${i + 1}`, { tags: ['bulk'], updatedAt: new Date(2026, 11, 1, 10, 0 + i) })
    );
    const over = runQueryBlock(bulk, 'tag:bulk');
    expect(over.status, '合法查询 ok 态').toBe('ok');
    expect(over.hits.length, '命中 12 > 上限 10 → 截断至 10').toBe(10);
    expect(over.truncated, 'truncated=true（cap 弱文本披露数据面）').toBe(true);
    expect(over.hits[0]!.id, '截断保留最新序（updatedAt 倒序——c12 10:11 最新）').toBe('c12');
    const under = runQueryBlock(bulk.slice(0, 10), 'tag:bulk');
    expect(under.hits.length, '命中恰 10 → 全量保留').toBe(10);
    expect(under.truncated, '恰上限零截断（> 才截断——界值钉死）').toBe(false);
  });
});

describe('C87 思源同步退化（spec §9 C87「While 思源同步，查询块标记必须退化纯文本并披露」；DESIGN §3.1②/§4.9——绿守护·收集失败侧休眠披露）', () => {
  it('零转换绿守护：toSiyuanMarkdown 对 query 围栏字节级原样保留 + issues 零查询块条目（围栏 = GFM 既有约定思源侧按普通代码块渲染 = 退化纯文本天然成立；披露面 = 渲染层脚注 + C-6 主案架构域未定）', () => {
    const body = '# 标题\n\n```query\ntag:reading\n```\n\n正文段';
    const result = toSiyuanMarkdown(body, []);
    expect(result.markdown, 'query 围栏在思源推送链应字节级原样保留（零转换——同步引擎纪律 §4.9；[[...]]/围栏皆非转换面）').toBe(body);
    expect(result.issues, '零查询块相关披露条目（推送链现状对围栏静默——披露面归渲染层脚注与架构域状态栏主案）').toEqual([]);
    expect(result.lossy, 'lossy=false（围栏非降级形态——GFM 原生）').toBe(false);
  });
});