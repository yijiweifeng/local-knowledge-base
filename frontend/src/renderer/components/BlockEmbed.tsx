/**
 * C86 块级嵌入容器组件（v0.18.0 批 2 iter-4；DESIGN §4.2-§4.9 / system-design §4.3/§4.5/§4.6）：
 * 独立行 [[note#anchor]] 嵌入表面 = 块级嵌入（§4.1 架构师裁定——行内标记走链接形态零
 * 行内嵌入块）；splitBodyForEmbed 预判 embed 段（态① 笔记+锚均存在）消费面——本组件
 * 承载态① 形态渲染：容器头归属微行（button 语义 Enter/Space 原生——点击 openNoteAndLocate
 * C48 复用零新定位机制，歧义首个匹配口径数据面 resolveBlockAnchor 已定）+ 片段
 * ReactMarkdown 同管线渲染。
 *
 * 同管线口径（system-design §4.3）：remarkGfm + rehypeRaw/codeTables/headingAnchors +
 * kbSafeUrlTransform（urlTransform 白名单零改动——kbnote://id#anchor= 片段形态 scheme 级
 * 天然合法，§9-8 施工轮核验闭合：url-sanitize 前缀级 startsWith 白名单零触碰自证）；
 * a/img 组件 override 复用 = ViewerEditor bodyComponents 注入（嵌套链接可点——深度 1 内
 * 零递归展开）；pre = 普通 <pre> 回落（片段内零 QueryBlock 递归——C87 §3.3 深度 1 纪律
 * 对称面登记：查询块内不递归渲染查询/嵌入块，嵌入片段内同族零展开）。
 *
 * 片段预处理：transformWikiLinks(fragment, graph)（行内 [[链接]] '#' 分支三态合成同口径）
 * + useMemo try/catch（解析异常回落片段原文——块级隔离 DESIGN §4.4 错误态：降级不崩溃）。
 *
 * C-6 披露面（system-design §4.6 裁定 = 备选案为主案生效，层① 本组件承载）：容器 title
 * 属性「块锚嵌入 · 思源侧以纯文本显示」（悬停披露零视觉噪音）；层② 文档级
 * README/CHANGELOG v0.18.0 登记归 Phase 4 升版轮（iter-3 零触先例族）；层③ = siyuan 族
 * 回归绿守护钉死（toSiyuanMarkdown 字节透传——block-anchor.test 绿守护当前激活）。
 * 同步红线（§4.6）：C86 标记同步链路字节透传（思源不识别 → 呈原文零破坏）；
 * noteFingerprint 零参与；零新 IPC/preload/依赖。
 *
 * 五态（DESIGN §4.4）：零加载（同步解析）/空节弱文本「（本节暂无内容）」（text-faint
 * micro 诚实披露非报错——首个非空行（锚标题行）后全空白判定；Setext 下划线行计内容行
 * 边界登记：仅标题形态照渲染标题诚实呈现）/解析异常块级隔离（上述 try/catch）/有值
 * （本组件）/边界（超长片段全量渲染零截断 S4 走查登记——嵌入语义 = 内容可见；深度 1；
 * 同名锚首个匹配——数据面 resolveBlockAnchor 已定）。
 *
 * 视觉（DESIGN §4.2/§4.5/§4.7/§4.8）：surface 底（--bg 阅读列同级）+ 1px border hairline
 * + radius-sm + space-md（区别于查询块 bg-alt——「内容引用」语义边框框定）；容器头 =
 * 组头弱化四 token；hover = border-strong（1px hairline 强调零 accent）；Icon 零使用
 * （密度纪律——容器与弱化态全文本形态）；全 var token 零新色值（暗色分区自动适配零
 * 单独调校）；窄窗防御：容器头 ellipsis + min-width:0 / 片段 min-width:0（长代码/表格
 * 走 markdown-body 既有承载——后代选择器口径元素样式全适用）。
 */
import { useMemo } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import { rehypeCodeTables } from '../lib/rehype-code-tables';
import { rehypeHeadingAnchors } from '../lib/rehype-heading-anchors';
import { kbSafeUrlTransform } from '../lib/url-sanitize';
import { openNoteAndLocate, run } from '../state/store';
import { transformWikiLinks, type LinkGraph } from '../../shared/wiki-links';
import type { BlockEmbedSegment } from '../lib/block-embed';

interface BlockEmbedProps {
  /** embed 段数据面（splitBodyForEmbed 产出——noteId/noteTitle/anchorText/fragment/depthLimited） */
  segment: BlockEmbedSegment;
  /** 引用图（片段行内链接合成消费——buildLinkGraph 同源单条目缓存） */
  graph: LinkGraph;
  /** 正文 components 面（ViewerEditor bodyComponents 注入——a/img override 复用；pre 本组件普通回落） */
  markdownComponents: Components;
}

/** 空节判定（DESIGN §4.4 空态）：首个非空行（锚标题行）之后全空白 → 弱文本披露 */
function isEmptySectionFragment(fragment: string): boolean {
  const lines = fragment.split('\n');
  let seenHeading = false;
  for (const line of lines) {
    if (!seenHeading) {
      if (line.trim().length > 0) seenHeading = true;
      continue;
    }
    if (line.trim().length > 0) return false;
  }
  return true;
}

export function BlockEmbed({ segment, graph, markdownComponents }: BlockEmbedProps): JSX.Element {
  /** 片段预处理（深度 1：零 splitBodyForEmbed 递归；try/catch 块级隔离——异常回落片段原文） */
  const fragmentMarkdown = useMemo(() => {
    try {
      return transformWikiLinks(segment.fragment, graph);
    } catch {
      return segment.fragment; // 单片段异常不阻断容器渲染（DESIGN §4.4 错误态——降级不崩溃）
    }
  }, [segment.fragment, graph]);

  const emptySection = useMemo(() => isEmptySectionFragment(segment.fragment), [segment.fragment]);

  return (
    <div
      className="block-embed"
      role="region"
      aria-label={`嵌入块：${segment.noteTitle}`}
      title="块锚嵌入 · 思源侧以纯文本显示"
    >
      <button
        type="button"
        className="block-embed-header"
        onClick={() => { void run(() => openNoteAndLocate(segment.noteId, segment.anchorText)); }}
      >
        引自：{segment.noteTitle}
      </button>
      {emptySection ? (
        <div className="block-embed-empty">（本节暂无内容）</div>
      ) : (
        <div className="block-embed-fragment">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            rehypePlugins={[rehypeRaw, rehypeCodeTables, rehypeHeadingAnchors]}
            urlTransform={kbSafeUrlTransform}
            components={{
              img: markdownComponents.img,
              a: markdownComponents.a,
              // pre 普通回落（片段内零 QueryBlock 递归——深度 1 纪律对称面，头注登记）
              pre: ({ children }) => <pre>{children}</pre>
            }}
          >
            {fragmentMarkdown}
          </ReactMarkdown>
        </div>
      )}
    </div>
  );
}