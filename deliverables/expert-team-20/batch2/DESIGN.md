# LocalKnowledgeBase · 批 2（v0.18.0）设计契约（DESIGN.md）

> 生成日期：2026-12-23 ｜ 角色：颜好看（UI/UX 设计师）｜ 阶段：Phase 2 批 2 设计细化
> 上游依据：spec.md §2 批 2 表 / §7 视图清单 / §8 设计 Token / §9 C85·C84·C87·C86·C108 EARS / §10 边界 + uiux.md（§1 三轴、§3.3 token 增补分级、§4.7 批 2 迁移行、§4.10 图标预算、§5.2 Esc 登记、§5.3 日历/数据库落位、§5.4 会话态判定表、§6 a11y、§7 布局防御）+ batch1/DESIGN.md（603 行体例先例与批 1 裁定沿用）+ rig-0.17.0/walkthrough-report.md（P2 六项交接面）+ 源码只读核实（ItemList/MarkdownEditor/ViewerEditor/TemplateDialog/NoteAttributesSection/commands/icon-paths/related-panel/attributes-toggle/summary-state/daily-note/templates/search-syntax/wiki-refs/icon-governance.test/tokens.test/global.css）
> 下游消费方：前端 Phase 3（按 §9 页面设计提示词直接施工）、QA（S4 门禁按附录 A/B 验收）、编排者/架构师（RoleVerdict 与附录 C 裁定项 + §8 store 勘误协调）
> 三轴刻度（批 1 标定沿用，uiux §1）：Variance=3（可预测布局，不引入非对称语言）/ Motion=2（仅功能性动效，fast 150/base 250 两档）/ Density=6（中高密度，沿用列表密度档语汇）
> 寄存器：Product（赢得熟悉感）；平台轴：web 渲染层（Electron 桌面，窗口可 resize，无移动端表面）
>
> **符号记法约定（P0-1 门禁防误报，沿批 1 口径）**：本文引用现状符号一律 U+ 码位记法并标注「既有遗留」或「禁用示例」；正文零功能字形 emoji；本文档不引入任何新图标字形，图标以 kebab-case 名称指称。

---

## 0. 批 2 范围、施工序与硬边界

**施工序（spec §2 锁定）**：C85 日历视图 → C84 数据库轻量视图 → C87 文内查询块 → C86 块级引用与嵌入 → C108 模板斜杠命令与变量增强。

**五屏清单（本契约逐屏给七要素：布局与入口 / 交互 / 状态五态 / token 引用 / a11y / 暗色 / 窄窗防御；入口与形态裁定单列小节）**：

