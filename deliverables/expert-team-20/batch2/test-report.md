# 批 2（v0.18.0）QA 测试报告 — expert-team-20

- 报告代理：QA 测试报告代理（批 2 Phase 4 测试报告编写面——**纯报告产物：本轮源码/测试文件零改动**；需要修正建议时写入本报告「处置建议」面，归编排者授权后续受控点执行）
- 日期：2026-12-24 ｜ 仓库：`E:\workspace\商城\knowledge-base` ｜ 批次：Phase 4 批 2 收官（施工 5/5 + 治理搭载 1：C85 日历视图 / C84 数据库轻量视图 / C87 文内查询块 / C86 块级引用与嵌入 / C108 模板斜杠 + C110 图标治理搭载 iter-1g）
- 数据口径：**一切数字消费自六份迭代笔记 + 门禁 JSON + DECISION-LOG 门禁条目，不新造数字**——门禁 JSON 五件（`C:\Users\87110\AppData\Local\Temp\expert-team20-gate\vitest-b2i2.json` / `vitest-b2i3.json` / `vitest-b2i4.json` / `vitest-b2i5.json` + `vitest-b2i5-baseline.json`）本轮 node 解析亲验（§1.4）；格式先例 = 批 1 报告 `deliverables/expert-team-20/test-report.md`（342 行）
- 环境口径：Windows cmd.exe + `set "PATH=C:\Users\87110\.zcode\devshim;%PATH%"`；vitest ^2.1.9；行数/哈希核验一律 UTF8（node fs utf8 split(/\r?\n/) 口径）/SHA256（Get-FileHash 与 node crypto 双通道互证惯例）
- 约束兑现：仓库源码与测试文件零改动（只读核验 + 本报告落盘）；git 零操作；package.json 零改动（v0.18.0 升版归打包代理并行面——DECISION-LOG L39 Phase 4 派发在册）
- P0 纪律：本报告算术记号 ✓/✗ 按过程文档元引用口径允许（DECISION-LOG 判例族：批 1 iter-4 笔记 L13-22 守恒算术记号先例 → 批 2 七轮扫描同族放行）；产品码面字形字面量零（码位引用一律 U+ 记法）/紫粉渐变零/bounce 零/Lorem 零/glob 字面量零——六模式自检见交付消息

---

## 1. 范围与方法

### 1.1 施工范围（六迭代 + 治理搭载）

| 迭代 | 特性 | 施工面 | 测试责任 | 笔记 |
|---|---|---|---|---|
| iter-1 | C85 日历视图 | 前端+后端双角色：calendar-view.ts/view-state.ts/CalendarView.tsx 新建 + ItemList/store/prefs-service/ipc 接线 | calendar-view 12 + prefs-view-state 8 = 20 例转绿 | snapshots/b2-iter-1/ITERATION-NOTES.md |
| iter-1g | C110 治理搭载（并行线转顺序搭载） | icon-paths 拆分三子文件 + 12 名落地 + 8 文件调用点迁移 + 注释面 U+ 记法清零 | icon-governance 19→20 + media-player 碰撞收敛 | snapshots/b2-iter-1g/ITERATION-NOTES.md |
| iter-2 | C84 数据库轻量视图 | database-view.ts/DatabaseView.tsx 新建 + preview-text countMediaReferences 只增 + store carve-out | database-view 14 例转绿 | snapshots/b2-iter-2/ITERATION-NOTES.md |
| iter-3 | C87 文内查询块 | shared/query-block.ts + QueryBlock.tsx 新建 + ViewerEditor pre 拦截 | query-block 11 例转绿 | snapshots/b2-iter-3/ITERATION-NOTES.md |
| iter-4 | C86 块级引用与嵌入 | wiki-refs parseBlockAnchor 单源 + wiki-links 块锚扩展 + block-embed.ts/BlockEmbed.tsx 新建 | block-anchor 16 例（14 转绿 + 2 守护） | snapshots/b2-iter-4/ITERATION-NOTES.md |
| iter-5 | C108 模板斜杠（收官=全绿点迭代） | templates.ts 斜杠三函数 + slash-menu.ts/SlashMenu.tsx 新建 + MarkdownEditor 接线 | template-slash 14 例（11 转绿 + 3 守护） | snapshots/b2-iter-5/ITERATION-NOTES.md |

### 1.2 TDD 测试先写与预期红纪律

- **红相位先写**（test-plan §1-§3）：QA 轮新增 6 测试文件 75 例（108 = 102 基线 + 6 新增）；起点基线 102 文件/1946 例全绿复核成立（27.07s/typecheck 0）。红相位全景：**108 文件/1984 收集 = 1951 通过（1946 基线 + 5 新增绿守护）+ 33 失败（预期红）+ 3 套件收集失败 37 例**（calendar-view 12 + database-view 14 + query-block 11——模块未建）；typecheck 噪声 64 = 根因族 23（TS2307×4 + TS2305×5 + TS2339×19）+ 派生族 36（TS7006——D-6 随建件自然清除）。33 红全数溯源未建模块/导出/接线，**零测试侧缺陷红**（test-plan §2 归堆）。
- **预期红名单逐迭代守恒**：RED 区 = block-anchor 14 + template-slash 11 一位不动至 iter-4/iter-5 各自转绿（§2.3）；绿守护 5 枚（block-anchor 2 + template-slash 3）+ 休眠侧 2 枚（database-view validateAttrValue/query-block 思源零转换——test-plan D-5 口径，建件后激活）。
- **转绿靠实现不靠改测试**：六迭代测试本体编辑仅受控授权面（§4 八枚全链登记），其余零编辑（各迭代禁触合规声明）。

### 1.3 反作弊红线与夹具四闸互检纪律

- **反作弊门五项**（test-plan §6 + 批 1 先例）：零删测试/零删 import/零弱化断言/零加 any/零 skip·only·xfail·快照——六迭代每轮禁触声明自证 + 编排者门禁亲跑（DECISION-LOG L33-39）。
- **夹具四闸互检纪律**（iter-1 case-5 教训沉淀，DECISION-LOG L34「四闸互检纪律（合法性/存在性 stat/剪枝/容量）沉淀」）：写路径夹具前置须四闸互检——合法性闸（assertValidId）/存在性闸（noteExists stat）/剪枝闸（pruneRecent）/容量闸。批 1 两枚同根因教训（报告 §6-5）经 case-5 事件固化为批 2 QA 轮标准动作（六文件头注「夹具互检披露」节全数在位——本轮亲验 §7-1）。
- **红相位掩盖族处置链**（iter-2 §9-7 固化三条）：①建件转绿前断言可满足性数学推演（互斥性/作用域/序纪律）；②「不可满足」上报必须双证（实现侧反证 + 断言消息语义还原）；③修后停线条款（下游被掩盖断言解封执行）收尾闸。执行记录 §5/§6。

### 1.4 本轮数据口径与独立核验面

本报告不新跑全量（编排者门禁亲跑产物为准），独立核验面五项（全部只读）：①门禁 JSON 五件 node 解析——numTotalTests/numPassedTests/numFailedTests/numPendingTests/numTodoTests/testResults.length/success 逐项与任务书及笔记登记吻合（§2.1 表）；②database-view.test.ts L110 死断言亲读（§7-2）；③icon-governance.test.ts L269 扫描域正则亲读（§7-3）；④六新测试文件头注互检披露扫描（§7-1）；⑤database-view.ts L80-85 FIXED_COLUMNS 实读（§7-2 修正案依据）。

---

## 2. 台账轨迹表（批 1 收官 → 红相位 → 六迭代 → 全绿点）

### 2.1 全链台账

| 阶段 | 测试文件 | 收集 | 通过 | 失败 | 收集失败 | typecheck | RED 区构成 | 事件 |
|---|---|---|---|---|---|---|---|---|
| 批 1 收官 | 102 全绿 | 1946 | 1946 | 0 | 0 | 0 | — | test-plan §1 起点基线复核成立（27.07s） |
| 红相位（QA 先写） | 108（+6 新增） | 1984 | 1951 | 33（预期红） | 3 套件 37 例 | 64 | 33 红 = prefs-view-state 8 + block-anchor 14 + template-slash 11 | 12.64s；64 = 根因族 23 + 派生族 36（TS7006） |
| iter-1（C85） | 108（103 绿 + 5 红） | 1996 | 1971 | 25 | 2 套件 25 例（database-view 14 + query-block 11） | 36 | block-anchor 14 + template-slash 11 | calendar-view 12 入集全绿 + prefs-view-state 8/8（case-5 修后；修前 1970/26）；typecheck 64→36（-28） |
| iter-1g（治理搭载） | 108（104 绿 + 4 红） | 1997 | 1972 | 25 | 2 套件 25 例（query-block 11 + database-view 14） | 36 | block-anchor 14 + template-slash 11 | icon-governance it 19→20（+1 收集）；media-player 碰撞案裁前 1971/26 → 第五受控点收敛后 1972/25；8.43s |
| iter-2（C84） | 108（104 绿 + 4 红） | 2011 | 1986 | 25 | 1 套件 11 例（query-block） | 21 | block-anchor 14 + template-slash 11 | database-view 14 入集全绿（裁前 12/14 = 1984/27；受控点③④收敛后 14/14）；typecheck 36→21（database-view 15 条消解） |
| iter-3（C87） | 108（106 绿 + 2 红） | 2022 | 1997 | 25 | 0 套件 | 14 | block-anchor 14 + template-slash 11 | query-block 11 入集**一次全绿**（449ms）；typecheck 21→14（query-block 7 条消解） |
| iter-4（C86） | 108（107 绿 + 1 红） | 2022 | 2011 | 11 | 0 套件 | 9 | template-slash 11 唯余 | block-anchor 14 红转绿（16/16 一次全绿 458ms——2 守护保持）；typecheck 14→9 |
| iter-5（C108 收官） | 108 全绿 | 2022 | 2022 | **0** | 0 套件 | **0** | **零** | template-slash 14/14（11 转绿 + 3 守护，4ms）；typecheck 9→0（零输出）= **批 2 全绿点** |

