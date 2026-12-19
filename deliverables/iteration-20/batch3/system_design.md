# 本地知识库 · 批次 3（v0.10.0 组织与安全）系统设计

> 角色：S2 架构师（高见远）｜日期：2026-12-19｜状态：可交 S3/S4 实施
> 输入：`deliverables/iteration-20/batch3/prd.md`（9 条 OQ 已全部由主理人代理裁定，§6 决策记录为最终依据；§5 事实基线 12 条为源码核实结论）、批次 1/2 先例（`batch1/system_design.md`、`batch2/system_design.md` 结构照此）、开工前源码实读（本文所有行号与结论均基于 v0.9.0 已交付基线的工作区）
> 同目录附图：`class-diagram.mermaid`（§3 类图独立文件）、`sequence-diagram.mermaid`（§4 主干时序独立文件）

---

## Part A：系统设计

### 1. 实现方案

#### 1.1 范围与基线

- 批次范围：5 个迭代 = 5 次 git 提交，按施工顺序 ①C01 双向链接与反链面板（T01）→ ②C05 本地版本历史快照（T02）→ ③C04 笔记模板（T03）→ ④C27 批量操作撤销（T04，与 C05 快照联动）→ ⑤C28 高级搜索组合过滤（T05）。C05 先于 C27（路线图依赖：撤销 = 从任务前快照还原）。
- 基线：v0.9.0 批次 1/2 已交付（token 分区、快捷键注册表与 Esc 分层、命令面板、置顶与最近、大纲与折叠、焦点模式、悬浮预览、深色模式均在位）。Electron 33 + electron-vite + React 18 + TypeScript + vitest；`global.css` 单文件 token 分区 + `[data-theme="dark"]` 覆盖分区在位；渲染层自研 CSS。
- 硬约束（全批次生效，主理人指令）：**零新增 npm 依赖**；**不更改既有设置（只增）**；**新增落盘只增不改**——`.kbmeta/history/`、`.kbmeta/templates/` 为新建目录，`notes/`、`media/`、`.trash/`、`.kbmeta/prefs.json`、`siyuan-sync.json` 等既有目录与文件语义不动；**C01 零写文件零 IPC**（渲染层纯内存）；**思源推送零 `((块引用))` 语义**（OQ3 基线，推送侧 wiki/相对链接普通文本透传、零新增属性）；**会话态不落盘**（C27 撤销态）；**Esc 层序插入须同步设计序表与单测清单**；迭代期不动 `package.json`/`CHANGELOG`。
- 每迭代完成判定基线：`npm run typecheck` 通过 + `npm test` 全量绿（v0.9.0 既有基线用例不回归 + 本批新增用例）+ 一次中文 conventional 提交 + 隔离手工验证项写入提交说明。

#### 1.2 总体方案与架构模式

批次 3 的五个特性沿用既有三层模式，按「纯逻辑下沉渲染层、新存储走 core 服务 + `.kbmeta/` 惯例、撤销走主进程编排复用 runSerial」落位：

1. **双向链接（T01/C01）**：纯函数模块 `lib/wiki-links.ts`（提取 + 标题/id 解析 + 围栏与行内代码排除 + 引用图构建，单入口引用缓存）+ 渲染接线（fence 感知的正文预处理把已解析 wiki 链接替换为合成 href，`a` 组件拦截合成 href 与站内 Markdown 链接渲染为可点击内链）+ `LinkPanel` 右侧悬浮层（与大纲同形态）。**零 IPC、零写文件、零思源改动**——引用图纯内存随 `notes` 刷新重算。
2. **版本历史（T02/C05）**：core 新服务 `HistoryService`（`.kbmeta/history/<noteId>/<ts>__<source>.md`，cap 20 淘汰、原子写、损坏降级、promise 链串行化，PrefsService 惯例全套）；自动快照接线 = `NoteService` 新增 `setHistoryHook`（**IndexWriter 依赖倒置同款模式**）+ `WriteOptions.history?: 'skip'` 旁路标志——应用保存与 MCP 写入默认触发、思源拉取覆盖与还原路径显式 skip；IPC 四频道 `history:list/read/create/restore`；`HistoryPanel` 悬浮层（列表/只读预览/还原确认）。
3. **笔记模板（T03/C04）**：内置 3 套常量 + 占位符/文件名清洗纯函数（渲染层 `lib/templates.ts` + `shared/template-name.ts` 主进程共用）+ core `TemplateService`（`.kbmeta/templates/` 扫描与写入、同名冲突 ConflictError）+ `TemplateDialog` 模态浮层（入 Esc 层序）+ IPC 两频道 `template:list/create` + 新建流程接线（note:create 复用、`pendingEditorCursor` 光标落位）。
4. **批量撤销（T04/C27）**：撤销记录 = 渲染层会话态（`lastBulkUndo`，新任务/重启即失效）；打标任务前快照 = `BulkService` 注入 HistoryService、tag 步骤变更篇显式快照（来源=bulk）；执行通道 = 主进程 `BulkManager.undo` 复用 runSerial 骨架（取消/issues/进度口径一致），trash 撤销走既有 `NoteService.restore`、tag 撤销走 HistoryService 还原路径；`bulk:undo` IPC + 结果汇总栏「撤销」按钮 + 确认框。
5. **高级过滤（T05/C28）**：纯函数模块 `lib/advanced-filter.ts`（AND 叠加、时间边界、chip 描述，媒体检测复用 `preview-text.ts` 口径新增导出）+ store 切片 `advFilter`/`advancedFilterOpen` + SearchBar「过滤」按钮与 chip 行 + `FilterPanel` 内联下挂浮层（入 Esc 层序）+ ItemList 搜索结果经内存 notes join 组合过滤。**零后端改动、零 IPC、零索引改动**。

架构模式总结：渲染层「纯函数模块（lib/）+ 组件（components/）+ store 动作（state/）」三层不变；主进程延续「ipc-handlers 薄桥 + core 服务（可注入、无 electron 依赖）」；新数据形态一律 `.kbmeta/` 子目录随库走（watcher/倒排索引/`noteFingerprint`/MCP 天然不可见，事实基线 §5-4）、笔记既有目录语义零触碰。

#### 1.3 关键设计问题定夺（对应主理人 5 个设计难点）

**D1 C01 链接解析、反链索引与内链渲染**（详见 1.4）：

- 解析纯函数 = 手写行扫描（围栏状态机复用批次 2 `headings.ts` 已验证口径 + 行内反引号跨度配对），不引 remark 系插件做提取（零新增从严口径 + 口径可单测钉死）；wiki 按标题 trim 精确匹配、**重名歧义不建链**（宁缺勿错）；Markdown 链接按 UUID basename / `notes/` 路径段解析且目标必须存在于内存笔记集（不存在不建链）；图片语法/外链/代码一律排除。
- 反链索引性能口径 = **单条目引用缓存**：`computeLinkGraph(notes)` 模块内以 `notes` 数组引用为键缓存上次结果，引用相同直接返回（O(1)）；watcher 刷新/增删改导致 `notes` 新引用时重算一次，成本 = O(Σ 全笔记 body 长度)——个人知识库规模（千级笔记、KB 级 body）为毫秒级，无需增量索引或 worker。构建位置 = `ViewerEditor` 的 `useMemo([notes])`（面板打开、按钮可见性、hover 预览三处消费同一图，天然共享缓存）。
- 内链渲染方案 = **fence 感知字符串预处理 + `a` 组件拦截**（两案对比后选择）：预处理 `transformWikiLinks(body, titleToId)` 仅对已解析（标题唯一命中）的 `[[标题]]` 替换为 `[标题](kbnote://<id>)` 合成链接，未解析/代码内/图片前缀 `![[` 一律原样保留（remark 对 `[[x]]` 本就渲染为字面文本，零回归）；`a` 组件拦截 `kbnote://` 前缀与站内 Markdown 目标（`resolveNoteHref` 纯函数判定）渲染为可点击内链。备选「rehype 插件切分文本节点」需手写 hast 子节点插入、与既有 `a`/`img` 组件口径纠缠更深，否。
- 面板形态 = 阅读区右侧悬浮层（与大纲同形态同 z-index 45 族）；**三面板（大纲/链接/历史）同屏互斥**——store 助手 `setViewerPanel(panel | null)` 开一个必关其余（PRD 倾向裁定采纳，避免右侧拥挤；互斥经助手函数收敛，三处按钮共用）。无链接（入+出均空）不显示「链接」按钮（与大纲「无标题不显示」先例一致）。

**D2 C05 HistoryService 触发点、旁路标志与 IPC**（详见 1.5）：

- 触发点四渠道与接线：① 自动——`NoteService.update` 在 `atomicWrite` 前回调 `historyHook.onBeforeOverwrite(id, previousContent, nextBody, options)`（`setHistoryHook` 晚注入，IndexWriter 同款依赖倒置；钩子异常 try/catch 仅日志，**绝不断写路径**）；应用 IPC 保存与 MCP 写入同经 NoteService 默认触发；② 去重——钩子内两条规则：`nextBody === previousBody`（纯打标/元数据变更）跳过；`nextBody === 最新快照 body`（重复内容）跳过；③ 手动——`history:create`（source=manual，恒写不去重）；④ 还原前——`restore` 内部先写 source=safety 快照再走 update。
- **思源拉取旁路**：`WriteOptions` 增 `history?: 'skip'`（只增字段），`siyuan-sync-engine.ts` 拉取覆盖点（L1877 `deps.notes.update(..., { preserveUpdatedAt: true })`）补传 `history: 'skip'`——一行增量、同步语义零变化，保持既有 `snapshotToTrash` 回收站快照独立（OQ5 裁定）；还原路径同样传 skip（安全快照已覆盖当前态，防双份）。
- **MCP 进程一致性**：`src/mcp/bin.ts` 装配 HistoryService 并 `notes.setHistoryHook(...)`（纯 Node 服务、两行接线）——「应用与 MCP 写入同经 NoteService，行为一致」的落地；MCP 进程与主进程各自写各自进程的快照文件，同库同目录天然汇合（cap 淘汰以文件名为序，跨进程竞态窗口极小且后果仅为多留/少留一份快照，可接受，登记 UNCLEAR-9）。
- 存储结构 = `.kbmeta/history/<noteId>/<ts>__<source>.md`：ts = `yyyyMMdd-HHmmss-SSS`（字典序即时间序），source ∈ `auto|manual|bulk|safety` **编码于文件名**（零 sidecar、零额外文件，快照 `.md` 内容恒为完整序列化副本）；cap `HISTORY_KEEP_MAX = 20`/篇，写后按文件名排序淘汰最旧。原子写 SafeFs.atomicWrite；目录/文件损坏静默降级（列表跳过坏项、目录不可读返回空）；promise 链串行化（PrefsService 惯例全套）。
- 还原写路径 = 快照 codec 解析 → 安全快照（safety，恒写）→ `notes.readWithMtime` → `notes.update(id, patch, mtimeMs, { history: 'skip' })`——**走正常保存链**：watcher 触发实时刷新、mtime 乐观锁冲突抛中文错误不强覆、id/createdAt/type 不可变由既有 update 保证、updatedAt 更新。
- IPC 四频道 `history:list / history:read / history:create / history:restore`（`<域>:<动作>` 惯例；list 入参 noteId 返回 `HistoryEntry[]`；read 返回快照 body；create 入参 noteId+source 可选返回 entry；restore 入参 noteId+file 返回 Note）；三处同步注册 + ipc-contract 显式断言。

**D3 C04 模板来源、对话框形态与光标落位**（详见 1.6）：

- 内置集 = **代码常量**（渲染层 `lib/templates.ts`，3 套骨架含 `{{date}}`/`{{time}}`/`{{cursor}}` 占位符），零落盘；自定义 = `.kbmeta/templates/*.md` 由 core `TemplateService` 扫描（不 watch、不索引——`.kbmeta/` 天然不可见）；文件名清洗纯函数落 `shared/template-name.ts`（渲染层展示与主进程写入**同一来源**，去路径分隔符与非法字符 `<>:"/\|?*` 及控制符、trim、限长 60 码点、空名 ValidationError）。
- 选择入口 = **命令面板动作「从模板新建」打开模态对话框**（顶栏「新建」零回归，OQ6 裁定）；对话框 `TemplateDialog` 纳入 overlayOpen 口径与 Esc 层序（tagDialog 之后插入）。
- 占位符替换纯函数 `applyPlaceholders(body, { date, time, title }) → { body, cursorOffset }`：`{{date}}`→今日 `YYYY-MM-DD`（本地时区）、`{{time}}`→`HH:mm`、`{{title}}`→笔记标题（= 模板名）、`{{cursor}}`→记录偏移并从正文移除、未知 `{{xxx}}` 原样保留。
- 新建流程 = 复用既有 `note:create`（零新写路径）：标题空以模板名为标题 → body 经替换 → `selectNote` → `store.set({ editing: true, pendingEditorCursor: cursorOffset })` → `MarkdownEditor` 挂载 effect 消费（focus + setSelectionRange + 清字段）；无 `{{cursor}}` 则偏移 0（正文起始）。
- 「保存为模板」= 命令面板动作：当前笔记 title（清洗后）+ body → `template:create`；**同名覆盖确认**：主进程存在同名且 `overwrite !== true` → ConflictError（信封 CONFLICT）→ 渲染层捕获后 `window.confirm`「将覆盖同名模板：xxx」→ 确认后 `overwrite: true` 重试（唯一潜在破坏点有确认框兜底）。

**D4 C27 撤销会话态、打标快照联动与执行通道**（详见 1.7）：

