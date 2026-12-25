# QA 质量报告 — LocalKnowledgeBase 易用性专项 v0.21.0（expert-team-21 Phase 4 QA 质量轮）

> 角色：QA「严过关」（测试工程师，MVP 开发专家团）｜ 日期：2026-12-25
> 仓库：`E:\workspace\商城\knowledge-base`（基线 v0.20.0，version 未触——bump 0.21.0 归 ops 轮）
> 性质：**Phase 4 QA 质量轮 = 只读 + 跑测试**——源码/测试零改动；发现问题 → 报告打回清单（本轮实际 P0 缺陷 = 0）
> 权威依据：spec.md §9 EARS / test-plan.md §2/§4/§5/§9 / test-ledger.md 五迭代全链 / 五份 ITERATION-NOTES.md / DECISION-LOG + OPEN-DECISIONS / qa.md + 五份 01-standards 知识库
> 口径铁律：**一切计数以当轮独立实跑为准**（不信自报——vitest JSON reporter + tsc 独立重跑 + 机械扫描脚本全落 Temp 仓外面）
> Cognee 避坑检索：开工前 recall + CHUNKS_LEXICAL 双查（命中：siyuan-sync-engine 并行偶发失败处理口径 / 真实库红线 mtime 自证体例 / P0 六模式扫描加严紫粉变体 #8B5CF6/#D946EF/#F472B6 / it.each 表驱动计数口径 / 三分类甄别命中法）

---

## 0. 总览（质量报告模板口径）

| 指标 | 值 | 目标 | 判定 |
|------|-----|------|------|
| 冒烟测试（全量套件 node 环境） | 通过（2300/2300） | 通过 | ✅ |
| 功能测试通过率（EARS AC 对账） | 100%（AC-G1~G5 + AC-01~11 全映射有证） | 100% | ✅ |
| P0 缺陷 | **0 个** | 0 | ✅ 归零 |
| P1 缺陷 | 0 个新增（1 项登记面转 rig 裁决：C121 回滚候选） | ≤ 总数×20% | ✅ |
| P2 登记面 | 6 项（迭代笔记在册面复核确认，非本轮新增） | 记录进 Backlog | ✅ |
| 代码覆盖率 | 不适用（仓无 coverage 基建——test-plan §1.1 环境核实；以 2300 例 + 守护钉族承载） | — | 诚实披露 |
| **回归率** | **0**（台账全链 2200→2224→2235→2273→2286→2300 零绿转红；43 守护族逐族零漂移） | 0 | ✅ |
| **解决率** | 五迭代 12+1 特性全交付（死端三处消除 + 五件组件 UI 补全 + 感知性能接线 + 引导轻面） | 100% | ✅ |
| **测试完整性反作弊门** | **通过**（五禁全过，详见 §1） | 通过 | ✅ |
| **返工次数** | 0 轮（五迭代全序一次通过零返工——台账在册） | ≤ 3 | ✅ |
| typecheck | exit 0 零诊断（独立重跑） | 0 错 | ✅ |

**上线建议**：**通过（QA 质量轮口径）**——P0 归零 + 反作弊门通过 + 全量复证与批末基线精确一致。生产就绪总档 Bronze（可观测/发布安全短板拉低——范围纪律产物非施工欠账，详见 §6）；单人自用装机口径下 Bronze+差距披露可放行（放行判读归编排者/用户；商业生产交付口径此二维为阻断项——scorecard §4 纪律）。rig 双轨验收轮与 ops 打包轮为本报告后续门禁（DECISION-LOG Phase 4 波次在册）。

---

## 1. 测试完整性反作弊门（五类机械核验——test-integrity-anti-gaming.md 权威）

**执行方式**：独立机械扫描脚本（`Temp/qa-et21/qa-gate-scan.js` + `qa-it-audit.js`，仓外零污染）+ 快照镜像 cmp + 源码锚点实读。**仓库非 git（环境声明在册）——以「文件清单 + 计数台账 + mtime 自证 + 镜像 cmp」替代 git diff**（test-plan §4 口径承用）。

