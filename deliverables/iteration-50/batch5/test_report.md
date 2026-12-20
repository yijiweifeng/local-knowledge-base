# Test Report · 批次 5（v0.16.0「收官治理与安心闭环」）S4 质量门禁

> 撰写：S4 QA 工程师 严过关 ｜ 日期：2026-12-20 ｜ 对象：50 迭代计划批次 5 全部施工提交（`bac6896..511c1db` 代码域 `18863cc..511c1db`，10 迭代提交 = T01–T10 + 三枚 BugFix；HEAD `511c1db`，main）
> 依据：`deliverables/iteration-50/batch5/prd.md`（602 行，C73–C82 验收标准与文案定稿；§6 十条 OQ——仅 OQ3 需用户明示批准，按批次 1 OQ2 先例代理裁定推进 + 复核窗口）、`deliverables/iteration-50/batch5/system_design.md`（980 行，D1–D8 定夺 / §1.5 受控例外四处清单 / §1.7 测试设计 / §9 IS_PASS 口径 / UNCLEAR 14 条）、13 提交说明正文（实现要点/测试计数分列/受控登记/偏差记录/待手工验证清单）、主理人隔离 rig `kb-verify-i50b5` 手工验证记录（§8 并入）、结构先例 `deliverables/iteration-50/batch4/test_report.md`
> 施工提交：`18863cc` T01 C77 ｜ `8124997` T02 C76 ｜ `514cd6e` T03 C78 ｜ `05265f3` T04 C79 ｜ `a00da0f` T05 C82 ｜ `5db92b1` T06 C80 ｜ `aa1e8d4` T07 C81 ｜ `c8496de` T08 C75 ｜ `fe77c6f` T09 C74 ｜ `f721816` T10 C73；BugFix：`ad5b57d` #1 连续保存自冲突（P1）｜ `72f6279` #2 C75 握手标志卡滞（P1）｜ `511c1db` #3 窄窗标题挤压竖排（P2）；基线 `7c0f41f`（v0.15.0；测试基线 = 1530 例 / 73 文件）

---

## 1. Summary

| 项 | 值 |
|---|---|
| Total Tests | **1701**（88 个测试文件） |
| Passed | **1701**（QA 两轮全量复跑均一次通过：第 1 轮常规 reporter 88 文件 1701/1701（Duration ≈ 10.4s，exit 0）+ 第 2 轮 JSON reporter 逐文件计数轮 88 文件 1701/1701（numPassedTests=1701 / numFailedTests=0）——siyuan-sync-engine 48/48 两轮均绿，历批登记并行抖动项 0 次触发） |
| Failed | **0** |
| typecheck | **绿**（`tsc --noEmit -p tsconfig.json`，无错误输出，exit 0；package.json version 仍 0.15.0——S5 才动，红线核实） |
| 构成 | 既有基线 **1530**（73 文件，全数保持零回归）+ 新增测试文件 **15** 枚终态 **113** 例（bulk-action-bar 7 / search-truncation 8 / item-list-search 4 / paste-link 6 / markdown-editor-paste 4 / window-bounds 9 / note-duplicate 6 / settings-dialog 10 / settings-search 11 / unsaved-changes-dialog 6 / text-diff 13 / history-panel 7 / merge-plan 13 / merge-confirm-dialog 6 / save-mtime 3）+ 增量扩展 **5** 枚 **+58**（config-store +15、shortcuts +36、templates +6、ipc-contract +1、bulk-pdf-plan 0 净增——33→34 受控计数更新）。113 + 58 = **171**，1530 + 171 = **1701**，与提交链声明终态逐数吻合。**逐提交净增量经 git diff `it(` 行数独立实算全部吻合**（§2）：+10/+12/+10/+19/+11/+21/+17/+14/+20/+33/+3/+1/+0，合计 +171 ✓。唯**文件数分列声明链 T02–T10 低报 1–2**（声称 75/76/77/78/80/81/82/84/85 vs 树实算 76/78/79/80/81/82/83/85/87；BF1 提交说明已自行登记 85-vs-87 口径差）与 **config-store.test 分列端点数 T04/T06 各差 1**（声称 58→67→72 vs 实算 58→68→73；总增量与合计自校验均正确）——P3 级登记 §5/§9，零产品影响。 |
| Routing Decision | **Send To: NoOne（全部通过）**。未发现源码缺陷；受控例外 5 处（批次 5 既有 4 处 + BugFix#2 第 5 处）逐一举证正当（新断言全部严格化方向，零弱化核实，§4）；偏差审查 ①D5③ 语义升级论证接受、②文件数 discrepancy P3 登记、③其余偏差登记逐条核对接受 + QA 独立发现微差 3 枚（§5）；观察项 1 枚评估为**已知边界而非缺陷**（§9）；未发现需修正的测试代码缺陷。 |
| 测试轮次 | 2 轮全量复跑（常规 + JSON 逐文件计数轮），均绿——未触及 2 轮上限的修复循环（无源码 Bug 路由、无测试自修）。 |
| build | **未运行**（遵守硬约束：S5 才 pack；QA 隔离纪律——零 git 写操作（提交推送除外，主理人任务书授权）、不触碰真实数据目录/真实思源、rig 目录只读引用、不使用 mcp__knowledge-base 工具、不 build/pack、不动 package.json 版本号/CHANGELOG）。仅 vitest / typecheck / git 只读命令 / 源码走读。 |

**Coverage 估计（定性）**：本批新增 6 个纯函数模块（renderer/lib：search-truncation 8 例 / paste-link 6 / note-duplicate 6 / settings-search 11 / text-diff 13 / merge-plan 13；main：window-bounds 9 例）与 templates 只增 findDefaultTemplate（+6）全部公共 API 均有用例；C77 互清矩阵 6 例 + 渲染三元序结构断言 4 例钉死；C76 触发矩阵 49/50/51 × token/混合/纯操作符五族 + 空短路 + 文案逐字 8 例；C78 四条件全形态（URL 判定/双 trim/零干预五形态/括号四字符/协议大小写）+ onPaste 分支顺序结构断言；C79 clamp 全形态 9 例（常量锚点/回落/超屏/负坐标/多屏/缺失/非法/小 workArea）+ config window 段三处增量与写缝 15 例（含无 .bak 断言/回滚兼容模拟）；C82 递增全形态 6 例 + 编排 5 例（载荷逐项/状态栏/守卫/双分支）；C80 查找序 6 例 + createBlankNote 编排 6 例（恒等/骨架光标/回落/IPC 失败/标题恒等）+ 设置行 4 例；C81 过滤全形态 11 例 + 对话框接线 6 例（占位符/23 行逐 id/Esc 组件级/分区成对隐藏）；C75 渲染层裁决编排 7 例（净态直退/脏态框/pending 置位/重复应答/saved·放弃 true 幂等/failed·取消 false/既有三意图零应答）+ 对话框 6 例（文案映射/视觉序/终态接线/清镜像前置/executeIntent 分支）+ IPC 频道对受控登记 1 例；C74 LCS 全形态 13 例（双空/单空/相同/保序/重复行歧义/索引归属/计数文案三态/图例定稿）+ 面板 7 例（切换/双特征类名/单一来源/还原零干扰/订阅/双复位点/token 着色）；C73 拦截/分隔/终态文案 13 例 + 编排直测 8 例（串行序/失败中断/空源/锁复位/终态清选/守卫）+ 对话框 6 例（mask 锁/stopPropagation/内嵌零枚/文案定稿/按钮序/全列）+ 入口 3 例；BugFix#1 直锁 3 例（主修复/best-effort 回落/连续保存回归锁——非空转：①③在修复前必红）；BugFix#2 重复请求断言严格化改写 + 回归锁 1 例（net +1）。渲染层组件交互（对话框呈现/差异视图着色/按钮折行/握手 GUI 链）为 DOM/CSS/Electron 生命周期交互，项目无 jsdom 基建（设计 §1.7 豁免口径），主进程 close 拦截与握手态为 Electron 生命周期域不可单测（既有纪律）——由主理人隔离 rig 手工验证覆盖（§8，s1–s8 + UI 全绿已并入）。未配置覆盖率工具（零新增依赖约束），不引入。

---

## 2. 运行实录（独立复跑计数分列）

