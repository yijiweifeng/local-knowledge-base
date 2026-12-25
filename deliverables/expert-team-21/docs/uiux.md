# LocalKnowledgeBase expert-team-21 轮 · 易用性专项设计对标调研与组件级规范（uiux.md）

> 生成日期：2026-12-25 ｜ 角色：颜好看（UI/UX 设计师）｜ 阶段：Phase 1 并行调研（设计侧产物）
> 迭代范围：v0.21.0 易用性专项（expert-team-21，聚焦 5 迭代单批打包，四方向：①组件UI补全落地（批4延期五件）②操作效率③感知性能④上手与空态引导）
> 上游依据：expert-team-20 uiux.md（设计系统锁定面）+ batch4 DESIGN.md / system-design.md / ADR-008（延期五件设计契约面）+ 源码实读（v0.20.0，src/renderer 全量，2026-12-25）+ 竞品 WebFetch 取证（2026-12-25，九源）
> 下游消费方：PM 易用性候选池（并行产出中）、架构师 Spec（Phase 2）、本轮 5 迭代 DESIGN.md（Phase 2 直读本文 §5）、前端实现
> 硬约束复述：**本阶段零源码改动**（调研与规范 only）；零新增 npm 依赖；受保护基线零弱化（tokens.test 断言面）；真实库 E:\tool\zsk 与 E:\tool\zsk\data 零触达；不启动长驻服务；P0 三规则生效
>
> **符号记法约定**（承 expert-team-20 §头注）：为避免 P0-1 门禁正则误报，本文正文一律以 Unicode 码位（U+XXXX）表述符号字符，不直接打出字形；竞品 emoji 引证仅限 [禁用示例] 标注语境。

---

## 0. 结论速览

| 决策点 | 本文建议 | 依据摘要 |
|---|---|---|
| 本轮设计定位 | **契约承接 + 细化增量**，不另起炉灶 | 延期五件的设计契约已全量在册于 batch4 DESIGN.md §1-§5（Phase 2 已定稿、组件 UI 未施工）；本轮对标核验结论 = 契约整体成立，增量仅三处（§5.6 kbd 键帽族新案、§4.3 键盘提示载体两案、§5.1 tab tooltip 补全）——Phase 2 DESIGN.md 以 batch4 契约为基底引用本文增量即可 |
| 对标证据面 | 7 品牌 + 2 权威补充；证据三档标注 | Obsidian / Notion / Raycast / Things 3 / Logseq / flomo / RemNote 均 WebFetch 实证（2026-12-25）；Anki 文档 + NN/g 响应时间研究为补充权威面；逐品牌「亮点/可汲取/不适配」三段式见 §3 |
| 主题① 标签/分屏 | batch4 §2 契约承接；三项细化登记 | Obsidian v1.16.2 实证「Split right/down 自 More options 移入 tab 菜单」——与 batch4「分屏按钮标签条条尾常驻」邻近落位原则互证；关闭钮 hover 浮现 + 激活恒显 = Notion hover affordance 同族（global.css L2945-2960 先例已锁手法） |
| 主题② 空态/引导 | EmptyState 统一形态承接；文案语气规范成文化（具体行动 + 诚实披露双要求） | flomo 实证低压语气与 batch4 §3.7 定稿文案同构；onboarding 克制范式 = 零强制引导 + 三通道可发现性（palette / 帮助面板 / 空态行动引导） |
| 主题③ 键盘反馈 | .search-kbd 五要素泛化为 .kbd 键帽族（新案，唯一新 CSS 类族）；formatCombo 单一来源不动 | Raycast 实证键帽独立元素化是业界收敛面；本项目 .search-kbd（L516-530）五要素已收敛；载体两案（文本微行 vs 键帽）交 Phase 2 裁决，设计侧推荐键帽限数字键面 |
| 主题④ 感知性能 | 零骨架屏（batch4 §1.2 裁定经对标核验正确）；渐进分片 + 滚动保持 + 状态栏常驻指示位；六面量化口径登记 | NN/g 实证 0.1s/1s/10s 三限 ↔ 本项目「万条检索 <1s」验收线逐字同构；本地同步泵无云等待面——骨架 = 虚假信息 + 布局抖动双违，不引入 |
| 主题⑤ SRS 复习 | batch4 §4 契约承接（三档中性等权 + 卡面三态色点 + 键盘 1/2/3）；间隔披露与主题级掌握度 = 扩展面登记 | Anki/RemNote 实证「显式 Show Answer 按钮」业界收敛（batch4 [显示答案] 同构互证）；四档彩色渐进不适配（ADR-008 三档映射锁定为契约面；等权中性评分防诱导裁定正确） |
| P0 自查 | 三规则零违反 | §6 逐条证据面 |
| 设计工作量 | 五组件设计增量成本≈零：零新增图标名 / 零新增颜色 token / 零新增动效 token / 零新增 z-index | 配方全在册（分段控件 / db-board-card / modal 族 / EmptyState / status-item / btn-sm / visibility 占位）；排期瓶颈不在设计侧——§7 逐组件评级 |

---

## 1. 设计寄存器与延续性声明

- **寄存器：Product**（延续 expert-team-20 §1）。桌面知识工具 UI，设计服务产品，标杆是「赢得熟悉感」：现有 v0.20.0 用户 + Obsidian/Notion 迁移用户坐下来不需要在每个组件上停顿。本轮易用性专项恰是「熟悉感 + 效率」轮——参照系取 Raycast（键盘效率视觉语言）、Notion（渐进披露克制）、Obsidian（标签/窗格组织）、Things 3（purposeful 动效与低上手门槛）。无营销落地页表面，landing-patterns 库本轮不适用。
- **平台轴：Electron 桌面 web 渲染层**。窗口可 resize（960px / 1280px 双档走查延续）；无移动端表面；触摸目标规范不适用，键盘与焦点规范全量适用。
- **三轴刻度：DESIGN_VARIANCE=3 / MOTION_INTENSITY=2 / VISUAL_DENSITY=6**（batch4 §0 同口径延续，本轮零调高——易用性迭代不加 variance、不加动效强度；密度沿用既有密度语汇不另造）。
- **字体纪律（延续冻结）**：系统字体栈（Segoe UI / Microsoft YaHei）+ 等宽 Consolas 族（--font-mono，global.css L143）；零外部字体资源（离线红线）。层级靠既有字号九档（--font-size-micro 11px 至 --font-size-2xl 22px，L134-142）与字重差建立。
- **Token 纪律（延续）**：global.css token 分区 = 唯一允许字面量视觉参数区域（L11-192 实读）；只增不改；颜色类新增必须同步登记 COLOR_TOKENS 名单 + 暗色覆盖分区（[data-theme="dark"]，L194 起）对应调校。**本轮全部建议零新增颜色 token**——暗色分区零改动，COLOR_TOKENS 名单零改动。
- **图标纪律（延续）**：30 名名单不变（icon-paths-core 20 名 + icon-paths-objects 8 名 + icon-paths-media 2 名，2026-12-25 实读清点）；Tabler MIT / Lucide ISC path 常量 vendoring（每条目三行来源注释）；Icon 组件唯一出口；尺寸三档 --icon-size-sm 16px / --icon-size-md 20px / --icon-size-lg 24px（L189-191）。**五组件图标面零新增名**（§5.1-§5.5 逐组件登记）。
- **组件体系纪律**：手写 CSS + token（无 UI 框架）维持。新组件一律消费既有配方族（.btn 家族 / .list-view-switch 分段控件 / db-board-card 计数卡 / modal-mask+modal / EmptyState / status-item / .search-kbd），禁止另起组件体系。
- **机器可读产出物说明**：本轮设计侧零新增 token → design-tokens.json / design-tokens.css sidecar **沿用 batch4 在册面**（deliverables/expert-team-20/batch4/design-tokens.json 80 行 / design-tokens.css 71 行），本轮不另出新文件（零增量即零变更——Phase 3 门禁以 batch4 面 + 本文 §5 类族配方为准）。
- **本轮边界**：只调研不落码——文中全部「建议/新案」为 Phase 2 DESIGN.md 输入项，裁定权归编排者/架构师；设计侧对两可案均承诺适配。

---

## 2. 对标方法与证据档位声明

**核验方式声明**：下列 URL 均于 2026-12-25 经 WebFetch 实取。档位三档：**[实证]** = 本轮 WebFetch 取证；**[通识]** = 业界公开通识补充（站点 JS 渲染无正文或营销页未载明处，逐处标注）；**[未实证]** = 尝试失败。沿用 expert-team-20 §2 三档纪律。

| 品牌/来源 | 核验通道 | 结果 |
|---|---|---|
| Obsidian | obsidian.md/changelog/ | [实证] v1.16.0-1.16.2 changelog 面（help.obsidian.md JS 渲染无正文 [未实证]，招牌交互细节以 [通识] 补充并标注） |
| Notion | notion.com/product | [实证]（首页面，正文有限）+ 产品内交互 [通识] 补充 |
| Raycast | raycast.com | [实证]（键帽/搜索优先/文案面） |
| Things 3 | culturedcode.com/things | [实证]（thingsapp.com 主域连接超时 [未实证]，改官方站取证成功） |
| Logseq | github.com/logseq/logseq（README） | [实证]（注意：现行 README 未含闪卡/SRS 面——功能面漂移登记，闪卡按 [通识] legacy 口径） |
| flomo | flomoapp.com | [实证]（语气/组织轴/统计面） |
| RemNote | remnote.com | [实证]（首页面：Show answer / FSRS / Mastery Tracking） |
| Anki（补充） | docs.ankiweb.net/getting-started | [实证]（Show Answer / 自评 / 三态）+ reviewer 四档按钮面 [通识] |
| NN/g（补充） | nngroup.com/articles/response-times-3-important-limits | [实证]（0.1s/1s/10s 三限 + 分层技术） |

