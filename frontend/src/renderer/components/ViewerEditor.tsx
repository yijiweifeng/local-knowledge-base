/**
 * 右栏阅读/编辑区：
 * - 阅读模式：react-markdown 渲染正文（GFM），图片走 kbmedia:// 协议，视频扩展名转 <video>
 * - link 类型：突出显示 URL 与摘要，支持一键用系统浏览器打开
 * - 编辑模式：切换到 MarkdownEditor
 * - 大纲与折叠（0.9.0 批次 2 C03）：rehypeHeadingAnchors 渲染期注入标题锚点属性；
 *   折叠 = 整文档渲染 + DOM 级隐藏（useLayoutEffect 确定性重放，设计 1.3-D1 方案 A）；
 *   大纲面板为 .app-body 内右侧绝对定位悬浮层（不挤压 840px 阅读列）
 * - 双向链接（0.10.0 批次 3 C01，设计 1.4.2）：fence 感知正文预处理把已解析 wiki 链接
 *   替换为 kbnote:// 合成 href；a 组件拦截合成 href 与站内 Markdown 链接渲染为可点击内链
 *   （hover ~400ms 复用 HoverPreviewCard 纯文本摘要）；链接面板与大纲面板三面板互斥
 *   （setViewerPanel 助手收敛，z-index 45 同族）；全程零写文件零 IPC
 * - 文内查询块（0.18.0 批 2 C87，DESIGN §3/system-design §3.3）：components.pre 拦截
 *   query info-string 围栏 → QueryBlock 组件替换渲染（块级隔离；两路编排复用
 *   search-syntax；零新 remark 插件零新 IPC 频道）
 * - 块级引用与嵌入（0.18.0 批 2 C86，DESIGN §4/system-design §4）：独立行 [[note#anchor]]
 *   → BlockEmbed 容器片段同管线渲染（splitBodyForEmbed 块级拆分；行内标记 = 链接形态
 *   三态分流；零新 remark 插件零新 IPC 频道；思源侧退化纯文本 = 容器 title 披露 C-6 备选案）
 * - AI 问答面板（0.19.0 批 3 C95，DESIGN §2/system-design §2.5-§2.6）：互斥组第六成员——
 *   开合态 = 组件本地态 aiOpen + lib/ai-view-state 信号源（动作行「AI」按钮与命令面板
 *   ai.ask 双入口共享，OQ9；Esc 序表 aiPanel 层 hitsPreview 后插位 D7——closeTopLayer
 *   承载）；会话态模块信号源承载（关闭面板不丢会话；编辑态面板让位会话存续——本组件
 *   编辑分支早退同款族行为）；双向互斥 effect（relatedOpen effect 扩展 aiOpen 成员 +
 *   AI 侧其余五反向收起）；流式路由 App.tsx 常驻订阅（本组件零 IPC 订阅）
 * - AI 选区处理（0.19.0 批 3 iter-3 C96，DESIGN §3.1-§3.3/system-design §3.2-§3.4）：
 *   阅读区选区触发面（markdown-body 选区观察——组件级 selectionchange 监听 + article
 *   mouseup 双入口；选区成立非空即浮现菜单，塌缩 = 菜单族自关瞬态面自清）→ 选区矩形
 *   锚定（getBoundingClientRect + viewer 区域 clamp + 下方空间不足翻转上方——computeViewer
 *   SelectionAnchor）；浮层 = SelectionAi viewer 作用域挂载（lib/selection-ai 信号源状态
 *   机——Esc 序表 selectionAi 层 slashMenu 后组末插位 closeTopLayer 承载；零 window 级
 *   Esc 监听共享约定）；切笔记代际作废关闭（在途流取消——陈旧写入防御）
 * - pane 注入参数化（0.21.0 expert-team-21 iter-4 C116，DESIGN §6.1/system-design §4.5 R10）：
 *   noteId prop 缺省分支 = 现行为零变化（store selected 消费面原样——单实例语义保持红线）；
 *   显式传值分支 = pane 注入面（paneBNoteId 窗格级双开承载——D3 零双 tab 实例）：notes 内存面
 *   id lookup（listAll body 常驻核验面同源零新 IPC）+ shouldLoadContent 降载 gate 消费（三层
 *   降载契约面——加载集合外占位轻渲染空态既有族）+ 编辑态收敛（编辑态属活动窗格 = paneA 面，
 *   注入 pane 只读——双编辑器共享草稿零渲染零内容丢失红线；活动窗格跟踪 = 扩展面登记）；
 *   分片调度 per-instance 内聚（R3 顺序价值——iter-5 双 pane 零适配预留面）
 * - 首屏优先分片调度（0.21.0 expert-team-21 iter-5 C121 承载落位——system-design §5.2/§5.5：
 *   units = segments → embed 原子 + text 逐块分片（chunkBodyByBlocks chunksPer=1 围栏原子承接）；
 *   planChunks 决策纯核心（viewer-chunk.ts 族增补）+ requestIdleCallback 空闲增量追加（append-only
 *   底部零跳动）；折叠重放/文内搜索重放全量达成单次补跑（§5.2-4 裁定）；per-instance 内聚双 pane
 *   零共享；短笔记 ≤ 首屏阈值单次全量路径零调度零退化（AC-09）
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import { copyNotePath, createBlankNote, createNoteFromUnresolved, deleteSelected, duplicateCurrentNote, exportCurrentHtml, exportCurrentPdf, openLightbox, openNoteAndLocate, revealNoteFile, run, saveSnapshot, selectNote, setLock, setViewerPanel, startEditing, store, toggleFocusMode, togglePin, useApp } from '../state/store';
import { NOTE_COLOR_KEYS, NOTE_COLOR_LABELS, setNoteColor } from '../lib/note-colors';
import { isAudioRelPath, isVideoRelPath, kb, toMediaUrl } from '../api/kb';
import { rehypeCodeTables } from '../lib/rehype-code-tables';
import { rehypeHeadingAnchors } from '../lib/rehype-heading-anchors';
import { computeCollapseSpans, escapeSelectorAttrValue, extractHeadings, type HeadingInfo } from '../lib/headings';
import { buildLinkGraph, KBNOTE_SCHEME, KBUNRESOLVED_SCHEME, resolveBlockAnchor, resolveNoteHref, transformWikiLinks } from '../../shared/wiki-links';
import { splitBodyForEmbed, type BodySegment } from '../lib/block-embed';
// C121 首屏优先分片调度（0.21.0 expert-team-21 iter-5——system-design §5.2/§5.5：viewer-chunk.ts
// 族增补纯核心消费 + 常量承载面落位；effect 编排 = 组件内聚（代码行增量 ≤50 承载面））
import { chunkBodyByBlocks, planChunks } from '../lib/viewer-chunk';
import { VIEWER_CHUNK_BLOCKS, VIEWER_FIRST_CHUNK_BLOCKS } from '../../shared/constants';
import { splitHitParagraphs } from '../lib/hit-preview';
import { kbSafeUrlTransform } from '../lib/url-sanitize';
import { HOVER_DELAY_MS, extractPreviewText } from '../../shared/preview-text';
import { countWords } from '../lib/word-count';
import { pickActiveBlockIndex } from '../lib/typewriter'; // 打字机纯核（expert-team-25 it4——design §2）
import { planTextMatches } from '../lib/viewer-find';
import { reduceLocateIntent, type LocateIntent } from '../lib/locate-intent';
import { onToggleAttributesSection, toggleAttributesSection } from '../lib/attributes-toggle';
import { onRequestRelatedPanelClose, onToggleRelatedPanel } from '../lib/related-panel';
import { onRequestAiPanelClose, onToggleAiPanel } from '../lib/ai-view-state';
// U03 溢出菜单信号源（0.24.0 expert-team-22 iter-3——开合态/分组描述符/锚定模块级信号源；
// C-19 裁定 related-panel 注册即开态同族承接；「更多」钮 toggle/焦点回还/挂载条件三面同源
// ——DESIGN §3.4/§3.5 Path A 模态受控终裁承载；overlayOpen 名单第 22 项消费面 App.tsx 承载）
import {
  closeOverflowMenu,
  isOverflowMenuOpen,
  onRequestOverflowMenuClose,
  openOverflowMenu,
  useOverflowMenuState,
  type OverflowMenuGroup,
  type OverflowMenuItem
} from '../lib/overflow-menu';
import {
  closeSelectionAi,
  dismissSelectionMenuIfCollapsed,
  getSelectionAiState,
  openSelectionMenu,
  type SelectionAnchor
} from '../lib/selection-ai';
import { useSummaryViewState } from '../lib/summary-state';
import { resolveSummaryDisplay, SUMMARY_AUTO_LABEL, SUMMARY_DEGRADED_TEXT } from '../lib/summary-view';
// C106 密钥对话框信号源（0.21.0 expert-team-21 iter-1——动作行双态按钮 + viewer-meta 解密邻位
// 双入口消费；openNoteKeyDialog 同信号源族——OQ9 防行为分叉先例同谱）
import { openNoteKeyDialog } from '../lib/note-key-dialog';
// C99 pane 注入降载 gate（0.21.0 expert-team-21 iter-4——system-design §4.5：shouldLoadContent
// 三层降载契约消费 + getTabState 会话镜像同步读取；组件→lib 方向消费合法零循环）
import { getTabState, shouldLoadContent } from '../lib/tab-state';
import { MarkdownEditor } from './MarkdownEditor';
import { MediaPlayer } from './MediaPlayer';
import { QueryBlock, queryBlockInputFromPre } from './QueryBlock';
import { BlockEmbed } from './BlockEmbed';
import { NoteAttributesSection } from './NoteAttributesSection';
import { OutlinePanel } from './OutlinePanel';
import { ViewerFindBar } from './ViewerFindBar';
import { LinkPanel } from './LinkPanel';
import { HistoryPanel } from './HistoryPanel';
import { HitPreviewPanel } from './HitPreviewPanel';
import { RelatedPanel } from './RelatedPanel';
import { AiPanel } from './AiPanel';
import { SelectionAi } from './SelectionAi';
import { EmptyState } from './EmptyState';
import { Icon } from './Icon';
import { LoadingState } from './LoadingState';
import { HoverPreviewCard, type HoverPreviewData } from './HoverPreviewCard';
import type { SyncAssociation } from '../../shared/types';

/** C121 渲染组编排（纯函数零组件闭包——§5.2-1 两层结构消费面；MediaImage/isMediaSrc 模块级
 *  纯 helper 先例同族）：units 前缀序列 → 渲染组序列。连续 text 块 '\n\n' join = 单
 *  ReactMarkdown 调用组（首屏单管线次面；稳态 = 段级调用结构视觉零差异——批 4 C100 契约
 *  逐字承载面；块界规范单空行 = chunkBodyByBlocks 既有契约承接，渲染语义零差异面诚实登记）。
 *  embed = 原子组（块级隔离纪律承接）。稳态组序列 ≡ 段序列（text 段块组 1:1——组 index ≡
 *  段 index → key 结构同构零漂移）；追加期前缀序列零重排（append-only 底部零跳动数据面）。 */
function groupRenderUnits(units: BodySegment[], count: number): BodySegment[] {
  const groups: BodySegment[] = [];
  let buf: string[] = [];
  const flush = (): void => {
    if (buf.length > 0) {
      groups.push({ kind: 'text', text: buf.join('\n\n') });
      buf = [];
    }
  };
  for (let i = 0; i < count && i < units.length; i++) {
    const unit = units[i];
    if (unit.kind === 'embed') {
      flush();
      groups.push(unit);
    } else {
      buf.push(unit.text);
    }
  }
  flush();
  return groups;
}

/** 带兜底的图片：加载失败先带缓存破坏参数重试一次，仍失败显示可见占位（不再无声留白）。
 *  C34（批次 5-1 T02）：img 点击放大接线——openLightbox(当前渲染 url)（cursor: zoom-in 见
 *  global.css .kb-zoomable-img）；失败占位分支无 img 元素天然不可点（PRD P1 全覆盖：
 *  站内媒体与外部 URL 同经本组件）；isMediaSrc/toMediaUrl 字节路径口径零改动。 */
