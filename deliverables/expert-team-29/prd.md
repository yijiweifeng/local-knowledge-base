# expert-team-29 PRD — P1 两迭代升级轮（iter-1 v0.42.0 壳层收敛 + 加载态 + iter-2 v0.43.0 分屏把手拖拽）

> 日期：2027-01-01 ｜ 角色：S1 产品经理（许清楚线）｜ 基线：v0.41.0（测试 160 文件 / 2533 例全绿，typecheck 零错，装机版）
> 前置裁定：DECISION-LOG.md（2027-01-01 Phase 0 现状实测锚点，以其为准）；et-28 Phase 1 裁定不推翻
> 证据源：expert-team-26/improvement-list.md（CR-24/CR-25/CR-30 原文）、expert-team-28/prd.md（体例参照）、
> CommandPalette.tsx / QuickSwitcher.tsx / DialogShell.tsx / ViewerEditor.tsx / SettingsDialog.tsx /
> App.tsx / tab-state.ts / view-state.ts / prefs-service.ts / global.css 只读实测（行号以本轮实读为准）
> 纪律：只读盘点 + 写文档；不改任何 src/ 源码与测试；不做 git 提交/推送；仅打包不装机。

## 0. 事实基线（只读实测，施工轮以此为锚）

| 面 | 实测事实 | 位置 |
|---|---|---|
| 版本/测试基线 | v0.41.0；2533 例全绿（160 文件）；CSS 注释平衡 442 open / 442 close（DEF-1） | package.json:3；DECISION-LOG 基线复证 |
| DialogShell 现状 | 统一焦点壳已建；`from './DialogShell'` import 站点实测 24 行；壳层含挂载栈、rAF 初始焦点、Tab 陷阱、关闭回焦 | DialogShell.tsx:70-202 |
| 命令面板/快速切换 | 两者已各自接入 DialogShell（`command-palette` / `quick-switcher`）；壳层已统一，重复面在列表框与键盘行为实现 | CommandPalette.tsx:192；QuickSwitcher.tsx:63 |
| 列表框重复面 | 输入框 onKeyDown（ArrowUp/Down 模长循环 + Enter 执行）逐字同构；`useEffect([query])` 重置高亮同构；`RESULT_LIMIT = 50` 双写；`TYPE_LABEL` 双写；`palette-input` / `palette-results` / `palette-row` 类族共用 | CommandPalette.tsx:24,31-36,126-129,198-210；QuickSwitcher.tsx:18,21-26,47-49,69-81 |
| 两浮层差异面 | CommandPalette：分组（默认置顶/最近/常用动作 + GROUP_ORDER）+ 动作/笔记双轨 + kbd 徽章 + 标签色点 + EmptyState 空态；QuickSwitcher：笔记单轨扁平 + 裸文本空态 | CommandPalette.tsx:39,66-124,214-235；QuickSwitcher.tsx:34-44,85-102 |
| QuickSwitcher 空态 | 裸 `<div className="palette-empty">` 两行文本，未接 EmptyState；CommandPalette 已接 `EmptyState`（search lg 图标） | QuickSwitcher.tsx:85-90；CommandPalette.tsx:214-217 |
| ViewerEditor | 单文件 1547 行；全部 hook 位于首个早退 `if (!ready)`（:758）之前，`!selected` 早退 :765 亦在 hook 之后；守卫测试在册 | ViewerEditor.tsx:214,758-774；`__tests__/viewer-hook-order-guard.test.ts` |
| SettingsDialog | 单文件 1343 行；早退 `if (!open \|\| !config)` 在 :153，**其后 :169 起约 30 个 `useCallback` 处理器位于早退之后**——hook 数随 `config` 空/非空翻转而变化，构成 React #310 结构性隐患（App 条件挂载 `{settingsOpen && …}` 使 `open` 恒真，但 `config` 首次加载翻转仍可触发） | SettingsDialog.tsx:41,153,169-500 |
| 加载态现状 | 五站点全为轻文本、零 skeleton / spinner（全仓 grep `spinner`/`skeleton` 零命中）；loading ≠ empty 纪律各站点注释齐备 | ItemList.tsx:544；ViewerEditor.tsx:761；AiPanel.tsx:314；QueryBlock.tsx:206；ReviewView.tsx:225 |
| 分屏现状 | `.viewer-panes`（flex）+ 裸 `<div className="split-divider" />` 1px 纯视觉竖线；`data-split-ratio={split.ratio}` 只读披露；双 pane 各 flex:1 等分 | App.tsx:559-570；global.css:5439-5461 |
| 分屏状态链 | `tab-state.setSplit` 已支持 ratio 部分合并、clamp [0.2, 0.8]、非有限数回落 0.5；`setSplitEnabled` 编排单点 = 会话镜像写 + prefs 落盘；启动镜像同步 `setSplitInSession(getViewState().split)` | tab-state.ts:90-92,139-151；view-state.ts:125-128；App.tsx:264-268；prefs-service.ts:163-188 |
| 窄窗档位 | 唯一源 `lib/breakpoints.ts`（1280 / 1100 / 960，含界 ≤）；`≤1100` 时 CSS 隐藏 divider 与第三子节点（单 pane 退化）；`≤960` 侧栏抽屉档 | breakpoints.ts；global.css:6229-6283；App.tsx:468-472 |
| 三件不接入 DialogShell | ImageLightbox / SiyuanSyncPanel / OverflowMenu 三文件零 DialogShell / modal-mask 引用——et-28 裁定先例，本轮不得推翻 | ImageLightbox.tsx；SiyuanSyncPanel.tsx；OverflowMenu.tsx |
| 版本钉 | brand-legal-guards.test.ts:94-96 钉死 `package.json` version `0.41.0`；每迭代 bump 须同轮受控同步 | `__tests__/brand-legal-guards.test.ts:94-96` |

