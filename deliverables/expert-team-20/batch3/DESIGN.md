# LocalKnowledgeBase · 批 3（v0.19.0）设计契约（DESIGN.md）

> 生成日期：2026-12-24 ｜ 角色：颜好看（UI/UX 设计师）｜ 阶段：Phase 2 批 3 设计细化
> 上游依据：spec.md §2 批 3 表 / §5 契约清单（IPC 频道/MCP 工具）/ §7 视图清单 / §8 设计 Token / §9 C94·C95·C96·C109·C102 EARS + 批次级通用 / §10 边界 + prd.md §5.1 形态②（L105-107）/ §6.2 批 3 学习点（L194-200：Notion MCP 权限层 / Cherry 翻译+Quick Assistant / Trilium Collections / 思源 AI writing——吸收学习点不吹捧）+ uiux.md（§1 三轴、§3.3 token 增补分级、§3.4 AI 面板特别条款、§4.10 图标预算、§5.1 十项自查、§5.2 Esc 登记、§5.3 AI 面板落位、§5.4 会话态判定表、§5.5 动作目录规范、§6 a11y、§7 布局防御）+ batch2/DESIGN.md（649 行体例先例 + §0.1 零增补先例 + §6 图标预算 + §7 交接评估 + §8 机制 + §11 配额核算）+ batch1/design-tokens.json/css（token 快照格式先例）+ batch2/test-report.md §9.2（批 3 议题面）+ rig-0.18.0/walkthrough-report.md §3（P2 六项）+ docs/decisions/ADR-003（三档表）+ OPEN-DECISIONS.md（L11 OQ4 / L20 批 3 议题）+ architecture.md §5（AI 三形态与数据边界绝对清单）+ 源码只读核实（global.css token 分区与批 2 分区/SettingsDialog/QuickCaptureOverlay/RelatedPanel/ViewerFindBar/SlashMenu/CommandPalette/ViewerEditor/MarkdownEditor/store/commands/shortcut-table/icon-paths 四文件/EmptyState/settings-search/RenameConfirmDialog/LinkCollector/main index）
> 下游消费方：前端 Phase 3（按 §10 页面设计提示词直接施工）、QA（S4 门禁按附录 A/B 验收）、编排者/架构师（RoleVerdict 与附录 C 裁定项 + §9 机制口径 + §6 palette 评审）
> 三轴刻度（批 1 标定沿用，批 2 承用，uiux §1）：Variance=3（可预测布局，不引入非对称语言）/ Motion=2（仅功能性动效，fast 150/base 250 两档）/ Density=6（中高密度，沿用既有密度语汇）
> 寄存器：Product（赢得熟悉感）；平台轴：web 渲染层（Electron 桌面 + C102 次级窗口面，窗口可 resize，无移动端表面）
>
> **符号记法约定（P0-1 门禁防误报，沿批 1/批 2 口径）**：本文引用现状符号一律 U+ 码位记法并标注「既有遗留」或「禁用示例」；正文零功能字形 emoji；本文档不引入任何新图标字形，图标以 kebab-case 名称指称。

---

## 0. 批 3 范围、施工序与硬边界

**施工序（spec §2 锁定）**：C94 MCP 工具面补强 → C95 AI 问答面板 → C96 AI 选区处理 → C109 网页剪藏快照 → C102 全局收集窗。

**五屏清单（本契约逐屏给七要素：布局与入口 / 交互 / 状态五态 / token 引用 / a11y / 暗色 / 窄窗防御；入口与形态裁定单列小节）**：

| # | 屏 | 特性 | 落位 |
|---|---|---|---|
| 1 | 设置面 · MCP 写权限行（+ README 文档面） | C94 | SettingsDialog「MCP 服务」分区新行 mcp-write-permission（mcp-autostart 之后、mcp-status 之前） |
| 2 | 右侧悬浮面板 · AI 问答（含设置面 AI 分区） | C95 | ViewerEditor 面板族互斥组第六成员（240px 槽位）+ SettingsDialog「AI 问答」新分区（MCP 服务之后） |
| 3 | 选区浮层族 · 动作菜单 / 结果卡 / 替换确认框 | C96 | 阅读区 + 编辑区选区触发（非模态浮层 ×2 + 模态确认框 ×1） |
| 4 | 模态 · 网页剪藏对话框 | C109 | modal-wide 620px 既有变体（命令面板动作 + 收藏链接旁路双入口） |
| 5 | 系统面 · 托盘 + 收集小窗 | C102 | 主进程 Tray + 同进程次级 BrowserWindow（420×320 置顶） |

**硬边界（逐条对照 spec §3/§7/§10 与 uiux §5.1/§7）**：

1. topbar 零新增（D8）：批 3 全部入口 = 阅读区动作行「AI」按钮 / 设置分区行 / 命令面板动作 / 系统托盘 / 收集小窗全局快捷键——topbar 不加任何按钮。C109「topbar 收藏链接旁路」的执行口径 = 收藏链接对话框（LinkCollector）内部旁路按钮，非 topbar 新增（§4.1 裁定登记）。
2. 零新组件体系、零新密度语汇：批 3 新 UI 一律消费既有 .btn 家族（btn/btn-sm/btn-icon/btn-primary/btn-panel-active）/ template-item 族 / form-hint 族 / EmptyState / 组头弱化四 token / 面板族配方（link-panel/related-panel）/ modal 家族（modal-mask/modal/modal-wide/modal-title/modal-actions）/ quick-capture 族 / editor-input 族 / checkbox-label 族；不另起体系（uiux §1 组件库策略）。
3. design-tokens 增补判定 = **零增补**（§0.1 判定理由；批 2 §0.1 先例承用）；COLOR_TOKENS 名单、tokens.test 13 例值保护断言、暗色覆盖分区零改动。batch3/design-tokens.json + design-tokens.css 以「判定记录 + 族映射」形态产出（零 token 声明——任务书要求快照文件承用，判定实质沿批 2）。
4. 命令面板新增动作 ≤3：批 3 = ai.ask + clip.open 共 2 个（39→41，顶格纪律达标——§6 评审案：折叠评审不触发之确认 + 批 4 预警）。
5. 960px 最窄窗口硬边界（main/index.ts:279 minWidth 960 锚点）：每屏过 flex-wrap/nowrap/min-width:0 三件防御（§1-§5 逐屏登记 + 附录 B 走查）；rig 例行双档 1024×600 与 1280×720。收集小窗为独立窗口面——自身 minWidth 340 单列适配（§5.9），不适用主窗 960 口径但过同等「无竖排/溢出/遮挡」标准。
6. P0 三红线：禁 emoji 功能图标（批 3 零字形迁移——批 2 登记册已收敛至 shortcuts.ts D4 永久豁免 1 条；新增图标 1 枚走登记建议 §7.1，禁自行落入 icon-paths）；禁紫粉渐变（AI 面另受 uiux §3.4 特别条款约束：禁紫青系 AI 配色与 sparkle/魔法棒图标）；禁 AI 模板味（零硬编码色值、零弹跳缓动、零空洞文案——本文全部文案为具体动作与具体信息，逐条定稿）。
7. 范围纪律：设计内容不超出 spec 批 3 表与 §7 视图清单锁定项；C95 严守 OQ4 口径（safeStorage 密钥 + 默认关闭 + 发送前披露——OPEN-DECISIONS L11 代理裁定·待用户复核在册）；C96 严守「默认不改原文」（SurfSense 编辑纪律学习点——替换须显式确认）；附录 C 登记全部解释性裁定与建议项。
8. 批 2 交接面承接：test-report §9.2 批 3 议题七项逐项处置（§8.1）+ rig-0.18.0 P2 六项复核（§8.2）+ OPEN-DECISIONS L20（related-notes-service 落位 / C-17 同载批 3）承接（§8.1）。

### 0.1 design-tokens 增补判定：零增补

- **颜色**：批 3 五屏全部消费既有 token 族——AI 面板（bg-alt 消息泡 / surface 面板底 / accent 流式光标 / accent-strong 来源链接内链语汇 / form-hint-error / 组头弱化四 token / text 字阶）、选区面（面板族配方 / template-item 族 / form-hint-error）、剪藏面（modal 家族 / markdown-body 渲染族 / form 族 / alert-triangle 前缀既有图标）、收集小窗（quick-capture 族 / btn 族 / form-hint 族）、设置行（form 族 / checkbox 族）——零新颜色 token；COLOR_TOKENS 名单零改动；暗色覆盖分区零改动（暗值全既有自动适配）。
- **布局**：AI 面板宽 = 240px 同槽位族复用 --layout-outline-width（link-panel/related-panel 同槽先例——global.css L2553/L3704 实读，「同槽位」纪律自证；§2.1 裁定与升级路径登记附录 C-1）；剪藏对话框 = modal-wide 620px 既有类（SettingsDialog.tsx:403 先例）；收集小窗 bounds = 主进程结构常量（窗口几何从未入 CSS token——主窗 1280×840 默认/960×600 下限同族 main/index.ts:274-280）。
- **条件项 --info 色族不触发**（uiux §3.3 触发条件「需要第三信息色且复用不可达」）：AI 来源引用链接复用 accent-strong 下划线内链语汇可达（uiux §3.4「若复用可达则不增」——wiki-link 内链同族先例）；批 2 日历今天标记已消耗 accent 浅染族。不增。
- **结构值零 token 化**（防过度 token 化，tokens.test 断言⑥豁免清单哲学，批 2 C-14 同口径）：流式光标宽度 / 结果卡摘录 max-height / 选区菜单 max-width / 小窗 bounds（主进程）/ 面板消息区字号档 = 一次性结构值或既有档位引用——width/height 不在 tokens.test ④ 间距刻度断言治理面。附录 C-14 登记。
- **结论**：批 3 design-tokens 增补 = 零（本判定即增补决议记录）；batch3/design-tokens.json 与 design-tokens.css 为判定记录与族映射快照（机器可读，零 token 声明）——批 2 仅以 DESIGN §0.1 文字决议、无快照文件，批 3 按任务书要求补快照形态（判定实质不变：global.css token 分区为唯一真相源，前端勿 import 快照文件）。

---

## 1. C94 MCP 工具面补强（只读优先）

**七要素映射**：布局与入口 = §1.1-§1.2；交互 = §1.3；状态五态 = §1.4；token = §1.5；a11y = §1.6；暗色 = §1.7；窄窗防御 = §1.8；图标面 = §1.9。

### 1.1 可见面盘点与落位裁定

- **可见面极少如实登记**：C94 主体 = MCP 工具面（get_related/get_summaries/get_vault_stats 三枚只读新工具，14→17——工具注册表/zod schema/契约断言面，零 UI）+ README 工具表同步（文档面，归打包/迭代代理——设计侧仅登记文案口径建议 §1.9 末）。**设计侧唯一 UI 落点 = 设置面 MCP 分区「写权限」行**（spec §5「（读写权限开关）｜设置 MCP 段：关闭写工具后 MCP 端拒写并披露（Notion 管控思想）」——prd.md L196 学习点：Notion「you decide what agents can and can't do」权限粒度叙事，吸收管控思想不搬其视觉）。
- **落位**：SettingsDialog「MCP 服务（供 AI 客户端读写本知识库）」分区（SettingsDialog.tsx:788-862 既有四行 transport/port/autostart/status）新增一行 **mcp-write-permission**，位置 = mcp-autostart 之后、mcp-status 之前（控制行相邻、状态行居末——行序即语义序：传输 → 端口 → 自启 → 权限 → 状态）。
- **形态**：form-row + form-label「写权限」+ checkbox-label「允许外部客户端写入知识库」（mcp-autostart 同族 checkbox 形态——零新控件）+ form-hint 披露行。
- **config 面**：config mcp 段扩展键（spec §6「工具读写权限开关」——键名与缺省语义归架构师；设计侧锁语义：**默认允许写**——既有 14 工具含写工具，缺省关闭即行为退化，违「MCP 14 工具行为零退化」红线（spec §10）；开关 = 用户显式收窄，Notion 管控思想为「可决定」而非「默认禁」）。零键增量惯例（ConfigStore 四纪律）。

### 1.2 布局与文案表（定稿）

```
[MCP 服务分区既有四行]
[写权限行]  写权限（form-label）
            [已勾选] 允许外部客户端写入知识库（checkbox-label——勾选形态为原生控件视觉，零字形）
            form-hint：关闭后外部客户端仅可读取；写入请求将被 MCP 端拒绝并披露。
            只读工具（含本批新增的关联/摘要/库统计）不受影响。
[状态行]    （既有零改动）
```

| 文案项 | 定稿文案 | 载体 |
|---|---|---|
| 行标签 | 写权限 | form-label |
| 复选框文本 | 允许外部客户端写入知识库 | checkbox-label |
| 披露行 | 关闭后外部客户端仅可读取；写入请求将被 MCP 端拒绝并披露。只读工具（含本批新增的关联/摘要/库统计）不受影响。 | form-hint |
| MCP 端拒写披露（外部 Agent 收到的错误文案框架） | 写权限已关闭：该工具需要写入权限，请在 设置 → MCP 服务 中开启。 | MCP 端工具响应（归 mcp 实现面；文案框架设计侧定稿） |
| SETTINGS_ROWS 登记 | { id: 'mcp-write-permission', label: '写权限', section: 'MCP 服务' } | settings-search.ts:21-52 元数据表（设置搜索可过滤——C81 纪律） |

### 1.3 交互

- **开关即存**：checkbox 变更 = config:set mcp 段即存（changeMcp 同款 fire-and-forget + run() 包裹——SettingsDialog 既有纪律零改动）；无确认框（开关语义可逆、非破坏性——与思源自动推送等开关同族）。
- **生效时机边界**：开关持久化即时；MCP 进程侧读取时机（热读 vs 重启生效）归架构师面——若需重启生效，状态行追加 form-hint「权限变更将在 MCP 重启后生效」（条件渲染，仅在需重启口径下呈现；设计侧不预设，登记于本节——RoleVerdict advisory 同步在载）。
- **busy 联动**：MCP 运行中（running）本行是否禁用——设计裁定：**不禁用**（transport/port 行禁用因进程持有端口/管道资源；写权限为纯配置语义，与 autoStart 行同办——running 中亦可改，生效时机按上一条口径）。
- **三枚新只读工具**：零 UI 面（工具注册表 + zod schema + mcp-tools.test 契约断言 + README 工具表——契约/文档面归施工与打包）；数据源同源登记：get_related = C88 shared/related-notes 同源、get_summaries = C92 shared/summary 同源、get_vault_stats = 库统计既有面（笔记/媒体/存储计数——StorageService/note 计数族）；related-notes-service 双端同源落位 = 批 3 C94 轮架构师建议在册（OPEN-DECISIONS L20——设计侧 concurrence，§8.1）。

### 1.4 状态五态

| 态 | 设计 |
|---|---|
| 加载 | 零独立加载态——设置对话框打开时 config 已加载（SettingsDialog 既有加载链零改动）；checkbox 初值 = config.mcp 读齐（缺键回落「允许写」——零键增量惯例 + 默认语义） |
| 空 | 不适用（开关行恒在——无空态语义）登记 |
| 错误 | config:set 失败 = run() 落状态栏中文（既有族零改动）；checkbox 回落已存值（不写半态——ConfigStore 四纪律「最新已存值为基底」同哲学） |
| 有值 | checkbox 勾选态双通道：勾选形态（形状通道）+ 披露行常驻文本（语义通道）——不靠颜色单通道 |
| 边界 | MCP 未运行时开关同样可设（配置先于进程——状态行「未运行」时改权限合法）；busy（设置保存链在途）期间 disabled 态 opacity 0.45 既有；外部 Agent 在开关关闭期间调用写工具 = 拒写披露（§1.2 文案框架） |

### 1.5 token 引用（零新色值、零新 token）

form-row / form-label / checkbox-label / form-hint / editor 族既有（SettingsDialog MCP 分区同配方）；mcp-dot 状态点零触碰（状态行既有）。零新颜色 token、零新图标。

### 1.6 a11y

- checkbox-label 既有形态（原生 input type=checkbox + 文本 label——可访问名 = 复选框文本，零额外 aria）。
- 设置搜索可过滤（SETTINGS_ROWS 登记后「写权限」/「MCP」/「权限」检索命中——C81 纪律）。
- 焦点序随设置对话框既有 Tab 序（零新焦点面）。
- 披露行 = 文本通道（form-hint——开关语义不靠勾选态单通道传达「关闭后果」）。

### 1.7 暗色

零新颜色 token；checkbox/form-hint 暗值既有；暗色分区零改动；COLOR_TOKENS 零改动。

### 1.8 窄窗防御

设置对话框 --layout-modal-width 480px 既有；form-row 单列既有；checkbox 文本「允许外部客户端写入知识库」13 字 nowrap 风险——checkbox-label 既有自然折行承载（480px 对话框内 13 字 + 复选框 ≈ 220px 余量充足，960px 窗无挤压）；form-hint 两行文案自然折行（内容行非按钮行）。

### 1.9 图标面

**零新增图标名**（设置行 checkbox 形态零图标——密度纪律）。README 工具表同步（文档面）文案口径建议归打包/迭代代理：三枚新工具行（get_related/get_summaries/get_vault_stats——读）+ 写权限开关说明段（「设置 → MCP 服务 → 写权限」路径指引）；工具计数表述 14→17。