- **`npm run typecheck`**：绿（无输出 = 无类型错误，exit 0）。
- **全量 `npx vitest run` 第 1 轮**：**88 文件、1701/1701 通过**（Duration ≈ 10.4s，exit 0）——终态一次通过。
- **全量第 2 轮**（JSON reporter 逐文件例数提取轮）：**88 文件、1701/1701 通过**（numPassedTests=1701 / numFailedTests=0 / numTotalTests=1701）；siyuan-sync-engine.test.ts 48/48 绿——QA 侧两轮全量累计 siyuan 族 0 次触发（批次 4 T10 治理后持续观察项无复发）。
- **分文件计数核对**（第 2 轮 JSON 实数 vs 提交链声明）：批次 5 触碰的 20 个测试文件逐一核对——新增 15 枚终态计数 bulk-action-bar 7 / search-truncation 8 / item-list-search 4 / paste-link 6 / markdown-editor-paste 4 / window-bounds 9 / note-duplicate 6 / settings-dialog 10 / settings-search 11 / unsaved-changes-dialog 6 / text-diff 13 / history-panel 7 / merge-plan 13 / merge-confirm-dialog 6 / save-mtime 3 全部与声明吻合 ✓；增量 5 枚 shortcuts 131（声明 T01 101 → T05 106 → T06 112 → T08 119 → T10 130 → BF2 131 ✓）/ config-store 73（**声明链端点 67/72 各差 1——§5-③ P3 登记**；增量 +15 = T04 +10 + T06 +5 与声明分项吻合）/ templates 17（11→17 ✓）/ ipc-contract 58（57→58 ✓）/ bulk-pdf-plan 7（计数断言 33→34 受控更新，例数零净增 ✓）。基线其余 68 文件零 diff 零回归（受保护族计数经 JSON 核对：note-service 30 / bulk-service 31 / siyuan-sync-engine 48 / siyuan-sync-planner 67 / siyuan-convert 43 / siyuan-client 23 / siyuan-sync-store 11 / history-service 24 / draft-guard 8 / tokens 13 / search-syntax 62 等全绿）。
- **逐提交净增量独立实算**（`git diff <prev>..<commit> -- "src/**/*.test.ts"` 锚定 `it(` 增删行）：T01 +10−0 / T02 +12−0 / T03 +10−0 / T04 +19−0 / T05 +14−3（净 +11——−3 = 动作表 33→34 受控 it 标题 2 行 + 计数断言 it 行 1 行替换）/ T06 +21−0 / T07 +17−0 / T08 +14−0 / T09 +20−0 / T10 +34−1（净 +33——overlayOpen 17→18 受控 it 标题替换）/ BF1 +3−0 / BF2 +2−1（净 +1——重复请求断言改写 +1−1 + 回归锁新增 +1）/ BF3 +0−0。**合计 +171**；1530 + 171 = 1701 与终态实跑精确吻合，逐提交声明 +10/+12/+10/+19/+11/+21/+17/+14/+20/+33/+3/+1/0 **全部吻合** ✓。
- **文件数链复算**（`git ls-tree -r <commit> --name-only | grep -cE '\.test\.ts$'` 树实算）：73 基线 → T01 +1 = 74 → T02 +2 = 76 → T03 +2 = 78 → T04 +1 = 79 → T05 +1 = 80 → T06 +1 = 81 → T07 +1 = 82 → T08 +1 = 83 → T09 +2 = 85 → T10 +2 = 87 → BF1 +1 = 88 → BF2/BF3 +0 = 88。终态 88 与 JSON reporter 实跑文件数精确一致 ✓。**声明链 74→75→76→77→78→80→81→82→84→85 自 T02 起低报 1–2**（T02 实际新建 2 枚——search-truncation + item-list-search，声明按 1 枚计；T03 同理）——P3 登记 §5-②/§9（BF1 提交说明已自行登记「任务简报记 85 文件，实跑 87」口径差）。
- **受保护测试零弱化全量核验**（测试文件删行审计——`git diff 7c0f41f..511c1db` 全部 20 个触碰测试文件的删除行枚举）：仅 4 个文件有删除行且全部为受控登记项——shortcuts.test 8 行（import 扩展 3 + overlayOpen 17→18 受控 3 + 动作表 it 标题联动 2）/ bulk-pdf-plan.test 3 行（33→34 受控）/ ipc-contract.test 1 行（PUSH_CHANNELS 集合扩展替换）/ templates.test 2 行（import 扩展 + EOF 换行规范化）；其余 16 个测试文件 **0 删除行**（纯增）。note-service/bulk-service/siyuan 族/draft-guard/history-service 测试文件零 diff（§7）。
- **QA 隔离纪律**：全程未触碰源码/配置/测试（本报告落盘为唯一写操作），零 git 写操作（除任务书授权的本报告提交推送），未运行 build/pack，未启动 electron 实例，未访问 `%APPDATA%\local-knowledge-base` 与 `F:\tool\zsk\data`，未连接真实思源，未 taskkill msedge，未使用 mcp__knowledge-base 工具，rig `kb-verify-i50b5` 目录只读引用（其脚本与结论未改动）。工作树 clean（仅本报告新增），HEAD = `511c1db` 与审查对象一致。

---

## 3. 逐提交 diff 审查（T01–T10 + 三 BugFix · 对照 PRD 验收与设计 D1–D8）

> 审查方式：逐提交 `git show` 源码 diff 走读 + 终态源码核对（不采信提交说明结论）。改动面总计 47 文件 +3293/−47（含文档 2 枚）；全部落在 main/preload/renderer/shared 域——**src/core/ 零文件触碰**（§7）。

### 3.1 T01 C77 终态卡单面纪律（`18863cc`）——**通过（D1 逐条一致）**

- store.ts 恰两行增量：`startBulkRun` 发起 set 增 `pdfBatchResult: null`（D1② 对称卫生——该 set 已含 `bulkResult: null`，单点收敛覆盖 trash/tag/restore/export 四操作实证）；`bulkExportPdfSelected` 发起 set 增 `bulkResult: null`（D1① 唯一必改点，QA P3-2 遮蔽面消解）。取消/守卫拒绝路径 no-op 不清场（UNCLEAR-11 口径一致）。
- BulkActionBar 渲染三元序零变更（diff 中组件零改动——T01 仅 store 2 行 + 测试）；bulk-action-bar.test 4 例结构断言钉死三元序/遮蔽面在案/追加行消费面/dismiss 按钮面。
- 与设计 D1①②③④ 逐条一致；QA P3-2 移交闭环在提交说明登记（§7.4 收官核验项兑现）。

### 3.2 T02 C76 搜索截断披露（`8124997`）——**通过（D2 一致）**

- `lib/search-truncation.ts` 新增：`buildTruncationNotice(hitCount, searchQuery)`——`hitCount < SEARCH_DEFAULT_LIMIT` 短路 null；`parseSearchSyntax` 重解析 hasOps ∧ textTokens 空 → 纯操作符路径抑制（D2 重解析口径零新 store 字段）；文案「已显示前 {n} 条结果，细化搜索词可更精确。」常量单一来源注入（PRD 定稿逐字核对 ✓）。
- ItemList 搜索分支 list-header 后提示行，类名 `form-hint search-trunc-hint` 双特征；计数口径 = 原始 searchHits.length（UNCLEAR-2 登记一致）；search-service/契约/SearchBar 零触碰（diff 核实——仅 ItemList +7 行 + lib 新文件 + css 6 行）。
- 测试 8 例边界矩阵（49/50/51 × 五族）+ 结构断言 4 例；恰 50 诚实登记（OQ4②）一致。

### 3.3 T03 C78 选区 URL 粘贴链接化（`514cd6e`）——**通过（D3 一致）**

- `lib/paste-link.ts` 新增：四条件判定（trim 非空 ∧ 单行 `\n\r` 双口径 ∧ `^https?://\S+$` ∧ 无 `[]()`），返回 `[sel](url)` 双 trim 否则 null——PRD 口径逐字一致；UNCLEAR-6 含空格 URL 零干预登记一致。
- MarkdownEditor onPaste：媒体分支先行（diff 核实既有 extractMedia 分支零改动，链接分支在其后追加）；非 null → preventDefault + setBody 替换选区 + rAF 焦点归还 + setSelectionRange 光标落链接后（insertAtCursor 同族手法）；null 零干预恒等。零写零 IPC 零文案 ✓。
- 测试：纯函数 6 例全形态 + onPaste 分支顺序/单一来源/光标手法/零干预恒等 4 例。

### 3.4 T04 C79 窗口尺寸记忆（`05265f3`）——**通过（D4①–⑥ 一致）**

- types.ts AppConfig 第九段 `window?: WindowBounds`（x/y 可选——D4① 可选段口径）；ConfigPatch 不含 window（主进程专属段 D4①）。
- `main/window-bounds.ts` 新增 `clampWindowBounds` 纯函数：workArea 交集钳制 + 下限 + 坐标缺失省略（Electron 居中回落）+ NaN/非正防御 + 小 workArea 贴原点兜底——9 例全形态钉死。
- config-store.ts：normalizeConfig window 段（width/height 正整数校验、x/y 有限数值、非法省略键不补默认——D4① 纪律）+ mergeConfigPatch 保留 window 键（防陈旧覆盖）+ `writeWindowSegment` 专用写缝（**无 .bak 拷贝**——上一版备份语义保留给真实设置变更 D4②；raw+current 双更新；原子写复用；blocked/失败静默 false best-effort）。
- main/index.ts：configStoreRef 模块级读缝（activate 重建同缝）+ createWindow clamp 接线（无记录 1280×840 不传 x/y——首启零回归）+ resize/move 防抖 500ms + close 末次写（挂账冲销，先于 T08 拦截——迭代时序 §1.1-⑱ 落地核实：close 处理器内 persistWindowBoundsNow 在拦截逻辑之前）。
- 回滚兼容（D4⑥）：旧版 normalizeConfig 忽略 window 键 + writeConfig `{...raw, ...config}` raw 保留——测试「回滚兼容模拟」例钉死。渲染层零改动零新 IPC ✓。
- 受控例外四处之 T04 面核实：config-store.test **0 删除行**（纯增 98 行）——只增不改 ✓。

### 3.5 T05 C82 笔记副本（`a00da0f`）——**通过**

