# 批 4 迭代 2 快照笔记 — C99 多标签分屏（标签模型纯核 reducer + prefs split 键 + PREFS_VERSION 3→4）

- 项目：LocalKnowledgeBase（E:\workspace\商城\knowledge-base）— expert-team-20 批 4（工作区收官 v0.20.0）Phase 3 施工序 · iter-2（C99 多标签分屏）
- 角色：实施代理 ｜ 日期：2026-12-24
- 范围纪律：恰 8 文件（新建 1 + 源码修改 5 + 受控同步 2——足迹偏差登记 §4-①）零 stray；零新 IPC 频道（prefs:setViewState 既有频道载荷扩展 §2.4）/零新依赖（9 runtime 红线）/store.ts 零触碰（ADR-003 红线）/零测试面触碰（三只读面文件 SHA16 零漂移实证——test-plan §10.4 登记值三方全等）/快照含源文件镜像（iter-1g 教训承接）。
- 依据：批 4 架构师线 system-design.md §2 C99（L125-201——§2.2 标签模型锁定面/§2.3 分屏布局/§2.4 bump 裁定+迁移四件套/§2.5 双开冲突/§2.6 EARS 映射/§2.7 明确不做）+ QA 测试契约面三文件（tab-state.test.ts 7 例 + prefs-split-layout.test.ts 6 例 + batch4-contract-guards it11）+ test-plan §5.1 iter-2 责任行/§5.2 碰撞面预登记（②⑥）。
- 回滚锚点：本快照目录 src 七文件施工前镜像（SHA256 前 16：constants f745e4da2e88ad16/types 8a80b476bd930f67/ipc 81ccb2b586583483/ipc-handlers 6c633c87d91dc430/prefs-service 680fcb8c57323b09/batch1-guards 6614af88ef8f5179/batch3-guards 14b7bcbfcafaa58d——node crypto 镜像/源双通道全等）；tab-state.ts 施工前状态 = 不存在（新建件——回滚 = 删除该文件 + 七镜像回退）。

## 0. 终态对账（任务书台账目标逐项实测——2026-12-24 当轮亲跑，非记忆值）

| 项 | 任务书预期 | 实测 | 对账 |
|---|---|---|---|
| vitest 收集用例 | 2157 | **2157** | ✓ |
| 通过 | 2148 | **2148** | ✓ |
| 失败 | 9 | **9**（全数 batch4-contract-guards it1-it9——srs/note 频道钉/93 频道钉/KbApi 接线/载荷类型/MCP 18 钉/思源 canary/NoteService 钩子/SRS_VERSION——iter-4/5 施工面「预期红：Phase 3 落地转绿」在册谱系） | ✓ |
| 测试文件 | 124 | **124**（119 passed / 1 failed / 4 收集失败——tab-state.test.ts 自收集失败套件转绿文件 +1） | ✓ |
| 收集失败套件 | 5 → 4（tab-state 消解） | **4**（note-crypto/srs-service/srs/weekly-stats——iter-3/4/5 施工面 RED-first 前置） | ✓ |
| 14 例转绿 | tab-state 7 + prefs-split-layout 6 + guards it11 1 | **14/14 全绿**（一次通过零返工——§3） | ✓ |
| typecheck | 27 错误或减少 | **10**（27−17：tab-state TS2307×1 + prefs-split-layout TS2353×7+TS2339×9 自然消解——测试头注「Phase 3 viewState.split 扩展 + PREFS bump 后自然清除」口径兑现；余 10 = TS2307×4+TS7006×6 全归 iter-3/4/5 面） | ✓（减少态——偏差登记 §4-②） |
| 足迹 | 4-5 文件预期零 stray | **恰 8 文件**（会话 mtime 窗口 ≥00:45Z 核验：新建 1 + 源码修改 5 + 受控同步 2——设计面 §2.4 受控登记面明文承载 +3、预登记钉碰撞面义务 +2；App.tsx/store.ts/ViewerEditor/preload/kb.ts 零出现） | ✓（零 stray——偏差登记 §4-①） |
| 零新增依赖 | 9 runtime 红线 | package.json 零触碰（mtime 2026-12-23T21:53Z 窗口外；dependencies 9 枚实数复核） | ✓ |
| 零测试面触碰 | 三测试文件只读 | SHA16 三方全等 test-plan §10.4 登记值（tab-state 46f790f7ecd44066/prefs-split-layout 45ee6b3691356de5/batch4-guards 4155bf4f537aa588）零漂移实证；受控同步 2 文件 = 预登记义务兑现（§2.4/§4-③） | ✓ |
| 快照 | b4-iter-2 含源文件镜像 | 七镜像 + SHA256 双通道全等 + 本笔记（iter-1g 教训承接） | ✓ |
| 桌面推演 | 建议 b4i2-desksim.js | **25/25 PASS 0 FAIL**（A 系 reducer 9 + D 系 split normalize 9 + E 系迁移/钉面 7——建件前执行纪律兑现；仓外 _scratch-b4 落位） | ✓ |
| 受控同步预登记 | guards it11 钉 3→4（L49 在册） | it11 零编辑转绿（现态已目标形）+ 钉族双枚同步（batch1 L84 预登记在册/batch3 L131 同族发现披露） | ✓ |

