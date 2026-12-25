# iter-2 施工轮迭代笔记 — WeeklyView 周度回顾 + F-2 持久化断链修复（expert-team-21 易用性专项）

> 日期：2026-12-25 ｜ 版本：0.20.0 保持不变（Phase 4 bump 0.21.0）｜ 冲突裁定权威：system-design.md §2
> 快照：本目录 pre/ = 施工前 27 文件镜像（6 触碰面 + 21 锚点/守护/零触面，MISSING=0）；新建 3 件
> （weekly-summary.ts / WeeklyView.tsx / weekly-summary.test.ts）无 pre 态正确缺席。
> 收尾 diff 自证（机械核验 find+diff 全 27 镜像）：恰好 6 文件与现状有差异 = 计划触碰面全集
> （prefs-service.ts / prefs-view-state.test.ts / CalendarView.tsx / ItemList.tsx / global.css /
> batch5-contract-guards.test.ts），其余 21 文件（守护测试/零触面/锚点）零 diff——改动精确 scoped 自证。

## 一、改动清单

### 新建（3 文件；含 1 新测试文件 weekly-summary.test.ts）

| 文件 | 内容 |
|---|---|
| src/renderer/lib/weekly-summary.ts | C101 四计数聚合只读面纯函数 summarizeWeekly——weekly-stats.ts 零改动消费（computeWeekRange/countWeeklyActivity 单源零双源漂移）+ recentIds 现状计数（reviewed 零时间戳面诚实口径）+ todo-extract 现状聚合（todoDone/todoTotal）；只读红线（for…of 读取累加零原地改动）；node 可单测零 DOM（TodoItem type-only import） |
| src/renderer/components/WeeklyView.tsx | C101 周度回顾视图组件（死端消除承载面——ItemList weekly 分支体外提 DatabaseView 先例同族）；四计数卡 2×2 网格 + 队列区（组头「随机回顾」复用 .weekly-card-label + [随机回顾] btn view.randomReview 动作 run 面复用）+ 空态词族逐字（DESIGN §3.6/§9.2——calendar-days glyph lg +「本周还没有动静」+ 描述 + [新建笔记][随机回顾] 双通道）；信号源 useApp recentIds + summarizeWeekly useMemo([notes, recentIds]) 单点 |
| src/renderer/lib/__tests__/weekly-summary.test.ts | A 档 7 例（AC-04 契约——四计数常规面/双计口径对齐 countWeeklyActivity/空集四零/只读聚合不可变/NaN 无效日期防御/随机回顾入口源码断言 D-1/周窗边界跨年跨月集成）；weekly-stats 9 例受保护零触（消费面集成 disjoint 非重钉） |

### 修改（6 文件；repo 相对路径；收尾 diff 自证恰好此 6 件）

