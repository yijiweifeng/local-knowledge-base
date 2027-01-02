/**
 * 渲染层 IPC 封装：window.kb 的类型化包装。
 * - 统一拆信封：ok=false 时抛出 KbError（携带错误码，CONFLICT 等可被 UI 捕获处理）
 * - toMediaUrl：知识库内相对路径 → kbmedia 协议 URL（Tauri 平台面：Windows workaround 形态 / 其余 kbmedia://localhost）
 */
import type {
  AiAskPayload,
  AiCancelPayload,
  AiStreamEvent,
  BackupDirPayload,
  BackupRunTotal,
  BulkStartPayload,
  BulkStartResult,
  BulkUndoPayload,
  CleanOrphanResult,
  ClipFetchPayload,
  ClipFetchResult,
  ClipSavePayload,
  ConfigPatch,
  DialogChooseDirOptions,
  ExportHtmlPayload,
  ExportHtmlResult,
  ImportRunPayload,
  ImportScanPayload,
  IpcErrorCode,
  IpcResult,
  NoteListFilter,
  NoteListPayload,
  NoteReadResult,
  PrefsSetSmartFoldersPayload,
  PrefsViewStatePayload,
  ReportErrorPayload,
  UpdateCheckResult,
  SiyuanConfirmPayload,
  SiyuanGetAssociationsPayload,
  SiyuanStartPayload,
  SrsDueResult,
  SrsGradeResult,
  TagGovernPayload,
  TemplateCreatePayload,
  TemplateEntry,
  VideoDownloadCopyPayload
} from '../../shared/ipc';
import type { SrsGrade } from '../../shared/srs';
import type { RelatedItem } from '../../shared/related-notes';
import { recordNoteListSummary, recordNoteReadSummary } from '../lib/summary-state';
import { recordViewStateSlice } from '../lib/view-state';
import type {
  AppConfigPublic,
  BackupProgressEvent,
  BulkProgress,
  BulkTrashCounts,
  FetchMeta,
  FrontMatter,
  HistoryEntry,
  HistorySource,
  ImportProgressEvent,
  ImportScanResult,
  McpStatus,
  Note,
  PrefsData,
  RenameRefsResult,
  RestorePreview,
  SearchHit,
  SiyuanConnectionResult,
  SiyuanNotebook,
  StorageReport,
  SyncAssociation,
  SyncOverview,
  SyncProgress,
  SyncRunSnapshot,
  TagGovernResult,
  VideoInfo,
  VideoProgress
} from '../../shared/types';

// ConfigPatch 契约集中在 shared/ipc.ts，此处转出供组件统一引用
export type { ConfigPatch };

/** 携带 IPC 错误码的业务异常 */
export class KbError extends Error {
  constructor(
    readonly code: IpcErrorCode,
    message: string
  ) {
    super(message);
    this.name = 'KbError';
  }
}

/** 拆 IPC 信封；失败抛 KbError（接受 preload 返回的 Promise） */
async function unwrap<T>(resultPromise: Promise<IpcResult<T>>): Promise<T> {
  const result = await resultPromise;
  if (result.ok) return result.data;
  throw new KbError(result.error.code, result.error.message);
}

/** 取 preload 暴露的白名单 API */
function api(): Window['kb'] {
  if (!window.kb) {
    throw new KbError('INTERNAL', 'preload API 未就绪（window.kb 缺失），请检查 preload 配置');
  }
  return window.kb;
}

