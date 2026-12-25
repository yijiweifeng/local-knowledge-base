# 批 4（v0.20.0）QA 测试报告 — expert-team-20

- 报告代理：QA 测试报告代理（批 4 Phase 4 波次一测试报告编写面——**纯报告产物轮：本轮源码/测试/快照/笔记/DECISION-LOG/spec/设计文档/根守卫零改动**；需要修正建议时写入本报告「处置建议」面，归编排者授权后续受控点执行）
- 日期：2026-12-24 ｜ 仓库：`E:\workspace\商城\knowledge-base` ｜ 批次：Phase 4 批 4 收官（施工序 iter-1g→iter-1→iter-2→iter-3→iter-4→iter-5→iter-5g 七迭代全完成——DECISION-LOG L49 施工序定稿 + L51-L57 逐轮门禁核验 PASS 在册）
- 特性面：v0.20.0「工作区与收官（装机版）」（spec §2 批 4 表 L50 / PRD §7 L235 / test-plan 标题——**任务书「智能与收集」记名为批 3 v0.19.0 主题，本报告以权威文档面为口径，差异登记 §9 advisory-1**）五特性 = C100 大库性能（虚拟滚动先行）/ C99 多标签页与分屏 / C101 周度回顾视图 / C105 闪卡与间隔重复 / C106 笔记加密（单篇级）+ 治理两面（iter-1g = P1-1 C96 修复 + C102 affordance 微行；iter-5g = P2 收敛轮三项）
- 数据口径：**一切数字消费自当轮复跑 JSON + 八测试文件实读统计 + 七迭代笔记 §0 + DECISION-LOG L49-L57 + test-plan（§10 现态权威面），双源可溯不新造数字**——门禁 JSON 一件（`C:\Users\87110\AppData\Local\Temp\expert-team20-gate\vitest-b4p4.json`）本轮 node 解析亲验（§1.3）；tsc 输出件（`tsc-b4p4.txt`）本轮实跑零诊断；轨迹链八 JSON 点本轮解析互证（§1.2）；桌面推演七脚本本轮重跑实测（§6）
- 环境口径：Windows cmd.exe + `set "PATH=C:\Users\87110\.zcode\devshim;%PATH%"`（node v24.21.0 devshim 三件套；便携 node `E:\tool\node-v26\node-v26.15.1-win-x64` 前缀替代方案 L52 ⑧ 在册）；vitest ^2.1.9；行数/哈希核验一律 UTF8（node fs split 口径）/SHA256（Get-FileHash 与 node crypto 双通道互证惯例）
- 约束兑现：仓库源码与测试文件零改动（只读核验 + 本报告落盘——本轮 src 零变更 mtime 自证：iter-5g 足迹四文件 09:33:23-09:33:32 后全 src 零新变更；八 QA 测试文件 mtime 08:21:26-08:30:02 与 L50 ⑥ 登记窗逐字节全等 = 本轮零测试面触碰实证）；git 零操作（仓库非 git——mtime 自证口径）；package.json/CHANGELOG 本轮零触（mtime 10:05:16 = 打包并行线 v0.20.0 升版面——波次一 = QA 测试报告 + v0.20.0 打包两线并行，零文件交集零冲突；本轮复跑窗 package.json 读数 0.19.0 为升版前态，版本字段零测试断言面零影响）；**足迹 = 本报告 1 文件新增，零 stray**（scratch 脚本全落仓外：`E:\workspace\笔记本知识库\_scratch-b4` + Temp\expert-team20-gate）
- **零真实网络口径（引用注明）**：vitest 面全 mock/注入端点——八测试文件零 fetch 零端点零端口监听（test-plan §6 批 3 纪律承用 + 批 4 加严）；C106 crypto = node:crypto 本地纯计算真实 API 零网络；C105 srs = 纯函数零 IO + fixtures 临时库（createTestEnv os.tmpdir 隔离）；思源排除面 = 源码级 canary（#8 it7）零真实同步；C100/C99/C101 纯函数零 IO；真实库 E:\tool\zsk\data 与 E:\tool\zsk 零触碰
- P0 纪律：本报告算术记号 ✓ 按过程文档元引用口径允许（判例族：批 1 iter-4 笔记 → 批 2 七轮 → 批 3 各轮 → 批 4 各轮笔记 DECISION-LOG L49-L57 逐轮在册；test-plan §6-6 U+2713 落 P01 命中区判例族裁定同构）；产品码面字形字面量零（码位引用一律 U+ 记法）/紫粉渐变零/bounce 零/Lorem 零/glob 字面量零——六模式自检见交付消息

---

## 0. 概览（verdict IS_PASS）

- **verdict：IS_PASS**（批 4 测试面放行 + 全绿点确认）
- **一句话依据**：当轮独立复跑 **124 文件 / 2200 收集 / 2200 过 / 0 败 / 0 pending / 0 todo + typecheck 0（零诊断 CLEAN）**——与 iter-5 门禁台账精确一致零偏离（iter-5/iter-5g 代理侧 JSON + 本报告轮 gate JSON 三点互证，§1.2/§1.3）；八 QA 测试文件 84 例逐套件全绿（§2.3）；批 4 全序受控点全数登记、零停线（§4）；受保护基线点名四族零弱化实证（§5）；桌面推演七脚本 214 断言本轮重跑 0 FAIL 全符登记（§6）；零停线零 stray（§9）。
- **批 4 范围**：v0.20.0「工作区与收官（装机版）」——4 批 × 5 迭代全周期唯一装机授权面（spec L6「仅 v0.20.0 装机」用户既定裁定）；五特性施工序 iter-1g(P1-1+affordance 微行)→iter-1 C100→iter-2 C99→iter-3 C101→iter-4 C105→iter-5 C106→iter-5g(P2 收敛轮) 七迭代全交付（L49 定稿 + L51-L57 逐轮门禁 PASS）。
- **台账终态**：**2200 收集 / 2200 过 / 0 败 / 0 pending / 0 todo + tc0**（124 测试文件恒定）——批 4 起点 2134/2118/16+tc29 → 终态全链守恒闭合（§1.2/§1.4：+84 例 = 18 收集侧转绿 + 66 收集失败侧消解转绿）。
- **五特性口径登记（任务书差异披露）**：任务书 §0「五特性（C100/C102/C101/C105/C106）」中 C102（全局收集窗）为批 3 v0.19.0 已交付特性（spec §9 L201）——本批 C102 仅 affordance 微行搭载面（iter-1g CaptureWindow.tsx L100 一行文案，D2#3 建议消费双批准）；批 4 五特性以 spec §2 批 4 表①-⑤ / PRD §7 L235 / test-plan §4 为权威 = **C100/C99/C101/C105/C106**（DECISION-LOG L56「五特性 C100/C102/C101/C105/C106」表述同族口径差异——L49 施工序 iter-2 C99 与 L53 iter-2 标题「C99 多标签分屏」互证；本报告以 C99 为口径，差异如实登记 §9 advisory-2）。

### 0.1 七迭代交付总览

| 迭代 | 特性/治理面 | 交付要点 | 台账轨迹 | 足迹 |
|---|---|---|---|---|
| iter-1g | P1-1 修复 + C102 affordance 微行 | selection-ai.ts 焦点保持守卫（customInstructionInputHoldsFocus 单点无状态判定）+ CaptureWindow.tsx L100 文案「收集内容将追加到收件箱笔记 · Enter 收集」 | 2134/2118/16+tc29 不变（零回归轮） | 恰 2 文件 |
| iter-1 | C100 大库性能 | virtual-list.ts computeWindow 80L + viewer-chunk.ts chunkBodyByBlocks 83L + constants VIRTUAL_OVERSCAN=5 | 2150/2134/16+tc27（16 例转绿） | 恰 3 文件 |
| iter-2 | C99 多标签分屏 | tab-state.ts 六纯函数 164L + PREFS_VERSION 3→4 + prefs-service v3→v4 迁移分支 | 2157/2148/9+tc10（14 例转绿） | 恰 8 文件（含受控双钉） |
| iter-3 | C101 周度回顾 | weekly-stats.ts 两纯函数 109L + ListViewMode+=weekly + view.weekly palette | 2166/2157/9+tc9（9 例转绿） | 恰 4 文件（含受控 1） |
| iter-4 | C105 闪卡 | srs.ts 262L EF 先行序 + srs-service.ts 218L 侧车 + MCP 第 18 工具 + view.review palette | 2190/2184/6+tc1（27 例转绿 = 24+三钉「或更优」） | 16 文件（含受控五钉） |
| iter-5 | C106 加密（收官） | note-crypto.ts 168L 三纯函数 + NoteService 钩子 + 思源排除三件套 + IPC 双频道 + overlayOpen 20→21 + note.encrypt palette 44 顶格 | **2200/2200/0+tc0（16 例转绿 = 10+六钉「或更优」）——批 4 全绿点** | 16 文件（含受控三钉） |
| iter-5g | P2 收敛轮 | P2-1 sectionMatchKey 归一化（MCP 分区头 7→8）+ P2-3 LinkCollector title 逐字 + P2-4 heading 族扩展 | 2200/2200/0+tc0 维持（零漂移） | 恰 4 文件 |

---

## 1. 测试基线（起点 → 终态 · 七迭代台账轨迹）

### 1.1 起点基线（批 3 收官现态复核 + 红相位落仓）

- **批 3 收官现态复核成立**：116 文件/2116 例全绿 + tc0（test-plan §1，gate vitest-b4p2-baseline.json——DECISION-LOG L48 全绿点 2116/2116/0+tc0 吻合；受保护面登记：批 3 八新测试文件 + 全部 108 基线既有测试入受保护清单零编辑纪律）。
- **红相位 Phase 1 初版**（test-plan §1-§3）：八新测试文件 84 例先写——124 文件/2134 收集 = 2119 过（2116 基线 + 3 新增绿守护）+ 15 败（预期红：prefs-split-layout 6 + batch4-contract-guards 9）+ 6 套件收集失败 66 例；typecheck 噪声 26 = TS2307×6+TS2353×6+TS2339×8+TS7006×6（§2.2 逐族预登记——偏离如实上报：非纯 TS2307 系代码形态差异非纪律偏离）。
- **Phase 2 受控更新（第二十一枚）重落仓**（test-plan §10.5，vitest-b4p2r.json）：**2134 收集/2118 过/16 败+tc29 = 批 4 施工起点（任务书口径）**——红形态 Phase 1 绿3/红15 → 绿2/红16（it11 PREFS 3→4 bump 目标绿→红如实披露零修饰）；本轮 node 解析亲验（124 文件/nonGreen 8/zeroTest 6/2134=2118+16 守恒——登记全符）。

### 1.2 七迭代台账轨迹（DECISION-LOG L50-L57 + 七笔记 §0 + JSON 链八点核验——本轮逐件 node 解析）

