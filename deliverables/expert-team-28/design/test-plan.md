# expert-team-28 测试计划 — iter-1 v0.40.0 / iter-2 v0.41.0（tests-first 红相位）

> 角色：S2 视觉设计师（设计与测试计划同轮交付）。日期：2027-01-01。基线：v0.39.1，
> `npm test`（vitest run）2481 绿，154 个测试文件。
> 配套设计：`deliverables/expert-team-28/design/DESIGN.md`（施工口径）。
> 红相位纪律：下列 EARS 条目**先写测试再写实现**；新测试在实现前必须为红
> （断言指向尚未存在的 DialogShell / ErrorNotice / 断点块 / `useNarrowTier`），
> 实现完成后转绿；基线 2481 只增不减，删除/弱化既有断言须编排者放行。
> EARS 记法：`E<n>` 编号 + `当…时，系统应…`（WHEN）/ `在…条件下，系统应…`（STATE）/
> `若…，则…`（EVENT）/ `系统应始终…`（UBIQUITous）。每条标注落点文件与断言要点；
> 落点文件不存在时先建空骨架（`it.skip` 占位转红时去掉 skip——不用 skip 掩盖红）。

## 0. 红相位总序

| 阶段 | 内容 | 出口门禁 |
|---|---|---|
| P0 | §1–§2 全部 EARS 测试骨架落盘，`npm test` 预期红（新测试未通过） | 红相位清单登记于 DECISION-LOG |
| P1 | iter-1 实现（DialogShell M1→M4、ErrorNotice、CR-28 分支） | §1 全绿 + §3 钉同步 + tokens.test 全绿 |
| P2 | iter-2 实现（断点分区、useNarrowTier、顶栏 CSS 迁移、抽屉/覆盖层、Bulk 流式） | §2 全绿 + §4 全绿 |
| P3 | rig 走查（§5） | CDP 三端口走查记录齐全，截图限制如实披露 |

---

## 1. iter-1 EARS（焦点 / DialogShell / 错误面 / badge）

落点约定：焦点与壳层静态守卫统一落 `src/renderer/components/__tests__/dialog-shell.test.ts`
（新文件，node 环境源码级断言，仿 `tokens.test.ts` / `icon-governance.test.ts` 惯例）；
运行时焦点行为落 `src/renderer/components/__tests__/dialog-focus.test.tsx`（jsdom，
`@testing-library` 已有依赖则复用、否则用原生 DOM API 手写——**零新增依赖**）；
错误面落 `src/renderer/components/__tests__/error-notice.test.ts`；
badge 对比度落 `src/renderer/styles/__tests__/contrast.test.ts`。

### 1.1 焦点时序与陷阱（DESIGN §2）

- **E1**（WHEN）当对话框打开时，系统应先记录 `document.activeElement` 为触发元素，
  再在下一帧聚焦初始目标；断言：`dialog-focus.test.tsx` 中打开 ConfirmDialog 后，
  `activeElement` 为取消按钮（非确认按钮）。
- **E2**（STATE）在危险确认类对话框（ConfirmDialog / RenameConfirmDialog /
  MergeConfirmDialog / AiReplaceConfirmDialog / UnsavedChangesDialog）打开时，
  系统应始终默认聚焦取消/次要按钮；断言：五文件源码含 `data-danger-confirm`
  标记或 DialogShell 危险类分支，`dialog-shell.test.ts` 逐文件断言无 `autoFocus`
  于确认按钮。
- **E3**（STATE）在输入型对话框（CommandPalette / QuickSwitcher / LinkCollector /
  TemplateDialog / NoteKeyDialog / ClipDialog）打开时，系统应始终聚焦主输入框；
  断言：对应文件含 `data-autofocus` 标记且 DialogShell 初始焦点规则命中输入框。
- **E4**（WHEN）当用户在 dialog 内按 Tab 且焦点在最后一个可聚焦元素时，
  系统应 `preventDefault` 并聚焦第一个可聚焦元素；Shift+Tab 在第一个上同理反向。
  断言：`dialog-focus.test.tsx` 模拟 Tab/Shift+Tab 事件，焦点环绕不断链。
