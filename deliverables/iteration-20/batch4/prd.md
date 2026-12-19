# 批次 4 PRD · v0.11.0「数据与收尾」（20 迭代计划最后一批）

> 角色：S1 产品经理（许清楚）｜日期：2026-12-20｜状态：Open Questions 已全部由主理人代理裁定（2026-12-20，见 §6 决策记录，**待用户复核**），可交 S2 架构设计
> 输入：`deliverables/iteration-20/roadmap.md`（已批准）、批次 1/2/3 先例（`batch1/prd.md`、`batch2/prd.md`、`batch3/prd.md`）、主理人任务指令（含五特性重点裁定建议基线）、开工前源码核实（见 §5 事实基线）
> 用户离线特例：用户已下达「迭代全部完成后……打包最新的 exe 安装包……关机」终局指令、当前离线。本 PRD 全部 OQ 不阻塞等待用户，每条给出推荐默认方案并标注【主理人代理裁定，待用户复核】；经核实本批**无破坏性不可逆风险项**（备份/导入/导出对库内均为只读或纯新增，还原有确认框+逐篇安全快照+乐观锁三重兜底），故无「必须用户裁定」条目（判定口径见 §6 末）。
> 收尾批特别约定：本批为 20 迭代计划最后一批，§7 为「项目收尾清单」（验证 rig 清理建议、卸载入口观察项处置建议、观察池复评建议等），供 S5 发布阶段与主理人收尾引用。

---

## 1. 项目信息

| 项 | 内容 |
|---|---|
| Project Name | local-knowledge-base（本地知识库），Electron 桌面应用 |
| 版本 | 基线 v0.10.0（提交 `edd32e9`，批次 1/2/3 已交付，全量测试 888/888）→ 本批次交付 v0.11.0 |
| 语言/技术栈 | TypeScript · Electron 33 · electron-vite · React 18 · vitest；渲染层自研 CSS（`global.css` 单文件，token 分区 + `[data-theme="dark"]` 覆盖分区）；数据为纯 Markdown + 媒体目录；Markdown 渲染用既有依赖 react-markdown 9 + remark-gfm 4 + rehype-raw 7 + remark-frontmatter 5，HTML 导出另用既有 react-dom 18（`renderToStaticMarkup`，**非新增**） |
| 仓库 | `F:\workspace\商城\knowledge-base`（独立 git 仓库，GitHub 私有） |
| 原始需求复述 | 已批准 20 迭代路线图的批次 4「数据与收尾」（最后一批）：按施工顺序交付 5 个迭代——⑯C06 一键全库备份 → ⑰C10 导入生态 → ⑱C11 单篇导出增强 → ⑲C16 空状态设计 → ⑳C18 动效微交互。数据「安全网 → 进 → 出」三面闭环后，以空态与动效统一收尾质感 |
| 硬约束（沿用） | ① 零新增 npm 依赖（zip 压缩库、PDF 渲染库、动画库均因此排除，见各特性范围外）；② 界面文案简体中文；③ 不更改用户既有设置（只允许新增配置项；**本批裁定为零 config 段变更**——备份目录记忆沿用 `exportLastDir` 会话态惯例，不落盘）；④ 实时刷新（watcher）；⑤「清新高级」基调；⑥ 真实应用数据目录（`F:\tool\zsk\data`）与真实思源零触碰；⑦ 发布回滚靠上一版安装包留盘；⑧ **新增落盘只增不改**——本批库内零新增目录结构（备份/导出产物全部落用户自选的外部目录；导入只向既有 `notes/`、`media/` 增写文件；还原安全快照落既有 `.kbmeta/history/`）；⑨ 收尾批：本批发布后按用户终局指令进入关机准备（§7.7） |
| 交付节奏 | 每迭代 = 一次 git 提交（中文 conventional 风格）+ typecheck 与全量测试绿；批次末统一出 v0.11.0 安装包（release_plan 阶段，本 PRD 不展开；沿用批次 2/3 先例**仅打包不在本机执行升级安装**）；迭代期间不动 `package.json` 版本号 |

---

## 2. 产品定义

### 2.1 Product Goals（3 个正交目标）

- **G1 数据安心（C06）**：全库可一键备份到用户自选目录（字节忠实 + manifest 核对），灾难时可保守还原、随时回退。可度量：备份产物与库内容篇数/字节经 manifest 核对一致；备份全程库内 `.md` 字节 hash 不变、watcher 不触发、同步记录不变；还原覆盖前每篇在历史面板有安全快照可回退，备份未包含的库内笔记一律保留不删除；不完整备份（无 manifest）被还原校验拒绝。
- **G2 数据进出自由（C10 + C11）**：外部 Markdown 进得来（文件夹/单文件，纯新增零合并零触碰既有笔记），单篇笔记出得去（自包含 HTML，图片内嵌、离线可开）。可度量：导入笔记标题回退链兜底非空、可本地化的媒体引用 100% 落位 `media/` 且引用改写、缺失媒体计数披露；导出 HTML 在浏览器离线打开零外链请求、站内图片 100% data URI 内嵌；导出全程库内零写文件。
- **G3 收尾质感（C16 + C18）**：空态有引导（统一形态 + 行动按钮），动效克制统一（时长/缓动 token 化、reduced-motion 归零），静态观感零回归。可度量：7 处空态全部统一形态且文案定稿；新增动效 100% 走 token（分区外零字面量断言继续通过）；`prefers-reduced-motion: reduce` 下全部过渡/动画归零；默认态（无交互）截图与 v0.10.0 一致。

### 2.2 User Stories（5 个）

- **US1（一键全库备份 C06）**：作为担心数据丢失的用户，我希望一键把整库（笔记/媒体/同步记录/置顶与最近/自定义模板）复制到我选的备份目录，完成后看到篇数与字节报告；万一出事，我能从备份保守还原——覆盖前每篇自动安全快照、可回退，备份之后我新写的笔记绝不会被删掉。
- **US2（导入生态 C10）**：作为积累了外部 Markdown 笔记的用户，我希望选中一个文件夹（或单个 .md）把它们收进知识库：标题自动解析、图片自动本地化，既有笔记一根毫毛都不动；导错了也没关系——导入是纯新增，回收站可清。
- **US3（单篇导出增强 C11）**：作为需要分享或归档单篇的用户，我希望一键把当前笔记导出为自包含 HTML 文件（图片内嵌、视频音频转本地链接），任何浏览器离线可开，且库内零痕迹。
- **US4（空状态设计 C16）**：作为面对空库或空结果的用户，我希望看到清晰的引导与一键行动按钮（新建/导入/清除搜索），而不是一行灰字。
- **US5（动效微交互 C18）**：作为对动效敏感的用户，我希望浮层开合、卡片浮现、列表按压有轻盈一致的微动效（150–250ms 档），且系统开启「减少动态效果」时一切瞬时静止。

---

## 3. 技术规范

### 3.1 Requirements Pool（按迭代 C06 → C10 → C11 → C16 → C18）

#### C06 一键全库备份（迭代 1）