- 会话态结构 = store `lastBulkUndo: { operation: 'trash' | 'tag'; ids: string[]; snapshots: Array<{ id; file }> } | null`（不落盘；`snapshots` 仅 tag 类有值）+ `pendingBulkRequest`（任务发起时的 operation+ids，终态时据此构建撤销记录——`BulkResult` 只含 issues 不含成功清单，成功 id = 请求 id − issues id，纯函数 `buildUndoRecord` 落 `lib/bulk-undo.ts` 可单测）。失效条件：`startBulkRun` 成功发起新任务即清旧记录；应用重启天然失效（会话态）。
- 打标快照联动 = `BulkService` 构造增第三参 `history?: HistoryService | null`（可选注入，缺省行为与现状完全一致）；tag 步骤在「有变化、即将 update」前 `history.create(id, 'bulk')`——**只快照受影响篇**（跳过篇不快照，防 cap 噪音）；快照失败该篇计 fail「快照失败，无法保证可撤销」（撤销保证是打标的前置条件，不静默降级）；快照引用 `{ id, file }` 经 `BulkOutcome.undoSnapshots` → `BulkResult.undoSnapshots`（只增可选字段）随终态推送回渲染层入撤销记录。
- 移回收站撤销 = 既有 `NoteService.restore` 移回活跃区（id 不变、置顶可恢复、活跃区同 id 冲突跳过并报告——与既有批量还原口径完全一致），**不用快照还原生成新副本**（OQ8 裁定，回收站语义唯一事实源）。
- 执行通道 = **主进程方案**（定夺：渲染层直接串行调既有通道会造成 N 次 IPC 往返、取消/进度/单任务锁语义碎片化）：新增 `bulk:undo` IPC → `BulkManager.undo(payload)` 复用 runSerial 串行骨架（取消信号、单条失败计 issues 简体中文不中断、onItemDone 进度推送、终态 `bulk:progress` 推送口径一致）；`BulkOperation` 联合类型增 `'undo'`（只增；`VALID_OPERATIONS` 不变，`bulk:start` 仍拒 undo）；撤销终态 `operation: 'undo'` 经既有 `handleBulkProgress` 落 `bulkResult`（结果栏显示撤销终态清单）并清 `lastBulkUndo`。
- UI 入口 = 批量结果汇总栏（`BulkResultSummary`）「撤销」按钮（仅 `lastBulkUndo` 存在且 operation 匹配时显示）+ P1 提示文案「可撤销：批量打标（N 篇）」；点击 → `window.confirm` 明示影响（移回/恢复条数、冲突跳过策略、「还原将覆盖当前内容，还原前会自动保存安全快照」）→ 执行 → 列表/回收站实时刷新（终态推送触发既有 `refreshNotes` 链路）。

**D5 C28 组合过滤的叠加语义、Esc 层序与 UI 形态**（详见 1.8）：

- 组合语义 = **AND 叠加纯函数**：`filterHitsByAdvanced(hits, noteById, filter, sidebar)` 与 `filterNotesByAdvanced(notes, filter, sidebar)`——全文命中/全量列表经内存 `notes` join 补齐 type/tags/updatedAt/媒体（`SearchHit` 无 meta，事实基线 §5-9），再与侧栏 `filterType/filterTag`、视图规则（回收站）求交；**无文本查询时高级过滤单独作用于全量列表**（仅过滤模式）。watcher 刷新后 `notes` 新引用 → useMemo 自动复滤（实时）。
- 媒体检测 = `preview-text.ts` 新增导出 `detectMediaReferences(body): boolean`（图片语法 / `media/` 路径引用 / 音视频语法，复用该模块既有剥离正则集，口径单一来源）。
- Esc 层序插入 = `closeTopLayer` 在 tagDialog 之后、焦点模式之前插入过滤面板层；**新固定序：浮层（commandPalette → quickSwitcher → help → settings → syncPanel → linkCollector → videoSaver → exportDialog → tagDialog → advancedFilter）→ 焦点模式 → 编辑态 → 搜索态**（T03 另在 tagDialog 后插入 templateDialog，两迭代各自更新序表与 shortcuts 单测——主理人硬约束达成）。`overlayOpen` 布尔名单（App.tsx 上下文构造处）同步 +2。
- 与命令面板过滤动作的关系 = **叠加不替代**：`filter.type.*` / `filter.tag.*` 动作与侧栏过滤原样保留，高级过滤是独立叠加维度（chip 行可见可单个移除 + 清除全部）。
- UI 形态 = 搜索栏下「过滤 ▾」按钮 + 激活 chip 行 + `FilterPanel` 内联下挂浮层（非模态、绝对定位于搜索栏下方、z-index 45 族；登记 overlayOpen 与 Esc 层序）；面板内四维度控件（类型多选/标签多选/时间预设+自定义日期/媒体三态）；结果复用既有搜索命中行形态（ItemList 搜索分支）。

#### 1.4 C01 双向链接与反链面板（T01）

##### 1.4.1 解析纯函数（`src/renderer/lib/wiki-links.ts`，零依赖、node 可单测）

```ts
export interface RawBodyLink {
  kind: 'wiki' | 'markdown';
  /** wiki = [[…]] 内文本；markdown = 链接目标原文（href） */
  target: string;
  anchorText: string;
  orderIndex: number;      // 文档序（同类内从 0 起）
  lineIndex: number;       // 命中行号（摘录与 hover 定位用）
}
export interface ParsedLink { targetId: string; anchorText: string; kind: 'wiki' | 'markdown'; orderIndex: number; excerpt: string }
export interface InLinkRef { sourceId: string; sourceTitle: string; sourceType: NoteType; updatedAt: string; excerpt: string }
export interface LinkGraph {
  titleToId: Map<string, string>;        // trim 标题 → id（重名标题值为 null 表示歧义，单独存 ambiguousTitles: Set<string>）
  ambiguousTitles: Set<string>;
  noteIds: Set<string>;
  outBySource: Map<string, ParsedLink[]>;
  inByTarget: Map<string, InLinkRef[]>;
}
export function extractBodyLinks(body: string): RawBodyLink[];
export function buildLinkGraph(notes: Note[]): LinkGraph;          // 单条目引用缓存（1.3-D1）
export function transformWikiLinks(body: string, graph: LinkGraph): string;  // fence 感知预处理
export function resolveNoteHref(href: string, graph: LinkGraph): string | null; // a 组件拦截判定
```

扫描规则（行扫描状态机，口径即单测清单）：