> 结论：壳层（DialogShell）已收敛，本轮 iter-1 收敛边界 = 列表框/键盘行为实现重复面 + 空态统一；
> 拖拽可复用既有 `setSplit` / `setSplitEnabled` 链，零新状态面、零新 prefs 键。SettingsDialog hook 序
> 隐患为本轮实测新发现（et-28 守卫只覆盖 ViewerEditor），须在拆面时一并修复。

## 1. 范围

### 1.1 两迭代清单（本轮唯一施工范围）

| 迭代 | 版本 | 项 | 内容一句话 | 成本（et-26 口径） |
|---|---|---|---|---|
| iter-1 | v0.42.0 | 壳层收敛 | CommandPalette / QuickSwitcher 列表框 + 键盘行为抽取共享实现，DialogShell 接入零改 | M |
| iter-1 | v0.42.0 | 拆面评估 | ViewerEditor 评估 + SettingsDialog 最小拆面（hook 块整块上移至早退前） | M |
| iter-1 | v0.42.0 | CR-25 加载态 | 五站点统一 LoadingIndicator（spinner 口径 + ItemList 骨架屏），loading ≠ empty 不变 | S |
| iter-1 | v0.42.0 | CR-24 空态 | QuickSwitcher 空态接入 EmptyState，与 CommandPalette 统一 | S |
| iter-2 | v0.43.0 | CR-30 分屏拖拽 | divider 拖拽 + 键盘微调 + 持久化 + 窄窗守卫，复用 setSplit ratio 补丁 | M |

两迭代串行：iter-1 闭合（QA 六路门禁）后才启动 iter-2；每迭代 S1 PRD → S2 设计 → 实现 → QA → 发布
（bump + CHANGELOG + 打包）。P2 继续冻结，本轮收官后另行裁定。

### 1.2 P2 冻结项（逐条登记，本轮一律不动）

| CR | 项 | 冻结理由 |
|---|---|---|
| — | 高对比 / forced-colors | P2；无障碍第二阶段，独立裁定 |
| — | tooltip | P2；无现行需求信号 |
| — | onboarding | P2（CR-15 余量）；首用引导独立立项 |
| CR-29 | 图谱键盘遍历 | P2；canvas 无障碍硬课题 |
| CR-34 | 列表手动排序拖拽 | P2；观望位（与 CR-30 拖拽机制同族但数据模型不同，不得混做） |
| CR-31 | 大库性能台账 | P2；先测基线 |
| CR-21/22/23/26/27/32/33 | CSP / sandbox / 平台键位 / 元数据 / release 清理 / i18n 声明 / portable 说明 | P2 批次三余项 |

已闭项不在冻结表：CR-10/11/17/28 已在 et-28 闭合；CR-07/08/09 等批次一已闭。

## 2. iter-1 需求 — v0.42.0 壳层收敛 + 加载态

### 2.1 CommandPalette / QuickSwitcher 双实现合并单壳（收敛边界）

**现状定性**：两者已各自接入 DialogShell（焦点陷阱/初始焦点/关闭回焦已统一），**禁止**以「壳层未统一」
为由重做 DialogShell 接入或改 overlayOpen 名单。收敛点实测为列表框与键盘行为实现重复：

**共享抽取面（必做）**：

