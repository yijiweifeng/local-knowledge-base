# expert-team-29 设计文档 — P1 两迭代（iter-1 v0.42.0 壳层收敛 + 加载态 + 空态 / iter-2 v0.43.0 分屏把手拖拽）

> 角色：视觉设计师（「颜好看」线沿用）。日期：2027-01-01。基线：v0.41.0，`npm test` 160 文件 /
> 2533 用例全绿，typecheck 零错误，CSS 注释平衡 442 open / 442 close（`python -I` 实测）。
> 裁定来源：`deliverables/expert-team-29/DECISION-LOG.md`（Phase 0：P1 两迭代，P2 冻结；
> et-28 Phase 1 裁定不推翻；CR-10/11/17/28 已在 et-28 闭合）；
> 需求来源：`deliverables/expert-team-26/improvement-list.md` 的 CR-24（QuickSwitcher 空态补接）、
> CR-25（加载态骨架/spinner）、CR-30（分屏把手拖拽）+ 壳层收敛议题（CommandPalette /
> QuickSwitcher 单壳化、ViewerEditor / SettingsDialog 拆面）。
> 体例参照：`deliverables/expert-team-28/design/DESIGN.md`（施工级细化）与同轮 `test-plan.md`
> （E 编号验收 + 计数钉表 + rig 端口表）。
> 本文档只读盘点后撰写，未修改任何 `src/` 源码、未做 git 提交/推送。实施时一切落码以本文
> 为施工口径；与现状冲突处见 §0.2 事实勘误表，实施前必须先处理勘误而非按旧账施工。

## 0. 守线总表与事实勘误

### 0.1 守线总表（两迭代共同红线）

| 红线 | 口径 | 违反即停 |
|---|---|---|
| 零新增 npm 依赖 | 共享列表框、骨架/spinner、拖拽全手写；不引入 skeleton/spinner/pointer-drag 库 | 是 |
| append-only | `global.css` 只在 EOF 追加新分区（当前 EOF 6317 行，iter-2 v0.41.0 分区自 :6223 起）；既有规则与 token 值零改动；token 分区只增不改 | 是 |
| 测试基线只增不减 | 2533 → 只增；删除/弱化既有断言需编排者放行 | 是 |
| DialogShell 焦点时序不变 | T0–T3（et-28 DESIGN §2）零改动；本轮只在壳内复用，不改 `DialogShell.tsx` | 是 |
| 计数钉同步 | 新增/删除 overlay 面、快捷键、palette 动作、icon 名时同轮 grep 全仓计数并同步守卫（brand-legal-guards 版本钉 0.41.0→0.42.0→0.43.0 同轮受控同步） | 是 |
| DEF-1 注释平衡 | 每新增 CSS 分区恰一对开闭标记；注释内禁未转义闭合序列（见 §5.2） | 是 |
| 仅打包不装机 | git 推送与装机留收官用户裁定；`E:\tool\zsk` 保护区零触碰；iter-1 未 IS_PASS 不启动 iter-2 | 是 |
| P2 冻结 | 高对比/forced-colors、tooltip、onboarding、CR-29 图谱键盘遍历、CR-34 列表手动排序、CR-31 大库性能台账不入设计 | 是 |

### 0.2 事实勘误表（与历史账面/任务书不符，实施前先校）

