/**
 * 轻量全局状态存储：useSyncExternalStore 驱动的极简 store。
 * P0 单窗口场景不引入 redux/zustand；组件用 useApp(selector) 订阅切片。
 */
import { useSyncExternalStore } from 'react';
import { createElement } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import { renderToStaticMarkup } from 'react-dom/server';
import type {
  AppConfigPublic,
  BulkOperation,
  BulkProgress,
  BulkResult,
  BulkTagMode,
  ListDensityMode,
  ListSortMode,
  ListViewMode,
  McpStatus,
  Note,
  NoteType,
  SearchHit,
  SiyuanSyncDirection,
  SyncOverview,
  SyncProgress,
  VideoProgress
} from '../../shared/types';
import type { BulkStartPayload } from '../../shared/ipc';
import type { RenameRefsResult } from '../../shared/types';
import { BULK_BATCH_THRESHOLD } from '../../shared/constants';
import { KbError, isAudioRelPath, isVideoRelPath, kb, toMediaUrl } from '../api/kb';
import { applyPlaceholders, BUILTIN_TEMPLATES, findDefaultTemplate, localDateStamp, localTimeLabel } from '../lib/templates';
import { buildUndoRecord, type BulkUndoRecord } from '../lib/bulk-undo';
import { isNoteLocked, LOCK_BLOCKED_MESSAGE } from '../lib/note-lock';
// C106 密钥对话框信号源（0.21.0 expert-team-21 iter-1——selectNote 加密笔记 unlock 路由；
// store→lib 方向先例族 note-lock/video-task 同谱）
import { openNoteKeyDialog } from '../lib/note-key-dialog';
// CR-08 通用确认对话框（expert-team-27 it1 v0.37.0——生产面 window.confirm 模态化；store→lib
// 方向先例族 note-key-dialog 同谱；node 测试环境回退 window.confirm 既有桩零改动沿用）
import { openConfirm } from '../lib/confirm-dialog';
// C99 标签会话镜像伴生（0.21.0 expert-team-21 iter-4——selectNote 成功路径伴生两行，system-design
// §4.2 案 B 函数体最小增量；store→lib 方向先例族同上谱；tab-state 零 store import 零循环——
// 打开集合不入 AppState：ADR-003 红线 = 状态字段零新增，函数体增量 = 批 4 登记承载面）
import { activateTabForNote, openTabInSession } from '../lib/tab-state';
import {
  BACKGROUND_DOWNLOAD_MESSAGE,
  DOWNLOAD_BUSY_MESSAGE,
  runLinkDownload,
  type LinkDownloadRequest,
  type VideoDownloadTask
} from '../lib/video-task';
import { buildBulkTrashConfirmText, buildDeleteConfirmText, countBulkTitleRefs, countTitleRefs } from '../lib/delete-confirm';
import { findTitleCollisions, restoreDisclosedMessage } from '../lib/title-collision';
import { uniqueCopyTitle } from '../lib/note-duplicate';
import { buildMergeDoneText, buildMergeFailedText, buildSeparatorBlock, DUPLICATE_MERGE_MESSAGE, findDuplicateMergeTitles } from '../lib/merge-plan';
import { scanWikiTitleRefs } from '../../shared/wiki-refs';
import {
  buildCancelledText,
  buildDoneText,
  buildProgressText,
  type PdfBatchResult
} from '../lib/bulk-pdf-plan';
import { rehypeCodeTables } from '../lib/rehype-code-tables';
import {
  buildExportHtml,
  extractExportMediaRefs,
  rewriteBodyForExport,
  toFileUrl,
  EXPORT_HTML_IMAGE_MAX_BYTES,
  type ExportMediaAction
} from '../lib/export-html';
import {
  CHIP_MEDIA_KEY,
  CHIP_TAG_PREFIX,
  CHIP_TIME_KEY,
  CHIP_TYPE_PREFIX,
  EMPTY_ADV_FILTER,
  type AdvancedFilterState
} from '../lib/advanced-filter';
import { nextCurrent, prevCurrent } from '../lib/viewer-find';
import { createLocateIntent, type LocateIntent } from '../lib/locate-intent';
import { isDraftDirty, parseDraftTags, type EditorDraft } from '../lib/draft-guard';
import { dailyNoteTitle, pickDailyNote } from '../lib/daily-note';
import { appendCaptureLine, captureLine, INBOX_TITLE } from '../lib/quick-capture';
import { formatCombo } from '../lib/shortcuts';

/** 底部状态栏的一次性消息 */
export interface StatusMessage {
  kind: 'info' | 'error';
  text: string;
}

/** L2 持久错误通知（CR-10，expert-team-28 iter-1）：关键操作失败时 ErrorNotice 呈现；
 *  title 取自 error-map 映射表（原始 err.message 只进 detail 折叠区）；retry 仅可安全
 *  重入操作（保存/刷新类）携带，破坏性操作不传。单槽：新通知覆盖旧通知，手动关闭或
 *  重试成功后清除。 */
export interface ErrorNoticeState {
  title: string;
  detail?: string;
  retry?: () => void | Promise<void>;
}

/** 未保存更改确认框待执行意图（三意图编排，D3）：select=切换到他篇（携带目标 id）/
 *  cancelEditing=退出编辑（OQ2 已批准的 Esc 行为变更路径）/ delete=删除当前笔记（P1） */
export type UnsavedPendingIntent =
  | { kind: 'select'; targetId: string }
  | { kind: 'cancelEditing' }
  | { kind: 'delete' }
  /** 退出应用（0.16.0 批次 5 T08 C75 只增扩展——D5⑤：三按钮文案 [取消][放弃并退出][保存并退出]；
   *  终态走 window:closeResponse 应答通道——非编辑态/零脏即时放行不达此处） */
  | { kind: 'quit' };

/** C73 合并确认计划（0.16.0 批次 5 T10，设计 §3 接口补充——确认框渲染数据源；mergeConfirm 消费） */
export interface MergeConfirmPlan {
  /** 目标篇 id（首选中 = bulkSelectedIds[0]——Set 插入序 = 点击序，取消重选移至表尾语义登记） */
  targetId: string;
  targetTitle: string;
  /** 源篇 id 集（选择序——串行编排逐源处理序） */
  sourceIds: string[];
  sourceTitles: string[];
  /** 合并前披露的外部引用笔记数（scanWikiTitleRefs 并集去重 − 选中集自身；C68 族口径——降级 0 不阻断） */
  refCount: number;
}

/** 草稿提交终态（commitDraft）：saved=已保存 / discarded=放弃并重新加载 / failed=失败（错误已落状态栏） */
export type DraftCommitOutcome = 'saved' | 'discarded' | 'failed';

