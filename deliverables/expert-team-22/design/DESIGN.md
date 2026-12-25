# DESIGN.md — LocalKnowledgeBase UI 迭代升级专项 · 五迭代主题设计契约

- 角色：颜好看（UI/UX 设计师，MVP 开发专家团）
- 日期：2026-12-25
- 性质：设计细化（Phase 2 波次 1 · 设计师线）——src/ 全只读零改动；真实库 E:\tool\zsk 零触达；零 git；零前台长驻服务。本文 = 设计师线三件产物之一（DESIGN.md + design-tokens.css + design-tokens.json，全部落 deliverables/expert-team-22/design/）。
- 输入基线（全部当日实读）：spec.md（191 行，LOCKED——范围约束面 = §8 设计 Token + §7 视图清单 + §5 契约面）；uiux.md（424 行，Phase 1 本线产出）；contract-design.md（436 行，架构师线当日落盘 docs/——八节 (a)-(h) 详细设计唯一交接依据，本文只读转接零改动）；expert-team-21/design/DESIGN.md（R 系列裁定体例先例）；global.css 5355 行等源码现状断言当日实读记录面。
- 锚点纪律：全部现状断言挂 file:line，一律 2026-12-25 当日源码实读（行号漂移坑在册——历史文档行号仅参照）；判读性表述标「判读/建议/倾向」。
- 零交叉：本文落盘 design/；docs/ 零改动（架构师线正交目录）；contract-design.md 只读转接。
- P0 与符号纪律：零 emoji 功能图标；本文零 emoji 字形直打（符号以 U+ 码位记法表述——承 Phase 1 纪律；编排者 emoji 正则扫描自见面为零）；零紫粉渐变；零 AI 模板味文案；零 hex 色值字面量（色值一律 token 变量名指称+实测比值数值；字体栈/数值/时长/距离可字面）；禁词表零命中面（§8 自检声明）。
- 范围门禁：本文施工建议面不超出 spec §8 设计 Token 范围与 §7 视图清单范围；超出锁定面的项一律不给施工建议——以 OPEN-DECISIONS 格式在 §7 登记（编排者统一落册），返回件同步登记。

---

## §0 全局视觉纪律继承面（et-21 R1-R12 零翻案登记）

### 0.1 R 系列裁定承用表

| 先例 | 裁定要旨（et-21 DESIGN.md 在册面） | 本轮承用面 | 翻案状态 |
|---|---|---|---|
| R1 | 五段 viewMode review 视图面 | 本轮零触面（U01-U05 主题均在 review 视图外） | 零翻案 |
| R2 | 标签条中栏落位+容量算式约 2.3 枚 | U04 溢出阈值同谱口径（6 标签 scrollW 616 vs clientW 340 实测——中栏宽度恒定面 :164-170 sidebar 200/list 340） | 零翻案（仅增量修正尾置钮可见性） |
| R3 | 双开语义 tab-state.ts | U04 零触（tab-state 7 例镜像 IDENTICAL——contract-design §5.2） | 零翻案 |
| R4 | ratio 只读等分 | U04 分屏几何零触（split-divider :5350 面零改动） | 零翻案 |
| R5 | CONFLICT window.confirm 逐字 | 零触面（本轮零文案面移动——title/文案词族 verbatim 纪律） | 零翻案 |
| R6 | palette 分屏动作零新增（44 顶格至现 45 恒定） | U03 零新增动作（溢出容器项 = 既有动作行按钮重排非新 palette 动作——contract-design §5.4 bulk-pdf-plan :54-57 计数钉零碰撞） | 零翻案 |
| R7 | C106 四路入口+「17 至 18」拥挤度登记 | U03 按钮清单分歧登记面承用（§3.1——DOM 实读 20 vs spec 口径 18 vs rig 可见态 18-19；拥挤度判定 = U03 动因延续） | 零翻案 |
| R8 | .kbd 键帽案 B 五要素 | U05 复查面（零退化）+ D7 B 层豁免面（.kbd :4993 faint 消费零触） | 零翻案 |
| R9 | StatusBar 第二暴露面 | U03 d1 披露通道同谱先例（状态栏消息面一次性轻提示——status-msg-info 既有族） | 零翻案（消费先例面） |
| R10 | ReviewView 一次性轻提示 | U03 d1 一次性轻提示形态同谱（零持续占用面） | 零翻案 |
| R11 | ReviewView 空态单面 | U05 EmptyState 四面同构复查 = C16 空态统一分区面（:1104-1160）——范围不同（ReviewView 单面裁定 vs C16 四面一致性），零冲突 | 零翻案（不同范围登记） |
| R12 | 键帽迁移面 | .kbd 五要素现状面（:4987-4997）——U05 复查承用 | 零翻案 |

结论：本轮五迭代 R1-R12 零翻案；承用面按消费先例/复查面/不同范围登记三形态逐条在册如上。

### 0.2 et-21「零增补」先例偏离登记（诚实披露）

- et-21 DESIGN.md §0.4 登记「零增补+不另出新文件」形态（batch2/batch3/batch4 零增补判定先例链承用至本轮输入面）。
- 本轮偏离面两项（均有锁定面授权，非擅自增补）：
  1. --font-body 单 token 增补——spec §8 明定（「--font-body（O-4）：值=既有栈逐字…--font-display 不增设（单字族纪律登记）」）；O-4 在册面（uiux §4.1/§5——字体栈未 token 化，:331 字面量实读）。
  2. design-tokens.css + design-tokens.json 两新文件产物——本轮任务书产物形态锁定（Phase 2 任务文明定 design/design-tokens.css + design-tokens.json 双件落盘）；格式先例 = et-20 batch4 双件（判定记录+族映射+纪律登记形态承用）。
- 零越界声明：spec §8 清单外零 token 增补。elevation 注释族/focus-ring 候选/D6 改引映射/D7 终裁值建议均为注释与映射草案面——零新颜色 token（D7 终裁 b2 = 零新 token，COLOR_TOKENS 与暗色覆盖同步义务零触发，§2.4 登记）。

---

## §1 iter-1 U01 焦点与输入流精细化（v0.22.0 · 维度四 · E3）

### 1.1 OBS-2 普通新建自动聚焦——置位点裁定（终稿）

- 裁定（设计面终裁，承 D3「仅普通新建」代理裁定口径——编辑路径零触）：置位点 = store.ts:1045 createBlankNote 普通分支一行级增量。既有调用面 `tryBeginEditing(note.meta.id, cursorOffset !== undefined ? { pendingEditorCursor: cursorOffset } : undefined)`——普通新建路径 cursorOffset 为 undefined，置位 { pendingEditorCursor: 0 }（光标落位 0 语义：新建空笔记 caret 落首行首列）。
- 零新增字段面：pendingEditorCursor 为既有字段（store.ts:331 字段定义/:461 消费面——contract-design §8.2 当日实读在册）；AppState 字段零新增 = spec §3「store 状态字段新增禁止」红线零违反（函数体伴生最小增量 ≠ 字段增量——R11 案 B 先例同谱，contract-design §8.2 在册）。
- 模板路径零改动：{{cursor}} 模板路径 cursorOffset 有值面语义零移动（既有三元面逐字沿用——spec §7「模板 {{cursor}} 路径语义零改动」锁定面）。
- 四入口同源同语义：App.tsx:413（顶栏新建笔记）/DatabaseView:416/ItemList:762/WeeklyView:86 全走 createBlankNote——单置位点四入口同效；ItemList.tsx 文件零触（调用点既有面零改动——spec §3 冷却裁定承用）。
- 消费端零改动：MarkdownEditor.tsx:208-222 消费门控既有（字段非 null 则 focus + setSelectionRange 落位 + 一次性消费清字段 :220 + el null 挂载未完成保留字段——contract-design §8.2 当日实读确认）。
- 范围登记（诚实披露）：spec §2 iter-1 范围边界清单（MarkdownEditor.tsx/CommandPalette.tsx/global.css）未列 store.ts——函数体增量归属 = 超出清单面，登记 OPEN-DECISIONS OD-22-P1（小改裁定面，编排者确认；contract-design §8.2 已将「store.ts createBlankNote 函数体最小增量」列入 iter-1 任务面 = 两线登记面一致）。本文给设计置位建议，不发施工指令。

### 1.2 OBS-5 组间发丝界——主案单规则（终稿）

- 主案（纯 CSS 单规则 append，零结构触）：

  `.palette-group + .palette-group { border-top: 1px solid var(--border); }`

  落位面 = iter-1 追加分区（EOF :5355 后首段落——contract-design §1.2 iter-1 独占写面；头注登记「expert-team-22 iter-1 U01 主题分区」归属）。
- 色面：var(--border) 发丝族——weekly-card :5032-5035/db-board-card :4257 同谱语言（Hairline First——O-1 规则表第 2 档纪律面，§2.1 承用）；token 变量名指称零 hex 字面量。
- QuickSwitcher 零命中确认：QuickSwitcher.tsx:90-106 实读 = 无 .palette-group 包裹结构——相邻兄弟选择器零误伤（QuickSwitcher 面零视觉变化）。
- CommandPalette.tsx 零改动：主案 = 纯 CSS append，组件结构零触（spec §7「OBS-5 主案=组间发丝界（纯 CSS append 零结构触）」锁定面——范围清单预留面主案不消费）。
- 组头 padding 节奏零调整（克制裁定）：:2252-2259 既有节奏面零移动——发丝界 = 纯增量语义，零布局漂移。
- a11y 面：发丝界 = 视觉分组增强（Gestalt 紧组+大分离——uiux §5 O-9 对标面 [I-2]），零 aria 面触；.kbd 键帽族（R8 案 B 五要素 :4987-4997）正交零触；palette 计数 45 恒定（R6 面零新增动作）。
- 次案登记（本轮零施工）：badge-act 动作行左置类型微标识——触发条件 = rig 复测仍不可辨（uiux §7.4 在册面）；若施工循 O-16 纪律（同值不同角色拆独立 token :63-65 注释面 + COLOR_TOKENS 名单同步——防徽标语义通胀审查）。

### 1.3 焦点环显影判读——U02 台账衔接面（登记）

- 程序性 focus 判读：普通新建聚焦 = el.focus() 程序性调用——:focus 伪类命中面恒生效；编辑器族 :focus 三件（editor-textarea :1525-1529 面——底+边+环三件语言 :510-514 同谱）恒显影 = 新建后焦点态可见性保证面（系统状态可见性——Nielsen 映射 uiux §9.3 体感轨）。
- 键盘面：:focus-visible 全局 :382-385（2px accent outline + 2px offset）——Chromium 文本输入 :focus-visible 环显影倾向 = 合规登记（键盘语义面：用户 Tab 到达即环显影；程序性 focus 即三件套显影）——双轨分工明确，噪音面零（鼠标面零 ring 噪音纪律——spec §10 focus-visible 仅键盘面口径）。
- U02 台账衔接：本判读面 = O-2 焦点语言双轨登记（outline 环 vs ring 影+底边三件）输入件——U02 焦点覆盖 100% 台账（spec §9.2 U02(2)）逐面裁定承用，本轮零预支消耗。

### 1.4 受保护面与零弱化面

