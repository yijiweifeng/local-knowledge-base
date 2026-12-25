# LocalKnowledgeBase expert-team-20 轮 · UI/UX 设计调研与策略（uiux.md）

> 生成日期：2026-12-23 ｜ 角色：颜好看（UI/UX 设计师）｜ 阶段：Phase 1 并行调研（设计侧产物）
> 迭代范围：expert-team-20 轮 20 迭代（4 批 × 5 迭代，v0.17.0 至 v0.20.0，每批打包、仅 v0.20.0 装机）
> 上游依据：工作区 `docs/开发过程记忆.md`（v0.1.0 至 v0.16.4 全版本史）+ 源码实读 `E:\workspace\商城\knowledge-base\src\renderer`（只读核实，HEAD 4d90f4d）+ 竞品官网调研（2026-12-23）
> 下游消费方：PM 新功能池（并行产出中）、架构师 Spec（图标/配色/交互锁定项）、前端实现
> 硬约束复述：零新增 npm 依赖；纯本地优先；数据格式兼容（notes/*.md 思源兼容 + .kbmeta）；MCP 双端同源；P0 三规则生效
>
> **符号记法约定**：为避免 P0-1 门禁正则误报，本文正文一律以 Unicode 码位（U+XXXX）表述符号字符，不直接打出字形；凡引用现状 UI 符号处，均标注「既有遗留」或「禁用示例」。

---

## 0. 结论速览

| 决策点 | 本文建议 | 依据摘要 |
|---|---|---|
| 图标方案（P0-1） | 锁定方案二：内联 SVG 描边图标（路径常量 vendoring，零 npm 依赖） | 现状字符图标 16 处以上命中 P0-1 扫描区；方案一需开随迭代增长的白名单；SVG 零命中、描边统一、currentColor 暗色自适应 |
| 主色 | 延续 teal 体系（浅 #0d9488 / 暗 #2dd4bf），不换色 | tokens.test 断言钉死既有 token 值不可改；技能库 color-palettes 第 14 套「生产力青绿」与现状同源 |
| Token 增补 | 只增不改：图标尺寸三档为必增项；info 色族与画布网格为条件项 | C18 先例：分区内新增 token 天然合法；颜色 token 须同步进 COLOR_TOKENS 暗色名单 |
| Esc 序列 | 新浮层一律登记实测序表（22 浮层 + 终态 3 段），单一入口 | closeTopLayer 单入口共享约定；overlayOpen 模态名单实测 18 项 |
| 布局防御 | 新功能入口默认走命令面板，topbar 零新增；头部行默认 flex-wrap | topbar 固定 52px 高 + nowrap 是窄窗竖排的下一个风险区（Bug #3/#4 同族） |
| 竞品提炼 | 7 家对标；提炼视图切换、日期轴、卡片模型、双模式入口、引用披露五类可学之长 | AppFlowy 官网 403 未实证，已按公开资料口径标注 |

---

## 1. 设计寄存器与三轴刻度

- **寄存器：Product**。桌面知识工具 UI，设计服务产品，标杆是「赢得熟悉感」：熟手用户（现有 v0.16.4 用户 + Obsidian/Notion 迁移用户）坐下来不需要在每个组件上停顿。参照系取 Linear（命令系统与密度）、Notion（视图切换与 hover affordance 克制）、Obsidian（本地优先沉浸感）。本项目无营销落地页表面，landing-patterns 库本轮不适用。
- **平台轴：web 渲染层（Electron 桌面）**。窗口可 resize（窗口尺寸记忆，0.16.0 批次 5），无移动端表面；触摸目标规范不适用，但键盘与焦点规范全量适用。
- **三轴刻度建议**：DESIGN_VARIANCE=3（可预测三栏 + 对称网格；不引入非对称布局与新栅格语言）；MOTION_INTENSITY=2（仅功能性动效；现状两档 fast 150ms / base 250ms，global.css L170-171）；VISUAL_DENSITY=6（知识工具中高密度；列表密度档已存在（0.13.0），数据库视图/日历/闪卡沿用同族密度，不另造密度语言）。
- **字体纪律（维持现状，本轮冻结）**：系统字体栈 Segoe UI / Microsoft YaHei（global.css L318），等宽 Consolas 族（L142），零外部字体资源（离线红线，EmptyState.tsx L3 注释同口径）。typography-pairings 库的中文套（第 22/23 套）都要求 Google Fonts 网络资源或打包大文件（Noto Sans SC 全量 1MB+），与「零资源红线」冲突，故不引入；层级靠既有字号阶梯（11px 至 22px 九档，L133-141）与字重差建立。
- **组件库策略**：现状为手写 CSS + token（无 UI 框架），维持。新组件一律消费既有 .btn 家族 / .card 族 / EmptyState / 模态遮罩族，禁止另起组件体系（design-commands extract 命令：一次性实现不提取、同类组件不重造）。

---

## 2. 竞品 UI/UX 对标分析（7 家）

**核验方式声明**：Obsidian（obsidian.md）、Notion（notion.com/product）、Flomo（flomoapp.com）、AFFiNE（affine.pro）、思源笔记（b3log.org/siyuan）于 2026-12-23 经 WebFetch 实证；Logseq 经 GitHub README 实证；AppFlowy 官网 403 拦截未实证，按公开产品资料口径并逐处标注。Obsidian 帮助站与 Logseq 官网为 JS 渲染、正文有限，招牌交互细节以公开通识补充并标注「通识」。

### 2.1 Obsidian（本地优先知识库 + 插件市场标杆）

- **视觉语言**（实证）：深色优先、冷静极简的官方叙事（"Sharpen your thinking"、calm/minimalism 关键词）；界面以文本为中心（笔记即纯文本 Markdown 文件）；主题（themes）是官方 customization 通道，主题仓库集中在 community.obsidian.md。
- **信息架构**（实证）：vault 文件层级 + 行内标签（#projects 式）+ 反链（界面示 "1 backlink"）；Graph View 定位为「可视化笔记关系、发现隐藏模式」的交互图；Canvas 为独立无限画布模式（brainstorm/diagram）。
- **招牌交互**：[[wikilinks]] 双向链接（实证）；插件市场入口集中化组织（实证：thousands of plugins，具名 Calendar / Kanban / Dataview / Outliner / Tasks，统一从 community 站点安装管理）；命令面板 Ctrl+P、快速切换 Ctrl+O、hover 链接预览、标签页多开（通识）；图标体系为 Lucide SVG 描边图标族（通识，业界公开事实）。
- **可学之长（映射本项目 20 迭代）**：
  1. 插件市场的「集中入口 + 搜索 + 分类 + 一键启停」组织法，可平移为本项目设置对话框的分区导航与命令面板的动作分组（现状 34 动作已分组，见 commands.ts）。
  2. 主题 CSS 变量层与本项目 token 分区同构（token 分区即唯一字面量区，global.css L11）：说明「变量集中 + 覆盖分区」路线是行业正解，暗色覆盖分区做法（L182-289）应继续坚持。
  3. Canvas 作为「文档之外的独立模式开关」而非导航树层级：若 PM 提案白板，模式入口应放头部开关位（AFFiNE 同）。
  4. Lucide 式统一描边 SVG 图标是头部产品事实标准，支撑本文 §4 方案二选型。
- **P0 红线不可学之处**：深色优先默认与本项目「纸白画布浅色优先」基调相反（本项目暗色是三态选项而非默认，App.tsx L176-193 接线不动）；运行时插件机制引入与零新增依赖、纯本地红线冲突（不学）；其官网营销的抽象视觉语言不搬进产品 UI。

### 2.2 Notion（数据库视图与块编辑标杆）

- **视觉语言**（实证有限）：白底、极简 chrome、侧栏 Home/Favorites 结构、页面套页面（Company OS 内嵌 Docs/Meetings 分区示例）、teamspace 组织；页面图标支持「Aa」文本格式图标与 emoji 两轨（实证抓到 Aa 文本图标用例）。
- **招牌交互**（通识补充，官网正文未载明）：数据库多视图切换（表格/看板/日历/画廊/时间线/列表同一数据源）；"/"  slash 命令原地唤起块菜单；块拖拽手柄与 hover 浮现的 "+" 插入按钮（affordance 渐进披露）；emoji 页面图标与封面文化。
- **可学之长**：
  1. 数据库视图切换器形态：同一数据源多视图 + 分段控件切换 + 视图状态记忆，是 PM「数据库视图」提案的直接参照（落位原则见 §5.3）。
  2. hover affordance 渐进披露：动作按钮常态隐藏、悬停/键盘高亮才浮现，本项目搜索历史单项删除已用同手法（global.css L2911-2916，visibility 占位零布局抖动），数据库视图行操作应沿用。
  3. 视图分组头的弱化排版：本项目已有同族先例（.palette-group-title / .pin-section-title：11px micro 字号 + 600 字重 + text-faint + 0.08em 字距，global.css L2305-2310），新视图直接复用，不新造组头样式。
- **P0 红线不可学之处**：emoji 页面图标/封面 emoji 文化（P0-1 禁用示例：Notion 官方以 emoji 作页面功能图标，本项目不得跟随；页面标识走 §4 图标方案）；云端协作的视觉权重与插画营销风；其低信息密度节奏（本项目是中高密度效率工具，VISUAL_DENSITY=6）。

### 2.3 Flomo（卡片流 + 日期轴 + 零摩擦捕获标杆）

- **视觉语言**（实证）：以「卡片」为最小单元组织知识流（"start with one card" 到连续 knowledge stream）；对话式记录感（像微信聊天一样输入）；轻量、无排版负担。
- **信息架构**（实证）：标签 + 搜索为主组织轴（刻意弱化文件夹层级）；「相关笔记」互连；多维统计（最多 8 项指标）；每日回顾/随机回顾入口。
- **招牌交互**（实证）：零摩擦捕获（no formatting, no typesetting, no categorization）；全平台多端输入（微信/App/网页/扩展/拍照扫描）；卡片时间线流。
- **可学之长**：
  1. 日期轴 + 卡片流：本项目每日笔记（mod+D，C41）与随机回顾已有雏形，「日历视图」提案应做成既有每日笔记的扩展面（时间轴聚合），而非另起一套日记系统。
  2. 零摩擦捕获节奏：快速收集浮层（Ctrl+J，C44）已落位，学其「Enter 即录、输入保留失败不丢」（store.ts L1107-1118 捕获分支语义即此纪律）。
  3. 记录统计可视化：存储体检已有，可扩展「记录统计」小面板（纯前端聚合，零新数据）。
- **P0 红线不可学之处**：其官网以 emoji 作功能标记（实证抓到：U+1F4A1 灯泡、U+1F973 派对脸、U+1F389 礼花、U+1FA84 魔杖、U+1F5C2 文件柜、U+1F4CA 柱状图，均为 [禁用示例]，P0-1 扫描区 U+1F300-1F9FF 全命中）；社交信息流式无限滚动与本地工具「可控、有限列表」定位冲突；依赖微信平台的入口设计不适用纯本地产品。

### 2.4 AFFiNE（文档/画布双模式标杆）

- **视觉语言**（实证）："Write, Draw, Plan, All at Once" 混合平台叙事；本地优先、隐私优先定位明示；开源（GitHub 70K+ stars，编辑器 MIT）。
- **信息架构**（实证）：workspace 至 page/database 层级；模板中心分类丰富（Digital Planner / Storyboard / Cornell Notes / One Pager / Checklist / Vision Board / Itinerary）；看板数据库视图；Team 工作区。
- **招牌交互**（实证）：doc 模式（块编辑）与 edgeless 模式（无限画布）双向切换开关；frame 框选转幻灯片；AI 能力编排（起草/摘要/思维导图/库内问答/大纲转幻灯片）；实时协作。
- **可学之长**：
  1. 双模式「单点开关」组织：模式切换放头部/视图开关位，不藏进导航树，若做白板学此落位。
  2. 模板中心的分类组织法：本项目 TemplateDialog 已有自定义模板列表（TemplateDialog.tsx），若模板扩容可学其分类分组 + 搜索过滤双通道。
  3. AI 问答以侧边面板形态嵌入工作流（不中断主编辑区），对应本项目「AI 问答面板」提案的形态基准（§5.3）。
- **P0 红线不可学之处**：全局无限画布的性能与复杂度成本（Electron 低配机 + 本地优先轻量定位冲突；若做白板限「单笔记内嵌」级，见 §8 D9）；实时协作功能（纯本地产品边界，MCP 双端同源已覆盖协作诉求）；其品牌紫系视觉（P0-2 邻接红线：紫家族主视觉禁入）。

### 2.5 Logseq（大纲流 + 闪卡 + 日志标杆）

- **视觉语言**（README 实证）：privacy-first 开源（AGPL-3.0，约 46k stars）；主题与插件体系；Tailwind 技术栈；DB 版 SQLite 本地存储。
- **信息架构**（README 实证 + 通识）：outliner 块级组织（大纲条目为最小单元）；journals 每日日志为首页重心；knowledge graph；Markdown + Org-mode 双格式；PDF 标注为核心能力。
- **招牌交互**（通识补充）：slash 命令；右侧参考/属性侧栏；卡片式闪卡与间隔重复（SRS）；块引用与块嵌入。
- **可学之长**：
  1. 闪卡模型：「笔记内容生成卡片 + SRS 排程复习」是 PM 闪卡提案的形态基准；复习会话天然适配本项目「终态卡单面纪律」（0.16.0 C73-C82 收官口径）：一次一卡、翻面即终态、进度走状态栏披露。
  2. 日志流重心：每日笔记（C41）+ 待办聚合 + 随机回顾可组合成「今天」视图，学其 journal 作为默认落点的思路（现有三栏默认落阅读区，「今天」视图作为列表列新视图模式挂入，不破坏三栏）。
  3. PDF 标注：媒体类型已有图文/链接/视频/音乐四类，PDF 是自然扩展位（阅读区 markdown-body 渲染基座可复用）。
- **P0 红线不可学之处**：outliner 强缩进块模型与本项目数据格式红线直接冲突（notes/*.md 须保持思源兼容纯 Markdown，块缩进/属性语法会破坏导出兼容性，硬约束不可学）；DB 版迁移风险（数据格式兼容是硬约束）；graph 实时渲染在低配机的性能负担（若做关系图限静态只读 + 按需渲染）。

### 2.6 思源笔记（本项目数据格式兼容对象，数据库/小组件标杆）

- **视觉语言与定位**（实证，首页为 JS 渲染仅获定位文案）：开源、本地优先、隐私优先的个人知识管理；「本地永久免费、无需注册、离线可用」；「你的笔记保存在本机、随时可以导出笔记和附件」；社区集市 + 思源宣言。
- **招牌交互**（通识补充）：块级编辑器与块引用；属性视图（表格化管理块，类数据库）；闪卡 SRS；widget 小组件系统（笔记内嵌查询/代码/HTML 块）；SQL 查询；双向链接与嵌入；主题集市。
- **可学之长**：
  1. 属性视图/数据库是「数据库视图」提案的最直接参照，但本项目已与其双向同步（0.6.0）且数据格式兼容，学其「视图化组织」理念而非其重配置形态：做零配置视图（从既有标签/类型/时间自动生成），不做列定义数据库（§5.3）。
  2. widget「笔记内嵌视图」模式：待办聚合、反链、日历可作为内嵌块进笔记正文的候选形态（限纯前端组件，不引入运行时脚本）。
  3. 闪卡与本项目兼容（卡片数据落 .kbmeta 侧车，不污染 md 正文）。
- **P0 红线不可学之处**：属性视图的列/行高配置成本（重 power-user 形态，与零摩擦定位冲突）；widget 运行时脚本执行（零新增依赖与纯本地安全口径）；集市体系引入（范围控制）。

### 2.7 AppFlowy（开源 Notion 替代，未实证）

- **核验状态**：官网 appflowy.com 返回 403（2026-12-23 两次尝试），本节全部按公开产品资料口径，标注 [未实证]。
- **产品定位** [未实证]：开源 Notion 替代；本地优先 + 可选自建同步；离线可用。
- **招牌交互** [未实证]：文档视图 grid/board/calendar/list 多视图；AI answers（问答）；模板库；暗色模式。
- **可学之长**：
  1. 同数据源视图切换器 + 视图状态持久化（与 Notion 条目互证，两独立来源同形态即行业收敛点）。
  2. AI 答案的「来源引用」展示形态：答案卡附来源笔记链接、点击定位，与本项目文案纪律「引用披露」同构（0.14.0 删除引用披露、0.16.0 搜索截断披露同族口径）。
- **P0 红线不可学之处**：云账号/注册体系（纯本地无注册，思源口径互证）；重渲染栈（其 Flutter 栈与本项目 React 栈无关，仅借鉴交互不借鉴实现）；自建服务器复杂度（MCP 双端同源已覆盖外部接入）。

### 2.8 横向对照总表

| 产品 | 视觉语言 | IA 核心 | 招牌交互 | 可学之长（映射本轮） | P0 红线不可学 |
|---|---|---|---|---|---|
| Obsidian | 深色优先冷静极简 | vault + 标签 + 反链 | 命令面板/快速切换/插件市场/Canvas | 插件市场集中入口组织；主题变量层；模式开关落位；Lucide 描边图标 | 深色默认；插件运行时；紫系营销视觉 |
| Notion | 白底极简 chrome | 侧栏 + 页面嵌套 + teamspace | 数据库多视图/slash 菜单/hover affordance | 视图切换器；渐进披露；分组头弱化排版 | emoji 图标文化；低密度节奏；云协作视觉权重 |
| Flomo | 卡片流对话感 | 标签 + 搜索 + 日期轴 | 零摩擦捕获/多端输入/随机回顾 | 日期轴卡片流；Enter 即录节奏；记录统计 | emoji 功能标记（禁用示例）；无限流；微信依赖 |
| AFFiNE | 混合平台叙事 | workspace/page/db | doc 与 edgeless 双模式切换 | 双模式单点开关；模板分类组织；AI 侧栏形态 | 全局画布成本；协作；紫系品牌色 |
| Logseq | 开源工具质朴 | journals + outliner + graph | 闪卡 SRS/slash/块引用/PDF 标注 | 闪卡模型；日志流重心；PDF 扩展位 | outliner 缩进模型（破坏 md 兼容）；DB 迁移；graph 性能 |
| 思源笔记 | 本地工具（JS 渲染未深证） | 块 + 属性视图 + 双链 | 属性视图/widget/SQL/闪卡 | 零配置视图理念；笔记内嵌 widget；闪卡 | 重配置形态；运行时脚本；集市体系 |
| AppFlowy [未实证] | Notion 式 | workspace/space | grid/board/calendar 视图/AI answers | 视图切换持久化；AI 来源引用披露 | 云账号体系；重栈；自建服务器 |

---

## 3. 对标品牌与配色基调策略

### 3.1 主色延续性判断：teal 体系不动

三条独立论据：

1. **测试保护**：tokens.test.ts 断言②「既有 token 值保留不改」直接钉死 `--accent: #0d9488`、`--accent-strong: #0f766e`（tokens.test.ts L162-171）。换主色 = 改受保护基线，违反「只增不改」纪律。
2. **行业佐证**：技能库 color-palettes 第 14 套「生产力青绿」（Primary #0D9488，适用「生产力工具、笔记、任务管理」，设计意图「Teal 让人专注」）与现状主色精确同源（color-palettes.md 第 14 套）。行业库与项目选型互证，无换色必要。
3. **双主题已完整**：浅色 #0d9488 / 暗色 #2dd4bf 同族提亮（global.css L29-30、L207-208），暗底对比约 8:1（L206 注释口径），三态主题接线完整（App.tsx L176-193）。

**品牌识别点纪律**：`--brand-gradient` 为同族 teal 渐变（accent-bright 至 accent 至 accent-strong，global.css L38），合规（非紫粉，P0-2 无涉），但现仅用于 20×20px 品牌标记小块（L443-450）。20 迭代新功能不得扩大渐变使用面：渐变是品牌标记专属，其余表面一律纯色 + token。

### 3.2 信息密度与层次手法（竞品提炼，全部落在既有 token 上）

- **密度分档沿用**：列表密度档（0.13.0）已建立紧凑/标准两档口径；数据库视图、日历格、闪卡列表沿用同一密度语汇（行高与内边距走 --space-* 刻度，禁一次性字面量，tokens.test 断言④ L193-204 保护）。
- **分组头弱化排版**：复用 micro 字号 + 600 字重 + text-faint + 0.08em 字距的组头先例（global.css L2305-2310），数据库视图分组/日历月头/闪卡组头同族。
- **表面分层三级已够**：bg（画布）/ surface（卡片）/ bg-alt、bg-hover（次级与悬停，L16-19）+ 发丝边框（border/border-strong，L20-21）。暗色以亮度递进表达层级（L193-199），不新增阴影层级。竞品中 Flomo 卡片流、Notion 白卡都是这三层的变体，无第四层需求。
- **强调色配额**：每屏 accent 可见使用 ≤2 处（技能库色彩精规 + content-platform 行业规范双口径）。新功能落位自查：列表列选中态 1 处 + 头部主操作 1 处为上限；AI 面板/日历等新区块内不再叠加 accent 大面积使用。

### 3.3 Token 级增补建议（只增不改；按必要性分级）

增补程序沿用 C18 先例（global.css L173-175 注释口径）：token 分区内新增天然合法、不强制列入必备名单；**颜色类 token 必须同步登记 COLOR_TOKENS 名单并在暗色分区对应调校**（tokens.test.ts L77-112 惯例，防漏调校）。

| 级别 | Token | 建议值 | 角色与触发条件 | 暗色适配 |
|---|---|---|---|---|
| 必增（图标方案二前置） | `--icon-size-sm` | 16px | 行内图标档（列表行标、文内控件） | 结构类，无需暗色覆盖（尺寸与主题无关，--motion-* 同族先例） |
| 必增 | `--icon-size-md` | 20px | 按钮内图标档（阅读区动作行、工具条） | 同上 |
| 必增 | `--icon-size-lg` | 24px | 独立图标档（空态 52px 容器内 glyph、大按钮） | 同上 |
| 条件项（默认不加） | `--info` / `--info-soft` / `--info-fg` | 浅 #0b6bcb（与既有 --badge-link-fg 同源）/ rgba 同值 10% / 暗 #7cc0f7（与 --badge-link-fg 暗值同源） | 仅当 AI 引用链接、日历「今天」标记、SRS 状态需要「非主色、非既有语义色」的第三信息色时增补；若复用可达（如内链用 accent-strong 下划线先例）则不增 | 增补即入 COLOR_TOKENS + 暗色分区（上列暗值即对应校基准） |
| 条件项（仅白板被选时） | `--canvas-dot` / `--canvas-grid-size` | rgba 点阵色（暗色另值）/ 24px 级网格 | 仅「单笔记内嵌画布」形态被 Spec 锁定后增补；全局画布不推荐（§8 D9） | 入 COLOR_TOKENS（dot 色）；grid-size 结构类豁免 |

**明确不增**：动效 token（fast/base 两档覆盖 150-250ms 全场景，新面板入场复用 kb-rise-sm-in 先例，global.css L2349-2350）；z-index（层级数不进 token 体系，tokens.test 断言⑥ L234-236 已钉）；间距/圆角/阴影（既有刻度足够，禁过度 token 化）。

### 3.4 新功能区色彩使用纪律（AI 面板特别条款）

- AI 问答面板**不得引入新主色或紫青系 AI 配色**（ui-styles-library 第 21 套 AI-Native UI 的行业判断已警示「所有产品都长得像 ChatGPT」同质化；P0-2 邻接）。流式输出光标、生成中指示用 accent 族；来源引用链接用 accent-strong 下划线（内链先例）或条件项 --info；引用卡底色用 accent-softer / bg-alt 既有层。
- 状态语义色只走既有族：成功 --ok、警示 --warn、危险 --danger、高亮 --mark/--mark-text；SRS「已掌握/即将到期/逾期」三态直接映射 --ok/--warn/--danger，不新造色。
- 暗色走查口径沿用：新增任何颜色 token 后，明暗双底对比度走查（UNCLEAR-8/UNCLEAR-11 先例：正文 ≥4.5:1、色点类 ≥3:1）。

---

## 4. 图标策略方案（P0-1 落地 · 重点）

### 4.1 现状盘点：既有 UI 实际使用的符号字符（源码实读）

盘点方法：对 src/renderer 全量 .tsx/.ts/.css（除 __tests__）做码位扫描（范围覆盖 U+2190-21FF 箭头、U+2300-23FF  misc technical、U+2500-25FF 几何、U+2600-27BF  dingbats 与补充箭头、U+FE00-FE0F 变体选择符、U+1F300-1F9FF emoji），逐命中行人工核验「真实 UI / 注释」属性。结果分四类：

**A 类：真实 UI 字符图标（渲染在界面上）**

| 字符（码位） | 用途 | 位置（文件:行号） | P0-1 扫描区归属 |
|---|---|---|---|
| U+2630 三横线形 | 「大纲」按钮 | ViewerEditor.tsx:434 | U+2600-26FF 命中 |
| U+1F517 链环形 emoji | 「链接」按钮 | ViewerEditor.tsx:444 | U+1F300-1F9FF 命中 [禁用示例] |
| U+27F2 逆时针箭头形 | 「历史」按钮 | ViewerEditor.tsx:453 | 补充箭头区（任务正则省略号尾部风险） |
| U+25CE 双圆形 | 「命中」按钮 | ViewerEditor.tsx:463 | 几何图形区（同上风险） |
| U+1F4BE 软盘形 emoji | 「快照」按钮 | ViewerEditor.tsx:468 | U+1F300-1F9FF 命中 [禁用示例] |
| U+26F6 方括号角形 | 「焦点」按钮 | ViewerEditor.tsx:476 | U+2600-26FF 命中 |
| U+21D7 右上双箭头形 | 「导出」按钮 | ViewerEditor.tsx:478 | 箭头区（风险同上） |
| U+2605 五角星形 | 「置顶」按钮 + 列表置顶行标 | ViewerEditor.tsx:523；ItemList.tsx:323 | U+2600-26FF 命中 |
| U+2611 / U+2610 勾框/空框形 | 待办完成/未完成行标 | ItemList.tsx:429 | U+2600-26FF 命中 |
| U+1F50D 放大镜形 emoji | 空态图标：命令面板无匹配、列表搜索无结果 | CommandPalette.tsx:204；ItemList.tsx:472 | U+1F300-1F9FF 命中 [禁用示例] |
| U+1F9F9 扫帚形 emoji | 空态图标：过滤无结果 | ItemList.tsx:65 | 同上 [禁用示例] |
| U+1F5D1 垃圾桶形 emoji | 空态图标：回收站空 | ItemList.tsx:364 | 同上 [禁用示例] |
| U+1F4CB 剪贴板形 emoji | 空态图标：待办空、模板空 | ItemList.tsx:413；TemplateDialog.tsx:110 | 同上 [禁用示例] |
| U+1F5D2 笔记形 emoji | 空态图标：知识库空 | ItemList.tsx:559 | 同上 [禁用示例] |
| U+1F4D6 书本形 emoji | 空态图标：阅读区未选择 | ViewerEditor.tsx:332 | 同上 [禁用示例] |
| U+1F3F7 标签形 emoji | 空态图标：侧栏/过滤面板暂无标签 | Sidebar.tsx:130；FilterPanel.tsx:78 | 同上 [禁用示例] |
| U+27F2 逆时针箭头形 | 空态图标：历史面板暂无快照 | HistoryPanel.tsx:135 | 风险同上 |
| U+23EA / U+23E9 双左/双右箭头形 | 媒体「快退/快进 10 秒」按钮 | MediaPlayer.tsx:223、233 | U+2300-23FF 区（风险同上） |
| U+2715 叉形 | 搜索历史单项删除、命中预览关闭、文内搜索关闭 | SearchBar.tsx:278；HitPreviewPanel.tsx:31；ViewerFindBar.tsx:99 | U+2700-27BF 命中 |
| U+25BE 下小三角形 | 「过滤」下拉按钮、大纲折叠态 | SearchBar.tsx:294；OutlinePanel.tsx:97 | 几何区（风险同上） |
| U+25B8 右小三角形 | 命中预览项前缀 | HitPreviewPanel.tsx:42 | 几何区（风险同上） |
| U+2023 右三角弹头形 | 大纲折叠态另一形态 | OutlinePanel.tsx:97 | 广义符号区 |
| U+2191 / U+2193 上/下箭头形 | 文内搜索「上一个/下一个」按钮（与 U+2715 同族 trio） | ViewerFindBar.tsx:5 注释、99 | 箭头区（风险同上） |
| U+26A0 警告三角形 | 导入对话框「目录在库内」错误提示前缀 | ImportDialog.tsx:215 | U+2600-26FF 命中 |

**B 类：键盘键位记号（平台文案，非功能图标）**

| 字符（码位） | 用途 | 位置 |
|---|---|---|
| U+2318 / U+2325 / U+21E7 | mac 平台 Command/Option/Shift 键记号 | shortcuts.ts:123-125（formatCombo 单一来源）；SearchBar.tsx:23 注释 |
| Ctrl / Alt / Shift / Esc / ? 文本 | Win 平台键位文本（同函数产出） | shortcuts.ts:119-130 |

**C 类：注释与文档字符串（不渲染，非 UI）**：U+2192 右箭头在全部源码文件中大量出现于文件头流程注释（如 BackupDialog.tsx:5-9、UnsavedChangesDialog.tsx:8-19、shortcut-table.ts 多处）；U+2194（daily-note.ts:4 注释）；U+2502 竖线（BulkActionBar.tsx:4-5 注释描述分隔符）。此类字符不进 UI，但会被「全文扫描」型门禁误报，处置见 §8 D3。

**D 类：变体选择符 U+FE00-FE0F**：扫描零命中（无 emoji 修饰符残留）。

### 4.2 现状纪律来源与 P0-1 的矛盾

现状字符图标并非散乱用字，而是一条自觉纪律：「Unicode 零资源红线」（EmptyState.tsx:3 注释：字符图标先例族；global.css 多处注释「字符图标零资源」L2297/L2392/L2420/L2438/L2589/L3345）。动机是零外部资源（不引图标字体、不引图标库文件），与离线红线一致，这个动机本身与本轮「零新增 npm 依赖」兼容。

矛盾在于：P0-1 门禁正则（U+1F300-1F9FF、U+2600-26FF、U+2700-27BF、U+FE00-FE0F 及省略号尾部扩展区）扫描的是**代码中的字符本身**。按 §4.1 盘点，现状真实 UI 字符中：9 个 emoji 级（U+1F517/1F4BE/1F50D/1F9F9/1F5D1/1F4CB/1F5D2/1F4D6/1F3F7）+ 6 个 dingbats 级（U+2630/2605/2611/2610/26F6/26A0）+ 1 个 U+2715 直接命中主正则区；另有 U+27F2/21D7/23EA/23E9/25BE/25B8/2023/25CE/2191/2193 落在省略号尾部的常见扩展区。即：**现状 UI 在 P0-1 门禁下不是「个别遗留」，而是全量命中**。这不是可以标注「既有遗留」了事的量级（任务口径允许引用现状时标注遗留/禁用示例，但门禁扫代码时每个命中都算数）。

### 4.3 方案一：延续符号纪律（建语义映射表 + 禁用 emoji + 尺寸规范）

- **内容**：把 §4.1 A 类字符收编为「受控符号表」：每字符绑定唯一语义（如 U+2605 专管置顶）、禁新增未登记字符、禁引入新 emoji、统一 font-size 档位（16/20/24px 三档经 CSS 类控制）、注释类 U+2192 改写为 ASCII 以过门禁。
- **优点**：迁移成本近零（现状已如此）；字符可复制可搜索；零资源红线彻底延续。
- **致命缺陷**：
  1. 门禁冲突不可调和：P0-1 明文「图标必须统一描边、可矢量缩放、语义明确」，字符字形结构性不满足「统一描边」（glyph 由系统字体决定，非项目控制）；要过门禁只能开「既有遗留白名单」，白名单随迭代增长且每枚新图标都要走登记，纪律成本递增。
  2. 跨平台渲染不可控：Windows 上 U+23EA/23E9/1F517/1F4BE 等经 Segoe UI Emoji 渲染为**彩色** glyph，不随 currentColor、不随暗色主题（暗色下彩色 emoji 与 teal 体系打架）；U+2630/2605/2715 走 Segoe UI Symbol 单色但字重、基线、字宽随字体版本漂移，16px 行内档对齐不可控。
  3. 尺寸与命中区精控困难：字符盒模型受字体度量影响，无法保证 16/20/24 三档像素级一致。
  4. 语义歧义残留：U+27F2（历史）与 U+21D7（导出）在部分字体渲染近似；U+25BE/25B8/2023 三形混用表折叠态与下拉态，语义映射表能管住新增、管不住字体渲染差异。

### 4.4 方案二：内联 SVG 描边图标（零依赖）

- **内容**：新建 `Icon` React 组件（建议 src/renderer/components/Icon.tsx），图标以 **path 数据常量表**内置（icon-name 至 SVG path 映射），组件按 name + size 档渲染 `<svg viewBox="0 0 24 24" width={尺寸} height={尺寸} fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">`。路径来源二选一（§8 D2）：手写基础几何（20 余枚常用形完全可手绘）或从 MIT 许可开源图标集（Lucide/Tabler 等）提取 path 常量 vendoring 进代码并保留许可 attribution 注释。**关键口径：path 常量是代码级 vendoring，不是 npm 包依赖，零新增依赖红线不破**（对标：项目已 vendoring rehype 插件用法于 lib/，同性质）。
- **优点**：
  1. P0-1 门禁零命中（代码中无字符图标，只剩 U+ 码位记法于注释与本文档）。
  2. 描边统一（stroke-width 1.5 + round cap/join 一套参数全项目一致）、矢量缩放无损、三档尺寸像素级可控。
  3. currentColor 自动适配：图标色随父级 text/accent token 流动，暗色主题零额外工作（对比 emoji 彩色渲染不随主题，这是决定性优势）。
  4. 激活态语义色直接复用既有按钮态类（btn-outline-active/btn-panel-active/btn-focus-active/btn-pin-active 族，global.css L2297-2302/L2420-2425/L2438-2443/L2589-2594），图标随 color 变化，零新 CSS。
  5. a11y 内建：装饰性图标 aria-hidden="true"（ItemList.tsx:429 todo-check 先例），语义按钮 title + aria-label（SearchBar.tsx:269-279 先例）。
- **成本**：首套图标绘制/提取约 20-24 枚（§4.7 映射表）+ Icon 组件与常量表一个文件 + 32 处调用点替换（§4.8）+ 空态 52px 容器内 glyph 换 24px 档（L1096-1100 容器不动）。

### 4.5 论证与建议：锁定方案二

五理由排序：

1. **门禁可过性**（决定性）：方案一在 P0-1 正则下全量命中现状代码，白名单方案等于把红线改成开区间；方案二从根上零命中，且 20 迭代新增图标天然合规。
2. **P0-1 三条硬要求逐条对照**：统一描边（字符做不到，SVG 参数化做到）；可矢量缩放（两者皆可，但字符受字体 hinting 影响小尺寸失真）；语义明确（映射表 + 单一 Icon 出口比字符散用更强）。
3. **暗色一致性**：currentColor 一处解决；emoji 彩色渲染在暗色主题下不可控（§4.3 缺陷 2）。
4. **零依赖红线兼容**：path 常量 vendoring 不引包；反而消灭了「将来想引图标库」的依赖诱惑（有统一出口后无外部库必要）。
5. **迁移成本可控且不阻塞**：32 处纯视图层替换、零行为变更（0.16.4「执行层零行为变更」纪律同构），可拆两批随迭代搭载（§4.8），新功能自第一天即用 SVG，存量按触达迁移。

**建议锁定项（供 Spec）**：方案二；描边 1.5、viewBox 24、三档 16/20/24px（--icon-size-sm/md/lg）；stroke/fill 规范 fill="none" + stroke="currentColor"；命名 kebab-case 语义名；每枚图标附带 name/语义/来源三行注释。

### 4.6 图标规范草案（Spec 锁定基准）

- **尺寸档**：16px 行内（列表行标 U+2605 置顶星位、待办框位、文内控件）；20px 按钮内（阅读区动作行「图标 + 文字」按钮、工具条）；24px 独立（空态 52px 容器内 glyph、独立图标按钮）。
- **描边**：stroke-width 1.5（24 viewBox 基准，三档同比缩放不另设参数）；linecap/linejoin round。
- **颜色**：一律 currentColor；禁止图标内写死色值（P0-3）；激活态走既有按钮态类。
- **a11y**：装饰图标 aria-hidden="true"；纯图标按钮 title + aria-label 双全（现状 SearchBar.tsx:269-279 用 span role="button" 避免嵌套 button 的无效 HTML 手法保留）。
- **对齐**：图标与文字按钮内 gap 走 --space-xs（4px）档；行内图标 vertical-align 经 flex 容器保证（现状 .list-item-title 已 flex，ItemList.tsx:321）。
- **出口唯一**：全部图标经 Icon 组件，禁止组件内联裸 `<svg>`（extract 命令「同类组件不重造」口径）。

### 4.7 语义映射表与迁移批次

| 现状字符（码位） | 目标图标名（kebab-case） | 语义 | 迁移批次 |
|---|---|---|---|
| U+2630（大纲按钮） | menu-list | 目录/大纲 | 批 1 |
| U+1F517（链接按钮）[禁用示例] | link | 双链/链接 | 批 1 |
| U+27F2（历史按钮/空态） | history | 版本历史/回退 | 批 1 |
| U+25CE（命中按钮） | crosshair | 命中定位 | 批 1 |
| U+1F4BE（快照按钮）[禁用示例] | archive | 版本快照 | 批 1 |
| U+26F6（焦点按钮） | expand | 焦点/沉浸模式 | 批 1 |
| U+21D7（导出按钮） | arrow-up-right | 导出 | 批 1 |
| U+2605（置顶按钮 + 行标） | star | 置顶 | 批 1 |
| U+1F50D（空态 ×2）[禁用示例] | search | 搜索/无匹配 | 批 1 |
| U+1F9F9（过滤空态）[禁用示例] | filter-off | 无过滤结果 | 批 1 |
| U+1F5D1（回收站空态）[禁用示例] | trash | 回收站 | 批 1 |
| U+1F4CB（待办/模板空态）[禁用示例] | clipboard-list | 待办/模板 | 批 1 |
| U+1F5D2（库空态）[禁用示例] | file-text | 空知识库 | 批 1 |
| U+1F4D6（阅读区空态）[禁用示例] | book-open | 阅读区 | 批 1 |
| U+1F3F7（标签空态 ×2）[禁用示例] | tag | 标签 | 批 1 |
| U+2611 / U+2610（待办框） | check-square / square | 待办完成态 | 批 2 |
| U+2715（关闭 ×3 处） | x | 关闭/单删 | 批 2 |
| U+25BE（下拉/折叠） | chevron-down | 展开/下拉 | 批 2 |
| U+25B8 / U+2023（折叠态） | chevron-right / caret-right | 折叠 | 批 2 |
| U+23EA / U+23E9（快退/快进） | rewind / fast-forward（配 10s 文本） | 媒体跳转 | 批 2 |
| U+2191 / U+2193（文内搜索按钮） | chevron-up / chevron-down | 上一个/下一个 | 批 2 |
| U+26A0（导入警示） | alert-triangle | 警示 | 批 2 |

批 1 理由：视觉曝光最大面（阅读区动作行 8 枚 + 空态 11 处），且 P0-1 主正则命中的 9 枚 emoji 全部集中于此两域，先行清零收益最大。批 2 理由：长尾控件（折叠/关闭/媒体/警示），随各自信任迭代触达搭载，不单独排期。

### 4.8 迁移成本估算

- **调用点实测**：A 类合计 32 处（阅读区动作行 8、列表置顶行标 1、待办框 1、空态 11、媒体 2、搜索栏 2、命中预览 2、大纲 1、文内搜索栏 3（上一个/下一个/关闭）、导入警示 1；置顶按钮已计入动作行 8 内）。字符种类约 20 枚。
- **工作项**：① Icon 组件 + 路径常量表（约 1 个迭代内的纯前端工作，20-24 枚）；② token 分区增 --icon-size-sm/md/lg 三枚（§3.3）；③ EmptyState icon prop 兼容：现签名为 `icon: string`（EmptyState.tsx:14），建议增 `iconNode?: ReactNode` 或改型为 `ReactNode`，11 处调用点随批 1 切换，旧 string 通道弃用（一个 minor 内完成，不留双轨长期并存）；④ 逐点替换（纯渲染层，零行为变更，零 IPC 零落盘触碰）；⑤ 回归保护：既有测试全量 + 源码级结构断言惯例（项目已有 tokens.test/ipc-contract.test 先例，可加「UI 字符串零 P0-1 命中」断言，见 D3）。
- **风险**：低。唯一敏感点是空态图标容器（52px 渐变底，global.css L1096-1100）内 glyph 尺寸变化引发的视觉走查，建议 S4 明暗双底截图对照（rig 惯例）。

### 4.9 键盘键位记号豁免类（B 类处置）

U+2318/U+2325/U+21E7 与 Ctrl/Alt/Shift/Esc 文本是**键位记号**（keyboard notation），不是功能图标：业界通行以文本键帽呈现（Notion/Raycast/Linear 同），且本项目已有单一来源 formatCombo（shortcuts.ts:119-130，帮助面板与搜索 chip 共用）。建议 Spec 明文豁免此类：豁免类定义「出现在键位文案语境的 U+2318/2325/21E7/2191/2193 字符，仅经 formatCombo 或键帽组件产出」；注意 U+2191/2193 在文内搜索中作**功能按钮**使用时不属豁免（§4.7 已列 SVG 化），仅当作文本提示（如「U+2191 U+2193 导航」说明文字）时豁免。此边界须写进 D3 门禁规则，防「键位提示文案」与「功能按钮」混判。

### 4.10 新功能首期图标预算（20 迭代分摊）

按 PM 可能提案的功能类型预估新增图标（不含 §4.7 迁移的 20 枚）：AI 问答面板约 4 枚（message-square、quote、corner-down-right、refresh-cw）；数据库视图约 5 枚（table、kanban 形、calendar、gallery、sort）；闪卡约 3 枚（layers、rotate-cw、check）；日历约 2 枚（calendar-days、月导航复用 chevron 对）；白板（若选）约 3 枚（pen、frame、hand）；通用约 2 枚（plus、more-horizontal 溢出菜单）。合计约 19-22 枚，分摊 4 批后每批约 5 枚，Icon 常量表增量维护。**AI 类图标特别条款**：不用 sparkle/星星魔法棒类 AI 陈词图标（AI 模板味识别点），用对话/引用语义形。

---

## 5. 新功能交互模式建议

### 5.1 必须融合的既有纪律清单（新功能的接入义务）

每项新功能落位前逐条自查（出处均为实读源码）：

1. **命令面板动作目录**：34 动作（commands.ts 实测 id 计数），命名 domain.verb 惯例（note.capture、adv.filter.toggle、view.randomReview），keywords 中英双列，when 谓词守卫（note.exportHtml 先例 commands.ts:380-383），双入口原则（阅读区按钮与面板动作同动作，OQ9 裁定，commands.ts:18-20 注释）。
2. **Esc 层序登记**：新浮层进 closeTopLayer 序表（§5.2），组件不得自建 window 级 Esc 监听（共享约定，shortcut-table.ts:43、App.tsx:197）。
3. **浮层 z-index 阶梯登记**：既有阶梯 5（批量栏）/ 40（悬浮预览）/ 44-45（面板族：大纲 45、色板 44、同步面板 60、遮罩与模态 100、对话框内色板 101/102）（global.css L2026/L2460/L800-806/L1891/L1533/L782-786；阶梯登记惯例见 OutlinePanel.tsx:1-9 注释）。新层入梯必须注释登记。
4. **状态栏披露口径**：一次性结果经 run() 包装落 statusMessage（5s 自清，StatusBar.tsx:17-22）；常驻任务指示位先例（视频下载：阶段/百分比/速度/内联取消，StatusBar.tsx:40-54）；错误中文不暴露技术细节。
5. **终态卡单面纪律**（0.16.0 收官口径）：执行类操作终态单面披露（成功/取消/失败三分支，0.16.4 视频下载终态三分支同款），不叠多面确认。
6. **批量操作模式**：进度 n/N + 执行期按钮禁用 + 取消常驻（BulkActionBar.tsx:1-11 注释）；撤销一次性语义 + confirm 明示影响；任务锁语义（执行中 Esc 不关，exportDialog/tagsManage 等先例）。
7. **空态统一形态**：EmptyState 七处 P0 惯例（icon + title + description + actions 插槽；loading ≠ empty 语义区分，ViewerEditor.tsx:328-329 注释）。
8. **三面板互斥**：setViewerPanel 组现四成员（大纲/链接/历史/命中，ViewerEditor.tsx:426-463 注释、store.ts:695-703），新右侧面板要么入互斥组要么显式声明独立（同步面板独立 60 层先例）。
9. **暗色与 token 纪律**：新颜色入 COLOR_TOKENS 走查；分区外零字面量（tokens.test 断言①）。
10. **窄窗响应式**：头部/工具条 flex-wrap 预案（§7）。

### 5.2 Esc 序列与浮层登记（实测核实）

任务简报口径「18 层浮层 Esc 序列」经实测对应 **overlayOpen 模态名单 18 项**（App.tsx:203-221 枚举；App.tsx:161 注释「overlayOpen 第 18 项」即 mergeConfirm 入榜）。完整 closeTopLayer 序表实测为 **22 个浮层 + 终态 3 段**（shortcut-table.ts:45-54 注释序表）：

- 模态 18：commandPalette、quickSwitcher、shortcutHelp、settings、syncPanel、linkCollector、videoSaver、exportDialog（锁）、tagDialog（锁）、templateDialog、advancedFilter、backupDialog（锁）、importDialog（锁）、lightbox、unsavedChanges、tagsManage（锁）、renameConfirm（锁）、mergeConfirm（锁）。
- 非模态 4（入序表但不入 overlayOpen）：inNoteFind、hitsPreview、captureOverlay、tagColorPicker（组末）。
- 终态 3 段：焦点模式、编辑态（脏检查三选确认）、搜索态清空。

**新功能登记规则**：① 模态对话框：入 overlayOpen 名单 + 序表插位（确认框族相邻惯例，mergeConfirm 先例）+ 任务锁语义（有执行态时 Esc 不关）；② 非模态面板/浮层：只入序表（inNoteFind/hitsPreview/captureOverlay 先例），阅读区会话浮层族插 hitsPreview 之后；③ 插位决定后四处同步（序表注释、closeTopLayer 实现、overlayOpen 判定、设计 §8 序表文档；shortcut-table.ts:7-26 头注释记录了每次插位的同步惯例）。

### 5.3 功能类型落位原则（对 PM 可能提案逐类给出）

**AI 问答面板**
- 形态：右侧悬浮面板，z-index 45 族（与大纲/命中预览同阶梯），入场复用 kb-rise-sm-in（global.css L2349-2350 先例）；与三面板互斥组的关系二选一（入组 or 独立开关 + 显式声明），建议入组（杜绝与大纲重叠，D6 先例逻辑）。
- 入口：命令面板动作（ai.ask）+ 阅读区动作行按钮（双入口原则）；topbar 零新增（§7.2）。
- Esc 序表插位：hitsPreview 之后的非模态阅读区会话浮层族（建议），不入 overlayOpen。
- 引用披露纪律：答案卡必附来源笔记（标题 + 点击定位，复用 locateIntent 机制 C48 先例 store.ts:710-720）；无来源则明示「未检索到库内来源」，禁编造（文案纪律：不空洞、不虚构）。
- 流式与取消：生成中指示为功能性动效（transform/opacity）；可取消（批量取消先例）；reduced-motion 下退化为整段直出。
- 会话态：对话历史默认会话态不落盘（隐私默认 + 纯本地口径）；「存为笔记」是显式用户动作（模板机制先例 TemplateDialog）；面板宽度等 UI 态可入 prefs（§5.4）。
- 色彩：§3.4 特别条款（禁紫青 AI 配色、禁 sparkle 图标）。

**数据库视图**
- 数据源零配置：从既有标签/类型/时间/媒体属性自动成组（高级过滤 C28 的四维度即天然列定义），不做列定义数据库（思源属性视图重形态不学，§2.6）。
- 落位：列表列新视图模式（viewTodos 待办聚合先例：列表列内视图切换，ItemList.tsx:393-431 结构）+ 列表头部视图分段控件（list-header 族，排序标签靠右先例 global.css L3145-3149）。
- 视图状态持久化：当前视图/分组方式入 prefs（字段级 normalize 惯例，§5.4）。
- 键盘：行内上/下方向键流转 + Enter 打开为既有口径，视图切换控件纳入 Tab 序。
- 与既有池去重：区别于列表排序（0.12.0）、列表密度（0.13.0）、高级过滤（C28）：视图是「组织形态」，过滤是「可见性」，排序是「顺序」，三者正交，PRD 须写明边界防 PM 池重复收编。

**白板/画布**
- 总体建议：不推荐全局无限画布（AFFiNE edgeless 形态）；性能（低配机）、复杂度、数据格式兼容三重冲突。若 PM 坚持，限定「单笔记内嵌画布/标注层」形态（§8 D9）。
- 落位（若做）：笔记类型新 badge 或阅读区内嵌块；数据落 .kbmeta 侧车文件（history/templates/siyuan-sync.json 独立文件先例）或 md 内嵌 fenced 块（架构师定夺，设计侧约束：notes/*.md 导出兼容不破）。
- 交互：平移缩放只动 transform；缩放控制条复用 kb-media-bar 同族形态（global.css L210 区）；Esc 序表登记；画布内编辑焦点管理与只读模式的切换须有明确视觉态。

**闪卡**
- 落位：卡片数据落 .kbmeta/srs.json 独立文件（用量增长快，不塞 prefs 单文件）；排程算法纯前端纯函数（lib/ 惯例，SM-2 类算法可单测，对应项目「纯函数模块零依赖零 DOM」惯例 daily-note.ts:1-7）。
- 复习会话：终态卡单面纪律直接适用（一卡一面、翻面即终态）；会话进度/连对数走状态栏披露（常驻指示位先例）。
- 入口：选区/选笔记「生成卡片」命令（命令面板动作）+ 独立复习视图（列表列视图模式或顶栏视图开关）。
- SRS 三态色：--ok/--warn/--danger 直接映射（§3.4），色点 + 文本双通道（不靠颜色单通道，global.css L94-97 先例口径）。

**日历/日期轴**
- 落位：扩展每日笔记（C41）为「日历视图」：侧栏新 section 或列表列视图模式；月格纯 CSS grid；数据零新增（笔记时间戳 + 每日笔记标题即事件源，Flomo 日期轴理念的本地形）。
- 今天标记：accent 族（每屏 ≤2 处配额内）或条件项 --info（§3.3）；有笔记日期加 dot 标记（sync-dot 形态先例 App.tsx:323-326）。
- 与随机回顾（0.12.0）去重：随机回顾是「抽取动作」，日历是「时间导航」，正交可共存。

**其他候选简则**：PDF 标注（媒体类型扩展，阅读区渲染基座复用，媒体徽章族 badge-video/badge-music 先例扩 badge-pdf）；关系图谱（只读静态 + 按需渲染，Logseq graph 性能教训）；记录统计（纯前端聚合面板）。每类落位前过 §5.1 十项自查。

### 5.4 会话态 vs 持久化边界（prefs 走 .kbmeta）

**落盘通道与先例**（prefs-service.ts 实读）：
- `.kbmeta/prefs.json`：结构 {version, pins[], recent[], tagColors{}, queries[], lastBackupAt, locks[], mediaPositions{}, mediaVolume}（prefs-service.ts:3 注释、L230 快照实测；PREFS_VERSION=2，shared/constants.ts:138）。写权限归 prefs-service 独占（L3 注释）；版本化迁移惯例：字段级 normalize + 回落默认 + best-effort 回写（v1 至 v2 迁移先例 L140-205）。
- 独立文件先例：`.kbmeta/history/`（每篇上限 20 快照）、`.kbmeta/templates/`、`siyuan-sync.json`。新特性大数据量（SRS 记录）走独立文件，不塞 prefs。

**判定规则（新功能逐项过）**：
| 状态类型 | 归属 | 先例 |
|---|---|---|
| 用户显式偏好、跨会话记忆（视图选择、面板宽度、复习设置） | prefs.json 增字段（必要时 PREFS_VERSION bump + normalize） | pins/recent/tagColors/queries |
| 内容型数据（卡片、画布、标注） | .kbmeta 独立文件或 notes/*.md 内嵌块 | history/templates/siyuan-sync |
| 纯 UI 瞬态（面板开合、当前视图临时态、hover 态） | 组件本地 state，不落盘 | HistoryPanel.tsx:11「瞬态 UI 态惯例」注释 |
| 会话记忆（播放倍速、AI 对话、搜索草稿） | 会话态不落盘 | MediaPlayer.tsx:10「组件会话态不落盘，prefs 仅记忆位置与音量两字段」；draft-guard |
| 隐私敏感（AI 对话内容） | 默认不落盘；落盘必须是显式用户动作（存为笔记） | 纯本地优先口径 |

**MCP 双端同源边界**：凡落盘的用户可感知状态，MCP 端应可见可写（经共享 core 层服务）；设计侧只定义「什么状态落盘」，接口归属由架构师 Spec 定夺。会话态数据 MCP 天然不可见，属预期行为，PRD 须披露此边界（引用披露纪律的镜像：能力边界也要披露）。

### 5.5 命令面板动作目录扩展规范

- 每新功能至少 1 动作（domain.verb 命名）；动作与 UI 按钮同函数入口（双入口原则，防行为分叉）。
- keywords 中英双列（现状惯例：'导出', 'HTML', 'export', '分享'）。
- when 谓词守卫上下文可用性（防不可用动作入列）；分组沿用现有组名（视图/动作/数据等），新组需评审（认知负荷：面板顶层组 ≤5）。
- 动作数增长管理：34 动作已接近「搜索优先、浏览为辅」的临界，每批新增 ≤3 动作，超出则考虑分组折叠（设计侧预警，非本轮强制）。

---

## 6. 可访问性与动效纪律

### 6.1 对比度（浅色与深色同标准）

- 既有基线（源码注释口径）：正文 --text 对 --surface 浅色约 12.6:1（#24292f 对 #ffffff 实算同量级）、暗色约 12:1（global.css:187/L201 注释）；次级文字暗色约 6.5:1（L201）；主色暗底约 8:1（L206）。全部 ≥4.5:1，新颜色 token 走查沿用此口径。
- 主色文字态纪律：accent 亮档（#0d9488 对白底约 3.8:1，仅够 UI 组件边界 3:1）作**文字**时必须用 accent-strong 深色档（L28-30 注释「文字态用深色档保证对比度」既有口径）；暗色反向（accent 暗值 #2dd4bf 提亮）。新功能文字态一律遵此。
- 色点/徽标类 ≥3:1 走查口径（标签色板八键 UNCLEAR-11 先例，L103-105）。
- 双通道原则：状态不得仅靠颜色传达（待办完成 = 删除线 + 弱化色 + 图标三通道先例，L94-97；同步状态 = dot + 文本双通道先例）。

### 6.2 键盘流转全路径

- 现状基线：:focus-visible 2px accent outline 全局规则（global.css:369-372）；浮层只放行 Esc 的注册表判定序（shortcuts.ts:133-139 五步短路）；输入态裸键拦截（App.tsx:52-58 isInInput）。
- 已知缺口（新面板不得顺延）：命中预览面板「键盘方向键流转/当前定位项高亮联动 = P1 顺延」（HitPreviewPanel.tsx:6 注释）是历史欠账；20 迭代新面板（AI/日历/闪卡/数据库视图）验收标准升级为「键盘全路径」：入口可达（快捷键或面板）、面板内 Tab 与方向键流转完整、当前项视觉高亮、Esc 关闭、**焦点回还触发元素**。
- 图标按钮 a11y：title + aria-label（§4.6）；span role="button" 防嵌套无效 HTML 手法保留（SearchBar.tsx:266-279 先例）。

### 6.3 动效纪律

- 全局归零已内建：prefers-reduced-motion 下 `* { transition: none !important; animation: none !important; }`（global.css:384-389），新动效自动被覆盖，零逐组件处理（C18 分区注释 L391-399 口径）。
- 只动 transform/opacity：三枚 keyframes（kb-fade-in/kb-rise-in/kb-rise-sm-in）+ 按压反馈均合成层属性；禁动画 width/height/top/left/margin（animate 命令红线 + 项目分区注释「零布局属性动画红线」）。
- 时长档：fast 150ms（hover/选中/淡入）、base 250ms（面板入场/上浮动效）；结构性豁免仅 progress-slide/sync-pulse 1.2s 无限循环两枚（tokens.test 断言⑥钉死 L232-233），新无限循环动效须 Spec 特批。
- 缓动：禁弹跳 cubic-bezier(0.68,-0.55,0.265,1.55)（P0-3）；既有 ease-standard（ease）与 ease-out（cubic-bezier(0.16,1,0.3,1)，L176）两档够用，不新增。
- 退场即时：入场动效为主、退场靠条件渲染卸载（C18 克制裁定 L393-394），新功能沿用，不做退场状态机。

### 6.4 新功能 a11y 验收清单（S4 门禁用）

- [ ] 正文/辅助文字明暗双底 ≥4.5:1；UI 组件边界 ≥3:1；色点类 ≥3:1
- [ ] 图标按钮 title + aria-label 双全；装饰 glyph aria-hidden
- [ ] 键盘全路径：入口可达、面板内流转完整、当前项高亮、Esc 关闭焦点回还
- [ ] 新浮层无自建 window Esc 监听；closeTopLayer 序表四处同步
- [ ] reduced-motion 下动效归零且功能不缺失（流式退化为直出等降级路径明确）
- [ ] 状态双通道（文本 + 色点/图标），不靠颜色单通道
- [ ] 空态挂 EmptyState 统一形态；loading ≠ empty 语义区分
- [ ] 错误经 run() 落状态栏中文；成功终态单面披露；破坏性操作 confirm 明示影响（条数/后果）
- [ ] 暗色新增颜色入 COLOR_TOKENS 名单 + 暗色分区对应校
- [ ] 窄窗（最小支持宽度）无竖排/溢出/遮挡（§7 清单）

---

## 7. 布局防御（窄窗 / 响应式）

### 7.1 Bug 教训与已修复先例（开发过程记忆.md §四）

- **Bug #3（0.16.0，511c1db，P2，用户实机报告）**：阅读区操作按钮随版本累加至十余个、单行超宽挤占标题、flex-shrink:0 不换行导致 CJK 逐字竖排。修复：viewer-header / viewer-actions 响应式 flex-wrap（global.css:1142/1162 实测在位）。
- **Bug #4（0.16.1，同族）**：批量管理头部窄窗竖排。修复：list-header-bulk flex-wrap，且「计数与排序标签保持完整不逐字断行（控件组内按钮以整块折行）」（global.css:2060-2081 实测在位）。
- 教训提炼：按钮行是**累加型超宽风险区**（每迭代加按钮，窄窗必然爆发）；修复模式固定为「容器 flex-wrap + 文本标签 nowrap 防逐字断行 + 控件组整体折行」。

### 7.2 当前风险点：topbar（实测）

.topbar 固定高度 52px（--layout-topbar-height，global.css:165/L425）+ .topbar-actions white-space: nowrap（L452-456），现挂 7 个按钮（新建笔记/收藏链接/保存资源/推送到思源/从思源拉取/同步状态/设置，App.tsx:303-330）+ 品牌块 + 搜索栏。**topbar 不可换行（固定高）且按钮 nowrap，是 Bug #3/#4 的未爆发同构风险区**：20 迭代若往 topbar 加按钮（AI 面板开关、视图切换等），窄窗必然挤压搜索栏或溢出裁切。

### 7.3 新功能头部/工具条统一防御约定（Spec 须采纳）

1. **topbar 零新增原则**：新功能入口默认走命令面板动作 + 既有区域按钮（阅读区动作行/列表头部/侧栏），topbar 不加按钮。确需上 topbar 时提溢出菜单方案（more-horizontal 图标按钮收纳低频动作）或 topbar 高度自适应改造（涉布局 token，Spec 决定，§8 D8）。
2. **头部行默认 flex-wrap**：一切新增头部/工具条/操作行默认 `display:flex; flex-wrap:wrap`（viewer-header 先例），按钮组以整块折行（list-header-bulk 先例）。
3. **文本标签防竖排**：按钮与标签 `white-space: nowrap`（topbar-brand L439 先例），CJK 逐字竖排只允许发生在标题省略号截断路径（text-overflow: ellipsis + min-width: 0，ItemList 标题先例）。
4. **可缩子项**：flex/grid 子项 `min-width: 0` 允许收缩（design-commands harden 检查项；项目 .list-item-title 等已有先例）。
5. **最小宽度走查**：每迭代 S4 在 rig 最小支持宽度（建议 1024×600 与 1280×720 双档，沿用既往验收口径）截图核验头部行、工具条、状态栏三处不竖排不溢出；状态栏自身已有 nowrap + 弹性布局（StatusBar 结构），新增常驻指示位须过窄窗走查（视频下载指示位先例：文本可长、按钮内联 stopPropagation）。
6. **浮层宽度防御**：新面板宽度用 token（--layout-palette-width 560px 先例入分区，L168-169），窄窗下 max-width 收敛 + 不超出 .app-body（绝对定位面板的 right/left 锚定先例）。

---

## 8. Spec 锁定清单（设计侧待决项汇总）

| 编号 | 决策项 | 设计侧建议 | 优先级 |
|---|---|---|---|
| D1 | 图标方案 | 锁定方案二：内联 SVG 描边（三档 16/20/24、stroke 1.5、currentColor、Icon 组件唯一出口）；迁移两批（§4.7/4.8） | P0 前置 |
| D2 | 图标路径来源 | MIT 图标集 path 常量 vendoring + attribution 注释（首选，效率）；或全手写（保守）。两者均零 npm 依赖 | P0 前置 |
| D3 | 门禁与注释符号 | 建议门禁扫描范围限定「UI 渲染字符串/JSX 文本」，注释类 U+2192 等豁免或批量改写；新增「UI 代码零 P0-1 命中」结构断言入测试（tokens.test 惯例） | P0 前置 |
| D4 | 键位记号豁免类 | 确认 §4.9 豁免边界（formatCombo 单一来源产出；功能按钮用形的 U+2191/U+2193 不豁免） | 高 |
| D5 | 空态图标尺寸 | 52px 容器保留，内 glyph 落 24px 独立档；S4 明暗双底走查 | 高 |
| D6 | --info 色族 | 默认只复用不增补；触发条件写明（需要第三信息色且复用不可达时增，暗值与 --badge-link-fg 同源） | 中 |
| D7 | AI 面板 Esc 插位与互斥 | 建议：hitsPreview 后非模态插位 + 入三面板互斥组（或独立并显式声明，二选一锁定） | 高 |
| D8 | topbar 扩展纪律 | 锁定「topbar 零新增」默认 + 溢出菜单预案；如必须加按钮，先做 topbar 高度自适应改造 | 高 |
| D9 | 白板形态 | 全局画布不推荐；若做限单笔记内嵌 + 数据落 .kbmeta 侧车或 md 内嵌块（格式兼容红线） | 中 |
| D10 | 数据库视图形态 | 零配置视图（标签/类型/时间自动分组）；列定义数据库不推荐 | 中 |

---

## 9. RoleVerdict

```
verdict: pass
blocking: []
advisory:
  - {建议项: "D1 图标方案锁定方案二（内联 SVG 描边）", 理由: "现状 16+ 处字符图标命中 P0-1 扫描区，方案一白名单随迭代增长且 emoji 彩色渲染不随暗色主题；SVG 零命中、currentColor 自适应、迁移 32 处纯视图层可两批搭载"}
  - {建议项: "D3 门禁扫描范围限定 UI 渲染字符串", 理由: "注释类 U+2192 右箭头遍布全部源文件头注释，全文扫描型门禁会大面积误报；须以结构断言区分注释与 UI"}
  - {建议项: "D8 topbar 零新增纪律", 理由: "topbar 固定 52px + nowrap + 已挂 7 按钮，是 Bug #3/#4 窄窗竖排的同构未爆发风险区；新功能入口默认走命令面板"}
  - {建议项: "AI 面板禁紫青配色与 sparkle 图标", 理由: "P0-2 邻接红线 + AI 模板味识别点（ui-styles-library 第 21 套同质化警示）；用 teal 族 + 对话/引用语义图标"}
  - {建议项: "新面板键盘全路径验收升级", 理由: "命中预览面板方向键流转属历史 P1 欠账（HitPreviewPanel.tsx:6），20 迭代新面板不应顺延，焦点回还须入 S4 门禁"}
  - {建议项: "任务简报「18 层 Esc」口径校准", 理由: "实测 overlayOpen 模态名单 18 项，完整 closeTopLayer 序表为 22 浮层 + 终态 3 段（4 非模态层不入 overlayOpen）；PRD/Spec 引用时以实测为准"}
evidence:
  - {artifact_ref: "src/renderer/styles/global.css", line: "L11-290/L162-171(tokens.test)/L384-389/L421-456", 说明: "token 分区、值保护断言、reduced-motion 全局归零、topbar 固定高 + nowrap 风险区"}
  - {artifact_ref: "src/renderer/components/ViewerEditor.tsx", line: "L426-523", 说明: "阅读区动作行 8 枚字符图标现状（U+2630 三横线形至 U+2605 五角星形，全列 §4.1）"}
  - {artifact_ref: "src/renderer/lib/shortcut-table.ts", line: "L38-56", 说明: "closeTopLayer 单一入口与 22 浮层 + 终态序表实测"}
  - {artifact_ref: "src/renderer/App.tsx", line: "L161/L203-221", 说明: "overlayOpen 模态名单 18 项实测与主题三态接线"}
  - {artifact_ref: "src/renderer/styles/__tests__/tokens.test.ts", line: "L77-112/L162-171/L220-237", 说明: "COLOR_TOKENS 暗色覆盖名单、既有值钉死、豁免清单（z-index 不进 token）"}
  - {artifact_ref: "src/core/prefs-service.ts（经 renderer 引用核实）", line: "L3/L140-205/L230", 说明: ".kbmeta/prefs.json 结构、v1 至 v2 字段级迁移惯例、持久化字段全集"}
  - {artifact_ref: "docs/开发过程记忆.md（工作区）", line: "L44-48/L74", 说明: "终态卡单面纪律（0.16.0）、Bug #3/#4 窄窗竖排教训、0.16.4 视频下载终态三分支"}
  - {artifact_ref: "竞品调研", line: "obsidian.md / notion.com/product / flomoapp.com / affine.pro / b3log.org/siyuan / github.com/logseq/logseq（2026-12-23 WebFetch）；appflowy.com 403 未实证已标注", 说明: "§2 七家对标，逐家标注实证方式与可学之长/红线不可学"}
```

---

*本文档为 expert-team-20 轮设计侧唯一交接依据。现状引用均已实读源码核验（文件:行号）；竞品引用区分「WebFetch 实证 / 公开通识 / 未实证标注」三档。设计侧不修改任何源码与样式；锁定项以 Spec 裁决为准。*