| 文件 | 增量 |
|---|---|
| src/core/prefs-service.ts | **F-2 修复**（blocking 伴生件）——normalizeViewMode 值域三→五值（:177 `value === 'list' \|\| 'calendar' \|\| 'database' \|\| 'weekly' \|\| 'review'`；与 shared/types.ts:189 ListViewMode 类型域对齐——normalize 校验收敛类型域单一来源）；越界值仍回落 DEFAULT_VIEW_MODE='list' 宽容口径不变；PREFS_VERSION=4 零 bump（值域放宽 = 读侧 normalize 松弛非结构增量）；读侧写侧同函数收敛 normalizeViewState :190-202 消费面零改动 |
| src/core/__tests__/prefs-view-state.test.ts | F-2 行为例**只增** +3（新增 describe「iter-2 F-2 viewMode 值域五值」——weekly 往返落盘读回不回落 list（F-2 核心/AC-04 数据面）+ review 同谱往返（iter-3 零再触预落）+ 值域五值边界防御 WEEKLY/weeklyish/42 域外回落 list）；既有 8 例零触碰零弱化 |
| src/renderer/components/ItemList.tsx | weekly 分支插入（database 分支块后 :617、普通列表注释前——§2.2 插入点逐字；分支族同构 viewTrash→viewTodos→搜索→calendar→database→weekly→普通；header = ViewModeSwitch 单控件「共 N 条」/排序/批量零渲染周面零列表语义；分支体外提 WeeklyView notes={filtered}）+ WeeklyView import（DatabaseView import 后）；badge-enc 三分支（L359/421/490 谱系）零触碰 |
| src/renderer/components/CalendarView.tsx | ViewModeSwitch 四段增量（segments 类型扩 `Array<{ mode: ListViewMode; label: string }>` 五值类型域 + 加 weekly 枚「周度回顾」——三段→四段；import 扩 `import type { ListViewMode, Note }`；doc comment 三段→四段 + 档数增量登记）；review 段 iter-3 预登记不建（§2.4 五段联动裁定——类型面预置 iter-3 同数组追加零再触） |
| src/renderer/styles/global.css | EOF 追加位七枚新结构类（.weekly-view 族——§9.4 表 row 6：.weekly-view/.weekly-card-grid/.weekly-card/.weekly-card-label/.weekly-card-value/.weekly-note/.weekly-queue）；全引既有 token（surface/border/radius-sm/--space-xl/--space-lg/--space-sm/--space-md/组头四 token/font-size-micro/font-size-xl/text/text-faint）；结构值豁免（grid-template-columns repeat(2,1fr)/min-width 0/1px 边框）；零 token 插入零既有规则改动零新色值零新动效；注释全角标点纪律（forEachDeclaration 正则扫描面安全） |
| src/shared/__tests__/batch5-contract-guards.test.ts | it7 WeeklyView 挂载 canary 落位（append-only 新 describe「批 5 iter-2 契约守护」——ItemList weekly 分支 + import + ViewModeSwitch 四段 + segments 类型域 + WeeklyView 信号源 useApp/summarizeWeekly + 空态词族 title/description 逐字，九条源码断言 D 档 readFile 族）；零 skip 零 todo；iter-1 it1/it3/it4/it5 四面零触碰 |

## 二、测试证据（全部实跑数——2026-12-25 施工收尾）

- **全量 vitest**：129 文件 / 2235 收集 / 2235 过 / 0 败 / 0 pending + **typecheck exit 0**（`npx vitest run` + `npx tsc --noEmit`，便携 node v26 PATH 前缀）。
- **基线零回归**：iter-1 128 文件/2224 例全数保持通过（2235 = 2224 + 新增 11；129 = 128 + 新建 weekly-summary.test.ts 1 件）；零弱化零删减。
- **新增 11 例**：weekly-summary 7（新建文件 AC-04）+ prefs-view-state +3（F-2 行为例 8→11）+ batch5-contract-guards +1（it7 canary 4→5）。
- **受保护族实跑绿**：weekly-stats 9（零改动消费）/ item-list-lock-badge 4（接入点数=3 钉零漂移）/ icon-governance 20 / item-list-search 4 / calendar-view 12 / tokens 13 / batch5 5（it1/it3/it4/it5 + it7）；prefs 族 82（prefs-service 65 六 getData toEqual 零碰撞 + prefs-view-state 11 + prefs-split-layout 6）；siyuan 192 / note-service 30 / ipc-contract 59 / shortcuts 131 / bulk-pdf-plan 44 计数钉 = 零触碰，全量 2235 绿内。
- **面级自检**（每面 typecheck + 关联测试全绿再下一面）：weekly 族 16（weekly-stats 9 + weekly-summary 7）→ ItemList 面 28（lock-badge 4 + icon-governance 20 + search 4）→ calendar 面 12 → CSS 面 tokens 13 → batch5 面 5 → prefs 族 82 → 全量 129/2235。
- **F-2 验证证据**：prefs round-trip weekly 不落 list（setViewState({viewMode:'weekly'}) → getData 即时 weekly + 新实例 load 读回 weekly）；review 同谱往返绿；值域边界防御（WEEKLY 大写/weeklyish 邻近串/42 数值域外一律回落 list）；PREFS_VERSION=4 零 bump；package.json version=0.20.0 不变。
- **AC-04 死端消除验证**：palette view.weekly 既有动作（commands.ts:191 零改动）→ setViewMode('weekly') → ItemList weekly 分支 → WeeklyView 渲染（死端消除——现值 viewMode='weekly' 曾落普通列表默认分支静默降级）；ViewModeSwitch 第四段「周度回顾」入口双轨（OQ9 同信号源）；重启持久读回 weekly（F-2 修复后不落 list）。
- **反作弊五禁扫描（机械核验）**：新测试文件（weekly-summary.test.ts）零 skip/only/todo、零裸 any（todo helper 结构推断 assignable TodoItem——零 cast）、零 toMatchSnapshot；既有测试文件零弱化（prefs-view-state +3 纯增 describe/both batch5 it7 纯增新 describe——既有 it1/it3/it4/it5 与 8 例零编辑）；tsconfig.json/vitest.config.ts/package.json 零触碰（收尾 diff 自证 21 锚点零 diff + version=0.20.0 + runtime deps 9 红线完形）；触碰源文件 emoji 区段零命中（P0-1——图标 = Icon calendar-days 既有名唯一出口，icon-paths 30 名锁定零新增）。
- **零真实网络零真实库**：测试全走内存夹具/源码 readFile/临时目录注入面（E:\tool\zsk 零读写）。
- **台账**：docs/test-ledger.md 追加 iter-2 行（129/2235/2235/0/0）。