| 优先级 | 需求 |
|---|---|
| P0 | 必须新增 core 层 BackupService（纯 Node、不依赖 electron，HistoryService/PrefsService 同款惯例可 fixtures 单测）。**备份 = 字节级递归复制、忠实副本**（不解析不改写，坏文件也原样保留现场）：`notes/` 整树 + `media/` 整树 + `.kbmeta/siyuan-sync.json` + `.kbmeta/prefs.json`（OQ2 裁定清单）；排除 `.kbmeta/history/`（快照是本地安全网不随备份）、`.trash/`（回收内容非库资产）、userData `config.json`（机器级配置含思源 Token，敏感且绑机）、`*.corrupt-*` 隔离现场 |
| P0 | 备份落点（OQ1 裁定）：`<用户自选备份目录>/<库根目录名>-backup-<yyyyMMdd-HHmmss>/`——时间戳子目录支持同目录多次备份并存，同名冲突追加序号；目录经系统对话框选定（`dialog:chooseDir` 扩展 options，标题「选择备份目录」，`defaultPath` = 会话记忆 `backupLastDir`——新 store 会话字段，沿用 `exportLastDir` 先例不落盘，**零 config 段变更**）。否决「固定 `.kbmeta/backups/`」：自引用备份无抗灾价值且违背「新增落盘只增不改」边界 |
| P0 | **备份校验锚点**：备份成功完成后写 `backup-manifest.json`（时间戳/应用版本/篇数/媒体数/字节数/耗时/失败计数）；取消或失败**不写 manifest**（不完整产物无身份）；单文件复制失败（占用/权限）计 issues 简体中文原因、不中断其余（忠实副本语义：失败也如实披露）。P1 自检：完成后重扫产物目录与 manifest 计数/字节比对，差异在结果面板披露 |
| P0 | 进度与取消沿用批量任务口径：文件计数 n/N 进度推送 + 取消信号逐条检查 + 取消后已完成部分保留 + 终态结果如实报告「不完整」（面板明示勿当作完整备份）；媒体大库复制不阻塞 UI |
| P0 | 结果报告：成功/失败/取消终态 + 篇数 + 媒体数 + 字节数 + 耗时 + 备份目录 + 【打开目录】（`bulk:reveal` → `shell.openPath` 先例复用，通道归属 S2 定夺） |
| P0 | **还原（P1 优先级行，语义为 OQ3 裁定采纳）**——入口 = 备份对话框「从备份恢复…」路径：① 选备份目录（同目录对话框，defaultPath = `backupLastDir`）→ ② 校验：manifest 存在且有效、`notes/` 子目录存在，否则拒绝并中文提示（「该目录不是有效的备份」）→ ③ 统计预览（将覆盖 N 篇 / 新增 M 篇 / 媒体待复制数）→ ④ **确认框明示影响**：「覆盖前每篇自动保存安全快照到版本历史（可回退）；备份未包含的当前笔记将保留、不会删除；媒体同名不覆盖、缺失才复制；恢复后的内容变化将被思源同步视为本地改动；置顶/最近/同步记录/模板不恢复」→ ⑤ 执行（进度 + 取消，已完成部分保留）→ ⑥ watcher 实时刷新 |
| P0 | 还原写回语义（保守合并，**只触碰 `notes/` 与 `media/`**）：逐篇 codec 解析备份 `.md`（坏文件跳过计 issues 不中断）；id 已存在于当前库 → 先经 HistoryService 显式安全快照（source=safety，与历史面板「还原前安全快照」标记同口径）→ `NoteService.update`（`history:'skip'` 防双份、mtime 乐观锁、ConflictError 中文透传不强覆）；id 不存在 → `NoteService.create` **保留原 id**（同库血统，导入/还原语义一致）；`media/` 同名跳过（不覆盖现有字节）、缺失才复制（流式口径，大文件可取消）；**不恢复** prefs/同步记录/模板（恢复同步记录会造成指纹 churn、恢复置顶会覆盖当前状态——配置级恢复 = 用户手动文件操作，确认框文案明示） |
| P0 | IPC（增量惯例 `<域>:<动作>`）：`backup:start` / `backup:cancel` / `backup:progress`（推送）为 P0；`backup:restorePreview` / `backup:restore` 随还原路径落地；preload 白名单同步扩展，ipc-contract 测试更新 |
| P0 | 入口：命令面板动作「备份与恢复」→ BackupDialog 模态（两路径：立即备份 P0 / 从备份恢复 P1）；新模态必须登记 `overlayOpen` 口径与 `closeTopLayer` 固定层序（templateDialog/advancedFilter 插入先例，`shortcut-table.ts` 头注序表同步）；浮层组件禁止自建 window Esc 监听（共享约定） |
| P0 | 零侵入红线：**备份全程对库只读**（`notes/.md` 字节 hash 不变、watcher 不触发、`siyuan-sync.json` 不变、同步指纹不变——事实基线 §5-4/§5-16）；还原仅经 NoteService 正常路径写库（索引重建/watcher 实时刷新/历史钩子联动为预期行为）；库内零新增目录结构 |
| P1 | 应该提供还原全链路（上表 P0 还原行的完整实现——若 S2 评估迭代 1 容量紧张，还原可整段顺延为迭代内第二提交，备份主链路不受影响） |
| P1 | 应该做备份自检（完成后重扫产物比对 manifest，差异披露）；应该在设置页「存储体检」分区加「立即备份」入口（数据安全语义邻接，SettingsDialog 侧栏分区先例） |
| P2 | 可以做备份历史列表（扫描 `backupLastDir` 下时间戳子目录列出近期备份，会话级）；可以做「打开备份目录」快捷入口 |
| 范围外 | 定期备份提醒（需调度器，留观察池）；zip 压缩打包（零依赖排除——Node/Electron 无内置压缩 API，留观察池）；备份加密；异地/云备份；增量备份；**备份不含 `.kbmeta/history/` 快照**（OQ2 裁定，快照随库走语义不变） |

#### C10 导入生态（迭代 2）

| 优先级 | 需求 |
|---|---|
| P0 | 支持格式（OQ4 裁定最小集）：**文件夹导入**（递归枚举选中文件夹下全部 `.md`，扩展名大小写不敏感；**跳过点号开头隐藏目录**——`.git`/`.trash`/`.kbmeta` 等，防回收站笔记与隐藏资产被卷入）+ **单文件导入**（指定单个 `.md`）。zip/Notion 导出包留观察池（零依赖排除压缩库） |
| P0 | 导入语义（OQ5 裁定）：**纯新增、零合并、零覆盖**——每篇经 `NoteService.create` 同路径落 `notes/<新UUID>.md`（既有笔记零触碰；同名/同内容照样新建，不做自动跳过——重复标题仅信息性披露「与库内同名 N 篇」，用户自行处置，处置通道是既有回收站）；id 恒新生成 UUID |
| P0 | 元数据解析：front-matter（`---` YAML `---`）解析成功且字段合法 → 采纳 title/type/tags/url/summary/favicon（tags 经 `sanitizeTags` 同口径）；**标题回退链** = frontmatter.title → 正文首个 H1 标题（复用 `headings.ts` 提取口径）→ 文件名主干（清洗沿用 `ExportNaming.sanitizeFileStem` 口径）→ 「未命名笔记」（标题非空兜底，create 路径校验）；type 非法回落 `'note'`；createdAt/updatedAt = 导入时间（新增语义，列表置顶可见）；body = front-matter 之后内容（无 front-matter 则全文件——**永不丢内容**） |
| P0 | 媒体本地化：正文图片语法/链接语法/HTML src 三形态引用（提取正则沿用 `ExportNaming` 口径）按**源 .md 所在目录**相对解析；识别格式（图片魔数五类 png/jpeg/gif/webp/bmp、`VIDEO_EXTS`、`AUDIO_EXTS`——MediaService 白名单复用）且文件存在 → 复制到 `media/<子目录>/<新noteId>-<n>.<ext>`（MediaService 命名与原子/流式写口径，大文件可取消）并改写引用为 `media/` 相对路径；缺失 → 引用原样保留 + 缺失计数披露；未识别格式与外部 URL（http(s)/file:///siyuan/锚点）→ 原样不动 |
| P0 | **文件夹导入一律预览确认**（误选文件夹防呆，`BULK_BATCH_THRESHOLD` 二次确认文化同款）：扫描结果 = 文件数 + 前 10 条标题样本（含相对路径展示）+ 媒体引用统计 + 同名计数；**选中目录位于知识库内时警示**「导入将产生重复笔记」（警示不拦截——纯新增可逆）；【开始导入】后执行。单文件导入直接执行（用户显式选择单个文件），终态落状态栏轻提示（`statusMessage` 先例） |
| P0 | 进度与结果沿用批量任务口径：串行 + 取消 + 单条失败计 issues 不中断 + 已完成部分保留；终态结果清单（新增 N / 失败 M 逐条原因 / 缺失媒体计数 / 同名提示）+ 【完成】。**独立 ImportService，不进 BulkService/BulkOperation 域**（批量域语义是「对既有笔记的批量操作」，导入是新建——避免语义耦合与 VALID_OPERATIONS 变更） |
| P0 | IPC：`import:scan` / `import:run` / `import:cancel` / `import:progress`（推送）+ 单文件选择通道（`openFile` + `.md` 过滤——`media:pickVideo` 先例，通道归属与命名 S2 定夺）；preload 白名单 + ipc-contract 测试更新 |
| P0 | 入口（OQ6 裁定）：命令面板动作「导入 Markdown」→ ImportDialog 模态（两路径：选择文件夹… / 选择 .md 文件…；登记 overlayOpen 与 Esc 层序）；**顶栏不新增按钮**（已 7 入口，克制拥挤）；迭代 4 C16 空态行动按钮【导入 Markdown】接线复用本迭代动作（施工顺序保证 C10 在前） |
| P0 | 实时刷新：导入落盘经 NoteService.create → watcher/索引天然联动，列表实时出现新笔记（硬约束④）；导入笔记为全新条目（无同步记录）→ 下次推送按「新增」语义处理，属既有引擎口径零特殊处理 |
| P1 | 应该支持导入结果内【打开知识库】或选中首篇导入笔记（视余量）；应该做扫描防御：单层文件数超限（如 >500）预览警示「文件较多，请确认范围」 |
| P2 | 可以做内容哈希去重跳过选项（默认关，留观察）；拖拽文件夹导入（观察池 C26 联动） |
| 范围外 | zip 压缩包导入（零依赖排除，观察池）；Obsidian `![[资源名]]` 嵌入语法转换；思源 `assets/` 导出包与 Notion 导出包格式转换；对既有笔记的原位编辑合并（导入永不触碰既有笔记）；导入映射到既有笔记 id（合并语义） |

