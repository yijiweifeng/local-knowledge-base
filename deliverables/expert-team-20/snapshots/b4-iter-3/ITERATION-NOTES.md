# 批 4 迭代 3 快照笔记 — C101 周度回顾（weekly-stats.ts 只读聚合纯函数 + view.weekly palette 动作 41→42 + ListViewMode 值域扩展）

- 项目：LocalKnowledgeBase（E:\workspace\商城\knowledge-base）— expert-team-20 批 4（工作区收官 v0.20.0）Phase 3 施工序 · iter-3（C101 周度回顾）
- 角色：实施代理 ｜ 日期：2026-12-24
- 范围纪律：恰 4 文件（新建 1 + 源码修改 2 + 受控同步 1——足迹偏差登记 §4-①）零 stray；零新依赖（9 runtime 红线）/零新 IPC 频道/零新存储面（只读聚合 EARS 数据面）/store.ts 零触碰（ADR-003）/view-state.ts 零触碰（ListViewMode 类型流经 import 自动纳 'weekly'——setViewMode 入参类型自动扩展，iter-2 preload/kb.ts 类型流零改动同款自证）/prefs-service.ts 零触碰（normalizeViewMode 既有语义零触 §3.3）/weekly-stats.test.ts 只读零触碰（SHA 零漂移）/快照含源文件镜像（iter-1g/iter-2 教训承接）。
- 依据：批 4 架构师线 system-design.md §3 C101（L202-249——§3.1 现状锚点/§3.2 数据源边界裁定表/§3.3 视图设计 ListViewMode += 'weekly'/§3.4 EmptyState 接入/§3.5 EARS 映射/§3.6 明确不做）+ §6.7 议题⑦ palette 动作表（view.weekly 行定稿）+ QA 测试契约面两文件（weekly-stats.test.ts 9 例 + bulk-pdf-plan.test.ts 动作钉 41→42 受控）。
- 回滚锚点：本快照目录 src 三文件施工前镜像（SHA256 前 16：commands 8e6c912ba84c2a02 / bulk-pdf-plan f5d67fd574bca795 / types 952cfae5cb7c2226——node crypto 镜像/源双通道全等实证，b4i3-snapshot-verify.mjs）；weekly-stats.ts 施工前状态 = 不存在（新建件——回滚 = 删除该文件 + 三镜像回退 + types.ts L178 值域回退 'list'|'calendar'|'database' + commands.ts view.weekly 块删除 + bulk-pdf-plan 钉回退 41）。

## 0. 终态对账（任务书台账目标逐项实测——2026-12-24 当轮亲跑，非记忆值）

| 项 | 任务书预期 | 实测 | 对账 |
|---|---|---|---|
| vitest 收集用例 | 2166 | **2166** | ✓ |
| 通过 | 2157 | **2157** | ✓ |
| 失败 | 9 | **9**（全数 batch4-contract-guards it1-it9——srs/note 频道钉/频道总数/KbApi 接线/载荷类型/MCP 18 钉/思源 canary/NoteService 钩子/SRS_VERSION——iter-4/5 施工面「预期红：Phase 3 落地转绿」在册谱系，与 iter-2 终态逐项全等零新增） | ✓ |
| 测试文件 | 124 | **124**（120 passed / 1 failed[batch4-guards] / 3 收集失败——weekly-stats.test.ts 自收集失败套件转绿文件 +1：119→120 passed） | ✓ |
| 收集失败套件 | 4 → 3（weekly-stats 消解） | **3**（note-crypto/srs-service/srs——iter-4/5 施工面 RED-first 前置） | ✓ |
| 9 例转绿 | weekly-stats 9 | **9/9 全绿**（周界族 5 + 计数族 4——一次通过零返工 §3） | ✓ |
| palette 动作计数 | 41→42 受控（测试计数零改变） | **42**（bulk-pdf-plan 7/7 全绿——toHaveLength 钉受控同步；动作计数 +1 不改测试例数） | ✓ |
| typecheck | 10 错误或减少（weekly-stats TS2307 消解） | **9**（10−1：weekly-stats.test.ts TS2307×1 自然消解——建件兑现；view.weekly/ListViewMode 扩展零新错——类型流经 import 自动纳 'weekly'；余 9 = TS2307×3+TS7006×6 全归 iter-4/5 面） | ✓（减少态——登记 §4-②） |
| 足迹 | 2-3 文件预期零 stray | **恰 4 文件**（会话 mtime 窗口 09:01 核验：新建 1 + 源码修改 2 + 受控同步 1——types.ts 值域扩展 = §3.3 设计明文承载面非 stray §4-①；App.tsx/store.ts/view-state.ts/prefs-service.ts/preload/kb.ts 零出现） | ✓（零 stray——偏差登记 §4-①） |
| 零新增依赖 | 9 runtime 红线 | package.json 零触碰（mtime 2026-12-24T05:53Z 窗口外；weekly-stats.ts 零 import 外部依赖——纯 Date 算术 + 只读聚合） | ✓ |
| 零测试面触碰 | weekly-stats.test.ts 只读 | mtime 2026-12-24T08:22Z 窗口外零漂移实证；受控同步 1 文件（bulk-pdf-plan）= 预登记义务兑现（D6 裁定 §6.7） | ✓ |
| 快照 | b4-iter-3 含源文件镜像 | 三镜像 + SHA256 双通道全等 + 本笔记（iter-1g/iter-2 教训承接） | ✓ |
| 桌面推演 | 建议 b4i3-desksim.js | **12/12 PASS 0 FAIL**（周界族 7 + 计数族 5——TZ=Asia/Shanghai 周一锚定/跨年/跨月/半开边界实算；建件前执行纪律兑现；仓外 _scratch-b4 落位） | ✓ |
| 受控同步预登记 | bulk-pdf-plan toHaveLength 41→42（D6 裁定） | 兑现（describe 标题前插条目 + it 标题 + toHaveLength(42) + 行注释四点最小 diff；旧值 assertion 面零残留；测试例数零漂移 7/7） | ✓ |