- R-S1.1 键盘导航 hook：抽取 `usePaletteNavigation`（建议落 `src/renderer/lib/use-palette-navigation.ts`），
  承载 `activeIndex` 状态 + `useEffect([query])` 重置高亮 + ArrowUp/ArrowDown 模长循环 handler 工厂
  （`preventDefault` + 空列表守卫）；Enter 仍由各组件以自身 `entries[activeIndex]` 执行，hook 只产出
  方向键处理与当前高亮索引。两组件 onKeyDown 逐字同构部分替换为 hook 产出，Esc 仍走全局注册表
  （组件本地零 window 级 Esc 监听纪律零改）。
- R-S1.2 常量与文案单点：`RESULT_LIMIT = 50` 与 `TYPE_LABEL` 收敛为共享导出（建议落
  `src/renderer/lib/palette-shared.ts`）；CommandPalette 保留其动作/笔记双轨与分组逻辑，QuickSwitcher
  保留笔记单轨扁平逻辑，**渲染形态不合并**（分组 vs 扁平是产品差异，非重复）。
- R-S1.3 输入框与列表容器：`palette-input` / `palette-results` 结构与 `data-autofocus` 保持；如抽取
  `PaletteInput` 共享组件，须保留各组件 placeholder 文案与 onChange 语义，禁止把分组渲染塞进共享件。

**零改面（红线）**：DialogShell 挂载形态（id / title / className / onMaskClick）零改；`commandPaletteOpen`
/ `quickSwitcherOpen` 信号源、互斥打开动作、close 先行再 run 执行序零改；kbd 徽章（`actionBindingFor`）
与标签色点仅 CommandPalette 保留；overlay / shortcut / palette 动作 / icon 计数零变更（见 §7）。

### 2.2 ViewerEditor / SettingsDialog 拆面评估与最小拆面

**评估结论（PRD 定稿，S2 不得推翻方向）**：

- ViewerEditor（1547 行）：hook 序已合规（守卫测试钉死），拆面风险低但耦合高——正文渲染函数
  （`renderWikiLink` 等）闭包捕获 `graph` / `notes` / `selected` 派生面，整文件拆分收益低于风险。
  iter-1 只做**纯函数/纯展示件外移评估**：`groupRenderUnits` / `isMediaSrc` / `computeViewerSelectionAnchor`
  （无组件状态依赖）可外移至 `lib/viewer-*.ts`；`MediaImage`（:148，局部 state 自洽）可外移至独立
  组件文件；主组件与早退结构零动。外移后守卫测试须仍全绿（hook 序零变化）。
- SettingsDialog（1343 行）：**必须先修 hook 序隐患，再谈拆面**。`useCallback` 处理器块（:169-500）
  整块上移至早退 `if (!open || !config)`（:153）之前——hook 块整块上移、零行为变化（处理器仅引用
  组件内 state setter 与 `kb` 通道，不依赖早退分支）；上移后早退只剩纯渲染分支。最小拆面 = 上移后
  将纯展示的设置行渲染（SETTINGS_ROWS 驱动、经 `show` / `sectionVisible` / `visibleIds` 判定）抽为
  接收 props 的 presentational 组件，状态与处理器保留主组件。禁止为拆面引入新状态面或改
  `SETTINGS_ROWS` 数据结构。

**通用纪律**：拆面时任何 hook 块（useState/useEffect/useMemo/useCallback/useRef/useLayoutEffect）
必须整块位于首个条件早退之前；新增/移动 hook 后同轮补或扩展源码级 hook 序守卫测试
（SettingsDialog 须新增与 viewer-hook-order-guard 同体例的守卫，钉死「早退后零 hook」）；
拆面不得改变任何既有文案、错误态、任务锁语义。

### 2.3 CR-25 加载态统一（骨架屏 / spinner 口径）

**问题**（et-26 CR-25 原文）：加载态只有轻文本，全组件零 spinner / skeleton。**目标**：统一进行中
视觉口径，同时保持 loading ≠ empty 语义区分（加载态永不渲染 EmptyState、永不与空态混用）。

**统一口径（定稿）**：

- R-L1 新建零依赖 `LoadingIndicator` 组件（建议落 `src/renderer/components/LoadingIndicator.tsx`）：
  接收 `text`（保留各站点既有文案逐字）与 `variant`（`spinner` 默认 / `skeleton`）；spinner = 纯 CSS
  旋转环（`--duration-*` token 驱动，零图片资源），容器 `role="status"` + `aria-live="polite"`；
  文案文本通道保留（屏幕阅读器可读），spinner 元素 `aria-hidden="true"`。