| # | 历史账面说法 | 只读实测（2027-01-01） | 施工口径 |
|---|---|---|---|
| K1 | SettingsDialog hooks 全在早退前（v0.39.1 #310 修复先例 ViewerEditor） | `SettingsDialog.tsx:153` `if (!open \|\| !config) return <></>` **之后**仍有 30 枚 `useCallback`（:169 起至 :484）；组件由 `App.tsx:581` `{settingsOpen && <SettingsDialog />}` 条件挂载掩盖——`open` 恒真，但 `config` 异步到达前首渲染早退、到达后 hook 数骤增，属同类 #310 隐患面 | §1.3 拆面第一步：30 枚 hook 整块上移至早退前 + 新守卫钉（见 E19–E22） |
| K2 | 分屏 ratio 已驱动布局（`data-split-ratio` 披露面） | `App.tsx:560` 仅写 `data-split-ratio={split.ratio}`；CSS 无任何消费该属性的规则；`.viewer`（`global.css:1164`）与 `.pane-b-picker`（:5468）恒 `flex: 1`——两 pane 恒等分，ratio 纯披露 | §4.1 引入 `--split-ratio` 承载，ratio 才驱动布局 |
| K3 | 加载态已有 `aria-busy` / skeleton / spinner 先例 | 全仓 `aria-busy` 零命中；`skeleton`/`spinner` 零命中；`role="progressbar"` 仅 `VideoSaver.tsx:237/412` 两处既有进度面；加载态全为轻文本（ItemList :544「加载中…」、AiPanel :314「正在思考…」、QueryBlock :206「正在检索…」、ViewerEditor :761「正在初始化…」、ReviewView :220「正在加载队列…」） | §2 首次引入骨架/spinner，loading≠empty 纪律保持 |
| K4 | QuickSwitcher 空态已接 EmptyState | `QuickSwitcher.tsx:85-90` 仍为裸 `<div className="palette-empty">` + `.palette-empty-hint` 两行文本；`CommandPalette.tsx:217` 已接 `EmptyState`（`palette-empty` 槽位类） | §3 接入 EmptyState，裸文本退役 |
| K5 | 9227 端口「未占用」需确认 | deliverables 内 9227 仅历史登记：et-21 rig-report（9226/9227）、et-23 iter-3 rig（9227，收尾已释放）、et-28 test-plan §5.4 回归对照预留——全部已收尾，无在跑占用记录 | test-plan §5 预检门禁：启动前 `netstat` 实测 9227 空闲 + 独立 user-data-dir，方可占用 |
| K6 | global.css EOF 分区可直接追加 | 当前 EOF 为 iter-2 v0.41.0 窄窗分区（:6223–6317，`@media (max-width: 960px)` 块收尾）；注释平衡 442=442 | §5.1 分区顺序：iter-1 v0.42.0 分区接在 :6317 之后，iter-2 v0.43.0 分区再接其后 |

---

## 1. iter-1 §A：壳层收敛

### 1.1 CommandPalette / QuickSwitcher 单壳化

现状：两组件各有一份结构同构的实现——`DialogShell` 包裹 + `data-autofocus` 输入框 +
`onKeyDown`（ArrowUp/ArrowDown 循环 + Enter 执行）+ `palette-results` 列表 + 查询变化重置
`activeIndex`（`useEffect([query])`）+ `RESULT_LIMIT = 50` + `TYPE_LABEL` 四型徽标文案。
差异面（**不**合并的部分）：CommandPalette 有分组渲染（动作→视图→笔记 `GROUP_ORDER`）、
空查询默认分区（置顶/最近/常用动作）、动作行（tag 色点、`.kbd` 徽章）、动作执行
（`action.run()` / `selectNote`）；QuickSwitcher 仅笔记平铺行（徽标 + 标题 + 时间）、
Enter 执行 `selectNote`。两者的 `entries` 构建逻辑（fuzzyRank 排序）亦各自保留。

**单壳化裁定**：新增共享列表框组件 `src/renderer/components/PaletteListBox.tsx`，只收敛
「壳 + 输入框 + 键盘导航 + 列表容器 + 空态插槽」这一层，数据构建与行渲染仍归各调用方。

```tsx
interface PaletteListBoxProps {
  /** DialogShell id / title / className 由调用方传入（command-palette / quick-switcher） */
  dialogId: 'command-palette' | 'quick-switcher';
  dialogTitle: string;
  dialogClassName: string;              // 'command-palette' / 'command-palette quick-switcher'
  inputPlaceholder: string;
  query: string;
  onQueryChange: (q: string) => void;
  /** 扁平展示序条目数（键盘导航边界）；0 时方向键/Enter no-op */
  entryCount: number;
  activeIndex: number;
  onActiveIndexChange: (updater: (i: number) => number) => void;
  onExecuteActive: () => void;          // Enter：调用方以 entries[activeIndex] 执行（先关面板再 run 顺序不变）
  onClose: () => void;                  // 遮罩点击关闭（store.set 关闭信号，调用方保留）
  /** 列表体（分组/行渲染）与空态节点由调用方提供 */
  children: ReactNode;
}
```

组件职责边界（施工清单）：

1. `DialogShell` 包裹：`id` / `title` / `className` / `onMaskClick={onClose}` 透传；
   DialogShell 内部 T0–T3 时序、Tab 陷阱、focusin 兜底、关闭回焦**零改动**（本轮不触
   `DialogShell.tsx`）。