| 守护面 | 现状锚 | iter-1 口径 |
|---|---|---|
| draft-guard 8 例 | tryBeginEditing 单一守卫入口（store.ts:1271 共享入口面——contract-design §8.2）；draft-guard.test.ts 镜像 IDENTICAL（contract-design §5.2） | 零弱化——置位点在 createBlankNote 函数体一行级增量，守卫链与脏检查判定面零触 |
| palette 45 恒定 | bulk-pdf-plan.test.ts:54-57 计数钉 | 零触（零新增动作） |
| shortcuts 131 例 | overlayOpen 21 恒定（App.tsx:258-288；shortcuts.test.ts:1144-1145 计数钉） | 零触（iter-1 零增量——:1128 标题链登记面延续） |
| tokens 13 例 | 等值红线 :166-175；分区外零 hex 断言 :187-195 族 | 零触（发丝界 = var(--border) 引用面） |
| .kbd 案 B | 五要素 :4987-4997 | 正交零触（复查面 = U05） |
| closeTopLayer 21 槽 | shortcut-table.ts:116-341 层序表 | 零触（spec §9.2 U01(3) 口径——palette 与编辑器焦点交互零触碰） |

### 1.5 视觉验收锚（rig 面）

1. 冷启动普通新建即时键入 30 字符零丢失零等待（基线 0/30 至目标 30/30；rig 纪律：Input.insertText——合成 input 事件不触发 onChange 坑在册 spec §11）。
2. 模板 {{cursor}} 路径新建行为零改动对照（光标落位 = {{cursor}} 标记位语义逐字沿用）。
3. palette「加密」过滤下动作行与占位笔记行两族可辨（发丝界主案——session2c2 C-5 同参数面）；palette 计数 45 恒定自证。
4. 新建后焦点显影面截图（:focus 三件套生效面）+ 960/1280 双宽走查零回归。
5. .kbd 案 B 五要素复查截图零退化。

---

## §2 iter-2 U02 视觉 token 层精细化（v0.23.0 · 维度一 · E3）

> iter-2 定位（spec §2）：global.css token 分区 append-only（高度规则注释族/焦点环候选/对比度修正登记）+ 审计台账文档；组件面只读审计。token 分区 :11-303 独占写面归 iter-2（contract-design §1.2——OD-2 分区归属表）；边界标记 :11/:303 五迭代冻结（tokens.test:145-148 守护）。

### 2.1 O-1 elevation 规则表终稿（五档——注释族落盘形态）

落盘形态 = 注释族（token 分区 :127-131 阴影五枚邻接 append——contract-design §1.2 iter-2 独占写面）；零新 token（spec §8「五枚既有阴影 token…零新增」锁定面）。规则表补「何时用哪枚」（uiux §6.4-2 草案终稿化）：

| 档 | 面 | 选型 | 现状锚（当日实读） |
|---|---|---|---|
| 1 常驻控制面 | 按钮族等常驻控件 | --shadow-sm | .btn :565 模板；消费 :462 brand 组合/:1324 video/:3032 chip-row/:3274 find-bar（sm 消费 5 枚——contract-design §7.1 机械计数） |
| 2 卡片/静态容器 | 卡片/静态面板 | 发丝优先零默认影（1px var(--border)） | weekly-card :5032-5035/db-board-card :4257 同配方（Hairline First——design-commands [I-2]） |
| 3 菜单类轻量浮层 | 锚定下拉/溢出容器/最近搜索类 | --shadow-md + 1px var(--border) | U03 OverflowMenu = 首消费者（§3.4）；search-recent-drop :2894-2907 同形先例 |
| 4 对话框/遮罩族/重浮层 | modal/面板族/遮罩 | --shadow-lg + modal-mask | .modal :1575/:1553 mask z100；lg 消费 18 枚（:835/:1575/:1918/:2226/:2377/:2490/:2560/:2668/:2906/:3084/:3238/:3439/:3540/:3551/:3758/:4523/:4572/:4783——contract-design §7.1 机械计数） |
| 5 列表选中态 | 列表行/单元选中 | inset 内环零影 | .list-item.active inset accent-ring :928-931 先例；inset 词族现状（tag-color-swatch.active/calendar-cell-selected/db-board-card.active——contract-design §7.2） |

- 分歧登记（诚实披露——编排者转接事实 2 纳入，contract-design §7.2 技术面复核承用）：规则表草案「浮层候选 md+1px border」vs 现状浮层消费 lg 18 枚（md 现状仅 2 枚悬浮条族 :1385 media-resume/:2062 bulk-bar）——终稿将「浮层」拆两档表述（档 3 菜单类 md+border / 档 4 对话框重浮层 lg+mask）：新规则约束新面（OverflowMenu 循档 3 = md+border 配方首消费者登记），存量 lg 18 枚零翻案零重排（读多改少纪律——现状面冻结）。OverflowMenu 走档 3 不破档 4（spec §7 锁定面「高度=--shadow-md+1px --border」逐字消费）。
- 辨析登记：--ring = 状态环非高度档（:131 定义 0 0 0 3px var(--accent-soft)——消费 7 枚全焦点面专用 :513/:854/:1503/:1527/:3202 区/:3300/:3551——contract-design §7.1 ring 7 枚机械计数）；--shadow-xs = 媒体框轻影唯一消费（img :1305）。内环 inset 与外环 --ring 语义分立（contract-design §7.2）。
- 暗色豁免登记承用：--shadow-* 家族暗底阴影感知弱沿用不覆盖（:296-297 实读）；--ring/--brand-gradient var 组装自动随——elevation token 暗色面零动作（contract-design §7.1）。
- box-shadow 零色值字面量守护面：tokens.test:187-195——五 token 消费面全 var 引用合规（零 hex 纪律与守护测试同向）。

### 2.2 O-2 焦点环候选裁定（终稿：零新增）

- 终裁（设计面终裁）：零新增 --focus-ring token。候选登记在案不施工（防死 token 纪律——et-20 batch3「零消费位 = dead token」先例承用）。
- 理由四条：
  1. 双轨现状语义清晰：outline 环（按钮/通用面——全局 :focus-visible :382-385 2px accent outline + 2px offset 覆盖全交互面基线）与 ring 影+底边三件（输入面——search-input :510-514 底+边+环三件；editor-input :1501-1504/editor-textarea :1525-1529 同构）双轨分工明确（uiux §4.4 表单行「输入焦点语言 = 底+边+环三件（与按钮 outline 语言双轨）」实读面）。
  2. --ring 语义单一：唯一语义 = 焦点态环（7 消费全焦点面——§2.1 辨析登记），无高度档语义混杂，无重命名/别名必要。
  3. 特定面强化 4 处归册即可：tag-color-btn :786/list-sort-select :3202-3206/viewer-find-input :3300/tab-bar-close :5295（focus-within 链达）——审计台账归册面（O-2 交付件），零新增。
  4. 候选若未来触发（U07 动效面/焦点族独立演化）：候选形态 = --focus-ring 语义别名（值复指 --ring 组装式——零新 hex）；义务面 = 非颜色族 COLOR_TOKENS 零入册（--font-mono :143 头注豁免族先例同谱）+ 暗色覆盖豁免登记（var 组装自动随）——登记为触发面预案，本轮零施工。
- U02 台账交付面（spec §9.2 U02(2)）：键盘 Tab 全交互面遍历（列表/工具条/palette/对话框/表单），focus 可见性覆盖率 100% 登记台账——每面引 token（outline 环/三件套）或登记豁免（零交互静态面）；本轮设计侧预读面：§1.3 焦点环显影判读 + :382-385 全局 + 特定 4 处 + 输入三件套族已实读在册。

### 2.3 D6 设计终裁（btn-primary 三态级联改引——终稿）

裁定（设计面终裁——D6 终裁权在设计师，contract-design §6.1 技术面事实承用）：

| 态 | 行位（实读） | 现值引用 | 终裁改引 | 实测依据 [D-11] |
|---|---|---|---|---|
| base | :594-595 | background/border-color var(--accent) | var(--accent-strong) | light 白字对底 5.47 PASS（AA-normal 4.5 线）；dark 10.39 PASS；基线 --accent light 3.74 仅 AA-large = 修正动因 |
| hover | :600-601 | background var(--accent-strong) | var(--accent-deep) | light 7.61 PASS；dark 6.18 PASS |
| active | :604-606 | background var(--accent-deep) | 零改动 | --accent-deep 已在位；按压差异化由 :417-419 .btn:active scale(var(--motion-scale-press 0.98)) 既有承载（transform 通道与色通道双通道差异化） |
| color | :593-597 | var(--on-accent) | 零触碰 | 白字/深字语义面不动（dark 侧 :218 头注「on-accent 亮主色按钮上深字保对比」语义承用） |

- hover 阶梯重裁理由（编排者转接事实 1 纳入——contract-design §6.1 hover 同色碰撞实读 :600）：base 改引 --accent-strong 后与 hover 现值同色，hover 反馈消失（状态可辨性受损——「可交互/状态可切换」语义面 uiux §6.3 hover 类）。阶梯重裁 = hover 升一档引 --accent-deep：三档 accent 全用尽（accent/accent-strong/accent-deep）零新增色阶；hover 态与 active 底色同值（accent-deep）但按压差异化由 scale 通道承载（上表 active 行）——色通道三档分布 base/hover/active = strong/deep/deep，可辨性由「色两档+形一档」复合承载（判读登记：hover 与 active 底色同值面 = 既有 accent-deep 档唯一性约束下的最优分布）。
- 非文字面对比登记：边框面 light 5.47/7.61 实测、dark 约 11.4/6.8 手算估算——两面均高于 3:1 非文字最低线（判读登记：dark 侧为手算估算面，rig 实测复核义务在册）。
- 消费面：global.css :594-595/:600-601 单点两行改引（值零移动仅引用变更）；tsx 面零改动——20 文件 34 处 className 引用不变（contract-design §6.1 机械计数：BackupDialog 6 处/App.tsx:411/ExportDialog 2 处/MergeConfirmDialog/MarkdownEditor:542/RenameConfirmDialog 2 处等全枚举面 = U02 审计台账交付件，本表不重复枚举）。
- 同色集中披露（contract-design §6.1）：.btn-restore :631 已消费 --accent-strong（文字色角色）——D6 后 btn-primary 底色与 btn-restore 文字色共用 accent-strong 色面（角色不同零碰撞；披露登记面）。
- 视觉漂移义务：最高频 CTA 面（topbar 新建笔记 App.tsx:410-416 等）——rig 明暗双底对照义务 + dark 侧按钮变亮（亮底深字）视觉重量目检面（contract-design §6.1）；U02 OQ3 目标线联动（uiux §6.1 候选 A 在册面）。
- 施工归属（新项 A 衔接——contract-design §8.3，编排者裁定面）：设计侧倾向 = D6 改引与 iter-2 对比度修正登记同批交付（动因同源/rig 实测同批验收）；实施迭代归属归编排者（两路径串行下均零碰撞：iter-2 承载则写入面含按钮小节 :593-606 受控面+头注登记；iter-5 承载则五族收敛分区+按钮小节同批——btn 族收敛同批为设计侧推荐序）。本文不发施工指令。
- 守护面：tokens.test 等值红线 :166-175 accent 族值钉——D6 零值移动（仅改引用）13 例零弱化自证成立（contract-design §6.1）。

### 2.4 D7 设计终裁（text-faint 元信息档治理——b2 采纳终稿）

裁定（设计面终裁）：b2 采纳（消费面上调 --text-dim），b1 否决。

