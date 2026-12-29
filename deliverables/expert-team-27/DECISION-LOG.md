# expert-team-27 DECISION-LOG（第十轮 · 批次一「发版阻塞面」· 商用发版质量施工轮）

**开工**：2026-12-29，用户裁定「全按推荐」（对 expert-team-26 审计五项决策点 D1-D5）。
**范围**：批次一 P0 九项中实施八项；CR-02 代码签名按 D1 推荐暂缓（信任面缓解由 D4 官网承接），台账在册。
**纪律**：零新增 npm 依赖（本轮全部选零依赖路线：自建日志/轻量更新走 Node https+既有外链）；仅打包不装机（装机留用户确认）；测试基线 2410 只增不减；typecheck 零错；DEF-1 注释平衡守恒；频道数钉受控登记。

## 用户裁定登记（2026-12-29，「全按推荐」逐条落定）

| # | 决策点 | 裁定（推荐项） | 施工落点 |
|---|---|---|---|
| D1 | 代码签名 | **暂缓**+信任面缓解（下载页说明+版本透明），台账在册待用户量起再评 | CR-02 不施工；缓解面=it3 官网+关于面版本 |
| D2 | 更新通道 | **轻量版**：应用内检查版本→比对→引导打开下载页（零服务器零依赖） | it3 CR-03 |
| D3 | 剪藏合规文案 | 采纳「用户主动/本地/个人学习/留出处/禁批量/版权提示」 | 批次二 CR-20（本轮仅官网文案预置合规声明） |
| D4 | 官网落地页 | 启动轻量静态页（下载+FAQ+隐私政策+系统要求） | it3 附 site/ |
| D5 | LICENSE 语义 | **MIT**（与 GitHub 仓库状态一致，消除 private 冲突） | it2 CR-04 |

## 迭代结构（串行，版本单调）

- **it1 v0.37.0 体验硬伤三连**（主会话自施工）：CR-07 ErrorBoundary + CR-08 window.confirm 家族模态化（20 处/7 文件）+ CR-09 列表行键盘可达。热区：store.ts / ItemList.tsx / 浮层体系。
- **it2 v0.38.0 品牌与法务**（派发施工代理，主会话门禁核验）：CR-01 图标与品牌资产（生成 .ico/tray PNG+builder 接线，ELECTRON_BUILDER_BINARIES_MIRROR 探测）+ CR-04 法务三件套（LICENSE MIT/THIRD-PARTY-NOTICES/隐私政策内嵌关于面+README）。
- **it3 v0.39.0 基建**（派发施工代理，主会话门禁核验）：CR-05 可观测（自建日志落盘+崩溃事件捕获+renderer 报错通道，零依赖）+ CR-03 轻量更新检查（GitHub latest releases API+版本比对+引导下载页）+ CR-06 CI workflow + D4 官网静态页 site/。

## 决策与偏差登记

- #1（2026-12-29，开工）：CR-05 选**零依赖自建**而非 electron-log——用户「商业化基建允许必要新依赖」裁定下两案皆在推荐域，取零依赖案以守红线（Sentry 因要求 Electron ≥35 直接排除，本品 33）。偏差风险：自建日志轮转简单场景下功能等价，披露于 PRD。
- #2（2026-12-29，开工）：CR-03 更新源=GitHub Releases（api.github.com latest）——国内可达性弱时优雅降级「检查失败→引导下载页」，不阻塞；发布 GitHub Releases 为用户动作（release-plan 登记）。
- #3（2026-12-29，开工）：关于面（版本号+隐私政策+第三方声明入口）随 it2 CR-04 落地，提前承接 CR-15 的版本号显示面（批次二项部分提前，登记避免重复建设）。
- #4（2026-12-29，it3 施工）：CR-05 轮转策略=**大小阈值 1MB + 保留 4 代轮转件**（app.log + .1~.4 共 5 文件封顶；`src/main/app-logger.ts` 纯函数 needsRotation/rotationPlan 单测可注入）；best-effort 零抛错纪律（日志永不崩溃应用）。崩溃钩子策略=**记录后继续运行**（笔记应用可用性优先——单发 uncaughtException/unhandledRejection 不杀进程）。
- #5（2026-12-29，it3 施工）：CR-03 更新入口=**关于面内嵌检查区**（零新模态零新设置行——overlayOpen 25 钉与设置面元数据钉零触；任务书「优先避免新模态」倾向采纳）；触发面=手动按钮（零后台轮询——本地优先叙事）；下载页引导复用既有 setWindowOpenHandler 外链链（window.open → shell.openExternal，零新频道）。
- #6（2026-12-29，it3 施工）：CR-03 仓库 URL 定位=**git remote origin 实读** `github.com/yijiweifeng/local-knowledge-base`（定位成功，占位常量免设）；单一来源 shared/constants KB_REPO_OWNER/KB_REPO_NAME 三端同源消费（main/update-check + AboutDialog 降级回落 + site/index.html）。
- #7（2026-12-29，it3 施工）：CR-06 CI 范围=**测试门禁三步**（npm ci + typecheck + vitest）；**pack 不上 CI**（重且签名基建缺位——signAndEditExecutable false 回退在册 it2 test-report §3）；ELECTRON_SKIP_BINARY_DOWNLOAD=1 轻量（vitest 纯 node 面零启动 electron）。
- #8（2026-12-29，it3 施工）：新频道清单=**两枚** kb:reportError（渲染层报错通道 CR-05）/ update:check（更新检查 CR-03）——频道总数钉 **95→97** batch3/batch4 双钉同轮受控同步（五次受控登记实例，沿 C106 体例）；零推送频道（batch1 推送钉 8 枚零触）；preload 白名单同步两枚。