#### C11 单篇导出增强（迭代 3）

| 优先级 | 需求 |
|---|---|
| P0 | 导出格式（OQ7 裁定）：**自包含 HTML 单文件**（当前笔记，阅读态）。PDF 本期排除 → 观察池（Electron `printToPDF` 路径技术上存在，但隐藏窗口渲染管线与打印样式复杂度收益比低，且浏览器打开导出 HTML「打印为 PDF」已覆盖现需求）；**.md 单篇导出已由既有批量导出覆盖**（勾选 1 篇即单篇导出），不重复建设 |
| P0 | 渲染管线（零新增依赖）：既有 react-markdown 9 + remarkGfm + rehypeRaw + 自研插件栈经 **react-dom/server `renderToStaticMarkup`**（react-dom ^18.3.1 为既有依赖）产出正文 HTML 片段；导出 HTML 模板 = 标题 + meta 行（类型徽标文本/标签/更新时间）+ 正文片段，内嵌紧凑样式表（纸白画布/阅读列宽/系统字体/打印友好——「清新高级」语言衍生；导出产物为静态浅色文件、不随应用主题，口径在结果提示中说明）；**零外链资源**（无外部 CSS/JS/字体/图片引用，离线可开） |
| P0 | 媒体处理：站内图片（`media/` 引用）→ 读字节内嵌为 **base64 data URI**（字节获取路径：既有 `kbmedia://` 协议通道优先，必要时新增读 IPC——S2 定夺，行为以本条为准）；视频/音频**不内嵌**（体积），转为 `file://` 绝对路径可点击链接 + 结果提示「视频/音频未内嵌，已转为本地文件链接」；缺失媒体 → 占位说明「（媒体缺失：路径）」口径明示 |
| P0 | 入口与落盘：`viewer-actions` 新增「导出」按钮（字符图标零资源，位置 S2 定夺）→ 系统目录对话框（`dialog:chooseDir`，标题「选择导出目录」，`defaultPath` = `exportLastDir` 会话记忆复用——导出口径同源同记忆）→ 文件名 = 标题清洗 + `.html`（同名序号 `(2)`/`(3)` 惯例沿用 `ExportNaming`——其 `uniqueFileName` 现硬编码 `.md`，需扩展扩展名参数或并列函数，S2 定夺）→ 原子写落盘（SafeFs 惯例）；终态状态栏提示「已导出 <文件名>」/失败中文原因 |
| P0 | 零侵入红线：全程对库**只读**（笔记 `.md` 字节 hash 不变、库内零写文件）；产物只落用户选定目录；不动思源同步任何状态 |
| P1 | 应该提供结果【打开目录】（`bulk:reveal` 复用）；应该做类型感知模板（link 类型笔记导出突出 URL 与摘要；video/music 类型 meta 行展示对应信息）；命令面板动作「导出当前笔记为 HTML」（when：有选中且非编辑态） |
| P2 | 可以做 HTML 模板细节调校（字号/留白/打印分页样式，视余量） |
| 范围外 | PDF 导出（观察池）；批量 HTML 导出（批量域 .md 导出已覆盖，HTML 批量不排期）；图片转码瘦身（WebP 等，零依赖排除）；导出到思源/云端（发布到网络属明确排除清单） |

#### C16 空状态设计（迭代 4）

| 优先级 | 需求 |
|---|---|
| P0 | 统一空态形态组件（EmptyState：字符图标 + 主文案 + 副文案 + 可选行动按钮组）；**插图策略 = 字符图标零资源延续**（OQ8 裁定）：Unicode 字符图标（☰🔗⟲💾⛶★ 先例）置于 token 渐变圆角容器（`viewer-empty::before` 52px 渐变方角先例），不引入任何图片/SVG 资源；全部颜色走 token（`--text-faint`/`--bg-alt`/`--accent-softer` 等），深色模式自动适配、零新增颜色字面量 |
| P0 | P0 覆盖 7 处（替换既有裸文本空态，布局槽位不变、纯形态升级）：① 列表空（新库）② 搜索无结果 ③ 过滤无结果 ④ 回收站空 ⑤ 历史面板空 ⑥ 模板对话框自定义模板空 ⑦ 阅读区未选择。**文案定稿**（简体中文）：新库空「知识库还是空的 / 新建第一条笔记，或导入已有的 Markdown 文件」；搜索无结果「未找到匹配的笔记 / 换个关键词试试，或清除搜索后浏览全部」；过滤无结果「没有符合当前过滤条件的笔记 / 移除部分过滤条件再试」；回收站空「回收站是空的 / 删除的笔记会移入这里，可随时恢复」；历史空「暂无快照 / 保存笔记时会自动生成快照，也可点击「快照」手动保存」；模板空「暂无自定义模板 / 「保存为模板」动作可将当前笔记存入 .kbmeta/templates/」；阅读区未选择「选择一条笔记 / 从左侧列表选择，或新建笔记」 |
| P0 | 行动按钮接线：新库空【新建笔记】（复用 `createBlankNote`）+【导入 Markdown】（复用迭代 2 命令面板动作打开 ImportDialog）；搜索无结果【清除搜索】（沿用既有 Esc 清空语义的动作）；过滤无结果【清除全部过滤】（沿用既有清除动作）。阅读区空态不加按钮（顶栏「新建笔记」恒在，克制） |
| P0 | 加载态（「加载中…」「正在初始化…」）**保持轻文本不入统一空态**（loading ≠ empty 语义区分）；空态渲染为纯展示，零文件写入零 IPC |
| P1 | 应该统一侧栏「暂无标签」/ 命令面板空态 / 过滤面板「暂无标签」形态（无行动按钮）；应该做空态文案在深色模式下的对比度走查 |
| P2 | 可以做空态图标入场淡入（与 C18 联动）；可以做「最近」分区空态文案微调 |
| 范围外 | 插画图片/SVG 资源（零资源红线，自定义插画留观察）；新手引导/教学浮层；空态状态持久化 |

#### C18 动效微交互（迭代 5）