### 2.2 守恒等式逐条核验（本报告独立实算——源：六笔记终态对账 + 门禁 JSON 亲验）

| 守恒面 | 等式 | 核验 |
|---|---|---|
| 文件数 | 102 基线 + 6 新增 = 108（六迭代恒定；零删零增测试文件） | ✓ 闭合 |
| 红相位收集 | 1946 + 38 收集侧新增（75 = 38 已收集 + 37 收集失败侧）= 1984 | ✓ 闭合（test-plan §2） |
| 红相位通过 | 1951 = 1946 基线 + 5 绿守护（block-anchor 2 + template-slash 3）；1951 + 33 红 = 1984 | ✓ 闭合 |
| 收集逐迭代 | 1984 → 1996（+12 calendar-view 入集）→ 1997（+1 icon-governance 扩展案）→ 2011（+14 database-view 入集）→ 2022（+11 query-block 入集）→ 2022 → 2022 | ✓ 闭合 |
| 通过逐迭代 | 1951 → 1971（+12 calendar + 8 prefs）→ 1972（+1 治理案 −1 media-player 碰撞净零）→ 1986（+14 database）→ 1997（+11 query）→ 2011（+14 block-anchor）→ 2022（+11 template-slash） | ✓ 闭合 |
| 红余量逐迭代 | 33 → 25（prefs-view-state 8 转绿）→ 25 → 25 → 25 → 11（block-anchor 14 转绿）→ 0（template-slash 11 转绿） | ✓ 闭合 |
| 收集失败套件 | 3 套件 37 例 → 2 套件 25 例（calendar 入集）→ 2 套件 25 例 → 1 套件 11 例（database 入集）→ 0 → 0 → 0 | ✓ 闭合 |
| typecheck 链 | 64 → 36（iter-1 −28）→ 36（iter-1g 同分布）→ 21（iter-2 −15）→ 14（iter-3 −7）→ 9（iter-4 −5）→ 0（iter-5 −9） | ✓ 闭合（D-6 派生噪声全数随建件自然清除；零删 import/零加 any 消除） |
| 终态 | 2022 收集/2022 过/0 败/0 收集失败/0 pending/0 todo；typecheck 0 | ✓ 与门禁 JSON vitest-b2i5.json 亲验吻合（success=true） |

### 2.3 RED 区构成演进（一位不动纪律实证）

- 红相位 33 红谱系（test-plan §2 node 解析归堆）：`prefs.setViewState is not a function` ×5 + `viewState` undefined ×1 + IPC/preload 守护 false ×2 = prefs-view-state 8；`extractBlockAnchors is not a function` ×6 + `resolveBlockAnchor is not a function` ×8 = block-anchor 14；`applyTemplateInsert/findSlashTrigger/filterSlashTemplates is not a function` ×9 + commands/shortcut-table 源码守护 false ×2 = template-slash 11——**全数溯源未建面，零测试侧缺陷红**。
- iter-1/1g/2/3 四轮 RED 区 = block-anchor 14 + template-slash 11 = 25 一位未动（JSON 逐套件实测，六笔记 §0 对账表）；iter-4 后唯余 template-slash 11；iter-5 清零。media-player 碰撞案（iter-1g 裁前 +1 = 26）与 database-view 两枚（iter-2 裁前 +2 = 27）均为停线裁决面非 RED 区扰动——裁决收敛后归位（§5）。

### 2.4 受保护基线零弱化（spec §9 批次级纪律 L180）

命名六族 298 例（note-service 30 + bulk-service 31 + siyuan 族 192 + history-service 24 + draft-guard 8 + tokens 13）+ 批 1 九文件 + batch1-contract-guards 三重守护——六迭代全量跑逐套件点名全绿（iter-5 终态全数点名见 §10.3）；contract-guards 10/10（PREFS_VERSION 钉 2→3 受控更新绿——iter-1 受控点三）；ipc-contract 59/59（通用断言自动入网 prefs:setViewState 新频道：preload 覆盖/handlers 注册/命名正则/唯一性四面——test-plan §5「预期零触碰」兑现）；shortcut-table 插位经 shortcuts 131/131 绿零漂移。

---

## 3. 五特性 EARS 覆盖映射（spec §9 条款 → 测试套件 → 例数 → 绿态）

锚点口径：条款行号 = `deliverables/expert-team-20/docs/spec.md` §9（批次级 L179-183；C85 L192 / C84 L193 / C87 L194 / C86 L195 / C108 L196）；映射明细消费 test-plan §4 表 + 各迭代笔记终态；「覆盖」= 有自动化用例钉死且终态绿；渲染/交互面缺口归 rig（§9.1）。

### 3.1 批次级通用 EARS（spec §9 L179-183）

| 条款 | 映射 | 状态 |
|---|---|---|
| typecheck + npm test 全量通过；受保护基线零弱化；计数以当轮实跑为准 | 本报告 §2 全链守恒 + 门禁 JSON 五件亲验 + §2.4 受保护面点名 | 覆盖（终态 2022/2022/0 + tc0） |
| UI 渲染字符串 P0-1 正则零命中（图标一律 Icon 组件） | icon-governance 20/20（iter-1g 后）+ P0 七轮扫描零命中（§8）+ iter-1g renderer raw 扫描 42 行→0 行 | 覆盖 |
| 960px 最窄窗口无竖排/溢出/遮挡（rig 双档截图） | 无自动化映射（无 jsdom，渲染层源码级结构断言惯例） | 缺口 → rig 第二波（§9.1） |
| 新面板键盘全路径（入口/Tab+方向键/高亮/Esc 焦点回还） | 源码级：shortcut-table slashMenu 组末插位四处同步①② + shortcuts 131 绿 + template-slash it14 守护；交互实测无自动化映射 | 部分覆盖，交互面 → rig（test-plan §7.1 C108 行在册） |

### 3.2 C85 日历视图（spec L192；iter-1——calendar-view 12 + prefs-view-state 8 = 20/20 绿）

| EARS 条款 | 映射用例 | 状态 |
|---|---|---|
| ①按笔记日期投影月格 + dot + 今天 accent 配额内 | calendar-view 月格投影 5 案（形状/他月日 inMonth/isToday 唯一/dot 三档/空库常驻）+ 日期边界 6 案（月界/跨年/闰年/时区判别/当日投影/空态数据面） | 覆盖 |
| ②点击日期跳转当日笔记（无笔记空态引导创建每日笔记） | 数据面 projectDayNotes（同日多篇/邻日零污染/输入序保持）+ 空态两形态；跳转交互与引导按钮 = rig 面（C-3 非今日创建语义 iter-1 已以 openDailyNote(date?) 参数化落地——store +12 行 C-3 裁定面） | 覆盖（数据面）；交互 → rig |
| ③prefs 记忆视图态（字段级 normalize）+ 跨时区/跨月正确 | prefs-view-state 8/8（v2 读齐迁移/合法往返落盘/dbSubView 同频道/非法值回落/既有字段零污染=case-5 修后绿/串行化收敛 + 频道契约钉 2）+ calendar-view 时区判别样本（UTC 朴素读法必红判别力） | 覆盖 |
| 批 2 动作面（DESIGN §6.4 定稿） | calendar-view 命令面板动作契约钉 1 案（view.calendar label「日历视图」逐字/group 视图/36→39 顶格三枚之一）+ bulk-pdf-plan 37 计数案（受控点一） | 覆盖 |

### 3.3 C84 数据库轻量视图（spec L193；iter-2——database-view 14/14 绿，受控点①②③④面）