- R-L2 五站点接入：ItemList `!ready`（:544，`skeleton` 变体，4 行占位骨架 + 文案「加载中…」）；
  ViewerEditor `!ready`（:761，spinner，文案「正在初始化…」）；AiPanel 思考态（:314，spinner，
  文案「正在思考…」）；QueryBlock 路 A 加载（:206，spinner，文案「正在检索…」）；ReviewView 拉取在途
  （:225，spinner，文案「正在加载队列…」）。文案逐字零改，站点原 class 槽位（`list-empty` /
  `viewer-empty` / `ai-thinking` / `query-block-loading` / `form-hint`）保留作布局挂接。
- R-L3 骨架屏边界：仅 ItemList 初始加载用骨架屏（列表结构已知、占位行数固定 4、占位行
  `aria-hidden="true"` 不进无障碍树）；其余四站点只用 spinner，不造骨架（结构未知时骨架反而误导）。
  骨架屏与 spinner 均在加载结束即卸载，零残留占位。
- R-L4 动效纪律：spinner/骨架 shimmer 全部走既有 `@media (prefers-reduced-motion: reduce)` 归零段
  （global.css:476），新动效自动被覆盖；新 CSS 只在 global.css EOF 追加分区（append-only），
  零新增 token 除非 S2 登记且只追加。
- R-L5 语义红线：加载态与空态判别零交叉——`loading` 为真时不渲染 EmptyState，加载完成后按
  既有空态逻辑判定；AiPanel 流式首 chunk 到达即切回正文（既有行为零改）。

### 2.4 CR-24 QuickSwitcher 空态补接

- R-Q1 QuickSwitcher 空态（:85-90 裸 div）替换为 `EmptyState`，与 CommandPalette:214-217 同形态：
  `className="palette-empty"`，`iconNode={<Icon name="search" size="lg" />}`，主文案「无匹配的笔记」，
  副文案「可输入笔记标题任意字符」（沿用既有 hint 文案，零自创）。暗色适配由 EmptyState 既有机制承接。
- R-Q2 空态只在 `entries.length === 0` 时渲染（既有条件零改）；加载态与空态不混淆（QuickSwitcher
  无 loading 分支，零新增）。

## 3. iter-2 需求 — v0.43.0 分屏把手拖拽（CR-30）

**问题**（et-26 CR-30 原文）：分屏比例只读（50/50），把手拖拽未建。**目标**：divider 可拖拽调比例、
键盘可微调、刷新保持、窄窗不塌；复用既有 `setSplit` ratio 补丁与持久化链，零新状态面。

### 3.1 拖拽交互

- R-D1 divider 改为可交互把手：`.split-divider` 由纯视觉竖线改为可拖拽手柄（`role="separator"`、
  `aria-orientation="vertical"`、`tabIndex={0}`），`cursor: col-resize`；拖拽以 Pointer Events 实现
  （`pointerdown` 时 `setPointerCapture`，`pointermove` 按容器 `.viewer-panes` bounding rect 计算
  `ratio = offsetX / containerWidth`，`pointerup`/`pointercancel` 释放）。
- R-D2 比例写入分两段：拖拽进行中只写会话镜像 `setSplitInSession({ ratio })`（实时反馈，零落盘）；
  `pointerup` 时以最终 ratio 调用 `setSplitEnabled({ ratio })` 一次落盘（复用既有 prefs 链，零新键）。
  写入一律经 `setSplit` 纯核 normalize——clamp [0.2, 0.8]、非有限数回落 0.5，禁止绕过纯核直写。
- R-D3 渲染比例：`.viewer-panes` 子 pane 以 `flex: <ratio> 1 0` / `flex: <1-ratio> 1 0` 承载
  （替代现双 pane 各 flex:1 等分）；`data-split-ratio={split.ratio}` 披露面保留并随拖拽实时更新；
  paneB 缺位（PaneBPicker）时同样按 ratio 分栏，divider 常驻语义不变。
- R-D4 拖拽中防抖：`pointermove` 高频事件只更新会话态，禁止每帧落盘；`pointercancel` 时回滚到
  拖拽开始前 ratio 并落盘回滚值（零半态）。

### 3.2 键盘微调

- R-D5 把手聚焦后：`ArrowLeft` / `ArrowRight` 以 0.05 步进增减 ratio（Shift 加速为 0.1）；
  `Home` → 0.2、`End` → 0.8；`PageUp` / `PageDown` 以 0.1 步进。键盘写入走 `setSplitEnabled`
  （会话 + 落盘一次），clamp 由纯核承接；`aria-valuenow` = 当前 ratio（百分比整数）、
  `aria-valuemin=20`、`aria-valuemax=80`、`aria-valuetext` 给中文百分比文案。
- R-D6 键盘微调与拖拽同源：两者最终都经 `setSplit` 纯核 normalize，禁止出现键盘可越界而拖拽
  被钳制的口径分歧；焦点离开把手后行为零残留。

