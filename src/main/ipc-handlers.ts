/**
 * IPC 频道 → core 服务调用桥。
 * 统一 try/catch → IpcResult 信封；core 错误码原样透传给渲染层。
 */
import { BrowserWindow, dialog, ipcMain, shell, type IpcMainInvokeEvent } from 'electron';
import { promises as fsp } from 'node:fs';
import { dirname } from 'node:path';
import type { AppConfig, FrontMatter, MediaLayout, McpConfig, Note, SyncProgress } from '../shared/types';
import {
  IPC,
  type BulkCancelPayload,
  type BulkProgress,
  type BulkRevealPayload,
  type BulkStartPayload,
  type BulkUndoPayload,
  type ConfigPatch,
  type DialogChooseDirOptions,
  type HistoryCreatePayload,
  type HistoryNotePayload,
  type HistoryReadPayload,
  type HistoryRestorePayload,
  type IpcErrorCode,
  type IpcResult,
  type NoteListFilter,
  type NoteUpdatePayload,
  type PrefsIdPayload,
  type SaveImagePayload,
  type SaveLinkPayload,
  type SiyuanCancelPayload,
  type SiyuanConfirmPayload,
  type SiyuanGetAssociationsPayload,
  type SiyuanStartPayload,
  type SaveVideoCopyPayload,
  type TemplateCreatePayload,
  type VideoDownloadCopyPayload
} from '../shared/ipc';
import { CoreError, SafeFs } from '../core/safe-fs';
import { siyuanTestedFp } from '../core/siyuan/siyuan-client';
import { VaultService } from '../core/vault';
import { NoteService } from '../core/note-service';
import { HistoryService } from '../core/history-service';
import { TemplateService } from '../core/template-service';
import { SearchService } from '../core/search/search-service';
import { TagService } from '../core/tag-service';
import { LinkService } from '../core/link-service';
import { MediaService } from '../core/media-service';
import { StorageService } from '../core/storage-service';
import { PrefsService } from '../core/prefs-service';
import { LinkFetcherImpl } from './link-fetcher';
import { VideoFetcher } from './video-fetcher';
import type { McpManager } from './mcp-manager';
import type { SiyuanSyncManager } from './siyuan-sync-manager';
import type { BulkManager } from './bulk-manager';
import { mergeConfigPatch, toPublicConfig } from './config-store';

/** 核心服务集合（kbRoot 变更时整体重建） */
export interface CoreServiceBundle {
  vault: VaultService;
  notes: NoteService;
  search: SearchService;
  tags: TagService;
  linkService: LinkService;
  media: MediaService;
  storage: StorageService;
  fetcher: LinkFetcherImpl;
  /** 置顶与最近存储（0.8.0 C25；.kbmeta/prefs.json，随 kbRoot 切换自动跟随） */
  prefs: PrefsService;
  /** 版本历史快照（0.10.0 批次 3 C05；.kbmeta/history/，随 kbRoot 切换自动跟随） */
  history: HistoryService;
  /** 笔记模板（0.10.0 批次 3 C04；.kbmeta/templates/，随 kbRoot 切换自动跟随） */
  templates: TemplateService;
}

/** 主进程 IPC 上下文 */
export interface AppContext {
  /** 当前配置（始终为最近一次成功保存的值，不是启动时的快照） */
  getConfig(): AppConfig;
  /** 持久化配置：落盘成功后内存态同步更新；失败抛错且内存不变 */
  saveConfig(next: AppConfig): void;
  /**
   * 知识库根目录/媒体布局变更：先构建新服务包（目录不可用等错误在此抛出，配置与内存态均不动），
   * 成功后才保存配置、切换服务包并让 MCP 子进程跟随新目录。
   */
  rebuildVault(next: AppConfig): Promise<void>;
  /** 可变服务包（rebuild 后原地替换字段） */
  services: CoreServiceBundle;
  /** MCP 子进程管理器 */
  mcp: McpManager;
  /** 视频下载引擎目录（userData/engines，首次使用自动下载 yt-dlp/ffmpeg） */
  enginesDir: string;
  /** 思源同步管理器（0.6.0；T01 过渡态：连接与笔记本真实、引擎 T03 接入） */
  sync: SiyuanSyncManager;
  /** 批量操作管理器（0.7.0；单任务约束、取消、进度推送） */
  bulk: BulkManager;
}