| EARS 条款 | 映射用例 | 状态 |
|---|---|---|
| ①零配置只读投影（标签/类型/时间/媒体成组） | database-view 固定五列定序 + custom 键并集稀疏表（受控点③收敛面 L122）+ 单元格值映射 + 媒体计数三形态 + 看板四列分组 | 覆盖 |
| ①行内编辑仅限 C83 自定义属性 | validateAttrValue 同源第一闸（休眠侧激活）+ 合法编辑往返标量识别 + 非法值拒绝零写 + 固定列五键全拒 + 新键零创建面/ghost 行防御 | 覆盖 |
| ①必须不出现对象模型/关系/汇总/自动化/列定义 | 产物形状锁五键集深钉（Table/Column/Row/看板列/编辑结果——OQ2 收窄数据面；受控点④收敛面 L200） | 覆盖（形状即契约） |
| ②视图切换防全量重渲（与 C100 协同） | 列派生确定性（两次调用深相等）+ 行序输入序保持；渲染结构面（分支切换零 IPC/useMemo）= rig 走查 + 万级暴露归批 4 C100 预登记（§9.3） | 覆盖（数据面）；渲染面 → rig/批 4 |
| 批 2 动作面 | view.database 动作源码守护（label「数据库视图」+ keywords distinctive 枚 + 头注增量行）+ bulk-pdf-plan 38 计数案（受控点①） | 覆盖 |

### 3.4 C87 文内查询块（spec L194；iter-3——query-block 11/11 绿，一次全绿）

