# b3-iter-3g 迭代笔记（批 3 治理搭载——C-17 snippet 去记号 + 4a BUILTIN_DESCRIPTIONS 单源化）

- 日期：2026-12-24 ｜ 施工序：③g 位（①C94→②C95→③C96→**③g 本轮**→④C109→⑤C102）
- 任务性质：**纯治理搭载**——零新特性/零新频道/零新测试文件/零升版/零新增依赖（任务书 §0 红线全兑现）
- 裁定依据：DECISION-LOG L41（批 3 Phase 2 门禁）「C-17 snippet 去记号+双源漂移 4a BUILTIN_DESCRIPTIONS 单源化=合并治理搭载 iter-3g（置 C96 后——templates.ts 同文件冲突规避）」；设计原文 = batch3/system-design.md §6.2（议题 2，动手前实读）+ §6.4（议题 4，动手前实读）
- 落位事实：iter-3 applyTemplateInsert 已落 lib/templates.ts（:241，全文件 257 行）——templates.ts 冲突面已消解，本轮零阻碍（编排者实测口径承用）

## §0 台账对账（起终一致——零回归声明）

| 项 | 起点（编排者 iter-3 门禁在册） | 终态（本轮实跑） | 对账 |
|---|---|---|---|
| vitest 总量 | 116 文件 / 2096 收集 / 2093 过 / 3 败 | 116 文件 / 2096 收集 / 2093 过 / 3 败（vitest-b3i3g.json numTotal/numPassed/numFailed 实测） | ✓ 零漂移 |
| RED 区 | guards clip 侧 it2/it3/it7 唯余 | batch3-contract-guards 3 案一位未动（it2 clip:fetch/clip:save 线名 undefined / it3 频道总数 87 vs 89 / it7 KbApi.clipFetch 零命中——JSON 逐例核验）= iter-4 C109 面正确形态 | ✓ |
| collect0 | clip-snapshot/capture-inbox 两套件 | 两套件 TS2307 导入失败面不变（JSON status=failed assertions=0 形态） | ✓ |
| typecheck | 3 = TS2307×3（clip-snapshot 2 + capture-inbox 1） | 3 = TS2307×3 同分布（clip-snapshot L62/L64 + capture-inbox L59）；施工面 5 文件零类型错误零 TS6133/TS7006 | ✓ |
| 定向四族 | —（本轮新增实测面） | 60/60 全绿（vitest-b3i3g-targeted.json：preview-text 21 / templates 17 / template-slash 14 / item-list-search 4 / item-list-lock-badge 4） | ✓ |

**零回归声明**：收集数不变 / 新 RED 零 / 通过数不降——三硬门禁全命中。测试体零编辑（预检三族碰撞零——§2；施工窗 21:20:15-21:20:22 内 116 测试文件零触碰——§4）。

## §1 施工面落实（恰 5 文件——足迹预期兑现零 stray）

| 文件 | 行数（前→后 Δ） | sha16 | 改动点行号 | 口径裁定 |
|---|---|---|---|---|
| src/shared/preview-text.ts | 212→243（+31） | 7F7DD48093F32A02 | L13-15 头注增量 3 行；L33-37 共享常量区（LINK_SYNTAX_RE_G L34 / INLINE_CODE_RE L37——自 extractPreviewText 函数内联正则提升，源文逐字同）；L122-123 步④常量引用；L126 步⑤常量引用；L222-242 iter-3g 分区（分区注 4 + docblock 9 + stripSnippetMarks 函数 7） | 「本体零改动」= 逻辑零改动（§6-D5 裁定）；21 例绿基线自证 |
| src/renderer/components/ItemList.tsx | 677→680（+3） | 77B0D18C88F9AC3B | L47 import 面 + stripSnippetMarks；L562-564 JSX 注释 3 行（C-17 登记）；L566 Highlighted 入参 = stripSnippetMarks(hit.snippet) | 搜索行 = 本轮唯一消费点；高亮查询词口径不变（searchQuery 原样透传）；:553 回落零改动（位置未动——插入点在其下） |
| src/renderer/lib/templates.ts | 257→276（+19） | 42722007D442363D | L17-20 头注增量段；L91-105 单源区（BUILTIN_DESCRIPTIONS L92-98 三条目 verbatim + customSummary L100-105 40 码点截断 verbatim）——落位 BUILTIN_TEMPLATES（L90 闭合）邻近区 | 模板域语义归属（system-design §6.4）；两副本现值实读一致后 verbatim 迁出 |
| src/renderer/components/TemplateDialog.tsx | 132→118（−14） | FAF02CBC8BC162C2 | L4 头注「摘要行 = 常量描述文案」改址同步；L14 import 三名合并单行（BUILTIN_TEMPLATES, BUILTIN_DESCRIPTIONS, customSummary——任务书 verbatim 序）；旧 L19-32 本地副本 14 行删除（组件前移 L19） | 消费点 :97→:83 / :119→:105 零行为变化（§6-D7 行号漂移登记） |
| src/renderer/components/SlashMenu.tsx | 105→92（−13） | DC87358FBA9FB5E5 | L7「同语汇摘要行」→「单源摘要行」词级替换；L23-26 头注「摘要词族承载登记」段→「摘要词族单源登记」段（4→4 行改写）；L28 type-only import 保持 + L29 值 import 另立行；旧 L30-42 副本两区 13 行删除 | 消费点 :90→:77 / :102→:89 零行为变化；头注与实况一致纪律兑现（§6-D6） |