/** 全局应用状态 */
export interface AppState {
  /** 首屏数据是否加载完成 */
  ready: boolean;
  config: AppConfigPublic | null;
  /** 全量笔记列表（updatedAt 倒序） */
  notes: Note[];
  /** 全部标签 */
  tags: string[];
  /** 列表过滤：类型 / 标签（null = 不过滤） */
  filterType: NoteType | null;
  filterTag: string | null;
  /** 搜索结果（null = 非搜索模式，展示 notes 列表） */
  searchHits: SearchHit[] | null;
  searchQuery: string;
  /** 是否处于回收站视图（true = ItemList 展示 .trash/ 笔记 + 还原按钮） */
  viewTrash: boolean;
  /** 是否处于待办视图（0.12.0 批次 5-1 T10；会话态不落盘——viewTrash 先例同款；
   *  与回收站/搜索/过滤互斥经 toggleTodoView 单点 + 既有退出点机械扩展收敛） */
  viewTodos: boolean;
  /** 待办视图「显示已完成」开关（0.13.0 批次 5-2 C51；会话态不落盘——viewTrash/viewTodos 同款；
   *  退出点重置：toggleTodoView 取反 + Sidebar 三处 + commands 四处 + SearchBar doSearch 一处的
   *  既有 viewTodos:false 退出点机械增量 showCompletedTodos:false——「重启/切换视图重置」口径） */
  showCompletedTodos: boolean;
  /** 回收站笔记列表（viewTrash=true 时同步刷新） */
  trashNotes: Note[];
  /** 当前选中笔记 */
  selectedId: string | null;
  selected: Note | null;
  /** 选中笔记的文件 mtime（编辑提交的乐观锁基准） */
  selectedMtimeMs: number;
  /** 是否处于编辑模式 */
  editing: boolean;
  mcpStatus: McpStatus | null;
  settingsOpen: boolean;
  linkCollectorOpen: boolean;
  videoSaverOpen: boolean;
  // ---- 链接视频下载任务（视频下载后台化 media-download-bg；会话态不落盘——pdfBatchRunning 族注释惯例同款登记）----
  /** 链接下载任务态（null = 无任务曾发起/终态后保留终态快照；任务锁 + 状态栏指示 + 空条目清理引用载体；
   *  下一次发起时整对象覆盖；终态收敛单点在 runLinkDownload——设计 D1/D2） */
  videoDownloadTask: VideoDownloadTask | null;
  statusMessage: StatusMessage | null;
  /** L2 持久错误通知（CR-10，expert-team-28 iter-1）：null = 无待呈现错误；不入 overlayOpen 名单 */
  errorNotice: ErrorNoticeState | null;
  /** 同步面板是否打开（非模态，可随时关闭） */
  syncPanelOpen: boolean;
  /** 面板聚焦的方向：push=推送预览与确认；pull=拉取范围勾选 */
  syncDirection: SiyuanSyncDirection;
  /** 同步总览（面板打开与应用启动时拉取） */
  syncOverview: SyncOverview | null;
  /** 最近一条同步进度（running 期间随推送更新；终态后保留最后一次） */
  syncProgress: SyncProgress | null;
  /** 顶栏「推送到思源」一次点击直达：面板打开后自动发起预检（用后即清） */
  syncAutoStart: SiyuanSyncDirection | null;
  // ---- 批量操作（0.7.0）----
  /** 批量管理模式开关（三形态列表共享；关闭即清空选择集） */
  bulkMode: boolean;
  /** 批量管理勾选的笔记 id（发起操作与「已选 N 条」按「选中 ∩ 当前视图可见」交集计算） */
  bulkSelectedIds: string[];
  /** 进行中的批量任务进度（null = 无任务运行；bulk:progress running 推送逐条更新） */
  bulkProgress: BulkProgress | null;
  /** 终态结果快照（成功/跳过/失败 + 逐条原因；操作栏汇总可关闭） */
  bulkResult: BulkResult | null;
  // ---- 批量撤销（0.10.0 批次 3 C27）----
  /** 最近一次已完成 trash/tag 任务的撤销记录（会话态不落盘——exportLastDir 先例注释同款登记；
   *  新任务开始/应用重启即失效；撤销完成即清——一次性语义 UNCLEAR-12） */
  lastBulkUndo: BulkUndoRecord | null;
  /** 任务发起时的 operation+ids（终态据此构建撤销记录——BulkResult 只含 issues 不含成功清单，
   *  成功 id = 请求 ids − issues id 集，buildUndoRecord 纯函数） */
  pendingBulkRequest: { operation: BulkOperation; ids: string[] } | null;
  /** 批量还原同名冲突篇数（0.15.0 批次 4 C67，设计 D3：终态聚合——成功还原集中存在同名笔记的
   *  篇数；>0 时 BulkResultSummary restore 特有行渲染；仅渲染层会话态不落盘——bulkResult 先例
   *  注释同款；startBulkRun 发起置 0 + 非 restore completed 终态归零防陈旧残留） */
  bulkRestoreCollisions: number;
  /** 批量移入回收站外部引用计数（0.15.0 批次 4 C68，设计 D6：发起时一次计算缓存——>20 确认
   *  事前追加行与 ≤20 终态结果面事后追加行共用；仅渲染层会话态不落盘——bulkRestoreCollisions
   *  先例注释同款；startBulkRun 发起置 0 + 非 trash 终态归零防陈旧残留） */
  bulkTrashRefCount: number;
  /** 批量移入回收站事前披露标志（>20 门槛确认且 N>0 → true——每路径恰一次口径：>20 = 事前
   *  only 终态不重复；≤20 = 事后 only 事前无确认裁定 5 文化维持；startBulkRun 随任务重置） */
  bulkTrashPreDisclosed: boolean;
  // ---- 批量 PDF 导出（0.15.0 批次 4 C69，设计 D4——会话态不落盘：exportLastDir/exportPdfRunning
  //  先例注释同款登记；零 prefs 零 config——PREFS_VERSION=2 不动）----
  /** 会话内最近一次 PDF 导出目录（pdfLastDir——exportLastDir L144 先例同款；原生目录对话框回写） */
  pdfLastDir: string;
  /** 批量 PDF 任务是否运行中（任务锁语义——与 bulkProgress/exportPdfRunning 三向互斥 D4③；
   *  startBulkRun 入口增守卫行：批量 PDF 运行中拒绝既有批量操作发起） */
  pdfBatchRunning: boolean;
  /** 批量 PDF 取消请求标志（篇间检查点——置位后当前篇完成即终态；C25「已完成部分保留」纪律） */
  pdfCancelRequested: boolean;
  /** 批量 PDF 进度文案（状态栏与 BulkActionBar 进度区双呈现同源——「正在导出 PDF {i}/{N}…」） */
  pdfBatchProgressText: string;
  /** 批量 PDF 终态结果（非 null = 终态卡渲染——成功/失败计数 + 失败原因逐条 + 打开目录/完成） */
  pdfBatchResult: PdfBatchResult | null;
  /** 导出面板是否打开 */
  exportDialogOpen: boolean;
  /** 打标对话框模式（null = 关闭） */
  tagDialogMode: BulkTagMode | null;
  /** 会话内最近一次导出目录（P1-02；仅渲染层会话态，不落盘） */
  exportLastDir: string;
  /** PDF 导出任务是否运行中（0.14.0 批次 3 C60；任务锁语义注释登记——backupRunning 先例同款：
   *  busy 口径按钮与命令面板动作置忙防御，主进程 pdf-export 模块级 busy 双保险；仅渲染层会话态不落盘） */
  exportPdfRunning: boolean;
  // ---- 一键全库备份（0.11.0 批次 4 C06）----
  /** 备份与恢复对话框是否打开（入 overlayOpen 口径与 Esc 层序——advancedFilter 之后插入，设计 §8 序表） */
  backupDialogOpen: boolean;
  /** 会话内最近一次备份/还原目录（backupLastDir 先例 exportLastDir 同款登记；仅渲染层会话态，不落盘） */
  backupLastDir: string;
  /** 备份/还原任务是否运行中（任务锁语义：运行中 Esc 与遮罩点击不关对话框——exportDialog bulkProgress 锁定先例同款；进度数据本身为组件本地态不入 store） */
  backupRunning: boolean;
  // ---- 导入生态（0.11.0 批次 4 C10）----
  /** 导入对话框是否打开（入 overlayOpen 口径与 Esc 层序——backupDialog 之后插入，设计 §8 最终序表） */
  importDialogOpen: boolean;
  /** 会话内最近一次导入文件夹（importLastDir 会话态不落盘；仅渲染层会话态） */
  importLastDir: string;
  /** 导入任务是否运行中（任务锁语义同 backupRunning；进度数据为组件本地态不入 store） */
  importRunning: boolean;
  // ---- 图片放大（0.12.0 批次 5-1 C34）----
  /** 放大浮层图片源（会话态不落盘——null = 关闭，outlineOpen 先例同款登记；入 overlayOpen 口径与
   *  Esc 层序——importDialog 之后插入，设计 §8 序表；多图独立开合：关闭即清、再开即新） */
  lightboxSrc: string | null;
  // ---- 文内搜索（0.12.0 批次 5-1 T05）----
  /** 文内搜索栏开关（会话态不落盘——outlineCollapsed 同款登记；非模态不入 overlayOpen 名单，D1 定夺；
   *  入 closeTopLayer 层序；切换笔记/清除选中即关闭并重置——PRD P0 会话态口径） */
  inNoteFindOpen: boolean;
  /** 文内搜索查询词（会话态不落盘；查询变更 → current 重置 0——实时重算） */
  inNoteFindQuery: string;
  /** 文内搜索当前命中索引（0 起；会话态不落盘；stepInNoteFind 环绕流转） */
  inNoteFindCurrent: number;
  /** 文内搜索大小写敏感开关（0.14.0 批次 3 C54 Aa 按钮；会话态不落盘——C37 查询同族；
   *  切换笔记/关栏重置 false；ViewerEditor 重放 effect 依赖——切换即重算） */
  inNoteFindCaseSensitive: boolean;
  /** 文内搜索正则开关（0.14.0 批次 3 C54 .* 按钮；会话态不落盘；重置口径同 Aa——
   *  正则默认大小写不敏感、与 Aa 叠加去 i（OQ2）；无效正则计数区「正则表达式无效」） */
  inNoteFindRegex: boolean;
  // ---- 搜索段落定位（0.12.0 批次 5-1 T06）----
  /** 定位意图（会话态不落盘——搜索命中行/待办行点击携带查询词；时机语义单一来源
   *  lib/locate-intent.ts：consume 保留 / switchNote/newSearch/degrade 清除，OQ9——
   *  高亮持续至切换笔记或发起新搜索；selectNote/clearSelection/doSearch/openInNoteFind 四处接线） */
  locateIntent: LocateIntent | null;
  // ---- 草稿保护（0.12.0 批次 5-1 T07）----
  /** 编辑器草稿镜像（MarkdownEditor 击键 useEffect 同步；仅编辑态非 null——卸载 effect 清空
   *  镜像与基线，单点清理覆盖一切退出路径；D3 草稿可达性定夺） */
  editorDraft: EditorDraft | null;
  /** 进入编辑时快照（MarkdownEditor 挂载 effect [] 依赖捕获——防 watcher 刷新 note prop 污染基线） */
  editorBaseline: EditorDraft | null;
  /** 未保存更改确认框是否打开（入 overlayOpen 名单与 Esc 层序——inNoteFind 之后插入，设计 §8 序表；
   *  Esc = 「取消」语义：关框留编辑态） */
  unsavedChangesOpen: boolean;
  /** 确认框待执行意图（select=切换到他篇 / cancelEditing=退出编辑 / delete=删除——三意图编排 D3） */
  unsavedPendingIntent: UnsavedPendingIntent | null;
  /** C75 退出握手在途会话字段（0.16.0 批次 5 T08，设计 D5③——对话框已开重复 close 请求防重；
   *  仅渲染层会话态不落盘；初值 false；quit 路径置位、终态应答复位——pdfBatchRunning 族纪律） */
  quitHandshakePending: boolean;
  // ---- 标签治理（0.12.0 批次 5-1 C40）----
  /** 标签管理对话框是否打开（命令面板 tags.manage 动作入口；入 overlayOpen 口径与 Esc 层序——
   *  unsavedChanges 之后插入，设计 §8 最终序表） */
  tagManageOpen: boolean;
  /** 标签治理任务是否运行中（任务锁语义：执行中 Esc 与遮罩点击不关——exportDialog/backupDialog
   *  先例同款；进度数据为组件本地态不入 store） */
  tagGovernRunning: boolean;
  // ---- 重命名引用同步（0.13.0 批次 5-2 C43，D1 编排——OQ1 已批准）----
  /** 重命名确认框载荷（null = 关闭；MarkdownEditor doSave 标题变更检测直 set——不保存、留编辑态；
   *  入 overlayOpen 名单（16→17）与 Esc 层序——tagsManage 之后、焦点模式之前插入，设计 D6/§8 序表） */
  renameConfirm: { oldTitle: string; newTitle: string; refIds: string[]; duplicateTitle: boolean } | null;
  /** 引用同步任务是否运行中（任务锁语义：执行中 Esc/遮罩点击不关——closeTagManageDialog 先例同款；
   *  取消只能经对话框按钮终态后） */
  renameRefsRunning: boolean;
  /** C73 合并确认计划（0.16.0 批次 5 T10，设计 D7——非 null = 确认框开启；overlayOpen 名单
   *  17→18 成员；会话态不落盘；执行终态清空——bulkSelectedIds 清选纪律同款） */
  mergeConfirm: MergeConfirmPlan | null;
  /** C73 合并执行任务锁（pdfBatchRunning 族形态——执行期入口按钮禁用 + finally 必达复位零锁残留；
   *  会话态不落盘；秒级单人规模无取消无进度——C40 UNCLEAR-7 先例） */
  mergeRunning: boolean;
  /** 引用同步终态结果（result 态结果面板数据——「引用更新完成：成功 {n} 篇 · 失败 {m} 篇」+ 逐条；
   *  C40 结果面板先例；关闭确认框即清） */
  renameRefsResult: RenameRefsResult | null;
  // ---- 全局快捷键（0.8.0 C23）----
  /** 搜索框聚焦计数（注册表 search.focus 递增；SearchBar 监听 tick>0 且变化时 focus+select；先例 syncAutoStart） */
  searchFocusTick: number;
  /** 编辑器保存计数（注册表 editor.save 递增；MarkdownEditor 监听 tick 调 doSave，CONFLICT 确认流留在组件内） */
  editorSaveTick: number;
  /** 快捷键帮助面板是否打开（? 键 / 命令面板动作） */
  shortcutHelpOpen: boolean;
  /** 命令面板是否打开（Ctrl/Cmd+K；与快速切换器互斥由打开动作显式保证） */
  commandPaletteOpen: boolean;
  /** 快速切换器是否打开（Ctrl/Cmd+O；与命令面板互斥由打开动作显式保证） */
  quickSwitcherOpen: boolean;
  // ---- 快速收集（0.13.0 批次 5-2 C44）----
  /** 收集输入浮层是否打开（会话态不落盘；非模态不入 overlayOpen——inNoteFind 先例；
   *  入 closeTopLayer 层序 captureOverlay 层——hitsPreview 之后插入，设计 D6/§8 序表；
   *  输入框聚焦态 Esc 经注册表放行命中层序，「输入态 Esc 放行」既有断言天然覆盖） */
  captureOverlayOpen: boolean;
  // ---- 大纲与折叠（0.9.0 批次 2 C03）----
  /** 大纲面板是否打开（会话态不落盘，OQ2 裁定；exportLastDir 先例注释同款登记；默认 false） */
  outlineOpen: boolean;
  /** 折叠中的标题 key 列表（会话态不落盘；selectNote/clearSelection 重置，watcher 正文变化修剪陈旧 key） */
  outlineCollapsed: string[];
  // ---- 双向链接（0.10.0 批次 3 C01）----
  /** 链接面板是否打开（会话态不落盘，outlineOpen 同款登记；三面板互斥经 setViewerPanel 收敛） */
  linkPanelOpen: boolean;
  // ---- 本地版本历史（0.10.0 批次 3 C05）----
  /** 历史面板是否打开（会话态不落盘；三面板互斥经 setViewerPanel 收敛；T02 扩展） */
  historyOpen: boolean;
  // ---- 命中预览（0.13.0 批次 5-2 C48）----
  /** 命中预览面板是否打开（会话态不落盘；setViewerPanel 互斥组第四成员 'hits' 杜绝与大纲重叠；
   *  selectNote/clearSelection 重置——搜索会话驱动例外口径 D6 登记；watcher 命中消失经
   *  ViewerEditor 条件渲染收起——PRD「命中消失收起」；入 closeTopLayer 层序 hitsPreview 层
   *  （inNoteFind 之后插入——设计 D6/§8 序表；非模态不入 overlayOpen） */
  hitsOpen: boolean;
  /** 已自动展开过命中预览的笔记 id 名单（会话态不落盘——「同笔记再进入不自动展开」跨切换生效；
   *  不随切换清除，一次性语义 OQ5 采纳） */
  hitPreviewShownIds: string[];
  // ---- 笔记模板（0.10.0 批次 3 C04）----
  /** 模板选择对话框是否打开（入 overlayOpen 口径与 Esc 层序——tagDialog 之后插入，设计 1.6.3） */
  templateDialogOpen: boolean;
  /** 模板新建的光标落位偏移（会话态；MarkdownEditor 挂载 effect 一次性消费后清 null——设计 1.6.3） */
  pendingEditorCursor: number | null;
  // ---- 高级过滤（0.10.0 批次 3 C28）----
  /** 高级过滤状态（会话态不落盘——P2 组合记忆亦不做；初值 EMPTY_ADV_FILTER） */
  advFilter: AdvancedFilterState;
  /** 高级过滤面板是否打开（内联下挂非模态浮层；入 overlayOpen 口径与 Esc 层序——templateDialog 之后插入） */
  advancedFilterOpen: boolean;
  // ---- 焦点模式（0.9.0 批次 2 C20）----
  /** 焦点/沉浸模式（会话态不落盘，OQ4 裁定；隐藏侧栏+列表两栏、保留顶栏/状态栏；不进 overlayOpen 口径） */
  focusMode: boolean;
  // ---- 置顶与最近（0.8.0 C25）----
  /** 置顶笔记 id（.kbmeta/prefs.json；不剪枝——还原后可恢复置顶；refreshNotes 联动刷新） */
  pinnedIds: string[];
  /** 最近访问笔记 id（MRU 序，上限 RECENT_MAX；记录时机 = selectNote 成功路径，fire-and-forget） */
  recentIds: string[];
  // ---- 标签颜色（0.13.0 批次 5-2 C46）----
  /** 标签名 → 色键（prefs.json tagColors 切片；refreshNotes prefsGet 联动搭车——watcher 刷新/
   *  删除/批量终态全路径覆盖；侧栏标签前色点渲染与 TagColorPicker 浮卡选中态消费） */
  tagColors: Record<string, string>;
  /** 色板浮卡目标标签（null = 关闭；会话态不落盘——tagColorPickerTag 非模态浮卡不入 overlayOpen，
   *  入 closeTopLayer 层序 tagColorPicker 层——advancedFilter 之后插入，设计 D6/§8 序表） */
  tagColorPickerTag: string | null;
  // ---- 搜索历史（0.13.0 批次 5-2 C47）----
  /** 最近搜索词（MRU 序，上限 QUERY_HISTORY_MAX；prefs.json queries 切片——refreshNotes
   *  prefsGet 联动搭车（零新增拉取路径）；SearchBar 聚焦空查询「最近搜索」下拉消费） */
  recentQueries: string[];
  // ---- 备份状态（0.14.0 批次 3 C58）----
  /** 最近一次成功备份时间（ISO 8601 UTC；null = 从未备份；prefs.json lastBackupAt 切片——
   *  refreshNotes prefsGet 联动搭车（零新增拉取路径，C46/C47 同款）；SettingsDialog「最近备份」行
   *  与 App.tsx bootstrap 启动轻提示消费；备份终态 BackupDialog refreshNotes 搭车即刷（P1 同会话即时） */
  lastBackupAt: string | null;
  // ---- 笔记锁定（0.14.0 批次 3 C55）----
  /** 锁定笔记 id 清单（prefs.json locks 切片——refreshNotes prefsGet 联动搭车零新增拉取路径；
   *  tryBeginEditing 单一守卫入口与阅读区锁定按钮/徽标消费；仅存本地 prefs——笔记 .md/指纹/同步记录零触碰） */
  locks: string[];
  // ---- 媒体播放增强（iter50-post5：提示续播/音量记忆）----
  /** 媒体播放位置记忆（prefs.json mediaPositions 切片——媒体相对路径归一化 key → 上次 currentTime 秒；
   *  refreshNotes prefsGet 联动搭车装载；MediaPlayer loadedmetadata 续播资格判定消费、
   *  timeupdate 节流(≈1s)/pause/卸载 flush 经 recordMediaPosition 回写；ended 置 0；
   *  老 prefs 缺字段回落 {} = 无提示现状零回归） */
  mediaPositions: Record<string, number>;
  /** 上次媒体音量（0–1；prefs.json mediaVolume 切片——refreshNotes prefsGet 联动搭车装载；
   *  MediaPlayer loadedmetadata 恢复、volumechange 节流回写经 recordMediaVolume；
   *  老 prefs 缺字段回落 1 = 默认音量现状零回归） */
  mediaVolume: number;
}

const initialState: AppState = {
  ready: false,
  config: null,
  notes: [],
  tags: [],
  filterType: null,
  filterTag: null,
  searchHits: null,
  searchQuery: '',
  viewTrash: false,
  viewTodos: false,
  showCompletedTodos: false,
  trashNotes: [],
  selectedId: null,
  selected: null,
  selectedMtimeMs: 0,
  editing: false,
  mcpStatus: null,
  settingsOpen: false,
  linkCollectorOpen: false,
  videoSaverOpen: false,
  videoDownloadTask: null,
  statusMessage: null,
  errorNotice: null,
  syncPanelOpen: false,
  syncDirection: 'push',
  syncOverview: null,
  syncProgress: null,
  syncAutoStart: null,
  bulkMode: false,
  bulkSelectedIds: [],
  bulkProgress: null,
  bulkResult: null,
  lastBulkUndo: null,
  pendingBulkRequest: null,
  bulkRestoreCollisions: 0,
  bulkTrashRefCount: 0,
  bulkTrashPreDisclosed: false,
  pdfLastDir: '',
  pdfBatchRunning: false,
  pdfCancelRequested: false,
  pdfBatchProgressText: '',
  pdfBatchResult: null,
  exportDialogOpen: false,
  tagDialogMode: null,
  exportLastDir: '',
  exportPdfRunning: false,
  backupDialogOpen: false,
  backupLastDir: '',
  backupRunning: false,
  importDialogOpen: false,
  importLastDir: '',
  importRunning: false,
  lightboxSrc: null,
  inNoteFindOpen: false,
  inNoteFindQuery: '',
  inNoteFindCurrent: 0,
  inNoteFindCaseSensitive: false,
  inNoteFindRegex: false,
  locateIntent: null,
  editorDraft: null,
  editorBaseline: null,
  unsavedChangesOpen: false,
  unsavedPendingIntent: null,
  quitHandshakePending: false,
  tagManageOpen: false,
  tagGovernRunning: false,
  renameConfirm: null,
  renameRefsRunning: false,
  mergeConfirm: null,
  mergeRunning: false,
  renameRefsResult: null,
  searchFocusTick: 0,
  editorSaveTick: 0,
  shortcutHelpOpen: false,
  commandPaletteOpen: false,
  quickSwitcherOpen: false,
  captureOverlayOpen: false,
  hitsOpen: false,
  hitPreviewShownIds: [],
  outlineOpen: false,
  outlineCollapsed: [],
  linkPanelOpen: false,
  historyOpen: false,
  templateDialogOpen: false,
  pendingEditorCursor: null,
  advFilter: EMPTY_ADV_FILTER,
  advancedFilterOpen: false,
  focusMode: false,
  pinnedIds: [],
  recentIds: [],
  tagColors: {},
  tagColorPickerTag: null,
  recentQueries: [],
  lastBackupAt: null,
  locks: [],
  mediaPositions: {},
  mediaVolume: 1
};

type Listener = () => void;

class Store {
  private state: AppState = initialState;
  private readonly listeners = new Set<Listener>();

  getSnapshot(): AppState {
    return this.state;
  }

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  /** 浅合并补丁并通知订阅者 */
  set(patch: Partial<AppState>): void {
    this.state = { ...this.state, ...patch };
    for (const listener of this.listeners) listener();
  }
}

export const store = new Store();

/** 订阅状态切片的 React Hook（selector 返回值需引用稳定：原始值或 state 内数组） */
export function useApp<S>(selector: (state: AppState) => S): S {
  return useSyncExternalStore(
    store.subscribe,
    () => selector(store.getSnapshot())
  );
}

/** 错误对象 → 可展示文案 */
function messageOf(err: unknown): string {
  if (err instanceof KbError) return err.message;
  if (err instanceof Error) return err.message;
  return String(err);
}

/** 执行异步动作：异常统一落到状态栏错误消息。
 *  参数放宽为 Promise<unknown>（批次 5-1 T06）：selectNote 返回类型增为 Promise<boolean>
 * （true=已选中 / false=被脏草稿守卫拦截——只增签名），既有 `run(() => selectNote(id))`
 * 调用方忽略返回值零回归。 */
export async function run(action: () => Promise<unknown>): Promise<void> {
  try {
    await action();
  } catch (err) {
    store.set({ statusMessage: { kind: 'error', text: messageOf(err) } });
  }
}

/** 关闭 L2 持久错误通知（手动关闭 / 重试成功后清除） */
export function dismissErrorNotice(): void {
  store.set({ errorNotice: null });
}

// ---- 常用动作 ----

/**
 * 设置列表排序方式（0.12.0 批次 5-1 C33，设计 1.4.3）：经既有 config:set 通道变更即存
 * （SettingsDialog applyPatch 先例——落盘成功后更新 store.config，ItemList 排序即时生效免重启）；
 * 调用方经 run() 包裹，失败落状态栏。
 */
export async function setListSort(mode: ListSortMode): Promise<void> {
  const next = await kb.setConfig({ list: { sort: mode } });
  store.set({ config: next });
}