### 3.3 持久化与窄窗守卫

- R-D7 持久化：复用 `setSplitEnabled` → `prefsSetViewState({ split })` → prefs-service
  `normalizeSplitPatch` 链；启动镜像同步（App.tsx:264-268）零改——刷新后 ratio 由盘读回恢复。
  零新增 prefs 键、零 PREFS_VERSION bump（split 子键自 v4 已存在）。
- R-D8 窄窗守卫：`useNarrowTier()` 档位 `list-narrow`（≤1100）与 `drawer`（≤960）时分屏退化为
  单 pane（既有 CSS 隐藏 divider + 第三子节点行为零改），把手**不可见且不可交互**（无拖拽、无键盘
  微调）；`split.ratio` 状态保留不清空，窗口放宽回 `compact` / `full` 档后按保存 ratio 恢复双 pane。
  守卫判定以 `tier` 为唯一源，禁止另写宽度监听。
- R-D9 分屏关闭/零标签退化零回归：`split.enabled === false` 或 `tabs.length === 0` 时单 pane
  渲染（App.tsx:559 既有条件零改）；paneBNoteId 为 null 时 PaneBPicker 分栏（既有行为零改）。

## 4. EARS 验收标准

格式：WHEN/IF … THEN 系统 SHALL …；每条可测，含负向用例。编号 E-01 起，施工轮 QA 逐条勾选。

### 4.1 壳层收敛（iter-1）

- E-01 WHEN 打开 CommandPalette 或 QuickSwitcher THEN 系统 SHALL 保持 DialogShell 挂载形态
  （id / title / className / onMaskClick）与既有焦点四件套行为零回归。
- E-02 WHEN 在任一浮层输入框按 ArrowDown / ArrowUp THEN 系统 SHALL 循环移动高亮（模长环绕），
  且两浮层行为逐位一致（共享 hook 产出）。
- E-03 WHEN 查询文本变化 THEN 系统 SHALL 将高亮重置为首项，两浮层同口径。
- E-04 WHEN 在浮层按 Enter THEN 系统 SHALL 执行当前高亮项（先关浮层再执行），两浮层执行序一致。
- E-05 IF 浮层结果为空 THEN 系统 SHALL 在 QuickSwitcher 呈现 EmptyState 形态（search lg 图标 +
  「无匹配的笔记」+「可输入笔记标题任意字符」），与 CommandPalette 空态同族。
- E-06 WHEN 收敛完成后 THEN 系统 SHALL overlay / shortcut / palette 动作 / icon 计数零变更
  （grep 复核与 §7 计数钉一致）。

### 4.2 拆面（iter-1）

- E-07 WHEN SettingsDialog 在 `config` 由 null 翻转为非 null 时 THEN 系统 SHALL 不抛 React #310
  （hook 数恒定——处理器块整块位于早退之前）。
- E-08 WHEN 拆面完成后 THEN 系统 SHALL SettingsDialog 源码中首个条件早退之后零 hook 调用
  （新增守卫测试全绿）。
- E-09 WHEN ViewerEditor 拆面完成后 THEN 系统 SHALL 既有 viewer-hook-order-guard 测试全绿，
  且 `!ready` / `!selected` 早退行为与文案零回归。
- E-10 IF 拆面触及设置行渲染 THEN 系统 SHALL 保持 SETTINGS_ROWS 驱动、行可见性判定与全部文案零改。

### 4.3 CR-25 加载态（iter-1）

- E-11 WHEN ItemList 处于 `!ready` THEN 系统 SHALL 呈现骨架屏（4 行占位，aria-hidden）+ 文案
  「加载中…」，且不渲染 EmptyState。
- E-12 WHEN ViewerEditor 处于 `!ready` THEN 系统 SHALL 呈现 spinner + 文案「正在初始化…」，
  且不渲染 EmptyState。
- E-13 WHEN AiPanel 处于思考态（首 chunk 未到）THEN 系统 SHALL 呈现 spinner + 文案「正在思考…」，
  首 chunk 到达后切回正文。
- E-14 WHEN QueryBlock 路 A 加载中 THEN 系统 SHALL 呈现 spinner + 文案「正在检索…」；
  路 B 同步直出时 SHALL 不出现加载态。
- E-15 WHEN ReviewView 拉取在途 THEN 系统 SHALL 呈现 spinner + 文案「正在加载队列…」。
- E-16 IF 用户启用 `prefers-reduced-motion: reduce` THEN 系统 SHALL spinner 旋转与骨架 shimmer
  归零（静态显示），文案仍可见。
