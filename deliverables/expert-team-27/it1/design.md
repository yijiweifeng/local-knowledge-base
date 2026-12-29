# it1 设计 — 商用发版阻塞面·体验硬伤三项（v0.37.0）

## §1 数据流（store 行为等价红线）

- **CR-08**：confirm-dialog.ts 模块级信号源（C-19 同族体例，clip-dialog/recall-dialog 先例）——`openConfirm(options): Promise<boolean>` 置态发通知返回 promise；UI 面 `resolveConfirm(ok)` 结清；**回退承载件**：`typeof document === 'undefined'` → 直接 `window.confirm(options.message)` 同步返回（node 测试环境既有 window 桩零改动沿用的契约面）。重入纪律：在途 promise 未结清再次 open → 旧 promise 以 false 结清（单实例）。
- **CR-09**：ItemList 局部态 `todoFocusIndex`（待办焦点行）+ `keyboardNavRef`（键盘导航门控 ref——scrollIntoView 仅键盘触发，外部选中变更零回归）；`keyboardBranch()` 按 viewTrash → viewTodos → search → main 分支返回 `{ids, activate}`；分支守卫先于后声明变量（pinnedNotes/restNotes）触及，TDZ 安全。
- **CR-07**：ErrorBoundary 类组件（getDerivedStateFromError + componentDidCatch console.error），main.tsx 唯一包裹点。

## §2 新增模块

| 文件 | 职责 | 纪律 |
|---|---|---|
| `lib/confirm-dialog.ts` | 信号源七件套：ConfirmOptions/State + get/subscribe/useSyncExternalStore/isOpen/open/resolve；document-undefined 回退 | 零 React 依赖；promise 单实例结清 |
| `components/ConfirmDialog.tsx` | modal-mask/modal 家族；role="dialog" aria-modal="true"；遮罩点击取消；cancel autoFocus；danger → btn btn-danger；message `.confirm-message`（white-space: pre-line 保留多行文案） | 零自建 Esc 监听（closeTopLayer 共享约定） |
| `components/ErrorBoundary.tsx` | 渲染兜底：数据安全感文案 + error.message 摘要 + 「重新加载界面」→ location.reload() | 类组件（class 边界是 React 契约） |
| `lib/__tests__/confirm-dialog.test.ts` | 回退路径 2 例 + Promise 路径 4 例（globalThis.window/document 注入测后恢复） | node 环境 |
| `components/__tests__/commercial-hardening-guards.test.ts` | 源码级结构守护 11 例（readFile 先例沿 bulk-action-bar.test）：main.tsx 包裹钉 / 6 文件 `window.confirm(` 零命中 / 回退承载件 / ConfirmDialog 结清面 / ItemList 四 listbox + 四 option + 键盘锚 | 无 jsdom 基建豁免口径 |

## §3 接线清单（C-19 四处同步义务）

1. **confirm-dialog.ts** 信号源（§2）。
2. **App.tsx**：import（:45）+ `confirmDialogOpen = useConfirmDialogState().open`（:341-345 overlayOpen 名单第 24 项，isRecallDialogOpen() 之后）+ keydown ctx 链 isConfirmDialogOpen() 插位 + 挂载 `{confirmDialogOpen && <ConfirmDialog />}`。
3. **shortcut-table.ts**：头注链登记（:86-88 四处同步义务①-④）+ closeTopLayer **浮层组首**插位（:143——通用确认面可浮于任意流程之上，层序必须最顶；commandPaletteOpen 之前）+ import（:99）。
4. **守护钉受控更新**：shortcuts.test :1128 标题链 += CR-08、:1145 计数钉 23→24 + 成员断言 isConfirmDialogOpen()；batch6-contract-guards :144 期望串 23→24 同步（C106 同类第六实例——**双钉同轮**，首跑红即此钉漏同步，复跑全绿）。
5. **10 调用点转换**（文案逐字保留）：store.ts :973 CONFLICT 覆盖保存/:1304 删除笔记/:1620 批量移入回收站/:2083 清空回收站（danger, confirmText '清空'）；BackupDialog :152 还原备份；BulkActionBar :67 撤销批量操作（async 化 + `void onUndoClick()`）；HistoryPanel :114 还原版本；SettingsDialog :466 清理孤儿媒体/:481 清空回收站（danger）；commands.ts :549 覆盖模板。

## §4 ItemList 键盘可达（CR-09）

- 四分支 section（回收站:列表/待办/搜索/普通）：`ref={listRef} role="listbox" aria-label tabIndex={0} onKeyDown={listKeyDown}`（×4）。
- 四行族：`role="option" aria-selected tabIndex={-1} data-kb-row`（待办行 aria-selected 对 todoFocusIndex）。
- listKeyDown：ArrowDown/Up（±1 clamp）/ Home/End（首末）/ Enter/Space（activate——普通/搜索/回收站 = selectNote，待办 = setTodoFocusIndex）；一律 preventDefault。
- scrollIntoView useEffect 以 keyboardNavRef 门控，查询 `[data-kb-row="${CSS.escape(key)}"]`。

## §5 文案面（verbatim 登记）

- 10 处 message 模板逐字保留（history-panel.test 等文本钉零改动）；ConfirmDialog 标题/按钮：确定=confirmText ?? '确定'，取消='取消'；danger 钮 `btn btn-danger`。
- ErrorBoundary fallback：「界面遇到了一点问题」+ 数据安全感句（本地数据不受影响）+ 错误摘要 + 「重新加载界面」。
- global.css EOF append-only：`.confirm-message { white-space: pre-line; }`（注释平衡 437=437，DEF-1 保持）。

## §6 零回归面

- store 既有测试（delete-confirm.test 等 window 桩）零改动——回退路径契约承载。
- ItemList 既有点击/批量/选中行为零触碰（键盘为增量层）。
- palette 动作表 47 不变（零新命令）；依赖 runtime 9 + dev 12 冻结。