## 1. 文件清单（恰 4 = 新建 1 + 修改 2 + 受控同步 1；行数 = split(/\r?\n/) 口径；SHA256 前 16 位 = 施工后终态）

| # | 相对路径 | 类型 | 行数（前→后） | SHA256(前16) | 变更要点 |
|---|---|---|---|---|---|
| 1 | src/renderer/lib/weekly-stats.ts | 新建 | —→109 | f5ba2d87d9db884d | C101 只读聚合纯函数面（§3.2 数据源边界裁定承载）：computeWeekRange(now)→WeekRange{start,end}（周一锚定 ISO 8601 周起/本地时区/半开区间——getDay 周日=0 回退 6 其余 day-1；本地构造器 new Date(y,m,d) 午夜锚定 + setDate 借位跨年/跨月 C85 纪律同族；start 含/end 不含 exclusive）+ countWeeklyActivity(notes,range)→WeeklyActivityCounts{created,updated}（createdAt/updatedAt ∈ [start,end) 周窗精确计数；重叠双计口径上周建本周改 = created 零 + updated 计；Date.parse NaN 防御宽松静默；for…of 只读零原地改动——入参深相等保持测试第 9 例钉死）+ 三类型导出（WeekRange/WeeklyActivityCounts/NoteActivityTimes——Note.meta.createdAt/updatedAt 同形扁平时间面，组件施工域映射 store.notes 至此）；签名 D-1 登记（§3 未锁定逐字签名 = 测试契约锁定形态语义零改动）；深化候选登记（history 快照聚合/周窗回顾增量/字数标签活跃日可视化 = batch 4+ 非本批面） |
| 2 | src/shared/types.ts | 修改 | 990→992（+2） | f7af5c877701b2af | ListViewMode 值域扩展 += 'weekly'（§3.3「值域扩展零 bump——§2.4 裁定面」逐字承载；头注增 C101 周度回顾视图条目——weekly 聚合纯函数面承载/WeeklyView 组件施工轮承载/只读聚合零新存储零新频道）；C85/C84 先例同构（view.calendar/view.database 各随动作扩值域）；字段级 normalize 非法值回落 list 既有语义零触（prefs-service.ts 零触碰——normalizeViewMode 现态零改动 §3.3） |
| 3 | src/renderer/lib/commands.ts | 修改 | 640→655（+15） | 36b94f75646ed627 | view.weekly palette 动作（§6.7 动作表定稿行——label 周度回顾/keywords 五枚['周度','回顾','周报','weekly','review']/group 视图/when 恒可见互斥收敛同族无守卫）；run = setViewMode('weekly')（与 list-header 分段控件同信号源 lib/view-state OQ9 双入口防行为分叉——view.calendar/view.database 先例同构；互斥收敛经 setViewMode 内 store.set({viewTrash:false,viewTodos:false}) view.trash 先例同族）；头注增量行一枚（批 4 iter-3 41→42 bulk-pdf-plan 计数守护随批受控更新）；动作块置 view.database 后（视图模式族邻位 calendar/database/weekly） |
| 4 | src/renderer/lib/__tests__/bulk-pdf-plan.test.ts | 受控同步 | 59→59（±0） | e16c83a719efd694 | 命令面板动作表计数钉 41→42（D6 裁定预登记义务——第三触发族体例 §6.7「describe 标题前插条目 + toHaveLength + 行注释」）：describe 标题前插「0.20.0 批 4 iter-3 C101 受控更新 41→42——view.weekly 周度回顾视图唯一增量」条目 + it 标题「= 41」→「= 42」+ 列表增「C101 周度回顾视图动作」+ toHaveLength(41)→(42) + 行注释更新（C109/C95/…/C82 先例同纪律——断言仍为精确计数零弱化）；测试例数零漂移（7/7）；头注历史叙事（0.15.0 批 4 C69 口径）零改写——批 2「头注不重写」先例同族 |