- E-17 WHEN 加载结束 THEN 系统 SHALL 卸载全部加载视觉并按既有空态/内容逻辑渲染，零残留占位。

### 4.4 CR-30 分屏拖拽（iter-2）

- E-18 WHEN 用户拖拽 divider THEN 系统 SHALL 按容器宽度实时更新 ratio，pane 宽度随之变化，
  且 `data-split-ratio` 同步披露当前值。
- E-19 IF 拖拽 ratio 超出 [0.2, 0.8] THEN 系统 SHALL 由纯核 clamp 至界值，界面不出现越界比例。
- E-20 WHEN 拖拽结束（pointerup）THEN 系统 SHALL 将最终 ratio 落盘一次；刷新应用后 SHALL 按盘值恢复。
- E-21 WHEN 把手聚焦后按 ArrowLeft / ArrowRight THEN 系统 SHALL 以 0.05 步进增减 ratio 并落盘；
  按 Home / End SHALL 分别跳至 0.2 / 0.8。
- E-22 WHEN 窗口宽 ≤1100 或 ≤960 且分屏开启 THEN 系统 SHALL 退化为单 pane，把手不可见且拖拽/
  键盘微调均不可用；窗口放宽后 SHALL 按保存 ratio 恢复双 pane。
- E-23 WHEN 分屏关闭或零标签 THEN 系统 SHALL 单 pane 渲染，divider 不出现（既有退化零回归）。
- E-24 WHEN 拖拽被取消（pointercancel）THEN 系统 SHALL 回滚到拖拽前 ratio 并落盘回滚值。

### 4.5 守线与回归（两迭代共用）

- E-25 WHEN 任一迭代完成 THEN 系统 SHALL 测试基线 ≥2533（只增不减），typecheck 零错。
- E-26 WHEN 任一迭代完成 THEN 系统 SHALL 零新增 npm 依赖（package.json dependencies 零增）。
- E-27 WHEN 修改 global.css THEN 系统 SHALL 只在 EOF 追加新规则，token 分区零回改，
  CSS 注释平衡断言（DEF-1，442=442 起点）通过。
- E-28 WHEN 发布 THEN 系统 SHALL 仅打包不装机（装机/git 推送留收官用户裁定）；
  版本钉同轮受控同步（0.41.0 → 0.42.0 → 0.43.0）。
- E-29 IF 施工轮确需变更 overlay / shortcut / palette / icon 计数 THEN 系统 SHALL 在 PRD 变更单中
  显式登记并同轮 grep 全仓同步计数钉；未登记的计数变更 SHALL 视为门禁红。

## 5. RICE 评分表（程序化复算零误差）

评分口径：Reach=影响面（0-100）；Impact 1-3 档；Confidence 0-1；Effort 以「人天」计。
RICE = Reach × Impact × Confidence / Effort。

| 项 | Reach | Impact | Confidence | Effort | RICE | 复算 |
|---|---|---|---|---|---|---|
| 壳层收敛（列表框/键盘） | 30 | 2 | 0.8 | 1.5 | 32.0 | 30×2×0.8/1.5 = 48/1.5 = 32.0 |
| 拆面评估 + 最小拆面 | 25 | 2 | 0.7 | 2 | 17.5 | 25×2×0.7/2 = 35/2 = 17.5 |
| CR-25 加载态统一 | 45 | 2 | 0.9 | 1 | 81.0 | 45×2×0.9/1 = 81/1 = 81.0 |
| CR-24 QuickSwitcher 空态 | 10 | 1 | 1.0 | 0.25 | 40.0 | 10×1×1.0/0.25 = 10/0.25 = 40.0 |
| CR-30 分屏拖拽 | 35 | 2 | 0.85 | 2.5 | 23.8 | 35×2×0.85/2.5 = 59.5/2.5 = 23.8 |

复算校验：五行逐行代入公式，结果与表中 RICE 逐位一致，零误差。优先级：CR-25（81.0）>
CR-24（40.0）> 壳层收敛（32.0）> CR-30（23.8）> 拆面（17.5）；但迭代归属由 DECISION-LOG Phase 0
裁定锁定（壳层收敛/加载态在 iter-1、拖拽在 iter-2），分数不重排迭代归属；iter-1 内拆面 hook 序
修复为前置硬任务（风险消除优先于分数）。

## 6. OQ 决策问题登记（七字段：编号 / 问题 / 选项 / 推荐 / 影响 / 裁定方 / 状态）