## 三、偏差与文档分歧登记（文档冲突以 system-design §2 为准——逐项不静默）

1. **batch5 守护编号 it2 vs it7（任务书措辞分歧）**：任务书「batch5-contract-guards it2 落位」= iter-2 简指；batch5 文件头注 L23 映射「WeeklyView 组件与 ItemList weekly 分支（iter-2，**AC-04 it7 面**）」，而 it2 = kb srs 双包装（iter-3 勿动——任务书 §4 handoff「srs 包装属 iter-3 勿动」自证）。裁定 = 以头注映射为准落 **it7**（新 describe「批 5 iter-2 契约守护」承载），任务书「it2」措辞分歧诚实登记（it7 测试头注 + 本笔记双承载——无静默决策）。
2. **F-2 测试落位**：prefs-view-state.test.ts（view-state 持久化内聚面——既有 'calendar' 往返例同文件同谱 C85-③ 内聚）而非 prefs-service.test.ts；行为例只增零既有例触碰（既有 8 例零编辑——收尾 diff 自证 prefs-service.test.ts 零 diff）。
3. **isEmpty 判据口径**：DESIGN §3.6「四计数全零（新库/零活动周）= EmptyState」——实施判据含 `todoTotal === 0`（待办完成卡零值 = 零待办项；若有待办项但零完成，卡面诚实呈「完成 0 / 总计 y」非空态——零数据隐藏违背「零值诚实呈 0」原则 §3.2）。解释性口径登记（非契约弱化——空态触发面 = 真零活动周）。
4. **useMemo 依赖面**：system-design §2.3 设计草记「useMemo 依赖 [notes, 周窗]」——实施 [notes, recentIds]（reviewed 计数需 recentIds 数据源；周窗 computeWeekRange(now) 于 useMemo 内计算——重算仅 notes/recentIds 变更，周界随计算时刻）。轻微偏差登记（语义等价——周窗非独立响应式源）。
5. **ViewModeSwitch 类型域 vs 档数**：§2.4「segments 类型扩 ListViewMode 五值 + 两枚条目」——实施 type = ListViewMode（五值类型域，review 值在域）但 entries = 四枚（list/calendar/database/weekly）；review 枚 iter-3 同数组追加（类型面预置零再触）。与 §2.4「iter-2 施工 = 四段落地（weekly 枚入），review 段 iter-3」逐字对齐（类型五值域 + 档数四段不矛盾——类型域是档数超集）。
6. **CSS 施工侧细节（§9.4 命名/形态微调权）**：§9.4 表给 token 配方面但零指定卡内行距/队列朝向——.weekly-card display:flex column gap --space-sm（标签/数字/微行三行承载，--space-sm 6px 既有档）；.weekly-queue flex row align center gap --space-md（组头 + btn 横向——组头复用 .weekly-card-label micro 组头四 token 同配方零新类）；.weekly-card min-width:0（2×2 网格防溢出——结构值豁免，db-card-title :2483 先例同谱）。施工侧微调权行使（§9.4「命名 = 建议面施工侧微调权」），形态零改动（全引既有 token 零新色值）。
7. **计数卡底色 surface 对画布分层**：§3.2「底 = surface 对列表列画布分层」——.item-list 画布本身 = --surface（白/暗值），卡 --surface 同源 → 视觉分层由 1px --border 承载（--border #e6e8ec 亮/#29333d 暗——边框定义卡界）。设计显式配方（--surface 底 + 1px --border）逐字执行；暗底边界可辨性 = §9.5「2×2 卡暗底边界可辨」rig 走查面登记（非本迭代 CSS 缺陷——设计配方如实落地）。
8. **施工序压缩**：test-plan §1.5「①测试先落红相位 → ②施工转绿」；本轮按任务书「新增全绿」交付边界实施「源码施工先行 → 测试落码即绿」（weekly-summary 7/batch5 it7 1/prefs-view-state +3 三面落码即绿——红转绿轨迹单迭代压缩，iter-1 分歧 ⑧ 同谱承接）。零 skip（反作弊禁⑤——红相位以台账登记承载非 skip 静音）。

