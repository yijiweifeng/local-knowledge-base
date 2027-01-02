/**
 * 中栏列表：搜索结果模式（命中片段 + <mark> 高亮）或普通笔记列表（类型/标签过滤）。
 * 点击条目 → store.selectNote 进入右侧阅读/编辑区。
 * 批量管理模式（0.7.0，设计 1.12）：三形态统一提供头部开关；开启后每行显示复选框、
 * 点击行切换选中（不进阅读区）；头部显示「已选 N 条 [全选] [清空]」；回收站头部另加
 * 【清空回收站…】且批量模式下隐藏单条【还原】按钮（UNCLEAR 9 裁定）。
 * 置顶分组（0.8.0 C25，OQ7 规则）：仅普通列表模式（无过滤/搜索/回收站）且存在置顶时，
 * 置顶笔记成组置顶（组头「置顶」+ star 行标——C110 起 Icon 组件，原 U+2605 字符形退役），
 * 其余保持原序；computeVisibleIds 口径零改动。
 * 悬浮预览（0.9.0 批次 2 C31，设计 1.7.3）：普通列表（含置顶组）与搜索模式行 hover
 * ~400ms 出纯文本摘要卡（零 IPC——数据源 = 内存 Note.body）；回收站/批量模式不触发；
 * 计时器清理四件套：行 leave / 行点击（rowClick 入口）/ 列表滚动 / 守卫态变化或卸载。
 * 高级过滤（0.10.0 批次 3 C28，设计 1.8.2）：搜索/普通两模式经 filterHitsByAdvanced /
 * filterNotesByAdvanced 同一纯函数收敛（侧栏语义零变化；watcher 刷新自动复滤）。
 * 空状态（0.11.0 批次 4 C16，设计 1.7.2）：①列表空（新库）②搜索无结果③过滤无结果④回收站空
 * 四处裸文本改挂 EmptyState 统一形态（文案定稿 PRD §3.1 逐字；行动按钮复用既有动作零新逻辑）；
 * 加载态「加载中…」保持轻文本不入空态（loading ≠ empty 语义区分，设计 1.7.3）。
 * 日历视图（0.18.0 批次 2 C85，DESIGN §1.2/system-design §1.4）：list-header 视图分段控件三段
 * （列表/日历/数据库——数据库段功能 iter-2 C84 已落地：viewMode==='database' 分支 → DatabaseView.tsx
 * 表格/看板双子视图 + 属性行内编辑，DESIGN §2；DbSubViewSwitch 二级分段控件同文件导出）；
 * viewMode==='calendar' 分支体外提 CalendarView.tsx（坑 #12；ViewModeSwitch 分段控件同文件导出——
 * ItemList 增量 ≈30-50 行纪律：分支 + import + viewSignature 增项）；viewSignature += viewMode/dbSubView
 * （system-design §1.3 增项——视图切换清选择集惯例同款扩展）。
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type UIEvent } from 'react';
import type { ListSortMode, Note, SearchHit } from '../../shared/types';
import {
  bulkSelectedInVisible,
  clearAdvFilter,
  clearBulkSelection,
  computeVisibleIds,
  createBlankNote,
  emptyTrashWithConfirm,
  openImportDialog,
  openNoteAndLocate,
  restoreFromTrash,
  run,
  selectAllBulk,
  selectNote,
  setListSort,
  store,
  toggleBulkMode,
  toggleBulkSelected,
  toggleShowCompletedTodos,
  useApp
} from '../state/store';
import { HOVER_DELAY_MS, extractPreviewText, stripSnippetMarks } from '../../shared/preview-text';
import { buildTruncationNotice } from '../lib/search-truncation';
import { sortNotes } from '../lib/note-sort';
import { isNoteLocked } from '../lib/note-lock';
import { collectTodos, groupTodosByCompletion } from '../../shared/todo-extract';
import { filterHitsByAdvanced, filterNotesByAdvanced, isFilterEmpty } from '../lib/advanced-filter';
import { useSummaryViewState } from '../lib/summary-state';
import { resolveSummaryDisplay, SUMMARY_AUTO_LABEL } from '../lib/summary-view';
import { useViewState } from '../lib/view-state';
import { useNoteColors, NOTE_COLOR_LABELS } from '../lib/note-colors';
// C120 虚拟滚动行窗口化（0.21.0 expert-team-21 iter-5——system-design §5.3：computeWindow 纯核心
// 零改动消费（virtual-list.test 16 例保护面）+ layoutRowWindow 编排层（lib/list-window.ts 落位
// D-1 #6）+ 行高/置顶标题行常量承载面落位（constants 施工轮段）；增量 ≤50 行纪律承载）
import { computeWindow } from '../lib/virtual-list';
import { layoutRowWindow } from '../lib/list-window';
import { VIRTUAL_PIN_TITLE_HEIGHT, VIRTUAL_ROW_HEIGHT_COMPACT, VIRTUAL_ROW_HEIGHT_LOOSE, VIRTUAL_ROW_HEIGHT_STANDARD } from '../../shared/constants';
import { EmptyState } from './EmptyState';
import { Icon } from './Icon';
import { HoverPreviewCard, type HoverPreviewData } from './HoverPreviewCard';
import { CalendarView, ViewModeSwitch } from './CalendarView';
import { DatabaseView, DbSubViewSwitch } from './DatabaseView';
import { WeeklyView } from './WeeklyView';
import { ReviewView } from './ReviewView';
import { GraphView } from './GraphView';
import { LoadingState } from './LoadingState';

/** 类型徽标文案 */
const TYPE_LABEL: Record<Note['meta']['type'], string> = {
  note: '图文',
  link: '链接',
  video: '视频',
  music: '音乐'
};

/**
 * ③ 过滤无结果空态（0.11.0 批次 4 C16，设计 1.7.2；搜索/普通列表两分支共用同一形态）：
 * 【清除全部过滤】= clearAdvFilter()（chip 行既有动作）+ 侧栏类型/标签过滤重置（命令面板 view.all 同语义）。
 */
function filterNoResults(): JSX.Element {
  return (
    <EmptyState
      className="list-empty"
      iconNode={<Icon name="filter-off" size="lg" />}
      title="没有符合当前过滤条件的笔记"
      description="移除部分过滤条件再试"
      actions={
        <button
          className="btn"
          onClick={() => {
            clearAdvFilter();
            store.set({ filterType: null, filterTag: null });
          }}
        >
          清除全部过滤
        </button>
      }
    />
  );
}

// ---- 悬浮预览定位常量（设计 1.7.2：右侧 +8px、视口上下留 8px、卡宽 320、估算高 clamp 基准）----
const PREVIEW_CARD_WIDTH = 320; // 与 CSS max-width 同值（定位计算基准）
const PREVIEW_GAP = 8; // 行与卡片间距
const PREVIEW_VIEWPORT_MARGIN = 8; // 视口上下留边
const PREVIEW_EST_HEIGHT = 160; // 估算高（top clamp 基准；卡片实际高度随内容自适应）