- `lib/note-duplicate.ts` 新增 `uniqueCopyTitle`：首选「（复制）」全角（snapshotToTrash 文化一致）/递增「（复制 2）…」/trim 精确大小写敏感——6 例全形态钉死。
- store `duplicateCurrentNote`：无选中守卫中文提示 → uniqueCopyTitle（store.notes 全量标题）→ kb.createNote（type/tags 复制 + summary 条件复制 + body 原样 + createdAt/updatedAt 空串既有口径）→ refreshNotes → selectNote → tryBeginEditing（编辑态即刻可改名）→ 状态栏「已创建副本《{t}》。」逐字 ✓。置顶/最近 prefs 零触碰 ✓。
- 双入口：commands.ts `note.duplicate`（label/keywords 五枚/group 动作/when 守卫 note.exportHtml 同款）+ ViewerEditor「编辑」后「锁定」前按钮（title 定稿逐字 ✓，第 16 按钮拥挤度提交说明如实登记）。
- 受控例外登记核实：bulk-pdf-plan.test 计数 33→34（唯一动作增量 = note.duplicate）+ shortcuts.test 两「动作表增量口径」it 标题联动（断言本体 contains/唯一性零弱化——diff 核实仅标题行变更）✓。

### 3.6 T06 C80 新建笔记默认模板（`5db92b1`）——**通过（D6①–⑤ 一致）**

- types.ts 第十段 `templates?: TemplatesConfig`（名字引用口径 OQ8①）；ipc.ts ConfigPatch.templates 扩展（window 不入补丁注释登记）。
- config-store.ts：normalizeConfig templates 段（非空 trim 保留否则省略键——undefined/空串零回归）+ mergeConfigPatch 字段合并（两侧均无 → 键省略不落空对象）。
- templates.ts 只增 `findDefaultTemplate`：内置优先自定义次之（TemplateDialog 分组序同源）+ 未命中 null + 空名防御；applyPlaceholders 零改动复用（既有 11 例零弱化——diff 核实 templates.test 仅 import 行 + EOF 换行，断言本体零触碰）。
- store createBlankNote 接线：defaultName 非空 → templateList（IPC 异常 catch 回落静默 UNCLEAR-9）→ findDefaultTemplate → applyPlaceholders（date/time 本地时区 + title=「未命名笔记」OQ8②）→ tryBeginEditing 携 pendingEditorCursor（C04 先例链）；未命中/无默认 body '' 字节级恒等。openDailyNote/快速收集/TemplateDialog 显式路径零触碰（diff 核实零改动）✓。
- SettingsDialog「默认模板」行：title「新建笔记将自动以此模板的内容起始（每日笔记与快速收集不受影响）」逐字核对 ✓（源码 L473）；选项「无」+ 内置 + 自定义（template:list 对话框打开拉取）；即存即效 config:set 链路。
- 受控例外登记核实：config-store.test 纯增 40 行 0 删除 ✓（四处例外之 T06 面——只增不改）。

### 3.7 T07 C81 设置搜索（`aa1e8d4`）——**通过（D8①–⑤ 一致）**

- `lib/settings-search.ts` 新增：SETTINGS_ROWS 23 行元数据表（id/label/section——分区名仅匹配元数据不渲染，UNCLEAR-8 登记一致）+ `filterSettingsRows` 纯函数（label 大小写不敏感子串 / 分区名命中整分区保留 / 空查询全量）。
- SettingsDialog：顶部搜索框（modal-title 后，占位符「搜索设置…」逐字 ✓，editor-input 族，无防抖）；23 行逐 id 条件渲染机械包裹（OQ9② 定稿——行内容零改动）；divider 与 sidebar-title 成对隐藏（D8③ 规则）；空态「没有匹配的设置项」逐字 ✓；关闭重置全量。
- Esc 口径（OQ9③/D8④）：搜索框 onKeyDown **组件级处理器**（文本非空 → 清文本 + preventDefault + stopPropagation；空 → 不拦截走既有 closeTopLayer settings 层）——零 window 级监听（共享约定合规，diff 核实无 addEventListener('keydown') 新增）。
- global.css 结构类 .settings-search-input/.settings-search-empty（间距全 --space-* token——tokens.test 名单零增量，13 例零弱化通过 ✓）。零 config 零 prefs 零写零 IPC ✓。
- 微差登记（§5-⑤ P3-d）：实现 section 命名含「通用」（shortcuts-enabled 行）共 8 分区，设计 D8② 列举 7 分区名（「思源同步」vs 实现「思源笔记同步」）——分区名仅匹配元数据不渲染，零行为影响。

### 3.8 T08 C75 退出路径草稿保护（`c8496de`）——**通过（D5①②④⑤⑥ 一致；③ 经 BugFix#2 语义升级 §5-①）**

- shared/ipc.ts：频道对 2 枚（`window:closeRequest` main→renderer 推送 / `window:closeResponse` renderer→main invoke {allow}）+ WindowCloseResponsePayload + KbApi 双方法——本批唯一新增 IPC 面核实（ipc.ts diff 仅此前后注释/载荷/白名单类型增量）。
- main/index.ts：close 拦截单点（无自定义 Menu——X/Alt+F4/默认菜单/任务栏四面统一）：T04 bounds 末次写先行 → isQuitting 重入放行 → 首段握手（3s 超时默认放行 OQ3④——仅约束首段，对话框阶段用户驱动无超时）→ 重复 close 守卫（BugFix#2 后语义收窄「首段在途」）；ipcMain.handle 应答注册于 index.ts（窗口生命周期域单点 D5④）；allow=true → isQuitting → close 重入；allow=false → 清定时器保持窗口（BugFix#2 增复位）；'closed' 会话态全复位（activate 重建可再拦截）。
- preload/index.ts：白名单订阅（onWindowCloseRequest 既有事件订阅模式同款，返回取消订阅函数）+ 应答 invoke——零 ipcRenderer 本体暴露。
- store.ts：UnsavedPendingIntent 'quit' 只增；quitHandshakePending 会话字段（不落盘）；handleWindowCloseRequest 裁决（isDraftDirty 复用零改动：净态即时 allow=true 现状零回归/脏态 allow=false + openUnsavedChanges({kind:'quit'}) + pending 置位）；respondQuitHandshake 幂等（pending 未置位 no-op——既有三意图路径零触碰）；closeUnsavedChanges quit 分支（取消/Esc → false，幂等防双答核实：终态先应答后关框，关框分支经 pending 已复位 no-op）。
- UnsavedChangesDialog：意图映射三按钮 [取消] [放弃并退出] [保存并退出]（btn-primary=保存——视觉序 C39 先例）；既有三意图文案逐字零回归（diff 核实仅 label 变量化）；saved→true 退出 / failed→false 留应用（状态栏既有错误 C39 口径）/ 放弃先清镜像→true / 取消→false；executeIntent quit 分支零动作（应答通道让位）。
- App.tsx：onWindowCloseRequest 订阅接线（useEffect 单次）；before-quit 清理链零变化（diff 核实）。
- 受控例外登记核实：ipc-contract.test PUSH_CHANNELS + WindowCloseRequest / MAIN_LOCAL_CHANNELS 新集（WindowCloseResponse 注册于 main/index.ts——D5④ 单点约定）+ 频道对专项 1 例（频道值定稿/推送发送/应答注册/双白名单覆盖）——既有断言零弱化（1 删除行 = PUSH_CHANNELS 行替换为扩展集合）✓。
- OQ3 批准性质在案：交互步增类——代理裁定推进 + 用户复核窗口；否决回退 = D5⑥ 四处单点 revert（迭代范围隔离）——提交说明登记核实。
- 主进程生命周期面不可单测——隔离手工验证项如实登记（§8 rig s8 14/14 闭环）。

### 3.9 T09 C74 历史快照差异对照（`fe77c6f`）——**通过（§1.4 一致，零偏差）**

- `lib/text-diff.ts` 新增：lineDiff 行级 LCS（经典 DP 自底向上 + 回溯——保序子序列；O(n·m) 数百行规模 C42 口径；双空 []/单空全 add·del/完全相同全 same/重复行标准语义/空白零归一诚实口径 OQ2⑦）+ DiffRow{kind,text,prevIndex?,nextIndex?} + buildDiffSummaryLine（0/0 →「与当前版本对比：无内容变化」否则「新增 {n} 行 · 删除 {m} 行」定稿逐字 ✓）+ DIFF_LEGEND_LINE（「− 为快照有而当前无 · + 为当前新增（快照 → 当前）」定稿逐字 ✓）。
- HistoryPanel：「与当前对比」/「收起对比」切换（「还原到此版本」相邻同族 .btn；disabled=previewBody null/failed）；差异视图替代预览渲染（面板容器复用）；当前 body = store.notes 订阅（watcher 实时——编辑态期间 = 最近保存 UNCLEAR-4 登记一致）；条目切换/面板重开 diffMode 双复位点（useMemo 依赖天然重算）；类名 diff-add/diff-del + 前缀 +/− 双特征。
- global.css 差异类着色全 token 引用（--ok/--ok-ring/--danger/--danger-soft——暗色覆盖已在，零新增 token 定稿核验：tokens.test 名单零增量）；零写零快照零新 IPC；还原 confirm 流零回归（diff 核实零改动）；history-service 受保护零 diff ✓。

### 3.10 T10 C73 笔记合并（`f721816`）——**通过（D7①–⑧ 一致；两处登记偏差核实）**