| EARS 条款 | 映射用例 | 状态 |
|---|---|---|
| ①查询块标记解析 → 结果列表（复用 search-syntax AST 与 SearchService） | 围栏识别 4 案（```query 命中四字段/非 query info 零识别/~~~ 变体/同文多块独立）+ 复用执行 3 案（操作符族命中七查询/oracle 等价五查询/多行单行同语义——buildOperatorHits 同源零重实现） | 覆盖（纯函数面）；索引路径编排（textTokens → kb.search 异步加载态）→ rig/e2e（test-plan §7.1 在册） |
| ②思源同步退化纯文本并披露 | 思源零转换绿守护 1 案（休眠侧激活：toSiyuanMarkdown 围栏字节级原样 + issues 零条目 + lossy=false）；披露面 = 渲染层脚注每块 + 状态栏（rig 面在册） | 覆盖（数据面）；披露渲染 → rig |
| ③查询无效错误态 + 不阻断其余正文渲染 | 空值标记族 ×6 形态四 errorKind + 零命中 ≠ 错误（ok+空数组——loading≠empty≠error）+ 全形态零抛错（块级隔离数据面）+ cap 12→10 截断/恰上限界值/LIMIT=10 钉死；块级隔离渲染结构 = rig 缺口在册 | 覆盖 |

### 3.5 C86 块级引用与嵌入（spec L195；iter-4——block-anchor 16/16 绿 = 14 转绿 + 2 守护）

| EARS 条款 | 映射用例 | 状态 |
|---|---|---|
| ①[[note#anchor]] 解析为块锚并内联嵌入目标片段（围栏与行内代码排除，口径沿 wiki-refs） | 解析 6 案（命中分段/围栏排除/行内代码排除/![[ 排除/同文多标记/别名零提取 C-9）+ 片段范围 5 案（标准节语义/至文档尾两形态/Setext 锚/同名歧义首匹配 OQ1 同口径/深度 1 硬限） | 覆盖 |
| ②锚点不存在呈未解析弱化态（点击创建纪律扩展至块级） | 三态分流 3 案（embed/missing-anchor 跳笔记零定位 C-10/missing-note createTitle 标题段）；弱化样式（--wiki-unresolved 虚线）= rig 面缺口在册 | 覆盖（数据面）；样式 → rig |
| ③思源同步块锚退化纯文本并披露（OQ3 代理裁定口径） | 思源退化绿守护 2 案（当前即绿激活保持：toSiyuanMarkdown 字节原样 + transformWikiLinks 笔记级零污染）；披露 C-6 三层——层①容器 title + 层③回归守护本轮落地，层②文档级登记归 Phase 4（§7-4 交叉核对） | 覆盖（数据面） |

### 3.6 C108 模板斜杠（spec L196；iter-5——template-slash 14/14 绿 = 11 转绿 + 3 守护）

| EARS 条款 | 映射用例 | 状态 |
|---|---|---|
| ①键入「/」唤起斜杠菜单（既有模板集+搜索过滤）+ 选中即插入渲染 {{date}}/{{title}}/{{time}} + 光标落位 | 行首触发判定（C-11 首个非空白位/前导空白容忍/行中零触发三防误触/跨行零触发）+ 过滤（空词全集原序/双组命中/fuzzyRank 同口径）+ 插入渲染链（触发「/」移除 + ctx 透传 + cursorOffset 码点合成 0+4=4/14/astral 2）+ 文内行首插入零覆盖 | 覆盖 |
| ②插入语义不覆盖既有内容 + 命名经 template-name 共享模块清洗 | 旧内容字节级保全三形态 + sanitizeTemplateFileName 同源守护（绿守护激活）+ 既有模板零回归（BUILTIN_TEMPLATES 3 套 + applyPlaceholders 未知 {{xxx}} 原样——绿守护激活；D-4 转义双读之②） | 覆盖 |
| ③命令面板同步暴露「从模板插入」双入口动作 | template.insert 源码守护（id + label「从模板插入」逐字 + keywords distinctive 枚 + 头注增量行；bulk-pdf-plan 39 计数案受控点八）+ 开合信号源 = 组件面 rig 缺口在册；Esc 序表插位守护 it14（D-4 双读之①——slashMenu 组末/tagColorPicker 邻接/四处同步①②承载③④零改动自证） | 覆盖 |

### 3.7 C110 治理搭载（spec L187 C110 条款批 2 续；iter-1g——icon-governance 20/20 + 迁移 12 名 + 名单 29 名 + 登记册退役 8 条）

| 治理面 | 落位 | 状态 |
|---|---|---|
| 批 2 长尾站点清零（grep 断言） | 迁移 8 文件 12 JSX 表达式站点 → Icon 组件（check-square/square/x/chevron-down/chevron-up/caret-right/rewind/fast-forward/alert-triangle 迁移 9 + chevron-left/chevron-right/calendar-days 新增 3）；renderer raw 扫描（P0-1 全区 + 扩展区 7 码位含注释面）42 行 → **0 行** | 覆盖（20/20 绿 + 扫描零命中） |
| 名单 17→29 + 拆分 | icon-paths 拆分三子文件（core 19 名/objects 8 名/media 2 名）+ 聚合入口 92 行恒短；键集恰 29 枚/零重复双收紧断言 + 四文件各自 ≤300 | 覆盖（收紧向） |
| 豁免登记册退役 + 扫描区扩展 | 8 条批 2 过渡条目退役（retire 条件逐条兑现——C-20 RESOLVED 闭环，OPEN-DECISIONS L19）→ shortcuts.ts D4 永久 1 条终态；EXTENDED_RE 7 码位独立案（it 19→20） | 覆盖（登记册收敛终态） |
| 待办框 U+2611/U+2610 → Icon | ItemList L476 三元 → Icon check-square/square sm（.todo-check span aria-hidden 装饰面不变）——批 1 advisory #6 议题经 C-20 裁定闭环落地 | 覆盖 |

### 3.8 覆盖对照结论

- 五特性条款级映射：**C85 ①②③+动作面全覆盖；C84 ①（含行内编辑/禁现面）②+动作面全覆盖；C87 ①②③全覆盖；C86 ①②③全覆盖；C108 ①②③+Esc 序表面全覆盖**——EARS 无反向缺项（test-plan §6-4 断言 ↔ EARS 1:1 对齐）。
- 治理搭载：C110 批 2 续面（长尾清零/拆分/登记册退役/待办框迁移）全落地。
- 缺口全部归口：渲染/交互/视觉面 → rig（test-plan §7.1 十行在册）；索引路径/块级拆分组件面 → rig/e2e；万级性能 → 批 4 C100（§9）。无一隐瞒项。

---

## 4. 受控更新全链登记（批 2 全序八枚 + 任务书授权受控更新全集）

### 4.1 全序受控点八枚表

| 全序 | 迭代 | 受控点 | 变更内容 | 依据条款 | 零弱化自证 | 裁决链 |
|---|---|---|---|---|---|---|
| 一 | iter-1 | bulk-pdf-plan 36→37 | describe/it/expect 三面同步（view.calendar 一枚增量） | 任务书 §4 授权三点之一；test-plan §5 碰撞表「36→39 三动作落地」预登记；33→34→35→36 三例在册惯例 | 断言仍精确计数（toHaveLength(37)）零弱化 | 任务书预授权（无需个案裁决） |
| 二 | iter-1 | prefs-service 六点 + 因果链两点 | getData 严格 toEqual 补 viewState 默认键六点（L63/81/106/121/307/350）+ 同文件因果链两点（L310 v1 迁移 version 断言改 PREFS_VERSION 引用；L344/345 未知版本探针 3→4） | 同上碰撞表「严格 toEqual 六处」行；PREFS_VERSION 2→3 bump（架构师 §1.2 裁定——DECISION-LOG L33 ④） | 六点严格全形状断言保持；探针 bump 后隔离断言严格性保持（跟随合法性面非弱化） | 任务书预授权（因果链两点偏差②同点登记——iter-1 §3） |
| 三 | iter-1 | contract-guards PREFS_VERSION 钉 2→3 | it 标题登记批 2 因果；INDEX_FILE_VERSION toBe(1) 零变更保持 | 碰撞表「PREFS_VERSION=2 钉死断言」行；D-3 两读消解（test-plan §8） | it( 计数 10 不变零删改 | 任务书预授权 |
| 四 | iter-1 | case-5 夹具最小修正（+11 行前置） | togglePin 前插入 env.notes.create 真实笔记（meta.id = 既有硬编码 UUID 原样）；文件 174→185 行 | 编排者裁定选项 (a)（iter-1 §8 授权链：施工代理守纪上报 → 编排者亲验三锚 L135/L137/L142） | 六条断言字节级零改动；expect( 26/it( 8 不变；断言键空间零触碰 | **停线裁决**（红相位掩盖族第三例——§5.1/§6） |
| 五 | iter-1g | media-player.test 三行 | it 标题字形代理串退役登记 + L26/L27 toContain 字形代理串 → Icon 元素面断言串 | 编排者裁定案 a（iter-1g §12：任务书三条款冲突——§五「25 败不变」× §四「其余测试零编辑」× 施工范围条款 3 MediaPlayer 迁移不可同立；迁移强制面四源一致） | 三断言逐字零变更（kb-media-bar/kb-media-speed/resume-overlay）；L32-37 文案定稿案逐字；其余 8 案零涉入；「四件齐」意图 Icon 元素面保全 | **停线裁决**（碰撞表盲区补登——§5.2） |
| 六 | iter-2 | database-view.test L122 主语机械改址 | `customKeys.indexOf('priority')` → `table.columns.map((c) => c.key).indexOf('priority')`（单行） | 编排者批准受控点③（iter-2 §11：QA 变量作用域笔误——数学不可满足性双证） | 断言强度反而收紧（钉全列序而非子集序）；消息字符串字节级零改动；toBeGreaterThan(4) 零改动 | **停线裁决**（掩盖族第四枚——§5.3） |
| 七 | iter-2 | database-view.test L200 期望值单行替换 | `toEqual(['ok', 'notes'])` → `toEqual(['notes', 'ok'])` | 编排者批准受控点④（QA 插入序笔误——sort() 恒产码位序；兄弟四锁排序族纪律对齐） | 键集锁语义零变更（{ok,notes} 集合不变——sort 对比不敏感于插入序）；消息字符串字节级零改动 | **停线裁决**（掩盖族第五枚——§5.3） |
| 八 | iter-5 | bulk-pdf-plan 38→39 | describe 标题「唯一增量」前插条目 + it 标题 =39 + toHaveLength(39) + 行注释同族体例（三行） | 任务书 §四.1 条件触发制 + test-plan §5 碰撞表第三触发预登记 + DESIGN §6.4 定稿表（template.insert） | it( 7/expect( 10 零变化；旧值 toHaveLength(38) 全文子串检索 false（守卫值口径——DECISION-LOG L39 亲跑甄别「38」仅存受控注释/标题历史） | 任务书预授权（第三触发族定型——iter-5 §9-4） |

**iter-2 任务书授权受控更新（全链同表登记，iter-2 内部 ①② 编号——非全序受控点序列成员）**：

| 迭代 | 项 | 变更内容 | 依据条款 | 零弱化自证 |
|---|---|---|---|---|
| iter-2 | 受控更新①：bulk-pdf-plan 37→38 | describe 标题前插「C84 受控更新 37→38」段 + it 标题 =38 + toHaveLength(38) + 行注（三面同步，行数零增量） | 任务书 §四.1 授权（view.database 唯一增量；iter-1 36→37 先例同族） | 断言仍精确计数（/id: '/g 全量匹配——非下限非近似）；it( 计数零变化；头注历史面零触碰 |
| iter-2 | 受控更新②：store.ts computeVisibleIds +11 行 | 类型 import += ListViewMode +1 行/函数 doc 注释 +4 行/参数面 += viewMode?: ListViewMode 可选参 +5 行（含三调用点零改动论证注释）/防御分支 +1 行（viewMode !== 'list' → []——覆盖层优先链尾插位） | 任务书 §四.2 ADR-003 carve-out 授权（system-design §1.3/§2.4 处方 + iter-1 偏差⑤归位） | 函数体级零结构重构；三静默调用点（BulkActionBar/TagBatchDialog/bulkSelectedInVisible）零改动行为零变化；shortcuts 131/bulk-action-bar 7/contract-guards 10 全绿零回归 |

### 4.2 零受控迭代登记

- **iter-3 零受控**（§8 三条件未 met 论证）：C87 零新增命令动作（计数 38 维持）/store 零触碰（查询块状态 = 组件本地瞬态——carve-out 前提未 met）/图标零新增零使用（DESIGN §3.5 密度纪律）；query-block.test 本体零改动。
- **iter-4 零受控**（§8 五未触发论证）：零新增动作/零 store 触达/零图标名/注释面纪律兑现/**QA import 机械改址预授权零触发**（§8.5——测试 import 面 '../wiki-links' 与 §4.2 落位裁定兼容零冲突：裁定单源面 = parseBlockAnchor 词法层落 wiki-refs，测试消费面 extract/resolve/transform 渲染消费留 wiki-links——零改址 = 零受控点登记）/headings.test 零触发（lineIndex 不落地 §3-①）。
- **iter-5 受控点八之外**：shortcut-table overlay.close label 增「模板斜杠菜单」词 = 先例族驱动第五同步面（C88/C48/C44 词族入 label 先例——shortcuts.test toContain 包含式判定零破坏 131/131 绿自证，iter-5 §3-④登记——非测试文件编辑）。

### 4.3 编号口径注记

源文本两套编号并存，本报告如实引用不重编号：①「批 2 全序受控点八枚」= 编排者裁定/任务书授权序列号（一/二/三 = iter-1 任务书授权三点，四 = case-5 编排者裁定——iter-1 §8「第四受控点」，五 = media-player——iter-1g §12「第五受控点」，六/七 = L122/L200——iter-2 §11「批 2 全序第六/七受控点」，八 = iter-5 bulk-pdf-plan——DECISION-LOG L39「受控点第八枚（批 2 全序）」）；②iter-2 内部 ①②③④ 编号（bulk-pdf-plan/store/L122/L200——其 ③④ 即全序六/七）。iter-2 ①②（任务书 §四预授权常规受控更新）不在全序受控点八枚序列内——全链登记如 §4.1 第二表。

---

## 5. 停线裁决记录（完整时序）

### 5.1 前史：iter-1 case-5 剪枝闸（全序第四受控点——首枚停线族裁决）

施工代理守纪未擅修（偏差①如实上报「不可 unilateral 修复：文件不在授权三点内；改剪枝行为 = 破坏受保护基线」）→ 编排者亲验三锚（L135 硬编码 UUID/L137 recordRecent 写路径/L142 断言）→ 裁定选项 (a) 授权第四受控点 = 夹具最小修正（+11 行 env.notes.create 真实笔记前置——基线先例 prefs-service.test L112-113 同款）→ 修后 1970/26 → **1971/25 闭合**（prefs-view-state 8/8 绿；typecheck 36 不变）。根因双重：红相位该案更早红在 setViewState 缺失掩盖剪枝闸缺陷 + QA 头注互检只核 assertValidId 闸未核 noteExists 剪枝闸——四闸互检纪律由此沉淀（§1.3）。登记全录：iter-1 笔记 §8。

### 5.2 iter-1g media-player 碰撞案（第五受控点——任务书三条款冲突裁定）

1. **发现**（iter-1g §3.1 blocking 上报）：施工范围条款 3 要求 MediaPlayer U+23EA/U+23E9 → Icon rewind/fast-forward 迁移（四源一致：DESIGN 批 2 §6.1 行 8/uiux §4.7 批 2 行/豁免登记册 retire 条件/扫描区扩展清零判定）——迁移后 media-player.test L26/L27 toContain 字形代理串（U+23EA 前缀 + 「10s」文本 / 「10s」文本 + U+23E9 后缀两形态）必红。
2. **冲突定性**：任务书三条款互斥——§五「25 败不变」× §四「其余测试文件零编辑（绿守护零触碰）」× 施工范围条款 3 不可同立；test-plan §5 碰撞表未登记 media-player 行（**碰撞表盲区**——如实上报）。
3. **执行面纪律**：施工代理完成迁移（rewind/fast-forward 落常量表 + 调用点已迁）但**未对 media-player.test 做任何未授权编辑**；红态如实保留（1971/26）。
4. **裁决**（编排者 2026-12-24，iter-1g §12）：案 a 授权 = 三行单行替换（it 标题 + L26 + L27 → Icon 元素面断言串）；案 b（回退迁移）**正式否决**——迁移强制面四源一致不可回退。
5. **收敛**：修后 media-player 10/10 绿（定向 + 全量双跑）；全量台账 1997 收集/1972 过/25 败（已知红谱不变）——§12.3 十项对账全中。
6. **登记落实三处**（§12.4）：快照覆盖（源==快照 MATCH，542b8c03…）/笔记只追加节/test-plan §5 碰撞表补行（教训入表：**字形调用点迁移前必 grep 测试面 readFile+toContain 代理串**——批 3+ 触媒体面可援引）。

### 5.3 iter-2 两枚不可满足断言（受控点③④ = 全序六/七——数学证明 + 行级亲验 + 收敛闭环）

1. **发现**（iter-2 §3.1/§3.2 双 blocking 上报）：database-view 建件转绿 12/14——L122「自定义属性键列并集」案红（expected 1 to be greater than 4）+ L200「形状锁」案红（expected ['notes','ok'] to deeply equal ['ok','notes']）。
2. **数学不可满足性双证**（先于定性——iter-2 §9-7 教训②「禁盲改实现迁就坏断言」）：
   - L122：同案 L120 arrayContaining(['priority','count']) × L121 toBe(2) ⇒ customKeys 只能是两键排列 ⇒ indexOf('priority') ∈ {0,1} ⇒ toBeGreaterThan(4) 恒假——**任何实现均不可满足**；断言消息「固定五列在前、属性键列在后」自证真意 = 全列表面位置语义（全列 = 固定五列 + custom 两键时 indexOf=6>4 成立）→ **QA 变量作用域笔误**（以 custom-only 数组承载全列序断言）。
   - L200：成功支键集契约 {ok,notes} 类型+消息双钉；.sort() 恒产码位序 ['notes','ok']（'n'<'o'）；期望值 ['ok','notes'] 为插入序非排序序——键集锁死前提下 sort 结果唯一，**任何实现均不可满足**；兄弟四锁（L194/195/196/198）期望值均已排序（族纪律）唯此偏离 → **QA 插入序笔误**。
3. **测试本体零改动红线遵守**：database-view.test.ts 整体零编辑（反作弊门五项全守）；施工面按契约正确实现（L120/L121/L123-134 全过，唯两枚不可满足）。
4. **编排者行级亲验三锚**（iter-2 §11.1，裁决回文在案）：①测试原文 L108-133/L186-211 亲读；②vitest-b2i2.json 失败消息亲验（:122:79/:200:85 与施工代理上报一致）；③足迹亲扫（01:30 后 src 改动恰 8 文件与清单一一对应，icon-paths/package.json/preload/ipc 零触）。
5. **批准受控点③④执行**（单行机械修正——批准 diff 两条载 §11.2；修前基证 sha256=68e8da2a…/修后 f0290eef… 快照镜像同源钉死）：L122 主语机械改址（断言强度反而收紧）+ L200 期望值替换（键集锁语义零变更）。
6. **修后收敛序列六步**（§11.4 逐步实跑）：定向 14/14 全绿 + **停线条款核验**（L116 案 L123+ 下游被掩盖断言解封执行全过零新失败——红相位掩盖族第六枚未出现）→ 全量 JSON 覆写 2011/1986/25 命中台账目标（RED 区 25 一位不动）→ typecheck 21 不变（零类型面风险预测命中）→ 快照补入第 9 文件 9/9 MATCH → P0 复扫六模式零命中 → 笔记 §11 登记 + Cognee 补充沉淀（data_id=28296739…）。
7. **零弱化自证**（§11.3）：行数 274 零增量/it( 14/expect( 69 零变化（node substring 计数修前修后同值）；旧片段全文子串检索 false；消息字符串两处字节级不变；其余 12 例文本零触达。

### 5.4 停线协议五步链总结

**上报（施工代理守纪——不擅改/不盲迭代/不弱化）→ 亲验（编排者行级/JSON 消息/足迹三锚）→ 裁决（选项授权 + 备选否决说理）→ 执行（最小 diff + 零弱化自证）→ 重收敛（定向 + 全量 + typecheck + 快照 + P0 复扫）**。批 2 四枚裁决事件（case-5/media-player/L122/L200）全链同构；iter-3/4/5 零停线（§6.2 预防性核验——非沉默形态）。

---

## 6. 红相位掩盖族全登记（五枚）与零显形实例

### 6.1 家族五枚表（族序口径 = iter-2 §9-7/§11.5「先例族第四枚（前三枚：iter-3 键名矛盾/iter-5 TS6133/b2 case-5 剪枝闸）」）

| 族序 | 迭代（批次） | 现象 | 根因 | 处置 | 收敛 |
|---|---|---|---|---|---|
| 一 | 批 1 iter-3 | frontmatter-custom 转绿 16/18，余 2 例红（值规则块 ValidationError） | 键名规则夹具与值规则夹具同文件同键空间结构同构互斥——红相位两块同红掩盖矛盾 | 编排者亲验 + 施工代理仓外 scratch 实证 → 授权 13 处键名替换（断言语义零改动；拒绝侧同改防语义漂移） | 1888/1884/4 对账精确一致；frontmatter-custom 20/20（批 1 报告 §5.2 事件一） |
| 二 | 批 1 iter-5 | vitest 零红但 typecheck 余 1 条 TS6133（summary-service.test 类型未读） | 三重约束硬冲突（零编辑红线 × noUnusedLocals × 禁删 import）——红相位模糊性被台账掩盖，实现落地才暴露 | 施工代理未擅自裁定，blocking 上报选项 A/B → 编排者裁定选项 A（iter-4 先例同款）：L41 一行返回类型标注 | typecheck 1→0；14/14 保持（批 1 报告 §5.2 事件二） |
| 三 | 批 2 iter-1 | prefs-view-state 案 5「既有字段零污染」红（1970/26 vs 预期 1971/25） | 夹具硬编码 UUID 无盘上笔记 → recordRecent 写路径 pruneRecent（noteExists stat）剔除 → toContain 红；红相位该案更早红在 setViewState 缺失双重掩盖 + 头注互检只核 assertValidId 闸 | 编排者亲验三锚 → 选项 (a) 第四受控点：+11 行 env.notes.create 真实笔记前置（断言六条字节级零改动） | 1971/25 闭合；8/8 绿；**四闸互检纪律沉淀**（§5.1） |
| 四 | 批 2 iter-2 | database-view L122 红（12/14） | QA 变量作用域笔误——custom-only 数组承载全列序断言；收集失败期潜伏（套件未收集 → 用例从未执行 → 矛盾不可见） | 数学不可满足双证 → 停线上报 → 编排者行级亲验 → 受控点③（全序六）主语机械改址 | 14/14 全绿；断言强度收紧（§5.3） |
| 五 | 批 2 iter-2 | database-view L200 红（12/14） | QA 插入序笔误——sort() 对 + 期望值未按排序族纪律；同根因潜伏 | 同族双证 → 受控点④（全序七）期望值单行替换 | 14/14 全绿；兄弟四锁族纪律对齐（§5.3） |

### 6.2 零显形实例（iter-3/4/5 桌面推演预防性执行——「一次全绿也是收敛形态」登记口径）

| 迭代 | 预警面 | 预防性执行 | 核验结果 |
|---|---|---|---|
| iter-3 | query-block 11 例收集失败侧「从未真正执行」型（掩盖族高危面） | 建件前桌面推演：夹具 updatedAt 倒序算术/tag 大小写敏感/phrase 不敏感/-排除合取/task-todo 联动/cap 界值/空值标记归并/oracle 等价逐项验算（测试头注 L30-41 披露面） | 建件后定向首跑 **11/11 一次全绿**（449ms）+ 终态全量复验——第六枚未出现（§11 登记） |
| iter-4 | block-anchor 14 例红相位已执行面 | 建件前独立脚本镜像实现方案全量跑测试夹具 + 受保护回归夹具 + '#' 合成推演 = **68 检查项全过**；14 例夹具逐项桌面验算（行谱/片段边界/Setext/歧义/深度 1/三态 disjoint） | **捕获 1 枚实现方案 bug 建件前零入仓**（rewriteWikiTitleRefs 锚段拼接序 `[[新题]]#锚` vs `[[新题#锚]]`——§9-1）；建件后 **16/16 一次全绿**（458ms）与推演互证——第六枚未出现 |
| iter-5 | template-slash 11 例红相位已执行面（基线 11 败 = 执行证据非潜伏型） | 建件前镜像脚本全量跑夹具 **44/44 PASS 零捕获**（三函数镜像 + fuzzyRank/applyPlaceholders 移植 + 红 9 例夹具 + 绿守护关联面 2 组原文照抄） | 建件后 **14/14 一次全绿**（4ms）+ 全量 2022/2022/0 复验——第六枚未出现；零捕获 = 预验闭合形态（§3-⑫/§9-1 登记：非推演纪律松弛） |

