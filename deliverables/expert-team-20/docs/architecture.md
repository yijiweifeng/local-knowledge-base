# LocalKnowledgeBase expert-team-20 架构文档（第三轮 20 迭代 · v0.17.0 → v0.20.0）

- 角色：首席架构师 高见远（MVP 开发专家团）
- 日期：2026-12-23
- 基线版本：v0.16.4（CHANGELOG.md:5；package.json version 字段）
- 产物定位：本轮「现状架构盘点 + 选型对比 + 可行性预评框架 + 风险坑清单 + AI 能力边界」的唯一交接依据，供 PM 功能池评级、Spec 阶段逐特性设计、设计/测试阶段对齐使用。
- 依据：源码仓库 `E:\workspace\商城\knowledge-base` 实读（所有结论注明 文件:行号，路径相对仓库根）+ `E:\workspace\笔记本知识库\docs\开发过程记忆.md`（版本史/Bug 教训账/用户裁定）+ 专家包知识库规范（spec-as-contract / context-engineering / generated-code-failure-modes / mvp-stack / rag-knowledge-base / ai-agent-patterns / development-costs）。
- 本文档自身遵守团队 P0 三规则：不使用 emoji 作功能图标；不推荐紫粉渐变主视觉；无空洞占位文案。

## 0. 契约口径声明（任务 f）

本应用无服务端，不存在 REST API。角色规范中「API 契约 = OpenAPI 3.0 规范文件」的口径在本项目按如下三类契约落地，**不需要 openapi.yaml**（Phase 2 逐特性 Spec 再按本口径登记，不补造）：

| 契约类别 | 载体 | 现状规模 | 变更纪律 |
|---|---|---|---|
| IPC 频道契约 | `src/shared/ipc.ts` 频道常量 + 载荷类型 + `IpcResult` 信封 | 82 频道（ipc.ts:68-227） | 新增频道必须「受控登记」：频道名 + 载荷类型 + 错误码 + preload 白名单 + `src/shared/__tests__/ipc-contract.test.ts` 结构断言（先例：C75 window 频道对 ipc.ts:156-163、PrefsSetMediaState 受控例外 ipc.ts:179-183） |
| MCP 工具契约 | `src/mcp/tools-read.ts` / `tools-write.ts` zod inputSchema | 14 工具（读 9 + 写 5） | 新工具双端同源：写路径必须经 core NoteService，行为与桌面一致（tools-write.ts:1-9 头注） |
| 领域层接口契约 | `src/core/*` 服务公共方法 + 注入接口（IndexWriter / NoteHistoryHook / LinkFetcher / SyncRecordReader） | 见 §1.3 | 依赖倒置接口晚注入惯例（note-service.ts:19-31）；纯 Node 无 Electron 依赖 |

## 1. 现状架构盘点

### 1.1 技术栈与依赖清单（版本锚定，零新增基线）

运行时依赖共 9 项（package.json dependencies）：

| 依赖 | 版本 | 用途 | 所在层 |
|---|---|---|---|
| electron | ^33.0.0（实装 33.4.11） | 桌面壳/窗口/IPC/子进程 | main |
| electron-vite | ^2.3.0 | 三入口构建（main/preload/renderer） | 构建 |
| react / react-dom | ^18.3.1 | 渲染层 | renderer |
| @modelcontextprotocol/sdk | ^1.0.0 | MCP stdio + Streamable HTTP | mcp |
| gray-matter | ^4.0.3 | front-matter 解析（序列化手写保证 diff 稳定，frontmatter.ts:1-4） | core |
| react-markdown | ^9.0.0 | Markdown 渲染（自定义协议需消毒白名单，0.13.0 教训） | renderer |
| remark-gfm / remark-frontmatter / rehype-raw | ^4.0.0 / ^5.0.0 / ^7.0.0 | GFM 表格/任务列表、front-matter 跳过、内嵌 HTML | renderer |
| zod | ^3.23.0 | MCP 工具入参校验（tools-read/tools-write） | mcp |

开发链：TypeScript ^5.5、Vite ^5.4、vitest ^2.1.9、esbuild ^0.24（MCP 独立入口打包，package.json scripts.build:mcp）、electron-builder ^24.13。

构建产物三条线（electron.vite.config.ts:5-11；electron-builder.yml）：
- `out/main`、`out/preload`、`out/renderer`：electron-vite 三入口；
- `dist-mcp/bin.js`：esbuild 独立打包的 MCP 入口，经 extraResources 拷出 asar 至 `resources/mcp/`（electron-builder.yml extraResources 段），主进程以 `process.execPath + ELECTRON_RUN_AS_NODE=1` spawn（mcp-manager.ts:1-6）。

**红线基线**：以上 9 项运行时依赖即「零新增」纪律的现存全集；本轮任何新功能不得触碰该清单（详见 §3 方案 C）。

### 1.2 分层架构与数据流

