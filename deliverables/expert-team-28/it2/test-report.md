# expert-team-28 iter-2 — 测试报告

## 1. 红相位纪律

先写三份测试并确认失败再实现（test-plan §2 E25–E42 阈值已先行修订到三档）：

- `src/renderer/lib/__tests__/breakpoints.test.ts`（14 用例：阈值钉 + 边界 + CSS/TS 同源 + 三档规则）
- `src/renderer/hooks/__tests__/narrow-tier.test.ts`（4 用例：hook + App 接入守卫）
- `src/renderer/styles/__tests__/comment-balance.test.ts`（3 用例：DEF-1 平衡 + 分区顺序）

红相位实测：3 文件 3 failed / 1 passed（DEF-1 平衡项基线 440/440 预先通过）。

## 2. 绿相位

实现后定向四文件（+tokens.test）34/34 全绿。绿相位暴露两处计数钉与一处测试自伤：

- `batch7-contract-guards` `:root` 行首计数 128→129（新 token 行）——受控同步。
- `brand-legal-guards` 版本钉 0.40.0→0.41.0——同轮同步。
- `comment-balance.test.ts` 头注内含字面闭合序列导致注释提前闭合（esbuild 报错）——改写头注；分区切片改 `lastIndexOf('/*')` 锚定。

## 3. 门禁结果（2027-01-01）

| 门禁 | 结果 |
|---|---|
| `npm test` | 160 文件 / **2533 用例全绿**（基线 157 / 2512，+3 文件 +21 例） |
| `npm run typecheck` | 零错误 |
| CSS 注释平衡 | 442 open / 442 close（440 基线 + iter-2 分区头注 1 对 + token 行内注 1 对） |
| `npm run pack` | 构建成功（仅打包不装机）：setup 85,316,072 字节 / portable 85,114,896 字节 |

守线复核：零新 npm 依赖；`src/main/index.ts:293-294` minWidth 960 / minHeight 600 零改；`TOPBAR_NARROW_WIDTH` 仅存于守卫测试与历史注释；`E:\tool\zsk` 零触碰；无 git 提交/推送。

## 4. 未覆盖面（如实披露）

运行时 resize / 抽屉交互 / 分屏退化恢复由 rig 9226 走查（test-plan §5.2）——本轮未执行，单元测试只做纯函数与源码守卫（仓库无 jsdom/@testing-library）。

## 5. rig 走查（CDP 9226，2027-01-01）

探针：`deliverables/expert-team-28/it2/rig-narrow-probe.mjs`（自启 Electron 隔离 `--user-data-dir`，真实键盘/鼠标事件 + `Runtime.evaluate` 采样 `getComputedStyle`/`offsetWidth`/class/data 属性；不使用截图，仅 DOM 实测）。结果文件：`rig-narrow-probe-results.json`。

宽度切换：`Browser.getWindowForTarget`/`setWindowBounds` 在 Electron 上返回 `-32601`（已知坑），退 `Emulation.setDeviceMetricsOverride` 视口覆盖——仅改渲染视口，`window.innerWidth` 随之变化（各目标宽度 `waitFor=true`）。

断言 24 条，**23 pass / 1 fail**：

| 断言 | 结果 | 实测关键值 |
|---|---|---|
| F1–F6 full 1400 | PASS | sidebar static/200px/rect 0–200；list 340；reader max-width 840px；次级 4 钮 + 主操作组齐全；split 双 pane；bulk-bar absolute left:200 width:340 z:5；status-path flex/320；无横向滚动 |
| B1281 | PASS | reader 840px、list 340、次级 4 钮在场 |
| C1–C2 compact 1280 | PASS | reader max-width 680px；list 340；sidebar 200 非抽屉；无横向滚动 |
| B1101 | PASS | list 340；bulk absolute 200/340；status-path 可见；split 双 pane |
| L1–L3 list-narrow 1100 | PASS | list 280px（`.list-column` 与 `.item-list` 同源）；bulk fixed left/right 16px、width/max-width 560px、z 46；status-path none；split divider/第三子节点 none；无横向滚动 |
| B961 | **FAIL** | list 280、次级 4 钮在场、toggle 隐藏、sidebar 非 fixed 均符合；但 `hasHScroll=true`：docScrollWidth 965 vs clientWidth 961（+4px） |
| D1–D7 drawer 960 | PASS | 默认 fixed + `translateX(-100%)`（rect.right=0）；toggle 显形（display flex、offsetWidth 50）；次级 4 钮 JS 收起、主操作组恒在；真实点击 toggle 展开（`data-sidebar-open=true`、scrim block）、scrim 点击关闭；bulk 流式 z 46 < scrim 47 < sidebar 48 |
| H1 | PASS | 首次进入 drawer 档 status-msg 提示「窄窗口下部分按钮已收起，可用命令面板调用全部操作」 |
| R1–R2 回归 1400 | PASS | 抽屉态复位（data-sidebar-open=false、toggle 隐藏）；reader 840/list 340/次级 4 钮全回/split 双 pane 恢复/bulk 回 absolute 锚定；无横向滚动 |

**B961 失败定性：实现缺陷（非探针问题）。** 诊断探针 `rig-diagnose-961.mjs` 扫描全部元素右缘，唯二越界者为 `.topbar-actions`（right 965.3px）及其内 `.btn`（设置钮，right 965.3px）——顶栏内容自然宽度在 961px 边界略超视口约 4.3px，触发文档横向滚动条；960px 次级钮收起后无溢出，1100px 无溢出。属纯外观缺陷（无内容丢失），建议后续修复顶栏 actions 弹性收缩（如 `min-width:0`/flex 收缩），本轮零源码修改守线不修。

**诚实披露**：`useNarrowTier` 未暴露到 `window`，tier 切换通过 DOM 副作用间接验证（JS 次级钮收起、data-sidebar-open、CSS 断点效果）；CDP 截图未使用；`D2` 首版断言过严（computed display 为 `flex` 而非 CSS 写的 `inline-flex`，按钮实际可见），已放宽为「display 非 none 且有尺寸」后通过。进程清理：`taskkill /PID 16452 /T /F`，残留 electron.exe 行数=0。

## 6. B961 修复轮（2027-01-01 09:42–09:43）

**修复方案**：`@media (max-width: 1100px)` 块内新增 `.sync-status-text { display: none; }`（布局类属性，与同块 `.status-path { display: none; }` 先例同族；同步圆点保留）。隐藏同步状态文本腾挪约 60–80px 余量，961px 边界顶栏不再溢出。

**踩坑**：首版修复尝试给 `.topbar` / `.topbar-actions` 加 `padding` / `gap` 收缩——触发 `breakpoints.test.ts` E41/E42 守卫（断点块禁 padding/margin/gap 声明，零间距刻度纪律）与 `comment-balance.test.ts` E38（iter-2 分区恰一对注释标记，修复说明注释亦计入）。改为 display-only 方案并删除修复注释后通过。

**验证**：`npm test` 2533 全绿 + `npm run typecheck` 干净 + CSS 注释平衡 442/442；`npm run build` 后重跑 rig 9226：**24/24 pass**，B961 实测 `docScroll=961/961`、`hScroll=false`，进程清理 `taskkill /PID 11560 /T /F` 残留 0。重打包 v0.41.0（setup 85,315,962 / portable 85,114,784，09:43），仅打包未装机。
