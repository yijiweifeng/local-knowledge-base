/**
 * 顶部搜索栏：输入防抖 300ms 后触发全文检索；清空则回到普通列表模式。
 * 高级过滤（0.10.0 批次 3 C28，设计 1.8.2）：输入行尾「过滤」按钮（Icon chevron-down——原 U+25BE 字符形批 2 iter-1g 迁移；激活态主色）+
 * 激活 chip 行（条件文本 + 单独移除按钮 Icon x——原 U+00D7 字符形 expert-team-23 iter-1 迁移退役 + 清除全部，仅非空时渲染）+ FilterPanel
 * 内联下挂浮层（绝对定位搜索栏下方、非模态、z-index 45 族；Esc 与按钮再点关闭）。
 * 最近搜索（0.13.0 批次 5-2 C47，设计 1.8.2）：搜索执行即记录（doSearch 防抖时机同源，
 * recordQuery fire-and-forget）；聚焦且查询为空且有历史 → 「最近搜索」下拉卡片
 * （点击/U+2191/U+2193+Enter 重搜走 doSearch 既有路径；「清除记录」无确认框 + 状态栏定稿文案）；
 * 局部会话态——非模态下拉不入 overlayOpen/closeTopLayer（inNoteFind 先例 + PRD 明示）；
 * 输入框内 Esc 组件级：下拉开着先关下拉 consume，否则既有清空行为零回归。
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { kb } from '../api/kb';
import { formatCombo } from '../lib/shortcuts';
import { activeFilterChips } from '../lib/advanced-filter';
import { buildOperatorHits, filterHitsBySyntax, parseSearchSyntax } from '../../shared/search-syntax';
import { clearAdvFilter, removeFilterChip, run, store, toggleAdvancedFilterPanel, useApp } from '../state/store';
import { FilterPanel } from './FilterPanel';
import { Icon } from './Icon';

/** 防抖间隔（毫秒） */
const DEBOUNCE_MS = 300;

/** 快捷键提示文案按平台区分（⌘ / Ctrl） */
const IS_MAC = /mac|iphone|ipad/i.test(navigator.userAgent);

/** 失焦延迟关闭时长（毫秒）：下拉项点击/清除先于关闭消费（HoverPreviewCard 计时手法同款） */
const BLUR_CLOSE_DELAY_MS = 150;

