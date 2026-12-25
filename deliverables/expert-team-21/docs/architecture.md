# LocalKnowledgeBase v0.21.0 易用性专项 · 现状架构评估（expert-team-21 架构师线）

- 角色：高见远（首席架构师，MVP 开发专家团）
- 日期：2026-12-25
- 性质：只读评估——源码零改动（本阶段未写 src/ 任何文件）；本文 = v0.21.0 易用性专项（多标签/分屏、命令面板与快捷键效率、大库/长列表性能感知、空态/新手引导/功能发现性、SRS 复习与回顾）的架构现状唯一交接依据，供 Spec 契约阶段（许清楚线 prd.md）与施工轮直接引用。
- 源码根：E:\workspace\商城\knowledge-base\src\（main/preload/renderer/core/shared/mcp 七面）；基线 v0.20.0，124 测试文件 / 约 2200 例全绿。
- 只读参考：deliverables\expert-team-20\（architecture.md/spec.md/batch1-4 DESIGN 与 system-design）、deliverables\iteration-20\batch4\system_design.md、本轮 expert-team-21\docs\research-evidence.md（竞品实抓 13 家）。
- P0 合规声明：本文全部建议不含 emoji 功能图标（图标面纪律 = icon-paths 30 名零新增，批 4 system-design L559）；不含紫粉渐变；不含模板味占位文案建议。

---

## 0. 契约面基线总览（评估锚点，全部实读源码核定）

| 契约面 | 现值 | 证据 | 对 v0.21.0 的约束 |
|---|---|---|---|
| IPC 频道总数 | 93（89+4：srs:due/srs:grade/note:encrypt/note:decrypt） | shared\ipc.ts:101 登记注；shared\__tests__\batch4-contract-guards.test.ts:107 钉死 | 五件延期项全部可零新增频道达成（见 §1 各项）；若新增 = 受控更新该钉 |
| 命令面板动作数 | 44 | renderer\lib\commands.ts 全表实数 44 枚；__tests__ 守护 renderer\lib\__tests__\bulk-pdf-plan.test.ts:57 toHaveLength(44) | 新增动作（如 view.split）= 44→45 受控更新 + D6 顶格裁定先例（批 4 note.encrypt 43→44 即任务书 D6 裁定，commands.ts:380-386 注） |
| overlayOpen 层序名单 | 21 项 | renderer\App.tsx（isNoteKeyDialogOpen 第 21 项，:259 附近）；note-key-dialog.ts:17-20 层序登记 | NoteKeyDialog 已在位；新增浮层才触碰；ReviewView 键盘面走组件局部 keydown 不入名单 |
| 应用内快捷键 | 9 枚（mod+f/mod+s/esc/?/mod+k/mod+o/mod+e/mod+d/mod+j） | renderer\lib\shortcut-table.ts:344-452（shortcutRegistry :452）；shortcuts 测试 131 例零弱化纪律 | 新键位（如 mod+数字族标签切换）须过注册表冲突预检（批 4 DESIGN L369/L872 义务登记） |
| 全局快捷键 | CommandOrControl+Alt+J（收集窗） | shared\constants.ts:255；main\tray-window.ts:80-101（isRegistered 守卫 + 注册失败静默跳过 + Tray 主入口仍在） | 系统级平面与应用内平面分立（tray-window.ts:14 注） |
| PREFS_VERSION | 4 | shared\constants.ts:170；batch4-contract-guards.test.ts:175-176 | split 子键持久化后端已建成（§1.2）；tab 集合按批 4 裁定零持久化（会话态，iteration-20\batch4\system_design.md L200「重启零残留诚实口径」） |
| INDEX_FILE_VERSION | 1 | shared\constants.ts:46；batch4-contract-guards.test.ts:181-182 | 虚拟滚动/分片渲染 = 只优化读路径，零索引格式变更（C100 红线） |
| SRS_VERSION | 1 | shared\constants.ts:272；batch4-contract-guards.test.ts:156-159 | .kbmeta/srs.json 侧车结构版本；ReviewView 施工零触碰 |
| MCP 工具数 | 18（读 13 含 list_due_cards） | mcp\tools-read.ts:513；mcp\__tests__\mcp-tools.test.ts:98；batch4-contract-guards.test.ts:133-139 | 本轮五件项零 MCP 增量需求 |
| 运行时依赖 | 9 枚零新增红线 | 批 4 既有纪律 | 五件项全部零新依赖可达成（虚拟滚动 = spacer 技法纯 CSS/DOM，无第三方库） |
| 状态分层 | ADR-003 三档表；store.ts 零触碰红线；模块级信号源族（clip-dialog/selection-ai/note-key-dialog/tab-state 先例） | ADR-003；各 lib 头注 | TabBar 伴生接线 = lib 层 wrapper 或函数体最小增量（system-design L149 施工轮择一登记），不得新增 store 状态字段族 |

渲染层关键结构事实（实读）：