---

## 2. C95 AI 问答面板（主视觉面）

**七要素映射**：布局与入口（形态裁定）= §2.1-§2.2；流式渲染面 = §2.3；披露面 = §2.4；交互 = §2.5；状态五态 = §2.6；文案表 = §2.7；token = §2.8；a11y = §2.9；暗色 = §2.10；窄窗防御 = §2.11；图标面 = §2.12。

### 2.1 入口与落位形态（裁定 + 理由）

- **面板形态**：阅读区右侧悬浮面板——面板族配方逐字承用（.related-panel 同配方 global.css L3700-3716：position absolute + right var(--space-xl) + top var(--space-lg) + width var(--layout-outline-width) 240px 同槽位 + max-height calc(100% - 2 * var(--space-lg)) + surface 底 + 1px border + radius-lg + shadow-lg + z-index 45 + 入场 kb-rise-sm-in base 档）。**240px 槽位纪律承用**（任务书口径 + 族先例：link-panel/related-panel 同槽同配方；960px 容纳算式 related-panel CSS 注释自证：侧栏 200 + 列表 340 = 540，余 420 ≥ 面板 240 + 右距 24 = 264）。聊天面在 240px 的紧凑性权衡与升级路径登记附录 C-1。
- **互斥组第六成员**（C88 先例承用——ADR-003 三档表档一）：开合态 = ViewerEditor 组件本地态 aiOpen（relatedOpen 同族 L246-281）+ lib/ai-panel.ts 模块级信号源（开合 + Esc 关闭通道 + 会话态共享面——related-panel.ts/summary-state.ts 先例族；store.ts 零触碰红线延续，设计处方零复述 store 联合类型——ADR-003 裁定一纪律）+ 双向互斥 effect（开 AI 面板必关其余 = setViewerPanel(null) 既有语义；其余五任一打开经 effect 反向收起本面板）。同槽位 z-45/240px 几何重叠事实由互斥语义杜绝（RelatedPanel.tsx 头注同口径）。
- **入口双通道**（OQ9 双入口原则防行为分叉）：① 阅读区动作行「AI」按钮——位置 = 面板组尾（「相关」之后、「快照」之前——面板顺序与互斥组成员顺序一致，C88 相关按钮落位同理由 ViewerEditor.tsx:723-738 注释自证）；形态 = btn btn-icon（Icon message-square md 20px + 文本「AI」）+ 激活态 btn-panel-active（互斥组成员开即激活同族）+ title 状态感知双文案「显示 AI 问答面板」/「隐藏 AI 问答面板」；第 19 按钮拥挤度如实登记（viewer-actions flex-wrap 在位——Bug #3 防御；rig P2-1 折行现象维持，§12 核算）。② 命令面板动作 ai.ask（同信号源 lib/ai-panel——§6.1 登记）。
- **按钮文案「AI」裁定**（附录 C-2）：动作行面板按钮两字节奏族（大纲/链接/历史/命中/相关）+ 拉丁双字符宽度近两字 + 可发现性（用户扫视「AI」语义直白）；全名「AI 问答面板」由 title 与面板头承载。图标 message-square = 对话语义形（uiux §4.10 AI 类图标特别条款：禁 sparkle/魔法棒陈词形，用对话/引用语义形——P0-2 邻接 + AI 模板味识别点双守）。
- **when 守卫与无笔记面**：动作行按钮 = 有选中笔记恒显（动作行在 viewer 内——笔记未选时 viewer 呈 EmptyState 无动作行，族纪律）；命令面板 ai.ask when = 有选中且非编辑态（note.related 同款守卫 commands.ts:276-278）；编辑态面板让位（ViewerEditor 编辑分支早退 L661-666——面板族行为，会话态存续于模块信号源，退出编辑重开即恢复）。无笔记通用问答面 = 扩展面登记（面板落位阅读区族——需 viewer 在场；RAG 检索面 = 全库倒排 top-k，与选中笔记无关，问答不依赖笔记语境）。
- **会话态归属**（uiux §5.4 判定表「会话记忆」档 + EARS「会话态不落盘」）：对话消息流 + 输入草稿 = 模块级信号源会话态（lib/ai-panel.ts——跨组件瞬态共享档一：动作行按钮/面板动作/面板组件三入口共享；关闭面板不丢会话与草稿，重开恢复；应用重启 = 归零——会话态语义自明，零「清空会话」按钮首版面，扩展面登记附录 C-3）。零 prefs 落盘（档二不触发）。

### 2.2 面板布局与视觉规范（240px 槽位纵向三段）

```
[面板头]    「AI 问答」——组头弱化四 token（related-panel-title 同配方：micro/600/text-faint/0.08em）
[消息滚动区] flex:1 + overflow-y auto（满列表滚动承载——related-list 同族配方）
  ├ 用户消息行：bg-alt 消息泡（radius-sm + padding var(--space-sm) var(--space-md) + font-size-body + text）
  │             全宽泡（240px 窄面无左右气泡之分——序列自明；squint test 泡/_plain 双形态可辨）
  ├ AI 回答行：正文文本（font-size-body 13px 面板面密度档——阅读链 15px 为阅读列专属不延用；
  │             ReactMarkdown 同栈渲染：bodyComponents 同组件 + remarkGfm 同插件，零新渲染栈——C86/C87 同口径）
  │             + 流式光标（§2.3）
  ├ 来源区（每条回答终态后随附）：组头「库内来源 · N」（micro 组头四 token）
  │             + 来源行 = related-item 两行结构同族（行1 标题 body ellipsis + min-width:0；
  │               行2 命中片段微行 caption/text-dim 自然折行）；行 = button 语义，点击 = 定位跳转（§2.5）
  │             + 零来源弱文本「未检索到库内来源」（text-faint micro——EARS 逐字文案，禁编造Disclosure）
  └ 回答终态动作行：[存为笔记] btn-sm 纯文本（显式动作——EARS「『存为笔记』仅显式动作」）
[披露微行]  输入区上缘常驻（§2.4——micro text-faint「问题与检索到的库内片段将发送至 {端点主机}」）
[输入区]    textarea（editor-input 族单行起 auto-grow 至多 4 行 + 内部滚动；Enter 发送 / Shift+Enter 换行 /
              IME 组合同文不发送——C108 IME 守护先例）+ 按钮行右对齐 [发送] btn-sm（流式中 → [停止]——
              状态切换单按钮，焦点按钮文字切换先例 ViewerEditor.tsx:754 同族）
```

- **消息双形态区分**：用户消息 = bg-alt 泡（次级表面），AI 回答 = surface plain 文本（面板底即回答底）——双形态即角色区分，零头像零标签（240px 密度纪律；序列 + 形态双通道可读）。
- **来源区折叠语义**：默认展开（来源披露 = 可信度关键交互——NotebookLM Source-Grounded 学习点，prd.md L197「引用锚定是 AI 回答可信度的关键交互」）；来源行数 = 检索返回数（top-k 为架构常量——设计侧不另设显示 cap，k 值归架构；满列表 max-height 内部滚动承载极端）。
- **面板头零关闭按钮**：related-panel 同族（无 close 钮——关闭 = 动作行按钮再击 / Esc / 互斥组开其余）；命中预览有 close 钮系搜索会话驱动语义，问答面板为常驻会话面不同办（登记附录 C-4）。

### 2.3 流式渲染面（SSE chunk 渐进呈现）

- **渲染语义**：ai:stream 推送频道 chunk（spec §5 第 8 条推送频道）到达 → 文本累积 → 帧同步更新渲染（chunk 累积 + 请求帧合流为前端实现自由；视觉语义 = 渐进呈现锁定）。Markdown 增量渲染同栈（§2.2）——未闭合语法按纯文本直出至闭合（react-markdown 既有行为），流式期轻微重排为流式面惯例可接受（登记附录 C-5；reduced-motion 零影响——渲染非动效）。
- **流式光标**：回答末尾 accent 色静态块光标（宽度结构字面量——⑥豁免；**静态不闪烁**：新增无限循环动效须 Spec 特批纪律（tokens.test 断言⑥ + uiux §6.3 progress-slide/sync-pulse 两枚豁免外零新增）——静态光标随文本流动已足「生成中」语义，零新动效零 reduced-motion 面）。
- **取消**：[停止] 按钮 = ai:cancel 频道（spec §5）；取消终态三分支纪律（0.16.4 视频下载终态三分支先例）：已收内容保留 + 断点处弱文本「已停止生成」（诚实披露——部分内容有阅读价值，不静默清除）+ 输入区恢复可发送。生成中再次发送 = [发送] 禁用（单飞纪律——一次一在途；[停止] 替代 [发送] 位，无双按钮歧义）。
- **思考态**：发送后至首 chunk 到达前 = 回答位轻文本「正在思考…」（loading ≠ empty 语义区分——ViewerEditor.tsx:328-329 注释口径同族；轻文本非 EmptyState）。

### 2.4 披露面设计（OQ4 口径：默认关闭 + 发送前披露）

三层披露（EARS「首次启用必须披露『内容将发送至你配置的端点』」+ 任务书「发送前披露」+ architecture §5 形态②「发送前请求预览披露」逐条落实）：

1. **设置启用披露**（启用时刻）：ai-enabled 行 form-hint 常驻——「启用后，问答内容将发送至你配置的端点——这是应用唯一的主动对外通道，仅在你主动提问时发生」定稿见 §2.7 文案表（EARS 核心句逐字 + 边界补充句）；checkbox 默认关（EARS「默认关闭」）。
2. **面板常驻微行披露**（发送前披露——每次发送时刻可见）：输入区上缘 micro 弱文本「问题与检索到的库内片段将发送至 {端点主机}」——{端点主机} = baseUrl origin（解析失败防御回落「你配置的端点」）；会话期常驻（非一次性——一次性卡片首发送后消失致后续发送零披露，弱于常驻微行；常驻 = 零交互成本恒在）。升级路径：若 S4 判定披露强度不足 → 首发送一次性披露卡（更强形态）登记附录 C-6。
3. **发送前请求预览**（PRD L197「每次发送前预览可展开」学习点）：设计侧以「常驻微行披露 + 来源区全量披露（回答后来源 = 实际检索内容事后可见）」承载披露意图；「发送前逐次可展开预览拼装请求」的实现面依赖提示词拼装透明度（归架构师），设计侧登记为 advisory 升级路径（附录 C-6）——不阻塞首版。

- **未配置引导态**（EARS「入口必须呈引导态而非报错」）：未启用或未填端点时面板 = EmptyState 引导态（§2.6 空态行；[打开设置] 按钮 = settingsOpen 既有链——app.settings 动作同族 commands.ts:566-572）；引导态下输入区隐藏（零发送面——不可用即不可见，防误触发送）。

### 2.5 交互

- **提问流**：输入 → Enter/[发送] → 用户消息行落定 + 披露微行在位 → 思考态 → 流式回答 → 终态（来源区 + [存为笔记] + 输入恢复）。提问期间输入区可继续键入（草稿不锁——发送后清空）。
- **来源行点击**：打开目标笔记 + 定位（locateIntent 复用——EARS「点击定位，locateIntent 复用」C48 先例 store.ts:710-720 同族；定位粒度 = 命中片段位置，数据面归架构师检索产出——无位置信息时退化为仅打开笔记，诚实退化登记）。点击后 AI 面板保持打开（互斥组语义——selectNote 不重置面板开合，C88 同款；会话与笔记解耦：切换笔记会话延续，RAG = 全库检索零语境失效）。
- **存为笔记**：显式动作 = note:create 既有链（标题公式与 C96 §3.3 同族——「AI 问答 · {日期时间}」？否——定稿：标题 = 首个用户问题前 20 码点截断 + 「（AI 问答）」后缀，C82「（复制）」括号后缀同族 + AI 生成标注哲学 C92「自动生成」同family；正文 = 会话消息流 Markdown 化拼装（用户问/AI 答分节）+ 来源链接行；落位归架构师动作层——设计侧锁语义与标题公式）；成功状态栏「已存为笔记」（run 一次性披露）；不自动打开新笔记（克制——阅读语境保持，扩展面登记）。
- **面板开合**：动作行按钮再击 = 关（激活态 btn-panel-active 视觉反馈）；Esc = 关（序表 aiPanel 层——焦点回还「AI」按钮，C88 相关按钮焦点回还同纪律 §4.6 P1 零顺延）；互斥组开其余 = 本面板收起（effect 反向）。
- **键盘**：输入 textarea Tab 可达；[发送]/[停止] Tab 序；来源行 Tab 序 + Enter 激活（button 语义）；消息区滚动键盘可达（面板内 Tab + 方向键流转——键盘全路径验收升级口径 uiux §6.2）。

### 2.6 状态五态（ai-native 5 态——spec L182 全覆盖）

| 态 | 设计 |
|---|---|
| 加载 | ① 思考态「正在思考…」（§2.3）；② 流式中 = 渐进渲染 + 光标 + [停止]；③ 面板打开即拉会话态（模块信号源——零 IPC 零加载） |
| 空 | ① 未配置/未启用 → EmptyState 引导态（message-square glyph lg +「AI 问答未启用」+「在设置中启用并配置端点；问答内容将发送至你配置的端点」+ [打开设置] btn-sm）；② 会话空（已配置零消息）→ EmptyState（message-square glyph lg +「问出你的第一个问题」+「可以就库内内容提问，回答将附库内来源引用」——零 actions 输入区在位即行动通道）；③ 回答零来源 → 「未检索到库内来源」弱文本（EARS 逐字——非面板空态，回答附属披露） |
| 错误 | 三分类（EARS「端点不可达/密钥无效/超时」）：回答位错误弱文本（form-hint-error 族「请求失败：{分类文案}」——端点不可达/密钥无效（请在设置中检查 API 密钥）/请求超时）+ [重试] btn-sm 内联同行（RelatedPanel 错误态同族）+ 状态栏分类披露（run() 中文不暴露技术细节）；流中断裂 = 断点错误态 + [重试]（重发该问）；错误分类判定面（HTTP 状态/超时信号 → 三分类映射）归实现层，设计侧锁三分类文案与重试入口 |
| 有值 | 消息流（用户泡 + 回答 + 来源区 + 终态动作行）——§2.2 布局 |
| 边界 | 超长回答（消息区 max-height 滚动 + 自动跟随底部：流式期视口随新内容滚动，用户上滚即暂停跟随、回底恢复——聊天面惯例，附录 C-7）；会话长度（单会话使用量有限零硬 cap——极端超长消息区滚动承载，内存面归实现）；输入空 no-op（trim 空发送禁用——同 captureFragment 空内容零副作用纪律）；IME 组合（组合同文 Enter 不发送）；单飞（生成中 [发送] 禁用）；笔记切换面板不关（§2.5）；编辑态面板让位会话存续（§2.1） |

### 2.7 文案表（定稿）

| 文案项 | 定稿文案 | 载体 |
|---|---|---|
| 面板头 | AI 问答 | 组头弱化四 token |
| 动作行按钮 | AI（title：显示 AI 问答面板 / 隐藏 AI 问答面板） | btn btn-icon + Icon message-square md |
| 命令面板动作 | label「AI 问答面板」；keywords ['AI','问答','提问','智能','ask','ai','chat']；group 动作；when 有选中且非编辑态 | commands.ts ai.ask（§6.1） |
| 思考态 | 正在思考… | 轻文本 |
| 流式光标 | （零文案——accent 静态块） | §2.3 |
| 停止按钮 | 停止 | btn-sm（[发送] 位状态切换） |
| 已停止 | 已停止生成 | 断点弱文本 |
| 零来源 | 未检索到库内来源 | text-faint micro（EARS 逐字） |
| 来源组头 | 库内来源 · {N} | micro 组头四 token |
| 存为笔记按钮 | 存为笔记 | btn-sm 纯文本 |
| 存为笔记成功 | 已存为笔记 | statusMessage（run 族） |
| 错误·端点不可达 | 请求失败：端点不可达 | form-hint-error + [重试] |
| 错误·密钥无效 | 请求失败：密钥无效，请在设置中检查 API 密钥 | form-hint-error + [重试] |
| 错误·超时 | 请求失败：请求超时 | form-hint-error + [重试] |
| 引导态·标题 | AI 问答未启用 | EmptyState title |
| 引导态·描述 | 在设置中启用并配置端点；问答内容将发送至你配置的端点 | EmptyState description |
| 引导态·动作 | 打开设置 | btn-sm（settingsOpen 既有链） |
| 会话空·标题 | 问出你的第一个问题 | EmptyState title |
| 会话空·描述 | 可以就库内内容提问，回答将附库内来源引用 | EmptyState description |
| 披露微行 | 问题与检索到的库内片段将发送至 {端点主机} | micro text-faint 常驻 |
| 设置分区标题 | AI 问答（可选 · 你配置的端点） | sidebar-title + settings-divider（分区位置 = MCP 服务之后） |
| 设置·启用行 | 启用 AI 问答（checkbox，默认关）+ form-hint「启用后，问答内容将发送至你配置的端点——这是应用唯一的主动对外通道，仅在你主动提问时发生。默认关闭，随时可关。」 | form-row（EARS 核心句逐字） |
| 设置·端点行 | 端点地址（placeholder「OpenAI 兼容端点地址，例如 http://127.0.0.1:11434/v1」——本地端点例证支持「用户自有硬件」叙事 prd.md L106）+ form-hint「OpenAI 兼容 chat 端点地址；仅在启用 AI 问答时使用。」 | form-row editor-input |
| 设置·模型行 | 模型名称（placeholder「模型标识，以你的端点文档为准」） | form-row editor-input |
| 设置·密钥行 | API 密钥（password 形态 + 显示/隐藏 + 清除三件——siyuan-token 同族 SettingsDialog.tsx:666-688；placeholder「已保存（不回显）· 输入新值可替换」/「未填写」）+ form-hint「密钥经系统安全存储加密后仅保存于本机；界面永不回显；绝不进入知识库目录、备份与同步。」 | form-row（safeStorage + 数据边界文案——spec §4 OQ4 口径） |
| SETTINGS_ROWS 登记 | ai-enabled/启用 AI 问答、ai-base-url/端点地址、ai-model/模型名称、ai-api-key/API 密钥——section「AI 问答」四行 | settings-search.ts 元数据表 |

