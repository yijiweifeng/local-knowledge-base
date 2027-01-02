import type {
  AiConfig,
  AppConfigPublic,
  BackupScheduleConfig,
  BulkOperation,
  BulkProgress,
  BulkTagMode,
  BulkTrashCounts,
  DbSubView,
  FetchMeta,
  FrontMatter,
  HistoryEntry,
  HistorySource,
  MediaLayout,
  McpConfig,
  McpStatus,
  Note,
  NoteType,
  PrefsData,
  ReadingConfig,
  SearchHit,
  ShortcutsConfig,
  SmartFolder,
  StorageReport,
  SiyuanConfig,
  SiyuanConnectionResult,
  SiyuanConnectionState,
  SiyuanNotebook,
  SiyuanSyncDirection,
  SiyuanSyncMode,
  SiyuanThresholds,
  SyncAssociation,
  SyncOverview,
  SyncProgress,
  SyncRunSnapshot,
  RenameRefsResult,
  TagGovernResult,
  ThemeConfig,
  VideoInfo,
  VideoProgress,
  BackupProgressEvent,
  RestorePreview,
  ImportScanResult,
  ImportProgressEvent,
  ListConfig,
  ListViewMode,
  TemplatesConfig
} from './types';
import type { RelatedItem } from './related-notes';
import type { AiErrorKind } from './ai-sse';
import type { SrsDueCard, SrsGrade } from './srs';

/** 转出进度事件类型：preload/main 统一只从本模块导入契约类型（见 ipc-contract 测试） */
export type {
  VideoProgress,
  SyncProgress,
  SiyuanConnectionResult,
  SiyuanNotebook,
  SyncOverview,
  SyncRunSnapshot,
  SyncAssociation,
  BulkOperation,
  BulkProgress,
  BulkResult,
  BulkTrashCounts,
  BackupProgressEvent,
  RestorePreview,
  ImportScanResult,
  ImportProgressEvent
} from './types';

/** C88 相关笔记契约类型转出：KbApi.noteRelated 载荷面 RelatedItem[]（shared/related-notes.ts 同源——
 *  system-design §4.4 类型转出面同步；批 3 MCP get_related 同构复用预留；本地 import 见文件头） */
export type { RelatedItem } from './related-notes';

/**
 * IPC 频道名常量 + 请求/响应载荷类型（main ↔ renderer 契约）。
 * 频道命名：<域>:<动作>，如 note:create / link:fetch / mcp:start。
 */
