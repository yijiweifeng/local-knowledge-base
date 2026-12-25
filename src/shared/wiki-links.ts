/**
 * C01 双向链接解析纯函数模块（批次 3 T01，设计 1.4.1）：
 * 零依赖、零 DOM、零 store、零 IPC——node 环境直接单测；解析/反链全程零写文件。
 *
 * 解析口径（设计 1.4.1 规则表，单测钉死）：
 * - 行扫描状态机：代码围栏（```/~~~ 开闭，批次 2 headings.ts 同款口径）内一律不提取；
 *   行内代码逐行反引号跨度配对（成对反引号之间内容视为代码跳过；未闭合至行尾视为代码——保守口径）；
 * - wiki 链接：`[[标题]]` 且前一字符非 `!`（`![[` 嵌入块范围外保留字面）；
 *   含 `|` 的别名语法（UNCLEAR-1）不提取、保留字面；
 * - Markdown 链接：`[锚文本](目标)`，目标非 `!` 前缀（图片排除）、非外链 scheme、非 `#锚点`；
 *   标题按 trim 精确匹配（重名歧义不建链）；Markdown 目标按 UUID basename / `notes/` 路径段解析，
 *   候选 id 必须存在于内存笔记集（目标不存在不建链——宁缺勿错）；
 * - 引用图单条目缓存：buildLinkGraph 以 notes 数组引用为键，引用相同直接返回（O(1)）。
 *
 * 思源口径（OQ3 基线）：本模块纯渲染层内存计算，推送/拉取链零改动，
 * 绝不生成 `((块引用))` 语义；链接属正文内容，用户增删触发正常同步属既有语义。
 *
 * C86 块锚扩展（v0.18.0 批 2 iter-4；system-design §4.2-§4.5——渲染图建面 + 渲染消费面
 * 落位）：[[note#anchor]] 自定语法（OQ3 代理裁定——思源侧零转换字节透传，C-6 披露面 =
 * BlockEmbed 容器 title）；parseBlockAnchor 词法单源 = shared/wiki-refs.ts（本模块 import
 * 消费——同层互引零循环，wiki-refs 不反向 import 本模块方向不变）；extractBlockAnchors
 * 排除口径复用 extractBodyLinks 逐字（围栏/行内代码/![[/别名）；resolveBlockAnchor 三态
 * 分流 + 片段提取（标题体系 ATX/Setext 围栏感知行位扫描——trim 全等首个匹配，标题口径
 * 随 extractHeadings 同族；shared 层零 renderer import 硬约束——归一化细化面登记迭代笔记）；
 * computeLinkGraph 块引用参与建图（ParsedLink.anchor 只增可选——MCP 序列化零暴露）；
 * transformLine '#' 分支三态合成（kbnote#anchor= / kbunresolved 标题段 / 字面量退化）。
 */
import { UUID_PATTERN } from './constants';
import type { Note, NoteType } from './types';
import { extractPreviewText } from './preview-text';
import { parseBlockAnchor } from './wiki-refs';

/** 内链合成 href 协议前缀（transformWikiLinks 产出；a 组件拦截判定①） */
export const KBNOTE_SCHEME = 'kbnote://';

/**
 * 未解析链接合成 href 协议前缀（0.13.0 批次 5-2 C45，D2 定夺）：未解析且无重名歧义的
 * `[[标题]]` 合成 `[标题](kbunresolved://<encodeURIComponent(标题)>)` 标记链接；
 * a 组件拦截分支同构渲染未解析样式（弱化色 + 虚线下划线 + cursor pointer + hover 提示），
 * 点击 → store.createNoteFromUnresolved(title)。渲染契约「保留字面」有意升级为
 * 「保留字面 + 未解析样式」（PRD 明示视觉增量）；重名歧义仍保留字面不可点击（宁缺勿错延续）。
 */
export const KBUNRESOLVED_SCHEME = 'kbunresolved://';

/** 摘录截断长度（码点；超长加「…」，UNCLEAR-8 命中行单行摘录口径） */
export const EXCERPT_MAX_CHARS = 80;

