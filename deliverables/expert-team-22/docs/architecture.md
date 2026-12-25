# LocalKnowledgeBase UI 迭代升级专项 · 技术可行性评估与约束契约（expert-team-22 架构师线）

- 角色：高见远（首席架构师，MVP 开发专家团）
- 日期：2026-12-25
- 性质：只读评估——源码零改动（本轮未写 src/ 任何文件；真实库 E:\tool\zsk 零触达；全程零 git）。本文 = UI 迭代升级专项（5 迭代×5 版 v0.22.0→v0.26.0，UI 四维度全入：视觉 token 层/布局信息架构/组件精细化/交互动效）的技术可行性评估与约束契约唯一交接依据，供 PM 主题分配（调研线）、Spec 契约阶段与施工轮直接引用。
- 源码根：E:\workspace\商城\knowledge-base\src\（main/preload/renderer/core/shared/mcp/types 七面）；基线 v0.21.0 装机版，134 测试文件 / 2307 例全绿 / tsc --noEmit 零诊断。
- 版本锚定（实测 package.json + ops-report 在册实装值）：Electron 33.4.11 / React 18.3.1 / Vite 5.4 / electron-vite 2.3 / vitest 2.1.9 / TypeScript 5.5 / react-markdown 9 / esbuild 0.24 / electron-builder 24.13.3；runtime 依赖 9 枚（@modelcontextprotocol/sdk、gray-matter、react、react-dom、react-markdown、rehype-raw、remark-frontmatter、remark-gfm、zod）。
- 只读参考：deliverables\expert-team-21\docs\（architecture.md/spec.md/qa-report.md/rig-report.md/ops-report.md/decisions\）、expert-team-20\ 批 2/批 4 DESIGN 与 system-design。行号引用一律当日源码实读重锚（Cognee 在册坑：历史文档行号仅参照，行号漂移坑 2026-12-25 设计契约轮判例）。
- P0 合规声明：本文不含 emoji 功能图标（图标面纪律 = icon-paths 30 名锁定，icon-governance.test.ts 守护）；不含紫粉渐变方案；不含模板味占位文案。

---

## 0. 契约面基线总览（评估锚点，全部实读源码核定）