- **E5**（WHEN）当焦点逃逸 dialog 外部时（`focusin` 目标不在 dialog 内），
  系统应立即拉回 dialog 内最近可聚焦元素；断言：程序化 `focus()` 外部元素后
  `activeElement` 回到 dialog 内。
- **E6**（WHEN）当对话框以任一路径关闭（按钮 / 遮罩 / Esc / 程序）时，
  系统应在下一帧将焦点还给 T0 记录的触发元素（仍在文档且可见且未禁用）；
  断言：触发元素被卸载或禁用时不聚焦、不抛错、`activeElement` 留 body。
- **E7**（STATE）当任务锁型对话框（BackupDialog / ImportDialog / TagManageDialog /
  ExportDialog）处于 `running` 时，系统应始终禁止遮罩关闭与 Esc 关闭；
  断言：`running` 时 mask `onClick` 为 undefined、Esc 经 closeTopLayer no-op。
- **E8**（STATE）在所有 22 个 modal-mask 文件中，系统应始终零 `window.addEventListener('keydown')`
  针对 Esc 的自建监听；断言：`dialog-shell.test.ts` grep 22 文件，Esc 唯一入口为
  `App.tsx` + `shortcut-table.ts`（`closeTopLayer`）。
- **E9**（STATE）在迁移完成后，系统应始终零 `autoFocus` 属性残留于 22 个 modal-mask
  文件；断言：`dialog-shell.test.ts` grep 22 文件 `autoFocus` 命中数为 0（输入型改
  `data-autofocus` 标记）。

### 1.2 DialogShell 语义（DESIGN §3）

- **E10**（STATE）在所有 22 个 modal-mask 文件迁移完成后，系统应始终为每个
  dialog 根渲染 `role="dialog"` 与 `aria-modal="true"`；断言：`dialog-shell.test.ts`
  逐文件断言 DialogShell 包裹或等价属性存在（ErrorBoundary 豁免，见 E14）。
- **E11**（STATE）在对话框有标题时，系统应始终以 `aria-label` 或 `aria-labelledby`
  指向 `.modal-title` 节点标识对话框；无标题时应始终有 `aria-label`；断言：逐文件
  静态断言其一存在。
- **E12**（STATE）在 dialog 根上，系统应始终设置 `tabIndex={-1}` 且
  `onClick` 停止冒泡（不触发遮罩关闭）；断言：`dialog-shell.test.ts` 断言
  DialogShell 源码含这两项。
- **E13**（STATE）在 VideoSaver 双遮罩形态下，系统应始终各包一层 DialogShell
  且互不干扰（解析态/任务态独立陷阱）；断言：`video-saver-v030.test.ts` 增补
  双壳层断言。
- **E14**（STATE）在 ErrorBoundary 兜底面，系统应始终保留 `role="alert"` 且
  挂载后聚焦「重新加载界面」按钮，不做 Tab 陷阱；断言：`error-notice.test.ts`
  增补 ErrorBoundary 初始焦点断言。
- **E15**（STATE）在 DialogShell 内部，系统应始终只持有焦点状态，不持有业务状态
  （open/running 由各 dialog 既有信号源管理）；断言：`dialog-shell.test.ts` 断言
  DialogShell props 不含 `open`/`running`（源码级）。

### 1.3 错误面（DESIGN §4）

- **E16**（WHEN）当关键操作失败（保存/备份/同步/导入导出/批量）时，系统应显示
  ErrorNotice（`role="alert"`），且不自动消失；断言：`error-notice.test.ts` 断言
  ErrorNotice 渲染含标题、详情折叠区、关闭按钮，且无自动清除定时器。
- **E17**（WHEN）当 ErrorNotice 出现且操作可安全重入时，系统应提供「重试」按钮；
  破坏性操作（删除/清空）时系统应不提供重试；断言：retry 存在性与操作类型绑定。
- **E18**（STATE）在 ErrorNotice 中，系统应始终把原始 `err.message` 只放详情折叠区，
  不进标题与状态栏；断言：标题为 `lib/error-map.ts` 映射中文，未知错误标题为
  「操作失败」。
- **E19**（STATE）在 ErrorNotice 出现时，系统应始终保留 ErrorBoundary 的捕获与
  `kb.reportError` 上报不变；断言：`error-notice.test.ts` 断言 ErrorBoundary
  源码仍含 `componentDidCatch` 与 `reportError`。