### 6.3 预防-捕获-闭合三形态与共同根因

- **三形态齐备**：预防（iter-3/4/5 建件前桌面推演 + 夹具算术披露——iter-2 教训①固化执行）→ 捕获（iter-4 镜像脚本 68 检查项捕获 1 枚实现 bug 零入仓——捕获面在入仓前）→ 闭合（五枚家族全数授权链收敛 + 三轮零显形核验登记非沉默）。
- **共同根因**（裁决语口径，iter-2 §11.5）：**红相位登记口径掩盖测试自身矛盾**——收集失败 → 用例从未执行 → 矛盾不可见；更早红 → 潜伏缺陷不可见（case-5 型）。批 1 两枚（键名互斥/TS6133 硬冲突）与批 2 三枚（剪枝闸/变量作用域/插入序）同根因族。
- **固化纪律三条**（iter-2 §9-7）：①建件转绿前断言可满足性数学推演（互斥性/作用域/序纪律）先于实现迭代定性「测试缺陷 vs 实现缺陷」；②「不可满足」上报必须双证（实现侧反证 + 断言消息语义还原），禁盲改实现迁就坏断言；③修后停线条款（下游被掩盖断言解封执行）收尾闸——iter-2 L123+ 解封即绿零第六枚实证条款有效。

---