| 契约面 | 现值 | 证据 | 对 UI 专项的约束 |
|---|---|---|---|
| runtime 依赖 | 9 枚零新增红线 | package.json dependencies 实数 9（node JSON.parse 自验） | 5 迭代全部 UI 面零新依赖达成——纯 CSS/纯 React/纯 TS 可达（§2 路线矩阵全部满足） |
| 测试基线 | 134 文件 / 2307 例全绿 | 任务书基线 + qa-report §2 独立复证 + ops-report §3 bump 后复跑 | 受保护基线零弱化（§5 清单）；每迭代增量只增不减 |
| 设计 token 面 | global.css token 分区 :root（约 90 枚 token）+ 暗色覆盖分区 | src\renderer\styles\global.css:11-192（:root）/:201-302（[data-theme="dark"]）/:303（分区结束标记） | token 只增不改纪律；分区外零字面量（tokens.test 13 例守护） |
| 主题三态 | light/dark/system 三模式 → data-theme 二值挂载 | App.tsx:229-239（mode==='dark' \|\| (mode==='system' && mq.matches) → setAttribute light/dark）；global.css:194-200 头注 | 深色覆盖仅颜色类 token；结构类豁免登记 :296-301——主题迭代新增颜色 token 须同步暗色覆盖 + COLOR_TOKENS 名单 |
| 列表密度三档 | compact/standard/loose，data-density 属性驱动 | ItemList.tsx:232（config?.list?.density 读取）/:446/455/505（section 级挂载）；global.css:978-993（覆盖块）；view-state.ts:543-547（setConfig 落盘链路） | 密度 = 间距族结构 token 覆盖，暗色零改动口径延续 |
| 行高四值 | 64/108/116/26（compact/standard/loose/置顶标题） | shared\constants.ts:274-280；rig 实测标定 57.2/104.4/112.4/25.6（±20% 带零修正义务——CHANGELOG [0.21.0] 披露） | UI 主题改行几何（padding/字号/摘要行）= 行高常量联动义务（§4.1 红线） |
| palette 动作数 | 45 | renderer\lib\commands.ts 实数 45；__tests__\bulk-pdf-plan.test.ts:54-57 toHaveLength(45) | UI 迭代新增面板动作 = 45→46 受控三点套 + 独立 D6 裁定（不得援引先例自动放行） |
| IPC 频道 | 93 | shared\__tests__\batch4-contract-guards.test.ts 钉（qa-report §3 终态零漂移） | UI 专项预计零新增频道（纯渲染层）；若触碰 = 受控更新 |
| overlayOpen | 21 项 | App.tsx 层序名单（batch4/batch5 守护链在册） | 新增浮层（如溢出菜单）= 21→22 受控 + closeTopLayer 插位——成本非零，优先零浮层方案 |
| 应用内快捷键 | 9 枚 + 全局 Ctrl+Alt+J | shortcut-table.ts 注册表；shortcuts.test.ts 131 例；constants.ts:255 | UI 迭代键位面零触碰纪律；新键位须过注册表冲突预检 |
| 图标名单 | 30 名锁定 | icon-paths.ts/core/media/objects 四文件；icon-governance.test.ts:347-358 名单 + :496 覆盖断言（实测 22 例守护） | 新 UI 元素优先复用 30 名或纯文本按钮先例；新增 = 受控预授权先例（C95 message-square 29→30） |
| tokens 守护 | tokens.test.ts 13 例（实测 it( 严格计数） | styles\__tests__\tokens.test.ts:144-271（COLOR_TOKENS :81 / 暗色覆盖 :244-271 / 分区外零字面量 :152 / 等值红线 :166 / 豁免清单 :224） | 每主题迭代的 token 面变更必须过该守护 + COLOR_TOKENS 暗色名单同步 |
| 状态分层 | ADR-003 三档表；store.ts 零触碰红线（状态面） | state\store.ts 2347 行；函数体伴生最小增量先例（R11 案 B——batch5 it12 伴生两行钉） | UI 迭代新增状态一律组件本地态或 lib 信号源族（C-19 纪律）；store 状态字段零新增 |

渲染层关键结构事实（实读）：

- App.tsx（512 行）：.app 三行结构 = topbar（:406-437，brand + SearchBar + 6 钮 + sync-status）/ .app-body（Sidebar + .list-column(TabBar+ItemList) + 右区双 pane 容器 + BulkActionBar）/ StatusBar；焦点模式根类名 focus-mode（:403-405）。
- 组件目录实数：53 个 .tsx 组件 + 4 个 icon-paths 文件，合计 13118 行；Top 件 = ViewerEditor 1279 / SettingsDialog 1265 / ItemList 784 / SiyuanSyncPanel 633 / MarkdownEditor 550。
- CSS 架构实数：单文件 global.css 5355 行 / 648 个类选择器（行首 . 计）/ 14 个分区标记（/* ==== 大节）；零 CSS modules / 零 CSS-in-JS / 零预处理器——纯全局类名体系。
- 内联 style 实数：全渲染层仅 8 处（ItemList 4 = C120 spacer 双分支×2 + Icon 1 尺寸 + TagColorPicker/OutlinePanel/HoverPreviewCard 各 1）——C120 spacer 内联先例 = C-20 结构值豁免口径（ItemList.tsx:601-603 注释；expert-team-20 批 4 DESIGN 附录 C-20「结构值零 token 化——width/height 不在 tokens.test ④ 治理面」）。

---

## 1. 现状盘点（任务项 a——源码只读，file:line 证据）

### 1.1 设计 token 体系（视觉 token 层基线）

**token 分区结构**（global.css:11-303，「唯一允许字面量视觉参数的区域」）：

- :root 分区（:12-192）——七族：表面分层（--bg/--surface/--bg-alt/--bg-hover/--border/--border-strong :16-21）、墨色字阶（--text/--text-dim/--text-faint :24-26）、主色 teal 族（--accent #0d9488 及衍生 14 枚 :29-45，含 --brand-gradient 组装型）、语义色（danger/ok/mark/warn :48-61）、徽标色（badge 族 + --badge-lock/--find-toggle-active :64-78）、代码/引用/输入底 + 滚动条 + 遮罩（:81-92）、弱化色（--todo-done/--wiki-unresolved :98-102）、标签色板八键（:107-114）；结构族：圆角 8 档（:117-124）、阴影 5 枚 + --ring（:127-131）、字号 10 档含 12.5/13.5 中间档等值红线（:134-143）、阅读字号变量链（:147-149）、间距 10 档刻度（:152-161）、布局 7 枚（:164-170）、动效族 duration/ease/motion-*（:171-180）、图标尺寸三档 16/20/24（:189-191）。
- 暗色覆盖分区（:201-302）——仅覆盖颜色类 token；结构类（圆角/字号/间距/布局/动效/阴影/图标尺寸）豁免登记注释 :296-301；color-scheme: dark 原生协调 :203；--brand-gradient 组合型豁免 :226。
- 分区边界纪律：暗色分区置于「token 分区结束」标记（:303）之前——暗色字面量全落分区内，tokens.test「分区外零字面量」断言（:152）无需开口子。

**主题三态机制**：设置三模式 light/dark/system（App.tsx:229-239 有效主题推导 + mq 监听）→ document.documentElement data-theme 恒二值挂载；light 无覆盖块完全惰性 → 浅色零回归（:197-198 头注）。阅读字号档位同惯例：data-font-size 三档（App.tsx:220-225；global.css:305-314 两块仅含 var() 引用）。

**密度与行高 constants 面**：

- 密度三档 CSS 覆盖块：global.css:978-993（.item-list[data-density='compact'/'loose'] 仅结构 token 间距族覆盖；standard 默认档零规则零回归；摘要行 compact 隐藏 :987-989）。
- 行高四常量：constants.ts:274-276（COMPACT 64/STANDARD 108/LOOSE 116——CSS 结构估算注释 :268-273）+ :280（PIN_TITLE 26）；ItemList.tsx:342 密度→行高映射；rig 实测标定 57.2/104.4/112.4/25.6 全落 ±20% 带（零修正义务——CHANGELOG [0.21.0]）。
- 分片常量族：constants.ts:286-287（VIEWER_FIRST_CHUNK_BLOCKS=30 / VIEWER_CHUNK_BLOCKS=25）。

**token 守护面**：tokens.test.ts 13 例——分区结构完整（:145-148）/ 分区外零 #hex 与零 rgba（:152-158）/ 必备名单定义（:160-164）/ 既有值保留不改等值红线（:166-175）/ 正文 radius/font-size 零裸值（:177-185）/ box-shadow 零色值字面量（:187-195）/ 间距刻度零裸字面量（:197-208）/ 列宽三处同源（:210-222）/ 豁免清单钉死（:224-242）；暗色族 4 例——覆盖分区位于 token 分区内（:252-258）/ COLOR_TOKENS 名单全量覆盖防漏调校（:260-264，名单 :81-117）/ color-scheme 声明（:266-269）/ 分区外零字面量断言不变（:271-）。

### 1.2 组件面（components/ 清单与规模）

53 个组件（13118 行）+ Icon 族 4 文件。按族归类（UI 主题迭代的承载面盘点）：

| 族 | 成员（行数） | 规模特征 |
|---|---|---|
| 核心三列 | ItemList 784 / ViewerEditor 1279 / Sidebar 190 | 双热区件（上轮 R2/R3 在册）——ItemList 四迭代触碰史、ViewerEditor 三迭代触碰史 |
| 编辑面 | MarkdownEditor 550（pendingEditorCursor :208-222）/ ViewerEditor（动作行 :956+，18-19 条件钮） | 编辑态长文面；动作行拥挤 = OBS-4 |
| 视图面 | CalendarView 261 / DatabaseView 431 / WeeklyView 144 / ReviewView 367 / QueryBlock 247 | 五段视图切换族（ViewModeSwitch 在 CalendarView） |
| 对话框族 | SettingsDialog 1265 / ClipDialog 322 / ImportDialog 278 / TagManageDialog 272 / BackupDialog 381 / NoteKeyDialog 222 / ExportDialog / MergeConfirmDialog / RenameConfirmDialog / UnsavedChangesDialog / TemplateDialog / TagBatchDialog | modal 家族同构形态（global.css:1551+ 分区）——组件精细化主题的主要收敛面 |
| 面板族 | OutlinePanel / LinkPanel / HistoryPanel 199 / HitPreviewPanel / RelatedPanel / AiPanel 445 / SiyuanSyncPanel 633 / FilterPanel | 三面板互斥 + 独立面板族；大纲/链接/命中/相关/历史同族形态先例（global.css:2362+ 注释「大纲/链接/历史同族形态」） |
| 条/栏族 | TabBar 121 / StatusBar 113 / BulkActionBar 268 / SearchBar 327 | 布局信息架构主题主承载面（TabBar 溢出 = OBS-3；StatusBar 第二暴露面） |
| 浮层族 | CommandPalette 245 / QuickSwitcher / QuickCaptureOverlay / HoverPreviewCard / SlashMenu / ImageLightbox / TagColorPicker | z-index 45 族分层在册（global.css:3744 注释）；palette 同标题不可辨 = OBS-5 |
| 媒体/收集族 | MediaPlayer 244 / VideoSaver 442 / LinkCollector / CaptureWindow / SelectionAi 388 | 媒体附加控制条「增强不替换」口径（global.css:1327 注释） |
| 空态/基础 | EmptyState（iconNode 24px 独立档 + 52px 容器 + 六槽位类名族）/ Icon + icon-paths 四文件（30 名） | 空态单面收敛纪律（上轮 DESIGN 裁定）；图标 30 名锁定 |

组件守护面（__tests__ 实存）：item-list-lock-badge 4 例 / item-list-search 6 例（4+2）/ icon-governance 22 例 / markdown-editor-paste / media-player / merge-confirm-dialog / settings-dialog / tag-manage-dialog / unsaved-changes-dialog / video-task-indicator / bulk-action-bar / history-panel。

### 1.3 CSS 架构（类名规范与内联 style 边界）

- **单文件分区架构**：global.css 5355 行按功能版本分区——14 个 /* ==== 大节 + 数十个 ---- 小节；分区头注登记特性版本与判例（如 :4550「C95 AI 问答面板——全部消费既有 token 零新增」、:3894「C85 日历视图 append-only 零改动」）。append-only 分区是既有施工纪律：新特性 = 新分区追加，既有分区零改动为默认姿态。
- **类名规范**：kebab-case 结构类（list-item/list-item-title/list-item-snippet/palette-row/palette-row-title/tab-bar-item/tab-bar-title/viewer-actions）+ 状态类（active/btn-outline-active/btn-panel-active/sync-dot 族）+ 修饰族（btn/btn-icon/btn-sm/btn-primary/btn-muted）。双特征断言先例：form-hint + search-trunc-hint（item-list-search.test.ts:41-43「类名双特征 = 机器可区分分支归属」）。
- **token 消费纪律**：分区头注反复申明「全部消费 token，禁新增字面量」（:2215/:2323/:2362 等）；一次性结构值豁免需显式注释登记（如 :446 brand 9px「一次性结构微调值（豁免，不进静态检查）」、:997 list-empty 48px「空态一次性结构值（豁免）」）。
- **内联 style 边界（C120 spacer 内联先例）**：全渲染层内联 style 仅 8 处；C120 spacer（ItemList.tsx:603/638/777/781）= 窗口布局动态值——属结构值面，注释明示「inline style 结构值面 C-20 豁免口径」（:601-603）。裁定含义：动态布局值（窗口 pad/尺寸）可内联，主题视觉参数（色/距/圆角/字号）必须走 token——UI 主题迭代新增样式一律类名 + var(--*)，内联仅许动态结构值。
- **动效面**：3 枚 keyframes（kb-fade-in/kb-rise-in/kb-rise-sm-in :412-414，只动 opacity/transform 合成层动画红线 :405）+ 按压反馈 2 枚（:417-424）+ 过渡族五连（:387-395，含 transform ease-out 档）+ reduced-motion 全局归零（:397-402，零逐组件处理/零 JS 动效/零 matchMedia）。入场为主退场即时（React 条件渲染卸载即消失——:406-408 克制裁定，animationend 退场状态机不做）。
- **响应式面**：零宽度断点——唯一媒体查询 = prefers-reduced-motion（:397）。960 窄屏行为为 flex 涌现态非设计态（rig S11 实测 headerH 89 vs 设计 52，pageOverflowX false——OBS-7 机制面，§7.5）。

### 1.4 性能守护面（C120/C121 接线常量与调度纪律）

**C120 列表行窗口化**（0.21.0 iter-5 接线，终态在位）：

- 纯核心：lib\virtual-list.ts computeWindow（firstVisible=floor(scrollTop/rowHeight)/visibleCount=ceil/start−overscan/end+overscan/padTop/padBottom——头注锁定公式；virtual-list.test 16 例守护）；lib\list-window.ts layoutRowWindow（统一索引空间 [置顶(0..P-1), 余量(P..P+R-1)] 两组切片映射 + 置顶标题行常量偏移 + spacer 透传；list-window.test 6 例）。
- 组件接线：ItemList.tsx:56-61（import 面）/:342（密度→行高映射）/:350-368（rAF 节流单挂载单在途 + 清理四件套）/:719-723（普通列表窗口计算——computeWindow + layoutRowWindow 编排）/:566-576（搜索分支 P=0 退化同谱）/:600-638 与 :773-781（spacer 内联 + DOM 序纪律：header → 提示行 → padTop spacer → slice 行 → padBottom spacer）。
- 视觉零差契约：spacer 总高容器 = padTop + 窗口行 + padBottom 高度守恒恒等（virtual-list.ts 头注「零绝对定位零负 margin」；batch4 C100 契约 verbatim 承接——list-window.ts 头注）。

**C121 长文分片**（0.21.0 iter-5 接线，rig 裁决 KEEP）：

- 纯核心：lib\viewer-chunk.ts chunkBodyByBlocks（:43，围栏原子 FENCE_RE 状态机 + 表连续行天然一块 + 重组恒等）+ planChunks（:110，首屏切片数 + 空闲批次数调度决策纯核心；viewer-chunk-schedule.test 6 例）。
- 组件接线：ViewerEditor.tsx:297-309（groupRenderUnits：segments → embed 原子 + text 逐块分片 chunksPer=1）/:309（planChunks(30/25) useMemo）/:321-330（requestIdleCallback timeout 500 防饿死 + 非支持环境 setTimeout 回退 + cancelled 竞态防御）/:1229-1230（append-only 前缀 slice 只追加不重排——底部零跳动；短笔记 ≤ 阈值单次全量零调度零退化）。
- per-instance 内聚：双 pane 独立分片（batch5 it13 守护面）；effect 编排组件局部（ADR-003 档三——store.ts 零触）。

**调度纪律汇总**（UI 主题迭代不得回退的行为契约）：rAF 单挂载单在途（ItemList :350-368）/ 空闲增量 append-only 零重排（ViewerEditor :1229-1230）/ 常量驱动（30/25/行高四值/overscan 5——constants.ts:264-287）/ 合成层动画红线（global.css:405——只动 opacity/transform）/ 大列表无 stagger 默认不做（:408）。

### 1.5 测试结构（守护模式盘点）

- **分布**：134 文件 = renderer 65（lib 55 + components 10 + styles 1）/ core 33 / shared 23 / main 10 / mcp 3。
- **batch5 契约守护**（shared\__tests__\batch5-contract-guards.test.ts，13 例 it1-it14，it6 保留位零指派）：逐迭代 append-only——it1/it3/it4/it5（iter-1）/it7（iter-2）/it2/it8/it9/it10（iter-3）/it11/it12/it13（iter-4）/it14（iter-5b）；每迭代守护对前迭代零触（头注逐条申明「append-only 零弱化」）。守护形态 = 源码级 readFile + toContain 字面量断言（canary 族）+ 计数钉（toHaveLength）。
- **纯核测试面**：lib 纯函数零 DOM 零 IPC 零 store 节点可测体例（virtual-list/list-window/viewer-chunk/tab-state/weekly-stats/weekly-summary/srs-due-hint/word-count 等——block-embed 同族纪律）；UI 主题迭代的新增编排逻辑应优先落此面。
- **结构断言模式**：item-list-search.test.ts 源码级 indexOf 锚点族（:27-40 落点序断言 + :41-43 类名双特征 + :45-48 调用计数恰一次 + :50-54 CSS token 纪律）——无 jsdom 基建下的呈现面钉法（tag-manage-dialog.test 手法先例）；tokens.test.ts CSS 静态检查族（分区边界/字面量扫描/名单覆盖）。
- **反作弊五禁**（qa-report §1 五类机械核验，test-integrity-anti-gaming 权威）：①测试文件/用例被删（文件清单零缺失 + it( 计数零减）②保留测试断言数下降/删 import 族（expect 计数只增 + 镜像 cmp IDENTICAL）③新增 skip/xfail/.only/focus（numPending/numTodo=0；红相位以台账登记承载零 skip 静音）④断言硬编码实现输出/裸 any/tsconfig 弱化（期望值溯源契约文档 + 裸 any 零 + @ts-* 零）⑤框架配置篡改（package.json/tsconfig×3/vitest.config mtime + 内容指纹）。
- **literal-stable 消解先例**（C120 与字面量钉碰撞的零执行消解）：item-list-search.test.ts:27 锚点 `{visibleHits.map((hit: SearchHit)` 字节稳定——窗口化接线方式 = 渲染名 visibleHits 保持（allHits 全量口径 + hitWin 窗口 slice），锚点零改动（测试头注 iter-5 受控更新登记①「优先落位，三点套①零执行登记」）。**该先例是 UI 迭代与结构断言碰撞的首选处置：改接线方式迁就锚点，而非改锚点。**

---

## 2. 零新增依赖技术路线对比矩阵（任务项 b）

### 2.1 四维度 → 技术面映射（需求桥接）

| 需求维度 | 技术承载面 | 主战场 | 既有纪律锚 |
|---|---|---|---|
| 视觉 token 层 | global.css token 分区（:root + 暗色覆盖）+ tokens.test 守护 + COLOR_TOKENS 名单 | global.css:11-303（单点热区） | 只增不改 + 等值红线 + 暗色名单同步 |
| 布局信息架构 | 三栏骨架（.app-body/.list-column/右区）+ 顶栏/状态栏 + 视图切换族 + 密度/字号档位面 | App.tsx:406-467 + global.css 布局骨架分区 + Sidebar/StatusBar/TabBar | 三列 flex 零改动口径（iter-4 落位手术先例）+ data-* 属性驱动惯例 |
| 组件精细化 | 53 组件族规范化（对话框族/面板族/空态族/按钮族形态收敛）+ 条件渲染矩阵治理 | components/*.tsx + 对应 CSS 分区 | modal 家族同构先例 + EmptyState 六槽位类名族 + OQ9 双入口原则 |
| 交互动效 | 动效 token 族（duration/ease/motion-*）+ keyframes + 过渡族 + reduced-motion 治理 | global.css:397-424 + 组件 transition 消费面 | 合成层动画红线（只动 opacity/transform）+ 入场为主退场即时 + 大列表无 stagger |

### 2.2 路线对比矩阵（4 条可行路线，全部零新增运行时依赖）

**路线 A：token 层深化治理**——在既有 :root 分区上扩展 token 刻度（间距/字号/圆角/动效只增不改）、建立「原始值→语义别名」双层 token（如 --surface-raised/--text-on-accent 语义层）、深色态精调、密度/行高与 token 联动、动效 token 族扩展。

**路线 B：组件精细化统一**——族形态收敛（对话框族 12+ 件 prop/结构统一、面板族互斥组规范化、按钮族修饰语收敛）、条件渲染矩阵治理（ViewerEditor 动作行 18-19 钮/空态判据统一）、a11y 结构锁统一（role/aria-label 纪律成文）、组件级测试守护补齐。

**路线 C：CSS 架构分层治理**——global.css 5355 行分区再组织（按层重排：token/基础/布局/组件/特性分区）、类名规范强制（BEM-lite 统一）、内联 style 收敛复核、死类清理（648 选择器盘点）、分区边界与 tokens.test 守护同步迁移。

**路线 D：交互动效精细化**——微交互族扩展（面板入场/列表行反馈/开关态过渡系统化）、动效 token 增补（只增不改纪律内）、hover/active/focus 三态反馈一致性治理、reduced-motion 覆盖面核验、合成层动画红线守卫断言化。

| 维度 | A token 深化 | B 组件精细化 | C CSS 分层治理 | D 动效精细化 |
|---|---|---|---|---|
| 改动面 | global.css token 分区 + tokens.test 名单 + 组件 var() 消费面（间接） | components/*.tsx + 局部 CSS 分区；store 零触（信号源/本地态纪律延续） | global.css 全文件重排 + 全组件 className 面（改名波及调用点） | global.css 动效分区 + 组件 transition 消费面 |
| 回归风险 | 低-中：等值红线 + COLOR_TOKENS 暗色名单守护自动拦截漏调校；色值改动 = 13 例守护 + 暗色覆盖完整性双闸 | 中：batch5 canary 面（13 例）+ lock-badge 点数钉 + kbd-hints 面；组件 prop 变更波及调用点须逐点核验 | 高：648 选择器全局面，类名改名 = 全调用点波及 + tokens.test 分区结构断言同步迁移 + 结构断言类名双特征面（item-list-search :41-43） | 低：动效属结构族暗色豁免；reduced-motion 全局归零已覆盖新动效；性能面受合成层红线约束 |
| 测试策略 | tokens.test 只增 + 每主题 rig 明暗双底走查（对比度 ≥3:1/4.5:1 口径延续） | canary append-only + 行为例只增 + 族形态断言（源码级 toContain 先例） | 结构断言迁移 + 全量 rig 走查 + 镜像 cmp 全文件面（改动面最大 → 对账面最重） | rig 动效走查（入场/按压/过渡逐态）+ 性能面复核（零布局属性动画断言） |
| 与既有 token 体系兼容性 | 原生——该路线即 token 体系自身的深化 | 高——零 token 改动，纯结构与消费面 | 中——分区边界是守护锚，再组织须 tokens.test 同步 | 高——动效 token 只增不改，既有三档 duration 延续 |
| 热区集中度 | global.css 单点（独占期） | 组件面分散（可并行度高） | global.css 单点（全文件——最重独占） | global.css 动效分区（可与其他分区并行） |
| 建议迭代位 | 靠前（后续主题全部消费 token——token 层是地基） | 居中（消费稳定 token 后做结构收敛） | 压轴或跨轮（风险最高，需最完整回归预算；若预算不足建议降级为「分区内治理」不做全文件重排） | 与 A/B 穿插皆可（动效分区独立性最强） |

**否决路线（登记防复议）**：

- E 第三方组件库/CSS 框架（Radix/Tailwind/antd 类）：违反零新增运行时依赖红线（9 枚 deps 锁定）——且与既有 648 选择器全局类名体系冲突面不可控。否决。
- F 推倒重来（全量重写 CSS/组件树）：任务书继承红线明文「在既有纸白+teal token 体系上迭代升级而非推倒重来」；且 2307 例守护面与结构断言体系全部失效，回归成本不可接受。否决。

**矩阵结论**：四路线全部满足零新增依赖 + P0 三禁约束；依赖序建议 A（token 地基）→ D（动效，可与 B 并行——分区正交）→ B（组件收敛）→ C（治理压轴或降级）。5 主题具体分配归调研/PM 线裁定（OPEN-DECISIONS OD-22-1），架构侧提供本依赖序作为排期约束输入。

---

## 3. 热区分析与串行纪律（任务项 c）

### 3.1 预计高频触达面（按 5 主题全入估计）

| 热区 | 触达主题 | 触碰形态 | 风险等级 |
|---|---|---|---|
| global.css（5355 行单文件） | 全部 5 主题 | token 分区扩展/动效分区/组件分区追加/布局分区 | 单点热区——最高（见 3.2 规则） |
| ItemList.tsx（784 行） | token/布局/组件主题 | 行几何（padding/字号联动行高常量）/密度面/徽标面 | 高——上轮 R2 四迭代触碰史；C120 窗口化接线面（:719-781）邻接 |
| ViewerEditor.tsx（1279 行） | 组件精细化/布局主题 | 动作行（OBS-4 承载）/meta 区/正文排版 token 消费 | 高——上轮 R3 三迭代触碰史；C121 分片接线面（:297-330）邻接；it13 canary |
| App.tsx（512 行） | 布局信息架构主题 | 顶栏（OBS-7）/三栏骨架/双 pane 容器 | 中——overlayOpen 名单面 + batch5 it11 App 断言面 |
| CommandPalette.tsx（245 行）/TabBar.tsx（121 行） | 组件精细化/布局主题 | OBS-5/OBS-3 承载面 | 中——it11 canary 字面量面（TabBar a11y 结构锁逐字钉） |
| Sidebar.tsx/StatusBar.tsx | 布局主题 | 次级暴露面/条目面 | 低-中 |
| MarkdownEditor.tsx（550 行） | 交互主题 | OBS-2 承载面（:208-222）/编辑态动效 | 中——markdown-editor-paste 守护面邻接 |
| constants.ts | token/性能联动主题 | 行高四值/分片常量/overscan（:264-287） | 中——batch4 常量钉邻接（INDEX_FILE_VERSION 等零触） |
| store.ts（2347 行） | 谨慎面 | 函数体伴生最小增量（R11 案 B 先例）；状态字段零新增红线 | 高敏感——红线件，非必要不触 |
| lib/__tests__ + components/__tests__ + styles/__tests__ | 全部主题 | 守护只增 + canary 追加 | 低——append-only 纪律内 |

### 3.2 串行纪律建议（沿上轮 R2/R3 先例）

总原则：**并发 ≤2 且热区串行**（上轮 R2 ItemList 四迭代/ViewerEditor 三迭代全串行先例承接）。具体规则：

1. **global.css 单点热区规则**（本轮新增纪律，ADR-22-02 承载）：global.css 是 5 主题共同单点热区。同一施工波次内**至多 1 个迭代允许写 global.css**（单写者制）。若工期要求双迭代并行，唯一安全形态 = **分区归属切分**：两迭代各自拥有不相交的分区段（如 A 持 token 分区 :11-303、B 持动效分区 :397-424），各自只在自己的分区内 append-only 追加，边界标记（/* ==== */ 与「token 分区结束」）与 token 分区归主题迭代独占；分区头注登记归属（先例：分区头注即版本登记面）。违反分区归属 = 文件级冲突高危面。
2. **ItemList.tsx/ViewerEditor.tsx 双热区**：延续上轮串行序纪律——同波次不同时触碰；区域划分并行仅在分支插入点物理分离时允许（上轮 iter-2/iter-3 压缩方案先例：ItemList 两分支同族代码形态，冲突概率低但须文件级预检）。
3. **组件新文件 vs 既有组件**：新建组件文件（如新视图/新对话框）可安全并行（零冲突面）；既有组件改造按 3.1 热区表串行。
4. **守护测试面**：每迭代新建/追加守护测试文件本身 append-only 可并行（batch6 体系建议见 §5.3）；但同一守护文件（如 batch5-contract-guards.test.ts 若续用）单写者。
5. **推荐串行骨架**：主题迭代 1→5 默认全串行（热区高度重叠事实）；唯一建议并行对 = 「global.css 分区正交 + 纯新建组件文件」组合（双迭代并发上限 2）。C 路线（CSS 全文件治理）若入选必须独占一个完整迭代（全文件重排无法分区切分）。

---

## 4. 性能守护约束（任务项 d）

### 4.1 C120/C121 接线面不得回退清单

| 守护项 | 契约内容 | UI 迭代触碰形态 → 义务 |
|---|---|---|
| computeWindow/layoutRowWindow 纯核心 | 窗口算术零改动消费（virtual-list.test 16 例 + list-window.test 6 例守护） | UI 主题不得改窗口公式/常量语义；只可消费 |
| 行高四常量联动 | VIRTUAL_ROW_HEIGHT_COMPACT/STANDARD/LOOSE=64/108/116 + PIN_TITLE=26（constants.ts:274-280）与 CSS 行几何联动 | **任何改 .list-item padding/字号/摘要行 display/密度块的视觉主题 = rig 重标定义务**（±20% 带口径延续；实测数据落 ITERATION-NOTES 后回写注释——AC-09 measure-before-change） |
| spacer 总高容器 verbatim | padTop + 窗口行 + padBottom 高度守恒恒等；零绝对定位零负 margin（C100 视觉零差契约） | UI 主题不得把 spacer 技法改绝对定位/transform 平移；行几何变化经常量面吸收 |
| rAF 节流纪律 | 单挂载单在途 + 清理四件套（ItemList.tsx:350-368） | UI 主题不得新增并行滚动监听/在滚动回调内做布局读取（layout thrash 面） |
| renderNoteRow 行内面 | 窗口化不动行内徽标面（lock-badge 点数=3 钉） | 徽标/行结构变化 = lock-badge 4 例守护碰撞预检义务 |
| planChunks 30/25 + 调度纪律 | 首屏优先 + 空闲增量 append-only 零重排 + requestIdleCallback timeout 500 防饿死（ViewerEditor.tsx:309-330） | 正文排版 token 变化不影响分片纯核心（块边界 = 空行界，与样式无关）；动作行/meta 区变化不触分片面（segments 仅 body）——但 ViewerEditor 热区串行纪律延续 |
| 合成层动画红线 | 只动 opacity/transform（global.css:405）；大列表无 stagger 默认（:408） | 交互动效主题新增动效一律合成层属性；列表行 stagger 若被主题要求 = 推翻既有裁定的显式登记项（不建议） |

### 4.2 列表与检索性能基线（上轮实测——零退化对照锚）

| 档位 | listAll | buildAll | persist | search |
|---|---|---|---|---|
| 1000 条 | 111.9ms | 160.1ms | 115.3ms | 33.21ms |
| 5000 条 | 555.3ms | 876.3ms | 349.0ms | 187.52ms |
| 10000 条 | 1105.8ms | 2146.0ms | 624.3ms | 375.48ms |

（CHANGELOG [0.21.0] 实测基线三点数据表——万条 <1s 零退化口径。）辅助锚：10k 库 GUI 全量渲染基线 8652ms（窗口化延期施工轮标定对照——rig 0.20.0 在册）；头面 warm search max 233ms <1s。UI 主题迭代若触渲染路径（行结构/正文排版），rig 复测对照本表——**无悬崖口径**（相邻档位无数量级跳变）为放行判据之一；AC-09 纪律：改动测量面先测基线再改。

---

## 5. 测试策略约束（任务项 e）

### 5.1 受保护基线清单（零弱化——实读严格 it( 计数锚定）

| 守护面 | 例数 | 文件 | UI 专项触碰预判 |
|---|---|---|---|
| siyuan 族 | 192（23+43+48+67+11） | core\siyuan\__tests__ 五件 | 零触碰（同步面不在 UI 主题内） |
| note-service | 30 | core\__tests__\note-service.test.ts | 零触碰（写路径基线） |
| shortcuts | 131 | renderer\lib\__tests__\shortcuts.test.ts | 零触碰（Esc 层序/注册表面）；新键位才触（预检义务） |
| palette 动作计数钉 | 45（toHaveLength 精确钉） | renderer\lib\__tests__\bulk-pdf-plan.test.ts:54-57 | 新增面板动作 = 受控三点套（§5.4） |
| badge-lock 接入点数 | 3（4 例守护） | components\__tests__\item-list-lock-badge.test.ts | 徽标面主题迭代预检（badge-enc 独立类名先例——不复用 badge-lock 类名） |
| tab-state | 7 | renderer\lib\__tests__\tab-state.test.ts | 零触碰（纯核六函数）；TabBar 布局主题不触信号源 |
| tokens | 13 | styles\__tests__\tokens.test.ts | 每主题 token 面变更必过（只增 + COLOR_TOKENS 暗色名单同步） |
| virtual-list | 16 | renderer\lib\__tests__\virtual-list.test.ts | 窗口公式零改动消费；行高变化经常量面不动此件 |
| item-list-search | 6（4+2） | components\__tests__\item-list-search.test.ts | 行结构/列表布局主题碰撞预检（literal-stable 消解首选） |
| ipc-contract | 59 | shared\__tests__\ipc-contract.test.ts | 零新增频道则零触（Object.entries 通用断言自动入网先例） |
| batch4-contract-guards | 12 | shared\__tests__\ | 常量钉（IPC 93/PREFS_VERSION 4/SRS_VERSION 1/INDEX_FILE_VERSION 1/MCP 18）零触 |
| batch5-contract-guards | 13（it1-it14，it6 保留位） | shared\__tests__\ | append-only 先例模板（§5.3）；既有 13 例零触 |
| kbd-hints | 7（含例7 顶格钉 45 同源口径） | renderer\lib\__tests__\kbd-hints.test.ts | palette 动作面碰撞预检（三点套③） |
| icon-governance | 22 | components\__tests__\icon-governance.test.ts | 图标面主题必过（30 名名单 + P0-1 码位扫描 + 豁免登记册） |
| 其他纯核族 | weekly-stats 9 / srs 15 / list-window 6 / viewer-chunk-schedule 6 / prefs-split-layout / note-crypto 10（实读） | lib/core __tests__ | 数据面零触碰；消费面变化不触守护本体 |

### 5.2 反作弊五禁（每迭代门禁机械核验——qa-report §1 体例承用）

① 测试文件/用例被删禁止（文件清单零缺失 + it( 计数零减——134 基线只增）；② 保留测试断言数下降/删 import 族禁止（expect 计数只增 + 受保护件镜像 cmp IDENTICAL）；③ 新增 skip/xfail/.only/focus 禁止（numPending/numTodo=0；红相位以台账登记 + 源码先行承载）；④ 断言硬编码实现输出/裸 any/tsconfig 弱化禁止（期望值溯源契约文档；裸 any 零；@ts-* 零；配置文件 mtime 陈旧自证）；⑤ 框架配置篡改禁止（package.json deps 面/tsconfig×3/vitest.config.ts/electron.vite.config.ts 零触——UI 专项全部在源码面达成）。执行方式沿先例：独立机械扫描脚本落仓外（Temp/）+ 快照镜像 cmp + 源码锚点实读；仓库非 git 以「文件清单 + 计数台账 + mtime 自证 + 镜像 cmp」替代 git diff。

### 5.3 新 UI 主题测试接线模式先例（四式承用 + 本轮建议）

| 模式 | 先例 | 适用面 |
|---|---|---|
| append-only | batch5 逐迭代 itX 落位（每迭代守护对前迭代零触，头注申明） | 每迭代新建 batch6-contract-guards.test.ts（建议——本轮新守护体系，batch5 保持冻结）或续号追加；守护文件单写者 |
| canary（源码级挂载断言） | batch5 it3/it7/it8/it9/it10/it11/it12/it13 族（readFile + toContain 字面量） | 新组件挂载/新类名落位/新导出在位断言——UI 主题「建成即钉」标准件 |
| literal-stable 消解 | item-list-search.test.ts:27 锚点字节稳定（C120 接线方式吸收锚点变化，三点套①零执行） | 结构断言碰撞首选处置：改接线方式迁就锚点；不可行才走受控更新（锚点更新 + 语义断言保持 + 行为例只增） |
| 受控三点套 | D6 view.split 44→45（commands.ts 动作 + bulk-pdf-plan :57 计数钉 + kbd-hints 例7 顶格钉同轮登记；独立 D6 裁定） | palette 动作增量唯一合法路径；每动作独立裁定不得援引先例自动放行 |

**本轮建议**：① 每迭代守护测试 = 新 batch6 体系 canary 族（append-only，逐迭代 itX 落位 + 头注登记链）；② CSS 面 = tokens.test 只增 + 结构断言（类名双特征纪律——新类族给机器可区分特征）；③ 新增编排逻辑优先落 lib 纯函数（node 可测体例——C-19 信号源族先例）；④ 视觉面 = rig 走查义务（截图基线 + 明暗双底对比度走查口径延续，S4 明暗双底 ≥3:1 判例）；⑤ 行为例只增纪律全程有效（既有例零触碰零弱化）。

### 5.4 受控更新协议（碰撞处置序）

碰撞预判 → 首选 literal-stable 消解（接线迁就锚点）→ 次选受控更新（锚点/计数原位替换 + 头注登记链 + 断言判别力零弱化自证 + 行为例只增）→ 每次受控更新独立登记（OPEN-DECISIONS/DECISION-LOG 体例）。禁止项：删测试转绿/弱化断言/区间化精确钉（qa-report §1 第 4 类「守护钉期望值全部溯源契约文档而非实现返回值」纪律）。

---

## 6. 版本发布节奏技术流程（任务项 f）

5 迭代×5 版映射：iter-1=v0.22.0 / iter-2=v0.23.0 / iter-3=v0.24.0 / iter-4=v0.25.0 / iter-5=v0.26.0——每迭代独立 bump + CHANGELOG + 打包（任务书口径；全部 minor bump 先例延续——0.20.0→0.21.0 同构）。每迭代发布流程九步（沿 expert-team-21 ops 纪律——ops-report.md §1-§8 模板）：

| 步 | 动作 | 纪律要点（先例锚） |
|---|---|---|
| 1 | 迭代施工闭合 + 门禁复跑 | vitest 全量（PATH 前缀 E:\tool\node-v26\node-v26.15.1-win-x64）+ tsc --noEmit exit 0；JSON 落仓外 Temp\ |
| 2 | version bump | package.json version 单行 Edit（唯一源码变更面）；node JSON.parse 自验 + deps 面零触自证（Object.keys(dependencies).length=9）+ find src -newer package.json 机械自证（ops-report §1 体例） |
| 3 | CHANGELOG 条目 | [0.2X.0] - 日期；Added/Fixed 结构（[0.21.0] 体例）+ 批末收官对账（测试计数链/受控面摘要/零新增依赖声明） |
| 4 | bump 后门禁复跑 | 打包前最后闸门——vitest + typecheck 双绿（ops-report §3）；版本一致性互证（package.json = CHANGELOG 头读） |
| 5 | 构建 | npm run build（build:mcp esbuild 先行 → dist-mcp/bin.js；electron-vite 三束）→ electron-builder 24.13.3 wrapper 口径（defaultApp=true + noAsar=true——npx 直连不可用在册；wrapper Temp\kb-pack-017\eb-wrapper.cjs 用前存在性预检）--win nsis+portable 双 target；PATH 注入三件（devshim + node_modules\7zip-bin\win\x64 + node-v26）；构建窗内 src 零文件变动 |
| 6 | 金丝雀 smoke | --user-data-dir=Temp\kb-smoke-02X\userdata 隔离（默认库 = 金丝雀内 userData/kb——结构性隔离）+ --disable-features=CalculateNativeWinOcclusion；窗口标题「本地知识库」在位；PE 版本资源 + asar 内 package.json 版本面核验；真实配置 %APPDATA%\local-knowledge-base\config.json SHA256 前后对账全等；PID 定点 taskkill /PID x /T /F（禁 /IM）+ 金丝雀目录清理 |
| 7 | 产物三向对账 | package.json = CHANGELOG = 包内版本（asar/PE/latest.yml sha512）全等；SHA256 + 大小落报告；体积增量与特性增量相称性目检 |
| 8 | 快照纪律 | deliverables\expert-team-2X\snapshots\iter-N 镜像（零 git 环境回滚锚点——上轮 iter-1~iter-5b 六镜像先例）；触碰面 = 镜像 diff 恰合声称修改集（编排者六路核验体例） |
| 9 | 仅打包不装机 | 装机需用户另行确认（DEPLOY 首屏明示纪律）；release/ 全量历史产物在位（回滚口径） |

**真实库零触达（全程硬约束）**：E:\tool\zsk 与 E:\tool\zsk\data 零触达——金丝雀隔离为唯一启动面；rig 轮 ZERO_TOUCH_CONFIRMED 的 mtime-in-window 扫描判定法可复用于每迭代门禁（337 条目零窗内 mtime 口径）。

**每迭代交接台账建议**（编排者代录面）：文件数/例数/通过数三值链（2307 起点只增）+ 受控面摘要（palette 动作数/IPC/overlayOpen/图标名单/tokens 各现值）+ 门禁链状态。

---

## 7. OBS-2~7 布局观察面技术吸收可行性简评（任务项 g——供 PM 主题吸收决策）

OBS → PRD 主题池映射（prd.md §6 在册口径对齐）：OBS-2/OBS-5 → U01 焦点与输入流精细化；OBS-3 → U04 TabBar 溢出承载精细化；OBS-4/OBS-7 → U03 动作行与顶栏信息架构治理。OBS-6 已并 D-1 披露面闭合（非本轮面）。以下逐条技术面/改动量级/风险/修复候选/测试碰撞面。

### 7.1 OBS-2 新建零自动聚焦（rig：普通新建后即时输入丢失，30 字符未落达）

- 技术面：pendingEditorCursor 仅模板 {{cursor}} 路径置位——store.ts:1004-1045 createBlankNote（:1025 cursorOffset 仅默认模板命中且含光标标记时；:1045 tryBeginEditing 条件传参）；消费面 MarkdownEditor.tsx:208-222（effect：字段非 null → focus + setSelectionRange 落位 + 一次性消费清字段；el null 挂载未完成保留字段下次渲染再消费——门控已在）。
- 修复候选：createBlankNote 无光标标记分支置 pendingEditorCursor: 0（函数体最小增量——R11 案 B 先例；AppState 字段零新增——pendingEditorCursor store.ts:331/:461 已在）。注意：tryBeginEditing 为共享入口（:1271 草稿路径同用）——置位只归新建路径；编辑既有笔记路径零触（自动聚焦语义边界 = 设计师面裁定）。
- 改动量级：S（单函数体 + 行为例）。风险：低（消费门控已具备；边缘 = 焦点抢占面——新建即聚焦与保存链路交互核验）。测试碰撞：markdown-editor-paste 守护面邻接预检；batch6 canary + 行为例（聚焦落位断言）。

### 7.2 OBS-3 TabBar 溢出尾置分屏钮出视框（rig：6 标签 scrollW 616 vs clientW 340，分屏钮 266px 出视框）

- 技术面：.tab-bar 单行 overflow-x:auto（global.css:5219-5229）+ 分屏钮为滚动容器末 child（TabBar.tsx:107-118）→ 溢出态分屏钮在滚动视框外需横滚可达。
- 修复候选：案 ① sticky 定位（.tab-bar-split 加 position:sticky; right:0 + 底色垫层——零 DOM 改动，batch5 it11 全部字面量零触；Electron 33 Chromium sticky 于滚动容器内成熟）——**架构侧推荐**；案 ② 结构重构（滚动条包裹层 + 分屏钮移出容器为兄弟节点）——触 it11 a11y 结构锁逐字钉 `<div className="tab-bar" role="tablist" aria-label="打开的笔记">`（batch5:216）→ 受控更新（canary 锚点更新 + 语义保持 + 行为例只增）。
- 改动量级：S（案 ①）/S-M（案 ②）。风险：案 ① 低（sticky 与 overflow 容器既有语义零冲突；视觉垫层面设计师裁定）；案 ② 中（canary 受控 + a11y 复核）。测试碰撞：案 ① 零；案 ② it11 受控。

### 7.3 OBS-4 动作行 18 钮三行折行拥挤（rig：btnSumW 1276.6 vs rowW 633 @1280 三行折行；17 钮基线既有）

- 技术面：ViewerEditor.tsx:956+ 动作行（大纲/链接/历史/命中/相关/AI/快照等 18-19 条件钮——五条件渲染面 headings/links/hits/related/ai）；.viewer-actions flex-wrap:wrap + min-width:0（global.css:1184-1193——Bug #3 防御在位，折行是既有防御形态非缺陷）。
- 修复候选：a) 按钮分组重排（面板组/动作组/主操作组三段——纯布局零图标零 canary 触）；b) more 溢出菜单（icon-paths 30 名无 more-horizontal/ellipsis 名——纯文本「更多」按钮先例（【随机回顾】纯文本 WeeklyView 判例）或受控新图标名（C95 message-square 29→30 受控预授权先例））；c) 双档布局（宽窗单行/窄窗折叠——响应式断点引入 = global.css 零断点现状打破，须登记）。
- 改动量级：M（ViewerEditor 热区 + CSS + 条件渲染矩阵核验）。风险：中——ViewerEditor 上轮三迭代热区 + it13 canary 面 + 动作行条件矩阵（headings/links/hits/related/ai 五条件 × 分组后布局）+ rig 动作行面复验义务。测试碰撞：it11 App 面零触；ViewerEditor 源码断言面（batch5 it13 邻接）预检；more 菜单若引入浮层 = overlayOpen 21→22 受控（成本非零——优先零浮层方案 a）。