| 阶段 | 文件 | 收集 | 通过 | 失败 | 收集失败 | typecheck | RED 区构成 | JSON 证据（本轮解析） |
|---|---|---|---|---|---|---|---|---|
| Phase 2 受控重落仓（b4p2r） | 124 | 2134 | 2118 | 16 | 6 套件 66 例 | 29 | prefs 6 + guards 10（绿 2：it10/it12） | gate vitest-b4p2r.json ✓ |
| iter-1g（零回归轮） | 124 | 2134 | 2118 | 16 | 6 套件 66 例 | 29 | 同（零漂移） | 代理自报（笔记 §0 当轮实跑 8.87s；gate 无 JSON——L51 披露口径一致） |
| iter-1（C100） | 124 | 2150 | 2134 | 16 | 5 套件 | 27 | 同（谱系零新增） | gate vitest-b4i1.json ✓（npm notice 污染前缀剥离解析——坑登记 §6） |
| iter-2（C99） | 124 | 2157 | 2148 | 9 | 4 套件 | 10 | guards it1-it9 唯余 | gate vitest-b4i2-final.json ✓ |
| iter-3（C101） | 124 | 2166 | 2157 | 9 | 3 套件 | 9 | guards it1-it9 唯余 | gate vitest-b4i3-final.json ✓ |
| iter-4（C105） | 124 | 2190 | 2184 | 6 | 1 套件 | 1 | guards it2/3/4/5/7/8（C106 面） | gate vitest-b4i4-final.json ✓ |
| iter-5（C106 收官） | 124 | **2200** | **2200** | **0** | 0 | **0** | **零** | _scratch-b4/b4i5-vitest.json ✓（success=true） |
| iter-5g（收敛轮） | 124 | 2200 | 2200 | 0 | 0 | 0 | 零 | _scratch-b4/b4i5g-vitest.json ✓（124 文件/611 套件字段/2200/2200/0） |
| **本轮复跑（QA 报告轮）** | **124** | **2200** | **2200** | **0** | 0 | **0** | 零 | gate vitest-b4p4.json（§1.3） |

- **JSON 链结论**：八点位收集/通过/失败/nonGreen/zeroTest 逐点与 DECISION-LOG 登记及笔记 §0 对账表全符（2134→2150→2157→2166→2190→2200→2200→2200；16→16→9→9→6→0→0→0）——**终态 2200/2200/0 三点互证成立**（iter-5 代理 JSON + iter-5g 代理 JSON + 本报告轮 gate 复跑 JSON）。iter-1g 轮无 JSON 系纯修复轮台账不变（L51「gate 目录无 vitest JSON 证据——未独立重跑」披露在册），代理自报 + 编排者三路核验（代码面亲读 + 足迹 + 快照）承载。
- **iter-1g 快照门禁发现与现态核验差异登记**：L51 ③ 登记「snapshots/b4-iter-1g/ 仅含 ITERATION-NOTES.md（15,834B），缺少预期 2 源文件镜像——回滚锚点不完整」；本轮现态核验**镜像 2 枚在位**（CaptureWindow.tsx 5,215B + selection-ai.ts 20,172B 施工前版本；目录 mtime 08:38:18 属施工窗 08:35-08:38 内；笔记 §9「回滚锚点在位（快照 2 文件施工前镜像）」声明与现态一致）——**现态为准**，差异如实登记（早期扫描时点面推测，非越权处置；§9 advisory-4）。
- **「或更优」条款兑现登记**：iter-4 任务书算术 2181 未计 guards 三钉转绿（实测 2184 = 2157+24+3——笔记 §0/§4 在册 L55 ⑤）；iter-5 任务书算术 2194 未计六钉转绿（实测 2200 = 2184+10+6——L56 ⑤「或更优」兑现）。

### 1.3 本轮复跑实测（vitest-b4p4.json——2026-12-24 QA 报告轮 node 解析亲验）

| 面 | 实测值 | 判定 |
|---|---|---|
| success | true | ✓ |
| numTotalTests / numPassedTests / numFailedTests | **2200 / 2200 / 0** | ✓ 与 iter-5 门禁台账（DECISION-LOG L56）精确一致零偏离 |
| numPendingTests / numTodoTests | 0 / 0 | ✓ 零 skip 零 todo 纪律守 |
| testResults.length | **124**（文件数口径——vitest JSON 无独立文件数字段，逐文件清单计数；b3p4 坑 #4 同口径） | ✓ 124 恒定（116 基线 + 8 批 4 新增） |
| numTotalTestSuites | 611（**口径陷阱登记**——testResults.length 权威；L49 ⑩ 583 陷阱同族登记 + iter-5g 笔记 611 在册） | ✓ 登记 |
| 八 QA 文件逐套件 | virtual-list 16/16 ｜ tab-state 7/7 ｜ prefs-split-layout 6/6 ｜ weekly-stats 9/9 ｜ srs 15/15 ｜ srs-service 9/9 ｜ note-crypto 10/10 ｜ batch4-contract-guards 12/12——全 PASSED | ✓ §2.3 面核验 |
| nonGreen 套件 | 0（逐套件 status 扫描） | ✓ |
| zeroTest 套件 | 0（assertionResults 空集扫描——collect0 全消解） | ✓ |
| typecheck | `npx tsc --noEmit -p tsconfig.json` 零错误（tsc-b4p4.txt 仅 npm notice 两行） | ✓ 0 CLEAN |
| stdout 面 | npm notice 两行 + Vite CJS deprecation 提示一行 + 「JSON report written」确认——零测试失败输出 | ✓ 清洁 |

**结论**：复跑与预期（124 文件/2200/2200/0+tc0）**零偏离**——未触发停线，无需上报。iter-5/iter-5g 终态当时为代理自报承载（编排者独立重跑受环境阻塞披露 L55/L56——vitest exit 255 无输出/npm notice JSON 污染解析失败）；**本轮复跑 = QA 报告轮对终态的 gate 目录级 JSON 证据首次落册，三点互证成立**（环境坑：b4i1/b4i2 JSON 含 npm notice 污染前缀——解析须首 `{` 剥离口径，本轮兑现并登记 §6 坑面）。

### 1.4 守恒等式逐条核验（本报告独立实算——源：七笔记 §0 + DECISION-LOG 行级 + JSON 链）

| 守恒面 | 等式 | 核验 |
|---|---|---|
| 文件数 | 116 基线 + 8 新增 = 124（七迭代恒定；零删零增测试文件） | ✓ 闭合 |
| 收集逐迭代 | 2134 → 2150（+16 virtual-list 入集）→ 2157（+7 tab-state）→ 2166（+9 weekly-stats）→ 2190（+24 srs 15+srs-service 9）→ 2200（+10 note-crypto） | ✓ 闭合 |
| 通过逐迭代 | 2118 → 2134（+16）→ 2148（+14 = tab-state 7+prefs 6+it11 1）→ 2157（+9）→ 2184（+27 = 24 例+三钉 it1/it6/it9）→ 2200（+16 = 10 例+六钉 it2/it3/it4/it5/it7/it8） | ✓ 闭合 |
| 失败逐迭代 | 16 → 16（iter-1g 零回归）→ 9（−7）→ 9（零漂移）→ 6（−3 三钉）→ 0（−10 例−六钉） | ✓ 闭合 |
| 收集失败 | 6 套件 66 例 → 6（iter-1g）→ 5（iter-1）→ 4（iter-2）→ 3（iter-3）→ 1（iter-4 唯余 note-crypto）→ 0（iter-5） | ✓ 闭合 |
| 新增 84 例三侧闭合 | 84 = 18 收集侧（Phase 2 形态绿 2/红 16）+ 66 收集失败侧；2116+18 = 2134；转绿总账 82（16+14+9+27+16）+ 始绿 2（it10/it12）= 84 全绿；2134+66 = 2200 | ✓ 闭合 |
| typecheck 链 | 26（Phase 1）→ 29（Phase 2 受控：TS2307+1/TS2353+1/TS2339+1）→ 29（iter-1g）→ 27（iter-1 −2）→ 10（iter-2 −17）→ 9（iter-3 −1）→ 1（iter-4 −8，TS6133×1 轮内自纠）→ 0（iter-5 −1）→ 0（iter-5g/本轮维持）——建件自然消解（D-2/D-6 纪律；零删 import/零加 any 消除） | ✓ 闭合 |
| 终态 | 2200 收集/2200 过/0 败/0 收集失败/0 pending/0 todo；typecheck 0 | ✓ 与本轮复跑 JSON（§1.3）+ b4i5/b4i5g JSON 吻合 |

### 1.5 RED 区构成演进（一位不动纪律实证）

- **红相位 16 红谱系**（Phase 2 形态，vitest-b4p2r.json 本轮解析亲验失败清单）：prefs-split-layout 6 = setViewState split 字段未建早退 no-op 族（「即时生效+落盘+读回/clamp 非法回落/部分合并/零污染/v3→v4 迁移/串行化」六例）+ guards 10 = it1 srs 双键 undefined/it2 note 双键/it3 频道总数 89≠93/it4 KbApi 四方法面零命中/it5 载荷类型面零命中/it6 MCP 17≠18/it7 思源排除 canary 零命中/it8 NoteService 钩子 canary 零命中/it9 SRS_VERSION 零命中/it11 PREFS bump 目标——**全数溯源未建面/未建字段/未落钉，零测试侧缺陷红**（test-plan §2 归堆 + §5.3 三侧登记）。
- **转绿责任逐迭代一位不动**：iter-1 virtual-list 16 → iter-2 tab-state 7+prefs 6+it11（guards it1-it9 九位不动——笔记 §0「谱系与基线逐项全等零新增」逐轮在册）→ iter-3 weekly-stats 9（九位再不动）→ iter-4 srs 15+srs-service 9+it1/it6/it9（it2/3/4/5/7/8 六位不动 = C106 面）→ iter-5 note-crypto 10+六钉 → 终态零 RED 零收集失败。
- **预期红形态变化披露**（test-plan §10.5 消费）：Phase 1 绿3/红15 → Phase 2 绿2/红16（it11 绿→红 = PREFS_VERSION 3→4 bump 目标预登记消耗，constants.ts 现值 3 期——iter-2 施工转绿）；收集侧 18 不变、总 2134 不变——零修饰登记。

---

## 2. 测试覆盖（124 分布 + 八 QA 文件受控更新）

### 2.1 124 测试文件分布（本轮实测——双口径互证全等：vitest JSON testResults 路径 dist + fs walk 全 src 扫描）

| 面 | 文件数 | 次级构成 |
|---|---|---|
| core | 33 | core/__tests__ 25 + core/bulk/__tests__ 3 + core/siyuan/__tests__ 5 |
| main | 10 | main/__tests__ 10（backup-schedule-config/backup-scheduler/bulk-manager/config-store/mcp-command/pdf-export/process-tree/siyuan-sync-manager/video-fetcher/window-bounds） |
| mcp | 3 | mcp-tools / mcp-batch3-tools / mcp-custom-attrs |
| renderer | 56 | renderer/lib 41 + renderer/components 12 + renderer/state 2 + renderer/styles 1 |
| shared | 22 | shared/__tests__ 22（含 batch1/batch3/batch4 三代契约 guards） |
| **合计** | **124** | = 116 基线 + 8 批 4 新增（七迭代恒定零删零增） |

