# expert-team-28 iter-1（v0.40.0 可达性地基）— PRD

> 基线：v0.39.1（2481 测试全绿）。本迭代仅 iter-1；iter-2 断点（DECISION-LOG Phase 1 裁定 1280/1100/960）本迭代零实现。
> 需求全文见根 `deliverables/expert-team-28/prd.md` §2（CR-11 / CR-10 / CR-28）与 §4 EARS E-01~E-25；裁定见 `DECISION-LOG.md` Phase 1。

## 1. 目标

- CR-11：22 个 modal-mask 文件统一迁入 `DialogShell`——焦点管理（T0 记录 / rAF 初始焦点 / Tab 陷阱 / focusin 兜底 / 关闭回焦）、`role="dialog"` + `aria-modal` 全覆盖、危险确认默认取消钮焦点、输入型 `data-autofocus`。
- CR-10：L1/L2/L3 三层错误面——L2 `ErrorNotice` 持久通知 + `error-map` 映射表；`run()` 单槽零改；App 挂载计数 25→26（豁免，不入 `overlayOpen`）。
- CR-28：修复分支——仅 light 侧 `--badge-video-fg` 加深 + 新增 `--badge-lock-fg`；dark 零触；五对对比度全 ≥ 4.5:1。

## 2. 验收要点（EARS E1–E24 摘要）

- E1–E15（CR-11）：初始焦点优先级、danger-confirm 五文件、输入型六文件、Tab 环绕、focusin 兜底、关闭回焦、任务锁守卫、零自建 Esc、零 `autoFocus` 残留、22 文件 `role="dialog"`、DialogShell `tabIndex={-1}` + `stopPropagation`、VideoSaver 双壳、ErrorBoundary 豁免、props 无 `open`/`running`。
- E16–E21（CR-10）：`role="alert"` 持久无计时器、重试仅安全重入、原始消息只进详情、未知标题「操作失败」、ErrorBoundary 保留 `componentDidCatch` + `reportError`、重试失败更新 detail、`run()` 单槽不变。
- E22–E24（CR-28）：light / dark 五对 ≥ 4.5:1；修复只动 light `--badge-video-fg` + 新增 `--badge-lock-fg`，dark 与 `--text-dim` 零改。

## 3. 守线

零新增 npm 依赖；基线只增不减；`global.css` append-only（CR-28 token 例外）；CSS 注释平衡；`E:\tool\zsk` 零触；不做 git 提交/推送、不装机；ViewerEditor hook 顺序零改。

## 4. 实现交付

见同目录 `design.md`（实现对照）、`test-report.md`（红→绿 + 门禁）、`release-plan.md`（发布）。
