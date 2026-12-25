# 调研笔记 — expert-team-22 UI 迭代升级专项（证据锚点底稿）

- 角色：产品经理 许清楚（MVP 开发专家团）
- 日期：2026-12-25
- 用途：docs/prd.md 的证据底稿；本文锚点 [R-n]=本轮实时核实、[H-n]=往轮引证、[S-n]=本轮只读源码盘点、[I-n]=行业知识库基线。
- 核实状态口径：「实时核实（日期+渠道）」vs「行业知识/往轮引证，非本轮实时核实」逐条标注；负面结果单独设 §六。

---

## 一、本轮实时核实证据（2026-12-25）

### [R-1] 思源笔记 README（渠道：api.github.com /readme raw，curl）
- L109 逐字：「Multi-tab, drag and drop to split screen」（与 expert-team-21 往轮引证 E-15 一致，本轮复核在位）。
- L110-111 逐字：「Template snippet」「JavaScript/CSS snippet」——主题/样式定制以 snippet 机制开放给用户。
- L115/L127：社区市场 bazaar（siyuan-note/bazaar）——主题/组件生态市场化先例。
- 结论映射：布局与工作区形态（多标签/分屏）为品类明示卖点；主题定制生态=「迭代升级而非推倒重来」的品类参照（用户资产经 snippet/主题持续演进）。

### [R-2] 思源笔记中文官网（渠道：WebFetch b3log.org/siyuan/）
- 逐字：「用 Markdown 写作时，思源会实时显示排版效果。」——所见即所得排版是中文知识管理头部产品的核心体验承诺。
- 逐字：「动画有些卡顿？切换到静态背景」——动效可降级为官方承诺（与本产品 prefers-reduced-motion 全局归零同构，且给出「用户可感知开关」的品类做法）。
- 诚实注记：本轮抓取获引证少于 expert-team-21 同日 E-1（页面营销内容以闪卡/分段加载/加密为主，本轮未复现那些段落）——往轮引证仍作历史参照有效，本轮不重复采信。

### [R-3] TriliumNext README（渠道：api.github.com /readme raw）
- L59 逐字：「Built-in dark theme, support for user themes」——内置暗色+用户主题双轨为品类标准。
- L62 逐字：「Customizable UI (sidebar buttons, user-defined widgets, ...)」——UI 可定制性作为明示卖点。
- L42 逐字：「Rich WYSIWYG text editor with tables, images, math and Markdown autoformat」。
- 结论映射：深色模式不是「暗色覆盖层」而是「主题体系双轨」——对本产品深色三态（light/dark/system）的精细化有参照意义。

### [R-4] Logseq README（渠道：api.github.com /readme raw）
- L92 逐字（节选）：「Logseq has a growing ecosystem of plugins and themes that enable a wide range of workflows and customization options.」
- 结论映射：主题生态= customization 叙事（弱证据，话术级）。

### [R-5] Joplin README + 官网（渠道：api.github.com /readme raw + WebFetch joplinapp.org）
- README L15 逐字：「The app can be customised using plugins and themes, and you can also easily create your own.」
- 官网逐字：「Customise the app with plugins, custom themes and multiple text editors (Rich Text or Markdown).」
- 结论映射：多编辑器轨道并存（往轮判读「界面现代感弱」的结构性原因）——单一编辑轨道产品的界面一致性是差异化机会。

### [R-6] Zettlr README（渠道：api.github.com /readme raw）
- L80 逐字：「Themes, dark modes, and full flexibility with custom CSS」。
- L269 逐字（架构节选）：「implemented in a more desktop-oriented way with Vue modules that are ordered according to desktop design principles, rather than website layouts.」——桌面设计原则优先于网站布局的明示工程立场。
- 结论映射：桌面原则排序（布局维度的工程判据）。

### [R-7] Obsidian 官网（渠道：WebFetch obsidian.md/）
- 逐字：「With thousands of plugins and themes, you can shape Obsidian to fit your way of thinking.」
- 逐字：「Build your ideal thinking space. With thousands of plugins and our open API, it's easy to tailor Obsidian to fit your personal workflow.」
- 逐字：「Control the look and feel of your site with themes, custom domains, password protection, and more.」（Publish 面）
- 结论映射：「shape it to fit your way of thinking」=个人化空间叙事；主题生态规模话术。主应用闭源——star 以 obsidian-api 2,373 为生态代理指标（诚实标注）。