- **任务书分布口径差异披露（如实登记）**：任务书 §2「shared 41/core 8/main 10/renderer 47/mcp 18」与本轮双口径实测不符——**唯一相符项 main 10**；其中「41」恰等 renderer/lib 次级面文件数、「18」恰等批 4 MCP 工具终态数（17→18）、「8」恰等 core/bulk 3+core/siyuan 5、「47」恰等 shared 22+core 根 25——疑似口径混淆（登记为推测非结论）。**实测为准**（spec §11 坑 #9 纪律「一切计数以当轮实跑为准」；§9 advisory-3）。
- 批 4 新增八文件落位：renderer/lib 3（virtual-list/tab-state/weekly-stats）+ core 3（prefs-split-layout/srs-service/note-crypto）+ shared 2（srs/batch4-contract-guards）；note-crypto core 落位 = QA 自主裁定 + 编排者认可（L50 ⑦：主进程独占域逻辑/ADR-007 零密钥材料纪律/MCP 零消费 it10 绿守护——shared=双端消费域/core=主进程域分离逻辑与架构师 shared/srs 三端同源 vs core/srs-service 分离一致）。

### 2.2 八 QA 文件受控更新（第二十一枚——Phase 2 对齐落仓；前后对照消费 test-plan §10.4 + 本轮实读重算互证）

