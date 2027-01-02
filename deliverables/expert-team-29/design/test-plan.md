# expert-team-29 测试计划 — P1 两迭代（v0.42.0 / v0.43.0）

> 日期：2027-01-01 ｜ 体例沿 expert-team-28 design/test-plan.md ｜ 测试环境约束：仓库无
> jsdom / @testing-library（vitest 纯 node）——单元测试只做源码级守卫 + 纯函数；运行时
> 行为由 CDP rig 真实鼠标/键盘注入验证（Phase 1 裁定五）。零新增依赖守线不变。

## 1. iter-1 v0.42.0（E01–E30）

### 1.1 壳层收敛（E01–E06）

- E01 `PaletteListBox.tsx` 在场：DialogShell 包裹 + `data-autofocus` 输入框 + 方向键循环
  handler + `palette-results` 容器 + children 插槽；零本地 window 监听；零 Esc 处理。
- E02 CommandPalette / QuickSwitcher 均经 `PaletteListBox` 挂载；两文件零本地
  `onKeyDown` 方向键/Enter 分支（源码守卫：`ArrowDown`/`ArrowUp` 字面量零命中）。
- E03 `PALETTE_RESULT_LIMIT`（50）共享导出单点；两文件零本地 `RESULT_LIMIT` 副本。
- E04 执行序守卫：两文件 `close()` 先于 `run(`/`action.run()`（源码序断言，沿 palette
  execute 先例体例）。
- E05 DialogShell 挂载形态零改：两文件 `id`/`title`/`className`/`onMaskClick` 传参经
  PaletteListBox 透传（源码守卫断言字符串在场）。
- E06 计数钉零变更：overlayOpen 名单 / shortcut-table / commands 动作集 / icon 名单
  grep 计数与 iter-1 起点一致（合同守卫既有断言全绿即证）。

### 1.2 拆面（E07–E12）

- E07 `settings-hook-order-guard.test.ts` 新守卫在场：SettingsDialog 首个早退
  `if (!open || !config)` 之后零 `useXxx(` 调用；早退前 `useCallback` 计数 ≥30。
- E08 SettingsDialog hook 上移后 typecheck 零错 + 既有设置面测试全绿（零行为回归）。
- E09 `viewer-hook-order-guard.test.ts` 零改动全绿（ViewerEditor 拆面零回归锚）。
- E10 ViewerEditor 外移纯件（`isMediaSrc`/`computeViewerSelectionAnchor`/
  `groupRenderUnits` 等无状态件）落 `lib/viewer-*.ts`；主组件早退结构零动；守卫绿。
- E11 拆面子组件（若抽）零 hook：子组件文件 `useXxx(` 零命中（守卫断言）。
- E12 SettingsDialog 文案/错误态/任务锁语义零改（既有文案字符串抽查在场）。

### 1.3 加载态 CR-25（E13–E22）

- E13 `LoadingState.tsx` 在场：三 variant（list/block/spinner）；容器 `role="status"` +
  `aria-busy="true"`；spinner/骨架装饰层 `aria-hidden`；文案 sr-only 通道在场。
- E14 五站点接入守卫：ItemList（list 骨架）/ ViewerEditor（block 骨架）/ QueryBlock
  （spinner）/ ReviewView（list 骨架）/ AiPanel（保持轻文本 + 容器 aria-busy）——
  各文件 LoadingState 或 aria-busy 字面量在场（源码守卫）。
- E15 文案逐字零改：「加载中…」「正在初始化…」「正在检索…」「正在加载队列…」
  「正在思考…」字符串在对应站点源码在场。
- E16 loading ≠ empty 红线：五站点加载分支零 EmptyState 渲染（源码序/条件守卫）。
- E17 骨架行数钉：ItemList 骨架 4 行、ReviewView 3 行（常量或 props 字面量守卫）。
- E18 reduced-motion：全局 `@media (prefers-reduced-motion: reduce)` 归零段在场且
  新动效类名落入其作用域（`* { animation: none }` 通配覆盖即证，零逐组件规则）。
