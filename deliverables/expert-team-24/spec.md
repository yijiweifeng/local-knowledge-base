# Spec - LocalKnowledgeBase 链接下载多平台扩展 v0.30.0

> 生成日期：2026-12-26
> 基于：PRD（许清楚）+ 架构文档（高见远）+ UIUX（颜好看），均在 deliverables/expert-team-24/
> 状态：已确认（用户 2026-12-26 确认三文档，进 Spec）
> 迭代：expert-team-24 ｜ 编排者：大湾区靓仔

---

## 1. 产品定义

- **一句话描述**：在现有 yt-dlp 链接下载链路上扩展抖音/小红书等多平台支持，抖音默认无水印下载入库，沿用 VideoSaver 粘贴入口，零新增依赖。
- **目标用户**：25-45 岁知识工作者/内容收藏者，本地维护笔记库，日常在抖音/小红书消费短视频，希望「刷到即收藏、收藏即入库」。
- **核心问题**：现有下载链路对国内主流短视频平台静默失败——能下的没告诉用户能下，不能下的没告诉用户为什么（英文报错天书）。

## 2. MVP 范围（锁定——不在此列表的功能一律不做）

| 优先级 | 功能 | 验收标准摘要 | RICE |
|--------|------|-------------|------|
| P0 | F1 抖音链接解析 + 无水印 MP4 下载入库（短链 v.douyin.com / 长链 www.douyin.com/video/） | AC-1/AC-2/AC-3 | 12.0 |
| P0 | F2 平台识别与中文失败提示（不支持平台/抖音风控/非法链接语义化；placeholder 文案更新含抖音/小红书） | AC-4/AC-5/AC-6/AC-7/AC-11 | 20.0 |
| P0 | F3 小红书链接验证支持（引擎已有 XiaoHongShu 提取器，验证解析+下载链路；需带 xsec_token 分享链） | AC-4 | 4.8 |
| P1 | 抖音 cookie 隐窗引导（方案 B：隐藏 BrowserWindow 加载 douyin.com 导出临时 cookie 给 yt-dlp；失败降级） | AC-1 前置 | — |
| P1 | FORMAT_SPEC avc1 优先护栏（防抖音 h265/bytevc1 流预览黑屏） | AC-2 预览可播 | — |

> 快手/视频号：纳入验证范围但**不承诺成功下载**（引擎无提取器），只验证失败路径中文提示质量（AC-5）。

## 3. 明确不做（Out-of-Scope — 锁定）

| 不做的功能 | 原因 | 何时考虑 |
|------------|------|----------|
| 用户可见的 cookie/登录态管理入口 | MVP 无 cookie 入口；隐窗引导为内部机制非用户功能 | 风控投诉成主因时 |
| 快手、视频号「保证可下载」 | 引擎无原生提取器（实测 Unsupported URL），全行业空白 | yt-dlp 上游合并提取器后 |
| 新增 npm 依赖 / 新增引擎二进制 | 项目纪律零新增依赖；抖音走 yt-dlp 提取器 | 永不为本次引入 |
| 平台专属 UI（平台图标/选择器/水印开关） | AC-11 唯一 UI 改动=placeholder+错误文案 | Backlog F7 平台标签时 |
| 直播、小红书图文笔记、评论/点赞元数据 | 超 MVP 范围 | v2 |
| 装机/安装器变更 | 遵守「仅打包不装机」纪律 | 用户授权装机时 |
| 无水印 chip 标识 | 对抖音恒真属噪音；VideoInfo 无平台字段 | 未来加平台字段后（样式规范见 uiux.md §3） |

## 4. 技术架构（锁定 — 含版本锚定）

| 层 | 技术 | 实际版本 | 锁定原因 |
|----|------|----------|----------|
| 桌面壳 | Electron | ^33.0.0（仓内 devDep） | 现有壳，隐窗 session.cookies 为内置 API |
| 渲染 | React | 18.3.1 | 现有 |
| 视频引擎 | yt-dlp.exe | 2026.12.12（%APPDATA%\local-knowledge-base\engines\yt-dlp\） | 现有，含 Douyin/XiaoHongShu 提取器 |
| 音视频处理 | ffmpeg | 9.1-essentials（engines\ffmpeg\） | 现有 |
| 运行时依赖 | npm dependencies | 9 项不变（零新增） | 项目纪律 |
| 目标版本 | package.json version | 0.29.0 → **0.30.0** | 本迭代 bump |