- b1 否决理由（实测驱动——design/.scratch/contrast-d6-d7.mjs 当日跑 [D-11]，faint 至 dim 混合区间 t 值测算）：
  1. light 侧混合区间全 t 至少一底不达 4.5：t=0.5 为 3.52/3.26、t=0.75 为 4.14/3.83、t=0.9 为 4.63/4.28（surface 达/bg 不达）、t=0.95 为 4.77/4.41（bg 不达）、t=1.0 = dim 重复（零语义增量）——「介于 faint/dim 之间」的新 token 值域在 light 侧无达标落点。
  2. dark 侧 t=0.5 已 5.64/6.08 达标——单 token 双主题值域矛盾：light 侧需 t 近 1 才达标、dark 侧 t=0.5 即达标，「元信息档」语义在双主题分裂为两个不同混合点，token 语义不稳定（暗色覆盖分区无法给出语义一致的暗值）。
  3. 三重义务冗余：:root 定义+暗色覆盖+COLOR_TOKENS 名单 +1 行+消费面切换四同步点（contract-design §6.2 b1 义务面）换取零语义净增。
- b2 采纳理由：--text-dim 既有值实测 light 4.97/4.60 双底 PASS、dark 7.54/8.14 富余（[D-11] 实测——uiux §4.6 全表 :3-4/:19-20 行同谱）；零新 token（COLOR_TOKENS 名单零改动/暗色覆盖零同步——义务零触发登记：spec §5「新 token 全落分区内+暗色名单同步义务」因零新 token 零触发）；对比动因成立（faint 基线 light 2.58/2.38 全 token 集最低面、dark 4.08/4.41 仅 AA-large——uiux §4.6 实读）。
- 分层执行判据（消费面 91 处——grep -c var(--text-faint) 机械计数；族分类承 contract-design §6.2 实读归置）：
  - A 层上调（唯一载体可读元信息面）：组头/节头微标签族（约 24 处——sidebar-title :657/list-header :911/palette-group-title :2256/pin-section-title :2337/outline-title/link-panel-title/filter-section-title/ai-panel-title 族）+ 时间戳/计数族（约 20 处——list-item-time :973/viewer-time :1218/type-count :705/palette-row-time :2295/link-item-time/history-item-bytes/viewer-words/hit-preview-count/db-card-meta/weekly-card-label 族）+ 提示文本族（提示子集——editor-hint :1544/form-hint :1618 等）+ 空态描述族（约 10 处——sidebar-empty :887/list-empty :997/viewer-empty/empty-state-desc :1147 族）。
  - B 层豁免：placeholder（瞬态输入可供性面——search-input :502/palette-input 族；豁免理由 = placeholder 瞬态语义非持久阅读面）；.kbd 键帽面（:4993——双通道面 + R8 案 B 词族零漂移优先，受保护面）；状态点（mcp-dot.off :1829/sync-dot :1872——background 消费非文字面对象，双通道纪律在册；U02 台账复核确为唯一载体则升 A 层）。
  - 归册待裁面（设计侧倾向豁免，U02 台账逐处裁定）：弱化/非活动族（约 10 处——todo-check :3393/calendar-cell-outside/db-td-faint/summary-auto-tag——弱化语义即设计目的面，上调破坏层级）+ 操作钮面（约 7 处——search-clear/search-recent-x/bulk-chip-remove/hit-preview-close——瞬态操作可供性面，双通道在册面复核后裁定）。
- 层级语义补偿（b2 代价——元信息与次级正文同色，contract-design §6.3 语义混同成本）：字号通道承载层级（micro 11/caption 12 vs body 13-14 既有阶梯零触碰）+ 字重通道（500/600 既有三档——§2.5 字重纪律面）；组头族本有 micro+600+0.08em 四 token 面（:2252-2259）——色彩档退化为两阶（text/dim）由字阶字重补偿，登记披露。
- Phase 1「倾向 b1」修订登记（诚实披露）：uiux §6.1 候选 B/§8 D 表设计侧当时倾向 b1（层级语义保留理由）——当时未做混合区间测算；Phase 2 实测（上表 t 值数据）驱动修正为 b2。修订动因 = 实测数据（值域矛盾+达标落点缺失）非偏好变更；修订面登记供编排者落册。
- 执行形态：受控修正批次——iter-2 只读审计纪律不破（spec §2「组件面只读审计」）；消费面切换 N 行（A 层子集）= 受控修正批次（排期归属编排者裁定——与新项 A 同面）；消费面全量枚举 = U02 审计台账交付件。
- 守护面：等值红线零触（text-faint/text-dim 值不在 :166-175 钉名单——contract-design §6.3）；rig 明暗双底实测义务同（31 对 [D-11] 基线输入——spec §9.2 U02(3)）；新面（OverflowMenu 组头等 iter-3 面）零特判——循词族现值，批次统一处理（§3.4 组头面登记）。

### 2.5 排印精细化承用面（uiux §6.2 五件登记）

1. --font-body token（本轮唯一新增 token——终稿值与义务面）：值 = global.css:331 既有栈逐字（"Segoe UI", "Microsoft YaHei", system-ui, -apple-system, sans-serif——零视觉变化）；append 位置建议 = 字体族邻位（:143 --font-mono 后）或分区尾（分区归属按 contract-design §1.2 OD-2 表——token 分区 iter-2 独占写，具体插入点施工侧裁定）；义务面 = 非颜色族 COLOR_TOKENS 零入册（:143 --font-mono 头注豁免族先例）+ 暗色覆盖豁免登记（主题无关结构族）+ 消费面 :331 迁移 var 引用受控登记（零视觉变化）+ --font-display 不增设（单字族纪律——产品界面面，design-commands Product 寄存器 [I-2]）。
2. 字重三级收敛登记：现状 500（btn/badge/empty-title/form-label）/600（组头/tab 激活）/650（brand/modal-title :1584-1589）三档混在 = U05 审计面纪律登记（500 正文强调/600 次标题/650 大标题）；不引入 510/590（奇数字重非可变字体渲染不确定面——uiux §6.2-2）。
3. 字距纪律复核：负字距（brand :449/modal-title :1587 均 -0.01em）与微标签正字距（组头 +0.08em :2258）已在位；CJK 正文零字距合规——零改动台账登记。
4. tabular-nums 扩展候选：list-item-time :974 先例——计数面（周度计数卡/状态栏计数）扩展候选登记 U05/U10 审计面（零风险件，本轮零施工）。
5. 字号阶梯零触碰：10 档（11-22）+ reader 三档（14/15/16）rig 已标定；body 13px 偏离知识库 14-16px 基线理由在册（桌面信息密度纪律 VISUAL_DENSITY=6 上轮零调高——uiux §6.2-5）。

### 2.6 动效纪律承用面（uiux §6.3 四类规则表——U07 backlog 登记，本轮零施工）

- 零新动效 token（spec §8 锁定）：既有 --duration-fast 150ms/--duration-base 250ms/--motion-distance-sm/--motion-translate-md/--motion-scale-press 0.98/--ease-out/--ease-standard 全量；新增动效面一律引既有 token + reduced-motion 全局归零自动覆盖（:397-402 零逐组件处理）。
- 预登记消费面（iter-3 用）：OverflowMenu 入场 = kb-rise-sm-in 既有 keyframe（:414）+ var(--duration-base) var(--ease-out)（slash-menu :4525 同配方——contract-design §3.3）。
- 硬纪律承用：只动 opacity/transform（合成层红线 :405）；永不 bounce/elastic；不随意动画 width/height/top/left；MOTION_INTENSITY=2 零持续微动画；不做清单（spring 物理/FLIP/scroll-linked/退场状态机——spec §3 CSS-only 边界）。

### 2.7 受保护面与视觉验收锚

守护面：tokens.test 13 例零弱化（只增不改——spec §5）；分区外零 hex 断言保持（:187-195 族）；边界标记 :11/:303 冻结（tokens.test:145-148 + ADR-22-02 §4）；COLOR_TOKENS 名单零改动（D7 b2 零新 token 义务零触发）；等值红线 :166-175 零触（D6 零值移动）。

视觉验收锚（rig 面）：
1. 双底扫视无违和（rig 明暗双底对照截图零漂移证据——spec §9.2 U02 体感锚）。
2. D6 三态级联截图（light/dark 两主题 × 常态/hover/active 三态九格面）。
3. D7 A 层上调面明暗双底对比度实测表（31 对基线复测+高风险面清单落盘——spec §9.2 U02(3)；临界两枚复核 §5.1 联动）。
4. elevation 规则表四面复核（卡片/浮层/对话框/下拉面——每面阴影选型引明文规则零临场，spec §9.2 U02(4)）。
5. 焦点覆盖 100% 台账落盘（键盘 Tab 全交互面遍历——spec §9.2 U02(2)）。

---

## §3 iter-3 U03 动作行与顶栏信息架构治理（v0.24.0 · 维度二 · E4——本轮最大件）

> 热区：ViewerEditor.tsx/App.tsx iter-3 独占（spec §10）；本轮回归风险最高件（contract-design §8.1 论据 2）——双宽度走查义务全程。

### 3.1 动作行按钮清单（DOM 实读 20 钮）与计数分歧登记

DOM 实读清单（ViewerEditor.tsx:956-1137 全量逐钮——行号/类名/条件/激活态类/title 逐字/文案双态当日实读）：

| 组 | 钮数 | 成员（title 词族面） |
|---|---|---|
| 面板组 | 7 | 大纲/链接/历史/命中/相关/AI/属性——全部「显示/隐藏 X 面板或分区」title 族（激活态类切换面） |
| 动作组 | 10 | 快照/导出/导出 PDF/复制正文/在文件夹中显示/复制路径/创建副本/锁定/加密/删除 |
| 主操作组 | 3 | 编辑/焦点/置顶 |
| 合计 | 20 | 渲染面 = 17 无条件 + 3 条件（contract-design §5.4 实读盘点） |

- 计数分歧登记（诚实披露，三口径并列）：spec「18 钮」（§2/§5/§7/§9.2 U03(3) 口径）vs DOM 全量 20（当日实读）vs rig 实测面 18-19（条件钮可见态依赖——锁定/加密/删除等条件渲染面随笔记状态）。et-21 R7「17 至 18」登记面 = 口径来源（batch5 头注 :32「按钮计数 17 至 18 = 设计师 R7 已登记拥挤度面（零测试钉现值——grep 核定）」——contract-design §5.4 转承）。
- 裁定口径：分组清单以 DOM 全量 20 为准——title verbatim 纪律覆盖全 20 钮（分组只动排布不动文案，spec §5 词族面）；验收面 rig verbatim 逐条对照按可见态条件钮实读口径执行（U03(3)「18 按钮」口径分歧并入台账登记，零测试钉现值面）。
- 五条件渲染矩阵零触碰（spec §7 锁定面）——溢出容器项 = 既有动作闭包注入（contract-design §3.2 OverflowMenuItem.run 面），零动作逻辑迁移。

### 3.2 三段分组归属清单（终稿）

- 面板组 7：大纲/链接/历史/命中/相关/AI/属性（激活项动态常驻——§3.3）。
- 动作组 10：快照/导出/导出 PDF/复制正文/在文件夹中显示/复制路径/创建副本/锁定/加密/删除。
- 主操作组 3：编辑/焦点/置顶。
- 组间节奏 > 组内（O-6 Gestalt 紧组+大分离 [I-2]——uiux §5 在册面）；分组承载面 = DOM 排布重排 + 容器类名节奏（iter-3 追加分区），title/文案/动作逻辑零移动。

### 3.3 常驻/溢出分界清单（终稿）+ 容量算式