/**
 * 设置列表密度档位（0.13.0 批次 5-2 C50，设计 1.4.2）：经既有 config:set 通道变更即存
 * （setListSort 同构；落盘成功后更新 store.config，ItemList 的 data-density 属性即时生效免重启）；
 * 调用方经 run() 包裹，失败落状态栏。
 */
export async function setListDensity(mode: ListDensityMode): Promise<void> {
  const next = await kb.setConfig({ list: { density: mode } });
  store.set({ config: next });
}

/** 刷新笔记列表与标签（回收站视图开启时同步刷新回收站列表） */
export async function refreshNotes(): Promise<void> {
  const [notes, tags] = await Promise.all([kb.listNotes(), kb.listTags()]);
  const patch: Partial<AppState> = { notes, tags };
  // 回收站视图开启时同步刷新 .trash/ 列表（软删除/还原实时反映）
  if (store.getSnapshot().viewTrash) {
    patch.trashNotes = await kb.listTrashNotes();
  }
  // 选中的笔记可能已被删除/更新 → 同步刷新选中态
  const state = store.getSnapshot();
  if (state.selectedId) {
    const fresh = notes.find((n) => n.meta.id === state.selectedId);
    if (fresh) {
      patch.selected = fresh;
    } else {
      patch.selected = null;
      patch.selectedId = null;
      patch.editing = false;
    }
  }
  store.set(patch);
  // 置顶与最近联动（设计 1.8.3）：末尾顺带拉取 prefs——watcher 刷新/删除/批量终态/设置变更
  // 全走此路径，置顶组与最近分区实时一致（含剪枝跟随）；失败静默保持现状不清空
  // （仿 syncOverview 静默先例，不落状态栏）。0.13.0 批次 5-2 C46：tagColors 切片同一切片搭车
  //（零新增拉取路径——颜色随 prefs 实时一致，点色即显免重启）。
  // 0.14.0 批次 3 C58：lastBackupAt 切片同一切片搭车（备份终态 BackupDialog refreshNotes 调用
  // 即刷「最近备份」行——P1 同会话即时达成，零新机制）
  // iter50-post5：mediaPositions/mediaVolume 切片同一切片搭车（媒体播放状态随 prefs 装载——
  // C46/C47/C58 同款零新增拉取路径；老 prefs 无新键由服务端 normalize 补默认 {} / 1 回落现状）
  void kb.prefsGet()
    .then((data) => store.set({ pinnedIds: data.pins, recentIds: data.recent, tagColors: data.tagColors, recentQueries: data.queries, lastBackupAt: data.lastBackupAt, locks: data.locks, mediaPositions: data.mediaPositions, mediaVolume: data.mediaVolume }))
    .catch(() => undefined);
}

/** 选中笔记（读取全文 + mtime，退出编辑模式；成功后记录最近访问；顺带重置折叠态——OQ2 会话态口径；
 *  文内搜索三项重置——C37 切换笔记即关闭重置，PRD P0 会话态口径；locateIntent 清除——C38 switchNote 时机）。
 *  返回类型（T06 只增签名）：true = 已选中；T07 起 false = 被脏草稿守卫拦截（确认框接管）——
 *  既有调用方忽略返回值零回归；openNoteAndLocate 消费该值。 */
export async function selectNote(id: string): Promise<boolean> {
  // 脏草稿守卫（批次 5-1 T07，D3 拦截点定夺 = store 层单一入口全路径覆盖）：
  // 编辑态 && 切换到另一篇 && 镜像判脏 → 打开确认框（intent=select）并返回 false（调用方接管）；
  // 同篇重选不拦截（PRD 触发点①限定「切换选中另一篇笔记」，UNCLEAR-4）；非脏路径现状零回归
  const guardState = store.getSnapshot();
  if (
    guardState.editing &&
    guardState.selectedId !== null &&
    guardState.selectedId !== id &&
    isDraftDirty(guardState.editorBaseline, guardState.editorDraft)
  ) {
    store.set({ unsavedChangesOpen: true, unsavedPendingIntent: { kind: 'select', targetId: id } });
    return false;
  }
  // C106 加密笔记 unlock 路由（0.21.0 expert-team-21 iter-1——system-design §1.4 最小增量：
  // 词族命中 → 密钥对话框接管（return false = T07 返回值签名族脏草稿守卫 :586-595 同款语义）；
  // 未命中原样 rethrow 零回归（现状裸抛语义不变）。选择态零变更纪律：路由分支零 store.set——
  // 旧笔记保持选中（ViewerEditor 零新锁定占位渲染——R10 热区保护；unlock 对话框 = 锁定态
  // 全承载）；unlock 成功重试联动 = NoteKeyDialog 组件提交成功路径单点承载（§1.4）
  let note: Note;
  let mtimeMs: number;
  try {
    ({ note, mtimeMs } = await kb.readNote(id));
  } catch (err) {
    if (err instanceof KbError && err.message.includes('笔记已加密')) {
      openNoteKeyDialog('unlock', id);
      return false;
    }
    throw err;
  }
  store.set({
    selectedId: id,
    selected: note,
    selectedMtimeMs: mtimeMs,
    editing: false,
    outlineCollapsed: [],
    inNoteFindOpen: false,
    inNoteFindQuery: '',
    inNoteFindCurrent: 0,
    // C54 重置点（0.14.0 批次 3 T06）：切换笔记 Aa/.* 开关重置 false（会话态缺省全关——PRD P0 口径）
    inNoteFindCaseSensitive: false,
    inNoteFindRegex: false,
    locateIntent: null,
    hitsOpen: false // C48：切换笔记收起命中预览（搜索会话驱动例外——D6 登记；三面板「不重置」口径区分）
  });
  // iter-4 伴生接线（R11 案 B——system-design §4.2：函数体最小增量；store.set 十一键之后、
  // prefsRecordRecent 之前零依赖序；仅成功路径——脏草稿守卫/加密路由 return false 路径零伴生
  // （选择失败语义正确）；AppState 字段零新增红线合规 = 函数体增量，tab-state.ts 头注
  // 「store.selectNote 伴生接线 = 施工轮承载面」逐字兑现）
  openTabInSession(id); // 幂等唯一集——重复打开零新增（已激活再开 = 原样引用零 notify——D3）
  activateTabForNote(id); // tab 激活镜像同步——store.selectedId 为激活真源（§4.3 纪律），activeTabId = 镜像
  // 记录最近（OQ5 裁定口径：被打开即记录）：所有打开路径（列表/搜索/面板/切换器/最近分区/新建后选中）
  // 都经本函数，单一记录点天然全覆盖；fire-and-forget 不阻塞选笔记、失败静默
  void kb.prefsRecordRecent(id)
    .then((data) => store.set({ recentIds: data.recent }))
    .catch(() => undefined);
  return true;
}

/** 取消选中（顺带重置折叠态——OQ2 会话态口径，与 selectNote 同款；文内搜索三项重置——C37 同款；
 *  locateIntent 清除——C38 switchNote 时机） */
export function clearSelection(): void {
  store.set({
    selectedId: null,
    selected: null,
    selectedMtimeMs: 0,
    editing: false,
    outlineCollapsed: [],
    inNoteFindOpen: false,
    inNoteFindQuery: '',
    inNoteFindCurrent: 0,
    inNoteFindCaseSensitive: false, // C54 重置点：取消选中 Aa/.* 重置（selectNote 同款）
    inNoteFindRegex: false,
    locateIntent: null,
    hitsOpen: false // C48：取消选中收起命中预览（selectNote 同款例外口径）
  });
}

/**
 * 打开笔记并定位（0.12.0 批次 5-1 T06，设计 1.9）：搜索命中行/待办行点击专用入口——
 * 携带查询词创建定位意图（trim 空 → null → 普通打开）→ 走 selectNote 单一入口（守卫拦截
 * → false 时定位意图不设，确认框接管切换——UNCLEAR-4 关联）→ 设意图由 ViewerEditor
 * 消费 effect 施加定位高亮（零命中降级正常打开）。口径与 C37 一致：大小写不敏感子串、首个正文命中。
 */
export async function openNoteAndLocate(id: string, query: string): Promise<void> {
  const intent = createLocateIntent(query);
  const selected = await selectNote(id);
  if (!selected) return; // 脏草稿确认框接管切换（T07 守卫），定位意图不设
  store.set({ locateIntent: intent });
}

/**
 * 编辑态置位统一守卫入口（0.14.0 批次 3 C55，D2 定夺）：全部编辑态置位点收编单一入口——
 * 目标笔记在 prefs locks 内 → 拦截（状态栏 LOCK_BLOCKED_MESSAGE 定稿文案）不进编辑态；
 * 否则 store.set({ editing: true, focusMode: false, ...extraPatch })（startEditing 互斥收敛语义
 * 统一保持）。防漂移纪律：未来新入口经评审约定引用本守卫（置位点唯一入口，PRD 风险 2 缓解）。
 * 六处置位点收编（D2 逐入口定夺表）：startEditing（守卫可达——主误改路径 P0 本体）/
 * openInboxNote 已有篇（守卫可达）/ openDailyNote 新建 · createBlankNote ·
 * createNoteFromUnresolved · createNoteFromTemplate（恒放行——新 id 不可能在 locks，收编防漂移非行为变更）。
 * 豁免面（UNCLEAR-4 裁定）：quick-capture 追加 / C43 引用改写 / 导入 / MCP / 思源拉取 / 删除
 * 均不经本守卫（锁定 = 编辑态误改防护而非一切写入禁行）。
 * @param id 目标笔记 id
 * @param extraPatch 附加置位字段（模板新建 pendingEditorCursor/templateDialogOpen 同款）
 * @returns true = 进入编辑态；false = 锁定拦截（状态栏已告知）
 */
function tryBeginEditing(id: string, extraPatch?: Record<string, unknown>): boolean {
  if (isNoteLocked(store.getSnapshot().locks, id)) {
    store.set({ statusMessage: { kind: 'error', text: LOCK_BLOCKED_MESSAGE } });
    return false;
  }
  store.set({ editing: true, focusMode: false, ...extraPatch });
  return true;
}

/** 进入编辑模式（顺带退出焦点模式——互斥收敛为单向，避免「编辑态下 Esc 先关焦点还是先退编辑」的歧义，0.9.0 C20 设计 1.3-D3）；
 *  0.14.0 批次 3 C55：经 tryBeginEditing 单一守卫入口收编（selected 在 locks → 拦截文案不进编辑态；无 selected 维持现状行为防御式） */
export function startEditing(): void {
  const selected = store.getSnapshot().selected;
  if (selected === null) {
    store.set({ editing: true, focusMode: false }); // 现状行为保持（无选中笔记无锁定判定——防御式，时序图 alt 分支）
    return;
  }
  tryBeginEditing(selected.meta.id);
}

// ---- 阅读区面板（0.10.0 批次 3 C01/C05）----

/** 阅读区悬浮面板类型（互斥；T01 大纲/链接，T02 扩展历史，0.13.0 批次 5-2 C48 扩展命中预览） */
export type ViewerPanel = 'outline' | 'links' | 'history' | 'hits';

/**
 * 设置阅读区面板（设计 1.4.3 互斥；批次 5-2 C48 扩为第四成员 'hits'——与大纲/链接/历史同族悬浮形态）：
 * 打开一个必关其余；传 null 全关。大纲/链接/历史/命中按钮共用本助手；selectNote/clearSelection
 * 不重置面板开关（面板是用户显式开关，与折叠态重置口径区分）——例外：hitsOpen 随 selectNote/
 * clearSelection 重置（搜索会话驱动，PRD 明示「切换笔记收起」，D6 登记）。
 */
export function setViewerPanel(panel: ViewerPanel | null): void {
  store.set({
    outlineOpen: panel === 'outline',
    linkPanelOpen: panel === 'links',
    historyOpen: panel === 'history',
    hitsOpen: panel === 'hits'
  });
}

/** 关闭命中预览面板（Esc 层序 closeTopLayer hitsPreview 层与面板 U+2715 关闭按钮共用——批 2 iter-1g 迁 Icon x） */
export function closeHitsPreview(): void {
  store.set({ hitsOpen: false });
}

/**
 * 命中预览面板点击项定位（0.13.0 批次 5-2 C48，设计 1.10.1）：createLocateIntent(searchQuery)
 * → 非 null 时以 paragraph.cumulativeBefore 为 targetHitIndex 重设定位意图（ViewerEditor
 * 消费 effect 既有重放+滚动链不变，滚动目标 = 高亮 span 序列第 targetHitIndex 个 clamp）；
 * 空查询（意图 null）no-op——命中预览仅在 searchQuery 非空时有段落产出，防御式守卫。
 */
export function locateHitPreview(paragraph: { cumulativeBefore: number }): void {
  const intent = createLocateIntent(store.getSnapshot().searchQuery);
  if (intent === null) return;
  store.set({ locateIntent: { ...intent, targetHitIndex: paragraph.cumulativeBefore } });
}

/**
 * 保存手动快照（viewer-actions「快照」按钮（批 1 迁 Icon archive——原 U+1F4BE 字符形退役）与历史面板同动作；设计 1.5.4）。
 * 调用方经 run() 包裹，失败落状态栏；成功后状态栏提示（历史列表为面板本地态，由面板自行重拉）。
 */
export async function saveSnapshot(): Promise<void> {
  const state = store.getSnapshot();
  if (state.selected === null) {
    throw new KbError('VALIDATION', '没有选中的笔记，无法保存快照');
  }
  await kb.historyCreate(state.selected.meta.id, 'manual');
  store.set({ statusMessage: { kind: 'info', text: '已保存快照' } });
}

/**
 * 还原到指定历史版本（历史面板确认框明示影响后调用；设计 1.5.1 restore 序列）。
 * 主进程侧：还原前自动安全快照（safety）+ mtime 乐观锁 + 正常保存链（watcher 实时刷新）；
 * ConflictError 中文透传不强覆（调用方经 run() 包裹落状态栏）。成功后重载选中笔记。
 */
export async function restoreFromHistory(noteId: string, file: string): Promise<Note> {
  const restored = await kb.historyRestore(noteId, file);
  await selectNote(noteId); // 重载阅读区（watcher 触发前的即时刷新；列表数据经 refreshNotes 链路跟随）
  store.set({ statusMessage: { kind: 'info', text: '已还原到所选版本' } });
  return restored;
}

/** 保存当前编辑中的笔记（返回更新后的笔记；CONFLICT 异常向上抛给编辑器处理） */
export async function saveSelected(draft: { title: string; tags: string[]; body: string; summary?: string }): Promise<Note> {
  const state = store.getSnapshot();
  const current = state.selected;
  if (!current) {
    throw new KbError('INTERNAL', '没有选中的笔记，无法保存');
  }
  const patch: Note = {
    ...current,
    meta: {
      ...current.meta,
      title: draft.title,
      tags: draft.tags,
      ...(draft.summary !== undefined ? { summary: draft.summary } : {})
    },
    body: draft.body
  };
  const updated = await kb.updateNote(current.meta.id, patch, state.selectedMtimeMs);
  // P1 连续保存自冲突修复（批次 5 BugFix）：updateNote 成功后磁盘 mtime 已随本次写入推进，
  // 但 selectedMtimeMs 仍是 selectNote 时置的旧基准——不刷新则「再点编辑 → 再输入 → Ctrl+S」
  // 必触发 core/note-service.update 的 mtime 精确比对假 ConflictError（自写 ≠ 外部变更；
  // commitDraft CONFLICT 分支 window.confirm「覆盖保存/放弃」嵌套循环阻塞渲染层）。
  // best-effort：重读失败静默回落保留原基准（保存成功语义不阻断——后续真实外部变更仍由
  // CONFLICT 覆盖流兜底）。基准经下方单次 store.set 并入（commitDraft 覆盖分支 readNote 先例同款）。
  let mtimePatch: Partial<AppState> = {};
  try {
    const { mtimeMs } = await kb.readNote(current.meta.id);
    mtimePatch = { selectedMtimeMs: mtimeMs };
  } catch {
    // 重读失败回落原基准（best-effort 口径——不影响下方保存成功终态）
  }
  const notes = store.getSnapshot().notes.map((n) => (n.meta.id === updated.meta.id ? updated : n));
  store.set({ ...mtimePatch, notes, selected: updated, editing: false, statusMessage: { kind: 'info', text: '已保存' } });
  await refreshTags();
  return updated;
}

/** 刷新标签列表 */
export async function refreshTags(): Promise<void> {
  const tags = await kb.listTags();
  store.set({ tags });
}

// ---- 草稿保护与确认框（0.12.0 批次 5-1 T07，设计 1.10.2/D3）----