export const IPC = {
  NoteCreate: 'note:create',
  NoteRead: 'note:read',
  NoteUpdate: 'note:update',
  NoteDelete: 'note:delete',
  NoteList: 'note:list',
  NoteListByTag: 'note:listByTag',
  /** 回收站笔记列表（软删除落点 .trash/） */
  NoteListTrash: 'note:listTrash',
  /** 回收站笔记还原（移回 notes/） */
  NoteRestore: 'note:restore',
  /** 重命名引用批量同步（0.13.0 批次 5-2 C43；载荷 RenameRefsPayload；串行 + mtime 乐观锁 + issues 简体中文不中断；busy 占用 ValidationError 中文） */
  NoteRewriteRefs: 'note:rewriteRefs',
  /** 在文件夹中显示笔记文件（0.13.0 批次 5-2 C52；载荷 = id 字符串直传——note:delete 同构；主进程 shell.showItemInFolder） */
  NoteReveal: 'note:reveal',
  /** 复制笔记绝对路径到剪贴板（0.13.0 批次 5-2 C52；载荷 = id 字符串直传；主进程 clipboard.writeText——窗口失焦场景较渲染层 navigator.clipboard 更稳） */
  NoteCopyPath: 'note:copyPath',
  /** 相关笔记（0.17.0 批次 1 C88；载荷 = noteId 字符串直传——note:reveal/note:copyPath 同构先例；
   *  返回 top-N RelatedItem[]；笔记不存在 NotFoundError 中文；只读零写入——批 1 唯一新增频道，
   *  system-design §6 受控登记；增量缓存服务面属 core 落位缺口披露——冷构建成本 §4.3 第 5 点） */
  NoteRelated: 'note:related',
  /** 笔记加密（0.20.0 批 4 iter-5 C106——note 域两 invoke；system-design §5.5/§7.1 受控登记：
   *  91→93 批 4 增量后二枚（srs:due/srs:grade 前二枚 iter-4 在册）。ADR-007 密钥材料主进程
   *  会话内存纪律——passphrase IPC 传输面即弃零渲染层密钥材料；整文件 AES-256-GCM 密文
   *  （哨兵信封 %%kb-enc:v1%%——core/note-crypto 纯函数面零依赖） */
  NoteEncrypt: 'note:encrypt',
  /** 笔记解密/解锁（invoke；mode 缺省 'unlock' = 密钥校验（authTag 试验）+ 会话密钥注册 +
   *  文件保持密文（正文经 note:read 重读透明解密面可达）；mode='decrypt' = 文件级解密落盘
   *  （原子写明文原始字节还原；会话密钥删除）；幂等面：unlock 密钥已在 = 成功 no-op
   *  （ai:cancel 幂等先例族）；解密失败三分类披露——NoteCryptoError → IpcResult error code +
   *  中文 message 词族 §5.3） */
  NoteDecrypt: 'note:decrypt',
  LinkFetch: 'link:fetch',
  LinkSave: 'link:save',
  LinkSaveManual: 'link:saveManual',
  TagList: 'tag:list',
  /** 标签重命名（0.12.0 批次 5-1 C40；载荷 TagGovernPayload；target 已存在于全量标签集 → core 自动转合并语义） */
  TagRename: 'tag:rename',
  /** 标签合并（source 在每篇中被 target 替换；已含 target 者仅移除 source——去重） */
  TagMerge: 'tag:merge',
  SearchQuery: 'search:query',
  MediaSaveImage: 'media:saveImage',
  /** 拖拽/粘贴视频音频 bytes 落盘（0.14.0 批次 3 C59；载荷 MediaSaveMediaBytesPayload——kind 分派
   *  saveVideoBytes/saveAudioBytes 白名单校验镜像路径式函数；返回媒体相对路径 saveImage 同构信封） */
  MediaSaveMediaBytes: 'media:saveMediaBytes',
  MediaSaveVideoCopy: 'media:saveVideoCopy',
  MediaSaveVideoRef: 'media:saveVideoRef',
  MediaPickVideo: 'media:pickVideo',
  VideoParse: 'video:parse',
  VideoDownloadCopy: 'video:downloadCopy',
  /** 下载链接音频（提取为 MP3）并复制入库；载荷与 VideoDownloadCopy 相同 */
  VideoAudioDownloadCopy: 'video:audioDownloadCopy',
  VideoCancel: 'video:cancel',
  /** 下载被取消后，丢弃本次保存新建的空条目（软删除进回收站，不碰目标笔记） */
  VideoDiscardNote: 'video:discardNote',
  /** main → renderer 推送：视频下载/引擎准备进度（载荷为 VideoProgress） */
  VideoProgress: 'video:progress',
  ConfigGet: 'config:get',
  ConfigSet: 'config:set',
  DialogChooseDir: 'dialog:chooseDir',
  /** 存储体检报告（三目录字节数 + 笔记/回收站计数 + 孤儿媒体清单） */
  StorageInspect: 'storage:inspect',
  /** 孤儿媒体清理（移入 .trash/media/，可恢复不永久删） */
  CleanOrphanMedia: 'storage:cleanOrphanMedia',
  /** 清空回收站（永久删除 .trash/ 内容，保留目录结构） */
  EmptyTrash: 'storage:emptyTrash',
  McpStart: 'mcp:start',
  McpStop: 'mcp:stop',
  McpStatus: 'mcp:status',
  /** main → renderer 推送：知识库目录外部变更（载荷为变更文件名数组） */
  KbChanged: 'kb:changed',
  // ---- 思源笔记同步（0.6.0）----
  /** 测试思源连接（用已保存配置；无参数） */
  SiyuanTestConnection: 'siyuan:testConnection',
  /** 笔记本列表（同步面板打开时拉取） */
  SiyuanListNotebooks: 'siyuan:listNotebooks',
  /** 新建笔记本（仅用户在去向选择里点击「新建专用笔记本」时调用，P0-07；同步引擎与管理器不得调用） */
  SiyuanCreateNotebook: 'siyuan:createNotebook',
  /** 发起同步（预检后返回；命中保护条件时状态为 waiting-confirm） */
  SiyuanStart: 'siyuan:start',
  /** 确认停在 waiting-confirm 的运行（decision 按钮语义见设计 1.7） */
  SiyuanConfirm: 'siyuan:confirm',
  /** 取消运行（5 秒内停止，已完成项保留） */
  SiyuanCancel: 'siyuan:cancel',
  /** 同步总览（运行态 + 最近 20 次汇总 + 自动推送常驻提示） */
  SiyuanGetOverview: 'siyuan:getOverview',
  /** 笔记 → 思源关联信息（来源路径与徽标；ids 为笔记 ID 数组） */
  SiyuanGetAssociations: 'siyuan:getAssociations',
  /** main → renderer 推送：同步进度（载荷为 SyncProgress，节流每 300ms 至多一条） */
  SiyuanProgress: 'siyuan:progress',
  // ---- 批量操作（0.7.0）----
  /** 发起批量操作（校验通过立即返回 runId+total；执行结果只经 bulk:progress 终态推送送达） */
  BulkStart: 'bulk:start',
  /** 取消进行中的批量操作（runId 不匹配或无运行时为空操作） */
  BulkCancel: 'bulk:cancel',
  /** 回收站计数（笔记数 + 媒体数；清空回收站确认弹窗用） */
  BulkTrashCounts: 'bulk:trashCounts',
  /** 在系统文件管理器中打开目录（导出后「打开目录」，P1-02） */
  BulkReveal: 'bulk:reveal',
  /** main → renderer 推送：批量操作进度（载荷为 BulkProgress，逐条推送，终态附 result） */
  BulkProgress: 'bulk:progress',
  /** 批量操作撤销（0.10.0 批次 3 C27；载荷 BulkUndoPayload——trash 移回 / tag 快照还原，单任务锁与批量互斥） */
  BulkUndo: 'bulk:undo',
  // ---- 退出路径草稿保护（0.16.0 批次 5 T08 C75——本批唯一新增 IPC 频道对，契约受控登记）----
  /** main → renderer 推送：窗口关闭裁决请求（无载荷；渲染层 isDraftDirty 同步分流后经
   *  WindowCloseResponse 应答——首段握手 3s 超时默认放行 OQ3④；对话框在开时的重复请求由
   *  渲染层 quitHandshakePending 分支应答 allow=false 保持——BugFix #2 语义升级，D5④ 无超时） */
  WindowCloseRequest: 'window:closeRequest',
  /** renderer → main 应答：是否放行退出（WindowCloseResponsePayload {allow}——true 放行退出 /
   *  false 保持窗口；对话框阶段用户驱动无超时——取消后重试保存仍可应答 true 直达放行） */
  WindowCloseResponse: 'window:closeResponse',
  // ---- 置顶与最近（0.8.0 C25）----
  /** 获取置顶与最近数据（无参；recent 已按笔记文件存在性剪枝） */
  PrefsGet: 'prefs:get',
  /** 切换笔记置顶（载荷 PrefsIdPayload；返回更新后的 PrefsData） */
  PrefsTogglePin: 'prefs:togglePin',
  /** 记录最近访问（载荷 PrefsIdPayload；MRU 去重前置 + 容量截断 + 剪枝；返回更新后的 PrefsData） */
  PrefsRecordRecent: 'prefs:recordRecent',
  /** 设置标签颜色（0.13.0 批次 5-2 C46；载荷 PrefsTagColorPayload，colorKey 空 = 清除；返回更新后的 PrefsData） */
  PrefsSetTagColor: 'prefs:setTagColor',
  /** 设置笔记颜色（0.35.0 expert-team-25 it5；载荷 PrefsSetNoteColorPayload，color null/空串 = 清除；返回更新后的 PrefsData） */
  PrefsSetNoteColor: 'prefs:setNoteColor',
  /** 记录搜索词/清除历史（0.13.0 批次 5-2 C47；载荷 PrefsQueryPayload 一频道两态——clear=true 置空；返回更新后的 PrefsData） */
  PrefsRecordQuery: 'prefs:recordQuery',
  /** 删除单条搜索历史（0.14.0 批次 3 C61；载荷 PrefsRemoveQueryPayload；trim 空/不存在项原样返回不落盘；返回更新后的 PrefsData） */
  PrefsRemoveQuery: 'prefs:removeQuery',
  /** 锁定/解锁笔记（0.14.0 批次 3 C55；载荷 PrefsSetLockPayload { id, locked }；id 非 UUID 形态 ValidationError 中文；幂等；返回更新后的 PrefsData） */
  PrefsSetLock: 'prefs:setLock',
  /** 设置媒体播放状态（iter50-post5 媒体播放增强；载荷 PrefsSetMediaStatePayload 部分合并——
   *  positions 提供则整体替换 mediaPositions / volume 提供且 [0,1] 有限则置 mediaVolume；
   *  两字段皆缺/皆非法原样返回不落盘；返回更新后的 PrefsData。受控例外：本迭代唯一新增频道，
   *  C75「受控登记」先例——渲染层媒体位置/音量记忆写路径，prefs 写权限仍归 PrefsService 独占） */
  PrefsSetMediaState: 'prefs:setMediaState',
  /** 设置视图态（0.18.0 批 2 C85/C84，batch2 设计 §1.2/§7.1；批 2 唯一新增频道；0.20.0 批 4
   *  C99 split 子载荷扩展——§2.4 零新频道；载荷 PrefsViewStatePayload 部分合并——
   *  viewMode/dbSubView/split 省略 = 保持，非法值字段级回落 list/table + split enabled false/
   *  ratio 0.5；全字段皆缺原样返回不落盘；返回更新后的 PrefsData。主进程 ipc-handlers 委托
   *  prefs-service.setViewState(payload) 部分合并落盘；prefs 写权限仍归 PrefsService 独占） */
  PrefsSetViewState: 'prefs:setViewState',
  /** 设置智能文件夹（expert-team-25 it3 v0.33.0——探针门控降级执行 OQ-25-01 落册；受控新
   *  频道（PrefsSetViewState/PrefsSetMediaState 先例族登记口径）；载荷 PrefsSetSmartFoldersPayload
   *  全量替换语义（服务端 normalizeSmartFolders 宽松 normalize）；返回更新后的 PrefsData；
   *  prefs 写权限仍归 PrefsService 独占） */
  PrefsSetSmartFolders: 'prefs:setSmartFolders',
  // ---- 本地版本历史（0.10.0 批次 3 C05）----
  /** 快照列表（载荷 HistoryNotePayload；返回 HistoryEntry[] 倒序新→旧；目录缺失/损坏 → 空列表） */
  HistoryList: 'history:list',
  /** 快照正文读取（载荷 HistoryReadPayload；返回 { body }；缺失/损坏 → NOT_FOUND 中文） */
  HistoryRead: 'history:read',
  /** 手动快照（载荷 HistoryCreatePayload；恒写不去重；返回 HistoryEntry） */
  HistoryCreate: 'history:create',
  /** 还原到指定版本（载荷 HistoryRestorePayload；安全快照 + 正常保存链；返回 Note；冲突 CONFLICT 中文透传） */
  HistoryRestore: 'history:restore',
  // ---- 笔记模板（0.10.0 批次 3 C04）----
  /** 自定义模板列表（无参；返回 TemplateEntry[]——list 携带 body，UNCLEAR-4） */
  TemplateList: 'template:list',
  /** 创建模板（载荷 TemplateCreatePayload；同名未确认覆盖 → CONFLICT 信封中文） */
  TemplateCreate: 'template:create',
  // ---- 一键全库备份（0.11.0 批次 4 C06）----
  /** 发起备份（载荷 BackupDirPayload；返回枚举总数；进度与终态经 backup:progress 推送；占用中 ValidationError 中文） */
  BackupStart: 'backup:start',
  /** 取消进行中的备份/还原任务（单任务锁幂等；终态经 backup:progress 推送表达） */
  BackupCancel: 'backup:cancel',
  /** main → renderer 推送：备份/还原进度（载荷为 BackupProgressEvent，逐条推送，终态附 result） */
  BackupProgress: 'backup:progress',
  /** 还原预览（载荷 BackupDirPayload；manifest 门禁 + 统计；返回 RestorePreview） */
  BackupRestorePreview: 'backup:restorePreview',
  /** 发起还原（载荷 BackupDirPayload；返回总数，终态经 backup:progress 推送；占用中拒绝） */
  BackupRestore: 'backup:restore',
  // ---- 导入生态（0.11.0 批次 4 C10）----
  /** 扫描导入源（载荷 ImportScanPayload；返回 ImportScanResult 预览统计——文件夹导入一律经此确认） */
  ImportScan: 'import:scan',
  /** 发起导入（载荷 ImportRunPayload；dir/file 二选一校验；返回总数，终态经 import:progress 推送） */
  ImportRun: 'import:run',
  /** 取消进行中的导入任务（幂等；终态经 import:progress 推送表达） */
  ImportCancel: 'import:cancel',
  /** main → renderer 推送：导入进度（载荷为 ImportProgressEvent，逐条推送，终态附 result） */
  ImportProgress: 'import:progress',
  /** 选择单个 Markdown 文件（openFile + .md/.markdown 过滤；取消返回 null——media:pickVideo 先例形态） */
  ImportPickFile: 'import:pickFile',
  // ---- 单篇 HTML 导出（0.11.0 批次 4 C11）----
  /** 导出当前笔记为自包含 HTML（载荷 ExportHtmlPayload；主进程命名规划 + SafeFs 原子写；返回 { fileName }） */
  ExportHtml: 'export:html',
  // ---- 单篇 PDF 导出（0.14.0 批次 3 C60）----
  /** 导出当前笔记为 PDF（载荷 NoteExportPdfPayload；主进程 pdf-export 模块隐藏窗口 printToPDF +
   *  保存对话框；取消 → null 静默；busy 占用 ValidationError 中文；失败 CoreError 中文） */
  NoteExportPdf: 'note:exportPdf',
  // ---- AI 问答（0.19.0 批 3 C95——ai 域三枚；ADR-004 主进程代理面强制 + system-design §2.3
  //      受控登记：84→87 之 ai 三枚，ai:stream = 第 8 条推送频道（架构 §1.4 既有 7 条 +1；
  //      batch1-contract-guards 推送频道钉随批同步 7→8 受控更新①）----
  /** AI 提问受理（invoke；载荷 AiAskPayload——requestId 渲染层 crypto.randomUUID 关联面；
   *  校验闸：ai 段已启用且端点配置齐备 + question 非空/上限 → 否则 VALIDATION 引导态数据面；
   *  受理信封 IpcResult<{requestId}>；受理后主进程启动检索 + fetch 流，内容经 ai:stream 推送） */
  AiAsk: 'ai:ask',
  /** AI 流中止（invoke；载荷 AiCancelPayload——AbortController.abort() + 在途 Map 清理；
   *  幂等：重复 cancel no-op；EARS「可取消」频道面） */
  AiCancel: 'ai:cancel',
  /** main → renderer 推送：AI 流式 chunk（载荷 AiStreamEvent——sources 流首一次性/delta 增量/
   *  done 终态/error 五分类面；preload onAiStream 订阅白名单 + handlers broadcastAiStream
   *  发送路线 bulk:progress 先例——PUSH_CHANNELS 硬编码集合零触碰 ipc-contract 零编辑判定） */
  AiStream: 'ai:stream',
  // ---- 网页剪藏（0.19.0 批 3 C109——clip 域两 invoke；system-design §4.3/§7.1 受控登记：
  //      87→89；零推送频道——clip:progress = 批 3+ 议题升级路径登记，首版 invoke + 对话框
  //      忙碌态承载 §4.6）----
  /** 网页剪藏抓取（invoke；载荷 ClipFetchPayload——用户显式触发对外网络行为 §10 数据边界①；
   *  URL 校验 scheme 白名单 http/https + fetch 限长限时（FETCH_MAX_BYTES/FETCH_TIMEOUT_MS 复用）
   *  + 元数据提取 link-fetcher 词族；正文提取失败 → 降级 ok 信封 degraded 字段非错误——
   *  bodyHtml 原始 HTML 提取在渲染层 §4.4 两层分离） */
  ClipFetch: 'clip:fetch',
  /** 网页剪藏保存（invoke；载荷 ClipSavePayload → IpcResult<Note>——§4.5 写序编排：
   *  create（meta.url 既有键复用零 front-matter 新键）→ 媒体本地化（media-service 直调
   *  §7.3 选型）→ body 重写 update（mtime 乐观锁）；失败保内容 URL/元数据必落——
   *  降级空 body 推断面 link 型 C02 元数据笔记创建必成功） */
  ClipSave: 'clip:save',
  // ---- 闪卡与间隔重复（0.20.0 批 4 iter-4 C105——srs 域两 invoke；system-design §4.6/§7.1
  //      受控登记：89→91 批 4 增量前二枚（note:encrypt/note:decrypt = iter-5 C106 面登记）；
  //      零推送频道——队列拉取/评分保存请求-应答面，§0.1 推送零新增声明兑现）----
  /** 今日复习队列（invoke；in: { limit?: number } 内联载荷零命名类型——srs:due 无入参提案
   *  零载荷类型登记（batch4-contract-guards it5 口径）；out: IpcResult<SrsDueResult>——due
   *  呈现卡面 + total 全量到期数截断前口径（C76 截断披露先例语义）+ generatedAt；队列面 =
   *  仅活跃笔记（§4.2 回收站零入队裁定）；limit 越界 VALIDATION；SrsService 只读面 §4.4） */
  SrsDue: 'srs:due',
  /** 三档评分保存（invoke；载荷 SrsGradePayload——cardId + again/hard/good 三档；out:
   *  IpcResult<SrsGradeResult>——评分后 scheduleCard 排期面 + dueRemaining 状态栏披露；
   *  cardId 不存在 NotFoundError 中文信封族；grade 值域 VALIDATION；SM-2 简化调度
   *  shared/srs scheduleCard 同源——写面 main 独占 §4.4，MCP 侧 grade 零暴露 §4.7） */
  SrsGrade: 'srs:grade',
  /** 渲染层错误上报（expert-team-27 it3 v0.39.0 CR-05——kb 域 KbChanged 同族；渲染面
   *  window.onerror/unhandledrejection/ErrorBoundary componentDidCatch 三捕获面 → 主进程
   *  app-logger 日志落盘 userData/logs/；fire-and-forget 语义——渲染层包装零抛错，上报失败
   *  不回流异常；受控新频道登记（batch3/batch4 频道总数钉 95→97 同轮同步） */
  ReportError: 'kb:reportError',
  /** 更新检查（expert-team-27 it3 v0.39.0 CR-03——update 域首枚；GitHub Releases latest API
   *  比对（KB_RELEASES_API_URL 单一来源）；仅用户手动触发零后台轮询（本地优先叙事）；
   *  三态结果 available/up-to-date/failed——failed 优雅降级仍携下载页引导面（决策 #2 在册） */
  UpdateCheck: 'update:check'
} as const;