```
┌────────────────────────── Electron 主进程 (src/main) ──────────────────────────┐
│  index.ts 装配：窗口/kbmedia 协议/close 握手/ConfigStore/watcher 挂载/MCP 子进程   │
│  ipc-handlers.ts：IPC 频道 → core 服务桥（统一 try/catch → IpcResult 信封）       │
│  config-store.ts / mcp-manager.ts / bulk-manager.ts / siyuan-sync-manager.ts    │
│  video-fetcher.ts / link-fetcher.ts / pdf-export.ts / process-tree.ts           │
└──────┬───────────────────────────────────────────────────────────────┬─────────┘
       │ ipcMain.handle（82 频道）                          webContents.send（7 推送频道）
┌──────┴──────┐                                              ┌────────┴─────────┐
│ preload     │  contextBridge 白名单 window.kb.*             │ renderer (React) │
│ index.ts    │  （不暴露 Node/Electron 原生对象）             │ 三栏 UI + store  │
└─────────────┘                                              │ api/kb.ts 拆信封 │
                                                             └──────────────────┘
┌────────────────────────── 独立 MCP 进程 (src/mcp) ──────────────────────────────┐
│  bin.ts CLI 装配：同一批 core 服务 + 共享索引目录（默认与应用同源）                │
│  server.ts：stdio 单实例 / Streamable HTTP 无状态（仅 127.0.0.1）                │
│  tools-read.ts（9 工具）/ tools-write.ts（5 工具）                              │
└─────────────────────────────────────────────────────────────────────────────────┘

                 ┌──────────── src/core 纯领域层（无 Electron 依赖）────────────┐
                 │  VaultService / SafeFs / FrontmatterCodec / NoteService      │
                 │  SearchService+InvertedIndex / Tag* / Prefs / History /      │
                 │  Template / Backup / Import / Link / Media / Storage /       │
                 │  bulk/* / siyuan/*                                           │
                 └────────────────────────┬─────────────────────────────────────┘
                                          │ node:fs（原子写/乐观锁/穿越防护）
                 ┌────────────────────────▼─────────────────────────────────────┐
                 │  知识库根目录：notes/*.md + media/{images,videos,audio}        │
                 │  + .kbmeta/{prefs.json,history/,templates/,siyuan-sync.json}  │
                 │  + .trash/          ｜  userData：config.json + index/ +      │
                 │  engines/（应用数据，与知识库分离）                            │
                 └───────────────────────────────────────────────────────────────┘
```

数据流两条主线：
1. **应用写路径**：UI → `window.kb`（preload/index.ts:13-174）→ IPC → main ipc-handlers → core 服务 → 文件系统（原子写）。
2. **外部写路径**：MCP 进程直接装配 core 服务写盘（mcp/bin.ts:100-128）→ `VaultWatcher`（core/vault-watcher.ts:33-57，notes/ 与 .trash/ 双监听、300ms 防抖、过滤 *.tmp 中间态 vault-watcher.ts:64-66）→ main 转发 `kb:changed`（main/index.ts:72-79）→ 渲染层免重启刷新。

### 1.3 src/core 领域层边界与服务清单

**边界纪律**（实测归纳）：
- 纯 Node 实现、零 Electron 依赖——prefs-service.ts:14、history-service.ts:13、tag-governance-service.ts:3、template-service.ts:8、backup-service.ts:2、import-service.ts:2、siyuan-sync-store.ts:8 均有「ipc-contract 显式断言钉死」注释，`src/shared/__tests__/ipc-contract.test.ts` 以结构断言守护；
- 方向约束：core 可 import shared；渲染层不得反向 import core（constants.ts:28-30 注释明示）；
- 依赖倒置：跨层能力经接口晚注入——IndexWriter（note-service.ts:19-21）、NoteHistoryHook（note-service.ts:29-31）、LinkFetcher（link-service.ts:12-15）、SyncRecordReader（mcp/server.ts:26-28）。

服务清单（16 个顶层服务 + 3 个子包）：

| 服务 | 文件 | 职责与关键契约 |
|---|---|---|
| VaultService | vault.ts:32 | 目录结构约定（vault.ts:3-9）、路径合法性校验与越界二次确认（vault.ts:134-141 resolveSafe）、UUID 形态 id 断言（vault.ts:96-100） |
| SafeFs | safe-fs.ts:98 | 原子写 tmp+rename（safe-fs.ts:106-121）、进程内写锁 TTL（safe-fs.ts:133-141）、错误类型族 CoreError/ConflictError/InvalidPathError/NotFoundError/ValidationError（safe-fs.ts:12-55）、跨进程 userData 推算（safe-fs.ts:154-167，KB_USER_DATA_DIR 可覆盖） |
| FrontmatterCodec | frontmatter.ts:35 | 解析用 gray-matter、序列化手写 YAML 按 FRONTMATTER_KEYS 键序（constants.ts:70-80）保证 diff 稳定（frontmatter.ts:135-146）；时间戳 Date 容错归一（frontmatter.ts:100-108） |
| NoteService | note-service.ts:62 | CRUD 唯一写路径；update 带 mtime 乐观锁（note-service.ts:126-134）；软删除入 .trash（note-service.ts:183-188）；snapshotToTrash 覆盖前快照（note-service.ts:196-207）；WriteOptions preserveUpdatedAt/history:'skip'（note-service.ts:47-50） |
| SearchService | search/search-service.ts:16 | 写端 IndexWriter 增量 + 只读端 ensureFresh mtime 刷新（search-service.ts:88-138）；默认 limit 50（constants.ts:48） |
| TagService | tag-service.ts:8 | 标签抽取/枚举/过滤（tags 存 front-matter，无目录即分类） |
| TagGovernanceService | tag-governance-service.ts:49 | 标签重命名/合并；批量写库三重兜底样板（串行 + 逐篇 readWithMtime fresh + issues 不中断，tag-governance-service.ts:6-13） |
| RenameRefsService | rename-refs-service.ts | 重命名引用批量同步；三重兜底同款（rename-refs-service.ts:6-13）；busy 单任务锁 |
| LinkService | link-service.ts | 链接条目 CRUD；抓取器接口注入，MCP 端可传 null 跳过（link-service.ts:3-4） |
| MediaService | media-service.ts | 图片本地化命名 <noteId>-<n>.<ext>、视频/音频流式复制可取消（AbortSignal，media-service.ts:16-19） |
| StorageService | storage-service.ts | 存储体检三目录字节数 + 孤儿媒体清单；清理移入 .trash/media/ 可恢复（storage-service.ts:1-5） |
| PrefsService | prefs-service.ts | .kbmeta/prefs.json 独占写（见 §1.7） |
| HistoryService | history-service.ts | .kbmeta/history/ 快照独占写（见 §1.7） |
| TemplateService | template-service.ts:20 | .kbmeta/templates/ 独占写；同名覆盖需 overwrite 确认（template-service.ts:5-7） |
| BackupService | backup-service.ts | 一键全库备份/还原：字节级白名单递归复制 + manifest 身份锚 + 还原四重兜底（backup-service.ts:7-22） |
| ImportService | import-service.ts | 外部 Markdown 导入：宽限解析永不丢内容 + 标题四级回退链（import-service.ts:12-21） |
| bulk/ | bulk/bulk-service.ts、export-service.ts、export-naming.ts | 批量移回收站/打标/还原/导出；串行逐条复用单条路径 + 取消信号 + issues（bulk-service.ts:5-11） |
| siyuan/ | siyuan-client.ts、siyuan-convert.ts、siyuan-sync-engine.ts、siyuan-sync-planner.ts、siyuan-sync-store.ts | 思源双向同步全家族；同步记录存储见 §1.7 |

