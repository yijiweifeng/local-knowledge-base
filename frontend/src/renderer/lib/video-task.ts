/**
 * 链接视频下载任务模块（视频下载后台化 media-download-bg——任务态类型/文案/纯函数/编排唯一来源）：
 * - PHASE_TEXT 自 VideoSaver 迁入（进度阶段 → 中文说明唯一来源）；与 App.tsx 批量 PDF 的
 *   同名常量互不相干（不同域不同映射——设计 §5-6 禁止合并/混淆）；
 * - 文案常量与组装函数：PRD §6 定稿逐字单点（组件零内联字面量——设计 §8 文案单点纪律）；
 * - runLinkDownload 编排主体：自 VideoSaver.doSave 链接分支逐语义迁移（设计 D2）——
 *   建条目/挂载 → 下载入库 → 正文写入 → 终态收敛（唯一收敛点）；依赖注入可测（VideoTaskDeps）；
 * - appendToNote 自 VideoSaver 迁入模块（本地 copy/ref 分支共用，行为逐字不变——设计 D2）。
 */
import { kb, KbError } from '../api/kb';
import type { AppState } from '../state/store';
import { CANCELLED_MESSAGE } from '../../shared/cancel';
import { buildMusicMvNoteBody, buildMusicNoteBody, buildVideoNoteBody, clipText } from '../../shared/video-note';
import type { NoteType, VideoInfo, VideoProgress } from '../../shared/types';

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

// ---- 编排（设计 D2：自 VideoSaver.doSave 链接分支逐语义迁移；依赖注入可测） ----

/** 渲染层 kb API 类型（api/kb.ts 统一入口：拆 IPC 信封 + KbError 中文异常） */
export type KbApi = typeof kb;

/** appendToNote 所需笔记读写面（KbApi 子集——编排单测注入口径） */
export type NoteAppender = Pick<KbApi, 'readNote' | 'updateNote'>;

/** 编排依赖注入面（store 动作传真实依赖；单测注入 mock 覆盖全分支——设计 D2） */
export interface VideoTaskDeps {
  /** 渲染层 kb API（建条目/下载入库/正文读写/空条目清理） */
  kbApi: KbApi;
  /** store.set 浅合并补丁（任务态/终态消息/对话框收起） */
  setStore: (patch: Partial<AppState>) => void;
  /** store.getSnapshot（既有笔记查找 + 当前任务态读取） */
  getSnapshot: () => AppState;
  /** 笔记列表刷新（成功/取消终态共用——watcher 之外即时呈现） */
  refreshNotes: () => Promise<void>;
}

/** 向已有笔记正文追加内容（读-改-写，带最新 mtime 基准——自 VideoSaver 逐字迁入；
 *  本地 copy/ref 分支与链接编排共用，消除重复；kbApi 缺省真实 kb，编排单测注入桩） */
export async function appendToNote(noteId: string, appendText: string, kbApi: NoteAppender = kb): Promise<void> {
  const { note, mtimeMs } = await kbApi.readNote(noteId);
  const patch = {
    ...note,
    body: `${note.body}${appendText}`
  };
  await kbApi.updateNote(noteId, patch, mtimeMs);
}

/**
 * 链接下载编排主体（唯一终态收敛点——设计 D2/§8）：
 * 1. 目标解析：新建条目（meta 镜像现状，createdNoteId 入任务态——替代组件 useRef，卸载不丢）
 *    或挂载既有笔记（store 快照查找，不存在即失败终态）；
 * 2. 下载入库：kind=music → 提取 MP3；video/mv → 下载转 MP4（现状 isAudioOnly 判定折叠进 kind，三分支语义等价）；
 * 3. 正文写入：既有 shared/video-note 纯函数三分支 + appendToNote（读-改-写带 mtime）；
 * 4. 终态收敛：成功 → refreshNotes + 成功文案 + 收起对话框 + task=success；
 *    取消 → 仅新建条目 discard（失败静默）+ refreshNotes + 「已取消」+ task=cancelled；
 *    失败 → 中文原因透传 + task=failed（空条目保留）。
 * 取消清理语义逐字镜像现状（设计 §5-2 事实锁定，不顺手扩展）：仅 cancelled 分支丢弃新建空条目、
 * 失败终态保留空条目（用户可手动删）、挂载场景 createdNoteId=null 零触碰。
 * 本函数不抛出——一切异常在内部收敛为终态（调用方 startVideoDownload 无需 try/catch）。
 */