/** IPC 错误码（设计约定：CONFLICT= mtime 不一致 / INVALID_PATH / NOT_FOUND，另含校验与内部错误） */
export type IpcErrorCode = 'CONFLICT' | 'INVALID_PATH' | 'NOT_FOUND' | 'VALIDATION' | 'INTERNAL';

export interface IpcError {
  code: IpcErrorCode;
  message: string;
}

/** IPC 统一响应信封 */
export type IpcResult<T> = { ok: true; data: T } | { ok: false; error: IpcError };

// ---- 各频道载荷类型 ----

/** note:read 响应：笔记 + 文件 mtime（渲染层编辑提交时用作乐观锁基准） */
export interface NoteReadResult {
  note: Note;
  mtimeMs: number;
  /** 自动摘要（0.17.0 批次 1 C92 §5.3——迭代 5 运行时接线：详情路径携带，读侧 mtime 兜底
   *  比对后产出（system-design §5.2 双保险②——命中且 mtime 一致直携；失配同步单篇重算写回；
   *  缺失 null = 首算窗口期常态，渲染层按 §5.3 优先表回落）；null/缺失 = 无摘要；
   *  只增可选字段缺省零回归；batch1-contract-guards 用例②钉死类型面） */
  autoSummary?: AutoSummaryEntry | null;
}

/** 自动摘要载荷条目（0.17.0 批次 1 C92 §5.3——迭代 5 运行时接线：text 空串 = 降级标记条目
 *  （有效缓存非错误——避免降级笔记每启动重复检测）；generatedAt 供「自动生成」标注悬浮态；
 *  SummaryService/Scheduler 消费面（core/summary-service.ts + main/summary-scheduler.ts）） */
export interface AutoSummaryEntry {
  text: string;
  generatedAt: string;
}

/** note:list 响应载荷（0.17.0 批次 1 C92 §5.3——迭代 5 运行时接线完成：KbApi.noteList 形状
 *  Note[] → NoteListPayload 已切换；渲染层 api/kb.ts 拆包（notes 回既有 Note[] 消费面零改动，
 *  autoSummaries/summaryGen 经 lib/summary-state 模块级信号源达组件——store.ts 零触碰纪律，
 *  C83/C88 组件本地瞬态先例同族）；batch1-contract-guards 用例②钉死类型面） */
export interface NoteListPayload {
  notes: Note[];
  /** key = noteId；仅携带有效缓存条目（失效/缺失不带——渲染层回落链见 §5.3 优先表） */
  autoSummaries?: Record<string, AutoSummaryEntry>;
  /** 首算进度：缺省/null = 无任务；渲染层状态栏指示位 + 刷新泵消费（§5.4 进度泵口径） */
  summaryGen?: { done: number; total: number } | null;
}

/** note:update 载荷：patch 为完整 Note 形态（渲染层先合并再提交），baseMtimeMs 用于乐观锁 */
export interface NoteUpdatePayload {
  id: string;
  patch: Note;
  baseMtimeMs: number;
}

/** note:list 过滤条件 */
export interface NoteListFilter {
  type?: NoteType;
  tag?: string;
}

/** media:saveImage 载荷：图片二进制经结构化克隆传入 */
export interface SaveImagePayload {
  /** 归属笔记的相对路径（notes/<id>.md），用于媒体文件命名 */
  noteRel: string;
  data: Uint8Array;
  /** 可选扩展名（如 png/jpeg）；省略时按文件头魔数探测 */
  ext?: string;
}

/** media:saveVideoCopy 载荷 */
export interface SaveVideoCopyPayload {
  srcPath: string;
  noteRel: string;
}

/** media:saveMediaBytes 载荷（0.14.0 批次 3 C59，D4 定夺；fileName = 拖入文件原名——扩展名
 *  判定唯一来源；data 结构化克隆 saveImage 先例 §1.1-⑲；kind 分派视频/音频落盘函数） */
export interface MediaSaveMediaBytesPayload {
  /** 归属笔记的相对路径（notes/<id>.md），用于媒体文件命名 */
  noteRel: string;
  /** 媒体类别（分派 saveVideoBytes / saveAudioBytes） */
  kind: 'video' | 'audio';
  /** 拖入文件原名（扩展名白名单校验来源——大小写不敏感） */
  fileName: string;
  /** 文件字节（渲染层 200MB 护栏前置——UNCLEAR-8 交互护栏非安全边界） */
  data: Uint8Array;
}

/** video:downloadCopy 载荷：下载链接视频并复制入库，返回媒体相对路径 */
export interface VideoDownloadCopyPayload {
  /** 视频页面/资源链接 */
  url: string;
  /** 归属笔记的相对路径（notes/<id>.md），用于媒体文件命名 */
  noteRel: string;
}

/** link:save 载荷 */
export interface SaveLinkPayload {
  url: string;
  meta: Partial<FrontMatter>;
}

/** 思源配置补丁：token 省略=保持、空串=清除（设计 1.14）；thresholds/connection 按字段合并 */
export interface SiyuanConfigPatch extends Partial<Omit<SiyuanConfig, 'thresholds' | 'connection'>> {
  thresholds?: Partial<SiyuanThresholds>;
  connection?: Partial<SiyuanConnectionState>;
}

/** config:set 增量补丁 */
export interface ConfigPatch {
  kbRoot?: string;
  mediaLayout?: MediaLayout;
  mcp?: Partial<McpConfig>;
  /** 思源配置补丁；渲染层拿不到真实 Token（省略=保持，空串=清除） */
  siyuan?: SiyuanConfigPatch;
  /** 全局快捷键补丁（0.8.0 C23；按字段合并，未提供沿用当前值） */
  shortcuts?: Partial<ShortcutsConfig>;
  /** 阅读排版补丁（0.9.0 批次 2 C19；按字段合并，未提供沿用当前值） */
  reading?: Partial<ReadingConfig>;
  /** 主题补丁（0.9.0 批次 2 C14；按字段合并，未提供沿用当前值） */
  theme?: Partial<ThemeConfig>;
  /** 列表排序补丁（0.12.0 批次 5-1 C33；按字段合并，未提供沿用当前值） */
  list?: Partial<ListConfig>;
  /** 模板配置补丁（0.16.0 批次 5 T06 C80；按字段合并，未提供沿用当前值；
   *  window 段不入补丁——主进程专属段 D4①） */
  templates?: Partial<TemplatesConfig>;
  /** 定时备份配置补丁（0.17.0 批次 1 C91；按字段合并，未提供沿用当前值——templates 段同款语义；
   *  保存期校验闸 validateBackupPatch：值域 + dir 绝对路径库外 + enabled=true 组合完备（system-design §2.1） */
  backup?: Partial<BackupScheduleConfig>;
  /** AI 问答配置补丁（0.19.0 批 3 C95；siyuan/backup 段先例同构按字段合并，未提供沿用当前值；
   *  保存期校验闸 validateAiPatch：baseUrl http/https URL 校验（危险协议阻断——坑 #8 纪律族）+
   *  enabled 布尔 + model 形态 + apiKey 形态（空串=清除语义合法）；apiKey = IPC 传输面字段
   *  （省略=保持、空串=清除——思源 Token 同族语义 ipc.ts SiyuanConfigPatch 先例）：main 侧
   *  safeStorage 加密落专档，mergeConfigPatch 剥离不落 config.json（OQ4/safeStorage 终裁） */
  ai?: Partial<AiConfig>;
}