### [R-8] Raycast 官网（渠道：WebFetch raycast.com/）
- 逐字：「Ergonomic. Keyboard First.」（与往轮 E-4 一致，本轮复核）。
- 逐字：「Our UI component library allows you to concentrate on the logic while we push the pixels.」——「组件库分层：逻辑归调用方、像素归组件库」的工艺分工叙事（组件精细化维度的直接参照）。
- 逐字：「Fast. Think in milliseconds.」「Reliable. 99.8% crash-free rate.」「It's about feeling like you're never wasting it.」
- 结论映射：交互反馈与动效维度的「体感不浪费」哲学锚点。

### [R-9] Linear /method 页（渠道：WebFetch linear.app/method）
- 逐字：「There is a lost art of building true quality software.」
- 诚实注记：该页其余为节标题与链接，无更多工艺句；linear.app 首页本轮抓取零 UI 引证——Linear 仅作弱证据工艺参照，不作功能断言。

### [R-10] Anytype 官网 + README（渠道：WebFetch anytype.io + api.github.com /readme）
- 官网逐字：「Compose beautifully」「Block-based editor」「Natural touch and scroll experience, on both iOS and Android」。
- README L17 逐字：「Composable blocks: text, databases, kanban, calendar & custom Types.」
- 结论映射：块式编辑器的「beautifully」叙事=阅读/编辑排版精细化的品类话术锚点。

### [R-11] shadcn/ui README（渠道：api.github.com /readme raw）
- 逐字：「A set of beautifully designed components that you can customize, extend, and build on. Start here then make it your own. Open Source. Open Code. Use this to build your own component library.」
- stars=131,539。结论映射：「以开源代码为底自建组件库」=本产品「零新增依赖下自建组件族收敛」的同构范式（不引入依赖，吸收其组件分层思想）。

### [R-12] Radix Primitives README（渠道：api.github.com /readme raw）
- 逐字：「An open-source UI component library for building high-quality, accessible design systems and web apps.」「a low-level UI component library with a focus on accessibility, customization and developer experience.」
- stars=19,870。结论映射：可访问性（焦点管理/对比度/键盘可达）是高质量设计系统的基元层纪律——token 层与组件态统一维度的判据来源。

### [R-13] Headless UI README（渠道：api.github.com /readme raw）
- 逐字：「A set of completely unstyled, fully accessible UI components」。
- stars=28,878。结论映射：「unstyled + fully accessible」=样式层与行为层分离范式（本产品 CSS 类族收敛的判据参照；不引入库）。

### [R-14] Motion README（渠道：api.github.com /readme raw）
- 逐字：「Batteries included: Gestures, springs, layout transitions, scroll-linked effects, timelines.」
- stars=37,366。结论映射：**仅动效词汇参照**——零新增依赖红线（9 runtime）下不引入任何动效库；其词汇表（spring/layout transition）用于界定 CSS-only 动效的表达边界与「不做清单」。

### [R-15] star 快照总表
见同目录 `github-star-snapshot-2026-12-25.md`（12 仓库 + 1 检索记录，实时核实 2026-12-25，api.github.com curl 渠道）。

## 二、往轮引证（expert-team-21 research-evidence.md 在册，实抓于 2026-12-25 同日早轮；非本轮重复抓取）

- [H-1] VS Code 用户界面官方文档（往轮 E-3）：标签溢出三式——「you can use the Open Editors section in the Explorer view (available through the ... button) to display a dropdown list of tabbed items.」/「you can use the wrapped tab layout, where editor tabs wrap to fill multiple rows above the editor region.」/「If you'd like an editor tab to always be visible, you can pin it to the editor tab bar.」；分屏三通道；面板内「?」发现性（「Type ? in the input field to get a list of available commands…」）。——OBS-3/OBS-4 承载设计的直接参照系。
- [H-2] Things 3 评审引语（往轮 E-8，UGC 口碑证据仅作价值锚点）：「Each animation is purposeful.」— Craig Mod；「elegant design, excellent collection of keyboard shortcuts」。——动效「每一个都有目的」纪律锚点。
- [H-3] 思源英文官网（往轮 E-2）：「SiYuan loads long documents in sections as you read.」等——本轮不重复采信，仅在册。

