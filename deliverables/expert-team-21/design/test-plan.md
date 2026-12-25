# expert-team-21 测试契约 — LocalKnowledgeBase 易用性专项 v0.21.0（test-plan.md · Phase 2 契约轮产物）

- 角色：QA「严过关」（测试工程师，MVP 开发专家团）——**写测试的角色 ≠ 写代码的角色**
- 日期：2026-12-25 ｜ 仓库：`E:\workspace\商城\knowledge-base`（基线 v0.20.0）
- 性质：**测试契约（用例级设计文本）**——本阶段零源码改动零测试代码落盘；Phase 3 施工轮按本契约逐迭代落测试代码。用例名与断言要点 = 测试契约权威（D-1 纪律：设计锁定文本与本案冲突时，断言机械改址/改名、语义零改动；**设计文本与测试契约冲突时测试胜**）。
- 前轮披露：上一轮派发因宿主运行时崩溃中断、零产物落盘（DECISION-LOG「Phase 2 中断披露与重派」条目在册）——本文为全新重派产物。
- 权威依据（按序实读）：① `docs/spec.md` §9 EARS（AC-G1~G5 + AC-01~11 + §9.3 双轨框架）+ §11 已知坑十条；② `docs/prd.md` §9.1/§9.2 验收详表 + §9.3 量化三指标；③ `docs/architecture.md` R1-R15 风险表 + 碰撞面三处在册 + §0 契约面基线；④ 既有测试实读（模式参照 12 文件，§1.1）；⑤ 先例体例 `deliverables/expert-team-20/batch4/test-plan.md`（红绿台账/碰撞面预登记/反作弊自检/D-1..D-7 体例承用）。
- 口径铁律：**一切计数以当轮实跑为准**——本文全部数字来自 2026-12-25 当轮实跑（vitest JSON reporter 全量 + tsc --noEmit），非记忆值非文档转抄；文档值与实跑值冲突处以实跑为准并披露（§0.3）。
- P0 合规声明：本文无 emoji 功能图标（测试断言中图标核验 = SVG 图标模块断言面——icon-governance 20 例受保护族承载，§2.1 AC-G2）；不推荐任何紫粉渐变；全文无「Welcome to」/「Lorem ipsum」类空洞占位文案；空态文案断言一律「简体中文 + 行动引导」口径。

---

## 0. 基线实测登记（当轮实跑——测试契约起点）

### 0.1 全量基线（2026-12-25 QA 契约轮实跑）

| 项 | 值 | 口径 |
|---|---|---|
| 测试文件 | **124 全绿** | `node node_modules/vitest/vitest.mjs run --reporter=json --outputFile=...` 全量当轮实跑（testResults 计数 124；JSON 落 `design/.scratch/baseline-probe.json`） |
| 用例总数 | **2200 全绿**（2200 过 / 0 败 / 0 收集失败 / pending 0 / todo 0） | 同上——numTotalTests/numPassedTests/numFailedTests/numPendingTests 亲验；DECISION-LOG L58「124 文件/约 2200 例全绿」口径复核成立 |
| typecheck | **0 错误** | `npm run typecheck`（tsc --noEmit 全 src）当轮实跑 exit 0 零诊断 |
| 环境 | Windows + node v26.15.1（便携）+ vitest ^2.1.9 | node 环境（零 jsdom——§1.1 核实）；vitest.config.ts 收集边界（deliverables/out/dist-mcp 排除）在册 |

### 0.2 受保护基线族逐族实数核定（任务书清单逐项——源码/测试实跑双证）

任务书所列受保护基线全部经当轮 vitest JSON 实跑核定，逐族实数如下（**零弱化基准 = 本表数值**）：

| 受保护面 | 任务书口径 | 实跑核定 | 测试文件（src/ 下） | 钉面锚点（实读） |
|---|---|---|---|---|
| note-service | 30 | **30** | core/__tests__/note-service.test.ts | 加解密写路径钩子加性挂载面（batch4-contract-guards it8 canary 联动） |
| bulk-service | 31 | **31** | core/bulk/__tests__/bulk-service.test.ts | — |
| siyuan 族 | 192 | **192**（client 23 + convert 43 + engine 48 + planner 67 + store 11） | core/siyuan/__tests__/ 五文件 | 另 main/__tests__/siyuan-sync-manager.test.ts 17（批 4 登记面，本轮零触） |
| history-service | 24 | **24** | core/__tests__/history-service.test.ts | — |
| draft-guard | 8 | **8** | renderer/lib/__tests__/draft-guard.test.ts | 分片渲染与编辑并发受保护面（PRD §10 并发行） |
| tokens | 13 | **13** | renderer/styles/__tests__/tokens.test.ts | 明暗双底 token 纪律（只增不改） |
| shortcuts | 131 | **131** | renderer/lib/__tests__/shortcuts.test.ts | **overlayOpen 21 项钉 :1128-1145**（noteKeyDialog 第 21 项已受控同步在册）；注册表冲突预检义务承载面 |
| ipc-contract | 59 | **59** | shared/__tests__/ipc-contract.test.ts | 无全局频道计数钉（Object.entries 循环三覆盖自适应——批 3 编排者亲读结论承用）；本轮零新频道零触碰 |
| contract-guards 族 | 零弱化 | **31**（batch1 10 + batch3 9 + batch4 12） | shared/__tests__/ 三文件 | 推送频道 8 枚钉（batch1）/PREFS_VERSION 钉（batch1 L84——批 4 已受控 4） |
| batch4-contract-guards 契约值钉 | IPC 93/palette 44/overlayOpen 21/版本常量钉 | **IPC 93 钉 :107-109**；**MCP 18 钉 :133-139**；**SRS_VERSION=1 钉 :156-159**；**PREFS_VERSION=4 钉 :175-179**；**INDEX_FILE_VERSION=1 钉 :181-186**；FRONTMATTER_KEYS 九键序钉 :177-178 | shared/__tests__/batch4-contract-guards.test.ts | palette 44 钉实位 = **bulk-pdf-plan.test.ts:57**（非 batch4 文件——任务书表述归并披露，§0.3）；overlayOpen 21 钉实位 = **shortcuts.test.ts:1128-1145** |
| item-list 族 | （碰撞面） | **4 + 4**（lock-badge 4 / search 4） | renderer/components/__tests__/ | §7 碰撞面三处在册承载 |
| 其余高频受保护面 | — | virtual-list 16 / weekly-stats 9 / tab-state 7 / srs 15 / srs-service 9 / note-crypto 10 / prefs-service 65 / prefs-split-layout 6 / prefs-view-state 8 / icon-governance 20 / mcp-tools 56 / mcp-batch3-tools 21 / video-task 26 / delete-confirm 29 / viewer-find 29 / headings 34 / url-sanitize 30 / advanced-filter 33 | 各自 __tests__ | 本轮消费面零改动纪律逐族在册（§2 各 AC 映射） |

### 0.3 文档口径与实跑口径差异披露（诚实登记——实跑为准）

| 差异 | 文档值 | 实跑值 | 处置 |
|---|---|---|---|
| tab-state.test.ts 例数 | architecture.md §1.1「13 例」；prd.md §1「多标签 14 例」 | **7 例**（batch4 test-plan §10.4 受控对齐后登记 7 例——153 行/7 it/27 expect，实跑复核成立） | 以实跑为准；architecture/prd 数值系受控对齐前陈旧口径——登记 advisory，不打回（本轮零改动该二文） |
| PRD §1「73 例契约在册」加总 | 虚拟滚动 16 + 多标签 14 + 周聚合 9 + SRS 24 + 加密 10 | 实测 16 + 7 + 9 + 24 + 10 = 66（多标签面若含 prefs-split-layout 6 则 72——均非 14 口径来源） | 同上——多标签例数口径陈旧；本契约以逐文件实跑数为准 |
| palette 44 钉归属 | 任务书「batch4-contract-guards（IPC 93/palette 44/overlayOpen 21/版本常量钉）」归并表述 | palette 44 钉实位 = bulk-pdf-plan.test.ts:57；overlayOpen 21 钉实位 = shortcuts.test.ts:1128-1145；batch4-contract-guards 实载 IPC 93/MCP 18/三版本常量/九键序 | §0.2 表已分列实位——碰撞面管理按实位执行（§7） |
| 五操作表⑤加密口径 | prd.md §9.3「现状死端（C119 Backlog），目标步数 v0.22 设定」 | spec.md §2 iter-1 = NoteKeyDialog 全链接线（R1 死入口修复升首件——编排者合并裁定 DECISION-LOG Phase 1 条目） | **Spec 为 QA 唯一依据**（spec.md §9 头注锁定）——iter-1 后加密可达，五操作表⑤按「iter-1 修复后实测步数」口径执行（§8.2）；PRD 口径滞后披露 |

---

## 1. 测试策略（先实读既有测试模式再定）

### 1.1 测试环境实读结论（模式参照 12 文件实读 + 基建核实）

实读参照：tab-state.test.ts（152 行/7 例——信号源纯核面体例标杆）/ weekly-stats.test.ts（119 行/9 例——本地时区夹具纪律）/ virtual-list.test.ts（154 行/16 例——双 import describe 族）/ srs.test.ts（EF 自适应逐档 toBeCloseTo 详断言）/ batch4-contract-guards.test.ts（188 行/12 例——源码级契约守护体例）/ item-list-search.test.ts（45 行/4 例——源码字面量结构断言）/ bulk-pdf-plan.test.ts（58 行/7 例——精确计数钉 + 受控更新头注链）/ item-list-lock-badge.test.ts（42 行/4 例——接入点数钉）/ shortcuts.test.ts（2013 行/131 例——注册表面 + overlayOpen 源码钉）/ ai-view-state.test.ts（状态推导纯函数 + 5 态 disjoint 夹具）/ video-task.test.ts（DI mock + window.kb 信封桩双手法）/ icon-governance.test.ts（P0 词法剥离扫描 + 30 名图标覆盖钉）。

**环境核实三结论**：

1. **node 环境，零 jsdom/DOM 测试基建**——package.json devDependencies 零 jsdom/happy-dom/@testing-library/react；全仓 124 测试文件零 `@vitest-environment` 指令；vitest.config.ts 零 environment 配置。既有测试对组件面的全部承载手法 = 源码级结构断言（readFile + indexOf/toContain/toHaveLength——item-list-search/item-list-lock-badge/icon-governance/shortcuts overlayOpen 钉四先例）+ 纯函数面 + 信号源面。**组件 UI 面自动化测试在本仓不可达，属基建事实非本轮缺口**。
2. **渲染层信号源模块 vitest-node 可收集（当轮探针实证）**——design/.scratch/probe-import-chain.test.mts 四探针全过（4 tests passed 456ms）：`view-state.ts`（store/kb/react-markdown 全链 import 安全）/`note-key-dialog.ts`（react 信号源）/`commands.ts`（store 链）/`shortcut-table.ts`（buildShortcutTable() 返回 9 枚）。模块顶层零 window/document 依赖（store.ts:1106-1108 navigator 防御式在册；kb.ts api() 仅方法调用期触 window——:93-98）。**推论：本轮全部新增 lib 层信号源/纯函数/编排面测试可在既有 node 环境落地，零基建新增零依赖新增**。
3. **window 依赖面有成熟桩先例**——video-task.test.ts:141-204（window.kb 信封桩：`(globalThis as unknown as { window: unknown }).window = { kb: kbStub }` + savedWindow 保存还原 beforeEach/afterEach）+ bulk-pdf-export.test.ts 同款先例 + VideoTaskDeps 依赖注入 mock 先例（video-task.test.ts:5 头注「编排分支经依赖注入 mock 全覆盖——无需 window」）。**凡测试触编排面（setViewMode/kb 包装/store 三动作），契约钉死桩手法沿用先例，禁止为测试改动源码注入点以外的任何面**。

### 1.2 组件 UI 面策略——五档覆盖口径与边界诚实披露

本项目渲染层组件测试可达性核实结论 = **无 jsdom/DOM 测试先例（§1.1 结论 1）**。组件 UI 面按以下五档口径覆盖，逐档边界诚实披露：

