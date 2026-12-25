# 批 4 测试计划与红绿台账（v0.20.0 · 工作区与收官装机版 · test-first 先写）

- 撰写：QA「严过关」（测试角色 ≠ 代码角色；本批测试全量红相位先写，Phase 3 前后端工程师转绿）
- 日期：2026-12-24 ｜ 仓库：`E:\workspace\商城\knowledge-base`
- 口径：一切计数以当轮实跑为准（spec §11 坑 #9 纪律；本文所有数字来自 vitest 默认 reporter 实跑输出 + node 解析，非记忆值）
- 契约源：spec.md §9 批 4 EARS 条款（C100/C99/C101/C105/C106 逐条映射，L202-206）+ §2 批 4 表（L54-58）+ §5 契约清单（L101 prefs:setViewState 分屏布局 / L105 srs 双频道 / L106 note 双频道 / L117 list_due_cards / L120 工具数 14→17→18 / L122 shared/srs.ts）+ §6 存储清单（L128 .kbmeta/srs.json SRS_VERSION=1 / L136 加密笔记密文）+ §4 L92 数据兼容红线 + §6 L139 索引红线（INDEX_FILE_VERSION=1 只优化读路径）；OPEN-DECISIONS L12-13（OQ5/OQ6 代理裁定面）
- 环境口径：Windows cmd.exe + 便携 node（每命令前置 `set "PATH=C:\Users\87110\.zcode\devshim;%PATH%"`）；vitest ^2.1.9（vitest.config.ts 收集边界：deliverables/out/dist-mcp 排除）；node 环境无 jsdom——渲染层断言按仓库先例为源码级结构断言或纯函数面
- 编排者中转在案（批 3 收官承用 + 批 4 新裁定面）：①**IPC 频道基线承用**——批 3 终态 89 键（编排者 2026-12-24 勘正三数 84 基线/+5 增量/89 终态在册；本文作者 node 正则复验末键 ClipSave 亲验 89）；批 4 全增量 = **+4**（srs:due/srs:grade/note:encrypt/note:decrypt——spec §5 L105-106 批 4 行全量；C100/C101 零新频道裁定 L108「零 IPC 或只读复用」在案）→ **93 终态**。②**MCP 工具基线**——批 3 终态 17（tools-read 12 + tools-write 5 现值 node 实数）；批 4 增量 = **+1**（list_due_cards——spec §5 L117/L120「14→17（批 3）→18（批 4）」）→ **18 终态**。③**ipc-contract 亲读结论承用**——59 绿无全局频道计数钉（Object.entries 循环三覆盖自适应 + 域级显式 describe 族），本 QA 轮零编辑。④**受控更新授权通道**——mcp-tools/mcp-batch3-tools 17 钉、batch1-contract-guards 推送 8 钉与 PREFS_VERSION 钉、bulk-pdf-plan commands 41 钉、shortcuts overlayOpen 20 钉、settings-search 32 钉均为受保护面，本 QA 轮零触碰，授权归编排者+迭代任务书（§5.2 预登记）。

> **受控更新登记（第二十一枚受控面——二版对齐）**：本文 §1-§9 为 Phase 1 初版红相位记录；其后批 4 受控面经编排者「受控更新」裁定（单批多文件、最小 diff、零弱化、桌面推演重实算、重落仓重跑；裁定权威面 = 架构师线 `system-design.md` 692 行 SHA 86EFE221… + 设计师线 D1-D8 八项终裁全设计侧优，DECISION-LOG 批 4 Phase 2 条目在册）——八测试文件址名/模块落位/用例计数/红绿分布/typecheck 分布已漂移。**§10 对齐节为现态权威面**（A-I 对齐登记 + advisory 承接状态 + 前后 sha16 对照表 + 新台账 vitest-b4p2r.json/tsc-b4p2r.txt + 红形态变化披露 + 零触面自证）；§1-§9 保留为 Phase 1 历史记录，数字/址名冲突以 §10 前后对照表为准。纪律红线不变：既有 116 测试文件零触（八文件 = 唯一受控面）；零 git；DECISION-LOG/spec/ADR/设计文档零触（batch4 三件编排者已落册——只读参照）；真实库零触。

---

## 1. 起点基线实测登记（红相位起点——批 3 收官现态复核，当轮实跑）

| 项 | 值 | 口径 |
|---|---|---|
| 测试文件 | 116 全绿 | `npx vitest run --reporter=json` 全量当轮实跑（2026-12-24 QA 轮起点；gate 目录 vitest-b4p2-baseline.json，testResults 计数 116） |
| 用例总数 | 2116 全绿（2116 过 / 0 败 / 0 收集失败 / pending 0 / todo 0） | 同上——批 3 收官交接值复核成立（DECISION-LOG L48 全绿点 2116/2116/0+tc0 吻合） |
| typecheck | 0 错误 | `npm run typecheck`（tsc --noEmit 全 src）当轮复核成立（exit 0 零诊断输出，tsc-b4p2-baseline.txt） |

**受保护面登记（批 3 交接纪律承用）**：批 3 八新测试文件（mcp-batch3-tools 21 / ai-sse 12 / ai-answer 12 / ai-view-state 8 / ai-selection 12 / clip-snapshot 10 / capture-inbox 10 / batch3-contract-guards 9）+ 全部 108 基线既有测试入受保护清单——零编辑纪律。受保护绿面全族起点态（本 QA 轮碰撞面预读亲验全绿，§5.2 逐族）：siyuan 族 192（planner 67/convert 43/engine 48/client 23/store 11）/ note-service 30 / mcp-tools 56 / mcp-batch3-tools 21 / ipc-contract 59 / shortcuts 131 / batch1-contract-guards 10 / icon-governance 20 / settings-search 11 / settings-dialog 10 / bulk-pdf-plan 7 / prefs-service 65 / prefs-view-state 8 / item-list 族 4+4 / headings 34 / query-block 11 等。本批实际改动面 = 新增 8 测试文件 + 本文件（deliverables 新增）；既有测试文件零编辑；既有源码零编辑；git 零操作（仓库非 git——mtime 自证 §6-7）。

## 2. 新增后全量复跑记录（红相位全景，当轮实跑）

| 项 | 值 |
|---|---|
| 测试文件 | 124 = 116 基线全绿（零弱化——旧套件 failed 0 实测）+ 8 新增（2 收集侧 + 6 收集失败） |
| 用例总数 | 2134 已收集 = 2119 通过（2116 基线 + 3 新增绿守护）+ 15 失败（红相位预期） |
| 收集失败套件 | 6 新增文件（模块未建，66 个预定用例未及收集——套件级红「Failed to load url」解析失败，逐文件亲验） |
| 新增文件用例总数 | 84 = 18 已收集（3 绿 + 15 红）+ 66 收集失败侧 |
| typecheck | 红相位噪声 26 条 = TS2307 ×6 + TS2353 ×6 + TS2339 ×8 + TS7006 ×6（§2.2 逐族预登记；零 TS2554/TS6133/TS2345——撰写期自纠清零见 §6-1） |

红相位失败原因全谱系（node 解析定向跑 JSON 归堆——15 红全数溯源未建模块/频道/字段/canary，**零测试侧缺陷红**）：

- prefs-split-layout.test 6 红 = `expected undefined to be 'horizontal'/'single'/'vertical'` ×6（PrefsService.setViewState 现值对 splitLayout 早退 no-op——`!viewModeProvided && !dbSubViewProvided` 两字段皆缺分支；字段未建预期红，Phase 3 C99 viewState 扩展转绿）。
- batch4-contract-guards.test 9 红 = 频道键 undefined ×2（it1 srs 双键/it2 note 双键——`expected undefined to be 'srs:due'` 族）+ 计数 `89≠93` ×1（it3）+ KbApi 方法面零命中 ×1（it4 srsDue）+ 载荷类型面零命中 ×1（it5 NoteEncryptPayload）+ MCP `17≠18` ×1（it6）+ 思源排除 canary 零命中 ×1（it7）+ NoteService 钩子 canary 零命中 ×1（it8）+ SRS_VERSION 常量零命中 ×1（it9）——源码守护现态零命中族（批 3 batch3-contract-guards it4-it7 同构）。

### 2.2 红相位 typecheck 26 条逐族预登记（Phase 3 消解口径 = D-2/D-6——建件自然清除，禁删测试/去 import/弱化断言/加 any 消除）

| 族 | 数 | 位置（file:line） | 根因 | 消解迭代 |
|---|---|---|---|---|
| TS2307 未建模块 import | 6 | srs-service.test:61 / tab-model.test:64 / virtual-window.test:49 / weekly-review.test:51 / note-cipher.test:65 / srs.test:67 | 七特性模块未建（每文件单 import 语句承载——值+内联 type 同语句零重复计数） | iter-1..5（C100/C99/C101/C105/C106） |
| TS2353 入参超额属性 | 6 | prefs-split-layout.test:101/111/118/138/161×2 | setViewState 内联补丁类型无 splitLayout 键（viewState 字段缺口披露面——batch2 TS2339×19 派生族同口径） | iter-2（C99 viewState 扩展） |
| TS2339 属性不存在 | 8 | prefs-split-layout.test:102/105/112/121/140/152/163/166 | viewState.splitLayout 访问（同上字段缺口披露——自然访问不 cast 消除，诚实披露类型闸） | iter-2（C99） |
| TS7006 回调隐式 any | 6 | srs.test:140/155/160/165 + srs-service.test:117/176 | 错误类型传播——未建模块返回 any → `.map((c)=>…)`/`.find((c)=>…)` 回调参数隐式 any（batch1/2「8−7 自然清除」派生族；批 3 代码形态未触发、批 4 触发——形态差异非规则差异登记） | iter-4（C105 建件自然清除） |

