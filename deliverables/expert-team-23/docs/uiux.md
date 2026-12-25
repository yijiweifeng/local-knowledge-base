# expert-team-23 · UI/UX 设计方案书（uiux.md）

> 日期：2026-12-25 ｜ 作者：颜好看（UI/UX 设计师）｜ 状态：设计侧答案回传（供编排者终裁）
> 范围：iter-1 v0.27.0（U01+U02 交互面工艺收敛）/ iter-2 v0.28.0（U03 阅读区排印层级精细化）/ iter-3 v0.29.0（U04 动效规则表定稿与入场统一）+ OBS-8~13 设计解法 + OQ 设计侧裁定面
> 符号纪律：色值/尺寸一律以 token 变量名指称，零 hex 字面量（承 et22 uiux §9.4 纪律）；提及交互字形面一律 U+00D7 码点记法（源码标签/注释原文引述与 22×22px 类数学乘号从其原文）；▾/‣ 字符以 U+25BE/U+2023 码点记法书写（CSS content 原文引述例外）；核验标记用文字「通过」不用符号记号。
> 行号纪律：本文全部行号 = 2026-12-25 当日实读重锚（global.css 5611 行版 wc -l 核验）；历史文档行号仅参照，与当日实读有差者以本文为准并就地披露（示例：viewer padding 一行偏移，见 §6.2.3）。
> 作业纪律：本文产出全程只读实读源码/测试，零源码改动、零 git 提交、零长驻服务；产物只写 deliverables/expert-team-23/ 目录。

---

## §0 结论速览

1. **OQ2 设计侧裁定 = 「双层面分工」统一形态**：鼠标面（既有 onClick 逐字保留，零退化）+ 键盘面（role="button" + tabIndex={0} + onKeyDown，Enter/Space 激活），键盘面按各文件嵌套事实逐面落位（四处承载面注册表，§5.1）。结构重排与 roving tabindex 两案否决，理由在册。守护三锁面（batch5 it10 右组顺序钉 / video-task-indicator 逐字钉 / history-panel diff 断言）碰撞核验全部通过。
2. **OQ1 组合面设计确认**：U02 三站点 U+00D7 → Icon x sm 迁移 + 样式族复核 append 案（§5.2）。光学权重分析：search-clear 面等值、chip 两面微增（移除 affordance 增强判读，设计意图正向面）。Icon x = icon-paths-core.ts:117 既有名，零新图标名。
3. **OQ4 设计侧建议 = 两级案**：台账注释族全量落码（零几何默认，iter-2 施工面 = 注释族 append）+ 精修候选三类登记表（A 零几何 / B 几何 = rig 实证驱动 / C 登记不做）。层级倒挂发现（viewer-title 22px vs 正文 h1 三档 23.1~26.4px）登记为候选面，默认零改动（§6）。
4. **OQ5 设计侧答案 = et22 uiux §6.3 草案为定稿基线（零改动落码）+ 四项复核调整登记**：JS 动效面条款（实质发现）/ U06 残余审计面（modal-mask 消费实读 16 文件 vs PRD「12 组件」口径差异披露）/ 按压面一致性候选 / 约束核验六项全过（§7）。
5. **全程五零核验**：零新 token、零新 keyframes、零新图标名、零新依赖、零新 palette 动作（45 恒定）与 overlayOpen 槽（22 恒定）；token 分区 :11-361 零插入；global.css 追加起点 :5611 后，三迭代各独占主题分区（§10 逐条核验）。
6. **OBS-8~13 设计解法全量登记（§8）**：OBS-8→U02 / OBS-9→U01 / OBS-12→U03（施工面）；OBS-10→U05 / OBS-11→U07 / OBS-13→U06（Backlog 登记面，本轮零施工，OQ6 双通道触发在册）。

---

## §1 寄存器与延续性

- **产品寄存器**（design-commands §1）：工具型桌面应用，标杆 = 赢得熟悉感；克制配色 / 单字族 / 功能性动效 150-250ms / 全状态组件。本轮三迭代全部在该寄存器内做工艺深化，不换寄存器。
- **三轴刻度延续**（et22 uiux §1 在册，零调高）：DESIGN_VARIANCE=3 / MOTION_INTENSITY=2 / VISUAL_DENSITY=6。判断：本轮为交互可达性补齐、字形纪律、排印台账、动效规则定稿，均无三轴调整理由；若 rig 走查产生违和实证，按 OQ6 双通道另行登记。
- **纸白 + teal 主色体系**：--accent teal 族（token 分区 :11-361 内）；tokens.test 等值红线 13 例守护在册。默认零新 token；增补 = 登记制 + spec §8 显式授权（本轮全程未触发，--font-body :201 为在册唯一授权先例，零复用）。
- **global.css 单写者 append-only 链**（ADR-22-02 / ADR-23-02）：token 分区 :11-361 冻结（:11 / :361 边界标记）；EOF 追加起点 :5611 后；新规则靠 CSS 级联后写优先。分区切分细则 = 架构师线 OPEN 面（OPEN-DECISIONS §三 :31，iter-1 派发前闭合）；设计侧归属建议：iter-1 分区（U01+U02）/ iter-2 分区（U03）/ iter-3 分区（U04）各独占一段，顺序即迭代顺序。
- **DEF-1 注释平衡守护**（batch6 it10 :208）：/* 与 */ 计数相等；注释文本禁 `*/` 相邻序列（--motion-* / --layout-* 类通配词用空格分隔写法，:243-244 在册先例）。iter-2/iter-3 注释族 append 施工时强制注入该纪律（§6.4 / §7.4）。
- **P0 三禁**（角色绝对规则）：禁 emoji 作功能图标；禁紫粉渐变主视觉；禁 AI 模板味代码/文案。本文与三迭代方案全部自检通过（§10）。

---

## §2 对标方法与证据档位

设计线本轮零独立爬取（诚实登记）。证据面四源：

| 档位 | 来源 | 说明 |
|---|---|---|
| [A] | 当日源码实读 | global.css 5611 行 / 五组件 TSX / 守护测试 / Icon 契约，全部 file:line 当日重锚（§4） |
| [B] | PM 线调研在册 | prd.md §3 当日调研（star 快照 + 官网抓取两件证据已落盘 docs/research/）；负向结果承接 PRD §3.3 披露，设计线不重复 |
| [C] | 行业知识库通识基线 | content-platform [I-1]（留白充足/阅读舒适/视觉层次分明 + 信息密度与阅读舒适平衡）、token-standard 排印精规 [I-2]、动效纪律通识（功能性动效 150-250ms、退出快于入场、大列表零动效） |
| [D] | et22 在册承接 | et22 uiux.md §6.3 动效规则表草案（U04 定稿基线）/ §3.8 图标契约佐证 / FINAL-REPORT.md:192（U06 残余口径） |

对标方法：品类标杆只取「工艺参照面」（该品类公认做对了什么），不取视觉风格搬运；每一参照落到本项目可核验的 token/规则/结构面，禁止「像某产品」式空泛判词。

---

## §3 对标工艺参照（分迭代）

### 3.1 iter-1（键盘可达 + 字形纪律）
- **WAI-ARIA APG button 模式等价面** [C]：role="button" + Enter/Space 激活 = 原生 button 语义等价（读屏播报「按钮」+ 按键行为一致）；可聚焦非原生元素必须以 role + tabIndex + 按键处理三件套补齐，缺一即伪按钮。
- **桌面工具惯例** [B/D]：VS Code / Zettlr 系树视图与列表行的键盘可达 = Tab 顺序遍历 + Enter 激活；方向键流转属列表焦点管理增强面（本轮登记不做，触发条件在册，§5.1）。
- **字形纪律同族先例**（本项目在册）：SearchBar.tsx:271-281 span.search-recent-x（span 形态避免嵌套 button + Icon x sm）；batch5 it11 :211-230 TabBar 关闭钮（双按钮兄弟结构，「嵌套 button 零合法面」逐字钉）。U02/U01 均为该纪律的延续面，非新立法。