2. 输入框：`data-autofocus` + `className="palette-input"` + 受控 `value`；`onKeyDown`
   统一处理 `ArrowDown`（`(i + 1) % entryCount`）、`ArrowUp`（`(i - 1 + entryCount) % entryCount`）、
   `Enter`（`preventDefault` + `onExecuteActive()`）；**不**处理 Esc（继续走全局
   `closeTopLayer` 单一入口，共享约定不变）；`entryCount === 0` 时方向键 no-op。
3. `palette-results` 容器 + `children` 插槽：调用方在插槽内渲染空态（`EmptyState`）
   或分组/行列表；共享层不认识 `PaletteEntry` / `Note` 类型。
4. `RESULT_LIMIT`（50）上移为共享常量 `PALETTE_RESULT_LIMIT`（导出于 `PaletteListBox.tsx`），
   两调用方删除本地副本；`TYPE_LABEL` 不上移（各文件已有同口径副本，属既有先例，
   本轮零触）。
5. `activeIndex` 重置：保留在各调用方（`useEffect(() => setActiveIndex(0), [query])`），
   共享层只收 `activeIndex` / `onActiveIndexChange`——重置语义与查询数据源绑定，
   不属壳层职责。
6. 执行顺序不变：`close()` 先关浮层、`run(() => selectNote(...))` / `action.run()` 后行，
   避免浮层互斥语义纠缠（两文件既有注释口径逐字保留到调用方）。

迁移后两文件形态：CommandPalette 保留 `defaultSections` / `entries` / `renderRow` /
`indexByKey` / `execute`，渲染体改为 `<PaletteListBox ...>{defaultMode ? 分组 : 分组}</PaletteListBox>`；
QuickSwitcher 保留 `entries`（`fuzzyRank` + `slice(0, PALETTE_RESULT_LIMIT)`）与行渲染，
空态改 §3 形态。`dialog-shell.test.ts`（et-28 落点）新增断言：两文件均经 `PaletteListBox`
挂载且零本地 `onKeyDown` 方向键分支（见 E01–E04）。

### 1.2 键盘行为统一表

| 键 | 共享层行为 | 调用方差异 |
|---|---|---|
| ArrowDown / ArrowUp | 循环移动高亮（`% entryCount`），`preventDefault` 防滚动 | 无（两面同构） |
| Enter | `preventDefault` + 执行高亮项 | CommandPalette：`entries[activeIndex]`（动作/笔记二选一）；QuickSwitcher：`entries[activeIndex]`（笔记） |
| Esc | **不处理**（全局 `closeTopLayer`） | 无 |
| Tab / Shift+Tab | DialogShell 陷阱（DOM 序实时重算，首尾环绕） | 无 |
| 输入 | 受控 `onChange` → `setQuery` → 高亮重置 | 无 |

统一后禁止的回归：共享层不得新增 `window` 级监听；不得在 `onKeyDown` 里处理 Esc；
不得把 `data-autofocus` 换成 `autoFocus`（et-28 E9 守卫口径）。

### 1.3 ViewerEditor / SettingsDialog 拆面

#### 1.3.1 ViewerEditor（已守卫，拆面只做呈现层提取）

现状已达标：全部 hook（打字机族 `viewerMainRef`/`twRaf`/`updateTypewriter`/
`scheduleTypewriter` + 2 effects）位于 `if (!ready)`（:759）与 `if (!selected)`（:767）
早退**之前**，`viewer-hook-order-guard.test.ts` 钉死「早退后零 hook」。拆面纪律：

- **hook 块零移动**：拆面时 hook 段整块原样保留在早退前；呈现层（`!ready` 轻文本、
  `!selected` EmptyState、主渲染区）可抽为同文件内纯渲染子组件（`ViewerLoading` /
  `ViewerEmpty` / `ViewerMain`），但子组件**不得**持有 hook——凡需状态/effect 的逻辑
  一律留在父组件 hook 段并以 props 下传。
- 拆面后守卫钉复用：`viewer-hook-order-guard.test.ts` 零改动继续绿（锚点 `if (!ready) {`
  仍在父组件、hook 仍在其前）；若拆出子组件文件，守卫追加断言「子组件文件零 `useXxx(`
  调用」（纯渲染面钉死）。
- 拆面不改变任何行为：`!ready` 轻文本「正在初始化…」、loading≠empty 区分（§2.3）、
  打字机 rAF 节流、命中预览一次性提示全部原样。

