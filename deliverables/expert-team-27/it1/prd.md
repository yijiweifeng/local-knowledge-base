# it1 PRD — 商用发版阻塞面·体验硬伤三项（v0.37.0，expert-team-27 迭代 1/3）

> 日期：2026-12-29 ｜ 来源：expert-team-26 FINAL-REPORT P0 体验硬伤三项（CR-07/08/09）+ improvement-list 批次一
> 用户裁定：全按推荐（D1-D5，见 ../DECISION-LOG.md）；纪律：商业化基建允许必要新依赖，本迭代三项均零新增依赖。

## 1. 背景与现状去重

- **CR-07 无 ErrorBoundary**：main.tsx:14-18 直接渲染 `<App />`，任一渲染异常 = 白屏无恢复入口；商用面「数据安全感」叙事硬伤（本地优先产品最忌不可恢复观感）。竞品基线：Obsidian/Notion 均有渲染兜底。
- **CR-08 原生 window.confirm 割裂**：10 处调用（6 文件——store.ts ×4 / BackupDialog / BulkActionBar / HistoryPanel / SettingsDialog ×2 / commands.ts），与自建模态体系（modal-mask/modal 家族）观感割裂；数据丢失路径（删笔记/清空回收站/覆盖模板/还原备份）是用户最敏感面。报告正文「20 处」为 grep 行数口径（含注释），调用点实数 10——勘误已登记收官报告。
- **CR-09 列表键盘不可达**：ItemList.tsx 笔记列表行无任何键盘导航（仅鼠标点击），产品最核心浏览交互对键盘/无障碍用户完全关闭。W3C listbox 模式为业界基线。

## 2. 目标（用户价值）

渲染崩溃有兜底可恢复；数据敏感确认与产品视觉语言一致；列表浏览键盘全可达——三项均为「商用发版阻塞面」最低成本补齐。

## 3. 需求条目（验收口径）

- **AC-1 ErrorBoundary**：main.tsx 以 `<ErrorBoundary>` 包裹 `<App />`；fallback UI 含数据安全感文案 + 错误摘要 + 「重新加载界面」按钮（location.reload）；console.error 留痕。
- **AC-2 confirm 模态化**：`lib/confirm-dialog.ts` 信号源（C-19 同族）+ `ConfirmDialog.tsx` 模态（role="dialog" aria-modal，遮罩点击取消，danger 红钮）；`openConfirm()` 返回 Promise<boolean>；10 调用点全转换（文案逐字保留）；**回退纪律**：document undefined → window.confirm 同步路径（既有 node 测试零改动沿用）。
- **AC-3 列表键盘可达**：ItemList 四分支（回收站/待办/搜索/普通）section 挂 `role="listbox" tabIndex={0} onKeyDown`，行族挂 `role="option" tabIndex={-1} data-kb-row`；ArrowUp/Down + Home/End + Enter/Space 激活；scrollIntoView 仅键盘导航触发（keyboardNavRef 门控——外部选中变更零回归）。
- **AC-4 守护钉受控更新**：overlayOpen 23→24（App.tsx 名单 + shortcut-table 头注链/closeTopLayer 头插 + shortcuts.test :1128/:1145 钉 + batch6-contract-guards :144 双钉同步——C106 同类第六实例登记）。
- **AC-5 测试基线只增不减**：2410 → ≥2427；typecheck 零错；零新增依赖；store 既有行为零变更（confirm 语义等价）。

## 4. 非目标（登记）

- 不做「错误披露易逝单槽重试」（CR-10，批次二 P1）。
- 不做全应用模态焦点管理审计（批次二）。
- confirm-dialog 不加「不再提示」持久化（个人工具面过度设计）。
- CR-02 代码签名：按 D1 裁定延期（信任面缓解项承载），本迭代不碰 electron-builder 签名配置。

## 5. 范围修正登记

无（CR-07/08/09 均为报告实证缺口，去重核验：ErrorBoundary/confirm-dialog 全库零撞名）。