### 3.2 iter-2（阅读区排印层级）
- **思源实时排版** [B]：品类承诺「所见即所排」+ 标题字阶梯度——台账 = 该承诺的工程载体（排印事实全量登记，精修有据可依）。
- **AFFiNE「attention to detail」/ Anytype「Compose beautifully」** [B/D]（et22 [D-3] 承接）：细节工艺以登记与实测为凭，不以感觉为凭。
- **content-platform [I-1]** [C]：留白充足、阅读舒适、视觉层次分明；信息密度与阅读舒适平衡——台账节奏梯度的判据面。
- **token-standard [I-2]** [C]：标题行高基线 1.1-1.3 vs 现状 1.4 = CJK 放宽档，偏差理由登记而非硬改（§6.2.3）。

### 3.3 iter-3（动效规则定稿）
- **et22 uiux §6.3 草案** [D]：五类表 + 决策树①-⑤ + 硬纪律 + 不做清单 = 定稿基线（本轮复核性质 = 调整面登记，非重造表）。
- **动效纪律通识** [C]：功能性动效 150-250ms；退出快于入场；大列表/长面零动效；reduced-motion 无障碍基线（WCAG 2.3.3 交互触发面）。
- **本项目在册资产** [A]：动效 token 七枚（:229-238）+ kb-* 三 keyframes（:470-472，只动 opacity/transform）+ 过渡族五属性（:445-453）+ reduced-motion 全局归零（:455-460 唯一媒体查询）+ C18「不增 --duration-slow」从简立场（:232-234）。

---

## §4 现状设计面审计（2026-12-25 当日实读）

### 4.1 五组件结构实读（U01/U02 承载面，全部只读）
- **OutlinePanel.tsx**（107 行）：:83-88 div.outline-item onClick={jumpTo}（整行鼠标面）；:89 span.outline-item-text（标题文本，空标题回退「（空标题）」）；:90-101 button.outline-collapse-btn（stopPropagation + toggleCollapse；:97-100 Icon caret-right/chevron-down sm，C110 批 2 治理站点注释在册「原 U+2023/U+25BE 字符形退役」）——div 内嵌 button 结构，button-in-button 无效 HTML 面在册（PRD §6.1 同源）。:58-69 jumpTo，其中 :66-67 window.matchMedia('(prefers-reduced-motion: reduce)') → scrollIntoView behavior auto/smooth = **JS 动效面组件侧 matchMedia 检查先例**（§7.1 复核①引证）。
- **HistoryPanel.tsx**（200 行）：:141-149 div.history-item onClick={selectEntry}，子元素全非交互（span.time / badge / bytes）；:111 window.confirm（删除确认文案面）；:129 / :155-165 btn-sm 钮（diff 视图与还原钮，守护钉面）。
- **StatusBar.tsx**（114 行）：:57-72 span.status-item.status-video-task（title + onClick={() => store.set({ videoSaverOpen: true })}，内嵌 button.btn.btn-sm 取消钮带 stopPropagation）；:101-104 自证注释「span 可点击面键盘不可达……构造侧 button 语义可承载——两面合法设计侧登记」；:105-107 span.status-link（title「查看键盘快捷键（? 键）」，onClick={() => store.set({ shortcutHelpOpen: true })}）。
- **SearchBar.tsx**（328 行）：:4 头注提及「× 单独移除」（注释词族同步面）；:228-238 输入框 Esc 组件级处理（快捷键注册表外先例）；:244-253 button.search-clear（:252 U+00D7，title="清除搜索"）；:271-281 span.search-recent-x role="button"（注释「span 形态避免嵌套 button（无效 HTML）」，内含 Icon x sm）= 字形族与键盘承载双参照先例；:309-315 button.search-chip-x（:314 U+00D7，title=`移除条件：${chip.label}`）；:318 button.search-chip-clear = 文字动作钮面（font micro 11，hover 下划线，非字形面，U02 零触）。
- **TagBatchDialog.tsx**（168 行）：:133-141 span.tag-chip（文本）+ button.bulk-chip-remove（aria-label=`移除标签 ${tag}`，:140 U+00D7）。

### 4.2 global.css 关键块实读（5611 行版，当日行号）
- **:440-443** :focus-visible 全局规则：outline 2px solid var(--accent) + outline-offset 2px（新可聚焦面自动覆盖，零新 CSS）。
- **:445-453** 过渡族五属性，选择器六族 = button / .list-item / .tag-chip / .search-input / .editor-input / .editor-textarea（.outline-item / .history-item / .search-recent-item 不在族内 = hover 瞬变，§7.1 复核③候选面）。
- **:455-460** reduced-motion 全局归零（transition/animation 双 none !important，全文件唯一媒体查询）。
- **:462-483** 微交互分区：头注 :464-466（退出即时裁定 + 无 stagger 默认）；三 keyframes :470-472（kb-fade-in / kb-rise-in 8px / kb-rise-sm-in 4px，只动 opacity/transform）；按压两枚 :475-482（.btn:active / .list-item:active scale(var(--motion-scale-press))）。
- **:127-131** 阴影五枚 + --ring（:131，accent-soft 3px box-shadow 环 = 输入三件族专用，消费面 :568 search-input focus 族）。
- **:133-153** elevation 五档规则表注释族（et22 iter-2 终稿）；**:155-179** 对比度修正登记（D6 btn-primary→accent-strong / D7 text-faint→text-dim b2 终稿）；**:28-29** 文本态深档色阶头注（链接面）。
- **:182-190** 字号十档（micro 11 / caption 12 / caption-lg 12.5 / body 13 / body-lg 13.5 / base 14 / lg 15 / xl 16 / 2xl 22）；**:201** --font-body；**:205-207** --reader-font-size 三档链（14/15/16px，rig ±20% 标定资产）；**:209** 豁免头注；**:210-219** 间距十档（2/3/4/6/8/10/12/14/16/24）；**:222-226** --layout-* 五枚（sidebar 200 / list 340 / topbar 52 / reader 840 / modal 480）。
- **:229-238** 动效 token 七枚（--duration-fast/base :229-230、--ease-standard :231、C18 从简注释 :232-234、--ease-out :235、--motion-distance-sm / --motion-translate-md / --motion-scale-press :236-238）；**:243-244** 通配词空格分隔写法先例（DEF-1 纪律参照）。
- **:247-249** 图标尺寸三档（--icon-size-sm 16 / md 20 / lg 24）。
- 字形三站点样式块：**.search-clear :590-609**（absolute right 6px，22×22px，font-size lg 15px，line-height 1，color text-faint，hover bg-hover+text）；**.bulk-chip-remove :2257-2269**（font-size caption 12px，color text-faint，padding 0 0 0 4px，hover danger）；**.search-chip-x :3115-3127**（font body 13px，accent-strong，hover accent-deep，padding 0）。
- 排印族：**.viewer :1131-1137**（padding 28px 40px 64px 在 :1135，豁免注释在册）；**.viewer-title :1239-1248**（2xl 22px / 650 / -0.015em / 1.35）；**.viewer-meta :1261-1269**；**.markdown-body :1302-1391**（本体 reader 链 + line-height 1.8，:1304 P1 微调头注在册；h1-h6 共享 650/-0.01em/1.4/margin 1.6em 0 0.6em，h1 1.65em、h2 1.35em+padding-bottom 0.3em+发丝、h3 1.15em、h4-6 1em；p 0.8em（:1348「em 值不触静态检查字面量断言」先例注释）；ul/ol 0.7em+padding-left 1.5em；li 0.25em；hr 2em）。
- **:1454-1524** 代码/引用/表格/链接族：pre（code-bg/发丝/padding 14px 16px/margin 1em/radius 10/font body 13/line-height 1.65）；inline code（bg-alt/code-fg/2px 6px/radius 6/mono/0.875em）；**blockquote :1481-1488**（margin 1em/padding 10px 16px/border-left 3px accent/quote-bg/text-dim/首尾子元素零边距）；table（collapse/margin 1em/body-lg 13.5）+ th/td（发丝/7px 12px 豁免）+ th（bg-alt/600）；a（accent-strong/发丝下划线/hover 加深）。
- **:1619-1657** modal 族（mask :1630 z100/blur 2px/kb-fade-in fast；modal :1643 480px/padding 22px 24px 豁免/radius-lg/shadow-lg/kb-rise-in base）。
- 面板行族：**.outline-panel :2432-2447**（absolute z-45/radius-lg/shadow-lg/kb-rise-sm-in base :2446）；**.outline-item :2459-2503**（flex/gap --space-sm 6px/padding 4px 12px+indent calc/body 13/text-dim；hover bg-hover；active accent-strong+600）；**.outline-item-text :2480**；**.outline-collapse-btn :2489-2499**（text-faint/hover text；**:2488 头注词族漂移发现见 §4.3**）；**.history-panel :2722-2741**（kb-rise-sm-in base :2737）；**.history-item :2763-2792**（flex/gap 4px/padding 4px 12px/caption 12；active accent-softer+accent-strong）。
- 状态栏：**.status-bar :1835-1841**（gap --space-2xl 14px/height 30px）；**.status-item :1848**（flex/align-center/gap 6px/nowrap）；**.status-video-task :1863-1868**（max-width 320/ellipsis/cursor pointer，守护钉 CSS 面）；**.status-link :5074-5076**（仅 cursor pointer）。
- 搜索条 chips：**.search-recent-x :3013-3032**（visibility hidden 占位/padding 0 3px/Icon x sm 容器）；**.search-chip :3101-3113**（inline-flex/align-center/gap 2px/line-height 20px 豁免/micro 11/kb-fade-in :3112）；**.tag-chip :1114-1124**（inline-block/padding 0 8px/line-height 20px/micro 11）。
- 折叠标记装饰面：**:2505-2507** .viewer-body [data-kb-collapsed]::after content ' ‣'（text-faint 淡化标记，装饰字符非交互字形，U02 零触辨析面）。