### 1.4 src/shared 契约面（IPC 频道清单）

`src/shared/ipc.ts` 是 main ↔ renderer 唯一契约源（ipc.ts:64-67）。**82 个频道**（实测逐条清点 ipc.ts:69-226），命名规范 `<域>:<动作>`，按域分布：

| 域 | 频道数 | 明细（动作名） |
|---|---|---|
| note | 12 | create/read/update/delete/list/listByTag/listTrash/restore/rewriteRefs/reveal/copyPath/exportPdf |
| link | 3 | fetch/save/saveManual |
| tag | 3 | list/rename/merge |
| search | 1 | query |
| media | 5 | saveImage/saveMediaBytes/saveVideoCopy/saveVideoRef/pickVideo |
| video | 6 | parse/downloadCopy/audioDownloadCopy/cancel/discardNote/progress（推送） |
| config+dialog | 3 | config:get/config:set/dialog:chooseDir |
| storage | 3 | inspect/cleanOrphanMedia/emptyTrash |
| mcp | 3 | start/stop/status |
| kb | 1 | changed（推送） |
| siyuan | 9 | testConnection/listNotebooks/createNotebook/start/confirm/cancel/getOverview/getAssociations/progress（推送） |
| bulk | 6 | start/cancel/trashCounts/reveal/progress（推送）/undo |
| window | 2 | closeRequest（推送）/closeResponse |
| prefs | 8 | get/togglePin/recordRecent/setTagColor/recordQuery/removeQuery/setLock/setMediaState |
| history | 4 | list/read/create/restore |
| template | 2 | list/create |
| backup | 5 | start/cancel/progress（推送）/restorePreview/restore |
| import | 5 | scan/run/cancel/progress（推送）/pickFile |
| export | 1 | html |

推送频道（main → renderer，webContents.send）共 7 条：kb:changed、video:progress、siyuan:progress、bulk:progress、backup:progress、import:progress、window:closeRequest。preload 以「返回取消订阅函数」模式封装（preload/index.ts:109-173），不暴露 ipcRenderer 本体。

**信封与错误码**：`IpcResult<T> = { ok:true; data:T } | { ok:false; error:{ code; message } }`（ipc.ts:238）；错误码五类 `CONFLICT / INVALID_PATH / NOT_FOUND / VALIDATION / INTERNAL`（ipc.ts:230，与 core 错误码对齐 safe-fs.ts:12）。渲染层 api/kb.ts 统一拆信封抛 KbError（renderer/api/kb.ts:64-79），CONFLICT 可被 UI 捕获做冲突交互。

shared 其余契约模块（双端同源纯函数/类型，共 13 个模块）：types.ts（75 个导出类型声明，Note/FrontMatter/AppConfig/PrefsData/思源同步族/批量族/备份族等）、constants.ts（目录结构/媒体白名单/版本常量，constants.ts:1-172）、wiki-links.ts + wiki-refs.ts（双链图与引用扫描，MCP get_backlinks/get_forwardlinks 同源消费）、todo-extract.ts、search-syntax.ts（tag:/type:/task:/引号/- 操作符 AST，C66 迁移后 MCP 进程可达，tools-read.ts:90-104）、preview-text.ts、query-history.ts、random-review.ts、template-name.ts、video-note.ts、cancel.ts。

### 1.5 MCP 14 工具与 NoteService 共享关系

**工具清单**（tools-read.ts + tools-write.ts 实数）：

| 组 | 工具 | 说明 |
|---|---|---|
| 读 9 | search_knowledge | 倒排检索 + C66 操作符语法同源编排（tools-read.ts:80-120） |
| | get_note | 全文 + siyuan 关联只读（tools-read.ts:122-148） |
| | list_notes / list_tags / list_todos / list_trash | 摘要列表族（tools-read.ts:150-236） |
| | get_backlinks / get_forwardlinks | 双链查询，wiki-links 同源（tools-read.ts:239-300） |
| | random_note | 随机回顾（tools-read.ts:303-321） |
| 写 5 | save_note / update_note / delete_note / restore_note | 全部经 core NoteService（tools-write.ts:41-161） |
| | rename_tag | 复用 TagGovernanceService 零改动（tools-write.ts:130-144） |

**共享关系三条保证**：
1. **同一服务类**：bin.ts 直接 `new VaultService/NoteService/SearchService/...` 装配（mcp/bin.ts:101-128），与主进程 createCoreServices 用同一批 core 类；写入语义（原子写/乐观锁/软删除/历史钩子）双端天然一致——update_note 内部先 readWithMtime 再 update，读-改窗口极小（tools-write.ts:95-107）。
2. **同一索引目录**：`--index-dir` 缺省 = `defaultUserDataDir()/index`（mcp/bin.ts:90 + safe-fs.ts:154-167），与应用 userData/index 同一路径推算规则，实现共享倒排索引；只读端以 ensureFresh 按 mtime 增量容忍陈旧（search-service.ts:84-98）。
3. **隔离边界**：MCP 进程只拿 `--root`，不接触应用配置与思源 Token（mcp/bin.ts:117-119）；同步记录降级为空记录不阻断（mcp/bin.ts:120-126）。