/** 打开未保存更改确认框（守卫拦截路径与 deleteSelected P1 扩展共用；意图随框设置） */
export function openUnsavedChanges(intent: UnsavedPendingIntent): void {
  store.set({ unsavedChangesOpen: true, unsavedPendingIntent: intent });
}

/** 关闭未保存更改确认框（Esc = 「取消」语义：仅关框留编辑态什么都不做；意图随框清除；
 *  C75 扩展：quit 意图且握手在途 → 应答 allow=false 保持窗口 + pending 复位——取消/Esc 零动作口径） */
export function closeUnsavedChanges(): void {
  const intent = store.getSnapshot().unsavedPendingIntent;
  store.set({ unsavedChangesOpen: false, unsavedPendingIntent: null });
  if (intent?.kind === 'quit') respondQuitHandshake(false);
}

/**
 * C75 退出握手终态应答（0.16.0 批次 5 T08，设计 D5③——幂等：pending 未置位即 no-op，
 * 既有三意图路径零触碰）：allow=true 放行退出 / false 保持窗口；pending 随应答复位。
 * 调用序纪律：对话框终态先应答后关框（关框路径 closeUnsavedChanges 的 quit 分支经本函数幂等防双答）。
 */
export function respondQuitHandshake(allow: boolean): void {
  if (!store.getSnapshot().quitHandshakePending) return;
  store.set({ quitHandshakePending: false });
  void kb.windowCloseRespond({ allow });
}

/**
 * C75 渲染层脏裁决编排（0.16.0 批次 5 T08，设计 D5③——App.tsx onWindowCloseRequest 订阅接线）：
 * 对话框已开（quitHandshakePending）→ 应答 allow=false 保持窗口（BugFix #2 语义升级——D5③
 * 「忽略不重复应答」旧口径与 main 侧首段守卫复位配对后产生「对话框在开时再按 X → main 重装
 * 3s 定时器 → 纯忽略无人应答 → 超时强关开着对话框」边缘，违背 D5④「对话框阶段用户驱动无
 * 超时」；改为直接应答 false 即时清 main 定时器——不重开对话框、不复位自身 pending，窗口与
 * 对话框双保持，偏差登记见提交说明）；
 * isDraftDirty 复用（draft-guard 零改动）→ 净/非编辑态 → 即时应答 allow=true（现状零回归——
 * 零脏关窗直退）；脏 → 首段应答 allow=false（main 清定时器窗口保持）+ 打开既有确认框
 * （unsavedChanges 层复用——overlayOpen 名单 17 项零增量）+ pending 置位。
 */
export function handleWindowCloseRequest(): void {
  const s = store.getSnapshot();
  // BugFix #2：对话框在开时重复请求 → 应答 false 保持（不重开对话框、不复位自身 pending——
  // 终态编排仍由对话框按钮驱动；main 侧收到 false 复位首段标志并清定时器，超时强关边缘消除）
  if (s.quitHandshakePending) {
    void kb.windowCloseRespond({ allow: false });
    return;
  }
  if (!isDraftDirty(s.editorBaseline, s.editorDraft)) {
    void kb.windowCloseRespond({ allow: true }); // 净态即时放行（现状零回归）
    return;
  }
  void kb.windowCloseRespond({ allow: false }); // 脏态首段应答 false（窗口保持——main 清定时器）
  openUnsavedChanges({ kind: 'quit' });
  store.set({ quitHandshakePending: true });
}

// ---- 标签治理（0.12.0 批次 5-1 C40，设计 1.11.3）----

/** 打开标签管理对话框（命令面板 tags.manage 动作入口） */
export function openTagManageDialog(): void {
  store.set({ tagManageOpen: true });
}

/** 关闭标签管理对话框（任务锁语义：运行中禁用关闭——同 closeBackupDialog） */
export function closeTagManageDialog(): void {
  if (store.getSnapshot().tagGovernRunning) return;
  store.set({ tagManageOpen: false });
}

// ---- 重命名引用同步编排（0.13.0 批次 5-2 C43，D1——标题先存 / 引用后改，OQ1 已批准）----

/**
 * 关闭重命名确认框（Esc 层序 renameConfirm 层与「取消」按钮/结果面板「关闭」共用）：
 * running 中不关（任务锁语义——closeTagManageDialog 先例同款；取消只能经对话框按钮终态后）。
 * 关闭即清 renameConfirm/renameRefsResult；二次 Esc 关框后落编辑态分支
 * （脏检查 → unsavedChanges 确认框——「取消重命名但草稿仍脏」场景链路自然正确，D6）。
 */
export function closeRenameConfirm(): void {
  if (store.getSnapshot().renameRefsRunning) return;
  store.set({ renameConfirm: null, renameRefsResult: null });
}

/**
 * 「同步更新引用」（D1 编排）：running 锁 → ① commitDraft(editorDraft) 标题先存
 * （'failed' → 解锁返回——不触碰任何引用笔记，错误已落状态栏；CONFLICT 覆盖/放弃流既有语义）
 * → ② kb.noteRewriteRefs({ ids, oldTitle, newTitle }) 单次 IPC（串行改写 + 乐观锁 + issues
 * 简体中文在服务内）→ renameRefsResult 终态 → refreshNotes()（watcher 亦触发双保险）→ 解锁
 * （对话框停留 result 态——「引用更新完成：成功 {n} 篇 · 失败 {m} 篇」+ 失败逐条，C40 先例）。
 */
export async function confirmRenameWithRefs(): Promise<void> {
  const state = store.getSnapshot();
  const confirm = state.renameConfirm;
  if (confirm === null || state.renameRefsRunning) return;
  const draft = state.editorDraft;
  store.set({ renameRefsRunning: true });
  try {
    // ① 标题先存（失败 → 中止、不触碰任何引用笔记）
    const outcome = draft === null ? 'failed' : await commitDraft(draft);
    if (outcome === 'failed') return; // 错误已落状态栏（commitDraft 内）；解锁（finally）
    // ② 引用改写（单次 IPC；任务锁在服务内 busy——占用中 ValidationError 中文信封既有）
    const result = await kb.noteRewriteRefs({ ids: confirm.refIds, oldTitle: confirm.oldTitle, newTitle: confirm.newTitle });
    store.set({ renameRefsResult: result });
    await refreshNotes();
  } catch (err) {
    store.set({ statusMessage: { kind: 'error', text: messageOf(err) } });
  } finally {
    store.set({ renameRefsRunning: false }); // 解锁（对话框停留 result/confirming 态由结果判定）
  }
}

/**
 * 「仅改标题」（现状行为随时可选）：commitDraft(editorDraft) 纯标题保存
 * （history-service 去重规则②「纯元数据变更（body 未变）跳过」天然零快照噪音，D1 辨析）
 * → 'saved'/'discarded' → closeRenameConfirm（saveSelected 已退编辑态——现状行为）；
 * 'failed' → 留框留编辑态（错误已落状态栏）。
 */
export async function titleOnlyRename(): Promise<void> {
  const state = store.getSnapshot();
  if (state.renameConfirm === null || state.renameRefsRunning) return;
  const draft = state.editorDraft;
  const outcome = draft === null ? 'failed' : await commitDraft(draft);
  if (outcome === 'failed') return; // 留框留编辑态
  closeRenameConfirm();
}

/**
 * 提交草稿（批次 5-1 T07，D3 commitDraft 提取——行为等价重构）：MarkdownEditor.doSave 与
 * 确认框「保存并继续」共用；现 doSave 的 CONFLICT「覆盖保存/放弃」window.confirm 流既有语义
 * 原样搬移（确认文案逐字不变、放弃分支重载磁盘+退编辑语义不变、错误落状态栏不变）——
 * 不改既有保存通道与 mtime 乐观锁语义（saveSelected 通道零改动）。
 * 终态：saved=已保存 / discarded=放弃并重新加载（editing 已退）/ failed=失败（错误已落状态栏，
 * 调用方据此决定不执行原意图——确认框「保存失败不切换」编排）。
 */
export async function commitDraft(draft: EditorDraft): Promise<DraftCommitOutcome> {
  const state = store.getSnapshot();
  const current = state.selected;
  if (!current) {
    store.set({ statusMessage: { kind: 'error', text: '没有选中的笔记，无法保存' } });
    return 'failed';
  }
  const payload = {
    title: draft.title,
    tags: parseDraftTags(draft.tagsText),
    body: draft.body,
    summary: draft.summary.trim().length > 0 ? draft.summary.trim() : undefined
  };
  try {
    await saveSelected(payload);
    return 'saved';
  } catch (err) {
    if (err instanceof KbError && err.code === 'CONFLICT') {
      // CONFLICT「覆盖保存/放弃」流（MarkdownEditor 原 doSave L71-100 既有语义原样搬移，文案逐字不变；
      // CR-08 模态化——expert-team-27 it1：window.confirm → openConfirm 文案零改动迁移）
      const overwrite = await openConfirm({
        title: '保存冲突',
        message: '该笔记已被其他程序（或 MCP 客户端）修改。\n\n确定「覆盖保存」？取消则放弃本次修改并重新加载。'
      });
      if (overwrite) {
        try {
          // 覆盖语义：以磁盘最新 mtime 为基准重新提交本编辑器内容
          const { mtimeMs } = await kb.readNote(current.meta.id);
          store.set({ selectedMtimeMs: mtimeMs });
          await saveSelected(payload);
          return 'saved';
        } catch (err2) {
          store.set({ statusMessage: { kind: 'error', text: err2 instanceof Error ? err2.message : String(err2) } });
          return 'failed';
        }
      }
      // 放弃：重新加载磁盘内容（退编辑语义不变）
      const { note: fresh } = await kb.readNote(current.meta.id);
      store.set({ selected: fresh });
      store.set({ editing: false });
      return 'discarded';
    }
    store.set({ statusMessage: { kind: 'error', text: err instanceof Error ? err.message : String(err) } });
    return 'failed';
  }
}

/**
 * 新建空白笔记并进入编辑模式。
 * C80 默认模板接线（0.16.0 批次 5 T06，设计 D6④——createNoteFromTemplate 先例链同款）：
 * config.templates.defaultTemplate 非空 → findDefaultTemplate（内置优先自定义次之）→
 * 命中：body = applyPlaceholders 渲染（{{date}}/{{time}} 本地时区、{{title}} = 新笔记初始
 * 标题「未命名笔记」OQ8② 口径、{{cursor}} → pendingEditorCursor 编辑态光标落位 C04 先例）；
 * 未命中（模板已删）/ 无默认 / 自定义查找 IPC 异常 → 回落空白笔记 + 静默（零错误噪音 OQ8③；
 * 现状 body '' 字节级恒等零回归）。标题维持「未命名笔记」。
 * openDailyNote（C41）/快速收集（C44）/TemplateDialog 显式建模板路径零触碰（Obsidian 1.16
 * 边界口径同款——「每日笔记与快速收集不受影响」title 提示定稿承诺）。
 */
export async function createBlankNote(): Promise<Note> {
  const state = store.getSnapshot();
  const defaultName = (state.config?.templates?.defaultTemplate ?? '').trim();
  let body = '';
  let cursorOffset: number | undefined;
  if (defaultName.length > 0) {
    let custom: Array<{ name: string; body: string }> = [];
    try {
      custom = await kb.templateList(); // TemplateDialog 先例（list 携带 body——UNCLEAR-4）
    } catch {
      custom = []; // IPC 异常回落空白静默（UNCLEAR-9——内置查找不依赖此列表）
    }
    const template = findDefaultTemplate(defaultName, BUILTIN_TEMPLATES, custom);
    if (template !== null) {
      const now = new Date();
      const draft = applyPlaceholders(template.body, {
        date: localDateStamp(now),
        time: localTimeLabel(now),
        title: '未命名笔记' // OQ8② 定稿：新笔记实际初始标题（用户重命名不回填——body 已渲染）
      });
      body = draft.body;
      cursorOffset = draft.cursorOffset;
    }
  }
  const note = await kb.createNote({
    meta: {
      id: '',
      type: 'note',
      title: '未命名笔记',
      tags: [],
      createdAt: '',
      updatedAt: ''
    },
    body,
    relativePath: '',
    absolutePath: undefined
  });
  await refreshNotes();
  await selectNote(note.meta.id);
  // 收编 tryBeginEditing（恒放行——新 id 不可能在 locks，防漂移非行为变更）；
  // 默认模板命中时携带 pendingEditorCursor（C04 光标落位——MarkdownEditor 一次性消费）
  tryBeginEditing(note.meta.id, cursorOffset !== undefined ? { pendingEditorCursor: cursorOffset } : { pendingEditorCursor: 0 });
  return note;
}

/**
 * 创建当前笔记的副本（0.16.0 批次 5 C82，T05——OQ10 定稿；note:create 既有通道复用零新 IPC）：
 * uniqueCopyTitle 递增标题（全角「（复制）」文化）→ body/tags/summary/type 原样复制（媒体引用
 * 相对路径库级有效原样保留；createdAt·updatedAt 空串既有口径——与 createBlankNote 同款）→
 * refreshNotes → selectNote(新 id) → tryBeginEditing（编辑态即刻可改名——startEditing 先例口径；
 * C43 引用检测对全新标题零引用直通）→ 状态栏定稿「已创建副本《{t}》。」。
 * 置顶/最近不自动加入（prefs 零触碰——创建语义现状）；历史：新笔记零快照（保存后才入链）。
 */
export async function duplicateCurrentNote(): Promise<void> {
  const state = store.getSnapshot();
  const current = state.selected;
  if (current === null) {
    store.set({ statusMessage: { kind: 'error', text: '请先选中要创建副本的笔记' } });
    return;
  }
  const copyTitle = uniqueCopyTitle(state.notes.map((n) => n.meta.title), current.meta.title);
  const note = await kb.createNote({
    meta: {
      id: '',
      type: current.meta.type,
      title: copyTitle,
      tags: [...current.meta.tags],
      ...(current.meta.summary !== undefined ? { summary: current.meta.summary } : {}),
      createdAt: '',
      updatedAt: ''
    },
    body: current.body,
    relativePath: '',
    absolutePath: undefined
  });
  await refreshNotes();
  await selectNote(note.meta.id);
  tryBeginEditing(note.meta.id); // 用户即刻可改名（C43 零引用直通）
  store.set({ statusMessage: { kind: 'info', text: `已创建副本《${copyTitle}》。` } });
}

/**
 * 打开今日笔记（0.12.0 批次 5-1 T09，设计 1.12）：今日笔记已存在 → 打开（多篇同名取最近
 * 更新篇——幂等：同日重复执行不产生重复笔记）；不存在 → 经既有 note:create 新建（标题 =
 * 本地日期 YYYY-MM-DD、空正文——OQ4 代理裁定 P0 空正文克制口径；零新写路径，C04/C10 纪律）
 * → refreshNotes → selectNote → 直接进入编辑态（模板新建先例同款）→ 状态栏「已创建今日笔记」
 * （文案定稿）。跨日自然翻转（明日 new Date() → 新标题 → 新建）。
 * 守卫交互边界（UNCLEAR-4 关联）：编辑脏草稿时执行本动作 → 新建分支的 selectNote 被守卫
 * 拦截（确认框接管切换；「保存并继续/放弃」后落于新笔记阅读态——进入编辑态语义让位草稿
 * 保护优先）；打开已有篇分支同理由守卫自然覆盖，无特判。
 * 0.18.0 批次 2 C85 C-3 裁定（system-design §1.5——ADR-003 动作层受控增项首用）：date? 参数化
 * ——缺省实参 = new Date()（今日语义字节等价，既有全部调用面零回归）；非法 Date（isNaN 守卫）
 * → 今日回落（防御性零新错误面）；非今日日期 → title = dailyNoteTitle(date)（命名词族不变——
 * 每日笔记标题格式单源）+ statusMessage「已创建 {YYYY年M月D日} 笔记」（日期表述本地时区口径——
 * localDateStamp 词族同构；文案设计师/QA 可微调——登记不阻塞）。
 */