#### 1.3.2 SettingsDialog（先修 hook 序，再拆面）

现状（K1）：`if (!open || !config)` 早退在 :153，30 枚 `useCallback`（`applyPatch`、
`changeLayout`、`commitBackup`、`testConnection` 等）在早退之后。条件挂载掩盖了风险，
但 `config` 异步到达的渲染切换仍会触发 hook 数变化。拆面顺序**必须**：

1. **hook 整块上移**：将 :169 起全部 30 枚 `useCallback` 及 `show` / `sectionVisible` /
   `searchEmpty` 等纯派生计算整块上移至早退之前，与既有 `useState`/`useEffect`/
   `useMemo`（:42–146）同段。回调体内对 `config` 的访问改 `config?.` 空安全访问
   （`config` 为 null 时回调 no-op；既有 `useEffect` :92 已有 `if (!open || !config) return`
   先例同构）。
2. **新守卫钉**：新增 `src/renderer/components/__tests__/settings-hook-order-guard.test.ts`，
   复用 `viewer-hook-order-guard.test.ts` 体例（源码级 `readFile` + 正则扫 `useXxx(`）：
   断言首个早退 `if (!open || !config) {` 在场且其后零 hook 调用；并断言早退前
   `useCallback` 计数 ≥ 30（防上移漏件）。命名/注释明确登记 K1 根因。
3. **拆面**：hook 上移后，按分区抽呈现子组件（`SettingsSection` 族：MCP / 思源 / AI /
   备份 / 显示），父组件保留全部状态与回调，子组件纯 props 渲染（零 hook）；`SETTINGS_ROWS`
   / `filterSettingsRows` 逻辑零改动。拆面后守卫钉追加「子组件文件零 `useXxx(`」断言。
4. `DialogShell` 包裹与 `data-autofocus` 语义不变；`close` 回调（:148，早退前）保留。

### 1.4 非目标登记（先例维持，iter-1 不接入）

| 组件 | 现状 | 本轮口径 |
|---|---|---|
| `ImageLightbox`（`lightbox-mask`） | 非 modal-mask 家族，有自身关闭/焦点先例 | 不接入 DialogShell / PaletteListBox |
| `SiyuanSyncPanel`（右侧抽屉，非模态） | 非模态抽屉语义 | 不接入 |
| `OverflowMenu`（fixed 下拉纯展示） | 有关闭回「更多」钮先例 | 不接入 |
| `QuickCaptureOverlay` | 非模态，不入 `overlayOpen` | 仅保留既有初始焦点，不做陷阱（et-28 §2.5 先例） |

---

## 2. iter-1 §B：加载态规范（CR-25）

### 2.1 形态规范

现状零 skeleton/spinner（K3），加载态全为轻文本。CR-25 目标：长耗时异步面补骨架屏/
spinner 视觉，短时操作沿用轻文本，loading≠empty 语义区分**不破坏**。

新增共享组件 `src/renderer/components/LoadingState.tsx`（零新依赖，手写）：

```tsx
interface LoadingStateProps {
  /** 骨架行数（列表类，默认 3）；阅读区用单块 variant */
  variant?: 'list' | 'block' | 'spinner';
  /** 轻文本文案（sr-only + 可视保留口径见 §2.2） */
  label: string;                  // 如「加载中…」「正在检索…」
  className?: string;             // 布局槽位兼容（list-empty / viewer-empty / query-block-loading）
}
```

- `variant="list"`：`role="status"` 容器 + `aria-busy="true"` + N 条 `.skeleton-row`
  骨架行（高度/圆角走 token，见 §2.4）+ `aria-hidden` 装饰层；文案以 sr-only 形式
  保留（`aria-live="polite"` 播报一次，不重复刷屏）。
- `variant="block"`：阅读区单块骨架（标题条 + 正文条 ×3），同上 aria 口径。
- `variant="spinner"`：`border` 圆环（`border-top` 用 `--accent`，其余 `--border`），
  `aria-hidden` 装饰 + sr-only 文案；**不**用 emoji/字符形。
- 容器统一 `aria-busy="true"`；加载完成时组件卸载（不做 `aria-busy="false"` 残留态）。
- 文案口径：保留既有定稿文案逐字（「加载中…」「正在初始化…」「正在检索…」），
  不新增同义文案；`label` 只作无障碍播报与短时轻文本回退。

### 2.2 loading≠empty 区分（硬纪律）