- `lib/merge-plan.ts` 新增：findDuplicateMergeTitles（trim 精确大小写敏感 C01 口径——含目标与源、源与源互重）+ buildSeparatorBlock（「\n\n---\n\n## 来源：{源题}\n\n{源body}」定稿逐字 ✓ 二级标题大纲可导航）+ buildMergeDoneText（k>0/k=0 两态定稿逐字 ✓）+ buildMergeFailedText（reason 原样 + 已完成部分保留 C25 ✓）+ DUPLICATE_MERGE_MESSAGE（「无法合并：所选笔记中存在同名笔记。」逐字 ✓）。
- store.ts：MergeConfirmPlan 会话类型 + mergeConfirm/mergeRunning 会话字段（不落盘）；openMergeConfirm（任务锁/选中数守卫 → 同名拦截零写 → k 计数 scanWikiTitleRefs 并集去重 − 选中集 C68 族口径，降级 0 不阻断 C56 防御同款——UNCLEAR-5 目标自引用诚实登记）；closeMergeConfirm（任务锁不关）；confirmMergeNotes 串行编排（D7⑤：关框 → mergeRunning=true → 逐源 ⅰ 实时重扫 rewriteRefs（空命中集零 IPC）→ ⅱ fresh read 源（trim 空跳过分隔追加仍移回收站 n 含之 OQ1④）→ ⅲ 目标 fresh read + 分隔追加 updateNote mtime 乐观锁（NoteUpdatePayload.patch: Note 契约核实——`{...target.note, body}` 形态合法）→ ⅳ deleteNote 源软删除；失败中断保留已完成；finally 锁复位 + 终态清选 + refreshNotes）——**零新增 IPC 频道零 BulkOperation 扩展**（diff 核实 ipc.ts/types.ts 本提交零触碰）。
- MergeConfirmDialog（本批唯一新模态——四处同步全套核实）：mask onClick 取消（mergeRunning 锁定不关）+ modal stopPropagation + 内嵌交互零枚（静态文本行 + 两按钮——D7⑥ 盘点定稿）；文案定稿逐字（目标行/源笔记行全列 UNCLEAR-14/影响行两态/快照行 ✓）；[取消] [确认合并] btn-primary。
- BulkActionBar：「合并」按钮（导出 PDF 后同族追加位——title/disabled 口径 `running || pdfBatchRunning || mergeRunning || selectedCount < 2` 逐字 ✓；回收站视图不接入；命令面板零新增——动作表 34 维持断言登记）。
- Esc 层序四处同步：shortcut-table closeTopLayer 插入位 renameConfirm 之后 tagColorPicker 之前（头注序表更新 ✓）+ App.tsx overlayOpen 17→18 + 渲染分支 + shortcuts.test 断言（受控例外 17→18 计数更新 + 层序 2 例新增——§4-③）。
- 偏差登记核对：①D7③ 源篇通道取 note:delete 简单移动（非 snapshotToTrash——id 保留标题原样可原样还原；设计期已定夺登记，PRD「snapshotToTrash 既有通道可还原」取 delete 分支落地——可还原性等价）✓ 接受；②终态清选 bulkSelectedIds 清空（D7⑤ 定夺——源已离库防陈旧选中）✓ 接受。
- 思源口径：src/core/siyuan/ 零 diff（git diff --stat 核验空 ✓）；引用改写/追加 → 指纹变化下次同步重推 = C43 D1 既有语义如实登记；快照全走既有 historyHook 自动链（history-service 零 diff ✓）。

### 3.11 BugFix#1 连续保存自冲突（`ad5b57d`）——**通过（§6 独立复核）**

### 3.12 BugFix#2 C75 握手标志卡滞（`72f6279`）——**通过（§6 独立复核）**

### 3.13 BugFix#3 窄窗标题挤压竖排（`511c1db`）——**通过（§6 独立复核）**

---

## 4. 受控例外审查（5 处 · 逐处核对论证充分性/新断言钉死语义/非弱化既有保护）

> 基线清单：设计 §1.5 表「受控例外预期仅四处逐一举证」+ BugFix#2 第 5 处（提交说明显式举证「四处例外清单之外的 BugFix 新增」）。逐处 diff 实核如下。

### ① T08 ipc-contract.test 频道 +2 受控登记（`c8496de`）——**接受**

- 实核：`PUSH_CHANNELS` 集合 `['KbChanged']` → `['KbChanged', 'WindowCloseRequest']`（1 删除行 = 该行替换）；新增 `MAIN_LOCAL_CHANNELS` 集合（WindowCloseResponse——注册于 main/index.ts，D5④ 单点约定）与对应断言分支；频道对专项 1 例（频道值定稿 `window:closeRequest`/`window:closeResponse` 逐字 + main 推送发送/handle 注册 + preload 订阅/invoke 双白名单覆盖）。
- 判定：**只增不改**——既有 57 例断言本体零触碰（58 = 57+1）；频道值唯一性/命名正则断言天然覆盖新增频道。新断言为新增面钉死（推送/应答双通道白名单），非弱化。✓

### ② T05 动作表 33→34 受控更新（bulk-pdf-plan.test + shortcuts.test 两标题联动，`a00da0f`）——**接受**

- 实核：bulk-pdf-plan.test describe/it 标题 + `toHaveLength(33)` → `toHaveLength(34)`（3 删除行全部于此——计数断言更新为唯一动作增量 note.duplicate 的真实值；C73 合并零命令动作维持口径，T10 后仍 34）；shortcuts.test 两「动作表增量口径」it **仅标题文字联动登记**（断言本体 contains/唯一性零弱化——diff 核实断言行未动，34 下仍真）。
- 判定：计数断言更新 = 特性本体的真实增量披露（旧值 33 在 34 动作下必假——不更新即红灯），非弱化保护。✓

### ③ T10 overlayOpen 17→18 + closeTopLayer 层序断言增量（shortcuts.test + App.tsx，`f721816`）——**接受**

- 实核：overlayOpen 布尔名单断言 it 标题 17 项→18 项 + `expect(count).toBe(17)` → `toBe(18)` + 新增 `toContain('s.mergeConfirm !== null')` 成员断言（1 删除行 = 旧计数/旧标题替换）；closeTopLayer 序断言为**新增用例非弱化**（renameConfirm 在 mergeConfirm 之上先关重命名/无上层时 mergeConfirm 先于 tagColorPicker/执行中不关/终态后可关——4 断言组）；App.tsx overlayOpen 名单 17→18 同步（`s.tagManageOpen || s.mergeConfirm !== null`）。
- 判定：名单计数与层序钉死均为**严格化方向**（18 项精确计数含新成员 + 层序序断言加密）；C75 名单零增量核验（unsavedChanges 层复用——18 项中无新增第 19 项）✓。✓

### ④ T04/T06 config-store.test 新段断言增量（`05265f3`/`5db92b1`）——**接受**

- 实核：T04 纯增 98 行（0 删除行——window 段缺省省略键/合法透传/非法省略/负坐标保留/写缝双更新/无 .bak 断言+replace 对照/blocked 静默/落盘失败静默/mergeConfigPatch 保留/回滚兼容模拟 10 例）；T06 纯增 40 行（0 删除行——templates 段 5 例）。既有 config-store 58 例断言零变更（全量绿即核验）。
- 判定：**只增不改**实证（两提交该文件删除行 = 0）。✓

### ⑤ BugFix#2 shortcuts.test「对话框已开重复请求」断言改写 + 回归锁（`72f6279`，第 5 处——四处清单之外新增）——**接受**

- 实核（git show diff 逐行）：旧断言 `expect(respondCalls).toHaveLength(1)`（纯忽略语义——仅首段一次应答）+ intent 断言；新断言 `expect(respondCalls).toEqual([false, false, false])`（首段 false + 每次重复应答 false 保持）**精确序列** + 对话框保持打开（unsavedChangesOpen=true）+ 意图不变（{kind:'quit'}）+ **自身 pending 不复位**（quitHandshakePending=true——终态仍由对话框按钮驱动）；另新增 1 例回归锁「脏态 → 取消 → 再编辑 → 再请求 → 对话框再现」（respondCalls [false,false,false] + 框再现 + pending 置位——BugFix#2 主复现路径渲染层半边钉死）。净 +1 例（130→131）。
- 判定：论证充分——旧断言钉死的是**产生 P1 死锁边缘的旧语义**（纯忽略 → main 侧首段复位后重复 close 走全新首段握手 → 旧语义下无人应答 → 3s 超时强关开着对话框，违背 D5④）；新断言以精确应答序列 + 三保持断言钉死升级语义，**严格化方向**（toEqual 精确数组强于 toHaveLength(1) 长度断言），且配回归锁直锁主复现路径。main 侧握手态为 Electron 生命周期域不可单测（既有纪律）——由 rig s8 P1/P2 手工闭环佐证（§8）。非弱化既有保护。✓

**总评**：5 处受控例外全部接受——全部为「特性本体计数联动」或「严格化方向改写」，零一处弱化既有保护；测试文件删行审计（§2）与 5 处清单精确对应，无清单外断言改动。

---

## 5. 偏差审查（工程师登记 + QA 独立发现，逐条判定）

### ① BugFix#2 D5③ 语义升级（「忽略不重复应答」→「应答 allow=false 保持」）——**论证成立，接受登记**