| # | 前址（Phase 1 初版） | 后址（现态） | 前 L/it/exp/sha16 | 后 L/it/exp/sha16（本轮重算全等） | 变化摘要 |
|---|---|---|---|---|---|
| 1 | renderer/lib/virtual-window.test.ts | renderer/lib/**virtual-list**.test.ts | 136/16/20/838901c8… | 155/16/21/**838e8bffd94fb29f** | A 改址+chunk 独立（I）；it 零漂移；expect+1（spacer+块级分片面） |
| 2 | renderer/lib/tab-model.test.ts | renderer/lib/**tab-state**.test.ts | 143/8/28/683b0ae8… | 153/7/27/**46f790f7ecd44066** | A 改址+H 键形；it−1（例并零断言删除）；TS6133 自纠 |
| 3 | core/prefs-split-layout.test.ts | core/prefs-split-layout.test.ts | 169/6/16/95119834… | 176/6/17/**45ee6b3691356de5** | F split 键形+G 迁移四件套；it 零漂移；expect+1 |
| 4 | renderer/lib/weekly-review.test.ts | renderer/lib/**weekly-stats**.test.ts | 124/9/11/a7e56dbb… | 120/9/11/**efbf6c52541592a9** | A 改址；周界语义零触面逐字零动；lines−4（头注精简） |
| 5 | shared/srs.test.ts | shared/srs.test.ts | 173/14/25/0c7788ed… | 204/15/37/**dd1a9e48e0d7e820** | C 线名档+EF 自适应+围栏；it+1（GRADE_DOMAIN 值域自证）；expect+12 |
| 6 | core/srs-service.test.ts | core/srs-service.test.ts | 180/9/16/f88a4cce… | 190/9/17/**fcb4bde6268d029d** | C 字段形 §4.4+方法名；it 零漂移；expect+1 |
| 7 | shared/note-cipher.test.ts | **core/note-crypto**.test.ts | 163/10/28/bbd614b8… | 153/10/21/**36bb1b2bc5bdfe24** | A 改址+移址 core+B/D 哨兵信封+三分类；it 零漂移；expect−7（信封格式断言退役——结构缩减零弱化） |
| 8 | shared/batch4-contract-guards.test.ts | shared/batch4-contract-guards.test.ts | 175/12/26/8a474e09… | 189/12/26/**4155bf4f537aa588** | A canary 改址（it7/8/10）+G PREFS 3→4（it11）；it/exp 零漂移；lines+14（对齐要点头注） |
| 合计 | 8 文件 | 8 文件 | 1263/84/170 | **1340/84/177** | it 净零漂移（tab-state −1/srs +1）；expect+7 结构；lines+77 |

- **本轮实读重算互证**：sha16 八枚与 DECISION-LOG L50 ① 登记值**逐枚全等**（独立重算成立）；it 84/expect 177 登记吻合；字节合计 105,637B；describe 合计 20；纯 LF 行尾（crlf=0 逐文件）。行数口径 = node fs split('\n') 元素数（b4p2-filestats.js 同口径——内容行数 +1 尾空元素；内容行口径合计 1332 对照登记）。
- **零弱化自证（L50 ③ 抽查登记消费）**：旧四文件 GONE（virtual-window/tab-model/weekly-review/shared-note-cipher）+ 新四文件 EXIST 核验成立；tab-state 8→7 it = closeTab 未开 no-op 与 activateTab 未开 no-op 合并为单 it 双断言，**零断言删除**；note-crypto expect−7 = JSON 信封格式断言退役（format/iv/tag/data 键形→哨兵行+base64 载荷形状钉），零丢失/零泄漏/篡改/密钥派生断言全数保留 + 哨兵判别五例增强。
- **A-I 九项对齐**（test-plan §10.2 消费）：A 模块改址四件 / B 函数签名面（computeWindow(input)→VirtualWindow{start,end,padTop,padBottom}；encryptNote(plain,pass)→{fileContent,salt} scrypt 派生；isCipherEnvelope→isEncryptedFile 哨兵首行正则）/ C 算法表（SrsGrade 线名档 again/hard/good；EF 自适应 q3→−0.14/q5→+0.1 floor1.3 cap3.0；间隔 1/6/round(prev×EF)+忘记 0 日 lapse；```srs 围栏两段式；cardId=noteId#ordinal）/ D 信封（哨兵行 %%kb-enc:v1%%+base64(salt‖iv‖tag‖ct) 单行载荷）/ E chunk 块级粒度（splitBodyForEmbed C86 先例族——围栏/表原子性）/ F prefs 键（viewState.split{enabled,ratio}+clamp[0.2,0.8]）/ G PREFS 3→4 bump（迁移四件套）/ H tab-state 纯核 reducer 族（slash-menu 先例同构）/ I viewer-chunk.ts 独立落位——**机械改址/改名/形状转换，语义零改动**；advisory 承接七项登记（test-plan §10.3：:::card 不采纳 D10 锁定面/数字档→线名档/行级→块级/JSON 信封→哨兵/Buffer32 键→scrypt 派生/EF 恒定→自适应 1→6→17→49/字段形 §4.4 对齐）。

### 2.3 八 QA 文件 84 例终态逐套件核验（本轮 JSON 逐套件实测）

| # | 文件（现址） | 字节 | 行数（登记口径） | it | expect | describe | sha16（前 16） | vitest 终态（本轮） |
|---|---|---|---|---|---|---|---|---|
| 1 | src/renderer/lib/__tests__/virtual-list.test.ts | 13,053 | 155 | 16 | 21 | 2 | 838e8bffd94fb29f | 16/16 PASSED |
| 2 | src/renderer/lib/__tests__/tab-state.test.ts | 11,301 | 153 | 7 | 27 | 3 | 46f790f7ecd44066 | 7/7 PASSED |
| 3 | src/core/__tests__/prefs-split-layout.test.ts | 12,422 | 176 | 6 | 17 | 1 | 45ee6b3691356de5 | 6/6 PASSED |
| 4 | src/renderer/lib/__tests__/weekly-stats.test.ts | 9,278 | 120 | 9 | 11 | 2 | efbf6c52541592a9 | 9/9 PASSED |
| 5 | src/shared/__tests__/srs.test.ts | 16,706 | 204 | 15 | 37 | 4 | dd1a9e48e0d7e820 | 15/15 PASSED |
| 6 | src/core/__tests__/srs-service.test.ts | 13,217 | 190 | 9 | 17 | 1 | fcb4bde6268d029d | 9/9 PASSED |
| 7 | src/core/__tests__/note-crypto.test.ts | 12,867 | 153 | 10 | 21 | 4 | 36bb1b2bc5bdfe24 | 10/10 PASSED |
| 8 | src/shared/__tests__/batch4-contract-guards.test.ts | 16,793 | 189 | 12 | 26 | 3 | 4155bf4f537aa588 | 12/12 PASSED |
| 合计 | 8 文件 | 105,637 | **1340** | **84** | **177** | 20 | — | **84/84 PASSED** |

---

## 3. 特性测试（五特性 + 治理两面）

### 3.1 C100 大库性能（iter-1——virtual-list 16 例转绿；足迹恰 3 文件零 stray）

- **测试例面**：virtual-list.test 16 例（it 16/expect 21）= 窗口计算族（顶部首屏 [0,18)/中部 [97,118) 有界 21/底部钳制 [9982,10000)/overscan 顶部钳制/空库 [0,0)/scrollTop 越界钳制/非整数 floor/小库截断/视口小于行高 ceil=1 + padTop/padBottom spacer 高度守恒）+ 块级分片面（零丢失/重组恒等/恰界整除/空文本/空行保留/CRLF 零丢失/尾随换行——splitBodyForEmbed C86 先例族同构，围栏/表原子性防御）+ viewer-chunk 独立 import 双模块面（I 预决）。
- **实现面（代码面亲读登记 L52 ②）**：virtual-list.ts 80L `computeWindow(VirtualWindowInput)→VirtualWindow{start,end,padTop,padBottom}`（L68-80 窗口计算：firstVisible=floor(scrollTop/rowHeight)+visibleCount=ceil(viewportHeight/rowHeight)+start/end 钳制+spacer 撑开；锁定签名逐字）+ viewer-chunk.ts 83L `chunkBodyByBlocks(body,blocksPerChunk)→string[]`（空行界分块+FENCE_RE 状态机围栏原子+表连续行天然一块+blocksPerChunk 分组；CRLF split('\n') LF 切分块内保留）+ constants.ts L250-257 C100 段 VIRTUAL_OVERSCAN=5（§1.2 常量追加段体例）。
- **转绿证据**：16/16 一次通过（代理报告 403ms）；台账 2150/2134/16+tc27（TS2307×2 消解）；足迹恰 3 文件（08:43:52/57/59——virtual-list.ts 4,813B+viewer-chunk.ts 4,467B+constants.ts 17,095B）零 stray；快照完整（笔记 21,354B+constants.ts 镜像 16,298B——iter-1g 教训承接源镜像落地）。
- **三项关键裁定登记（L52 ⑤）**：函数名 splitBodyForEmbed vs chunkBodyByBlocks——测试面权威（D-1 登记：§1.3 未锁定逐字签名；C86 既有面零触碰）；集成面延期施工轮（item-list-search.test:27 全量 .map 结构断言存在→ItemList 窗口化接入必触→受控更新登记 = 施工轮义务；行高常量族 = 施工轮 CSS 实测标定；调度器编排 = 施工轮承载）；CRLF/空行语义（split('\n') LF 切分 CRLF 块内保留 B7 推演修正口径；尾随/连续空行界规范化归一面诚实登记 C7 探针）。
- **桌面推演**：b4i1-desksim.js 23/23 PASS（A 窗口 9+B 分片 7+C 边界探针 7——建件前纪律 §0.4-⑧ 兑现；本轮重跑实测全符 §6）。万条检索 <1s 验收线 = rig/e2e（search-service.ts:141-149 既有口径零退化）。

### 3.2 C99 多标签分屏（iter-2——14 例转绿；足迹 8 文件含受控双钉）

- **测试例面**：tab-state 7 例（纯核 reducer 六函数序列：openTab 幂等唯一集/closeTab 右侧优先回落链（末→次→首→null）/activateTab 未开 no-op/setSplit normalize clamp[0.2,0.8]+部分合并/findDualPaneNote 窗格级双开（paneBNoteId 机制 D3 裁定）/shouldLoadContent 三层降载 + 会话态确定性双注入同构）+ prefs-split-layout 6 例（setViewState split 即时生效+落盘+新实例读回/字段级 normalize 宽容（enabled 非布尔→false、ratio clamp+非法回落 0.5——C46 先例）/部分合并保持/既有字段零污染（pins/recent/queries/viewMode 全数保全）/v3→v4 迁移读齐补默认 {enabled:false,ratio:0.5}/串行化收敛）+ guards it11（PREFS_VERSION=4 bump 目标）。
- **实现面（L53 ②）**：tab-state.ts 164L 六纯函数导出（state-in/state-out 族 H 预决——slash-menu 先例同构：template-slash 12 纯函数+2 源码守护）+ constants.ts L161-165 PREFS_VERSION=4（§2.4 三理由：EARS L203 结构性增量/批 2 viewState 2→3 先例/C101-C105 值域扩展零 bump 触发）+ prefs-service.ts L340-369 v3→v4 迁移分支（quarantine 红线先于版本等值+split 键零主动补写+回写 4 best-effort）。
- **受控面**：双钉落地——batch1-contract-guards L82/L84 + batch3-contract-guards L130/L131 PREFS_VERSION=4（it/expect 计数零漂移+头注历史叙事零改写——批 2 先例同构）；**batch3 L131 登记缺口发现**（QA 碰撞表仅列 batch1 L84——台账守恒反推双钉必须同步，同族受控同步+披露 advisory 补登记候选 §9 advisory-8）。
- **转绿证据**：14/14 一次通过零返工；碰撞面全绿（prefs-service 65/65 六钉 toEqual 零漂移/prefs-view-state 8/8/batch1 10/10/batch3 9/9）；台账 2157/2148/9+tc10（tab-state TS2307×1+prefs TS2353×7+TS2339×9 消解）；足迹 8 vs 预期 4-5 偏差登记（+3=§2.4 受控登记面明文 types/ipc/handlers 设计逐字义务+2=受控双钉——零 stray）；**零测试面触碰实证**：三测试文件 SHA16 与 test-plan §10.4 登记值三方全等（46f790f7ecd44066/45ee6b3691356de5/4155bf4f537aa588）；store.ts/App.tsx 零出现（ADR-003）；零新依赖（9 runtime+package.json 零触碰）。
- **关键裁定**：getData 读齐物化（prefs-split-layout 第 5 例与 prefs-service 六钉调和 = 物化落 getData 边界——内存/盘上零主动补写惯例保持）；prefs L345 探针 4 意外绿（bump 后 version=4 轮变正常读但断言面仍绿——零编辑，advisory 登记探针 4→5 后续候选）；it11 零编辑转绿（QA 轮已置目标形）；设计 §2.2「instanceSeq 递增」vs 测试契约「幂等唯一集」= 测试面权威 D-1 消解（D3 裁定在册）。
- **延期施工轮登记**：信号源壳/TabBar/分屏双 pane（D2 标签条落位 = 阅读区列顶单条）；CONFLICT UI = 既有 commitDraft window.confirm 逐字承接（D5——重新加载语义子集零新机制）；split ratio 拖拽 = 批 4+ 扩展面（D4 首版等分不可拖，ratio 预留缺省 0.5）。
- **桌面推演**：b4i2-desksim.js 25/25 PASS（A reducer 9+D prefs 9+E 迁移 7——本轮重跑实测全符 §6；E4 探针谱系「意外绿」自证）。

### 3.3 C101 周度回顾（iter-3——9 例转绿；足迹 4 文件含受控 1）

- **测试例面**：weekly-stats 9 例 = 周界族 5（周四→周一起点/周日归本周/周一自身/跨年 2027-01-01→2026-12-28/跨月 2026-03-01→2026-02-23——本地时区构造夹具 TZ 稳健，批 3 HH:mm 纪律族）+ 计数族 4（常规 created=1/updated=2 重叠双计/半开区间边界周日 23:00 界内下周一 00:30 界外/空集零计数 + 只读聚合入参不可变深相等）。
- **实现面（L54 ②）**：weekly-stats.ts 109L 两纯函数（computeWeekRange 周一锚定 ISO 8601 周起/本地时区/半开区间 + countWeeklyActivity 周窗精确计数/重叠双计/NaN 防御/for…of 只读零原地改动）+ types.ts ListViewMode += weekly（§3.3 值域扩展零 bump+C85/C84 先例）+ commands.ts view.weekly palette（§6.7 定稿行：label 周度回顾/keywords 五枚/group 视图/run=setViewMode OQ9 双入口）。
- **受控面**：bulk-pdf-plan.test.ts L57 toHaveLength(42) 落地（41→42——D6 预登记义务第三触发族体例）。
- **转绿证据**：9/9+bulk-pdf-plan 7/7 合跑 16/16 一次通过零返工；台账 2166/2157/9+tc9（weekly-stats TS2307 消解——余 9 全归 iter-4/5 面）；足迹 4 vs 预期 2-3（+1=types.ts 值域扩展 §3.3 设计明文承载面——非 stray）；零测试面触碰（weekly-stats.test.ts 只读 mtime 08:22 窗口外）；store.ts/view-state.ts/prefs-service.ts 零触碰（ADR-003+类型流+normalize 零触 §3.3）。
- **持久化缺口诚实披露**（L54 ⑥）：normalize 既有语义零触→prefs-service 零触碰，weekly 周态跨重启不持久；WeeklyView 组件延期可选集成面首版无周度渲染面缺口对用户不可观测——深化归施工轮候选。
- **延期施工轮登记**：WeeklyView/ItemList weekly 分支/ViewModeSwitch 四段（任务书可选+先例延期）；EmptyState 接入与行动引导 = rig 面；数据源接线（history/prefs.recent/random-review/todo-extract 只读聚合）= 施工轮面（既有纯函数受保护零触零复用断言——双源耦合误读 avoidance）。
- **桌面推演**：b4i3-desksim.js 12/12 PASS（TZ=Asia/Shanghai 建件前算法验证实现与镜像逐字同构——本轮重跑实测全符 §6）。

### 3.4 C105 闪卡与间隔重复（iter-4——27 例转绿 = 24+三钉「或更优」；足迹 16 文件含受控五钉）

- **测试例面**：srs 15 例 = parseSrsCards ```srs 围栏两段式族（基本提取前缀后内容 trim+0 基行号/多标记双卡/围栏排除/空内容跳过+缩进宽容/无标记零卡——front-matter 零新键 OQ5/OQ7 复核面）+ GRADE_DOMAIN 值域自证 + scheduleCard EF 先行序族（初始态形状/good 连续推进间隔序列实算 1→6→17→49——EF 2.5→2.6→2.7→2.8→2.9 每 good +0.1 后再计算 interval=round(prev×EF_new)：rep3=round(6×2.8)=17/rep4=round(17×2.9)=49，L50 ⑧ 口径澄清登记/hard 短进（q3→−0.14 floor1.3）/again 归零重学 EF 不变+lapse interval=1+lapses++/单调性不变量/非法档 no-op/dueAt 闰年 2028-02-29+跨年）+ selectDueCards 队列族（到期≤today 入队 dueAt 升序 cardId tie-break/limit 截断/空集全未来零到期）；srs-service 9 例（新环境空载/gradeCard 自动初始化+落盘+新实例读回/getDueCards 服务级到期筛选/损坏隔离 *.corrupt-*/未知版本隔离 version 999/零笔记触碰红线（字节前后全等+notes/ 清单零变化）/三重隔离索引面（cardId 探针 search 零命中）/原子写收尾零 *.tmp 残留/串行化收敛（并发双 grade 终值 rep=2 丢失更新防线））+ guards 三钉（it1 srs 线名/it6 MCP 18/it9 SRS_VERSION）。
- **实现面（L55 ②）**：srs.ts 262L scheduleCard EF 先行序确认（L142 注释+L145-146 EF clamp 更新 Math.min/max cap 3.0/floor 1.3+L148 interval=round(prev×EF_new) 经典直读 rep1=1/rep2=6/else round）+ srs-service.ts 218L .kbmeta/srs.json 侧车 SRS_VERSION=1 三件套（原子写/损坏隔离/main 独占写）+ MCP list_due_cards 只读第 18 工具（tools-read.ts 注册+server.ts ToolContext.srs 可选键+bin.ts 恒装配）+ palette view.review（§6.7 定稿行 verbatim——**任务书「srs.review」为记忆简写，设计权威 = view.review 偏差登记 §4-④**）+ types.ts ListViewMode += review（§7.2 值域扩展零 bump）+ IPC srs:due/srs:grade 双频道全链（ipc.ts+preload+handlers+constants SRS_VERSION=1/SRS_DUE_MAX=200）。
- **受控面五钉（预登记+实测发现 2）**：MCP 17→18 **三钉**（mcp-tools.test:94+mcp-batch3-tools.test:205 预登记双钉 + **mcp-custom-attrs.test:124 第三钉实测发现——QA 碰撞表漏登同族受控同步+披露**；MCP 测试断言模式 = 工具计数枚举断言非 toHaveLength(18)——实测发现登记）+ bulk-pdf-plan 42→43（D6）+ **batch3-contract-guards 频道总数钉 89→91 实测发现**（iter-5 交接 91→93 二次受控登记）。
- **转绿证据**：24 例转绿（srs 15+srs-service 9）TS2307 消解；受控五文件全绿且例数零漂移（mcp-tools 56/56+mcp-batch3 21/21+mcp-custom-attrs 4/4+bulk-pdf-plan 7/7+batch3-guards 9/9）；batch4-guards 三钉转绿；ipc-contract 59/59 通用断言自动入网零编辑；台账 2190/2184/6（「或更优」兑现——2184=2157+24+三钉）+tc9→1（TS6133 limit 截断遗漏轮内自纠；余 1=note-crypto TS2307）；收集失败 3→1 仅剩 note-crypto；足迹 16 文件（源码 12+受控 5——代理自报 17 轻微差异登记不越权处置 §9 advisory-7）；快照 16 文件（现态实测 = 14 源镜像+README.md+笔记——计数与 L55 ④「16 文件」全符，构成表述「15 源文件镜像」差异登记 §9 advisory-5；batch3 镜像 = 逆向重建回环全等实证）。
- **延期施工轮登记（iter-5 交接面 L55 ⑨）**：ReviewView 组件/分段控件五段/键盘 1/2/3 键位预检义务（D8 承接）/normalizeViewMode 值域 = 施工轮承载（iter-3 §2.3 先例同构）；C94/C105 回环 e2e = rig-0.20.0 补面（list_due_cards 真实客户端同轮承载——装机版叙事）。
- **桌面推演**：b4i4-desksim.js 47/47 PASS（E 调度/F 围栏/G 队列/D 服务/S 串行族——本轮重跑实测全符 §6；EF 浮点漂移 toBeCloseTo×2 捕获登记）。

