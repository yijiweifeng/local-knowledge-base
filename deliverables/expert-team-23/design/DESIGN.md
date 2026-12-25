# expert-team-23 · 三迭代施工级设计规范（DESIGN.md）

> 日期：2026-12-25 ｜ 作者：颜好看（UI/UX 设计师，MVP 开发专家团）｜ 阶段：Phase 2 波次 1（设计细化）
> 定位：本文 = 把 uiux.md（Phase 1 三迭代设计方案书）细化为**施工级设计规范**——Phase 3 开发按本文施工；细化基础与裁定出处全部回溯 uiux.md 章节与 spec.md 契约条目，本文不新立裁定、不超出 spec §8 范围（范围检查门禁）。
> 范围：iter-1 v0.27.0（U01 键盘可达 + U02 字形纪律，交互面工艺收敛）/ iter-2 v0.28.0（U03 阅读区排印层级精细化）/ iter-3 v0.29.0（U04 动效规则表定稿与入场统一）。
> 契约依据（唯一）：docs/spec.md §7 视图注册表 / §8 设计 Token / §9.2 EARS——本文全部细化条目均落于三者范围内；docs/uiux.md §5/§6/§7 为细化底本。

## 头部纪律声明

- **行号纪律**：本文全部行号 = 2026-12-25 当日源码实读重锚（global.css 5611 行版 wc 复核；五组件 TSX 当日 Read 实读）。历史文档与任务书行号仅参照——与当日实读有差者以本文为准，集中披露见 §5 漂移重锚表（先例在册：viewer padding :1134→:1135 / :2488 注释词族漂移 / 密度块 et22 :978-993→当日 :1044-1060）。
- **符号纪律**（承 uiux 头部）：色值与尺寸一律以 token 变量名指称，零 hex 字面量（#fff/#000 例外口径沿册，本文零触发）；交互字形面提及一律 U+00D7 码点记法（22×22px 类数学乘号与源码原文引述从其原文）；▾/‣ 字符以 U+25BE/U+2023 码点记法书写（CSS content 原文引述例外）；核验标记用文字「通过」不用符号记号。
- **作业纪律**：本文产出全程只读实读源码/测试/守护面，零源码改动、零 git 提交、零长驻服务；产物只写 deliverables/expert-team-23/design/ 目录。
- **行数口径注**：五组件尾字节当日检查全为「}」无尾换行——wc 口径（spec 主锚）= OutlinePanel 106 / HistoryPanel 199 / StatusBar 113 / SearchBar 327 / TagBatchDialog 167；Read 口径 = 各 +1（107/200/114/328/168）。两口径同源非漂移（wc 不计无尾换行行——在册坑），本文引用组件行号以 Read 口径为准、规模描述以 wc 口径为准。
- **五零核验总声明**：三迭代零新 token / 零新依赖（runtime 9 枚红线）/ 零新图标名（30 名锁定）/ 零新 palette 动作（45 恒定）/ 零新 overlayOpen 槽（22 恒定）；token 分区 :12-250 与暗色覆盖分区 :259-360 全程零插入（边界标记 :11/:361 当日复核在位）。

## §0 结论速览

1. **iter-1 四承载面施工细则落定**（§1.2）：①OutlinePanel span.outline-item-text 升格承载 / ②HistoryPanel div.history-item 本体承载 / ③StatusBar span.status-link 本体承载 / ④StatusBar status-video-task 文本包装 +1 inline span 承载——每面给出 DOM 结构描述、语义化标签选型理由、焦点与键盘事件接线设计意图；OQ2 两级分工裁定落实 = Tab 落达 + Enter/Space 激活最小闭环，进阶面（roving tabindex/方向键/listbox 模式）登记零施工。
2. **focus ring 复核口径闭合**（§1.4）：:440-443 全局 :focus-visible 规则自动覆盖四承载面零新 CSS；rig 键盘三元组口径（Enter = rawKeyDown + char('\r') + keyUp / Space = rawKeyDown(' ') + keyUp）设计侧确认面给出——判定基准 = 键盘激活路径与鼠标点击路径行为等价，非仅可聚焦。
3. **字形收敛三站点渲染细则落定**（§1.5）：Icon x sm 16px 档（icon-paths-core.ts:117 既有名；viewBox 24 / stroke 1.5 / round 契约）；三站点样式族（.search-clear :590-609 / .search-chip-x :3115-3127 / .bulk-chip-remove :2257-2269）对齐/基线/命中区零漂移设计口径 + bulk-chip-remove 行盒基线漂移候选登记。
4. **iter-2 排印台账结构定义落定**（§2.1-§2.2）：台账 = 元素族行 × 八列（字号阶梯/间距节奏为纲干双列）登记制；既有 token 引用规则五条 + 豁免登记「豁免值+原因+先例族」三段式——零临场选型；双字阶体系映射与层级倒挂发现（viewer-title 22px vs 正文 h1 23.1~24.75~26.4px）以登记卡形式落账，B1 精修候选 = 默认零几何 + rig 实证驱动。
5. **iter-3 动效规则表内容基线落定**（§3.1-§3.3）：et22 uiux §6.3 草案为定稿基线，四类动效矩阵列定义 = 触发面/时长 token/位移 token/缓动/语义五列（登记载体五行——入场拆浮层/内联两行）；全引既有七枚动效 token（:229-238，C18 从简纪律 :232-234）；缓动面当日消费实读校正一处（15 枚 kb-* 消费面全 var(--ease-out)——§5 披露）。
6. **modal 族审计台账口径差披露处理**（§3.4）：当日 grep 实读 mask 族消费组件 = **18 文件**（uiux 在册 16 文件 + UnsavedChangesDialog.tsx:99 + VideoSaver.tsx:232/:263 两面）；PRD「12 组件」为 et22 期历史口径——审计台账以当日实读 18 组件枚举为准，三口径并列披露供编排者裁定在册口径更新。

---

## §1 iter-1 v0.27.0 —— 交互面工艺收敛（U01 键盘可达 + U02 字形纪律）

### 1.1 承载面总原则（OQ2 两级分工裁定的施工级落实）

裁定出处：uiux §5.1（设计侧答案）+ spec §3 不做清单第 7-8 行（roving tabindex/方向键/listbox 与三站点真按钮化/结构重排——「OQ2 设计师否决替代案在册」「U01=Tab 落达+Enter/Space 激活最小闭环，进阶面不预支」）。施工级落实口径：

- **鼠标面**：既有 onClick 逐字保留，零改动零退化（EARS ④ 约束面）——承载属性增量为纯增量，不触碰任何既有事件接线。
- **键盘面**：role="button" + tabIndex={0} + onKeyDown 三件套，激活键族 = Enter + Space（原生 button 语义同纪律）；Space 处理必须 preventDefault（面板/状态栏面防页面滚动——uiux §5.1 实施纪律在册）。
- **落位判据**：键盘面落在**无可交互后代**的元素上（本体或文本包装层）——位差即嵌套事实差，四承载面形态「一致而不同位」。
- **最小闭环边界**（本轮施工面到此为止）：Tab 落达 + Enter/Space 激活 + 焦点环可见。进阶面登记零施工：roving tabindex / 方向键导航 / 屏幕阅读器 listbox 模式 / aria-pressed（②active 态披露）/ aria-current（①选中态披露）——触发条件 = 独立 a11y 专项排期或读屏走查实证（uiux §5.1 增强候选面在册）。
- **一致性判据**：一致性落在原则层（同一承载语义 role="button" + 同一激活键族 Enter/Space + 同一焦点环规则 :440-443），非落在元素形态层——三文件位差由嵌套事实决定，非设计漂移。

### 1.2 四承载面注册表落实细节（DOM 结构描述 / 选型理由 / 接线设计意图）

#### 承载面① OutlinePanel.tsx —— span.outline-item-text 升格承载

- **现状 DOM 结构**（当日实读 :83-101）：div.outline-item（整行鼠标面，onClick={jumpTo}，:83-88）内嵌两个子元素——span.outline-item-text（标题纯文本，:89；空标题回退「（空标题）」）+ button.outline-collapse-btn（真按钮，:90-101；onClick 内 stopPropagation + toggleCollapse，:93-96；内部 Icon caret-right/chevron-down sm 双态，:97-100，C110 批 2 治理站点注释在册）。button-in-button 潜在面：div 内已有真 button 子元素。
- **施工后 DOM 结构描述**：元素集合与层级零变化（零 DOM 重排）——仅 span.outline-item-text 增三个属性：role="button"、tabIndex={0}、onKeyDown（Enter/Space 激活 = 调用与 div onClick 同一 jumpTo 函数，传同一 key 参数）。span **不加** onClick。
- **语义化标签选型理由**：不给 div.outline-item 加 role——div 内已有真 button（折叠钮），div 加 role="button" 会构成 button-in-button 的 ARIA 语义树嵌套（无效 HTML 语义面）；升格既有 span 文本面 = 与 SearchBar span.search-recent-x 先例（:271-281，注释「span 形态避免嵌套 button（无效 HTML）」逐字在册）及 TabBar batch5 it11 双按钮兄弟结构纪律同构——文本面升格是兄弟化纪律的轻量变体（零层级触碰，uiux §5.1 否决案 1 论证在册）。键盘激活语义落在「内容载体」上：读屏播报的按钮名 = 标题文本（可及名字 = h.text，空标题回退「（空标题）」）；整行跳转的鼠标语义由 div onClick 表达——双层面各承其职，ARIA 树干净（一个折叠钮 button + 一个文本面 button，无嵌套）。
- **焦点与键盘事件接线设计意图**：Tab 序 = DOM 自然文档流（面板条目自上而下，无 roving 无焦点索引状态）；鼠标点击 span 文本时事件冒泡至 div 单触发 jumpTo（span 无 handler 即无双触发路径）；键盘激活只走 span handler——两条触发路径在语义上等价（同一 jumpTo），在实现上互斥（鼠标走 div、键盘走 span）。折叠钮原生 button 键盘语义已全（Tab 可达 + Enter/Space 原生激活），零改动。
- **守护核验**：无直接测试锁行本体（uiux §5.1 注册表在册）；C110 图标面（:97-100）零触；:86 style 自定义属性（--outline-level）零触。