/** 正文中的单条原始链接（提取产出，未解析） */
export interface RawBodyLink {
  kind: 'wiki' | 'markdown';
  /** wiki = [[…]] 内文本；markdown = 链接目标原文（href） */
  target: string;
  /** 展示锚文本（wiki = 内文本原文；markdown = 链接文本） */
  anchorText: string;
  /** 文档序（同类内从 0 起） */
  orderIndex: number;
  /** 命中行号（摘录与 hover 定位用） */
  lineIndex: number;
}

/** 解析成功的出链（目标 id 已确认存在于笔记集） */
export interface ParsedLink {
  targetId: string;
  anchorText: string;
  kind: 'wiki' | 'markdown';
  orderIndex: number;
  /** 命中行纯文本摘录（extractPreviewText 口径，截断 EXCERPT_MAX_CHARS 码点） */
  excerpt: string;
  /** C86 块锚段（system-design §4.2 只增可选——[[标题#锚]] 块引用专属；MCP 序列化零暴露只增；
   *  非块锚链接不设本键（条件增键——既有 toEqual/序列化形状零变化） */
  anchor?: string;
}

/** 入链引用（来源笔记维度） */
export interface InLinkRef {
  sourceId: string;
  sourceTitle: string;
  sourceType: NoteType;
  updatedAt: string;
  excerpt: string;
}

/** 引用图（buildLinkGraph 产出；单条目缓存） */
export interface LinkGraph {
  /** trim 标题 → id（仅唯一标题入表；重名标题入 ambiguousTitles 不入本表） */
  titleToId: Map<string, string>;
  /** 重名歧义标题集（该标题的链接不建链，渲染保留字面） */
  ambiguousTitles: Set<string>;
  /** 全部笔记 id（Markdown 目标解析的存在性判定集） */
  noteIds: Set<string>;
  /** 出链：来源笔记 id → 解析成功链接列表（文档序；C86 起含块引用——anchor 键只增可选） */
  outBySource: Map<string, ParsedLink[]>;
  /** 入链：目标笔记 id → 来源引用列表（自引用在出/入两节均出现——忠实口径，UNCLEAR-2） */
  inByTarget: Map<string, InLinkRef[]>;
}

/** 块锚引用（extractBlockAnchors 产出——C86 测试契约面；QA 先写口径 verbatim） */
export interface BlockAnchorRef {
  /** 笔记标题段（首 '#' 前段 trim——精确匹配口径同 wiki 标题词族，大小写敏感） */
  noteTitle: string;
  /** 锚段（首 '#' 后段 trim——目标笔记内标题文本） */
  anchor: string;
  /** 命中行号（0 起——围栏/行内代码/![[/别名排除口径随 extractBodyLinks 逐字） */
  lineIndex: number;
  /** 文档序（块锚域内序 0 起——无 # 的 [[标题]] 属笔记级双链域零提取边界） */
  orderIndex: number;
}

/** 块锚三态分流（spec §9 C86-②③；DESIGN §4.2——C-10 锚级创建 concurrence 不做：
 *  锚不存在 = 弱化披露 + 跳笔记零定位；笔记级创建纪律不变） */
export type BlockAnchorState = 'embed' | 'missing-anchor' | 'missing-note';

/** 块锚解析结果（resolveBlockAnchor 产出——三态分流渲染消费面数据契约） */
export interface BlockAnchorResolution {
  state: BlockAnchorState;
  /** embed/missing-anchor 携（titleToId 唯一命中口径——wiki-links 同源）；missing-note 缺省 */
  noteId?: string;
  /** embed 携（锚标题节文本——含锚标题本身，DESIGN §4.1 片段语义所见即所得节）；其余缺省 */
  fragment?: string;
  /** missing-note 携（笔记标题段——createNoteFromUnresolved 既有动作数据面；锚点随创建丢弃） */
  createTitle?: string;
  /** 片段内含块锚标记 → true（渲染层禁二次嵌入信号——递归深度 1 硬限 DESIGN §4.1） */
  depthLimited?: boolean;
}