- **E20**（WHEN）当 ErrorNotice 重试失败时，系统应更新详情并保留 ErrorNotice，
  不关闭；断言：重试后 `errorNotice` 切片仍非 null 且详情更新。
- **E21**（STATE）在分流规则上，系统应始终保持 `store.ts` 的 `run()` 单槽
  `statusMessage` 行为不变（5 秒自动清除）；断言：`StatusBar` 既有测试零改动
  且仍绿（回归钉）。

### 1.4 badge 对比度复验（DESIGN §4.3）

- **E22**（STATE）在 light 侧，系统应始终满足 badge-video / badge-lock /
  badge-note / badge-link / badge-music 五对对比度 ≥ 4.5:1（或按裁定豁免断言
  ≥ 4.0 并标注豁免）；断言：`contrast.test.ts` 按 WCAG 2.1 相对亮度公式从 token
  分区 hex 字面量实算，video light 期望 4.45、lock light 期望 4.15。
- **E23**（STATE）在 dark 侧，系统应始终满足五对对比度 ≥ 4.5:1；断言：
  video dark 期望 8.79、lock dark 期望 5.54。
- **E24**（WHEN）当用户裁定修复 light 两枚时，系统应只改 light 侧
  `--badge-video-fg` 与新增 `--badge-lock-fg`，dark 侧 token 零改动；断言：
  `contrast.test.ts` 修复后五对全 ≥ 4.5 且 dark 侧期望值不变。

---

## 2. iter-2 EARS（断点 / BulkActionBar / 折叠 / 去重 / DEF-1）

落点：`src/renderer/lib/__tests__/breakpoints.test.ts`（新文件，`tierForWidth` 纯函数
边界断言 + CSS 断点集合与 `lib/breakpoints.ts` 同源交叉守卫）；`src/renderer/hooks/__tests__/narrow-tier.test.ts`
（`useNarrowTier` 源码级守卫：App 接入、零 `TOPBAR_NARROW_WIDTH` 残留；仓库无
jsdom，运行时 resize 行为留 rig 9226 走查）；`src/renderer/styles/__tests__/comment-balance.test.ts`（DEF-1）。

> **2027-01-01 iter-2 启动修订（DECISION-LOG Phase 1 裁定）**：原 DESIGN §5 的
> 1200/960/768 四档（D0–D3）与主窗 `minWidth: 960` 冲突（≤768 不可达），作废。
> 本节 E25–E33/E35/E36 改为三档可达阈值：`>1280` 全宽 / `1100 < w ≤ 1280`
> 阅读 compact / `960 < w ≤ 1100` 列表 280 + bulk 流式 / `w ≤ 960` 侧栏抽屉 +
> 分屏单 pane；820 档否决、`minWidth 960 × minHeight 600` 保持。原 D3 列表列
> 折叠/覆盖层（`data-list-open`）与 768 状态栏精简不再立项；`useNarrowTier`
> 四档判定改为三阈值四 tier（full/compact/list-narrow/drawer）。

### 2.1 断点表（DESIGN §5）

- **E25**（STATE）在 `w ≤ 1280px` 时，系统应始终将阅读列收至 compact 680px
  （`--layout-reader-width-compact`），列表列维持 340px；断言：
  `breakpoints.test.ts` 断言 `@media (max-width: 1280px)` 块内 `.viewer` 子列
  用 compact token，且该块不覆写 `.list-column` / `.item-list` 宽度。
- **E26**（STATE）在 `960px < w ≤ 1100px` 时，系统应始终将列表列收至 280px
  （`--layout-list-width-compact`），且 `.bulk-bar` 同步流式覆写；断言：
  `breakpoints.test.ts` 断言 `@media (max-width: 1100px)` 块内 `.list-column`
  与 `.item-list` 用 compact token。
- **E27**（STATE）在 `w ≤ 960px` 时，系统应始终将侧栏转为抽屉
  （`transform: translateX(-100%)`，`data-sidebar-open="true"` 时展开）；断言：
  CSS 块内 `.sidebar` fixed 定位 + `.sidebar-scrim` 存在；App 渲染
  `data-sidebar-open` 且顶栏抽屉钮仅在该档可见（`narrow-tier.test.ts`）。