// ---- 思源同步频道载荷 ----

/** siyuan:start 载荷 */
export interface SiyuanStartPayload {
  direction: SiyuanSyncDirection;
  mode: SiyuanSyncMode;
  /** 拉取方向勾选的笔记本 ID（push 方向忽略；未勾选任何笔记本时「开始拉取」不可用，P0-15） */
  notebookIds?: string[];
}

/** siyuan:confirm 的删除决定（按钮语义与设计 1.7 一致）：
 *  confirm=确认同步（未达批量阈值时连同删除执行；达到阈值时按不删除处理）
 *  skip-deletes=不删除，其余继续
 *  proceed-with-delete=仍然删除（仅达到批量阈值时出现） */
export type SiyuanConfirmDecision = 'confirm' | 'skip-deletes' | 'proceed-with-delete';

/** siyuan:confirm 载荷 */
export interface SiyuanConfirmPayload {
  runId: string;
  decision: SiyuanConfirmDecision;
  /** 冲突取舍：local=以本地为准；siyuan=以思源为准（一次选择作用于本次全部冲突篇，P0-11） */
  conflictChoice?: 'local' | 'siyuan';
  /** 含不完整内容的笔记是否仍然覆盖（S8，默认不覆盖） */
  overwriteLossy?: boolean;
  /** 命中 target-unconfirmed 时必填的去向笔记本；缺失返回校验错误「请选择去向笔记本」 */
  targetNotebookId?: string;
  /** 命中 inbound-refs 时必须为 true（「继续覆盖」），否则请求被拒绝并停留在 waiting-confirm（S11） */
  overwriteWithRefs?: boolean;
}

/** siyuan:cancel 载荷 */
export interface SiyuanCancelPayload {
  runId: string;
}

/** siyuan:getAssociations 载荷 */
export interface SiyuanGetAssociationsPayload {
  ids: string[];
}

/** storage:cleanOrphanMedia 响应：移入回收站的孤儿媒体数量 */
export interface CleanOrphanResult {
  moved: number;
}

// ---- 批量操作频道载荷（0.7.0）----

/** bulk:start 载荷 */
export interface BulkStartPayload {
  operation: BulkOperation;
  /** 笔记 id 列表（非空；渲染层传「选中 ∩ 当前视图可见」交集） */
  ids: string[];
  /** 仅打标：标签列表（清洗后至少一个） */
  tags?: string[];
  /** 仅打标：add=并集 / remove=差集 */
  tagMode?: BulkTagMode;
  /** 仅导出：导出目录（绝对路径，非空） */
  dir?: string;
  /** 仅导出：包含关联媒体（省略时默认 true） */
  includeMedia?: boolean;
}

/** bulk:cancel 载荷 */
export interface BulkCancelPayload {
  runId: string;
}

/** bulk:reveal 载荷（导出后「打开目录」，P1-02） */
export interface BulkRevealPayload {
  dir: string;
}

/** bulk:start 响应：校验通过立即返回（执行异步进行，结果经 bulk:progress 终态推送送达） */
export interface BulkStartResult {
  runId: string;
  total: number;
}

/**
 * bulk:undo 载荷（0.10.0 批次 3 C27）。
 * trash 口径：ids = 成功移入回收站的笔记 id（撤销 = 移回活跃区，回收站语义唯一事实源，OQ8）；
 * tag 口径：snapshots 为还原的唯一依据（任务前 bulk 快照逐篇经 HistoryService.restore 还原，
 * 内含安全快照 + mtime 乐观锁）；ids 供确认文案条数与展示。
 */
export interface BulkUndoPayload {
  operation: 'trash' | 'tag';
  ids: string[];
  snapshots: Array<{ id: string; file: string }>;
}

/** dialog:chooseDir 可选选项（0.7.0 扩展；缺省时行为与现状完全一致） */
export interface DialogChooseDirOptions {
  /** 对话框标题（缺省为「选择知识库根目录」） */
  title?: string;
  /** 默认目录 */
  defaultPath?: string;
}

/** prefs:togglePin / prefs:recordRecent 共用载荷（0.8.0 C25；id 须为 UUID 形态，否则 VALIDATION 错误） */
export interface PrefsIdPayload {
  id: string;
}

/** prefs:setTagColor 载荷（0.13.0 批次 5-2 C46；tag trim 后空 → VALIDATION；
 *  colorKey null/空串 = 清除该标签颜色，非空须 ∈ TAG_COLOR_KEYS 否则 VALIDATION） */
export interface PrefsTagColorPayload {
  tag: string;
  colorKey: string | null;
}

/** prefs:setNoteColor 载荷（0.35.0 expert-team-25 it5；PrefsTagColorPayload 镜像——id trim 后空 →
 *  ValidationError「笔记 id 不能为空」；color null/空串 = 清除该笔记颜色，非空须 ∈ TAG_COLOR_KEYS 否则 VALIDATION） */
export interface PrefsSetNoteColorPayload {
  id: string;
  color: string | null;
}

/** note:rewriteRefs 载荷（0.13.0 批次 5-2 C43；ids = 引用旧标题的笔记 id 清单（渲染层检测产出，
 *  含被改名笔记自身）；oldTitle/newTitle trim 后空或相同 → ValidationError；busy 占用 → ValidationError 中文） */
export interface RenameRefsPayload {
  ids: string[];
  oldTitle: string;
  newTitle: string;
}

/** prefs:recordQuery 载荷（0.13.0 批次 5-2 C47；一频道两态——query 记录（trim 空不写入）/
 *  clear=true 清除历史；可选字段向后兼容惯例——siyuan Token「省略=保持」同款语义族，UNCLEAR-14） */
export interface PrefsQueryPayload {
  query?: string;
  clear?: boolean;
}

/** prefs:removeQuery 载荷（0.14.0 批次 3 C61；query trim 后与历史项大小写敏感比对——
 *  trim 空或不存在项原样返回不落盘（零 IO）；命中剔除落盘） */
export interface PrefsRemoveQueryPayload {
  query: string;
}

/** prefs:setLock 载荷（0.14.0 批次 3 C55；id 须为 UUID 形态否则 VALIDATION 中文——togglePin 先例；
 *  locked=true 且不在列 → push / false 且在列 → 剔除；幂等（重复锁定/解锁 no-op 仍落盘一致）） */
export interface PrefsSetLockPayload {
  id: string;
  locked: boolean;
}

/** prefs:setMediaState 载荷（iter50-post5 媒体播放增强；部分合并语义——省略字段 = 保持当前值，
 *  siyuan Token「省略=保持」同款语义族）：positions 提供 → 整体替换 mediaPositions（服务端
 *  normalize 剔脏：键非空字符串/值有限非负）；volume 提供且 [0,1] 有限数 → 置 mediaVolume
 *  （越界/非数值静默忽略该字段——宽松写入 setLastBackupAt 同口径）；两字段皆缺/皆非法 →
 *  原样返回不落盘（零 IO，removeQuery trim 空同款防御）。无 VALIDATION 面——媒体状态为
 *  best-effort 本地记忆，写失败渲染层静默 catch 不打扰主流程。 */
export interface PrefsSetMediaStatePayload {
  positions?: Record<string, number>;
  volume?: number;
}

/** prefs:setViewState 载荷（0.18.0 批 2 C85/C84，batch2 设计 §1.2/§7.1；部分合并语义——省略字段 =
 *  保持当前值，PrefsSetMediaStatePayload 先例同口径；0.20.0 批 4 C99 split 子载荷扩展——批 4
 *  system-design §2.4「setViewState 频道扩展（零新频道）」spec §5 L101「分屏布局（字段级
 *  normalize）」原文兑现）：viewMode 提供 → 置视图模式（list/calendar/database）/ dbSubView
 *  提供 → 置数据库子视图（table/board）/ split 提供 → 置分屏布局（enabled/ratio 子字段级部分
 *  合并——省略 = 保持现值）；非法值服务端字段级回落 list/table + split enabled false/ratio 0.5
 *  （宽松静默零 VALIDATION 面——setMediaState 同款纪律；ratio 有限数 clamp [0.2,0.8]——§2.3
 *  分隔条拖拽界）；全字段皆缺原样返回不落盘（零 IO）。
 *  无 VALIDATION 面——视图态为本地 best-effort 记忆，写失败渲染层静默 catch 不打扰主流程。 */
export interface PrefsViewStatePayload {
  viewMode?: ListViewMode;
  dbSubView?: DbSubView;
  /** 分屏布局（0.20.0 批 4 C99——§2.4 键设计：enabled 缺省 false = 现状单 pane 零回归；
   *  ratio 缺省/非法 0.5、clamp [0.2,0.8]；服务端字段级 normalize C46 宽容口径） */
  split?: { enabled?: boolean; ratio?: number };
}

/** prefs:setSmartFolders 载荷（expert-team-25 it3——全量替换语义；服务端 normalizeSmartFolders
 *  宽松 normalize：非数组回落 []/非法项剔除/name trim/type 域外 null——C46 宽容口径同族） */
export interface PrefsSetSmartFoldersPayload {
  folders: SmartFolder[];
}