### 2.8 token 引用（明暗双底映射）

全既有族零新色值：surface（面板底）/ bg-alt（用户消息泡）/ border + border-strong（面板发丝边框）/ radius-lg + radius-sm / shadow-lg / text + text-dim + text-faint（字阶三档）/ accent（流式光标 + 按钮激活态族）/ accent-strong（来源链接下划线内链语汇——wiki-link 同族）/ accent-softer（键盘当前项高亮——history-item-active/related-item-active 同族，交互瞬态零常驻配额）/ form-hint-error（错误态）/ 组头弱化四 token / --space 刻度 / --layout-outline-width（240px 同槽位族复用）。**暗色**：零新颜色 token → 暗色分区零改动全族自动适配（accent 暗值 #2dd4bf 系既有；bg-alt/accent-softer 暗值既有；COLOR_TOKENS 名单零改动）。流式光标 = accent（暗底提亮档自动随）。

### 2.9 a11y

- **容器语义**：面板 role="region" aria-label「AI 问答」；消息流容器 role="log"（聊天面惯例——终态单面播报纪律：流式过程零播报、回答终态弱文本可读；播报粒度实现面自由，设计侧锁「状态变化有文本通道」）。
- **键盘全路径**（uiux §6.2 升级口径——新面板 P1 欠账零顺延）：入口可达（动作行按钮 Tab + 命令面板 ai.ask 双入口）；面板内 Tab 序（来源行/存为笔记/输入 textarea/发送停止按钮）+ 方向键滚动承载；当前项高亮（来源行键盘态 = accent-softer 浅染 related-item-active 同族）；Esc 关闭 + 焦点回还「AI」按钮（lib/ai-panel 关闭通道承载——C88 同纪律）。
- **双通道**：思考态/错误/零来源/已停止全为文本通道（不靠光标或颜色单通道）；生成中 = [停止] 按钮形态（形状通道）+ 光标（视觉辅助）。
- **图标**：message-square 装饰面 aria-hidden（EmptyState 容器 aria-hidden 既有 + Icon 装饰双模缺省）；动作行按钮 title + 文本双全。
- **浮层纪律**：零自建 window Esc 监听（closeTopLayer aiPanel 层——序表插位 §11）；z-index 45 阶梯登记注释随代码落地（link-panel/related-panel 同阶梯惯例）。

### 2.10 暗色

零新颜色 token；暗值全既有（§2.8）；暗色分区零改动；COLOR_TOKENS 零改动。走查面：消息泡 bg-alt 对 surface 面板底明暗双底可辨（次级表面分层既有语汇 uiux §3.2）；光标 accent 暗底对比既有（主色暗底约 8:1——global.css L206 注释口径）。

### 2.11 窄窗防御

- 240px 槽位 960px 容纳算式在位（§2.1——420 ≥ 264）；面板 max-height calc 既有（视口收敛）。
- 消息行 min-width:0 + 标题 ellipsis（来源行）/ 回答文本自然折行（CJK 逐字折行承载 + 长拉丁词 break-word——overflow-wrap 既有 markdown 族口径）。
- 输入区 textarea 宽随面板；按钮行 flex + nowrap（[发送]/[停止] 短标签零竖排风险）；披露微行自然折行（内容行）。
- 面板头「AI 问答」nowrap（短文本无逐字竖排风险——批 2 §3.8 同口径）。

### 2.12 图标面

- **新名登记建议 1 枚：message-square**（语义：对话/问答——AI 入口按钮 + 引导态/会话空 EmptyState glyph；落点：动作行按钮 md 20px + EmptyState glyph lg 24px 同名两档两用——history「同名两档两用」先例 icon-paths-core.ts:29-32 同族；来源集：Tabler Icons（MIT）message 形 / Lucide（ISC）message-square 原生名——vendoring 三行注释（name/语义/来源集与许可）随条目，批 1/批 2 先例体例）。**禁自行落入 icon-paths——登记建议归编排者授权流程，施工面归迭代**（任务书纪律）。
- **既有名复用**：零（本特性无 close 钮——§2.2 裁定；发送/停止/重试/存为笔记全纯文本按钮——密度纪律，TemplateDialog/SlashMenu 零图标先例同族）。
- **AI 模板味双守**：禁 sparkle/星芒/魔法棒形（uiux §4.10 特别条款 + P0-2 邻接）；禁紫青系配色（uiux §3.4——全族 teal 既有）。
- **预算核算**：批 3 新增 1 枚 ≤ uiux §4.10 每批约 5 枚纪律达标（余 4 枚——C96/C109/C102 零新增面 §3.11/§4.10/§5.10）。icon-paths 行数面：message-square 落 icon-paths-core.ts（动作行/控件族——批 2 拆分四文件后 per-file 余量充足，零拆分触发 §7.3）。

---

## 3. C96 AI 选区处理（摘要/扩写/翻译/自定义）

**七要素映射**：布局与入口（菜单形态）= §3.1-§3.2；结果卡与落地三态 = §3.3；替换确认框 = §3.4；交互（写语义分面）= §3.5；状态五态 = §3.6；文案表 = §3.7；token = §3.8；a11y = §3.9；暗色 = §3.10；窄窗防御 = §3.11；图标面 = §3.12。

### 3.1 选区动作菜单（触发与形态）

- **触发**：阅读区（markdown-body 渲染面选区——组件级 selectionchange/mouseup 观察，零 window 级 Esc 监听共享约定）+ 编辑区（MarkdownEditor textarea 选区——组件级）。选区成立（非空）即浮现菜单；选区塌缩（用户点击他处/选择清除）= 菜单自动关闭（瞬态面自清——非显式关闭纪律仅适用结果卡 §3.3）。
- **菜单形态**：浮层（菜单类非模态——SlashMenu 同族先例：面板族配方 surface + 1px border + radius-lg + shadow-lg + z-index 45 阶梯 + 入场 kb-rise-sm-in/kb-fade-in 两档既有二选零新动效）。
- **锚定**：阅读区 = 选区矩形锚定（range.getBoundingClientRect——选区末端附近 + viewer 区域 clamp + 下方空间不足翻转上方）；编辑区 = 编辑容器下挂（textarea 底缘附着——SlashMenu 同形零光标像素计算）。锚定计算实现面 = 前端自由（fixed/absolute 两先例族——HoverPreviewCard/link-panel），设计侧锁语义：**不超视口区域 + 不遮挡选区（阅读区）/输入行（编辑区）**。
- **菜单内容**：四行纯文本动作——摘要 / 扩写 / 翻译 / 自定义指令…（template-item 族单行形态——名称行无摘要微行，动作菜单密度；行 = template-item 同族 hover bg-hover + 键盘高亮 accent-softer 浅染——SlashMenu 高亮同族）。**自定义指令…** 行选中 → 菜单变换为输入形态（输入框展宽至结果卡同族宽度——容器宽度即时变换零动画密度纪律；editor-input 单行 + placeholder「输入指令，例如：改写成更口语的语气」；Enter 确认 / Esc 回菜单清空输入）。
- **键盘**：菜单开 = ArrowUp/Down roving（高亮随动）+ Enter 选中 + Esc 关闭（选区保留——重选或点击再现）；IME 守护（组合同文键不触发选中）。
- **零阈值裁定**：任意非空选区可触发（含双击词选——菜单随选区浮现为 Notion AI/Obsidian Copilot 选区菜单同族惯例；塌缩即关天然防残留）。附录 C-8 登记。

### 3.2 结果卡（同一浮层状态机：菜单 → 处理中 → 结果）

- **状态机承载**：lib/selection-ai.ts 模块级信号源 + 组件状态机（ADR-003 档一——菜单/结果卡为同一作用域浮层族；选区快照 = 模块态瞬态档）。菜单选中动作 → 同锚位变换为结果卡（零跳变——锚位稳定）。
- **结果卡结构**：

```
[卡头]    组头「AI 结果 · {动作名}」（micro 组头四 token）+ 状态微行「预览 · 未改动原文」
          （micro text-faint——处理中与终态常驻，至落地动作发生；默认不改原文视觉暗示①）
[正文区]  max-height 收敛 + 内部滚动（结构字面量 ⑥豁免）；Markdown 增量渲染同栈（C95 §2.3 同口径
          ——流式光标 accent 静态块；思考态「正在思考…」轻文本）
[动作行]  终态出现：[插入为新笔记] [复制] [替换选区] 三枚 btn-sm 纯文本 + 关闭 x（btn btn-icon btn-sm
          ——Icon x 既有名 + title「关闭」+ aria-label 双全）；处理中行 = [停止] btn-sm（ai:cancel 同频道）
```

- **落地三态与按钮层级**（EARS「插入为新笔记/替换选区（必须显式确认）/仅预览」）：① **插入为新笔记** = note:create 既有链（标题公式见 §3.3）；② **替换选区** = 显式确认框（§3.4——默认不改原文视觉暗示②双保险）；③ **仅预览** = 缺省姿态——卡即预览面，关闭（x/Esc/落地任一）= 零写入。**按钮层级裁定**（附录 C-9）：三枚全 btn-sm 中性零 primary——① 默认不改原文纪律（SurfSense「your original is never changed」学习点 prd.md L198）下无大面积主按钮诱导写入动作；② 插入为新笔记 = 零风险增量动作与替换等权呈现即可；③ 替换选区置末位（远离误点 + 末位 = 「需谨慎」位置暗示）+ title「用 AI 结果替换原文中的选中内容（需确认）」。
- **关闭纪律**：结果卡 = 显式关闭（x 按钮 + Esc——结果为用户触发的产出，选区塌缩不自动销毁与菜单态区分：菜单随选区、卡随显式）；点击卡外不关（防误丢——登记附录 C-10）。
- **Esc 层序**：selectionAi 层（浮层组末——slashMenu 之后 §11）：菜单态 Esc = 关菜单（选区保留）；结果态 Esc = 关卡；二次 Esc 落次层。

### 3.3 插入为新笔记（落地①语义定稿）

- **标题公式**：「{源笔记标题}（AI {结果名}）」——结果名映射：摘要→摘要 / 扩写→扩写 / 翻译→翻译 / 自定义指令→结果。例「MCP 权限管控（AI 摘要）」。理由：C82「（复制）」括号后缀先例（duplicateCurrentNote title 公式）+ AI 生成标注哲学（C92「自动生成」标注同族——产出物来源诚实披露）。标题冲突 = 既有 title-collision 族承载（零新机制）。
- **正文结构**：首行来源披露「> 来源：[[{源笔记标题}]]」（wiki-link 形态——双链族天然反链；**零新 front-matter 键**——OQ7 复核面回避，附录 C-11）+ 空行 + 结果正文（Markdown）。
- **落地后**：状态栏「已插入为新笔记」（run 一次性披露）+ 结果卡关闭 + 不自动打开新笔记（克制——阅读语境保持；扩展面登记）。编辑区语境下插入 = 同链（note:create 不触碰草稿——draft-guard 语义零干扰）。

### 3.4 替换选区确认框（落地②——显式确认，模态）

- **形态**：aiReplaceConfirm——modal 家族（renameConfirm 同形 RenameConfirmDialog.tsx:32-93 先例：modal-mask + modal + modal-title + form-row + modal-actions）；overlayOpen 名单 +1（模态纪律）。
- **结构与文案**（确认面文案与按钮层级——任务书要求项）：

```
[modal-title]  替换选区
[form-row]     form-hint 影响说明：「将用 AI 结果替换原文中选中的 {N} 个字。此操作直接写入笔记，请确认。」
               原文摘录块（bg-alt 容器 + form-hint 同族字号 + max 2 行 clamp——被替换内容可见）
               结果摘录块（同形态——替换后内容首 2 行预览；「所见即所换」双块对照）
[modal-actions] [取消] btn ｜ [替换选区] btn btn-primary 右置
```

- **按钮层级**：[替换选区] = btn-primary 右置（renameConfirm「btn-primary 右置」先例逐字承用——确认框内用户已选定动作即 primary；确认框本身 = 第二重保险）；[取消] = 缺省焦点位（Esc = 取消语义——renameConfirm 同款）。
- **任务锁**：写入运行中（note:update mtime 乐观锁在途）= 按钮禁用「替换中…」+ 遮罩/Esc 不关（renameConfirm running 同纪律）。
- **写入语义**（阅读区面——§3.5）：fresh 读取（readWithMtime）+ 选区文本首次出现精确匹配定位 + 替换 + update（乐观锁）；定位失败（原文已被用户改动）= 降级披露「原文已变化，未找到选中内容」+ 卡错误态（不强替换——诚实纪律）。CONFLICT = 既有族状态栏披露（messageOf 中文）。

### 3.5 交互（落地写语义分面——登记附录 C-12）

- **阅读区面**：替换 = 即时写路径（note:update——确认框 + 乐观锁 + CONFLICT 既有族；§3.4）；插入 = note:create 增量（§3.3）。
- **编辑区面**：替换 = 草稿文本替换（textarea selectionStart/End 快照手术——**不自动保存**，用户经既有保存链路决策；draft-guard 脏检查覆盖）；插入 = note:create 增量（同阅读区）。两面写语义差异如实登记：编辑区 = 草稿面保存用户决策，阅读区 = 即时写路径 + 确认 + 乐观锁。
- **管线复用**（EARS「复用 C95 管线流式处理」）：ai:ask/ai:cancel/ai:stream 同频道族（载荷差异 = 选区上下文 vs 会话消息——契约面归架构师 §5 登记「in: 消息+上下文选择」口径内）；流式渲染/错误三分类/取消终态三分支 = C95 §2.3/§2.6 同口径零双标。
- **选区文本口径**：阅读区 = 渲染面可见文本（用户所见即所得意图——WYSIWYG）；编辑区 = textarea 原文（源文本）。两面各取「可见文本」（附录 C-13）。选区长度零 cap（检索上下文 = 选区全文；提示词拼装截断策略归架构师）。

### 3.6 状态五态

| 态 | 设计 |
|---|---|
| 加载 | 菜单态零加载（静态四行）；处理中 = 思考态「正在思考…」+ 流式渐进（§3.2） |
| 空 | 模型返回空内容 = 边界弱文本「模型返回了空内容」+ [重试] btn-sm 内联（RelatedPanel 错误态重试内联同族）——非 EmptyState（浮层紧凑面轻文本纪律 C92 附录 C-3 口径） |
| 错误 | 三分类同 C95 §2.6 同族（form-hint-error + [重试] + 状态栏分类披露）；选区失效降级（§3.4 定位失败文案）；重试 = 以原选区快照重发 |
| 有值 | 结果卡（正文 + 落地动作行） |
| 边界 | 超长选区（零 cap——正文区滚动承载）；超长结果（max-height 滚动）；IME 组合守护；选区塌缩菜单自关/卡保留（§3.2）；跨代码块/媒体选区（渲染面文本口径 §3.5）；编辑区替换后未保存退出 = draft-guard 脏检查既有链 |

### 3.7 文案表（定稿）

| 文案项 | 定稿文案 | 载体 |
|---|---|---|
| 菜单行 | 摘要 ｜ 扩写 ｜ 翻译 ｜ 自定义指令… | template-item 族单行 |
| 自定义输入 placeholder | 输入指令，例如：改写成更口语的语气 | editor-input |
| 结果卡头 | AI 结果 · {动作名} | micro 组头四 token |
| 默认暗示微行 | 预览 · 未改动原文 | micro text-faint（处理中+终态常驻） |
| 思考态 | 正在思考… | 轻文本（C95 同族） |
| 停止/已停止 | 停止 ｜ 已停止生成 | btn-sm ／ 断点弱文本（C95 同族） |
| 落地按钮 | 插入为新笔记 ｜ 复制 ｜ 替换选区（title：用 AI 结果替换原文中的选中内容（需确认）） | btn-sm ×3 + 关闭 x |
| 插入成功 | 已插入为新笔记 | statusMessage |
| 空结果 | 模型返回了空内容 | 弱文本 + [重试] |
| 确认框标题 | 替换选区 | modal-title |
| 确认框说明 | 将用 AI 结果替换原文中选中的 {N} 个字。此操作直接写入笔记，请确认。 | form-hint（阅读区面）；编辑区面变体「将替换草稿中选中的 {N} 个字，保存后生效。」 |
| 确认框按钮 | 取消 ｜ 替换选区（btn-primary 右置） | modal-actions |
| 替换成功 | 已替换选中内容 | statusMessage |
| 定位失败 | 原文已变化，未找到选中内容 | 卡错误弱文本（form-hint-error 族） |
| 错误三分类 | 同 C95 §2.7（端点不可达/密钥无效/超时） | form-hint-error + [重试] |