## 1. 文件清单（恰 8 = 新建 1 + 修改 5 + 受控同步 2；行数 = split(/\r?\n/) 口径；SHA256 前 16 位 = 施工后终态）

| # | 相对路径 | 类型 | 行数（前→后） | SHA256(前16) | 变更要点 |
|---|---|---|---|---|---|
| 1 | src/renderer/lib/tab-state.ts | 新建 | —→164 | 92688952ac899b42 | 标签模型纯核 reducer 六函数 + TabModel/TabModelState/TabSplitState 类型：openTab 幂等唯一集（D3 裁定——同 noteId 再开=重新激活不入二次集；tabId=`${noteId}#${instanceSeq}` instanceSeq=集合序 tabs.length 快照）/closeTab 右侧优先回落无左侧（§2.2 锁定——关激活→右邻接顶上；关末 tab→null 空态 selectNote(null) 承接；关非激活→激活态不动；未开 tabId no-op 原样；paneBNoteId 零联动）/activateTab（未开 no-op/已激活幂等）/setSplit 键形 normalize（部分合并——省略保持现值；enabled 非布尔回落 false/ratio 非有限回落 0.5/有限数 clamp [0.2,0.8]；零变更原样）/findDualPaneNote（paneA 激活===paneB→双开 noteId——§2.5 ConflictError 触发面数据面）/shouldLoadContent（激活 tab 笔记+paneB 笔记加载其余降载——§2.3 三层降载数据面）；界值常量模块级副本（渲染层不得反向 import core——FENCE_RE 副本先例族）；信号源壳=施工轮承载面头注登记（预决 H「本批钉纯核」） |
| 2 | src/shared/constants.ts | 修改 | 257→264（+7） | 76d2c72fa49dd1ec | PREFS_VERSION 3→4 bump + C99 段注释（§2.4 三理由：①EARS L203 直读结构性增量非值域扩展 ②批 2 viewState 2→3 先例同构 ③C101/C105 值域扩展零 bump 触发面；v3 迁移分支语义 + quarantine 红线 + 降级面诚实登记 v0.19.0 读 v4 隔离空档——CHANGELOG v0.20.0 发版时点登记面 advisory §9-4） |
| 3 | src/shared/types.ts | 修改 | 980→990（+10） | 952cfae5cb7c2226 | PrefsData.viewState += split 可选键（§2.4 键设计锁定形状 enabled?: boolean/ratio?: number 逐字承载；零键增量惯例注释——v3 迁移零主动补写/getData 读齐回落/首次 setViewState({split}) 写即自然落盘） |
| 4 | src/shared/ipc.ts | 修改 | 1019→1027（+8） | 8f4c56000d27b47e | PrefsViewStatePayload += split 子载荷（§2.4「setViewState 频道扩展（零新频道）」spec §5 L101「分屏布局（字段级 normalize）」原文兑现）+ IPC.PrefsSetViewState 键注释同步（split 省略=保持/回落语义） |
| 5 | src/main/ipc-handlers.ts | 修改 | 1270→1272（+2） | ca642f5d8cb5ef0f | PrefsSetViewState handler split 透传（§2.4「ipc-handlers.ts:939-944 handler 扩展 split 透传」逐字承载）+ 注释块同步 |
| 6 | src/core/prefs-service.ts | 修改 | 524→648（+124） | d49d1f4ce783dbf4 | split normalize 族（SplitLayout 类型 + SPLIT_RATIO_MIN/MAX/DEFAULT 界值 + clampSplitRatio + normalizeSplitFromDisk 盘读面 + normalizeSplitPatch 写合并面——C46 宽容口径）；normalizeViewState split 子键读齐（键在 normalizeSplitFromDisk/键缺零键增量不补）；v3→v4 迁移分支（先于版本等值判定——quarantine 红线 v3 文件零 *.corrupt-*；split 键零主动补写；version 回写 4 best-effort）；setViewState splitProvided 三分支判定 + 部分合并写入；getData split 读齐物化（viewState 键在而 split 缺→回落 {false,0.5} 物化——消费面零缺失防御；整键缺回落面零 split 键——六钉 toEqual 形状零漂移）；load 判定链 jsdoc + v1/v2/正常路径注释同步（v4 形状直达读齐——批 2「扩展 v1 分支至 v3 直达」先例同族） |
| 7 | src/shared/__tests__/batch1-contract-guards.test.ts | 受控同步 | 155→155（±0） | 92e4e318ab139cb2 | L82-84 钉 3→4（it 标题 + expect 消息 + 期望值三点最小 diff；旧值 assertion 面零残留；it 10/expect 计数零漂移自证；头注历史叙事零改写——批 2「头注 PREFS_VERSION=2 口径不重写」先例同族）——test-plan §5.2②⑥ + batch4 guards 头注「L84 PREFS_VERSION=3 钉——bump 3→4 确认裁定→受控更新碰撞候选」预登记在册 |
| 8 | src/shared/__tests__/batch3-contract-guards.test.ts | 受控同步 | 142→142（±0） | b885d06d440e02aa | L130-131 同族钉 3→4（同Minimal diff 纪律；it 9/expect 计数零漂移；「批 3 ai 段归 config.json 不入 prefs 零碰撞判定延续」语义保持——bump 属 viewState.split 结构增量与 ai 段 disjoint）——登记缺口发现披露 §4-③ |