/**
 * 创建/重建核心服务包：VaultService.init() 保证目录就绪，
 * SearchService 注入为 NoteService 的 IndexWriter（依赖倒置）。
 */
export async function createCoreServices(
  kbRoot: string,
  mediaLayout: MediaLayout,
  indexDir: string
): Promise<CoreServiceBundle> {
  const vault = new VaultService(kbRoot, { mediaLayout });
  await vault.init();
  const safeFs = new SafeFs();
  const notes = new NoteService(vault, safeFs);
  const search = new SearchService(vault, notes, indexDir);
  notes.setIndexWriter(search);
  // 版本历史快照（0.10.0 批次 3 C05）：notes 先建、history 后建、晚注入钩子
  // （与 notes.setIndexWriter(search) 同序惯例；rebuildVault 随 kbRoot 自动跟随）
  const history = new HistoryService(kbRoot, notes);
  notes.setHistoryHook(history);
  const tags = new TagService(notes);
  const fetcher = new LinkFetcherImpl();
  const linkService = new LinkService(notes, fetcher);
  const media = new MediaService(vault, safeFs);
  const storage = new StorageService(vault, history);
  // 笔记模板（0.10.0 批次 3 C04）：.kbmeta/templates/ 扫描与写入（rebuildVault 随 kbRoot 自动跟随）
  const templates = new TemplateService(kbRoot);
  // 置顶与最近存储（0.8.0 C25）：rebuildVault 经本函数随 kbRoot 重建自动跟随（与 vault/notes 同 lifecycle）
  const prefs = new PrefsService(kbRoot);
  await prefs.load();
  return { vault, notes, search, tags, linkService, media, storage, fetcher, prefs, history, templates };
}

/** core 异常 → IPC 错误信封 */
function toError(err: unknown): { code: IpcErrorCode; message: string } {
  if (err instanceof CoreError) {
    return { code: err.code, message: err.message };
  }
  return {
    code: 'INTERNAL',
    message: err instanceof Error ? err.message : String(err)
  };
}

/** siyuan 补丁保存前校验：地址形态、阈值范围、自动推送前置条件（设计 1.14 / P0-23） */
function validateSiyuanPatch(current: AppConfig, patch: ConfigPatch): void {
  const siyuanPatch = patch.siyuan;
  if (!siyuanPatch) return;
  if (siyuanPatch.baseUrl !== undefined) {
    const baseUrl = siyuanPatch.baseUrl.trim();
    if (baseUrl.length > 0 && !/^https?:\/\/\S+$/i.test(baseUrl)) {
      throw new CoreError('思源地址必须以 http:// 或 https:// 开头', 'VALIDATION');
    }
  }
  const t = siyuanPatch.thresholds;
  if (t) {
    const posInt = (value: number | undefined, label: string): void => {
      if (value !== undefined && (!Number.isInteger(value) || value <= 0)) {
        throw new CoreError(`${label}需为正整数`, 'VALIDATION');
      }
    };
    posInt(t.largeUpdateCount, '大规模更新阈值');
    posInt(t.largeCreateCount, '大规模新增阈值');
    posInt(t.batchDeleteCount, '批量删除阈值');
    if (t.batchDeleteRatio !== undefined && !(t.batchDeleteRatio > 0 && t.batchDeleteRatio <= 1)) {
      throw new CoreError('批量删除比例需在 0 到 1 之间', 'VALIDATION');
    }
  }
  // P0-23：连接测试未通过（指纹与当前「地址+Token」不符或只读）不得开启自动推送
  if (siyuanPatch.autoPush === true) {
    const cur = current.siyuan;
    const baseUrl = (siyuanPatch.baseUrl ?? cur.baseUrl).trim();
    const token = siyuanPatch.token === undefined ? cur.token : siyuanPatch.token.trim();
    if (cur.connection.testedFp !== siyuanTestedFp(baseUrl, token) || cur.connection.readonly) {
      throw new CoreError('请先在设置中完成「测试连接」，再开启自动推送', 'VALIDATION');
    }
  }
}