## 5. IPC 端点清单（锁定——开发唯一依据；本特性无 HTTP API，走 IPC）

| 通道 | 方向 | 功能 | 改动 |
|------|------|------|------|
| video:parse | R→M | yt-dlp -J 解析元数据 | 不变（cookie 由 main 内部注入） |
| video:download | R→M | 下载视频 MP4 | 不变（FORMAT_SPEC 加 avc1 护栏） |
| video:download-audio | R→M | 下载音频/MV | 不变 |
| cookieProvider（内部依赖注入） | M 内 | VideoFetcher 构造时注入隐窗 cookie 提供者 | **新增**（ipc-handlers.ts:727 装配） |

> 无新增 IPC 通道对外暴露；cookie 引导为 main 进程内部机制，renderer 无感知。

## 6. 数据库表清单（锁定）

无。本特性为文件落库（media/videos/ + 视频笔记 markdown），无新表、无 schema 变更。

## 7. 页面清单（锁定）

| 页面 | 触发 | 核心组件 | 改动 |
|------|------|----------|------|
| 保存资源弹窗·链接一键下载分支 | videoSaverOpen | VideoSaver.tsx | 仅 placeholder 文案（视频/音乐两分支） |

无新页面、无新弹窗、无新组件。

## 8. 设计 Token（锁定）

- **主色**：teal `--accent: #0d9488`（不变）；错误族 `--danger: #e5484d`（不变）。
- **图标库**：Tabler(MIT) + Lucide(ISC) vendoring，常量表 icon-paths.ts，尺寸档 16/20/24px（不变）。**本次不新增图标**。
- **主题**：纸白冷灰底 `--bg: #f5f6f8`（不变）。
- **Token 增量**：**无**（三处触点均为文本/文案改动，见 uiux.md §4）。

## 9. 验收标准（锁定——QA 唯一依据；EARS）

| 编号 | 功能 | EARS 验收标准 | 优先级 |
|------|------|---------------|--------|
| AC-1 | 抖音主链路 | When 粘贴抖音链接（短链/长链）点解析，Then 预览区展示标题/作者/时长/简介，标题预填条目名 | P0 |
| AC-2 | 抖音落库 | When 点保存，Then 下载无水印 MP4 复制入 media/videos/，创建视频条目（正文含来源链接/上传者/时长/发布日期/抓取日期/简介），终态提示「视频已保存」，且预览可播（avc1） | P0 |
| AC-3 | 无水印 | The system shall 使抖音成品取自 play_addr 无水印源；抽帧对比抖音 App 下载水印版判定 | P0 |
| AC-4 | 小红书验证 | When 粘贴小红书 explore 链接，Then 解析成功走 AC-2；失败展示中文原因，不出现英文原文 | P0 |
| AC-5 | 快手/视频号验证 | When 粘贴快手/视频号链接，Then 中文提示（含平台名+「暂不支持」语义），任务进 failed 终态，空条目按既有清理语义 | P0 |
| AC-6 | 非法链接 | If 粘贴内容非 http/https，Then 提示「请输入合法的视频链接（http/https）」，不发起引擎调用 | P0 |
| AC-7 | 抖音风控 | If 抖音返回 fresh cookies 类错误，Then 中文可行动文案（建议重试/换链），不透传英文堆栈 | P0 |
| AC-8 | 进度与取消 | While 下载中，Then 状态栏+弹窗任务视图中文进度（复用 PHASE_TEXT/buildProgressMessage），取消可用终态 cancelled | P0 |
| AC-9 | 并发锁 | If 已有任务进行中，Then 拦截并提示既有 DOWNLOAD_BUSY_MESSAGE | P0 |
| AC-10 | 零依赖 | The system shall 不新增 npm 依赖（dependencies 不变），引擎仍 yt-dlp+ffmpeg | P0 |
| AC-11 | UI 面收敛 | The system shall 不新增 UI 面；唯一界面改动=placeholder 文案+错误提示文案 | P0 |
| AC-12 | 打包纪律 | The system shall 仅执行既有打包流程，不引入装机/安装器变更 | P0 |