- 设计 D5③ 原文：「closeRequest 到达 → 若 quit 对话框已开（重复 close 事件）→ 忽略不重复应答」。BugFix#2 后渲染层重复分支改为应答 false——字面冲突，登记语义升级。
- QA 独立论证核对（代码走读 main/index.ts close 处理器 + Response 处理器 + store handleWindowCloseRequest）：main 首段守卫经 allow=false 应答复位后（BugFix#2 修复本体），对话框在开时再按 X → close 事件不再被守卫吞掉 → **走全新首段握手**（重发请求 + 重装 3s 定时器）。旧「纯忽略」口径下该新请求无人应答 → 3s 超时 → allowWindowClose 强关**开着对话框的窗口**——违背 D5④「对话框阶段用户驱动无超时」。新口径应答 false 即时清 main 定时器，窗口与对话框双保持，D5④ 语义达成。**升级是首段复位修复的必要配对**（只复位不应答会引入超时强关新边缘——提交说明「配对消除」论证核实成立）。D5①②④⑤⑥ 零冲突零改动核对：① 拦截面单点不变 / ② 频道对不变 / ④ main 协议除复位增量外不变（超时仅首段口径不变）/ ⑤ 意图扩展不变 / ⑥ 回退路径不变。13 路状态机穷举审计（提交说明表）经代码走读抽查关键路（①净态链/②脏态首段/③取消主路径/⑦超时迟达 mainWindow 守卫/⑧配对边缘/⑨首段在途重复/⑩窗口重建复位）——**无残留卡死路径，审计结论可信**。rig s8 14/14 手工闭环（P1 取消三按钮逐字+存活 / P2 取消后再按 X 对话框再现【回归锁】+ 保存并退出落盘 / P3 净态直退零弹窗 / P4 放弃并退出+草稿零落盘）佐证。✓
- 附带核实：提交说明「⑤ 保存并退出 failed」如实登记「任务书表述『走 closeUnsavedChanges』实为取消路径，failed 不关框」——代码走读 UnsavedChangesDialog onSaveAndContinue：failed → respondQuitHandshake(false) + return（对话框保持打开，错误落状态栏 C39 口径）✓ 诚实登记接受。

### ② S3 文件数 discrepancy（声称 85 文件 vs 实测 f721816 基线 87 / ad5b57d 88）——**P3 级登记，核实成立**