**传输层**（mcp/server.ts）：工具定义先登记注册表再由实例重放（server.ts:109-125）；stdio 单实例常驻（server.ts:128-131）；Streamable HTTP 无状态模式——每请求新实例、`sessionIdGenerator: undefined`、仅响应 POST /mcp、仅绑定 127.0.0.1、请求体上限 4MB（server.ts:59、139-202）。主进程侧 McpManager 负责子进程生命周期：启动串行化锁防双 spawn（mcp-manager.ts:48-59）、http 模式 TCP 端口就绪轮询（mcp-manager.ts:141-160）、优雅停止 3s 超时强杀（mcp-manager.ts:166-187）、before-quit 同步回收（mcp-manager.ts:193-207 + main/index.ts:464-469）。知识库目录切换后 MCP 自动跟随重启（main/index.ts:380-390，0.5.1 裁定）。

### 1.6 倒排索引内部结构

- **分词**（search/tokenizer.ts:7-41）：拉丁/数字按连续串（含下划线）切分；CJK 基本区+扩展 A 区按字符 2-gram 重叠切分，单字保留 1-gram；全量小写。召回优先，不引专业分词库（tokenizer.ts:3 设计 C4）。
- **内存结构**（search/index.ts:33-43）：`postings: Map<token, Set<id>>`、`docs: Map<id, Doc>`（Doc = id/title/content/updatedAt，shared/types.ts）、`stamps: Map<id, mtimeMs>`。
- **磁盘结构**（search/index.ts:15-25）：`userData/index/<hash>.idx.json`，hash = 规范化 kbRoot 路径的 sha256 前 16 位（index.ts:53-56）——按知识库路径分库，多库互不污染；文件含 version/builtAt/docs/stamps/postings，`INDEX_FILE_VERSION=1`（constants.ts:46）版本不符即整体重建（index.ts:91-93）。
- **查询**（index.ts:175-222）：term 分词去重 → 逐 token 倒排交集（AND 语义，空提前退出）→ 得分 = 命中 token 数 + 标题包含加成 2 → 降序 + id 字典序稳定排序；片段以首个命中位置 ±60 字符（constants.ts:50 SNIPPET_RADIUS）生成（index.ts:225-244）。
- **持久化**：tmp + rename 原子写（index.ts:247-277），与笔记写入同纪律。
- **性能口径**：1 万条笔记全内存检索 < 1s（search-service.ts:141-149 注释；开发过程记忆 §一）。写端每次 reindexDoc 后 persist 一次（search-service.ts:80）——万级库下可接受，新功能若提高写频需重估（见 §3 预评框架维度 5）。

### 1.7 .kbmeta 与 userData 存储约定

**知识库根目录内（随库走，思源兼容纯 Markdown 主体）**：

| 存储 | 路径 | 独占写权限 | 结构版本 | 容错惯例 |
|---|---|---|---|---|
| 置顶/最近/标签色/搜索历史/锁定/媒体状态 | `.kbmeta/prefs.json` | PrefsService（constants.ts:132-133） | PREFS_VERSION=2（constants.ts:138） | 原子写 + 损坏隔离 `*.corrupt-<ts>` + 静默降级空态；v1 读路径必须兼容（prefs-service.ts:1-15）；recent 按文件存在性剪枝、pins 不剪枝（prefs-service.ts:10-12）；promise 链串行化（prefs-service.ts:13） |
| 版本历史快照 | `.kbmeta/history/<noteId>/<ts>__<source>.md` | HistoryService（constants.ts:153-154） | 文件名编码 ts+source，零 sidecar | ts=字典序即时间序，同毫秒加序号（history-service.ts:34-57）；cap 20/篇淘汰最旧（constants.ts:156）；自动快照去重两规则（history-service.ts:6-7） |
| 自定义模板 | `.kbmeta/templates/*.md` | TemplateService（constants.ts:159-160） | — | 名单清洗经 shared/template-name.ts 双层同源 |
| 思源同步记录 | `.kbmeta/siyuan-sync.json` | SiyuanSyncStore | SIYUAN_RECORD_VERSION=1（constants.ts:89） | 不含 Token 只含地址指纹（siyuan-sync-store.ts:7）；损坏隔离 + 身份不可信标记 |

**.kbmeta 口径推论**（history-service.ts:16 明示）：该目录对 watcher、倒排索引、MCP listAll 天然不可见——新增库内元数据放 .kbmeta 即自动获得「不进检索、不触发刷新、不被 MCP 误读」三重隔离；代价是外部工具（思源）也看不到，需按用途取舍。

**userData（应用数据，与知识库分离，Git 不追踪）**：
- `config.json`：ConfigStore 四纪律——每次保存以最新已存值为基底（杜绝 0.5.1「启动旧快照覆盖新设置」事故）、原子写、`.bak` 上一版回退、未知键保留（config-store.ts:1-10）；思源 Token 等敏感段经 `AppConfigPublic = Omit<AppConfig,'siyuan'>`（shared/types.ts）对渲染层脱敏，Token「省略=保持、空串=清除」语义（ipc.ts:303-307）。
- `index/<hash>.idx.json`：倒排索引（§1.6）。
- `engines/`：yt-dlp/ffmpeg 按需下载（constants.ts:41-42）。
- 新增配置段惯例：**可选段零键增量**——「无记录」以键不存在表达，normalizeConfig 缺省省略键不补默认（main/index.ts:120-124 window/templates 段先例注释）。

### 1.8 设计 token 体系

