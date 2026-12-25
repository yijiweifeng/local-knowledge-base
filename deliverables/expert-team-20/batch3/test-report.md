# 批 3（v0.19.0）QA 测试报告 — expert-team-20

- 报告代理：QA 测试报告代理（批 3 Phase 4 波次一测试报告编写面——**纯报告产物：本轮源码/测试/快照/笔记/DECISION-LOG/spec/设计文档/根守卫零改动**；需要修正建议时写入本报告「处置建议」面，归编排者授权后续受控点执行）
- 日期：2026-12-24 ｜ 仓库：`E:\workspace\商城\knowledge-base` ｜ 批次：Phase 4 批 3 收官（施工序 ①C94→②C95→③C96→③g 治理搭载→④C109→⑤C102 全完成）
- 特性面：C94 MCP 工具面补强（14→17 + 读写权限开关）/ C95 AI 问答面板（opt-in 三频道 + safeStorage 专档 + SSE 自研）/ C96 AI 选区处理（落地三态 + 替换硬闸）/ C109 网页剪藏快照（双频道 + 两层提取 + 媒体本地化）/ C102 全局收集窗（Tray + 次级窗 + Ctrl+Alt+J）+ 治理两枚（C-17 snippet 去记号 / 4a BUILTIN_DESCRIPTIONS 单源化）
- 数据口径：**一切数字消费自当轮复跑 JSON + 八测试文件实读统计 + 六迭代笔记 §0 + DECISION-LOG L41-L47 + test-plan，双源可溯不新造数字**——门禁 JSON 一件（`C:\Users\87110\AppData\Local\Temp\expert-team20-gate\vitest-b3p4.json`）本轮 node 解析亲验（§2.1）；tsc 输出件（`tsc-b3p4.txt`）本轮实跑零诊断
- 环境口径：Windows cmd.exe + `set "PATH=C:\Users\87110\.zcode\devshim;%PATH%"`；vitest ^2.1.9；行数/哈希核验一律 UTF8（node fs utf8 split(/\r?\n/) 口径）/SHA256（Get-FileHash 与 node crypto 双通道互证惯例）
- 约束兑现：仓库源码与测试文件零改动（只读核验 + 本报告落盘）；git 零操作；package.json/package-lock/CHANGELOG/electron-builder.yml 零触（v0.19.0 升版归打包代理并行面——DECISION-LOG L47 Phase 4 派发在册「波次一 = QA 测试报告 + v0.19.0 打包两线并行」；本报告与打包代理零文件交集零冲突）
- **零真实网络口径（引用注明）**：vitest 面全 mock/注入端点——八测试文件零 fetch 零端点零端口监听（test-plan §6 批 3 新纪律）；SSE 面 = 合成字符串纯函数；ai-answer it7/it8 oracle = 本地 SearchService 直调（检索面非网络面）；C109 fetch 编排归 rig；C94 MCP 面 = handler 直调（stdio/HTTP 传输层回环 = rig/e2e）；夹具全 createTestEnv os.tmpdir 隔离——真实库 E:\tool\zsk\data 与 E:\tool\zsk 零触碰
- P0 纪律：本报告算术记号 ✓/✗ 按过程文档元引用口径允许（判例族：批 1 iter-4 笔记 L13-22 守恒算术记号先例 → 批 2 七轮 → 批 3 各轮笔记 ✓/★ 同构放行——DECISION-LOG L42-L47 逐轮在册）；产品码面字形字面量零（码位引用一律 U+ 记法）/紫粉渐变零/bounce 零/Lorem 零/glob 字面量零——六模式自检见交付消息

---

## 0. verdict（IS_PASS 判定）

- **verdict：IS_PASS**（批 3 测试面放行 + 全绿点确认）
- **一句话依据**：当轮独立复跑 **116 文件 / 2116 收集 / 2116 过 / 0 败 / 0 pending / 0 todo + typecheck 0（零输出 CLEAN）**——与 iter-5 门禁台账精确一致零偏离；八 QA 测试文件 94 例逐套件全绿（§3）；EARS 五特性条款级映射无反向缺项（§4）；批 3 全序受控点十二枚全数授权闭环、停线裁决链三实例收敛（§5）；advisory 全数如实收编无掩盖（§7）。

---

## 1. 范围与方法

### 1.1 施工范围（六迭代）

| 迭代 | 特性 | 施工面（要点） | 测试责任 | 笔记 |
|---|---|---|---|---|
| iter-1 | C94 MCP 工具面补强 | mcp 七模块三新工具（get_related/get_summaries/get_vault_stats）+ 权限开关 CLI 参数链（ADR-006）+ 设置行 mcp-write-permission + README 工具表同步 + related-notes 同源层落地 | #1 mcp-batch3-tools 16 转绿 + 5 绿守护保持 = 21/21 | snapshots/b3-iter-1/ITERATION-NOTES.md |
| iter-2 | C95 AI 问答面板 | shared 三纯函数（ai-sse/ai-answer/ai-key）+ AiConfig 第十二段 + ai 三频道 + main 代理面两件 + safeStorage 专档 + ai-view-state 信号源 + 面板五态 + 互斥组第六成员 | #2 12 + #3 12 + #4 8 = 32 转绿 + guards AI 侧 4 转绿 | snapshots/b3-iter-2/ITERATION-NOTES.md |
| iter-3 | C96 AI 选区处理 | ai-selection 共享纯函数 + selection-ai 编排 462L + SelectionAi 面板 389L + AiReplaceConfirmDialog 140L + ai-client mode='selection' 复用 + Esc 序表四处同步 | #5 12 转绿 | snapshots/b3-iter-3/ITERATION-NOTES.md |
| iter-3g | 治理搭载（C-17 + 4a） | preview-text stripSnippetMarks 导出 + ItemList 搜索行唯一消费点 + templates.ts BUILTIN_DESCRIPTIONS/customSummary 单源化 + TemplateDialog/SlashMenu import 改址 | 零新测试——零回归硬门禁（收集/新 RED/通过三硬门禁全命中） | snapshots/b3-iter-3g/ITERATION-NOTES.md |
| iter-4 | C109 网页剪藏快照 | clip 双频道（clip:fetch/clip:save）+ 新模块五件（clip-snapshot/clip-service/clip-dialog/clip-extract/ClipDialog）+ 写序编排 + 对话框五区 + palette clip.open + LinkCollector 旁路双入口 | #6 10 转绿 + guards clip 侧 3 钉转绿——全量 failed 归零 | snapshots/b3-iter-4/ITERATION-NOTES.md |
| iter-5 | C102 全局收集窗（收官） | capture-inbox + tray-icon（vendored PNG base64）+ tray-window 175L + CaptureWindow 102L + 快捷键 C-18 锁定 CommandOrControl+Alt+J + App mode 分支 | #7 10 转绿——**批 3 全绿点** | snapshots/b3-iter-5/ITERATION-NOTES.md |

### 1.2 TDD 测试先写与预期红纪律