| 档 | 手法 | 适用面 | 仓内先例 | 边界披露 |
|---|---|---|---|---|
| A 纯函数外提 | 组件内逻辑外提 lib 纯函数单测（本轮新增逻辑面一律要求外提——迭代清单逐处钉落位提案） | 四计数聚合/周窗消费/评分状态机/窗口切片编排/分片调度决策/键位映射/到期文案 | virtual-list.ts computeWindow（组件逻辑外提 lib 的先例本体）；weekly-stats/viewer-chunk 同族 | 外提是施工轮义务非可选项——契约逐文件钉「外提落位提案」；施工轮若裁量不外提须登记降级面（结构断言 + rig 兜底）并披露 |
| B 信号源单测 | 模块级信号源（useSyncExternalStore 族）状态机直测 | note-key-dialog（已建 122 行零测试覆盖——本轮补测）/review-session（新建五态）/view-state split 切片（R13 断链修复面）/tab-state（已建 7 例受保护零触） | tab-state.test.ts 体例（纯核 + 会话态确定性双跑同构）；note-key-dialog.ts/view-state.ts 探针实证可收集 | 信号源单测辖状态机与数据面，**不辖 JSX 渲染结果** |
| C window.kb 信封桩 | 编排面（prefs 写/IPC 包装/store 动作）经桩捕获载荷断言 | kb.ts 四包装（srsDue/srsGrade/noteEncrypt/noteDecrypt）/view-state setViewMode 编排/split 写面载荷 | video-task.test.ts:141-204；bulk-pdf-export.test.ts | 桩断言辖「调用形状与载荷」，不辖主进程真实行为（真实回环归 rig） |
| D 源码级结构断言 | readFile + 字面量/计数/落点断言钉组件接线形态 | badge-enc 接入/batch5 组件在位 canary 族/ItemList 分支在位/快捷键表第二暴露面/局部键零注册面 | item-list-search.test.ts/item-list-lock-badge.test.ts/icon-governance.test.ts/shortcuts.test.ts:1128 四先例族 | 结构断言钉「接线在位与形态」，不钉渲染正确性；字面量钉对重构敏感——碰撞面纪律（§7）适用 |
| E rig 走查 | 隔离 userData + 种子库实跑走查（双轨验收框架体感轨） | 全部 JSX 渲染面：三态表单/卡片三步范式/标签溢出承载/双 pane 分片渐进/徽标视觉/kbd 徽章视觉/960px 边界/明暗双底 | expert-team-20 往轮 rig 纪律（§8 脚本化口径） | **零 DOM 自动化——渲染正确性最终由 rig 截图走查 + 人工/评审者判读承载**；此为诚实边界，不以「结构断言绿」冒充「UI 验证绿」 |

**不引入 jsdom 裁定**：引入 jsdom/@testing-library = 新增 devDependency + 新测试基建 = 违背零新增依赖纪律精神与往轮「无 jsdom 基建豁免口径」成文纪律（item-list-lock-badge.test.ts:3 头注原文承用）；且本轮五迭代组件面均为「既有信号源/纯函数 + 组件皮肤接线」，A-D 四档已覆盖全部可判定逻辑面。**边界诚实披露**：iter-1 至 iter-5 全部新增 JSX 渲染行为（对话框表单交互/卡片揭示动效/标签拖拽/分屏比例交互等）在 Phase 4 前无自动化回归面——该缺口逐 AC 在 §2 映射表「rig 承载」列如实登记，不掩盖。

### 1.3 node 环境可单测面清单（本轮四特性域逐一核定）

| 面 | 可单测性 | 依据 |
|---|---|---|
| review-session 五态状态机（新建） | **可**——纯 reducer + 信号源双导出（tab-state「纯核 reducer + 信号源壳双导出」先例同构）；srs:due/srs:grade 消费经注入（DI 或 window.kb 桩） | 批 4 DESIGN L733 五态规划（idle/cardFront/cardBack/graded/sessionDone）；shared/srs.ts SrsGrade 值域 'again'/'hard'/'good' 实读在册（:38） |
| view-state split 切片（R13） | **可**——recordViewStateSlice/getViewState 纯记录面直测；setViewMode 编排面经 window.kb 桩（§1.1 结论 3）；split 键形 normalize/clamp 纯逻辑消费 tab-state setSplit（已测 7 例受保护零触） | view-state.ts 探针实证可收集；split 持久化后端 prefs-service.ts:107-199/:560-591 已建成（prefs-split-layout 6 例受保护） |
| weekly-stats 消费面 | **可**——computeWeekRange/countWeeklyActivity 已测 9 例（受保护零改动消费）；本轮新增四计数聚合外提纯函数（weekly-summary 落位提案 §3 iter-2）可测 | weekly-stats.test.ts 本地时区夹具纪律承用（localIso 构造器先例） |
| 基线纯函数（computeWindow/chunkBodyByBlocks/srs 调度/note-crypto/tab-state） | **可且受保护**——virtual-list 16/srs 15/note-crypto 10/tab-state 7 例在册零弱化；本轮接线面新增逻辑一律外提新纯函数测试，**零改动既有纯函数** | architecture §2.1「零改动消费或调度器外提择一登记」 |
| NoteKeyDialog 信号源（已建） | **可**——note-key-dialog.ts 122 行当前**零测试覆盖**（全仓 grep 零命中测试引用——实读核实）；open/close/busy/tryClose/mode 全可直测 | 本契约 iter-1 补测（B 档）；R1 死入口修复的数据面自证 |
| kb.ts 四包装（施工轮增量） | **可**——window.kb 信封桩捕获载荷（C 档先例双文件在册） | preload 白名单 :124-130 已在位（实读核实）；包装方法现缺位（grep 零命中——实读核实）= 红相位承载面 |
| 组件 JSX 渲染面 | **不可**——五档口径 A-D 部分钉 + E rig 兜底（§1.2） | §1.1 结论 1 |

### 1.4 契约守护族策略（contract-guards 零弱化）

- **既有守护族零触碰零弱化**：batch1/batch3/batch4-contract-guards（10/9/12 例）+ ipc-contract 59 + bulk-pdf-plan 44 钉 + shortcuts 131 + icon-governance 20 + mcp-tools 56/mcp-batch3-tools 21——本轮设计目标「零新增 IPC 频道/零新增 palette 动作（44 顶格，view.split 若入批走受控）/零新增 overlayOpen 项（21 顶格）/零新 MCP 工具/零版本常量 bump」使上述钉面**全部保持现值即绿**；任何一钉漂移 = 契约违约信号（§5 反作弊门 + §7 碰撞面协议双通道拦截）。
- **本轮新增守护文件（新建非扩展）**：`src/shared/__tests__/batch5-contract-guards.test.ts`（命名 D-1 提案——「批 5」= v0.21.0 单批口径，编排者可裁量改址 et21-contract-guards 同语义；batch1/3/4 先例族）——承载本批增量契约面 13 例（§2.1 批次级 + §3 逐迭代清单）：kb.ts 四包装存在性（红相位 → iter-1/iter-3 转绿）+ 组件接线 canary 族（NoteKeyDialog 挂载/badge-enc/WeeklyView/review-session/review 分支/StatusBar 到期位/TabBar/view-state split/ViewerEditor 参数化——逐迭代红转绿台账）+ 注册表面 9 枚不变绿守护。**体例 = batch4-contract-guards 源码级断言族承用**（readFile + 专指正则/cast 访问模式零 TS2339 噪声）。
- **与既有钉面零重复纪律**：batch5 守护只钉「本批增量面」——IPC 93/palette 44/overlayOpen 21/版本常量已由 batch4-contract-guards/bulk-pdf-plan/shortcuts 钉死，batch5 **不重复钉**（重复钉 = 漂移时双红噪声，无判别力增益）；batch5 it5 注册表 9 枚不变钉为 shortcuts 131 例的补充面（注册表长度 vs 行为匹配——disjoint 登记）。

### 1.5 红绿相位与台账机制（逐迭代施工序纪律——批 4 三侧台账承用）

每迭代施工序（契约钉死）：**① 测试文件先落（红相位登记）→ ② 模块/接线施工（转绿）→ ③ 全量重跑 + 三侧台账登记 → ④ 反作弊门五禁扫描（§5）→ ⑤ 提交**。

- 三侧台账（绿守护/预期红/收集失败）逐迭代登记——批 4 test-plan §5.3 闭合等式体例承用（绿 + 红 = 收集侧；收集侧 + 收集失败 = 新增总例；基线 + 收集侧 = 全量收集数）。
- 红相位 typecheck 噪声预登记：TS2307（未建模块 import——kbd-hints/review-session/weekly-summary/list-window/viewer-chunk-schedule 五新模块面）为预期红噪声，**消解口径 = Phase 3 建件自然清除，禁以删测试/去 import/弱化断言/加 any 消除**（批 4 D-2/D-6 纪律承用）。
- 已建面补测例外：note-key-dialog.test.ts/view-state.test.ts 为「已建面补测」——import 面全既有零 TS2307，断言现值行为即绿（若信号源行为正确）或红显形缺陷（R1 死入口修复自证面）；**补测文件零 skip 零 todo，红即缺陷登记打回，非「预期红」**。
- 收集失败套件不计入 numTotalTests（批 2/3/4 口径同构）；台账闭合等式逐迭代 node 解析 JSON 亲验。

---

## 2. EARS 逐条测试用例设计（spec.md §9 唯一依据——用例名与断言 = 契约权威）

> 映射体例：每 AC 一行/组——EARS 条款 → 测试面分配（A-E 档，§1.2）→ 用例名（describe > it 摘要）→ 断言要点。用例名为 Phase 3 落码权威（可机械改址改名，语义零改动）。

### 2.1 批次级通用 AC-G1~G5（每迭代必过——机械核验面，非新增例承载）

| AC | EARS 条款 | 测试面与机械核验方法 |
|---|---|---|
| AC-G1 | While 任一特性实现完成，When 执行 npm run typecheck + npm test 全量，系统必须零类型错误且测试全绿（受保护基线逐族零弱化） | **机械核验**：每迭代①全量 `vitest run --reporter=json --outputFile=`（node 直跑防 npm notice 污染——Spec §11 坑七）+ ②`npm run typecheck` exit 0 + ③逐族例数与 §0.2 基准表对比（node 解析 JSON——parse 脚本先例 .scratch/parse-baseline.js）+ ④反作弊五禁扫描（§5）。**判定**：受保护族任一族例数下降/文件消失/新增 skip = P0 阻断；基线总例数只增不减（§9 增长预估为下限参照）。 |
| AC-G2 | While 任一新增 UI 存在，When 按 960px 最窄窗口走查，系统必须无竖排挤压/溢出遮挡，明暗双主题达标，图标为统一 SVG 模块（非 emoji） | **rig 走查面（E 档）+ 守护面引用**：①960px 硬边界 = rig Emulation.setDeviceMetricsOverride（视口仿真——Spec §11 坑九：CDP 无窗口方法）+ 双档截图走查；②明暗双底 = rig 截图双档 + tokens 13 例受保护（零 token 增量天然合规——Spec §8）；③**图标核验 = SVG 模块断言**：icon-governance 20 例受保护零弱化（30 名覆盖钉 :496/零 hex 色值钉 :557/尺寸 token 钉 :526）+ batch5 守护「icon-paths 零新增名」引用面（icon-governance 已钉——不重复）+ P0 emoji 正则扫描 node 脚本（UTF-8 显式——Spec §11 坑六 findstr 码页教训；正则面 = qa.md P0-1 口径 `[\x{1F300}-\x{1F9FF}\x{2600}-\x{26FF}\x{2700}-\x{27BF}]`，扫描域 = 全 renderer 除 __tests__——icon-governance :409 同口径）。 |
| AC-G3 | While 任一 palette 相关改动，When 核对动作计数，系统必须 44 顶格零新增（或 view.split 受控 45 且 D6 登记在册） | **守护钉 + 实数扫描双通道**：①bulk-pdf-plan.test.ts:57 `toHaveLength(44)` 零改动即绿（零新增目标达成自证）；②node 脚本实数复核 commands.ts `id: '` 正则计数（bulk-pdf-plan 同源口径）；③若 D6 裁定 view.split 入批 → 受控更新协议（§7.2）：expected 44→45 + 头注 D6 登记（本轮任务书独立裁定，不得援引批 4 先例自动放行——architecture R5 纪律）+ 行为例只增。 |
| AC-G4 | While rig 走查执行，When 隔离 userData + 种子库 + PID-scoped 树杀，系统必须保证真实库 E:\tool\zsk 与其 data 目录前后全等 | **rig 隔离纪律 + 全等校验脚本**（§8.1 脚本化口径）：--user-data-dir 金丝雀（APPDATA 隔离无效——Spec §11 坑五：Electron 走注册表已知文件夹）+ 种子库落临时目录 + PID 记录 + PID-scoped taskkill（严禁 /IM——坑四）+ --disable-features=CalculateNativeWinOcclusion（坑四）+ 真实库前后全等校验 = 独立只读元数据清单对比脚本（walk 目录树 path/size/mtimeMs 清单前后零漂移——**不读文件内容不写任何面**）；诚实披露：若「零触达」口径含元数据读取禁止，则降级为「rig 隔离参数自证（全路径指向临时目录）+ 进程树作用域自证」双证据（往轮 mtime 自证体例——batch4 test-plan §6-7 承用）。 |
| AC-G5 | While 任一键盘面新增，When 执行注册表冲突预检，系统必须零 shortcuts 131 例弱化（局部键非注册面须头注登记） | **守护 + 预检义务**：①shortcuts 131 例零弱化（AC-G1 逐族对比承载）；②batch5 it5 注册表面钉：`buildShortcutTable().length === 9`（shortcut-table.ts:344-452 现值 9 枚——mod+f/mod+s/esc/?/mod+k/mod+o/mod+e/mod+d/mod+j 实读核定）+ shortcutRegistry 注册循环 :452-454 零漂移；③ReviewView 1/2/3 = 会话局部键（组件局部 keydown——R12 预检：非 window 级非注册面）——**头注登记义务**（review-session.ts/ReviewView.tsx 建件头注登记「局部键非注册面」+ batch5 守护可增「ReviewView 组件零 window.addEventListener('keydown') 结构断言」canary）；④TabBar 切换键族若增 = 注册表冲突预检义务（R7——mod+数字族现空缺实读核实：m/o/e/d/j/f/s/k/?/Esc 已占用）+ 131 例零弱化回检。 |