export async function runLinkDownload(req: LinkDownloadRequest, deps: VideoTaskDeps): Promise<void> {
  /** 任务态补丁（仅任务存在时写入——createdNoteId/终态唯一载体） */
  const patchTask = (patch: Partial<VideoDownloadTask>): void => {
    const cur = deps.getSnapshot().videoDownloadTask;
    if (cur === null) return;
    deps.setStore({ videoDownloadTask: { ...cur, ...patch } });
  };
  try {
    // 1. 目标笔记：新建条目 或 选用既有条目（meta 镜像现状 VideoSaver 链接分支）
    let noteRel: string;
    let noteId: string;
    if (req.target === 'new') {
      const entryType: NoteType = req.kind === 'video' ? 'video' : 'music';
      const created = await deps.kbApi.createNote({
        meta: {
          id: '',
          type: entryType,
          title: req.noteTitle,
          tags: req.tags,
          url: req.webpageUrl ?? req.url,
          summary: clipText(req.description, 200),
          createdAt: '',
          updatedAt: ''
        },
        body: '',
        relativePath: '',
        absolutePath: undefined
      });
      noteRel = created.relativePath;
      noteId = created.meta.id;
      // 新建条目 id 记入任务态：取消时清理这个空条目（挂载既有笔记时不动——createdNoteId 保持 null）
      patchTask({ createdNoteId: noteId });
    } else {
      const existing = deps.getSnapshot().notes.find((n) => n.meta.id === req.targetNoteId);
      if (!existing) throw new Error('目标笔记不存在，请刷新后重试');
      noteRel = existing.relativePath;
      noteId = existing.meta.id;
    }

    // 2. 下载入库：音频→提取 MP3 / 视频与 MV→下载转 MP4
    const rel =
      req.kind === 'music'
        ? await deps.kbApi.videoAudioDownloadCopy(req.url, noteRel)
        : await deps.kbApi.videoDownloadCopy(req.url, noteRel);

    // 3. 正文写入：信息块 + 内容简介 + 播放引用（kind 三分支镜像现状 isMusic/isAudioOnly 判定）
    const body =
      req.kind === 'music'
        ? buildMusicNoteBody(req.info, rel)
        : req.kind === 'mv'
          ? buildMusicMvNoteBody(req.info, rel)
          : buildVideoNoteBody(req.info, rel);
    await appendToNote(noteId, `\n${body}`, deps.kbApi);

    // 4a. 终态收敛（成功）：刷新列表 + 成功文案 + 收起对话框 + 任务终态
    await deps.refreshNotes();
    deps.setStore({
      videoSaverOpen: false,
      statusMessage: { kind: 'info', text: buildTerminalSuccessText(req.kind) }
    });
    patchTask({ status: 'success' });
  } catch (err) {
    // 4b. 终态收敛（取消/失败）——清理语义逐字镜像现状（设计 §5-2 事实锁定）：
    // 仅取消分支丢弃新建空条目（清理失败静默——条目留在列表，用户可手动删）；失败保留空条目；挂载零触碰
    const cancelled = err instanceof KbError && err.message === CANCELLED_MESSAGE;
    if (cancelled) {
      const cur = deps.getSnapshot().videoDownloadTask;
      const createdId = cur?.createdNoteId ?? null;
      if (createdId !== null) {
        // 用后置 null：清理只在取消分支单点发生，双入口（对话框/状态栏）并发点击天然幂等
        patchTask({ createdNoteId: null });
        try {
          await deps.kbApi.videoDiscardNote(createdId);
        } catch {
          // 清理失败不掩盖取消结果：条目留在列表，用户可手动删除
        }
      }
      await deps.refreshNotes();
      deps.setStore({ statusMessage: { kind: 'info', text: CANCELLED_MESSAGE } });
    } else {
      // 失败：既有中文 CoreError 消息原样透传（不新造包装——PRD §6-4）
      deps.setStore({ statusMessage: { kind: 'error', text: err instanceof Error ? err.message : String(err) } });
    }
    patchTask({ status: cancelled ? 'cancelled' : 'failed' });
  }
}