- 常驻面：主操作组全量（编辑/焦点/置顶——高频动作零跳转）+ 面板组激活项（动态常驻面——激活态可见性：已开面板的开关钮常驻，收纳态入溢出）+「更多」钮（P0 恒常驻——溢出容器唯一入口）。
- 溢出容器面：面板组非激活项（6 钮动态面）+ 动作组全量（10 钮）——组头「面板」/「操作」两枚（文案定稿 §3.4）。
- 兜底面：flex-wrap :1184-1193 既有折行防御保留（零隐藏零遮挡——Bug #3 既有防御语义；静态边界失效时 wrap 兜底）。
- 容量算式（uiux §7.3 在册——设计侧关键判读承用）：btnSumW 1276.6 / rowW 633 约 2.02——纯分组重排不足以稳达 2 行以内（总宽不变，wrap 贪心装箱下三行；18 钮文本标签 verbatim 面锁死宽度压缩路径）——组合案（分组重排结构 + 溢出容器容量）二者缺一不达（D2 组合案代理裁定口径承用）。
- 宽度估算（判读登记——rig 实测复核面）：图标钮宽估算约 80px（padding 28 + icon 20 + gap 4 + 两字文案 26 + border 2）；1280 常驻面 = 主操作 3 + 面板激活最多 7 + 更多 1 = 约 11 钮上限估算 352 至 416px 小于 rowW 633 单行成立；960 rowW 估算 313 至 390，最态（面板组 7 项全激活+主操作 3）折两行 = 验收 2 行以内落档（spec §9.2 U03(1)）。
- 零宽度检测 JS：静态边界 + wrap 兜底承载（CSS-only 零 JS 纪律——无 ResizeObserver 面；溢出判定零脚本）。

### 3.4 OverflowMenu 视觉规格终稿（新组件——spec §7 锁定面承载）

容器规格（自构轻量容器约 100 行级——contract-design §3.1/§3.2 契约承用）：

| 面 | 终稿规格 | 先例锚 |
|---|---|---|
| 底/边/影 | var(--surface) 底 + 1px solid var(--border) + var(--shadow-md) + radius-lg | elevation 规则表档 3（§2.1）；slash-menu :4515-4526 同配方参照（唯阴影档不同：slash-menu lg/本容器 md——spec §7 锁定面） |
| 内距/尺寸 | padding var(--space-xs) + min-width 200px（结构值豁免——et-20 batch4 C-20 同口径）+ max-height 60vh + overflow-y auto | search-recent-drop :2894-2907 同形先例 |
| 入场 | kb-rise-sm-in（:414）+ var(--duration-base) var(--ease-out)；reduced-motion :397-402 自动覆盖零逐组件处理 | slash-menu :4525 同配方；§2.6 零新动效 token |
| 行形态 | palette-row 词族同谱：body 字号/text-left/cursor pointer/padding var(--space-sm) var(--space-xl)/border none/background none/color var(--text) | :2261-2274 实读（contract-design §3.5 引用清单） |
| 行 hover | bg-hover + text 色 | :2934 同谱先例 |
| 行键盘高亮 | accent-softer 浅染 + title accent-strong | palette-row.active :2276-2282 先例；方向键导航 = 增强候选登记（最小契约面零 roving——contract-design §3.4 建议承用；slashMenu highlightIndex :43-44 先例 = 未来面） |
| 组头 | palette-group-title 词族 verbatim 同谱（micro/600/faint/uppercase/0.08em） | :2252-2259 实读；faint 现值循 D7 判据归册（组头族 = A 层上调面——批次统一处理，新面零特判，§2.4 登记） |
| 组头文案 | 「面板」/「操作」两字微标签（终稿） | spec §7「三段分组承载（面板组/动作组/主操作组）」组名直取；微标签词族 = 组头既有形态（简体中文零模板味） |
| 锚定 | 「更多」钮外 relative 容器 + absolute top calc(100% + var(--space-2xs)) + right 0 | :2896 search-recent-drop 同形；裁切面核验义务——viewer-header/viewer-actions 祖先 overflow 走查在册（施工侧核验） |
| z-index | 45 同阶 + 挂载区尾（App.tsx:510 NoteKeyDialog 挂载行之后——contract-design §2.2(3)） | 终裁修订登记见下 |
| 行为 | Esc 关（注册表面——§3.5）/ click-outside 关（document 级 mousedown 组件本地事件面，零 Esc 自建——共享约定 App.tsx:249 不违）/ 行点击 = 执行既有动作闭包 + 关（palette execute :148-150 同谱）/「更多」钮 toggle 关 | contract-design §3.4 advisory（零遮罩零锁定面——OverflowMenu 零写面，hitsPreview/slashMenu 同口径）承用；外部点击关闭 = 设计面裁定保留（锚定钮 toggle 交互标准可供性；document 级监听一枚成本在册） |
| a11y 最小面 | 「更多」钮 aria-expanded + 原生 button 行（Tab 可达+点击即执行）+ Esc（注册表）；title + aria-label 双全纪律 | role=menu/menuitem = 增强候选登记（代码库先例 = listbox 族 SlashMenu :60-72；最小面零 ARIA 状态机复杂度约 100 行预算面；contract-design §3.6 裁定面——设计面终裁取最小面）；焦点回还 = moreBtnRef 回还「更多」钮（aiPanel/relatedPanel 先例同族 ViewerEditor.tsx:485/:506；contract-design §3.4）；开启零自动聚焦（下拉菜单无输入面——palette :64-66 输入框语义不同族） |

- 「更多」钮终稿：.btn 族纯文本钮（32px 同谱）——展开浅染 = btn-panel-active 同谱（:1087 属性按钮先例）+ aria-expanded 态。图标零消耗裁定理由登记：chevron-down 语义错位（展开语义与库内既有消费面不符）/menu-list 语义占用（动作行大纲按钮已消费 :966 实读面——同行动作行语义碰撞）；纯文本先例 = 分屏钮「分屏」TabBar.tsx:118（contract-design §3.6 纯文本「更多」候选面）；图标 30 名锁定零新增自证（icon-governance 20 例镜像 IDENTICAL）。
- z-index 终裁修订登记（诚实披露）：Phase 2 早期候选 = z 61 新档（非模态瞬态浮层顶档语义——既有 z 消费面 grep 全表 2/5/40/44/45/60/100/101/102 零碰撞证据留 .scratch 工作面）；读 contract-design §2.4/§3.3 后终裁收敛为 z 45 同阶 + DOM 尾挂载。收敛理由：(1) 锚定菜单族语义一致（slash-menu :4524 同阶先例）；(2) 零新增档（层阶词族克制）；(3) 同阶最上已由挂载位承载（三面板 :2378/:2561/:2669/命中预览 :3440/最近搜索 :2899/文内搜索条 :3274/slash-menu :4524 同阶 DOM 序 tie-break——contract-design §2.4 证明面）；(4) 高阶让位语义（同步面板 60 :1919/遮罩 100/tagManage 101-102）= 既有 slashMenu 同口径已接受行为（「菜单不跨阶」）。修订动因登记 = 架构师线证明面消费，非候选失效（61 档零碰撞证据仍在册备查）。
- 错误族零新增（spec §10 边界）：溢出容器失败降级 = 常驻高频钮集合不受影响（防御式）；空态零面（菜单项 = 既有动作，零加载态）。

### 3.5 Esc 层序两路径裁定（终稿：荐 Path A）+ 计数钉碰撞面

编排者转接事实 3（新项 B 非模态先例张力）裁定面——设计面终裁 + 两路径理由对比（契约面变更裁定权在编排者，contract-design §2.5/§8.3 新项 B 在册）：

| 维度 | Path A（模态受控 21 至 22——荐） | Path B（非模态先例——备选登记） |
|---|---|---|
| 接线面 | 四处同步：信号源 lib/overflow-menu.ts 新建 + closeTopLayer 浮层组末插位 + App.tsx overlayOpen 名单增项 + shortcuts.test:1145 计数钉受控更新 | 两处：closeTopLayer 插位 + 挂载；overlayOpen 21 恒定 + :1145 零更新 |
| spec 偏离 | 零偏离（§5「21 至 22 受控（唯一增量=U03 溢出容器）」+ §7「overlayOpen 22 槽层序零碰撞」逐字承载） | 偏离 §5/§7 锁定面 = 契约面变更（大改判定流程——contract-design §2.5） |
| 键盘语义 | overlayOpen ctx 门控给键盘抑制（shortcuts.ts:192 非 Esc 快捷键全屏蔽——菜单开启期全局快捷键防误触真增益） | 无抑制（菜单开启期全局快捷键仍触发——误触面登记） |
| 先例一致性 | 模态受控先例链（C73 17 至 18/C96 18 至 19/C109 19 至 20/C106 20 至 21——:1128 标题链逐字在册） | 非模态八层先例族（inNoteFind/hitsPreview/aiPanel/relatedPanel/captureOverlay/tagColorPicker/slashMenu/selectionAi——closeTopLayer 序表头注「非模态不入 overlayOpen」逐条申明，contract-design §2.1） |
| 插位点（两路径同） | 浮层组末——selectionAi :319-321 之后、焦点模式 :322-326 之前（菜单类瞬态面同族段；slashMenu :309/selectionAi :319 先例语义链「Esc 先关菜单再触发焦点/编辑态」零扰动——contract-design §2.2(1)/§2.3） | 同左（插位必须——「Esc 可关」为 spec §7 硬需求，SearchBar.tsx:9/:40 非模态先例适用界 = 零 Esc 需求面，不适用本容器） |
| 视觉规格 | 两路径零差别（仅接线差异——§3.4 规格对两路径同效） | 同左 |

- 终裁理由（荐 Path A）：spec 锁定面零偏离（最高权重）+ 键盘抑制语义为真实交互增益 + 计数钉受控更新有先例链模板（成本差小 = App.tsx 一项析取 + 测试一个计数值）+ 四处同步义务模板在册（shortcut-table.ts:40-73 头注面 + C106 DESIGN §5.5 先例——contract-design §2.2(5) 补全）。Path B 成本更低（两处同步）作为备选登记在案——若编排者改裁 B，属 spec 变更大改判定流程，本文 §3.4 视觉规格零改动沿用。
- shortcuts.test.ts:1145 计数钉碰撞面（编排者转接事实 4 纳入——contract-design §5.4 本轮新发现）：实读核验 `const count = (block.match(/\|\|/g) ?? []).length + 1; expect(count).toBe(21);`（:1144-1145）——U03 名单增项必受控更新：toBe(21) 至 toBe(22) + :1128 it 标题链登记（「21 至 22 U03 溢出容器」受控同步登记，先例链 C73/C96/C109/C106 四段在册面续写）。判别力零弱化自证：精确计数保持 + 期望值溯源 spec §5 契约面而非实现返回值（反作弊禁(4)纪律）。受控更新面已写入 §6 iter-3 设计提示词碰撞面清单。
- 负断言面零碰撞：isOverflowMenuOpen() 新项与 :1147-1149 三非模态负断言（tagColorPickerTag/hitsOpen/captureOverlayOpen）词法零交集（contract-design §2.4）。
- 同开面零扰动证明承用：菜单槽位浮层组末——上层（palette/对话框族）同开时 Esc 先关上層（固定序表语义）；焦点模式/编辑态/搜索态同开时菜单先关（contract-design §2.3）。
- 注册表键位零触：shortcuts 131 例受保护面——U03 零新键位（spec §3 键位面锁定）；overlay.close 定义零改动仅名单计数面受控。

### 3.6 顶栏 d1 披露形态与文案定稿（终稿——定稿前提核验完成）