### 3.5 C106 笔记加密（iter-5 收官——16 例转绿 = 10+六钉「或更优」；批 4 全绿点；足迹 16 文件含受控三钉）

- **测试例面**：note-crypto 10 例 = 往返四样本恒等（CJK/markdown front-matter/空串/长文 50KB——node:crypto 真实 API 直跑零 mock）+ 哨兵信封字节序（%%kb-enc:v1%%+base64(salt16‖iv12‖tag16‖ct) 载荷 45 字节=60 字符形状钉）+ salt+iv 双随机（两信封互异均可解）+ 明文零泄漏（信封全文不含明文子串+data≠base64(明文)）+ scrypt 容错（异口令/篡改→wrong-passphrase；载荷 10 字节/44 字节边界空 ct 长度闸；v2→unsupported-version）+ 错误三分类 + isEncryptedFile 哨兵判别五例增强（真信封/markdown/空串/无哨兵/v2 版本+CRLF 首行容忍）；guards 六钉（it2 note 双键/it3 89→93/it4 KbApi 四方法+preload 白名单+handlers/it5 载荷三类型/it7 思源排除 canary（planner 侧 = encryptedIds 集合三闸实消费+注释谱系引用命中——判别单点在 NoteService.listAll 占位面设计架构下 planner 纯函数零 IO）/it8 NoteService 钩子 canary）。
- **实现面（L56 ②）**：note-crypto.ts 168L 三纯函数导出（encryptNote/decryptNote/isEncryptedFile——哨兵信封+scryptSync(passphrase, salt=randomBytes(16), 32) 派生+NoteCryptoError 三分类 wrong-passphrase/corrupt/unsupported-version+EncryptedNoteError extends CoreError）+ note-service.ts 钩子三读写面（read 透明解密/update 再加密/listAll 占位「加密笔记」+NoteKeyStore 接口 setter 晚注入——30 例零弱化）+ 思源排除三件套（siyuan-sync-engine encryptedIds 供给面过滤+siyuan-sync-planner S4 三闸护栏（push delete-remote 零排除+pull skip 词族「笔记已加密，已排除出同步范围」+trash-local 零）+store 零触碰记录完整性）+ IPC 双频道 note:encrypt/note:decrypt（ipc.ts+preload+handlers 原面包编排+幂等 no-op+三分类透传）+ note-key-store.ts ADR-007 会话内存 Map + note-key-dialog.ts C-19 信号源（clip-dialog 先例同构）+ commands.ts note.encrypt 动作（D6 顶格 44）+ shortcut-table.ts + App.tsx overlayOpen 20→21 四处同步（插位 clipDialog→noteKeyDialog→lightbox）。
- **受控面三钉**：overlayOpen 20→21（第六实例候选 L49 预登记——四处同步；reviewSession 非模态零入名单 captureOverlay 先例；Esc 序表 noteKeyDialog/reviewSession 两插位设计师 §10 在册）+ bulk-pdf-plan 43→44（D6 顶格——设计 §5.5④ 首案「零 palette」vs 任务书 D6 裁定：任务书权威承接，view.split 44 延期候选位让渡登记）+ batch3 频道总数 91→93（iter-4 交接二次受控登记兑现）。
- **转绿证据**：note-crypto 10/10 一次通过零返工；shortcuts 131/131+bulk-pdf 7/7+batch3 9/9+batch4-guards 12/12 六钉转绿；台账 **124 文件/2200 收集/2200 过/0 败/0 pending+tc0**（「或更优」兑现——2184+10+六钉=2200）；受保护基线零弱化（note-service 30+siyuan 族 192+ipc-contract 59+batch1 10 全绿——代理当轮亲跑实证 + 本轮复跑全量复核）；足迹恰 16 文件（新建 3+源码修改 10+受控同步 3——代理自报 16 全等）零 stray；package.json 零触碰（node:crypto 内置零依赖）；快照 14 文件（13 源镜像+笔记——SHA256 七文件与 iter-4 终态逐字交叉核验+回环自证）。
- **安全红线三闸（L56 ⑨）**：密钥材料永驻 main 内存——渲染层零密钥面；MCP 零密钥面不可达——零注入实证（it10 绿守护：tools-read/tools-write/server 三文件零 import）；isError 边界披露文案 verbatim——guard 捕获承载。MCP 边界登记：get_note isError ✓/search 零命中 ✓/list_notes 占位 title ✓；encrypted 标志 MCP 投影增补 = 批 4+ 登记（MCP 三文件零触碰红线）。
- **延期施工轮承载**：NoteKeyDialog 组件/阅读区锁定态/「已加密」徽标（iter-4 ReviewView 先例同构——信号源/频道/palette 入口本轮在位）；handler 原面包偏差登记（readNoteRawForCrypto 替代设计原文 read 链——再加密拒绝独立于密钥在位+零序列化漂移二理由词族/信封同源）。
- **桌面推演**：b4i5-desksim.js 29/29（H 族纯函数——本轮重跑实测全符；scrypt 单发实测 46ms N=16384 缺省——同步调用主进程 ~100ms 级登记口径参照）+ b4i5-hooksim.mts 29/29（A 读写钩子 20+B 思源排除 7+C 指纹 2——tsx 实跑本轮重跑全符 §6）。

### 3.6 治理面 iter-1g（P1-1 修复 + C102 affordance 微行——零回归轮）

- **P1-1（C96 自定义指令输入变换态自关修复）**：selection-ai.ts L190-203 新增 `customInstructionInputHoldsFocus()`（document.activeElement×'selection-ai-custom' 类名只读判定）+ L221 custom 分支修正为 `if (current.phase === 'custom' && !customInstructionInputHoldsFocus()) closeSelectionAi()`（持焦跳过自关——焦点接管塌缩 ≠ 用户清除选区语义修正）；menu 态 L217-219 零触碰（摘要/扩写/翻译/替换确认影响面保持）。双文件 SHA16 f4391fc61f871755/f574dcbea446611c 独立复算全等代理自报（L51 ②）。
- **C102 affordance 微行（D2#3 建议消费——双批准搭载）**：CaptureWindow.tsx L100 默认状态文案「收集内容将追加到收件箱笔记 · Enter 收集」落地——buttonCount=0 结构下文本通道承载提交语义。
- **纪律面**：台账不变 2134/2118/16+tc29（纯修复轮零回归——笔记 §0 对账全中：收集 2134/通过 2118/失败 16/116 文件零漂移/tc29 不变/Duration 8.87s）；足迹恰 2 文件（08:38:22 selection-ai.ts 21,789B+08:38:29 CaptureWindow.tsx 5,402B）零 stray；**零测试面触碰**；桌面推演未触发（守卫为单点无状态判定——任务书「若复杂」条件不成立，笔记 §4.4 登记理由）；`selection-ai-custom` 类名单源耦合已注释面登记（输入面重构须同步守卫）；快照现态核验镜像在位（L51 ③ 发现差异——§1.2 登记）。
- **rig 承接登记**：rig-0.20.0 走查承接 C96 双路径焦点保持+menu 态自关回归+C102 affordance 明暗双底；Phase 4 QA（本报告轮）承接 P1-1 闭环——测试面纪律保持（断言面归 rig 走查，零测试预写避免与修复轮重复建设——test-plan §7.3 归属登记消费）。

### 3.7 治理面 iter-5g（P2 收敛轮三项——零新测试零台账变化）

- **P2-1 sectionVisible 归一化（MCP 分区头修复——可见 UX 缺陷）**：根因 = SettingsDialog.tsx L863 call site 实参「MCP 服务（供 AI 客户端读写本知识库）」（携全角括号后缀描述）vs settings-search.ts 元数据匹配键短名「MCP 服务」——严格相等恒 false（非仅搜索态——空查询默认态亦不渲染，desksim h2b 修复前对照实证）→ MCP 分区头运行时恒缺席 = rig-0.19.0 登记「运行时分区头 7 vs 源码 10 分区」之 7 缺口根因。修复 = settings-search.ts 81→92L sectionMatchKey 单点纯函数（`section.replace(/\s*（[^）]*）\s*$/, '')` 剥离全角括号后缀+前后空白容忍+幂等）+ SettingsDialog.tsx 1262→1266L 消费面归一化（显示名与匹配键分立——八分区头 call site 实参逐字零改动含 L863 显示面零变更）→ **分区头 7→8 全渲染**。SETTINGS_ROWS/filterSettingsRows 本体零改动（十分区/32 行元数据钉死面零触碰——C81 词族命中零变化纪律）；settings-search 11 例/settings-dialog 10 例测试体零编辑。
- **P2-3 LinkCollector title 逐字**：156→158L 旁路钮补 title=「以网页正文快照保存为笔记」（批 3 DESIGN §4.5 定稿文案表出处——a11y affordance 增强零行为涟漪；取消/保存钮零 title 误加）。
- **P2-4 stripSnippetMarks heading 族扩展**：preview-text.ts 243→254L HEADING_RE 文件级共享常量（源文逐字同提升）+ 族⑤插位执行序图片→链接→行内代码→标题→强调（标题先于强调）+ ATX 边界口径全数（前导 ≤3 空格剥离/前导四空格缩进代码块保留/#hashtag 字面保留/**#** 字面 # 保留/行中 # 不剥）——rig 缺陷案例剥离实证；extractPreviewText/索引层/MCP 输出零变更。
- **收敛轮纪律实证**：124 测试文件 mtime 全数窗口外（最近测试文件 01:25:55Z = iter-5 终态）零测试面触碰；台账 2200/2200/0+tc0 维持（b4i5g JSON 当轮亲跑实证）；package.json 窗口外（9 runtime 红线 mtime 2026-12-23T21:53:18Z 实证——本报告轮读数为打包并行线升版面，零冲突）；足迹恰 4 文件（SettingsDialog.tsx/settings-search.ts/LinkCollector.tsx/preview-text.ts）零 stray；P0 质量闸 4 文件全 CLEAN（desksim 后独立扫描零命中）；快照 5 文件（4 源镜像+笔记 22.3KB——施工前 SHA256 全等回环自证 4/4）。
- **「十分区全渲染」结构读法登记（L57 ⑥——§8 议题面交接）**：修复后运行时分区头 = 8/8 全渲染（既有八分区头结构全数——空查询态 desksim h2a 实证；SETTINGS_ROWS 元数据十分区：知识库与媒体/外观/阅读/通用/思源笔记同步/MCP 服务/AI 问答/存储体检/备份/客户端接入）；「知识库与媒体」（首分区）/「客户端接入」（末分区）二分源码素无分区头结构 = **C81 初始设计族**（初始 8 分区 6 divider——首末分区无头先例；settings-dialog.test divider 计数钉 8 在册「精确计数守护语义不变」）；结构扩展读法（增二分区头）与收敛轮零测试编辑纪律不相容（divider 钉 8→10 受控同步义务）——本轮机制面全承载 + 结构扩展读法归编排者裁定（修复轮/批 4+ 候选）。可复用经验：设计文本目标态表述与受控钉冲突时——收敛轮/治理轮以「硬纪律（零测试编辑）> 目标态读法歧义」序处置。
- **P2-2/P2-5/P2-7 零动作登记延续**（L49 在册口径）；桌面推演 b4i5g-desksim.mts 49/49 PASS（H1 归一化 10+H2 回环 10+H3 heading 族 16+H4 title 3+H5 静态 7+H6 零变更 3——本轮 tsx 重跑实测全符 §6；.mts ESM 真实模块导入直读仓内源文件非复刻含修复前根因对照/受控钉镜像）。