### 4.3 U+00D7 全 renderer 盘点 + 注释词族漂移发现
- **交互面恰 3 处**：SearchBar.tsx:252（search-clear）/ :314（search-chip-x）/ TagBatchDialog.tsx:140（bulk-chip-remove）——U02 迁移范围完整性确认。
- **非交互辨析面（零触登记）**：MediaPlayer.tsx:233 {s}× 倍速标签（单位文本，:9-10/:61 头注「0.5×–2×」档位语义）；global.css:2505-2507 ' ‣' 装饰标记；diff-row +/- 记号；各处注释词。
- **注释词族漂移发现（当日新发现）**：global.css:2488 头注仍写「▾ 展开态 / ‣ 折叠态字符，零资源原则」，而实现面（OutlinePanel.tsx:97-100）已按 C110 批 2 治理收敛为 Icon caret-right/chevron-down，注释自证「原 U+2023/U+25BE 字符形退役」——CSS 侧注释与实现漂移。处置：默认零触（注释不在实现面，append-only 链中缝修改需显式授权）；候选 = iter-1 施工期注释就地同步（零级联影响零行为变化），登记待派发方裁定（§11 advisory-1）。:2489-2499 块内 font-size caption/line-height 1 为字符形时代残留值，对 Icon 渲染零影响，零触。

### 4.4 动效消费面全量实读（U04 触发面清单基）
- **15 枚 kb-* 消费**：:1202 .empty-state-icon（fade fast）/ :1630 .modal-mask（fade fast）/ :1643 .modal（rise base）/ :2446 .outline-panel（rise-sm base）/ :2560 .hover-preview-card（rise-sm fast）/ :2629 .link-panel（rise-sm base）/ :2737 .history-panel（rise-sm base）/ :3112 .search-chip（fade fast）/ :3157 .filter-panel（rise-sm fast）/ :3288 .lightbox-mask（fade fast）/ :3827 .related-panel（rise-sm base）/ :4591 .slash-menu（rise-sm base）/ :4641 .ai-panel（rise-sm base）/ :4851 .selection-ai（rise-sm base）/ :5491 .overflow-menu（rise-sm base）。
- **2 枚分区外结构豁免**：:1774 progress-slide（1.2s ease-in-out infinite）/ :1943 sync-pulse（1.2s infinite）——功能性进度/状态动画面，不入入场四类族，台账登记。
- **modal-mask 消费组件实读 = 16 文件**：AiReplaceConfirmDialog / ClipDialog / BackupDialog / CommandPalette / ExportDialog / ImportDialog / LinkCollector / MergeConfirmDialog / NoteKeyDialog / QuickSwitcher / RenameConfirmDialog / SettingsDialog / ShortcutHelpDialog / TagBatchDialog / TagManageDialog / TemplateDialog——与 PRD「12 组件」口径差异在 §7.1 复核②披露。

### 4.5 守护锁定面实读（U01/U02 零冲突核验基）
- **batch5-contract-guards.test.ts it10 :171-186**：StatusBar 到期位 span 逐字钉 + 右组顺序钉（idxSummary < idxDue < idxShortcut；shortcut 锚 = indexOf('store.set({ shortcutHelpOpen: true })')）。
- **batch5 it11 :211-230**：TabBar a11y 结构锁（role="tablist" + aria-label「打开的笔记」逐字 / 双按钮兄弟结构「嵌套 button 零合法面 §5.2」/ Icon x sm 零新图标名）。
- **video-task-indicator.test.ts**：:48 className="status-item status-video-task" 逐字钉；:49 onClick={() => store.set({ videoSaverOpen: true })} 逐字钉；:58-62 落位序（msg < task < mcp）；:111-118 .status-video-task CSS 块首匹配正则（须含 cursor/ellipsis/max-width，禁 background/color:/animation）。
- **history-panel.test.ts**：锁 btn-sm / diff-row 逐字 / window.confirm 文案 / 还原链 / 双复位点 / diff CSS 规则；**未锁 history-item div 本体**。
- **icon-governance.test.ts**：30 名机械锚定 20 例；无 StatusBar 引用。
- 行号注：video-task-indicator.test.ts 正则 `\.status-video-task\s*\{` 只匹配块首选择器后紧跟 `{` 的块——append 分区内新规则若用 `.status-video-task-text` 等派生选择器不构成误匹配（`\s*\{` 不吞 `-text`）。

### 4.6 Icon 渲染契约（Icon.tsx 实读）
- :4-6 头注契约：viewBox 24 / fill none / stroke currentColor / strokeWidth 1.5 / round cap+join；:41-45 SIZE_TOKEN 映射（sm 16 / md 20 / lg 24）；:57-60 a11y 双模（缺省 aria-hidden；传 label → role="img" + aria-label + title）。
- icon-paths-core.ts:117：'x' = 双线段交叉（M18 6l-12 12 / M6 6l12 12），30 名锁定内既有名——U02 零新图标名核验锚。

---

## §5 iter-1 v0.27.0 —— 交互面工艺收敛（U01 键盘可达 + U02 字形收敛，单主题双 OBS 承载）

承载面：OutlinePanel / HistoryPanel / StatusBar / SearchBar / TagBatchDialog 五组件 TSX + global.css iter-1 独占追加分区（:5611 后）。CommandPalette / TabBar = 只读审计面零触（硬约束在册）。热区正交核验：U01 承载面 = 五组件结构属性增量，U02 承载面 = 三站点字形通道 + 样式复核 append，两主题零热区交叠（PRD §10.5 在册，设计侧实读确认）。

### 5.1 U01 键盘可达（OQ2 设计侧裁定）

**统一原则 = 「双层面分工」**：
- 鼠标面：既有 onClick 逐字保留，零改动零退化（EARS 约束面）；
- 键盘面：role="button" + tabIndex={0} + onKeyDown（激活键 = Enter + Space，Space 处理需 preventDefault 防页面滚动），落在**无可交互后代**的元素上；
- 一致性判据：一致性落在原则层（同一承载语义 + 同一激活键族 + 同一焦点环规则），元素落位按各文件嵌套事实逐面适配——三文件形态「一致而不同位」，位差即嵌套事实差。

**四处承载面注册表**：