#### 承载面② HistoryPanel.tsx —— div.history-item 本体承载

- **现状 DOM 结构**（当日实读 :141-149）：div.history-item（onClick={() => void selectEntry(entry.file)}，:144）内嵌三个子元素——span.history-item-time（:146）+ span.badge（badge-history-* 来源徽标，:147）+ span.history-item-bytes（:148）——**子元素全非交互**（纯展示面，零 button 零 onClick）。
- **施工后 DOM 结构描述**：零结构变化——div.history-item 本体增三个属性：role="button"、tabIndex={0}、onKeyDown（Enter/Space 激活 = 调用同一 selectEntry，传同一 entry.file 参数）。子元素零触碰。
- **语义化标签选型理由**：子元素全非交互 = 无 button-in-button 面，本体承载是最简形态且 ARIA 树最干净（每行 = 一个 button 节点，无嵌套）；鼠标 + 键盘同元素统一面（click 与 key 激活语义完全等价 = selectEntry 同一函数），与①的「文本面升格」位差即嵌套事实差（①有真 button 后代故不能本体承载）。:111 window.confirm（OBS-10 确认面）只读零触——承载属性增量不触碰确认流。
- **焦点与键盘事件接线设计意图**：Tab 序 = 列表自然序；激活语义 = 选中条目进只读预览（selectEntry 既有语义，diffMode 复位伴生行为零变化）；可及名字 = 时间 + 来源 + 字节自然拼接（如「12-25 14:30:00 自动 1.2 KB」——三 span 文本内容即名字来源，零 aria-label 新增）。
- **焦点环几何登记**（走查观察面，非碰撞）：行垂直外扩 4px（outline-offset 2 + outline 2）侵入邻行 padding 带（:2767 padding 4px 12px = --space-xs/--space-xl）——outline 不参与布局零影响；视觉贴邻判读登记为 rig 走查观察面（uiux §5.1 几何核验在册）。
- **守护核验**：history-panel.test.ts 未锁行 div 本体（uiux §4.5 实读确认）——属性增量零碰撞；:129 保存快照钮 / :155-165 预览区双钮（btn-sm 族，守护钉面）零触。

#### 承载面③ StatusBar.tsx —— span.status-link 本体承载

- **现状 DOM 结构**（当日实读 :105-107）：span.status-item.status-link（title="查看键盘快捷键（? 键）" + onClick={() => store.set({ shortcutHelpOpen: true })}）——**无子元素**，仅文本「快捷键」（:106）。:96-104 注释块自证「span 可点击面键盘不可达……构造侧 button 语义可承载——两面合法设计侧登记」（:101-102）——本面即该登记的施工承载。
- **施工后 DOM 结构描述**：零结构变化——span 本体增三个属性：role="button"、tabIndex={0}、onKeyDown（Enter/Space 激活 = 同一 store.set({ shortcutHelpOpen: true }) 信号）。
- **语义化标签选型理由**：无子元素零嵌套面，本体承载最简；语义取 button 不取 link——激活后果 = 打开快捷键帮助弹层（命令激活面，浮层开启非页面导航），button 语义与行为后果匹配；与 status-video-task（注册表④）同文件同族形态（status-video-task :46 cursor pointer + onClick + title 先例，:97-98 注释在册）。
- **焦点与键盘事件接线设计意图**：Tab 序 = 状态栏右组自然序（注释 :103 落位纪律「summaryGen 条件块后 MCP 状态项前」——属性增量不改落位）；可及名字 = 文本「快捷键」+ title 双披露（title 词族 verbatim 零改动）；batch5 it10 顺序钉锚 = indexOf('store.set({ shortcutHelpOpen: true })') 字符串面——属性增量不移动锚字符串，idxSummary < idxDue < idxShortcut 顺序零破坏（it10 :171-186 核验先例）。
- **守护核验**：it10 逐字钉 + 顺序钉零冲突（uiux §5.1 注册表在册）。

#### 承载面④ StatusBar.tsx —— status-video-task 文本包装 +1 inline span 承载

- **现状 DOM 结构**（当日实读 :57-72）：span.status-item.status-video-task（:58，title={VIDEO_TASK_VIEW_TITLE} + onClick={() => store.set({ videoSaverOpen: true })}）内嵌两个子元素——状态文本（buildDownloadStatusText(videoTask) 纯函数产物，:59，文本节点）+ button.btn.btn-sm 取消钮（:60-70；title={VIDEO_TASK_CANCEL_TITLE} + stopPropagation + cancelVideoDownload）。文案与 title 全走 lib/video-task 常量（:55 头注「文案单点」纪律在册）。
- **施工后 DOM 结构描述**：新增 +1 inline 元素——把 :59 状态文本节点包进一层 span（包装层，建议类名 status-video-task-text 族——派生选择器不构成 video-task-indicator.test.ts:111-118 块首正则误匹配，「\s*\{」不吞「-text」后缀，uiux §4.5 行号注在册）；包装层承载 role="button" + tabIndex={0} + onKeyDown（Enter/Space 激活 = 同一 store.set({ videoSaverOpen: true })）。外层 span 的 className（:48 逐字钉串）与 onClick（:49 逐字钉串）原样零改动；取消钮原生语义零改动。
- **语义化标签选型理由**：外层 span 内嵌真 button（取消钮）——外层直接承载 role="button" 会构成 button-in-button 语义树，违 it11/SearchBar 双先例纪律；备选案「外层 span 直接承载 + keydown target guard（e.target === e.currentTarget 排除取消钮路径）」已登记不取（守卫复杂度 + ARIA 嵌套不纯，uiux §5.1 备选案登记在册）；文本包装 span = 唯一可干净承载的纯文本内容面（与①同构——有交互后代的元素给文本层包承载）。
- **焦点与键盘事件接线设计意图**：包装层 flex-item 化视觉等价——.status-item 为 flex 容器（:1848-1853），原「匿名文本节点 + button」两 flex 子项 → 包装后「span + button」仍两 flex 子项，gap 6px（--space-sm，:1851）消费面数量不变，零视觉漂移；取消钮 stopPropagation 面逐字保留（防触发重开对话框）；键盘激活只走包装层 handler（取消钮路径经 stopPropagation 与 target 归属天然隔离，零双触发）；可及名字 = 状态文本（buildDownloadStatusText 产物）；ellipsis 截断行为 = 外层 span max-width 320（:1864）既有面，包装层若致截断漂移，候选配方 min-width:0 + overflow:hidden + text-overflow:ellipsis 登记（append 分区落码，默认零施工——rig 对照后裁定，uiux §5.1 预案在册）。
- **守护核验**：video-task-indicator.test.ts :48 className 逐字钉 + :49 onClick 逐字钉存活（外层两串原样）；:58-62 落位序（msg < task < mcp）零移动；it10 idxDue 面零移动。

### 1.3 button-in-button 无效 HTML 回避形态汇总与否决案登记

- **回避形态总表**：①折叠钮在 div 内 → 键盘承载给文本 span（不碰 div）；②行内全无交互后代 → div 本体承载（无嵌套面）；③④状态栏两面 → ③无子元素本体承载、④有真 button 后代则文本包装承载。全形态零 DOM 层级触碰、零元素标签变更（唯一结构增量 = ④的 +1 包装 span，纯增量非重排）。
- **否决案登记**（uiux §5.1 三案否决理由转录，施工侧不得翻案）：结构重排（折叠钮外提/兄弟化）——行容器 onClick 鼠标面 EARS 逐字约束 + .outline-item flex 布局热区几何漂移风险 + 小文件最小改动面（E=2 速赢定位）；roving tabindex——三处独立非连续列表，实现权重与缺口治理不称，CalendarView 先例语境 = 网格日历品类惯例不同构；真 button 转换——button UA 面（border/background/padding/font）泄漏需重置样式族，改动面大且视觉漂移。
- **实施纪律**（派发注入面）：零新增快捷键——onKeyDown 为组件级处理器不进 shortcuts 注册表面（131 恒定）；SearchBar 输入框 Esc 组件级先例（:228-238）同纪律。焦点管理零改动——非模态浮层 z45 面不引入焦点陷阱；closeTopLayer 22 槽体系零触。降级防御——键盘承载失败降级 = 鼠标流零影响（prd §12 防御式口径）。

### 1.4 focus ring :440-443 全局规则自动覆盖复核口径（含 rig 键盘三元组设计侧确认面）

- **全局规则实读**（当日复核）：:439 注释「键盘焦点环：仅键盘导航可见（易用性/可访问性）」+ :440-443 规则本体——:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }。四承载面为可聚焦元素（tabIndex={0}），键盘聚焦自动命中该唯一规则——**零新 CSS**（spec §8 iter-1 消费面「focus ring=全局 :focus-visible 规则 :440-443 自动承载（零新 token）」落实口径）。
- **双底可见性**：浅色面 --accent teal 族（token 分区 :29-45）/ 暗色面覆盖分区 :259-360 自动随——双底可见性由单规则保证，零逐面处理。:focus-visible 语义天然区分键盘/鼠标——鼠标点击不显环（零 ring 噪音，prd §12 在册纪律「focus-visible 仅键盘面」）。
- **--ring 防碰撞登记**：--ring（:131，accent-soft 3px box-shadow 环）= 输入三件族专用面（:568 search-input focus 族消费）——与本承载面焦点环（:440 outline 通道）语义 distinct、通道不同（box-shadow vs outline），零碰撞；防「ring token 即焦点环」误读（uiux §5.1 在册辨析）。
- **几何核验**（环外扩 = offset 2 + outline 2 = 4px）：①outline-item 内 gap 6px（--space-sm :213）> 4px——文本面环与折叠钮零重叠；③④status-bar gap 14px（--space-2xl :217，:1838）/ status-item gap 6px（:1851）> 4px 零重叠；②history 行垂直外扩 4px 侵入邻行 padding 4px 带——outline 不参与布局零影响，登记走查观察面（§1.2 承载面②已录）。
- **rig 键盘三元组口径（设计侧确认面，advisory-5 注入）**：Enter = rawKeyDown + char('\r') + keyUp 三件套；Space = rawKeyDown(' ') + keyUp——**单件合成事件注入会假阴性**（Cognee agent-memory 在册经验 + uiux §5.1 口诀），iter-1 派发文档与 rig 脚本须带此纪律。设计侧确认两点：其一，Space 注入用空格键值（' '）非「Space」字符串——与 onKeyDown 处理器 e.key 判定面（' ' 与 'Enter'）字节对齐；其二，判定基准 = **键盘激活路径与鼠标点击路径行为等价**（同目标态到达：大纲跳转落点一致/历史预览选中一致/弹层开启一致），非仅「可聚焦」——四承载面激活语义与 mouse onClick 同函数同信号（§1.2 各面已录），等价性即 EARS ①②③ 的验收语义。
- **三元组落达布尔记录口径**：四承载面逐一记录（Tab 落达布尔 × 4 + Enter 激活布尔 × 4 + Space 激活布尔 × 4 = 12 布尔格）——spec §9.2 验收摘要「三处 Tab 落达布尔 3/3」按文件计（大纲/历史/状态栏三处），状态栏两面合并一处计；设计侧建议记录表按承载面①②③④四格 + 文件汇总三格双层记录（细格供排障、粗格对验收）。