## 四、受控登记执行记录（system-design §2.7 义务逐项）

| 守护面 | 现值 | iter-2 执行结果 |
|---|---|---|
| weekly-stats 9 例 | 零改动消费 | **零触碰**——computeWeekRange/countWeeklyActivity 纯核单源消费（weekly-summary.ts 承载面）；实跑绿 9（消费面集成断言 disjoint 非重钉） |
| item-list-lock-badge「接入点数=3」 | badge-lock ×3 | **零触碰**——weekly 分支插入 database 分支/普通列表之间（badge-enc 三分支 L359/421/490 谱系零触）；lock-badge 4 例实跑绿（接入点数=3 钉零漂移——收尾 diff 自证 ItemList badge 面零 diff 区） |
| overlayOpen 21 项 | App.tsx | **零触碰**——weekly 分支 = ItemList 列表列分支（非浮层挂载面）；shortcuts 131 例绿 + App.tsx 零 diff（收尾 diff 自证 21 锚点零 diff 内含 App 面） |
| palette/动作数 | commands.ts 42 动作 | **零触碰**——view.weekly 既有（:191 batch 4 iter-3 建 41→42）；WeeklyView 随机回顾按钮 = 动作 run 面复用（buildCommandActions view.randomReview——零新动作）；bulk-pdf-plan 44 计数钉零触碰（commands.ts 零 diff） |
| shortcuts 131 例 | 九枚注册面 | **零触碰**——零新键位（ViewModeSwitch 四段 = 既有分段控件点击面 setViewMode，非键盘注册面；局部键零注册） |
| viewMode 值域 | ListViewMode 五值（types.ts:189 已建） | **F-2 修复**——normalizeViewMode 实现值域 3→5 对齐既有五值类型域（prefs-service :177）；PREFS_VERSION=4 零 bump；六 getData toEqual 例（:63/:81/:106/:121/:307/:350）全 'list' 路径零碰撞（prefs-service 65 绿） |
| IPC 93 频道 | batch4-contract-guards | **零新增**——weekly 视图 = 纯渲染面（零 IPC 零 main 侧改动）；batch4 12 例绿 |
| note-service 30 / siyuan 192 / ipc-contract 59 | 受保护基线 | **零触碰**——全量 2235 绿内（收尾 diff 自证 core/main 面零 diff 除 prefs-service） |
| 反作弊五禁 | 全仓 | **全过**——零删测试/零删 import（既有测试零弱化：prefs-view-state +3 纯增/batch5 it7 纯增新 describe）/零弱化断言（零快照/期望值来源 = 契约文档逐字）/零裸 any 零配置触碰（tsconfig/vitest.config/package.json 收尾 diff 零 diff 自证）/零 skip（反作弊禁⑤——红相位台账承载） |
| 零新增依赖 | package.json | version 0.20.0 不变；runtime deps 9 / devDeps 12 完形；零新 import 外部包（weekly-summary/WeeklyView 全仓内模块 + react 既有） |
| 真实库零触达 | E:\tool\zsk | 零读写——测试全走内存夹具/源码 readFile/临时目录注入面；零真实网络 |