// ---- 本地版本历史频道载荷（0.10.0 批次 3 C05）----

/** history:list 载荷（noteId 非 UUID 形态 → VALIDATION 错误） */
export interface HistoryNotePayload {
  noteId: string;
}

/** history:read / history:restore 载荷（file 含路径分隔符或 `..` → VALIDATION 错误，主进程侧防目录穿越） */
export interface HistoryReadPayload {
  noteId: string;
  /** 快照文件名（<yyyyMMdd-HHmmss-SSS>__<source>.md 严格形态） */
  file: string;
}

/** history:create 载荷（source 可选，缺省 manual；恒写不去重） */
export interface HistoryCreatePayload {
  noteId: string;
  source?: HistorySource;
}

/** history:restore 载荷（同 HistoryReadPayload 结构；独立类型名保持频道语义清晰） */
export type HistoryRestorePayload = HistoryReadPayload;

// ---- 笔记模板频道载荷（0.10.0 批次 3 C04）----

/** 模板条目（template:list / template:create 响应；list 携带 body——UNCLEAR-4 避免第三频道） */
export interface TemplateEntry {
  /** 模板名（清洗后，不含 .md 扩展名） */
  name: string;
  /** 正文字节数 */
  bytes: number;
  /** 模板正文（含 {{date}}/{{time}}/{{title}}/{{cursor}} 占位符原文） */
  body: string;
}

/** template:create 载荷（name 由主进程清洗；同名且 overwrite !== true → CONFLICT 信封） */
export interface TemplateCreatePayload {
  name: string;
  content: string;
  /** 同名覆盖确认（渲染层 window.confirm 后以 true 重试——唯一潜在破坏点有确认兜底） */
  overwrite?: boolean;
}

// ---- 一键全库备份频道载荷（0.11.0 批次 4 C06）----

/** backup:start / backup:restore / backup:restorePreview 共用载荷（dir = 系统对话框选定的绝对路径，非空） */
export interface BackupDirPayload {
  dir: string;
}

/** backup:start / backup:restore 响应：枚举总数（立即返回口径见频道注释；进度与终态经 backup:progress 推送送达） */
export interface BackupRunTotal {
  total: number;
}

// ---- 导入生态频道载荷（0.11.0 批次 4 C10）----

/** import:scan 载荷（dir = 系统对话框选定的文件夹绝对路径，非空） */
export interface ImportScanPayload {
  dir: string;
}

/** import:run 载荷（dir 与 file 二选一：文件夹导入 / 单文件直接执行——校验失败 VALIDATION 中文） */
export interface ImportRunPayload {
  /** 导入文件夹（递归枚举 .md；一律经 import:scan 预览确认后发起） */
  dir?: string;
  /** 单个 Markdown 文件绝对路径（无预览直接执行） */
  file?: string;
}

/** import:run 响应：枚举总数（进度与终态经 import:progress 推送送达） */
export interface ImportRunTotal {
  total: number;
}

// ---- 单篇 HTML 导出频道载荷（0.11.0 批次 4 C11）----

/** export:html 载荷（渲染层组装的完整自包含 HTML 文档；主进程命名规划 + 原子写落盘） */
export interface ExportHtmlPayload {
  /** 导出目录（绝对路径，dialog:chooseDir 选定 + exportLastDir 会话记忆） */
  dir: string;
  /** 笔记 id（命名回退基准：标题清洗为空时用） */
  noteId: string;
  /** 笔记标题（sanitizeFileStem 清洗为文件名主干） */
  title: string;
  /** 完整自包含 HTML 文档字符串（内嵌浅色样式表，零外链） */
  html: string;
}

/** export:html 响应：落盘文件名（同名序号惯例由 uniqueFileName 保证） */
export interface ExportHtmlResult {
  fileName: string;
}

// ---- 单篇 PDF 导出频道载荷（0.14.0 批次 3 C60）----

/** note:exportPdf 载荷（渲染层 assembleExportHtml 装配产物；命名职责留主进程——
 *  lastDir = store.exportLastDir 会话记忆同族传入，showSaveDialog defaultPath 消费；
 *  渲染层无目录扫描能力——偏差登记 §5-4：PRD「html + suggestedName」调整为本形态） */
export interface NoteExportPdfPayload {
  /** 笔记标题（ExportNaming.sanitizeFileStem 清洗为文件名主干） */
  title: string;
  /** 笔记 id（命名回退基准：标题清洗为空时用） */
  noteId: string;
  /** 完整自包含 HTML 文档字符串（buildExportHtml 产物——图片 data URI 内嵌零外链） */
  html: string;
  /** 导出目录（会话记忆；缺省回退 app.getPath('home')） */
  lastDir?: string;
  /** 目录写入分支（0.15.0 批次 4 C69 只增——一频道两态：dir 有值 = 主进程 exportPdfToDir
   *  直接落盘（批量 PDF，无保存对话框）；缺省 = 保存对话框分支（现状零回归）。
   *  recordQuery {query?, clear?} 两态先例同款——零新增 IPC 频道（preload 白名单零改动） */
  dir?: string;
}

/** window:closeResponse 应答载荷（0.16.0 批次 5 T08 C75——renderer → main 退出放行裁决） */
export interface WindowCloseResponsePayload {
  /** true = 放行退出（isQuitting 重入 close 放行）；false = 保持窗口（首段脏路径/取消/保存失败） */
  allow: boolean;
}

/** note:exportPdf 响应：落盘文件名（null = 用户取消保存对话框——静默信封语义在 KbApi 注释） */
export interface NoteExportPdfResult {
  fileName: string;
}

// ---- 标签治理频道载荷（0.12.0 批次 5-1 C40）----

/** tag:rename / tag:merge 共用载荷（source/target trim 后空或相同 → ValidationError 中文；
 *  渲染层对话框校验前置 + core 防御双层） */
export interface TagGovernPayload {
  source: string;
  target: string;
}

// ---- AI 问答频道载荷（0.19.0 批 3 C95——system-design §2.3 受控登记；ai 域三频道共用）----

/** ai:ask 载荷（提问受理——C95 会话提问 mode='chat'；mode='selection' 选区处理 = C96 iter-3
 *  复用面预登记（零新频道裁定——契约面归架构师 §5「in: 消息+上下文选择」口径内）） */
export interface AiAskPayload {
  /** 请求关联 id（渲染层 crypto.randomUUID 生成——main 在途 Map 关联/重复防御面） */
  requestId: string;
  /** 问题文本（受理闸非空 + AI_MAX_QUESTION_CHARS 上限——超限 VALIDATION 前置披露） */
  question: string;
  /** 提问模式（chat=会话问答 C95 / selection=选区处理 C96——同频道族复用） */
  mode: 'chat' | 'selection';
  /** 显式上下文笔记 id 清单（全文面——用户选中内容字面兑现 system-design §2.4 发送面
   *  最小化裁定；C95 chat 面不携——面板上下文选择面为设计师面入口扩展） */
  noteIds?: string[];
  /** 选区文本（mode='selection' 非空校验——C96 面） */
  selectionText?: string;
  /** 选区动作类型（C96 面：摘要/扩写/翻译/自定义指令） */
  actionType?: 'summarize' | 'expand' | 'translate' | 'custom';
  /** 自定义指令（actionType='custom' 随携——C96 面） */
  instruction?: string;
}

/** ai:cancel 载荷（中止流——幂等：重复 cancel no-op） */
export interface AiCancelPayload {
  requestId: string;
}

/** 来源引用（流首一次性推送——渲染层来源卡即显；点击定位 locateIntent 复用数据面。
 *  snippet 可选 = 命中片段微行展示面 DESIGN §2.2（±60 字符——发送面最小化 snippet 级，
 *  非全文；显式选中笔记无片段 → 微行缺席诚实退化） */
export interface AiSourceRef {
  id: string;
  title: string;
  snippet?: string;
}

/** ai:stream 推送事件（第 8 条推送频道——流式 chunk 载荷：sources 流首一次性/delta 增量/
 *  done 终态/error 分类面；渲染层按 requestId 路由（多路复用——C95 面板 + C96 选区并行面）） */
export interface AiStreamEvent {
  requestId: string;
  /** 来源清单（流首一次性——检索命中 + 显式选中笔记清单；空数组 = 「未检索到库内来源」
   *  明示数据面（formatAiCitations hint 文案承载——EARS 逐字） */
  sources?: AiSourceRef[];
  /** 增量文本（delta 累积——流式渲染渐进呈现；OpenAI 兼容 choices[0].delta.content 提取面） */
  delta?: string;
  /** 终态标记（done=true——[DONE] 哨兵/流自然结束 graceful 收尾） */
  done?: boolean;
  /** 错误面（AiErrorKind 五分类——aborted = 用户动作非错误取消语义；message 中文明细
   *  （状态码披露等——渲染层三分类语汇映射 + unknown 兜底 message 承载） */
  error?: { kind: AiErrorKind; message: string };
}

// ---- 网页剪藏频道载荷（0.19.0 批 3 C109——system-design §4.3 表 verbatim 受控登记；
//      clip 域两频道；载荷口径 = 设计表逐字，任务书 §2 类型面 ClipFetchPayload/ClipSavePayload/ClipFetchResult）----

/** clip:fetch 载荷（用户显式触发抓取——URL 用户显式键入/粘贴，零自动抓取零外部投喂
 *  §4.2 数据来源边界：MCP 投喂/系统剪贴板/本地文件 = 零或批 3+ 议题） */
export interface ClipFetchPayload {
  /** 目标网页地址（scheme 白名单 http/https 主进程校验——危险协议阻断坑 #8 族；
   *  私网地址不拦截——单人本地工具语义 link-fetcher 现状同族诚实登记） */
  url: string;
}

/** clip:fetch 结果（ok 信封降级面——抓取失败/正文不可用零抛错：degraded=true +
 *  degradeReason 中文原因（渲染层「抓取失败：{原因中文}」错误态/降级卡判别数据面）；
 *  title 空 = 元数据零收获（抓取失败面），非空 = 元数据保留（降级卡面——hostname 兜底） */