## 三、行业知识库基线（技能包内，非联网）

- [I-1] content-platform.md（本轮实读）：配色方向「大面积暖白/冷白背景、深灰文字、强调色 1 个、每屏强调色≤2 处」；关键挑战「信息密度与阅读舒适度的平衡」；交互规范「内容加载：骨架屏 + 渐显动画」「长文：目录导航 + 阅读进度条 + 字号调节」；反模式「不要用 emoji 做功能图标」「不要忽视空状态设计」「不要千篇一律的内容卡片」。
- [I-2] pm.md 角色规范（本轮实读）：P0 三禁/竞品 ≥3 直接+≥2 替代/RICE 公式/PRD 模板必含节。

## 四、现状源码盘点（本轮只读，2026-12-25，零改动；node/grep 只读扫描）

- [S-1] 版本与依赖：package.json version=0.21.0；runtime deps 9 枚（@modelcontextprotocol/sdk、gray-matter、react、react-dom、react-markdown、rehype-raw、remark-frontmatter、remark-gfm、zod）——零新增依赖红线基线。
- [S-2] token 体系（global.css 5355 行）：:root 分区 L16-191（light）——bg/surface/border/text 三级/accent teal 族（#0d9488 主 + strong/soft/softer/deep/bright/ring/selection/pulse/sheen/gradient）/danger/ok/warn/mark/badge 族（note/link/video/music/lock）/radius 7 级（2xs~circle）/shadow 4 级（xs/sm/md/lg）/ring/font-size 9 级（micro~2xl）/font-mono/reader-font-size 3 档/space 10 级（3xs~4xl）/layout 7 值（sidebar 200/list 340/topbar 52/reader 840/modal 480/palette 560/outline 240）/duration 2（fast 0.15s/base 0.25s）/ease 2（standard/ease-out cubic-bezier(0.16,1,0.3,1)）/motion 3（distance-sm 4px/translate-md 8px/scale-press 0.98）/icon-size 3。
- [S-3] 深色与动效基建：[data-theme="dark"] 覆盖分区 L201+（「整组覆盖 token，不改任何组件选择器」L8 头注）；主题三态=light/dark/system（SettingsDialog.tsx:270 changeTheme + App.tsx:230-245 matchMedia 实时监听免重启）；prefers-reduced-motion 全局归零 L397；@keyframes 5 枚（kb-fade-in/kb-rise-in/kb-rise-sm-in/progress-slide/sync-pulse）。
- [S-4] 列表密度三档：.item-list[data-density] compact/standard/loose 覆盖块 L978-991（compact 摘要行隐藏联动 + 标注微标随隐藏 L3861-3863）；字号三档 html[data-font-size] L308；行高四值 constants 64/108/116/26（rig 标定 ±20% 带全落——compact −10.6%/standard −3.3%/loose −3.1%/pin −1.5%，零常数修正义务）。
- [S-5] 热区文件规模：App.tsx 512 / ItemList.tsx 784 / ViewerEditor.tsx 1279 / MarkdownEditor.tsx 550 / CommandPalette.tsx 245 / TabBar.tsx 121 / StatusBar.tsx 113 / SearchBar.tsx 327 / EmptyState.tsx 41；components 目录 50 个 tsx（Dialog 族 ≥10：Settings/Import/Export/Backup/Template/TagBatch/TagManage/Merge/Rename/Unsaved/AiReplace/NoteKey/Clip）。
- [S-6] 图标：30 名锁定（icon-paths.ts L87 聚合表自证 17+12+1；icon-governance 名单守护在册）——本轮零新增图标名约束面。
- [S-7] OBS 锚点源码位：OBS-2 = MarkdownEditor.tsx L208-220（pendingEditorCursor 仅模板路径置位，「普通新建/编辑路径字段恒 null」头注原文）；OBS-4 = ViewerEditor 动作行 18 按钮（L963-1131 title 清单实读：大纲/链接/历史/命中/相关/AI/快照/焦点/导出 HTML/导出 PDF/文件夹/复制路径/属性/复制/锁定/加密/置顶+同步徽标区）；OBS-3 = TabBar.tsx 121 行 + global.css .tab-bar 族 L5219-5281（溢出单行水平滚动承载）；OBS-7 = App.tsx L406-409（topbar/topbar-brand/topbar-actions）；OBS-5 = CommandPalette.tsx 245 行动作/笔记两族行。
- [S-8] 受保护契约面：测试基线 2307 例/134 文件全绿（expert-team-21 收官口径）；tokens.test.ts 13 例（token 分区静态断言：分区外零 hex/rgba、圆角字号仅 var、间距刻度零裸值、豁免清单钉死）；palette 45 顶格；overlayOpen 21；IPC 93 频道；MCP 18 工具；PREFS_VERSION=4。
- [S-9] 上轮 rig 遗留观察面（expert-team-21 rig-report §4 在册）：OBS-2（P2 观察）/OBS-3/OBS-4（P2 观察，17 钮基线既有+iter-1 +1）/OBS-5/OBS-7；OBS-6 已并入 D-1 披露面于 iter-5b 闭合；OBS-1 归因=rig 方法学伪影（产品代码零改动）；OBS-8~10 方法学登记。