- E19 spinner/骨架零图片资源：LoadingState 零 `url(`/零 `<img`（源码守卫）。
- E20 加载结束零残留：LoadingState 无 `aria-busy="false"` 残留态分支（卸载即净）。

### 1.4 QuickSwitcher 空态 CR-24（E21–E24）

- E21 裸 div 退役：QuickSwitcher 零 `palette-empty-hint` 字面量；EmptyState 接入
  （`EmptyState` import + 调用在场）。
- E22 两分支守卫：无匹配分支（query 非空 + entries 空）文案「无匹配的笔记」+
  「可输入笔记标题任意字符」；空库分支（query 空 + notes 空）「暂无笔记」+
  「新建一条笔记开始记录」+「新建笔记」CTA（run(createBlankNote) 先例）。
- E23 图标通道：`<Icon name="search" size="lg" />`（与 CommandPalette 同形守卫）。
- E24 `.palette-empty` 槽位类保留（EmptyState className 传参）；`.palette-empty-hint`
  孤儿规则登记（CSS 保留不删，append-only）。

### 1.5 守线（E25–E30）

- E25 测试基线 ≥2533 只增不减；typecheck 零错。
- E26 零新增 npm 依赖（package.json dependencies 零增）。
- E27 CSS 注释平衡：iter-1 分区恰一对开闭标记（442 → 442+2N）；EOF 顺序守卫
  （comment-balance.test 追加 iter-1 分区在 iter-2 v0.41.0 分区之后）。
- E28 tokens.test：`--skeleton-bg`/`--skeleton-shimmer` 入必备名单且 hex 仅 token 分区；
  暗色覆盖分区同步登记。
- E29 版本钉同轮同步：brand-legal-guards 0.41.0→0.42.0。
- E30 rig 9225 走查（焦点回归面）：两浮层打开/方向键循环/Enter 执行/Esc 关闭/空态
  渲染序列探针全绿（沿 et-28 rig-focus-probe 体例，隔离 user-data-dir）。

## 2. iter-2 v0.43.0（E31–E45）

### 2.1 纯函数核（E31–E33）

- E31 `split-drag.test.ts` 在场：`ratioFromPointerX`（rectWidth ≤0/非有限回落 0.5；
  正常换算 (clientX-rectLeft)/rectWidth 零 clamp——clamp 归 setSplit 纯核）+
  `stepRatio`（非有限回落 0.5；delta 叠加）。
- E32 边界用例：rectLeft/rectWidth 任意组合下输出有限数；负 delta 合法。
- E33 `setSplit` 既有 clamp [0.2,0.8] / 非有限回落 0.5 守卫零回归（tab-state 既有
  测试全绿 + 新用例「拖拽层不自写 clamp」源码守卫：SplitDivider 零
  `SPLIT_RATIO_MIN`/`SPLIT_RATIO_MAX` import）。

### 2.2 把手组件与布局（E34–E39）

- E34 `SplitDivider.tsx` 在场：`role="separator"` + `aria-orientation="vertical"` +
  `aria-valuemin=20`/`aria-valuemax=80`/`aria-valuenow`（百分比整数）+ `tabIndex={0}` +
  `aria-label="分屏比例"`。
- E35 Pointer capture 链：`onPointerDown` preventDefault + setPointerCapture；
  `pointermove` 只写 `setSplitInSession`（零 prefs 写）；`pointerup`/`pointercancel`
  一次性 `setSplitEnabled`（源码守卫：调用点与顺序）。
- E36 键盘微调：Arrow ±0.02 / Shift ±0.10 / Home→0.2 / End→0.8；`preventDefault`；
  每次按键 `setSplitEnabled` 单写（源码守卫步长字面量）。
- E37 `--split-ratio` CSS 变量驱动：App 写 `style={{ '--split-ratio': split.ratio }}`；
  EOF 分区 `.viewer-panes > .viewer:first-child { flex: 0 0 calc(var(--split-ratio, 0.5) * 100%) }`；
  `data-split-ratio` 披露属性保留。