P0 自检：足迹 8 文件轻量扫描（emoji 代理对区/✓✗☑☐ 字形字面量/紫粉 hex 族/bounce-elastic-cubic-bezier 关键字/lorem）——7 文件 CLEAN；constants.ts L138 SIYUAN_AUTO_PUSH_DEBOUNCE_MS bounce 关键字单命中 = 0.6.0 既有思源防抖常量「DEB**ounce**」子串假阳性（iter-1 §1 登记同口径——非 C99 编辑面；C99 编辑面 L154-168 零命中）。消费者涟漪自证：tab-state.ts 全 src 引用面 = tab-state.test.ts（契约面单点——p0scan walk 实读核验）。

## 2. 设计决策（设计面实读消费 + 裁定登记）

### 2.1 tab-state.ts 纯核 reducer（§2.2 + 预决 H）

- 纯核面承载（测试契约权威——D-1 纪律）：六纯函数 state-in/state-out 族（slash-menu 先例同构）+ 三类型导出；信号源壳（useSyncExternalStore subscribe/getSnapshot）= 施工轮承载面（测试头注「信号源壳 useSyncExternalStore = 施工轮承载面，本批钉纯核——预决 H」+「信号源壳双导出面施工轮择一，语义零改动」——本轮零壳零 UI 零接线，壳接线零返工前提 = reducer 语义测试全锁定）；
- instanceSeq = 集合序（D3 裁定——测试头注「幂等唯一集下 instanceSeq = 集合序（同 noteId 不重复入集）；双开承载经 paneBNoteId 窗格级而非双 tab 实例」）：设计 §2.2 原文「同笔记双开合法（instanceSeq 递增）」与测试契约「幂等唯一集」两读——测试面权威消解（D3 裁定在册；§2.3「pane B = 独立笔记选择」承载双开语义——findDualPaneNote 冲突判定面）；
- closeTab 邻接规则 = 右侧优先回落无左侧（§2.2 锁定逐字）：关激活→右邻接（过滤后 idx 位 = 原右邻）；关末 tab→null（阅读区空态 selectNote(null) 语义承接零新语义——§2.2 原文）；无左侧回落（测试第 2 例「无右邻接 = null（空态语义承接零新语义）」钉死——前位回退提案退役）；
- paneBNoteId 零联动裁定：closeTab 不清 paneB（pane B = 独立笔记选择——§2.3「pane B 零 tab 联动」数据面同构；零测试断言面——最简诚实语义登记：pane 归属独立于标签集合）；
- split 界值 [0.2, 0.8]/缺省 0.5 模块级常量副本（§2.3 分隔条拖拽界 + §2.4 键设计）：渲染层不得反向 import core（constants.ts L29-30 纪律原文）——FENCE_RE 逐模块副本先例族同构（跨层小常量 duplication 克制 + 注释互指）。

### 2.2 prefs split 键与 v3→v4 迁移（§2.4 四件套逐件承载）