| # | 承载面 | 嵌套事实 | 鼠标面 | 键盘面落位 | 守护核验 |
|---|---|---|---|---|---|
| ① | OutlinePanel outline-item | div 内 span + 真 button 折叠钮（button-in-button 面） | div.outline-item onClick={jumpTo} 逐字保留（整行含 padding 热区） | span.outline-item-text（:89 既有元素）升 role="button" + tabIndex={0} + onKeyDown；span 不加 onClick（鼠标点击冒泡至 div 单触发；键盘激活只走 span handler = 零双触发路径）；折叠钮原生 button 键盘语义已全，零改动 | it11 纪律同构（兄弟结构）；无直接测试锁；C110 图标面零触 |
| ② | HistoryPanel history-item | 子元素全非交互（span/badge/bytes） | div onClick={selectEntry} 逐字保留 | 行 div 本体直接承载 role="button" + tabIndex={0} + onKeyDown（鼠标+键盘同元素统一面，ARIA 树干净） | history-panel.test 未锁行 div 本体，零冲突 |
| ③ | StatusBar status-link | 无子元素 | span onClick 逐字保留 | span 本体承载 role="button" + tabIndex={0} + onKeyDown（语义 = 打开快捷键帮助弹层，非导航面故取 button 不取 link） | it10 顺序钉锚字符串零移动，属性增量不破坏 indexOf 锚 |
| ④ | StatusBar status-video-task | span 内嵌取消真 button（stopPropagation） | 外层 span.className 与 onClick 逐字零改动 | 文本包一层 span（新增 +1 inline 元素，flex-item 化视觉等价）承载 role="button" + tabIndex={0} + onKeyDown；取消钮原生语义零改动 | video-task-indicator :48/:49 逐字钉存活（外层两串原样）；it10 idxDue 面零移动 |

- 承载面④备选案登记：外层 span 直接 role="button" + keydown target guard（e.target === e.currentTarget 排除取消钮路径）——ARIA 嵌套不纯面（button-in-button 语义树），违 it11/SearchBar 双先例纪律，登记不取。
- 承载面④ellipsis 漂移预案：包装 span 若致 max-width 320 截断行为漂移（rig 对照面），候选 = min-width:0 + overflow:hidden + text-overflow:ellipsis（append 分区落码，登记案零默认施工）。
- 可及名字：①= 标题文本（空标题回退「（空标题）」在册）；②= 时间+来源+字节自然拼接；③= 「快捷键」+ title「查看键盘快捷键（? 键）」；④= 状态文本。title/aria 词族全部逐字零改动（EARS）。
- 增强候选（默认零，登记）：②active 态 aria-pressed 披露；①选中态 aria-current——选择态现为视觉单通道（bg/accent 色），role 补齐不恶化也不解决该面；listbox 模式 = 下一轮候选，触发 = 读屏走查实证。

**焦点环视觉规格（零新 CSS）**：
- :440-443 全局规则自动覆盖四承载面（outline 2px solid var(--accent) + offset 2px）；暗色面 --accent 覆盖分区（:259-360）自动随，双底可见性由 :focus-visible 单规则保证。
- --ring（:131，accent-soft 3px box-shadow 环）= 输入三件族专用面（:568 search-input focus 族消费），非本承载面消费物——零碰撞登记，防「ring token 即焦点环」误读。
- 几何核验：环外扩 = offset 2 + outline 2 = 4px。①outline-item 内 gap 6px（--space-sm :213）> 4px，文本面环与折叠钮零重叠；③④status-bar gap 14px（--space-2xl :217，:1838）/ status-item gap 6px（:1848）> 4px 零重叠；②history 行垂直外扩 4px 侵入邻行 padding 4px 带（:2763-2772 padding 4px 12px）= outline 不参与布局零影响，登记为走查观察面（视觉贴邻判读，非碰撞）。

**否决案登记**：
1. **结构重排（折叠钮外提/兄弟化）**：行容器 onClick 鼠标面 EARS 逐字约束；.outline-item flex 布局消费面热区几何漂移风险（:2459-2470 结构强耦合）；107/200/114 行小文件最小改动面（E=2 速赢定位）。TabBar it11 兄弟化先例语境 = tab 行双独立交互面；本轮主语义面 = 整行跳转（含 padding 热区）非纯标题钮——文本面升格 = 兄弟化纪律的轻量变体（零层级触碰）。
2. **roving tabindex**：三处独立非连续列表，逐面方向键流转 + 焦点索引状态 = 实现权重与缺口治理不称；CalendarView.tsx:17-20 先例语境 = 网格日历（7×N 密集网格，方向键为品类惯例）；线性列表 Tab 顺序遍历 = 桌面工具惯例（VS Code/Zettlr 同族）；遍历疲劳收益面由「面板按需打开 + 标题数常 <30」缓解（判断登记）。触发条件 = rig 或用户反馈大纲过长遍历疲劳 → 下一轮候选。
3. **真 button 转换（span→button）**：.status-link/.history-item/.outline-item 系 CSS 按 div/span 设计，button UA 面（border/background/padding/font）泄漏 = 视觉漂移 + 需重置样式族，改动面大；role 方案零视觉风险。

**实施纪律登记（供派发文档注入）**：
- Space 激活必须 preventDefault（面板/状态栏面防滚动）；激活键族 = Enter + Space（原生 button 语义同纪律）。
- 零新增快捷键登记：onKeyDown 为组件级处理器，不进 shortcuts 注册表面（131 恒定）——SearchBar 输入框 Esc 组件级 :228-238 先例同纪律。
- 焦点管理：既有行为零改动；非模态浮层 z45 面不引入焦点陷阱；closeTopLayer 22 槽体系零触；overlayOpen 22 恒定。
- rig 键盘事件注入口诀（Cognee agent-memory 在册经验）：Enter = rawKeyDown + char('\r') + keyUp 三件套；Space = rawKeyDown(' ') + keyUp——单件合成事件注入会假阴性，iter-1 派发文档须带此纪律（§11 advisory-5）。

### 5.2 U02 字形收敛（OQ1 组合面设计确认；编排者已裁采纳组合入 iter-1，设计侧在组合形态内给方案不翻裁定）

**三站点迁移**（button 容器标签保留，内部字形通道替换，零结构触碰）：
- SearchBar.tsx:252 button.search-clear 内 U+00D7 → `<Icon name="x" size="sm" />`（title="清除搜索" 逐字保留）；
- SearchBar.tsx:314 button.search-chip-x 内 U+00D7 → Icon x sm（title=`移除条件：${chip.label}` 逐字保留）；
- TagBatchDialog.tsx:140 button.bulk-chip-remove 内 U+00D7 → Icon x sm（aria-label=`移除标签 ${tag}` 逐字保留）。

**光学权重对齐分析**（视觉权重对齐 = OQ1 组合面核心判据）：
- Icon x sm 光学量：16px 容器（--icon-size-sm :247），X 路径跨度 12/24 viewBox 单位 = 8px，加笔画 1.5 单位（sm 渲染有效笔画 ≈1px）= 墨迹范围 ≈9px。
- 文本 × 光学量（U+00D7 墨迹高 ≈0.55-0.7em）：search-clear 面 font-size lg 15px → ≈8-10px（与 Icon ≈9px **等值**）；search-chip-x 面 body 13px → ≈7-9px；bulk-chip-remove 面 caption 12px → ≈6.5-8.5px（Icon 面**微增** +5%~25%）。
- 判读：chip 两面微增 = 移除 affordance 增强（移除动作即三面主目的，字形略大 = 可发现性略强），设计意图正向面，接受；最终以 rig 像素对照为准（§5.4 ④）。
- 笔画契约：strokeWidth 1.5（24 viewBox 基准）为 Icon 族统一有意选择（et22 §3.8 在册佐证），sm 档有效笔画 ≈1px 与 caret/chevron 系 sm 面同族——零单独调笔，glyph 族一致性由契约保证。

**样式复核 append 案**（iter-1 独占分区，:5611 后追加）：三面统一 display:inline-flex + align-items:center + justify-content:center：
- ①search-clear：22×22px 固定命中区与 absolute 定位面不动，16px icon 在 22px 容器居中 = 命中区零漂移；
- ②search-chip-x：.search-chip 容器 inline-flex/align-center/line-height 20px 豁免（:3101-3113），16px icon < 20px 行高，预期零漂移；
- ③bulk-chip-remove：位于 inline-block .tag-chip（:1114-1124，line-height 20px）内，inline 元素转 inline-flex 存在行盒基线漂移风险——vertical-align:middle 候选登记，rig 对照后落码。