- **E28**（STATE）在 `w ≤ 1100px` 时，系统应始终隐藏状态栏路径位
  （`.status-path`），保留消息位与 MCP 位；断言：CSS 块内 `.status-path`
  隐藏规则（`w ≤ 960px` 经级联继承生效）。
- **E29**（STATE）在 `w ≤ 1100px` 时，系统应始终自动退化分屏为单 pane
  （隐藏第二窗格与 `.split-divider`），`split.enabled` 状态保留，宽档恢复；
  `w ≤ 960px` 同档单 pane（无新增阈值）；断言：CSS 块内第二窗格与 divider
  隐藏规则；App 零 `split.enabled` 写入（grep 守卫，状态零丢失）。
- **E30**（STATE）在抽屉档，系统应始终不持久化 `data-sidebar-open`（刷新
  复位默认收起）；三档方案无 `data-list-open` 列表折叠面；断言：`App.tsx`
  源码零 `prefsSet*` / `localStorage` 调用针对抽屉开合态（grep 守卫）。

### 2.2 BulkActionBar 流式化（DESIGN §6.1）

- **E31**（STATE）在 `w > 1100px`，系统应始终保持 `.bulk-bar` absolute 锚定
  （`left: var(--layout-sidebar-width)`、`width: var(--layout-list-width)`）；
  断言：tokens.test ⑤ 作用域限定基础块（见 §4）。
- **E32**（STATE）在 `w ≤ 1100px`，系统应始终将 `.bulk-bar` 改为 fixed 居中流式
  （`left: var(--space-3xl); right: var(--space-3xl); width: auto; max-width: 560px`）；
  断言：`@media (max-width: 1100px)` 块内 `.bulk-bar` 规则。
- **E33**（STATE）在 `w ≤ 960px`，系统应始终保持 `.bulk-bar` 流式居中且位于
  抽屉层之下（`z-index` 低于 `.sidebar` 抽屉与 `.sidebar-scrim`），批量入口不
  依赖隐藏列表；断言：`@media (max-width: 960px)` 块内 `.bulk-bar` 无
  `display: none` 且层级规则；`breakpoints.test.ts` 断言。

### 2.3 CSS/JS 去重（DESIGN §6.3）

- **E34**（STATE）在 iter-2 完成后，系统应始终零 `TOPBAR_NARROW_WIDTH` 常量；
  顶栏 4 钮收起应始终由 `useNarrowTier()` 的 `drawer` 档（`w ≤ 960`）JS 决策
  驱动（CSS 不新增顶栏按钮隐藏选择器）；断言：`App.tsx` grep 零命中
  `TOPBAR_NARROW_WIDTH`，且 App 消费 `useNarrowTier`（`narrow-tier.test.ts`）。
- **E35**（STATE）在断点阈值上，系统应始终以 `lib/breakpoints.ts` 的
  `BREAKPOINTS`（readingCompact 1280 / listNarrow 1100 / drawer 960）为唯一源；
  CSS `@media (max-width: Npx)` 的 N 集合应始终等于 `BREAKPOINTS` 值集合；
  断言：`breakpoints.test.ts` 交叉 grep CSS 与 TS。
- **E36**（STATE）在 `useNarrowTier()` 中，系统应始终只供 JS 决策面消费
  （顶栏 4 钮、抽屉钮显隐、hint），纯布局一律 CSS；断言：`narrow-tier.test.ts`
  断言 `tierForWidth` 四 tier 边界（1281/1280/1101/1100/961/960/959 各一例）。
- **E37**（STATE）在首次进入 `drawer` 档时，系统应始终一次性轻提示
  （`TOPBAR_NARROW_HINT` 语义保留），由 `useNarrowTier()` 的 tier 变化触发；
  断言：`App.tsx` 保留 `topbarNarrowHintShown` ref 一次性守卫。

### 2.4 append-only 与 DEF-1（DESIGN §7）

- **E38**（STATE）在 `global.css` EOF，系统应始终只追加 iter-1 / iter-2 两个分区，
  分区顺序固定（iter-1 DialogShell/ErrorNotice 在前，iter-2 断点在后）；断言：
  `comment-balance.test.ts` 断言分区头注顺序与唯一性。