- 加载态**永不**渲染 `EmptyState`；空态**永不**渲染骨架/spinner。两态组件互斥
  （`EmptyState.tsx:13` 头注先例延续）。
- 轻文本与骨架的切换不改变语义：骨架出现时文案仍以 sr-only 形式存在，视觉上以
  骨架占位防布局跳动；加载结束直接渲染内容或空态，无中间态。
- 短时操作（< 一次渲染周期量级的同步/派生，如按钮 busy、保存确认）**禁用**骨架与
  spinner，沿用轻文本或按钮禁用态——视觉噪音大于收益。

### 2.3 适用面清单（iter-1 接入）

| 面 | 现状 | iter-1 形态 |
|---|---|---|
| `ItemList`（:544「加载中…」） | 轻文本 | `variant="list"` 骨架（notes 首拉阶段）；加载完成零跳动 |
| `ViewerEditor`（:761「正在初始化…」） | 轻文本 | `variant="block"` 骨架（`!ready` 分支）；`!selected` 空态不变 |
| `QueryBlock`（:206「正在检索…」） | 轻文本 | `variant="spinner"`（路 A 异步；路 B 同步直出恒 false，不渲染） |
| `ReviewView`（:220「正在加载队列…」） | 轻文本 | `variant="list"` 骨架（idle + fetching 判别面不变） |
| `AiPanel`（:314「正在思考…」） | 轻文本 | **保持轻文本**：流式首 chunk 前短时等待，骨架无收益；`aria-busy` 挂面板容器 |
| `SearchBar` 防抖检索 | 静默 | **保持静默**：300ms 防抖后短时，CR-13 口径不变（不在本轮扩面） |

### 2.4 token 承载与 reduced-motion

- 骨架色：token 分区**只增**两枚结构/颜色 token：`--skeleton-bg`（骨架块底，light
  侧取 `--bg-alt` 同族灰阶、dark 侧覆盖分区同步登记）与 `--skeleton-shimmer`
  （扫光渐变色，light/dark 双侧）。骨架行高度用 `--space-*` 刻度、圆角用
  `--radius-*` 既有档；spinner 边框宽用 `--space-2xs`（3px）或 `--border-width`。
  **hex 只许出现在 token 分区**（tokens.test ① 口径，见 §5.3）。
- 动效：骨架扫光 `animation: skeleton-shimmer var(--duration-slow?)`——**不新增**
  `--duration-slow`（et-28 DESIGN §5.2 先例：六项入场全落 fast/base 档；1.2s 结构性
  时长豁免先例在 `global.css:1806/1975`）→ 骨架扫光用 `1.2s ease-in-out infinite`
  结构性豁免注释登记，spinner 旋转用 `--duration-base`（0.25s）循环。
- reduced-motion：全局 `global.css:476` `@media (prefers-reduced-motion: reduce)` 的
  `* { animation: none !important }` 自动归零骨架扫光与 spinner 旋转——骨架变静态
  灰块、spinner 变静态圆环，文案通道（sr-only / 轻文本）仍可读；**零逐组件处理**。

### 2.5 禁用面（明确不接）

- 按钮 busy / 保存 / 删除等短时操作（沿用按钮禁用 + 轻文本）。
- `ErrorNotice` / `ErrorBoundary` 错误面（非加载态）。
- `VideoSaver` 既有 `role="progressbar"` 进度面（CR-25 不改既有进度语义）。
- 列表虚拟滚动窗口化（`virtual-list.ts`）内部渲染（骨架只在首拉阶段）。

---

## 3. iter-1 §C：QuickSwitcher 空态（CR-24）

对齐既有 `EmptyState` §2.3 口径（`EmptyState.tsx` 头注 + `CommandPalette.tsx:217` 先例）：
图标节点一律 `<Icon name="search" size="lg" />`（24px 独立档，52px 渐变容器内 glyph），
槽位类 `palette-empty` 保留，文案定稿简体中文，装饰容器 `aria-hidden`。

**两分支区分**（施工时按 `entries.length === 0` 判定，文案/CTA 分流）：

| 分支 | 条件 | title | description | actions（CTA） |
|---|---|---|---|---|
| 无匹配 | `query.trim() !== '' && entries.length === 0` | 「无匹配的笔记」 | 「可输入笔记标题任意字符」 | **无**（无行动按钮——与 CommandPalette 无匹配先例一致） |
| 空库 | `query.trim() === '' && notes.length === 0` | 「暂无笔记」 | 「新建一条笔记开始记录」 | 「新建笔记」按钮（`run(createBlankNote)`，复用 `ViewerEditor` 空态 CTA 先例） |

