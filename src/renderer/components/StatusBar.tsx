/**
 * 底部状态栏：条目计数 / 知识库路径 / MCP 运行状态 / 一次性消息。
 * 消息 5 秒后自动清除。
 */
import { useEffect } from 'react';
import { store, useApp } from '../state/store';

export function StatusBar(): JSX.Element {
  const notes = useApp((s) => s.notes);
  const config = useApp((s) => s.config);
  const mcpStatus = useApp((s) => s.mcpStatus);
  const statusMessage = useApp((s) => s.statusMessage);
  const filterTag = useApp((s) => s.filterTag);

  // 一次性消息自动清除
  useEffect(() => {
    if (!statusMessage) return;
    const timer = window.setTimeout(() => store.set({ statusMessage: null }), 5000);
    return () => window.clearTimeout(timer);
  }, [statusMessage]);

  const running = mcpStatus?.running === true;

  return (
    <footer className="status-bar">
      <span className="status-item">{notes.length} 条笔记</span>
      {filterTag !== null && <span className="status-item">标签过滤：{filterTag}</span>}
      <span className="status-item status-path" title={config?.kbRoot ?? ''}>
        {config?.kbRoot ?? '…'}
      </span>
      <span className="status-spacer" />
      {statusMessage && (
        <span className={`status-item status-msg status-msg-${statusMessage.kind}`}>{statusMessage.text}</span>
      )}
      <span className="status-item" title="MCP 服务状态">
        <span className={`mcp-dot ${running ? 'on' : 'off'}`} />
        MCP {running ? '运行中' : '未运行'}
      </span>
    </footer>
  );
}