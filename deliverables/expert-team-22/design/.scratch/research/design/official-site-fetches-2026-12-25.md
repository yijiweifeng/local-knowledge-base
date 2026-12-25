# 官网直抓记录 — expert-team-22 UI 迭代升级专项 · 设计线（design）

- 采集日期：2026-12-25 ｜ 渠道：WebFetch（服务端渲染页直抓）｜ 纪律：逐字引文；JS 渲染仅得标题者标「未验证」不虚构；负面结果单独成节
- 与 PM 线 `research/` 目录区分：本目录为设计线（颜好看）独立证据面；PM 线同日实抓引证以 [R-n] 锚点转引（见 research-notes-design.md [D-12]）

## 一、抓取成功（含设计语言引文）

### 1. Things 3 — culturedcode.com/things/（WebFetch 实抓，实时核实 2026-12-25）

设计语言引文（逐字）：

- 工艺总纲：「every individual bit and pixel has been redesigned and crafted to perfection」（Beautiful Pixels 评审）；「pure craft: Things」（Craig Mod）
- 动效目的性：「Each animation is purposeful」（Craig Mod）；「Lovely, unfolding animations keep your place」（MacStories）
- 审美口碑：「A joy to use and beautiful to look at」（Apple Design Award Winner 描述）；「gorgeous enough to enjoy staring at」（App Store Editors' Choice）；「amazing design and aesthetic」（AppAdvice）；「simple, but beautiful in its simplicity」（Ryan Christoffel）
- 界面克制：「a delightful interface that never gets in the way of your work」（The Sweet Setup）；「It's more like a clean, crisp piece of paper, ready whenever you need it」（第一方文案）；「Things never feels messy or overbearing, no matter the length of your task list」（第一方文案）
- 键盘效率：「excellent collection of keyboard shortcuts」（Federico Viticci）；「one of the most tactile, fast-as-you-can-move apps around」（Craig Mod）；「a fully keyboard-optimized」体验获 MacStories Best App Update
- 深色模式：本页零提及（不断言）

### 2. Obsidian — obsidian.md（WebFetch 实抓，实时核实 2026-12-25）

- 主题定制叙事：「With thousands of plugins and themes, you can shape Obsidian to fit your way of thinking.」
- Publish 面：「Control the look and feel of your site with themes, custom domains, password protection, and more.」
- 图谱面：「Find hidden patterns in your thinking through a visually engaging and interactive graph.」
- Canvas 面：「An infinite space to research, brainstorm, diagram, and lay out your ideas.」
- 抓取限制注记：页面视觉呈现（UI 截图/动画/交互图谱演示）为 JS 渲染未被捕获；色彩/字体排印/深色/动效/无障碍五面零文字陈述（不虚构）

### 3. Anytype — anytype.io（WebFetch 实抓，实时核实 2026-12-25）

- 编辑美学叙事：节区标题「Compose beautifully」+ 副题「Compose anything you can imagine visually」（「Powerful, no-code creation」定位）
- 组件面点名：Block-based editor / Databases / Templates / Widgets；视图 = Table / Kanban / Gallery
- 抓取限制注记：页面大体为 JS 渲染，「Compose beautifully」节区的交互演示/截图/媒体未被静态 HTML 捕获；色彩/字体/深色/动效/无障碍五面零文字陈述（不虚构）

## 二、抓取成功但设计语言零引文（诚实登记）

### 4. Notion — notion.com（WebFetch 实抓，实时核实 2026-12-25）

- 价值主张引文：「A shared brain for your team and agents.」「Notion turns your team's knowledge into the context your AI is missing.」「Bring all your context together」「Make any agent smarter」「More control, lower cost」「Know what everyone knows」「Do the work once」「Have more 'aha!' moments」
- 设计语言陈述：零（色彩/字体/深色/动效/组件/无障碍均无文字引文；「Design system」仅作为 Figma 客户示例的文件夹标签出现，非产品陈述）
- 判读注记：Notion 首页已转向 AI/团队知识叙事，视觉语言细节不在首页文字面——本轮不作视觉断言（负面结果登记）

## 三、未验证 / 不可达（负面结果单独披露）

| 目标 | URL | 结果 | 处置 |
|---|---|---|---|
| 语雀 | www.yuque.com | JS 渲染 SPA，仅得标题「语雀，为每一个人提供优秀的文档和知识库工具 · 语雀」 | 标「未验证（标题级）」——除定位句外零设计断言 |
| 飞书笔记 | www.feishu.cn/product/notes | HTTP 404 | 负面结果披露 |
| 飞书（文档产品页） | www.feishu.cn/product/docs | JS 渲染，仅得标题「文档 - 飞书官网」 | 标「未验证（标题级）」 |
| Typora（国际站） | typora.io | Connect Timeout（443，10s） | 负面结果披露（与 PRD 线附录 §六「Typora 不可达」同环境互证） |
| Typora（中国站备用域） | typora.club | DNS ENOTFOUND | 负面结果披露——双域均不可达，本轮不作 Typora 视觉断言 |
| Obsidian 文档站 | obsidian.md/help/ | （PM 线 [R-7] 同轮注记）JS 渲染 SPA 仅得标题 | 标「未验证」——文档级细节不断言 |

## 四、转引登记（PM 线同日实抓，设计线不重复抓取）

以下站点 PM 线 research-notes.md 已于同日（2026-12-25）实抓成功，设计线按锚点转引（渠道与日期在 PM 线文件在册）：

- 思源笔记官网 b3log.org/siyuan/（[R-2]：「用 Markdown 写作时，思源会实时显示排版效果。」「动画有些卡顿？切换到静态背景」等）
- Raycast 官网 raycast.com（[R-8]：「Our UI component library allows you to concentrate on the logic while we push the pixels」「Ergonomic. Keyboard First.」「Fast. Think in milliseconds.」「feeling like you're never wasting it」）
- Joplin 官网 joplinapp.org（[R-5]）；TriliumNext/Logseq/Zettlr/Obsidian API README（[R-3][R-4][R-6][R-7]）
- shadcn/ui、Radix Primitives、Headless UI、Motion README（[R-11]~[R-14]）
- Linear /method 页（[R-9]，弱证据降级使用）
- VS Code 标签溢出三式/钉住语汇（往轮 [H-1]，expert-team-21 research-evidence.md E-3 同日实抓在册）