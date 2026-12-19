/**
 * 侧栏：类型过滤（全部/图文/链接/视频/音乐）+ 标签云 + 回收站入口。
 * 点击项写入 store 过滤器，ItemList 据此展示；选择类型/标签即退出回收站视图。
 */
import { useMemo } from 'react';
import { store, useApp } from '../state/store';
import type { NoteType } from '../../shared/types';

/** 类型过滤按钮定义 */
const TYPE_ITEMS: Array<{ key: NoteType | null; label: string }> = [
  { key: null, label: '全部' },
  { key: 'note', label: '图文' },
  { key: 'link', label: '链接' },
  { key: 'video', label: '视频' },
  { key: 'music', label: '音乐' }
];

export function Sidebar(): JSX.Element {
  const filterType = useApp((s) => s.filterType);
  const filterTag = useApp((s) => s.filterTag);
  const tags = useApp((s) => s.tags);
  const notes = useApp((s) => s.notes);
  const viewTrash = useApp((s) => s.viewTrash);

  /** 各类型条目数（侧栏计数，帮助用户预判筛选结果规模） */
  const counts = useMemo(() => {
    const map: Record<string, number> = { all: notes.length };
    for (const n of notes) map[n.meta.type] = (map[n.meta.type] ?? 0) + 1;
    return map;
  }, [notes]);

  return (
    <aside className="sidebar">
      <div className="sidebar-section">
        <div className="sidebar-title">类型</div>
        <div className="type-list">
          {TYPE_ITEMS.map((item) => (
            <button
              key={item.label}
              className={`type-item${filterType === item.key ? ' active' : ''}`}
              onClick={() => store.set({ filterType: item.key, viewTrash: false })}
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
              onClick={() => store.set({ filterTag: filterTag === tag ? null : tag, viewTrash: false })}
            >
              {tag}
            </button>
          ))}
          {tags.length === 0 && <div className="sidebar-empty">暂无标签</div>}
        </div>
      </div>

      <div className="sidebar-section">
        <div className="sidebar-title">回收站</div>
        <div className="type-list">
          <button
            className={`type-item${viewTrash ? ' active' : ''}`}
            onClick={() => store.set({ viewTrash: !viewTrash })}
          >
            {viewTrash ? '返回笔记列表' : '查看回收站'}
          </button>
        </div>
        <div className="form-hint">删除的笔记移入 .trash/，可一键还原；卸载应用后数据仍存活。</div>
      </div>
    </aside>
  );
}