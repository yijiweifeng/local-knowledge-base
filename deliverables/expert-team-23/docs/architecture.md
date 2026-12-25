# LocalKnowledgeBase「高级感+易用性」UI 迭代专项 · 架构评估与约束契约（expert-team-23 架构师线）

- 角色：高见远（首席架构师，MVP 开发专家团）
- 日期：2026-12-25
- 性质：只读评估——源码零改动（本轮未写 src/ 任何文件；真实库 E:\tool\zsk 零触达；全程零 git 提交；测试/类型检查均为一次性命令跑完即止零长驻进程）。本文 = expert-team-23「高级感+易用性」UI 迭代专项（3 迭代 v0.27.0→v0.29.0）的技术可行性实数锚点 + 约束契约 + 热区地图唯一交接依据，供 PM 主题分配（调研线并行 PRD）、Spec 契约阶段与施工轮直接引用。
- 源码根：E:\workspace\商城\knowledge-base\src\（main/preload/renderer/core/shared/mcp/types 七面）；在装版本 v0.26.1（package.json 实读），上轮收官测试基线 2317/2317（135 文件）——本文 §2 当日实跑复证零漂移。
- 版本锚定（package.json 当日实读）：Electron ^33.0.0 / React ^18.3.1 / Vite ^5.4.0 / electron-vite ^2.3.0 / vitest ^2.1.9 / TypeScript ^5.5.0 / electron-builder ^24.13.0；runtime 依赖 9 枚零新增红线（@modelcontextprotocol/sdk、gray-matter、react、react-dom、react-markdown、rehype-raw、remark-frontmatter、remark-gfm、zod）。
- 只读参考：deliverables\expert-team-22\docs\architecture.md（333 行，结构参照件）/ contract-design.md（436 行）/ decisions\ADR-22-01（路线基线）/ ADR-22-02（global.css 单点热区治理）；本轮登记册 docs\decisions\OPEN-DECISIONS.md（§一代理裁定三问 + §二承接项）。行号引用一律 2026-12-25 当日源码实读重锚——et22 文档行号仅参照（Cognee 在册坑：行号漂移，历史文档行号不得沿用）。
- P0 合规声明：本文不含 emoji 功能图标（图标面纪律 = icon-paths 30 名锁定，icon-governance.test.ts 机械计数 20 例守护）；不含紫粉渐变方案；不含模板味占位文案。

---

## 0. 契约面基线总览（评估锚点，全部当日实读核定）

