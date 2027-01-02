# expert-team-29 收官报告 — P1 两迭代（壳层收敛 + 分屏拖拽）

> 日期：2027-01-01 ｜ 裁定：用户「提交/推送，然后按照团队继续进行UI升级」→ P1 两迭代 ｜ 基线 v0.41.0（2533 绿）→ 终态 v0.43.0（2571 绿）

## 结论

两迭代全部闭合，验证通过：

| 迭代 | 版本 | 内容 | 测试 | rig | 产物 |
|---|---|---|---|---|---|
| iter-1 壳层收敛 + 加载态 | v0.42.0 | PaletteListBox 共享壳（CommandPalette/QuickSwitcher 收敛）/ CR-25 LoadingState 三 variant 五站点 / CR-24 QuickSwitcher 空态两分支 / SettingsDialog K1 hook 序修复 | 2546 绿（+13） | 结构零改不重跑（焦点时序沿 et28 9225 先例） | setup 85,316,731 / portable 85,115,546 |
| iter-2 分屏把手拖拽 | v0.43.0 | CR-30 split-drag 纯函数核 + SplitDivider（指针捕获拖拽/键盘步进/窄档守卫/role=separator a11y）+ --split-ratio 变量驱动 + CSS iter-2 分区 | 2571 绿（+25） | 9227 拖拽走查 7/7 + 9226 窄窗回归 24/24 零回归 | setup 85,319,150 / portable 85,117,969 |

typecheck 全程干净；global.css 注释平衡 446/446（append-only，iter-1/iter-2 分区各恰一对标记）；零新增 npm 依赖；overlayOpen/shortcut-table/prefs 计数钉零变更（版本钉 0.42.0→0.43.0 同轮受控同步）；`E:\tool\zsk` 保护区零触碰。

## 轮中修复/决定记录

- **K1 自纠（iter-2 实现期）**：SplitDivider 初版 useCallback 居条件 return 后 = React #310 同类结构，实现期即重构为「零条件早退，hook 数恒定」（K1 守卫钉死）。
- **iter-1 实现期 8 处既有守卫红**：token 计数钉 / dialog-shell 名单迁移 / 注释字面量误触 ×2 / comment-balance 段界 / commitPort 检查范围 / breakpoints 花括号配对——全数受控修复（详见 it1/test-report §3）。
- **iter-2 窄档守卫形态（rig 兼容性驱动）**：return null 方案破坏 et28 `:nth-child(3)` 退化规则与旧探针断言 → 改「元素保留 DOM + 处理器摘除 + tabIndex -1 + aria-hidden」双保险，9226 回归 24/24 实证。
- **iter-2 ≤1100 paneA 全宽（rig D6 实测驱动）**：flex-basis 零 grow 致单 pane 530/680 空白带 → iter-2 分区补 paneA `flex: 1`，复跑 680/680 验证。

## 诚实披露（未覆盖面）

- 拖拽/键盘运行时行为以 rig CDP 真实注入验证（9227 七断言）；触屏 coarse 设备真实触摸序列留装机用户实测。
- pointercancel 无 CDP 注入面——合成 PointerEvent 派发（pointerId 注入监听捕获），回滚链路真实走 cancel 分支。
- LoadingState 动画像素级视觉、PaletteListBox 真实键盘循环导航留装机实测（结构面守卫已钉）。
- Browser 域 -32601 退 Emulation 视口覆盖（历史坑同口径）；CDP 截图物理限制，rig 只报 DOM 实测。

## 待用户裁定

1. **装机**：v0.43.0（或 v0.42.0/v0.43.0 双装）——本轮仅打包，未装机；装机≠启动，启动留用户。
2. **git**：本轮无提交；是否提交 / 推送 / 打 tag / 建 Release。
3. **是否扩 P2**：P2（高对比/forced-colors、tooltip、onboarding、CR-29 图谱键盘遍历、CR-34 列表拖拽排序、CR-31 大库性能台账）仍冻结，需新裁定后启动。

## 交付物索引

- 决策：`DECISION-LOG.md`（Phase 0 + Phase 1 八裁定 + Phase 2 轮中登记）
- 设计：`design/DESIGN.md`、`design/test-plan.md`（E01–E45 + 计数钉表 + tokens 守门）
- iter-1：`it1/`（test-report / release-plan）
- iter-2：`it2/`（test-report / release-plan / rig-split-drag-probe.mjs / rig-split-drag-probe-results.json）