| # | 屏 | 特性 | 落位 |
|---|---|---|---|
| 1 | 列表列 · 日历视图 | C85 | ItemList 新视图模式（viewTodos 待办聚合同构先例）+ list-header 视图分段控件 |
| 2 | 列表列 · 数据库视图（表格/看板投影） | C84 | ItemList 新视图模式 + 二级分段控件（表格/看板） |
| 3 | 正文内嵌 · 查询块 | C87 | 阅读区 markdown-body 内块级替换渲染（query info-string 围栏约定，§3.1 裁定） |
| 4 | 正文内嵌 · 块级引用与嵌入 | C86 | 阅读区 markdown-body 内联/块级嵌入渲染（[[note#anchor]] 自定语法） |
| 5 | 编辑态 · 斜杠模板菜单 | C108 | MarkdownEditor 编辑态浮层（菜单类非模态）+ 命令面板双入口 |

**硬边界（逐条对照 spec §3/§7/§10 与 uiux §5.1/§7）**：

1. topbar 零新增（D8）：批 2 全部入口走 list-header 分段控件、编辑态「/」、命令面板动作——topbar 不加任何按钮。
2. 零新颜色 token、零新组件体系、零新密度语汇：新 UI 一律消费既有 .btn 家族 / tag-chip / badge 族 / template-item 族 / form-hint 族 / EmptyState / 组头弱化四 token / 激活浅染族；列表密度档 data-density 属性驱动（0.13.0 先例）延用于表格/看板行高，不另造密度语言（spec §8 密度纪律）。
3. 既有 token 零改动：批 2 增补判定 = **零增补**（§0.1 判定理由）；COLOR_TOKENS 名单、tokens.test 值保护断言、必备名单零改动。
4. 命令面板新增动作 ≤3：批 2 = view.calendar + view.database + template.insert 共 3 个（36→39，顶格达标——§6.4 守护预评估与批 3 预警登记）。
5. 960px 最窄窗口硬边界：每屏过 flex-wrap/nowrap/min-width:0 三件防御（§1-§5 逐屏登记 + 附录 B 走查）。
6. P0 三红线：禁 emoji 功能图标（批 2 长尾迁移即治理本身，§6）；禁紫粉渐变；禁 AI 模板味（零硬编码色值、零弹跳缓动、零空洞文案——本文全部文案为具体动作与具体信息）。
7. 范围纪律：设计内容不超出 spec 批 2 表与 §7 视图清单锁定项；C84 严守 OQ2 收窄（只读投影 + C83 属性行内编辑，对象模型/关系/汇总/自动化/列定义一律不出现）；附录 C 登记全部解释性裁定与建议项。
8. 批 1 交接面承接：rig 走查 P2 六项处置结论见 §7（glyph 色维持裁定 / 动作行收纳评估 / 搜索 snippet 形态建议 / 三项登记闭环）。

### 0.1 design-tokens 增补判定：零增补

- **颜色**：批 2 五屏全部消费既有 token 族（bg-alt/border/text 字阶/accent 浅染族/badge 族/form-hint-error 族/--wiki-unresolved）——零新颜色 token，暗色分区零改动。
- **条件项 --info 色族不触发**（uiux §3.3 触发条件「需要第三信息色且复用不可达」）：日历「今天」标记复用 accent 浅染族（accent-softer 底 + accent-strong 字，配额内可达，§11 核算）——复用可达则不增。
- **结构值不入 token**（防过度 token 化，tokens.test 断言⑥豁免清单哲学）：日历格高 40px / dot 直径 6px / 看板列宽 240px / 查询块结果上限行数为一次性结构值——width/height 属性不在 tokens.test ④ 间距刻度断言治理面（该断言只治理 padding/margin/gap），①断言只治理 hex/rgba；sync-dot 8px 字面量先例（global.css L1869-1870）同族合法。附录 C-14 登记。
- **结论**：batch1/design-tokens.css 与 design-tokens.json 维持不变；批 2 无 design-tokens 增补产物（本判定即增补决议记录）。

---

## 1. C85 日历视图

**七要素映射**：布局与入口 = §1.1-§1.2；交互 = §1.3；状态五态 = §1.4；token = §1.5；a11y = §1.6；暗色 = §1.7；窄窗防御 = §1.8。

### 1.1 入口与落位形态（裁定 + 理由）

- **落位**：ItemList 新视图模式分支（viewTodos 待办视图同构先例 ItemList.tsx:430-481——列表列内视图切换、数据源 = 内存 notes 全量零 IPC C01 先例、useMemo([notes]) 随 watcher 刷新自动重算）。视图互斥语义沿既有口径（进入日历退出回收站/待办——view.trash 互斥收敛先例 commands.ts:129 同族）；字段建模（布尔组 vs 枚举）归架构域，设计侧只锁语义：**任一时刻恰一主视图**（普通列表/待办/回收站/日历/数据库）。
- **入口 = list-header 视图分段控件**（spec §7 锁定「视图切换控件（list-header 族）」）：三段「列表 / 日历 / 数据库」——覆盖批 2 新视图族；待办/回收站保持既有侧栏入口（sidebar-title 分组 type-item 先例 Sidebar.tsx:154-174，零迁移零回归）。搜索态与全部视图互斥（既有语义零改动）。
- **分段控件形态（新类 .list-view-switch，全 var 引用）**：容器 = 1px border + radius-sm + padding var(--space-3xs)；段按钮 = btn-sm 同族纯文本；**激活段 = 中性强调**（bg-alt 底 + text 主色 + font-weight 600；非激活段 = text-dim；hover = bg-hover）——中性激活裁定理由：① radio-group 语义（任一时刻恰一激活）业界中性态惯例；② accent 配额保护（日历屏 accent 消耗点 = 今天标记 + 列表选中态已占 2 配额，分段激活若再占浅染族则击穿 ≤2 红线，§11 核算）；③ 与排序 select/批量按钮的既有控件语言不冲突。附录 C-7 登记。
- **视图态持久化**：viewMode（list/calendar/database）+ dbSubView（table/board，§2）入 prefs:setViewState 频道（spec §5 注册频道，批 2 为首消费批；字段级 normalize：缺键/非法值回落 list/table——C46 先例口径）；频道契约面（ipc.ts + preload 白名单 + ipc-contract.test 断言）归架构域。**浏览月份不落盘**（uiux §5.4 判定表「纯 UI 瞬态」档——月份导航是导航瞬态，落盘致「打开应用仍停在上次浏览月」的错位感）；待办/回收站既有会话态零改动（存量行为不被批 2 改变——零回归纪律）。
- **默认选中日期 = 今天**（进入日历视图初始态；当日分区即今日笔记）。

### 1.2 布局与视觉规范

**日历视图纵向结构（列表列 340px 内，--layout-list-width 固定不缩）**：

```
[list-header] 视图分段控件（列表/日历/数据库）+ 计数「共 N 条」
[月头行]     [上月按钮] 2026年12月 [下月按钮]          [今天]
[星期行]     一 二 三 四 五 六 日          ← micro 弱化组头四 token
[月格 grid]  7 列 × 5-6 行动态            ← CSS grid；格 = 日期数字 + dot
[当日分区头] 12月23日 · N 篇              ← 组头弱化四 token
[当日列表]   行 = 标题 + 类型徽标 + 时间微行（滚动区）
```

- **月格**：CSS grid 7 列等宽（grid-template-columns: repeat(7, 1fr)——7 列与 1fr 为结构值不入 token）；列数随行动态 5-6（月跨度）；格高 40px 结构字面量（⑥豁免清单哲学，§0.1）；格内 = 日期数字（font-size-caption 12px）居中偏上 + dot（直径 6px 圆，--text-dim，sync-dot 形态先例降级档）居下；格间距走 gap var(--space-3xs)。
- **周一首列**（国内惯例；解释性裁定附录 C-1）。
- **他月日**（首尾行非本月格）：弱化渲染（text-faint）且不可点（首版零导航复杂度；月切换走上月/下月按钮）——扩展面登记。
- **今天标记**：accent 浅染族（accent-softer 底 + accent-strong 数字 + font-weight 600——btn-panel-active 同配方零新色值）+ 字重通道双披露（§1.6）。**配额内 1 处**（§11）。
- **选中日期**（点击后）：中性高亮（bg-alt 底 + inset 1px border-strong——list-item.active 结构同族中性色变体）——不用 accent 浅染（配额保护：选中态与今天标记可同格不同日，accent 消耗不叠加）。
- **有笔记 dot**：--text-dim（色点类 ≥3:1 双底实算达标——浅 #667085 对 surface ≈5:1、暗 #a3adb8 对暗 surface 更高；批 1 走查 §4 实算数据同族证据）；**不用 accent**（有笔记日可达 20+ 天，accent 化即配额击穿）。
- **月头行**：flex（月标题左 + 导航组右）flex-wrap 防御；月标题「2026年M月」= font-size-body + 600 + text（强调档——日历主信息面）；上月/下月导航 = Icon chevron-left / chevron-right 16px sm 档纯图标按钮（btn-sm 族 + title/aria-label 双全，§1.6）；「今天」= btn-sm 纯文本按钮（回当前月并选中今天）。

### 1.3 交互

- **点日期** → 当日分区投影该日笔记（**两段式同屏，非切换视图**——保持日历语境零跳变）：该日笔记列表（行点击 = selectNote 打开阅读区——两步零歧义；不自动打开单篇——浏览日历逐日点击若每击必切阅读区则打断浏览节奏，理由登记）。该日无笔记 → 当日分区 EmptyState（§1.4）。
- **投影字段 = updatedAt 本地日期切片**（解释性裁定附录 C-2）：localDateStamp 本地时区口径（daily-note.ts:3-4/12 单一来源先例——非 UTC）；理由三点：① 单口径零歧义（全部笔记参与投影，每日笔记当日创建即当日命中）；② 列表默认序 updatedAt 同族（C33 语汇）；③ 「当日的笔记」= 当日活跃（活动历法语义，Flomo 日期轴理念本地形 uiux §2.3）。备选 createdAt（创建日语义）登记：单字段切换零几何改动，用户反馈后另批评估。
- **月导航**：上月/下月按钮翻月（跨年 12月→1月 正确——§1.4 边界）；「今天」按钮回当月。翻月后选中态清空（当日分区回落提示轻文本「选择日期查看当日笔记」——不残留上月选中，防错位）。
- **分段控件切换**：即切即投影（零确认零加载——同步内存计算）；切换清批量选择集（viewSignature 签名清理惯例 ItemList.tsx:216-228 同款扩展）。
- **视图态写入时机**：分段控件切换经 prefs:setViewState 持久化（变更即存基线——设置对话框 applyPatch 同哲学）；浏览月份/选中日期为组件本地瞬态。

### 1.4 状态五态

| 态 | 设计 |
|---|---|
| 加载 | 零独立加载态——投影 = 同步内存计算 O(n)（useMemo([notes]) 待办视图同款）；!ready 分支「加载中…」轻文本既有零改动 |
| 空 | 当日无笔记 → EmptyState（calendar-days glyph 24px lg + title「该日没有笔记」+ description「为这天创建每日笔记，或在月格中选择其他日期」+ actions「创建每日笔记」按钮）；库全空 → 月格照常渲染（结构常驻零 dot）+ 当日分区同形态（该日确无笔记为真）；PRD「日历接 EmptyState 体系」条款（prd.md L294）落实 |
| 错误 | 无异步面（同步投影 + 零 IPC）——不适用登记；投影纯函数异常防御归前端（错误边界/回落空态，不阻断列表列） |
| 有值 | 月格 dot + 当日列表行（标题 + badge-{type} 徽标 + 时间微行） |
| 边界 | 跨月跨年（12月→1月、闰年 2 月 28/29）；31 天月 6 行格动态；跨时区 = 本地时区切片（localDateStamp 口径，EARS「跨时区/跨月正确」）；非今日日期「创建每日笔记」动作语义待架构锁定（附录 C-3 advisory——openDailyNote 仅今日；建议 dailyNoteTitle 纯函数日期参数化变体）；万级库 dot 计算 O(n) 一次性（C100 协同登记） |

### 1.5 token 引用（零新色值、零新 token）

月格/当日分区/分段控件全既有族：bg-alt（格 hover/选中底）、border/border-strong（hairline）、text/text-dim/text-faint（字阶三档）、accent-softer/accent-strong（今天标记浅染——btn-panel-active 同配方）、badge-{type}（当日列表行徽标）、font-size-caption/body/micro（字阶）、radius-sm/radius（圆角）、--space-3xs/xs/lg（间距）、--layout-list-width（列宽既有）；Icon chevron-left/chevron-right（sm 档）+ calendar-days（lg 档空态 glyph）；EmptyState 族（52px 容器零改动）。零新颜色 token、零新间距字面量（格高 40px/dot 6px 为结构值 §0.1）。

### 1.6 a11y

- **月格语义**：容器 role="grid" aria-label="日历月格"；格 = button 语义，aria-label 携带日期与笔记数双通道（「12月23日，3 篇笔记」/「12月24日，没有笔记」/「今天」）；他月日 aria-disabled。
- **键盘全路径**（uiux §6.2 升级口径）：入口可达（分段控件 Tab 序 + 命令面板 view.calendar 双入口）；格内方向键流转（左/右方向键移日、上/下方向键移周，roving tabindex——日历网格标准模式）+ Enter/Space 选中当日；当日列表行 Tab 序 + Enter 打开；Esc 不登记（非浮层——视图模式，退出 = 分段控件切回列表；决策登记 §10 差异表）。
- **焦点环**：:focus-visible 2px accent outline 全局规则自动覆盖（global.css L369-372）。
- **状态双通道**：今天 = accent 浅染（色通道）+ 字重 600（字重通道）+ aria「今天」（文本通道）；有笔记 = dot（形状通道）+ aria 计数（文本通道）——不靠颜色单通道。
- **纯图标按钮**（上月/下月导航）：title + aria-label 双全（「上一月」/「下一月」——SearchBar.tsx:269-279 先例口径）。

### 1.7 暗色

零新颜色 token → 暗色分区零改动，全族自动适配（accent 浅染族暗值既有；dot --text-dim 暗值 #a3adb8 既有；COLOR_TOKENS 名单零改动）。

### 1.8 窄窗防御

- 列表列宽 --layout-list-width 340px 固定不缩——日历面宽度无 960 特异变形（零专属风险；走查确认格内容不竖排：日期数字 12px nowrap + dot 6px 在 44px 格宽内容纳）。
- 月头行 flex-wrap（三控件整块折行——list-header-bulk 惯例 Bug #4 口径）；月标题 nowrap（防 CJK 逐字竖排）。
- 当日列表行 min-width:0 + 标题 ellipsis（list-item-title 先例）；当日分区 max-height + 内部滚动（月格固定高不挤压列表——纵向空间算式：列高 ≈600-52-0 ≈548，月格区 ≈400（月头 36+星期 20+6 行 240+分区头 28+边距），当日分区 ≈148 滚动容纳 ≥3 行）。
- 分段控件三段短标签（2-3 字 CJK）整块折行防御（list-header flex-wrap 在位）。

---

## 2. C84 数据库轻量视图（表格/看板投影）

**七要素映射**：布局与入口 = §2.1-§2.3；交互 = §2.4；状态五态 = §2.5；token = §2.6；a11y = §2.7；暗色 = §2.8；窄窗防御 = §2.9。

### 2.1 落位与视图切换（OQ2 收窄边界 + 裁定）

- **落位**：ItemList 新视图模式分支（C85 同构）；入口 = list-header 视图分段控件「数据库」段（§1.1）+ 二级分段控件「表格 / 看板」（.list-header 内控件组，flex-wrap 整块折行——窄窗折至第二行）。
- **OQ2 收窄硬边界（spec §2/§3 锁定，设计侧逐条落实）**：零配置只读投影（标签/类型/时间/媒体成组）+ 行内编辑仅限 C83 自定义属性值；**对象模型/关系/汇总/自动化/列定义一律不出现**——无拖拽排序（§2.3）、无汇总行、无关系列、无用户自定义列 schema（列 = 固定维度 + 属性键投影自动派生，零配置）。
- **视图态持久化**：dbSubView（table/board）入 prefs:setViewState（C85 同频道；回落 table）；排序控件与批量管理在数据库视图隐藏（投影面 = 扫描面，零批量扩展；computeVisibleIds 防御分支扩展归架构域登记）；行序 = 默认序（updatedAt 倒序——store.notes 现序，排序控件隐藏裁定理由：投影视图固定序零排序配置面，范围纪律）。
- **防全量重渲**（EARS「与 C100 协同」）：视图切换 = 分支切换零 IPC 零重拉（数据源 = 内存 notes，C01 先例）；属性列联合集 useMemo([notes])（watcher 刷新自动重算——待办视图同款）；行数 = 笔记数（实库 38 篇零压力；万级 = 批 4 C100 虚拟滚动承接，边界登记）。

### 2.2 表格视图（投影列结构 + 行内编辑）

- **列结构（零配置自动派生）**：标题 | 类型 | 标签 | 时间 | 媒体 | [自定义属性键列…]。
  - 标题列：sticky left（position: sticky + surface 底 + border-right 1px hairline 分隔——绝对禁令①豁免：1px 发丝分隔非彩色强调）；ellipsis + min-width:0。
  - 类型列：badge-{type} 文本（TYPE_LABEL 同语汇：图文/链接/视频/音乐——ItemList.tsx:54-59 同源）。
  - 标签列：逗号分隔文本微行（font-size-micro + text-dim + 单行 ellipsis + title 悬浮全量——tag-chip 组合在窄列折行破坏扫描性，文本形态裁定登记）。
  - 时间列：updatedAt 截断形（yyyy-MM-dd HH:mm——list-item-time 同语汇）微行 text-dim。
  - 媒体列：正文媒体引用计数（图文/音频/视频引用——内存 body 轻量计数，C01 零 IPC 先例；计数纯函数落位归架构域）显示「N 项」微行；零 = 「—」弱化（text-faint）。
  - 自定义属性列：列头 = 键名（micro 组头同族）；列集 = 全库笔记 custom 键并集（稀疏表语义：无值 = 空单元格）；全列渲染零截断 + 横向滚动承载（键数极端登记 §2.5 边界）。
- **行内编辑（仅限 C83 属性值——OQ2 锁定面）**：属性单元格点击 → 单行输入态（editor-input 族——NoteAttributesSection attr-value-input 同族单行编辑形态）；Enter/blur = 提交、Esc = 取消还原；提交 = note:update 既有通道全量 custom 语义（mtime 乐观锁 + CONFLICT 既有族披露——C83 同族）；校验 = lib/attribute-rows 共享同源纯函数（validateAttrValue——C83 双层校验第一闸同口径）；**编辑范围 = 既有键值修改**（键集由投影决定零列结构变更；新增/删除属性键 = C83 属性分区入口——数据库视图零新键创建面，收窄纪律）。
- **hover affordance 渐进披露**（spec §7 锁定）：属性单元格 hover = bg-hover + cursor: text（可编辑暗示）；固定维度列单元格 hover 无暗示（只读）。
- **行形态**：行高 = data-density 密度档同族驱动（紧凑/标准/宽松既有语汇，spec §8 密度纪律）；行点击 = selectNote 打开（属性单元格编辑态 stopPropagation——BulkRowCheck 同款防双触发）。
- **列头行**：micro 组头四 token；sticky top（list-header sticky 先例 L903-914 同族——横向滚动不影响纵向列头跟随）。

### 2.3 看板视图（分组裁定 + 卡片形态）

- **分组字段 = 类型**（固定枚举四列：图文/链接/视频/音乐——裁定理由：① 固定枚举列数稳定可预期（≤4 认知负荷）；② 标签维度列数随用户数据变化不可控，不适于看板列；③ 类型列即表格视图既有维度，两视图同源零新概念）。附录 C-8 登记。
- **列形态**：列宽 240px 结构字面量（⑥哲学一次性结构值；--layout-outline-width 240px 同值但语义独立不复用——layout token 按用途命名，复用 = 语义污染，附录 C-14）；列头 = 类型名 + 计数（micro 组头同族）；横向滚动（340px 列内 ≈1.4 列可见 + 右列 peek——窄屏看板标准形态）。
- **卡片形态**：标题（单行 ellipsis）+ meta 微行（时间 + 属性计数「N 项属性」——有自定义属性时）；卡片 = bg-alt 底 + 1px border + radius-sm + padding var(--space-md)；hover = border-strong；点击 = selectNote 打开。
- **零拖拽**（OQ2 收窄：拖拽跨列 = 改类型 = 对象模型/关系语义 + 跨笔记写面，收窄排除；附录 C-8 advisory 登记——若使用反馈良好后续批评估）。
- **空列**：列头照常 + 列身弱文本「暂无笔记」（text-faint micro——列内空态轻文本，C92 行级轻文本口径同族）。

### 2.4 交互

- 分段控件（一级视图/二级子视图）即切即投影；表格行/看板卡点击打开笔记；属性单元格行内编辑（§2.2）；切换视图清批量选择集（viewSignature 惯例扩展）。
- 保存失败披露：单元格近场 form-hint-error 微行（值回落上一合法值不写半态——C83 §3.4 同口径）+ CONFLICT 走既有族。

### 2.5 状态五态

| 态 | 设计 |
|---|---|
| 加载 | 零独立加载态——同步投影（内存 notes）；!ready 既有轻文本零改动 |
| 空 | 库无笔记 → EmptyState（file-text glyph lg +「知识库还是空的」既有文案同族——与列表空态同源零新文案）；自定义属性键并集为空 → 固定维度列照常渲染 + 零属性列（列结构零变更披露，非错误态） |
| 错误 | 属性行内保存失败（VALIDATION）→ 单元格近场 form-hint-error + 值回落（§2.4）；CONFLICT → 既有族披露 |
| 有值 | 表格行 / 看板卡（+ 属性值回显） |
| 边界 | 笔记极多 → 列表列原生滚动承载（虚拟滚动 = C100 批 4 承接登记）；属性键并集极端 → 全列 + 横向滚动零截断；单元格值超长 → 单行 ellipsis + title 悬浮全文（输入族既有行为）；密度档联动（data-density 同族）；看板空列弱文本（§2.3） |

### 2.6 token 引用

badge-{type} / tag 语汇 / editor-input / btn-sm / form-hint-error / bg-alt / bg-hover / border / border-strong / text 字阶 / micro 组头四 token / radius-sm / --space-md/lg / data-density 密度档——全既有族零新色值；Icon 零使用（表格/看板/分段控件全文本形态——密度纪律，登记：本屏零图标）。

### 2.7 a11y

- **表格语义**：容器 role="table" 族或原生 table 语义（前端按既有惯例落地）；列头行提供列标签（可见 micro 列签——C83 列头双通道同法）；属性单元格编辑态 aria-label 携带「{键名} 值」行语义（placeholder 不作唯一 label 红线）。
- **看板语义**：列 = region/section 语义（aria-label=类型名+计数）；卡片 = button 语义（可访问名 = 标题）。
- **键盘全路径**：入口可达（分段控件 Tab + 命令面板 view.database）；卡片/行 Tab 序流转 + Enter 打开；属性单元格 Tab 可达 + Enter 进入编辑 + Esc 取消；首版方向键二维流转登记为增强项（Tab 基线已满足全路径达标；S4 走查导航效率不足则跟进——诚实登记非欠账顺延）。
- **双通道**：编辑态 = 输入框形态（形状通道）+ 近场错误文本；只读列 = 文本通道。

### 2.8 暗色

零新颜色 token；editor-input 暗值 #10161c 族既有（C83 走查证实）；badge/bg-alt/border 暗值既有；暗色分区零改动；COLOR_TOKENS 零改动。

### 2.9 窄窗防御

- 表格：容器 overflow-x: auto 横向滚动（原生滚动条 --scrollbar-thumb token 既有）；标题列 sticky left 不随横滚移出视野；列 min-width 防挤压竖排（数据行禁折行——表格折行破坏扫描性，横向滚动为表格惯例口径）。
- 看板：列整块横滚（Bug #4「控件组以整块折行」同哲学——列不压缩）。
- 分段控件（一级+二级）：list-header flex-wrap 整块折行（窄窗折至第二行——在位防御）。
- 属性编辑态输入：editor-input 族宽度随单元格（min-width:0 可缩）；输入框不撑破行。

---

## 3. C87 文内查询块

**七要素映射**：布局与入口（语法载体）= §3.1-§3.2；交互 = §3.3；状态五态 = §3.4；token = §3.5；a11y = §3.6；暗色 = §3.7；窄窗防御 = §3.8。

### 3.1 语法载体裁定（提案 + 理由——spec §9「Spec 锁定语法」缺口闭合建议）

spec §9 C87 引「Spec 锁定语法」但 spec 未落具体记法（prd.md L190 提案「::query:: 或代码块约定」二选一未定）。**设计侧提案锁定：围栏代码块约定——info string 为 `query` 的 fenced code block**：

```query
tag:reading type:note
```

理由四点：① **解析排除口径天然复用**——FENCE_RE 状态机已有（wiki-refs.ts:26-27/headings/todo-extract 逐模块同口径副本先例），查询块内容天然被双链扫描/待办提取/大纲提取的围栏排除覆盖（零新增互斥处理——wiki 链接不会误解析查询文本内的 [[...]]）；② **思源侧退化天然成立**——围栏是 GFM 既有约定，思源侧按普通代码块渲染（纯文本零信息丢失，优雅降级无需转换，OQ3 同哲学）；③ **编辑态自明**——用户在 MarkdownEditor 中直接看到围栏与查询文本（零隐藏语法）；④ **零新渲染栈**——react-markdown 既有 code 围栏渲染路径，components 层拦截替换（§3.2），零新 remark 插件（spec §4 渲染管线纪律）。备选 ::query:: 行内记法否决理由：行内 span 解析复杂 + 退化后「::」符号噪音滞留文本。锁定确认归编排者/架构师（附录 C-4——施工前置裁定项）；shared/query-block.ts 职责（围栏识别纯函数 + 词法约定文档）归架构域。

### 3.2 渲染形态（与正文视觉区分）

- **拦截点**：react-markdown components 层——language-query 围栏（pre/code 节点 className 判定）替换为 QueryBlock 组件渲染；其余正文节点零影响（**块级隔离天然成立**——EARS「不得阻断其余正文渲染」在渲染结构上保证；QueryBlock 内部异常再兜底一层 try/catch 回落错误弱文本，§3.4）。
- **容器形态（.query-block，全 var 引用）**：bg-alt 底 + 1px border hairline + radius-sm + padding var(--space-md)——表面分层三级语汇（bg-alt 次级表面，uiux §3.2）；与正文（surface 阅读列）以底色 + 发丝边框双维区分，squint test 一眼可辨「这是嵌入的结果块非正文」。
- **块头**：组头弱化四 token「查询结果 · N 篇」（计数 = 实际返回数，cap 时见 §3.3）。
- **结果行**：单行结构 = 标题（ellipsis + min-width:0）+ badge-{type} 徽标 + 时间微行（font-size-micro + text-dim）；行高 = 密度语汇；hover = bg-hover；行点击 = selectNote 跳转（**只读跳转零定位**——查询结果是笔记级命中非段落级命中，定位会误导；与搜索行 openNoteAndLocate 语义区分登记）。
- **上限**：设计侧建议 10 条（附录 C-5——架构常量可校）；超出尾行弱文本「仅显示前 10 条结果」（font-size-micro + text-faint——C76 截断披露同哲学诚实披露，禁虚构全量）。
- **降级披露脚注（EARS「退化纯文本并披露」落实）**：容器尾微弱提示一行（组头弱化同族，文案定稿）「查询块在本地实时渲染；思源侧此标记以纯文本显示」——C83 属性分区脚注披露同族先例（NoteAttributesSection.tsx:227）；每块一行（查询块低频块面，显式披露优先于降噪；micro 弱化墨色噪音可控）。
- **查询文本口径**：围栏内容整体作为查询串（scanTokens 空白切分天然兼容多行——search-syntax.ts:76-109 词法零特判）；查询语法全家族复用（tag:/type:/task:/引号短语/-排除——EARS「复用 search-syntax AST」）。

### 3.3 交互

- **结果计算路径 = 既有两路编排复用**（EARS「复用 search-syntax AST 与 SearchService」；SearchBar doSearch 增量分支同款纯函数收敛）：含 textTokens → kb.search 索引路径候选 + filterHitsBySyntax 操作符后置过滤（search-syntax.ts:248-255）；纯操作符查询 → buildOperatorHits 内存路径（search-syntax.ts:263-271，同步）。零新检索模块零 IPC 新频道（复用清单 spec §5「C87/C86 search:query + 渲染层解析」口径）。
- 结果行点击跳转（§3.2）；围栏内容在编辑态为普通文本（零编辑态特殊交互——MarkdownEditor 零触碰）。
- 异步路径（索引）渲染期间 = 块内轻文本加载态（§3.4）；同步路径（内存）零加载态直出。

### 3.4 状态五态

| 态 | 设计 |
|---|---|
| 加载 | 仅文本 token 异步路径：块内轻文本「正在检索…」（loading ≠ empty 语义区分——ViewerEditor.tsx:328-329 注释口径同族）；纯操作符路径同步直出零加载态 |
| 空 | 查询合法零命中 → 块内弱文本「没有匹配的笔记」（text-faint——**行级/嵌入块空态用轻文本**，C92 附录 C-3 登记口径同族：EmptyState 五件套用于面板/区块级空态，正文嵌入块 52px glyph 容器会破坏正文节奏） |
| 错误 | ① 空值标记（tag:/type:/- 等无值 → emptyTag/emptyType/emptyExclude/emptyTask——search-syntax.ts AST 标志）→ 块内错误弱文本（form-hint-error 族，文案公式「发生了什么 + 怎么修」：「查询条件不完整：tag: 需要值」族）；② 解析/检索异常 → 错误弱文本兜底 + **块级隔离**（EARS 逐字：不阻断其余正文渲染）；③ 检索失败经状态栏分类披露中文（run() 口径） |
| 有值 | 结果行列表 + cap 弱文本（§3.2/§3.3） |
| 边界 | 多行围栏内容（空白切分兼容）；超宽查询 token（标题列 ellipsis 承载）；同文多查询块（每块独立状态独立披露——脚注每块一行）；万级库检索 <1s 验收线（search-service.ts:141-149 既有口径零退化——EARS 批次级通用） |

### 3.5 token 引用

bg-alt / border / text-faint / form-hint-error 族 / badge-{type} / 组头弱化四 token / radius-sm / --space-md / font-size-micro——全既有族零新色值；Icon 零使用（块头为文本组头——密度纪律；查询块零图标登记）。

### 3.6 a11y

- 结果行 = button 语义（可访问名 = 标题；Enter/Space 触发跳转）。
- 块头计数为文本通道；错误/空态为文本通道（form-hint-error/弱文本——不靠颜色单通道）。
- 块容器语义：role="region" aria-label="查询块结果"（前端按既有面板族惯例落地）；加载轻文本随块读出。
- 键盘：结果行 Tab 序流转（阅读列内）；零方向键要求（行级列表非网格）。

### 3.7 暗色

零新颜色 token；bg-alt/border/text-faint/badge/form-hint-error 暗值全既有；暗色分区零改动；COLOR_TOKENS 零改动。

### 3.8 窄窗防御

- 容器宽随阅读列（--layout-reader-width 840px 上限族；960px 窗阅读列 ≈420px——容器内边距 --space-md 不撑破）。
- 结果行标题 min-width:0 + ellipsis；徽标与时间微行 nowrap（短文本无逐字竖排风险）；块头「查询结果 · N 篇」nowrap。
- 脚注弱文本自然折行（内容行非按钮行——C88 理由行同口径）。

---

## 4. C86 块级引用与嵌入

**七要素映射**：布局与入口（语法与解析口径）= §4.1-§4.2；交互 = §4.3；状态五态 = §4.4；token = §4.5；a11y = §4.6；暗色 = §4.7；窄窗防御 = §4.8；降级披露 = §4.9。

### 4.1 语法与解析口径（OQ3 代理裁定落实）

- **语法**：自定 `[[note#anchor]]`（OQ3 代理裁定：自定语法 + 思源侧退化纯文本披露——OPEN-DECISIONS.md 在册）。note = 笔记标题（精确匹配 trim 大小写敏感——wiki-refs.ts:8-9/83-86 既有口径同族）；anchor = 目标笔记内标题文本（标题体系 = extractHeadings 既有 h1-h6；匹配 = trim 全等，同名歧义首个匹配——大纲同口径）。
- **片段范围**：锚标题起至下一个同级或更高级标题前（无则至文档尾）——标准节语义；**片段含锚标题本身**（所见即所得节；容器头仅承载目标笔记归属，零重复渲染——§4.2）。
- **排除口径沿 wiki-refs 逐字**（EARS「围栏与行内代码排除，口径沿 wiki-refs」）：FENCE_RE 状态机 + maskInlineCode 镜像 + `![[` 嵌入排除（wiki-refs.ts:26-31/81 先例）。
- **解析落位**：shared/wiki-links.ts transformWikiLinks 扩展（ViewerEditor.tsx:23/154 消费锚；spec §5「shared/wiki-refs.ts 扩展块锚」落位归架构域裁定）；**别名词法 [[note#anchor|别名]] 首版不支持**（块锚 = 结构引用，别名为展示层扩展面——登记附录 C-9）。
- **递归深度 1 硬限**：嵌入片段内出现的 [[note#anchor]] 标记不再二次嵌入（按行内链接/弱态常规渲染）——防无限嵌套与循环引用（A 嵌 B、B 嵌 A 场景天然阻断：深度 1 内层已是链接形态）。边界纪律登记。

### 4.2 渲染形态（三态分流）

- **态①：笔记与锚均存在 → 嵌入容器（.block-embed）**：1px border hairline + radius-sm + padding var(--space-md) + surface 底（区别于查询块 bg-alt——嵌入是「内容引用」语义，表面层级与阅读列同级加边框框定）；容器头 = 组头弱化四 token「{笔记标题}」（归属微行）；片段体 = 锚标题节内容经既有 ReactMarkdown 管线渲染（**同管线同口径**——片段内标题/列表/代码/图片全有效，零新渲染栈）；超长片段全量渲染零截断（嵌入语义 = 内容可见；极端推移 S4 走查登记）。
- **态②：笔记存在、锚不存在 → 弱化态**：笔记标题段 = renderWikiLink 同款可点内链（点击跳转目标笔记——ViewerEditor.tsx:463-476 同族）；锚段 = 弱化 span（--wiki-unresolved 弱化色 + 虚线下划线——wiki-link-unresolved 既有配方 global.css + title「未找到锚点「X」，点击打开笔记」）；点击 = 跳转笔记（零定位——锚不存在）。**锚级「点击创建」不做**：跨笔记正文写入超出只读边界 + 乐观锁/单任务锁面扩大——EARS「点击创建纪律扩展至块级」执行口径 = 笔记级创建不变（解释性裁定附录 C-10）。
- **态③：笔记不存在 → 未解析弱化态**：整段 [[note#anchor]] 呈 wiki-link-unresolved 同款弱化（弱化色 + 虚线 + cursor pointer + hover 提示）；点击 = createNoteFromUnresolved(笔记标题段) 既有动作（store.ts:1174）——创建的是笔记（空正文），锚点随创建丢弃（用户自行建锚标题——登记）。
- **点击嵌入容器（态①）**：打开目标笔记并定位到锚（openNoteAndLocate(noteId, anchorText)——C48 locateIntent 复用先例；歧义首个匹配口径）；容器 hover = border-strong（1px hairline 强调零 accent）。
- **渲染技术口径**：块级拆分渲染（正文按嵌入标记拆段，各段既有 ReactMarkdown 管线 + 嵌入段独立组件）或等价方案——前端技术自由，**块级隔离语义必须成立**（单块解析失败不阻断其余正文——EARS 同族纪律）。

### 4.3 交互

- 嵌入容器/弱化态点击跳转（§4.2 三态分流）；嵌入容器 hover 预览——**首版不做**（HoverPreviewCard 内链预览是笔记级悬停语义；嵌入容器体量大，悬停卡信息重复——登记扩展面）。
- 编辑态零特殊交互（[[note#anchor]] 在 MarkdownEditor 为普通文本——零触碰）。

### 4.4 状态五态

| 态 | 设计 |
|---|---|
| 加载 | 零加载态——同步解析（内存 notes + graph；标题/锚点匹配 O(文档) 一次性） |
| 空 | 锚存在但节内容为空 → 容器头 + 片段区弱文本「（本节暂无内容）」（text-faint micro——诚实披露非报错） |
| 错误 | 解析异常不阻断正文（块级隔离 + 回落弱化态②形态——降级不崩溃） |
| 有值 | 嵌入容器（态①）/ 弱化态（态②③） |
| 边界 | 超长片段全量渲染（零截断，S4 走查）；递归深度 1（§4.1）；同名锚歧义首个匹配；他月/他节标题含 # 字符（锚文本精确匹配承载——零转义语法首版登记）；同文多嵌入（每块独立解析独立态） |

### 4.5 token 引用

surface / border / border-strong / radius-sm / --space-md / 组头弱化四 token / --wiki-unresolved（既有 COLOR_TOKENS 在册 L108）/ text-faint / wiki-link 内链族（accent-strong 下划线先例）——全既有族零新色值；Icon 零使用（嵌入容器与弱化态全文本形态，密度纪律）。

### 4.6 a11y

- 嵌入容器 = role="region" aria-label="嵌入块：{笔记标题}"；容器点击 = button 语义（Enter/Space）。
- 弱化态 = 文本通道完整（title + 可见文本「未找到锚点」族——不靠颜色/虚线单通道传达语义）。
- 片段渲染随正文阅读序（屏幕阅读器线性读出零歧义）。
- 装饰零图标（本屏 Icon 零使用）。

### 4.7 暗色

零新颜色 token；--wiki-unresolved 暗值既有（COLOR_TOKENS 在册防漏调校）；嵌入容器 surface/border 暗值既有；暗色分区零改动。

### 4.8 窄窗防御

- 嵌入容器宽随阅读列；容器头微行 ellipsis + min-width:0；片段内容 min-width:0（长代码/表格走 markdown-body 既有承载——code 块横向滚动既有）。
- 弱化态行内 span 自然随文折行（零独立宽度面）。
- 960px 阅读列 ≈420px 容器容纳（--space-md 内边距不撑破）。

### 4.9 思源退化披露（EARS「退化纯文本并披露」落实）

- **退化行为**：同步推送时标记字节原样保留（零转换——同步引擎纪律），思源侧按纯文本显示（[[...]] 在思源侧非块嵌入语义）。
- **披露面建议（主案）**：同步推送含块锚/查询块的笔记时状态栏一次性披露（run() statusMessage 族，文案定稿）「本笔记包含块锚或查询块，思源侧将以纯文本显示」——归属架构域同步引擎钩子面。
- **备选案（若同步钩子面过大）**：嵌入容器 title 悬浮提示承载（「块锚嵌入 · 思源侧以纯文本显示」零视觉噪音）+ C87 查询块脚注已覆盖查询块侧。附录 C-6 advisory（架构师裁定归属）。

---

## 5. C108 模板斜杠命令与变量增强

**七要素映射**：布局与入口（触发与菜单形态）= §5.1-§5.2；交互 = §5.3；状态五态 = §5.4；token = §5.5；a11y = §5.6；暗色 = §5.7；窄窗防御 = §5.8；Esc 登记 = §5.9。

### 5.1 触发与菜单形态

- **触发条件 = 编辑态行首「/」**（行首 = 行内首个非空白字符位——裁定理由：① 模板插入是块级场景（行首语义）；② 防行中误触（路径「E:/tool」、分数「3/4」等行中 / 高频存在）；③ Notion/Logseq 行首触发同族惯例）。任意位置触发作备选登记（误触防御需同步建设，附录 C-11）。EARS「编辑态键入 / 唤起」在行首口径下落实（解释性裁定登记）。
- **菜单形态**：浮层（菜单类非模态）——编辑态作用域浮层；位置 = 编辑容器下挂（textarea 底缘附着，零光标像素计算可见性恒保证；光标行像素级锚定 = mirror div 技术增强备选登记，前端自由）；宽随编辑列（max-width 收敛——§7.3 浮层宽度防御）；max-height + 内部滚动；z-index 45 族（浮层阶梯登记注释随代码落地）；入场动效复用既有 keyframes 两选（kb-fade-in fast 150ms / kb-rise-sm-in base 250ms——前端按视觉重量自选，零新动效）。
- **菜单内容**：内置组（BUILTIN_TEMPLATES 3 套常量——组头「内置」+ BUILTIN_DESCRIPTIONS 同语汇摘要行）+ 自定义组（kb.templateList 既有频道——组头「我的模板」+ customSummary 首非空行 40 字截断同口径 TemplateDialog.tsx:27-31）；行 = template-item 同族（名称 + 摘要微行）；过滤 = 「/」后继续键入实时过滤（fuzzyRank——TemplateDialog.tsx:60-64 fuzzy.ts 同口径；**零独立输入框**——过滤词 = 「/」后正文键入，零新输入面）。
- **筛选/选择交互**：菜单打开期间 textarea 保持焦点 + keydown 拦截（ArrowUp/Down 移动高亮、Enter 选中、Esc 关闭菜单；其余键正常透传零输入侵入）；高亮行 = accent-softer 浅染（history-item-active 同族；菜单打开期瞬态高亮不占常驻 accent 配额——批 1 §8 登记口径）；鼠标点击行 = 选中。

### 5.2 插入语义与变量渲染

- **选中即插入**：① 移除本次触发的「/」字符（命令前缀非内容——替换语义，EARS「插入语义不覆盖既有内容」指模板不覆盖正文既有文本，前缀移除为菜单语义）；② 模板正文经 insertAtCursor 同族插入光标位（MarkdownEditor.tsx:66-82 既有函数；选区存在时替换选区 = 标准编辑语义用户显式意图，登记）；③ applyPlaceholders 变量渲染（templates.ts:99-114 C04 既有纯函数零改动）：{{date}}/{{time}} = 本地时区（localDateStamp/localTimeLabel 既有）、{{title}} = **当前笔记 meta.title**（裁定理由：插入既有笔记语境下用户期望 = 本篇标题；C04 新建场景「模板名」语义不适用——附录 C-12）；{{cursor}} 光标落位 = cursorOffset（applyPlaceholders 既有产出 + pendingEditorCursor 同族落位手法 MarkdownEditor.tsx:183-193）；④ 菜单关闭。
- **命名清洗**：template-name 共享模块既有纪律（sanitizeTemplateFileName——spec EARS 逐字）；插入面零新建文件零 .kbmeta/templates 写入（TemplateService 独占写纪律不变）——登记：本特性零命名面新增。
- **命令面板双入口**：template.insert 动作（§6.3 登记）——语义 = 确保编辑态（非编辑态先 startEditing）+ 打开斜杠菜单（开合信号源 = 模块级发布订阅，批 1 三先例同族机制 §8）；when 守卫 = 有选中笔记（note.attributes 同款先例）。

### 5.3 交互

- 行首键入「/」→ 菜单弹出（过滤词随后续键入累积）；Esc → 关闭菜单（「/」字符保留——用户自行删除或继续编辑；重开 = 再键入「/」，Notion 同族行为登记）；选中 → 插入 + 光标落位 + 菜单关。
- 模板列表数据：打开菜单时拉取 template:list（TemplateDialog 打开即拉同款；零新增缓存面）；内置组同步常量直出不依赖 IPC。
- 保存路径零改动（插入的是草稿文本——commitDraft/mtime 乐观锁既有族；保存由用户决策）。

### 5.4 状态五态

| 态 | 设计 |
|---|---|
| 加载 | template:list 异步：自定义组区轻文本「正在加载模板…」（loading ≠ empty 口径）；内置组常量同步首出 |
| 空 | 内置 3 套恒在 → 零全空态（登记不可达）；自定义组加载失败 → 组内轻文本「自定义模板加载失败，请关闭后重试」（TemplateDialog.tsx:104 同文案同族）+ 内置组照常 |
| 错误 | 加载失败披露同上（组内轻文本；零状态栏噪音——菜单内近场披露） |
| 有值 | 内置组 + 自定义组列表（过滤实时）；过滤无匹配 =「无匹配模板」轻文本（TemplateDialog.tsx:92/107 同文案） |
| 边界 | 模板量极大 → 菜单 max-height 滚动；超长模板名行 ellipsis（template-item-name 单行）；「/」后输入空格 = 过滤词字符（模板名无空格场景模糊匹配承载）；菜单打开中切换笔记（编辑态退出 → 菜单随卸载关闭——条件渲染卸载口径） |

### 5.5 token 引用

template-item/template-list 族既有（TemplateDialog 先例）；菜单容器 = 面板族配方（surface + 1px border + radius-lg + shadow-lg——link-panel 同配方）；组头弱化四 token；高亮行 accent-softer 浅染族；editor 容器既有——零新颜色 token、零新输入面、Icon 零使用（模板行文本形态——TemplateDialog 零图标先例同族）。

### 5.6 a11y

- **键盘全路径**：入口可达（行首「/」键入 + 命令面板 template.insert 双入口）；菜单内流转 = ArrowUp/Down + Enter（textarea 焦点保持 + aria-activedescendant 指向高亮项——增强通道，前端自由）；Esc 关闭（焦点零距离天然满足回还——焦点从未离开 textarea）。
- 菜单容器 role="listbox"（option = 模板行）aria-label="插入模板"；行文本 = 可访问名（名称 + 摘要微行读出）。
- 加载/失败/无匹配全为文本通道（双通道纪律）。

### 5.7 暗色

零新颜色 token；template-item/面板族/accent-softer 暗值既有；暗色分区零改动；COLOR_TOKENS 零改动。

### 5.8 窄窗防御

- 菜单宽随编辑列 + max-width 收敛（不超出容器——绝对定位面板锚定先例）；行文本 ellipsis + min-width:0；组头 nowrap。
- 菜单 max-height 随视口收敛（滚动承载）；960px 编辑列宽既有（阅读列同族）零特异变形。

### 5.9 Esc 序表插位（四处同步口径）

- **插位**：浮层段组末（tagColorPicker 之后、终态 3 段之前）——理由：斜杠菜单是编辑态作用域浮层，序表前插保证「Esc 先关菜单、再触发编辑态脏检查流」（终态段语义零改动）；与既有浮层实际无共存面（编辑态内零其他浮层），组末插位最简零干扰。
- **overlayOpen**：不入（非模态——inNoteFind/hitsPreview/captureOverlay/relatedPanel 同办）。
- **关闭语义**：菜单关闭（textarea 焦点保持零距离）；无执行态、Esc 即关（hitsPreview 同口径）。
- **四处同步清单**：① shortcut-table.ts 头注释序表追加行；② closeTopLayer 实现插位（tagColorPicker 检查之后）；③ overlayOpen 判定零改动（非模态）；④ 本文 §10 序表摘录更新。

---

## 6. icon 预算与批 2 治理面（C110 纪律搭载）

### 6.1 批 2 长尾迁移清单（豁免登记册收敛——8 文件 9 名 13 字形站点）

icon-governance.test.ts 豁免登记册（L296-305）8 条过渡条目 retire 条件均为「批 2 迁移后移除条目」+ 头注 L287-289「批 2 触达时随扫描区扩展生效并同批退役」——**批 2 = 长尾清零批**（全量迁移，非触达搭载制；uiux §4.7 批 2 行名单 + 登记册 retire 条件双源一致）。现状符号列一律 U+ 码位记法；性质标注沿批 1 口径。

| # | 文件:行号 | 现状符号（性质） | 图标名 | 语义 | 尺寸档 | 替换要点 |
|---|---|---|---|---|---|---|
| 1 | ItemList.tsx:464 | U+2611/U+2610 勾框/空框形（既有遗留，主正则区） | check-square / square | 待办完成/未完成行标 | 16px sm | OPEN-DECISIONS 批 2 设计议题裁定 = 迁移（§6.2）；aria-hidden 装饰面不变；.todo-check 行标位与 pin-star 16px 同档 |
| 2 | SearchBar.tsx:278 | U+2715 叉形（主正则区命中） | x | 搜索历史单删/关闭 | 16px sm | btn-sm 族；title 保留 |
| 3 | SearchBar.tsx:294 | U+25BE 下小三角（扩展区前瞻条目） | chevron-down | 过滤下拉 | 16px sm | 与文字「过滤」组合按钮内图标 |
| 4 | HitPreviewPanel.tsx:31 | U+2715 叉形（主正则区命中） | x | 命中预览关闭 | 16px sm | 同名两站点（#2） |
| 5 | HitPreviewPanel.tsx:42 | U+25B8 右小三角（扩展区） | caret-right | 命中预览项前缀 | 16px sm | aria-hidden 既有 |
| 6 | OutlinePanel.tsx:97 | U+25BE（扩展区）/ U+2023（广义符号区） | chevron-down / caret-right | 大纲折叠态双形 | 16px sm | 折叠/展开双态同名切换；caret-right 与 #5 同名两站点 |
| 7 | ViewerFindBar.tsx:99 | U+2715（主正则区）/ U+2191 / U+2193（扩展区） | x / chevron-up / chevron-down | 文内搜索关闭/上一个/下一个 | 16px sm | trio 同按钮组；U+2191/2193 作功能按钮用形 D4 边界不豁免（批 1 §1.6 登记口径兑现） |
| 8 | MediaPlayer.tsx:223/233 | U+23EA/U+23E9 双箭头形（扩展区） | rewind / fast-forward | 媒体 ±10s 跳转 | 16px sm | 与「10s」文本组合（uiux §4.7「配 10s 文本」） |
| 9 | ImportDialog.tsx:215 | U+26A0 警告三角（主正则区命中） | alert-triangle | 导入警示前缀 | 16px sm | form-hint-error 行内前缀；错误文本通道不变 |

**迁移名合计 9**：check-square / square / x / chevron-down / chevron-up / caret-right / rewind / fast-forward / alert-triangle（caret-right 单名收敛裁定：U+25B8/U+2023 双现状形同语义「折叠前缀」，登记册 retire 注记同为 caret-right 行——一名双站点，禁双形并存；uiux §4.7「chevron-right / caret-right」二名提案收敛为 caret-right 单名，附录 C-13）。

**豁免登记册收敛**：8 条批 2 过渡条目随迁移同批移除（登记册归零至仅 shortcuts.ts D4 键位记号永久豁免 1 条）；扫描区扩展（U+2191/2193/23EA/23E9/25B8/25BE/2023 扩展区码位入清零判定）随批生效——QA/架构断言面，设计侧登记义务（附录 B）。

### 6.2 待办框 OPEN-DECISIONS 议题裁定（设计侧）

OPEN-DECISIONS.md 在册「ItemList 待办框 U+2611/U+2610 渲染终形态」批 2 设计议题（Resolves When = 批 2 设计派发前）——**裁定：迁移 Icon 组件**（check-square/square 16px）。理由四点：① uiux §4.7 批 2 迁移行与登记册 retire 条件双源在册（迁移是既定路径非可选项）；② P0-1 主正则命中区（U+2600-26FF）——迁移后主正则面全清（U+2611/2610 是登记册中唯二主正则区遗留）；③ 描边统一语汇（stroke 1.5 全项目一致 vs 字体 glyph 字重基线漂移 uiux §4.3 缺陷 4）；④ 成本近零（单站点双态 + 两图标名 + aria-hidden 装饰面既有）。登记册「维持字形字符串」倾向注记的「内容忠实」语义由图标形态等价承载（check-square = 完成 / square = 未完成，语义映射不变）。登记册闭环请编排者执行（只追加 + 就地关闭铁律）。

### 6.3 批 2 新功能图标候选清单（预算内 3 枚 ≤5；零内联 emoji；topbar 零新增）

| 图标名 | 语义 | 落点 | 尺寸档 | 来源集与许可 |
|---|---|---|---|---|
| chevron-left | 月导航上一月 | C85 月头行纯图标按钮（btn-sm + title/aria-label 双全） | 16px sm | Tabler Icons（MIT）/ Lucide（ISC）双集均有 chevron-left 形——前端提取按条目三行注释登记（先例：Tabler MIT 主 + Lucide ISC 如实标注非 MIT） |
| chevron-right | 月导航下一月 | 同上 | 16px sm | 同上（与 caret-right 语义分立：导航 vs 折叠，命名不混用） |
| calendar-days | 日历/日期 | C85 当日空态 EmptyState glyph | 24px lg | Lucide（ISC）calendar-days 原生名（book-open/sliders-horizontal 同集先例）；或 Tabler calendar 族形择一提取 |

- **预算核算**：新功能新增 3 枚 ≤ uiux §4.10 每批约 5 枚纪律达标；uiux §4.10「数据库视图约 5 枚（table/kanban/calendar/gallery/sort）」预估随 OQ2 收窄形态作废——分段控件与表格/看板全文本形态零图标（密度纪律），「日历 2 枚」实际 = 月导航 chevron 对 + 空态 calendar-days（3 枚口径修正登记）。
- **零内联 emoji**：批 2 全部新表面（分段控件/月头/菜单/查询块/嵌入容器）零 emoji 字形零字符图标——功能图标一律 Icon 组件 SVG（EARS C110 口径）；本文档正文零字面 emoji（U+ 记法）。
- **topbar 零新增**：批 2 入口 = list-header 分段控件 + 编辑态「/」+ 命令面板动作——topbar 零按钮（D8 纪律零违反）。
- **icon-paths.ts 行数预警（施工前置登记）**：现 245 行（≤300 硬上限 icon-governance.test L497-502）+ 批 2 增 12 名（9 迁移 + 3 新增，每枚含三行注释约 5-8 行）预计 310-350 行——**必然触发 §1.1 拆分预案**（icon-paths.ts:73-74：逼近 250 预警线按功能域拆 icon-paths-core/objects/media 三文件 + 聚合文件恒短）；拆分执行归前端/架构（分工细则自由），设计侧登记预警与触发事实（附录 C-15）。

### 6.4 命令面板动作计数守护预评估（bulk-pdf-plan 受控更新登记同族纪律）

- **新增 3 动作（36→39，≤3/批纪律顶格达标）**：

| 动作 id | label（定稿） | keywords | group | when 守卫 | 落位 |
|---|---|---|---|---|---|
| view.calendar | 日历视图 | ['日历', '日期', '月历', 'calendar', 'date'] | 视图 | 恒可见（行为 = 互斥收敛：进入日历退出回收站/待办/搜索态——view.trash 先例 commands.ts:129 同族） | C85 分段控件同函数双入口（OQ9） |
| view.database | 数据库视图 | ['数据库', '表格', '看板', '投影', 'database', 'table', 'kanban'] | 视图 | 恒可见（互斥收敛同上） | C84 分段控件同函数双入口 |
| template.insert | 从模板插入 | ['模板', '插入', '斜杠', 'template', 'insert', 'slash'] | 动作 | 有选中笔记（note.attributes 同款） | C108 斜杠菜单同信号源双入口（§5.2） |

- **受控更新登记惯例**：commands.ts 头注释增量行惯例（批 1「批 1 增量：note.attributes（…34→35 动作，OQ9 双入口）」同款体例——批 2 三行增量注释随施工落地）；bulk-pdf-plan.ts 受控文案登记同族纪律（文案定稿逐字：上表 label/keywords 即定稿源）；动作数计数守护断言面（若 QA 建命令计数断言则 36→39 同步——附录 B 登记）。
- **顶格预警**：39 动作已近「搜索优先、浏览为辅」临界（uiux §5.5 设计侧预警原文口径）——**批 3 零余量预警登记**：批 3 若需 >3 动作须走分组折叠评审（新组需评审纪律 + 面板顶层组 ≤5 认知负荷红线）。

---

## 7. 批 1 交接评估（rig 走查 P2 六项处置 + glyph 色决策建议）

依据：rig-0.17.0/walkthrough-report.md §3 P2 六项 + §4 glyph 实算。设计侧逐项处置如下。

### 7.1 P2-1 动作行 960px 折行 5-6 行垂直占用 → 收纳方案评估

- **评估结论**：① 分组收纳方案 = **对本痛点无效**——视觉分组（面板组/动作组/文件组间距或分隔）不减少按钮总宽，960px 折行数不变（5-6 行维持），零收益；② 溢出菜单方案 = **有效**——more-horizontal 1 枚图标按钮收纳低频动作（候选：复制正文/在文件夹中显示/复制路径/导出 PDF 四枚纯文本按钮 → 动作行 18 → 14 枚，折行 5-6 → 约 3-4 行）；③ 图标化去文字 = **否决**——可发现性损失（新手用户红旗：纯图标导航无文字，角色化测试纪律）。
- **批 2 处置：不实施**。理由：非 spec 批 2 锁定项（范围纪律 §0-7）+ P2 观察项非缺陷 + 交互模式变更影响全体用户肌肉记忆（Product 寄存器「赢得熟悉感」标杆反向）。**预案预登记**：more-horizontal 入图标候选预登记（不激活——后续批若 S4/用户反馈确认痛点则激活，届时 +1 枚预算评估）；批 2 动作行零新增按钮（C85/C84 入口 = list-header 分段控件非动作行）——动作行累加宽不变（18 枚），rig 折行现象批 2 维持现状（防御在位无溢出竖排）。

### 7.2 P2-2 glyph 色决策点 → 设计侧建议：维持 --text-dim（决策点闭合）

- **建议：维持现状（--text-dim），不升级 --accent-strong**。理由四点：① 实算全达标有余量（批 1 走查 §4：4.47-6.98，UI 组件口径 3:1 阈值余量约 50%）；② accent 配额保护——空态 glyph 11 处与动作行激活态可同屏，批 2 新面（日历今天标记/列表选中态）已使 accent ≤2 配额趋紧，glyph 全面 accent 化将系统性击穿配额红线；③ 基调纪律——emoji 彩色 → 单色描边的整体基调下调是 C110 治理的预期效果（柔和弱化墨色与容器渐变协调），glyph 跳青绿强调色会部分对冲该下调并产生「每处空态都在喊话」噪音；④ 升级路径保留——--accent-strong 单 token 切换几何零改动（批 1 §1.4 登记不变），**再评估触发器 = S4 走查认为整体过于沉寂**（非批 2 默认动作）。
- 结论：登记为「维持」，决策点闭合；升级路径继续在册待触发。

### 7.3 P2-3 搜索视图列表卡 snippet 命中片段形态（原始 Markdown 记号）→ 评估：建议渲染层去记号（advisory）

- **现状**：搜索行 snippet = 命中片段原文（含「##」等 Markdown 记号——检索索引层 body 切片天然携带；批 1 零改动面既有形态）。
- **设计侧建议（若编排者决定纳入）**：渲染层去记号后保持高亮——hit.snippet 经 Markdown 记号剥离纯函数（标题记号/强调/链接语法/列表记号等——**shared/preview-text.ts extractPreviewText 同族先例**，悬浮预览卡已用其产纯文本摘要）→ Highlighted <mark> 高亮维持 → 2 行 clamp 不变。成本近零（lib/ 纯函数约 20 行）收益实在（扫描面一致性——列表卡/悬浮卡/搜索行三表面同语汇）；**索引层零触碰**（热路径纪律——snippet 生成管线不动，剥离在渲染层）。
- **批 2 处置**：非 spec 锁定项——advisory 提请编排者裁定是否搭载批 2（设计侧倾向搭载：与 C110 治理同属「表面一致性」主题，且 ItemList.tsx 批 2 必触达）。若纳入：形态规格如上 + S4 搜索行明暗双底走查。

### 7.4 P2-4 面板悬浮形态登记口径 → 登记闭环（零改动）

z-45 族悬浮覆盖阅读区 = 互斥组五成员同构设计形态（互斥保证任一时刻至多 1 面板可见——单见保证）；覆盖正文是悬浮面板形态的有意取舍（阅读语境保持优先，一键即关）。批 2 零新增此类面板：C85/C84 = 列表列视图模式（非浮层）；C108 菜单 = 编辑态作用域浮层（z 45 阶梯登记 §5.1）；C87/C86 = 正文内嵌块（零浮层）。批 3 AI 面板（D7 建议案）沿用同族口径。登记闭环。

### 7.5 P2-5 C88 加载轻文本捕获窗口限制 → 接受登记（零设计侧动作）

小库 IPC 解析 <300ms 致截图无法落入加载相位——诚实披露纪律正确（不伪造截图）；双证据充分（源码分支 RelatedPanel.tsx:141「正在计算相关笔记…」+ test-report §4.5 映射在册）；S4 惯例维持「源码分支 + DOM 探针」口径，加载轻文本形态不强制截图。登记闭环。

### 7.6 P2-6 种子稀有字 artifact → 接受登记（零设计侧动作）

种子文本 artifact（真实内容不会连续稀有字）；12.5px caption-lg 为既有 token 档非批 1 引入值；非应用缺陷。登记闭环不修。

---

## 8. store 处方勘误协调口径（与架构师——批 1 文档只读，本节供勘误落笔参考）

### 8.1 事实核对（批 1 实落机制 vs 设计处方）

- **批 1 DESIGN §4.1 处方**：C88 相关面板「入三面板互斥组作第五成员（setViewerPanel 联合类型扩展 'related'）」；§3.1 处方：C83 属性分区「会话态不落盘（组件本地 state 档）」。
- **实落机制**（store.ts 零触碰红线下）：① lib/related-panel.ts 模块级发布订阅信号源（开合 + Esc 关闭通道——related-panel.ts:1-16 头注自证「store.ts 零触碰纪律下模块级发布订阅为唯一共享面」）；② ViewerEditor 组件本地态 relatedOpen/attrsOpen；③ 双向互斥（开相关必关其余 = setViewerPanel(null) 既有语义；其余四任一打开经 ViewerEditor effect 反向收起本面板）；④ lib/attributes-toggle.ts（C83 同族信号源）；⑤ lib/summary-state.ts（C92 载荷切片 observable——useSyncExternalStore）。**共享面先例三枚在册**：attributes-toggle / related-panel / summary-state。
- **语义等价论证**：互斥行为零差（任一时刻 ≤1 面板可见——双向互斥 = 联合类型互斥的等价表达）；Esc 序表语义零差（tryCloseRelatedPanel 序层消费，§4.5 插位不变）；持久化面零差（会话瞬态不落盘同档）。实现路径差异唯一原因 = 任务书红线「store.ts 零触碰」优先级高于设计文档处方（红线 > 处方）。

### 8.2 勘误口径建议（供架构师/编排者落笔——批 1 文档设计侧只读不改）

1. **batch1/DESIGN.md §4.1 勘误脚注建议文案**：「勘误（批 2 设计轮核对）：实现以『模块级信号源（lib/related-panel）+ 组件本地态 + ViewerEditor 双向互斥 effect』等价消解——store.ts 零触碰红线优先；setViewerPanel 联合类型处方的互斥语义由互斥 effect 承载，行为零差（证据：lib/related-panel.ts:8-11 头注）。§3.1 组件本地态处方同口径落实（lib/attributes-toggle 信号源 + 本地态）。」
2. **system-design §5 store 处方**同族勘误归架构师登记（QA advisory 在册项）。
3. **批 2 机制口径固化（本契约采用）**：批 2 设计文档共享状态处方直接采用「模块级 observable/发布订阅信号源 + 组件本地态」机制（三先例 = 惯例），不再复述 store 联合类型处方；机制选择三档表——跨组件瞬态共享 = 模块级信号源（C108 斜杠菜单开合信号同族：编辑态浮层由命令面板动作唤起，双入口共享面）；跨会话持久 = prefs 频道（C85/C84 视图态 prefs:setViewState——架构契约面）；组件内部 = 本地 state（C85 浏览月份/选中日期、C108 菜单高亮项）。
4. **OPEN 项**：无待决——勘误执行归属架构师/协调者；本契约 §1-§5 全部状态处方已按三档表落位（零 store 联合类型复述）。

---

## 9. 页面设计提示词（供前端子代理直接消费）

> 通用约束（六段共用，批 1 提示词节同款）：消费既有 .btn 家族 / template-item 族 / form-hint 族 / EmptyState / 组头弱化四 token / 激活浅染族 / 面板配方（link-panel），禁另起体系；一切视觉参数走 token 引用（分区外零字面量，tokens.test ①；结构值豁免口径见 §0.1）；动效仅 fast 150ms（hover/选中/菜单淡入）与 base 250ms（面板/菜单上浮入场）两档，入场复用 kb-rise-sm-in / kb-fade-in 先例，禁新缓动、禁弹跳缓动（P0-3）、禁动画 width/height/top/left/margin（零布局属性动画红线）；reduced-motion 由全局归零规则（global.css L384-389）自动覆盖，零逐组件处理、零 JS 动效；退场即时（条件渲染卸载，不做退场状态机）；图标一律 Icon 组件（§6 名单），装饰 aria-hidden、纯图标按钮 title+aria-label 双全。

### 提示词 1：日历视图（C85）

组件结构：ItemList 新视图模式分支（viewTodos 同构——互斥收敛 + viewSignature 清选择集扩展）；list-header 增 .list-view-switch 分段控件（三段「列表/日历/数据库」，激活段中性强调 bg-alt+600——§1.1 裁定，零 accent）；日历面 = 月头行（月标题「2026年M月」font-size-body/600/text + Icon chevron-left/right sm 纯图标按钮 btn-sm + 「今天」btn-sm）+ 星期行（micro 组头，周一首列）+ 月格 grid（7 列 1fr，格高 40px 结构字面量，格 = 日期数字 caption + dot 6px --text-dim；今天 = accent-softer 底 + accent-strong 字 + 600；选中日 = bg-alt + inset 1px border-strong 中性；他月日 text-faint 不可点）+ 当日分区（组头「M月D日 · N 篇」+ 行 = 标题 ellipsis + badge-{type} + 时间微行，max-height 内部滚动）。交互：点日期 → 当日分区投影（updatedAt 本地日期切片，localDateStamp 口径；两段式同屏零视图切换；行点击 selectNote）；翻月跨年正确；视图态 viewMode 经 prefs:setViewState 持久化（缺键回落 list），浏览月份/选中日期组件本地瞬态。五态：零加载 / 当日空 = EmptyState（calendar-days lg +「该日没有笔记」+「为这天创建每日笔记，或在月格中选择其他日期」+「创建每日笔记」按钮——非今日动作语义待架构锁定）/ 零错误面 / 有值 / 边界（闰年、6 行格、万级 O(n)）。a11y：grid 语义 + 格 aria-label 日期笔记数 + 方向键 roving + Enter 选中 + 双通道（今天 = 色+字重+aria；dot = 形状+aria 计数）。token：全既有族零新值（§1.5）。动效：零新动效（分段/翻月为即时状态更新）。reduced-motion：自动覆盖。走查：960px 月格容纳 + 当日分区滚动 + 分段控件折行 + 明暗双底（今天标记/dot/选中日三态）。

### 提示词 2：数据库视图（C84）

组件结构：ItemList 新视图模式分支（C85 同构）；二级分段控件「表格/看板」（.list-header 控件组 flex-wrap 整块折行）；dbSubView 入 prefs:setViewState（回落 table）；排序控件与 BulkHeaderControls 在数据库视图隐藏。表格视图：列 = 标题（sticky left + surface 底 + border-right 1px hairline）| 类型（badge-{type}）| 标签（逗号文本微行 + title 全量）| 时间（yyyy-MM-dd HH:mm 微行）| 媒体（正文媒体引用计数「N 项」/零「—」text-faint）| 属性键列（全库 custom 键并集，列头 micro 键名）；列头行 sticky top（list-header 先例）；容器 overflow-x auto；行高 data-density 同族；行点击 selectNote（属性格编辑 stopPropagation）。行内编辑：属性单元格点击 → editor-input 单行输入（Enter/blur 提交、Esc 取消；提交 = note:update 全量 custom + fresh 读取乐观锁——NoteAttributesSection save 同族；校验 = attribute-rows validateAttrValue 同源；VALIDATION 近场 form-hint-error 微行 + 值回落；键集零变更——新键走 C83 分区）；hover affordance = bg-hover + cursor text（仅属性格）。看板视图：类型四列（列宽 240px 结构字面量横滚）+ 列头类型名计数 + 卡片（标题 ellipsis + 时间/属性数微行，bg-alt+1px border+radius-sm+--space-md，hover border-strong，点击 selectNote）+ 空列弱文本「暂无笔记」；零拖拽（OQ2 收窄）。五态：零加载 / 库空 = EmptyState file-text 既有文案 / 属性保存错误近场 / 有值 / 边界（键并集极端全列横滚、值超长 ellipsis+title）。a11y：table 语义 + 列签可见 + 卡片 button 语义 + 单元格 aria「{键} 值」+ Tab/Enter/Esc 全路径。token：全既有族零新值零图标（§2.6）。动效：零新动效。reduced-motion：自动覆盖。走查：960px 表格横滚 + sticky 标题列 + 看板列横滚 + 属性编辑态 + 明暗双底。

### 提示词 3：文内查询块（C87）

组件结构：语法载体 = query info-string 围栏（§3.1 提案锁定——施工前编排者/架构师确认）；react-markdown components 层拦截 language-query 围栏 → QueryBlock 组件（其余正文零影响块级隔离；组件内 try/catch 兜底错误弱文本）；查询文本 = 围栏内容（scanTokens 空白切分多行兼容）；结果计算 = 既有两路编排复用（textTokens → kb.search + filterHitsBySyntax；纯操作符 → buildOperatorHits——search-syntax.ts 纯函数同源零新模块）；结果行 ≤10 条（建议值架构常量可校）+ cap 弱文本「仅显示前 10 条结果」；行 = 标题 ellipsis + badge-{type} + 时间微行，点击 selectNote（零定位）；容器 .query-block = bg-alt + 1px border + radius-sm + --space-md；块头组头「查询结果 · N 篇」；尾脚注微弱提示「查询块在本地实时渲染；思源侧此标记以纯文本显示」（C83 脚注同族）。五态：异步路径轻文本「正在检索…」/ 零命中弱文本「没有匹配的笔记」（行级轻文本口径——EmptyState 不引入正文嵌入块）/ 空值标记（emptyTag/emptyType/emptyExclude/emptyTask）错误弱文本「查询条件不完整：{前缀} 需要值」+ 异常兜底不阻断正文 + 状态栏分类披露 / 有值 / 边界（多查询块独立态）。a11y：行 button 语义 + region 语义 + 文本通道全量。token：全既有族零新值零图标（§3.5）。动效：零新动效。reduced-motion：自动覆盖（本屏零动效）。走查：查询块与正文明暗双底视觉区分（squint test）+ 错误态 + cap 弱文本 + 960px 阅读列容器。

### 提示词 4：块级引用与嵌入（C86）

组件结构：解析 = shared/wiki-links transformWikiLinks 扩展块锚（落位归架构；排除口径沿 wiki-refs FENCE_RE + maskInlineCode + ![[ 逐字）；[[note#anchor]] 三态分流（§4.2）：① 笔记+锚存在 → .block-embed 容器（surface + 1px border + radius-sm + --space-md；容器头组头「{笔记标题}」；片段 = 锚标题节内容含锚标题经既有 ReactMarkdown 管线渲染——同管线同口径；点击 = openNoteAndLocate(noteId, anchorText) C48 复用；hover border-strong）；② 锚不存在 → 标题段 renderWikiLink 同款内链 + 锚段 --wiki-unresolved 弱化虚线 + title「未找到锚点「X」，点击打开笔记」（点击跳笔记零定位——锚级创建不做，§4.1 裁定）；③ 笔记不存在 → wiki-link-unresolved 整段弱化 + 点击 createNoteFromUnresolved(标题段) 既有动作。片段范围 = 锚标题至下一同级或更高级标题（无则文档尾）；递归深度 1 硬限（片段内标记不二次嵌入）；别名首版不支持。渲染技术 = 块级拆分或等价（前端自由，块级隔离语义必立）。五态：零加载 / 空节弱文本「（本节暂无内容）」/ 解析异常回落弱化态不阻断正文 / 有值 / 边界（超长片段全量、同名锚首个匹配、# 字符锚文本、同文多嵌入）。思源退化披露 = 同步推送状态栏一次性「本笔记包含块锚或查询块，思源侧将以纯文本显示」（主案归架构同步引擎；备选嵌入容器 title 承载——附录 C-6）。a11y：region + button 语义 + 弱化态文本通道。token：全既有族零新值零图标（§4.5）。动效：零新动效。reduced-motion：自动覆盖。走查：三态明暗双底 + 嵌入容器与正文/查询块形态区分 + 960px 阅读列。

### 提示词 5：模板斜杠菜单（C108）

组件结构：触发 = 编辑态行首「/」（行内首个非空白字符位——§5.1 裁定）；菜单浮层 = 编辑容器下挂（textarea 底缘附着，z 45 阶梯登记，宽随编辑列 max-width 收敛，max-height 滚动，入场 kb-fade-in/kb-rise-sm-in 两选一零新动效）；内容 = 内置组（BUILTIN_TEMPLATES + BUILTIN_DESCRIPTIONS 同语汇）+ 自定义组（kb.templateList 打开即拉 + customSummary 同口径）+ template-item 同族行；过滤 = 「/」后键入实时 fuzzyRank（零独立输入框）；键盘 = textarea 焦点保持 + 菜单开期间 keydown 拦截（ArrowUp/Down 高亮移动 accent-softer 浅染、Enter 选中、Esc 关菜单「/」保留、其余键透传）；选中插入 = 移除触发「/」+ insertAtCursor 同族插入 + applyPlaceholders 渲染（{{date}}/{{time}} 本地时区、{{title}} = 当前笔记 meta.title、{{cursor}} cursorOffset 落位 pendingEditorCursor 同族手法）+ 菜单关；开合信号源 = 模块级发布订阅（批 1 三先例同族——命令面板 template.insert 双入口：确保编辑态 + 开菜单）；Esc 序表组末插位四处同步（§5.9）。五态：自定义组加载轻文本 / 加载失败组内轻文本「自定义模板加载失败，请关闭后重试」+ 内置照常 / 内置恒在无全空态 / 过滤无匹配「无匹配模板」/ 边界（模板名 ellipsis、切笔记菜单随卸载）。a11y：listbox/option + aria-activedescendant（增强）+ 文本通道全量 + 焦点零距离回还。token：template-item/面板族/组头四 token/accent-softer 全既有零新值零图标（§5.5）。动效：入场两档既有，退场即时。reduced-motion：菜单直出功能零缺失。走查：菜单形态明暗双底 + 960px 编辑列 + 键盘全路径实测（触发/流转/选择/Esc）。

### 提示词 6（治理搭载，可与特性并行）：icon 批 2 长尾清零（C110 续）

组件结构：§6.1 迁移清单 8 文件 9 名 13 字形站点逐点替换（Icon 组件 sm 档 16px；todo-check 位与 pin-star 16px 同档先例；MediaPlayer rewind/fast-forward 配「10s」文本；ImportDialog alert-triangle 行内前缀）；icon-paths.ts 增 12 名（9 迁移 + chevron-left/chevron-right/calendar-days）——**行数拆分预案必然触发**（245 现行 + 增量 > 300 硬上限：icon-paths-core/objects/media 三文件 + 聚合，§6.3 预警）；每枚三行注释（name/语义/来源集与许可——Tabler MIT 主 + Lucide ISC 如实标注先例）；icon-governance.test 豁免登记册 8 条批 2 条目同批移除（收敛至 shortcuts.ts D4 永久豁免 1 条）+ 扫描区扩展（扩展区码位入判定）断言同步——测试面归 QA/架构，设计侧登记义务。a11y：装饰 aria-hidden 既有面不变；ViewerFindBar trio 纯图标按钮 title+aria-label 双全。走查：迁移 8 文件逐站点明暗双底截图（附录 B 清单）。

---

## 10. Esc 序表与互斥登记汇总（批 2 快照）

**批 2 变更后 closeTopLayer 终态序表摘录（浮层段，粗体 = 批 2 新插位）**：

commandPalette → quickSwitcher → shortcutHelp → settings → syncPanel → linkCollector → videoSaver → exportDialog（锁）→ tagDialog（锁）→ templateDialog → advancedFilter → backupDialog（锁）→ importDialog（锁）→ lightbox → inNoteFind（非模态）→ hitsPreview（非模态）→ relatedPanel（非模态）→ captureOverlay（非模态）→ unsavedChanges → tagsManage（锁；与 tagColorPicker 同开态前置专检）→ renameConfirm（锁）→ mergeConfirm（锁）→ tagColorPicker（非模态，原组末）→ **slashMenu（非模态，C108，组末新插位——关闭 = 菜单收起，textarea 焦点零距离）** → 焦点模式 → 编辑态 → 搜索态。

**登记差异表**：

| 项 | 批 2 处置 | 理由 |
|---|---|---|
| slashMenu（C108） | 入序表（tagColorPicker 后组末插位），不入 overlayOpen | 编辑态作用域非模态浮层；前插保证「Esc 先关菜单再触发编辑态脏检查」（§5.9） |
| 日历/数据库视图（C85/C84） | 不入序表 | 列表列视图模式非浮层；退出 = 分段控件切换（决策登记） |
| 查询块/嵌入（C87/C86） | 不入序表 | 正文内嵌块零浮层 |
| overlayOpen 名单 | 零改动（18 项不变） | 批 2 无新模态对话框 |
| setViewerPanel 互斥组 | 零改动（五成员维持） | 批 2 零新增右侧面板；C108 菜单为编辑态作用域（§8 机制三档表） |

**四处同步义务**（slashMenu 插位落地时）：序表头注释（shortcut-table.ts）/ closeTopLayer 实现插位 / overlayOpen 判定（零改动确认）/ 本文档序表摘录。

---

## 11. accent 配额、认知负荷与累加宽自查

- **accent 每屏 ≤2 配额核算（批 2 新面逐屏）**：
  - 日历视图屏：今天标记 1 处（accent-softer 底 + accent-strong 字）+ 当日列表选中行 1 处（list-item.active 既有浅染）= 2，配额内；分段控件激活段 = 中性强调零消耗（§1.1 裁定）；dot = --text-dim 零消耗。
  - 数据库视图屏：行/卡选中态至多 1 处（既有浅染）；属性编辑态 = 输入框形态 + focus 环（系统级细着色不计视觉面——批 1 §8 口径）= ≤1，配额内。
  - 查询块/嵌入屏：零 accent 大面积（容器 bg-alt/surface + hairline；内链下划线 accent-strong 为既有内链语汇瞬态），配额内。
  - 斜杠菜单屏：高亮行浅染 = 交互瞬态高亮不占常驻配额（批 1 §8 related 当前项登记口径），配额内。
- **认知负荷**：分段控件三段 ≤4 项限制内；看板四列 = 固定枚举可预期；斜杠菜单内置 3 + 自定义组（过滤收敛扫描面）；日历格 = 网格导航面非决策面（点选即投影零多步决策）。
- **动作行累加宽**：批 2 零新增动作行按钮（分段控件在 list-header 非动作行）——18 枚维持，rig P2-1 折行现象维持登记（§7.1）。
- **命令面板动作数**：36→39 顶格达标（≤3/批）；批 3 零余量预警已登记（§6.4）。
- **icon-paths.ts 行数**：拆分预案触发登记（§6.3）——施工前置项。

---

## 附录 A：a11y 验收清单套用（uiux §6.4 十项 × 批 2 五特性逐项预演）

| # | 清单项 | C85 日历 | C84 数据库视图 | C87 查询块 | C86 块级引用 | C108 斜杠菜单 |
|---|---|---|---|---|---|---|
| 1 | 文字明暗双底 ≥4.5:1；UI 组件 ≥3:1；色点类 ≥3:1 | 达标：dot --text-dim 4.47-6.98 实算在册（批 1 走查 §4 同 token 证据）；日期数字 text 正文档；今天 accent-strong 双底既有 | 达标：全既有族（micro 列签 text-faint 为元信息级组头先例同档） | 达标：微行 text-dim/text-faint 既有；错误 form-hint-error 既有 | 达标：--wiki-unresolved 暗值在册（COLOR_TOKENS L108）；弱化态文本通道 | 达标：template-item 族既有；摘要微行 text-dim 既有 |
| 2 | 图标按钮 title+aria-label 双全；装饰 glyph aria-hidden | 达标：上月/下月导航纯图标按钮双全（§1.6）；EmptyState 容器 aria-hidden 既有 | 不适用（零图标） | 不适用（零图标） | 不适用（零图标） | 不适用（零图标） |
| 3 | 键盘全路径：入口可达/流转完整/当前项高亮/Esc 焦点回还 | 达标：分段控件+面板动作双入口；grid 方向键 roving + Enter；Esc 不登记为显式决策（视图模式非浮层，§1.6/§10） | 达标：Tab/Enter/Esc（编辑态）；箭头二维流转登记增强项非欠账顺延（§2.7） | 达标：行 Tab/Enter；零 Esc 面（正文块） | 达标：容器/弱化态 button 语义 Enter/Space | 达标：「/」+面板双入口；Arrow/Enter/Esc 焦点零距离（§5.6） |
| 4 | 新浮层无自建 window Esc 监听；closeTopLayer 四处同步 | 不适用（零浮层） | 不适用（零浮层） | 不适用（零浮层） | 不适用（零浮层） | 达标：slashMenu 入序表四处同步清单（§5.9/§10），零自建监听 |
| 5 | reduced-motion 下动效归零且功能不缺失 | 达标：零新动效（分段/翻月即时更新） | 达标：零新动效 | 达标：零动效 | 达标：零动效 | 达标：菜单入场归零后直出（条件渲染语义不变） |
| 6 | 状态双通道，不靠颜色单通道 | 达标：今天 = 色+字重+aria；dot = 形状+aria 计数 | 达标：编辑态 = 输入框形状+近场文本；错误 = 文本 | 达标：错误/空/cap 全为文本通道 | 达标：弱化态 = 虚线+文本 title（形状+文本双通道） | 达标：高亮 = 浅染+键盘态；失败 = 文本 |
| 7 | 空态挂 EmptyState 统一形态；loading ≠ empty | 达标：当日空 EmptyState 四件全（glyph+title+description+actions）；库空同形态 | 达标：库空 EmptyState 既有文案；属性键空 = 列结构披露非空态（§2.5） | 达标：零命中 = 行级轻文本（C92 附录 C-3 口径——正文嵌入块豁免 EmptyState 理由登记）；加载 = 轻文本严格区分 | 达标：空节 = 弱文本（嵌入块口径同族）；未解析 = 弱化态本身即披露 | 达标：内置恒在无全空态；加载失败 = 组内轻文本；loading ≠ empty 区分 |
| 8 | 错误经 run() 落状态栏中文；终态单面；破坏性 confirm | 达标：零错误面（同步投影）登记 | 达标：VALIDATION 近场 + CONFLICT 既有族；零破坏性操作（值编辑可 Esc 还原） | 达标：检索失败状态栏分类中文；空值标记近场文本 | 达标：解析异常回落弱化态（不崩溃不阻断） | 达标：加载失败组内近场文本（菜单内零状态栏噪音——登记理由）；插入非破坏性（撤销 = 正文编辑既有） |
| 9 | 暗色新增颜色入 COLOR_TOKENS + 暗色分区校 | 达标：零新颜色 token（五屏同） | 达标 | 达标 | 达标 | 达标 |
| 10 | 窄窗（960px）无竖排/溢出/遮挡 | 达标：340px 固定列 + 月格算式 + 月头 flex-wrap（§1.8） | 达标：横滚 + sticky 标题列 + 分段折行（§2.9） | 达标：阅读列容器 + ellipsis（§3.8） | 达标：容器随列 + 弱化态随文（§4.8） | 达标：菜单 max-width + ellipsis（§5.8） |

**预演结论**：十项 × 五特性全部通过或显式不适用（不适用项均附决策理由）；无 P0/P1 欠账顺延项（C84 方向键二维流转为登记增强项非欠账——Tab 基线达标）。

---

## 附录 B：S4 走查与断言清单汇总

**截图走查（rig 隔离 userData + 种子库；明暗双底 × 1280×720/1024×600 双档 + 960px 边界——口径沿批 1）**：

1. 日历视图：月格全景（dot/今天/选中日三态并存）× 明暗；当日空态 EmptyState × 明暗；960px 月格容纳 + 当日分区滚动 + 分段控件折行。
2. 数据库视图：表格（固定列 + 属性列 + 编辑态 + 错误态）× 明暗；看板（四列 + 空列）× 明暗；960px 横滚 + sticky 标题列。
3. 查询块：有值（≤10 条 + cap 弱文本）/ 零命中 / 错误态（空值标记）× 明暗；与正文明暗双底视觉区分（squint test）；960px 阅读列容器。
4. 块级引用：三态（嵌入容器 / 锚缺失弱化 / 笔记缺失弱化）× 明暗；嵌入容器与正文/查询块形态区分；960px。
5. 斜杠菜单：菜单全景（内置+自定义组）× 明暗；过滤态；键盘全路径实测（触发/方向键/Enter/Esc）；960px 编辑列。
6. icon 迁移 8 文件逐站点（todo-check / 搜索历史删除 / 过滤下拉 / 命中预览关闭与前缀 / 大纲折叠 / 文内搜索 trio / 媒体 ±10s / 导入警示）× 明暗双底（迁移前后视觉重量对照记录）。
7. 搜索视图列表卡（若 §7.3 advisory 获准搭载：snippet 去记号前后对照 × 明暗）。

**结构断言（源码级测试，tokens.test/icon-governance 惯例）**：

1. icon-governance 批 2 扩展：豁免登记册 8 条批 2 条目移除后全 renderer P0-1 零命中 + 扫描区扩展（扩展区码位入判定）；迁移 9 名入常量表断言名单（17 → 29 名口径）。
2. icon-paths.ts 拆分后聚合文件与分文件行数断言同步（≤300 硬上限）。
3. tokens.test 13 例零弱化：值保护断言不动；批 2 零新 token（名单零改动确认——§0.1）。
4. Esc 序表四处同步断言（slashMenu 插位；若 shortcut-table 结构断言惯例在册则同步）。
5. 命令面板动作计数守护（若 QA 建计数断言则 36→39；commands.ts 头注释增量行三行随施工）。
6. prefs:viewState 字段级 normalize 单测（缺键/非法值回落 list/table——C46 惯例；契约面归架构 ipc-contract.test 同步）。
7. P0 三项全量扫描（emoji 正则/紫粉渐变/AI 模板味）沿批 1 门禁惯例。

---

## 附录 C：解释性裁定与建议项登记（供编排者/架构师复核）

| # | 事项 | 设计侧裁定/建议 | 性质 |
|---|---|---|---|
| C-1 | 月格周首列 | 周一首列（国内惯例；星期行 micro 组头） | 解释登记 |
| C-2 | C85 投影字段 | updatedAt 本地日期切片（活动历法语义三理由，§1.3）；备选 createdAt 登记（单字段切换零几何改动） | 解释登记 |
| C-3 | C85 非今日日期「创建每日笔记」动作语义 | openDailyNote 仅今日；建议 dailyNoteTitle 纯函数日期参数化变体（shared 落位归架构）；设计侧锁文案框架「创建每日笔记」 | advisory（施工前锁定） |
| C-4 | C87 语法载体 | 提案锁定 query 围栏（info string = query，§3.1 四理由；::query:: 否决理由在册）——spec §9「Spec 锁定语法」缺口闭合建议 | advisory（施工前编排者/架构师确认） |
| C-5 | C87 结果上限 | 设计侧建议 10 条 + cap 弱文本（架构常量可校） | 建议 |
| C-6 | C86 思源退化披露面 | 主案 = 同步推送状态栏一次性（归架构同步引擎钩子）；备选 = 嵌入容器 title 承载 | advisory（架构师裁定归属） |
| C-7 | 分段控件激活态 | 中性强调（bg-alt+600）非 accent 浅染（配额保护 + radio-group 语义，§1.1） | 解释登记 |
| C-8 | C84 看板分组字段与拖拽 | 分组 = 类型（固定枚举三理由）；零拖拽（OQ2 收窄——拖拽 = 对象模型语义 + 跨笔记写面） | 解释登记 |
| C-9 | C86 别名词法 | [[note#anchor\|别名]] 首版不支持（结构引用语义；扩展面登记） | 解释登记 |
| C-10 | C86 锚级「点击创建」边界 | EARS「点击创建纪律扩展至块级」执行口径 = 笔记级创建不变（既有动作）；锚不存在 = 弱化披露 + 跳笔记，锚级创建不做（跨笔记正文写入超只读边界） | 解释登记 |
| C-11 | C108 触发条件 | 行首「/」（行内首个非空白字符位）；任意位置触发 = 备选（误触防御需同步建设） | 解释登记 |
| C-12 | C108 {{title}} 取值 | = 当前笔记 meta.title（插入既有笔记语境；C04 新建场景「模板名」语义不适用） | 解释登记 |
| C-13 | caret-right 单名收敛 | U+25B8/U+2023 双现状形同语义收敛单名 caret-right（登记册 retire 注记同证；禁双形并存；uiux §4.7 二名提案收敛） | 解释登记 |
| C-14 | 结构值零 token 化 | 格高 40px/dot 6px/看板列宽 240px/菜单宽度策略 = 一次性结构值字面量（⑥豁免清单哲学；width/height 不在 tokens.test ④ 治理面；sync-dot 8px 先例）；--layout-* 语义独立不复用 | 解释登记 |
| C-15 | icon-paths.ts 拆分预案触发 | 现 245 行 + 批 2 增 12 名预计 >300 硬上限——拆分必然触发（core/objects/media 三文件 + 聚合）；执行归前端/架构，设计侧登记预警 | advisory（施工前置） |
| C-16 | 批 1 store 处方勘误 | §8 口径建议（勘误脚注文案 + 批 2 机制三档表固化）；执行归架构师/协调者（批 1 文档设计侧只读） | advisory |
| C-17 | 搜索行 snippet 去记号（rig P2-3） | 建议渲染层剥离（extractPreviewText 同族纯函数 + 高亮维持 + 索引层零触碰）；倾向搭载批 2（ItemList 必触达 + 表面一致性主题） | advisory（编排者裁定） |
| C-18 | 动作行收纳（rig P2-1） | 分组方案无效/溢出菜单有效/图标化否决；批 2 不实施（非锁定项）；more-horizontal 预登记不激活 | advisory |
| C-19 | glyph 色决策点（rig P2-2） | 维持 --text-dim（四理由）；--accent-strong 升级路径留册，再评估触发器 = S4 整体过于沉寂 | 裁定建议（设计侧） |
| C-20 | 待办框 OPEN-DECISIONS 议题 | 裁定迁移 Icon（check-square/square，四理由 §6.2）；登记册闭环请编排者执行（只追加 + 就地关闭） | 裁定（设计侧） |

---

## RoleVerdict

```
verdict: pass
blocking: []
advisory:
  - {建议项: "C87 语法载体提案锁定 query 围栏（info string = query，C-4）", 理由: "spec §9 引「Spec 锁定语法」但未落具体记法（缺口）；围栏约定四理由（FENCE_RE 排除复用/思源退化天然/编辑态自明/零新渲染栈）；施工前置确认项"}
  - {建议项: "C85 非今日日期创建每日笔记动作语义（C-3）", 理由: "openDailyNote 仅今日；建议 dailyNoteTitle 日期参数化变体；设计侧锁文案框架，语义归架构"}
  - {建议项: "C86 思源退化披露面主案（C-6）", 理由: "同步推送状态栏一次性披露归架构同步引擎钩子；备选嵌入容器 title 承载——归属待架构师裁定"}
  - {建议项: "icon-paths.ts 拆分预案必然触发（C-15）", 理由: "现 245 行 + 批 2 增 12 名（9 迁移 + 3 新增）预计超 300 行硬上限；core/objects/media 拆分执行归前端/架构，施工前置"}
  - {建议项: "搜索行 snippet 去记号搭载批 2（C-17，rig P2-3）", 理由: "渲染层剥离纯函数（extractPreviewText 同族）+ 高亮维持 + 索引层零触碰；ItemList 批 2 必触达，边际成本近零"}
  - {建议项: "动作行收纳批 2 不实施 + more-horizontal 预登记（C-18，rig P2-1）", 理由: "分组方案对垂直占用无效；溢出菜单有效但非锁定项且影响肌肉记忆；预案在册待后续批触发"}
  - {建议项: "glyph 色维持 --text-dim，决策点闭合（C-19，rig P2-2）", 理由: "实算 4.47-6.98 全达标有余量；accent 配额批 2 新面趋紧；升级路径留册待 S4 触发"}
  - {建议项: "批 1 store 处方勘误按 §8 口径落笔（C-16）", 理由: "实落机制（模块级信号源三先例 + 组件本地态 + 双向互斥）与处方语义等价零差；勘误脚注文案已备；批 2 机制三档表固化"}
  - {建议项: "待办框 U+2611/U+2610 议题裁定迁移 + 登记册闭环（C-20）", 理由: "OPEN-DECISIONS 批 2 设计议题；uiux §4.7 与登记册 retire 条件双源在册；登记册只追加 + 就地关闭铁律请编排者执行"}
  - {建议项: "命令面板 36→39 顶格 + 批 3 零余量预警（§6.4）", 理由: "≤3/批纪律顶格达标；批 3 若需 >3 动作须走分组折叠评审（uiux §5.5 预警口径延续）"}
evidence:
  - {artifact_ref: "deliverables/expert-team-20/batch2/DESIGN.md", line: "§1-§5 五特性节（八小单体例：入口形态裁定/布局视觉/交互/状态五态/token/a11y/暗色/窄窗 + 特性专属小节）", 说明: "C85 日历（月格/今天/dot/当日分区/两段式投影）、C84 数据库（表格列结构/sticky/行内编辑收窄/看板类型四列零拖拽）、C87 查询块（query 围栏提案/块级隔离/cap/脚注披露）、C86 块级引用（三态分流/递归深度1/锚级创建边界）、C108 斜杠菜单（行首触发/焦点保持/插入语义/Esc 组末插位）"}
  - {artifact_ref: "deliverables/expert-team-20/batch2/DESIGN.md", line: "§0.1 design-tokens 增补判定（零增补）+ §6 icon 预算与治理面（迁移 8 文件 9 名 13 站点表/新增 3 候选表/待办框裁定/动作计数守护/行数拆分预警）", 说明: "零新颜色 token；--info 条件项不触发理由；结构值零 token 化口径；Tabler MIT/Lucide ISC vendoring 先例；36→39 顶格登记"}
  - {artifact_ref: "deliverables/expert-team-20/batch2/DESIGN.md", line: "§7 批 1 交接评估（P2 六项处置：收纳评估三案结论/glyph 维持建议四理由/snippet 去记号 advisory/三项登记闭环）+ §8 store 勘误协调（事实核对/等价论证/脚注文案/三档表）", 说明: "rig walkthrough-report §3/§4 逐项承接；批 1 实落机制源码证据（related-panel.ts:1-16/attributes-toggle/summary-state）"}
  - {artifact_ref: "deliverables/expert-team-20/batch2/DESIGN.md", line: "§9 六段提示词（五特性 + icon 治理搭载）+ §10 Esc 序表汇总 + §11 配额自查 + 附录 A 十项×五特性预演 + 附录 B 走查断言 + 附录 C 二十项登记", 说明: "前端直接消费件：组件结构/token 清单/动效两档/reduced-motion 全局归零/走查清单；a11y 预演无欠账顺延；裁定登记全量透明"}
  - {artifact_ref: "src/renderer（只读核实）", line: "ItemList.tsx:430-481 待办视图同构/216-228 签名清理/464 todo-check；ViewerEditor.tsx:154 transformWikiLinks/463-476 renderWikiLink/716-799 markdown 管线/540-555 相关按钮；MarkdownEditor.tsx:66-82 insertAtCursor/183-193 光标落位；NoteAttributesSection.tsx:90-123 save 乐观锁/227 脚注披露；TemplateDialog.tsx:27-31/60-64/92-113；commands.ts 头注 36 动作；icon-paths.ts:73-74 拆分预案/245 行；icon-governance.test.ts:287-305 登记册；tokens.test.ts 断言面；global.css L903-914/L1866-1893/L3392；shared/search-syntax.ts/wiki-refs.ts/templates.ts/daily-note.ts；related-panel.ts/attributes-toggle.ts/summary-state.ts", 说明: "五特性设计全部先例锚点实读核实（文件:行号）；源码与样式零改动"}
  - {artifact_ref: "deliverables/expert-team-20/docs/decisions/OPEN-DECISIONS.md", line: "L19 待办框议题行（Resolves When = 批 2 设计派发前）", 说明: "C-20 裁定对象在册证据；闭环执行归编排者"}
```

---

*本契约为批 2 设计侧唯一交接依据。设计侧未修改任何源码与样式文件（batch1 文档只读——勘误口径归架构师/协调者，§8）；现状引用均实读源码核验（文件:行号）；锁定项以 Spec 与编排者裁决为准，附录 C 二十项为设计侧解释性登记与建议。*