---

## 3. 对标品牌分析（7 家 + 2 补充）

### 3.1 Obsidian —— 标签/窗格组织与命令面标杆

- **易用性亮点** [实证，v1.16.x changelog 2026-12]：① 「Split right / Split down」入口自视图 More options 菜单**移入 tab 菜单**（窗格操作邻近落位——桌面端）；② Ctrl/Cmd+W 在焦点 pane 上关闭 Files/Search/Tags 窗格（键盘窗格管理）；③ 命令面板动作支持 pin/unpin + 内置命令显示图标 + 扩展搜索词（"preferences" 可命中 "Open settings"）；④ 性能修复「Opening a note in a new tab no longer slows down as more tabs are open」——标签数非线性性能退化被作为 changelog 级卖点修复；⑤ 移动端标签拖拽重排 + pin。[通识] 补充：桌面标签关闭钮 hover 显现、中键关闭、拖拽重排、Ctrl+Tab 切换。
- **可汲取模式（映射本轮）**：① 分屏入口邻近落位原则——与 batch4 §2.2「分屏按钮标签条条尾常驻、位置稳定语义（分屏入口恒右端可达）」同构互证，契约不动；② 标签打开性能退化诚实——C100/C99 协同验收面应含「窗格随动无可见空洞」（batch4 §1.2 已锁，延续）；③ palette 动作图标化是低成本可发现性改进——本项目 palette 44 顶格预警链在册（OPEN-DECISIONS 承接面），**建议**：本轮五组件零新增 palette 动作（batch4 §6.1 已裁），后续新增动作面渐进图标化，存量不强制（零返工）。
- **不适配本项目的点**：深色优先默认（本项目纸白画布浅色优先，暗色是三态选项——App.tsx 接线不动）；插件运行时机制（零新增依赖 + 纯本地红线）；移动端表面（Electron 桌面独有）；其营销抽象视觉语言不搬进产品 UI。
- **拖拽重排辨析**：Obsidian 桌面标签拖拽重排为 [通识] 面；本项目 batch4 §2.1 首版「零拖拽重排」裁定（tab-state.ts L69 注释「零拖拽重排 §2.7 明确不做」逐字）——Variance=3 + E 工作量现实下合理，扩展面在册，对标不构成改案理由。

### 3.2 Notion —— 渐进披露与搜索优先标杆

- **易用性亮点** [实证，首页面]：「Your team's knowledge is just a search away」搜索优先文案；客户标识用「Aa」文本图标（零图片资源面——与本项目零外部资源红线同哲学）；模板化 onboarding（预置工作区模板降冷启动成本）。[通识] 补充：块 hover 浮现「+」插入按钮与拖拽手柄（affordance 渐进披露）、骨架屏加载、slash 菜单原地唤起、视图状态记忆。
- **可汲取模式**：① hover affordance 渐进披露——batch4 §2.3 TabBar 关闭钮「常态隐藏、悬停/键盘高亮才浮现 + 激活标签恒显」已用同手法（global.css L2945-2960 搜索历史单项删除 visibility 占位零布局抖动先例，本轮实读核验在位）；② 分组头弱化排版——.palette-group-title 四 token 配方（L2252-2259：11px/600/text-faint/0.08em 字距）已承接 WeeklyView 组头与计数卡标签（batch4 §3.2），零新造；③ 搜索优先文案语气——空态描述面延续「具体行动」式（§5.7 语气规范）。
- **不适配本项目的点**：emoji 页面图标/封面 emoji 文化（[禁用示例]——P0-1；本项目页面/条目标识走 Icon 组件 SVG 描边）；低信息密度节奏（本项目 Density=6 中高密度效率工具）；云端协作视觉权重（纯本地边界）。

### 3.3 Raycast —— 键盘效率视觉语言标杆

- **易用性亮点** [实证]：① kbd 快捷键渲染为**独立键帽元素**——修饰键（command/option/control/fn）与字母键分元素呈现，符号键单独成帽（如 ⇥ tab 符号键帽）；② 搜索优先组织（"Your shortcut to everything"；扩展卡片 = 可搜索结果行形态）；③ 文案简洁具体（"Fast. Think in milliseconds." / "Ergonomic. Keyboard First."）；④ CTA 极简干净（Download / Get started 两枚，零堆砌）。
- **可汲取模式**：① kbd 键帽视觉语言——本项目 .search-kbd 先例（L516-530 实读：1px --border 边框 + --surface 底 + --text-faint 字色 + --font-mono 11px + --radius-xs 6px 圆角 + line-height 16px）五要素与 Raycast 键帽已同构；本轮泛化为 .kbd 键帽类族提案（§5.6，唯一新 CSS 类族）；② 命令面板层级——.palette-group-title 组头 + .palette-row.active 中性强调（L2261-2298 实读）已与 Raycast 结果行收敛，零改动；③ 「键盘优先」可发现性——ReviewView 键盘提示微行（batch4 §4.3「快捷键 1 / 2 / 3 评分」）同意图，载体两案见 §4.3。
- **不适配本项目的点**：Mac-only 修饰键命名面（本项目 formatCombo 平台判别 Win/Mac 双记号，shortcuts.ts 单一来源——Raycast 的 mac 键名不搬入）；launcher 营销心智模型（产品面零 Hero——Product 寄存器）；其深色营销视觉（本项目浅色纸白基调）。

### 3.4 Things 3 —— purposeful 动效与快捷键可发现性标杆

- **易用性亮点** [实证，culturedcode.com/things 媒体评审面]：「every individual bit and pixel has been redesigned and crafted to perfection」；「lovely, unfolding animations…each animation is purposeful」（每个动画传达意义）；「an excellent collection of keyboard shortcuts」；「super-fast search」；「dead simple to get started」（上手门槛低）；两届 Apple Design Awards。
- **可汲取模式**：① purposeful 动效纪律——每个动画传达含义、零装饰动效：本项目 Motion=2 纪律（仅功能性动效、fast 0.15s / base 0.25s 两档、reduced-motion 全局归零 L397-399）已同构；ReviewView 评分「队列推进即时零过渡动画」（batch4 §4.3）延续——切确如此，动效零新增；② 快捷键可发现性一等公民——Things 把快捷键集做成显性资产；本项目 ShortcutHelpDialog（帮助面板）+ formatCombo 统一承载已在，**建议**：新键盘面（ReviewView 1/2/3、TabBar Tab 序、分屏按钮）同步登记 shortcut 注册表帮助面板面——Phase 2 登记义务，非新设计（§7.3 advisory）；③ 「fast as you can move」——感知性能量化验收面（万条检索 <1s）同意图（§5.8）。
- **不适配本项目的点**：Apple 生态视觉语言（squircle 大圆角/重投影/材质感——本项目发丝边框 + 柔和阴影浅影系，卡片圆角上限 --radius-lg 14px）；付费产品营销腔与插画风（零插画纪律——数据面诚实）；iOS 触摸目标规范（桌面无适用面）。

### 3.5 Logseq —— 日志流重心与闪卡模型标杆