| 优先级 | 需求 |
|---|---|
| P0 | 时长与缓动 **100% token 化**（OQ9 裁定）：新动效 token 只增入 `global.css` token 分区（缓动档如 `--ease-out`、动效位移/按压缩放 token 等，名单与取值 S2 定夺；时长沿用 `--duration-fast` 0.15s / `--duration-base` 0.25s 档，需要可增 `--duration-slow`）；**既有 token 值一律不改**（红线，tokens.test「既有 token 值保留不改」断言继续通过）；新 token 是否列入 tokens.test 名单由 S2 定夺（C19 `--reader-font-size` 家族先例：未列名单同样通过，列入只是增强） |
| P0 | 微交互清单（**CSS-only、零 JS 动画库**；只动 `transform`/`opacity` + 既有颜色/边框过渡族）：① 模态与浮层入场——遮罩淡入（fast）+ 面板 translateY(8px→0) 加淡入（base、ease-out），覆盖命令面板/快速切换器/设置/同步面板/收藏链接/保存资源/导出/打标/模板/快捷键帮助/帮助面板 + **本批新增 BackupDialog/ImportDialog**；② 右侧悬浮面板入场（大纲/链接/历史——淡入加轻微位移，z-index 45 族与互斥逻辑不变）；③ 列表行按压反馈（`:active` 克制——轻微 scale 或加深，仅 transform）；④ hover 预览卡与下挂卡片入场（淡入 + 4px 位移，fast）；⑤ 过滤 chip 出现（淡入）；⑥ 按钮 hover/active 既有过渡核对补齐（不新增大面积阴影过渡） |
| P0 | **入场动效为主**（mount 时 `@keyframes`/transition），退场即时——避免 React 条件渲染的退场动画状态机复杂度（克制口径；S2 若有低成本退场方案可提出，不强制） |
| P0 | **reduced-motion 归零沿用**：既有全局规则 `@media (prefers-reduced-motion: reduce) { * { transition: none !important; animation: none !important; } }` 自动归零全部新增 CSS 动效，零逐组件处理；本批不引入任何 JS 驱动动效（S2 若偏离 CSS-only 必须 matchMedia 检查并说明理由） |
| P0 | 性能与零回归：禁止布局属性动画（width/height/top/left——既有进度条 width 过渡除外）；**默认态（无交互）静态观感与 v0.10.0 一致**（动效只发生于状态变化，截图比对）；深色模式不受影响（动效 token 属结构族，暗色覆盖分区不动）；`progress-slide`/`sync-pulse` 1.2s 结构性豁免不动（tokens.test 豁免清单钉死项）；Esc 层序/焦点模式/交互状态机零影响 |
| P0 | 静态检查继续全过：tokens.test 全断言（分区外零 hex/rgba 字面量、必备名单、既有值不改、间距刻度、豁免清单）+ ipc-contract 不受影响；typecheck + 全量测试绿 |
| P1 | 应该做动效细节调校（时长/缓动取值经隔离手工走查定稿，「清新高级」克制基调：宁可轻不可闹）；命令面板结果行选中态过渡核对 |
| P2 | 可以做列表项入场 stagger（克制评估：大列表性能与噪音风险，默认不做） |
| 范围外 | JS 动画库/Lottie/GSAP（零依赖红线）；页面转场动画（单视图应用无路由）；视差/3D/声效；动效偏好设置分区（系统级 reduce 已是既有通道，不另建开关） |

### 3.2 UI Design Draft（文字线框）

```
── 迭代 1 C06：备份与恢复对话框（模态，两路径；Esc 层序新登记）──
┌ 备份与恢复 ──────────────────────────────┐
│ ▸ 立即备份                                │
│   备份目录  [D:\kb-backups        ] [选择…] │
│   内容：笔记 + 媒体 + 同步记录 + 置顶/最近   │
│         + 自定义模板（不含历史快照与回收站）  │
│   [开始备份]                               │
│   备份中 128/340 · 已复制 45.2 MB   [取消]  │
│   ✓ 备份完成：笔记 120 · 媒体 214 · 38.6 MB │
│     目录 D:\kb-backups\data-backup-20261220 │
│     [打开目录]  [完成]                      │
│ ▸ 从备份恢复…（P1）                        │
│   选备份目录 → 校验 manifest → 统计预览 →    │
│   确认框（明示：覆盖前每篇安全快照/不删除/    │
│   媒体同名跳过/同步视为本地改动）→ 执行       │
└──────────────────────────────────────────┘

── 迭代 2 C10：导入对话框（模态，两路径）──
┌ 导入 Markdown ───────────────────────────┐
│ [选择文件夹…]                [选择 .md 文件…] │
│ ── 文件夹扫描结果（预览确认，一律经此）──    │
│ 发现 23 个 Markdown 文件（含子目录，跳过隐藏目录）│
│ · 周报 W51        （工作/周报 W51.md）      │
│ · 读书笔记 …      （前 10 条样本）           │
│ 媒体引用 12 处可本地化 · 与库内同名 2 篇      │
│ ⚠ 该目录位于知识库内，导入将产生重复笔记      │
│              [开始导入]  [取消]              │
│ 导入中 8/23 …（可取消）→ 结果：新增 21 · 失败 2 │
│ · 失败原因逐条 · 缺失媒体 3 · [完成]          │
└──────────────────────────────────────────┘

── 迭代 3 C11：阅读区导出 ──
│ 标题  [☰ 大纲][🔗 链接][⟲ 历史][💾 快照][⛶ 焦点]
│       [⇗ 导出][复制正文][编辑][删除][★ 置顶]   ← 「导出」位置 S2 定夺
│ 点「导出」→ 系统目录对话框（默认上次导出目录）→
│ 状态栏：已导出 周报 W51.html · 视频/音频未内嵌已转本地链接

── 迭代 4 C16：统一空态形态（示例两处）──
│ ┌ 列表空（新库）─────────┐ ┌ 搜索无结果 ─────────┐
│ │      ╭──────────╮      │ │       ╭──────╮      │
│ │      │    🗒    │ 渐变容器│ │       │   🔍   │      │
│ │      ╰──────────╯      │ │       ╰──────╯      │
│ │   知识库还是空的        │ │   未找到匹配的笔记    │
│ │ 新建第一条笔记，或导入…  │ │ 换个关键词试试，或…  │
│ │  [新建笔记] [导入 Markdown]│ │      [清除搜索]    │
│ └─────────────────────┘ └────────────────────┘

── 迭代 5 C18：动效 token 增补（token 分区内，示意）──
│ --duration-fast: 0.15s;  --duration-base: 0.25s;（既有，不动）
│ --ease-out: cubic-bezier(0.16, 1, 0.3, 1);      ← 新增（取值 S2 定夺）
│ --motion-distance-sm: 4px; --motion-translate-md: 8px;（新增示意）
│ 应用点：模态入场 fade+translateY / 面板入场 / 行按压 / 卡片入场 / chip 淡入
```

视觉要求：全部沿用「清新高级」既有语言与 token（纸白画布、青绿主色、发丝边框、柔和投影）；新对话框复用 `modal-mask`/`modal`/`form-row` 既有形态；空态与动效必须兼容 `[data-theme="dark"]` 覆盖分区（只新增 token 引用，不写死字面量）；必须尊重 `prefers-reduced-motion`（C18 归零沿用全局规则）。

### 3.3 Open Questions（已全部代理裁定 · 2026-12-20 · 待用户复核，结论见 §6 决策记录）

**OQ1 C06 备份目录选择与备份形态** — [x] 代理裁定，见 §6-1
- 争议点：备份落用户自选目录还是固定 `.kbmeta/backups/`；目录复制还是 zip 压缩。
- **推荐（已采）**：**用户自选目录 + 会话记忆**（`backupLastDir` 沿用 `exportLastDir` 先例不落盘，零 config 变更）+ **目录复制形态**。否决固定 `.kbmeta/backups/`：备份写回知识库自身 = 自引用备份，磁盘故障时库与备份同归于尽，无抗灾价值，且违背「新增落盘只增不改」边界。否决 zip：Node/Electron 无内置压缩 API，引入 archiver 类包违反零新增依赖红线（zip 留观察池）。落点 = `<备份目录>/<库根目录名>-backup-<时间戳>/` 时间戳子目录（多次备份并存、同名加序号）+ `backup-manifest.json` 清单（成功完成才写 = 调研候选「备份校验」的落地点；还原校验的身份锚）。

**OQ2 C06 备份内容范围** — [x] 代理裁定，见 §6-2
- **推荐（保守清单，采纳主理人裁定建议并补一项）**：`notes/` + `media/`（整树字节级复制，含孤儿媒体——忠实副本）+ `.kbmeta/siyuan-sync.json`（同步记录随库走，全库迁移后免全量重推）+ `.kbmeta/prefs.json`（置顶/最近随库走）+ `.kbmeta/templates/`（**用户自建模板是不可替代资产**，随库走——在裁定建议基线「config+prefs」上的唯一增项，P1 行可降级）。**不含** `.kbmeta/history/`（快照是本地安全网，不随备份；体积不可控且与备份语义重复）、`.trash/`（回收内容非库资产）、userData `config.json`（机器级配置含思源 Token——敏感且绑定机器，全库迁移场景由用户手动复制摆放，不属应用职责）、`*.corrupt-*` 隔离现场。「config」口径 = 库内 `.kbmeta/` 配置文件（同步记录），非 userData 应用配置。