/** 代码围栏开：≤3 前导空格 + ≥3 个连续 ` 或 ~（批次 2 headings.ts / preview-text.ts 同款口径） */
const FENCE_RE = /^ {0,3}(`{3,}|~{3,})/;

/** wiki 链接（内文本不含方括号；`|` 别名在提取侧过滤，UNCLEAR-1） */
const WIKI_LINK_RE = /\[\[([^\[\]]+)\]\]/g;

/** Markdown 行内链接 `[锚文本](目标)`（引用式/图片前缀在判定侧排除） */
const MD_LINK_RE = /\[([^\]]*)\]\(([^)]*)\)/g;

/** 外链 scheme 前缀（http/https/mailto/ftp 等一律排除；`#锚点` 另行排除） */
const URI_SCHEME_RE = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;

/**
 * 行内代码跨度掩码：返回与原行等长的字符串，代码跨度内容替换为等长空格。
 * 配对口径（设计 1.4.1，单测钉死）：反引号串按序入栈，同长度栈顶开串被当前串闭合
 * （闭合串起点至当前串起点之间为代码内容）；仍未闭合的开串 → 至行尾视为代码（保守口径）。
 */
function maskInlineCode(line: string): string {
  interface BacktickRun { start: number; end: number; len: number }
  const runs: BacktickRun[] = [];
  let i = 0;
  while (i < line.length) {
    if (line[i] === '`') {
      const start = i;
      while (i < line.length && line[i] === '`') i += 1;
      runs.push({ start, end: i, len: i - start });
    } else {
      i += 1;
    }
  }
  if (runs.length === 0) return line;
  /** 长度 → 未闭合开串栈（同长度闭合最近开串） */
  const openByLen = new Map<number, BacktickRun[]>();
  const codeRegions: Array<[number, number]> = [];
  for (const run of runs) {
    const stack = openByLen.get(run.len);
    if (stack !== undefined && stack.length > 0) {
      const opener = stack.pop() as BacktickRun;
      codeRegions.push([opener.end, run.start]);
    } else if (stack !== undefined) {
      stack.push(run);
    } else {
      openByLen.set(run.len, [run]);
    }
  }
  // 未闭合开串 → 至行尾视为代码
  for (const stack of openByLen.values()) {
    for (const opener of stack) {
      codeRegions.push([opener.end, line.length]);
    }
  }
  if (codeRegions.length === 0) return line;
  const chars = line.split('');
  for (const [from, to] of codeRegions) {
    for (let k = from; k < to && k < chars.length; k += 1) chars[k] = ' ';
  }
  return chars.join('');
}

/**
 * 从 Markdown 正文提取原始链接（围栏与行内代码排除；口径即单测清单，设计 1.4.1）。
 * 本函数只做「提取」不做「解析」——目标是否可建链由 buildLinkGraph 判定（宁缺勿错）。
 */
export function extractBodyLinks(body: string): RawBodyLink[] {
  const lines = body.split('\n');
  const result: RawBodyLink[] = [];
  let fenceChar = '';
  let fenceLen = 0;
  let fenceCloseRe: RegExp | null = null;
  let wikiOrder = 0;
  let mdOrder = 0;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // ---- 围栏内：所有行跳过，只找闭围栏（未闭合 → 至文档尾自然跳过）----
    if (fenceChar !== '' && fenceCloseRe !== null) {
      if (fenceCloseRe.test(line)) {
        fenceChar = '';
        fenceLen = 0;
        fenceCloseRe = null;
      }
      continue;
    }
    // ---- 围栏开：记录字符与长度，进入围栏态 ----
    const fence = FENCE_RE.exec(line);
    if (fence !== null) {
      const token = fence[1];
      fenceChar = token[0];
      fenceLen = token.length;
      fenceCloseRe = new RegExp(`^ {0,3}${fenceChar}{${fenceLen},}\\s*$`);
      continue;
    }
    // ---- 围栏外：行内代码掩码后扫描（代码跨度内零提取）----
    const masked = maskInlineCode(line);
    for (const m of masked.matchAll(WIKI_LINK_RE)) {
      const at = m.index;
      if (at > 0 && masked[at - 1] === '!') continue; // `![[` 嵌入块范围外，保留字面
      const inner = m[1];
      if (inner.includes('|')) continue; // 别名语法不支持（UNCLEAR-1），保留字面
      result.push({ kind: 'wiki', target: inner, anchorText: inner, orderIndex: wikiOrder++, lineIndex: i });
    }
    for (const m of masked.matchAll(MD_LINK_RE)) {
      const at = m.index;
      if (at > 0 && masked[at - 1] === '!') continue; // 图片语法整体排除
      const target = m[2];
      if (target.length === 0) continue;
      if (target.startsWith('#')) continue; // 页内锚点排除
      if (URI_SCHEME_RE.test(target)) continue; // 外链（http/https/mailto 等）排除
      result.push({ kind: 'markdown', target, anchorText: m[1], orderIndex: mdOrder++, lineIndex: i });
    }
  }
  return result;
}

