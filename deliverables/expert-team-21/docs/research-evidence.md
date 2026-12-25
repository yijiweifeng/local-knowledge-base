# 研究证据附录 — LocalKnowledgeBase v0.21.0 易用性专项竞品调研（expert-team-21）

- 角色：产品经理 许清楚（MVP 开发专家团）
- 日期：2026-12-25
- 范围：易用性五主题（多标签/分屏工作区、命令面板与键盘效率、大库/长列表性能感知、空态/新手引导/功能发现性、SRS 复习与回顾）× 竞品实践；有证据竞品 ≥6 家（实列 13 家产品 + 2 项行业知识库基线）
- 引用约定：本文以 [E-n] 为锚点，PRD（`deliverables/expert-team-21/docs/prd.md`）逐条引用；「本轮实抓」= 2026-12-25 WebFetch 实取；「往轮引证」= expert-team-20 交付物在册引用（实抓于 2026-12-22/23），注明来源文件与行号。
- P0 合规声明：本文竞品引证中如出现 emoji 仅属 UGC 引证范畴（本轮实际未命中）；所有建议性描述不含 emoji 图标、不含紫粉渐变、不含模板味占位文案。

---

## 0. 网络环境与抓取口径披露

1. 本轮 raw.githubusercontent.com 与 github.com 页面 HTML 均连接超时（Connect Timeout，与 expert-team-20 打包期「GitHub CDN 超时」记录同环境）；故本轮证据以官网服务端渲染页为主，GitHub 系引证改用往轮在册引用（§三）。
2. cn.bing.com 搜索页可用但一轮查询超时；Obsidian Help（obsidian.md/help/）与 Anki Manual（docs.ankiweb.net）为 JS 渲染 SPA，WebFetch 仅取得标题级内容——相关细节以官网营销页引证为准或标注「未验证」，不虚构文档内容。
3. 官网营销页引证只能证明「产品对外宣称的口径」，不能证明实际体验质量；体验层判断一律在 PRD 中标注为「判读」或「推断」。
4. 真实库 E:\tool\zsk 与 E:\tool\zsk\data 本轮零触达（调研阶段不运行应用，天然合规）。

---

## 一、证据总表（五主题 × 证据映射）

| 主题 | 证据锚点 | 一句话结论 |
|---|---|---|
| ① 多标签/分屏工作区 | [E-3][E-15][E-18] | 分屏+拖拽是头部工作区标配；标签溢出需降级承载（下拉列表/换行/钉住三式） |
| ② 命令面板与键盘效率 | [E-3][E-4][E-7][E-8] | palette 是键盘流入口；发现性靠「面板内提示」而非外部文档；热键可绑定是效率心智核心 |
| ③ 大库/长列表性能感知 | [E-1][E-2][E-9][E-16][E-19] | 头部叙事是「规模上限+分段加载」；感知层靠渐进渲染与加载披露，而非仅靠速度 |
| ④ 空态/新手引导/功能发现性 | [E-5][E-6][E-7][E-8][E-9][E-19][E-20] | 「零配置即开始」是共同话术；空态必须带行动引导；发现性靠入口设计不靠教程 |
| ⑤ SRS 复习与回顾 | [E-1][E-2][E-5][E-6][E-9][E-17] | 评分→排期闭环是标准范式；卡片在笔记内创建、笔记与卡片同源是留存关键；回顾节奏需要外部触点引导 |

---

## 二、本轮实抓证据（2026-12-25）

### E-1 思源笔记中文官网（https://b3log.org/siyuan/）

- 抓取方式：WebFetch 实抓；页面为功能宣传页。
- 关键结论：闪卡复习流「先记忆→再看答案→自评→系统排期」四步闭环；百万字级文档采用「只加载当前需要的部分」的分段加载叙事；加密笔记本与闪卡存在功能边界（互斥披露先例）。
- 逐字引证：
  - 闪卡：「把读书笔记变成闪卡……先凭记忆回答，再看答案，给自己打分。思源会根据评分安排下次复习。」
  - 大文档：「这份测试文档共 1,046,624 字……阅读长文时，思源只加载当前需要的部分。」
  - 加密边界：「敏感内容可以放进加密笔记本。加密笔记本不支持闪卡等部分功能。」
  - 剪藏：「遇到有用的网页，也能用剪藏扩展把正文和网址一起存进思源。」
  - 数据库视图：「用卡片浏览书架，在表格里关联书籍和作者，就能统计每位作者的作品数。」