export async function openDailyNote(date?: Date): Promise<void> {
  // C-3 裁定参数化（§1.5）：缺省/非法 Date → 今日回落（防御性，零新错误面）
  const target = date !== undefined && !Number.isNaN(date.getTime()) ? date : new Date();
  const title = dailyNoteTitle(target);
  const existing = pickDailyNote(store.getSnapshot().notes, title);
  if (existing !== null) {
    await selectNote(existing.meta.id);
    return;
  }
  const note = await kb.createNote({
    meta: { id: '', type: 'note', title, tags: [], createdAt: '', updatedAt: '' },
    body: '',
    relativePath: '',
    absolutePath: undefined
  });
  await refreshNotes();
  const selected = await selectNote(note.meta.id);
  if (!selected) return; // 脏草稿守卫拦截：确认框接管，进入编辑态语义让位（见头注）
  if (tryBeginEditing(note.meta.id)) {
    // 收编 tryBeginEditing（恒放行——新 id 不可能在 locks，防漂移非行为变更）
    // statusMessage 分支（§1.5 C-3 裁定）：今日 =「已创建今日笔记」定稿逐字零回归；非今日 = 日期
    // 表述（本地时区 getter——localDateStamp 词族同构；文案设计师/QA 可微调——登记不阻塞）
    const isToday = localDateStamp(target) === localDateStamp(new Date());
    store.set({
      statusMessage: {
        kind: 'info',
        text: isToday ? '已创建今日笔记' : `已创建 ${target.getFullYear()}年${target.getMonth() + 1}月${target.getDate()}日 笔记`
      }
    });
  }
}

// ---- 快速收集（0.13.0 批次 5-2 C44，D4 定夺）----

/** 平台修饰键判定（formatCombo 平台化文案消费；node 环境防御式——无 navigator 按非 Mac） */
function isMacPlatform(): boolean {
  return typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.userAgent);
}

/** 打开收集输入浮层（mod+j / 命令面板 note.capture 入口；已开 no-op） */
export function openCaptureOverlay(): void {
  if (store.getSnapshot().captureOverlayOpen) return;
  store.set({ captureOverlayOpen: true });
}

/** 关闭收集输入浮层（Esc 层序 captureOverlay 层与 U+2715 关闭按钮/失焦共用；重开净态由组件「打开即清残留」达成） */
export function closeCaptureOverlay(): void {
  store.set({ captureOverlayOpen: false });
}

/**
 * 捕获碎片到收件箱（D4 编排，返回浮层分支语义）：
 * captureLine null（trim 空）→ return false 且零副作用（no-op：不落错误不提示不清空——
 * 空内容 Enter 无意义，浮层保持焦点）；
 * 定位 pickDailyNote(store.notes, INBOX_TITLE)（C41 精确匹配口径复用——精确/trim/大小写敏感/
 * 多篇取 updatedAt 最新；用户既有同名笔记天然兼容直接追加）；
 * 命中 → readNote fresh body + appendCaptureLine → updateNote（mtime 乐观锁）；
 * 未命中 → note:create（body = line 直接携带——D4 单写口径 UNCLEAR-4：结果字节等价 +
 * 避免先建空再 update 的空态自动快照噪音）；
 * 成功 → refreshNotes + 状态栏「已收集」（statusMessage 先例 5s 自清）+ return true（浮层清空输入）；
 * 异常（Conflict/NotFound 等——MCP/watcher 并发写收件箱）→ 状态栏错误（简体中文——
 * ConflictError 中文消息既有）+ return false（输入保留——失败不丢输入红线）；
 * mtime 乐观锁 = 冲突检测唯一机制（不重试不静默覆盖——与编辑器保存通道同纪律）；
 * 不触 selectNote/编辑态（后台追加，不打断当前阅读/编辑——浮层与主界面并存）。
 */
export async function captureFragment(text: string): Promise<boolean> {
  const line = captureLine(new Date(), text);
  if (line === null) return false; // 空内容 no-op（零副作用）
  const existing = pickDailyNote(store.getSnapshot().notes, INBOX_TITLE);
  try {
    if (existing !== null) {
      const { note: fresh, mtimeMs } = await kb.readNote(existing.meta.id);
      const body = appendCaptureLine(fresh.body, line);
      await kb.updateNote(existing.meta.id, { ...fresh, body }, mtimeMs);
    } else {
      await kb.createNote({
        meta: { id: '', type: 'note', title: INBOX_TITLE, tags: [], createdAt: '', updatedAt: '' },
        body: line,
        relativePath: '',
        absolutePath: undefined
      });
    }
    await refreshNotes();
    store.set({ statusMessage: { kind: 'info', text: '已收集' } });
    return true;
  } catch (err) {
    store.set({ statusMessage: { kind: 'error', text: messageOf(err) } });
    return false; // 输入保留（失败不丢输入红线——浮层不清空）
  }
}

/**
 * 打开收件箱笔记（0.13.0 批次 5-2 C44 P1 做——命令面板 note.openInbox 动作）：
 * pickDailyNote 命中 → selectNote + editing: true（PRD「直达 selectNote + 编辑态」字面；
 * 脏草稿守卫拦截让位确认框——openDailyNote 同款边界）；
 * 未命中 → 状态栏 info 提示（不代建——创建职责归捕获动作，避免空收件箱噪音，克制；
 * 组合键文案经 formatCombo 平台化）。
 */
export async function openInboxNote(): Promise<void> {
  const existing = pickDailyNote(store.getSnapshot().notes, INBOX_TITLE);
  if (existing !== null) {
    const selected = await selectNote(existing.meta.id);
    if (!selected) return; // 脏草稿守卫拦截：确认框接管
    tryBeginEditing(existing.meta.id); // 锁定守卫可达（D2 定夺表）：命中锁定收件箱 → 拦截文案不进编辑态
    return;
  }
  store.set({ statusMessage: { kind: 'info', text: `还没有收件箱笔记，按 ${formatCombo('mod+j', isMacPlatform())} 随手记一条即可` } });
}

/**
 * 未解析双链点击创建（0.13.0 批次 5-2 C45，D2 编排——openDailyNote 同构）：
 * trim 空 → no-op；即时复检（库可能已变——渲染后新建/竞态）：标题 trim 后大小写敏感精确
 * 命中（含歧义多篇——some 首中即判存在；标题唯一性口径族与 C41 pickDailyNote/C43 重名判定一致）
 * → 不创建，状态栏「同名笔记已存在」（竞态降级分支）；未命中 → note:create（title = 该标题、
 * type = note、body = 空——C41 克制先例，零新增 IPC）→ refreshNotes → selectNote（守卫拦截
 * → 让位确认框，openDailyNote 同款边界）→ editing: true 进编辑态 → 状态栏「已创建笔记」。
 * 目标笔记自身 .md 零触碰（新建的是另一文件）；新笔记无同步记录 → 按「新增」推送（先例）。
 */
export async function createNoteFromUnresolved(title: string): Promise<void> {
  const key = title.trim();
  if (key.length === 0) return; // 空标题 no-op（防御式——合成链接内文本恒非空）
  const exists = store.getSnapshot().notes.some((n) => n.meta.title.trim() === key);
  if (exists) {
    store.set({ statusMessage: { kind: 'info', text: '同名笔记已存在' } });
    return;
  }
  const note = await kb.createNote({
    meta: { id: '', type: 'note', title: key, tags: [], createdAt: '', updatedAt: '' },
    body: '',
    relativePath: '',
    absolutePath: undefined
  });
  await refreshNotes();
  const selected = await selectNote(note.meta.id);
  if (!selected) return; // 脏草稿守卫拦截：确认框接管，进入编辑态语义让位（openDailyNote 同款边界）
  if (tryBeginEditing(note.meta.id)) {
    // 收编 tryBeginEditing（恒放行——新 id 不可能在 locks，防漂移非行为变更）
    store.set({ statusMessage: { kind: 'info', text: '已创建笔记' } });
  }
}

/**
 * 从模板新建笔记（0.10.0 批次 3 C04，设计 1.6.3）：标题 = 模板名 →
 * 占位符替换（{{date}}/{{time}}/{{title}}/{{cursor}}，本地时区 date/time）→
 * 复用既有 note:create（零新写路径）→ refreshNotes → selectNote →
 * 进入编辑态 + 光标落位（pendingEditorCursor 一次性消费，MarkdownEditor effect）→ 关对话框。
 * 无 {{cursor}} 标记时偏移 0（正文起始）。
 */
export async function createNoteFromTemplate(template: { name: string; body: string }): Promise<void> {
  const now = new Date();
  const draft = applyPlaceholders(template.body, {
    date: localDateStamp(now),
    time: localTimeLabel(now),
    title: template.name
  });
  const note = await kb.createNote({
    meta: {
      id: '',
      type: 'note',
      title: template.name,
      tags: [],
      createdAt: '',
      updatedAt: ''
    },
    body: draft.body,
    relativePath: '',
    absolutePath: undefined
  });
  await refreshNotes();
  await selectNote(note.meta.id);
  // 收编 tryBeginEditing（恒放行——新 id 不可能在 locks，防漂移非行为变更）；光标落位与关对话框经 extraPatch
  tryBeginEditing(note.meta.id, { pendingEditorCursor: draft.cursorOffset, templateDialogOpen: false });
}

/** 删除当前选中笔记（软删除：移入 .trash/ 回收站，可一键还原）。
 *  P1 脏检查扩展（批次 5-1 T07，设计 1.10.2）：编辑态脏草稿 → 先走同一确认框（intent=delete，
 *  保存/放弃后回到本函数走既有删除确认流）；非脏路径既有 window.confirm 流程零回归。 */
export async function deleteSelected(): Promise<void> {
  const state = store.getSnapshot();
  if (!state.selected) return;
  if (state.editing && isDraftDirty(state.editorBaseline, state.editorDraft)) {
    openUnsavedChanges({ kind: 'delete' });
    return;
  }
  const id = state.selected.meta.id;
  const title = state.selected.meta.title;
  // 删除引用披露（0.14.0 批次 3 C56，设计 1.8.2）：脏草稿守卫先行口径零改动 → 计数 + 文案
  // 计算（try/catch 降级——披露计算异常回落现状文案不阻断删除，防御口径）→ 确认对话框
  // （CR-08 模态化——expert-team-27 it1）→ 既有删除链路零改动（只增披露信息，不增交互步骤、
  // 不改删除行为——OQ4① 批准口径）
  let confirmText: string;
  try {
    const refCount = countTitleRefs(state.notes, title, id);
    confirmText = buildDeleteConfirmText(title, refCount);
  } catch {
    confirmText = buildDeleteConfirmText(title, 0); // 降级：现状文案（n=0 逐字零回归基线）
  }
  if (!(await openConfirm({ title: '删除笔记', message: confirmText }))) return;
  await kb.deleteNote(id);
  clearSelection();
  await refreshNotes();
  store.set({ statusMessage: { kind: 'info', text: '已移入回收站' } });
}

/**
 * 回收站笔记还原（移回 notes/，刷新列表与回收站视图）。
 * C67 同名一致性复检（0.15.0 批次 4 T07，设计 D3——变体 B 事后披露零交互步增）：
 * 还原前渲染层内存预检（trashNotes 未刷新时序安全——候选标题在还原成功前可达）→
 * findTitleCollisions 纯函数（零 IPC 零落盘）→ 状态栏两分支：零冲突「已还原」现状
 * 逐字零回归 / 有冲突定稿（首个冲突标题）；note-service.restore 零变更（同 id 守卫
 * ValidationError「笔记已存在，无法还原」既有面维持——预检抛错降级不阻断，C56 防御口径）。
 */
export async function restoreFromTrash(id: string): Promise<void> {
  let collisionTitle: string | null = null;
  try {
    const state = store.getSnapshot();
    const trashNote = state.trashNotes.find((n) => n.meta.id === id);
    if (trashNote !== undefined) {
      const collisions = findTitleCollisions(state.notes, [trashNote.meta.title], [id]);
      collisionTitle = collisions.length > 0 ? collisions[0] : null;
    }
  } catch {
    collisionTitle = null; // 预检异常降级不阻断还原（现状文案）
  }
  await kb.restoreNote(id);
  await refreshNotes();
  store.set({ statusMessage: { kind: 'info', text: restoreDisclosedMessage(collisionTitle) } });
}

/**
 * 在文件夹中显示当前选中笔记的文件（0.13.0 批次 5-2 C52，设计 1.6）：selected 守卫（无选中 no-op）
 * → kb 包装调用（主进程 shell.showItemInFolder）；失败经调用方 run() 落状态栏（简体中文前缀 +
 * Electron 返回信息，BulkReveal 错误口径先例）。零笔记写入零内容触碰。
 */
export async function revealNoteFile(): Promise<void> {
  const state = store.getSnapshot();
  if (state.selectedId === null) return;
  await kb.revealNoteFile(state.selectedId);
}

/**
 * 复制当前选中笔记的绝对路径到剪贴板（0.13.0 批次 5-2 C52，设计 1.6）：selected 守卫
 * → kb 包装调用（主进程 clipboard.writeText——窗口失焦场景较渲染层 navigator.clipboard 更稳）
 * → 成功状态栏轻提示「已复制文件路径」（文案定稿）；失败经调用方 run() 落状态栏。
 */
export async function copyNotePath(): Promise<void> {
  const state = store.getSnapshot();
  if (state.selectedId === null) return;
  await kb.copyNotePath(state.selectedId);
  store.set({ statusMessage: { kind: 'info', text: '已复制文件路径' } });
}

// ---- 置顶与最近（0.8.0 C25）----

/** 切换笔记置顶（调用方经 run() 包裹，失败落状态栏）；一次 set 两切片（主进程已做 recent 剪枝） */
export async function togglePin(id: string): Promise<void> {
  const data = await kb.prefsTogglePin(id);
  store.set({ pinnedIds: data.pins, recentIds: data.recent });
}

/**
 * 锁定/解锁笔记（0.14.0 批次 3 C55，设计 1.7.1）：kb.prefsSetLock → locks 切片更新 → 状态栏
 * 「已锁定」/「已解锁」（文案定稿）；失败经调用方 run 包裹落状态栏（togglePin 同构）。
 * 零笔记写入——锁定态仅存本地 prefs 落盘（实时刷新免重启；不进 front-matter/指纹/同步记录）。
 */
export async function setLock(id: string, locked: boolean): Promise<void> {
  const data = await kb.prefsSetLock(id, locked);
  store.set({ locks: data.locks, statusMessage: { kind: 'info', text: locked ? '已锁定' : '已解锁' } });
}

// ---- 媒体播放增强（iter50-post5：提示续播/音量记忆）----

/**
 * 记录媒体播放位置（iter50-post5）：乐观更新 mediaPositions 切片（同会话 MediaPlayer
 * loadedmetadata 续播资格判定读最新值——笔记切走切回免等 IPC 往返）+ kb.prefsSetMediaState
 * fire-and-forget 回写（positions 服务端整体替换；失败静默——媒体记忆 best-effort 不打扰
 * 主流程，prefsGet 搭车静默同款）。节流职责在调用方（timeupdate ≈1s / pause / 卸载 flush），
 * 本函数即时写；同值 no-op（省一次 IPC 往返）。key 须为 mediaPositionKey 归一化产物（非空）。
 */
export function recordMediaPosition(key: string, seconds: number): void {
  if (key.length === 0 || !Number.isFinite(seconds) || seconds < 0) return; // 防御：空 key/非法值不收
  const current = store.getSnapshot().mediaPositions;
  if (current[key] === seconds) return; // 同值 no-op
  const positions = { ...current, [key]: seconds };
  store.set({ mediaPositions: positions });
  void kb.prefsSetMediaState({ positions }).catch(() => undefined);
}

/**
 * 记录媒体音量（iter50-post5）：乐观更新 mediaVolume 切片 + kb.prefsSetMediaState
 * fire-and-forget 回写（volume 跨媒体共享单值——用户裁定未分媒体粒度）；失败静默同
 * recordMediaPosition。同值 no-op；恢复回显（loadedmetadata 置 volume 触发的 volumechange）
 * 经同值判定天然去重，不回写不落盘。
 */
export function recordMediaVolume(volume: number): void {
  if (!Number.isFinite(volume) || volume < 0 || volume > 1) return; // 防御：越界/非法不收
  const current = store.getSnapshot().mediaVolume;
  if (current === volume) return; // 同值 no-op（含恢复回显去重）
  store.set({ mediaVolume: volume });
  void kb.prefsSetMediaState({ volume }).catch(() => undefined);
}

/**
 * 设置标签颜色（0.13.0 批次 5-2 C46，设计 1.7.2）：kb 调用 → tagColors 切片整体替换
 * （点选即生效——侧栏色点实时刷新免重启）；colorKey null = 清除该标签颜色；
 * 调用方经 run() 包裹，失败落状态栏（简体中文 ValidationError 既有）。
 */
export async function setTagColor(tag: string, colorKey: string | null): Promise<void> {
  const data = await kb.prefsSetTagColor(tag, colorKey);
  store.set({ tagColors: data.tagColors });
}

/** 打开标签色板浮卡（tagColorPickerTag 会话态；非模态不入 overlayOpen——inNoteFind 先例） */
export function openTagColorPicker(tag: string): void {
  store.set({ tagColorPickerTag: tag });
}

