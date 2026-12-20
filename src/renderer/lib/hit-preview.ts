/**
 * C48 搜索命中段落预览纯函数模块（0.13.0 批次 5-2 T07，设计 1.10.1）：零依赖、零 DOM、
 * 零 store——node 环境直接单测。DOM 滚动与 <mark> 渲染留组件层（HitPreviewPanel/ViewerEditor），
 * lib 零 DOM 约定不破。
 *
 * 口径（设计 1.10.1，单测钉死）：
 * - 分段：标题块边界 = ATX（≤3 前导空格 + 1-6 #）行开启新段；Setext 下划线行跟随普通
 *   内容行时并入当前段（标题 = 上行 + 下划线——headings.ts「上一行为段落行才判标题」
 *   口径近似），否则开启新段（ATX_RE/UNDERLINE_RE/FENCE_RE 逐模块同口径副本先例）；
 *   无标题文档回落空行分段（空行切段：空行终结当前段，后续内容行开启新段）；
 *   段 = 标题行（如有）+ 其后至下一标题行/空行/文档尾；
 * - 代码围栏排除：围栏状态机——围栏内行并入当前段文本但命中判定跳过围栏内行
 *   （围栏内命中不计入 hitCount/摘录）；
 * - 命中 = 当前搜索词大小写不敏感子串（planTextMatches 同款 toLowerCase+indexOf 口径——
 *   viewer-find 一致性断言单测钉死）；
 * - 摘录：首个命中处前后各约 40 字符（超出截断省略号「…」——命中处左侧不足 40 从段起、
 *   右侧不足 40 至段尾）；段内源文本原样（markdown 语法字符不剥离——忠实口径 UNCLEAR-10）；
 * - cumulativeBefore = 前序命中段落 hitCount 累计（点击定位 targetHitIndex 计算单一来源）。
 */

/** 命中段落（splitHitParagraphs 产出；HitPreviewPanel 渲染与定位消费契约） */
export interface HitParagraph {
  /** 段落序（0 起，文档序） */
  index: number;
  /** 起始行（含标题行） */
  startLine: number;
  /** 结束行（不含下一标题行/空行分隔/文档尾） */
  endLine: number;
  /** 首个命中处前后各约 40 字符摘录（超出截断省略号「…」） */
  excerpt: string;
  /** 摘录内命中区间（UTF-16 偏移，<mark> 渲染用——首命中区间映射） */
  excerptMarks: Array<[number, number]>;
  /** 段内命中总数（大小写不敏感子串——C37/C38 一致口径） */
  hitCount: number;
  /** 前序段落 hitCount 累计（点击定位 targetHitIndex 计算单一来源） */
  cumulativeBefore: number;
}

