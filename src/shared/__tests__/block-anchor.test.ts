/**
 * C86 块级引用与嵌入 — shared/wiki-links.ts 块锚扩展纯函数测试先写（v0.18.0 批 2；QA「严过关」撰写，
 * 写测试角色 ≠ 写代码角色）。[[note#anchor]] 解析 + 三态分流 + 片段提取 + 递归深度 1 + 思源退化零转换。
 *
 * 依据（EARS 回溯，spec.md §9 C86 + batch2/DESIGN.md §4 + OQ3 代理裁定）：
 * - ①「When 正文含 [[note#anchor]]，渲染层必须解析为块锚并内联嵌入目标片段（围栏与行内代码排除，
 *   口径沿 wiki-refs）。」——OQ3 代理裁定生效：自定 [[note#anchor]] 语法（DESIGN §4.1；OPEN-DECISIONS
 *   在册）；排除口径沿 wiki-refs 逐字（FENCE_RE 状态机 + maskInlineCode 镜像 + ![[ 嵌入排除）。
 * - ②「If 锚点不存在，系统必须呈未解析弱化态（点击创建纪律扩展至块级）。」——C-10 解释性裁定：
 *   锚级「点击创建」不做（跨笔记正文写入超只读边界）；执行口径 = 笔记级创建不变（态③ createTitle =
 *   笔记标题段）；锚不存在 = 弱化披露 + 跳笔记零定位（态②）。弱化样式（--wiki-unresolved 虚线）= rig 面。
 * - ③「While 思源同步，块锚标记必须退化纯文本并披露（OQ3 代理裁定口径）。」——DESIGN §4.9：同步推送
 *   标记字节原样保留（零转换——同步引擎纪律），思源侧按纯文本显示（[[...]] 在思源侧非块嵌入语义）；
 *   披露面主案（状态栏一次性）/备选（容器 title）= C-6 架构域未定——缺口披露 test-plan §7。
 *
 * 落位分歧披露（架构域裁定项——test-plan §7 登记）：spec §5 契约清单「shared/wiki-refs.ts 扩展块锚」
 * vs DESIGN §4.1「解析落位：shared/wiki-links.ts transformWikiLinks 扩展（落位归架构域裁定）」两读并存。
 * 本文件按 DESIGN §4.1 wiki-links.ts 先写（语义正确性：块锚 = 链接解析域 + ViewerEditor 消费锚实证；
 * wiki-refs.ts 为 C43 改名引用扫描/改写域）。若架构裁定 wiki-refs.ts → import 路径机械改址
 * （断言语义零改动——批 1 #2 backup-schedule-config 文件移位先例纪律）。
 * 受保护邻接面实测：wiki-links.test.ts 零 [[x#y]] 锚点形态用例（findstr # 与 [[ 同行零命中）——
 * transformWikiLinks 扩展对既有 43+ 例断言零冲突面。
 *
 * 契约（QA 提案口径——API 签名为提案，设计轮确认为准；批 1 D-1 纪律：冲突时机械改址语义零改动）：
 * - extractBlockAnchors(body): BlockAnchorRef[]——{ noteTitle(首 # 前段 trim), anchor(首 # 后段 trim),
 *   lineIndex(0 起), orderIndex(文档序 0 起) }；无 # 的 [[标题]] 为零命中（笔记级双链域边界——
 *   extractBodyLinks 域不归块锚）；别名词法 [[note#anchor|别名]] 零提取（C-9 首版不支持——wiki-links
 *   既有别名保留字面路径 UNCLEAR-1 同族）。
 * - resolveBlockAnchor(notes, graph: LinkGraph, ref): BlockAnchorResolution——state 三态分流
 *   'embed' | 'missing-anchor' | 'missing-note'；embed/missing-anchor 携 noteId（titleToId 唯一命中
 *   口径——wiki-links 同源）；embed 携 fragment（锚标题节文本，含锚标题本身）；missing-note 携
 *   createTitle（笔记标题段）；depthLimited（片段内含块锚标记 → true——递归深度 1 硬限 §4.1）。
 * - 片段范围 = 标准节语义：锚标题起至下一个同级或更高级标题前（无则至文档尾）；更深级标题不截断
 *   （H2 节内 H3 留在节内）；锚匹配 = 标题文本 trim 全等（DESIGN §4.1），同名歧义首个匹配（大纲
 *   同口径 OQ1）；标题体系 = extractHeadings h1-h6 既有（ATX + Setext）。
 *
 * 夹具算术披露：
 * - 主目标笔记夹具行谱（0 起）：0 '# 总览' / 1 '总览内容。' / 2 空 / 3 '## 核心观点' / 4 '观点一。' /
 *   5 空 / 6 '### 细节' / 7 '细节内容。' / 8 空 / 9 '## 行动项' / 10 '行动内容。'——锚 '核心观点'(H2)
 *   片段 = 行 3..8（至行 9 同级边界前，H3 细节行 6-7 更深不截断）；锚 '总览'(H1) 片段 = 行 0..尾
 *   （无更高级/同级标题）；锚 '行动项'(末 H2) 片段 = 行 9..尾。
 * - 片段尾随空行处理口径不钉（渲染面 trim 族——内容包含性断言替代逐字节钉死，防过度指定）。
 * - 夹具互检：三态夹具标题/锚键空间互斥 disjoint（阅读笔记×核心观点 = embed；阅读笔记×不存在节 =
 *   missing-anchor；幽灵笔记×任意锚 = missing-note）——同键空间无互斥胜负矛盾；深度 1 夹具独立
 *   （嵌套标记只出现在专属节内，不污染主片段断言）。
 * - 设计待定项登记（本文件不钉——test-plan §7）：①锚文本含 # 的切分口径（首 # 分 vs 全配——§4.4
 *   「零转义语法首版登记」边界）；②重名标题歧义块锚态（ambiguousTitles 同族字面保留 vs missing-note
 *   路由——宁缺勿错口径两读）；③depthLimited 形态（布尔 vs 深度计数）为提案。
 *
 * 红绿预期：wiki-links.ts 既有而块锚导出未建——extractBlockAnchors/resolveBlockAnchor 运行时红
 * （undefined 调用 TypeError；typecheck TS2305 预期噪声纪律：禁删 import/删测试消除）；绿守护两枚
 * （siyuan-convert 零转换 + transformWikiLinks 笔记级路径）当前即绿激活（Phase 3 施工须保持——
 * 破坏即回归）。跨层披露：core/siyuan/siyuan-convert 导入 = 测试侧特权（related-notes.test Tokenizer
 * 注入先例同口径——被测模块本体零 core 依赖）。
 */
