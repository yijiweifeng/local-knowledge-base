/**
 * C86 块级拆分纯函数模块（v0.18.0 批 2 iter-4；system-design §4.3 渲染架构落位——
 * splitBodyForEmbed 新件；BlockEmbed.tsx 组件消费面 + ViewerEditor 渲染编排接线）：
 * 零 IPC 零 store 零 DOM——纯函数 node 可测体例（shared 同源纪律承接；renderer/lib
 * 层可 import shared——方向正常，反向零触碰）。
 *
 * 数据流（system-design §4.3）：body → splitBodyForEmbed → { segments: (text | embed)[] }
 * ——独立行标记（column-0 零缩进 + 整行仅一个 [[...#...]] 标记 + 尾随空白容忍）且
 * parseBlockAnchor 成功且目标可解析且锚存在 → embed 段（BlockEmbed 容器渲染）；其余
 * （行内标记/锚缺失/笔记缺失/歧义/字面量退化）→ text 段（transformWikiLinks '#' 分支
 * 三态合成的行内链接形态渲染面——§4.1 架构师裁定：独立行 = 块级嵌入表面，行内 = 链接）。
 *
 * 词法纪律（DESIGN §4.2 渲染技术口径「块级隔离语义必须成立」——单块解析失败不阻断
 * 其余正文 EARS 同族）：
 * - FENCE_RE 状态机先剥围栏内文本再判定（逐模块同口径副本先例族——wiki-refs/wiki-links/
 *   headings/preview-text/query-block 同族第六枚；围栏内标记零嵌入判定）；
 * - 行首缩进/列表延续标记 → 非独立行（column-0 锚定天然排除）→ 行内形态 text 段；
 * - 行内代码跨度与独立行形态互斥（反引号起讫破坏 ^\[\[ / \]\]$ 锚定——maskInlineCode
 *   零新增消费的理由登记；inner 含反引号的退化形态经标题解析失败天然回落 text 段）；
 * - ![[ 嵌入前缀排除（column-0 '!' 起讫破坏 ^\[\[ 锚定——结构排除）；
 * - 单标记 try/catch 块级隔离（解析异常 → 该标记回落行内形态 text 段，全页零破坏）。
 *
 * 递归深度 1 硬限（DESIGN §4.1）：embed 段 fragment 零 splitBodyForEmbed 递归（本函数
 * 单次遍历产出段序——片段渲染归 BlockEmbed 直接 ReactMarkdown 管线，depthLimited 信号
 * 由 resolveBlockAnchor 数据面携带——渲染层结构性保证非二次判定）。
 *
 * 思源口径（system-design §4.6 同步红线）：C86 标记同步链路字节透传零转换；本模块纯
 * 渲染层内存计算零写文件（noteFingerprint 零参与——body 归一语义零变化）。
 */
import type { Note } from '../../shared/types';
import { parseBlockAnchor } from '../../shared/wiki-refs';
import { resolveBlockAnchor, type LinkGraph } from '../../shared/wiki-links';

/** 代码围栏开（≤3 前导空格 + ≥3 连续 ` 或 ~——逐模块同口径副本先例，口径逐字 wiki-links.ts） */
const FENCE_RE = /^ {0,3}(`{3,}|~{3,})/;

/** 独立行块锚标记：column-0 零缩进 + 整行仅一个 [[内文本]] + 尾随空白容忍（行首缩进/行中/尾随内容 → 行内形态） */
const STANDALONE_BLOCK_ANCHOR_RE = /^\[\[([^\[\]]+)\]\][ \t]*$/;

/** embed 段（态① 笔记+锚均存在——BlockEmbed 容器渲染数据面） */
export interface BlockEmbedSegment {
  kind: 'embed';
  /** 目标笔记 id（titleToId 唯一命中——容器点击 openNoteAndLocate 数据面） */
  noteId: string;
  /** 目标笔记标题（容器头归属微行「引自：{标题}」+ aria-label 数据面） */
  noteTitle: string;
  /** 锚文本（点击定位 query——C48 locateIntent 复用口径） */
  anchorText: string;
  /** 锚标题节片段（含锚标题本身——resolveBlockAnchor 数据面原样） */
  fragment: string;
  /** 片段内含块锚标记（渲染层禁二次嵌入信号——深度 1 硬限披露） */
  depthLimited: boolean;
}

/** text 段（其余正文——transformWikiLinks 既有面 + '#' 分支三态合成消费） */
export interface BodyTextSegment {
  kind: 'text';
  text: string;
}

/** 正文段序（文档序——ViewerEditor 渲染编排按序 map：text → ReactMarkdown / embed → BlockEmbed） */
export type BodySegment = BlockEmbedSegment | BodyTextSegment;

/**
 * 正文块级拆分（system-design §4.3 数据流入口）：独立行块锚标记 → embed 段；其余行
 * （含围栏内/行内标记/解析失败回落）→ text 段（连续 text 行合并单段——ReactMarkdown
 * 块结构语义零破坏：独立行标记前后空行节奏由段界 margin 承载，CSS §4.8 登记）。
 */
export function splitBodyForEmbed(body: string, graph: LinkGraph, notes: Note[]): BodySegment[] {
  const segments: BodySegment[] = [];
  let textBuffer: string[] = [];
  const flushText = (): void => {
    if (textBuffer.length > 0) {
      segments.push({ kind: 'text', text: textBuffer.join('\n') });
      textBuffer = [];
    }
  };
  let fenceChar = '';
  let fenceLen = 0;
  let fenceCloseRe: RegExp | null = null;
  const lines = body.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // ---- 围栏内：恒 text 段（零嵌入判定——词法剥离口径沿 wiki-refs 族；未闭合至文档尾同族） ----
    if (fenceChar !== '' && fenceCloseRe !== null) {
      textBuffer.push(line);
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
      textBuffer.push(line);
      continue;
    }
    // ---- 围栏外：独立行标记判定（column-0 零缩进 + 整行仅一个标记 + 尾随空白容忍） ----
    const standalone = STANDALONE_BLOCK_ANCHOR_RE.exec(line);
    if (standalone !== null) {
      try {
        const inner = standalone[1];
        // 含 '#' 前置过滤：无 # 的 [[标题]] = 笔记级双链域（transformWikiLinks 既有面渲染——零嵌入）
        if (inner.includes('#')) {
          const parsed = parseBlockAnchor(inner);
          if (parsed !== null && parsed.anchor !== undefined) {
            const key = parsed.title;
            // 目标可解析（唯一命中且非歧义——宁缺勿错；歧义 → text 段 '#' 分支字面退化同族）
            if (key.length > 0 && !graph.ambiguousTitles.has(key)) {
              const noteId = graph.titleToId.get(key);
              if (noteId !== undefined) {
                const resolution = resolveBlockAnchor(notes, graph, {
                  noteTitle: key,
                  anchor: parsed.anchor,
                  lineIndex: i,
                  orderIndex: 0
                });
                // 锚存在（态① embed）才升嵌入段；态②③/防御回落 → text 段（行内链接形态三态分流）
                if (resolution.state === 'embed' && resolution.fragment !== undefined) {
                  flushText();
                  segments.push({
                    kind: 'embed',
                    noteId,
                    noteTitle: key,
                    anchorText: parsed.anchor,
                    fragment: resolution.fragment,
                    depthLimited: resolution.depthLimited === true
                  });
                  continue;
                }
              }
            }
          }
        }
      } catch {
        // 块级隔离：单标记解析异常 → 回落行内形态 text 段（全页零破坏——DESIGN §4.4 错误态）
      }
    }
    textBuffer.push(line);
  }
  flushText();
  return segments;
}