- **易用性亮点** [实证，README]：privacy-first / local-first 定位明示（"privacy, longevity, and user control"）；AGPL-3.0 开源；Tailwind 技术栈（与本项目 web 技术族近缘）；插件/主题生态。[通识] 补充：journals 每日日志首页重心、outliner 块组织、闪卡 SRS（**注意**：现行 README 正文未含闪卡面——功能面漂移登记，其 SRS 按 legacy/通识口径，维护不确定性本身是本项目「SM-2 简化纯函数 + srs.json 侧车」最小诚实面的反面参照）。
- **可汲取模式**：① 日志流重心——WeeklyView 周度聚合是该理念周粒度延伸（batch4 §3 已承接：计数卡 + 随机回顾队列 + 边界披露微行），契约核验通过；② 闪卡模型——batch4 §4 C105 契约已承接（卡标记 = 正文 ```srs 围栏、ADR-008 三档映射），ReviewView 面延续；③ 本地诚实叙事语气——「隐私/长寿/用户控制」直白披露哲学与本项目空态诚实披露（数据源边界微行「最近回顾（现有数据源无周窗时间戳）」）同族。
- **不适配本项目的点**：outliner 强缩进块模型（破坏 notes/*.md 思源兼容红线——expert-team-20 §2.5 已裁，延续）；DB 版迁移面（数据格式兼容硬约束）；graph 实时渲染（低配机性能负担——若做关系图限静态只读 + 按需渲染旧裁定延续）；其 SRS 维护面（README 零记载 = 不可依赖面，本项目调度纯函数三端同源零漂移是更诚实承载）。

### 3.6 flomo —— 零摩擦捕获与回顾语气标杆

- **易用性亮点** [实证]：「无需格式、无需排版、无需分类」零摩擦捕获；onboarding 语气低压具体（「在这里，我们只关注能否帮你记录更多想法」「持续不断记录，意义自然浮现」——不承诺即时回报）；标签 + 搜索为主组织轴（刻意弱化文件夹）；「每次解锁手机，都是一次回顾」回顾嵌入使用；多达八维度统计。
- **可汲取模式**：① 空态/引导文案语气——batch4 §3.7 定稿「本周还没有动静 / 新建一条笔记，或随机回顾已有笔记，让本周的计数动起来」已与 flomo 低压具体行动风同构（**对标核验通过，零改动**）；② 诚实统计披露——flomo「意义自然浮现」= 不虚构即时价值；本项目 WeeklyView 边界披露微行（数据源边界诚实呈报）同一诚实哲学——**语气规范成文化**入 §5.7（具体行动 + 诚实披露双要求）；③ 回顾嵌入使用——[随机回顾] 按钮队列区常驻（batch4 §3.4）即「回顾嵌入使用」的桌面形，零改动。
- **不适配本项目的点**：社交信息流式无限滚动（本地工具「可控、有限列表」定位冲突）；微信生态依赖入口（纯本地边界）；emoji 功能标记（[禁用示例]——expert-team-20 轮实证抓到 U+1F4A1/U+1F973/U+1F389/U+1FA84/U+1F5C2/U+1F4CA 六枚，P0-1 扫描区全命中，本项目不得跟随）。

### 3.7 RemNote —— 闪卡复习交互标杆

- **易用性亮点** [实证，首页面]：卡面「Show answer」显式按钮（reveal 式，非自动翻面）；FSRS 算法排程（"resurface at the optimal time for retention"）；「Mastery Tracking」主题级百分比（示例 "Cell biology 82%"）；卡型多样（图像 occlusion / 问答 / 填空 / 列表 / clusters）。
- **可汲取模式**：① 显式翻面按钮——batch4 §4.2 [显示答案] btn 卡面底部居中 + 空格/Enter 键盘双通道已同构（**核验通过**）；② 主题级掌握度——本项目「今日队列 · {done}/{total}」微行 + 状态栏「复习中 {done}/{total} · 连对 {n}」为会话粒度等价面（主题粒度 = 扩展面登记，首版零）；③ 卡型多样性——扩展面登记（首版笔记级卡锁定，spec §2 逐字）。
- **不适配本项目的点**：FSRS 算法（本项目 ADR-008 锁定 SM-2 简化三档映射 again=q1 lapse / hard=q3 / good=q5、EF floor 1.3 cap 3.0、interval 1/6/round(prev×EF)——算法面是契约零改动，只吸收其「排程诚实披露」UI 哲学）；AI grading/语音评分（纯本地边界）；营销页卡型展示面（产品面密度纪律——零装饰零插画，batch4 §4.2 已锁）。

### 3.8 补充 A：Anki —— SRS 复习面业界惯例

- [实证] docs.ankiweb.net：「Show Answer」按钮显答案（问题面与答案面默认并存）；自评驱动下次复习日（间隔披露 "in 3 days" 式）；New → Learning → Review 三态（young <21 天 / mature ≥21 天口径）。[通识] reviewer 面：Again/Hard/Good/Easy 四档按钮横排 + 按钮上显示下一次间隔 + 键盘 1-4/空格映射。
- **可汲取模式**：① 评分按钮间隔披露——SM-2 间隔可算（1/6/round(prev×EF)），**建议**评分按钮 title 属性承载下一次间隔（零视觉增量、零密度配额消耗；首版可零——S4/用户反馈触发的扩展面登记，§5.4 增量 1）；② 新卡零状态行——batch4 §4.2 已锁（首评前无态诚实），与 Anki New 卡零间隔同哲学互证。
- **不适配本项目的点**：四档评分（本项目三档映射 = ADR-008 契约面——加第四档 = 改算法契约，零容忍）；四档彩色渐进（红→绿渐变按钮——本项目评分钮中性零状态色裁定正确：评分为等权动作，彩色渐进 = 视觉诱导扭曲自评诚实；三态信息由卡面色点承载，层级分立不混用）；重桌面工具视觉语言（其密度极端化，本项目 Density=6 中高而非驾驶舱）。

### 3.9 补充 B：NN/g —— 感知性能权威面

- [实证] 三限：**0.1s** = 即时感（用户感觉直接操作数据，无需特殊反馈）；**1s** = 思路不断（用户注意到延迟但心流不打断，通常无需反馈）；**10s** = 注意力极限（超过则用户想去做别的事）。分层技术：>1s 给工作指示（光标变化/小指示器）；2-10s 用 busy 光标 + 快速变化小数字（完整百分比可能过当、违反 display inertia）；>10s 必须百分比进度 + 明确可中断路径；总量未知用绝对进度（逐项列举），再不可则旋转指示器（至少证明未崩溃）。附加纪律：「计算机可以太快」——动效/UI 过渡应遵循真实时钟而非硬件速度。
- **映射本项目**：① 万条检索 <1s 验收线 = 1s 心流线逐字同构（EARS 验收面）；② 虚拟滚动窗随动 = 0.1s 即时感面目标；③ >1s 操作走状态栏常驻指示位（视频下载/摘要首算「正在生成摘要 {n}/{N}」先例 = NN/g「快速变化小数字」同族）；④ 批量操作 n/N + 取消常驻（BulkActionBar 先例）= 「>10s 百分比 + 可中断」同族；⑤ fast/base 固定时长两档 = 真实时钟纪律（不随硬件速度缩放）。

### 3.10 横向对照总表

| 来源 | 易用性亮点面 | 本轮可汲取核心模式 | 不适配面（红线/成本） |
|---|---|---|---|
| Obsidian | tab 菜单分屏邻近 / Ctrl+W 关窗格 / palette 图标化 pin / 标签性能修复 | 分屏入口邻近互证；palette 图标化渐进面；窗随动无空洞诚实 | 深色默认；插件运行时；移动端表面 |
| Notion | 搜索优先文案 / Aa 文本图标 / 模板 onboarding / hover affordance [通识] | 渐进披露（关闭钮两态）；组头弱化排版；具体行动文案 | emoji 图标文化 [禁用示例]；低密度；云协作 |
| Raycast | kbd 键帽独立元素 / 搜索优先 / 简洁文案 | .kbd 键帽族泛化（.search-kbd 五要素）；palette 层级零改动 | Mac 键名；launcher 营销面 |
| Things 3 | purposeful 动效 / 快捷键集一等 / 快搜索 / 低门槛 | Motion=2 延续；shortcut 注册表同步登记义务 | Apple 视觉语言；营销腔 |
| Logseq | 本地诚实叙事 / journal 重心 /（闪卡 = legacy [通识]） | 周度聚合语义互证；诚实披露哲学 | outliner（破 md 兼容）；DB 迁移；graph 性能 |
| flomo | 零摩擦捕获 / 低压语气 / 回顾嵌入 / 八维统计 | 空态文案语气核验通过；边界披露微行哲学；队列区常驻 | 无限流；微信依赖；emoji 标记 [禁用示例] |
| RemNote | Show answer 显式按钮 / FSRS 披露 / 主题级掌握度 | 翻面按钮互证；会话粒度进度等价；间隔披露扩展面 | FSRS（ADR-008 锁定）；AI grading；卡型展示面 |
| Anki（补充） | Show Answer / 间隔披露 / 三态诚实 | title 间隔承载提案；新卡零状态行互证 | 四档评分（契约面）；彩色渐进；重桌面 |
| NN/g（补充） | 0.1s/1s/10s 三限 + 分层技术 | 验收线映射；状态栏指示位分层；固定时长纪律 | —（权威面非品牌） |

---

## 4. 五主题设计模式调研与落位

### 4.1 主题① 多标签栏 / 分屏 UI 模式

**竞品模式提炼**：
- 标签关闭钮：业界收敛 = hover 浮现 + 激活标签恒显（Obsidian/浏览器 [通识]；Notion hover affordance 同族 [通识]）。
- 溢出承载：两派——横向滚动（轻量诚实）vs 溢出菜单（more-horizontal，VS Code 式 [通识]）。batch4 §2.3 裁定 = 单行水平滚动 + more-horizontal 预登记不激活——密度纪律正确，延续。
- 拖拽重排：Obsidian 桌面 [通识] 在位；本项目首版零拖拽重排（batch4 §2.1 扩展面登记 + tab-state.ts §2.7 逐字）——合理延续，对标不改案。
- 分屏把手：VS Code 面 = 细命中区 + hover 高亮 [通识]；本项目首版 = 1px --border-strong 纯视觉线不可拖（batch4 §2.4 裁定：960px 双栏 210px 容纳算式 + 拖拽/最小窗格宽防御成本与收益不成比例）。对标核验：等分 + 纯视觉线是首版诚实最小面；ratio 拖拽（0.2-0.8 clamp，tab-state.ts setSplit 纯核已备）= 扩展面登记合理。
- 分屏入口落位：Obsidian [实证] v1.16.2 将 Split right/down 自 More options 移入 tab 菜单——**邻近落位原则**与 batch4「分屏按钮标签条条尾常驻」互证，契约不动。

**本项目现状对照**（源码实读 2026-12-25）：lib/tab-state.ts 纯核已建（openTab 幂等唯一集 / closeTab 右邻接优先回落无左侧 / setSplit 0.2-0.8 clamp 缺省 0.5 / paneBNoteId 零 tab 联动 / shouldLoadContent 三层降载判定 / 会话态零 prefs 落盘——L1-164 全读）；TabBar 组件与分屏 UI 未施工（施工轮承载面）；App.tsx app-body 三栏骨架 L410-415（Sidebar/ItemList/ViewerEditor/BulkActionBar）。

**落位建议** → §5.1/§5.2：batch4 §2 契约承接 + 三项细化（tab title tooltip 全题悬停披露 / 关闭钮「hover 浮现 + 激活恒显 + 键盘聚焦恒显」三态表述钉死防施工遗漏 / 分屏按钮状态感知双 title 延续）。

### 4.2 主题② 空态与引导设计模式

**竞品模式提炼**：
- 空态三件套（glyph / 文案 / CTA）业界收敛；插画派与零装饰派分野——Notion/flomo 偏轻插画 [通识]，Raycast/Things 偏零装饰文本面 [实证]。本项目 = **SVG 描边 glyph 派**（52px 渐变容器 + 24px 独立档 glyph——P0-1 合规面 + 零图片资源离线红线），派系选择正确且有据。
- 文案语气：flomo [实证] 低压具体行动式；Things [实证]「dead simple to get started」。收敛 = 描述具体动作 + 诚实披露，零空洞打气（禁 "Welcome to" / "Get started" 式填充文案——P0-3 第 7 罪）。
- onboarding 克制范式：角色化测试红旗——亚历克斯（急躁高手）红旗「强制教程」；收敛面 = 零强制教程，可发现性靠多通道自然暴露。Raycast [实证] CTA 极简面同philosophy。

**本项目现状**（实读）：EmptyState 统一形态已建（EmptyState.tsx iconNode ReactNode 单轨 + global.css L1104-1161 空态统一分区：52px 容器 linear-gradient(160deg, --bg-alt, --accent-softer) + --radius-xl + glyph --text-dim（accent 配额保护裁定）+ title 13.5px/500 --text + desc 12px --text-faint + actions gap 8px + kb-fade-in fast 入场）；11 处调用点在册；loading ≠ empty 语义区分纪律（ViewerEditor 注释口径）。

**落位建议** → §5.7：空态卡规范承接 + **文案语气规范成文化**（具体行动 + 诚实披露双要求，本轮增量）+ **onboarding 克制范式成文化**（三通道：palette 搜索优先 / 帮助面板 / 空态行动引导；零第四通道——禁 onboarding 轮播/引导遮罩，AI 模板味识别面）+ 三处新空态登记核验（§5.3/§5.4/§5.1）。本主题是五主题中对收敛度最高的一题——batch4 文案面与竞品语气已同构，设计增量≈零。

### 4.3 主题③ 键盘效率视觉反馈

**竞品模式提炼**：
- kbd 键帽样式收敛：Raycast [实证] = 独立键帽元素 + 修饰键命名 + 符号键单独呈现；业界通识三要素 = 边框 + 浅底 + 等宽小字号。本项目 .search-kbd [实证 L516-530] 五要素已收敛（--border 1px / --surface 底 / --text-faint / --font-mono 11px / --radius-xs）。
- 快捷键提示条：Things [实证] 快捷键集一等公民；Obsidian [实证] palette 搜索词扩展（keywords 中英双列同哲学——本项目 commands.ts keywords 惯例同源）；本项目 formatCombo 单一来源（shortcuts.ts，帮助面板与搜索 chip 共用）+ ShortcutHelpDialog tag-chip 承载已在。
- 命令面板视觉层级：Raycast [实证] 结果行 + 分组组织；本项目 .palette-group-title 四 token（L2252-2259）+ .palette-row.active 中性强调（accent-softer 底 + accent-strong 题，L2276-2282）已收敛，零改动。

**本项目现状**：batch4 §4.3 ReviewView 键盘提示 = 文本微行「快捷键 1 / 2 / 3 评分」（micro text-dim）——affordance 在位，但载体是文本非键帽。

**落位建议（两案 + 推荐）**：
- **案 A（零增量）**：延续文本微行——密度纪律优先，12px 微行已承载 affordance；施工零新 CSS。
- **案 B（新案 .kbd 键帽族）**：「1 / 2 / 3」升级为三枚 .kbd 键帽 + 「评分」文本——键帽载体 affordance 更强（Raycast 收敛面 + 可压按键语义直觉）；成本 = 一个 CSS 类族（.search-kbd 五要素泛化，§5.6）。
- **设计侧推荐**：案 B，但**限数字键提示面**（键帽语义 = 可按键；TabBar/分屏等非键盘面零键帽——防键帽滥用通胀）；.kbd 族零新增 token 零新增字面量（全消费既有 --border/--surface/--text-faint/--font-mono/--font-size-micro/--radius-xs/--space-sm）。两案皆合法——Phase 2 DESIGN.md 裁决面，设计侧双案适配承诺在册。

### 4.4 主题④ 感知性能 UX

**竞品/权威模式提炼**：
- NN/g [实证] 三限与分层技术（§3.9 全量映射）。
- 骨架屏派辨析：Notion 骨架屏 = 云异步等待面产物 [通识]；本项目为**本地同步泵**（store.notes 既有泵，无网络等待面）——batch4 §1.2「零占位零骨架」裁定经对标核验**正确**：列表行轻 DOM（三行结构），骨架 = 虚假信息 + 布局抖动双违；「loading ≠ empty」语义区分在列表面现状 = 数据就绪即渲染。
- 渐进呈现：分片追加（首片同步渲染 + requestIdleCallback 空闲追加 + 底部追加零跳动）= batch4 §1.3 已锁；与竞品「加载更多」信息流本质不同——本项目是**内容渐进**非分页加载，滚动语义零改动。
- 滚动位置保持：key=note id reconciliation + 虚拟窗口重算零 scrollTop 重置（batch4 §1.2）；搜索/过滤态切换 = viewSignature 重建零改动语义延续（ItemList.tsx:231-235 先例口径）。
- Obsidian [实证]「新标签打开不再随标签数变慢」——标签数非线性退化是用户真实感知的痛点（厂商当 bug 修）；本项目 C99 三层降载（非激活窗格零订阅零重渲 + ViewerEditor 实例上限 2 + shouldLoadContent 判定）同哲学，batch4 §2.6「降载零感知」契约（激活即刷新 + 零过渡 + 零闪烁 + 冻结非丢失诚实口径）延续。

**落位建议** → §5.8 感知性能验收映射表：六面量化口径登记（数字 = Phase 3 rig 当轮实测，设计侧零代拟——batch4 §1.5 当轮实测纪律延续）。C100 纯函数面已建（virtual-list.ts computeWindow spacer 技法 + viewer-chunk.ts chunkBodyByBlocks 块界纯函数 + VIRTUAL_OVERSCAN=5，实读 L1-80/L1-50/L262-264），接线 = 施工轮承载面（ItemList ≤50 行 + rAF 节流 + slice 渲染）。

### 4.5 主题⑤ SRS 复习界面易用性

**竞品模式提炼**：
- 卡片翻转交互：收敛 = **显式按钮**（Anki [实证] Show Answer / RemNote [实证] Show answer）非自动翻面；键盘等价面（Anki 空格 [通识]）。→ 本项目 batch4 §4.2 [显示答案] btn + 空格/Enter 双通道已收敛（互证通过）。
- 评分按钮布局：Anki 四档（Again/Hard/Good/Easy + 按钮带间隔 + 1-4 键）[通识]；RemNote reveal 式自评 [实证]；本项目三档（忘记/模糊/掌握，btn-sm 中性等权 + 1/2/3 键）。**核验**：三档中性等权 vs Anki 四档彩色渐进——本项目「评分为等权动作零主次诱导」裁定正确（彩色渐进 = 视觉诱导扭曲自评诚实；三态信息由卡面状态微行色点 --ok/--warn/--danger 承载——按钮中性与状态披露层级分立，比 Anki 混排更诚实）。
- 进度指示：Anki [实证] 队列/状态面 + 间隔披露；RemNote [实证] 主题级掌握度百分比；本项目三点承载（表面头微行「今日队列 · {done}/{total}」+ 状态栏常驻「复习中 {done}/{total} · 连对 {n}」+ 卡面状态微行三态色点）= NN/g [实证]「>1s 快速变化小数字」面同构；终态面「今日复习完成 + 本次完成 {n} 次评分 · 今日队列已清空」= 终态卡单面纪律（0.16.0 C73-C82 收官口径）延续。

**本项目现状**：ADR-008 契约在册（```srs 围栏载体 + cardId = noteId#ordinal + shared/srs.ts SM-2 简化纯函数三端同源 + .kbmeta/srs.json 侧车 SRS_VERSION=1）；lib/note-key-dialog.ts 信号源已建（ReviewView 解锁引导协同面）；ReviewView 组件未施工（施工轮承载登记在册）。