| # | 检测项 | 结果 | 详情（当轮实测） |
|--------|------|------|------|
| 1 | 测试文件/用例被删 | ✅ | 测试文件 **134 = 基线 124 + 新建 10**（note-key-dialog/kbd-hints/batch5-contract-guards/kb-wrap/weekly-summary/review-session/srs-due-hint/view-state/viewer-chunk-schedule/list-window——与 test-plan §8 预估清单逐一吻合，零缺失）；it( 行首正则总计数 2279 + **url-sanitize.test.ts it.each 表驱动展开 21**（sharedCases 夹具实读 21 条 :67-92，9 常规 + 21 = 30 官方计数精确闭合）= **2300 = vitest 官方 numTotalTests**——零删减；逐文件正则计数 vs JSON 官方计数全量对比仅此一文件差异且形态合法 |
| 2 | 保留测试断言数下降 / 删 import 族 | ✅ | expect( 行首总计数 **6430**（参照基线只增不减）；测试文件 import 行总数 **665**、零 import 测试文件 **0**；tsc 0 错证明全部 import 目标有效；**受保护测试件镜像 cmp 独立复证**：iter-5 pre 镜像 vs 现状——item-list-lock-badge.test.ts / bulk-pdf-plan.test.ts / virtual-list.test.ts 三件 **IDENTICAL**；iter-4 镜像四件 DIFF 恰 = iter-4 计划触碰面（tab-state.ts/view-state.ts/bulk-pdf-plan/kbd-hints——笔记「恰 10 文件有差」声明一致） |
| 3 | 新增 skip/xfail/.only/focus | ✅ | `it.skip\|describe.skip\|test.skip\|it.only\|describe.only\|test.only\|.todo\|xfail\|xit\|xdescribe\|fdescribe\|fit\|TODO()` 全 134 测试文件 **0 命中**；vitest 官方 **numPendingTests=0 / numTodoTests=0**；红相位以「台账登记 + 源码先行」承载（五迭代笔记施工序压缩分歧⑧同谱登记在册——零 skip 静音） |
| 4 | 断言硬编码实现输出 / 裸 any / tsconfig 弱化 | ✅ | **语义抽查**（qa.md 第 4 类）：守护钉期望值全部溯源契约文档而非实现返回值——bulk-pdf-plan :57 toHaveLength(45)（33→45 全谱系受控链头注逐环登记 + D6 独立裁定 verbatim「不得援引批 4 先例自动放行」）/ item-list-lock-badge 接入点数=3（:21-22/:26/:35/:41 四面）/ shortcuts :1145 overlayOpen toBe(21)（17→21 受控链在册）/ batch4 五枚常量钉（IPC 93/MCP 18/SRS_VERSION=1/PREFS_VERSION=4/INDEX_FILE_VERSION=1 + FRONTMATTER_KEYS 九键序）/ kbd-hints 例7 45 顶格钉双钉联动——期望值与 Spec/契约文档逐字对应；**裸 any 扫描**：测试面 `: any\|as any\|<any>` **0 命中**，非测试 src 面 **0 命中**（全仓 335 文件）；**@ts-ignore/@ts-expect-error/@ts-nocheck 0 命中**；**配置文件零触碰**：package.json mtime 2026-12-24（version=0.20.0 + runtimeDeps=9 完形）/ tsconfig×3 mtime 2026-12-10 / vitest.config.ts mtime 2026-12-23 / electron.vite.config.ts mtime 2026-12-10——全部早于本批施工窗（12-25），scripts.test/coverage 阈值零变更 |
| 5 | 框架配置篡改 | ✅ | 上行配置文件 mtime + 内容指纹双证；vitest.config.ts exclude 面（deliverables/out/dist-mcp）零变更；测试运行环境零 jsdom 引入（devDependencies 零新增） |

**受控更新例外审（test-integrity §3 完整性差异）**：全批受控增量**仅一处** = iter-4 view.split palette 44→45 三点套（①commands.ts 动作 +24/-1 ②bulk-pdf-plan :53-57 计数钉三行原位替换（测试体零删改）③kbd-hints 例7 顶格钉联动——D6 编排者独立裁定 RESOLVED 落册 OPEN-DECISIONS + system-design §4.6 四理由承接）；iter-5 :27 字面量钉以 **literal-stable 接线方式消解**（锚点字面量零改动，三点套①零执行登记）。两处均：断言判别力零弱化自证（精确计数钉非区间）+ 头注登记链完整 + 行为例只增（item-list-search +2）。**无未登记弱化、无豁免通道滥用**。

**留出（held-out）面诚实披露**：rig 走查对新造夹具执行（非开发期可见夹具）为替代口径——rig 为脚本化走查非全自动断言，留出强度弱于自动化 held-out 集（test-plan §4 已披露；计入 §6 评分卡「测试+回归」维度证据限制面）。

**判定：反作弊门通过——五禁零命中，绿灯可信。**

---

## 2. 全量实跑复证（独立重跑——不信自报）

**执行**：`PATH="/e/tool/node-v26/node-v26.15.1-win-x64:$PATH" npx vitest run --reporter=json --outputFile=...`（JSON 落 `Temp/qa-et21/vitest-full.json` 1,047,597B）+ `npx tsc --noEmit`（输出零字节）。node 直跑防 npm notice 污染（Spec §11 坑七纪律承用）。

| 项 | QA 轮独立实跑值 | 批末台账声称值 | 一致性 |
|---|---|---|---|
| success | **true** | — | — |
| 测试文件（testResults.length） | **134** | 134 | ✅ 精确一致 |
| 收集（numTotalTests） | **2300** | 2300 | ✅ |
| 通过（numPassedTests） | **2300** | 2300 | ✅ |
| 失败（numFailedTests） | **0** | 0 | ✅ |
| pending / todo | **0 / 0** | 0 | ✅ |
| 非绿文件 / 零测试文件 | **0 / 0** | — | ✅ |
| typecheck | **exit 0，输出 0 字节** | exit 0 | ✅ |

**与五迭代台账全链对账**：baseline 124/2200 → iter-1 128/2224 → iter-2 129/2235 → iter-3 131/2273 → iter-4 132/2286 → iter-5 **134/2300**——QA 轮独立重跑终值与批末台账**零偏离**。净增 +10 文件 / +100 例，零败零回归全程（test-ledger.md 六行逐行核对一致）。

---

## 3. 守护钉核对（任务书清单逐项 + 43 族全量）

**方法**：vitest JSON 逐族 assertionResults 计数 vs 期望值脚本对比（`qa-gate-scan.js`）+ 源码锚点实读。

### 3.1 任务书清单逐项

| 守护钉 | 任务书口径 | QA 实跑核定 | 判定 |
|---|---|---|---|
| siyuan 族 | 192 | **192**（client 23 + convert 43 + engine 48 + planner 67 + store 11） | ✅ 零漂移 |
| note-service | 30 | **30** | ✅ |
| ipc-contract | 59 | **59** | ✅ |
| item-list-lock-badge「接入点数=3」 | 钉完好 | 4 例全绿 + 源码实读：:21-22 toHaveLength(3) / :26 形态×3 / :35 isNoteLocked×3 / :41 搜索分支复证×3——四面钉完好；badge-enc 独立类名 disjoint 零触碰（batch5 it4 双断言承载） | ✅ |
| bulk-pdf-plan :57 | toHaveLength(45)（iter-4 D6 受控后值） | **:57 expect(ids).toHaveLength(45)** 实读在位 + 33→45 全谱系受控链头注逐环登记 + D6 独立裁定 verbatim；kbd-hints 例7 45 顶格钉双钉联动同轮在册 | ✅ |
| tab-state | 7 | **7**（纯核六函数——iter-4 壳增补 +129 零触纯核，测试件 mtime 不在 12-25 触碰面） | ✅ |
| shortcuts | 131 | **131** + overlayOpen 21 项钉 :1128-1145 实读完好（:1145 toBe(21)） | ✅ |
| srs 族 | srs.test 15 + srs-service 17 | **15 + 17**（srs-service 9 受保护 + 8 只增 = F-1 注册链；既有 9 例零编辑——iter-3 笔记 +142/-0 在册） | ✅ |
| weekly 族 | （weekly-stats 9 + weekly-summary 7） | **9 + 7 = 16** | ✅ |
| prefs 族 | 82 | **82**（prefs-service 65 + prefs-view-state 11 + prefs-split-layout 6；view-state 8→11 = iter-2 F-2 行为例只增 +3） | ✅ |

### 3.2 43 族全量核对（超出任务书清单的加严面）

batch1/3/4-contract-guards（10/9/12）/ tokens 13 / icon-governance 20 / virtual-list 16 / note-key-dialog 9 / kbd-hints 7 / kb-wrap 8 / review-session 16 / srs-due-hint 6 / view-state 10 / viewer-chunk-schedule 6 / list-window 6 / item-list-search 6（4 旧 + 2 受控新）/ note-crypto 10 / draft-guard 8 / history-service 24 / bulk-service 31 / mcp-tools 56 / mcp-batch3-tools 21 / video-task 26 / delete-confirm 29 / viewer-find 29 / batch5-contract-guards 12（终态）——**全部与期望值精确一致，43 族偏离数 = 0**；逐族实跑总和 = 2300 闭合。

### 3.3 契约面终态核对（spec §5 契约清单）

IPC 93（batch4 :107-109 钉实读）/ palette 45 顶格（D6 受控后唯一增量）/ overlayOpen 21 / SRS_VERSION=1 / PREFS_VERSION=4 / INDEX_FILE_VERSION=1 / FRONTMATTER_KEYS 九键序 / 依赖零新增（runtime 9）/ icon-paths 30 名 / version 0.20.0（未触——归 ops）——**与 iter-5 笔记「契约面终态表」逐项一致，零漂移**。

**本批触碰面全集核验**：src 中 mtime ≥ 2026-12-25（本批施工窗）文件 = **42 件**，与五迭代笔记登记触碰面并集（iter-1 15 + iter-2 9 + iter-3 16 + iter-4 12 + iter-5 9 去重）**精确吻合**——守护面（siyuan/note-service/ipc-contract/shortcuts/tab-state.test/srs.test/virtual-list.test 等）零触机械自证；无越界触碰。

---

## 4. 冒烟→功能→回归三级验收 + EARS AC 对账表

### 4.1 三级验收

| 级 | 内容 | 结果 |
|---|---|---|
| 冒烟 | 全量套件 node 环境一次通过（2300 例零失败零返工）+ typecheck 0 错 + 构建链零依赖新增 | ✅ 通过 |
| 功能 | EARS AC-G1~G5 + AC-01~11 逐条对账（§4.2 表）——测试面承载全映射，用例名与 test-plan 契约逐一吻合（11 新建/受控文件用例名清单从 vitest JSON 提取核对） | ✅ 通过 |
| 回归 | 台账全链零绿转红 + 43 族逐族零漂移 + 受保护测试件 cmp IDENTICAL + 基线 2200 例全数保持 | ✅ 回归率 0 |

**诚实边界**：组件 UI 渲染面（JSX）自动化在本仓不可达（零 jsdom 基建——test-plan §1.1 结论 1 环境事实）；渲染正确性最终承载 = rig 截图走查（E 档，rig 双轨验收轮义务——iter-5 笔记「rig 走查义务四条」已移交：C120 实滚+rAF 手感+行高校准 / C121 浏览器面首屏对比+回滚裁决 / AC-09 复测 / AC-10/11 读数对齐）。本报告不以「结构断言绿」冒充「UI 验证绿」。

### 4.2 EARS AC 对账表（test-plan §2 权威映射 + 当轮证据）

| AC | 验收要点 | 测试面承载（实跑例数） | 证据与判定 |
|---|---|---|---|
| AC-G1 | typecheck+test 全绿受保护零弱化 | 全量 2300 + tsc 0 + 43 族对比（§1/§2/§3） | ✅ 本轮独立实跑闭合 |
| AC-G2 | 960px 无挤压/明暗双底/SVG 图标非 emoji | icon-governance 20 + tokens 13 绿 + P0 emoji UI 面扫描 0 命中（§8）；960px/双底渲染走查 = rig 轮 | ✅ 守护面闭合；rig 面移交登记 |
| AC-G3 | palette 44 顶格或受控 45+D6 登记 | bulk-pdf-plan :57 toHaveLength(45) 绿 + D6 RESOLVED 落册 + kbd-hints 例7 联动 | ✅ 受控路径闭合 |
| AC-G4 | 真实库 E:\tool\zsk 前后全等 | 测试全走内存桩/源码 readFile/mkdtemp 临时目录（零真实库路径引用——grep 面）；QA 轮自身零触真实库；rig 金丝雀+全等校验 = rig 轮义务 | ✅ QA 面闭合；rig 面移交 |
| AC-G5 | 键盘面新增零 shortcuts 弱化+局部键头注登记 | shortcuts 131 绿 + batch5 it5 注册表 9 枚钉 + review-session 例13 局部键零注册自证 + review-session.ts 头注登记实读在册 | ✅ |
| AC-01 | NoteKeyDialog 可见对话框+错误三分类 | note-key-dialog 9 例（信号源全路径）+ kb-wrap 例1-4（载荷/错误信封）+ batch5 it3 挂载 canary + NoteKeyDialog.tsx 222 行三态表单 | ✅ 数据面/结构面闭合；表单交互渲染 = rig |
| AC-02 | badge-enc 徽标+unlock 锁定态 | lock-badge 4 例（点数=3 零触碰）+ batch5 it4 四点落位（ItemList 三分支+ViewerEditor）+ it3 锁定态消费面 | ✅ |
| AC-03 | kbd 徽章有绑定显/无绑定隐+纯键盘路径 | kbd-hints 7 例（映射钉/假徽章零/覆盖审计/45 交集）+ CommandPalette/ShortcutHelpDialog 接线（it 族）；纯键盘实测 = rig 五操作表② | ✅ 映射面闭合；实测 = rig |
| AC-04 | WeeklyView 死端消除+空态引导 | weekly-summary 7 例（四计数/双计对齐/空集四零/只读/NaN/周窗）+ batch5 it7 挂载 canary + F-2 持久化读回（prefs-view-state 11 例含 weekly 往返）+ 空态词族逐字实读（§7） | ✅ |
| AC-05 | ReviewView 三步范式+评分排期+队列前进 | review-session 16 例（五态机全路径/评分三档/终泵/Esc/值域防御/失败双路径）+ kb-wrap 例5-8 + F-1 注册链 srs-service +8（死端链闭合例在册）+ batch5 it8/it9 | ✅ 逻辑面闭合；卡面渲染 = rig |
| AC-06 | 到期计数披露+密文卡边界 | srs-due-hint 6 例（N=0 null/逐字/单数/200 边界/ISO 切片）+ batch5 it10 StatusBar 到期位钉 + review-session 例10 密文边界（注册期零入队——srs-service「加密占位空 body 零注册」例） | ✅ |
| AC-07 | TabBar 多标签+溢出承载+关闭回落 | view-state 10 例 + batch5 it11（TabBar 落位+a11y 三件套+关闭编排）+ it12（split 面+壳九导出）+ tab-state 纯核 7 例受保护（openTab 幂等/closeTab 右邻优先） | ✅ 逻辑/结构面闭合；交互 = rig |
| AC-08 | 分屏双 pane+CONFLICT 既有乐观锁+降载 | it11/it12/it13（ViewerEditor 参数化缺省分支零行为变化）+ view-state 例3/例7 split 切片 + tab-state it2/it3 受保护（findDualPaneNote/shouldLoadContent） | ✅ |
| AC-09 | 长文分片首屏优先+零跳动+围栏原子+短笔记零劣化 | viewer-chunk-schedule 6 例（首屏决策/增量计划 DI/前缀链零重排/零劣化/恰阈值/围栏原子）+ 渲染代理数据（首屏占比 2.6-8.6%，100k 档 37 倍缩减）；浏览器面 DOM 零跳动 = rig + **回滚候选裁决 = rig 门槛项**（§9 P1 登记） | ✅ 纯核面闭合；实测 = rig |
| AC-10 | 虚拟滚动窗口化+item-list-search:27 受控 | list-window 6 例 + item-list-search 6 例（4 旧 + 2 受控行为例；:27 锚点 literal-stable 零改动）+ virtual-list 16 例受保护零触 | ✅ |
| AC-11 | 基线三点数据表 | iter-5 笔记「三」四表实存（1000/5000/10000 档 listAll 111.9/555.3/1105.8ms、buildAll 160.1/876.3/2146.0ms、persist 115.3/349.0/624.3ms、search 33.21/187.52/375.48ms——万条检索 375ms < 1s 红线零退化）+ CHANGELOG 披露 = ops 轮承载（§10 清单已含） | ✅ 数据表存在性闭合 |

**Nielsen 五启发式评估表（test-plan §7.2 体感轨模板）**：评估需 rig 截图走查证据承载（rig 双轨验收轮义务——DECISION-LOG Phase 4 波次二在册）。QA 轮基于源码面/迭代笔记的预备观察：系统状态可见性（错误三分类披露/busy 锁/排期披露/到期计数/基线数据表——五特性改善条目齐）/ 识别而非回忆（kbd 徽章+空态行动引导）/ 用户控制与自由（Esc 零确认/标签关闭/分屏开关）/ 一致性与标准（EmptyState 体系+信号源族同构零新形态）/ 防错（加密确认复输/评分局部键会话面/CONFLICT 既有披露）——**初判五项均有承载面，终评归 rig 轮截图证据**（不在此冒充已评）。

---

## 5. 失效模式核对（六类——generated-code-failure-modes.md × test-plan §9.1）

| 失效模式 | 核对结果 | 证据（当轮） |
|----------|------|------|
| Happy-path 偏差 | ✅ | 空态族四处用例在册且绿：WeeklyView 零活动（weekly-summary 例3 空集四零）/ ReviewView 零到期（例7 sessionDone 判别）/ TabBar 零单标签退化（it11 return null 钉）/ 分片短笔记（viewer-chunk-schedule 例4）；错误族：NoteCryptoError 三分类（kb-wrap 例4 错误信封）/ srs:due 失败降级（review-session 例14「暂不可用披露而非静默」）/ 评分失败双路径（例15 stale 跳过+错误停留）/ CONFLICT 既有乐观锁面（tab-state 受保护） |
| 沉默逻辑错误（最致命） | ✅（附限制面披露） | 四计数聚合双源对齐（weekly-summary 例2 与 countWeeklyActivity 同夹具同结果）/ 周窗边界跨年跨月（例7）/ 到期计数 N=0/负/非整数 null（srs-due-hint 例1）/ 队列推进游标（review-session 例5/6）/ 窗口切片偏移统一索引空间（list-window 例1/2 四夹具）——disjoint 夹具+双源对齐例承载。**限制面诚实登记**：变异定向加固为 test-plan §9.1 预案（注入畏惧缺陷要求杀手测试变红）——五迭代笔记未见变异注入执行登记，计入 §6 评分卡证据限制面（非阻断——Silver 判据不要求变异加固，其为 Gold 级证据） |
| 幻觉依赖/接口 | ✅ | 零新增依赖红线：package.json runtimeDeps=9 实读完形（mtime 12-24 零触）；typecheck 0 错（幻觉 import/签名即红——构建即验证门）；测试 import 665 行零缺失；kb.ts 四包装消费 preload 白名单既有频道（batch5 it1/it2 源码钉）；版本锚定（SrsGrade 值域/NoteCryptoErrorKind 三值实读核验——契约钉承载） |
| 缺失系统上下文 | ✅ | 真实库零触达（测试全内存桩/源码 readFile/mkdtemp——QA 轮自身亦零触 E:\tool\zsk）；passphrase 传输面即弃（kb-wrap 例2 载荷形状捕获——零渲染层密钥材料）；SrsService 独占写（组件面零直写 .kbmeta——review-session 零 fs 面）；SRS_DUE_MAX=200 上限（srs-due-hint 例4 + review-session 例2 limit 口径）；960px 边界 = rig 面移交（§4.1） |
| 性能盲区 | ✅ | AC-11 基线三点数据表实存（三档线性区间无悬崖；万条 search 375ms < 1s 红线）；大库三档+长文三档夹具（SEED=20261225 可复现——.scratch 两工具件实存）；短笔记零劣化（viewer-chunk-schedule 例4 调度器零触发/list-window 例4 slice 恒等）；**C121 O(ticks×content) 累计代价面 = 回滚候选诚实登记**（100k 档 631.6ms vs 全量 37.0ms≈17 倍——rig 浏览器面实测裁决门槛项，§9 P1） |
| 静默缺失 import/未用结果 | ✅ | typecheck 0 错（TS6133 未用变量零新增——tsc 配置面）+ import 665 零缺失 + batch5 组件在位 canary 族 12 例全绿（接线遗漏即红）+ 五新模块（kbd-hints 映射/review-session/weekly-summary/list-window/viewer-chunk-schedule）全部有测试文件承载 |

---

## 6. 生产就绪评级（7 维 × 3 档——production-readiness-scorecard.md 权威）

**目标档声明**（test-plan §9.2 承用）：商业级最低 **Silver**（单人自用定位——Gold 非本轮目标）。

| 维度 | 档位 | 证据（当轮） | 差距/限制面（诚实登记） |
|------|------|------|------|
| 测试 + 回归 | **Silver** | 影响图定向覆盖（test-plan §2 逐 AC 风险面映射，134 文件用例名契约吻合）/ 回归率零（台账全链+43 族零漂移）/ 回归集进门禁（batch5 守护 12 例+受保护清单 §5+碰撞面三处在册协议）/ 独立测试作者（QA 契约轮与施工落码角色解耦在册） | 变异加固 = 预案非既成（§5 披露）；rig 留出强度弱于自动化 held-out 集 |
| 契约 | **Silver** | 契约先行零新增 IPC（93 钉）/ 前后端对照（ipc-contract 59+preload 白名单钉+batch4 接线 canary）/ 错误模型统一（IpcResult/toError 信封+KbError 三分类）/ 版本常量三枚零触 / palette 受控纪律（45 顶格+D6 裁定链） | — |
| 安全 | **Silver** | 零密钥面新增（passphrase 即弃）/ 错误三分类披露 / MCP 零消费 crypto 钉（batch4 it10——密文不可读边界）/ 真实库零触纪律 / 依赖零新增（供应链面零扩张）/ XSS 面（rehype-raw 既有+url-sanitize 30 例受保护——危险协议阻断/内链合成逐字节对照） | 单人产品无越权面（RBAC 不适用——非缺口，诚实登记） |
| 无障碍 | **Bronze-Silver 边界** | 键盘可达（AC-03 纯键盘路径映射+ReviewView 焦点回还+TabBar Tab 序）/ 焦点可见（:focus-visible 既有族承用）/ ARIA 新增面（tablist/tab/aria-selected/aria-pressed/region）/ a11y 双模 icon-governance 钉 / Esc 层序 21 槽口径 | 无屏读自动化走查——屏读端到端 = rig 人工面（Gold 差距） |
| 性能 | **Silver 候选** | 基线三点数据表（三档读数无悬崖）/ 大库三档+长文三档 / 万条检索 <1s 零退化 / 短笔记零劣化例 / 窗口化+分片接线纯核数据（首屏 37 倍缩减代理面） | 浏览器面实测 = rig 轮承载；C121 回滚候选裁决未闭合（§9 P1）；容量压测（并发/长时间）非本轮范围 |
| 可观测 | **Bronze（短板）** | StatusBar 披露面（到期位/快捷键链接/statusMessage 族）+ CHANGELOG 基线数据表披露 + 迭代笔记测量数据载体 | **埋点面默认不建**（spec §6 观察项——范围纪律产物非施工欠账）：结构化日志/SLI 为零——Silver 差距登记为 v0.22 输入（PRD §12 方案在册待施工） |
| 发布安全 | **Bronze-Silver 边界（短板侧）** | 快照 = 回滚锚点（snapshots/iter-1~5 pre 镜像五份强制+收尾 diff 自证链）/ 每迭代一特性交付序 / C121 回滚路径登记（6 文件整体 revert 纯核保留） | 零 git 环境（环境声明）——自动回滚触发/特性开关为零；渐进发布 = 打包不装机用户裁定面 |
| **总档（取最低）** | **Bronze** | 可观测/发布安全二维短板拉低（scorecard §2 最低档决定总档纪律） | **短板处置**：二维差距均为范围纪律产物（埋点默认不建/零 git 环境）非施工欠账——如实登记 + v0.22 输入；单人自用装机口径 Bronze+差距披露可放行（判读归编排者/用户）；**若裁定「商业生产交付」口径，此二维为放行阻断项**（scorecard §4：未达 Silver 不交付商业生产） |

---

## 7. 引导轻面分歧复核（EmptyState 20 处/14 文件实读 vs DESIGN §9.2 表 17 处）

**实读审计**（grep `<EmptyState` 全 renderer 非测试面）：AiPanel 2 / CalendarView 1 / CommandPalette 1 / DatabaseView 1 / FilterPanel 1 / HistoryPanel 1 / ItemList 5 / NoteAttributesSection 1 / RelatedPanel 1 / ReviewView 2 / Sidebar 1 / TemplateDialog 1 / ViewerEditor 1 / WeeklyView 1 = **20 处 / 14 文件**（与 iter-5 笔记「偏差第 5 条」登记一致）。

**分歧溯源（当轮独立复核）**：
1. 排除本轮新增两面（WeeklyView 1 + ReviewView 2）后，既有调用面 = **恰好 17 处 / 12 文件**——与 DESIGN §9.2 表「17 处」口径精确吻合：**§9.2 表 17 = v0.20.0 设计时点基线计数**。
2. 增量 +3 处 = §9.2 表自身两行「新增」面的落地：WeeklyView「本周还没有动静」:82 title + 「新建一条笔记，或随机回顾已有笔记，让本周的计数动起来」+ [新建笔记][随机回顾] 双钮；ReviewView「今天没有要复习的卡片」:238 + 「在笔记正文中以 srs 围栏块标记卡片，到期后系统会安排复习」:239 + 零动作（R11）+ 终态面「今日复习完成」:244/「本次完成 {n} 次评分 · 今日队列已清空」:245——**词族与 §9.2 表逐字一致（实读核验）**。
3. 语气双要求审计（uiux §5.7）：新增两面全部具体行动（零空洞打气）+ 诚实披露（零指标虚构）——合规。

**复核结论**：分歧 = 「表设计时点 vs 批末现状」时间漂移，**不构成缺口**——+3 处恰为设计表新增面的实现实证（正向证据）。iter-5「实读为准、分歧登记、零回改」处置正确；§9.2 表内既有文案近似转写 vs 源码逐字的漂移（iter-5 偏差第 6 条：如「创建你的第一条笔记」vs 源码「新建第一条笔记」）以源码面为权威零触零回改——登记维持，不构成缺陷。C122 三通道同信号源核验（? 键→palette→StatusBar 快捷键链接同 store.set）iter-5 在册，本轮抽验 StatusBar 入口在位（it 族守护）。

---

## 8. 终版 P0 规则全量扫描（编排者+QA 双保险——QA 独立全量面，不复用增量法）

**方法**：独立扫描脚本（`Temp/qa-et21/qa-p0-scan.js` + `qa-p0-rescan.js`）全 src 335 文件（tsx/ts/css/html）；node UTF-8 显式（Spec §11 坑六纪律）；命中三分类甄别（元引用/证据引用/子串误报——expert-team-20 判例同构）。

| 扫描项 | 口径 | 结果 | 甄别详情 |
|---|---|---|---|
| ① emoji 功能图标 | `[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]` u 旗标 | **UI 面（非 __tests__）0 命中** | 测试面 11 命中全为 emoji 处理功能的合法夹具（fuzzy 码点子序列/viewer-find UTF-16 码元/preview-text 截断/template-name 清洗——产品功能本身处理用户笔记内 emoji 字符，非 UI 功能图标）；图标出口 = Icon SVG 模块（icon-paths 30 名锁定，icon-governance 20 例受保护绿） |
| ② 紫粉渐变 | purple…pink / 7C3AED×A855F7/EC4899 / from-purple to-pink + 加严变体 8B5CF6/D946EF/F472B6（Cognee 经验） | **0 命中** | 全 src 零渐变违规；CSS 新族全引既有 token 变量名（tokens 13 例绿自证） |
| ③ AI 模板味 | Welcome to / Lorem ipsum / Sign up today / Get started now / Click here | **0 命中** | src 代码面零空洞占位；空态文案全为简体中文+行动引导（§7 逐字核验） |
| ④ hex 白名单外 | #RGB/#RRGGBB/#RRGGBBAA/rgba?( 全文件；豁免 = global.css :root 定义行（token 注册表） | **本批触碰面 0 命中** | 全量 23 命中逐一甄别皆存量/合法面：export-html.ts 导出模板内联样式（mtime 12-19——HTML 导出独立制品自包含面，色值与 token 同源：纸白 #fafaf9/墨色 #24292f/青绿 #0d9488/发丝 #e6e8ec）+ export-html.test 断言（设计定夺值）+ tray-icon.ts 注释引用（12-23）+ global.css :104 存量文档注释（0.13.0 批——DECISION-LOG iter-1 门禁 99 存量命中特征化在册）+ tokens.test 守护断言/正则字面量。**本批 42 文件触碰面（mtime 12-25）内零 hex 新增**——iter-1~5 笔记「裸 hex/rgba 零命中」声明与全量扫描一致；spacer 全内联 style 结构值（C-20 豁免族） |
| ⑤ bounce | \bbounce(s|ing)?\b 词边界 | **真命中 0** | 初扫 24 命中全为「debounce」子串误报（DEBOUNCE_MS/debounceMs 防抖族——三分类甄别第三类）；零弹跳动效；reduced-motion 全局归零面既有（global.css :397-402）本轮零新动效零涉及 |

**判定：P0 三禁 + bounce 全零命中——终版扫描通过，与编排者增量法结论互证（双保险成立）。**

---

## 9. P0 缺陷清单 / 归零证明 + P1/P2 分级登记

### 9.1 P0 缺陷清单：**空（归零证明）**

归零证明四路证据：① 终版 P0 全量扫描零命中（§8）；② 反作弊门五禁零命中（§1）；③ 全量实跑 2300/0 败 + typecheck 0（§2）；④ 守护钉 43 族零漂移 + 契约面终态零漂移（§3）。**核心流程可用性**：三死端（view.weekly/view.review/note.encrypt）修复面全链测试承载 + R1 死入口修复自证（note-key-dialog 9 例）。**无打回项。**

### 9.2 P1/P2 如实分级登记（迭代笔记在册面复核确认——非本轮新增缺陷）

| 级 | 项 | 现状与处置 |
|---|---|---|
| P1（观察面） | C121 长文分片 O(ticks×content) 累计重解析代价（100k 档累计追加 631.6ms vs 全量单次 37.0ms ≈ 17 倍；首屏 37 倍收益 37.0→1.0ms） | **回滚候选诚实登记**（iter-5 笔记「三」）——rig 浏览器面实测裁决门槛项（DECISION-LOG iter-5 门禁注入在册）：收益不抵代价 → 6 文件整体 revert 纯核保留。QA 轮不裁决（无浏览器面实测证据），移交 rig 轮 |
| P2-1 | encrypt/decrypt 写盘不经 notifyIndex → 加密/解密后搜索索引陈旧窗口至下次 reindexAll（搜索结果仍显加密前标题/片段——泄漏风险待实证） | **OPEN-DECISIONS「Phase 4 承载」项**——rig 验证步骤在册（加密笔记后立即搜索旧标题——明文片段是否残留可见）；实证且裁定修 = note-service 受控变更（batch4 受保护面）+ batch5 守护接线；仅披露 = CHANGELOG 登记。QA 轮登记移交，不自行修 |
| P2-2 | scrollState 一次量测 resize 陈旧（窗口缩放/密度切换不自动重测量——滚动重测在位） | ResizeObserver 增补 = S4 候选登记（iter-5 偏差第 12 条）；rig 走查观察项 |
| P2-3 | 行高四常量 64/108/116/26 = CSS 结构估算非实测 | rig 标定义务在册（±20% 偏差回改常量——AC-09 先测后改承载）；constants 注释登记 |
| P2-4 | StatusBar span 可点击面键盘不可达（既有面同族——status-video-task 同状况） | 键盘等价通道 = ? 键（注册表面）零缺口；构造侧可 button 语义承载 = 设计侧登记（iter-1 分歧⑱） |
| P2-5 | 队列 >200 截断时「今日队列已清空」终态面欠精确（余卡未评场景） | 设计文案逐字优先 + 诚实局限登记（iter-3 分歧⑯）——重入净态重拉天然续 queue；S4 反馈触发面 |
| P2-6 | 文档计数漂移两处（architecture「tab-state 13 例」/prd「多标签 14 例」vs 实跑 7 例；§9.2 表 17 vs 实读 20） | 往轮文档冻结惯例——以 test-plan §0.3 披露面 + iter-5 偏差登记为勘误载体，零回改（OPEN-DECISIONS RESOLVED 在册） |

---

## 10. CHANGELOG 0.21.0 统一承载清单（供 ops 轮消费——QA 只出清单不写正文）

> 体例参照 CHANGELOG.md [0.20.0] 批 4 收官条目（Added 分区按特性族 + 收官对账段）；五迭代顺延决策在册（iter-5 偏差第 10 条：迭代内零发布动作，CHANGELOG 顺延 Phase 4 QA 轮 0.21.0 统一承载）。

**建议条目结构（8 条 Added + 1 条收官对账）**：

1. **笔记加密全链接线（R1 死入口修复，iter-1）**：NoteKeyDialog 三态表单组件（encrypt/unlock/decrypt + busy 任务锁 + 错误三分类披露）+ App 挂载（overlayOpen 21 既有槽位）+ ViewerEditor 动作行双入口（17→18）+ selectNote 加密路由（词族命中→unlock 对话框）+ badge-enc「已加密」徽标（ItemList 三分支独立类名——lock-badge 点数=3 钉零触碰）+ kb.ts noteEncrypt/noteDecrypt 双包装（IPC 93 零新增）。
2. **C122 键位提示体系（iter-1）**：.kbd 键帽族（案 B）+ CommandPalette 条目 kbd 徽章（actionBindingFor 映射四枚——有绑定显/无绑定隐）+ ShortcutHelpDialog tag-chip→kbd 单点迁移 + StatusBar「快捷键」第二暴露面（help.open 同信号源）+ 高频动作键位覆盖审计（零新键位——九枚注册面零触）。
3. **WeeklyView 周度回顾（iter-2，view.weekly 死端消除）**：四计数卡 2×2（weekly-summary.ts 纯函数——weekly-stats 零改动单源消费）+ 随机回顾队列区 + 空态词族「本周还没有动静」+ ItemList weekly 分支 + ViewModeSwitch 第四段；**F-2 伴生修复**：normalizeViewMode 值域三→五值（weekly/review 持久化读回断链修复——PREFS_VERSION=4 零 bump）。
4. **ReviewView 闪卡复习 + C126 到期披露（iter-3，view.review 死端消除）**：review-session.ts 五态信号源（idle/cardFront/cardBack/graded/sessionDone）+ 卡片三步范式（记忆→揭示→1/2/3 评分）+ 评分后下次复习时间披露 + Esc 中止零确认 + 加密卡边界卡面 + StatusBar「今日 N 卡待复习」到期位（srs-due-hint 纯函数）+ kb.ts srsDue/srsGrade 双包装；**F-1 修复**：SRS 注册链死端闭合（registerCardsFromMark「标记即注册」+ srs:due/list_due_cards 双端同源装配——AC-05 可交付性前提）。
5. **TabBar 多标签（iter-4，C115）**：标签条组件（激活态可辨/关闭钮三态/单行水平滚动溢出承载/零单标签退化）+ tab-state 信号源壳九导出（纯核六函数零触）+ selectNote 伴生接线（R11 案 B 函数体最小增量）+ batch5 it11 守护。
6. **分屏双 pane（iter-4，C116 + D6 view.split）**：App 右区双 pane 容器（ratio 只读等分 0.5 + data-split-ratio 披露）+ ViewerEditor noteId 参数化（R10 缺省分支零行为变化）+ view-state split 切片（R13 断链修复）+ paneBNoteId 窗格级双开 + **palette 动作 44→45 受控唯一增量**（view.split「分屏」——D6 独立裁定三点套：commands.ts + bulk-pdf-plan :57 计数钉 + kbd-hints 例7 顶格钉）。
7. **C120 虚拟滚动接线（iter-5）**：ItemList 行窗口化（computeWindow + layoutRowWindow 统一索引空间 + spacer padTop/padBottom 内联 + rAF 复合 onScroll 节流 + 密度三档行高映射）+ 搜索分支窗口化（item-list-search :27 锚点 literal-stable 零改动 + 行为例 +2）+ C100 视觉零差契约 verbatim（spacer 总高容器零 absolute）。
8. **C121 长文分片接线（iter-5）**：ViewerEditor 首屏优先分片（planChunks 30/25 双常量 + groupRenderUnits + requestIdleCallback(500)/setTimeout(16) 双通道 + per-instance 内聚双 pane 独立分片）+ 围栏跨分片原子（FENCE_RE 契约）+ 短笔记零劣化；**实测基线三点数据表**（1000/5000/10000 条：listAll 111.9/555.3/1105.8ms、buildAll 160.1/876.3/2146.0ms、persist 115.3/349.0/624.3ms、search 33.21/187.52/375.48ms——万条 <1s 零退化）；**已知诚实面披露**：O(ticks×content) 累计代价回滚候选（rig 裁决门槛项）+ resize 陈旧量测 + 行高估算待 rig 标定。
9. **批末收官对账**：vitest **134 文件 / 2300 收集 / 2300 通过 / 0 失败 / 0 pending**（五迭代全链 2200→2224→2235→2273→2286→2300 零回归）+ typecheck 0 错误 + QA Phase 4 独立复证一致；受控面摘要（palette 动作 44→45 唯一增量 / IPC 93 零新增 / overlayOpen 21 零增 / SRS_VERSION=1 / PREFS_VERSION=4 / INDEX_FILE_VERSION=1 / icon-paths 30 零新增 / tokens 13 零新增 / 依赖零新增 9 runtime / front-matter 零新键）；**version 0.20.0→0.21.0 bump（ops 轮执行——本报告未触）**；已知坑登记（加密索引陈旧窗口 OPEN 项 / C121 回滚候选）。

---

## 11. 给 ops 轮的交接注记

1. **version bump 0.21.0**：package.json 唯一变更面（QA 轮零触——mtime 12-24 自证）；CHANGELOG 0.21.0 条目按 §10 清单承载（体例 = [0.20.0] 批 4 收官条目同构）。
2. **打包门禁前置**：DECISION-LOG Phase 4 波次在册——ops 打包轮待「QA 质量轮（本报告）+ rig 双轨验收轮」两轮通过后派发；rig 轮未闭合项（C121 回滚裁决/行高校准/索引陈旧实证/960px 走查）若产生源码回改，ops 需在回改收敛后执行。
3. **打包纪律承用**：npm run build（build:mcp esbuild 先行）+ electron-builder --win（portable+setup 双产物先例）；wrapper 口径（defaultApp=true+noAsar=true——批 1 缺陷 1 在册「npx electron-builder --win 直连不可用」结论承用）；**每批仅打包不装机**（装机需用户另行确认）。
4. **零新增依赖红线**：package.json deps 面除 version 行零触（runtime 9 / devDeps 完形——QA 轮实读自证）。
5. **真实库红线**：E:\tool\zsk 与 E:\tool\zsk\data（33.3GB junction）零触达——打包/装机验证一律隔离 userData（--user-data-dir 金丝雀）；SET APPDATA 隔离无效教训在册。
6. **bump 后门禁**：typecheck + vitest 全量复跑（2300 例基线）作为打包前最后闸门；CHANGELOG version 行与 package.json 一致性互证。

---

## 12. RoleVerdict 结构化裁决

```
verdict: pass
blocking: []
advisory: [
  {建议项: "C121 O(ticks×content) 累计代价回滚裁决", 理由: "rig 浏览器面实测门槛项——100k 档累计 631.6ms vs 全量 37.0ms；收益不抵则 6 文件 revert 纯核保留（iter-5 回滚路径在册）"},
  {建议项: "加密索引陈旧窗口实证（OPEN-DECISIONS Phase 4 承载项）", 理由: "rig 步骤：加密笔记后立即搜索旧标题验明文残留；实证且裁定修 = note-service 受控变更，仅披露 = CHANGELOG 登记"},
  {建议项: "行高四常量 rig 实测标定", 理由: "64/108/116/26 = 结构估算；±20% 偏差回改义务在册（AC-09 先测后改）"},
  {建议项: "变异定向加固补课（v0.22 候选）", 理由: "test-plan §9.1 预案未执行——核心纯函数注入畏惧缺陷杀手测试验证；当前为评分卡「测试+回归」Silver 证据限制面非阻断"},
  {建议项: "可观测/发布安全短板 v0.22 输入", 理由: "埋点面默认不建（spec §6 范围纪律）+ 零 git 环境——总档 Bronze 根因；商业生产交付口径下为阻断项，单人自用装机口径披露放行归编排者/用户裁定"},
  {建议项: "resize 重测量 ResizeObserver 增补", 理由: "scrollState 挂载时一次量测陈旧面——S4 候选登记（滚动重测在位，影响面窄）"}
]
evidence: [
  {artifact_ref: "Temp/qa-et21/vitest-full.json", line: "numTotalTests=2300/numPassedTests=2300/numFailedTests=0/testResults.length=134/success=true", 说明: "全量独立实跑——与批末台账精确一致（§2）"},
  {artifact_ref: "Temp/qa-et21/tsc.txt", line: "0 字节", 说明: "npx tsc --noEmit exit 0 零诊断（§2）"},
  {artifact_ref: "Temp/qa-et21/qa-gate-scan.js 输出", line: "134 文件/it 2279+21/expect 6430/skip 0/any 0/@ts-* 0/43 族偏离 0", 说明: "反作弊门五类+守护钉全量核对（§1/§3）"},
  {artifact_ref: "Temp/qa-it-audit.js 输出", line: "url-sanitize it.each sharedCases 21 条", 说明: "it 计数差 21 溯源=合法表驱动（§1 禁①）"},
  {artifact_ref: "src/renderer/lib/__tests__/bulk-pdf-plan.test.ts", line: "57", 说明: "toHaveLength(45) + 33→45 受控链头注 + D6 独立裁定 verbatim（§3.1）"},
  {artifact_ref: "src/renderer/components/__tests__/item-list-lock-badge.test.ts", line: "21-22/26/35/41", 说明: "接入点数=3 四面钉完好 + 镜像 cmp IDENTICAL（§3.1/§1 禁②）"},
  {artifact_ref: "src/renderer/lib/__tests__/shortcuts.test.ts", line: "1128-1145", 说明: "overlayOpen 21 项钉 + 131 例受保护（§3.1）"},
  {artifact_ref: "src/shared/__tests__/batch4-contract-guards.test.ts", line: "107-109/133-139/156-159/175-179/181-186", 说明: "IPC 93/MCP 18/SRS_VERSION/PREFS_VERSION/INDEX_FILE_VERSION+九键序五钉实读完好（§3.3）"},
  {artifact_ref: "Temp/qa-et21/qa-p0-scan.js + qa-p0-rescan.js 输出", line: "emoji UI 0/渐变 0/AI 味 0/bounce 0/hex 本批面 0", 说明: "终版 P0 全量扫描（335 文件）+ 三分类甄别（§8）"},
  {artifact_ref: "src 触碰面 mtime 扫描", line: "42 件 = 五迭代登记并集", 说明: "守护面零触+无越界触碰机械自证（§3.3）"},
  {artifact_ref: "EmptyState grep 实读", line: "20 处/14 文件；排除新增两面 = 17 处/12 文件", 说明: "§9.2 表 17 = 设计时点基线；+3 = 新增两面落地词族逐字一致（§7）"},
  {artifact_ref: "package.json/vitest.config.ts/tsconfig×3 mtime", line: "12-24/12-23/12-10", 说明: "配置文件零触碰（version 0.20.0 + deps 9——bump 归 ops）（§1 禁④）"},
  {artifact_ref: "snapshots/iter-5/pre cmp × 3 受保护测试件", line: "IDENTICAL", 说明: "lock-badge/bulk-pdf-plan/virtual-list 零差异独立复证（§1 禁②）"}
]
```

**纪律自证**：本轮源码/测试零改动（全部核验为只读 + Temp 仓外脚本）；version/package.json 零触；真实库 E:\tool\zsk 与 data 零触达（未涉运行）；测试零真实网络（套件本身信封桩/内存夹具）；无 git 操作；无关机动作；中文写文件全程 Write 工具。

—— 严过关（测试工程师）· expert-team-21 Phase 4 QA 质量轮 · 2026-12-25 · 本文 = 质量报告（唯一交接依据）