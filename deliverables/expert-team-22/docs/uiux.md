# LocalKnowledgeBase expert-team-22 轮 · UI 迭代升级专项设计调研与方向（uiux.md）

> 角色：颜好看（UI/UX 设计师，MVP 开发专家团）｜ 日期：2026-12-25 ｜ 阶段：Phase 1 设计调研与方向
> 专项：UI 迭代升级 5 迭代×5 版（v0.22.0→v0.26.0），四维度全入——①视觉 token 层 ②布局与信息架构 ③组件精细化 ④交互反馈与动效
> 上游依据（权威按序）：docs/prd.md（PM 线候选主题池 U01-U10 + 推荐组合）+ docs/architecture.md（技术契约 §0 基线/§1 盘点/§7 OBS 简评/ADR-22-02 global.css 热区）+ deliverables/expert-team-21/design/DESIGN.md（R1-R12 裁定在册）+ docs/rig-report.md（OBS-2~7 在册数据）+ docs/qa-report.md（E 档视觉义务）+ global.css/组件源码实读（2026-12-25，行号当日重锚）+ 本线调研证据 design/.scratch/research/design/（[D-n] 锚点底稿）
> 下游消费方：编排者（主题派发裁定）/ PM 线（一致性检查）/ 架构师线（契约对齐）/ Phase 2 设计契约轮（逐主题细化输入）
> 硬约束复述：本阶段零源码改动（src/ 只读）；真实库 E:\tool\zsk 零触达；零 git；零新增运行时依赖（9 枚红线）；P0 三禁生效（禁 emoji 功能图标/禁紫粉渐变主视觉/禁 AI 模板味文案）；禁硬编码颜色值（本文 token 以变量名指称，零 hex 字面量——承 expert-team-21 DESIGN.md 头注符号记法纪律）
> 证据锚点：[D-n] 设计线本轮实时核实（底稿 research/design/research-notes-design.md）｜ [H-n] 往轮在册引证 ｜ [I-n] 行业知识库基线 ｜ [S-n] 本轮源码只读盘点 ｜ [R-n] PM 线同日引证转注

---

## 0. 结论速览

1. **基调裁定建议：维持纸白 + teal 主色，不换基调**（§6.1）。论据三条：tokens.test 等值红线与 13 例守护面钉死既有主色值（换基调=守护面翻案，违背「迭代升级而非推倒重来」任务书定位）；color-palettes 第 14 套「生产力青绿」与本产品主色同值同源（知识库基线佐证）；对标面 teal 在生产力工具品类承载「专注」语义且深色侧已有独立调校基准（正文对表面 14:1 实测）。有实据的微调候选仅两项（btn-primary 对比度修正候选/text-faint 元信息档治理），均登记 OPEN-DECISIONS 待 U02 台账裁定，不在本轮擅自改值。
2. **现状体系是资产**：token 七族分区 + 暗色三态 + 密度三档 + 行高四值 + append-only 分区纪律 + 图标 30 名契约 + 动效四类雏形 + EmptyState/键帽/徽标局部收敛先例全部在位（§4 审计，file:line 证据）。差距集中在「使用规则无台账」而非「能力缺席」——本轮 16 项改进机会（§5）绝大多数是规则表/审计台账/收敛登记件，非破坏性重构。
3. **对比度实测稿已给 U02 供基线**：浅色侧 text-faint 档 2.38-2.58:1（低于 3:1 UI 组件线）、btn-primary 白字对主色底 3.74:1、badge-video 4.45:1 临界；深色侧整体健康（text-faint 4.08-4.41:1 边缘、余全达标）（[D-11] 脚本实测，31 对色对）。修正值触 token 属「只增不改」纪律内处理或豁免登记。
4. **OBS 设计侧观察五项全部给出倾向**（§7，非终裁）：OBS-2 自动聚焦范围=仅普通新建路径；OBS-3 sticky 案+实色垫层左发丝线；OBS-4 分组重排+溢出容器组合（纯分组重排经容量算式判定不足以稳达 ≤2 行）；OBS-5 组间发丝界主案/行动作行微标识次案；OBS-7 披露登记首选（若施工则显式承载+文案候选在册）。
5. **设计师裁定项回应**：PRD OQ7（U04 承载方案）设计侧建议=钉住语义的 sticky 承载（垫层细节见 §7.2）；OQ2（U03 溢出容器形态）设计侧建议=自构轻量容器复用 palette-row 词族（§8 OD-22-D2）。
6. **负面结果诚实披露**（§3.10）：Typora 双域不可达；语雀/飞书仅标题级未验证；Notion 首页设计语言零引文；Logseq/Trilium/Joplin 动效面零新引证——均不作断言。

---

## 1. 设计寄存器与延续性声明

- **寄存器**：Product 寄存器（工具型桌面应用，设计服务产品）。标杆=赢得熟悉感：Linear/Notion/Raycast 熟手用户信任判据（design-commands §1）。四维度动作全部按 Product 标杆执行：克制配色（强调色 ≤10%）、单字族固定阶梯、功能性动效 150-250ms、全状态组件。
- **三轴刻度延续上轮零调高**（expert-team-21 DESIGN.md §0.1 在册）：DESIGN_VARIANCE=3（可预测布局纪律）/ MOTION_INTENSITY=2（仅 hover/active/入场档，零持续微动画）/ VISUAL_DENSITY=6（日常应用偏密档——桌面工具条与三列布局既定形态）。本轮为工艺精修批，三轴无调高调低理由（判读）。
- **平台轴**：web（Electron 33/Chromium 渲染层）——通用规则 + Product 寄存器覆盖；无 ios/android 附加规则书。
- **技术栈边界**（架构师 §0/§2 在册）：手写 CSS + 单文件 global.css 分区体系 + 纯 React + 零 UI 框架零动效库；动效表达力边界=CSS-only（Motion 类 spring/布局过渡词汇不引入，仅词汇参照 [D-12 R-14]）。设计建议全部在此边界内给出。
- **延续性**：上轮 R1-R12 裁定面（键帽族案 B/EmptyState 四面同构/badge 同谱拆分/StatusBar 第二暴露面/分屏钮条尾承载等）全部为既得资产零翻案；本轮设计动作=在这些先例上收敛与补规则。

---

## 2. 对标方法与证据档位声明

- **官网直抓**（WebFetch，服务端渲染页）：Things 3/Obsidian/Anytype 成功含设计语言引文；Notion 成功但零设计引文；语雀/飞书仅标题级标「未验证」；Typora 双域不可达（负面结果节 §3.10 单独披露）。原始记录：design/.scratch/research/design/official-site-fetches-2026-12-25.md。
- **GitHub 工艺对标**（Bash curl api.github.com，实时快照+日期落盘）：设计线独立复采 14 仓（与 PM 线 13 仓重叠复采一致，同日微漂移 3 仓属活账户计数正常）+ 新增 lucide/feather 图标工艺基准 2 仓。原始 JSON 14 件 + README 2 件落盘 design/.scratch/research/design/；快照表：github-star-snapshot-design-2026-12-25.md。
- **往轮引证转注**：VS Code 标签溢出语汇 [H-1]（expert-team-21 research-evidence E-3）；PM 线同日实抓 [R-1]~[R-15]（思源/Raycast/Joplin/Trilium/Logseq/Zettlr/shadcn/Radix/Headless UI/Motion 等，设计线不重复抓取，渠道与日期在 PM 线文件在册）。
- **行业知识库基线** [I-n]：content-platform.md / color-palettes.md 第 14 套 / typography-pairings.md / token-standard.md / design-commands.md（技能包内，非联网）。
- **核实状态两档**：每条结论标「实时核实（日期+渠道）」或「行业知识，非实时核实」；源码事实一律 file:line 当日实读（行号漂移坑在册：历史文档行号仅参照）。
- **已知环境坑沿用**：github.com HTML 与 raw.githubusercontent 经 WebFetch 超时（GitHub 面全走 api.github.com curl）；JS 渲染 SPA 文档站仅得标题（标未验证不虚构）；Windows Git Bash python 默认 GBK（本线解析用 node，UTF-8 脚本落盘再读）。

---

## 3. 对标品牌分析（四维度聚焦）

### 3.1 Things 3 —— 动效目的性与组件工艺口碑标杆

来源：culturedcode.com/things/ 官网实抓（WebFetch，实时核实 2026-12-25）[D-1]。往轮 [H-2] 仅引单句，本轮补全一手语境（升级引证非翻案）。

- 动效语法锚点：「Each animation is purposeful.」（Craig Mod）+「Lovely, unfolding animations keep your place」（MacStories）——动效传达「位置保持」语义而非装饰。本产品对应：动效四类规则表（§6.3）每条须回答「传达什么状态变化」；退场即时=位置语义由 React 卸载承载。
- 组件工艺锚点：「every individual bit and pixel has been redesigned and crafted to perfection」（Beautiful Pixels）+「pure craft: Things」——像素纪律是工艺叙事本体。本产品对应：U05 五族四态矩阵收敛=「任意按钮族任意状态长得是一家人」体感锚（PRD §10.2）的同构纪律。
- 界面克制锚点：「a delightful interface that never gets in the way of your work」（The Sweet Setup）+「It's more like a clean, crisp piece of paper」——纸白基调的品类正当性（与本产品「纸白画布」头注 global.css:3 同谱）。
- 键盘效率锚点：「excellent collection of keyboard shortcuts」（Federico Viticci）——键帽族（.kbd）与快捷键表第二暴露面（StatusBar）为品类正确投入（上轮 R8 键帽裁定与 StatusBar 第二暴露面裁定零翻案）。
- 深色模式：官网零提及——不断言。

### 3.2 Obsidian —— 主题体系可演进叙事

来源：obsidian.md 官网实抓（WebFetch，实时核实 2026-12-25）[D-2]。