## 裁定执行（2026-12-29，收官后用户「按推荐」四项）

- **#9 装机 v0.39.0：完成**——Stop-Process 实例清零（3 进程）→ NSIS /S 静默 → 三证全绿（注册表 DisplayName/DisplayVersion 0.36.0→0.39.0 / asar 4f738baf… 与 win-unpacked 字节同一 / config 811B 在册零损）；装机≠启动，启动留用户。装机版=**v0.39.0**。
- **#10 git：完成**——908b48d（源码面 v0.37.0→v0.39.0）+ 5933f80（et26+et27 交付物归档）+ 06bb15e（官网目录迁移）推送 origin/main（ab35be0..06bb15e）；tag v0.39.0 推送；后置零脏零 ahead；release/ 不入库先例延续。
- **#11 GitHub Releases：已创建但受 private 制约**——v0.39.0 release（id 502435827）经 API 创建，双产物上传 201（setup 85,309,025B / portable 85,107,841B，与本地字节一致）。**关键发现：仓库 private（免费计划）**——release 页面对公众不可见；更新检查 API 对私仓未认证请求 404 → 应用内检查必然走降级路径且下载页同样不可见。**仓库转公开 = 免费分发定位的前置条件，待用户裁定**（未擅自变更可见性）。
- **#12 官网部署：受阻同因**——site/ → docs/ 迁移已提交推送（GitHub Pages /docs 标准路径，README 三处引用同步；D4「附 site/」口径以本条为准偏差登记）；Pages 启用 API 拒绝 **422（private 仓库 + 免费计划不支持）**。转公开后可一键启用（source: main /docs）。

## v0.39.1 修复轮（2026-12-29，收官后装机版实测报告）

- **#13 装机版实测缺陷 React #310 诊断-修复-验证-装机闭合**——用户报告「新建笔记点击报错」（ErrorBoundary 兜底 Minified React error #310）。**诊断**：dev rig（KB_RIG=1 临时补丁：隔离 userData + CDP 9225 端口，用后已还原零残留）+ CDP 探针确定性复现（空库 → 点击新建笔记 → exceptionThrown「Rendered more hooks than during the previous render」+ hook 序 warning 双证据）。**根因** = ViewerEditor `!ready`/`!selected` 早退（:715/:722）之后仍挂 6 枚打字机族 hook（viewerMainRef/twRaf/updateTypewriter/scheduleTypewriter + 2 effects，expert-team-25 it4 遗留）：未选中笔记时早退路径跳过这 6 枚，新建笔记后 selected 非空全量执行 → hook 数随早退路径变化即崩溃；缺陷引入于 v0.34.0（早退后追加 hook 违规），非本轮施工引入。**修复** = 6 hook 整块上移至早退之前（hook 体仅引用 bodyRef/focusMode/body，零 selected 派生依赖，打字机语义零变化）+ hook 序纪律注释钉。**验证**：rig 探针复跑零异常零 warning + 新建全链路通（viewer/textarea 在场核验）；typecheck 零错；vitest **2479→2481**（+2 viewer-hook-order-guard 守卫例——「早退后零 hook」静态钉，C106 同类结构性违规钉体例）。**附带发现 = it3 官网钉 5 例 site/→docs/ 迁移（决策 #12）补钉漏同轮**——上轮迁移提交推送后未复跑全量（流程缺口），本轮补钉（教训登记：移动/迁移类提交推送前必须复跑全量测试）。版本钉受控同步 0.39.0→0.39.1（brand-legal-guards 同轮）。**装机 v0.39.1 三证全绿**（HKLM 注册表 0.39.0→0.39.1 / asar 1E891FDC… 与 win-unpacked 字节同一 / config 811B 零损）；装机≠启动，启动留用户。
- **#14 仓库转公开裁定执行（2026-12-29 用户裁定「转公开（推荐）」）**——API PATCH visibility=public 已生效（private:false / visibility:public）；Pages 启用成功（source main /docs，html_url = https://yijiweifeng.github.io/local-knowledge-base/，首构建队列中）；#11/#12 三收益同源解锁 = Release 公众可见 / 应用内更新检查恢复（私仓 404 消除）/ 官网 Pages 落地。**遗留待网络恢复**：git push main+tag（github.com:443 波动中而 api.github.com 可达——refs API 无法指向远端不存在的对象，git 协议推送不可绕过，后台重试循环值守）+ v0.39.1 Release 创建与双产物上传（tag 推达后执行）。**遗留闭合（同日夜间，网络间歇恢复窗口抢推）**：push main `66293e0..9ea1849` + tag v0.39.1（`073210a`）推达远端实证；Release **id 502465885** 创建、双产物上传 state=uploaded 字节一致（setup 85,310,486 / portable 85,109,300，与本地构建同一）——#11 private 制约全解除态（Release 公众可见/更新检查 latest API 可达/Pages built）。