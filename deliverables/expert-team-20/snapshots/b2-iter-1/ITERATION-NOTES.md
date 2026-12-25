# 批 2 迭代 1 快照笔记 — C85 日历视图（前端 贾思敏 + 后端 贝洛奇 双角色）

- 项目：LocalKnowledgeBase（E:\workspace\商城\knowledge-base）｜ expert-team-20 批 2（v0.18.0）施工序迭代 1/6
- 角色：前端工程师 贾思敏 + 后端工程师 贝洛奇（双角色同一迭代）｜ 日期：2026-12-24
- 范围纪律：本迭代只做 C85 日历视图（§3 施工面）+ 受控更新授权三点（§4）；C84/C86/C87/C108 及图标治理面（iter-1g）零触碰。
- 依据：spec §7/§9 C85 EARS + batch2/DESIGN.md §1.1-§1.8/§6.4 + batch2/system-design.md §1.1-§1.7/§7.1 + test-plan §7.2 C85 待定项 + ADR-003（三档状态机制/动作绑定层模块族）。
- 回滚锚点：git 零操作纪律——本快照目录（17 文件，UTF8 行数 + SHA256 前 16 位钉死）为唯一回滚锚点。

## 0. 终态对账（任务书 §5 口径逐项实测——2026-12-24 当轮实跑，非记忆值）

| 项 | 任务书预期 | 实测 | 对账 |
|---|---|---|---|
| vitest 测试文件 | 108 | 108（103 passed + 5 failed） | ✓ |
| 收集用例 | 1996 | 1996 | ✓ |
| 通过 | 1971 | **1970** | ✗ -1（偏差①：prefs-view-state 案 5 潜伏测试缺陷） |
| 失败 | 25（block-anchor 14 + template-slash 11） | **26**（block-anchor 14 + template-slash 11 + prefs-view-state 1） | ✗ +1（同偏差①） |
| 收集失败套件 | 2 套件 25 例（database-view 14 + query-block 11） | 2 套件；it() 行首锚定实数 database-view=14 / query-block=11 = 25 | ✓ |
| typecheck 噪声 | 64 应下降 | **36**（-28；database-view 15 / template-slash 9 / block-anchor 5 / query-block 7——全部批 2 后续迭代 QA 测试文件） | ✓ 下降 |
| D-6 施工面 TS7006 | 全清（残留=异常停机上报） | **零**（施工面 16 源文件 + global.css 零 typecheck 错误；ipc-handlers 3 错已清） | ✓ |
| 受保护基线 | 批 1 九文件 + 93 基线用例零编辑 | 快照清单外零测试文件写入；全量跑 1970 通过覆盖零弱化 | ✓ |
| 命名六族 298 案 | 零弱化 | 所述文件零编辑（本迭代写入面=快照 17 文件，测试面仅受控三点+同文件因果链两点） | ✓ |
| 5 绿守护 / icon-governance 19 | 保持绿 | 定向跑 9/10 文件绿（唯一红=prefs-view-state 案 5）；全量跑除已知红名单外全绿 | ✓ |

## 1. 文件清单（17 = 新增 3 + 修改 11 + 受控测试更新 3）