- 「With thousands of plugins and themes, you can shape Obsidian to fit your way of thinking.」+ Publish 面「Control the look and feel of your site with themes...」——头部笔记产品的视觉定制叙事建立在「主题体系可演进」上。本产品对应：token 分区 + append-only 纪律 + 暗色覆盖分区的「可演进」形态已是同构资产（单人自用范围不承接主题市场叙事——prd.md §2 排除项在册，判读）。
- 抓取限制注记：UI 截图/动画/交互演示为 JS 渲染未捕获；色彩/字体/深色/动效/无障碍五面零文字陈述——不虚构。

### 3.3 Anytype —— 编辑面美学承诺

来源：anytype.io 官网实抓（WebFetch，实时核实 2026-12-25）[D-3]。

- 「Compose beautifully」节区标题 +「Compose anything you can imagine visually」——块编辑器的「美学即产品承诺」话术。本产品对应：阅读/编辑排版精细化（U08 backlog 候选）的品类正当性；本产品编辑面=Markdown 源文+实时渲染（思源同谱 [D-12 R-2]），排版呈现审计（h1-h6/代码/表格/引用 × 字阶映射台账）为该承诺的工程化承载。
- 组件面点名：Block-based editor/Databases/Templates/Widgets；Table/Kanban/Gallery 视图——本产品数据库视图/看板卡（db-board-card）为同品类形态（配方收敛面 §6.4）。
- 抓取限制注记：JS 渲染限制在册，五面零文字陈述不虚构。

### 3.4 Raycast —— 键盘优先与组件库分层（PM 线同日引证转注）

来源：raycast.com（PM 线 [R-8]，实时核实 2026-12-25，设计线转注 [D-12]）。

- 「Our UI component library allows you to concentrate on the logic while we push the pixels」——组件层像素纪律分工叙事。本产品对应：53 组件文件（13118 行，架构师 §1.2）无组件库层，U05 以「CSS 类族收敛 + 审计台账」达成同构纪律（零依赖红线下自建收敛，shadcn「build your own component library」范式思想吸收不引入库 [D-12 R-11]）。
- 「Ergonomic. Keyboard First.」+「Fast. Think in milliseconds.」+「feeling like you're never wasting it」——输入流零等待是效率产品核心面。本产品对应：U01 焦点与输入流精细化（OBS-2 新建即写断点修复）的判据锚。

### 3.5 思源笔记 —— 排版承诺与动效可降级（PM 线同日引证转注）

来源：b3log.org/siyuan/（PM 线 [R-1][R-2]，实时核实 2026-12-25，转注 [D-12]）。

- 「用 Markdown 写作时，思源会实时显示排版效果。」——排版呈现是中文知识管理品类核心承诺（本产品阅读区同谱，U08 台账化候选）。
- 「动画有些卡顿？切换到静态背景」——动效可降级承诺先例。本产品对应：reduced-motion 全局归零（global.css:397-402，唯一媒体查询）为更彻底形态（零逐组件处理/零 JS/零 matchMedia），U07 规则表须保持该自动覆盖承诺。
- snippet 机制开放样式定制——token 分区可演进叙事的中文品类同构。

### 3.6 VS Code —— 标签溢出语汇与桌面设计原则（往轮引证）

来源：[H-1] expert-team-21 research-evidence E-3（2026-12-25 同日实抓在册）；Zettlr README [D-12 R-6]。

- 「If you'd like an editor tab to always be visible, you can pin it to the editor tab bar.」——钉住语汇：高频常驻、低频溢出。本产品对应：U04 尾置分屏钮承载（OBS-3）与 U03 动作行分组（OBS-4）的成熟语汇参照系。
- 溢出三式（下拉列表/wrapped 多行/钉住 pin）+ 面板内「?」发现性——溢出承载的三形态判据（U03 溢出容器选型评估面）。
- Zettlr「ordered according to desktop design principles, rather than website layouts」——桌面工具条承载判据：工具型产品的信息架构按桌面原则（紧凑/常驻/可达）而非网站留白原则。本产品三列布局+动作行治理（U03）同判据。

### 3.7 组件工艺范式组（PM 线同日引证转注）

来源：README 实抓（PM 线 [R-11]~[R-14]，实时核实 2026-12-25，转注 [D-12]；star 快照设计线独立复采一致 [D-8]）。

- shadcn/ui（131,540 star）：「A set of beautifully designed components that you can customize, extend, and build on... Use this to build your own component library.」——零依赖下自建组件族收敛的同构范式（吸收思想不引入库）。
- Radix Primitives（19,870 star）：「focus on accessibility, customization and developer experience」——可访问性（焦点管理/对比度/键盘可达）是设计系统基元层纪律。本产品对应：U02 焦点环审计 + 对比度台账 + focus-visible 全局规则的基元定位。
- Headless UI（28,878 star）：「completely unstyled, fully accessible UI components」——样式层与行为层分离；CSS 类族收敛判据参照（U05）。
- Motion（37,368 star）：「Gestures, springs, layout transitions, scroll-linked effects, timelines」——**仅动效词汇参照**：零新增依赖红线下不引入；用于界定 CSS-only 表达边界与「不做清单」（spring/布局过渡/scroll-linked 词汇登记不做）。

### 3.8 图标工艺基准 —— Lucide / Feather（设计线新增）

来源：api.github.com README raw 实抓（实时核实 2026-12-25）[D-9][D-10]；本产品图标契约源码实读 [S-10]。

- Feather（26,044 star）：「Each icon is designed on a 24x24 grid with an emphasis on simplicity, consistency, and flexibility.」；默认惯例 stroke-width 2 / round cap+join / currentColor。
- Lucide（26,735 star，Feather 社区 fork）：「Beautiful & consistent icon toolkit made by the community.」+「2000+ vector (svg) files」；拒收品牌 logo 理由含「design consistency concerns」——一致性治理是图标库纪律核心。
- 本产品对照：Icon.tsx 渲染契约 viewBox 24 / fill none / stroke currentColor / stroke-width 1.5 / round cap+join（头注实读）——网格惯例与两库一致；**笔画 1.5 低于两库默认 2**：更轻视觉笔画，与纸白细发丝边框语言（--border 族 1px 发丝）同谱，属有意选择（登记为既有工艺佐证，零改动面）。30 名锁定（core 20 + objects 8 + media 2，vendoring 自 Tabler Icons MIT + Lucide 集）+ IconName 编译期白名单 + icon-governance 守护例在册——一致性治理形态与两库纪律同构。本轮新 UI 元素（溢出钮等）一律 30 名内复用或纯文本按钮先例（PRD §12 声明）。

### 3.9 横向对照总表（四维度 × 品牌）

| 品牌（核实状态） | ①token/视觉 | ②布局/IA | ③组件精细化 | ④交互/动效 | 本产品映射 |
|---|---|---|---|---|---|
| Things 3（实时核实 [D-1]） | 纸感克制界面 | 任务列表层级 | 「crafted to perfection」像素纪律 | purposeful 动效+位置保持 | 动效规则表/U05 体感锚/纸白基调正当性 |
| Obsidian（实时核实 [D-2]） | 主题体系可演进 | 个人化工作空间 | 插件与主题面 | 本轮零引证 | token 分区 append-only 同构 |
| Anytype（实时核实 [D-3]） | 「Compose beautifully」 | 块+多视图 | 块组件族 | 「Natural touch and scroll」（话术级） | 排版台账/卡片配方收敛 |
| Raycast（同日转注 [D-12]） | 克制深色工艺 | 键盘优先布局 | 组件库分层「push the pixels」 | 毫秒体感零等待 | U05 收敛/U01 输入流 |
| 思源（同日转注 [D-12]） | snippet 样式定制 | 多标签分屏明示卖点 | 排版实时呈现承诺 | 动效可降级承诺 | 阅读台账/U04/U07 reduced-motion |
| VS Code（往轮 [H-1]） | 配色主题面广 | 标签溢出三式+钉住+「?」发现性 | 桌面工作区语汇 | 本轮零新引证 | U03/U04 承载语汇 |
| Zettlr（同日转注 [D-12]） | 主题/暗色/自定义 CSS | desktop design principles | 本轮零引证 | 本轮零引证 | U03 工具条判据 |
| shadcn/Radix/Headless UI/Motion（同日转注 [D-12]） | token 纪律/可访问基元 | — | 自建组件库范式/unstyled 可访问 | 动效词汇边界（不引入） | U02/U05/U07 判据 |
| Lucide/Feather（实时核实 [D-9][D-10]） | — | — | 24 网格/一致性治理/stroke 惯例 | — | 图标契约佐证（1.5 笔画有意选择） |

### 3.10 负面结果与未验证（单独披露，不虚构）

1. **Typora**：typora.io Connect Timeout + typora.club DNS ENOTFOUND——双域不可达 [D-7]，零断言（与 PM 线附录同环境互证）。
2. **语雀**：JS 渲染 SPA 仅得标题「语雀，为每一个人提供优秀的文档和知识库工具」[D-5]——标「未验证（标题级）」，除定位句外零断言。
3. **飞书**：/product/notes 404；/product/docs 仅得标题「文档 - 飞书官网」[D-6]——标「未验证（标题级）」。
4. **Notion**：首页抓取成功但设计语言零引文（价值主张全 AI/团队知识叙事）[D-4]——本轮不作 Notion 视觉断言。
5. **Obsidian 文档站**（obsidian.md/help/）：JS 渲染仅得标题（PM 线 [R-7] 注记）——文档级细节未验证。
6. **Logseq/Trilium/Joplin 动效面**：本轮零新引证（PM 线 §3.1 同口径）——不作断言。
7. **GitHub search 品类词检索**：以 AI 周边仓为主（PM 线 search_pkz.json 判读）——未采纳入对标矩阵。

---

## 4. 现状设计系统审计（源码只读，file:line 证据，2026-12-25 实读）

### 4.1 token 分区盘点（global.css:11-303「唯一允许字面量视觉参数的区域」）

**:root 分区（:12-192）七族**：