import { describe, it, expect } from 'vitest';
import { buildLinkGraph, extractBlockAnchors, KBNOTE_SCHEME, KBUNRESOLVED_SCHEME, resolveBlockAnchor, transformWikiLinks } from '../wiki-links';
import { toSiyuanMarkdown } from '../../core/siyuan/siyuan-convert';
import type { Note } from '../types';

/** 笔记夹具（Note 模型直构） */
function note(id: string, title: string, body = ''): Note {
  return {
    meta: {
      id,
      type: 'note',
      title,
      tags: [],
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z'
    },
    body,
    relativePath: `notes/${id}.md`
  };
}

/** 主目标笔记正文（行谱见头注夹具算术披露——H1 总览/H2 核心观点含 H3 细节/H2 行动项） */
const MAIN_BODY = ['# 总览', '总览内容。', '', '## 核心观点', '观点一。', '', '### 细节', '细节内容。', '', '## 行动项', '行动内容。'].join('\n');

/** 主夹具库：阅读笔记（MAIN_BODY）+ 行动项笔记 */
function sampleNotes(): Note[] {
  return [note('n1', '阅读笔记', MAIN_BODY), note('n2', '行动项笔记', '# 行动项\n去执行。\n')];
}

describe('C86-① [[note#anchor]] 解析（spec §9 C86「围栏与行内代码排除，口径沿 wiki-refs」；DESIGN §4.1 排除口径逐字）', () => {
  it('命中解析：首 # 分段 + 两段各 trim + lineIndex/orderIndex（0 起文档序）；无 # 的 [[标题]] 零块锚提取（笔记级双链域边界）', () => {
    const body = '# 标题\n\n参见 [[阅读笔记#核心观点]] 与 [[阅读笔记]] 尾注\n';
    const refs = extractBlockAnchors(body);
    expect(refs, '仅带锚标记命中（无 # 的 [[阅读笔记]] 属笔记级双链域——块锚零提取）').toHaveLength(1);
    expect(refs[0]!.noteTitle, 'noteTitle = 首 # 前段').toBe('阅读笔记');
    expect(refs[0]!.anchor, 'anchor = 首 # 后段').toBe('核心观点');
    expect(refs[0]!.lineIndex, 'lineIndex = 命中行（0 起——标题行 0/空行 1/参见行 2）').toBe(2);
    expect(refs[0]!.orderIndex, 'orderIndex 文档序 0 起').toBe(0);
    const spaced = extractBlockAnchors('[[ 阅读笔记 # 核心观点 ]]');
    expect(spaced[0]!.noteTitle, '内文本两段各 trim（标题 trim 精确匹配口径同族——wiki-links inner trim 先例）').toBe('阅读笔记');
    expect(spaced[0]!.anchor, '锚段 trim').toBe('核心观点');
  });

  it('代码围栏排除：``` 围栏内块锚标记零提取（FENCE_RE 状态机——闭围栏后恢复正常提取；未闭合至文档尾排除族）', () => {
    const body = '```\n[[阅读笔记#核心观点]]\n```\n\n围栏外 [[阅读笔记#核心观点]]\n';
    const refs = extractBlockAnchors(body);
    expect(refs, '围栏内零提取、围栏外一条命中（wiki-refs 排除口径逐字——EARS「围栏与行内代码排除」）').toHaveLength(1);
    expect(refs[0]!.lineIndex, '命中行 = 围栏外行（0 围栏开/1 内文/2 闭/3 空/4 命中）').toBe(4);
  });

  it('行内代码排除：反引号跨度内块锚标记零提取（maskInlineCode 镜像口径——wiki-refs.ts:33-71 先例同族）', () => {
    const body = '行内码 `[[阅读笔记#核心观点]]` 与正文 [[阅读笔记#核心观点]]\n';
    const refs = extractBlockAnchors(body);
    expect(refs, '反引号跨度内零提取（掩码后正则不命中）；跨度外正文命中一条').toHaveLength(1);
    expect(refs[0]!.lineIndex, '同行命中（行内码排除不吞整行）').toBe(0);
  });

  it('![[ 嵌入前缀排除：前一字符 ! 判定同款（wiki-refs.ts:81 ![[ 排除先例——嵌入块保留字面族）', () => {
    const body = '![[阅读笔记#核心观点]]\n\n[[阅读笔记#核心观点]]\n';
    const refs = extractBlockAnchors(body);
    expect(refs, '![[ 前缀零提取（嵌入块语义保留字面）；无前缀命中一条').toHaveLength(1);
    expect(refs[0]!.lineIndex, '命中行 = 第二条（行 0 为 ![[ 嵌入）').toBe(2);
  });

  it('同文多标记独立提取（orderIndex/lineIndex 各自正确——§4.4 边界「同文多嵌入（每块独立解析独立态）」数据面）', () => {
    const body = '首 [[阅读笔记#核心观点]]\n中 [[阅读笔记#行动项]]\n尾 [[行动项笔记#行动项]]\n';
    const refs = extractBlockAnchors(body);
    expect(refs, '三条标记全提取').toHaveLength(3);
    expect(refs.map((r) => `${r.noteTitle}#${r.anchor}`), '文档序保持').toEqual(['阅读笔记#核心观点', '阅读笔记#行动项', '行动项笔记#行动项']);
    expect(refs.map((r) => r.orderIndex), 'orderIndex 0/1/2').toEqual([0, 1, 2]);
    expect(refs.map((r) => r.lineIndex), 'lineIndex 0/1/2').toEqual([0, 1, 2]);
  });

  it('别名词法零提取（C-9 首版不支持：[[note#anchor|别名]] 不入块锚解析——wiki-links 既有别名保留字面路径 UNCLEAR-1 同族；展示层扩展面登记）', () => {
    const refs = extractBlockAnchors('参见 [[阅读笔记#核心观点|我的别名]] 尾注\n');
    expect(refs, '带别名块锚标记零提取（别名语法首版不支持——块锚 = 结构引用语义）').toEqual([]);
  });
});