| 编号 | 问题 | 选项 | 推荐 | 影响 | 裁定方 | 状态 |
|---|---|---|---|---|---|---|
| OQ-1 | 壳层收敛抽取形态：共享 hook 还是共享组件？ | A 共享 `usePaletteNavigation` hook + 共享常量；B 抽取 `PaletteInput`/`PaletteList` 组件 | A（渲染形态差异大，hook 收敛键盘行为足够；组件抽取易把分组逻辑误塞共享件） | 影响两组件改动量与回归面；B 侵入渲染结构 | S2 设计 | 待裁定 |
| OQ-2 | LoadingIndicator 落位与骨架屏范围：ItemList 骨架屏行数与 shimmer 形态？ | A 固定 4 行占位 + shimmer；B 仅 spinner、无骨架屏 | A（列表结构已知，骨架屏收益明确；行数固定防布局跳动） | 影响 ItemList 初始加载观感与布局稳定性 | S2 设计 | 待裁定 |
| OQ-3 | SettingsDialog 拆面深度：只做 hook 上移，还是上移 + 行渲染 presentational 抽取？ | A 仅 hook 上移（风险最小）；B 上移 + 行渲染抽取 | B（上移为必修，抽取为最小拆面目标；A 则拆面目标落空） | B 需新增组件与 props 契约，回归面略增 | S1 产品 | 待裁定 |
| OQ-4 | ViewerEditor 外移范围：纯函数/纯展示件外移还是只做评估？ | A 外移 `groupRenderUnits`/`isMediaSrc`/`computeViewerSelectionAnchor` + `MediaImage`；B 只评估不动代码 | A（四件均无组件状态依赖，外移零行为变化；主组件零动） | 影响文件数与 import 面；主组件耦合零触 | S2 设计 | 待裁定 |
| OQ-5 | 拖拽落盘策略：pointerup 一次落盘还是拖拽中节流落盘？ | A pointerup 一次落盘（会话态实时）；B 拖拽中 200ms 节流落盘 | A（prefs 写入最小化，pointercancel 回滚语义干净） | B 崩溃恢复更实时但写放大与回滚复杂 | S2 设计 | 待裁定 |
| OQ-6 | 键盘微调步进：Arrow 0.05 / Shift 0.1 / Page 0.1 是否定稿？ | A 定稿上述步进；B Arrow 0.01 精细微调 | A（0.05 档位与 clamp 界值粒度匹配，误触风险低） | 影响键盘调比例的手感与可达精度 | S2 设计 | 待裁定 |
| OQ-7 | 窄窗守卫档位：≤1100 即禁用拖拽，还是仅 ≤960 禁用？ | A ≤1100 与 ≤960 均禁用（与 CSS 单 pane 退化同源）；B 仅 ≤960 禁用 | A（≤1100 CSS 已隐藏 divider 与第三子节点，拖拽面不存在） | B 需在 ≤1100 保留 divider 与之冲突 | S1 产品 | 待裁定 |

## 7. 计数钉影响面表

| 计数面 | 本轮是否变更 | 实测基线 | 处置 |
|---|---|---|---|
| overlay / overlayOpen 名单 | 否 | DialogShell import 站点 24 行；App overlayOpen 名单结构零动 | 零新增/删除壳；`usePaletteNavigation` / `LoadingIndicator` 非 overlay 面，不入名单 |
| 快捷键（shortcut-table） | 否 | 既有键位零增删 | 拖拽键盘微调为把手本地按键，非全局快捷键，不入 shortcut-table |
| palette 动作（commands） | 否 | `view.split` 等既有动作零增删 | 拖拽不新增 palette 动作；`RESULT_LIMIT` 收敛不改动作集 |
| icon 名（icon-paths） | 否 | QuickSwitcher 空态复用既有 `search` 图标 | 零新增 icon 名；spinner 为纯 CSS 零图标 |
| DialogShell 消费面 | 否 | 24 import 站点 | 两浮层接入形态零改；三件例外（ImageLightbox / SiyuanSyncPanel / OverflowMenu）零触碰 |
| 版本钉 | 是（受控） | brand-legal-guards.test.ts:94-96 钉 `0.41.0` | iter-1 同轮同步 `0.42.0`、iter-2 同轮同步 `0.43.0`，CHANGELOG 同轮登记 |
| prefs 键 / PREFS_VERSION | 否 | split 子键自 v4 存在（prefs-service:163-188） | 拖拽复用既有 `viewState.split`，零新键、零 bump |
| 测试基线 | 只增 | 2533 例 / 160 文件 | 新增守卫与行为测试只增不减；基线钉 ≥2533 |

> 纪律：本轮不做 overlay/shortcut/palette/icon 计数变更；若施工轮确需变更，须按 E-29 在 PRD 变更单
> 显式登记并同轮 grep 全仓同步 batch 合同守卫与各钉面，否则门禁红。