**词族与注释同步**：
- 可及名来源核验：Icon 缺省 aria-hidden（Icon.tsx:57-60），三面可及名仍来自容器 title/aria-label = 语义零改动；
- 注释词族同步登记：SearchBar.tsx:4 头注「× 单独移除」措辞面随实现同步（C110 治理站点注释先例同纪律——头注词与实现面一致）；global.css:2488 漂移注释处置见 §4.3（默认零触，候选待授权）。

**辨析面登记（零触）**：MediaPlayer {s}× 倍速标签（单位文本）/ ' ‣' 折叠装饰标记（:2505-2507）/ diff-row +/- 记号 / search-chip-clear 文字动作钮（:318，非字形面）。

**视觉判据**：交互面 U+00D7 零残留（负向扫描先剥注释防自命中——Cognee 在册经验）/ 命中区 22px 不变 / chip 行高零漂移 / 三面与 search-recent-x + TabBar 关闭钮同族（Icon x sm）= glyph 纪律收敛完成态。

### 5.3 token 消费面映射（iter-1，全既有零新增）
| 消费面 | token/契约 | 行号 |
|---|---|---|
| 焦点环 | :focus-visible 全局规则（--accent） | :440-443 |
| 图标尺寸 | --icon-size-sm | :247 |
| 图标契约 | viewBox 24 / stroke 1.5 / round（Icon.tsx 内部常量） | Icon.tsx:4-6 |
| 颜色 | --text-faint / --text / --accent-strong / --danger / --bg-hover（既有值零新增） | token 分区 |
| 间距 | --space-sm 6px / --space-2xl 14px（几何核验引证） | :213 / :217 |

### 5.4 rig 走查口径（iter-1）
- **公共纪律**（三迭代通用）：隔离 userData + 种子库 + 960/1280 双宽 + 明暗双底 + OBS-1 搭车复测（取消置顶点击路径验证项，OQ7 在册）+ 真实库零触达 + PID 定向树 kill。
- **iter-1 专项五面**：①键盘可达布尔（四承载面 Tab 落位 + Enter/Space 激活逐一布尔记录，键盘事件三件套注入）；②焦点环明暗双底可见性（:440 自动随核验，暗色 --accent 覆盖分区对照）；③字形收敛零残留（交互面 U+00D7 计数 = 0，先剥注释再扫描）；④布局零漂移同参对照（search-clear 22×22 / chip line-height 20px / tag-chip 行盒，施工前后同参数截图比对）；⑤鼠标流零退化（点击热区/title 词族/取消钮 stopPropagation 行为逐项复核）。

---

## §6 iter-2 v0.28.0 —— 阅读区排印层级精细化（U03）

承载面：global.css iter-2 独占追加分区（注释族为主）；ViewerEditor/MarkdownEditor 只读（MarkdownEditor 硬约束零触面在册）。

### 6.1 OQ4 设计侧裁定建议：两级案

- **一级（默认落码面）= 台账注释族全量**：零几何改动；iter-2 施工面 = 注释族 append（分区内登记排印事实全量）；台账 = 定调杠杆「排印层级」（OPEN-DECISIONS §一 Q1 在册面）的工程载体。
- **二级（候选登记面）= 精修候选三类登记表**：A 类零几何精修（颜色/字重/字距族，rig 双底对照后可落）/ B 类几何精修（em/margin 族，仅登记+上报，施工 = 触发实证驱动 + rig 三步标定条件义务，架构师 §4.2/§4.4 在册）/ C 类登记不做面。**默认零几何。**
- **判断理由**：reader 三档 = ±20% 标定资产；P1 中文排印微调先例价值面（:1304 头注在册）；台账先行 = et22 [H-1] 族纪律；精修收益面（倒挂收敛等）已有 rig 实证触发路径，不预支几何预算（AC-09 measure-before-change 同纪律）。

### 6.2 台账结构建议

#### 6.2.1 双字阶体系映射（台账纲领导结构——核心发现）
- **界面侧绝对字阶**：字号十档（:182-190，micro 11 → 2xl 22）= chrome 消费面（topbar/侧栏/列表/状态栏/palette/modal-title 等）——屏幕距离固定，绝对档保跨环境一致。
- **阅读侧相对字阶**：--reader-font-size 三档链（:205-207 = 14/15/16px，用户字号设置联动，rig ±20% 标定）× markdown-body em 相对族（:1315-1345）。
- **衔接面**：viewer-title（2xl 22px / 650 / -0.015em / 1.35，:1239-1248，界面侧顶档消费）↔ 正文 h1（1.65em × reader 三档 = 23.1/24.75/26.4px）。
- **台账记录的分工原则**：界面 chrome = 绝对档，阅读正文 = 相对制（用户设置联动）；双体系并存为品类惯例（思源/Notion 页标题 + 正文标题双顶同族），不是缺陷面——台账先把分工写清，再谈衔接问题。

#### 6.2.2 层级倒挂发现登记（默认零改动 + 候选面）
- **发现**：正文 h1 三档 23.1/24.75/26.4px 全部 ≥ viewer-title 22px——文档标题小于正文主标题。
- **场景判断**：①正文以 h1 作标题重复（常见笔记形态）= 视觉冗余但层级不断；②正文 h1 为章节标题 = 次级标题大于文档标题 = 层级混乱。
- **候选 B1**：h1 1.65em → 1.45em（三档 20.3/21.75/23.2px——默认档落于 viewer-title 之下，大档差距由 4.4px 收敛至 1.2px 残余登记）；em 值调整有在档先例（:1348「em 值不触静态检查字面量断言」+ P1 微调 OQ3 授权面）。
- **候选 B2（归 C 类不做）**：viewer-title 字档调整（触 2xl token 消费面 + 双顶体系语义重裁 = 品类惯例面，登记不做）。
- **触发**：rig 六组合走查（§6.4）层级违和实证 → B1 施工按 rig 三步标定；无实证则台账在册即可。

#### 6.2.3 逐项节奏台账（元素 × 字号 × 间距 × 字重/字距 × token 引用，逐格登记或豁免标注）
- **标题族**：h1-h6 共享（650 / -0.01em / 1.4 / margin 1.6em 0 0.6em）+ 分档（h1 1.65 / h2 1.35+padding-bottom 0.3em+发丝 / h3 1.15 / h4-6 1em）。偏差登记：标题 line-height 1.4 vs 知识库基线 1.1-1.3 [I-2] = CJK 放宽档有意选择（650 字重 + 汉字字面密度），登记理由不改值。
- **段落族**：p 0.8em（P1 微调先例 :1348 在册）。
- **列表族**：ul/ol 0.7em + padding-left 1.5em；li 0.25em。块级节奏梯度登记：列表 0.7 < 段落 0.8 = 组内紧原则（Gestalt 邻近同族 [I-2]）；全梯度 = 标题 1.6/0.6 → 引用/代码/表格 1.0 → 段落 0.8 → 列表 0.7 → hr 2.0。
- **代码族**：pre（code-bg/发丝/padding 14px 16px/margin 1em/radius 10/font body 13/lh 1.65）+ inline code（bg-alt/code-fg/2px 6px/radius 6/mono/0.875em）+ pre code（零底色/code-fg-strong/inherit）。
- **引用族**：blockquote（margin 1em/padding 10px 16px/border-left 3px accent/quote-bg/text-dim/首尾子元素零边距）。**侧条纹辨析登记**：3px accent 左边框 = 引用语义惯例族（Markdown 渲染品类规范，GitHub/Notion/思源同族），与角色文件绝对禁令面「装饰性侧条纹边框（卡片/列表项彩色强调）」判然两面——语义非装饰，零改动登记，防误触禁令。
- **表格族**：table（collapse/margin 1em/body-lg 13.5）+ th/td（发丝/7px 12px 豁免）+ th（bg-alt/600）。
- **媒体族**：img（radius 10/shadow-xs 唯一消费 :150 登记）+ video（shadow-sm）+ img-fallback（虚线边框/bg-alt）。
- **链接族**：a（accent-strong/发丝下划线/hover 加深）= 文本态深档色阶纪律（:28-29 头注）消费面。
- **viewer 族**：viewer padding 28px 40px 64px（**:1135** 豁免注释在册——PRD §7 OBS-13 与 architecture §6.6 记 :1134，一行偏移披露，当日实读重锚为准）+ 阅读列 max-width 840px（--layout-reader-width :225，:1146 消费，舒适行宽判读）+ viewer-title/viewer-meta/sync-path/time/link/favicon 逐项。