## 7. Advisory 处置执行登记（本轮职责四项）

### 7-1 头注四闸披露扩展（iter-1 门禁 advisory——「执行归批 2 Phase 4 QA 报告轮」）

- **出处**：DECISION-LOG L34 iter-1 门禁「advisory=头注互检披露四闸口径扩展接受、执行归批 2 Phase 4 QA 报告轮」；纪律源头 = 批 1 报告 §6-5 夹具一致性互检纪律建议 + iter-1 case-5 四闸互检纪律沉淀（合法性 assertValidId/存在性 noteExists stat/剪枝 pruneRecent/容量）。
- **本轮处置一：口径扩展已接受（登记）**——四闸口径为批 2 QA 轮夹具互检标准动作；容量闸在批 2 五特性零适用面（五特性无容量/配额写路径夹具——recent 容量语义属 prefs 既有面），case-5 修正面实作三闸引用（合法性/存在性/剪枝）。
- **本轮处置二：执行落点核验（亲验，只读）**：
  - prefs-view-state.test.ts 修正面 L136-146 头注注释块载三闸引用（L137「noteExists stat notes/<id>.md 为闸（基线 prefs-service.test L191-220 剪枝族钉死）」/L138-139 根因与修正依据登记）——四闸纪律第一落点实现在位；
  - 六新测试文件头注「夹具互检披露」节**全数在位**（本轮扫描亲验）：calendar-view L31/L43（同日/邻日 disjoint + 两 anchor 夹具独立）/prefs-view-state L28（合法往返 vs 非法回落 disjoint）/database-view L32/L44/L96（四族夹具 disjoint + 并集键披露）/query-block L37（错误态 vs 合法查询 disjoint）/block-anchor L43（三态键空间互斥）/template-slash L52（插入 vs 拒绝 disjoint + 过滤定算）——互检披露节与 disjoint 键空间口径全覆盖（test-plan §6 批 1 纪律继承清单执行记录互证）。
- **处置建议（不在本轮执行——纯报告产物零测试文件改动）**：其余五文件头注的「四闸」逐字口径扩展（现行为 disjoint/互斥口径，四闸完整字面仅 case-5 修正面在位）属测试文件头注编辑面——登记为**已知 advisory 归批 3 QA 轮受控点或编排者台账**；扩展时建议同步登记容量闸「零适用面」判定（防后续批误读为遗漏）。

### 7-2 L110 死断言（database-view.test.ts expect 无 matcher no-op——处置建议入报告，本轮不擅改）

- **现状亲验**（本轮只读核验）：database-view.test.ts L110 = `expect(fixed.map((c) => c.label), '类型列标签语汇与 TYPE_LABEL 同源（图文/链接/视频/音乐——ItemList.tsx:54-59 同族）');`——expect 调用携带消息参数但**无 matcher 链**（无 .toEqual/.toBe 等）= vitest/chai 空转 no-op，固定五列 label 文案实际未被机器钉死（iter-2 §3.3⑭ 登记在案；DECISION-LOG L36「L110 死断言 advisory 登记不修——修之须新造断言内容 = QA 测试编写面，超出最小受控修正授权；归批 2 Phase 4 QA 报告轮处置」）。
- **影响面评估**：非红非弱——现有 14 例其余断言（L109 固定五列 key 序 toEqual 在位/L112 editable=false 循环）已钉列序与只读面；L110 仅 label 文案面缺钉。实现侧 label 与 DESIGN §2.2 列结构词族一致（本轮实读 database-view.ts L80-85 FIXED_COLUMNS = 标题/类型/标签/时间/媒体五枚 verbatim）。
- **处置建议（最小断言修正案——归批 3 受控点或登记已知 advisory，本报告不擅改测试）**：L110 追加 matcher 一行——`expect(fixed.map((c) => c.label), '<消息>').toEqual(['标题', '类型', '标签', '时间', 'media 位按 FIXED_COLUMNS 实读五值'])`，即 **toEqual(['标题', '类型', '标签', '时间', '媒体'])**（database-view.ts L81-85 实读同源——label 词族钉死 = DESIGN §2.2 列结构序词族）；断言消息建议同步微调为「固定五列 label = 维度名（DESIGN §2.2 列结构序）」——现消息「TYPE_LABEL 同源（图文/链接/视频/音乐）」指向笔记类型标签词族（commands.ts:54-59），与断言目标（列维度名）词族错位，批 3 执行时宜一并校正防「注释与形态不符」类暗礁（批 1 advisory #1 种子分隔符同族教训）。
- **登记状态**：已知 advisory（测试面 advisory 非实现缺陷）；授权通道 = 编排者受控点（test-plan §5 碰撞表补行建议）。

### 7-3 global.css 既有字形 5 处扩展区（扫描域边界 advisory——处置建议入报告）

- **现状亲验**（本轮只读核验）：icon-governance.test.ts L269 walk 过滤正则 = `/\.(tsx|ts|jsx)$/`——**不含 .css**（测试治理域边界实证）；global.css 既有字形存量 5 行 6 枚（行口径/命中口径双登记：L484 U+25BE 注释/L2422 同行 U+25BE+U+2023 双码位/L2439 U+2023 注释/L2441 content U+2023 代码/L2986 U+25BE 注释——0.10.0/大纲时代存量）全数位于批 2 各特性分区（C85/C84/C87/C86/C108 append-only 段）之前零触碰。
- **登记链**：iter-2 §3.3⑫ 首登记（P0 扫描两登记非命中面）→ iter-3 §3-⑪ 同源互证（行口径 5 处 vs 命中口径 6 枚甄别）→ iter-4 §5 同族 → 编排者门禁三轮采纳「扫描域 advisory 在册」（DECISION-LOG L36/L37）。扩展区 7 码位（U+2023/2191/2193/23E9/23EA/25B8/25BE）中 U+2023/U+25BE 在列但非 P0-1 主正则区——风险面 = 治理域外残留非产品缺陷。
- **处置建议**：批 3 治理面（global.css 字形存量治理轮——CSS content 代码面 U+2441 与注释面分类处置）或扫描域扩展登记（walk 纳入 .css + 扩展区判定——icon-governance.test 为受保护面，扩展属测试编辑须编排者授权 = 受控点）；施工自检严于测试面口径（raw 全区 + CSS 纳入 + 含注释面——iter-2 §9-6 教训）延续。本轮登记为**已知 advisory**，不擅改。

### 7-4 C-6 层② README/CHANGELOG 披露（打包代理并行处置——交叉核对登记）

- **出处**：iter-4 §3-⑥（C-6 披露三层：层①容器 title「块锚嵌入 · 思源侧以纯文本显示」本轮落地 + 层③ siyuan 族回归绿守护钉死（toSiyuanMarkdown 字节透传——block-anchor 绿守护当前激活）+ **层② README/CHANGELOG 文档级登记归 Phase 4 升版轮**——不打包不升版红线承接）。
- **交叉核对**（本轮只读）：iter-4 §6 禁触声明「package.json/CHANGELOG.md 零触碰」× DECISION-LOG L39 Phase 4 派发「v0.18.0 打包代理（版本升 + CHANGELOG 五特性条目 + **C-6 层② README/CHANGELOG 披露面** + npm run pack→release/portable+setup 0.18.0，仅打包不装机不启动）」——**两侧口径一致，披露充分性三层之二（层①③）已在自动化面闭合，层②归打包代理并行面**；本报告与打包代理无交集零冲突，登记交叉核对完成。
- **C87 侧同族核对**：C87 披露面主案/备选（test-plan §7.2-9——C-6 架构域）已由 iter-3 实现收敛（脚注每块一行定稿文案 + 状态栏 run() 口径双通道）；层②同归 Phase 4 文档面——与 C86 层②同批处置（打包代理并行面在册）。