/** 列表头部批量控件（三形态统一）：开关 + 开启时「已选 N 条 [全选] [清空]」；执行期间禁用 */
function BulkHeaderControls({ visibleIds }: { visibleIds: string[] }): JSX.Element {
  const bulkMode = useApp((s) => s.bulkMode);
  const running = useApp((s) => s.bulkProgress !== null);
  const selectedCount = useApp((s) => bulkSelectedInVisible(s).length);
  return (
    <span className="bulk-header-controls">
      {bulkMode && (
        <>
          <span className="bulk-count">已选 {selectedCount} 条</span>
          <button className="btn btn-sm" disabled={running} onClick={() => selectAllBulk(visibleIds)}>
            全选
          </button>
          <button className="btn btn-sm" disabled={running || selectedCount === 0} onClick={() => clearBulkSelection()}>
            清空
          </button>
        </>
      )}
      <button className={`btn btn-sm${bulkMode ? ' btn-primary' : ''}`} disabled={running} onClick={() => toggleBulkMode()}>
        {bulkMode ? '退出批量管理' : '批量管理'}
      </button>
    </span>
  );
}

/** 批量勾选行控件：复选框自身点击只切换该条（阻止冒泡，避免与行点击双重切换） */
function BulkRowCheck({ checked, id }: { checked: boolean; id: string }): JSX.Element {
  return (
    <input
      type="checkbox"
      className="bulk-check"
      checked={checked}
      onChange={() => toggleBulkSelected(id)}
      onClick={(e) => e.stopPropagation()}
    />
  );
}

/** 将 text 中出现的 query（不区分大小写）切片并包 <mark> */
function Highlighted({ text, query }: { text: string; query: string }): JSX.Element {
  const trimmed = query.trim();
  if (trimmed.length === 0) return <>{text}</>;
  const lowerText = text.toLowerCase();
  const needle = trimmed.toLowerCase();
  const parts: JSX.Element[] = [];
  let cursor = 0;
  let idx = lowerText.indexOf(needle, cursor);
  let key = 0;
  while (idx >= 0) {
    if (idx > cursor) parts.push(<span key={`t${key++}`}>{text.slice(cursor, idx)}</span>);
    parts.push(<mark key={`m${key++}`}>{text.slice(idx, idx + needle.length)}</mark>);
    cursor = idx + needle.length;
    idx = lowerText.indexOf(needle, cursor);
  }
  if (cursor < text.length) parts.push(<span key={`t${key++}`}>{text.slice(cursor)}</span>);
  return <>{parts}</>;
}