### 3.8 EARS 覆盖对照结论

- **五特性条款级映射无反向缺项**（test-plan §4 映射表消费 + §10 A-I 对齐 + 终态 84/84 全绿互证）：C100 五条款（虚拟滚动窗口/长文分片/万条检索 <1s=rig/索引实测基线=rig+it12 钉/首版范围自证零按需加载断言）；C99 五条款（标签模型/分屏持久化/双开乐观锁 CONFLICT 先例/非激活降载/施工序 C100 在前）；C101 三条款（周计数+待办+队列入口只读聚合/EmptyState=rig/数据源全既有）；C105 六条款（正文标记解析 OQ5/进度落 .kbmeta/srs.json/三档 SM-2+今日队列/会话终态卡单面=rig/首版范围锁定/list_due_cards 17→18）；C106 六条款（node:crypto AES-256-GCM 整文件加密/密钥不落明文盘 ADR-007/密文不可读+思源排除+锁定披露/NoteService 钩子 30 例零弱化/错误三分类披露/首版单篇级）。
- **缺口全部归口无一隐瞒**：渲染/交互/视觉面 → rig-0.20.0 走查（test-plan §7.1 五行在册）；MCP 传输层回环/真实客户端 → rig-0.20.0 补面（C94/C105 同轮承载）；组件面（NoteKeyDialog/锁定态/徽标/ReviewView/TabBar/WeeklyView）→ 施工轮承载登记（§3.2-§3.5）；真实 safeStorage 行为/密钥存储链 → rig/e2e（测试面到纯函数/接口层为止任务书口径）。

---

## 4. 受控同步登记（批 4 受控点全序）

### 4.1 受控点全序表

| 序 | 阶段/迭代 | 受控点 | 变更内容 | 依据 | 零弱化自证 | 裁决链 |
|---|---|---|---|---|---|---|
| 第二十一枚 | Phase 2 QA 受控更新 | 八测试文件对齐落仓 | A-I 九项对齐（改址 4+移址 core 1+签名/算法表/信封/chunk 块级/prefs 键/PREFS bump/API 面/chunk 独立）+ 头注对齐节 +14 行 | D1-D8 八项裁定全设计侧优（L49 ④）+ 设计锁定文本权威（system-design SHA 86EFE221…）+ QA 碰撞清单九项（L49 ⑤） | it 净零漂移（−1 例并双断言/+1 值域自证）；expect+7 结构（srs+12 详断言/note-crypto−7 退役面/余+1×3）；sha16 前后对照表在册（§10.4）；六路亲跑核验（L50） | 编排者预裁决 + Phase 2 收官（L50 PASS） |
| — | iter-2 | PREFS_VERSION 3→4 双钉 | batch1-contract-guards L82/L84 + batch3-contract-guards L130/L131 | L49 ⑧ 预登记（G 项 it11 受控同步预登记「钉 4+标题/注释」）+ 架构师 §2.4 三理由 | it/expect 计数零漂移+头注历史叙事零改写（批 2 先例同构）；碰撞面全绿（prefs 65/prefs-view-state 8/batch1 10/batch3 9） | 预登记消耗（L53 ③ 双钉验证） |
| — | iter-2 | batch3 L131 登记缺口同族同步 | batch3 绿守护同钉 bump 即红——QA 碰撞表仅列 batch1 L84 漏登 | 台账守恒反推双钉必须同步（L53 ⑥） | 同钉最小 diff；batch3 9/9 例数零漂移 | 同族受控同步+披露（advisory 补登记候选 §9 advisory-8） |
| — | iter-3 | bulk-pdf-plan 41→42 | palette view.weekly（L57 toHaveLength(42)+describe/it 标题+注释在册） | D6 裁定预登记义务（L49 ⑥ 第三触发族体例） | toHaveLength(42) 精确计数；it 7/expect 10 零漂移；bulk-pdf 7/7 全绿 | 预登记消耗（L54 ③） |
| — | iter-4 | MCP 17→18 三钉 | mcp-tools.test:94 + mcp-batch3-tools.test:205 + mcp-custom-attrs.test:124 | L49 ⑧ 预登记双钉（钉碰撞模板第五实例候选）+ **第三钉实测发现（QA 碰撞表漏登）** | 工具计数枚举断言模式精确（非 toHaveLength(18)——实测发现登记）；mcp-tools 56/56+mcp-batch3 21/21+mcp-custom-attrs 4/4 例数零漂移 | 预登记 2 钉+实测发现 1 钉同族同步+披露（L55 ③） |
| — | iter-4 | bulk-pdf-plan 42→43 | palette view.review | D6（L49 ⑥） | 同前体例；bulk-pdf 7/7 零漂移 | 预登记消耗 |
| — | iter-4 | batch3 频道总数钉 89→91 | 频道总数面（srs 双频道入网） | **实测发现**（L55 ③——iter-5 交接 91→93 二次受控登记） | batch3 9/9 例数零漂移 | 实测发现同族同步+披露 |
| — | iter-5 | overlayOpen 20→21 | shortcut-table.ts+App.tsx 四处同步（noteKeyDialog 第 21 项成员+Esc 序表插位 clipDialog→noteKeyDialog→lightbox） | L49 ⑧ 预登记（第六实例候选——captureOverlay 先例；reviewSession 非模态零入名单） | shortcuts 131/131 it/expect 零漂移；旧值碎片零残留面登记 | 预登记消耗（L56 ③） |
| — | iter-5 | bulk-pdf-plan 43→44 | palette note.encrypt（D6 顶格） | D6 裁定+任务书承接（view.split 44 延期候选位让渡登记） | bulk-pdf 7/7 零漂移 | 预登记消耗（L56 ③） |
| — | iter-5 | batch3 频道总数 91→93 | note 双频道入网终态 93 | iter-4 交接二次受控登记（L55 ⑨） | batch3 9/9；ipc-contract 59/59 自动入网零编辑 | 交接登记兑现（L56 ③） |

- **palette 链汇总**：41→42（iter-3 view.weekly）→43（iter-4 view.review）→44（iter-5 note.encrypt）——逐迭代一动作三次受控登记（第三触发族体例）；**≤3/批纪律达标零折叠**（>3 评审不触发——L49 ⑥ D6）；44 顶格 → 批 4+ 强制复核登记（§8.1）。
- **零碰撞面核验登记（预读消费 + 逐迭代实证）**：siyuan 族 192 加性过滤零行为变更（既有夹具全未加密 markdown——planner 67/convert 43/engine 48/client 23/store 11+manager 17 现值零漂移 L49 ⑧）；note-service 30 钩子加性挂载零变更；batch1 推送 8 钉零漂移（批 4 四频道全 invoke 零推送——spec §5 L105/L106 无推送语义自证）；ipc-contract 59 零编辑（Object.entries 循环三覆盖自适应入网——编排者批 3 亲读结论承用）；设置三族零碰撞（C106 零设置行裁定 + P2-1 测试体零编辑）；icon 零新增（x/check-square/calendar-days 三复用自证 L49 ⑧）；频道线名四枚/频道总数三数钉/MCP 18 钉/SRS_VERSION=1 钉/载荷类型三名/周界语义/openTab 幂等唯一集/窗口有界性数值例/INDEX_FILE_VERSION=1/FRONTMATTER_KEYS 九键序逐字零动（test-plan §10.6 零触面自证清单承用 + filestats skip/only=none ∧ any=none）。
- **零停线登记**：批 4 全序受控点**零停线裁决事件**（对照批 3 三实例 L42-L44 协议五步链——批 4 全数预登记消耗或同族发现披露制：施工代理零触登记面保持，无「预登记外钉碰撞」停线事件；mcp-custom-attrs 第三钉/batch3 频道钉两项实测发现均走同族受控同步+advisory 披露而非停线）。

---

## 5. 受保护基线（零弱化实证）

### 5.1 点名四族（任务书 §5 面——iter-5 代理亲跑 + 本轮复跑全量复核）

| 族 | 例数 | 零弱化实证面 |
|---|---|---|
| siyuan 族 | 192（planner 67/convert 43/engine 48/client 23/store 11；另 siyuan-sync-manager 17 独立套件） | C106 排除 = 加性过滤零行为变更（L49 ⑧ 预读判定+L56 ⑤ 亲跑）；钩子行为回环 = b4i5-hooksim B 族 7 例（push delete-remote 零排除+pull skip 词族+trash-local 零——本轮 tsx 重跑全符） |
| note-service | 30 | NoteKeyStore 接口 setter 晚注入加性钩子——既有 30 例未加密路径零变更（L56 ②）；行为回环 = hooksim A 族 20 例（read 透明解密/update 再加密/listAll 占位/锁定态零写面——本轮重跑全符） |
| ipc-contract | 59 | 零编辑通用断言——Object.entries(IPC) 循环三覆盖（preload/main/handlers）自适应 srs/note 四频道入网（L55 ⑤「通用断言自动入网零编辑」）；PUSH_CHANNELS 硬编码集合零触（批 4 零推送） |
| batch1-contract-guards | 10 | 推送 8 钉零漂移（四频道全 invoke）；L84 PREFS 钉受控双钉同步（§4.1）；10/10 全绿逐迭代在册 |

### 5.2 其他点名面终态（逐迭代登记消费 + 本轮复跑全量 124 套件全绿 nonGreen=0）

prefs-service 65（六钉 toEqual 零漂移+getData 物化裁定）/ prefs-view-state 8 / mcp-tools 56（17→18 钉受控）/ mcp-batch3-tools 21 / mcp-custom-attrs 4（第三钉受控）/ shortcuts 131（overlayOpen 20→21 四处同步）/ bulk-pdf-plan 7（it/expect 零漂移——41→44 三阶段钉）/ batch3-contract-guards 9（频道钉 89→91→93 两段）/ item-list 族 4+4 / headings 34 / preview-text 21（P2-4 源面扩展测试体零编辑）/ templates 17 / template-slash 14 / search-syntax 62 / url-sanitize 30 / related-notes 20 / config-store 73 / frontmatter-custom 20 / settings-dialog 10 / settings-search 11 / tokens 13 / icon-governance 20 / quick-capture 10 / capture-inbox 10 / main 十件 214 等——**全数绿态零弱化**（本轮复跑逐套件 status 扫描 nonGreen=0 实证）。