### 1.5 U02 字形收敛三站点渲染细则（Icon x sm 契约 + 样式族零漂移口径）

**图标契约锚**（当日实读复核）：
- Icon x = icon-paths-core.ts:117 既有名——'x' 路径 = 双线段交叉（M18 6l-12 12 / M6 6l12 12），30 名锁定内零新增（icon-governance 20 例机械守护）。
- 渲染契约 = Icon.tsx:4-6 头注锁定参数：viewBox 24 / fill none / stroke currentColor / stroke-width 1.5（24 viewBox 基准，三档同比缩放不另设参数）/ round cap+join——组件内部常量不入 token（:245-246 头注「防过度 token 化」在册）。
- 尺寸档 = sm 16px（--icon-size-sm :247；SIZE_TOKEN 映射 Icon.tsx:41-45）；a11y 双模 = 缺省 aria-hidden（Icon.tsx:57-60）——三站点可及名仍来自容器 title/aria-label，语义零改动。
- 同族锚（收敛完成态判据）：SearchBar span.search-recent-x 内 Icon x sm（:280，span 形态先例 :271-281）+ TabBar 关闭钮（batch5 it11 :211-230 双按钮兄弟结构 + Icon x sm 零新图标名）——三站点迁移后五面同族 = glyph 纪律完成态。

**三站点渲染细则**（button 容器标签保留，内部字形通道替换，零结构触碰）：

| 站点 | 现状（当日实读） | 迁移后渲染细则 | 光学权重量算 |
|---|---|---|---|
| ①SearchBar.tsx:252 button.search-clear | U+00D7 文本字形；样式族 :590-604（absolute right 6px / 22×22px 固定命中区 / font-size lg 15px 文本通道 / line-height 1 / color text-faint；hover :606-609 bg-hover+text） | Icon x sm 居中——22×22px 命中区与 absolute 定位面不动；append 复核面 display:inline-flex + align-items:center + justify-content:center，16px icon 在 22px 容器居中 = 命中区零漂移 | 文本 × 墨迹 ≈8-10px（15px × 0.55-0.7em）vs Icon ≈9px（12/24 viewBox 跨度 8px + 1.5 笔画 sm 有效 ≈1px）= **等值** |
| ②SearchBar.tsx:314 button.search-chip-x | U+00D7 文本字形；样式族 :3115-3123（body 13px 文本通道 / accent-strong / padding 0 / line-height 1；hover :3125-3127 accent-deep）；容器 .search-chip :3101-3113（inline-flex / align-center / gap 2px / line-height 20px 豁免 :3110 / micro 11 / kb-fade-in :3112） | Icon x sm；容器 inline-flex/align-center/line-height 20px 豁免面不动——16px icon < 20px 行高，预期零漂移；append 复核面同①居中三件套 | 文本 × ≈7-9px（13px × 0.55-0.7em）vs Icon ≈9px = **微增**（移除 affordance 增强判读，设计意图正向面接受——uiux §5.2 光学分析在册） |
| ③TagBatchDialog.tsx:140 button.bulk-chip-remove | U+00D7 文本字形；样式族 :2257-2265（caption 12px 文本通道 / text-faint / padding 0 0 0 4px / box-shadow none；hover :2267-2269 danger）；容器 .tag-chip :1114-1123（inline-block / padding 0 8px / radius-pill / micro 11 / line-height 20px）+ .bulk-selected-tags :2250-2255（flex / wrap / gap 6px） | Icon x sm；**基线漂移风险面**——inline 元素转 inline-flex 在 inline-block 容器（line-height 20px）内存在行盒基线漂移风险：vertical-align:middle 候选登记，rig 对照后落码（uiux §5.2 在册）；padding 左 4px 间距面保留（Icon 与标签文本间距不塌缩） | 文本 × ≈6.5-8.5px（12px × 0.55-0.7em）vs Icon ≈9px = **微增 +5%~25%**（同②判读接受；三面中增量最大面 = rig 像素对照重点面） |

- **title/aria 词族 verbatim**（EARS ⑥）：①title="清除搜索"（:246）/ ②title=`移除条件：${chip.label}`（:311）/ ③aria-label=`移除标签 ${tag}`（:137）——逐字零改动；U02 只动字形通道不动文案。
- **辨析面零触登记**：MediaPlayer.tsx:233 {s}× 倍速标签（单位文本，头注「0.5×–2×」档位语义）/ global.css:2505-2509 折叠装饰标记（content ' ‣' :2507，装饰字符非交互字形）/ diff-row +/- 记号 / SearchBar :318 button.search-chip-clear（文字动作钮，非字形面）——五面与交互面 U+00D7 判然两面，零触。
- **注释词族同步面**：SearchBar.tsx:4 头注「× 单独移除」措辞随实现同步（C110 治理站点注释先例同纪律——头注词与实现面一致；SearchBar.tsx 为 iter-1 独占写面，文件内注释同步非中缝例外，属默认施工面）；同步措辞以码点记法书写（U+00D7 退役表述），防源文件字符混入。
- **视觉判据**（rig 验收面）：交互面 U+00D7 零残留（负向扫描先剥注释防自命中——Cognee 在册经验）/ 命中区 22px 不变 / chip 行高零漂移 / tag-chip 行盒基线零漂移（③对照面）/ 三面与 search-recent-x + TabBar 关闭钮同族。

### 1.6 :2488 注释词族漂移就地同步设计确认（advisory-1 可选面）