describe('C86 片段范围与锚点匹配（DESIGN §4.1 标准节语义 + §4.4 边界——标题体系 extractHeadings h1-h6 既有）', () => {
  it('片段 = 锚标题节（含锚标题本身——所见即所得节 §4.1；更深级 H3 不截断；至下一同级/更高级标题前）', () => {
    const notes = sampleNotes();
    const graph = buildLinkGraph(notes);
    const ref = { noteTitle: '阅读笔记', anchor: '核心观点', lineIndex: 0, orderIndex: 0 };
    const res = resolveBlockAnchor(notes, graph, ref);
    expect(res.state, '笔记与锚均存在 → 态① embed').toBe('embed');
    expect(res.noteId, 'noteId = titleToId 唯一命中').toBe('n1');
    expect(res.fragment, '片段含锚标题本身（容器头零重复渲染前提——§4.1「片段含锚标题本身」）').toContain('## 核心观点');
    expect(res.fragment, '片段含节内容').toContain('观点一。');
    expect(res.fragment, '更深级 H3 细节不截断（H2 节边界 = 下一同级/更高级——H3 更深留节内）').toContain('### 细节');
    expect(res.fragment, '边界截止：下一 H2「行动项」节内容不入片段').not.toContain('行动内容。');
    expect(res.fragment, '总览节内容不入片段（锚起算——非全文）').not.toContain('总览内容。');
  });

  it('无下一同级/更高级标题 → 片段至文档尾（H1 锚与末节 H2 锚两形态）', () => {
    const notes = sampleNotes();
    const graph = buildLinkGraph(notes);
    const h1 = resolveBlockAnchor(notes, graph, { noteTitle: '阅读笔记', anchor: '总览', lineIndex: 0, orderIndex: 0 });
    expect(h1.state, 'H1 锚 embed').toBe('embed');
    expect(h1.fragment, 'H1 锚片段至文档尾（无同级/更高级标题——H2/H3 更深不截断）').toContain('行动内容。');
    expect(h1.fragment, 'H1 锚片段含自身标题行').toContain('# 总览');
    const lastH2 = resolveBlockAnchor(notes, graph, { noteTitle: '阅读笔记', anchor: '行动项', lineIndex: 0, orderIndex: 0 });
    expect(lastH2.fragment, '末节 H2 锚片段至文档尾').toContain('行动内容。');
    expect(lastH2.fragment, '末节片段不含前节内容').not.toContain('观点一。');
  });

  it('锚点标题体系 = h1-h6 既有（Setext 下划线标题为锚目标同口径命中——extractHeadings 体系复用零重实现）', () => {
    const notes = [note('s1', '下划线笔记', '下划线标题\n===\n内容段。\n')];
    const graph = buildLinkGraph(notes);
    const res = resolveBlockAnchor(notes, graph, { noteTitle: '下划线笔记', anchor: '下划线标题', lineIndex: 0, orderIndex: 0 });
    expect(res.state, 'Setext H1 标题可作锚（标题体系 = extractHeadings h1-h6——ATX/Setext 双形态）').toBe('embed');
    expect(res.fragment, 'Setext 节片段含标题行与内容').toContain('内容段。');
  });

  it('同名锚歧义首个匹配（大纲同口径 OQ1——同名标题不合并 orderIndex 区分；歧义首个匹配 §4.4 边界）', () => {
    const notes = [note('a1', '歧义笔记', '## 备注\n备注一内容。\n\n## 备注\n备注二内容。\n')];
    const graph = buildLinkGraph(notes);
    const res = resolveBlockAnchor(notes, graph, { noteTitle: '歧义笔记', anchor: '备注', lineIndex: 0, orderIndex: 0 });
    expect(res.state, '同名锚存在 → embed（首个匹配非空态）').toBe('embed');
    expect(res.fragment, '片段 = 首个「## 备注」节').toContain('备注一内容。');
    expect(res.fragment, '次个同名节不入片段').not.toContain('备注二内容。');
  });

  it('递归深度 1 硬限（片段内出现的 [[note#anchor]] 标记不再二次嵌入——防无限嵌套与循环引用；A 嵌 B/B 嵌 A 天然阻断 §4.1）', () => {
    const notes = [
      note('r1', '嵌套笔记', '## 嵌套节\n外层内容。参见 [[嵌套笔记#内层节]] 与 [[其他笔记#某节]]。\n\n## 内层节\n内层内容。\n'),
      note('r2', '其他笔记', '## 某节\n某节内容。\n')
    ];
    const graph = buildLinkGraph(notes);
    const res = resolveBlockAnchor(notes, graph, { noteTitle: '嵌套笔记', anchor: '嵌套节', lineIndex: 0, orderIndex: 0 });
    expect(res.state, '嵌套节解析为 embed').toBe('embed');
    expect(res.depthLimited, '片段内含块锚标记 → depthLimited=true（渲染层禁二次嵌入信号——QA 提案形态披露）').toBe(true);
    expect(res.fragment, '片段保留标记文本（渲染层按行内链接/弱态常规渲染——非吞除）').toContain('[[嵌套笔记#内层节]]');
    const clean = resolveBlockAnchor(notes, graph, { noteTitle: '其他笔记', anchor: '某节', lineIndex: 0, orderIndex: 0 });
    expect(clean.depthLimited, '无嵌套标记片段 depthLimited=false（或 falsy——零标记基线）').toBeFalsy();
  });
});