- 形态终稿：案 c 披露登记首选（D5 代理裁定口径——spec §7 App.tsx 行在册）；若 U03 实触顶栏面则显式承载 = 窄屏保留主操作组（新建笔记/设置/sync-status）+ 次级动作（收藏链接/保存资源/推送思源/拉取思源）palette 等价 + d1 状态栏消息面一次性轻提示（status-msg-info 既有族零新 CSS——R9/R10 同谱先例，rig AC-05 面在册）。d2 设置面静态行 = 弱备选登记（可发现性低——uiux §7.5）。
- palette 覆盖度核验（文案定稿前提——6/6 全覆盖当日实读）：新建笔记至 note.create（commands.ts:90）/收藏链接至 link.collect（:112）/保存资源至 resource.save（:122）/推送到思源至 siyuan.push（:697）/从思源拉取至 siyuan.pull（:707）四钮 verbatim 覆盖 + 设置至 app.settings（:679——label「打开设置」语义等价差异披露：与钮面「设置」文案微差零障碍，披露面在册）。
- 文案定稿 = d1 首选「窄窗口下部分按钮已收起，可用命令面板调用全部操作」（简体中文+行动引导零模板味；键位表述不虚构——文案暂不写键位，palette 实际绑定以 shortcuts 注册表实读为准，uiux §7.5 纪律）。
- 核验盲区登记：sync-status 面 = 盲区（非 palette 动作族成员；rig S11 未单列 960 可见性实测）——形态建议面 sync-status 归常驻主操作组，施工侧 rig 复测确认可达；若复测确隐藏且无等价可达面，触发 d1 变体文案「窄窗口下部分操作请前往设置或命令面板查看」（uiux §7.5 变体面在册——禁承诺不可达操作纪律）。
- 静默隐藏零容忍纪律（PRD §12 可用性 P0）：若裁隐藏而无披露 = 违背在册纪律（设计侧底线意见 uiux §7.5 在册）；rig S11 现状面 headerH 89 vs 设计 52 + 次级按钮不可达 = 静默隐藏实证（OBS-7 在册）——U03 修复动因面。

### 3.7 受保护面与视觉验收锚

守护面：batch5 13 例零触（ViewerEditor it13 canary 邻接预检——contract-design §8.2 iter-3 面；batch5 头注 :32 按钮计数面零碰撞——分组重排零按钮增减 :956-1137 实读 17 无条件 + 3 条件）；shortcuts 131 例（:1128/:1144-1145 受控更新例外面登记在册——其余例面 IDENTICAL，contract-design §5.2）；lock-badge 4 例零触；palette 45 恒定（bulk-pdf-plan :54-57 零碰撞——溢出项非新动作）；icon-governance 20 例镜像（「更多」纯文本钮零图标消耗；计数以机械锚定 20 为权威——contract-design §5.2 新项 C 面承用）；ViewerEditor/App 热区 iter-3 独占（spec §10）；App.tsx 挂载区尾增量零触 NoteKeyDialog 行（batch5 it3 canary 词法零交集——contract-design §2.4）。

视觉验收锚（rig 面）：
1. 1280 动作行 2 行以内（btnSumW/rowW 落档——rig 同参数复测入迭代笔记）。
2. 960 顶栏零静默隐藏（披露通道在场目检+截图；d1 文案落点复核）。
3. title 词族 verbatim 逐条对照（全 20 钮可见态面；分组只动排布不动文案）。
4. 溢出容器：z 层序（45 同阶 DOM 尾）+ Esc 可关 + click-outside 关 +「更多」toggle + 焦点回还面（与既有浮层同屏走查——spec §9.2 U03(4)）。
5. 常驻面单行 1280（估算 352 至 416px 小于 633 复核）+ 960 最态折两行落档。
6. 「更多」钮展开浅染（btn-panel-active 同谱）+ aria-expanded 态 + 组头「面板」/「操作」微标签渲染面。
7. 双宽度走查（960/1280 明暗双底——本轮回归风险最高件全程零退化声明）。

---

## §4 iter-4 U04 TabBar 溢出承载精细化（v0.25.0 · 维度二 · E2）

> 热区：TabBar.tsx iter-4 独占（spec §10）；上轮分区 :5196-5355（et-21 iter-4 大节）零写——头注「既有规则零改动」纪律承用（contract-design §1.2）；D1 代理裁定口径（sticky+垫层+发丝 A）已采纳 = spec §7 TabBar 行锁定面。

### 4.1 sticky 参数终稿（.tab-bar-split append 规则六件）

落盘形态 = iter-4 追加分区（EOF，iter-3 分区后——contract-design §1.2 iter-4 独占写面；分区归属按 OD-2 表=contract-design §1.2）；选择器复述 .tab-bar-split 既有类名（:5308 现状基线参照零触——CSS 级联后写优先承载，contract-design §1.2 正文区行口径）：

| 参数 | 终稿值 | 语义与依据 |
|---|---|---|
| position | sticky | D1 裁定案（架构案 1 = sticky 纯 CSS 案）——上轮 §5.4 主承载「单行水平滚动」不翻案，仅增量修正尾置钮可见性（spec §9.2 U04(3)） |
| right | var(--space-lg) | 与 .tab-bar 既有右 padding 同值（零跳变语义）；施工侧 rig stuck 位实测核验——inset 值 = 施工参数登记 |
| z-index | 2 | 条内局部层级——tab-bar 静态容器零 stacking context 生成，零跨列碰撞（判读登记：对 in-flow 兄弟生效面） |
| background | var(--surface) | 垫层实色 = 条底同色（:5227 面）零色差零新色值——滚动标签穿越垫层下方零露底（验收面） |
| border-left | 1px solid var(--border) | 候选 A 发丝线（D1 裁定采纳面）——topbar :442/tab-bar :5228 同族语言；Hairline First 纪律（§2.1 档 2 承用） |
| padding-left | var(--space-md) | 缝隙补偿（8px = flex gap 3px + 发丝 1px + 呼吸 4px 构成）——§4.2 |
| margin-left | auto 复述 | 既有 :5310 同值复述——零触既有块（sticky 定位下常驻右置语义保持） |

### 4.2 缝隙补偿语义（施工细节登记——spec §7「缝隙补偿施工细节 Phase 2 登记」承载）

- 问题面：tab-bar overflow-x 滚动承载（:5219 区单行滚动）下，sticky 态标签自垫层下方穿越——「更多标签与分屏钮之间」的 flex gap 3px 缝隙若不补偿，滚动标签自缝隙透出（垫层遮断不完整面）。
- 补偿 = padding-left var(--space-md)（8px）钮盒左延：gap 3px（穿越缝隙覆盖）+ 发丝 1px（border-left 本体）+ 呼吸 4px（视觉隔离）——垫层+左延构成完整遮断面（验收锚「垫层零露底」）。
- normal 态零布局影响：margin-left auto 自由空间吸收左延（未溢出态钮位零移动——零布局漂移面）。

### 4.3 常态漂移登记与 B/C 候选裁定（诚实披露）

- 常态漂移面：border-left 1px 竖线恒显 + padding 8px 左延在 normal 态（零溢出/未 stuck）同样可见——静态面零状态感知（CSS-only 零 JS 纪律）。语义裁定 = 「滚动标签区|常驻控制区」区域界恒显（信息诚实：区域边界非状态指示）——漂移即设计语义，登记披露。
- 候选 B 渐变遮罩 = 增强候选登记（零施工）：渐变遮罩同为零状态感知的静态面（且滚动感知联动版需 JS 监听——零 JS 纪律不做，spec §3 CSS-only 边界 + uiux §6.3 不做清单面）；A 发丝线为最轻承载。
- 候选 C 投影垫层 = 否决：Hairline First（O-1 规则表档 2 纪律面——垫层投影与「常驻控制面 sm/重浮层 lg」两档语义均不合，发丝线已足承载区域界）。

### 4.4 960/1280 双宽行为（终稿）

- 宽度恒定面：list-column 340 恒定（sidebar 200/list 340——:164-170）→ 溢出阈值与窗口宽度无关（tab-bar clientW 恒 = 340 面）；6 标签 scrollW 616 大于 340 实测（rig OBS-3 同参数）；4 标签估算 412 大于 320 = 溢出起点（判读——标签宽度估算面，rig 复核义务在册）。
- 960 面：单行滚动承载零退化（上轮 §5.4 主承载裁定不翻案——spec §9.2 U04(3)）；sticky 增量 = 尾置分屏钮恒在视框内（垫层+发丝承载面）。
- 1280 面：同一规则零分支（零宽度断点现状承用——global.css 唯一媒体查询 = reduced-motion :397，零新断点面）。
- 观察点登记：stuck 位 = right: var(--space-lg) inset 值施工参数（rig stuck 位实测核验）；验收布尔面 = 尾置钮恒在视框内 + 垫层完整覆盖零露底（scrollW 616/clientW 340 同参数对照截图）。

### 4.5 title verbatim 面、受保护面与视觉验收锚

- title 三面 verbatim 零触碰：:94 tab 全题/:102 关闭标签/:115 分屏双态（TabBar.tsx 当日实读）——spec「三分支」口径 vs 实读分屏钮双态并列 = 分歧登记（零触面：本轮零 title 改动，两口径零施工差异；batch5 it11 字面量锁面承用）。
- 受保护面：batch5 it11 全字面量 17 断言零触（:211-232 实读——import 面/aria-pressed/setSplitEnabled/App 挂载行等；TabBar.tsx 零 DOM 改动证明——案 1 纯 CSS，architecture §7.2/contract-design §5.4）；tab-state 7 例镜像 IDENTICAL（R3 面零触）；上轮分区 :5196-5355 零写；tsc/vitest 全绿基线。

视觉验收锚（rig 面）：
1. 6+ 标签溢出态（scrollW 616/clientW 340 同参数）尾置分屏钮恒在视框内（布尔面）。
2. 垫层完整覆盖零露底（滚动穿越面截图——normal/stuck 双态）。
3. 左发丝区域界恒显 normal/stuck 双态截图（常态漂移披露面复核）。
4. title 三面零触碰 verbatim 对照 + 单双栏切换开合零退化（U04(2)）。
5. 960 单行滚动承载零退化对照截图（上轮面零回归）。
6. 960/1280 双宽明暗双底走查零漂移。

---

## §5 iter-5 U05 组件状态精细化统一（v0.26.0 · 维度三 · E4）

> 定位（spec §2）：global.css 五族四态矩阵收敛 + 50 组件 className 引用审计（读多改少）+ EmptyState/kbd 复查 + 审计台账。收敛一律承载 CSS 面（iter-5 追加分区）；ItemList.tsx 零触裁定承载（§5.4）。

### 5.1 五族 × 四态逐格规格表（终稿——矩阵母版）

btn 族四格全覆盖模板（三档选择器纪律母版 :568-581）：

| 态 | 规格 | 锚 |
|---|---|---|
| hover | background var(--bg-alt)（:hover:not(:disabled) 三档纪律） | :568-571 |
| active | background var(--bg-hover) + transform scale(var(--motion-scale-press 0.98))（:active:not(:disabled)；:417-419 既有承载——transform 通道，合成层红线 :405） | :573-575 |
| focus | 全局 :focus-visible（2px accent outline + 2px offset）——零逐组件 ring（鼠标面零噪音纪律） | :382-385 |
| disabled | opacity 0.45 + cursor not-allowed + 去影（配方泛化母版） | :577-581 |