- 主题映射：⑤（评分闭环原文）/③（分段加载叙事）/①⑤（加密与闪卡边界——对本产品 C106 加密笔记与 C105 闪卡的共存口径有直接参照意义）。

### E-2 思源笔记英文官网（https://b3log.org/siyuan/en/）

- 抓取方式：WebFetch 实抓。
- 关键结论：英文版给出更精确的规模数字与分段加载机制表述；复习流三步表述（记忆作答→揭示答案→自评）；AI 功能带「先配置模型」与「外部提供商接收内容」披露（与本产品 C95 披露纪律同构）。
- 逐字引证：
  - 「Turn reading notes into flashcards」
  - 「Answer from memory, then reveal the answer and rate how well you remembered it.」
  - 「SiYuan uses your rating to schedule your next review.」
  - 「Over 600,000 words in one document」；测试文档「619,919」字、「2,624,569」字符、「11,722」块。
  - 「SiYuan loads long documents in sections as you read.」
  - 「SiYuan encrypts notes on one device before uploading them.」
  - AI：「Select a passage and choose 'Extract summary' from the AI editing menu.」/「To use AI, set up a model first.」/「External providers receive your prompts and relevant note content and may charge for usage.」
- 主题映射：⑤/③/④（AI 披露话术参照）。

### E-3 VS Code 用户界面官方文档（https://code.visualstudio.com/docs/getstarted/userinterface）

- 抓取方式：WebFetch 实抓（间接参照——编辑器品类工作区事实标准，非笔记竞品）。
- 关键结论：
  - 分屏三通道：快捷键切分（Ctrl+\）、拖拽文件到编辑区任一侧、资源管理器 Alt+选择；切分产生编辑组（editor group），组间可拖拽、标签可跨组移动、组可整体关闭。
  - 标签溢出三式：打开过多时经「Open Editors」下拉列表承载；可换行标签布局（wrapped tab layout）多行排布；标签可钉住（pin）常驻标签栏。
  - 命令面板发现性：Ctrl+Shift+P 打开 Command Palette「access to all functionality」；面板内输入「?」即列出可用命令——发现性做在面板内部，不依赖外部文档。
  - 快速打开：Ctrl+P 按名称导航任意文件/符号。
- 逐字引证：
  - 「⌘\ (Windows, Linux Ctrl+\) to split the active editor into two.」
  - 「Drag and drop a file to any side of the editor region.」
  - 「When you split an editor (using the Split Editor or Open to the Side commands), a new editor region (edit group) is created which can hold a group of items.」
  - 「You can drag and drop editor groups on the workbench, move individual tabs between groups, and quickly close entire groups.」
  - 「When you have more open items than can fit in the title area, you can use the Open Editors section in the Explorer view (available through the ... button) to display a dropdown list of tabbed items.」
  - 「you can use the wrapped tab layout, where editor tabs wrap to fill multiple rows above the editor region.」
  - 「If you'd like an editor tab to always be visible, you can pin it to the editor tab bar.」
  - 「⇧⌘P (Windows, Linux Ctrl+Shift+P), which brings up the Command Palette. From here, you have access to all functionality within VS Code, including keyboard shortcuts for the most common operations.」
  - 「Type ? in the input field to get a list of available commands that you can run from the Command Palette.」
  - 「⌘P (Windows, Linux Ctrl+P) enables you to navigate to any file or symbol by typing its name」
- 主题映射：①（分屏/标签溢出/钉住——TabBar 与分屏设计的直接参照系）/②（palette 内发现性「?」提示——kbd 提示与快捷键发现性的直接参照系）。

### E-4 Raycast 官网（https://www.raycast.com/）

- 抓取方式：WebFetch 实抓。
- 关键结论：键盘优先（keyboard-first）作为产品第一心智；「为常用命令绑定热键或别名」是效率叙事核心；速度感知用毫秒级话术；体验哲学句「不是在省时间，而是让你感觉没有浪费时间」。
- 逐字引证：
  - 「Your shortcut to everything.」
  - 「Ergonomic. Keyboard First.」
  - 「Speed up your workflow by assigning hotkeys or aliases to common commands or apps.」
  - 「Fast. Think in milliseconds.」
  - 「Reliable. 99.8% crash-free rate.」
  - 「It's not about saving time. It's about feeling like you're never wasting it.」