**OQ3 C06 还原语义与范围** — [x] 代理裁定（采纳主理人裁定建议），见 §6-3
- **推荐**：还原纳入 C06（P1 优先级），语义 = **保守合并覆盖**：① 覆盖写回前每篇自动安全快照进历史（source=safety，与 C05 还原链路同口径——「保守且可回退」）；② **不删除**当前库中备份未包含的笔记（还原 = 找回，不是镜像）；③ 媒体同名跳过、缺失才复制（不覆盖现有字节）；④ 只触碰 `notes/` 与 `media/`，**不恢复** prefs/同步记录/模板（恢复同步记录会造成同步指纹 churn、恢复置顶会覆盖当前状态；配置级恢复 = 手动文件操作，确认框文案明示）；⑤ manifest 校验门禁（不完整/非备份目录拒绝）；⑥ 确认框明示影响 + mtime 乐观锁 + 取消保留已完成部分。三重兜底下无破坏性不可逆风险，不升级暂停（见 §6 末升级判定）。

**OQ4 C10 导入格式最小集** — [x] 代理裁定，见 §6-4
- **推荐（采纳主理人裁定建议）**：**文件夹导入 + 单文件 .md 导入**为本期最小集；zip 留观察池（零依赖排除压缩库，Notion/思源导出包等生态格式同理——转换逻辑属格式适配层，非本期矛盾）。文件夹递归扫描跳过点号隐藏目录（防 `.trash/` 回收笔记、`.git/`、`.kbmeta/` 被卷入——本特性最重要的防呆点）。

**OQ5 C10 导入语义（id/标题/去重/媒体）** — [x] 代理裁定，见 §6-5
- **推荐**：**纯新增零合并**——id 恒新 UUID、同名同内容照样新建（自动跳过/合并会静默丢用户内容或产生不可解释的覆盖，违背「只增不改」文化；重复可见、回收站可清）；同名仅信息性披露。标题回退链 frontmatter → 首个 H1 → 文件名主干 → 「未命名笔记」（非空兜底）；时间戳 = 导入时间（新增语义）；front-matter 解析失败不丢内容（全文件作 body）。媒体本地化 = 导出媒体复制的逆操作（三形态提取口径复用 `ExportNaming`、白名单与落盘命名复用 MediaService），缺失媒体保留引用 + 计数（导出 `mediaMissing` 同款披露）。文件夹导入一律预览确认（含库内目录警示），单文件直接执行。

**OQ6 C10 导入入口** — [x] 代理裁定，见 §6-6
- **推荐**：命令面板动作「导入 Markdown」→ ImportDialog（两路径）+ 迭代 4 空态行动按钮接线（施工顺序 C10 在前保证动作可用）。顶栏不加按钮（已 7 入口；「收藏链接」「保存资源」等既有入口先例均走面板/对话框形态，导入同族）。

**OQ7 C11 导出格式与 PDF 取舍** — [x] 代理裁定（采纳主理人裁定建议），见 §6-7
- **推荐**：**HTML 自包含单文件**（P0）：react-markdown 栈 + react-dom/server `renderToStaticMarkup`（均既有依赖，零新增）零依赖可行；图片 base64 data URI 内嵌、视频音频转 `file://` 本地链接（体积不可内嵌）、缺失媒体占位明示。**PDF 排除本期 → 观察池**：`printToPDF` 路径技术存在但隐藏窗口渲染管线与打印样式（分页/页眉/中文字体嵌入）复杂度高，单人场景收益低——且浏览器打开导出 HTML「打印为 PDF」已覆盖现需求。.md 单篇导出已由既有批量导出覆盖（勾选 1 篇），不重复建设。

**OQ8 C16 空态统一形态、文案与插图策略** — [x] 代理裁定，见 §6-8
- **推荐（采纳主理人裁定建议）**：统一 EmptyState 形态（字符图标 + 主/副文案 + 可选行动按钮）；**插图策略 = 字符图标零资源延续**（viewer-actions 字符图标与 `viewer-empty::before` 渐变容器双先例，不引入图片/SVG 资源）；覆盖 7 处（列表/搜索/过滤/回收站/历史/模板/阅读区未选择），文案定稿见 §3.1 C16 行；行动按钮三处接线（新建/导入/清除搜索/清除过滤——复用既有动作零新逻辑）；加载态不入空态（语义区分）；侧栏标签空/命令面板空态/过滤面板标签空列 P1。

**OQ9 C18 动效清单、token 策略与退场口径** — [x] 代理裁定（采纳主理人裁定建议），见 §6-9
- **推荐**：微交互清单六项（模态/浮层入场、右侧面板入场、行按压、卡片入场、chip 淡入、按钮态核对补齐）；**时长/缓动/位移 token 化、只增不改**（token 分区内新增，既有值红线不动，tokens.test 继续全过）；**CSS-only 零 JS 动画**（reduced-motion 全局 `* !important` 规则自动归零，零逐组件处理）；**入场动效为主、退场即时**（避开 React 条件渲染退场状态机复杂度——克制）；只动 transform/opacity；默认态静态观感零回归（截图比对 v0.10.0）；`progress-slide`/`sync-pulse` 1.2s 结构豁免不动。

**升级判定**：逐条核查均无破坏性不可逆风险——C06 备份对库只读（hash 不变）、还原有确认框 + 逐篇安全快照 + mtime 乐观锁 + manifest 门禁四重兜底且永不删除；C10 导入纯新增零触碰既有笔记（最坏情形 = 多余笔记，回收站可清）；C11/C06 导出与备份产物只落用户选定外部目录；C16/C18 纯渲染层零落盘。唯一需重点留意项：C06 还原是本批唯一大规模写库特性（受上述兜底保护，隔离手工验证须覆盖全链）。故无特性需要暂停排期；用户复核若推翻某条裁定，按迭代范围隔离返工。

---

## 4. 迭代切分（5 迭代 = 5 次提交）

**通用验收门槛（每迭代必须）**：`npm run typecheck` 通过；`npm test` 全量绿（vitest，基线 888 例不回归）；一次 git 提交，中文 conventional 提交信息；渲染层变更中无法自动化的部分在提交说明中列明「隔离手工验证项」。迭代期间不动 `package.json` 版本号（批次末统一 0.11.0）。

### 迭代 1 · C06 一键全库备份
- **交付边界**：core BackupService（备份复制 + manifest + 取消 + 失败披露；还原校验/统计/合并写回/安全快照联动——还原若顺延为迭代内第二提交须在同一 git 提交前完成）+ IPC 频道（backup:start/cancel/progress 必达，restorePreview/restore 随还原落地）+ preload 白名单 + BackupDialog 模态（两路径，overlayOpen 与 Esc 层序登记）+ store 会话字段 backupLastDir + 命令面板动作「备份与恢复」+（P1）存储体检「立即备份」入口与备份自检。
- **验收（自动化）**：BackupService 单测（fixtures tmpdir 惯例）——备份产物结构与 manifest 计数/字节核对、排除清单断言（history/.trash/corrupt 不入备份）、取消不写 manifest、单文件失败计 issues 不中断、还原校验拒绝（无 manifest/缺 notes/ 子目录）、还原逐篇安全快照生成（source=safety）与 id 冲突走 update / 新 id 走 create、媒体同名跳过缺失复制、坏 .md 跳过计 issues、mtime 冲突不强覆；ipc-contract 新增频道断言；typecheck + 全量测试绿。
- **验收（隔离手工）**：一键备份 → manifest 篇数/字节与库核对一致 → 打开目录抽查文件字节一致；取消 → 结果明示不完整且无 manifest；还原预览确认框文案逐项明示影响 → 还原后历史面板逐篇安全快照可回退 → 列表实时刷新 → 备份未包含的库内笔记完好保留；**零侵入断言**：备份前后库内全部 `.md` 字节 hash 不变、`siyuan-sync.json` 不变；隔离思源实例上还原后发起同步，确认「恢复内容按本地改动处理」语义符合预期、无异常删除。
- **零侵入**：备份全程库只读；还原写库仅经 NoteService 正常路径；库内零新增目录（备份产物全在外部目录）。