### 5.3 批次级计数面终态（批 3 终态 → 批 4 终态）

| 面 | 批 3 终态 | 批 4 终态 | 增量构成 |
|---|---|---|---|
| IPC 频道键集 | 89 | **93** | +4 = srs:due/srs:grade/note:encrypt/note:decrypt（C100/C101 零新频道裁定 L108「零 IPC 或只读复用」） |
| MCP 工具数 | 17 | **18** | +1 = list_due_cards（只读；spec §5 L120「14→17（批 3）→18（批 4）」链） |
| palette 动作数 | 41 | **44** | +3 = view.weekly/view.review/note.encrypt（≤3/批达标；顶格预警链 §8.1） |
| overlayOpen | 20 | **21** | +1 = noteKeyDialog（C-19 模块级信号源；reviewSession 非模态零入名单） |
| PREFS_VERSION | 3 | **4** | viewState.split{enabled,ratio}+v3→v4 迁移四件套 |
| 设置行 | 32 行十分区 | 32 行十分区（零变化） | C106 零设置行裁定；P2-1 归一化零元数据变更 |
| icon 名单 | 30 | 30（零新增） | x/check-square/calendar-days 三复用自证 |
| INDEX_FILE_VERSION | 1 | 1（零触） | C100 只优化读路径红线（#8 it12 钉绿保持） |
| FRONTMATTER_KEYS | 九键序 | 九键序（零漂移） | OQ7 就地关闭（C105 零 fm 键+C106 零明文 fm 键——fm 全数密文内；noteFingerprint 七字段零变化 :132-143 实读） |
| 新常量 | — | SRS_VERSION=1 / SRS_DUE_MAX=200 / VIRTUAL_OVERSCAN=5 | 侧车调度/虚拟滚动 overscan（constants §1.2 追加段体例） |

---

## 6. 桌面推演汇总（本轮重跑七脚本实测 + 登记双源——全符）

| 脚本 | 迭代 | 登记（DECISION-LOG/笔记） | 本轮重跑实测 | 断言族构成 |
|---|---|---|---|---|
| b4p2-desksim.js | Phase 1 QA 轮 | 57 枚（test-plan §6-2 登记仓外）+ 桌面验算拦截三件（L49 ⑩——B3 夹具期望写错当场拦截修正族） | 登记消费（Phase 1 历史面） | 八文件初版期望值实算 |
| b4p2r-desksim.js | Phase 2 QA 轮 | 52/52 FAIL 0（L50 ⑨ 五捕获：CRLF 块边界/shouldLoadContent 激活判定/EF 浮点漂移 toBeCloseTo×2/无效评分 no-op 退役改评分轨迹记录例） | 登记消费（受控更新对齐期望值全锁定表重实算——gate 目录 33,360B） | 对齐后八文件期望值重实算 |
| b4i1-desksim.js | iter-1 C100 | 23/23 PASS（L52 ⑥ 建件前兑现） | **23/23 PASS 0 FAIL** ✓ | A 窗口 9+B 分片 7+C 边界探针 7 |
| b4i2-desksim.js | iter-2 C99 | 25/25 PASS（L53 ⑦） | **25/25 PASS 0 FAIL** ✓ | A reducer 9+D prefs 9+E 迁移 7 |
| b4i3-desksim.js | iter-3 C101 | 12/12 PASS（L54 ⑦ TZ=Asia/Shanghai 实现与镜像逐字同构） | **12/12 PASS 0 FAIL** ✓（TZ=Asia/Shanghai node v24.21.0 复核确认） | 周界 5+计数 4+附验 3 |
| b4i4-desksim.js | iter-4 C105 | 47/47 PASS（L55 ⑦） | **47/47 PASS 0 FAIL** ✓ | E 调度 22+F 围栏 13+G 队列 7+D 服务 4+S 串行 1 |
| b4i5-desksim.js | iter-5 C106 纯函数 | 29/29（L56 ⑦ 第一脚本） | **29/29 PASS 0 FAIL** ✓（scrypt 单发实测 46ms） | H 信封/往返/随机/容错/分类/判别/零泄漏 |
| b4i5-hooksim.mts | iter-5 C106 钩子回环 | 29/29（L56 ⑦ 第二脚本——tsx 实跑 A/B/C 族） | **29/29 PASS 0 FAIL** ✓（tsx 重跑） | A 读写钩子 20+B 思源排除 7+C 指纹 2 |
| b4i5g-desksim.mts | iter-5g P2 | 49/49 PASS 0 FAIL（L57 ⑤ 超越可选口径——真实模块导入直读仓内源文件非复刻含修复前根因对照/受控钉镜像） | **49/49 PASS 0 FAIL** ✓（tsx 重跑） | H1 归一化 10+H2 回环 10+H3 heading 族 16+H4 title 3+H5 静态 7+H6 零变更 3 |

- **汇总**：本轮重跑七脚本 = **214 断言 0 FAIL 全符登记**（5 枚 .js node 直跑 + 2 枚 .mts tsx 实跑）；Phase 3 六迭代桌面推演合计 23+25+12+47+58+49 = 214（b4i5 = 29+29 双脚本 58）——建件前纪律 §0.4-⑧ 全兑现（iter-1 首枚 + 后续逐轮承用）。
- **iter-1g 未触发登记**：守卫为单点无状态判定——任务书「若复杂」条件不成立（笔记 §4.4 登记理由 L51 ⑤）。
- **踩坑登记**（L52 ⑧/L56 ⑧/L57 ⑧ 消费 + 本轮实证）：npm/node 不在 cmd PATH（便携 node E:\tool\node-v26 前缀解决）；npm notice 污染 vitest JSON（b4i1/b4i2 件首行污染本轮解析实证——首 `{` 剥离口径兑现；vitest exit 255 无输出族）；tsx CJS top-level await；cmd 同行 set %VAR% 解析期为空致字面量目录 stray（已清）；管道 findstr 退出码误报（以 JSON 文件为准）；findstr 中文码页不可靠三度复发（node -e 检索兑现——本轮 DECISION-LOG 读取同坑同口径）。

---

## 7. 知识库沉淀（Cognee project-LocalKnowledgeBase 各迭代 data_id 登记——源 DECISION-LOG L49-L57）

| 阶段/迭代 | dataset | data_id | 状态登记 |
|---|---|---|---|
| Phase 2 架构师线 | project-LocalKnowledgeBase | 未返（remember 超时特征串复核确已入库——批 3 先例口径） | L49 ⑨ 在册 |
| Phase 2 设计师线 | project-LocalKnowledgeBase | fb9009e8 | 已入库（L49 ⑨） |
| Phase 2 QA 线（红相位落仓） | project-LocalKnowledgeBase | 253c079c | 已入库（L49 ⑨） |
| Phase 2 QA 受控更新（第二十一枚） | project-LocalKnowledgeBase | 6da12443-d92b-4181-9c39-f13da2fd4f89 | 已入库（L50 ⑪） |
| iter-1 C100 | project-LocalKnowledgeBase | a7d7dacb | cognify 完成（L52 ⑦） |
| iter-2 C99 | project-LocalKnowledgeBase | 994988d6 | 已入库（含 getData 物化裁定/踩坑两条/碰撞面盘点法——L53 ⑨） |
| iter-3 C101 | project-LocalKnowledgeBase | 未返 | cognify 完成（L54 ⑨） |
| iter-4 C105 | project-LocalKnowledgeBase + agent-memory | 7599d223 / ed8cc8ef | 双线完成（L55 ⑧） |
| iter-5 C106 | project-LocalKnowledgeBase | 未返 | 已入库（含踩坑四条——L56 ⑧） |
| iter-5g P2 | project-LocalKnowledgeBase | 未返 | 已写入（PipelineRunCompleted——L57 ⑨） |
| **QA 报告轮（本报告）** | project-LocalKnowledgeBase | 见交付消息 | 本代理 remember 写入（批末代录归编排者——L57 下一步在册） |

- 批末代录面：v0.20.0 打包线/rig 线 data_id 归编排者批末代录（L57 登记；批 2 e37b5190 先例同构）；本表仅登记 QA 线与施工迭代线既有登记，未返四项如实登记不新造数字。

---

## 8. 议题面交接（批 4+ 候选——如实登记禁掩盖）

### 8.1 议题登记

