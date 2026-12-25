/**
 * 底部状态栏：条目计数 / 知识库路径 / MCP 运行状态 / 一次性消息 / 视频下载任务指示位。
 * 消息 5 秒后自动清除。
 */
import { useEffect } from 'react';
import { cancelVideoDownload, run, store, useApp } from '../state/store';
import { VIDEO_TASK_CANCEL_LABEL, VIDEO_TASK_CANCEL_TITLE, VIDEO_TASK_VIEW_TITLE, buildDownloadStatusText } from '../lib/video-task';
import { useSummaryViewState } from '../lib/summary-state';
import { summaryGenText } from '../lib/summary-view';

export function StatusBar(): JSX.Element {
  const notes = useApp((s) => s.notes);
  const config = useApp((s) => s.config);
  const mcpStatus = useApp((s) => s.mcpStatus);
  const statusMessage = useApp((s) => s.statusMessage);
  const filterTag = useApp((s) => s.filterTag);
  const videoTask = useApp((s) => s.videoDownloadTask);
  /** C92 首算进度切片（0.17.0 批次 1——lib/summary-state 模块级信号源；note:list 载荷
   *  summaryGen 经既有 kb:changed → refreshNotes 泵到达（零新频道 §5.4 进度泵口径）） */
  const summaryState = useSummaryViewState();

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
      {/* C92 首算进度指示位（0.17.0 批次 1——DESIGN §5.5 加载态：视频下载指示位先例同族
          常驻；文案「正在生成摘要 {n}/{N}」经 lib/summary-view 纯函数单点（§8 文案纪律）；
          不加取消按钮（C-8 裁定——系统内部计算非用户发起批量操作，与 watcher 刷新同语义）；
          完成自清（summaryGen null = 调度器空闲——条件渲染卸载；终泵经既有 refreshNotes 泵）；
          落位：视频任务指示位之后 MCP 状态项之前（任务指示族相邻——T03 落位断言零触碰）；
          零点击语义纯文本（.status-item 既有族零新类零新 CSS） */}
      {summaryState.summaryGen !== null && summaryState.summaryGen.total > 0 && (
        <span className="status-item">
          {summaryGenText(summaryState.summaryGen.done, summaryState.summaryGen.total)}
        </span>
      )}
      {/* 快捷键第二暴露面（0.21.0 expert-team-21 iter-1 C122——DESIGN §7.2 R9 裁定：常驻可见
          可发现性 + ? 键/palette 两通道之外的第三通道常驻面；.status-link 可点击文本（status-
          video-task :46 cursor pointer + onClick + title 先例同族）；title =「查看键盘快捷键
          （? 键）」双披露（功能 + ? 键次级通道）；click = help.open 同信号源——store.set
          （{shortcutHelpOpen:true}）commands.ts :664-669 run 同款形，不经 commands 动作表
          （组件→commands 依赖面规避）；span 可点击面键盘不可达 = status-video-task 同状况
          登记（构造侧 button 语义可承载——两面合法设计侧登记）；落位 = summaryGen 条件块后
          MCP 状态项前（右组既有三位相对序零触——video-task-indicator T03 落位断言面）；
          恒在零条件（.status-item 既有族 + .status-link 单规则块——零新 token 零图标面） */}
      <span className="status-item status-link" title="查看键盘快捷键（? 键）" onClick={() => store.set({ shortcutHelpOpen: true })}>
        快捷键
      </span>
      <span className="status-item" title="MCP 服务状态">
        <span className={`mcp-dot ${running ? 'on' : 'off'}`} />
        MCP {running ? '运行中' : '未运行'}
      </span>
    </footer>
  );
}