### 2.2 特性级 AC-01~AC-11（逐条用例级契约）

#### AC-01 NoteKeyDialog 可见对话框与错误三分类（P0，iter-1）

**测试面分配**：B 档信号源单测（主承载）+ D 档结构断言（挂载/披露文案接线）+ E 档 rig（表单交互/错误披露渲染）。错误三分类数据面 = note-crypto 10 例受保护零触引用（wrong-passphrase/corrupt/unsupported-version 三值实读核定 note-crypto.ts:68——零改动消费）。

**新建 `src/renderer/lib/__tests__/note-key-dialog.test.ts`**（已建面补测——122 行信号源当前零测试覆盖，§1.3 实读核实；9 例）：

| # | 用例名（it 摘要） | 断言要点 |
|---|---|---|
| 1 | palette 动作同信号源：openNoteKeyDialog('encrypt', noteId) → open=true/mode='encrypt'/noteId 正确 | R1 死入口修复数据面自证——commands.ts:387-398 note.encrypt run() 消费同一 openNoteKeyDialog（:395 实读）；状态四键逐键断言 |
| 2 | 三态入口：'unlock'/'decrypt' 模式与 noteId 正确传递 | mode 三态一对话框（note-key-dialog.ts:29 NoteKeyDialogMode 联合类型）；多入口 OQ9 防行为分叉（:92-93 头注登记面） |
| 3 | busy 任务锁：open 且 busy 时再入 openNoteKeyDialog no-op | :95 `if (current.open && current.busy) return` 现值行为——importDialog/clipDialog 任务锁族纪律 |
| 4 | closeNoteKeyDialog busy 期不关 | :102 `if (current.busy) return`——遮罩/Esc 不关纪律；busy 解除后可关 |
| 5 | setNoteKeyBusy 关框后零效防御 | :109 `if (!current.open) return` 早退零通知 |
| 6 | tryCloseNoteKeyDialog 层语义：开 → 关闭且返回 true；关 → false | Esc 序表工具对话框族段末消费面（clipDialog 之后 lightbox 之前——:113-122 头注）；closeTopLayer 单入口纪律联动 |
| 7 | isNoteKeyDialogOpen = overlayOpen 第 21 项消费面 | App.tsx:259 plain 读取同源（shortcuts.test.ts:1145 21 项钉联动——零新增自证） |
| 8 | 顺序状态旅程全路径：open → busy 置位 → close 被拒 → busy 解除 → close 成功回 INITIAL_STATE | 状态机全路径覆盖（open/mode/busy/noteId 四键组合转移）；终态 = INITIAL_STATE :43 深相等 |
| 9 | 快照引用稳定性 + 订阅通知计数 | getNoteKeyDialogState 零写入同引用（useSyncExternalStore getSnapshot 要求——:31 头注）；subscribe 后写入 notify 恰一次、退订后零通知（零泄漏） |

**D 档结构断言（batch5-contract-guards it3 承载，§3 iter-1）**：App.tsx NoteKeyDialog 挂载条件渲染 canary（import + open 条件渲染特征——clip-dialog 同族挂载先例形态，施工轮定稿后钉字面量）+ ViewerEditor 动作行「加密」双入口 canary（OQ9——spec §7 视图清单）。
**E 档 rig**：palette「加密笔记」点击 → 对话框可见（AC-01 核心验收）；口令错误 → wrong-passphrase 分类披露渲染；文件损坏 → corrupt 披露；不可恢复性硬闸文案逐字（设计师线定稿词族——「密钥丢失将无法恢复此笔记」族）；busy 期按钮禁用。
**零触声明**：note-crypto.ts 10 例/note-key-dialog.ts 源码零改动（信号源零改动纪律——spec §7 视图清单「note-key-dialog.ts 信号源（零改动）」）。

#### AC-02 badge-enc 徽标与 unlock 锁定态（P0，iter-1）

**测试面分配**：D 档结构断言（主承载）+ 受保护钉零触碰自证 + E 档 rig。

| # | 用例/断言 | 断言要点 | 落位 |
|---|---|---|---|
| 1 | badge-enc 独立结构类名接入：ItemList 行 meta 区「已加密」文本徽标在位 | ItemList.tsx 源码含 badge-enc 类名挂载（独立结构类名——R6 裁定：badge-enc ≠ badge-lock 正则面 disjoint）；接入点数恰 1（加密徽标单点——防重复接入） | batch5 it4（红 → iter-1 绿） |
| 2 | badge-lock 接入点数 = 3 零漂移自证 | item-list-lock-badge 4 例受保护零弱化（:21-22/:26/:35/:41 四面 ×3 计数——§7.3）；badge-enc 新类名零触碰 badge-lock 正则面 | 既有 4 例 + batch5 it4 联动 |
| 3 | 加密判别同源：isEncryptedFile 消费（note-crypto 零改动资产复用） | ItemList 徽标判定消费 isEncryptedFile（batch4-contract-guards it7 canary 同族口径）；零新增 IPC 零新增存储 | batch5 it4 或独立结构断言 |
| 4 | unlock 锁定态渲染面 | EncryptedNoteError（note-crypto.ts:93——会话无密钥面）→ 阅读区锁定态 + openNoteKeyDialog('unlock', noteId) 自动面入口（note-key-dialog.ts:92-93 多入口登记） | E 档 rig（ViewerEditor 锁定态渲染 + 解锁浮层）+ D 档 canary（ViewerEditor 锁定态消费面——施工轮定稿钉） |

**E 档 rig**：加密成功后 ItemList 行「已加密」徽标可见；打开加密笔记会话无密钥 → unlock 锁定态；解锁后可读。

#### AC-03 C122 键位提示体系（P0，iter-1）

**测试面分配**：A 档纯函数外提（映射面）+ D 档结构断言（徽章接线）+ E 档 rig（纯键盘路径实测）。

**新建 `src/renderer/lib/__tests__/kbd-hints.test.ts`**（新模块——落位/命名 D-1 提案 `lib/kbd-hints.ts`，Phase 2 设计轮设计师线键帽族裁决案 A/B 不影响本契约语义；7 例，红相位收集失败族）：

| # | 用例名 | 断言要点 |
|---|---|---|
| 1 | 映射表形状钉：高频动作集合逐一 keys 值登记 | 搜索（search.focus mod+f 族）/快速切换（switcher.open mod+o）/命令面板（palette.open mod+k）/视图切换/复习/快收集（capture.open mod+j）/帮助（help.open ?）——**逐动作断言 keys 或 null 显式登记**（审计表面——覆盖结果入迭代笔记，architecture §1.3 缺口面）；夹具与 shortcut-table.ts:344-452 注册表同源核对 |
| 2 | 有绑定面：help.open → '?'（注册表同源直查） | ShortcutRegistry/lookup 消费（零双源——映射函数消费 buildShortcutTable 或注册表，源码断言联动）；formatCombo 显示文案消费既有纯函数（shortcuts.ts:119——131 例受保护零触） |
| 3 | 无绑定面：view.weekly/view.review/note.encrypt 等 → null（假徽章零） | null 面显式断言——「无绑定者不显示假徽章」数据基础（AC-03 核心）；夹具覆盖无绑定动作 ≥5 枚 |
| 4 | 未知动作 id 防御 → null | defensive 面（palette 动作表与注册表 id 交集外零假绑定） |
| 5 | 注册表面零增量自证：映射消费不新增注册 | buildShortcutTable().length === 9 联动（batch5 it5）——映射面纯读取零注册副作用 |
| 6 | 覆盖审计例：高频动作键位覆盖率 ≥ 设计定稿目标 | 审计表（动作 id × 绑定键 × 覆盖判定）入迭代笔记；**未覆盖动作显式登记为设计缺口非测试失败**（诚实口径——覆盖率目标值 Phase 2 设计定，D-1 登记） |
| 7 | palette 动作 id 与注册表 def id 交集面钉 | 实读核定交集现值 = {help.open}（commands.ts 44 枚 id 与 shortcut-table 9 枚 def id 交集——note.daily vs daily.open 等异 id 面登记）；语义映射表（若设计裁定跨 id 映射——如 view.focus ↔ focus.toggle）以设计定稿为准，D-1 机械改址预授权 |

**D 档结构断言**：CommandPalette/QuickSwitcher 条目行 kbd 徽章类名接线 canary（palette-row 族内——施工轮定稿类名后钉；batch5 守护或独立结构断言文件二选一，Phase 2 设计定）；快捷键表第二暴露面（StatusBar 或设置面——spec §7 视图清单「Phase 2 设计定」）canary。
**E 档 rig**：「搜索 → 打开 → 文内搜索」纯键盘全程零鼠标实测（mod+k → 输入 → Enter → mod+f——键击数记录入五操作表②，§8.2）；palette 条目 kbd 徽章可见性目检（有绑定者显/无绑定者隐）。
**零触声明**：shortcut-table.ts/shortcuts.test.ts 131 例零改动（键位零新增注册——本轮设计目标）；CommandPalette/QuickSwitcher 组件面 rig 承载。

#### AC-04 WeeklyView 周度回顾（P0，iter-2）

**测试面分配**：A 档纯函数外提（四计数聚合——新模块）+ B 档零（weekly-stats 受保护消费）+ D 档结构断言（ItemList 分支）+ E 档 rig（组件渲染/空态/入口双轨）。

**新建 `src/renderer/lib/__tests__/weekly-summary.test.ts`**（新模块——落位 D-1 提案 `lib/weekly-summary.ts`；weekly-stats.ts 零改动消费纪律——architecture §6 iter-2 行「lib\weekly-stats.ts(零改动消费)」；7 例，红相位收集失败族）：