- 主题映射：②（键盘效率心智与热键绑定叙事——kbd 提示/快捷键发现性的价值锚点）。

### E-5 flomo 官网（https://flomoapp.com/）

- 抓取方式：WebFetch 实抓。
- 关键结论：轻记录心智（「无需格式、无需排版、无需分类」）；回顾节奏靠多触点引导（桌面小部件/推送/微信提醒——「每次解锁手机 都是一次回顾」）；上手话术极低门槛（「从一张卡片开始」「就像微信聊天一样简单」）；相关笔记辅助发现（「连点成线」）。
- 逐字引证：
  - 「持续不断记录，意义自然浮现」
  - 「极简输入，全平台支持，甚至能在微信内输入」
  - 「无需格式、无需排版、无需分类」
  - 「通过桌面小部件、推送、微信提醒等多种方式，让你的过往记录发挥更大价值」
  - 「每次解锁手机 都是一次回顾」
  - 「连点成线 启发新视角 相关笔记，帮你探索笔记间隐藏的联系」
  - 「用标签与搜索 回顾不成难题」
  - 「从一张卡片开始，打造你的知识川流。」
  - 「就像微信聊天一样简单」
- 主题映射：④（零门槛上手话术）/⑤（回顾节奏外部触点——对本产品 C126 复习节奏引导有直接参照；单人桌面产品无推送触点，需以应用内入口披露替代——判读）。

### E-6 RemNote 官网（https://remnote.com/）

- 抓取方式：WebFetch 实抓。
- 关键结论：卡片与笔记同源（笔记内建卡、改笔记卡片同步更新）；排期叙事「在最优时间重现，学得更少记得更多」；每日定量节奏（个性化日程/日目标按剩余天数 sizing）；漏题回炉直到答对；离线可用。
- 逐字引证：
  - 「You can also create flashcards directly inside your notes as you write」
  - 「Edit a note and its flashcard updates too.」
  - 「Cards resurface at the optimal time for retention. Study less, remember more.」
  - 「You'll get a personalized practice schedule each day, tailored to your exam date.」
  - 「Set your exam date and we'll tell you exactly what to study each day.」
  - 「A daily goal sized to the days you have left.」
  - 「Missed questions come back until you get them right.」
  - 「No internet? No problem. Take notes offline and sync when you reconnect.」
  - 「Start learning in seconds」
- 主题映射：⑤（卡片-笔记同源与每日节奏——ReviewView 与 C126 的直接参照；本产品 C105 首版为笔记级卡片，「笔记内建卡」为未来增强方向——判读）。

### E-7 Capacities 官网（https://www.capacities.io/）

- 抓取方式：WebFetch 实抓。
- 关键结论：上手叙事「无复杂配置，打开即写」；每日笔记即收件箱（「No pressure to organize」）；「Type / for everything」把斜杠命令作为主发现面；反向链接与未链接提及辅助发现（「they surface places you wrote about something but never linked it」——与本产品 C88 智能相关同思想）。
- 逐字引证：
  - 「No complex setup. Just open the app and start getting your thoughts down.」
  - 「Open your daily note and write whatever's on your mind. No structure required: just capture.」
  - 「No configuration, no markdown to memorize, no plugin rabbit holes.」
  - 「Type / for everything, and get back to writing.」
  - 「Your daily note is your inbox. No pressure to organize」
  - 「Notes are only useful when they connect.」
  - 「Link anything to anything. Every link works both ways」
  - 「they surface places you wrote about something but never linked it」
- 主题映射：④（零配置上手+收件箱心智）/②（斜杠命令发现面——本产品 C108 模板斜杠已建，发现性参照）。

### E-8 Things 3 官网（https://culturedcode.com/things/）