/**
 * C86 块锚提取（spec §9 C86-①「围栏与行内代码排除，口径沿 wiki-refs」；测试契约面——
 * QA 先写 block-anchor.test.ts 命名 verbatim）：复用 extractBodyLinks 排除口径逐字
 * （FENCE_RE 状态机 + maskInlineCode 镜像 + ![[ 嵌入排除 + | 别名 UNCLEAR-1 过滤——
 * 零词法副本新增），wiki 命中含 '#' 者经 parseBlockAnchor 单源分段（wiki-refs.ts——
 * §4.2 落位裁定）；无 '#' 的 [[标题]] 零提取（笔记级双链域边界——extractBodyLinks 域
 * 不归块锚）；别名词法 [[note#anchor|别名]] 零提取（C-9 首版不支持——块锚 = 结构引用
 * 语义，展示层扩展面登记）；orderIndex = 块锚域内文档序（0 起独立重编号——非 wikiOrder
 * 混计口径，测试契约「文档序 0 起」语义）。
 */
export function extractBlockAnchors(body: string): BlockAnchorRef[] {
  const raws = extractBodyLinks(body);
  const refs: BlockAnchorRef[] = [];
  for (const raw of raws) {
    if (raw.kind !== 'wiki') continue;
    if (!raw.target.includes('#')) continue; // 无 # = 笔记级双链域（零块锚提取边界）
    const parsed = parseBlockAnchor(raw.target);
    if (parsed === null || parsed.anchor === undefined) continue; // 字面量退化（空段组合）
    refs.push({ noteTitle: parsed.title, anchor: parsed.anchor, lineIndex: raw.lineIndex, orderIndex: refs.length });
  }
  return refs;
}