### 3.8 token 引用（明暗双底映射）

全既有族零新色值：面板族配方（菜单/卡容器——SlashMenu/link-panel 同配方）、template-item 族（菜单行）、bg-alt（摘录块/高亮浅染族）、accent-softer（键盘高亮——SlashMenu 高亮同族交互瞬态零常驻配额）、form-hint-error（错误/空结果）、text 字阶、micro 组头四 token、radius-lg/radius-sm、shadow-lg、editor-input（自定义输入/摘录块内文本）、btn-primary（确认框替换钮——modal 面惯例）。**暗色**：零新颜色 token 全族自动适配；COLOR_TOKENS 零改动。

### 3.9 a11y

- **菜单语义**：role="listbox" aria-label「选区 AI 操作」+ option 行 aria-selected（SlashMenu 同族）；textarea aria-activedescendant 增强通道同口径。
- **结果卡语义**：role="region" aria-label「AI 结果」；正文终态弱文本（空结果/错误/已停止）文本通道完整；落地按钮 = button 语义（title 双全——替换选区 title 携带「需确认」语义）。
- **键盘全路径**：选区（键盘 Shift+方向键亦可达——选区触发即键盘可达，零命令面板动作之可达性论证 §6.2）→ 菜单 Arrow/Enter → 结果卡 Tab 序（落地按钮 + 关闭 x）→ Esc 关卡焦点回还触发选区语境（无单一触发元素——焦点回还阅读区/编辑区容器，登记）。
- **双通道**：默认不改原文 = 文本微行（「预览 · 未改动原文」）+ 按钮层级（无 primary 诱导）双通道；错误/空全文本通道。
- **浮层纪律**：零自建 window Esc 监听（closeTopLayer selectionAi 层）；确认框 Esc = 取消语义（renameConfirm 同款）。

### 3.10 暗色

零新颜色 token；暗值全既有；暗色分区零改动；COLOR_TOKENS 零改动。

### 3.11 窄窗防御

- 菜单：宽随内容 + max-width 收敛（绝对定位面板锚定先例 uiux §7.3.6）；行文本 nowrap（四字动作名零竖排风险）。
- 结果卡：max-width 收敛（结构字面量——960px 阅读区 420 容纳：卡宽 ≤ 360 + 锚定 clamp 双保险）；正文 min-width:0 + 长词 break-word；动作行 flex-wrap（三按钮 + x 整块折行防御——Bug #4 控件组整块折行口径）；摘录块 max 2 行 clamp。
- 确认框：modal 480px 既有 + 摘录块折行承载。
- 阅读区选区矩形锚定 clamp 至 viewer 区域（不超视口——§3.1）。

### 3.12 图标面

**零新增图标名**：菜单行纯文本（TemplateDialog/SlashMenu 零图标先例同族）；结果卡关闭 = x 既有名复用（HitPreviewPanel 关闭先例）；落地/停止/重试全纯文本。**icon-paths 行数面**：批 3 仅 C95 message-square 一枚（§2.12）——本特性零增量。

---

## 4. C109 网页剪藏快照

**七要素映射**：布局与入口（双入口裁定）= §4.1-§4.2；交互与任务锁 = §4.3；状态五态 = §4.4；文案表 = §4.5；token = §4.6；a11y = §4.7；暗色 = §4.8；窄窗防御 = §4.9；图标面 = §4.10；数据源边界登记 = §4.11。

### 4.1 入口（裁定 + 理由）

- **主入口 = 命令面板动作 clip.open**（spec §7「topbar 收藏链接旁路/命令面板」双入口之一；topbar 零新增 D8 纪律——剪藏对话框不开 topbar 按钮）。label「网页剪藏」；keywords ['剪藏','网页','快照','抓取','正文','clip','web','snapshot']；group 动作；when 恒可见（无选中守卫——剪藏与当前笔记无关）。
- **次入口 = 收藏链接旁路**（「topbar 收藏链接旁路」执行口径裁定——附录 C-14）：LinkCollector（topbar「收藏链接」按钮打开的既有模态）modal-actions 增 [剪藏为笔记] btn——视觉序 [取消] [剪藏为笔记] [保存链接 btn-primary 右置]（RenameConfirm 三按钮序先例）。**移交语义**：点击 = 关闭收藏链接对话框 + 打开剪藏对话框 URL 预填（**不自动抓取**——网络行为须用户第二次显式确认，「用户触发抓正文」EARS 口径；URL 已由用户粘贴于收藏链接框 = 意图明确但抓取时点显式化）。
- **裁定理由**：旁路落点 = 对话框内部（非 topbar 新按钮——D8 零违反）；「旁路」语义 = 从收藏链接功能面分流至剪藏（两特性数据面相邻：C02 元数据级 vs C109 正文级——prd.md L199 去重论证同源）；单模态面纪律（移交即关原框零堆叠——overlayOpen 同刻仅一数据入口模态）。备选读法（topbar 按钮长按/右键菜单）否决：平台惯例无据 + topbar 交互面扩张。

### 4.2 剪藏对话框布局（modal-wide 620px——既有变体 SettingsDialog.tsx:403 先例）

```
[modal-title]  网页剪藏
[URL 行]       form-row：form-label「网页地址」+ editor-input（placeholder「https://…」min-width:0）
               + [抓取] btn（form-inline 同行；Enter = 抓取；抓取中 busy「抓取中…」禁用）
[披露行]       form-hint「抓取将访问目标网站；正文内容将保存为知识库笔记。」（用户显式网络行为披露——
               architecture §5 清单①口径：现存对外网络行为均用户显式触发）
[预览区]       抓取结果分流（§4.4 五态）：
               · 默认（未抓取）：引导轻文本「输入网页地址并点击抓取，正文预览将显示在这里」
               · 加载中：轻文本「正在抓取网页…」
               · 成功：标题行（form-row：form-label「笔记标题」+ editor-input——默认 = 页面标题可提取值，
                        用户可改）+ 来源行（form-hint micro：来源链接 URL 文本 ellipsis + title 全量——
                        来源披露面）+ 正文预览（markdown-body 族既有管线渲染——WYSIWYG「笔记将有的样子」；
                        max-height 收敛 + 内部滚动——modal 86vh 族）+ 媒体本地化提示行（form-hint micro
                        「正文含 {n} 张图片，保存时将本地化到媒体目录」——n≥1 渲染，n=0 零噪音；C10 管线复用披露）
               · 抓取失败（网络类）：错误态（form-hint-error「抓取失败：{原因中文}」+ [重试] btn-sm 内联）
               · 提取失败（正文类）：降级卡（alert-triangle sm 行内前缀——ImportDialog.tsx:215 先例 +
                        form-hint-error 族「正文提取失败，将降级为链接收藏：仅保存标题与描述元数据」
                        + [保存链接收藏] btn + [重试] btn-sm）
[诚实披露行]   form-hint「首版支持常见文章页结构；复杂排版可能提取不全。」（EARS 首版诚实披露——常驻）
[modal-actions] [取消] btn ｜ [保存为笔记] btn btn-primary 右置（未抓取/无预览时禁用；保存中 busy 禁用）
```

- **宽度裁定**：modal-wide 620px（既有类零新 token）——正文预览面宽度需求（标准 480px 阅读预览局促；620px 先例在位 SettingsDialog）。
- **两类失败分态**（EARS 逐字落实）：抓取失败（网络类——DNS/连接拒绝/超时）= 错误态 + 重试；提取失败（抓到但正文提取不出）= **降级卡**（C02 元数据行为——「不得丢内容不得报错崩溃」：降级保存链接收藏 = 标题/描述元数据不劣化既有能力）。[保存链接收藏] = C02 link 笔记路径（note:create type link——LinkCollector 同链）。
- **保存成功**：对话框关闭 + statusMessage「已剪藏保存为笔记」（run 一次性披露）+ 列表 watcher 刷新；不自动打开新笔记（克制——扩展面登记）。降级保存成功：关闭 + statusMessage「正文提取失败，已保存为链接收藏」（诚实）。

### 4.3 交互与任务锁

- **任务锁语义**（spec §7「overlayOpen 登记+任务锁语义」）：抓取中/保存中 = busy（按钮禁用 + 遮罩点击不关 + Esc 不关——exportDialog/importDialog 同款纪律；closeTopLayer clipDialog 层经动作关闭保留锁语义）。
- **URL 校验**：格式非法（非 http/https）= 近场 form-hint-error「地址格式无效」不发网络请求（url-sanitize 既有 lib + kbSafeUrlTransform 白名单口径——危险协议阻断纪律 0.13.0 教训）；合法即抓取。
- **Esc**：非 busy = 取消语义（关框——意图随框清除，无草稿保留诉求：URL 重输成本低）；busy = 不关（任务锁）。
- **重复剪藏**：同 URL 重复剪藏 = 各建新笔记（标题冲突既有族承载——零去重机制首版；扩展面登记）。

### 4.4 状态五态

| 态 | 设计 |
|---|---|
| 加载 | 抓取中 = 预览区轻文本「正在抓取网页…」+ [抓取]/[保存为笔记] 禁用「抓取中…」（loading ≠ empty——引导轻文本与加载轻文本语义区分） |
| 空 | 未抓取 = 引导轻文本（对话框紧凑面轻文本纪律——TemplateDialog 空态先例；EmptyState 52px 容器不引入模态对话框） |
| 错误 | 两类分态（§4.2）：网络类错误态 + 重试；正文类降级卡 + 双按钮（保存链接收藏/重试）——状态栏分类披露经 run() 中文 |
| 有值 | 预览（标题行 + 来源行 + 正文渲染 + 媒体提示行）+ [保存为笔记] 使能 |
| 边界 | URL 非法近场校验；超长正文预览区滚动（modal 86vh 族）；非文章页（论坛/首页）提取质量 = 诚实披露行覆盖 + 降级路径兜底；同源相对链接媒体（本地化管线 C10 面——归实现层）；图片加载失败（预览期远程图）= markdown-body img 既有失败面零特殊处理 |

### 4.5 文案表（定稿）

| 文案项 | 定稿文案 | 载体 |
|---|---|---|
| 对话框标题 | 网页剪藏 | modal-title |
| URL 行 | 网页地址（placeholder「https://…」）+ [抓取] | form-row + editor-input + btn |
| 披露行 | 抓取将访问目标网站；正文内容将保存为知识库笔记。 | form-hint |
| 引导轻文本 | 输入网页地址并点击抓取，正文预览将显示在这里 | 预览区默认态 |
| 加载轻文本 | 正在抓取网页… | 预览区加载态 |
| 抓取失败 | 抓取失败：{原因中文} + [重试] | form-hint-error + btn-sm |
| 降级卡 | 正文提取失败，将降级为链接收藏：仅保存标题与描述元数据 + [保存链接收藏] [重试] | alert-triangle 前缀 + form-hint-error 族 |
| 媒体提示 | 正文含 {n} 张图片，保存时将本地化到媒体目录 | form-hint micro（n≥1） |
| 诚实披露 | 首版支持常见文章页结构；复杂排版可能提取不全。 | form-hint 常驻 |
| 动作 | 取消 ｜ 保存为笔记（btn-primary 右置） | modal-actions |
| 成功 | 已剪藏保存为笔记 | statusMessage |
| 降级成功 | 正文提取失败，已保存为链接收藏 | statusMessage |
| URL 非法 | 地址格式无效 | form-hint-error 近场 |
| 旁路按钮 | 剪藏为笔记（LinkCollector modal-actions——title「以网页正文快照保存为笔记」） | btn |
| 命令面板动作 | label「网页剪藏」；keywords 六枚见 §4.1；group 动作；when 恒可见 | commands.ts clip.open（§6.1） |

### 4.6 token 引用（明暗双底映射）

全既有族零新色值：modal-mask/modal/modal-wide/modal-title/modal-actions（modal 家族）/ form-row/form-label/form-hint/form-hint-error/editor-input/btn/btn-sm/btn-primary（form 与按钮族）/ markdown-body 渲染族（正文预览——C86/C87 同栈）/ bg-alt（摘录类容器如需）/ --space 刻度 / radius 族。图标 alert-triangle 既有名复用（零新增）。**暗色**：零新颜色 token；modal/form/markdown-body 暗值既有；暗色分区零改动；COLOR_TOKENS 零改动。

### 4.7 a11y

- **对话框语义**：modal-mask + modal 既有（焦点圈定/遮罩点击关——任务锁期遮罩点击不关）；modal-title 可访问名；URL 输入 label 关联（form-label 既有形态）。
- **键盘全路径**：URL 输入 → Enter 抓取；[抓取]/[重试]/[保存链接收藏]/[保存为笔记]/[取消] Tab 序 + Enter 激活；Esc 取消语义（busy 期任务锁不关——按钮终态后 Esc 可达）；焦点回还触发元素（palette 动作执行先关面板再 run——CommandPalette execute 既有语义）。
- **双通道**：抓取中 = 按钮文案「抓取中…」（文本）+ 禁用态（形状）；失败/降级全文本通道（alert-triangle 为前缀装饰 aria-hidden——ImportDialog 同族）。
- **浮层纪律**：零自建 window Esc 监听（closeTopLayer clipDialog 层——工具对话框族段插位 §11）；overlayOpen +1。

### 4.8 暗色

零新颜色 token；暗值全既有；暗色分区零改动；COLOR_TOKENS 零改动。走查面：markdown-body 预览明暗双底（阅读管线既有走查口径）+ modal 家族暗值。

### 4.9 窄窗防御

- modal-wide 620px ≤ 960px 窗（居中 + modal max-height 86vh 滚动既有）；1024 档 620 容纳余量充足。
- URL 输入 min-width:0 + [抓取] 按钮 nowrap（按钮组整块——Bug #4 口径）；来源行 URL ellipsis + title 全量。
- 正文预览 max-height 收敛 + 内部滚动（长文不撑破模态）；媒体提示/披露行自然折行（内容行）。
- 降级卡双按钮 flex-wrap（整块折行防御）。

### 4.10 图标面

**零新增图标名**：alert-triangle 既有名复用（降级/错误前缀——ImportDialog.tsx:215 先例同站点语义族）；其余全文本形态（对话框纪律）。

### 4.11 数据源边界登记（UI 容器 = 本节；管线归架构师）

任务书口径「数据来源边界待架构师定，你给 UI 容器设计」——设计侧交付 = §4.2 容器结构 + §4.4 五态 + §4.5 文案；抓取/提取管线归架构师面（spec §5 契约已登记：clip:fetch / clip:save 频道——in: url → out: 提取正文 Markdown+媒体；save: 落笔记）。设计侧约束声明：① 预览渲染零新渲染栈（markdown-body 既有管线——0.13.0 消毒白名单纪律：远程图 http/https 白名单内既有，危险协议仍阻断）；② 媒体本地化时点 = 保存时（C10 导入管线复用——预览期远程图直载为浏览器既有行为）；③ 首版提取质量诚实披露常驻（§4.2）。

---

## 5. C102 全局收集窗（托盘+独立小窗）

**七要素映射**：布局与入口（托盘/小窗形态裁定）= §5.1-§5.2；交互语义 = §5.3；状态五态 = §5.4；文案表 = §5.5；token = §5.6；a11y = §5.7；暗色 = §5.8；窄窗适配 = §5.9；图标面 = §5.10。

### 5.1 托盘设计

- **托盘图标**：应用图标（既有构建资源——electron-builder 图标资产，主进程 nativeImage 加载；**零新渲染层图标名**——托盘图标非 Icon 组件消费面，主进程资产）。
- **左键**：切换收集小窗（显示+聚焦 / 隐藏——托盘primary 目的 = 收集，Quick Assistant 心智学习点 prd.md L200 Cherry「Quick Assistant」）。
- **右键菜单**（原生 Menu 文本项——Windows 惯例）：显示主窗口 ｜ 快速收集 ｜ 打开收件箱 ｜（分隔）｜ 退出。
  - 「显示主窗口」= 主窗显示+聚焦（既有窗口面）；「快速收集」= 同左键切换；「打开收件箱」= 主窗显示聚焦 + note.openInbox 同动作（store 动作层同源——openInboxNote 既有，store.ts:1170-1179）；「退出」= 复用既有退出链（close 拦截/首段握手 C75 纪律零改动——**新入口面不绕过既有链路**，BugFix #2 教训：关闭入口面扩展须全路径穷举审计，附录 C-15 登记）。