---

## 8. P0 扫描汇总（批 2 七轮——编排者门禁亲扫 + 施工自检双轨）

### 8.1 七轮脚本清单与结果（源：DECISION-LOG L33-39 门禁条目 + 各笔记 §5）

| 轮次 | 脚本（gate 目录） | 扫描面 | 结果与裁定 |
|---|---|---|---|
| Phase 2 设计门禁 | scan-batch2.js | 10 件产物（system-design 83,220B/674L + DESIGN 94,397B/649L + test-plan 31,772B/200L + ADR-003 7,322B/67L + 六测试文件） | GATE_PROBLEMS 0（QA 六模式自跑零命中 + 编排者四模式复扫零命中）——DECISION-LOG L33 ① |
| iter-1 门禁 | scan-b2i1.js | P0 快照 19 文件 | 16 源码 CLEAN；**3 HITS 裁定放行**：ItemList L444/L476 U+2611/U+2610 = 既有待办框批 2 登记面（C-20 RESOLVED、iter-1g 迁移责任、本迭代零新增）/store L705/L723/L1116 U+2715/U+1F4BE = 既有注释面（D3 注释豁免、icon-governance 19/19 绿机械佐证、行号漂移披露）/笔记 L13-22 = 守恒算术记号（元引用判例）——L34 ⑥ |
| iter-1g 门禁 | scan-b2i1g.js | 20 源文件 | 全 CLEAN 零命中；唯一命中 = 笔记 L14-L23 对账表 ✓/✁ 算术记号（元引用判例同构放行）——L35 ④ |
| iter-2 门禁 | scan-b2i2.js（+施工侧 p0-scan-b2i2.js） | 9 源文件 | 全 CLEAN 零命中；global.css 既有字形 5 处在扩展区非主正则域（扫描域 advisory 在册——§7-3）；DatabaseView L22 debounce 子串误报（iter-1 先例族）；唯一命中 = 笔记 ✓ 算术记号——L36 ⑤ |
| iter-3 门禁 | scan-b2i3.js（+施工侧 p0-scan-iter3.js） | 4 源文件 | 全 CLEAN 零命中；global.css 5 处同源存量（iter-3 §3-⑪ 互证——C87 分区零字形）；唯一命中 = 笔记 ✓ 算术记号——L37 ⑤ |
| iter-4 门禁 | scan-b2i4.js（+施工侧 p0-scan.js） | 6 源文件 | 全 CLEAN 零命中（wiki-links +219 行块锚处理面零字形字面量）；唯一命中 = 笔记 ✓ 算术记号——L38 ⑤ |
| iter-5 门禁 | scan-b2i5.js | 8 源文件 + C108 分区 64 行 | 全 CLEAN 零命中；**编排者侧 GRAD 正则笔误（#D946EF/#F472B6 紫粉六 hex 集）修正后重扫——编排者自身簿记披露**（L39 ⑤ 原文在案）；唯一命中 = 笔记 L11-L20 ✓ 算术记号 |