- App.tsx：.app-body 三列 = Sidebar / ItemList / ViewerEditor / BulkActionBar（:410-415 区段）；ViewerEditor 为 .app-body 直接子元素（单 pane，无分屏容器）；C23 全局 keydown → shortcutRegistry.match → preventDefault+run（:223-269）；overlayOpen 21 项 plain 读取。
- ItemList.tsx：viewMode 分支仅 calendar（:580）/database（:598）；weekly/review 无分支；普通行面 = pinnedNotes.map（:673）+ restNotes.map（:676）经 renderNoteRow；回收站行 :416；搜索命中行 {visibleHits.map((hit: SearchHit)（:538）；两模式 section 均挂 onScroll（:514/:623）。
- ViewerEditor.tsx：正文 = C86 块级拆分段序渲染 segments.map（:1057，splitBodyForEmbed 既有块拆分先例）；article.viewer-body ref=bodyRef（:1052）；无分片调度（全量渲染）。
- 组件目录实数：无 TabBar.tsx / WeeklyView.tsx / ReviewView.tsx / NoteKeyDialog.tsx（全渲染层 grep 零命中，仅 tab-state.ts:8 头注登记「施工轮承载面」）。
- lib 目录实数：无 review-session.ts（ReviewView 会话状态机信号源缺位，批 4 DESIGN L733 规划五态 idle/cardFront/cardBack/graded/sessionDone）。
- renderer\api\kb.ts：srsDue/srsGrade/noteEncrypt/noteDecrypt 包装方法缺位（grep 零命中）——preload 白名单已在（preload\index.ts:124-130），渲染层类型化包装是施工轮增量。

---

## 1. 方向①：批 4 延期五件组件——既有基础 / UI 缺口 / 接线方案 / 风险

### 1.1 TabBar 多标签

既有基线（全部在位）：

- 信号源壳：renderer\lib\tab-state.ts（164 行，C99）六纯函数——openTab（幂等唯一集合，tabId=`${noteId}#${instanceSeq}`）/ closeTab（右邻激活优先，无左回落→null，paneBNoteId 零联动）/ activateTab / setSplit（部分合并 + normalize：enabled 非布尔→false、ratio 非有限→0.5、clamp [0.2,0.8]）/ findDualPaneNote（paneA===paneB→ConflictError 触发面）/ shouldLoadContent（active tab + paneB 加载，其余降载）；类型 TabModel/TabSplitState/TabModelState；常量副本 SPLIT_RATIO_MIN/MAX/DEFAULT=0.2/0.8/0.5（renderer 不得 import core 纪律）。
- 测试基线：lib\__tests__\tab-state.test.ts 13 例。
- 会话态口径：零 prefs 落盘（tab-state.ts 头注）；批 4 明示「零 tab 持久化恢复——重启零残留诚实口径」（system_design L200）。
- App.tsx 现状：无任何 TabBar 引用；selectNote（store.ts:582）为单选中模型（selectedId + selected）。

UI 缺口（施工轮承载面，tab-state.ts:8 头注登记）：

1. TabBar 组件本体（tab 条渲染 + 关闭钮 + 中键关闭候选 + 溢出滚动）。
2. store.selectNote 伴生接线（selectNote(id) 成功路径伴生 openTab/activateTab——lib 层 wrapper 或函数体最小增量，system_design L149 施工轮择一登记；store 状态字段零新增，ADR-003 档一信号源族承接）。
3. 标签切换快捷键候选（mod+数字族现空缺——m/o/e/d/j/f/s/k/?/Esc 已占用；须过注册表冲突预检 + shortcuts 131 例零弱化）。
4. findDualPaneNote 冲突面的用户披露（ConflictError → 状态栏消息族先例）。

接线技术方案：TabBar 订阅 useSyncExternalStore(tab-state)；App.tsx .app-body 中栏顶部插 TabBar（与 ItemList 同列容器）；关闭末 tab → selectedId 回落语义按 closeTab 返回值编排（null → clearSelection 族）；shouldLoadContent 供 pane 降载判定（与 §1.2 分屏共用）。

风险：R-伴生接线触碰 store.selectNote 函数体 = 受控增量（红线是状态面，函数体伴生属批 4 登记承载面）；R-末 tab 关闭回落与草稿守卫（draft-guard）交互面须施工轮核验；R-键位预检义务。

### 1.2 分屏双 pane

既有基线（全部在位，且持久化后端已建成——超出「纯函数在位」预期）：

- 信号源：tab-state.ts setSplit/findDualPaneNote/shouldLoadContent（同上）。
- 持久化后端：core\prefs-service.ts:107-199（normalizeSplitFromDisk/normalizeSplitPatch/split 子键 v4 读齐零主动补写）、:560-591（setViewState split 子载荷合并写入，非法值字段级回落 false/0.5 松弛静默零 VALIDATION）；shared\ipc.ts:585-598（PrefsSetViewStatePayload.split?: {enabled?, ratio?} 在位——零新增频道）；PREFS_VERSION=4 已 bump（batch4-contract-guards.test.ts:175-176 三理由钉死，理由①即「分屏布局 prefs 持久化直读 viewState.split 结构性增量」）。
- 测试基线：core\__tests__\prefs-split-layout.test.ts（split 子键专测）。

UI 缺口：

1. renderer\lib\view-state.ts 无 split 切片（ViewStateSlice 现仅 {viewMode, dbSubView}，95 行）——需增 split 消费/写面（prefsSetViewState({split}) fire-and-forget 先例同构 setViewMode）。
2. App.tsx .app-body 右区无分屏容器（ViewerEditor 单实例直接子元素）——双 pane 布局重构（ratio 栅格 + 分隔交互或只读比例）。
3. ViewerEditor 实例参数化：现读 store selectedId 单例——paneB 需 noteId prop/pane 信号源注入（中风险重构面，R10）。
4. view.split 面板动作缺位：commands.ts 实数 44 枚无 view.split（批 4 DESIGN L495 仅规划行未落地）——新增 = 44→45 受控更新 + 独立 D6 裁定登记（不可援引批 4 顶格先例自动放行）。
5. shouldLoadContent 降载接线（pane 内容加载判定）+ 分屏开启态守卫/label 微调（DESIGN L495 施工轮核定项）。

接线技术方案：view-state split 切片（模块级信号源族同构）+ prefs 装载拆包 recordViewStateSlice 增 split 键读齐；App.tsx 右区按 split.enabled 切单/双容器；ratio 交互（拖拽分隔条候选 vs 只读——设计师面裁定，架构面两者皆零新增依赖）；paneB 实例 = `<ViewerEditor noteId={paneBNoteId}/>` 参数化分支（缺省 prop → 现行为零变化）。

风险：R10 双实例参数化 = 本方向最大重构面；R-viewState 持久化链路（启动 prefsGet 拆包 → 重启装载）须与 viewMode 既有链路同批核验；R-44→45 动作钉受控；R-paneB 与悬浮预览卡（HoverPreviewCard）/大纲面板定位交互面。

### 1.3 WeeklyView 周度回顾

既有基线（在位）：

- 纯函数：renderer\lib\weekly-stats.ts（109 行，C101）——computeWeekRange（ISO 周一起始、本地时区、半开窗、setDate 借位）+ countWeeklyActivity（Date.parse 周窗毫秒比较、NaN 零计入、空集双零）；weekly-stats.test.ts 9 例。
- 入口：commands.ts:191 view.weekly（动作表 41→42 受控登记先例）；ListViewMode 值域含 'weekly'（shared\types.ts:189）；view-state setViewMode 编排单点（互斥收敛 viewTrash/viewTodos + prefs 持久 fire-and-forget）。
- 数据面：notes 全量内存（watcher 泵）；prefs.recent 现状计数（RECENT_MAX=20，constants.ts:175）；todo-extract 现状聚合（collectTodos 先例 ItemList.tsx:257）；随机回顾队列 view.randomReview 已接 pickRandomNote（commands.ts:250-257，shared\random-review.ts）。
- 设计师面定稿：批 4 DESIGN L320——iconNode = calendar-days 既有名复用（icon-paths 30 名零新增）；【随机回顾】按钮纯文本。

UI 缺口：

1. components\WeeklyView.tsx 组件本体（本周新增/本周编辑双计数 + 最近访问列表 + 随机回顾按钮 + 待办完成聚合——weekly-stats.ts 头注登记的组件施工域三项）。
2. ItemList.tsx viewMode==='weekly' 分支（现仅 calendar/database 两分支，weekly 落入普通列表 = 静默降级现状）。
3. 空态：四计数全零（新库/零活动周）→ EmptyState 统一形态，「本周还没有动静」词族（DESIGN L234 判据定稿）。
4. 入口双轨裁定：ViewModeSwitch 现三段（CalendarView.tsx:77-99）——weekly 段是否入分段控件 vs palette-only（OQ9 双入口原则：两入口同信号源 setViewMode 皆合法，设计师面裁定）。

接线技术方案：纯展示组件消费 weekly-stats 纯函数 + 既有内存数据面；ItemList 分支插 calendar/database 分支族（viewSignature 已含 viewMode 增量，切换清选择集自动生效）；零新 IPC 零新频道零新依赖。

风险：低。R-数据面聚合为每渲染期 O(n) notes 扫描（万级库性能面与方向②虚拟滚动交互——周视图行面是否入窗口化范围，施工轮裁定）；R-空态文案词族须设计师线定稿逐字（PRD 纪律）。

### 1.4 ReviewView 复习视图

既有基线（在位）：

- 调度纯函数：shared\srs.ts（SM-2 简化：EF 先行序、EF_CAP=3.0/EF_FLOOR=1.3、cardId=`${noteId}#${ordinal}`、```srs 围栏两段式）15 例；core\srs-service.ts（.kbmeta/srs.json 侧车独占写、SRS_VERSION=1）9 例。
- 通道全链：srs:due/srs:grade——shared\ipc.ts:293/298 + preload\index.ts:124-125 白名单 + main\ipc-handlers.ts:1355/1373 handlers；载荷类型 SrsGradePayload/SrsDueCard 全形状（ipc.ts:836-862）。
- MCP：list_due_cards 第 18 工具（tools-read.ts:513，消费 shared\srs selectDueCards 双端同源）。
- 入口：commands.ts:206 view.review（动作表 42→43 受控登记先例）；ListViewMode 含 'review'。
- 键盘面裁定（批 4 DESIGN L369/L319）：1/2/3 = 忘记/模糊/掌握——会话面局部 keydown（非注册表面件，SlashMenu 局部键先例谱）；翻面 = 空格/Enter；Esc = 会话中止回 idle 零确认（评分已落盘语义，未评分卡零写）+ 焦点回还；施工轮注册表冲突预检义务（shortcuts 131 零弱化 + 键位族避让）。
- 状态机规划（DESIGN L733）：ReviewSession 组件 = 阅读区列表面置换；reviewActive 经 lib/review-session.ts 信号源，五态 idle/cardFront/cardBack/graded/sessionDone。

UI 缺口（五件中最大件）：

1. lib\review-session.ts 信号源缺位（目录实数无此文件）——五态状态机 + 会话队列消费（srs:due 拉取/评分落盘 srs:grade/dueRemaining 终泵）全缺。
2. components\ReviewView.tsx 卡片面（卡前/卡后/评分三档/会话完成态）+ 局部 keydown 面 + Esc 会话语义。
3. renderer\api\kb.ts srsDue/srsGrade 包装方法（preload 在位、渲染层类型化包装缺位）。
4. ItemList viewMode==='review' 分支（同 weekly 静默降级现状）。
5. 空态（今日无到期卡面——文案设计师线定稿）+ 到期计数披露面（StatusBar 候选，§4）。

接线技术方案：review-session.ts 按 C-19 信号源族同构（状态直持 + tryClose 不适用——会话态非浮层 + useSyncExternalStore）；队列拉取 = srs:due（limit 校验上界单一来源 constants.ts:274 同族）；评分 = srs:grade（EF 排期面回显 + dueRemaining 终泵）；卡片数据源 = note 读取面既有通道（标记笔记 = 普通笔记，note-service 零触碰纪律）。

风险：R-会话 Esc 与 closeTopLayer 单入口纪律的边界（会话态非 overlay——组件局部面承接，预检义务在册）；R-卡面渲染大组件（L 级工作量主源）；R-侧车独占写纪律（SrsService 既有，组件面零直写）；R-加密笔记 × SRS 交互面（密文卡 noteId 读取经 note-crypto 判别——施工轮核验登记）。

### 1.5 NoteKeyDialog 笔记密钥对话框（含现行缺陷裁定）

既有基线（在位，五件中后端完成度最高）：

- 信号源：renderer\lib\note-key-dialog.ts（122 行，C106）——open/mode/busy/noteId 四键直持；mode 三态一对话框（encrypt=口令+确认复输+不可恢复性披露硬闸文案 / unlock=锁定披露 / decrypt=明文落盘确认）；busy 任务锁（处理中不关）；tryCloseNoteKeyDialog（Esc 序表工具对话框族段末：importDialog → clipDialog → noteKeyDialog → lightbox）。
- 层序/名单：overlayOpen 第 21 项已在 App.tsx（:259 区段 isNoteKeyDialogOpen() keydown 时刻 plain 读取）。
- 入口：commands.ts:387 note.encrypt 第 44 动作（D6 顶格裁定登记 :380-386）→ openNoteKeyDialog('encrypt', selectedId)（:395）；OQ9 双入口——阅读区动作行「加密」按钮施工轮承载同信号源。
- IPC 全链：note:encrypt/note:decrypt——shared\ipc.ts + preload\index.ts:129-130（passphrase 传输面即弃零渲染层密钥材料纪律）+ main\ipc-handlers.ts:1399-1450 handlers。
- 核心面：core\note-crypto.ts（AES-256-GCM 整文件、sentinel `%%kb-enc:v1%%`、scryptSync 派生）13 例；core\note-service.ts:153-190/367 读写路径钩子（isEncryptedFile → decryptNote 透明解密 / EncryptedNoteError 密钥缺失面）；main\note-key-store.ts 会话内存密钥库（ADR-007）；思源同步排除面（batch4-contract-guards.test.ts:142-154 canary 钉）；MCP 不可读边界（:164-173 钉——tools 三文件零 import 加密面）。

**现行缺陷裁定（P1 级，本轮最高优先接线理由）**：palette note.encrypt 动作已在 44 枚名单内且 run() 置 openNoteKeyDialog 状态，但 NoteKeyDialog.tsx 组件与 App.tsx 挂载缺位——用户触发该动作 = 不可见状态变更（对话框态开启而零 UI；Esc 可关不可见对话框）。v0.20.0 已发布面上这是一个死入口缺陷。批 4 登记口径为「组件施工轮承载」（note-key-dialog.ts:22-24 头注），但 palette 动作未随组件延期而摘除——两者不同步即成缺陷。iter-1 首件接线同时修复该缺陷。

UI 缺口：

1. components\NoteKeyDialog.tsx（三态表单：口令输入/确认复输/披露文案硬闸；busy 置位 setNoteKeyBusy；表单态 = 组件本地 state，条件挂载天然重开净态——信号源头注纪律）。
2. App.tsx 挂载（open 条件渲染 + clip-dialog 同族挂载先例）。
3. 阅读区动作行「加密」按钮（OQ9 双入口）+ 锁定态（EncryptedNoteError 面）渲染 + 自动解锁浮层入口（openNoteKeyDialog('unlock', noteId)——note-key-dialog.ts:92-93 登记多入口）。
4. 列表徽标渲染面（文本「已加密」——DESIGN L559：badge-lock 文本形态先例同构，ItemList.tsx:359 密度纪律；注意与 item-list-lock-badge.test.ts「badge-lock 接入点数 = 3」钉的类名复用裁定——加密徽标若复用 badge-lock 类名将触碰该 4 例守护，建议独立结构类名如 badge-enc，零弱化）。
5. renderer\api\kb.ts noteEncrypt/noteDecrypt 包装方法。

接线技术方案：组件 = 对话框族先例同构（clip-dialog/AiReplaceConfirmDialog 形态族）；信号源零改动（122 行面全在位）；零新 IPC 零新频道零新依赖零新图标名（icon-paths 30 名零触碰）。

风险：R-徽标类名与 lock-badge 守护钉碰撞（上述裁定项）；R-不可恢复性披露文案词族设计师线定稿逐字（§5.2「密钥丢失将无法恢复此笔记」词族）；R-unlock 自动面与 watcher/搜索面对密文文件的暴露语义（搜索索引侧密文行为——施工轮核验项）。

---

## 2. 方向②：虚拟滚动 / 长文分片集成路径

### 2.1 既有纯函数面（在位，测试基线充足）

- renderer\lib\virtual-list.ts（80 行，C100）：computeWindow——firstVisible=floor(scrollTop/rowHeight)、visibleCount=ceil(viewportHeight/rowHeight)、start=max(0,firstVisible−overscan)、end=min(itemCount,firstVisible+visibleCount+overscan)、padTop/padBottom spacer 技法（无绝对定位）；overscan 缺省 VIRTUAL_OVERSCAN=5（constants.ts:264）；virtual-list.test.ts 16 例。
- renderer\lib\viewer-chunk.ts（83 行，C100）：chunkBodyByBlocks——块边界 = 围栏外空行；FENCE_RE=/^ {0,3}(`{3,}|~{3,})/ 状态机（围栏内空行不界分、闭合容忍、表格连续 | 行自然一块、CRLF \r 随行尾）；分片常量面 VIEWER_FIRST_CHUNK_BLOCKS/VIEWER_CHUNK_BLOCKS 未预置（constants.ts:261-262 登记「施工轮承载面登记零预置」）。
- 批 4 施工轮登记（system_design L91-100）：ItemList 接线增量 ≤50 行（两模式 section onScroll 既有挂点叠加 + rAF 节流 + .slice(start,end) 切片）；行高常量族 VIRTUAL_ROW_HEIGHT_COMPACT/STANDARD/LOOSE = CSS 实测标定义务（.list-item 实测高 = padding 族 + title 行 + snippet 行）；ViewerEditor 增量 ≤50 行（per-chunk 调用面零改动——react-markdown 既有管线复用）；首屏优先分片调度（首 N 块先渲染 + requestIdleCallback 余量追加 + 底部追加零跳动）；分片调度器外提 lib 纯函数/模块（viewer-chunk.ts 或并入 virtual-list.ts 同族——施工轮择一登记）。
- 实测基线三点义务（system_design L105-106，施工轮①先行步骤）：冷启动 buildAll 全量重建耗时 / persist 触发频率与单次耗时 / listAll 耗时——console.time/performance.now 插桩，数据表入迭代笔记 + CHANGELOG（披露纪律）。

### 2.2 集成目标面（实读结构）

- ItemList 普通列表：行面 = pinnedNotes.map(:673) + restNotes.map(:676) 经 renderNoteRow——窗口化 = 数组先 slice 后 map（renderNoteRow 本体零改动，徽标接入点不动）；置顶组 + 普通组的窗口合并口径（pin 组恒顶 + 组内排序 C33 既有）须窗口计算含偏移。
- ItemList 搜索分支：{visibleHits.map((hit: SearchHit)(:538)——**受保护基线碰撞项**：item-list-search.test.ts:27 源码级结构断言以该字面量 indexOf 钉截断提示行落点（提示行 < 命中行 map 之前）。窗口化改 slice 形态 = 该字面量变化 → 受控更新登记（只增不改纪律：断言语义「提示行在命中行前」保持，更新 indexOf 目标字面量为新形态或改判定锚点）。
- item-list-lock-badge.test.ts 4 例：badge-lock 接入点数 = 3（普通置顶组行 + 回收站行 + 待办行 meta 区）+ isNoteLocked import + locks 订阅钉——slice 化不改行内徽标面 = 零碰撞（前提：窗口化不动 renderNoteRow 内部）。
- ViewerEditor 长文：segments.map(:1057) C86 块级拆分先例之上叠加首屏优先分片——chunkBodyByBlocks 产 chunks 后按 VIEWER_FIRST_CHUNK_BLOCKS 首屏 + requestIdleCallback 追加；折叠/大纲既有面零触碰（C03 折叠 = 整文档渲染 + DOM 级隐藏，system_design L100 交互面核验登记：分片照常、DOM 隐藏面分片后生效）；bodyRef(:1052) 滚动容器既有。
- C95 流式长文协同面（system_design L99/L625）：AI 面板流式追加卡顿面 = 分片调度器协同候选（零硬依赖零阻塞，施工轮核验）。

### 2.3 集成方案与测试调整策略

方案（受控增量三段）：① ItemList 行窗口化（普通列表先行，搜索分支同批或次批——两模式 section onScroll 挂点已存在，叠加 rAF 节流 + computeWindow + spacer padTop/padBottom + slice）；② 行高常量族 CSS 实测标定（三密度档实测数据入迭代笔记）；③ ViewerEditor 首屏优先分片调度（≤50 行，per-chunk ReactMarkdown 管线复用零改动）。

测试调整策略（受保护基线零弱化）：

- 唯一在册字面量碰撞 = item-list-search.test.ts:27——受控更新 = 更新锚点字面量但保持「提示行落点先于命中行」语义断言 + 新增窗口化行为例（只增不改）；更新登记入 test-plan 碰撞面（批 4 三族法先例：item-list 族 4+4 案 + 主面断言 grep 预检，system_design L93）。
- 其余守护面零触碰：ipc-contract（零新频道）、batch4-contract-guards 93/18/4/1/1 钉（INDEX_FILE_VERSION=1 红线——零索引格式变更）、shortcuts 131（零注册表增量）、bulk-pdf-plan 44（零动作增量——虚拟滚动无面板动作）。
- 万级库验证载体：rig 种子库扩容脚本或合成库面（system_design L647 施工轮登记）；真实库 E:\tool\zsk 与 E:\tool\zsk\data 零触达（任务硬约束）。

---

## 3. 方向③：操作效率现状

### 3.1 快捷键体系（双平面分立，现状健全）

- 应用内平面（C23）：App.tsx:223-269 全局 keydown → shortcutRegistry.match → preventDefault+run；9 枚注册（shortcut-table.ts:344-452）：mod+f 搜索聚焦（T03 让位 mod+k 于面板）/mod+s 保存/esc 层序关闭（closeTopLayer 单入口，overlayOpen 21 项）/? 帮助/mod+k 命令面板/mod+o 快速切换器（仅笔记直达）/mod+e、mod+d、mod+j（收集窗）；注册表冲突静态检测开发期钉（:415/:429/:439 注）。
- 系统级平面：CAPTURE_WINDOW_ACCELERATOR=Ctrl+Alt+J（constants.ts:255；tray-window.ts:80-101 注册——isRegistered 守卫、被占用/失败静默跳过、Tray 主入口仍在、退出 unregister）。
- 层序纪律：组件级 window Esc 监听零（closeTopLayer 单入口）；浮层 busy 期不关族（importDialog/clipDialog/noteKeyDialog 同纪律）。

### 3.2 搜索面（三入口 + 披露面）

- 顶部搜索栏：SearchBar.tsx 防抖 300ms（:22 DEBOUNCE_MS）→ search:query 全文检索（单频道；倒排索引 core\search；索引层截断 ≥50 命中披露 C76——buildTruncationNotice 纯函数单一来源 + search-trunc-hint 类名双特征守护）。
- 命令面板：mod+k，44 动作 + 笔记模糊匹配（fuzzy.ts）双结果面。
- 快速切换器：mod+o QuickSwitcher 仅笔记直达。
- 文内搜索：ViewerFindBar（C37/C38 定位意图 openNoteAndLocate——store.ts:645）。
- 现状评估：搜索面入口齐备；缺口 = 搜索历史 UI 披露面（query-history 记录链在位 shared\query-history.ts + PrefsRecordQuery 频道，面板内历史查询展示为设计师面候选）与到期/回顾引导（§4）。

### 3.3 palette 44 顶格对新增动作的约束

- 计数守护：bulk-pdf-plan.test.ts:57 toHaveLength(44)（精确计数零弱化纪律——批 4 三次受控更新 41→42→43→44 先例：view.weekly/view.review/note.encrypt，每次独立登记）。
- 裁定先例：批 4 note.encrypt 增量系任务书 D6 裁定顶格（system_design §5.5④ 首案「零 palette 动作」vs D6 增量之争由任务书权威裁决）——v0.21.0 新增动作（view.split 必增；tab 切换族若入面板则更多）须本轮任务书独立裁定 + 受控更新登记，不得援引先例自动放行。
- when 守卫族先例：note.encrypt/view.notes 等 with-when 动作（selected 前置/状态条件）——view.split 建议 when 恒可见（互斥收敛 view.trash 先例族，DESIGN L495 规划口径）。

---

## 4. 方向④：空态体系现状

### 4.1 既有体系（健全，纪律成文）

- EmptyState 组件（components\EmptyState.tsx，0.11.0 C16 / 0.17.0 C110 改型）：iconNode: ReactNode（一律 `<Icon name="…" size="lg"/>` 24px 独立档，52px 容器）+ title/description（PRD 定稿逐字）+ actions 插槽 + className 布局槽位；加载态不入组件（轻文本纪律）。
- 调用点实数 17 处；槽位类名六族：list-empty/viewer-empty/history-empty/palette-empty/sidebar-empty/filter-empty。
- 图标纪律：icon-paths 30 名零新增（批 4 DESIGN L559）；glyph 色 = 容器 color（--text-dim）；accent 配额保护；暗色 [data-theme="dark"] 自动适配；空态分区 CSS 全 token 引用零 px 字面量（item-list-search.test.ts:40-45 同款纪律）。
- 首启引导现状：list-empty 带双按钮（新建笔记/导入 Markdown，ItemList.tsx:652-664）；viewer-empty 无动作（纯文案「选择一条笔记」）；回收站/待办/过滤空态各有定稿文案与动作。

### 4.2 StatusBar 现状（renderer\components\StatusBar.tsx:32-76）

条目计数 / 标签过滤态 / kbRoot 路径 / 一次性消息（5s 自清）/ 视频下载任务指示位（running 才渲染 + 取消按钮）/ 摘要首算进度指示位（C92）/ MCP 运行状态点。缺口（本轮候选，全零新增依赖）：

- 无今日到期卡计数（srs:due total 口径既有——「今日 N 卡待复习」引导位，ReviewView 迭代搭载候选；C-8 裁定先例：零点击语义纯文本 vs 视频任务位带按钮——到期位建议纯文本 + palette 引导）。
- 无字数/词数披露（word-count.ts lib 在位未上状态栏——编辑面既有，状态栏候选）。
- 无快捷键/面板发现性提示（? 帮助对话框既有 ShortcutHelpDialog——发现性入口候选）。

### 4.3 引导面缺口汇总（供 PM 候选）

1. weekly/review 空态词族（DESIGN L234 判据已定稿方向：四计数全零 →「本周还没有动静」词族 + calendar-days 既有 iconNode）——随 iter-2/iter-3 落地。
2. StatusBar 到期计数引导位——随 iter-3（ReviewView）或 iter-5。
3. 新手引导面（首启 tour/功能发现）——现状零基建；竞品实抓（research-evidence.md）对标后设计师面裁定；架构面提示：任何 tour 浮层 = overlayOpen 名单增量（21→22 受控）+ closeTopLayer 插位，成本非零，建议以「空态动作按钮 + 状态栏引导」轻面替代重 tour。
4. 加密笔记可发现性（badge-enc 徽标，§1.5）——iter-1 搭载。

---

## 5. 集成风险总表（编号供 Spec/施工轮引用）

| # | 风险 | 面 | 处置 |
|---|---|---|---|
| R1 | note.encrypt 死入口缺陷（palette 动作在位组件缺位，v0.20.0 已发布面不可见状态变更） | NoteKeyDialog | iter-1 首件接线修复；短期可选摘除动作（不推荐——摘除 = 44→43 受控且损 OQ9 面） |
| R2 | ItemList.tsx 单文件四迭代触碰（徽标/weekly 分支/review 分支/行窗口化） | ①②③ | 串行纪律 + 区域划分（分支族/行面/meta 区物理分离）；同批并行须文件级冲突预检 |
| R3 | ViewerEditor.tsx 三迭代触碰（锁定态/双实例参数化/分片调度） | ①④ | 顺序 1→4→5；分片调度 per-instance 内聚设计使双 pane 零适配 |
| R4 | item-list-search.test.ts:27 字面量钉（{visibleHits.map((hit: SearchHit)） | ② | 受控更新：锚点字面量更新 + 语义断言保持 + 行为例只增 |
| R5 | bulk-pdf-plan.test.ts:57 动作钉 44 | ③④ | view.split 44→45 受控 + 本轮任务书独立 D6 裁定 |
| R6 | item-list-lock-badge 4 例（badge-lock 接入点数 = 3） | ①⑤ | 加密徽标独立结构类名（badge-enc 候选）零触碰；复用 badge-lock 类名则须受控更新 |
| R7 | shortcuts 131 例零弱化 + 注册表冲突预检义务 | ①③④ | tab 切换 mod+数字族/ReviewView 1/2/3 局部 keydown（零注册面）双预检在册 |
| R8 | 行高常量族 CSS 实测标定义务（三密度档） | ② | 施工轮①先行；实测数据入迭代笔记 + CHANGELOG 披露 |
| R9 | 实测基线三点（buildAll/persist/listAll）先行步骤 | ② | 施工轮①先行（system_design L105）；万级库载体 rig 扩容/合成库 |
| R10 | 分屏双实例 ViewerEditor 参数化重构面 | ①分屏 | noteId prop 缺省分支零行为变化设计；中风险最高件 |
| R11 | store.ts 零触碰红线 vs selectNote 伴生接线 | ①TabBar | lib 层 wrapper 或函数体最小增量（L149 择一登记）；状态字段零新增 |
| R12 | 会话 Esc（ReviewView 零确认中止）vs closeTopLayer 单入口 | ①Review | 组件局部 keydown 面（SlashMenu 先例族）非 window 级；预检在册 |
| R13 | view-state split 切片缺失（持久化后端在位渲染面断链） | ①分屏 | view-state 增 split 消费/写面 + 启动拆包读齐 |
| R14 | 加密笔记 × 搜索索引/周聚合/SRS 卡面交互 | ①②③ | 施工轮核验登记项（密文文件在 notes 内存面的呈现语义） |
| R15 | 真实库 E:\tool\zsk 与 data 目录零触达；Windows 中文输出乱码以文件落盘为准 | 全程 | 验证走 rig/合成库；产物写入一律 UTF-8 工具落盘 |

---

## 6. 五迭代拆分建议（依赖序 + 并行面 + 工作量）

总原则：缺陷修复面先行；ItemList/ViewerEditor 单文件热区严格串行；两个 L 件居中后段；性能面（依赖最终 CSS 行高与最终行结构）压轴。

| 迭代 | 内容 | 工作量 | 触碰文件（热区标注） | 依赖/并行面 |
|---|---|---|---|---|
| iter-1 | NoteKeyDialog 全链接线（组件 + App 挂载 + 动作行双入口 + 锁定态渲染 + badge-enc 徽标 + kb.ts 双包装）——修复 R1 死入口 | M | components\NoteKeyDialog.tsx(新)、App.tsx、ItemList.tsx(徽标区)、ViewerEditor.tsx(动作行/锁定态)、api\kb.ts | 无前置；单独串行（缺陷面首发） |
| iter-2 | WeeklyView（组件 + ItemList weekly 分支 + 四计数聚合 + 空态词族 + 入口双轨裁定） | S | components\WeeklyView.tsx(新)、ItemList.tsx(分支区)、lib\weekly-stats.ts(零改动消费) | 依赖 iter-1 完成（ItemList 串行 R2）；与 iter-3 理论可并行但同文件——建议串行 |
| iter-3 | ReviewView（review-session.ts 五态信号源 + 卡片组件 + 1/2/3 局部键 + Esc 会话 + kb.ts 双包装 + review 分支 + 空态 + StatusBar 到期位候选） | L | lib\review-session.ts(新)、components\ReviewView.tsx(新)、ItemList.tsx(分支区)、api\kb.ts、StatusBar.tsx | 依赖 iter-2（ItemList 分支区串行）；键盘预检 R7/R12 先行 |
| iter-4 | TabBar + 分屏双 pane（view-state split 切片 + TabBar 组件 + App 布局重构 + ViewerEditor 实例参数化 + selectNote 伴生接线 + view.split 动作 44→45 + 切换键族） | L | lib\view-state.ts、lib\commands.ts、components\TabBar.tsx(新)、App.tsx、ViewerEditor.tsx(参数化)、store.ts(伴生最小增量) | 依赖 iter-3 后启动（ViewerEditor 热区 R3 顺序）；与 iter-5 可并行（文件面正交：App/commands/view-state vs ItemList/constants/chunk）——但 iter-5 分片调度宜见双实例终态，建议串行 |
| iter-5 | 虚拟滚动 + 长文分片 + 引导增强（ItemList 行窗口化 ≤50 行 + 行高常量标定 + rAF + 搜索分支受控更新 + ViewerEditor 首屏优先分片 ≤50 行 + 实测基线三点 + 引导面轻组件） | M | ItemList.tsx(行面)、constants.ts(常量族)、lib\virtual-list.ts/viewer-chunk.ts(零改动消费或调度器外提择一)、ViewerEditor.tsx(分片)、StatusBar.tsx、item-list-search.test.ts(受控) | 依赖 iter-4（行结构/双 pane 终态）；实测基线三点为全批①先行步骤可提前至批首插桩 |

并行面总结论：本批热区高度重叠（ItemList.tsx 四迭代、ViewerEditor.tsx 三迭代、api\kb.ts 两迭代），**建议全串行 1→5**；唯一安全并行对 = iter-4 ∥ iter-5 的文件正交面，但鉴于 R3 顺序价值（分片调度 per-instance 内聚 + 双 pane 终态验证）仍建议串行。若工期压力大，可压缩方案 = iter-2 与 iter-3 区域划分并行（分支区插入点物理分离，ItemList 两分支同族代码形态，冲突概率低但须文件级预检）。

---

## 7. PM 候选清单——架构可行性标注（「已建待接线」真实Effort 核定）

| 候选 | 已建程度（实读核定） | 真实 Effort | 标注 |
|---|---|---|---|
| NoteKeyDialog 组件接线 | 信号源 122 行 + Esc 层 + overlayOpen 21 + palette 44 动作 + IPC 双频道 + main handlers + note-service 钩子 + 会话密钥库 + MCP 边界钉——**后端完成度五件最高，UI 零** | S~M | **真正「已建待接线」，且携 R1 死入口缺陷——本轮最高优先候选，低努力高价值** |
| WeeklyView 组件 | 纯函数 9 例 + palette 入口 + 模式值域 + setViewMode 编排 + 随机回顾入口（view.randomReview 已接 pickRandomNote）+ 设计师面定稿（L320/L234） | S | **真正「已建待接线」，低努力**；缺口仅展示组件 + ItemList 分支 + 空态词族 |
| 虚拟滚动/长文分片 | 纯函数 16 例 + fence 状态机 + overscan 常量 + spacer 技法设计文档化 | M | 「已建待接线」半成立：纯函数在位但常量族零预置 + 行高标定义务 + 实测基线三点先行 + 受控更新——中努力，非纯接线 |
| ReviewView | shared/srs 15 例 + srs-service 9 例 + IPC 全链 + MCP 18 工具在位；**但 review-session.ts 信号源缺位 + 卡片组件面大** | L | **非「已建待接线」**——PM 不应按接线件估；状态机 + 卡面 + 键盘面 = 五件最大 UI 工程 |
| TabBar + 分屏 | tab-state 六函数 13 例 + prefs split 持久化后端全链（normalize/merge/v4 读齐/payload）在位；**但 view-state split 切片断链 + App 布局重构 + 双实例参数化 + 伴生接线 + 动作受控** | L | **非「已建待接线」**——纯函数/持久化在位是事实，但 UI 与布局面从零；R10/R11/R13 三风险集中件 |
| 操作效率增量（view.split 动作/切换键族/到期引导位） | 注册表/面板/状态栏骨架全在位 | S | 真低努力，但每项 = 受控更新（R5/R6/R7 预检义务）——逐件登记不可搭车 |
| 空态/引导增强 | EmptyState 体系 17 调用点 + 六类名族 + 图标纪律成文 | S | 轻面低成本；重 tour 面 = overlayOpen 增量非零，建议轻面替代 |

零新增依赖/零新增 IPC 频道可行性：**五件全部达成**（split 搭载既有 prefs payload；srs/encrypt 频道已在 93 钉内；weekly/虚拟/分片纯渲染层）——batch4-contract-guards 全部常量钉（93/18/4/1/1）零触碰，唯一契约增量 = palette 动作 44→45 受控（view.split）与 item-list-search 字面量受控（若搜索分支窗口化）。

---

## 8. 评估结论（技术可行性总裁决）

1. 四方向全部技术可行，零新依赖、零新 IPC 频道可达；主工作量集中于渲染层组件 UI 与 App/ItemList/ViewerEditor 三热区集成。
2. 五件延期项中两件（NoteKeyDialog/WeeklyView）为真「已建待接线」低努力件；两件（ReviewView/TabBar+分屏）为 L 级 UI 工程件；一件（虚拟滚动/分片）为 M 级带标定与实测义务件。
3. 现行缺陷 R1（note.encrypt 死入口）为 v0.20.0 已发布面用户可感知问题——建议 iter-1 首件修复并写入本轮 Spec 缺陷修复条款。
4. 受保护基线碰撞面共三处在册（item-list-search 字面量/bulk-pdf-plan 动作钉/badge-lock 点数钉），全部可受控更新零弱化达成；处置方案见 §5 R4/R5/R6。
5. 五迭代建议全串行 1→5（热区重叠事实）；依赖序核心 = ItemList 串行纪律 + ViewerEditor 1→4→5 顺序 + 实测基线三点批首插桩。

—— 高见远（首席架构师）· expert-team-21 · 2026-12-25 · 本文只读评估零源码改动