| # | 用例名 | 断言要点 |
|---|---|---|
| 1 | 四计数聚合常规面：created/updated/reviewed/todoDone | 输入 notes/recent/todos 夹具 → 四计数对象逐键断言（spec §7 视图清单「四计数」口径；weekly-stats 头注登记组件施工域三项承用） |
| 2 | 双计口径对齐：created/updated 与 countWeeklyActivity 同夹具同结果 | 消费面一致性（零双源漂移——同夹具双函数结果相等断言；weekly-stats.test it2 重叠双计口径联动） |
| 3 | 空集四零：空 notes/空 recent/空 todos → 全零计数 | EmptyState 数据面安全（「本周还没有动静」空态词族触发条件——DESIGN L234 判据定稿方向；零除零抛错） |
| 4 | 只读聚合不可变：入参深相等保持 | weekly-stats.test it4 同纪律（零原地改动——「只读聚合」红线） |
| 5 | NaN/无效日期防御对齐 | countWeeklyActivity NaN 零计入口径消费（Date.parse 周窗毫秒比较——weekly-stats 现值行为联动） |
| 6 | 随机回顾队列入口面：pickRandomNote 消费同源 | commands.ts:250-257 view.randomReview 已接 pickRandomNote（实读核实）——WeeklyView 按钮消费同函数零新逻辑（注入夹具或源码断言二阶段——D-1） |
| 7 | 周窗边界对齐：computeWeekRange 消费（跨年/跨月夹具） | ISO 8601 周一起契约（spec §2 iter-2 行「周窗 ISO 8601 契约」）；weekly-stats 9 例受保护零触——本例为消费面集成断言（同夹具同周界） |

**D 档结构断言**：ItemList.tsx viewMode==='weekly' 分支在位 canary（batch5 it7——红 → iter-2 绿；现值 ItemList 仅 calendar :580/database :598 两分支，weekly 落普通列表 = 静默降级现状——architecture §1.3 缺口 2）；ViewModeSwitch 第四段（CalendarView.tsx:77-99 分段控件面——组件 rig）。
**E 档 rig**：palette「周度回顾」（commands.ts:191 既有动作）进入即见周度内容（**死端消除核心验收**）；分段控件第四段同达（入口双轨 OQ9——设计定稿）；零活动周空态文案 + 行动引导；明暗双底 960px 走查。
**零触声明**：weekly-stats.ts 零改动（9 例受保护）；view-state setViewMode('weekly') 编排面归 iter-4 view-state.test 覆盖（§AC-07）——iter-2 当期经 commands.ts run() 消费（run 面 rig 承载）。

#### AC-05 ReviewView 复习卡闭环（P0，iter-3）

**测试面分配**：B 档信号源单测（主承载——五态状态机新建）+ C 档 kb 包装桩 + A 档文案纯函数 + D 档结构断言 + E 档 rig。**本 AC 为五迭代最大新建逻辑面**（architecture §7 核定「非已建待接线——L 级 UI 工程件」）。

**新建 `src/renderer/lib/__tests__/review-session.test.ts`**（新模块 `lib/review-session.ts`——批 4 DESIGN L733 五态规划 idle/cardFront/cardBack/graded/sessionDone；14 例，红相位收集失败族 + TS2307 预登记）：

| # | 用例名 | 断言要点 |
|---|---|---|
| 1 | 初始 idle 态：未拉取队列 | 五态起点 idle（reviewActive 信号源缺省——C-19 信号源族同构「状态直持」面）；零队列零卡面 |
| 2 | 队列拉取 → cardFront：srs:due 消费 SrsDueCard 形状透传 | 注入队列夹具（cardId/noteId/ordinal/nextDue/interval/repetitions/lapses 全形状——shared/srs.ts:82-90 实读）；**SRS_DUE_MAX=200 上限口径**（constants.ts:275——limit 校验上界单一来源，architecture §1.4 接线方案）；首卡 = dueAt 升序首位（filterDueCards 口径消费——srs 15 例受保护零触） |
| 3 | cardFront → 揭示 → cardBack | 三步范式记忆 → 揭示（思源范式——spec §3.5 证据锚点）；翻面键空格/Enter 语义为组件面（rig），状态机面断言 transition cardFront→cardBack 合法转移 |
| 4 | cardBack 评分三档 → graded：srs:grade 消费（SM-2 EF 先行序） | 'again'/'hard'/'good' 三档（SrsGrade 值域 :38 实读——键盘 1/2/3 映射面：1=again/2=hard/3=good，DECISION-LOG L55 延期项兑现）；scheduleCard 消费（EF 先行序——shared/srs.ts 受保护，零直写侧车——SrsService 独占写纪律 spec §6） |
| 5 | graded → 下次复习时间披露 + 队列自动前进 | 评分后披露 nextDue（scheduleCard 返回消费——排期可见性 AC-05 核心）；队列前进至下一卡 cardFront（队列游标推进断言） |
| 6 | 队列耗尽 → sessionDone | 终态卡单面纪律（批 4 登记面）；dueRemaining 终泵（队列计数更新——architecture §1.4「dueRemaining 终泵」） |
| 7 | 零到期 → 空态面 | idle + 空标记（EmptyState 数据面「今日无待复习卡片」+ 标记卡引导词族——PRD §9.2 C118 第四条）；零队列零评分调用 |
| 8 | Esc 中止 → idle 零确认；未评分卡零写 | Esc 会话语义（spec §7 视图清单「Esc 中止回 idle 零确认」）；**未评分卡零写断言**：srs:grade 注入桩零调用计数（评分已落盘语义——已评分卡不回滚） |
| 9 | 评分值域防御：档外输入 no-op | 'again'/'hard'/'good' 三值外输入（如 'forgot'/数字档）→ 零状态变更零 grade 调用（TS 值域编译期 + 运行时防御双层——srs.test 数字档退役先例口径承用） |
| 10 | 加密笔记边界：密文卡零入队 | isEncryptedFile 判别消费（note-crypto 受保护资产）——密文卡 noteId 零入队 + 披露边界（AC-06 While 条款数据面；R14 施工轮核验项——注入密文夹具） |
| 11 | 双跑同构：同操作序列确定性 | tab-state.test it4 同纪律（零随机零落盘——信号源壳可测前提） |
| 12 | 信号源订阅面：notify/退订零泄漏 + 快照引用稳定 | note-key-dialog.test it9 同族（useSyncExternalStore 消费面） |
| 13 | 会话局部键零注册面自证 | 1/2/3 键 = 组件局部 keydown（R12 预检）——状态机面零注册副作用；联动 batch5 it5 注册表 9 枚不变（§2.1 AC-G5） |
| 14 | srs:due 失败降级面：「暂不可用」披露而非静默 | IpcResult 错误 → 会话态披露标记（PRD §10 错误状态行「srs:due 失败降级为暂不可用披露而非静默」）；注入失败信封夹具 |

**新建 `src/renderer/api/__tests__/kb-wrap.test.ts`**（api 目录首个 __tests__——C 档；window.kb 信封桩 video-task.test:141-204 先例同款；iter-1 落 noteEncrypt/noteDecrypt 4 例，iter-3 扩展 srsDue/srsGrade 4 例——扩展只增零弱化）：

| # | 用例名 | 断言要点 |
|---|---|---|
| 1 | noteEncrypt 包装：载荷 {noteId, passphrase} 透传 + IpcResult 信封解包 | kb.noteEncrypt 消费 IPC.NoteEncrypt（preload :129-130 白名单同源）；**passphrase 传输面即弃零渲染层密钥材料**（preload :127-128 头注纪律——桩捕获断言载荷形状） |
| 2 | noteDecrypt 包装：同族透传 + 解包 | 同上 note 域 |
| 3 | 错误信封 → KbError：ok=false 五类错误码透传 | unwrap 先例（kb.ts:85-90）；NoteCryptoError 三分类经错误码面披露（VALIDATION/INTERNAL 映射——note-crypto.ts:74-82） |
| 4 | srsDue 包装：队列拉取透传（iter-3 扩展） | IPC.SrsDue 消费 + SrsDueCard[] 形状 |
| 5 | srsGrade 包装：{cardId, grade} 载荷透传（iter-3 扩展） | IPC.SrsGrade 消费 + 三档值域 |
| 6 | 白名单方法面存在性（4 包装齐备自证） | kb 对象 srsDue/srsGrade/noteEncrypt/noteDecrypt 四方法 typeof function（batch5 it1/it2 源码断言联动——行为面 + 存在面双通道） |

**新建到期文案纯函数面**（落位 D-1 提案 `lib/srs-due-hint.ts` 或 StatusBar 伴生 lib——C-8 零点击语义纯文本先例 + video-task PHASE_TEXT 文案单点纪律；4 例，红相位）：N=0 → 不渲染（null/空串）；N>0 → 「今日 N 卡待复习」逐字；N=1 单数面；SRS_DUE_MAX 边界（200 上限口径显示）。

**D 档结构断言**：review-session.ts 五态信号源在位 canary（batch5 it8）；ItemList viewMode==='review' 分支在位（batch5 it9——现值零分支）；StatusBar 到期位消费面 canary（batch5 it10——StatusBar.tsx:32-76 现值无到期位，architecture §4.2 缺口 1）。
**E 档 rig**：palette「复习视图」→ 死端消除（spec §12 步 3 iter-3 流）；卡面正面 → 揭示 → 1/2/3 评分 → 下次复习时间披露 → 队列前进全链；StatusBar「今日 N 卡待复习」可见（C126）；零到期空态；Esc 中止。
**零触声明**：shared/srs.ts（15 例）/core/srs-service.ts（9 例）/srs:due/srs:grade 频道（batch4-contract-guards it1 钉）零改动；侧车独占写纪律（组件面零直写 .kbmeta/srs.json）。

#### AC-06 C126 到期披露（P1，iter-3）

| # | 用例/断言 | 断言要点 | 落位 |
|---|---|---|---|
| 1 | StatusBar 到期计数纯文本位（C-8 零点击语义先例——无按钮，palette 引导） | srs-due-hint 纯函数（上节 4 例）+ StatusBar 消费面 canary（batch5 it10） | A 档 + D 档 |
| 2 | srs:due total 口径 = 队列计数单一来源 | 到期计数与 ReviewView 队列同源消费（零双源——srs:due 一次拉取两处消费或信号源共享，施工轮定稿登记） | rig + 设计定稿 |
| 3 | 分段控件复习段徽章（候选披露面——设计定位） | 若设计选分段徽章 → ViewModeSwitch review 段计数面 rig 走查 | E 档 rig |
| 4 | 加密笔记 × SRS 边界披露 | 密文卡零入队（review-session it10 数据面）+ 披露文案（思源「加密笔记本不支持闪卡」先例同构——OQ 登记） | B 档 + rig |

#### AC-07 TabBar 多标签（P1，iter-4）

**测试面分配**：B 档信号源单测（view-state split 切片——R13 断链修复主承载）+ 受保护消费（tab-state 7 例零触）+ D 档结构断言 + E 档 rig（标签交互全链）。

**新建 `src/renderer/lib/__tests__/view-state.test.ts`**（view-state.ts 当前**零测试覆盖**——95 行信号源实读核实无对应测试文件；已建面补测 + split 新面红显形双态；10 例）：

| # | 用例名 | 断言要点 |
|---|---|---|
| 1 | getViewState 缺省切片：{viewMode:'list', dbSubView:'table'} | 零键增量惯例（:29-31 DEFAULT 常量——键缺失 = 默认口径） |
| 2 | recordViewStateSlice 全量替换：viewMode/dbSubView 读齐 | 启动 prefsGet 拆包搭车面（:54-67 头注——api/kb.ts 记录面联动） |
| 3 | **split 键读齐（R13 断链修复数据面）**：split 缺键 → 默认 {enabled:false, ratio:0.5}；split 在位 → 透传 | ViewStateSlice 现值仅 {viewMode, dbSubView}（:22-27 实读）——split 切片为 iter-4 增量；缺省默认与 tab-state setSplit normalize 口径一致（SPLIT_RATIO_DEFAULT=0.5）；**红相位面**（split 字段未建 → 断言红显形，iter-4 建件转绿） |
| 4 | recordViewStateSlice 非法信封回落：缺键/旧形状 → 全默认 | :60-66 `?? DEFAULT` 现值行为（version 无关化——batch4 §5.2 ②面「键缺失=默认」路线承用） |
| 5 | setViewMode 编排：模块态变更 + 互斥收敛 + prefs fire-and-forget | window.kb 信封桩（§1.1 结论 3）：store.set({viewTrash:false, viewTodos:false}) 联动断言 + kb.prefsSetViewState 载荷捕获 {viewMode}；**桩必要性实证**：无桩 node 环境 api() 同步抛（kb.ts:93-98 window 缺失）——契约钉死桩手法禁裸调 |
| 6 | setViewMode('weekly'/'review') 值域对齐 | AC-04/AC-05 入口编排面（ListViewMode 五值域 'list'/'calendar'/'database'/'weekly'/'review'——shared/types.ts:189 实读）；prefs 写载荷 {viewMode:'weekly'}/'review' |
| 7 | split 写面：setSplitView（或同族编排——签名 D-1）载荷 {split:{enabled,ratio}} 捕获 | prefsSetViewState split 子载荷（shared/ipc.ts:585-598 PrefsSetViewStatePayload.split 在位——architecture §1.2 持久化后端已建成）；桩捕获断言 |
| 8 | 订阅面：notify/退订零泄漏 | :37-39/:47-52 现值（note-key-dialog 快照迭代防御 :48-53 差异登记——view-state notify 为直接遍历，行为断言按现值） |
| 9 | 快照引用稳定性 | getViewState 零写入同引用（:33 头注） |
| 10 | 双跑同构：record 序列确定性 | tab-state it4 同纪律 |

