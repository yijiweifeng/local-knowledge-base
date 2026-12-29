/**
 * IPC 频道 → core 服务调用桥。
 * 统一 try/catch → IpcResult 信封；core 错误码原样透传给渲染层。
 */
import { app, BrowserWindow, clipboard, dialog, ipcMain, shell, type IpcMainInvokeEvent } from 'electron';
import { promises as fsp } from 'node:fs';
import { dirname, isAbsolute, join } from 'node:path';
import type {
  AppConfig,
  BackupProgressEvent,
  BackupRunResult,
  FrontMatter,
  ImportProgressEvent,
  ImportRunResult,
  MediaLayout,
  McpConfig,
  Note,
  RestoreResult,
  SyncProgress
} from '../shared/types';
import {
  IPC,
  type AiAskPayload,
  type AiCancelPayload,
  type AiStreamEvent,
  type AutoSummaryEntry,
  type BackupDirPayload,
  type BulkCancelPayload,
  type BulkProgress,
  type BulkRevealPayload,
  type BulkStartPayload,
  type BulkUndoPayload,
  type ClipFetchPayload,
  type ClipSavePayload,
  type ConfigPatch,
  type DialogChooseDirOptions,
  type ExportHtmlPayload,
  type HistoryCreatePayload,
  type HistoryNotePayload,
  type HistoryReadPayload,
  type HistoryRestorePayload,
  type ImportRunPayload,
  type ImportScanPayload,
  type IpcErrorCode,
  type IpcResult,
  type MediaSaveMediaBytesPayload,
  type NoteDecryptPayload,
  type NoteEncryptPayload,
  type NoteExportPdfPayload,
  type NoteListFilter,
  type NoteListPayload,
  type NoteUpdatePayload,
  type PrefsIdPayload,
  type PrefsQueryPayload,
  type PrefsRemoveQueryPayload,
  type PrefsSetLockPayload,
  type PrefsSetMediaStatePayload,
  type PrefsSetSmartFoldersPayload,
  type PrefsTagColorPayload,
  type PrefsSetNoteColorPayload,
  type PrefsViewStatePayload,
  type ReportErrorPayload,
  type RenameRefsPayload,
  type SaveImagePayload,
  type SaveLinkPayload,
  type SiyuanCancelPayload,
  type SiyuanConfirmPayload,
  type SiyuanGetAssociationsPayload,
  type SiyuanStartPayload,
  type SrsDueCardView,
  type SrsGradePayload,
  type SaveVideoCopyPayload,
  type TagGovernPayload,
  type TemplateCreatePayload,
  type VideoDownloadCopyPayload
} from '../shared/ipc';
import { resolveAiKeyPatch } from '../shared/ai-key';
import { buildRelatedIndex, scoreRelated } from '../shared/related-notes';
import { CoreError, NotFoundError, SafeFs, ValidationError } from '../core/safe-fs';
import { siyuanTestedFp } from '../core/siyuan/siyuan-client';
import { VaultService } from '../core/vault';
import { NoteService } from '../core/note-service';
import { HistoryService } from '../core/history-service';
import { TemplateService } from '../core/template-service';
import { ExportNaming } from '../core/bulk/export-naming';
import { exportPdfFromHtml, exportPdfToDir } from './pdf-export';
import { SearchService } from '../core/search/search-service';
import { Tokenizer } from '../core/search/tokenizer';
import { TagService } from '../core/tag-service';
import { LinkService } from '../core/link-service';
import { MediaService } from '../core/media-service';
import { StorageService } from '../core/storage-service';
import { PrefsService } from '../core/prefs-service';
import { BackupService } from '../core/backup-service';
import { ImportService } from '../core/import-service';
import { TagGovernanceService } from '../core/tag-governance-service';
import { RenameRefsService } from '../core/rename-refs-service';
import { FrontmatterCodec } from '../core/frontmatter';
import { SummaryService } from '../core/summary-service';
import { SrsService } from '../core/srs-service';
// C106 加密面（0.20.0 批 4 iter-5——note:encrypt/note:decrypt 双频道编排消费；哨兵判别 +
// 加解密纯函数 + 分类错误族 NoteCryptoError extends CoreError——toError 映射既有链零特设）
import { decryptNote, encryptNote, isEncryptedFile } from '../core/note-crypto';
import { NoteKeyStoreMemory } from './note-key-store';
import { SRS_DUE_MAX } from '../shared/constants';
import { filterDueCards, parseSrsCards, todayISO, type SrsDueCard, type SrsGrade } from '../shared/srs';
import { extractSummary } from '../shared/summary';
import { LinkFetcherImpl } from './link-fetcher';
import { VideoFetcher } from './video-fetcher';
import { exportDouyinCookies } from './video-cookies';
import { resolveDouyin } from './video-douyin';
import { isBackupDirValid } from './backup-scheduler';
// C109 网页剪藏编排模块（坑 #12 新逻辑外提——本文件仅 clip 域 handle 注册行 + 头注；
// 类型依赖 CoreServiceBundle 为 type-only import 零运行时环）
import { fetchClipSnapshot, saveClipNote } from './clip-service';
import type { McpManager } from './mcp-manager';
import type { SiyuanSyncManager } from './siyuan-sync-manager';
import type { BulkManager } from './bulk-manager';
import type { AiClient } from './ai-client';
import type { AiKeyStore } from './ai-key-store';
import { mergeConfigPatch, toPublicConfig } from './config-store';
// CR-05/CR-03 基建面（expert-team-27 it3 v0.39.0——日志器类型注入 + 更新检查纯函数/fetcher）
import type { AppLogger } from './app-logger';
import { checkForUpdate, fetchLatestReleaseTag } from './update-check';

/** C88 相关笔记分词器单例（2-gram 口径单一来源——core/search/tokenizer；主进程注入 shared 纯函数
 *  TokenizeFn 依赖倒置，shared 不得反向 import core；无状态实例复用零重建成本） */
const relatedTokenizer = new Tokenizer();
const relatedTokenize = (text: string): string[] => relatedTokenizer.tokenize(text);

/** C92 摘要分词器单例（relatedTokenizer 同款先例——note:read 详情路径读侧兜底单篇重算消费；
 *  首算调度器的分词注入在 main/summary-scheduler.ts 模块级同族登记） */
const summaryTokenizer = new Tokenizer();
const summaryTokenize = (text: string): string[] => summaryTokenizer.tokenize(text);

/** C106 加密写面 SafeFs 单例（0.20.0 批 4 iter-5——atomicWrite tmp+rename 纪律消费；
 *  relatedTokenizer/summaryTokenize 模块单例先例同构；写锁面零使用（加密/解密单发低频面
 *  §5.2 坑 #7 登记——并发写冲突由 note:encrypt 原面包闸 + mtime 链天然收敛） */
const noteCryptoSafeFs = new SafeFs();

/** C106 加密频道原面包读取（note:encrypt/note:decrypt 共用——vault 路径解析 + UUID 形态闸 +
 *  存在性检查 NotFoundError 中文信封 note-service requireNoteAbsPath 同源词族；零序列化漂移
 *  编排面：密文/明文原始字节全表面达（整文件加密 = front-matter+body 原始全文密文内 §5.3）；
 *  已加密拒绝/未加密拒绝判别独立于会话密钥在位（哨兵原面包闸——密钥在位透明解密面不干扰
 *  加密动作前置判定 §5.4） */