- **漂移事实复核**（当日实读确认）：global.css:2488 头注仍写「折叠控件（U+25BE 展开态 / U+2023 折叠态字符，零资源原则）」词族，而实现面（OutlinePanel.tsx:97-100）已按 C110 批 2 治理收敛为 Icon caret-right/chevron-down，TSX 侧注释自证「原 U+2023/U+25BE 字符形退役」——CSS 侧注释与实现漂移（uiux §4.3 当日新发现在册，本轮复核确认漂移仍在）。
- **设计侧确认结论**：就地同步 = **零级联影响零行为变化**（注释不参与 CSS 级联、不参与渲染；仅词族表述与实现面对齐）——同步内容建议 = 头注措辞更新为实现面描述（「折叠控件：Icon caret-right/chevron-down 双态 16px sm 档——原 U+25BE/U+2023 字符形退役，C110 治理」语义，措辞施工侧可微调），▾/‣ 以码点记法书写。
- **授权面登记**：append-only 链中缝注释修改属例外面，须派发方显式授权（uiux §11 advisory-1 在册）——**默认零触登记**；设计侧意见 = 建议授权（词族一致性纪律 C110 双侧盘点义务的先例延伸：治理收敛时 TSX 头注 + CSS 分区头注双侧同步）；DEF-1 注意：同步文本禁相邻 `*/` 序列（通配记法空格分隔 :243-244 先例写法），append 后过 batch6:208 注释平衡钉。
- **关联残留值零触**：:2489-2499 块内 font-size caption / line-height 1 为字符形时代残留值，对 Icon 渲染零影响（Icon 尺寸走 --icon-size-sm token 非 font-size 通道）——零触登记（uiux §4.3 在册）。

### 1.7 鼠标流零退化设计边界（EARS ④ 施工边界线）

- **click 语义零改动**：四承载面既有 onClick 逐字保留（①div jumpTo / ②div selectEntry / ③store.set shortcutHelpOpen / ④store.set videoSaverOpen）——键盘面为纯增量属性，不触碰任何既有事件接线；鼠标点击行为（含点击热区几何：①整行含 padding 热区 / ④外层 span 热区）零变化。
- **stopPropagation 面零改动**：①折叠钮 stopPropagation（:94，防触发行点击跳转）/ ④取消钮 stopPropagation（:65，防触发重开对话框）——逐字保留；包装层新增不改变冒泡拓扑（包装层无 handler，文本点击照常冒泡至外层 onClick）。
- **title/aria-label 词族 verbatim**：全部承载面 title/aria-label 逐字零改动（③title「查看键盘快捷键（? 键）」/ ④title 走 lib/video-task 常量 VIDEO_TASK_VIEW_TITLE / VIDEO_TASK_CANCEL_TITLE / VIDEO_TASK_CANCEL_LABEL——常量面零触）；rig verbatim 验收面沿往轮。
- **契约面零新增**：零新快捷键注册（shortcuts 131 恒定）/ 零新 palette 动作（45）/ 零新 overlayOpen 槽（22）/ 零新图标名（30）——§1.3 实施纪律已录，此处为验收对账面。
- **布局零漂移**：承载属性增量为 ARIA/键盘语义面，零几何属性触碰（无 padding/margin/尺寸/定位改动）——唯一结构增量 = ④包装 span（inline 元素 flex-item 化视觉等价，§1.2 已论证）；rig 同参数对照面（§1.8）承载验证。

### 1.8 iter-1 走查口径（明暗双底 + rig 同参数对照面 + 体感锚）

- **明暗双底走查**：焦点环双底可见性（--accent 浅色 teal 族 / 暗色覆盖分区 :259-360 自动随——四承载面 Tab 聚焦态双底截图）；字形三站点双底（text-faint/accent-strong/text-dim 双底消费面——text-faint 浅色侧为全 token 集最低对比档，et22 D7 治理后元信息面上调 text-dim，本三站点仍 text-faint 消费面零改动，双底走查如实记录现值不重评——对比度施工面零口径，spec §11 在册）。
- **rig 同参数对照面登记**（施工前后同参数截图比对五面）：①键盘可达布尔（四承载面 12 布尔格 + 文件汇总 3/3，三元组注入）；②焦点环明暗双底可见性（暗色 --accent 覆盖对照）；③字形收敛零残留（交互面 U+00D7 计数 = 0，先剥注释再扫描）；④布局零漂移同参对照（search-clear 22×22 命中区 / chip line-height 20px / tag-chip 行盒基线——三站点施工前后对照）；⑤鼠标流零退化（点击热区 / title 词族 / 取消钮 stopPropagation 逐项复核）。公共纪律沿 uiux §5.4（隔离 userData + 种子库 + 960/1280 双宽 + OBS-1 搭车复测 + 真实库零触达 + PID 定向树杀）。
- **体感锚描述**：U01 =「可落到、可按动、可见环」键盘三件体验闭环——键盘-鼠标混合流零摩擦（prd §2 用户画像新增刻画面；Raycast「Keyboard First」品类判据 [H-7] + WAI-ARIA APG button 模式等价面 [C]）；U02 =「长得是一家人」字形同族完成态（三站点 + recent-x + TabBar 关闭钮五面同谱，一致性与标准启发式）。

---

## §2 iter-2 v0.28.0 —— 阅读区排印层级精细化（U03）

承载面：global.css iter-2 独占追加分区（注释族为主，零几何默认）；ViewerEditor.tsx 阅读区只读审计零 TSX 触；MarkdownEditor 硬约束零触面在册。两级案裁定出处：uiux §6.1（OQ4 设计侧建议）——一级 = 台账注释族全量（默认落码面）+ 二级 = 精修候选三类登记表（候选登记面）。

### 2.1 排印台账结构定义（登记形式——零临场选型）

**台账纲领导结构 = 双字阶体系映射**（§2.2）+ **逐项节奏台账**（本节）两层；台账 = iter-2 独占分区内注释族 append（spec §7「排印分区台账注释族」承载），施工形态零几何改动。

**行集定义**（骨架五族按 spec §7 措辞「h1-h6/代码块/表格/引用/列表」，全量补面满足覆盖率 100% 验收）：

| 行族 | 选择器面（当日实读锚） |
|---|---|
| 标题族 h1-h6 | .markdown-body h1-h6 共享 :1315-1325 + 分档 :1327-1345（h1 :1327-1329 / h2 :1331-1335 / h3 :1337-1339 / h4-6 :1341-1345） |
| 代码块族 | pre :1454-1463 + inline code :1465-1472 + pre code :1474-1479 |
| 表格族 | table :1498-1503 + th/td :1505-1509 + th :1511-1514 |
| 引用族 | blockquote :1481-1488 + 首尾子元素零边距 :1490-1496 |
| 列表族 | ul/ol :1352-1356 + li :1358-1360 |
| 段落族（补面） | p :1347-1350 |
| 分隔族（补面） | hr :1362-1366 |
| 媒体族（补面） | img :1368-1372 + img-fallback :1375-1385 + video :1387-1391 |
| 链接族（补面） | a :1516-1520 + hover :1522-1524 |
| 本体面（补面） | .markdown-body 本体 :1302-1309（reader 链 + line-height 1.8） |
| viewer 族（衔接面） | .viewer :1132-1138 / viewer-title :1239-1248 / viewer-meta :1261-1269 / viewer-sync-path :1272-1279 / viewer-time :1281-1286 / viewer-link :1288-1291 / viewer-favicon :1293-1298 |
| 强调面（候选挂靠） | strong/em——现状 UA bold 默认零显式规则（A1 候选面，§2.4） |

**列定义**（八列——纲干双列 = 字号阶梯与间距节奏，对应 spec §7 措辞「× 字号阶梯与间距节奏」）：

1. 元素族列（选择器面——行集已定，施工直接引上表锚）；
2. **字号阶梯列**：阅读侧一律记 em 相对值 × reader 三档换算（例 h1 =「1.65em × 三档 = 23.1/24.75/26.4px」）；chrome/表格等绝对档记 token 引用（例 table = var(--font-size-body-lg) 13.5px）；
3. 行高列（现状值登记：本体 1.8 :1306 / 标题共享 1.4 :1323 / pre 1.65 :1462 / viewer-title 1.35 :1244）；
4. 字重列（650 标题族 :1321 / 600 th :1513 / inherit 或 UA 默认如实登记）；
5. 字距列（-0.01em 标题 :1322 / -0.015em viewer-title :1243 / 0 缺省）；
6. **间距节奏列**：margin/padding 逐值登记——em 值（标题 margin 1.6em 0 0.6em :1324 / p 0.8em :1349 / ul ol 0.7em :1354 / li 0.25em :1359 / hr 2em :1365）或间距 token 引用（pre padding var(--space-2xl) var(--space-3xl) = 14px 16px :1457）；
7. token 引用或豁免登记列（引用规则见下；豁免格式见下）；
8. 备注列（P1 微调先例面 / 偏差登记 / 候选面归属——如标题 line-height 1.4 vs 知识库基线 1.1-1.3 [I-2] = CJK 放宽档有意选择，登记理由不改值）。

**既有 token 引用规则**（五条——台账格只准两类取值）：
- 字号：阅读侧引 reader 链（--reader-font-size :205-207 三档联动）；绝对档引字号十档（:182-190）；em 相对值登记换算式（em 值不触静态检查字面量断言——:1348 先例注释在册）。
- 间距：优先引间距十档（:210-219）；一次性结构值走豁免登记（:209 头注在册族：5/7/9/22/28/40/48/64px）。
- 颜色：语义 token 引用（code-bg/code-fg/code-fg-strong/quote-bg/bg-alt/border/accent/accent-strong/accent-strong-border/text-dim 族）。
- 圆角：radius 八档（:117-124——pre radius 10 = --radius / inline code radius 6 = --radius-xs / blockquote radius-sm / img radius 10）。
- 阴影：阴影五枚（:127-131——img shadow-xs 唯一媒体消费 :1371 / video shadow-sm :1390）。

