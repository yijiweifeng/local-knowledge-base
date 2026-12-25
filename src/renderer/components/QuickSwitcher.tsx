/**
 * 快速切换器（C24，v0.8.0 批次 1）：Ctrl/Cmd+O 打开的模态浮层，仅笔记（不含动作）。
 * - 与命令面板同族交互（modal-mask 点击关闭 + 输入框自动聚焦 + 列表 + U+2191/U+2193/Enter）；
 * - 匹配复用 lib/fuzzy.ts：仅对笔记标题模糊匹配；条目行 = 标题 + 类型徽标 + 更新时间（P1，帮助同名笔记区分）；
 * - 空查询：显示全部笔记前 50 条（notes 本身 updatedAt 倒序 = 最近优先）；
 * - Enter → 关闭 + selectNote(id)（经 run()；打开的笔记自然进入「最近」——T05 集成后生效）；
 * - 互斥：打开动作显式关命令面板（shortcut-table.ts）；Esc 由全局注册表分层处理
 *   （共享约定：浮层组件不加本地 window 级 Esc 监听）。
 * 样式复用 .command-palette 家族类（无分组标题，.quick-switcher 仅微调内边距）。
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Note } from '../../shared/types';
import { fuzzyRank } from '../lib/fuzzy';
import { run, selectNote, store, useApp } from '../state/store';

/** 结果上限（与命令面板同口径） */
const RESULT_LIMIT = 50;

/** 类型徽标文案（与 ItemList/CommandPalette 同口径） */
const TYPE_LABEL: Record<Note['meta']['type'], string> = {
  note: '图文',
  link: '链接',
  video: '视频',
  music: '音乐'
};

export function QuickSwitcher(): JSX.Element {
  const notes = useApp((s) => s.notes);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // 打开时焦点在输入框
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // 仅笔记标题匹配；空查询 fuzzyRank 不截断，统一 slice 取前 50（notes 已 updatedAt 倒序）
  const entries = useMemo<Note[]>(
    () =>
      fuzzyRank(
        query,
        notes.map((n) => ({ text: n.meta.title, value: n })),
        RESULT_LIMIT
      )
        .slice(0, RESULT_LIMIT)
        .map((m) => m.item),
    [query, notes]
  );

  // 查询变化重置高亮（避免陈旧索引越界）
  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const close = (): void => {
    store.set({ quickSwitcherOpen: false });
  };

  /** 执行选中项：先关浮层再 run（与命令面板同序，避免互斥语义纠缠） */
  const execute = (note: Note | undefined): void => {
    if (note === undefined) return;
    close();
    void run(() => selectNote(note.meta.id));
  };

  return (
    <div className="modal-mask" onClick={close}>
      <div className="command-palette quick-switcher" onClick={(e) => e.stopPropagation()}>
        <input
          ref={inputRef}
          className="palette-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            // 组件本地只处理输入框内方向键/Enter/输入；Esc 走全局注册表分层（共享约定）
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              if (entries.length > 0) setActiveIndex((i) => (i + 1) % entries.length);
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              if (entries.length > 0) setActiveIndex((i) => (i - 1 + entries.length) % entries.length);
            } else if (e.key === 'Enter') {
              e.preventDefault();
              execute(entries[activeIndex]);
            }
          }}
          placeholder="输入笔记标题快速跳转…"
        />
        <div className="palette-results">
          {entries.length === 0 && (
            <div className="palette-empty">
              <div>无匹配的笔记</div>
              <div className="palette-empty-hint">可输入笔记标题任意字符</div>
            </div>
          )}
          {entries.map((note, index) => (
            <button
              key={note.meta.id}
              type="button"
              className={`palette-row${index === activeIndex ? ' active' : ''}`}
              onClick={() => execute(note)}
            >
              <span className={`badge badge-${note.meta.type}`}>{TYPE_LABEL[note.meta.type]}</span>
              <span className="palette-row-title">{note.meta.title}</span>
              <span className="palette-row-time">{note.meta.updatedAt.slice(0, 16).replace('T', ' ')}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}