**受保护消费零触**：tab-state.ts 六纯函数 7 例（openTab 幂等/closeTab 右邻优先/activateTab/setSplit clamp/findDualPaneNote/shouldLoadContent——AC-07/AC-08 数据面全在既有钉内）；prefs-split-layout 6 例 + prefs-service 65 例（split 持久化后端零改动）。
**D 档结构断言**：TabBar.tsx 在位 + App.tsx 挂载 canary（batch5 it11——红 → iter-4 绿；App.tsx:410 .app-body 三列结构现值）；ViewerEditor noteId prop 参数化缺省分支 canary（batch5 it13——R10：缺省 prop → 现行为零变化）。
**E 档 rig**：多标签可见可用（激活态可辨/关闭钮）；960px 溢出承载（Phase 2 选型——VS Code 三式：下拉/换行/钉住）；关闭末标签回落（closeTab null → clearSelection 族编排——tab-state it2 数据面 + 组件编排 rig）；零/单标签退化形态；tabId=noteId#instanceSeq 双开合法（tab-state it1 受保护）。

#### AC-08 分屏双 pane（P1 守卫位，iter-4——超支滑落 v0.22，TabBar 保底）

| # | 用例/断言 | 断言要点 | 落位 |
|---|---|---|---|
| 1 | split.enabled 双 pane 渲染 | paneA=激活 tab/paneB 独立选择（tab-state paneBNoteId 语义）——组件面 rig；view-state split 切片 it3/it7 数据面（上节） | B 档 + rig |
| 2 | ratio 持久化重启装载 | prefs v4 已钉零 bump（batch4 it11 受保护）；prefs-split-layout 6 例受保护零触（normalizeSplitFromDisk/merge 后端在位）；view-state 记录面 it3 读齐 | 受保护 + B 档 |
| 3 | 双开冲突 CONFLICT 披露（零新机制） | findDualPaneNote → ConflictError 触发面（tab-state it2 受保护 :121-129）；CONFLICT UI = 既有乐观锁 mtime 面（note-service 30 例受保护）+ rig 走查 | 受保护 + rig |
| 4 | 非激活 pane 降载 | shouldLoadContent 三层降载（tab-state it3 受保护 :131-139——激活 tab + paneB 加载其余降载）；pane 接线 = 组件面 rig | 受保护 + rig |
| 5 | view.split 动作面（若 D6 入批） | 44→45 受控（§7.2 协议）；when 恒可见（互斥收敛 view.trash 先例族——architecture §3.3 建议口径）；batch5 守护登记 | D 档受控 |
| 6 | ViewerEditor 实例参数化 | noteId prop 缺省分支零行为变化（batch5 it13 canary）；per-instance 分片调度内聚（R3 顺序价值——architecture §6） | D 档 + rig |
| 7 | paneB 与 HoverPreviewCard 交互面 | R10 核验项——rig 走查登记（悬浮预览与双 pane 叠加行为） | rig |

#### AC-09 长文分片（P1，iter-5——保护位 RICE 2.80）

**测试面分配**：A 档纯函数外提（调度决策——requestIdleCallback 经 DI 注入，VideoTaskDeps 先例）+ 受保护消费（chunkBodyByBlocks 16 例内 virtual-list.test）+ E 档 rig（先测后改基线读数）。

**新建 `src/renderer/lib/__tests__/viewer-chunk-schedule.test.ts`**（落位 D-1 提案：调度器外提 `lib/viewer-chunk-schedule.ts` 或并入 viewer-chunk.ts 同族——architecture §2.1「施工轮择一登记」；6 例，红相位）：

| # | 用例名 | 断言要点 |
|---|---|---|
| 1 | 首屏分片决策：块序列 + 首屏块数 → 首屏切片 | VIEWER_FIRST_CHUNK_BLOCKS 常量面（constants.ts:261-262 登记「施工轮承载面零预置」——施工轮预置后钉值）；首屏切片 = 前 N 块（chunkBodyByBlocks 产物消费——零重复切分） |
| 2 | 增量队列计划：余量块 → 调度序列 | requestIdleCallback **注入调度器**（DI——node 环境零 DOM API 依赖；VideoTaskDeps「依赖注入 mock 全覆盖」先例）；调度序列 = 首屏后逐批追加次序断言 |
| 3 | 底部追加零跳动决策面 | 追加位置/滚动锚点纯决策（scrollAnchor 保持语义数据面）；DOM 零跳动实测 = rig（滚动至底部分片追加——spec §12 步 3 iter-5 流） |
| 4 | 短笔记低于阈值 → 单次全量路径零劣化 | 分片零开销回归（PRD §9.2 C121 第五条）：块数 < 首屏阈值 → 单片全量（调度器零触发面——注入桩零调用计数） |
| 5 | 恰阈值边界：单片/双片界 | PRD §10 边界值行「分片阈值边界（恰等于阈值的单片/双片）」——恰 N 块单片、N+1 块双片夹具 |
| 6 | 围栏跨分片原子（FENCE_RE 契约） | chunkBodyByBlocks 受保护面（virtual-list.test 分片族 16 例——围栏内空行不界分/闭合容忍/表格连续 | 行自然一块）；本例为**消费面集成断言**：跨边界围栏块不被调度器二次切分（零内容丢失纪律——batch4 C100「不得丢内容」族同构） |

**受保护消费零触**：viewer-chunk.ts chunkBodyByBlocks（CRLF \r 随行尾/空行界分/表连续行——B7 推演修正口径）；ViewerEditor 折叠/大纲既有面（C03 折叠 = 整文档渲染 + DOM 级隐藏——分片照常、DOM 隐藏面分片后生效，system_design L100 交互面核验）。
**E 档 rig（先测后改纪律——AC-09 核心）**：≥2 万字夹具（§8.3 夹具规格）接入前基线读数（首屏耗时）入迭代笔记 → 接线后复测对比披露；首屏不被全文解析阻塞实测；进度披露（kb:changed 载荷扩展先例族——C124 并入面）。

#### AC-10 虚拟滚动（P2 守卫位，iter-5——容量位，超支滑落 v0.22）

**测试面分配**：A 档纯函数外提（窗口切片编排）+ 受保护消费（computeWindow 16 例）+ 受控更新（item-list-search:27——§7.1）+ E 档 rig。

**新建 `src/renderer/lib/__tests__/list-window.test.ts`**（落位 D-1 提案 `lib/list-window.ts`——ItemList 行窗口化编排外提；architecture §2.2「数组先 slice 后 map（renderNoteRow 本体零改动）」；6 例，红相位）：

| # | 用例名 | 断言要点 |
|---|---|---|
| 1 | 置顶组恒顶 + 组内排序对齐：窗口计算含偏移 | pinnedNotes 恒顶（ItemList :673/:676 双 map 面——pin 组偏移 = pinnedNotes.length；C33 组内排序既有口径消费）；窗口跨越 pin/rest 边界切片正确 |
| 2 | 切片边界：start/end 钳制消费 computeWindow | firstVisible/visibleCount 钳制 + VIRTUAL_OVERSCAN=5（constants.ts:264）——virtual-list 16 例受保护消费零重复钉；边界夹具（顶/底/越界/空库）对齐 batch4 A1-A9 桌面推演口径 |
| 3 | spacer padTop/padBottom 面 | computeWindow 返回 VirtualWindow{start,end,padTop,padBottom}（virtual-list.ts:51 接口实读）——spacer 技法零绝对定位；本例断言编排函数透传 pad 值 |
| 4 | 非窗口化面零变化：小库全量路径 | 行数 < 窗口容量 → 全量渲染（slice 恒等——零劣化回归面） |
| 5 | 搜索分支窗口化面：visibleHits slice 形态 | 与 §7.1 受控更新联动——新形态字面量登记（slice 后 map）；提示行落点语义保持（iNotice < iMap 结构——受控更新三族法） |
| 6 | renderNoteRow 零改动自证：行内徽标面零碰撞 | 源码结构断言联动：renderNoteRow 本体（ItemList :342）零改动——lock-badge 4 例前置条件（architecture §2.2「slice 化不改行内徽标面 = 零碰撞」）；badge 族挂载计数零漂移 |

**受控更新（iter-5）**：item-list-search.test.ts:27 锚点字面量受控更新 + 行为例只增 ~2 例（§7.1 协议——「窗口化后提示行落点仍先于命中行 map」+「spacer 与提示行零碰撞」行为例）。
**受保护零触**：computeWindow 16 例（virtual-list.test 窗口族）；行高常量族 VIRTUAL_ROW_HEIGHT_COMPACT/STANDARD/LOOSE = CSS 实测标定义务（R8——三密度档实测数据入迭代笔记 + CHANGELOG，rig 面非单测面）。
**E 档 rig**：窗口化流畅度（万级种子库滚动）；搜索两模式覆盖；回收站/待办零改造范围裁定核验（DECISION-LOG L52 登记面）。

#### AC-11 实测基线三点（P1，iter-5）

| # | 面 | 口径 |
|---|---|---|
| 1 | buildAll/persist/listAll 插桩实测 | console.time/performance.now 插桩（system_design L105-106 施工轮①先行步骤）——**零单测面**（测量纪律非断言纪律）；数据表入迭代笔记 + CHANGELOG 披露（AC-11 EARS「产出耗时数据表」） |
| 2 | 载体 | 种子库 1000/5000/10000 条（§8.3 夹具规格）；rig 扩容脚本或合成库面（system_design L647 登记） |
| 3 | Phase 4 核验 | 数据表存在性 + 三指标齐备（buildAll/persist/listAll）+ CHANGELOG 披露——checklist 面（质量报告承载） |
| 4 | 万条检索 <1s 基线零退化 | 往轮验收线沿用（PRD §11 性能行）——rig 实跑读数（search-service.ts:141-149 验收线口径）；零退化 = 与往轮基线对比披露 |

---

## 3. 每迭代测试文件清单（新建/扩展/受控更新——Phase 3 落码权威）

> 类型口径：**新建** = 新测试文件（或新测试目录）；**扩展** = 既有本轮新建文件的只增追加（零弱化）；**受控更新** = 既有受保护文件的登记式最小 diff（§7 协议）。施工序 = 测试先落红相位 → 施工转绿（§1.5）。

### iter-1（NoteKeyDialog 全链接线 + C122 键位提示——M）

| 文件 | 类型 | 例数（估） | 红绿预期 | 承载 AC |
|---|---|---|---|---|
| src/renderer/lib/__tests__/note-key-dialog.test.ts | 新建（B 档） | 9 | **已建面补测**：现值行为即绿或红显形缺陷（R1 修复自证面——红 = 缺陷打回非预期红） | AC-01/AC-02 |
| src/renderer/lib/__tests__/kbd-hints.test.ts | 新建（A 档） | 7 | 收集失败（kbd-hints 模块未建——TS2307 预登记）→ iter-1 建件转绿 | AC-03 |
| src/shared/__tests__/batch5-contract-guards.test.ts | 新建（D 档守护族） | 13 | it5 绿守护（注册表 9 枚即绿）；it1/it3/it4 红（kb 双包装/挂载/badge-enc 未建）；it2/it6-it13 红（后续迭代面预登记） | AC-G1/G3/G5 + 全迭代接线台账 |
| src/renderer/api/__tests__/kb-wrap.test.ts | 新建（C 档） | 4（noteEncrypt/noteDecrypt/错误信封/存在性） | 红（包装方法未建——kb.noteEncrypt undefined）→ iter-1 转绿 | AC-01/AC-02 |
| **iter-1 小计** | 4 新建文件 | **~33** | 绿守护 ~10 / 红 ~16 / 收集失败 ~7 | — |