**偏离如实上报（任务书「TS2307 噪声预登记分布」预期形态对照）**：本批 typecheck 噪声非纯 TS2307——另含 TS2353/TS2339（prefs-split-layout viewState 字段缺口披露面，batch2 TS2339×19 先例族）与 TS7006（错误类型传播派生族，batch1/2 先例族）共 20 条。四族根因均为「未建面/未建字段」预期红噪声，消解口径一致（Phase 3 建件自然清除）；零测试侧缺陷红、零反作弊违规（禁删/禁弱化/禁 any/禁 tsconfig 弱化/禁 skip 全守——§6）。偏离性质 = 代码形态差异（字段访问与回调形态触发派生面），非纪律偏离。

## 3. 新增测试文件清单（8 文件 / 84 用例 / 170 expect）

| # | 文件 | 特性 | 行数 | it( | expect( | 用例 | 绿（守护） | 红（预期） | 收集失败 |
|---|---|---|---|---|---|---|---|---|---|
| 1 | src/renderer/lib/`__tests__`/virtual-window.test.ts | C100 | 136 | 16 | 20 | 16 | 0 | 0 | 16 |
| 2 | src/renderer/lib/`__tests__`/tab-model.test.ts | C99 模型 | 143 | 8 | 28 | 8 | 0 | 0 | 8 |
| 3 | src/core/`__tests__`/prefs-split-layout.test.ts | C99 持久化 | 169 | 6 | 16 | 6 | 0 | 6 | 0 |
| 4 | src/renderer/lib/`__tests__`/weekly-review.test.ts | C101 | 124 | 9 | 11 | 9 | 0 | 0 | 9 |
| 5 | src/shared/`__tests__`/srs.test.ts | C105 调度 | 173 | 14 | 25 | 14 | 0 | 0 | 14 |
| 6 | src/core/`__tests__`/srs-service.test.ts | C105 持久化 | 180 | 9 | 16 | 9 | 0 | 0 | 9 |
| 7 | src/shared/`__tests__`/note-cipher.test.ts | C106 | 163 | 10 | 28 | 10 | 0 | 0 | 10 |
| 8 | src/shared/`__tests__`/batch4-contract-guards.test.ts | 频道/契约 | 175 | 12 | 26 | 12 | 3 | 9 | 0 |
| 合计 | 8 文件 | 五特性+契约 | 1263 | 84 | 170 | 84 | 3 | 15 | 66 |