export interface ClipFetchResult {
  /** 来源链接（URL 构造归一后——笔记 meta.url 同源） */
  sourceUrl: string;
  /** 页面标题（extractTitle ?? og 词族 ?? hostname——link-fetcher 词族复用） */
  title: string;
  /** favicon（link[rel*=icon] 优先回退站点根 /favicon.ico——既有键有则携带 §4.5） */
  favicon?: string;
  /** 原始 HTML（FETCH_MAX_BYTES 限长后全文——提取在渲染层 §4.4：DOMParser 遍历 + 序列化） */
  bodyHtml?: string;
  /** 降级标记（抓取失败/非 HTML/空正文面——C02 元数据行为基线；缺省 = 正常在位） */
  degraded?: boolean;
  /** 降级原因（中文——HTTP 状态码/超时/网络/非 HTML/空正文词族） */
  degradeReason?: string;
}

/** clip:save 载荷（落笔记编排 §4.5——零 degraded 键：空 bodyMarkdown = 提取失败降级面
 *  推断（link 型 C02 元数据笔记——buildClipNote 契约）；degradedImages = 渲染层提取期
 *  预标记面（v1 零产出——契约完整性预留：预标记图跳过本地化保留远程计入披露计数） */
export interface ClipSavePayload {
  /** 来源链接（meta.url 既有键复用——零 front-matter 新键 OQ7 零触发） */
  sourceUrl: string;
  /** 笔记标题（页面标题可改——空 → URL 兜底词族 buildClipNote fallback） */
  title: string;
  /** favicon（既有键有则携带 §4.5——零自动打标 tags 零触达） */
  favicon?: string;
  /** 提取 Markdown 原文（渲染层序列化产物——字节级落笔记 body；远程图 URL 暂存待本地化） */
  bodyMarkdown: string;
  /** 提取期已标记降级图（渲染层预标记 URL 清单——跳过本地化远程保留） */
  degradedImages?: string[];
}

// ---- 闪卡频道载荷（0.20.0 批 4 iter-4 C105——system-design §4.6 表受控登记；SrsCardState/
//      SrsFile/SrsCardMark/SrsDueCard/SrsGrade 类型归 shared/srs.ts 模块本地面 §4.4/§7.2
//      ——本文件仅承载 srs 频道载荷面（RelatedItem 转出同族落位先例 :70-72））----

/** srs:grade 载荷（cardId = noteId#ordinal 组合约定 §4.2；grade 三档域 = SrsGrade 字面量联合
 *  类型编译期强制 + handler 运行时值域防御双层——§4.6 VALIDATION 面；D8 裁定 UI 文案
 *  忘记/模糊/掌握映射 = 渲染层承载，频道契约线名档权威） */
export interface SrsGradePayload {
  cardId: string;
  grade: SrsGrade;
}

/** srs:due 队列呈现卡面（§4.6 SrsDueCard 全形状——进度面 SrsDueCard（shared/srs.ts
 *  filterDueCards 输出）+ 呈现面两字段 join：noteTitle = listAll 标题面；questionExcerpt =
 *  正文 ```srs 围栏问题面前 120 字符解析（标记缺失 = null 宽容披露——加密笔记披露字段 =
 *  iter-5 C106 面登记 §4.7 边界文案同源）；ordinal 只增伴随（excerpt join 前提——§4.6 形状
 *  additive 增量零回归纪律） */
export interface SrsDueCardView extends SrsDueCard {
  noteTitle: string;
  questionExcerpt: string | null;
}

/** srs:due 响应（due = limit 截断队列；total = 全量到期数截断前口径——C76 截断披露先例语义；
 *  generatedAt = 生成时刻 ISO 8601） */
export interface SrsDueResult {
  due: SrsDueCardView[];
  total: number;
  generatedAt: string;
}

/** srs:grade 响应（评分后 scheduleCard 排期面回显 + dueRemaining = 评分后今日剩余队列数——
 *  状态栏披露面数据源 §4.5；cardId 回显请求面——stale 调和边缘诚实口径 ITERATION-NOTES 登记） */
export interface SrsGradeResult {
  cardId: string;
  nextDue: string;
  interval: number;
  repetitions: number;
  dueRemaining: number;
}

// ---- 可观测与更新检查频道载荷（expert-team-27 it3 v0.39.0 CR-05/CR-03——受控登记；
//      reportError fire-and-forget 信封 void；checkUpdate 三态结果 data 面承载——failed
//      为结果态非错误信封（优雅降级引导面在册，决策 #2））----

/** kb:reportError 载荷（渲染层错误上报——三捕获面 source 标识：window-error /
 *  unhandled-rejection / render-error-boundary；message 摘要 + stack 可选——主侧截断落盘） */
export interface ReportErrorPayload {
  /** 捕获面标识（渲染层错误来源分族） */
  source: string;
  /** 错误摘要（Error.message 或 String(reason)） */
  message: string;
  /** 堆栈（可选——主侧截断后落盘 userData/logs/） */
  stack?: string;
}

/** update:check 响应（三态结果面——downloadUrl 恒在位 = 引导面零缺位纪律；message 中文） */
export interface UpdateCheckResult {
  /** 三态：available = 有新版 / up-to-date = 已最新 / failed = 检查失败（优雅降级） */
  state: 'available' | 'up-to-date' | 'failed';
  /** 当前版本（app.getVersion 单一来源回显） */
  currentVersion: string;
  /** 最新版本 tag（failed/解析失败 null） */
  latestVersion: string | null;
  /** 下载页 URL（KB_RELEASES_PAGE_URL 同源——有新版引导下载；失败态仍给入口） */
  downloadUrl: string;
  /** 中文消息（三态文案——渲染层 about-section 近场呈现） */
  message: string;
}

// ---- 笔记加密频道载荷（0.20.0 批 4 iter-5 C106——system-design §5.5 表受控登记；note 域
//      两频道；ADR-007 密钥材料主进程会话内存纪律——passphrase 传输面即弃零渲染层密钥材料）----

/** note:encrypt 载荷（加密动作——明文笔记整文件 AES-256-GCM 密文 + 会话密钥注册；
 *  校验闸：noteId 非 UUID 形态 NotFoundError 族 / 已加密拒绝「笔记已加密——请先解密或经解密面
 *  处理」词族（密钥轮换 = batch 4+ 登记范围控制 §5.4）/ 口令空 VALIDATION；加密后本会话仍可
 *  读——会话密钥保留语义 §5.2；重启后锁定态诚实披露） */
export interface NoteEncryptPayload {
  noteId: string;
  /** 用户口令（一次性输入——scrypt 派生密钥材料 §5.2；IPC 传输面即弃；不可恢复性披露硬闸
   *  「密钥丢失将无法恢复此笔记」词族——加密确认动作设计师线定稿） */
  passphrase: string;
}

/** note:decrypt 载荷（解密/解锁动作——mode 缺省 'unlock'（默认）= 密钥校验 + 会话密钥注册 +
 *  文件保持密文；mode='decrypt' = 文件级解密落盘（原子写明文原始字节还原零内容丢失；会话
 *  密钥删除）；幂等面：unlock 密钥已在 = 成功 no-op；明文笔记拒绝「笔记未加密」词族
 *  VALIDATION §5.5） */
export interface NoteDecryptPayload {
  noteId: string;
  /** 用户口令（authTag 试验/解密派生材料——三分类错误披露 wrong-passphrase 词族「密钥不正确」） */
  passphrase: string;
  /** 动作模式（缺省 'unlock' 解锁面——正文经 note:read 重读透明解密可达；'decrypt' = 文件级
   *  解密落盘面「解密后笔记将以明文保存」确认文案） */
  mode?: 'unlock' | 'decrypt';
}