| 议题 | 出处 | 交接状态 |
|---|---|---|
| HeadingInfo lineIndex 迁移轮五步 | 批 3 L41 预登记（batch3/system-design L441 全文五步：①headings.ts renderer/lib→shared 模块迁移（纯文本解析零 DOM——shared 可达性天然成立）②HeadingInfo += lineIndex: number（构建单点填充——ATX=标题行/Setext=段落起始行口径，batch2 §4.4 语义保留）③headings.test 随迁+全对象 toEqual 受控更新（编排者授权链）④双侧归一细化落地（normalizeHeadingText 单源可达后 resolveBlockAnchor 消费）⑤import 面改址（大纲/折叠/目录消费面+block-embed 消费面——grep 三族预检义务）；触发条件 = 真实消费方出现或批 4+ 编排者治理排期）+ L49 OPEN 延续（批 4 零消费方五特性逐一核验在册） | **OPEN（批 4+ 候选）**——批 4 零消费实证（C100 分片零解析断言/headings 34 受保护零触/test-plan §5.2 ⑩ 族低危预检兑现） |
| related-notes 增量缓存升级路径 | OPEN-DECISIONS L20 Resolution（增量缓存服务不落地——架构师五理由：冷构建=批 1 已裁定承接面/MCP 侧失效无跨进程协议/mtime 检查=逐篇 stat 热点冲突/成本超特性边界/施工序饱和；批 3 C94 同源层已落 shared 纯函数直调） | 升级路径在册（批 4+；批 4 零消费延续——related-notes 20 例受保护绿） |
| 批 3+ 议题六项 | 批 3 报告 §7.6（iter-5 §6⑥）：①主窗关闭最小化到托盘常驻（window-all-closed 与收集窗并存交互后果）②全局快捷键自定义配置面③收集窗位置/大小持久化④收集窗笔记列表/历史面（陈旧列表边缘——mtime 乐观锁+NotFound catch 保输入兜底）⑤状态栏降级披露频道面（需频道或时序面设计）⑥alwaysOnTop 置顶/min 尺寸/草稿 hide 保留/托盘四项菜单扩展（D2 分歧面承接） | OPEN（批 4+；rig-0.20.0 走查面承载视觉核验） |
| palette 44 顶格预警链 | L49 ⑥ D6（41→42→43→44 逐迭代一动作三次受控；>3 折叠评审不触发）+ 批 2 §6.5 预警链先例族 + L41「palette 两枚顶格 41 零折叠+批 4 >3 评审预警」 | **44 顶格 → 批 4+ 强制复核登记**（下批动作 >0 即触发评审面；view.split 拖拽 = 44 延期候选位让渡登记 L56 ⑥） |
| 「十分区全渲染」结构扩展读法 | iter-5g §4-①/§6-1（L57 ⑥）——机制面已全承载（7→8 既有结构全渲染）；二分无头 = C81 初始设计族（divider 钉 8 在册）；结构扩展 = divider 钉 8→10 受控同步义务 | **归编排者裁定**（修复轮/批 4+ 候选——若裁定执行：divider 钉 8→10+settings-dialog 断言族随批；sectionMatchKey 半角括号口径扩展面同登记 iter-5g §6-4） |
| 批 2 遗留 advisory 三项 | 批 3 报告 §7.5 零承接登记（L110 死断言最小修正/五文件四闸头注逐字扩展/CSS 扫描域治理）+ L49 收敛轮候选登记非阻塞 | OPEN 延续（批 3 零承接/批 4 零承接如实登记——均受保护面测试编辑须编排者授权通道；归批 4+ 或编排者台账） |
| iter-3g A1 断言缺口承接 | L49「iter-3g A1 断言缺口承接 = Phase 4 QA 轮登记」——P2-4 已源面落地 heading 族扩展（preview-text.ts 243→254L） | **承接登记**：preview-text.test 21 例测试体零扩展（收敛轮零测试编辑纪律）——heading 族新覆盖断言面 = QA 编写面候选（既有 21 例绿自证零回归；扩展须编排者授权链）；A2-A4 三项治理纪律登记延续 |
| OQ5/OQ6 代理裁定待用户复核 | OPEN-DECISIONS L12/L13（主案确认——架构师 §8 五条/六条核验在册 L49 ⑦）；OQ7 复核通过就地关闭（L14 Resolution 补记） | 状态延续（用户可随时否决 = 打回修正；批 4 实现面与主案一致实证：C105 ```srs 围栏零 fm 键+C106 密文内 fm） |

### 8.2 施工轮承载面汇总登记（延期面全录——禁掩盖）

ItemList 窗口化接入（item-list 族 8 例回检义务）/行高常量族 CSS 实测标定/C100 调度器编排；C99 信号源壳/TabBar/分屏双 pane/CONFLICT UI 交互面；C101 WeeklyView/ItemList weekly 分支/ViewModeSwitch 四段/周态持久化缺口深化；C105 ReviewView 组件/分段控件五段/键盘 1/2/3 键位预检/normalizeViewMode 值域；C106 NoteKeyDialog 组件/阅读区锁定态/「已加密」徽标/MCP encrypted 标志投影增补（MCP 三文件零触碰红线）；P1-1 rig 复验承载（C96 双路径焦点保持+menu 态自关+C102 affordance 明暗双底）。

### 8.3 rig-0.20.0 补面（装机版叙事——L49/L57 登记）

C94/C105 MCP 双端同源回环 e2e（list_due_cards 真实客户端 stdio 同轮承载——spec §12 步 4）+ P2-1/P2-3/P2-4 走查目验（设置对话框分区头运行时目验 c94-settings 族截图续篇/title 悬停 affordance/搜索行 snippet 起首 heading 剥离前后对照 S4 面）+ test-plan §7.1 五行缺口全数（C100 万条检索 <1s 实测/ItemList DOM 面、C99 标签条/分屏拖拽/CONFLICT UI、C101 EmptyState/数据源接线、C105 复习会话终态卡单面/状态栏披露、C106 解锁浮层/锁定披露/safeStorage 密钥链）。本报告覆盖面 = 自动化测试面（vitest 全量 + 台账守恒 + EARS 条款级映射 + 反作弊门 + 受控链）；视觉/交互/实库行为不在本报告裁决范围（批 1/批 2/批 3 报告同口径声明）。

---

## 9. IS_PASS 判定

- **verdict：IS_PASS**（批 4 测试面放行 + 全绿点确认 + Phase 4 派发条件 met）
- **五要素依据**：
  1. **台账 2200/2200/0+tc0**：本轮复跑 JSON 亲验（success=true/2200/2200/0/pending 0/todo 0/124 文件/nonGreen 0/zeroTest 0+tsc 零诊断）+ 八 JSON 点位轨迹链全符（§1.2/§1.3/§1.4 守恒八等式闭合）——iter-5 门禁台账精确一致零偏离。
  2. **受保护基线零弱化**：点名四族 siyuan 192/note-service 30/ipc-contract 59/batch1 10 全绿实证（§5.1）+ 全量 124 套件 nonGreen=0（§5.2）+ 批次级计数面终态全登记（§5.3）+ 七迭代零测试体编辑（受控授权面外）mtime 自证。
  3. **受控同步全登记**：第二十一枚 QA 受控更新 + PREFS 3→4 双钉 + MCP 17→18 三钉 + palette 41→42→43→44 三连 + overlayOpen 20→21 + batch3 频道钉 89→91→93 两段 + 两项实测发现同族披露（§4.1 全序表）——零停线零预登记外碰撞。
  4. **桌面推演全过**：七脚本 214 断言本轮重跑 0 FAIL 全符登记（§6）+ Phase 1/2 QA 轮 57+52 枚登记消费——建件前纪律全兑现。
  5. **零停线零 stray**：逐迭代足迹核验「恰 N 文件零 stray」全登记（L51-L57）；本轮报告轮足迹 = 本报告 1 文件新增（scratch 全仓外）；测试面零触碰 mtime 实证（八 QA 文件 08:21:26-08:30:02 窗与 L50 ⑥ 登记全等）。
- **blocking：0 项**（无行级阻断证据；受控点全数授权闭环；停线协议零触发）。
- **advisory 清单（如实收编——禁掩盖）**：
  1. 任务书 §0「v0.20.0 智能与收集」记名 = 批 3 v0.19.0 主题——批 4 主题权威 = spec L50/PRD L235「工作区与收官（装机版）」（本报告以权威文档面为口径）。
  2. 任务书 §0 五特性列「C100/C102/C101/C105/C106」中 C102 = 批 3 特性编号——批 4 五特性权威 = C100/C99/C101/C105/C106（spec §2 表①-⑤/PRD L235/test-plan §4/L49 施工序互证；DECISION-LOG L56 同族表述差异在册）；C102 本批仅 affordance 微行搭载面。
  3. 任务书 §2 分布「shared 41/core 8/main 10/renderer 47/mcp 18」与本轮双口径实测不符（唯一相符 main 10）——实测 core 33/main 10/mcp 3/renderer 56/shared 22 为准（§2.1；疑似口径混淆推测登记非结论）。
  4. L51 ③ iter-1g 快照「缺 2 源镜像」门禁发现 vs 本轮现态核验镜像 2 枚在位（目录 mtime 08:38:18 施工窗内）——现态为准差异登记（早期扫描时点面推测）。
  5. L55 ④ iter-4 快照「16 文件（15 源文件镜像+笔记）」vs 现态实测 16 文件 = 14 源镜像+README.md+笔记——计数全符构成表述差异登记。
  6. 编排者独立重跑环境阻塞披露链（L52-L56 vitest exit 255/npm notice 污染）——本轮 QA 复跑兑现终态 JSON 证据（gate 目录首册）；b4i1/b4i2 JSON 污染前缀解析口径登记。
  7. iter-4 足迹代理自报 17 vs 门禁核验 16 轻微差异（L55 ① 登记不越权处置）。
  8. batch3 L131 登记缺口 + mcp-custom-attrs 第三钉漏登——两项 QA 碰撞表登记缺口同族受控同步+披露（advisory 补登记候选；碰撞表完整性教训登记：台账守恒反推双钉必须同步）。
  9. iter-3g A1 断言缺口承接状态（P2-4 源面落地/测试体零扩展——QA 编写面候选 §8.1）。
  10. palette 44 顶格预警链批 4+ 强制复核 + 「十分区全渲染」结构扩展归编排者裁定 + 施工轮承载面汇总（§8 全录）。
  11. numTotalTestSuites 口径陷阱（611 vs testResults.length=124 权威——L49 ⑩ 583 同族登记）；weekly 周态持久化缺口（用户不可观测面）；prefs L345 探针 4→5 后续候选；sectionMatchKey 半角括号口径扩展面。
- **evidence**：
  - 复跑实测：vitest-b4p4.json node 解析（§1.3 全表）+ tsc-b4p4.txt 零诊断 + stdout 清洁面登记。
  - 轨迹链：八 JSON 点位本轮逐件解析（§1.2 表证据列）+ 守恒八等式实算闭合（§1.4）。
  - 八文件面核验：§2.2/§2.3 表（sha16 八枚重算全等 + 字节/行数/it/expect/describe 实读 + mtime 窗全等实证）。
  - 分布双口径：vitest JSON dist + fs walk 全符（§2.1）。
  - 受控全链：§4.1 全序表（十行）+ palette 链 + 零碰撞面 + 零停线登记。
  - 桌面推演：§6 表（七脚本本轮重跑 214 断言 0 FAIL）。
  - 议题面：§8 三表全录（议题八项/施工轮承载面/rig 补面）。
  - 报告落盘：`E:\workspace\商城\knowledge-base\deliverables\expert-team-20\batch4\test-report.md`（行数/字节/SHA256 见交付消息，UTF8 口径）。

---

## RoleVerdict（回传编排者）

- **verdict**：IS_PASS（批 4 测试面放行 + 全绿点确认——2200/2200/0+tc0 本轮复跑独立复核成立）
- **blocking**：0 项（受控点全序授权闭环零停线；复跑零偏离；桌面推演全过；足迹零 stray）
- **advisory**：如实收编清单十一项（§9 advisory-1..11——任务书口径差异三项/快照现态差异两项/环境坑披露链/足迹轻微差异/碰撞表登记缺口两项/A1 承接/议题面四项/口径陷阱杂项）
- **evidence**：
  - 复跑实测：vitest-b4p4.json——success=true/2200/2200/0/pending 0/todo 0/testResults.length=124/八文件逐套件 84/84 全 PASSED/nonGreen=0/zeroTest=0（§1.3）；tsc-b4p4.txt 零诊断（仅 npm notice 两行）
  - 守恒表：§1.4 八等式实算闭合（收集 2134→2150→2157→2166→2190→2200；通过 2118→2134→2148→2157→2184→2200；失败 16→16→9→9→6→0；收集失败 6 套件→0；tc 29→27→10→9→1→0）
  - 轨迹链：八 JSON 点位本轮逐件解析全符（gate 六件 + _scratch-b4 两件）+ 终态三点互证
  - 八文件面核验：§2.3 表（行数 1340/it 84/expect 177/describe 20/字节 105,637——sha16 八枚与 L50 ① 登记逐枚全等）
  - 受控全链：§4（十行全序表 + palette 41→44 链 + 零碰撞面 + 零停线登记）
  - 桌面推演：§6（七脚本 214 断言本轮重跑 0 FAIL 全符登记）
  - 议题面：§8（八项议题/施工轮承载面/rig-0.20.0 补面全录）
  - 全绿点声明：§0/§9（iter-5 笔记 §0 素材消费 + 本报告复跑独立复核互证 + 受保护绿面全数点名）
  - 报告落盘：`E:\workspace\商城\knowledge-base\deliverables\expert-team-20\batch4\test-report.md`（行数/字节/SHA256 见交付消息，UTF8 口径）