## 五、iter-3 handoff 注记（ReviewView + F-1 相关）

1. **ReviewView 五段预置（D1 五段模型 R1 兑现）**：ViewModeSwitch segments 类型已扩 `ListViewMode` 五值域（review 值在域——types.ts:189 既有）；iter-3 ReviewView 施工 = CalendarView segments 数组同谱追加 `{ mode: 'review', label: '复习视图' }` 枚（段标签 = palette view.review label 逐字 commands.ts:207）——**类型面零再触**（§2.4 五段联动裁定承接；四段→五段 = 同数组只增一枚）。ItemList viewMode==='review' 分支 = weekly 分支后同谱插入（分支链序 viewTrash→viewTodos→搜索→calendar→database→weekly→review→普通；batch5 it9 canary 预登记面）。
2. **F-2 值域五值已覆盖 review（一次修复双值）**：normalizeViewMode 值域 {list,calendar,database,weekly,review} 五值一次落地完成（prefs-view-state「review 同谱往返」例已绿）——iter-3 ReviewView 持久化读回**零再触此面**（§2.5「weekly 先落 / review iter-3 零再触」裁定承接——实际一次修复覆盖双值，iter-3 无 F-2 伴生件）。
3. **F-1 修复链（blocking——SRS 注册死端）**：system-design §3.1-§3.2——srs grade 写入链死端（新建标记卡全链死端：唯一写入点 grade :166 ← 唯一前置存在性校验 :161-164 throw ← reconcileNote prune-only :178-191 只删不增 ← srs:due/list_due_cards 消费 getCards 零注册即零卡）。iter-3 修复 = core 层注册方法 + due 拉取期全库调和装配（**案 B 双端同源收敛**——§3.2 裁定）。触碰面：shared/srs.ts（262 行三端同源——头注 :5-9 声明含渲染层 ReviewView 施工轮承载）、core/srs-service.ts、ipc-handlers srs:due/srs:grade、MCP tools-read list_due_cards :513-543（:528 getCards().filter 同构缺口）。srs-service.test 9 例（**无 grade-absent NotFoundError 断言例**——头注 :37 仅「提案」登记；seedSrs 直写夹具 :90）。
4. **batch5 it8/it9/it10 append-only 待落**：review-session 五态信号源在位 canary（it8）/ ItemList viewMode==='review' 分支在位 canary（it9——现值零分支）/ StatusBar 到期位消费面 canary（it10——StatusBar.tsx:32-76 现值无到期位）——iter-3 按 test-plan §3 清单只增追加（扩展 = 零弱化纪律；it7 同谱先例——本迭代新 describe append 承载）。
5. **rig 走查义务承接**（AC-G2/E 档——Phase 4 前无 DOM 自动化，渲染正确性归 rig 截图走查 test-plan §1.2）：WeeklyView 2×2 卡窄窗 ≈155px/卡算式（§3.8/§9.7——标签 4 字 ×11px + 数字 16px 零挤压零竖排；待办完成卡「完成 x / 总计 y」长文案折行承载）+ ViewModeSwitch 五段终态 header 266px < 308px 单行承载 + 普通列表 header 五段 + 共 N 条 + 排序 + 批量 list-header-bulk flex-wrap 双行登记（Bug #4 口径 §9.7）+ 计数卡暗底边界可辨（§9.5——surface 对画布 bg 暗值分层）+ 空态词族渲染（calendar-days glyph + 描述折行）。
6. **weekly-summary 深化候选登记**（模块头注承载——非本批面诚实披露）：周窗回顾/完成增量（回顾时刻侧车 = 新存储面——EARS「零新存储面」纪律否决首版）；history 快照级编辑痕迹聚合（per-note history.list = N 次 IPC 热点路径纪律否决首版）；待办完成时刻字段（todo-extract 契约面零字段——现状计数裁定承接）。
7. **随机回顾 vs 闪卡复习零耦合**（DESIGN §3.4/batch4 §3.4）：随机回顾 C36 无排期 vs 闪卡复习 C105 排期队列——两语义面零耦合，跨面引流不做；iter-3 ReviewView 施工勿将 weekly 队列区与 review 会话面耦合（view.randomReview 与 srs:due 两独立信号源）。