- **注册失败降级**（EARS「降级路径+披露（平台差异）」）：托盘注册失败 = 主窗 statusMessage 一次性 info「系统托盘注册失败，全局收集不可用；应用内 Ctrl+J 快速收集仍可用」+ 托盘面零呈现；全局快捷键注册与托盘注册独立面——双失败时应用内浮层（C44 既有）兜底零功能死路。
- **默认启用**：首版托盘+快捷键+小窗默认启用（spec C102 验收口径 = 能力面非可选面）；设置禁用行/快捷键自定义 = 扩展面登记（附录 C-16 advisory——用户诉求驱动后续批）。

### 5.2 收集小窗（次级 BrowserWindow——同进程，单实例锁纪律）

- **窗口参数**（主进程结构常量——非 CSS token，§0.1 口径）：默认 420×320；min 340×240；alwaysOnTop true（**置顶**——任务书口径：收集面随时可用，Quick Assistant 形态）；skipTaskbar false（任务栏可恢复性——误关兜底）；resizable true（长文本粘贴面）；title「快速收集」；首次打开 = 屏幕居中（首版零 bounds 记忆——C78 主窗记忆不扩展，扩展面登记）。
- **圆角裁定**（附录 C-21）：标准窗口边框——圆角 = 系统行为（Win11 系统圆角 / Win10 直角，平台差异诚实披露同托盘族）；**不采 frameless 自定义 chrome**（WM_CLOSE 四面审计 + 拖拽区 + 自定义按钮纪律成本 vs 视觉收益不成比例——BugFix #2 握手卡死教训同族风险面；frameless 圆角形态 = 扩展面登记）。
- **内容布局**（单列——340px 窄面适配，§5.9）：

```
[textarea]   flex:1 —— placeholder「想到什么，随手记下…」（QuickCaptureOverlay 占位文案同源单源
             ——QuickCaptureOverlay.tsx:45 同文案零漂移）；autofocus（每次显示即聚焦——零摩擦捕获）
[动作行]     flex 右对齐：提示微行「Ctrl+Enter 收集」（micro text-dim）+ [收集] btn-primary
[状态行]     micro —— 成功「已收集」（清空输入——连续捕获心智）/ 失败近场 form-hint-error
             「收集失败，输入已保留：{原因中文}」（失败不丢输入红线同族）/ 默认「收集内容将追加到收件箱笔记」
             （收件箱语义提示——幂等追加 C44 同源）
```

- **与主窗视觉一致性**：同一 global.css 栈 + 同一 token 体系 + 主题读 config.theme.mode → data-theme 同源（**明暗双底全适配**——窗口面与主窗零视觉漂移；quick-capture 族/btn 族/form-hint 族既有消费）。
- **形态学习点吸收**（Flomo/Cherry 心智，prd.md L200——吸收不吹捧）：零摩擦捕获（无格式无排版无分类——单输入面 + 一键收集）；连续捕获（成功清输入保持聚焦——QuickCaptureOverlay Enter 即录先例 store.ts:1131 同纪律）；输入保留失败不丢（C44 红线同族）。

### 5.3 交互语义

- **提交**：Ctrl+Enter 或 [收集] 按钮 = captureFragment 同源链（store.ts:1137-1161——收件箱幂等追加语义 C44 复用：INBOX_TITLE pickDailyNote 命中 → readNote fresh + appendCaptureLine + updateNote（mtime 乐观锁）；未命中 → note:create body 直接携带；EARS「幂等追加收件箱语义」逐字落实）。小窗渲染面若复用 store bundle 则 captureFragment 直用；若独立最小渲染面则 IPC 直链同语义（实现面自由，语义同源锁定——设计侧约束）。
- **Enter 语义**：小窗 textarea 多行面——Enter = 换行（多行惯例，与 overlay 单行 Enter 即录语义区分——双表面分工登记附录 C-17）；Ctrl+Enter = 收集；[收集] 按钮 = 同 Ctrl+Enter。
- **Esc 语义**：Esc = 窗口隐藏（**输入保留**——草稿连续性：误关保护；hide/show 不清空；收集成功清空 = 连续捕获；失败保留 = 不丢红线）。全局快捷键再按 = 切换显示（聚焦）。
- **草稿连续性裁定**：hide 保留输入（与 overlay「打开即清残留」不同办——overlay 为应用内瞬态面零草稿诉求，小窗为系统级常驻收集面草稿价值高；登记附录 C-17）。
- **单实例锁纪律**（EARS 逐字）：同进程次级 BrowserWindow——不得起第二实例进程（主进程面约束，设计侧登记；endgame「单实例锁下第二实例秒退」教训适用——测试面 CDP 口径按 spec §11 #5）。
- **零命令面板动作**（§6.2 裁定）：note.capture（mod+j overlay）/note.openInbox 既有复用零改动；小窗唤起面 = 托盘左键/菜单 + 全局快捷键（系统级面——命令面板为应用内面，分工清晰）。双表面共存分工：应用内浮层（前台速记）vs 系统小窗（非前台收集）——语义同源形态分工，收敛单表面 = 扩展面（S4/用户反馈驱动）。

### 5.4 状态五态

| 态 | 设计 |
|---|---|
| 加载 | 零独立加载态——提交为 IPC 短事务（captureFragment 链既有耗时面）；提交中 [收集] 禁用防重（按钮态承载） |
| 空 | 零 EmptyState 面（单输入面恒在——placeholder 即引导；「收集内容将追加到收件箱笔记」默认状态行承载语义）登记不适用理由 |
| 错误 | 失败近场 form-hint-error「收集失败，输入已保留：{原因中文}」（messageOf 中文——ConflictError 等既有消息族；输入保留红线；零状态栏依赖——小窗独立面近场披露） |
| 有值 | 成功「已收集」micro（输入清空保持聚焦——连续捕获）+ 状态行回落默认提示 |
| 边界 | 空内容提交 = no-op（captureLine trim 空 return false 零副作用同族——小窗侧按钮禁用态承载：trim 空时 [收集] disabled）；超长文本（textarea 滚动承载 + 收件箱笔记追加无 cap——C44 同族）；窗口隐藏中提交在途 = 提交完成照常（IPC 不依赖窗口可见）；主题切换实时（data-theme 同源） |

### 5.5 文案表（定稿）

| 文案项 | 定稿文案 | 载体 |
|---|---|---|
| 窗口标题 | 快速收集 | BrowserWindow title |
| 输入 placeholder | 想到什么，随手记下…（overlay 同源单源） | textarea placeholder |
| 动作行提示 | Ctrl+Enter 收集 | micro text-dim |
| 收集按钮 | 收集 | btn btn-primary（独立窗口面 accent 配额 1 处——§12 核算） |
| 成功 | 已收集 | 状态行 micro（清空输入） |
| 失败 | 收集失败，输入已保留：{原因中文} | 状态行 form-hint-error（近场） |
| 默认提示 | 收集内容将追加到收件箱笔记 | 状态行 micro text-faint |
| 托盘菜单 | 显示主窗口 ｜ 快速收集 ｜ 打开收件箱 ｜ 退出 | 原生 Menu 文本项 |
| 托盘失败降级 | 系统托盘注册失败，全局收集不可用；应用内 Ctrl+J 快速收集仍可用 | 主窗 statusMessage 一次性 info |
| 全局快捷键 | 建议 Ctrl+Alt+J（注册表键位族无冲突核实：既有 mod+k/o/f/s/e/d/j + esc/? 均不撞；最终锁定随主进程 globalShortcut 注册——冲突检测同 shortcuts 注册表开发期钉死纪律，附录 C-18） | 主进程 globalShortcut |

### 5.6 token 引用（明暗双底映射）

全既有族零新色值：quick-capture 族视觉语言（surface 底 + 1px border + radius-lg + shadow-lg——QuickCaptureOverlay 同族）/ editor-input 族（textarea）/ btn + btn-primary（收集钮）/ form-hint-error（失败近场）/ text 字阶三档 / --space 刻度。窗口 bounds = 主进程结构常量（§5.2）。**暗色**：零新颜色 token；渲染面主题同源（config.theme.mode → data-theme）暗值全既有；暗色分区零改动；COLOR_TOKENS 零改动。

### 5.7 a11y

- **小窗语义**：textarea 可访问名 = placeholder 语境（autofocus 即焦点——零额外 aria 诉求）；[收集] 按钮 title「收集到收件箱笔记（Ctrl+Enter）」+ 文本双全；状态行 = role="status" aria-live="polite"（成功/失败播报——文本通道）。
- **键盘全路径**：全局快捷键唤起（系统级）→ autofocus textarea → Ctrl+Enter 收集 / Esc 隐藏（焦点随窗）；Tab 序（textarea → 收集按钮）。
- **双通道**：成功/失败全文本通道（状态行——不靠颜色单通道；form-hint-error 色 + 文本双全）。
- **托盘菜单**：原生 Menu 平台语义（零渲染层 a11y 面）；托盘失败降级披露 = 主窗 statusMessage 文本通道。
- **浮层纪律**：小窗独立窗口面——主窗 closeTopLayer 序表零触达（§11）；小窗内 Esc = 窗口行为（非层序消费）。

### 5.8 暗色

零新颜色 token；主题与主窗同源实时（data-theme）；暗色分区零改动；COLOR_TOKENS 零改动。走查面：小窗明暗双底 × 置顶态（alwaysOnTop 与暗色桌面协调——surface/border 暗值既有）。

### 5.9 窄窗适配（340px 最小宽度）

- 单列布局零横排风险：textarea 全宽（min-width:0）；动作行 flex（提示微行 + 按钮——整块折行防御 Bug #4 口径）；状态行自然折行（内容行）。
- 340×240 最小面容纳算式：textarea ≥ 120px 高 + 动作行 32px + 状态行 18px + 边距——零竖排零溢出零遮挡（与主窗 960 口径同等标准——「无竖排/溢出/遮挡」逐字适用）。
- 默认 420×320 为舒适面（长文本粘贴 + 状态行单行容纳）；resize 用户自决。
- **零 CJK 逐字竖排风险**：按钮/提示短文本 nowrap；placeholder 自然折行。

### 5.10 图标面

**零新增渲染层图标名**：托盘图标 = 应用图标（既有构建资源——主进程资产非 Icon 组件消费面）；窗口内容全文本形态（输入面 + btn 文本钮——quick-capture 族零图标先例同谱）。icon-paths 批 3 增量维持 1 枚（message-square，§2.12）。

---

## 6. palette 顶格评审案（system-design 批 2 §6.5/L662 预警承接）

### 6.1 批 3 动作计数评审：39→41 顶格达标，折叠评审不触发（零折叠确认）

- **新增动作 2 枚（≤3/批纪律达标）**：

| 动作 id | label（定稿） | keywords | group | when 守卫 | 落位 |
|---|---|---|---|---|---|
| ai.ask | AI 问答面板 | ['AI','问答','提问','智能','ask','ai','chat'] | 动作 | 有选中且非编辑态（note.related 同款 commands.ts:276-278） | C95 动作行「AI」按钮同信号源 lib/ai-panel（OQ9 双入口） |
| clip.open | 网页剪藏 | ['剪藏','网页','快照','抓取','正文','clip','web','snapshot'] | 动作 | 恒可见 | C109 剪藏对话框打开（§4.1） |

- **评审结论**：2 ≤ 3 → **分组折叠评审不触发**（system-design 批 2 L662 预警口径「批 3 若需 >3 动作须走分组折叠评审」——本批零折叠需求确认）。两动作均落既有「动作」组（零新组——CommandAction.group 类型 '动作'|'视图' 零改动 commands.ts:51）；面板顶层组维持 动作/视图/笔记 三组（GROUP_ORDER CommandPalette.tsx:29——「面板顶层组 ≤5」认知负荷红线零触）。
- **受控更新登记惯例**（批 1/批 2 体例续篇）：commands.ts 头注释增量行两枚（「批 3 增量：ai.ask（…39→40 动作，OQ9 双入口）」同款）；bulk-pdf-plan 计数守护断言 39→41 随批受控同步（QA §6-8 先例族 33→34→35→36→39 续篇）；contract-guards 限额断言面联动复核（system-design §6.5 建议采纳）。

### 6.2 逐特性动作需求裁定（零动作特性论证）

- **C96 零命令面板动作**：选区触发即语境入口——键盘可达性自足（Shift+方向键选区 → 菜单浮现，§3.9 论证）；面板动作需新增选区状态面（store/信号源）而面板无法消费「无选区」语境（when 守卫无法表达选区存在性——选区非 store 态）——范围纪律排除。
- **C102 零命令面板动作**：note.capture（mod+j overlay）/note.openInbox 既有复用零改动；小窗唤起 = 托盘 + 全局快捷键（系统级面与命令面板应用内面分工清晰，§5.3）。
- **C94 零动作**：设置行面（设置搜索可过滤——SETTINGS_ROWS 登记即发现通道）。
- **C109 计入 clip.open**（§6.1）；**C95 计入 ai.ask**（§6.1）。

### 6.3 折叠交互预案（预登记不激活——批 2 more-horizontal 同族手法）

触发条件 = 批 4 动作需求 >3 评审不达标，或 S4 判定面板扫描面过长。**预案**：组头（.palette-group-title）= 折叠/展开切换钮（Icon caret-right/chevron-down 既有名对——折叠态 caret-right/展开态 chevron-down，零新增图标名；OutlinePanel 折叠双态同族先例）；折叠态 = 会话瞬态（组件本地 state——三档表档三）；默认空查询分区（置顶/最近/常用动作）同机制；零新动效（折叠即时——密度纪律）；认知负荷红线维持（折叠减行数不减组数，顶层组 ≤5 不动）。**本批不激活**（2 动作零折叠需求——预案在册待批 4）。

### 6.4 批 4 预警登记

41 动作已超「搜索优先、浏览为辅」临界加深（uiux §5.5 预警口径批 2 原文续篇）——批 4 候选动作面预估：view.weeklyReview（C101 周度回顾）/ 闪卡复习入口（C105）/ 加密相关（C106）/ 分屏相关（C99）——**批 4 派发前须做动作计数评审**：若 >3 枚则 §6.3 折叠预案激活评审（新组评审纪律 + 顶层组 ≤5 红线）；设计侧预警登记完毕（批 2 §6.4 同族义务）。

---

## 7. icon 预算与治理面（C110 纪律搭载）

### 7.1 新名登记建议（1 枚 ≤5 预算——禁自行落入 icon-paths，施工面归迭代）

| 图标名 | 语义 | 落点 | 尺寸档 | 来源集与许可 |
|---|---|---|---|---|
| message-square | 对话/问答（AI 语义形——禁 sparkle/魔法棒特别条款 uiux §4.10） | C95 动作行「AI」按钮（btn-icon md 20px）+ 引导态/会话空 EmptyState glyph（lg 24px）——同名两档两用（history 先例 icon-paths-core.ts:29-32 同族） | md + lg 双档 | Tabler Icons（MIT）message 形 / Lucide（ISC）message-square 原生名——双集均有对话形，提取时条目三行注释（name/语义/来源集与许可）如实标注（Tabler MIT 主 + Lucide ISC 非 MIT 如实先例体例 icon-paths.ts:44-48） |

- **登记流程**：本表为登记建议——归编排者授权流程；**设计侧禁自行落入 icon-paths**（施工面归迭代，任务书纪律）；IconName 联合类型 = 常量表键集编译期白名单（icon-paths.ts:87-92——未登记名即类型错误零容忍），落名须随施工受控登记。
- **预算核算**：批 3 新增 1 枚 ≤ uiux §4.10 每批约 5 枚达标；uiux §4.10「AI 问答面板约 4 枚（message-square/quote/corner-down-right/refresh-cw）」预估收敛为 1 枚——quote/corner-down-right（来源卡引用形）与 refresh-cw（重试形）随密度纪律作废：来源行 = related-item 两行结构零图标（C88 先例）、重试 = 纯文本按钮（RelatedPanel「重试」btn-sm 先例）——批 2「数据库视图约 5 枚预估作废」同族收敛手法（§6.3 批 2 原文先例）。

### 7.2 既有名复用清单（零新增面）

| 既有名 | 批 3 复用站点 | 先例同族 |
|---|---|---|
| x | C96 结果卡关闭（btn btn-icon btn-sm + title「关闭」+ aria-label） | HitPreviewPanel 关闭（批 2 迁移站点）|
| alert-triangle | C109 降级卡/错误前缀（行内前缀 + aria-hidden 装饰） | ImportDialog.tsx:215（批 2 迁移站点）|
| caret-right / chevron-down | §6.3 折叠预案（预登记不激活） | OutlinePanel 折叠双态（批 2 迁移站点）|

### 7.3 行数面与治理登记

- **icon-paths 行数**：批 3 增量 1 名（message-square → icon-paths-core.ts 动作行/控件族——批 2 拆分四文件后 per-file 余量充足，零拆分触发；拆分方案 system-design 批 2 §6.3 落位在位）。
- **零字形迁移声明**：批 2 豁免登记册已收敛至 shortcuts.ts D4 键位记号永久豁免 1 条（test-report §3.7）——批 3 零迁移面零触达；「字形调用点迁移前必 grep 测试面 readFile+toContain 代理串」纪律（test-report §9.3 媒体播放器碰撞先例）批 3 零触发（媒体面零触达）——批 4+ 触媒体面时援引在册。
- **topbar 零新增**（D8）：批 3 入口全数落位动作行/设置/命令面板/托盘/小窗——topbar 零按钮（§0-1）。
- **零内联 emoji**：批 3 全部新表面（AI 面板/选区浮层族/剪藏对话框/收集小窗/设置行）零 emoji 字形零字符图标；本文档正文零字面 emoji（U+ 记法纪律）。