- btn-icon/btn-sm = 基族状态继承登记（零独立规则——类组合消费面审计登记，读多改少）。
- input 族代表六面（逐格规格）：search-input :490-514（hover :506；focus 三件套 :510-514 surface 底+accent 边+ring 影；placeholder :502 = D7 B 层豁免面 §2.4 联动）；editor-input :1489-1504（focus :1501-1504；hover 零规则缺口登记）；editor-textarea :1510-1529（同构；:focus 三件 :1525-1529；hover 缺口同登记）；palette-input :2230-2244（focus = outline none :2238 + 全局 :focus-visible 兜底键盘面环显影——双通道面）；list-sort-select :3192-3206（:focus-visible 特定块 :3202-3206——§2.2(3) 归册面）；viewer-find-input :3289-3306（:3300 特定块）。
- input 族豁免格登记：active 列 = 文本输入语义不适用（:active 零状态语义——光标 blink 面承载）；disabled = 零消费面豁免（input 族 disabled 消费面零实读——逐格豁免台账形态）。
- 缺口面收敛候选登记：editor 族/palette/sort hover 零规则 = 既有形态收敛候选（读多改少——收敛面默认 = 状态色/阴影/透明度面零几何；几何触 = 条件义务面 §5.4）。
- badge 族 = 静态族零交互四态全格豁免登记（非交互面——cursor default 零状态语义；豁免台账形态）+ 13 类三语义台账（§5.2）。
- kbd 案 B 零弱化复查：五要素（padding 1px/1px border/radius-xs/surface 底/text-faint/micro/line-height 16px——:4987-4997）三面消费一致性复查（R8/§2.3 先例面零弱化守护件）；.kbd :4993 faint 消费 = D7 B 层豁免面零触（§2.4 联动）。
- EmptyState 四面同构复查：:1111-1161 空态统一分区（C16 先例）+ palette-empty（CommandPalette.tsx:223）——四面同构零弱化（R11 不同范围登记 §0.1）。
- 临界两枚复核（badge 面对比度——[D-11] 实测稿 :11/:13 行）：badge-video light 4.45/badge-lock light 4.15（AA-normal 4.5 线不达面——dark 侧 8.79/5.54 富余）。修正双路径登记：路径 1 = fg token append（C18 登记制程序：理由+明暗双档值+COLOR_TOKENS 名单同步+暗色分区对应校——tokens.test:109-115 名单追加惯例先例 C46/C55/C54 承用）；路径 2 = 豁免台账登记（辅助信息面判读——徽标为类型/状态辅助通道非核心阅读面）。裁定面 = U05 审计台账交付件（编排者/用户复核面）；等值红线零触（§2.3 D6 同纪律）。
- 体感锚「长得是一家人」（spec §9.2 U05 体感锚）承载 = 三档选择器纪律（:hover:not(:disabled) 形 :568-581）泛化 + disabled 配方泛化（opacity 0.45 + not-allowed + 去影）；交付形态 = 覆盖率 100% 或逐格豁免登记台账（五族 × 四态 20 格面）。
- D6 施工批次联动登记：若编排者新项 A 裁定 D6 归属 iter-5——btn-primary 三态改引（§2.3）与五族收敛同批承载（btn 族收敛同批 = 设计侧推荐序）。

### 5.2 O-16 徽标分类学台账（登记零改动形态）

- 三语义归属（13 类实读面——逐类计数归属以 uiux §4.4 机械实读为权威，本表 = 语义归属登记面）：
  - 类型族 4：badge-note/badge-link/badge-video/badge-music（:1021-1039）。
  - 角色态族 4：badge-warn/badge-sync/badge-lock（:2030-2045）+ badge-enc（:5001-5004——et-21 C106 追加面；类名单源先例 = .badge-encrypted 不复用 badge-lock 类名防双状态断言混淆，batch4 DESIGN 在册口径）。
  - 场景族：history-*（:2729-2747）。
- 新增行类徽标（O-9 次案 badge-act）若施工：循「同值不同角色拆独立 token」纪律（:63-65 注释面）+ COLOR_TOKENS 名单同步（tokens.test:81-116 惯例）——防徽标语义通胀审查（§1.2 次案联动）；本轮零施工（触发面 = rig 复测未满足）。
- 台账形态 = 登记零改动（O-16 在册口径）；临界两枚复核面归册（§5.1）。

### 5.3 O-12 卡片配方台账 + 弹窗骨架审计面

- 卡片配方族台账：db-board-card :4257（hover :4270/active :4275）/weekly-card :5032-5035/hover-preview-card :2483/selection-ai--card :4840 四枚同配方（--surface 底 + 1px var(--border) + radius-sm）登记为同族形态（「大纲/链接/历史同族形态」注释先例 :2362 同谱）——零新组件零配方改动，台账收敛防散建再增殖（O-12 在册口径）。
- 弹窗骨架审计面（U06 backlog 衔接）：mask（z100/mask-bg/blur(2px)/kb-fade-in 150ms——:1553-1565）+ modal（480px/max-h 86vh/radius-lg/shadow-lg/kb-rise-in 250ms——:1567-1578）+ modal-wide 620（:1580）+ title（xl/650/-0.01em——:1584-1589）+ actions（flex-end/gap-md——:1591-1596）词族骨架在位；收敛面 = 对话框族 12 件 className 引用对齐审计（读多改少——uiux §6.4-3；U06 残余面 = 入场动效统一，v0.27 候选登记 spec §3）。

### 5.4 行几何条件义务衔接（contract-design §4.3 承用）

- 触发面定义：五族四态收敛默认面 = 状态色/阴影/透明度（hover/active/focus/disabled）零几何；条件触发 = 收敛改动触及行内族几何参数（padding/字号/line-height/height）——行内族面：badge-{type}/badge-lock/badge-enc（ItemList 行内承载 ItemList.tsx:406-411 普通分支/:472-475 回收站分支/:543 周分支）+ btn-restore（:625-637 行内 height 26px :628）。
- 裁定程序（触发时）：VIRTUAL_ROW_HEIGHT 四常量（constants.ts:274-276/:280）rig 三步标定法重标定（CSS 结构估算至 rig 抽样实测至 ±20% 带判定至常量回写注释+ITERATION-NOTES 登记）；带口径基线 = 实测 57.2/104.4/112.4/25.6 vs 名义 64/108/116/26 全落带内零修正义务基线（CHANGELOG [0.21.0] 披露——architecture §4.1）；守护前置预检 = item-list-lock-badge 4 例（接入点数 = 3 钉）+ item-list-search 6 例。
- ItemList.tsx 零触裁定承载：badge 收敛一律承载 CSS 面（global.css badge 族规则 + iter-5 追加分区）零 ItemList.tsx 触碰（spec §3 冷却裁定）；CSS 面不足（结构级变更）则编排者重裁冷却（大改判定流程）。
- 密度面零触确认：密度三档（:978-993）非五主题触面（密度不等于字号——:978-981 头注，spec §11 设计侧注意面承用）。

### 5.5 受保护面与视觉验收锚

守护面：item-list-lock-badge 4 例（条件义务预检面）；kbd-hints 7 例（45 恒定）；badge-enc/badge-lock 独立类名面（新徽标不复用 badge-lock 类名——spec §11）；tokens 13 例（若临界两枚路径 1 触发 → COLOR_TOKENS +1 行登记例外面——contract-design §5.2 条件登记例外在册）；ItemList 零触（item-list-search 6 例镜像 IDENTICAL）；reduced-motion 全局归零对新面自动生效（零逐组件处理）；等值红线零触。

视觉验收锚（rig 面）：
1. 四态覆盖率 100% 或逐格豁免台账落盘（五族 × 四态 20 格——spec §9.2 U05(1)）。
2. badge/kbd/EmptyState 零弱化声明（结构类核对——badge-enc/badge-lock 独立类名零碰撞；.kbd 五要素复查；EmptyState 四面同构）。
3. 明暗双底逐主题对照截图零漂移声明（审计收敛改动全量走查）。
4. 体感锚走查面：任意按钮族任意状态「长得是一家人」（三档选择器+disabled 配方泛化体感）。
5. v0.26.0 收官面：装机需用户确认（全程仅打包不装机——spec §3 纪律）。

---

## §6 五迭代设计提示词（Phase 3 开发派发输入——串行形态 1 至 5）

> 形态说明（编排者派发建议承用——contract-design §8.1）：全串行 1 至 5 为默认形态（零 git 无合并/global.css 单点热区/依赖序成立链三论据）；唯一并行对候选 = iter-2 与 iter-4（分区文本不相交——token 分区 :11-303 对 EOF/TabBar 区增量；前置条件 = 编排层写序串行 + 镜像 diff 恰合归属声明，contract-design §1.3 规则 3）。以下提示词按串行形态撰写，每迭代自含（派发时可独立摘出）。分区归属引用 contract-design §1.2 OD-2 分区归属表（分区名以该表为准）。

### 6.1 提示词 iter-1（U01 焦点与输入流精细化 · v0.22.0）

```text
【任务面】expert-team-22 iter-1 U01（v0.22.0）——设计契约见 deliverables/expert-team-22/design/DESIGN.md §1（本提示词与其冲突时以 DESIGN.md 终稿为准）：
1. store.ts createBlankNote 普通分支置位 pendingEditorCursor: 0（一行级增量——:1045 面；模板路径三元语义零改动；前置 = OD-22-P1 小改裁定通过，见 DESIGN.md §7）。
2. global.css iter-1 追加分区（EOF :5355 后首段落，头注登记「expert-team-22 iter-1 U01 主题分区」）：单规则 .palette-group + .palette-group { border-top: 1px solid var(--border); }。
3. MarkdownEditor.tsx 零改动（:208-222 消费门控既有）；CommandPalette.tsx 零改动（主案纯 CSS）。
【分区归属（contract-design §1.2）】iter-1 追加分区独占写；边界标记 :11/:303 冻结；既有面冻结只读；body 区小节族零写。
【禁面】ItemList.tsx 零触（冷却裁定）；store 字段零新增（pendingEditorCursor :331/:461 既有——函数体增量非字段增量）；palette 45 恒定；键位零触；overlayOpen 21 恒定（shortcuts.test:1145 零更新）；零 git；真实库 E:\tool\zsk 零触达；零 emoji/零紫粉渐变/零模板味文案（P0 三禁增量扫描 NEW=0）。
【碰撞面清单】draft-guard 8 例（tryBeginEditing :1271 守卫链零触）；shortcuts 131 例；bulk-pdf-plan :54-57 计数钉；kbd-hints 7 例；tokens 13 例零触。
【视觉验收锚（rig）】冷启动普通新建即时键入 30 字符全落达（基线 0/30——Input.insertText 纪律，合成 input 事件不触发 onChange）；模板 {{cursor}} 路径零改动对照；palette「加密」过滤两行可辨（session2c2 C-5 同参数）+ 45 恒定自证；新建后 :focus 三件套显影截图；960/1280 双宽走查。
【纪律】title/文案词族 verbatim；快照镜像 snapshots/iter-1（零 git 回滚锚点）；镜像 diff 恰合声称修改集。
```

### 6.2 提示词 iter-2（U02 视觉 token 层精细化 · v0.23.0）