/** 同步进度广播（T03 引擎接入后调用；节流至多每 300ms 一条由引擎侧保证，P0-20） */
export function broadcastSiyuanProgress(progress: SyncProgress): void {
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) {
      win.webContents.send(IPC.SiyuanProgress, progress);
    }
  }
}

/** 批量进度广播（BulkManager 经注入的 pushProgress 调用；与 broadcastSiyuanProgress 同做法） */
export function broadcastBulkProgress(progress: BulkProgress): void {
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) {
      win.webContents.send(IPC.BulkProgress, progress);
    }
  }
}

/**
 * 包装业务 handler 为 ipcMain.handle 回调：
 * 成功 → {ok:true,data}；失败 → {ok:false,error}（错误码透传）。
 */
function handle<TArgs extends unknown[], T>(
  fn: (event: IpcMainInvokeEvent, ...args: TArgs) => Promise<T>
): (event: IpcMainInvokeEvent, ...args: unknown[]) => Promise<IpcResult<T>> {
  return async (event, ...args) => {
    try {
      return { ok: true, data: await fn(event, ...(args as TArgs)) };
    } catch (err) {
      return { ok: false, error: toError(err) };
    }
  };
}

/** 注册全部 IPC 频道处理器 */
export function registerIpcHandlers(ctx: AppContext): void {
  // ---- 笔记 CRUD ----
  ipcMain.handle(
    IPC.NoteCreate,
    handle(async (_e, note: Note) => ctx.services.notes.create(note))
  );
  ipcMain.handle(
    IPC.NoteRead,
    handle(async (_e, id: string) => ctx.services.notes.readWithMtime(id))
  );
  ipcMain.handle(
    IPC.NoteUpdate,
    handle(async (_e, payload: NoteUpdatePayload) =>
      ctx.services.notes.update(payload.id, payload.patch, payload.baseMtimeMs)
    )
  );
  ipcMain.handle(
    IPC.NoteDelete,
    handle(async (_e, id: string) => {
      await ctx.services.notes.delete(id);
    })
  );
  ipcMain.handle(
    IPC.NoteList,
    handle(async (_e, filter?: NoteListFilter) => {
      const notes = await ctx.services.notes.listAll();
      const type = filter?.type;
      const tag = filter?.tag;
      let result = notes;
      if (type) {
        result = result.filter((n) => n.meta.type === type);
      }
      if (tag) {
        result = result.filter((n) => n.meta.tags.includes(tag));
      }
      return result;
    })
  );
  ipcMain.handle(
    IPC.NoteListByTag,
    handle(async (_e, tag: string) => ctx.services.notes.listByTag(tag))
  );
  ipcMain.handle(
    IPC.NoteListTrash,
    handle(async () => ctx.services.notes.listTrash())
  );
  ipcMain.handle(
    IPC.NoteRestore,
    handle(async (_e, id: string) => ctx.services.notes.restore(id))
  );

  // ---- 链接收藏 ----
  ipcMain.handle(
    IPC.LinkFetch,
    handle(async (_e, url: string) => ctx.services.fetcher.fetchMeta(url))
  );
  ipcMain.handle(
    IPC.LinkSave,
    handle(async (_e, payload: SaveLinkPayload) => ctx.services.linkService.saveFromUrl(payload.url, payload.meta))
  );
  ipcMain.handle(
    IPC.LinkSaveManual,
    handle(async (_e, meta: FrontMatter) => ctx.services.linkService.fallbackManual(meta))
  );

  // ---- 标签 ----
  ipcMain.handle(
    IPC.TagList,
    handle(async () => ctx.services.tags.listAll())
  );

  // ---- 检索 ----
  ipcMain.handle(
    IPC.SearchQuery,
    handle(async (_e, q: string) => ctx.services.search.search(q))
  );

  // ---- 媒体 ----
  ipcMain.handle(
    IPC.MediaSaveImage,
    handle(async (_e, payload: SaveImagePayload) =>
      ctx.services.media.saveImage(payload.noteRel, Buffer.from(payload.data), payload.ext)
    )
  );
  ipcMain.handle(
    IPC.MediaSaveVideoCopy,
    handle(async (_e, payload: SaveVideoCopyPayload) =>
      ctx.services.media.saveVideoByCopy(payload.srcPath, payload.noteRel)
    )
  );
  ipcMain.handle(
    IPC.MediaSaveVideoRef,
    handle(async (_e, srcPath: string) => ctx.services.media.saveVideoByRef(srcPath))
  );
  ipcMain.handle(
    IPC.MediaPickVideo,
    handle(async () => {
      const win = BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0] ?? null;
      const res = await dialog.showOpenDialog(win, {
        title: '选择视频文件',
        properties: ['openFile'],
        filters: [
          { name: '视频文件', extensions: ['mp4', 'webm', 'mov', 'mkv', 'avi', 'm4v'] },
          { name: '所有文件', extensions: ['*'] }
        ]
      });
      if (res.canceled || res.filePaths.length === 0) return null;
      return res.filePaths[0];
    })
  );

  // ---- 链接视频一键下载 ----
  // 进度事件统一广播到所有窗口（渲染层 VideoSaver 订阅展示）
  const videoFetcher = new VideoFetcher(ctx.enginesDir, (progress) => {
    for (const win of BrowserWindow.getAllWindows()) {
      if (!win.isDestroyed()) {
        win.webContents.send(IPC.VideoProgress, progress);
      }
    }
  });
  /** 「保存到知识库」阶段的取消控制器：下载与入库复制共用，video:cancel 一并取消 */
  let saveAbort: AbortController | null = null;
  ipcMain.handle(
    IPC.VideoParse,
    handle(async (_e, url: string) => videoFetcher.parseVideo(url))
  );
  ipcMain.handle(
    IPC.VideoDownloadCopy,
    handle(async (_e, payload: VideoDownloadCopyPayload) => {
      // 下载到系统临时目录 → 复制入库 → 清理临时目录（finally 兜底，失败/取消不残留）
      const tempPath = await videoFetcher.downloadVideo(payload.url);
      saveAbort = new AbortController();
      try {
        videoFetcher.reportProgress({ phase: 'copy', percent: null, message: '正在保存到知识库…' });
        return await ctx.services.media.saveVideoByCopy(tempPath, payload.noteRel, { signal: saveAbort.signal });
      } finally {
        saveAbort = null;
        await fsp.rm(dirname(tempPath), { recursive: true, force: true }).catch(() => undefined);
      }
    })
  );
  ipcMain.handle(
    IPC.VideoAudioDownloadCopy,
    handle(async (_e, payload: VideoDownloadCopyPayload) => {
      // 下载并提取为 MP3 → 复制入库 → 清理临时目录（与视频同编排，仅成品与入库目录不同）
      const tempPath = await videoFetcher.downloadAudio(payload.url);
      saveAbort = new AbortController();
      try {
        videoFetcher.reportProgress({ phase: 'copy', percent: null, message: '正在保存到知识库…' });
        return await ctx.services.media.saveAudioByCopy(tempPath, payload.noteRel, { signal: saveAbort.signal });
      } finally {
        saveAbort = null;
        await fsp.rm(dirname(tempPath), { recursive: true, force: true }).catch(() => undefined);
      }
    })
  );
  ipcMain.handle(
    IPC.VideoCancel,
    handle(async () => {
      videoFetcher.cancel();
      saveAbort?.abort();
    })
  );
  /** 取消后清理由本次保存新建的空条目（软删除进回收站；目标笔记是既有的，不动） */
  ipcMain.handle(
    IPC.VideoDiscardNote,
    handle(async (_e, id: string) => {
      await ctx.services.notes.delete(id);
    })
  );

  // ---- 配置 ----
  ipcMain.handle(
    IPC.ConfigGet,
    handle(async () => toPublicConfig(ctx.getConfig()))
  );
  ipcMain.handle(
    IPC.ConfigSet,
    handle(async (_e, patch: ConfigPatch) => {
      // 以「当前已保存的配置」为基底合并补丁（getConfig 始终返回最新值，不能用启动时的快照）
      const current = ctx.getConfig();
      const port = patch.mcp?.port ?? current.mcp.port;
      if (port <= 0 || port > 65535) {
        throw new CoreError('MCP 端口需为 1-65535', 'VALIDATION');
      }
      validateSiyuanPatch(current, patch);
      const next = mergeConfigPatch(current, patch);
      const vaultChanged = next.kbRoot !== current.kbRoot;
      const layoutChanged = next.mediaLayout !== current.mediaLayout;
      if (vaultChanged || layoutChanged) {
        // 目录/布局变更：先建新服务包（目录不可用则整体失败、配置不动），成功后才保存并切换
        await ctx.rebuildVault(next);
      } else {
        ctx.saveConfig(next);
      }
      return toPublicConfig(ctx.getConfig());
    })
  );

  // ---- 存储体检 / 回收站管理 ----
  ipcMain.handle(
    IPC.StorageInspect,
    handle(async () => ctx.services.storage.inspect())
  );
  ipcMain.handle(
    IPC.CleanOrphanMedia,
    handle(async () => ctx.services.storage.cleanOrphans())
  );
  ipcMain.handle(
    IPC.EmptyTrash,
    handle(async () => {
      await ctx.services.storage.emptyTrash();
    })
  );

  // ---- 目录选择 ----
  ipcMain.handle(
    IPC.DialogChooseDir,
    handle(async (_e, options?: DialogChooseDirOptions) => {
      const win = BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0] ?? null;
      const res = await dialog.showOpenDialog(win, {
        // 0.7.0 扩展：options 可选（标题/默认目录）；缺省时标题与行为与现状完全一致
        title: options?.title ?? '选择知识库根目录',
        ...(options?.defaultPath !== undefined && options.defaultPath.length > 0
          ? { defaultPath: options.defaultPath }
          : {}),
        properties: ['openDirectory', 'createDirectory']
      });
      if (res.canceled || res.filePaths.length === 0) return null;
      return res.filePaths[0];
    })
  );

  // ---- MCP 管理 ----
  ipcMain.handle(
    IPC.McpStart,
    handle(async () => {
      const cfg: McpConfig = ctx.getConfig().mcp;
      await ctx.mcp.start(cfg);
      return ctx.mcp.status();
    })
  );
  ipcMain.handle(
    IPC.McpStop,
    handle(async () => {
      await ctx.mcp.stop();
      return ctx.mcp.status();
    })
  );
  ipcMain.handle(
    IPC.McpStatus,
    handle(async () => ctx.mcp.status())
  );

  // ---- 思源笔记同步（0.6.0）----
  ipcMain.handle(
    IPC.SiyuanTestConnection,
    handle(async () => ctx.sync.testConnection())
  );
  ipcMain.handle(
    IPC.SiyuanListNotebooks,
    handle(async () => ctx.sync.listNotebooks())
  );
  ipcMain.handle(
    IPC.SiyuanCreateNotebook,
    handle(async (_e, name: string) => ctx.sync.createNotebook(name))
  );
  ipcMain.handle(
    IPC.SiyuanStart,
    handle(async (_e, payload: SiyuanStartPayload) => ctx.sync.start(payload))
  );
  ipcMain.handle(
    IPC.SiyuanConfirm,
    handle(async (_e, payload: SiyuanConfirmPayload) => ctx.sync.confirm(payload))
  );
  ipcMain.handle(
    IPC.SiyuanCancel,
    handle(async (_e, payload: SiyuanCancelPayload) => {
      await ctx.sync.cancel(payload);
    })
  );
  ipcMain.handle(
    IPC.SiyuanGetOverview,
    handle(async () => ctx.sync.getOverview())
  );
  ipcMain.handle(
    IPC.SiyuanGetAssociations,
    handle(async (_e, payload: SiyuanGetAssociationsPayload) => ctx.sync.getAssociations(payload.ids))
  );

  // ---- 批量操作（0.7.0）----
  // 编排集中在 BulkManager（单任务约束、runId、取消、进度推送）；
  // shell.openPath 属 Electron 能力，按设计留在本文件（不进 core 与 manager）
  ipcMain.handle(
    IPC.BulkStart,
    handle(async (_e, payload: BulkStartPayload) => ctx.bulk.start(payload))
  );
  ipcMain.handle(
    IPC.BulkCancel,
    handle(async (_e, payload: BulkCancelPayload) => {
      await ctx.bulk.cancel(payload.runId);
    })
  );
  // 批量撤销（0.10.0 批次 3 C27）：单任务锁与批量互斥；终态经 bulk:progress 推送（operation: 'undo'）
  ipcMain.handle(
    IPC.BulkUndo,
    handle(async (_e, payload: BulkUndoPayload) => ctx.bulk.undo(payload))
  );
  ipcMain.handle(
    IPC.BulkTrashCounts,
    handle(async () => ctx.bulk.trashCounts())
  );
  ipcMain.handle(
    IPC.BulkReveal,
    handle(async (_e, payload: BulkRevealPayload) => {
      const dir = typeof payload?.dir === 'string' ? payload.dir.trim() : '';
      if (dir.length === 0) {
        throw new CoreError('导出目录无效', 'VALIDATION');
      }
      const err = await shell.openPath(dir);
      if (err.length > 0) {
        throw new CoreError(`打开目录失败：${err}`, 'INTERNAL');
      }
    })
  );

  // ---- 置顶与最近（0.8.0 C25）----
  // id 非法（非 UUID）由 PrefsService 抛 ValidationError → 信封 VALIDATION
  ipcMain.handle(
    IPC.PrefsGet,
    handle(async () => ctx.services.prefs.get())
  );
  ipcMain.handle(
    IPC.PrefsTogglePin,
    handle(async (_e, payload: PrefsIdPayload) => ctx.services.prefs.togglePin(payload.id))
  );
  ipcMain.handle(
    IPC.PrefsRecordRecent,
    handle(async (_e, payload: PrefsIdPayload) => ctx.services.prefs.recordRecent(payload.id))
  );

  // ---- 本地版本历史（0.10.0 批次 3 C05）----
  // noteId 非法（非 UUID）/ file 路径穿越 → HistoryService 抛 ValidationError → 信封 VALIDATION；
  // 缺失/损坏 → NotFoundError 中文透传；还原 mtime 冲突 → ConflictError 中文透传不强覆
  ipcMain.handle(
    IPC.HistoryList,
    handle(async (_e, payload: HistoryNotePayload) => ctx.services.history.list(payload.noteId))
  );
  ipcMain.handle(
    IPC.HistoryRead,
    handle(async (_e, payload: HistoryReadPayload) => ({
      body: await ctx.services.history.read(payload.noteId, payload.file)
    }))
  );
  ipcMain.handle(
    IPC.HistoryCreate,
    handle(async (_e, payload: HistoryCreatePayload) => ctx.services.history.create(payload.noteId, payload.source))
  );
  ipcMain.handle(
    IPC.HistoryRestore,
    handle(async (_e, payload: HistoryRestorePayload) => ctx.services.history.restore(payload.noteId, payload.file))
  );

  // ---- 笔记模板（0.10.0 批次 3 C04）----
  // 同名冲突 → TemplateService 抛 ConflictError → 信封 CONFLICT（渲染层确认后 overwrite:true 重试）；
  // 空名/清洗失败 → ValidationError → 信封 VALIDATION
  ipcMain.handle(
    IPC.TemplateList,
    handle(async () => ctx.services.templates.list())
  );
  ipcMain.handle(
    IPC.TemplateCreate,
    handle(async (_e, payload: TemplateCreatePayload) =>
      ctx.services.templates.create(payload.name, payload.content, payload.overwrite)
    )
  );
}