**落位建议** → §5.4：契约承接 + 两登记面（① 评分按钮 title 间隔披露——Anki 惯例吸收，零视觉增量，首版可零；② 主题级掌握度 = 扩展面登记首版零）。设计侧零新增 token、零新增图标（check-square 既有名空态 glyph）核验通过。

---

## 5. 组件级设计规范（Phase 2 DESIGN.md 可直接消费）

> 体例：每组件标注 [batch4 契约承接] / [本轮细化增量]。token 名一律引用既有分区名（global.css L11-192，2026-12-25 实读行号），零新增颜色 token；结构值（width/height/max-width/格高等）按 batch4 §0.1 豁免口径（宽高族不在间距刻度治理面——附录 C-14 同口径）。文案定稿以 batch4 各 §文案表逐字为准，本文不重定义。

### 5.1 TabBar 多标签（C99）[batch4 §2 契约承接]

**形态（配方承接，batch4 §2.2-2.3 逐字面）**：

```
容器    阅读区列顶部标签条（落位分歧 D2 两案形态条同——容器宽度随编排者裁定适配）：
        surface 底 + 1px border-bottom（--border）+ 水平 padding --space-lg
        + 单行水平滚动（overflow-x auto + --scrollbar-thumb 族细滚动条 L356/L364-365 既有）
        + flex nowrap
标签    button 语义（role="tab" + aria-selected 激活态）——标题文本 caption 12px
        （--font-size-caption）+ ellipsis + max-width 结构值 + min-width:0
        （CJK 竖排只允许发生在省略号截断路径——uiux §7.3 第 3 条口径）
激活态  中性强调族：--bg-alt 底 + --text + 600 字重（.list-view-switch-seg.active 同配方
        L3926-3930 实读——radio-group 中性态惯例 + accent 配额保护，零 accent 消耗）
非激活  --text-dim + hover --bg-hover（分段控件同谱 L3912-3924）
关闭钮  Icon x（--icon-size-sm 16px 档）btn-icon btn-sm 形态——三态呈现：
        hover 浮现 / 激活标签恒显 / 键盘聚焦恒显（visibility 占位零布局抖动——
        global.css L2945-2960 搜索历史单项删除先例同手法，本轮实读核验在位）
分屏钮  条尾常驻（独立 flex 项 nowrap——位置稳定语义：分屏入口恒右端可达）：
        btn-sm 纯文本「分屏」+ 状态感知双 title（显示分屏布局（双栏）/ 恢复单栏布局）
        + 激活态 = 中性强调族（分段控件同配方）+ aria-pressed（split.enabled 态）
零标签态 打开集合空 = 标签条隐藏（阅读区 EmptyState book-open 全宽——表面清洁，
        batch4 §2.3 裁定）；「分屏」按钮随条隐藏
```

