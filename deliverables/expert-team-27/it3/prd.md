# it3 PRD — 基建（v0.39.0，expert-team-27 迭代 3/5）

> 日期：2026-12-29 ｜ 范围：DECISION-LOG 在册四项 CR-05（可观测）+ CR-03（轻量更新检查）+ CR-06（CI）+ D4（官网静态页）
> 决策承接：#1 零依赖自建 / #2 GitHub Releases 优雅降级 / D3 六要素预置 / D4 静态页

## 1. 背景与现状去重

- **CR-05 现状锚点**（实读）：仓库零日志落盘面（主进程仅 console.warn/error 数处）；渲染崩溃兜底 ErrorBoundary 已在册（it1 CR-07）且头注明示「it3 CR-05 日志落盘面接线后升级 reportError 通道——登记避免重复建设」；崩溃事件（render-process-gone/child-process-gone/uncaughtException/unhandledRejection）零捕获面。
- **CR-03 现状锚点**：it2 隐私政策明文「当前版本不含更新检查；后续版本如引入更新检查，将在此另行披露」——本轮兑现披露；仓库 URL 经 git remote origin 实读定位 `github.com/yijiweifeng/local-knowledge-base`（定位成功，占位常量免设）。
- **CR-06 现状锚点**：零 .github/ 目录（实读 ls 根目录零命中）。
- **D4 现状锚点**：零 site/ 目录；D3 六要素文案仅 DECISION-LOG 关键词在册（原文待本轮预置）。
- **钉面现状**（实读）：频道总数钉 95 双枚（batch3-contract-guards :86 / batch4-contract-guards :107）；batch1 推送频道钉 8 枚；overlayOpen 计数钉 25（shortcuts.test :1148 + batch6 canary :144 双钉）；设置面元数据钉（分区十一/行数 34/divider 9）；brand-legal-guards 版本钉 0.38.0。

## 2. 目标（用户价值）

出问题可排障（日志落盘本机）+ 有新版本可感知（手动检查三态反馈）+ 回归有门禁（CI 测试三步）+ 对外有脸面（官网单页含合规声明）。

## 3. 需求条目（验收口径）

- **AC-1 日志模块**：`src/main/app-logger.ts` 零依赖（node:fs）落盘 `userData/logs/app.log`；轮转=大小阈值 1MB + 保留 4 代（决策 #4 登记）；best-effort 零抛错；轮转纯函数单测可注入。
- **AC-2 崩溃钩子**：uncaughtException/unhandledRejection（process 级）+ render-process-gone（webContents 级）+ child-process-gone（**app 级**——Electron 33 类型实证「不含渲染进程」，接线位置实测修正见 §6）→ 日志落盘；既有崩溃面零触碰（纯监听加性）。
- **AC-3 渲染报错通道**：新频道 `kb:reportError`——main.tsx window error/unhandledrejection 监听 + ErrorBoundary componentDidCatch 升级（it1 登记兑现）三捕获面；fire-and-forget 零抛错包装；preload 白名单同步。
- **AC-4 更新检查**：主进程 GitHub Releases latest API（KB_RELEASES_API_URL 单一来源）+ semver 纯函数 + fetch 注入式单测（node 零网络）；三态 available/up-to-date/failed——failed 优雅降级仍给下载页入口（决策 #2）；UI 入口=关于面内嵌检查区（决策 #5：零新模态零新设置行——overlayOpen/设置元数据钉零触）；手动触发零后台轮询。
- **AC-5 隐私一致性**：legal-texts.ts 隐私政策同步披露更新检查出网面（api.github.com 仅手动触发零轮询零自升级）+ 崩溃日志本机落盘不上传（CR-05 同步）。
- **AC-6 CI**：`.github/workflows/ci.yml` 测试门禁三步（npm ci + typecheck + vitest）；pack 不上 CI（决策 #7：重+签名基建缺位）；ELECTRON_SKIP_BINARY_DOWNLOAD=1 轻量。
- **AC-7 官网**：`site/index.html` 单页零构建零依赖——下载区（Releases 同源）/FAQ/隐私政策全文（legal-texts 同源）/系统要求/D3 六要素预置；favicon 派生自 build/icon.ico 32px 条目（零新设计面）。
- **AC-8 钉受控更新**：频道钉 95→97 双钉同轮（五次受控登记实例，沿 C106 体例）；brand-legal 版本钉 0.38.0→0.39.0；overlayOpen 25/推送钉 8/设置元数据钉零触（零新模态零新行裁定自证）。
- **AC-9 基线**：测试只增不减（2439 → 2479）；typecheck 零错；零新增 npm 依赖；global.css 零触（438=438 守恒——关于面检查区复用既有类零新 CSS）。

## 4. 非目标（登记）

- 后台自动更新/自升级（D2 裁定轻量版——仅检查+引导下载页）。
- 日志上传/远程遥测（本地优先叙事——日志永不上传，隐私政策披露）。
- CI 打包产物发布（pack 不上 CI；发布 GitHub Releases 为用户动作，release-plan 登记）。
- 官网多页/构建链（单页零构建裁定；站点托管发布登记未尽事项）。
- mac/linux 崩溃面专项（钩子平台无关零特设；pack --win 本轮口径沿历轮）。

## 5. 范围修正登记

无（开工前实读去重通过；四项均 DECISION-LOG 在册真实缺口）。

## 6. 实测修正登记（child-process-gone 事件归属）

任务书表述「webContents render-process-gone、child-process-gone」——实测 Electron 33 类型定义：`render-process-gone` 为 webContents 级事件，`child-process-gone` 为 **app 级**事件（electron.d.ts :278，注释「不含渲染进程」）；webContents.on('child-process-gone') 类型不匹配（TS2769 首跑实证）。修正：render-process-gone 留 webContents 级（主窗），child-process-gone 接线 app 级（whenReady 内 process 钩子同址）——覆盖面语义不减（app 级涵盖全部子进程）。