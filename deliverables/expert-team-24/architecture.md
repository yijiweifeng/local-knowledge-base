# 架构可行性验证与方案：链接下载多平台扩展（抖音为主）

角色：首席架构师 高见远 ｜ 日期：2026-12-26 ｜ 项目：LocalKnowledgeBase（Electron）
范围：在现有 yt-dlp 链接下载链路上扩展抖音/小红书/快手/视频号；沿用 VideoSaver 粘贴入口；抖音默认无水印；登录态暂不做；零新增 npm 依赖。
实锚点：yt-dlp 2026.12.12 / ffmpeg 9.1（%APPDATA%\local-knowledge-base\engines\）；源码 src\main\video-fetcher.ts（664 行）、src\renderer\components\VideoSaver.tsx、src\renderer\lib\video-task.ts、src\shared\video-note.ts；装配点 src\main\ipc-handlers.ts:727。

---

## 1. 实机验证结果（yt-dlp 2026.12.12 实测）

### 1.1 提取器存在性

| 平台 | 原生提取器 | 证据 |
|---|---|---|
| 抖音 | 有（Douyin，类 DouyinIE，位于 tiktok.py:1371） | --list-extractors 命中 "Douyin"；supportedsites.md 收录 |
| 小红书 | 有（XiaoHongShu，类 XiaoHongShuIE） | --list-extractors 命中 "XiaoHongShu"；supportedsites.md 收录（中文名 小红书） |
| 快手 | 无 | --list-extractors 与 supportedsites.md 均无 kuaishou/kwai |
| 视频号（微信 channels） | 无 | --list-extractors 与 supportedsites.md 均无 weixin/channels 条目 |

### 1.2 各平台实测行为

抖音：
- 短链可用：v.douyin.com/Eu9LqHod5lE/ 与自拟短链 v.douyin.com/iRNBhEUG/ 均经重定向解析到真实视频 id（7703565610995185238 系），DouyinIE _VALID_URL 只匹配 www.douyin.com/video/<id>，短链靠重定向链落入。
- 视频页可用：www.douyin.com/video/7703565610995185235 命中 DouyinIE。
- cookie 门槛（关键）：新旧链接、带/不带伪 cookie 头，一律报 `ERROR: [Douyin] <id>: Fresh cookies (not necessarily logged in) are needed`。API 层直连 https://www.douyin.com/aweme/v1/web/aweme/detail/?aweme_id=... 报 `Blocked by ArgusSecurityPlugin Uifid Not Found`。
- HTTP 引导 cookie  insufficient：首页 Set-Cookie 可得 ttwid / web_sign_token / UIFID_TEMP / enter_pc_once；将 ttwid+UIFID_TEMP+web_sign_token 装 jar、或把 x-tt-trace-host 值塞进 UIFID cookie，API 仍报 Uifid Not Found。结论：Argus 校验要求真实浏览器 JS 生成的 cookie（s_v_web_id / UIFID），纯 HTTP 引导不过。
- --cookies-from-browser edge 实测报 `Could not copy Chrome cookie database`（Edge 常驻锁库，yt-dlp issue #7271）；本机无 Chrome。浏览器 cookie 路线在「浏览器开着」时不稳定。
- 未来路线：PR #17826（open，未入 2026.12.12）给出无浏览器引导方向——ttwid/register 接口 + passport_csrf_token + uifid 取 x-tt-trace-host + md5 签名。可作后续引擎升级跟进项，本次不依赖。

小红书：
- 匿名无 token 链被拦：www.xiaohongshu.com/explore/68faf8890000000005002e0f 返回 302 到 /404/sec_*，error_code=300031，error_msg「当前笔记暂时无法浏览」。即匿名/缺 xsec_token 的链接不可用。
- 带 xsec_token 的分享链页面可达（提取器能跑），但两条实测笔记（68faf889...、644f0a20...?xsec_token=...）均报 `No video formats found!`——笔记本身无视频流或 token 过期/笔记已删。提取器逻辑为解析页面 window.__INITIAL_STATE__ 取 stream，链路本身通。
- 平台侧画质钳制：issue #15572 报近期最高仅 1080p（原 4K 链复下同链现仅 1080p）。
- xhslink.com 短链未支持：PR #17763（open）显式处理 xhslink 重定向，未合入。

快手 / 视频号：
- 实测均 `ERROR: Unsupported URL`（channels.weixin.qq.com 还先被重定向到 support.weixin.qq.com/update/）。无原生提取器，纯 yt-dlp 不可达。

### 1.3 无水印口径（抖音）

源码 _parse_aweme_video_app（tiktok.py:406-500）：
- play_addr → format_note "Direct video"，无水印标记，无额外 preference（默认最高优先）。
- download_addr → format_note "Download video, watermarked"（当 has_watermark），preference -2（有水印）/-1（无）。
- bit_rate[] → "Playback video" 多码率档。
- 应用现行 FORMAT_SPEC 末档 `b`（最佳单文件）会选中 play_addr（无水印 Direct video），故默认即无水印，无需 extractor-args 或 format 调参。仅当视频只有带水印变体时 format_note 才显示 watermarked。
- 注意：play_addr 的 vcodec 可能为 h265（is_bytevc1）；Electron <video> 无 h265 解码，存在「下载成功但预览播不了」风险，需 FORMAT_SPEC 加 avc1 优先护栏（见 §4）。