- 抓取方式：WebFetch 实抓（间接参照——任务管理品类，评审引语来自官网收录的第三方评论）。
- 关键结论：键盘快捷键集是公开口碑点（Federico Viticci 评审原文点名）；「迷失时有超快搜索工具」；设计哲学「为真实生活中的人设计」；动画「每个都有目的」（与本项目动效两档纪律同向）。
- 逐字引证：
  - 「There are plenty of reasons to love Things, such as its elegant design, excellent collection of keyboard shortcuts, fast sync」 — Federico Viticci
  - 「a super-fast search tool if you get lost」
  - 「one of the most tactile, fast-as-you-can-move apps around」 — Craig Mod
  - 「Each animation is purposeful.」 — Craig Mod
  - 「It was simply designed with the understanding that real people are going to be using it for real life.」 — Ben Brooks
  - 「Within the hour, you'll have everything off your mind and neatly organized」
- 主题映射：②（键盘快捷键作为口碑资产——kbd 提示投入的价值锚点）/④（评审引语属 UGC 证据，仅作口碑参照）。

### E-9 Anki 官网（https://apps.ankiweb.net/）

- 抓取方式：WebFetch 实抓。
- 关键结论：评分排期一句话范式（「用最适合的选项为回忆评分，Anki 会在你最可能忘记时安排下次复习」）；「支持复杂工作流，但上手容易」的双重承诺；规模叙事「100,000+ 卡片无压力」；卡片布局与复习时机可自定义。
- 逐字引证：
  - 「Rate your recall with the most suitable option and Anki will schedule the next review for when you're most likely to forget the information.」
  - 「Anki supports complex workflows, but getting started is easy.」
  - 「Anki can handle decks of 100,000+ cards with no problems.」
  - 「Easily change your flashcard layouts and the timing of their reviews.」
  - 平台：「The free computer version is available for all major platforms.」
- 主题映射：⑤（评分排期范式——ReviewView 评分布局与排期披露的品类标准锚点；本产品 C105 为三档评分，Anki 四档为品类上限参照——判读）/③（10 万卡规模叙事）。
- 未验证披露：Anki Manual 为 SPA 未抓取成功，「四档评分按钮布局」细节本轮未获文档级引证，PRD 中不作断言，仅以官网评分范式引证为准。

### E-10 Joplin 官网（https://joplinapp.org/）

- 抓取方式：WebFetch 实抓。
- 关键结论：多编辑器轨道并存（富文本/Markdown——既往判读「界面现代感弱」的结构性原因之一）；E2EE 同步；「出人意料的易用，连存储与同步的设置都是」（上手口碑证据）。
- 逐字引证：
  - 「Customise the app with plugins, custom themes and multiple text editors (Rich Text or Markdown).」
  - 「Images, videos, PDFs and audio files are supported. Create math expressions and diagrams directly from the app.」
  - 「Uses End-To-End Encryption (E2EE) to secure your notes and ensure no-one but yourself can access them.」
  - 「Joplin is surprisingly user friendly, even in setting up storage and syncing.」
- 主题映射：④（设置期上手口碑参照）。

### E-11 Obsidian 官网（https://obsidian.md/）

- 抓取方式：WebFetch 实抓（首页营销页；Help 文档 SPA 未抓到导航——见 §0.2）。
- 关键结论：本地纯 Markdown 叙事（与本产品同频）；插件生态规模话术「thousands」；图谱发现性话术「Find hidden patterns in your thinking」（C88 相关面板的话术参照）；「Free without limits」。
- 逐字引证：
  - 「Obsidian stores your notes locally as plain text Markdown files.」
  - 「With thousands of plugins and themes, you can shape Obsidian to fit your way of thinking.」
  - 「Visualize the relationships between your notes. Find hidden patterns in your thinking」
  - 「An infinite space to research, brainstorm, diagram, and lay out your ideas.」
- 主题映射：②④（生态发现性参照）；多标签/分屏细节本轮未获文档级引证——标注未验证，不作断言。

### E-12 AnyType 官网（https://anytype.io/）

- 抓取方式：WebFetch 实抓。
- 关键结论：本地加密叙事（「Your vault lives on your device.」/「Only you have encryption keys」）；「No server means no lag」的感知性能话术；「Less organising, more creating」组织减负主张。
- 逐字引证：
  - 「Your vault lives on your device.」
  - 「Local, on-device encryption」
  - 「Only you have encryption keys」
  - 「No server means no lag.」
  - 「Less organising, more creating.」
- 主题映射：③（弱证据，话术级）/④（组织减负主张——空态文案「不逼你整理」的话术参照，与 E-7 收件箱心智同构）。