describe('C86-②③ 三态分流（spec §9 C86 锚点失效弱化/笔记缺失未解析；DESIGN §4.2 + C-10 笔记级创建口径）', () => {
  it('态① embed：笔记唯一标题命中 + 锚命中 → noteId + 片段非空（嵌入容器渲染 = rig 面；点击 openNoteAndLocate 数据面 noteId+anchor 齐备）', () => {
    const notes = sampleNotes();
    const graph = buildLinkGraph(notes);
    const res = resolveBlockAnchor(notes, graph, { noteTitle: '阅读笔记', anchor: '行动项', lineIndex: 0, orderIndex: 0 });
    expect(res.state, '双命中 → embed').toBe('embed');
    expect(res.noteId, 'noteId 齐备（容器点击 = openNoteAndLocate(noteId, anchorText) C48 复用数据面）').toBe('n1');
    expect(res.fragment, '片段非空').toBeTruthy();
    expect(String(res.fragment), '点击定位锚文本数据面 = 锚原文').toContain('行动内容。');
  });

  it('态② missing-anchor（锚点失效退化）：笔记命中 + 锚不存在 → noteId 保留（跳笔记零定位）+ 片段缺省（锚级点击创建不做——C-10 执行口径；弱化样式 = rig 面）', () => {
    const notes = sampleNotes();
    const graph = buildLinkGraph(notes);
    const res = resolveBlockAnchor(notes, graph, { noteTitle: '阅读笔记', anchor: '不存在的节', lineIndex: 0, orderIndex: 0 });
    expect(res.state, '锚不存在 → missing-anchor 弱化态（EARS「未解析弱化态」数据面）').toBe('missing-anchor');
    expect(res.noteId, '笔记命中保留 noteId（标题段可点内链——renderWikiLink 同款跳转数据面 §4.2 态②）').toBe('n1');
    expect(res.fragment, '片段缺省（锚不存在零嵌入——诚实退化）').toBeUndefined();
  });

  it('态③ missing-note（笔记不存在）：createTitle = 笔记标题段（不含 #锚——既有 kbunresolved 全文创建口径修正面；笔记级创建纪律 C-10 不变；锚点随创建丢弃）', () => {
    const notes = sampleNotes();
    const graph = buildLinkGraph(notes);
    const res = resolveBlockAnchor(notes, graph, { noteTitle: '幽灵笔记', anchor: '核心观点', lineIndex: 0, orderIndex: 0 });
    expect(res.state, '笔记不存在 → missing-note 未解析弱化态').toBe('missing-note');
    expect(res.createTitle, 'createTitle = 标题段「幽灵笔记」（点击 = createNoteFromUnresolved 既有动作 store.ts:1174——创建笔记非锚，锚点随创建丢弃 §4.2 态③）').toBe('幽灵笔记');
    expect(res.noteId, 'noteId 缺省（无命中目标）').toBeUndefined();
    expect(res.fragment, '片段缺省（零嵌入）').toBeUndefined();
  });
});