/** 关闭标签色板浮卡（Esc/选中/点击外部/再点同标签） */
export function closeTagColorPicker(): void {
  store.set({ tagColorPickerTag: null });
}

// ---- 思源同步 ----

/** 刷新同步总览（运行态 + 常驻提示）；失败静默（不打扰主流程，面板内有错误展示） */
export async function refreshSyncOverview(): Promise<void> {
  try {
    const overview = await kb.siyuanGetOverview();
    store.set({ syncOverview: overview });
  } catch {
    // 总览拉取失败不影响界面主功能
  }
}

/** 打开同步面板并聚焦指定方向（顶栏「推送到思源 / 从思源拉取」与状态入口共用；autoStart=一次点击直达预检） */
export function openSyncPanel(direction: SiyuanSyncDirection, autoStart = false): void {
  store.set({ syncPanelOpen: true, syncDirection: direction, syncAutoStart: autoStart ? direction : null });
  void run(refreshSyncOverview);
}

/** 关闭同步面板（非模态：关闭不打断进行中的运行，顶栏状态入口继续显示进度） */
export function closeSyncPanel(): void {
  store.set({ syncPanelOpen: false });
}

// ---- 批量操作（0.7.0）----

/** 切换待办视图（0.12.0 批次 5-1 T10，设计 1.13.2）：互斥收敛单点——viewTodos 取反、
 *  viewTrash 必关（进入其一时退出另一）；退出待办视图的对称扩展在既有 viewTrash:false 退出点
 *  机械增量（Sidebar 三处/commands 四处/SearchBar doSearch）。
 *  0.13.0 批次 5-2 C51：showCompletedTodos 随视图切换/退出重置 false（进入即关——会话态口径，
 *  退出点机械扩展同款八处），「重启/切换视图重置」语义单点达成 */
export function toggleTodoView(): void {
  const s = store.getSnapshot();
  store.set({ viewTodos: !s.viewTodos, viewTrash: false, showCompletedTodos: false });
}

/** 切换待办视图「显示已完成」开关（0.13.0 批次 5-2 C51，设计 1.5）：会话态翻转；
 *  node 可直测（shortcuts.test 传递 import store 先例——状态机可测面） */
export function toggleShowCompletedTodos(): void {
  store.set({ showCompletedTodos: !store.getSnapshot().showCompletedTodos });
}

/**
 * 当前视图可见的笔记 id（纯函数；ItemList 与 BulkActionBar 共用）。
 * 全选范围与「选中 ∩ 可见」交集的同口径来源（PRD 裁定 4：全选 = 当前视图全部条目）。
 * 待办视图分支（批次 5-1 T10 防御）：viewTodos → []（待办行非笔记实体，批量无意义——
 * 即使残留选择集交集为空「请先勾选要操作的笔记」兜底）。
 * viewMode 防御分支（0.18.0 批 2 iter-2——system-design §1.3/§2.4 共用增点，iter-1 偏差⑤
 * 顺延归位；ADR-003 动作层受控增项面）：viewMode !== 'list' → []（calendar/database 背景
 * 视图由新组件接管——批量可见集合空，陈旧选择集防泄漏；覆盖层优先链尾 §0.2：回收站/待办/
 * 搜索三覆盖层分支在前，搜索态不清除 viewMode 持久值语义零冲突）。
 */
export function computeVisibleIds(s: {
  viewTrash: boolean;
  viewTodos: boolean;
  notes: Note[];
  trashNotes: Note[];
  filterType: NoteType | null;
  filterTag: string | null;
  searchHits: SearchHit[] | null;
  /** viewMode 切片（lib/view-state 模块级信号源——ADR-003 store 零触碰：视图态不入 AppState；
   *  可选参由调用点传入（ItemList useViewState 订阅面）；undefined = 列表视图语义零回归——
   *  BulkActionBar/TagBatchDialog/bulkSelectedInVisible 三调用点零改动：批量控件面在
   *  calendar/database 视图隐藏 + viewSignature 视图切换清选择集双防御在位） */
  viewMode?: ListViewMode;
}): string[] {
  if (s.viewTodos) return [];
  if (s.viewTrash) return s.trashNotes.map((n) => n.meta.id);
  if (s.searchHits !== null) return s.searchHits.map((h) => h.id);
  if (s.viewMode !== undefined && s.viewMode !== 'list') return []; // viewTodos 防御分支同款形态（§1.3）
  const filterType = s.filterType;
  const filterTag = s.filterTag;
  let result = s.notes;
  if (filterType) result = result.filter((n) => n.meta.type === filterType);
  if (filterTag) result = result.filter((n) => n.meta.tags.includes(filterTag));
  return result.map((n) => n.meta.id);
}

/** 选中 ∩ 当前视图可见 id（设计 1.3（1）：防 watcher 刷新后选中集混入已被外部删除的笔记） */
export function bulkSelectedInVisible(state: AppState): string[] {
  const visible = new Set(computeVisibleIds(state));
  return state.bulkSelectedIds.filter((id) => visible.has(id));
}

/** 切换批量管理开关：关闭时清空选择集；执行期间锁定（UNCLEAR 2 裁定） */
export function toggleBulkMode(): void {
  const state = store.getSnapshot();
  if (state.bulkProgress !== null) return;
  store.set(state.bulkMode ? { bulkMode: false, bulkSelectedIds: [] } : { bulkMode: true });
}

/**
 * 切换焦点模式（0.9.0 批次 2 C20，设计 1.3-D3 互斥矩阵）：
 * - 进入时若批量任务未运行（bulkProgress === null）顺带退出批量管理（清选择集，
 *   与 toggleBulkMode 关闭同语义）；运行中 no-op 静默（when 守卫 + 动作内守卫双保险，UNCLEAR-3）；
 * - 会话态不落盘（OQ4 裁定）；退出路径：按钮再点 / Esc 分层处理器焦点层 / startEditing 自动清。
 */
export function toggleFocusMode(): void {
  const state = store.getSnapshot();
  if (state.focusMode) {
    store.set({ focusMode: false });
    return;
  }
  if (state.bulkProgress !== null) return; // 批量任务运行中：no-op 静默
  store.set({ focusMode: true, bulkMode: false, bulkSelectedIds: [] });
}

/** 切换单条勾选（toggle 语义，天然支持 P1-01 的 Ctrl 追加预留）；执行期间锁定 */
export function toggleBulkSelected(id: string): void {
  const state = store.getSnapshot();
  if (state.bulkProgress !== null || !state.bulkMode) return;
  const set = new Set(state.bulkSelectedIds);
  if (set.has(id)) set.delete(id);
  else set.add(id);
  store.set({ bulkSelectedIds: [...set] });
}

/** 全选（范围 = 当前视图可见列表，由调用方经 computeVisibleIds 传入）；执行期间锁定 */
export function selectAllBulk(visibleIds: string[]): void {
  const state = store.getSnapshot();
  if (state.bulkProgress !== null) return;
  store.set({ bulkSelectedIds: [...visibleIds] });
}

/** 清空选择集（视图签名变化 / 手动清空共用）；执行期间锁定 */
export function clearBulkSelection(): void {
  const state = store.getSnapshot();
  if (state.bulkProgress !== null) return;
  if (state.bulkSelectedIds.length === 0) return;
  store.set({ bulkSelectedIds: [] });
}

/** 发起批量任务（共用底座）：单任务锁、选中 ∩ 可见交集、bulk:start；失败落状态栏 */
async function startBulkRun(request: Omit<BulkStartPayload, 'ids'>): Promise<boolean> {
  const state = store.getSnapshot();
  if (state.bulkProgress !== null) {
    store.set({ statusMessage: { kind: 'error', text: '已有批量操作正在进行，请等待完成' } });
    return false;
  }
  // C69 互斥守卫一行（0.15.0 批次 4 T09，设计 D4③）：批量 PDF 运行中拒绝既有批量操作发起
  //（批量任务单任务纪律 C25 同款——三向互斥 bulkProgress/pdfBatchRunning/exportPdfRunning）
  if (state.pdfBatchRunning) {
    store.set({ statusMessage: { kind: 'error', text: '已有 PDF 导出任务进行中' } });
    return false;
  }
  const ids = bulkSelectedInVisible(state);
  if (ids.length === 0) {
    store.set({ statusMessage: { kind: 'error', text: '请先勾选要操作的笔记' } });
    return false;
  }
  try {
    await kb.bulkStart({ ...request, ids });
    // 新任务开始即清除上一次终态汇总（运行中进度经 bulk:progress 推送更新）；
    // 登记本次发起（终态据此构建撤销记录）并令上一次撤销记录失效（设计 1.7.1：新任务开始旧撤销失效）
    store.set({
      bulkResult: null,
      pdfBatchResult: null, // C77 对称卫生（0.16.0 批次 5 T01，设计 D1②）：批量任务发起即清旧 PDF 终态卡
      pendingBulkRequest: { operation: request.operation, ids },
      lastBulkUndo: null,
      bulkRestoreCollisions: 0, // C67 会话字段重置纪律（发起即置 0——防陈旧值残留）
      bulkTrashRefCount: 0, // C68 会话字段重置纪律同款
      bulkTrashPreDisclosed: false
    });
    return true;
  } catch (err) {
    store.set({ statusMessage: { kind: 'error', text: messageOf(err) } });
    return false;
  }
}

/**
 * 批量移入回收站：超过 BULK_BATCH_THRESHOLD 条先二次确认（文案含确切条数、说明可还原，裁定 5）。
 * C68 引用披露（0.15.0 批次 4 T08，设计 D6——零步增双表面每路径恰一次）：发起时一次计算
 * countBulkTitleRefs（外部引用者并集 − 选中集自身；异常降级 0 不阻断 C56 防御口径）缓存
 * bulkTrashRefCount；>20 确认文案经 buildBulkTrashConfirmText（N>0 追加行/N=0 现状逐字——
 * 确认/取消行为零变更，零新增确认框）；bulkTrashPreDisclosed =（>20 && N>0）事前披露标志；
 * ≤20 直通 startBulkRun（裁定 5 文化维持——终态结果面事后追加行兜底）。
 */
export async function bulkTrashSelected(): Promise<void> {
  const state = store.getSnapshot();
  if (state.bulkProgress !== null) return;
  const ids = bulkSelectedInVisible(state);
  if (ids.length === 0) return;
  let refCount = 0;
  try {
    refCount = countBulkTitleRefs(state.notes, ids);
  } catch {
    refCount = 0; // 计数异常降级不阻断（C56 防御口径同款）
  }
  const preDisclosed = ids.length > BULK_BATCH_THRESHOLD && refCount > 0;
  if (ids.length > BULK_BATCH_THRESHOLD) {
    // CR-08 模态化（expert-team-27 it1）：文案 buildBulkTrashConfirmText 零改动迁移
    const ok = await openConfirm({ title: '批量移入回收站', message: buildBulkTrashConfirmText(ids.length, refCount) });
    if (!ok) return;
  }
  const ok = await startBulkRun({ operation: 'trash' });
  // 发起成功后登记披露会话字段（startBulkRun 重置纪律在先——本处置后覆盖为本任务值；
  // 发起失败（占用/IPC 异常）保持 0——无任务不披露）
  if (ok) store.set({ bulkTrashRefCount: refCount, bulkTrashPreDisclosed: preDisclosed });
}

/** 批量添加/移除标签（打标对话框收集后调用；不二次确认，裁定 5）；返回是否成功发起 */
export async function bulkTagSelected(tags: string[], tagMode: BulkTagMode): Promise<boolean> {
  return startBulkRun({ operation: 'tag', tags, tagMode });
}

/** 批量还原所选（回收站视图；不二次确认，裁定 5；同 id 冲突由主进程跳过并报告） */
export async function bulkRestoreSelected(): Promise<void> {
  await startBulkRun({ operation: 'restore' });
}

/** 批量导出（导出面板选定目录与媒体开关后调用）；成功后会话内记住目录（P1-02）；返回是否成功发起 */
export async function bulkExportSelected(dir: string, includeMedia: boolean): Promise<boolean> {
  const trimmed = dir.trim();
  if (trimmed.length === 0) {
    store.set({ statusMessage: { kind: 'error', text: '请先选择导出目录' } });
    return false;
  }
  const ok = await startBulkRun({ operation: 'export', dir: trimmed, includeMedia });
  if (ok) store.set({ exportLastDir: trimmed });
  return ok;
}

/** 取消进行中的批量任务（终态由 bulk:progress 推送表达，设计 1.8） */
export async function bulkCancelRun(): Promise<void> {
  const state = store.getSnapshot();
  if (state.bulkProgress === null) return;
  try {
    await kb.bulkCancel(state.bulkProgress.runId);
  } catch (err) {
    store.set({ statusMessage: { kind: 'error', text: messageOf(err) } });
  }
}

/**
 * 批量 PDF 导出（0.15.0 批次 4 C69，设计 D4①③④——渲染层串行编排 + 原生目录对话框）：
 * 守卫族（bulkProgress/pdfBatchRunning/exportPdfRunning 三向互斥 → selectedCount）→
 * kb.chooseDir 原生目录对话框（取消 → null 即 no-op 零状态变更；pdfLastDir 会话回写）→
 * pdfBatchRunning = true → 逐篇串行：assembleExportHtml（零行为变更复用）→ kb.exportPdf
 * （dir 两态载荷——主进程 exportPdfToDir 目录写入分支）→ 进度「正在导出 PDF {i}/{N}…」
 * 双呈现（状态栏 + pdfBatchProgressText 供进度区）→ 篇间取消检查点（pdfCancelRequested
 * 置位后当前篇完成即终态——C25「已完成部分保留」纪律）→ 终态：pdfBatchResult 置位 +
 * 状态栏文案（取消/完成定稿——bulk-pdf-plan 纯函数）。单篇异常捕获计 fail 不中断
 * （bulk-service runSerial 单条失败不中断口径同款）。零笔记写入零 body 变更（只读 body →
 * 产物落用户选定目录库外）；零历史快照触发；思源零触碰。调用方经 run() 包裹。
 */
export async function bulkExportPdfSelected(): Promise<void> {
  const state = store.getSnapshot();
  if (state.bulkProgress !== null || state.pdfBatchRunning || state.exportPdfRunning) {
    store.set({ statusMessage: { kind: 'error', text: '已有 PDF 导出任务进行中' } });
    return;
  }
  const ids = bulkSelectedInVisible(state);
  if (ids.length === 0) {
    store.set({ statusMessage: { kind: 'error', text: '请先勾选要操作的笔记' } });
    return;
  }
  const dir = await kb.chooseDir({
    title: '选择 PDF 导出目录',
    ...(state.pdfLastDir.length > 0 ? { defaultPath: state.pdfLastDir } : {})
  });
  if (dir === null) return; // 用户取消目录对话框 → no-op（零状态变更）
  const targetDir = dir.trim();
  if (targetDir.length === 0) return; // 空目录防御（同 no-op）
  // C77 终态卡单面纪律（0.16.0 批次 5 T01，设计 D1①——QA P3-2 转化）：PDF 任务发起即清旧批量汇总卡
  store.set({ pdfLastDir: targetDir, pdfBatchRunning: true, pdfCancelRequested: false, pdfBatchProgressText: '', pdfBatchResult: null, bulkResult: null });
  const notes = store.getSnapshot().notes;
  let okCount = 0;
  const failReasons: Array<{ title: string; reason: string }> = [];
  for (let i = 0; i < ids.length; i++) {
    if (store.getSnapshot().pdfCancelRequested) break; // 篇间检查点（当前篇完成后终态）
    const note = notes.find((n) => n.meta.id === ids[i]);
    if (note === undefined) continue; // 选中集外防御（不可达——UI 选中 ∩ 可见）
    const progressText = buildProgressText(i + 1, ids.length);
    store.set({ pdfBatchProgressText: progressText, statusMessage: { kind: 'info', text: progressText } });
    try {
      const { html } = await assembleExportHtml(note);
      await kb.exportPdf({ title: note.meta.title, noteId: note.meta.id, html, dir: targetDir });
      okCount += 1;
    } catch (err) {
      failReasons.push({ title: note.meta.title, reason: messageOf(err) }); // 单篇失败不中断
    }
  }
  const cancelled = store.getSnapshot().pdfCancelRequested;
  store.set({
    pdfBatchRunning: false,
    pdfCancelRequested: false,
    pdfBatchProgressText: '',
    pdfBatchResult: { okCount, failCount: failReasons.length, failReasons, dir: targetDir }
  });
  store.set({
    statusMessage: {
      kind: 'info',
      text: cancelled ? buildCancelledText(okCount) : buildDoneText(okCount, failReasons.length)
    }
  });
}