- 唯一字面量区域：`global.css` 顶部 `:root` token 分区，分区外一律 `var(--*)` 引用（global.css:6-9 头注）；
- 色板结构：表面分层（--bg/--surface/--bg-alt/--bg-hover/--border）、墨色字阶三档、主色青绿 #0d9488 及其衍生族（accent-strong/deep/bright/border/ring/selection/pulse）、语义色（danger/ok/mark/warn）、徽标色按角色拆分（global.css:63-78）、标签色板八键存键不存值（constants.ts:139-141 TAG_COLOR_KEYS + global.css:103-113，色值可安全调校）；
- 尺度：圆角 8 档、阴影 5 档、字号含 12.5/13.5 中间档「等值红线禁就近取整」（global.css:132-142）、间距 10 档刻度（global.css:150 起）；
- 换肤约定：深色模式只需新增 `[data-theme="dark"]` 整组覆盖 token，不改任何组件选择器（global.css:7-9）；
- 守护：`styles/__tests__/tokens.test.ts` 13 例为受保护基线（开发过程记忆 §三）；COLOR_TOKENS 名单钉死防漏调校（global.css:73-78 注释）。
- P0 相关现状：**现有代码存在 11 处 emoji/符号图标**（详见 §6 治理建议），本轮新功能一律不得新增。

### 1.9 测试基线分布

- 收官基线（v0.16.0，2026-12-20）：1701 例 / 88 文件全绿（开发过程记忆 §二/§三）。
- 当前仓库 grep 实测（2026-12-23）：**93 个测试文件**（*.test.ts，无 .tsx）、`it(`/`it.` 条目约 **1778**（含 1 处 it.each 展开；0.16.1–0.16.4 BugFix 迭代新增所致）。按项目纪律「实跑/grep 为准」，Spec 阶段引用测试数时以当轮实跑为准，不得凭记忆分列。
- 受保护基线（全周期零弱化，开发过程记忆 §三）：note-service 30 / bulk-service 31 / siyuan 族 192 / history-service 24 / draft-guard 8 / tokens 13。
- 结构断言类守护：ipc-contract.test.ts（29KB，钉死 core 零 Electron 依赖、频道契约、preload 白名单一致性）、mcp-tools.test.ts（42KB，14 工具行为）。
- 分布重心（grep 实测，合计 93）：core 27（含 bulk 3 / siyuan 族 5）、renderer 47（components 11 / lib 33 / state 2 / styles 1）、main 8、shared 10、mcp 1、preload 0（纯转发层无独立测试，由 ipc-contract 断言覆盖）——新功能测试落位随实现层（§1.10）。

### 1.10 新增功能分层落位原则（判定表）

| 新功能特征 | 落位 | 依据先例 |
|---|---|---|
| 数据与业务规则、双端（应用+MCP）都要用 | `src/core` 新服务或既有服务扩展；纯 Node 无 Electron | TagGovernanceService/RenameRefsService 先例 |
| 跨端共享的纯函数/常量/类型（算法、语法、图） | `src/shared` 单文件模块 | search-syntax/todo-extract/wiki-links 迁移先例（C49/C66） |
| 新 IPC 面 | shared/ipc.ts 受控登记 → preload 白名单 → main ipc-handlers → core | C75 频道对、PrefsSetMediaState 受控例外 |
| 系统能力（对话框/剪贴板/shell/打印/子进程/自定义协议） | `src/main`，core 不得触碰 | pdf-export/process-tree/kbmedia 协议 |
| UI 交互与展示逻辑 | `src/renderer`：lib/ 纯函数（可单测）+ components/ | 30+ lib 模块惯例 |
| 外部 Agent 能力 | `src/mcp` 工具登记 + core 复用；写路径必过 NoteService | rename_tag 零改动复用先例 |
| 新持久化数据（库内） | `.kbmeta/` 新文件：版本化 + 原子写 + 损坏隔离 + 服务独占写 | prefs/history/siyuan-sync 三惯例 |
| 新应用级配置 | userData/config.json 可选段零键增量 + normalizeConfig 缺省省略键 | window/templates 段先例（main/index.ts:120-124） |
| 新第三方依赖 | 禁止（红线）；极端豁免流程见 §3 方案 C | 全程纪律（开发过程记忆 §一） |

## 2. 选型对比矩阵：零新增依赖约束下如何落地调研吸收的新功能

背景：PM 并行调研产出与 C01–C82 不重复的新功能池后，每个功能都面临「怎么实现」的路线选择。以下三方案为**通用落地路线**（非单功能选型），Spec 阶段逐特性套用。

### 方案 A：纯原生自研（现有依赖 + 平台能力）

用现存 9 项运行时依赖与 Node/Electron/Chromium 平台能力实现一切：fs.watch、fetch、AbortController、Web Streams、node:crypto、CSS 原生特性、现有 remark/rehype 管线扩展（rehype 插件自写，先例 rehype-code-tables.ts / rehype-heading-anchors.ts 均为 renderer/lib 自写插件）。

| 维度 | 评估 |
|---|---|
| 工作量 | 中高：每个功能的核心逻辑手写（如更强分词、文本 diff、图算法均有 lib 自写先例：text-diff.ts、headings.ts） |
| 风险 | 低（无供应链/无版本漂移）；但**沉默逻辑错误风险集中于手写算法**——生成式代码失效模式目录 §2 的最致命类，须靠定向测试 + 结构断言兜底 |
| 包体影响 | 零增量 |
| 可维护性 | 高：全部代码在仓库内、vitest 可测、无升级维护负担 |
| 纪律相容性 | 完全相容：原子写/乐观锁/穿越防护/零新增依赖全保持 |

### 方案 B：单文件轻量自研模块（迁入 src/shared 或 src/core，双端同源）

方案 A 的工程化强化：凡算法/规则/语法类新功能，一律写成**单文件纯函数模块**（≤300 行组织规范），按消费方落位——双端共用落 `src/shared`（MCP esbuild 可达），仅应用用落 `src/core` 或 `src/renderer/lib`。既有先例链：todo-extract（C49）、search-syntax（C66）、wiki-links/wiki-refs 迁移后「MCP 进程可达、双端零漂移」（tools-read.ts:90-92、254-256 注释明示同源编排）。