- 退役裸文本：删除 `QuickSwitcher.tsx:85-90` 的 `<div className="palette-empty">` +
  `.palette-empty-hint` 两行渲染；`global.css` 中 `.palette-empty` / `.palette-empty-hint`
  规则**保留不删**（append-only；`.palette-empty` 仍为 EmptyState 槽位类，`.palette-empty-hint`
  变孤儿规则——分区头注登记为历史残留，零功能影响）。
- 键盘行为不变：空态时 `entryCount === 0`，方向键/Enter no-op（§1.2）；输入框保持
  `data-autofocus` 初始焦点。
- 暗色适配自动（`.empty-state` 族全 token 引用，`[data-theme="dark"]` 覆盖）。

---

## 4. iter-2 §A：分屏把手拖拽（CR-30）

现状：`.viewer-panes`（`App.tsx:560`）+ 裸 `<div className="split-divider" />`（:564），
`data-split-ratio` 只读披露；`.split-divider`（`global.css:5456`）1px `--border-strong`
纯视觉竖线；`tab-state.ts` `setSplit` 已支持 ratio 补丁、clamp [0.2, 0.8]
（`SPLIT_RATIO_MIN/MAX`）、非有限数回落 0.5；`view-state.ts` `setSplitEnabled` 是
「会话镜像写 + prefs 持久化」编排单点。拖拽可复用，无需新状态面（DECISION-LOG Phase 0
锚点）。

### 4.1 布局驱动：`--split-ratio` 承载

- `App.tsx` 在 `.viewer-panes` 上写 `style={{ '--split-ratio': split.ratio }}`（CSS 变量，
  非 `data-*`）；`data-split-ratio` 披露属性保留（盘读回核验面零改）。
- EOF iter-2 分区新增：

```css
.viewer-panes > .viewer:first-child {
  flex: 0 0 calc(var(--split-ratio, 0.5) * 100%);
}
.viewer-panes > .pane-b-picker { flex: 1; } /* 既有 flex:1 零改，右窗格自动吃余量 */
```

- 两 pane 均 `min-width: 0` 既有口径保留；divider 1px 视觉线计入容器总宽，`calc`
  不扣减（1px 误差在 clamp 容忍内，拖拽换算以容器 `getBoundingClientRect().width`
  为准——见 §4.2，视觉与数值同源误差 ≤ 1px）。

### 4.2 Pointer capture 拖拽

把手由裸 div 升级为交互元素（新组件 `src/renderer/components/SplitDivider.tsx`）：

```tsx
<div
  className="split-divider"
  role="separator"
  aria-orientation="vertical"
  aria-label="分屏比例"
  aria-valuemin={20} aria-valuemax={80} aria-valuenow={Math.round(ratio * 100)}
  tabIndex={0}
  onPointerDown={...} onKeyDown={...}
/>
```

- `onPointerDown`：`e.preventDefault()` + `setPointerCapture(e.pointerId)`；记录容器
  `getBoundingClientRect()`（`currentTarget.parentElement` = `.viewer-panes`）。
- `pointermove`（capture 后持续接收）：`ratio = (clientX - rect.left) / rect.width` →
  **只写会话镜像** `setSplitInSession({ ratio })`（纯核 `setSplit` 负责 clamp [0.2, 0.8]
  与非有限回落——拖拽层零自写 clamp，防双写漂移）；容器加 `is-dragging` 类。
- `pointerup` / `pointercancel`：释放 capture、移除 `is-dragging`、**一次性提交**
  `setSplitEnabled({ ratio: getTabState().split.ratio })`（会话镜像 → prefs 持久化，
  fire-and-forget best-effort，与既有编排单点同构）；拖拽中零 prefs 写（防抖动落盘）。
- 拖拽中禁用 pane 滚动：`.viewer-panes.is-dragging .viewer, .viewer-panes.is-dragging .pane-b-picker { overflow: hidden }`
  + `.viewer-panes.is-dragging { cursor: col-resize; user-select: none }`；`touch-action: none`
  防触摸滚动抢手势。`pointermove` 期间 `flex-basis` 无 transition（§4.4）。