### 迭代 2 · C10 导入生态
- **交付边界**：core ImportService（扫描——隐藏目录跳过、元数据解析回退链、媒体本地化与引用改写、串行执行 + 取消）+ IPC（import:scan/run/cancel/progress + 单文件选择通道）+ ImportDialog 模态（两路径 + 文件夹预览确认 + 库内目录警示 + 结果清单）+ store 字段 + 命令面板动作「导入 Markdown」。
- **验收（自动化）**：ImportService 单测——扫描（.md 大小写、隐藏目录跳过、子目录递归）、标题回退链四级（frontmatter/H1/文件名/兜底）、front-matter 解析失败全文件作 body、type 非法回落 note、tags 清洗、媒体本地化（三形态提取、相对源目录解析、白名单过滤、缺失保留计数、引用改写为 media/ 路径）、同名披露计数、取消保留已完成部分、坏文件跳过不中断；单文件选择通道契约；ipc-contract 更新；typecheck + 全量测试绿。
- **验收（隔离手工）**：准备含子目录/图片引用/无 front-matter/坏 front-matter 样本的测试文件夹 → 预览确认清单数字与样本正确、库内目录警示出现 → 导入后列表实时出现新笔记、标题回退链逐类正确、图片在库内渲染正常（media/ 落位）、外部 URL 引用原样；重复导入同文件夹产生新副本（纯新增断言：既有笔记 hash 不变）；单文件导入直接执行 + 状态栏提示；取消后已完成笔记保留、失败项原因逐条简体中文。
- **零侵入**：既有笔记零触碰（hash 断言）；源文件夹只读；媒体复制不动源文件。

### 迭代 3 · C11 单篇导出增强
- **交付边界**：HTML 导出管线（renderToStaticMarkup 渲染 + 内嵌样式表模板 + 图片 base64 内嵌字节路径 + 视频音频 file:// 链接 + 缺失媒体占位）+ 命名落盘（ExportNaming 清洗与同名序号扩展、SafeFs 原子写）+ viewer-actions「导出」按钮 + 目录选择（exportLastDir 复用）+ 状态栏结果提示 +（P1）打开目录/类型感知模板/命令面板动作。
- **验收（自动化）**：命名与同名序号单测（.html 扩展、清洗规则）；HTML 组装纯函数单测（模板结构、meta 行、媒体占位/链接改写、零外链断言——产物内无 http(s)/外部资源引用、data URI 与 file:// 形态正确）；typecheck + 全量测试绿。
- **验收（隔离手工）**：含图片/视频/缺失媒体引用的笔记导出 → 浏览器离线打开：图片显示（内嵌）、视频音频可点击（本地链接）、缺失媒体占位文案正确；深色模式下导出产物仍为浅色纸白（口径明示）；link 类型笔记导出突出 URL；导出前后库内笔记 hash 不变、零库内写文件；连续导出同名两次 → 序号 (2) 正确。
- **零侵入**：库只读；产物只落用户选定目录。

### 迭代 4 · C16 空状态设计
- **交付边界**：EmptyState 统一组件（字符图标渐变容器 + 文案 + 行动按钮槽）+ global.css 空态分区（token 引用，暗色自适应）+ 7 处 P0 空态替换（文案定稿）+ 行动按钮接线（新建/导入/清除搜索/清除过滤，复用既有动作）+（P1）侧栏标签/命令面板/过滤面板空态统一。
- **验收（自动化）**：tokens.test 全断言继续通过（空态分区零字面量新增违规）；组件渲染为 DOM 交互、无 jsdom 基建（批次 3 §1.10 现状）——以隔离手工覆盖为准；typecheck + 全量测试绿。
- **验收（隔离手工）**：空库首启 → 列表空态文案 + 两行动按钮（新建可用、导入打开 ImportDialog）；搜索无结果 → 清除搜索按钮生效；过滤无结果 → 清除全部过滤生效；回收站空/历史空/模板空/阅读区未选择逐处走查；加载态仍为轻文本；深色模式下全部空态对比度正常、无亮色残留；行动按钮与既有动作行为一致（零回归）。
- **零侵入**：纯渲染层，零文件写入零 IPC。

### 迭代 5 · C18 动效微交互
- **交付边界**：token 分区动效 token 增补（只增不改）+ global.css 微交互实现（清单六项，CSS-only）+ tokens.test 名单处置（S2 定夺是否列入）+ 隔离手工走查调校取值。
- **验收（自动化）**：tokens.test 全断言通过（分区外零字面量、既有值不改、豁免清单不动——新增 keyframes/transition 全部 var() 引用或落入豁免口径，S2 须逐条核对）；typecheck + 全量测试绿。
- **验收（隔离手工）**：逐特性走查——模态/浮层/面板/卡片/chip/按压动效轻盈一致（150–250ms 档）；DevTools 渲染面板确认只动 transform/opacity（无布局抖动）；**系统开启「减少动态效果」后全部动效瞬时归零**；默认态全视图截图与 v0.10.0 一致（零回归）；深色模式下动效观感正常；Esc 层序/焦点模式/批量进度条/同步脉冲行为不变。
- **零侵入**：纯渲染层 CSS；交互状态机零影响。

---

## 5. 事实基线（开工前源码核实摘要，供架构师 S2 直接引用）