| 族 | 成员（变量名指称，零 hex 复述） | 行号 | 备注 |
|---|---|---|---|
| 表面分层 | --bg / --surface / --bg-alt / --bg-hover / --border / --border-strong | :16-21 | 画布→表面→悬浮/输入底阶梯 |
| 墨色字阶 | --text / --text-dim / --text-faint | :24-26 | 三级前景 |
| 主色 teal 族 | --accent / --accent-strong / --accent-soft / --accent-softer / --on-accent / --accent-deep / --accent-bright / --brand-gradient / --accent-border(-strong) / --accent-strong-border / --accent-ring / --accent-selection / --accent-pulse / --sheen | :29-45 | 头注「文字态用深色档保证对比度」纪律在位；--brand-gradient 为 teal 族组装型（明暗自适应） |
| 语义色 | --danger 族 5 / --ok(+ring) / --mark(+text) / --warn 族 5 | :48-61 | 四语义完整 |
| 徽标色 | --warn-badge-bg/fg / --badge-note-bg / --badge-link-bg/fg / --badge-video-bg/fg / --badge-music-bg/fg / --badge-lock / --find-toggle-active | :64-78 | 「同值不同角色拆独立 token」纪律头注在册（:63-65） |
| 底/滚动条/遮罩 | --code-bg/fg/fg-strong / --quote-bg / --input-bg / --scrollbar-thumb(-hover) / --mask-bg | :81-92 | |
| 弱化色+标签色板 | --todo-done / --wiki-unresolved / --tag-color-{red,orange,amber,green,sky,indigo,violet,pink} 八键 | :98-114 | 色相环克制取八避开主色近邻（头注在册） |
| 圆角 | 2xs 3 / xs 6 / sm 8 / md 10 / lg 14 / xl 16 / pill / circle（8 档） | :117-124 | |
| 阴影 | --shadow-xs/sm/md/lg + --ring（accent-soft 3px 环） | :127-131 | **五枚在位但使用规则无台账**（差距 O-1） |
| 字号 | micro 11 / caption 12 / caption-lg 12.5 / body 13 / body-lg 13.5 / base 14 / lg 15 / xl 16 / 2xl 22 + --font-mono（10 档） | :134-143 | 12.5/13.5 中间档等值红线在册（:133 注释） |
| 阅读字号链 | --reader-font-size（默认=lg 精确等值）/ -compact / -large | :147-149 | data-font-size 三档挂载（:308-314 两块仅 var() 引用） |
| 间距 | 3xs 2 / 2xs 3 / xs 4 / sm 6 / md 8 / lg 10 / xl 12 / 2xl 14 / 3xl 16 / 4xl 24（10 档） | :152-161 | 一次性结构值豁免制在册 |
| 布局 | sidebar 200 / list 340 / topbar 52 / reader 840 / modal 480 / palette 560 / outline 240 | :164-170 | |
| 动效 | --duration-fast 150ms / --duration-base 250ms / --ease-standard / --ease-out / --motion-distance-sm 4px / --motion-translate-md 8px / --motion-scale-press 0.98 | :171-180 | C18 头注「不增 --duration-slow 从简」纪律在册（:174-176） |
| 图标尺寸 | sm 16 / md 20 / lg 24 三档 | :189-191 | 描边 1.5/viewBox 24 为 Icon 组件内部常量不入 token（:187-188 防过度 token 化裁定） |

**字体栈缺口**：body font-family 字面量在 :331（"Segoe UI"/"Microsoft YaHei"/system-ui/-apple-system 栈）——分区外字体字面量（tokens.test 治理面为 #hex/rgba 不涉字体栈，合法但**未 token 化**）；无 --font-body/--font-display token（差距 O-4；token-standard A1 三栈基线对照）。--font-mono 已 token 化（:143）。global.css:4 头注「仅使用系统字体，零外部资源（离线可用）」为既定红线。

**守护面**：tokens.test.ts 13 例——分区结构完整 / 分区外零 #hex 与零 rgba / 必备名单最小集 / 既有值保留不改等值红线 / radius/font-size 零裸值 / box-shadow 零色值字面量 / 间距刻度零裸值 / 列宽三处同源 / 豁免清单钉死；暗色族 4 例（覆盖分区位于 token 分区内 / COLOR_TOKENS 名单全量覆盖防漏调校 / color-scheme 声明 / 分区外零字面量）。COLOR_TOKENS 名单实读 tokens.test.ts:81-117（约 60 枚，含标签八键与 badge 族）。

### 4.2 深色三态机制

- 挂载：设置三模式 light/dark/system（App.tsx:229-239 有效主题推导 + matchMedia 监听）→ document.documentElement data-theme 恒二值；light 无覆盖块完全惰性（浅色零回归设计，global.css:197-198 头注）。
- 覆盖分区（:201-302）：**仅覆盖颜色类 token**；结构类豁免登记注释在册（:296-301：圆角/字号/间距/布局/动效/--shadow-*/--ring/--brand-gradient/--font-mono/--reader-font-size/--layout-*/--icon-size-*）；color-scheme: dark 原生协调（:203）；--brand-gradient 组合型豁免（:226，var 组装自动随 accent 系）。
- 调校基准（:199-200 头注）：画布 < 表面 < 悬浮暗色阶梯；主色同族提亮保暗底对比；正文对表面约 12:1。本线实测复核（[D-11]）：深色 --text on --surface 14.05:1 / --text-dim 7.54:1 / --accent on --surface 9.22:1 / btn-primary 暗值 8.26:1——基准表口径成立；唯 --text-faint 4.08-4.41:1 处正常字号线下方（元信息级边缘，登记 U02 台账）。
- 新增颜色 token 义务：暗色覆盖分区同步 + COLOR_TOKENS 名单登记（架构师 §0 契约面在册）——本轮全部建议遵守。

### 4.3 密度三档与行高四值

- 密度覆盖块（global.css:978-993）：section 级 data-density 属性驱动；compact = padding sm/xl（6/12）+ 摘要行隐藏（:987-989）；standard 默认档零规则零回归；loose = padding 2xl/xl（14/12）。基础 .list-item padding lg/xl（10/12，:916-918）。仅结构 token（间距族）——暗色零改动口径；字号不变（密度 ≠ 字号，头注 :978-981）。
- 行高四常量：constants.ts:274-280（COMPACT 64 / STANDARD 108 / LOOSE 116 / PIN_TITLE 26）；ItemList.tsx:342 密度→行高映射；rig 实测 57.2/104.4/112.4/25.6 全落 ±20% 带零修正义务（CHANGELOG [0.21.0] 在册，架构师 §1.1 转注）。
- 设计侧判读：密度/行高资产已经 rig 标定「足够好」（PRD §9.4 同判读）——U10 列表行节奏精修边际收益低，本轮冷却合理（ItemList 往轮四迭代触碰史，R2 纪律）。UI 主题若改行几何（padding/字号/摘要行）= 行高常量联动义务（架构师 §4.1 红线）。

### 4.4 组件视觉族现状（五十三组件，13118 行，架构师 §1.2 清单在册；本线实读关键族）

| 族 | 现状形态（file:line） | 状态覆盖 | 判读 |
|---|---|---|---|
| 按钮 | .btn 32px 高/radius-sm/shadow-sm/13px 500（:555-566）；变体 primary（accent 底+on-accent 字 :593-597）/danger/sm 及四激活态类（pin/outline/focus/link 激活态族，:2325-2631 区——仿 btn-pin-active 先例注释在册）；btn-icon 图标+文字 flex（:583-591 区，C110 批 1 接线面） | hover(:568)/active(:573+:417 scale 0.98)/disabled(:577 opacity 0.45+not-allowed+去影) 三档齐；focus 走全局 :focus-visible | 三档选择器纪律（:hover:not(:disabled) 形）为五族收敛先例（O-11）；btn-primary 字色对比 3.74:1 实测（O-3） |
| 卡片 | 无通用 .card；db-board-card（:4257）/weekly-card（同配方 :5032-5035 注释在册）/hover-preview-card（:2483）/selection-ai--card（:4840）——配方 = --surface 底 + 1px --border + --radius-sm | hover（:4270）/active（:4275） | 散建同配方（O-12 台账收敛件；「大纲/链接/历史同族形态」注释先例 :2362） |
| 表单 | search-input 34px 高/bg-alt 底/透明边框（:490-500）；focus 三件 = surface 底+accent 边框+ring 影（:510-514）；editor-input/textarea（:1489-1533）；form-label caption/500/text-dim（:1602-1608）；list-sort-select（:3192 区，:focus-visible 特定块 :3202） | hover(:506)/focus(:510)/placeholder(:502) | 输入焦点语言 = 底+边+环三件（与按钮 outline 语言双轨——O-2 盘点件） |
| 弹窗 | modal-mask（z100/mask-bg/blur(2px)/kb-fade-in 150ms，:1553-1565）+ modal（480px/max-h 86vh/radius-lg/shadow-lg/kb-rise-in 250ms，:1567-1578）+ modal-wide 620（:1580）+ title（xl/650/-0.01em，:1584-1589）+ actions（flex-end/gap-md，:1591-1596） | 入场动效齐（C18 ① :1562/:1576 注释在册）；对话框族 12 件消费此族（架构师 §1.2 :69 清单） | 骨架在位——收敛面 = 各 Dialog className 引用对齐审计（U06 backlog/U05 审计面，O-12） |
| 徽标 | .badge 基础（micro 11/500/line-height 18/radius-xs，:1011-1019）+ 类型徽标四枚（note/link/video/music :1021-1039）+ 角色态徽标（warn/sync/lock :2030-2045；enc :5001-5004）+ 场景徽标（history-* 四枚 :2729-2747） | 静态族（无交互态——语义正确） | 13 类徽标三语义并存；「同值不同角色拆独立 token」纪律先例（:63-65）；badge-video 4.45:1/badge-lock 4.15:1 临界（O-3） |
| 键帽 | .kbd 五要素（search-kbd 泛化 = R8 案 B 裁定面、C122 施工项在册：border/bg/micro/mono/line-height 16，:4987-4997）+ search-kbd 搜索框专属锚（position:absolute，:516-530） | 上轮 R8 裁定面 | 三面消费一致性（palette/ReviewView/快捷键表）在位——U05 复查零弱化件 |
| EmptyState | 五槽位族（52px 渐变容器 glyph 24px + title/desc/actions，:1111-1161）；四面同构（list/weekly/review/database 槽位挂接）；palette-empty 在位（CommandPalette.tsx:223）；双装饰互斥裁定（:1156-1161） | 入场 kb-fade-in（:1136） | 上轮收敛先例零弱化复查件（U05）；glyph 色弱化墨色 + accent 配额保护裁定在册（:1128-1131） |
| StatusBar | 30px 高/caption 12/text-faint（:1769-1780）；status-item/path（ellipsis 320）/msg-error(danger)/msg-info(ok)/mcp-dot on-off 状态点（:1782-1828）/status-link 可点击文本先例 | 状态点双通道（色点+环 :1823-1826） | text-faint 消费面 = 对比度台账高风险面登记（O-3）；第二暴露面（快捷键/到期位）上轮裁定在册 |
| TabBar | 单行 overflow-x auto（:5219-5229）；item hover/active 中性强调族（:5242-5252）；关闭钮三态钉死（hover 浮现/激活恒显/焦点恒显，:5277-5297）；分屏钮 margin-left:auto 条尾常驻（:5309 区）+ 状态感知双 title（TabBar.tsx:115） | 三态纪律在册（上轮 §5.3 施工防漏义务） | OBS-3 溢出态尾置钮出视框（rig：6 标签 scrollW 616 vs clientW 340）——U04 承载面（§7.2） |
| 列表行 | padding lg/xl/radius 10（:916-918）；hover bg-alt（:922）；active = accent-softer 底 + inset 1px accent-ring + title accent-strong（:926-935）；time 列 tabular-nums（:970-976） | hover/active 齐 | 选中态用内环非阴影（Hairline First 同谱）；行高常量联动义务（§4.3） |
| 动作行 | viewer-actions flex-wrap + row-gap sm + min-width 0（:1184-1193，Bug #3 防御在位）；18-19 条件钮（ViewerEditor.tsx:956+ 五条件渲染面） | 各钮走 .btn 族态 | OBS-4 三行折行拥挤（rig：btnSumW 1276.6 vs rowW 633 @1280）——U03 治理面（§7.3） |
| 顶栏 | 固定高 52（--layout-topbar-height，:438 消费）；brand 20px 渐变圆角块（--brand-gradient+inset sheen，:455-462 区）；actions nowrap（:465-469 区）；六钮+sync-status（App.tsx:406-437） | — | OBS-7 960 flex 涌现态（rig S11 headerH 89 vs 设计 52）——U03 降级面（§7.5） |