- **红相位先写**（test-plan §1-§3）：QA 轮新增 8 测试文件 94 例（116 = 108 基线 + 8 新增）；起点基线 108 文件/2022 例全绿复核成立（gate vitest-b3p2-baseline.json 2022/2022/0 + tc0，DECISION-LOG L41 在册）。红相位全景：**116 文件/2052 收集 = 2029 通过（2022 基线 + 7 新增绿守护）+ 23 失败（预期红）+ 6 套件收集失败 64 例**；typecheck 噪声 9 = TS2307×9（test-plan §2.2 逐条预登记——ai-sse×2/ai-answer×2/clip×2/余各 1）。23 红全数溯源未建模块/导出/接线，**零测试侧缺陷红**（test-plan §2 归堆）。
- **预期红名单逐迭代守恒**：RED 区 = guards 7（AI 三 + clip 两面）→ iter-2 后 clip 侧 3 唯余 → iter-4 清零（§2.3）；收集失败 6 套件 64 例 → 3 套件 32 例（iter-2）→ 2 套件 20 例（iter-3）→ 1 套件 10 例（iter-4）→ 0（iter-5）。
- **转绿靠实现不靠改测试**：六迭代测试本体编辑仅受控授权面（§5 十二枚全链登记），其余零编辑（各迭代禁触合规声明 + 编排者门禁亲跑 DECISION-LOG L42-L47）。

### 1.3 反作弊红线与夹具四闸互检纪律

- **反作弊门五项**（test-plan §6 + 批 1/批 2 先例）：零删测试/零删 import/零弱化断言/零加 any/零 skip·only·xfail·快照——六迭代每轮禁触声明自证 + 编排者门禁亲跑（DECISION-LOG L42-L47「不信自报」口径）。
- **夹具四闸互检纪律**（批 2 iter-1 case-5 教训沉淀）：八文件头注各设「夹具互检披露」节——四闸逐字口径（合法性/存在性/剪枝/容量）按文件适用性登记（test-plan §6 执行记录：合法性闸 = UUID 形态 + mcp 种子真实装配；存在性闸 = T 目标笔记真实落盘 + ai-answer 种子 stat 前提；剪枝/容量闸零适用面逐文件披露）。互斥胜负夹具桌面算术联立验算：B 标题「笔记」token 污染第一轮实算显形（A∩B=["笔记"]）→「树木年轮记录」修正入仓前钉死——矛盾在登记时暴露而非实现落地后。
- **撰写期自纠四类**（test-plan §6-1 登记披露——均口径修正非断言弱化）：①matcher 消息位错误 ×2（TS2554 arity 拦截）；②未用类型 import ×1（TS6133）；③同义反复断言 ×1（ai-sse it12 首稿恒真 → 五态可重试性确定序列实算值替换）；④P0-6 扫描脚本模式名不匹配误报 ×14（工具面缺陷如实披露不掩盖）。
- **AI 面零真实网络纪律**（批 3 新承任务书）：八文件零 fetch 零端点零端口监听；ai-answer 真实 env 面 = 本地 SearchService 直调；C109 fetch 编排归 rig（用户显式触发纪律 §10①）；C94 MCP 面 = handler 直调。

### 1.4 本轮数据口径与独立核验面

本报告**当轮独立复跑**（非消费旧 JSON）：①全量 vitest JSON 复跑 + node 解析（§2.1——numTotalTests/numPassedTests/numFailedTests/numPendingTests/numTodoTests/testResults.length/八文件逐套件/nonGreen/zeroTest）；②tsc --noEmit 复跑（tsc-b3p4.txt 零诊断）；③八测试文件行数/it/expect/describe/sha16 实读统计（node fs utf8——§3 表，与 test-plan §3 登记逐项吻合）；④六迭代笔记 §0 台账对账（§2.2 轨迹消费）；⑤DECISION-LOG L41-L47 批 3 全链行级引用（受控点/停线/advisory/P0——§5/§6/§7）；⑥test-plan §4 EARS 映射 + spec §9 L180-L183/L197-L201 条款原文对读（§4）。

---

## 2. 全量台账（复跑实测 + 全链轨迹）

### 2.1 本轮复跑实测（vitest-b3p4.json——2026-12-24 当轮 node 解析）

| 面 | 实测值 | 判定 |
|---|---|---|
| success | true | ✓ |
| numTotalTests / numPassedTests / numFailedTests | **2116 / 2116 / 0** | ✓ 与 iter-5 门禁台账（DECISION-LOG L47）精确一致 |
| numPendingTests / numTodoTests | 0 / 0 | ✓ |
| testResults.length | **116**（文件数口径——vitest JSON 无独立文件数字段，逐文件清单计数；b3i4 坑#4 同口径） | ✓ 116 恒定 |
| 八 QA 文件逐套件 | mcp-batch3-tools 21/21 ｜ ai-sse 12/12 ｜ ai-answer 12/12 ｜ ai-selection 12/12 ｜ clip-snapshot 10/10 ｜ ai-view-state 8/8 ｜ capture-inbox 10/10 ｜ batch3-contract-guards 9/9——全 PASSED | ✓ §3 面核验 |
| nonGreen 套件 | 0（逐套件 status 扫描） | ✓ |
| zeroTest 套件 | 0（assertionResults 空集扫描——collect0 全消解） | ✓ |
| typecheck | `npx tsc --noEmit -p tsconfig.json` 零错误（tsc-b3p4.txt 仅 npm notice 两行） | ✓ 0 CLEAN |

**结论**：复跑与任务书预期（116 文件/2116 收集/2116 过/0 败 + tc 0 CLEAN）**零偏离**——未触发停线，无需上报。

### 2.2 全链台账（六笔记 §0 + DECISION-LOG L41-L47 对账）

| 阶段 | 测试文件 | 收集 | 通过 | 失败 | 收集失败 | typecheck | RED 区构成 | 事件 |
|---|---|---|---|---|---|---|---|---|
| QA 落仓（Phase 2） | 116（108+8 新增） | 2052 | 2029 | 23（预期红） | 6 套件 64 例 | 9 | mcp-batch3-tools 16 + guards 7 | test-plan §2 红相位全景；tc9=TS2307×9 逐条预登记（L41） |
| iter-1（C94） | 116 | 2052 | 2045 | 7 | 6 套件 64 例 | 9 | guards 7 唯余（一位未动） | #1 21/21 转绿（5 守护保持）；受控①-④收敛（待批期历史值 2043/9——L42） |
| iter-2（C95） | 116 | 2084 | 2081 | 3 | 3 套件 32 例 | 4 | guards clip 侧 3 唯余 | #2/#3/#4 32/32 一次全绿；受控①-⑤收敛（待批期 2078/6——L43） |
| iter-3（C96） | 116 | 2096 | 2093 | 3 | 2 套件 20 例 | 3 | guards clip 侧 3 唯余 | #5 12/12 一次全绿；受控⑱收敛（待批期 2096/2092/4——L44） |
| iter-3g（治理搭载） | 116 | 2096 | 2093 | 3 | 2 套件 20 例 | 3 | 同（零漂移） | 纯治理轮零回归硬门禁：收集数不变/新 RED 零/通过数不降三硬门禁全命中（L45） |
| iter-4（C109） | 116 | 2106 | 2106 | **0** | 1 套件 10 例（capture-inbox） | 1 | 零 | #6 10/10 + guards clip 侧 3 钉转绿——全量 failed 归零（全绿点前夜——L46） |
| iter-5（C102 收官） | 116 | 2116 | 2116 | **0** | 0 | **0** | **零** | #7 10/10 转绿——**批 3 全绿点**（L47） |
| **本轮复跑** | **116** | **2116** | **2116** | **0** | 0 | **0** | 零 | 独立复核成立（§2.1）——全绿点确认 |

### 2.3 守恒等式逐条核验（本报告独立实算——源：六笔记 §0 终态 + DECISION-LOG 行级）