1. **版本与测试基线**：v0.10.0（提交 `edd32e9`）；全量测试 888/888（42 文件 = 批次 3 终态）；批次 1/2/3 已交付 v0.8.0/v0.9.0/v0.10.0，安装包留盘 `release/`（含 portable）。本批基线即此。
2. **目录结构与 watcher 边界**：`vault.ts` 结构 = `notes/`、`media/`（fixed 布局 images/videos/audio 三子目录）、`.trash/`（+ `.trash/media/`）、`.kbmeta/`；`vault-watcher.ts` 仅 watch `notesDir()` 与 `trashDir()`——`.kbmeta/` 下文件对 watcher/倒排索引/`noteFingerprint`/MCP listAll 天然不可见（批次 3 事实基线同款结论，本批还原安全快照落 `.kbmeta/history/` 沿用该边界）。
3. **既有导出管线（C06/C11 直接先例）**：`ExportService`（串行 + 逐条容错 issues + 取消信号 + `SafeFs.atomicWrite` + 媒体复制「目标已存在跳过」+ 缺失媒体 `mediaMissingNotes` 计数披露）；`ExportNaming`（`sanitizeFileStem` 清洗、`uniqueFileName` 同名序号——**现硬编码 `.md`，C11 需扩展**、`extractMediaRefs`/`rewriteMediaRefs` 三形态图片/链接/HTML src 提取与归一）；`ExportDialog`（`dialog:chooseDir` options 扩展 title/defaultPath、`exportLastDir` 会话记忆 store.ts L102/L613 不落盘、【打开目录】`bulk:reveal` → `shell.openPath`）。
4. **NoteService 写路径（C06 还原/C10 导入落点）**：`create`（同 id 已存在抛 ValidationError「笔记已存在」、原子写、`notifyIndex` 回调）；`update`（mtime 乐观锁 ConflictError 中文、id/type/createdAt 不可变、`historyHook.onBeforeOverwrite` 自动快照钩子、`WriteOptions.history='skip'` 旁路）；`delete`/`restore`（.trash 通道）；`snapshotToTrash`。front-matter 经 `FrontmatterCodec`（`buildMeta` 补全 id/createdAt、`normalizeMeta` 校验、`sanitizeTags`）。**导入与还原均复用 create/update 既有路径，零新写路径**（批次 3 T03「复用 note:create 零新写路径」同款纪律）。
5. **HistoryService（C06 还原安全快照依赖）**：`.kbmeta/history/<noteId>/<ts>__<source>.md`，source ∈ auto/manual/bulk/**safety**，cap 20/篇；`restore` 序列 = safety 安全快照恒写 → `readWithMtime` → `update(history:'skip')`——C06 还原的「覆盖前安全快照」与该序列同口径（经注入方法写入，不直接触碰目录，头注写权限归属惯例）。
6. **媒体管线（C10 本地化/C06 复制）**：`MediaService.saveImage`（buffer + 魔数探测 png/jpeg/gif/webp/bmp + `<noteId>-<n>.<ext>` 命名 + 原子写）、`saveVideoByCopy`/`saveAudioByCopy`（流式 + 取消 + `VIDEO_EXTS`/`AUDIO_EXTS` 白名单 + tmp+rename）、`saveVideoByRef`（file:// URI）；`kbmedia://` 协议（`main/index.ts` L51-57 注册、L124 处理器、路径穿越防护 + HTTP Range）——C11 图片字节获取优先评估此通道。
7. **配置体系（本批零 config 变更依据）**：`AppConfig{kbRoot, mediaLayout, mcp, siyuan, shortcuts, reading, theme}`（`types.ts` L163-178）持久化于 **userData/config.json（不在库根）**——C06 备份范围排除它的关键依据（机器绑定 + 含思源 Token）；`config-store.ts` `normalizeConfig` 补默认惯例（只新增不改旧）；`SettingsDialog` 侧栏分区形态（「存储体检」分区 L617 先例，P1 入口落点）。
8. **`.kbmeta/` 资产清单（C06 备份白名单依据）**：`siyuan-sync.json`（`SIYUAN_RECORD_VERSION=1`，**不含 Token**——constants.ts L77-78 注释）、`prefs.json`（`PREFS_VERSION=1`，pins/recent，PrefsService 独占写）、`templates/`（TemplateService 独占写）、`history/`（HistoryService 独占写，**排除**）；`*.corrupt-*` 为隔离现场（排除）。
9. **快捷键/Esc 层序（C06/C10 新模态必须登记）**：`shortcut-table.ts` `closeTopLayer` 固定层序 = 浮层（commandPalette → quickSwitcher → shortcutHelp → settings → syncPanel → linkCollector → videoSaver → exportDialog → tagDialog → templateDialog → advancedFilter）→ 焦点模式 → 编辑态 → 搜索态；`App.tsx` L171-183 `overlayOpen` 名单同构；浮层组件禁止自建 window Esc 监听（共享约定）；本批新模态 BackupDialog/ImportDialog 插入位置与头注序表同步（advancedFilter 之后、焦点层之前，先例两次插入注释同款）；**本批零新增快捷键**（无冲突面，`?` 帮助面板不动）。
10. **命令面板动作目录（增量惯例）**：`commands.ts` `buildCommandActions()` 每次打开重建；id 点分命名、label 简体中文、keywords 检索词、group（动作/视图）、when 谓词读 store 快照；既有动作含 note.create/view.*/prefs.pin.toggle/outline.toggle/links.toggle/template.new/template.save/adv.filter.toggle/app.settings/help.open/siyuan.push/siyuan.pull——本批新增「备份与恢复」「导入 Markdown」（+P1「导出当前笔记为 HTML」）按此惯例追加。
11. **token 与动效现状（C18 基线）**：`global.css` token 分区 L12-146（动效既有 `--duration-fast: 0.15s` / `--duration-base: 0.25s` / `--ease-standard: ease` L143-145）；过渡集体选择器 L322-327（button/.list-item/.tag-chip/.search-input/.editor-input/.editor-textarea 的 bg/color/border/box-shadow）；**reduced-motion 全局归零规则 L329-333**（`* { transition: none !important; animation: none !important; }`）；`progress-slide`/`sync-pulse` 1.2s 关键帧（结构豁免）；`tokens.test.ts` 静态检查六项（分区外零 hex/rgba、必备名单、既有值不改抽查、间距刻度、列宽同源、豁免清单钉死）+ C14 暗色覆盖完整性断言——C18 新 token 只增分区、名单处置 S2 定夺（C19 `--reader-font-size` 家族未列名单先例）。
12. **空态现状清单（C16 基线，全部为裸文本轻提示）**：`ItemList.tsx` 五处（L269 加载中 / L287 回收站为空 / L329 与 L379 无命中·无符合过滤 / L379 暂无条目点击顶部新建）；`ViewerEditor.tsx` L165 正在初始化 / L172 从左侧选择（`viewer-empty` + `::before` 52px 渐变圆角装饰先例 global.css L811-828）；`Sidebar.tsx` L86 暂无标签；`CommandPalette.tsx` L187 palette-empty + hint；`HistoryPanel.tsx` L107-108 加载失败/暂无快照；`TemplateDialog.tsx` L105 无匹配模板/暂无自定义模板；`FilterPanel.tsx` L76 暂无标签；`LinkPanel.tsx` L41/L57 暂无入链/出链（节级轻提示，**范围外保持**）。空态样式 `.list-empty`（48px 豁免值）、`.sidebar-empty`、`.viewer-empty`、`.palette-empty`、`.history-empty`、`.link-empty`、`.filter-empty` 各自为政——C16 收编为统一形态。
13. **批量骨架纪律（C06/C10 不复用的边界）**：`BulkService.runSerial`（取消逐条检查、单条失败 issues 不中断、onItemDone 进度、已完成部分保留）为**笔记级批量操作**专用；`BulkOperation = 'trash'|'tag'|'restore'|'export'|'undo'`（types.ts L475）——本批备份/导入为目录级/新建级任务，**独立服务 + 独立 IPC 域**，不进批量域（避免 union 扩容与语义耦合）；进度/取消/结果口径参照而不复用代码（`BULK_BATCH_THRESHOLD=20` 二次确认文化被 C10 预览确认继承）。
14. **store 惯例**：`AppState` 扁平字段 + `set()` 浅合并；会话态不落盘先例 `exportLastDir`/`lastBulkUndo`/`outlineCollapsed`（注释登记惯例）；`statusMessage`（kind+text）状态栏轻提示先例；`run()` 包装器统一异常落状态栏。
15. **测试基建**：vitest（`npm test` = `vitest run`）；core 测试 `src/core/__tests__/fixtures.ts`（tmpdir 隔离全量装配）；`src/shared/__tests__/ipc-contract.test.ts` 契约钉死；渲染层纯函数 `src/renderer/lib/__tests__/` 先例（headings/preview-text/export-naming 相关/fuzzy/wiki-links/advanced-filter/bulk-undo/templates）；`tokens.test.ts` 源码级静态断言先例。本批新纯函数（备份复制编排、导入解析回退链、HTML 组装/命名）均应落对应两层可单测。
16. **思源指纹与同步边界（C06 还原口径依据）**：`noteFingerprint`（`siyuan-sync-planner.ts` L132）以笔记内容计算——还原覆盖内容后指纹变化，下次同步按「本地改动」既有语义处理（无特殊处理、无异常删除路径）；导入新笔记无同步记录 → 推送按「新增」语义。真实数据目录 `F:\tool\zsk\data` 与真实思源实例零触碰；验证 rig = 系统 Temp 下 `kb-verify-*` 隔离临时知识库惯例（批次 1-3 先例，见 §7.2）。

---

## 6. 决策记录（2026-12-20 · 主理人代理裁定 · 待用户复核）

用户离线特例生效期间，本 PRD 全部 Open Questions 由主理人按「推荐默认方案」代理裁定（OQ1/OQ2/OQ3/OQ7/OQ9 含主理人任务指令下发的重点裁定建议基线），逐条标注如下；用户上线复核后如有推翻，按各迭代范围隔离返工，不阻塞其余特性：