- QA 独立实算：`git ls-tree -r f721816` 测试文件树计数 = **87**（全部 src/ 下，vitest include 全覆盖——终态 88 = 树计数 88 实证 vitest 跑全树文件）；ad5b57d = **88**（+save-mtime.test.ts）。f721816 提交说明声称「1697/1697，85 文件全绿」——**低报 2**。
- 根因定位（链式追溯）：声明文件数链自 T02 起低报——T02 实际新建 2 枚测试文件（search-truncation + item-list-search——`git log --diff-filter=A` 实证 item-list-search.test.ts 创建于 8124997）声明按 1 枚计（声称 75 vs 实算 76），此后 T03/T04/T05 各低报 1（声称 76/77/78 vs 实算 78/79/80），T06–T09 低报 1 持续（声称 80/81/82/84 vs 实算 81/82/83/85），T10 低报 2（声称 85 vs 实算 87）。**用例数声明链则全部精确**（逐提交 it( 独立实算 §2 全吻合，合计 171 = 1701−1530）。
- BF1（ad5b57d）提交说明已自行登记该口径差（「任务简报记 85 文件，实跑 87——差 2 文件为简报统计口径差非本次改动引入；用例数 1697 与简报吻合」）且其 stash 实测 87 与 QA 树实算一致——**登记诚实， discrepancy 非掩盖**。
- 判定：**P3 级**——零产品影响（用例数/全绿状态/受保护基线全部真实）；属「分列基线数须以实跑/grep 为准勿凭记忆」（batch4 P3-1 纪律）的再现变体（文件数维度）。处置：本报告 §2/§9 登记在案并逐一举证；建议主理人 roadmap 顺手项勘误声明链文件数（76/78/79/80/81/82/83/85/87）；不阻塞不返工。✓

### ③ config-store.test 分列端点数 T04/T06 各差 1（QA 独立发现）——**P3 级登记**

- 实算：T04 声明「config-store.test.ts 58→67（+9）」但逐项列举 10 项且 diff 实增 10 枚 `it(`（树计数 58→68）；总增量声明 +19 = window-bounds 9 + config-store 10 **正确**（「+9」为端点笔误非增量错误）。T06 声明「67→72（+5）」——起点承 T04 笔误（实 68），增量 +5 正确，终态实为 73（树计数与 JSON 实跑双证）。T04 之后无提交再触碰该文件（73 = 终态）。
- 判定：**P3 级**——同②根因（分列端点数凭记忆），总数链/增量分项/终态实跑全部正确；与②并案登记 §9。✓

### ④ T10 两处登记偏差（D7③ delete 通道 / 终态清选）+ T08 OQ3 批准性质 + BugFix#1 单次 store.set 口径——**逐条接受**

- D7③ 源篇通道 note:delete 简单移动（非 snapshotToTrash）：设计 D7③ 定夺原文即在案（id 保留标题原样可原样还原/回收站行标题辨识成本最低；PRD「snapshotToTrash 既有通道可还原」取 delete 分支——可还原性等价）；rig s1 合并 17/17 含源入回收站可还原断言。✓
- 终态清选 bulkSelectedIds 清空：D7⑤ 定夺（源已离库防陈旧选中）。✓
- T08 OQ3：交互步增类需用户明示批准——代理裁定推进 + 复核窗口 + T08 范围隔离回退路径（D5⑥ 四处单点）在案；批次 1 OQ2/批次 2 OQ1/批次 4 OQ1 先例同款处置。✓
- BugFix#1「mtimePatch 经单次 store.set 并入」：与「先 set 基准再 set 终态」语义等价（避免两次 set 中间态渲染）——commitDraft CONFLICT 覆盖分支 readNote+set 先例同款；提交说明偏差记录如实。✓

### ⑤ QA 独立发现微差（零阻塞，顺手项移交）——**P3 级登记 3 枚**

- **P3-a App.tsx 注释粘连**（T10 `f721816`）：`const mergeConfirm = useApp((s) => s.mergeConfirm); // C73 合并确认计划（overlayOpen 第 18 项） // 重命名确认框（0.13.0 批次 5-2 C43；模态入 overlayOpen 名单 16→17）`——renameConfirm 行旧注释被拼到 mergeConfirm 新行（原 renameConfirm 注释归属错位）。纯注释，零功能影响；建议 S5 顺手清理。
- **P3-b settings-search 分区元数据命名**：实现 8 分区（含「通用」——shortcuts-enabled 行；「思源笔记同步」）vs 设计 D8② 列举 7 分区名（「思源同步」）。分区名仅匹配元数据**不渲染**（UNCLEAR-8 口径），用户输入「通用」可命中该行反增可发现性——零行为影响；登记备案。
- **P3-c 守卫文案非 PRD 逐字清单面**：C73 store 层双保险守卫「已有任务进行中，请稍候」/「请先勾选至少两篇笔记」与 C82「请先选中要创建副本的笔记」为设计授权的实现层中文守卫文案（PRD 定稿清单未含——设计 D7①/T05 卡「守卫拒绝状态栏中文」口径），简体中文合规（§3.0-2），登记备案。

---

## 6. BugFix#1/#2/#3 独立复核（读代码 + 测试；#2 主进程面/#3 CSS 面不可单测 → 代码审查 + 主理人 rig 记录佐证 §8）

### 6.1 BugFix#1 连续保存自冲突（`ad5b57d`，P1）——**修复正确，接受**

- **机理复核**：store.saveSelected 成功路径旧代码 `store.set({notes, selected, editing:false, statusMessage})` 不触碰 selectedMtimeMs——基准停留 selectNote 时旧值；磁盘 mtime 已随写入推进 → 二次保存以旧基准提交 → core/note-service.update 精确比对 `mtime_1 !== mtime_0` 抛 ConflictError（自写 ≠ 外部变更）→ commitDraft CONFLICT 分支 window.confirm 嵌套循环阻塞渲染层，「放弃」分支丢失本次修改（数据丢失风险）。**潜伏缺陷非批次 5 引入**（批次 2 s9 同款冲突以「重开笔记」绕过未修根因——提交说明如实）——机理走读 store.ts saveSelected/commitDraft 与 core/note-service.update 冲突比对确认成立。
- **修复走读**：updateNote 成功后 try/catch kb.readNote 重读 mtime → `mtimePatch = { selectedMtimeMs }` 经**最终单次 store.set 并入**（commitDraft CONFLICT 覆盖分支 readNote+set 先例同款）；重读失败静默回落保留原基准（best-effort 不阻断保存成功语义——后续真实外部变更仍由 CONFLICT 覆盖流兜底）。落点双通道覆盖核实：commitDraft saved 路径与 CONFLICT 覆盖分支均委托 saveSelected；MarkdownEditor.doSave 与确认框「保存并继续/保存并退出」共用 commitDraft。调用方全量排查采信 + 抽查：VideoSaver/quick-capture/C73 合并（ⅲ 目标追加）均 readNote fresh 同事务立即写模式——无陈旧基准问题，零触碰核实。
- **红线复核**：core/note-service.ts 冲突检查语义零改动（git diff --stat 空——外部变更检测是正确行为）；refreshNotes/watcher 链、prefs/config/IPC 契约零改动；受保护测试全绿即零弱化。
- **测试有效性复核（非空转核验）**：save-mtime.test 3 例——①主修复（保存成功后 selectedMtimeMs = 重读新值 + 提交仍用旧基准断言乐观锁提交语义不变）：修复前该断言必红（旧代码不写 selectedMtimeMs）；②best-effort 回落（readNote 抛错 → 保存成功语义不变 + 基准回落原值）；③连续保存回归锁（同一篇两次保存，第二次 updateNote 第三参 = 第一次刷新后基准 NEXT_MTIME）：修复前必红（旧代码第二次仍传 BASE_MTIME）。与提交说明「stash 修复后 2/3 例红（①③直锁缺陷）」申报吻合——①③直锁缺陷路径，②为 best-effort 语义护栏。**测试非空转，修复正确。**
- **手工佐证**：主理人 rig s2 复跑「三次连续保存零假报警」（BugFix#1 修复后）+ 提交说明待手工验证清单四项（连续保存零弹窗/放弃不丢/外部变更冲突零回归/覆盖保存通道）——外部变更冲突检测零回归由 note-service 30 例受保护基线 + CONFLICT 分支代码零改动双证。✓

### 6.2 BugFix#2 C75 握手标志卡滞（`72f6279`，P1）——**修复正确，接受**

- **机理复核**（代码走读 T08 原实现）：main Response 处理器 allow=false 分支只 `clearCloseHandshakeTimer()` 不复位 closeHandshakePending → 取消退出框后 pending 永挂 true → 后续每次 close 被重复守卫 `if (closeHandshakePending) return` 静默吞掉（preventDefault 已发但请求不再发出）→「取消后应用关不掉」死锁；pending 仅在 win 'closed'（窗口真关闭）复位——取消路径到不了那里。**死锁机理成立**（rig s8 实锤：脏草稿 → X → 框 → 取消 → 存活 → 再编辑 → 再 X → 无反应）。
- **修复走读（两侧配对，最小改动面）**：① main Response allow=false 分支增 `closeHandshakePending = false`（首段握手会话结束复位——对话框阶段用户驱动无超时 D5④）+ 清定时器照旧；重复 close 守卫语义收窄为「首段在途（应答/超时未达）」窗口。② 渲染层 handleWindowCloseRequest 重复请求分支（quitHandshakePending=true）由「纯忽略不应答」改「应答 allow=false 保持窗口」（不重开对话框、不复位自身 pending）——配对消除「对话框在开时再按 X → main 重装 3s 定时器 → 无人应答 → 超时强关开着对话框」边缘（§5-① 论证）。③ 注释同步（ipc.ts 频道注释 + main 标志声明/close 处理器注释块）核实一致。
- **13 路状态机穷举审计复核**（标志位全枚举：main isQuitting/closeHandshakePending/closeHandshakeTimer + 渲染层 quitHandshakePending；置位/复位路径逐一对表）：QA 代码走读抽查关键路①②③⑦⑧⑨⑩⑬——①净态 X 全链复位 ✓；②脏态首段 false → 复位+清定时器 ✓；③取消主路径渲染层 pending 复位+应答 false → main 幂等，死锁解除 ✓；⑦超时 → pending 复位 + allowWindowClose + 'closed' 全链复位，迟达应答经 mainWindow=null 守卫拦截 ✓；⑧配对边缘（对话框在开时再按 X）→ main 新首段 + 渲染层重复分支应答 false → 复位+清定时器，无超时强关 ✓；⑨首段在途重复 close 守卫忽略（preventDefault 已发窗口保持）✓；⑩窗口重建 'closed' → mainWindow=null + 全复位 ✓；⑬commitDraft busy 期间 X → 重复分支应答 false 保持，busy 终态后正常应答链 ✓。**closeHandshakePending=true 仅存在于「首段在途」窗口（≤3s 超时复位）或应答到达前；对话框阶段零 main 侧标志占用——无残留卡死路径，审计结论经独立走读可信。**
- **不可单测面处置**：main 侧握手态为 Electron 生命周期域（既有纪律不强行 mock 主进程）——渲染层半边链路由受控例外改写断言 + 回归锁钉死（§4-⑤）；main 侧由主理人 rig s8 手工闭环佐证：P1 取消三按钮逐字+存活 / **P2 取消后再按 X 对话框再现【BugFix#2 回归锁】+ 保存并退出落盘** / P3 净态直退零弹窗 / P4 放弃并退出+P4 草稿零落盘——14/14 全绿（§8）。✓
- **偏差登记核对**：D5③ 语义升级（§5-①）接受；受控例外第 5 处（§4-⑤）接受。零新 IPC 频道零持久面零 deps。✓

### 6.3 BugFix#3 窄窗标题挤压竖排（`511c1db`，P2）——**修复正确，接受**

- **根因复核**（global.css 走读）：.viewer-header flex 容器（title flex:1/min-width:0 + actions gap）；.viewer-actions 原设 `flex-shrink: 0` 且无 wrap——操作按钮逐批累加至 13–16 个单行需求宽度远超 ~800px 窗口 → demand 单行超宽 → 标题被挤到近零宽，CJK 逐字换行竖排。根因链成立（提交说明枚举按钮清单与 ViewerEditor 操作行实数吻合——T05 登记 16 按钮拥挤度在案）。
- **修复走读（纯 CSS 零行为）**：.viewer-header 增 `flex-wrap: wrap`（拥挤时按钮行整组折到标题下方，标题独占一行可读）；.viewer-actions 增 `flex-wrap: wrap` + `row-gap: var(--space-sm)` + `min-width: 0`、**移除 `flex-shrink: 0`**（折行后仍宽于容器则收缩多行排布）。宽窗 surplus 下 flex-wrap 语义不触发折行——单行右置原设计保持。零新 token（row-gap 用既有 --space-sm）/零 IPC/零持久面/零行为变更/零新依赖核实（diff 仅 global.css 11 行增量，含注释）。
- **不可单测面处置**：CSS 布局面无单测基建（项目无 jsdom/视觉回归工具——零依赖约束）——以代码审查 + 主理人 rig ui-verify 记录佐证（§8）：默认窗（viewer 724px ≈ 用户 ~800px 场景）标题 644px 单行可读（titleH=30）、14 按钮折两行、截图 scripts/ui-default.png；计算样式 header/actions flex-wrap=wrap、actions flex-shrink=1；宽窗单行由 flex-wrap 语义保持。提交说明「待手工验证」四项（用户场景宽度横排可读/折行不溢出/宽窗不回归/编辑态焦点态不受影响——编辑态 header 被编辑器替换、焦点模式隐藏按钮，布局不涉）经 rig 记录闭环。✓

---

## 7. 红线文件零 diff 核查（git diff 7c0f41f..511c1db 实核）

| 红线项 | 核查命令/方式 | 结果 |
|---|---|---|
| note-service 零 diff | `git diff --stat 7c0f41f..511c1db -- src/core/note-service.ts` | **空 ✓**（冲突检查语义零改动——BugFix#1 纯渲染层修复） |
| bulk-service 零 diff | 同上 `-- src/core/bulk` | **空 ✓** |
| 思源同步核心零 diff | 同上 `-- src/core/siyuan` | **空 ✓**（siyuan 族受保护测试 192 例全绿：engine 48/planner 67/convert 43/client 23/store 11；siyuan-sync-manager.ts/siyuan-sync-manager.test.ts 亦零 diff） |
| history-service 受保护零 diff | 同上 `-- src/core/history-service.ts` | **空 ✓**（C74 只读对照；history-service.test 24 例零弱化） |
| src/core/ 全域零触碰 | 改动文件清单枚举（47 文件） | **零 src/core/ 文件 ✓**——改动全落 main/preload/renderer/shared 域 |
| package.json 依赖零新增 | `git diff 7c0f41f..511c1db -- package.json package-lock.json` | **空 ✓**——零新 npm 依赖（LCS/判定函数/过滤全手写纯函数；typecheck 输出 version 仍 0.15.0） |
| siyuan 源文件零触碰 | src/core/siyuan + main/siyuan-sync-manager* | **空 ✓**；rig s7 磁盘终审「siyuan-sync 字节不变」佐证 |
| CHANGELOG + 版本号未动（S5 才动） | `git diff 7c0f41f..511c1db -- CHANGELOG.md` + package.json version | **空 ✓**——v0.16.0 条目与版本号留 S5 |
| prefs 零新增字段 | src/core/prefs-service.ts + shared/types PrefsData | **零 diff ✓**（会话字段 mergeConfirm/mergeRunning/quitHandshakePending 均不落盘——store.ts 走读核实）；rig s7「prefs 零新增字段」佐证 |
| config 键 ⊆ 白名单（两段只增） | types.ts/AppConfig diff 走读 | window（第九段）/templates（第十段）两新可选段；既有八段零变更 ✓；rig s7「config 键 ⊆ 白名单」佐证 |
| 受保护测试零弱化 | §2 删行审计 | 20 个触碰测试文件删除行全部为受控登记项（§4 五处）；note-service/bulk/siyuan 族/draft-guard/history/search 测试文件零 diff ✓ |
| 真实数据目录/真实思源/rig | QA 全程纪律 | 零触碰 ✓（rig kb-verify-i50b5 只读引用） |
| token 零新增 | global.css diff 走读 + tokens.test | 本批新类全 token 引用（--space-*/--ok/--danger 族）；tokens.test 名单零增量 13 例零弱化 ✓ |
| IPC 频道仅 +2 | shared/ipc.ts diff 走读 | 频道对 window:closeRequest/closeResponse（C75 必要面）；其余九特性零新频道（C73 复用既有四频道组合——note:rewriteRefs/read/update/delete 核实）✓ |

---

## 8. 手工验证实录（主理人隔离 rig `kb-verify-i50b5` · 已并入 · 2026-12-20）

> 来源：主理人隔离 rig 手工验证记录（任务书移交，QA 只读引用并入——rig 脚本与结论未改动）。环境：隔离临时知识库 + 隔离 udd；真实数据目录（`F:\tool\zsk\data` / `%APPDATA%\local-knowledge-base`）与思源实例零触碰。

### 8.1 特性断言 tally（s1–s6 + s8 全绿 72 断言 · 零产品缺陷）

| 脚本 | 结果 | 覆盖要点 |
|---|---|---|
| s1 C73 合并 | **17/17** | 合并全链（确认框文案/串行编排/引用改写/源入回收站可还原/终态文案）——含观察项「追加源 body 保留 [[合并-丙]] 未解析链接」发现（§9 已知边界评估） |
| s2 C74 历史差异 | **9/9** | 快照 vs 当前差异视图（绿红行归属/计数/图例/收起回预览/还原零干扰/零写入）；**BugFix#1 修复后复跑：三次连续保存零假报警** |
| s3 C76 截断 | **6/6** | 宽查询 ≥50 提示行逐字/<50 零提示/纯操作符零提示/空态零提示分支区分 |
| s4 C82 副本 | **8/8** | 「（复制）」/冲突递增「（复制 2）」逐字/body·tags·type 复制完整/状态栏文案/编辑态可改名/双入口一致 |
| s5 C80 模板 | **8/8** | 设默认模板新建骨架起始+光标落位/「无」恒等/删自定义回落空白零噪音/每日笔记与快速收集不受影响 |
| s6 C81 设置搜索 | **8/8** | 关键词命中过滤/分区命中整分区保留/零命中空态「没有匹配的设置项」逐字/清空全量恢复/分区控件行为不变 |
| s7 磁盘终审 | **21/21** | 活跃 75 精确谱系/prefs 零新增字段/config 键 ⊆ 白名单/history 合法快照/siyuan-sync 字节不变——零侵入断言闭环（.md 字节 hash 口径） |
| s8 C75 退出 | **14/14** | 四段链：P1 取消三按钮逐字+存活 / **P2 取消后再按 X 对话框再现【BugFix#2 回归锁】+ 保存并退出落盘** / P3 净态直退零弹窗 / P4 放弃并退出+P4 草稿零落盘 |

### 8.2 BugFix#3 UI 验证（rig ui-verify + 截图闭环）

- 默认窗（viewer 724px ≈ 用户 ~800px 报告场景）：**标题 644px 单行可读（titleH=30）、14 按钮折两行于标题下方**、meta/正文正常——截图 `scripts/ui-default.png`。
- 计算样式落地：header/actions `flex-wrap=wrap`、actions `flex-shrink=1`（BugFix#3 修复面实证）。
- 宽窗单行右置原设计由 flex-wrap 语义保持（仅拥挤时折行）——提交说明「待手工验证」四项闭环（①用户场景宽度标题横排可读 ②按钮行折行不溢出 ③宽窗单行不回归 ④编辑态/焦点态不受影响——编辑态 header 被编辑器替换、焦点模式隐藏按钮，布局不涉）。

### 8.3 C79 顺手核验

- config window 段跨重启持久：`{x:640, y:276, width:1280, height:840}` 重开还原 ✓（隔离 udd 内；与 D4⑤ 防抖/末次写链一致）。

### 8.4 对照各提交「待手工验证」清单的覆盖声明

T01 C77（互清矩阵单测 6 例 + 渲染序结构断言钉死；QA P3-2 原场景复现留装后走查——s 系列未含批量 PDF 双任务连跑面，登记 §9 观察）✅ 口径内；T02 C76（s3 6 断言 + 单测矩阵）✅；T03 C78（粘贴实机系统剪贴板面留装后走查——纯函数 6 例 + onPaste 结构断言覆盖判定/分支序）✅ 口径内；T04 C79（§8.3 跨重启持久 + clamp 9 例 + config-store 15 例；多屏断开/DPI 留装后）✅ 口径内；T05 C82（s4 8 断言）✅；T06 C80（s5 8 断言）✅；T07 C81（s6 8 断言；输入交互 rig 可驱动面已覆盖）✅；T08 C75（s8 14 断言四段链 + BugFix#2 回归锁；X/Alt+F4/菜单/任务栏四路径同口径经 close 单点拦截设计 + P2 实机佐证，MCP 子进程回收链任务管理器核验留装后走查——before-quit 清理链零变化代码核实）✅ 口径内；T09 C74（s2 9 断言 + 磁盘终审零写入）✅；T10 C73（s1 17 断言 + s7 磁盘终审；GUI 全流程实机走查面留装后 §7.3-9 归并）✅ 口径内；BugFix#1（s2 复跑三次连续保存零假报警）✅；BugFix#2（s8 P1/P2 闭环）✅；BugFix#3（§8.2 UI 闭环）✅。

---

## 9. 观察项评估与 P3 纪律清单

### 9.1 观察项（已知边界评估 · 非缺陷）：C73 追加源 body 保留 `[[合并-丙]]` 未解析链接

- **现象**（rig s1 发现）：多源合并（≥2 源）场景，目标笔记 body 中经分隔段追加的源内容保留对**后处理源笔记标题**的 wiki 链接（如 `[[合并-丙]]`），源入回收站后该链接成为未解析链接。
- **机理走读**（store.confirmMergeNotes 编排）：D7④ 执行期逐源 rewriteRefs 的 refIds = 处理该源前实时重扫 `scanWikiTitleRefs(store.getSnapshot().notes, 源题)`——**store 快照口径**。串行循环内步骤 ⅲ 对目标的追加强磁盘写入，但 store.notes 要待 finally 的 refreshNotes（或 watcher 防抖刷新——毫秒级串行循环内不保证完成）才反映追加内容 → 处理后续源时重扫可能不含目标已追加 body → 追加内容中的后续源标题引用漏改写 → 链接残留。**实现与设计 D7④ 口径一致**（设计原文即「当前活跃笔记」重扫）；边界由 watcher 防抖竞态 + 多源交叉引用叠加显现。
- **触发面有限**：仅多源合并 ∧ 先处理源 body 恰含后处理源标题的精确引用（C01 大小写敏感口径）时显现；单源合并/无交叉引用零影响。
- **兜底与影响评估**：① 可还原性兜底——目标每次追加经 historyHook 自动快照（D1 语义），用户可经历史面板还原追加前版本；源在回收站可原样还原；② 呈现影响仅视觉——未解析链接走既有 `.wiki-link-unresolved` 样式（C45 族），零数据丢失零功能破坏；③ 修复后重合并不可行（源已离库）但手工改链接即可——单人工具可接受。
- **判定**：**登记为已知边界而非缺陷**——设计口径内的实现（非偏离）、影响面视觉级、可还原性兜底完备、触发条件受限。未来加固方向（非本批承诺，观察池登记）：全部追加完成后再跑一轮 rewriteRefs 收尾重扫 / 追加后以磁盘口径（readNote 目标 fresh body）重扫 / ⅲ 追加时将目标 id 并入后续源 refIds。装后走查面（PRD §7.3-9 C73 GUI 全流程）可复验该边界。

### 9.2 P3 纪律清单（本批登记 · 均零阻塞零返工）

| 级别 | 项 | 说明与处置 |
|---|---|---|
| P3-1 | **文件数分列声明链 T02–T10 低报 1–2**（§5-②） | 声称 75/76/77/78/80/81/82/84/85 vs 树实算 76/78/79/80/81/82/83/85/87（`git ls-tree` 逐提交实算 + 终态 JSON 88 双证）；用例数声明链全部精确（+171 合计 = 1701−1530 逐提交 it( 独立实算吻合）；BF1 提交说明已自行登记 85-vs-87 口径差（登记诚实非掩盖）。根因 = 分列基线数凭记忆（batch4 P3-1 教训「实跑/grep 为准」纪律的文件数维度再现）。处置：本报告 §2/§5 举证在案；建议主理人 roadmap 顺手项勘误；不阻塞。 |
| P3-2 | **config-store.test 分列端点数 T04/T06 各差 1**（§5-③，QA 独立发现） | 声称「58→67」「67→72」vs 实算「58→68」「68→73」（T04 列举 10 项记 +9 笔误；总增量 +19/+21 与合计自校验均正确；终态 73 = JSON 实跑）。与 P3-1 同根因并案。处置：登记在案；不阻塞。 |
| P3-3 | **App.tsx 注释粘连**（§5-⑤ P3-a，QA 独立发现） | T10 mergeConfirm 新行拼接了 renameConfirm 旧注释——纯注释错位零功能影响。处置：S5 顺手清理；不阻塞。 |
| 备案 | settings-search 分区元数据命名 8 vs 设计列举 7（§5-⑤ P3-b）+ 守卫文案非 PRD 逐字清单面（§5-⑤ P3-c） | 零行为影响（元数据不渲染/守卫文案设计授权简体中文）；登记备案。 |
| 观察项 | §9.1 C73 `[[合并-丙]]` 已知边界 + §8.4 留装后走查面（C77 双任务连跑/C78 粘贴实机/C75 四路径+MCP 回收链/C79 多屏 DPI/C73 GUI 全流程——PRD §7.3-9 归并） | 均非缺陷；S5 装后实机走查清单承接（§7.3 契约不变）。 |
| 状态更新 | siyuan 并行抖动观察项（批次 4 T10 治理后） | QA 两轮全量 0 次触发——「已治理，留持续观察」状态维持。 |

**无 P0/P1/P2 级问题**：未发现源码缺陷（13 提交实现与设计 D1–D8/PRD 验收逐条一致；三枚 BugFix 修复正确且测试/手工双佐证）、未发现测试断言缺陷（受控例外 5 处全部严格化方向）、未发现红线违例（§7 全过）、未发现回归（1530 基线两轮零失败 + 受保护测试零弱化）。

---

## 10. 收尾清单核对（PRD §7 · 文档侧登记核对）

| §7 项 | 本批可核事实 | 文档侧待办（S5/主理人） |
|---|---|---|
| 7.1 交付完整性 | 10 提交中文 conventional 齐备 ✅；每迭代 typecheck + 全量绿声明与 QA 终态实算吻合（总数链 1540→1552→1562→1581→1592→1613→1630→1644→1664→1697→1700→1701 逐提交 it( 独立实算全对——§2；唯文件数分列链与 config-store 端点数记录误差 P3-1/P3-2 登记）✅；测试基线 1530→1701 增量 171 逐数吻合（113 新增文件 + 58 增量）✅；三枚 BugFix 提交（rig 实锤发现 → 修复 → 测试/手工闭环）齐备 ✅；git 主线干净（工作树仅本报告；HEAD 511c1db 与审查对象一致）✅；CHANGELOG v0.16.0 零触碰（S5 才动）✅；三枚 BugFix 提交说明各附 S5 CHANGELOG Fixed 定稿句建议（BF1/BF2 有、BF3 有——S5 可直接采用）；安装包批次末统一 v0.16.0（S5；回滚锚点 0.15.0 留盘；config window/templates 新段回滚兼容——D4⑥ 论证 + config-store「回滚兼容模拟」测试例钉死）；QA P3-1 T02 分列基线数勘误 = roadmap 顺手项（主理人安排——批次 5 PRD §2.1-判断 11 在案）；batch3 设计文档勘误核验 = S2 顺手修订（本批 system_design 无 batch3 勘误面核验记录——留 S5/主理人确认闭环） | 见左 |
| 7.2 验证 rig | 本批 rig = kb-verify-i50b5（主理人已完成验证 s1–s8 + UI 全绿，§8 并入；QA 只读引用未改动） | release_plan「发布后事项」列 rig 清单终版（历批 kb-verify-bulk/b1/b2/b3/b4/i50b1/i50b2/i50b3/i50b4 + i50b5 共 9 枚「待用户确认」口径——PRD §7.3-11）；清理时机 = 发布验证通过后经用户确认 |
| 7.3 观察池复评 | 本批新增观察项已登记（§9.1 C73 已知边界 + §9.2 P3 清单 + 装后走查面归并）；PRD §7.3 装后实机走查清单 11 项契约不变（s 系列已覆盖开发期可驱动面，GUI 不可驱动面留装后） | S5 装机后走查执行（主理人汇总/用户驱动）；§9.1 已知边界复验面纳入 C73 GUI 全流程走查 |
| 7.4 知识沉淀 | 本报告 + PRD/设计/提交说明为沉淀载体；✅/⚠️ 两面素材齐备（✅ IPC 频道组合编排零新频道模式（C73 四通道复用）/Electron close 拦截握手状态机（13 路穷举审计 + 配对语义升级）/config 段只增三处增量（window/templates 两实例 + 回滚兼容测试钉死）/终态卡单面纪律/LCS 行级差异纯函数/乐观锁基准刷新 best-effort 口径（保存成功语义不阻断 + CONFLICT 兜底）；⚠️ 分列基线数凭记忆再现（P3-1/P3-2——文件数与端点数两维度）/store 快照重扫与 watcher 防抖竞态是合并编排边界（§9.1——凡「实时重扫」口径须盘点数据源新鲜度）/握手类标志复位须配对审计全路径（BugFix#2——单侧复位引入新边缘）） | 主理人收尾 Cognee remember（项目库「个人项目与工具」批次 5 交付状态条目 + 50 迭代计划收官总条目；经验库按栈打标【Electron/桌面】【React/前端】【TypeScript】——PRD §7.4 纪律） |

---

## 11. 结论

**IS_PASS = true。**

- 全量 **1701/1701（88 文件）** 实跑核实（QA 两轮全量均绿：常规轮 exit 0 + JSON reporter 逐文件计数轮 numPassed=1701/numFailed=0）：typecheck 绿（exit 0）；基线 1530 零回归；增量 171 逐数吻合（新增 15 枚文件 113 例 + 增量 5 枚 +58）；逐提交净增量经 git diff `it(` 行数独立实算 +10/+12/+10/+19/+11/+21/+17/+14/+20/+33/+3/+1/+0 与声明全对（合计 +171 = 1701−1530 精确闭合）。**唯文件数分列声明链 T02–T10 低报 1–2（声称 85 vs 树实算 87 @f721816）与 config-store.test 端点数 T04/T06 各差 1——P3 记录口径偏差登记（用例数与全绿状态真实，BF1 提交说明已自行登记口径差，§5-②/§5-③/§9.2）**。
- **逐提交 diff 审查 13 提交全部通过**：T01–T10 实现与设计 D1–D8/§1.4 逐条一致、与 PRD C73–C82 验收标准（含文案定稿逐字抽查：合并组/差异组/退出三按钮/截断提示行/模板 title/设置搜索占位符与空态/副本 title 与状态栏——全部核对 ✓）；三枚 BugFix 修复面最小化（#1 单文件 +14 行渲染层 / #2 两侧配对 + 注释同步 / #3 纯 CSS 11 行）。
- **受控例外 5 处逐一举证全部接受**（§4）：ipc-contract 频道 +2 / 动作表 33→34 / overlayOpen 17→18 + 层序增量 / config-store 新段纯增 / BugFix#2 重复请求断言改写——全部为特性本体计数联动或严格化方向改写（toEqual 精确序列强于旧 toHaveLength），零一处弱化既有保护；测试文件删行审计（20 文件全量枚举）与 5 处清单精确对应，无清单外断言改动。
- **偏差审查全部接受**（§5）：① D5③ 语义升级论证成立（首段复位修复的必要配对——旧「纯忽略」在配对复位后产生超时强关新边缘；13 路状态机审计经代码走读抽查可信；rig s8 14/14 闭环）；② 文件数 discrepancy P3 登记（树实算举证 + 根因链定位 + BF1 登记诚实核实）；③ 其余登记偏差（D7③ delete 通道/终态清选/OQ3 批准性质/BF1 单次 set 口径）逐条接受 + QA 独立发现微差 3 枚 P3 备案（App.tsx 注释粘连/分区元数据命名/守卫文案面）。
- **BugFix 独立复核全部通过**（§6）：#1 机理/修复/测试有效性（①③直锁缺陷非空转）/红线（note-service 零 diff）四重复核；#2 死锁机理走读 + 两侧配对修复核实 + 13 路审计抽查 + 渲染层回归锁钉死（main 侧生命周期面以 rig s8 P1/P2 佐证——既有纪律不强行 mock）；#3 CSS 根因链成立 + 纯零行为核实（布局面以 rig ui-verify 截图/计算样式记录佐证）。
- **红线全数通过**（§7 十三项核查表）：src/core/ 全域零触碰（note-service/bulk/siyuan/history/prefs 零 diff）、package.json/lockfile 零 diff（零新依赖）、CHANGELOG/版本号零触碰（S5 才动）、siyuan 源文件零触碰、受保护测试零弱化、token 零新增、IPC 频道仅 +2、config 两段只增既有八段零变更、prefs 零新增字段、真实数据目录/真实思源/rig 零触碰（只读引用）。
- 已知问题 **0 枚 P0/P1/P2**；P3 级 3 枚（文件数分列链/config-store 端点数/App.tsx 注释粘连）+ 备案 2 枚 + 观察项 1 枚（C73 `[[合并-丙]]` **已知边界而非缺陷**——设计口径内实现/可还原性兜底/触发面有限，§9.1 评估）均如实登记，无阻塞项。
- §8 主理人隔离手工验证实录已并入（rig kb-verify-i50b5：s1–s8 特性 72 断言 + s7 磁盘终审 21 断言全绿零产品缺陷 + BugFix#3 UI 截图/计算样式闭环 + C79 跨重启持久顺手核验 + 各提交待手工验证清单覆盖声明逐条对照）。

**路由判定：Send To: NoOne（全部通过）**——可交主理人进入 S5 发布阶段（CHANGELOG v0.16.0 条目含 Added 九特性 + C77 纪律项 + 三枚 BugFix Fixed 定稿句建议采用、Changed 如实评估；版本号 0.16.0；安装包与本机装机执行；rig 清理终版清单与知识沉淀按 §10 执行；P3-1/P3-2 分列数勘误与 P3-3 注释粘连为 roadmap/S5 顺手项；§9.1 已知边界纳入装后 C73 GUI 全流程走查复验）。

*本报告为 50 迭代计划批次 5（v0.16.0，收官批）S4 质量门禁交付物；落盘 `deliverables/iteration-50/batch5/test_report.md`。*