| 维度 | 评估 |
|---|---|
| 工作量 | 中：一次实现双端复用；纯函数免装配免状态 |
| 风险 | 低-中：约束是模块必须纯 Node/纯 TS 可达（无 IO 副作用、无 Electron、无 DOM——shared 模块被 MCP 进程 bundle）；违反则构建期即红（esbuild/vitest 双门） |
| 包体影响 | 零增量（esbuild 打进 dist-mcp/bin.js，electron-vite 打进渲染 bundle） |
| 可维护性 | 高：单一职责、易测（shared/__tests__ 10 文件全为纯函数/契约测试） |
| 纪律相容性 | 完全相容；附加红线：core→shared 方向合法，渲染层不得反向 import core（constants.ts:28-30） |

### 方案 C：引入第三方依赖

`npm install` 新包。**默认判定：触碰红线，不采用**。理由逐条：
1. 「零新增 npm 依赖」是贯穿 v0.1.0→v0.16.4 全程纪律（开发过程记忆 §一/§三），破例即破坏项目一致性根基；
2. 供应链风险：抢注/错别包名/版本漂移——生成式代码失效模式目录 §3 要求包存在性核验为硬门，新增依赖等于长期背负该审计面；
3. 打包链改动：electron-builder files/asar/extraResources 与 esbuild MCP bundle 均需重新验证，回归面扩大；
4. 既有能力覆盖度已实证充足：倒排检索、双链图、diff、分块、SSE 流式解析、媒体流式复制全部自研达成，未见「平台能力不可达」的硬缺口。

**极端豁免条件**（三者同时满足才可提请用户裁定）：功能在平台能力下确定不可行或自研风险显著更高（例：需要专业中文分词词典才达到验收召回率、需要原生编解码）；走完整流程——用户裁定 + ADR 留痕（deliverables/expert-team-20/docs/decisions/ 先例 DECISION-LOG.md）+ 依赖存在性核验 + 锁文件锁定 + 安全审查 + 配套测试；且豁免只对该功能生效，不构成红线松动。

### 评分对比（角色规范决策矩阵权重：学习成本/生态成熟度/部署成本 高，扩展性 低，团队熟悉度 高）

| 维度（权重） | 方案 A 纯原生 | 方案 B 单文件模块 | 方案 C 第三方 |
|---|---|---|---|
| 学习成本（高） | 5（全在仓库内） | 5 | 2（新库 API 面） |
| 生态成熟度（高） | 4（平台能力成熟） | 4 | 5 |
| 部署/供应链成本（高） | 5（零增量零审计） | 5 | 1（审计+打包链） |
| 团队熟悉度（高） | 5（16 服务全自研惯例） | 5（shared 13 模块先例） | 2 |
| 扩展性（低） | 3 | 4 | 4 |
| 纪律相容（硬约束） | 相容 | 相容 | 触碰红线 |
| **结论** | 兜底路线 | **默认路线**（算法/规则类优先） | 仅极端豁免流程 |

**裁定建议**：本轮 20 迭代全部功能默认走「方案 B 优先、方案 A 兜底」；Spec 阶段每个特性必须显式声明路线，声明方案 C 即自动触发阻断审查。

## 3. 功能可行性预评框架（供 PM 功能池评级）

Spec 阶段对 PM 功能池逐特性过以下六维评级；每维给档 + 一句证据。综合判定三档：放行（进批次排期）/ 有条件放行（先补前置项）/ 拒绝（给替代方案）。

| 维度 | 评级档 | 判定要点 |
|---|---|---|
| 1. 工作量 | S / M / L | S = 单迭代内单特性单提交可完成（对齐「每迭代一特性一提交」流水线）；M = 跨 2-3 层（如 core+IPC+UI）；L = 跨层多面或新服务族（如思源同步级）——L 级在 5 迭代/批的节奏下须拆分或降范围 |
| 2. 技术风险 | 低 / 中 / 高 | 高 = 触及并发写路径、状态机多入口、子进程生命周期、自定义协议、窗口关闭拦截族（Bug 教训账重灾区，见 §4）；中 = 新 IPC 面/新持久化结构；低 = 纯 UI/纯函数/只读 |
| 3. 数据格式影响 | 无 / 扩展 / 变更 | 无 = 只读既有字段；扩展 = .kbmeta 新字段（prefs bump 版本 + 读齐迁移，C46 v1→v2 先例 prefs-service.ts:4-5）或 config 可选段零键增量；变更 = front-matter 新键（须过 FrontmatterCodec 严格校验 frontmatter.ts:56-94）或索引结构（INDEX_FILE_VERSION bump = 全量重建，须评估万级库重建耗时） |
| 4. MCP 双端同源影响 | 无 / 只读工具 / 写工具 | 写路径工具必须经 NoteService 且行为与桌面一致（tools-write.ts:1-9）；只读工具优先复用 shared 纯函数（C49/C66 先例）；新增工具须同步更新 mcp-tools.test.ts 与 README 工具清单 |
| 5. 性能影响 | 无 / 局部 / 全局 | 全局 = 进入热点路径：listAll 全量读（note-service.ts:248-263）、逐篇 stat、索引 persist 频率（search-service.ts:80）、watcher 防抖窗口（vault-watcher.ts:74）——万级笔记 < 1s 验收线（search-service.ts:141-149）；局部 = 单篇操作增加常数开销；无 = 不在读写主链 |
| 6. 测试基线冲突面 | 无 / 受保护 / 契约 | 无 = 新增文件新增测试；受保护 = 触碰 note-service(30)/bulk(31)/siyuan(192)/history(24)/draft-guard(8)/tokens(13) 基线文件——只增不改语义，零弱化；契约 = 触碰 ipc-contract.test.ts / mcp-tools.test.ts 结构断言——须同步更新断言而非绕过 |