- ①v3 迁移分支：load 判定链 version===3 分支插入 v2 分支之后/版本等值判定之前（quarantine 红线——v3 文件零 *.corrupt-* 产生；OQ3 用户数据丢失红线族）；读齐 = 既有字段 normalize 照旧零损 + viewState normalizeViewState（split 键在则读齐/键缺零键增量不补）+ version 回写 4 best-effort（回写失败非阻塞——C46 v1→v2/批 2 v2→v3 先例族）；
- ②v4 正常读：normalizeViewState split 子键读齐（normalizeSplitFromDisk——enabled 布尔校验/ratio 有限数 clamp §2.4 原文「split 键在则读齐：enabled 布尔校验/ratio 有限数 [0,1] 校验越界 clamp」——clamp 界 [0.2,0.8] 以 §2.3 分隔条拖拽界 + 测试契约第 2 例 0.95→0.8/0.05→0.2 钉死为准）；
- ③零键增量惯例：split 键缺失 = 默认 false/0.5 天然成立——v3 文件迁移零主动补写（盘上 E2 推演自证：迁移落盘 viewState 零 split 键；首次 setViewState({split}) 写即自然落盘——types.ts v2 viewState 键先例口径同款）；getData 消费面读齐物化（§2.3 裁定——见下）；
- ④降级面诚实登记：v0.19.0（PREFS_VERSION=3）读 v4 文件 → version!==3 → 隔离 + 空档（批 2 先例同族已接受口径——constants 注释承载；CHANGELOG v0.20.0 发版说明登记 = 发版时点面 advisory §9-4）；
- **getData 读齐物化裁定（测试契约消解面）**：prefs-split-layout 第 5 例钉「v3 文件 viewState 缺 split → 迁移分支读齐补默认 {enabled:false, ratio:0.5}」vs prefs-service 六钉 toEqual「viewState {viewMode,dbSubView} 现值」——两读调和 = 物化落getData 边界而非内存/盘上：viewState 键在而 split 键缺 → 返回副本物化回落默认（消费面 split 读取零缺失防御——C85「消费面恒得 defined 视图态」同款纪律延引）；viewState 整键缺回落面零 split 键（六钉形状零漂移——prefs-service 65/65 实测印证）；内存/盘上零主动补写（③惯例保持）；normalizeSplitPatch(undefined, …) = 保持现值/默认单一口径复用（零新函数面）；
- setViewState 三分支判定：viewModeProvided/dbSubViewProvided/splitProvided 皆缺 → 原样返回零 IO（setMediaState 皆缺同款防御延引）；split 提供 → normalizeSplitPatch 合并写入（非法回落非保持——测试第 2 例钉死口径）；省略但有现值 → 保持（部分合并——viewMode 同频道 provided 判定先例同构）；省略且无现值 → 不写键（零键增量）；串行化收敛实测（enqueue 既有链——测试第 6 例 0.4→0.7 终值绿）。

### 2.3 集成面落地与延期裁定（任务书「可选——若设计面要求」条件面）

- **落地（§2.4 受控登记面明文——非可选面）**：types.ts viewState.split 类型扩展（「shared/types.ts viewState 类型面扩展」§2.4 原文）+ ipc.ts PrefsViewStatePayload split 子载荷（「PrefsViewStatePayload += split 子载荷」原文）+ ipc-handlers split 透传（「ipc-handlers.ts:939-944 handler 扩展 split 透传」原文）——三件 = 设计面逐字承载义务，非 stray（§4-①）；preload/kb.ts 零改动自证：payload 类型流（PrefsViewStatePayload 扩展 → kb.ts prefsSetViewState 入参类型自动纳 split）+ preload 白名单透传形态零枚举字段——渲染层 setSplit 经频道写路径零新机制就绪；
- **延期（施工轮承载——iter-1 §2.3 先例同构）**：TabBar.tsx 新组件（§2.2——app-body 顶部全宽横条 + App.tsx 增量 ≤30 行 + 窄窗 flex-wrap/横向滚动防御 + 键盘全路径）/ViewerEditor 分屏双 pane 渲染（§2.3——实例上限 2/非激活 pane 首激活才渲染/分隔条拖拽运行时瞬态+拖止落盘）/信号源壳/selectNote 伴生接线（§2.2 lib 层编排单点施工轮择一）/焦点 pane 语义（设计师线定稿在册）/view.split palette 动作（§6.7——commands.ts 面碰撞预检义务：bulk-pdf-plan 41 钉族 test-plan §5.2⑧ 在册）——延期理由三重：无测试网（无 jsdom——test-plan §7.1 rig 走查面）+ 设计面措辞族/焦点语义设计师线定稿未落 + 渲染层改造无契约钉保护（iter-1 ItemList 接线延期同构裁定）；
- **store.ts 零触碰（ADR-003 红线）**：打开集合不入 AppState（§2.2 承载裁定原文）——tab-state 信号源承载面（壳施工轮落位时同族纪律延续）。

### 2.4 受控同步双钉（预登记义务兑现 + 登记缺口披露）