function MediaImage({ src, alt, loading }: { src: string; alt: string; loading?: 'lazy' | 'eager' }): JSX.Element {
  const [retried, setRetried] = useState(false);
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span className="img-fallback" title={src}>
        图片加载失败：{alt || src}
      </span>
    );
  }
  const url = retried ? `${src}${src.includes('?') ? '&' : '?'}retry=1` : src;
  return (
    <img
      src={url}
      alt={alt}
      loading={loading}
      className="kb-zoomable-img"
      onClick={() => openLightbox(url)}
      onError={() => {
        if (!retried) setRetried(true);
        else setFailed(true);
      }}
    />
  );
}

/** 判断相对路径是否指向媒体文件（media/ 前缀或绝对 file:// 之外的站内路径） */
function isMediaSrc(src: string): boolean {
  return src.startsWith('media/') || src.startsWith('./media/');
}

// ---- 内链悬浮预览定位常量（批次 3 C01；与 ItemList C31 同口径：右侧 +8px、视口上下留 8px、卡宽 320、估算高 160）----
const LINK_PREVIEW_CARD_WIDTH = 320;
const LINK_PREVIEW_GAP = 8;
const LINK_PREVIEW_VIEWPORT_MARGIN = 8;
const LINK_PREVIEW_EST_HEIGHT = 160;

// ---- C96 阅读区选区矩形锚定常量（DESIGN §3.1/§3.11——结构值估算登记：卡宽 360 同口径 /
// 翻转判定带 / 最小可见带 / 边距 8——「不超视口区域 + 不遮挡选区」语义锁定，实现面前端自由）----
const SELECTION_ANCHOR_CARD_WIDTH = 360;
const SELECTION_ANCHOR_FLIP_BAND = 320;
const SELECTION_ANCHOR_MIN_VISIBLE = 160;
const SELECTION_ANCHOR_MARGIN = 8;

/** 选区矩形锚点计算（选区末端附近 + viewer 区域 clamp + 下方空间不足翻转上方——DESIGN
 *  §3.1；极端窄窗双不足回落 = below + clamp 底限。fixed 定位语义——HoverPreviewCard
 *  fixed 先例族；卡片/菜单宽差异以卡宽统一估算保守 clamp） */
function computeViewerSelectionAnchor(rect: DOMRect): SelectionAnchor {
  const maxWidth = window.innerWidth - SELECTION_ANCHOR_CARD_WIDTH - SELECTION_ANCHOR_MARGIN;
  const x = Math.max(Math.min(rect.left, maxWidth), SELECTION_ANCHOR_MARGIN);
  const canBelow = rect.bottom + SELECTION_ANCHOR_MARGIN + SELECTION_ANCHOR_MIN_VISIBLE <= window.innerHeight;
  const canAbove = rect.top - SELECTION_ANCHOR_MARGIN - SELECTION_ANCHOR_FLIP_BAND >= 0;
  if (canBelow) return { x, y: rect.bottom + SELECTION_ANCHOR_MARGIN, placement: 'below' };
  if (canAbove) return { x, y: rect.top - SELECTION_ANCHOR_MARGIN, placement: 'above' };
  return { x, y: Math.max(rect.bottom + SELECTION_ANCHOR_MARGIN, SELECTION_ANCHOR_MARGIN), placement: 'below' };
}

/** ViewerEditor props（iter-4 R10 参数化——system-design §4.5：noteId prop 面；缺省分支零
 *  行为变化纪律 = R10 本方向最大重构面红线（batch5 it13 canary 承载）） */
export interface ViewerEditorProps {
  /** pane 注入口径（§4.5）：显式 noteId → pane 实例渲染该笔记（paneBNoteId 窗格级双开承载
   *  ——D3 零双 tab 实例）；缺省（undefined/null）= store selected 消费面原样（单实例语义零
   *  行为变化——noteId ?? selectedId 收敛单点纪律；?? 语义 null/undefined 双缺省口径承接） */
  noteId?: string | null;
}