- **E39**（STATE）在每个新增 CSS 分区内，系统应始终恰一对 `/*` `*/` 且全局
  `/*` 与 `*/` 计数平衡；断言：`comment-balance.test.ts` 全文计数 `/*` == `*/`。
- **E40**（STATE）在所有注释文本中，系统应始终零未转义闭合序列（注释内不出现
  `*/` 字面组合）；断言：`comment-balance.test.ts` 逐注释体扫描 `*/` 命中数
  仅等于注释自身的闭合（即注释体内部零 `*/`）。
- **E41**（STATE）在断点块内，系统应始终只覆写布局类属性（`width` / `display` /
  `flex` / `left` / `max-width` / `position` / `transform`），禁覆写颜色、字号、
  间距刻度；断言：`breakpoints.test.ts` 扫描断点块内 `color` / `font-size` /
  `padding` / `margin` / `gap` 声明命中数为 0。
- **E42**（STATE）在断点块内，系统应始终零裸 hex / rgba / 标准间距刻度；
  断言：`breakpoints.test.ts` 断言（与 tokens.test ①④ 同口径，作用域限断点块）。

---

## 3. 计数钉同步表（iter-1 / iter-2 触碰面）

| 钉面 | 现状基数 | iter-1 | iter-2 | 同步动作 |
|---|---|---|---|---|
| overlay 挂载（App.tsx） | 25 项 | ErrorNotice 挂载 +1 → 26 项 | 零增减 | `overlayOpen` 名单是否纳入 ErrorNotice：**不纳入**（ErrorNotice 非 Esc 层，DESIGN §4.2）；但 App 挂载计数守卫须同步 25→26 并标注豁免 |
| ShortcutDef | 9 条 | 零增减 | 零增减 | `shortcuts.test.ts` 零改动回归绿 |
| palette 动作（commands.ts） | 44 枚 | 零增减 | 零增减 | commands 计数守卫零改动回归绿 |
| icon 名表 | 现有 | 零增减 | 汉堡钮/列表钮复用现有 icon | `icon-governance.test.ts` 零改动回归绿；若新增 icon 名则同步计数钉 |
| modal-mask 文件 | 22 文件 / 23 DOM 点 | 22 文件全迁 DialogShell | 零增减 | `dialog-shell.test.ts` 钉 22 文件清单（K4 口径） |
| `overlayOpen` 名单 | 25 项 | 零增减 | 零增减 | `closeTopLayer` 层序零改动（E8 守卫） |

**同步纪律**：任一钉面基数变化须同轮 grep 全仓计数并同步守卫（DECISION-LOG
Phase 0 计数钉同步纪律）；本轮预期唯一基数变化是 App 挂载 25→26（ErrorNotice）。

---

## 4. tokens.test 扩展（iter-1 / iter-2 同步修订）

- **T1** 断言⑤（列宽三处同源）：保持基础块首匹配口径（断点块置于 EOF，
  首匹配即基础块）；断点块内 `.list-column` / `.item-list` 用
  `--layout-list-width-compact` 由 `breakpoints.test.ts` 断言。
- **T2** 断言②（必备 token 名单）：iter-2 追加 `--layout-list-width-compact`
  （布局族，暗色豁免同结构类先例）；`--badge-lock-fg` 已在 iter-1 追加并入
  `COLOR_TOKENS`，iter-2 零改。
- **T3** 新增断言：CSS `@media (max-width: Npx)` 的 N 集合 = `BREAKPOINTS`
  值集合（与 E35 同源，落 `breakpoints.test.ts`，tokens.test 只保留 ①–⑥ 原体）。
- **T4** 断言⑥（豁免清单）：iter-2 追加 `z-index: 46`（流式 bulk-bar）、
  `z-index: 47`（scrim）、`z-index: 48`（侧栏抽屉），钉死防过度 token 化。

---

## 5. rig 走查清单（CDP 隔离端口 9225 / 9226 / 9227）

走查环境：Electron dev 实例，`--remote-debugging-port=9225`（iter-1 焦点主线）、
`9226`（iter-2 窄窗）、`9227`（回归对照）；每端口独立 user-data-dir，避免
状态污染；真实键盘事件经 CDP `Input.dispatchKeyEvent` 注入（非合成 `.click()`）。