### E-13 Notion 产品页（https://www.notion.com/product）

- 抓取方式：WebFetch 实抓。
- 关键结论：本轮页面未出现 slash command/快捷键相关引证（诚实披露）；MCP 权限控制层叙事延续（「With Notion MCP, you decide what agents can and can't do.」）；搜索可得性话术「Your team's knowledge is just a search away.」。
- 逐字引证：
  - 「With Notion MCP, you decide what agents can and can't do.」
  - 「Your team's knowledge is just a search away.」
- 主题映射：②（弱证据；Notion 键盘面细节本轮未获引证，不引用）。

### E-14 Logseq README（https://raw.githubusercontent.com/logseq/logseq/master/README.md）

- 抓取方式：WebFetch 实抓；返回内容为产品定位段（privacy-first、Markdown/Org 双格式、DB 版 beta、RTC）。
- 关键结论：本轮未获得五主题任何直接易用性引证（与 expert-team-20 对 Logseq 闪卡「两轮均未获证」的记录一致——Logseq 系证据缺口为持续性事实，非本轮偶发）。
- 逐字引证（定位级）：「privacy-first, open-source platform for knowledge management and collaboration」。
- 主题映射：无（诚实披露：Logseq 列入竞品矩阵但五主题零引证，PRD 不据其作任何易用性断言）。

---

## 三、往轮引证（expert-team-20 在册，实抓于 2026-12-22/23）

> 来源文件：`E:\workspace\商城\knowledge-base\deliverables\expert-team-20\docs\research-evidence.md`（下称「往轮证据」）与 `deliverables\expert-team-20\docs\prd.md`。本轮 GitHub 直抓超时（§0.1），以下引证沿用往轮实抓记录，行号为往轮证据文件行号。

### E-15 思源笔记 README 工作区特性（往轮证据 L84，E-2.1 族）

- 逐字引证：「Multi-tab, drag and drop to split screen」；同段含「Template snippet」「JavaScript/CSS snippet」「Community marketplace」（bazaar）。
- 关键结论：多标签+拖拽分屏是思源明示卖点（中文知识管理品类直接竞品中最强工作区叙事）。
- 主题映射：①。

### E-16 TriliumNext README 规模叙事（往轮证据 L105，E-2.3 族）

- 逐字引证：「Scales well in both usability and performance upwards of 100 000 notes」。
- 关键结论：十万级笔记规模是头部开源同类明示卖点；「usability and performance」并列表述——规模叙事同时承诺可用性。
- 主题映射：③。

### E-17 思源闪卡生态子项目 riff（往轮证据 L82，E-2.1 族）

- 逐字引证：「Flashcard spaced repetition」（生态子项目 riff：「Spaced repetition」）。
- 关键结论：闪卡间隔重复在中文知识管理生态以独立子项目形态存在且免费开放（expert-team-20 C105 证据锚点沿用）。
- 主题映射：⑤。
- 本轮补充披露：siyuan-note/riff 仓库页本轮直抓超时（github.com HTML timeout），未获新增引证。

### E-18 Cherry Studio 工作区特性（往轮 prd.md E-3.2 族）

- 逐字引证（往轮 prd 转引）：「Work across tabs and detached windows, with window pinning, Quick Assistant」。
- 关键结论：标签+脱离窗口+窗口钉住组合形态（AI 知识库品类的参照）。
- 主题映射：①。

---

## 四、行业知识库基线（技能包内，非联网）

### E-19 内容/社区平台设计规范（references/industries/content-platform.md）

- 逐字引证：
  - 交互规范：「内容加载：骨架屏 + 渐显动画」
  - 长文：「目录导航 + 阅读进度条 + 字号调节」
  - 反模式警告：「不要忽视空状态设计（新用户首次看到的空Feed需要引导）」
  - 反模式警告：「不要用emoji做功能图标」
- 主题映射：③（骨架屏/渐进渲染基线）/④（空态引导基线）/P0 规则。

### E-20 AI 原生产品设计规范（references/industries/ai-native.md）

