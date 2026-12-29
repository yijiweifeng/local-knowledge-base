/**
 * PaneB 独立选择器（v0.36.0 修复轮——分屏双窗格内容面接通）：右窗格空位占位面——搜索框 +
 * 笔记列表（notes 内存面 useApp 标题过滤，上限 50 条）；已开非激活标签时列表顶部附
 * 「用另一个标签页」快捷项；点击注入 paneBNoteId（setPaneBInSession 既有壳 action 复用——
 * tab-state 数据面零改动，:289 注释「未来手势面/rig 注入面」口径的首个生产写入者）。
 * 零新图标零新 token 零 overlayOpen 面（非浮层）；paneB 只读口径不变（ViewerEditor 注入面 gate）。
 */
import { useMemo, useState } from 'react';
import { useApp } from '../state/store';
import { setPaneBInSession, useTabState } from '../lib/tab-state';

export function PaneBPicker(): JSX.Element {
  const notes = useApp((s) => s.notes);
  const { tabs, activeTabId } = useTabState();
  const [query, setQuery] = useState('');

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? notes.filter((n) => n.meta.title.toLowerCase().includes(q)) : notes;
    return list.slice(0, 50);
  }, [notes, query]);

  const otherTab = tabs.find((t) => t.tabId !== activeTabId);

  return (
    <div className="pane-b-picker">
      <div className="pane-b-picker-head">右窗格——选择笔记</div>
      <input
        className="editor-input pane-b-picker-input"
        placeholder="搜索笔记标题…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {otherTab !== undefined && (
        <button
          type="button"
          className="btn-sm pane-b-picker-quick"
          onClick={() => setPaneBInSession(otherTab.noteId)}
        >
          用另一个标签页
        </button>
      )}
      <div className="pane-b-picker-list">
        {matches.map((n) => (
          <button
            key={n.meta.id}
            type="button"
            className="pane-b-picker-item"
            onClick={() => setPaneBInSession(n.meta.id)}
          >
            {n.meta.title}
          </button>
        ))}
        {matches.length === 0 && <div className="pane-b-picker-empty">无匹配笔记</div>}
      </div>
    </div>
  );
}