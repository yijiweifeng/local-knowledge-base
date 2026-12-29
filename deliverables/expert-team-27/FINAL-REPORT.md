# expert-team-27 收官报告 — 批次一「发版阻塞面」施工轮（第十轮）

> 日期：2026-12-29 ｜ 前置：expert-team-26 审计（FINAL-REPORT + improvement-list CR-01..CR-34 + research-evidence）｜ 用户裁定：「全按推荐」（D1-D5，见 DECISION-LOG.md）
> 范围：批次一 P0 九项中实施八项；CR-02 代码签名按 D1 暂缓（信任面缓解由 D4 官网+关于面版本承载），台账在册。

## 1. 执行摘要

批次一三迭代串行闭合：it1 v0.37.0 体验硬伤三连（CR-07/08/09，主会话自施工）→ it2 v0.38.0 品牌与法务（CR-01/CR-04+关于面，代理施工+门禁核验）→ it3 v0.39.0 基建（CR-05/CR-03/CR-06+D4 官网，代理施工+门禁核验）。**测试基线 2410 → 2479（+4 文件 +69 例）只增不减；零新增 npm 依赖全线守线**；三版打包齐备（仅打包不装机，装机留用户裁定）。

## 2. 迭代闭合台账

### it1 v0.37.0 — 体验硬伤三连（CR-07/08/09）｜ IS_PASS
- **施工**：ErrorBoundary 渲染兜底（main.tsx 包裹）；window.confirm 家族模态化（10 调用点/6 文件全转换，confirm-dialog.ts 信号源+回退承载件——既有 node 测试零改动）；ItemList 四分支键盘可达（listbox/option/data-kb-row + 方向键/Home/End/Enter/Space，keyboardNavRef 门控零回归）。
- **验证**：149 文件 / 2427 例全绿；typecheck 零错；CSS 注释平衡 437=437；打包 setup 85,321,990 B + portable 85,098,587 B。
- **钉面**：overlayOpen 23→24 四处同步 + batch6 双钉同轮（C106 同类第六实例）。
- 文档：it1/{prd,design,test-report,release-plan}.md。

### it2 v0.38.0 — 品牌与法务（CR-01 + CR-04 + 关于面·决策 #3）｜ IS_PASS
- **施工**：scripts/generate-app-icon.mjs（零依赖 PNG/ICO 生成）→ build/icon.ico（16/32/48/256）+ win.icon 接线（构建日志「default Electron icon」警告消除实证）；托盘常量再生逐字节一致（零改动仅头注登记）；LICENSE MIT © 2026 yijiweifeng + THIRD-PARTY-NOTICES.md + 隐私政策（legal-texts.ts vendored）；AboutDialog（版本号 vite define 注入零新 IPC + 隐私 + 第三方声明，设置面「关于」分区入口）。
- **验证（主会话独立复核）**：150 文件 / 2439 例全绿；typecheck 零错；pack 重跑 EXIT=0 产物在场；CSS 平衡 438=438；钉 24→25 双钉同轮（第七实例）。
- **决策登记**：signAndEditExecutable true 实测失败（winCodeSign darwin 符号链接特权墙——跨平台面，原注释归因修正）回退 false；exe 本体图标嵌入待签名基建，NSIS 安装器图标不受影响；镜像探测零网络依赖（双缓存命中）。
- 文档：it2/{prd,design,test-report,release-plan}.md。

### it3 v0.39.0 — 基建（CR-05 + CR-03 + CR-06 + D4 官网）｜ IS_PASS
- **施工**：app-logger.ts（零依赖日志，1MB 阈值+保留 4 代轮转，best-effort 零抛错）+ 崩溃钩子四面（render-process-gone webContents 级 / child-process-gone **app 级** / uncaughtException / unhandledRejection——记录后继续运行）+ kb:reportError 渲染报错通道（ErrorBoundary it1 登记兑现升级）；update-check.ts（semver 纯函数+fetch 注入；GitHub Releases latest API 单源 constants.ts；三态降级——有新版引导下载页/已最新/失败仍给下载页；关于面内嵌检查区零新模态）；.github/workflows/ci.yml（测试门禁三步，pack 不上 CI）；site/index.html（下载+FAQ+隐私+系统要求+D3 合规六要素预置，favicon 自 icon.ico 派生）。
- **验证（主会话独立复核）**：153 文件 / **2479 例全绿**；typecheck 零错；产物 setup 85,309,025 B + portable 85,107,841 B 在场；CSS 438=438 零触；频道钉 **95→97** batch3/batch4/it3 三处互证（五次受控登记）；官网六要素与 URL 单源一致性抽查通过。
- **决策登记**：DECISION-LOG #4-#8 在册（轮转策略/更新入口/仓库 URL git remote 实读成功/CI 范围/新频道两枚全 invoke 零推送）。
- 文档：it3/{prd,design,test-report,release-plan}.md。

