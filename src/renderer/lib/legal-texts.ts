/**
 * 法务文案 vendored 模块（expert-team-27 it2 v0.38.0 CR-04）：隐私政策 + 第三方声明
 * 文本常量承载件——渲染层无法读仓库文件（LICENSE/THIRD-PARTY-NOTICES.md 在仓库根），
 * 故精简同源文本 vendored 入本模块（tray-icon base64 常量 vendoring 先例同族口径）。
 *
 * 权威源分立登记：仓库根 THIRD-PARTY-NOTICES.md / LICENSE 为权威声明（逐包版本与许可
 * 经 node_modules 实读）；本模块 = 应用内关于面承载件（精简同源）——许可/依赖演进时
 * 两文件同轮同步（受控更新纪律，THIRD-PARTY-NOTICES.md §四 口径）。
 *
 * 隐私政策口径（PRD 钉死）：本地优先叙事（笔记存用户自选目录/无账号/无遥测/不收集
 * 个人信息）+ 出网面诚实披露（仅用户主动使用联网功能时发生网络请求）。
 * it3 v0.39.0 CR-03 同步：更新检查出网面在册披露（api.github.com 仅用户手动触发零
 * 后台轮询零自升级）；it3 CR-05 同步：崩溃/错误日志仅本机落盘不上传披露。
 */

/** 隐私政策全文（关于面呈现；分节标题 + 正文段落——pre-line 渲染族） */
export const PRIVACY_POLICY_TEXT = `本地优先：您的笔记数据（Markdown 与媒体文件）全部保存在您自选的目录中（默认为应用数据目录下的 kb 文件夹），完全留在本机。

无账号：本应用没有注册、登录或任何账户体系，不收集您的姓名、邮箱、手机号等个人身份信息。

无遥测：本应用不收集使用统计、不上传崩溃报告、不向开发者服务器发送任何数据。崩溃与错误日志仅写入本机应用数据目录的 logs 文件夹（用于本地排障），永不上传。

网络请求披露：仅在您主动使用需要联网的功能时发生网络请求——网页剪藏（抓取您指定的网址）、保存资源/视频下载（下载您指定的视频，并首次获取开源引擎 yt-dlp 与 ffmpeg）、思源笔记同步（向您配置的自托管地址收发）、AI 问答（向您配置的模型端点发送请求）、更新检查（您在「关于」中点击「检查更新」时，向 GitHub api.github.com 请求最新版本号——仅您手动触发，零后台轮询，零自动升级）。除更新检查外，所有请求的目标均由您指定；应用无后台主动上报。

MCP 服务：仅供本机客户端经回环地址（127.0.0.1）访问您的知识库，不对外网络暴露。`;

/** 第三方声明精简文本（关于面呈现；权威逐包清单 = 仓库根 THIRD-PARTY-NOTICES.md） */
export const THIRD_PARTY_NOTICES_TEXT = `本应用使用了以下第三方开源软件（完整逐包清单与版本见仓库根 THIRD-PARTY-NOTICES.md）：

界面与数据：React 18 / React DOM（MIT）、react-markdown（MIT）、remark-gfm / remark-frontmatter / rehype-raw（MIT）、gray-matter（MIT）、zod（MIT）。

协议与运行时：@modelcontextprotocol/sdk（MIT）、Electron 33（MIT）。

运行时引擎（仅您主动使用视频下载时获取，存于应用数据目录 engines 文件夹）：yt-dlp（The Unlicense）、ffmpeg（LGPL 2.1+，gyan.dev 静态构建）。

各组件许可文本来源：https://github.com/yt-dlp/yt-dlp（The Unlicense）、https://www.gnu.org/licenses/lgpl-2.1.html（LGPL 2.1）。`;

/** 许可摘要行（关于面版本区呈现——与 LICENSE/README 持权者一致：用户裁定 D5） */
export const LICENSE_SUMMARY_TEXT = 'MIT License · Copyright (c) 2026 yijiweifeng';