/** preload 暴露到 window.kb 的白名单 API（渲染层唯一入口） */
export interface KbApi {
  noteCreate(note: Note): Promise<IpcResult<Note>>;
  noteRead(id: string): Promise<IpcResult<NoteReadResult>>;
  noteUpdate(payload: NoteUpdatePayload): Promise<IpcResult<Note>>;
  noteDelete(id: string): Promise<IpcResult<void>>;
  /** 笔记列表（可按类型/标签过滤）（0.17.0 批次 1 C92 载荷扩展：Note[] → NoteListPayload——
   *  notes 清单 + autoSummaries 有效缓存条目 + summaryGen 首算进度；迭代 5 形状切换，
   *  system-design §5.3 契约落地；渲染层 api/kb.ts 拆包同步——旧形状 Note[] 兼容分支见该文件） */
  noteList(filter?: NoteListFilter): Promise<IpcResult<NoteListPayload>>;
  noteListByTag(tag: string): Promise<IpcResult<Note[]>>;
  /** 回收站笔记列表（软删除落点 .trash/） */
  noteListTrash(): Promise<IpcResult<Note[]>>;
  /** 回收站笔记还原（移回 notes/，同 id 活跃笔记存在时报校验错误） */
  noteRestore(id: string): Promise<IpcResult<Note>>;
  /** 重命名引用批量同步（0.13.0 批次 5-2 C43；返回 RenameRefsResult——成功/失败计数 + 逐条 issues 简体中文） */
  noteRewriteRefs(payload: RenameRefsPayload): Promise<IpcResult<RenameRefsResult>>;
  /** 在文件夹中显示笔记文件（0.13.0 批次 5-2 C52；主进程 shell.showItemInFolder，失败中文信封） */
  noteReveal(id: string): Promise<IpcResult<void>>;
  /** 复制笔记绝对路径到剪贴板（0.13.0 批次 5-2 C52；主进程 clipboard.writeText） */
  noteCopyPath(id: string): Promise<IpcResult<void>>;
  /** 相关笔记 top-N（0.17.0 批次 1 C88；只读零写入——shared/related-notes.ts 纯函数共现计算；
   *  笔记不存在 NotFoundError 中文信封；批 1 唯一新增频道 note:related 受控登记 §6） */
  noteRelated(noteId: string): Promise<IpcResult<RelatedItem[]>>;
  /** 笔记加密（0.20.0 批 4 iter-5 C106——note:encrypt invoke；明文笔记整文件 AES-256-GCM 密文
   *  + 会话密钥注册（加密后本会话仍可读）；已加密拒绝/口令空 VALIDATION 中文；受理信封
   *  IpcResult<{ noteId }>——NoteKeyDialog 施工轮承载 §5.5） */
  noteEncrypt(payload: NoteEncryptPayload): Promise<IpcResult<{ noteId: string }>>;
  /** 笔记解密/解锁（note:decrypt invoke；mode 缺省 unlock = 会话密钥注册文件保持密文 /
   *  decrypt = 文件级明文落盘 + 会话密钥删除；幂等面 unlock 密钥已在 no-op；解密失败三分类
   *  错误信封中文词族 §5.3） */
  noteDecrypt(payload: NoteDecryptPayload): Promise<IpcResult<{ noteId: string }>>;
  linkFetch(url: string): Promise<IpcResult<FetchMeta | null>>;
  linkSave(payload: SaveLinkPayload): Promise<IpcResult<Note>>;
  linkSaveManual(meta: FrontMatter): Promise<IpcResult<Note>>;
  tagList(): Promise<IpcResult<string[]>>;
  /** 标签重命名（0.12.0 批次 5-1 C40；target 已存在 → 自动转合并语义；占用中/空/同名 ValidationError 中文） */
  tagRename(payload: TagGovernPayload): Promise<IpcResult<TagGovernResult>>;
  /** 标签合并（source 在每篇中被 target 替换；已含 target 者仅移除 source——去重；同校验） */
  tagMerge(payload: TagGovernPayload): Promise<IpcResult<TagGovernResult>>;
  searchQuery(q: string): Promise<IpcResult<SearchHit[]>>;
  mediaSaveImage(payload: SaveImagePayload): Promise<IpcResult<string>>;
  /** 拖拽/粘贴视频音频 bytes 落盘（0.14.0 批次 3 C59；返回媒体相对路径——saveImage 同构信封） */
  mediaSaveMediaBytes(payload: MediaSaveMediaBytesPayload): Promise<IpcResult<string>>;
  mediaSaveVideoCopy(payload: SaveVideoCopyPayload): Promise<IpcResult<string>>;
  mediaSaveVideoRef(srcPath: string): Promise<IpcResult<string>>;
  mediaPickVideo(): Promise<IpcResult<string | null>>;
  /** 解析视频链接元数据（首次调用会自动下载yt-dlp/ffmpeg引擎） */
  videoParse(url: string): Promise<IpcResult<VideoInfo>>;
  /** 下载链接视频（转 MP4）并复制入库；返回媒体相对路径 */
  videoDownloadCopy(payload: VideoDownloadCopyPayload): Promise<IpcResult<string>>;
  /** 下载链接音频（提取转 MP3）并复制入库；返回媒体相对路径 */
  videoAudioDownloadCopy(payload: VideoDownloadCopyPayload): Promise<IpcResult<string>>;
  /** 取消进行中的引擎下载/解析/视频下载任务（含「保存到知识库」复制阶段） */
  videoCancel(): Promise<IpcResult<void>>;
  /** 下载被取消后丢弃本次保存新建的空条目（回收站软删除；目标笔记不受影响） */
  videoDiscardNote(id: string): Promise<IpcResult<void>>;
  /**
   * 订阅视频下载/引擎准备进度推送。
   * @returns 取消订阅函数
   */
  onVideoProgress(callback: (progress: VideoProgress) => void): () => void;
  /** 配置视图（siyuan.token 恒为空串，另附 hasToken；渲染层永远拿不到真实 Token） */
  configGet(): Promise<IpcResult<AppConfigPublic>>;
  configSet(patch: ConfigPatch): Promise<IpcResult<AppConfigPublic>>;
  /** 弹出目录选择框；options 可选（标题与默认目录），缺省行为与现状一致；取消返回 null */
  dialogChooseDir(options?: DialogChooseDirOptions): Promise<IpcResult<string | null>>;
  /** 存储体检报告（三目录字节数 + 笔记/回收站计数 + 孤儿媒体清单） */
  storageInspect(): Promise<IpcResult<StorageReport>>;
  /** 孤儿媒体清理（移入 .trash/media/，可恢复不永久删） */
  cleanOrphanMedia(): Promise<IpcResult<CleanOrphanResult>>;
  /** 清空回收站（永久删除 .trash/ 内容，保留目录结构） */
  emptyTrash(): Promise<IpcResult<void>>;
  mcpStart(): Promise<IpcResult<McpStatus>>;
  mcpStop(): Promise<IpcResult<McpStatus>>;
  mcpStatus(): Promise<IpcResult<McpStatus>>;
  /**
   * 订阅知识库目录外部变更通知（如 Agent 经 MCP 写入），用于实时刷新。
   * @returns 取消订阅函数
   */
  onKbChanged(callback: (files: string[]) => void): () => void;
  // ---- 思源笔记同步（0.6.0）----
  /** 测试思源连接（用已保存的地址与 Token；只读/版本过低同样返回结果并视为未通过） */
  siyuanTestConnection(): Promise<IpcResult<SiyuanConnectionResult>>;
  /** 笔记本列表（含已关闭/已加密标记） */
  siyuanListNotebooks(): Promise<IpcResult<SiyuanNotebook[]>>;
  /** 新建笔记本（仅用户点击「新建专用笔记本」时调用；名称超长或实例只读返回中文原因） */
  siyuanCreateNotebook(name: string): Promise<IpcResult<SiyuanNotebook>>;
  /** 发起同步：预检后返回快照；命中保护条件时 state=waiting-confirm，等 siyuanConfirm */
  siyuanStart(payload: SiyuanStartPayload): Promise<IpcResult<SyncRunSnapshot>>;
  /** 确认 waiting-confirm 的运行（decision/targetNotebookId/overwriteWithRefs 语义见载荷注释） */
  siyuanConfirm(payload: SiyuanConfirmPayload): Promise<IpcResult<SyncRunSnapshot>>;
  /** 取消运行（runId 不匹配或无运行时为空操作） */
  siyuanCancel(payload: SiyuanCancelPayload): Promise<IpcResult<void>>;
  /** 同步总览：运行态 + 最近 20 次汇总 + 自动推送常驻提示 */
  siyuanGetOverview(): Promise<IpcResult<SyncOverview>>;
  /** 批量取笔记的思源关联信息；未同步的笔记不在返回对象中 */
  siyuanGetAssociations(payload: SiyuanGetAssociationsPayload): Promise<IpcResult<Record<string, SyncAssociation>>>;
  /**
   * 订阅同步进度推送（节流每 300ms 至多一条）。
   * @returns 取消订阅函数
   */
  onSyncProgress(callback: (progress: SyncProgress) => void): () => void;
  // ---- 批量操作（0.7.0）----
  /** 发起批量操作：校验失败返回 IpcError；成功立即返回 runId+total，执行结果经 onBulkProgress 终态推送送达 */
  bulkStart(payload: BulkStartPayload): Promise<IpcResult<BulkStartResult>>;
  /** 取消进行中的批量操作（runId 不匹配或无运行时为空操作） */
  bulkCancel(payload: BulkCancelPayload): Promise<IpcResult<void>>;
  /** 回收站计数（笔记数 + 媒体数；清空回收站确认弹窗用） */
  bulkTrashCounts(): Promise<IpcResult<BulkTrashCounts>>;
  /** 在系统文件管理器中打开导出目录（P1-02；目录无效或调起失败返回中文错误） */
  bulkReveal(payload: BulkRevealPayload): Promise<IpcResult<void>>;
  /**
   * 批量操作撤销（0.10.0 批次 3 C27）：校验通过立即返回 runId+total，执行结果经 onBulkProgress
   * 终态推送送达（operation: 'undo'）；单任务锁与批量任务互斥；trash 同 id 冲突跳过、tag 冲突计失败。
   */
  bulkUndo(payload: BulkUndoPayload): Promise<IpcResult<BulkStartResult>>;
  /**
   * 订阅批量操作进度推送（执行期间逐条；终态附 result）。
   * @returns 取消订阅函数
   */
  onBulkProgress(callback: (progress: BulkProgress) => void): () => void;
  // ---- 置顶与最近（0.8.0 C25）----
  /** 获取置顶与最近数据（recent 已按 notes/<id>.md 存在性剪枝） */
  prefsGet(): Promise<IpcResult<PrefsData>>;
  /** 切换笔记置顶（id 非 UUID 形态返回 VALIDATION 错误；返回更新后的数据） */
  prefsTogglePin(id: string): Promise<IpcResult<PrefsData>>;
  /** 记录最近访问（MRU 去重前置 + 容量截断 RECENT_MAX + 剪枝；返回更新后的数据） */
  prefsRecordRecent(id: string): Promise<IpcResult<PrefsData>>;
  /** 设置标签颜色（0.13.0 批次 5-2 C46；colorKey null/空串 = 清除；返回更新后的数据） */
  prefsSetTagColor(payload: PrefsTagColorPayload): Promise<IpcResult<PrefsData>>;
  /** 设置笔记颜色（0.35.0 expert-team-25 it5；color null/空串 = 清除；返回更新后的数据） */
  prefsSetNoteColor(payload: PrefsSetNoteColorPayload): Promise<IpcResult<PrefsData>>;
  /** 记录搜索词/清除历史（0.13.0 批次 5-2 C47；query trim 空不写入；clear=true 置空；返回更新后的数据） */
  prefsRecordQuery(payload: PrefsQueryPayload): Promise<IpcResult<PrefsData>>;
  /** 删除单条搜索历史（0.14.0 批次 3 C61；trim 空/不存在项原样返回；返回更新后的数据） */
  prefsRemoveQuery(payload: PrefsRemoveQueryPayload): Promise<IpcResult<PrefsData>>;
  /** 锁定/解锁笔记（0.14.0 批次 3 C55；id 非 UUID 形态返回 VALIDATION 错误；幂等；返回更新后的数据） */
  prefsSetLock(payload: PrefsSetLockPayload): Promise<IpcResult<PrefsData>>;
  /** 设置媒体播放状态（iter50-post5；部分合并——positions/volume 省略 = 保持；皆缺原样返回；
   *  返回更新后的数据；受控例外唯一新频道，C75 先例） */
  prefsSetMediaState(payload: PrefsSetMediaStatePayload): Promise<IpcResult<PrefsData>>;
  /** 设置视图态（0.18.0 批 2 C85/C84；部分合并——viewMode/dbSubView 省略 = 保持；非法值字段级回落
   *  list/table；皆缺原样返回；返回更新后的数据；批 2 唯一新增频道，batch2 设计 §7.1 受控登记） */
  prefsSetViewState(payload: PrefsViewStatePayload): Promise<IpcResult<PrefsData>>;
  /** 设置智能文件夹（expert-team-25 it3 v0.33.0——受控新频道，PrefsSetViewState 先例族登记；
   *  全量替换语义，服务端 normalizeSmartFolders 宽松 normalize） */
  prefsSetSmartFolders(payload: PrefsSetSmartFoldersPayload): Promise<IpcResult<PrefsData>>;
  // ---- 本地版本历史（0.10.0 批次 3 C05）----
  /** 快照列表（倒序新→旧；目录缺失/损坏 → 空列表；noteId 非法 → VALIDATION） */
  historyList(payload: HistoryNotePayload): Promise<IpcResult<HistoryEntry[]>>;
  /** 快照正文读取（面板只读预览；缺失/损坏 → NOT_FOUND 中文；file 非法 → VALIDATION） */
  historyRead(payload: HistoryReadPayload): Promise<IpcResult<{ body: string }>>;
  /** 手动快照（恒写不去重；source 缺省 manual；返回新条目） */
  historyCreate(payload: HistoryCreatePayload): Promise<IpcResult<HistoryEntry>>;
  /** 还原到指定版本（还原前自动安全快照；mtime 冲突 CONFLICT 中文透传不强覆；返回更新后的笔记） */
  historyRestore(payload: HistoryRestorePayload): Promise<IpcResult<Note>>;
  // ---- 笔记模板（0.10.0 批次 3 C04）----
  /** 自定义模板列表（.kbmeta/templates/*.md；目录缺失 → 空列表） */
  templateList(): Promise<IpcResult<TemplateEntry[]>>;
  /** 创建模板（同名且未确认覆盖返回 CONFLICT 信封中文；返回落盘条目） */
  templateCreate(payload: TemplateCreatePayload): Promise<IpcResult<TemplateEntry>>;
  // ---- 一键全库备份（0.11.0 批次 4 C06）----
  /** 发起备份：返回枚举总数；执行期间进度与终态经 onBackupProgress 推送送达；占用中拒绝（ValidationError 中文） */
  backupStart(payload: BackupDirPayload): Promise<IpcResult<BackupRunTotal>>;
  /** 取消进行中的备份/还原任务（单任务锁幂等；终态经 onBackupProgress 推送表达，取消不走错误信封） */
  backupCancel(): Promise<IpcResult<void>>;
  /** 还原预览：manifest 门禁 + id 集合 diff 统计（valid=false 拒绝，reason 简体中文；不触碰库） */
  backupRestorePreview(payload: BackupDirPayload): Promise<IpcResult<RestorePreview>>;
  /** 发起还原：返回总数；终态经 onBackupProgress 推送送达；占用中拒绝（与备份互斥） */
  backupRestore(payload: BackupDirPayload): Promise<IpcResult<BackupRunTotal>>;
  /**
   * 订阅备份/还原进度推送（执行期间逐条；终态附 result 与摘要）。
   * @returns 取消订阅函数
   */
  onBackupProgress(callback: (progress: BackupProgressEvent) => void): () => void;
  // ---- 导入生态（0.11.0 批次 4 C10）----
  /** 扫描导入源：返回预览统计（文件数/样本/媒体引用/同名计数/警示；只读源文件夹） */
  importScan(payload: ImportScanPayload): Promise<IpcResult<ImportScanResult>>;
  /** 发起导入：dir/file 二选一（校验失败 VALIDATION 中文）；返回总数，终态经 onImportProgress 推送送达 */
  importRun(payload: ImportRunPayload): Promise<IpcResult<ImportRunTotal>>;
  /** 取消进行中的导入任务（幂等；终态经 onImportProgress 推送表达，取消不走错误信封） */
  importCancel(): Promise<IpcResult<void>>;
  /** 弹出单文件选择框（Markdown 过滤）；取消返回 null */
  importPickFile(): Promise<IpcResult<string | null>>;
  /**
   * 订阅导入进度推送（执行期间逐条；终态附 result 与摘要）。
   * @returns 取消订阅函数
   */
  onImportProgress(callback: (progress: ImportProgressEvent) => void): () => void;
  // ---- 单篇 HTML 导出（0.11.0 批次 4 C11）----
  /** 导出当前笔记为自包含 HTML：主进程命名规划（ExportNaming 同源 + .html 既有名扫描）+ SafeFs 原子写；返回落盘文件名 */
  exportHtml(payload: ExportHtmlPayload): Promise<IpcResult<ExportHtmlResult>>;
  // ---- 单篇 PDF 导出（0.14.0 批次 3 C60）----
  /** 导出当前笔记为 PDF：主进程隐藏窗口 printToPDF + 保存对话框；返回落盘文件名；null = 用户取消（静默） */
  noteExportPdf(payload: NoteExportPdfPayload): Promise<IpcResult<NoteExportPdfResult | null>>;
  // ---- 退出路径草稿保护（0.16.0 批次 5 T08 C75）----
  /**
   * 订阅窗口关闭裁决请求（main webContents.send 推送；App.tsx 接线调用——D5③ 同步分流裁决）。
   * @returns 取消订阅函数
   */
  onWindowCloseRequest(callback: () => void): () => void;
  /** 应答退出放行裁决（true 放行退出 / false 保持窗口——invoke 白名单方法） */
  windowCloseRespond(payload: WindowCloseResponsePayload): Promise<void>;
  // ---- AI 问答（0.19.0 批 3 C95——ai 域三枚：ask/cancel invoke + stream 推送订阅；
  //      ADR-004 主进程代理面强制——密钥永不出主进程，渲染层仅受理信封与流事件）----
  /** AI 提问受理（ai:ask invoke——受理信封 IpcResult<{requestId}>；流式内容经 onAiStream
   *  推送送达；VALIDATION：端点未配置/未启用/问题非法——引导态数据面中文） */
  aiAsk(payload: AiAskPayload): Promise<IpcResult<{ requestId: string }>>;
  /** AI 流中止（ai:cancel invoke——幂等 no-op；EARS「可取消」） */
  aiCancel(payload: AiCancelPayload): Promise<IpcResult<void>>;
  /**
   * 订阅 AI 问答流式 chunk 推送（第 8 条推送频道——sources 流首/delta 增量/done 终态/
   * error 分类；App.tsx App 级常驻订阅路由 lib/ai-view-state 会话态——onBulkProgress
   * 先例同款；渲染层按 requestId 路由多路复用）。
   * @returns 取消订阅函数
   */
  onAiStream(callback: (event: AiStreamEvent) => void): () => void;
  // ---- 网页剪藏（0.19.0 批 3 C109——clip 域两 invoke；编排归 main/clip-service：
  //      媒体本地化 main 内编排直调 media-service 选型 §7.3 登记——渲染层零出网面）----
  /** 网页剪藏抓取（clip:fetch invoke——URL 非法 VALIDATION 中文；抓取失败/正文不可用 →
   *  ok 信封 degraded 面零抛错；bodyHtml 原始 HTML 渲染层提取 §4.4） */
  clipFetch(payload: ClipFetchPayload): Promise<IpcResult<ClipFetchResult>>;
  /** 网页剪藏保存（clip:save invoke——§4.5 写序 create→媒体本地化→body 重写 update；
   *  笔记创建必成功（降级面 link 型 C02 元数据笔记——EARS 不丢内容不崩溃） */
  clipSave(payload: ClipSavePayload): Promise<IpcResult<Note>>;
  // ---- 闪卡与间隔重复（0.20.0 批 4 iter-4 C105——srs 域 invoke 两枚；SrsService main
  //      独占写 §4.4——渲染层零写面直出，grade 经 srs:grade 频道编排）----
  /** 今日复习队列（srs:due invoke——内联载荷 { limit?: number } 零命名类型；队列面 = 仅活跃
   *  笔记 §4.2；ReviewView 组件 = 施工轮承载——本方法首版零渲染消费方登记） */
  srsDue(payload?: { limit?: number }): Promise<IpcResult<SrsDueResult>>;
  /** 三档评分保存（srs:grade invoke——SM-2 scheduleCard 排期更新入口 §4.3；cardId 不存在
   *  NotFoundError / grade 值域 VALIDATION 中文信封族） */
  srsGrade(payload: SrsGradePayload): Promise<IpcResult<SrsGradeResult>>;
  // ---- 可观测与更新检查（expert-team-27 it3 v0.39.0 CR-05/CR-03——受控新频道两枚；
  //      batch3/batch4 频道总数钉 95→97 同轮同步）----
  /** 渲染层错误上报（kb:reportError invoke——fire-and-forget 语义：渲染层包装零抛错，
   *  主进程 app-logger 落盘 userData/logs/；崩溃/异常事件钩子同日志面承载） */
  reportError(payload: ReportErrorPayload): Promise<IpcResult<void>>;
  /** 更新检查（update:check invoke——手动触发零后台轮询；三态结果 data 面承载，
   *  failed 优雅降级仍携下载页引导面——决策 #2 在册） */
  checkUpdate(): Promise<IpcResult<UpdateCheckResult>>;
}

declare global {
  interface Window {
    /** preload 通过 contextBridge 暴露的知识库 API */
    kb: KbApi;
  }
}