**预评输出格式**（每特性一行）：`特性 | S/M/L | 风险档 | 数据影响 | MCP 影响 | 性能影响 | 基线冲突 | 路线(A/B) | 判定 | 备注`。判定为「拒绝」时必须给替代方案（规格即契约规范 §7 反模式 1 的正面执行）。

## 4. 技术风险与坑清单（Bug 教训账 → 预防性原则）

从开发过程记忆 §四 提炼，每条给「现象→根因→新功能预防原则」：

| # | 历史坑 | 根因 | 新功能预防原则（设计期硬约束） |
|---|---|---|---|
| 1 | 连续保存自冲突（BugFix #1 P1）：同一笔记连存两次，第二次假 CONFLICT 阻塞 | saveSelected 成功后未刷新 mtime 基准，自写被误判外部变更 | 任何新写路径「写成功后 best-effort 重读基准」；**批量写库必须串行 + 逐篇 readWithMtime fresh + 乐观锁 + 快照兜底 + issues 不中断**（TagGovernance/RenameRefs 三重兜底样板 tag-governance-service.ts:6-13） |
| 2 | 握手标志卡死（BugFix #2 P1）：取消退出确认框后应用关不掉 | closeHandshakePending 取消应答后不复位，后续 close 被静默吞掉 | **状态机修复/新增必须全路径穷举审计**（关闭入口四面：X/Alt+F4/菜单/任务栏 + 自动化 WM_CLOSE）；会话结束即复位；配对语义双侧应答；超时默认策略显式裁定（退出可用性优先 vs 数据保护优先，OQ3④ 先例 main/index.ts:43-45） |
| 3 | 窄窗标题挤压竖排（BugFix #3/#4 P2）：按钮累加超宽 + flex-shrink:0 | 单行不换行 | 新工具栏/头部行一律响应式 flex-wrap；纯 CSS 零行为修复优先；设计评审按最窄窗口（960px，main/index.ts:264）走查 |
| 4 | watcher 防抖竞态：store 快照重扫 × 300ms 防抖是合并编排边界 | 外部变更与内部编排时序交错 | 新批量编排显式处理「执行期间外部变更」（已知边界：[[合并-丙]] 未解析链接）；内部写经原子写 *.tmp 过滤（vault-watcher.ts:66）；重扫以磁盘态为准不信任内存快照 |
| 5 | CDP/React 测试口径坑（endgame 总账） | 合成事件/窗口节流/单实例锁/终态销毁等自动化伪象 | 测试规格内嵌：input 用 Input.insertText；occluded 窗口 setFocusEmulationEnabled + bringToFront；单实例锁下第二实例秒退防假绿；关窗用 WM_CLOSE 不用 window.close()；终态按钮点击后 evaluate 配竞态超时 |
| 6 | 设置被改回默认值（0.5.1，影响 0.1.0–0.5.0） | 保存基底用启动时旧快照 | 新配置段守 ConfigStore 四纪律（config-store.ts:1-10）：最新已存值为基底/原子写/.bak/未知键保留；可选段零键增量惯例 |
| 7 | 下载取消不生效（0.5.2） | 只杀外壳进程，孙进程与输出管道残留 | 新长任务首版即设计：取消信号贯穿（AbortSignal 先例 media-service.ts:16-19）、进程树按 PID 终止（process-tree.ts）、终态三分支披露（0.16.4 先例） |
| 8 | 内链协议 href 被消毒剥离（0.13.0 潜伏缺陷） | react-markdown 默认消毒 | 新自定义协议必须扩展 kbSafeUrlTransform 白名单且危险协议仍阻断；渲染管线改动配双链回归 |
| 9 | Git Bash/PowerShell 转义坑、分列基线数凭记忆低报 | 工具链与纪律执行 | 脚本落盘 .ps1 以 -File 执行；taskkill 用 PowerShell Stop-Process；**测试计数一律实跑/grep，禁凭记忆** |
| 10 | 生成式代码沉默逻辑错误（失效模式目录 §2，最致命） | 未覆盖行为悄悄算错 | 新功能验收必含：未覆盖行为定向测试 + 错误/边界/超时分支穷举（失效模式目录 §1）+ 独立验证者只看 diff + 验收标准复核 |

**浮层/对话框专项纪律**（C75 与既有 Esc 层序教训合并）：新浮层必须登记 Esc 层序（最上层先关）；编辑态 Esc 三选确认口径（用户裁定：数据保护优先）；浮层在开时收到重复请求须配对应答而非超时强关（BugFix #2 语义升级，main/index.ts:310-313）。

## 5. AI 能力技术边界方案

前提约束：纯本地优先（应用自身行为绝不出网）、零新增依赖、MCP 双端同源。三种接入形态对比：

| 形态 | 机制 | 出网边界 | 密钥管理 | 工作量 | 风险 | 用户价值 |
|---|---|---|---|---|---|---|
| ① 经既有 MCP 通道由外部 Agent 承担 | 外部 Agent（ZCode/Claude 等）经 stdio 或 127.0.0.1:37321 HTTP 接 14 工具；检索/摘要/问答/写作全由外部 Agent 的智能承担，应用只提供数据面 | 应用零出网；出网决策完全在外部 Agent 侧 | 应用不接触任何 AI 密钥 | 极低（工具面已就绪；可按需补只读工具，如批量取笔记上下文） | 低 | 高——本轮已实证：本文档即外部 Agent 经此数据面产出 |
| ② 应用内用户自配 OpenAI 兼容端点 | 设置新增 ai 段（baseUrl/apiKey/model）；原生 fetch + ReadableStream 解析 SSE 行实现流式（平台能力，零依赖）；渲染层展示 | **用户显式启用才出网**；仅发送用户明确选中的内容（当前笔记/检索命中），发送前请求预览披露 | apiKey 存 userData/config.json 敏感段（渲染层永不见真实值，「省略=保持」语义，siyuan Token 同款 ipc.ts:303-307；AppConfigPublic 脱敏先例）；**绝不入 .kbmeta**（.kbmeta 随库走会被备份/同步带出，backup-service.ts:8-11 白名单含 .kbmeta 的 prefs/siyuan-sync 两文件与 templates/ 整树） | 中（设置面板 + 流式解析 + 披露交互） | 中：密钥明文落盘（与思源 Token 同族现状，需设置页明示）；出网与本地优先定位冲突需显式知情 | 中——应用内即用，但能力受限于单端点 |
| ③ 仅本地启发式（不做真 AI） | 基于既有倒排索引 + wiki 链接图做：相关笔记推荐（共链/共标签）、检索结果重排（标题/标签命中加权已有雏形 index.ts:202-209）、待办/链接健康度汇总 | 零出网 | 无密钥 | 低-中 | 极低 | 中——能力上限低但完全合规 |

