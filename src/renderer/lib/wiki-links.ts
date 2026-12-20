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
 */
import { UUID_PATTERN } from '../../shared/constants';
import type { Note, NoteType } from '../../shared/types';
import { extractPreviewText } from './preview-text';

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
  /** 出链：来源笔记 id → 解析成功链接列表（文档序） */
  outBySource: Map<string, ParsedLink[]>;
  /** 入链：目标笔记 id → 来源引用列表（自引用在出/入两节均出现——忠实口径，UNCLEAR-2） */
  inByTarget: Map<string, InLinkRef[]>;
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
      if (raw.kind === 'wiki') {
        const key = raw.target.trim(); // trim 精确匹配（大小写敏感——Map 语义，单测钉死）
        if (key.length > 0 && !ambiguousTitles.has(key)) {
          const id = titleToId.get(key);
          if (id !== undefined) targetId = id;
        }
      } else {
        targetId = resolveMarkdownTarget(raw.target, noteIds);
      }
      if (targetId === null) continue; // 未解析/歧义/目标不存在：不建链（渲染保留字面）
      const excerpt = extractPreviewText(lines[raw.lineIndex] ?? '', EXCERPT_MAX_CHARS);
      parsed.push({ targetId, anchorText: raw.anchorText, kind: raw.kind, orderIndex: raw.orderIndex, excerpt });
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
 */
function transformLine(line: string, graph: LinkGraph): string {
  const masked = maskInlineCode(line); // 行内代码跨度内容已掩码为空格：正则天然不命中
  let result = '';
  let cursor = 0;
  for (const m of masked.matchAll(WIKI_LINK_RE)) {
    const at = m.index;
    if (at > 0 && masked[at - 1] === '!') continue; // `![[` 嵌入块保留字面
    const inner = m[1];
    if (inner.includes('|')) continue; // 别名语法保留字面（UNCLEAR-1）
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