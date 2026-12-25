# GitHub star 快照（设计线独立采集）— expert-team-22 UI 迭代升级专项

- 采集日期：2026-12-25 ｜ 渠道：Bash `curl` 直连 `api.github.com` REST API（`/repos/{owner}/{name}`，Accept: application/vnd.github+json；README 走 `/repos/{repo}/readme` + `Accept: application/vnd.github.raw`）
- 环境注记：本环境 github.com HTML 页与 raw.githubusercontent.com 经 WebFetch 直抓超时（expert-team-20/21/22 PM 线同环境记录在册）；api.github.com 走 curl 实测可达（本线 14 仓全部成功）
- 原始 JSON 落盘：本目录 `repo_*.json`（14 件）；README 原文 2 件（`readme_lucide-icons_lucide.md` / `readme_feathericons_feather.md`）
- 与 PM 线快照（`research/github-star-snapshot-2026-12-25.md`，13 仓）关系：设计线独立复采，重叠仓 star 同日微漂移属正常（活账户计数）；设计线新增 2 仓（lucide/feather 图标工艺基准）

## 仓库 star 快照（实时核实 2026-12-25，api.github.com）

| 仓库 | stars（设计线实测） | PM 线同日值 | pushed_at | 品类角色（UI 工艺面） |
|---|---:|---:|---|---|
| microsoft/vscode | 194,633 | 194,633 | 2026-12-25T03:51 | 间接参照——桌面工作区语汇（标签溢出/钉住/分屏） |
| shadcn-ui/ui | 131,540 | 131,539 | 2026-12-24T16:15 | 工艺参照——「build your own component library」范式 |
| laurent22/joplin | 57,806 | 57,806 | 2026-12-25T01:27 | 直接竞品——自定义主题+双编辑器轨道 |
| siyuan-note/siyuan | 47,828 | 47,828 | 2026-12-25T04:17 | 直接竞品——排版实时呈现+动效可降级+snippet 定制 |
| logseq/logseq | 46,056 | 46,056 | 2026-12-25T04:09 | 直接竞品——插件与主题生态定制 |
| TriliumNext/Trilium | 39,657 | 39,657 | 2026-12-24T22:23 | 直接竞品——内置暗色+用户主题+可定制 UI |
| motiondivision/motion | 37,368 | 37,366 | 2026-12-24T22:01 | 工艺参照——动效词汇边界（零依赖红线不引入） |
| tailwindlabs/headlessui | 28,878 | 28,878 | 2026-04-13T16:12 | 工艺参照——unstyled + fully accessible 范式 |
| lucide-icons/lucide | 26,735 | （PM 线未采） | 2026-12-24T23:30 | 设计线新增——图标工艺基准（24 viewBox/stroke 惯例） |
| feathericons/feather | 26,044 | （PM 线未采） | 2025-03-11T02:18 | 设计线新增——图标几何惯例源头（24x24 grid） |
| radix-ui/primitives | 19,870 | 19,870 | 2026-12-24T21:22 | 工艺参照——可访问设计系统基元（focus/对比度纪律） |
| Zettlr/Zettlr | 14,062 | 14,062 | 2026-12-24T13:02 | 直接竞品——主题/暗色/自定义 CSS/桌面设计原则 |
| anyproto/anytype-ts | 9,242 | 9,241 | 2026-12-17T09:01 | 替代方案——块编辑器美学叙事 |
| obsidianmd/obsidian-api | 2,373 | 2,373 | 2026-12-03T00:53 | 替代方案生态代理指标（主应用闭源，诚实标注） |

## 设计线新增对标说明（图标工艺）

本产品图标体系 = icon-paths 30 名 vendoring（Tabler Icons MIT + Lucide 集，Icon.tsx 渲染契约 viewBox 24 / stroke-width 1.5 / currentColor / round cap+join）。设计线补采两大图标库 README 作为工艺基准对照：

- Feather（feathericons/feather，26,044 star）README 逐字：「Each icon is designed on a 24x24 grid with an emphasis on simplicity, consistency, and flexibility.」；默认惯例 stroke-width 2 / round cap+join / currentColor（README 示例代码在册）
- Lucide（lucide-icons/lucide，26,735 star，Feather 社区 fork）README 逐字：「Beautiful & consistent icon toolkit made by the community. Open-source project and a fork of Feather Icons.」「provides 2000+ vector (svg) files」；拒收品牌 logo 理由含「design consistency concerns」
- 对照判读：本产品 stroke-width 1.5 低于 Feather/Lucide 默认 2——更轻视觉笔画（有意选择，与纸白细发丝边框语言同谱）；viewBox 24 与两库网格惯例一致。登记为图标族既有工艺的基准佐证（零改动面）。

## 采集纪律备忘（沿用 PM 线在册坑）

- GitHub search API 中文关键词须 URL 编码（本线未用 search，直取仓名——未触发）
- Windows Git Bash python 默认 GBK：本线解析用 node -e require（JSON 读取成功，首 { 截取预案未动用）
- npm notice 污染：curl 直连不经 npm，未触发