/** 渲染层统一调用入口（全部返回业务数据，异常走 KbError） */
export const kb = {
  // ---- 笔记 ----
  /** 新建笔记 */
  createNote(note: Note): Promise<Note> {
    return unwrap(api().noteCreate(note));
  },
  /** 读取笔记 + 文件 mtime（乐观锁基准）（0.17.0 批次 1 C92：autoSummary 记录面——详情路径
   *  读侧 mtime 兜底产出经 lib/summary-state 单条目覆盖（详情摘要行消费面，较列装载新）；
   *  旧形状信封（无 autoSummary 键——既有测试 mock 登记面）缺键零记录回归零） */
  readNote(id: string): Promise<NoteReadResult> {
    return unwrap<NoteReadResult>(api().noteRead(id)).then((result) => {
      if ('autoSummary' in result) {
        recordNoteReadSummary(id, result.autoSummary ?? null);
      }
      return result;
    });
  },
  /** 更新笔记（baseMtimeMs 不一致时抛 KbError(CONFLICT)） */
  updateNote(id: string, patch: Note, baseMtimeMs: number): Promise<Note> {
    return unwrap(api().noteUpdate({ id, patch, baseMtimeMs }));
  },
  /** 删除笔记 */
  deleteNote(id: string): Promise<void> {
    return unwrap<void>(api().noteDelete(id));
  },
  /** 重命名引用批量同步（0.13.0 批次 5-2 C43；返回成功/失败计数 + 逐条 issues 简体中文） */
  noteRewriteRefs(payload: { ids: string[]; oldTitle: string; newTitle: string }): Promise<RenameRefsResult> {
    return unwrap<RenameRefsResult>(api().noteRewriteRefs(payload));
  },
  /** 在文件夹中显示笔记文件（0.13.0 批次 5-2 C52；主进程 shell.showItemInFolder，失败中文信封） */
  revealNoteFile(id: string): Promise<void> {
    return unwrap<void>(api().noteReveal(id));
  },
  /** 复制笔记绝对路径到剪贴板（0.13.0 批次 5-2 C52；主进程 clipboard.writeText） */
  copyNotePath(id: string): Promise<void> {
    return unwrap<void>(api().noteCopyPath(id));
  },
  /** 相关笔记 top-N（0.17.0 批次 1 C88；只读零写入——shared/related-notes.ts 纯函数共现计算；
   *  笔记不存在抛 KbError(NOT_FOUND) 中文信封；批 1 唯一新增频道 note:related） */
  noteRelated(id: string): Promise<RelatedItem[]> {
    return unwrap<RelatedItem[]>(api().noteRelated(id));
  },
  /** 笔记列表（可按类型/标签过滤）（0.17.0 批次 1 C92 载荷拆包——system-design §5.3：
   *  Note[] → NoteListPayload 形状切换；notes 回既有 Note[] 消费面（store.refreshNotes
   *  等调用方零改动），autoSummaries/summaryGen 经 lib/summary-state 记录面达组件
   *  （store.ts 零触碰纪律——C83/C88 组件本地瞬态先例同族）。Array.isArray 兼容分支 =
   *  既有测试 mock 旧形状信封登记面（测试文件零触碰纪律）——主进程恒发新形状；
   *  旧形状记录空切片 = 消费面回落链现状零回归） */
  listNotes(filter?: NoteListFilter): Promise<Note[]> {
    return unwrap<NoteListPayload | Note[]>(api().noteList(filter)).then((data) => {
      if (Array.isArray(data)) {
        recordNoteListSummary({});
        return data;
      }
      recordNoteListSummary({ autoSummaries: data.autoSummaries, summaryGen: data.summaryGen });
      return data.notes;
    });
  },
  /** 按标签列笔记 */
  listByTag(tag: string): Promise<Note[]> {
    return unwrap<Note[]>(api().noteListByTag(tag));
  },
  /** 整篇加密笔记（0.21.0 iter-1 C106——expert-team-21 易用性专项；system-design §1.6 类型化
   *  包装；主侧信封回 {noteId} 而 UI 面无数据消费 = unwrap 后落 undefined（设计字面
   *  unwrap<void> 与 IpcResult<{noteId:string}> 泛型不合——偏差登记 ITERATION-NOTES）；
   *  失败 KbError 词族（VALIDATION 空 ID/空口令/已加密拒绝 · INTERNAL 主侧写盘失败） */
  noteEncrypt(noteId: string, passphrase: string): Promise<void> {
    return unwrap(api().noteEncrypt({ noteId, passphrase })).then(() => undefined);
  },
  /** 解密/解锁笔记（mode 缺省 'unlock' 会话解锁——正文经 note:read 重读透明解密可达；
   *  'decrypt' = 文件级解密落盘还原明文；0.21.0 iter-1 C106 同包装纪律；失败 KbError 三分类
   *  词族（VALIDATION「密钥不正确」/ INTERNAL 密文损坏·不支持版本/明文拒绝「笔记未加密」） */
  noteDecrypt(noteId: string, passphrase: string, mode?: 'unlock' | 'decrypt'): Promise<void> {
    return unwrap(api().noteDecrypt({ noteId, passphrase, mode })).then(() => undefined);
  },

  // ---- 链接收藏 ----
  /** 抓取网页元信息；抓取失败返回 null（UI 转手动填写） */
  fetchLinkMeta(url: string): Promise<FetchMeta | null> {
    return unwrap<FetchMeta | null>(api().linkFetch(url));
  },
  /** 保存链接（meta 为用户已填/抓取补全字段） */
  saveLink(url: string, meta: Partial<FrontMatter>): Promise<Note> {
    return unwrap(api().linkSave({ url, meta }));
  },
  /** 手动降级保存链接 */
  saveLinkManual(meta: FrontMatter): Promise<Note> {
    return unwrap(api().linkSaveManual(meta));
  },

  // ---- 标签 ----
  listTags(): Promise<string[]> {
    return unwrap<string[]>(api().tagList());
  },

  // ---- 标签治理（0.12.0 批次 5-1 C40）----
  /** 标签重命名（target 已存在于全量标签集 → core 自动转合并语义 OQ5；占用中/空/同名抛 KbError(VALIDATION) 中文） */
  tagRename(payload: TagGovernPayload): Promise<TagGovernResult> {
    return unwrap<TagGovernResult>(api().tagRename(payload));
  },
  /** 标签合并（source 在每篇中被 target 替换；已含 target 者仅移除 source——去重；同校验） */
  tagMerge(payload: TagGovernPayload): Promise<TagGovernResult> {
    return unwrap<TagGovernResult>(api().tagMerge(payload));
  },

  // ---- 检索 ----
  search(q: string): Promise<SearchHit[]> {
    return unwrap<SearchHit[]>(api().searchQuery(q));
  },

  // ---- 媒体 ----
  /** 保存图片：File/Blob → 二进制 → IPC；返回 media/ 下相对路径 */
  async saveImage(noteRel: string, file: Blob, ext?: string): Promise<string> {
    const buffer = await file.arrayBuffer();
    return unwrap<string>(api().mediaSaveImage({ noteRel, data: new Uint8Array(buffer), ext }));
  },
  /** 拖拽/粘贴视频音频 bytes 落盘（0.14.0 批次 3 C59）：File → arrayBuffer → Uint8Array
   *  结构化克隆（saveImage 包装同款）→ media/videos|audio 落盘；返回媒体相对路径 */
  async saveMediaBytes(params: { noteRel: string; kind: 'video' | 'audio'; fileName: string; file: Blob }): Promise<string> {
    const buffer = await params.file.arrayBuffer();
    return unwrap<string>(api().mediaSaveMediaBytes({
      noteRel: params.noteRel,
      kind: params.kind,
      fileName: params.fileName,
      data: new Uint8Array(buffer)
    }));
  },
  /** 复制视频到知识库；返回相对路径 */
  saveVideoCopy(srcPath: string, noteRel: string): Promise<string> {
    return unwrap<string>(api().mediaSaveVideoCopy({ srcPath, noteRel }));
  },
  /** 视频引用模式：返回 file:// URI（不落盘） */
  saveVideoRef(srcPath: string): Promise<string> {
    return unwrap<string>(api().mediaSaveVideoRef(srcPath));
  },
  /** 弹出文件选择框选视频；取消返回 null */
  pickVideo(): Promise<string | null> {
    return unwrap<string | null>(api().mediaPickVideo());
  },

  // ---- 链接视频一键下载 ----
  /** 解析视频链接元数据（首次调用会自动下载 yt-dlp/ffmpeg 引擎，进度经 onVideoProgress 推送） */
  videoParse(url: string): Promise<VideoInfo> {
    return unwrap<VideoInfo>(api().videoParse(url));
  },
  /** 下载链接视频（转 MP4）并复制入库；返回 media/ 下相对路径 */
  videoDownloadCopy(url: string, noteRel: string): Promise<string> {
    const payload: VideoDownloadCopyPayload = { url, noteRel };
    return unwrap<string>(api().videoDownloadCopy(payload));
  },
  /** 下载链接音频（提取转 MP3）并复制入库；返回 media/audio/ 下相对路径 */
  videoAudioDownloadCopy(url: string, noteRel: string): Promise<string> {
    const payload: VideoDownloadCopyPayload = { url, noteRel };
    return unwrap<string>(api().videoAudioDownloadCopy(payload));
  },
  /** 取消进行中的引擎下载/解析/视频下载任务（含「保存到知识库」复制阶段） */
  videoCancel(): Promise<void> {
    return unwrap<void>(api().videoCancel());
  },
  /** 下载被取消后丢弃本次保存新建的空条目（回收站软删除；目标笔记不受影响） */
  videoDiscardNote(id: string): Promise<void> {
    return unwrap<void>(api().videoDiscardNote(id));
  },
  /** 订阅视频下载/引擎准备进度推送，返回取消订阅函数 */
  onVideoProgress(callback: (progress: VideoProgress) => void): () => void {
    return api().onVideoProgress(callback);
  },

  // ---- 回收站 / 存储体检 ----
  /** 回收站笔记列表（软删除落点 .trash/） */
  listTrashNotes(): Promise<Note[]> {
    return unwrap<Note[]>(api().noteListTrash());
  },
  /** 回收站笔记还原（移回 notes/） */
  restoreNote(id: string): Promise<Note> {
    return unwrap<Note>(api().noteRestore(id));
  },
  /** 存储体检报告（三目录字节数 + 笔记/回收站计数 + 孤儿媒体清单） */
  storageInspect(): Promise<StorageReport> {
    return unwrap<StorageReport>(api().storageInspect());
  },
  /** 孤儿媒体清理（移入 .trash/media/，可恢复不永久删）；返回移入数量 */
  cleanOrphanMedia(): Promise<CleanOrphanResult> {
    return unwrap<CleanOrphanResult>(api().cleanOrphanMedia());
  },
  /** 清空回收站（永久删除 .trash/ 内容，保留目录结构） */
  emptyTrash(): Promise<void> {
    return unwrap<void>(api().emptyTrash());
  },

  // ---- 配置 ----
  getConfig(): Promise<AppConfigPublic> {
    return unwrap<AppConfigPublic>(api().configGet());
  },
  setConfig(patch: ConfigPatch): Promise<AppConfigPublic> {
    return unwrap<AppConfigPublic>(api().configSet(patch));
  },
  /** 弹出目录选择框（缺省选知识库根目录；options 可定制标题与默认目录）；取消返回 null */
  chooseDir(options?: DialogChooseDirOptions): Promise<string | null> {
    return unwrap<string | null>(api().dialogChooseDir(options));
  },

  // ---- MCP ----
  mcpStart(): Promise<McpStatus> {
    return unwrap<McpStatus>(api().mcpStart());
  },
  mcpStop(): Promise<McpStatus> {
    return unwrap<McpStatus>(api().mcpStop());
  },
  mcpStatus(): Promise<McpStatus> {
    return unwrap<McpStatus>(api().mcpStatus());
  },

  // ---- 事件订阅 ----
  /**
   * 订阅知识库目录外部变更（如 Agent 经 MCP 写入），返回取消订阅函数。
   */
  onKbChanged(callback: (files: string[]) => void): () => void {
    return api().onKbChanged(callback);
  },
  // ---- 退出路径草稿保护（0.16.0 批次 5 T08 C75）----
  /** 订阅窗口关闭裁决请求（App.tsx 接线；D5③ 同步分流裁决入口） */
  onWindowCloseRequest(callback: () => void): () => void {
    return api().onWindowCloseRequest(callback);
  },
  /** 应答退出放行裁决（true 放行 / false 保持窗口） */
  windowCloseRespond(payload: { allow: boolean }): Promise<void> {
    return api().windowCloseRespond(payload);
  },

  // ---- 思源笔记同步（0.6.0）----
  /** 测试连接（用已保存的地址与 Token；只读/版本过低同样返回结果并视为未通过） */
  siyuanTestConnection(): Promise<SiyuanConnectionResult> {
    return unwrap<SiyuanConnectionResult>(api().siyuanTestConnection());
  },
  /** 笔记本列表（含已关闭/已加密标记） */
  siyuanListNotebooks(): Promise<SiyuanNotebook[]> {
    return unwrap<SiyuanNotebook[]>(api().siyuanListNotebooks());
  },
  /** 新建笔记本（仅用户点击「新建专用笔记本」时调用） */
  siyuanCreateNotebook(name: string): Promise<SiyuanNotebook> {
    return unwrap<SiyuanNotebook>(api().siyuanCreateNotebook(name));
  },
  /** 发起同步：预检后返回快照；命中保护条件时 state=waiting-confirm，等 siyuanConfirm */
  siyuanStart(payload: SiyuanStartPayload): Promise<SyncRunSnapshot> {
    return unwrap<SyncRunSnapshot>(api().siyuanStart(payload));
  },
  /** 确认 waiting-confirm 的运行（decision/targetNotebookId/overwriteWithRefs 语义见载荷注释） */
  siyuanConfirm(payload: SiyuanConfirmPayload): Promise<SyncRunSnapshot> {
    return unwrap<SyncRunSnapshot>(api().siyuanConfirm(payload));
  },
  /** 取消运行（runId 不匹配或无运行时为空操作） */
  siyuanCancel(runId: string): Promise<void> {
    return unwrap<void>(api().siyuanCancel({ runId }));
  },
  /** 同步总览：运行态 + 最近 20 次汇总 + 自动推送常驻提示 */
  siyuanGetOverview(): Promise<SyncOverview> {
    return unwrap<SyncOverview>(api().siyuanGetOverview());
  },
  /** 批量取笔记的思源关联信息；未同步的笔记不在返回对象中 */
  siyuanGetAssociations(ids: string[]): Promise<Record<string, SyncAssociation>> {
    const payload: SiyuanGetAssociationsPayload = { ids };
    return unwrap<Record<string, SyncAssociation>>(api().siyuanGetAssociations(payload));
  },
  /** 订阅同步进度推送（节流每 300ms 至多一条），返回取消订阅函数 */
  onSyncProgress(callback: (progress: SyncProgress) => void): () => void {
    return api().onSyncProgress(callback);
  },

  // ---- 批量操作（0.7.0）----
  /** 发起批量操作：立即返回 runId+total；执行结果经 onBulkProgress 终态推送送达 */
  bulkStart(payload: BulkStartPayload): Promise<BulkStartResult> {
    return unwrap<BulkStartResult>(api().bulkStart(payload));
  },
  /** 取消进行中的批量操作（runId 不匹配或无运行时为空操作） */
  bulkCancel(runId: string): Promise<void> {
    return unwrap<void>(api().bulkCancel({ runId }));
  },
  /** 回收站计数（笔记数 + 媒体数；清空回收站确认弹窗用） */
  bulkTrashCounts(): Promise<BulkTrashCounts> {
    return unwrap<BulkTrashCounts>(api().bulkTrashCounts());
  },
  /** 在系统文件管理器中打开导出目录（P1-02） */
  bulkReveal(dir: string): Promise<void> {
    return unwrap<void>(api().bulkReveal({ dir }));
  },
  /** 批量撤销（0.10.0 批次 3 C27：立即返回 runId+total；终态经 onBulkProgress 推送 operation:'undo'） */
  bulkUndo(payload: BulkUndoPayload): Promise<BulkStartResult> {
    return unwrap<BulkStartResult>(api().bulkUndo(payload));
  },
  /** 订阅批量操作进度推送，返回取消订阅函数 */
  onBulkProgress(callback: (progress: BulkProgress) => void): () => void {
    return api().onBulkProgress(callback);
  },

  // ---- 置顶与最近（0.8.0 C25）----
  /** 获取置顶与最近数据（recent 已按 notes/<id>.md 存在性剪枝）；0.18.0 批 2 C85：拆包点记录
   *  viewState 切片（lib/view-state recordViewStateSlice——summary-state recordNoteListSummary 同款
   *  拆包记录面，store 零涉入；缺键/旧形状信封回落默认 list/table——零键增量） */
  prefsGet(): Promise<PrefsData> {
    return unwrap<PrefsData>(api().prefsGet()).then((data) => {
      recordViewStateSlice(data.viewState);
      return data;
    });
  },
  /** 切换笔记置顶（返回更新后的数据；id 非法抛 KbError(VALIDATION)） */
  prefsTogglePin(id: string): Promise<PrefsData> {
    return unwrap<PrefsData>(api().prefsTogglePin(id));
  },
  /** 记录最近访问（MRU 去重前置 + 容量截断 + 剪枝；返回更新后的数据） */
  prefsRecordRecent(id: string): Promise<PrefsData> {
    return unwrap<PrefsData>(api().prefsRecordRecent(id));
  },
  /** 设置标签颜色（0.13.0 批次 5-2 C46；colorKey null/空串 = 清除；返回更新后的数据） */
  prefsSetTagColor(tag: string, colorKey: string | null): Promise<PrefsData> {
    return unwrap<PrefsData>(api().prefsSetTagColor({ tag, colorKey }));
  },
  /** 设置笔记颜色（0.35.0 expert-team-25 it5；color null/空串 = 清除；返回更新后的数据） */
  prefsSetNoteColor(id: string, color: string | null): Promise<PrefsData> {
    return unwrap<PrefsData>(api().prefsSetNoteColor({ id, color }));
  },
  /** 记录搜索词（0.13.0 批次 5-2 C47；trim 空不写入；返回更新后的数据） */
  recordQuery(query: string): Promise<PrefsData> {
    return unwrap<PrefsData>(api().prefsRecordQuery({ query }));
  },
  /** 清除搜索历史（0.13.0 批次 5-2 C47；queries 置空落盘） */
  clearQueries(): Promise<PrefsData> {
    return unwrap<PrefsData>(api().prefsRecordQuery({ clear: true }));
  },
  /** 删除单条搜索历史（0.14.0 批次 3 C61；trim 空/不存在项原样返回；返回更新后的数据） */
  removeQuery(query: string): Promise<PrefsData> {
    return unwrap<PrefsData>(api().prefsRemoveQuery({ query }));
  },
  /** 锁定/解锁笔记（0.14.0 批次 3 C55；id 非法抛 KbError(VALIDATION)；幂等；返回更新后的数据） */
  prefsSetLock(id: string, locked: boolean): Promise<PrefsData> {
    return unwrap<PrefsData>(api().prefsSetLock({ id, locked }));
  },
  /** 设置媒体播放状态（iter50-post5 媒体播放增强；部分合并——positions/volume 省略 = 保持当前值；
   *  皆缺/皆非法原样返回不落盘；受控例外唯一新频道 prefs:setMediaState，C75 先例） */
  prefsSetMediaState(payload: { positions?: Record<string, number>; volume?: number }): Promise<PrefsData> {
    return unwrap<PrefsData>(api().prefsSetMediaState(payload));
  },
  /** 设置视图态（0.18.0 批 2 C85/C84；部分合并——viewMode/dbSubView 省略 = 保持当前值；非法值服务端
   *  字段级回落 list/table；皆缺原样返回不落盘；批 2 唯一新增频道 prefs:setViewState，batch2 §7.1 受控登记；
   *  返回更新后的数据。lib/view-state setViewMode/setDbSubView fire-and-forget 调用面） */
  prefsSetViewState(payload: PrefsViewStatePayload): Promise<PrefsData> {
    return unwrap<PrefsData>(api().prefsSetViewState(payload));
  },
  /** 设置智能文件夹（expert-team-25 it3 v0.33.0——全量替换；服务端 normalizeSmartFolders 宽松
   *  normalize；受控新频道 prefs:setSmartFolders，PrefsSetViewState 先例族登记；返回更新后的
   *  数据。lib/smart-folders addSmartFolder/removeSmartFolders fire-and-forget 调用面） */
  prefsSetSmartFolders(payload: PrefsSetSmartFoldersPayload): Promise<PrefsData> {
    return unwrap<PrefsData>(api().prefsSetSmartFolders(payload));
  },

  // ---- 本地版本历史（0.10.0 批次 3 C05）----
  /** 快照列表（倒序新→旧；目录缺失/损坏 → 空列表；noteId 非法抛 KbError(VALIDATION)） */
  historyList(noteId: string): Promise<HistoryEntry[]> {
    return unwrap<HistoryEntry[]>(api().historyList({ noteId }));
  },
  /** 快照正文读取（面板只读预览；缺失/损坏抛 KbError(NOT_FOUND) 中文） */
  async historyRead(noteId: string, file: string): Promise<string> {
    const { body } = await unwrap<{ body: string }>(api().historyRead({ noteId, file }));
    return body;
  },
  /** 手动快照（恒写不去重；source 缺省 manual；返回新条目） */
  historyCreate(noteId: string, source?: HistorySource): Promise<HistoryEntry> {
    return unwrap<HistoryEntry>(api().historyCreate({ noteId, source }));
  },
  /** 还原到指定版本（还原前自动安全快照；mtime 冲突抛 KbError(CONFLICT) 由 UI 确认流处理） */
  historyRestore(noteId: string, file: string): Promise<Note> {
    return unwrap<Note>(api().historyRestore({ noteId, file }));
  },

  // ---- 笔记模板（0.10.0 批次 3 C04）----
  /** 自定义模板列表（.kbmeta/templates/*.md；目录缺失 → 空列表；list 携带 body——UNCLEAR-4） */
  templateList(): Promise<TemplateEntry[]> {
    return unwrap<TemplateEntry[]>(api().templateList());
  },
  /** 创建模板（同名且未确认覆盖抛 KbError(CONFLICT)——UI 确认后以 overwrite:true 重试） */
  templateCreate(name: string, content: string, overwrite?: boolean): Promise<TemplateEntry> {
    const payload: TemplateCreatePayload = { name, content };
    if (overwrite !== undefined) payload.overwrite = overwrite;
    return unwrap<TemplateEntry>(api().templateCreate(payload));
  },

  // ---- 一键全库备份（0.11.0 批次 4 C06）----
  /** 发起备份：返回枚举总数；执行期间进度与终态经 onBackupProgress 推送送达；占用中抛 KbError(VALIDATION) 中文 */
  backupStart(payload: BackupDirPayload): Promise<BackupRunTotal> {
    return unwrap<BackupRunTotal>(api().backupStart(payload));
  },
  /** 取消进行中的备份/还原任务（幂等；终态经 onBackupProgress 推送表达，取消不走错误信封） */
  backupCancel(): Promise<void> {
    return unwrap<void>(api().backupCancel());
  },
  /** 还原预览：manifest 门禁 + 统计（valid=false 拒绝，reason 简体中文；只读不触碰库） */
  backupRestorePreview(dir: string): Promise<RestorePreview> {
    const payload: BackupDirPayload = { dir };
    return unwrap<RestorePreview>(api().backupRestorePreview(payload));
  },
  /** 发起还原：返回总数；终态经 onBackupProgress 推送送达；占用中（与备份互斥）抛 KbError(VALIDATION) */
  backupRestore(dir: string): Promise<BackupRunTotal> {
    const payload: BackupDirPayload = { dir };
    return unwrap<BackupRunTotal>(api().backupRestore(payload));
  },
  /** 订阅备份/还原进度推送（执行期间逐条；终态附 result 与摘要），返回取消订阅函数 */
  onBackupProgress(callback: (progress: BackupProgressEvent) => void): () => void {
    return api().onBackupProgress(callback);
  },

  // ---- 导入生态（0.11.0 批次 4 C10）----
  /** 扫描导入源：返回预览统计（文件数/样本/媒体引用/同名计数/警示；只读源文件夹） */
  importScan(dir: string): Promise<ImportScanResult> {
    const payload: ImportScanPayload = { dir };
    return unwrap<ImportScanResult>(api().importScan(payload));
  },
  /** 发起导入：dir/file 二选一（校验失败抛 KbError(VALIDATION) 中文）；终态经 onImportProgress 推送送达 */
  importRun(payload: ImportRunPayload): Promise<{ total: number }> {
    return unwrap<{ total: number }>(api().importRun(payload));
  },
  /** 取消进行中的导入任务（幂等；终态经 onImportProgress 推送表达，取消不走错误信封） */
  importCancel(): Promise<void> {
    return unwrap<void>(api().importCancel());
  },
  /** 弹出单文件选择框（Markdown 过滤）；取消返回 null */
  importPickFile(): Promise<string | null> {
    return unwrap<string | null>(api().importPickFile());
  },
  /** 订阅导入进度推送（执行期间逐条；终态附 result 与摘要），返回取消订阅函数 */
  onImportProgress(callback: (progress: ImportProgressEvent) => void): () => void {
    return api().onImportProgress(callback);
  },

  // ---- 单篇 HTML 导出（0.11.0 批次 4 C11）----
  /** 导出当前笔记为自包含 HTML：主进程命名规划 + SafeFs 原子写；返回落盘文件名 */
  exportHtml(payload: ExportHtmlPayload): Promise<ExportHtmlResult> {
    return unwrap<ExportHtmlResult>(api().exportHtml(payload));
  },
  /** 导出当前笔记为 PDF（0.14.0 批次 3 C60）：主进程隐藏窗口 printToPDF + 保存对话框；
   *  返回落盘文件名；null = 用户取消保存对话框（静默——dialog cancel 语义不落错误） */
  async exportPdf(payload: { title: string; noteId: string; html: string; lastDir?: string; dir?: string }): Promise<{ fileName: string } | null> {
    return unwrap<{ fileName: string } | null>(api().noteExportPdf(payload));
  },

  // ---- AI 问答（0.19.0 批 3 C95——aiAsk/aiCancel invoke 拆信封；onAiStream 推送直通
  //  （App.tsx App 级常驻订阅路由 lib/ai-view-state——onImportProgress 先例同款零拆包）；
  //  ADR-004 主进程代理面：密钥永不出主进程，渲染层仅受理信封与流事件）----
  /** AI 提问受理（ai:ask——受理信封 {requestId}；流式内容经 onAiStream 推送送达） */
  aiAsk(payload: AiAskPayload): Promise<{ requestId: string }> {
    return unwrap<{ requestId: string }>(api().aiAsk(payload));
  },
  /** AI 流中止（ai:cancel——幂等 no-op；EARS「可取消」） */
  aiCancel(payload: AiCancelPayload): Promise<void> {
    return unwrap<void>(api().aiCancel(payload));
  },
  /** 订阅 AI 流式 chunk 推送（第 8 条推送频道——取消订阅函数返回，onImportProgress 先例同款） */
  onAiStream(callback: (event: AiStreamEvent) => void): () => void {
    return api().onAiStream(callback);
  },

  // ---- 网页剪藏（0.19.0 批 3 C109——clipFetch/clipSave invoke 拆信封；编排归
  //  main/clip-service：媒体本地化 main 直调 media-service 选型 §7.3 登记——渲染层零出网面，
  //  图片下载仅发生于保存动作（预览面零网络裁定 §4.2/§4.6））----
  /** 网页剪藏抓取（clip:fetch——URL 非法 KbError VALIDATION 中文；抓取失败降级 ok 信封
   *  degraded 面在 data 承载非异常——渲染层状态分派数据面） */
  clipFetch(payload: ClipFetchPayload): Promise<ClipFetchResult> {
    return unwrap<ClipFetchResult>(api().clipFetch(payload));
  },
  /** 网页剪藏保存（clip:save——§4.5 写序编排终态 Note；降级面 link 型元数据笔记同信封） */
  clipSave(payload: ClipSavePayload): Promise<Note> {
    return unwrap<Note>(api().clipSave(payload));
  },

  // ---- 闪卡与间隔重复（0.21.0 expert-team-21 iter-3 C105——srs 族小节；system-design §3.4
  //  签名锁定；IPC 93 频道零新增——既有 srs:due/srs:grade 频道渲染层包装，preload 白名单
  //  :124-125 在位零触；batch5 it1 noteEncrypt/noteDecrypt 双包装先例同族）----
  /** 今日到期队列（srs:due——limit 可选；校验上界单一来源 = 主侧 normalizeSrsLimit
   *  （ipc-handlers.ts：1-SRS_DUE_MAX=200 整数否则 ValidationError）——渲染层透传零本地
   *  重复校验；缺省 = 主侧 filterDueCards limit 缺省 SRS_DUE_MAX（constants.ts）。
   *  total = 全量到期数截断前口径（C76 截断披露先例语义——StatusBar 到期位数据源） */
  srsDue(limit?: number): Promise<SrsDueResult> {
    return unwrap<SrsDueResult>(api().srsDue(limit === undefined ? {} : { limit }));
  },
  /** 三档评分（srs:grade——cardId = noteId#ordinal 组合约定；grade 值域 SrsGrade 字面量联合
   *  编译期强制 + handler 运行时值域防御双层；响应携 nextDue 排期回显 + dueRemaining 终泵
   *  ——stale 边缘 NotFoundError 中文信封经 KbError code 面披露 §3.7-4） */
  srsGrade(payload: { cardId: string; grade: SrsGrade }): Promise<SrsGradeResult> {
    return unwrap<SrsGradeResult>(api().srsGrade(payload));
  },

  // ---- 可观测与更新检查（expert-team-27 it3 v0.39.0 CR-05/CR-03——受控新频道两枚；
  //      reportError fire-and-forget 零抛错纪律——上报失败不回流异常；checkUpdate 三态
  //      data 面承载——failed 为结果态非异常，downloadUrl 恒在位 = 降级引导面）----
  /** 渲染层错误上报（kb:reportError——main.tsx window 监听 + ErrorBoundary 捕获面消费） */
  reportError(payload: ReportErrorPayload): void {
    try {
      void api().reportError(payload).catch(() => undefined);
    } catch {
      // preload 未就绪等极端场景——静默丢弃（上报面零错误回流纪律）
    }
  },
  /** 更新检查（update:check——手动触发；AboutDialog「检查更新」按钮消费面） */
  checkUpdate(): Promise<UpdateCheckResult> {
    return unwrap<UpdateCheckResult>(api().checkUpdate());
  }
};