#### 6.2.4 精修候选三类登记表
| 类 | 候选 | 内容 | 施工条件 |
|---|---|---|---|
| A 零几何 | A1 | strong/em 显式 650 统一登记（现状 UA bold 默认，零显式规则；Windows Segoe UI 650→700 近邻映射 = 本机零渲染漂移；防御面 = 字体栈变更一致性） | rig 双底对照后可落；边际价值诚实登记：低，默认零落码 |
| B 几何 | B1 | h1 1.65em→1.45em 倒挂收敛（§6.2.2） | rig 层级违和实证驱动 + rig 三步标定（测先改后）+ 常量四常量联动预检（constants.ts:274-280，架构师 §4.2/§4.4 条件义务） |
| C 不做 | C1-C4 | viewer-title 字档改动 / h1-h6 margin 1.6em 0.6em 节奏重排 / 正文 line-height 1.8（P1 授权在册面 :1304，CJK 长文阅读溢价档 > 基线 1.5-1.7 = 有意选择）/ reader 三档常量（±20% 标定资产零触红线） | 登记不做；翻案须显式授权 |

### 6.3 token 消费面映射（iter-2，全既有零新增）
字号十档（:182-190）/ reader 链（:205-207）/ 字重现状三档（500/600/650 在册面）/ 字距现状面（-0.01/-0.015/0）/ 行高现状面（1.8/1.65/1.4/1.35）/ 间距十档（:210-219）+ 豁免头注（:209）/ radius（:117-124）/ shadow（:127-131）/ --layout-reader-width（:225）——台账引用面全量既有，零新增。

### 6.4 rig 走查口径（iter-2）
- 公共纪律同 §5.4。
- **专项四面**：①阅读区三档字号 × 明暗双底 = **6 组合截图对照**（长文样本 = 种子库真实笔记，覆盖标题/列表/代码/引用/表格全族）；②台账覆盖率 100% 核验或逐格豁免标注；③精修候选面（若 B1 施工）= rig 三步标定（测先改后）+ 行高四常量联动预检；④施工面核验 = iter-2 独占分区 append-only（:11-361 零插入）+ DEF-1 注释平衡（it10 :208 守护钉；注释文本禁 `*/` 相邻序列，通配词空格分隔写法 :243-244 先例）。

---

## §7 iter-3 v0.29.0 —— 动效规则表定稿与入场统一（U04）

承载面：global.css iter-3 独占追加分区（规则表注释族 + 审计台账）；16 文件 mask 族消费面 = 只读审计面。U04 性质 = 读重改轻：规则表定稿 + 审计登记，零行为变化。

### 7.1 OQ5 设计侧复核答案

**基线裁定**：et22 uiux §6.3 草案 = 定稿基线（零改动落码）——五类表 + 决策树①-⑤ + 硬纪律 + 不做清单四件套逐字承接。复核性质 = 调整面登记，非重造表。

**复核调整登记四项**：
1. **JS 动效面条款（实质发现）**：et22 §6.3 决策树⑤「新面一律由 reduced-motion 全局归零（:455）自动覆盖」只对 CSS transition/animation 面成立；JS 动效面（scrollIntoView smooth 类）不在 CSS 媒体查询覆盖范围——在册先例 = OutlinePanel.tsx:66-67 组件侧 matchMedia('(prefers-reduced-motion: reduce)') 检查（reduce → behavior auto）。定稿规则表补条款：**CSS 动效面 = :455 自动归零；JS 动效面 = 组件侧 matchMedia 检查先例同纪律（OutlinePanel:66-67 在册）；本轮零 JS 动效新增**；后续任何 scrollIntoView/动画 API 新增面须带组件侧检查（决策树⑤细化落码）。
2. **对话框族入场统一审计面（U06 残余承载 = 复核重点，OPEN-DECISIONS §四 OQ5 行「U06 残余入场统一为复核重点」在册；et22 FINAL-REPORT.md:192「与 U07 同批承载更优」口径承接）**：mask 族消费组件当日实读 = **16 文件**（清单 §4.4），与 PRD「12 组件」历史口径差异披露（et22「53 组件 13118 行」计数口径差同纪律——审计台账以实读枚举为准）。台账格式 = 逐组件四栏登记（mask 族消费？/ 面板族 kb-rise-in 消费？/ 动画属性落点？/ 偏差登记？）。现状核验：16 文件 mask 面统一 kb-fade-in fast + modal 面统一 kb-rise-in base = 入场统一现状**已达标**，偏差面 = 登记不做（零结构触碰，U06 残余续延口径不变）。
3. **按压面一致性候选（零施工登记）**：.list-item:active 按压先例在册（:475-482）——.outline-item / .history-item / .search-recent-item 行族 = 零按压面（仅 hover 底色）且 hover 过渡零（:445-453 过渡族六选择器不含行族 = hover 瞬变）——「同品同言」一致性候选面登记；触发 = 规则表定稿驱动的下一轮主题或 rig 实证；本轮零施工（U04 = 规则表 + 审计轮纪律）。
4. **约束核验六项（全过）**：①C18 :232-234「不增 --duration-slow」在册立场零触；②零新 token（规则表全引 --duration-fast/base :229-230 + --ease-standard :231 / --ease-out :235 + --motion-distance-sm / --motion-translate-md / --motion-scale-press :236-238）；③零新 keyframes（kb-* 三枚 :470-472 + 分区外两豁免面既有）；④reduced-motion :455-460 唯一媒体查询全局归零（transition/animation 双 none !important）；⑤合成层红线（kb-* 只动 opacity/transform :463 头注在册；按压 scale 只动 transform :474/:479）；⑥animation both 填充终态 = 元素自然态（kb-rise-in 终态 opacity 1 / translateY(0) = 自然值，零残留）。

**触发面清单基** = 15 枚 kb-* 消费 + 2 枚分区外豁免全量实读（§4.4）——规则表注释族以该清单为消费面登记基，杜绝「规则表与消费面脱节」。

### 7.2 规则表五类矩阵（定稿基线，et22 §6.3 承接 + 当日消费面实读对齐）

| 类 | 触发面（当日实读消费清单） | 形态 | 时长 | 缓动 | 语义 |
|---|---|---|---|---|---|
| 1 入场·浮层 | mask 面：modal-mask :1630 / lightbox-mask :3288；面板面：modal :1643 / outline-panel :2446 / link-panel :2629 / history-panel :2737 / overflow-menu :5491 / related-panel :3827 / ai-panel :4641 / selection-ai :4851 / slash-menu :4591；fast 档：hover-preview-card :2560 / filter-panel :3157 | kb-fade-in（mask 纯出现）/ kb-rise-in / kb-rise-sm-in（位移入场） | base（面板）/ fast（次级） | --ease-standard（位移项 --ease-out） | rise = 有来源感入场；fade = 无方向出现 |
| 2 入场·行内 | search-chip :3112 / empty-state-icon :1202 | kb-fade-in | fast | --ease-standard | 行内元素纯出现 |
| 3 退出 | 全部面 | React 条件渲染即卸载（零动画） | — | — | :464-466 头注克制裁定在册；偏离知识库「退出快于入场」基线 [C] 的理由登记 = CSS-only 零 JS 纪律优先（退出动画需 JS 时序配合，零 JS 纪律胜出） |
| 4 hover/选择 | 过渡族六选择器（button/.list-item/.tag-chip/.search-input/.editor-input/.editor-textarea，:445-453） | transition 五属性 | fast（150ms 档） | --ease-standard（transform 项 --ease-out） | 状态过渡 |
| 5 按压 | .btn:active / .list-item:active（:475-482） | scale(var(--motion-scale-press)) | 随过渡族 | --ease-out | 即时 tactile 反馈 |