```text
【任务面】expert-team-22 iter-2 U02（v0.23.0）——设计契约 DESIGN.md §2 为准：
1. global.css token 分区 append-only：elevation 注释族（:127-131 邻接——五档规则表 DESIGN.md §2.1 终稿，零新 token）；--font-body（值 = :331 既有栈逐字，字体族邻位建议 :143 --font-mono 后——插入点施工侧裁定）；对比度修正登记注释族。
2. D6 实施面（若新项 A 裁定归属 iter-2——DESIGN.md §2.3）：btn-primary :594-595 background/border-color 改引 --accent-strong + :600-601 hover 改引 --accent-deep（active/color 零改动）。
3. D7 实施面（受控修正批次——排期编排者裁定，DESIGN.md §2.4）：A 层消费面 var(--text-faint) 至 var(--text-dim) 切换（B 层豁免：placeholder/.kbd :4993/状态点）；零新 token。
4. 审计台账文档：焦点审计表（覆盖 100%）/对比度实测表（31 对 [D-11] 基线复测+高风险面清单）/elevation 规则表——iter-2 组件面只读审计纪律不破（D6/D7 切换面 = 受控批次例外面，头注登记）。
【分区归属（contract-design §1.2）】token 分区 :11-303 独占写（append-only）；暗色覆盖分区 :201-302 本轮零触发（b2 零新 token）；iter-2 追加分区（EOF，iter-1 分区后）。
【禁面】边界标记 :11/:303 冻结；字号阶梯 10 档+reader 三档零触；零新动效 token；分区外零 hex 字面量；零新颜色 token（COLOR_TOKENS 名单零改动）；等值红线 :166-175 零触（D6 零值移动）；零 git；真实库零触达。
【碰撞面清单】tokens.test 13 例零弱化（COLOR_TOKENS :81-116 名单零改动；:145-148 边界守护；:187-195 box-shadow 守护）；tokens.test.ts 全程零触受保护（spec §10）。
【视觉验收锚（rig）】明暗双底对比度实测（31 对基线+D6 三态九格截图+D7 A 层面）；焦点覆盖 100% 台账（键盘 Tab 全交互面遍历）；elevation 四面复核（卡片/浮层/对话框/下拉）；双底扫视零漂移证据（对照截图）。
【纪律】新 token 全落 token 分区内（spec §8）；登记制程序（C18 先例 :174-176 面）——本轮 --font-body 一项走登记；快照镜像 iter-2。
```

### 6.3 提示词 iter-3（U03 动作行与顶栏信息架构治理 · v0.24.0——本轮最大件）

```text
【任务面】expert-team-22 iter-3 U03（v0.24.0）——设计契约 DESIGN.md §3 为准（规格终稿全量在册）：
1. OverflowMenu.tsx 新建（~100 行级纯展示组件——contract-design §3.1/§3.2 契约：组头循环+项行循环+aria 面；视觉规格 = DESIGN.md §3.4 表全量：surface 底+1px border+shadow-md+radius-lg+space-xs padding+min-width 200px+max-height 60vh+kb-rise-sm-in 入场）。
2. lib/overflow-menu.ts 信号源新建（C-19 模块级——related-panel.ts:51/slash-menu.ts 同族签名：注册即开态+tryCloseOverflowMenu）。
3. ViewerEditor.tsx 动作行三段分组重排（面板组 7/动作组 10/主操作组 3 = DOM 全量 20 钮——DESIGN.md §3.1/§3.2；常驻/溢出分界 §3.3：主操作组全量+面板组激活项+「更多」钮常驻；其余入溢出容器；title 词族 verbatim；五条件渲染矩阵零触碰；moreBtnRef 焦点回还 :485/:506 先例）。
4. App.tsx：挂载区尾（:510 NoteKeyDialog 行后）OverflowMenu 挂载 + overlayOpen 第 22 项 isOverflowMenuOpen()（:288 isNoteKeyDialogOpen() 后插位，:289 inInput 前）+ topbar d1 披露面（案 c——DESIGN.md §3.6：窄屏保留主操作组+次级动作 palette 等价+status-msg-info 一次性轻提示「窄窗口下部分按钮已收起，可用命令面板调用全部操作」）。
5. shortcut-table.ts closeTopLayer 插位（浮层组末——selectionAi :319-321 后、焦点模式 :322-326 前）+ 头注序表登记（:93-114 面）。
6. global.css iter-3 追加分区：.overflow-menu 族（§3.4 规格）+ 动作行分组辅助规则 + topbar 披露面规则。
【Esc 路径】Path A 模态受控 21 至 22（DESIGN.md §3.5 终裁——四处同步义务全量：信号源/插位/名单/计数钉）。
【分区归属（contract-design §1.2）】iter-3 追加分区（EOF，iter-2 分区后）独占写；ViewerEditor/App 热区 iter-3 独占（spec §10）；上轮分区零写；微交互分区 :404-425 零写（kb-rise-sm-in :414 引用既有——零写入）。
【禁面】title/文案词族 verbatim 零改动（全 20 钮）；palette 45 恒定（溢出项 = 既有动作重排非新动作）；图标 30 名零新增（「更多」= 纯文本钮先例 TabBar.tsx:118 同谱）；键位零触；store 字段零新增（信号源 = lib 模块态 C-19 纪律）；零新断点（960 flex 涌现现状承用）；零 git；真实库零触达。
【碰撞面清单（重点——编排者转接在册）】shortcuts.test.ts:1145 计数钉受控更新 toBe(21) 至 toBe(22) + :1128 it 标题链登记（受控同步先例链续写：C73 17 至 18/C96 18 至 19/C109 19 至 20/C106 20 至 21 前四段在册）——判别力零弱化自证（期望值溯源 spec §5 契约面）；:1147-1149 三非模态负断言词法零交集；batch5 it3 NoteKeyDialog canary 零触（挂载区尾增量）；batch5 13 例零触（it13 ViewerEditor 邻接预检——batch5 头注 :32 按钮计数面零钉现值）；bulk-pdf-plan :54-57 45 钉零碰撞；icon-governance 20 例 IDENTICAL（机械计数为权威——contract-design §5.2 新项 C）；lock-badge 4 例零触；ViewerEditor it13 canary 邻接预检。
【视觉验收锚（rig）】1280 动作行 2 行以内（btnSumW/rowW 落档）；960 顶栏零静默隐藏（d1 披露通道在场目检+截图）；title verbatim 逐条对照（可见态 20 钮面）；溢出容器 z45 同阶+DOM 尾+Esc 可关+click-outside 关+「更多」toggle+焦点回还；常驻面单行 1280（估算 352 至 416px 小于 633 复核）；960 最态折两行落档；双宽度走查（本轮回归风险最高件——contract-design §8.1）。
【纪律】rig 坑面在册（occluded 节流/单实例锁/终态按钮竞态超时——spec §11）；快照镜像 iter-3；镜像 diff 恰合声称修改集。
```

### 6.4 提示词 iter-4（U04 TabBar 溢出承载精细化 · v0.25.0）

```text
【任务面】expert-team-22 iter-4 U04（v0.25.0）——设计契约 DESIGN.md §4 为准：
1. global.css iter-4 追加分区（EOF，iter-3 分区后）：.tab-bar-split sticky 规则六件（DESIGN.md §4.1 表全量——position:sticky/right:var(--space-lg)/z-index:2/background:var(--surface)/border-left:1px solid var(--border)/padding-left:var(--space-md)+margin-left:auto 复述；缝隙补偿语义 §4.2 头注登记）。
2. TabBar.tsx 零 DOM 改动（案 1 纯 CSS——batch5 it11 全字面量 17 断言零触面，architecture §7.2）。
【分区归属（contract-design §1.2）】iter-4 追加分区独占写；et21 iter-4 大节 :5196-5355 零写（读参照——.tab-bar-split :5308 现状基线；头注「既有规则零改动」纪律承用）。
【禁面】tab-state.ts 零触；title 三面 verbatim（:94/:102/:115——spec「三分支」与实读双态分歧登记零施工差异）；零新宽度断点（960 零退化——上轮 §5.4 主承载「单行水平滚动」不翻案）；候选 B 渐变/C 投影零施工（增强候选与否决登记在册 DESIGN.md §4.3）；零 git；真实库零触达。
【碰撞面清单】batch5 it11（:211-232 全字面量族——import 面/aria-pressed/setSplitEnabled/App 挂载行 17 断言）；tab-state 7 例 IDENTICAL；batch6 it8 新建面（sticky 落位 canary——contract-design §5.1）。
【视觉验收锚（rig）】6+ 标签溢出态（scrollW 616/clientW 340 同参数）尾置钮恒在视框内（布尔面）+垫层零露底（normal/stuck 双态截图）；stuck 位 inset 实测核验（right:var(--space-lg) 施工参数）；title 零触碰对照；单双栏切换开合零退化；960 单行滚动零退化对照；960/1280 双宽明暗双底走查。
【纪律】4 标签溢出起点估算 412 大于 320 = 判读面 rig 复核；快照镜像 iter-4。
```

### 6.5 提示词 iter-5（U05 组件状态精细化统一 · v0.26.0）

```text
【任务面】expert-team-22 iter-5 U05（v0.26.0）——设计契约 DESIGN.md §5 为准：
1. global.css iter-5 追加分区：五族四态收敛规则（DESIGN.md §5.1 矩阵——btn 四格母版 :568-581 三档选择器纪律泛化/btn-icon/btn-sm 基族继承/input 代表六面逐格/badge 静态豁免/kbd 案 B 与 EmptyState 复查；默认面 = 状态色/阴影/透明度零几何）。
2. 50 组件 className 引用审计（读多改少）+ 审计台账三件：五族四态矩阵（覆盖率 100% 或逐格豁免）/O-16 徽标分类学台账（§5.2 三语义归属）/O-12 卡片配方台账（§5.3 四枚同配方登记+弹窗骨架 12 件审计面）。
3. D6 实施面（若新项 A 裁定归属 iter-5——btn 族收敛同批，DESIGN.md §2.3/§5.1 联动登记）。
4. 临界两枚复核裁定面（badge-video 4.45/badge-lock 4.15——修正双路径登记：token append 登记制或豁免台账，§5.1）。
【分区归属（contract-design §1.2）】iter-5 追加分区（EOF，iter-4 分区后）独占写；空态统一分区 :1104-1160 审计只读；行内族收敛一律 CSS 面。
【禁面】ItemList.tsx 零触（冷却——badge/btn-restore 行内面收敛零 ItemList 触碰；结构级变更需求 = 编排者重裁大改流程）；badge-enc/badge-lock 类名复用禁止（新徽标独立类名——spec §11）；几何参数（padding/字号/line-height/height）触碰 = 行几何条件义务触发面（rig 重标定 ±20% 带——constants.ts:274-280 四常量，contract-design §4.3）；密度三档零触（密度不等于字号 :978-981 头注）；零新徽标 token 擅自增补（O-16 纪律 :63-65+COLOR_TOKENS 同步——路径 1 触发才动名单）。
【碰撞面清单】item-list-lock-badge 4 例（接入点数 = 3 钉——条件义务预检面）；kbd-hints 7 例（45 恒定）；item-list-search 6 例 IDENTICAL（ItemList 零触自证）；tokens.test COLOR_TOKENS 条件例外面（若路径 1 触发 +1 行登记例外——contract-design §5.2）；batch6 it9 新建面。
【视觉验收锚（rig）】四态覆盖率 100% 或逐格豁免台账落盘；badge/kbd/EmptyState 零弱化声明（结构类核对）；明暗双底逐主题对照截图零漂移声明；「长得是一家人」体感走查（任意按钮族任意状态）；v0.26.0 收官——仅打包不装机（装机需用户确认）。
【纪律】条件义务触发时 rig 三步标定法（先测后改——architecture §4.1 红线）；快照镜像 iter-5。
```

---

## §7 OPEN-DECISIONS 新项登记（设计侧——编排者统一落册；范围检查登记面）