async function readNoteRawForCrypto(ctx: AppContext, noteId: string): Promise<{ abs: string; raw: string }> {
  ctx.services.vault.assertNoteId(noteId); // ValidationError 中文（UUID 形态——prefs:setLock 同族闸）
  const abs = ctx.services.vault.resolveSafe(ctx.services.vault.noteRelPath(noteId));
  try {
    return { abs, raw: await fsp.readFile(abs, 'utf8') };
  } catch {
    throw new NotFoundError(`笔记不存在: ${noteId}`);
  }
}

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
  /** 一键全库备份与还原（0.11.0 批次 4 C06；notes/history 注入，随 kbRoot 切换自动跟随） */
  backup: BackupService;
  /** 导入生态（0.11.0 批次 4 C10；notes/media/codec 注入，随 kbRoot 切换自动跟随） */
  import: ImportService;
  /** 标签治理（0.12.0 批次 5-1 C40；notes/codec 注入，随 kbRoot 切换自动跟随——本批唯一批量写库服务） */
  tagGovernance: TagGovernanceService;
  /** 重命名引用同步（0.13.0 批次 5-2 C43；notes 注入，随 kbRoot 切换自动跟随——本批 5-2 唯一批量写库服务） */
  renameRefs: RenameRefsService;
  /** 摘要缓存（0.17.0 批次 1 C92；.kbmeta/summaries/ 侧车 SummaryService 独占写——
   *  OQ7 红线：front-matter summary 写回否决（summary 参与 noteFingerprint 误推送风暴）；
   *  三重隔离 system-design §5.2；随 kbRoot 切换经本函数重建自动跟随） */
  summaries: SummaryService;
  /** 闪卡进度侧车（0.20.0 批 4 iter-4 C105；.kbmeta/srs.json SrsService 独占写——写面
   *  main 独占 §4.4（MCP 侧只读 list_due_cards §4.7）；三重隔离 .kbmeta 天然不可见；
   *  零笔记写入零 front-matter 新键零 noteFingerprint 触达（OQ5/OQ7 批 4 复核面）；
   *  随 kbRoot 切换经本函数重建自动跟随） */
  srs: SrsService;
  /** C106 会话密钥库（0.20.0 批 4 iter-5——main/note-key-store 内存 Map 面；ADR-007 会话
   *  内存主案进程生命周期零磁盘面；note:encrypt/note:decrypt 注册/注销面 + NoteService
   *  read/update 钩子注入面（setNoteKeyStore 晚注入）；渲染层零密钥材料纪律——本字段永驻
   *  main 进程内存；rebuildVault Object.assign 原地替换自动跟随（换库会话密钥零残留） */
  noteKeys: NoteKeyStoreMemory;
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
  /** 首算摘要进度访问器（0.17.0 批次 1 C92——main/summary-scheduler 实例 main/index.ts 注入；
   *  null = 空闲无任务；note:list 载荷 summaryGen 数据源（system-design §5.4 进度泵口径）。
   *  可选面：未装配调度器的测试/工具场景零风险回落 null） */
  summaryGen?: () => { done: number; total: number } | null;
  /** AI 密钥库（0.19.0 批 3 C95——userData/ai-secret.enc 专档 main 独占；OQ4/safeStorage
   *  终裁：ConfigGet/ConfigSet hasKey 派生面 + ConfigSet 传输面三分支存/清 + ai:ask 取密钥面） */
  aiKeys: AiKeyStore;
  /** AI 客户端（0.19.0 批 3 C95——主进程代理面 ADR-004 强制；ai:ask/ai:cancel 编排入口，
   *  broadcastAiStream 推送注入装配于 main/index.ts whenReady） */
  aiClient: AiClient;
  /** 主进程日志器（expert-team-27 it3 v0.39.0 CR-05——main/index.ts whenReady 实例化注入；
   *  kb:reportError 渲染层报错通道落盘消费面 userData/logs/——best-effort 零抛错纪律） */
  logger: AppLogger;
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
  // C106 会话密钥库注入（0.20.0 批 4 iter-5——ADR-007 会话内存主案；setNoteKeyStore 晚注入
  // setHistoryHook/setIndexWriter 同序惯例；rebuildVault 随 kbRoot 重建自动跟随——换库会话
  // 密钥零残留诚实披露 §5.2）
  const noteKeys = new NoteKeyStoreMemory();
  notes.setNoteKeyStore(noteKeys);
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
  // 一键全库备份（0.11.0 批次 4 C06）：notes/history 注入（还原写库仅经既有公共路径）；
  // appVersion 以 app.getVersion() 注入（Electron 能力留 main 层，core 不 import electron）；
  // 0.14.0 批次 3 C58：prefs 注入（备份成功终态 best-effort 记录 lastBackupAt——core 服务间
  // 装配零新增 IPC；prefs 先于 backup 创建，注入序天然成立）
  const backup = new BackupService(kbRoot, { notes, history, appVersion: app.getVersion(), prefs });
  // 导入生态（0.11.0 批次 4 C10）：notes/media/codec 注入（导入落盘仅经既有公共路径，纯新增零合并）
  const importService = new ImportService(kbRoot, { notes, media, codec: new FrontmatterCodec() });
  // 标签治理（0.12.0 批次 5-1 C40）：notes/codec 注入（写库仅经 NoteService 既有 update 公共路径，零新写路径）
  const tagGovernance = new TagGovernanceService(notes, new FrontmatterCodec());
  // 重命名引用同步（0.13.0 批次 5-2 C43）：notes 注入（notes 先建后注入惯例；写库仅经既有 update 公共路径）
  const renameRefs = new RenameRefsService(notes);
  // 摘要缓存（0.17.0 批次 1 C92）：.kbmeta/summaries/ 侧车独占写（OQ7 红线——front-matter
  // summary 写回否决）；构造零 IO，目录首写自动创建（SafeFs.atomicWrite）；rebuildVault 随 kbRoot 跟随
  const summaries = new SummaryService(kbRoot, safeFs);
  // 闪卡进度侧车（0.20.0 批 4 iter-4 C105）：.kbmeta/srs.json 独占写（SummaryService 先例体例
  // ——三重隔离 .kbmeta 天然不可见；构造 load 装配期加载——缺失 = 空态零抛错，损坏隔离降级）；
  // rebuildVault 随 kbRoot 跟随（与 summaries 同 lifecycle）
  const srs = new SrsService(kbRoot, safeFs);
  await srs.load();
  return { vault, notes, search, tags, linkService, media, storage, fetcher, prefs, history, templates, backup, import: importService, tagGovernance, renameRefs, summaries, srs, noteKeys };
}

/** note:read 详情路径 autoSummary 读侧兜底重算（0.17.0 批次 1 C92——system-design §5.2
 *  mtime 失效链双保险②：缓存命中但 sourceMtimeMs 与当前 stat 不符 = 陈旧，同步单篇重算
 *  （读路径冷路径，单篇毫秒级）后写回侧车；best-effort——失败返回 null 不阻断详情读取
 *  （渲染层按 §5.3 优先表回落；「不得呈陈旧摘要」EARS 口径）。列表路径不做逐篇比对
 *  （§5.2 热点纪律——失效由 watcher 主链保证）。 */
async function regenerateSummary(
  services: CoreServiceBundle,
  note: Note,
  mtimeMs: number
): Promise<AutoSummaryEntry | null> {
  try {
    const out = extractSummary({ title: note.meta.title, body: note.body, tokenize: summaryTokenize });
    const generatedAt = new Date().toISOString();
    await services.summaries.set(note.meta.id, {
      noteId: note.meta.id,
      text: out.text, // 降级条目 text=''（有效标记——避免降级笔记每启动重复检测）
      generatedAt,
      sourceMtimeMs: mtimeMs
    });
    return { text: out.text, generatedAt };
  } catch {
    return null; // best-effort：重算失败（读/写面异常）不阻断详情读取
  }
}