### 4.5 无障碍现状

- **focus-visible**：全局规则 :382-385（2px accent outline + 2px offset）覆盖全交互面基线；特定面强化 4 处（tag-color-btn :786 / list-sort-select :3202 / viewer-find-input :3300 / tab-bar-close :5295 经 focus-within 链达）。**覆盖面零审计台账**（差距 O-2，U02 交付物）。
- **reduced-motion**：全局归零 :397-402（transition/animation 双 none !important）——唯一媒体查询；零逐组件处理/零 JS/零 matchMedia（:407-408 头注）。新增动效面自动覆盖承诺在册。
- **ARIA/语义**：aria- 属性 106 处（grep 实测 [S-13]）；Icon a11y 双模（缺省装饰 aria-hidden；label 提供 → role=img + aria-label + title，Icon.tsx:14-16/57-60）；aria-live=polite（CaptureWindow.tsx:98）；role=grid/group/tablist 族（CalendarView.tsx:91/229 等）；tablist a11y 结构锁逐字钉（batch5 it11，架构师 §7.2 在册）；双通道纪律先例（色点+文本，CalendarView :62 注释「dot/色值为辅助非唯一信息源」）。
- **键盘**：C122 键位体系（lib/shortcut-table.ts 注册表 + lib/shortcuts.test.ts 131 例——prd §11「C122 键位体系上轮已建」口径在册）；closeTopLayer 21 槽层序（架构师 §0 overlayOpen 面；上轮 DESIGN §10 零新增自证在册）；roving tabindex（CalendarView）；纯键盘旅程三段键链（上轮 AC-03 面在册）。
- **判读**：无障碍基元面成熟（全局焦点规则/动效归零/双通道纪律）；欠账在「台账化」（焦点覆盖面/对比度实测/状态覆盖审计）——与 PRD U02/U05 交付物对齐。

### 4.6 对比度实测稿（[D-11]，node 脚本 contrast-audit-draft.mjs，WCAG 2.x 相对亮度公式）

31 对 token 色对实测（全表落盘 design/.scratch/research/design/contrast-audit-draft-output.txt）。摘要（正文值见该文件）：

| 面 | 浅色侧 | 深色侧 | 判读 |
|---|---|---|---|
| --text on --surface | 14.65:1 达标 | 14.05:1 达标 | 正文双底优 |
| --text-dim on --surface | 4.97:1 达标 | 7.54:1 达标 | 次级双底达标 |
| --text-faint on --surface / --bg | **2.58 / 2.38:1 低于 3:1 线** | 4.08 / 4.41:1（正常字号线下方） | **浅色侧高风险**——消费面：list-item-time(:973)/status-bar(:1779)/empty-state-desc(:1147)/search-kbd(:525)/palette-group-title(:2256) 等元信息级小字 |
| btn-primary（白字对主色底） | **3.74:1（13px/500 属正常字号，AA 不达标）** | 8.26:1 达标 | 最高频面（新建笔记 CTA）——修正候选登记 OD-22-D6 |
| --accent on --surface | 3.74:1（大字线上方/正常字号下方） | 9.22:1 | 文字态走 --accent-strong（5.47:1 达标）纪律已在位（:28-29 头注）——accent 裸值消费面审计件 |
| 徽标族 fg on bg | note 4.91 / link 4.59 / **video 4.45 临界** / music 5.17 / **lock 4.15 临界** | 全达标（5.54-9.01） | 浅色侧两枚临界——U02 台账修正候选 |
| warn/mark 面 | 5.01 / 6.44 达标 | 10.17 / 7.73 达标 | 双底健康 |

口径注记：本测为 token 对级粗测稿（设计侧脚本实测，实时核实 2026-12-25）；消费面全量台账（组件×字号×档位）= U02 迭代交付物；修正值触 token = 只增不改纪律内处理或豁免登记（PRD §10.2 U02 验收口径 + OQ3 目标线联动）。

### 4.7 审计结论：资产清单与差距清单

**资产（零翻案面）**：token 七族分区+13 例守护 / 暗色三态独立调校 / 密度三档+行高四值 rig 标定 / append-only 分区纪律 / 图标 30 名契约+a11y 双模 / 动效四类雏形+reduced-motion 全局归零 / EmptyState 四面同构+键帽族+徽标拆分纪律 / focus-visible 全局规则 / 三档按钮选择器纪律 / tabular-nums 与双通道 a11y 先例。

**差距（→ §5 机会编号）**：O-1 高度选型无规则 / O-2 焦点语言双轨无台账 / O-3 对比度高风险面（实测稿已供基线）/ O-4 字体栈未 token 化 / O-5 阅读排版映射无台账 / O-6 动作行容量超 / O-7 尾置钮出视框 / O-8 顶栏窄屏静默面 / O-9 palette 过滤态可辨性弱 / O-10 列表行节奏（冷却）/ O-11 状态族覆盖未审计 / O-12 弹窗与卡片配方散建 / O-13 动效四类无规则表 / O-14 输入流断点（OBS-2）/ O-15 加载感知层零 / O-16 徽标/卡片台账。

---

## 5. 对标差距分析：四维度改进机会清单（16 项）

> 每条：对标来源（锚点）+ 核实状态 + 适用主题维度 + U 映射 + 现状证据。优先级判读列（高/中/低）为设计侧建议，排期裁定权在编排者。