## 3. 勘误登记（沿 expert-team-26）

- et26 报告正文「20 处 window.confirm」为 grep 行数口径（含注释行）；**调用点实数 10 处/6 文件**（store ×4 / BackupDialog / BulkActionBar / HistoryPanel / SettingsDialog ×2 / commands ×1——it1 机械 grep 实证）。报告以机械口径为准，本条为正文口径勘误。

## 4. 批次二/三展望（不在本轮范围）

- 批次二（体验打磨与数据安全感叙事）：CR-10 错误披露重试、CR-15 余量（关于面已提前承接版本号显示面）、CR-20 剪藏合规应用内文案（D3 已预置官网）、焦点管理审计、autosave、onboarding 等。
- 批次三（生态观望位）：Web/PWA、API 雏形。
- 遗留台账：CR-02 签名（待用户量起再评，D1）；exe 本体图标（待签名基建）；mac/linux 图标面；release/ 历史产物清理（P2）。

## 5. 收官纪律对账

- 零 git 提交（轮内纪律，收官询问用户裁定）；仅打包不装机（装机需用户确认）；E:\tool\zsk 保护区零触碰；不关机。
- 用户裁定待决项：①装机（v0.39.0 或指定版本）②git 提交/推送 ③GitHub Releases 发布（it3 更新检查源，tag 形态 v0.39.0 已兼容）④官网 site/ 部署落点（文件已备）。
- 运行时走查面（rig 登记）：更新检查真实网络可达性（api.github.com 国内）、崩溃钩子运行时触发、关于面视觉核验、官网浏览器目检。

## 6. 裁定执行与关键发现（收官后附记，2026-12-29）

用户「按推荐」裁定四项，执行结果（DECISION-LOG #9-#12 详载）：

1. **装机 v0.39.0 完成**：三证全绿（注册表翻转 / asar 字节同一 / config 零损）；装机版=v0.39.0；启动留用户。
2. **git 完成**：908b48d（源码面）+ 5933f80（交付物归档）+ 06bb15e（官网迁移）→ origin/main；tag v0.39.0 已推；后置零脏零 ahead。
3. **GitHub Releases 已创建但受 private 制约**：v0.39.0 release（id 502435827）+ 双产物上传字节一致——**仓库为 private（免费计划）**：release 页对公众不可见；更新检查 API 对私仓未认证 404 → 应用内检查必然降级。**仓库转公开=免费分发定位前置，待用户裁定**（未擅自变更）。
4. **官网部署受阻同因**：site/→docs/ 迁移已提交（Pages /docs 标准路径，README 同步）；Pages 启用 422（private+免费计划）；转公开后可一键启用。

## 7. v0.39.1 修复轮附记（2026-12-29，收官后装机版实测报告 #310）

装机 v0.39.0 后用户实测报告「新建笔记点击报错」（ErrorBoundary 兜底 React #310）。**根因** = ViewerEditor `!ready`/`!selected` 早退之后仍挂 6 枚打字机族 hook（expert-team-25 it4 遗留，v0.34.0 引入）——未选中笔记时早退跳过、新建笔记后全量执行，hook 数随早退路径变化 = "Rendered more hooks"。**修复** = 6 hook 整块上移至早退前（hook 体零 selected 派生依赖，语义零变化）+ viewer-hook-order-guard 静态守卫钉（+2 例，**2479→2481 全绿**）+ dev rig CDP 探针实测复验（复现→修复后零异常，新建全链路通）。**附带补钉**：it3 官网钉 5 例 site/→docs/ 迁移（决策 #12）漏同轮补钉——上轮迁移提交推送后未复跑全量（流程缺口，教训：移动/迁移类提交推送前必须复跑全量）；版本钉 0.39.0→0.39.1 受控同步。**装机 v0.39.1 三证全绿**（注册表 0.39.1 / asar 字节同一 / config 811B 零损），启动留用户；git 提交推送 + tag 登记 DECISION-LOG #13。