### 7.4 OBS-5 palette 同标题不可辨（rig：「加密」过滤下动作行与占位笔记行同标题「加密笔记」，双 kbd null）

- 技术面：CommandPalette.tsx:171-189——笔记行 = badge badge-{type} + palette-row-title + palette-row-time（:176-178）；动作行 = palette-row-title + kbd（仅 actionBindingFor 有绑定时渲染 :189）；加密笔记占位标题 = 「加密笔记」（note-crypto encryptedPlaceholderDoc 数据面）与 note.encrypt 动作 label 同字面 → 过滤态两行同标题；组头 palette-group-title（:227-237「动作/笔记」分组）在位但过滤态辨识度不足（rig 目检）。
- 修复候选：a) 动作行类型微标识（badge-act 类或动作行左置 Icon 槽——30 名内复用或纯文本；零数据面触碰）；b) 组头/分隔强化（过滤态组头可见性治理——纯 CSS）；c) 占位标题差异化（数据面——加密占位词族变更触 note-crypto 守护面，**不推荐**）。
- 改动量级：S。风险：低——CommandPalette 245 行 + kbd-hints 面（actionBindingFor 四枚映射——badge 方案与 kbd 正交零触）+ batch5 it11 App 面零触。测试碰撞：kbd-hints 7 例预检（零触预判）；batch6 canary（新类名落位钉）。

