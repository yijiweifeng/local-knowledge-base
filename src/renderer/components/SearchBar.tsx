/**
 * 顶部搜索栏：输入防抖 300ms 后触发全文检索；清空则回到普通列表模式。
 * 高级过滤（0.10.0 批次 3 C28，设计 1.8.2）：输入行尾「过滤 ▾」按钮（激活态主色）+
 * 激活 chip 行（条件文本 + × 单独移除 + 清除全部，仅非空时渲染）+ FilterPanel
 * 内联下挂浮层（绝对定位搜索栏下方、非模态、z-index 45 族；Esc 与按钮再点关闭）。
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { kb } from '../api/kb';
import { formatCombo } from '../lib/shortcuts';
import { activeFilterChips } from '../lib/advanced-filter';
import { clearAdvFilter, removeFilterChip, run, store, toggleAdvancedFilterPanel, useApp } from '../state/store';
import { FilterPanel } from './FilterPanel';

/** 防抖间隔（毫秒） */
const DEBOUNCE_MS = 300;

/** 快捷键提示文案按平台区分（⌘ / Ctrl） */
const IS_MAC = /mac|iphone|ipad/i.test(navigator.userAgent);

export function SearchBar(): JSX.Element {
  const searchHits = useApp((s) => s.searchHits);
  const searchFocusTick = useApp((s) => s.searchFocusTick);
  const advFilter = useApp((s) => s.advFilter);
  const advancedFilterOpen = useApp((s) => s.advancedFilterOpen);
  const [input, setInput] = useState('');
  const timerRef = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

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
    void run(async () => {
      const hits = await kb.search(trimmed);
      // 检索针对活跃笔记：回收站视图内发起搜索即切回笔记列表；待办视图同规则退出
      //（批次 5-1 T10 互斥扩展——与 viewTrash 退出规则完全对称）；
      // locateIntent 清除（批次 5-1 T06，C38 newSearch 时机——OQ9：高亮持续至发起新搜索为止）
      store.set({ searchHits: hits, searchQuery: trimmed, viewTrash: false, viewTodos: false, locateIntent: null, showCompletedTodos: false }); // 末项为 C51 退出点重置
    });
  }, []);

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
    };
  }, []);

  return (
    <div className="search-bar">
      <div className="search-input-wrap">
        <input
          ref={inputRef}
          className="search-input"
          value={input}
          onChange={(e) => onInputChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setInput('');
              store.set({ searchHits: null, searchQuery: '' });
            }
          }}
          placeholder="全文检索（中文/英文，多词为且关系）…"
        />
        {input.length === 0 && <kbd className="search-kbd">{formatCombo('mod+f', IS_MAC)}</kbd>}
        {input.length > 0 && (
          <button
            className="search-clear"
            title="清除搜索"
            onClick={() => {
              setInput('');
              store.set({ searchHits: null, searchQuery: '' });
            }}
          >
            ×
          </button>
        )}
      </div>
      {/* 过滤 ▾（0.10.0 C28）：激活态主色；再点关闭（与 Esc 层序双入口） */}
      <button
        className={`search-filter-btn${advancedFilterOpen ? ' search-filter-btn-active' : ''}`}
        title={advancedFilterOpen ? '关闭高级过滤面板' : '打开高级过滤面板'}
        onClick={toggleAdvancedFilterPanel}
      >
        过滤 ▾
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
                  <button
                    className="search-chip-x"
                    title={`移除条件：${chip.label}`}
                    onClick={() => removeFilterChip(chip.key)}
                  >
                    ×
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