- 分区外结构豁免（台账登记，不入四类族）：progress-slide :1774（1.2s infinite）/ sync-pulse :1943（1.2s infinite）= 功能性进度/状态动画面。
- **决策树定稿（①-⑤）**：①浮层开合 → 入场 keyframes 族（rise/fade 语义二选）；②常驻面状态 → 过渡族；③按压 → scale token；④大列表/长面 → 零动效（无 stagger 默认 :466）；⑤reduced-motion 双通道（CSS :455 自动归零 + JS 动效面组件侧 matchMedia 检查先例，§7.1 复核①）。
- **硬纪律承接**：新面一律引用既有 token（零新 duration/easing/motion token）；合成层只动 opacity/transform；both 填充终态 = 自然态；无 stagger 默认；C18 从简。
- **不做清单承接**：退出动画 / stagger 入场 / 视差 / 装饰性循环动画。

### 7.3 token 消费面映射（iter-3，零新增）
--duration-fast / --duration-base（:229-230）/ --ease-standard（:231）/ --ease-out（:235）/ --motion-distance-sm / --motion-translate-md / --motion-scale-press（:236-238）/ kb-* 三 keyframes（:470-472）/ 过渡族（:445-453）/ reduced-motion 归零（:455-460）——规则表全量引用既有，零新增零解冻。

### 7.4 rig 走查口径（iter-3）
- 公共纪律同 §5.4。
- **专项四面**：①动效面明暗双底 = 时序对照（入场动画逐帧截取/录屏，双底同参）；②reduced-motion 态补走查（系统「显示动画」关闭 → CSS 面零动效声明核验 + JS 面 matchMedia auto 路径核验，§7.1 复核①条款的实证面）；③审计台账 16 文件逐格四栏登记核验（覆盖率 100% 或逐格豁免）；④施工面核验 = iter-3 独占分区 append-only + DEF-1 注释平衡（it10 :208）+ 规则表零 hex 字面量（token 变量名记法纪律）。

---

## §8 OBS-8~13 设计侧解法（六枚逐条）

| OBS | 承载裁定 | 设计侧解法 | 形态建议 | 视觉判据 |
|---|---|---|---|---|
| OBS-8 字形三站非统一族 | U02（iter-1 施工） | 三站点 U+00D7 → Icon x sm 收敛 + 样式族复核 append（§5.2） | button 容器标签保留，内部字形通道替换，零结构触碰 | 交互面 U+00D7 零残留（剥注释扫描）/ 命中区 22px 不变 / chip 行高零漂移 / 三面与 search-recent-x + TabBar 同族；辨析面零触（倍速标签/' ‣'/diff 记号/文字钮） |
| OBS-9 可点击 span 键盘不可达 | U01（iter-1 施工） | 「双层面分工」语义补齐（§5.1 四承载面注册表） | 按嵌套事实逐面落位，零 DOM 重排零层级触碰 | Tab 遍历四承载面落位布尔 / 焦点环明暗双底可见（:440 自动随）/ 鼠标流零退化 / 守护三锁面零冲突（it10 顺序钉 / video-task 逐字钉 / history-panel 断言） |
| OBS-10 确认框 app 化 | U05 Backlog（OQ3 编排者已裁维持现状+Backlog，OPEN-DECISIONS §四 :47） | 本轮零施工；未来施工登记面提供 | ConfirmDialog 复用 modal 族骨架（mask/panel/title/actions + kb-rise-in base 入场同谱，§7.2 类 1）+ 破坏语义色面（--danger 族既有 token）+ 确认文案 = 简体中文影响披露族（HistoryPanel:111 window.confirm 文案词族迁移参照）+ Esc/closeTopLayer 层序衔接 | 视觉语言与 16 文件 mask 族同谱 / overlayOpen 22 槽恒定（复用或三点套 OverflowMenu 先例）/ 零新 palette 动作（45 恒定）；触发 = OQ6 双通道 |
| OBS-11 暗色层次弱 | U07 Backlog | 设计侧初判三候选序：①发丝强化优先（零色值改动零视觉漂移面——--border 暗色覆盖自动随，亮侧 elevation 规则表 :133-153 零触）> ②色差错调校（rig 明暗双底对照义务重，暗色面阶梯三档 :264-268 = 标定资产面）> ③elevation 补偿（shadow 暗色豁免 :354-357 翻案面重） | 本轮零施工；若触发，候选①为默认起点 | 双底对照零违和 / 亮侧 elevation 规则表零触 / COLOR_TOKENS 名单同步义务 + tokens.test 等值红线 13 例预检；触发 = OQ6 双通道 |
| OBS-12 阅读区排印层级粗 | U03（iter-2 施工） | 台账注释族全量落码 + 精修候选三类登记（§6.2） | 施工面 = 注释族 append（零几何默认）；精修 = 触发实证驱动 | 台账覆盖率 100% 或逐格豁免 / rig 6 组合对照零漂移 / 倒挂发现登记在册（B1 候选触发面） |
| OBS-13 留白节奏不一 | U06 Backlog | 设计侧登记台账候选面清单：三列宽 --layout-* token 面（:222-226 sidebar 200/list 340/reader 840）+ section 间距（.sidebar-section :716-718 space-4xl）+ type-item/tag-item 族（:736-761）+ viewer padding（:1135 豁免）+ topbar brand gap 9px（:506 豁免）+ 间距十档（:210-219）+ 豁免头注（:209） | 本轮零施工 | 若施工：组间 > 组内节奏可判读 + 行高四常量联动义务（constants.ts:274-280 几何触面，架构师 §4.2/§4.4 条件义务）；触发 = rig 留白违和实证 |

范围核验：六枚解法全部落在三迭代主题清单内（施工面 = U01/U02/U03；Backlog 面 = 登记零施工）；advisory 候选（按压面/aria 候选/B1 精修）均为「登记不做」面，登记不等于施工，不越主题清单范围。

---

## §9 OQ 七字段专节登记（设计侧裁定答案转录）

体例承 OPEN-DECISIONS 七字段（Date / Source / Open Item / Related Constraints / Current Leaning / Blocked By / Resolves When / Status）。