**本轮细化增量（3 处，均零成本）**：
1. **标签 title tooltip**：hover 经 title 属性披露完整笔记标题（ellipsis 截断的补全披露——浏览器原生 tooltip 零 CSS 增量；竞品通识面：VS Code/Obsidian 标签 hover 全名披露同惯例）。
2. **关闭钮三态表述钉死**：batch4 §2.11 已有「悬停/键盘高亮浮现 + 激活恒显」——本轮明确「hover 浮现 / 激活恒显 / 键盘聚焦恒显」**三态**表述入 Phase 2 DESIGN.md，防施工遗漏键盘态（焦点可达性）。
3. **启动语义登记**：selectedId 既有自动选链零改动——首开即首标签、条出现；无选中 = 空态 + 条隐藏（batch4 §2.3 口径延续，登记防歧义）。

**token 引用**：--surface / --bg-alt / --bg-hover / --border / --text / --text-dim / --space-lg / --space-2xs / --space-md / --font-size-caption / --radius-xs / --icon-size-sm / --scrollbar-thumb 族——全既有。**暗色**：零新增颜色 token → 暗色分区零改动全族自动适配；COLOR_TOKENS 零改动。**窄窗**：960px 阅读区 420px 算式延续（batch4 §2.13）；标签 max-width 结构值 + 分屏钮 nowrap。**图标**：x 既有名复用，零新增。**动效**：零过渡（常驻面条件渲染——batch4 §2.6 零动画纪律；入场不另造——标签条非浮层）。**a11y**：role=tablist/tab + aria-selected + 关闭钮 title「关闭标签」+ aria-label 双全 + Tab 序（标签条 → 分屏按钮）+ Enter 激活 + Esc 零涉入（常驻面零序表插位）。

### 5.2 分屏双 pane（C99）[batch4 §2.4 契约承接]

**形态**：窗格组容器 grid 1fr 1fr 等分（结构值；首版范围裁定——divider 不可拖纯视觉线）+ divider 1px --border-strong 竖线；活动窗格 = --surface 底 + --border 发丝框（现状阅读区形态）；非活动窗格 = --bg-alt 底（次级表面降档——亮度递进语汇，暗色分区 L194-200 注释口径同谱）；**活动窗格语义** = 点击窗格内任意处设为活动（列表行点击/标签点击 = 在活动窗格打开）；pane B = paneBNoteId 独立笔记选择（零 tab 联动——tab-state.ts §2.3 数据面）；ViewerEditor 实例上限 2；非活动窗格零订阅零重渲（降载）+ 激活即刷新呈现（零过渡零闪烁——batch4 §2.6 零感知契约）。

**本轮细化增量（1 处）**：窗格容器 position:relative 登记一行——面板族浮层（大纲/链接/历史/命中/相关/AI 互斥组，z-index 44-45 阶梯）锚定活动窗格容器（batch4 §2.4 已有语义登记；本轮补 CSS 锚定面提示防实现漂移：panel 绝对定位语义零改动，锚定面随容器）。

**token**：--surface / --bg-alt / --border / --border-strong 全既有；零新增颜色 token。**暗色**：亮度递进既有语汇零分区改动。**窄窗**：210px 双栏——窗格内标题 ellipsis + 正文 CJK 折行（min-width:0 + overflow-wrap 既有）+ per-pane viewer-header flex-wrap（Bug #3 防御零改动，L1163 起实读在位）。**a11y**：分屏态 = 按钮 aria-pressed + 窗格两态视觉 + divider 几何**三通道**（不靠颜色单通道）。**冲突面**（batch4 §2.5 承接）：同笔记双开 = 合法态；编辑保存 mtime 乐观锁 ConflictError → window.confirm 逐字既有（store.ts:941 先例，batch4 引证面）；best-effort 刷新分态（B 非脏静默刷新 / B 脏草稿保留零强刷）。

### 5.3 WeeklyView 周度回顾（C101）[batch4 §3 契约承接]

**形态**：ViewModeSwitch 第四段「周度回顾」（.list-view-switch 分段控件族零新控件；四段/五段档数走查见 §7.3-3）+ 计数卡区 2×2（grid-template-columns: repeat(2, 1fr) 结构值 + gap --space-lg）+ 队列区（组头「随机回顾」micro 四 token + [随机回顾] btn——view.randomReview 既有动作同信号源，OQ9 双入口）。

**卡配方**（db-board-card 同谱，batch4 §3.2 引证面 L4257）：--surface 底 + 1px --border + --radius-sm + padding --space-xl；行 1 标签 = micro 组头四 token（11px / 600 / --text-faint / 0.08em——.palette-group-title 同配方 L2252-2259 实读）；行 2 数字 = --font-size-xl 16px + 600 + --text；边界披露微行条件渲染（卡 3/4：「最近回顾（现有数据源无周窗时间戳）」/「待办完成（现状态）」——micro --text-faint）。

**文案定稿**（batch4 §3.7 逐字承接）：四卡标签 本周新增｜本周编辑｜最近回顾｜待办完成；零值诚实呈 0；空态（四计数全零判据）= calendar-days glyph lg +「本周还没有动静」+「新建一条笔记，或随机回顾已有笔记，让本周的计数动起来」+ [新建笔记][随机回顾] 两钮；卡区隐藏（零卡 + EmptyState 叠加冗余禁）。

**本轮细化增量**：**零**——对标核验全通过（flomo 语气同构 §3.6/§4.2；计数卡 = 既有统计语汇卡片化，Things「purposeful」面零装饰契合）。

**token**：全既有（§5.2 同族 + --radius-sm/--space-xl/--space-lg/--font-size-xl）。**暗色**：零改动。**窄窗**：340px 列表列 ≈155px/卡算式延续（batch4 §3.11：标签 4 字 × 11px + 数字 4 位 × 16px 零挤压）。**图标**：calendar-days 既有名复用（objects 8 名在册），零新增。**a11y**：计数卡零交互语义诚实（非 button 零 affordance 暗示、hover 零变化）+ 计数文本通道恒在 + [随机回顾] Tab/Enter + 空态四件全（glyph aria-hidden）。

### 5.4 ReviewView 闪卡复习（C105）[batch4 §4 契约承接]

**形态**：**独立入口**（命令面板动作 srs.review，when = 非编辑态守卫；表面置换非浮层非模态——reviewActive 会话态信号源驱动阅读区列渲染分支）；会话面纵向三段：

```
表面头    组头「闪卡复习」（micro 四 token）+ 进度微行「今日队列 · {done}/{total}」
          （micro --text-dim）+ [退出复习] btn-sm 右对齐（flex 行窄窗整块折行）
卡面区    flex:1 居中；卡容器 = --surface 底 + 1px --border + --radius-lg + padding
          --space-4xl + --shadow-sm + max-width 收敛结构值 + min-height 结构值
          （db-board-card 同谱；960px 阅读区 420px 容纳——卡宽 ≤380 算式）
正面卡    状态微行（已学卡恒在——三态色点 ≤8px（sync-dot 结构值先例）+ 文本双通道；
          新卡零状态行）+ 卡题 --font-size-xl 16px/600/--text + 提示微行「回忆这张卡片
          的内容，然后翻面」（micro --text-faint）+ [显示答案] btn 卡面底部居中
背面（翻面即终态——终态卡单面纪律 0.16.0 C73-C82 口径）：状态微行同正面恒在
          + back 内容 markdown-body 同栈渲染（react-markdown 既有管线 per-card）
          + max-height 收敛内部滚动（长卡承载结构值）+ 评分行出现
评分行    三档 [忘记] [模糊] [掌握] btn-sm 中性三枚等权横排（零 primary 零危险色——
          评分为等权动作无主次诱导；hover --bg-hover 既有）+ 提示微行「快捷键 1 / 2 / 3
          评分」（micro --text-dim——载体两案 §4.3：案 A 文本微行延续 / 案 B .kbd 键帽）
状态栏    常驻指示位「复习中 {done}/{total} · 连对 {n}」——.status-item 既有族零新 CSS
          （视频任务/摘要首算指示位先例同谱；连对 = 会话态计数零持久化）
```