| 守恒面 | 等式 | 核验 |
|---|---|---|
| 文件数 | 108 基线 + 8 新增 = 116（六迭代恒定；零删零增测试文件） | ✓ 闭合 |
| 收集逐迭代 | 2052 → 2084（+32 ai 三文件入集：ai-sse 12 + ai-answer 12 + ai-view-state 8）→ 2096（+12 ai-selection）→ 2096（零漂移）→ 2106（+10 clip-snapshot）→ 2116（+10 capture-inbox） | ✓ 闭合 |
| 通过逐迭代 | 2029 → 2045（+16 #1 转绿）→ 2081（+32 ai 三 + 4 guards AI 侧 it1/it4/it5/it6）→ 2093（+12 #5）→ 2093 → 2106（+10 #6 + 3 guards clip 侧 it2/it3/it7）→ 2116（+10 #7） | ✓ 闭合 |
| 失败逐迭代 | 23 → 7（−16 #1）→ 3（−4 guards AI 侧）→ 3 → 3 → 0（−13 = #6 10 + guards clip 侧 3）→ 0 | ✓ 闭合 |
| 收集失败 | 6 套件 64 例 → 6 → 3 套件 32 例（iter-2）→ 2 套件 20 例（iter-3）→ 2 → 1 套件 10 例（iter-4）→ 0（iter-5） | ✓ 闭合 |
| typecheck 链 | 9 → 9 → 4 → 3 → 3 → 1 → 0（TS2307×9 建件自然消解——D-6 纪律；零删 import/零加 any 消除） | ✓ 闭合 |
| 终态 | 2116 收集/2116 过/0 败/0 收集失败/0 pending/0 todo；typecheck 0 | ✓ 与本轮复跑 JSON 吻合（§2.1） |

### 2.4 RED 区构成演进（一位不动纪律实证）

- 红相位 23 红谱系（test-plan §2 node 解析归堆）：mcp-batch3-tools 16 = 工具未注册 throw ×10 + toBeDefined ×3 + size 14≠17 ×1 + 权限关态 isError ×1 + MCP 侧消费面源码守护零命中 ×1；guards 7 = 频道键 undefined ×2（it1 AI 三键/it2 clip 两键）+ 计数 84≠89 ×1（it3）+ 源码守护零命中 ×4（it4-It7）——**全数溯源未建面，零测试侧缺陷红**。
- iter-1 后 RED = guards 7 唯余一位未动；iter-2 后 clip 侧 3 唯余（it2 clip 双频道线名/it3 频道总数 89/it7 clip 接线——iter-4 面正确形态）；iter-3/3g 两轮一位未动；iter-4 三钉转绿后归零；iter-5 终态零 RED。

### 2.5 受保护基线零弱化（spec §9 批次级 L180 纪律）

命名六族 298 例（note-service 30 + bulk-service 31 + siyuan 族 192 + history-service 24 + draft-guard 8 + tokens 13）+ 批 1 九文件 + batch1-contract-guards 三重守护——iter-5 定向九族 **476/476/0** 实测（capture-inbox 10/batch3-guards 9/batch1-guards 10/ipc-contract 59/shortcuts 131/icon-governance 20/tokens 13/quick-capture 10/main 十件 214——iter-5 笔记 §2）；本轮复跑全量 116 套件全绿零弱化。批次级计数面终态：IPC 键集 **84→89**（+5 = ai:ask/ai:cancel/ai:stream + clip:fetch/clip:save——编排者勘正三数 84/+5/89 在册 DECISION-LOG L41）；palette **39→41**（ai.ask/clip.open——≤3/批纪律达标零折叠）；icon 名单 **29→30**（message-square）；settings **28→32 行九→十分区**；overlayOpen **18→20**（aiReplaceConfirm/clipDialog 两处 C-19 模块级信号源）。

---

## 3. 八 QA 测试文件 94 例面核验（行数/it/expect 实读对账）

本轮 node fs utf8 实读统计（脚本 = Temp\expert-team20-gate\b3p4-qa-stats.js 仓外）——与 test-plan §3 清单（8 文件/94 例/256 expect/1526 行）逐项吻合：

| # | 文件 | 字节 | 行数 | it( | expect( | describe( | sha16（前 16 位） | vitest 终态（本轮） |
|---|---|---|---|---|---|---|---|---|
| 1 | src/mcp/__tests__/mcp-batch3-tools.test.ts | 31,382 | 445 | 21 | 67 | 6 | 0178FCBA88AD1709 | 21/21 PASSED |
| 2 | src/shared/__tests__/ai-sse.test.ts | 11,548 | 149 | 12 | 34 | 2 | AE7C45948E51BE2D | 12/12 PASSED |
| 3 | src/shared/__tests__/ai-answer.test.ts | 14,871 | 191 | 12 | 33 | 3 | 94486EAC014BAFD8 | 12/12 PASSED |
| 4 | src/renderer/lib/__tests__/ai-view-state.test.ts | 9,337 | 106 | 8 | 16 | 1 | 967F89455C84DD68 | 8/8 PASSED |
| 5 | src/shared/__tests__/ai-selection.test.ts | 12,967 | 154 | 12 | 35 | 2 | 32FF491B92C1798F | 12/12 PASSED |
| 6 | src/shared/__tests__/clip-snapshot.test.ts | 13,197 | 175 | 10 | 26 | 3 | 6AB66A7969A79CE5 | 10/10 PASSED |
| 7 | src/renderer/lib/__tests__/capture-inbox.test.ts | 12,955 | 164 | 10 | 27 | 2 | 1297877F573F8337 | 10/10 PASSED |
| 8 | src/shared/__tests__/batch3-contract-guards.test.ts | 12,244 | 142 | 9 | 18 | 3 | 14B7BCBFCAFAA58D | 9/9 PASSED |
| 合计 | 8 文件 | 118,501 | **1526** | **94** | **256** | 22 | — | 94/94 PASSED |