/**
 * 知识库内相对路径 → 可渲染 URL。
 * Tauri 平台面（Electron 版 kbmedia://kb/ 特权协议的同构替代——渲染层唯一偏离处）：
 * - Windows：本地媒体 HTTP 流式服务器 http://127.0.0.1:37322（MEDIA_HTTP_PORT 同值）——
 *   wry 自定义协议响应路 SHCreateMemStream 有 u32 4GB 上限 + 整体缓冲（>4GB 视频必崩、
 *   大文件 RAM 翻倍），Electron stream:true 流式面 wry 无等价物，本地 HTTP 真流式补位；
 * - macOS/Linux：kbmedia:// scheme 原生注册，kbmedia://localhost 直达。
 * 路径口径：相对路径 → 斜杠归一 → 逐段 encodeURIComponent（服务器端 percent_decode
 * 还原 + 穿越防护 + 边界闸同 kbmedia handler 口径）。
 */
export function toMediaUrl(relPath: string): string {
  const normalized = relPath.replace(/\\/g, '/').replace(/^\/+/, '');
  const encoded = normalized.split('/').map(encodeURIComponent).join('/');
  const isWin = /Win/i.test(`${navigator.platform ?? ''} ${navigator.userAgent ?? ''}`);
  return isWin ? `http://127.0.0.1:37322/${encoded}` : `kbmedia://localhost/${encoded}`;
}

/** 常见视频扩展名（渲染时决定 <img> → <video> 替换） */
const VIDEO_EXTENSIONS = ['.mp4', '.webm', '.mov', '.mkv', '.avi', '.m4v'];

/** 常见音频扩展名（渲染时决定 <img> → <audio> 替换） */
const AUDIO_EXTENSIONS = ['.mp3', '.m4a', '.flac', '.wav', '.ogg', '.opus', '.aac'];

/** 判断相对路径是否为视频文件 */
export function isVideoRelPath(relPath: string): boolean {
  const lower = relPath.toLowerCase();
  return VIDEO_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

/** 判断相对路径是否为音频文件 */
export function isAudioRelPath(relPath: string): boolean {
  const lower = relPath.toLowerCase();
  return AUDIO_EXTENSIONS.some((ext) => lower.endsWith(ext));
}