| # | 改进机会 | 对标来源 | 核实状态 | 维度 | U 映射 | 现状证据 | 优先级 |
|---|---|---|---|---|---|---|---|
| O-1 | 高度（elevation）使用规则表：按钮常驻影/卡片发丝优先/浮层候选档/对话框重档/选中态内环——每档引既有 token，零新阴影 token | design-commands「Hairline First」+ token-standard elevation 三级 [I-2]；Radix 基元纪律 [D-12 R-12] | 行业知识库基线+同日引证 | ① | U02 | 阴影五枚在位无规则（global.css:127-131）；卡片发丝配方先例（:5032-5035）；选中内环先例（:928-931） | 高（U03 溢出容器选型依赖） |
| O-2 | 焦点语言盘点与规则表：outline 环（按钮/通用）与 ring 影+底边三件（输入）双轨登记；focus-visible 覆盖面 100% 审计台账；特定面 4 处强化块归册 | Radix「accessibility...developer experience」[D-12 R-12] | 同日引证 | ①④ | U02 | :382-385 全局 + :786/:3202/:3300/:5295 特定；输入三件 :510-514；--ring :131 | 高 |
| O-3 | 对比度台账与高风险面修正候选：text-faint 元信息档治理（新专属 token append 或消费面上调二案）；btn-primary 底色候选；badge-video/lock 临界复核 | WCAG AA [I-3 行业知识]；Radix [D-12]；本线实测 [D-11] | 实测稿实时核实（2026-12-25 脚本） | ① | U02 | §4.6 全表；消费面 :973/:1779/:1147/:525/:2256/:593-597 | 高（OQ3 目标线联动） |
| O-4 | 字体 token 化：--font-body append（值=既有系统栈逐字，零视觉变化）；消费面 :331 迁移 var 引用（受控登记）；--font-display 是否增设登记判读（产品界面单字族纪律下建议不增设，登记理由） | token-standard A1 三栈 [I-2] | 行业知识库基线 | ① | U02 | :331 字面量实读 [S-11]；:143 mono 已 token 化先例 | 中 |
| O-5 | 阅读排版字阶映射台账：h1-h6/代码块/表格/引用/列表 × 字号阶梯与间距节奏逐项登记；行高四值常数零改动 | 思源「实时显示排版效果」[D-12 R-2]；Anytype「Compose beautifully」[D-3]；content-platform「视觉层次分明」[I-1] | 同日引证+实时核实+行业知识库 | ① | U08（backlog） | reader 三档已标定（:147-149/:308-314）；映射无台账 | 中（边际收益低判读在册） |
| O-6 | 动作行分组重排+溢出容器组合：三段分组（面板组/动作组/主操作组）+ 组间节奏 > 组内 + 低频入自构溢出容器；容量算式披露（§7.3） | VS Code 溢出三式/钉住 [H-1]；Zettlr desktop principles [D-12 R-6] | 往轮在册+同日引证 | ② | U03 | :1184-1193 折行防御；rig btnSumW 1276.6 vs rowW 633（OBS-4） | 高（本轮最大件） |
| O-7 | 尾置分屏钮恒可见承载：sticky 定位+实色垫层左发丝线（视觉细节 §7.2）；960/1280 双宽一致 | VS Code pin 语汇 [H-1] | 往轮在册 | ② | U04 | TabBar.tsx:111-119 末 child；:5309 区 margin-left:auto；rig 616/340（OBS-3） | 高（S 档快赢） |
| O-8 | 顶栏窄屏显式降级：静默隐藏零容忍——披露通道或显式承载（形态与文案候选 §7.5）；palette 等价覆盖度核验前提 | Nielsen 系统状态可见性/识别而非回忆 [I-3 行业知识]；Raycast 键盘优先 [D-12] | 行业知识+同日引证 | ② | U03 | :438 固定 52 + :465 nowrap + App.tsx:406-437；rig S11 headerH 89（OBS-7） | 中（单人 1280+ 主场景判读） |
| O-9 | palette 过滤态可辨性：组间发丝界主案（纯 CSS append 零结构触）/行动作行微标识次案（触发条件=rig 复测）；a11y 双通道不破坏 | design-commands layout「紧组+大分离」Gestalt [I-2]；VS Code 面板内发现性 [H-1] | 行业知识库+往轮 | ②④ | U01 | :2252-2259 组头微标签弱权重实读 [S-12]；rig 双 kbd null（OBS-5） | 高（与 OBS-2 同批） |
| O-10 | 列表行信息节奏：三档密度 × 行内元素（标题/元信息/徽标/标签）排布审计；搜索命中高亮与选中态联动细则 | content-platform「信息密度与阅读舒适度的平衡」[I-1] | 行业知识库基线 | ② | U10（backlog/冷却） | :916-993 密度三档 rig 已标定（±20% 带） | 低（冷却一轮在册） |
| O-11 | 五族四态矩阵收敛：btn/btn-icon/btn-sm/input/badge × hover/active/focus/disabled 覆盖率 100% 或逐格豁免；三档选择器纪律泛化；disabled 配方泛化 | Raycast「push the pixels」[D-12 R-8]；shadcn 自建组件库 [D-12 R-11]；Headless UI unstyled 可访问 [D-12 R-13] | 同日引证 | ③ | U05 | :568-581 三档先例实读；53 组件审计面（架构师 §1.2） | 高（维度③硬约束件） |
| O-12 | 弹窗骨架同构审计：≥10 Dialog 对 mask/panel/title/actions 词族逐项登记（读多改少）；卡片配方族台账（db-board-card/weekly-card/hover-preview-card 同族形态登记） | Radix dialog 基元 [D-12 R-12]；design-commands Kit Consumption Rule [I-2] | 同日引证+行业知识库 | ③ | U06（backlog）/U05 审计面 | :1553-1596 骨架在位；:4257/:5035/:2483 散建同配方；:2362 同族形态注释先例 | 中 |
| O-13 | 动效四类规则表：入场（rise 族/fade 族选型判据）/退场（即时形态登记）/hover（过渡族）/按压（scale token）；新面动效选型决策树；duration/位移全引既有 token 零新增 | Things 3「Each animation is purposeful」[D-1]；思源可降级承诺 [D-12 R-2]；Motion 词汇边界 [D-12 R-14 不引入] | 实时核实（官网）+同日引证 | ④ | U07（backlog）/U01 焦点面 | :387-424 四类雏形在位无规则表；:174-176 从简纪律 | 中 |
| O-14 | 输入流焦点反馈：普通新建路径自动聚焦（仅新建路径裁定 §7.1）+ caret 落位 + 文本输入 focus 环噪音登记 | Raycast「Think in milliseconds」/键盘优先 [D-12 R-8] | 同日引证 | ④ | U01 | MarkdownEditor.tsx:208-221 机制在位普通路径未置位；rig 30 字符未落达（OBS-2） | 高（每日首动作） |
| O-15 | 加载与空态感知层：列表/阅读区/palette 三面骨架词族 + 渐显（kb-fade-in 复用）；虚拟窗/分片调度面零退化 | content-platform「骨架屏+渐显动画」[I-1] | 行业知识库基线 | ④ | U09（backlog） | 空态族在位（:1111-1161）；骨架面零；C120/C121 调度纪律（架构师 §1.4） | 低（C=60% 碰撞风险在册） |
| O-16 | 徽标分类学台账：类型/角色态/场景三语义登记；若新增行类徽标（O-9 次案）循「同值不同角色拆独立 token」纪律 + COLOR_TOKENS 名单同步 | 现状内部纪律（:63-65 注释）+ badge-enc 先例（:5001-5004）；Lucide 一致性治理 [D-9] | 源码实读+实时核实 | ③ | U05 | 13 类徽标实读（§4.4）；tokens.test:81-117 名单惯例 | 中 |

四维度覆盖核验：① O-1/O-2/O-3/O-4/O-5（5 项）；② O-6/O-7/O-8/O-9/O-10（5 项）；③ O-11/O-12/O-16（3 项）；④ O-13/O-14/O-15/O-9 交叉（3+1 项）。与 PRD 候选池 U01-U10 全映射，无超纲机会项。

---

## 6. 设计方向建议（本轮迭代升级的视觉方向）

### 6.1 配色基调：维持纸白 + teal（不换基调）

**裁定建议与论据**：

1. **守护面约束**：tokens.test 等值红线（既有值保留不改，:166-175 区）+ 13 例保护 + COLOR_TOKENS 名单钉死——换主色基调 = 守护面翻案 + 全消费面视觉漂移，与任务书「在既有体系上迭代升级而非推倒重来」直接冲突（prd.md 定位句）。
2. **知识库基线佐证**：color-palettes 第 14 套「生产力青绿」Primary 与本产品 --accent 同值同源（适用行业「生产力工具、笔记、任务管理」；设计意图「Teal 让人专注」）——既有选择本就是行业推荐解（[I-1]，行业知识非实时核实；同值关系为源码实读事实（token 分区 :29-45 与知识库色板值对照））。
3. **对标面支撑**：纸白画布+单一强调色为 Product 寄存器克制纪律的标准形态（design-commands §1）；Things 3「clean, crisp piece of paper」纸感叙事 [D-1] 与 global.css:3「纸白画布」头注同谱；teal 在中文知识管理品类无撞脸风险（角色文件 AI 反模式清单在册：紫粉渐变主视觉为 P0 禁区——teal 纸白谱系与之相避）。
4. **深色侧已独立调校**：暗色阶梯（画布<表面<悬浮）+ 主色同族提亮 + 正文 12:1 基准（:199-200 头注）经本线实测复核成立（§4.2/[D-11]）——三态体系无重构理由。

**有实据的微调候选（均登记 OPEN-DECISIONS，不在本轮擅自改值）**：

- 候选 A（OD-22-D6）：btn-primary 底色明档——实测白字对主色底 3.74:1 不达 AA 正常字号线；候选修正 = 底色取 --accent-strong 明档（该档对表面 5.47:1 达标，且为既有 token 零新增）。代价 = 主按钮视觉漂移面（最高频 CTA 面），rig 明暗双底对照义务 + U02 OQ3 目标线联动裁定。
- 候选 B（OD-22-D7）：text-faint 元信息档治理——浅色侧 2.38-2.58:1 为全 token 集最低面。两案：b1 新增专属元信息 token（append-only，值介于现有 faint/dim 之间，暗色覆盖+名单同步义务）；b2 消费面上调至 --text-dim（零新 token，代价 = 元信息/正文层级差收窄）。设计侧倾向 b1（层级语义保留）但两案均待 U02 消费面台账后裁定。
- 其余语义色/徽标色/标签八键：双底实测健康或临界可接受（临界两枚入 U02 台账复核），零基调改动建议。

### 6.2 字体排印配对建议：系统字体栈延续 + 五件精细化

**配对裁定**：不引入外部字体。理由：global.css:4「仅使用系统字体，零外部资源（离线可用）」为既定红线 + 零新增依赖 + Windows 装机面（Segoe UI/微软雅黑原生在位）；知识库 typography-pairings 的 Google Fonts 配对推荐为 web 在线场景知识，本产品离线桌面场景**不适用**（诚实登记不适用理由，非忽略基线）。现有栈 "Segoe UI"/"Microsoft YaHei"/system-ui/-apple-system（:331 实读 [S-11]）+ mono 栈（:143）维持——中文界面下 Segoe UI 拉丁 + 雅黑 CJK 为 Windows 原生最优配对（行业知识档）。

**精细化方向（五件，全部零视觉漂移或受控登记）**：

