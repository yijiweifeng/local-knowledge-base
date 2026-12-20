/**
 * 链接视频下载任务模块（视频下载后台化 media-download-bg——任务态类型/文案/纯函数唯一来源）：
 * - PHASE_TEXT 自 VideoSaver 迁入（进度阶段 → 中文说明唯一来源）；与 App.tsx 批量 PDF 的
 *   同名常量互不相干（不同域不同映射——设计 §5-6 禁止合并/混淆）；
 * - 文案常量与组装函数：PRD §6 定稿逐字单点（组件零内联字面量——设计 §8 文案单点纪律）；
 * - T02 增补 runLinkDownload 编排主体与 appendToNote（自 VideoSaver 迁入，本地分支共用）。
 */
import type { VideoInfo, VideoProgress } from '../../shared/types';

/** 任务状态机：running=下载中 / success=已保存 / failed=失败（空条目保留）/ cancelled=已取消（新建空条目丢弃） */
export type VideoTaskStatus = 'running' | 'success' | 'failed' | 'cancelled';

/** 链接资源格式：video=视频条目（MP4）/ music=音乐条目（MP3 仅音频）/ mv=音乐条目（MV 视频 MP4） */
export type VideoTaskKind = 'video' | 'music' | 'mv';

/** 链接视频下载任务态（store 会话态——不落盘；null=无任务曾发起；终态后保留终态快照） */
export interface VideoDownloadTask {
  status: VideoTaskStatus;
  kind: VideoTaskKind;
  /** 最近一次进度推送（null=刚发起尚未推送；UI 兜底「准备中…」） */
  progress: VideoProgress | null;
  /** 本次下载新建的条目 id：取消清理引用（替代组件 useRef——卸载不丢；挂载既有笔记=null 零触碰） */
  createdNoteId: string | null;
  /** 取消请求标志（防重复点击取消——点击置位→按钮禁用→任务终态复位） */
  cancelPending: boolean;
}

/** 链接下载请求（VideoSaver 解析完成后组装，委托 store.startVideoDownload——唯一发起入口） */
export interface LinkDownloadRequest {
  /** 解析后最终链接（下载与 meta.url 回落用） */
  url: string;
  /** 资源格式（linkKind + musicFormat 折叠：video / music=仅音频 / mv） */
  kind: VideoTaskKind;
  /** 目标模式：new=新建条目 / existing=挂载既有笔记 */
  target: 'new' | 'existing';
  /** 新建条目标题（target=new 用；用户可改，缺省预填解析标题） */
  noteTitle: string;
  /** 标签列表（用户输入解析） */
  tags: string[];
  /** 目标笔记 id（target=existing 用） */
  targetNoteId: string;
  /** 简介（clipText 200 摘要入 meta.summary） */
  description: string | undefined;
  /** 官方页面地址（入 meta.url；缺省回落 url） */
  webpageUrl: string | undefined;
  /**
   * 解析结果全量载体（受控增补登记——设计 §3 字段清单为节略表述）：
   * 正文构造函数 buildVideoNoteBody/buildMusicNoteBody/buildMusicMvNoteBody 签名为 VideoInfo，
   * 逐字镜像现状正文（上传者/时长/发布日期/简介 5000 截断）必须持全量 info；
   * url/description/webpageUrl 三字段语义由 info 等价涵盖，此处并存以保设计字段语义直读。
   */
  info: VideoInfo;
}

/** 进度阶段 → 中文说明（消息缺省时兜底展示——自 VideoSaver 迁入，唯一来源） */
export const PHASE_TEXT: Record<VideoProgress['phase'], string> = {
  engine: '准备下载引擎',
  parse: '解析视频信息',
  download: '下载视频',
  merge: '合并转 MP4',
  copy: '保存到知识库'
};

/** 并发锁拦截文案（PRD §6-5 定稿逐字——statusMessage error 族，对齐 LOCK_BLOCKED_MESSAGE 拦截先例） */
export const DOWNLOAD_BUSY_MESSAGE = '已有下载任务进行中，请等待完成或先取消。';

/** 对话框自动收起提示（PRD §6-6 定稿逐字——statusMessage info 一次性消息，5s 自清既有机制） */
export const BACKGROUND_DOWNLOAD_MESSAGE = '下载已在后台进行，可继续浏览其它笔记。';

/** 状态栏指示位取消按钮文案（PRD §6-2 定稿逐字） */
export const VIDEO_TASK_CANCEL_LABEL = '取消';

/** 状态栏指示位取消按钮 title 提示（PRD §6-2 定稿逐字） */
export const VIDEO_TASK_CANCEL_TITLE = '取消当前下载任务';

/** 状态栏指示位点击重开 title 提示（PRD §6-3 定稿逐字） */
export const VIDEO_TASK_VIEW_TITLE = '查看下载进度';

/** 进度消息组装：message 透传优先，缺省走 PHASE_TEXT 阶段中文，无进度时「准备中…」（镜像 VideoSaver 现状兜底表达式） */
export function buildProgressMessage(progress: VideoProgress | null): string {
  if (progress === null) return '准备中…';
  return progress.message ?? PHASE_TEXT[progress.phase];
}

/**
 * 状态栏指示文本（PRD §6-1 定稿逐字）：`下载中 · {message}`
 * + percent 非 null 追加 `（{n}%）`（Math.round，镜像现状）+ speed 有值追加 ` · {speed}`；
 * eta 不进状态栏（§6-1 未列——窄条空间取舍，弹窗任务视图仍显示完整 eta）。
 */
export function buildDownloadStatusText(task: VideoDownloadTask): string {
  const p = task.progress;
  let text = `下载中 · ${buildProgressMessage(p)}`;
  if (p !== null && p.percent !== null && p.percent !== undefined) {
    text += `（${Math.round(p.percent)}%）`;
  }
  if (p?.speed) {
    text += ` · ${p.speed}`;
  }
  return text;
}

/** 终态成功消息三分支（PRD §6-4——与既有 VideoSaver 文案逐字一致：视频/音乐/MV） */
export function buildTerminalSuccessText(kind: VideoTaskKind): string {
  if (kind === 'music') return '音乐已保存';
  if (kind === 'mv') return 'MV 已保存';
  return '视频已保存';
}