export function SearchBar(): JSX.Element {
  const searchHits = useApp((s) => s.searchHits);
  const searchFocusTick = useApp((s) => s.searchFocusTick);
  const advFilter = useApp((s) => s.advFilter);
  const advancedFilterOpen = useApp((s) => s.advancedFilterOpen);
  /** 最近搜索词（0.13.0 C47：prefs queries 切片——refreshNotes 联动 + recordQuery 回包搭车） */
  const recentQueries = useApp((s) => s.recentQueries);
  const [input, setInput] = useState('');
  const timerRef = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // ---- 最近搜索下拉（局部会话态：非模态不入 overlayOpen/closeTopLayer——PRD 明示）----
  /** 下拉开关（聚焦开启；失焦延迟关闭——HoverPreviewCard 计时手法同款） */
  const [recentOpen, setRecentOpen] = useState(false);
  /** U+2191/U+2193 高亮索引（-1 = 无高亮；Enter 消费） */
  const [recentIndex, setRecentIndex] = useState(-1);
  const blurTimerRef = useRef<number | null>(null);

  /** 激活条件 chip 描述（activeFilterChips 纯函数单一来源；仅非空时渲染 chip 行） */
  const chips = activeFilterChips(advFilter);

  // 全局快捷键 search.focus（注册表统一派发）→ store 计数字段触达：tick>0 且变化时聚焦并全选。
  // 首渲染 tick=0 不触发；输入框内 Esc 清空为组件级行为（先于 window 分层处理器，天然幂等）。
  useEffect(() => {
    if (searchFocusTick <= 0) return;
    inputRef.current?.focus();
    inputRef.current?.select();
  }, [searchFocusTick]);

  // 外部清空（如切换过滤器）时同步输入框
  useEffect(() => {
    if (searchHits === null && input.length > 0) {
      setInput('');
    }
    // 仅在退出搜索模式时重置，避免打字过程中被覆盖
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchHits]);

  const doSearch = useCallback((q: string): void => {
    const trimmed = q.trim();
    if (trimmed.length === 0) {
      store.set({ searchHits: null, searchQuery: '' });
      return;
    }
    // C53 操作符编排（0.14.0 批次 3 T07，设计 1.10/D1 增量分支）：解析纯函数单一来源
    // shared/search-syntax → 无操作符且无空标志 → 现状 kb.search(trimmed) 直通（字节级零回归
    // 主断言——recordQuery/退出重置全语义零改动）；有操作符 → 三路径（token 路径索引+内存后置
    // 过滤 / 纯操作符路径全量过滤 updatedAt 倒序 / 空值空集短路不发索引请求）
    const ast = parseSearchSyntax(trimmed);
    // C64 排除语法增量（0.15.0 批次 4 T04，D2 第一次增量——与 C65 同点错峰）：
    // 纯排除查询（`-foo` 无 textTokens）→ 纯操作符路径 buildOperatorHits（全活跃减法）
    // C65 任务操作符增量（0.15.0 批次 4 T05，第二次增量——同点两次已齐）：纯任务查询同族
    const hasOps =
      ast.tags.length > 0 || ast.types.length > 0 || ast.phrases.length > 0 || ast.emptyTag || ast.emptyType ||
      ast.excludes.length > 0 || ast.excludedTags.length > 0 || ast.emptyExclude ||
      ast.tasks.length > 0 || ast.emptyTask;
    if (!hasOps) {
      void run(async () => {
        const hits = await kb.search(trimmed);
        // 检索针对活跃笔记：回收站视图内发起搜索即切回笔记列表；待办视图同规则退出
        //（批次 5-1 T10 互斥扩展——与 viewTrash 退出规则完全对称）；
        // locateIntent 清除（批次 5-1 T06，C38 newSearch 时机——OQ9：高亮持续至发起新搜索为止）
        store.set({ searchHits: hits, searchQuery: trimmed, viewTrash: false, viewTodos: false, locateIntent: null, showCompletedTodos: false }); // 末项为 C51 退出点重置
      });
    } else {
      void run(async () => {
        const emptyResult = ast.emptyTag || ast.emptyType || ast.emptyExclude || ast.emptyTask;
        const hits = emptyResult
          ? [] // 空值/非法 type → 空候选集诚实（零结果现状空态——不发索引请求）
          : ast.textTokens.length > 0
            ? filterHitsBySyntax(await kb.search(ast.textTokens.join(' ')), store.getSnapshot().notes, ast)
            : buildOperatorHits(store.getSnapshot().notes, ast);
        // searchQuery 派生口径（D1/UNCLEAR-2）：混合查询 = token 串（snippet <mark> 高亮对齐
        // 索引词 + openNoteAndLocate 定位可用 + C48 命中预览 body 词一致）；纯操作符 = 原串
        //（头部「搜索「tag:报销」」展示最诚实；定位零命中自然降级普通打开）；退出重置全语义同款
        store.set({
          searchHits: hits,
          searchQuery: ast.textTokens.length > 0 ? ast.textTokens.join(' ') : trimmed,
          viewTrash: false, viewTodos: false, locateIntent: null, showCompletedTodos: false
        });
      });
    }
    // 搜索历史（0.13.0 批次 5-2 C47）：写入时机 = doSearch 防抖执行同源（300ms 静默即一次
    // 搜索执行即一次记录；空查询提前 return 不写入）；fire-and-forget——recordRecent 静默
    // 先例同款，失败不打扰搜索主流程；重搜同词经 pushQuery 去重置顶天然幂等。
    // C53 联动：recordQuery 照旧记录**原始查询串**（操作符串入历史——重搜经 C61 回填下拉
    // 回放全语义；C47 链路零改动）
    void kb.recordQuery(trimmed)
      .then((data) => store.set({ recentQueries: data.queries }))
      .catch(() => undefined);
  }, []);

  /** 「清除记录」：直接清空 + 状态栏定稿文案（无确认框——克制）；下拉随空条件渲染天然收起 */
  const clearRecent = useCallback((): void => {
    void run(async () => {
      await kb.clearQueries();
      store.set({
        recentQueries: [],
        statusMessage: { kind: 'info', text: '已清除搜索记录' }
      });
    });
  }, []);

  /**
   * 历史单项删除（0.14.0 批次 3 C61，设计 1.4.2）：U+2715 关闭按钮（批 2 iter-1g 迁 Icon x）与 Delete 键共用通道——
   * 无确认框无状态栏提示（视觉消失即反馈，OQ9② 批准口径——与「清除记录」有提示口径区隔）；
   * recentIndex 收敛：删高亮项后回退（删末项回退到前一项；全删回 -1），删非高亮项高亮索引左移。
   */
  const removeRecent = useCallback((q: string, index: number): void => {
    void run(async () => {
      const data = await kb.removeQuery(q);
      store.set({ recentQueries: data.queries });
      setRecentIndex((prev) => {
        if (prev < 0) return -1;
        if (prev === index) {
          return data.queries.length === 0 ? -1 : Math.min(index, data.queries.length - 1);
        }
        return prev > index ? prev - 1 : prev; // 高亮项在删除项之后 → 左移
      });
    });
  }, []);

  /** 下拉项点击/Enter 选中：先回填输入框（0.14.0 批次 3 C61 观察项修复——受控值一步增量，
   *  回填词 = 历史项原文）再走 doSearch 既有路径（搜索模式/高亮/历史去重置顶全语义零改动）+ 关下拉清高亮 */
  const research = useCallback((q: string): void => {
    setInput(q);
    setRecentOpen(false);
    setRecentIndex(-1);
    doSearch(q);
  }, [doSearch]);

  // 防抖：每次输入重设计时器
  const onInputChange = useCallback((value: string): void => {
    setInput(value);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => doSearch(value), DEBOUNCE_MS);
  }, [doSearch]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      if (blurTimerRef.current !== null) window.clearTimeout(blurTimerRef.current);
    };
  }, []);

  /** 下拉可见性（聚焦开启 + 查询为空 + 有历史；三条件收敛单点） */
  const recentDropVisible = recentOpen && input.length === 0 && recentQueries.length > 0;

  /** 失焦延迟关卡片（计时手法 HoverPreviewCard 同款；下拉项 mousedown preventDefault 不受影响） */
  const scheduleBlurClose = (): void => {
    if (blurTimerRef.current !== null) window.clearTimeout(blurTimerRef.current);
    blurTimerRef.current = window.setTimeout(() => {
      blurTimerRef.current = null;
      setRecentOpen(false);
      setRecentIndex(-1);
    }, BLUR_CLOSE_DELAY_MS);
  };

  return (
    <div className="search-bar">
      <div className="search-input-wrap">
        <input
          ref={inputRef}
          className="search-input"
          value={input}
          onChange={(e) => onInputChange(e.target.value)}
          onFocus={() => {
            if (blurTimerRef.current !== null) {
              window.clearTimeout(blurTimerRef.current);
              blurTimerRef.current = null;
            }
            setRecentOpen(true); // 聚焦即开下拉资格（可见性三条件收敛）
          }}
          onBlur={scheduleBlurClose}
          onKeyDown={(e) => {
            // 最近搜索下拉键盘流（0.13.0 C47）：U+2191/U+2193 流转高亮、Enter 选中重搜——先于既有分支
            if (recentDropVisible && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
              e.preventDefault();
              const len = recentQueries.length;
              setRecentIndex((prev) => {
                if (e.key === 'ArrowDown') return prev + 1 >= len ? 0 : prev + 1;
                return prev - 1 < 0 ? len - 1 : prev - 1;
              });
              return;
            }
            if (recentDropVisible && e.key === 'Enter' && recentIndex >= 0 && recentIndex < recentQueries.length) {
              e.preventDefault();
              research(recentQueries[recentIndex]);
              return;
            }
            // Delete 键删聚焦项（0.14.0 批次 3 C61，P1 键盘流闭环）：与 U+2715 关闭按钮（Icon x）同通道（removeRecent）；
            // 其余键位现状零回归（Esc 先关下拉/U+2191/U+2193 导航口径不动）
            if (recentDropVisible && e.key === 'Delete' && recentIndex >= 0 && recentIndex < recentQueries.length) {
              e.preventDefault();
              removeRecent(recentQueries[recentIndex], recentIndex);
              return;
            }
            // 输入框内 Esc 组件级（既有注释口径延续，非 window 监听不违共享约定）：
            // 下拉开着先关下拉 consume；否则既有清空行为零回归
            if (e.key === 'Escape') {
              if (recentDropVisible) {
                setRecentOpen(false);
                setRecentIndex(-1);
                return;
              }
              setInput('');
              store.set({ searchHits: null, searchQuery: '' });
            }
          }}
          placeholder="全文检索（中文/英文，多词为且关系）…"
        />
        {input.length === 0 && <kbd className="search-kbd">{formatCombo('mod+f', IS_MAC)}</kbd>}
        {input.length > 0 && (
          // U02 站点①（expert-team-23 iter-1 字形纪律）：U+00D7 文本退役 → Icon x sm 档（同族先例
          // search-recent-x C61 治理站点——button 容器原生语义保留零结构触碰；title「清除搜索」
          // 逐字零触；22px 方形命中区面不变——居中三件套见 global.css iter-1 分区）
          <button
            className="search-clear"
            title="清除搜索"
            onClick={() => {
              setInput('');
              store.set({ searchHits: null, searchQuery: '' });
            }}
          >
            <Icon name="x" size="sm" />
          </button>
        )}
        {/* 最近搜索下拉（0.13.0 批次 5-2 C47）：分区标题定稿「最近搜索」；容器 mousedown
            preventDefault 保输入框焦点不丢（点击项 onClick 正常消费）；「清除记录」无确认框 */}
        {recentDropVisible && (
          <div className="search-recent-drop" onMouseDown={(e) => e.preventDefault()}>
            <div className="search-recent-title">最近搜索</div>
            {recentQueries.map((q, index) => (
              <button
                key={`${q}-${index}`}
                className={`search-recent-item${index === recentIndex ? ' active' : ''}`}
                onClick={() => research(q)}
              >
                <span className="search-recent-item-text">{q}</span>
                {/* 单项删除（0.14.0 批次 3 C61；C110 批 2 治理站点）：Icon x 16px sm 档（原 U+2715
                    字符形退役）；span 形态避免嵌套 button（无效 HTML）；stopPropagation 防触发行
                    点击重搜（x 与「清除记录」点击目标区分断言）；仅悬停/键盘高亮项可见（CSS
                    visibility——常态占位零布局抖动） */}
                <span
                  className="search-recent-x"
                  role="button"
                  aria-label={`删除「${q}」`}
                  onClick={(e) => {
                    e.stopPropagation();
                    removeRecent(q, index);
                  }}
                >
                  <Icon name="x" size="sm" />
                </span>
              </button>
            ))}
            <button className="search-recent-clear" onClick={clearRecent}>
              清除记录
            </button>
          </div>
        )}
      </div>
      {/* 过滤按钮（0.10.0 C28；C110 批 2 治理站点）：文字 + Icon chevron-down 16px sm 档组合
          （原 U+25BE 字符形退役；btn-icon 居中同配方）；激活态主色；再点关闭（与 Esc 层序双入口） */}
      <button
        className={`search-filter-btn btn-icon${advancedFilterOpen ? ' search-filter-btn-active' : ''}`}
        title={advancedFilterOpen ? '关闭高级过滤面板' : '打开高级过滤面板'}
        onClick={toggleAdvancedFilterPanel}
      >
        过滤
        <Icon name="chevron-down" size="sm" />
      </button>
      {/* chip 行与下挂面板：绝对定位搜索栏下方（topbar 固定高度内不占流式空间）；
          chip 行仅激活条件非空时渲染，面板由开关控制——两者同容器纵向堆叠不重叠 */}
      {(chips.length > 0 || advancedFilterOpen) && (
        <div className="search-filter-drop">
          {chips.length > 0 && (
            <div className="search-chip-row">
              {chips.map((chip) => (
                <span key={chip.key} className="search-chip">
                  {chip.label}
                  {/* U02 站点②（expert-team-23 iter-1 字形纪律）：U+00D7 文本退役 → Icon x sm 档（button
                      容器原生语义保留零结构触碰；title 模板字面量「移除条件」逐字零触；chip 容器
                      line-height 20px 豁免面不变——居中三件套见 global.css iter-1 分区） */}
                  <button
                    className="search-chip-x"
                    title={`移除条件：${chip.label}`}
                    onClick={() => removeFilterChip(chip.key)}
                  >
                    <Icon name="x" size="sm" />
                  </button>
                </span>
              ))}
              <button className="search-chip-clear" onClick={clearAdvFilter}>
                清除全部
              </button>
            </div>
          )}
          {advancedFilterOpen && <FilterPanel />}
        </div>
      )}
    </div>
  );
}