- batch1-contract-guards L82-84（预登记在册）：test-plan §5.2②「PREFS_VERSION bump 路线 → batch1 L84 + prefs L345 探针 4 受控更新」+ §5.2⑥「L84 PREFS_VERSION=3 钉（bump 路线则受控更新——②面登记）」+ batch4-contract-guards 头注碰撞面预登记「Phase 3 bump 落地即令钉红——expected 4 + 计数文案同步」——本轮兑现：it 标题/expect 消息/期望值三点 3→4 最小 diff；旧值 assertion 面零残留；it 10/expect 计数零漂移；头注历史叙事（「PREFS_VERSION=2」批 1 口径）零改写——批 2 先例同构（批 2 bump 2→3 时头注未重写实证）；
- batch3-contract-guards L130-131（**登记缺口发现**）：绿守护「PREFS_VERSION=3 零 bump + FRONTMATTER_KEYS 九键序零漂移」——test-plan §5.2 碰撞表未列（QA 轮盘点缺口——②面仅列 batch1 L84 + prefs L345）；实读发现 bump 即令该钉红（台账守恒核验：不更新则失败 10≠9/通过 2147≠2148——任务书台账目标反推双钉必须同步）；裁定依据 = §2.4 bump 确认裁定设计权威（批 4 system-design）覆盖批 3 历史口径（「零 bump」判定域 = 批 3 ai 段议题——与 C99 viewState.split 结构增量 disjoint：ai 段仍归 config.json 不入 prefs 零碰撞判定延续——it 消息内承载）；同族受控同步（expected 3→4 + 标题/消息同步 + 计数零漂移）；披露 = §4-③ + advisory §9-2（编排者 test-plan §5.2 补登记候选）；
- it11（batch4-contract-guards）零编辑自证：QA 轮受控更新已完成目标形（「PREFS_VERSION 3→4 bump 确认」标题 + toBe(4)——本任务书「钉 3→4 同步更新」消费口径 = 钉族同步义务，it11 本体现态零改动即转绿——constants bump 直接兑现）。

## 3. 测试转绿证据（14/14 全绿——一次通过零返工）

- 目标面单跑（7 文件合跑——vitest 命令行实跑）：**tab-state.test.ts 7/7 ✓ + prefs-split-layout.test.ts 6/6 ✓ + batch1-contract-guards 10/10 ✓ + batch3-contract-guards 9/9 ✓ + prefs-service 65/65 ✓ + prefs-view-state 8/8 ✓ + batch4-contract-guards 12 例中 it11 转绿（余 9 败 = it1-it9 iter-4/5 面在册预期红）**；
- 转绿逐例：tab-state 7 例（openTab 幂等唯一集 D3/closeTab 右侧优先回落/closeTab 关非激活+no-op 族/setSplit 键形 normalize/findDualPaneNote 窗格级双开/shouldLoadContent 三层降载/会话态确定性双跑同构）+ prefs-split-layout 6 例（setViewState split 即时生效+落盘读回/字段级 normalize clamp+回落/部分合并省略保持/既有字段零污染/v3→v4 迁移读齐补默认/串行化收敛终值 0.7）+ guards it11（PREFS_VERSION toBe(4) + FRONTMATTER_KEYS 九键序零漂移）；
- 碰撞面零漂移实证：prefs-service 65/65（六钉 toEqual 形状 + L310 盘上形状 + L344 探针环意外绿自证——§4-④）+ prefs-view-state 8/8（v2 读齐迁移防线 + 频道接线守护）+ batch1 10/10 + batch3 9/9；
- 桌面推演前置互证：b4i2-desksim.js **25/25 PASS 0 FAIL**（A1-A9 reducer 契约序列 + 边界探针 / D1-D9 split normalize 实算 / E1-E7 迁移·v4 往返·探针谱系·钉面自证——建件前算法验证，实现与镜像零偏差）。

## 4. 偏差登记（诚实披露）