/** 批量 PDF 取消请求（篇间检查点置位——当前篇完成后终态；BulkActionBar【取消】按钮消费） */
export function cancelBulkPdf(): void {
  if (!store.getSnapshot().pdfBatchRunning) return;
  store.set({ pdfCancelRequested: true });
}

/** 批量 PDF 终态卡关闭（【完成】按钮——清 pdfBatchResult 会话字段） */
export function dismissPdfBatchResult(): void {
  store.set({ pdfBatchResult: null });
}

// ---- C73 笔记合并（0.16.0 批次 5 T10，设计 D7——渲染层串行编排；零新增 IPC 频道零 BulkOperation 扩展）----

/**
 * 打开合并确认框（BulkActionBar「合并」按钮入口）：守卫（selectedCount < 2 / mergeRunning /
 * bulkProgress / pdfBatchRunning → 拒绝状态栏中文——disabled 口径同款 store 层双保险）→
 * 同名前置拦截（findDuplicateMergeTitles 命中 → 状态栏定稿零写 return——C01 口径联动）→
 * k 计数（逐源标题 scanWikiTitleRefs 活跃笔记命中并集去重 − 选中集自身；C68 族口径——
 * 目标篇引用源篇计入执行不计入披露诚实登记；异常降级 0 不阻断 C56 防御同款）→
 * mergeConfirm 计划置位打开确认框（零重复直通）。
 */
export function openMergeConfirm(): void {
  const state = store.getSnapshot();
  if (state.mergeRunning || state.bulkProgress !== null || state.pdfBatchRunning) {
    store.set({ statusMessage: { kind: 'error', text: '已有任务进行中，请稍候' } });
    return;
  }
  const ids = bulkSelectedInVisible(state);
  if (ids.length < 2) {
    store.set({ statusMessage: { kind: 'error', text: '请先勾选至少两篇笔记' } });
    return;
  }
  const byId = new Map(state.notes.map((n) => [n.meta.id, n]));
  const selected = ids.map((id) => byId.get(id)).filter((n): n is NonNullable<typeof n> => n !== undefined);
  if (selected.length < 2) {
    store.set({ statusMessage: { kind: 'error', text: '请先勾选至少两篇笔记' } });
    return;
  }
  const target = selected[0]!; // 首选中 = bulkSelectedIds[0]（Set 插入序）
  const sources = selected.slice(1);
  // 同名前置拦截（含目标与源、源与源互重——trim 精确大小写敏感 C01 口径）
  if (findDuplicateMergeTitles(selected.map((n) => n.meta.title)).length > 0) {
    store.set({ statusMessage: { kind: 'error', text: DUPLICATE_MERGE_MESSAGE } });
    return; // 零写拦截不进确认框
  }
  // k 计数（C68 族并集口径：逐源命中并集去重 − 选中集自身；目标不计入选中集排除项之外的语义 =
  // 目标引用源篇的改写计入执行不计入披露——诚实登记 UNCLEAR-5/D7④）
  let refCount = 0;
  try {
    const selectedSet = new Set(ids);
    const referrers = new Set<string>();
    for (const source of sources) {
      for (const id of scanWikiTitleRefs(state.notes, source.meta.title)) {
        if (!selectedSet.has(id)) referrers.add(id);
      }
    }
    refCount = referrers.size;
  } catch {
    refCount = 0; // 计数异常降级不阻断（C56/C68 防御口径同款）
  }
  store.set({
    mergeConfirm: {
      targetId: target.meta.id,
      targetTitle: target.meta.title,
      sourceIds: sources.map((n) => n.meta.id),
      sourceTitles: sources.map((n) => n.meta.title),
      refCount
    }
  });
}

/** 关闭合并确认框（mask 点击/取消按钮/Esc 同款入口；任务锁「执行中不关」renameConfirm 同款口径） */
export function closeMergeConfirm(): void {
  if (store.getSnapshot().mergeRunning) return; // 锁定：执行中不关
  store.set({ mergeConfirm: null });
}

/**
 * 确认合并（串行编排 D7⑤——C69 先例渲染层循环；零新增 IPC 频道、零 BulkOperation 扩展）：
 * 关框 → mergeRunning = true → 逐源（选择序）：ⅰ 实时重扫 scanWikiTitleRefs(当前活跃笔记, 源题)
 * 命中集 rewriteRefs《源题》→《目标题》全库改写（已处理源经 delete 离库天然排除；空命中集
 * 零 IPC——服务 skip 语义等价；含其余源笔记体内引用——先改写后追加追加入库内容引用已归一）→
 * ⅱ readNote fresh 源 body（trim 空 → 跳过分隔追加仍移回收站——空源零噪音 n 计数含之 OQ1④）→
 * ⅲ 目标 body 追加分隔段（readNote fresh 目标 + updateNote mtime 乐观锁既有通道——
 * historyHook 自动快照合法触发 D1）→ ⅳ deleteNote 源软删除（.trash/<id>.md id 保留标题原样可
 * 原样还原 D7③）。失败中断：状态栏定稿「合并失败：{reason}（已完成部分保留）」——已完成部分
 * 保留（C25 纪律）。finally：mergeRunning 复位 + bulkSelectedIds 清空（终态清选——源已离库
 * 防陈旧选中）+ refreshNotes 实时刷新。调用方经 run() 包裹。
 */
export async function confirmMergeNotes(): Promise<void> {
  const state = store.getSnapshot();
  const plan = state.mergeConfirm;
  if (plan === null || state.mergeRunning) return;
  const { targetId, targetTitle, sourceIds, sourceTitles, refCount } = plan;
  store.set({ mergeConfirm: null, mergeRunning: true });
  try {
    for (let i = 0; i < sourceIds.length; i += 1) {
      const sourceId = sourceIds[i]!;
      const sourceTitle = sourceTitles[i]!;
      // ⅰ 引用改写（实时重扫——服务侧 busy 锁/乐观锁/replaced===0 计 skip 既有语义零改动）
      let refIds: string[] = [];
      try {
        refIds = scanWikiTitleRefs(store.getSnapshot().notes, sourceTitle);
      } catch {
        refIds = []; // 扫描异常降级：跳过改写（诚实登记——服务 rewrite 亦会命中同类正文）
      }
      if (refIds.length > 0) {
        await kb.noteRewriteRefs({ ids: refIds, oldTitle: sourceTitle, newTitle: targetTitle });
      }
      // ⅱ fresh 读源 body（空源跳过分隔追加仍移回收站）
      const source = await kb.readNote(sourceId);
      if (source.note.body.trim().length > 0) {
        // ⅲ 目标追加（fresh 读目标 + 分隔段 + mtime 乐观锁更新）
        const target = await kb.readNote(targetId);
        const nextBody = target.note.body + buildSeparatorBlock(sourceTitle, source.note.body);
        await kb.updateNote(targetId, { ...target.note, body: nextBody }, target.mtimeMs);
      }
      // ⅳ 源软删除（可还原）
      await kb.deleteNote(sourceId);
    }
    store.set({ statusMessage: { kind: 'info', text: buildMergeDoneText(sourceIds.length, targetTitle, refCount) } });
  } catch (err) {
    store.set({ statusMessage: { kind: 'error', text: buildMergeFailedText(messageOf(err)) } });
  } finally {
    store.set({ mergeRunning: false, bulkSelectedIds: [] }); // finally 必达复位 + 终态清选
    await refreshNotes();
  }
}

/**
 * bulk:progress 订阅入口（App.tsx 接线调用）：
 * running 更新进度态；终态清空选择、记录结果快照、状态栏摘要并主动刷新列表一次（现行惯例）。
 * 撤销记录接线（0.10.0 批次 3 C27，设计 1.7.1）：undo 终态清记录与发起登记（一次性语义）；
 * trash/tag 终态经 pendingBulkRequest + buildUndoRecord 构建撤销记录（restore/export → null）。
 */
export function handleBulkProgress(progress: BulkProgress): void {
  if (progress.state === 'running') {
    store.set({ bulkProgress: progress });
    return;
  }
  const state = store.getSnapshot();
  const patch: Partial<AppState> = {
    bulkProgress: null,
    bulkResult: progress.result ?? null,
    bulkSelectedIds: []
  };
  // C67 批量还原同名聚合（0.15.0 批次 4 T07，设计 D3③——patch 前聚合：此时 trashNotes 未刷新
  //（L refreshNotes 在 patch 之后），回收站标题数据可达）：成功集 = pendingBulkRequest.ids −
  // result.issues id 集（buildUndoRecord 同款集合差口径——零 core 改动，bulk-service 成功项
  // title 不入 BulkResult 的既有面约束下唯一可达通道）；completed 态聚合、cancelled 态不聚合
  //（未处理项不进 issues——集合差会误计，UNCLEAR-4 诚实口径）；同 id 跳过项经 issues 天然排除；
  // 非 restore 终态归零防陈旧残留
  patch.bulkRestoreCollisions = 0;
  // C68 会话字段重置纪律（非 trash 终态归零防陈旧残留；trash 终态保留 bulkTrashRefCount/
  // bulkTrashPreDisclosed 供 BulkResultSummary 事后追加行消费——dismissBulkResult 关闭不清，
  // startBulkRun 发起重置兜底）
  if (progress.operation !== 'trash') {
    patch.bulkTrashRefCount = 0;
    patch.bulkTrashPreDisclosed = false;
  }
  if (
    progress.state === 'completed' &&
    progress.operation === 'restore' &&
    progress.result !== undefined &&
    state.pendingBulkRequest !== null &&
    state.pendingBulkRequest.operation === 'restore'
  ) {
    try {
      const issueIds = new Set(progress.result.issues.map((issue) => issue.id));
      const successIds = state.pendingBulkRequest.ids.filter((id) => !issueIds.has(id));
      const successSet = new Set(successIds);
      const titles = state.trashNotes.filter((n) => successSet.has(n.meta.id)).map((n) => n.meta.title);
      const collisions = findTitleCollisions(state.notes, titles, successIds);
      if (collisions.length > 0) {
        // m = 成功集中标题 ∈ 冲突清单的篇数（集外同名与集内互同名统一多重度口径）
        patch.bulkRestoreCollisions = titles.filter((title) => collisions.includes(title.trim())).length;
      }
    } catch {
      patch.bulkRestoreCollisions = 0; // 计数异常降级不阻断（C56 防御口径同款）
    }
  }
  if (progress.operation === 'undo') {
    // 撤销终态：记录已消耗（结果栏显示撤销终态清单，撤销按钮消失——一次性语义）
    patch.lastBulkUndo = null;
    patch.pendingBulkRequest = null;
  } else if (progress.result !== undefined && state.pendingBulkRequest !== null) {
    patch.lastBulkUndo = buildUndoRecord(state.pendingBulkRequest, progress.result);
    patch.pendingBulkRequest = null;
  }
  if (progress.message !== undefined && progress.message.length > 0) {
    patch.statusMessage = { kind: progress.state === 'failed' ? 'error' : 'info', text: progress.message };
  }
  store.set(patch);
  void run(refreshNotes);
}

/**
 * 发起批量撤销（0.10.0 批次 3 C27，设计 1.7.1）：结果栏「撤销」按钮经确认框后调用；
 * fire 即返回（终态经 bulk:progress 推送——与 bulkStart 同构）；失败落状态栏。
 * 单任务锁：撤销与批量任务互斥（主进程侧同 current 占用，此处前端守卫先行提示）。
 */
export async function bulkUndo(record: BulkUndoRecord): Promise<boolean> {
  const state = store.getSnapshot();
  if (state.bulkProgress !== null) {
    store.set({ statusMessage: { kind: 'error', text: '已有批量操作正在进行，请等待完成' } });
    return false;
  }
  try {
    await kb.bulkUndo({ operation: record.operation, ids: record.ids, snapshots: record.snapshots });
    return true;
  } catch (err) {
    store.set({ statusMessage: { kind: 'error', text: messageOf(err) } });
    return false;
  }
}

/** 打开导出面板 */
export function openExportDialog(): void {
  store.set({ exportDialogOpen: true });
}

/** 关闭导出面板（执行期间禁用关闭：进度与取消须可见直至终态） */
export function closeExportDialog(): void {
  if (store.getSnapshot().bulkProgress !== null) return;
  store.set({ exportDialogOpen: false });
}

// ---- 一键全库备份（0.11.0 批次 4 C06）----

/** 打开备份与恢复对话框（命令面板 data.backup 动作与设置页存储体检「立即备份」入口共用） */
export function openBackupDialog(): void {
  store.set({ backupDialogOpen: true });
}

/** 关闭备份与恢复对话框（任务锁语义：运行中禁用关闭——进度与取消须可见直至终态，exportDialog 先例同款） */
export function closeBackupDialog(): void {
  if (store.getSnapshot().backupRunning) return;
  store.set({ backupDialogOpen: false });
}

// ---- 导入生态（0.11.0 批次 4 C10）----

/** 打开导入对话框（命令面板 data.import 动作与空态【导入 Markdown】按钮共用） */
export function openImportDialog(): void {
  store.set({ importDialogOpen: true });
}

/** 关闭导入对话框（任务锁语义：运行中禁用关闭——同 closeBackupDialog） */
export function closeImportDialog(): void {
  if (store.getSnapshot().importRunning) return;
  store.set({ importDialogOpen: false });
}

// ---- 图片放大（0.12.0 批次 5-1 C34）----

/** 打开图片放大浮层（正文图片点击全屏放大；零写零 IPC——多图独立开合：再开即新） */
export function openLightbox(src: string): void {
  store.set({ lightboxSrc: src });
}

/** 关闭图片放大浮层（清 null = 关闭；Esc 走 closeTopLayer lightbox 层，禁自建 window 监听） */
export function closeLightbox(): void {
  store.set({ lightboxSrc: null });
}

// ---- 文内搜索（0.12.0 批次 5-1 T05，设计 1.8.2）----

/**
 * 打开文内搜索栏（search.focus run 分派体，OQ1 代理裁定：有选中且非编辑态时页内查找优先）。
 * 已开 → no-op；会话态重置由关闭路径承担（重开即净态——selectNote/clearSelection 已重置）。
 * 交接语义（T06，D2/UNCLEAR-3）：定位意图存在时预填其查询词并清意图——「打开后搜索栏可直接续跳」
 * 的最简实现；栏关闭后定位高亮不恢复（意图已消耗）。
 */
export function openInNoteFind(): void {
  const s = store.getSnapshot();
  if (s.inNoteFindOpen) return;
  store.set({
    inNoteFindOpen: true,
    inNoteFindQuery: s.locateIntent?.query ?? '',
    inNoteFindCurrent: 0,
    locateIntent: null
  });
}

/** 关闭文内搜索栏并重置查询/current（Esc 层序 / 切换笔记 / 清除选中共用——关 + 重置口径）；
 *  0.14.0 批次 3 C54：Aa/.* 开关同列重置（关栏即缺省全关——会话态口径） */
export function closeInNoteFind(): void {
  store.set({
    inNoteFindOpen: false,
    inNoteFindQuery: '',
    inNoteFindCurrent: 0,
    inNoteFindCaseSensitive: false,
    inNoteFindRegex: false
  });
}

/** 设置文内搜索查询词（变更 → current 重置 0——实时重算，设计 1.8.2） */
export function setInNoteFindQuery(q: string): void {
  store.set({ inNoteFindQuery: q, inNoteFindCurrent: 0 });
}

/**
 * 切换大小写敏感开关（0.14.0 批次 3 C54 Aa 按钮）：会话态翻转 + current 重置 0
 * （setInNoteFindQuery「查询变更 → 实时重算」同构链路——切换即重算）；ViewerEditor
 * 重放 effect 依赖数组含本开关（订阅天然联动）。
 */
export function toggleInNoteFindCaseSensitive(): void {
  store.set({
    inNoteFindCaseSensitive: !store.getSnapshot().inNoteFindCaseSensitive,
    inNoteFindCurrent: 0
  });
}

/** 切换正则开关（0.14.0 批次 3 C54 .* 按钮）：会话态翻转 + current 重置 0（Aa 同构；
 *  无效正则时 planTextMatches 返回 []、计数区「正则表达式无效」——validateFindQuery 判定） */
export function toggleInNoteFindRegex(): void {
  store.set({
    inNoteFindRegex: !store.getSnapshot().inNoteFindRegex,
    inNoteFindCurrent: 0
  });
}

/**
 * 上一处/下一处命中流转（环绕：total=0 → no-op；nextCurrent/prevCurrent 纯函数）。
 * total 参数说明：命中总数在 ViewerEditor DOM 重放中计算（store 无该会话字段——设计 1.8.2
 * 三字段之外零新增），流转组件持 total 传入（签名微增 total 参数，偏差登记见 T05 提交）。
 */
