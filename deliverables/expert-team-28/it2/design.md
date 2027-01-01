# expert-team-28 iter-2（v0.41.0）— 窄窗响应式 CR-17 设计

> 日期：2027-01-01 ｜ 依据：`design/DESIGN.md` §5/§6/§7 机制重映射到三档（原 1200/960/768 D0–D3 作废）；`design/test-plan.md` §2 阈值已同步修订。

## 1. 阈值唯一源

`src/renderer/lib/breakpoints.ts`：`BREAKPOINTS = { readingCompact: 1280, listNarrow: 1100, drawer: 960 }`；`tierForWidth(width)` 四 tier 纯函数（`>1280 full` / `>1100 compact` / `>960 list-narrow` / 其余 `drawer`）。CSS `@media (max-width: Npx)` 的 N 集合由 `breakpoints.test.ts` 交叉断言等于该值集合。

## 2. JS 决策面

`src/renderer/hooks/useNarrowTier.ts`：`useState` 初值 + `resize` 监听派生 tier。App 删除 `TOPBAR_NARROW_WIDTH` 常量与单点 resize effect，改 `topbarNarrow = tier === 'drawer'`；hint 一次性守卫（`topbarNarrowHintShown`）保留。抽屉开合 `sidebarOpen` 纯会话 state：离开 drawer 档 effect 复位；根 `.app` 渲染 `data-sidebar-open`，`.sidebar-scrim` 点击关闭，顶栏 `.sidebar-toggle`（复用 `menu-list` icon）切换。

## 3. CSS EOF 分区（append-only）

`global.css` 尾部追加「iter-2 v0.41.0 窄窗响应式三档分区」（恰一对注释标记）：

- `@media (max-width: 1280px)`：`.viewer > *` 五子列 `max-width: var(--layout-reader-width-compact)`。
- `@media (max-width: 1100px)`：`.list-column` / `.list-column > .item-list` 用 `--layout-list-width-compact`（280px，token 分区新增一行）；`.bulk-bar` fixed 居中流式（`left/right: var(--space-3xl); width: auto; max-width: 560px; z-index: 46`）；`.status-path` 隐藏；`.viewer-panes > .split-divider` 与 `:nth-child(3)` 隐藏（单 pane，`split.enabled` 零写入）。
- `@media (max-width: 960px)`：`.sidebar` fixed + `translateX(-100%)`（`[data-sidebar-open="true"]` 展开，z-index 48）；`.sidebar-scrim` z-index 47 仅开合态显示；`.sidebar-toggle` 显形。`.sidebar-toggle`/`.sidebar-scrim` 基础规则默认隐藏，置于 960 块外（不占断点集）。
- 断点块仅覆写布局类属性，零颜色/字号/间距刻度、零 hex/rgba。

## 4. 计数钉同步

- `tokens.test.ts`：`NEW_TOKENS` 追加 `--layout-list-width-compact`；断言⑥ 追加 `z-index: 46/47/48` 豁免。
- `batch7-contract-guards.test.ts`：`:root` 段行首计数钉 128→129（受控登记）。
- `brand-legal-guards.test.ts`：版本钉 0.40.0→0.41.0。
- overlay / ShortcutDef / palette / icon 计数零增减（抽屉钮复用既有 `menu-list` icon）。

## 5. 红相位测试

- `src/renderer/lib/__tests__/breakpoints.test.ts`：边界纯函数 + CSS/TS 同源 + 三档规则 + 布局类属性限域。
- `src/renderer/hooks/__tests__/narrow-tier.test.ts`：hook resize 监听 + App 消费守卫（零 `TOPBAR_NARROW_WIDTH`、抽屉零持久化）。
- `src/renderer/styles/__tests__/comment-balance.test.ts`：DEF-1 全文扫描 + iter-1→iter-2 分区顺序唯一性。