小红书流形态：__INITIAL_STATE__ 内 stream 的 masterUrl/backupUrls，单文件 mp4，无水印概念（平台本身不叠水印）。

---

## 2. 方案对比矩阵

| 维度 | A 纯提取器调参 | B yt-dlp + Electron 隐窗 cookie 引导 | C B + 第三方解析兜底 | D --cookies-from-browser |
|---|---|---|---|---|
| 抖音可达 | 否（实测 Fresh cookies） | 是（隐窗加载 douyin.com 导出 cookie） | 是 | 条件性（浏览器须开过抖音且未锁库） |
| 小红书可达 | 是（需带 xsec_token 分享链） | 是（同 A） | 是 | 同 A |
| 快手/视频号 | 否 | 否（声明不支持） | 可覆盖（公共解析 API） | 否 |
| 新增依赖 | 0 | 0（Electron session.cookies 内置） | +网络面/解析服务 | 0 |
| 新增 UI 面 | 0 | 0（隐藏 BrowserWindow） | 0 | 0 |
| 稳定性 | 高（存量平台） | 中（依赖抖音页 JS 设 cookie，开发期实测） | 中（第三方接口易变） | 低（锁库实测失败） |
| 改动面 | 小 | 中 | 中大 | 小 |
| 结论 | 抖音不可行，仅存量 | 推荐主方案 | 二期可选 | 作 B 的降级兜底 |

选型建议：B 为主，D 作 cookie 获取失败时的降级兜底，C 仅对快手/视频号列为二期可选（本次以明确中文「暂不支持」消息收口，不硬凑）。理由：抖音的唯一门槛是浏览器 JS cookie，Electron 隐窗 + session.cookies 是零依赖、零 UI 面、自包含的引导路径；快手/视频号无提取器且第三方解析面脆弱，MVP 不背。

---

## 3. 失败模式清单与现有中文映射覆盖

现有映射（video-fetcher.ts parseVideo）仅覆盖 /may be deleted or geo-restricted/ 一条；downloadMedia 的 errors[0] 与解析失败均原样透传英文。

| 平台 | 典型报错（实测原文） | 现有映射覆盖 | 需补映射建议 |
|---|---|---|---|
| 抖音 | Fresh cookies (not necessarily logged in) are needed | 否 | 「抖音需要浏览器访问凭证，请重试或改用分享链接」 |
| 抖音 | Blocked by ArgusSecurityPlugin Uifid Not Found | 否 | 归入抖音凭证类中文消息 |
| 抖音 | 短链重定向（正常路径，非错误） | 不适用 | 无需 |
| 小红书 | 302 /404/sec_* error_code=300031 当前笔记暂时无法浏览 | 否 | 「该笔记暂无法浏览（链接缺少访问令牌或已下架），请粘贴 App 分享链接」 |
| 小红书 | No video formats found! | 否 | 「该链接没有可下载的视频（图文笔记或视频已下架）」 |
| 快手 | Unsupported URL | 否 | 「暂不支持快手链接」 |
| 视频号 | Unsupported URL | 否 | 「暂不支持视频号链接」 |
| 通用 | Could not copy Chrome cookie database（D 路线） | 否 | 降级提示，不阻断主路线 |

---

## 4. 改动面预估

| 文件 | 改动 | 受保护面 |
|---|---|---|
| src\main\video-fetcher.ts | --cookies 参数透传；FORMAT_SPEC 加 avc1 优先护栏；平台错误中文映射扩展（§3 表） | main（受保护） |
| src\main\video-cookies.ts（新增） | 隐窗 BrowserWindow 加载 douyin.com，session.cookies 导出 Netscape cookies.txt；失败返回 null 交降级 | main（受保护，新模块） |
| src\main\ipc-handlers.ts:727 | 装配：向 VideoFetcher 注入 cookieProvider | main（受保护） |
| src\renderer\components\VideoSaver.tsx | placeholder 文案补「抖音 / 小红书」（无新 UI 面） | renderer |
| src\shared\*、preload | 不动 | 不触碰 |
| src\main\__tests__\video-fetcher.test.ts | 错误映射纯函数 + cookie 注入单测 | 测试 |

版本锚定：yt-dlp 2026.12.12、ffmpeg 9.1、Electron（仓内现版本）、零新增 npm 依赖。
内嵌坑（写进实现规格）：Edge/Chrome cookie 库常驻锁（#7271）；抖音 Argus 需 JS cookie；小红书匿名 300031；h265 预览不可播；--progress 必须显式传（既有注释）。
端到端验证：隐窗导出 cookie → yt-dlp --cookies -J 抖音现链出 formats → downloadVideo 出 mp4 且 format 为 play_addr（无水印）→ 入库预览可播；小红书带 token 分享链解析出标题；快手/视频号给中文不支持消息。

---

## 5. ADR

见 decisions\ADR-24-01.md（选型 B + D 兜底，C 二期可选）。