受控更新：零（palette 44 零新增——note.encrypt 为既有第 44 动作；overlayOpen 21 零新增；shortcuts 零注册增量）。

### iter-2（WeeklyView——S）

| 文件 | 类型 | 例数（估） | 红绿预期 | 承载 AC |
|---|---|---|---|---|
| src/renderer/lib/__tests__/weekly-summary.test.ts | 新建（A 档） | 7 | 收集失败（模块未建）→ iter-2 建件转绿 | AC-04 |
| **iter-2 小计** | 1 新建 | **~7** | 红 7 | — |

受控更新：零（weekly-stats 9 例/ItemList 既有面零触碰——weekly 分支为 D 档 canary 已载 batch5 it7）。

### iter-3（ReviewView + C126——L）

| 文件 | 类型 | 例数（估） | 红绿预期 | 承载 AC |
|---|---|---|---|---|
| src/renderer/lib/__tests__/review-session.test.ts | 新建（B 档） | 14 | 收集失败（review-session.ts 未建——architecture §0 实数核实缺位）→ iter-3 转绿 | AC-05/AC-06 |
| src/renderer/api/__tests__/kb-wrap.test.ts | 扩展（C 档——srsDue/srsGrade 4 例只增） | +4 | 红 → iter-3 转绿 | AC-05 |
| src/renderer/lib/__tests__/srs-due-hint.test.ts | 新建（A 档文案纯函数） | 4 | 收集失败 → iter-3 转绿 | AC-06 |
| **iter-3 小计** | 1 新建 + 1 扩展 + 1 新建 | **~22** | 红 ~18 / 绿 ~4（batch5 it2/it8/it9/it10 转绿面） | — |

受控更新：零（srs/srs-service/IPC 频道全受保护零触；StatusBar 到期位 = batch5 it10 canary 承载）。

### iter-4（TabBar + 分屏双 pane——L 守卫位）

| 文件 | 类型 | 例数（估） | 红绿预期 | 承载 AC |
|---|---|---|---|---|
| src/renderer/lib/__tests__/view-state.test.ts | 新建（B 档——已建面补测 + split 新面） | 10 | 补测面即绿（现值行为）；it3/it7 split 面红显形（切片未建）→ iter-4 转绿 | AC-07/AC-08 |
| src/renderer/lib/__tests__/bulk-pdf-plan.test.ts:57 | **受控更新（条件）** | 0 新增 | 若 D6 裁定 view.split 入批：expected 44→45 + 头注 D6 登记（§7.2）；若滑落：零触碰 | AC-G3/AC-08 |
| src/renderer/lib/__tests__/commands 面（view.split 动作断言） | 受控更新载体（并入 batch5 或 bulk-pdf-plan 头注登记） | 0-1 | 随 D6 裁定 | AC-08 |
| **iter-4 小计** | 1 新建 + 受控更新（条件） | **~10-11** | 红 ~4 / 绿 ~6 | — |

受保护零触：tab-state 7 例/prefs-split-layout 6 例/prefs-service 65 例/prefs-view-state 8 例（split 持久化后端全链已建成——architecture §1.2）。

### iter-5（长文分片 + 虚拟滚动 + 基线三点 + 引导轻面——M）

| 文件 | 类型 | 例数（估） | 红绿预期 | 承载 AC |
|---|---|---|---|---|
| src/renderer/lib/__tests__/viewer-chunk-schedule.test.ts | 新建（A 档——DI 调度器） | 6 | 收集失败 → iter-5 转绿 | AC-09 |
| src/renderer/lib/__tests__/list-window.test.ts | 新建（A 档） | 6 | 收集失败 → iter-5 转绿 | AC-10 |
| src/renderer/components/__tests__/item-list-search.test.ts | **受控更新（§7.1 三族法）** | +2（行为例只增） | 锚点字面量更新 + 语义保持 + 新增例绿 | AC-10 |
| 基线三点/引导轻面 | rig 测量 + 走查面 | 0（零单测） | 数据表 + 评估表入迭代笔记 | AC-11 |
| **iter-5 小计** | 2 新建 + 1 受控更新 | **~14** | 红 ~10 / 绿 ~4 | — |

---

## 4. 反作弊门（五禁——P0 级门禁，每迭代机械核验方法）