### 7.5 OBS-7 960 顶栏次级按钮隐藏（rig：S11 headerH 89 vs 设计 52、pageOverflowX false、次级按钮不可达）

- 技术面：global.css 零宽度断点（唯一媒体查询 = prefers-reduced-motion :397）——960 行为 = flex 涌现态非设计态：.topbar 固定高 52px（:438）+ .topbar-actions white-space:nowrap（:465-469）+ 六钮（App.tsx:409-436：新建/收藏链接/保存资源/推送思源/拉取思源/设置 + sync-status）无溢出承载策略 → rig 实测 headerH 89 异常 + 次级按钮不可达。
- 修复候选：a) 设计化窄屏降级（次级按钮窄屏隐藏 + palette 等价入口兜底——前提核验：六钮 palette 动作覆盖度；OQ9 双入口原则反向应用——隐藏面必须有等价可达面）；b) 顶栏溢出菜单（浮层成本 = overlayOpen 受控——不建议）；c) 仅披露（单人自用 1280+ 主场景，960 边缘 case——登记已知降级不改代码）。
- 改动量级：S-M（案 a 需 palette 覆盖度核验 + 隐藏策略；案 c 零代码）。风险：低-中（App.tsx 顶栏面 + 等价可达性核验义务）。测试碰撞：顶栏按钮面 batch 守护零钉（实读零 canary 触——canary 面在 overlayOpen/App 结构层）；若隐藏则行为例只增。
- 架构侧倾向：案 c 披露或案 a 轻降级（PM 按单人自用口径裁定——OPEN-DECISIONS OD-22-5）。