| # | 偏差/观察 | 登记 |
|---|---|---|
| ① | 足迹 8 文件 vs 任务书「4-5 文件」预期 | 差额 3-5 枚逐一归因零 stray：+2 = types.ts/ipc.ts/ipc-handlers.ts——§2.4 受控登记面逐字明文（「PrefsViewStatePayload += split 子载荷」/「handler 扩展 split 透传」/「shared/types.ts viewState 类型面扩展」——设计面义务非可选集成面）；+1 = batch3-contract-guards.test.ts——同族钉碰撞（§4-③ 登记缺口发现）；受控同步 batch1 = 预登记在册义务。「4-5 文件」括号面「tab-state.ts + prefs.ts/constants.ts + 可选集成面 App/store」与 §2.4 明文的调和：类型/频道/接线三件为设计锁定承载面（store.ts 集成 = ADR-003 红线零触碰——任务书括号「store.ts prefs 消费面」与 §2.2「store.ts 零触碰」冲突时设计权威优先——零触碰兑现）。 |
| ② | tsc 10 vs 任务书「tc27」字样 | 任务书锁定「27 错误**或减少**——tab-state TS2307 消解」——10 = 减少态兑现（27−17：tab-state TS2307×1 + prefs-split-layout TS2353×7+TS2339×9——测试头注 L52-55「Phase 3 C99 viewState.split 扩展 + PREFS bump 后自然清除」预登记口径兑现；禁删/禁 cast/禁 any 消除零触犯——类型面自然消解）；余 10 全归 iter-3/4/5 施工面测试文件（note-crypto 1/srs-service 3/weekly-stats 1/srs 5）。 |
| ③ | batch3 L131 登记缺口 | test-plan §5.2 碰撞表仅列 batch1 L84 + prefs L345 探针——batch3 绿守护「PREFS_VERSION=3 零 bump」为同族碰撞面未在册（QA 轮盘点缺口）；本轮实读发现 + 台账守恒反推（任务书 9 败/2148 过目标下双钉必须同步）+ §2.4 设计权威覆盖批 3 历史口径 → 同族受控同步 + 本披露；advisory §9-2 编排者补登记候选。守护语义零弱化：expected 值 3→4 同步 = 钉「当前常量值」语义延续（新现值再钉零漂移），非断言删除/弱化。 |
| ④ | prefs L345 探针 4 语义陈旧意外绿 | bump 后探针字面量 4 成为合法版本——L344 环 [PREFS_VERSION+999, 0, 4, undefined] 的 version=4 轮自「隔离」变「正常读」；断言面仍绿实证（getData 空态归一 toEqual 过 + 同环前两轮隔离残留 corrupt 在场证据 ≥1 成立——prefs-service 65/65 实跑印证）；零编辑零台账影响（9 败不含该文件）；it 标题「version 缺失/0/4 同隔离」后半与现态不符（语义陈旧）——advisory §9-3 后续受控轮探针 4→5 同步候选（该测试自身标题承载先例「原探针字面量 3 现为合法版本，改探针 4」同族惯例；本轮任务面零触碰纪律 + test-plan §5.2「授权归编排者+迭代任务书」口径下不擅动）。 |
| ⑤ | 信号源壳/UI 集成延期 | 预决 H「施工轮承载面」——TabBar/分屏双 pane/信号源壳/selectNote 接线/palette 动作 = 施工轮 + rig 走查承载（无测试网 + 设计师线定稿待落——§2.2/§2.3 登记面；iter-1 §2.3 ItemList/ViewerEditor 延期同构裁定）；纯核面本轮全量落地 = reducer 语义测试全锁定（壳接线时 state-in/state-out 同构零返工）。 |
| ⑥ | 设计 §2.2「instanceSeq 递增」vs 测试契约「幂等唯一集」 | 测试面权威消解（D3 裁定在册——测试头注 H 语义面对齐节「幂等唯一集下 instanceSeq = 集合序（同 noteId 不重复入集——D3 裁定；双开承载经 paneBNoteId 窗格级而非双 tab 实例——§2.3『pane B = 独立笔记选择』）」逐字消费）；D-1 纪律「设计锁定文本与本案冲突时断言机械改址/改名，语义零改动」族。 |

## 5. 台账实测明细（当轮亲跑——2026-12-24 08:47-08:56 本地窗口）

- 基线自跑（施工前核验——禁记忆纪律）：vitest **124 文件/2150 收集/2134 过/16 败/收集失败 5 套件**（gate vitest-b4i2-base.json——失败谱系 prefs-split-layout 6 + batch4-contract-guards 10；收集失败 note-crypto/srs-service/srs/tab-state/weekly-stats）+ tsc **27**（TS2307×5+TS2353×7+TS2339×9+TS7006×6——分布 note-crypto 1/prefs-split-layout 16/srs-service 3/tab-state 1/weekly-stats 1/srs 5）——与 b4-iter-1 终态登记值全等（iter-1 §0 表互证）；
- 终态全量（施工后）：vitest **124 文件（119 passed/1 failed/4 收集失败）/ 收集 2157 / 通过 2148 / 失败 9 / pending 0**；失败谱系 = batch4-contract-guards 单文件 it1-it9（iter-4/5 施工面在册预期红——谱系与基线逐项全等零新增：it1 srs 双键/it2 note 双键/it3 89≠93/it4 KbApi 接线/it5 载荷类型/it6 MCP 17≠18/it7 思源 canary/it8 NoteService 钩子/it9 SRS_VERSION）；守恒等式全成立：2148+9=2157 / 2134+14=2148 / 2150+7=2157 / 16−7=9 / 124=119+1+4；
- 收集失败 4 套件（0 例计入 2157）：note-crypto/srs-service/srs/weekly-stats——Failed to load url（iter-3/4/5 施工面 RED-first 前置零触碰）；
- typecheck：**10 错误**（TS2307×4+TS7006×6——分布 note-crypto 1/srs-service 3/weekly-stats 1/srs 5；新 8 文件零错误零 TS7006——gate tsc-b4i2-final.txt）；
- 消费者零涟漪自证：tab-state.ts 全 src 引用面 = tab-state.test.ts 单点（契约面）；PrefsData.viewState.split 消费面 = prefs-service/prefs-split-layout/ipc 载荷类型 + kb.ts 结构流（recordViewStateSlice 可选字段结构兼容——tsc 零错误实证）；PREFS_VERSION 具名导入测试族（batch1/batch3/batch4/prefs 系）版本无关断言免疫 + 双钉受控同步后全绿实证。

