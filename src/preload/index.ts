/**
 * preload：通过 contextBridge 向渲染层暴露白名单 API（window.kb.*）。
 * 只转发 ipcRenderer.invoke 与白名单事件订阅，不暴露任何 Node/Electron 原生对象。
 */
import { contextBridge, ipcRenderer } from 'electron';
import { IPC } from '../shared/ipc';
import type { AiAskPayload, AiCancelPayload, AiStreamEvent, BackupProgressEvent, BulkProgress, ImportProgressEvent, KbApi, SyncProgress, VideoDownloadCopyPayload, VideoProgress } from '../shared/ipc';

/** 类型化 invoke 包装 */
const invoke = <T>(channel: string, ...args: unknown[]): Promise<T> =>
  ipcRenderer.invoke(channel, ...args) as Promise<T>;

const kbApi: KbApi = {
  noteCreate: (note) => invoke(IPC.NoteCreate, note),
  noteRead: (id) => invoke(IPC.NoteRead, id),
  noteUpdate: (payload) => invoke(IPC.NoteUpdate, payload),
  noteDelete: (id) => invoke(IPC.NoteDelete, id),
  noteList: (filter) => invoke(IPC.NoteList, filter),
  noteListByTag: (tag) => invoke(IPC.NoteListByTag, tag),
  noteListTrash: () => invoke(IPC.NoteListTrash),
  noteRestore: (id) => invoke(IPC.NoteRestore, id),
  // ---- 重命名引用同步（0.13.0 批次 5-2 C43）----
  noteRewriteRefs: (payload) => invoke(IPC.NoteRewriteRefs, payload),
  // ---- 在文件夹中显示 / 复制路径（0.13.0 批次 5-2 C52）----
  noteReveal: (id) => invoke(IPC.NoteReveal, id),
  noteCopyPath: (id) => invoke(IPC.NoteCopyPath, id),
  // ---- 智能相关笔记（0.17.0 批次 1 C88——批 1 唯一新增频道 note:related；载荷 id 直传 note:reveal 同构）----
  noteRelated: (noteId) => invoke(IPC.NoteRelated, noteId),
  linkFetch: (url) => invoke(IPC.LinkFetch, url),
  linkSave: (payload) => invoke(IPC.LinkSave, payload),
  linkSaveManual: (meta) => invoke(IPC.LinkSaveManual, meta),
  tagList: () => invoke(IPC.TagList),
  // ---- 标签治理（0.12.0 批次 5-1 C40）----
  tagRename: (payload) => invoke(IPC.TagRename, payload),
  tagMerge: (payload) => invoke(IPC.TagMerge, payload),
  searchQuery: (q) => invoke(IPC.SearchQuery, q),
  mediaSaveImage: (payload) => invoke(IPC.MediaSaveImage, payload),
  // ---- 拖拽媒体 bytes 落盘（0.14.0 批次 3 C59）----
  mediaSaveMediaBytes: (payload) => invoke(IPC.MediaSaveMediaBytes, payload),
  mediaSaveVideoCopy: (payload) => invoke(IPC.MediaSaveVideoCopy, payload),
  mediaSaveVideoRef: (srcPath) => invoke(IPC.MediaSaveVideoRef, srcPath),
  mediaPickVideo: () => invoke(IPC.MediaPickVideo),
  videoParse: (url) => invoke(IPC.VideoParse, url),
  videoDownloadCopy: (payload: VideoDownloadCopyPayload) => invoke(IPC.VideoDownloadCopy, payload),
  videoAudioDownloadCopy: (payload: VideoDownloadCopyPayload) => invoke(IPC.VideoAudioDownloadCopy, payload),
  videoCancel: () => invoke(IPC.VideoCancel),
  videoDiscardNote: (id: string) => invoke(IPC.VideoDiscardNote, id),
  configGet: () => invoke(IPC.ConfigGet),
  configSet: (patch) => invoke(IPC.ConfigSet, patch),
  dialogChooseDir: (options) => invoke(IPC.DialogChooseDir, options),
  storageInspect: () => invoke(IPC.StorageInspect),
  cleanOrphanMedia: () => invoke(IPC.CleanOrphanMedia),
  emptyTrash: () => invoke(IPC.EmptyTrash),
  mcpStart: () => invoke(IPC.McpStart),
  mcpStop: () => invoke(IPC.McpStop),
  mcpStatus: () => invoke(IPC.McpStatus),
  // ---- 思源笔记同步（0.6.0）----
  siyuanTestConnection: () => invoke(IPC.SiyuanTestConnection),
  siyuanListNotebooks: () => invoke(IPC.SiyuanListNotebooks),
  siyuanCreateNotebook: (name: string) => invoke(IPC.SiyuanCreateNotebook, name),
  siyuanStart: (payload) => invoke(IPC.SiyuanStart, payload),
  siyuanConfirm: (payload) => invoke(IPC.SiyuanConfirm, payload),
  siyuanCancel: (payload) => invoke(IPC.SiyuanCancel, payload),
  siyuanGetOverview: () => invoke(IPC.SiyuanGetOverview),
  siyuanGetAssociations: (payload) => invoke(IPC.SiyuanGetAssociations, payload),
  // ---- 批量操作（0.7.0）----
  bulkStart: (payload) => invoke(IPC.BulkStart, payload),
  bulkCancel: (payload) => invoke(IPC.BulkCancel, payload),
  bulkTrashCounts: () => invoke(IPC.BulkTrashCounts),
  bulkReveal: (payload) => invoke(IPC.BulkReveal, payload),
  // ---- 批量撤销（0.10.0 批次 3 C27）----
  bulkUndo: (payload) => invoke(IPC.BulkUndo, payload),
  // ---- 置顶与最近（0.8.0 C25）----
  prefsGet: () => invoke(IPC.PrefsGet),
  prefsTogglePin: (id) => invoke(IPC.PrefsTogglePin, { id }),
  prefsRecordRecent: (id) => invoke(IPC.PrefsRecordRecent, { id }),
  // ---- 标签颜色（0.13.0 批次 5-2 C46）----
  prefsSetTagColor: (payload) => invoke(IPC.PrefsSetTagColor, payload),
  // ---- 笔记颜色（0.35.0 expert-team-25 it5）----
  prefsSetNoteColor: (payload) => invoke(IPC.PrefsSetNoteColor, payload),
  // ---- 搜索历史（0.13.0 批次 5-2 C47）----
  prefsRecordQuery: (payload) => invoke(IPC.PrefsRecordQuery, payload),
  // ---- 搜索历史单项删除（0.14.0 批次 3 C61）----
  prefsRemoveQuery: (payload) => invoke(IPC.PrefsRemoveQuery, payload),
  // ---- 笔记锁定（0.14.0 批次 3 C55）----
  prefsSetLock: (payload) => invoke(IPC.PrefsSetLock, payload),
  // ---- 媒体播放状态（iter50-post5 媒体播放增强；受控例外唯一新频道，C75 先例）----
  prefsSetMediaState: (payload) => invoke(IPC.PrefsSetMediaState, payload),
  // ---- prefs:setViewState 视图态（0.18.0 批 2 C85/C84；批 2 唯一新增频道，batch2 §7.1 受控登记）----
  prefsSetViewState: (payload) => invoke(IPC.PrefsSetViewState, payload),
  // ---- prefs:setSmartFolders 智能文件夹（expert-team-25 it3 v0.33.0——受控新频道，PrefsSetViewState 先例族登记）----
  prefsSetSmartFolders: (payload) => invoke(IPC.PrefsSetSmartFolders, payload),
  // ---- 本地版本历史（0.10.0 批次 3 C05）----
  historyList: (payload) => invoke(IPC.HistoryList, payload),
  historyRead: (payload) => invoke(IPC.HistoryRead, payload),
  historyCreate: (payload) => invoke(IPC.HistoryCreate, payload),
  historyRestore: (payload) => invoke(IPC.HistoryRestore, payload),
  // ---- 笔记模板（0.10.0 批次 3 C04）----
  templateList: () => invoke(IPC.TemplateList),
  templateCreate: (payload) => invoke(IPC.TemplateCreate, payload),
  // ---- 一键全库备份（0.11.0 批次 4 C06）----
  backupStart: (payload) => invoke(IPC.BackupStart, payload),
  backupCancel: () => invoke(IPC.BackupCancel),
  backupRestorePreview: (payload) => invoke(IPC.BackupRestorePreview, payload),
  backupRestore: (payload) => invoke(IPC.BackupRestore, payload),
  // ---- 导入生态（0.11.0 批次 4 C10）----
  importScan: (payload) => invoke(IPC.ImportScan, payload),
  importRun: (payload) => invoke(IPC.ImportRun, payload),
  importCancel: () => invoke(IPC.ImportCancel),
  importPickFile: () => invoke(IPC.ImportPickFile),
  // ---- 单篇 HTML 导出（0.11.0 批次 4 C11）----
  exportHtml: (payload) => invoke(IPC.ExportHtml, payload),
  // ---- 单篇 PDF 导出（0.14.0 批次 3 C60）----
  noteExportPdf: (payload) => invoke(IPC.NoteExportPdf, payload),
  // ---- 退出路径草稿保护（0.16.0 批次 5 T08 C75——本批唯一新增 IPC 频道对白名单）----
  windowCloseRespond: (payload) => invoke(IPC.WindowCloseResponse, payload),
  // ---- AI 问答（0.19.0 批 3 C95——ai 域 invoke 两枚；ADR-004 主进程代理面：密钥永不出
  //      主进程，渲染层仅受理信封与流事件——流式内容经 onAiStream 推送订阅面送达）----
  aiAsk: (payload: AiAskPayload) => invoke(IPC.AiAsk, payload),
  aiCancel: (payload: AiCancelPayload) => invoke(IPC.AiCancel, payload),
  // ---- 网页剪藏（0.19.0 批 3 C109——clip 域 invoke 两枚；编排归 main/clip-service：
  //      fetch 失败降级 ok 信封承载零抛错，save §4.5 写序——媒体本地化 main 直调
  //      media-service 选型 §7.3 登记，渲染层零出网面）----
  clipFetch: (payload) => invoke(IPC.ClipFetch, payload),
  clipSave: (payload) => invoke(IPC.ClipSave, payload),
  // ---- 闪卡与间隔重复（0.20.0 批 4 iter-4 C105——srs 域 invoke 两枚；system-design §4.6
  //      白名单登记：今日队列拉取/三档评分保存请求-应答面——零推送零订阅面）----
  srsDue: (payload) => invoke(IPC.SrsDue, payload),
  srsGrade: (payload) => invoke(IPC.SrsGrade, payload),
  // ---- 笔记加密（0.20.0 批 4 iter-5 C106——note 域 invoke 两枚；ADR-007 密钥材料主进程
  //      会话内存纪律——passphrase IPC 传输面即弃零渲染层密钥材料；srs 域两枚先例同构；
  //      NoteKeyDialog 组件施工轮承载——白名单方法面本轮在位 §5.5）----
  noteEncrypt: (payload) => invoke(IPC.NoteEncrypt, payload),
  noteDecrypt: (payload) => invoke(IPC.NoteDecrypt, payload),
  // ---- 渲染层错误上报（expert-team-27 it3 v0.39.0 CR-05——fire-and-forget；三捕获面
  //      window-error/unhandled-rejection/render-error-boundary → 主进程日志落盘）----
  reportError: (payload) => invoke(IPC.ReportError, payload),
  // ---- 更新检查（expert-team-27 it3 v0.39.0 CR-03——手动触发零后台轮询；三态结果面）----
  checkUpdate: () => invoke(IPC.UpdateCheck),
  // 事件订阅（main → renderer 推送）：返回取消订阅函数，不暴露 ipcRenderer 本体
  // 退出裁决请求订阅（C75——webContents.send 推送；既有事件订阅模式同款）
  onWindowCloseRequest: (callback) => {
    const listener = (): void => {
      callback();
    };
    ipcRenderer.on(IPC.WindowCloseRequest, listener);
    return () => {
      ipcRenderer.removeListener(IPC.WindowCloseRequest, listener);
    };
  },
  onKbChanged: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, files: string[]): void => {
      callback(files);
    };
    ipcRenderer.on(IPC.KbChanged, listener);
    return () => {
      ipcRenderer.removeListener(IPC.KbChanged, listener);
    };
  },
  onVideoProgress: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, progress: VideoProgress): void => {
      callback(progress);
    };
    ipcRenderer.on(IPC.VideoProgress, listener);
    return () => {
      ipcRenderer.removeListener(IPC.VideoProgress, listener);
    };
  },
  onSyncProgress: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, progress: SyncProgress): void => {
      callback(progress);
    };
    ipcRenderer.on(IPC.SiyuanProgress, listener);
    return () => {
      ipcRenderer.removeListener(IPC.SiyuanProgress, listener);
    };
  },
  onBulkProgress: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, progress: BulkProgress): void => {
      callback(progress);
    };
    ipcRenderer.on(IPC.BulkProgress, listener);
    return () => {
      ipcRenderer.removeListener(IPC.BulkProgress, listener);
    };
  },
  onBackupProgress: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, progress: BackupProgressEvent): void => {
      callback(progress);
    };
    ipcRenderer.on(IPC.BackupProgress, listener);
    return () => {
      ipcRenderer.removeListener(IPC.BackupProgress, listener);
    };
  },
  onImportProgress: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, progress: ImportProgressEvent): void => {
      callback(progress);
    };
    ipcRenderer.on(IPC.ImportProgress, listener);
    return () => {
      ipcRenderer.removeListener(IPC.ImportProgress, listener);
    };
  },
  // AI 流式 chunk 订阅（0.19.0 批 3 C95——第 8 条推送频道；onBulkProgress 先例同款：
  // 返回取消订阅函数，不暴露 ipcRenderer 本体）
  onAiStream: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, event: AiStreamEvent): void => {
      callback(event);
    };
    ipcRenderer.on(IPC.AiStream, listener);
    return () => {
      ipcRenderer.removeListener(IPC.AiStream, listener);
    };
  }
};

contextBridge.exposeInMainWorld('kb', kbApi);