/**
 * 底部状态栏：条目计数 / 知识库路径 / MCP 运行状态 / 一次性消息 / 视频下载任务指示位。
 * 消息 5 秒后自动清除。
 */
import { useEffect } from 'react';
import { cancelVideoDownload, run, store, useApp } from '../state/store';
import { VIDEO_TASK_CANCEL_LABEL, VIDEO_TASK_CANCEL_TITLE, VIDEO_TASK_VIEW_TITLE, buildDownloadStatusText } from '../lib/video-task';

export function StatusBar(): JSX.Element {
  const notes = useApp((s) => s.notes);
  const config = useApp((s) => s.config);
  const mcpStatus = useApp((s) => s.mcpStatus);
  const statusMessage = useApp((s) => s.statusMessage);
  const filterTag = useApp((s) => s.filterTag);
  const videoTask = useApp((s) => s.videoDownloadTask);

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
      {/* 视频下载后台化（D3）：常驻任务指示位——仅 running 渲染（终态快照自动消失）；
          文本/按钮文案/title 全走 lib/video-task 常量与纯函数（§8 文案单点）；
          点击重开对话框看任务态视图，内联按钮 stopPropagation 防触发重开 */}
      {videoTask !== null && videoTask.status === 'running' && (
        <span className="status-item status-video-task" title={VIDEO_TASK_VIEW_TITLE} onClick={() => store.set({ videoSaverOpen: true })}>
          {buildDownloadStatusText(videoTask)}
          <button
            className="btn btn-sm"
            title={VIDEO_TASK_CANCEL_TITLE}
            disabled={videoTask.cancelPending}
            onClick={(e) => {
              e.stopPropagation();
              void run(() => cancelVideoDownload());
            }}
          >
            {VIDEO_TASK_CANCEL_LABEL}
          </button>
        </span>
      )}
      <span className="status-item" title="MCP 服务状态">
        <span className={`mcp-dot ${running ? 'on' : 'off'}`} />
        MCP {running ? '运行中' : '未运行'}
      </span>
    </footer>
  );
}