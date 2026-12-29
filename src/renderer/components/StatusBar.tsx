/**
 * 底部状态栏：条目计数 / 知识库路径 / MCP 运行状态 / 一次性消息 / 视频下载任务指示位。
 * 消息 5 秒后自动清除。
 */
import { useEffect } from 'react';
import { cancelVideoDownload, run, store, useApp } from '../state/store';
import { VIDEO_TASK_CANCEL_LABEL, VIDEO_TASK_CANCEL_TITLE, VIDEO_TASK_VIEW_TITLE, buildDownloadStatusText } from '../lib/video-task';
import { useSummaryViewState } from '../lib/summary-state';
import { summaryGenText } from '../lib/summary-view';
import { fetchDueTotal, useReviewSession } from '../lib/review-session';
import { buildDueHintText } from '../lib/srs-due-hint';
import { computeReadingStats } from '../lib/reading-stats';

export function StatusBar(): JSX.Element {
  const notes = useApp((s) => s.notes);
  const config = useApp((s) => s.config);
  const mcpStatus = useApp((s) => s.mcpStatus);
  const statusMessage = useApp((s) => s.statusMessage);
  const filterTag = useApp((s) => s.filterTag);
  const videoTask = useApp((s) => s.videoDownloadTask);
  /** 字数位数据源（expert-team-25 it2——选中笔记正文 → lib/reading-stats 纯函数；既有
   *  notes/selectedId store 订阅面零新通道零新订阅） */
  const selectedId = useApp((s) => s.selectedId);
  /** C92 首算进度切片（0.17.0 批次 1——lib/summary-state 模块级信号源；note:list 载荷
   *  summaryGen 经既有 kb:changed → refreshNotes 泵到达（零新频道 §5.4 进度泵口径）） */
  const summaryState = useSummaryViewState();
  /** 复习到期位数据源（0.21.0 iter-3 C105——lib/review-session 信号源 total 切片；应用挂载
   *  一次轻拉 fetchDueTotal（limit=1 仅取 total 截断前全量口径——ipc handler 实读）；会话
   *  active 期零覆写（终泵 dueRemaining 权威 §3.3）；失败静默零渲染噪声） */
  const session = useReviewSession();

  // 一次性消息自动清除
  useEffect(() => {
    if (!statusMessage) return;
    const timer = window.setTimeout(() => store.set({ statusMessage: null }), 5000);
    return () => window.clearTimeout(timer);
  }, [statusMessage]);

  // 复习到期位初值轻拉（应用挂载一次——DESIGN §7.1；零轮询零 watcher；abort/重开净态重拉
  // 同泵更新——会话面 openReviewSession 覆写）
  useEffect(() => {
    void fetchDueTotal();
  }, []);

  const running = mcpStatus?.running === true;
  // 字数位（expert-team-25 it2——选中笔记存在且字数>0 渲染；零字/无选中零噪声 C-8 纪律）
  const selectedNote = notes.find((n) => n.meta.id === selectedId) ?? null;
  const readingStats = selectedNote !== null ? computeReadingStats(selectedNote.body) : null;

  return (
    <footer className="status-bar">
      <span className="status-item">{notes.length} 条笔记</span>
      {filterTag !== null && <span className="status-item">标签过滤：{filterTag}</span>}
      <span className="status-item status-path" title={config?.kbRoot ?? ''}>
        {config?.kbRoot ?? '…'}
      </span>
      {/* 字数/阅读时长位（expert-team-25 it2 v0.32.0——左组路径位后 spacer 前：右组顺序钉
          面零触（batch5 it10/batch7 钉面不涉）；条件渲染零值不显示（C-8 零噪声纪律）；
          .status-item 既有族零新类零新 CSS；纯文本零点击语义 */}
      {readingStats !== null && readingStats.chars > 0 && (
        <span className="status-item" title="当前笔记字数与估算阅读时长（400 字/分钟）">
          {readingStats.chars} 字 · 约 {readingStats.minutes} 分钟阅读
        </span>
      )}
      <span className="status-spacer" />
      {statusMessage && (
        <span className={`status-item status-msg status-msg-${statusMessage.kind}`}>{statusMessage.text}</span>
      )}
      {/* 视频下载后台化（D3）：常驻任务指示位——仅 running 渲染（终态快照自动消失）；
          文本/按钮文案/title 全走 lib/video-task 常量与纯函数（§8 文案单点）；
          点击重开对话框看任务态视图，内联按钮 stopPropagation 防触发重开 */}
      {videoTask !== null && videoTask.status === 'running' && (
        <span className="status-item status-video-task" title={VIDEO_TASK_VIEW_TITLE} onClick={() => store.set({ videoSaverOpen: true })}>
          {/* U01 承载面④（expert-team-23 iter-1 键盘语义）：文本包裹层 +1 inline span 承载三件套——外层含真 button
              （取消控制）直接承载将构成 button-in-button；包裹层 = flex-item 化视觉等价（.status-item flex 容器，
              gap 消耗面数不变——DESIGN §1.2 零视觉漂移声明）；派生类名 status-video-task-text 不构成守护钉
              块首正则误匹配（design-tokens §5 硬纪律 5 派生名口径）；外层 className/onClick 两逐字钉串逐字零触
              （video-task-indicator 联动面）；取消控制原生语义零触（stopPropagation 逐字）；键盘激活 = 与外层
              onClick 同 store.set 信号；Space preventDefault 防页面滚动；焦点环 = :focus-visible 全局规则自动承载 */}
          <span
            className="status-video-task-text"
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                store.set({ videoSaverOpen: true });
              }
            }}
          >
            {buildDownloadStatusText(videoTask)}
          </span>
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
      {/* 复习到期位（0.21.0 expert-team-21 iter-3 C105——DESIGN §7.1 右组顺序：summaryGen → 到期位
          → 快捷键链接 → MCP 末位零触；文案「今日 {n} 卡待复习」lib/srs-due-hint buildDueHintText
          纯函数单点（§8 文案纪律 video-task 同族）；total = srs:due 截断前全量口径（ipc handler
          实读 limit 只截断数组）；条件渲染 total>0 零值不显示（AC-06 When 条件面逐字——C-8 零噪
          声纪律）；C-8 零点击语义纯文本（无 onClick——title 被动披露「命令面板可打开复习视图」=
          发现性引导面；.status-item 既有族零新类零新 CSS）；落位 = summaryGen 条件块后快捷键前
          （右组既有位相对序——T03 类落位断言面零触碰） */}
      {session.total > 0 && (
        <span className="status-item" title="命令面板可打开复习视图">
          {buildDueHintText(session.total)}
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
      {/* U01 承载面③（expert-team-23 iter-1 键盘语义）：span 本体三件套——零子元素零嵌套面；上方 OBS-9 键盘缺口
          登记（span 可点击面键盘不可达 = status-video-task 同状况）即本面施工落地；键盘激活 = 与 onClick 同
          store.set 信号（EARS ④ 等价面）；title 词族逐字零触；Space preventDefault 防页面滚动；
          焦点环 = :focus-visible 全局规则（global.css iter-1 分区登记面）自动承载——零新 CSS */}
      <span
        className="status-item status-link"
        title="查看键盘快捷键（? 键）"
        onClick={() => store.set({ shortcutHelpOpen: true })}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            store.set({ shortcutHelpOpen: true });
          }
        }}
      >
        快捷键
      </span>
      <span className="status-item" title="MCP 服务状态">
        <span className={`mcp-dot ${running ? 'on' : 'off'}`} />
        MCP {running ? '运行中' : '未运行'}
      </span>
    </footer>
  );
}