---

## 8. 批 2 交接评估（test-report §9.2 议题承接 + rig-0.18.0 P2 复核）

### 8.1 test-report §9.2 批 3 议题七项逐项处置

| # | 议题 | 设计侧处置 |
|---|---|---|
| 1 | HeadingInfo lineIndex 升级路径（iter-4 §3-①——批 3+ headings shared 迁移轮） | 架构/施工面；设计侧零 UI 影响（大纲面板零触碰）；登记在册非阻塞 |
| 2 | related-notes-service 双源落位（OPEN-DECISIONS L20——批 3 C94 轮双端同源） | 设计侧 concurrence（架构师建议）：get_related = C88 shared/related-notes 同源复用（§1.3 登记）；服务落位归架构师面；零 UI 影响 |
| 3 | C-17 snippet 去记号同载批 3（编排者 2026-12-24 裁定在册） | 设计侧批 2 advisory 规格重呈供施工消费：渲染层剥离纯函数（shared/preview-text.ts extractPreviewText 同族先例）+ Highlighted 高亮维持 + 索引层零触碰（热路径纪律）；S4 面 = 搜索行去记号前后对照 × 明暗双底（批 2 附录 B 第 7 条续篇）；批 3 特性零 ItemList 触达——搭载与否归编排者独立小搭载裁定（设计侧倾向搭载：表面一致性主题，成本近零） |
| 4 | 命令面板零 headroom（39 顶格） | §6 评审案处置完毕：批 3 = 2 动作 ≤3 顶格达标，折叠评审不触发（零折叠确认）；批 4 预警登记（§6.4） |
| 5 | L110 死断言/四闸头注扩展/CSS 扫描域扩展（test-report §7-1/2/3 advisory） | 批 3 QA 轮受控面（QA/编排者）；设计侧自律声明：批 3 新增 CSS 分区（AI 面板/选区浮层族/剪藏/小窗类）零字形字面量（P0-1——本文全部样式处方 token 引用 + U+ 记法）；design-tokens.css 快照零声明零字形（§0.1） |
| 6 | OQ1-OQ7 代理裁定「待用户复核」批末汇总 | 编排者汇总面；设计侧涉批 3 项 = OQ4（safeStorage + 默认关闭 + 发送前披露——§2.4 三层披露逐字落实 OPEN-DECISIONS L11 裁定口径） |
| 7 | 双源漂移风险两枚（BUILTIN_DESCRIPTIONS/customSummary 副本 + normalizeHeadingText） | 施工面（lib 共享模块迁移/双处同步纪律）；设计侧批 3 零模板文案面触碰（C108 双源副本零变更）；登记 |

### 8.2 rig-0.18.0 walkthrough P2 六项复核

批 2 rig 走查零 P0/P1（walkthrough-report §3）——六项 P2 全观察级：① 面板 DOM 计数选择器口径（测试面）；② C87 加载相位捕获限制（批 1 P2-6 同口径——批 3 设计侧对应登记：C95 思考态「正在思考…」小库 IPC 快速返回同族捕获限制，S4 以源码分支 + DOM 探针口径覆盖，不伪造加载截图——批 2 §7.5 纪律承用）；③ C84 空列未触发（源级覆盖）；④ 三件套/媒体/大纲未单独捕获（源级覆盖）；⑤ 密度档截图口径；⑥ **月导航 chevron 视觉重量偏淡**——批 2 §7.2 glyph 色维持 --text-dim 裁定复核：单图标观察不满足再评估触发器（「整体过于沉寂」口径）——维持裁定，批 3 AI 面板 glyph（message-square 引导态）同 --text-dim 容器色纪律（EmptyState glyph 色 = 容器色既有口径 EmptyState.tsx:8-9）。零设计侧动作，登记闭环。

---

## 9. 机制口径（ADR-003 三档表批 3 落位）

ADR-003 裁定一（三档表固化 + 设计处方零复述 store 联合类型）批 3 全量落位：

| 状态族 | 批 3 落位 | 先例 |
|---|---|---|
| 跨组件瞬态共享（档一·模块级信号源） | lib/ai-panel.ts（AI 面板开合 + 会话消息流 + 输入草稿——动作行按钮/面板动作/面板组件三入口共享面，§2.1）；lib/selection-ai.ts（选区菜单/结果卡状态机 + 选区快照，§3.2） | related-panel.ts / attributes-toggle.ts / summary-state.ts / view-state.ts / slash-menu.ts 先例族 |
| 跨会话持久（档二·prefs/config 频道） | **批 3 零 prefs 新增**——会话态不落盘（uiux §5.4 会话记忆档）；AI 设置 = config ai 段（ConfigStore 四纪律——非 prefs 面）；MCP 写权限 = config mcp 段扩展键；收集小窗 bounds 零记忆（§5.2） | config 可选段零键增量惯例（main/index.ts:120-124 先例口径） |
| 组件内部 UI 态（档三·本地 state） | 菜单高亮行 / 结果卡滚动位 / 确认框摘录渲染 / 小窗输入草稿（窗口内自治） | SlashMenu 高亮 / C85 浏览月份同族 |

- **store 零触碰红线延续**：批 3 设计处方全部三档表落位，零「store 联合类型扩展」类处方复述（ADR-003 裁定一纪律）；ViewerPanel 类型（store.ts:689 四成员）零触碰——AI 面板互斥经 ViewerEditor 本地态 aiOpen + 双向互斥 effect（C88 实落机制同构，批 2 §8 口径固化承用）。
- **新浮层/对话框状态面机制两候选（附录 C-19——裁定归架构师）**：clipDialog/aiReplaceConfirm 开合面 = ① 模块级信号源（slash-menu 先例——但模态 overlayOpen 注册面 App.tsx 读 store 字段惯例需 App 侧信号源消费改造）vs ② store 字段（既有模态族惯例 linkCollectorOpen/templateDialogOpen——但属状态面扩张，ADR-003 裁定二「动作层受控增项」边界外）。两候选均有先例片段；设计侧不处方（裁定二纪律边界如实披露），closeTopLayer 插位实现面同两候选（store 字段检查 exportDialog 先例 / 信号源 tryClose relatedPanel 先例——shortcut-table.ts:101-104/161-163 双先例在册）。
- **动作层受控增项面**：C95 存为笔记 / C96 插入为新笔记 = note:create 既有链直用（动作绑定层可 import store/kb——commands.ts 头注纪律）；零 openDailyNote 式参数化需求（裁定二预登记面批 3 零触发）。
- **跨窗口边界**（ADR-003 负面注记承用）：收集小窗 = 独立窗口上下文——模块信号源窗口级生命周期，小窗状态自治零跨窗共享诉求（§5.3 实现面自由语义同源锁定）；「本应用单窗口纪律」表述批 3 更新为「主窗 + C102 次级窗（状态自治）」。

---

## 10. 页面设计提示词（供前端子代理直接消费）

> 通用约束（五段共用，批 1/批 2 提示词节同款）：消费既有 .btn 家族 / template-item 族 / form-hint 族 / EmptyState / 组头弱化四 token / 激活浅染族 / 面板族配方（link-panel/related-panel）/ modal 家族 / quick-capture 族，禁另起体系；一切视觉参数走 token 引用（分区外零字面量，tokens.test ①；结构值豁免口径 §0.1）；动效仅 fast 150ms（hover/选中/菜单淡入）与 base 250ms（面板/浮层入场）两档，入场复用 kb-rise-sm-in / kb-fade-in 先例，禁新缓动、禁弹跳缓动（P0-3）、禁无限循环动效（流式光标静态——§2.3）、禁动画 width/height/top/left/margin；reduced-motion 全局归零自动覆盖（global.css L384-389）零逐组件处理；退场即时（条件渲染卸载）；图标一律 Icon 组件（§7 名单——message-square 登记建议获批后施工，禁未登记名），装饰 aria-hidden、纯图标按钮 title+aria-label 双全；AI 面特别条款（uiux §3.4）：禁紫青系配色、禁 sparkle/魔法棒图标。

### 提示词 1：C94 设置面 MCP 写权限行

SettingsDialog「MCP 服务」分区 mcp-autostart 行之后、mcp-status 行之前插入 form-row：form-label「写权限」+ checkbox-label「允许外部客户端写入知识库」（原生 checkbox，默认勾选——config.mcp 缺键回落允许写，零键增量惯例）+ form-hint「关闭后外部客户端仅可读取；写入请求将被 MCP 端拒绝并披露。只读工具（含本批新增的关联/摘要/库统计）不受影响。」；变更 = changeMcp 同款 fire-and-forget + run() 即存；busy 期 disabled 同族；running 期不禁用（§1.3 裁定）；生效时机提示行仅在架构师「需重启」口径下条件渲染。SETTINGS_ROWS 增 { id: 'mcp-write-permission', label: '写权限', section: 'MCP 服务' }（settings-search.ts 元数据表 + 单测完整性断言随批同步）。五态：config 加载链既有零独立加载 / 不适用空态登记 / set 失败状态栏 + 值回落 / 勾选双通道 / 边界（未运行可设、busy 禁用）。a11y：checkbox 原生语义 + 设置搜索可过滤。token：form 族全既有零新值零图标（§1.5）。动效：零。走查：设置对话框明暗双底 + 480px 窄窗 checkbox 文本折行 + 设置搜索「写权限/权限/MCP」命中。

### 提示词 2：C95 AI 问答面板（含设置 AI 分区）

组件结构：AiPanel.tsx 新组件（ViewerEditor 面板挂载区 L927-941 同址——relatedOpen 条件渲染同款；aiOpen 本地态 + lib/ai-panel.ts 信号源 + 双向互斥 effect——C88 实落机制同构）；动作行「AI」按钮（「相关」后「快照」前——btn btn-icon + Icon message-square md + 文本「AI」+ btn-panel-active 激活态 + title 状态感知双文案；第 19 按钮拥挤度登记）；命令面板 ai.ask 动作（when 有选中且非编辑态——同信号源）。面板 = related-panel 同配方（absolute right/top + width var(--layout-outline-width) + max-height calc + surface/border/radius-lg/shadow-lg + z-45 + kb-rise-sm-in 入场）纵向三段：面板头组头「AI 问答」/ 消息滚动区（role="log"——用户消息 bg-alt 泡 radius-sm + padding --space-sm var(--space-md)；AI 回答 = ReactMarkdown bodyComponents 同栈 font-size-body 13px + 流式光标 accent 静态块 + 来源区组头「库内来源 · N」+ related-item 两行结构行（button 语义点击 openNoteAndLocate 定位——locateIntent 复用，无位置信息退化仅打开）+ 零来源「未检索到库内来源」弱文本 + 终态 [存为笔记] btn-sm）/ 披露微行（micro text-faint「问题与检索到的库内片段将发送至 {端点主机}」常驻）/ 输入区（editor-input 族 textarea auto-grow 1-4 行 + Enter 发送 Shift+Enter 换行 IME 守护 + [发送]/[停止] btn-sm 状态切换单按钮）。五态：未配置/未启用 = EmptyState（message-square lg +「AI 问答未启用」+「在设置中启用并配置端点；问答内容将发送至你配置的端点」+ [打开设置] btn-sm settingsOpen 链——引导态输入区隐藏）/ 会话空 = EmptyState（message-square lg +「问出你的第一个问题」+「可以就库内内容提问，回答将附库内来源引用」）/ 思考「正在思考…」/ 流式渐进 + 光标 + 停止（ai:cancel——取消终态已收保留 +「已停止生成」）/ 错误三分类 form-hint-error + [重试] + 状态栏 / 有值消息流 / 边界（自动跟随底部上滚暂停、单飞、空输入禁用、超长滚动）。设置 AI 分区（「MCP 服务」分区之后）：分区标题「AI 问答（可选 · 你配置的端点）」+ 四行（ai-enabled checkbox 默认关 + EARS 披露 form-hint / ai-base-url editor-input + 本地端点 placeholder / ai-model editor-input / ai-api-key password + 显示隐藏 + 清除三件 siyuan-token 同族 SettingsDialog.tsx:666-688 + safeStorage form-hint）；SETTINGS_ROWS 四行登记 section「AI 问答」。会话态 = lib/ai-panel 模块 observable（useSyncExternalStore——summary-state 同族；关闭不丢会话与草稿；重启归零零清空按钮）。a11y：region/log 语义 + Tab 序 + Esc 焦点回还「AI」按钮 + 双通道全量。token：全既有族零新值（§2.8）。动效：入场两档既有；光标静态零新动效。reduced-motion：自动覆盖。走查：面板明暗双底 × 五态 × 240px 槽位 960 算式 × 消息泡/plain 区分 squint test × 设置 AI 分区四行 × 密钥脱敏面。

### 提示词 3：C96 AI 选区处理

组件结构：SelectionAi.tsx 新组件（阅读区 + 编辑区双挂载——阅读区 ViewerEditor markdown-body 选区观察（组件级 selectionchange/mouseup 零 window Esc 监听）；编辑区 MarkdownEditor textarea 选区）+ lib/selection-ai.ts 信号源（菜单/结果卡状态机 + 选区快照）；菜单 = SlashMenu 同配方浮层（阅读区选区矩形锚定 clamp + 翻转；编辑区编辑容器下挂）四行 template-item 族单行（摘要/扩写/翻译/自定义指令…）+ Arrow/Enter/Esc + IME 守护；自定义指令 = 菜单变换输入形态（editor-input 单行展宽至卡族宽度即时变换 + Enter 确认 Esc 回退）；结果卡 = 同锚位变换（卡头组头「AI 结果 · {动作名}」+ 状态微行「预览 · 未改动原文」常驻 / 正文 max-height 滚动 Markdown 增量同栈 + 光标 / 终态动作行 [插入为新笔记][复制][替换选区] btn-sm 中性三枚（替换 title 携带「需确认」）+ 关闭 x btn-icon btn-sm / 处理中 [停止]）；落地：插入 = note:create（标题「{源标题}（AI {结果名}）」+ 正文首行「> 来源：[[{源标题}]]」wiki-link + 结果正文——零新 front-matter 键）；替换 = 阅读区 fresh 读取 + 选区文本首次出现精确匹配 + note:update 乐观锁（定位失败降级披露「原文已变化，未找到选中内容」）/ 编辑区草稿 selectionStart/End 手术不自动保存；替换确认框 aiReplaceConfirm = renameConfirm 同形 modal（标题「替换选区」+ 影响说明 form-hint + 原文/结果摘录双块 bg-alt max 2 行 clamp + [取消][替换选区 btn-primary 右置] + running 任务锁 + Esc 取消语义）；overlayOpen +1。管线 = ai:ask/ai:cancel/ai:stream 同频道族（C95 同口径零双标）。五态：菜单零加载 / 处理中思考+流式 / 空结果「模型返回了空内容」+ 重试 / 错误三分类同族 / 有值卡 / 边界（超长零 cap、IME、选区塌缩菜单自关卡保留显式关闭、点击卡外不关）。Esc：selectionAi 层组末（slashMenu 后）——菜单态关菜单选区保留 / 结果态关卡。a11y：listbox/region 语义 + 键盘全路径（选区键盘可达论证）+ 双通道。token：面板族/template-item/bg-alt/accent-softer 高亮/form-hint-error/editor-input/btn-primary 全既有（§3.8）。动效：入场两档既有零新。走查：菜单/卡/确认框三形态明暗双底 × 阅读区/编辑区双锚定 × 960 阅读区 420 卡宽 clamp × 替换确认双摘录块。

### 提示词 4：C109 网页剪藏对话框

组件结构：ClipDialog.tsx 新组件（modal-mask + modal modal-wide 620px 既有类——SettingsDialog.tsx:403 先例）；入口 = 命令面板 clip.open（when 恒可见）+ LinkCollector modal-actions [剪藏为笔记] btn（视觉序 [取消][剪藏为笔记][保存链接 btn-primary 右置]——移交语义：关收藏链接框 + 开剪藏框 URL 预填不自动抓取）；结构五区（modal-title「网页剪藏」/ URL 行 form-label「网页地址」+ editor-input + [抓取] btn（Enter 同效；URL 格式校验近场「地址格式无效」——http/https 白名单 kbSafeUrlTransform 口径）/ 披露行 form-hint「抓取将访问目标网站；正文内容将保存为知识库笔记。」/ 预览区分流五态 / 诚实披露行常驻「首版支持常见文章页结构；复杂排版可能提取不全。」/ modal-actions [取消][保存为笔记 btn-primary 右置]）；预览成功态 = 标题行 editor-input（默认页面标题可改）+ 来源行 form-hint micro URL ellipsis + title + 正文预览 markdown-body 族既有管线 max-height 收敛滚动 + 媒体提示行「正文含 {n} 张图片，保存时将本地化到媒体目录」（n≥1）；抓取失败 = 错误态「抓取失败：{原因中文}」+ [重试]；提取失败 = 降级卡（alert-triangle sm 前缀 aria-hidden + form-hint-error「正文提取失败，将降级为链接收藏：仅保存标题与描述元数据」+ [保存链接收藏]（C02 link 路径 note:create type link）[重试]）；任务锁 = 抓取/保存 busy（按钮禁用「抓取中…/保存中…」+ 遮罩/Esc 不关——exportDialog/importDialog 同纪律）；成功 = 关框 + statusMessage「已剪藏保存为笔记」；降级成功 = 「正文提取失败，已保存为链接收藏」。Esc：clipDialog 层工具对话框族段（importDialog 后 lightbox 前）+ overlayOpen +1。a11y：modal 族既有 + label 关联 + Tab 序 + 焦点回还。token：modal/form/markdown-body/btn-primary 全既有零新值（§4.6）；图标 alert-triangle 既有复用。动效：遮罩淡入 + 模态上浮既有（kb-fade-in/kb-rise-in 自动覆盖 modal-mask/modal 家族）。走查：五态明暗双底 × 620px 960 容纳 × 降级卡双按钮 × 披露行常驻 × 预览长文滚动。