- E38 窄窗守卫：SplitDivider 消费 `useNarrowTier()`；`list-narrow`/`drawer` 档把手
  不可见且不可交互（JS 守卫 + CSS 隐藏双保险）；宽档恢复。
- E39 is-dragging 态：拖拽中容器加类；pane overflow hidden + user-select none +
  touch-action none（CSS 布局类属性；零颜色/字号/间距覆写——E41/E42 纪律）。

### 2.3 持久化与退化（E40–E42）

- E40 pointercancel 回滚：回滚到拖拽前 ratio 并落盘回滚值（源码守卫：startRatio
  记录 + cancel 分支 setSplitEnabled）。
- E41 启动镜像同步零改：App 挂载 effect `setSplitInSession(getViewState().split)`
  既有行零动；零新增 prefs 键 / PREFS_VERSION 零 bump。
- E42 分屏关闭/零标签退化零回归：`split.enabled === false || tabs.length === 0` 单
  pane 条件零改；paneBNoteId null → PaneBPicker 分栏零改。

### 2.4 守线与 rig（E43–E45）

- E43 测试基线 ≥ iter-1 终态只增不减；typecheck 零错；零新增依赖；CSS 注释平衡
  （iter-2 分区恰一对标记，接 iter-1 分区之后）。
- E44 breakpoints.test E41/E42 扫描作用域扩展至新分区（`@media (pointer: coarse)`
  块只许布局类属性）；既有三档断点块零回归。
- E45 rig 9227 拖拽走查（预检 netstat 9227 空闲 + 独立 user-data-dir）：
  ① 1400 档拖拽把手 → pane 宽度实时变化 + data-split-ratio 同步；② 越界拖拽 →
  clamp 至 20%/80%；③ pointerup 后刷新 → ratio 恢复；④ 把手聚焦方向键微调 +
  Home/End；⑤ pointercancel 回滚；⑥ 960 档把手隐藏单 pane；⑦ 放宽恢复双 pane。
  另跑 rig 9226 窄窗对照（既有 24 条断言零回归）。

## 3. 计数钉表

| 面 | iter-1 | iter-2 |
|---|---|---|
| overlayOpen 名单（25 项） | 零变更（PaletteListBox/LoadingState 非 overlay） | 零变更 |
| shortcut-table | 零变更（把手按键为本地键，非全局快捷键） | 零变更 |
| palette 动作 / icon 名单 | 零变更（search 图标复用；spinner 纯 CSS） | 零变更 |
| 版本钉 | 0.41.0→0.42.0 同轮 | 0.42.0→0.43.0 同轮 |
| prefs / PREFS_VERSION | 零变更 | 零变更（split 子键既有） |
| 测试基线 | ≥2533 只增 | ≥ iter-1 终态只增 |

## 4. tokens 守门（T1–T4）

- T1 `--skeleton-bg` / `--skeleton-shimmer` 入 tokens.test 必备名单；hex 仅 token 分区。
- T2 暗色覆盖分区同步登记两枚新 token（dark 值）。
- T3 零新增 `--duration-slow`（骨架扫光 1.2s 结构性豁免登记；spinner 用 `--duration-base`）。
- T4 `z-index` 豁免清单（46/47/48）零新增（把手 z-index auto）。

## 5. rig 端口表

| rig | 端口 | 用途 | 预检 |
|---|---|---|---|
| 焦点回归 | 9225 | iter-1 两浮层键盘/焦点/空态序列 | 隔离 user-data-dir；沿 et-28 探针体例 |
| 窄窗对照 | 9226 | iter-2 既有 24 条断言零回归 | 同上 |
| 拖拽走查 | 9227 | iter-2 拖拽/键盘/回滚/窄窗守卫 7 断言 | netstat 实测空闲（K5：历史登记均已收尾） |

进程清理纪律：rig 自启 Electron 用独立 PID 树 taskkill，残留 electron.exe 行数 = 0 才算闭合（沿 et-28 体例）。