---

## 8. 未决项登记（OPEN-DECISIONS 格式——编排者统一落册）

| Date | Source | Open Item | Related Constraints | Current Leaning | Blocked By | Resolves When | Status |
|---|---|---|---|---|---|---|---|
| 2026-12-25 | 架构师 §2.2 | 5 主题终选（prd.md §6 候选池 U01-U10）vs 路线依赖序（A token 地基→D/B 并行→B 收敛→C 压轴/降级）如何合并 | 热区串行纪律；global.css 单点热区（ADR-22-02） | 调研定主题终选，架构侧依赖序作排期约束输入；U02（token 层）宜居首迭代位；C 类全文件治理若入选须独占迭代，预算不足降级「分区内治理」 | PM/调研线定稿 | Phase 2 设计定稿时 | OPEN（待 PM 裁定） |
| 2026-12-25 | 架构师 §3.2 | global.css 分区归属切分细则（双迭代并行唯一安全形态的分区边界清单） | ADR-22-02；token 分区独占制 | 迭代排期确定后按主题归属出具分区切分表 | 迭代排期定稿 | iter-1 派发前 | OPEN（待排期定稿） |
| 2026-12-25 | 架构师 §7.2 | OBS-3 修复案选择：sticky（推荐，零 canary 触）vs 结构重构（it11 受控） | batch5 it11 a11y 结构锁逐字钉 | 案 ① sticky | 设计师面视觉裁定 | 对应主题迭代派发时 | OPEN（待设计裁定） |
| 2026-12-25 | 架构师 §7.3 | OBS-4 方向：分组重排 vs more 菜单（图标受控新增 or 纯文本）vs 双档布局 | ViewerEditor 热区；overlayOpen 受控成本；30 名图标锁定 | 案 a 分组重排（零图标零浮层） | 设计师面裁定 | 对应主题迭代派发时 | OPEN（待设计裁定） |
| 2026-12-25 | 架构师 §7.5 | OBS-7 处置：设计化降级 vs 仅披露 | 单人自用装机口径；palette 等价入口覆盖度核验 | 披露或轻降级（PM 按自用口径裁定） | PM 裁定 | v0.22 启动裁定时 | OPEN（待 PM 裁定） |
| 2026-12-25 | 架构师 §0/§5.4 | UI 主题是否新增 palette 动作（45 顶格）——若新增每动作独立 D6 裁定三点套 | bulk-pdf-plan :57 计数钉；不得援引先例自动放行 | 优先零动作增量主题（OQ9 双入口既有面承载） | 主题分配定稿 | Phase 2 设计定稿时 | OPEN（约束在册） |
| 2026-12-25 | 架构师 §6 | 每迭代独立打包的 ops 成本 ×5 确认（任务书已定每迭代独立发版——本文按此给流程） | 金丝雀/快照/对账纪律每迭代全套 | 沿任务书口径执行 | — | 已定（流程给足） | RESOLVED（流程已承载） |