### 提示词 5：C102 托盘 + 收集小窗

主进程面（归架构师/施工——设计侧锁语义）：Tray（应用图标 nativeImage；左键切换小窗；右键菜单四文本项「显示主窗口/快速收集/打开收件箱/退出」——退出复用既有退出链 close 拦截/握手纪律零改动；注册失败 → 主窗 statusMessage 一次性降级披露 + 托盘面零）+ 次级 BrowserWindow（同进程单实例锁纪律；420×320 默认 / min 340×240 / alwaysOnTop / skipTaskbar false / resizable / title「快速收集」/ 首次居中零 bounds 记忆 / 标准边框圆角 = 系统行为）+ globalShortcut（建议 Ctrl+Alt+J 切换小窗——最终锁定随注册冲突检测）。渲染面：CaptureWindow 最小 UI 单列三段——textarea（quick-capture 族视觉语言 surface/border/radius-lg/shadow-lg；placeholder「想到什么，随手记下…」overlay 同源；autofocus 每次显示）+ 动作行（提示微行「Ctrl+Enter 收集」micro text-dim + [收集] btn-primary——trim 空 disabled）+ 状态行（默认「收集内容将追加到收件箱笔记」micro text-faint / 成功「已收集」清空输入保持聚焦 / 失败近场 form-hint-error「收集失败，输入已保留：{原因中文}」role="status" aria-live="polite"）；提交 = captureFragment 同源链（IPC 直链语义同源——实现面自由）；Enter 换行 / Ctrl+Enter 收集 / Esc 隐藏（输入保留草稿连续）；主题 config.theme.mode → data-theme 同源实时；状态自治（窗口内本地 state——零跨窗共享诉求 ADR-003 负面注记承用）。五态：提交中按钮禁用防重 / 零 EmptyState（单输入面恒在登记不适用）/ 失败近场 / 成功清空连续捕获 / 边界（空内容 no-op、超长滚动、隐藏中提交照常、主题实时）。a11y：status 播报 + Tab 序 + title 双全。token：quick-capture/btn/form-hint 全既有零新值零图标（托盘 = 构建资源）（§5.6）。动效：零（窗口面——入场 OS 行为）。走查：小窗明暗双底 × 340×240 最小面单列 × 置顶态 × 托盘菜单四项 × 降级披露 × 草稿连续（hide 保留/success 清空/failure 保留）。

---

## 11. Esc 序表与互斥登记汇总（批 3 快照）

**批 3 变更后 closeTopLayer 终态序表摘录（浮层段，粗体 = 批 3 新插位）**：

commandPalette → quickSwitcher → shortcutHelp → settings → syncPanel → linkCollector → videoSaver → exportDialog（锁）→ tagDialog（锁）→ templateDialog → advancedFilter → backupDialog（锁）→ importDialog（锁）→ **clipDialog（锁——C109 新插位：工具对话框族段末，importDialog 之后 lightbox 之前）** → lightbox → inNoteFind（非模态）→ hitsPreview（非模态）→ relatedPanel（非模态）→ **aiPanel（非模态——C95 新插位：阅读区会话浮层族段，relatedPanel 之后 captureOverlay 之前）** → captureOverlay（非模态）→ unsavedChanges → tagsManage（锁；与 tagColorPicker 同开态前置专检）→ renameConfirm（锁）→ mergeConfirm（锁）→ **aiReplaceConfirm（锁——C96 新插位：确认框族相邻，mergeConfirm 之后 tagColorPicker 之前）** → tagColorPicker（非模态，原组末）→ slashMenu（非模态）→ **selectionAi（非模态——C96 新插位：浮层组末，slashMenu 之后焦点模式之前）** → 焦点模式 → 编辑态 → 搜索态。

**插位理由**：clipDialog = 数据入口工具对话框族相邻（importDialog 剪藏同「外部数据入库」语义；lightbox 展示族不穿插）+ 任务锁纪律；aiPanel = 阅读区会话浮层族adjacency（inNoteFind/hitsPreview/relatedPanel 同族段——面板族先、输入型 captureOverlay 后）；aiReplaceConfirm = 确认框族相邻（renameConfirm/mergeConfirm 同族）+ 色板组末语义零扰动（z100 模态先关于 z44/45 色板——C62/D6「先关上层」口径维持）；selectionAi = 菜单类瞬态面组末（slashMenu 同族段——「Esc 先关菜单再触发焦点/编辑态」语义链零扰动；与阅读区面板共存为固定序表近似——序表惯例局限诚实披露 §3.2/§3.9，菜单塌缩自清天然低共存）。

**登记差异表**：

| 项 | 批 3 处置 | 理由 |
|---|---|---|
| aiPanel（C95） | 入序表（relatedPanel 后），不入 overlayOpen | 阅读区会话浮层族非模态（relatedPanel 同办）；关闭 = 互斥组语义 + 焦点回还「AI」按钮；互斥组第六成员（ViewerEditor 本地态 aiOpen + 双向互斥 effect——C88 实落机制同构，store 类型零触碰） |
| clipDialog（C109） | 入序表（工具对话框族段末）+ 入 overlayOpen | 模态纪律；任务锁语义（抓取/保存 busy 不关——exportDialog/importDialog 同纪律） |
| aiReplaceConfirm（C96） | 入序表（确认框族相邻）+ 入 overlayOpen | 模态确认框（renameConfirm 同形）；Esc = 取消语义；任务锁（running 不关） |
| selectionAi（C96） | 入序表（浮层组末 slashMenu 后），不入 overlayOpen | 菜单类非模态瞬态面（slashMenu 同办）；菜单态 Esc 关菜单选区保留 / 结果态 Esc 关卡 |
| 收集小窗（C102） | 主窗序表零触达 | 独立窗口面——小窗内 Esc = 窗口行为（隐藏）；closeTopLayer 零管辖 |
| overlayOpen 名单 | 18 → **20**（+clipDialog +aiReplaceConfirm） | 批 3 新增模态两面；状态面机制两候选（C-19——信号源 vs store 字段，归架构师） |
| setViewerPanel 互斥组 | store 类型零改动（ViewerPanel 四成员维持） | aiOpen = ViewerEditor 本地态 + effect（C88 同构）；批 2 §8 机制口径固化承用 |

**四处同步义务**（批 3 四层插位落地时）：① shortcut-table.ts 头注释序表追加行（四层各一行——批 1/批 2 体例）；② closeTopLayer 实现插位（clipDialog/aiReplaceConfirm 经 store 字段或信号源 tryClose——两候选先例 shortcut-table.ts:101-104/161-163 在册；selectionAi 经 lib/selection-ai tryClose；aiPanel 经 lib/ai-panel tryClose——relatedPanel 同构）；③ overlayOpen 判定（clipDialog/aiReplaceConfirm 增项——机制随 C-19 裁定）；④ 本文档 §11 摘录（编排者侧同步义务同批 2 口径）。

---

## 12. accent 配额、认知负荷与累加宽自查

- **accent 每屏 ≤2 配额核算（批 3 新面逐屏）**：
  - AI 面板屏：「AI」按钮激活浅染 1 处（互斥组族惯例——C88 相关按钮同核算）+ 列表选中行 1 处（list-item.active 既有浅染）= 2 顶格达标；[发送]/[停止]/[存为笔记]/[重试] 全 btn-sm 中性零消耗；来源链接 accent-strong 下划线 = 既有内链语汇瞬态零消耗；流式光标 = micro 块零消耗；引导态 glyph --text-dim（批 2 §7.2 裁定同族）；键盘当前项浅染 = 交互瞬态零常驻配额（批 1 §8 口径）。
  - 选区面：菜单高亮行浅染 = 瞬态零常驻配额；结果卡零大面积 accent；确认框 [替换选区] btn-primary = 对话框面 1 处（renameConfirm「同步更新引用」btn-primary 同核算先例）。
  - 剪藏屏：[保存为笔记] btn-primary 右置 1 处（modal 族惯例——LinkCollector 保存钮 btn-primary 同核算既有）；[抓取]/[重试]/[取消] 中性。
  - 收集小窗面：[收集] btn-primary 1 处（独立窗口面独立配额——窗口即唯一焦点面）。
  - 设置面：checkbox 原生控件形态零 accent 大面积；分区标题文本。
- **认知负荷**：AI 面板纵向三段可预测（消息/披露/输入）；选区菜单四行 ≤4 项限制内；剪藏对话框五区单任务链纵流（URL → 抓取 → 预览 → 保存）；收集小窗单输入面零摩擦（Flomo 心智）；命令面板零新组（§6.1）。
- **动作行累加宽**：18 → 19 枚（「AI」按钮）——rig P2-1 折行现象维持登记（viewer-actions flex-wrap 在位 Bug #3 防御；more-horizontal 溢出菜单预案预登记不激活——批 2 §7.1 同族，批 3 不激活：非 spec 锁定项 + 肌肉记忆影响）。
- **命令面板动作数**：39 → 41 顶格纪律达标（≤3/批——§6.1 评审）；批 4 预警登记（§6.4——>3 须折叠评审，§6.3 预案在册）。
- **icon-paths 行数**：批 3 增 1 名（message-square → icon-paths-core 族）——批 2 拆分四文件后 per-file ≤300 余量充足，零拆分触发（§7.3）。
- **结构值清单**（C-20 登记）：流式光标宽度 / 结果卡摘录 max-height / 结果卡与菜单 max-width / 小窗 bounds（主进程常量）/ 面板回答字号档（font-size-body 既有档引用）= 一次性结构值或既有档位——零 token 化（⑥豁免哲学）。

---

## 附录 A：a11y 验收清单套用（uiux §6.4 十项 × 批 3 五特性逐项预演）

| # | 清单项 | C94 写权限行 | C95 AI 面板 | C96 选区面 | C109 剪藏框 | C102 托盘+小窗 |
|---|---|---|---|---|---|---|
| 1 | 文字明暗双底 ≥4.5:1；UI 组件 ≥3:1；色点类 ≥3:1 | 达标：form 族既有（checkbox 原生 + form-hint 既有实算余量） | 达标：全既有族（消息泡 bg-alt/surface 分层既有；光标 accent 暗底 8:1 既有口径） | 达标：面板族/template-item/form-hint-error 既有 | 达标：modal/form/markdown-body 既有 | 达标：quick-capture/btn/form-hint 既有（小窗主题同源） |
| 2 | 图标按钮 title+aria-label 双全；装饰 glyph aria-hidden | 不适用（零图标） | 达标：动作行按钮 title 双文案 + 文本；message-square 装饰 aria-hidden（EmptyState 容器既有） | 达标：结果卡关闭 x title「关闭」+ aria-label；alert 类零 | 达标：alert-triangle 前缀 aria-hidden（ImportDialog 同族） | 不适用（托盘 = 平台原生；按钮文本双全） |
| 3 | 键盘全路径：入口可达/流转完整/当前项高亮/Esc 焦点回还 | 达标：设置搜索可过滤 + Tab 序既有 | 达标：双入口 + 面板内 Tab/方向键 + Esc 焦点回还「AI」按钮（§2.9——P1 欠账零顺延） | 达标：选区键盘可达（Shift+方向键）+ 菜单 Arrow/Enter + Esc 关卡（§3.9） | 达标：URL→Enter 抓取→Tab 序→Esc 取消；焦点回还 palette execute 先关再 run | 达标：全局快捷键唤起 + autofocus + Tab 序 + Esc 隐藏 |
| 4 | 新浮层无自建 window Esc 监听；closeTopLayer 四处同步 | 不适用（设置对话框既有） | 达标：aiPanel 层序表插位（§11 四处同步清单） | 达标：selectionAi 层（组末）+ aiReplaceConfirm 层（确认框族） | 达标：clipDialog 层（工具族段）+ overlayOpen 增项 | 达标：小窗独立窗口面主窗序表零触达（§11） |
| 5 | reduced-motion 下动效归零且功能不缺失 | 达标：零动效 | 达标：入场两档归零直出；流式光标静态零动效；渲染非动效 | 达标：菜单/卡入场归零直出（条件渲染语义不变） | 达标：遮罩淡入/模态上浮归零直出 | 达标：零动效（窗口面 OS 行为） |
| 6 | 状态双通道，不靠颜色单通道 | 达标：勾选形态 + 披露行文本 | 达标：思考/错误/零来源/已停止全文本通道；生成中 = 按钮形态 + 光标辅助 | 达标：默认暗示 = 文本微行 + 按钮层级双通道；空结果/错误文本 | 达标：抓取中 = 按钮文案 + 禁用态；失败/降级全文本 | 达标：成功/失败全文本（status 播报） |
| 7 | 空态挂 EmptyState 统一形态；loading ≠ empty | 不适用（开关行恒在——登记） | 达标：引导态/会话空 EmptyState 四件全；思考态轻文本严格区分 | 达标：浮层紧凑面轻文本纪律（空结果弱文本——C92 附录 C-3 口径）；思考态区分 | 达标：未抓取引导轻文本（模态紧凑面——TemplateDialog 先例）；加载轻文本区分 | 达标：单输入面恒在零 EmptyState（不适用理由登记 §5.4） |
| 8 | 错误经 run() 落状态栏中文；终态单面；破坏性 confirm | 达标：set 失败状态栏既有族 | 达标：三分类状态栏 + 卡内重试；存为笔记终态单面 | 达标：三分类同族；替换 = 显式确认框（影响说明 + 双摘录 + btn-primary 右置） | 达标：两类失败分态 + 状态栏分类；保存终态单面 | 达标：失败近场 + 输入保留；退出复用既有链（C-15 审计义务） |
| 9 | 暗色新增颜色入 COLOR_TOKENS + 暗色分区校 | 达标：零新颜色 token（五特性同） | 达标 | 达标 | 达标 | 达标（小窗主题同源 data-theme） |
| 10 | 窄窗（960px）无竖排/溢出/遮挡 | 达标：480 对话框 form 族既有 | 达标：240 槽位 960 算式在位（§2.11） | 达标：卡宽 clamp + 动作行折行（§3.11） | 达标：620 ≤ 960 + 86vh 滚动（§4.9） | 达标：340 最小面单列算式（§5.9） |

**预演结论**：十项 × 五特性全部通过或显式不适用（不适用项均附决策理由）；无 P0/P1 欠账顺延项。

---

## 附录 B：S4 走查与断言清单汇总

**截图走查（rig 隔离 userData + 种子库；明暗双底 × 1280×720/1024×600 双档 + 960px 边界——口径沿批 1/批 2；C102 小窗独立窗口面单独捕获）**：

1. AI 面板：五态全景（引导态/会话空/思考/流式+光标/有值+来源区）× 明暗；240px 槽位与阅读区 960 算式；消息泡/plain 区分 squint test；披露微行在位；设置 AI 分区四行（含密钥脱敏 placeholder 双态）× 明暗。
2. 选区面：菜单四行（阅读区锚定/编辑区下挂双形态）× 明暗；结果卡（处理中/终态动作行/「预览 · 未改动原文」微行）× 明暗；替换确认框（双摘录块 + 按钮层级）× 明暗；自定义指令输入变换态。
3. 剪藏对话框：五态（引导/抓取中/预览成功含媒体提示/抓取失败/降级卡）× 明暗；620px 960 容纳；披露行与诚实披露行常驻；旁路按钮（LinkCollector 三按钮序）。
4. 收集小窗：明暗双底 × 默认 420×320 与最小 340×240；置顶态；状态行三态（默认/成功/失败）；托盘菜单四项；托盘降级披露（隔离环境模拟注册失败或源码分支登记——批 2 §7.5 捕获限制口径同族）。
5. 设置面：MCP 写权限行 × 明暗；设置搜索「写权限/权限/AI/端点」命中态。
6. 动作行 19 按钮 960 折行现状记录（rig P2-1 延续口径——「AI」按钮入列后折行数对照）。
7. C-17 snippet 去记号前后对照 × 明暗（若编排者裁定搭载——批 2 附录 B 第 7 条续篇）。
8. C95 思考态/流式相位捕获限制预案：小库 IPC 快速返回截图落不进加载相位时，以源码分支 + DOM 探针口径覆盖（批 2 §7.5/本轮 §8.2 ② 纪律——不伪造截图）。

**结构断言（源码级测试，tokens.test/icon-governance/ipc-contract 惯例）**：