## 五、竞品矩阵底稿（UI/UX 面聚焦，≥3 直接竞品 + ≥2 替代方案达标）

直接竞品（笔记/知识管理品类）：思源 [R-1][R-2]、TriliumNext [R-3]、Logseq [R-4]、Joplin [R-5]、Zettlr [R-6]（5 家）。
替代方案/工艺参照（跨品类）：Obsidian [R-7]、VS Code [H-1]、Raycast [R-8]、Anytype [R-10]、Linear [R-9]（弱证据）、Things 3 [H-2]（UGC 锚点）（6 家）。
工艺参照（组件/动效范式）：shadcn/ui [R-11]、Radix [R-12]、Headless UI [R-13]、Motion 词汇 [R-14]。
Notion：本轮两页零 UI 引证——不据其作任何断言（§六.4）。

## 六、负面结果与未验证事项（诚实披露）

1. **Typora 官网（typora.io）**：三次连接超时（443, timeout 10000ms）——不可达，本轮零引证；任务书点名产品未能核实，不作断言。
2. **语雀（www.yuque.com）**：WebFetch 仅得标题「语雀，为每一个人提供优秀的文档和知识库工具」——JS 渲染未加载正文，标注「未验证」。
3. **飞书文档/笔记（www.feishu.cn/product/docs）**：仅得标题「文档 - 飞书官网」——JS 渲染，标注「未验证」。
4. **Notion（notion.com 首页 + /product）**：两轮抓取均零 UI/UX 引证（价值主张营销页）——Notion 设计系统公开资料本轮未获得（其设计体系文章站未在本轮抓取范围），不作断言；工艺参照面以 Linear/Raycast 补位。
5. **Linear**：首页零引证；/method 仅一句工艺句 [R-9]——弱证据降级使用。
6. **Obsidian Help / Anki Manual**：JS SPA 往轮已登记不可达，本轮未重复抓取——相关细节维持「未验证」口径。
7. **Obsidian 主应用闭源**：无 star 数据——以 obsidian-api（类型定义仓）2,373 star 作生态规模代理指标（非主应用热度，诚实标注）。
8. **GitHub 检索面噪音**：q=personal knowledge management note 返回 top10 以 AI 周边仓为主，相关性低未采纳（去重记录见快照文件）。
9. **Motion 库**：零新增依赖红线下**不引入**——[R-14] 引证仅作动效词汇参照与「不做清单」边界界定。
10. 官网营销页引证≠实际体验质量；评审引语（Things 3 节）属 UGC 证据，仅作价值锚点不作功能断言。