export function ItemList(): JSX.Element {
  /* 笔记颜色信号源（0.35.0 expert-team-25 it5——模块级单载与 ViewerEditor 共享；行色点仅命中渲染） */
  const noteColors = useNoteColors();
  const notes = useApp((s) => s.notes);
  const filterType = useApp((s) => s.filterType);
  const filterTag = useApp((s) => s.filterTag);
  const searchHits = useApp((s) => s.searchHits);
  const searchQuery = useApp((s) => s.searchQuery);
  const selectedId = useApp((s) => s.selectedId);
  const ready = useApp((s) => s.ready);
  const viewTrash = useApp((s) => s.viewTrash);
  const viewTodos = useApp((s) => s.viewTodos);
  const trashNotes = useApp((s) => s.trashNotes);
  const bulkMode = useApp((s) => s.bulkMode);
  const bulkSelectedIds = useApp((s) => s.bulkSelectedIds);
  const running = useApp((s) => s.bulkProgress !== null);
  const pinnedIds = useApp((s) => s.pinnedIds);
  /** 锁定笔记 id 清单（0.15.0 批次 4 C70：列表行锁定徽标数据源——prefs locks 切片订阅，
   * C46/C55 先例同款；locks 只读零新增 IPC 零新增存储，锁定/解锁经 store 更新实时刷新） */
  const locks = useApp((s) => s.locks);
  /** 高级过滤状态（0.10.0 批次 3 C28：搜索/普通两模式经组合过滤纯函数收敛） */
  const advFilter = useApp((s) => s.advFilter);
  /** 操作栏可能可见（选中 ≥1 / 执行中 / 有终态汇总）→ 列表留底部内边距不遮挡最后一条 */
  const barVisible = useApp((s) => s.bulkMode || s.bulkProgress !== null || s.bulkResult !== null);
  /** C92 摘要载荷切片（0.17.0 批次 1——lib/summary-state 模块级信号源：api/kb.ts listNotes
   *  拆包记录；store.ts 零触碰纪律 C83/C88 组件本地瞬态先例同族；列表卡 snippet 数据源链
   *  消费面 §5.3——渐进出现经既有 kb:changed → refreshNotes 泵（零新动效：摘要替换 =
   *  一次性文本更新无过渡，防列表闪烁 §5.6 提示词 5）） */
  const summaryState = useSummaryViewState();
  /** 视图态切片（0.18.0 批次 2 C85——lib/view-state 模块级信号源：ADR-003 三档表「跨组件瞬态共享
   *  （同窗口）」档 + prefs 频道「跨会话持久」档两级组合；summary-state 同族先例；分段控件双入口
   *  （list-header + 命令面板 view.calendar）同信号源 OQ9；启动 prefsGet 拆包 recordViewStateSlice
   *  记录 → 重启装载持久视图态免重启——EARS 视图态持久化条款） */
  const { viewMode, dbSubView } = useViewState();

  /** 搜索结果按 id 反查笔记标题/类型 */
  const noteById = useMemo(() => {
    const map = new Map<string, Note>();
    for (const note of notes) map.set(note.meta.id, note);
    return map;
  }, [notes]);

  /**
   * 普通列表：类型/标签/高级过滤经同一纯函数收敛（设计 1.8.2——侧栏语义零变化：
   * filterNotesByAdvanced 的 matchesSidebar 即原内联 filterType/filterTag 判定的同构表达；
   * 无任何激活条件时早退同引用，memo 稳定性不变）。watcher 刷新 notes 新引用自动复滤。
   */
  const filtered = useMemo(
    () => filterNotesByAdvanced(notes, advFilter, { filterType, filterTag }),
    [notes, advFilter, filterType, filterTag]
  );

  /**
   * 列表排序（0.12.0 批次 5-1 C33，设计 1.4.3）：仅普通列表模式消费（搜索模式 = 得分序、
   * 回收站视图保持现状——两处分支不读本值零影响）；防御式缺省 'updated' 与默认档一致；
   * watcher 刷新 filtered 新引用自动重排（实时保持）。computeVisibleIds 零改动——
   * 排序不改变可见集合，批量「选中 ∩ 可见」口径不变。
   */
  const sortMode = useApp((s) => s.config?.list?.sort ?? 'updated');
  const sorted = useMemo(() => sortNotes(filtered, sortMode), [filtered, sortMode]);

  /**
   * 列表密度（0.13.0 批次 5-2 C50，设计 1.4.2）：四形态分支与加载态的 section 统一挂
   * data-density 属性驱动 CSS（.item-list[data-density=...] 覆盖块，全 var 引用）；
   * 防御式缺省 'standard' 与默认档一致（sortMode 同款写法）；watcher 刷新类驱动天然保持。
   */
  const density = useApp((s) => s.config?.list?.density ?? 'standard');

  /** 过滤激活态（空结果引导文案判定：「无符合过滤条件的结果」vs 既有空态文案） */
  const hasActiveFilters = !isFilterEmpty(advFilter) || filterType !== null || filterTag !== null;

  /**
   * 视图签名清理（设计 1.3（1）/UNCLEAR 2 裁定；0.18.0 批次 2 C85 增量分量——system-design §1.3
   * viewSignature 增项：+= viewMode + dbSubView（列表重建签名——防陈旧视图残留；C84/C85 共用一次增点））：
   * 签名 = viewTrash + viewTodos + viewMode + dbSubView + filterType + filterTag + (搜索态 ? searchQuery : '')；
   * 签名变化（切换回收站/待办/日历数据库视图 / 改过滤 / 进入退出搜索）即清空选择集。
   */
  const viewSignature = `${viewTrash}|${viewTodos}|${viewMode}|${dbSubView}|${filterType ?? ''}|${filterTag ?? ''}|${searchHits !== null ? searchQuery : ''}`;
  const prevSignature = useRef<string | null>(null);
  useEffect(() => {
    if (prevSignature.current !== null && prevSignature.current !== viewSignature) {
      clearBulkSelection();
    }
    prevSignature.current = viewSignature;
  }, [viewSignature]);

  /** 当前视图可见 id（全选范围与「已选 N 条」交集口径，与 BulkActionBar 共用 computeVisibleIds；
   *  待办视图 → []——批次 5-1 T10 防御分支；viewMode 防御分支接线——0.18.0 批 2 iter-2
   *  system-design §1.3/§2.4 共用增点，iter-1 偏差⑤顺延归位：calendar/database → []） */
  const visibleIds = useMemo(
    () => computeVisibleIds({ viewTrash, viewTodos, notes, trashNotes, filterType, filterTag, searchHits, viewMode }),
    [viewTrash, viewTodos, notes, trashNotes, filterType, filterTag, searchHits, viewMode]
  );
  const selectedSet = useMemo(() => new Set(bulkSelectedIds), [bulkSelectedIds]);

  /** 待办清单（批次 5-1 T10，设计 1.13.2）：全量提取（含已完成——0.13.0 批次 5-2 C51 起经
   *  groupTodosByCompletion 稳定分组消费，头部计数维持未完成口径零回归）；
   *  数据源 = 内存 notes 全量 body（零 IPC，C01 先例）；useMemo([notes]) 随 watcher 刷新自动重算
   *  （collectTodos 单条目缓存 O(1) 命中；勾选变化 = body 变化 → notes 新引用实时重算） */
  const allTodos = useMemo(() => collectTodos(notes), [notes]);
  /** 「显示已完成」会话态开关（0.13.0 批次 5-2 C51，设计 1.5；store.toggleShowCompletedTodos） */
  const showCompletedTodos = useApp((s) => s.showCompletedTodos);
  /** 稳定分组（OQ8 采纳）：未完成组前 + 已完成组后；组内保序（collectTodos 输出序——笔记序 + orderIndex） */
  const { pending: pendingTodos, done: doneTodos } = useMemo(() => groupTodosByCompletion(allTodos), [allTodos]);
  /** 空态口径（PRD 定稿）：未完成 = 0 且开启显示已完成且有完成项 → 展示完成项列表（不展示空态）；
   *  两者皆空 → 现状空态 */
  const todoListEmpty = pendingTodos.length === 0 && !(showCompletedTodos && doneTodos.length > 0);

  // ---- 悬浮预览接线（0.9.0 批次 2 C31，设计 1.7.3）----
  /** 触发白名单守卫：普通列表（含置顶组）与搜索模式触发；回收站/批量模式不触发（PRD 口径的代码表达） */
  const previewEnabled = !bulkMode && !viewTrash;
  /** 单计时器（ref）：行 onMouseEnter 起 HOVER_DELAY_MS 定时，到期写组件本地 state（预览卡不入全局 store——纯列表交互态） */
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [preview, setPreview] = useState<HoverPreviewData | null>(null);

  /** 清理计时器（清理四件套共用） */
  const clearHoverTimer = (): void => {
    if (hoverTimer.current !== null) {
      clearTimeout(hoverTimer.current);
      hoverTimer.current = null;
    }
  };

  /** 隐藏卡片 + 清计时器（行 leave / 行点击 / 列表滚动 / 守卫态变化共用） */
  const hidePreview = (): void => {
    clearHoverTimer();
    setPreview(null);
  };

  /**
   * 行悬停入口：HOVER_DELAY_MS 到期后以行 getBoundingClientRect() 计算 fixed 定位并写展示数据。
   * 定位（设计 1.7.2）：默认行右侧 +8px、top 对齐行顶并 clamp 进视口（上下留 8px）；
   * 右侧空间不足（320 + 16 px）翻转到行左侧（UNCLEAR-7：hover 瞬态可接受，pointer-events none 不阻断交互）。
   */
  const schedulePreview = (el: HTMLElement, build: () => Omit<HoverPreviewData, 'left' | 'top'>): void => {
    clearHoverTimer();
    setPreview(null);
    hoverTimer.current = setTimeout(() => {
      hoverTimer.current = null;
      const rect = el.getBoundingClientRect();
      let left = rect.right + PREVIEW_GAP;
      if (window.innerWidth - rect.right < PREVIEW_CARD_WIDTH + PREVIEW_GAP * 2) {
        left = rect.left - PREVIEW_CARD_WIDTH - PREVIEW_GAP; // 窄窗翻转
      }
      const top = Math.min(
        Math.max(rect.top, PREVIEW_VIEWPORT_MARGIN),
        Math.max(window.innerHeight - PREVIEW_EST_HEIGHT - PREVIEW_VIEWPORT_MARGIN, PREVIEW_VIEWPORT_MARGIN)
      );
      setPreview({ ...build(), left, top });
    }, HOVER_DELAY_MS);
  };

  /** 普通行展示数据：内存 Note 全量 body 提取纯文本摘要；link 类型拼 meta.url（零 IPC） */
  const notePreviewData = (note: Note): Omit<HoverPreviewData, 'left' | 'top'> => ({
    title: note.meta.title,
    type: note.meta.type,
    updatedAt: note.meta.updatedAt,
    summary: extractPreviewText(note.body),
    url: note.meta.type === 'link' ? note.meta.url : undefined
  });

  // 清理第四件套：守卫态变化（进入批量/回收站）与组件卸载——清计时器与卡片
  useEffect(() => {
    if (!previewEnabled) hidePreview();
    return () => {
      clearHoverTimer();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps —— previewEnabled 派生自 bulkMode/viewTrash， hidePreview 引用稳定语义
  }, [previewEnabled]);

  // ---- C120 虚拟滚动行窗口化（0.21.0 expert-team-21 iter-5；system-design §5.3 统一索引空间
  //      单窗口：普通分支 [置顶(0..P-1), 余量(P..P+R-1)] + 搜索分支 P=0 退化同谱；回收站/待办/
  //      日历/数据库/周评/复习分支零触范围裁定 DECISION-LOG L52；renderNoteRow 本体零改动——
  //      行内徽标面零碰撞 lock-badge 4 例前置条件 §6.3④；代码行增量 ≤50 行纪律承载）----
  /** 行高常量族三密度档映射（§5.4——CSS 结构估算面；rig 抽样实测标定义务 constants 段登记，
   *  实测数据落 ITERATION-NOTES 后回写常量注释） */
  const rowHeight = density === 'compact' ? VIRTUAL_ROW_HEIGHT_COMPACT : density === 'loose' ? VIRTUAL_ROW_HEIGHT_LOOSE : VIRTUAL_ROW_HEIGHT_STANDARD;
  /** 滚动容器 ref（.item-list overflow-y:auto 既有面——首屏视口测量 + 滚动事件 currentTarget 同面） */
  const listRef = useRef<HTMLElement | null>(null);
  /** 窗口滚动状态（组件局部 useState——§5.3 非信号源面；viewportHeight 初值 0 → layout effect
   *  测量校正先于 paint 首屏窗口精确面） */
  const [scrollState, setScrollState] = useState({ scrollTop: 0, viewportHeight: 0 });
  const scrollRafRef = useRef<number | null>(null);
  /** 复合 handler（§5.3 挂载叠加面——onScroll 恒挂载）：hidePreview 既有悬浮卡隐藏条件语义
   *  保留（previewEnabled 判定收进 handler 零语义变化）+ 窗口计算增量；rAF 节流单挂载单在途
   *  （scroll 事件风暴收敛帧率——pendingRef 先例族） */
  const handleListScroll = (e: UIEvent<HTMLElement>): void => {
    if (previewEnabled) hidePreview();
    if (scrollRafRef.current !== null) return;
    const el = e.currentTarget;
    scrollRafRef.current = requestAnimationFrame(() => {
      scrollRafRef.current = null;
      setScrollState({ scrollTop: el.scrollTop, viewportHeight: el.clientHeight });
    });
  };
  /** 首屏视口测量（useLayoutEffect 先于 paint 校正——首屏窗口精确面；同值零写守卫零循环面；
   *  window-resize 无滚动事件 staleness = 标定义务登记（overscan=5 缓冲吸收——renderer 零
   *  resize 监听约定现状 grep 核实，ResizeObserver 引入面越界零新建依赖红线） */
  useLayoutEffect(() => {
    const el = listRef.current;
    if (el !== null) setScrollState((s) => (s.viewportHeight === el.clientHeight ? s : { ...s, viewportHeight: el.clientHeight }));
  });
  /** rAF 清理（清理四件套同谱——卸载在途帧取消零泄漏） */
  useEffect(
    () => () => {
      if (scrollRafRef.current !== null) cancelAnimationFrame(scrollRafRef.current);
    },
    []
  );

  /** 行点击：批量模式切换勾选（不进阅读区）；普通模式进入阅读区（设计 1.12）；入口即隐藏预览卡（清理第二件套） */
  const rowClick = (id: string): void => {
    hidePreview();
    if (bulkMode) toggleBulkSelected(id);
    else void run(() => selectNote(id));
  };

  // ---- CR-09 列表键盘可达（expert-team-27 it1 v0.37.0）：listbox/option 语义 + 方向键遍历/
  // Enter/Space 打开/Home/End 首末；容器 tabIndex=0 承接焦点（W3C listbox 惯例——行 tabIndex=-1，
  // 事件自容器捕获）；scrollIntoView 仅键盘导航触发（keyboardNavRef 门控——外部选择变化零回归）；
  // 分支互斥序与渲染分支一致（viewTrash → viewTodos → 搜索 → 普通）；待办焦点 = 局部索引态
  // （todoFocusIndex——待办行非笔记实体无 selectedId 语义）；行高恒定/虚拟窗口化纪律零触碰 ----
  const keyboardNavRef = useRef(false);
  const [todoFocusIndex, setTodoFocusIndex] = useState(0);
  /** 当前分支行键列表 + 激活动词（Enter/Space 语义——与各行既有 onClick 同编排） */
  const keyboardBranch = (): { ids: string[]; activate: (key: string) => void } => {
    if (viewTrash) {
      const ids = trashNotes.map((n) => n.meta.id);
      return { ids, activate: (id) => rowClick(id) };
    }
    if (viewTodos) {
      const list = showCompletedTodos ? [...pendingTodos, ...doneTodos] : pendingTodos;
      const ids = list.map((t) => `${t.noteId}-${t.orderIndex}`);
      return {
        ids,
        activate: (key) => {
          const idx = ids.indexOf(key);
          if (idx < 0) return;
          hidePreview();
          void run(() => openNoteAndLocate(list[idx].noteId, list[idx].text));
        }
      };
    }
    if (searchHits !== null) {
      const hits = filterHitsByAdvanced(searchHits, noteById, advFilter, { filterType, filterTag });
      const ids = hits.map((h) => h.id);
      return {
        ids,
        activate: (id) => {
          hidePreview();
          if (bulkMode) toggleBulkSelected(id);
          else void run(() => openNoteAndLocate(id, searchQuery));
        }
      };
    }
    const ids = [...pinnedNotes, ...restNotes].map((n) => n.meta.id);
    return { ids, activate: (id) => rowClick(id) };
  };
  const listKeyDown = (e: KeyboardEvent<HTMLElement>): void => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', ' '].includes(e.key)) return;
    const { ids, activate } = keyboardBranch();
    if (ids.length === 0) return;
    // 当前焦点键：待办 = todoFocusIndex；其余 = selectedId（不在当前分支行集则 -1）
    let currentKey: string | null;
    if (viewTodos) {
      currentKey = ids[todoFocusIndex] ?? ids[0];
    } else {
      currentKey = selectedId !== null && ids.includes(selectedId) ? selectedId : null;
    }
    const cur = currentKey !== null ? ids.indexOf(currentKey) : -1;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      activate(cur >= 0 && currentKey !== null ? currentKey : ids[0]);
      return;
    }
    e.preventDefault();
    let next: number;
    if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = ids.length - 1;
    else if (cur < 0) next = e.key === 'ArrowDown' ? 0 : ids.length - 1;
    else next = Math.max(0, Math.min(ids.length - 1, cur + (e.key === 'ArrowDown' ? 1 : -1)));
    keyboardNavRef.current = true;
    if (viewTodos) setTodoFocusIndex(next);
    else void run(() => selectNote(ids[next]));
  };
  /** 键盘导航滚动接线（block:nearest——虚拟窗口 spacer 高度守恒下零跳动；仅键盘触发门控） */
  useEffect(() => {
    if (!keyboardNavRef.current) return;
    keyboardNavRef.current = false;
    let key: string | null = selectedId;
    if (viewTodos) {
      const list = showCompletedTodos ? [...pendingTodos, ...doneTodos] : pendingTodos;
      const todo = list[todoFocusIndex];
      key = todo !== undefined ? `${todo.noteId}-${todo.orderIndex}` : null;
    }
    if (key === null) return;
    const el = listRef.current?.querySelector(`[data-kb-row="${CSS.escape(key)}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [selectedId, todoFocusIndex]);

  /** 普通列表行渲染（置顶组与普通组共用；行标记与批量复选框沿用现有 list-item 结构）；
   *  C92 摘要数据源链（0.17.0 批次 1——DESIGN §5.3 优先表：手动 summary → 自动摘录 +
   *  「自动生成」标注微标 → 缺失回落既有正文切片（窗口期零回归）→ 降级 snippet 隐藏
   *  附录 C-3）；.list-item-snippet 既有行零结构改动（2 行 clamp/caption/text-dim 既有
   *  配方；compact 密度档隐藏既有规则零改动——微标随之隐藏 §5.1 密度联动）；
   *  回收站/搜索行表面零触碰（搜索行 = 命中片段既有形态）；todo 框 U+2611/U+2610 字符形
   *  批 2 iter-1g 已迁移 Icon check-square/square（C-20 裁定落地——落点在待办视图分支） */
  const renderNoteRow = (note: Note, pinned: boolean): JSX.Element => {
    const summaryDisplay = resolveSummaryDisplay(note.meta.summary, summaryState.autoSummaries[note.meta.id]);
    return (
      <div
        key={note.meta.id}
        className={`list-item${selectedId === note.meta.id ? ' active' : ''}`}
        /* CR-09 listbox/option 语义 + 键盘行标（expert-team-27 it1——容器承接焦点行 tabIndex=-1） */
        role="option"
        aria-selected={selectedId === note.meta.id}
        tabIndex={-1}
        data-kb-row={note.meta.id}
        onClick={() => rowClick(note.meta.id)}
        /* 悬浮预览白名单接线：previewEnabled 时挂 hover 处理器（回收站分支完全不挂） */
        onMouseEnter={previewEnabled ? (e) => schedulePreview(e.currentTarget, () => notePreviewData(note)) : undefined}
        onMouseLeave={previewEnabled ? hidePreview : undefined}
      >
        <div className="list-item-title">
          {bulkMode && <BulkRowCheck checked={selectedSet.has(note.meta.id)} id={note.meta.id} />}
          {/* 笔记色点（0.35.0 expert-team-25 it5——tag-color-dot 族类复用零新 CSS；行高恒定纪律
              v0.30.7 口径：行内 8px 点零行高扰动；title 披露「笔记颜色：X」（design §4 verbatim） */}
          {noteColors[note.meta.id] && (
            <span className={`tag-color-dot tag-color-${noteColors[note.meta.id]}`} title={`笔记颜色：${NOTE_COLOR_LABELS[noteColors[note.meta.id]] ?? noteColors[note.meta.id]}`} />
          )}
          {/* C110 批 1 站点 C1（置顶行标随行迁移，附录 C-1 批准）：Icon star 16px 行内档
              （原 U+2605 字符形退役）；title="已置顶" 提示基线不弱化；color var(--accent) 不变 */}
          {pinned && <span className="pin-star" title="已置顶"><Icon name="star" size="sm" /></span>}
          <span className={`badge badge-${note.meta.type}`}>{TYPE_LABEL[note.meta.type]}</span>
          {isNoteLocked(locks, note.meta.id) && <span className="badge badge-lock">已锁定</span>}
          {/* 已加密徽标（0.21.0 expert-team-21 iter-1 C106——system-design §1.5 落位四点①：badge-lock
              邻位链尾（类型 → 锁 → enc 链序）；badge-enc 独立结构类名——「接入点数=3」钉零触碰面；
              Note.encrypted 运行时派生零新 IPC + title 全披露面） */}
          {note.encrypted && <span className="badge badge-enc" title="已加密 · 已排除出思源同步 · 密文对外部工具与 MCP 不可读">已加密</span>}
          <span className="list-item-title-text">{note.meta.title}</span>
        </div>
        {/* C92 摘要行（降级形态隐藏 = 扫描面零噪音——「无摘要即无 snippet 行」既有行为零回归 C-3） */}
        {summaryDisplay.kind !== 'degraded' && (
          <div className="list-item-snippet">
            {summaryDisplay.kind === 'none'
              ? note.body.slice(0, 60).replace(/\s+/g, ' ') // 缺失回落 = 既有二支（§5.3 表序 3 窗口期行为）
              : summaryDisplay.text}
          </div>
        )}
        <div className="list-item-meta">
          {/* C92 标注微标（行首——标签 chips 之前；§5.1 三理由落位：snippet 2 行 clamp 行内
              后缀被裁切/新增独立行违反密度纪律/meta 行零结构改动）：仅自动来源渲染
              （手动摘要 = 用户内容无需机器披露标注 §5.4）；组头弱化四 token 配方
              （micro/600/text-faint/0.08em——禁 badge 化禁图标化禁加粗 §5.3）；
              nowrap 窄窗防御（§5.9 微标短文本无逐字竖排风险）；compact 档随 snippet 同隐藏 */}
          {summaryDisplay.kind === 'auto' && (
            <span className="summary-auto-tag">{SUMMARY_AUTO_LABEL}</span>
          )}
          {note.meta.tags.map((tag) => (
            <span key={tag} className="tag-chip" onClick={(e) => { e.stopPropagation(); store.set({ filterTag: tag }); }}>
              {tag}
            </span>
          ))}
          <span className="list-item-time">{note.meta.updatedAt.slice(0, 16).replace('T', ' ')}</span>
        </div>
      </div>
    );
  };

  const sectionClass = `item-list${barVisible ? ' bulk-active' : ''}`;

  if (!ready) {
    return (
      <section className="item-list" data-density={density}>
        <LoadingState className="list-empty" variant="list" rows={4} label="加载中…" />
      </section>
    );
  }

  // ---- 回收站视图 ----（优先于搜索/普通列表）
  if (viewTrash) {
    return (
      <section ref={listRef} className={sectionClass} data-density={density} role="listbox" aria-label="回收站列表" tabIndex={0} onKeyDown={listKeyDown}>
        <div className="list-header list-header-bulk">
          <span>回收站 · {trashNotes.length} 条</span>
          <span className="bulk-header-extra">
            <button className="btn btn-sm btn-danger" disabled={running} onClick={() => void run(emptyTrashWithConfirm)}>
              清空回收站…
            </button>
            <BulkHeaderControls visibleIds={visibleIds} />
          </span>
        </div>
        {trashNotes.length === 0 && (
          <EmptyState className="list-empty" iconNode={<Icon name="trash" size="lg" />} title="回收站是空的" description="删除的笔记会移入这里，可随时恢复" />
        )}
        {trashNotes.map((note) => (
          <div key={note.meta.id} className="list-item" role="option" aria-selected={selectedId === note.meta.id} tabIndex={-1} data-kb-row={note.meta.id} onClick={() => rowClick(note.meta.id)}>
            <div className="list-item-title">
              {bulkMode && <BulkRowCheck checked={selectedSet.has(note.meta.id)} id={note.meta.id} />}
              <span className={`badge badge-${note.meta.type}`}>{TYPE_LABEL[note.meta.type]}</span>
              {isNoteLocked(locks, note.meta.id) && <span className="badge badge-lock">已锁定</span>}
              {/* 已加密徽标（同上四点②：回收站加密笔记面诚实披露——badge-lock 邻位链尾） */}
              {note.encrypted && <span className="badge badge-enc" title="已加密 · 已排除出思源同步 · 密文对外部工具与 MCP 不可读">已加密</span>}
              <span className="list-item-title-text">{note.meta.title}</span>
            </div>
            <div className="list-item-snippet">{note.meta.summary ?? note.body.slice(0, 60).replace(/\s+/g, ' ')}</div>
            <div className="list-item-meta">
              <span className="list-item-time">{note.meta.updatedAt.slice(0, 16).replace('T', ' ')}</span>
              {/* 批量模式下隐藏单条还原按钮（避免与「还原所选」语义重叠，UNCLEAR 9 裁定） */}
              {!bulkMode && (
                <button
                  className="btn btn-restore"
                  onClick={(e) => { e.stopPropagation(); void run(() => restoreFromTrash(note.meta.id)); }}
                >
                  还原
                </button>
              )}
            </div>
          </div>
        ))}
      </section>
    );
  }

  // ---- 待办视图（0.12.0 批次 5-1 T10，设计 1.13.2）----（优先级 viewTrash → viewTodos → 搜索 → 普通；
  // 与搜索互斥——doSearch 已退出待办视图，顺序防御性排列；待办行非笔记实体：不渲染 BulkHeaderControls）
  if (viewTodos) {
    /** 渲染序列（C51）：未完成组前 + 已完成组后（开启「显示已完成」时）；组内保序；
     *  行点击同走 openNoteAndLocate（完成项同口径）；已完成行 = check-square 图标（原 U+2611
     *  字符形退役——批 2 iter-1g 迁移）+ 删除线弱化色（.todo-done） */
    const renderedTodos = showCompletedTodos ? [...pendingTodos, ...doneTodos] : pendingTodos;
    return (
      <section ref={listRef} className={sectionClass} data-density={density} role="listbox" aria-label="待办列表" tabIndex={0} onKeyDown={listKeyDown}>
        <div className="list-header list-header-bulk">
          <span>待办 · {pendingTodos.length} 项</span>
          <label className="todo-done-toggle">
            <input
              type="checkbox"
              checked={showCompletedTodos}
              onChange={() => toggleShowCompletedTodos()}
            />
            显示已完成
          </label>
        </div>
        {todoListEmpty && (
          <EmptyState className="list-empty" iconNode={<Icon name="clipboard-list" size="lg" />} title="暂无待办" description="笔记中未完成的清单事项会汇总在这里" />
        )}
        {renderedTodos.map((todo, todoIdx) => {
          const note = noteById.get(todo.noteId);
          return (
            <div
              key={`${todo.noteId}-${todo.orderIndex}`}
              className={`list-item${todo.checked ? ' todo-done' : ''}`}
              /* CR-09 listbox/option 语义（expert-team-27 it1——待办焦点 = todoFocusIndex 局部态） */
              role="option"
              aria-selected={todoIdx === todoFocusIndex}
              tabIndex={-1}
              data-kb-row={`${todo.noteId}-${todo.orderIndex}`}
              /* 行点击 → 打开来源笔记并定位到该项文本（复用 T05/T06 定位机制；歧义定位首个匹配口径；
                 已完成项同走定位——C51 同口径） */
              onClick={() => {
                hidePreview();
                void run(() => openNoteAndLocate(todo.noteId, todo.text));
              }}
            >
              <div className="list-item-title todo-row-title">
                {/* C110 批 2 治理站点（C-20 裁定落地）：待办框 Icon check-square/square 16px sm 档
                    （原 U+2611/U+2610 字符形退役；.todo-check 行标位与 pin-star 16px 同档先例；
                    aria-hidden 装饰面不变） */}
                <span className="todo-check" aria-hidden="true"><Icon name={todo.checked ? 'check-square' : 'square'} size="sm" /></span>
                {todo.text}
              </div>
              <div className="list-item-meta">
                {note !== undefined && (
                  <>
                    <span className={`badge badge-${note.meta.type}`}>{TYPE_LABEL[note.meta.type]}</span>
                    {isNoteLocked(locks, note.meta.id) && <span className="badge badge-lock">已锁定</span>}
                    {/* 已加密徽标（同上四点③：待办行 note 邻位——badge-lock 邻位链尾） */}
                    {note.encrypted && <span className="badge badge-enc" title="已加密 · 已排除出思源同步 · 密文对外部工具与 MCP 不可读">已加密</span>}
                  </>
                )}
                <span className="todo-source">{note?.meta.title ?? todo.noteId}</span>
              </div>
            </div>
          );
        })}
      </section>
    );
  }

  // ---- 搜索模式 ----
  if (searchHits !== null) {
    /**
     * 组合过滤（0.10.0 批次 3 C28，设计 1.8.1）：陈旧命中剔除 + 高级过滤 + 侧栏交集
     * （UNCLEAR-10 行为增量：现状搜索模式未叠加侧栏过滤，按 PRD「∩ 既有侧栏过滤」叠加）；
     * snippet 保留（命中行渲染复用既有形态）。computeVisibleIds 零改动（UNCLEAR-6）。
     */
    const allHits = filterHitsByAdvanced(searchHits, noteById, advFilter, { filterType, filterTag });
    // C120 搜索分支窗口化（§5.3——P=0 退化单组同谱面：computeWindow 原始 pad 透传；渲染名
    // visibleHits 保持 = item-list-search.test :27 字面量钉锚点字节稳定面（受控更新①优先落位
    // ——§6.1「锚点字面量更新」受控面由本接线方式吸收零执行）；header 计数/空态判定 = allHits
    // 全量口径（窗口化为渲染优化非数据过滤——「N 条命中」语义零变化）
    const hitWin = computeWindow({ scrollTop: scrollState.scrollTop, viewportHeight: scrollState.viewportHeight, rowHeight, itemCount: allHits.length });
    const visibleHits = allHits.slice(hitWin.start, hitWin.end);
    /* C76 截断披露（0.16.0 批次 5 T02，设计 D2）：原始命中数口径（索引层截断面——非高级过滤后
       计数，UNCLEAR-2 登记）；纯操作符路径/空态/<50/非搜索模式零提示（纯函数单一来源判定） */
    const truncationNotice = buildTruncationNotice(searchHits.length, searchQuery);
    return (
      <section ref={listRef} className={sectionClass} data-density={density} onScroll={handleListScroll} role="listbox" aria-label={`搜索结果「${searchQuery}」`} tabIndex={0} onKeyDown={listKeyDown}>
        <div className="list-header list-header-bulk">
          <span>搜索「{searchQuery}」 · {allHits.length} 条命中</span>
          <BulkHeaderControls visibleIds={visibleIds} />
        </div>
        {truncationNotice !== null && (
          <div className="form-hint search-trunc-hint">{truncationNotice}</div>
        )}
        {allHits.length === 0 && (
          hasActiveFilters ? filterNoResults() : (
            <EmptyState
              className="list-empty"
              iconNode={<Icon name="search" size="lg" />}
              title="未找到匹配的笔记"
              description="换个关键词试试，或清除搜索后浏览全部"
              actions={
                /* 【清除搜索】沿用既有 Esc 清空语义动作（shortcut-table search 层同款 set） */
                <button className="btn" onClick={() => store.set({ searchHits: null, searchQuery: '' })}>
                  清除搜索
                </button>
              }
            />
          )
        )}
        {/* C120 窗口行面 spacer（§5.3 DOM 序纪律：header → 提示行 → padTop spacer → slice 行 →
            padBottom spacer——提示行落点语义零变化；inline style 结构值面 C-20 豁免口径——
            width/height 族非 tokens.test ④治理面；零新 CSS 类零新规则） */}
        <div style={{ height: hitWin.padTop }} aria-hidden="true" />
        {visibleHits.map((hit: SearchHit) => {
          const note = noteById.get(hit.id);
          return (
            <div
              key={hit.id}
              className={`list-item${selectedId === hit.id ? ' active' : ''}`}
              /* CR-09 listbox/option 语义 + 键盘行标（expert-team-27 it1） */
              role="option"
              aria-selected={selectedId === hit.id}
              tabIndex={-1}
              data-kb-row={hit.id}
              /* 批次 5-1 T06（C38）：搜索命中行点击改走定位入口——打开后自动定位首个正文命中
                 并高亮（口径与 C37 一致）；批量勾选优先级与预览卡清理语义不变（rowClick 同款编排） */
              onClick={() => {
                hidePreview();
                if (bulkMode) toggleBulkSelected(hit.id);
                else void run(() => openNoteAndLocate(hit.id, searchQuery));
              }}
              /* 悬浮预览接线：数据源 = noteById 内存全量 body；陈旧命中降级（UNCLEAR-11） */
              onMouseEnter={previewEnabled ? (e) => schedulePreview(e.currentTarget, () => {
                if (note === undefined) return { title: hit.id, summary: extractPreviewText(hit.snippet) };
                return notePreviewData(note);
              }) : undefined}
              onMouseLeave={previewEnabled ? hidePreview : undefined}
            >
              <div className="list-item-title">
                {bulkMode && <BulkRowCheck checked={selectedSet.has(hit.id)} id={hit.id} />}
                <Highlighted text={note?.meta.title ?? hit.id} query={searchQuery} />
              </div>
              {/* C-17 snippet 去记号（批 3 iter-3g 治理搭载 system-design §6.2——搜索命中行 raw snippet
                 记号泄漏面显示前剥离；索引层零触碰 = buildSnippet 不变/MCP snippet 输出零变化；
                 悬浮预览回落路径 extractPreviewText 已含全清洗管线——零改动口径登记） */}
              <div className="list-item-snippet">
                <Highlighted text={stripSnippetMarks(hit.snippet)} query={searchQuery} />
              </div>
            </div>
          );
        })}
        {/* C120 底部 spacer（窗口行面尾——总高容器高度守恒恒等承接 virtual-list §1.2） */}
        <div style={{ height: hitWin.padBottom }} aria-hidden="true" />
        {preview !== null && <HoverPreviewCard data={preview} />}
      </section>
    );
  }

  // ---- 日历视图（0.18.0 批次 2 C85，DESIGN §1.2/§1.4；system-design §1.3 搜索态语义：searchHits
  // 优先于 viewMode——本分支落搜索分支之后，清除搜索后背景视图恢复 viewMode 持久值；互斥收敛 =
  // setViewMode 编排单点 store.set({viewTrash:false,viewTodos:false})——覆盖层链序回收站→待办→搜索→日历→普通）----
  //（「数据库」段功能 iter-2 C84 已落地——见下次分支 DatabaseView；日历面零批量/零排序控件 §1.7 零新交互面）
  if (viewMode === 'calendar') {
    return (
      <section className={sectionClass} data-density={density}>
        <div className="list-header list-header-bulk">
          <ViewModeSwitch />
          <span>共 {filtered.length} 条</span>
        </div>
        <CalendarView notes={filtered} />
      </section>
    );
  }

  // ---- 数据库视图（0.18.0 批 2 C84，DESIGN §2.1-§2.9 / system-design §2.1-§2.5）----（排序控件与
  // 批量管理隐藏 §2.4——投影面 = 扫描面零批量扩展；覆盖层优先链 §0.2 日历分支同款：searchHits 优先，
  // 清除搜索后背景视图恢复 viewMode 持久值；分支体外提 DatabaseView.tsx（坑 #12；DbSubViewSwitch
  // 二级分段控件同文件导出——ViewModeSwitch 落位纪律同族 iter-1 偏差⑩先例）；过滤空结果引导
  // filterNoResults 与列表空态同源（普通分支同款 hasActiveFilters 判定）；computeVisibleIds
  // viewMode 防御分支接线见上方 visibleIds 增点——iter-1 偏差⑤顺延归位）----
  if (viewMode === 'database') {
    return (
      <section className={sectionClass} data-density={density}>
        <div className="list-header list-header-bulk">
          <ViewModeSwitch />
          <DbSubViewSwitch />
          <span>共 {filtered.length} 条</span>
        </div>
        {filtered.length === 0 && hasActiveFilters ? filterNoResults() : <DatabaseView notes={filtered} />}
      </section>
    );
  }

  // ---- 周度回顾视图（iter-2 C101——分支体外提 WeeklyView.tsx：DatabaseView 外提先例同族
  //      （坑 #12 纪律——DbSubViewSwitch 同文件导出 = ViewModeSwitch 落位纪律同族））----
  // header = ViewModeSwitch 单控件（「共 N 条」/排序/批量零渲染——周面零列表语义；§2.2 单行承载算式
  // weekly 分支 header 单控件 < 列表列内容宽）；空态由 WeeklyView 自承（四计数全零 = EmptyState 词族）----
  if (viewMode === 'weekly') {
    return (
      <section className={sectionClass} data-density={density}>
        <div className="list-header">
          <ViewModeSwitch />
        </div>
        <WeeklyView notes={filtered} />
      </section>
    );
  }

  // ---- 复习视图（iter-3 C105——分支体外提 ReviewView.tsx：weekly/DatabaseView 外提先例同族
  //      （坑 #12 纪律））---- header = ViewModeSwitch 单控件（同 weekly 分支形态——复习面零列表语义；
  //  会话面 header/进度/退出由 ReviewView 自承 §4.2 表面头）；队列空态/错误态/终态面全部由
  //  ReviewView 自承（R11 单面收敛——分支体零判别代码 §3.6）----
  if (viewMode === 'review') {
    return (
      <section className={sectionClass} data-density={density}>
        <div className="list-header">
          <ViewModeSwitch />
        </div>
        <ReviewView />
      </section>
    );
  }

  // ---- 图谱视图（expert-team-25 it1 v0.31.0——research Cand-1；分支体外提 GraphView.tsx：
  //      WeeklyView/ReviewView 外提先例同族（坑 #12 纪律））---- header = ViewModeSwitch 单控件
  // （图谱面零列表语义——weekly/review 分支形态同族）；节点/连接计数披露 = GraphView 内部
  // .graph-count 浮层——ItemList 增量 ≤50 行纪律承载（分支 + import 两增量）；
  // computeVisibleIds viewMode !== 'list' → [] 泛化分支自动覆盖（批量防御零新逻辑）----
  if (viewMode === 'graph') {
    return (
      <section className={sectionClass} data-density={density}>
        <div className="list-header">
          <ViewModeSwitch />
        </div>
        <GraphView notes={filtered} />
      </section>
    );
  }

  // ---- 普通列表 ----
  // 置顶分组显示条件（OQ7）：仅普通列表模式（非回收站、非搜索、无类型/标签过滤）且存在置顶；
  // 任何过滤/搜索/回收站视图下隐藏，列表回既有行为。computeVisibleIds 零改动：
  // 普通无过滤模式下可见 id = 全部笔记 id，置顶组 id ⊂ 可见 id，批量「选中 ∩ 可见」口径不变。
  const showPins =
    !viewTrash && searchHits === null && filterType === null && filterTag === null && pinnedIds.length > 0;
  const pinnedSet = new Set(pinnedIds);
  // 置顶分组（OQ7 规则）在所选排序结果上 filter：置顶组恒显顶部、组内按所选字段排序（C33 设计 1.4.3）
  const pinnedNotes = showPins ? sorted.filter((n) => pinnedSet.has(n.meta.id)) : [];
  const restNotes = pinnedNotes.length > 0 ? sorted.filter((n) => !pinnedSet.has(n.meta.id)) : sorted;
  // C120 窗口计算（统一索引空间单窗口——§5.3；computeWindow 纯核心零改动消费 + layoutRowWindow
  // 编排映射）：置顶组恒顶偏移面由 H_TITLE 常量承载（rig 实测标定义务 constants 段登记——估算值
  // 仅参考实测为准）；小库截断/空库/底部钳制零越界防御承接 virtual-list §1.2 边界防御面
  const rowWin = computeWindow({ scrollTop: scrollState.scrollTop, viewportHeight: scrollState.viewportHeight, rowHeight, itemCount: pinnedNotes.length + restNotes.length });
  const rowLayout = layoutRowWindow(rowWin, pinnedNotes.length, VIRTUAL_PIN_TITLE_HEIGHT);

  return (
    <section ref={listRef} className={sectionClass} data-density={density} onScroll={handleListScroll} role="listbox" aria-label="笔记列表" tabIndex={0} onKeyDown={listKeyDown}>
      <div className="list-header list-header-bulk">
        {/* 视图分段控件（0.18.0 批次 2 C85——DESIGN §1.1 入口 = list-header 分段控件；三段列表/日历/
            数据库；数据库段功能 iter-2 C84 已落地——viewMode==='database' 分支 DatabaseView 承载） */}
        <ViewModeSwitch />
        <span>共 {filtered.length} 条</span>
        {/* 排序控件（C33，OQ3 裁定：头部直达）：仅普通列表模式渲染；变更即存即效免重启 */}
        <span className="list-header-sort">
          <label className="list-sort-label" htmlFor="list-sort-select">排序:</label>
          <select
            id="list-sort-select"
            className="list-sort-select"
            value={sortMode}
            onChange={(e) => {
              const mode = e.target.value as ListSortMode;
              void run(async () => { await setListSort(mode); });
            }}
          >
            <option value="updated">更新时间</option>
            <option value="created">创建时间</option>
            <option value="title">标题</option>
          </select>
        </span>
        <BulkHeaderControls visibleIds={visibleIds} />
      </div>
      {filtered.length === 0 && (
        hasActiveFilters
          ? filterNoResults()
          : (
            <EmptyState
              className="list-empty"
              iconNode={<Icon name="file-text" size="lg" />}
              title="知识库还是空的"
              description="新建第一条笔记，或导入已有的 Markdown 文件"
              actions={
                <>
                  <button className="btn" onClick={() => void run(async () => { await createBlankNote(); })}>
                    新建笔记
                  </button>
                  <button className="btn" onClick={() => openImportDialog()}>
                    导入 Markdown
                  </button>
                </>
              }
            />
          )
      )}
      {/* C120 行窗口化渲染面（§5.3）：padTop spacer（置顶标题行常量偏移吸收）→ 标题行（start=0
          && P>0 窗内面——start>0 时经 padTop 偏移零跳动）→ 两组 slice（统一索引回映——
          renderNoteRow 零改动行内徽标面零碰撞 §6.3④）→ padBottom spacer（零绝对定位 spacer
          纪律——总高容器高度守恒恒等承接 virtual-list §1.2） */}
      <div style={{ height: rowLayout.padTop }} aria-hidden="true" />
      {rowLayout.showPinTitle && <div className="pin-section-title">置顶</div>}
      {pinnedNotes.slice(rowLayout.pinnedRange[0], rowLayout.pinnedRange[1]).map((note) => renderNoteRow(note, true))}
      {restNotes.slice(rowLayout.restRange[0], rowLayout.restRange[1]).map((note) => renderNoteRow(note, false))}
      <div style={{ height: rowLayout.padBottom }} aria-hidden="true" />
      {preview !== null && <HoverPreviewCard data={preview} />}
    </section>
  );
}