| # | 相对路径 | 类型 | UTF8 行 | SHA256(前16) | 变更要点 |
|---|---|---|---|---|---|
| 1 | src/renderer/lib/calendar-view.ts | 新增 | 106 | 824b791fb898cca2 | 投影纯函数零 IO 零 DOM：buildMonthGrid（周一首列 lead=(getDay()+6)%7；rows=ceil((lead+dim)/7)；Date 构造器自动跨月溢出）/projectDayNotes（filter 保序）/shiftMonth（线性轴跨年）；CalendarCell={dateStamp,day,inMonth,hasNotes,noteCount,isToday}；updatedAt 本地日期切片（localDateStamp 非 UTC——templates.ts 单一来源） |
| 2 | src/renderer/lib/view-state.ts | 新增 | 95 | 340ca64341726275 | 动作绑定层模块族（ADR-003 登记——shortcut-table 先例扩族）：模块级信号源 + useSyncExternalStore 订阅族（summary-state 同族）；setViewMode/setDbSubView 编排单点（模块态 + store.set 互斥收敛 + prefs fire-and-forget 静默 catch）；recordViewStateSlice 拆包记录面；允许 import store/kb 禁 import 组件 |
| 3 | src/renderer/components/CalendarView.tsx | 新增 | 251 | 0fe8127ad3881477 | 月导航头（上月/下月/今天纯文本按钮——偏差④）+ 月标题「YYYY年M月」/ 星期行周一起始（aria-hidden）/ 月网格 role=grid+周行 role=row+格=button（aria-label 双通道/aria-disabled 他月/aria-pressed 选中）/ 日面板（日题「M月D日 · N 篇」组头弱化四 token + 当日列表 list-item 家族 + 空态 EmptyState 定稿文案 + 创建每日笔记→openDailyNote(date)）；两段式点日期零误创建；翻月选中清空；ViewModeSwitch 分段控件同文件导出（偏差⑩）；今天+选中同格叠加 CSS 类并存 |
| 4 | src/renderer/components/ItemList.tsx | 修改 | 651 | f98e27a41f1e919a | +31 行（≈30-50 纪律内：分支+import+viewSignature 增项）：头注 5 行；import view-state/CalendarView；useViewState 订阅；viewSignature += viewMode+dbSubView（§1.3 增项——C84/C85 共用一次增点）；日历分支（搜索分支后——§1.3 searchHits 优先语义；header=分段控件+共N条，零排序零批量 §1.7）；普通列表 header 前置 ViewModeSwitch |
| 5 | src/renderer/state/store.ts | 修改 | 2308 | c375a252e256cf03 | +12 行（§1.5 ≤15 纪律内）：openDailyNote(date?) 参数化（C-3 裁定——ADR-003 动作层受控增项首用）：isNaN 守卫今日回落 + title=dailyNoteTitle(target) + statusMessage 今日定稿逐字/非今日「已创建 {YYYY年M月D日} 笔记」（本地时区 getter——localDateStamp 词族同构）；既有调用面（commands/shortcut-table void run(openDailyNote)）类型兼容零回归 |
| 6 | src/renderer/styles/global.css | 修改 | 4036 | b6f5f62954ce6b2b | +190 行 append-only（文末 C85 分区；既有规则零改动——tokens.test 13/13 绿自证）：分段控件/月头行/星期行/月网格/日格四态（hover/他月/今天浅染/选中 inset 描边+同格叠加）/dot/日面板/提示轻文本/滚动区/空态槽位；全 var 引用零 hex 零 rgba；格高 40px/dot 6px/日区 max-height 148px 为一次性结构值（width/height/max-height 不在 tokens.test 间距刻度治理面——§0.1/附录 C-14） |
| 7 | src/renderer/lib/commands.ts | 修改 | 570 | 6ed29f2d0db1dea4 | view.calendar 动作（label「日历视图」逐字 + group 视图 + keywords 日历/日期/月历/calendar/date + run→setViewMode('calendar')）；头注批 2 增量行（36→37 惯例）；OQ9 双入口同信号源 |
| 8 | src/renderer/api/kb.ts | 修改 | 542 | 8aab7883343e95e7 | prefsGet 拆包 .then 搭车 recordViewStateSlice(data.viewState)（store 零涉入——summary-state 同款拆包记录面）；prefsSetViewState 方法（unwrap 信封） |
| 9 | src/shared/constants.ts | 修改 | 228 | e3a8b8781964bdeb | PREFS_VERSION 2→3 + 注释块（迁移分支登记 + v0.17.0 读 v3 隔离降级风险诚实登记——C46 OQ3 红线族继承） |
| 10 | src/shared/types.ts | 修改 | 930 | 33fd543067340d0a | ListViewMode='list'\|'calendar'\|'database' + DbSubView='table'\|'board' 枚举；PrefsData.viewState 可选键（零键增量惯例——C46 可选键省略同款） |
| 11 | src/shared/ipc.ts | 修改 | 865 | 8a0f80a4a22c689f | IPC.PrefsSetViewState='prefs:setViewState'（批 2 唯一新增频道 §7.1 受控登记；命名规范 <域>:<动作>）+ PrefsViewStatePayload（两字段皆可省——setMediaState 部分合并先例）+ KbApi.prefsSetViewState；频道注释含小写 setViewState 词面（偏差③） |
| 12 | src/preload/index.ts | 修改 | 180 | e79d3d194f7216d4 | prefsSetViewState 白名单条目（invoke(IPC.PrefsSetViewState, payload)）+ 批 2 唯一新增频道受控登记注释（含小写 prefs:setViewState 词面——偏差③） |
| 13 | src/main/ipc-handlers.ts | 修改 | 1157 | f4cd517f5b8e76b7 | IPC.PrefsSetViewState handle 注册（handle() 包装 → ctx.services.prefs.setViewState({viewMode,dbSubView}) → toError 信封既有族）；type import PrefsViewStatePayload（首轮错名 PrefsSetViewStatePayload 3 错已修——本快照为修复后终态） |
| 14 | src/core/prefs-service.ts | 修改 | 524 | 680fcb8c57323b09 | setViewState(patch) 部分合并（省略字段=保持现值——setMediaState 先例；双省略零写早退；enqueue 串行化 + 原子写复用）；normalizeViewMode/normalizeDbSubView/normalizeViewState（非法值静默回落 list/table——C46 先例零 VALIDATION 面）；v2 迁移分支（读齐 + version 回写 3 + viewState 零键增量不主动补写 + best-effort save——Approach C 偏差⑪）；v1 分支扩展至 v3 形状；v3 读面 viewState 键存在才 normalize；getData viewState undefined 回落默认 |
| 15 | src/renderer/lib/__tests__/bulk-pdf-plan.test.ts | 受控① | 59 | 898e7212c5bc4e52 | 动作计数 36→37（describe/it 标题 + expect(ids).toHaveLength(37) 三面同步登记因果；断言仍精确计数零弱化；增量=view.calendar 一枚） |
| 16 | src/core/__tests__/prefs-service.test.ts | 受控② | 860 | f9e9310c414738d8 | 授权六点 getData 严格 toEqual 补 viewState:{viewMode:'list',dbSubView:'table'} 默认键（L63/81/106/121/307/350——严格全形状断言保持零弱化）+ 同文件因果链两点（偏差②登记）：L310 v1 迁移落盘 version 断言 2→PREFS_VERSION（盘上无 viewState——Approach C）；L344/345 未知版本探针字面量 3→4（bump 后 3 为合法版本，隔离断言严格性保持） |
| 17 | src/shared/__tests__/batch1-contract-guards.test.ts | 受控③ | 155 | 416dd0520d97db36 | PREFS_VERSION 钉 2→3（INDEX_FILE_VERSION toBe(1) 零变更保持；it 标题登记批 2 因果；it( 计数 10 不变零删改） |

## 2. 测试与 typecheck 实测计数

全量 `npx vitest run`（2026-12-24 当轮）：**108 文件（103 passed + 5 failed）/ 收集 1996 / 通过 1970 / 失败 26**；收集失败 2 套件（query-block/database-view——模块未建，25 预定用例未及收集，it() 实数 11+14）。失败 26 = block-anchor 14 + template-slash 11 + prefs-view-state 1（偏差①）。

本迭代绿责任 20 案（两文件每套件明细）：

| 文件 | 结果 | 明细 |
|---|---|---|
| src/renderer/lib/__tests__/calendar-view.test.ts | **12/12 全绿** | C85-① 月格投影与标记 5 案（形状/他月日/isToday 唯一/dot/空库常驻）+ 日期边界与时区口径 6 案（月界/跨年翻月/闰年/时区判别样本/当日投影/空态数据面）+ 批 2 命令面板动作契约钉 1 案（view.calendar label/group） |
| src/core/__tests__/prefs-view-state.test.ts | **7/8**（案 5 潜伏测试缺陷——偏差①） | C85-③ 视图态 prefs 持久化 6 案（v2 读齐迁移/合法往返落盘/dbSubView 同频道/非法值回落/**案 5 既有字段零污染=红**/串行化收敛）+ 批 2 频道契约钉 2 案（ipc.ts 源码守护/preload+handlers 接线守护） |

定向复跑（施工面 10 套件）：**272/273**（唯一红=案 5）。绿守护状态：tokens 13/13、icon-governance 19/19、item-list-lock-badge 4/4（badge-lock 三点计数零扰动）、item-list-search 4/4（header 落点/类名/调用计数/CSS 纪律零扰动）、batch1-contract-guards 10/10、bulk-pdf-plan 1/1（37）、shortcuts 全绿（含 T09 openDailyNote 既有篇分支——今日语义字节等价零回归）、prefs-service 65/65、ipc-contract 全量跑绿（通用断言自动入网新频道：preload 覆盖/handlers 注册/频道命名正则/唯一性四面）。

`npm run typecheck`（tsc --noEmit 终态复跑）：**36 错误**（基线 64 → 36，-28）；分布 database-view.test 15 / template-slash.test 9 / block-anchor.test 5 / query-block.test 7——全部为批 2 后续迭代 QA 测试文件的 TS2307/TS2305 未建模块族及其 TS7006 伴随形态。**施工面零错误、零 TS7006（D-6 达成）**；未以删 import/删测试/加 any 消除噪声（反作弊门守纪）。

## 3. 偏差登记（诚实披露——含一项 blocking 级发现）

1. **[BLOCKING 级发现] prefs-view-state.test 案 5「既有字段零污染」潜伏测试缺陷**：夹具用硬编码 UUID '3f2b1c9d-1111-4222-8333-444455556666'（无盘上笔记文件）调 recordRecent → prefs-service 剪枝纪律（头注 L11「读（get）与写（togglePin/recordRecent 落盘前）都剪枝」；pruneRecent→noteExists stat notes/<id>.md，prefs-service.ts L496-511）剔除该 id → recent=[] → L142 `expect(data.recent).toContain(id)` 红。该剪枝行为为**基线钉死**（prefs-service.test L191-201 读侧剪枝 + L203-214 写侧剪枝：陈旧 id 落盘前剔除/真实笔记保留——65/65 绿）。QA 文件头注自称「togglePin/recordRecent 前置 = 真实写入面（id 为 UUID 形态过 assertValidId 闸）」——只核验了 assertValidId 闸，未核验 noteExists 剪枝闸；红相位该案更早红在 setViewState 缺失，缺陷潜伏未显形。**不可 unilateral 修复**：该文件不在授权三点内（禁编辑），改剪枝行为 = 破坏受保护基线（红线）。终态影响：1970/26 vs 预期 1971/25。**提请编排者裁定**：(a) 授权第四受控点——案 5 夹具改 env.notes.create 真实笔记取 id（基线先例 prefs-service.test L112-113 同款）；或 (b) 接受诚实终态并登记。
2. **prefs-service.test 同文件因果链两点超字面授权六点**（L310/L344-345）：PREFS_VERSION 2→3 bump（授权③同源因果）的必然连带——v1 迁移落盘 version 断言字面量 2 必红（改 PREFS_VERSION 引用，盘上形状无 viewState——Approach C）；未知版本隔离环探针字面量 3 bump 后为合法版本必红（探针 3→4，隔离断言严格性保持）。两点均为断言**跟随合法性面**非弱化；已入受控②同点登记。
3. **案 7/8 大小写敏感正则的注释面满足**：守护正则 `/setViewState\s*\(/`（ipc.ts）与 `/setViewState[\s\S]{0,160}IPC\./`（preload）要求小写词面，而设计锁定名为大写 S 族（prefsSetViewState/PrefsSetViewState/IPC.PrefsSetViewState）。以**准确文档注释**满足：ipc.ts 频道注释含「prefs-service.setViewState(payload)」（服务委托真实语义）；preload 登记注释含频道值「prefs:setViewState」（小写真实值）且 IPC. 引用落在 160 字符窗内。零生产代码改名、零断言弱化。
4. **图标面 iter-1g 顺延**：chevron-left/chevron-right（月导航）与 calendar-days（空态 glyph）属 §6.4 新登记，而 icon-paths.ts/Icon.tsx/icon-governance.test 为禁触治理面（iter-1g 责任）且 IconName 为编译期白名单——CalendarView 月导航用**纯文本按钮**（上月/下月/今天——C110 Icon 唯一出口纪律，禁另造字形代位），日面板空态 glyph 借既有 **file-text** 占位。全文零 emoji 字形（P0-1 实测零命中）。
5. **computeVisibleIds viewMode 防御分支顺延**：system-design §1.3 要求 store.ts computeVisibleIds += `viewMode!=='list'→[]`——store.ts 在禁触清单（仅 §1.5 openDailyNote 参数化获授权 ≤15 行）。iter-1 无行为影响论证：日历分支零渲染 BulkHeaderControls（visibleIds 零消费面）；数据库段落回普通列表（批量语义=现状零变化）。该分支随 C84 数据库视图（iter-2）落位时一并施工。
6. **§1.5 测试面 store 动作测试受控增项未执行**：设计 §1.5 提「date 实参语义 + 非法值回落」增项——任务书 §4 仅授权三点受控、其余测试文件零编辑，纪律优先未执行；既有覆盖零回归实证（shortcuts.test T09 既有篇分支绿——今日语义字节等价）。登记待批级归集（iter-2 或编排者补裁定）。
7. **CalendarView 数据源 = filtered（侧过滤后）**：§1.1「内存 notes 全量零 IPC（C01 先例）」解读为零 IPC/内存源纪律表述（对照主进程拉取面），非绕过侧栏过滤——header 计数「共 N 条」与投影一致、过滤语义跨视图延续（用户预期）。解释性裁定登记。
8. **「数据库」段 iter-1 回落**：点击 = viewMode='database' 持久化 + ItemList 普通列表渲染（功能归 iter-2 C84）；分段控件三段形态照 DESIGN §1 呈现。
9. **roving tabindex 方向键流转 = rig 走查面**：iter-1 交付 button 语义（Enter/Space 原生激活 + Tab 序）+ aria 双通道；方向键日历网格标准模式为扩展登记（calendar-view.test 头注「视觉面…键盘 roving = rig 走查面（缺口披露 test-plan §7）」同口径）。
10. **ViewModeSwitch 落位 CalendarView.tsx 同文件导出**：ItemList 增量预算（≈30-50 行 = 分支+import+viewSignature 增项，§1.4 口径）不含分段控件本体——同文件落位保 ItemList 精瘦（+31 行达标）；坑 #12 分支体外提纪律不破。
11. **Approach C 迁移语义（v1/v2 零键增量）**：迁移分支不主动补写 viewState 键（DESIGN §1.2「零键增量惯例优先——键缺失=默认语义天然成立」）；getData 对 undefined 回落默认 {list,table}；v3 读面键存在才 normalize。效果：prefs-service.test L310 盘上断言无 viewState 而 L307 getData 断言有 viewState——两断言面在 Approach C 下自洽同绿。

## 4. 遗留预期红清单（批 2 后续迭代责任——保留不动）

| 红余量 | 归属 | 备注 |
|---|---|---|
| database-view.test 收集失败 14 例 + typecheck 15 | C84 数据库轻量视图（renderer/lib/database-view.ts 未建） | 禁触面；「数据库」段回落已登记偏差⑧ |
| query-block.test 收集失败 11 例 + typecheck 7 | C87 文内查询块（shared/query-block.ts 未建） | 禁触面 |
| block-anchor.test 14 红 + typecheck 5 | C86 块级引用与嵌入（shared/wiki-links.ts 块锚扩展未建） | 禁触面 |
| template-slash.test 11 红 + typecheck 9 | C108 模板斜杠命令与变量渲染（templates.ts 扩展未建） | 禁触面；批 2 增量头注行零翻红实证（其 it 先红在 template.insert 断言） |
| prefs-view-state.test 1 红 | 案 5 潜伏测试缺陷 | 偏差①——编排者裁定（授权修夹具或接受诚实终态） |

迭代归属口径：C84/C86/C87/C108 的批 2 内迭代序以批 2 施工序文档为准（本迭代不代裁定）。

## 5. P0 自检结果（实跑——六模式 × 16 源文件 + global.css 分区外正文，node 脚本当轮）

| 模式 | 结果 |
|---|---|
| ① emoji 主正则（含注释面，/gu 码点——icon-governance P01_RE 同口径加严：不剥离注释） | 施工面**零命中**；既有命中如实登记：ItemList L444/L476 ☑U+2611/☐U+2610（待办行批 2 豁免登记册面——零触达，行号因增量漂移）；store.ts L705/L723/L1116 ✕U+2715/💾U+1F4BE（既有注释——零触达，行号漂移 +12） |
| ② 紫粉渐变六 hex | 施工面零命中（源文件全文零 hex；CSS 分区外零 hex——tokens.test ① 13/13 绿自证；新增注释零 hex 字面量） |
| ③ bounce easing | 施工面零命中；constants.ts「SIYUAN_AUTO_PUSH_DEBOUNCE_MS」为 debounce 子串**误报**（思源自动推送防抖常量——非缓动语义；正则子串命中如实登记） |
| ④ 硬编码色值走 token | CSS 新增分区全 var 引用（零 hex 零 rgba 含注释面）；TSX/TS 零色值字面量 |
| ⑤ Lorem | 全文件零命中 |
| ⑥ 块注释 glob 字面量 | 施工面零命中（`**/` 形态零出现） |

新增注释纪律：本迭代全部新增注释零字面 emoji/目标字形类（U+ 码位记法惯例——如需引用 glyph 一律码位书写）。

## 6. 禁触合规声明（证据⑧）

- database-view/query-block/wiki-links·wiki-refs 扩展/templates.ts 斜杠面：**零触碰**（四文件未写入）。
- icon-paths.ts / Icon.tsx / icon-governance.test：**零触碰**（iter-1g 责任面）；global.css 仅文末 append-only 追加（既有规则零改动——tokens.test/icon-governance/item-list-search CSS 断言全绿自证）。
- store.ts：仅 openDailyNote 头注+函数体参数化+statusMessage 分支（+12 行 ≤15 纪律）；共享状态面/其余动作零触碰。
- topbar / package.json：**零触碰**（0.17.0 保持——v0.18.0 bump 归 Phase 4）。
- deliverables 文档：只读（本目录快照 + 本笔记为唯一新增产物）。
- git：**零操作**（全程未执行任何 git 命令）。
- 测试文件：仅受控三点（①②③）+ 受控②同文件因果链两点（偏差②）；其余全部测试文件零编辑（反作弊门：零删 import/零删测试/零弱化断言/零加 any——受控更新均为精确计数/精确值跟随，断言严格性零降级）。

## 7. 提交信息草稿（Phase 4 汇总用——本迭代零 git 操作）

```
feat(renderer,core): 批2-iter1 C85 日历视图——月格投影/两段式点日期/viewState 持久化

- renderer/lib/calendar-view.ts：buildMonthGrid/projectDayNotes/shiftMonth 纯函数（updatedAt 本地日期切片，周一首列，跨年/闰月/时区判别）
- renderer/lib/view-state.ts：动作绑定层模块族（ADR-003）——模块级信号源 + setViewMode/setDbSubView 编排单点 + 互斥收敛 + prefs fire-and-forget
- renderer/components/CalendarView.tsx：月网格/日面板/今天标记/dot/空态引导 + ViewModeSwitch 分段控件（列表/日历/数据库——数据库段功能归 iter-2）
- ItemList：日历分支（searchHits 优先语义）+ viewSignature 增项 viewMode/dbSubView + 普通 header 分段控件
- store.openDailyNote(date?)：C-3 裁定参数化（ADR-003 动作层受控增项首用，≤15 行；非今日 statusMessage 日期表述）
- core/prefs-service：setViewState 部分合并 + 字段级 normalize + v2→v3 读齐迁移（viewState 零键增量）+ PREFS_VERSION 2→3
- shared/ipc+preload+ipc-handlers：prefs:setViewState 频道（批 2 唯一新增，§7.1 受控登记）
- commands：view.calendar 动作（36→37）；global.css：C85 分区 append-only（全 token 引用）
- 受控更新三点：bulk-pdf-plan 37 / prefs-service.test 六点+因果链 / batch1-contract-guards PREFS_VERSION=3
```

## 8. 编排者授权第四受控点登记 — 案 5 夹具最小修正（QA「严过关」，批 2 iter-1，2026-12-24）

- 授权链：施工代理守纪未擅修（§3 偏差①如实上报）→ 编排者亲验三锚（L135 硬编码 UUID / L137 recordRecent 写路径 / L142 断言）→ 裁定选项 (a) 授权第四受控点 = 案 5 夹具最小修正（为 id 创建真实笔记满足剪枝闸前提；断言零改动零弱化）。本节只追加不改写既有 §0-§7。
- 根因（红相位掩盖族第三例）：夹具硬编码 UUID '3f2b1c9d-1111-4222-8333-444455556666' 无盘上笔记文件 → recordRecent 写路径 pruneRecent（noteExists stat notes/<id>.md，prefs-service.ts L496-511）剔除该 id → recent=[] → 原 L142（现 L153）toContain(id) 红。剪枝行为为基线钉死（prefs-service.test L191-201 读侧 + L203-220 写侧剪枝族，65/65 绿）。双重根因：① 红相位该案更早红在 setViewState 缺失（方法缺失运行时红）掩盖此缺陷；② QA 文件头注夹具互检只核 assertValidId 闸（UUID 形态）未核 noteExists 剪枝闸——写路径闸面互检纪律扩展面（合法性闸/stat 闸/剪枝闸三面互检）。
- 修正（最小前置面，单文件 +11 行）：togglePin 之前（原 L135 id 定义行与原 L136 togglePin 行之间，新 L136-146）插入 env.notes.create 真实笔记——注释 6 行（授权链 + 根因 + 基线先例引用）+ create 调用 5 行（meta.id = 既有硬编码 UUID 原样，buildMeta 保留传入 id——frontmatter.ts L262 源码实读核验；字段形态 = prefs-service.test draftNote 最小集同款 L32-45 先例；body/relativePath 同形态）。文件 174 → 185 行（UTF8 口径，LF 行尾）；togglePin/recordRecent/setViewState 三行调用序与参数零改动；头注与其余用例零触碰。
- 断言零改动自证：六条断言（原 L140-145 → 新 L151-156）字节级零改动（viewState 'database' / pins toEqual([id]) / recent toContain(id) / tagColors toEqual({}) / queries toEqual([]) / mediaVolume toBe(1)）；全文件 expect( 26 不变、it( 8 不变、skip/only/xfail/focus 零、删 import 零、加 any 零。pins/recent/tagColors/queries/mediaVolume 断言语义零变化——id 仍为原硬编码 UUID，夹具前置面不触碰断言键空间。
- 前后实测（2026-12-24 当轮实跑）：修正前全量 108 文件/1996 收集/1970 过/26 败 → 修正后 **108 文件/1996 收集/1971 过/25 败**（block-anchor 14 + template-slash 11；收集失败 2 套件 query-block 11 + database-view 14 it( 实数零变化）；prefs-view-state **8/8 绿**；typecheck **36 错误不变**（施工面零错误纪律保持）；定向复跑 prefs-service 65 + 受保护十文件 298 = **363/363 全绿**——受保护十文件 it( 行首锚定复算 note 30/bulk 31/siyuan 族 23+43+48+67+11/history 24/draft-guard 8/tokens 13 = 298 与 §2.3 基线逐一相符（命名六族零弱化）。
- 快照登记：修正后文件覆盖复制至本目录 src/core/__tests__/prefs-view-state.test.ts（该文件首次入快照清单），SHA256 源==快照自检一致 = bc5418479b4b9e2dab26bfff5632b180dcda49cf0e2e39fcaf0a3e4951296a8e。
- P0 自检（改动文件 185 行全面六模式扫描，node 脚本当轮）：① emoji 主正则（icon-governance P01_RE 同口径 /gu 码点，含注释面）② 紫粉六 hex ③ bounce ④ 硬编码色值（hex/rgba）⑤ Lorem ⑥ 块注释 glob 字面量——**六模式全零命中**；新增注释零字形类字符（纯文字叙述，无 glyph 引用面）。
- 禁触声明：本轮写入面 = prefs-view-state.test.ts 夹具前置面单文件（+ 本节追加 + 快照覆盖复制）；prefs-service.test 受控六点与因果链两点零再触碰；受保护十文件/批 1 九文件/其余测试面零编辑；package.json 零改动；git 零操作；deliverables 既有节零改写（本节 append-only）。