**豁免登记形式**（三段式：豁免值 + 原因 + 先例族）——示例：「th/td padding 7px = 表格单元格一次性结构值（豁免——:1508 行内注释在册；同族先例：viewer padding 28px 40px 64px :1135 / modal padding 22px :1637 / 间距头注 :209 登记面）」。零临场选型纪律 = 台账每格必须落「既有 token 引用」或「豁免登记」两类之一，**禁止提出任何新值**（新值提案 = 越出 spec §8 范围门禁）。

### 2.2 双字阶体系映射与层级倒挂发现（登记形式 + B1 精修候选）

**双字阶体系映射登记卡**（台账纲领导结构——核心发现，uiux §6.2.1 细化）：
- 界面侧绝对字阶 = 字号十档（:182-190，micro 11 → 2xl 22）——chrome 消费面（topbar/侧栏/列表/状态栏/palette/modal-title 等），屏幕距离固定，绝对档保跨环境一致；
- 阅读侧相对字阶 = --reader-font-size 三档链（:205-207 = 14/15/16px，用户字号设置联动，data-font-size 接线 App.tsx:239-245 + 档位块 :366-372 仅 var 引用）× markdown-body em 相对族（:1315-1345）；
- 衔接面登记：viewer-title（2xl 22px / 650 / -0.015em / 1.35，:1239-1248，界面侧顶档消费）↔ 正文 h1（1.65em × 三档 = 23.1/24.75/26.4px，:1327-1329）；
- 分工原则登记：界面 chrome = 绝对档，阅读正文 = 相对制——双体系并存 = 品类惯例（思源/Notion 页标题 + 正文标题双顶同族），**不是缺陷面**；台账先把分工写清，再谈衔接问题（uiux §6.2.1 判断理由承接）。

**层级倒挂发现登记卡**（默认零改动 + 候选面）：
- 发现：正文 h1 三档 23.1/24.75/26.4px 全部 ≥ viewer-title 22px——文档标题小于正文主标题；
- 场景判断：①正文以 h1 作标题重复（常见笔记形态）= 视觉冗余但层级不断；②正文 h1 为章节标题 = 次级标题大于文档标题 = 层级混乱（uiux §6.2.2 两场景在册）；
- 候选 B1 登记卡（两级案二级面）：h1 1.65em → 1.45em（三档 20.3/21.75/23.2px——默认档 15px 档落于 viewer-title 22px 之下；大档 16px 差距由 4.4px 收敛至 1.2px 残余登记）；em 值调整有在档先例（:1348「em 值不触静态检查字面量断言」+ P1 微调 OQ3 授权面 :1303-1304）；
- 触发条件：rig 六组合走查（§2.6）层级违和实证 → B1 施工按 rig 三步标定（测先改后）+ 行高四常量联动预检（constants.ts:274-280 邻接——h1 字号变化不直接触行高常量，但预检义务在册防联动）；无实证则台账在册即可（默认零几何）。
- 候选 B2（归 C 类不做）：viewer-title 字档调整——触 2xl token 消费面 + 双顶体系语义重裁 = 品类惯例面，登记不做。

### 2.3 逐项节奏台账要点登记（施工对账速查——全量值当日实读）

块级节奏梯度（台账间距节奏列的判读基线——Gestalt 邻近同族 [I-2]）：**标题 1.6/0.6 → 引用/代码/表格 1.0 → 段落 0.8 → 列表 0.7 → hr 2.0**；列表 0.7 < 段落 0.8 = 组内紧原则。逐族要点（施工照录，零临场）：
- 标题族：共享 650 / -0.01em / 1.4 / margin 1.6em 0 0.6em（:1321-1324）；h1 1.65em / h2 1.35em + padding-bottom 0.3em + 发丝 border-bottom :1333-1334 / h3 1.15em / h4-6 1em；首子元素 margin-top 0（:1311-1313）。
- 代码族：pre（code-bg / 发丝 / padding 14px 16px = --space-2xl/--space-3xl / margin 1em / radius 10 / font body 13 / lh 1.65 / overflow-x auto）；inline code（bg-alt / code-fg / padding 2px 6px = --space-3xs/--space-sm / radius 6 / mono / 0.875em）；pre code（零底色 / code-fg-strong / padding 0 / font-size inherit）。
- 引用族：blockquote（margin 1em / padding 10px 16px = --space-lg/--space-3xl / border-left 3px accent / radius 0 sm sm 0 / quote-bg / text-dim / 首尾子元素零边距）。**侧条纹辨析登记**：3px accent 左边框 = 引用语义惯例族（Markdown 渲染品类规范，GitHub/Notion/思源同族），与角色文件绝对禁令「装饰性侧条纹边框（卡片/列表项彩色强调）」判然两面——语义非装饰，零改动登记，防误触禁令（uiux §6.2.3 在册）。
- 表格族：table（collapse / margin 1em / body-lg 13.5 / max-width 100%）；th/td（发丝 / padding 7px 12px——7px 豁免 :1508）；th（bg-alt / 600）。
- 媒体族：img（radius 10 / shadow-xs 唯一消费）；video（radius 10 / shadow-sm）；img-fallback（虚线边框 border-strong / bg-alt / text-dim / padding --space-xl --space-3xl / margin --space-md 0 / radius-sm / body 13）。
- 链接族：a（accent-strong / 发丝下划线 accent-strong-border / hover 加深 accent-strong）= 文本态深档色阶纪律（:28-29 头注）消费面。
- viewer 族：viewer padding 28px 40px 64px（**:1135** 豁免注释在册——spec 漂移先例 :1134→:1135 当日复核确认）+ 阅读列 max-width 840px（--layout-reader-width :225，:1146 消费，舒适行宽判读）+ viewer-title/viewer-meta（margin --space-xl 0 --space-4xl / padding-bottom --space-3xl / 发丝）/sync-path/time/link/favicon 逐项照录。
- 密度交叉面：三档密度（compact/standard/loose，data-density :1048-1059 覆盖块）作用于**列表行**（.item-list 族）非阅读区——阅读区排印台账与密度块零交叠，台账审计面登记「密度 × 字号三档交叉」时阅读区侧 = 密度零触声明（spec §10 边界值面「U03 三档密度×字号三档交叉」的交叉判定依据）。

### 2.4 精修候选三类判据（A1/B1/C1-C4 族）

| 类 | 候选 | 内容与判据 | 施工条件 |
|---|---|---|---|
| A 零几何 | A1 | strong/em 显式 650 统一登记——现状 UA bold 默认零显式规则；Windows Segoe UI 650→700 近邻映射 = 本机零渲染漂移；防御面 = 字体栈变更一致性（--font-body :201 栈变更时强调面不漂） | rig 双底对照后可落；**边际价值诚实登记：低，默认零落码**（uiux §6.2.4 在册） |
| B 几何 | B1 | h1 1.65em→1.45em 倒挂收敛（§2.2 登记卡） | rig 层级违和实证驱动 + rig 三步标定（测先改后）+ 四常量联动预检；**几何参数触 = 停该面 + 登记 + 上报 [H-1]**——精修过程中发现任何几何参数（em/margin/padding/字号/行高）触面即停，零未授权施工 |
| C 不做 | C1-C4 | C1 viewer-title 字档改动（触 2xl 消费面 + 双顶语义重裁）/ C2 h1-h6 margin 1.6em 0.6em 节奏重排 / C3 正文 line-height 1.8（P1 授权在册 :1303-1304，CJK 长文阅读溢价档 > 基线 1.5-1.7 = 有意选择）/ C4 reader 三档常量（±20% 标定资产零触红线） | 登记不做；翻案须显式授权（spec §3 不做清单第 9 行「B1 层级倒挂几何精修预支」同纪律） |

优先级判据（施工顺序纪律）：**状态色/阴影/透明度优先**（A 类零几何面）> 几何面（B 类 rig 实证驱动，无实证零施工）> 不做面（C 类仅登记）。默认姿态 = 台账注释族全量落码 + A/B/C 三类全登记零施工——iter-2 施工面本体 = 注释 append，精修候选面除 rig 实证触发外零落码。

### 2.5 零改动设计边界（reader 三档 + 行高四值 + 密度纪律）

- **reader 三档常数零改动**：14/15/16（--reader-font-size-compact/-默认/-large :206-207；默认档 = --font-size-lg 15px 精确等值 :203-205 头注在册）——±20% rig 标定资产，U03 全程零触（spec §9.2 U03② 验收面）。
- **行高四值零改动**：64/108/116/26（constants.ts:274-276/:280）——列表行几何面标定资产；U03 阅读区排印族零触列表行几何（密度块/ItemList 零触碰），四常量联动义务仅 B1 施工时预检（§2.4）。
- **密度 ≠ 字号头注纪律**（当日实读重锚）：密度三档覆盖块 :1044-1059——头注 :1046 逐字「字号不变（密度 ≠ 字号，阅读字号仅阅读区 0.9.0 边界延续）」；密度只动间距族结构 token（compact/loose padding 覆盖 :1048-1059）。**漂移披露**：任务书引「:978-981 在册」为 et22 期旧锚（et22 记密度块 :978-993——architecture §1.4 漂移标注在册），当日实读 = :1044-1060 块 / :1046 登记行，本文以当日实读为准（§5 披露表录）。
- **ViewerEditor 只读审计边界**：阅读区 DOM 结构审计零 TSX 触（样式全在 global.css——spec §7 视图注册表口径）；审计发现面（如结构与台账不符）登记上报不施工。
- **暗色边界**：本轮排期件暗色零改动口径（暗色覆盖分区 :259-360 零触发登记）——排印台账双底走查 = 只读对照面，暗侧 token 覆盖自动随零施工。