export function stepInNoteFind(dir: 1 | -1, total: number): void {
  const s = store.getSnapshot();
  if (total <= 0) return; // 无命中：no-op（按钮态由组件层弱化）
  const current = dir === 1 ? nextCurrent(s.inNoteFindCurrent, total) : prevCurrent(s.inNoteFindCurrent, total);
  store.set({ inNoteFindCurrent: current });
}

/** 打开打标对话框（add=添加 / remove=移除） */
export function openTagDialog(mode: BulkTagMode): void {
  store.set({ tagDialogMode: mode });
}

/** 关闭打标对话框（执行期间同上禁用） */
export function closeTagDialog(): void {
  if (store.getSnapshot().bulkProgress !== null) return;
  store.set({ tagDialogMode: null });
}

/** 关闭终态结果汇总（操作栏「关闭」按钮） */
export function dismissBulkResult(): void {
  store.set({ bulkResult: null });
}

/**
 * 清空回收站（回收站视图入口；与设置 → 存储体检面板入口语义完全一致，设计 1.7）：
 * 先取计数（bulk:trashCounts）供确认文案，确认后复用既有 storage:emptyTrash 频道。
 */
export async function emptyTrashWithConfirm(): Promise<void> {
  const counts = await kb.bulkTrashCounts();
  // CR-08 模态化（expert-team-27 it1）：永久删除危险动作——danger 态确认钮
  const ok = await openConfirm({
    title: '清空回收站',
    message: `回收站内有 ${counts.noteCount} 条笔记、${counts.mediaCount} 个媒体文件。清空后将被永久删除，不可恢复。是否继续？`,
    confirmText: '清空',
    danger: true
  });
  if (!ok) return;
  await kb.emptyTrash();
  await refreshNotes();
  const patch: Partial<AppState> = { statusMessage: { kind: 'info', text: '回收站已清空' } };
  // 空闲时顺带清空选择集（回收站条目已不存在）；执行期间不动选择（锁定）
  if (store.getSnapshot().bulkProgress === null) patch.bulkSelectedIds = [];
  store.set(patch);
}
// ---- 高级过滤（0.10.0 批次 3 C28，设计 1.8.2）----

/** 高级过滤状态浅合并补丁（变更即纯内存即时重算，无防抖——watcher 刷新经 notes 新引用自动复滤） */
export function setAdvFilter(patch: Partial<AdvancedFilterState>): void {
  store.set({ advFilter: { ...store.getSnapshot().advFilter, ...patch } });
}

/**
 * chip 单独移除（状态机解析 activeFilterChips 的 key）：
 * type:<类型> / tag:<标签> 从多选集移除；time 清预设（自定义日期保留——重选 custom 即恢复）；
 * media 回 'all'。未知 key 静默 no-op。
 */
export function removeFilterChip(key: string): void {
  const f = store.getSnapshot().advFilter;
  if (key.startsWith(CHIP_TYPE_PREFIX)) {
    const type = key.slice(CHIP_TYPE_PREFIX.length) as NoteType;
    setAdvFilter({ types: f.types.filter((t) => t !== type) });
  } else if (key.startsWith(CHIP_TAG_PREFIX)) {
    const tag = key.slice(CHIP_TAG_PREFIX.length);
    setAdvFilter({ tags: f.tags.filter((t) => t !== tag) });
  } else if (key === CHIP_TIME_KEY) {
    setAdvFilter({ timePreset: null });
  } else if (key === CHIP_MEDIA_KEY) {
    setAdvFilter({ media: 'all' });
  }
}

/** 清除全部过滤条件（chip 行「清除全部」；重置为 EMPTY_ADV_FILTER） */
export function clearAdvFilter(): void {
  store.set({ advFilter: EMPTY_ADV_FILTER });
}

/** 切换高级过滤面板（「过滤」按钮（Icon chevron-down——原 U+25BE 字符形批 2 iter-1g 迁移）与命令面板 adv.filter.toggle 共用；Esc 层序见 shortcut-table） */
export function toggleAdvancedFilterPanel(): void {
  store.set({ advancedFilterOpen: !store.getSnapshot().advancedFilterOpen });
}

// ---- 单篇 HTML 导出（0.11.0 批次 4 C11，设计 1.6）----

/** 笔记类型 → 导出 meta 行徽标文本（与 ItemList/侧栏 TYPE_ITEMS 同标签） */
const EXPORT_TYPE_LABELS: Record<NoteType, string> = { note: '图文', link: '链接', video: '视频', music: '音乐' };

/** 图片扩展名 → data URI MIME（镜像 MediaService 魔数五类清单；渲染层不跨层 import core） */
const EXPORT_IMAGE_MIME: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.bmp': 'image/bmp'
};

/** 分块 base64（8KB 分块 + btoa——避免大 buffer 展开栈溢出；零依赖，设计 1.10） */
function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 8 * 1024;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

/**
 * 导出装配段（0.14.0 批次 3 C60，D5 抽取共享——HTML/PDF 共用）：exportCurrentHtml ①–④ 段
 * （媒体预解析/正文改写/静态标签/模板组装）原样迁移——kbmedia fetch/8MB 护栏/占位口径零改动
 * （站内图片 fetch(kbmedia://) 字节 + 8MB 护栏 + 分块 base64 data URI，UNCLEAR-5；音视频 →
 * toFileUrl file:// 链接；缺失/过大 → 占位；ReactMarkdown 既有插件栈 remarkGfm + rehypeRaw +
 * rehypeCodeTables + renderToStaticMarkup 静态标签；buildExportHtml 自包含模板 P1 类型感知）。
 * 零行为变更（HTML 导出回归断言钉死：同笔记同配置产物一致）。
 */
async function assembleExportHtml(note: Note): Promise<{ html: string; stats: { embedded: number; linked: number; placeholder: number } }> {
  const state = store.getSnapshot();
  const kbRoot = state.config?.kbRoot ?? '';
  const stats = { embedded: 0, linked: 0, placeholder: 0 };
  // ① 媒体引用预解析（异步 fetch 等先行，rewrite 阶段 resolver 纯同步查表）
  const refs = extractExportMediaRefs(note.body);
  const refActions = new Map<string, ExportMediaAction>();
  for (const ref of refs) {
    const dotIndex = ref.lastIndexOf('.');
    const ext = dotIndex >= 0 ? ref.slice(dotIndex).toLowerCase() : '';
    const mime = EXPORT_IMAGE_MIME[ext];
    if (mime !== undefined) {
      try {
        // kbmedia:// 协议通道 fetch（零新增读 IPC——设计 1.6.2 定夺）
        const resp = await fetch(toMediaUrl(ref));
        if (!resp.ok) {
          refActions.set(ref, { kind: 'placeholder', text: `（媒体缺失：${ref}）` });
          stats.placeholder += 1;
          continue;
        }
        const buffer = await resp.arrayBuffer();
        if (buffer.byteLength > EXPORT_HTML_IMAGE_MAX_BYTES) {
          // 大小护栏：超限不内嵌（data URI 膨胀失控防护；不用 file:// 兜底避免路径泄露进分享产物）
          refActions.set(ref, { kind: 'placeholder', text: `（媒体过大未内嵌：${ref}）` });
          stats.placeholder += 1;
          continue;
        }
        const dataUri = `data:${mime};base64,${bytesToBase64(new Uint8Array(buffer))}`;
        refActions.set(ref, { kind: 'embed', dataUri });
        stats.embedded += 1;
      } catch {
        // fetch 失败（文件缺失/协议异常）→ 按缺失占位处理（与引用缺失同口径）
        refActions.set(ref, { kind: 'placeholder', text: `（媒体缺失：${ref}）` });
        stats.placeholder += 1;
      }
    } else if (isVideoRelPath(ref) || isAudioRelPath(ref)) {
      // 音视频不内嵌（体积）→ file:// 绝对路径可点击链接（浏览器本地播放尝试，UNCLEAR-4）
      refActions.set(ref, { kind: 'link', url: toFileUrl(kbRoot, ref) });
      stats.linked += 1;
    } else {
      refActions.set(ref, { kind: 'keep' });
    }
  }
  // ② 正文改写（三形态；预解析映射 miss → keep 原样）
  const rewritten = rewriteBodyForExport(note.body, ({ target }) => refActions.get(target) ?? { kind: 'keep' });
  // ③ ReactMarkdown + renderToStaticMarkup（默认组件集产出静态标签；store 为 .ts 用 createElement）
  const bodyHtml = renderToStaticMarkup(
    createElement(
      ReactMarkdown,
      { remarkPlugins: [remarkGfm], rehypePlugins: [rehypeRaw, rehypeCodeTables] },
      rewritten
    )
  );
  // ④ 模板组装（P1 类型感知：link 类型突出 URL；摘要独立段落）
  const html = buildExportHtml({
    title: note.meta.title,
    typeLabel: EXPORT_TYPE_LABELS[note.meta.type],
    tags: note.meta.tags,
    updatedAt: note.meta.updatedAt.slice(0, 16).replace('T', ' '),
    bodyHtml,
    ...(note.meta.type === 'link' && note.meta.url !== undefined && note.meta.url.length > 0
      ? { linkUrl: note.meta.url }
      : {}),
    ...(note.meta.summary !== undefined && note.meta.summary.trim().length > 0
      ? { summary: note.meta.summary }
      : {})
  });
  return { html, stats };
}

/**
 * 导出当前笔记为自包含 HTML（设计 1.6：ViewerEditor「⇗ 导出」按钮与命令面板 note.exportHtml 共用）。
 * 守卫（selected 非 null 且非编辑态）→ 目录选择（dialog:chooseDir 复用「选择导出目录」+
 * exportLastDir 会话记忆回写）→ assembleExportHtml 装配段（0.14.0 批次 3 C60 D5 抽取共享——
 * ①媒体预解析/②正文改写/③静态标签/④模板组装，行为零变更）→
 * ⑤ kb.exportHtml 主进程命名规划 + SafeFs 原子写 → ⑥ 状态栏终态（含未内嵌计数提示拼接）。
 * 零库侵入：全程库只读（kbmedia fetch 为只读协议通道），产物只落用户选定外部目录；
 * 思源同步零触碰。调用方经 run() 包裹，失败落状态栏。
 */
export async function exportCurrentHtml(): Promise<void> {
  const state = store.getSnapshot();
  const current = state.selected;
  if (current === null) {
    throw new KbError('VALIDATION', '没有选中的笔记，无法导出');
  }
  if (state.editing) {
    throw new KbError('VALIDATION', '编辑态下无法导出，请先保存并退出编辑');
  }
  const dir = await kb.chooseDir({
    title: '选择导出目录',
    ...(state.exportLastDir.length > 0 ? { defaultPath: state.exportLastDir } : {})
  });
  if (dir === null) return; // 静默取消
  store.set({ exportLastDir: dir });
  const { html, stats } = await assembleExportHtml(current);
  // ⑤ 主进程命名规划 + SafeFs 原子写（同名序号惯例）
  const { fileName } = await kb.exportHtml({ dir, noteId: current.meta.id, title: current.meta.title, html });
  // ⑥ 状态栏终态（发生项提示按实际拼接）
  const parts = [`已导出 ${fileName}`];
  if (stats.linked > 0) parts.push('视频/音频未内嵌，已转为本地文件链接');
  if (stats.placeholder > 0) parts.push(`${stats.placeholder} 个媒体未内嵌`);
  store.set({ statusMessage: { kind: 'info', text: parts.join(' · ') } });
}

/**
 * 导出当前笔记为 PDF（0.14.0 批次 3 C60，设计 1.12/D5）：守卫同款 exportCurrentHtml（selected
 * 非 null 且非编辑态）→ assembleExportHtml 装配段共享（零行为变更）→ kb.exportPdf（主进程
 * pdf-export 模块：隐藏窗口 printToPDF A4 背景 + 保存对话框同名序号）→ 成功状态栏「已导出 PDF」
 * 定稿 / null 静默（用户取消保存对话框——dialog cancel 语义不落错误）/ 异常经调用方 run 落状态栏
 * 中文（CoreError 透传）。exportPdfRunning 任务锁（busy 口径——按钮与命令面板动作置忙防御，
 * 主进程模块级 busy 双保险；backupRunning 先例同款）。零笔记写入零内容触碰（只读 body →
 * 产物落用户选定目录库外）；思源零触碰。调用方经 run() 包裹。
 */
export async function exportCurrentPdf(): Promise<void> {
  const state = store.getSnapshot();
  const current = state.selected;
  if (current === null) {
    throw new KbError('VALIDATION', '没有选中的笔记，无法导出');
  }
  if (state.editing) {
    throw new KbError('VALIDATION', '编辑态下无法导出，请先保存并退出编辑');
  }
  if (state.exportPdfRunning) return; // 任务锁：导出中重复触发拒绝（单任务口径——主进程 busy 双保险）
  if (state.pdfBatchRunning) return; // C69 双向互斥：批量 PDF 运行中单篇导出拒绝（D4③）
  store.set({ exportPdfRunning: true });
  try {
    const { html } = await assembleExportHtml(current);
    const result = await kb.exportPdf({
      title: current.meta.title,
      noteId: current.meta.id,
      html,
      lastDir: state.exportLastDir
    });
    if (result !== null) {
      store.set({ statusMessage: { kind: 'info', text: '已导出 PDF' } }); // 文案定稿
    }
    // null = 用户取消保存对话框 → 静默（不落错误）
  } finally {
    store.set({ exportPdfRunning: false }); // 任务锁释放（finally 必达——异常路径同释放）
  }
}

// ---- 链接视频下载任务（视频下载后台化 media-download-bg，设计 D1/D2/D5）----

/**
 * 发起链接下载任务（唯一发起入口与唯一并发锁检查点——D5/§8）：
 * running 中 → 拦截（状态栏 error DOWNLOAD_BUSY_MESSAGE §6-5 逐字，对齐 LOCK_BLOCKED_MESSAGE
 * 拦截先例；不调任何 kb、不 spawn 第二任务——AC-7）；
 * 空闲 → 建任务（running/kind/progress:null/createdNoteId:null/cancelPending:false，整对象覆盖
 * 旧终态快照）+ 自动收起对话框（OQ5 裁定）+ §6-6 收起提示（info 一次性 5s 自清）
 * → 委托 runLinkDownload 编排（终态收敛单点——成功/失败/取消全在该函数内收敛，本函数不抛出）。
 */
export async function startVideoDownload(req: LinkDownloadRequest): Promise<void> {
  if (store.getSnapshot().videoDownloadTask?.status === 'running') {
    store.set({ statusMessage: { kind: 'error', text: DOWNLOAD_BUSY_MESSAGE } });
    return;
  }
  store.set({
    videoDownloadTask: { status: 'running', kind: req.kind, progress: null, createdNoteId: null, cancelPending: false },
    videoSaverOpen: false,
    statusMessage: { kind: 'info', text: BACKGROUND_DOWNLOAD_MESSAGE }
  });
  await runLinkDownload(req, {
    kbApi: kb,
    setStore: (patch) => store.set(patch),
    getSnapshot: () => store.getSnapshot(),
    refreshNotes
  });
}

/**
 * 取消当前下载任务（双入口共用：对话框内「取消任务」/ 状态栏指示位「取消」——D2）：
 * 置 cancelPending（防重复点击——点击置位→按钮禁用→任务终态复位）+ kb.videoCancel；
 * 空条目清理只在 runLinkDownload 取消分支单点发生（两入口并发点击天然幂等：
 * videoCancel 幂等 + discard 仅一次且 createdNoteId 用后置 null）。非 running 无操作。
 */
export async function cancelVideoDownload(): Promise<void> {
  const task = store.getSnapshot().videoDownloadTask;
  if (task === null || task.status !== 'running' || task.cancelPending) return;
  store.set({ videoDownloadTask: { ...task, cancelPending: true } });
  await kb.videoCancel();
}

/**
 * 视频进度推送落任务态（App 级常驻订阅 handler——D1，onBulkProgress 先例同款）：
 * 守卫仅 task.status==='running' 才写入——解析段（无任务）与终态后的迟到事件被忽略；
 * 弹窗内解析进度仍走 VideoSaver 既有本地订阅（AC-8 解析语义零回归）。
 * 订阅存续与 videoSaverOpen/笔记切换无关（任务跨视图存活——AC-2/AC-3）。
 */
export function handleVideoProgress(progress: VideoProgress): void {
  const task = store.getSnapshot().videoDownloadTask;
  if (task === null || task.status !== 'running') return;
  store.set({ videoDownloadTask: { ...task, progress } });
}