| 新项 | 内容 | Related Constraints | Current Leaning | Blocked By | Resolves When |
|---|---|---|---|---|---|
| OD-22-P1 | store.ts createBlankNote 函数体增量归属——spec §2 iter-1 范围边界清单（MarkdownEditor/CommandPalette/global.css）未列 store.ts；设计置位建议已登记（DESIGN.md §1.1 普通分支一行级增量/四入口同源）但不发施工指令；contract-design §8.2 已列入 iter-3 前迭代任务面 = 两线登记面一致；AppState 字段零新增自证面（pendingEditorCursor :331/:461 既有） | spec §3 store 字段新增禁止（函数体增量非字段增量——R11 案 B 先例同谱）；小改定义 = 分区内/台账内/零契约面移动（spec 锁定声明 :189） | 设计侧荐：置位点采纳（一行级增量，四入口同源同语义）；归属走小改登记（编排者确认） | 编排者确认 | iter-1 派发前 |
| 新项 B 设计面答案（架构师 §8.3 衔接） | OverflowMenu 模态张力——设计面终裁 = Path A（模态 21 至 22 受控：spec §5/§7 锁定面零偏离+键盘抑制语义+计数钉受控模板先例）；两路径对比理由全量在册（DESIGN.md §3.5 表）；Path B 非模态 = 成本更低备选（两处同步/零钉改动）登记在案；视觉规格两路径零差别（§3.4 同效）——若编排者改裁 B 属契约面变更（大改判定流程），本文规格零改动沿用 | spec §5「21 至 22 受控（唯一增量=U03 溢出容器）」；shortcuts.test:1145 受控更新义务；contract-design §2.5 张力登记 | Path A（设计面已终裁）；契约面裁定权在编排者 | 编排者落册 | iter-3 派发前 |
| 新项 A 设计侧倾向（架构师 §8.3 衔接） | D6/D7 实施迭代归属——设计侧倾向登记：D6 改引倾 iter-2 同批（对比度修正动因同源/rig 实测同批验收）；D7 执行批次 = 受控修正批次（排期编排者裁定——iter-2 只读审计纪律不破）；若裁 iter-5 归属则 btn 族收敛同批（DESIGN.md §2.3/§5.1 联动） | contract-design §1.2 分区表（iter-2 承载则按钮小节 :593-606 受控面+头注登记）；§5.2 镜像清单随裁定更新 | 设计侧倾向已登记；归属裁定 = 编排者 | 编排者裁定 | iter-2 派发前 |
| 新项 C 承用确认（架构师 §8.3 衔接） | icon-governance 计数以机械锚定 20 为权威（spec「22 例」陈旧漂移）——设计侧确认承用；本轮图标增量零面自证（「更多」纯文本钮方案——DESIGN.md §3.4 图标零消耗裁定） | contract-design §5.2；spec §11 机械计数权威纪律 | 20 为权威（机械核验） | 编排者确认 | 落册更新时 |
| 范围检查结论 | 本文施工建议面零超出 spec §8 token 范围与 §7 视图清单范围——唯一超面登记 = OD-22-P1（store.ts 归属，非施工建议，待裁在册）；design-tokens 双件增补面 = --font-body 单项（spec §8 明定授权）+ 注释/映射草案零新颜色 token | spec §8 范围门禁句（:116）；任务书产物形态锁定 | 零超出（门禁自证） | — | 随本文落册 |

设计内修订披露登记（非 OD，诚实披露面）：(1) D7 Phase 1「倾向 b1」至 Phase 2「b2 终裁」修订（§2.4——实测混合区间值域矛盾驱动）；(2) OverflowMenu z-index 早期候选 61 档至 45 同阶收敛（§3.4——contract-design §2.4/§3.3 证明面消费，61 档 grep 零碰撞证据留 .scratch 备查）；(3) 按钮计数三口径分歧登记（§3.1——spec 18/DOM 20/rig 18-19 并列，裁定口径 = DOM 全量 20 清单面）。

---

## §8 P0 合规自检声明

1. emoji 功能图标：本文零 emoji 功能图标；零 emoji 字形直打（编排者 emoji 正则扫描自见面为零——扫描区间 1F000-1FAFF/2600-27BF/2B00-2BFF/FE00-FE0F；符号以 U+ 码位记法表述，承 Phase 1 纪律）；图标面零增量（「更多」纯文本钮——30 名锁定零新增）。
2. 紫粉渐变：本文零紫粉渐变建议；既有 --brand-gradient teal 族组装型零触碰（P0-2 纪律）。
3. AI 模板味文案：零模板占位文案；披露文案定稿 = 简体中文+行动引导（d1 定稿 §3.6——定稿前提 palette 覆盖度核验 6/6 在册）；反 AI 散文 denylist 中文等价词表全文扫描零命中（design/.scratch/p0-scan.mjs 可复跑——合规声明不枚举字面词防自指误报，承 uiux §9 口径）。
4. 零 hex 色值字面量（本轮硬纪律）：本文与 design-tokens 双件全部色面 = token 变量名指称 + 实测比值数值（对比度数据 = 比值面）；字体栈/数值/时长/距离字面 = spec §8 硬纪律授权面（「色值表述以 token 变量名指称」逐字承用）。
5. 禁词表：零命中（落册/路径/收口/体系/零色差等替换面承用——扫描脚本复跑零命中）。
6. 证据纪律：全部现状断言挂 file:line 当日实读（2026-12-25）；判读性表述标「判读/建议/倾向」；修订面三处诚实披露（§7 登记）；分歧面（计数/口径/盲区）并列登记不掩盖。
7. .scratch 工作区登记：design/.scratch/ = 内部工作区非交付面（实测脚本 contrast-d6-d7.mjs/p0-scan.mjs + Phase 1 research 草稿承放）；交付面 = design/ 顶层三件（DESIGN.md/design-tokens.css/design-tokens.json）——与 uiux.md :35/:385 引用 .scratch 的往轮口径一致。

---

## §9 RoleVerdict（结构化裁决——设计师线）

```
verdict: pass
blocking: []
  （零阻塞面——src/ 全只读零改动达成；P0 三禁达成（零 emoji 字形直打/零紫粉渐变/零模板味文案）；
   零 hex 色值字面量达成；零 git 达成；E:\tool\zsk 零触达；三件产物齐（DESIGN.md+design-tokens.css
   +design-tokens.json 全落 design/）；范围门禁达成——施工建议面零超出 spec §8/§7，唯一超面项
   OD-22-P1 以 OPEN-DECISIONS 格式登记不作施工指令；五迭代设计终稿全量在册（U01 置位点/发丝界、
   U02 elevation 终稿/D6-D7 终裁/焦点环零新增、U03 清单/分界/容器规格/d1 定稿/Esc 两路径、
   U04 sticky 六件/缝隙补偿/双宽、U05 矩阵/台账/条件义务）；编排者转接四项事实全量纳入
   （D6 hover 碰撞→阶梯重裁/elevation 分歧→两档表述/新项 B→Path A 终裁+两路径对比/
   :1145 计数钉→iter-3 提示词碰撞面清单）；串行提示词形态按派发建议承用。）
advisory:
  - {建议项: OD-22-P1 store.ts 函数体增量归属小改裁定, 理由: spec §2 iter-1 范围清单未列 store.ts——设计置位建议已登记，归属裁定权在编排者（DESIGN.md §1.1/§7）}
  - {建议项: 新项 B 契约面裁定, 理由: 设计面终裁 Path A（21 至 22 受控）已登记；Path B 非模态备选在册——若改裁 B 属大改判定流程（DESIGN.md §3.5/§7）}
  - {建议项: 新项 A D6/D7 实施归属, 理由: 设计侧倾向 D6 随 iter-2 同批；D7 受控修正批次排期归编排者（DESIGN.md §2.3/§2.4）}
  - {建议项: badge 临界两枚修正双路径裁定, 理由: badge-video 4.45/badge-lock 4.15 AA-normal 不达——token append 登记制或豁免台账，U05 台账交付面（DESIGN.md §5.1）}
  - {建议项: sync-status 960 可见性盲点复测, 理由: rig S11 未单列——施工侧复测确隐藏则触发 d1 变体文案（DESIGN.md §3.6）}
  - {建议项: D7 归册待裁两面复核, 理由: 弱化/非活动族与操作钮面设计侧倾向豁免——U02 台账逐处裁定（DESIGN.md §2.4）}
evidence:
  - {artifact_ref: deliverables/expert-team-22/docs/spec.md, line: "18-28/69-85/93-104/106-116/145-158", 说明: §2 迭代表/§5 契约面/§7 视图清单/§8 token 锁定+范围门禁句/§10-11 边界与坑——范围约束面全量当日复读}
  - {artifact_ref: deliverables/expert-team-22/docs/contract-design.md, line: "12-60/64-105/109-178/181-204/224-263/266-333/336-395/399-435", 说明: §1 分区表(OD-2)/§2 插位案+非模态张力/§3 OverflowMenu 契约/§4 行几何义务/§5 测试接线+镜像清单/§6 D6-D7 技术面/§7 elevation 复核/§8 派发建议+新项 ABC——只读转接面}
  - {artifact_ref: deliverables/expert-team-22/docs/uiux.md, line: "223-250/254-307/333-361/365-377/381-388", 说明: §5 O-1 至 O-16 表/§6.1-6.4 方向建议/§7.3-7.5 OBS 建议/§8 D 表/§9 P0 声明格式——Phase 1 本线产出输入面}
  - {artifact_ref: deliverables/expert-team-21/design/DESIGN.md, line: "R1-R12 表+§0.4", 说明: R 系列裁定体例先例+零翻案登记承用面+零增补先例偏离登记对象}
  - {artifact_ref: src/renderer/styles/global.css, line: "127-131/143/331/382-385/397-402/553-638/593-606/4987-4997/5196-5355", 说明: 阴影五枚/mono 豁免族先例/字体栈/focus-visible 全局/按钮族/btn-primary 三段/kbd 五要素/TabBar 大节——当日实读锚点面}
  - {artifact_ref: src/renderer/lib/__tests__/shortcuts.test.ts, line: "1128/1144-1145/1147-1149", 说明: overlayOpen 21 计数钉（|| 计数断言当日实读确认）+it 标题先例链+三非模态负断言——U03 受控更新面}
  - {artifact_ref: src/renderer/App.tsx, line: "249/258-288/406-437/510", 说明: Esc 共享约定/overlayOpen 21 项名单/topbar 六钮+sync-status/挂载区（第 22 项与挂载插位面）}
  - {artifact_ref: src/renderer/components/ViewerEditor.tsx, line: "956-1137/485/506/966", 说明: 动作行 20 钮全量盘点/焦点回还先例/menu-list 图标占用面}
  - {artifact_ref: src/renderer/state/store.ts, line: "331/461/1045/1271", 说明: pendingEditorCursor 字段既有/createBlankNote 普通分支置位面/tryBeginEditing 共享入口——OD-22-P1 证据面}
  - {artifact_ref: src/renderer/styles/__tests__/tokens.test.ts, line: "81-116/145-148/166-175/187-195", 说明: COLOR_TOKENS 名单/边界守护/等值红线/box-shadow 守护——iter-2 与临界两枚义务面}
  - {artifact_ref: deliverables/expert-team-22/design/.scratch/contrast-d6-d7.mjs, line: "全文", 说明: D6/D7 对比度实测脚本（[D-11] 当日跑——b1 混合区间 t 值测算+b2 dim 实测+三态级联值；工作区非交付面，§8-7 登记）}
  - {artifact_ref: deliverables/expert-team-20/batch4/design-tokens.css, line: "1-71", 说明: token 产物格式先例（判定记录形态+头注纪律+零增补声明体例）——本轮双件格式承用面}
```

—— 颜好看（UI/UX 设计师）· expert-team-22 Phase 2 波次 1 设计师线 · 2026-12-25 · 本文零源码改动（design/ 三件产物 = 本轮设计细化交接依据）