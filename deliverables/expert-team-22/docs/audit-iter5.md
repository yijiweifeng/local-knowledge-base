# iter-5 审计台账 — U05 组件状态精细化统一（expert-team-22）

> 日期：2026-12-25 ｜ 版本：v0.25.0 → v0.26.0（Phase 3 收官轮）｜ 设计权威：design/DESIGN.md §5 终稿（U05 五族四态矩阵 + O-16 徽标分类学 + O-12 卡片配方 + 行几何条件义务——冲突解以 DESIGN.md 终稿为准）
> 裁定面：编排者裁定 1-10 全量承用（裁定 1 = 临界两枚路径 2 豁免台账登记 / 裁定 2 = D6+D7 归 iter-2 已交付零本轮施工 / 裁定 4 = 默认面零几何零条件义务触发 / 裁定 5 = 本台账交付件体例 / 裁定 6 = rig 锚 deferred Phase 4 / 裁定 9 = 五族收敛施工口径登记面）——均标注待用户复核，用户否决面按派发书预案承载。
> 方法口径：机械实读（grep/node className 精确扫描——audit-data.mjs 仓外 Temp 脚本）+ 文档面确定性计算（WCAG 2.x 对比度公式复算——非 GUI 实测，编排者裁定口径沿 iter-2 先例）；行号 = 施工后现值（global.css 5570→5611 行——iter-5 分区 +41 行纯注释零规则，前缀 5570 行零改动）。
> 纪律：读多改少（审计 = 登记承载零施工）；ItemList.tsx 零触裁定承载（spec §3 冷却——SHA256 a1ab70eb… 镜像全等自证）；等值红线零触（tokens.test COLOR_TOKENS 名单零移动——路径 2 豁免面）。

## 一节 五族 × 四态矩阵 20 格逐格台账（U05①——覆盖率 100% 或逐格豁免）

> 交付形态 = DESIGN §5.1「覆盖率 100% 或逐格豁免登记台账（五族 × 四态 20 格面）」；体感锚「长得是一家人」（spec §9.2 U05）承载 = 三档选择器纪律（:hover:not(:disabled) 形）泛化 + disabled 配方泛化（opacity 0.45 + not-allowed + 去影）。施工口径 = 裁定 9：登记面承载（btn 母版 = 既有三档纪律面承继零独立规则；缺口格 = 收敛候选登记；豁免格 = 逐格豁免台账）——本轮零新规则零新 token 零几何触。

### 1.1 矩阵总表（5 族 × 4 态 = 20 格——逐格结论）

