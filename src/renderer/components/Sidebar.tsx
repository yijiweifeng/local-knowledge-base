/**
 * 侧栏：类型过滤（全部/图文/链接/视频/音乐）+ 标签云 + 最近分区 + 回收站入口。
 * 点击项写入 store 过滤器，ItemList 据此展示；选择类型/标签即退出回收站视图。
 * 最近分区（0.8.0 C25）：展示 recentIds 前 10（渲染时按现有 notes 二次过滤陈旧 id——双保险）；
 * 空列表时整分区隐藏（UNCLEAR-5 裁定）；分区 id 供命令面板「显示最近」动作 scrollIntoView 定位。
 */
import { useMemo } from 'react';
import { run, selectNote, store, toggleTodoView, useApp } from '../state/store';
import { SIDEBAR_RECENT_SECTION_ID } from '../lib/commands';
import { collectTodos } from '../lib/todo-extract';
import { EmptyState } from './EmptyState';
import type { Note, NoteType } from '../../shared/types';

/** 类型过滤按钮定义 */
const TYPE_ITEMS: Array<{ key: NoteType | null; label: string }> = [
  { key: null, label: '全部' },
  { key: 'note', label: '图文' },
  { key: 'link', label: '链接' },
  { key: 'video', label: '视频' },
  { key: 'music', label: '音乐' }
];

/** 最近分区展示条数上限（存储上限 RECENT_MAX=20，侧栏仅展示前 10） */
const RECENT_SECTION_LIMIT = 10;

export function Sidebar(): JSX.Element {
  const filterType = useApp((s) => s.filterType);
  const filterTag = useApp((s) => s.filterTag);
  const tags = useApp((s) => s.tags);
  const notes = useApp((s) => s.notes);
  const viewTrash = useApp((s) => s.viewTrash);
  const viewTodos = useApp((s) => s.viewTodos);
  const recentIds = useApp((s) => s.recentIds);

  /** 各类型条目数（侧栏计数，帮助用户预判筛选结果规模） */
  const counts = useMemo(() => {
    const map: Record<string, number> = { all: notes.length };
    for (const n of notes) map[n.meta.type] = (map[n.meta.type] ?? 0) + 1;
    return map;
  }, [notes]);

  /** 待办未完成计数徽标（批次 5-1 T10 P1：collectTodos → checked=false 计数；
   *  类型计数先例同款 useMemo，watcher 刷新 notes 新引用自动重算——单条目缓存 O(1) 命中） */
  const todoCount = useMemo(() => collectTodos(notes).filter((t) => !t.checked).length, [notes]);

  /** 最近分区条目：recentIds 前 10 → 按现有 notes 映射（渲染时二次过滤陈旧 id，双保险） */
  const recentNotes = useMemo(() => {
    const byId = new Map(notes.map((n) => [n.meta.id, n]));
    const result: Note[] = [];
    for (const id of recentIds.slice(0, RECENT_SECTION_LIMIT)) {
      const note = byId.get(id);
      if (note !== undefined) result.push(note);
    }
    return result;
  }, [recentIds, notes]);

  return (
    <aside className="sidebar">
      <div className="sidebar-section">
        <div className="sidebar-title">类型</div>
        <div className="type-list">
          {TYPE_ITEMS.map((item) => (
            <button
              key={item.label}
              className={`type-item${filterType === item.key ? ' active' : ''}`}
              onClick={() => store.set({ filterType: item.key, viewTrash: false, viewTodos: false, showCompletedTodos: false })}
            >
              {item.label}
              <span className="type-count">{counts[item.key ?? 'all'] ?? 0}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="sidebar-section">
        <div className="sidebar-title">标签</div>
        <div className="tag-list">
          <button
            className={`tag-item${filterTag === null ? ' active' : ''}`}
            onClick={() => store.set({ filterTag: null })}
          >
            不限
          </button>
          {tags.map((tag) => (
            <button
              key={tag}
              className={`tag-item${filterTag === tag ? ' active' : ''}`}
              onClick={() => store.set({ filterTag: filterTag === tag ? null : tag, viewTrash: false, viewTodos: false, showCompletedTodos: false })}
            >
              {tag}
            </button>
          ))}
          {/* P1 统一形态（0.11.0 批次 4 C16，设计 1.7.3）：无行动按钮 */}
          {tags.length === 0 && <EmptyState className="sidebar-empty" icon="🏷" title="暂无标签" />}
        </div>
      </div>

      {recentNotes.length > 0 && (
        <div className="sidebar-section" id={SIDEBAR_RECENT_SECTION_ID}>
          <div className="sidebar-title">最近</div>
          <div className="type-list">
            {recentNotes.map((note) => (
              <button
                key={note.meta.id}
                className="type-item sidebar-recent-item"
                title={note.meta.title}
                onClick={() => void run(() => selectNote(note.meta.id))}
              >
                <span className="sidebar-recent-title">{note.meta.title}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 待办入口（0.12.0 批次 5-1 T10，设计 1.13.2）：回收站分区之上（PRD 线框建议位）；
          P1 未完成计数徽标（类型计数先例同款）；互斥经 toggleTodoView 单点收敛 */}
      <div className="sidebar-section">
        <div className="sidebar-title">待办</div>
        <div className="type-list">
          <button
            className={`type-item${viewTodos ? ' active' : ''}`}
            onClick={toggleTodoView}
          >
            待办
            <span className="type-count">{todoCount}</span>
          </button>
        </div>
      </div>

      <div className="sidebar-section">
        <div className="sidebar-title">回收站</div>
        <div className="type-list">
          <button
            className={`type-item${viewTrash ? ' active' : ''}`}
            onClick={() => store.set({ viewTrash: !viewTrash, viewTodos: false, showCompletedTodos: false })}
          >
            {viewTrash ? '返回笔记列表' : '查看回收站'}
          </button>
        </div>
        <div className="form-hint">删除的笔记移入 .trash/，可一键还原；卸载应用后数据仍存活。</div>
      </div>
    </aside>
  );
}