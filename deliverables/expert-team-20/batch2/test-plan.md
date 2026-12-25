# 批 2 测试计划与红绿台账（v0.18.0 · 结构化组织 · test-first 先写）

- 撰写：QA「严过关」（测试角色 ≠ 代码角色；本批测试全量红相位先写，Phase 3 前后端工程师转绿）
- 日期：2026-12-24 ｜ 仓库：`E:\workspace\商城\knowledge-base`
- 口径：一切计数以当轮实跑为准（spec §11 坑 #9 纪律；本文所有数字来自 vitest 默认 reporter 实跑输出 + node 解析，非记忆值）
- 契约源：spec.md §9 批 2 EARS 条款（C85/C84/C87/C86/C108 逐条映射）+ batch2/DESIGN.md（649 行，设计侧口径——编排者 2026-12-23 中转③）+ spec §5/§6/§7 契约清单面；OQ2/OQ3 代理裁定生效（C84 收窄投影 / C86 自定 [[note#anchor]] + 思源退化）
- 环境口径：Windows cmd.exe + 便携 node（每命令前置 `set "PATH=C:\Users\87110\.zcode\devshim;%PATH%"`）；vitest ^2.1.9（vitest.config.ts 收集边界：deliverables/out/dist-mcp 排除）；node 环境无 jsdom——渲染层断言按仓库先例为源码级结构断言
- 编排者中转在案（2026-12-23）：①C87 语法载体预裁定 = query info-string 围栏（batch2/DESIGN §3.1 C-4 + 设计师提案锁定）——本批夹具已对齐；②待办框 U+2611/U+2610 → Icon 迁移裁定闭环（C-20，实施归 Phase 3 治理搭载迭代）——知悉，夹具互检纪律不受影响；③DESIGN.md 落盘——EARS 映射对照读取

---

## 1. 起点基线实测登记（红相位起点——批 1 交接复核，当轮实跑）

| 项 | 值 | 口径 |
|---|---|---|
| 测试文件 | 102 全绿 | `npm test` 全量当轮实跑（2026-12-23/24 QA 轮起点） |
| 用例总数 | 1946 全绿（1946 过 / 0 败 / 0 收集失败） | 同上——1946/1946/0 交接值复核成立 |
| 耗时 | 27.07s | 同上 |
| typecheck | 0 错误 | `npm run typecheck`（tsc --noEmit 全 src）当轮复核成立 |

**受保护面扩大登记（批 1 交接纪律）**：批 1 九测试文件（icon-governance / backup-schedule-config / backup-scheduler / frontmatter-custom / mcp-custom-attrs / related-notes / summary / summary-service / batch1-contract-guards）+ 全部 93 基线既有测试入受保护清单——零编辑纪律。命名六族 298 例零弱化面延续（note-service 30 / bulk-service 31 / siyuan 族 192 / history-service 24 / draft-guard 8 / tokens 13——batch1-contract-guards 三重守护绿为本轮 102 全绿构成）。本批实际改动面 = 新增 6 测试文件 + 本文件（deliverables 新增）；既有测试文件零编辑；git 零操作。

## 2. 新增后全量复跑记录（红相位全景，当轮实跑）

| 项 | 值 |
|---|---|
| 测试文件 | 108 = 102 基线全绿（零弱化）+ 6 新增（3 收集失败 + 3 收集侧） |
| 用例总数 | 1984 已收集 = 1951 通过（1946 基线 + 5 新增绿守护）+ 33 失败（红相位预期） |
| 收集失败套件 | 3 新增文件（模块未建，37 个预定用例未及收集——套件级红） |
| 新增文件用例总数 | 75 = 38 已收集（5 绿 + 33 红）+ 37 收集失败侧 |
| 耗时 | 12.64s |
| typecheck | 红相位噪声 64 条 = 根因族 23（TS2307×4 未建模块 + TS2305×5 未建导出 + TS2339×19 PrefsService/PrefsData 新面）+ 派生族 36（TS7006 错误类型传播回调参数隐式 any——随模块建件自然清除，D-6 登记） |

红相位失败原因全谱系（node 解析实跑日志归堆）：`prefs.setViewState is not a function` ×5、`viewState` undefined ×1、IPC 频道/preload 守护 false ×2、`extractBlockAnchors is not a function` ×6、`resolveBlockAnchor is not a function` ×8、`applyTemplateInsert/findSlashTrigger/filterSlashTemplates is not a function` ×9、commands/shortcut-table 源码守护 false ×2——**33 红全部溯源未建模块/导出/接线，零测试侧缺陷红**。

## 3. 新增测试文件清单（6 文件 / 75 用例）

| # | 文件 | 特性 | 用例数 | 绿（守护） | 红（预期） | 收集失败 |
|---|---|---|---|---|---|---|
| 1 | src/renderer/lib/`__tests__`/calendar-view.test.ts | C85 | 12 | — | — | 12（calendar-view.ts 未建） |
| 2 | src/core/`__tests__`/prefs-view-state.test.ts | C85-③ | 8 | — | 8 | 0 |
| 3 | src/renderer/lib/`__tests__`/database-view.test.ts | C84 | 14 | — | — | 14（database-view.ts 未建） |
| 4 | src/shared/`__tests__`/query-block.test.ts | C87 | 11 | — | — | 11（query-block.ts 未建） |
| 5 | src/shared/`__tests__`/block-anchor.test.ts | C86 | 16 | 2 | 14 | 0 |
| 6 | src/renderer/lib/`__tests__`/template-slash.test.ts | C108 | 14 | 3 | 11 | 0 |

it( 计数口径：行首锚定正则 `/^\s*it\(/gm`（批 1 固化口径）——12+8+14+11+16+14 = 75，与 vitest 收集数逐文件相符（8+16+14 = 38 收集侧）。

- **绿守护 5 枚**：#5 思源零转换 + transformWikiLinks 笔记级零污染（当前即绿激活——Phase 3 施工破坏即回归）；#6 BUILTIN_TEMPLATES 常量面 + applyPlaceholders 既有口径 + sanitizeTemplateFileName 同源（当前即绿激活）。
- **绿守护休眠侧登记（如实披露）**：#3 validateAttrValue 同源第一闸守护 + #4 思源零转换守护位于收集失败侧文件——红相位不跑，Phase 3 建件后激活（台账体例批 1 无先例——本批新立「休眠侧」登记口径）。
- **落位说明**：C87 = shared/query-block.ts（spec §5 锁定「C87 解析」）；C86 = shared/wiki-links.ts 扩展导出（DESIGN §4.1 解析落位提案——**与 spec §5「wiki-refs.ts 扩展块锚」分歧在案，架构域施工前裁定**；若裁定 wiki-refs → import 机械改址断言语义零改动，批 1 #2 文件移位先例纪律）；C85/C84/C108 = renderer/lib 提案（calendar-view/database-view 新模块、templates.ts 扩展——设计轮确认，D-1 纪律）。

## 4. 用例 ↔ EARS 映射表（spec §9 批 2 条款逐条映射）

### C85 日历视图（spec §9 行 192；DESIGN §1）

| EARS 条款 | 测试用例（describe > it 摘要） | 文件 |
|---|---|---|
| ①按笔记日期投影月格 + dot + 今天 accent 配额内 | 月格形状（周一首列 C-1/7 列×5-6 行动态/2026-08 六行判别月/本月 31 天全覆盖）；他月日 inMonth=false 弱化不可点（2026-12 尾 3 格/2026-01 首 3 格）；isToday 全格唯一（配额 1 处数据面 + 今日他月零标记）；dot hasNotes/noteCount（3 篇/1 篇/0 篇 + 今日有笔记双标记并存）；库全空结构常驻零 dot | #1 |
| ②点击日期跳转当日笔记（无笔记空态引导创建每日笔记） | 数据面：当日投影 projectDayNotes（同日多篇全命中/邻日零污染/输入序保持）；空态两形态（库全空/该日零笔记 → 空数组 = EmptyState「该日没有笔记」前提）。跳转交互与引导按钮 = 渲染层 rig 面（C-3 非今日创建语义待架构锁定——缺口 §7） | #1 |
| ③prefs 记忆视图态（字段级 normalize）+ 跨时区/跨月正确 | 持久化面 #2 全 8 例（v2 读齐补默认/合法往返落盘/dbSubView/非法回落/既有字段零污染/串行化收敛/频道接线 ×2）；跨月 = 月界日归属/跨年翻月三向/闰年 28-29；跨时区 = 本地切片判别样本（本地 2月1日 00:30 ↔ UTC 前日 16:30——UTC 朴素读法必红判别力） | #1/#2 |
| 批 2 动作面（§6.4 定稿） | view.calendar 动作登记源码守护（label「日历视图」逐字 + group 视图 + 36→39 顶格三枚之一） | #1 |

### C84 数据库轻量视图（spec §9 行 193；DESIGN §2 + OQ2 收窄）

| EARS 条款 | 测试用例 | 文件 |
|---|---|---|
| ①零配置只读投影（标签/类型/时间/媒体成组） | 固定五列定序（标题\|类型\|标签\|时间\|媒体——TYPE_LABEL 同源）；custom 键列 = 全库并集 + 稀疏空单元格 + editable 分面；单元格映射（标题/类型标签/标签逗号/时间截断形/媒体「N 项」与零「—」）；媒体计数三形态（图片语法/链接语法/HTML src + 外链零计数）；看板类型四列分组（零笔记列照常/列内保序/零拖拽） | #3 |
| ①行内编辑仅限 C83 自定义属性 | validateAttrValue 同源第一闸守护（控制字符/500 码点界/1e15 数值域界/合法 null——休眠侧）；合法编辑往返（标量识别 "42"→42 + 其他行零变更 + 输入零变更）；非法值拒绝零写（不写半态同口径）；固定列五键全拒；新键零创建面 + rowId 防御 | #3 |
| ①必须不出现对象模型/关系/汇总/自动化/列定义 | 产物形状锁（Table/Column/Row/看板列/编辑结果五键集深钉——形状即契约，OQ2 收窄数据面） | #3 |
| ②视图切换防全量重渲（与 C100 协同） | 内存侧前提：列派生确定性（两次调用深相等）+ 行序输入序保持；渲染结构面（分支切换零 IPC/useMemo）= rig 走查缺口 §7 | #3 |
| 批 2 动作面 | view.database 动作登记源码守护（label「数据库视图」+ keywords「看板」distinctive 枚 + 头注增量行） | #3 |

### C87 文内查询块（spec §9 行 194；DESIGN §3 + C-4 编排者预裁定）

| EARS 条款 | 测试用例 | 文件 |
|---|---|---|
| ①查询块标记解析 → 结果列表（复用 search-syntax AST 与 SearchService） | query info-string 围栏识别（内容整体原样/lineIndex/orderIndex 0 起）；非 query info 零识别（js/无 info/queryx）；~~~ 变体同族；同文多块独立；操作符族命中（tag 精确/type 枚举/phrase 不敏感/-排除合取/task-todo 联动——updatedAt 倒序精确钉死）；oracle 等价复用证明（hits 与 buildOperatorHits∘parseSearchSyntax 逐位一致 + SearchHit 形状）；多行 = 单行同语义（scanTokens 空白切分）。索引路径编排（textTokens → kb.search）= 渲染层 rig/e2e 缺口 §7 | #4 |
| ②思源同步退化纯文本并披露 | 零转换绿守护（toSiyuanMarkdown 围栏字节级原样 + issues 零条目——围栏 GFM 原生退化天然成立 §3.1②/§4.9；休眠侧激活）；披露面 = 渲染层脚注每块 + 状态栏主案 C-6 架构域未定（缺口 §7） | #4 |
| ③查询无效错误态 + 不阻断其余正文渲染 | 空值标记族 ×6 形态（tag:/type:/-/ -tag:/task:/type:bogus 归并 → error + errorKind 各归其位 + 错误态零命中 AND 短路）；零命中 ≠ 错误（ok + 空数组——loading≠empty≠error 区分）；全形态零抛错（块级隔离异常安全数据面）；cap 10（12 命中 → 10 + truncated「仅显示前 10 条」数据面；恰上限零截断界值）。块级隔离渲染结构 = rig 缺口 §7 | #4 |

### C86 块级引用与嵌入（spec §9 行 195；DESIGN §4 + OQ3 代理裁定）

| EARS 条款 | 测试用例 | 文件 |
|---|---|---|
| ①[[note#anchor]] 解析为块锚并内联嵌入目标片段（围栏与行内代码排除，口径沿 wiki-refs） | 命中解析（首 # 分段 + 两段 trim + 无 # 零提取笔记级域边界）；围栏排除（FENCE_RE 状态机 + 闭围栏恢复）；行内代码排除（maskInlineCode 镜像）；![[ 前缀排除；同文多标记独立；片段 = 锚标题节（含锚标题本身/更深级不截断/至文档尾两形态）；标题体系 h1-h6（Setext 同口径）；同名锚歧义首个匹配（大纲 OQ1 同口径）；递归深度 1 硬限（片段内标记 depthLimited + 文本保留）；别名 [[x#y\|别名]] 零提取（C-9）。三态分流：embed（noteId+fragment）/ missing-anchor / missing-note | #5 |
| ②锚点不存在呈未解析弱化态（点击创建纪律扩展至块级） | missing-anchor（noteId 保留跳笔记零定位 + fragment 缺省——C-10 锚级创建不做执行口径）；missing-note（createTitle = 笔记标题段不含 #锚——既有 kbunresolved 全文创建口径修正面）。弱化样式（--wiki-unresolved 虚线）= rig 面缺口 §7 | #5 |
| ③思源同步块锚退化纯文本并披露（OQ3 代理裁定口径） | 零转换绿守护（toSiyuanMarkdown [[note#anchor]] 字节级原样 + issues 零条目——当前即绿激活；思源侧 [[...]] 非块嵌入语义 = 纯文本显示天然成立 §4.9）；披露面 C-6 主案/备选架构域未定（缺口 §7）；transformWikiLinks 笔记级路径零污染守护（[[标题]] kbnote:// 与 [[幽灵]] kbunresolved:// 既有口径不变——块锚扩展不污染笔记级双链） | #5 |

### C108 模板斜杠命令与变量增强（spec §9 行 196；DESIGN §5）

| EARS 条款 | 测试用例 | 文件 |
|---|---|---|
| ①键入「/」唤起斜杠菜单（既有模板集+搜索过滤）+ 选中即插入渲染 {{date}}/{{title}}/{{time}} + 光标落位 | 行首触发判定（C-11 首个非空白位/前导空白容忍/初开空过滤词/行中零触发三防误触样本/跨行零触发/单点判定边缘登记）；过滤（空词全集原序/关键词双组命中/无匹配双组空/fuzzyRank 同口径/端到端链路）；插入渲染链（触发「/」移除 + ctx 透传渲染 + cursorOffset 码点合成 0+4=4/14/astral 判别 2）；文内行首插入（首行+剩余零覆盖） | #6 |
| ②插入语义不覆盖既有内容 + 命名经 template-name 共享模块清洗 | 旧内容字节级保全（三形态：行首/文内/空 body）；sanitizeTemplateFileName 同源守护（非法字符/空白折叠/60 码点/空名抛错——绿守护激活；插入面零命名面新增 §5.2）；既有模板零回归（BUILTIN_TEMPLATES 3 套常量面 + applyPlaceholders 未知 {{xxx}} 原样——绿守护激活） | #6 |
| ③命令面板同步暴露「从模板插入」双入口动作 | template.insert 源码守护（id + label「从模板插入」逐字 + keywords distinctive 枚斜杠/slash + 头注批 2 增量行惯例）；开合信号源（模块级发布订阅三先例同族）= 组件面 rig 缺口 §7 | #6 |
| Esc 序表插位（spec §7 设计纪律 + DESIGN §5.9/§10） | slashMenu 组末插位源码守护（shortcut-table.ts token 登记 + tagColorPicker 邻接面；四处同步义务①②本守护承载，③overlayOpen 零改动 = shortcuts.test 受保护邻接，④DESIGN §10 摘录自证）——任务书「转义」面口径解释见 D-4 | #6 |

### 批次级通用（spec §9 批次级 + DESIGN §0/§6.4）

| 守护面 | 用例 | 状态 |
|---|---|---|
| 受保护基线零弱化（102 文件全绿实测 + batch1-contract-guards 三重守护延续） | 本轮全量实跑复核（§1/§2） | 绿 |
| 新增命令动作 ≤3/批（view.calendar #1 + view.database #3 + template.insert #6 分布守护；36→39 顶格） | 3 源码守护 | 预期红（Phase 3 落地） |
| 推送频道总数 7 条不变 | 批 2 零新增推送频道（prefs:setViewState 为请求-响应 invoke 频道非推送——batch1 #9 守护面零碰撞） | 绿（延续） |
| prefs:setViewState 新频道契约（值/KbApi/载荷/preload/handlers） | #2 两例源码守护 | 预期红 |

## 5. 红绿状态表（Phase 3 转绿责任表初版——逐迭代归属预排）

绿 = 当前即绿的前向守护（Phase 3 施工须保持绿——破坏即回归）；红 = 红相位预期红（Phase 3 落地转绿）；收集失败 = 模块未建（模块落地后用例参与红绿）。施工序预排依据：spec §2 锁定 + DESIGN §0（C85 → C84 → C87 → C86 → C108 + icon 治理搭载并行线）。

| 迭代（预排） | 归属特性 | 转绿责任（施工域） | 对应用例 |
|---|---|---|---|
| iter-1 | C85 日历视图 | 前端：renderer/lib/calendar-view.ts 建件（buildMonthGrid/projectDayNotes/shiftMonth——夹具算术对照 #1 头注）+ ItemList 日历分支 + 分段控件；主进程：PrefsService viewState 字段/setViewState + prefs:setViewState 频道接线（ipc.ts/preload/ipc-handlers）+ commands.ts view.calendar 动作与头注增量行 | #1 ×12 + #2 ×8 |
| iter-2 | C84 数据库视图 | 前端：renderer/lib/database-view.ts 建件（列派生/看板分组/媒体计数/applyInlineEdit——validateAttrValue 同源闸接线 note:update 语义）+ ItemList 数据库分支 + view.database 动作 | #3 ×14 |
| iter-3 | C87 文内查询块 | 全栈：shared/query-block.ts 建件（extractQueryBlocks/runQueryBlock/QUERY_BLOCK_RESULT_LIMIT——C-5 cap 值可校则夹具随动）+ QueryBlock 组件渲染编排（索引路径 kb.search + filterHitsBySyntax） | #4 ×11 |
| iter-4 | C86 块级引用与嵌入 | 全栈：**落位分歧架构域施工前裁定（spec §5 wiki-refs vs DESIGN §4.1 wiki-links——D-1 改址纪律）**；块锚扩展建件（extractBlockAnchors/resolveBlockAnchor）+ 三态分流渲染（transformWikiLinks 扩展/块级拆分）+ C-6 披露面钩子（若涉同步引擎测试面变更走授权通道） | #5 ×16 |
| iter-5 | C108 模板斜杠 | 前端：templates.ts 扩展（findSlashTrigger/filterSlashTemplates/applyTemplateInsert——落位提案 D-1）+ 斜杠菜单组件 + 开合信号源 + template.insert 动作 + Esc 序表 slashMenu 四处同步 | #6 ×14 |
| 治理搭载线（并行） | icon 批 2 长尾清零（C110 续） | 前端/架构：icon-paths.ts 12 名 + 拆分预案触发（≤300 硬上限——C-15）+ 豁免登记册 8 条退役 + 扫描区扩展 + 17→29 名 + 待办框 U+2611/U+2610 迁移（C-20 裁定，编排者中转② RESOLVED 闭环）——icon-governance.test 受控更新走编排者授权 | 批 1 #1 受控更新面（非本批新增用例） |

**受控更新碰撞面登记（编排者授权通道——既有测试零触碰纪律之例外流程，批 1「八文件受控修改授权链」先例同族）**：

| 碰撞面 | 触发条件 | 先例/依据 |
|---|---|---|
| bulk-pdf-plan.test.ts 命令计数 36→39 | iter-1/2/5 三动作落地 | 33→34→35→36 三例在册惯例（DESIGN §6.4 预评估） |
| prefs-service.test.ts 严格 toEqual 六处（L63/81/106/121/307/350） | viewState 定义型默认字段入 PrefsData/emptyPrefs（toEqual 对额外定义键严格） | 批 1 八文件受控授权链 |
| batch1-contract-guards.test.ts PREFS_VERSION=2 钉死断言 | 设计裁定 2→3 bump（spec §6 vs 先例字段只增不 bump 两读——D-3） | 同上；#2 夹具版本无关化已消解大部分碰撞 |
| icon-governance.test.ts 登记册退役 + 扫描区扩展 + 29 名 | 治理搭载线落地 | DESIGN §6.1/附录 B-1 |
| media-player.test.ts 源码子串断言（L24-30「四件齐」案——U+23EA/U+23E9 字形代理串 toContain） | 字形调用点迁移 × 源码子串断言守护（iter-1g icon 迁移碰撞——**碰撞表盲区，施工中发现补登**）；裁定 = 案 a 授权两字符串受控更新（编排者 2026-12-24——迁移强制面四源一致不可回退；「四件齐」意图经 Icon 元素面保全，kb-media-bar/kb-media-speed/resume-overlay 三断言 + 快退/快进 10 秒文案逐字零变更） | 教训入表：**字形调用点迁移前必 grep 测试面 readFile+toContain 代理串**（源码级结构断言先例面——iter-1g ITERATION-NOTES §3.1 全论证 + §12 编排者授权第五受控点登记；批 3+ 触媒体面可援引） |
| ipc-contract.test.ts | **预期零触碰**——通用断言（preload 全覆盖/handlers 注册/频道值唯一）自动入网新频道；专属钉由 #2 新守护承载 | 批 1 #5/#9 纪律（spec §5「断言同步」经新文件承载） |
| wiki-links.test.ts / siyuan-convert.test.ts / siyuan-sync-engine.test.ts | **预期零触碰**——wiki-links 扩展零冲突面实测（无 [[x#y]] 用例）；C87/C86 思源面 = 零转换纪律 + 纯函数守护；C-6 披露面若引擎接线涉测试变更走授权 | 本计划 §3 落位说明 |

红相位 typecheck 口径（延续批 1 纪律）：静态 import 未建模块/未建导出产生 TS2307/TS2305 属预期红噪声；TS2339（既有模块新面）与 TS7006（错误类型传播派生——D-6）同族登记；**不得以删测试/去 import/弱化断言方式消除**（测试完整性反作弊门第 1/2 类）。转绿判定：Phase 3 各迭代建件后 typecheck 噪声自然清除 + 对应用例转绿（批 1「typecheck 8−7 自然清除」纪律族）。

## 6. 反作弊自检结论（测试完整性纪律五项 + 批 2 增量）

1. **无空洞断言**：75 例全数行为/结构/精确值断言——零 expect(true) 形态、零仅快照断言。撰写期自查修正五类（登记披露——均口径修正非断言弱化，红相位登记即终态）：①消息串单引号嵌套语法 ×2（esbuild 实跑拦截——database-view/template-slash）；②renderer 三层 __tests__ → shared 导入深度 ×3（daily-note.test 先例对照 '../../../shared/types'）；③触发 cursor 偏移 ×3（桌面复核 E:/tool=7、3/4=3、看 /用法=5）；④多块 lineIndex 6→8（逐行桌面验算）；⑤recent 读齐断言（load 零剪枝口径——prefs-service 源实读）。
2. **非快照 Only**：零 toMatchSnapshot——全部行为断言/结构断言/精确值断言（月格 dateStamp 精确、errorKind 枚举、形状键集深钉、码点偏移精确值、字节级原样全等）。
3. **错误/边界/超时分支穷尽**：边界——500/501 码点、1e15/1e15+1 数值域、60 码点限长、31 天月 6 行、闰年 28/29、跨年三向、时区判别样本、cap 10/12 恰界、零命中、库全空、月格 5×7/6×7、递归深度 1、50 字符键界外形态；错误族——空值标记 ×6、控制字符、固定列拒绝、新键拒绝、rowId 防御、非法视图值回落、频道未接线守护；时序——串行化收敛（Promise.all 双写终值）、落盘读回一致。
4. **断言 ↔ EARS 1:1**：§4 映射表逐条款对齐（C85①②③/C84①②/C87①②③/C86①②③/C108①②③ + Esc 序表面全覆盖，EARS 无反向缺项）；测试侧超出 EARS 的增补（看板分组/深度 1/别名不支持/C-10 口径/形状锁等）均标注设计出处（DESIGN §x/C-n）。
5. **可追溯命名**：describe 一律「特性 ID + 契约出处」前缀（C85/C84/C87/C86/C108/批 2）；it 标题含场景与断言意图；断言消息含中文场景 + 设计条款引用（禁空洞文案——逐条含「为什么」）。
6. **同义反复填充**：零「重复实现逻辑」式断言；C87 oracle 等价断言为复用证明的独立自证（shared 纯函数单一来源 vs 查询块消费面——防假绿/假红的面界定自证，非产品逻辑复述）；六模式扫描自跑零命中（6 测试文件 1347 行 + 本计划 200 行新内容面全查——emoji 主正则/紫粉渐变 hex/弹跳缓动/硬编码色值/Lorem/块注释 glob 字面量六模式，含注释面）。

**批 1 纪律继承清单（执行记录——任务书指令四项）**：

- **夹具一致性互检**（批 1 两枚同根因教训固化）：六文件头注各设「夹具互检披露」节——互斥胜负断言面逐文件盘点 disjoint 验证：#2 合法往返 vs 非法回落（不相交输入 + 现值=默认两读等价裁定）；#1 isToday 唯一 vs 今日他月零标记（两 anchor 夹具独立）+ 同日/邻日目标日互斥；#3 合法/非法/固定列/新键四族夹具 disjoint；#4 错误态 vs 合法查询 vs cap 夹具零交集；#5 三态标题/锚键空间互斥 + 深度 1 独立节；#6 合法插入 vs 触发 null 夹具 disjoint + 过滤关键词命中面定算（周报双组命中）。红相位登记后零矛盾显形（33 红全数溯源未建面——互检纪律执行有效）。
- **夹具算术披露**（分数=Tokenizer 实算先例体例沿用）：每文件头注「夹具算术披露」节——批 2 适配面 = 日历星期/月长/行数/trailing 格、时区 ISO 交叉验证、值边界（1e15/500 码点/控制字符常量实算）、码点合成算术（0+4=4/14/astral 2）、触发偏移、多块行号——全部 node 实跑验算后落夹具（修正 4 处后定稿）。相关评分类 token 算术面批 2 零适用（五特性无 related 评分——披露于各头注）。
- **零分词链接目标技巧**：适用性裁定 = **本批不适用**（技巧适用面 = C88 族相关评分 token 维度污染隔离；批 2 五特性零评分断言面——C86 标题解析为 trim 全等精确匹配零 token 参与、C87 hits score 恒 0、C85/C84/C108 无 token 维度）——各文件头注如实披露「不适用」判定，非遗漏。
- **预期红机制延续**：TS2307/TS2305/TS2339 未建面红 = 预期噪声禁删禁弱化；红台账 = 33 红 + 37 收集失败侧 + typecheck 64（§2 全谱系登记）；转绿责任表 §5 初版逐迭代预排在先。

## 7. 已知缺口披露（需 rig 人工/Phase 4 e2e 验证的面 + 设计待定项）

### 7.1 视觉/交互面归 rig（无 jsdom——渲染层断言为源码级结构断言，仓库先例）

| 缺口 | 验证途径 |
|---|---|
| C85 视觉走查（月格 grid/今天 accent 浅染/dot 色值/选中态/960px 月格容纳/当日分区滚动/暗色双底/键盘 roving 方向键） | rig 双档截图 + DESIGN 附录 B 走查清单 1 |
| C84 视觉走查（sticky 标题列/横滚/密度档行高/hover affordance/编辑态输入族/看板列横滚/960px） | rig 走查清单 2 |
| C87 视觉走查（查询块与正文视觉区分 squint test/cap 弱文本/错误态/加载轻文本/960px 阅读列） | rig 走查清单 3 |
| C86 视觉走查（三态明暗双底/嵌入容器与正文及查询块形态区分/960px） | rig 走查清单 4 |
| C108 视觉走查（浮层形态/z 45 阶梯/入场动效两档/高亮浅染/键盘全路径实测——触发/流转/选择/Esc） | rig 走查清单 5 |
| C85 点日期两段式同屏交互 + EmptyState 引导按钮行为（C-3 非今日日期创建每日笔记动作语义待架构锁定——dailyNoteTitle 日期参数化变体建议在册） | rig + 架构域施工前锁定 |
| C84 行内编辑 IPC 接线（note:update 全量 custom + mtime 乐观锁 + CONFLICT 族）+ 看板卡点击 + 排序控件隐藏 | rig + Phase 4 e2e |
| C87 索引路径编排（textTokens → kb.search + filterHitsBySyntax 异步加载态「正在检索…」）——纯函数面仅纯操作符路径 | rig/e2e（spec §12 人工走查） |
| C86 块级拆分渲染/组件层拦截（嵌入容器组件面 + 点击 openNoteAndLocate 定位）——纯函数面仅解析/分流/片段 | rig/e2e |
| C108 菜单开合信号源（模块级发布订阅）+ keydown 拦截 + textarea 焦点保持族 + template:list 拉取面 | rig + Phase 4 e2e |

### 7.2 设计待定项（Phase 2 设计轮/架构域裁定——本批夹具未钉面，登记透明）

| # | 待定项 | 归属 |
|---|---|---|
| 1 | 空查询围栏（```query 空内容）语义：全命中 vs 错误态 | C87 设计轮 |
| 2 | 未闭合 query 围栏语义；info string 大小写口径（本案钉 'query' 精确） | C87 设计轮 |
| 3 | 锚文本含 # 的切分口径（首 # 分 vs 全配——DESIGN §4.4「零转义语法首版登记」边界） | C86 设计轮 |
| 4 | 重名标题歧义块锚态（ambiguousTitles 同族字面保留 vs missing-note 路由——宁缺勿错两读） | C86 设计轮 |
| 5 | depthLimited 形态（布尔 vs 深度计数）；setViewState 部分合并 vs 整体替换；写路径非法值「回落 vs 保持现值」两读（#2 夹具已做观测等价设计） | C85/C84 架构域 |
| 6 | C84 空单元格读法（并集列 × 行无该键可否写值——#3 it13 未钉）；tags join 分隔符（全角提案）；custom 列内排序算法；媒体计数去重口径 | C84 设计轮 |
| 7 | C108 无 {{cursor}} 模板落位语义；单点判定 '/a/b' 边缘口径（组件状态机面承载） | C108 设计轮 |
| 8 | C85 month 表示（1-12 提案）；当日投影排序（输入序保持提案）；C86 落位分歧（spec §5 wiki-refs vs DESIGN §4.1 wiki-links）施工前裁定 | C85/C86 架构域 |
| 9 | C87/C86 思源披露面主案（状态栏一次性）vs 备选（容器 title）——C-6 架构师裁定归属 | C87/C86 架构域 |

### 7.3 台账补登两项（任务书指令——批 1 交接在册项）

| 项 | 补登裁定 |
|---|---|
| C83-③ EmptyState 引导条款（test-report §7.3/advisory #9：spec §9 C83 四条款之一「无自定义属性时属性面板呈 EmptyState 引导」实现已落地但无自动化映射） | **诚实披露归视觉面**：批 2 不新增用例（理由：C83 为批 1 特性面——批 1 九测试文件受保护零编辑纪律下无落位；实现侧 NoteAttributesSection 真空态 EmptyState 已在册，自动化映射缺口维持 rig 视觉走查面核验（test-report §7.3 建议归口：编排者台账补登 + rig 走查）——本行即台账补登完成记录 |
| 种子文件名分隔符变体口径（iter-2 §3-2 advisory / test-report §6-1：backup-scheduler.test.ts snapStamp 产出逐段连字符变体 yyyyMMdd-HH-mm-ss-SSS vs history-service tsStamp 产物 yyyyMMdd-HHmmss-SSS——头注自称「ENTRY_RE 同口径」名不副实；ENTRY_RE 实需 \d{8}-\d{6}-\d{3}） | **口径登记 + 本批不统一**：批 2 五特性（C85/C84/C87/C86/C108）零 history 面触碰（.kbmeta/history 快照面与五特性零交集）——任务书「批 2 若涉 history 面则统一」条件未触发；backup-scheduler.test.ts 为批 1 受保护面（零编辑）；实现侧宽提取双兼容现状（parseStampMs 取 __ 前段剔分隔符留数字——判定语义不变）维持。统一动作登记在册，归后续涉 history 面迭代编排者调度（受控更新通道） |

## 8. 契约口径与决策记录

- **D-1（API 契约来源与落位改址纪律）**：契约源 = spec §9 EARS（任务书指令）+ DESIGN.md 设计侧口径（编排者中转③）；模块落位/API 签名为 QA 提案面（C87 shared/query-block.ts 系 spec §5 锁定；C86 wiki-links.ts 系 DESIGN §4.1 提案——与 spec §5 分歧在案归架构域；C85/C84 renderer/lib 新模块与 C108 templates.ts 扩展系提案）。设计锁定/架构裁定冲突时断言机械改址改名、语义零改动（批 1 D-1 全量重写先例纪律）。
- **D-2（C87 语法载体）**：编排者预裁定 = query info-string 围栏（C-4 设计师提案锁定 + 中转①在案）——#4 夹具全数对齐（```query/~~~query 变体/非 query info 零识别）。
- **D-3（PREFS_VERSION 两读）**：spec §6「2→3 读齐迁移」vs 代码库先例「v2 字段只增不 bump」（C46/C47/C55/iter50-post5 四例）——#2 全部断言版本无关化（normalize 行为面），v2 形状读齐夹具兼作 bump 路线的迁移分支回归防线；碰撞面（batch1-contract-guards 钉死断言 + prefs-service.test 六处严格 toEqual）登记 §5 受控更新表。
- **D-4（C108「转义」面口径解释）**：任务书 aspects「变量展开/转义/既有模板零回归」之「转义」——EARS/DESIGN 无独立变量转义语法条款，按双读覆盖：①Esc 序表插位纪律（§5.9/§10——#6 it14 slashMenu 守护）；②未知 {{xxx}} 占位符原样保留零吞（#6 it11 绿守护）。若设计轮裁定引入反斜杠字面转义语法（\\{{date}} 族）→ 设计锁定后补夹具（登记 §7.2 面）。
- **D-5（绿守护休眠侧）**：#3/#4 内既有面绿守护位于收集失败侧文件——红相位不跑、Phase 3 建件后激活（本批新立登记口径；批 1 无先例——批 1 绿守护均置可收集文件）。
- **D-6（TS7006 派生噪声）**：红相位 typecheck 64 条中 36 条 TS7006 = TS2307/TS2305 错误类型传播之回调参数隐式 any 派生（strict/noImplicitAny 面）——随模块建件自然清除（iter-5「typecheck 8−7 自然清除」纪律族）；批 1 计数较小系其代码形态未触发派生面（非规则差异）；禁以删 import/弱化消除（反作弊门第 1/2 类）。Phase 3 iter-1 转绿时复核：建件后 TS7006 应全数清除——残留即测试侧类型缺陷（届时修正属测试域合法编辑）。
- **D-7（分文件跑口径）**：全量单次通过（12.64s 未超时无需分文件）；分文件跑用于红绿状态解析与失败原因归堆（node 解析日志，临时产物落 os.tmpdir 不入仓）。

## 9. RoleVerdict 证据锚点（见交付消息）

测试产物：§3 清单 6 文件 / 75 用例（行数与 SHA256 见交付消息）；台账：§1 基线实测 / §2 红相位全景 / §4 EARS 映射 / §5 转绿责任表初版；自检：§6（五项 + 批 1 纪律继承清单四项执行记录）；缺口：§7（rig 面十行 + 设计待定九项 + 台账补登两项）；决策：§8（D-1..D-7）。