1. **字体 token 化**（O-4）：--font-body append（值=既有栈逐字零变化）；:331 迁移 var 引用；--font-display 建议不增设（产品界面单字族纪律——design-commands Product 寄存器「字体一族往往够用」；登记判读防后人疑问）。
2. **字重三级收敛登记**：现状实读 500（btn/badge/empty-title/form-label）/600（组头/tab 激活）/650（brand/modal-title）三档混在——知识库 400/510/590 三级制不适用系统字体渲染现实（非可变字重加载，奇数字重就近取整档）。建议 U05 审计面登记现状三档为纪律（500 正文强调/600 次标题/650 大标题），不引入 510/590（渲染不确定面）。
3. **字距纪律复核**：负字距（brand :449/modal-title :1587 均 -0.01em）与微标签正字距（组头 +0.08em ≥ 知识库 ALL CAPS 线 0.06em，:2258）已在位；CJK 正文零字距合规——零改动，台账登记。
4. **tabular-nums 扩展候选**：list-item-time 先例（:974）——计数面（周度计数卡/状态栏计数）扩展候选登记 U05/U10 审计面（零风险件）。
5. **字号阶梯零触碰**：10 档（11-22）+ reader 三档（14/15/16）已经 rig 标定；body 13px 低于知识库 14-16px 基线但 = 桌面信息密度纪律（VISUAL_DENSITY=6 上轮零调高）+ 等值红线守护——维持（判读登记：偏离知识库基线的理由在册，非疏漏）。

### 6.3 动效语法建议：四类规则表草案（尊重 reduced-motion）

**规则表草案**（U07 承载候选的输入；每类传达的状态变化语义为 Things 3「purposeful」纪律锚 [D-1]）：

| 类 | 触发面 | 形态 | 时长 token | 缓动 | 语义 |
|---|---|---|---|---|---|
| 入场·浮层 | 对话框/palette/面板/溢出容器 | kb-rise-in（opacity+8px 位移）或 kb-fade-in（纯淡入，遮罩面） | --duration-base 250ms / --duration-fast 150ms | --ease-out | 「新表面出现」——有位移语义用 rise，纯出现用 fade（mask 面先例 :1564） |
| 入场·内联 | 小表面（空态 glyph/chip/行内提示） | kb-rise-sm-in（4px）或 kb-fade-in | --duration-fast | --ease-out | 「内容就绪」轻提示（先例 :1136） |
| 退场 | 全部面 | 即时（React 条件渲染卸载） | 0 | — | 克制裁定在位（:406-408 头注：animationend 退场状态机属复杂度倒挂不做）——与知识库「退场比入场快约 75%」基线的偏离理由登记：CSS-only 零 JS 纪律优先 |
| hover/选中 | 持久面状态变化 | 过渡族五属性（bg/color/border-color/box-shadow/transform） | --duration-fast 150ms | --ease-standard（transform 项 --ease-out） | 「可交互/状态可切换」——零新 keyframes（:387-395） |
| 按压 | 按钮/列表行 | :active scale(--motion-scale-press 0.98) | 随过渡族 150ms | --ease-out | 「触感确认」——仅 transform（:417-424 克制纪律：不新增大面积阴影过渡） |

**新面动效选型决策树**：① 浮层开合 → 入场 keyframes 族；② 持久面状态 → 过渡族；③ 按压反馈 → scale token；④ 大列表/长表面 → 零动效（:408「大列表无 stagger 默认不做」）；⑤ 一切新增面自动受 reduced-motion 全局归零覆盖（:397-402，零逐组件处理承诺——思源可降级承诺 [D-12 R-2] 的更彻底形态）。

**硬纪律**：只动 opacity/transform（合成层红线 :405）；时长/位移全引既有 token（--duration-fast/base、--motion-distance-sm/translate-md/scale-press），零新增动效 token（C18「不增 --duration-slow 从简」先例 :174-176）；永不 bounce/elastic 缓动（design-commands animate 检查项）；不随意动画 width/height/top/left（同检查项）；MOTION_INTENSITY=2 刻度约束——零持续微动画（脉冲/浮动类不做）。**不做清单**（CSS-only 边界，[D-12 R-14] 词汇参照登记）：spring 物理/布局过渡（FLIP）/scroll-linked 特效/退场状态机。

### 6.4 组件族精细化方向建议

1. **状态族四态矩阵（U05 主干）**：以 .btn 三档选择器纪律（:hover:not(:disabled)/:active:not(:disabled)/:disabled，:568-581）为泛化母版覆盖 btn-icon/btn-sm/input/badge 五族；focus 态统一走全局 :focus-visible（零逐组件 ring——鼠标面零噪音纪律，PRD §11 边界条件在册）；disabled 配方泛化（opacity 0.45 + not-allowed + 去影，:577-581 先例）；台账形态 = 五族 × 四态矩阵覆盖率 100% 或逐格豁免登记。
2. **高度规则表（U02 件，O-1）**：规则草案——按钮常驻 --shadow-sm（:565 先例）；卡片发丝优先（1px --border，零默认阴影——weekly-card/db-board-card 同配方先例即 Hairline First 在位）；浮层/下拉/溢出容器候选 --shadow-md + 1px --border（U03 溢出容器选型消费）；对话框 --shadow-lg + mask（:1575/:1553 先例）；列表选中态内环（inset --accent-ring，:928 先例）。五枚既有阴影 token 已够——规则表补「何时用哪枚」，零新 token。
3. **弹窗骨架（U06 backlog/U05 审计面）**：mask（z100/功能性 blur 2px/淡入）+ panel（480/620 两档 + radius-lg + 重档影 + rise 入场）+ title（xl/650/负字距）+ actions（右置）词族在位（:1553-1596）——收敛面 = 对话框族 12 件（architecture §1.2 :69 在册）的 className 引用对齐审计（读多改少；上轮施工件词条面零触碰口径沿往轮）。
4. **图标族**：30 名锁定 + 渲染契约（viewBox 24/stroke 1.5/currentColor/round）+ 三档尺寸 token + a11y 双模全部在位（[S-10]）；本轮新 UI 元素一律 30 名内复用（溢出钮候选 chevron-down/menu-list，PRD §10.2 U03 指定）或纯文本按钮先例（分屏钮「分屏」两字 TabBar.tsx:118 实读；WeeklyView 纯文本钮先例——架构 §7.3 more 菜单候选面在册）；笔画 1.5 轻于 Feather/Lucide 默认 2 为有意选择登记（[D-9][D-10] 基准佐证）。
5. **徽标分类学（O-16）**：类型徽标（note/link/video/music）/角色态徽标（warn/sync/lock/enc）/场景徽标（history-*）三语义台账；新增行类徽标若施工（O-9 次案）循「同值不同角色拆独立 token」纪律（:63-65）+ COLOR_TOKENS 暗色名单同步（tokens.test:81-117 惯例）——防徽标族语义通胀。
6. **卡片配方台账（O-12）**：db-board-card/weekly-card/hover-preview-card 同配方（--surface 底+1px border+radius-sm）登记为同族形态（「大纲/链接/历史同族形态」注释先例 :2362 同谱）——零新组件零配方改动，台账收敛防散建再增殖。
7. **键帽/EmptyState 复查件**：.kbd 五要素三面消费一致性复查（上轮 R8/§2.3 面零弱化）；EmptyState 四面同构复查（C16 空态统一分区先例+palette-empty 在位——rig 一致性面在册）——U05 审计面「零弱化」守护件。

---

## 7. OBS-2~7 设计侧初步观察（供 Phase 2 主题派发裁定，非终裁）

> 技术面评估见 architecture.md §7（OBS-2 §7.1/OBS-3 §7.2/OBS-4 §7.3/OBS-5 §7.4/OBS-7 §7.5）；rig 在册数据见 expert-team-21 rig-report §4。本节为设计侧（视觉影响/信息层级/可辨性/文案）观察与建议，终裁权在编排者/Phase 2。

### 7.1 OBS-2 新建零自动聚焦（U01 承载）——自动聚焦范围设计侧裁定建议

- **现状证据**：pendingEditorCursor 机制在位（MarkdownEditor.tsx:208-221：非 null → focus + setSelectionRange 落位 + 一次性消费；el null 挂载门控已在）；仅模板 {{cursor}} 路径置位——普通新建恒 null（:210 头注自证「普通「新建」/「编辑」路径字段恒 null」）；rig 实证新建后 30 字符未落达（S3-1）。
- **设计侧裁定建议（回应架构师 §7.1「自动聚焦语义边界 = 设计师面裁定」+ PRD OQ4）**：**仅普通新建路径**（createBlankNote 无光标标记分支置 pendingEditorCursor: 0 语义）；编辑既有笔记路径零触。理由：① OBS-2 登记面 = 普通新建（rig S3-1），「新建即写」心智断点为治理对象；② 编辑路径焦点行为是既有交互契约（用户主动选择编辑，落位点已有语义——翻案面零收益）；③ Raycast 键盘优先体感词汇 [D-12 R-8] 支持零等待输入流；④ 焦点抢占边缘判读：新建动作本身即进入编辑态（App 层新建流程），focus 落位是语义完成而非抢占他浮层。
- **视觉面登记**：textarea 程序性 focus 的 caret 可见性 = 输入流主反馈；:focus-visible 对文本输入的程序性聚焦匹配行为（Chromium 文本输入聚焦恒显环倾向）入 U02 焦点审计台账——「新建后焦点环是否显影」为 rig 复测面（环显影属合规非噪音：键盘语义面）。

### 7.2 OBS-3 TabBar 溢出尾置分屏钮（U04 承载）——sticky 案视觉影响评估（回应 PRD OQ7 设计师面 + 架构师 §7.2 垫层裁定权）