### 2.6 iter-2 走查口径（明暗双底 + rig 同参数对照面 + 体感锚）

- **明暗双底走查**：阅读区三档字号 × 明暗双底 = **6 组合截图对照**（长文样本 = 种子库真实笔记，覆盖标题/列表/代码/引用/表格全族——uiux §6.4 专项①口径）。
- **rig 同参数对照面登记**：①6 组合截图施工前后对照——默认零几何改动 = 零漂移声明载体（台账注释 append 不参与渲染，理论上像素级等值；注释施工若意外触几何 = DEF-1 族事故面，batch6:208 注释平衡钉 + rig 对照双保险）；②台账覆盖率 100% 核验或逐格豁免标注（行集 × 八列全格对账）；③精修候选面 = 零触声明（默认）或 rig 三步标定证据（B1 触发时）；④施工面核验 = iter-2 独占分区 append-only（token 分区 :12-250 零插入）+ DEF-1 注释平衡（it10 :208 守护钉——注释文本禁相邻 `*/` 序列，通配词空格分隔 :243-244 先例写法）。
- **体感锚描述**：U03 =「层次一眼分明」密排不挤、疏排不松（spec §9.2 U03 体感锚逐字 + content-platform [I-1] 行业基线：留白充足/阅读舒适/视觉层次分明 + 信息密度与阅读舒适平衡）——台账节奏梯度（§2.3 块级梯度行）即该体感的工程判据面：标题距 > 引用/代码/表格距 > 段落距 > 列表距，组内紧组间松可判读。

---

## §3 iter-3 v0.29.0 —— 动效规则表定稿与入场统一（U04）

承载面：global.css iter-3 独占追加分区（规则表注释族 + 审计台账）；modal 族消费面 = 只读审计面（读多改少零结构触）。基线裁定出处：uiux §7.1（OQ5 设计侧答案）——et22 uiux §6.3 草案 = 定稿基线（零改动落码），复核性质 = 调整面登记非重造表。

### 3.1 动效规则表内容基线（四类动效矩阵——列定义 + 定稿内容）

**列定义**（任务面五列）：触发面 / 时长 token / 位移 token / 缓动 / 语义。**登记载体**：五行矩阵表（et22 §6.3 草案结构承接——「入场」拆浮层/内联两行成五行，spec §9.2「四类动效（入场·浮层/入场·内联/退场/hover/按压）」措辞的四类 = 入场（两子面）/退场/hover/按压）；草案「形态」列（keyframes 族）并入位移 token 列登记（keyframes 族与位移值绑定登记：kb-rise-in = translateY(var(--motion-translate-md)) 等）。

**定稿矩阵**（触发面 = 当日消费面实读对齐；七枚动效 token 全引 :229-238）：

| 类 | 触发面（当日实读消费清单） | 时长 token | 位移 token | 缓动 | 语义 |
|---|---|---|---|---|---|
| 1 入场·浮层 | mask 面：modal-mask :1630 / lightbox-mask :3288；面板面：modal :1643 / outline-panel :2446 / link-panel :2629 / history-panel :2737 / overflow-menu :5491 / related-panel :3827 / ai-panel :4641 / selection-ai :4851 / slash-menu :4591；fast 档次级面：hover-preview-card :2560 / filter-panel :3157 | 面板/mask = --duration-base（:230，0.25s）；次级 fast 档 = --duration-fast（:229，0.15s） | kb-rise-in = translateY(var(--motion-translate-md) 8px)（:471）/ kb-rise-sm-in = translateY(var(--motion-distance-sm) 4px)（:472）/ mask 族 kb-fade-in = 零位移纯 opacity（:470） | --ease-out（:235）——15 枚 kb-* 消费面当日实读全 var(--ease-out)（§5 校正披露） | rise = 有来源感入场（面板从来源方向浮起）；fade = 无方向出现（遮罩/次级） |
| 2 入场·内联 | search-chip :3112 / empty-state-icon :1202 | --duration-fast | kb-fade-in 零位移 | --ease-out | 行内元素纯出现（无来源感——行内元素无「浮起」语义） |
| 3 退场 | 全部面——React 条件渲染即卸载（零动画） | —（零动效面） | — | — | :464-466 头注克制裁定在册（退出即时 + animationend 延迟卸载属复杂度倒挂不做）；偏离「退出快于入场」通识基线 [C] 的理由登记 = CSS-only 零 JS 纪律优先（退场动画需 JS 时序配合，零 JS 纪律胜出） |
| 4 hover/选择 | 过渡族六选择器（button / .list-item / .tag-chip / .search-input / .editor-input / .editor-textarea，:445-450） | --duration-fast（五属性统一 :452） | 过渡五属性 = background-color/color/border-color/box-shadow/transform（:452）——transform 项承载按压/位移通道 | 四属性 --ease-standard（:231）+ transform 项 --ease-out（:451 C18 ③⑥注释在册） | 状态过渡（hover/active/focus 态色变与位移） |
| 5 按压 | .btn:active :475-477 / .list-item:active :480-482 | 随过渡族（transform 项 fast 档） | scale(var(--motion-scale-press) 0.98)（:238） | --ease-out（transform 项） | 即时 tactile 反馈（:474/:479 头注「仅动 transform，克制——不新增大面积阴影过渡」） |

- **分区外结构豁免**（台账登记，不入四类族）：progress-slide 消费 :1774（1.2s ease-in-out infinite）/ sync-pulse 消费 :1943（1.2s ease-in-out infinite，:1943 行内豁免注释「1.2s 为结构性时长」在册）= 功能性进度/状态动画面；定义面 :1777/:1961（architecture §1.4 口径——消费/定义双口径澄清见 §5）。
- **七枚 token 全引对账**（零新增声明的矩阵侧证据）：--duration-fast :229 / --duration-base :230 / --ease-standard :231 / --ease-out :235 / --motion-distance-sm :236 / --motion-translate-md :237 / --motion-scale-press :238——矩阵五行全部取值落此七枚 + 三枚 kb-* keyframes（:470-472）+ 过渡族（:445-453），**零新 token 零新 keyframes**；C18 从简纪律 :232-234 逐字在册「不增 --duration-slow——六项入场全部落既有 fast/base 档（150-250ms 区间），从简」——矩阵 15 枚入场消费面全落 fast/base 两档实证该立场零触。
- **缓动面校正披露**（施工侧注意）：uiux §7.2 类 1 行缓动栏旧述「--ease-standard（位移项 --ease-out）」——当日 15 枚 kb-* 消费面实读**全部** var(--ease-out)（grep 复核 :1202/:1630/:1643/:2446/:2560/:2629/:2737/:3112/:3157/:3288/:3827/:4591/:4641/:4851/:5491），--ease-standard 实际消费面 = 过渡族四属性（:452）——定稿矩阵以消费面实读为准（§5 披露表录）；此为表述校正非现状改动，零行为影响。

### 3.2 新面选型决策树（定稿 ①-⑤——决策树⑤为本轮细化落码面）

- ①浮层开合 → 入场 keyframes 族：rise/fade 语义二选（有来源感 = rise；无方向出现/遮罩 = fade）；位移档二选（面板 8px --motion-translate-md / 次级与行内 4px --motion-distance-sm 或零位移）；时长档二选（主面板 base / 次级 fast）。
- ②常驻面状态 → 过渡族（六选择器面 :445-450 同谱；新常驻面是否入过渡族 = 规则表登记裁定面）。
- ③按压 → scale token（--motion-scale-press；:active 仅动 transform）。
- ④大列表/长面 → 零动效（无 stagger 默认 :466 在册——P2 默认不做；推翻 = 显式登记不建议）。
- ⑤reduced-motion 双通道（定稿细化面）：CSS 动效面 = :455-460 全局归零自动覆盖（唯一媒体查询，transition/animation 双 none !important——零逐组件处理承诺）；**JS 动效面 = 组件侧 matchMedia 检查先例同纪律**（OutlinePanel.tsx:66-67 在册——CSS 媒体查询不覆盖 JS 动效 API 面，scrollIntoView smooth 类须组件侧检查，§3.5 登记形式）；本轮零 JS 动效新增。

### 3.3 不做清单文案（登记面——[H-8] 词汇参照登记不引入）