it( 计数口径：行首锚定正则 `/^\s*it\(/gm`（批 1 固化口径）——84 = 18 收集侧 + 66 未收集侧，与 vitest 收集数逐文件相符（12+6 = 18 收集侧）。行数/expect/sha16 经 node fs utf8 实读统计（gate 目录 b4p2-filestats.js；sha16 见交付消息）。

- **绿守护 3 枚（#8）**：it10（MCP 零消费 note-cipher——密文不可读边界接线，当前 tools-read/tools-write/server 三文件 CLEAN 即绿激活）/ it11（PREFS_VERSION=3 零 bump + FRONTMATTER_KEYS 九键序零漂移）/ it12（INDEX_FILE_VERSION=1 + 批 4 四频道命名规范自证）——Phase 3 施工破坏即回归。
- **收集失败 6 文件（66 例）**：#1 virtual-window（../virtual-window 未建）/ #2 tab-model（../tab-model）/ #4 weekly-review（../weekly-review）/ #5 srs（../srs）/ #6 srs-service（../srs-service）/ #7 note-cipher（../note-cipher）——vitest「Failed to load url」套件级红（逐文件 message 亲验）；模块落地后用例参与红绿。#3 prefs-split-layout 与 #8 contract-guards 为收集侧（import 面全既有——零 TS2307）。
- **落位说明（D-1 QA 提案面——规模与拆分本批设计并登记）**：五特性拆分承批 2/批 3 分层先例——C99 两文件（tab-model 渲染层模型面 + prefs-split-layout core 持久化面，C85「calendar-view + prefs-view-state」先例同构）；C105 两文件（srs shared 调度纯函数面 + srs-service core .kbmeta 持久化面，C92「summary + summary-service」先例同构）；C100/C101 各一文件（renderer/lib 纯函数面）；C106 一文件（shared/note-cipher crypto 纯函数面）；契约守护一文件（batch4-contract-guards，批 1/批 3 先例）。模块落位提案：virtual-window/tab-model/weekly-review 系 renderer/lib（渲染层纯函数先例族）；srs/note-cipher 系 shared（spec §5 L122 shared/srs.ts 锁定 + node:crypto 双端可 import）；srs-service 系 core（侧车服务先例族）。设计锁定/架构裁定冲突时断言机械改址改名、语义零改动。
- **DOM/tray/窗口运行时面 = rig 登记体例**：C100 ItemList 虚拟滚动接入/万条检索 <1s/索引启动 persist 实测、C99 标签条/分屏拖拽/CONFLICT UI 交互、C101 周度视图 EmptyState 接入、C105 复习会话终态卡单面/状态栏披露、C106 解锁浮层/锁定披露/safeStorage 密钥链——Electron/DOM 能力面零 node 单测可承载，归 rig 走查 + Phase 4 e2e（§7.1 缺口节诚实登记）。

## 4. 用例 ↔ EARS 映射表（spec §9 批 4 条款逐条映射）

### C100 大库性能（spec §9 行 202；§6 L139 索引红线；§10 性能行）

| EARS 条款 | 测试用例（describe > it 摘要） | 文件 |
|---|---|---|
| 「While 万级笔记库，列表渲染必须支持虚拟滚动（滚动窗口计算）」 | computeVirtualWindow 九例：顶部首屏 [0,18)/中部 [97,118) 窗口有界 21/底部钳制 [9982,10000)/overscan 顶部钳制/空库 [0,0)/scrollTop 越界钳制/非整数 floor/小库截断/视口小于行高 ceil=1——全部 node 实算钉死（b4p2-desksim A1-A9） | #1 |
| 「且长文分片渲染」 | chunkTextLines 七例：五分行三片重组恒等/恰界整除/空文本空片组/单行/空行保留/CRLF 零丢失/尾随换行零丢失——零内容丢失纪律（C109「不得丢内容」族同构） | #1 |
| 「万条检索 <1s 验收线零退化、受保护基线零弱化」 | 性能验收线 = rig/e2e（spec §10 search-service.ts:141-149 验收线 + §12 步 0 基线实跑纪律——node 单测零承载面）；受保护基线零弱化 = 本轮全量实跑复核（§1/§2，116 旧套件 failed 0） | rig/§1 |
| 「When 优化索引启动/persist 频率，必须先实测基线再改并披露前后对比」 | 实测基线纪律归 rig/Phase 3 施工面；INDEX_FILE_VERSION=1 不动红线 = #8 it12 常量钉承载（C100 只优化读路径） | rig/#8 |
| 「首版范围=虚拟滚动先行（按需加载可拆分次版）」 | 范围锁定自证：本批零按需加载断言（不做即不测——§7 登记）；ItemList 虚拟滚动接入 = DOM/rig 面（§7.1） | #1/§7 |

### C99 多标签页与分屏（spec §9 行 203；§5 L101 prefs:setViewState 分屏布局；施工序 C100 在前）

| EARS 条款 | 测试用例 | 文件 |
|---|---|---|
| 「While 多标签开启，系统必须支持标签模型（打开集合会话态/激活…）」 | 标签模型四例：openTab 幂等（已开不重复入集合+重新激活）/closeTab 关激活页前位回退链（末→次→首→null）/关非激活页移除不动激活（B3 桌面验算拦截教训）+ 未开页 no-op/activateTab 未开页 no-op/会话态确定性双注入同构 | #2 |
| 「…分屏布局 prefs 持久化」 | setTabLayout 枚举 normalize（horizontal/vertical 直通 + bogus 回落 single，C46 先例）#2 + PrefsService 持久化六例（setViewState splitLayout 即时生效+落盘+读回/非法回落/部分合并保持/既有字段零污染/v3 缺键读齐补默认/串行化收敛）#3——C85 两文件拆分先例同构 | #2/#3 |
| 「同笔记双开必须触发乐观锁冲突交互（CONFLICT UI 捕获先例）」 | findDualPaneNote 双开检测五夹具（两窗格同笔记→'n1'/三窗格/异笔记/空窗格/单窗格）数据面 #2；CONFLICT UI 交互 + mtime 乐观锁本体 = note-service 30 受保护基线（零弱化）+ rig 走查（§7.1） | #2/rig |
| 「When 非激活视图存在，系统必须降载」 | shouldLoadContent 降载判定三例（激活页 true/非激活页 false/无激活全 false——渲染压力前置缓解 C100 协同口径） | #2 |
| 「施工序必须 C100 在前（渲染压力前置缓解）」 | 施工序纪律归编排者派发面（§5.1 迭代责任表登记；测试面零承载） | §5.1 |

### C101 周度回顾视图（spec §9 行 204；数据源全既有只读聚合）

| EARS 条款 | 测试用例 | 文件 |
|---|---|---|
| 「When 进入周度回顾视图，系统必须展示本周新增/编辑/回顾计数…（数据源全既有：history/prefs.recent/random-review/todo-extract，只读聚合）」 | 周界计算五例（周四→周一起点/周日归本周/周一自身/跨年 2027-01-01→2026-12-28/跨月 2026-03-01→2026-02-23）+ 周计数四例（常规 created=1/updated=2 重叠双计/半开区间边界周日 23:00 界内下周一 00:30 界外/空集零计数/只读聚合不可变入参深相等）——本地时区构造夹具 TZ 稳健（批 3 HH:mm 纪律族） | #4 |
| 「…待办完成+随机回顾队列入口」 | 数据源映射待定（history 快照源/random-review 抽取/todo-extract 完成态口径——聚合函数签名提案面，§7.2 登记）；队列入口接线 = 组件施工域 + rig（§7.1）；random-review/todo-extract 既有纯函数受保护零触零复用断言（避免双源耦合误读） | #4/§7 |
| 「空态必须接 EmptyState 体系并给行动引导」 | EmptyState 组件体系与行动引导文案 = rig 走查（§7.1）；本批钉空集零计数安全面（countWeeklyActivity([]) 双零——EmptyState 数据源） | #4/rig |

### C105 闪卡与间隔重复（spec §9 行 205；OQ5 代理裁定 OPEN-DECISIONS L12；§6 L128；§5 L117/L120/L122）

| EARS 条款 | 测试用例 | 文件 |
|---|---|---|
| 「When 用户在正文标记卡片，系统必须解析为 SRS 卡片（标记载体=正文，OQ5 代理裁定…）」 | parseSrsCards 五例：基本提取（前缀后内容 trim+0 基行号）/多标记双卡/围栏排除（``` 内假卡片不解析——todo-extract/headings 状态机先例）/空内容跳过+缩进宽容/无标记零卡——front-matter 零新键（OQ5/OQ7 批 4 复核面：#7 零笔记触碰 + #8 it11 九键序绿守护承载） | #5 |
| 「…进度落 .kbmeta/srs.json」 | SrsService 持久化九例：新环境空载/gradeCard 自动初始化+落盘+新实例读回/getDueCards 服务级到期筛选/损坏隔离（非法 JSON→*.corrupt-*+空载）/未知版本隔离（version 999）/零笔记触碰红线（字节前后全等+notes/ 清单零变化）/三重隔离索引面（cardId 探针 search 零命中）/原子写收尾（零 *.tmp 残留）/串行化收敛（并发双 grade 终值 rep=2 丢失更新防线）——summary-service/srs fixtures 临时库先例同构 | #6 |
| 「When 用户评分（三档），SM-2 简化调度（shared 纯函数）必须更新排期并进今日队列」 | SM-2 调度七例：初始态形状/记得档连续推进间隔序列实算 1→3→8→20（round(3×2.5)=8/round(8×2.5)=20）/模糊档短进（零→1、3→4 round(3.6)、1→1）/忘记档归零重学 EF 不变/单调性不变量（同前态 0≤4≤8）/非法档 no-op 评分极值（prd L297 边界值）/dueAt 日期算术（闰年 2028-02-29+跨年 2027-01-01）+ 今日队列二例（到期≤today 入队 dueAt 升序 cardId tie-break/空集与全未来零到期） | #5 |
| 「复习会话必须适用终态卡单面纪律、进度走状态栏披露」 | 会话/状态栏 UI 面 = rig 走查（§7.1）；本批钉队列数据面（今日队列成员资格 #5 + 服务级 #6） | #5/#6/rig |
| 「首版范围锁定：笔记级卡片+三档评分+每日队列，不做媒体卡/牌组管理/卡片编辑期」 | 范围锁定自证：本批零媒体卡/牌组/编辑期断言（不做即不测——§7 登记） | §7 |
| 「list_due_cards 只读工具（17→18）」 | MCP 工具面 #8 it6（list_due_cards 注册 + 工具总数 17→18 + tools-read 消费 shared/srs 双端同源）；mcp-tools L93-94/mcp-batch3-tools L205 双 17 钉受控更新碰撞预登记（§5.2）；队列选择算法本体 selectDueCards #5 钉死；MCP handler 双端同源回环真实客户端 = rig/e2e（spec §12 步 4——§7.1） | #5/#8/rig |

### C106 笔记加密（单篇级）（spec §9 行 206；OQ6 代理裁定 OPEN-DECISIONS L13；§6 L136）

| EARS 条款 | 测试用例 | 文件 |
|---|---|---|
| 「When 用户加密单篇笔记，系统必须经 node:crypto AES-256-GCM 整文件加密」 | 往返三例：四样本恒等（CJK/markdown front-matter/空串/长文 50KB——node:crypto 真实 API 直跑零 mock）/信封形状钉（format=kb-cipher-v1 + iv 12 字节 base64 16 字符 + tag 16 字节 base64 24 字符）/IV 随机性（同明文两次加密互异均可解） | #7 |
| 「…密钥不落明文盘（会话内存或 safeStorage，Phase 2 设计锁定）」 | 纯函数面密钥入参制自证（模块零 IO——密钥材料调用方注入）+ 密钥边界防御二例（非 32 字节/空/非 Buffer 键 → INVALID_KEY 加解密双侧）；safeStorage/会话内存存储链 = 服务面 rig 缺口（§7.1） | #7/rig |
| 「密文对外部工具/MCP 不可读（边界披露文案）」 | 明文零泄漏例（信封全文不含明文子串 + data ≠ base64(明文)——不可读数据面）+ MCP 零消费 note-cipher 绿守护 #8 it10（tools-read/tools-write/server 三文件零 import——边界接线面）；披露文案 = rig（§7.1） | #7/#8/rig |
| 「While 加密笔记存在，系统必须将其排除出思源同步范围并在锁定时明示披露」 | isCipherEnvelope 判别四夹具（真信封 true/markdown false/空串 false/缺键形状 false——排除面过滤数据基础）；planner/manager 消费接线 canary #8 it7（note-cipher\|isCipherEnvelope 专指正则——「加密」裸词因思源笔记本级注释族假阳性排除，两源现值 CLEAN 亲验）；锁定披露文案 + 排除行为回环 = rig/e2e（§7.1；思源排除面=源码级/mock 任务书口径） | #7/#8/rig |
| 「加密/解密必须挂既有 NoteService 写路径钩子（受保护基线 30 例零弱化）」 | 钩子接线 canary #8 it8（note-service.ts 消费 note-cipher/encryptNote 面——加性挂载既有 30 例未加密路径零变更）；note-service 30 受保护基线零弱化 = 本轮全量实跑复核（§1/§2） | #8/§1 |
| 「If 解密失败，系统必须分类披露错误」 | 分类披露四例：篡改检测（data 改一字节→AUTH_FAILED——GCM auth tag 完整性）/异 key 同码 AUTH_FAILED（密码学不可区分披露层合并口径 §7.2 登记）/格式损坏三态 CORRUPT_FORMAT/classifyCipherError 兜底 UNKNOWN（四码值域映射） | #7 |
| 「首版仅单篇级（工作量缓解裁定）」 | 范围锁定自证：encryptNote/decryptNote 单文本入参（批量/牌组零承载——不做即不测，§7 登记） | §7 |

### 批次级通用（spec §9 批次级 L180-183 + 编排者勘正口径）

| 守护面 | 用例 | 状态 |
|---|---|---|
| 受保护基线零弱化（116 文件全绿实测 + 旧套件 failed 0） | 本轮全量实跑复核（§1/§2；gate JSON 亲验——124 文件 116 旧套件 passed） | 绿 |
| 推送频道总数 8 枚不变（batch1-contract-guards L89-112——批 3 ai:stream 受控更新后现值） | 批 4 srs/encrypt 四频道全 invoke 零推送（spec §5 L105/L106 载荷要点无推送语义）→ **零新推送零碰撞自证**；若施工走推送路线须受控更新（§5.2 登记） | 零碰撞自证 |
| 频道计数三数在册（89 基线/+4 增量/93 终态——编排者勘正承用） | #8 it1/it2 线名钉红 + it3 总数面红（89≠93）；D-3 口径承用 | 预期红 |
| MCP 工具数 17→18（list_due_cards） | #8 it6 红承载（17≠18 + 注册 + 消费面）；mcp-tools/mcp-batch3-tools 双 17 钉受控更新碰撞预登记（§5.2） | 预期红 |
| 命令面板动作 ≤3/批（41 顶格——bulk-pdf-plan L57 钉） | 批 4 命令面设计待定（§7.2-9）：C101 周度视图/C105 复习视图/C99 标签操作若新增动作 → 41→N 受控更新预登记（§5.2）；若零新增则零触 | 登记（派发前评审面） |
| typecheck 红相位 26 条（TS2307×6/TS2353×6/TS2339×8/TS7006×6） | §2.2 逐族预登记 + D-2/D-6 消解口径（建件自然清除）；偏离如实上报（非纯 TS2307——代码形态差异非纪律偏离） | 预期红噪声 |
| P0 六模式自跑（批 2 §6-6 口径承用——raw 含注释面加严） | 8 测试文件 1263 行全 CLEAN 零命中（TOTAL HITS 0——b4p2-p0scan.js）+ 零触碰 mtime 自证（近 40 分钟 src 下仅八新文件） | 绿 |

### 议题搭载面（批 3 报告 §7.5/§8.1 承接）

| 议题 | 处置 | 落点 |
|---|---|---|
| 批 2 遗留 advisory 三项（L110 死断言最小修正/五文件四闸头注逐字扩展/CSS 扫描域治理——批 3 §7.5 零承接登记「归批 4+ 或编排者台账」） | **本批零承接如实登记**：三项均为受保护面测试编辑（database-view/五文件头注/icon-governance walk），须编排者授权通道；本批八新文件头注已四闸逐字口径登记（§6-2），五文件扩展仍归受控点候选（§5.2）——不擅改 | §5.2/§7.3 |
| C94 MCP 双端同源回环 e2e 缺口（批 3 test-plan §7.1 在册——spec §12 步 4 真实客户端回环） | 承接登记：本批 C105 list_due_cards 同族回环缺口（MCP handler 直调级 vs 真实客户端 stdio 回环）——归 rig/e2e（§7.1）；本批测试面 = selectDueCards 纯函数 + 注册/消费源码守护（handler 级缺口诚实登记） | §7.1 |
| P1-1 修复轮测试面预留（C96 自定义指令自关断言——任务书指令面） | **归属登记+设计裁定**：本批八文件零 C96 断言面（C96 = 批 3 已交付特性，ai-selection.test 12 例受保护在册）；P1-1 修复落位归批 4 施工面，自定义指令自关断言由修复轮 QA 承接（本批不预写——避免与修复轮断言重复建设/冲突）；披露在案 | §7.3 |
| 双源漂移风险（BUILTIN_DESCRIPTIONS/customSummary + normalizeHeadingText——批 3 §7.3 在册） | 批 4 零触面登记（headings/query-block 受保护；C100 长文分片纯函数面零解析断言——§5.2 第 10 族预检） | §5.2/§7.3 |

## 5. 红绿状态表（Phase 3 转绿责任表——五特性→迭代映射 + 碰撞表预登记）

绿 = 当前即绿的前向守护（Phase 3 施工须保持绿——破坏即回归）；红 = 红相位预期红（Phase 3 落地转绿）；收集失败 = 模块未建（模块落地后用例参与红绿）。施工序预排依据：spec §2 批 4 表序（①C100 ②C99 ③C101 ④C105 ⑤C106）+ 依赖面（C99 施工序 C100 在前——EARS L203 锁定）+ 编排者零新频道/零推送裁定在案。

### 5.1 迭代责任表（五特性→迭代映射——施工序建议，与架构师面对齐说明随表）

| 迭代（预排） | 归属特性 | 转绿责任（施工域） | 对应用例 |
|---|---|---|---|
| iter-1 | C100 大库性能 | 前端：renderer/lib/virtual-window 建件（computeVirtualWindow/chunkTextLines）+ ItemList 虚拟滚动接入（DOM/rig 面）+ 长文分片渲染接线 + 万条检索 <1s 实测基线披露（rig）；INDEX_FILE_VERSION=1 零变更（只优化读路径） | #1 ×16（收集失败侧转绿）+ #8 it12 索引钉保持绿 |
| iter-2 | C99 多标签分屏 | 前端/core：renderer/lib/tab-model 建件 + PrefsService viewState splitLayout 字段级扩展（字段级 normalize——C46 先例；PREFS_VERSION 零 bump 裁定或受控更新）+ 标签条/分屏布局组件（命令面板+拖拽）+ 非激活降载接线 + CONFLICT UI（复用 mtime 乐观锁） | #2 ×8 + #3 ×6（收集失败+预期红转绿） |
| iter-3 | C101 周度回顾 | 前端：renderer/lib/weekly-review 建件（computeWeekRange/countWeeklyActivity）+ 周度视图组件（列表列视图模式）+ EmptyState 接入 + 数据源接线（history/prefs.recent/random-review/todo-extract 只读聚合——回顾计数/待办完成口径设计锁定） | #4 ×9 + 数据源待定项收敛（§7.2） |
| iter-4 | C105 闪卡间隔重复 | 全栈：shared/srs 建件（SM-2 调度表设计锁定——EF 自适应裁定面）+ core/srs-service 建件（.kbmeta/srs.json SRS_VERSION=1 原子写损坏隔离）+ SRS_VERSION 常量（constants）+ srs:due/srs:grade 频道受控登记 + 复习视图组件（终态卡单面/状态栏披露）+ MCP list_due_cards（tools-read 消费 shared/srs + mcp-tools/mcp-batch3-tools 17→18 受控更新） | #5 ×14 + #6 ×9 + #8 it1/it3/it4/it5/it6/it9 |
| iter-5 | C106 笔记加密 | 全栈：shared/note-cipher 建件（AES-256-GCM——密钥管理 safeStorage/会话内存设计锁定）+ note:encrypt/note:decrypt 频道受控登记 + NoteService 写路径钩子（加性挂载 30 例零弱化）+ SiYuan 引擎加密排除（planner/manager 消费 isCipherEnvelope）+ 加密锁态视图（阅读区徽标+解锁浮层）+ 密钥存储链（rig/e2e） | #7 ×10 + #8 it2/it7/it8/it10 保持绿 |
| 治理搭载线（并行） | 批 2 遗留 advisory 三项承接候选（L110 死断言/五文件四闸头注/CSS 扫描域） | **受控点候选：编排者授权通道，本批 QA 零擅改**（§5.2 表登记；批 3 §7.5 零承接「归批 4+」在册） | 非本批新增用例 |

**与架构师面对齐说明**：施工序与零新频道/零推送裁定无冲突——C100/C101 零新频道（L108 只读复用）、C99 走既有 prefs:setViewState 字段级扩展、C105/C106 各两 invoke 频道（spec §5 L105-106）；C99 在 C100 后（EARS L203 施工序锁定）由 iter-1→iter-2 序满足；C105 在 C101 后（spec §2 表序）；C106 独立（零新依赖——node:crypto 内置）。iter 序 = spec §2 表序承用（批 3 C94→C95→C96→C109→C102 先例同构）。

### 5.2 受控更新碰撞面预登记（编排者授权通道——既有测试零触碰纪律之例外流程；**QA 只登记建议不擅改，授权归编排者+迭代任务书**）

| 碰撞面（族） | 触发条件 | 预读结论（本 QA 轮亲验） |
|---|---|---|
| ① item-list 族 4+4（item-list-lock-badge 3 挂载 + item-list-search 落点/计数） | C100 Phase 3 ItemList 渲染环重构为窗口化渲染——badge badge-lock 3 挂载/isNoteLocked 3 调用/visibleHits.map 落点/buildTruncationNotice 计数现值漂移 | **候选碰撞预登记**：本批纯函数面零 ItemList 断言（virtual-window 独立模块）；施工若触 ItemList.tsx 须回检两族 8 例（受控更新归编排者）；零测试体编辑 |
| ② prefs-view-state 8 + prefs-service 65 | C99 splitLayout 入 viewState——prefs-service getData 全对象 toEqual 形状钉 L63/L81/L106/L121（viewState {viewMode,dbSubView} 现值）+ L345 字面量探针 4 + batch1 L84 PREFS_VERSION 钉 | **两路线碰撞差异登记**：「viewState 子字段 + 默认值入形状」路线 → 四 toEqual 钉漂移（受控更新 expected +splitLayout）；「零键增量惯例——键缺失=默认」（batch2 viewState 先例）路线 → toEqual 现值零漂移；PREFS_VERSION bump 路线 → batch1 L84 + prefs L345 探针 4 受控更新。本批零 bump 裁定下 #3 断言版本无关化天然免疫；零测试体编辑 |
| ③ siyuan 族 192 + siyuan-sync-manager 17 | C106 加密笔记排除出思源同步——planner/convert/manager 断言面 | **零碰撞判定**：排除面 = 同步候选列表加性过滤（isCipherEnvelope 判别）——既有夹具全未加密 markdown，加性过滤零行为变更（planner 67/convert 43/manager 17 现值零漂移）；接线 canary 归 #8 it7（行为回环 rig/e2e）；零测试体编辑 |
| ④ note-service 30 | C106 加解密挂既有写路径钩子 | **零碰撞判定**：钩子加性挂载——既有 30 例未加密路径零变更（create/update mtime 乐观锁/disk 面现值零漂移）；接线 canary 归 #8 it8；类型签名若变故受控更新（预登记）；零测试体编辑 |
| ⑤ mcp-tools 56 + mcp-batch3-tools 21 | C105 list_due_cards 17→18 | **候选碰撞预登记（双钉）**：mcp-tools L93-94（size 17 + 名单 sort）+ mcp-batch3-tools L205（size 17）落地即红——受控更新候选（expected 18 + list_due_cards 入名单 + 计数文案；C49 9→11/C57 11→13/C66 13→14/C94 14→17 四例在册惯例）；本批零编辑（#8 it6 承载批 4 增量守护） |
| ⑥ batch1-contract-guards 10 | 推送频道总数 8 钉（L89-112）+ PREFS_VERSION 3 钉（L84） | **零碰撞自证**：批 4 四频道全 invoke 零推送（spec §5 L105/L106 无推送语义）→ 8 钉零漂移；零 bump 裁定下 L84 零碰撞（bump 路线则受控更新——②面登记）；零测试体编辑 |
| ⑦ ipc-contract 59 | srs/encrypt 新频道入网 | **零编辑判定（编排者批 3 亲读结论承用）**：无全局频道计数钉——Object.entries(IPC) 循环三覆盖（preload/main/handlers）自适应新增键 + 域级显式 describe 族；本 QA 轮零编辑零触碰；srs/encrypt 新域显式 describe = Phase 3 施工迭代面 + 受控登记；PUSH_CHANNELS 硬编码集合零触（批 4 零推送） |
| ⑧ icon-governance 20 + bulk-pdf-plan 7 + settings-search 11 + settings-dialog 10 | C106 设置行若增 / 批 4 命令动作若增 / 图标受控 | **盘点登记**：settings-search L70 SETTINGS_ROWS 32 钉 + settings-dialog 27 id toContain/8 分隔线钉 + bulk-pdf-plan L57 commands 41 钉——C106 零设置行裁定（spec §7 L161 加密锁态=阅读区徽标+解锁浮层）下设置三族零碰撞；批 4 命令动作若增（C101/C105/C99 ≤3/批限额）→ 41→N 受控更新候选；icon-governance P0-1 零 UI 渲染字符串（测试文件非 UI 面）零碰撞；本批零编辑盘点登记 |
| ⑨ shortcuts 131（overlayOpen 20 钉 L1128） | C106 解锁浮层/C99 标签条分屏若入 overlayOpen 名单 | **零碰撞自证（零新增模态裁定下）**：C106 解锁浮层若为模态入名单 → 20 漂移候选预登记；C99 标签条非模态主视图改造/分屏为布局态非浮层 → 预期零新增模态零碰撞；施工若增模态须回检该钉；零测试体编辑 |
| ⑩ headings 34 / query-block 11 等解析族 | C100 长文分片若触渲染解析管线 | **候选碰撞低危登记**：本批 chunkTextLines 仅行切分零 markdown 语义（零解析断言）——分片边界与解析切片交互若施工触 parse 管线须回检两族；headings QueryInfo lineIndex 迁移议题（批 3 §7.3 在册）零涉入；零测试体编辑 |

红相位 typecheck 口径（§2.2 二十四条…实为 26 条逐族预登记；D-2/D-6 承用）：静态 import 未建模块产生 TS2307 + 未建字段访问产生 TS2353/TS2339 + 错误类型传播回调产生 TS7006，均属预期红噪声——**不得以删测试/去 import/弱化断言/加 any 方式消除**（测试完整性反作弊门第 1/2 类）。转绿判定：Phase 3 各迭代建件后 typecheck 噪声自然清除 + 对应用例转绿（批 1「typecheck 8−7 自然清除」纪律族）。

### 5.3 台账闭合表（三侧逐例登记——编排者门禁核验用）

| 侧 | 数 | 逐例登记 |
|---|---|---|
| 绿（守护） | 3 | #8 it10（MCP 零消费 note-cipher——密文不可读边界）/it11（PREFS_VERSION=3 + FRONTMATTER_KEYS 九键序）/it12（INDEX_FILE_VERSION=1 + 批 4 四频道命名规范自证） |
| 红（预期） | 15 | #3 prefs-split-layout ×6（splitLayout 字段未建——setViewState 早退 no-op，`expected undefined to be 'horizontal'/'single'/'vertical'`）；#8 it1（srs 双键 undefined）/it2（note 双键 undefined）/it3（89≠93）/it4（srsDue 方法面零命中）/it5（NoteEncryptPayload 零命中）/it6（MCP 17≠18）/it7（思源排除 canary 零命中）/it8（NoteService 钩子 canary 零命中）/it9（SRS_VERSION 零命中）= 9 枚 |
| 收集失败 | 66 | #1 ×16（virtual-window 未建）+ #2 ×8（tab-model）+ #4 ×9（weekly-review）+ #5 ×14（srs）+ #6 ×9（srs-service）+ #7 ×10（note-cipher）——vitest「Failed to load url」套件级红（逐文件亲验） |
| 闭合等式 | — | 3 绿 + 15 红 = 18 收集侧；18 + 66 = 84 新增总例；2116 基线 + 18 = 2134 收集；2119 过 + 15 败 = 2134 ✓；124 套件 = 116 + 8 ✓；typecheck 26 = TS2307×6 + TS2353×6 + TS2339×8 + TS7006×6（§2.2）✓ |

## 6. 反作弊自检结论（测试完整性纪律五项 + 批 2/批 3 增量承用）

1. **无空洞断言**：84 例全数行为/结构/精确值断言——零 expect(true) 形态、零仅快照断言。撰写期自查修正三件（登记披露——均口径修正非断言弱化，红相位登记即终态）：①tab-model B3 夹具期望写错（closeTab 关非激活页语义——桌面验算 scratch 当场拦截：期望「原样返回」修正为「移除不动激活」，b4p2-desksim B3 FAIL→PASS）；②prefs-split-layout 既有字段零污染例剪枝闸前置缺失（recordRecent 以 noteExists stat 为闸——纯硬编码 UUID 必被剪枝致红相位掩盖，经 env.notes.create 落真实笔记满足闸前提——prefs-view-state L136-146 先例承用）；③srs-service 串行化例 getCards().then 误用（getCards 为同步面——修正为直接 .find）。
2. **非快照 Only**：零 toMatchSnapshot——全部行为断言/结构断言/精确值断言（窗口算术 [0,18)/[97,118) 实算、间隔序列 1→3→8→20、round(3.6)=4、iv 16 字符/tag 24 字符、周界 [2026-12-21,2026-12-28)、频道计数 89/93、工具计数 17/18、键长 32 字节闸）。
3. **错误/边界/超时分支穷尽**：边界——窗口顶/底/越界/空库/视口小于行高、分片恰界/空行/CRLF/尾随、周界跨年/跨月/周日/半开、SM-2 闰年/跨年/零间隔、键长 16/31/0/非 Buffer、密文空串/50KB；错误族——非法档 no-op、篡改/异 key/损坏三态、未开页 no-op、损坏隔离/未知版本隔离、零到期空集；时序——串行化收敛（prefs/srs 双族）、失败-再成功（srs-service 读回）、转移链零涉入（本批无状态机面）。
4. **断言 ↔ EARS 1:1**：§4 映射表逐条款对齐（C100 五条款/C99 五条款/C101 三条款/C105 六条款/C106 六条款 + 批次级七行 + 议题搭载四行——EARS 无反向缺项）；测试侧超出 EARS 的增补（窗口有界性/单调性不变量/IV 随机性/不可变性/命名规范自证/MCP 零消费边界等）均标注设计出处（§7.2 待定登记或批 1/2/3 先例族）。
5. **可追溯命名**：describe 一律「特性 ID + 契约出处」前缀（C100/C99/C101/C105/C106/批 4）；it 标题含场景与断言意图；断言消息含中文场景 + 设计条款引用 + 实算值（禁空洞文案——逐条含「为什么」）。
6. **同义反复填充零**：oracle/等价断言零涉入（本批五特性无双端同源 handler 面——C105 list_due_cards 同源以 tools-read 消费 shared/srs 源码守护承载）；六模式扫描自跑——八测试文件 1263 行全 CLEAN 零命中（TOTAL HITS 0；raw 含注释面加严口径）；扩展区标点甄别：→ U+2192/≤ U+2264/≥ U+2265/× U+00D7/≠ U+2260/§ U+A7/①-⑩ U+2460-2469/… U+2026 均 P01 主区外批 2/批 3 判例族非命中面；对勾记号 U+2713 落 P01 2700-27BF 命中区——八测试文件本体零字形使用（CLEAN），本计划仅 §5.3 闭合等式三枚 U+2713 字形 = 算术记号元引用判例族 pass（任务书 P0 规则明列 + 批 3 test-plan §5.3 同位先例——机械 P01 命中但判例族裁定非违规，如实披露）；零 emoji/零紫粉渐变/零 AI 模板味/零弹跳缓动（紫粉/模板味/弹跳三模式机械扫描全零——本句规避模式名 token 自撞）。

**批 2/批 3 纪律继承清单（执行记录——任务书指令承用）**：

- **夹具一致性互检（四闸口径）**：八文件头注各设「夹具互检披露」节——四闸逐字口径（合法性/存在性/剪枝/容量）按文件适用性登记：合法性闸 = prefs-split-layout v3 夹具 version 字面量 + srs-service 直写 srs.json 形状（SrsCardState 全字段）+ 密钥夹具固定 hex（KEY1/KEY2 'a1'/'b2' ×32 确定性）；存在性闸 = srs-service 零笔记触碰例 notes/<id>.md 真实落盘（env.notes.create）+ prefs-split-layout 零污染例真实笔记落盘（剪枝闸前提）；剪枝/容量闸 = 零适用面判定逐文件如实披露（C100/C99 模型/C101/C105 调度/C106 crypto 零 recent/pins/容量写路径夹具——批 2 报告 §7-1 容量闸零适用先例同口径）。互斥胜负夹具桌面算术联立验算（批 2 掩盖族根因教训预防性执行）：tab-model closeTab「关激活页 vs 关非激活页」B3 桌面验算 FAIL 当场显形修正（期望写错拦截于登记时而非实现落地后）；srs「记得推进 vs 忘记归零 vs 非法档」三夹具集 disjoint 无互斥。
- **夹具算术披露**：每文件头注「桌面验算」节——批 4 适用面 = 窗口算术九点（[0,18)/[97,118)/[9982,10000)/overscan 钳制/越界钳制/floor/ceil）、分片重组恒等七例、标签模型八序列、周界五日期（周四/周日/周一/跨年/跨月——TZ=GMT+0800 亲验）、周计数本地夹具、SM-2 间隔序（1→3→8→20/round(3.6)=4/闰年 2028-02-29/跨年）、队列排序、密码往返（iv 16/tag 24 字符/篡改/异 key/键长）——全部 node 实跑验算后落夹具（scratch b4p2-desksim.js 57 枚仓外——D-7）。
- **预期红机制延续**：TS2307×6 未建面红 + TS2353/TS2339 字段缺口红 + TS7006 派生红 = 预期噪声禁删禁弱化（§2.2 逐族预登记）；红台账 = 15 红 + 66 收集失败侧 + typecheck 26（§2 全谱系登记）；转绿责任表 §5.1 初版逐迭代预排在先（五特性→iter-1..5 + 治理搭载线）。
- **零真实网络（批 3 纪律承用 + 批 4 加严）**：八文件零 fetch 零端点零端口监听——C106 crypto = node:crypto 本地纯计算（真实 API 零网络任务书口径）；C105 srs = 纯函数零 IO + fixtures 临时库（.kbmeta 面 os.tmpdir 隔离）；思源排除面 = 源码级 canary（#8 it7）零真实同步；C100/C99/C101 纯函数零 IO。
- **零触真实库**：srs-service/prefs-split-layout 夹具 = createTestEnv os.tmpdir 隔离（E:\tool\zsk\data 与 E:\tool\zsk 零触达——批 2/批 3 同口径）；scratch 脚本（验算/统计/P0 扫描三件）落 os tmpdir 仓外不入仓。
- **反作弊五禁承批 2/批 3**：禁删/禁弱化/禁 any/禁 tsconfig 改动/禁 skip——本批零既有测试文件编辑（mtime 自证 §6-7）、零源码编辑、零 skip/todo、零 any 逃逸（非法值夹具 cast 沿 prefs-view-state L126 `as unknown as` 先例——零 any）；tsconfig.json 零触碰。
- **7. 零触碰自证（mtime 面）**：仓库非 git（环境声明）——以 mtime 自证：src 下近 40 分钟修改面 = 恰八新文件（b4p2-p0scan.js walk 实跑：recent ts count = 8），既有 116 测试文件与全部源码零 mtime 漂移；红线文件（ipc.ts/constants.ts/note-service.ts/siyuan 族/mcp 族/commands.ts/App.tsx）mtime 均早于本会话窗口。

## 7. 已知缺口披露（需 rig 人工/Phase 4 e2e 验证的面 + 设计待定项）

### 7.1 视觉/交互/集成面归 rig（无 jsdom——渲染层断言为源码级结构断言或纯函数面，仓库先例）

| 缺口 | 验证途径 |
|---|---|
| C100 ItemList 虚拟滚动接入（窗口化渲染 DOM 面/滚动条/overscan 视觉）+ 长文分片渲染接线（渐进渲染交互）+ 万条检索 <1s 验收线实测（search-service.ts:141-149）+ 索引启动/persist 频率实测基线前后对比披露 | rig 走查 + Phase 4 e2e（种子库万级行 + 性能实测）；本批测试面 = 窗口计算/分片纯函数（#1） |
| C99 标签条 UI/分屏拖拽交互/CONFLICT UI 捕获交互（乐观锁冲突弹窗）/非激活降载渲染接线/命令面板+拖拽入口 | rig + Phase 4 e2e；本批测试面 = 标签模型纯函数（#2）+ prefs 持久化（#3）+ 双开检测数据面 |
| C101 周度回顾视图组件（列表列视图模式）/EmptyState 体系接入与行动引导/回顾计数+待办完成数据源接线/随机回顾队列入口 UI | rig + Phase 4 e2e；本批测试面 = 周界/计数纯函数（#4）；数据源映射待定 §7.2 |
| C105 复习会话终态卡单面纪律/进度状态栏披露/卡片标记编辑期 UI（首版不做——范围锁定）/list_due_cards MCP handler 双端同源回环真实客户端（spec §12 步 4：node dist-mcp/bin.js stdio + 真实 MCP 客户端调用） | rig/e2e；本批测试面 = SM-2 调度/解析/队列纯函数（#5）+ 持久化（#6）+ 注册/消费源码守护（#8 it6）；handler 直调级与真实客户端回环缺口在此（承接批 3 C94 回环 e2e 缺口同族） |
| C106 解锁浮层 UI/锁定时明示披露文案/密钥 safeStorage 加密存储链（userData）/会话内存密钥管理/加密笔记写路径钩子行为回环（fixtures 级加密→解密）/思源排除行为回环（真实同步运行加密笔记不推送） | rig/e2e + Phase 4（密钥存储真实 safeStorage 行为面——测试面到纯函数/接口层为止任务书口径）；本批测试面 = crypto 纯函数（#7）+ 接线 canary（#8 it7/it8/it10）；NoteService 钩子行为回环与思源排除回环缺口在此 |

### 7.2 设计待定项（Phase 2 设计轮/架构域裁定——本批夹具未钉面，登记透明）

| # | 待定项 | 归属 |
|---|---|---|
| 1 | C100 虚拟滚动入参口径（itemHeight 固定 vs 变动行高；overscan 缺省值 3 提案；scrollTop 钳制策略）+ 长文分片粒度（行切分 maxLines 提案 vs 块切分）+ ItemList 窗口化接入形态 | C100 设计轮 |
| 2 | C99 TabState 形状（openIds/activeId/layout 提案）+ closeTab 激活回退策略（前位优先提案 vs 后位/首位）+ TabLayout 枚举值域（single/horizontal/vertical 提案）+ 分屏布局 prefs 字段名（splitLayout 提案）与 PREFS_VERSION bump 裁定（零 bump「字段只增」先例 vs bump 受控更新） | C99 设计轮/架构域 |
| 3 | C99 同笔记双开窗格模型（TabPanes Record 提案）+ CONFLICT UI 捕获交互口径（复用 mtime 乐观锁 ConflictError 中文透传） | C99 设计轮 |
| 4 | C101 周界口径（周一锚定 ISO 提案 vs 周日起始）+ 回顾计数/待办完成数据源映射（history 快照源/random-review/todo-extract 完成态口径——聚合函数签名）+ 空态行动引导文案 | C101 设计轮 |
| 5 | C105 SM-2 调度表锁定（三档线名 1/2/3 vs again/hard/good；EF 自适应留否——本提案 EF 恒定 2.5 + 间隔推进表 1→3→8→20；模糊档 ×1.2 系数）+ 卡片标记语法（::srs:: 行锚定提案 vs 围栏体）+ cardId 组合约定（noteId#line 提案）+ srs.json cards 容量上限 | C105 设计轮/架构域 |
| 6 | C105 SrsService 方法面（load/getCards/getCard/gradeCard/getDueCards 提案）+ today 入参注入 vs 系统时钟 + 串行化 enqueue 语义 | C105 设计轮 |
| 7 | C106 信封格式（kb-cipher-v1 JSON {format,iv,tag,data} 提案——Phase 2 设计锁定，OQ7 复核）+ 密钥派生面（passphrase→key 否；本批零派生断言）+ CipherError code 值域（AUTH_FAILED/CORRUPT_FORMAT/INVALID_KEY/UNKNOWN 提案）+ 篡改 vs 异 key 同码披露文案口径（密码学不可区分——披露层合并） | C106 设计轮/架构域 |
| 8 | C106 加密笔记密文载体（整文件 JSON 信封 vs 前缀二进制）+ 思源排除实现位（planner 过滤 vs manager 过滤 vs note 列表源）+ 锁定披露文案措辞 | C106 设计轮 |
| 9 | 批 4 命令面板动作面（41 顶格——C101 周度视图/C105 复习视图/C99 标签操作若新增动作 ≤3/批限额；零新频道裁定在案）+ MCP list_due_cards 入参 schema（limit 缺省？date 入参？——srs:due 无入参提案） | 编排者派发前评审面/C105 设计轮 |
| 10 | 模块落位裁定面（virtual-window/tab-model/weekly-review 系 renderer/lib 提案；srs/note-cipher 系 shared 提案——spec §5 L122 锁定 srs；srs-service 系 core 提案；D-1 改址预授权承用） | 架构域施工前 |

### 7.3 议题搭载面登记（批 3 报告 §7.5/§8.1 承接——处置建议归编排者）

| 议题 | 本批处置 |
|---|---|
| 批 2 遗留 advisory 三项（L110 死断言修正/五文件四闸头注逐字扩展/CSS 扫描域治理——批 3 §7.5 零承接「归批 4+ 或编排者台账」） | OPEN——本批零承接如实登记：三项均受保护面测试编辑（须编排者授权通道）；本批八新文件头注四闸逐字口径已登记（§6-2），五文件扩展仍归受控点候选（§5.2 治理搭载线）；搭载裁定归编排者，受控更新归迭代任务书 |
| C94/C105 MCP 双端同源回环 e2e 缺口（spec §12 步 4 真实客户端） | OPEN——承接登记：本批 C105 list_due_cards 同族回环缺口归 rig/e2e（§7.1）；本批测试面 = 纯函数队列选择 + 注册/消费源码守护；handler 直调级与真实 stdio 回环缺口诚实登记（批 3 在册面承用） |
| P1-1 修复轮测试面预留（C96 自定义指令自关断言） | OPEN——归属登记+设计裁定：本批八文件零 C96 断言面（C96 = 批 3 已交付特性，ai-selection.test 12 例受保护在册）；修复落位归批 4 施工面，自定义指令自关断言由修复轮 QA 承接（本批不预写——避免与修复轮断言重复建设/冲突）；披露在案 |
| HeadingInfo lineIndex 迁移 + 双源漂移（BUILTIN_DESCRIPTIONS/customSummary/normalizeHeadingText——批 3 §7.3 在册） | OPEN——批 4 零触面登记（headings/query-block 受保护；C100 长文分片纯函数面零解析断言——§5.2 第 ⑩ 族预检；迁移轮受控更新归编排者授权） |

## 8. 契约口径与决策记录

- **D-1（API 契约来源与落位改址纪律）**：契约源 = spec §9 批 4 EARS（L202-206 任务书指令）+ 编排者批 3 基线勘正承用（频道三数 89 基线/+4 增量/93 终态；MCP 17→18）+ spec §5 契约清单（srs 双频道/note 双频道/list_due_cards/shared/srs.ts 锁定）+ OPEN-DECISIONS L12-13（OQ5/OQ6 代理裁定面）。模块落位/API 签名为 QA 提案面（§3 落位说明 + §7.2 十项待定）——设计锁定/架构裁定冲突时断言机械改址改名、语义零改动（批 1 D-1 全量重写先例 + 批 2 C86 改址预授权 + 批 3 D-1 同族）。SM-2 调度表/卡片标记语法/信封格式系提案（算法口径以断言反推为准——批 2 任务书指令承用；设计轮锁定后冲突面以受控更新协调，禁静默弱化断言）。
- **D-2（预期红机制与 typecheck 口径）**：TS2307×6（未建模块）+ TS2353×6/TS2339×8（viewState.splitLayout 字段缺口披露——自然访问不 cast 消除）+ TS7006×6（错误类型传播派生——batch1/2 先例族）= 26 条预期红噪声（§2.2 逐族预登记）；偏离如实上报（非纯 TS2307——代码形态差异非纪律偏离，§2.2 末）；撰写期自纠三件清零（§6-1 登记）；转绿判定 = Phase 3 对应迭代建件自然清除 + 对应用例转绿（D-6 口径承用——iter-5「typecheck 8−7 自然清除」纪律族）。
- **D-3（频道计数基线勘正承用）**：批 3 终态 89 键（编排者 2026-12-24 勘正三数在册；本文作者 node 正则复验末键 ClipSave 亲验 89）；批 4 全增量 +4（srs:due/srs:grade/note:encrypt/note:decrypt——spec §5 L105-106；C100/C101 零新频道 L108 裁定在案）→ 93 终态；三数（89/+4/93）于本节 + §5.2 + #8 it3 三处在册。MCP 工具数 17（tools-read 12 + tools-write 5 node 实数）+ list_due_cards = 18 终态（spec §5 L120）。
- **D-4（碰撞面预读纪律承用——批 3 受控十二枚教训）**：§5.2 十族逐族预读结论登记（零碰撞自证三族 ③④⑥⑦/候选碰撞预登记四族 ①②⑤⑧⑨/低危预检一族 ⑩）——逐族 node 实读现值（mcp-tools L93-94/mcp-batch3-tools L205 双 17 钉、batch1 推送 8 钉、prefs toEqual 形状钉 L63/81/106/121+探针 4、commands 41、overlayOpen 20、settings 32、item-list 挂载计数）；零测试体编辑（canary 正则假阳性排查在案——siyuan「加密」裸词排除）。
- **D-5（绿守护休眠侧）**：本批零休眠侧（#8 三绿守护 it10/it11/it12 均收集侧当前即绿激活——import 面全既有；批 2/批 3 收集失败侧文件内绿守护休眠情形本批零出现）。
- **D-6（收集失败侧口径）**：六文件 66 例套件级红（vitest「Failed to load url」解析失败——模块未建，逐文件 message 亲验）；三侧台账登记（3 绿 + 15 红 + 66 收集失败）；收集失败套件不计入 numTotalTests（批 2 1984/批 3 2052 口径同构——2134 = 2116 + 18 收集侧）。
- **D-7（分文件跑口径 + scratch 仓外）**：全量单次通过（新基线实跑——vitest-b4p2.json 落 gate 目录 Temp\expert-team20-gate\ 批 2/批 3 先例位置同构；起点基线 vitest-b4p2-baseline.json）+ typecheck tsc-b4p2.txt + 起点 tsc-b4p2-baseline.txt；夹具算术验算 scratch（b4p2-desksim.js 57 枚）+ 文件统计（b4p2-filestats.js）+ P0 扫描（b4p2-p0scan.js）落 os tmpdir 仓外不入仓；B3 桌面验算 FAIL 当场拦截修正披露（§6-1①——工具面非产品面如实登记不掩盖）。

## 9. RoleVerdict 证据锚点（见交付消息）

测试产物：§3 清单 8 文件 / 84 例 / 170 expect / 1263 行（行数与 SHA256 见交付消息——node fs utf8 实读）；台账：§1 基线实测（116/2116/0+tc0）/ §2 红相位全景（124/2134/2119/15/6 收集失败 + typecheck 26 四族逐条 + 偏离如实上报）/ §4 EARS 映射（五特性逐条 + 批次级七行 + 议题搭载四行）/ §5 转绿责任表五迭代 + 碰撞表十族预登记 + 台账闭合表；自检：§6（五项 + 批 2/批 3 纪律继承清单七项执行记录 + mtime 零触碰自证）；缺口：§7（rig 面五行 + 设计待定十项 + 议题搭载四项含 P1-1 归属）；决策：§8（D-1..D-7）。RoleVerdict = PASS（红相位落仓零偏离自证成立：基线 2116 全绿复核 + 新增 84 例三侧闭合 + 碰撞面十族预读零测试体编辑 + P0 零命中 + 反作弊五禁全守；typecheck 26 条偏离如实上报四族根因在案）。停线零（无行级阻断证据）。

---

## 10. 受控更新对齐节（第二十一枚受控面——架构师线 + 设计师线 D1-D8 终裁消费；现态权威面）

### 10.1 裁定权威面与消费口径

- **架构师线**：`deliverables\expert-team-20\batch4\system-design.md`（692 行，SHA 86EFE221…——§1.2 virtual-list/computeWindow、§1.3 viewer-chunk 块级分片、§2.2-2.4 tab-state 纯核/split 键/PREFS bump、§3 weekly-stats、§4.2-4.4 srs 围栏/SM-2/SrsCardState、§5.2-5.3 note-crypto 哨兵信封）。只读参照（编排者已落册，零触）。
- **设计师线终裁 D1-D8**：八项编排者裁定全设计侧优（DECISION-LOG 批 4 Phase 2 条目在册）。本 QA 轮消费口径 = 头注自证「设计锁定文本与本案冲突时断言机械改址/改名，语义零改动」+「受控更新协调，禁静默弱化」；A-I 对齐清单 = 八项裁定的测试面落实。
- **桌面推演重实算**：b4p2r-desksim.js 52 枚全过（computeWindow padTop/padBottom spacer 撑开、块级 chunk 重组恒等、SM-2 线名档 EF 自适应 1→6→17→49、```srs 围栏两段式、哨兵信封 45 字节/base64 60 字符、scrypt 派生、split clamp [0.2,0.8]、v3→v4 迁移读齐）——期望值全锁定表实算后落夹具（仓外 scratch，D-7）。
- **纪律红线**：既有 116 测试文件零触（八文件 = 唯一受控面）；零 git；DECISION-LOG/spec/ADR/设计文档零触；真实库零触（E:\tool\zsk 零触达）；UTF8/devshim 工具链；零 skip 零 any。

### 10.2 A-I 对齐登记（八文件受控面逐项）

| 项 | 对齐内容 | 落实文件 | 语义零改动自证 |
|---|---|---|---|
| A 模块改址 | 四文件改址对齐架构师锁定模块名 + note-crypto 移址 core | virtual-window→virtual-list ／ tab-model→tab-state ／ weekly-review→weekly-stats ／ note-cipher(shared→core)→note-crypto | 机械改址；函数名/断言语义零改动（weekly-stats 函数名 computeWeekRange/countWeeklyActivity 设计未锁 = 保留 D-1 登记）；guards it7/it8/it10 canary 串同步改址 |
| B 函数/签名 | computeWindow(input)→VirtualWindow{start,end,padTop,padBottom}；encryptNote(plain,pass)→{fileContent,salt}（scrypt 派生）；isCipherEnvelope→isEncryptedFile（哨兵首行正则 ^%%kb-enc:v1%%$） | virtual-list ／ note-crypto | offsetY 形机械对齐 padTop/padBottom（spacer 撑开面）；Buffer32 直注入键边界例→派生容错/非参防御；数值例按锁定形重实算 |
| C 算法表 | SrsGrade 数字档 1/2/3→线名 'again'/'hard'/'good'；EF 恒定 2.5→EF 自适应；间隔 1→3→8→20→rep1=1/rep2=6/else round(prev×EF)（1→6→17→49）；parseSrsCards ::srs:: 行锚定→```srs 围栏两段式；SrsCardState 字段形 §4.4 | srs ／ srs-service | 数字档 no-op 例退役（TS 值域编译期 + 频道 VALIDATION 承载）；EF 浮点漂移 toBeCloseTo 容差、interval round() 精确；键盘 1/2/3 键位映射 = 施工轮预检义务登记（测试面线名权威） |
| D 信封格式 | JSON{format,iv,tag,data}→哨兵行 %%kb-enc:v1%% + 行2 base64(salt16·iv12·tag16·ct)；信封形状钉三例重写；IV 随机→salt+iv 双随机；篡改例→authTag 面 | note-crypto | 往返四样本/CJK/空串/50KB 保留（签名对齐 passphrase 后语义不变）；明文零泄漏保留；四错误码→三分类（wrong-passphrase/corrupt/unsupported-version） |
| E chunk 粒度 | 行级 maxLines 七例→块级分片面重写（splitBodyForEmbed C86 先例；块数参 VIEWER_FIRST_CHUNK_BLOCKS 族命名） | virtual-list（chunk 面 import ../viewer-chunk） | 零损失/重组恒等/恰界/空文本/空行/CRLF/尾随换行语义块级化保留（块界 = fence/table 原子性 + 重组恒等于原块序列——断言零弱化） |
| F prefs 键 | splitLayout（horizontal/single/vertical）→viewState.split{enabled,ratio}（C46 normalize 宽容保留：非法回落 enabled=false/ratio=0.5、clamp [0.2,0.8]） | prefs-split-layout ／ tab-state | 键形机械对齐；normalize 宽容语义逐字保留（非法值字段级回落非 ValidationError 中断） |
| G PREFS bump | v3 形状例→v3→v4 迁移四件套分支语义（version===3 迁移分支读齐补默认 split）；PREFS_VERSION 3→4（架构师 §2.4 三理由确认） | prefs-split-layout ／ batch4-contract-guards it11 | 迁移四件套（先于版本等值判定 + 键缺失补默认 + version 回写 best-effort + 降级面诚实登记）；it11 钉碰撞模板体例（最小 diff + 旧值零残留 + 计数零漂移：it12/expect26 零漂移自证） |
| H C99 语义 | tab-state 纯核面（openTab/closeTab/activateTab 幂等唯一集 = D3 裁定自证）；setTabLayout→setSplit 键形；findDualPaneNote=paneBNoteId 窗格级双开；shouldLoadContent 非激活降载 | tab-state ／ prefs-split-layout | 周界/count 两线已对齐零改动（任务书清单）；openTab 幂等语义逐字零动 |
| I chunk 独立落位 | viewer-chunk.ts 独立模块（编排者预裁决 I——chunk 模块独立落位） | virtual-list（chunk 面 import ../viewer-chunk） | 行级→块级重写落独立模块；virtual-list.test 双 import（../virtual-list + ../viewer-chunk）——TS2307 +1 来源 |

### 10.3 advisory 承接状态（提案面处置登记）

| 提案（Phase 1 QA 提案面） | 处置 | 依据 |
|---|---|---|
| :::card 卡片标记语法 | **advisory 不采纳**——```srs 围栏句法权威 | D10 收敛面锁定（§4.2 围栏载体两段式）；parseSrsCards 围栏解析面承载 |
| 数字档评分 1/2/3 | **线名档对齐** 'again'/'hard'/'good' | srs:grade 频道契约（§4.6 in {grade:again/hard/good}）；TS 值域编译期强制 + 频道 VALIDATION 承载值域防御；数字档 no-op 例退役 |
| 行级 chunk（maxLines 提案） | **块级分片面重写** | splitBodyForEmbed C86 先例（块界 = fence/table 原子性 + 重组恒等）；编排者预裁决 I（viewer-chunk 独立落位） |
| 信封 JSON{format,iv,tag,data} | **哨兵行重写** %%kb-enc:v1%% + base64(salt·iv·tag·ct) | 架构师 §5.3 锁定（isEncryptedFile 首行正则判别 + 单行 base64 载荷） |
| 密钥边界例（Buffer32 直注入） | **派生重写** scryptSync(passphrase, salt=randomBytes(16), 32) | 架构师 §5.3 锁定（encryptNote→{fileContent,salt}）；派生容错/非参防御面对齐 |
| EF 恒定 2.5 + 间隔 1→3→8→20 | **EF 自适应 + 间隔 1→6→17→49** | 架构师 §4.3 锁定（again=q1 lapse／hard=q3 EF−0.14 floor1.3／good=q5 EF+0.1 cap3.0；rep1=1/rep2=6/else round(prev×EF)）——经典 SM-2 直读 |
| SrsCardState cardId/intervalDays/dueAt 形 | **字段形 §4.4 对齐** noteId/ordinal/repetitions/easeFactor/interval/nextDue/lastGrade/lastReviewed/lapses | 架构师 §4.4 锁定；intervalDays/dueAt→interval/nextDue 机械改名 + 形状差登记（lapses/lastReviewed/ordinal 新字段形） |

### 10.4 前后 sha16 对照表（八文件——node fs utf8 实读；gate b4p2r-verify.js）

| # | 前址（Phase 1 初版） | 前 lines/it/expect/sha16 | 后址（受控更新现态） | 后 lines/it/expect/sha16 | 变化摘要 |
|---|---|---|---|---|---|
| 1 | renderer/lib/virtual-window.test.ts | 136/16/20/838901c832a859ab | renderer/lib/virtual-list.test.ts | 155/16/21/838e8bffd94fb29f | A 改址+chunk 独立（I）；it 零漂移；expect +1（padTop/padBottom spacer + 块级分片面） |
| 2 | renderer/lib/tab-model.test.ts | 143/8/28/683b0ae81c87b3bd | renderer/lib/tab-state.test.ts | 153/7/27/46f790f7ecd44066 | A 改址+H 键形（setSplit/paneBNoteId）；it −1（例并）；TS6133 自纠（TabModel 回调注解×7→TS7006×7 消） |
| 3 | core/prefs-split-layout.test.ts | 169/6/16/95119834bcaf69de | core/prefs-split-layout.test.ts | 176/6/17/45ee6b3691356de5 | F split 键形+G 迁移四件套；it 零漂移；expect +1（迁移断言） |
| 4 | renderer/lib/weekly-review.test.ts | 124/9/11/a7e56dbbfce194c5 | renderer/lib/weekly-stats.test.ts | 120/9/11/efbf6c52541592a9 | A 改址；周界语义零触面逐字零动；it/expect 零漂移；lines −4（头注精简） |
| 5 | shared/srs.test.ts | 173/14/25/0c7788edbc786966 | shared/srs.test.ts | 204/15/37/dd1a9e48e0d7e820 | C 线名档+EF 自适应+围栏；it +1（GRADE_DOMAIN 值域自证）；expect +12（EF 逐档 toBeCloseTo+interval/nextDue 详断言） |
| 6 | core/srs-service.test.ts | 180/9/16/f88a4cce9009083d | core/srs-service.test.ts | 190/9/17/fcb4bde6268d029d | C 字段形 §4.4+方法名 grade/getDue；it 零漂移；expect +1（字段形断言） |
| 7 | shared/note-cipher.test.ts | 163/10/28/bbd614b859f61223 | core/note-crypto.test.ts | 153/10/21/36bb1b2bc5bdfe24 | A 改址+移址 core+B/D 哨兵信封+三分类；it 零漂移；expect −7（JSON 信封格式字段形状断言+缺键形状例退役——结构缩减零弱化） |
| 8 | shared/batch4-contract-guards.test.ts | 175/12/26/8a474e09d05d1111 | shared/batch4-contract-guards.test.ts | 189/12/26/4155bf4f537aa588 | A canary 改址（it7/8/10）+G PREFS 3→4（it11）；it/expect 零漂移；lines +14（对齐要点头注） |
| 合计 | 8 文件 | 1263/84/170 | 8 文件 | 1340/84/177 | it 净零漂移（tab-state −1 ／ srs +1）；expect +7（结构：srs +12 详断言／note-crypto −7 信封格式退役／余 +1×3）；lines +77（头注对齐节） |

### 10.5 新台账（重落仓重跑——当轮实跑，gate 目录 Temp\expert-team20-gate\）

| 项 | 值（vitest-b4p2r.json ／ tsc-b4p2r.txt） | 口径 |
|---|---|---|
| 测试文件 | 124 = 116 基线全绿 + 8 受控面（2 收集侧 + 6 收集失败） | testResults 计数 |
| 用例总数 | 2134 已收集 = 2118 通过（2116 基线 + 2 绿守护）+ 16 失败（红相位预期） | numTotalTests/numPassedTests/numFailedTests |
| pending/todo | 0 ／ 0（零 skip 零 todo 纪律守） | numPendingTests/numTodoTests |
| 收集失败套件 | 6（virtual-list/tab-state/weekly-stats/srs/srs-service/note-crypto——模块未建，66 预定用例未及收集） | status=failed ∧ assertionResults=0 |
| 新增文件用例 | 84 = 18 收集侧（2 绿 + 16 红）+ 66 收集失败侧 | it 计数 |
| 红形态变化 | Phase 1 绿3/红15 → Phase 2 绿2/红16（it11 PREFS_VERSION 3→4 bump 目标绿→红——constants.ts 现值 3，Phase 3 C99 bump 转绿）；收集侧 18 不变、总 2134 不变 | 对齐后红形态如实披露（零修饰） |
| typecheck | 29 = TS2307×7 + TS2353×7 + TS2339×9 + TS7006×6（TS6133 零——tab-state TabModel 自纠） | tsc --noEmit 全 src |
| tsc 分布对比 | Phase 1 26（TS2307×6+TS2353×6+TS2339×8+TS7006×6）→ Phase 2 29：TS2307 +1（viewer-chunk 独立模块）、TS2353 +1（prefs 串行化行双 split 对象）、TS2339 +1（prefs split 访问）、TS7006 0（tab-state 回调注解×7 消解，srs/srs-service 保留 6） | 逐族根因 = 未建面/未建字段/错误类型传播预期红噪声（Phase 3 建件自然清除） |
| 基线守恒自验 | 2116 + 18 = 2134（成立）；2118 过 + 16 败 = 2134（成立）；pass+fail==total（成立）；124 = 116 + 8（成立） | node 解析亲验 |

### 10.6 零触面自证（逐字零动清单——任务书零触面清单承用）

频道线名四枚（srs:due/srs:grade/note:encrypt/note:decrypt）逐字零动 ｜ 频道总数三数 89→93 钉逐字零动 ｜ MCP 18 钉（list_due_cards 注册 + tools-read 消费 shared/srs 双端同源）逐字零动 ｜ SRS_VERSION=1 钉逐字零动 ｜ 载荷类型三名（NoteEncryptPayload/NoteDecryptPayload/SrsGradePayload）逐字零动 ｜ 周界语义（computeWeekRange 五例 + countWeeklyActivity 四例）逐字零动（仅 A 改址）｜ openTab 幂等唯一集语义逐字零动（D3 裁定自证面）｜ C100 窗口有界性数值例（形状转换非语义弱化——padTop/padBottom spacer 撑开面）｜ 零 skip 零 any 纪律（filestats 八文件 skip/only=none ∧ any=none）｜ 既有 116 测试文件零触（mtime 自证 + 本 QA 轮八文件 = 唯一受控面）｜ INDEX_FILE_VERSION=1 + 命名规范自证 + FRONTMATTER_KEYS 九键序逐字零动。

### 10.7 停线事项

零（无行级阻断证据——架构师锁定文本与本案复核零冲突；A-I 对齐全数机械改址/改名/形状转换，语义零改动；advisory 承接全数登记；D1-D8 终裁消费无抵触）。
