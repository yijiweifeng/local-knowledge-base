# expert-team-28 iter-2（v0.41.0）— 窄窗响应式 CR-17 PRD

> 日期：2027-01-01 ｜ 前置：DECISION-LOG Phase 1 裁定（iter-2 断点阈值：1280/1100/960 三档，820 否决、minWidth 960×600 保持）｜ 基线：v0.40.0（157 文件 / 2512 例绿）

## 1. 目标

主窗在 960–1280px 可达宽度下保持三栏可用：阅读列收窄、列表列收窄、侧栏抽屉化、批量栏流式、分屏退化单 pane；阈值 JS/CSS 单一来源，消除 `TOPBAR_NARROW_WIDTH` 单点 JS 判定与 CSS 断点双写漂移。

## 2. 三档规格（可达档）

| 档位 | 窗口宽度 | 行为 |
|---|---|---|
| full | >1280 | 全三栏原样：侧栏 200 + 列表 340 + 阅读 840 |
| compact | 1100 < w ≤ 1280 | 阅读列收至 680px（`--layout-reader-width-compact`），列表列维持 340 |
| list-narrow | 960 < w ≤ 1100 | 列表列收至 280px（新增 `--layout-list-width-compact`）；`.bulk-bar` fixed 居中流式；状态栏路径位隐藏；分屏退化单 pane（`split.enabled` 保留，宽档恢复） |
| drawer | w ≤ 960 | 侧栏转抽屉（默认收起，`data-sidebar-open` + scrim + 顶栏抽屉钮，开合态纯会话零持久化）；顶栏次级 4 钮收起；bulk-bar 保持流式居中 |

含界语义：`@media (max-width: Npx)` 与 JS `tierForWidth` 的 `<=` 对齐（恰 1280/1100/960 落窄档）。

## 3. 非目标

- 820 档、列表折叠覆盖层（`data-list-open`）、分屏拖拽、高对比/tooltip/onboarding 等 P1/P2 面零触碰。
- `src/main/index.ts` minWidth 960 / minHeight 600 零改动；无新 npm 依赖；global.css append-only（仅 EOF 分区 + 一行布局 token）。

## 4. 验收

- `npm test` 全绿且基线只增（157 文件 / 2512 例 → 160 文件 / 2533 例）；`npm run typecheck` 零错误。
- CSS 注释平衡（DEF-1）442/442；`npm run pack` 仅打包不装机。
- 运行时 resize 行为留 rig 9226 走查（test-plan §5.2），单元测试只做纯函数 + 源码守卫（仓库无 jsdom）。