| Date | Source | Open Item | Related Constraints | Current Leaning | Blocked By | Resolves When | Status |
|---|---|---|---|---|---|---|---|
| 2026-12-25 | et23 PRD §10.3/OQ1 | U02 字形收敛承载形态（编排者已裁组合入 iter-1） | 图标 30 名锁定（Icon x = icon-paths-core.ts:117 既有名）；global.css append-only；零结构触碰面 | 设计侧在组合形态内确认方案可行：§5.2 全案（三站点迁移 + 样式复核 append + 光学权重分析）；热区正交实读确认（U01 面 = 五组件属性增量，U02 面 = 字形通道 + 样式 append，零交叠） | 无（设计侧闭合） | 用户复核时关闭（否决 = U02 回 Backlog + iter-1 复严格单主题） | OPEN（编排者裁定已出·设计侧方案补充回传） |
| 2026-12-25 | et23 PRD §6.1/OQ2 | U01 键盘承载形态三案（div+role+tabIndex+onKeyDown vs 结构重排 vs roving tabindex）+ 三文件形态一致性 + 守护钉核验 + 焦点环规格 | button-in-button 无效 HTML（OutlinePanel:90-101 实读）；it11 逐字钉纪律；it10/video-task/history-panel 三锁面；:440 全局焦点环；--ring :131 专用面 | **设计侧答案 = 「双层面分工」**（§5.1）：鼠标面 onClick 逐字保留 + 键盘面 role="button"+tabIndex={0}+onKeyDown 按嵌套事实逐面落位（四承载面注册表）；结构重排/roving/真 button 转换三案否决理由在册；守护三锁面核验全过；焦点环 = :440 自动覆盖零新 CSS | 无（设计侧闭合） | iter-1 派发时编排者终裁 | OPEN（deferred to 设计线 → 设计侧答案已回传） |
| 2026-12-25 | et23 PRD §6.5/OQ3 | U05 确认框范围裁定（编排者已裁维持现状+Backlog） | delete-confirm 克制裁定在册；store.ts 受保护面 | 设计侧零输入；OBS-10 未来施工登记面已提供（§8） | 用户复核 | 用户确认时关闭 | OPEN（承接·设计线零介入） |
| 2026-12-25 | et23 PRD §6.3/OQ4 | U03 排印精细化强度（台账 only vs 台账+受控精修候选） | 几何触风险面（et22 纪律）；reader 三档 ±20% 标定资产；P1 先例价值面 :1304；定调杠杆「排印层级」 | **设计侧建议 = 两级案**（§6.1）：台账注释族全量落码（零几何默认）+ 精修候选三类登记（A 零几何/B 几何=rig 实证驱动/C 不做）；台账纲领导结构 = 双字阶体系映射 + 倒挂发现登记（§6.2） | 无（设计侧闭合） | iter-2 派发时设计侧建议+编排者终裁 | OPEN（deferred to 设计线 → 设计侧答案已回传） |
| 2026-12-25 | et23 PRD §6.4/OQ5 | U04 规则表定稿权威（草案零改动落码 vs 复核调整登记） | et22 §6.3 草案在册；reduced-motion :455 承诺；C18 :232-234 从简；U06 残余 = 复核重点（OPEN-DECISIONS §四在册） | **设计侧答案 = 草案为定稿基线（零改动落码）+ 四项复核登记**（§7.1）：JS 动效面条款（实质发现）/ U06 残余审计面（16 文件实读 + 口径差异披露 + 现状已达标核验）/ 按压面一致性候选（零施工）/ 约束核验六项全过 | 无（设计侧闭合） | iter-3 派发时编排者终裁 | OPEN（deferred to 设计线 → 设计侧答案已回传） |
| 2026-12-25 | et23 PRD §10.3/OQ6 | Backlog 触发条件双通道口径（编排者预裁定成立） | et22 Backlog 先例同构 | 设计侧无独立意见；设计走查触发面 = rig 实证面（§5.4/§6.4/§7.4 口径已提供） | 编排者确认 | 三文档确认时关闭 | OPEN（预裁定在册·设计侧无输入） |
| 2026-12-25 | et23 PRD §8.1/OQ7 | OBS-1 承载面降级为 rig 搭车验证项（编排者预裁定成立） | et21 rig-report §4 在册；et22 伪影归因在册；commands.ts:424-432 接线完整 | 设计侧搭车 = OBS-1 验证项（取消置顶点击路径复测）并入三迭代 rig 公共纪律（§5.4 公共面），零成本 | 编排者确认 | 三文档确认时关闭 | OPEN（预裁定在册·设计侧搭车口径提供） |

---

## §10 P0 三禁自检与硬约束逐条核验

**P0 三禁自检**：
- P0-1 禁 emoji 作功能图标：本文图标面 = Icon 名引用（x / caret-right / chevron-down）零 emoji；U+00D7 / ▾ / ‣ 以码点记法书写为审计对象非视觉元素；本文档零星号类数据记号（U+2605 族）与零符号化核验记号使用。
- P0-2 禁紫粉渐变主视觉：三迭代零渐变提案面；accent 单色族纪律承接（token 分区在册）。
- P0-3 禁 AI 模板味代码/文案：本轮零新增空态文案（U01 承载面零空态新增，prd §12 在册面）；本文措辞 = 工程登记语族，denylist 中文等价词扫描零命中；无堆饰修饰语。

**硬约束逐条核验**（违反 = 退回面，逐条过）：
1. 零新增依赖：通过（三迭代零 npm 面）。
2. 图标 30 名锁定：通过（U02 用既有 Icon x，icon-paths-core.ts:117；零新图标名）。
3. palette 45 恒定：通过（零新动作）；overlayOpen 22 恒定：通过（零新槽）。
4. token 分区 :11-361 零插入：通过（三迭代全部 :5611 后追加；受控例外零 = 登记制未触发）。
5. global.css append-only 链：通过（追加起点 :5611 后；:11/:361 边界冻结；分区切分细则 = 架构师 §3.2 OPEN 面，设计侧归属建议 §1 在册）。
6. ItemList / store.ts / MarkdownEditor / CommandPalette / TabBar 零触碰：通过（U01/U02 承载面 = 五组件；CommandPalette/TabBar = 只读审计；MarkdownEditor = U03 只读）。
7. a11y 结构锁逐字钉零触：通过（§5.1 四承载面逐一核验：it10 顺序钉属性增量存活 / video-task-indicator :48-49 外层逐字保留 / history-panel 未锁行 div / it11 TabBar 面零触）。
8. 禁紫粉渐变：通过；禁 AI 模板味文案：通过（上两条）。
9. 设计建议不超出三迭代主题清单范围：通过（§8 范围核验；Backlog/advisory 面 = 登记零施工）。
10. 作业纪律：通过——零源码/测试改动、零 git 提交、零长驻服务、零用户输入等待；产物只写 deliverables/expert-team-23/。

---

## §11 RoleVerdict

```yaml
role: 颜好看（UI/UX 设计师）
verdict: pass
blocking: []
advisory:
  - id: advisory-1
    item: global.css:2488 注释词族漂移（头注仍述退役 ▾/‣ 字符形，实现已 C110 收敛为 Icon）
    suggestion: iter-1 施工期注释就地同步（零级联影响零行为变化）需派发方显式授权；默认零触登记（append-only 中缝修改纪律面）
  - id: advisory-2
    item: outline/history/search-recent 行族 hover 瞬变 + 按压面缺失（过渡族 :445-453 六选择器不含行族）
    suggestion: 「同品同言」一致性候选，U04 审计台账登记，零施工本轮；触发 = 下一轮主题或 rig 实证
  - id: advisory-3
    item: 选择态披露（aria-pressed/aria-current）现为视觉单通道
    suggestion: role 补齐不恶化不解决；listbox 模式 = 下一轮候选，触发 = 读屏走查实证
  - id: advisory-4
    item: U03 台账纲领导结构建议 = 双字阶体系映射；层级倒挂发现默认零改动
    suggestion: B1 候选（h1 1.45em）仅 rig 实证驱动施工，不预支几何预算
  - id: advisory-5
    item: rig 键盘事件注入纪律
    suggestion: iter-1 派发文档注入三件套口诀（Enter = rawKeyDown + char('\r') + keyUp；Space = rawKeyDown(' ') + keyUp），防合成事件假阴性（Cognee agent-memory 在册经验）
evidence:
  - artifact_ref: deliverables/expert-team-23/docs/uiux.md（本文，§5.1 四承载面注册表 / §5.2 字形案 / §6.2 台账结构 / §7.1 四项复核 / §8 六枚解法 / §9 七字段登记 / §10 逐条核验）
  - source_anchors: OutlinePanel.tsx:58-69,83-101 / HistoryPanel.tsx:111,141-149 / StatusBar.tsx:57-72,101-107 / SearchBar.tsx:4,228-238,244-253,271-281,309-318 / TagBatchDialog.tsx:133-141 / Icon.tsx:4-6,41-45,57-60 / icon-paths-core.ts:117 / CalendarView.tsx:17-20
  - css_anchors: global.css（5611 行当日版）:440-443,445-453,455-460,462-483,127-131,182-190,205-207,210-219,222-226,229-238,247-249,590-609,716-718,736-761,1114-1124,1131-1137,1239-1248,1302-1391,1454-1524,1619-1657,1835-1841,1863-1868,2257-2269,2432-2503,2505-2507,2722-2792,3013-3032,3101-3127,5074-5076；动效消费 15+2 全量（§4.4）
  - guard_verification: batch5 it10:171-186 / it11:211-230 / video-task-indicator.test.ts:48-49,58-62,111-118 / history-panel.test.ts（未锁行 div 实读确认）/ icon-governance（30 名，无 StatusBar 引用）
  - inherited_refs: et22 uiux.md §6.3（U04 定稿基线）/ et22 §3.8（笔画契约）/ et22 FINAL-REPORT.md:192（U06 残余口径）/ OPEN-DECISIONS.md §四:45-51 / prd.md §6,7,10,11,12,15 / architecture.md §1,3,6
```

> 设计侧闭合声明：OQ2/OQ4/OQ5 三枚 deferred to 设计线的答案已全部回传（§5.1/§6.1/§7.1 + §9 登记）；OQ1 组合面方案补充完毕；OQ3/OQ6/OQ7 设计侧零输入或搭车口径在册。编排者终裁面 = 各对应迭代派发时。