- **现状证据**：.tab-bar 单行 overflow-x auto（:5219-5229）；分屏钮为滚动容器末 child + margin-left:auto（TabBar.tsx:111-119；:5309 区）；溢出态钮在视框外需横滚可达（rig：6 标签 scrollW 616 vs clientW 340，钮 266px 出视框）。上轮 §5.4 主承载裁定 = 滚动可达（三式否决论证在册）——本轮升级为显式可见性承载属增量修正非翻案（PRD §7 口径）。
- **设计侧建议（OQ7 回应）**：**sticky 承载（架构案 ①）+ 实色垫层**。理由：① 零 DOM 改动零 a11y 结构触（it11 逐字钉零触碰，架构 §7.2 优势面）；② 「条尾恒可见」语义借 VS Code pin 语汇 [H-1] 用户心智（恒可见 = 可控感）——与上轮 §5.4 pin 否决登记辨析面别：彼否决 = per-tab 置顶作溢出承载（优先级机制非承载机制 + TabModel 零 pin 字段数据面），本建议 = 条尾控制面 sticky 定位（分屏钮为条尾控制非标签，零数据面零 DOM 改动）；③ PRD 备选「标签区独立滚动+按钮恒显」为结构重构案（it11 受控成本）——S 档快赢定位下不取；「尾置钮入溢出菜单」对恒可达承诺最弱（PRD 同判读）。
- **垫层视觉细节（架构 §7.2「视觉垫层面设计师裁定」的回应）**：
  - 必要性：溢出滚动时标签从 sticky 钮下方穿过，需不透明垫层遮断。
  - 底色：--surface（与 .tab-bar 条底同色 :5227——零色差垫层，零新色值）。
  - 左界处理三候选：**A 发丝线（首选）**——border-left 1px var(--border)（与 topbar border-bottom/tab-bar border-bottom 发丝语言同族，一致性强）；B 渐变遮罩（增强候选）——钮左缘 padding 区静态渐变（transparent → --surface），承载「内容仍在继续」的滚动可供性暗示（纯 CSS 零 JS；滚动状态感知版需 JS，零 JS 动效纪律下不做）；C 投影垫层（不推荐——发丝优先原则，阴影作滚动边缘语义是错配）。
  - 缝隙处理：.tab-bar gap --space-2xs（3px）在 sticky 态下钮与滚动区之间可能露缝——垫层左延补偿（padding 或 border 覆盖接缝）为施工细节（Phase 2 登记）。
  - 960/1280 双宽：sticky 行为双宽一致（单行滚动承载零退化——上轮裁定面不翻案）。
- **验收锚建议**：rig 同参数（6 标签 616/340 面）溢出态钮恒在视框内 + 垫层完整覆盖零露底 + 双宽对照截图。

### 7.3 OBS-4 动作行 18 钮三行折行（U03 承载）——分组重排信息层级建议 + 容量算式披露

- **现状证据**：viewer-actions flex-wrap 折行是既有防御形态非缺陷（:1184-1193 Bug #3 注释在册）；18-19 条件钮五条件渲染面（ViewerEditor.tsx:956+）；rig：btnSumW 1276.6 vs rowW 633 @1280 → 三行折行，阅读区被工具条挤压。
- **容量算式披露（设计侧关键判读）**：1276.6 / 633 ≈ 2.02——**纯分组重排不足以稳达 ≤2 行**（总宽不变，wrap 贪心装箱下三行；且 18 钮文本标签 verbatim 面锁死宽度压缩路径）。PRD 验收「1280px 动作行 ≤2 行」需组合手段：分组重排（结构）+ 溢出容器（容量）二者缺一。设计侧建议裁组合案：
  1. **三段分组**（信息层级）：面板组（大纲/链接/历史/命中/相关/AI——互斥面板开关族，状态类激活态族（btn-outline-active/btn-focus-active 等）已同谱）/ 动作组（快照/加密等状态变更动作）/ 主操作组（保存/焦点模式等高频）。组内 gap 维持 --space-md，组间以间距节奏区分（组间 > 组内，紧组+大分离原则 [I-2]）；可选组间 1px 发丝分隔（var(--border)——禁彩色左边框强调，角色文件 AI 反模式在册）。
  2. **常驻/溢出分界**：高频常驻（主操作组全量 + 面板组当前激活项）；低频入溢出容器（架构案 b 形态——纯文本「更多」钮先例或 30 名内 chevron-down/menu-list 图标钮，PRD §10.2 指定既有名）。
  3. **溢出容器视觉规格**（OQ2 设计侧回应，§8 OD-22-D2）：自构轻量容器复用 palette-row 词族（行形态/组头 micro 标签/active 态同谱；上轮 §5.4「仓库零下拉菜单组件基础」登记事实 = 自构为唯一轻量形态，details/summary 原生 Esc/层序语义不可控——PRD OQ2 注记同谱）；高度候选 = --shadow-md + 1px --border（消费 O-1 高度规则表——U02 先行的依赖序成立）；z-index 与 overlayOpen 21 槽层序零碰撞义务 + Esc 可关（层序纪律同谱面）；**overlayOpen 21→22 受控成本登记**（架构 §7.3 披露——若编排者裁零浮层，备选 = 双档布局案 c，代价 = 打破 global.css 零宽度断点现状须登记，架构 §7.3c 同披露）。
  4. **title 词族 verbatim 零改动**（rig 验收面）：分组只动排布不动文案——动作行钮 title 词族与五条件条件渲染矩阵（架构 §7.3 核验义务面）零触碰；上轮 §5.6 分屏钮状态感知双 title 校准面属 U04 面（与本节零交集）。
- **体感锚**：工具条不再抢阅读区（1280 两行内）；窄窗功能一个不少且找得到（零静默隐藏——与 OBS-7 同纪律）。

### 7.4 OBS-5 palette 同标题不可辨（U01 承载）——可辨性方案建议

- **现状证据**：过滤「加密」下动作行（note.encrypt label「加密笔记」，无键位绑定 → 零 kbd）与占位笔记行（加密占位标题「加密笔记」+ badge + time）同标题；组头「动作/笔记」在位但为 micro 11px/text-faint/0.08em 字距微标签（:2252-2259 实读 [S-12]）——视觉权重低，扫视下组界不足以立刻区分两行（rig 目检）。两行现有弱区分件：笔记行有类型徽标+行尾时间，动作行皆无——区分度依赖用户注意到微细节（识别而非回忆受损）。
- **设计侧建议（主案 + 次案）**：
  - **主案：组间发丝界（纯 CSS append，零结构触零词族改）**——追加组分隔规则（如相邻 palette-group 间 border-top 1px var(--border) + 组头区 padding 节奏微调仅在新规则内表达）；Gestalt 边界完结后「动作区/笔记区」扫视可分，不依赖逐行微细节；a11y 双通道不破坏（组头文本本就在 DOM，屏读结构已在——发丝为视觉面补强）；与 .kbd 键帽族正交零触（架构 §7.4 预判同谱）。
  - **次案（触发条件 = 主案 rig 复测仍不可辨）**：动作行左置类型微标识（badge-act 中性底——循 badge-lock 同谱 token 纪律，O-16 分类学登记；或动作行 Icon 槽 30 名内复用——但 45 动作逐一动映射工作量大且图标语义面扩张，设计侧不首选）；防徽标语义通胀审查（类型徽标 vs 行类徽标混用风险，§6.4-5）。
  - **否决面登记**：占位标题差异化（数据面）触 note-crypto 守护面（架构 §7.4c 不推荐同判读——设计侧确认：文案面治理不改数据语义）。
- **验收锚建议**：rig 同参数（session2c2 C-5 面「加密」过滤）复测两行可辨 + palette 计数 45 恒定 + 组头词族 verbatim。

### 7.5 OBS-7 960 顶栏次级按钮隐藏（U03 承载）——降级披露文案与形态建议

- **现状证据**：.topbar 固定高 52（--layout-topbar-height :166 消费 :438）+ .topbar-actions nowrap（:465-469 区）+ 六钮与 sync-status 无溢出承载（App.tsx:406-437）；960 为 flex 涌现态非设计态（零宽度断点现状，唯一媒体查询 = reduced-motion :397）；rig S11：headerH 89 vs 设计 52、pageOverflowX false、次级按钮不可达（静默隐藏面）。
- **设计侧建议（回应架构 §7.5 三案，PM 裁定面）**：
  - **首选：案 c 披露登记**——理由：① 单人自用 1280+ 主场景，960 为 rig 硬边界走查面非日常使用面（判读）；② 案 a（窄屏隐藏+palette 兜底）的前提核验义务重（六钮 palette 动作覆盖度逐一核验）且「隐藏」本身仍有第一反应发现性损耗（「按钮去哪了」——除非显式披露在场）；③ 案 b（顶栏溢出浮层）overlayOpen 受控成本 + 新浮层形态设计空间（本轮最大件 U03 已承载动作行主面，双浮层叠加风险）。
  - **若 U03 实触顶栏面（PRD U03 范围含 topbar-actions 降级策略）——显式承载形态与文案候选**：
    - 形态建议：窄屏下保留主操作组（新建笔记/设置/sync-status）+ 次级动作（收藏链接/保存资源/推送思源/拉取思源）入 palette 等价 + **显式披露通道二选一**：d1 状态栏消息面一次性轻提示（status-msg-info 既有族零新 CSS，上轮 StatusBar 复习排期披露同谱先例（rig AC-05 面在册））；d2 设置面「窄窗口模式说明」静态行（可发现性低，弱备选）。
    - 披露文案候选（简体中文+行动引导，零模板味；键位表述不虚构——palette 实际绑定以 shortcuts 注册表实读为准，文案候选暂不写键位）：d1 候选「窄窗口下部分按钮已收起，可用命令面板调用全部操作」；d1 变体（若覆盖度核验有缺口钮）「窄窗口下部分操作请前往设置或命令面板查看」——**文案定稿前提 = palette 覆盖度核验通过**（架构 §7.5 义务面；有缺口则披露文案须如实反映可达面，禁承诺不可达操作）。
    - 静默隐藏零容忍纪律（PRD §12 可用性 P0）：若裁隐藏而无披露 = 违背在册纪律——设计侧底线意见。
- **验收锚建议**：960px 走查面「次级按钮面零静默隐藏」（目检+截图）或「披露通道在场」（若裁 c 案则 rig 登记已知降级+披露文案落点复核）。

---

## 8. OPEN-DECISIONS 登记（设计侧——编排者统一落册）

> 体例沿 architecture.md §8 表式。OD-22-D1~D4 为设计师面裁定项的**设计侧答案/建议**（终裁权在编排者/Phase 2 派发）；D5~D7 为设计侧新登记待决面。