## 6. 禁触合规声明

- **测试面**：零编辑零弱化零新增——三只读面文件 SHA16 与 test-plan §10.4 登记值三方全等（46f790f7ecd44066/45ee6b3691356de5/4155bf4f537aa588——零漂移实证）；受控同步 2 文件 = 预登记义务兑现（batch1 §5.2②⑥ 在册 + batch3 同族发现披露 §4-③——最小 diff/旧值 assertion 面零残留/计数零漂移）；批 4 其余 RED（4 收集失败套件 + guards it1-it9 9 例 + tsc 余量 10）原样保留零消解；
- **package.json**：零改动（零新增依赖——9 runtime 实数复核：@modelcontextprotocol/sdk/gray-matter/react/react-dom/react-markdown/rehype-raw/remark-frontmatter/remark-gfm/zod）；
- **store.ts/App.tsx/ViewerEditor.tsx/preload/index.ts/kb.ts/global.css/commands.ts**：零触碰（ADR-003 红线 + 集成面延期裁定 §2.3 + payload 类型流零改动自证）；
- **deliverables 文档**：只读——system-design/DESIGN/test-plan/DECISION-LOG 零编辑；快照落盘面 snapshots/b4-iter-2/ 为任务书指定写入点（b4-iter-1/b4-iter-1g 先例同构）；
- **索引/检索面**：零触碰（INDEX_FILE_VERSION=1 保持——guards it12 绿实证）；
- **git**：零操作（无 commit/push/分支动作——提交信息草拟 §8 供 Phase 4 汇编）；
- **受保护面弱化自查**：断言删除零/skip 零/todo 零/预期红消解零——14 例转绿 = 预期红消解的唯一合规通道兑现（建件 + 钉同步，非测试面改动）。

## 7. 临时产物处置

- 台账脚本/日志（gate 目录 C:\Users\87110\AppData\Local\Temp\expert-team20-gate\——仓外登记 scratch 面）：vitest-b4i2-base.json/vitest-b4i2-final.json/tsc-b4i2-base.txt/tsc-b4i2-final.txt + parse-b4i2.js/b4i2-snapshot.js/b4i2-footprint.js/b4i2-p0scan.js/b4i2-filestats.js——读数入账（§0/§5）后留档 gate 目录（iter-1 同构——仓内零足迹；项目根零 stray：本轮 vitest/tsc 输出全部直落 gate 目录零项目根临时文件）；
- 桌面推演脚本 E:\workspace\笔记本知识库\_scratch-b4\b4i2-desksim.js：仓外 scratch 工作区落位（架构师线 scratch 纪律——收官清理登记；仓内零足迹）。

## 8. 提交信息草拟（Phase 4 汇编用——本迭代零 git 操作；按实际定稿）

```
feat(renderer,core): 批4-iter2 C99 多标签分屏——标签模型纯核 reducer + prefs split 键 + PREFS_VERSION 3→4

- tab-state.ts 新建（§2.2 锁定面 + 预决 H 纯核）：openTab 幂等唯一集（D3 裁定——同 noteId 再开=重新激活不入二次集；tabId=noteId#集合序）/ closeTab 右侧优先回落无左侧（关末 tab→null 空态 selectNote(null) 承接；paneBNoteId 零联动）/ activateTab / setSplit 键形 normalize（clamp [0.2,0.8] + 非法回落 0.5 + 部分合并）/ findDualPaneNote 窗格级双开判定（§2.5 ConflictError 触发面数据面）/ shouldLoadContent 三层降载（§2.3）——信号源壳/TabBar/分屏双 pane = 施工轮承载面登记
- prefs split 键迁移四件套（§2.4）：PREFS_VERSION 3→4 bump（constants 三理由注释）+ v3→v4 迁移分支（quarantine 红线先于版本等值判定 + split 键零主动补写 + version 回写 4 best-effort）+ normalizeSplit 双表面（盘读/写合并——C46 宽容：enabled 非布尔回落 false/ratio 非有限回落 0.5/有限数 clamp）+ getData 读齐物化（viewState 键在面 split 零缺失防御；整键缺回落面零 split 键——六钉 toEqual 形状零漂移）
- 集成面（§2.4 零新频道）：types.ts viewState.split 类型 + ipc.ts PrefsViewStatePayload split 子载荷 + ipc-handlers split 透传
- 受控同步：batch1-contract-guards L84 + batch3-contract-guards L131 钉 3→4（最小 diff + it/expect 计数零漂移 + 旧值 assertion 面零残留）
- 对账：14 例转绿（tab-state 7 + prefs-split-layout 6 + guards it11 1——一次通过）；vitest 124 文件/2157 收集/2148 过/9 败（全数 batch4-guards it1-it9 iter-4/5 面）/收集失败 5→4 套件；typecheck 27→10（tab-state TS2307 + prefs-split-layout 16 错自然消解——禁删禁 cast 零触犯）；足迹恰 8 文件零 stray；零测试面触碰（三测试文件 SHA16 零漂移实证）；零新 IPC 零新依赖；桌面推演 25/25 PASS 建件前兑现
```