export function ViewerEditor({ noteId }: ViewerEditorProps = {}): JSX.Element {
  const storeSelected = useApp((s) => s.selected);
  /** pane 注入数据源（notes 内存面——listAll body 常驻核验面同源零新 IPC；缺省分支零消费零
   *  副作用——useApp selector 纯读取；既有 notes 订阅面零触（R10 热区串行纪律——收敛点须先于
   *  association effect 消费面，同源双订阅合法零漂移） */
  const paneNotes = useApp((s) => s.notes);
  /** 注入分支笔记查找（O(n) id 直读——list 面规模单位数至十低位零压力；useMemo 引用稳定承接
   *  下游 effect/useMemo 依赖面语义） */
  const paneNote = useMemo(
    () => (noteId == null ? null : (paneNotes.find((n) => n.meta.id === noteId) ?? null)),
    [noteId, paneNotes]
  );
  /** 收敛单点（§4.5——订阅 selector 改造面 = 组件内唯一收敛点）：缺省分支 = store selected
   *  原样（零行为变化 R10 纪律）；注入分支 = shouldLoadContent 降载 gate 承接（§4.5/AC-08
   *  例4——加载集合外 → 占位轻渲染 = 空态既有族零触；App 容器 paneBNoteId !== null 守卫下
   *  恒真——防御性消费面诚实登记 ITERATION-NOTES） */
  const selected =
    noteId == null
      ? storeSelected
      : shouldLoadContent(getTabState(), noteId)
        ? paneNote
        : null;
  const storeEditing = useApp((s) => s.editing);
  /** 编辑态收敛（iter-4——batch4 §2.1「编辑态跟随活动窗格」锁定语义零活动窗格跟踪面建造登记）：
   *  缺省分支 = store editing 原样（零行为变化）；注入 pane = 只读面（编辑态属活动窗格 = paneA
   *  面——双编辑器共享草稿零渲染（零内容丢失红线）；活动窗格跟踪 = 扩展面登记——store AppState
   *  字段零新增红线约束；构造侧裁定权行使登记） */
  const editing = noteId == null ? storeEditing : false;
  const ready = useApp((s) => s.ready);
  const pinnedIds = useApp((s) => s.pinnedIds);
  /** 锁定 id 清单（0.14.0 批次 3 C55）：prefs locks 切片——锁定按钮态与 meta「已锁定」徽标消费 */
  const locks = useApp((s) => s.locks);
  // PDF 导出任务锁订阅零消费收编（0.24.0 expert-team-22 iter-3 U03——「导出 PDF」钮迁移溢出
  // 描述符承载：菜单项零 disabled 字段（contract-design §3.2 契约接口 verbatim——施工侧裁定
  // 登记）；busy 语义 = store exportCurrentPdf 任务锁既有守卫（重复触发拒绝——单任务口径）
  // 零迁移；noUnusedLocals 纪律下 useApp 订阅删除（store 字段零触碰——AppState 面零改动）
  /** C92 摘要载荷切片（0.17.0 批次 1——lib/summary-state 模块级信号源（store.ts 零触碰
   *  纪律 C83/C88 先例同族）：详情摘要行消费面——note:read 读侧兜底单条目覆盖较列装载新
   *  （陈旧摘要零呈报「不得呈陈旧摘要」EARS 口径）；编辑态早退分支天然不渲染摘要行 */
  const summaryState = useSummaryViewState();

  // 思源关联信息（来源路径与徽标，P1-13/P0-14/P0-19）：选中笔记变化时拉取；
  // 未同步或拉取失败时为空（不显示来源行），同步完成后列表刷新会带新对象重拉
  const [association, setAssociation] = useState<SyncAssociation | null>(null);
  useEffect(() => {
    if (!selected) {
      setAssociation(null);
      return;
    }
    let cancelled = false;
    kb.siyuanGetAssociations([selected.meta.id])
      .then((map) => {
        if (!cancelled) setAssociation(map[selected.meta.id] ?? null);
      })
      .catch(() => {
        if (!cancelled) setAssociation(null);
      });
    return () => {
      cancelled = true;
    };
  }, [selected]);

  // ---- 大纲与折叠（0.9.0 批次 2 C03）----
  const outlineOpen = useApp((s) => s.outlineOpen);
  const outlineCollapsed = useApp((s) => s.outlineCollapsed);
  /** 焦点模式（0.9.0 批次 2 C20）：阅读区焦点按钮状态；编辑态下 header 整体被编辑器替换，按钮天然不可见 */
  const focusMode = useApp((s) => s.focusMode);
  /** 阅读区正文容器（折叠 DOM 级隐藏的行走锚点；编辑态/空态不渲染，ref 为 null） */
  const bodyRef = useRef<HTMLElement | null>(null);
  const body = selected?.body ?? '';
  /** 标题提取（watcher 正文变化 → selected 更新 → useMemo 重算，大纲实时跟随） */
  const headings = useMemo<HeadingInfo[]>(() => (selected === null ? [] : extractHeadings(selected.body)), [selected]);
  /** 字数与阅读时长（0.12.0 批次 5-1 C35，设计 1.6）：数据源 = 内存 body，零 IPC；
   *  watcher 改正文实时跟随；chars=0 整段隐藏；编辑态不渲染 meta 行天然不显示 */
  const wc = useMemo(() => countWords(body), [body]);

  // ---- 双向链接（0.10.0 批次 3 C01，设计 1.4.2）----
  const notes = useApp((s) => s.notes);
  const linkPanelOpen = useApp((s) => s.linkPanelOpen);
  /** 历史面板开关（0.10.0 批次 3 C05，设计 1.5.4；三面板互斥经 setViewerPanel） */
  const historyOpen = useApp((s) => s.historyOpen);
  // ---- 命中预览（0.13.0 批次 5-2 C48，设计 1.10.2）----
  /** 命中预览面板开关（setViewerPanel 互斥组第四成员 'hits'——与大纲/链接/历史同族悬浮） */
  const hitsOpen = useApp((s) => s.hitsOpen);
  /** 全局搜索查询词（命中段落提取的查询来源——C38 定位口径同源；空查询无段落产出） */
  const searchQuery = useApp((s) => s.searchQuery);
  /** 命中段落列表（splitHitParagraphs 纯函数：标题块边界/空行回落/围栏排除；
   *  watcher 改 body / 新搜索实时重算——useMemo 依赖 body/searchQuery） */
  const hitParagraphs = useMemo(() => splitHitParagraphs(body, searchQuery), [body, searchQuery]);
  /** 引用图（单条目缓存：notes 引用变化才重算——useMemo 与模块级缓存双保险，设计 1.3-D1） */
  const graph = useMemo(() => buildLinkGraph(notes), [notes]);
  /** C86 块级拆分（system-design §4.3 数据流）：独立行 [[note#anchor]] → embed 段（BlockEmbed
   *  容器）；其余（行内标记/锚缺失/笔记缺失/歧义/字面量退化）→ text 段（transformWikiLinks
   *  既有面 + '#' 分支三态合成）。零加载态（同步解析——标题/锚点匹配 O(文档) 一次性 §4.4） */
  const segments = useMemo(() => splitBodyForEmbed(body, graph, notes), [body, graph, notes]);

  // ---- C121 首屏优先分片调度（0.21.0 expert-team-21 iter-5；system-design §5.2——per-instance
  //      内聚：双 pane 各独立调度零共享 R3 顺序值 §5.2-6；ADR-003 档三组件局部面——调度状态非
  //      共享状态 store.ts 零触 C83/C88 先例同族）----
  /** 渲染单元序列（两层结构 §5.2-1）：segments → embed 原子单元 + text 段 chunkBodyByBlocks
   *  逐块分片（chunksPer=1——virtual-list.test 首屏优先数据面承载面；FENCE_RE 围栏原子性契约
   *  承接零重分片） */
  const units = useMemo<BodySegment[]>(() => {
    const out: BodySegment[] = [];
    for (const seg of segments) {
      if (seg.kind === 'embed') out.push(seg);
      else for (const text of chunkBodyByBlocks(seg.text, 1)) out.push({ kind: 'text', text });
    }
    return out;
  }, [segments]);
  /** 调度决策（纯核心 = viewer-chunk.ts 族增补 §5.5 裁定）：首屏切片数 + 空闲批次数 */
  const plan = useMemo(() => planChunks(units.length, VIEWER_FIRST_CHUNK_BLOCKS, VIEWER_CHUNK_BLOCKS), [units.length]);
  /** 调度状态（组件局部）+ 笔记切换 render-phase 重置（derive-state 模式——零额外 commit 帧；
   *  同笔记 watcher 变化非重置面：追加态保留，增量经 effect 触发条件 renderedCount < total 自愈） */
  const [schedKey, setSchedKey] = useState<string | null>(null);
  const [renderedCount, setRenderedCount] = useState(0);
  const schedNoteKey = selected?.meta.id ?? null;
  if (schedKey !== schedNoteKey) {
    setSchedKey(schedNoteKey);
    setRenderedCount(plan.initialCount);
  }
  /** 全量达成判定（§5.2-4）：折叠重放/文内搜索重放单次补跑触发面——短笔记单次全量路径恒 true */
  const chunkFull = renderedCount >= units.length;
  /** 空闲增量追加（§5.2-2）：requestIdleCallback timeout 防饿死 + 非支持环境 setTimeout 回退
   *  （头注承载面登记同纪律）；追加 = 底部 DOM 插入（append-only 零跳动——滚动锚点浏览器原生 +
   *  既有节点偏移不变）；全量达成终止调度零驻留空闲回调；卸载取消面清理四件套同谱 */
  useEffect(() => {
    if (renderedCount >= units.length) return; // 单次全量路径（batches=0）/ 全量达成 → 零调度
    let cancelled = false;
    const tick = (): void => {
      if (!cancelled) setRenderedCount((c) => Math.min(c + VIEWER_CHUNK_BLOCKS, units.length));
    };
    const idleHandle = typeof requestIdleCallback === 'function' ? requestIdleCallback(tick, { timeout: 500 }) : undefined;
    const timerHandle = idleHandle === undefined ? setTimeout(tick, 16) : undefined;
    return () => {
      cancelled = true;
      if (idleHandle !== undefined) cancelIdleCallback(idleHandle);
      if (timerHandle !== undefined) clearTimeout(timerHandle);
    };
  }, [renderedCount, units.length]);

  /** 内链 hover 预览（P1）：单计时器 + 组件本地态（瞬态 UI 态不入全局 store——ItemList C31 先例） */
  const linkHoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [linkPreview, setLinkPreview] = useState<HoverPreviewData | null>(null);
  // 卸载清理：清计时器（ItemList 四件套的卸载点同款；行 leave/点击/滚动清理见阅读态闭包）
  useEffect(
    () => () => {
      if (linkHoverTimer.current !== null) clearTimeout(linkHoverTimer.current);
    },
    []
  );

  // 折叠重放（设计 1.4.4）：每次渲染后确定性重建——第一遍重置全部子元素 display 与
  // 折叠标识属性（防 React 复用节点残留），第二遍按 computeCollapseSpans 区间兄弟序隐藏。
  // 依赖含 editing：编辑态切换会重挂载 article，ref 变化不触发 effect，须显式重放。
  useLayoutEffect(() => {
    const root = bodyRef.current;
    if (root === null) return;
    // C121 追加期折叠重放延后（§5.2-4 裁定逐字——「分片照常、DOM 隐藏面分片后生效」：追加期
    // 折叠交互面零响应诚实登记；chunkFull 翻转单次补跑全量重放——跨分片重复标题 key 错位 =
    // 优雅 no-op（UNCLEAR-1 纪律承接））
    if (!chunkFull) return;
    for (const child of Array.from(root.children)) {
      const el = child as HTMLElement;
      el.style.display = '';
      el.removeAttribute('data-kb-collapsed');
    }
    if (outlineCollapsed.length === 0) return;
    for (const span of computeCollapseSpans(headings, outlineCollapsed)) {
      const startEl = root.querySelector(`:scope > [data-kb-key="${escapeSelectorAttrValue(span.startKey)}"]`);
      if (startEl === null) continue; // 提取器保守漏检/标题非直接子元素：no-op（UNCLEAR-1）
      (startEl as HTMLElement).setAttribute('data-kb-collapsed', '');
      let node: Element | null = startEl.nextElementSibling;
      while (node !== null) {
        // 非标题元素（段落/列表/原始 HTML 块）一并隐藏——属被折叠内容
        if (span.stopKey !== null && node.matches(`[data-kb-key="${escapeSelectorAttrValue(span.stopKey)}"]`)) break;
        (node as HTMLElement).style.display = 'none';
        if (span.stopKey === null) break; // 至文档尾
        node = node.nextElementSibling;
      }
    }
  }, [body, outlineCollapsed, headings, editing, chunkFull]);

  // 陈旧折叠 key 修剪（设计 1.4.4）：watcher 正文变化后 headings 重算——
  // 不在现大纲中的 key 从折叠集过滤（「不保留过期折叠锚点」口径；收敛后不再触发 set）
  useEffect(() => {
    if (outlineCollapsed.length === 0) return;
    const valid = new Set(headings.map((h) => h.key));
    const pruned = outlineCollapsed.filter((k) => valid.has(k));
    if (pruned.length !== outlineCollapsed.length) store.set({ outlineCollapsed: pruned });
  }, [headings, outlineCollapsed]);

  // ---- 文内搜索高亮重放（0.12.0 批次 5-1 T05，设计 1.8.3/D2 共享地基——T06/T10 定位复用）----
  const inNoteFindOpen = useApp((s) => s.inNoteFindOpen);
  const inNoteFindQuery = useApp((s) => s.inNoteFindQuery);
  const inNoteFindCurrent = useApp((s) => s.inNoteFindCurrent);
  /** 大小写敏感/正则开关（0.14.0 批次 3 C54）：planTextMatches options 传参——切换即重算
   *  （依赖数组扩展，与「查询变化实时重算」链路同构；selectNote/clearSelection/closeInNoteFind 重置） */
  const inNoteFindCaseSensitive = useApp((s) => s.inNoteFindCaseSensitive);
  const inNoteFindRegex = useApp((s) => s.inNoteFindRegex);
  /** 定位意图（批次 5-1 T06，C38：搜索命中行/待办行点击携带；消费 effect 施加定位高亮） */
  const locateIntent = useApp((s) => s.locateIntent);
  /** 文内搜索命中总数（本 effect 重放计算；ViewerFindBar 计数区同源消费） */
  const [findTotal, setFindTotal] = useState(0);
  /** 滚动/提示触发记忆：文内搜索模式仅 current 引用变化滚动、定位模式仅意图引用变化滚动/提示——
   *  body 更新重放高亮不重跳不重复提示（UNCLEAR-6/OQ9） */
  const findScrollRef = useRef<{ open: boolean; current: number; locate: LocateIntent | null }>({
    open: false,
    current: -1,
    locate: null
  });

  // ---- 属性分区（0.17.0 批次 1 C83；DESIGN §3 阅读区 · 属性分区）----
  /** 开合态：会话瞬态不落盘（§3.1 uiux 判定表「组件本地 state」档——store.ts 零触碰）；
   *  命令面板动作 note.attributes 与动作行「属性」按钮双入口共享 lib/attributes-toggle
   *  信号源（OQ9 双入口原则防行为分叉） */
  const [attrsOpen, setAttrsOpen] = useState(false);
  useEffect(() => onToggleAttributesSection(() => setAttrsOpen((open) => !open)), []);

  // ---- AI 问答面板（0.19.0 批 3 C95；DESIGN §2 阅读区 · AI 问答面板）——开合态声明段 ----
  /** 开合态：会话瞬态不落盘（uiux §5.4 判定表「组件本地 state」档——store.ts 零触碰，
   *  C83/C88 先例）；互斥组第六成员：开本面板必关其余五（setViewerPanel(null) 既有语义 +
   *  relatedOpen 本地态经其互斥 effect 收敛）+ 其余五任一打开经布局 effect 反向收起本面板
   *  （双向互斥——同槽位 z-45/240px 几何，DESIGN §2.1/system-design §4.5 裁定族）；命令面板
   *  动作 ai.ask 与动作行「AI」按钮双入口共享 lib/ai-view-state 信号源（OQ9 双入口原则防
   *  行为分叉）。声明段置前相关面板块（TDZ 纪律——relatedOpen 互斥 effect deps 需读 aiOpen，
   *  deps 数组渲染期求值）；effect 段置后相关面板块（单向职责防同帧互关竞态）。会话态
   *  （消息流/草稿）= 模块信号源承载——关闭面板不丢会话重开恢复，应用重启归零（DESIGN §2.1） */
  const [aiOpen, setAiOpen] = useState(false);
  /** 开合态 ref 镜像（applyAiOpen 同步维护——切换判定读点；setState 更新函数内零副作用） */
  const aiOpenRef = useRef(false);
  /** 「AI」按钮 ref——Esc 关闭焦点回还锚点（DESIGN §2.5/§2.9——C88 相关按钮焦点回还同纪律） */
  const aiBtnRef = useRef<HTMLButtonElement | null>(null);

  const applyAiOpen = (next: boolean): void => {
    aiOpenRef.current = next;
    setAiOpen(next);
  };

  /** 开合切换（双入口共享）：打开先关其余四 store 面板（setViewerPanel(null)——互斥组语义
   *  零新逻辑）；相关面板（第五成员本地态）收敛经其互斥 effect 扩展 aiOpen 成员承载 */
  const toggleAiPanelLocal = (): void => {
    const next = !aiOpenRef.current;
    if (next) setViewerPanel(null);
    applyAiOpen(next);
  };

  // ---- 相关面板（0.17.0 批次 1 C88；DESIGN §4 阅读区 · 相关面板）----
  /** 开合态：会话瞬态不落盘（uiux §5.4 判定表「组件本地 state」档——store.ts 零触碰，C83 先例）；
   *  互斥组第五成员：开本面板必关其余四（setViewerPanel(null) 既有互斥语义零新逻辑）+ 其余四
   *  任一打开经布局 effect 反向收起（双向互斥——同槽位 z-45/240px 几何，DESIGN §4.1/
   *  system-design §4.5 裁定）；命令面板动作 note.related 与动作行「相关」按钮双入口共享
   *  lib/related-panel 信号源（OQ9 双入口原则防行为分叉） */
  const [relatedOpen, setRelatedOpen] = useState(false);
  /** 开合态 ref 镜像（applyRelatedOpen 同步维护——切换判定读点；setState 更新函数内零副作用） */
  const relatedOpenRef = useRef(false);
  /** 「相关」按钮 ref——Esc 关闭焦点回还锚点（§4.6 P1 零顺延） */
  const relatedBtnRef = useRef<HTMLButtonElement | null>(null);

  const applyRelatedOpen = (next: boolean): void => {
    relatedOpenRef.current = next;
    setRelatedOpen(next);
  };

  /** 开合切换（双入口共享）：打开先关其余四（setViewerPanel(null)——互斥组语义零新逻辑） */
  const toggleRelatedPanelLocal = (): void => {
    const next = !relatedOpenRef.current;
    if (next) setViewerPanel(null);
    applyRelatedOpen(next);
  };

  useEffect(() => onToggleRelatedPanel(toggleRelatedPanelLocal), []);

  // 互斥组双向互斥：其余面板任一打开 → 收起本面板——setViewerPanel 只辖四布尔（store 态），
  // 第五成员（relatedOpen）与第六成员（aiOpen——C95 AI 面板，声明段置前 TDZ 纪律）本地态
  // 经布局 effect 收敛（paint 前收起零重叠帧；store.ts 零触碰口径）
  useLayoutEffect(() => {
    if (outlineOpen || linkPanelOpen || historyOpen || hitsOpen || aiOpen) applyRelatedOpen(false);
  }, [outlineOpen, linkPanelOpen, historyOpen, hitsOpen, aiOpen]);

  // Esc 关闭通道（closeTopLayer relatedPanel 层——DESIGN §4.5 插位；注册即开态）：关闭 +
  // 焦点回还「相关」按钮（§4.6 P1 零顺延——hitsPreview 历史欠账不由本面板顺延；关闭语义 =
  // 互斥组「开一必关其余」口径，无执行态 Esc 即关 hitsPreview 同族）
  useEffect(() => {
    if (!relatedOpen) return;
    return onRequestRelatedPanelClose(() => {
      applyRelatedOpen(false);
      relatedBtnRef.current?.focus();
    });
  }, [relatedOpen]);

  // ---- AI 问答面板 effect 段（0.19.0 批 3 C95——开合态声明段置前相关面板块，见彼处注）----
  useEffect(() => onToggleAiPanel(toggleAiPanelLocal), []);

  // 互斥组双向互斥（AI 侧）：其余五（store 四布尔 + relatedOpen 第五成员本地态）任一打开 →
  // 收起本面板——deps 不含 aiOpen（开合切换时刻 relatedOpen 尚未收敛——单 effect 单向职责
  // 防同帧互关竞态；互斥组第六成员语义 DESIGN §2.1）
  useLayoutEffect(() => {
    if (outlineOpen || linkPanelOpen || historyOpen || hitsOpen || relatedOpen) applyAiOpen(false);
  }, [outlineOpen, linkPanelOpen, historyOpen, hitsOpen, relatedOpen]);

  // Esc 关闭通道（closeTopLayer aiPanel 层——DESIGN §2.1 序表 hitsPreview 后插位 D7；注册即开态）：
  // 关闭 + 焦点回还「AI」按钮（C88 相关按钮焦点回还同纪律——§4.6 P1 零顺延；关闭语义 =
  // 互斥组「开一必关其余」口径，无执行态 Esc 即关 hitsPreview 同族）
  useEffect(() => {
    if (!aiOpen) return;
    return onRequestAiPanelClose(() => {
      applyAiOpen(false);
      aiBtnRef.current?.focus();
    });
  }, [aiOpen]);

  // ---- U03 溢出菜单（0.24.0 expert-team-22 iter-3——DESIGN §3.3/§3.4；lib/overflow-menu
  // 信号源消费面——C-19 模块级族 related-panel/ai-view-state 同族先例承用；store.ts 零字段
  // 新增；声明段置此面板 effect 区后——EmptyState 早退面之前 hooks 全执行纪律）----
  /** 「更多」钮 ref——溢出菜单关闭焦点回还锚点（DESIGN §3.4 a11y 最小面——
   *  relatedBtnRef/aiBtnRef 先例同族 :455/:430 同谱） */
  const moreBtnRef = useRef<HTMLButtonElement | null>(null);
  /** 溢出菜单开合态（「更多」钮浅染/aria-expanded 判定面——useOverflowMenuState hook 订阅；
   *  App 挂载条件同源零漂移。split 双 pane 组合面：模块级单槽族语义——两 pane「更多」钮
   *  浅染同源显示，advisory 登记（rig 走查面；单 pane 主场景零影响）） */
  const overflowMenuOpen = useOverflowMenuState().open;

  // 关闭焦点回还通道（closeTopLayer overflowMenu 层——DESIGN §3.5 浮层组末 selectionAi 后
  // 插位；注册即开态）：关闭伴随焦点回还「更多」钮（aiPanel/relatedPanel 先例同族
  // :481-487/:499-508——P1 零顺延口径；Esc/项点击/click-outside/toggle 四通道同一消费——
  // closeOverflowMenu 统一触发面；split 双 pane 组合面单槽位后注册者胜——advisory 登记）
  useEffect(() => {
    if (!overflowMenuOpen) return;
    return onRequestOverflowMenuClose(() => {
      moreBtnRef.current?.focus();
    });
  }, [overflowMenuOpen]);

  // 溢出菜单防御面（DESIGN §3.4 错误族零新增边界——防御式）：笔记取消选择空态分支（下方
  // 早退面）动作行卸载而菜单态模块级存续——开合态零目标残留防关（外部删除 watcher 面；
  // 点击路径 click-outside 先关覆盖——零交互面新增）
  useEffect(() => {
    if (selected === null && isOverflowMenuOpen()) closeOverflowMenu();
  }, [selected]);

  // ---- C96 选区处理触发面（0.19.0 批 3 iter-3；DESIGN §3.1——阅读区 markdown-body 渲染面
  // 选区观察：组件级 selectionchange 监听（document 级事件组件生命周期内挂载——零 window
  // 级 Esc 监听共享约定不涉）+ article mouseup 双入口；选区成立（非折叠 + 文本非空 +
  // 锚节点在 article 内——侧栏/搜索框选区零误触）即浮现菜单；塌缩 = 菜单族自关（瞬态面
  // 自清——结果卡存续显式关闭纪律）。IME/在途守卫归信号源单飞面 ----
  const evaluateViewerSelection = useCallback((): void => {
    if (selected === null) return;
    const sel = window.getSelection();
    if (sel === null) return;
    const article = bodyRef.current;
    const withinArticle =
      sel.rangeCount > 0 && article !== null && sel.anchorNode !== null && article.contains(sel.anchorNode);
    const text = withinArticle && !sel.isCollapsed ? sel.toString() : '';
    if (text.length === 0) {
      dismissSelectionMenuIfCollapsed(); // 选区塌缩/离开阅读区：菜单族自关（结果卡/处理中零干预）
      return;
    }
    const st = getSelectionAiState();
    if (st.open && st.scope === 'viewer' && st.phase === 'processing') return; // 在途守卫（单飞）
    const rect = sel.getRangeAt(0).getBoundingClientRect(); // 选区矩形（DOM 内置面——渲染文本口径 WYSIWYG）
    openSelectionMenu({
      scope: 'viewer',
      selectionText: text,
      selectionRange: null, // 阅读区零偏移口径（渲染文本面——替换定位 = 文本首次出现精确匹配）
      noteId: selected.meta.id,
      noteTitle: selected.meta.title,
      anchor: computeViewerSelectionAnchor(rect)
    });
  }, [selected]);

  // selectionchange 组件生命周期监听（选区拖拽扩展/键盘选区实时随动——deps 随 selected
  // 重注册；卸载退订零泄漏）
  useEffect(() => {
    const handler = (): void => evaluateViewerSelection();
    document.addEventListener('selectionchange', handler);
    return () => document.removeEventListener('selectionchange', handler);
  }, [evaluateViewerSelection]);

  // 切笔记代际作废：选区浮层关闭（在途流取消 + 陈旧写入防御——system-design §3.2
  // iter-5 §9-6 代际守卫组合承接；SlashMenu 切笔记随卸载同口径之阅读区显式面）
  useEffect(() => {
    closeSelectionAi();
  }, [selected?.meta.id]);

  // 两遍确定性重放（折叠重放先例同款模式）：第一遍 unwrap 全部既有 .kb-find-hit span 并对
  // 受影响父节点 normalize()（恢复 React 渲染原貌）；第二遍 TreeWalker 遍历文本节点 +
  // planTextMatches 纯函数计划重新包裹。与折叠重放共存：折叠只碰直接子元素 display/data
  // 属性、高亮只碰文本节点层，互不干扰。编辑态 article 不渲染 → bodyRef null → no-op
  //（定位仅阅读态发生——effect 显式守卫双保险，D2）。
  useLayoutEffect(() => {
    const root = bodyRef.current;
    if (root === null) return;
    // C121 追加期高亮/定位延后（§5.2-4 折叠重放同批裁定同谱）：零高亮零计数瞬态诚实登记；
    // findScrollRef 零写面 → 追加前 prev 引用保留 → 全量达成后单次补跑经 locate/search 变化
    // 检测面承载定位与命中预览自动展开（§5.2 交互面诚实登记）
    if (!chunkFull) {
      setFindTotal(0);
      return;
    }
    // ---- 第一遍：unwrap 陈旧高亮 span + normalize 受影响父节点 ----
    const stale = Array.from(root.querySelectorAll('span.kb-find-hit'));
    if (stale.length > 0) {
      const parents = new Set<Node>();
      for (const span of stale) {
        const parent = span.parentNode;
        if (parent === null) continue;
        parents.add(parent);
        while (span.firstChild !== null) parent.insertBefore(span.firstChild, span);
        span.remove();
      }
      for (const parent of parents) parent.normalize();
    }
    // ---- 第二遍：决议活动计划——文内搜索栏开且查询非空 → 搜索计划（全部弱化 + 第 current 处
    //      强调）；否则定位意图非空 → 定位计划（全部弱化 + 首个强调，T06/C38）；否则无高亮。
    //      交接语义：openInNoteFind 已清意图，两计划正常不共存；搜索优先为防御性排列。----
    const query = inNoteFindQuery.trim();
    const locate = locateIntent; // 闭包内收窄：locateMode 蕴含非 null，查询词经可选链防御取值
    const searchMode = inNoteFindOpen && query.length > 0;
    const locateMode = !searchMode && locate !== null;
    if (!searchMode && !locateMode) {
      setFindTotal(0);
      findScrollRef.current = { open: inNoteFindOpen, current: inNoteFindCurrent, locate: null };
      return;
    }
    const activeQuery = searchMode ? query : locate?.query ?? '';
    // C54 options 传参（0.14.0 批次 3 T06）：Aa/.* 开关会话态——定位模式两开关经
    // selectNote/clearSelection 重置恒 false（结构性口径），三态口径与子串现状同构
    const findOptions = { caseSensitive: inNoteFindCaseSensitive, regex: inNoteFindRegex };
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const textNodes: Text[] = [];
    let tn: Node | null;
    while ((tn = walker.nextNode()) !== null) textNodes.push(tn as Text);
    const plans = textNodes.map((n) => planTextMatches(n.nodeValue ?? '', activeQuery, findOptions));
    const total = plans.reduce((sum, p) => sum + p.length, 0);
    setFindTotal(total);
    if (total === 0) {
      // 零命中降级（T06，OQ9）：正文无命中（仅标题/标签/meta 命中、watcher 后命中消失）→
      // degrade 清意图，正常打开不定位（现状行为零回归）
      if (locateMode) store.set({ locateIntent: reduceLocateIntent(locateIntent, 'degrade') });
      findScrollRef.current = { open: inNoteFindOpen, current: inNoteFindCurrent, locate: null };
      return;
    }
    // 强调位：搜索模式 = current 夹取进 [0, total-1]（body 变化后防越界；计数区同口径夹取）；
    // 定位模式 = targetHitIndex ?? 0 夹取（0.13.0 批次 5-2 C48：命中预览面板点击项定位该段首命中；
    // 缺省 0 = 既有行为零回归；UNCLEAR-9 口径漂移——DOM 序列含围栏可见文本命中、body 分段排除
    // 围栏，clamp 就近兜底）
    const locateTarget = Math.min(Math.max(locate?.targetHitIndex ?? 0, 0), total - 1);
    const current = searchMode ? Math.min(Math.max(inNoteFindCurrent, 0), total - 1) : locateTarget;
    // 施加：逐节点区间切分包裹 span（UTF-16 偏移；全部命中弱化底色，强调位主色）
    let hitIndex = 0;
    for (let i = 0; i < textNodes.length; i++) {
      const plan = plans[i];
      if (plan.length === 0) continue;
      const node = textNodes[i];
      const text = node.nodeValue ?? '';
      const frag = document.createDocumentFragment();
      let cursor = 0;
      for (const [start, end] of plan) {
        if (start > cursor) frag.appendChild(document.createTextNode(text.slice(cursor, start)));
        const span = document.createElement('span');
        span.className = hitIndex === current ? 'kb-find-hit kb-find-hit-current' : 'kb-find-hit';
        span.textContent = text.slice(start, end);
        frag.appendChild(span);
        hitIndex += 1;
        cursor = end;
      }
      if (cursor < text.length) frag.appendChild(document.createTextNode(text.slice(cursor)));
      node.replaceWith(frag);
    }
    // 滚动与 P1 提示触发判定（引用变化口径，UNCLEAR-6/OQ9）：
    // 搜索模式 = open/current 引用变化；定位模式 = 意图引用变化（body 更新重放不重跳）
    const prev = findScrollRef.current;
    const searchChanged = searchMode && (prev.open !== inNoteFindOpen || prev.current !== inNoteFindCurrent);
    const locateChanged = locateMode && prev.locate !== locateIntent;
    findScrollRef.current = { open: inNoteFindOpen, current: inNoteFindCurrent, locate: locateIntent };
    if (searchChanged || locateChanged) {
      requestAnimationFrame(() => {
        const el = root.querySelector('.kb-find-hit-current');
        if (el === null) return;
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      });
    }
    // 命中预览自动展开一次（0.13.0 批次 5-2 C48，OQ5 采纳）：定位意图新设（引用变化）且搜索
    // 查询非空且正文有命中段落且当前笔记未自动展开过 → 打开面板并记入去重名单
    //（同笔记再进入不自动展开——hitPreviewShownIds 跨切换生效；搜索定位未发生 = 永不自动展开）
    if (locateChanged && searchQuery.trim().length > 0 && hitParagraphs.length > 0 && selected !== null) {
      const shown = store.getSnapshot().hitPreviewShownIds;
      if (!shown.includes(selected.meta.id)) {
        setViewerPanel('hits');
        store.set({ hitPreviewShownIds: [...shown, selected.meta.id] });
      }
    }
    // P1 多命中轻提示（T06，设计 1.9）：定位意图消费时 total > 1 → 状态栏「正文命中 N 处」
    //（一次性——意图引用变化触发，重放不重复提示）
    if (locateChanged && total > 1) {
      store.set({ statusMessage: { kind: 'info', text: `正文命中 ${total} 处` } });
    }
  }, [body, inNoteFindOpen, inNoteFindQuery, inNoteFindCurrent, inNoteFindCaseSensitive, inNoteFindRegex, locateIntent, outlineCollapsed, editing, searchQuery, hitParagraphs, selected, chunkFull]);

  // ---- 打字机淡出面（expert-team-25 it4——焦点模式增强 C20 族：阅读线 = 视口中心判据，
  // PRD §4「居中」口径登记非自动滚动居中；滚动驱动 rAF 节流重选 .tw-active 标记——
  // lib/typewriter 纯核选择，视口→内容坐标换算归本面；仅 .app.focus-mode CSS 作用域
  // （非焦点零作用零回归）；编辑态 bodyRef null no-op；组件局部态零 store 零信号源）----
  // hook 序纪律（v0.39.1 #310 修复轮）：本段必须保持在下方 !ready/!selected 早退**之前**——
  // 早退后追加 hook = hook 数随早退路径变化（Rendered more hooks → React #310 崩溃面）
  const viewerMainRef = useRef<HTMLElement | null>(null);
  const twRaf = useRef<number | null>(null);
  /** 重选活跃块：rects（内容坐标）+ 阅读线（scrollTop + clientHeight/2）→ 纯核选择 → classList 标记 */
  const updateTypewriter = useCallback((): void => {
    const main = viewerMainRef.current;
    const bodyEl = bodyRef.current;
    if (main === null || bodyEl === null || !focusMode) return; // 非焦点模式零标记（CSS 惰性双保险）
    const mainRect = main.getBoundingClientRect();
    const children = Array.from(bodyEl.children);
    const rects = children.map((el) => {
      const r = el.getBoundingClientRect();
      return { top: r.top - mainRect.top + main.scrollTop, height: r.height };
    });
    const idx = pickActiveBlockIndex(rects, main.scrollTop + main.clientHeight / 2);
    children.forEach((el, i) => {
      el.classList.toggle('tw-active', i === idx);
    });
  }, [focusMode]);
  /** rAF 节流调度（前置判空防重入——滚动高频面） */
  const scheduleTypewriter = useCallback((): void => {
    if (twRaf.current !== null) return;
    twRaf.current = requestAnimationFrame(() => {
      twRaf.current = null;
      updateTypewriter();
    });
  }, [updateTypewriter]);
  // 焦点开关/正文变化 → 重选（C121 分片增量渲染增长期滚动兜底——design §6 登记）；卸载清 rAF
  useEffect(() => {
    scheduleTypewriter();
  }, [focusMode, body, scheduleTypewriter]);
  useEffect(
    () => () => {
      if (twRaf.current !== null) cancelAnimationFrame(twRaf.current);
    },
    []
  );

  if (!ready) {
    return (
      <main className="viewer">
        <LoadingState className="viewer-empty" variant="block" label="正在初始化…" />
      </main>
    );
  }
  if (!selected) {
    // ⑦ 阅读区未选择空态（0.11.0 批次 4 C16，设计 1.7.2）：EmptyState 统一形态；
    // 「正在初始化…」（!ready 分支）保持轻文本原样——loading ≠ empty 语义区分（设计 1.7.3）。
    // C110（批 1 站点 B8）：glyph = Icon book-open 24px 独立档（原 U+1F4D6 字符形退役）
    return (
      <main className="viewer">
        <EmptyState className="viewer-empty" iconNode={<Icon name="book-open" size="lg" />} title="选择一条笔记" description="从左侧列表选择，或新建笔记" actions={<button className="btn" onClick={() => void run(createBlankNote)}>新建笔记</button>} />
      </main>
    );
  }

  const { meta } = selected;
  const isLink = meta.type === 'link';
  /** 当前笔记是否已置顶（0.8.0 C25：阅读区置顶按钮状态） */
  const pinned = pinnedIds.includes(meta.id);
  /** 当前笔记是否已锁定（0.14.0 批次 3 C55：锁定/解锁按钮态与 meta 徽标——isNoteLocked 同源判定内联） */
  const locked = locks.includes(meta.id);
  /** 当前笔记是否已加密（0.21.0 expert-team-21 iter-1 C106——Note.encrypted 运行时派生面零新 IPC：
   *  listAll 占位 encrypted:true / 透明解密 encrypted:true——system-design §1.4 数据面；动作行
   *  双态按钮 + viewer-meta badge-enc/[解密] 邻位双消费） */
  const encrypted = selected.encrypted === true;
  /** C92 详情摘要行显示形态（0.17.0 批次 1——§5.3 优先表：手动 summary 优先无标注（§5.4
   *  用户内容自明）→ 自动摘录 + 标注微标 → 降级「无文本内容」（§5.5 空态 text-faint 无标注）
   *  → 缺失 = 行隐藏（首算窗口期——展示面无加载态「缓存命中即同步读取」§5.5） */
  const summaryDisplay = resolveSummaryDisplay(meta.summary, summaryState.autoSummaries[meta.id]);
  /** 当前笔记出链/入链（引用图消费；面板两节与按钮可见性同源，设计 1.4.2/1.4.3） */
  const outLinks = graph.outBySource.get(meta.id) ?? [];
  const inLinks = graph.inByTarget.get(meta.id) ?? [];
  /** 入+出均空不显示「链接」按钮（OQ2 裁定，与大纲「无标题不显示」先例一致） */
  const hasLinks = outLinks.length > 0 || inLinks.length > 0;

  /** 一键复制当前笔记的 Markdown 正文（阅读态下按钮可见；复制的是内存中当前 body） */
  const copyBody = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(body);
      store.set({ statusMessage: { kind: 'info', text: '已复制正文' } });
    } catch {
      store.set({ statusMessage: { kind: 'error', text: '复制失败：浏览器剪贴板不可用' } });
    }
  };

  // ---- U03 溢出菜单施工面（0.24.0 expert-team-22 iter-3——DESIGN §3.3/§3.4；「更多」钮
  // toggle 唯一编排：开 = 分组描述符注入 + 锚定视口坐标承载（getBoundingClientRect——
  // selection-ai 选区锚面同口径）/ 关 = 信号源关闭（焦点回还通道伴随）。零宽度检测 JS
  // （CSS-only 零 JS 纪律 §3.3 口径——静态边界 + wrap 兜底承载，溢出判定零脚本）----
  /** 溢出分组描述符构建（仅「更多」钮打开时刻调用——DESIGN §3.3 分界 verbatim：面板组
   *  非激活项（动态面——五条件渲染矩阵条件面 verbatim 零触碰：大纲 headings/链接 hasLinks/
   *  命中 hitParagraphs 条件在位）+ 动作组全量项（10 钮）；组头「面板」/「操作」（DESIGN
   *  §3.4 组头文案终稿）。项 = 既有动作闭包 verbatim 注入（title 词族零改动——分组只动
   *  排布不动文案；零动作逻辑迁移 contract-design §3.2 run 面）。激活项零溢出入口（动态
   *  常驻面——常驻行渲染面承载；互斥组语义面板组非空恒成立——单组退化面不可达登记）。
   *  动作组迁移钮历史登记注释（C110 站点/C60/C52/C82/C55/C106 出处与拥挤度口径）= pre 镜像
   *  snapshots/iter-3 + DESIGN §3.1 盘点表承载（描述符面五键 verbatim——本段登记） */
  const buildOverflowGroups = (): OverflowMenuGroup[] => {
    const panelItems: OverflowMenuItem[] = [];
    if (headings.length > 0 && !outlineOpen) {
      panelItems.push({
        id: 'panel-outline',
        label: '大纲',
        title: '显示大纲面板',
        icon: 'menu-list',
        run: () => setViewerPanel(outlineOpen ? null : 'outline')
      });
    }
    if (hasLinks && !linkPanelOpen) {
      panelItems.push({
        id: 'panel-links',
        label: '链接',
        title: '显示链接面板',
        icon: 'link',
        run: () => setViewerPanel(linkPanelOpen ? null : 'links')
      });
    }
    if (!historyOpen) {
      panelItems.push({
        id: 'panel-history',
        label: '历史',
        title: '显示版本历史面板',
        icon: 'history',
        run: () => setViewerPanel(historyOpen ? null : 'history')
      });
    }
    if (hitParagraphs.length > 0 && !hitsOpen) {
      panelItems.push({
        id: 'panel-hits',
        label: '命中',
        title: '显示命中预览面板',
        icon: 'crosshair',
        run: () => setViewerPanel(hitsOpen ? null : 'hits')
      });
    }
    if (!relatedOpen) {
      panelItems.push({
        id: 'panel-related',
        label: '相关',
        title: '显示相关笔记面板',
        icon: 'network',
        run: toggleRelatedPanelLocal
      });
    }
    if (!aiOpen) {
      panelItems.push({
        id: 'panel-ai',
        label: 'AI',
        title: '显示 AI 问答面板',
        icon: 'message-square',
        run: toggleAiPanelLocal
      });
    }
    if (!attrsOpen) {
      panelItems.push({
        id: 'panel-attrs',
        label: '属性',
        title: '显示属性分区',
        run: () => toggleAttributesSection()
      });
    }
    const actionItems: OverflowMenuItem[] = [
      {
        id: 'action-snapshot',
        label: '快照',
        title: '手动保存当前版本快照',
        icon: 'archive',
        run: () => void run(saveSnapshot)
      },
      {
        id: 'action-export',
        label: '导出',
        title: '导出当前笔记为自包含 HTML（图片内嵌、离线可开）',
        icon: 'arrow-up-right',
        run: () => void run(exportCurrentHtml)
      },
      {
        // 导出 PDF（C60——原钮 busy 禁用态（exportPdfRunning 任务锁）零迁移承载：菜单项零
        // disabled 字段（契约接口 verbatim）；busy 语义 = store exportCurrentPdf 任务锁既有
        // 守卫（重复触发拒绝——主进程 busy 双保险不变）；原钮注释全文 = pre 镜像承载
        id: 'action-export-pdf',
        label: '导出 PDF',
        title: '将当前笔记导出为 PDF 文件',
        run: () => void run(() => exportCurrentPdf())
      },
      {
        // 复制正文（原钮零 title——title=label 复现零虚构裁定登记；剪贴板异常经 run 落
        // 状态栏中文既有口径零改动）
        id: 'action-copy-body',
        label: '复制正文',
        title: '复制正文',
        run: () => void copyBody()
      },
      {
        id: 'action-reveal',
        label: '在文件夹中显示',
        title: '在系统文件管理器中定位当前笔记文件',
        run: () => void run(revealNoteFile)
      },
      {
        id: 'action-copy-path',
        label: '复制路径',
        title: '复制当前笔记的绝对路径到剪贴板',
        run: () => void run(copyNotePath)
      },
      {
        id: 'action-duplicate',
        label: '创建副本',
        title: '将当前笔记复制为新笔记（标题自动加「（复制）」）',
        run: () => void run(duplicateCurrentNote)
      },
      {
        // 锁定/解锁双态（C55——文案/title 双态 verbatim 迁移；锁定态仅存本地 prefs 零笔记
        // 写入口径零改动）
        id: 'action-lock',
        label: locked ? '解锁' : '锁定',
        title: locked ? '解锁笔记' : '锁定笔记，防止误改',
        run: () => void run(() => setLock(meta.id, !locked))
      },
      {
        // 加密/解密双态（C106 同族形态——原动作行按钮 JSX 全块迁移登记：batch5 it3 字面量面
        // 保全 + title 词族/动作闭包 verbatim 零迁移声明；溢出菜单项描述符承载——DESIGN
        // §3.3 动作组全量溢出面。原按钮形态 verbatim：
        //   <button
        //     className="btn"
        //     title={encrypted ? '解除加密，笔记恢复为明文存储' : '加密笔记——整篇密文存储'}
        //     onClick={() => openNoteKeyDialog(encrypted ? 'decrypt' : 'encrypt', meta.id)}
        //   >
        //     {encrypted ? '解密' : '加密'}
        //   </button>
        // JSX 表达式容器形态收敛为字符串面 label 字段（描述符契约 string——迁移零语义改动）；
        // 同信号源 openNoteKeyDialog（palette note.encrypt 同族——防行为分叉）口径不变
        id: 'action-encrypt',
        label: encrypted ? '解密' : '加密',
        title: encrypted ? '解除加密，笔记恢复为明文存储' : '加密笔记——整篇密文存储',
        run: () => openNoteKeyDialog(encrypted ? 'decrypt' : 'encrypt', meta.id)
      },
      {
        // 删除（原钮零 title + btn-danger 变体——title=label 复现零虚构登记；danger 变体零
        // 规格不携带（palette-row 词族 verbatim——DESIGN §3.4 行形态；删除确证面 = 既有
        // 动作闭包内部口径零改动）
        id: 'action-delete',
        label: '删除',
        title: '删除',
        run: () => void run(() => deleteSelected())
      }
    ];
    /* 笔记颜色组（0.35.0 expert-team-25 it5——8 色 + 清除；零新图标（icon 可选属性承载）；
       setNoteColor 信号源写面（lib/note-colors 乐观更新 + fire-and-forget）；batch6 canary
       只钉机制不钉组内容——实证在册零碰） */
    const colorItems: OverflowMenuItem[] = [
      ...NOTE_COLOR_KEYS.map((key) => ({
        id: `note-color-${key}`,
        label: NOTE_COLOR_LABELS[key],
        title: `标记为${NOTE_COLOR_LABELS[key]}色`,
        run: () => void setNoteColor(meta.id, key)
      })),
      {
        id: 'note-color-clear',
        label: '清除颜色',
        title: '清除笔记颜色',
        run: () => void setNoteColor(meta.id, null)
      }
    ];
    const groups: OverflowMenuGroup[] = [];
    if (panelItems.length > 0) groups.push({ title: '面板', items: panelItems });
    groups.push({ title: '笔记颜色', items: colorItems });
    groups.push({ title: '操作', items: actionItems });
    return groups;
  };

  /** 「更多」钮 toggle（DESIGN §3.4 行为面——开 = 分组描述符注入 + 锚定视口坐标承载；
   *  关 = 信号源关闭（焦点回还通道伴随——closeOverflowMenu 统一触发面）；锚钮缺失防御
   *  早退（卸载竞态窗口零动作） */
  const toggleOverflowMenu = (): void => {
    if (isOverflowMenuOpen()) {
      closeOverflowMenu();
      return;
    }
    const btn = moreBtnRef.current;
    if (btn === null) return;
    const rect = btn.getBoundingClientRect();
    openOverflowMenu(buildOverflowGroups(), { el: btn, bottom: rect.bottom, right: rect.right });
  };

  // ---- 内链悬浮预览接线（批次 3 C01，设计 1.4.2 P1；ItemList 四件套模式裁剪至阅读区场景）----
  /** 隐藏卡片 + 清计时器（行 leave / 点击跳转 / 阅读区滚动 / 卸载共用） */
  const hideLinkPreview = (): void => {
    if (linkHoverTimer.current !== null) {
      clearTimeout(linkHoverTimer.current);
      linkHoverTimer.current = null;
    }
    setLinkPreview(null);
  };

  /** 阅读区滚动共用入口：内链预览隐藏（C01 既有）+ 打字机重选调度（it4） */
  const handleViewerScroll = (): void => {
    hideLinkPreview();
    scheduleTypewriter();
  };

  /** 内链悬停入口：HOVER_DELAY_MS 到期后以目标笔记 extractPreviewText + 事件目标 rect 出卡（纯文本零媒体） */
  const scheduleLinkPreview = (el: HTMLElement, targetId: string): void => {
    hideLinkPreview();
    linkHoverTimer.current = setTimeout(() => {
      linkHoverTimer.current = null;
      const target = notes.find((n) => n.meta.id === targetId);
      if (target === undefined) return; // 陈旧 id（竞态窗口）：不出卡
      const rect = el.getBoundingClientRect();
      let left = rect.right + LINK_PREVIEW_GAP;
      if (window.innerWidth - rect.right < LINK_PREVIEW_CARD_WIDTH + LINK_PREVIEW_GAP * 2) {
        left = rect.left - LINK_PREVIEW_CARD_WIDTH - LINK_PREVIEW_GAP; // 窄窗翻转（ItemList 同口径）
      }
      const top = Math.min(
        Math.max(rect.top, LINK_PREVIEW_VIEWPORT_MARGIN),
        Math.max(window.innerHeight - LINK_PREVIEW_EST_HEIGHT - LINK_PREVIEW_VIEWPORT_MARGIN, LINK_PREVIEW_VIEWPORT_MARGIN)
      );
      setLinkPreview({
        title: target.meta.title,
        type: target.meta.type,
        updatedAt: target.meta.updatedAt,
        summary: extractPreviewText(target.body),
        left,
        top
      });
    }, HOVER_DELAY_MS);
  };

  /** 可点击内链 span（kbnote:// 与站内 Markdown 两分支共用；点击跳转经 selectNote 单一入口） */
  const renderWikiLink = (children: ReactNode, targetId: string): JSX.Element => (
    <span
      className="wiki-link"
      title="点击打开链接目标"
      onMouseEnter={(e) => scheduleLinkPreview(e.currentTarget, targetId)}
      onMouseLeave={hideLinkPreview}
      onClick={() => {
        hideLinkPreview();
        void run(() => selectNote(targetId));
      }}
    >
      {children}
    </span>
  );

  /** C86 块锚行内链接渲染（a 组件 '#' 分支专用——system-design §4.3/§4.5 三态分流渲染期面）：
   *  href 首 '#' split → idPart/queryPart；id = decode(idPart)；锚存在性 = resolveBlockAnchor
   *  shared 单源（§4.2 裁定渲染期查询非图建面——匹配口径单源零分叉）。态① embed → 全文可点
   *  （点击 = openNoteAndLocate C48 复用零新定位机制——hover 预览 renderWikiLink 同族）；态②
   *  missing-anchor → 双段（标题段可点内链 + 锚段弱化 span——DESIGN §4.2 态② 文案定稿；点击 =
   *  跳笔记零定位 C-10）；missing-note/解码失败/结构异常/陈旧 id → null 回落既有路径（字面降级
   *  ——块级隔离不崩溃 DESIGN §4.4 错误态同族）。 */
  const renderBlockAnchorLink = (idPart: string, queryPart: string, children: ReactNode): JSX.Element | null => {
    let decodedId: string | null = null;
    let anchorText: string | null = null;
    try {
      decodedId = decodeURIComponent(idPart);
      if (queryPart.startsWith('anchor=')) {
        anchorText = decodeURIComponent(queryPart.slice('anchor='.length));
      }
    } catch {
      return null; // 解码失败 → 既有路径字面降级
    }
    if (decodedId === null || anchorText === null || decodedId.length === 0) return null;
    if (!graph.noteIds.has(decodedId)) return null; // 陈旧 id（竞态窗口）→ 既有路径降级
    const display = typeof children === 'string' ? children : null;
    if (display === null) return null; // 非文本 children 防御 → 既有路径
    const hashAt = display.indexOf('#');
    if (hashAt < 0) return null; // 显示文本无 '#' 结构异常 → 既有路径
    const resolution = resolveBlockAnchor(notes, graph, {
      noteTitle: display.slice(0, hashAt).trim(),
      anchor: anchorText,
      lineIndex: 0,
      orderIndex: 0
    });
    const linkId = decodedId;
    const linkAnchor = anchorText;
    if (resolution.state === 'embed') {
      // 态①：标题#锚 全文可点（DESIGN §4.5——点击打开笔记并定位锚点，首个匹配口径数据面已定）
      return (
        <span
          className="wiki-link"
          title="点击打开笔记并定位锚点"
          onMouseEnter={(e) => scheduleLinkPreview(e.currentTarget, linkId)}
          onMouseLeave={hideLinkPreview}
          onClick={() => {
            hideLinkPreview();
            void run(() => openNoteAndLocate(linkId, linkAnchor));
          }}
        >
          {children}
        </span>
      );
    }
    if (resolution.state === 'missing-anchor') {
      // 态② 双段：标题段可点内链 + 锚段弱化（wiki-link-unresolved 既有配方 global.css——
      // 弱化色 + 虚线下划线；点击 = 跳笔记零定位——锚不存在 C-10 锚级创建不做）
      const titleText = display.slice(0, hashAt);
      const anchorPart = display.slice(hashAt);
      return (
        <>
          <span
            className="wiki-link"
            title="点击打开链接目标"
            onClick={() => { void run(() => selectNote(linkId)); }}
          >
            {titleText}
          </span>
          <span
            className="wiki-link-unresolved"
            title={`未找到锚点「${linkAnchor}」，点击打开笔记`}
            onClick={() => { void run(() => selectNote(linkId)); }}
          >
            {anchorPart}
          </span>
        </>
      );
    }
    return null; // missing-note/防御 → 既有路径（字面）
  };

  /** react-markdown components 面（C86 提取为命名常量——正文 text 段 ReactMarkdown 共享 +
   *  BlockEmbed 片段 a/img override 复用注入（system-design §4.3「片段内 a/img 组件 override
   *  复用」）；img/a/pre 三分支内容零改动 verbatim 移置——media-player 源码结构断言四案面
   *  （MediaPlayer JSX/import 行）逐字在位；a 组件 KBNOTE 分支增 C86 '#' 前置拦截） */
  const bodyComponents: Components = {
    // 站内媒体：media/ 相对路径 → kbmedia:// 协议；视频/音频扩展名 → <video>/<audio>
    img: ({ src, alt }) => {
      const raw = typeof src === 'string' ? src : '';
      if (!isMediaSrc(raw)) {
        return <MediaImage src={raw} alt={alt ?? ''} />;
      }
      if (isVideoRelPath(raw)) {
        // iter50-post5 媒体播放增强：MediaPlayer 包装（提示续播/倍速/音量记忆/±10s；
        // 原生 controls 保留——增强为附加控制条/提示，不替换）
        return <MediaPlayer src={toMediaUrl(raw)} relPath={raw} kind="video" />;
      }
      if (isAudioRelPath(raw)) {
        return <MediaPlayer src={toMediaUrl(raw)} relPath={raw} kind="audio" />;
      }
      return <MediaImage src={toMediaUrl(raw)} alt={alt ?? ''} loading="lazy" />;
    },
    // 站内视频/音频文件链接同样内联播放；
    // 批次 3 C01：既有媒体口径之前插入两分支——① kbnote:// 合成内链 ② 站内 Markdown 链接
    a: ({ href, children }) => {
      if (href !== undefined && href !== null && href.startsWith(KBNOTE_SCHEME)) {
        // C86 '#' 分支（system-design §4.3 a 组件扩展）：href 首 '#' split → idPart/queryPart；
        // 结构异常/解码失败/陈旧 id/missing-note → null 回落既有路径（字面降级）
        const remainder = href.slice(KBNOTE_SCHEME.length);
        const hashAt = remainder.indexOf('#');
        if (hashAt >= 0) {
          const blockAnchorNode = renderBlockAnchorLink(remainder.slice(0, hashAt), remainder.slice(hashAt + 1), children);
          if (blockAnchorNode !== null) return blockAnchorNode;
        }
        // ① transformWikiLinks 产物：解码 id，存在 → 可点击内链；陈旧 → 降级字面文本
        let id: string | null = null;
        try {
          id = decodeURIComponent(remainder);
        } catch {
          id = null;
        }
        if (id !== null && graph.noteIds.has(id)) return renderWikiLink(children, id);
        return <>{children}</>;
      }
      if (href !== undefined && href !== null && href.startsWith(KBUNRESOLVED_SCHEME)) {
        // ①b 未解析标记链接（0.13.0 批次 5-2 C45，D2）：解码标题（失败降级字面文本）→
        // 未解析 span（弱化色 + 虚线下划线 + cursor pointer + hover 提示定稿）→
        // onClick → createNoteFromUnresolved（复检/创建/双文案编排在 store 动作）；
        // C86 态③ 同分支消费（[[笔记#锚]] 标题不可解析合成 kbunresolved 标题段——
        // 显示原始整串，点击创建笔记级，锚点随创建丢弃 C-10）
        let title: string | null = null;
        try {
          title = decodeURIComponent(href.slice(KBUNRESOLVED_SCHEME.length));
        } catch {
          title = null;
        }
        if (title === null || title.length === 0) return <>{children}</>;
        const resolvedTitle: string = title; // let → const 固化（闭包收窄安全）
        return (
          <span
            className="wiki-link-unresolved"
            title={`创建笔记「${resolvedTitle}」`}
            onClick={() => void run(() => createNoteFromUnresolved(resolvedTitle))}
          >
            {children}
          </span>
        );
      }
      if (href !== undefined && href !== null) {
        // ② 站内 Markdown 链接（notes/<id>.md 或 UUID basename）命中 → 可点击内链；
        // 外部链接与媒体链接行为完全不变（既有分支原样保留）
        const resolved = resolveNoteHref(href, graph);
        if (resolved !== null) return renderWikiLink(children, resolved);
      }
      if (href && isMediaSrc(href) && isVideoRelPath(href)) {
        // iter50-post5 媒体播放增强：媒体链接分支同口径接 MediaPlayer（与扩展名分支一致）
        return <MediaPlayer src={toMediaUrl(href)} relPath={href} kind="video" />;
      }
      if (href && isMediaSrc(href) && isAudioRelPath(href)) {
        return <MediaPlayer src={toMediaUrl(href)} relPath={href} kind="audio" />;
      }
      return <a href={href} target="_blank" rel="noreferrer">{children}</a>;
    },
    // C87 查询块拦截（system-design §3.3 components.pre 拦截面；spec §4 零新 remark
    // 插件纪律——remarkPlugins/rehypePlugins 管线零改动）：pre 子树 code.language ∈
    // query 词法族 → QueryBlock 替换普通代码块渲染（块级隔离——其余正文节点零影响，
    // EARS「不得阻断其余正文渲染」渲染结构保证）；非 query 围栏回落既有 <pre> 渲染
    // 零回归（词法判定单源 queryBlockInputFromPre——QueryBlock.tsx C87 模块面）
    pre: ({ children }) => {
      const input = queryBlockInputFromPre(children);
      if (input !== null) {
        return <QueryBlock input={input} />;
      }
      return <pre>{children}</pre>;
    }
  };

  if (editing) {
    return (
      <main className="viewer">
        <MarkdownEditor note={selected} />
      </main>
    );
  }

  return (
    <>
      <main className="viewer" ref={viewerMainRef} onScroll={handleViewerScroll}>
        <header className="viewer-header">
          <h2 className="viewer-title">{meta.title}</h2>
          <div className="viewer-actions">
            {/* U03 三段分组常驻面（0.24.0 expert-team-22 iter-3——DESIGN §3.2/§3.3 终稿：
                主操作组全量（编辑/焦点/置顶——高频动作零跳转）+ 面板组激活项（动态常驻面——
                已开面板的开关钮常驻，收纳态入溢出「更多」容器 buildOverflowGroups 面板组段）
                +「更多」钮（P0 恒常驻——溢出容器唯一入口）。组间节奏 > 组内（O-6 Gestalt
                紧组+大分离——既有 flex-wrap gap 族承载零新 CSS 规则；常驻面实态 ≈5 钮紧组
                语义自然承载——rig 走查复核 §3.7 锚 1/5 容量落档）；常驻面钮历史登记注释随钮
                verbatim 零改动——位置/拥挤度口径 = U03 前动作行排布（迁移终稿见本注 +
                DESIGN §3.2/§3.3——advisory ITERATION-NOTES 登记）；title/文案/动作逻辑/
                五条件渲染矩阵零移动零触碰（spec §5/§7 锁定面——分组只动排布不动文案） */}
            {/* ---- 主操作组（编辑/焦点/置顶——高频动作零跳转；DESIGN §3.3 常驻面全量）---- */}
            <button className="btn" onClick={() => startEditing()}>编辑</button>
            {/* 焦点（0.9.0 C20；C110 批 1 站点 A6）：Icon expand 20px 档（原 U+26F6 字符形退役）；
                按钮文字随 focusMode 切换（「焦点」/「退出焦点」）零改动，图标恒 expand 形；
                激活态主色系（btn-focus-active）；批量任务运行中点击 no-op 静默（动作内守卫） */}
            <button
              className={`btn btn-icon${focusMode ? ' btn-focus-active' : ''}`}
              title={focusMode ? '退出焦点模式（Esc）' : '进入焦点模式（Ctrl/Cmd+E）'}
              onClick={() => toggleFocusMode()}
            >
              <Icon name="expand" size="md" />
              {focusMode ? '退出焦点' : '焦点'}
            </button>
            {/* 置顶（0.8.0 C25；C110 批 1 站点 A8）：Icon star 20px 档（原 U+2605 字符形退役）；
                已置顶加主色态（btn-pin-active）；按钮文字随 pinned 切换（「置顶」/「已置顶」）零改动 */}
            <button
              className={`btn btn-icon${pinned ? ' btn-pin-active' : ''}`}
              title={pinned ? '取消置顶' : '将当前笔记置顶'}
              onClick={() => void run(() => togglePin(meta.id))}
            >
              <Icon name="star" size="md" />
              {pinned ? '已置顶' : '置顶'}
            </button>
            {/* ---- 面板组激活项（动态常驻面——DESIGN §3.3：已开面板的开关钮常驻；原可见性
                条件 verbatim 保留 + 开合态门控增补——收纳态同条件入溢出描述符，五条件渲染
                矩阵零触碰；相关/AI 收起态焦点回还锚钮随卸载——§4.6 P1 债面口径迁移登记
                rig 走查面）---- */}
            {/* 大纲（0.9.0 C03；C110 批 1 站点 A1）：Icon menu-list 20px 档（原 U+2630 字符形退役）；
                无标题笔记不显示入口（OQ1 裁定）；激活态主色系（btn-outline-active 随 currentColor）；
                批次 3 T01 改接 setViewerPanel（三面板互斥：开一个必关其余）；title 状态感知双文案保留 */}
            {headings.length > 0 && outlineOpen && (
              <button
                className={`btn btn-icon${outlineOpen ? ' btn-outline-active' : ''}`}
                title={outlineOpen ? '隐藏大纲面板' : '显示大纲面板'}
                onClick={() => setViewerPanel(outlineOpen ? null : 'outline')}
              >
                <Icon name="menu-list" size="md" />
                大纲
              </button>
            )}
            {/* 链接（批次 3 C01；C110 批 1 站点 A2）：Icon link 20px 档（原 U+1F517 字符形退役）；
                入+出均空不显示入口（OQ2 裁定）零改动；激活态主色系（btn-panel-active） */}
            {hasLinks && linkPanelOpen && (
              <button
                className={`btn btn-icon${linkPanelOpen ? ' btn-panel-active' : ''}`}
                title={linkPanelOpen ? '隐藏链接面板' : '显示链接面板'}
                onClick={() => setViewerPanel(linkPanelOpen ? null : 'links')}
              >
                <Icon name="link" size="md" />
                链接
              </button>
            )}
            {/* 历史（批次 3 C05；C110 批 1 站点 A3）：Icon history 20px 档（原 U+27F2 字符形退役；
                与历史面板空态同名两档两用——按钮 20px/空态 24px）；面板开关（三面板互斥）；激活态主色系 */}
            {historyOpen && (
              <button
                className={`btn btn-icon${historyOpen ? ' btn-panel-active' : ''}`}
                title={historyOpen ? '隐藏历史面板' : '显示版本历史面板'}
                onClick={() => setViewerPanel(historyOpen ? null : 'history')}
              >
                <Icon name="history" size="md" />
                历史
              </button>
            )}
            {/* 命中预览（0.13.0 批次 5-2 C48；C110 批 1 站点 A4）：Icon crosshair 20px 档（原 U+25CE
                字符形退役）；仅当前笔记有正文命中时渲染（PRD 降级口径——仅标题/标签命中不展示）
                零改动；面板开关（互斥组第四成员）；激活态主色系 */}
            {hitParagraphs.length > 0 && hitsOpen && (
              <button
                className={`btn btn-icon${hitsOpen ? ' btn-panel-active' : ''}`}
                title={hitsOpen ? '隐藏命中预览面板' : '显示命中预览面板'}
                onClick={() => setViewerPanel(hitsOpen ? null : 'hits')}
              >
                <Icon name="crosshair" size="md" />
                命中
              </button>
            )}
            {/* 相关（0.17.0 批次 1 C88；DESIGN §4.2）：Icon network 20px 档（批 1 新增图标已预登记
                常量表——零新增）；位置 = 动作行面板组尾（「命中」之后「快照」之前——面板顺序与
                互斥组成员顺序一致）；有选中笔记即恒显（OQ2 条件可见性边界裁定：相关是计算结果，
                计算前可见性未知 → 恒显入口，EmptyState 兜底无结果）；激活态 btn-panel-active
                （互斥组成员，打开即激活）；title 状态感知双文案；双入口 = 命令面板 note.related
                同信号源（OQ9）；开合态组件本地瞬态（store.ts 零触碰——C83 先例）；第 18 按钮
                拥挤度登记（viewer-actions flex-wrap 在位——Bug #3 防御） */}
            {relatedOpen && (
              <button
                ref={relatedBtnRef}
                className={`btn btn-icon${relatedOpen ? ' btn-panel-active' : ''}`}
                title={relatedOpen ? '隐藏相关笔记面板' : '显示相关笔记面板'}
                onClick={toggleRelatedPanelLocal}
              >
                <Icon name="network" size="md" />
                相关
              </button>
            )}
            {/* AI 问答（0.19.0 批 3 C95；DESIGN §2.1/§2.7）：Icon message-square 20px 档
                （面板组尾——「相关」之后「快照」之前，面板顺序与互斥组成员顺序一致 C88 落位
                同理由）；两字节奏族（大纲/链接/历史/命中/相关）+ 拉丁双字符宽度近两字；
                激活态 btn-panel-active（互斥组成员开即激活同族）；title 状态感知双文案；
                双入口 = 命令面板 ai.ask 同信号源 lib/ai-view-state（OQ9）；开合态组件本地瞬态
                （store.ts 零触碰——C83/C88 先例）；第 19 按钮拥挤度如实登记（viewer-actions
                flex-wrap 在位——Bug #3 防御；DESIGN §2.1 附录 C-2 按钮文案裁定） */}
            {aiOpen && (
              <button
                ref={aiBtnRef}
                className={`btn btn-icon${aiOpen ? ' btn-panel-active' : ''}`}
                title={aiOpen ? '隐藏 AI 问答面板' : '显示 AI 问答面板'}
                onClick={toggleAiPanelLocal}
              >
                <Icon name="message-square" size="md" />
                AI
              </button>
            )}
            {/* 属性（0.17.0 批次 1 C83；DESIGN §3.1 入口形态裁定）：纯文本按钮（不配图标——批 1
                图标预算纪律，分区空态 glyph sliders-horizontal 已预登记常量表零新增）；位置
                「编辑」之后「创建副本」之前（笔记内容/元数据操作相邻）；开合态 = btn-panel-active
                同族浅染（accent 配方复用零新色值）；双入口 = 命令面板 note.attributes 同信号源
                （OQ9）；会话态不落盘（§3.1 组件本地 state 档） */}
            {attrsOpen && (
              <button
                className={`btn${attrsOpen ? ' btn-panel-active' : ''}`}
                title={attrsOpen ? '隐藏属性分区' : '显示属性分区'}
                onClick={() => toggleAttributesSection()}
              >
                属性
              </button>
            )}
            {/* ---- 「更多」钮（P0 恒常驻——溢出容器唯一入口；DESIGN §3.4 终稿：.btn 族纯文本钮
                32px 同谱（分屏钮「分屏」TabBar.tsx:118 纯文本先例同谱——图标零消耗裁定：
                chevron-down 语义错位/menu-list 语义占用（动作行大纲按钮已消费——同行动作行
                语义碰撞）双登记）；展开浅染 = btn-panel-active 同谱（属性按钮先例同族）+
                aria-expanded 态；title/aria-label 双全 + 状态感知双文案（面板钮族同纪律——
                施工侧定稿面）；焦点回还锚 = moreBtnRef（closeTopLayer overflowMenu 层消费——
                shortcut-table 浮层组末插位） ---- */}
            <button
              ref={moreBtnRef}
              type="button"
              className={`btn${overflowMenuOpen ? ' btn-panel-active' : ''}`}
              aria-expanded={overflowMenuOpen}
              title={overflowMenuOpen ? '收起更多操作' : '展开更多操作'}
              aria-label={overflowMenuOpen ? '收起更多操作' : '展开更多操作'}
              onClick={toggleOverflowMenu}
            >
              更多
            </button>
          </div>
        </header>

        {/* 文内搜索栏（0.12.0 批次 5-1 T05，设计 1.8.3）：阅读区顶部下挂轻量条（非模态；
            sticky 下挂随正文滚动不消失；z-index 45 族与大纲面板同族——global.css 分区） */}
        {inNoteFindOpen && <ViewerFindBar total={findTotal} />}

        <div className="viewer-meta">
          <span className={`badge badge-${meta.type}`}>{meta.type}</span>
          {meta.tags.map((tag) => (
            <span key={tag} className="tag-chip">{tag}</span>
          ))}
          {/* 已同步笔记：来源路径（P1-13）与状态徽标（P0-14 含不完整内容 / P0-19 媒体不完整） */}
          {association && (
            <>
              <span className="badge badge-sync">已同步</span>
              <span className="viewer-sync-path" title={association.hPath}>来源：{association.hPath}</span>
              {association.lossy && <span className="badge badge-warn">含不完整内容</span>}
              {association.mediaIncomplete && <span className="badge badge-warn">媒体不完整</span>}
            </>
          )}
          {/* 已锁定徽标（0.14.0 批次 3 C55，D2）：类型徽标/同步徽标之后渲染（badge badge-lock 同族形态——
              新 token --badge-lock 弱化样式 + 暗色覆盖 + COLOR_TOKENS 名单；分支来源断言：badge-lock
              类特征与 badge-{type}/badge-sync/badge-warn 区分，P3-2 纪律）；锁定态仅存本地 prefs */}
          {locked && <span className="badge badge-lock">已锁定</span>}
          {/* 已加密徽标 + 解密邻位入口（0.21.0 expert-team-21 iter-1 C106——system-design §1.5 落位
              四点④ viewer-meta 面：badge-lock 邻位链尾（类型 → 同步/警示 → 锁 → enc 链序）；
              badge-enc 独立结构类名——「接入点数=3」钉零触碰面；[解密] btn-sm = 入口④（DESIGN
              §1.1 四路表「decrypt meta 徽标邻位」逐字——title 定稿「解除加密，笔记恢复为明文
              存储」；零 palette 动作——batch4 §5.1 表面态入口自足裁定）；openNoteKeyDialog
              同信号源（OQ9 防行为分叉） */}
          {encrypted && (
            <>
              <span className="badge badge-enc" title="已加密 · 已排除出思源同步 · 密文对外部工具与 MCP 不可读">已加密</span>
              <button type="button" className="btn btn-sm" title="解除加密，笔记恢复为明文存储" onClick={() => openNoteKeyDialog('decrypt', meta.id)}>
                解密
              </button>
            </>
          )}
          <span className="viewer-time">更新于 {meta.updatedAt.slice(0, 19).replace('T', ' ')}（UTC）</span>
          {/* 字数与阅读时长（0.12.0 批次 5-1 C35，设计 1.6）：行尾追加（viewer-time 之后）；
              n=0 整段隐藏；文案定稿「约 {n} 字 · 阅读约 {m} 分钟」；千分位 P1 不做（UNCLEAR-12） */}
          {wc.chars > 0 && (
            <span className="viewer-words">约 {wc.chars} 字 · 阅读约 {wc.minutes} 分钟</span>
          )}
        </div>

        {/* C92 详情摘要行（0.17.0 批次 1——DESIGN §5.2 落位：viewer-meta 行之后；§3.2 阅读区
            纵向终序 meta → 摘要行 → 属性分区 → 正文——摘要行插入后属性分区「链接区后
            viewer-body 前」现落位天然满足终序，属性分区 JSX 块零移动）：版式 = 标注微标 +
            摘要文本同排（§5.2——附录 C-3 解释登记）；2 行 clamp 安全阀防算法超长 +
            min-width:0（§5.6 token：caption-lg/text-dim 既有族零新色值）；纯文本无交互
            语义（零交互口径 §5 交互要素说明——摘要替换 = 一次性文本更新无过渡防闪烁）；
            a11y：微标文本通道随摘要行读出（§5.7——屏幕阅读器无语义歧义，紧邻摘要行） */}
        {summaryDisplay.kind !== 'none' && (
          <div className="viewer-summary">
            {summaryDisplay.kind === 'auto' && (
              <span className="summary-auto-tag">{SUMMARY_AUTO_LABEL}</span>
            )}
            <span
              className={
                summaryDisplay.kind === 'degraded'
                  ? 'viewer-summary-text viewer-summary-degraded'
                  : 'viewer-summary-text'
              }
            >
              {summaryDisplay.kind === 'degraded' ? SUMMARY_DEGRADED_TEXT : summaryDisplay.text}
            </span>
          </div>
        )}

        {isLink && meta.url && (
          <div className="viewer-link">
            <a href={meta.url} target="_blank" rel="noreferrer">{meta.url}</a>
          </div>
        )}
        {isLink && meta.favicon && (
          <img className="viewer-favicon" src={meta.favicon} alt="" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
        )}

        {/* 属性分区（0.17.0 批次 1 C83；DESIGN §3.2 纵向落位）：viewer-summary（C92——
            迭代 5 已建成，落位 viewer-meta 后）之后、链接区之后 viewer-body 之前（§3.2 终序
            meta → 摘要行 → 属性分区 → 正文——非链接笔记天然满足；链接笔记链接区为既有元素
            不在 §3.2 名单，次序兼容登记迭代 5 笔记）；内嵌折叠（§3.1 非浮层非模态）；
            Esc 不登记（§3.6 决策——关闭路径 = 按钮再点 / 取消） */}
        {attrsOpen && <NoteAttributesSection note={selected} onClose={() => setAttrsOpen(false)} />}

        <article className="viewer-body markdown-body" ref={bodyRef} onMouseUp={evaluateViewerSelection}>
          {/* C86 块级拆分段序渲染（system-design §4.3 数据流）+ C121 首屏优先分片调度（iter-5
              ——§5.2 调度面）：渲染组序列 = groupRenderUnits(units, renderedCount)（连续 text 块
              join 单管线组——稳态组序列 ≡ 段序列 key 结构同构；embed 原子组——块级隔离：单段
              异常不阻断其余段（splitBodyForEmbed/BlockEmbed 双层 try/catch 承接））；调度 = units
              前缀 slice 只追加不重排（append-only 底部零跳动——首屏 VIEWER_FIRST_CHUNK_BLOCKS 块
              + 空闲增量 VIEWER_CHUNK_BLOCKS 块；短笔记 ≤ 阈值单次全量路径零调度零退化） */}
          {groupRenderUnits(units, renderedCount).map((group, index) =>
            group.kind === 'embed' ? (
              <BlockEmbed key={`embed-${index}`} segment={group} graph={graph} markdownComponents={bodyComponents} />
            ) : (
              <ReactMarkdown
                key={`text-${index}`}
                remarkPlugins={[remarkGfm]}
                // 渲染正文中内嵌的原始 HTML（如 CSDN 文章转换保留的 <font>/<table> 标签）；
                // 再将 CSDN 的「单单元格伪代码巨表」归一化为代码块，规避其光栅化空白问题；
                // 最后为 h1–h6 注入 data-kb-key 等锚点属性（0.9.0 C03，大纲跳转与折叠的 DOM 依据）
                rehypePlugins={[rehypeRaw, rehypeCodeTables, rehypeHeadingAnchors]}
                // 0.13.0 BugFix：默认消毒剥离 kbnote://、kbunresolved://（白名单仅
                // http/https/irc/ircs/mailto/xmpp）→ a 组件两分支永不命中、渲染 <a href="">；
                // 白名单扩展后合成 href 完整到达（相对路径/外链/危险协议口径不变）
                urlTransform={kbSafeUrlTransform}
                components={bodyComponents}
              >
                {transformWikiLinks(group.text, graph)}
              </ReactMarkdown>
            )
          )}
        </article>
      </main>
      {/* 大纲悬浮面板：.app-body 内右侧绝对定位（ViewerEditor 是 .app-body 直接子元素）；无标题不渲染（双保险） */}
      {outlineOpen && headings.length > 0 && <OutlinePanel headings={headings} />}
      {/* 链接悬浮面板（批次 3 C01）：同形态同 z-index 45 族；三面板互斥经 setViewerPanel（按钮隐藏口径的面板侧空态兜底） */}
      {linkPanelOpen && <LinkPanel inLinks={inLinks} outLinks={outLinks} />}
      {/* 历史悬浮面板（批次 3 C05）：同形态同 z-index 45 族；三面板互斥经 setViewerPanel */}
      {historyOpen && <HistoryPanel noteId={meta.id} />}
      {/* 命中预览悬浮面板（0.13.0 批次 5-2 C48）：同形态同 z-index 45 族；互斥组第四成员；
          watcher 命中消失 → hitParagraphs 空 → 条件渲染收起（PRD「命中消失收起」达成） */}
      {hitsOpen && hitParagraphs.length > 0 && <HitPreviewPanel paragraphs={hitParagraphs} />}
      {/* 相关笔记悬浮面板（0.17.0 批次 1 C88）：同形态同 z-index 45 族；互斥组第五成员（开一必关
          其余——setViewerPanel(null) + 反向收起布局 effect）；数据 = note:related 只读信封（五态
          面板内承接——DESIGN §4.4；键盘全路径 §4.6 roving tabindex/方向键/Enter/Esc 焦点回还） */}
      {relatedOpen && <RelatedPanel noteId={meta.id} />}
      {/* AI 问答悬浮面板（0.19.0 批 3 C95）：同形态同 z-index 45 族；互斥组第六成员（开一必关
          其余——setViewerPanel(null) + relatedOpen effect 扩展 + AI 侧反向收起布局 effect）；
          会话五态与流式渲染面板内承接（DESIGN §2.6——模块信号源会话态：关闭面板不丢会话，
          重开恢复；编辑态面板让位会话存续——编辑分支早退族行为） */}
      {aiOpen && <AiPanel />}
      {/* C96 选区 AI 浮层（0.19.0 批 3 iter-3）：阅读区作用域挂载（选区矩形锚定 fixed 定位
          ——容器内挂载点无关性）；菜单/结果卡状态机 lib/selection-ai 信号源承载；Esc 序表
          selectionAi 层 slashMenu 后组末插位（closeTopLayer 承载——零 window 级 Esc 监听） */}
      <SelectionAi scope="viewer" />
      {/* 内链 hover 预览卡（P1）：复用 ItemList 同款组件零改动；纯文本零媒体 */}
      {linkPreview !== null && <HoverPreviewCard data={linkPreview} />}
    </>
  );
}