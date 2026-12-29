# it3 设计 — 基建（v0.39.0）

## §1 数据流（store.ts 零触碰红线延续）

- **日志链**：崩溃/异常事件（process 级 + webContents 级 + app 级）→ app-logger（模块级引用 appLogger，mainWindow/configStoreRef 同族模式）→ appendFileSync userData/logs/app.log；渲染层报错经 kb:reportError invoke → ipc-handlers ctx.logger.error 同链落盘。全链 best-effort 零抛错。
- **更新检查链**：AboutDialog「检查更新」按钮（组件本地瞬态——C83/C88 先例族，store/信号源零触碰）→ kb.checkUpdate → update:check invoke → checkForUpdate(app.getVersion(), fetchLatestReleaseTag) 纯函数三态 → 结果近场呈现；「前往下载页」= window.open(downloadUrl) → 既有 setWindowOpenHandler 外链链 shell.openExternal（零新频道）。
- **降级面**：failed 态结果 data 面承载（非错误信封）——downloadUrl 恒在位；AboutDialog catch 面（invoke 极端失败）回落 KB_RELEASES_PAGE_URL 常量同源降级。

## §2 新增模块

| 文件 | 职责 | 纪律 |
|---|---|---|
| `src/main/app-logger.ts` | 日志器：三级别 + 大小轮转（1MB×4 代）+ 截断防御 | 零 electron import（node:fs/node:path）；needsRotation/rotationPlan 纯函数可注入；best-effort 全链吞错 |
| `src/main/update-check.ts` | 更新检查：parseSemver/isNewerVersion 纯函数 + checkForUpdate 注入入口 + fetchLatestReleaseTag 生产 fetcher | 零 electron import（vitest node 直接消费）；fetch 注入式零网络断言；AbortController 超时 10s |
| `.github/workflows/ci.yml` | CI 门禁三步 | 零仓库依赖；ELECTRON_SKIP_BINARY_DOWNLOAD=1；pack 不上 CI（决策 #7） |
| `site/index.html` + `site/favicon.png` | 官网单页 + 图标 | 零构建零依赖（内联 style 零外链 script/stylesheet）；favicon 派生自 build/icon.ico 32px 条目（零新设计面） |
| 测试三件 | app-logger.test（轮转纯函数+真目录回环——config-store.test mkdtemp 先例）/ update-check.test（semver+三态注入）/ it3-contract-guards.test（频道钉自证+接线面+CI+site 锚点） | 40 例增绿 |

## §3 接线清单（受控钉同步 + 白名单）

1. **shared/constants.ts**：KB_REPO_OWNER/KB_REPO_NAME/KB_RELEASES_API_URL/KB_RELEASES_PAGE_URL 四常量（git remote 实读定位——三端同源：main/update-check + AboutDialog 回落 + site）。
2. **shared/ipc.ts**：IPC.ReportError 'kb:reportError' / IPC.UpdateCheck 'update:check'（命名规范 ^[a-z]+:[a-zA-Z]+$ 合规——report-error 连字符形态不合规范，camelCase 定稿）+ ReportErrorPayload/UpdateCheckResult 载荷类型 + KbApi 两方法。
3. **preload/index.ts**：白名单两枚转发（noteDecrypt 后插位）。
4. **main/ipc-handlers.ts**：AppContext.logger 必选面 + 两 handle 注册（file 尾——srs/note-crypto 域后）；reportError 截断（message 1000/stack 4000——LOG_* 常量同源）。
5. **main/index.ts**：whenReady 日志实例化（局部 const logger 直传 ctx——零可空收窄）+ process 两钩子 + app child-process-gone；createWindow webContents render-process-gone；ctx.logger。
6. **renderer**：api/kb.ts 两包装（reportError fire-and-forget try/catch 零抛错；checkUpdate 拆信封）；main.tsx window 两监听（挂载前安装——捕获面先于组件树）；ErrorBoundary componentDidCatch 升级（it1 登记兑现）；AboutDialog 更新检查区（about-section/form-row/btn/form-hint 既有类复用——global.css 零触 438=438 守恒）。
7. **受控钉**：batch3/batch4 频道总数钉 95→97 同轮（五次受控登记实例沿 C106 体例）；brand-legal 版本钉 0.38.0→0.39.0；**零触自证**：overlayOpen 25（零新模态）/batch1 推送钉 8（零推送频道）/设置元数据钉（零新行）/global.css（零新类）。

## §4 文案面（verbatim 登记）

「检查更新」「正在检查…」「前往下载页」；三态消息：「发现新版本 {tag}（当前 v{cur}），请前往下载页获取。」/「已是最新版本（v{cur}）。」/「检查更新失败：网络不可达或服务暂不可用，您仍可以前往下载页手动下载。」；隐私政策新增段「更新检查（您在「关于」中点击「检查更新」时，向 GitHub api.github.com 请求最新版本号——仅您手动触发，零后台轮询，零自动升级）」+ 无遥测段增句「崩溃与错误日志仅写入本机应用数据目录的 logs 文件夹（用于本地排障），永不上传。」；官网六要素声明（用户主动/本地/个人学习/留出处/禁批量/版权提示——D3 预置原文）。

## §5 落位

- 日志目录：userData/logs/（与 kb/index/engines 同族应用数据子目录——APP_NAME 同源纪律）。
- 更新检查入口：关于面内嵌（决策 #5——任务书「建议设置面或状态栏既有披露族；优先避免新模态」倾向采纳：关于面 = 设置面「关于」分区入口的二级面，语义归属自然；状态栏披露族 = 一次性 statusMessage 不适合三态可复查面）。
- 官网下载区：GitHub Releases 列表页（与 CR-03 KB_RELEASES_PAGE_URL 同源）；未签名信任说明预置（D1 缓解面——开源 MIT + 版本透明）。