/** ATX 标题开：≤3 前导空格 + 1-6 个 # + 空白/行尾（headings.ts 同口径副本） */
const ATX_RE = /^ {0,3}(#{1,6})(?=\s|$)/;

/** Setext 下划线行：≤3 前导空格 + ≥1 个 = 或 -（headings.ts 同口径副本） */
const UNDERLINE_RE = /^ {0,3}(=+|-+)\s*$/;

/** 代码围栏开：≤3 前导空格 + ≥3 个连续 ` 或 ~（headings.ts/todo-extract.ts 同口径副本） */
const FENCE_RE = /^ {0,3}(`{3,}|~{3,})/;

/** 摘录半径（首命中前后各约 40 字符——设计 1.10.1） */
const EXCERPT_RADIUS = 40;

/** 大小写不敏感子串命中区间（planTextMatches 同款口径——一致性断言单测钉死） */
function matchRanges(text: string, query: string): Array<[number, number]> {
  const trimmed = query.trim();
  if (trimmed.length === 0) return [];
  const result: Array<[number, number]> = [];
  const lowerText = text.toLowerCase();
  const lowerQuery = trimmed.toLowerCase();
  let cursor = 0;
  let idx = lowerText.indexOf(lowerQuery, cursor);
  while (idx >= 0) {
    result.push([idx, idx + lowerQuery.length]);
    cursor = idx + lowerQuery.length;
    idx = lowerText.indexOf(lowerQuery, cursor);
  }
  return result;
}

/** 段内单行（isCode = 围栏内行——并入段文本但命中判定跳过） */
interface SegmentLine {
  text: string;
  isCode: boolean;
}

/** 段缓冲（startLine 含标题行；items 至下一边界/文档尾） */
interface Segment {
  startLine: number;
  items: SegmentLine[];
}

/**
 * body → 命中段落列表：无命中段落不入列；空查询 → []；空 body → []。
 * 单遍分段扫描（标题块边界 + 空行回落 + 围栏状态机）后逐段命中判定与摘录产出。
 */
export function splitHitParagraphs(body: string, query: string): HitParagraph[] {
  const trimmedQuery = query.trim();
  if (trimmedQuery.length === 0) return [];
  if (body.length === 0) return [];
  const lines = body.split('\n');

  const segments: Segment[] = [];
  let current: Segment | null = null;
  /** 当前段末行是否普通内容行（Setext 下划线判标题尾的 paraTail 条件——headings.ts para 口径近似） */
  let paraTail = false;
  let fenceChar = '';
  let fenceLen = 0;
  let fenceCloseRe: RegExp | null = null;

  /** 开启新段并返回（返回值供调用点局部收窄——闭包内对外层 let 的赋值不外露窄化） */
  const openSegment = (lineIndex: number): Segment => {
    const seg: Segment = { startLine: lineIndex, items: [] };
    current = seg;
    segments.push(seg);
    paraTail = false;
    return seg;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // ---- 围栏内：并入当前段（命中判定跳过），只找闭围栏 ----
    if (fenceChar !== '' && fenceCloseRe !== null) {
      (current ?? openSegment(i)).items.push({ text: line, isCode: true });
      paraTail = false;
      if (fenceCloseRe.test(line)) {
        fenceChar = '';
        fenceLen = 0;
        fenceCloseRe = null;
      }
      continue;
    }
    // ---- 围栏开：记录字符与长度，进入围栏态 ----
    if (fenceChar === '') {
      const fence = FENCE_RE.exec(line);
      if (fence !== null) {
        const token = fence[1];
        fenceChar = token[0];
        fenceLen = token.length;
        fenceCloseRe = new RegExp(`^ {0,3}${fenceChar}{${fenceLen},}\\s*$`);
        (current ?? openSegment(i)).items.push({ text: line, isCode: true });
        paraTail = false;
        continue;
      }
    }
    // ---- ATX 标题：开启新段 ----
    if (ATX_RE.test(line)) {
      openSegment(i).items.push({ text: line, isCode: false });
      continue;
    }
    // ---- Setext 下划线行：上一行为普通内容行 → 并入当前段（标题 = 上行 + 下划线，
    //      headings.ts「上一行为段落行才判标题」口径近似）；否则开启新段（分隔线回落） ----
    if (UNDERLINE_RE.test(line)) {
      const seg = current !== null && paraTail ? current : openSegment(i);
      seg.items.push({ text: line, isCode: false });
      paraTail = false;
      continue;
    }
    // ---- 无标题回落：空行切段（空行终结当前段，后续内容行开启新段）----
    if (line.trim().length === 0) {
      current = null;
      paraTail = false;
      continue;
    }
    // ---- 内容行 ----
    (current ?? openSegment(i)).items.push({ text: line, isCode: false });
    paraTail = true;
  }

  // ---- 命中判定与摘录产出（无命中段不入列；cumulativeBefore 仅累计入列段）----
  const result: HitParagraph[] = [];
  let cumulativeBefore = 0;
  for (let s = 0; s < segments.length; s++) {
    const seg = segments[s];
    // 段文本 = 全部行以 \n 拼接（源文本原样——摘录忠实口径）
    const segText = seg.items.map((it) => it.text).join('\n');
    // 逐行命中区间（围栏内行跳过）→ 段内 UTF-16 偏移（行界 \n 计入偏移）
    const ranges: Array<[number, number]> = [];
    let lineOffset = 0;
    for (const it of seg.items) {
      if (!it.isCode) {
        for (const [start, end] of matchRanges(it.text, trimmedQuery)) {
          ranges.push([lineOffset + start, lineOffset + end]);
        }
      }
      lineOffset += it.text.length + 1; // +1 = 行界 \n（末行多算 1 无碍——偏移仅用于切片）
    }
    if (ranges.length === 0) continue; // 无命中段不入列
    // 摘录：首命中处 [start, end] 前后各约 40 字符；两侧越界加「…」
    const firstStart = ranges[0][0];
    const firstEnd = ranges[0][1];
    const from = Math.max(0, firstStart - EXCERPT_RADIUS);
    const to = Math.min(segText.length, firstEnd + EXCERPT_RADIUS);
    let excerpt = segText.slice(from, to);
    const marks: Array<[number, number]> = [[firstStart - from, firstEnd - from]]; // 首命中区间映射（<mark> 渲染用）
    if (from > 0) excerpt = '…' + excerpt;
    if (to < segText.length) excerpt = excerpt + '…';
    result.push({
      index: result.length,
      startLine: seg.startLine,
      endLine: seg.startLine + seg.items.length - 1,
      excerpt,
      excerptMarks: marks,
      hitCount: ranges.length,
      cumulativeBefore
    });
    cumulativeBefore += ranges.length;
  }
  return result;
}