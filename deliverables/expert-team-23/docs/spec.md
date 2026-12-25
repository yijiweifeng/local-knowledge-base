# Spec - LocalKnowledgeBase 高级感+易用性 UI 迭代专项 v0.27.0→v0.29.0（expert-team-23）

> 生成日期：2026-12-25（Phase 1.5，编排者生成）
> 基于：prd.md（423 行）+ architecture.md（287 行，含 ADR-23-01 路线基线/ADR-23-02 热区治理八条）+ uiux.md（375 行）——三文档门禁全 PASS+一致性检查 PASS（零冲突；三处口径差披露：modal-mask 16 文件实读 vs 12 组件口径/viewer padding :1134→:1135 实读偏移/TagBatchDialog wc 167 vs 168 尾换行口径——一律当日实读为权威）
> 状态：**已确认（代理）**——用户确认交互未获响应，按代理裁定口径（OPEN-DECISIONS §一~§五）采「推荐组合 iter-1 U01(+U02)→iter-2 U03→iter-3 U04」推进；**待用户复核**，否决=打回修正（快照=回滚锚点）
> 图标库锁定声明：icon-paths 体系（icon-paths-core/objects/media 数据三文件+icon-paths.ts 合并入口，:97 `IconName = keyof typeof ICON_PATHS` 编译期白名单；icon-governance 20 例机械守护，严格 it( 计数权威——et22 勘误口径沿册）**30 名**——P0-1 零 emoji，**本轮零新增图标名**（U02 字形收敛用既有 Icon x，icon-paths-core.ts:117）

---

## 1. 产品定义

- **一句话描述**：LocalKnowledgeBase（纯本地知识库桌面 APP，Electron 33+React 18+纯 TS core）高级感+易用性 UI 迭代专项——3 迭代×3 版（v0.27.0→v0.29.0），每迭代一主题一版，在既有纸白+teal token 体系上深化而非推倒重来（路线 A 基线，ADR-23-01）；双主题=高级感（排印/动效两杠杆先行）+易用性（键盘可达/字形纪律在册缺口治理）。
- **目标用户**：单人自用主理人（Windows 装机面，1280+ 主场景，960px 硬边界）；品类对标面=笔记类+工艺参照（GitHub 11 仓 star 实时快照+官网 6 站抓取，证据两件落盘 docs/research/，2026-12-25）。
- **核心问题**：易用性在册缺口——OBS-9 键盘不可达（注释自证待施工面）+OBS-8 文本 × 字符残留（三站点）；高级感台账空白——OBS-12 阅读区排印映射无台账（含 viewer-title 22px vs 正文 h1 23.1~26.4px 层级倒挂发现）+OBS-13 留白节奏无台账+et22-U07 动效规则表残余（et22 草案基线在册未定稿）。OBS-10（原生确认框断裂）/OBS-11（暗色深度语言弱）为 Backlog 承载（§3）。

## 2. MVP 范围（锁定——不在此列表的功能一律不做）

| 迭代 | 版本 | 主题（维度/RICE/E） | 范围边界（触达面） | 验收摘要（详见 §9.2） |
|---|---|---|---|---|
| iter-1 | v0.27.0 | 交互面工艺收敛：U01 键盘可达（易用性/5.60/E2）+U02 字形纪律（易用性一致性/3.00/E1）组合承载（OQ1 编排者裁定，单主题双 OBS——et22-U01 承载 OBS-2+5 先例同构） | OutlinePanel/HistoryPanel/StatusBar 三小文件键盘语义承载（形态=OQ2 设计师双层面分工裁定）+ SearchBar/TagBatchDialog 字形收敛（Icon x 既有名）+ global.css 交互面焦点/字形族分区 append（含 :2488 注释漂移就地同步可选面——advisory-1）；零新图标零新 palette 动作零新 overlayOpen 槽零新快捷键 | 三处 Tab 落达布尔 3/3；× 残留计数=0；鼠标流零退化；布局零漂移 |
| iter-2 | v0.28.0 | U03 阅读区排印层级精细化（高级感—排印/2.13/E3） | global.css markdown-body/viewer 排印族台账注释族 append（双字阶体系映射+层级倒挂发现登记）+受控精修候选三类登记（默认零几何改动；几何触=rig 三步标定条件义务 [H-1]）；ViewerEditor 阅读区只读审计零 TSX 触；reader 三档常数（14/15/16）与行高四值零改动 | 台账登记覆盖率 100% 或逐格豁免；明暗双底+三档字号对照零漂移声明 |
| iter-3 | v0.29.0 | U04 动效规则表定稿与入场统一（高级感—动效/1.87/E3；承接 et22-U07 官方候选+U06 残余） | global.css motion 分区规则表注释族 append（四类动效明文矩阵全引既有 token——C18 从简纪律 :232-234）+新面选型决策树+不做清单（spring/布局过渡/scroll-linked/退场状态机 [H-8]）+modal 族入场面审计（12 组件口径/16 文件枚举口径差披露——读多改少零结构触）+JS 动效面 matchMedia 条款缺口登记（OutlinePanel.tsx:66-67） | 规则表全引既有 token 零新增；审计台账逐格；reduced-motion 全局归零复测 |

- E 合计 8-9（轻于 et22 的 16——3 迭代轮以台账/审计/小文件面为主）；施工序=依赖序成立（prd §10.2）：U01(+U02) 在册缺口治理开局（热区三小文件+两字形组件，与后两迭代全正交）→U03 高级感主件居中（reader 已标定低回归）→U04 收官统一（消费前序全词族面）。
- 排期纪律：**三迭代全串行**（任务书硬约束；global.css 单写者 append-only 链——ADR-23-02+et22 五迭代先例；分区归属切分细则 OQ-23-B 于 iter-1 派发前由架构师 contract-design 闭合）。
- Backlog 登记（零施工）：U05 确认框族在app统一（1.68，OQ3 维持现状+翻案权在用户）/U06 留白节奏台账（1.60，几何触风险 C=60%）/U07 暗色深度语言（1.20，C=60%）/ItemList 列表行节奏（冷却第二轮）——触发条件=双通道（rig 实证或用户痛点，OQ6 在册）。

## 3. 明确不做（Out-of-Scope — 锁定）

> 每条带原因防范围蔓延。开发中如有人提出以下功能，直接拒绝。

| 不做的功能 | 原因 | 何时考虑 |
|---|---|---|
| U05 确认框族在app化（~10 面） | OQ3 克制裁定在册（delete-confirm.ts:65「零新增确认框零交互步增」[S-4]）+store.ts 受保护面（OD-22-P1 例外先例在册，排期即打破）+范围未定（全面 vs 高频子集）+E=M 上档 | 触发=用户破坏性确认面体感痛点或下轮范围裁定（Backlog 双通道） |
| U06 留白节奏台账与精细化 | C=60%（无台账先例）+几何触风险（精修默认零几何）；台账型主题边际低于 U03/U04 实施工件 | 触发=rig 走查留白违和实证或用户体感痛点 |
| U07 暗色侧深度语言精细化 | C=60%（暗侧无先例设计空间大）+R=6（暗色使用占比未测披露）+色值改动视觉漂移面重（双底对照义务） | 触发=rig 暗色走查违和实证或用户暗色体感痛点 |
| ItemList.tsx 任何触碰 | 冷却第二轮——往轮四迭代触碰+et22 零触（R2 纪律 [H-1]）；密度三档/行高四值已 rig 标定 ±20% 带全落 | 触发=rig 走查列表违和实证（未达成） |
| store.ts 状态字段触碰 | 受保护面（ADR-003 状态分层+OD-22-P1 例外先例在册）；本轮三主题零状态面需求 | U05 施工时独立裁定 |
| MarkdownEditor/CommandPalette/TabBar 触碰 | et22 交付面冷却（OBS-1 验证项=rig 面零代码面） | 下轮主题排期时 |
| roving tabindex/方向键导航/屏幕阅读器 listbox 模式 | U01=Tab 落达+Enter/Space 激活最小闭环（OQ2 设计师两级分工裁定——双层面分工，进阶面不预支） | 独立 a11y 专项排期时 |
| 三站点真按钮化改造/结构重排 | OQ2 设计师否决替代案在册（button-in-button 无效 HTML 回避——承载形态走本体语义+键盘事件） | 形态裁定翻案时 |
| B1 层级倒挂几何精修预支 | 两级案默认=零几何改动（台账登记+B1 倒挂候选 rig 实证驱动——先测后改 [H-1]） | 触发=rig 实证倒挂违和 |
| 退场状态机/spring 物理/FLIP 布局过渡/scroll-linked/交错 stagger | CSS-only 边界+动效硬纪律（U04 不做清单 [H-8]；et22 uiux §6.3 同口径）；退场=React 条件渲染即时卸载先例 | 词汇参照登记不引入 |
| palette 动作新增（45 恒定） | 零动作增量主题优先；新增=受控三点套+独立裁定，不得援引先例自动放行 | 个别需求时独立受控裁定 |
| 图标名新增（30 名锁定） | icon-governance 名单守护；U02 用既有 Icon x | 受控预授权先例（C95 message-square 29→30）同型裁定 |
| IPC 频道新增/MCP 工具增量/存储面新增/prefs 键新增/快捷键新增 | 纯渲染层 UI 专项性质；契约面零新增为设计目标（本轮零受控增量——沿 et22 唯一增量先例也不启用） | — |
| 埋点交付面 | prd §14=假设验证输入而非承诺交付面（单人产品 Bronze 差距披露先例 [H-1]）；trackEvent 纪律在册（默认关闭/仅 userData/不出网/不入知识库目录/不采集正文） | 如需假设验证数据另行排期 |
| v0.29.0 装机 | 装机需用户确认纪律（全程仅打包不装机） | 收官时用户确认 |
| git 提交 | 本阶段零 git 提交（任务书硬纪律）；快照=回滚锚点（六轮镜像先例 [H-1]） | 收官时按用户裁定 |

## 4. 技术架构（锁定 — 含版本锚定；零新增依赖红线 runtime 9 枚）

| 层 | 技术 | 实际版本（锚定，架构师 2026-12-25 实读复证） | 锁定原因 |
|---|---|---|---|
| 运行时 | Electron | ^33.0.0 | 现网装机面一致；零升级 |
| 前端框架 | React + Vite + electron-vite | React ^18.3.1 / Vite ^5.4.0 / electron-vite ^2.3.0（三入口 main/preload/renderer） | 既有体系零翻案 |
| 领域层 | 纯 TypeScript core（无 Electron 依赖） | src/core（应用与 MCP 同源） | 本轮零触碰（纯渲染层专项） |
| UI 组件 | 零 UI 框架零组件库——手写全局类名体系 | 53 tsx 组件/13413 行；global.css 单文件 5611 行/660 类选择器/14 分区标记 | ADR-23-01：第三方组件库否决+推倒重来否决；现有风格深化定位（路线 A） |
| 样式 | 纯 CSS + :root token 分区 + 暗色覆盖分区 | token 分区 :12-250（124 token 严格计数）/暗色覆盖 :259-360（67 token）/分区标记 :11 与 :361 FROZEN/EOF append 起点 :5611 | append-only 分区纪律；ADR-23-02 单写者制八条；token 分区全程零插入 |
| 动效 | CSS-only（动效 token 族+C18 从简纪律 :232-234+reduced-motion 全局归零 :455 唯一媒体查询+合成层红线 :405 族） | kb-* 动效消费面 15 处+2 豁免（实读台账）；JS 动效面=OutlinePanel.tsx:66-67 matchMedia 条款（U04 登记面） | 零动效库依赖；U04 规则表定稿载体 |
| 图标 | 仓库内 SVG vendoring（path 几何数据，双层许可登记 Tabler MIT/Lucide ISC） | icon-paths 体系 30 名（Icon.tsx:22 消费；viewBox 24/stroke 1.5/round 契约，档位 sm16/md20/lg24） | P0-1；代码级 vendoring 非 npm 依赖 |
| 测试 | vitest + tsc --noEmit | 基线 **135 文件/2317 例全绿**（12.48s）+tsc exit 0——架构师当日复跑零漂移=et23 起点 | PATH 前缀 E:\tool\node-v26\node-v26.15.1-win-x64 |
| 构建打包 | electron-vite build + electron-builder ^24.13.0 | wrapper 口径（defaultApp=true+noAsar=true）；nsis+portable 双 target | npx 直连不可用在册 |
| 版本锚定 | 三次连续 minor bump | 0.26.1→0.27.0→0.28.0→0.29.0（0.26.1 hash 在册，禁同版本二进制换壳——版本单调纪律） | 任务书「每迭代独立 bump+CHANGELOG+打包」 |
| 主题三态机制 | light/dark/system→data-theme 二值 | App.tsx:248-264（matchMedia 实时监听 :253-264） | 零触碰（本轮暗色零改动口径） |

- 路线基线（ADR-23-01）：A 现有风格深化（排期采纳）/B 暗色池非线（Backlog U07 候选）/C 否决——四维度可行性全评估：排印/动效低险先行，阴影收敛次之，留白行几何联动最重（U06 Backlog 原因）。
- 性能守护（architecture §4）：C120 虚拟窗/C121 分片调度接线面零退化；新增动效只动 opacity/transform（合成层零布局抖动）；万条笔记检索 <1s 基线零退化；先测后改纪律沿用（入热点路径者先测）。

## 5. 契约面清单（锁定 — 零新增为设计目标；本轮零受控增量）

| 契约面 | 现值（锁定） | 本轮口径 | 守护锚 |
|---|---|---|---|
| runtime 依赖 | 9 枚 | 零新增（三迭代全 UI 面达成） | package.json deps 面零触自证（Object.keys length=9） |
| palette 动作数 | 45 | 零新增（恒定） | bulk-pdf-plan.test.ts:57 精确钉 |
| overlayOpen 层序槽 | 22 | 零新增（恒定——本轮零浮层新增） | shortcuts.test.ts:1145 toBe(22) |
| IPC 频道 | 93 | 零新增（纯渲染层） | batch4-contract-guards.test.ts:108 |
| MCP 工具 | 18 | 零增量（回归口径） | 双端同源回环 |
| 版本常量 | PREFS_VERSION=4 / INDEX_FILE_VERSION=1 / SRS_VERSION=1 | 零触 | batch4-contract-guards 钉 |
| 快捷键 | 应用内 9 枚+全局 Ctrl+Alt+J | 零触碰（U01 零新键位注册） | shortcuts.test 131 例 |
| 图标名单 | 30 名 | 零新增（U02 用既有 Icon x） | icon-governance 20 例机械守护（严格 it( 计数权威）+IconName 编译期白名单 |
| tokens | 124 枚（分区 :12-250）/暗色覆盖 67 枚 | **分区全程零插入**（受控例外零启用）+只增不改纪律+13 例守护零弱化 | tokens.test :81 COLOR_TOKENS 23 名/:166-175 等值红线/:144-271 断言族 |
| 行高四常量 | 64/108/116/26 | 零改动（U03 几何触=rig 重标定条件义务 ±20% 带） | constants.ts:274-280+virtual-list 16 例 |
| global.css 注释平衡 | openCount===closeCount | 零破坏（DEF-1 守护——本轮注释族施工面为高危触面，每迭代 append 后必过此钉） | batch6-contract-guards.test.ts:199-208 it10（断言 :208） |
| 测试基线 | 135 文件/2317 例 | 零弱化（只增不减；每迭代全量复跑） | 反作弊五禁（删测试/弱化断言/裸 any/配置篡改/skip 全禁） |
| store 状态字段 | 三档表（ADR-003） | 零新增零触碰（三主题零状态面需求） | 状态字段零新增红线（OD-22-P1 例外先例本轮不启用） |
| 主题三态机制 | light/dark/system 二值映射 | 零触碰（暗色覆盖分区 :259-360 零触发登记） | App.tsx:248-264+global.css 暗色分区头注 |
| title/文案词族 | 承载面组件全部 title/aria-label | verbatim 零改动（U01/U02 只动语义载体不动文案） | rig verbatim 验收面沿往轮 |

## 6. 存储清单（锁定 — 零新存储面）

- 零新 prefs 键；零新 userData 面；知识库目录结构零改动（.kbmeta/prefs.json 结构不变）；零数据库面（自研倒排索引零触碰）；本轮零数据写路径触碰。
- 埋点面=非交付面（§3）；trackEvent 若后续排期沿纪律（默认关闭/仅 userData/不出网/不入知识库目录/不采集正文）。
- **真实库 E:\tool\zsk 与 E:\tool\zsk\data（junction→工作区 知识库数据）全程零触达**——金丝雀隔离为唯一启动面；ZERO_TOUCH_CONFIRMED 双根 mtime-in-window 扫描为终审法（337 条目口径先例）。E:\tool\zsk 旧安装为遗留保护区勿触（资产分布记忆在册）。

## 7. 视图清单（锁定 — 零新组件零新入口；迭代施工面注册表）

| 面 | 类型 | 迭代 | 规格要点 |
|---|---|---|---|
| OutlinePanel.tsx | 改动（106 行） | iter-1 | div.outline-item 本体键盘语义承载（:83-101 实读面；jumpTo :58-69 行为零变化）；span.outline-item-text 升格承载（OQ2 四承载面注册表①）；button.outline-collapse-btn 嵌套面不产生 button-in-button；JS 动效面 :66-67 为零触面 |
| HistoryPanel.tsx | 改动（199 行） | iter-1 | div 本体承载（注册表②——等价 selectEntry 语义）；:111 确认面（OBS-10）只读零触；折叠钮嵌套结构有效性复核 |
| StatusBar.tsx | 改动（113 行） | iter-1 | status-link span 本体承载（:58 onClick 等价语义；注册表③）；status-video-task 文本包装+1 inline span（注册表④——内嵌取消按钮嵌套面有效性） |
| SearchBar.tsx | 改动（327 行） | iter-1 | :252 文本 × → Icon x（sm 16px 档，stroke 1.5/viewBox 24 契约）；.search-clear 样式族复核 append；命中区/对齐/行高零布局漂移 |
| TagBatchDialog.tsx | 改动（wc 167 行口径） | iter-1 | .bulk-chip-remove × → Icon x；title/aria-label 词族逐字零改动 |
| global.css（iter-1 独占写面） | append | iter-1 | 交互面焦点/字形族分区 append（EOF :5611 链延续）；focus ring :440-443 全局规则自动覆盖复核；:2488 注释词族漂移就地同步（advisory-1 可选面，零级联零行为变化）；DEF-1 注释平衡自验 |
| ViewerEditor.tsx | 只读审计 | iter-2 | 阅读区 DOM 结构审计零 TSX 触（样式全在 global.css）；markdown-body 族 :1300-1391/viewer-title 族 :1229-1299 实读锚 |
| global.css（iter-2 独占写面） | append | iter-2 | 排印分区台账注释族（「h1-h6/代码块/表格/引用/列表 × 字阶与间距节奏」逐项引既有 token 或登记豁免——零临场选型）；双字阶体系映射+倒挂发现（viewer-title 22px vs 正文 h1 23.1~26.4px）登记；viewer padding :1135 豁免面引证；受控精修候选三类（A1/B1/C1-C4 族——状态色/阴影/透明度优先，几何参数触=停该面+登记+上报） |
| modal 族 12 Dialog | 消费面审计（读多改少） | iter-3 | 入场面逐组件登记（12 组件口径 vs mask 族 16 文件实读枚举——口径差披露，审计台账用实读枚举）；U06 残余（对话框入场统一）承载结论落台账；零结构触 |
| global.css（iter-3 独占写面） | append | iter-3 | motion 分区规则表注释族（四类动效矩阵：入场·浮层/入场·内联/退场/hover/按压——触发面/时长 token/位移 token/缓动/语义全引既有：--duration-fast 150ms/--duration-base 250ms/--motion-distance-sm/--motion-translate-md/--motion-scale-press 0.98/--ease-out/--ease-standard）；选型决策树+不做清单；reduced-motion :455 自动覆盖承诺复核 |
| 审计台账文档 | 新文档面 | 三迭代 | iter-1 键盘可达 rig 三元组记录+字形收敛三站点对账；iter-2 排印台账；iter-3 动效规则表+mask 审计台账——落 deliverables/expert-team-23/（docs/design 结构沿 et22） |
| **零触碰清单** | — | 全程 | ItemList.tsx（冷却第二轮）/store.ts（受保护）/MarkdownEditor.tsx/CommandPalette.tsx/TabBar.tsx（et22 交付面）/tokens.test.ts（守护面）/暗色覆盖分区 :259-360（零触发登记） |

## 8. 设计 Token（锁定 — 零新增 token；消费面映射+硬纪律）

- **基调**：维持纸白+teal 不换（et22 §6.1 四论据沿册+uiux §1 三轴刻度零抬升：DESIGN_VARIANCE=3/MOTION_INTENSITY=2/VISUAL_DENSITY=6）；对标=工艺参照非样式移植（uiux §3 三迭代对标面）。
- **本轮零新增 token**：token 分区 :12-250 全程零插入（prd §10.5 核验；受控例外零启用——et22 --font-body 单 token 增补先例不援引）；暗色覆盖分区 :259-360 零触发。
- **消费面映射（每迭代）**：
  - iter-1：focus ring=全局 :focus-visible 规则 :440-443 自动承载（零新 token）；字形=Icon x 既有名（icon-paths-core.ts:117）+sm 16px 档；状态色/阴影词族既有值零新增。
  - iter-2：排印台账逐项引既有 token（字号阶梯 10 档+reader 三档 14/15/16+行高四值+间距族结构 token——密度≠字号头注纪律在册）或登记豁免；精修候选全走既有值消费（状态色/阴影/透明度优先）。
  - iter-3：动效 token 族既有七枚（--duration-fast/--duration-base/--motion-distance-sm/--motion-translate-md/--motion-scale-press/--ease-out/--ease-standard——C18 从简纪律 :232-234）；新面一律引既有+reduced-motion 自动覆盖（:455 零逐组件处理承诺）。
- **硬纪律**：分区外零 hex 字面量（tokens.test 守护；#fff/#000 例外口径沿册）；P0-2 禁紫粉渐变（--brand-gradient teal 族组装型零触碰）；色值表述以 token 变量名指称；**注释族施工 DEF-1 自验**（batch6:208 openCount===closeCount——注释文本规避相邻 `*/` 序列，通配记法空格分隔先例 :243-244）。
- Phase 2 细化件（DESIGN.md+design-tokens）以本章为约束面，**不得超出本章范围**（范围检查门禁；零新增 token 为设计目标）。

## 9. 验收标准（锁定 — EARS；QA 测试以此为唯一依据）

### 9.1 批次级通用（每迭代必过，沿往轮口径）

1. Given 任一主题实现完成，When `npm run typecheck`+`npm test` 全量，Then 零类型错误且测试全绿（基线 135 文件/2317 例零弱化只增；受保护计数零漂移——tokens 13/shortcuts 131/palette 45/overlayOpen 22/icon-governance 20/IPC 93/注释平衡钉等 17 族 [H-1]），且每迭代一主题一版。
2. Given 任一 UI 改动，When 960px 最窄+1280px 常规双档走查（rig 硬边界）+明暗双主题+system 态，Then 无竖排挤压无溢出遮挡、图标为统一 SVG 模块 30 名内（零新增非 emoji）。
3. Given 任一契约面，When 核对计数，Then palette 45/overlayOpen 22/IPC 93/MCP 18/版本常量三枚/runtime deps 9/图标 30 名全数零新增吻合。
4. Given rig 走查执行（隔离 userData+种子库+PID-scoped 树杀），Then 真实库 E:\tool\zsk 与其 data 联接目录前后全等（双根 mtime-in-window 扫描零命中）。
5. Given 任一主题，When P0 三禁增量扫描（emoji 功能图标/紫粉渐变/AI 模板味文案），Then NEW=0（pre 镜像对照法沿往轮；正则扫描机械口径——文档级数据记法豁免先例在册，UI 代码面零豁免）。

### 9.2 主题级验收（三迭代排期件——EARS 逐条锁定）

**U01+U02 交互面工艺收敛（v0.27.0）**：
①Given 键盘用户 Tab 遍历打开的大纲面板，When 触达大纲条目，Then 可聚焦（焦点环可见——:440 全局承载）且 Enter/Space 激活跳转（等价现 mouse 点击 jumpTo 语义，OutlinePanel.tsx:58-69 行为零变化）。
②Given 历史面板，When Tab 触达，Then 可聚焦可激活（等价 selectEntry 语义；折叠钮嵌套不产生 button-in-button 无效 HTML）。
③Given 状态栏，When Tab 触达快捷键入口/视频任务指示位，Then 可聚焦可激活（等价现 onClick 语义；status-video-task 内嵌取消按钮嵌套面有效 HTML）。
④Given 承载面改动完成，When 鼠标流对照，Then 零退化（click 语义/stopPropagation 面/title 词族逐字零改动——rig verbatim 验收面）；rig 键盘三元组口径=Enter:rawKeyDown+char('\r')+keyUp / Space:rawKeyDown(' ')+keyUp（advisory-5 注入面）。
⑤Given 搜索框清除/过滤 chip 移除/标签 chip 移除三站点，When 渲染核对，Then 以 Icon x 渲染（与 recent 单项删除同谱），文本 × 字符残留计数=0；按钮命中区/对齐/行高零布局漂移（rig 同参数对照）。
⑥Given 契约面核对，Then 零新快捷键注册（131 恒定）/零新 palette 动作（45）/零新 overlayOpen 槽（22）/零新增图标名（30，Icon x 既有名 [S-1]）；title/aria-label 词族逐字零改动。
启发式映射：用户控制与自由（键盘可达）；一致性（承载面与既有 button 族同谱）。

**U03 阅读区排印层级精细化（v0.28.0）**：
①Given 排印台账交付，When 核对「h1-h6/代码块/表格/引用/列表 × 字号阶梯与间距节奏」，Then 逐项登记落盘（每行引既有 token 或登记豁免——零临场选型）；viewer-title 与正文标题字阶映射衔接登记（倒挂发现：viewer-title 22px vs 正文 h1 23.1~26.4px——B1 候选在册）。
②Given 受控精修候选施工，When 触几何参数，Then 停该面+登记+上报（rig 三步标定条件义务——先测后改 [H-1]；状态色/阴影/透明度优先）；reader 三档常数（14/15/16）与行高四值零改动（±20% 标定面零触）。
③Given 精修完成，When 明暗双底+三档字号对照，Then 零漂移声明（rig 截图对照为零漂移证据）；行内族零退化（badge/徽标面零触）。
体感锚：长文阅读「层次一眼分明」，密排不挤、疏排不松（行业基线 [I-1]）。

**U04 动效规则表定稿与入场统一（v0.29.0）**：
①Given 规则表定稿落码，When 核对四类动效（入场·浮层/入场·内联/退场/hover/按压）矩阵，Then 触发面/时长 token/位移 token/缓动/语义全引既有 token（零新动效 token——C18 从简纪律 :232-234 [S-2]）；新面选型决策树与不做清单（spring/布局过渡/scroll-linked/退场状态机 [H-8]）登记。
②Given modal 族入场面审计，When 逐组件核对（12 组件口径/16 文件实读枚举），Then 入场动效统一性逐组件登记（读多改少零结构触；U06 残余面承载结论落台账）。
③Given 任一新增/对齐动效面，When reduced-motion 匹配态复测，Then 全局归零自动覆盖（:455 唯一媒体查询——零逐组件处理承诺复核 [S-2]）；只动 opacity/transform（合成层红线 :405 族先例 [H-1]）；animation both 填充终态=自然静态值。
④Given JS 动效面（OutlinePanel.tsx:66-67 matchMedia 条款），When 审计核对，Then 缺口登记在册（U04 承载或登记——iter-3 派发时编排者终裁）。
体感锚：开合/悬停/按压反馈节奏一致「有脾气但不出格」（Things 3 purposeful [H-6]）。

**Backlog 三件（U05/U06/U07）**：EARS 预登记见 prd §11.2（若未来裁定施工）——本 Spec 不锁定施工面，触发=双通道（rig 实证或用户痛点）。

### 9.3 双轨验收框架（体感+量化）

- **体感轨**：rig 走查（隔离 userData+种子库+960/1280 双宽度+明暗双底截图）+Nielsen 五启发式映射（本轮重点：用户控制与自由——U01 键盘可达；一致性与标准——U02 字形/U04 动效词族收敛；识别而非回忆——OBS-1 验证项搭车面）+用户视角体感走查（单人产品惯例：用户即美学把关人，每版发布前目检面）。
- **量化轨**（三指标，口径如实）：①布局/可达实测档——U01 键盘可达三处 Tab 落达布尔（3/3）/U02 字形收敛三站点 × 残留计数=0/U03 排印台账登记覆盖率 100% 或逐格豁免——每迭代 rig 同参数复测入迭代笔记；②回归零退化——每迭代 typecheck+vitest 全绿（2317 基线零弱化）+受保护计数零漂移+P0 NEW=0（机械口径六路核验先例 [H-1]）；③OBS-1 验证项——palette 取消置顶点击路径落达布尔（每迭代 rig 搭车复测——§8.1 在册）。

## 10. 边界与约束

- **状态边界**（prd §12 要旨）：空态=U01 承载面零空态新增（条目面既有；如新增承载面接 EmptyState 体系 C16 先例——文案简体中文+行动引导禁模板味 [I-1]）；错误族零新增（本轮零 IPC/零存储面；U01 键盘承载失败降级=鼠标流零影响防御式）；加载态零改动（U04 审计如触 loading 面仅登记不施工）；边界值=960/1024/1280 三档窗口+U01 嵌套结构三面（button-in-button 回避）+U03 三档密度×字号三档交叉+U04 12 组件入场面逐格；并发=零数据写路径触碰+draft-guard 受保护面 8 例零弱化+U04 与 C120/C121 零退化；离线=全主题天然离线零外网行为；权限族零触碰；数据兼容=版本常量三枚零触+零新 prefs 键+零新 IPC+零新 MCP；可访问性=reduced-motion 全局自动生效+focus-visible 仅键盘面（鼠标面零 ring 噪音——:440 既有纪律）+U01 a11y 双通道不破坏（文本恒在 DOM）；暗色边界=本轮排期件暗色零改动（暗色覆盖分区零触发登记；U07 Backlog 若施工=COLOR_TOKENS 名单同步义务 tokens.test C14 守护 [S-2]）。
- **热区串行核验表**（prd §10.5 锁定）：global.css 三迭代 append-only 链（每迭代独占自己主题分区；token 分区 :11-361 全程零插入；EOF append 起点 :5611 链延续——ADR-23-02 八条：单写者/EOF 追加链/token 分区独占/边界冻结/注释平衡/双热区串行/守护单写者/违规处理）；OutlinePanel/HistoryPanel/StatusBar/SearchBar/TagBatchDialog=iter-1 独占；ViewerEditor=iter-2 只读；modal 族 12 Dialog=iter-3 消费面审计；**ItemList/store.ts/MarkdownEditor/CommandPalette/TabBar/tokens.test 全程零触碰**；分区归属切分细则（OQ-23-B）iter-1 派发前由架构师 contract-design 闭合。
- **发布纪律九步**（architecture §6+prd §10.4）：门禁复跑→version bump（单行 Edit+JSON 自验+deps 零触自证；0.26.1→0.27.0→0.28.0→0.29.0 三次）→CHANGELOG 条目（[0.26.x] 在册四要素体例：分区/台账/守护钉/基线数）→bump 后门禁复跑→构建（wrapper 口径+PATH 三件注入+构建窗内 src 零变动）→金丝雀 smoke（隔离 userData+PID-scoped taskkill 禁 /IM+真实配置 SHA256 对账）→产物三向对账（SHA256+大小+latest.yml sha512）→快照镜像（deliverables\expert-team-23\snapshots\iter-N，触碰面=镜像 diff 恰合声称修改集；零 git 回滚锚点）→**仅打包不装机**（装机需用户另行确认）。
- **红线汇总**：零新增依赖（runtime 9）/P0 三禁/零 git（快照=回滚锚点）/并发≤2（运行中+待回传，一次派发上限 2）/rig 金丝雀先验+PID-scoped/真实库零触达/受保护基线零弱化/反作弊五禁（删测试/弱化断言/裸 any/配置篡改/skip 全禁）/版本单调（0.26.1 hash 在册禁同版本换壳）/不信自报（成员自报一律编排者机械核验）。

## 11. 内嵌已知坑（开发派发时按技术栈指纹注入）

- **本轮五坑**（architecture §6）：**DEF-1**（global.css 注释 `*/` 提前闭合→解析器吞声明→16 枚 sm 图标 0×0 事故先例——本轮注释族施工为高危触面：注释文本规避相邻 `*/` 序列，通配记法空格分隔 :243-244 先例；守护=batch6:199-208 it10 openCount===closeCount :208）/vitest node 环境 require('electron') 返回字符串→vi.mock 工厂注入（pdf-export.test.ts:16-22 先例）/GitHub push 间歇不可达（非阻断）/版本单调（同版本二进制换壳禁止）/siyuan-sync-engine 并行负载 flaky（单跑复测确认非回归）。
- **环境坑**（沿往轮在册）：Git Bash taskkill /IM 被转义成路径（用 PID-scoped /PID /T /F 或 PowerShell Stop-Process）；PS 内联命令经 sh 引号/$ 展开必坏（落盘 .ps1 以 -File 执行）；.ps1 内避免中文字面量（PS5.1 按 GBK 读无 BOM UTF-8——正则用纯 ASCII）；中文写文件一律 Write/Edit 工具；**wc -l 不计无尾换行行**（TagBatchDialog 167 vs 168 口径差本轮实读先例——行数核验加尾字节检查）；vitest 需 PATH 前缀 `/e/tool/node-v26/node-v26.15.1-win-x64`。
- **rig 坑**（沿往轮+本轮新增）：合成 input 事件不触发 onChange（须 Input.insertText）；**键盘三元组**（Enter=rawKeyDown+char('\r')+keyUp；Space=rawKeyDown(' ')+keyUp——advisory-5，U01 验收注入面）；occluded 窗口定时器节流（setFocusEmulationEnabled+bringToFront）；单实例锁下第二实例秒退（残留态假绿）；renderer window.close() 绕过主进程拦截（须 WM_CLOSE）；终态按钮点击即销毁渲染层（evaluate 挂死须竞态超时）；evalJS 禁 node 变量简写；信封 {ok,data} 解包；后置 walk DRIFT 伪影→零触判定用双根 mtime-in-window 扫描。
- **项目坑**（沿往轮）：守护编号以文件头注实读为权威（任务书简写漂移先例）；测试计数以 it() 机械计数为权威（自报数字一律机械核验）；并发轮次全量重跑须错峰；守护钉期望值全部溯源契约文档而非实现返回值；字面量钉碰撞首选 literal-stable 消解次选受控更新；**行号漂移重锚纪律**（本轮实读先例：viewer padding :1134→:1135；:2488 注释词族漂移——派发书行号一律以施工当日实读为准）。
- **设计侧注意**（沿往轮+本轮）：密度≠字号（:978-981 头注——密度只动间距族结构 token）；行高四值联动义务（行几何变化→rig 重标定）；global.css 分区单写者（ADR-23-02）；title/词族 verbatim 面；overlayOpen 层序纪律；badge-enc/badge-lock 独立类名先例；reduced-motion 全局归零对新面自动生效；无障碍豁免在册面（badge-video 4.45/badge-lock 4.15——et22 豁免登记，本轮零对比度施工面不重评，Phase 4 复评义务）。

## 12. 端到端验证步骤（Phase 4 执行；rig 隔离纪律全程）

```bash
# 0. 基线（每迭代开工第一步，实跑记录）：vitest 全量计数（2317 起点只增）+ tsc --noEmit exit 0
#    PATH="/e/tool/node-v26/node-v26.15.1-win-x64:$PATH" npm test
# 1. 构建：npm run build（build:mcp esbuild 先行→dist-mcp/bin.js；electron-vite 三束）
# 2. 启动冒烟：--user-data-dir=Temp\kb-smoke-02X\userdata 金丝雀隔离 + --disable-features=CalculateNativeWinOcclusion
#    窗口标题「本地知识库」在位；PE 版本资源+asar 内 package.json 版本面核验
#    真实配置 %APPDATA%\local-knowledge-base\config.json SHA256 前后对账全等
#    收尾：PID 定点 taskkill /PID x /T /F（禁 /IM）+ 金丝雀目录清理
# 3. 核心成功流（按迭代）：
#    iter-1 (v0.27.0)：键盘三元组 rig 复测——大纲/历史/状态栏三处 Tab 落达+Enter/Space 激活布尔（目标 3/3）；
#                      字形三站点 × 文本残留计数=0（search-clear/search-chip-x/bulk-chip-remove）；
#                      鼠标流零退化对照（click/stopPropagation/title verbatim）；命中区/对齐/行高零布局漂移（rig 同参数）；
#                      :2488 注释就地同步（可选项）复核+DEF-1 注释平衡钉过
#    iter-2 (v0.28.0)：排印台账逐项登记对账（覆盖率 100% 或逐格豁免）；viewer-title/正文层级映射登记（倒挂发现在册）；
#                      精修候选几何面=零触声明或 rig 三步标定证据；reader 三档+行高四值零改动对照；
#                      明暗双底+三档字号对照截图零漂移声明；badge/徽标面零触复核
#    iter-3 (v0.29.0)：规则表四类动效矩阵全引既有 token 对账（零新增 token 声明）；12 组件入场审计台账逐格；
#                      reduced-motion 全局归零复测（模拟媒体设置→动效归零）；OutlinePanel:66-67 JS 面条款登记核对；
#                      开合/悬停/按压节奏对照截图；mask 族 16 文件枚举口径差披露复核
# 4. 每迭代搭车：OBS-1 palette 取消置顶点击路径落达布尔复测（三迭代各一次——§8.1 在册）
# 5. MCP 双端同源回环：本轮零 MCP 增量——回归即可（18 工具）
# 6. 真实库零触达终审：E:\tool\zsk 与 data 联接双根 mtime-in-window 扫描零命中（337 条目口径先例）
# 7. 打包核验（每迭代九步流程 5-9）：setup/portable SHA256+大小+latest.yml sha512 三向对账全等；
#    快照镜像 deliverables\expert-team-23\snapshots\iter-N（触碰面=镜像 diff 恰合声称修改集）；仅打包不装机
```

## 13. 变更记录

| 日期 | 章节 | 变更 | 依据 | 裁定人 |
|---|---|---|---|---|
| 2026-12-25 | 全篇 | 初版生成（Phase 1.5） | prd.md+architecture.md+uiux.md 三文档门禁 PASS+一致性检查 PASS；ADR-23-01/02；OPEN-DECISIONS §一~§五（代理裁定待用户复核在册） | 编排者（自动推进，无需用户介入） |

---

> **Spec 锁定声明**：开发以本 Spec 为唯一依据；变更走「小改/大改」判定流程（team-lead.md）——小改=分区内/台账内/零契约面移动（编排者登记）；大改=契约面移动/范围变化/受保护面弱化（编排者+用户复核）。来源：三文档+ADR-23-01/02+OPEN-DECISIONS §一~§五（代理裁定 10 项待用户复核在册：定调三问/OQ1/OQ3/OQ6/OQ7/依赖序/advisory-1 等）。
> 生成：编排者（Phase 1.5 自动推进）· expert-team-23 · 2026-12-25