# expert-team-28 决策日志 — P0 两迭代验证轮

> 日期：2027-01-01 ｜ 前置：视觉专家三路审计（2027-01-01）+ 用户裁定「先只做 P0 两迭代（可达性 + 窄窗）验证后再扩」｜ 基线：v0.39.1（测试 2481 绿，装机版）

## 决策登记

- [2027-01-01] Phase 0 - 范围裁定（用户明示）：本轮仅 P0 两迭代——iter-1 v0.40.0 可达性地基（CR-11 模态焦点管理 / CR-10 错误披露重试 / CR-28 badge 对比度复验）+ iter-2 v0.41.0 窄窗响应式（CR-17）。P1（壳层收敛/加载态/分屏拖拽）与 P2（高对比/tooltip/onboarding 等）冻结，验证通过后再扩。密度全局化、--duration-slow、尺寸 token 补完仅在支撑断点实现时按需最小化触碰，不作独立目标。
- [2027-01-01] Phase 0 - 流水线纪律沿用：全串行（热区 global.css/App.tsx/overlay 计数钉），并发 ≤2；每迭代 S1 PRD → S2 设计 → 实现 → QA（六路门禁不信自报）→ 发布（bump+CHANGELOG+打包）；零新增 npm 依赖；global.css append-only；测试基线 2481 只增不减；DEF-1 注释平衡断言；仅打包不装机（装机/git 推送留收官用户裁定）；E:\tool\zsk 保护区零触碰。
- [2027-01-01] Phase 0 - 计数钉同步纪律（et27 漏补钉教训）：新增/删除 overlay 面、快捷键、palette 动作、icon 名时，同轮 grep 全仓计数并同步 batch 合同守卫与各钉面。
- [2027-01-01] Phase 0 - 避坑检索结论：主题检索命中 expert-team-22/23/26/27 历史轮次与本轮沉淀（知识库沉淀/2027-01-01_UI升级视觉专家分析与团队组建方案.md）；焦点陷阱/窄窗专项检索无历史坑命中，坑点以本轮沉淀五坑为准（append-only 注释闭合、计数钉漏同步、ViewerEditor hook 顺序 #310、rig 截图物理限制）。

## Phase 1 裁定（PM + 设计师文档核验后，2027-01-01）

- [2027-01-01] Phase 1 - 壳层口径以设计为准：DialogShell 覆盖 22 个 modal-mask 文件（23 DOM 点，VideoSaver 双遮罩）；ImageLightbox / SiyuanSyncPanel / OverflowMenu 三件非 modal-mask 家族不接入 DialogShell（保留既有先例）；QuickCaptureOverlay 非模态只规范初始焦点；ErrorBoundary 豁免（role="alert" + 聚焦「重新加载界面」，不做陷阱）。PRD §2.1「25 壳四件套」口径 superseded，QA 按 test-plan E10（22 文件）验收。overlayOpen 名单 25 项与 closeTopLayer 层序零改动。
- [2027-01-01] Phase 1 - CR-28 默认走修复分支（OQ-4 默认 B）：light 两枚实测 <4.5:1（主会话独立复算确认：video 4.45 / lock 4.15；dark 8.79 / 5.54 达标），只修 light 侧——`--badge-video-fg` 加深保同色相 + 新增 `--badge-lock-fg` token（不改 `--text-dim` 全局值）；dark 零触。修复后 contrast.test 五对全 ≥4.5:1 才闭项；豁免分支不取。
- [2027-01-01] Phase 1 - ErrorNotice L2 触发点清单定稿：保存、备份、思源同步、导入、导出、批量操作（关键操作失败）；L1/L3 分流与 DESIGN §4.1 一致，`run()` 单槽行为不变；重试仅可安全重入操作（保存/刷新类），破坏性操作（删除/清空）不提供重试；MarkdownEditor / SettingsDialog 局部错误接映射表 + 局部错误条。ErrorNotice 挂载 App 渲染区末尾，App 挂载计数 25→26（不入 overlayOpen 名单，计数守卫同轮同步标注豁免）。
- [2027-01-01] Phase 1 - iter-2 断点阈值裁定：DESIGN 的 1200/960/768 与主窗 minWidth 960 冲突（≤768 档不可达、768–960 仅 960 一点），iter-2 以 PRD §3.1 可达档为准——1280（阅读 compact）/ 1100（列表 280 + bulk 流式）/ 960（侧栏抽屉 + 分屏单 pane），820 否决、minWidth 960×600 保持；DESIGN §5 抽屉/覆盖层/useNarrowTier/breakpoints.ts 机制重映射到三档，test-plan E25–E33/E35/E36 阈值 iter-2 启动时同步修订。iter-1 不受影响。
- [2027-01-01] Phase 1 - 测试环境约束：仓库无 jsdom / @testing-library（vitest 纯 node 环境），test-plan §1 的 dialog-focus jsdom 运行时测试不可行——焦点运行时行为改由 rig CDP（端口 9225）真实键盘注入 + activeElement 序列日志验证；单元测试只做源码级守卫（dialog-shell / error-notice / contrast）。零新增依赖守线不变。