## 10. 边界与约束

- 空状态：未解析时预览区不渲染；维持 video-hint 引导。
- 错误状态：解析错误弹窗内 `.form-hint-error`（--danger）；下载失败落状态栏 error 族。
- 加载状态：解析中按钮「解析中…」、进度 indeterminate（现状）。
- 边界值：抖音短链 302 由 yt-dlp 跟随，APP 不预处理；超长简介 clipText 5000 截断。
- 并发：单任务锁现状（DOWNLOAD_BUSY_MESSAGE），不扩展多任务。
- 离线：引擎已本地化；链接请求失败按既有网络语义提示。
- 权限：Windows 专属（非 win32 报「链接视频下载目前仅支持 Windows」），不变。
- 取消：复用 TaskCancellation 进程树终止；中断临时目录清理沿用 removeDirWithRetry。
- 小红书：仅带 xsec_token 分享链可用；匿名链 300031；画质上限 1080p（不承诺 4K）。
- cookie 引导：隐窗加载 douyin.com 失败/超时返回 null 交降级，不阻断主路线、不弹用户窗。

## 11. 内嵌已知坑（从项目记忆 + 架构实机拉取）

| 坑 | 技术栈指纹 | 根因 | 修法 |
|----|-----------|------|------|
| 抖音 Fresh cookies | yt-dlp-2026.12.12/DouyinIE | Argus 校验需真实浏览器 JS cookie，纯 HTTP 引导不过 | 方案 B 隐窗 session.cookies 导出 |
| Edge cookie 库锁 | yt-dlp/--cookies-from-browser | Edge 常驻锁库报 Could not copy Chrome cookie database（#7271） | 仅作降级兜底，不作主路线 |
| 抖音 h265 预览黑屏 | Electron/<video> | play_addr vcodec 可能 h265/bytevc1，Chromium 无解码 | FORMAT_SPEC 加 avc1 优先护栏 |
| 小红书匿名 300031 | yt-dlp/XiaoHongShuIE | 缺 xsec_token 被 302 /404/sec_* | 引导粘贴 App 分享链；中文提示 |
| --progress 不输出 | yt-dlp/非 TTY spawn | 应用内 spawn 非 TTY 默认不输出进度行 | 显式传 --progress（既有注释，勿删） |
| 错误映射仅 geo 一条 | video-fetcher.ts:494 | Fresh cookies/300031/No video formats/Unsupported URL 原样透传英文 | 补 4 类中文映射（uiux.md §2） |
| Bash cwd 重置 | 编排纪律 | 调用间 cwd 重置回工作区根，相对路径落空假绿 | 每命令 cd 绝对路径 |

## 12. 端到端验证步骤（Spec 锁定最后一项）

```bash
# 0. 引擎在位（既有）
ls "$APPDATA/local-knowledge-base/engines/yt-dlp/yt-dlp.exe"

# 1. 构建（仓内）
cd "E:/workspace/商城/knowledge-base" && npm run build

# 2. 单测 + typecheck（零回归基线 2324/2324）
npx vitest run && npx tsc --noEmit

# 3. 核心成功流（抖音）：隐窗导 cookie → yt-dlp --cookies -J <抖音链> 出 formats
#    → downloadVideo 出 mp4 且 format=play_addr（无水印）→ 入库预览可播（avc1）
# 4. 小红书：带 xsec_token 分享链解析出标题
# 5. 错误流：快手/视频号链接 → 中文「暂不支持」；非法链接 → http/https 提示
# 6. 无水印抽帧：对比抖音 App 下载水印版，无 logo/账号水印条
```

## 13. 变更记录

| 日期 | 变更内容 | 原因 | 影响范围 |
|------|----------|------|----------|
| 2026-12-26 | 初版锁定 | 用户确认三文档 | 全 |