## 9. advisory（建议项——归编排者/施工轮/后续迭代）

1. **施工轮 TabBar/分屏双 pane 承载**（§2.2/§2.3——iter-1 §9-1/2 同族）：TabBar.tsx 新组件（app-body 顶部全宽横条 + App.tsx 增量 ≤30 行 + 窄窗 flex-wrap/横向滚动溢出防御 960px 走查面 + tab 间方向键流转/关闭钮可达键盘全路径 + D8 零 topbar 新增）+ ViewerEditor 分屏双 pane（实例上限 2/非激活 pane 首激活才渲染/pane B 零 tab 联动/分隔条拖拽运行时瞬态+拖止落盘节流）+ 信号源壳（useSyncExternalStore——view-state/summary-state/ai-view-state 先例族）+ selectNote 伴生接线（lib 层编排单点择一登记）+ 焦点 pane 语义（设计师线定稿）+ 脏 pane 关闭确认 draft-guard 协同核验（§2.7 登记项）+ view.split palette 动作（§6.7——commands.ts 面 bulk-pdf-plan 41 钉族碰撞预检义务 test-plan §5.2⑧ 在册）+ CONFLICT UI 交互（§2.5 重新加载单动作+披露——rig 走查面 test-plan §7.1）；
2. **test-plan §5.2 补登记候选**：batch3-contract-guards L131 同族钉碰撞面（§4-③ 登记缺口——本轮已受控同步兑现；编排者补登记或收官走查面承载裁定）；
3. **prefs L345 探针 4→5 后续受控轮同步候选**（§4-④——意外绿现态零台账影响；探针语义恢复 = it 标题 + 循环字面量 + 注释三点最小 diff，测试自身标题先例惯例「原探针字面量 3 现为合法版本，改探针 4」同族）；
4. **CHANGELOG v0.20.0 发版说明降级面登记承载**（§2.4 ④——v0.19.0 读 v4 文件隔离空档诚实披露；constants 注释已承载设计侧——Phase 4 打包代理发版时点落 CHANGELOG 面）；
5. **批 4 后续迭代施工面**（零触碰在册）：iter-3 C101（weekly-stats.ts——9 例 + EmptyState/周度视图组件 + 数据源只读聚合）、iter-4 C105（srs.ts/srs-service.ts——24 例 + SRS_VERSION 常量钉 + srs:due/srs:grade 频道 + MCP list_due_cards 17→18 + mcp-tools/mcp-batch3-tools 双钉受控更新）、iter-5 C106（note-crypto.ts——10 例 + note:encrypt/note:decrypt 频道 + NoteService 写路径钩子 + 思源排除 canary + 加密锁态视图）——tsc 余量 10 错全归三面测试文件。

## 10. RoleVerdict

**PASS** — 交付齐套：①tab-state.ts 纯核 reducer（六函数 + 三类型——§2.2/D3/预决 H 承载）②prefs 分屏键全链（constants bump + types/ipc/ipc-handlers 集成面 + prefs-service normalize/迁移/getData/setViewState）③受控同步双钉（batch1 L84 预登记在册 + batch3 L131 同族发现披露）④快照 b4-iter-2 含源文件镜像（七件 SHA256 双通道全等——iter-1g 教训承接）⑤14/14 全绿证据（一次通过 + 桌面推演 25/25 前置互证）⑥台账 2157/2148/9 + tsc 10（任务书「27 或减少」兑现）⑦本笔记（含受控同步登记）。门禁全数合规：足迹恰 8 文件零 stray（偏差归因 §4-①）/零测试面触碰（三测试文件 SHA16 零漂移实证 + 受控同步预登记义务兑现）/零新 IPC 零新依赖（9 runtime）/store.ts 零触碰（ADR-003）/零受保护面弱化（预期红谱系原样保留）。阻塞项：零。