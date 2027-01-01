# expert-team-28 iter-1 — 测试报告

## 1. 红相位纪律

先写源码级守卫测试（仓库无 jsdom/@testing-library，vitest 纯 node，运行时焦点行为留 rig CDP 走查），确认红再实现：

- `src/renderer/components/__tests__/dialog-shell.test.ts`（163 行，15 用例，E1–E15 源码可断言部分）
- `src/renderer/components/__tests__/error-notice.test.ts`（117 行，12 用例，E16–E21）
- `src/renderer/styles/__tests__/contrast.test.ts`（107 行，3 用例，E22–E24；红相位钉现状 light video 4.45 / lock 4.15）
- tokens.test T2：`--badge-lock-fg` 入 `COLOR_TOKENS`（dark 分区须覆盖）、断言⑥追加 `z-index: 90` 豁免

红相位实测：4 文件 15 failed / 13 passed（28）——符合预期（DialogShell/ErrorNotice/contrast 修复未落地）。

## 2. 绿相位

实现完成后四文件全绿；5 个既有结构守卫测试随迁移同步（`batch7-contract-guards` token 计数 128/68、`commercial-hardening-guards` ConfirmDialog 改 DialogShell 口径、`merge-confirm-dialog` mask 守卫改 `onMaskClick` + stopPropagation 归壳、`tag-manage-dialog` `onMaskClick` 锁语义）。

## 3. 门禁结果（2027-01-01）

| 门禁 | 结果 |
|---|---|
| `npm test` | 157 文件 / **2511 用例全绿**（基线 2481，+30） |
| `npm run typecheck` | 零错误 |
| CSS 注释平衡 | 440 open / 440 close |
| `npm run pack` | 构建成功（仅打包，不装机） |

新增用例：dialog-shell 15 + error-notice 12 + contrast 3 + tokens.test 扩展 = +30。

## 4. CR-28 实测对比度（WCAG 2.1 公式）

| 对 | light | dark |
|---|---|---|
| note (`--accent-strong` / `--badge-note-bg`) | 4.9106 | 9.0074 |
| link | 4.5900 | 7.4845 |
| video | 5.4870（修复前 4.4481） | 8.7869 |
| music | 5.1687 | 8.5718 |
| lock (`--badge-lock-fg` / `--badge-lock`) | 4.9694（修复前 4.1550） | 5.5394 |

五对浅色与暗色全 ≥ 4.5:1。

## 5. 未覆盖（已知限制）

运行时焦点时序（T0–T3 真实键盘序列）无 jsdom，按 DECISION-LOG 测试环境约束留 rig CDP 9225 走查——本迭代以源码级守卫 + typecheck + pack 门禁放行。

## 6. rig 走查（2027-01-01，CDP 9225 真实键盘注入）

探针：`deliverables/expert-team-28/it1/rig-focus-probe.mjs`（Node 26 内置 WebSocket 零依赖；`Input.dispatchKeyEvent` 注入 Tab/Shift+Tab/Esc/Ctrl+K + `Runtime.evaluate` 采样 `document.activeElement` 序列；结果 `rig-focus-probe-results.json`）。启动：`electron . --remote-debugging-port=9225 --user-data-dir=<隔离目录>`（out/ 构建，零源码改动）。诚实披露：CDP 截图物理限制——本节只报告 activeElement 序列实测，不宣称截图。

**结论：14 断言 13 pass / 1 fail（A6n 嵌套危险确认初始焦点缺陷，阻塞）。**

| 断言 | 场景 | 结果 | 证据（activeElement 序列摘要） |
|---|---|---|---|
| A0 | 点击「新建笔记」 | pass | active=`TEXTAREA.editor-textarea` |
| A1 | T1 命令面板打开 | pass | active=`INPUT.palette-input`（data-autofocus） |
| A5 | T3 Esc 关面板回焦 | pass | active 回到 `TEXTAREA.editor-textarea`（T0 触发元素） |
| A6 | T1 非嵌套危险确认（note.delete） | pass | active=`BUTTON「取消」`（.modal-actions 首个） |
| A7 | T2 确认框 Tab 循环 | pass | 取消 → 确定 → 取消（末尾环绕） |
| A7b | Esc 关确认框 | pass | 对话框卸载；active=BODY（T0 记 null，见 advisory） |
| A2 | T1 模板对话框打开 | pass | active=`INPUT.template-filter-input`（data-autofocus） |
| A3b | T2 Shift+Tab 首→末 | pass | active=`BUTTON「关闭」`（末元素） |
| A3 | T2 模板 Tab 陷阱 | pass | 3 次 Tab 全程在对话框内：filter-input → 关闭 → filter-input |
| A4 | Esc 关模板对话框 | pass | 对话框卸载；active=BODY（T0 记 null，见 advisory） |
| A9 | T1 浏览型设置对话框 | pass | active=`INPUT.settings-search-input`（首个可聚焦） |
| **A6n** | **T1 嵌套危险确认（设置之上）** | **fail** | dialogs=[settings-dialog, confirm-dialog]，但 active=`INPUT.settings-search-input`（下层），非「取消」 |
| A8 | T3 遮罩关嵌套确认回焦 | pass | active=`BUTTON「清空回收站…」`（触发元素） |
| A10 | Esc 关设置对话框 | pass | dialogs=[]，active=`BUTTON「设置」` |