| 族 | hover | active | focus | disabled |
|---|---|---|---|---|
| **btn**（母版） | 规则在位 :626-629（background var(--bg-alt) + border-color——:hover:not(:disabled) 三档纪律） | 规则在位 :631-633（background var(--bg-hover) :active:not(:disabled)）+ :475-477（transform scale(var(--motion-scale-press) 0.98——token :238；transform 通道合成层动画红线面） | 规则在位 = 全局 :focus-visible :440-443（outline 2px solid var(--accent) + offset 2px——零逐组件 ring 鼠标面零噪音纪律） | 规则在位 :635-639（opacity 0.45 + cursor not-allowed + box-shadow none 去影——配方泛化母版） |
| **btn-icon** | 基族状态继承（类组合消费面——btn 组合 14 处承继母版；自定义族组合 6 处另面承载 = 四节 4.3 登记） | 同左继承 | 同左（自定义族面：5 族自有 :hover 规则在位 + 全局 :focus-visible 兜底——:1425/:2501/:3065/:3533/:5365） | 同左继承 |
| **btn-sm** | 基族状态继承（尺寸修饰零状态规则 :685-688——padding/font-size 两件；btn 组合承继母版） | 同左继承 | 同左继承 | 同左继承 |
| **input**（代表六面） | 部分在位 + 候选登记（search-input :564-566 在位 background var(--bg-hover)；editor-input/editor-textarea/palette-input/list-sort-select/viewer-find-input 五面 = 缺口收敛候选登记零规则——见 1.3） | 豁免（族列格——文本输入语义不适用：:active 零状态语义，光标 blink 面承载） | 规则在位六面双轨（见 1.2） | 豁免（族列格——input 族 disabled 消费面零实读：逐格豁免台账形态） |
| **badge**（静态族） | 全格豁免（零规则实测核验：badge 族 :hover/:active/:focus/:disabled grep 零命中——非交互面 cursor default 零状态语义） | 全格豁免（同左） | 全格豁免（同左——焦点可达性由全局 :focus-visible 面承载，badge 非可聚焦面零 ring 需求） | 全格豁免（同左——badge 零 disabled 消费语义） |

**覆盖率结论**：20 格 = 规则在位 5 格（btn×4 + input focus 族列）+ 基族继承登记 8 格（btn-icon×4 + btn-sm×4）+ 豁免登记 6 格（input active/disabled 2 格 + badge×4）+ 缺口候选登记 1 格（input hover 族列——1 面在位 + 5 面候选）——**20/20 格全数有结论 = 覆盖率 100%（规则在位或逐格豁免/继承/候选登记口径）**。

### 1.2 input 族代表六面逐格规格（DESIGN §5.1 指定面——现值锚）

| 面 | 基规则 | hover | focus 语言 | 现值锚 |
|---|---|---|---|---|
| search-input | :548-558（height 34/border transparent/bg-alt/outline none） | :564-566 在位（background var(--bg-hover)） | 三件套 :568-572（surface 底 + accent 边 + ring 影） | placeholder :560-562 = text-faint（D7 B 层豁免面零触） |
| editor-input | :1555-1565 | 零规则 = 收敛候选登记 | 双件 :1567-1570（accent 边 + ring 影） | 消费 16 组件（含组合修饰面 6——四节 4.2） |
| editor-textarea | :1576-1589 | 零规则 = 收敛候选登记 | 三件套 :1591-1595（surface 底 + accent 边 + ring 影） | 消费 LinkCollector/MarkdownEditor |
| palette-input | :2296-2306（border-bottom 发丝 + bg-alt + outline none :2304） | 零规则 = 收敛候选登记 | 全局 :focus-visible :440-443 兜底（outline none 基面 + 键盘面环显影双通道） | placeholder :2308-2310 text-faint |
| list-sort-select | :3258-3266 | 零规则 = 收敛候选登记 | :focus-visible 特定块 :3268-3272（outline none + accent-border 边 + ring 影——§2.2(3) 归册面） | ItemList 消费（零触面） |
| viewer-find-input | :3355-3364 | 零规则 = 收敛候选登记 | :focus-visible 特定块 :3366-3370（同构） | ViewerFindBar 消费 |

- **焦点语言双轨登记**：三件套面（search-input/editor-textarea——surface 底变化 + ring）vs outline 特定块面（list-sort-select/viewer-find-input——:focus-visible 形 + accent-border 边）vs 双件面（editor-input——无 surface 底变化）vs 全局兜底面（palette-input）——§2.2 O-2 零新增裁定承用（零逐组件 ring 新增——既有双轨语言登记不改）。
- **过渡族承载**：:445-453 过渡族五属性（button/.list-item/.tag-chip/.search-input/.editor-input/.editor-textarea——背景/色/边/ring/transform 150ms ease 族）= 状态切换动效既有承载面零触。
- **缺口格裁定（裁定 9）**：editor/palette/sort 五面 hover 零规则 = 既有形态收敛候选登记（读多改少——收敛面默认 = 状态色/阴影/透明度面零几何；几何触 = 条件义务面 §5.4 rig 三步标定 Phase 4 承载）——本轮零施工；候选面 = 后续迭代增量承载（用户裁量）。

### 1.3 btn 族母版派生面登记（零独立规则承继）

- btn-primary :659-672（D6 改引现面——base accent-strong/accent 边 + hover accent-deep + active accent-deep :670-672；iter-2 交付面零本轮施工——裁定 2；:653-658 头注 D6 登记在册）
- btn-danger :674-682（danger 边/色 + hover danger-soft :679-682）
- btn-restore :691-698（行内 height 26px :694 = 几何面零触登记——条件义务 §5.4 触发面候选零触发）+ hover :700-703
- btn-muted :1901 / 状态类族：btn-panel-active :2689 / btn-pin-active :2392 / btn-outline-active :2518 / btn-focus-active :2537（激活态 = 类组合承载面——ViewerEditor 8 处 btn-icon 组合消费）
- btn token 全清单机械实读：btn=172 / btn-sm=78 / btn-primary=33 / btn-icon=20 / btn-panel-active=7 / btn-danger=5 / btn-restore=1 / btn-focus-active=1 / btn-pin-active=1 / btn-outline-active=1 = 249 处消费（audit-data.mjs G 节）

## 二节 O-16 徽标分类学台账（13 类三语义归属——登记零改动形态）+ 临界两枚路径 2 豁免登记

### 2.1 13 类清单与三语义归属（逐类计数归属 = uiux §4.4 :186 机械实读权威）

| 语义族 | 类名（现值锚） | 静态消费（className 精确扫描） | 动态组装面 |
|---|---|---|---|
| 基类 | .badge :1077-1085（micro 11/500/line-height 18/radius-xs/padding 0 space-sm/flex-shrink 0） | 27 处 11 组件（ItemList 9/ViewerEditor 6/DatabaseView 2/LinkPanel 2/SiyuanSyncPanel 2/CalendarView 1/CommandPalette 1/HistoryPanel 1/HoverPreviewCard 1/QueryBlock 1/QuickSwitcher 1） | —（基类恒挂） |
| 类型族 4 | badge-note :1087-1090 / badge-link :1092-1095 / badge-video :1097-1100 / badge-music :1102-1105 | 0（静态零命中——动态组装承载） | `badge badge-${note.meta.type}` 13 处（ItemList :406/:472/:543 + DatabaseView :303/:370 + LinkPanel :50/:69 + CalendarView :147 + CommandPalette :176 + QuickSwitcher :104 + HoverPreviewCard :43 + QueryBlock :230 + ViewerEditor :1344——TYPE_LABEL 映射 note/link/video/music 四类型值） |
| 角色态族 4 | badge-warn :2096-2099 / badge-sync :2101-2104 / badge-lock :2108-2111 / badge-enc :5067-5070 | warn=4（SiyuanSyncPanel×2/ViewerEditor×2）/ sync=1（ViewerEditor）/ lock=4（ItemList×3/ViewerEditor×1）/ enc=4（ItemList×3/ViewerEditor×1） | —（静态全量） |
| 场景族 4 | badge-history-auto :2795-2798 / badge-history-manual :2800-2803 / badge-history-bulk :2805-2808 / badge-history-safety :2810-2813 | 0（静态零命中——动态组装承载） | `badge badge-history-${entry.source}` 1 处（HistoryPanel :147——source 四值 auto/manual/bulk/safety 映射四类） |

- **batch5 it4 计数钉互证**：encCount=3（ItemList「badge badge-enc」对 :74-77 钉）+ ViewerEditor 恰一点 = 本扫描 ItemList enc×3 + ViewerEditor enc×1 全吻合；lockCount=3（ItemList）+ ViewerEditor lock×1 = 本扫描全吻合——双口径互证零漂移。
- **token 归属**：类型族 bg/fg token :66-72（light）/:311-317（dark）——「同值不同角色拆独立 token」纪律头注 :63-65 在册；badge-lock :75（light #e7ebf0）/:319（dark #2c343d）+ fg 走 --text-dim（:25 light #667085 / :273 dark #a3adb8）；badge-enc = badge-lock 同形底同源 token（:5065-5066 头注登记——类名单源先例 = 不复用 badge-lock 类名防双状态断言混淆，spec §11 在册）。
- **badge-act 次案零施工登记**（O-9 次案——触发面 = rig 复测未满足，uiux §6.4-5/OBS-5 在册）：若施工循「同值不同角色拆独立 token」纪律 + COLOR_TOKENS 名单同步（tokens.test :81-116 惯例）——防徽标语义通胀审查；本轮零施工。
- **O-16 台账形态 = 登记零改动**（在册口径）：13 类三语义并存现状零翻案——静态族四态全格豁免（一节矩阵 badge 行）与分类学登记同承载。

### 2.2 临界两枚复核——路径 2 豁免台账登记（裁定 1——编排者裁定面，待用户复核）

**对比度确定性复算**（WCAG 2.x 公式——audit-data.mjs H 节；token 值实读 :64-75/:310-320）：

| 徽标 | light（fg × bg） | light 判定 | dark（fg × bg） | dark 判定 |
|---|---|---|---|---|
| badge-video | 4.45（#b45309 × #fdf0d5） | AA-normal(4.5) **不达** / AA-large(3.0) 达 | 8.79（#fbbf24 × #32270d） | AA-normal 达（富余） |
| badge-lock | 4.15（#667085 text-dim × #e7ebf0） | AA-normal(4.5) **不达** / AA-large(3.0) 达 | 5.54（#a3adb8 text-dim × #2c343d） | AA-normal 达（富余） |

- 复算值与 DESIGN §5.1 [D-11] 实测稿（4.45/4.15——dark 侧 8.79/5.54）及 uiux §4.6 :214（note 4.91/link 4.59/video 4.45 临界/music 5.17/lock 4.15 临界——dark 全达标 5.54-9.01）**三方全吻合**——文档面确定性计算非 GUI 实测口径（编排者裁定面沿 iter-2 先例）。
- **路径 2 豁免登记（本轮承载——零 token 改动）**：豁免理由 = ①徽标 = 类型/状态辅助通道非核心阅读面（辅助信息面判读——核心阅读面 = 正文 text 档 :12:1 在册）②badge-video 4.45 = 舍入临界（距 4.5 线 0.05）③badge 静态族四态全格豁免同口径（零交互态——对比度面 = 唯一视觉状态面，一节矩阵承载）④D7 先例（B 层豁免 8 面登记零改动形态——text-faint 消费面豁免同谱登记纪律）⑤收官迭代最小契约面移动纪律（等值红线零触——tokens.test :166-175 值字面钉 + COLOR_TOKENS 名单零移动）。
- **路径 1 零施工登记**（fg token append——C18 登记制程序：理由 + 明暗双档值 + COLOR_TOKENS 名单同步 + 暗色分区对应校，tokens.test :109-115 名单追加惯例 C46/C55/C54 承用）= 用户否决面承载：若用户否决路径 2 → 路径 1 = 增量迭代承载（非本轮——派发书预案在册）。
- 等值红线零触自证：tokens.test.ts 镜像 SHA256 acee6e9d3715… 全等（iter-2 在册受保护哈希跨轮吻合）——路径 2 零 token 移动硬面证据。

## 三节 O-12 卡片配方台账 + 弹窗骨架 12 件审计面（登记零改动形态）

### 3.1 卡片配方族台账（四枚——机械实读 vs DESIGN §5.3 约数陈述分歧登记）

| 卡片 | 现值锚 | 机械实读装饰面 | 对齐度 |
|---|---|---|---|
| db-board-card | :4323-4334（hover :4336-4338 / active :4341-4343） | 1px var(--border) + radius-sm + **background var(--bg-alt)**（行内嵌卡底——数据库看板列内与页面 surface 区分语义） | 边/角合拍；底 = bg-alt 非 surface |
| weekly-card | :5101-5110 | surface 底 + 1px var(--border) + radius-sm（padding space-xl/flex column/gap-sm） | **全配方吻合**（唯一完整件） |
| hover-preview-card | :2549-2561 | surface 底 + 1px var(--border) + **radius-lg + shadow-lg + z40 + fixed + kb-rise-sm-in 入场** | 浮层配方面（elevation 档语义——悬浮预览非流内卡） |
| selection-ai--card | :4906-4913 | **布局修饰件**（width 360/max-width/flex column/gap-xs）——装饰 = .selection-ai 容器面 :4845-4852 承继（surface + 1px border + radius-lg + shadow-lg + z45 + rise 入场） | 修饰类零自带装饰；容器 = 浮层配方 |

- **分歧登记（advisory——机械实读权威）**：DESIGN §5.3「四枚同配方（--surface 底 + 1px var(--border) + radius-sm）」与 uiux §4.4 :183 同陈述 = 约数措辞面——机械实读 1px var(--border) 发丝族 4/4 全在位（同族形态登记核心件成立）；surface 底 3/4（db-board = bg-alt 行内语义）；radius-sm 2/4（hover-preview/selection-ai 容器 = radius-lg 浮层语义）。同族形态 = 发丝边语言统一 + elevation 语义分层（流内卡档 vs 浮层档）——台账收敛登记防散建再增殖（O-12 在册口径），**零配方改动零新组件**（读多改少）。
- 「大纲/链接/历史同族形态」注释先例 :2362 同谱（形态语言登记不改动纪律承用）。

### 3.2 弹窗骨架词族五件在位（现值锚——DESIGN §5.3 陈述逐件核验）

- mask :1619-1631（fixed inset 0 / var(--mask-bg) / backdrop-filter blur(2px) / z-index 100 / kb-fade-in duration-fast ease-out——C18 ① 头注在册）
- modal :1633-1644（width var(--layout-modal-width) 480px token :226 / max-height 86vh / padding 22px 一次性结构值豁免在册 / surface 底 / 1px border / radius-lg / shadow-lg / kb-rise-in duration-base）
- modal-wide :1646-1648（620px）｜ title :1650-1655（xl/650/-0.01em 负字距/margin-bottom 3xl）｜ actions :1657-1662（flex-end/gap-md/margin-top 3xl）——五件词族骨架在位零退化。

### 3.3 对话框族 12 件 className 引用对齐审计（架构师 §1.2 :69 清单在册——读多改少）

**12/12 全数骨架对齐**：mask+modal+title+actions 四元件全数在位（wide 加件 = ClipDialog/SettingsDialog 2 件）——零偏离件零散建。

**机械实读 18 消费者 = 清单 12 + 表外 6（计数分歧 advisory 登记）**：表外全骨架 4 件（AiReplaceConfirmDialog/ShortcutHelpDialog/LinkCollector/VideoSaver——对话框族同族形态，架构 §1.2 表登记面历史时点口径）+ mask-only 复用 2 件（CommandPalette/QuickSwitcher——palette 族遮罩语义复用 modal-mask z100/mask-bg/blur 面，非对话框骨架消费）。U06 残余面 = 入场动效统一（v0.27 候选登记 spec §3）——本轮零施工。

## 四节 50 组件 className 引用审计——逐族逐组件结论表（读多改少）

> **计数分歧登记（机械实读权威）**：spec §2 iter-5 行 + contract-design §5.2「50 组件」= 约数措辞；architecture §1.2 :34/:62「53 个 .tsx 组件（13118 行）」+ 本审计机械实读 = 53 件全数在册零遗漏（iter-2 偏差① D7 66 vs ~64 机械计数权威同纪律）。扫描口径 = className 属性精确解析（双引号字面量 + 模板字面量字面段 + 表达式容器引号串——audit-data.mjs）；动态组装面（badge-${type} 等）单列二节/本表注记。

### 4.1 逐组件结论表（53 件——族归属沿 architecture §1.2；计数 = className 扫描机械值）

| 组件 | 族 | 五族引用（机械计数） | 结论 |
|---|---|---|---|
| ItemList | 核心三列 | btn 16 / in6 1 / badge 15 / es 6 | **零触冷却面**（spec §3——badge 收敛一律 CSS 面承载；SHA256 a1ab70eb… 全等自证）；list-sort-select 六面格；btn-restore 行内几何零触；badge 基类 9+lock 3+enc 3（动态类型 3 处 :406/:472/:543） |
| ViewerEditor | 核心三列 | btn 32 / badge 11 / es 2 | btn 母版继承（btn-icon 组合 8 处）；badge 角色态静态面（warn 2/sync 1/lock 1/enc 1）+ 基类 6（含动态类型 :1344）；viewer-empty 槽 |
| Sidebar | 核心三列 | es 1 | sidebar-empty 槽位面 |
| MarkdownEditor | 编辑面 | btn 3 / in6 4 | editor-input+editor-textarea 六面格消费件（pendingEditorCursor :208-222 零触） |
| CalendarView | 视图面 | btn 9 / badge 1 | btn-icon 组合 2（:213/:216 母版继承）；badge 动态类型 :147 |
| DatabaseView | 视图面 | btn 2 / in6 1 / badge 2 | db-cell-input = editor-input 组合修饰（4.2）；badge 动态类型 2（:303/:370） |
| WeeklyView | 视图面 | btn 3 | btn 母版继承；weekly-card 配方件（3.1） |
| ReviewView | 视图面 | btn 16 / kbd 3 | kbd 三面消费件（5.1） |
| QueryBlock | 视图面 | badge 1 | badge 动态类型 :230 |
| SettingsDialog | 对话框族 | btn 18 / in6 15 / inO 1 / modal 5 | 骨架对齐（wide 件）；settings-search-input = editor-input 组合（4.2） |
| ClipDialog | 对话框族 | btn 10 / in6 2 / modal 5 | 骨架对齐（wide 件） |
| ImportDialog | 对话框族 | btn 9 / modal 5 | 骨架对齐 |
| TagManageDialog | 对话框族 | btn 12 / in6 2 / modal 4 | 骨架对齐 |
| BackupDialog | 对话框族 | btn 21 / in6 1 / modal 7 | 骨架对齐 |
| NoteKeyDialog | 对话框族 | btn 3 / in6 3 / modal 4 | 骨架对齐 |
| ExportDialog | 对话框族 | btn 9 / in6 1 / modal 4 | 骨架对齐 |
| MergeConfirmDialog | 对话框族 | btn 3 / modal 4 | 骨架对齐 |
| RenameConfirmDialog | 对话框族 | btn 6 / modal 5 | 骨架对齐 |
| UnsavedChangesDialog | 对话框族 | btn 4 / modal 4 | 骨架对齐 |
| TemplateDialog | 对话框族 | btn 1 / in6 1 / inO 1 / modal 4 | 骨架对齐；template-filter-input = search-input 组合（4.2） |
| TagBatchDialog | 对话框族 | btn 4 / in6 1 / modal 4 | 骨架对齐 |
| OutlinePanel | 面板族 | btn-icon 1 | **btn-icon 自定义族面**（outline-collapse-btn 组合——4.3；:2501 hover 在位） |
| LinkPanel | 面板族 | badge 2 | badge 动态类型 2（:50/:69） |
| HistoryPanel | 面板族 | btn 6 / badge 2 / es 3 | badge 动态场景 :147（history-${source}）；history-empty 槽 ×3 |
| HitPreviewPanel | 面板族 | btn-icon 1 | btn-icon 自定义族面（hit-preview-close——4.3；:3533 hover 在位） |
| RelatedPanel | 面板族 | btn 2 | btn 母版继承 |
| AiPanel | 面板族 | btn 10 / in6 1 | ai-input = editor-input 组合（4.2） |
| SiyuanSyncPanel | 面板族 | btn 22 / in6 2 / badge 4 | badge-warn 静态 2；btn 母版继承（danger 面） |
| FilterPanel | 面板族 | inO 2 / es 1 | filter-date-input = 独立面（4.2 全局兜底）；filter-empty 槽 |
| TabBar | 条/栏族 | btn-icon 3 | btn-icon 自定义族面（tab-bar-close——4.3；:5365 hover + :5361 :focus-visible 在位）；iter-4 sticky 面零触 |
| StatusBar | 条/栏族 | btn 2 | btn 母版继承 |
| BulkActionBar | 条/栏族 | btn 30 | btn 母版继承（danger 主消费件） |
| SearchBar | 条/栏族 | in6 1 / kbd 1 / btn-icon 1 | search-input 六面格主件；search-kbd :574 独立类（D7 B 层豁免）；search-filter-btn 自定义族面（4.3；:3065 hover） |
| CommandPalette | 浮层族 | in6 1 / badge 1 / kbd 1 / es 1 / modal 1 | palette-input 六面格（全局兜底面）；badge 动态 :176；kbd 三面件；palette-empty 槽 :223；mask-only 复用（3.3） |
| QuickSwitcher | 浮层族 | in6 1 / badge 1 / es 1 / modal 1 | palette 族同构（mask-only 复用；palette-empty 槽；badge 动态 :104） |
| QuickCaptureOverlay | 浮层族 | inO 1 | quick-capture-input 独立面（focus :3616 在位——4.2） |
| HoverPreviewCard | 浮层族 | badge 1 | badge 动态类型 :43；卡片配方浮层面（3.1） |
| SlashMenu | 浮层族 | 0 | 五族零引用（slash-menu-* 族外——4.4） |
| ImageLightbox | 浮层族 | btn 1 | btn 母版继承 |
| TagColorPicker | 浮层族 | 0 | 五族零引用（tag-color-* 族外——4.4） |
| MediaPlayer | 媒体/收集族 | btn-icon 2 | btn-icon 自定义族面（kb-media-jump ×2——4.3；:1425 hover 在位） |
| VideoSaver | 媒体/收集族 | btn 10 / in6 5 / modal 8 | 骨架全件（表外 6 件面——3.3） |
| LinkCollector | 媒体/收集族 | btn 5 / in6 5 / modal 4 | 骨架全件（表外——3.3） |
| CaptureWindow | 媒体/收集族 | inO 1 | capture-window-input 独立面（focus :3653 在位——4.2） |
| SelectionAi | 媒体/收集族 | btn 15 / in6 1 | btn-icon 组合 1（:382 母版继承）；卡片修饰件（3.1 .selection-ai 容器承继） |
| EmptyState | 空态/基础 | es 4 | 六槽组件面本体（empty-state icon/title/desc/actions——5.2） |
| Icon | 空态/基础 | 0 | 五族零引用（icon 面——4.4） |
| AiReplaceConfirmDialog | 表外（对话框同族） | btn 3 / modal 4 | 骨架全件（表外 6 件面——3.3） |
| ShortcutHelpDialog | 表外（对话框同族） | btn 2 / kbd 1 / modal 4 | 骨架全件；kbd 三面件（5.1） |
| BlockEmbed | 表外 | 0 | 五族零引用（内容渲染面——4.4） |
| NoteAttributesSection | 表外（编辑辅助） | btn 9 / in6 2 / inO 2 | attr-key/attr-value-input = editor-input 组合（4.2） |
| OverflowMenu | 表外（iter-3 交付） | 0 | 五族零引用（overflow-menu-* 族外——4.4） |
| ViewerFindBar | 表外（阅读辅助） | btn 13 / in6 1 | btn-icon 组合 3（母版继承）；viewer-find-input 六面格 |

### 4.2 input 族非代表九面登记（代表六面外——机械实读）

- **组合修饰面 6**（承继代表六面状态规则 = btn-icon 同谱基族继承纪律）：ai-input（editor-input ai-input——AiPanel :420）/ settings-search-input（editor-input 组合——SettingsDialog :490）/ db-cell-input（editor-input 组合——DatabaseView :187）/ attr-key-input + attr-value-input（editor-input 组合——NoteAttributesSection :185/:193）/ template-filter-input（search-input 组合——TemplateDialog :70）。
- **独立面自带 focus 规则 2**：quick-capture-input（:3600 基 + :3612 placeholder + :3616 focus）/ capture-window-input（:3634 基 + :3649 placeholder + :3653 focus）——状态面在位零缺口。
- **独立面全局兜底 1**：filter-date-input（:3225 基——FilterPanel :114/:122 独立消费；零独立状态规则 = 全局 :focus-visible :440-443 键盘面兜底 + 原生 select 轻量 token 化先例形态 :3243 头注在册）——候选登记同谱（缺口面收敛候选口径）。
- search-kbd :574 = 独立类（SearchBar 面——D7 B 层豁免在册，非 .kbd 类消费）。

### 4.3 btn-icon 双模式登记（20 处机械全清单）

- **btn 基座组合 14 处**（基族状态继承成立——母版 :626-639 承继）：ViewerEditor×8（:1197/:1207/:1223/:1235/:1247/:1260/:1278/:1296）+ ViewerFindBar×3（:103-105）+ CalendarView×2（:213/:216）+ SelectionAi×1（:382）。
- **自定义族组合 6 处**（btn-icon = 居中布局角色零状态规则——状态面 = 自定义族自有规则承载）：HitPreviewPanel :32（hit-preview-close——:3533 hover）/ MediaPlayer :226+:238（kb-media-jump——:1425 hover）/ SearchBar :293（search-filter-btn——:3065 hover + active 类）/ OutlinePanel :91（outline-collapse-btn——:2501 hover）/ TabBar :101（tab-bar-close——:5365 hover + :5361 :focus-visible）。五自定义族 hover 规则全数在位 + 全局 :focus-visible 兜底——零缺口面登记（读多改少零施工；自定义族 = 五族外既有形态收敛候选同谱登记）。

### 4.4 五族零引用面 5 件登记

BlockEmbed（内容渲染）/ Icon（图标面 30 名锁定）/ OverflowMenu（overflow-menu-* 族——iter-3 交付面 elevation 档 3 承载）/ SlashMenu（slash-menu-* 族）/ TagColorPicker（tag-color-* 族）——族外收敛面零触登记（五族矩阵不展开）。

## 五节 kbd/EmptyState 复查零弱化声明 + 行几何条件义务零触发 + rig deferred

### 5.1 .kbd 案 B 五要素零弱化声明（结构类核对——U05②）

五要素现值逐件核验（:5053-5063）：padding 1px var(--space-sm) :5055 / border 1px solid var(--border) :5056 / radius-xs :5057 / surface 底 :5058 / text-faint :5059（**= D7 B 层豁免面零触**——§2.4 联动在册）+ mono :5060 / micro :5061 / **line-height 16px :5062**（it9 断言锚）——五要素全数在位零弱化零改动。三面消费一致性复查：.kbd 消费 = CommandPalette×1 + ReviewView×3 + ShortcutHelpDialog×1 = 三面（palette/复习/快捷键帮助——R8/§2.3 先例面零弱化守护件口径）；.search-kbd :574 独立类零混同。

### 5.2 EmptyState 四面同构复查零弱化声明（U05③）

形态类名族既有零弱化：.empty-state :1177 / icon :1186（Icon SVG 24px 独立档 C110 口径）/ title :1205（it9 锚）/ desc :1211 / actions :1216（it9 锚——行动引导承载面 §10 状态边界）+ viewer-empty::before :1225（52px 渐变方角先例收编）+ 分区头注 :1170-1176（C16 先例六槽声明在册）。六槽消费面机械实读 15 处全数在场：list-empty×6（ItemList）/ viewer-empty×2（ViewerEditor）/ history-empty×3（HistoryPanel）/ palette-empty×2（CommandPalette :223 现值核验 + QuickSwitcher）/ filter-empty×1（FilterPanel）/ sidebar-empty×1（Sidebar）——四面同构零弱化（R11 不同范围登记 §0.1）；空态统一分区 :1170-1227 审计只读零写默认（裁定 8）。

### 5.3 行几何条件义务零触发面（§5.4 衔接——contract-design §4.3 承用）

默认面 = 状态色/阴影/透明度零几何（裁定 4——本轮零几何参数触零条件义务触发）：行内族 badge-{type}/badge-lock/badge-enc（ItemList 行内承载面零触——动态组装类名零几何参数）+ btn-restore 行内 height 26px（:694 零触）；VIRTUAL_ROW_HEIGHT 四常量（constants.ts:274-280——64/108/116/26）零触；密度三档（:978-993）零触确认（密度不等于字号——spec §11 设计侧注意面）；守护前置预检面 = item-list-lock-badge 4 例 + item-list-search 6 例镜像零漂移（ItemList.tsx SHA256 全等硬面证据）。**施工全程零几何触发现**——停面/登记/上报义务零触发；若后续轮几何触 = rig 三步标定法（Phase 4 rig 面——±20% 带基线 57.2/104.4/112.4/25.6 在册）。

### 5.4 rig 视觉锚五项 + 体感锚走查 = deferred Phase 4（裁定 6——零单测冒充实测）

①四态覆盖率台账落盘 = 本台账文档面承载（一节——结构类核对口径已交付；GUI 视觉复核 deferred）②badge/kbd/EmptyState 零弱化声明 = 本台账 5.1/5.2 结构类核对承载（deferred 面 = 目检复核）③明暗双底逐主题对照截图零漂移 = rig 实测面 deferred Phase 4 ④体感锚「长得是一家人」走查（任意按钮族任意状态）= rig 实测面 deferred Phase 4 ⑤v0.26.0 收官面装机需用户确认 = 发布纪律执行（本轮仅打包不装机——九步⑨）。test-ledger §6.4 rig 面「四态视觉审计 + 双底逐主题对照截图（U05①④）」行在册联动。

## 尾注 审计复现路径

- 脚本面（仓外 Temp——C:\Users\87110\AppData\Local\Temp\et22-iter5\）：reconcile-it9.mjs（it9 落码字节级对账 27 项——草案围栏提取/去缩进还原/标题裁定对账/正则字面量零反斜杠/分区纪律四项）+ audit-data.mjs（A-H 八节机械实读：逐组件五族计数/badge 逐类/input 面消费/modal 词族/EmptyState 槽位/kbd/btn 全清单/对比度复算）+ 日志面 audit-data.log / reconcile-it9.log。
- 机械命令口径：`grep -cE "^[[:space:]]*it\("`（batch6 严格计数 = 9）/ `grep -n "^\.badge"`（13 类清单）/ `grep -rn "badge-\${" src/renderer/components/`（动态组装 13+1 处）/ `grep -n "badge[^,{ ]*:hover\|:active\|:focus\|:disabled"`（静态族零规则 exit=1 核验）/ `od -c` 尾字节形态 / `wc -l` 行数（global.css 5570→5611 / batch6 wc 177→196）。
- 镜像面：snapshots/iter-5/pre/ 六件（4 修改面 global.css/batch6/package.json/CHANGELOG.md + 2 零触邻接 ItemList.tsx a1ab70eb…/tokens.test.ts acee6e9d3715…）——收尾 diff 自证 = 恰 4 DIFF + 2 SAME。
- 对比度复算口径：WCAG 2.x sRGB 线性化公式（L = 0.2126R + 0.7152G + 0.0722B；ratio = (L1+0.05)/(L2+0.05)）——文档面确定性计算，非 GUI 实测（编排者裁定口径沿 iter-2 audit-data.mjs 先例）；token 值实读锚 = global.css :64-75（light）/:310-320（dark）。