- **计数口径注记**：test-plan §3 it( 口径 = 行首锚定正则 `/^\s*it\(/gm`；本报告 = indexOf 子串计数——两者逐文件同值（21/12/12/12/10/8/10/9 = 94），合计与 test-plan 登记零漂移。expect( 同口径合计 256 = test-plan §3 登记吻合。
- **绿守护 7 枚终态**（test-plan §5.3）：#1 it1（既有 14 工具零回归）/it17（权限开默认写可用）/it18（关态读可用——只读优先）/it19（桌面侧 related 消费面）/it21（桌面侧 summary 消费面）+ #8 it8（PREFS_VERSION=3 + FRONTMATTER_KEYS 九键序）/it9（五频道命名规范自证）——全绿保持（本轮逐套件实测）。
- **休眠侧终态**：#7 it5（INBOX_TITLE 常量同源——'收件箱'）iter-5 建件后**激活绿**（iter-5 笔记 §2 it5 PASSED）；#3 it7/it8 真实 env oracle 见 §7.4 登记。

---

## 4. EARS 追溯（spec §9 条款 → 测试例映射）

锚点口径：条款行号 = `deliverables/expert-team-20/docs/spec.md` §9（批次级 L180-L183；C94 L197 / C95 L198 / C96 L199 / C109 L200 / C102 L201）；映射明细消费 test-plan §4 表 + 各迭代笔记终态；「覆盖」= 有自动化用例钉死且终态绿；渲染/交互面缺口归 rig（§8）。

### 4.1 批次级通用 EARS（spec §9 L180-L183）

| 条款 | 映射 | 状态 |
|---|---|---|
| typecheck + npm test 全量通过；受保护基线零弱化；计数以当轮实跑为准 | 本报告 §2 全链守恒 + 复跑 JSON 亲验（§2.1）+ §2.5 受保护面点名 | 覆盖（终态 2116/2116/0 + tc0） |
| UI 渲染字符串 P0-1 正则零命中（图标一律 Icon 组件） | icon-governance 20/20（扫描区 = renderer only——main/ vendoring 零碰撞预检兑现）+ P0 六轮扫描零命中（§6） | 覆盖 |
| 960px 最窄窗口无竖排/溢出/遮挡（rig 双档截图） | 无自动化映射（无 jsdom，渲染层源码级结构断言惯例） | 缺口 → rig 第二波（§8） |
| 新面板键盘全路径（入口/Tab+方向键/高亮/Esc 焦点回还） | 源码级：shortcut-table Esc 序表插位守护（slashMenu 后插位 + aiReplaceConfirm 确认框族相邻）+ shortcuts 131 绿 + C-19 信号源四处同步；交互实测无自动化映射 | 部分覆盖，交互面 → rig（test-plan §7.1 在册） |
| If 用户未配置 AI 端点（批 3 起）：未配置引导态而非报错 + ai-native 5 态（L182） | ai-view-state deriveAiPanelState 8 例（unconfigured 引导 ×2 判别力/loading/错误三分类/aborted 回落/empty 边界/优先级 disjoint/转移链） | 覆盖（数据面）；视觉面 → rig |

### 4.2 C94 MCP 工具面补强（spec L197；iter-1——#1 21/21 绿 = 16 转绿 + 5 守护）

| EARS 条款 | 映射用例 | 状态 |
|---|---|---|
| ①三工具返回与桌面端同源数据（shared 纯函数复用，14→17 工具） | 注册完整性 2 例（既有 14 零回归绿守护 + 17 总数/三新名名单）+ get_related 6 例（schema 必填/维度成员 C=6·T=4·B=3·D=3·E 零候选·A 自身排除三轮实算钉死/oracle 等价 handler===scoreRelated∘buildRelatedIndex/limit=2 top-2/NotFound 中文信封逐字/零写入）+ get_summaries 4 例（形状键集锁/单句 oracle 尾句号剥除实算值/空笔记 degraded/limit 截断）+ get_vault_stats 3 例（四类型键全携含零值/计数实算/零写入）+ 双端同源源码守护 3 例（桌面侧 related/summary 消费面绿 + MCP 侧消费面红承载） | 覆盖（handler 级 oracle 等价；传输层回环 → rig §12 步 4 面，test-plan §7.1 在册） |
| ②读写权限开关关闭写工具 → MCP 端拒写并披露 | 关态拒绝不变量（库零写入 + isError=true + 披露非空）+ 开态默认写可用绿 + 关态读工具仍可用绿（只读优先）；机制链 = CLI 参数传输（ADR-006 实现面：--no-write-tools + ToolContext 装配） | 覆盖（handler 级；真实客户端回环 → rig） |
| ③mcp-tools.test 契约断言与 README 工具清单同步 | mcp-tools L91「14 工具」钉 = 受控① 14→17 三面同步落地（先例族 C49 9→11/C57 11→13/C66 13→14 体例）；README 工具表 7→17 全表 + 写权限说明段 = 受控②落地（EARS-③ 文档面） | 覆盖（两受控点闭环——§5.1） |

### 4.3 C95 AI 问答面板（spec L198 + L182；iter-2——#2/#3/#4 32/32 绿，一次全绿）

| EARS 条款 | 映射用例 | 状态 |
|---|---|---|
| 未配置/未启用呈引导态；首次启用披露「内容将发送至你配置的端点」 | deriveAiPanelState 8 例（#4）——configured/enabled 双非空判别 + 引导态非 error 判别力；披露三层 = 首次启用无对话框 form-hint 常驻（iter-2 偏差登记） | 覆盖（数据面）；交互 → rig |
| 原生 fetch+ReadableStream SSE 自解析流式渲染可取消（零依赖红线） | AiSseParser 10 例（#2）：单完整帧（帧长 22 实算）/跨 chunk 半帧累积（11+11=22）/多行 data 连接/[DONE] 哨兵/CRLF 变体/注释行丢弃/不完整帧零事件/空 feed 幂等/多帧保序——**零真实网络：合成字符串夹具纯函数面承载**；真实 fetch 编排 → rig | 覆盖（纯函数面）；编排 → rig |
| 端点不可达/密钥无效/超时三分类错误 + 重试按钮 | classifyAiError 5 输入映射 + isAiErrorRetryable 五态确定序列 [true,false,true,false,false]（#2） | 覆盖（数据面）；重试按钮交互 → rig |
| 答案附来源笔记引用链接（点击定位 locateIntent 复用）；无来源明示「未检索到库内来源」禁止编造 | formatAiCitations 4 例（#3）：计数等式/noteId/title 透传/empty=false/空源 hint 逐字/禁编造输入集成员判别（虚构 noteId 即红）/锚定形状锁双键 | 覆盖（数据面）；点击定位接线 → rig |
| 密钥 safeStorage 加密存 userData 渲染层永不见真实值 | toAiConfigPublic 3 例（apiKey 恒空串 + hasKey=true + 序列化扫描零命中真实值/空密钥形态）+ resolveAiKeyPatch 三分支（替换/省略=保持/空串=清除——SiyuanConfigPatch 先例）；**真实 safeStorage 行为 → rig/e2e**（测试面到纯函数/接口层为止任务书口径） | 覆盖（纯函数面）；真实加密 → rig |
| RAG top-k 复用检索（同源断言） | buildAiContext 4 例（#3）：topK 缺省 5/钳制边界七点实算表（0→1/-3→1/1→1/5→5/8→8/20→20/25→20）/真实 env oracle（SearchService 直出 hits === ctx.hits 原样）/question 字节级透传 | 覆盖 |
| 对话内容默认会话态不落盘，「存为笔记」仅显式动作 | 纯函数面零落盘（确定性断言 = 会话态不落盘可测前提）；持久化编排/存为笔记动作面 = rig 缺口（test-plan §7.1） | 覆盖（数据面）；编排 → rig |
| D7 插位互斥组 + 禁紫青配色与 sparkle 图标（P0-2 邻接） | 视觉/交互面 = rig 走查（test-plan §7.1）；色彩 token 纪律 = tokens.test 13 绿受保护面；sparkle 禁形引用注释面 advisory 在册（iter-2 §5） | 覆盖（token 面）；视觉 → rig |

### 4.4 C96 AI 选区处理（spec L199；iter-3——#5 12/12 绿，一次全绿）

| EARS 条款 | 映射用例 | 状态 |
|---|---|---|
| 选区触发动作（摘要/扩写/翻译/自定义指令）复用 C95 管线流式处理 | 管线面 = ai:ask mode='selection' 复用（架构师裁定零新频道）；选区解析纯函数 4 例：合法提取实算/无效三重拒绝/零长 no-op/astral code unit 口径判别（U+30EDD 扩展 B 区非 emoji P0 零涉入——len 5/{0,2}→'𰻝'/{1,2}→孤立代理码元钉死） | 覆盖（纯函数面）；流式编排 → rig |
| 落地三态：插入为新笔记/替换选区（必须显式确认）/仅预览 | 确认闸 2 例（replace 未确认 canApply=false+needsConfirm=true/已确认放行；insert-preview 免确认）+ 落地 4 例（preview 零写入字节级原样/insert 零写入原文不变+newNoteContent 新笔记路径反作弊面/replace+confirmed slice 实算/未确认拒绝零写入——disjoint 夹具组） | 覆盖（数据面）；菜单 UI → rig |
| 默认不得改动原文 | 零写入断言面 3 例：SELECTION_LANDING_DEFAULT==='preview' 常量面 + 默认模式应用零写入 + preview/insert 两态字节级原样（反作弊五禁承用——「默认」语义数据面钉死） | 覆盖 |

### 4.5 C109 网页剪藏快照（spec L200；iter-4——#6 10/10 绿）

| EARS 条款 | 映射用例 | 状态 |
|---|---|---|
| 正文级内容存为 Markdown 笔记（含来源链接；媒体本地化复用 C10 管线） | buildClipNote 5 例：七键模型形状锁 lite/正常构造 type=note+meta.url 来源链接+body=markdown/Note 模型合规（id UUID_PATTERN 实核 + ISO 固定时钟注入）/重复剪藏独立草稿（两 id 互异）/渲染输入契约 body===markdown 字节级透传（危险协议 sanitize = url-sanitize 30 绿受保护面引用声明）；**媒体本地化 C10 管线复用 = rig/集成面**（main clip-service 直调 media-service 选型在册） | 覆盖（数据面）；媒体管线 → rig |
| 正文提取失败降级既有 C02 元数据行为并披露、不得丢内容不得报错崩溃 | 降级 2 例：type=link（C02 元数据行为同族）+ url/title 保留 + 披露 body 非空/零抛错异常安全（EARS「不得报错崩溃」）；channel 面 = clip:fetch/clip:save 两 invoke（#8 it2 线名钉 + it7 KbApi/preload 接线守护——iter-4 转绿） | 覆盖（数据面）；提取算法 → rig（§7.2 DOM 层缺口） |
| 首版仅承诺常见文章结构（文案诚实披露） | 文案面 = rig（test-plan §7.1）；数据契约面 = markdown 透传例承载 | 覆盖（契约面）；文案 → rig |

### 4.6 C102 全局收集窗（spec L201；iter-5——#7 10/10 绿）

| EARS 条款 | 映射用例 | 状态 |
|---|---|---|
| 应用非前台可收集（托盘图标与独立小窗——同进程次级 BrowserWindow 单实例锁纪律） | **托盘/窗口行为 = rig 面**（Electron 能力面零 node 单测可承载——test-plan §7.1 在册：Tray 注册/次级窗口/单实例锁/全局快捷键唤起）；收集模型纯函数面 10 例本批承载（提交路径 = store.captureFragment 既有直用——架构师裁定 store.ts:1137 在位亲验零新 IPC 面） | 覆盖（纯函数面）；运行时 → rig 第二波（§7.3） |
| 幂等追加「收件箱」语义（C44 复用）+ 失败保输入 | C44 同源 oracle 4 例：captureLine 等价（'- 09:05 记住这件事' 实算值——格式零漂移）/trim 空 null 同口径/HH:mm 本地时区零填充（23:59 跨零点夹具）/appendCaptureLine 等价（'body\n- 09:05 x' 实算）+ INBOX_TITLE 常量同源绿守护（'收件箱'——iter-5 激活）+ 成功追加（write 注入）+ 失败保输入（write 抛错→ok=false+retained 原文字节级）+ 失败-再成功序列 + 空文本保守面 + 确定性双注入同构 | 覆盖（数据面） |
| If 托盘注册失败，系统必须降级路径+披露（平台差异） | 降级路径 = 快捷键 + C44 Ctrl+J 双兜底（收集能力不中断——iter-5 §5② EARS 兑现）；披露面 = console.error 启动日志（D1 收敛——§7.3）；状态栏一次性 info = 批 3+ 议题 | 覆盖（数据面+路径面）；披露文案 → rig/批 3+ |

### 4.7 覆盖对照结论

- 五特性条款级映射：**C94 ①②③全覆盖；C95 六条款组+L182 全覆盖；C96 三条款全覆盖；C109 三条款全覆盖；C102 三条款全覆盖**——EARS 无反向缺项（test-plan §6-4 断言 ↔ EARS 1:1 对齐）。
- 缺口全部归口：渲染/交互/视觉面 → rig（test-plan §7.1 七行在册）；MCP 传输层回环/真实客户端 → rig/e2e（spec §12 步 4）；真实 safeStorage/持久化编排 → rig/e2e；DOM 提取遍历层 → rig 走查（§7.2）。无一隐瞒项。

---

## 5. 受控点与停线裁决摘要（批 3 全序第九至二十枚共十二枚）

### 5.1 全序受控点十二枚表

| 全序 | 迭代 | 受控点 | 变更内容 | 依据 | 零弱化自证 | 裁决链 |
|---|---|---|---|---|---|---|
| 九 | iter-1 | mcp-tools 14→17 三面同步 | describe/it/expect 三面同步（三新工具增量） | 任务书预登记 + 先例族 C49 9→11/C57 11→13/C66 13→14 体例（L42） | 断言仍精确计数零弱化；it( 1/expect( 2 计数不变 | 任务书预授权 |
| 十 | iter-1 | README 工具表 7→17 | 全表 + 写权限说明段（EARS-③ 文档面；三新工具名实测在位） | 任务书预登记（L42 ⑧） | 既有 7 行逐字 | 任务书预授权 |
| 十一 | iter-1 | mcp-custom-attrs L124 工具数钉 14→17 | 单行级机械钉修正（toBe(14)→toBe(17)） | **停线裁决**——钉消息自证「spec §5：批 3 才 14→17」（L42 ④） | 行数零增量（126）；it/expect 计数零漂移（4/13）；动态面零触 | **停线裁决**（钉碰撞模板第一实例——L42） |
| 十二 | iter-1 | settings-search L70 行数钉 27→28 | 单行级机械钉修正（toHaveLength(27)→28——SETTINGS_ROWS 随批同步） | **停线裁决**——钉消息自证「DESIGN §2.8 随批同步」（L42 ④） | 行数零增量（78）；it/expect 零漂移（11/21）；动态面零触 | **停线裁决**（钉碰撞模板第二实例——L42） |
| 十三 | iter-2 | batch1-contract-guards 推送钉 7→8 | expected 集合 +AiStream + 计数文案（「批 1 新增推送频道必须先更新本守护」自证条款首次消费） | 任务书 §五.4 条件面 + spec L103 第 8 条推送频道声明（L43 ⑤） | 计数随实增语义不变 | 任务书预授权 |
| 十四 | iter-2 | bulk-pdf-plan 39→40 | ai.ask 动作（describe 标题唯一增量前插 + it 标题 =40 + toHaveLength(40)） | 任务书预登记 + DESIGN §2.7 强制行（L43 ⑤） | toHaveLength(40) 精确计数；has40 true/39=progression 注释历史面（L43 ⑤） | 任务书预授权 |
| 十五 | iter-2 | icon-governance 名单 29→30 | message-square 一枚（IG_MS=3 登记；Lucide ISC 官方源实抓单 path + Tabler message 404 核验在册） | 任务书预登记 + 设计师裁定批准（≤5 预算 vendoring 三行来源注释体例——L41/L43 ⑤） | 名单计数 29→30 随批同步（L43 ③） | 任务书预授权 |
| 十六/十七 | iter-2 | settings 三钉（settings-search 行数钉 28→32 + 分区清单钉九→十分区 + settings-dialog divider 钉 7→8） | 三处单行级机械钉（「AI 问答」按实现实际首现序插 'MCP 服务' 后） | **停线裁决**——任务书 §五.4 预登记条件面 + 钉消息自证随批同步条款逐钉亲读（L43 ④） | 行数零增量（78/91）；it/expect 零漂移（11/21、10/26）；宽容形不加亦绿（可选增强不采纳活证） | **停线裁决**（钉碰撞模板第二实例延展——三钉；L43） |
| 十八 | iter-3 | shortcuts overlayOpen 计数钉 18→19 | 单处单行级修正（toBe(18)→toBe(19) + 布尔名单 + 第十八枚体例注释；clipDialog 归 iter-4 前瞻） | **停线裁决**——钉消息自带「批 3 受控同步」预登记条款（L44 ④） | 行数零增量（2014）；it=131/expect=460 零漂移；旧值碎片零残留；L1142-1143 成员断言与 L1146-1147 负向钉零触 | **停线裁决**（钉碰撞模板第三实例——「表达式析取计数」机制族首覆盖；L44） |
| 十九 | iter-4 | shortcuts overlayOpen 19→20（四处面） | 预裁决最小 diff（isClipDialogOpen 第 20 项成员——L1128 标题 C73→C96→C109 史链保留 + L1145 注释在册） | 两枚预裁决（L46 ④——「钉消息自带随批同步条款自证=受控点第十九枚裁定依据」） | 行数零增量（2014）；it 131/expect 460 零漂移；toBe(19)+布尔名单 19 项零残留 | 预裁决字节级全符（零二轮待批） |
| 二十 | iter-4 | bulk-pdf-plan 40→41（三处面） | clip.open 动作（toHaveLength(40)→(41) + describe/it 标题 + L57 注释；commands.ts clip.open 定义 verbatim 亲读） | 两枚预裁决（L46 ⑤——任务书 §5 预登记 + §6.5 定稿） | 行数零增量（59）；it 7/expect 10 零漂移；旧值 toHaveLength(40) 全文检索零残留 | 预裁决字节级全符（零二轮待批） |

### 5.2 停线裁决链三实例（协议五步链同构——上报→亲验→裁决→执行→重收敛）

1. **iter-1 两钉**（受控③④ = 全序十一/十二）：预登记外钉碰撞两枚（mcp-custom-attrs L124 工具数钉/settings-search L70 行数钉）——施工代理零触登记 + 行级证据 + 最小修正建议案 → 编排者行级亲验（测试原文 L123-125/L58-78 亲读 + JSON 失败谱系 + spec L120 grep 在册）→ 批准单行级修正 → 修后 sha16 双全等（2CE78773/49C5E3DA）/旧值零残留/计数零漂移/行数零增量/定向 15/15 全绿 + 停线条款未触发。**教训第 6 枚登记**（「预登记外钉碰撞」族首枚——钉消息自带随批同步条款 = 裁定依据模板，批 3 后续迭代援引口径）。
2. **iter-2 三钉**（受控④⑤ = 全序十六/十七）：settings 钉碰撞三处（行数钉/分区清单钉/divider 计数钉）——任务书 §五.4 条件面「设置 ai 段行→SETTINGS_ROWS/分区清单钉随批同步」预登记面 → 编排者行级亲验三锚坐实钉消息自证条款（L88 divider 钉编排者本会话亲读）→ 批准选项 A → 修后字节级核验（批准 diff 逐字落地/行数零增量/计数零漂移/旧值零残留/宽容族零触）。**钉碰撞模板第二实例**（分区清单/divider 计数面首覆盖）+「可选增强不采纳」口径在册。
3. **iter-3 一钉**（受控⑱ = 全序十八）：shortcuts overlayOpen 计数钉 18——任务书 §五条件面预登记面 → 编排者行级亲验五锚（测试原文 L1126-1147 亲读 + JSON 失败谱 + App.tsx overlayOpen 表达式实况坐实）→ 批准单处单行级修正 → 修后字节级核验（sha16=6EC2FE1B09B0B2A9 与批准一致/2014 行零增量/it=131/expect=460 零漂移/旧值碎片零残留/新值在位/成员断言与负向钉零触）。**钉碰撞模板第三实例**（「表达式析取计数」机制族首覆盖）。

### 5.3 可选增强不采纳两实例（裁决口径——新造断言内容属 QA 编写面，批 2 L110 死断言裁决原则同构）

- **iter-2**（§11.1）：settings 钉修正中「sectionVisible toContain + ids 清单追加四 ai id」= 可选一致性项——**编排者裁决不采纳**（新造断言内容属 QA 测试编写面，超出最小受控修正授权；该钉宽容形不加亦绿——L84-86 未动 = 活证）。
- **iter-3**（§11）：shortcuts 钉修正中「aiReplaceConfirm 成员断言追加」= 同类可选项——**不采纳**（L44 ④在册——批 2 L110 先例纪律同构）。

### 5.4 零受控轮登记（预防性核验——非沉默形态）

- **iter-3g 零受控**（批 3 首个全净迭代——L45）：测试体零编辑红线全程兑现——预检三族碰撞零（116 测试文件×6 关键行文本族 b3i3g-prescan.js 零命中）→ 停线协议零触发；施工窗 21:20:15-21:20:22 内 116 测试文件零触碰实测（filestats 窗分类：窗内 6 测试文件 mtime 全属 iter-2/iter-3 受控窗归属，DECISION-LOG L42-L44 在册）。
- **iter-5 零受控**（收官轮——L47）：零钉碰撞零停线零 stray——预检面逐项核验全数通过（icon-governance 20 绿扫描区 renderer only 结构性零碰撞/guards it3 频道 89 绿/shortcuts.test App.tsx 钉死串 5 枚全保留/video-task-indicator 钉死行逐字/tokens 13 绿/ipc-contract 59 绿）；反作弊五禁零违例。

---

## 6. P0 门禁结果（各轮扫描 + 元引用判例族）

### 6.1 各轮扫描清单（源：DECISION-LOG L41-L47 + 各笔记 §5）

| 轮次 | 扫描面 | 结果与裁定 |
|---|---|---|
| Phase 2 设计门禁（L41） | 架构师线 system-design 625 行/105,117B + 设计师线 DESIGN 844 行/design-tokens 两件套 + QA 线八测试文件 1526 行 + test-plan 248 行 | 六模式零命中（QA 线八文件全零 + test-plan ✓ 记号 L178 元引用判例族放行） |
| iter-1（L42 ⑤） | 13 源文件 | 全 CLEAN；命中 = ITERATION-NOTES ✓/★ 算术记号（元引用判例族）+ README 目录节 ★ 两处（L18/L22 = iter-1 披露既有面登记非本轮引入——判例放行 + advisory 归收官治理轮可选清理登记） |
| iter-2（L43 ⑥） | 29 源文件 | 全 CLEAN 零命中；唯一命中 = 笔记 ✓/★ 算术记号（sparkle ×1 = icon-paths-core 禁形引用注释面 advisory——代理侧同口径在册） |
| iter-3（L44 ⑤） | 快照 12 文件扫描 11 源文件 | 全 CLEAN 零命中；唯一命中 = 笔记 ✓ 算术记号 36 处（元引用判例族放行） |
| iter-3g（L45 ⑤） | 快照 6 文件扫描源 5 文件 | 全 CLEAN 零命中；唯一命中 = 笔记 ✓ 算术记号 5 处 |
| iter-4（L46 ⑦） | 快照 18 文件扫描源 17 文件 | 全 CLEAN 零命中；唯一命中 = 笔记 ✓ 6 处 |
| iter-5（L47 ⑤） | 快照 9 文件源 8 文件 | 全 CLEAN 零命中（tray-icon base64 二进制面零 emoji 零紫粉；U+0D9488 非紫粉六色族）；唯一命中 = 笔记 ✓ 4 处 |

施工侧六模式自检（各笔记 §5 登记，raw 含注释面加严口径）：iter-1 12 文件零真命中（4 甄别 = SettingsDialog debounce 子串误报 ×2 既有行 + README ★ ×2）/iter-2 29 文件（3 甄别 = DEBOUNCE 子串误报 ×3 + sparkle 禁形引用注释 ×1）/iter-3g 5 文件 + 全局钉面扫描 116 测试文件×6 关键行零命中/iter-4 17 文件/iter-5 purity-scan **68/68/0**（P0 七文件零命中 + css 增量零 hex/rgb + 纯度三面 + index.ts 增量 14≤40 + 测试面 mtime 零编辑自验）。

### 6.2 三裁定口径（判例族登记）

1. **过程文档元引用判例族**：笔记/报告对账表算术记号（✓/✗/★）= 过程文档元引用非产品码面字形——放行判例链：批 1 iter-4 笔记 L13-22 先例 → 批 2 七轮 → 批 3 各轮笔记 ✓/★ 同构放行（L42-L47 逐轮在册）。本报告自身沿用同口径（交付消息附六模式自检）。
2. **禁形引用注释口径**：sparkle 字面 ×1（icon-paths-core message-square 条目「禁 sparkle/魔法棒陈词形——uiux §4.10 特别条款」）= 禁形引用注释面非使用面——advisory 不纳命中（iter-2 §5 登记；本批新增形 message-square = 对话语义形非陈词形）。
3. **工具面簿记披露口径**：P0-6 首跑脚本误报 ×14（单行块注释误报——脚本修正后复跑全 CLEAN，test-plan §6-1④）+ iter-3g 披露「agent 自报施工窗尾 21:20:22 UTC vs 实测 21:20:45（+23s 差——簿记面）」（L45 ③）——工具缺陷如实披露不掩盖，与批 2 debounce 误报登记族同纪律。

### 6.3 批 3 终态 P0 面

六轮扫描源文件全 CLEAN（iter-1 13 文件/iter-2 29/iter-3 11/iter-3g 5/iter-4 17/iter-5 8——唯一命中全数归笔记 ✓/★ 元引用判例族与既有甄别面）；本报告落盘后 P0 六模式自检（emoji/裸 hex/裸 rgba/渐变全族/紫粉/模板味）于交付消息登记。

---

## 7. Advisory 与缺口登记（如实收编——禁掩盖）

### 7.1 iter-3g advisory 四枚（A1-A4——新覆盖缺口 = QA 编写面，归 Phase 4 QA 轮或批 4 承接；L45 ⑩在册）

- **A1 stripSnippetMarks 新函数断言零**：preview-text.test 21 例本轮零触碰——四族正反例/混合/空串/族序依赖夹具宜由 QA 编写面增补（桌面推演 24 例可作素材源）。
- **A2 单源化 import 面断言零**：BUILTIN_DESCRIPTIONS/customSummary 迁出后行为零变化由既有 templates 17 + template-slash 14 案绿自证；新断言面归 QA。
- **A3 搜索行剥离消费点结构断言**：item-list 族既有钉面不覆盖 ItemList :566 stripSnippetMarks 调用形态——钉面扩展须走编排者授权链，禁自改测试体。
- **A4 共享常量单口径治理登记**：LINK_SYNTAX_RE_G/INLINE_CODE_RE——后续变更须引用常量零内联复制；测试面无常量名钉，属治理纪律登记非断言缺口。

### 7.2 iter-4 DOM 遍历层测试缺口（D11——L46 披露在册）

vitest node 环境无 DOMParser——**clip-extract = rig/人工走查面**（test-plan 体例缺口登记非施工阻塞；C109 链路 §12 端到端锚点承载）；序列化层 node 单测面 = clip-snapshot 10 例契约（QA 编写面）。

### 7.3 iter-5 运行时面 + D1/D2 裁定登记（L47 ⑧在册——编排者核定 DESIGN 原文亲验属实）

- **Tray/globalShortcut 运行时 = rig 走查面**（iter-5 §6⑧）：vitest node 环境零 Tray——capture-inbox 10 例 = 纯函数/逻辑面；Tray 注册/次级窗口/单实例锁/全局快捷键唤起 = 批 3 Phase 4 rig 第二波核验（capture-inbox.test 头注 §7 缺口登记口径承接）。
- **D1 降级披露收敛（console.error 面）**：任务书「主窗在位→状态栏披露」在零新频道硬约束下结构性不可达（8 推送频道皆强类型 + kb:changed whenReady 订阅时序竞态必丢——iter-5 §5② 根因）→ console.error 启动日志面收敛 + 批 3+ 议题登记；EARS「降级路径+披露」仍兑现（快捷键 + C44 Ctrl+J 双兜底实证）。
- **D2 四处任务书面 vs DESIGN 分歧登记（批 3+ 议题）**：结构参数按 system-design §5.2/§5.3 + 任务书同源权威执行（菜单三项 vs DESIGN §5.1 四项/Esc=关窗 destroy 弃草稿 vs §5.3 hide 保草稿/Enter 提交+Shift+Enter 换行 vs Ctrl+Enter/窗口参数 skipTaskbar+resizable:false vs alwaysOnTop+min+resizable:true）——DESIGN 独有语义四项全登记批 3+ 议题；rig Phase 4 第二波走查面承载视觉/UX 核验（若显问题→批 4 收敛轮处置）。

### 7.4 ai-answer it7/it8 真实 env oracle 面（休眠侧登记 → 激活态披露）

test-plan D-5 登记其红相位休眠侧（「oracle 对象 = 既有 SearchService，绿性依赖未建 buildAiContext」）；**iter-2 建件后激活 12/12 全绿含 it7/it8**（真实 env 检索面：createTestEnv + SearchService 夹具直调——零网络零真实库非弱化红线，iter-2 §0/§142 在册）。当前终态为**激活绿**，但其绿性耦合既有 SearchService 实现面——SearchService 行为变更将随之红（已知耦合面登记，非缺口非掩盖）。

### 7.5 批 2 遗留 advisory 承接状态（如实登记——批 3 零承接）

批 2 报告 §7 三项处置建议（L110 死断言最小修正案/五文件四闸头注逐字扩展/CSS 扫描域治理）经 test-plan §5.2 预登记为受控点候选，但**批 3 施工序未承接**——iter-3g 治理搭载仅 C-17 + 4a 两枚（DECISION-LOG L41 裁定范围），批 3 全序受控点十二枚零涉及三项。**如实登记为「批 3 零承接遗留项」**，归批 4+ 或编排者台账（授权通道 = 编排者受控点；测试文件属受保护面，扩展须授权）。

### 7.6 批 3+ 议题登记面（iter-5 §6⑥ 六项 + 治理面）

① 主窗关闭最小化到托盘常驻（window-all-closed 与收集窗并存交互后果：收集窗在位时主窗关闭不触发退出——应用经托盘常驻，用户经托盘「退出」收尾）；② 全局快捷键自定义配置面；③ 收集窗位置/大小持久化；④ 收集窗笔记列表/历史面（长驻隐藏窗 + 外部收件箱变更 = 陈旧列表边缘——mtime 乐观锁 + NotFound catch 保输入兜底）；⑤ 状态栏降级披露频道面（需频道或时序面设计——编排者授权通道）；⑥ alwaysOnTop 置顶/min 尺寸/草稿 hide 保留/托盘四项菜单扩展（D2 分歧面承接）。治理面：palette 批 4 >3 动作分组折叠评审预警（41 顶格——system-design L662）+ HeadingInfo lineIndex 迁移轮（批 4+ 五步预登记——L41 裁定批 3 不排期零消费方核验）+ 双源漂移两枚升级路径在册。

---

## 8. 风险与遗留项（rig 第二波/批 4 交接）

### 8.1 rig 第二波走查（DECISION-LOG L47 派发在册——待打包产物）

AI 面板五态/选区三态/剪藏五区/收集窗+Tray/C-18 快捷键核验（Ctrl+Alt+J 系统级占用面）。test-plan §7.1 七行缺口全数在册：C95 视觉面（5 态样式/流式渲染滚动/来源引用点击定位/重试按钮/960px 窄窗/暗色双底/键盘全路径/D7 插位互斥组/禁紫青 sparkle/首次启用披露交互）、safeStorage 真实加密行为、会话态持久化编排、C96 选区菜单 UI + MarkdownEditor 选区事件接线、C109 fetch 编排（用户显式触发）+ 正文提取算法 + 媒体本地化 + clip:save 落笔记 IPC 编排 + 状态栏披露文案、C102 托盘注册 + 次级 BrowserWindow + 单实例锁 + 全局快捷键唤起 + 收集窗小窗 UI、C94 MCP 双端同源回环真实客户端（spec §12 步 4：node dist-mcp/bin.js stdio 起服务 + 真实 MCP 客户端调用三工具 + 权限开关关写拒写回环 + 双端读写一致）。本报告覆盖面 = 自动化测试面（vitest 全量 + 台账守恒 + EARS 条款级映射 + 反作弊门 + 受控链）；视觉/交互/实库行为不在本报告裁决范围（批 1/批 2 报告同口径声明）。

### 8.2 批 4 议题面

| 项 | 出处 | 登记状态 |
|---|---|---|
| C100 全渲染暴露/虚拟滚动先行 | spec §9 C102-L202 + DESIGN（批 2 报告 §9.3 承接） | 预登记在册——批 4 C100 专项 |
| HeadingInfo lineIndex 迁移 | iter-4 §3-①（批 3 不排期裁定——L41）+ 迁移轮五步预登记 | OPEN（批 4+） |
| 双源漂移两枚（BUILTIN_DESCRIPTIONS 4a 已单源化——iter-3g 落地；normalizeHeadingText 双侧归一细化） | OPEN-DECISIONS L20 Resolution + iter-3g §1 | 升级路径在册（迁移轮若落地一并处置建议） |
| 万级库检索 <1s 验收线 | DESIGN L233（search-service.ts:141-149 既有口径零退化） | rig/e2e 第二波 + 批 4 C100 实测面 |
| 批 3 零承接遗留三项（§7.5） | 本报告 §7.5 | 归批 4+ 或编排者台账 |

---

## 9. 批 3 全绿点声明

**批 3 全绿点达成**（iter-5 笔记 §0 声明消费 + 本报告门禁 JSON 独立复核成立）：**116 文件/2116 收集/2116 过/0 败/0 收集失败/0 pending/0 todo + typecheck 0 + 受保护绿面全数点名实证 + RED 区零 + 收集失败零**——Phase 4 派发条件 met（QA 测试报告〔本报告〕+ v0.19.0 打包 + rig 第二波走查清单 + Cognee 批末沉淀归编排者；六迭代零 git 操作零打包零升版合规在案）。

受保护绿面终态逐族点名（iter-5 §2 定向九族 476/476/0 消费 + 本轮复跑全量 116 套件全绿）：siyuan 族 192（client 23 + convert 43 + engine 48 + planner 67 + store 11；另 siyuan-sync-manager 17 独立套件绿）/ note-service 30 / mcp-tools 56（17 钉案绿）/ shortcuts 131 / ipc-contract 59 / batch1-contract-guards 10 / batch3-contract-guards 9 / icon-governance 20 / tokens 13 / quick-capture 10 / preview-text 21 / templates 17 / template-slash 14 / item-list 族 4+4 / bulk-pdf-plan 7 / bulk-action-bar 7 / prefs-service 65 / prefs-view-state 8 / history-service 24 / draft-guard 8 / search-syntax 62 / headings 34 / related-notes 20 / url-sanitize 30 / summary 24（另 summary-service 14）/ frontmatter-custom 20 / config-store 73 / settings-dialog 10 / settings-search 11 / mcp-custom-attrs 4 / main 十件 214（backup-schedule-config 13/backup-scheduler 24/bulk-manager 31/config-store 73/mcp-command 5/pdf-export 13/process-tree 12/siyuan-sync-manager 17/video-fetcher 17/window-bounds 9）等——全数绿态零弱化。

---

## RoleVerdict（回传编排者）

- **verdict**：IS_PASS（批 3 测试面放行 + 全绿点确认）
- **blocking**：0 项（批 3 全序受控点十二枚全数授权闭环：iter-1 四枚/iter-2 五枚/iter-3 一枚/iter-4 两枚预裁决——停线裁决链三实例 iter-1 两钉/iter-2 三钉/iter-3 一钉全链收敛 §5；iter-3g/iter-5 零受控预防性核验 §5.4；本轮复跑零偏离零停线）
- **advisory**：如实收编清单——iter-3g A1-A4 四枚（§7.1）/iter-4 DOM 层 rig 缺口 D11（§7.2）/iter-5 Tray 运行时 rig 面 + D1/D2 裁定（§7.3）/ai-answer it7/it8 真实 env oracle 耦合面（§7.4）/批 2 遗留三项批 3 零承接登记（§7.5）/批 3+ 议题六项 + 治理面（§7.6）
- **evidence**：
  - 复跑实测：vitest-b3p4.json node 解析——success=true/2116/2116/0/pending 0/todo 0/testResults.length=116/八文件逐套件全 PASSED/nonGreen=0/zeroTest=0（§2.1）；tsc-b3p4.txt 零诊断（仅 npm notice 两行）
  - 守恒表：§2.3 七等式实算闭合（收集 2052→2084→2096→2106→2116；通过 2029→2045→2081→2093→2106→2116；typecheck 9→9→4→3→3→1→0）
  - 八文件面核验：§3 表（行数 445/149/191/154/175/106/164/142=1526；it 21/12/12/12/10/8/10/9=94；expect 67/34/33/35/26/16/27/18=256——test-plan §3 逐项吻合 + sha16 八枚）
  - EARS 对照：§4（五特性条款级映射闭环——C94/C95/C96/C109/C102 全覆盖 + 批次级五行；缺口归 rig/批 4 在册）
  - 受控全链：§5（十二枚逐枚变更/依据/零弱化/裁决链 + 停线三实例 + 可选增强不采纳两实例 + 零受控轮登记）
  - P0 扫描：§6（七轮清单 + 三裁定口径 + 误报甄别归堆）
  - advisory：§7（七面如实收编——A1-A4/D11/D1/D2/oracle 耦合/批 2 遗留承接状态/批 3+ 议题）
  - 全绿点声明：§9（iter-5 §0 素材消费 + 本报告复跑独立复核互证 + 受保护绿面全数点名）
  - 报告落盘：`E:\workspace\商城\knowledge-base\deliverables\expert-team-20\batch3\test-report.md`（行数/字节/SHA256 见交付消息，UTF8 口径）