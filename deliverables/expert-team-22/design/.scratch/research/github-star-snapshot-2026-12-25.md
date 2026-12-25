# GitHub star 快照 — expert-team-22 UI 迭代升级专项调研

- 采集日期：2026-12-25
- 采集渠道：`curl` 直连 `api.github.com` REST API（`/repos/{owner}/{name}`，Accept: application/vnd.github+json；README 走 `/repos/{repo}/readme` + `Accept: application/vnd.github.raw`）
- 环境注记：本环境 github.com HTML 页与 raw.githubusercontent.com 经 WebFetch 直抓超时（expert-team-20/21 同环境记录在册）；api.github.com 走 curl 实测可达（本轮 13 仓库 + 1 检索全部成功）
- 原始 JSON 落盘：本目录 `repo_*.json`（13 件）+ `search_pkz.json`（1 件）+ `readme_*.md`（10 件）

## 仓库 star 快照（实时核实 2026-12-25，api.github.com）

| 仓库 | stars | 品类角色 | 备注 |
|---|---:|---|---|
| microsoft/vscode | 194,633 | 间接参照（桌面工作区事实标准） | 标签溢出/分屏/面板发现性语汇参照系 |
| shadcn-ui/ui | 131,539 | 工艺参照（组件库范式） | 「用开源代码构建自己的组件库」范式 |
| laurent22/joplin | 57,806 | 直接竞品（笔记） | 插件+自定义主题+双编辑器轨道 |
| siyuan-note/siyuan | 47,828 | 直接竞品（中文知识管理头部） | 多标签/分屏/主题市场（bazaar） |
| logseq/logseq | 46,056 | 直接竞品（笔记） | 插件与主题生态定制 |
| TriliumNext/Trilium | 39,657 | 直接竞品（笔记） | 内置暗色主题+用户主题+可定制 UI |
| motiondivision/motion | 37,366 | 工艺参照（动效词汇） | 仅词汇参照——零新增依赖红线不引入 |
| tailwindlabs/headlessui | 28,878 | 工艺参照（无样式可访问组件） | unstyled + fully accessible 范式 |
| radix-ui/primitives | 19,870 | 工艺参照（可访问设计系统基元） | accessibility/customization 焦点 |
| Zettlr/Zettlr | 14,062 | 直接竞品（Markdown 工作台） | 主题/暗色/自定义 CSS/桌面设计原则 |
| anyproto/anytype-ts | 9,241 | 替代方案（块编辑器） | Compose beautifully/块式编辑器 |
| obsidianmd/obsidian-api | 2,373 | 替代方案生态代理指标 | Obsidian 主应用闭源——此仓为类型定义库，仅作生态规模代理（诚实标注） |

## 检索去重记录

- `search/repositories?q=personal+knowledge+management+note&sort=stars`（URL 编码英文关键词）返回 top10 以 AI 周边仓为主（claude-obsidian 17,314 等），与 UI 工艺主题相关性低——未采纳入竞品矩阵（负面结果披露）。
- 中文关键词未用于 GitHub 检索（本轮证据以英文品类词+具体仓库直取为主；已知坑「中文关键词必须 URL 编码」在册未触发）。

## npm notice 污染坑

本轮 curl 直连不经过 npm，未触发 notice 污染；`node -e require('./x.json')` 读取均成功（首 { 截取预案未动用）。