| 契约面 | 现值（v0.26.1 当日实读） | 证据 | 对 et23 专项的约束 |
|---|---|---|---|
| runtime 依赖 | 9 枚零新增红线 | package.json dependencies 实数 9 | 3 迭代全部 UI 面零新依赖——纯 CSS/纯 React/纯 TS 可达（§5 路线矩阵全部满足） |
| 测试基线 | 135 文件 / 2317 例全绿 / tsc exit 0 | §2 当日实跑 vitest + typecheck 复证（与任务书基线精确一致，零漂移） | 受保护基线零弱化；每迭代增量只增不减（2317 起点） |
| 设计 token 面 | global.css token 分区 :root（:12-250，严格机械计数 124 枚 token 声明）+ 暗色覆盖分区（:259-360，67 枚颜色覆盖）+ 结束标记 :361 | src\renderer\styles\global.css 当日实读（§1.1） | token 只增不改 + 等值红线纪律延续；分区外零字面量（tokens.test 13 例守护） |
| 主题三态 | light/dark/system 三模式 → data-theme 二值挂载 | App.tsx:248-264（有效主题 = mode==='dark' \|\| (mode==='system' && mq.matches) → setAttribute light/dark；matchMedia change 监听）；global.css:252-258 头注 | 深色覆盖仅颜色类 token；结构类豁免登记 :354-359——主题迭代新增颜色 token 须同步暗色覆盖 + COLOR_TOKENS 名单（23 名） |
| 列表密度三档 | compact/standard/loose，data-density 属性驱动 | global.css:1044-1060（覆盖块）；ItemList.tsx:342（密度→行高映射） | 密度 = 间距族结构 token 覆盖，暗色零改动口径延续；密度 ≠ 字号登记 :1046 |
| 行高四值 | 64/108/116/26（compact/standard/loose/置顶标题） | shared\constants.ts:274-276/:280（当日实读零漂移） | UI 主题改行几何（padding/字号/摘要行）= 行高常量 rig 重标定义务（±20% 带，§4.4） |
| palette 动作数 | 45 | renderer\lib\__tests__\bulk-pdf-plan.test.ts:57 toHaveLength(45)（:53 describe/:54 it 标题受控链在册） | 新增面板动作 = 45→46 受控三点套 + 独立 D6 裁定（不得援引先例自动放行） |
| IPC 频道 | 93 | shared\__tests__\batch4-contract-guards.test.ts:108 Object.keys(IPC).length toBe(93) | UI 专项预计零新增频道（纯渲染层）；若触碰 = 受控更新 |
| overlayOpen | 22 项 | shortcuts.test.ts:1145 toBe(22)（et22 iter-3 U03 受控更新 21→22 在册；OverflowMenu 第 22 项） | 新增浮层 = 22→23 受控 + closeTopLayer 插位 + shortcuts :1145 计数钉受控更新——成本非零，优先零浮层方案 |
| 应用内快捷键 | 注册表 + 全局键位（shortcuts.test 131 例受保护） | renderer\lib\__tests__\shortcuts.test.ts | UI 迭代键位面零触碰纪律；新键位须过注册表冲突预检 |
| 图标名单 | 30 名锁定（core 20 + objects 8 + media 2） | icon-paths 四文件当日机械计数；IconName = keyof typeof ICON_PATHS（icon-paths.ts:97）；icon-governance.test.ts 严格 it( 计数 20（头注 :34「it( 计数 19→20 登记」权威） | 新 UI 元素优先复用 30 名或纯文本按钮先例；新增 = 受控预授权先例（C95 message-square 29→30） |
| tokens 守护 | tokens.test.ts 严格 it( 计数 13 例（278 行文件） | styles\__tests__\tokens.test.ts:145-271（边界 :145-148 / 分区外零字面量 :152 / 等值红线 :166-175 / COLOR_TOKENS 名单 :81 23 名 / 暗色覆盖断言 :252-271 / 豁免清单 :224） | 每主题迭代 token 面变更必须过该守护 + COLOR_TOKENS 暗色名单同步 |
| DEF-1 守护钉 | batch6-contract-guards.test.ts:199-208（it10 :200 注释平衡守护） | 当日实读——/* 开计数 === */ 闭计数类级断言（:208） | 任何 CSS 注释改动不得破坏注释平衡（§6.1 注入面） |
| 状态分层 | store.ts 状态字段零新增红线 | renderer\state\store.ts（et22 在册 2347 行——本轮零触碰裁定延续） | UI 迭代新增状态一律组件本地态或 lib 信号源族（C-19 纪律） |

渲染层关键结构事实（当日实读）：

- App.tsx（566 行）：主题接线 :248-264 + 阅读字号接线 :239-245；根类名 focus-mode :447；topbar :448-451（brand + 六钮 + sync-status）；app-body :487（Sidebar + list-column + 右区双 pane + BulkActionBar）。
- 组件目录实数：53 个 .tsx 组件合计 13413 行（严格 tsx 口径；et22 architecture「13118 行」为含 4 个 icon-paths .ts 文件的口径——口径差异登记，非漂移）。Top 件 = ViewerEditor 1478（et22 起点 1279，+199——et22 iter-3 OverflowMenu 三段分组接线在册）/ SettingsDialog 1265 / ItemList 784 / SiyuanSyncPanel 633 / MarkdownEditor 550。
- CSS 架构实数：单文件 global.css 5611 行 / 660 个类选择器（行首 . 计）/ 14 个大分区标记（/* ==== 计，数量与 et22 一致，行号全部漂移——§1.4 清单）；零 CSS modules / 零 CSS-in-JS / 零预处理器——纯全局类名体系；唯一媒体查询 = prefers-reduced-motion（:455），零宽度断点。
- et22 五迭代追加分区在位：iter-1 :5423 / iter-2 :5434 / iter-3 :5455 / iter-4 :5532 / iter-5 :5572-5611（EOF）——et23 追加分区起点 = :5611 之后（append-only 链延续，ADR-23-02）。

---

## 1. 实数锚点盘点（任务项 1——当日实读，全部行号+计数；凡与 et22 有漂移处显式标注）

### 1.1 token 分区（global.css :11-361，「唯一允许字面量视觉参数的区域」）

**分区结构**（当日实读）：

- 分区开始标记 :11（「设计 token 分区」）/ :root 块 :12-250 / 暗色覆盖分区 :252-360（[data-theme="dark"] :259-360）/ 分区结束标记 :361。tokens.test:145-148 以「分区开始/结束」标记 split toHaveLength(2) 钉边界唯一性——两标记为冻结锚（ADR-22-02 §4 延续）。
- :root 严格机械计数（--xxx: 声明行，sed :12-250 + grep 计数）= **124 枚**。【漂移标注】et22 architecture §0 记「约 90 枚」为约数口径——非精确值漂移，本文以机械计数 124 为权威。
- 族分区明细（当日实读行号）：表面分层 :16-21（6 枚）/ 墨色字阶 :24-26（3 枚）/ 主色 teal 族 :29-45（17 枚含 --brand-gradient 组装型）/ 语义色 :48-61（14 枚）/ 徽标色 :64-78（10 枚含 badge-lock/find-toggle-active）/ 代码引用输入底 :81-92（7 枚）/ 弱化色 :98-102（2 枚）/ 标签色板八键 :107-114（8 枚）/ 圆角八档 :117-124 / 阴影五枚+ring :127-131 / **elevation 规则表注释族 :133-153**（et22 iter-2 U02 O-1 终稿——零新 token 注释承载）/ **对比度修正登记注释族 :155-179**（et22 iter-2 D6/D7 终稿登记）/ 字号十档 :182-190 / --font-mono :191 / **--font-body :201**（et22 iter-2 唯一新 token——O-4 字体栈 token 化登记制程序先例）/ 阅读字号变量链 :205-207 / 间距十档 :210-219 / 布局七枚 :222-228 / 动效族七枚 :229-238 / 图标尺寸三档 :247-249。
- 暗色覆盖分区 :259-360——仅覆盖颜色类 token（严格机械计数 67 枚覆盖）；color-scheme: dark :261；豁免登记注释 :354-359（结构类全族 + --shadow-* + --ring/--brand-gradient var 组装自动随 + --font-mono/--font-body + --reader-font-size 家族 + --layout-* + --icon-size-*）。
- 分区边界纪律：暗色字面量全落分区内（:361 结束标记之前）——tokens.test「分区外零字面量」断言（:152）无需开口子。

**token 守护面**：tokens.test.ts 278 行，严格 it( 计数 13 例（:140 visit( 为 grep 假阳性口径——严格行首 it( 计数 13，与 et22 一致零漂移）。13 例构成：分区结构完整 :145-148 / 分区外零 #hex 零 rgba :152 / 必备名单 :160 / 等值红线 :166-175（--accent #0d9488 等既有值保留不改）/ radius/font-size 零裸值 :177 / box-shadow 零色值字面量 :187 / 间距刻度零裸字面量 :197 / 列宽三处同源 :210 / 豁免清单钉死 :224 / 暗色覆盖分区位于边界内 :252 / COLOR_TOKENS 名单全量覆盖 :260（名单 :81 起 23 名）/ color-scheme 声明 :266 / 分区外零字面量断言不变 :271。

### 1.2 主题三态机制（App.tsx data-theme 接线）

- 接线块当日实读 :248-264（【漂移标注】et22 architecture 记 :229-239）：themeMode = useApp((s) => s.config?.theme?.mode)（:252）→ useEffect 内 mq = window.matchMedia('(prefers-color-scheme: dark)')（:255）→ apply() 推导 dark = mode==='dark' || (mode==='system' && mq.matches)（:257）→ document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light')（:258）→ mq.addEventListener('change', apply) 实时跟随（:261）+ 清理（:262）。
- 恒二值挂载语义：light 无对应覆盖块完全惰性 → 浅色零回归（global.css:252-258 头注在册）。
- 同区组织同惯例：data-font-size 阅读字号接线 :239-245（setAttribute 同挂载点 html）；CSS 侧档位块 global.css:366-372（两块仅含 var() 引用零字面量）。
- 对 et23 的约束：暗色面迭代（路线 B 候选）新增颜色 token 必须同步 [data-theme="dark"] 覆盖 + COLOR_TOKENS 名单（tokens.test:260 防漏调校断言自动拦截）。

### 1.3 组件盘点（个数/总行数/Top 件）

- 个数：53 个 .tsx 组件（find 机械计数）+ 4 个 icon-paths .ts 文件（icon-paths.ts 聚合入口 / core 20 名 / objects 8 名 / media 2 名 = 30 名锁定）。
- 总行数：53 tsx 合计 13413 行（wc 机械计数）。【口径标注】et22「53 组件 + 4 icon-paths 文件合计 13118 行」为含 .ts 口径；本文 13413 为严格 tsx 口径——两口径不可直接相减判漂移；et22 收官后增量主要来自 ViewerEditor（+199，OverflowMenu 接线）与 et21/et22 追加分区对应组件面。
- Top 件（当日 wc 实读）：ViewerEditor 1478 / SettingsDialog 1265 / ItemList 784 / SiyuanSyncPanel 633 / MarkdownEditor 550 / AiPanel 445 / VideoSaver 442 / DatabaseView 431 / SelectionAi 388 / BackupDialog 381 / ReviewView 367。
- et22 新增件在位：OverflowMenu.tsx 96 行（et22 iter-3 新建——纯展示组件零 hooks 纪律）+ lib/overflow-menu.ts 信号源。
- 热区邻接锚（当日实读）：ItemList.tsx:61（四常量 import）/:342（密度→行高映射）/:356（rAF 节流）；ViewerEditor.tsx:58（planChunks import）/:73-78（OverflowMenu 信号源消费面）。

### 1.4 global.css（行数/类选择器数/分区数/媒体查询面）

- 总行数：5611（wc 当日实读）。【漂移标注】et22 architecture 起点 5355——+256 行为 et22 五迭代 append-only 追加（iter-1~iter-5 追加分区 :5423-5611）+ DEF-1 注释修复（v0.26.1）；et22 CHANGELOG [0.26.0] 收官登记「global.css 5355 至 5611 行」与当前值精确一致——当前值 = et22 收官值，et23 起点零额外漂移。
- 类选择器：660 个（行首 . 计，grep -cE '^\s*\.[a-zA-Z]'）。【漂移标注】et22 起点 648——+12 为 et22 五迭代追加（overflow-menu 族/tab-bar-split 族/发丝界等）在册增量。
- 大分区标记：14 个（grep '====' 当日实读）——数量与 et22 一致（14），行号全部漂移。当日清单：:11（token 开始）/:361（token 结束）/:462（微交互）/:1170（空态统一）/:3698（属性）/:3909（C92 摘录摘要）/:3960（C85 日历）/:4150（C84 数据库）/:4382（C87 查询块）/:4487（C86 块引用）/:4553（C108 斜杠菜单）/:4616（C95 AI 面板）/:4835（C96 AI 选区）/:5262（et21 iter-4 TabBar+双 pane）。【漂移标注】et22 清单 :11/:303/:404/:1104/:3632/:3843/:3894/:4084/:4316/:4421/:4487/:4550/:4769/:5196 → 当日 :11/:361/:462/:1170/:3698/:3909/:3960/:4150/:4382/:4487/:4553/:4616/:4835/:5262。
- 小节标记（/* ---- 族）数十个——et23 热区关键面当日行号：布局骨架 :484 / 搜索栏 :536 / 按钮 :611 / 侧栏 :705 / 条目列表 :958 / 徽标与标签 :1075 / 阅读编辑区 :1130 / Markdown 排版 :1300 / 编辑器 :1525 / 弹窗 :1617 / 状态栏 :1833 / 命令面板 :2281 / 焦点模式 :2524 / 命中预览 :3491。
- 媒体查询面：唯一 1 枚 = prefers-reduced-motion（:455-460 全局归零 transition/animation !important）。【漂移标注】et22 记 :397——零宽度断点现状延续（960 窄屏行为仍为 flex 涌现态）。
- 动效面实数：keyframes 全文件 5 枚（微交互分区三枚 kb-fade-in/kb-rise-in/kb-rise-sm-in :470-472 + progress-slide :1777 + sync-pulse :1961——et22「3 枚 keyframes」口径为微交互分区内计数）；过渡族五属性 :445-453（含 transform ease-out 档）；按压反馈两枚 :475-482（.btn:active/.list-item:active scale(var(--motion-scale-press))）；合成层动画红线登记 :462-468 头注（只动 opacity/transform）。
- 密度三档覆盖块 :1044-1060（【漂移标注】et22 记 :978-993）——compact/loose padding 覆盖 + compact 摘要行隐藏；standard 默认档零规则零回归。
- 关键选择器当日锚：.topbar :492 / .btn :613 / .btn-primary :659-670（三态 :665/:670——et22 iter-2 D6 改引 --accent-strong 承载面）/ .list-item :982 / .list-item-title :1002 / .badge :1077 / .empty-state :1177-1225（六槽位类名族）/ .viewer-actions :1250 / .markdown-body :1302（h1-h3 :1315-1317）。

### 1.5 保护面实测（守护钉当日逐项机械核验）

| 守护钉 | 当日实测 | 位置 | 与 et22 对照 |
|---|---|---|---|
| tokens.test.ts 例数 | 严格 it( = 13 例 | styles\__tests__\tokens.test.ts:145-271（COLOR_TOKENS 名单 :81 23 名） | 一致（13 例零漂移） |
| bulk-pdf-plan.test.ts palette 计数钉 | toHaveLength(45) | renderer\lib\__tests__\bulk-pdf-plan.test.ts:57（:53 describe 受控链/:54 it 标题） | 一致（45 恒定） |
| batch4-contract-guards IPC 计数钉 | Object.keys(IPC).length toBe(93) | shared\__tests__\batch4-contract-guards.test.ts:108 | 一致（93 恒定） |
| icon-governance it( 计数 | 严格 it( = 20 例 | renderer\components\__tests__\icon-governance.test.ts（头注 :34「it( 计数 19→20 登记」权威；:347 名单 30 名断言） | 一致（et22 contract-design 新项 C 机械 20 为权威——et22 architecture §0「22 例」陈旧计数漂移在册，当前仍 20） |
| icon-paths 名数 | 30 名（core 20 + objects 8 + media 2） | icon-paths-core.ts/objects/media.ts 当日机械计数；聚合 ICON_PATHS = icon-paths.ts:94；IconName = keyof :97 | 一致（30 名锁定） |
| DEF-1 注释平衡守护钉 it10 位置 | it10（batch6 第 10 例） | shared\__tests__\batch6-contract-guards.test.ts:199（describe「批 6 DEF-1 修复轮契约守护」）/:200（it10 标题）/:208（断言 openCount toBe closeCount） | v0.26.1 新增（et22 收官后 DEF-1 修复轮落位——et23 起点在册） |
| batch6-contract-guards 全文件 | 209 行，it1-it10（it1-3 iter-1 / it4-5 iter-2 / it6-7 iter-3 / it8 iter-4 / it9 iter-5 / it10 DEF-1） | shared\__tests__\batch6-contract-guards.test.ts | et22 体系延续——et23 新守护建议新 batch7 文件（batch6 冻结，§3.3） |
| overlayOpen 计数钉 | toBe(22) | shortcuts.test.ts:1145（et22 iter-3 受控更新 21→22 在册） | et22 内部演进（起点 21 → 现值 22）——et23 起点 22 |
| 行高四常量 | 64/108/116/26 | constants.ts:274-276/:280 | 一致（零漂移） |
| 测试文件数 | 135（src/ 内；deliverables 快照区被 vitest.config exclude 排除） | find 机械计数 + vitest 实跑 135 passed | et22 起点 134 → +1（batch6-contract-guards.test.ts）——与任务书基线 135 精确一致 |

---

## 2. 测试基线复证（任务项 2——仓库现有 scripts 实跑，报告真实输出数字）

**实跑环境**：node v26.15.1 / npm 11.21.3（当日实读）；仓库 scripts 实读 package.json——"test": "vitest run"（一次性）/ "typecheck": "tsc --noEmit -p tsconfig.json"（一次性）。两命令均跑完即止，零长驻进程残留。

**vitest 全量实跑输出**（npm test，2026-12-25 当日）：

```
Test Files  135 passed (135)
     Tests  2317 passed (2317)
  Duration  12.48s
```

- 判读：135 文件 / 2317 例全绿 / 0 败——与任务书基线「2317/2317（135 文件）」**精确一致，零漂移**。此即 et23 起点基线（v0.26.1 在装版复证）。
- 链上溯源：et22 起点 v0.21.0 = 134 文件/2307 例 → et22 五迭代增量至 v0.26.0 = 2316 例（batch6 it1-it9 +9）→ DEF-1 修复轮 v0.26.1 = 2317 例（batch6 it10 +1，CHANGELOG [0.26.1] 在册「测试基线 2316→2317（+it10）」）。
- 慢面观察（非回归）：vault-watcher.test 2593ms（防抖时序面固有）——siyuan 族五件在位（siyuan-client/convert/sync-engine/sync-planner/sync-store + fake-siyuan-server）。

**typecheck 实跑输出**（npm run typecheck，当日）：tsc --noEmit -p tsconfig.json → **exit 0，零诊断**。

**结论**：et23 起点基线双绿确认——vitest 135/2317 + tsc exit 0。每迭代门禁沿 et22 ops 纪律（九步流程，§3.4 引用）：迭代施工闭合 → 门禁复跑双绿 → bump → CHANGELOG → bump 后复跑 → 构建 → 金丝雀 smoke → 三向对账 → 快照 → 仅打包不装机。

---

## 3. 热区地图与串行纪律（任务项 3——延续 ADR-22-02 治理，出 ADR-23-02）

### 3.1 本轮 3 迭代可能触碰的文件清单（当日实读规模 + 触碰形态预判）

| 热区 | 当日规模 | 可能触碰形态 | 风险等级 |
|---|---|---|---|
| global.css | 5611 行单文件 | token 分区扩展（:12-250）/ 动效面（:445-482）/ 组件分区追加 / EOF 追加分区（:5611 后） | 单点热区——最高（§3.2 单写者制） |
| App.tsx | 566 行 | 顶栏/三栏骨架/overlayOpen 名单面（若新增浮层）/ 主题接线面（若暗色深化） | 中——overlayOpen 22 计数钉邻接（shortcuts.test:1145） |
| ItemList.tsx | 784 行 | 行几何（padding/字号联动行高四常量）/ 密度面 / 徽标面 | 高——C120 窗口化接线面（:342/:356）邻接；et22 冷却裁定先例（非必要不触） |
| ViewerEditor.tsx | 1478 行 | 动作行/OverflowMenu 消费面（:73-78）/ 正文排版 token 消费 / meta 区 | 高——C121 分片接线面（:58）邻接；batch6 it6/it7 canary 邻接 |
| MarkdownEditor.tsx | 550 行 | 编辑态排版/焦点面 | 中——markdown-editor-paste 守护面邻接 |
| CommandPalette.tsx | 245 行 | palette 行形态/组头/发丝界（et22 iter-1 追加分区消费面） | 中——kbd-hints 面正交核验 |
| TabBar.tsx / StatusBar.tsx / Sidebar.tsx | 121 / 113 / 190 行 | 布局信息架构次级面 | 低-中——TabBar batch5 it11 a11y 结构锁逐字钉邻接 |
| constants.ts | 行高四常量 :274-280 | 行高/分片常量联动（仅行几何触面时） | 中——batch4 常量钉邻接（零触默认） |
| store.ts | 状态面红线件 | 非必要不触；函数体伴生最小增量先例（R11 案 B）限特定裁定 | 高敏感——状态字段零新增红线 |
| __tests__ 面（135 文件） | 守护只增 + canary 追加 | 新 batch7 守护文件（建议）+ 既有守护零触 | 低——append-only 纪律内 |

### 3.2 单写者制 + 分区归属切分（ADR-23-02 承载——延续 ADR-22-02 治理）

总原则沿 et22：**并发 ≤2 且热区串行**；3 迭代默认全串行（热区高度重叠事实）。

1. **global.css 单点热区规则**（ADR-22-02 §1 延续）：同一施工波次内至多 1 个迭代允许写 global.css。3 迭代默认全串行时该规则自动满足。
2. **append-only 链**（延续 et22 五迭代先例）：每迭代新规则一律以新追加分区落 EOF（当前追加起点 = :5611 之后），分区头注登记归属（先例格式：「---- expert-team-23 iter-N 主题分区（append-only——…独占写面；…边界标记 token 分区开始/结束冻结）」）。既有分区（:11-5611 全部面）零改动为默认姿态——新规则靠 CSS 级联后写优先承载。
3. **token 分区独占制**（ADR-22-02 §3 延续）：token 分区（:11-361 含 :root + 暗色覆盖 + 两边界标记）归「视觉 token 层深化」主题迭代独占——其他迭代在 token 分区内零写入（新 token 需求 = 向 token 主题迭代提需求单点合入，防多人扩 token 导致 COLOR_TOKENS 暗色名单失同步）。
4. **边界标记冻结**：:11（分区开始）与 :361（分区结束）三迭代零改动（tokens.test:145-148 守护件）；过渡族/reduced-motion 锚（:445-460）同理冻结。
5. **分区归属切分建议**（排期定稿后出细则表——OQ-23-B）：若工期压力要求双迭代并行，唯一安全形态 = 两迭代各持不相交写入面（如 iter-1 持 token 分区独占 + iter-2 持 EOF 追加分区，文本不相交），且零 git 环境须编排层写序串行（A 完成写入+快照锚定后 B 方可写入——ADR-22-02 §2/contract-design §1.3 规则 3 先例）。真并发写不推荐。
6. **ItemList/ViewerEditor 双热区**：延续 et22 串行序纪律——同波次不同时触碰；新组件文件可安全并行（零冲突面）。
7. **守护测试面**：每迭代新建守护测试文件本身 append-only 可并行；建议 et23 新守护体系 = batch7-contract-guards.test.ts 新建（batch6 保持冻结 it1-it10 零触——et22 batch5 冻结先例同构）。

### 3.3 每迭代守护测试接线模式（四式承用——et22 §5.3 先例）

| 模式 | 先例 | 适用面 |
|---|---|---|
| append-only | batch6 逐迭代 itX 落位（头注登记链） | 每迭代新建 batch7-contract-guards.test.ts 或续号追加；守护文件单写者 |
| canary（源码级挂载断言） | batch6 it1-it9 族（readFile + toContain 字面量） | 新组件挂载/新类名落位/新导出在位断言——「建成即钉」标准件 |
| literal-stable 消解 | item-list-search.test.ts:27 锚点字节稳定先例（et22 在册） | 结构断言碰撞首选处置：改接线方式迁就锚点 |
| 受控三点套 | palette 45 顶格钉先例链（bulk-pdf-plan :53-57） | palette 动作增量唯一合法路径；每动作独立裁定 |

**本轮建议**：① 每迭代守护 = batch7 体系 canary 族（append-only + 头注登记链）；② CSS 面 = tokens.test 只增 + 结构断言（类名双特征纪律）；③ 新增编排逻辑优先落 lib 纯函数（node 可测体例）；④ 视觉面 = rig 走查义务（明暗双底对比度口径延续）；⑤ 行为例只增纪律全程有效（2317 起点只增）。

### 3.4 发布节奏（每迭代独立 bump + CHANGELOG + 打包——沿 et22 ops 九步纪律）

iter-1=v0.27.0 / iter-2=v0.28.0 / iter-3=v0.29.0——每迭代独立 bump + CHANGELOG + 打包（仅打包不装机，装机待用户确认——OPEN-DECISIONS §一 Q3 代理裁定在册）。九步流程模板沿 et22 ops-report §1-§8（本文不重复展开——ops 线承载）。版本单调纪律注入：0.26.1 哈希在册，禁同版本号换二进制（§6.4）。

---

## 4. 高级感深化方向可行性评估（任务项 4——四面逐面：现状实数/可深化空间/约束面/风险面）

### 4.1 字体排印层级（--font-* token 面/行高常量面）

- **现状实数**：字号十档 :182-190（micro 11/caption 12/caption-lg 12.5/body 13/body-lg 13.5/base 14/lg 15/xl 16/2xl 22——12.5/13.5 中间档为等值红线「禁就近取整」钉死 tokens.test:166-175）；--font-mono :191（Consolas 栈）；--font-body :201（Segoe UI/微软雅黑/system-ui 栈——et22 iter-2 唯一新 token 登记制先例）；阅读字号变量链 :205-207（reader-font-size 三档）；body line-height 1.6 :391；标题体系 em 相对制（:363-365 头注「根值一变全链等比」）；.markdown-body h1-h3 :1315-1317（阅读区标题排版面）；行高四常量 constants.ts:274-280（64/108/116/26——列表行几何面非阅读面）。
- **可深化空间**：标题层级节奏（h1-h3 与界面标题的排印差异化——letter-spacing/字重/行高微调整数档消费既有 token）；行高节奏微调（body 1.6 与阅读区行高的档位化——若档位化需 token 增补走登记制）；字重族现状零 token（font-weight 字面量散布——如 .topbar-brand 650 :507——候选 token 化面，登记制程序）。
- **约束面**：等值红线（十档字号既有值零移动——只增不改）；单一字体族纪律（--font-display 不增设——et22 iter-2 登记在册，design-commands Product [I-2]）；行高四常量联动（列表行几何变化 = rig 重标定义务 ±20% 带——measure-before-change AC-09）；阅读字号仅阅读区边界（密度 ≠ 字号 :1046 登记）。
- **风险面**：低-中。字号 token 增补 = 登记制先例成熟（--font-body 先例）；风险集中于行几何触面（行高联动义务）与阅读区 em 链条（根值变全链动——档位变化须全链走查）。

### 4.2 深度阴影层次（shadow token 面现状）

- **现状实数**：阴影五枚 :127-131（xs 0 1px 3px/sm 0 1px 2px/md 0 4px 12px/lg 0 24px 64px + --ring 焦点环 3px accent-soft）；elevation 使用规则表注释族 :133-153（et22 iter-2 O-1 终稿——五档规则：档1 常驻控制面 sm / 档2 卡片发丝优先零默认影 / 档3 菜单类 md+1px border / 档4 对话框 lg+mask / 档5 列表选中 inset 内环零影——零新 token 注释承载）；消费面分布（et22 contract-design §7.1 机械计数转承：xs 1/sm 5/md 2/lg 18/ring 7）；暗色豁免 :354-359（--shadow-* 暗底感知弱沿用零覆盖）。
- **可深化空间**：elevation 规则表消费面收敛度提升（既有 lg 消费 18 枚存量冻结——读多改少纪律；新面一律循规则表五档落位）；inset 内环词族系统化（.list-item.active/.tag-color-swatch.active/.calendar-cell-selected/.db-board-card.active 先例族——候选统一配方）；阴影 token 增补（如 shadow-xl 或中间档——登记制程序，但 et22 spec §8 曾锁「五枚既有阴影 token 零新增」——增补须显式解冻登记）。
- **约束面**：box-shadow 零色值字面量守护（tokens.test:187-195——结构偏移分量允许，色值必须 var 引用）；暗色豁免登记（阴影族暗面零动作——新 token 须同步豁免登记注释）；规则表「何时用哪枚」零临场纪律（:133-153 在册——新消费面须循表落位，分歧走设计师终裁）。
- **风险面**：低。规则表注释族已把决策成本前置——深化 = 消费面收敛而非新造体系；风险集中于存量 18 枚 lg 的翻案冲动（冻结纪律）。

### 4.3 动效细节（--motion-* token 面/reduced-motion 面）

- **现状实数**：动效 token 七枚 :229-238（duration-fast 0.15s/duration-base 0.25s/ease-standard/ease-out cubic-bezier(0.16,1,0.3,1)/motion-distance-sm 4px/motion-translate-md 8px/motion-scale-press 0.98）；C18 增补注释 :232-234 在册「不增 --duration-slow——六项入场全部落既有 fast/base 档（150-250ms 区间），从简」；keyframes 微交互分区三枚 :470-472（kb-fade-in/kb-rise-in/kb-rise-sm-in——只动 opacity/transform）+ 分区外两枚（progress-slide :1777/sync-pulse :1961）；过渡族五属性 :445-453；按压反馈两枚 :475-482；reduced-motion 全局归零 :455-460（零逐组件处理/零 JS 动效/零 matchMedia）；合成层动画红线 :462-468 头注（只动 opacity/transform；入场为主退场即时；大列表无 stagger）。
- **可深化空间**：duration 档位增补（若主题需要慢档——C18「从简」裁定为既有立场，增补 = 显式解冻登记 + 登记制程序）；keyframes 增补（kb-* 族扩展——入场语义族）；过渡消费面一致性治理（hover/focus/active 三态反馈——et22 iter-5 五族四态台账已铺底，audit-iter5.md 候选登记面可承接）。
- **约束面**：合成层动画红线（新动效一律 opacity/transform——布局属性动画零容忍）；reduced-motion 全局归零自动覆盖新动效（零逐组件义务——但新动效须确认在 :455-460 覆盖语义内）；大列表无 stagger 默认（推翻 = 显式登记不建议）；C18「不增 duration-slow」在册立场（增补须解冻裁定）。
- **风险面**：低。动效分区独立性强（:462-482 + token 面 :229-238——与其他分区正交，可并行度高）；U07 动效规则表承接面在册（OPEN-DECISIONS §二——触发条件「v0.27 候选或用户体感痛点提出」——v0.27.0 即本轮 iter-1 版本号，PM 评估义务在册）。

### 4.4 留白节奏（spacing token 面/密度三档）

- **现状实数**：间距十档 :210-219（3xs 2/2xs 3/xs 4/sm 6/md 8/lg 10/xl 12/2xl 14/3xl 16/4xl 24px）；豁免字面量登记 :209 头注（5/7/9/22/28/40/48/64px 等一次性结构值豁免——如 .list-empty 48px :1061/topbar-brand 9px :506）；密度三档覆盖块 :1044-1060（compact/loose padding 覆盖 + compact 摘要行隐藏；standard 零规则）；密度 ≠ 字号登记 :1046；行高四常量与密度联动（constants.ts:274-280 + ItemList.tsx:342 映射）。
- **可深化空间**：间距档位增补（若节奏需要更细/更粗刻度——登记制程序；十档现状覆盖 2-24px 常用域，增补必要性须主题论证）；密度三档节奏微调（compact/loose padding 值调校——消费既有档位零新 token 路径可达）；阅读区留白节奏（.markdown-body :1302 排版面 margin/padding 族——消费面收敛）。
- **约束面**：间距属性零裸字面量守护（tokens.test:197-208——2/3/4/6/8/10/12/14/16/24px 裸值禁令，负值配方豁免）；行高四常量联动义务（密度块 padding 变化 = 行几何变化 = rig 重标定 ±20% 带 + 常量回写注释——AC-09 measure-before-change）；豁免字面量纪律（一次性结构值须显式注释登记）。
- **风险面**：中。间距是行几何的直接输入——密度块/列表 padding 任何调校都触发 rig 重标定义务链（ItemList 热区 + 常量面 + 守护预检 lock-badge 4 例/item-list-search 6 例）；纯阅读区/弹窗面留白调整则风险低（零行几何联动）。

**四面总评**：高级感深化 = 既有 token 体系内的消费面收敛与细节治理，四面全部零新增依赖可达；深化优先级建议（判读）：排印层级与动效细节（低风险高分贝）> 深度阴影收敛（规则表已铺底）> 留白节奏（行几何联动义务最重）。主题终选权归 PM 调研线（OQ-23-A）。

---

## 5. 路线对比矩阵（任务项 5——≥3 路线，ADR-23-01 路线基线建议）

### 5.1 三路线定义

**路线 A：继承 token 体系深化（代理裁定推荐——OPEN-DECISIONS §一 Q1 定调）**——延续纸白+teal 主色体系（tokens.test 等值红线 13 例守护零触碰值面），在既有 token 分区与 append-only 分区架构内深化排印/留白/深度/动效细节。主战场 = global.css token 分区独占 + EOF 追加分区 + 组件消费面。

**路线 B：暗色模式精致化**——以 [data-theme="dark"] 覆盖分区（:259-360，67 枚颜色覆盖）为主战场的暗色面深化。OPEN-DECISIONS §一 Q1 备选面在册（「备选面=暗色模式精致化/换风格对标」）。

**路线 C：换风格重构**——更换主色/视觉风格体系的重构路线。任务书红线明文「不换主色不换风格」+ et22 ADR-22-01 F 路线否决先例（推倒重来）——本路线为登记防复议面，非可行候选。

### 5.2 对比矩阵

| 维度 | A 继承 token 体系深化（推荐） | B 暗色模式精致化 | C 换风格重构 |
|---|---|---|---|
| 改动面 | token 分区独占（:12-250）+ EOF 追加分区 + 组件 var() 消费面（间接） | 暗色覆盖分区（:259-360）+ COLOR_TOKENS 名单同步（23 名）+ rig 明暗双底走查 | global.css 全文件 + 全组件 className 面 + 守护体系全量重建 |
| 成本（人日判读） | 低-中：单迭代 S-M 级（消费面收敛为主；token 增补走登记制） | 中：67 枚覆盖逐枚调校 + 暗底对比度实测义务（WCAG 双底口径）+ 视觉走查面翻倍（明暗双轨 rig） | 极高：2317 例守护面与结构断言体系全部失效——不可接受 |
| 风险 | 低：等值红线 + COLOR_TOKENS 暗色名单守护自动拦截；token 只增不改零回归面 | 中：暗色面回归须明暗双轨走查（每面双验）；暗色豁免登记注释族（:354-359）同步义务 | 不可控：否决级 |
| 与 tokens.test 红线关系 | 零触碰值面（13 例全绿延续）；新 token = 名单外登记制天然合法（必备名单是最小集——:193-195 头注先例） | 新颜色 token 必须同步暗色覆盖 + COLOR_TOKENS 名单 +1 行（tokens.test:260 防漏调校断言——名单 append-only 零弱化） | 等值红线全量失效（--accent #0d9488 等钉死值全部推翻）——守护体系报废 |
| 零新增依赖 | 达成（纯 CSS/纯 TS） | 达成 | 理论达成但无意义 |
| P0 三禁合规 | 达成（无 emoji 图标/无紫粉渐变/无模板味——teal 体系延续） | 达成（暗面深化不触主视觉方向） | 违反（任务书红线明文禁止） |
| 热区集中度 | global.css 单点（token 分区独占 + EOF 追加——分区切分成熟） | global.css 暗色分区（:259-360 单段——与 A 的 token 分区独占制冲突面须裁定归属） | 全文件（最重独占） |
| 建议 | **iter-1 起主线采纳（代理裁定推荐项）** | 作为候选迭代面入池（PM 调研线裁定——若采纳须先裁 token 分区独占归属：暗色覆盖分区归 A 还是 B） | 否决登记（防复议——任务书红线 + et22 ADR-22-01 §3 F 先例） |

### 5.3 路线结论与依赖序建议（ADR-23-01 承载）

- **基线裁定建议 = 路线 A**（与 OPEN-DECISIONS §一 Q1 代理裁定「现有风格深化」一致）：3 迭代全部在既有 token 体系与 append-only 分区架构内深化；token 只增不改 + 等值红线 + COLOR_TOKENS 暗色名单同步为全程纪律。
- **路线 B 入池不入线**：暗色精致化作为候选迭代面保留（PM 调研线可提议某一迭代主题转向——若转向须解决 token 分区独占归属冲突：建议形态 = 暗色覆盖分区 :259-360 划归该迭代独占，:root 分区仍归 token 主线——切分细则 OQ-23-B）。
- **路线 C 否决登记**（防复议）：任务书红线 + 守护体系报废成本 + et22 ADR-22-01 §3 F 先例三重依据——后续轮次不得以「风格升级」类理由重开。
- **迭代依赖序建议（判读——排期约束输入，主题终选权归 PM）**：iter-1（v0.27.0）宜居 token/排印地基面（深化供给后续迭代消费）→ iter-2（v0.28.0）宜居深度/动效消费面（elevation 规则表 + 动效 token 面承接）→ iter-3（v0.29.0）宜居易用性收敛面（PM 调研产出承载——OBS 新挖面/U07 动效规则表候选）。

---

## 6. 已知坑注入面（任务项 6——供 Phase 3 派发注入）

### 6.1 DEF-1：global.css 注释失衡 → CSS 解析器吞声明（最高优先注入）

- **现象**（et22 QA 轮 DEF-1 判例，Cognee 在册）：global.css :243 注释文本「--motion-*/--layout-*」中 `*/` 序列提前闭合 CSS 注释 → 垃圾 token 错误恢复跳至首个 ASCII 分号 → `--icon-size-sm: 16px;` 整条声明被吞 → 运行时 CSSOM :root 仅 md/lg、getPropertyValue('--icon-size-sm') 空串 → 全部 Icon size="sm" 16 处/11 组件 svg 0×0（md 20px/lg 24px 存活）。潜伏缺陷（源文本正则口径门禁五轮全漏网，真浏览器 CSSOM 探针首曝）。
- **守护钉在位**（当日实读）：batch6-contract-guards.test.ts:199-208 it10——/* 开计数 === */ 闭计数类级断言（:208）；提前闭合 = */ 超额 / 缺失闭合 = /* 超额。
- **注入纪律**：任何 CSS 注释改动不得破坏 /* 与 */ 计数相等；注释文本内严禁出现相邻序列（`--motion-*/` 类紧凑写法禁用——现行修复口径 = 空格分隔「--motion-* / --layout-*」，:243-244 当日实读在位）；遇字符串/URL 内嵌序列误报 = 改写注释避开相邻序列，勿拆守护钉（:204 指引在册）。

### 6.2 vitest node 环境 require('electron') 返回字符串 → vi.mock 工厂注入

- **现象**：node 测试环境下 electron 模块 require 返回字符串而非模块对象——直接 import 面崩溃。
- **解法先例**（当日实读）：src\main\__tests__\pdf-export.test.ts:16-22——vi.mock('electron', () => ({ app: { getPath }, BrowserWindow: class {}, dialog: {...} })) 工厂注入全量 mock deps。
- **注入纪律**：et23 UI 专项预计零触 main 面（纯渲染层）；若迭代触碰任何 import electron 的模块测试面，一律 vi.mock 工厂注入，禁真实 electron 依赖。

### 6.3 GitHub push 间歇性不可达（不当施工阻塞）

- **现象**（et22 在册）：GitHub push 间歇性网络不可达。
- **注入纪律**：本轮零 git 提交纪律（任务书硬约束）——git 可达性非施工依赖；若未来轮恢复提交纪律，push 失败 = 重试/延后处置，不阻塞施工闭合判定。

### 6.4 版本单调纪律（0.26.1 哈希在册禁同版本号换二进制）

- **现象**（CHANGELOG [0.26.1] 在册）：0.26.0 已装机+哈希在册，0.26.1 为 DEF-1 修复轮——「版本单调纪律（0.26.0 已装机+哈希在册，禁同版本号事后换二进制）」。
- **注入纪律**：et23 三迭代版本号必须严格递增（0.27.0 → 0.28.0 → 0.29.0）；禁止任何已发布版本号的二进制事后替换；每迭代 bump 前核验 CHANGELOG 头读与 package.json version 互证（et22 ops 九步流程步 2/4）。

### 6.5 siyuan-sync-engine 并行负载偶发失败（单独重跑确认非回归）

- **现象**（et22 在册）：siyuan 族测试（五件：client/convert/sync-engine/sync-planner/sync-store）在并行负载下偶发失败。
- **注入纪律**：遇 siyuan 族红 = 先单独重跑该文件确认非回归（负载时序面），再判定；本轮 UI 专项零触同步面（siyuan 族 192 例受保护零触碰预判延续）；vault-watcher 慢面（2593ms 当日实测）为防抖时序固有非异常。

---

## 7. OQ 登记（任务项 7——七字段逐字登记，编排者转录 OPEN-DECISIONS 登记册）

| Date | Source | Open Item | Related Constraints | Current Leaning | Blocked By | Resolves When | Status |
|---|---|---|---|---|---|---|---|
| 2026-12-25 | 架构师 §5.3 | 3 迭代主题终选（v0.27.0/v0.28.0/v0.29.0 各自承载面）——架构侧给依赖序建议（iter-1 token/排印地基 → iter-2 深度/动效消费 → iter-3 易用性收敛）作排期约束输入，不代行主题裁定 | OPEN-DECISIONS §一 Q1 代理裁定（现有风格深化）；PM 线并行产出 PRD；热区串行纪律 | 依赖序建议在册（§5.3）；主题终选归 PM 调研线 | PM/调研线定稿 | Phase 2 设计定稿时 | OPEN（待 PM 裁定） |
| 2026-12-25 | 架构师 §3.2 | global.css 分区归属切分细则（双迭代并行唯一安全形态的分区边界清单 + token 分区独占归属若路线 B 入池的划界） | ADR-22-02 延续（ADR-23-02 承载）；token 分区 :11-361 独占制；EOF 追加起点 :5611 | 迭代排期确定后按主题归属出具分区切分表；路线 B 若采纳建议暗色分区 :259-360 划归该迭代独占 | 迭代排期定稿 | iter-1 派发前 | OPEN（待排期定稿） |
| 2026-12-25 | 架构师 §0/§3.3 | UI 主题是否新增 palette 动作（45 顶格）——若新增每动作独立 D6 裁定三点套（commands.ts 动作 + bulk-pdf-plan :57 计数钉 + kbd-hints 例7 顶格钉同轮登记） | bulk-pdf-plan.test.ts:57 toHaveLength(45)；不得援引先例自动放行 | 优先零动作增量主题（既有面承载） | 主题分配定稿 | Phase 2 设计定稿时 | OPEN（约束在册） |
| 2026-12-25 | 架构师 §1.5 | UI 涉图标是否新增图标名（30 名锁定）——新增 = 受控预授权（C95 message-square 29→30 先例）或纯文本按钮先例（WeeklyView 判例） | icon-governance.test.ts 严格 it( 20 例机械锚定；OPEN-DECISIONS §二 et-21 OQ1 承接（本轮 UI 涉图标一律沿用既有库） | 一律沿用 30 名既有库；纯文本钮优先 | 设计师面裁定 | 对应迭代派发时 | OPEN（约束在册） |
| 2026-12-25 | 架构师 §4.3 | U07 动效规则表是否吸收进本轮主题池（et22 PM OQ5 承接——触发条件「v0.27 候选或用户体感痛点提出」，v0.27.0 即本轮 iter-1 版本号） | OPEN-DECISIONS §二承接项在册；动效分区 :462-482 独立性；C18「不增 duration-slow」在册立场 | PM 本轮 PRD 评估吸收（动效 token 面增补须解冻登记） | Phase 1 调研 | 三文档确认时 | OPEN（承接·本轮候选输入） |
| 2026-12-25 | 架构师 §4.2/§4.4 | 行高四常量 rig 重标定义务是否触发（3 迭代若触行几何——密度块 padding/列表行字号/摘要行 display） | constants.ts:274-280 四常量；±20% 带口径；AC-09 measure-before-change；ItemList 热区冷却先例 | 默认零触发（消费面收敛零几何）；触发时 rig 三步标定法 + 常量回写 + lock-badge/item-list-search 守护预检 | 主题面定稿 | 对应迭代派发时 | OPEN（条件义务在册） |
| 2026-12-25 | 架构师 §5.2 | 路线 B（暗色精致化）若被 PM 提议为某一迭代主题——token 分区独占归属冲突裁定（暗色覆盖分区 :259-360 划界） | ADR-22-02 §3 token 分区独占制；COLOR_TOKENS 名单同步义务 | B 入池不入线；若转向须先裁归属（建议暗色分区单独划归） | PM 裁定 | 主题分配定稿时 | OPEN（待 PM 裁定） |
| 2026-12-25 | 架构师 §2 | 临界两枚豁免（badge-video 4.45/badge-lock 4.15）本轮 QA 重评——OPEN-DECISIONS §二承接项（总档 Bronze 三维范围纪律未测披露） | et22 QA 轮裁定 1（路径 2 豁免台账）；等值红线零触纪律 | 本轮 QA 七维评级重评承载 | 本轮 QA 轮 | QA 门禁时 | OPEN（承接·待用户复核） |

---

## 8. 评估结论（技术可行性总裁决）

1. **起点基线双绿零漂移**：vitest 135 文件/2317 例全绿 + tsc exit 0 当日实跑复证（§2）——与任务书基线精确一致；et23 三迭代增量起点只增不减（2317 起点/135 文件起点）。
2. **实数锚点全量重锚完成**：token 分区 :12-250（124 枚严格计数）/ 暗色 :259-360（67 枚）/ 结束标记 :361 / 主题接线 App.tsx:248-264 / 密度块 :1044-1060 / 组件 53 件 13413 行 / global.css 5611 行 660 类选择器 14 大分区 / 保护面九钉逐项当日实测（§1）——凡与 et22 漂移处已显式标注（行号漂移族 + 口径差异族），et23 全部引用以本文为准。
3. **高级感深化四面全部可行**：排印/阴影/动效/留白四面在零新增依赖约束下全部可达（§4）——深化 = 既有 token 体系内消费面收敛与细节治理；四面约束面（等值红线/box-shadow 守护/合成层红线/间距裸值禁令 + 行高联动义务）与风险面逐面在册。
4. **路线基线建议 = A 继承 token 体系深化**（§5 + ADR-23-01）：与代理裁定 Q1 一致；B 暗色精致化入池不入线（归属冲突裁定面在册）；C 换风格重构否决登记（任务书红线 + 守护体系报废 + et22 F 先例三重依据）。
5. **热区治理延续 ADR-22-02 出 ADR-23-02**（§3.2）：单写者制 + EOF append-only 链（起点 :5611 后）+ token 分区独占 + 边界标记冻结（:11/:361）+ 3 迭代默认全串行；分区归属切分细则待排期定稿（OQ-23-B）。
6. **已知坑五件注入面在册**（§6）：DEF-1 注释平衡（it10 守护钉 :200 在位——最高优先注入）/ electron vi.mock 工厂注入 / GitHub push 非阻塞 / 版本单调纪律（0.27.0 起严格递增）/ siyuan 族单独重跑判定法——Phase 3 派发书逐条注入。
7. **OQ 八项登记**（§7）：主题终选/分区切分细则/palette 顶格/图标名/U07 承接/行高义务/路线 B 归属/临界豁免重评——七字段格式供编排者转录登记册。

—— 高见远（首席架构师）· expert-team-23 · 2026-12-25 · 本文只读评估零源码改动（唯一交接依据）