describe('C86 思源退化与既有面零回归（spec §9 C86-③ OQ3 代理裁定；DESIGN §4.9 零转换纪律——绿守护当前激活）', () => {
  it('零转换绿守护：toSiyuanMarkdown 对 [[note#anchor]] 正文字节级原样 + issues 零块锚条目（思源侧 [[...]] 非块嵌入语义 = 纯文本显示退化天然成立；披露面 C-6 主案/备选架构域未定——缺口披露）', () => {
    const body = '# 标题\n\n嵌入 [[阅读笔记#核心观点]] 尾注\n';
    const result = toSiyuanMarkdown(body, []);
    expect(result.markdown, '块锚标记在思源推送链应字节级原样保留（零转换——同步引擎纪律 §4.9；OQ3 代理裁定口径）').toBe(body);
    expect(result.issues, '零块锚相关披露条目（推送链现状对 [[...]] 静默——披露面归状态栏主案/容器 title 备选，C-6 未定）').toEqual([]);
    expect(result.lossy, 'lossy=false（块锚非降级转换形态——零转换前提）').toBe(false);
  });

  it('transformWikiLinks 笔记级路径零污染绿守护：[[标题]]（无 #）已解析 kbnote:// 与未解析 kbunresolved:// 既有口径不变（块锚扩展不污染笔记级双链——OQ3 基线「推送/拉取链零改动，绝不生成 ((块引用)) 语义」头注自证同族）', () => {
    const notes = [note('n1', '阅读笔记', '正文')];
    const graph = buildLinkGraph(notes);
    const out = transformWikiLinks('参见 [[阅读笔记]] 与 [[幽灵笔记]] 尾注', graph);
    expect(out, '已解析标题 → kbnote:// 合成链接（既有 C01 口径零变更）').toContain(`[阅读笔记](${KBNOTE_SCHEME}n1)`);
    expect(out, '未解析标题 → kbunresolved:// 标记链接（C45 点击创建既有口径零变更）').toContain(`[幽灵笔记](${KBUNRESOLVED_SCHEME}${encodeURIComponent('幽灵笔记')})`);
    expect(out, '正文其余文本零变更').toContain('尾注');
  });
});