/** srs:due limit 校验（§4.6 错误面——VALIDATION limit 越界；缺省 SRS_DUE_MAX 单一来源；
 *  MCP list_due_cards inputSchema min(1).max(200) zod 闸同口径——双端值域一致登记） */
function normalizeSrsLimit(limit: unknown): number {
  if (limit === undefined || limit === null) return SRS_DUE_MAX;
  if (typeof limit !== 'number' || !Number.isInteger(limit) || limit < 1 || limit > SRS_DUE_MAX) {
    throw new ValidationError(`复习队列上限需为 1-${SRS_DUE_MAX} 的整数`);
  }
  return limit;
}

/** srs:grade 值域防御（§4.6 VALIDATION——TS 值域编译期强制 + IPC 运行时不可信数据双层；
 *  线名三档 again/hard/good 权威——D8 裁定 UI 文案映射渲染层承载） */
function assertSrsGrade(value: unknown): SrsGrade {
  if (value !== 'again' && value !== 'hard' && value !== 'good') {
    throw new ValidationError('评分档位非法（仅支持 again/hard/good 三档）');
  }
  return value;
}

/** srs:due 呈现卡面 join（§4.6——进度面 SrsDueCard + noteTitle/questionExcerpt；questionExcerpt =
 *  正文 ```srs 围栏问题面前 120 字符解析码点口径登记，标记缺失 = null 宽容披露——加密笔记披露
 *  字段 = iter-5 C106 面登记 §4.7 边界文案同源；MCP list_due_cards 同口径编排——oracle 等价
 *  断言 rig/e2e 承载 §6.6 登记；parseSrsCards 逐卡冷路径个人库规模毫秒级诚实登记） */
function srsDueCardView(card: SrsDueCard, note: Note): SrsDueCardView {
  const mark = parseSrsCards(note.body).find((m) => m.ordinal === card.ordinal);
  return {
    ...card,
    noteTitle: note.meta.title,
    questionExcerpt: mark === undefined ? null : mark.question.slice(0, 120)
  };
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

/** backup 段保存前校验（0.17.0 批次 1 C91——system-design §2.1 校验规则汇总；validateSiyuanPatch
 *  先例同族：中文 ValidationError → VALIDATION 信封，渲染层近场披露不写半态）。
 *  双闸分工之保存期闸：字段值域 + dir 绝对路径库外（第一闸）+ 组合规则（enabled=true 而
 *  frequency/dir 缺失 → 拒绝保存）；执行期复核闸在 BackupScheduler（kbRoot 可经配置切换）。
 *  dir 库外判定与调度器共用 isBackupDirValid 单一来源（判定漂移零容忍）。 */
function validateBackupPatch(current: AppConfig, patch: ConfigPatch): void {
  const backupPatch = patch.backup;
  if (backupPatch === undefined) return;
  if (backupPatch.enabled !== undefined && typeof backupPatch.enabled !== 'boolean') {
    throw new ValidationError('定时备份开关需为布尔值');
  }
  if (backupPatch.frequency !== undefined && backupPatch.frequency !== 'daily' && backupPatch.frequency !== 'weekly') {
    throw new ValidationError('备份频率仅支持每日或每周');
  }
  if (backupPatch.retention !== undefined) {
    const n = backupPatch.retention;
    if (!Number.isInteger(n) || n < 1 || n > 99) {
      throw new ValidationError('保留代数需为 1-99 的整数');
    }
  }
  // dir 校验以合并后生效的 kbRoot 为基准（补丁可同时改 kbRoot——mergeConfigPatch 同口径取新值）
  const kbRoot = typeof patch.kbRoot === 'string' && patch.kbRoot.trim().length > 0 ? patch.kbRoot.trim() : current.kbRoot;
  if (backupPatch.dir !== undefined) {
    const dir = backupPatch.dir.trim();
    if (dir.length === 0 || !isAbsolute(dir)) {
      throw new ValidationError('备份目录须为绝对路径');
    }
    if (!isBackupDirValid(kbRoot, dir)) {
      throw new ValidationError('备份目录不能在知识库内，请选择库外目录');
    }
  }
  // 组合规则：合并后 enabled=true 要求 frequency 与 dir 齐备（零键增量语义——缺键 = 缺失；
  // UI 近场引导 + 信封双闸——渲染层引导性提交建议默认值，本闸兜底外部配置/旧客户端形态）
  const merged = { ...current.backup, ...backupPatch };
  if (merged.enabled === true) {
    if (merged.frequency === undefined) {
      throw new ValidationError('开启定时备份前请先选择备份频率');
    }
    const dir = typeof merged.dir === 'string' ? merged.dir.trim() : '';
    if (dir.length === 0 || !isAbsolute(dir)) {
      throw new ValidationError('开启定时备份前请先选择备份目录');
    }
    if (!isBackupDirValid(kbRoot, dir)) {
      throw new ValidationError('备份目录不能在知识库内，请选择库外目录');
    }
  }
}

/** ai 段保存前校验（0.19.0 批 3 C95——validateSiyuanPatch/validateBackupPatch 同族第三闸：
 *  baseUrl http/https URL 构造校验（危险协议阻断——kbSafeUrlTransform 白名单口径族，坑 #8
 *  纪律；空串 = 清除语义合法——引导态触发面）+ enabled 布尔 + model 形态（空串 = 清除合法）
 *  + apiKey 形态（空串 = 清除语义合法；main 侧传输面剥离落专档——本闸只做类型/语义校验）；
 *  非法 → VALIDATION 信封中文近场披露（不写半态——ConfigStore 四纪律保护面）。
 *  签名差异披露：siyuan/backup 闸携 current（autoPush 前置/kbRoot 基准消费面）；ai 段
 *  零组合规则依赖（密钥独立专档，enabled 切换无指纹式前置）——单参数精简形态 */
function validateAiPatch(patch: ConfigPatch): void {
  const aiPatch = patch.ai;
  if (aiPatch === undefined) return;
  if (aiPatch.baseUrl !== undefined) {
    const baseUrl = aiPatch.baseUrl.trim();
    if (baseUrl.length > 0 && !/^https?:\/\/\S+$/i.test(baseUrl)) {
      throw new ValidationError('AI 端点地址必须以 http:// 或 https:// 开头');
    }
  }
  if (aiPatch.model !== undefined && typeof aiPatch.model !== 'string') {
    throw new ValidationError('模型名称需为字符串');
  }
  if (aiPatch.enabled !== undefined && typeof aiPatch.enabled !== 'boolean') {
    throw new ValidationError('AI 问答开关需为布尔值');
  }
  if (aiPatch.apiKey !== undefined && typeof aiPatch.apiKey !== 'string') {
    throw new ValidationError('API 密钥需为字符串（空串 = 清除）');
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

/** 备份/还原进度广播（0.11.0 批次 4 C06；与 broadcastBulkProgress 同做法——webContents.send 所有窗口） */
export function broadcastBackupProgress(progress: BackupProgressEvent): void {
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) {
      win.webContents.send(IPC.BackupProgress, progress);
    }
  }
}

/** 导入进度广播（0.11.0 批次 4 C10；与 broadcastBackupProgress 同做法） */
export function broadcastImportProgress(progress: ImportProgressEvent): void {
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) {
      win.webContents.send(IPC.ImportProgress, progress);
    }
  }
}

