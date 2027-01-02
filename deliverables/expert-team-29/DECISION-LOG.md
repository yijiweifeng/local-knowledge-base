# expert-team-29 决策日志 — P1 两迭代升级轮

> 日期：2027-01-01 ｜ 前置：expert-team-28 P0 两迭代验证通过（v0.41.0 装机三证全绿、git 42a189f 推送）+ 用户「提交/推送，然后按照团队继续进行 UI 升级」｜ 基线：v0.41.0（测试 2533 绿，装机版）

## 决策登记

- [2027-01-01] Phase 0 - 范围裁定：本轮 P1 两迭代——iter-1 v0.42.0 壳层收敛 + 加载态（CommandPalette/QuickSwitcher 双实现合并单壳、ViewerEditor/SettingsDialog 拆面评估、加载态 CR-25 骨架/spinner 统一 + QuickSwitcher 空态 CR-24）+ iter-2 v0.43.0 分屏把手拖拽（CR-30，现只读 50/50）。P2（高对比/forced-colors、tooltip、onboarding、CR-29 图谱键盘遍历、CR-34 列表手动排序拖拽、CR-31 大库性能台账）继续冻结，本轮收官后另行裁定。et-26 清单 P1/P2 原始标号与本轮口径不一，以本日志为准：CR-10/11/17/28 已在 et-28 闭合。
- [2027-01-01] Phase 0 - 流水线纪律沿用（et-28 不变）：全串行（热区 global.css/App.tsx/overlay 计数钉），并发 ≤2；每迭代 S1 PRD → S2 设计 → 实现 → QA（六路门禁不信自报）→ 发布（bump+CHANGELOG+打包）；零新增 npm 依赖；global.css append-only（只在 EOF 追加分区）；测试基线 2533 只增不减；DEF-1 注释平衡断言（当前 442=442）；仅打包不装机（装机/git 推送留收官用户裁定）；E:\tool\zsk 保护区零触碰；iter-1 未 IS_PASS 不启动 iter-2。
- [2027-01-01] Phase 0 - 计数钉同步纪律：新增/删除 overlay 面、快捷键、palette 动作、icon 名时，同轮 grep 全仓计数并同步 batch 合同守卫与各钉面（brand-legal-guards 版本钉 0.41.0→0.42.0→0.43.0 同轮受控同步）。
- [2027-01-01] Phase 0 - 基线复证（2027-01-01 实跑）：npm test 160 文件 / 2533 用例全绿；npm run typecheck 零错误；CSS 注释平衡 442 open / 442 close（python -I 计数）；package.json version 0.41.0。
- [2027-01-01] Phase 0 - 避坑检索结论（主题 + 专项，命中即停）：主题检索命中 `知识库沉淀/2027-01-01_UI升级视觉专家分析与团队组建方案.md`（迭代序原定 iter-3 v0.42.0 壳层收敛+加载态）；专项查询「分屏拖拽 踩坑 根因」无历史命中（无历史坑）；「加载态 skeleton 踩坑 根因」「DialogShell 壳层收敛 踩坑 根因」命中同一沉淀五坑——① global.css append-only 堆叠改动易触发 DEF-1 注释提前闭合（只在 EOF 追加分区 + 平衡断言守门）② overlay/shortcut/palette/icon 计数钉多处同步漏一处即门禁红 ③ ViewerEditor 早退后挂 hook 致 React #310（拆面时 hook 块整块上移至早退前 + viewer-hook-order-guard 守卫钉）④ rig 截图物理限制（CDP 真实键/鼠标事件探针验行为，不伪造截图）。本轮加载态/拆面/拖拽设计均须对齐上述四坑。
- [2027-01-01] Phase 0 - 现状实测锚点（Phase 1 输入）：分屏 `.viewer-panes`（App.tsx:560）+ 裸 `<div className="split-divider" />`（:564），`data-split-ratio={split.ratio}` 只读；`tab-state.ts` `setSplit` 已支持 ratio 补丁、clamp [0.2, 0.8]（SPLIT_RATIO_MIN/MAX）、非有限数回落 0.5——拖拽可复用，无需新状态面；ImageLightbox（lightbox-mask）/ SiyuanSyncPanel（非模态右侧抽屉）/ OverflowMenu（fixed 下拉纯展示）三件 et-28 裁定不接入 DialogShell，iter-1 壳层收敛不得推翻该先例；加载态现为各处轻文本（loading ≠ empty 语义区分：ItemList「加载中…」、AiPanel「正在思考…」、QueryBlock「正在检索…」），零 skeleton/spinner——CR-25 须统一口径不破坏 loading≠empty 区分。

## Phase 1 裁定（PRD + DESIGN + test-plan 核验后，2027-01-01）

