# expert-team-28 iter-1 — 设计对照（实现 vs DESIGN.md）

> 设计源：`deliverables/expert-team-28/design/DESIGN.md`（§2 焦点时序、§3 DialogShell、§4 错误面 + badge、§7.1 EOF 分区）与 `test-plan.md`（§1 E1–E24、§3 计数钉、§4 tokens.test T2）。

## 1. DialogShell（`src/renderer/components/DialogShell.tsx`，178 行）

- T0：挂载 effect（deps `[]`）记录 `document.activeElement`（null/body → null，不回焦）；T1：rAF 初始焦点，优先级 `[data-autofocus]` → danger-confirm 首个 `.modal-actions` 可聚焦钮（取消钮在前）→ 首个 input/textarea/select → 首个可见可聚焦 → 壳根 `tabIndex={-1}`；T2：dialog 根 `keydown` 处理 Tab/Shift+Tab，边界每次实时重算（`tabIndex >= 0`、未 disabled、`getClientRects().length > 0`、DOM 序），首/末环绕 + `preventDefault`，无可聚焦元素时聚焦壳根；T3：document 级 `focusin` 兜底拉回；卸载时 rAF 下一帧回焦触发元素（已卸载/disabled/不可见 → 静默 no-op）。
- 渲染：mask（`maskClassName ?? 'modal-mask'`，`onMaskClick`）> dialog 根（`role="dialog"` `aria-modal="true"` `aria-label`/`aria-labelledby` 按传参省略、`data-dialog-id`、`tabIndex={-1}`、`onClick` stopPropagation、`onKeyDown`）> children；`maskChildren` 渲染在 dialog 之后、mask 之内（TagManageDialog 色板阻断容器）。
- props：`{ id, title?, labelledBy?, onMaskClick?, dangerConfirm?, className?, maskClassName?, maskChildren?, children }`——无 `open`/`running`（E15）；Esc 全局仍只走 App window keydown → `closeTopLayer`，零层序改动。
- 迁移 21/22（M1 Confirm/Rename/Merge/AiReplace/UnsavedChanges；M2 CommandPalette/QuickSwitcher/LinkCollector/Template；M3 Settings/About/Recall/ShortcutHelp/NoteKey/Clip；M4 Export/Backup/Import/TagBatch/TagManage/VideoSaver 双壳独立）；任务锁守卫逐文件保留（`if (!running)` / `running ? undefined :` / `if (!clip.busy)`）；`autoFocus` 与 `inputRef.focus()` 残留清零，输入型改 `data-autofocus`；QuickCaptureOverlay 非 modal-mask 家族，仅保留既有初始焦点。

## 2. ErrorBoundary 豁免

保留 `role="alert"`、无陷阱；`componentDidUpdate` 检测 error 由 null → 非 null 时聚焦「重新加载界面」按钮（`preventScroll: true`）；`componentDidCatch` + `kb.reportError` 零改。

## 3. 错误面（CR-10）

- `src/renderer/lib/error-map.ts`（51 行）：`errorTitle`（KbError code → 中文标题，未知 → 「操作失败」）、`showErrorNotice`（title/detail/retry 写入 store `errorNotice` 切片）。
- `src/renderer/components/ErrorNotice.tsx`（53 行）：`role="alert"`、标题 + `<details>` 详情折叠（原始消息只进此处）+ 关闭钮；重试仅 `notice.retry` 存在时渲染，失败更新 detail 并保留 notice；无自动消失计时器。
- store：`ErrorNoticeState` + `errorNotice` 切片（初始 null）+ `dismissErrorNotice`；`run()` 单槽 `statusMessage` 零改（E21）。
- 接线：MarkdownEditor `doSave`（`commitDraft` 返回 `failed` 时弹 ErrorNotice + 安全重入重试）、SettingsDialog `toggleMcp`（映射标题 + 自身重入重试）。
- App：`ErrorNotice` 挂渲染区末尾（OverflowMenu 之后），不入 `overlayOpen`；挂载计数 25→26，`z-index: 90` 结构值豁免在 tokens.test 断言⑥ 登记（模态遮罩 z100 之上）。

## 4. CR-28 修复

- light `--badge-video-fg` `#b45309` → `#964e08`（同色相加深）；新增 `--badge-lock-fg`：light `#54657c`、dark `#a3adb8`（= 既有 dark `--text-dim`，dark 五对零回归）；`.badge-lock` / `.badge-enc` 消费 `var(--badge-lock-fg)` 替代 `var(--text-dim)`；`--text-dim` 全局值零改。
- 实测（WCAG 2.1）：light note 4.9106 / link 4.5900 / video 5.4870 / music 5.1687 / lock 4.9694；dark note 9.0074 / link 7.4845 / video 8.7869 / music 8.5718 / lock 5.5394——全 ≥ 4.5:1。

## 5. CSS

`global.css` EOF 追加唯一一对注释标记的「iter-1 v0.40.0 DialogShell / ErrorNotice 分区」：`.error-notice` 族（`z-index: 90`，`var(--space-*)` 间距，零裸 hex）；token 分区仅增 `--badge-lock-fg` 两行 + light `--badge-video-fg` 修订。注释平衡 440/440。

## 6. 计数钉同步（本轮唯一基数变化）

App 挂载 25→26；`batch7-contract-guards` token 计数钉 127/67 → 128/68（`--badge-lock-fg` 两段各 +1 登记）；ConfirmDialog / MergeConfirmDialog / TagManageDialog 结构守卫改 DialogShell 口径（`onMaskClick` + 壳内 stopPropagation）；`overlayOpen` 25、ShortcutDef 9、palette 44、icon 名、modal-mask 22 文件 / 23 DOM 点均零变。