- 指针离开把手但 capture 未释放时 `pointermove` 仍以容器 rect 换算——超出容器范围的
  `clientX` 由纯核 clamp 收敛到 [0.2, 0.8]，不越界。

### 4.3 键盘方向键微调

| 键 | 步长 | 语义 |
|---|---|---|
| ArrowLeft / ArrowRight | ±0.02 | 左 pane 收窄/加宽（20% 档位粒度） |
| Shift + ArrowLeft / ArrowRight | ±0.10 | 大步微调 |
| Home / End | → 0.2 / 0.8 | 直达 clamp 界值 |

- 每次按键：`setSplitEnabled({ ratio: clamp(ratio ± step) })`（会话 + 持久化同写，
  键盘事件离散，零防抖需求）；`preventDefault` 防阅读区滚动；`aria-valuenow` 同步
  更新（`Math.round(ratio * 100)`）。
- clamp 仍由纯核 `setSplit` 兜底；键盘层只算目标值，不自写界值常量（`SPLIT_RATIO_MIN/MAX`
  保持 `tab-state.ts` 模块私有，拖拽层零 import 常量——新增纯函数见 §4.5）。

### 4.4 持久化、窄窗与 reduced-motion

- **持久化**：复用既有双面——拖拽实时写会话镜像 `setSplitInSession`，松手/按键提交
  `setSplitEnabled`（prefs `viewState.split`）；启动时 `App.tsx` 挂载 effect 一次性
  `setSplitInSession(getViewState().split)` 镜像同步（既有 :266，先例零改）。零新增
  prefs 字段、零新增存储频道。
- **960 档单 pane 时把手隐藏**：`global.css` iter-2 v0.41.0 分区已在 `@media (max-width: 1100px)`
  隐藏 `.split-divider` 与第三子窗格（单 pane 退化，`split.enabled` 状态保留）。
  本轮把手组件消费 `useNarrowTier()`：`tier` 为 `list-narrow` / `drawer` 时渲染
  `display: none` 的占位（或不渲染——CSS 隐藏与 JS 守卫双保险，JS 守卫防键盘焦点
  落在不可见把手上）；宽档恢复后把手与 ratio 自动回来。
- **reduced-motion**：`flex-basis` **不设 transition**（拖拽 1:1 跟手、键盘离散步进
  无需过渡）；全局 reduced-motion 规则零影响。把手悬停高亮（`background` 加深）走
  `--duration-fast` transition，reduced-motion 自动归零。
- **热区与触摸目标**：视觉线 1px（`::before` 居中绘制），命中区 `.split-divider`
  `width: 12px`（`flex-shrink: 0`）；`@media (pointer: coarse)` 时 `width: 24px`
  （触摸目标 WCAG 2.5.8 AA 24×24 下限）。命中区宽度计入容器总宽，`calc` 换算误差
  ≤ 12px（拖拽换算以容器 rect 为准，视觉线居命中区中点——误差恒定偏移，不累积）。

### 4.5 纯函数核（可单测面）

新增 `src/renderer/lib/split-drag.ts`（纯函数零 DOM 零落盘）：

```ts
export function ratioFromPointerX(clientX: number, rectLeft: number, rectWidth: number): number
// rectWidth <= 0 或非有限 → 回落 0.5；否则 (clientX - rectLeft) / rectWidth（clamp 归 setSplit 纯核兜底，本函数不 clamp）
export function stepRatio(current: number, delta: number): number
// current + delta（非有限回落 0.5；clamp 归 setSplit 纯核兜底）
```

`SplitDivider` 只做事件采集与 `setSplitInSession` / `setSplitEnabled` 调用；换算与
步进全部经纯函数——单元测试落 `src/renderer/lib/__tests__/split-drag.test.ts`，
运行时行为由 CDP rig 真实鼠标/键盘注入验证（test-plan §5）。

---

## 5. EOF 分区与 token 纪律

### 5.1 分区顺序（append-only）

`global.css` 当前 EOF 6317 行（iter-2 v0.41.0 窄窗分区 :6223 起）。本轮新 CSS 只在
EOF 追加，顺序固定：

1. `/* ===== iter-1 v0.42.0 壳层收敛 / 加载态 / 空态分区 ===== */`（iter-1 落码：
   `PaletteListBox` 零新样式（复用 `.command-palette` 家族）+ `LoadingState` 骨架/spinner
   + EmptyState 槽位零新样式）