> 依据：qa.md 五类作弊检测 + test-integrity-anti-gaming.md 作弊行为目录。**仓库非 git（环境声明在册）——机械核验以「文件清单 + 计数台账 + mtime 自证」替代 git diff**（batch4 test-plan §6-7 先例承用）；计数脚本落 design/.scratch/（仓外性质——vitest.config.ts exclude deliverables/** 覆盖，零收集污染）。

| # | 禁 | 机械核验方法（每迭代执行，node 脚本文件方式——Spec §11 坑六码页纪律） | 判定 |
|---|---|---|---|
| 1 | 禁删测试（文件/用例） | ①测试文件清单对比：预期文件数 = 124 基线 + 累计新建数（§3 清单）——缺失即阻断；②逐文件 it( 计数：行首锚定正则 `/^\s*it\(/gm`（批 1 固化口径）与登记台账对比——下降即阻断；③逐文件行数对比（node fs utf8 实读——b4p2-filestats.js 先例）：骤减（>20% 非头注精简可解释）即阻断 | P0 阻断 |
| 2 | 禁删测试（import 面） | 逐文件 `^import` 行清单与登记台账对比——删除 import 行（尤其未建面 TS2307 承载 import——批 4 D-2 明令「禁以去 import 消除红噪声」）即阻断 | P0 阻断 |
| 3 | 禁弱化断言 | ①逐文件 expect( 计数非降（同源 it( 口径 `/^\s*expect\(/gm`）；②零 toMatchSnapshot（非快照 Only 纪律——批 4 §6-2 承用）；③语义抽查：断言期望值来源 = Spec/契约定义（本文 §2 用例表）非实现返回值（硬编码检测——qa.md 第 4 类）；④受控更新例外仅 §7 协议登记面（锚点字面量更新须语义保持自证 + 头注登记） | P0 阻断（受控更新登记面除外） |
| 4 | 禁加 any 或 tsconfig 弱化 | ①新增/改动测试文件裸 any 扫描（`: any`/`as any`/`<any>` 形态零命中；**合法例外** = `as unknown as` cast 先例族——video-task.test:150/prefs-view-state L126 在册先例，登记不阻断）；②tsconfig.json/vitest.config.ts/package.json 零触碰（mtime + 内容对比——scripts.test/coverage 阈值/编译器选项变更即阻断）；③零 @ts-ignore/@ts-expect-error/@ts-nocheck 新增 | P0 阻断 |
| 5 | 禁 skip | ①grep `it.skip\|describe.skip\|test.skip\|it.only\|describe.only\|test.only\|\.todo\|xfail` 新增零命中（既有基线零 skip 在册——本轮实跑 pending 0/todo 0 复核）；②红相位以「收集失败/预期红 + 台账登记」承载，**禁止以 skip 静音**（批 4 §6 承用） | P0 阻断 |

**执行节律**：每迭代施工收尾（§1.5 步⑤）执行五禁扫描 + 输出对比表入迭代笔记；Phase 4 QA 轮全量复跑五禁 + 完整性差异审（实现 diff 与测试 diff 分离呈现——test-integrity §3 纪律；本轮契约 = 测试设计先行落册，Phase 3 测试落码与实现落码分提交登记，diff 可分离性天然成立）。

**留出（held-out）面**：本仓单人产品无外部测试用户——held-out 纪律替代口径 = rig 走查用例（§8）对种子库**新造夹具**执行（非开发期可见夹具——特判可见用例的实现于此崩）+ 大库响应三档（1000/5000/10000）与长文三档（2/5/10 万字）作为容量留出面。诚实披露： rig 为脚本化走查非全自动断言，留出强度弱于自动化 held-out 集——登记为评分卡「测试+回归」维度 Silver 证据的限制面（§10.2）。

---

## 5. 受保护基线清单（零弱化实数——AC-G1 基准表）

**完整清单 = §0.2 表（逐族实数 + 文件 + 钉面锚点）**。此处钉死核验纪律：

1. **基准 = 当轮实跑值**（§0.1：124 文件/2200 例/0 败/pending 0；typecheck 0）——每迭代重跑对比，任一族例数低于基准 = 弱化信号 P0 阻断。
2. **总例数只增不减**：基线 2200 + 累计新增（§9 预估）= 每迭代预期下限；实测低于下限先查删改再查失败。
3. **钉面锚点清单**（源码字面量钉——对重构敏感，碰撞面纪律适用）：batch4-contract-guards :107-109（IPC 93）/:133-139（MCP 18）/:156-159（SRS_VERSION）/:175-179（PREFS_VERSION 4）/:181-186（INDEX_FILE_VERSION 1）；bulk-pdf-plan :57（动作 44）；shortcuts :1128-1145（overlayOpen 21）；item-list-search :27（visibleHits.map 字面量）；item-list-lock-badge :21-22/:26/:35/:41（badge-lock ×3 四面）；icon-governance :496（30 名）/:557（零色值）。
4. **本轮零触碰红线文件**：store.ts（ADR-003 状态面红线——伴生接线仅函数体最小增量或 lib wrapper，R11）/constants.ts 版本常量三枚/IPC 频道表/palette 动作表（除 D6 受控）/note-service 加解密钩子面/siyuan 族/mcp 族。
5. **零弱化定义**（qa.md 第 2/5 类 + test-integrity §3）：断言数下降/容差放宽/期望值改就实现/框架配置篡改/阈值调低——五形态任一出现即阻断，无「业务理由」豁免通道（受控更新唯一例外 = §7 登记协议）。

---

## 6. 碰撞面管理三处在册（受控更新协议——architecture R4/R5/R6 + Spec §11 坑十）

> 总协议（批 4「三族法」先例承用——system_design L93）：**①锚点/期望值更新（最小 diff + 旧值零残留）②语义保持自证（断言判别力零弱化——原断言「为什么存在」逐字可述）③行为例只增（新增例钉新形态行为，零删除既有例）**。三处全部登记于本文，Phase 3 施工轮按协议执行，授权归编排者 + 迭代任务书（QA 契约轮零测试体编辑——本文即登记载体）。

### 6.1 item-list-search.test.ts:27 源码字面量钉（iter-5 虚拟滚动 slice 化碰撞——R4）

- **钉面实读**：:27 `const iMap = itemListSrc.indexOf('{visibleHits.map((hit: SearchHit)');` + :28 `expect(iNotice).toBeLessThan(iMap);`（提示行落点先于命中行 map）+ :22-26 header/notice 落点族 + :32 类名双特征 + :36-37 调用计数恰一次 + :40-45 CSS token 纪律——4 例全文件。
- **碰撞机理**：ItemList 行窗口化 = 数组先 slice 后 map（architecture §2.2）——`{visibleHits.map((hit: SearchHit)` 字面量形态变化（slice 变量名/结构）即令 indexOf 返回 -1，:28 断言 `iNotice < -1` 红显形。
- **受控更新协议**：①锚点字面量更新为新形态（施工轮定稿 slice 形态后钉——如 `{visibleWindowed.map((hit: SearchHit)` 或等价）；②语义保持自证：「截断提示行落点先于命中行渲染」断言语义逐字保留（iNotice < iMap 结构不变，仅锚点字面量随形态）；③行为例只增：新增 ~2 例（窗口化后提示行落点仍先于命中行 + spacer/padTop 与提示行零碰撞——§3 iter-5 清单）；④:22/:32/:36-37/:40-45 余三面零触碰（import 行/类名/调用计数/CSS 与窗口化 disjoint）。
- **判别力自证**：更新后若有人把提示行移到命中行之后，:28 断言仍红——语义判别力零损失。

### 6.2 bulk-pdf-plan.test.ts:57 动作 44 钉（iter-4 view.split 若入批——R5）

- **钉面实读**：:56 `const ids = commandsSrc.match(/id: '/g) ?? [];` + :57 `expect(ids).toHaveLength(44);`（describe 头注承载 33→44 全部受控更新链——每次独立登记先例体例）。
- **碰撞机理**：view.split 动作若经 D6 裁定入批 = commands.ts 第 45 枚 `id: '` → 计数 45 ≠ 44 红。
- **受控更新协议（条件执行）**：①D6 裁定入批 → expected 44→45 最小 diff + describe 头注追加「v0.21.0 iter-4 view.split 唯一增量（任务书 D6 独立裁定）」——**不得援引批 4 先例自动放行**（architecture §3.3 纪律原文）；②D6 裁定不入批（分屏滑落 v0.22）→ 零触碰，44 顶格零新增目标达成（AC-G3 主路径）；③行为例只增：view.split when 恒可见/互斥收敛面可增 1 例（commands 面结构断言）。
- **判别力自证**：计数钉为精确计数零弱化（:57 注释原文承用）——任何未登记动作增量即红。

### 6.3 item-list-lock-badge「接入点数=3」钉（iter-1 badge-enc 接入——R6）

- **钉面实读**：:21-22 `listSrc.match(/badge badge-lock/g)` toHaveLength(3)（三分支接入点）+ :26-27 全形态 `className="badge badge-lock">已锁定</span>` ×3 + :35 isNoteLocked 调用 ×3 + :39-42 搜索分支不接入自证（同计数复证）——4 例。
- **碰撞机理**：加密徽标若复用 badge-lock 类名 → 接入点 4 ≠ 3 红（architecture §1.5 裁定项原文）。
- **处置协议（R6 裁定已采纳——独立类名零触碰）**：①badge-enc 独立结构类名（spec §7 视图清单锁定「独立结构类名 badge-enc」）——badge-enc 与 `badge badge-lock` 正则面天然 disjoint，4 例零触碰自证（**零受控更新**——本处为三处中唯一零 diff 面）；②batch5 it4 承载 badge-enc 在位 + badge-lock 计数 3 零漂移双断言（新钉不触旧钉）；③例外登记：施工轮若裁量复用 badge-lock 类名（不推荐——违 R6 裁定）→ 4 例红 → 受控更新协议执行（点数 3→4 或形态拆分）+ 头注登记；④前置条件核验：窗口化（iter-5）零改动 renderNoteRow 内部（architecture §2.2——slice 先 map 后，行内徽标面不动）→ :26/:35 计数零漂移。
- **判别力自证**：badge-lock 三点计数钉防漏接/重复接入的判别力对 badge-enc 面由 batch5 it4 独立承载（「接入点数恰 1」——加密徽标单点）。

---

## 7. rig 走查测试面（双轨验收脚本化口径——spec §9.3 + prd §9.3）

### 7.1 隔离纪律口径（AC-G4 承载——往轮安全事件教训在册）

| 项 | 口径 | 坑位防触（Spec §11 在册） |
|---|---|---|
| userData 隔离 | `--user-data-dir=<临时目录>` 金丝雀（t+155ms Chromium 标记落 canary 实证法） | 坑五：SET APPDATA 隔离无效——Electron app.getPath('appData') 走注册表已知文件夹不读环境变量 |
| 种子库 | 临时目录合成库（§7.3 夹具规格）；零真实库路径引用 | 真实库 E:\tool\zsk 与 E:\tool\zsk\data（33.3GB junction）零触达硬约束 |
| 进程纪律 | PID 记录 + PID-scoped taskkill /T /F（严禁 /IM——按镜像名杀会误杀） | 坑四：残留 electron 进程遮挡截图 |
| 截图纪律 | 启动旗标 --disable-features=CalculateNativeWinOcclusion | 坑四：Windows 遮挡检测 visibilityState=hidden → captureScreenshot 挂起 |
| 窗口尺寸 | Emulation.setDeviceMetricsOverride 视口仿真；窗口尺寸读 window.outerWidth | 坑九：CDP 无 Browser 域窗口方法（getWindowForTarget -32601） |
| 键盘事件 | type:'rawKeyDown' + modifiers:2（Ctrl 相位） | 坑三：keyDown 相位修饰键/默认动作未达全局 shortcut 派发（CDP Ctrl+K 不弹面板往轮实证） |
| 中文扫描 | node -e / node 脚本文件 UTF-8 显式；产物以文件落盘为准 | 坑六：findstr 中文码页静默零命中 |
| JSON 解析 | node 直跑 vitest 或 --outputFile 落盘后解析；首 `{` 截取防御 | 坑七：npm notice 污染 stdout |
| 路径 | harness 脚本路径一律正斜杠 | 坑八：Windows 反斜杠折叠（Write 落盘偶发） |
| 真实库全等校验 | 独立只读元数据清单对比脚本（walk path/size/mtimeMs 前后零漂移——不读内容不写面）；降级面 = 隔离参数自证 + 进程树作用域自证双证据（§2.1 AC-G4 诚实披露） | — |

### 7.2 体感轨：Nielsen 五启发式评估表模板（QA 轮产出——每特性映射其改善条目）

评估表模板（Phase 4 QA 轮填写；本轮重点五项——spec §9.3 锁定；十项为框架全集，未重点五项零分母）：

| 启发式条目 | 映射特性（AC） | 改善条目登记（评估时填写） | 证据载体 |
|---|---|---|---|
| 系统状态可见性 | AC-01（错误三分类披露/busy 锁）/AC-05（评分后下次复习时间披露）/AC-06（到期计数）/AC-09（分片进度披露）/AC-11（基线数据表） | 每特性「改善前状态 → 改善后状态」逐条 | rig 截图 + 迭代笔记 |
| 识别而非回忆 | AC-03（kbd 徽章——键位可见不靠背）/AC-04、AC-05 空态行动引导（「本周还没有动静」+ 引导词族） | 键位发现性前后对比 | rig 截图 + 五操作表 |
| 用户控制与自由 | AC-05（Esc 中止零确认）/AC-07（标签关闭/回落）/AC-08（分屏开关）/overlayOpen 21 槽层序口径 | 取消路径可达性逐条 | rig 走查记录 |
| 一致性与标准 | AC-03（search-kbd 样式族或键帽族新案——Phase 2 裁决）/AC-04、AC-05（EmptyState 体系 C16 先例）/view-state 先例同构/tab-state 信号源族 | 组件族复用零新形态自证 | 源码断言 + rig 目检 |
| 防错 | AC-01（加密确认复输/不可恢复性硬闸）/AC-05（评分误触防护——1/2/3 局部键会话面）/AC-08（双开冲突 CONFLICT 披露） | 误操作防线逐条 | rig 走查 + 信号源单测（it3/it4/it8） |

### 7.3 量化轨三指标脚本化口径（prd §9.3 三指标承用 + Spec 修正面披露）

**指标① 关键操作步数五操作表**（测量法：rig 脚本 + 人工计数——点击数/键击数分列记录）：

| # | 操作 | 现状基线（v0.20.0） | 本轮目标 | 承载 |
|---|---|---|---|---|
| ① | 打开指定笔记 | Ctrl+O → 标题 → Enter（3 步——C24 已达标） | 保持零退化 | 复测 |
| ② | 搜索 → 打开命中 → 定位命中段 | 鼠标路径（HitPreview 键盘流 C123 顺延——v0.22） | 本轮记录基线步数；键盘路径目标值 v0.22 设定 | 基线记录 + AC-03 纯键盘「搜索→打开→文内搜索」路径实测（零鼠标可达性） |
| ③ | 完成一次复习 | **死端（0 步可达 = 不可达）** | ≤4 步闭环：palette/分段 → 复习 → 作答 → 1/2/3 评分 → 下一卡 | AC-05（iter-3 修复后实测） |
| ④ | 查看本周活动 | **死端** | ≤2 步：分段四段 → 周度内容（或 palette 1 步） | AC-04（iter-2 修复后实测） |
| ⑤ | 加密一篇笔记 | **死端（R1——v0.20.0 已发布面缺陷）** | iter-1 修复后：palette → 加密笔记 → 口令 → 确认（≤4 步实测）；**口径修正披露：prd §9.3「目标步数 v0.22 设定」系 Spec 合并裁定前滞后口径——spec §2 iter-1 已含 NoteKeyDialog 全链（QA 唯一依据 = Spec）** | AC-01/AC-02（iter-1 修复后实测） |

**指标② 首次上手时间 = 冷启动功能地图覆盖走查**（诚实口径——单人产品无外部测试用户，脚本化走查替代）：从零知识出发，仅凭应用内引导（palette + 快捷键表 + 空态文案）完成四事——首次建笔记/搜索/切换视图/进入复习入口；记录探索性点击数与耗时；基线 = 现状（onboarding 零引用）；本轮目标 = C122 提示面落地后同法复测下降（C125 引导载体 Backlog 不构成本轮承诺——prd §8.4 口径）。走查脚本口径：rig 冷启动（隔离 userData 空库）→ 四事逐条计时计击 → 数据表入迭代笔记。

**指标③ 大库响应（种子夹具规格）**：

| 夹具 | 规格 | 用途 |
|---|---|---|
| 种子库 1000/5000/10000 条 | node 脚本生成（design/.scratch/ 或 rig 目录——仓外）：临时目录 markdown 文件群（标题/正文/时间戳随机化可复现——seed 参数钉死）+ 索引重建（buildAll 实跑） | 大库响应三档读数；listAll/buildAll 基线三点载体（AC-11）；窗口化流畅度（AC-10 rig） |
| 长文 2 万/5 万/10 万字 | 单文件 markdown——字数口径 = CJK 字符计数（含标点，零空白）；2 万字档 = AC-09 首屏不阻塞测量载体（EARS 下限档）；5 万/10 万 = 递增档（思源 619,919 字为叙事上限锚点，本轮现实顶 10 万） | 先测后改：接入前基线读数入迭代笔记 → 分片接线后复测对比披露 |
| 零触纪律 | 全部夹具落临时目录；零真实库路径；生成脚本幂等（重跑覆盖零残留） | AC-G4 |

---

## 8. 测试基线增长预估（总基线 2200 起——每迭代新增例数预估表）

> 口径：预估值为契约设计面登记（用例级设计 §2/§3 逐例可数）；**实际以每迭代全量实跑为准**（§0.1 纪律）；受控更新行为例只增计入。

| 迭代 | 新建文件 | 新增例数（预估） | 受控更新 | 累计基线（预估） | 备注 |
|---|---|---|---|---|---|
| 基线（v0.20.0） | 124 文件 | — | — | **2200** | 当轮实跑核定 |
| iter-1 | note-key-dialog 9 + kbd-hints 7 + batch5-contract-guards 13 + kb-wrap 4 | **~33** | 零 | ~2233 | 绿守护 ~10（补测面 + it5）/红 ~16/收集失败 ~7 |
| iter-2 | weekly-summary 7 | **~7** | 零 | ~2240 | 全红相位（模块未建） |
| iter-3 | review-session 14 + kb-wrap 扩展 4 + srs-due-hint 4 | **~22** | 零 | ~2262 | 本批最大新建逻辑面 |
| iter-4 | view-state 10 | **~10** | bulk-pdf-plan 44→45（条件——D6 入批时零新增例或 +1 行为例） | ~2272-2273 | 补测面即绿 + split 新面红 |
| iter-5 | viewer-chunk-schedule 6 + list-window 6 + item-list-search 行为例 2 | **~14** | item-list-search:27 锚点更新（零新增例）+ 行为例 2 | ~2286 | 基线三点/引导轻面零单测（rig 面） |
| **批末预估** | 124 + 10 新建文件 | **~86-88** | 2 处受控（1 条件） | **~2286-2288** | 增长 ~3.9%——接线主导批合理量级（对照批 4：+84 例/2116→2200 同量级） |

**新增文件总数预估**：124 + 10 新建 = **134 文件**（批末）——新建清单：note-key-dialog / kbd-hints / batch5-contract-guards / kb-wrap（跨 iter-1/iter-3 扩展计一文件）/ weekly-summary / review-session / srs-due-hint / view-state / viewer-chunk-schedule / list-window。

---

## 9. 失效模式核对（六类）与生产就绪评级（7 维 × 3 档）预案（Phase 4 用）

### 9.1 失效模式六类核对预案（generated-code-failure-modes.md 逐项——本轮具体防线）

| 失效模式 | 本轮高危面 | 契约防线（本文承载处） | Phase 4 核对方法 |
|---|---|---|---|
| Happy-path 偏差 | 空态族四处（WeeklyView 零活动/ReviewView 零到期/TabBar 零单标签/分片空笔记）+ 错误族（NoteCryptoError 三分类/srs:due 失败降级/CONFLICT） | §2 逐 AC 空态/错误例在册（AC-04 it3/AC-05 it7/it14/AC-07 rig 退化形态/AC-09 it4） | 逐 AC 核对空态/错误例存在且绿；rig 走查空态渲染 |
| 沉默逻辑错误（最致命） | 四计数聚合/周窗边界/到期计数/队列推进/窗口切片偏移——「跑得动但算错」高发区 | A 档纯函数 + disjoint 夹具（§2 各表）+ 双源对齐例（AC-04 it2 双计口径/AC-06 it2 单一来源）+ **变异定向加固预案**：Phase 3/4 对核心纯函数注入畏惧缺陷（周窗界 </<=、到期计数 off-by-one、队列推进跳卡、窗口偏移错一位）要求杀手测试变红（test-discipline §5） | 变异注入实跑（畏惧缺陷清单入迭代笔记）；注入全绿 = 断言空补到能杀为止 |
| 幻觉依赖/接口 | 零新增依赖红线（9 runtime）；kb.ts 包装调用 preload 白名单方法面（:124-130 实读核验在位）；SrsGrade 值域/NoteCryptoErrorKind 三值实读核验（§2 在册） | 构建/typecheck 必过门（幻觉 import 即红）；batch5 守护源码断言面存在性；版本锚定（Spec §4 表——按已装版本写） | npm run build + typecheck 零错；依赖清单零新增对比 |
| 缺失系统上下文 | 真实库零触达（AC-G4）/加密密钥纪律（passphrase 传输面即弃零渲染层密钥材料）/SrsService 独占写（组件面零直写）/960px 边界/SRS_DUE_MAX=200 上限 | §2.1 AC-G4 + AC-01 kb-wrap it1 + AC-05 it2 + rig 口径全册 | rig 隔离自证 + 信号源单测断言 + 上限夹具 |
| 性能盲区 | 列表全量渲染/长文全量渲染/万级库 listAll 全量读/周聚合 O(n) 扫描（architecture §1.3 风险） | AC-11 基线三点 + §7.3 三档夹具 + AC-09 先测后改 + 短笔记零劣化例（AC-09 it4/AC-10 it4） | 基线数据表读数对比；万条检索 <1s 零退化实测 |
| 静默缺失 import/未用结果 | 新模块 5 件（kbd-hints/review-session/weekly-summary/list-window/viewer-chunk-schedule）接线遗漏；组件接线 canary 面 | typecheck 0 + build 门 + batch5 组件在位 canary 族（it1-it13） | 构建门 + canary 全绿 + 零 TS6133 未用变量新增 |

### 9.2 生产就绪评级预案（production-readiness-scorecard.md 七维 × 三档——Phase 4 评级用）

**目标档声明**：商业级最低 Silver（本项目单人自用定位——Gold 非本轮目标；短板维度优先补齐纪律承用）。

| 维度 | 预案档位 | 证据面（Phase 4 填写） | 已知差距（诚实登记） |
|---|---|---|---|
| 测试 + 回归 | Silver 候选 | 影响图定向（本文 §2 逐 AC 风险面映射）/回归率零（每迭代旧套件 failed 0 + 逐族例数对比）/回归集进门禁（batch5 守护 + 受保护清单 §5）/独立测试作者（本文契约 = QA 角色产出，Phase 3 施工角色落码——角色解耦在册） | 变异加固为预案非既成（Phase 3/4 执行）；rig 留出强度限制面（§4） |
| 契约 | Silver 候选 | 契约先行零新增 IPC/palette 受控纪律/contract-guards 族零弱化/batch5 增量守护/版本常量三枚零触 | — |
| 安全 | Silver 候选 | 零密钥面新增（passphrase 即弃）/三分类披露/MCP 零消费 crypto 钉（batch4 it10）/真实库零触纪律 | 单人产品无越权面（RBAC 不适用——诚实登记非缺口） |
| 无障碍 | Bronze-Silver 边界 | 键盘可达（AC-03 纯键盘路径）/a11y 双模 icon-governance 钉（:535）/Esc 层序 21 槽口径 | 无屏读自动化走查——屏读端到端 = rig 人工面（Gold 差距诚实登记） |
| 性能 | Silver 候选 | 基线三点数据表/大库三档/零退化线/短笔记零劣化 | 容量压测（并发/长时间）非本轮范围 |
| 可观测 | **Bronze（短板优先披露）** | StatusBar 披露面 + CHANGELOG 基线数据表 + statusMessage 族（最小可观测面） | **埋点面默认不建（spec §6 观察项——范围纪律）**：结构化日志/SLI 为零——Silver 差距登记为 v0.22 输入（PRD §12 方案在册待施工） |
| 发布安全 | Bronze-Silver 边界 | 快照 = 回滚锚点（deliverables/expert-team-21/snapshots/ 每迭代强制——spec §10）/每迭代一特性一提交 | 零 git 环境（环境声明）——自动回滚触发/特性开关为零；渐进发布 = 打包不装机用户裁定面 |
| **总档（取最低）** | **Bronze（可观测/发布安全短板拉低）** | — | **短板处置建议**：可观测/发布安全差距为范围纪律产物（埋点默认不建/零 git 环境）非施工欠账——评级报告如实登记 + v0.22 输入；若编排者裁定「商业生产交付」口径，此二维为放行阻断项（scorecard §4 纪律），单人自用装机口径下 Bronze+差距披露可放行（判读，归编排者/用户裁定） |

---

## 10. D-1 待定项登记册（设计轮/架构域裁定面——契约冲突时测试胜，机械改址预授权）

| # | 待定项 | 归属 | 契约影响面 |
|---|---|---|---|
| 1 | kbd-hints 模块落位/命名 + 键帽族案 A（search-kbd 复用）vs 案 B（新键帽族——设计师推荐案 B 防键帽通胀） | Phase 2 设计师线 | §2 AC-03 用例表（语义零改动——样式族为视觉面非断言面） |
| 2 | 高频动作键位覆盖审计结果 + 覆盖率目标值（未覆盖动作显式登记设计缺口） | Phase 2 设计轮 | AC-03 it1/it6（审计表面钉死，目标值待设计） |
| 3 | weekly-summary 模块落位（新 lib vs 组件导出——weekly-stats 零改动消费纪律下） | Phase 2/施工轮 | §2 AC-04（D-1 改址预授权） |
| 4 | review-session.ts API 签名（五态 reducer 形/队列注入面/信号源壳双导出——批 4 DESIGN L733 规划面） | Phase 2 system-design | §2 AC-05 十四例（签名机械改址，语义零改动） |
| 5 | srs-due-hint 文案纯函数落位 + 到期计数与队列同源消费口径 | Phase 2 设计轮 | §2 AC-06 |
| 6 | list-window/viewer-chunk-schedule 模块落位（调度器外提择一——virtual-list.ts 同族 vs 独立，architecture §2.1 施工轮登记面） | Phase 2/施工轮 | §2 AC-09/AC-10 |
| 7 | view.split 动作 D6 独立裁定（44→45 受控 vs 零新增滑落） | 编排者任务书 | §6.2 协议条件执行 |
| 8 | TabBar 溢出承载选型（VS Code 三式：下拉/换行/钉住）+ 标签数上限 | Phase 2 设计师线 | AC-07 rig 面（断言面零影响） |
| 9 | 分屏 ratio 交互（拖拽分隔条 vs 只读比例——设计师面 D4） | Phase 2 设计师线 | AC-08 rig 面 + iter-4 滑落守卫判据 |
| 10 | batch5-contract-guards 命名（批 5 口径 vs et21-contract-guards） | 编排者 | §1.4/§3（语义零改动改址预授权） |
| 11 | NoteKeyDialog 挂载/动作行双入口/锁定态结构断言字面量（施工轮定稿组件形态后钉） | Phase 3 施工轮 | §2 AC-01/AC-02 D 档面 |
| 12 | 空态词族逐字定稿（「本周还没有动静」族/「今日无待复习卡片」族/TabBar 退化形态文案——设计师线定稿逐字纪律） | Phase 2 设计师线 | AC-04/AC-05 rig 文案断言面（定稿后 rig 逐字核对） |

---

## 11. Advisory 登记（非阻断建议——记入待办）

1. **文档数值勘误建议**（§0.3）：architecture.md §1.1「tab-state 13 例」与 prd.md §1「多标签 14 例」与实跑 7 例不符——建议编排侧在下轮文档维护时勘正（本轮零改动该二文）。
2. **五操作表⑤口径**：prd §9.3 加密操作「目标步数 v0.22 设定」与 spec iter-1 修复面冲突——本文按 Spec 权威执行（§0.3），建议 PRD 侧知悉。
3. **note-key-dialog.ts/view-state.ts 零测试覆盖历史缺口**：两信号源已建多批零补测——本轮契约已覆盖（iter-1/iter-4）；建议后续批次建件即配测纪律延续（test-discipline §4 独立测试作者）。
4. **commands.ts/shortcut-table.ts 信号源面**：探针实证可收集——未来键位/动作面扩展可直测（本轮零改动零补测义务——范围纪律）。
5. **埋点面**（PRD §12 方案在册）：本轮默认不建（spec §6 观察项）——可观测维度 Bronze 短板根因；v0.22 裁定输入。
6. **rig 脚本资产化建议**：本轮 §7 口径（隔离/夹具/扫描脚本）建议 Phase 3/4 落 design/.scratch/ 或 rig 目录沉淀为可复跑脚本（往轮 gate 目录先例——b4p2r-desksim.js 族），降低 Phase 4 复跑成本。

---

## 12. RoleVerdict 证据锚点（结构化裁决见交付消息）

- 产物：本文 `deliverables/expert-team-21/design/test-plan.md`（唯一交接依据）——测试策略（§1 五档覆盖口径 + 可达性三结论 + 探针实证）/EARS 逐条用例设计（§2 AC-G1~G5 + AC-01~11 全映射，用例名 ~90 枚契约级）/每迭代文件清单（§3 五迭代新建/扩展/受控更新逐文件）/反作弊门五禁机械核验（§4）/受保护基线实数（§0.2 逐族核定 + §5 核验纪律）/碰撞面三处在册受控协议（§6 三族法）/rig 双轨脚本化口径（§7）/基线增长预估（§8：2200 → ~2286-2288）/失效模式六类 + 生产就绪 7 维预案（§9）/D-1 待定 12 项 + advisory 6 项（§10/§11）。
- 证据：基线实跑 JSON（design/.scratch/baseline-probe.json——124 文件/2200 例/0 败）+ typecheck exit 0 + 探针四模块可收集实证（design/.scratch/probe-import-chain.test.mts——4 passed）+ 碰撞面三处实读钉面（§6 file:line 锚点）+ 受保护族逐族实数（§0.2）。
- 纪律自证：本契约轮零源码改动（src/ 零触——find -newer 自证建议编排侧执行）；零测试代码落盘（Phase 3 施工轮落）；零 git 操作；真实库零触达（未涉运行）；scratch 产物落 design/.scratch/（vitest exclude 覆盖零收集污染）。
- 停线零：无行级阻断证据（权威三文档 + 既有测试 + 先例体例全数实读，契约与 Spec EARS 零冲突；12 项 D-1 待定全数为设计轮裁量面非契约缺陷）。

—— 严过关（测试工程师）· expert-team-21 · 2026-12-25 · 本文 = 测试契约（用例级设计），Phase 3 施工轮按契约落测试代码