stripSnippetMarks 本体（L236-242，6 行代码 + docblock）：四记号族执行序 = 图片（IMAGE_SYNTAX_RE_G 既有共用）→ 链接（LINK_SYNTAX_RE_G '$1'）→ 行内代码（INLINE_CODE_RE）→ 强调（stripEmphasis 既有共用）——族序承接 extractPreviewText 相对序，图片先于链接为序必需（'![alt](u)' 链接族先行将耗 '[alt](u)' 留 '!' 残渣——桌面推演序 e1/e2 实证）；单一口径纪律：正则/函数全部复用文件内既有，零第二份。

足迹核验（b3i3g-filestats.js 实测）：施工窗 21:20:15-21:20:22（UTC）内 src 文件恰 5 = 上表清单零 stray；40 分钟宽窗 29 文件中其余 24 = iter-2/iter-3 已门禁窗归属（20:43-21:10 UTC，DECISION-LOG L42-L44 在册）；根守卫 package.json（18:34Z）/CHANGELOG（18:35Z）/package-lock（12-12）/tsconfig（12-10）全早于窗零触。

## §2 预检结果（三族逐一——碰撞零，停线协议未触发）

1. **templates.test named import 面**（只读实读举证）：templates.test.ts L7 = 五名（applyPlaceholders/BUILTIN_TEMPLATES/findDefaultTemplate/localDateStamp/localTimeLabel）；template-slash.test.ts L66 = 五名（同名族去 localDateStamp/localTimeLabel 加 applyTemplateInsert/findSlashTrigger/filterSlashTemplates）；shortcuts.test.ts L861 = 动态 import 解构 localDateStamp。新增 export（BUILTIN_DESCRIPTIONS/customSummary）= 纯增量；全测试树零导出枚举钉（无 Object.keys(模块)/命名空间断言面）——**碰撞：无**。
2. **template-slash 14 案零形状锁核验**：全文实读（209 行）= 12 纯函数案（applyTemplateInsert/findSlashTrigger/filterSlashTemplates/BUILTIN_TEMPLATES 绿守护/applyPlaceholders/sanitizeTemplateFileName）+ 2 源码守护案（commands.ts L195-202 / shortcut-table.ts L204-208——两文件本轮零触碰）；SlashMenu.tsx/TemplateDialog.tsx 源码零读、组件内部实现断言面零——组件内部变化不触其断言面。**碰撞：无**。
3. **item-list 族 4+4 预检**：item-list-search.test 4 案钉面 = buildTruncationNotice import 行（L48 区——非 :47）/list-header+search-trunc-hint+visibleHits.map indexOf 三定位序（:562 改动在 map 回调内，三定位全在其外序不变）/className="form-hint search-trunc-hint"/buildTruncationNotice( 计数恰 1 + CSS 面；item-list-lock-badge.test 4 案钉面 = badge badge-lock ×3/「已锁定」span ×3/badge-${note.meta.type}/isNoteLocked import 行 + locks 订阅行 + 调用计数 ×3——全部位于改动区（:47/:562-567）之外。全局钉面扫描（b3i3g-prescan.js：116 测试文件 × 6 关键行文本族 text={hit.snippet}/extractPreviewText(hit.snippet)/preview-text import 行/BUILTIN_DESCRIPTIONS/customSummary/stripSnippetMarks）= **零命中**。**碰撞：无 → 停线协议未触发（零测试体触碰）**。
4. 配套面：icon-governance.test 字形扫描（ItemList/TemplateDialog 登记站点 B2-B7/C1/B6）——本轮新增文本零字形字面量（注释面豁免口径 + CJK/ASCII 面），全量 20/20 绿自证；database-view.test L110「ItemList.tsx:54-59」= 注释性引用非源码读取（REF 扫描实证）。

## §3 桌面推演记录（建件前必做——批 3 先例族：iter-1 85/89、iter-2 32、iter-3 12/12）

- 脚本：C:\Users\87110\AppData\Local\Temp\expert-team20-gate\b3i3g-desksim.js（独立镜像，不入仓；先例 b3i3-desk-sim.js 同族）
- 结果：**44/44 全过，捕获 0 枚**（零捕获 = 镜像方案自洽——实现一次转绿零返工，iter-5「预验闭合」形态同族）
- 覆盖面：①stripSnippetMarks 四族口径 24 例（各族正反例：链接内联/引用式/空锚文本/未闭合负例、行内代码/双反引号、粗斜删/下划线 lookaround/词内负例/单星号负例、图片内联/引用式/裸感叹号负例；混合文本 2 例；族序依赖 e1/e2；空串/纯文本/退化符号/空白不折叠口径差；全局正则连续调用安全）②customSummary 迁出口径 8 例（首非空行 trim/空 body/40 码点边界/41 截断/U+20B95 代理对 40 不截与 41 截断零孤立代理对显式码元扫描/双副本 verbatim 三方 deepStrictEqual/全空白兜底）③ItemList 消费点口径 5 例（查询词命中面保持/跨记号查询词 C-17 动机实证——raw 形态零命中剥后命中/空查询单 text part/剥后空串空 parts/大小写不敏感）④extractPreviewText 提升等价性 2 例（17 语料旧内联形态 vs 常量引用形态全等——「本体逻辑零改动」证据面；子集自洽 5 样本 strip=extract 逐字同）
- 口径收敛（施工前经推演锁定）：族序 = 图片→链接→行内代码→强调（extractPreviewText 相对序承接）；子集不含围栏/HTML/块记号/空白折叠/截断（snippet = buildSnippet ±60 字符单行面产物——口径差登记 §6）。

## §4 受控与 advisory

- **受控 = 零（预期兑现）**：测试体零编辑红线——预检三族碰撞零（§2）→ 停线协议零触发；施工窗（21:20:15-21:20:22 UTC）116 测试文件零触碰实测（filestats 窗分类：窗内 6 测试文件 mtime 全属 iter-2/iter-3 受控窗 20:45:58-21:10:35——batch1-contract-guards/bulk-pdf-plan/icon-governance/settings-search/settings-dialog/shortcuts.test，DECISION-LOG L42-L44 在册归属，非本轮）；反作弊五禁零触（零删 import/零删测试/零弱化断言/零 any/零 tsconfig 弱化/零 skip——全量 2093 过自证）。
- **advisory 登记（新覆盖缺口 = QA 编写面——写测试角色≠写代码角色；归批 3 Phase 4 QA 轮或批 4 承接）**：
  - A1：stripSnippetMarks 新函数断言零（preview-text.test 21 例本轮零触碰——四族正反例/混合/空串/族序依赖夹具宜由 QA 编写面增补；桌面推演 24 例可作素材源）。
  - A2：单源化 import 面断言零（BUILTIN_DESCRIPTIONS/customSummary 迁出后行为零变化由既有 templates 17 + template-slash 14 案绿自证；新断言面归 QA）。
  - A3：ItemList 搜索行剥离消费点结构断言（item-list 族既有钉面不覆盖 :566 stripSnippetMarks 调用形态——钉面扩展须走编排者授权链，禁自改测试体）。
  - A4：共享常量单口径纪律治理登记（LINK_SYNTAX_RE_G/INLINE_CODE_RE——后续变更须引用常量零内联复制；测试面无常量名钉，属治理纪律登记非断言缺口）。

## §5 教训面

1. **工具面**：cmd.exe 破坏 node -e 内联脚本（正则方括号/引号嵌套——本轮 SyntaxError ×2 实录）→ 落盘 .js 脚本再执行固定手法（gate 目录）；devshim node 不支持 -I flag（ZCode.exe wrapper「bad option: -I」）——gate 目录 agent 自留脚本只读仓库面，裸 node 执行口径登记。
2. **口径面**：「既有 extractPreviewText 本体零改动」vs「如需复用内部正则提为文件内共享 const」双条款张力 → 裁定 = 逻辑零改动优先（单一口径纪律为硬条款「不得复制第二份正则口径」，机械提升替换为其唯一自然实现；正则源文逐字同；21 例绿基线 + 17 语料等价推演双自证）——双条款张力选可基线自证之裁定并全程披露（§6-D5）。
3. **残留扫描面**：删副本后残留词扫描须甄别「历史指称」与「现在时虚述」——本轮检查脚本 FAIL 一枚实为新头注自引假阳性（「前 TemplateDialog 逐模块副本与本文件副本俱退役」含「逐模块副本」字符串，历史指称合法）；真实残留 = SlashMenu L7「同语汇」1 处，词级清理兑现头注与实况一致纪律。
4. **行号漂移面**：删副本致消费点行号前移（TemplateDialog −14 / SlashMenu −13）——后续轮次引用旧行号须以新行号为准（§6-D7 登记；跨轮行号引用纪律延续 iter-3 先例）。

## §6 披露项（口径裁定清单）

- **D1**：ItemList :553 回落路径 extractPreviewText(hit.snippet) **保持零改动**——已含全清洗管线（围栏/图片/HTML/链接/行内代码/块记号/强调/空白折叠/截断七步），子集剥离应用属冗余清洗；任务书指定「保持零改动（口径登记披露）」。
- **D2**：FENCE_RE 同口径副本先例族（SlashMenu 旧头注自证「FENCE_RE 同口径副本先例族同构」）= 另一面，**不在本轮范围**（任务书 §3.4 登记）——新头注保留「登记为本轮范围外」指称。
- **D3**：SearchBar/advanced-filter/summary-view 词族**不在本轮范围**（任务书 §2.2「搜索行 = 本轮唯一消费点」——system-design §6.2「snippet 12 处引用实读」词族面不扩大）。
- **D4**：索引层零触碰红线达成——src/core/search/index.ts buildSnippet（:225-244）零改动（足迹窗证明：该文件不在施工窗 21:20 清单内）；MCP search_knowledge snippet 输出零变化契约面零波及。
- **D5**：extractPreviewText「本体零改动」口径 = **逻辑零改动**——L123/L126 两内联正则机械提升为共享常量（L34/L37）并引用，正则源文逐字同（LINK_SYNTAX_RE_G = 旧 L114 内联逐字；INLINE_CODE_RE = 旧 L117 逐字）；任务书单口径纪律条款「如需复用 extractPreviewText 内部正则，提为文件内共享 const」为优先裁定依据；21 例受保护基线绿（定向 + 全量双证）+ 17 语料等价推演为自证面。
- **D6**：SlashMenu L7「同语汇摘要行」残留词词级替换「单源摘要行」——任务书点名 L23-26 段必须同步；L7 同族残留按头注与实况一致纪律同步（词级最小面，零行为面）；L23-26 新段保留 FENCE_RE 范围外登记与 Icon 零使用句。
- **D7**：消费点行号漂移登记——TemplateDialog :97→:83 / :119→:105；SlashMenu :90→:77 / :102→:89（删副本致前移，行为零变化；实读核验在册）。
- **D8**：ItemList L562-564 JSX 注释 3 行 = 过程登记面——注释面豁免口径（icon-governance 词法剥离：注释整体不扫描）；零字形零 P0 命中（全量 icon-governance 20/20 绿自证）。
- **D9**：零升版零依赖零频道——package.json version 0.18.0 零触（mtime 18:34Z 早于窗）；9 runtime 依赖红线（package-lock 12-12 零触）；IPC 84 键面零增量（guards it3 红 = 87 vs 89 为 iter-4/5 待建面，本轮零触碰）。

## §7 Cognee

- 任务前 recall：query「snippet 去记号 BUILTIN_DESCRIPTIONS 单源化 preview-text 纯函数 ItemList 搜索行」top_k=5 → **命中 5 条**（project-LocalKnowledgeBase lexical 首条 = 议题落位五节裁定建议原文——C-17「preview-text.ts += stripSnippetMarks ~20 行+ItemList 搜索行渲染层应用+索引层零触碰」与 4a「单源化 lib/templates.ts（TemplateDialog:20-31+SlashMenu:30-38 双副本实读）」口径与任务书一致，纳入上下文指导执行）。
- 任务后 remember：dataset=project-LocalKnowledgeBase → **data_id=c4b66901-8f4f-4753-8d9b-1d28304bf08e**（PipelineRunCompleted 双——add+cognify；内容 = 本轮产物/台账/预检/推演/踩坑裁定/advisory/范围登记/命令/回滚锚点全要素）。

## §8 回滚锚点声明

- **快照 = 唯一回滚锚点**：deliverables\expert-team-20\snapshots\b3-iter-3g\ = 5 源文件镜像（相对路径保留：src/shared/preview-text.ts、src/renderer/components/ItemList.tsx、src/renderer/lib/templates.ts、src/renderer/components/TemplateDialog.tsx、src/renderer/components/SlashMenu.tsx）+ 本笔记。
- 保真自验（b3i3g-snapshot.js 当轮实测）：源==快照 SHA256 **5/5 MATCH**（7F7DD48093F32A02 / 77B0D18C88F9AC3B / 42722007D442363D / FAF02CBC8BC162C2 / DC87358FBA9FB5E5——双通道 node crypto 互证）。
- **git 不可用环境——严禁提交/推送**（环境事实 + 任务书红线；根守卫文件零触互证不打包不升版纪律）。
- 回滚方法 = 快照镜像覆写回原路径（5 文件）；真实库 E:\tool\zsk\data（junction→工作区知识库数据，33.3GB）与 E:\tool\zsk **零触碰**（本轮零写面——测试面仅 fixtures 临时库，全量 vitest mkdtemp 临时面）。