2. `/* ===== iter-2 v0.43.0 分屏把手拖拽分区 ===== */`（iter-2 落码：`--split-ratio`
   布局驱动 + `.split-divider` 交互命中区 + `.is-dragging` 滚动锁定 + coarse 指针档）

分区之间空一行；分区内先基础规则、后交互态（`:hover` / `.is-dragging` / `@media
(pointer: coarse)`）。iter-1 / iter-2 分区**不得**插入既有分区之间（DEF-1 顺序守卫
`comment-balance.test.ts` 追加断言）。

### 5.2 注释纪律（DEF-1）

- 每分区恰一对开闭标记（与 iter-1/iter-2 v0.41.0 分区先例同构）；分区头注写明
  版本号、CR 编号、计数守恒基数（如「全局注释平衡 442→444」）。
- 注释内禁未转义闭合序列：注释文本中不得出现 `*/` 字面组合（含示例代码、URL、
  「开闭标记」描述）；需要描述注释标记时写「开闭标记」而非字面序列。违反即 DEF-1
  断言红（test-plan E41 类守卫）。
- 分区内禁裸 hex / rgba（tokens.test ①）；间距用 `var(--space-*)`、圆角/字号用
  var（断言③④）；`width`/`flex-basis` 覆写用 token 或 `--split-ratio` 变量。

### 5.3 token 纪律

- **hex 仅 token 分区**：`--skeleton-bg` / `--skeleton-shimmer`（§2.4）唯一落位为
  token 分区 `:root` 布局/颜色区**只增**（暗色覆盖分区同步只增对应行，暗色豁免
  同结构类先例）；分区外零 hex 断言（tokens.test ①）零开口子。
- 既有 token 值零改动：`--duration-*`、`--space-*`、`--shadow-*`、`--mask-bg` 等
  全部保留；不新增 `--duration-slow`（§2.4 裁定）。
- 必备 token 名单（tokens.test ②）追加 `--skeleton-bg` / `--skeleton-shimmer`，
  断言与值保留抽查同轮同步。

### 5.4 E41/E42 类纪律（断点块只许布局类属性）

- 既有 `@media (max-width: Npx)` 断点块（1280/1100/960）只覆写布局类属性
  （`width`/`display`/`flex`/`left`/`max-width`/`position`/`transform`/`overflow`）——
  本轮 iter-2 分区若新增 `@media (pointer: coarse)` 块，同样只许布局类属性
  （`width`），禁覆写颜色、字号、间距刻度；`breakpoints.test.ts` 的 E41/E42 扫描
  作用域扩展至新分区（test-plan E44）。
- `z-index` 结构豁免清单（tokens.test ⑥：46/47/48）本轮零新增——把手不引入新
  层级值（`z-index: auto`，命中区在 flex 流内）。

---

## 6. 实施顺序与验证门禁

1. iter-1：先写 test-plan 红相位（E01–E30 守卫骨架）→ `PaletteListBox` 单壳化 →
   `LoadingState` + 适用面接入 → QuickSwitcher 空态 → SettingsDialog hook 上移 +
   守卫钉 → ViewerEditor 呈现层拆面。门禁：2533 只增、tokens.test / DEF-1 全绿、
   rig 9225 走查（test-plan §5.1）。
2. iter-2：`split-drag.ts` 纯函数 + 单测 → `SplitDivider` 组件 → `--split-ratio`
   布局驱动 → `useNarrowTier` 守卫 → EOF 分区。门禁：E31–E45 全绿、rig 9227 拖拽
   走查 + 9226 窄窗对照（test-plan §5.2）。
3. 两迭代均仅打包不装机；CHANGELOG 与 DECISION-LOG 同轮登记；iter-1 未 IS_PASS
   不启动 iter-2。

## 7. 未决与冻结

- P2（高对比/forced-colors、tooltip、onboarding、CR-29 图谱键盘遍历、CR-34 列表
  手动排序、CR-31 大库性能台账）冻结，本文档不含其设计。
- `LoadingState` 的 `variant` 扩展（表格骨架等）不在本轮立项；`AiPanel` 流式思考态
  保持轻文本（§2.3 裁定，未来若首 chunk 超时阈值再议）。
- 分屏把手双击复位 50/50（`dblclick` → `setSplitEnabled({ ratio: 0.5 })`）登记为
  可选增强：本轮不立项，rig 走查时若评审要求再补（零状态面影响）。