施工侧六模式自检（各迭代笔记 §5 登记，raw 含注释面不剥离加严口径 + global.css 按分区扫描）：iter-1 六模式 × 16 源文件 + CSS 分区外正文/iter-1g 19 文件 + renderer 全量 raw 42 行→0 行/iter-2 8 文件 + 受控③④复扫/iter-3 4 文件/iter-4 6 文件/iter-5 8 文件 + C108 分区——**施工面全数零命中**；iter-1g §5 首跑 JSDoc /** 定界符自匹配假红 392 → 脚本修正剥离定界符后复跑全 CLEAN（修正过程如实登记——工具面非产品面）。

### 8.2 三裁定口径（判例族登记）

1. **过程文档元引用判例族**：笔记/报告对账表算术记号（✓/✗/✁）= 过程文档元引用非产品码面字形——放行判例链：批 1 iter-4 笔记 L13-22 守恒算术记号先例 → 批 2 iter-1（笔记 L13-22）/iter-1g（L14-L23 ✓/✁）/iter-2/iter-3/iter-4（L14-L23）/iter-5（L11-L20）七轮同构放行。本报告自身沿用同口径（交付消息附六模式自检）。
2. **扩展区 advisory 口径**：global.css 既有字形 5 处（U+25BE/U+2023 扩展区码位、非主正则域）+ icon-governance 扫描域 tsx|ts|jsx 不含 .css（L269 实读）= 治理域外存量 advisory 在册（§7-3 处置建议）；七轮扫描对存量面零误报（甄别登记非命中）。
3. **编排者侧簿记披露口径**：scan-b2i5 GRAD 正则笔误修正后重扫 = 编排者自身簿记披露先例（DECISION-LOG L39 原文）——工具缺陷如实披露不掩盖，与施工侧 debounce 误报登记族同纪律。

### 8.3 既有命中与误报登记面（非零命中项归堆）

- **debounce 子串误报族两枚**：iter-1 constants.ts SIYUAN_AUTO_PUSH_DEBOUNCE_MS（思源自动推送防抖常量——正则子串命中如实登记）/iter-2 DatabaseView.tsx L22 vault-watcher debounce 泵（设计术语）——均非缓动语义，iter-1 §5 先例族。
- **iter-1 3 HITS 放行**（§8.1 表）：待办框登记面（iter-1g 迁移闭环——C-20）/store 注释面（iter-1g U+ 记法转写闭环——L705/L723/L1116/L2077 四行）/笔记算术记号（判例族①）。
- **批 2 各特性分区字形零命中全实证**：C85/C84/C87/C86/C108 五分区分区与全部施工面 TS/TSX 零字形字面量（含注释面——U+ 记法纪律兑现；「·—…≠→①⑥§」等文案标点码位均 P01 主区/扩展区外——iter-3 §5-①/iter-4 §5-① 甄别登记）。

---

## 9. 风险与遗留项（批 3-4 交接）

### 9.1 rig/e2e 走查归 Phase 4 第二波（打包产物落盘后）

DECISION-LOG L39 派发在册：「rig 视觉走查第二波（打包产物落盘后：明暗双底 × 窄窗双档 + --user-data-dir 隔离 + 种子库 + PID-scoped 硬杀纪律 + 批 2 新特性五面覆盖：日历/数据库视图表格+看板+行内编辑/查询块/BlockEmbed 三态/斜杠菜单浮层）」。本报告覆盖面 = 自动化测试面（vitest 全量 + 台账守恒 + EARS 条款级映射 + 反作弊门 + 停线裁决链）；视觉/交互/实库行为不在本报告裁决范围（批 1 报告 §7.1 同口径声明）。test-plan §7.1 十行缺口全部在册（五特性视觉走查 + C85 两段式交互/C-3 + C84 行内编辑 IPC 接线 + C87 索引路径编排 + C86 组件层拦截 + C108 信号源/keydown/焦点族）。

### 9.2 批 3 议题面

| 项 | 出处 | 登记状态 |
|---|---|---|
| HeadingInfo lineIndex 升级路径 | iter-4 §3-①（三重硬约束不落地——headings.test 全对象 toEqual 形状 + shared 零 renderer import + 授权清单外；升级路径「批 3+ headings shared 迁移轮（lineIndex + headings.test 受控更新走编排者授权）可一并处置」） | OPEN-DECISIONS/iter-4 §4 在册；headings 34/34 绿自证 |
| related-notes-service 双源落位 | OPEN-DECISIONS L20（批 1 handler 直调纯函数、冷构建成本承接；批 2 施工序饱和不回填、C84-C108 零消费面——「批 3 C94 轮双端同源落位（架构师建议）」） | OPEN（批 3 议题）——编排者 2026-12-24 裁定在册 |
| C-17 snippet 去记号 | OPEN-DECISIONS L20「C-17 snippet 去记号同载批 3」+ system-design L660（技术面认可、批 2 施工序饱和——建议批 3 搭载或编排者独立小搭载裁定，成本近零非阻塞）+ DESIGN L615（advisory 编排者裁定） | OPEN（批 3 议题） |
| 命令面板零 headroom（39 顶格） | system-design L662「批 3 零余量预警（§6.5）：39 动作近临界——批 3 >3 动作须分组折叠评审」+ iter-5 §12.1「39 顶格（≤3/批纪律达标零余量——批 3 预警在册 DESIGN §6.4/§11）」 | 批 3 派发前评审面 |
| L110 死断言/四闸头注扩展/CSS 扫描域扩展 | 本报告 §7-1/§7-2/§7-3 处置建议 | 已知 advisory——归批 3 QA 轮受控点或编排者台账 |
| OQ1-OQ7 代理裁定「待用户复核」 | iter-5 §4「与 C108 零交集，批末沉淀面编排者汇总」；OPEN-DECISIONS 在册 | 批末编排者汇总面 |
| 双源漂移风险两枚 | iter-5 §3-⑥ BUILTIN_DESCRIPTIONS/customSummary 同语汇副本（TemplateDialog:20-31 未导出——文案变更须双处同步或批 3+ 迁 lib 共享模块）+ iter-4 §3-③ normalizeHeadingText 双侧归一细化（批 3 headings 迁移后低成本落地） | 升级路径在册 |

### 9.3 批 4 议题面

| 项 | 出处 | 登记状态 |
|---|---|---|
| C100 全渲染暴露 | system-design L154/L181/L610（C84 投影集全量 DOM 渲染无虚拟化——万级笔记性能暴露诚实披露；listAll 全量读取面批 1 已锁定；「批 4 C100 大库性能专项目登记」）+ DESIGN L132（万级 = 批 4）+ L169（虚拟滚动 = C100 批 4 承接登记） | 预登记在册——批 4 C100 专项 |
| 媒体播放器碰撞先例（字形代理串族） | test-plan §5 L129 教训入表「字形调用点迁移前必 grep 测试面 readFile+toContain 代理串（源码级结构断言先例面——批 3+ 触媒体面可援引）」 | 碰撞表在册——批 3+ 纪律面 |
| 万级库检索 <1s 验收线 | DESIGN L233（search-service.ts:141-149 既有口径零退化——EARS 批次级通用）；C87 查询块入正文渲染面后万级库表现未实测 | rig/e2e 第二波 + 批 4 C100 实测面 |

---

## 10. 批 2 全绿点声明（消费 iter-5 笔记 §12 素材——终态台账 + 五特性映射）

### 10.1 终态台账（iter-5 §12.1 消费 + 本报告门禁 JSON 亲验互证）

| 项 | 批 2 起点（QA 红相位） | iter-1..4 演进 | **iter-5 终态（全绿点）** | 本轮亲验 |
|---|---|---|---|---|
| 测试文件 | 108（102 基线 + 6 新增） | 收集失败 3→2→2→1→0→0 套件 | **108 套件全收集全绿** | testResults.length=108 ✓ |
| 用例 | 1984 收集/1951 过/33 败 | 1986/25（iter-2）→ 2011/14（iter-3 通过数）→ 2011/11（iter-4） | **2022 收集/2022 过/0 败** | numTotalTests=2022/numPassedTests=2022/numFailedTests=0 ✓ |
| typecheck | 64 噪声 | 36→36→21→14→9 | **0（零输出）** | tsc-b2i5.txt 仅 npm notice 行 = 零错误 ✓ |
| pending/todo | — | — | 0/0 | numPendingTests=0/numTodoTests=0 ✓ |
| 动作计数 | 36 | 37（iter-1）→ 38（iter-2） | **39 顶格**（≤3/批纪律达标零余量——批 3 预警在册） | bulk-pdf-plan 7/7 绿自证 |
| 版本 | v0.17.0 | v0.17.0 | **v0.17.0（不打包不升版——v0.18.0 归 Phase 4 打包代理）** | package.json 零触（各迭代禁触声明） |

### 10.2 五特性映射表（iter-5 §12.2 消费）

| 特性 | 迭代 | 测试套件（终态例数） | 核心落位 |
|---|---|---|---|
| C85 日历视图 | iter-1 | calendar-view.test 12 + prefs-view-state.test 8 | renderer/lib/calendar-view.ts + CalendarView.tsx + view-state.ts 信号源 + prefs:setViewState 频道 + view.calendar 动作 |
| C84 数据库轻量视图 | iter-2 | database-view.test 14 | renderer/lib/database-view.ts + DatabaseView.tsx + view.database 动作（受控点③④收敛面） |
| C87 文内查询块 | iter-3 | query-block.test 11 | shared/query-block.ts + QueryBlock.tsx（react-markdown pre 拦截） |
| C86 块级引用与嵌入 | iter-4 | block-anchor.test 16 | shared/wiki-refs parseBlockAnchor + wiki-links 块锚扩展 + block-embed.ts + BlockEmbed.tsx + ViewerEditor 段序渲染 |
| **C108 模板斜杠** | **iter-5** | **template-slash.test 14（11 转绿 + 3 守护）** | **templates.ts 斜杠三函数 + slash-menu.ts 信号源 + SlashMenu.tsx 浮层 + MarkdownEditor 接线 + template.insert 动作 + slashMenu Esc 组末插位** |
| icon 治理搭载（C110 续） | iter-1g | icon-governance.test 20（登记册收敛） | icon-paths 拆分四文件 + 12 名落地 + 豁免登记册退役（批 1 面承接） |

### 10.3 全绿点声明 + 受保护绿面全数点名

**批 2 全绿点达成**（iter-5 §12.3 声明消费 + 本报告门禁 JSON 独立复核成立）：**2022/2022/0 + typecheck 0 + 受保护绿面全数点名实证 + RED 区零 + 收集失败零**——Phase 4 派发条件 met（QA 报告〔本报告〕+ v0.18.0 打包 + rig 走查清单 1-5 + Cognee 批末沉淀归编排者；五迭代零 git 操作零打包零升版合规在案）。

受保护绿面终态逐套件点名（iter-5 §2 JSON 实枚全数 failed=0，本报告消费不重数）：siyuan 族 192（client 23 + convert 43 + engine 48 + planner 67 + store 11；另 siyuan-sync-manager 17 独立套件绿）/ note-service 30 / block-anchor 16 / wiki-links 48 / wiki-refs 15 / database-view 14 / calendar-view 12 / query-block 11 / preview-text 21 / shortcuts 131 / batch1-contract-guards 10 / ipc-contract 59 / icon-governance 20 / media-player 10 / bulk-pdf-plan 7（受控后仍 7 例零弱化）/ history-service 24 / draft-guard 8 / tokens 13 / item-list 族 4+4 / bulk-action-bar 7 / prefs-service 65 / prefs-view-state 8 / history-panel 7 / search-syntax 62 / headings 34 / related-notes 20 / mcp-tools 56 / url-sanitize 30 / summary 24（另 summary-service 14）/ templates 17 / markdown-editor-paste 4 / query-history 13 / template-slash 14。

---

## RoleVerdict（回传编排者）

- **verdict**：IS_PASS（批 2 测试面放行 + 全绿点确认）
- **blocking**：0 项（批 2 四枚停线/裁决事件全数授权闭环：iter-1 case-5 第四受控点 / iter-1g media-player 第五受控点 / iter-2 L122+L200 第六/七受控点——处置全录 §5；iter-3/4/5 零停线预防性核验 §6.2）
- **advisory**：本轮处置四项登记（§7：头注四闸口径扩展接受 + 落点核验/五文件头注四闸逐字扩展建议归批 3/L110 死断言最小修正案建议归批 3 受控点/CSS 扫描域扩展建议归批 3 治理面/C-6 层②打包代理交叉核对一致）+ 遗留交接（§9：rig 第二波/批 3 七项/批 4 三项）
- **evidence**：
  - 门禁 JSON 五件本轮 node 解析亲验：vitest-b2i2.json 2011/1986/25、vitest-b2i3.json 2022/1997/25、vitest-b2i4.json 2022/2011/11、vitest-b2i5.json 2022/2022/0（success=true）、vitest-b2i5-baseline.json 2022/2011/11——108 套件/pending 0/todo 0 逐项吻合；tsc-b2i5.txt 零输出 = typecheck 0
  - 守恒表：§2.2 八等式实算闭合（1946+38=1984；收集链 1984→1996→1997→2011→2022→2022→2022；typecheck 链 64→36→36→21→14→9→0）
  - EARS 对照：§3（五特性条款级映射闭环——C85/C84/C87/C86/C108 全覆盖 + C110 治理搭载全落地；缺口归 rig/批 4 在册）
  - 受控全链：§4（全序八枚逐枚变更/依据/零弱化/裁决链 + iter-2 ①②受控更新全集 + iter-3/4 零受控论证 + 编号口径注记）
  - 停线裁决：§5（四枚事件五步链全时序——上报→亲验→裁决→执行→重收敛）
  - 掩盖族：§6（五枚全登记 + 零显形三实例 + 预防-捕获-闭合三形态）
  - advisory 处置：§7（四项登记——含本轮只读亲验：L110 死断言现状/扫描域正则 L269/FIXED_COLUMNS L80-85/六文件头注互检披露节）
  - P0 扫描：§8（七轮脚本清单 + 三裁定口径 + 误报归堆）
  - 全绿点声明：§10（iter-5 §12 素材消费 + 门禁 JSON 独立复核互证 + 受保护绿面全数点名）
  - 报告落盘：`E:\workspace\商城\knowledge-base\deliverables\expert-team-20\batch2\test-report.md`（行数/字节/SHA256 见交付消息，UTF8 口径）