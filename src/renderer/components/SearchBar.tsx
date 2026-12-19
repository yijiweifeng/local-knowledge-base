/**
 * 顶部搜索栏：输入防抖 300ms 后触发全文检索；清空则回到普通列表模式。
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { kb } from '../api/kb';
import { run, store, useApp } from '../state/store';

/** 防抖间隔（毫秒） */
const DEBOUNCE_MS = 300;

/** 快捷键提示文案按平台区分（⌘ / Ctrl） */
const IS_MAC = /mac|iphone|ipad/i.test(navigator.userAgent);

export function SearchBar(): JSX.Element {
  const searchHits = useApp((s) => s.searchHits);
  const [input, setInput] = useState('');
  const timerRef = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // 全局快捷键：Ctrl/Cmd+K 聚焦搜索框（输入框内 Esc 清空并退出搜索模式）
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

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
      // 检索针对活跃笔记：回收站视图内发起搜索即切回笔记列表
      store.set({ searchHits: hits, searchQuery: trimmed, viewTrash: false });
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
      {input.length === 0 && <kbd className="search-kbd">{IS_MAC ? '⌘ K' : 'Ctrl K'}</kbd>}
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
  );
}