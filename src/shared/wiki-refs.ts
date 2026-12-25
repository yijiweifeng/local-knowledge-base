/**
 * C43 双链引用扫描与改写纯函数模块（0.13.0 批次 5-2 T10，D1 定夺）：零依赖、零 DOM、
 * 零 store、零 electron——node 环境直接单测；core RenameRefsService 与渲染层检测共用
 * 同一份口径（shared/ 跨层同源落位——UNCLEAR-3：core 不得反向 import renderer 硬约定；
 * 扫描与改写分落两层将产生口径双实现漂移风险）。
 *
 * 扫描口径与 C01 解析口径逐字对齐（D1）：
 * - `[[标题]]` 精确匹配：内文本 trim 后全等（大小写敏感——Map 语义同款）；
 * - `[[旧标题|别名]]` 前缀匹配：首 `|` 前段 trim 后全等（**wiki-links.ts 提取侧别名
 *   不提取——本模块自带含别名的 wiki 正则，不能复用 extractBodyLinks 产出**）；
 * - 代码围栏排除：FENCE_RE 状态机（headings/todo-extract/wiki-links 逐模块自带同口径
 *   副本先例——开围栏 ≤3 前导空格 + ≥3 连续 ` 或 ~；闭围栏须同字符且长度 ≥ 开围栏；
 *   未闭合至文档尾全部排除）；
 * - 行内代码跨度排除：maskInlineCode 口径镜像 wiki-links.ts（反引号串配对、未闭合至
 *   行尾保守口径）；
 * - `![[` 嵌入块排除（前一字符 `!` 判定同款）。
 *
 * 自引用口径（D1/UNCLEAR-1）：扫描集 = 全量活跃笔记（含被改名笔记自身——自身 body 内
 * `[[旧标题]]` 同为合法引用，改写同批执行）。
 *
 * C86 块锚扩展（v0.18.0 批 2 iter-4；system-design §4.2 落位裁定——parseBlockAnchor
 * 词法单源落位本模块，spec §5「shared/wiki-refs.ts 扩展块锚」honored）：[[note#anchor]]
 * 自定语法（OQ3 代理裁定——OPEN-DECISIONS 在册；思源侧退化纯文本披露归渲染消费面）。
 * scanLine titlePart 判定改经 parseBlockAnchor——[[旧#锚]] 块锚引用计入标题引用
 * （改名改写面锚段就地保留 [[新#锚]]；字面量退化串零改写）；计数面 countWikiTitleRefs/
 * scanWikiTitleRefs 同口径（#锚引用 = 标题引用）。wiki-links.ts import 消费之——同层
 * 互引先例（shared 层内互引零循环：本模块不 import wiki-links，现状方向不变）。
 */
import type { Note } from './types';

/** wiki 链接（内文本可含 `|` 别名——与 wiki-links.ts 提取侧不同，本模块自带含别名口径，D1） */
const WIKI_LINK_RE = /\[\[([^\[\]]+)\]\]/g;