1. P0 三项全量扫描（emoji 正则/紫粉渐变/AI 模板味）沿批 1/批 2 门禁惯例——批 3 新增 CSS 分区零字形字面量自律面（§8.1 #5）。
2. tokens.test 13 例零弱化：值保护断言不动；批 3 零新 token（名单零改动确认——§0.1；design-tokens 快照文件零声明核验）。
3. icon-governance：message-square 登记断言（授权获批施工后——名单 29→30 名口径）；豁免登记册零增量（批 2 收敛至 1 条永久豁免维持）；icon-paths 四文件 per-file ≤300 断言维持。
4. 命令面板动作计数守护 39→41 受控同步（bulk-pdf-plan.test 惯例 + commands.ts 头注释增量行两枚——§6.1）。
5. SETTINGS_ROWS 完整性断言同步（mcp-write-permission + ai 四行共五行——settings-search 单测「行 id 全局唯一 + 分区名清单钉死 + 组件逐 id show() 接线」纪律）。
6. Esc 序表四处同步断言 ×4 层（aiPanel/clipDialog/selectionAi/aiReplaceConfirm——若 shortcut-table 结构断言惯例在册则同步）。
7. overlayOpen 名单 18→20 断言同步（App.tsx 枚举惯例）。
8. IPC 契约断言（ai:ask/ai:cancel/ai:stream/clip:fetch/clip:save——spec §5 受控登记三件套：ipc.ts 频道表 + preload 白名单 + ipc-contract.test 专属断言；ai:stream 为第 8 条推送频道——推送面台账更新归架构师）。
9. 窄窗双档 + 960 边界走查（rig 例行）+ 收集小窗最小面单独走查。
10. MCP 契约面：mcp-tools.test 14→17 工具断言 + 写权限开关拒写披露断言（契约面归 QA/施工——设计侧 §1 文案框架供消费）。

---

## 附录 C：解释性裁定与建议项登记（供编排者/架构师复核）

| # | 事项 | 设计侧裁定/建议 | 性质 |
|---|---|---|---|
| C-1 | AI 面板宽度 | 240px 同槽位族复用 --layout-outline-width（link/related 同槽先例 + 960 算式 + 任务书槽位纪律）；升级路径 = S4 判定聊天面局促时宽度变体（新 token --layout-ai-width + 单行 CSS——决策在册不预增，防死 token） | 解释登记 |
| C-2 | 动作行按钮文案「AI」 | 两字节奏族 + 拉丁双字符宽度 + 可发现性；全名由 title/面板头/面板动作 label 承载 | 解释登记 |
| C-3 | 会话态零清空按钮 | 关闭不丢会话（模块态）+ 应用重启归零（会话态语义自明）——首版零「清空会话」按钮；扩展面登记（用户诉求驱动） | 解释登记 |
| C-4 | 面板头零关闭按钮 | related-panel 同族（动作行再击/Esc/互斥关闭）；命中预览 close 钮系搜索会话驱动语义不同办 | 解释登记 |
| C-5 | 流式 Markdown 重排与光标静态 | 未闭合语法直出至闭合的轻微重排 = 流式面惯例可接受；光标静态不闪烁（零新无限循环动效——tokens.test ⑥ 纪律） | 解释登记 |
| C-6 | 披露面主案与升级路径 | 主案 = 设置启用披露 + 面板常驻微行（每次发送时刻可见）；升级 = 首发送一次性披露卡 / 发送前可展开预览（实现面依赖提示词拼装透明度归架构师）——S4/用户反馈触发 | advisory（升级路径） |
| C-7 | 消息区自动跟随底部 | 流式期随新内容滚动 + 用户上滚暂停 + 回底恢复（聊天面惯例；reduced-motion 零影响——滚动非动效） | 解释登记 |
| C-8 | 选区菜单零阈值触发 | 任意非空选区可触发（含双击词选——Notion AI/Obsidian Copilot 同族惯例）；塌缩自清防残留 | 解释登记 |
| C-9 | 落地按钮层级 | 三枚全 btn-sm 中性零 primary（默认不改原文纪律——无大面积主按钮诱导写入；替换置末位 + title「需确认」）；确认框内替换 = btn-primary 右置（renameConfirm 先例） | 裁定 |
| C-10 | 结果卡显式关闭纪律 | 选区塌缩不自动销毁卡（结果 = 用户触发产出不自动丢失）；点击卡外不关（防误丢）；x/Esc/落地关闭 | 解释登记 |
| C-11 | 插入新笔记标题与来源披露 | 标题「{源标题}（AI {结果名}）」（C82 括号后缀 + C92 AI 标注哲学同族）；来源披露 = 正文首行 wiki-link「> 来源：[[{源标题}]]」——零新 front-matter 键（OQ7 复核面回避） | 裁定 |
| C-12 | 落地写语义分面 | 阅读区替换 = 即时写路径（确认 + 乐观锁 + CONFLICT 族）；编辑区替换 = 草稿手术不自动保存（draft-guard 既有链）——两面语义差异如实登记 | 解释登记 |
| C-13 | 选区文本口径 | 阅读区 = 渲染面可见文本（WYSIWYG）；编辑区 = textarea 原文——两面各取「可见文本」；长度零 cap（截断策略归架构师提示词面） | 解释登记 |
| C-14 | 收藏链接旁路执行口径 | 「topbar 收藏链接旁路」= LinkCollector 对话框内部 [剪藏为笔记] 按钮（非 topbar 新按钮——D8 零违反）；移交 = 关原框 + URL 预填不自动抓取（网络行为第二次显式确认）；备选读法（topbar 长按/右键）否决理由在册 | 裁定（解释登记） |
| C-15 | 托盘退出入口面 | 复用既有退出链（close 拦截/首段握手 C75 纪律零改动）——新入口面不绕过；关闭入口面扩展须全路径穷举审计义务（BugFix #2 教训——X/Alt+F4/菜单/任务栏/托盘五面 + WM_CLOSE） | advisory（施工审计义务） |
| C-16 | 收集能力默认启用 | 首版托盘+快捷键+小窗默认启用（spec 验收口径 = 能力面）；设置禁用行/快捷键自定义 = 扩展面登记 | 解释登记 |
| C-17 | 小窗与 overlay 语义分工 | Enter 换行 vs overlay Enter 即录（多行/单行面差异）；草稿连续（hide 保留）vs overlay 重开净态；双表面共存分工（前台速记/非前台收集）——收敛单表面 = 扩展面（S4/反馈驱动） | 解释登记 |
| C-18 | 全局快捷键建议 Ctrl+Alt+J | 注册表键位族无冲突核实（既有 mod+k/o/f/s/e/d/j + esc/? 均不撞）；最终锁定随主进程 globalShortcut 注册 + 系统级冲突面披露（其他应用占用不可控——诚实登记） | 建议（施工锁定） |
| C-19 | 新浮层/对话框状态面机制 | clipDialog/aiReplaceConfirm 开合面两候选：模块信号源（slash-menu 先例——overlayOpen/App 侧需消费改造）vs store 字段（模态族惯例——状态面扩张在 ADR-003 裁定二边界外）；closeTopLayer 插位实现同两候选（双先例在册）——**裁定归架构师，设计侧零处方**（裁定一纪律） | advisory（架构师裁定） |
| C-20 | 结构值零 token 化批 3 清单 | 光标宽度/摘录 max-height/卡与菜单 max-width/小窗 bounds（主进程常量——窗口几何从未入 CSS token）/回答字号档（既有档引用）= 一次性结构值（⑥豁免哲学；width/height 不在 tokens.test ④ 治理面） | 解释登记 |
| C-21 | 收集小窗圆角 = 系统行为 | 标准边框（Win11 圆角/Win10 直角平台差异诚实披露同托盘族）；frameless 自定义 chrome 否决（WM_CLOSE 四面审计 + 拖拽区纪律成本 vs 视觉收益不成比例——BugFix #2 同族风险面）；frameless 圆角 = 扩展面登记 | 裁定 |
| C-22 | 折叠预案预登记不激活 | palette 组头折叠交互（caret-right/chevron-down 既有名对 + 会话瞬态 + 零新动效）——触发条件 = 批 4 动作 >3 评审不达标或 S4 判定扫描面过长；批 2 more-horizontal 预登记同族手法 | advisory（预登记） |
| C-23 | message-square 图标登记建议 | 1 枚新名（md+lg 双档两用）≤5 预算；Tabler MIT/Lucide ISC vendoring 三行注释体例；**登记建议归编排者授权流程，禁自行落入 icon-paths——施工面归迭代**；IconName 编译期白名单零容忍口径续篇 | advisory（授权流程） |
| C-24 | C-17（批 2）snippet 去记号搭载建议 | 编排者 2026-12-24 裁定「同载批 3」在册——设计侧规格重呈（§8.1 #3：渲染层剥离纯函数 + 高亮维持 + 索引层零触碰）+ S4 清单第 7 条；批 3 特性零 ItemList 触达，搭载与否归编排者独立小搭载裁定（设计侧倾向搭载） | advisory（编排者裁定） |

---

## RoleVerdict

```
verdict: pass
blocking: []
advisory:
  - {建议项: "新浮层/对话框状态面机制两候选归架构师裁定（C-19）", 理由: "clipDialog/aiReplaceConfirm 开合面 = 模块信号源（slash-menu 先例，overlayOpen/App 侧需消费改造）vs store 字段（模态族惯例，状态面扩张在 ADR-003 裁定二边界外）；closeTopLayer 插位实现同两候选（store 字段检查/信号源 tryClose 双先例在册）；设计侧零处方——裁定一纪律"}
  - {建议项: "全局快捷键 Ctrl+Alt+J 建议待主进程注册锁定（C-18）", 理由: "注册表键位族无冲突核实完毕；系统级占用面（其他应用）不可控诚实登记；最终锁定随 globalShortcut 注册 + 冲突检测纪律"}
  - {建议项: "MCP 写权限生效时机口径（§1.3）", 理由: "热读 vs 重启生效归架构师；若需重启则状态行条件渲染提示行「权限变更将在 MCP 重启后生效」预登记"}
  - {建议项: "message-square 图标登记建议走授权流程（C-23）", 理由: "批 3 唯一新名（md+lg 双档两用）≤5 预算；vendoring 三行注释体例；禁自行落入 icon-paths——施工面归迭代；IconName 白名单零容忍"}
  - {建议项: "披露面升级路径留册（C-6）", 理由: "主案 = 设置启用披露 + 常驻微行（EARS 核心句逐字 + 发送时刻可见）；首发送一次性卡/发送前可展开预览 = S4/反馈触发升级；提示词拼装透明度实现面归架构师"}
  - {建议项: "C-17（批 2）snippet 去记号搭载批 3 建议（C-24）", 理由: "编排者裁定在册「同载批 3」；规格重呈（渲染层剥离纯函数 + 高亮维持 + 索引层零触碰）+ S4 清单第 7 条；成本近零非阻塞"}
  - {建议项: "命令面板 39→41 顶格达标 + 批 4 预警（§6）", 理由: "2 动作 ≤3 折叠评审不触发（零折叠确认）；批 4 候选动作面预估 >3 风险——派发前评审，§6.3 折叠预案预登记不激活（C-22）"}
  - {建议项: "AI 面板 240px 同槽位复用 + 宽度变体升级路径（C-1）", 理由: "族先例（link/related 同槽）+ 960 算式 + 任务书槽位纪律；S4 判定聊天面局促时宽度变体 = 新 token + 单行 CSS（决策在册不预增防死 token）"}
  - {建议项: "related-notes-service 批 3 C94 轮双端同源落位 concurrence（§8.1 #2）", 理由: "OPEN-DECISIONS L20 架构师建议在册；get_related = C88 shared 同源复用；服务落位归架构师面零 UI 影响"}
  - {建议项: "托盘退出入口面全路径审计义务（C-15）", 理由: "BugFix #2 教训——关闭入口面扩展（X/Alt+F4/菜单/任务栏/托盘五面 + WM_CLOSE）须穷举审计；复用既有退出链零绕过"}
evidence:
  - {artifact_ref: "deliverables/expert-team-20/batch3/DESIGN.md", line: "§1-§5 五特性节（七小单体例：入口形态裁定/布局视觉/交互/状态五态/文案表/token 明暗映射/a11y/暗色/窄窗 + 特性专属小节）", 说明: "C94 设置行（写权限 checkbox + 拒写披露文案框架 + README 文档面口径）、C95 AI 面板（240 槽位六成员/三层披露/流式光标静态/五态 ai-native/存为笔记标题公式）、C96 选区面（菜单-结果卡状态机/落地三态按钮层级/替换确认框双摘录/写语义分面）、C109 剪藏框（modal-wide 五区/两类失败分态/降级卡/旁路移交语义）、C102 托盘+小窗（菜单四项/420×320 置顶/草稿连续/降级披露）"}
  - {artifact_ref: "deliverables/expert-team-20/batch3/DESIGN.md", line: "§0.1 design-tokens 零增补判定 + §6 palette 顶格评审案 + §7 icon 预算与治理面", 说明: "零新 token 判定（族映射 + --info 不触发 + 结构值零 token 化）；39→41 顶格达标折叠评审不触发（零折叠确认）+ 批 4 预警 + 折叠预案预登记；message-square 1 枚登记建议（禁自行落入 icon-paths）+ 既有名复用清单 + 零字形迁移声明"}
  - {artifact_ref: "deliverables/expert-team-20/batch3/DESIGN.md", line: "§8 批 2 交接评估（test-report §9.2 七项 + rig-0.18.0 P2 六项复核）+ §9 机制口径（ADR-003 三档表落位 + 状态面两候选）", 说明: "议题逐项处置闭环；三档表批 3 全量落位零 store 联合类型处方复述；跨窗口边界注记更新（主窗 + 次级窗状态自治）"}
  - {artifact_ref: "deliverables/expert-team-20/batch3/DESIGN.md", line: "§10 五段提示词 + §11 Esc 序表汇总（四层插位 + overlayOpen 18→20 + 四处同步义务）+ §12 配额自查 + 附录 A 十项×五特性预演 + 附录 B 走查断言 + 附录 C 二十四项登记", 说明: "前端直接消费件：组件结构/token 清单/动效两档/流式光标静态/reduced-motion 全局归零/走查清单（含 C95 加载相位捕获限制预案）；a11y 预演无欠账顺延；裁定登记全量透明"}
  - {artifact_ref: "src/renderer（只读核实）", line: "global.css L12-192 token 分区/L201-300 暗色分区/L337-338 ::selection/L555-616 btn 族/L1553-1596 modal 族/L2546-2564 link-panel/L3523-3553 quick-capture/L3696-3778 related-panel/L4464-4502 slash-menu 批 2 分区末；SettingsDialog.tsx:403 modal-wide/666-688 siyuan-token/788-862 MCP 分区；ViewerEditor.tsx:246-281 relatedOpen 机制/661 编辑分支/674-804 动作行/927-941 面板挂载区；RelatedPanel.tsx:1-33 头注/138-181 渲染；QuickCaptureOverlay.tsx:1-51；SlashMenu.tsx:1-105；ViewerFindBar.tsx:99-106；CommandPalette.tsx:29 GROUP_ORDER；commands.ts:1-26 头注/51 group 类型/272-283 note.related/566-572 app.settings；shortcut-table.ts:56-68 序表/101-104/161-163/218-224 插位先例；store.ts:689 ViewerPanel/697-704 setViewerPanel/1137-1161 captureFragment/1170-1179 openInboxNote；icon-paths.ts:83-92 29 名聚合/三子文件；EmptyState.tsx:8-9 glyph 色口径/17-42 签名；settings-search.ts:21-52；RenameConfirmDialog.tsx:32-93；LinkCollector.tsx:86-137；main/index.ts:264-287 createWindow 960/600", 说明: "五特性设计全部先例锚点实读核实（文件:行号）；源码与样式零改动"}
  - {artifact_ref: "上游契约源", line: "spec.md §2 批 3 表/§5 契约/§7 视图清单/§8 token/§9 EARS/§10 边界；prd.md §5.1 形态②/§6.2 批 3 学习点；uiux.md §3.3/§3.4/§4.10/§5.1-§5.5/§6/§7；batch2/DESIGN.md（体例 + §0.1 + §6 + §7 + §8 + §11）；batch1/design-tokens.json/css（快照格式）；batch2/test-report.md §9.2/§10.1；rig-0.18.0/walkthrough-report.md §3；ADR-003；OPEN-DECISIONS.md L11/L20；architecture.md §5", 说明: "批 3 设计全部上游口径对齐；学习点吸收不吹捧（Notion 权限层/Cherry Quick Assistant/Flomo 零摩擦/NotebookLM 引用锚定/SurfSense 不改原文）"}
```

---

*本契约为批 3 设计侧唯一交接依据。设计侧未修改任何源码与样式文件（batch1/batch2 文档只读——勘误与修订归架构师/协调者）；现状引用均实读源码核验（文件:行号）；锁定项以 Spec 与编排者裁决为准，附录 C 二十四项为设计侧解释性登记与建议。design-tokens 快照（batch3/design-tokens.json/css）为零增补判定记录——global.css token 分区为唯一真相源。*