**交互与算法边界**：三档语义 = 回忆质量三档诚实 verb 形；SM-2 简化调度 quality 映射归 shared/srs.ts 契约面（ADR-008：again=q1 lapse / hard=q3 / good=q5；EF floor 1.3 cap 3.0；interval 1/6/round(prev×EF)——**算法面零改动**）；忘记档 = 排期重置最短间隔 + 该卡重新进今日队列（再现）；模糊/掌握 = 间隔更新出队列；评分即存（srs:grade IPC）+ 队列推进即时零过渡 + 三枚瞬时禁用防重（单飞纪律）；队列计数口径 = done 本会话评分次数 / total 初始到期 + 会话内再进（分母诚实增长零虚减）；Esc = 会话中止零确认（评分已落盘语义）+ 焦点回还；会话位零记忆（中途退出再进队列从头——未评分卡序保持）。

**本轮细化增量（2 处登记面，首版零成本）**：
1. **评分按钮 title 间隔披露**（Anki 惯例吸收 §3.8）：SM-2 间隔可算，title 属性承载「下一次间隔约 {n} 天」式披露——零视觉增量零密度配额消耗；首版可零，S4/用户反馈触发升级 = 扩展面登记（Phase 2 裁决面）。
2. **键盘提示微行载体两案**（§4.3）：案 A 文本微行延续（零增量）/ 案 B .kbd 键帽升级（设计侧推荐，限数字键面）。

**token**：--surface / --border / --border-strong / --radius-lg / --radius-sm / --space-4xl / --shadow-sm / --text / --text-dim / --text-faint / 组头四 token / .btn / .btn-sm / --bg-hover / **--ok / --warn / --danger + ring 族**（三态色点映射 = spec §8 锁定：掌握 --ok / 即将到期 --warn / 逾期 --danger——uiux §3.4「三态直接映射不新造色」延续）/ .form-hint-error（错误近场）/ .status-item / markdown-body 渲染族——全既有。**暗色**：零新增颜色 token 零分区改动（暗值提亮档既有，batch4 §4.8 引证 L235-249 面）；三态色点暗底对比 ≥3:1 走查口径（色点类）。**窄窗**：卡宽 ≤380 + 评分三枚 ≈180px + 960 档 flex-wrap 整块折行（Bug #4 口径）。**图标**：check-square 既有名（空态 glyph lg 档同名两档谱）+ 全纯文本按钮零图标 + 色点零图标 CSS 圆点——零新增名。**a11y**：role="region" aria-label「闪卡复习」+ 状态栏 role="status" + 三态色点文本双通道（不靠颜色单通道）+ 键盘全路径（Tab 序 [显示答案]→评分三枚→[退出复习] + 局部键 1/2/3——施工轮注册表冲突预检义务 + Esc 退出焦点回还——新面板 P1 欠账零顺延口径 uiux §6.2）+ 进度微行与状态栏双位文本。**五态**（batch4 §4.6 承接）：加载轻文本「正在加载队列…」（loading ≠ empty）/ 空态双分支（零卡「还没有标记卡片」/ 有卡零到期「今天没有要复习的卡片」+「队列共 {n} 张，明天再来」）/ 错误近场 form-hint-error + [重试] btn-sm 内联 + 评分失败该卡停留正面进度零虚进 / 加密笔记卡 = 解锁引导面（NoteKeyDialog unlock 入口 +「笔记已加密——解锁后复习」词族）。

### 5.5 NoteKeyDialog 密钥对话框（C106）[batch4 §5.4 契约承接]

**形态**：三态单对话框（mode: encrypt / unlock / decrypt）——modal-mask + modal（--layout-modal-width 480px 标准档，零 modal-wide）+ modal-title + form-hint + modal-actions 家族配方；信号源 lib/note-key-dialog.ts **已建**（open/mode/busy/noteId 四键状态直持；Esc 层序 clipDialog → noteKeyDialog → lightbox 插位在册；overlayOpen 名单第 21 项——App.tsx L259 isNoteKeyDialogOpen() 消费面在位；**组件挂载面待施工轮**）。

**三态面**（文案 batch4 §5.8 定稿逐字承接）：
- unlock：title「笔记已加密」+ form-hint「笔记已加密——输入密钥解锁（本会话有效）」+ 密钥行 form-label + editor-input type=password（siyuan-token 同配方，batch4 引证 SettingsDialog.tsx:666-688 面）+ placeholder「输入加密时设置的密钥」+ autofocus + [取消] btn｜[解锁] btn-primary 右置。
- encrypt：title「加密笔记」+ form-hint「整篇笔记将被加密为密文存储。」+ 口令双输入（设置 + 复输）+ **硬闸披露常驻**「密钥丢失将无法恢复此笔记。」（micro——不可恢复性零后门）+ 口令强度披露微行 + [取消]｜[加密] btn-primary。
- decrypt：title「解密笔记」+ form-hint「解密后笔记将以明文保存。」（明文落盘确认——安全姿态显式）+ 密钥复输 + [取消]｜[解密] btn-primary。
- 任务锁：busy = 遮罩/Esc 不关 + 按钮禁用（importDialog/clipDialog 锁定族同纪律——busy 文案「加密中…/解密中…/解锁中…」）；Esc = 取消零写面 + **清空密钥输入**（安全卫生零草稿——收集窗草稿保留语义不同办，batch4 附录 C-12 分立裁定）；Enter = 提交；密钥零回显零持久（一次性载荷传输面即弃）。
- 错误三分类近场（batch4 §5.5）：口令错误「密钥不正确，请重新输入。」+ 输入保留 / 密文损坏「密文数据损坏，无法解密。」+ [取消] / 版本不支持「不支持的加密版本。」/ 其他走 messageOf 中文族。

**本轮细化增量**：**零**——契约面完整；对标核验：敏感操作对话框「披露硬闸 + 任务锁 + 零草稿残留」= 业界安全 UX 收敛面（竞品无可汲取增量——Anki/RemNote 无加密面，思源/Logseq 加密面更弱）。

**token**：modal 族 + editor-input + form-hint / form-hint-error + btn-primary——全既有；零新增。**图标面**：零新增（纯文本 + 输入面）。**a11y**：autofocus + 可见 label + 错误近场 + busy 禁用态披露 + Esc 全路径。**暗色**：零改动（modal 族暗值既有）。

### 5.6 kbd 键帽族（.kbd）[本轮新案——唯一新 CSS 类族提案]

- **泛化来源**：.search-kbd 五要素（global.css L516-530 实读）——border 1px --border / 底 --surface / 字色 --text-faint / --font-mono --font-size-micro 11px / --radius-xs 6px + padding 1px --space-sm + line-height 16px + display inline 族。
- **提案形态**：.kbd = inline-block 键帽（五要素承用；padding 微调走 --space-sm 档；行内垂直对齐经 flex 容器保证——.btn-icon gap --space-xs 同谱 L587-591）。
- **适用面枚举**：ReviewView 评分提示（1/2/3 三枚键帽 + 「评分」文本，§4.3 案 B）；未来数字键提示面（若有）。**不适用面**：formatCombo 产出面（shortcuts.ts 单一来源不动——帮助面板/搜索 chip/tag-chip 承载延续，键位记号豁免类 uiux §4.9 边界不变）；功能按钮字形面（Icon 组件唯一出口）；非数字键提示（防键帽通胀）。
- **token 面**：零新增 token 零新增字面量（全消费既有七枚）；暗色零分区改动（颜色 token 暗值既有）。
- **裁决面**：案 A（零增量文本微行）/ 案 B（.kbd 族）皆合法——Phase 2 DESIGN.md 裁决；设计侧推荐案 B 限数字键面（§4.3 论证）。

### 5.7 空态卡规范 [EmptyState 承接 + 文案语气成文化（本轮增量）]

- **形态承接**（global.css L1104-1161 实读 + EmptyState.tsx 实读）：52px 容器 linear-gradient(160deg, --bg-alt, --accent-softer) + --radius-xl + glyph --icon-size-lg 24px（Icon 组件 SVG 描边——色 --text-dim：accent 配额保护 + 暗色 currentColor 一致性，DESIGN §1.4 裁定延续）+ title --font-size-body-lg 13.5px/500 --text + desc --font-size-caption 12px --text-faint + actions gap --space-md btn 族 + kb-fade-in --duration-fast --ease-out 入场（L412-414 keyframes 既有）；装饰 glyph aria-hidden 容器；loading ≠ empty 语义区分；双装饰互斥（viewer-empty 槽位 ::before 退场）。
- **文案语气规范成文化（本轮增量——双要求）**：① **具体行动**——描述用户能做的下一步（「新建一条笔记，或随机回顾已有笔记」式），零空洞打气（禁 "Welcome to" / "Get started" 填充文案——P0-3 第 7 罪 + AI 模板反模式）；② **诚实披露**——数据源边界/能力边界如实呈报（「最近回顾（现有数据源无周窗时间戳）」式），零虚构指标（P0-3 第 6 罪）。竞品互证：flomo [实证] 低压具体式 / Things [实证] 低门槛 / NN/g [实证] 诚实面。
- **onboarding 克制范式成文化（本轮增量——三通道）**：零强制教程（角色化测试亚历克斯红旗）；可发现性 = ① 命令面板搜索优先（动作 keywords 中英双列惯例 + Obsidian [实证] 搜索词扩展同哲学）② 帮助面板（? 入口 ShortcutHelpDialog + formatCombo 统一承载）③ 空态行动引导（actions 插槽）。**零第四通道**——禁 onboarding 轮播/引导遮罩/强制 tour（AI 模板味识别面 + Motion=2 纪律）。
- **三处新空态登记核验**（glyph 全既有名复用零新增）：WeeklyView「本周还没有动静」（calendar-days，§5.3）/ 闪卡零卡「还没有标记卡片」+ 有卡零到期「今天没有要复习的卡片」（check-square，§5.4）/ 标签条零标签态 = 阅读区 book-open 既有（§5.1）。

