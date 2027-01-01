# expert-team-28 收官报告 — P0 两迭代验证轮

> 日期：2027-01-01 ｜ 裁定：用户「先只做 P0 两迭代（可达性 + 窄窗）验证后再扩」｜ 基线 v0.39.1（2481 绿）→ 终态 v0.41.0（2533 绿）

## 结论

两迭代全部闭合，验证通过：

| 迭代 | 版本 | 内容 | 测试 | rig | 产物 |
|---|---|---|---|---|---|
| iter-1 可达性地基 | v0.40.0 | CR-11 DialogShell 焦点管理（22 壳）/ CR-10 错误披露重试（ErrorNotice L1/L2/L3 + error-map）/ CR-28 badge 对比度修复（light 侧，dark 零触） | 2512 绿 | 9225 焦点走查 14/14 | setup 85,312,783 / portable 85,111,611（09:20 重打包） |
| iter-2 窄窗响应式 | v0.41.0 | CR-17 三档断点（1280/1100/960，breakpoints.ts 单一源 + useNarrowTier + CSS EOF 分区） | 2533 绿 | 9226 窄窗走查 24/24（含 B961 修复轮） | setup 85,315,962 / portable 85,114,784（09:43 重打包） |

typecheck 全程干净；global.css 注释平衡 442/442；零新增 npm 依赖；global.css append-only；overlayOpen 层序与计数钉同轮同步；`E:\tool\zsk` 保护区零触碰。

## 修复轮记录

- **A6n（iter-1 阻塞）**：嵌套 ConfirmDialog 打开时焦点被下层 DialogShell 的 focusin 兜底拉回。根因：各实例 document 级 focusin 监听无栈顶守卫。修复：模块级 `dialogStack` + `isTop()` 守卫（onFocusIn / Tab 陷阱），卸载按引用删除。rig 重跑 14/14。
- **B961（iter-2 阻塞）**：961px 边界顶栏溢出约 4.3px 触发横向滚动条。修复：1100 档块内 `.sync-status-text { display: none; }`（display-only 布局类，与 `.status-path` 先例同族）。首版 padding/gap 收缩方案触 E41/E42 + E38 守卫被否。rig 重跑 24/24。

## 诚实披露（未覆盖面）

- 任务锁遮罩 / Esc no-op 与 ErrorNotice L2 运行时未被 rig 覆盖（需故障注入，后续评估）。
- A4/A7b：命令面板执行后 T0 记 null（建议 T0 延迟捕获，后续评估）。
- useNarrowTier 未暴露到 window：档位以 DOM 副作用间接验证。
- CDP 截图物理限制：rig 只报 DOM 实测，不做截图。

## 待用户裁定

1. **装机**：v0.41.0（或先装 v0.40.0）——本轮仅打包，未装机；装机≠启动，启动留用户。
2. **git**：本轮无提交；是否提交 / 推送 / 打 tag / 建 Release。
3. **是否扩 P1/P2**：P1（壳层收敛 / 加载态 / 分屏拖拽）与 P2（高对比 / tooltip / onboarding 等）仍冻结，需新裁定后启动。

## 交付物索引

- 决策：`DECISION-LOG.md`（Phase 0 + Phase 1 五裁定）
- 设计：`design/DESIGN.md`、`design/test-plan.md`
- iter-1：`it1/`（prd / design / test-report §6 rig + §7 A6n 修复轮 / release-plan / rig-focus-probe）
- iter-2：`it2/`（prd / design / test-report §5 rig + §6 B961 修复轮 / release-plan / rig-narrow-probe / rig-diagnose-961）