### 5.1 iter-1 焦点走查（端口 9225）

- [ ] 打开 ConfirmDialog：焦点落在取消按钮（E1/E2）；Tab 循环不断链（E4）；
  Shift+Tab 反向环绕；Esc 关闭后焦点回到触发按钮（E6）。
- [ ] 打开 CommandPalette：焦点在输入框（E3）；Tab 在输入框与列表间不逃逸
  （E5 兜底）；Esc 关闭回触发钮。
- [ ] 打开 ClipDialog：焦点在 URL 输入（data-autofocus 声明）；遮罩点击关闭
  后回焦触发元素。
- [ ] 触发 ConfirmDialog 之上再开第二层：栈顶独占陷阱，下层不抢焦点
  （DESIGN §2.3 嵌套口径）。
- [ ] BackupDialog 运行中：遮罩点击与 Esc 均 no-op（E7）；运行结束可关闭。
- [ ] ErrorNotice：触发保存失败 → L2 面出现、标题中文、详情折叠、重试可用；
  破坏性操作失败 → 无重试（E17/E18）；ErrorBoundary 兜底仍可点「重新加载」
  （E14/E19）。

### 5.2 iter-2 窄窗走查（端口 9226）

- [ ] 窗口宽 1280px：阅读列 compact 680px、列表列仍 340px、侧栏仍 200px。
- [ ] 窗口宽 1100px：列表列 280px、BulkActionBar 居中流式、状态栏路径位
  隐藏、分屏退化单 pane。
- [ ] 窗口宽 960px（最小窗宽）：侧栏抽屉默认隐藏、汉堡钮唤出、scrim 点击
  关闭；顶栏 4 钮收起；bulk-bar 仍流式居中；分屏单 pane。
- [ ] 宽 960 → 1100 → 1281 连续 resize：`data-sidebar-open` 残留值在宽档
  无副作用；刷新后抽屉复位收起（E30）；分屏宽档恢复双 pane。
- [ ] 首次进入 drawer 档轻提示只出现一次（E37）。

### 5.3 截图能力限制（如实披露，沿用历史五坑之一）

- CDP 截图只能截当前窗口可见区域：抽屉/覆盖层在 `transform` 动画中截图
  可能截到中间态；**焦点环（`:focus-visible`）在 headless/合成事件下
  不保证触发**——焦点走查以 `document.activeElement` 断言为准，截图仅作
  布局形态佐证，不得以截图有无焦点环判定焦点行为通过。
- 窄窗 resize 走查须用真实窗口尺寸（CDP `Emulation.setDeviceMetricsOverride`
  仅改渲染视口，不改 Electron 窗口宽，`window.innerWidth` 与媒体查询以
  视口为准——两路结果须分别记录，不得混报）。
- 截图证据只用于布局形态复核；焦点陷阱与回焦的判定证据是 CDP 注入真实
  键盘事件后的 `activeElement` 序列日志。

### 5.4 回归对照（端口 9227）

- [ ] 宽窗（>1280px）三栏全开、BulkActionBar 锚定列表列、顶栏全钮——
  与 iter-1/iter-2 改造前行为逐项对照无回退。
- [ ] `npm test` 全绿（iter-1 基线 157 文件 / 2512 例只增）。

---

## 6. 门禁汇总

| 门禁 | iter-1 | iter-2 |
|---|---|---|
| EARS 红→绿 | §1 E1–E24 全绿 | §2 E25–E42 全绿 |
| 计数钉 | App 挂载 25→26 同步，其余零增减 | 零增减 |
| tokens.test | T2（CR-28 分支时）+ 全绿 | T1/T3/T4 + 全绿 |
| DEF-1 | E38–E40 | E38–E40 |
| rig | §5.1 全勾 | §5.2 全勾 + §5.4 对照 |
| 守线 | 零新依赖、append-only、2481 只增 | 同左 |

未决：ErrorNotice L2 触发点清单由 S1 PRD 在 iter-1 施工轮前定稿（DESIGN §9）；
本计划 E16/E17 的触发面断言以 PRD 定稿清单为准。