## 8. 热区地图（施工轮必读）

| 热区 | 锚点 | 风险与纪律 |
|---|---|---|
| DialogShell | DialogShell.tsx:70-202 | 壳层已统一；本轮零改其焦点时序与挂载栈；收敛只动消费方列表框/键盘实现 |
| CommandPalette / QuickSwitcher | :198-210 / :69-81 | onKeyDown 逐字同构是收敛主面；Enter 执行序（先关后 run）零改 |
| SettingsDialog 早退 | :153（早退）vs :169+（useCallback 块） | **hook 序隐患**：处理器块整块上移至早退前；新增守卫测试钉死早退后零 hook |
| ViewerEditor 早退 | :758 / :765 | 已合规且守卫在册；拆面外移纯件时守卫零回归 |
| 加载态五站点 | ItemList:544 / ViewerEditor:761 / AiPanel:314 / QueryBlock:206 / ReviewView:225 | 文案逐字零改；loading ≠ empty 红线；新 CSS 只追加 EOF |
| global.css | :476 reduced-motion；:5439-5461 viewer-panes/divider；:6229-6283 窄窗档 | append-only；拖拽把手样式只追加；`≤1100` 隐藏 divider 规则零改 |
| 分屏状态链 | tab-state.ts:139-151 setSplit；view-state.ts:125-128 setSplitEnabled；App.tsx:264-268 镜像同步 | 拖拽一律经纯核 normalize；会话写与落盘分段（R-D2） |
| 窄窗唯一源 | lib/breakpoints.ts；useNarrowTier | 守卫只认 `tier`，禁止另写宽度监听 |
| 版本钉 | brand-legal-guards.test.ts:94-96 | bump 同轮同步，漏同步 = 门禁红 |

## 9. 非目标清单

1. 不推翻 et-28 Phase 1 裁定：ImageLightbox / SiyuanSyncPanel / OverflowMenu 三件不接入 DialogShell。
2. 不重做 DialogShell 焦点四件套；不改 overlayOpen 名单结构与四处同步纪律。
3. 不合并 CommandPalette 与 QuickSwitcher 的渲染形态（分组 vs 扁平、动作 vs 笔记单轨保留）。
4. 不做 ViewerEditor 主组件整文件拆分；不改其 `!ready` / `!selected` 早退行为与文案。
5. 不新增任何 skeleton 变体站点（除 ItemList 初始加载外，其余加载态只用 spinner）。
6. 不改 loading 文案（五站点文案逐字保留）；不把加载态并入 EmptyState。
7. 不新增 prefs 键、不 bump PREFS_VERSION；不改 `setSplit` 纯核 clamp 口径。
8. 不在 ≤1100 / ≤960 档保留拖拽面；不为拖拽新增全局快捷键或 palette 动作。
9. 不做 P2 冻结项：高对比/forced-colors、tooltip、onboarding、CR-29、CR-34、CR-31 及批次三余项。
10. 不新增 npm 依赖；不回改 global.css 既有选择器与 token 分区；不装机、不提交/推送 git。

## 10. 守线（全轮硬约束）

1. **零新增 npm 依赖**：共享 hook、LoadingIndicator、拖拽 Pointer Events 全部零依赖自建。
2. **append-only**：global.css 只在 EOF 追加分区；token 分区零回改；DEF-1 注释平衡断言守恒。
3. **基线只增不减**：测试基线 2533 只增不减；typecheck 零错；QA 六路门禁不信自报。
4. **仅打包不装机**：发布只做 bump + CHANGELOG + 打包；装机与 git 提交/推送留收官用户裁定；
   `E:\tool\zsk` 保护区零触碰。
5. **串行纪律**：全串行（热区 global.css / App.tsx / overlay 计数钉），并发 ≤2；iter-1 未 IS_PASS
   不启动 iter-2。

## 11. 交付与验收闭环

- iter-1 v0.42.0 交付：共享键盘导航 + 常量单点收敛；SettingsDialog hook 序修复 + 最小拆面；
  ViewerEditor 纯件外移（或 OQ-4 裁定）；五站点 LoadingIndicator；QuickSwitcher EmptyState 空态；
  验收 = §4 E-01~E-17、E-25~E-29 全绿 + 基线只增不减。
- iter-2 v0.43.0 交付：divider 拖拽 + 键盘微调 + pointerup 落盘 + 窄窗守卫；验收 = §4 E-18~E-24、
  E-25~E-29 全绿。
- 两迭代均 IS_PASS 后，向用户汇报升级结论，再讨论 P2 扩围；本 PRD 不预设扩围结论。

（全文完）