- 逐字引证：
  - 「5态覆盖（AI产品必须）：1. Loading：AI思考中 + 骨架屏 + 预计时间 2. Empty：首次使用引导 + 示例提示 + 快速开始 3. Error：错误分类（模型/网络/权限）+ 降级方案 4. Populated：结果展示 + 交互操作 + 继续追问 5. Edge：超长输出截断 + 成本上限提醒 + 内容安全过滤」
  - 反模式：「不要用'Welcome to Our AI'等空洞占位（展示真实AI能力）」
- 主题映射：③④（五态覆盖框架——本产品 AI 面板 C95/C96 已建，本轮易用性候选的空态/加载态设计基线）。

---

## 五、现状源码盘点（本轮只读盘点，2026-12-25，零改动）

> 目的：为 PRD「现状缺口」列提供行级依据。盘点方式：node 只读扫描 `E:\workspace\商城\knowledge-base\src\`（不触真实库）。

### S-1 已建纯函数/频道/palette 入口待接线清单（批 4 施工轮承载延期，DECISION-LOG L52-L56 在册）

| 模块 | 文件与规模 | 已建能力 | 延期缺口（用户不可见面） |
|---|---|---|---|
| 虚拟滚动 | `src/renderer/lib/virtual-list.ts` 80 行 + `constants.ts` VIRTUAL_OVERSCAN=5 | computeWindow 窗口计算（16 例测试绿） | ItemList 未接入（ItemList.tsx 680 行、6 处 .map 全量渲染、零 onKeyDown）；行高常量 CSS 实测标定、调度器编排、item-list-search.test.ts:27 全量断言受控更新义务在册 |
| 长文分片 | `src/renderer/lib/viewer-chunk.ts` 83 行 | chunkBodyByBlocks 块级分片（围栏原子性/空行界/表连续行） | ViewerEditor 未接入（chunkBody 零命中）；首屏优先+增量调度未建 |
| 多标签模型 | `src/renderer/lib/tab-state.ts` 164 行 | 六纯函数 openTab/closeTab/activateTab/setSplit/findDualPaneNote/shouldLoadContent（14 例测试绿）+ prefs viewState.split{enabled,ratio} + IPC 频道 | TabBar 组件不存在（components 目录零命中）；App.tsx 零 tab-state 引用——标签模型无 UI 载体 |
| 周度聚合 | `src/renderer/lib/weekly-stats.ts` 109 行 | computeWeekRange（ISO 8601 周一起）/countWeeklyActivity（9 例测试绿）+ view.weekly palette 动作 + ListViewMode+='weekly' | WeeklyView 组件不存在；ItemList 无 weekly 分支；ViewModeSwitch（CalendarView.tsx 同文件导出分段控件）无周度段；周态跨重启持久化缺口在册（DECISION-LOG L54） |
| SRS 复习 | `src/shared/srs.ts` 262 行（SM-2，EF 先行序）+ `srs-service.ts`（.kbmeta/srs.json 侧车）| IPC srs:due/srs:grade 双频道 + MCP list_due_cards 第 18 工具 + view.review palette 动作（24 例测试绿） | ReviewView 组件不存在；分段控件无复习段；键盘 1/2/3 评分键位未建——调色板「复习视图」入口为死端 |
| 笔记加密 | `src/shared/note-crypto.ts`（AES-256-GCM 信封）+ NoteService 钩子 + 思源排除三件套 | IPC note:encrypt/note:decrypt + overlayOpen 槽位（App.tsx L259 消费 isNoteKeyDialogOpen）+ note-key-dialog.ts 信号源 122 行 + note.encrypt palette 动作（when 守卫=有选中；10 例测试绿） | NoteKeyDialog 组件不存在（commands.ts L384 注释原文「NoteKeyDialog 组件 = 施工轮承载（信号源/Esc 层/overlayOpen 项/palette 入口本轮在位）」）；阅读区锁定态与「已加密」徽标未建——加密入口点击后无可见面 |

### S-2 死端入口清单（palette 承诺与可见面断裂，本轮新盘点发现）

| palette 入口 | 现状 | 用户后果 |
|---|---|---|
| view.weekly「周度回顾」（动作 42） | run→setViewMode('weekly')；ItemList 无 weekly 分支；无 WeeklyView | 点击后无周度内容呈现——入口承诺断裂 |
| view.review「复习视图」（动作 43） | run→setViewMode('review')；无 ReviewView；srs:due 频道无 UI 消费方 | 同上；且已标记卡片无复习出口，C105 全链路对用户不可见 |
| note.encrypt「加密笔记」（动作 44，顶格） | 信号源/overlayOpen 槽位/Esc 层在位；NoteKeyDialog 组件缺席 | 选中笔记后点击加密，界面无任何响应面 |

### S-3 易用性既有资产与缺口（本轮新盘点）

- 已有键盘面资产：命令面板 mod+k（CommandPalette.tsx，44 动作顶格——commands.ts 注册面）；快速切换器 mod+O（QuickSwitcher.tsx 113 行，C24，仅笔记标题模糊匹配、空查询显前 50 条）；搜索栏 mod+f（SearchBar.tsx 328 行，最近搜索下拉 ↑↓+Enter 键盘流 C47，L242 有 kbd 提示类 search-kbd）；快捷键表 shortcut-table.ts 455 行 + ShortcutHelpDialog.tsx 56 行（help.open palette 动作）；组合键 spec 语法 'mod+k'|'esc'|'?'（shortcuts.ts 头注：首期单键，无 remap UI）。
- 缺口 1（kbd 提示覆盖面）：kbd 类全仓仅 SearchBar.tsx 一处使用——命令面板/快速切换器条目无键位提示徽章；快捷键表存在但发现路径仅 help.open palette 动作（发现性弱）。
- 缺口 2（列表键盘流）：ItemList.tsx 零 onKeyDown/Arrow 命中——列表行无 ↑↓ 选择与 Enter 打开键盘流；HitPreviewPanel.tsx 头注明文「键盘 U+2191/U+2193 流转/当前定位项高亮联动 = P1 顺延」——命中预览键盘流为在册顺延项。
- 缺口 3（引导面）：全仓 onboarding/tour/guide 零引用；EmptyState.tsx 被 21 个文件引用（C16 体系成熟）但无首启引导/功能地图载体。
- 缺口 4（复习节奏披露）：srs:due 频道与 SRS_DUE_MAX=200 常量在位，但到期卡数无任何 UI 披露面（状态栏/ palette 条目/分段控件均无）——用户无法感知「今日该复习了」。
- 视图切换面：ViewModeSwitch 分段控件为 CalendarView.tsx 同文件导出、ItemList/DatabaseView/ViewerEditor 消费（view-mode/segmented CSS 命中 4 处）——「四段/五段」扩展为既有控件增量（DECISION-LOG L54/L55 延期登记同口径）。
- 视图态持久化：view-state.ts 95 行（viewMode 经 prefs:setViewState fire-and-forget 持久，C85/C84 先例）——weekly/review 视图态持久可沿用该面；周选中窗为组件本地瞬态（CalendarView 浏览月份同款先例）。
- 版本与基线（本轮实读）：package.json version=0.20.0、运行时依赖 9 项；测试基线 124 文件/2200 例全绿+typecheck 0（DECISION-LOG L58 批 4 收官口径）；IPC 93 频道、MCP 18 工具、palette 44 动作顶格、overlayOpen 21（DECISION-LOG L56/L58）。
- 真实库规模（往轮记载，本轮零触达）：38 笔记/59 图/30 视频（33.3GB）/回收站 10 篇（expert-team-20 prd.md §1 引开发过程记忆.md §六，2026-12-23 口径）——列表虚拟滚动的当期收益为规模余量而非现存痛点（PRD Impact 评分依据）。

---

## 六、负面证据与未验证事项（诚实披露）

1. Logseq：本轮 README 实抓零五主题引证（往轮闪卡亦两轮未获证）——竞品矩阵中保留但易用性断言为零。
2. Obsidian Help / Anki Manual：JS SPA 未抓取成功——多标签细节与评分按钮布局细节标注未验证，PRD 不据其作断言。
3. Notion 产品页：本轮无 slash/快捷键引证——Notion 键盘面不引用。
4. riff 仓库：本轮直抓超时——沿用往轮「Spaced repetition」引证，无新增。
5. 官网营销页引证≠实际体验；评审引语（Things 3 节）属 UGC 口碑证据，仅作价值锚点不作功能断言。
6. GitHub star 数本轮未刷新（直抓超时）——竞品规模叙事沿用往轮实抓值（2026-12-22/23），PRD 引用时标注往轮口径。