| Date | Source | Open Item | Related Constraints | Current Leaning | Blocked By | Resolves When | Status |
|---|---|---|---|---|---|---|---|
| 2026-12-25 | 设计线 §7.2 | OBS-3/U04 承载终裁：设计侧答案 = sticky 案（架构案 ①）+ 实色 --surface 垫层 + 左发丝线（候选 A）；渐变遮罩（B）为增强候选登记；投影垫层（C）否决 | batch5 it11 a11y 结构锁逐字钉零触；PRD OQ7 设计师面；上轮 §5.4 主承载裁定增量修正口径 | sticky+垫层 A | 编排者确认 | U04 迭代派发时 | OPEN（设计侧答案已给） |
| 2026-12-25 | 设计线 §7.3 | U03 溢出容器形态（PRD OQ2）：设计侧答案 = 自构轻量容器复用 palette-row 词族 + 分组重排组合案；容量算式披露纯分组不足以稳达 ≤2 行；overlayOpen 21→22 受控义务在册；零浮层备选 = 双档布局案 c（零断点现状打破须登记） | overlayOpen 受控三点套；30 名图标锁定；title verbatim 面；ViewerEditor 热区独占 | 分组+自构溢出容器组合 | 编排者/架构师裁定 | U03 迭代派发前 | OPEN（设计侧答案已给） |
| 2026-12-25 | 设计线 §7.1 | OBS-2 自动聚焦范围（架构 §7.1 设计师面裁定点 + PRD OQ4）：设计侧裁定建议 = 仅普通新建路径（编辑路径零触） | pendingEditorCursor 既有机制；draft-guard 受保护面零弱化；MarkdownEditor 热区 iter-1 独占 | 仅普通新建 | 编排者确认 | U01 迭代派发时 | OPEN（设计侧答案已给） |
| 2026-12-25 | 设计线 §7.4 | OBS-5 方案选择：设计侧建议 = 组间发丝界主案（纯 CSS append）/badge-act 次案（触发 = rig 复测仍不可辨）；占位标题差异化否决确认 | CommandPalette 热区 iter-1 独占；kbd 族正交零触；badge 分类学纪律（O-16） | 发丝界主案 | rig 复测反馈 | U01 迭代验收时 | OPEN |
| 2026-12-25 | 设计线 §7.5 | OBS-7 处置（架构 §7.5 案 c 登记面 :304，PM 裁定面）：设计侧建议 = 案 c 披露登记首选；若施工则显式承载 + 披露通道 d1/d2 + 文案候选在册（定稿前提 = palette 覆盖度核验） | 静默隐藏零容忍纪律；单人 1280+ 主场景口径；App.tsx 热区 iter-3 独占 | 案 c 首选 | PM 裁定 | v0.24 启动裁定时 | OPEN（设计侧建议已给） |
| 2026-12-25 | 设计线 §6.1 候选 A | btn-primary 对比度修正：白字对主色底 3.74:1 不达 AA 正常字号线（[D-11] 实测）——候选 = 底色取 --accent-strong 明档（既有 token，对表面 5.47:1）；视觉漂移面（最高频 CTA）+ rig 明暗双底对照义务 | tokens 只增不改（值不动仅消费面改引）；U02 OQ3 目标线联动；btn-primary 消费面全量核验 | 候选登记待 U02 台账 | U02 审计产出台账 | U02 迭代内 | OPEN |
| 2026-12-25 | 设计线 §6.1 候选 B | text-faint 元信息档治理：浅色侧 2.38-2.58:1 全 token 集最低面——b1 新增专属元信息 token（append+暗色覆盖+COLOR_TOKENS 名单同步）vs b2 消费面上调 --text-dim（层级差收窄代价）；设计侧倾向 b1 | tokens 只增不改（append 合法先例 :174-176）；消费面清单（§4.6）；U02 OQ3 | b1 倾向 | U02 消费面台账 | U02 迭代内 | OPEN |

---

## 9. P0 合规自检声明

1. **emoji 功能图标**：本文零 emoji 功能图标（正则自扫零命中）；图标建议一律「30 名内复用或纯文本按钮先例」（§6.4-4）；符号字符以 U+ 码位记法表述（承上轮头注纪律），本文无字形直打必要面。
2. **紫粉渐变**：本文零紫粉渐变建议；既有 --brand-gradient 为 teal 族组装型（global.css:38 实读）本轮零触碰；§6.1 维持基调裁定与该纪律一致。
3. **AI 模板味文案**：产品文案面零英文模板占位；反 AI 散文 denylist 中文等价词表全文扫描零命中（词表在角色文件 designer.md 在册；扫描脚本 design/.scratch/p0-scan.mjs 可复跑——合规声明不枚举字面词，防自指误报）；披露文案候选（§7.5）为简体中文+行动引导式且定稿前提在册。
4. **硬编码颜色值**：本文零 hex 色值字面量（token 以变量名指称；实测比值以数值表述）——承 expert-team-21 DESIGN.md 头注符号记法纪律；唯一色值语境为 §6.1 转注知识库第 14 套同值关系，亦以「同值同源」表述不复述 hex。
5. **源码纪律**：本阶段零源码改动（src/ 全只读）；真实库 E:\tool\zsk 零触达；零 git 操作；零长驻服务启动。
6. **证据纪律**：全部断言挂 [D-n]/[H-n]/[I-n]/[S-n]/[R-n] 锚点并标注核实状态；负面结果集中披露 §3.10；判读性表述均标「判读/建议/倾向」，终裁权归编排者。

---

## 10. RoleVerdict

```
verdict: pass

blocking: []

advisory:
  - 项: U03 排期建议维持「分组重排+溢出容器」组合案并先行 O-1 高度规则表（U02）
    理由: 容量算式 1276.6/633≈2.02 判定纯分组不足以稳达 ≤2 行（§7.3）；溢出容器阴影选型依赖 U02 高度规则表——iter-2 先于 iter-3 的依赖序在设计面同样成立（与 PRD §9.2 施工序理由互证）
  - 项: U01 建议同批闭合 OBS-2+OBS-5 后追加一次 rig 双参数复测（新建输入流 30 字符档 + 「加密」过滤可辨面）
    理由: 两项承载面（MarkdownEditor/CommandPalette）均 iter-1 独占热区，一次施工两项验收——合并复测省一轮走查成本（PRD §10.2 U01 验收标准已含两面，本条为执行节奏建议）
  - 项: 建议 U02 对比度台账以本文 §4.6/[D-11] 实测稿为基线输入（31 对色对已测，消费面清单已列）
    理由: 避免 U02 重复测 token 对级数据——设计侧粗测稿与迭代正式台账的分工在 §4.6 口径注记已划分（token 对级 vs 消费面全量）
  - 项: U05 审计面建议并入 O-16 徽标分类学台账与 O-12 卡片配方台账（两台账件均为「登记零改动」形态）
    理由: 台账件与四态矩阵审计同属读多改少面，同批收敛可共用 53 组件走查轮次（PRD U05 范围「global.css + 审计台账 + 少量组件引用面」内，零超纲）
  - 项: 图标族建议零改动维持（30 名+契约+a11y 双模在位，[S-10]/[D-9]/[D-10] 基准佐证）
    理由: 本轮新 UI 元素（溢出钮等）均有 30 名内候选或纯文本先例——新增图标名属受控治理成本（chevron-down/menu-list 实读在 30 名名单内——icon-paths-core.ts:20/:121；PRD §10.2 U03 验收已钉「30 名内图标零新增」），非本轮必要面

evidence:
  - artifact_ref: deliverables/expert-team-22/docs/uiux.md §4.1-§4.5
    line: global.css:11-303（token 分区）/:382-424（焦点/过渡/动效）/:916-993（列表行/密度）/:1011-1039（徽标）/:1111-1193（空态/动作行）/:1553-1608（弹窗/表单）/:1769-1828（状态栏）/:4984-5004（键帽/enc 徽标）/:5219-5325（TabBar 族）；MarkdownEditor.tsx:208-221；CommandPalette.tsx:38/:171-193/:226-241；App.tsx:406-437；TabBar.tsx:111-119；ViewerEditor.tsx:956+；Icon.tsx 头注；tokens.test.ts:81-117
    说明: 现状审计全部 file:line 当日实读重锚（行号漂移坑纪律）
  - artifact_ref: deliverables/expert-team-22/design/.scratch/research/design/
    line: official-site-fetches-2026-12-25.md（官网实抓记录+负面结果表）；github-star-snapshot-design-2026-12-25.md（14 仓独立快照+图标基准）；research-notes-design.md（[D-n] 锚点底稿）；contrast-audit-draft.mjs + contrast-audit-draft-output.txt（31 对色对实测）；repo_*.json 14 件 + readme_*.md 2 件
    说明: 原始证据落盘与 PM 线 research/ 目录区分（design/ 子目录），零撞名
  - artifact_ref: deliverables/expert-team-22/docs/prd.md §6/§7/§9/§14 + docs/architecture.md §0/§1/§7/§8
    line: prd.md U01-U10 候选池/推荐组合/OQ 七项；architecture.md 契约基线/盘点/OBS 简评/未决项表
    说明: 设计线与 PM/架构线对齐面——U 编号复用、OBS 承接映射（U01/U03/U04）、热区串行纪律、OD 表式体例
  - artifact_ref: deliverables/expert-team-21/design/DESIGN.md §0.1-§0.2 + docs/rig-report.md §4 + docs/qa-report.md E 档段
    line: DESIGN.md 三轴刻度（VARIANCE=3/MOTION=2/DENSITY=6 零调高）与 R1-R12 裁定表；rig-report OBS-1~10 表（OBS-2/3/4/5/7 在册数据）；qa-report「组件 UI 渲染面自动化不可达→rig 截图走查 E 档」诚实边界
    说明: 上轮契约继承面——本轮设计建议零翻案，验收锚与 E 档义务对齐
```