| 规则 | 判定 |
|---|---|
| 代码围栏 | ```/~~~ 开闭状态机（批次 2 `headings.ts` 同款口径），围栏内行一律不提取 |
| 行内代码 | 逐行反引号跨度配对（成对反引号之间内容视为代码跳过；未闭合反引号至行尾视为代码——保守口径，单测钉死） |
| wiki 链接 | `\[\[([^\[\]]+)\]\]` 且前一字符非 `!`（`![[` 嵌入块属范围外，保留字面）；`[[标题\|别名]]` 不匹配（含 `\|` 即不提取，保留字面——UNCLEAR-1） |
| Markdown 链接 | `[锚文本](目标)` 且目标非 `!` 前缀（图片排除）、目标非 http(s)/mailto 等外链、目标非 `#锚点`；标题/描述图片语法整体排除 |
| 标题解析 | `target.trim()` 在 `titleToId` 精确命中且非歧义 → targetId；重名标题 → 歧义不建链（渲染保留 `[[原文]]` 字面） |
| Markdown 目标解析 | 剥离 `./`、`../` 前缀段后取 basename 去 `.md`：匹配 `UUID_PATTERN` → 候选 id；或路径含 `notes/` 段 → basename 为候选 id；候选 id 必须在 `noteIds` 内（目标不存在不建链） |
| excerpt（P1） | 命中行纯文本摘录：复用 `extractPreviewText` 口径对该行剥离语法、trim、截断 80 码点加「…」 |

`buildLinkGraph(notes)`：一次遍历构建 titleToId/ambiguousTitles/noteIds，再逐篇 `extractBodyLinks` + 解析产出 outBySource 与反向 inByTarget；**自引用**（笔记链接自身）在出链与入链两节均出现（引用图忠实口径，单测钉死）；模块级单条目缓存：`lastNotes` 引用 + `lastGraph`，引用相同直接返回。

##### 1.4.2 内链渲染接线（`ViewerEditor.tsx`）

- `graph = useMemo(() => buildLinkGraph(notes), [notes])`（notes 引用变化才重算——缓存双保险）；当前笔记出链 = `graph.outBySource.get(meta.id) ?? []`、入链 = `graph.inByTarget.get(meta.id) ?? []`。
- 正文预处理：`ReactMarkdown`  children 由 `body` 改 `transformWikiLinks(body, graph)`——仅已解析 wiki 链接被替换为 `[标题](kbnote://<encodeURIComponent(id)>)`；未解析/代码内/`![[` 原样保留（remark 对 `[[x]]` 渲染为字面文本，视觉零回归）。
- `components.a` 拦截（既有媒体链接口径之前插入两分支）：① `href.startsWith('kbnote://')` → 解码 id，若 id ∈ graph.noteIds → 渲染 `<span className="wiki-link" onClick={selectNote}>`（可点击内链样式：主色系、hover 下划线）；id 已不存在（陈旧）→ 降级字面文本；② `resolveNoteHref(href, graph)` 命中站内笔记 → 同上点击跳转。外部链接与媒体链接行为**完全不变**（既有分支原样保留）。
- 点击跳转 = `void run(() => selectNote(id))`（复用既有浮层/焦点模式互斥口径——selectNote 单一入口）。
- hover 预览（P1）：内链 span `onMouseEnter` 起 400ms（`HOVER_DELAY_MS` 常量复用 `preview-text.ts`）→ 以目标笔记 `extractPreviewText` + 事件目标 rect 渲染 `HoverPreviewCard`（组件复用零改动；离开/点击/滚动清理同 ItemList 四件套模式）；仅对已解析内链生效、纯文本零媒体。

##### 1.4.3 链接面板（`LinkPanel.tsx`）与三面板互斥

- 形态：`.app-body` 内右侧绝对定位悬浮层，与 `OutlinePanel` 同款（`--surface` + `--border` + `--radius-lg` + `--shadow-lg`，宽度复用 `--layout-outline-width`，z-index 45 同族）；ViewerEditor Fragment 内条件渲染 `{linkPanelOpen && <LinkPanel … />}`。
- 内容：两节「入链（n）/ 出链（n）」；条目 = 标题 + 类型徽标（`badge-*` 家族）+ 更新时间 + excerpt（title 属性悬浮提示，P1）；点击 `selectNote`；空节显示「暂无入链」/「暂无出链」简体中文提示。
- 入口：viewer-actions 新增「🔗 链接」字符按钮（零资源原则；激活态 `.btn-panel-active` 主色系）；**入+出均空时按钮不渲染**（OQ2 裁定）。
- 三面板互斥：store 助手 `setViewerPanel(panel: 'outline' | 'links' | 'history' | null)`——打开一个必关其余三个布尔；大纲按钮（T01 改接助手）/链接按钮/历史按钮（T02）共用；`selectNote`/`clearSelection` 不重置面板开关（与折叠态重置口径区分——面板是用户显式开关）。

##### 1.4.4 思源口径与零侵入（OQ3 基线）

- 推送侧：`[[…]]` 与指向 `notes/` 的相对链接属正文内容，思源转换链零改动、按普通文本/普通链接透传——**零转换逻辑、零新增 `custom-kb-*` 属性、绝不生成 `((块引用))`**（隔离手工验证项）。
- 拉取侧：`siyuan-convert.ts` 的 `siyuan://` 降级口径（可读文本 + 「含思源块引用」issue）**零改动**。
- `noteFingerprint` 与 `siyuan-sync.json` 零影响（用户增删链接触发正常同步属既有语义）。
- 验收断言：解析/反链/跳转全程零写文件、零新增 IPC；操作前后笔记 `.md` 字节 hash 不变（单测 fixtures 钉死 + 隔离手工复核）。

##### 1.4.5 命令面板增量动作（`lib/commands.ts`）

| id | label | group | when | run |
|---|---|---|---|---|
| `links.toggle` | 切换链接面板 | 动作 | `selected !== null && !editing` | `setViewerPanel(linkPanelOpen ? null : 'links')`（面板打开时无链接的笔记 run 后 no-op——按钮隐藏口径的面板侧兜底，克制不引入 graph 依赖） |

#### 1.5 C05 本地版本历史快照（T02）

##### 1.5.1 存储层（`src/core/history-service.ts`）

```ts
export type HistorySource = 'auto' | 'manual' | 'bulk' | 'safety';
export interface HistoryEntry { file: string; ts: string; source: HistorySource; bytes: number } // ts = ISO 8601

export class HistoryService {
  constructor(kbRoot: string, notes: NoteService, opts?: { fs?: SafeFs });
  async list(noteId: string): Promise<HistoryEntry[]>;                 // 倒序（新→旧）；目录缺失/损坏 → []
  async read(noteId: string, file: string): Promise<string>;           // 快照 body（codec 解析；缺失/损坏 → NotFoundError）
  async create(noteId: string, source?: HistorySource): Promise<HistoryEntry>; // 手动/批量/安全快照恒写（不去重）
  async restore(noteId: string, file: string): Promise<Note>;          // 安全快照 → update(history:'skip')；ConflictError 透传
  async onBeforeOverwrite(id: string, previousContent: string, nextBody: string, opts: WriteOptions): Promise<void>; // NoteHistoryHook 实现
  async stats(): Promise<HistoryStats>;                                // P1 存储体检：dirs/files/bytes/orphanIds
}
```

- 文件名 = `<yyyyMMdd-HHmmss-SSS>__<source>.md`（字典序即时间序；同毫秒冲突追加序号 `-2`/`-3` 至不冲突——promise 链串行化下窗口极小）；source 中文标签映射在渲染层（自动/手动/批量/还原前）。
- cap 淘汰：`create`/`onBeforeOverwrite` 写后列目录，> `HISTORY_KEEP_MAX`（20，`shared/constants.ts`）按文件名序删最旧（`fsp.unlink`，删除失败静默不阻断）。
- 自动快照去重规则（`onBeforeOverwrite`）：`opts.history === 'skip'` → 直接返回；`nextBody === previousContent 的 body`（纯元数据变更）→ 跳过；`nextBody === 最新快照 body`（读最新一份 codec 解析比对）→ 跳过；否则写 `previousContent` 全文为 source=auto 快照。**钩子全程 try/catch 由 NoteService 侧兜底**（服务内部 IO 错误向上抛给 NoteService 捕获日志——快照失败绝不断主写路径）。
- 容错与惯例全套（PrefsService 同款）：原子写 `SafeFs.atomicWrite`；目录不可读 → 空列表；单文件损坏 → 列表跳过该条目、read 抛 NotFoundError；promise 链串行化；纯 Node 零 electron（ipc-contract 显式断言）。
- 写权限归属登记：`.kbmeta/history/` 归 HistoryService 独占（bulk-service「不写 .kbmeta/」头注明细指同步记录，不受影响；bulk 快照经注入的 HistoryService 方法写入，不直接触碰目录）。
- `restore` 序列：读快照文件（缺失/损坏 NotFoundError 中文）→ codec 解析 → 读当前笔记全文 → `create(noteId, 'safety')`（恒写安全快照）→ `notes.readWithMtime(id)` → `notes.update(id, { meta: 快照可变 meta（title/tags/url/summary/favicon）, body: 快照 body }, mtimeMs, { history: 'skip' })`——id/type/createdAt 不可变由既有 update 保证；ConflictError 中文透传不强覆；watcher 天然触发（写 `notes/<id>.md`）。

##### 1.5.2 NoteService 钩子接线（最小增量）

- `WriteOptions` 增 `history?: 'skip'`（可选字段，缺省 = 自动快照语义；只增不改既有字段）。
- 新增接口与注入（IndexWriter 同款模式）：

```ts
export interface NoteHistoryHook {
  onBeforeOverwrite(id: string, previousContent: string, nextBody: string, options?: WriteOptions): Promise<void>;
}
// NoteService：private historyHook: NoteHistoryHook | null = null; setHistoryHook(h: NoteHistoryHook | null): void
```

- `update` 在 `requireNoteAbsPath` + `readWithMtime` 之后、`atomicWrite` 之前：`if (this.historyHook) { try { await this.historyHook.onBeforeOverwrite(id, content, body, options); } catch (err) { console.error(...) } }`（`content` 为磁盘当前完整序列化文本、`body` 为即将写入的正文——钩子两态齐备）。
- `create` 不挂钩子（新建无前态可快照）。
- 装配：`createCoreServices` 增 `history = new HistoryService(kbRoot, notes)`（notes 先建、history 后建、`notes.setHistoryHook(history)` 晚注入——与 `notes.setIndexWriter(search)` 同序惯例）；`CoreServiceBundle` 增 `history` 字段；`rebuildVault` 随 kbRoot 自动跟随。
- 思源旁路：`siyuan-sync-engine.ts` L1877 拉取覆盖点 `deps.notes.update(noteId, patch, mtimeMs, { preserveUpdatedAt: true, history: 'skip' })`（一行增量；该路径既有 `snapshotToTrash` 回收站快照不变，两套快照语义并存互不干扰）。
- MCP 旁路对齐：`src/mcp/bin.ts` 装配 `new HistoryService(root, notes)` + `notes.setHistoryHook(history)`（两行；MCP update_note 由此获得与 app 一致的自动快照）。

##### 1.5.3 IPC 契约（四频道）

| 频道 | 载荷 → 响应 | handlers 委托 |
|---|---|---|
| `history:list` | `{ noteId }` → `HistoryEntry[]` | `ctx.services.history.list(noteId)` |
| `history:read` | `{ noteId, file }` → `{ body: string }` | `ctx.services.history.read(noteId, file)` |
| `history:create` | `{ noteId, source? }` → `HistoryEntry` | `ctx.services.history.create(noteId, source)` |
| `history:restore` | `{ noteId, file }` → `Note` | `ctx.services.history.restore(noteId, file)` |

- noteId 非法（非 UUID）→ ValidationError 信封；file 含路径分隔符或 `..` → ValidationError（防目录穿越，主进程侧清洗校验）；缺失/损坏 → NotFoundError 中文。
- `shared/ipc.ts`：IPC 常量 4 枚 + `KbApi` 方法 `historyList/historyRead/historyCreate/historyRestore` + 载荷类型（`HistoryNotePayload`/`HistoryReadPayload`/`HistoryCreatePayload`/`HistoryRestorePayload`）；`shared/types.ts`：`HistorySource`/`HistoryEntry`/`HistoryStats`（跨进程契约）；`shared/constants.ts`：`HISTORY_DIR = 'history'`、`HISTORY_KEEP_MAX = 20`。
- preload 白名单 4 方法（纯 invoke 转发）；ipc-handlers 4 个 `handle()`；`ipc-contract.test.ts` 循环自动覆盖 + 显式断言 describe（线名钉死、委托 `ctx.services.history.*`、`core/history-service.ts` 不 import electron）。

##### 1.5.4 UI（`HistoryPanel.tsx` + viewer-actions）

- viewer-actions 新增两字符按钮：「⟲ 历史」（面板开关，激活态主色）与「💾 快照」（点击 `history:create(noteId, 'manual')` → statusMessage「已保存快照」，失败落状态栏）。
- 面板：`.app-body` 右侧悬浮层（与大纲/链接同形态同 z-index 45，三面板互斥经 `setViewerPanel`）；列表条目 = 时间（`ts` 本地化 `MM-DD HH:mm:ss`）+ 字节数（KB 一位小数）+ 来源徽标（自动/手动/批量/还原前，`badge-*` 家族新类 token 化）；选中条目 → **只读预览**：`history:read` 返回 body 以 `markdown-body` 风格 ReactMarkdown 渲染（面板内滚动区，零媒体加载口径同正文）；「还原到此版本」→ `window.confirm('还原到 <时间> 版本？当前内容将被覆盖；还原前会自动保存当前版本为安全快照。')` → `history:restore` → statusMessage + `selectNote(id)` 重载 + 历史列表刷新（面板本地态重拉）；「保存快照」按钮同面板内（与 viewer-actions 入口同动作）。
- 面板打开时拉 `history:list`（本地 state，不入全局 store——瞬态 UI 态惯例）；失败静默显示空态 + 重试提示。
- P1 存储体检：`StorageReport` 增可选 `history?: HistoryStats`（篇数/份数/字节数/孤儿目录 id 清单）；`StorageService.stats` 增快照目录扫描（孤儿 = `.kbmeta/history/` 子目录 id 在 notes/ 与 .trash/ 均不存在——**仅列清单不自动删除**，OQ4 保守裁定）；设置页存储体检面板增一行摘要。

#### 1.6 C04 笔记模板（T03）

##### 1.6.1 纯函数与常量

- `src/renderer/lib/templates.ts`：

```ts
export interface TemplateDef { name: string; body: string }        // 内置集成员
export const BUILTIN_TEMPLATES: readonly TemplateDef[];            // 会议纪要 / 周报 / 读书笔记（各含结构化小节与 {{date}}/{{time}}/{{cursor}}）
export interface TemplateDraft { body: string; cursorOffset: number }
export function applyPlaceholders(body: string, ctx: { date: string; time: string; title: string }): TemplateDraft;
```

- `{{date}}` → 本地时区 `YYYY-MM-DD`；`{{time}}` → `HH:mm`；`{{title}}` → 传入标题；`{{cursor}}` → 记录首个出现的码点偏移并从正文移除；未知 `{{xxx}}` 原样保留（正则只匹配已知四枚，天然不吞）；多占位符共存正确。
- `src/shared/template-name.ts`：`sanitizeTemplateFileName(raw: string): string`——去路径分隔符与 `<>:"/\|?*` 及控制字符、trim、限长 60 码点、空串抛 ValidationError（中文）；渲染层（展示/保存为模板）与主进程（TemplateService 写入）**同一来源**；同文件附 `TEMPLATE_NAME_MAX = 60` 常量。

##### 1.6.2 core 服务与 IPC

- `src/core/template-service.ts`（纯 Node、PrefsService 容错惯例）：`.kbmeta/templates/` 目录缺失 → 空列表；只收 `*.md`；单文件读失败跳过；`list(): Promise<TemplateEntry[]>`（`{ name, bytes, body }`——模板 KB 级小文件，list 携带 body 避免新增 template:read 频道，UNCLEAR-4）；`create(name, content, overwrite?: boolean)`：清洗名 → 原子写；同名存在且 `overwrite !== true` → ConflictError「已存在同名模板：<名>，确认覆盖？」。
- IPC 两频道：`template:list`（无参 → `TemplateEntry[]`）、`template:create`（`{ name, content, overwrite? }` → `{ name: string }`）；三处注册 + 契约测试显式断言（同 history 惯例）。
- 装配：`CoreServiceBundle.templates`；`createCoreServices` 增 `new TemplateService(kbRoot)`。

##### 1.6.3 模板对话框与新建流程

- `TemplateDialog.tsx`：模态浮层（`modal-mask` + `--layout-modal-width` 480px 家族）；分组「内置」/「我的模板（.kbmeta/templates/）」；条目 = 名称 + 摘要行（内置为常量描述文案）；打开时拉 `template:list`（自定义组）；P1 关键字过滤复用 `fuzzy.ts`；store 布尔 `templateDialogOpen`（入 overlayOpen 名单与 Esc 层序——tagDialog 之后插入）。
- 选定 → store 动作 `createNoteFromTemplate(template: { name; body })`：`title = name` → `applyPlaceholders(body, { date, time, title: name })` → `kb.createNote`（复用 note:create）→ `refreshNotes` → `selectNote(id)` → `store.set({ editing: true, pendingEditorCursor: draft.cursorOffset })` → 关对话框。
- 光标落位：store 字段 `pendingEditorCursor: number | null`（初值 null，会话态）；`MarkdownEditor` 新增 effect：`editing` 为真且字段非 null → textarea focus + `setSelectionRange(offset, offset)`（滚动到视口）→ `store.set({ pendingEditorCursor: null })`（一次性消费；普通「新建」/「编辑」路径字段恒 null 零影响）。
- 「保存为模板」动作 `template.save`：当前笔记 → `sanitizeTemplateFileName(meta.title)` 清洗（失败落状态栏）→ `kb.templateCreate`；捕获 ConflictError → `window.confirm('将覆盖同名模板：「xxx」，是否继续？')` → 确认则 `overwrite: true` 重试 → statusMessage「已保存为模板」。
- 命令面板动作：`template.new`「从模板新建」（keywords 模板/template/新建）、`template.save`「保存为模板」（when `selected !== null`）。
- 顶栏「新建」按钮**零回归**（仍 = `createBlankNote` 空白笔记，OQ6 裁定）。

#### 1.7 C27 批量操作撤销（T04）

##### 1.7.1 会话态与纯函数（`src/renderer/lib/bulk-undo.ts` + store）

```ts
export interface BulkUndoRecord { operation: 'trash' | 'tag'; ids: string[]; snapshots: Array<{ id: string; file: string }> }
export function buildUndoRecord(request: { operation: BulkOperation; ids: string[] }, result: BulkResult): BulkUndoRecord | null;
export function undoConfirmText(record: BulkUndoRecord): string;   // 确认框文案（条数 + 冲突策略 + 安全快照提示）
export function undoHintText(result: BulkResult): string | null;   // P1「可撤销：批量打标（N 篇）」提示
```

- `buildUndoRecord`：仅 `trash`/`tag` 且 `successCount > 0` 时构建；成功 id = 请求 ids − issues（skip+fail）id 集（保持请求序）；tag 类 snapshots = `result.undoSnapshots ?? []` 且与成功 id 对齐校验（不齐以 snapshots 为准——快照是还原的唯一依据）；trash 类 snapshots = []。
- store：`lastBulkUndo: BulkUndoRecord | null`（初值 null，会话态不落盘——`exportLastDir` 先例注释同款登记）；`pendingBulkRequest: { operation: BulkOperation; ids: string[] } | null`。
- 接线：`startBulkRun` 成功后 `pendingBulkRequest = { operation, ids }` 且 **`lastBulkUndo = null`**（新任务开始旧撤销失效）；`handleBulkProgress` 终态——`operation === 'undo'`：落 `bulkResult` + 清 `lastBulkUndo` + 清 `pendingBulkRequest`；`operation ∈ {trash, tag}`：`lastBulkUndo = buildUndoRecord(pendingBulkRequest, result)` + 清 `pendingBulkRequest`。应用重启天然失效（内存态）。
- `bulkUndo()` 动作：`kb.bulkUndo({ operation, ids, snapshots })`（fire 即返回，终态经 bulk:progress 推送——与 bulkStart 同构）；发起失败落状态栏。

##### 1.7.2 主进程编排（BulkService 注入 + BulkManager.undo）

- `BulkService` 构造增第三参 `history?: HistoryService | null`（缺省 null，既有行为零变化；fixtures 与 ipc-handlers 装配处同步传入）；tag 步骤：计算 `next` 有变化 → **update 之前** `await this.history.create(id, 'bulk')`（history 未注入或快照失败 → 该篇 fail「快照失败，无法保证可撤销」，不静默）→ update；成功篇的 `{ id, file }` 收集入 `outcome.undoSnapshots`（`BulkOutcome` 增可选字段）。
- `BulkManager`：`BulkServices` 接口增 `history: HistoryService`；`makeServices` 传入；`run` 的 tag 分支把 `outcome.undoSnapshots` 复制入 `result`；新增 `undo(payload: BulkUndoPayload)`：

```ts
async undo(payload: { operation: 'trash' | 'tag'; ids: string[]; snapshots: Array<{ id; file }> }): Promise<{ runId: string; total: number }>
```

- 校验：operation ∈ {trash, tag}、ids/snapshots 非空（tag 以 snapshots 为准）、单任务锁（与 start 同一 `current` 占用——撤销与批量任务互斥）；立即返回 `{ runId, total }`，执行异步。
- 执行复用 `runSerial` 骨架：trash → 逐 id `notes.restore(id)`（ValidationError「笔记已存在」→ skip 报告；NotFoundError → fail）；tag → 逐 ref `history.restore(id, file)`（ConflictError → fail「笔记已被其他程序修改」中文；缺失快照 → fail）；取消信号逐条检查、单条失败计 issues 不中断、onItemDone 进度推送、已完成部分保留——**终态口径与既有批量任务完全一致**。
- 终态推送：`bulk:progress` 载荷 `operation: 'undo'`（`BulkOperation` 联合类型增 `'undo'`，只增；`VALID_OPERATIONS` 不变）+ result `{ operation: 'undo', successCount, skipCount, failCount, issues }` + message（「撤销完成：还原 N 篇 · 跳过 M · 失败 K」/ trash 口径「已移回 N 条…」）。
- 纪律守住：撤销通道经 NoteService/HistoryService 公共路径，不绕过直接改文件、不调同步模块（bulk-service 头注纪律同款）；不写 `.kbmeta/` 直接 IO（快照经注入服务）。

##### 1.7.3 UI（BulkActionBar）

- `OPERATION_LABEL` 增 `undo: '撤销'`；`BulkResultSummary`：`lastBulkUndo !== null && result.operation === lastBulkUndo.operation` 时显示「撤销」按钮 + P1 提示文案（`undoHintText`）；点击 → `window.confirm(undoConfirmText(record))`（tag：「将把 N 篇笔记的标签恢复为操作前状态；还原将覆盖当前内容，还原前会自动保存安全快照。」trash：「将把 N 篇笔记移回活跃区；活跃区已存在同 id 笔记的条目将被跳过。」）→ 确认 → `void run(bulkUndo)`；取消不执行。
- 撤销终态：终态推送落 `bulkResult`（operation 'undo'）→ 结果栏显示撤销成功/跳过/失败清单（既有 BulkResultSummary 形态复用）；`lastBulkUndo` 已清 → 撤销按钮消失（一次性语义）。
- 导出/还原任务结果栏无撤销按钮（`lastBulkUndo` 恒 null——buildUndoRecord 只对 trash/tag 构建）。

#### 1.8 C28 高级搜索组合过滤（T05）

##### 1.8.1 纯函数（`src/renderer/lib/advanced-filter.ts`，零依赖）

```ts
export type MediaMode = 'all' | 'with' | 'without';
export type TimePreset = 'today' | '7d' | '30d' | 'custom';
export interface AdvancedFilterState {
  types: NoteType[];                       // 多选，空 = 不限
  tags: string[];                          // 多选，空 = 不限
  timePreset: TimePreset | null;           // null = 不限
  customFrom: string | null;               // 自定义起始（YYYY-MM-DD，本地日界）
  customTo: string | null;                 // 自定义结束（含当日）
  media: MediaMode;                        // 默认 'all'
}
export const EMPTY_ADV_FILTER: AdvancedFilterState;
export function isFilterEmpty(f: AdvancedFilterState): boolean;
export function timeRangeBounds(f: AdvancedFilterState, now: Date): [number, number] | null;  // 本地时区毫秒界；null = 不限
export function matchesAdvancedFilter(note: Note, f: AdvancedFilterState, now?: Date): boolean;
export function filterHitsByAdvanced(hits: SearchHit[], noteById: Map<string, Note>, f: AdvancedFilterState, sidebar: { filterType: NoteType | null; filterTag: string | null }, now?: Date): SearchHit[];
export function filterNotesByAdvanced(notes: Note[], f: AdvancedFilterState, sidebar: { filterType; filterTag }, now?: Date): Note[];
export function activeFilterChips(f: AdvancedFilterState): Array<{ key: string; label: string }>;  // chip 行描述（纯函数）
```

- AND 语义：类型（命中 types 任一即过，空 = 全过）∧ 标签（note.tags 含全部选中？——**裁定：含任一即过**（与侧栏单选语义对齐的多选并集口径，单测钉死）∧ 时间（updatedAt ∈ 界内）∧ 媒体（`detectMediaReferences(note.body)` 按 mode 判定）。
- 时间边界（本地时区）：`today` = 今日 00:00:00.000 起；`7d`/`30d` = 自 `now` 起向前推 7/30 个 24h 滚动窗；`custom` = from 日 00:00 至 to 日 23:59:59.999（含两端当日）；`updatedAt` 为 ISO UTC 字符串按 `Date.parse` 比较。当日 0 点、跨月、跨年边界单测钉死。
- 媒体检测：`preview-text.ts` 新增导出 `detectMediaReferences(body): boolean`——图片语法 `![…](…)`、`(\./)?media/` 路径引用、音视频扩展名语法（复用该模块既有剥离正则集，口径单一来源）；preview-text 测试增量。
- 组合叠加：`filterHitsByAdvanced` = hits 逐条经 `noteById.get(id)` join（陈旧命中笔记不存在 → 保留原 hit 还是剔除？——**裁定：剔除**（无法验证 meta 的命中不进入组合结果，纯过滤模式下无此问题；单测钉死））；再经 sidebar filterType/filterTag 交集（PRD「∩ 既有侧栏过滤」明示；现状搜索模式未叠加侧栏过滤，本设计按 PRD 叠加——UNCLEAR-10）。`filterNotesByAdvanced` 同构作用于全量列表（仅过滤模式独立价值）。

##### 1.8.2 store 与 UI

- store：`advFilter: AdvancedFilterState`（初值 `EMPTY_ADV_FILTER`，会话态不落盘——P2 组合记忆亦不做）、`advancedFilterOpen: boolean`；动作 `setAdvFilter(patch)`（浅合并）、`removeFilterChip(key)`、`clearAdvFilter()`、`toggleAdvancedFilterPanel()`。
- `SearchBar.tsx`：输入框行尾新增「过滤 ▾」按钮（激活态主色）；下方 chip 行（`activeFilterChips` 映射，chip = 条件文本 + × 单独移除，另有「清除全部」——仅非空时渲染）；`FilterPanel` 条件渲染（内联下挂、绝对定位搜索栏下方、非模态、z-index 45 族、点击遮罩外不关闭——Esc 与按钮再点关闭）。
- `FilterPanel.tsx`：四维度控件——类型多选（图文/链接/视频/音乐 checkbox）、标签多选（store `tags` 全量 + chip 式已选）、时间（radio：不限/今天/近 7 天/近 30 天/自定义 + 自定义时两枚 `<input type="date">`）、媒体（radio：全部/含媒体/不含媒体）；变更即 `setAdvFilter`（纯内存即时重算，无防抖）。
- `ItemList.tsx`：搜索模式 = `filterHitsByAdvanced(searchHits, noteById, advFilter, {filterType, filterTag})` 结果复用既有命中行渲染（snippet 保留）；普通模式 = `filterNotesByAdvanced(notes, …)` 替代现有内联 filterType/filterTag 过滤（同一纯函数收敛，侧栏语义零变化）；空结果显示简体中文引导（「无符合过滤条件的结果」/「没有匹配的笔记」）。`computeVisibleIds` **零改动**（批量选择范围维持既有口径——UNCLEAR-6）。
- Esc 层序：`closeTopLayer` 在 tagDialog 之后、焦点模式之前插入 `if (s.advancedFilterOpen) { store.set({ advancedFilterOpen: false }); return; }`——固定序表（§8）与 shortcuts.test 清单同步更新；App.tsx `overlayOpen` 布尔名单 +1。
- 命令面板动作（P1）：`adv.filter.toggle`「切换高级过滤」（run = `toggleAdvancedFilterPanel()`）。

#### 1.9 零侵入与非回归策略

| 保护对象 | 策略 | 验证手段 |
|---|---|---|
| 笔记 `.md` 文件 | C01/C28 纯渲染层零写文件；C05 快照只写 `.kbmeta/history/`；C04 模板只写 `.kbmeta/templates/`；还原写回走既有 update 链（用户显式动作） | T01 单测 fixtures hash 断言；T02 单测：快照产生前后 `notes/` 与 `.trash/` 清单与字节 hash 不变；C01 隔离手工复核 `siyuan-sync.json` 不变 |
| 思源同步 | C01 推送/拉取链零改动（OQ3 基线：透传、零属性、零块引用）；C05 拉取覆盖 `history: 'skip'` 一行旁路、`snapshotToTrash` 不变；`noteFingerprint` 零影响 | T01/T02 单测（同步记录文件不变、指纹输出不变）+ 隔离手工（推送含内链笔记至隔离实例确认无 `((块引用))`；拉取覆盖后 history 无新条目） |
| watcher / 索引 / MCP | `.kbmeta/` 新目录对 watcher（仅 watch notes/+.trash/）、倒排索引、listAll、MCP 天然不可见（事实基线 §5-4）；还原写 `notes/` 走正常链 watcher 实时刷新 | T02 单测：MCP listAll 与索引输出不可见快照；隔离手工复核 |
| 既有设置 | 零配置段变更（本批无新 config 段——快照/模板/过滤/撤销均非用户配置项；prefs.json 结构零变更） | 既有 config-store 测试不改且通过 |
| 既有快捷键与 Esc 层序 | 零新增快捷键组合；Esc 层序仅插入 templateDialog（T03）与 advancedFilter（T05）两层，既有层相对序不变 | shortcuts.test 增量断言（新序表钉死）+ 既有断言不改且通过 |
| 批量既有语义 | `runSerial` 骨架复用不改写；`BulkService` history 为可选注入（缺省行为零变化）；撤销通道单任务锁与既有互斥 | bulk 既有测试不改且通过 + T04 增量用例 |
| 测试基线 | v0.9.0 全量用例不回归；新增测试只增不改既有断言（fixtures/ipc-contract/bulk 测试为增量扩展） | 每迭代 `npm test` 全量绿 |

#### 1.10 框架与库选型及理由

- **零新增依赖**（硬约束）：链接提取/引用图、占位符替换、文件名清洗、组合过滤、撤销记录构建全部手写纯函数（口径需精确可控且可单测）；无状态管理库（沿用 `useSyncExternalStore` 极简 store）；无图标库（🔗/⟲/💾 字符图标延续零资源原则）。
- 落位理由：渲染层纯逻辑进 `src/renderer/lib/`（先例 headings/preview-text/fuzzy）；vitest 默认 node 环境收集 `src/**/*.test.ts`——lib 测试无需 jsdom；core 服务进 `src/core/`（无 electron 依赖硬约定，ipc-contract 钉死）；渲染层与主进程共用的清洗纯函数落 `src/shared/`（先例 constants/types 跨层共用惯例）。
- 不复用 SearchService 做高级过滤：`SearchHit` 无 meta 是既有契约（事实基线 §5-9），渲染层内存 notes join 零后端改动即满足实时口径；倒排索引结构改动属范围外。
- 不复用 `snapshotToTrash` 做版本历史：回收站快照是「同步覆盖前留档 + 可还原条目」语义（新 UUID 副本），history 是「同 id 内容版本栈」语义——两套并存互不干扰（OQ5 裁定）。

#### 1.11 测试设计（vitest，逐迭代成表）

| 迭代 / 文件 | 关键用例 |
|------|----------|
| T01 `lib/__tests__/wiki-links.test.ts`（新增） | wiki 提取（`[[标题]]`、`![[` 排除、`[[x\|y]]` 不提取、多链接 orderIndex）；Markdown 站内目标识别（UUID basename、`notes/` 段、`./`/`../` 变体、目标不存在不建链）；围栏（```/~~~、开闭长度）与行内代码（成对/未闭合）排除；图片语法排除；外链（http/https/mailto）排除；标题解析（trim 精确、重名歧义不建链、大小写敏感口径）；`transformWikiLinks`（已解析替换为 kbnote href、未解析/代码内保留字面、fence 内零替换）；`resolveNoteHref`；`buildLinkGraph`（入/出链映射正确性、自引用双向、空库、陈旧 id）；**零侵入断言**：对 fixtures 库解析前后 `notes/*.md` 字节 hash 不变 |
| T02 `core/__tests__/history-service.test.ts`（新增，createTestEnv 惯例） | 快照落盘路径与内容完整性（front-matter+body 全文副本）；文件名 ts 排序与 source 解析；cap 20 淘汰最旧（连续 21 次）；自动快照去重两规则（同 body 跳过、最新快照相同跳过、纯打标元数据变更跳过）；skip 标志（拉取/还原旁路）；损坏目录/坏文件降级空态；手动/批量/安全快照恒写；还原写回（内容一致、updatedAt 更新、id/type/createdAt 不可变、mtime 冲突 ConflictError 中文、还原前 safety 快照生成）；file 路径穿越拒绝；**零侵入断言**：快照前后 `notes/`+`.trash/` 清单与 hash 不变、索引与 noteFingerprint 输出不变、MCP listAll 不可见；串行化并发收敛；stats 孤儿清单（只列不删） |
| T02 `shared/__tests__/ipc-contract.test.ts`（增量） | 既有循环自动覆盖 4 新频道；显式断言：线名钉死、handlers 委托 `ctx.services.history.*`、`core/history-service.ts` 不 import electron |
| T03 `lib/__tests__/templates.test.ts` + `shared/__tests__/template-name.test.ts`（新增） | 占位符：date/time/title 替换、`{{cursor}}` 偏移记录与移除、无标记偏移 0、未知占位符原样保留、多占位符共存、中文内容不切断；清洗：路径分隔符/非法字符/控制符去除、超长截断、空名 ValidationError、前后空白；内置集 3 套常量含必备占位符断言 |
| T03 `core/__tests__/template-service.test.ts`（新增） | list 空目录/损坏文件/非 .md 跳过容错；list 携带 body；create 写入与清洗；同名无 overwrite → ConflictError；overwrite=true 覆盖；ipc-contract 增量（两频道显式断言） |
| T03 `lib/__tests__/shortcuts.test.ts`（增量） | templateDialog 入层序断言（tagDialog 后）；overlayOpen 名单含 templateDialogOpen |
| T04 `lib/__tests__/bulk-undo.test.ts`（新增） | buildUndoRecord：trash/tag 成功 id 计算（请求 − issues）、tag snapshots 对齐、successCount=0 → null、restore/export → null；undoConfirmText 条数与策略文案；undoHintText |
| T04 `core/bulk/__tests__/bulk-service.test.ts` + `main/__tests__/bulk-manager.test.ts`（增量） | tag 步骤前快照生成（来源=bulk、跳过篇不快照、快照失败该篇 fail）；undoSnapshots 随 outcome/result 传递；BulkManager.undo：trash 移回与同 id 冲突 skip、tag 还原与 ConflictError fail、部分取消只撤成功部分、单任务锁互斥、确认取消不执行（渲染层）；撤销记录失效条件（新任务开始）；ipc-contract 增量（bulk:undo 断言） |
| T05 `lib/__tests__/advanced-filter.test.ts`（新增） | AND 叠加语义；类型/标签多选（标签任一命中口径）；时间预设与自定义边界（当日 0 点、跨月、跨年、含两端）；媒体三态（图片/视频/音频/无媒体，`detectMediaReferences` 增量用例落 preview-text.test）；与侧栏 filterType/filterTag 交集；无查询仅过滤模式；陈旧命中剔除；chip 描述与 `removeFilterChip` 状态机 |
| T05 `lib/__tests__/shortcuts.test.ts`（增量） | **Esc 新层序断言**（浮层 → templateDialog → advancedFilter → 焦点 → 编辑态 → 搜索态）；`adv.filter.toggle` 动作 |
| 既有回归（全批次） | note-service/siyuan 全部/mcp/bulk/storage/prefs/config-store/shortcuts/fuzzy/headings/preview-text/ipc-contract 既有测试不改且通过；渲染层无测试基建现状不破坏（新测试全部 node 可跑） |

---

### 2. 文件清单

标注：`[新增]` / `[修改]`；方括号内为归属迭代（跨迭代文件逐迭代标注）。路径相对项目根。**全批不改**：`package.json`、`CHANGELOG.md`、`README.md`、`electron.vite.config.ts`、`tsconfig*.json`、`src/core/vault.ts`、`src/core/vault-watcher.ts`、`src/core/safe-fs.ts`、`src/core/frontmatter.ts`、`src/core/prefs-service.ts`（prefs 结构零变更）、思源同步引擎/规划器/客户端/存储主体（仅 `siyuan-sync-engine.ts` 一行 history:'skip' 旁路）、MCP 工具主体（仅 `mcp/bin.ts` 两行钩子接线）、`src/renderer/lib/shortcuts.ts`（注册表本体零改动）。

```
knowledge-base/
└── src/
    ├── shared/
    │   ├── types.ts                       [修改][T02] HistorySource / HistoryEntry / HistoryStats / StorageReport.history
    │   │                                  [修改][T04] BulkOperation += 'undo' / BulkResult.undoSnapshots / BulkOutcome.undoSnapshots
    │   │                                  [修改][T05] AdvancedFilterState / MediaMode / TimePreset（跨层契约可选，若仅渲染层消费则落 lib——实施时以 typecheck 最小面为准）
    │   ├── constants.ts                   [修改][T02] HISTORY_DIR / HISTORY_KEEP_MAX
    │   │                                  [修改][T03] TEMPLATES_DIR
    │   ├── ipc.ts                         [修改][T02] history 4 频道 + KbApi + 载荷类型
    │   │                                  [修改][T04] BulkUndoPayload + bulk:undo 频道
    │   │                                  [修改][T03] template 2 频道 + KbApi + 载荷类型
    │   ├── template-name.ts               [新增][T03] sanitizeTemplateFileName / TEMPLATE_NAME_MAX（渲染层与主进程共用）
    │   └── __tests__/
    │       ├── ipc-contract.test.ts       [修改][T02][T03][T04] history/template/bulk:undo 频道显式断言（增量）
    │       └── template-name.test.ts      [新增][T03] 清洗纯函数
    ├── core/
    │   ├── history-service.ts             [新增][T02] .kbmeta/history/ 快照服务（list/read/create/restore/onBeforeOverwrite/stats）
    │   ├── template-service.ts            [新增][T03] .kbmeta/templates/ 扫描与写入
    │   ├── note-service.ts                [修改][T02] NoteHistoryHook + setHistoryHook + update 钩子调用 + WriteOptions.history
    │   ├── storage-service.ts             [修改][T02] P1 快照目录统计与孤儿清单
    │   ├── bulk/bulk-service.ts           [修改][T04] history 可选注入 + tag 步骤前快照 + undoSnapshots
    │   ├── siyuan/siyuan-sync-engine.ts   [修改][T02] 拉取覆盖点 history:'skip'（一行）
    │   └── __tests__/
    │       ├── fixtures.ts                [修改][T02] TestEnv 装配 history
    │       │                              [修改][T03] TestEnv 装配 templates
    │       │                              [修改][T04] BulkService 装配 history 传参
    │       ├── history-service.test.ts    [新增][T02]
    │       └── template-service.test.ts   [新增][T03]
    │   （bulk/bulk-service.test.ts        [修改][T04] 任务前快照断言（增量，位于 core/bulk/__tests__/））
    ├── main/
    │   ├── ipc-handlers.ts                [修改][T02] bundle.history 装配 + 4 频道注册
    │   │                                  [修改][T03] bundle.templates + 2 频道
    │   │                                  [修改][T04] bulk:undo 注册（BulkManager.undo 委托）
    │   ├── bulk-manager.ts                [修改][T04] BulkServices.history + undo() + tag 分支 undoSnapshots 透传
    │   └── __tests__/
    │       └── bulk-manager.test.ts       [修改][T04] undo 编排用例（增量）
    ├── mcp/
    │   └── bin.ts                         [修改][T02] HistoryService 装配 + setHistoryHook（两行，MCP 行为一致）
    ├── preload/
    │   └── index.ts                       [修改][T02] history 4 方法
    │                                      [修改][T03] template 2 方法
    │                                      [修改][T04] bulkUndo 方法
    └── renderer/
        ├── api/
        │   └── kb.ts                      [修改][T02] history 4 包装
        │                                  [修改][T03] template 2 包装
        │                                  [修改][T04] bulkUndo 包装
        ├── state/
        │   └── store.ts                   [修改][T01] linkPanelOpen + setViewerPanel 助手（三面板互斥）+ 大纲按钮改接助手
        │                                  [修改][T02] historyOpen + setViewerPanel 扩展 + saveSnapshot/restoreNote 动作
        │                                  [修改][T03] templateDialogOpen + createNoteFromTemplate + pendingEditorCursor
        │                                  [修改][T04] lastBulkUndo / pendingBulkRequest + bulkUndo + startBulkRun/handleBulkProgress 接线
        │                                  [修改][T05] advFilter / advancedFilterOpen + setAdvFilter/removeFilterChip/clearAdvFilter/toggleAdvancedFilterPanel
        ├── App.tsx                        [修改][T03] overlayOpen 名单 + templateDialogOpen、TemplateDialog 挂载
        │                                  [修改][T05] overlayOpen 名单 + advancedFilterOpen、FilterPanel 挂载点核对
        ├── lib/
        │   ├── wiki-links.ts              [新增][T01] 提取/解析/引用图/预处理/href 判定（单条目缓存）
        │   ├── templates.ts               [新增][T03] 内置集常量 + applyPlaceholders
        │   ├── bulk-undo.ts               [新增][T04] 撤销记录构建/确认文案/提示文案纯函数
        │   ├── advanced-filter.ts         [新增][T05] 组合过滤/时间边界/chip 描述纯函数
        │   ├── preview-text.ts            [修改][T05] detectMediaReferences 导出（媒体检测口径复用）
        │   ├── commands.ts                [修改][T01] links.toggle
        │   │                                  [修改][T03] template.new / template.save
        │   │                                  [修改][T05] adv.filter.toggle（P1）
        │   ├── shortcut-table.ts          [修改][T03] closeTopLayer 插入 templateDialog 层 + overlay.close label
        │   │                                  [修改][T05] closeTopLayer 插入 advancedFilter 层 + label 更新
        │   └── __tests__/
        │       ├── wiki-links.test.ts     [新增][T01]
        │       ├── templates.test.ts      [新增][T03]
        │       ├── bulk-undo.test.ts      [新增][T04]
        │       ├── advanced-filter.test.ts[新增][T05]
        │       ├── preview-text.test.ts   [修改][T05] 媒体检测增量
        │       └── shortcuts.test.ts      [修改][T03][T05] Esc 新层序断言（两次增量）
        └── components/
            ├── LinkPanel.tsx              [新增][T01] 链接悬浮面板（入链/出链两节）
            ├── HistoryPanel.tsx           [新增][T02] 历史面板（列表/只读预览/还原确认）
            ├── TemplateDialog.tsx         [新增][T03] 模板选择对话框（内置/自定义分组）
            ├── FilterPanel.tsx            [新增][T05] 内联过滤面板（四维度控件）
            ├── ViewerEditor.tsx           [修改][T01] transformWikiLinks 预处理 + a 组件拦截 + 链接按钮/面板 + hover 预览接线 + 大纲按钮改接 setViewerPanel
            │                              [修改][T02] 历史/快照按钮 + HistoryPanel 挂载 + setViewerPanel 扩展
            ├── MarkdownEditor.tsx         [修改][T03] pendingEditorCursor 消费 effect（光标落位）
            ├── SearchBar.tsx              [修改][T05] 「过滤 ▾」按钮 + chip 行 + FilterPanel 挂载
            ├── ItemList.tsx               [修改][T05] 搜索/普通模式经组合过滤纯函数收敛
            └── BulkActionBar.tsx          [修改][T04] BulkResultSummary 撤销按钮 + 确认框 + undo 终态 + OPERATION_LABEL
        └── styles/
            └── global.css                 [修改][T01] 链接面板 + 内链样式（全 token，z-index 45 族）
                                           [修改][T02] 历史面板样式（全 token）
                                           [修改][T03] 模板对话框样式（复用 modal 家族）
                                           [修改][T05] 过滤按钮/chip 行/FilterPanel 样式（全 token）
```

合计（去重）：**新增 18 个文件**（5 个 lib/shared 纯函数模块 + 4 个组件 + 2 个 core 服务 + 7 个测试文件）、**修改 29 个文件**（跨迭代文件按各迭代分别计入 §7 任务行，故任务行文件数合计 74 大于去重值）。零新增依赖；新增 IPC 频道 7 枚（history 4 + template 2 + bulk:undo 1）。

---

### 3. 数据结构与接口

> 完整类图见同目录 `class-diagram.mermaid`（内容与本节内嵌图一致）。`«模块»` 表示纯函数模块（无实例状态），`«组件»` 表示 React 组件。

```mermaid
classDiagram
    direction LR

    %% ========== C01 双向链接（T01） ==========
    class WikiLinksModule {
        <<模块 lib/wiki-links.ts>>
        +extractBodyLinks(body: string) RawBodyLink[]
        +buildLinkGraph(notes: Note[]) LinkGraph
        +transformWikiLinks(body, graph) string
        +resolveNoteHref(href, graph) string
    }
    class RawBodyLink {
        +string kind
        +string target
        +string anchorText
        +number orderIndex
        +number lineIndex
    }
    class ParsedLink {
        +string targetId
        +string anchorText
        +string kind
        +number orderIndex
        +string excerpt
    }
    class InLinkRef {
        +string sourceId
        +string sourceTitle
        +NoteType sourceType
        +string updatedAt
        +string excerpt
    }
    class LinkGraph {
        +Map titleToId
        +Set ambiguousTitles
        +Set noteIds
        +Map outBySource
        +Map inByTarget
    }
    class LinkPanel {
        <<组件>>
        +inLinks InLinkRef[]
        +outLinks ParsedLink[]
    }
    WikiLinksModule ..> RawBodyLink : 提取产出
    WikiLinksModule ..> LinkGraph : 引用图（单条目缓存）
    LinkGraph o-- ParsedLink : 出链
    LinkGraph o-- InLinkRef : 入链
    LinkPanel ..> LinkGraph : 消费当前笔记两节

    %% ========== C05 版本历史（T02） ==========
    class HistorySource {
        <<type>>
        auto | manual | bulk | safety
    }
    class HistoryEntry {
        +string file
        +string ts
        +HistorySource source
        +number bytes
    }
    class NoteHistoryHook {
        <<interface core>>
        +onBeforeOverwrite(id, previousContent, nextBody, options) Promise~void~
    }
    class HistoryService {
        -string historyDir
        -NoteService notes
        -SafeFs fs
        -Promise queue
        +list(noteId) Promise~HistoryEntry[]~
        +read(noteId, file) Promise~string~
        +create(noteId, source) Promise~HistoryEntry~
        +restore(noteId, file) Promise~Note~
        +onBeforeOverwrite(id, prev, next, opts) Promise~void~
        +stats() Promise~HistoryStats~
    }
    class TemplateService {
        -string templatesDir
        +list() Promise~TemplateEntry[]~
        +create(name, content, overwrite) Promise~TemplateEntry~
    }
    class BulkUndoRecord {
        +string operation
        +string[] ids
        +Array snapshots
    }
    class BulkUndoModule {
        <<模块 lib/bulk-undo.ts>>
        +buildUndoRecord(request, result) BulkUndoRecord
        +undoConfirmText(record) string
        +undoHintText(result) string
    }
    class AdvancedFilterModule {
        <<模块 lib/advanced-filter.ts>>
        +matchesAdvancedFilter(note, f, now) boolean
        +filterHitsByAdvanced(hits, noteById, f, sidebar, now) SearchHit[]
        +filterNotesByAdvanced(notes, f, sidebar, now) Note[]
        +timeRangeBounds(f, now) number[2]
        +activeFilterChips(f) Chip[]
    }
    class AdvancedFilterState {
        +NoteType[] types
        +string[] tags
        +TimePreset timePreset
        +string customFrom
        +string customTo
        +MediaMode media
    }
    class AppStateSlice3 {
        <<store.ts 增量字段>>
        +boolean linkPanelOpen
        +boolean historyOpen
        +boolean templateDialogOpen
        +number|null pendingEditorCursor
        +BulkUndoRecord lastBulkUndo
        +object pendingBulkRequest
        +AdvancedFilterState advFilter
        +boolean advancedFilterOpen
    }
    HistoryService ..|> NoteHistoryHook : 实现（NoteService 晚注入）
    HistoryService o-- HistoryEntry : list/create 产出
    HistoryEntry ..> HistorySource : 来源标记（文件名编码）
    BulkUndoModule ..> BulkUndoRecord : 构建
    AppStateSlice3 ..> BulkUndoRecord : lastBulkUndo 会话态
    AdvancedFilterModule ..> AdvancedFilterState : 入参
```

关键接口补充说明：

- `NoteService` 增量（T02）：`setHistoryHook(hook: NoteHistoryHook | null): void`（IndexWriter 同款晚注入）；`WriteOptions` 增 `history?: 'skip'`（缺省 = 自动快照）；`update` 钩子调用点异常 try/catch 仅日志不断写。
- `HistoryService` 构造 `(kbRoot, notes, opts?: { fs?: SafeFs })`——restore 需经 NoteService 公共写路径；`.kbmeta/history/` 写权限归本服务独占（bulk 经注入方法间接写入）。
- `BulkService` 构造增第三参 `history?: HistoryService | null`（缺省 null 零行为变化）；`BulkOutcome`/`BulkResult` 增可选 `undoSnapshots?: Array<{ id: string; file: string }>`；`BulkOperation` 增 `'undo'`（`VALID_OPERATIONS` 不变）。
- `TemplateEntry = { name: string; bytes: number; body: string }`（list 携带 body，UNCLEAR-4）；`sanitizeTemplateFileName` 落 `shared/template-name.ts` 双层共用。
- `AppState` 增量字段全部沿用既有惯例：布尔浮层字段、会话态对象字段（`exportLastDir` 先例注释登记）、数组经 `set()` 浅合并整体替换；`lastBulkUndo`/`pendingBulkRequest`/`advFilter` 均不落盘。

---

### 4. 程序调用流程

> 主干时序（C01 解析与反链零 IPC → C05 自动快照与还原 → C04 模板创建 → C27 批量撤销 → C28 组合过滤）见同目录 `sequence-diagram.mermaid`。以下给出各特性关键序列要点。

**流程一：C01 链接解析 → 反链 → 内链点击（零 IPC 边界）**

1. `refreshNotes`（watcher/增删改）→ `notes` 新引用 → `ViewerEditor` `useMemo` 调 `buildLinkGraph(notes)`（单条目缓存：引用未变 O(1) 直返）→ 当前笔记入/出链就绪。
2. 正文渲染：`transformWikiLinks(body, graph)` fence 感知预处理（已解析 `[[标题]]` → `kbnote://<id>` 合成链接）→ ReactMarkdown → `a` 组件拦截 `kbnote://` 与站内 Markdown 目标 → 内链 span（点击 `selectNote`；hover 400ms → `HoverPreviewCard` 复用）。
3. 「🔗 链接」按钮（有链接才显示）→ `setViewerPanel('links')`（三面板互斥）→ LinkPanel 入链/出链两节 → 点击跳转。
4. 全程零 `kb.*` 调用、零文件写入：笔记 `.md` 字节 hash 与 `siyuan-sync.json` 不变（验收断言）。

**流程二：C05 自动快照 → 手动快照 → 还原（含旁路与安全网）**

1. 应用保存：编辑器 doSave → `note:update` → `NoteService.update` → 读磁盘当前全文 `content` → **钩子** `historyHook.onBeforeOverwrite(id, content, nextBody, options)` → skip 标志？否 → 纯元数据变更（nextBody === prevBody）？否 → 与最新快照 body 相同？否 → `atomicWrite(.kbmeta/history/<id>/<ts>__auto.md)` → cap 20 淘汰 → 继续正常写路径（mtime 锁/原子写/索引/watcher）。
2. MCP 写入：MCP 进程内同一钩子链（bin.ts 已装配）——行为与应用一致。
3. 思源拉取覆盖：引擎传 `history: 'skip'` → 钩子直接返回；既有 `snapshotToTrash` 回收站快照不变。
4. 手动：「💾 快照」/面板按钮 → `history:create(manual)` 恒写。
5. 还原：面板选条目 → 确认框 → `history:restore` → 读快照解析 → **safety 安全快照（恒写当前态）** → `readWithMtime` → `update(patch, mtime, { history: 'skip' })` → ConflictError 中文透传不强覆 → watcher 刷新 → `selectNote` 重载 + 历史列表重拉。

**流程三：C04 模板新建与光标落位**

1. 命令面板 `template.new` → `templateDialogOpen: true` → 对话框拉 `template:list`（内置常量 + 自定义分组）。
2. 选定 → `createNoteFromTemplate`：title = 模板名 → `applyPlaceholders`（date/time/title 替换、`{{cursor}}` 记录偏移并移除）→ `note:create` → `refreshNotes` → `selectNote` → `store.set({ editing: true, pendingEditorCursor: offset })` → 关对话框。
3. `MarkdownEditor` effect 消费 `pendingEditorCursor` → textarea focus + setSelectionRange + 清字段（一次性）。
4. 「保存为模板」：清洗标题 → `template:create` → ConflictError → 确认框「将覆盖同名模板」→ `overwrite: true` 重试 → statusMessage。

**流程四：C27 批量打标 → 快照 → 撤销（会话态全链路）**

1. 勾选发起 `bulkTagSelected` → `startBulkRun`：`pendingBulkRequest = { operation:'tag', ids }`、**`lastBulkUndo = null`（旧撤销失效）** → `bulk:start`。
2. 主进程 `BulkManager.run` → `BulkService.tag` 逐篇：有变化篇 **update 前 `history.create(id, 'bulk')`**（快照失败该篇 fail）→ update（钩子因 nextBody === prevBody 去重跳过 auto）→ 成功篇 `{id, file}` 入 `undoSnapshots`。
3. 终态推送 → `handleBulkProgress`：`lastBulkUndo = buildUndoRecord(pendingBulkRequest, result)`（成功 id = 请求 − issues）→ 结果栏「撤销」按钮 + P1 提示出现。
4. 点「撤销」→ 确认框（条数/冲突策略/安全快照提示）→ `bulk:undo` → `BulkManager.undo` 复用 runSerial：逐 ref `history.restore`（safety 快照 + mtime 锁）→ 进度推送 → 终态 `operation:'undo'` → 结果栏撤销终态清单 + `lastBulkUndo = null`（一次性）。
5. 移回收站撤销：同骨架，逐 id `notes.restore`（同 id 冲突 skip 报告）——与回收站手动还原单条语义完全一致。

**流程五：C28 组合过滤即时生效**

1. 「过滤 ▾」→ `advancedFilterOpen: true` → FilterPanel 下挂；选条件 → `setAdvFilter`（纯内存）。
2. ItemList `useMemo`：搜索模式 `filterHitsByAdvanced(searchHits, noteById, advFilter, {filterType, filterTag})`；普通模式 `filterNotesByAdvanced(notes, …)` → 结果即时重渲染（watcher 刷新 notes 新引用自动复滤）。
3. chip 行 `activeFilterChips` 映射；× 单独移除 / 清除全部。
4. Esc：closeTopLayer 新序——浮层（… tagDialog → templateDialog → **advancedFilter**）→ 焦点 → 编辑态 → 搜索态。

---

### 5. Anything UNCLEAR（含所做假设）

以下各条均已按「最贴近 PRD 裁定 + 最小实现」做出假设并落入上文设计；主理人若推翻任一条，改动面已在条目内注明。

1. **`[[标题|别名]]` 别名语法不支持**：PRD 仅定义 `[[标题]]`；含 `|` 的 wiki 链接不提取、保留字面（宁缺勿错）。**假设**：支持别名属扩展需求（观察池）；若要求支持，`extractBodyLinks` 正则与解析各一行改定。
2. **自引用双向计数**：笔记链接自身时在出链与入链两节均出现（引用图忠实口径）。**假设**：不排除自引用；若要求排除，buildLinkGraph 一处过滤。
3. **链接/历史面板不入 Esc 层序**：与大纲面板先例一致（非模态悬浮层，按钮开关）；PRD 明确入层序的仅模板对话框与过滤面板。**假设**：先例一致性优先；若要求 Esc 可关，closeTopLayer 追加两行 + 序表更新。
4. **template:list 携带 body**：PRD 只列 template:list/create 两频道，模板为 KB 级小文件，list 带回 body 避免第三频道。**假设**：可接受；若模板量级增长再拆 template:read。
5. **批量打标快照失败 = 该篇 fail**：撤销保证是打标的前置条件，快照失败不静默降级为「不可撤销的打标」。**假设**：严格口径；若主理人要求「快照失败仍打标（该篇不可撤销）」，BulkService 一处降级。
6. **computeVisibleIds 零改动**：高级过滤为展示层过滤，批量「选中 ∩ 可见」范围维持既有口径（侧栏过滤级）。**假设**：PRD 未要求撤销/批量范围联动高级过滤；若要求，computeVisibleIds 增 advFilter 参数（ItemList/BulkActionBar 两处传参）。
7. **时间预设边界为本地时区**：today = 本地今日 00:00 起；7d/30d = 自 now 滚动窗；custom 含两端当日。**假设**：用户直觉口径；单测钉死边界。
8. **excerpt 粒度 = 命中行纯文本**：PRD P1「引用处前后一行摘录」以命中行剥离语法后截断 80 码点实现（前后行拼接会使面板信息过载）。**假设**：单行摘录可接受；tooltip 展示。
9. **快照文件跨进程写竞态**：主进程与 MCP 进程各自持有 HistoryService 实例写同目录，同毫秒并发窗口极小（后果仅多留/少留一份快照，cap 淘汰以文件名为序天然收敛）。**假设**：单人工具场景可接受，不引入跨进程锁。
10. **搜索模式叠加侧栏过滤是行为增量**：现状搜索模式未应用 filterType/filterTag，PRD 明示组合含「∩ 既有侧栏过滤」——本设计按 PRD 叠加。**假设**：增量符合意图；若要求搜索模式豁免侧栏过滤，filterHitsByAdvanced 的 sidebar 参数传 null 即可。
11. **陈旧搜索命中在组合过滤下剔除**：noteById 查不到的 hit 无法验证 meta，剔除优于放行。**假设**：普通列表模式无此问题；单测钉死。
12. **撤销一次性语义**：撤销完成后 `lastBulkUndo` 即清（结果栏按钮消失），不支持对同一任务重复撤销（重复撤销会二次覆盖内容）。**假设**：与「仅最近一次」裁定一致；P2 多级撤销栈留观察。
13. **历史面板只读预览不含 front-matter 编辑**：预览仅渲染 body（markdown-body 风格），meta 信息以列表条目（时间/字节/来源）表达。**假设**：PRD「只读预览」口径；diff 视图属 P2 不做。
14. **`⟲`/`💾`/`🔗` 字符图标选型**：零资源原则下的视觉裁量，S4 实施可在同族字符内微调。

---

## Part B：任务分解

### 6. 依赖包清单

```
（无新增——package.json dependencies / devDependencies 零变化）

复用既有能力：
- node:fs / node:path：HistoryService/TemplateService 目录扫描与文件读写（经 SafeFs 与常量）
- React 18 + useSyncExternalStore：store 与组件（既有，不引状态管理库）
- react-markdown 9 既有管线：历史快照只读预览复用 markdown-body 渲染口径
- Electron 33 既有通道：ipcMain.handle / ipcRenderer.invoke / contextBridge（新增 7 频道走既有信封，不新增 API 面）
- vitest：全量测试（node 环境默认收集 src/**/*.test.ts，已核实无配置 restricting）
- TypeScript（tsc --noEmit）：typecheck 门槛

手写纯函数替代方案（零依赖原则）：
- 链接提取与引用图（wiki-links.ts）：行扫描状态机 + Map 索引，不引 remark/wikilink 插件
- 占位符替换与文件名清洗（templates.ts / template-name.ts）：正则替换，不引模板引擎
- 组合过滤（advanced-filter.ts）：内存 join + 谓词叠加，不引过滤库、不动倒排索引
- 撤销记录构建（bulk-undo.ts）：集合差运算，不引状态机库
- 快照 diff（P2 范围外）：本期不做
```

### 7. 任务列表（按依赖排序，共 5 个 = 5 个迭代 = 5 次提交）

| Task ID | 名称 | 迭代（特性） | 文件数 | Dependencies | Priority |
|---------|------|:--:|:--:|--------------|----------|
| T01 | C01 双向链接与反链面板：解析纯函数 + 引用图缓存 + 内链渲染 + LinkPanel + 三面板互斥 + 面板动作 | 1 | 7 | 无 | P0 |
| T02 | C05 本地版本历史快照：HistoryService + NoteService 钩子 + 思源/MCP 接线 + IPC 4 频道 + HistoryPanel + P1 存储体检 | 2 | 18 | 无 | P0 |
| T03 | C04 笔记模板：内置集 + 占位符/清洗纯函数 + TemplateService + IPC 2 频道 + TemplateDialog + 光标落位 + 面板动作 | 3 | 20 | 无 | P0 |
| T04 | C27 批量操作撤销：BulkService 快照注入 + 会话态撤销记录 + BulkManager.undo + bulk:undo + 结果栏撤销 UI | 4 | 16 | T02 | P0 |
| T05 | C28 高级搜索组合过滤：过滤纯函数 + 媒体检测 + store 切片 + chip 行 + FilterPanel + Esc 层序插入 | 5 | 13 | 无（与 T03 共享 shortcut-table 追加面，提交顺序串行即可） | P0 |

> 文件数按 §2 清单归属迭代统计（跨迭代修改文件按各迭代分别计入，合计与 §2 去重总数有交叉，以清单为准）。五任务中仅 T04 硬依赖 T02（HistoryService 快照联动，路线图口径 C05 先于 C27）；其余任务触碰面不重叠或仅追加式共存（global.css 各迭代独立块、store 各迭代独立字段区、commands.ts 各迭代追加动作、shortcut-table 两迭代各插一层）。每任务文件数均 ≥3，无一文件一任务伪分解；无「项目基础设施」任务——零新增依赖、零配置变更，本批不存在基础设施面（批次 1/2 先例同款：T01 即特性任务）。

**T01 · C01 双向链接与反链面板（迭代 1）**

- 新增：`src/renderer/lib/wiki-links.ts`、`src/renderer/lib/__tests__/wiki-links.test.ts`、`src/renderer/components/LinkPanel.tsx`
- 修改：`src/renderer/components/ViewerEditor.tsx`（transformWikiLinks 预处理、a 组件双分支拦截、链接按钮、LinkPanel 挂载、hover 预览接线、大纲按钮改接 setViewerPanel）、`src/renderer/state/store.ts`（linkPanelOpen + setViewerPanel 助手）、`src/renderer/lib/commands.ts`（links.toggle）、`src/renderer/styles/global.css`（链接面板 + `.wiki-link` 内链样式，全 token，z-index 45 族）
- 完成判定：
  1. `npm run typecheck` 与 `npm test` 全量绿；wiki-links 单测覆盖 1.11 表 T01 行全部用例（提取/排除/解析/歧义/预处理/引用图/自引用/零侵入 hash 断言）；
  2. **零侵入验收**：解析/反链/跳转全程零写文件零 IPC（单测 fixtures hash 断言 + 隔离手工 DevTools 确认无文件变更）；笔记 `.md` 字节 hash 不变、`.kbmeta/siyuan-sync.json` 不变；
  3. 隔离手工（提交说明列明）：`[[标题]]` 与 `[x](notes/<id>.md)` 渲染为可点击内链、跳转正确；未解析 wiki 保留 `[[原文]]` 字面；代码围栏/行内代码/图片/外链行为不变；面板入链/出链与正文一致、点击跳转、空态文案正确、无链接笔记不显示按钮；三面板互斥（开一个关其余）；hover 预览 ~400ms 出卡且纯文本；
  4. **思源隔离验证**：推送含内链笔记至隔离思源实例，确认思源侧无 `((块引用))` 结构生成、无新增属性；拉取侧 `siyuan://` 降级标记口径不变；
  5. 走查：面板不挤压 840px 阅读列；样式全 token 消费（tokens.test 持续生效）；浮层零新增本地 Esc 监听约定保持。

**T02 · C05 本地版本历史快照（迭代 2）**

- 新增：`src/core/history-service.ts`、`src/core/__tests__/history-service.test.ts`、`src/renderer/components/HistoryPanel.tsx`
- 修改：`src/core/note-service.ts`（NoteHistoryHook/setHistoryHook/update 钩子/WriteOptions.history）、`src/core/siyuan/siyuan-sync-engine.ts`（拉取覆盖点 history:'skip' 一行）、`src/mcp/bin.ts`（钩子装配两行）、`src/main/ipc-handlers.ts`（bundle.history + 4 频道）、`src/shared/ipc.ts`（4 频道 + KbApi + 载荷）、`src/shared/types.ts`（HistorySource/HistoryEntry/HistoryStats/StorageReport.history）、`src/shared/constants.ts`（HISTORY_DIR/HISTORY_KEEP_MAX）、`src/preload/index.ts`（4 方法）、`src/shared/__tests__/ipc-contract.test.ts`（显式断言）、`src/core/__tests__/fixtures.ts`（装配 history）、`src/renderer/api/kb.ts`（4 包装）、`src/renderer/state/store.ts`（historyOpen + setViewerPanel 扩展 + 快照/还原动作）、`src/renderer/components/ViewerEditor.tsx`（历史/快照按钮 + 面板挂载）、`src/core/storage-service.ts`（P1 统计）、`src/renderer/styles/global.css`（历史面板样式）
- 完成判定：
  1. `npm run typecheck` 与 `npm test` 全量绿；history-service 单测覆盖 1.11 表 T02 行全部用例（落盘/cap 20 淘汰/去重两规则/skip 旁路/损坏降级/还原语义/安全快照/路径穿越拒绝/零侵入断言/串行化）；ipc-contract 显式断言通过；
  2. **零侵入验收**：快照产生前后 `notes/` 与 `.trash/` 目录清单与字节 hash 不变（快照只落 `.kbmeta/history/`）、倒排索引与 noteFingerprint 输出不变、MCP listAll 不可见快照（单测钉死）；
  3. 隔离手工（提交说明列明）：编辑保存两次 → 历史面板自动快照出现 → 手动快照来源标记正确；纯打标保存不产生 auto 快照（去重口径）；预览渲染与原文一致；还原确认框文案明示影响、还原后阅读区实时更新、还原前当前版本已成安全快照；同一笔记连续快照 21 次验证淘汰最旧；**拉取覆盖思源笔记仍走既有回收站快照（history 不新增条目）**；MCP 写入产生快照（双入口一致）；
  4. P1 存储体检：快照统计行显示（篇数/份数/字节数）；孤儿目录仅列清单不删除；
  5. 回归：思源同步/批量/MCP 既有测试不改且通过；`.kbmeta/history/` 损坏时应用正常启动（静默空态）。

**T03 · C04 笔记模板（迭代 3）**

- 新增：`src/renderer/lib/templates.ts`、`src/renderer/lib/__tests__/templates.test.ts`、`src/shared/template-name.ts`、`src/shared/__tests__/template-name.test.ts`、`src/core/template-service.ts`、`src/core/__tests__/template-service.test.ts`、`src/renderer/components/TemplateDialog.tsx`
- 修改：`src/shared/ipc.ts`（2 频道 + KbApi + 载荷）、`src/shared/constants.ts`（TEMPLATES_DIR）、`src/main/ipc-handlers.ts`（bundle.templates + 2 频道）、`src/preload/index.ts`（2 方法）、`src/shared/__tests__/ipc-contract.test.ts`（显式断言）、`src/core/__tests__/fixtures.ts`（装配 templates）、`src/renderer/api/kb.ts`（2 包装）、`src/renderer/state/store.ts`（templateDialogOpen + createNoteFromTemplate + pendingEditorCursor）、`src/renderer/components/MarkdownEditor.tsx`（光标落位 effect）、`src/renderer/lib/commands.ts`（template.new/template.save）、`src/renderer/lib/shortcut-table.ts`（closeTopLayer 插入 templateDialog 层 + overlay.close label）、`src/renderer/App.tsx`（overlayOpen 名单 + 挂载）、`src/renderer/styles/global.css`（对话框样式）
- 完成判定：
  1. `npm run typecheck` 与 `npm test` 全量绿；templates/template-name/template-service 单测覆盖 1.11 表 T03 行全部用例（占位符四枚/未知保留/清洗/容错/同名 ConflictError/overwrite）；shortcuts 测试增量断言（templateDialog 入层序）；
  2. 隔离手工（提交说明列明）：**顶栏「新建」仍为空白笔记（零回归）**；面板动作打开对话框、选定后新笔记标题=模板名、占位符已替换、`{{cursor}}` 处光标落位且标记消失、进入编辑态；自定义模板放入 `.kbmeta/templates/` 后重开对话框即时可见；「保存为模板」同名覆盖出现确认框、取消则不写；模板目录文件不出现在笔记列表/搜索/回收站；Esc 先关模板对话框再走既有层序；
  3. 走查：对话框复用 modal 家族与 token；模板目录对 watcher/索引/同步天然不可见（`.kbmeta/` 口径）；命令面板两动作 label/keywords 符合简体中文惯例。

**T04 · C27 批量操作撤销（迭代 4）**

- 新增：`src/renderer/lib/bulk-undo.ts`、`src/renderer/lib/__tests__/bulk-undo.test.ts`
- 修改：`src/shared/types.ts`（BulkOperation 'undo'/BulkResult.undoSnapshots/BulkOutcome.undoSnapshots）、`src/shared/ipc.ts`（BulkUndoPayload + bulk:undo + KbApi）、`src/core/bulk/bulk-service.ts`（history 注入 + tag 步骤前快照 + undoSnapshots）、`src/core/bulk/__tests__/bulk-service.test.ts`（增量）、`src/main/bulk-manager.ts`（BulkServices.history + undo() + tag 分支透传）、`src/main/__tests__/bulk-manager.test.ts`（增量）、`src/main/ipc-handlers.ts`（bulk:undo 注册）、`src/preload/index.ts`、`src/shared/__tests__/ipc-contract.test.ts`（增量）、`src/core/__tests__/fixtures.ts`（bulk 装配 history 传参）、`src/renderer/api/kb.ts`、`src/renderer/state/store.ts`（lastBulkUndo/pendingBulkRequest/bulkUndo + startBulkRun/handleBulkProgress 接线）、`src/renderer/components/BulkActionBar.tsx`（撤销按钮 + 确认框 + undo 终态 + OPERATION_LABEL）、`src/renderer/styles/global.css`
- 完成判定：
  1. `npm run typecheck` 与 `npm test` 全量绿；bulk-undo 纯函数单测覆盖成功 id 计算/snapshots 对齐/失效条件/文案；bulk-service 与 bulk-manager 增量用例覆盖任务前快照（来源=bulk、跳过篇不快照、失败该篇 fail）、trash 撤销移回与同 id 冲突 skip、tag 撤销还原与 ConflictError fail、部分取消只撤成功部分、单任务锁互斥；ipc-contract 增量通过；
  2. 隔离手工（提交说明列明）：批量打标 10 篇 → 结果栏「撤销」+ P1 提示 → 确认框条数与影响明示 → 撤销后标签回到操作前、列表实时刷新、安全快照可在历史面板查证；批量移回收站 5 篇 → 撤销后 5 篇移回活跃区（id 不变、置顶恢复）、.trash/ 对应条目清空；再次发起新批量任务后旧撤销入口消失；应用重启后无撤销入口；导出/还原任务结果栏无撤销按钮；撤销终态清单显示正确；
  3. 撤销语义走查：tag 撤销经 C05 还原路径（还原前安全快照 + mtime 乐观锁）；trash 撤销与回收站手动还原单条语义完全一致、两路径混用不产生重复副本；
  4. 回归：批量既有测试（runSerial/取消/issues 口径）不改且通过；批量层纪律走查（不绕过 NoteService、不调同步模块、不直接写 .kbmeta/）。

**T05 · C28 高级搜索组合过滤（迭代 5）**

- 新增：`src/renderer/lib/advanced-filter.ts`、`src/renderer/lib/__tests__/advanced-filter.test.ts`、`src/renderer/components/FilterPanel.tsx`
- 修改：`src/renderer/lib/preview-text.ts`（detectMediaReferences 导出）、`src/renderer/lib/__tests__/preview-text.test.ts`（媒体检测增量）、`src/renderer/state/store.ts`（advFilter/advancedFilterOpen + 四动作）、`src/renderer/components/SearchBar.tsx`（过滤按钮 + chip 行 + 面板挂载）、`src/renderer/components/ItemList.tsx`（两模式经组合过滤纯函数收敛）、`src/renderer/lib/shortcut-table.ts`（closeTopLayer 插入 advancedFilter 层 + label）、`src/renderer/App.tsx`（overlayOpen 名单）、`src/renderer/lib/commands.ts`（adv.filter.toggle P1）、`src/renderer/lib/__tests__/shortcuts.test.ts`（Esc 新序断言）、`src/renderer/styles/global.css`（按钮/chip/面板样式，全 token）
- 完成判定：
  1. `npm run typecheck` 与 `npm test` 全量绿；advanced-filter/preview-text 增量单测覆盖 1.11 表 T05 行全部用例（AND 叠加/侧栏交集/仅过滤模式/时间边界含当日 0 点与跨月/媒体检测/chip 状态机/陈旧命中剔除）；**shortcuts 测试 Esc 新层序断言更新（浮层 → templateDialog → advancedFilter → 焦点 → 编辑态 → 搜索态）——设计序表（§8）与单测清单同步（主理人硬约束）**；
  2. 隔离手工（提交说明列明）：全文检索 + 组合条件叠加结果正确且即时；chip 单独移除与清除全部生效；无文本时仅过滤模式列出全量符合项；回收站视图下过滤行为与既有视图规则一致；侧栏类型/标签过滤与命令面板过滤动作行为不变（**叠加不替代**）；watcher 改动笔记 meta 后过滤结果实时复滤；Esc 先关过滤面板再走既有层序；
  3. 零后端断言走查：全程零 IPC 新增、倒排索引结构零改动、computeVisibleIds 零改动（批量范围口径不变）；
  4. 走查：面板内联下挂非模态、不遮挡搜索框输入；chip 行与清除全部仅在有激活条件时渲染；样式全 token。

### 8. 共享知识（跨文件约定）

```
分层与依赖方向
- src/renderer/lib/ 纯函数模块（wiki-links/templates/bulk-undo/advanced-filter）：零 DOM、零 store、
  零 electron 依赖（node 可单测）；advanced-filter 允许 import preview-text 正则集（同层纯函数互引）
- src/core/history-service.ts 与 template-service.ts 不得 import electron（ipc-contract 显式断言钉死，
  prefs 先例同款）；SafeFs/常量经构造注入或 shared 引用；
  .kbmeta/history/ 写权限归 HistoryService 独占、.kbmeta/templates/ 归 TemplateService 独占
  （bulk 经注入方法间接写快照，不直接触碰目录；bulk-service「不写 .kbmeta/」头注明细指同步记录，不受影响）
- NoteService 钩子模式：setHistoryHook 与 setIndexWriter 同款晚注入依赖倒置；
  钩子异常 try/catch 仅日志，绝不断主写路径
- WriteOptions.history?: 'skip' 旁路标志：思源拉取覆盖与还原路径显式 skip；
  应用保存与 MCP 写入缺省触发自动快照（双入口行为一致）
- Electron 能力只出现在 main 层；preload 只做白名单转发

链接与引用图（C01）
- 解析口径单一来源：wiki-links.ts 的提取/解析/预处理三函数共用同一行扫描状态机
  （围栏状态机沿批次 2 headings.ts 口径 + 行内反引号跨度配对）
- 标题解析：trim 精确匹配；重名标题歧义不建链（ambiguousTitles）；Markdown 目标按 UUID basename
  或 notes/ 路径段解析且必须存在于内存笔记集；图片/外链/代码一律排除
- buildLinkGraph 单条目引用缓存以 notes 数组引用为键；watcher 刷新新引用才重算（O(Σ body)）
- 内链渲染 = transformWikiLinks 预处理（合成 href kbnote://<id>）+ a 组件拦截；
  未解析一律保留字面（宁缺勿错，不造假链）
- 思源口径：推送侧 wiki/相对链接普通文本透传、零转换零新增属性、绝不生成 ((块引用))；
  拉取侧 siyuan:// 既有降级不变；链接属正文内容，用户增删触发正常同步属既有语义

版本历史（C05）
- 快照路径 .kbmeta/history/<noteId>/<yyyyMMdd-HHmmss-SSS>__<source>.md（source ∈ auto|manual|bulk|safety
  编码于文件名，零 sidecar）；.md 内容恒为完整序列化副本（front-matter+body）
- cap HISTORY_KEEP_MAX=20/篇，写后按文件名序淘汰最旧；自动快照去重两规则（纯元数据变更跳过、
  与最新快照 body 相同跳过）；手动/批量/安全快照恒写
- 还原 = 快照解析 → safety 安全快照（恒写）→ NoteService.update（mtime 乐观锁、history:'skip'、
  ConflictError 中文透传不强覆）；走正常保存链触发 watcher；id/type/createdAt 不可变
- 快照对 watcher/倒排索引/noteFingerprint/MCP 天然不可见（.kbmeta/ 口径）；孤儿目录仅列清单不自动删
- IPC 四频道 history:list/read/create/restore；file 参数主进程侧防路径穿越清洗

模板（C04）
- 内置 3 套 = 渲染层代码常量（零落盘）；自定义 = .kbmeta/templates/*.md（TemplateService 独占写）；
  文件名清洗 sanitizeTemplateFileName 落 shared/template-name.ts 双层共用（去分隔符与非法字符、限长 60）
- 占位符最小集 {{date}}/{{time}}/{{title}}/{{cursor}}；未知 {{xxx}} 原样保留；替换纯函数返回
  { body, cursorOffset }；光标落位经 store pendingEditorCursor 一次性消费（MarkdownEditor effect）
- 同名覆盖：主进程 ConflictError → 渲染层确认框 → overwrite:true 重试（唯一破坏点有确认兜底）
- 顶栏「新建」= 空白笔记零回归；模板入口 = 命令面板动作 + 模态对话框（入 overlayOpen 与 Esc 层序）

批量撤销（C27）
- 撤销记录 = 渲染层会话态 lastBulkUndo（仅最近一次已完成 trash/tag 任务；新任务开始/重启即失效；
  撤销完成即清——一次性语义）；不落盘
- 打标撤销 = 任务前 bulk 快照逐篇还原（C05 联动：安全快照 + mtime 锁）；
  移回收站撤销 = 既有 restore 移回活跃区（回收站语义唯一事实源，不用快照副本）
- 快照时机 = BulkService.tag 步骤「有变化、update 之前」；快照失败该篇计 fail（不静默降级）
- bulk:undo 主进程编排：复用 runSerial 骨架（取消/issues/进度/终态口径一致）；
  BulkOperation += 'undo'（VALID_OPERATIONS 不变）；纪律与批量层同款（不绕过 NoteService、不调同步）

组合过滤（C28）
- 组合语义 AND 叠加：全文命中 ∩ 高级过滤 ∩ 侧栏 filterType/filterTag ∩ 视图规则；
  无文本查询时仅过滤模式独立作用于全量列表；既有过滤动作全部保留不替代
- 实现 = 渲染层纯函数（SearchHit 无 meta，经内存 notes join；零后端/索引改动）；
  媒体检测 detectMediaReferences 落 preview-text.ts（口径单一来源）
- 时间边界本地时区：today=今日 00:00 起、7d/30d=滚动窗、custom 含两端当日
- computeVisibleIds 零改动（批量选择范围维持既有口径）；陈旧搜索命中（笔记不存在）剔除

Esc 分层固定序（本批两次更新，shortcuts.test 单测清单同步钉死）
- T03 后：浮层（commandPalette → quickSwitcher → help → settings → syncPanel → linkCollector
  → videoSaver → exportDialog（锁定语义）→ tagDialog（锁定语义）→ templateDialog）
  → 焦点模式 → 编辑态 → 搜索态
- T05 后（最终序）：浮层（… → templateDialog → advancedFilter）→ 焦点模式 → 编辑态 → 搜索态
- overlayOpen 布尔名单（App.tsx 上下文构造）同步 +templateDialogOpen +advancedFilterOpen（共 11 项）
- 链接/历史/大纲面板不入层序（非模态悬浮层先例，按钮开关 + 三面板互斥 setViewerPanel）；
  浮层组件禁止自建 window 级 Esc 监听（批次 1 约定延续）

样式与 z-index
- 新组件样式一律消费 token（批次 1 分区约定与 tokens.test 零字面量断言持续生效）；
  深色模式兼容只新增 token 引用（批次 2 约定）；prefers-reduced-motion 全局规则天然覆盖新浮层
- z-index 阶梯登记（既有 2/5/40/45/60/100 不动）：LinkPanel/HistoryPanel 45（与大纲同族，
  三面板互斥防叠）；FilterPanel 45 族（搜索栏下挂）；TemplateDialog 走 modal-mask 100 族
- 字符图标零资源原则延续：🔗 链接 / ⟲ 历史 / 💾 快照 / 过滤 ▾

现有约定（保持不变）
- front-matter 键集固定、时间戳 ISO 8601 UTC、媒体引用 POSIX 相对路径；
  既有目录（notes/、media/、.trash/）与既有文件（prefs.json、siyuan-sync.json）语义零触碰
- watcher（300ms 防抖）实时刷新机制零改动；原子写一律 tmp+rename
- 界面文案全部简体中文；零新增依赖；迭代期不动 package.json 版本号与 CHANGELOG

验证与隔离（硬约定，沿用 0.6.0～0.9.0）
- 界面手工验证必须隔离：npm run build 后 npx electron . --user-data-dir=<系统临时目录新目录>；
  禁止用真实用户配置启动；禁读真实应用数据目录（F:\tool\zsk\data）与真实思源；验证后清理自建临时目录
- core 测试一律 createTestEnv 临时知识库 + 测后 cleanup；渲染层纯逻辑测试放 lib/__tests__（node 环境）
- 每迭代提交前：typecheck + 全量 vitest 绿 + 中文 conventional 提交信息 + 隔离手工项写入提交说明
```

### 9. 任务依赖图

```mermaid
graph LR
    BASE["v0.9.0 基线（token/注册表/大纲/预览/深色已交付）"]
    BASE -.-> T01["T01 C01 双向链接（迭代1）"]
    BASE -.-> T02["T02 C05 版本历史（迭代2）"]
    BASE -.-> T03["T03 C04 笔记模板（迭代3）"]
    T02 ==HistoryService 快照联动==> T04["T04 C27 批量撤销（迭代4）"]
    BASE -.-> T05["T05 C28 组合过滤（迭代5）"]
    T03 -.shortcut-table 追加面串行.-> T05
```

依赖说明：仅 **T02 → T04 为硬依赖**（C27 打标撤销 = 从任务前 bulk 快照还原，HistoryService 必须先到位——路线图「C05 先于 C27」的施工图表达）；T01/T03 与其余任务零代码依赖（虚线表达的是对已交付基线惯例的复用：store/lib/组件模式、token 分区、Esc 层序机制）；T03 与 T05 均追加 `shortcut-table.ts` 层序与 `commands.ts` 动作，但为纯追加式共存、提交顺序串行（T03 → T05）即无冲突，不构成等待依赖。提交顺序即迭代顺序（PRD 施工顺序 C01→C05→C04→C27→C28）；最长耦合链 BASE→T02→T04；每任务文件数 7/18/20/16/13，均 ≥3。

---

## 附：P0 需求覆盖矩阵

| 需求 | 设计落点 | 任务 | 备注 |
|------|----------|------|------|
| C01 链接解析纯函数（wiki/Markdown/排除口径/歧义不建链） | 1.4.1 状态机 + 1.11 测试行 | T01 | 围栏/行内代码/图片/外链排除；orderIndex/excerpt |
| C01 反链计算（全量扫描零 IPC、随 notes 刷新重算） | 1.3-D1 缓存口径、1.4.1 buildLinkGraph | T01 | 单条目引用缓存；O(Σ body) 毫秒级 |
| C01 内链渲染与点击跳转（未解析保留字面、外链媒体不变） | 1.4.2 预处理 + a 拦截 | T01 | kbnote:// 合成 href；selectNote 单一入口 |
| C01 反链面板（右侧悬浮、入/出两节、空态、无链接隐藏按钮） | 1.4.3 | T01 | 与大纲同形态 z-index 45；三面板互斥 |
| C01 思源口径（透传零块引用、拉取降级不变、指纹不变） | 1.4.4 | T01 | 零同步文件改动；隔离手工验证 |
| C01 零写文件零 IPC 验收 | 1.4.4、1.9 | T01 | hash 断言单测 + 手工复核 |
| C01 P1 上下文摘要 / hover 预览 / 面板动作 | 1.4.1 excerpt、1.4.2、1.4.5 | T01 | HoverPreviewCard 复用；links.toggle |
| C05 HistoryService（目录/文件名/cap 20/原子写/降级/独占） | 1.5.1 | T02 | PrefsService 惯例全套；source 文件名编码 |
| C05 触发四渠道（自动/去重/手动/还原前；思源不接入） | 1.3-D2、1.5.1、1.5.2 | T02 | 钩子 + skip 旁路；MCP bin 接线一致 |
| C05 还原语义（正常保存链、乐观锁、不可变字段、updatedAt） | 1.5.1 restore 序列 | T02 | ConflictError 中文透传 |
| C05 IPC 四频道 + preload + 契约测试 | 1.5.3 | T02 | 三处注册惯例 + 显式断言 |
| C05 UI（历史按钮/面板/预览/还原确认/保存快照） | 1.5.4 | T02 | window.confirm 明示影响先例 |
| C05 P1 存储体检统计与孤儿清单 | 1.5.4 P1 | T02 | 仅列清单不自动删 |
| C04 内置 3 套常量 + 顶栏新建零回归 | 1.6.1、1.6.3 | T03 | 代码常量零落盘 |
| C04 自定义模板目录扫描 + 文件名清洗 | 1.6.1、1.6.2 | T03 | shared 清洗双层共用 |
| C04 选择对话框（分组/Esc 分层/过滤 P1） | 1.6.3 | T03 | templateDialogOpen 入层序 |
| C04 占位符纯函数 + 光标落位 | 1.6.1、1.6.3 | T03 | pendingEditorCursor 一次性消费 |
| C04 保存为模板同名确认 + IPC 两频道 + 面板动作 | 1.6.2、1.6.3 | T03 | ConflictError → confirm → overwrite |
| C27 撤销作用域（仅最近一次 trash/tag、会话态、失效条件） | 1.7.1 | T04 | lastBulkUndo + buildUndoRecord |
| C27 快照联动分化（tag=快照还原、trash=restore 移回） | 1.3-D4、1.7.2 | T04 | OQ8 裁定；回收站唯一事实源 |
| C27 bulk:undo 复用 runSerial 骨架（取消/issues/进度/终态） | 1.7.2 | T04 | 主进程编排定夺 |
| C27 结果栏撤销按钮 + 确认框 + 终态展示 + 部分完成语义 | 1.7.1、1.7.3 | T04 | 只撤成功部分 |
| C28 过滤维度四枚（类型/标签/时间/媒体）+ chip 行 + 内联面板 | 1.8.1、1.8.2 | T05 | overlayOpen/Esc 层序登记 |
| C28 AND 叠加 + 仅过滤模式 + 既有过滤保留不替代 | 1.8.1 | T05 | 渲染层纯函数 notes join |
| C28 Esc 层序插入同步序表与单测 | 1.8.2、§8 | T05 | 最终序表钉死 |
| 每迭代 typecheck + 全量测试绿 + 一提交 | §7 各完成判定、§8 | T01～T05 | v0.9.0 基线不回归 |