规则表注释族随附不做清单（措辞定稿）：**spring 物理动效 / FLIP 布局过渡 / scroll-linked 滚动联动 / 退场状态机（animationend + 延迟卸载）/ stagger 交错入场 / 装饰性循环动画**——六项零引入。依据三件：①零新增依赖红线（runtime 9 枚——[H-8] Motion 库「Gestures, springs, layout transitions, scroll-linked effects, timelines」词汇面零承载库，参照登记不引入）；②CSS-only 边界（退场状态机需 JS 时序——:464-466 克制裁定在册；布局属性动画触合成层红线 :463）；③大列表零动效纪律（④决策树）。清单落码形态 = iter-3 分区注释族内「不做清单」小节（登记即终点，零施工面）。

### 3.4 modal 族入场审计台账（12 组件口径 vs 实读枚举——口径差披露处理）

**口径差披露处理**（三口径并列，审计执行面以当日实读为准）：
- 口径一（历史）：PRD「12 组件 modal 族骨架」= et22 期口径（prd §6.5 在册）；
- 口径二（Phase 1 登记）：uiux §4.4「mask 族消费组件实读 = 16 文件」枚举；
- 口径三（**当日实读 = 审计执行面**）：grep modal-mask 当日实读 = **18 组件文件**——16 文件枚举 + 两枚补面：**UnsavedChangesDialog.tsx:99**（C39 未保存更改确认框，modal-mask + modal 家族；mask 面无 onClick close——交互面差异非动效面差异，备注列登记）+ **VideoSaver.tsx:232/:263**（同文件双渲染面：任务态视图 face :232 / 表单态视图 face :263，互斥分支）。测试文件断言面（__tests__/merge-confirm-dialog.test.ts:20 字符串toContain）不计入消费面。
- 处理：审计台账以 18 组件枚举为准（spec §7「审计台账用实读枚举为准」纪律延伸——实读以施工当日为权威）；16→18 口径差如实披露供编排者裁定在册口径更新（advisory 登记）；零结构触碰不变（读多改少）。

**台账格式**（逐组件四栏登记 + 备注栏）：①mask 族消费？（className="modal-mask" 面有无）；②面板族入场消费？（.modal 子元素 kb-rise-in 继承面）；③动画属性落点（fade/rise + 时长档——经全局规则 :1630/:1643 自动继承登记）；④偏差登记？（无偏差 = 「统一」结论）；备注栏（交互面观察/双渲染面说明）。

**现状核验结论**（当日实读预核，施工期复核）：18 组件 mask 面经 .modal-mask 全局规则统一 kb-fade-in fast（:1630）、面板面经 .modal 全局规则统一 kb-rise-in base（:1643）——组件级零个别消费（全局类继承），**入场统一现状已达标**；偏差面 = 零（U06 残余「对话框入场统一」承载结论 = 审计登记达标，续延口径不变——et22 FINAL-REPORT.md:192「与 U07 同批承载更优」口径承接，本轮 U04 承载审计登记面）。

### 3.5 JS 动效面 matchMedia 条款（登记形式——OutlinePanel.tsx:66-67）

- **事实面**（当日实读）：OutlinePanel.tsx:66-67 = 全渲染层唯一 JS 动效面——jumpTo 内 requestAnimationFrame 回调中 window.matchMedia('(prefers-reduced-motion: reduce)').matches 检查 → el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }) 二选一。
- **登记形式**（双面承载，设计侧建议——见 RoleVerdict advisory）：①规范面 = 规则表决策树⑤双通道条款（§3.2——「CSS 动效面 = :455 自动归零；JS 动效面 = 组件侧 matchMedia 检查先例同纪律；本轮零 JS 动效新增；后续任何 scrollIntoView/动画 API 新增面须带组件侧检查」——et22 草案决策树⑤的细化落码）；②事实面 = 审计台账「JS 动效面」登记栏（本轮登记 = OutlinePanel:66-67 先例一例，零新增）。不另立独立文档（台账内承载，防文档碎片化）。
- **承载裁定归属**：spec §9.2 U04④「缺口登记在册（U04 承载或登记——iter-3 派发时编排者终裁）」——设计侧建议 = U04 承载（决策树⑤条款化 + 台账栏登记，零施工成本，与「规则表定稿」主题同构）；终裁权归编排者。

### 3.6 reduced-motion 自动覆盖承诺 + 合成层红线（复核口径）

- **reduced-motion :455 唯一媒体查询**（当日复核）：:455-460 @media (prefers-reduced-motion: reduce) { * { transition: none !important; animation: none !important; } }——全文件唯一媒体查询（零宽度断点现状延续）。承诺复核口径：本轮三迭代零新增 CSS 动效面（规则表轮 = 登记轮零施工）——既有 15+2 消费面全部在 :456-459 通配选择器覆盖语义内，reduced-motion 匹配态全局归零**自动覆盖零逐组件处理**（spec §8 iter-3「:455 零逐组件处理承诺」复核 = 通过面：零新面即零新核验义务，承诺沿册）。JS 动效面走 §3.5 matchMedia 通道（CSS 媒体查询不覆盖 JS API 面——决策树⑤双通道语义）。
- **合成层红线**（当日实读重锚——任务书「:405 族」为 et22 期旧锚，et22 微交互分区 :404；当日实读 = **:462-468 微交互分区头注**，:463 逐字「只动 opacity/transform——合成层动画，零布局属性动画红线」）：本轮规则表零新 keyframes——三枚 kb-*（:470-472）当日复核全只动 opacity/transform；按压两枚（:475-482）仅动 transform；规则表注释族登记面以该红线为「新面准入判据」文案入表（决策树后续新面一律 opacity/transform 准入）。
- **animation both 填充终态 = 自然静态值**（:470-472 复核）：kb-fade-in 终态 opacity 1 / kb-rise-in 终态 opacity 1 + translateY(0) / kb-rise-sm-in 同构——终态全部 = 元素自然态零残留；15 枚消费面全带 both 填充（当日 grep 复核）——登记轮零核验义务新增，承诺沿册。

### 3.7 iter-3 走查口径（明暗双底 + rig 同参数对照面 + 体感锚）

- **明暗双底走查**：动效面双底 = **时序对照**（入场动画逐帧截取/录屏，双底同参——动效观感只动 transform/opacity，:467-468 头注「深色模式：动效 token 属结构族（暗色覆盖分区不动），观感自然一致」复核面）；reduced-motion 态补走查（系统「显示动画」关闭 → CSS 面零动效声明核验 + JS 面 matchMedia auto 路径核验——大纲跳转 behavior auto 实证，§3.5 条款的实证面）。
- **rig 同参数对照面登记**：①开合/悬停/按压节奏对照截图（矩阵五类各取代表面：modal 入场 / 面板入场 / chip 淡入 / hover 过渡 / 按压 scale——施工前后同参）；②审计台账 18 组件逐格四栏登记核验（覆盖率 100% 或逐格豁免）；③规则表零 hex 字面量核验（token 变量名记法纪律——注释族全文扫描）；④施工面核验 = iter-3 独占分区 append-only + DEF-1 注释平衡（it10 :208；--duration-*/--motion-* 类通配词空格分隔写法 :243-244 先例——DEF-1 高危触面纪律）。
- **体感锚描述**：U04 =「有脾气但不出格」——开合/悬停/按压反馈节奏一致（Things 3 purposeful [H-6]「Each animation is purposeful.」——每条动效回答「传达什么状态变化」：入场 = 来源感、hover = 状态过渡、按压 = tactile 即时反馈；不出格 = 不做清单六项零引入 + C18 从简 + 150-250ms 区间收敛）。

---

## §4 三迭代公共纪律（施工侧通用——派发注入面）

1. **append-only 链**：三迭代全串行（任务书硬约束）；global.css 单写者制（ADR-23-02）——每迭代独占自己主题分区，EOF 追加起点 = :5611 后（et22 iter-5 分区尾边界当日复核在位）；分区头注登记归属（先例格式承 et22 五迭代追加分区）；token 分区 :12-250 + 暗色覆盖 :259-360 + 边界标记 :11/:361 全程零插入零改动（tokens.test:145-148 边界守护件）；既有分区 :11-5611 零改动为默认姿态——新规则靠 CSS 级联后写优先。
2. **DEF-1 注释平衡**（batch6-contract-guards.test.ts:199-208 it10，断言 :208 openCount===closeCount）：iter-2/iter-3 注释族施工为高危触面——注释文本严禁相邻 `*/` 序列（通配记法空格分隔「--motion-* / --layout-*」:243-244 先例写法）；每迭代 append 后必过此钉；DEF-1 先例事故面在册（:243 注释序列提前闭合吞 --icon-size-sm 声明 → 16 枚 sm 图标 0×0——architecture §6.1 注入面）。
3. **守护零弱化**：测试基线 135 文件/2317 例只增不减（每迭代全量复跑）；受保护计数零漂移（tokens 13 / shortcuts 131 / palette 45 / overlayOpen 22 / icon-governance 20 / IPC 93 / 注释平衡钉等 17 族）；反作弊五禁沿册。
4. **热区串行**：OutlinePanel/HistoryPanel/StatusBar/SearchBar/TagBatchDialog = iter-1 独占；ViewerEditor = iter-2 只读；modal 族 = iter-3 消费面审计；ItemList（冷却第二轮）/store.ts（受保护）/MarkdownEditor/CommandPalette/TabBar/tokens.test 全程零触碰（spec §7 零触碰清单）。
5. **rig 公共纪律**（三迭代通用，uiux §5.4 承接）：隔离 userData + 种子库 + 960/1280 双宽 + 明暗双底 + system 态 + OBS-1 搭车复测（palette 取消置顶点击路径落达布尔——每迭代一次）+ 真实库 E:\tool\zsk 及 data 联接零触达（双根 mtime-in-window 扫描终审）+ PID 定向树杀（禁 /IM）。
6. **词族纪律**：title/aria-label 逐字 verbatim 零改动（U01/U02 只动语义载体不动文案）；badge-enc/badge-lock 独立类名先例纪律（派生选择器命名不碰撞守护钉正则——§1.2 承载面④已用）；密度 ≠ 字号（:1046）；文案简体中文行动引导禁模板味（本轮零新增文案面——U01 承载面零空态新增，prd §12 在册）。