### 5.8 感知性能验收映射 [本轮增量——口径登记零代拟数字]

| 量化面 | 验收口径 | 权威/竞品映射 | 既有先例 |
|---|---|---|---|
| 万条检索 | <1s 零退化（受保护基线零弱化） | NN/g 1s 心流线 [实证] | EARS 验收线逐字 |
| 列表滚动窗随动 | 无可见空洞 + 零闪烁（key=id 复用） | 0.1s 即时感面 [实证] | batch4 §1.2 契约 |
| 长文首片 | 首屏视口内容即时呈现（余片空闲追加零跳动） | 渐进呈现面 | batch4 §1.3（VIEWER_FIRST_CHUNK_BLOCKS 调度） |
| 标签打开退化 | 标签数增长零线性退化 | Obsidian changelog 同族面 [实证] | C99 三层降载（§2.6 零感知契约） |
| >1s 操作 | 状态栏常驻指示位（快速变化小数字） | NN/g 分层技术 [实证] | 视频下载/摘要首算指示位先例 |
| >10s 操作 | n/N 进度 + 取消常驻 | NN/g 百分比 + 可中断 [实证] | BulkActionBar 先例 |

数字 = Phase 3 rig 当轮实测（batch4 §1.5 当轮实测纪律延续——设计侧仅登记口径不代拟数字）；体感轨 = rig 启发式评估（§7.4）。

---

## 6. P0 三规则合规自查结论

| 规则 | 自查结论 | 证据面 |
|---|---|---|
| **P0-1 零 emoji 功能图标** | **通过** | ① 本文正文零 emoji 字形（符号记法约定——U+ 码位表述，全文以正则自检 U+1F300-1F9FF / U+2600-26FF / U+2700-27BF / U+FE00-FE0F 零命中）；② 五组件图标全既有 30 名名单复用（x / calendar-days / check-square / book-open——§5.1-§5.4 图标面逐组件登记零新增名）；③ 空态 glyph = Icon 组件 SVG 描边 24px 独立档（--icon-size-lg；stroke 1.5 / viewBox 24 / fill none / currentColor / round cap-join——ADR-002 锁定面）；④ 竞品 emoji 引证仅限 [禁用示例] 标注（flomo 六枚 = expert-team-20 轮 U+ 码位捕获面转述，本文零字形） |
| **P0-2 零紫粉渐变主视觉** | **通过** | ① 本轮建议零新增颜色 token——无新渐变面；② --brand-gradient = teal 同族渐变（--accent-bright → --accent → --accent-strong，global.css L38 实读）为品牌标记 20×20px 小块专属面，延续零扩大（expert-team-20 §3.1 纪律）；③ 评分按钮中性零状态色（§5.4）；④ 全文零 Indigo→Pink 任意渐变组合（P0-2 红线色值零出现） |
| **P0-3 零 AI 模板味** | **通过** | ① 零空洞文案——空态文案全「具体行动 + 诚实披露」（§5.7 双要求成文化；"Welcome to" / "Lorem ipsum" / 填充修饰词零出现）；② 零 Hero 面（Product 寄存器——本应用无落地页表面）；③ 零硬编码颜色值——本文全部色面经既有 token 名引用（--surface/--bg-alt/--text-dim 等），零组件内裸 hex；④ 零虚构指标——§5.8 数字全部 = rig 当轮实测口径登记，零代拟；⑤ 零 sparkle/魔法棒类 AI 陈词图标（§5.4 图标面零新增）；⑥ 零千篇一律卡片网格——WeeklyView 计数卡 = 既有统计语汇卡片化（db-board-card 同谱）非新造通用卡 |

**八条红线快检**：字体纪律（系统栈零外部资源）通过 / Token 完整（零新增 = 既有九维完整：颜色/圆角/阴影/字号/间距/布局/动效/图标/遮罩）通过 / a11y（§5 各组件 a11y 面 + 键盘全路径零顺延 + focus-visible L382 既有 + reduced-motion L397-399 全局归零既有）通过 / 图标系统（30 名名单冻结 + Icon 唯一出口）通过 / 组件状态（五态表 batch4 各 § 已全——本轮零新态面）通过 / 对比度（零新颜色 token = 既有基线：正文明暗双底 ≈12:1 / 主色暗底 ≈8:1 / 色点 ≥3:1 口径延续）通过 / 动效（零新增——fast/base 两档 + 三 keyframes 既有）通过 / 间距（全走 --space 刻度，结构值豁免口径延续）通过。

**13 点自查摘要**（角色文件设计系统检查）：颜色全 token 引用（零裸值）/ 间距 4px 族刻度 / 字体层级既有九档 / 无 Hero 口号面 / 对标品牌七家 + 两补充全产品一致 / 按钮状态（.btn 族既有五态 + 评分钮禁用态 §5.4）/ 空态挂 EmptyState 统一形态——全数通过。

---

## 7. 5 迭代排期设计工作量提示

### 7.1 逐组件工作量面（设计侧结论：全部低成本）

| 组件/工作项 | 设计新增工作 | 实现面 | 成本评级 |
|---|---|---|---|
| TabBar 多标签 | 零（契约完整 + 3 处零成本细化） | .tab-bar 类族纯 CSS token 消费（配方 batch4 §2.2-2.3 已给全） | 低 |
| 分屏双 pane | 零（契约完整 + 1 行锚定登记） | grid 等分 + divider 1px + 窗格两态表面 | 低 |
| WeeklyView | 零（契约完整） | 计数卡 2×2 = db-board-card 配方 + 组头四 token + EmptyState | 低 |
| ReviewView | 零首版（2 处登记面可选） | 会话面三段 + btn-sm 三枚等权 + status-item + markdown-body 同栈 | 低-中（本轮最大新表面，但配方全既有） |
| NoteKeyDialog | 零（契约完整；信号源已建） | modal 族 + editor-input + 三态单组件 | 低 |
| C100 虚拟滚动/分片集成 | 零（视觉零差异契约 batch4 §1） | computeWindow/chunkBodyByBlocks 接线（ItemList ≤50 行 + rAF 节流 + slice；行高三档 CSS 实测标定义务在册） | 低（纯函数已建） |
| .kbd 键帽族（若案 B 裁决） | 一个类族（.search-kbd 五要素泛化） | 纯 CSS 零 token 零字面量 | 低 |

**结论：五组件设计侧增量成本≈零。** batch4 Phase 2 契约质量高（五组件七要素全定稿：入口/布局/视觉/交互/五态/文案/token/a11y/暗色/窄窗/图标），本轮对标核验整体通过——施工轮按 batch4 契约 + 本文 §5 增量登记面直接落地，设计不构成排期瓶颈。

### 7.2 可复用既有模式清单（低成本落地互证）

| 既有模式（实读行号） | 承接组件 |
|---|---|
| .list-view-switch 分段控件配方（L3903-3930） | TabBar 激活态 / 分屏按钮 / 周度第四段 |
| db-board-card 计数卡配方（batch4 §3.2 引证） | WeeklyView 计数卡 |
| modal-mask + modal + form-hint 族 | NoteKeyDialog 三态 |
| EmptyState 统一形态（L1104-1161） | 三处新空态 |
| .status-item 常驻指示位（StatusBar.tsx 实读） | 复习进度状态栏承载 |
| .btn-sm 中性族 | 评分三枚等权 / 退出 / 重试 |
| visibility 占位 hover 浮现（L2945-2960） | TabBar 关闭钮两态 |
| sync-dot 结构值色点 | 卡面三态色点（≤8px） |
| kb-fade-in / kb-rise-sm-in（L412-414） | 新表面入场（零新增动效 token） |
| formatCombo 单一来源（shortcuts.ts） | 全部键盘提示承载 |
| .palette-group-title 四 token（L2252-2259） | 周度组头 / 计数卡标签 / 复习表面头 |

### 7.3 设计侧排期风险点（Phase 2 须闭合面）