**阻塞缺陷 A6n**：ConfirmDialog 浮于 SettingsDialog 之上打开时，初始焦点被拉回下层设置对话框搜索框。根因：下层 DialogShell 的 `document` 级 `focusin` 兜底监听在上层打开期间未挂起——上层 T1 聚焦「取消」触发 `focusin`，下层 handler 判定目标在自身根外并拉回下层首个可聚焦元素。违反 DESIGN §2.2 规则 3（危险确认默认聚焦取消钮）与 §2.3「下层 dialog 的监听在上层打开期间挂起」。非嵌套场景（A6）正常，缺陷仅在 ConfirmDialog 浮于其他对话框之上时触发。修复方向：DialogShell 需感知栈顶（仅顶层实例保留 focusin 兜底/陷阱监听），或在 focusin 兜底中放行「目标在另一对话框内」的情况。

**Advisory（非缺陷登记）**：
- A4/A7b：命令面板 `execute` 先关面板再执行动作，模板/确认挂载时 T0 记为 body→null，Esc 后焦点落 body——符合 DESIGN §2.4「null 不回焦」口径，但键盘用户丢失位置；建议后续评估 T0 延迟捕获。
- 任务锁运行中（Import/Backup）遮罩/Esc no-op 未覆盖：导入需原生文件选择器、备份 running 瞬时，rig 难以确定性触发。
- ErrorNotice 未覆盖：仅两个真实触发点（保存非 CONFLICT 失败 / MCP 启动停止失败），均需故障注入超出 rig 范围；`role="alert"` 与重试门控仅源码级守卫验证。

进程清理：探针后 `taskkill /PID <根PID> /T /F` 终止整棵 electron 进程树，复查无残留 electron.exe。

## 7. 修复轮（A6n 嵌套焦点缺陷，2027-01-01）

**修复**：`src/renderer/components/DialogShell.tsx` 引入模块级挂载栈 `dialogStack`（挂载 push 本实例 token、cleanup 按引用 `indexOf`+`splice` 删除，不假设 LIFO）；`onFocusIn` 兜底与 `onKeyDown` Tab 陷阱仅当本实例为栈顶（栈末元素）时行动，非栈顶直接 return——下层监听在上层打开期间挂起。T1 rAF 初始焦点与关闭回焦不变（挂载即栈顶、回焦仍按 T0 触发元素）；注释同步修正为真实机制。零业务态、props 零增、global.css/App.tsx 零触。守卫：`dialog-shell.test.ts` 新增 1 用例（栈存在 + 双守卫 + cleanup 按引用 pop，16 用例）。

**复验结果**：

| 门禁 | 结果 |
|---|---|
| `npm test` | 157 文件 / **2512 用例全绿**（基线 2511，+1 守卫） |
| `npm run typecheck` | 零错误 |
| rig 探针复跑（同脚本同口径，CDP 9225） | **14/14 pass**（含 A6n 转 pass，其余 13 不回归） |
| `npm run pack` | 构建成功，`LocalKnowledgeBase-portable-0.40.0.exe` 85,111,611 B / `LocalKnowledgeBase-setup-0.40.0.exe` 85,312,783 B |

**A6n 证据序列（复跑）**：`[nested-confirm-open] dialogs=["settings-dialog","confirm-dialog"] top=confirm-dialog activeInTop=true active={"tag":"BUTTON","cls":"btn","text":"取消"}` —— 嵌套危险确认打开后初始焦点落在上层「取消」钮，不再被拉回下层 `.settings-search-input`；后续 A8 遮罩关确认回焦「清空回收站…」、A10 Esc 关设置回焦「设置」均 pass。

进程清理：探针后以 PowerShell `Get-Process electron | Stop-Process -Force` 终止全部 electron 进程，复核 `NO_ELECTRON_RESIDUAL`；rig 临时 user-data-dir 已清理。