**裁定建议**：
- **主形态 ①**：MCP 通道是本项目 AI 能力的既有正确姿势——数据面与应用面解耦，外部模型迭代红利免费获得，应用零风险。本轮若 PM 池有「AI 相关」特性，优先翻译为「MCP 工具面补强」（只读优先）。
- **辅形态 ③**：作为应用内体验增强（推荐/重排），零边界风险，可与 ① 叠加。
- **形态 ② 仅作用户显式 opt-in 的可选设置**：默认关闭；开启即披露「内容将发送至你配置的端点」；密钥纪律如上。若 PM 池强需求落地，按 §3 框架评级并单独走 OQ 裁定（密钥存储位置属数据边界事项，须用户复核）。

**数据边界绝对清单**（任何 AI 特性不得违反）：
1. 应用自身行为永不主动出网——现存唯一对外网络行为是用户配置的思源同步（siyuan-client）与 yt-dlp 引擎下载（用户触发的媒体获取），均为用户显式配置/触发；
2. MCP 服务仅绑定 127.0.0.1（server.ts:197-201），不暴露局域网；
3. 笔记正文/媒体/.kbmeta 不出本地，除非用户显式触达外部端点（思源同步 = 用户配置远端；AI 端点 = 形态 ② opt-in）；
4. 密钥类只存 userData（机器本地、Git 不追踪、不进备份白名单），绝不进知识库根目录。

## 6. P0 规则符合性与图标治理建议

1. **禁 emoji 作功能图标**：本文档全文无 emoji。现状盘点——现有代码存在 **11 处 emoji/符号图标**（v0.11.0 时期遗留，早于本轮 P0 规则生效）：ItemList.tsx:65/364/413/472/559、Sidebar.tsx:130、CommandPalette.tsx:204、FilterPanel.tsx:78、HistoryPanel.tsx:135（符号 ⟲）、TemplateDialog.tsx:110、ViewerEditor.tsx:332。治理建议：本轮设一个专项迭代（或并入批 1 地基迭代）以**内联 SVG 单套图标**统一替换（零依赖：手写 SVG path 组件，锁定一套不混用——角色规范 P0 第 1 条要求架构师锁定 SVG 图标库；在零新增依赖约束下「库」即仓库内自有图标模块，建议落 `src/renderer/lib/icons.tsx` 或组件目录单文件）；替换属纯视觉改动，须过 tokens/暗色走查，不触碰行为基线。
2. **禁紫粉渐变主视觉**：现有主色青绿 #0d9488 体系（global.css:28-45）保持不动；本轮任何新视觉方案不得引入紫色→粉色渐变。标签色板中 violet/pink 两键（constants.ts:141）为数据色非主视觉，不在此限。
3. **禁 AI 模板味内容**：本文档所有结论均挂源码证据或记忆文档条目；Spec/设计阶段沿用「点名文件 + 内嵌已知坑 + 端到端验证收尾」的规格即契约标准。

## 7. 技术约束清单（本轮 20 迭代全程有效）

1. 零新增 npm 依赖（红线；豁免流程见 §2 方案 C）；
2. 数据格式兼容：front-matter 键序 FRONTMATTER_KEYS 稳定（constants.ts:70-80）、.kbmeta 结构版本化 + 读齐迁移、INDEX_FILE_VERSION 变更须评估全量重建；
3. 写入三纪律：原子写（tmp+rename，SafeFs 统一）、mtime 乐观锁（跨进程一致性的唯一兜底，safe-fs.ts:99 注释）、路径穿越防护（assertNoTraversal 全入口，safe-fs.ts:67-90）；
4. MCP 双端同源：写路径必过 core 服务；共享逻辑进 shared 纯函数；MCP 进程不接触应用配置与 Token；
5. core 层纯 Node 零 Electron（ipc-contract 结构断言守护）；依赖方向 core→shared 合法、renderer 不反向 import core；
6. 测试纪律：受保护基线零弱化；每迭代一特性一提交；测试计数实跑/grep 为准；CDP 测试口径按 §4 #5；
7. 发布纪律（用户既定裁定）：每批一个安装包、仅 v0.20.0 装机、每迭代提交+推送；
8. P0 三规则（§6）；
9. 单文件组织规范 ≤300 行、单一职责、入口只装配（角色规范代码组织引用；现状 store.ts 120KB / global.css 94KB 为历史大文件，新功能**不得继续向其中堆砌**，应拆新文件——siyuan-sync-engine.ts 93KB 同为存量豁免，新增按规范执行）。

## 8. 交接说明（Phase 2 口径）

- 本文档 §1 为现状唯一事实源（源码实读 + 行号锚点）；§2-§5 为决策框架，Spec 阶段逐特性引用评级；
- 不产出 openapi.yaml（§0 口径）；若批 1 前需要正式选型留痕，可从 §2 裁定建议提取为 ADR 存入 `deliverables/expert-team-20/docs/decisions/`（DECISION-LOG.md 先例）；
- PM 功能池到位后，本框架（§3）即可直接开评；评级中触发「高」风险档或「变更」数据档的特性，须回架构师复核一次再进批次。