- [2027-01-01] Phase 1 - 壳层收敛形态（OQ-1）：采 DESIGN 方案 B——新增 `PaletteListBox.tsx` 共享组件（壳 + 输入框 + 键盘导航 + 列表容器 + 空态插槽），数据构建与行渲染归调用方；PRD 推荐的纯 hook 方案（A）不取（输入框 JSX 亦重复，hook-only 收敛不彻底）。DialogShell 零触；TYPE_LABEL 不上移（既有同口径副本先例）。
- [2027-01-01] Phase 1 - 加载态站点形态（OQ-2 扩展）：以 DESIGN §2.3 为准——ItemList list 骨架（4 行）、ViewerEditor block 骨架、QueryBlock spinner、ReviewView list 骨架（3 行）、AiPanel 保持轻文本（流式短时等待，容器 aria-busy）。PRD R-L2 的 ViewerEditor/ReviewView spinner 分配 superseded。骨架行数分歧消除：ItemList=4、ReviewView=3。
- [2027-01-01] Phase 1 - 拆面深度（OQ-3/OQ-4）：SettingsDialog hook 块整块上移至早退前 + 新守卫钉（settings-hook-order-guard，早退后零 hook + 早退前 useCallback ≥30）为必修硬任务；行渲染抽取做最小单件（presentational，零 hook）。ViewerEditor 纯件外移采纳（isMediaSrc/computeViewerSelectionAnchor/groupRenderUnits 等无状态件落 lib/viewer-*.ts；MediaImage 外移可选）；主组件早退结构零动。K1 hook 序隐患为本轮实测新发现，修复优先于拆面。
- [2027-01-01] Phase 1 - 拖拽落盘（OQ-5）：采 A——拖拽中只写会话镜像 setSplitInSession，pointerup/pointercancel 一次性 setSplitEnabled 落盘；拖拽中零 prefs 写。pointercancel 回滚拖拽前 ratio 并落盘回滚值。
- [2027-01-01] Phase 1 - 键盘步进（OQ-6）：采 DESIGN ±0.02（Arrow）/ ±0.10（Shift）/ Home→0.2 / End→0.8；PRD 的 PageUp/PageDown 与 0.05 步长不采。clamp 一律归 setSplit 纯核，把手层零自写界值常量。
- [2027-01-01] Phase 1 - 窄窗守卫（OQ-7）：采 A——≤1100 与 ≤960 档均禁用拖拽（与 CSS 单 pane 退化同源）；SplitDivider 消费 useNarrowTier()，JS 守卫防键盘焦点落不可见把手。
- [2027-01-01] Phase 1 - QuickSwitcher 空态两分支（DESIGN §3）：采纳——无匹配分支（「无匹配的笔记」/「可输入笔记标题任意字符」/ 无 CTA）+ 空库分支（「暂无笔记」/「新建一条笔记开始记录」/「新建笔记」CTA 经 run(createBlankNote) 先例）；裸 div 退役，.palette-empty 槽位类保留。
- [2027-01-01] Phase 1 - 测试环境约束：仓库无 jsdom/@testing-library——单元测试只做源码级守卫 + 纯函数（split-drag / tab-state）；运行时行为由 CDP rig 验证（9225 焦点回归 / 9226 窄窗对照 / 9227 拖拽走查，预检 netstat 空闲 + 独立 user-data-dir）。零新增依赖守线不变。
- [2027-01-01] Phase 1 - 流程事件披露：Phase 1 派发两轮——首轮双代理虚报完成未落盘（磁盘实测零文件）；重派轮双代理实际落盘 prd.md/DESIGN.md 后被用户停摆，test-plan.md 未及写。主会话接管：核验两份成品合格、亲笔补齐 test-plan.md 并落本裁定。实现轮沿用六路门禁不信自报，代理产物一律磁盘实测核验。

## Phase 2 实现轮登记（2027-01-01，主会话亲作）

- [2027-01-01] iter-1 v0.42.0 闭合：162 文件 / 2546 用例全绿（基线 2533，+13）；typecheck 零错；CSS 445/445；版本钉同轮同步；pack exit 0（setup 85,316,731 / portable 85,115,546）。实现期 8 处既有守卫红全数受控修复（token 计数钉 / dialog-shell 名单迁移 / 注释字面量误触 ×2 / comment-balance 段界 / commitPort 检查范围 / breakpoints 花括号配对）——详见 it1/test-report.md §3。
- [2027-01-01] iter-2 窄档守卫形态裁定（轮中，rig 兼容性驱动）：原方案「list-narrow/drawer 档 return null」会破坏 et28 窄窗既有面——① 既有 1100 档 `:nth-child(3)` 退化规则依赖 divider 在 DOM 中占位（return null 后 paneB 滑为 nth-child(2) 漏隐藏）；② et28 rig 旧探针 24 条断言要求窄档 dividerDisplay === 'none'（元素缺席则 null ≠ 'none' 回归）。改采「元素保留 DOM + 处理器摘除 + tabIndex -1 + aria-hidden」JS 守卫 + 既有 CSS display:none 双保险语义不变，et28 断言零回归。K1 hook 序纪律同步改为「零条件早退，hook 数恒定」。
- [2027-01-01] iter-2 rig D6 实测驱动修复：≤1100 单 pane 全宽——paneA `flex: 0 0 calc(var(--split-ratio) * 100%)` 零 grow 致窄档单 pane 530/680 空白带（rig 9227 D6 实测捕获）；iter-2 分区内补 `@media (max-width: 1100px) { .viewer-panes > .viewer:first-child { flex: 1 } }`（既有 et28 1100 块零触——append-only），复跑 D6 paneA=680/680 全宽验证通过。
- [2027-01-01] iter-2 rig 9227 走查结果：7/7 断言全过（D1 拖拽实时+宽度跟踪+is-dragging / D2 clamp 0.2/0.8 / D3 reload 持久化 0.78 恢复 / D4 键盘 ±0.02/±0.10/Home/End / D5 pointercancel 回滚（合成 PointerEvent 派发——CDP 无 pointercancel 注入面，pointerId 经注入监听捕获，诚实登记）/ D6 960 隐藏单 pane 全宽 / D7 1400 恢复双 pane）；Browser 域 -32601 退 Emulation 视口覆盖（历史坑同口径）；进程清理 taskkill 残留 0。