1. **batch4 §7.4 分歧登记未决五面**（编排者裁定需求）：D2 标签条落位（阅读区列顶 vs app-body 全宽——两案条形态/交互/视觉全同，容器宽度随裁定，适配成本近零）/ D4 ratio 拖拽（首版等分不可拖 vs 0.2-0.8 clamp 拖拽——设计侧 960px 算式异议在册：ratio 0.2 → 窗格 84px 窄窗防御面）/ D5 冲突交互（confirm 逐字 vs 单动作 + 披露词族）/ D6 palette 分屏动作（零新增 vs view.split 纳入——44 顶格预警链）/ D1 C105 落位（设计侧独立入口表面置换 vs 架构师线五段 viewMode——若裁五段：340px 列表列卡面适配算式 + 五段 960px flex-wrap 双行走查修订，设计侧适配承诺在册）。
2. **ViewModeSwitch 档数走查面**：四段（C101 后）或五段（+review）——960px 单行承载算式（batch4 §3.11：11 字 + 段 padding）按最终档数重算；五段则 list-header-bulk flex-wrap 双行防御升档走查。
3. **palette 动作计数**：44 顶格在册（batch4 §6.1 裁定面：本轮五组件 srs.review / note.encrypt / view.weekly 已计入 44；C100 零动作）——易用性方向若新增动作（如标签全关 tab.closeAll 类），先评审折叠/合并既有动作再扩（OPEN-DECISIONS 承接面纪律）。
4. **迭代映射说明**：5 迭代与五组件/C100 集成的对应关系 = PM/编排者 Phase 1 功能池定稿面——设计侧提供「逐组件设计工作量全低」（§7.1）结论供编排参考；若 5 迭代按方向切分（①五件②操作效率③感知性能④上手引导），设计侧工作量分布同样全低（增量集中在 ReviewView 会话面与 .kbd 类族）。
5. **施工轮预检义务登记**（设计侧提醒非处方）：ReviewView 局部键 1/2/3 注册表冲突预检（shortcuts 零弱化 + 键位族避让——batch4 §4.3 义务面）；ItemList 虚拟滚动接线结构断言碰撞预检（item-list-search.test.ts:27 全量 .map 断言在册——受控更新登记）；TabBar 关闭钮三态（hover/激活/聚焦）施工防遗漏。

### 7.4 S4 走查与量化轨输入（设计侧建议）

- **走查面**：明暗双底（零新增颜色 token——既有暗色分区自动适配走查；窗格两态 surface vs bg-alt 暗底分层可辨 + 三态色点暗底 ≥3:1）+ 960px/1280px 双档窄窗（标签条溢出滚动 / 双栏 210px / 四段或五段分段控件 / 评分三枚 ≈180px / 计数卡 155px 五算式面）+ rig 启发式评估（体感轨：TabBar 关闭钮可发现性 / 复习键盘提示 affordance / 空态行动引导可达性 / 分屏入口位置稳定性）。
- **量化轨**：§5.8 六面口径（万条检索 <1s / 窗随动无空洞 / 首片即时呈现 / 标签打开退化曲线 / >1s 指示位 / >10s 进度可中断）——数字 = rig 当轮实测前后对比披露（EARS「先实测后披露」逐字），操作步数/上手时间量化面归 PM 验收口径（设计侧零代拟）。

---

## 8. RoleVerdict

```
verdict: pass
blocking: []
advisory:
  - {建议项: "Phase 2 闭合 batch4 §7.4 分歧五面（D1 C105 落位 / D2 标签条落位 / D4 ratio 拖拽 / D5 冲突交互 / D6 palette 分屏动作）", 理由: "五面两可分歧在册——设计侧适配承诺均已登记——编排者不裁定将阻塞施工轮契约引用与 960px 算式定稿"}
  - {建议项: ".kbd 键帽族案 A/案 B 两案 Phase 2 裁决（设计侧推荐案 B 限数字键提示面）", 理由: "ReviewView 评分键盘提示载体——文本微行零增量 vs 键帽族 affordance 增强（Raycast 实证收敛面）；两案皆合法；键帽限数字键面防通胀"}
  - {建议项: "评分按钮 title 下一次间隔披露 = 扩展面登记（首版可零）", 理由: "Anki 业界惯例吸收——SM-2 间隔 1/6/round(prev×EF) 可算——title 面零视觉零密度配额——S4/用户反馈触发升级"}
  - {建议项: "C100 集成验收挂 §5.8 六面量化口径", 理由: "NN/g 三限映射 + Obsidian changelog 同族面互证——数字 = rig 当轮实测设计侧零代拟——体感量化双轨验收的设计侧输入已备"}
  - {建议项: "新键盘面（ReviewView 1/2/3 / TabBar Tab 序 / 分屏按钮）同步登记 shortcut 注册表与帮助面板面", 理由: "Things 3 快捷键可发现性一等公民哲学——formatCombo 单一来源承载——Phase 2 登记义务非新设计"}
  - {建议项: "施工轮三预检义务随迭代携带（ReviewView 局部键注册表冲突 / ItemList 结构断言碰撞 / TabBar 关闭钮三态）", 理由: "batch4 在册义务面 + 本文 §7.3-5 提醒——受保护基线零弱化纪律"}
  - {建议项: "Cognee 知识库检索/沉淀本轮未执行（会话内 mcp__cognee__ 工具不可用）", 理由: "按 AGENTS.md §5 纪律不阻塞主任务——建议编排侧事后补沉淀本轮结论（五主题对标收敛面 + batch4 契约核验结论 + 九源证据面）入 agent-memory"}
evidence:
  - {artifact_ref: "src/renderer/lib/tab-state.ts", line: "L1-164", 说明: "C99 纯核已建面实读——openTab 幂等唯一集/closeTab 右邻接优先回落无左侧/setSplit 0.2-0.8 clamp 缺省 0.5/paneBNoteId 零联动/shouldLoadContent 三层降载/零拖拽重排 §2.7 逐字——TabBar 与分屏设计的数据面基础"}
  - {artifact_ref: "deliverables/expert-team-20/batch4/DESIGN.md", line: "§1 L48-105 / §2 L107-221 / §3 L222-324 / §4 L325-450 / §5.4 L480-514 / §7.4 L675-697", 说明: "延期五件设计契约定稿面（C100 视觉零差异 / C99 标签条分屏 / C101 周度回顾 / C105 闪卡复习 / C106 密钥对话框）+ 分歧登记五面——本轮承接基底"}
  - {artifact_ref: "deliverables/expert-team-20/docs/decisions/ADR-008-C105-SRS载体与调度架构.md", line: "L10", 说明: "SRS 契约面——```srs 围栏载体 + cardId noteId#ordinal + 三档映射 again=q1 lapse/hard=q3/good=q5 + EF floor 1.3 cap 3.0 + interval 1/6/round(prev×EF) + srs.json 侧车——评分区设计算法边界"}
  - {artifact_ref: "src/renderer/styles/global.css", line: "L11-192(token 分区)/L38(brand-gradient)/L356+L364-365(滚动条)/L382(focus-visible)/L397-399(reduced-motion)/L412-414(keyframes)/L516-530(search-kbd)/L587-591(btn-icon)/L978-993(密度)/L1104-1161(空态分区)/L2252-2259(组头)/L2945-2960(visibility 占位)/L3900-3930(分段控件)", 说明: "本文引用全部既有 token 与样式先例——2026-12-25 实读行号核验（零新增颜色 token 结论基础）"}
  - {artifact_ref: "src/renderer/components/icon-paths-core.ts + icon-paths-objects.ts + icon-paths-media.ts + icon-paths.ts", line: "全量清点", 说明: "30 名图标名单实读（core 20 + objects 8 + media 2；Tabler MIT/Lucide ISC vendoring 三行来源注释）——五组件零新增图标名结论基础"}
  - {artifact_ref: "src/renderer/components/EmptyState.tsx + StatusBar.tsx + ShortcutHelpDialog.tsx + CommandPalette.tsx", line: "EmptyState L1-42 / StatusBar L31-77 / ShortcutHelpDialog L26-55 / CommandPalette L144-219", 说明: "空态 iconNode 单轨形态 / 状态栏常驻指示位先例（视频任务+摘要首算）/ 帮助面板 tag-chip 承载 / palette 行渲染与 EmptyState 挂接——§5 各组件承载面互证"}
  - {artifact_ref: "src/renderer/lib/virtual-list.ts + viewer-chunk.ts + src/shared/constants.ts", line: "virtual-list L1-80 / viewer-chunk L1-50 / constants L262-264", 说明: "C100 纯函数已建待接线面——computeWindow spacer 撑开技法 + chunkBodyByBlocks 块界纯函数（围栏/表原子性）+ VIRTUAL_OVERSCAN=5——感知性能设计面基础"}
  - {artifact_ref: "src/renderer/lib/note-key-dialog.ts + src/renderer/lib/shortcut-table.ts", line: "note-key-dialog L1-60 / shortcut-table L30-101", 说明: "NoteKeyDialog 信号源已建（三态 + busy 任务锁 + 层序 clipDialog→noteKeyDialog→lightbox + overlayOpen 第 21 项）+ Esc 分层单一入口与四处同步纪律——§5.5 承接基础"}
  - {artifact_ref: "竞品 WebFetch 取证（2026-12-25 九源）", line: "obsidian.md/changelog + notion.com/product + raycast.com + culturedcode.com/things + github.com/logseq/logseq + flomoapp.com + remnote.com + docs.ankiweb.net/getting-started + nngroup.com/articles/response-times-3-important-limits", 说明: "§3 七品牌 + 两补充证据面——证据三档标注（实证/通识/未实证）；thingsapp.com 主域超时改官方站取证；help.obsidian.md JS 渲染未实证已标注；Logseq README 闪卡面缺失已登记功能漂移"}
  - {artifact_ref: "deliverables/expert-team-21/docs/decisions/OPEN-DECISIONS.md", line: "L16-18", 说明: "承接项在册面——延期五件组件 UI（方向①正面承接）/ C100 集成（方向③正面承接）/ palette 44 顶格预警链——本文 §7.3 风险点对册"}
```

---

*本文档为 expert-team-21 轮设计侧唯一交接依据。现状引用均已实读源码核验（文件:行号，2026-12-25）；竞品引用区分「WebFetch 实证 / 公开通识 / 未实证标注」三档；设计侧零源码改动零样式改动零真实库触达；锁定项以 Phase 2 DESIGN.md 与 Spec 裁决为准。*