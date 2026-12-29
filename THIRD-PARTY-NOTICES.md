# 第三方声明（THIRD-PARTY-NOTICES）

本应用（LocalKnowledgeBase，MIT © 2026 yijiweifeng）使用以下第三方软件。
直接依赖版本与许可经 `node_modules/*/package.json` 实读核验（v0.38.0 施工轮）。

## 一、npm 直接依赖（package.json dependencies）

| 包 | 版本（实读） | 许可 | 用途 |
|----|------|------|------|
| react | 18.3.1 | MIT | 渲染层 UI 框架 |
| react-dom | 18.3.1 | MIT | React DOM 渲染器 |
| react-markdown | 9.1.0 | MIT | Markdown 渲染 |
| rehype-raw | 7.0.0 | MIT | HTML 在 Markdown 中的原始解析（unified 生态） |
| remark-frontmatter | 5.0.0 | MIT | front-matter 解析（remark 生态） |
| remark-gfm | 4.0.1 | MIT | GFM 表格/任务列表等扩展（remark 生态） |
| gray-matter | 4.0.3 | MIT | Markdown front-matter 解析 |
| zod | 3.25.76 | MIT | 运行时 schema 校验 |
| @modelcontextprotocol/sdk | 1.32.2 | MIT | MCP 协议（stdio + Streamable HTTP） |

上述依赖的传递依赖树（unified/remark/rehype 生态、React 生态等）均为 MIT 系许可；
完整逐包清单以 `npm ls --prod` 输出为准。

## 二、运行时框架

| 软件 | 版本 | 许可 | 说明 |
|------|------|------|------|
| Electron | 33.4.11 | MIT | 桌面运行时（https://www.electronjs.org/） |

## 三、运行时下载的第三方二进制（仅用户主动使用「保存资源/视频下载」时获取）

应用首次使用视频保存功能时，主进程将引擎下载至 `<userData>/engines/`，此后离线可用
（源码实读：`src/main/video-fetcher.ts` ensureEngines 下载面）：

| 二进制 | 许可 | 下载源（实读注册） |
|--------|------|--------------------|
| yt-dlp.exe | The Unlicense | https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe（官方源；国内网络附 ghfast.top / ghproxy.net 公共加速镜像兜底——同一构件镜像，许可随源） |
| ffmpeg（ffmpeg.exe / ffprobe.exe） | LGPL 2.1+（gyan.dev 静态构建） | https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-essentials.zip（https://ffmpeg.org/ 上游；LGPL 口径以 gyan.dev 构建页声明为准，不确定处已登记来源 URL 供溯源） |

许可文本来源：yt-dlp = https://github.com/yt-dlp/yt-dlp/blob/master/LICENSE.txt（The Unlicense）；
ffmpeg = https://www.gnu.org/licenses/lgpl-2.1.html（LGPL 2.1）。

## 四、声明口径

- 本文件为仓库根权威声明；应用内「设置 → 关于」面承载精简同源文本
  （`src/renderer/lib/legal-texts.ts` vendored——渲染层无法读仓库文件）。
- 许可变更随版本演进时，本文件与 legal-texts.ts 同轮同步（受控更新纪律）。