/** 代码围栏开：≤3 前导空格 + ≥3 个连续 ` 或 ~（逐模块同口径副本先例） */
const FENCE_RE = /^ {0,3}(`{3,}|~{3,})/;

/**
 * 行内代码跨度掩码（口径镜像 wiki-links.ts maskInlineCode）：反引号串按序配对，
 * 代码跨度内容替换为等长空格（正则天然不命中）；未闭合开串至行尾视为代码（保守口径）。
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

/** 块锚切分结果（parseBlockAnchor 单源返回形状——system-design §4.2 契约签名） */
export interface ParsedBlockAnchor {
  /** 标题段（首 '#' 前段 trim——精确匹配口径同 wiki 标题词族，大小写敏感 Map 语义同族） */
  title: string;
  /** 锚段（首 '#' 后段 trim——仅含 '#' 输入存在；空段组合不返回本形状） */
  anchor?: string;
}

/**
 * [[内文本]] 块锚切分词法单源（C86——system-design §4.2 落位裁定；wiki-links.ts
 * 渲染消费面 import 之，同层互引零循环）：'#' 首段 split + 标题段 trim + 锚段 trim
 * （锚文本含 # 切分口径 = 首 # 分——test-plan §7.2 待定项 3 按 system-design §4.1
 * 「标题段禁 '#' 词法边界登记」收敛）；'|'（别名词法 C-9 首版不支持——块锚 = 结构
 * 引用语义）/空段组合（空标题/空锚/空内文本）→ null（字面量退化信号）。
 * 无 '#' 输入 = 纯标题段（{ title } 无 anchor）——scanLine 标题判定零回归（与既有
 * titlePart.trim() 全等同口径）；wiki-links extractBlockAnchors 以含 '#' 前置过滤
 * 区分块锚域与笔记级双链域（无 # 零提取——测试契约边界）。
 */
export function parseBlockAnchor(link: string): ParsedBlockAnchor | null {
  if (typeof link !== 'string' || link.length === 0) return null;
  if (link.includes('|')) return null; // 别名词法字面量退化（C-9/UNCLEAR-1 同族）
  const hashAt = link.indexOf('#');
  if (hashAt < 0) {
    const title = link.trim();
    return title.length === 0 ? null : { title };
  }
  const title = link.slice(0, hashAt).trim();
  const anchor = link.slice(hashAt + 1).trim();
  if (title.length === 0 || anchor.length === 0) return null; // 空段组合 → 字面量退化信号
  return { title, anchor };
}

/**
 * 单行命中扫描（掩码行）：返回该行内命中旧标题的 `[[…]]` 片段位置与长度
 * （命中 = 内文本 trim 全等或首 `|` 前段 trim 全等；C86 受控扩展：titlePart 判定
 * 改经 parseBlockAnchor 单源——[[旧#锚]] 块锚引用计入标题引用且锚段随命中返回
 * （改写面锚段保留数据源）；`![[` 排除；围栏态由调用方守卫）。
 */
function scanLine(masked: string, oldTitle: string): Array<{ at: number; length: number; anchor?: string }> {
  const found: Array<{ at: number; length: number; anchor?: string }> = [];
  for (const m of masked.matchAll(WIKI_LINK_RE)) {
    const at = m.index;
    if (at > 0 && masked[at - 1] === '!') continue; // `![[` 嵌入块排除
    const inner = m[1];
    // 首 `|` 前段为标题候选（无别名即整段；别名不入锚段——UNCLEAR-2 丢弃口径不变）
    const pipe = inner.indexOf('|');
    const titlePart = pipe >= 0 ? inner.slice(0, pipe) : inner;
    const parsed = parseBlockAnchor(titlePart);
    if (parsed !== null && parsed.title === oldTitle) {
      found.push({ at, length: m[0].length, anchor: parsed.anchor });
    }
  }
  return found;
}

/** 单篇 body 内的旧标题引用命中数（排除口径见头注） */
export function countWikiTitleRefs(body: string, oldTitle: string): number {
  const lines = body.split('\n');
  let fenceChar = '';
  let fenceLen = 0;
  let fenceCloseRe: RegExp | null = null;
  let count = 0;
  for (const line of lines) {
    // ---- 围栏内：跳过（未闭合至文档尾自然跳过）----
    if (fenceChar !== '' && fenceCloseRe !== null) {
      if (fenceCloseRe.test(line)) {
        fenceChar = '';
        fenceLen = 0;
        fenceCloseRe = null;
      }
      continue;
    }
    if (fenceChar === '') {
      const fence = FENCE_RE.exec(line);
      if (fence !== null) {
        const token = fence[1];
        fenceChar = token[0];
        fenceLen = token.length;
        fenceCloseRe = new RegExp(`^ {0,3}${fenceChar}{${fenceLen},}\\s*$`);
        continue;
      }
    }
    // ---- 围栏外：行内代码掩码后扫描 ----
    const masked = maskInlineCode(line);
    count += scanLine(masked, oldTitle).length;
  }
  return count;
}

/**
 * 全量笔记扫描（零 IPC，C01 全量扫描先例）：返回引用旧标题的笔记 id 清单
 * （去重、保 notes 序、含被改名笔记自身——D1 自引用口径；scanLine 命中 ≥1 即入列）。
 */
export function scanWikiTitleRefs(notes: Note[], oldTitle: string): string[] {
  const result: string[] = [];
  const seen = new Set<string>();
  for (const note of notes) {
    if (countWikiTitleRefs(note.body, oldTitle) > 0 && !seen.has(note.meta.id)) {
      seen.add(note.meta.id);
      result.push(note.meta.id);
    }
  }
  return result;
}

/**
 * 引用改写：命中处 `[[旧]]`/`[[旧|别名]]` 整段替换为 `[[新]]`（别名丢弃——UNCLEAR-2：
 * PRD 执行语义字面「→ [[新标题]]」；且 C01 别名语法本就不解析，改写为纯链接反而使该
 * 引用恢复可解析；trim 归一化内文本空格）；C86 受控扩展（system-design §4.2）：块锚
 * 引用 `[[旧#锚]]` 改写为 `[[新#锚]]`——锚段就地保留（scanLine 命中携带）；字面量退化
 * 串（parseBlockAnchor null 组合）零改写；排除口径同扫描（围栏/行内代码/`![[`）；
 * 返回 { body, replaced }（replaced = 替换处数；0 = 无变化——调用方计 skip）。
 */
export function rewriteWikiTitleRefs(body: string, oldTitle: string, newTitle: string): { body: string; replaced: number } {
  const lines = body.split('\n');
  let fenceChar = '';
  let fenceLen = 0;
  let fenceCloseRe: RegExp | null = null;
  let replaced = 0;
  const out: string[] = [];
  for (const line of lines) {
    // ---- 围栏内：原样输出（未闭合至文档尾原样）----
    if (fenceChar !== '' && fenceCloseRe !== null) {
      out.push(line);
      if (fenceCloseRe.test(line)) {
        fenceChar = '';
        fenceLen = 0;
        fenceCloseRe = null;
      }
      continue;
    }
    if (fenceChar === '') {
      const fence = FENCE_RE.exec(line);
      if (fence !== null) {
        const token = fence[1];
        fenceChar = token[0];
        fenceLen = token.length;
        fenceCloseRe = new RegExp(`^ {0,3}${fenceChar}{${fenceLen},}\\s*$`);
        out.push(line);
        continue;
      }
    }
    // ---- 围栏外：逐命中替换（掩码定位、原文切片重写）----
    const masked = maskInlineCode(line);
    const hits = scanLine(masked, oldTitle);
    if (hits.length === 0) {
      out.push(line);
      continue;
    }
    let rewritten = '';
    let cursor = 0;
    for (const hit of hits) {
      rewritten += line.slice(cursor, hit.at);
      // C86：块锚引用锚段就地保留（[[旧#锚]] → [[新#锚]]——system-design §4.2）；别名丢弃口径不变
      rewritten += hit.anchor !== undefined ? `[[${newTitle}#${hit.anchor}]]` : `[[${newTitle}]]`;
      cursor = hit.at + hit.length;
      replaced += 1;
    }
    rewritten += line.slice(cursor);
    out.push(rewritten);
  }
  return { body: replaced === 0 ? body : out.join('\n'), replaced };
}