| # | 议题 | 代理裁定结论 | 复核影响面 |
|---|---|---|---|
| 1 | OQ1 C06 目录与形态 | **用户自选目录 + `backupLastDir` 会话记忆**（不落盘零 config 变更）；**目录复制形态**（zip 零依赖排除留观察）；时间戳子目录 + `backup-manifest.json` 校验锚（成功才写） | 仅迭代 1；若复核改固定 `.kbmeta/backups/`，属边界原则变更（自引用备份），建议维持 |
| 2 | OQ2 C06 备份内容 | notes/ + media/ 整树字节复制 + siyuan-sync.json + prefs.json + templates/（P1 增项）；**不含** history/、.trash/、userData config.json（含 Token）、corrupt 现场 | 仅迭代 1；白名单纯常量，增减成本极低 |
| 3 | OQ3 C06 还原语义 | **保守合并覆盖**：覆盖前逐篇安全快照（source=safety）+ 不删除备份外笔记 + 媒体同名跳过 + 只触碰 notes//media/（配置不恢复）+ manifest 门禁 + 确认框明示 + 乐观锁；P1 优先级（备份主链路 P0 不受影响） | 仅迭代 1；若复核要求镜像还原（删除差异），属破坏性语义变更须重评——不建议 |
| 4 | OQ4 C10 格式最小集 | **文件夹 + 单 .md**；扫描跳过点号隐藏目录；zip/Notion 包留观察池 | 仅迭代 2；格式适配层可增量扩展 |
| 5 | OQ5 C10 导入语义 | **纯新增零合并**（id 恒新、同名披露不拦截）；标题四级回退链非空兜底；时间戳 = 导入时间；媒体本地化三形态 + 白名单 + 缺失计数；文件夹一律预览确认（库内目录警示）、单文件直接执行 | 仅迭代 2；去重跳过列 P2/观察 |
| 6 | OQ6 C10 入口 | 命令面板动作「导入 Markdown」+ ImportDialog；空态按钮迭代 4 接线；顶栏不新增 | 仅迭代 2；入口接线成本低 |
| 7 | OQ7 C11 格式 | **HTML 自包含单文件**（renderToStaticMarkup 零新增依赖、图片 data URI、音视频 file:// 链接、缺失占位）；**PDF → 观察池**（printToPDF 技术存在但复杂度收益比低，浏览器打印已覆盖）；.md 单篇已由批量导出覆盖 | 仅迭代 3；HTML 模板可增量调校 |
| 8 | OQ8 C16 形态与文案 | 统一 EmptyState（字符图标零资源 + 渐变容器先例）；7 处 P0 覆盖 + 文案定稿（§3.1）；行动按钮复用既有动作；加载态不入空态；LinkPanel 节级提示范围外 | 仅迭代 4；纯渲染层 |
| 9 | OQ9 C18 动效策略 | 清单六项；**CSS-only**；时长/缓动/位移 token 化只增不改（既有值红线）；**入场为主退场即时**；reduced-motion 全局归零沿用；只动 transform/opacity；默认态零回归；结构豁免不动 | 仅迭代 5；取值经隔离手工走查可调 |

**无「必须用户裁定」项**：逐条核查均无破坏性不可逆风险——备份/导出对库只读、产物落用户自选外部目录；导入纯新增零触碰既有笔记（最坏 = 多余笔记可回收站清理）；还原有四重兜底（确认框 + 逐篇安全快照 + 乐观锁 + manifest 门禁）且永不删除；C16/C18 纯渲染层；本批零 config 段变更、库内零新增目录。故无特性需要暂停排期。唯一重点留意项：C06 还原为本批唯一大规模写库特性，隔离手工验证须覆盖全链（迭代 1 验收已列明）。

---

## 7. 项目收尾清单（收尾批专用 · 供 S5 发布阶段与主理人收尾引用）

> 本批为 20 迭代计划最后一批。以下事项不阻塞本批施工，但发布阶段（S5）与关机准备前须逐项处置或明示移交。

### 7.1 交付完整性核对（收官门槛）

- 4 批 × 5 迭代 = **20 迭代全部交付**（批次 1 效率与地基 v0.8.0 → 批次 4 数据与收尾 v0.11.0），每迭代一提交（中文 conventional）+ typecheck 与全量测试绿。
- 安装包留盘链完整：`release/` 下 0.8.0/0.9.0/0.10.0/**0.11.0** 四版 setup + portable（回滚依赖上一版安装包——发布回滚预案以 0.10.0 安装包为锚）。
- `CHANGELOG.md` 四版条目齐备（0.11.0 条目于发布阶段补记：Added 五特性 + 收尾说明）。
- 测试基线登记：888（批次 3 终态）→ 本批增量逐数吻合（test_report 惯例）；`roadmap.md`「决策记录」节批次 4 关键裁定由主理人追加；`roadmap.md` 交付文档索引 4 批齐备（prd/system_design/test_report/release_plan × 4）。
- git 主线干净、GitHub 推送完成（每迭代检查点惯例）。

### 7.2 验证 rig 清理建议

- 存量：`kb-verify-bulk`、`kb-verify-b1`、`kb-verify-b2`、`kb-verify-b3`（历批隔离手工验证临时知识库，含 CDP 驱动脚本与截图，均在系统 Temp 目录）+ 本批新增 rig（建议名 `kb-verify-b4`）。
- **清理时机 = v0.11.0 发布验证通过后、经用户确认再删**（沿用历批「待用户确认」口径，不擅自删除）；清理动作 = 删除 Temp 目录 + 复查 Temp 无本项目残留、验证端口无残留进程（沿用 2026-12-15 siyuan-sync 收尾先例口径）。
- 建议：本批 test_report 发布后，在 release_plan「发布后事项」中列出 rig 清单终版供用户一键确认。

### 7.3 卸载入口观察项处置建议

- 现状（0.7.0 起历批沿用记录）：安装器未写系统「设置 → 应用」卸载入口（electron-builder 24.13.3 per-user assisted 安装段不含注册表写入，HKCU/HKLM Uninstall 下均无条目）；卸载方式 = 运行安装目录内 `Uninstall LocalKnowledgeBase.exe`（功能可用）；用户数据目录 `F:\tool\zsk\data` 与卸载解耦（卸载后数据存活，vault 设计口径）。
- **处置建议 = 维持现状，本批零打包配置变更**：注册表写入行为属安装器语义变更，收益仅「应用出现在系统应用列表」，收尾批不值得引入打包回归风险；登记为**结项后备选改进**——若用户日后有此诉求，单独研究 electron-builder NSIS 配置，并在隔离环境验证「出现在列表 + 卸载可用 + 数据保留」三件套后再决定落地。

### 7.4 观察池复评建议

- 存量 12 项（C02 图谱 / C07 闪卡 / C08 嵌入块 / C09 AI / C12 剪藏 / C15 图标 / C17 列表密度 / C21 标签颜色 / C26 拖拽 / C29 大库性能 / C30 收件箱 / C32 MCP 扩展，理由见 `market_research.md` 第 5 节）+ **本批新增观察项**：① 备份 zip 压缩打包（C06，零依赖约束同前）；② 定期备份提醒（C06，需调度器）；③ zip/Notion 导出包导入（C10）；④ 导入内容哈希去重选项（C10）；⑤ PDF 导出（C11，printToPDF 路径；浏览器打印已覆盖现需求）；⑥ 空态自定义插画（C16，字符图标不够用时）。
- **复评机制 = v0.11.0 发布后用户试用观察期（建议 2–4 周）**：主理人汇总使用反馈，按 `market_research.md` 影响/工作量口径复评，决策「启动新一轮迭代计划」或「项目正式收官」；复评前不排期任何观察池条目。

### 7.5 沿用观察项复测（批次 3 §6 发布后事项移交）

- ① 批量撤销终态后「移入回收站」入口缺失（单元与 0.7.0 手工已覆盖该路径）——本批 rig 验证顺带复测；② 链上下文过滤面板 Esc 首按竞态（单状态正常）——本批 C18 动效落地后复测（新浮层入场动效不得影响 Esc 层序行为，迭代 5 验收已含）。

### 7.6 知识沉淀与文档收尾

- Cognee 沉淀（收尾必做）：项目库（个人项目与工具）交付状态条目——v0.11.0 五特性 + 20 迭代全程状态；经验库条目按技术栈打标（【Electron/桌面】【React/前端】【CSS/前端】等）——token 化与动效方法论、零依赖导出/导入实现口径、隔离验证 rig 流程、✅/⚠️ 两面记录。
- `deliverables/` 索引终核：iteration-20 四批文档齐备 + roadmap 决策记录完整（20 迭代治理闭环）。

### 7.7 关机准备（用户终局指令）

- 用户终局指令：「迭代全部完成后……打包最新的 exe 安装包……关机」（批次 2/3 先例口径：**本批 S5 仅打包交付 v0.11.0 安装包，不在本机执行升级安装**；本机仍运行 0.8.0，安装由用户后续手动或另行指示）。
- 关机前置核对：四版安装包在盘 / CHANGELOG 齐备 / 回滚预案就绪（0.10.0 安装包锚点）/ rig 清理建议已列（待用户确认，不强制先删）/ 观察池已登记 / 知识沉淀完成。以上就绪后主理人可按指令关机。

---

*本 PRD 为批次 4（20 迭代计划最后一批）唯一需求侧交付物；Open Questions 已全部代理裁定（§6，待用户复核），主理人可交 S2 架构师产出 `batch4/system_design.md`；§7 项目收尾清单供 S5 发布阶段与关机准备引用。*