P0 自检：足迹 4 文件轻量扫描（emoji 代理对区 U+1F300-1FAFF/✓✗☑☐ 字形字面量/紫粉 hex 族 D946EF·F472B6·8B5CF6·7C3AED 等十枚/bounce-elastic cubic-bezier(0.68/sparkle·魔法棒/lorem）——4 文件全 CLEAN 零命中（b4i3-p0scan.mjs）。消费者涟漪自证：weekly-stats.ts 全 src 引用面 = weekly-stats.test.ts（契约面单点——仓外 scratch p0scan walk 实读核验）；ListViewMode 扩展消费面 = view-state.ts（setViewMode 入参类型流自动纳 'weekly' 零改动）/ItemList.tsx（viewMode 分支 if 比较零穷尽 switch——'weekly' 回落列表渲染）/CalendarView.tsx（ViewModeSwitch 分段控件硬编码 'list'|'calendar'|'database' 三段的字面量并集可赋值扩展并集零触）/computeVisibleIds（viewMode !== 'list' 防御分支 'weekly' 归零可见集——批量控件面 calendar/database 同款隐藏语义）；tsc 零新错实证（类型流无断点）。

## 2. 设计决策（设计面实读消费 + 裁定登记）

### 2.1 weekly-stats.ts 只读聚合纯函数面（§3.2 数据源边界裁定 + 测试契约权威）

- 模块落位锁定（§3 + 测试头注）：renderer/lib/weekly-stats.ts——聚合纯函数（输入 notes 时间面 → 输出计数对象；node 可单测零 DOM 依赖；spec L108「C100/C101 零 IPC 或只读复用」+ EARS L204「数据源全既有只读聚合」兑现）；
- 签名 D-1 登记（测试头注「§3 未锁定逐字签名 = 提案承载，施工轮锁定后机械改址语义零改动」）：computeWeekRange(now: Date) → WeekRange{start: Date; end: Date} + countWeeklyActivity(notes, range) → WeeklyActivityCounts{created, updated}——测试契约锁定形态（九例语义零改动）；
- 周界口径（测试契约锁定 + §3.1 本地日期算术先例）：周一锚定（ISO 8601 周起——getDay 周日=0 回退 6 天/周一=1 回退 0/周二…周六回退 1…5）+ 本地时区（new Date(y,m,d) 本地构造器午夜锚定——batch2 §1.4「本地日历算术只用本地构造器/getter + 时区纪律」同族口径，零 UTC 硬算）+ 半开区间 {start 含, end 不含}（end exclusive 判别力——周日 23:00 界内/下周一 00:30 界外夹具钉死）+ 跨年/跨月（setDate 负值/越界 Date 自动进位借位——C85 跨月纪律同族）；
- 计数口径（§3.2 数据源边界裁定「新增/编辑 = listAll createdAt/updatedAt 周窗精确」）：created = createdAt ∈ 周窗（本周新建）/updated = updatedAt ∈ 周窗（本周更新——重叠双计口径：上周建本周改 = created 零计 + updated 计；updatedAt = 最后更新时刻既有面）；getTime() 毫秒比较（start ≤ t < end）；
- 只读红线（EARS 数据面 + 测试第 9 例钉死）：for…of 读取 + 计数累加（filter 语义零原地改动——入参数组与元素深相等保持）；零写入零副作用；Date.parse NaN 防御（非法串零计入——normalizeViewMode 宽松静默同款纪律）；
- 职责边界（测试头注权威消解——避免双源耦合）：本模块承载周界计算 + 新增/编辑计数聚合 + 空集零计数安全面（countWeeklyActivity([]) → 双零 = EmptyState 接入的 weekly-stats 侧数据面安全）；「回顾计数/待办完成」数据源映射（prefs.recent 现状计数/todo-extract 现状聚合——§3.2 裁定表）与随机回顾队列入口接线（pickRandomNote 既有动作）= 组件施工域 + rig 走查（test-plan §7.1）非本模块面；EmptyState 组件体系 + 行动引导文案（createBlankNote/pickRandomNote 两既有动作）= rig 走查面（§3.4——四计数全零判据涉 recent/todo 组件域数据，weekly-stats 侧仅承载 created+updated 双零安全面）；
- 深化候选登记（§3.2 诚实披露——非本批面）：history 快照级编辑痕迹聚合（per-note history.list = N 次 IPC 热点路径纪律否决首版；主侧 .kbmeta/history readdir 聚合面预登记 batch 4+）；周窗回顾/完成增量（回顾时刻侧车 = 新存储面——EARS「零新存储面」纪律否决首版）；字数变化/标签分布/活跃日图表渲染（计数卡文本面定性 §3.6——可视化批 4+ 观察池）。

### 2.2 view.weekly palette 动作 + ListViewMode 值域扩展（§6.7 动作表 + §3.3 + C85/C84 先例）

- 动作定义（§6.7 定稿行 verbatim）：id view.weekly/label 周度回顾/keywords 五枚['周度','回顾','周报','weekly','review']/group 视图/when 恒可见（互斥收敛同族——无守卫，view.calendar/view.database 同款）；置 view.database 后（视图模式族邻位——list-header 分段控件四段序 列表/日历/数据库/周度 §3.3 同构）；
- run 接线 = setViewMode('weekly')（OQ9 双入口原则——与 list-header 分段控件同信号源 lib/view-state setViewMode 防行为分叉；view.calendar/view.database 先例同构；互斥收敛经 setViewMode 内 store.set({viewTrash:false,viewTodos:false}) view.trash 先例同族；§3.3 setViewMode 编排单点）；
- **ListViewMode 值域扩展 += 'weekly'（types.ts——§3.3 设计明文承载面）**：「视图模式扩展：shared/types.ts ListViewMode += 'weekly'（值域扩展零 bump——§2.4 裁定面）」逐字兑现；C85/C84 先例同构（view.calendar 随 'calendar' 扩值域/view.database 随 'database' 扩值域——每视图动作随值域扩展纪律）；零 bump 理由（§3.3）：'weekly' 仅 v0.20.0 写入旧版零消费——旧版读新值域文件不存在场景；
- **类型流零改动自证**：view-state.ts 零触碰（setViewMode(mode: ListViewMode) 入参类型经 import 自动纳 'weekly'——iter-2 preload/kb.ts payload 类型流零改动同款自证）；computeVisibleIds/ItemList/CalendarView 消费面零改动（if 比较/硬编码字面量并集可赋值扩展并集——tsc 零新错实证）；
- **持久化 normalize 延期登记（§3.3「字段级 normalize 非法值回落 list 既有语义零触」）**：prefs-service.ts normalizeViewMode 现态 {list,calendar,database} 零触碰（设计明文「既有语义零触」）——setViewMode('weekly') 会话内模块态生效（notify → 组件重渲染 viewMode='weekly'），prefs 写 fire-and-forget best-effort 经 normalizeViewMode 回落 'list'（周态跨重启不持久——首版渲染面 WeeklyView 组件延期 §2.3 故持久化缺口不可观测；WeeklyView 施工轮承载时 normalizeViewMode 值域同步候选登记 §9-2）；
- **动作表计数 41→42（D6 裁定预登记）**：bulk-pdf-plan 动作钉受控同步（§6.7「第三触发族体例——describe 标题前插条目 + toHaveLength + 行注释」）；批 4 palette 预算 = 3 枚 ≤3 纪律达标（view.split C99 iter-2 延期/view.weekly C101 本轮/view.review C105 iter-4——41→44 顶格 §6.7）；分组折叠评审不触发（≤3 条件未 met）。

### 2.3 集成面延期裁定（任务书「可选——若设计面要求」条件面——iter-1 §2.3/iter-2 §2.3 先例同构）

- **延期（施工轮 + rig 走查承载）**：WeeklyView.tsx 新组件（§3.3——三段计数卡区本周新增/本周编辑/最近回顾 + 待办完成区 x/y + 随机回顾行动按钮 + EmptyState 接入 §3.4）/ItemList viewMode==='weekly' 分支（坑 #12 分支体外提 CalendarView 先例——增量 ≤30-50 行纪律）/ViewModeSwitch 分段控件四段扩展（§3.3 960px 窄窗 flex-wrap 防御 + accent 配额 ≤2）/viewSignature += viewMode 增项核验（weekly 入签名）/持久化 normalizeViewMode 值域同步——延期理由三重（iter-2 §2.3 同构）：无测试网（无 jsdom——test-plan §7.1 rig 走查面）+ 设计面措辞族（边界披露词族「最近回顾（现有数据源无周窗时间戳）」/EmptyState title「本周还没有动静」词族设计师线定稿未落）+ 渲染层改造无契约钉保护；
- **落地（本轮设计面明文承载面——非可选）**：weekly-stats.ts 聚合纯函数（§3.2 测试契约 9 例锁定）+ ListViewMode 值域扩展（§3.3 明文）+ view.weekly palette 动作（§6.7 动作表定稿 + D6 裁定计数）——三件 = 设计面锁定承载义务；
- **store.ts 零触碰（ADR-003 红线）**：周度聚合零涉入 AppState（weekly-stats.ts 纯函数输入 store.notes 映射时间面——组件施工域接线时编排，本模块零 store import）。

## 3. 测试转绿证据（9/9 weekly-stats + 7/7 bulk-pdf-plan 全绿——一次通过零返工）

- 目标面单跑（2 文件合跑——vitest 命令行实跑 2026-12-24 09:01）：**weekly-stats.test.ts 9/9 ✓ + bulk-pdf-plan.test.ts 7/7 ✓**（Test Files 2 passed / Tests 16 passed）；
- 转绿逐例（weekly-stats 9）：周界族 5 例（周四 12-24→周一 12-21/下周一 12-28 半开 end exclusive/周日 12-27 back=6 归本周/周一 12-21 零回退/跨年 2027-01-01→2026-12-28 起点 2027-01-04 止点/跨月 2026-03-01→2026-02-23）+ 计数族 4 例（常规周计数 created=1/updated=2 重叠双计/半开边界周日 23:00 界内下周一 00:30 界外/空集双零 EmptyState 安全面/只读聚合不可变入参深相等保持）；
- 受控同步转绿（bulk-pdf-plan 7）：buildProgressText/buildDoneText/buildCancelledText/buildFailReasonLines 三例 + 命令面板动作表计数钉 toHaveLength(42)（41→42 受控——动作 id 计数 42 实测吻合）；
- 桌面推演前置互证：b4i3-desksim.js **12/12 PASS 0 FAIL**（周界族 C1-C5 七枚断言 + 计数族 C6-C9 五枚断言——TZ=Asia/Shanghai 周一锚定/跨年/跨月/半开边界实算；建件前算法验证，实现与镜像零偏差——weekly-stats.ts 与 desksim 逐字同构）；
- 碰撞面零漂移实证：ledger 全量 2166 收集/2157 过/9 败（9 败全数 batch4-guards it1-it9 iter-4/5 面在册预期红——谱系与 iter-2 终态逐项全等零新增）；typecheck 9（weekly-stats TS2307 消解——余量全归 iter-4/5）。

## 4. 偏差登记（诚实披露）

| # | 偏差/观察 | 登记 |
|---|---|---|
| ① | 足迹 4 文件 vs 任务书「2-3 文件」预期 | 差额 1 枚归因零 stray：+1 = types.ts——§3.3 设计明文承载面（「视图模式扩展：shared/types.ts ListViewMode += 'weekly'（值域扩展零 bump）」逐字义务）+ C85/C84 先例同构（view.calendar/view.database 各随动作扩值域——每视图动作随值域扩展纪律）；任务书括号面「weekly-stats.ts + palette actions 文件 + 可选集成面」与 §3.3 明文的调和：值域扩展 = view.weekly 动作 setViewMode('weekly') 入参类型正确的必要承载面（非可选集成面——集成面延期 §2.3 指 WeeklyView 组件/分段控件四段，值域扩展是动作接线的类型前提）；受控同步 bulk-pdf-plan = D6 裁定预登记义务（不计源码足迹）。源码足迹实数 3（weekly-stats 新建 + commands 修改 + types 值域）+ 受控同步 1。 |
| ② | tsc 9 vs 任务书「tc10」字样 | 任务书锁定「10 错误**或减少**——weekly-stats TS2307 消解」——9 = 减少态兑现（10−1：weekly-stats.test.ts TS2307×1 自然消解建件兑现；view.weekly/ListViewMode 扩展零新错——类型流经 import 自动纳 'weekly' view-state.ts 零触碰）；「tc10」= 基线参照值（iter-2「tc27→实测 10 减少态兑现」同构先例——任务书 tcNN 字样为施工前基线非终态目标）；余 9 = TS2307×3（note-crypto/srs-service/srs）+TS7006×6（错误类型传播回调隐式 any——srs/srs-service 派生族）全归 iter-4/5 施工面测试文件；禁删/禁 cast/禁 any 消除零触犯（类型面自然消解）。 |
| ③ | 持久化 normalizeViewMode 值域缺口 | §3.3「字段级 normalize 非法值回落 list 既有语义零触」明文——prefs-service.ts normalizeViewMode 现态 {list,calendar,database} 零触碰（本轮遵守「零触」裁定）；后果：setViewMode('weekly') 会话内模块态生效但 prefs 写经 normalize 回落 'list'（周态跨重启不持久）；不可观测性：WeeklyView 组件延期 §2.3（首版无周度渲染面——viewMode='weekly' 回落列表渲染 + computeVisibleIds 零可见集批量控件隐藏 calendar/database 同款语义）故缺口对用户不可见；承载裁定：WeeklyView 施工轮（集成面落地时）normalizeViewMode 值域同步 'weekly' = 候选登记 §9-2（设计权威 §3.3「零触」与功能完整性调和——本轮遵「零触」明文，深化归施工轮）。 |
| ④ | 集成面延期（WeeklyView/分段控件四段/ItemList 分支） | 任务书「可选——若设计面要求」条件面 + iter-1 §2.3/iter-2 §2.3 先例同构裁定（§2.3 详）：无测试网（无 jsdom——rig 走查面 test-plan §7.1）+ 设计面措辞族（边界披露词族/EmptyState title 词族设计师线定稿未落）+ 渲染层改造无契约钉保护三重延期理由；本轮落地 = 聚合纯函数 + 值域扩展 + palette 动作（设计面明文承载三件），渲染集成 = 施工轮承载（壳接线时 weekly-stats 纯函数语义测试全锁定零返工前提）。 |

## 5. 台账实测明细（当轮亲跑——2026-12-24 09:01-09:05 本地窗口）

- 终态全量（施工后）：vitest **124 文件（120 passed/1 failed/3 收集失败）/ 收集 2166 / 通过 2157 / 失败 9 / pending 0 / todo 0**；失败谱系 = batch4-contract-guards 单文件 it1-it9（iter-4/5 施工面在册预期红——谱系与 iter-2 终态逐项全等零新增：it1 srs 双频道/it2 note 双频道/it3 频道总数 89+4/it4 KbApi 接线/it5 载荷类型/it6 MCP 17≠18/it7 思源 canary/it8 NoteService 钩子/it9 SRS_VERSION）；守恒等式全成立：2157+9=2166 / 120+1+3=124 / iter-2 基线 2157 收集+9（weekly-stats 转绿）=2166 / iter-2 2148 过+9=2157 / 收集失败 4−1（weekly-stats 消解）=3；
- 收集失败 3 套件（0 例计入 2166）：note-crypto/srs-service/srs——Failed to load url（iter-4/5 施工面 RED-first 前置零触碰）；
- typecheck：**9 错误**（TS2307×3+TS7006×6——分布 note-crypto 1/srs-service 3/srs 5；weekly-stats.test.ts 零错误——TS2307 消解实证；新建面 weekly-stats.ts 零错误零 TS7006）；
- 足迹机械核验（会话 mtime 窗口 09:01 四文件 + 窗口外零触碰）：09:01:04 weekly-stats.ts（新建）/09:01:08 types.ts/09:01:16 commands.ts/09:01:31 bulk-pdf-plan.test.ts——恰 4 文件；窗口外自证：package.json 05:53Z/weekly-stats.test.ts 08:22Z/view-state.ts 00:50Z/prefs-service.ts 08:53Z 全数窗口外零触碰（08:2x-08:5x 谱系 = iter-2 施工面 + QA 测试先写相位——非本轮编辑面）；
- 消费者零涟漪自证：weekly-stats.ts 全 src 引用面 = weekly-stats.test.ts 单点（契约面）；ListViewMode 扩展消费面 = view-state.ts/ItemList.tsx/CalendarView.tsx/computeVisibleIds（if 比较/字面量并集可赋值——tsc 零新错实证）；bulk-pdf-plan 钉受控同步后 7/7 全绿实证（动作 id 计数 42 实测吻合）。

## 6. 禁触合规声明

- **测试面**：零编辑零弱化零新增——weekly-stats.test.ts 只读（mtime 08:22Z 窗口外零漂移实证）；受控同步 1 文件（bulk-pdf-plan.test.ts）= D6 裁定预登记义务兑现（§6.7 第三触发族体例——describe 标题前插/it 标题/toHaveLength/行注释四点最小 diff；旧值 assertion 面零残留；测试例数零漂移 7/7；头注历史叙事零改写）；批 4 其余 RED（3 收集失败套件 + batch4-guards it1-it9 9 例 + tsc 余量 9）原样保留零消解；
- **package.json**：零改动（零新增依赖——9 runtime 红线；weekly-stats.ts 零 import 外部依赖纯 Date 算术）；
- **store.ts/App.tsx/view-state.ts/prefs-service.ts/preload/index.ts/kb.ts/global.css**：零触碰（ADR-003 红线 + 集成面延期裁定 §2.3 + normalize 零触 §3.3 + 类型流零改动自证）；
- **deliverables 文档**：只读——system-design/DESIGN/test-plan 零编辑；快照落盘面 snapshots/b4-iter-3/ 为任务书指定写入点（b4-iter-1/b4-iter-1g/b4-iter-2 先例同构）；
- **git**：零操作（无 commit/push/分支动作——提交信息草拟 §8 供 Phase 4 汇编）；
- **受保护面弱化自查**：断言删除零/skip 零/todo 零/预期红消解零——9 例转绿 = 预期红消解的唯一合规通道兑现（建件 + 钉同步，非测试面改动）；random-review/todo-extract 既有纯函数零改动（只读消费——测试头注碰撞面预登记「零复用断言避免双源耦合」纪律）。

## 7. 临时产物处置

- 台账脚本/日志（gate 目录 C:\Users\87110\AppData\Local\Temp\expert-team20-gate\——仓外登记 scratch 面）：vitest-b4i3-final.json（976,313 B）/b4i3-full-stdout.log + parse-b4i3.js——读数入账（§0/§5）后留档 gate 目录（iter-1/iter-2 同构——仓内零足迹；项目根零 stray：本轮 vitest/tsc 输出全部直落 gate 目录零项目根临时文件）；
- 桌面推演/核验脚本 E:\workspace\笔记本知识库\_scratch-b4\：b4i3-desksim.js（12/12 PASS）/b4i3-snapshot-verify.mjs（SHA256 双通道全等）/b4i3-p0scan.mjs（4 文件 CLEAN）/b4i3-filestats.mjs（行数/SHA 统计）——仓外 scratch 工作区落位（架构师线 scratch 纪律——收官清理登记；仓内零足迹）。

## 8. 提交信息草拟（Phase 4 汇编用——本迭代零 git 操作；按实际定稿）

```
feat(renderer,shared): 批4-iter3 C101 周度回顾——weekly-stats.ts 只读聚合纯函数 + view.weekly palette 动作 41→42 + ListViewMode 值域扩展

- weekly-stats.ts 新建（§3.2 数据源边界裁定 + 测试契约 9 例锁定）：computeWeekRange 周一锚定本地时区半开区间（ISO 8601 周起/getDay 周日 back=6/本地构造器午夜锚定/setDate 借位跨年跨月 C85 纪律同族/end exclusive）+ countWeeklyActivity 周窗精确计数（createdAt/updatedAt ∈ [start,end)/重叠双计上周建本周改/Date.parse NaN 防御/for…of 只读零原地改动入参深相等保持）+ 三类型导出（WeekRange/WeeklyActivityCounts/NoteActivityTimes）；签名 D-1 登记；深化候选登记（history 快照聚合/周窗回顾增量/可视化 batch 4+）
- ListViewMode 值域扩展（§3.3 明文「+= 'weekly' 值域扩展零 bump」+ C85/C84 先例同构）：types.ts 'list'|'calendar'|'database' → +|'weekly'；view-state.ts 零触碰（setViewMode 入参类型流经 import 自动纳 'weekly'）；normalizeViewMode 既有语义零触（§3.3——持久化缺口不可观测 WeeklyView 延期，施工轮候选登记）
- view.weekly palette 动作（§6.7 动作表定稿 + D6 裁定计数 41→42）：label 周度回顾/keywords 五枚/group 视图/when 恒可见互斥收敛同族/run = setViewMode('weekly')（OQ9 双入口同信号源 view.calendar/database 先例）；置 view.database 后视图模式族邻位
- 受控同步：bulk-pdf-plan.test.ts 动作钉 41→42（describe 标题前插条目 + it 标题 + toHaveLength(42) + 行注释——第三触发族体例 §6.7；测试例数零漂移 7/7；头注历史叙事零改写）
- 对账：9 例转绿（weekly-stats 周界族 5 + 计数族 4——一次通过）；vitest 124 文件/2166 收集/2157 过/9 败（全数 batch4-guards it1-it9 iter-4/5 面）/收集失败 4→3 套件；typecheck 10→9（weekly-stats TS2307 自然消解——禁删禁 cast 零触犯）；足迹恰 4 文件零 stray（types.ts 值域 = §3.3 设计明文承载面）；零测试面触碰（weekly-stats.test.ts 只读 + bulk-pdf-plan 受控同步预登记兑现）；零新 IPC 零新存储零新依赖（9 runtime）；桌面推演 12/12 PASS 建件前兑现
```

## 9. advisory（建议项——归编排者/施工轮/后续迭代）

1. **施工轮 WeeklyView/集成面承载**（§3.3/§3.4——iter-1 §2.3/iter-2 §2.3 同族）：WeeklyView.tsx 新组件（三段计数卡区本周新增/本周编辑/最近回顾——计数数字 + 标签 + 边界披露词族「最近回顾（现有数据源无周窗时间戳）」设计师线定稿 + 待办完成区 x/y 进度文本双通道 + 随机回顾行动按钮 pickRandomNote 既有动作空池轻提示 + EmptyState 接入 §3.4 四计数全零判据 title「本周还没有动静」词族 actions 两按钮 createBlankNote/pickRandomNote）+ ItemList viewMode==='weekly' 分支（坑 #12 分支体外提 CalendarView 先例增量 ≤30-50 行）+ ViewModeSwitch 分段控件四段扩展（960px 窄窗 flex-wrap 防御 + accent 配额 ≤2 纪律 spec L171）+ viewSignature += viewMode 增项核验（weekly 入签名视图切换清选择集）+ 键盘全路径（分段控件四段方向键流转 + 视图内行动按钮 Tab 可达 + Esc 焦点回还 uiux §6.2 L410）；
2. **normalizeViewMode 值域同步候选**（§4-③——WeeklyView 施工轮承载）：prefs-service.ts normalizeViewMode {list,calendar,database} → +weekly（功能完整性——周态跨重启持久；本轮遵 §3.3「既有语义零触」明文零触碰，深化归集成面落地时；碰撞面预检：prefs-service 65 钉 + prefs-view-state 8 钉零 viewMode 值域断言——iter-2 §0 表实测零碰撞）；
3. **批 4 后续迭代施工面**（零触碰在册）：iter-4 C105（srs.ts/srs-service.ts——24 例 + SRS_VERSION 常量钉 + srs:due/srs:grade 频道 + MCP list_due_cards 17→18 + mcp-tools/mcp-batch3-tools 双钉受控更新 + view.review palette 动作 §6.7 42→43）、iter-5 C106（note-crypto.ts——10 例 + note:encrypt/note:decrypt 频道 + NoteService 写路径钩子 + 思源排除 canary + 加密锁态视图 + overlayOpen 20→21 noteKeyDialog + shortcuts.test 计数钉受控）——tsc 余量 9 错全归两面测试文件；palette 批 4 预算 view.weekly（本轮 42）+ view.review（iter-4 43）+ view.split（C99 iter-2 延期候选 44）→ 44 顶格 §6.7；
4. **test-plan §5.2 碰撞面补登记候选**：bulk-pdf-plan 动作钉 41→42（本轮 D6 裁定预登记兑现——编排者 test-plan §5.2 碰撞表补登 iter-3 行或收官走查面承载裁定；iter-2 §9-2 batch3 L131 同族补登记候选先例）。

## 10. RoleVerdict

**PASS** — 交付齐套：①weekly-stats.ts 只读聚合纯函数（computeWeekRange 周界 + countWeeklyActivity 计数 + 三类型——§3.2 数据源边界裁定/测试契约 9 例/D-1 签名登记承载）②view.weekly palette 动作（§6.7 定稿行 + OQ9 双入口 setViewMode 接线 + D6 裁定计数 41→42）③ListViewMode 值域扩展（§3.3 明文 + C85/C84 先例同构 + 类型流零改动自证）④受控同步 bulk-pdf-plan 动作钉 41→42（第三触发族体例 + 测试例数零漂移）⑤快照 b4-iter-3 含源文件镜像（三件 SHA256 双通道全等——iter-1g/iter-2 教训承接）⑥9/9 全绿证据（一次通过 + 桌面推演 12/12 前置互证）⑦台账 2166/2157/9 + tsc 9（任务书「10 或减少」兑现——weekly-stats TS2307 消解）⑧本笔记（含受控同步登记 + 偏差四项诚实披露）。门禁全数合规：足迹恰 4 文件零 stray（types.ts 值域 = §3.3 设计明文承载面偏差归因 §4-①）/零测试面触碰（weekly-stats.test.ts 只读 + bulk-pdf-plan 受控同步预登记义务兑现）/零新 IPC 零新存储零新依赖（9 runtime）/store.ts·view-state.ts·prefs-service.ts 零触碰（ADR-003 + 类型流 + normalize 零触）/零受保护面弱化（预期红谱系原样保留）。阻塞项：零。