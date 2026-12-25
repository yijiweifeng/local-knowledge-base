# 契约面与详细设计 — LocalKnowledgeBase 高级感+易用性 UI 迭代专项（expert-team-23 Phase 2 波次 1 架构师线）

- 角色：高见远（首席架构师，MVP 开发专家团）
- 日期：2026-12-25
- 性质：设计细化——src/ 全只读零改动（本轮未写 src/ 任何文件；Phase 3 才施工）；真实库 E:\tool\zsk 与其 data 联接零触达；零 git；产物仅落 deliverables 目录。本文 = expert-team-23 Phase 2 波次 1 契约设计唯一交接依据，三大件：§1 OQ-23-B 闭合（global.css 分区归属切分细则——iter-1 派发前硬前置门禁件）/ §2 batch7 守护钉接线方案（契约面接线方案——实际测试代码归 QA Phase 2 波次 2）/ §3 热区串行执行表。
- 输入基线（全部当日实读）：spec.md（216 行，Phase 1.5 唯一契约依据——§5 契约面/§7 视图注册表/§8 设计 Token/§10 边界）/ architecture.md（287 行，Phase 1 本线产出——§1 实数锚点/§3 热区地图/§6 五坑）/ ADR-23-02（热区治理八条）/ prd.md §10.5（热区串行核验表）/ et22 contract-design.md（436 行，分区切分细则与守护接线先例模板——§1.2 归属表/§1.3 单写者细则/§5.1-§5.4 接线体例承用）。
- 锚点纪律：全部现状断言挂 file:line，一律 2026-12-25 当日源码实读重锚（行号漂移坑在册——本轮先例 :1134→:1135 viewer padding / :2488 注释词族漂移；历史文档行号仅参照）。计数以机械 grep/wc 为准不沿用手抄数（wc -l 不计无尾换行行——本轮两实例在册：TagBatchDialog 167 vs 168 / batch6-contract-guards wc 209 vs 内容 210 行尾字节 0x3b）。判读性表述标「判读/建议」。
- P0 合规声明：本文不含 emoji 功能图标（图标面纪律 = icon-paths 30 名锁定，U02 用既有 Icon x——icon-paths-core.ts:117）；不含紫粉渐变方案；不含模板味占位文案。
- 与设计师线零交叉：本文落盘 docs/，设计师落盘 design/（波次 1 双并发目录正交）。OQ2/OQ4/OQ5 终裁权在设计师（设计侧答案「双层面分工/两级案/草案基线+四项复核」已闭合——DECISION-LOG 在册），本文只给技术面事实与接线锚。
- Cognee 检索披露：三类检索命中在册——①主题 recall（分区归属切分/守护钉接线/热区单写者/注释平衡 DEF-1）命中 et22 架构评估轮/DEF-1 修复轮/QA 轮记录；②避坑 CHUNKS_LEXICAL（分区 append 切分守护）命中 :1134→:1135 漂移/:2488 词族漂移/rig 键盘三元组假阴性/it( 宽松 grep 计数漂移四坑；③守护钉接线专项命中 batch6 it8 段切片锚先例/反作弊五禁/期望值溯源契约纪律。全部与本任务技术栈直接相关，已纳入本文规则。

---

## §1 OQ-23-B 闭合——global.css 分区归属切分细则（iter-1 派发前硬前置门禁件）

> OQ-23-B 登记面：OPEN-DECISIONS.md:31（架构师 §3.2 行——「迭代排期确定后按主题归属出具分区切分表」，Resolves When = iter-1 派发前）；DECISION-LOG 在册「OQ-23-B 分区切分细则移交 Phase 2 架构师 contract-design（iter-1 派发前硬前置）」。本文 §1 = 该 OQ 解决产出（et22 OD-2 解决面同构先例——contract-design §8.3 末行体例）。

### 1.1 十四分区标记实读清单（grep '====' 当日机械核验；global.css 总行数 wc -l = 5611 实读复核）

| # | 行号 | 标记内容（头注摘要——当日实读/架构 §1.4 在册转承） | 结构归属 |
|---|---|---|---|
| 1 | :11 | 设计 token 分区（唯一允许字面量视觉参数的区域）——开始标记 | token 分区边界（冻结） |
| 2 | :361 | token 分区结束——结束标记 | token 分区边界（冻结） |
| 3 | :462 | 微交互分区（0.11.0 批次 4 C18，设计 1.8.1/1.8.2）——头注 :462-468：三枚 keyframes（只动 opacity/transform——合成层动画红线）+ 按压反馈两枚 + reduced-motion 自动覆盖 + 大列表无 stagger | 特性分区（头注冻结） |
| 4 | :1170 | 空态统一分区（0.11.0 批次 4 C16，设计 1.7.1；0.17.0 批 1 C110 图标改型） | 特性分区 |
| 5 | :3698 | 属性分区（0.17.0 批 1 C83；DESIGN §3 阅读区 · 属性分区 / 提示词 3） | 特性分区 |
| 6 | :3909 | C92 摘录式摘要（0.17.0 批次 1；DESIGN §5 —— 只增不改：标注词族 + reduced-motion 全局归零规则自动覆盖零逐组件处理） | 特性分区 |
| 7 | :3960 | C85 日历视图（0.18.0 批 2；DESIGN §1.2/§1.5/§1.7 —— append-only 零改动；暗色 [data-theme=dark] 色 token 覆盖自动适配零单独调校） | 特性分区 |
| 8 | :4150 | C84 数据库轻量视图（0.18.0 批 2 iter-2；DESIGN §2.2-§2.9；零单独调校零暗色分区改动；Icon 零使用本层——密度纪律全文本形态） | 特性分区 |
| 9 | :4382 | C87 文内查询块（0.18.0 批 2 iter-3；DESIGN §3.2-§3.8；豁免族在册） | 特性分区 |
| 10 | :4487 | C86 块级引用与嵌入（0.18.0 批 2 iter-4；DESIGN §4.2-§4.9） | 特性分区 |
| 11 | :4553 | C108 模板斜杠菜单（0.18.0 批 2 iter-5；DESIGN §5.1-§5.8；既有族零新类；窄窗 §5.8 收敛规则） | 特性分区 |
| 12 | :4616 | C95 AI 问答面板（0.19.0 批 3；DESIGN §2 —— 全部消费既有 token 零新增；同槽位 z-45 互斥族） | 特性分区 |
| 13 | :4835 | C96 AI 选区处理（0.19.0 批 3 iter-3；DESIGN §3 —— 全部消费既有 token；max-height 40vh slash-menu 同阶） | 特性分区 |
| 14 | :5262 | expert-team-21 iter-4 C99/C116 TabBar 标签条 + 分屏双 pane（motion 零新 z-index；append-only 追加位纪律——token 分区零插入、既有规则零改动） | 特性分区（上轮资产） |

结构判读（判读）：:11/:361 为 token 分区成对边界标记（tokens.test.ts:145-148 以「分区开始/结束」标记 split toHaveLength(2) 钉边界唯一性——守护件当日实读在位）；:362-461 为基础区（阅读字号档位覆盖 :363 起 / reset / 过渡族五属性 :445-453 / reduced-motion 全局归零 :455-460 / :focus-visible 全局规则 :440-443）；:462-5422 为特性分区与正文区——数十个 ---- 小节承载组件族（本轮热区关键小节当日实读行号：布局骨架 :484 / 搜索栏 :536 / 按钮 :611 / 侧栏 :705 / 条目列表 :958 / 徽标与标签 :1075 / 阅读编辑区 :1130 / Markdown 排版 :1300 / 编辑器 :1525 / 弹窗 :1617 / 视频保存 :1708 / 状态栏 :1833 / 思源同步 :1898 / 批量操作 :2112 / 命令面板 :2281 / 置顶与最近 :2389 / 大纲与折叠 :2428 / 焦点模式 :2524 / 悬浮预览 :2543 / 双向链接 :2610 / 本地版本历史 :2718 / 高级过滤 :2948 / 最近搜索下拉 :2958 / 列表排序 :3242 / 图片放大 :3274 / 文内搜索 :3332 / 命中预览 :3491 / 快速收集 :3586 / 全局收集窗 :3621 / 重命名确认 :3667）；:5046/:5078/:5143 = expert-team-21 三迭代追加位小节；:5423-5611 = expert-team-22 五迭代追加分区（:5423 iter-1 / :5434 iter-2 / :5455 iter-3 / :5532 iter-4 / :5572-5611 iter-5——链上末件 = iter-5 U05 分区，当日实读头注在位）。EOF 追加位 = :5611 之后（§1.3）。

### 1.2 三迭代 append 写面归属表（OQ-23-B 核心产出——每迭代派发书归属声明引用面）

| 分区面 | 位置（当日实读） | iter-1 U01+U02（v0.27.0） | iter-2 U03（v0.28.0） | iter-3 U04（v0.29.0） | 归属形态 |
|---|---|---|---|---|---|
| token 分区 :root | :12-250（124 枚行首口径——§1.4） | 零写 | 零写 | 零写 | **三迭代共同零写面**（零插入 = spec §8 锁定执行形态；独占制休眠——未来 token 需求单点合入裁定，§1.4） |
| 暗色覆盖分区 | :252-360（头注 :252-258 + [data-theme="dark"] :259-360，67 枚行首口径） | 零写（零触发登记） | 零写（同左） | 零写（同左） | 零触发登记面（spec §5 主题三态机制行；U07 Backlog 面——本轮排期件暗色零改动） |
| 边界标记 | :11 / :361 | 冻结 | 冻结 | 冻结 | 三迭代零改动（tokens.test:145-148 守护件 + ADR-23-02 §4） |
| 过渡族/reduced-motion 锚 | :445-460（过渡五属性 :445-453 + reduced-motion :455-460） | 读 | 读 | 读（reduced-motion 自动覆盖承诺复核面——spec §9.2 U04③） | 锚点冻结（ADR-23-02 §4） |
| 微交互分区 | :462-535（头注 :462-468 冻结；keyframes 三枚 :470-472；按压反馈 :475-482——架构 §1.4 在册） | 读 | 读 | 读（规则表引既有 kb-* 词族零写——iter-3 规则表全引既有 token） | 头注冻结 + 零写默认 |
| 正文区小节族 | :469-5422（数十 ---- 小节——§1.1 清单） | 读（搜索栏 :536 族 .search-clear :590-609 / 大纲 :2428 族 .outline-item :2459-2501 / 状态栏 :1833 族 .status-video-task :1863 / 批量操作 :2112 族 .bulk-chip-remove :2257 / 高级过滤 :2948 族 .search-chip-x :3115） | 读（阅读编辑区 :1130 族 .viewer :1132-1138 / viewer-title :1239 / Markdown 排版 :1300 族 .markdown-body :1302-1391） | 读（弹窗 :1617 族 .modal-mask :1619-1631 + .modal :1632-1643） | 冻结只读面（新规则落追加分区——CSS 级联后写优先承载，ADR-23-02 §2） |
| :2488 注释漂移面 | :2488（.outline-collapse-btn 头注「▾ 展开态 / ‣ 折叠态字符」词族 vs TSX 侧 Icon 收敛自证 OutlinePanel.tsx:7/:98-100） | **可选就地同书面**（advisory-1 编排者核准——append-only 例外显式授权面；零级联零行为变化；仅注释文本，DEF-1 注释平衡自验仍须过） | — | — | 显式授权例外面（默认 = 漂移登记待裁——Cognee 坑 2 先例口径「中缝注释修复属 append-only 例外须显式授权」） |
| et21/et22 追加分区 | :5046/:5078/:5143（et21）+ :5423-5611（et22 五迭代） | 读 | 读 | 读 | 上轮资产零写（et22 iter-4 头注「既有规则零改动」纪律承用） |
| **iter-1 追加分区** | 新增（EOF :5612 起首段） | **独占写**（交互面焦点/字形族——头注「expert-team-23 iter-1 U01+U02 交互面工艺收敛主题分区」；承载面 = 三承载面焦点族复核登记 + 字形族规则 + :440-443 全局焦点环自动承载声明；规则细节归 DESIGN.md 设计师线） | — | — | 新建分区（append-only——链首件） |
| **iter-2 追加分区** | 新增（EOF，iter-1 分区后） | — | **独占写**（排印台账注释族——头注「expert-team-23 iter-2 U03 阅读区排印层级精细化主题分区」；承载面 = 字阶与间距节奏台账注释族 + 倒挂发现登记 + 受控精修候选三类登记；默认零规则纯注释承载） | — | 新建分区（链第二件） |
| **iter-3 追加分区** | 新增（EOF，iter-2 分区后） | — | — | **独占写**（motion 规则表注释族——头注「expert-team-23 iter-3 U04 动效规则表定稿与入场统一主题分区」；承载面 = 四类动效矩阵 + 选型决策树 + 不做清单注释族；全引既有 token 零新增） | 新建分区（链末件） |

### 1.3 EOF append 链规则（起点 :5611 实读复核）+ 边界冻结面清单

**起点复核（当日机械核验）**：wc -l = 5611；EOF 尾部 = et22 iter-5 U05 分区头注注释（:5572-5611）；尾字节 = 0a（有尾换行）——**追加起点 = :5612（新行第 1 行）**，链上末件 = et22 iter-5 分区（ADR-23-02 §2 在册「当前追加起点 = global.css:5611 之后」复核成立零漂移）。

**链规则五件**：

1. **链序 = 串行三节**：iter-1 → iter-2 → iter-3（prd §10.5 任务书硬约束「三迭代全串行」）；每节追加分区落上一节分区 EOF 之后——物理写序由编排层承载（零 git 无合并机制——ADR-23-02 负面后果第 3 条）。
2. **头注格式先例**（et22 实读格式模板——:5423-5428/:5532-5545/:5572-5574 逐字要素集）：「/* ---- expert-team-23 iter-N <主题名> 主题分区（append-only——contract-design §1.2 归属表；上一迭代分区（上方）零触；边界标记 token 分区开始/结束冻结） ---- */」——四要素：归属声明 / 上分区零触声明 / 边界冻结声明 / append-only 纪律；头注内可承载本迭代设计锚引用（DESIGN.md 章节号）与纪律声明（零新 token/零新图标名/零几何触等）。
3. **既有分区零改动默认姿态**：:11-5611 全部面零改动；新规则靠 CSS 级联后写优先承载（ADR-23-02 §2）——追加分区选择器复述既有类名属合法承载形态（et22 iter-4 .tab-bar-split 先例——:5532 头注「选择器复述既有类名——现状基线读参照零写」纪律）。
4. **例外面显式授权制**：中缝写入面（如 :2488 注释同步）= append-only 例外，须显式授权登记（advisory-1 先例——DECISION-LOG「核准为 iter-1 派发书可选项待用户复核」）；默认 = 漂移登记待裁，不得临场施工。
5. **注释平衡纪律全程**（ADR-23-02 §5 + DEF-1 注入）：追加分区头注与注释族施工严禁注释文本内出现相邻 */ 序列；通配记法空格分隔（:243「--motion-* / --layout-*」现行修复面先例——当日实读在位）；每迭代门禁复跑 batch6 it10（:199-209，断言 :208）全绿为放行判据（§2.3 面 1）。

**边界冻结面清单（完整版——三迭代零改动面）**：

| 冻结面 | 行号 | 守护承载 |
|---|---|---|
| token 分区开始标记 | :11 | tokens.test:145-148 split 唯一性 + ADR-23-02 §4 |
| token 分区结束标记 | :361 | 同上 |
| 过渡族五属性 + reduced-motion 全局归零 | :445-460 | ADR-23-02 §4 锚点冻结；iter-3 复核承诺面（读） |
| 微交互分区头注（合成层红线登记） | :462-468 | ADR-23-02 §4；spec §9.2 U04③「合成层红线 :405 族先例」之当日重锚面（:405 = et22 历史行号——现面 :462-468，漂移重锚登记 §4.1） |
| DEF-1 修复面注释族 | :243-246（空格分隔口径 :243 + icon-size 豁免注释 :243-246 + 三档 token :247-249） | 施工参照面零改动；batch6 it10 计数钉守护 |

### 1.4 token 分区独占制执行面（:11-361——本轮执行形态 = 三迭代共同零写）

- **范围**：:11-361 = 开始标记 :11 + :root 块 :12-250（:250 = :root 闭括号当日实读）+ 暗色头注 :252-258 + [data-theme="dark"] 覆盖 :259-360（:259 = 选择器行、:360 = 闭括号当日实读）+ 结束标记 :361。
- **本轮执行形态**：三迭代共同零写（spec §8「token 分区 :12-250 全程零插入（受控例外零启用）」+ prd §10.5「token 分区零插入」+ 编排者核验在册「本轮组合全程 token 分区零插入——地基供给前提不成立」OPEN-DECISIONS:53）——**独占制休眠**：无任何迭代持有独占写权，「零插入」即执行面；ADR-23-02 §3 独占制的组织意义（防多人扩 token 致 COLOR_TOKENS 暗色名单 23 名失同步）本轮以「全程零插入」达成。
- **计数口径披露（当日机械复证——batch7 计数钉口径锁定依据）**：
  - 行首 -- 声明行口径（grep -cE '^\s*--'）：:root = **124** / 暗色 = **67**——与架构 §1.1 机械口径精确一致（spec §4/§5 沿引值）；
  - 严格声明口径（--name: 冒号模式）：:root = 114 / 暗色 = 66——差异根因两类当日定位：①数字名 token 7 枚（正则 [a-zA-Z-] 盲区）：--radius-2xs :117 / --font-size-2xl :190 / --space-3xs :210 / --space-2xs :211 / --space-2xl :217 / --space-3xl :218 / --space-4xl :219；②注释续行（行首空白+-- 开头但非声明）：:root 3 行（:162/--accent-deep 对比度登记续行、:166/--accent 等值红线登记续行、:196/--font-display 纪律登记续行）+ 暗色豁免登记注释续行 1 行（:354-359 族「--reader-font-size 家族…」行）。
  - 严格声明口径真值 = 行首口径 124 − 注释续行 3 = **121**（:root）/ 67 − 1 = **66**（暗色）。两口径均登记在册；本文与 batch7 计数钉建议采用**行首口径 124/67**（与架构 §1.1 机械口径一致——口径定义须写进 batch7 头注，§2.3 面 4）。
- **未来 token 需求流程**（独占制休眠启用条件）：新 token 需求 = 向「视觉 token 层深化」主题迭代提需求单点合入（ADR-23-02 §3）；本轮受控例外零启用（et22 --font-body 单 token 增补先例不援引——spec §8 明文）；若启用须 COLOR_TOKENS 名单同步 +1 行（tokens.test:260 防漏调校断言自动拦截）+ 暗色覆盖分区同步（本轮暗色零触发登记面打破须独立裁定）。

### 1.5 切分冲突/违规处理规则（ADR-23-02 八条落地——每迭代可写面/禁写面逐区明示表）

**逐迭代可写面/禁写面切分表（派发书注入面——门禁核验基准）**：

| 面 | iter-1 | iter-2 | iter-3 | 规则依据 |
|---|---|---|---|---|
| global.css 本迭代追加分区 | 可写（EOF :5612 起首段） | 可写（iter-1 分区后） | 可写（iter-2 分区后） | ADR-23-02 §2 + §1.2 表 |
| global.css 既有分区（:11-5611 全部面） | 禁写（读参照；唯一例外 = :2488 可选面显式授权） | 禁写 | 禁写 | ADR-23-02 §2 既有分区零改动默认姿态 |
| token 分区 :11-361 | 禁（零插入） | 禁 | 禁 | spec §8 + ADR-23-02 §3（§1.4 执行面） |
| 边界冻结面（:11/:361/:445-460/:462-468） | 禁（冻结） | 禁 | 禁 | ADR-23-02 §4 + §1.3 清单 |
| OutlinePanel/HistoryPanel/StatusBar/SearchBar/TagBatchDialog 五 TSX | **独占可写** | 禁（零触） | 禁（零触） | prd §10.5 单迭代独占 + §3.1 表 |
| ViewerEditor.tsx | 禁 | 只读审计（零 TSX 触——样式全在 global.css） | 禁 | spec §7 iter-2 行 |
| modal 族（12 组件口径/实读 18 文件枚举——§4.1 披露 1） | 禁（TagBatchDialog 例外 = iter-1 独占 U02 面） | 禁 | 消费面审计（读多改少零结构触） | spec §7 iter-3 行 |
| 零触碰清单（§3.2 十件） | 全程禁 | 全程禁 | 全程禁 | prd §10.5 + spec §3/§7 |
| batch6-contract-guards.test.ts | 禁（冻结 it1-it10） | 禁 | 禁 | ADR-23-02 §7 |
| batch7-contract-guards.test.ts（新建） | 可写（it1-it3——单写者） | 可写（it4-it5——写者随迭代切换） | 可写（it6-it7） | ADR-23-02 §7 守护文件单写者 + append-only |
| deliverables 台账面 | 可写（iter-1 台账：rig 三元组记录 + 字形三站点对账） | 可写（排印台账） | 可写（动效规则表 + mask 审计台账） | spec §7 审计台账行（docs/design 结构沿 et22） |

**冲突处理与违规处置流程（ADR-23-02 §8 落地）**：

1. **施工预检（每迭代派发书注入）**：派发书声明本迭代分区归属表（引用 §1.2 表行）+ 五组件锁面 + 零触碰清单 + DEF-1 注入 + 行号重锚纪律——开工前完成（ADR-23-02 §8 施工预检纪律）。
2. **串行默认（推荐形态）**：三迭代全串行（任务书硬约束）时单写者制自动满足（任一时刻仅一个迭代活跃，EOF 追加位唯一）——本轮排期即此形态（prd §10.5 核验表「三迭代全串行、每迭代独占热区」）。
3. **分区正交并行（唯一安全形态——工期极端压力时启用，判读：本轮不建议）**：两迭代 global.css 写入面文本不相交（本轮三迭代追加分区各占独立 EOF 段——文本天然不相交）+ 分区头注登记归属；**硬前置 = 编排层写序串行**（A 完成写入+快照锚定后 B 方可写入——零 git 无分支合并，快照=回滚锚点是事后机制非并发安全网；ADR-23-02 负面后果第 3 条 + et22 contract-design §1.3 规则 3 先例）。本轮不启用理由（判读）：①iter-3 规则表消费前序全词族面（依赖链）；②组件面虽正交但 global.css 单点 + 台账依赖使并行收益有限。
4. **核验方法（门禁执行面）**：镜像 diff 恰合归属声明（快照镜像 deliverables\expert-team-23\snapshots\iter-N——触碰面 = 镜像 diff 恰合声称修改集）+ **分区段切片锚**（batch6 it8 :167-171 indexOf 切片先例——防既有面全文件锚污染假绿：如既有 :1630 已有 animation 面，全文件 toMatch 不可靠，段切片后断言）+ 守护面镜像 cmp IDENTICAL（§2.4）。
5. **违规处置**：跨分区写入 = 文件级冲突高危面——镜像 diff 检出超归属写入面 = 违规打回，按「小改/大改」判定流程处置（team-lead.md 体例——契约面移动/受保护面弱化 = 大改；分区内/台账内零契约面移动 = 小改编排者登记）。快照 = 回滚锚点（零 git——六轮镜像先例）。

---

## §2 batch7 守护钉接线方案（canary 族——契约面接线方案；实际测试代码 = QA Phase 2 波次 2 承载）

> 职责边界声明：本节只出**契约面接线方案**（接线锚 + 期望值溯源 + 断言形态建议）；测试代码落码归 QA 波次 2。期望值一律溯源契约文档（spec §9 EARS/prd §11.2/OQ 裁定/契约面现值）而非实现返回值（反作弊禁④——batch6 it6 :142-144 注释先例逐字「期望值溯源 spec §5 契约面反作弊禁④纪律」承用）。

### 2.1 接线文件命名与落位建议（沿 batch4/5/6 族体例）

| 件 | 建议 | 依据 |
|---|---|---|
| 文件名 | `batch7-contract-guards.test.ts` | ADR-23-02 §7 + 架构 §3.3 建议①（batch6 冻结先例同构——et22 batch5 冻结 13 例先例） |
| 落位 | `src/shared/__tests__/` | batch1/3/4/5/6-contract-guards 全族同落位（batch6 :53-54 路径基先例：SRC = join(HERE, '..','..') = src 根——读 renderer 文件经 join(SRC, 'renderer', ...)） |
| batch6 处置 | 冻结 it1-it10 零触（DEF-1 it10 :199-209 全局钉承载面保留） | ADR-23-02 §7；batch5 :1-5 冻结纪律先例 |
| 头注登记链 | 沿 batch6 :1-46 体例：职责逐条登记（每 it 归属迭代+契约面溯源）/ 红绿相位（施工序「源码施工先行+测试落码即绿」先例 :29-33）/ 碰撞面预登记 / 零重复钉声明 / 零真实网络声明 | batch5 :1-12 + batch6 :1-46 双先例；append-only 零 skip 零 todo（反作弊禁⑤「红相位以台账登记承载」面） |
| 单写者纪律 | batch7 文件写者随迭代切换（iter-1 it1-it3 → iter-2 it4-it5 → iter-3 it6-it7）；逐迭代 describe 只增追加零触前迭代 it | ADR-23-02 §7 + batch6 逐迭代 describe 分块先例（:56/:98/:124/:162/:180/:199） |
| it 编号建议 | it1-it3 = iter-1 / it4-it5 = iter-2 / it6-it7 = iter-3（编号 = 落位序，头注登记 iter 归属） | batch6 it1-3/it4-5/it6-7 分族先例同构 |

### 2.2 每迭代契约面接线表（itX 落位 × 接线锚 × 期望值溯源）

| 迭代 | it 落位 | 契约面（钉什么） | 接线锚建议（文件 + 断言形态） | 期望值溯源（契约文档，非实现返回值） |
|---|---|---|---|---|
| iter-1 | it1 键盘语义承载三承载面 canary | 三承载面语义属性存在性 + 事件绑定存在性 + 行为锚零变化（§2.3 面 3） | OutlinePanel.tsx/HistoryPanel.tsx/StatusBar.tsx readFile + toMatch/toContain——语义属性族（role/tabIndex/onKeyDown 或 OQ2 终裁形态族）+ jumpTo/selectEntry/onClick 既有字面量在位 | spec §9.2 U01①②③④ + prd §15 OQ2（形态 = 设计师终裁——「双层面分工」答案在册；字面量定稿随派发书，宽松锚登记 batch6 it1 :63-64 先例） |
| iter-1 | it2 字形三站点 Icon x 落位 | 三站点按钮内 Icon name="x" 存在 + 文本 × 残留计数=0 + 词族 verbatim 零改动（§2.3 面 2） | SearchBar.tsx/TagBatchDialog.tsx readFile + toContain/toMatch——三站点 button 段 Icon x 锚 + 段内 × 字符缺席断言 + title/aria-label 既有字面量在位 | spec §9.2 U02⑤⑥ + prd §11.2 U02 + icon-paths-core.ts:117（'x' 既有名——零新图标名 spec §5）+ Icon.tsx:14-17（a11y 双模契约） |
| iter-1 | it3 分区归属 + token 零插入自证 | iter-1 追加分区头注在位 + token 分区零插入 + DEF-1 零重复钉声明（§2.3 面 1/面 4） | global.css readFile + toContain 'expert-team-23 iter-1'（头注钉 batch6 :75-76 先例）+ token 声明计数口径钉（口径锁定 §2.3 面 4）+ 声明式零重复钉注释 | spec §8 硬纪律 + prd §10.5 + ADR-23-02 §2/§5 + batch6 it2 :75-76 头注钉先例 |
| iter-2 | it4 排印台账分区落位 | iter-2 追加分区头注在位 + 台账注释族段落锚 + 台账文档在位（§2.3 面 5） | global.css readFile + toContain 'expert-team-23 iter-2' + 台账词族宽松锚（h1/代码块/表格/引用/列表族——字面量定稿随 DESIGN.md）+ deliverables 台账文档 readFile 在位 + 段落 toContain | spec §9.2 U03①（覆盖率 100% 或逐格豁免）+ §7 iter-2 行 + prd §11.2 U03 |
| iter-2 | it5 ViewerEditor 零触 + 常数零改自证 | ViewerEditor 零 TSX 触声明面 + 行高四常量/reader 三档零改动 | constants.ts readFile（:274-276/:280 四常量字面量 64/108/116/26 在位）+ ViewerEditor 镜像声明（mtime/cmp 自证体例——零触判定双根扫描承载，单测面零断言或声明式登记） | spec §7 ViewerEditor 行 + §9.2 U03②（reader 三档 14/15/16 与行高四值零改动）+ constants.ts:274-280 契约现值 |
| iter-3 | it6 动效规则表落位 | iter-3 追加分区头注在位 + 规则表 token 引用面 + 零新动效 token + reduced-motion 锚零触（§2.3 面 4 延伸） | global.css readFile + toContain 'expert-team-23 iter-3' + 规则表段切片锚（:5572 后段——batch6 it8 :167-171 切片先例）+ 动效 token 族七枚计数常量（:229-238 面零新增）+ :455-460 锚在位声明 | spec §9.2 U04①③ + §8 iter-3 行（七枚既有 token——C18 从简纪律 :232-234）+ prd §11.2 U04 |
| iter-3 | it7 mask 审计台账 + JS 面登记 | 审计台账在位 + mask 枚举口径登记（18 文件实读枚举）+ OutlinePanel:66-67 JS 面登记在册（零 TSX 触声明） | deliverables 审计台账 readFile 在位 + OutlinePanel.tsx readFile（matchMedia 条款 :66-67 既有字面量在位——登记面零触声明）+ 枚举口径登记声明 | spec §7 iter-3 行（12 组件口径/实读枚举口径差披露——审计台账用实读枚举）+ §9.2 U04②④ + prd §11.2 U04 |

### 2.3 六候选面接线锚详解

**面 1：DEF-1 注释平衡（batch6 it10 先例承载——batch7 零重复钉）**

- 既有钉实读：batch6-contract-guards.test.ts:199-209——describe :199（「批 6 DEF-1 修复轮契约守护」）/ it 标题 :200 / openCount :206（`css.split('/*').length - 1`）/ closeCount :207（`css.split('*/').length - 1`）/ 断言 :208（`expect(openCount).toBe(closeCount)`）/ 字符串内嵌处理指引 :203-205（误报 = 改写注释避开相邻序列勿拆钉；本轮预检内嵌面=0 在册）。
- batch7 处置：**零重复钉**（batch5 :5-6 纪律——it10 全局类级钉全程承载；每迭代门禁复跑 it10 全绿 = 放行判据——ADR-23-02 §5）。batch7 头注登记「DEF-1 高危触面注入声明 + it10 承载面零重复钉」（声明式承载，零断言）。
- 施工纪律注入（iter-2/iter-3 注释族 = 本轮高危触面——台账/规则表全注释承载）：注释文本严禁出现相邻 */ 序列；通配记法空格分隔（:243「--motion-* / --layout-*」先例当日实读在位）；台账内词族表述（如「h1-h6」）无此风险，凡涉及通配记法/正则示例/路径示例须预检相邻序列。
- 增强候选（advisory——判读归 QA）：分区段级注释平衡（每迭代追加分区段切片内 /* 与 */ 计数相等——本地化定位价值；默认 = it10 全局钉承载不重复）。

**面 2：× 文本残留计数=0（三站点——search-clear/search-chip-x/bulk-chip-remove）**

- 三站点当日实读锚：
  - 站点 1 SearchBar.tsx :244-254——button.search-clear（className :245 / title「清除搜索」:246 / onClick :247-250 / 文本 × :252）；
  - 站点 2 SearchBar.tsx :309-316——button.search-chip-x（className :310 / title「移除条件：{label}」:311 / onClick :312 / 文本 × :314；外层 span.search-chip :307）；
  - 站点 3 TagBatchDialog.tsx :136-142——button.bulk-chip-remove（className :137 / aria-label「移除标签 {tag}」:138 / onClick :139 / 文本 × :140；外层 span.tag-chip :134）。
- 断言形态建议：readFile 两文件 + 三站点 button JSX 段内 `<Icon name="x"` 存在（toContain/toMatch）+ 段内文本 × 字符缺席（残留计数=0——机械扫描口径：三站点 button 段 × 字符计数 = 0）+ 既有 title/aria-label 字面量在位（词族 verbatim 零改动——spec §5）。
- **口径澄清（QA 接线必读——防误报）**：残留计数 = 三站点移除按钮 × 字形。MediaPlayer.tsx:233「{s}×」为播放倍速数值记法（0.5×-2×），非移除字形，不在三站点范围零触碰——扫描口径若不限定三站点必误报（advisory-D 注入面）。全渲染层当日扫描佐证：× 字符组件面命中仅 MediaPlayer（倍速记法）+ SearchBar :252/:314 + TagBatchDialog :140（余为注释/文档记法）。
- 期望值溯源：spec §9.2 U02⑤「文本 × 字符残留计数=0」+ prd §11.2 U02（与 recent 单项删除同谱）+ icon-paths-core.ts:117（'x': { d: ['M18 6l-12 12', 'M6 6l12 12'] }——既有名零新增，IconName 编译期白名单 icon-paths.ts:97）。
- a11y 承载面披露（advisory-B——设计师 OQ2 终裁面，本文不代行裁定）：× 文本退场后可访问名承载 = 既有 title/aria-label 单通道——search-clear 仅 title / search-chip-x 仅 title / bulk-chip-remove 仅 aria-label（三站点属性形态当日实读不对称）。Icon 双模契约（Icon.tsx:14-17）：缺省装饰语义 aria-hidden="true"（需按钮文字或容器承载可访问名）；label 提供 → role="img" + aria-label + <title>（纯图标按钮 title+aria-label 双全之组件侧支撑）。文本 × 退场后若 Icon 取缺省装饰语义，三站点可访问名全赖既有属性单通道——是否补全双全属性 = 设计裁定面（spec §5「词族 verbatim 零改动」口径 = 既有属性零改动；新属性增补属设计决策——登记待裁）。

**面 3：键盘语义承载（三承载面——设计意图机械断言方案）**

- 断言思路：设计意图（Tab 落达 + Enter/Space 激活，等价既有鼠标语义）→ 机械断言三层 = **语义属性存在性 + 事件绑定存在性 + 行为锚零变化**。
- 承载面注册表（spec §7/OQ2 四承载面——当日实读锚全量）：
  - ① OutlinePanel.tsx——div.outline-item 元素跨度 :83-102（div :83 / onClick :87→jumpTo / span.outline-item-text :89 / button.outline-collapse-btn 嵌套 :90-101 / 闭 div :102）；行为锚 jumpTo :58-69（零变化——spec §9.2 U01①）；TSX 侧收敛自证 :7/:98-100（C110 Icon caret-right/chevron-down——CSS 侧 :2488 漂移对照面）；
  - ② HistoryPanel.tsx——div.history-item :141-149（onClick :144→selectEntry :96-107 等价语义）；条目内仅 span×3（:146-148）零 button 嵌套；还原钮 :155-157 与 diff 切换钮 :159-165（「收起对比」:164）居 history-preview-head 独立区（条目区外——承载改动零 button-in-button 生成面）；window.confirm :110-121（:111——OBS-10 只读零触面）；
  - ③ StatusBar.tsx——span.status-link :105-107（onClick :105→store.set shortcutHelpOpen）；
  - ④ StatusBar.tsx——span.status-video-task :57-72（onClick :58→videoSaverOpen；内嵌取消按钮 :60-70 stopPropagation :65——嵌套面有效性复核锚）。
  - 键盘缺口自证面：StatusBar.tsx:101-102 注释「span 可点击面键盘不可达 = status-video-task 同状况登记（构造侧 button 语义可承载——两面合法设计侧登记）」——OBS-9 在册缺口注释自证当日实读确认。
- 机械断言锚建议（形态待 OQ2 终裁——宽松锚+终裁字面量双轨）：语义属性存在性（role="button" 或终裁形态族——PRD OQ2 leaning「div+role+tabIndex+onKeyDown 最小改动面」在册）+ tabIndex 存在 + onKeyDown 存在（三承载面同族断言）+ 行为字面量零变化（jumpTo :58-69 函数体/selectEntry :96-107/onClick :105 与 :58 既有字面量）+ 鼠标流零退化声明（click 语义/stopPropagation :65/:94 面/title 词族 verbatim——spec §9.2 U01④ rig verbatim 验收面）。
- 嵌套结构有效性（OQ2 裁定面技术事实）：div/span 承载形态下 HTML 合法性保持（button-in-button 零生成——div[role=button] 内含 button 属 ARIA 级嵌套交互内容张力面，非 HTML 违规；登记设计师终裁——PRD §15 OQ2「button-in-button 无效 HTML（OutlinePanel.tsx:90-101 折叠钮嵌套实读）」约束面在册）。
- rig 面注入（QA 波次 2 参考——非单测承载）：键盘三元组口径 = Enter: rawKeyDown + char('\r') + keyUp / Space: rawKeyDown(' ') + keyUp（advisory-5——spec §11 rig 坑；单件合成事件假阴性坑 Cognee 在册）；Tab 落达布尔 3/3 目标（spec §9.2）。

**面 4：token 分区零插入/分区边界**

- 边界钉承载面：tokens.test.ts:145-148（split toHaveLength(2) 唯一性——当日实读在位，describe「C13 设计 token 系统」:144）——batch7 零重复钉（声明式登记）。
- 零插入钉（batch7 承载）：token 声明计数常量钉——**口径必须锁定**（§1.4 披露：行首口径 124/67 vs 严格口径 121/66；正则盲区 = 数字名 token 7 枚 + 注释续行 3+1 行）。建议 = 行首 -- 声明行口径（grep 口径等价：^\s*-- 行计数，:root 124 / 暗色 67——与架构 §1.1 机械口径一致），头注登记口径定义 + 严格口径差异面（防未来 QA 复算口径混淆——本轮两口径差已实测定量）。
- 退化形态候选（判读归 QA）：若计数钉口径漂移风险高（后续注释族 append 可能触及行首 -- 面——如台账注释含 token 名列举行），可退化为「分区段切片边界断言」（:11/:361 标记 indexOf 切片——token 段内零新增声明面；batch6 it8 :167-171 段切片先例族）。
- 分区边界归属钉：三迭代追加分区头注 toContain（'expert-team-23 iter-1/2/3'——batch6 :75-76/:109/:184 先例逐字同构）。
- 期望值溯源：spec §8「token 分区全程零插入（受控例外零启用）」+ prd §10.5「token 分区零插入」+ ADR-23-02 §3/§4。

**面 5：审计台账在位性**

- 台账文档面（spec §7 审计台账行——新文档面三迭代承载）：iter-1 键盘可达 rig 三元组记录 + 字形收敛三站点对账 / iter-2 排印台账 / iter-3 动效规则表 + mask 审计台账——落 deliverables/expert-team-23/（docs/design 结构沿 et22）。
- 断言形态建议：readFile 台账文档存在性 + 段落关键词 toContain（宽松锚——排印面 h1/代码块/表格/引用/列表词族；动效面四类矩阵词族；字面量定稿随 DESIGN.md——batch6 :63-64「字面量定稿随派发书，宽松锚登记」先例）+ 覆盖率声明承载（100% 或逐格豁免——台账文档自身登记，单测零重复）。
- 路径基注册（QA 实现面）：batch6 SRC = join(HERE, '..','..') = src 根——deliverables 面 = join(SRC, '..', 'deliverables', 'expert-team-23', 'docs', ...)（仓根上溯一级；vitest 运行 cwd = 仓根——et22 gate scratch 体例参考）。
- 期望值溯源：spec §7 审计台账行 + §9.2 U03①/U04②（台账逐格承载）。

**面 6：零重复钉声明面（batch5 :5-6 纪律承载——batch7 头注登记链）**

| 契约面 | 既有钉承载（零重复声明） | 当日实读锚 |
|---|---|---|
| palette 动作 45 | bulk-pdf-plan.test.ts:54-57（toHaveLength(45) + it 标题受控登记链） | :53-57 实读在位 |
| overlayOpen 22 | shortcuts.test.ts:1144-1145（(block.match(/\|\|/g)).length + 1 → toBe(22) + 期望值溯源注释） | :1144-1146 实读在位 |
| IPC 93 | batch4-contract-guards.test.ts:108 | 架构 §1.5 在册 |
| 图标 30 名 | icon-governance.test.ts 严格 it( 20 例机械守护（头注 :34「it( 计数 19→20 登记」权威）+ IconName 编译期白名单 | :32-36 实读在位 |
| tokens 13 例 | tokens.test.ts 严格 it( 13（当日机械复证零漂移） | 实读复证 |
| 注释平衡 | batch6 it10 :199-209（断言 :208） | 实读在位 |
| 行高四常量 | constants.ts:274-276/:280（64/108/116/26）+ virtual-list 16 例 | 实读在位 |
| 快捷键 131 例 | shortcuts.test 受保护面（本轮零新键位——U01 零键位注册 spec §5） | 架构 §0 在册 |

### 2.4 反作弊五禁执行面与期望值溯源纪律

1. 删测试禁止：文件清单零缺失 + it( 计数零减（基线 135 文件/2317 例起点只增——batch7 新文件 = it 增面；受保护计数钉零弱化）。
2. 弱化断言禁止：expect 计数只增 + 受保护件镜像 cmp IDENTICAL（batch6/tokens/shortcuts/bulk-pdf-plan/icon-governance/virtual-list/item-list 族零触——et22 contract-design §5.2 镜像清单体例承用）。
3. skip/xfail/.only/focus 禁止：numPending/numTodo = 0；红相位以台账登记承载零 skip 静音（batch6 :32-33 先例）。
4. 裸 any/硬编码实现输出禁止：**期望值一律溯源契约文档**（spec §9 EARS/prd §11.2/OQ 裁定/契约面现值——batch6 it6 :142-144 先例逐字承用）；结构字面量 = 类名/export 名/属性名面，避动态值；裸 any 零；@ts-* 零。
5. 框架配置篡改禁止：package.json deps 面（runtime 9 枚红线）/tsconfig×3/vitest.config.ts/electron.vite.config.ts 零触——mtime + 内容指纹自证。
- 执行方式：独立机械扫描脚本落仓外（Temp/——et22 gate scratch 体例）+ 快照镜像 cmp + 源码锚点实读（零 git——「文件清单 + 计数台账 + mtime 自证 + 镜像 cmp」替代 git diff）。
- 测试先写轮基线机械锚定法（QA 波次 2 参考——Cognee 在册经验）：find 测试文件计数 + grep -cE '^[[:space:]]*it\(' 逐文件（严格词边界——宽松 it( 计数漂移坑在册：tokens 16 vs 实 13 先例）+ it.each 表驱动展开面实读；施工轮起改 vitest JSON 实跑。

### 2.5 锚点先例引用表（既有测试文件 file:line 接线先例）

| 先例 | file:line（当日实读） | 族体 | et23 应用面 |
|---|---|---|---|
| DEF-1 注释平衡钉 | src/shared/__tests__/batch6-contract-guards.test.ts:199-209（断言 :208；指引 :203-205） | 类级计数断言（split 计数 toBe） | 面 1 承载面（batch7 零重复钉声明） |
| 分区头注归属钉 | batch6:75-76（toContain 'expert-team-22 iter-1'）/:109（iter-2）/:184（iter-5） | 头注 toContain | 面 4 三迭代分区归属钉逐字同构 |
| 段切片锚 | batch6:167-171（indexOf('expert-team-22 iter-4') 切片——防既有面全文件锚污染假绿；:169 注释「既有 :904 已有 position: sticky——全文件锚不可靠」） | 切片断言 | 面 4 分区段边界 + iter-3 mask/动效段断言 + Cognee 在册 batch5 it10 :179-183 同谱 |
| 宽松锚登记 | batch6:63-64（「字面量定稿随 iter-1 派发书，宽松锚登记」toMatch） | toMatch 宽松 | 面 3 OQ2 形态面 + 面 5 台账词族面 |
| 期望值溯源注释 | batch6:142-144（「期望值溯源 spec §5 契约面反作弊禁④纪律」） | 纪律注释 | §2.4 禁④执行面逐字承用 |
| 计数钉受控链 | src/renderer/lib/__tests__/bulk-pdf-plan.test.ts:53-57（toHaveLength(45) + 受控更新登记链全量） | 精确计数 | 面 6 零重复声明承载（45 恒定） |
| 计数钉+溯源注释 | src/renderer/lib/__tests__/shortcuts.test.ts:1144-1146（toBe(22) + 受控同步注释 + 负断言邻接 :1146 起） | 精确计数 | 面 6 承载（22 恒定——本轮零浮层新增） |
| 边界唯一性守护 | src/renderer/styles/__tests__/tokens.test.ts:145-148（split(SECTION_START/END) toHaveLength(2)） | 结构断言 | 面 4 承载面（batch7 零重复） |
| literal-stable 消解 | src/renderer/components/__tests__/item-list-search.test.ts:27（锚点字节稳定——et22 在册） | 消解先例 | 零碰撞面（ItemList 零触冷却）——未来轮参照 |
| a11y 全字面量结构锁 | batch5 it11 :216（tab-bar role="tablist" 全字面量 17 断言） | 全字面量锁 | TabBar 零触面参照（零触碰清单——本轮零 DOM 改动裁定同构面） |
| vi.mock 工厂注入 | src/main/__tests__/pdf-export.test.ts:16-22 | mock 先例 | 本轮 N/A（纯渲染层零 main 面触——spec §4）；登记备查 |
| canary readFile+toContain 族 | batch6 全文件（:57-95 等——源码级静态断言零 jsdom 基建） | canary 标准件 | batch7 全 it 断言形态母版 |

---

## §3 热区串行执行表

### 3.1 文件级独占锁表（分区级 / TSX 级 / 审计面级——三迭代全串行，prd §10.5 任务书硬约束）

| 热区 | 锁级别 | iter-1（v0.27.0） | iter-2（v0.28.0） | iter-3（v0.29.0） | 核验依据 |
|---|---|---|---|---|---|
| global.css（5611 行单文件） | **分区级独占**（单写者） | 追加分区 1 独占写（:5612 起）+ :2488 可选面（advisory-1 授权） | 追加分区 2 独占写（iter-1 分区后） | 追加分区 3 独占写（iter-2 分区后） | ADR-23-02 §1/§2 + §1.2 归属表 |
| OutlinePanel.tsx（wc 106 行） | TSX 级独占 | 独占写（承载面①④——div.outline-item + span 升格） | 零触 | 零触 | prd §10.5 单迭代独占 |
| HistoryPanel.tsx（wc 199 行） | TSX 级独占 | 独占写（承载面②——div.history-item） | 零触 | 零触 | prd §10.5 |
| StatusBar.tsx（wc 113 行） | TSX 级独占 | 独占写（承载面③④——status-link/status-video-task） | 零触 | 零触 | prd §10.5 |
| SearchBar.tsx（wc 327 行） | TSX 级独占 | 独占写（U02 组合面——search-clear/search-chip-x 两站点） | 零触 | 零触 | prd §10.5（OQ1 组合裁定面） |
| TagBatchDialog.tsx（wc 167 行——尾换行口径差 §4.1 披露 4） | TSX 级独占 | 独占写（U02 组合面——bulk-chip-remove 站点） | 零触 | 零触（审计面只读——串行序：iter-1 改动先于 iter-3 审计读取，审计台账登记 iter-1 后现面） | prd §10.5 + spec §7 |
| ViewerEditor.tsx（wc 1478 行） | 只读审计面 | 零触 | 只读审计（零 TSX 触——阅读区 DOM 结构审计，样式全在 global.css；markdown-body 族 :1300-1391/viewer-title 族 :1229-1299 实读锚） | 零触 | spec §7 iter-2 行 |
| modal 族（spec「12 组件口径」/当日实读 18 文件 19 JSX 站点——§4.1 披露 1） | 消费面审计 | 零触（TagBatchDialog 例外 = iter-1 独占） | 零触 | 审计（读多改少零结构触——入场面逐组件登记；U06 残余承载结论落台账） | spec §7 iter-3 行 |
| batch7-contract-guards.test.ts | 守护面单写者（写者随迭代切换） | it1-it3 | it4-it5 | it6-it7 | ADR-23-02 §7 |
| deliverables 台账面 | 文档面（每迭代独占自己台账） | iter-1 台账（rig 三元组 + 三站点对账） | 排印台账 | 规则表 + mask 审计台账 | spec §7 审计台账行 |
| App.tsx（566 行） | 本轮零触 | 零触 | 零触 | 零触 | overlayOpen 22 零增量（spec §5）——架构 §3.1 中风险面本轮未排期 |
| constants.ts | 零触默认 | 零触 | 零触（行高四常量零改动——U03②） | 零触 | spec §5 行高四常量行 |
| shortcuts.ts/shortcut-table.ts/commands.ts | 零触 | 零触（零新键位零新 palette 动作） | 零触 | 零触 | spec §5（131 例/45 恒定承载面） |

### 3.2 零触碰清单（全程硬约束——十件）

1. **ItemList.tsx**（wc 784 行）——冷却第二轮：往轮四迭代触碰 + et22 零触（R2 纪律 [H-1]；密度三档/行高四值已 rig 标定 ±20% 带全落）；触发条件 = rig 走查列表违和实证（未达成——prd §10.3）。
2. **store.ts**——受保护面（ADR-003 状态分层；OD-22-P1 例外先例本轮不启用；状态字段零新增红线——spec §3/§5；本轮三主题零状态面需求）。
3. **MarkdownEditor.tsx**（wc 550 行）——et22 iter-1 交付面冷却（OBS-1 验证项 = rig 面零代码面）。
4. **CommandPalette.tsx**（wc 245 行）——et22 iter-1 交付面冷却（同上；palette 行形态/发丝界 = et22 追加分区消费面零触）。
5. **TabBar.tsx**（wc 121 行）——et22 iter-4 交付面冷却（batch5 it11 a11y 结构锁 :216 全字面量面零触）。
6. **tokens.test.ts**（278 行，严格 it( 13 例当日复证）——守护面全程零弱化（等值红线 :166-175 + 边界守护 :145-148 + COLOR_TOKENS 名单 :81 23 名）。
7. **暗色覆盖分区 :252-360**——零触发登记（spec §5 主题三态机制行；U07 Backlog 面——本轮排期件暗色零改动口径）。
8. **batch6-contract-guards.test.ts**（wc 209 行无尾换行/内容 210 行——尾字节 0x3b 当日实读）——冻结 it1-it10 零触（ADR-23-02 §7；it10 全局钉承载面保留）。
9. **守护钉族镜像面**（零触零弱化——et22 contract-design §5.2 镜像清单体例承用）：shortcuts.test 131 例 / bulk-pdf-plan 45 钉 / icon-governance 20 例 / batch4-contract-guards（IPC 93 + 版本常量三枚）/ draft-guard 8 例 / virtual-list 16 例 / item-list-search 6 例 / item-list-lock-badge 4 例 / kbd-hints 7 例 / tab-state 7 例 / siyuan 族 192 例。
10. **真实库 E:\tool\zsk 与 E:\tool\zsk\data**（junction→工作区知识库数据）——全程零触达（rig 金丝雀隔离为唯一启动面；ZERO_TOUCH_CONFIRMED 双根 mtime-in-window 扫描为终审法——337 条目口径先例；spec §6/§10）。

### 3.3 串行序、施工预检与违规处理流程

- **串行序**：iter-1 → iter-2 → iter-3（任务书硬约束——prd §10.5；依赖序成立：U01(+U02) 在册缺口治理开局（热区与后两迭代全正交）→ U03 高级感主件居中（reader 已标定低回归）→ U04 收官统一（消费前序全词族面）——spec §2）。
- **施工预检（每迭代派发书注入件——ADR-23-02 §8 纪律）**：①本迭代分区归属表（引用 §1.2 表行）；②锁面文件清单（§3.1 表行）；③零触碰清单引用（§3.2 十件）；④DEF-1 注释平衡纪律注入（§2.3 面 1——注释族施工面高危触面声明）；⑤行号重锚纪律注入（施工当日实读为准——本文行号为 2026-12-25 快照）；⑥迭代特异注入：iter-1 = rig 键盘三元组（advisory-5）+ :2488 可选面授权状态声明；iter-2 = 几何触停面纪律（rig 三步标定条件义务——先测后改 [H-1]）；iter-3 = mask 枚举三形态覆盖（§4.1 披露 1）+ JS 面登记承载。
- **门禁核验（每迭代放行判据）**：typecheck + vitest 全量全绿（基线 135 文件/2317 例零弱化只增）+ 受保护计数零漂移（§2.3 面 6 八钉族）+ batch6 it10 注释平衡全绿 + P0 三禁增量扫描 NEW=0 + 镜像 diff 恰合归属声明 + 受保护件镜像 cmp IDENTICAL + rig 走查（隔离 userData + 960/1280 双档 + 明暗双底）+ 真实库双根零触达终审。
- **违规处理流程**：超归属写入检出（镜像 diff/段切片核验）→ 违规打回 → 小改/大改判定（team-lead.md 体例：分区内/台账内/零契约面移动 = 小改编排者登记；契约面移动/范围变化/受保护面弱化 = 大改编排者+用户复核）→ 快照 = 回滚锚点恢复（零 git——六轮镜像先例）→ 重走门禁。
- **并行形态（工期极端压力时——判读：本轮不启用）**：见 §1.5 规则 3——分区文本不相交对存在（三迭代追加分区各占独立 EOF 段）但硬前置 = 编排层写序串行 + iter-3 依赖链使并行收益有限；串行默认。

---

## §4 口径差披露与 advisory 登记（当日实读权威——漂移重锚纪律）

### 4.1 口径差披露族（七件——全部当日实读核定）

1. **mask 族枚举口径链**：PRD/spec「12 组件口径」（历史口径）/ 一致性检查「16 文件」（历史口径）→ **当日实读 = 18 消费文件 / 19 JSX 站点**（grep -rln modal-mask 机械核验：14 个 *Dialog.tsx + 4 非 Dialog 组件 CommandPalette:197/LinkCollector:96/QuickSwitcher:68/VideoSaver:232+:263；VideoSaver 双站点 = 19 站点总数）。审计台账以实读枚举为准（spec §7 iter-3 行口径已登记「口径差披露——审计台账用实读枚举」）。**grep 模式盲区登记**：TagManageDialog:122 为反引号模板字面量形态 className={`modal-mask tag-manage-modal`}——双引号模式漏检（本轮 17+1 实测佐证）；QA 审计脚本须覆盖三形态：className="…" / className={`…`} / 多类组合（advisory-E）。
2. **token 计数口径**：行首口径 124/67（= 架构 §1.1 机械口径 = spec §4/§5 沿引值）vs 严格声明口径 121/66——差异面实测定量：注释续行 3+1 行（:162/:166/:196 + :354-359 族）+ 数字名 token 7 枚（:117/:190/:210/:211/:217/:218/:219——正则 [a-zA-Z-] 盲区）。batch7 计数钉口径锁定建议 §2.3 面 4（advisory-A）。
3. **viewer padding**：PRD :1134 → 当日实读 :1135（.viewer padding 行——1 行偏移；一致性检查在册「当日实读为准」；iter-2 台账豁免面引证以 :1135 为准——「阅读区一次性结构内边距（豁免，与组件结构强绑定）」注释在位）。
4. **TagBatchDialog 行数**：wc 167 vs PRD 168（尾换行口径差——一致性检查在册「wc 口径差非阻断」；spec §11 环境坑「wc -l 不计无尾换行行」）。同族第二实例：batch6-contract-guards.test.ts wc 209 vs 内容 210 行（尾字节 0x3b 当日实读——无尾换行）。本文行数一律 wc 口径并显式标注。
5. **StatusBar spec §7 引用歧义**：spec §7 记「status-link span 本体承载（:58 onClick 等价语义；注册表③）」——当日实读 :58 = status-video-task span 的 onClick；status-link span onClick = :105。两承载面均本文已注册（注册表③ status-link :105-107 / 注册表④ status-video-task :57-72——prd §11.2「快捷键入口/视频任务指示位」双面对齐）；spec 引用对应 video-task 面锚（披露非阻断——实读为权威）。同族：spec §7 HistoryPanel 行「折叠钮嵌套结构有效性复核」——HistoryPanel 实读无折叠钮（折叠钮 = OutlinePanel outline-collapse-btn :90-101）；HistoryPanel 之「收起对比」diff 切换钮 :159-165 居条目区外独立面（本文 §2.3 面 3 按实读注册）。
6. **注释行号/词族漂移族（append-only 增长伴生——当日新发现两枚）**：①:2488 词族漂移（.outline-collapse-btn 头注「▾ 展开态 / ‣ 折叠态字符」vs TSX 侧 Icon caret-right/chevron-down 收敛自证 OutlinePanel.tsx:7/:98-100——et22 QA 轮在册坑本轮复核在位）= iter-1 可选就地同书面（advisory-1 核准）；②**:5072 注释旧行号引用**（新发现——「.status-link 状态栏可点击文本 = status-video-task（1797 行）cursor pointer 同族先例」——status-video-task 现面 :1863；注释行号引用随 append-only 增长漂移）= 登记面零触默认（上轮资产面；若未来轮触 status-link 面则就地同步候选——显式授权制 §1.3 规则 4）。
7. **OutlinePanel div 跨度口径**：spec §7 引用 :83-101（内面口径）——当日实读 div.outline-item 元素跨度 = :83-102（闭 div :102）；内面/元素口径差登记（非阻断——承载面断言以元素跨度为准）。

### 4.2 advisory 清单（不强制——供编排者裁定）

| 编号 | 建议项 | 理由/落点 |
|---|---|---|
| advisory-A | batch7 token 计数钉口径锁定（行首口径 124/67 + 头注口径定义登记；或退化段切片边界断言） | §1.4 两口径差已实测定量；口径不锁定则未来 QA 复算必困惑（QA 波次 2 裁定） |
| advisory-B | 三站点 a11y 双全属性增补候选面（search-clear/search-chip-x 仅 title / bulk-chip-remove 仅 aria-label——× 文本退场后可访问名单通道） | Icon 双模契约（Icon.tsx:14-17）+ spec §5 词族 verbatim 口径张力——设计师 OQ2 终裁面（本文登记事实不代行裁定） |
| advisory-C | :5072 注释旧行号引用漂移登记（默认零触；未来轮触 status-link 面就地同步候选） | §4.1 披露 6②——显式授权制承载；与 :2488 同族纪律 |
| advisory-D | × 残留扫描口径三站点限定（MediaPlayer「1×」倍速记法防误报） | §2.3 面 2——QA 扫描脚本注入面（iter-1 派发书） |
| advisory-E | mask 枚举 grep 三形态覆盖（双引号/反引号模板字面量/多类组合） | §4.1 披露 1——TagManageDialog:122 盲区实证；QA 审计脚本注入面（iter-3 派发书） |
| advisory-F | OQ2 形态定稿字面量双轨登记（派发书随设计师终裁注入——宽松锚先行+终裁字面量收敛） | §2.3 面 3——batch6 :63-64 先例体例；三承载面形态一致性联动 |

---

## §5 RoleVerdict（结构化裁决）

```
verdict: pass
blocking: []
  （零阻断面——src/ 全只读零改动达成；P0 三禁达成（无 emoji 功能图标/无紫粉渐变/无模板味文案）；
   零 git 达成；真实库零触达；三大件产出完整：§1 OQ-23-B 闭合（14 分区标记当日实读清单+三迭代归属表+
   EOF 链规则+边界冻结清单+token 分区执行面+八条落地切分表）/ §2 batch7 接线方案（六候选面接线锚+
   期望值溯源+反作弊五禁+先例引用表）/ §3 热区串行执行表（独占锁表+零触十件+预检与违规流程）；
   spec 锁定面零超出——§5 契约面/§7 视图注册表/§8 设计 Token/§10 边界全部按锁定面承载）
advisory:
  - {建议项: advisory-A token 计数钉口径锁定, 理由: 行首 124/67 vs 严格 121/66 两口径差实测定量——batch7 头注须锁口径定义（§2.3 面 4）}
  - {建议项: advisory-B a11y 双全属性增补候选, 理由: 三站点属性形态不对称实读——设计师 OQ2 终裁面（§2.3 面 2 披露）}
  - {建议项: advisory-C :5072 注释旧行号漂移登记, 理由: 本轮新发现（status-video-task 1797→1863）——默认零触显式授权制（§4.1 披露 6）}
  - {建议项: advisory-D × 扫描三站点限定, 理由: MediaPlayer「1×」倍速记法误报防护——iter-1 派发书注入（§2.3 面 2）}
  - {建议项: advisory-E mask 枚举三形态覆盖, 理由: TagManageDialog 反引号盲区实证——iter-3 派发书注入（§4.1 披露 1）}
  - {建议项: advisory-F OQ2 终裁字面量双轨登记, 理由: 三承载面形态一致性——派发书注入面（§2.3 面 3）}
evidence:
  - {artifact_ref: src/renderer/styles/global.css, line: "11/361/462/1170/3698/3909/3960/4150/4382/4487/4553/4616/4835/5262", 说明: 14 分区标记 grep 当日实读（§1.1）；wc 5611 行 + 尾字节 0a + EOF = et22 iter-5 分区（:5572-5611）追加起点 :5612 复核}
  - {artifact_ref: src/renderer/styles/global.css, line: "12-250/252-258/259-360/243-246/247-249", 说明: token 分区结构当日实读（:root 闭 :250/暗色选择器 :259/闭 :360）；DEF-1 修复面空格分隔口径 :243 在位；计数两口径 124/67 vs 121/66 机械复证（差异行 :162/:166/:196/:354-359 族 + 数字名 7 枚 :117/:190/:210-211/:217-219）}
  - {artifact_ref: src/renderer/styles/global.css, line: "440-443/445-460/462-468/470-472/232-234/229-238/182-190", 说明: focus-visible 全局规则/reduced-motion 唯一媒体查询/微交互头注（合成层红线现面——spec「:405 族」之重锚）/keyframes 三枚/C18 从简纪律/动效 token 七枚/字号十档当日实读}
  - {artifact_ref: src/renderer/styles/global.css, line: "2488/5072/1135/1239/1302/590-609/2257/3115/1619-1631/1643/1863/5074/2459-2501", 说明: :2488 词族漂移面+:5072 旧行号引用（新发现）/viewer padding :1135/viewer-title :1239/markdown-body :1302/三站点样式族/modal 入场面双规则/status-video-task 与 status-link 样式/outline-item 族}
  - {artifact_ref: src/renderer/components/OutlinePanel.tsx, line: "7/58-69/66-67/83-102/87/89/90-101/94/98-100", 说明: 承载面①全锚（jumpTo/matchMedia 条款/div 元素跨度/onClick/文本 span/折叠钮嵌套/stopPropagation/TSX 收敛自证）；wc 106}
  - {artifact_ref: src/renderer/components/HistoryPanel.tsx, line: "96-107/110-121/141-149/144/155-165", 说明: 承载面②全锚（selectEntry/restore confirm :111 OBS-10 只读面/history-item div/onClick/预览区按钮独立区）；wc 199}
  - {artifact_ref: src/renderer/components/StatusBar.tsx, line: "57-72/58/60-70/65/101-102/105-107", 说明: 承载面③④全锚（status-video-task onClick :58/内嵌取消钮 stopPropagation :65/键盘缺口注释自证 :101-102/status-link :105）；wc 113}
  - {artifact_ref: src/renderer/components/SearchBar.tsx, line: "244-254/252/309-316/314", 说明: 站点 1/2 锚（search-clear × :252/search-chip-x × :314）；wc 327}
  - {artifact_ref: src/renderer/components/TagBatchDialog.tsx, line: "136-142/140", 说明: 站点 3 锚（bulk-chip-remove × :140/aria-label :138）；wc 167（尾换行口径差披露）}
  - {artifact_ref: src/shared/__tests__/batch6-contract-guards.test.ts, line: "1-46/56-95/167-171/199-209/203-205/208", 说明: 头注登记链模板/it1-it3 形态母版/段切片锚先例/it10 DEF-1 钉全锚（断言 :208+指引 :203-205）；wc 209 无尾换行（尾字节 0x3b）}
  - {artifact_ref: src/renderer/styles/__tests__/tokens.test.ts, line: "145-148", 说明: 边界唯一性守护 split toHaveLength(2) 当日实读；严格 it( 13 例机械复证}
  - {artifact_ref: src/renderer/lib/__tests__/shortcuts.test.ts, line: "1144-1146", 说明: overlayOpen toBe(22) 计数钉+期望值溯源注释当日实读}
  - {artifact_ref: src/renderer/lib/__tests__/bulk-pdf-plan.test.ts, line: "53-57", 说明: palette 45 计数钉+受控登记链当日实读}
  - {artifact_ref: src/renderer/components/icon-paths-core.ts, line: "117", 说明: 'x' 既有名（'M18 6l-12 12'/'M6 6l12 12'）——U02 零新图标名依据}
  - {artifact_ref: src/renderer/components/Icon.tsx, line: "14-17", 说明: a11y 双模契约（缺省装饰 aria-hidden/label→role=img+aria-label+title 双全支撑）——advisory-B 依据}
  - {artifact_ref: src/renderer/components/MediaPlayer.tsx, line: "233", 说明: 「{s}×」倍速记法——× 残留扫描口径澄清依据（advisory-D）}
  - {artifact_ref: src/shared/constants.ts, line: "274-276/280", 说明: 行高四常量 64/108/116/26 当日实读零漂移}
  - {artifact_ref: src/renderer/components/__tests__/icon-governance.test.ts, line: "34", 说明: it( 计数 19→20 登记权威（头注）当日实读}
  - {artifact_ref: modal-mask 消费面枚举, line: "18 文件/19 JSX 站点", 说明: grep -rln 当日机械核验（14 Dialog + 4 非 Dialog；VideoSaver :232/:263 双站点；TagManageDialog :122 反引号形态盲区）——§4.1 披露 1}
  - {artifact_ref: Cognee 检索, line: "三类检索", 说明: recall（分区切分/守护钉/热区/DEF-1）+ CHUNKS_LEXICAL 避坑两专项（分区 append 守护/batch 族接线先例）——命中 :1134→:1135 漂移/:2488 词族漂移/键盘三元组假阴性/it( 宽松计数漂移/段切片锚/wc 尾换行口径六坑全部主题相关采纳}
```

—— 高见远（首席架构师）· expert-team-23 Phase 2 波次 1 · 2026-12-25 · 本文零源码改动（契约设计唯一交接依据；OQ-23-B 以本文产出视为已解决——落册更新由编排者执行，et22 OD-2 解决面同构先例）