---

## 9. 评估结论（技术可行性总裁决）

1. **四维度全部技术可行**：UI 迭代升级专项（视觉 token 层/布局信息架构/组件精细化/交互动效）在零新增运行时依赖（9 枚锁定）约束下全部可达——token 深化/组件收敛/CSS 治理/动效精细化四路线均为纯 CSS + 纯 React + 纯 TS 面；推倒重来与第三方组件库两路线否决在册（§2.2）。
2. **既有体系是资产不是包袱**：token 分区 + 暗色覆盖 + 密度/字号档位 + 13 例 tokens 守护 + append-only 分区纪律 + canary 守护体系 = 主题迭代的天然护栏；五主题全部可在该护栏内达成，无需破坏性重构。
3. **热区纪律是排期硬约束**：global.css 单点热区（单写者 + 分区归属切分，ADR-22-02）+ ItemList/ViewerEditor 双热区串行（上轮 R2/R3 先例）+ 并发 ≤2——默认全串行 1→5 最稳；唯一建议并行对 = 分区正交 + 纯新建组件面。
4. **性能守护面零回退可达**：C120/C121 接线面（窗口化/分片调度/spacer 恒等/rAF 纪律）与 UI 主题的正交性良好——唯一联动义务 = 行几何变化触发 rig 行高重标定（±20% 带口径延续）；万级库无悬崖基线为放行判据。
5. **测试与发布流程成熟**：受保护基线 17 族清单锚定（§5.1 实读计数）+ 反作弊五禁 + 四式接线模式先例（append-only/canary/literal-stable/三点套）+ 九步发布流程（ops 纪律模板）——每迭代独立发版 v0.22.0→v0.26.0 流程完备可执行。
6. **OBS-2~7 全部可吸收**：五条观察面均为 S~M 级改动、零新依赖可达（§7 逐条）；OBS-3 推荐 sticky 案（零 canary 触）、OBS-4 推荐分组重排案（零图标零浮层）、OBS-2 单函数体增量、OBS-5 类名族增量、OBS-7 披露或轻降级由 PM 裁定。

—— 高见远（首席架构师）· expert-team-22 · 2026-12-25 · 本文只读评估零源码改动（唯一交接依据）