/** AI 问答流事件广播（0.19.0 批 3 C95——broadcastBulkProgress 同做法：webContents.send
 *  所有窗口；ai:stream = 第 8 条推送频道（batch1-contract-guards 推送频道钉随批同步 7→8
 *  受控更新①）；AiClient 经注入 push 调用——main/ai-client.ts 零 electron import 面） */
export function broadcastAiStream(event: AiStreamEvent): void {
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) {
      win.webContents.send(IPC.AiStream, event);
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
  // note:read（0.17.0 批次 1 C92 载荷扩展——system-design §5.3/§5.2 双保险②读侧兜底）：
  // autoSummary 命中且 sourceMtimeMs 一致直携；失配同步单篇重算写回后携（陈旧摘要零呈报）；
  // 缺失 null（首算窗口期常态——渲染层按 §5.3 优先表序 3 回落正文切片）
  ipcMain.handle(
    IPC.NoteRead,
    handle(async (_e, id: string) => {
      const { note, mtimeMs } = await ctx.services.notes.readWithMtime(id);
      const entry = await ctx.services.summaries.get(id);
      let autoSummary: AutoSummaryEntry | null = null;
      if (entry !== null) {
        autoSummary =
          entry.sourceMtimeMs === mtimeMs
            ? { text: entry.text, generatedAt: entry.generatedAt }
            : await regenerateSummary(ctx.services, note, mtimeMs);
      }
      return { note, mtimeMs, autoSummary };
    })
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
  // ---- 重命名引用同步（0.13.0 批次 5-2 C43，D1 编排）----
  // 校验/占用由 RenameRefsService 抛 ValidationError → 信封 VALIDATION；Conflict/NotFound 计 issues 中文
  ipcMain.handle(
    IPC.NoteRewriteRefs,
    handle(async (_e, payload: RenameRefsPayload) => ctx.services.renameRefs.rewrite(payload))
  );

  // ---- 在文件夹中显示 / 复制路径（0.13.0 批次 5-2 C52，设计 1.6）----
  // Electron 能力（shell/clipboard）按设计留在本文件（BulkReveal 同族纪律）；
  // UUID 校验与存在性经 notes.read（NotFoundError 中文信封既有）；toNote 恒填充 absolutePath
  ipcMain.handle(
    IPC.NoteReveal,
    handle(async (_e, id: string) => {
      const note = await ctx.services.notes.read(id);
      const filePath = note.absolutePath ?? '';
      if (filePath.length === 0) throw new CoreError('笔记文件路径不可用', 'INTERNAL');
      // Electron 33 类型面：showItemInFolder 返回 void（无 openPath 式错误字符串回执）——
      // 失败面仅剩路径不可用守卫（上方）与 notes.read NotFound 中文信封（既有）
      shell.showItemInFolder(filePath);
    })
  );
  ipcMain.handle(
    IPC.NoteCopyPath,
    handle(async (_e, id: string) => {
      const note = await ctx.services.notes.read(id);
      const filePath = note.absolutePath ?? '';
      if (filePath.length === 0) throw new CoreError('笔记文件路径不可用', 'INTERNAL');
      clipboard.writeText(filePath);
    })
  );

  // ---- 智能相关笔记（0.17.0 批次 1 C88；批 1 唯一新增频道 note:related——system-design §4.4/§6 受控登记）----
  // 只读零写入：listAll 读 → shared 纯函数 buildRelatedIndex/scoreRelated（TokenizeFn 注入——2-gram
  // 口径单一来源 core/search/tokenizer）；增量缓存服务 RelatedNotesService（core/related-notes-service.ts）
  // 属 core 服务面本迭代任务范围外（test-plan §7 缺口披露——冷构建成本 §4.3 第 5 点：面板打开动作
  // + 渲染层 loading 态承接）；笔记不存在 → NotFoundError 中文信封（notes.read 同构消息族）；
  // VALIDATION 不预期（§4.4：noteId 形态经 listAll 存在性判定天然覆盖）
  ipcMain.handle(
    IPC.NoteRelated,
    handle(async (_e, noteId: string) => {
      const notes = await ctx.services.notes.listAll();
      if (!notes.some((n) => n.meta.id === noteId)) throw new NotFoundError(`笔记不存在: ${noteId}`);
      return scoreRelated(buildRelatedIndex(notes, relatedTokenize), noteId);
    })
  );
  // note:list（0.17.0 批次 1 C92 载荷扩展——system-design §5.3 契约落地，Note[] → NoteListPayload）：
  // autoSummaries 仅携带有效缓存条目（getMany 缺失/损坏跳过——部分失效不拖垮整批；列表路径
  // 不做逐篇 mtime 比对 §5.2 热点纪律——失效由 watcher 主链保证，竞态窗口 = 防抖窗诚实登记）；
  // summaryGen = 首算进度（null = 调度器空闲——渲染层状态栏指示位数据源 §5.4）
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
      const cache = await ctx.services.summaries.getMany(result.map((n) => n.meta.id));
      const autoSummaries: Record<string, AutoSummaryEntry> = {};
      for (const [noteId, entry] of cache) {
        autoSummaries[noteId] = { text: entry.text, generatedAt: entry.generatedAt };
      }
      const payload: NoteListPayload = {
        notes: result,
        autoSummaries,
        summaryGen: ctx.summaryGen?.() ?? null
      };
      return payload;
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

  // ---- 标签治理（0.12.0 批次 5-1 C40）----
  // 串行 + mtime 乐观锁 + issues 不中断 + 零快照噪音（body 传 fresh → historyHook 去重规则②）；
  // 占用中/空/同名 → ValidationError 中文信封（渲染层对话框校验前置 + core 防御双层）
  ipcMain.handle(
    IPC.TagRename,
    handle(async (_e, payload: TagGovernPayload) => ctx.services.tagGovernance.rename(payload))
  );
  ipcMain.handle(
    IPC.TagMerge,
    handle(async (_e, payload: TagGovernPayload) => ctx.services.tagGovernance.merge(payload))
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
  // 拖拽/粘贴媒体 bytes 落盘（0.14.0 批次 3 C59）：kind 分派视频/音频（白名单校验与命名口径
  // 镜像路径式函数——Buffer.from 结构化克隆 saveImage 同款信封）
  ipcMain.handle(
    IPC.MediaSaveMediaBytes,
    handle(async (_e, payload: MediaSaveMediaBytesPayload) =>
      payload.kind === 'video'
        ? ctx.services.media.saveVideoBytes(payload.noteRel, Buffer.from(payload.data), payload.fileName)
        : ctx.services.media.saveAudioBytes(payload.noteRel, Buffer.from(payload.data), payload.fileName)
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
  // 第 4 参注入隐窗 cookie 引导（抖音 Argus 凭证；失败/超时返回 null 交降级，不阻断）
  const videoFetcher = new VideoFetcher(
    ctx.enginesDir,
    (progress) => {
      for (const win of BrowserWindow.getAllWindows()) {
        if (!win.isDestroyed()) {
          win.webContents.send(IPC.VideoProgress, progress);
        }
      }
    },
    undefined,
    exportDouyinCookies,
    resolveDouyin
  );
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
    // C95：aiKeys 注入——ai 段 hasKey 派生面（真实密钥永不出主进程；keyDegraded 降级披露）
    handle(async () => toPublicConfig(ctx.getConfig(), ctx.aiKeys))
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
      validateBackupPatch(current, patch); // C91 保存期校验闸（system-design §2.1 第一闸——先于合并落盘）
      validateAiPatch(patch); // C95 保存期校验闸（第三闸——system-design §2.2：URL/布尔/形态校验先于合并落盘）
      // AI 密钥传输面三分支（0.19.0 批 3 C95——思源 Token 同族语义「省略=保持、空串=清除、
      // 非空=替换」：resolveAiKeyPatch 纯函数前置解析 → 专档存/清；mergeConfigPatch 剥离
      // apiKey 不落盘（config.json 零密钥红线——OQ4/safeStorage 专档 ai-secret.enc 面）
      if (patch.ai?.apiKey !== undefined) {
        const resolvedKey = resolveAiKeyPatch(ctx.aiKeys.load() ?? '', patch.ai.apiKey);
        if (resolvedKey.length === 0) ctx.aiKeys.clear();
        else ctx.aiKeys.save(resolvedKey);
      }
      const next = mergeConfigPatch(current, patch);
      const vaultChanged = next.kbRoot !== current.kbRoot;
      const layoutChanged = next.mediaLayout !== current.mediaLayout;
      if (vaultChanged || layoutChanged) {
        // 目录/布局变更：先建新服务包（目录不可用则整体失败、配置不动），成功后才保存并切换
        await ctx.rebuildVault(next); // 内部 followMcp 携新 mcp 段重启（目录切换先例族——C94 开关同随）
      } else {
        ctx.saveConfig(next);
        // C94 生效面（ADR-006）：mcp.allowWrites 变更 → 运行中子进程携新参数重启即时生效
        // （目录切换重启先例族 followMcp 同族；零键增量口径——两侧 ?? true 归一比对）。
        // 重启失败不阻断配置保存（console 披露——状态栏披露由渲染层保存后 mcpStatus 拉取
        // 派生承载，零新 IPC）。其余 mcp 段字段（transport/port）变更 = 既有手动启停面
        // 零触碰（范围控制——EARS 即时性要求仅约束 allowWrites）
        const writePermChanged =
          patch.mcp !== undefined &&
          (patch.mcp.allowWrites ?? true) !== (current.mcp.allowWrites ?? true);
        if (writePermChanged) {
          const mcpStatus = await ctx.mcp.status();
          if (mcpStatus.running) {
            try {
              await ctx.mcp.restart(next.mcp);
            } catch (err) {
              console.error('[mcp] 写权限开关变更后重启失败:', err);
            }
          }
        }
      }
      // C95：aiKeys 注入——保存后公开面回携 hasKey 最新态（密钥行占位「已保存（不回显）」即时跟随）
      return toPublicConfig(ctx.getConfig(), ctx.aiKeys);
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
  // 标签颜色（0.13.0 批次 5-2 C46）：tag 空/色键非法由 PrefsService 抛 ValidationError → 信封 VALIDATION
  ipcMain.handle(
    IPC.PrefsSetTagColor,
    handle(async (_e, payload: PrefsTagColorPayload) =>
      ctx.services.prefs.setTagColor(payload.tag, payload.colorKey)
    )
  );
  ipcMain.handle(
    IPC.PrefsSetNoteColor,
    handle(async (_e, payload: PrefsSetNoteColorPayload) =>
      ctx.services.prefs.setNoteColor(payload.id, payload.color)
    )
  );
  // 搜索历史（0.13.0 批次 5-2 C47）：query trim 空不写入；clear=true 置空（一频道两态）
  ipcMain.handle(
    IPC.PrefsRecordQuery,
    handle(async (_e, payload: PrefsQueryPayload) =>
      ctx.services.prefs.recordQuery(payload.query ?? '', payload.clear === true)
    )
  );
  // 搜索历史单项删除（0.14.0 批次 3 C61）：q trim 空/不存在项原样返回不落盘（零 IO）
  ipcMain.handle(
    IPC.PrefsRemoveQuery,
    handle(async (_e, payload: PrefsRemoveQueryPayload) =>
      ctx.services.prefs.removeQuery(payload.query)
    )
  );
  // 笔记锁定（0.14.0 批次 3 C55）：id 非 UUID 形态由 PrefsService 抛 ValidationError → 信封 VALIDATION
  ipcMain.handle(
    IPC.PrefsSetLock,
    handle(async (_e, payload: PrefsSetLockPayload) =>
      ctx.services.prefs.setLock(payload.id, payload.locked)
    )
  );
  // 媒体播放状态（iter50-post5 媒体播放增强；受控例外唯一新频道，C75 先例）：部分合并语义在
  // PrefsService.setMediaState（positions 整体替换 / volume [0,1] 校验宽松忽略 / 皆缺零 IO）；
  // 无 VALIDATION 面——媒体状态为 best-effort 本地记忆，非法值静默回落不报错
  ipcMain.handle(
    IPC.PrefsSetMediaState,
    handle(async (_e, payload: PrefsSetMediaStatePayload) =>
      ctx.services.prefs.setMediaState({ positions: payload?.positions, volume: payload?.volume })
    )
  );
  // 视图态（0.18.0 批 2 C85/C84；批 2 唯一新增频道，batch2 设计 §7.1 受控登记；0.20.0 批 4 C99
  // split 子载荷透传扩展——批 4 system-design §2.4「零新频道」）：部分合并语义在 PrefsService.
  // setViewState（viewMode/dbSubView/split 省略 = 保持 / 非法值字段级回落 list/table + split
  // enabled false/ratio 0.5（ratio 有限数 clamp [0.2,0.8]）/ 皆缺零 IO）；
  // 无 VALIDATION 面——视图态为本地 best-effort 记忆，写失败渲染层静默 catch 不打扰主流程
  ipcMain.handle(
    IPC.PrefsSetViewState,
    handle(async (_e, payload: PrefsViewStatePayload) =>
      ctx.services.prefs.setViewState({ viewMode: payload?.viewMode, dbSubView: payload?.dbSubView, split: payload?.split })
    )
  );

  // 智能文件夹（expert-team-25 it3 v0.33.0——探针门控降级执行 OQ-25-01；受控新频道
  // prefs:setSmartFolders，PrefsSetViewState 先例族登记；全量替换语义在 PrefsService.
  // setSmartFolders（服务端 normalizeSmartFolders 宽松 normalize——非法项剔除/trim）；
  // 无 VALIDATION 面——智能文件夹为本地 best-effort 记忆，写失败渲染层静默 catch 不打扰主流程）
  ipcMain.handle(
    IPC.PrefsSetSmartFolders,
    handle(async (_e, payload: PrefsSetSmartFoldersPayload) => ctx.services.prefs.setSmartFolders(payload?.folders ?? []))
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

  // ---- 一键全库备份（0.11.0 批次 4 C06）----
  // 进度与终态统一经 backup:progress 广播（bulk:progress 同款口径）；【打开目录】复用 bulk:reveal
  // （通道归属定夺：载荷语义即「打开目录」，与导出通用——避免 backup:reveal 重复建设）；
  // 取消不走错误信封（与批量任务一致）：终态由推送表达，backup:cancel 幂等
  ipcMain.handle(
    IPC.BackupStart,
    handle(async (_e, payload: BackupDirPayload) => {
      let lastDone = 0;
      let lastTotal = 0;
      let result: BackupRunResult;
      try {
        result = await ctx.services.backup.start(payload, {
          // 取消经 BackupService.cancel()（内部控制器）；此处信号仅为契约必填项
          signal: new AbortController().signal,
          onProgress: (e) => {
            lastDone = e.done;
            lastTotal = e.total;
            broadcastBackupProgress({ phase: 'running', ...e });
          }
        });
      } catch (err) {
        broadcastBackupProgress({
          phase: 'error',
          done: lastDone,
          total: lastTotal,
          bytesCopied: 0,
          title: '',
          message: err instanceof CoreError ? err.message : `备份执行异常：${err instanceof Error ? err.message : String(err)}`
        });
        throw err; // 错误信封透传渲染层（占用/目录无效等中文原因）
      }
      const manifest = result.manifest;
      const message = result.cancelled
        ? `已取消：已复制 ${result.doneCount}/${result.totalCount} 条，产物不完整（无 manifest），请勿当作完整备份`
        : [
            `备份完成：笔记 ${manifest?.noteCount ?? 0} · 媒体 ${manifest?.mediaCount ?? 0} · ${formatBytesShort(result.bytesCopied)}`,
            (manifest?.failCount ?? 0) > 0 ? `失败 ${manifest?.failCount} 条（详见清单）` : '',
            result.selfCheck !== undefined && !result.selfCheck.ok ? `自检差异：${result.selfCheck.diff ?? ''}` : ''
          ]
          .filter((s) => s.length > 0)
          .join(' · ');
      broadcastBackupProgress({
        phase: result.cancelled ? 'cancelled' : 'done',
        done: result.doneCount,
        total: result.totalCount,
        bytesCopied: result.bytesCopied,
        title: '',
        result,
        message
      });
      return { total: result.totalCount };
    })
  );
  ipcMain.handle(
    IPC.BackupCancel,
    handle(async () => {
      ctx.services.backup.cancel();
    })
  );
  ipcMain.handle(
    IPC.BackupRestorePreview,
    handle(async (_e, payload: BackupDirPayload) => ctx.services.backup.restorePreview(payload?.dir ?? ''))
  );
  ipcMain.handle(
    IPC.BackupRestore,
    handle(async (_e, payload: BackupDirPayload) => {
      let lastDone = 0;
      let lastTotal = 0;
      let lastBytes = 0;
      let result: RestoreResult;
      try {
        result = await ctx.services.backup.restore(payload, {
          signal: new AbortController().signal,
          onProgress: (e) => {
            lastDone = e.done;
            lastTotal = e.total;
            lastBytes = e.bytesCopied;
            broadcastBackupProgress({ phase: 'running', ...e });
          }
        });
      } catch (err) {
        broadcastBackupProgress({
          phase: 'error',
          done: lastDone,
          total: lastTotal,
          bytesCopied: lastBytes,
          title: '',
          message: err instanceof CoreError ? err.message : `还原执行异常：${err instanceof Error ? err.message : String(err)}`
        });
        throw err;
      }
      const message = result.cancelled
        ? `已取消：已完成部分保留（更新 ${result.updatedCount} · 新增 ${result.createdCount}）`
        : [
            `还原完成：更新 ${result.updatedCount} · 新增 ${result.createdCount} · 媒体复制 ${result.mediaCopied} · 跳过 ${result.mediaSkipped}`,
            result.issues.length > 0 ? `问题 ${result.issues.length} 条（详见清单）` : ''
          ]
          .filter((s) => s.length > 0)
          .join(' · ');
      broadcastBackupProgress({
        phase: result.cancelled ? 'cancelled' : 'done',
        done: lastDone,
        total: lastTotal,
        bytesCopied: lastBytes,
        title: '',
        result,
        message
      });
      return { total: lastTotal };
    })
  );

  // ---- 导入生态（0.11.0 批次 4 C10）----
  // 进度与终态统一经 import:progress 广播（bulk:progress 同款口径）；取消不走错误信封——终态由推送表达
  ipcMain.handle(
    IPC.ImportScan,
    handle(async (_e, payload: ImportScanPayload) => ctx.services.import.scan(payload?.dir ?? ''))
  );
  ipcMain.handle(
    IPC.ImportRun,
    handle(async (_e, payload: ImportRunPayload) => {
      let lastDone = 0;
      let lastTotal = 0;
      let result: ImportRunResult;
      try {
        result = await ctx.services.import.run(payload, {
          // 取消经 ImportService.cancel()（内部控制器）；dir/file 二选一校验在服务内（单一事实源）
          signal: new AbortController().signal,
          onProgress: (e) => {
            lastDone = e.done;
            lastTotal = e.total;
            broadcastImportProgress({ phase: 'running', ...e });
          }
        });
      } catch (err) {
        broadcastImportProgress({
          phase: 'error',
          done: lastDone,
          total: lastTotal,
          title: '',
          message: err instanceof CoreError ? err.message : `导入执行异常：${err instanceof Error ? err.message : String(err)}`
        });
        throw err; // 错误信封透传渲染层（二选一校验/占用等中文原因）
      }
      const message = result.cancelled
        ? `已取消：已导入 ${result.createdCount} 篇，已完成部分保留`
        : [
            `导入完成：新增 ${result.createdCount} 篇`,
            result.failedCount > 0 ? `失败 ${result.failedCount} 篇（详见清单）` : '',
            result.mediaMissing > 0 ? `缺失媒体 ${result.mediaMissing} 处（引用保留）` : ''
          ]
          .filter((s) => s.length > 0)
          .join(' · ');
      broadcastImportProgress({
        phase: result.cancelled ? 'cancelled' : 'done',
        done: lastDone,
        total: lastTotal,
        title: '',
        result,
        message
      });
      return { total: lastTotal };
    })
  );
  ipcMain.handle(
    IPC.ImportCancel,
    handle(async () => {
      ctx.services.import.cancel();
    })
  );
  ipcMain.handle(
    IPC.ImportPickFile,
    handle(async () => {
      // media:pickVideo 先例形态（通道归属定夺：独立 import:pickFile 不重载——标题/过滤语义不同）
      const win = BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0] ?? null;
      const res = await dialog.showOpenDialog(win, {
        title: '选择 Markdown 文件',
        properties: ['openFile'],
        filters: [
          { name: 'Markdown 文件', extensions: ['md', 'markdown'] },
          { name: '所有文件', extensions: ['*'] }
        ]
      });
      if (res.canceled || res.filePaths.length === 0) return null;
      return res.filePaths[0];
    })
  );

  // ---- 单篇 HTML 导出（0.11.0 批次 4 C11）----
  // 命名与 ExportNaming 同源（sanitizeFileStem 清洗 + uniqueFileName .html 扩展参数——缺省 .md 零回归）；
  // fs 职责留主进程（纯函数模块不沾 fs——§8 共享约定）；原子写 SafeFs 惯例（tmp + rename）
  ipcMain.handle(
    IPC.ExportHtml,
    handle(async (_e, payload: ExportHtmlPayload) => {
      const dir = typeof payload?.dir === 'string' ? payload.dir.trim() : '';
      if (dir.length === 0) {
        throw new CoreError('导出目录无效', 'VALIDATION');
      }
      const title = typeof payload?.title === 'string' ? payload.title : '';
      const noteId = typeof payload?.noteId === 'string' ? payload.noteId : '';
      const html = typeof payload?.html === 'string' ? payload.html : '';
      if (html.length === 0) {
        throw new CoreError('导出内容为空', 'VALIDATION');
      }
      const dirStat = await fsp.stat(dir).catch(() => null);
      if (dirStat === null || !dirStat.isDirectory()) {
        throw new CoreError('导出目录不存在', 'VALIDATION');
      }
      // 命名规划：标题清洗（空回退笔记 id）+ .html 既有名扫描（小写形态，大小写不敏感适配 Windows）+ 同名序号
      const stem = ExportNaming.sanitizeFileStem(title, noteId);
      const existing = await fsp.readdir(dir).catch(() => [] as string[]);
      const taken = new Set(
        existing.filter((name) => name.toLowerCase().endsWith('.html')).map((name) => name.toLowerCase())
      );
      const fileName = ExportNaming.uniqueFileName(stem, taken, '.html');
      await new SafeFs().atomicWrite(join(dir, fileName), html);
      return { fileName };
    })
  );

  // ---- 单篇 PDF 导出（0.14.0 批次 3 C60）----
  // 薄委托 main/pdf-export 模块（「Electron 能力留主进程」纪律强化——模块本身即主进程模块；
  // 命名职责留主进程 + busy 占用 ValidationError 中文 / 取消 null 静默 / 失败 CoreError 中文）
  ipcMain.handle(
    IPC.NoteExportPdf,
    handle(async (_e, payload: NoteExportPdfPayload) => {
      const html = typeof payload?.html === 'string' ? payload.html : '';
      if (html.length === 0) {
        throw new CoreError('导出内容为空', 'VALIDATION'); // export:html 同款校验口径
      }
      const lastDir = typeof payload?.lastDir === 'string' ? payload.lastDir.trim() : '';
      // C69 一频道两态分流（0.15.0 批次 4 T09，设计 D4②）：payload.dir 非空 → 目录写入分支
      //（批量 PDF——无保存对话框，直接落用户选定目录）；缺省 → 保存对话框分支（现状零回归）
      const dir = typeof payload?.dir === 'string' ? payload.dir.trim() : '';
      if (dir.length > 0) {
        return exportPdfToDir({
          title: typeof payload?.title === 'string' ? payload.title : '',
          noteId: typeof payload?.noteId === 'string' ? payload.noteId : '',
          html,
          dir
        });
      }
      return exportPdfFromHtml({
        title: typeof payload?.title === 'string' ? payload.title : '',
        noteId: typeof payload?.noteId === 'string' ? payload.noteId : '',
        html,
        ...(lastDir.length > 0 ? { lastDir } : {})
      });
    })
  );

  // ---- AI 问答（0.19.0 批 3 C95——ai 域 invoke 两枚；ADR-004 主进程代理面强制：
  //      编排归 main/ai-client（检索 + fetch + SSE 自解析 + 流式推送），handler 薄委托；
  //      ai:stream 推送发送路线 = broadcastAiStream（bulk:progress 先例——PUSH_CHANNELS
  //      硬编码集合零触碰，ipc-contract 零编辑判定承用）----
  ipcMain.handle(
    IPC.AiAsk,
    handle(async (_e, payload: AiAskPayload) => ctx.aiClient.ask(payload))
  );
  ipcMain.handle(
    IPC.AiCancel,
    handle(async (_e, payload: AiCancelPayload) => {
      ctx.aiClient.cancel(payload?.requestId ?? ''); // 幂等——重复 cancel no-op（AiClient 内判定）
    })
  );

  // ---- 网页剪藏（0.19.0 批 3 C109——clip 域 invoke 两枚；system-design §4.3/§4.5/§7.1 受控
  //      登记：87→89。编排归 main/clip-service（坑 #12 新逻辑外提——本文件仅注册行）：
  //      fetch 面 URL 校验 + link-fetcher 词族元数据提取 + 任何失败降级 ok 信封 degraded
  //      字段非错误；save 面 §4.5 写序 create→媒体本地化（media-service 直调选型 §7.3）→
  //      body 重写 update。零推送频道——clip:progress = 批 3+ 议题升级路径登记）----
  ipcMain.handle(
    IPC.ClipFetch,
    handle(async (_e, payload: ClipFetchPayload) => fetchClipSnapshot(payload))
  );
  ipcMain.handle(
    IPC.ClipSave,
    handle(async (_e, payload: ClipSavePayload) => saveClipNote(ctx.services, payload))
  );

  // ---- 闪卡与间隔重复（0.20.0 批 4 iter-4 C105——srs 域 invoke 两枚；system-design §4.6/§7.1
  //      受控登记：89→91 批 4 增量前二枚（note:encrypt/note:decrypt = iter-5 C106 面登记）。
  //      SrsService 写权限（§4.4 + iter-3 F-1 案 B 延展——grade 排期写 main 独占；标记卡注册
  //      调和写双端同谱：srs:due 与 MCP list_due_cards 同调 registerCardsFromMark，C94 双端
  //      同源零漂移）；队列面 = 仅活跃笔记（§4.2 裁定——回收站零入队，listAll 活跃区直读
  //      get_related handler 同口径）；零推送频道——队列拉取/评分保存请求-应答面，§0.1 推送
  //      零新增声明兑现）----
  ipcMain.handle(
    IPC.SrsDue,
    handle(async (_e, payload?: { limit?: number }) => {
      const limit = normalizeSrsLimit(payload?.limit); // VALIDATION：limit 越界（§4.6 错误面）
      const today = todayISO(); // 本地日期语义（shared/srs 单一来源——MCP todayISO() 同口径）
      const notes = await ctx.services.notes.listAll();
      const byId = new Map(notes.map((n) => [n.meta.id, n]));
      // F-1 注册装配（iter-3——system-design §3.2 案 B：due 拉取前全库调和注册，批 4 头注
      // 「全库调和注册链 = 深化候选」落地；扫描源 = listAll 内存流（body 常驻零文件重读）；
      // 加密占位 body='' 天然零围栏排除（AC-06 数据面）；注册 dirty → persist 排队
      // best-effort——MCP list_due_cards 同谱同调 C94 双端同源；total 口径零改动）
      for (const n of notes) {
        ctx.services.srs.registerCardsFromMark(n.meta.id, n.body, today);
      }
      const active = ctx.services.srs.getCards().filter((s) => byId.has(s.noteId));
      // total = 全量到期数截断前口径（C76 截断披露先例语义）；due = limit 截断队列
      //（MCP list_due_cards 同编排同源——filterDueCards shared 纯函数三端同源 C94 先例族）
      const dueAll = filterDueCards(active, today, Number.MAX_SAFE_INTEGER);
      const due = dueAll.slice(0, limit).flatMap((c) => {
        const note = byId.get(c.noteId);
        return note === undefined ? [] : [srsDueCardView(c, note)];
      });
      return { due, total: dueAll.length, generatedAt: new Date().toISOString() };
    })
  );
  ipcMain.handle(
    IPC.SrsGrade,
    handle(async (_e, payload: SrsGradePayload) => {
      const grade = assertSrsGrade(payload?.grade); // VALIDATION：grade 值域（§4.6 双层防御）
      const cardId = typeof payload?.cardId === 'string' ? payload.cardId : '';
      const today = todayISO();
      // NotFoundError 中文信封族（cardId 不存在——SrsService.grade §4.4 校验链；SM-2 排期
      // scheduleCard shared 同源——写期调和 prune 服务内 best-effort §4.2）
      const graded = await ctx.services.srs.grade(cardId, grade, today);
      // dueRemaining = 评分后今日剩余队列数（状态栏披露面数据源 §4.5——srs:due total 同口径：
      // 活跃过滤 + nextDue ≤ 今日；评分卡 nextDue = today+interval ≥ 明日天然出局）
      const notes = await ctx.services.notes.listAll();
      const activeIds = new Set(notes.map((n) => n.meta.id));
      const dueRemaining = ctx.services.srs
        .getCards()
        .filter((s) => activeIds.has(s.noteId) && s.nextDue <= today).length;
      return { cardId, nextDue: graded.nextDue, interval: graded.interval, repetitions: graded.repetitions, dueRemaining };
    })
  );

  // ---- 笔记加密（0.20.0 批 4 iter-5 C106——note 域 invoke 两枚；system-design §5.5/§7.1
  //      受控登记：91→93 批 4 增量后二枚。ADR-007 会话内存主案——密钥材料 main 进程会话内存
  //      纪律（passphrase IPC 传输面即弃；会话密钥 = ctx.services.noteKeys Map 内存面）；原面包
  //      读取编排（readNoteRawForCrypto——零序列化漂移：整文件加密 = front-matter+body 原始
  //      全文密文内；已加密拒绝判别独立于会话密钥在位）；分类错误 NoteCryptoError extends
  //      CoreError——toError 映射既有链零特设（三分类 code+中文 message 词族 §5.3）----
  ipcMain.handle(
    IPC.NoteEncrypt,
    handle(async (_e, payload: NoteEncryptPayload) => {
      const noteId = typeof payload?.noteId === 'string' ? payload.noteId : '';
      const passphrase = typeof payload?.passphrase === 'string' ? payload.passphrase : '';
      // VALIDATION：noteId 空（UUID 形态闸 vault.assertNoteId——readNoteRawForCrypto 内）/
      // 口令空（§5.5 校验闸清单「口令空」）
      if (noteId.length === 0) throw new ValidationError('笔记 ID 不能为空');
      if (passphrase.length === 0) throw new ValidationError('密钥不能为空');
      const { abs, raw } = await readNoteRawForCrypto(ctx, noteId);
      // VALIDATION：已加密拒绝（§5.4 create 面零加密语义——再加密拒绝词族；密钥轮换 =
      // batch 4+ 登记范围控制；哨兵判别独立于会话密钥——加密后本会话仍可读语义不干扰前置闸）
      if (isEncryptedFile(raw)) {
        throw new ValidationError('笔记已加密——请先解密或经解密面处理');
      }
      // 整文件加密（原始字节面零漂移）→ 原子写密文（写入三纪律全量沿用：tmp+rename /
      // 路径穿越防护 vault.resolveSafe / mtime 链零触碰——加密动作非编辑面）→ 会话密钥注册
      //（encrypt 成功 = 注册 §5.2——加密后本会话仍可读：note:read 透明解密面可达）
      const { fileContent } = encryptNote(raw, passphrase);
      await noteCryptoSafeFs.atomicWrite(abs, fileContent);
      ctx.services.noteKeys.set(noteId, passphrase);
      // iter-5b D-1 受控修复（OPEN-DECISIONS D-1 裁决「受控变更修复」接线面——rig 报告 §3.6 提案
      // controlled change）：密文落盘后定向索引刷新。reindexDoc 加密面 = 占位 doc 收敛（会话密钥
      // 注册 → 透明解密 encrypted:true → 占位标题「加密笔记」零明文入索引；search-service iter-5b
      // 受控修复面）——闭合「加密后搜索索引陈旧明文条目」P1 承诺级矛盾（披露词族「密文对外部工具
      // 与 MCP 不可读。」修复后为真）。best-effort 纪律同 note-service.notifyIndex 先例（索引失败
      // 不回滚已落盘密文；检索端 ensureFresh→refreshChanged 密文占位面懒兜底——不变量「加密后搜索
      // 索引无陈旧明文条目」于搜索面恒成立）。decrypt 面复核判定 = 自愈充分零改动（解密后明文重解析
      // 面 refreshChanged 自愈在册——ITERATION-NOTES iter-5b 登记）。
      try {
        await ctx.services.search.reindexDoc(noteId);
      } catch (err) {
        console.error(`[ipc] note:encrypt 索引刷新失败（id=${noteId}）:`, err);
      }
      return { noteId };
    })
  );
  ipcMain.handle(
    IPC.NoteDecrypt,
    handle(async (_e, payload: NoteDecryptPayload) => {
      const noteId = typeof payload?.noteId === 'string' ? payload.noteId : '';
      const passphrase = typeof payload?.passphrase === 'string' ? payload.passphrase : '';
      const mode = payload?.mode === 'decrypt' ? 'decrypt' : 'unlock'; // 缺省 'unlock'（§5.5）
      if (noteId.length === 0) throw new ValidationError('笔记 ID 不能为空');
      if (passphrase.length === 0) throw new ValidationError('密钥不能为空');
      // 幂等面：unlock 密钥已在 = 成功 no-op（ai:cancel 幂等先例族——文件面零触达）
      if (mode === 'unlock' && ctx.services.noteKeys.get(noteId) !== undefined) {
        return { noteId };
      }
      const { abs, raw } = await readNoteRawForCrypto(ctx, noteId);
      // VALIDATION：明文笔记拒绝（「笔记未加密」词族 §5.5——unlock/decrypt 两模式均以密文面
      // 为前提；明文笔记无 authTag 试验对象/无解密语义）
      if (!isEncryptedFile(raw)) {
        throw new ValidationError('笔记未加密');
      }
      if (mode === 'decrypt') {
        // 文件级解密落盘：原子写明文（front-matter+body 原始字节还原零内容丢失；解密失败
        // NoteCryptoError 三分类抛错——零写面密文零触达半成品纪律 §5.3）→ 会话密钥删除
        //（明文态零驻留——状态一致性 §5.2）
        const plain = decryptNote(raw, passphrase);
        await noteCryptoSafeFs.atomicWrite(abs, plain);
        ctx.services.noteKeys.delete(noteId);
      } else {
        // 解锁：密钥校验（authTag 试验——文件保持密文；正文经 note:read 重读透明解密面可达
        // §5.5）→ 会话密钥注册（unlock 成功 = 注册 §5.2——本会话有效诚实披露）
        decryptNote(raw, passphrase);
        ctx.services.noteKeys.set(noteId, passphrase);
      }
      return { noteId };
    })
  );

  // ---- 可观测与更新检查（expert-team-27 it3 v0.39.0 CR-05/CR-03——受控新频道两枚；
  //      batch3/batch4 频道总数钉 95→97 同轮同步；零推送频道——batch1 推送钉 8 枚零触）----
  // kb:reportError 渲染层报错通道（fire-and-forget：message/stack 截断防日志膨胀；
  // 三捕获面 window-error/unhandled-rejection/render-error-boundary 统一落盘 userData/logs/）
  ipcMain.handle(
    IPC.ReportError,
    handle(async (_e, payload: ReportErrorPayload) => {
      const source = typeof payload?.source === 'string' && payload.source.length > 0 ? payload.source : 'unknown';
      const message = typeof payload?.message === 'string' ? payload.message : '';
      const stack = typeof payload?.stack === 'string' ? payload.stack : undefined;
      ctx.logger.error('renderer', `渲染层错误 [${source}]: ${message}`, stack);
    })
  );
  // update:check 更新检查（手动触发零后台轮询；app.getVersion 版本单一来源——asar 内
  // package.json；fetch 注入面生产 = fetchLatestReleaseTag 全局 fetch + 超时，三态结果
  // data 面承载——failed 优雅降级下载页引导面恒在位，决策 #2 在册）
  ipcMain.handle(
    IPC.UpdateCheck,
    handle(async () => checkForUpdate(app.getVersion(), fetchLatestReleaseTag))
  );
}

/** 字节数 → 人类可读（备份终态摘要用；MB/KB 一档精度） */
function formatBytesShort(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
}