## §5 漂移重锚披露表（任务书/历史文档旧锚 vs 当日实读——以当日实读为权威）

| # | 旧锚（出处） | 当日实读（权威） | 性质与处置 |
|---|---|---|---|
| 1 | 任务书「密度≠字号头注纪律 :978-981 在册」 | 密度三档覆盖块 :1044-1059 / 头注 :1044-1047 / 「密度 ≠ 字号」登记行 :1046 | et22 期旧锚（et22 记 :978-993——architecture §1.4 漂移标注在册）；本文 §2.5 以当日实读引用，就地披露 |
| 2 | 任务书「合成层红线 :405 族」 | 微交互分区头注 :462-468 / 红线条句 :463「只动 opacity/transform」 | et22 期旧锚（et22 微交互分区 :404——architecture §1.4 分区清单漂移在册）；本文 §3.6 以当日实读引用 |
| 3 | uiux §4.4「mask 族消费组件 = 16 文件」 | 当日 grep 实读 = **18 组件文件**（+UnsavedChangesDialog.tsx:99 / +VideoSaver.tsx:232,:263 两面；测试断言面 merge-confirm-dialog.test.ts:20 不计） | 枚举补面发现——审计台账以 18 组件枚举为准，口径差披露供编排者裁定（§3.4；RoleVerdict advisory） |
| 4 | uiux §7.2 类 1 缓动栏「--ease-standard（位移项 --ease-out）」 | 15 枚 kb-* 消费面当日 grep 全 var(--ease-out)；--ease-standard 消费面 = 过渡族四属性（:452） | 表述校正非现状改动——定稿矩阵以消费面实读为准（§3.1 校正披露）；零行为影响 |
| 5 | uiux §4.4「:1774 progress-slide / :1943 sync-pulse」 vs architecture §1.4「:1777/:1961」 | 消费面（animation 行）= :1774/:1943；定义面（@keyframes 行）= :1777/:1961——当日 grep 双确认 | 口径澄清非漂移——消费/定义双口径各自正确；本文豁免登记用消费面口径（台账登记面 = 消费面） |
| 6 | spec/prd「viewer padding :1134」（PRD §7 OBS-13 / architecture §6.6） | :1135（padding 28px 40px 64px 行，豁免注释同行在册） | 一行偏移（spec §7 漂移先例在册）——当日复核确认 :1135；本文 §2.3 以 :1135 引用 |
| 7 | 任务书「focus ring :440-443 / :455 / :232-234 / :2488 / icon-paths-core.ts:117 / OutlinePanel:66-67 / batch6:208」 | :439-443 / :455-460 / :232-234 / :2488 / :117 / :66-67 / :208——全部当日复核无漂移 | 复核通过（零披露需要，列此行防遗漏审计） |

## §6 P0 三禁自检与范围核验

- **P0-1 禁 emoji 功能图标**：本文图标面 = Icon 名引用（x / caret-right / chevron-down）零 emoji；U+00D7/U+25BE/U+2023 以码点记法书写为审计对象非视觉元素；正则扫描口径（1F300-1F9FF / 2600-26FF / 2700-27BF）零命中——通过。
- **P0-2 禁紫粉渐变**：三迭代零渐变提案面；accent 单色族纪律承接（token 分区 :29-45 teal 族组装型 --brand-gradient 零触碰）——通过。
- **P0-3 禁 AI 模板味**：本文零新增空态文案（U01 承载面零空态新增）；措辞 = 工程登记语族；无堆饰修饰语；无 Lorem ipsum/Welcome to 类占位——通过。
- **范围核验**（spec §8 门禁）：本文全部细化条目落于 spec §7 视图注册表 + §8 token 消费面映射 + §9.2 EARS 范围内；零新 token / 零新依赖 / 零新图标名 / 零新 palette 动作 / 零新 overlayOpen 槽 / 零源码改动 / 零源码仓写入（产物只写 deliverables）——通过。
- **硬纪律自验**：分区外零 hex 字面量（本文色值全以 token 变量名指称）/ DEF-1 注释平衡纪律已注入 §1.6/§2.6/§3.7 施工口径 / title 词族 verbatim 已注入 §1.7 / 密度≠字号已重锚 §2.5 / badge-enc 独立类名先例已注入 §4.6——通过。

## §7 RoleVerdict

```yaml
role: 颜好看（UI/UX 设计师）
verdict: pass
blocking: []
advisory:
  - id: design-advisory-1
    item: mask 族审计口径差——uiux §4.4 在册 16 文件 vs 当日实读 18 组件文件（+UnsavedChangesDialog.tsx:99 / +VideoSaver.tsx:232,:263）
    suggestion: 审计台账以当日 18 组件枚举为准（spec「实读枚举为准」纪律延伸）；请编排者裁定在册口径（PRD 12 组件/uiux 16 文件）是否同步更新——设计侧建议台账头注三口径并列披露（§3.4 格式已备）
  - id: design-advisory-2
    item: iter-3 JS 动效面条款承载方式（OutlinePanel.tsx:66-67 matchMedia 条款）
    suggestion: 设计侧建议 = 双面承载（规则表决策树⑤条款化 = 规范面 + 审计台账「JS 动效面」登记栏 = 事实面），不另立独立文档；U04 承载 vs 登记归编排者终裁（spec §9.2 U04④ 在册）——零施工成本两面皆可达
  - id: design-advisory-3
    item: :2488 注释词族漂移就地同步（advisory-1 可选面延续）
    suggestion: 设计侧确认同步安全（零级联零行为变化）并建议授权执行（C110 双侧盘点纪律延伸）；默认零触登记不变，授权权归派发方（§1.6）
  - id: design-advisory-4
    item: bulk-chip-remove 行盒基线漂移风险（inline→inline-flex 转换面，§1.5 站点③）
    suggestion: vertical-align:middle 候选已登记——rig 对照后落码；若对照零漂移则候选作废零施工（默认零施工姿态）
evidence:
  - artifact_ref: deliverables/expert-team-23/design/DESIGN.md（本文——§1 iter-1 施工细则 / §2 iter-2 台账结构 / §3 iter-3 规则表基线 / §4 公共纪律 / §5 漂移披露表）+ deliverables/expert-team-23/design/design-tokens.md（token 消费面映射声明）
  - source_anchors: OutlinePanel.tsx:58-69,83-101 / HistoryPanel.tsx:111,141-149 / StatusBar.tsx:57-72,96-107 / SearchBar.tsx:4,228-238,244-253,271-281,309-318 / TagBatchDialog.tsx:133-141 / Icon.tsx:4-6,41-45,57-60 / icon-paths-core.ts:117 / VideoSaver.tsx:232,263 / UnsavedChangesDialog.tsx:99
  - css_anchors: global.css（5611 行当日版）:11,361,439-443,445-453,455-460,462-483,127-131,182-190,205-207,209-219,222-238,243-249,590-609,1044-1060,1114-1123,1132-1138,1239-1248,1302-1391,1454-1524,1619-1655,1774,1777,1835-1868,1943,1961,2250-2269,2432-2509,2722-2792,3013-3032,3101-3127,5074-5076,5611
  - guard_verification: batch6:199-208 it10 / video-task-indicator.test.ts:48-49,111-118 / batch5 it10:171-186 / it11:211-230 / history-panel.test（未锁行 div）/ icon-governance 20 例 / tokens.test 13 例——当日实读或 uiux 在册复核
  - cognee_retrieval: 主题检索 1 轮（recall project-LocalKnowledgeBase top5）+ 避坑专项 3 轮（CHUNKS_LEXICAL：键盘可达/focus ring 踩坑、行号漂移重锚、expert-team-23 前轮裁定）——命中在册经验：行号漂移重锚纪律（:1134→:1135/:2488 注释漂移先例）、rig 键盘三元组假阴性坑（agent-memory）、大载荷分块写盘坑（et21 设计契约轮）、et23 uiux/OQ 裁定原文
```

> 设计侧闭合声明：三迭代施工级细化全量落盘（本文 §1-§3）；token 消费面映射声明另件落盘 design/design-tokens.md；OQ2/OQ4/OQ5 设计侧裁定（uiux Phase 1）施工级落实无翻案；advisory 四项供编排者裁定。Phase 3 开发以本文 + design-tokens.md + spec.md 为施工依据。