/** ATX 标题行（口径镜像 renderer/lib/headings.ts ATX_RE——≤3 前导空格 + 1-6 个 # + 后随空白或行尾） */
const BLOCK_ATX_RE = /^ {0,3}(#{1,6})(?=\s|$)/;
/** Setext 下划线行（口径镜像 headings.ts UNDERLINE_RE——≤3 前导空格 + 全 = 或全 - 各 ≥1 + 可尾随空白） */
const BLOCK_UNDERLINE_RE = /^ {0,3}(=+|-+)\s*$/;

/**
 * 标题行位扫描（C86 片段边界计算消费——system-design §4.4 语义 shared 侧落位）：
 * extractHeadings 口径镜像（围栏感知 + ATX 收尾 # 串剥离 + Setext 段落回溯合并——
 * 多行段落 join 空格；FENCE_RE/ATX/UNDERLINE 逐模块同口径副本先例族第五枚）；差异面
 * = 行号产出（extractHeadings 无 lineIndex——HeadingInfo 受控扩展禁面：headings.test
 * 全对象 toEqual 形状 + 迭代授权清单外，登记迭代笔记偏差面）：ATX = 标题行；
 * Setext = 段落起始行（下划线行语义归段落起点——§4.4 登记口径，片段含标题与下划线
 * 两行 → 片段内 ReactMarkdown 重渲染 Setext 结构所见即所得）。
 */
function extractHeadingLines(body: string): Array<{ line: number; level: number; text: string }> {
  const lines = body.split('\n');
  /** 逐行分类：para=段落行（Setext 候选）；other=非段落（空行/标题/围栏/下划线/已消费） */
  const kinds: Array<'para' | 'other'> = [];
  const collected: Array<{ line: number; level: number; text: string }> = [];
  let fenceChar = '';
  let fenceLen = 0;
  let fenceCloseRe: RegExp | null = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (fenceChar !== '' && fenceCloseRe !== null) {
      kinds.push('other');
      if (fenceCloseRe.test(line)) {
        fenceChar = '';
        fenceLen = 0;
        fenceCloseRe = null;
      }
      continue;
    }
    const fence = FENCE_RE.exec(line);
    if (fence !== null) {
      const token = fence[1];
      fenceChar = token[0];
      fenceLen = token.length;
      fenceCloseRe = new RegExp(`^ {0,3}${fenceChar}{${fenceLen},}\\s*$`);
      kinds.push('other');
      continue;
    }
    const atx = BLOCK_ATX_RE.exec(line);
    if (atx !== null) {
      const level = atx[1].length;
      const remainder = line.slice(atx[0].length);
      let text = remainder.trim();
      // 收尾 # 串（CommonMark 口径：须 preceded by 空白）；纯 # 内容记空文本——headings.ts 逐字镜像
      text = text.replace(/[ \t]+#+[ \t]*$/, '').trim();
      if (/^#+$/.test(text) && /^\s/.test(remainder)) text = '';
      collected.push({ line: i, level, text });
      kinds.push('other');
      continue;
    }
    const underline = BLOCK_UNDERLINE_RE.exec(line);
    if (underline !== null) {
      const level = underline[1][0] === '=' ? 1 : 2;
      if (i > 0 && kinds[i - 1] === 'para') {
        // 回溯段落起点（连续 para 行；懒延续多行段落合并为一条——remark 整段成标题同口径）
        let start = i - 1;
        while (start - 1 >= 0 && kinds[start - 1] === 'para') start--;
        const text = lines.slice(start, i).map((l) => l.trim()).join(' ');
        collected.push({ line: start, level, text });
        for (let k = start; k < i; k++) kinds[k] = 'other';
      }
      kinds.push('other');
      continue;
    }
    kinds.push(line.trim().length > 0 ? 'para' : 'other');
  }
  return collected;
}

/**
 * C86 块锚解析（三态分流 + 片段提取——spec §9 C86-①② 数据面；DESIGN §4.2 三态分流）：
 * - 态① embed：笔记 titleToId 唯一命中 + 锚标题节命中 → noteId + fragment（锚标题节
 *   文本含锚标题本身——标准节语义：锚标题起至下一同级或更高级标题前，无则至文档尾；
 *   更深级标题不截断 H3 留节内；同名歧义首个匹配——OQ1 大纲同口径）+ depthLimited；
 * - 态② missing-anchor：笔记命中 + 锚不匹配 → noteId 保留（跳笔记零定位数据面——
 *   C-10 锚级创建 concurrence 不做）；
 * - 态③ missing-note：标题不可解析（库内无此标题/空段/歧义——宁缺勿错两读之
 *   missing-note 路由，test-plan §7.2 待定项 4 登记）→ createTitle = 笔记标题段
 *   （createNoteFromUnresolved 既有动作；锚点随创建丢弃）。
 * 锚匹配口径 = 标题文本 trim 全等（设计师 DESIGN §4.1 原文口径；normalizeHeadingText
 * 双侧归一细化面 = renderer 侧 headings.ts 单源——shared 层零 renderer import 硬约束
 * 下本函数不消费，markup 标题锚缺口登记迭代笔记偏差面）；标题体系 = ATX + Setext
 * （extractHeadingLines 镜像 extractHeadings 口径）。depthLimited = 片段内含块锚标记
 * （extractBlockAnchors 词法判定——围栏/行内代码内标记天然排除）→ 渲染层禁二次嵌入
 * 信号（深度 1 硬限：片段内标记按行内链接/弱态常规渲染——非吞除）。
 */
export function resolveBlockAnchor(notes: Note[], graph: LinkGraph, ref: BlockAnchorRef): BlockAnchorResolution {
  const key = ref.noteTitle.trim();
  if (key.length === 0 || graph.ambiguousTitles.has(key)) {
    return { state: 'missing-note', createTitle: key };
  }
  const noteId = graph.titleToId.get(key);
  if (noteId === undefined) return { state: 'missing-note', createTitle: key };
  const note = notes.find((n) => n.meta.id === noteId);
  if (note === undefined) return { state: 'missing-note', createTitle: key }; // 防御：图/笔记集不一致
  const anchorKey = ref.anchor.trim();
  if (anchorKey.length === 0) return { state: 'missing-anchor', noteId };
  const lines = note.body.split('\n');
  const headings = extractHeadingLines(note.body);
  let matchIndex = -1;
  for (let i = 0; i < headings.length; i++) {
    if (headings[i].text.trim() === anchorKey) { matchIndex = i; break; } // 同名歧义首个匹配
  }
  if (matchIndex < 0) return { state: 'missing-anchor', noteId };
  const match = headings[matchIndex];
  // 片段边界：下一 level ≤ 锚 level 的标题行前（无则至文档尾——更深级标题不截断）
  let end = lines.length;
  for (let i = matchIndex + 1; i < headings.length; i++) {
    if (headings[i].level <= match.level) { end = headings[i].line; break; }
  }
  const fragment = lines.slice(match.line, end).join('\n');
  const depthLimited = extractBlockAnchors(fragment).length > 0;
  return { state: 'embed', noteId, fragment, depthLimited };
}

/**
 * Markdown 链接目标 → 候选笔记 id（设计 1.4.1）：
 * 剥离 `./`、`../` 前缀段后取 basename 去 `.md`——匹配 UUID_PATTERN 即候选；
 * 或路径含 `notes/` 段时 basename 亦为候选。候选必须存在于 noteIds（不存在不建链）。
 * 返回 null = 不建链（外链/锚点/媒体路径/目标不存在）。
 */
function resolveMarkdownTarget(href: string, noteIds: Set<string>): string | null {
  if (href.startsWith('#')) return null;
  if (URI_SCHEME_RE.test(href)) return null; // 外链排除
  const segments = href.split('/');
  const base = segments[segments.length - 1] ?? '';
  const stem = base.endsWith('.md') ? base.slice(0, -'.md'.length) : base;
  if (stem.length === 0) return null;
  const hasNotesSeg = segments.includes('notes');
  if (!UUID_PATTERN.test(stem) && !hasNotesSeg) return null; // 非 UUID 且无 notes/ 段：非站内笔记目标
  return noteIds.has(stem) ? stem : null; // 目标不存在不建链
}

/**
 * a 组件拦截判定（设计 1.4.2 分支②）：站内 Markdown 链接目标 → 笔记 id；
 * 外链/锚点/kbnote://（分支①单独处理）/目标不存在 → null（外部链接与媒体链接行为完全不变）。
 */
export function resolveNoteHref(href: string, graph: LinkGraph): string | null {
  if (typeof href !== 'string' || href.length === 0) return null;
  return resolveMarkdownTarget(href, graph.noteIds);
}

/** 一次遍历构建引用图（buildLinkGraph 的无缓存实体） */
function computeLinkGraph(notes: Note[]): LinkGraph {
  const titleToId = new Map<string, string>();
  const ambiguousTitles = new Set<string>();
  const noteIds = new Set<string>();
  // ---- 第一遍：标题计数 + id 集 ----
  const titleCount = new Map<string, number>();
  const titleToNote = new Map<string, Note>();
  for (const note of notes) {
    noteIds.add(note.meta.id);
    const title = note.meta.title.trim();
    if (title.length === 0) continue; // 空标题不参与解析（update 链保证标题非空，防御式）
    titleCount.set(title, (titleCount.get(title) ?? 0) + 1);
    if (!titleToNote.has(title)) titleToNote.set(title, note);
  }
  // ---- 第二遍：唯一标题入 titleToId；重名入 ambiguousTitles（歧义不建链）----
  for (const [title, count] of titleCount) {
    if (count === 1) {
      const note = titleToNote.get(title);
      if (note !== undefined) titleToId.set(title, note.meta.id);
    } else {
      ambiguousTitles.add(title);
    }
  }
  // ---- 第三遍：逐篇提取 + 解析，产出出链与反向入链 ----
  const outBySource = new Map<string, ParsedLink[]>();
  const inByTarget = new Map<string, InLinkRef[]>();
  for (const note of notes) {
    const raws = extractBodyLinks(note.body);
    if (raws.length === 0) continue;
    const lines = note.body.split('\n');
    const parsed: ParsedLink[] = [];
    for (const raw of raws) {
      let targetId: string | null = null;
      let linkAnchor: string | undefined; // C86 块锚段（条件增键——非块锚链接不设键，既有形状零变化）
      if (raw.kind === 'wiki') {
        // C86 受控扩展（system-design §4.2）：key 解析经 parseBlockAnchor 单源——[[标题#锚]]
        // 块引用参与建图（backlinks/outlinks 含块引用——C88 相关面收益零新图建面）；无 '#'
        // 口径零变化（parseBlockAnchor 无 # = 标题段 trim = 既有 key 口径，单测钉死）
        const parsedAnchor = parseBlockAnchor(raw.target);
        if (parsedAnchor !== null) {
          const key = parsedAnchor.title;
          if (key.length > 0 && !ambiguousTitles.has(key)) {
            const id = titleToId.get(key);
            if (id !== undefined) { targetId = id; linkAnchor = parsedAnchor.anchor; }
          }
        }
      } else {
        targetId = resolveMarkdownTarget(raw.target, noteIds);
      }
      if (targetId === null) continue; // 未解析/歧义/目标不存在：不建链（渲染保留字面）
      const excerpt = extractPreviewText(lines[raw.lineIndex] ?? '', EXCERPT_MAX_CHARS);
      const link: ParsedLink = { targetId, anchorText: raw.anchorText, kind: raw.kind, orderIndex: raw.orderIndex, excerpt };
      if (linkAnchor !== undefined) link.anchor = linkAnchor; // C86 只增可选（MCP 序列化零暴露）
      parsed.push(link);
      const ref: InLinkRef = {
        sourceId: note.meta.id,
        sourceTitle: note.meta.title,
        sourceType: note.meta.type,
        updatedAt: note.meta.updatedAt,
        excerpt
      };
      // 自引用（笔记链接自身）在出链与入链两节均出现——引用图忠实口径（UNCLEAR-2）
      const inList = inByTarget.get(targetId);
      if (inList !== undefined) inList.push(ref);
      else inByTarget.set(targetId, [ref]);
    }
    if (parsed.length > 0) outBySource.set(note.meta.id, parsed);
  }
  return { titleToId, ambiguousTitles, noteIds, outBySource, inByTarget };
}

/** 模块级单条目缓存（设计 1.3-D1）：notes 数组引用为键，引用相同直接返回（O(1)） */
let lastNotes: Note[] | null = null;
let lastGraph: LinkGraph | null = null;

/**
 * 构建引用图（单条目引用缓存）：watcher 刷新/增删改导致 notes 新引用时重算一次，
 * 成本 = O(Σ 全笔记 body 长度)——个人知识库规模（千级笔记、KB 级 body）为毫秒级。
 * 构建位置 = ViewerEditor 的 useMemo([notes])，面板/按钮/hover 预览三处消费同一图。
 */
export function buildLinkGraph(notes: Note[]): LinkGraph {
  if (lastNotes === notes && lastGraph !== null) return lastGraph;
  const graph = computeLinkGraph(notes);
  lastNotes = notes;
  lastGraph = graph;
  return graph;
}

/**
 * 单行 wiki 链接替换（fence 感知预处理的最小单元）：
 * 已解析（trim 标题在 titleToId 唯一命中且非歧义）的 `[[标题]]` 替换为
 * `[标题](kbnote://<encodeURIComponent(id)>)` 合成链接；
 * 未解析且非歧义（0.13.0 批次 5-2 C45 增量）替换为 `[标题](kbunresolved://<encodeURIComponent(标题)>)`
 * 标记链接（a 组件拦截渲染未解析样式，点击创建）；代码内/`![[`/`[[x|y]]`/重名歧义
 * 一律原样保留（remark 对 `[[x]]` 本就渲染为字面文本）。
 * C86 '#' 分支三态合成（system-design §4.3/§4.5——块锚 = 行内链接形态渲染面；独立行
 * 块级嵌入表面归 splitBodyForEmbed/BlockEmbed 消费面）：可解析+可定址 → `kbnote://id
 * #anchor=enc(anchor)` 合成（态①——锚存在性态①/②判定 = a 组件渲染期面，合成不依赖
 * 锚存在）；标题不可解析非歧义 → `kbunresolved://enc(标题段)` 合成（显示文本 = 原始
 * 整串——点击创建笔记标题段，C-10 锚级创建不做锚点丢弃）；歧义/字面量退化 → 原样。
 */
function transformLine(line: string, graph: LinkGraph): string {
  const masked = maskInlineCode(line); // 行内代码跨度内容已掩码为空格：正则天然不命中
  let result = '';
  let cursor = 0;
  for (const m of masked.matchAll(WIKI_LINK_RE)) {
    const at = m.index;
    if (at > 0 && masked[at - 1] === '!') continue; // `![[` 嵌入块保留字面
    const inner = m[1];
    if (inner.includes('|')) continue; // 别名语法保留字面（UNCLEAR-1；C86 别名词法 C-9 首版不支持同族）
    if (inner.includes('#')) {
      // C86 '#' 分支（词法边界登记：标题段禁 '#'——system-design §4.1；退化角零测试覆盖）
      const parsed = parseBlockAnchor(inner);
      if (parsed === null || parsed.anchor === undefined) continue; // 字面量退化（空段组合）
      const display = inner.trim(); // 显示文本 = 原始整串（trim——既有 key 同口径）
      if (graph.ambiguousTitles.has(parsed.title)) continue; // 重名歧义：宁缺勿错保留字面（既有纪律同族）
      const id = graph.titleToId.get(parsed.title);
      result += line.slice(cursor, at);
      if (id !== undefined) {
        result += `[${display}](${KBNOTE_SCHEME}${encodeURIComponent(id)}#anchor=${encodeURIComponent(parsed.anchor)})`;
      } else {
        // 未解析（库内无此标题且无重名）：kbunresolved 标题段合成——a 组件既有分支消费（点击创建笔记级）
        result += `[${display}](${KBUNRESOLVED_SCHEME}${encodeURIComponent(parsed.title)})`;
      }
      cursor = at + m[0].length;
      continue;
    }
    const key = inner.trim();
    if (key.length === 0) continue;
    if (graph.ambiguousTitles.has(key)) continue; // 重名歧义：不建链，保留字面不可点击（宁缺勿错——点击创建仅对「库内完全无此标题」生效）
    const id = graph.titleToId.get(key);
    if (id === undefined) {
      // 未解析（库内无此标题且无重名）：合成 kbunresolved:// 标记链接（C45 点击创建入口）
      result += line.slice(cursor, at);
      result += `[${key}](${KBUNRESOLVED_SCHEME}${encodeURIComponent(key)})`;
      cursor = at + m[0].length;
      continue;
    }
    result += line.slice(cursor, at);
    result += `[${key}](${KBNOTE_SCHEME}${encodeURIComponent(id)})`;
    cursor = at + m[0].length;
  }
  result += line.slice(cursor);
  return result;
}

/**
 * fence 感知的正文预处理（设计 1.4.2）：代码围栏内零替换；围栏外逐行替换已解析 wiki 链接。
 * 仅渲染层内存计算——零写文件、零 IPC；推送侧 `[[…]]` 仍为普通文本透传（OQ3 基线，零块引用）。
 * C86 口径延续（system-design §4.6 同步红线）：[[note#anchor]] 标记在同步链路字节透传
 * （思源不识别 → 呈原文纯文本零破坏——退化披露面 = BlockEmbed 容器 title，C-6 备选案）；
 * '#' 分支合成为渲染层产物（noteFingerprint 零参与——body 归一语义零变化）。
 */
export function transformWikiLinks(body: string, graph: LinkGraph): string {
  const lines = body.split('\n');
  const out: string[] = [];
  let fenceChar = '';
  let fenceLen = 0;
  let fenceCloseRe: RegExp | null = null;
  for (const line of lines) {
    if (fenceChar !== '' && fenceCloseRe !== null) {
      out.push(line); // 围栏内：零替换（含未闭合至文档尾）
      if (fenceCloseRe.test(line)) {
        fenceChar = '';
        fenceLen = 0;
        fenceCloseRe = null;
      }
      continue;
    }
    const fence = FENCE_RE.exec(line);
    if (fence !== null) {
      const token = fence[1];
      fenceChar = token[0];
      fenceLen = token.length;
      fenceCloseRe = new RegExp(`^ {0,3}${fenceChar}{${fenceLen},}\\s*$`);
      out.push(line);
      continue;
    }
    out.push(transformLine(line, graph));
  }
  return out.join('\n');
}