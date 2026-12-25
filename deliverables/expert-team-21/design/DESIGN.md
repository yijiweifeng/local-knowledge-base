# DESIGN - LocalKnowledgeBase v0.21.0 易用性专项 · 组件设计契约（expert-team-21 Phase 2）

> 生成日期：2026-12-25 ｜ 角色：颜好看（UI/UX 设计师）｜ 阶段：Phase 2 设计契约轮（施工轮可消费粒度）
> 迭代范围：v0.21.0 易用性专项（5 迭代单批）——九件视图契约（NoteKeyDialog / kbd 徽章族 / WeeklyView / ReviewView / TabBar / 分屏 / StatusBar 到期位 / badge-enc / 快捷键表第二暴露面）
> 上游依据（权威按序）：spec.md（本轮契约：§2 五迭代 / §5 契约清单 / §7 九件视图清单 / §8 token 锁定 / §9 AC-01~11）+ uiux.md（Phase 1 对标：§5 组件规范 / §7.3 分歧登记）+ expert-team-20/batch4/DESIGN.md（886L 承接基底：§2-§5 五组件契约定稿 + §7.4 分歧登记）+ global.css（token 分区 L11-303 实读行号）+ v0.20.0 源码实读（2026-12-25，承载面全量核验）
> 下游消费方：编排者（§0.2 裁定复核）/ 架构师（契约对齐）/ 前端子代理（§11 提示词直读）/ QA（AC-01~11 设计面断言依据）
> 硬约束复述：**本阶段零源码改动**；不启动应用；零新增 npm 依赖；受保护基线零弱化（tokens 13 例 / shortcuts 131 例 / contract-guards 族 / note-service 30）；真实库 E:\tool\zsk 与其 data 零触达；P0 三规则生效（零 emoji 功能图标 / 零紫粉渐变 / 零 AI 模板味）
>
> **符号记法约定**（承 batch4/uiux 头注纪律）：正文以 Unicode 码位（U+XXXX）表述符号字符，零字形直打；零 hex 色值字面量（token 以变量名指称，暗值以「暗值既有」指称）；文案定稿以各节文案表逐字为准。

---

## 0. 设计定位 · 裁定汇总 · 施工序映射

### 0.1 定位声明

- 本轮设计定位 = **契约承接 + 分歧闭合 + 施工粒度细化**（承 uiux §0 结论速览）：延期五件设计契约已全量在册于 batch4 §2-§5——本轮以 spec §7 九件视图清单为骨架，闭合 batch4 §7.4 分歧五面设计侧适配（D1/D2/D4/D5/D6，另 D3/D7 收敛登记），细化增量（kbd 族裁定 / 第二暴露面裁定 / 排期可见性 / 错误码族数据面核验），逐件锁定施工轮可消费粒度（布局算式 + 文案逐字 + token 行号 + 状态五态 + 预检义务）。
- 设计体系寄存器延续：Product 寄存器；DESIGN_VARIANCE=3 / MOTION_INTENSITY=2 / VISUAL_DENSITY=6（零调高）；手写 CSS+token（无 UI 框架）维持；新表面一律消费既有配方族——本轮新 CSS 类族七枚全表见 §9.4（全引既有 token，零新色值）。
- 本阶段零源码改动：文中全部「裁定/锁/建议」为 Phase 3 施工轮输入；零触碰红线面逐项登记（§9.8 预检义务）。

### 0.2 裁定汇总表（本轮设计侧落定——编排者可逐项否决）

| # | 裁定面 | 本轮裁定 | 关键理由（实读证据） |
|---|---|---|---|
| R1 | D1 C105 落位 | **五段 viewMode 'review'** + ItemList review 分支 + lib/review-session.ts 新建（spec §7 已裁）——设计侧适配承诺兑现：340px 窄列卡面算式（§4.2）+ 五段 flex-wrap 走查修订（§3.5） | spec §7 逐字「components/ 新建+ItemList viewMode==='review' 分支」；ListViewMode 五值类型已建（shared/types.ts:189 'list'\|'calendar'\|'database'\|'weekly'\|'review'） |
| R2 | D2 标签条落位 | **.app-body 中栏顶部 = 列表列顶部（340px，与 ItemList 同列容器）**——列表列上方叠置；标签容量算式 ≈2.3 枚 → 溢出为常态（AC-07 高频面）；阅读区 420px/双栏 210px 算式零改动保留 | spec §7「App.tsx .app-body 中栏顶部」+ architecture.md:57「.app-body 中栏顶部插 TabBar（与 ItemList 同列容器）」双源逐字；batch4 设计侧「阅读区列顶部」= 备选面登记（两案条形态/交互/视觉全同——容器宽度随裁定，batch4 D2「适配成本近零」逐字） |
| R3 | D3 双开语义 | **tab-state.ts 实现面逐字承接**：openTab 幂等唯一集 + tabId=noteId#instanceSeq + 窗格级双开（paneBNoteId 独立选择）——设计侧零增量 | tab-state.ts 头注「D3 裁定自证」（L17-27：同 noteId 不共现；双开承载 = paneBNoteId 窗格级而非双 tab 实例）+ QA 7 例钉死 |
| R4 | D4 ratio 交互 | **只读等分**：divider 不可拖纯视觉 1px border-strong；ratio 持久化 = prefs 缺省 0.5 只读消费（setSplit clamp [0.2,0.8] 纯核与 prefs-service v4 后端已建 = 预留面）；拖拽把手 = 扩展面登记（S4/用户反馈触发） | spec §3 不做清单「分屏拖拽把手高级交互（若 Phase 2 裁定只读比例）\| 设计师面裁定 D4」；batch4 §2.4 960 算式异议在册（ratio 0.2 → 窗格 84px 窄窗防御面）；spec §2 iter-4「ratio 持久化（prefs v4 已钉）」 |
| R5 | D5 CONFLICT 交互 | **既有乐观锁 window.confirm 逐字**（store.ts:941——batch4 §2.5 引证面）+ best-effort 刷新分态（B 非脏静默刷新 / B 脏草稿保留零强刷）+ 状态栏辅助披露词族兼容面登记 | batch4 §2.5 定稿面（「确认文案逐字不变」纪律承用）；watcher 回流协同两案同谱；EARS「CONFLICT UI 捕获先例」逐字 |
| R6 | D6 palette 分屏动作 | **零新增建议（44 顶格维持）**——分屏入口 = 标签条条尾常驻按钮（位置稳定语义）；若编排者裁纳入 → 44→45 受控三点套预登记（§6.4）+ view.split 零键位绑定 → kbd 零徽章纪律（AC-03） | spec §5「view.split 若入批=44→45 受控更新+本轮独立 D6 裁定（不得援引批 4 先例自动放行——架构师 advisory）」；uiux §7.3-3 纪律（新增动作先评审折叠/合并既有动作——本轮零合并候选）；bulk-pdf-plan.test.ts:57 toHaveLength(44) 钉实读 |
| R7 | D7 C106 入口面 | **spec iter-1「动作行双入口」逐字闭合**：四路入口表（§1.1）——palette note.encrypt（既有死入口修复）+ 动作行「加密」按钮（17→18 拥挤度登记）+ unlock 自动触发 + decrypt meta 徽标邻位 | spec §2 iter-1 逐字「动作行双入口」；batch4 §5.1 D7 两案同源收敛（同信号源 lib/note-key-dialog——动作面差异仅触发通道；OQ9 双入口原则） |
| R8 | kbd 徽章族 | **案 B 裁定：统一键帽语言 .kbd 类族**（search-kbd 样式族五要素泛化）；适用面 = palette 动作行徽章（4 枚映射）+ ReviewView 数字键帽（1/2/3）+ 快捷键表迁移（R12）；防通胀纪律四篇（§2.4）；QuickSwitcher = 零徽章面诚实登记 | 任务面「palette/QuickSwitcher/快捷键表三处呈现一致性」+ AC-03「有绑定者显示 kbd 徽章，无绑定者不显示假徽章」；Raycast 对标键帽独立元素化实证收敛面（uiux §3.3）；.search-kbd position:absolute 搜索框专属锚（global.css:517 实读）——inline 复用不可行，五要素泛化 = 案 A「样式族复用」与案 B「新类族」的载体合一 |
| R9 | 快捷键表第二暴露面 | **StatusBar 面裁定**（vs 设置面）：常驻可见可发现性 + 视频任务位点击先例 + 与到期位同面知识状态族 + 960px 累加宽可行；形态 = .status-link 可点击文本「快捷键」+ title 引导 + click = help.open 同信号源 | 任务面「StatusBar vs 设置面落位建议（给设计师面裁定）」；status-video-task 点击先例（StatusBar.tsx:44-59 cursor pointer + onClick + title）；C-8 零点击语义先例族（到期位纯文本——§7.1）；设置面 = 模态内面可发现性低（需先开设置） |
| R10 | ReviewView 排期可见性 | **评分后状态栏一次性轻提示「下次复习：{M月d日}」**（statusMessage kind info 既有族零新 CSS——5s 自清）；数据面 = SrsGradeResult.nextDue 已核实在位；评分按钮 title 间隔预测 = 扩展面首版零 | AC-05「披露下次复习时间」P0 逐字；SrsGradeResult {cardId,nextDue,interval,repetitions,dueRemaining}（shared/ipc.ts 实读）；statusMessage kind info 先例（store.ts:733「已保存快照」）；Anki 间隔披露惯例（uiux §3.8） |
| R11 | ReviewView 空态 | **单面收敛**：title「今天没有要复习的卡片」+ description「在笔记正文中以 srs 围栏块标记卡片，到期后系统会安排复习」+ 零动作——srs:due 数据面不可区分「零卡」与「有卡零到期」（total=0 同面）；batch4 双分支案修订登记 | AC-05「If 零到期，系统必须显示空态+标记卡引导」单面逐字；任务面「空态+标记卡引导」；SrsDueResult{due,total,generatedAt} 实读——total=今日到期数截断前口径，零到期时 total=0 不可判「有卡」；分支②「队列共 {n} 张，明天再来」否决（数据面 n≠0 不可得——诚实登记） |
| R12 | 帮助面板键位记号承载 | **tag-chip → .kbd 键帽迁移**（ShortcutHelpDialog.tsx:36 单点类名变更；formatCombo 文本零改动；tag-chip 类零删——标签面 ItemList.tsx:379/global.css:1048 零触） | R8 三面同语言一致性要求（同一键位记号跨面双形态 = 一致性违背面）；kbd 语义元素升级（SearchBar.tsx:242 kbd.search-kbd 先例同谱）；替代面 = 保持 tag-chip（既有面零改动——否决理由登记）；测试钉核验：ShortcutHelpDialog 零测试钉（2026-12-25 grep 全量 __tests__ 零命中） |

### 0.3 九件视图 × 迭代映射（施工序 = 架构师依赖序骨架）

| 迭代 | 视图/组件 | 设计节 | 施工承载面现状（2026-12-25 实读） |
|---|---|---|---|
| iter-1 | NoteKeyDialog | §1 | components/NoteKeyDialog.tsx 新建；信号源 lib/note-key-dialog.ts 已建（122L 全读——open/mode/busy/noteId + tryClose + useNoteKeyDialogState）；overlayOpen 第 21 项在位（App.tsx:256-259 isNoteKeyDialogOpen）；palette note.encrypt 动作已建（commands.ts:387-398——when 有选中 + openNoteKeyDialog('encrypt')——组件缺席 = 死入口，本轮修复） |
| iter-1 | kbd 徽章族 | §2 | CommandPalette.tsx renderRow 动作面（L172——现仅 tag-dot+title 零徽章）徽章增量；ShortcutHelpDialog.tsx:36 迁移；.kbd 新类族（本轮唯一新键位载体类）；QuickSwitcher 零徽章登记面（笔记条目零绑定） |
| iter-1 | badge-enc 徽标 | §8 | ItemList 三分支（L359/L421/L490——badge-lock 邻位）+ ViewerEditor viewer-meta（L1003 邻位）；lock-badge 钉零触（item-list-lock-badge.test.ts:41「接入点数=3」） |
| iter-2 | WeeklyView | §3 | components/WeeklyView.tsx 新建 + ItemList weekly 分支（database 分支 L601-613 后插）；weekly-stats.ts 纯函数已建（computeWeekRange/countWeeklyActivity 导出核验——零改动消费）；ViewModeSwitch 四段增量（CalendarView.tsx:77-99 现三段） |
| iter-3 | ReviewView | §4 | components/ReviewView.tsx 新建 + ItemList review 分支 + lib/review-session.ts 新建（五态信号源——未建核验在册）+ kb.ts srsDue/srsGrade 包装缺位（spec §5——preload 白名单已在 :124-130） |
| iter-3 | StatusBar 到期位 | §7 | StatusBar.tsx 增量（右组 MCP 末位零触——L71-74）；srs:due total 口径（ipc.ts:289-293 实读） |
| iter-4 | TabBar | §5 | components/TabBar.tsx 新建；tab-state.ts 六纯函数已建（163L 全读）；selectNote 伴生接线（R11——architecture.md:57 lib wrapper 或函数体最小增量择一登记） |
| iter-4 | 分屏双 pane | §6 | App.tsx 右区容器 + ViewerEditor noteId prop 参数化（缺省分支零行为变化）；view-state split 切片断链修复（R13——view-state.ts 实读现仅 {viewMode,dbSubView}）；view.split 动作若入批（R6） |
| iter-5 | C121 分片 / C120 虚拟滚动 / 基线三点 / 引导轻面 | 承接行 | batch4 §1 C100 视觉零差异契约逐字承接（设计零增量——登记面）；viewer-chunk.ts/virtual-list.ts 纯函数已建待接线；item-list-search.test.ts:27 受控更新义务；引导轻面 = §9.2 空态词族全表行动引导审计 + §7 状态栏引导位（到期位 title + 第二暴露面） |

### 0.4 design-tokens 增补判定：零增补

本轮零新增颜色/间距/字号/动效/图标 token——design-tokens.json / design-tokens.css sidecar 沿用 batch4 在册面（deliverables/expert-team-20/batch4/，uiux §1 机器可读产出物说明逐字），本轮不另出新文件。新 CSS 类族七枚（§9.4）全引既有 token 分区；结构值（width/height/max-width/行高数值档）循 batch4 §0.1/§11 豁免口径（宽高族不在 tokens.test ④ 治理面——C-20 登记同谱）。

---

## 1. NoteKeyDialog 密钥对话框（iter-1 · C106 组件施工 · R7 入口面闭合 · 死入口修复）

**七要素映射**：入口与落位 = §1.1；三态形态 = §1.2；错误三分类 = §1.3；交互 = §1.4；状态五态 = §1.5；文案表 = §1.6；token/a11y/暗色/窄窗/图标 = §1.7。

### 1.1 入口面四路（D7 闭合——spec iter-1「动作行双入口」逐字）

| 入口 | 触发 | 信号源调用 | 状态面 |
|---|---|---|---|
| ① palette 动作 note.encrypt | mod+k → 搜索「加密」→ Enter（when = 有选中——commands.ts:394 既有守卫逐字） | openNoteKeyDialog('encrypt', noteId) | 动作已建组件缺席 = 死入口；本轮组件施工 = 修复（palette execute 先关面板再 run 既有语义——ActionRow 焦点回还零新机制） |
| ② 动作行「加密」按钮 | viewer-actions 文本按钮（文本「加密」+ title「加密笔记——整篇密文存储」；可见性 = 有选中且非加密态——加密态隐藏零噪音，解密入口 = meta 徽标邻位④） | 同信号源（OQ9 双入口原则防行为分叉——clip.open/note.attributes 先例同构） | 新建——动作行 17→18 按钮拥挤度如实登记（viewer-actions flex-wrap Bug #3 防御在位——ViewerEditor.tsx:811/L866 实读；rig P2-7 口径）；纯文本零新图标名（批 3 C-2 两字节奏族——全名由 title 承载） |
| ③ unlock 自动触发 | 打开加密笔记（selectNote → note:read EncryptedError('locked')）→ 解锁浮层自动浮现（零点击前置——spec §7「入口=自动」逐字） | openNoteKeyDialog('unlock', noteId) | 浮层取消/关闭 = 锁态披露面在位（§1.2——非死路：披露面 [解锁查看] 按钮重开浮层） |
| ④ decrypt meta 邻位 | 解锁后阅读面 viewer-meta 行「已加密」徽标邻位 [解密] btn-sm（title：解除加密，笔记恢复为明文存储） | openNoteKeyDialog('decrypt', noteId) | 零 palette 动作（batch4 §5.1 表面态入口自足裁定——批 3 §6.2 先例谱） |

**锁定态渲染面**（iter-1「锁定态渲染」逐字）：密文笔记被打开且会话无密钥 = ③ 自动解锁浮层；取消/关闭 = 正文区锁态披露面（batch4 §5.3 逐字：「这篇笔记已加密，内容不显示。」+ [解锁查看] btn——零密文原文呈现，密文对 UI 无阅读价值呈现 = 噪音）；编辑态锁定 = MarkdownEditor 只读呈现 + 解锁引导（编辑前置解锁——note:update EncryptedError 零写面路由，batch4 §5.6 承接；锁定笔记零草稿语义 draft-guard 既有面零触）。

**挂载面**：App.tsx 浮层挂载清单条件挂载（useNoteKeyDialogState().open——App.tsx:419-453 族）；overlayOpen 第 21 项已位在位（App.tsx:256-259）——**零新增模态面**（spec §5 逐字「NoteKeyDialog 挂载即用既有槽位」）。

### 1.2 对话框壳与三态表单（batch4 §5.4 逐字承接）

```
[对话框壳]  modal-mask + modal（--layout-modal-width 480px 标准档——global.css:1553-1596；
            零 modal-wide）+ modal-title + modal-actions 家族配方；
            信号源 useNoteKeyDialogState() 消费（open/mode/busy/noteId 四键——lib/note-key-dialog.ts 已建）
[encrypt 态] modal-title「加密笔记」+ form-hint「整篇笔记将被加密为密文存储。」
            + 口令双输入：form-label「口令」/「确认口令」+ editor-input type=password ×2
              （siyuan-token 同配方 SettingsDialog.tsx:666-688；placeholder「设置一个口令」/「再次输入口令」）
            + 硬闸披露常驻「密钥丢失将无法恢复此笔记。」（micro——不可恢复性零后门，词族逐字）
            + 口令强度披露词族（micro——暴力抵抗边界诚实）+ 边界披露行常驻
            + [取消] btn ｜ [加密] btn btn-primary 右置（busy「加密中…」任务锁）
[unlock 态] modal-title「笔记已加密」+ form-hint「笔记已加密——输入密钥解锁（本会话有效）」
            + 密钥行：form-label「密钥」+ password（placeholder「输入加密时设置的密钥」+ autofocus——
              CaptureWindow/QuickCaptureOverlay 同谱；渲染层密钥零回显零持久——一次性载荷传输面即弃）
            + 边界披露行常驻 + 会话披露行常驻 + 错误近场（三分类 §1.3）
            + [取消] btn ｜ [解锁] btn btn-primary 右置（busy「解锁中…」任务锁）
[decrypt 态] modal-title「解密笔记」+ form-hint「解密后笔记将以明文保存。」（明文落盘确认——安全姿态显式）
            + 密钥复输（placeholder「再次输入密钥」——持钥校验面）
            + [取消] btn ｜ [解密] btn btn-primary 右置（busy「解密中…」任务锁）
[任务锁]    busy = 遮罩/Esc 不关 + 按钮禁用（importDialog/clipDialog 锁定族同纪律——setNoteKeyBusy 信号源在位）；
            Esc = 取消零写面 + 清空密钥输入（安全卫生零草稿——batch4 附录 C-12 分立裁定逐字）；
            Enter = 提交（输入框 Enter 提交惯例）；busy 期 openNoteKeyDialog no-op（信号源 L94-96 在位）
```

会话披露行定稿（主案 = 会话内存，batch4 §5.2/§5.4 裁定承接）：「密钥仅用于本次会话解密，不写入磁盘；应用重启后需重新输入。」——safeStorage 变体 = 升级路径 batch 4+ ADR-007 候选登记（本轮零面）。

### 1.3 错误三分类 × IpcResult 五类码族对齐（本轮数据面核验增量）

主侧错误族已核实在建：**NoteCryptoError**（src/core/note-crypto.ts:68-82）——kind 三值字面量联合 'wrong-passphrase' | 'corrupt' | 'unsupported-version' + CoreError code 映射逐字：**wrong-passphrase → VALIDATION / corrupt → INTERNAL / unsupported-version → INTERNAL**（note-crypto.ts:82）。IpcResult 五类码族对齐面：IpcErrorCode = 'CONFLICT' | 'INVALID_PATH' | 'NOT_FOUND' | 'VALIDATION' | 'INTERNAL'（shared/ipc.ts:302 实读）；ipc.ts:105-108 频道注释「解密失败三分类披露——NoteCryptoError → IpcResult error code + 中文 message 词族」核实在位。

**近场文案映射表**（设计侧定稿权威 = batch4 §5.8 文案表——UI 近场取设计师词族为准；主侧 message = 诊断面；构造轮 kind → 文案映射单点承载）：

| kind | IpcResult code | 近场文案（逐字定稿） | 输入面 |
|---|---|---|---|
| wrong-passphrase | VALIDATION | 「密钥不正确，请重新输入。」（form-hint-error 近场——global.css:1598-1624 form 族） | 输入保留（重输通道在位——篡改与异口令密码学不可区分，note-crypto.test.ts:126-131 披露层合并登记承接） |
| corrupt | INTERNAL | 「密文数据损坏，无法解密。」+ [取消]（零重试语义——修复面 = 备份还原既有链 C06/C91，指引文案不入浮层零噪音） | — |
| unsupported-version | INTERNAL | 「不支持的加密版本。」（哨兵版本段 ≠1 判别面——note-crypto.ts:132 同源） | — |
| 其他（IO 类） | messageOf | 状态栏分类披露（run() 中文既有消息族——错误中文不暴露技术细节纪律） | — |

零内容丢失纪律：失败读/失败解密零写面——密文文件零触达，零半成品落盘（batch4 §5.5 承接逐字）。

### 1.4 交互语义

- 成功三面（batch4 §5.6 逐字承接）：encrypt 成功 = 会话密钥注册 + 视图保持明文呈现（零再输摩擦——加密后本会话仍可读）+ badge-enc 徽标浮现（§8）+ statusMessage「已加密，已排除出思源同步范围」；unlock 成功 = 浮层关 + 密钥注册 + 正文明文渲染（note:read 重读透明解密面可达）+ 徽标恒在 + [解密] 按钮在位；decrypt 成功 = statusMessage「已解密，笔记恢复为明文存储」+ 徽标消失 + 正文维持明文（零闪变——内容同源）+ 会话密钥删除。
- 幂等面：unlock 密钥已在 = 成功 no-op（ai:cancel 幂等先例族——ipc.ts:107 注释面核实）。
- 已加密再操作披露双面（batch4 §5.8 逐字）：palette 探测轻提示「该笔记已加密」（状态栏）｜动作行 VALIDATION 拒绝词族「笔记已加密——请先解密或经解密面处理」（note-crypto.ts:876-877 载荷注释面同源核实）。
- Esc 层序：closeTopLayer noteKeyDialog 层（工具对话框族段末——clipDialog 之后 lightbox 之前；batch4 §10 插位在册；信号源 tryCloseNoteKeyDialog 已建 L118-121）。

### 1.5 状态五态（batch4 §5.7 承接 + 组件施工细化）

| 态 | 设计 |
|---|---|
| 加载 | 三态 busy = 按钮文案（「加密中…/解锁中…/解密中…」）+ 禁用 + 任务锁（遮罩/Esc 不关——exportDialog/backupDialog 锁定族同纪律）；解锁浮层浮现 = 同步态零加载 |
| 空 | 不适用（锁态面恒在语义——登记；未加密笔记零加密面零噪音） |
| 错误 | 三分类近场（§1.3 映射表）+ 状态栏分类披露；失败零写面零内容丢失 |
| 有值 | 三态表单常态面（encrypt = 口令双输入 / unlock = 密钥输入 / decrypt = 密钥复输） |
| 边界 | 密钥遗失 = 零恢复面（硬闸披露前置「密钥丢失将无法恢复此笔记。」——诚实登记）；Esc 清空密钥零残留；C55 锁 × C106 加密双徽标共存（§8.4）；任务锁期浮层不关（模态纪律） |

### 1.6 文案表（定稿——batch4 §5.8 逐字承接 + 本轮增量两行）

| 文案项 | 定稿文案 | 载体 |
|---|---|---|
| 徽标文本 | 已加密（title：已加密 · 已排除出思源同步 · 密文对外部工具与 MCP 不可读） | .badge-enc（§8——batch4 名 .badge-encrypted 本轮按 spec §7/R6 定稿 badge-enc） |
| 列表行标题占位 | 加密笔记（整文件密文首版裁定——batch4 附录 C-10） | list-item-title |
| 锁态披露面 | 这篇笔记已加密，内容不显示。 + [解锁查看] btn | 正文区披露块（form-hint 族字号 + text-dim） |
| unlock 态·标题/说明 | 笔记已加密 ｜ 笔记已加密——输入密钥解锁（本会话有效） | modal-title ｜ form-hint |
| 密钥行（unlock/decrypt） | form-label「密钥」+ password（placeholder「输入加密时设置的密钥」/「再次输入密钥」） | form-row + editor-input |
| 边界披露行（三态通用） | 加密笔记将排除出思源同步范围；密文对外部工具与 MCP 不可读。 | form-hint micro 常驻 |
| 会话披露行（主案） | 密钥仅用于本次会话解密，不写入磁盘；应用重启后需重新输入。 | form-hint micro |
| encrypt 态·标题/说明 | 加密笔记 ｜ 整篇笔记将被加密为密文存储。 | modal-title ｜ form-hint |
| encrypt 态·口令行 | 口令 + 确认口令复输（placeholder「设置一个口令」/「再次输入口令」） | editor-input password ×2 |
| encrypt 态·硬闸披露 | 密钥丢失将无法恢复此笔记。 | form-hint micro 常驻（词族逐字——任务面「不可恢复性披露硬闸」）+ 口令强度披露词族 |
| 错误·口令错误 | 密钥不正确，请重新输入。 | form-hint-error 近场（输入保留——三分类①） |
| 错误·密文损坏 | 密文数据损坏，无法解密。 | form-hint-error 近场（三分类②——零重试语义） |
| 错误·版本不支持 | 不支持的加密版本。 | form-hint-error 近场（三分类③） |
| 动作（三态） | 取消 ｜ 加密 / 解锁 / 解密（btn-primary 右置；busy「加密中…/解锁中…/解密中…」） | modal-actions |
| decrypt 态·确认 | 解密后笔记将以明文保存。 | form-hint |
| 解密按钮（入口④） | 解密（title：解除加密，笔记恢复为明文存储） | btn-sm（徽标邻位） |
| 成功·加密/解密 | 已加密，已排除出思源同步范围 ｜ 已解密，笔记恢复为明文存储 | statusMessage |
| 已加密再操作（双面） | 该笔记已加密（palette 探测轻提示）｜ 笔记已加密——请先解密或经解密面处理（动作行 VALIDATION） | 状态栏 ｜ VALIDATION 信封 |
| **本轮增量①** 动作行加密按钮（入口②） | 加密（title：加密笔记——整篇密文存储） | btn-sm 文本按钮（viewer-actions 尾部——17→18 登记） |
| MCP/同步披露框架 | 笔记已加密，密文对外部工具不可读。 ｜ 笔记已加密，已排除出同步范围 | MCP isError ｜ planner skip reason（施工消费——batch4 §5.5 词族承接零改动） |

### 1.7 token / a11y / 暗色 / 窄窗 / 图标

- **token**：modal 族（global.css:1553-1596——mask blur(2px)/z-index 100/kb-fade-in/kb-rise-in）+ form 族（L1598-1624——form-row/form-label/form-hint/form-hint-error）+ editor-input（siyuan-token 同配方）+ btn/btn-sm/btn-primary（L555-637）——全既有零新增；零新色值。
- **a11y**：modal-mask 焦点圈定 + 遮罩点击关（任务锁期不关）；密钥输入 label 关联（form-label 既有形态）+ autofocus；[加密]/[解锁]/[解密]/[取消] Tab 序 + Enter 提交；错误近场全文本通道（form-hint-error + messageOf 中文——零色依赖）；浮层纪律 = noteKeyDialog 层序插位（batch4 §10 在册）+ overlayOpen 21 项既有（零新增）+ 零自建 window Esc 监听。
- **暗色**：零新颜色 token → 暗色分区（global.css:201-302）零改动全族自动适配；modal 族暗值既有；--badge-lock 暗值既有（batch4 §5.9 L261-262 对校面）。COLOR_TOKENS 名单零改动。
- **窄窗**：modal 480px ≤ 960px 窗（居中 + max-height 86vh 滚动既有）；密钥行 editor-input min-width:0 + 按钮组 nowrap（Bug #4 口径控件组整块）；披露行/说明行自然折行（内容行）。
- **图标面**：零新增名（纯文本 + 输入面；徽标文本形态零图标先例 badge-lock/badge-sync 同谱；alert-triangle 零复用——加密为中性状态非错误语义，batch4 §5.13 逐字）。

---

## 2. kbd 徽章族（iter-1 · C122 · 裁定 R8/R12）

**七要素映射**：最终裁定 = §2.1；样式规格 = §2.2；三面消费一致性 = §2.3；防通胀与覆盖审计 = §2.4；纯键盘旅程 = §2.5；token/a11y/暗色/窄窗/图标 = §2.6。

### 2.1 最终裁定（案 B 裁定——统一键帽语言）

**裁定 = 案 B：新 .kbd 键帽类族，统一键帽语言**；案 A（search-kbd 样式族复用）与案 B 在**载体上合一**、在**适用面**上取案 B 精神扩展：

- 合一论证：.search-kbd 为 position:absolute 搜索框专属锚（global.css:516-530 实读——L517 absolute + right 8px + top 50% translateY）——**inline 行内复用不可行**（palette 行尾/评分微行/帮助表面均静态 inline 承载）。「search-kbd 样式族复用」的施工学唯一形态 = 五要素泛化新类 .kbd——即案 A 的样式血统与案 B 的新类载体是同一事物；两案真实分叉仅在**适用面范围**（案 A 全键位提示面 vs 案 B Phase 1 限数字键面）。
- 适用面裁定：Phase 1「限数字键面」在 AC-03（palette 条目徽章必须存在）与任务面（三处呈现一致性）双约束下**扩展为全绑定提示面**——palette 动作行徽章（formatCombo 产出）+ ReviewView 数字键帽（1/2/3）+ 快捷键表面（R12 迁移）。防通胀不改由纪律四篇承载（§2.4）而非适用面收窄——键帽语义 = 可按键，凡有真实键位绑定处皆合法键帽面；无绑定处零键帽（假徽章禁令同谱）。
- 记号单一来源不动：formatCombo（shortcuts.ts:119-130——'mod+k' → Win 'Ctrl K' / Mac U+2318 族判别）零手写键位字符串；键帽仅承载 formatCombo 产出。

### 2.2 样式规格（键帽尺寸/边框/底色 token 引用——任务面逐项）

```
.kbd = inline-block 键帽（本轮唯一新键位载体类族；五要素 = .search-kbd 逐要素承用——global.css:516-530）：
  尺寸    padding 1px var(--space-sm)（6px 档——L152-161）+ line-height 16px（键帽高 ≈18px 含边框——
          search-kbd 同档零另造）；行内垂直对齐经 flex 容器保证（palette-row/btn-icon gap 语汇——
          L587-591 同谱）
  边框    1px solid var(--border)（L12-30 表面族——发丝框语汇）
  底色    var(--surface)（键帽面 = 表面浮起语义——search-kbd 同底）
  字色    var(--text-faint)（弱化档——键位记号非内容主角）
  圆角    var(--radius-xs) 6px（L117-124 圆角族 2xs/xs 档）
  字体    var(--font-mono) Consolas 族（L143）+ var(--font-size-micro) 11px（L134-143 字号族最小档）
与 search-kbd 视觉区分度 = **零区分（同语言裁定）**：五要素逐要素同谱——区分度需求经「 carrier 形态」
  承载而非视觉分化：.search-kbd = 绝对定位悬浮徽章（搜索框专属锚 + 空查询条件渲染——SearchBar.tsx:242
  既有面零触）；.kbd = inline-block 静态键帽（行尾/微行/表面 inline 承载）。同一键位记号跨面同视觉
  （三处一致性锚）；视觉分化 = 制造两套键帽语言（否决登记）。
暗色：零新颜色 token → 暗色分区零改动全族自动适配（--surface/--border/--text-faint 暗值既有）。
```

### 2.3 三面消费一致性裁定（palette / QuickSwitcher / 快捷键表）

**① CommandPalette 动作行徽章（新建面）**：动作行 = [tag-color-dot?] + palette-row-title（flex:1 min-width:0——global.css:2261-2274）+ **.kbd 徽章行尾**（title flex:1 自然推徽章至行尾——零布局子类新增）。有绑定者显徽章（内容 = formatCombo 产出）、无绑定者零渲染（AC-03「无绑定者不显示假徽章」逐字）。**语义映射表（四枚——构造轮映射单点承载，键位文本 formatCombo 单一来源）**：

| palette 动作（id · label） | 注册表绑定（id · keys） | 徽章（Win/Mac formatCombo 产出） |
|---|---|---|
| help.open · 快捷键帮助（commands.ts:664 族） | help.open · ?（shortcut-table 注册面） | ? |
| view.focus · 切换焦点模式 | focus.toggle · mod+e（when 有选中非编辑无批量） | Ctrl E / U+2318 E |
| note.daily · 每日笔记 | daily.open · mod+d | Ctrl D / U+2318 D |
| note.capture · 快速收集 | capture.open · mod+j | Ctrl J / U+2318 J |

其余 40 动作零绑定零徽章（search.focus/editor.save/overlay.close/palette.open/switcher.open 五枚注册绑定无 palette 动作对应面——搜索框/topbar/浮层自指面；笔记条目行零绑定）。注册表 9 枚全清单实读核验（shortcut-table.ts:325-452）。

**② QuickSwitcher = 零徽章面诚实登记**：QuickSwitcher 条目 = 纯笔记（无动作行——QuickSwitcher.tsx 实读 113L：行 = badge+title+time）；笔记条目零键位绑定 → 零徽章（AC-03 假徽章禁令同谱——审计结果诚实登记非缺失）。三处一致性锚 = 有徽章处同语言；本表面无徽章存在。扩展面：未来笔记条目键位绑定面（若有）消费同 .kbd 族。

**③ 快捷键表面（ShortcutHelpDialog）迁移（R12 裁定）**：L36 tag-chip → kbd.kbd 单点类名变更（`<span className="tag-chip">` → `<kbd className="kbd">`——formatCombo 文本零改动；四组分类表结构零改动；4 条静态 form-hint 行 L45-48 零触）。理由：同一键位记号（如 ? / Ctrl K）跨 palette 徽章与帮助表面同语言（任务面「三处呈现一致性」要求）；kbd 语义元素升级（SearchBar.tsx:242 kbd 元素先例同谱）；tag-chip 类零删（标签面 ItemList.tsx:379 / global.css:1048-1062 零触）。测试钉核验：ShortcutHelpDialog 零测试钉（grep 全量 __tests__ 零命中——迁移安全面）。替代面登记：保持 tag-chip = 既有面零改动，但同键双形态 = 一致性违背——否决理由在册。

### 2.4 防通胀纪律四篇 + 高频动作键位覆盖审计

**防通胀纪律（Phase 1 案 B 精神承接——扩展适用面下纪律不改）**：
1. 有绑定者显徽章，无绑定者零渲染（假徽章禁令——AC-03 逐字）；
2. 非键盘面零键帽（TabBar/分屏/计数卡/徽标/按钮面零键帽——键帽语义 = 可按键，纯指针面零键帽语义）；
3. formatCombo 单一来源（零手写键位字符串——shortcuts.ts:119-130 平台判别单点）；
4. 既有面零触（.search-kbd 搜索框专属锚零改动；tag-chip 标签面零删；帮助面板四组表结构零改动）。

**高频动作键位覆盖审计表**（spec iter-1「高频动作键位覆盖审计」+ prd C122 验收「至少：搜索/快速切换/palette/视图切换/复习/快收集」逐项）：

| 高频面 | 键位承载 | 审计结论 |
|---|---|---|
| 搜索 | mod+f（search.focus——同键两义分派：有选中非编辑态 → openInNoteFind 文内搜索，否则搜索框聚焦；shortcut-table 注册面） | 已覆盖——搜索框 search-kbd 既有徽章（SearchBar.tsx:242）+ 注册表面 |
| 快速切换 | mod+o（switcher.open） | 已覆盖——注册表面 |
| palette | mod+k（palette.open） | 已覆盖——注册表面 |
| 视图切换 | **零绑定**（分段控件点击 + palette view.* 动作双通道） | 诚实登记：无键位绑定零假条目（R7 纪律同谱）；若增 TabBar/视图切换键族 = 注册表冲突预检义务（spec §5 R7——mod+数字族现空缺，architecture.md:55 候选面在册；本轮默认零新增——Tab 序既有面足用，扩展面 S4 触发） |
| 复习 | **会话局部键 1/2/3 + Space/Enter 翻面 + Esc 中止**（非注册面——spec §5 逐字「ReviewView 1/2/3=会话局部键非注册面」；SlashMenu 局部键先例族） | 承载面 = ReviewView 屏上键帽微行（§4.3——使用点上下文披露）；AC-G5 局部键非注册面头注登记义务随 lib/review-session.ts 施工履行；帮助表面零会话键条目（裁定：会话局部键入全局帮助表面 = 误按预期风险面——用户于非会话语境按 1/2/3 无响应；屏上披露优于静态表查——登记） |
| 快收集 | mod+j（capture.open） | 已覆盖——palette 徽章（§2.3 ①映射表）+ 注册表面 |

### 2.5 纯键盘旅程三段键链（AC-03「搜索→打开→文内搜索全程零鼠标」）

| 段 | 键链 | 承载核验（实读） |
|---|---|---|
| 搜索（找笔记） | mod+k → 输入查询 → U+2191/U+2193 循环移动高亮（palette 键盘面既有——CommandPalette.tsx:6/L188-195 实读：方向键循环 + Enter/点击执行，Esc 走全局注册表） | 零鼠标可达 ✓——kbd 徽章面（mod+k 注册表面）提升键链可发现性 |
| 打开 | Enter（palette 行执行——先关面板再 run 既有语义）→ selectNote 打开笔记（伴生 openTab 接线——R11 iter-4 后标签面同步） | 零鼠标可达 ✓ |
| 文内搜索 | mod+f（search.focus 第二义——有选中非编辑态 → openInNoteFind 文内搜索；shortcut-table 同键两义分派注册面） | 零鼠标可达 ✓——打开笔记后 mod+f 即文内搜索（搜索框徽章 search-kbd 空查询态披露 mod+f 记号） |

设计侧结论：三段键链全部承载于既有注册面 + palette 既有键盘面——**零新键位**（AC-03 零鼠标 = 可发现性问题非可达性问题；C122 键帽徽章 + 帮助表面 + 第二暴露面三通道解决可发现性）。C123（ItemList U+2191/U+2193 行级键盘流）= spec §3 不做清单在册（v0.22 候选）——本旅程不经 ItemList 行（palette 路径替代），零依赖 C123。

### 2.6 token / a11y / 暗色 / 窄窗 / 图标

- **token**：零新增 token 零新增字面量（.kbd 全消费既有七枚：--border/--surface/--text-faint/--font-mono/--font-size-micro/--radius-xs/--space-sm）。
- **a11y**：kbd 语义元素（帮助表面迁移后 = kbd.kbd——屏幕阅读器键位记号语义通道）；palette 徽章 = 文本通道（aria 面：徽章为动作行可访问名补充——title 零新增必要，formatCombo 文本已可读）；焦点可见零改动（focus-visible 全局 2px accent outline——global.css:382-385）。
- **暗色**：零新颜色 token → 暗色分区零改动；COLOR_TOKENS 零改动。
- **窄窗**：palette 行尾徽章随 title ellipsis 压缩零溢出（palette-row-title min-width:0 既有——flex 徽章自然让位）；帮助表面键帽 18px 高档 vs tag-chip 20px——行高零溢出（form-inline 既有 flex）。
- **图标面**：零新增名（键帽 = 文本载体非图标面）。

---

## 3. WeeklyView 周度回顾（iter-2 · C101 组件施工）

**七要素映射**：入口与落位 = §3.1-§3.2；计数卡 = §3.3；随机回顾 = §3.4；空态 = §3.5（并入 §3.6 五态）；分段档数 = §3.5；状态五态 = §3.6；文案表 = §3.7；token/a11y/暗色/窄窗/图标 = §3.8。

### 3.1 入口与落位（分段第四段 + ItemList weekly 分支）

- **入口双轨**：① ViewModeSwitch 第四段「周度回顾」（.list-view-switch 分段控件族零新控件——CalendarView.tsx:77-99 现三段扩四段；AC-04「分段控件第四段或 palette『周度回顾』进入」逐字）② palette view.weekly（commands.ts:191-201 已建——OQ9 双入口同信号源 lib/view-state setViewMode 编排单点 + 互斥收敛 store.set({viewTrash:false,viewTodos:false}) 既有逐字复用）。段标签 = palette 动作 label 逐字「周度回顾」（OQ9 双入口同名纪律——view.calendar/view.database 先例同谱）。
- **分支落位**：ItemList viewMode==='weekly' 分支（database 分支 L601-613 之后、普通列表之前插入——分支链序零改动：viewTrash → viewTodos → 搜索 → viewMode（calendar/database/weekly/review）→ 普通；searchHits 优先于 viewMode 既有语义逐字承用——清除搜索恢复周度背景视图）。
- **死端消除语义**：现网 viewMode='weekly' 落入普通列表默认分支（无 weekly 分支——viewSignature 已含 viewMode 重建签名零新增项，ItemList.tsx:235 实读）——本轮分支施工 = 死端消除（spec §1 核心问题「view.weekly 死端」逐字）。
- **list-header**：weekly 分支 header = ViewModeSwitch 单控件（「共 N 条」/排序/批量零渲染——batch4 §3.1 C-22 裁定承接：计数语义 = 卡面承载，「共 N 条」为列表行数语义与周度聚合语义不匹配；排序语义不适用——只读聚合无行序）。
- **数据面**：weekly-stats.ts 纯函数已建核验（lib/weekly-stats.ts——computeWeekRange(now)/countWeeklyActivity 导出 + WeekRange/WeeklyActivityCounts/NoteActivityTimes 类型——**零改动消费**，spec §7 契约列逐字）；自然周周一起算（batch4 §3.3 周窗口径承接——localDateStamp 时区纪律同族）。

### 3.2 布局与计数卡（batch4 §3.2 逐字承接——340px 列表列原生面零修订）

```
[list-header]  ViewModeSwitch（四段/五段——§3.5 档数裁定）单控件
[计数卡区]    2×2 网格（grid-template-columns: repeat(2, 1fr) 结构值；gap = --space-lg 既有档）
  ├ 卡 × 4：--surface 底 + 1px --border + --radius-sm + padding var(--space-xl)（db-board-card 同配方族
  │          global.css:4257-4268——卡片族零新体系；底 = surface 对列表列画布分层——batch4 §3.2 定稿面）
  │    行 1 标签 = micro 组头弱化四 token（11px/600/--text-faint/0.08em——palette-group-title 同配方
  │          global.css:2252-2259 实读）：本周新增 / 本周编辑 / 最近回顾 / 待办完成
  │    行 2 数字 = --font-size-xl 16px + 600 字重 + --text（数据强调档既有字阶零新档；
  │          零值诚实呈 0——非隐藏非破折号；待办完成卡值 = 「完成 x / 总计 y」现状态口径）
  │    边界披露微行（卡 3/4 条件渲染）：「最近回顾（现有数据源无周窗时间戳）」/「待办完成（现状态）」
  │          ——micro --text-faint（batch4 §3.3 数据源裁定 D12 承接——诚实双承载）
[队列区]      组头「随机回顾」（micro 组头四 token）+ [随机回顾] btn（§3.4）
```

四计数语义与数据源（batch4 §3.3/D12 收敛承接）：本周新增 = meta.createdAt 周窗内计数；本周编辑 = meta.updatedAt 周窗内计数；最近回顾 = prefs.recent 现有条数（零时间戳面——披露微行承载）；待办完成 = todo-extract「完成 x / 总计 y」现状态（零完成时刻字段——披露微行承载）。任务面「本周新增/本周编辑/回顾/待办完成」中「回顾」= 定稿「最近回顾」简指（D12 裁定词族——本轮定稿以 batch4 §3.7 文案表逐字为准）。

### 3.3 计数卡交互语义

零交互只读聚合面（卡零点击语义——非 button 零 affordance 暗示；hover 零变化——只读卡语汇，batch4 §3.5 承接）。

### 3.4 随机回顾按钮（纯文本——batch4 承接）

- **[随机回顾] btn（btn 族纯文本）**：view.randomReview 既有动作同信号源（commands.ts:250 族已建——OQ9 双入口；pickRandomNote 均匀随机抽取 shared/random-review.ts：排除当前选中 + 空池返回 null → 状态栏轻提示既有语义）。纯文本零图标（batch4 §3.12「[随机回顾] 按钮纯文本（TemplateDialog/SlashMenu 零图标先例同族）」——任务面「随机回顾按钮纯文本（batch4 承接）」逐字）。
- **空池承载 = 既有状态栏轻提示链零改动**（C36 先例口径——零 EmptyState 面：队列区按钮恒在，空池点击轻提示诚实披露——非空态语义）。
- 抽取成功 = openNote 阅读区呈现（既有 view.randomReview 语义零改动）；**零 SRS 耦合**（随机回顾 C36 无排期 vs 闪卡复习 C105 排期队列——两语义面零耦合，跨面引流不做，batch4 §3.4 逐字）。

### 3.5 ViewModeSwitch 档数裁定（四段 → 五段联动——D1 适配承诺兑现）

- **档数 = 五段**（R1 联动）：列表 / 日历 / 数据库 / 周度回顾 / 复习视图——段标签 = palette label 逐字（view.weekly「周度回顾」/ view.review「复习视图」——commands.ts:192/207 实读）。CalendarView.tsx:78-82 segments 数组类型扩 ListViewMode 五值 + 两枚条目（施工面——类型已建 types.ts:189 零改动）。
- **960px 单行承载算式**：15 字（列表 2+日历 2+数据库 3+周度回顾 4+复习视图 4）× 12px ≈ 180px + 五段 padding（--space-md 8px ×2 ×5 = 80px）+ 容器 padding/border ≈ 266px < 列表列内容宽 ≈308px（340 − 双侧 --space-3xl 16px）——**weekly/review 分支 header（单控件）单行承载 ✓**；普通列表 header 五段 + 共 N 条 + 排序 + 批量 = list-header-bulk flex-wrap 既有防御（global.css:2088-2096 Bug #4 口径——控件组整块折行）→ **双行如实登记**（batch4 §3.11 四段算式按五档重算修订——uiux §7.3-2 走查义务履行；rig 走查面 §9.7）。
- 激活段 aria-pressed 双通道既有（CalendarView.tsx:88-93 实读——role="group" aria-label「视图切换」容器零改动）。

### 3.6 状态五态（batch4 §3.6 逐字承接）

| 态 | 设计 |
|---|---|
| 加载 | 零独立加载态——聚合为只读 O(周窗) 同步计算（notes 数据 store 既有泵——卡面随 notes 就绪即渲染；C100 协同零热点路径新增） |
| 空 | **四计数全零（新库/零活动周）= EmptyState 全表面**：calendar-days glyph lg +「本周还没有动静」+「新建一条笔记，或随机回顾已有笔记，让本周的计数动起来」+ actions 两按钮 [新建笔记] [随机回顾]（createBlankNote/pickRandomNote 既有动作——双入口原则）；卡区隐藏（零卡 + EmptyState 叠加冗余禁）。行动引导审计（iter-5 引导轻面）：具体行动双通道（新建/回顾）✓ |
| 错误 | 聚合纯函数零 IPC 零失败面（只读同步计算——错误态不适用登记）；随机回顾空池 = 状态栏轻提示既有链 |
| 有值 | 计数卡 2×2（零值诚实呈 0）+ 队列区 |
| 边界 | 部分活动周 = 零值卡诚实呈现（零项弱化 = text-faint 既有族——行动引导由队列区 [随机回顾] 承载恒在）；超长周窗 = 纯数字零渲染压力；视图切换防全量重渲（viewSignature 既有——C84 EARS 协同） |

### 3.7 文案表（定稿——batch4 §3.7 逐字承接）

| 文案项 | 定稿文案 | 载体 |
|---|---|---|
| 分段第四段 | 周度回顾 | list-view-switch-seg |
| 计数卡标签 ×4 | 本周新增 ｜ 本周编辑 ｜ 最近回顾 ｜ 待办完成 | micro 组头四 token（D12 数据源裁定承接） |
| 计数卡数字 | {n}（零值呈 0；待办完成卡 = 「完成 x / 总计 y」现状态口径） | font-size-xl 600 text |
| 边界披露微行 ×2 | 最近回顾（现有数据源无周窗时间戳）｜ 待办完成（现状态） | micro text-faint 卡 3/4 条件渲染 |
| 队列区组头/按钮 | 随机回顾（空池轻提示既有文案零改动） | micro 组头 ｜ btn |
| 空态·标题 | 本周还没有动静 | EmptyState title（四计数全零判据——任务面「L234 判据」承接：batch4 §3.6 架构师线判据） |
| 空态·描述 | 新建一条笔记，或随机回顾已有笔记，让本周的计数动起来 | EmptyState description（行动引导——语气规范双要求 ✓：具体行动 + 零空洞打气） |
| 空态·动作 | 新建笔记 ｜ 随机回顾 | btn ×2 |
| palette 动作 | label「周度回顾」；keywords ['周度','回顾','周报','weekly','review']；group 视图；when 恒可见（commands.ts:191-201 已建零改动） | 既有 |

### 3.8 token / a11y / 暗色 / 窄窗 / 图标

- **token**：全既有零新色值——surface/border/radius-sm（卡）/--space-xl（卡 padding）/--space-lg（网格 gap）/组头四 token/font-size-xl+600/text（数字档）/btn 族。
- **a11y**：计数卡零交互语义诚实（非 button）；数字与标签文本通道恒在（零值 = 0 文本）；键盘全路径 = 分段控件 Tab 序既有 + [随机回顾] Tab/Enter + palette view.weekly 双入口；双通道 = 激活段 aria-pressed + 中性强调视觉；空态四件全（glyph aria-hidden 容器既有 EmptyState.tsx:34-36 口径）。
- **暗色**：零新颜色 token → 暗色分区零改动自动适配；走查面 = 计数卡 surface 对 bg 画布暗底分层可辨 + 数字 text 暗值对比既有。COLOR_TOKENS 零改动。
- **窄窗**：340px 列表列 2×2 ≈155px/卡算式延续（batch4 §3.11：标签 4 字 ×11px ≈44px + 数字 16px ×4 位 ≈40px 零挤压零竖排）；五段算式 §3.5（266px < 308px + 普通列表 header flex-wrap 双行登记）；卡标签/按钮短文本 nowrap；EmptyState 描述自然折行。
- **图标面**：**零新增名**——空态 glyph = calendar-days 既有名复用（icon-paths-objects.ts 8 名在册核验；spec §8「WeeklyView iconNode=calendar-days 既有名复用（批 4 DESIGN L320 定稿）」逐字）；[随机回顾] 纯文本；计数卡零图标（数据卡纯数字语言）。

---

## 4. ReviewView 闪卡复习（iter-3 · C105 会话面施工 · R1/R10/R11 裁定落地）

**七要素映射**：入口与会话状态机 = §4.1；会话面布局（340px 窄列算式）= §4.2；评分三档与数字键帽 = §4.3；排期可见性 = §4.4；队列进度与加密卡边界 = §4.5；交互语义 = §4.6；状态五态（含 sessionDone）= §4.7；文案表 = §4.8；token/a11y/暗色/窄窗/图标 = §4.9。

### 4.1 入口与会话状态机（D1 五段模型——R1 兑现）

- **入口三路**（OQ9 双入口 + 引导面）：① ViewModeSwitch 第五段「复习视图」（.list-view-switch 分段控件族零新控件——§3.5 五段裁定联动；段标签 = palette label 逐字同名纪律）② palette view.review（commands.ts:206-213 已建——label「复习视图」/ keywords 六枚 ['复习','闪卡','卡片','review','flashcard','srs']（构造面实读定稿为准——batch4 §4.7 提案八枚修订登记）/ group 视图 / when 恒可见（注释面 L204 逐字「进入复习退出回收站/待办/搜索态——view.trash 先例同族」）——**既有零改动**）③ StatusBar 到期位 title 引导（「命令面板可打开复习视图」——§7.1 零点击语义邻位引导）。同信号源 lib/view-state setViewMode('review') 编排单点 + 互斥收敛 store.set({viewTrash:false,viewTodos:false}) 既有逐字。
- **分支落位**：ItemList viewMode==='review' 分支（database 分支 L601-613 后、普通列表前插入——§3.1 分支链序零改动同谱；searchHits 优先既有语义承用；viewSignature 已含 viewMode 零新增项 L235）。死端消除语义 = weekly 同谱（现网 viewMode='review' 落入普通列表默认分支——本轮分支施工 = 死端消除）。
- **会话状态机五态（lib/review-session.ts 新建——未建核验在册 §0.3；五态信号源语义设计侧锁，实现承载施工轮）**：

| 态 | 语义 | UI 面 |
|---|---|---|
| idle | 非会话态（缺省/归零） | idle + viewMode='review' + total=0 = **空态面渲染分支**（§4.7——零到期常驻面）；idle + viewMode 离开 = 组件卸载 |
| loading | srs:due 拉取中 | 「正在加载队列…」轻文本（loading≠empty——ViewerEditor.tsx:532「正在初始化…」轻文本同谱；零 EmptyState 面——加载非空态语义） |
| active | total>0 复习中 | 卡面三段屏（§4.2） |
| done | 队列尽（sessionDone） | 终态面「今日复习完成」（§4.7） |
| error | 拉取或评分失败 | 近场 form-hint-error + [重试] btn-sm（§4.7） |

- **转移**：入口（段/palette/到期位引导）→ setViewMode('review') + 会话启动 → loading → total>0 → active ｜ total=0 → idle（空态面渲染）；评分（active）→ srs:grade 即存 → 队列推进瞬时（下一卡 active ｜ 尽 → done；零手动刷新——batch4 §4.4「评分后队列即时更新」逐字）；**Esc / [退出复习] / viewMode 离开（段点击 / palette view.* 切换）→ idle + setViewMode('list') + 焦点回还**（列表列容器——五段模型适配修订登记：batch4 §4.9「焦点回还」= 阅读区容器口径 = 表面置换模型旧裁定）。
- **焦点承载与局部键（R12）**：会话面挂载 = 容器焦点语义（容器 tabIndex −1 + mount focus——palette Enter 进入后 1/2/3 即时可用，键盘旅程连续性 §2.5）；**容器级 keydown 面** = 1/2/3 评分 + Space/Enter 翻面 + Esc 中止（spec §5 逐字「ReviewView 1/2/3=会话局部键非注册面（R12 预检）」；SlashMenu 局部键先例族；**组件局部 keydown 非 window 级**——overlayOpen 零新增面 §10）；Esc 消费点隔离 = 局部消费 stopPropagation（**closeTopLayer 尾链零误触**：焦点模式/编辑态/搜索态链零副作用——window 注册表零插位面）。原生按钮激活优先去重（按钮聚焦态 Space/Enter = 原生 click——容器面零双效——构造侧细节；语义锁：翻面单效）。

### 4.2 会话面布局（D1 窄列算式——适配承诺兑现；batch4 §4.2 承接 + 340px 修订）

```
[list-header]  ViewModeSwitch（五段——§3.5）单控件（「共 N 条」/排序/批量零渲染——weekly 分支同
               裁定：会话面 = 任务面非列表计数语义）
[会话面]      flex column 单列卡流（列表列原生 340px——R1 五段模型；batch4 §4.2 横排两段 =
               阅读区列口径修订登记）：
  ├ 表面头：组头「闪卡复习」（micro 组头四 token——global.css:2252-2259）+ 进度微行
  │    「今日队列 · {done}/{total}」（micro text-dim）+ [退出复习] btn-sm 尾置——
  │    三项 flex-wrap（窄列整块折行 Bug #4 口径 global.css:2088-2096 同纪律；
  │    340px 窄列 ≈ 两行面如实登记——§9.7）
  ├ 卡面：--surface 底 + 1px --border + --radius-lg + padding var(--space-3xl) 16px
  │    （**窄列适配修订登记**：batch4 space-4xl 24px = 420px 阅读区口径——340px 列表列
  │    16px 档）+ max-width 结构值 ≤320px（列表列 340 − 双侧 10px 面）
  │    行 1 状态微行：三态色点 + 文本（掌握 --ok ｜ 即将到期 --warn ｜ 逾期 --danger——
  │          spec §8 锁定映射逐字；≤8px 色点 = sync-dot 结构值先例 + 文本双通道零色-only
  │          依赖；新卡零状态行——诚实登记）
  │    行 2 问题面：questionExcerpt markdown-body 渲染族（同栈零新渲染栈——C73-C82 口径；
  │          正面 = 问题——回忆优先纪律：答案零前置呈现）
  │    行 3（翻面前）：[显示答案] btn ｜ 行 3（翻面后）：答案面（markdown-body 族；
  │          **answer null 单段降级面**：无分隔 = 合法降级形（srs.ts:25-26 逐字「非无效
  │          仅降级」）——降级微行「单段卡片：无独立答案分隔行，问题即答案」（micro
  │          text-faint）+ 评分三档仍可用（零阻断））
  ├ 评分行：[忘记] [模糊] [掌握] btn-sm ×3 中性等宽横排（翻面前零渲染——翻面 = 即时
  │    终态纪律 C73-C82 承接；翻面后渲染——§4.3）
  └ 键位提示微行：「快捷键」文本 + .kbd ×3（1/2/3）+「评分」文本（R8 键帽承载——§4.3）
```

- **窄列算式自证（D1 适配承诺兑现）**：卡面内容宽 = 320 − 2×16 = 288px；评分三枚 btn-sm ≈148px（3×44 + gap 16）< 288px 零挤压；表面头三项 flex-wrap 两行面；问题/答案长文 CJK 折行 + 长词 break-word（markdown 族既有防御）；单列卡流纵向滚动 = 列表列滚动面既有承载（零新滚动栈）。

### 4.3 评分三档与数字键帽（batch4 §4.3 承接 + R8 键帽升级）

- **三档 = [忘记] [模糊] [掌握] btn-sm 中性三枚等宽**（batch4 §4.3 定稿逐字承接——spec §8/uiux §3.4「三态 = 卡状态面映射非评分档 + 中性按钮族纪律」承接；零 primary 零 danger 色——等权动作零主次诱导；hover = bg-hover 既有族；D8 分歧面收敛登记 §9.1——设计侧案承接 + spec §8 锁定面）。
- **1/2/3 映射 = 按钮横排顺序左起**（1=忘记 2=模糊 3=掌握——键帽序与按钮序同序认知一致）。
- **键位提示微行承载 = R8 案 B 键帽升级**：batch4 §4.2 文本微行「快捷键 1 / 2 / 3 评分」= 案 A 口径（文本直打）；本轮裁定 = 键帽族承载——「快捷键」文本（micro text-dim）+ .kbd ×3（1/2/3——五要素 §2.2）+「评分」文本（micro text-dim）；**1/2/3 = 数字字面量零 formatCombo 介入**（局部键面零平台判别——无 mod 平台分支；对照 §2.3 ① 映射表四枚 formatCombo 产出面）。
- **会话局部键登记面**：1/2/3 非注册表面（spec §5 逐字）——**AC-G5 局部键头注登记义务**随 lib/review-session.ts 施工履行（头注登记「会话局部键 1/2/3 + Space/Enter + Esc——非注册面」）；**注册表冲突预检实读核验在册**：shortcut-table 注册表 9 枚 = mod+f/mod+s/esc/?/mod+k/mod+o/mod+e/mod+d/mod+j（L325-452）——**裸数字键零占用 + 裸 Space/Enter 零占用**（局部键安全面核验成立）；shortcuts 131 例零弱化（AC-G5）。
- **屏上披露优于帮助表面条目**：会话局部键零帮助表面条目（裁定理由 = 误按预期风险面——§2.4 审计表「复习」行在册：用户于非会话语境按 1/2/3 无响应；使用点上下文键帽披露 = Things 3 一等公民理念承接）。

### 4.4 排期可见性（R10 裁定落地——AC-05 P0「披露下次复习时间」）

- **评分后状态栏一次性轻提示「下次复习：{M月d日}」**（statusMessage kind info 既有族零新 CSS——StatusBar.tsx:38-40 status-msg-info 面；5s 自清既有纪律；先例同族 = store.ts:733「已保存快照」轻提示）。
- **数据面 = SrsGradeResult.nextDue 已核实在位**（ipc.ts:864-870 面——{cardId, nextDue, interval, repetitions, dueRemaining} 五键；srs:grade 频道注释 L295 逐字「评分后 scheduleCard 排期面 + dueRemaining 状态栏披露」）——**零客户端算法复写**：nextDue = 主侧 scheduleCard 排期面返回（shared/srs.ts 三端同源纪律——renderer 侧零 SM-2 复算纯消费面）；**ISO →「M月d日」= 纯字符串切片**（yyyy-MM-dd 切片算式零 Date 解析——srs 字典序纪律同族；跨年面「M月d日」= 诚实简化登记——全式「{yyyy年}M月d日」长式面 = 扩展面 S4 触发）。
- **排期披露双面诚实共存（忘记档重现面）**：again = 间隔重置 1 日 → nextDue = 明日（排期面披露「下次复习：{明日日期}」）；同时该卡重进今日队列（重现相——会话局部队列再注入，total 分母诚实增「total = 初始到期数 + 会话内重现数」batch4 §4.4 口径逐字）——排期面（nextDue=明日）与会话面（今日重现）双真零矛盾（filterDueCards nextDue≤今日 = 排期面语义；重现 = 会话学习面语义——两面诚实披露零隐藏）。
- **评分按钮 title 间隔预测 = 扩展面首版零**（uiux §5.4 登记面承接——S4/反馈触发；首版 = 评分后排期轻提示唯一披露面）。
- **dueRemaining 数据面 = 状态栏披露面数据源**（ipc.ts:295 注释逐字「dueRemaining 状态栏披露」——队列余量进度面数值源；stale 对账边诚实口径 = ipc.ts 注释面承接 batch4 登记）。

### 4.5 队列进度三点承载与加密卡边界（AC-06）

**进度三点承载**（batch4 §4.4 C-8 裁定承接——零点击语义面）：

| 点 | 承载 | 面 |
|---|---|---|
| ① 表面头进度微行 | 「今日队列 · {done}/{total}」（micro text-dim） | 会话内即时（表面头常驻——§4.2） |
| ② StatusBar 常驻指示位 | 「复习中 {done}/{total} · 连对 {n}」（.status-item 既有族零新类零新 CSS——C-8 零点击语义逐字面 StatusBar.tsx:65-66 注释承接；落位 = 到期位邻位 §7.3/§7.4） | 跨面披露（EARS「进度经状态栏披露」逐字）；**连对 = 连续「掌握」计数**（模糊/忘记档归零——连对语义诚实零假连续；会话态计数零持久化；依据 = batch4 §7.4-D10 收敛面「连对数」架构师线承接） |
| ③ 卡面状态微行 | 三态色点 + 文本（掌握/即将到期/逾期——spec §8 三态锁定映射） | 卡级状态（≤8px 色点 + 文本双通道） |

- **done/total 数据面**：done = 会话内已评分计数（本地计数零持久化——C-23 口径 §4.6）；total = srs:due 返回面 total（今日到期数截断前口径——ipc.ts:290 注释面承接 C76 先例语义）；评分后 dueRemaining = 主侧真值（对账面——零本地假推进：评分失败 = 该卡停留正面进度零假推进 §4.6）。
- **加密卡边界双层纪律（AC-06）**：
  - **① 数据面纪律（优先）**：密文卡零入队——加密笔记正文密文零 ```srs 围栏解析（自然零入队面——围栏解析零命中密文文本；srs.ts 解析面对密文零触达）；侧车残留态排除 = srs:due 主侧读取面承载（.kbmeta/srs.json 读取面——构造侧承载；设计侧锁：**队列面 = 明文卡面**）。
  - **② 防线面（若队列含 questionExcerpt=null 卡——加密/缺失标记边界）**：SrsDueCardView questionExcerpt: string | null（ipc.ts:849-852 实读——null = 边界卡）；卡面边界披露面 = 卡标题 noteTitle = listAll 占位「加密笔记」（batch4 §5.1 占位裁定同源）+ 边界微行「**笔记已加密——解锁后复习**」（batch4 §4.6 词族逐字）+ [解锁查看] btn-sm（NoteKeyDialog unlock 入口同信号源 openNoteKeyDialog('unlock', noteId)——§1.1 ③ 同源）+ **零评分行零 [显示答案]**（边界卡 = 引导面非评分面——密文零披露零评分语义）+ 零密文内容渲染（零披露纪律——锁态面「内容不显示」同语义 §1.2）。
  - MCP list_due_cards 卡面 = cardId/noteId/nextDue 侧车明文可读（SrsDueCardView 注释面同源——ipc.ts:844「进度面 SrsDueCard 字段集；呈现面 noteTitle/questionExcerpt」）；加密卡披露字段面 = 主侧承载（设计侧零面登记）。

### 4.6 交互语义

- **会话流**：入口 → srs:due 拉取 → 首卡正面（问题 + [显示答案]）→ 翻面（按钮/Space/Enter——**翻面 = 即时终态**：翻面后 = 评分行渲染、零回翻零答案撤回——C73-C82「即时终态」口径承接）→ 评分三档（srs:grade 即存 → 状态栏排期轻提示 §4.4 + 队列推进瞬时零转场 Motion=2 面——卡面推进 = 条件渲染语义零新动画；尽 → done 终态面）→ 循环下一卡。
- **单 flight 纪律**：评分提交在途 = 评分行三档即时禁用防重（srs:grade 短事务面；exportDialog/backupDialog 任务锁族同纪律零新机制）；锁定期 Esc 零响应（短事务毫秒级零体验压力——返回 = 进度 + 排期提示面；诚实登记）。
- **Esc / [退出复习] = 中止零确认**（spec §7 逐字「Esc 中止回 idle 零确认」；batch4 §4.5 退出多路同源——会话态归零 + viewMode='list' + 焦点回还 §4.1；**零未保存风险面**：评分已 srs:grade 即存，中止 = 零丢失——confirm 零必要诚实登记）。
- **会话位置零记忆**（附录 C-23 承接）：中止后重入 = 队列从头（未评分卡序保持——srs.json 进度落盘、会话位置瞬态零落盘零磁盘写）；断点续复习 = 扩展面登记（S4 触发）。
- **列表行点击退出语义 = 零适用面登记**（batch4 §4.1「复习中点击列表行 = 退出复习并打开该笔记」= 列表行面旧口径——五段模型列表列 = 会话面零行点击面；退出通道 = Esc / [退出复习] / 分段段切换 / palette view.* 四路）。
- **失败面**：评分失败 = 该卡停留正面（进度零假推进——诚实）+ 近场「评分保存失败」+ [重试]；拉取失败 = 「队列加载失败」+ [重试]（§4.7 错误态）；状态栏分类披露（run() 中文——messageOf 既有消息族零技术细节暴露）。

### 4.7 状态五态（batch4 §4.6 承接 + sessionDone 终态面 + R11 空态单面收敛）

| 态 | 设计 |
|---|---|
| 加载 | 拉取 = 「正在加载队列…」轻文本（零 EmptyState 面——loading≠empty）；评分提交 = 评分行三档即时禁用单 flight（§4.6）；零骨架屏（卡面数据单次返回——骨架零收益登记） |
| 空 | **R11 单面收敛裁定**：total=0（零卡/有卡零到期不可区分同面——srs:due 数据面诚实登记）= **EmptyState**：check-square glyph lg + title「**今天没有要复习的卡片**」+ description「**在笔记正文中以 srs 围栏块标记卡片，到期后系统会安排复习**」+ **零动作**（行动引导 = description 文本承载——spec §8 七 P0 站点四处零按钮先例同族；句法锁定定稿——batch4 §4.1「```srs 围栏」引导文案逐字）。batch4 双分支案修订登记：分支①「还没有标记卡片」= 零卡面文案（数据面不可区分——修订入单面）；分支②「队列共 {n} 张，明天再来」= 否决（n≠0 数据面不可得——total=0 不可判「有卡」）。单面双受众兼容（零卡用户 = title 诚实 + description 引导标记 ｜ 有卡零到期用户 = title 诚实 + description 引导句法等待）。零到期面 = 第五段常驻渲染面（零专属退出按钮——分段/palette 退出通道恒在；Esc = 回列表零确认）。任务面「今日无待复习卡片」= 简指登记——定稿以 batch4 §4.7 文案表逐字为准（编排者定稿简版 = 文案表单点替换零语义漂移——advisory 面） |
| 错误 | 拉取/评分失败 = 会话面近场 form-hint-error（「队列加载失败」/「评分保存失败」）+ [重试] btn-sm inline（RelatedPanel 错误态重试 inline 同族——form 族 global.css:1598-1624）；状态栏分类披露；评分失败 = 该卡停留正面进度零假推进（§4.6） |
| 有值 | 会话面（卡面 + 评分行 + 进度三件套）常态——total>0 active 面 |
| 边界 | **done 终态面（sessionDone）**：title「今日复习完成」+ description「本次完成 {n} 次评分 · 今日队列已清空」+ [退出复习] btn（**零「再练一轮」按钮**——队列已空诚实面；重学语义 = 扩展面；终态单面无多重确认叠加——batch4 §4.5 逐字承接）；加密卡边界双层（§4.5 AC-06）；answer null 单段降级面（§4.2）；超长卡背面 max-height 内滚（卡面 max-height 结构值 + overflow-y auto——scrollbar 细族既有 L355-372）；**view.review when 恒可见**（commands.ts:204 注释面逐字——五段模型列表列分支与编辑态分列共存合法：会话面在列表列、编辑面在阅读区零互扰；batch4 srs.review「非编辑态」守卫 = 表面置换模型旧裁定修订登记——advisory 面） |

### 4.8 文案表（定稿——batch4 §4.7 逐字承接 + 本轮增量三行）

| 文案项 | 定稿文案 | 载体 |
|---|---|---|
| 分段第五段 | 复习视图 | list-view-switch-seg（§3.5 五段） |
| palette 动作 | label「复习视图」；keywords ['复习','闪卡','卡片','review','flashcard','srs']；group 视图；when 恒可见（commands.ts:206-213 已建零改动——keywords 定稿六枚以构造面实读为准） | 既有 |
| 表面头组头 | 闪卡复习 | micro 组头四 token |
| 进度微行 | 今日队列 · {done}/{total} | micro text-dim 表面头 |
| 退出按钮 | 退出复习 | btn-sm |
| 正面状态微行 | 掌握 ｜ 即将到期 ｜ 逾期（三态——色点 + 文本双通道；新卡零状态行） | micro + ≤8px 色点（spec §8 映射锁定） |
| 翻面按钮 | 显示答案 | btn |
| 评分三档 | 忘记 ｜ 模糊 ｜ 掌握 | btn-sm ×3 中性 |
| 键位提示 | 快捷键 [键帽 1] [键帽 2] [键帽 3] 评分——**键帽承载（R8/§4.3）**：batch4「快捷键 1 / 2 / 3 评分」文本微行 = 案 A 口径，本轮案 B 键帽升级（数字字面量零 formatCombo 介入） | micro text-dim + .kbd ×3 |
| answer null 降级微行 | 单段卡片：无独立答案分隔行，问题即答案 | micro text-faint（srs.ts:25-26 合法降级面披露） |
| 状态栏进度 | 复习中 {done}/{total} · 连对 {n} | .status-item 常驻指示位（§7.4） |
| **本轮增量①** 排期轻提示 | 下次复习：{M月d日} | statusMessage kind info（§4.4——5s 自清零新 CSS） |
| **本轮增量②** 加载轻文本 | 正在加载队列… | 轻文本（§4.7——loading≠empty） |
| 空态·标题 | 今天没有要复习的卡片 | EmptyState title（R11 单面收敛——任务面「今日无待复习卡片」简指登记） |
| 空态·描述 | 在笔记正文中以 srs 围栏块标记卡片，到期后系统会安排复习 | EmptyState description（标记卡引导——batch4 分支①词族升格单面；零动作面 ✓ 审计） |
| 终态面·标题 | 今日复习完成 | done 面 title（sessionDone） |
| 终态面·描述 | 本次完成 {n} 次评分 · 今日队列已清空 | done 面 description |
| 终态面·动作 | 退出复习 | btn |
| 错误·队列加载 | 队列加载失败 + [重试] | form-hint-error + btn-sm |
| 错误·评分保存 | 评分保存失败 + [重试] | form-hint-error + btn-sm |
| 加密卡边界 | 笔记已加密——解锁后复习 + [解锁查看] | 边界卡面（AC-06——batch4 §4.6 词族） |

### 4.9 token / a11y / 暗色 / 窄窗 / 图标

- **token**：全既有零新色值——surface/border/radius-lg（卡面）+ --space-3xl 16px（窄列卡 padding——修订登记）+ text 三档（text/text-dim/text-faint）+ 组头四 token + btn/btn-sm/bg-hover + form-hint-error + status-item/status-msg-info + markdown-body 渲染族 + scrollbar 细族（L355-372）+ 三态色 --ok/--warn/--danger（色点——spec §8 锁定；零 ring 族纯色点）。新类族 = .review-session 族（§9.4 枚七——命名建议面）。
- **a11y**：会话面 region 语义（role="region" aria-label「闪卡复习」）；键盘全路径（新面板 P1 欠账零顺延——uiux §6.2 升级口径）：挂载焦点 + 局部键 1/2/3/Space/Enter/Esc（§4.1）+ Tab 序 = [显示答案] → 评分三枚 → [退出复习]（batch4 §4.9 L428 面逐字承接）+ focus-visible 全局 2px accent（global.css:382-385）+ 焦点回还（退出面）；状态微行色点 + 文本双通道（零色-only 依赖）；空态四件全（EmptyState.tsx icon aria-hidden 容器既有口径）；进度面 = 微行 + 状态栏双位文本通道；局部键头注登记义务（AC-G5——lib/review-session.ts 施工）。
- **暗色**：零新颜色 token → 暗色分区（L201-302）零改动自动适配；三态色点暗值 = --ok/--warn/--danger 暗覆盖既有（L235-249 档面——batch4 §4.8 引证面）；卡面 surface 对列表列画布 bg 暗底分层可辨（走查面）；色点暗底对比 ≥3:1 走查标准（uiux §6 非文本对比）。COLOR_TOKENS 零改动。
- **窄窗**：§4.2 窄列算式（卡面 ≤320 + padding 16 → 内容 288；评分三枚 148 < 288 零挤压；表面头 flex-wrap 两行登记；键帽微行「快捷键 + 3 键帽 + 评分」≈110px < 320px 单行；卡面 max-height 内滚；EmptyState 描述自然折行）——§9.7 表。
- **图标面**：**零新增名**——空态 glyph = check-square 既有名复用（icon-paths-core.ts 在册核验——batch4 §6.4 三复用站点 x/check-square/calendar-days 之一逐字）；[显示答案]/[忘记]/[模糊]/[掌握]/[退出复习]/[重试]/[解锁查看] 全纯文本按钮（零图标先例族——TemplateDialog/SlashMenu 同纪律）；状态微行 = 零图标 CSS 色点（sync-dot 结构值先例）；键帽 = 文本载体零图标面。

---

## 5. TabBar 标签条（iter-4 · C99 施工 · R2/R3 裁定落地 · AC-07 退化形态）

**七要素映射**：落位与容量算式 = §5.1；条布局 = §5.2；关闭钮三态 = §5.3；溢出承载选型 = §5.4；退化形态 = §5.5；tooltip 与交互 = §5.6；状态五态 = §5.7；文案表 = §5.8；token/a11y/暗色/窄窗/图标 = §5.9。

### 5.1 落位裁定与容量算式（R2/D2——双源逐字直读）

- **落位 = .app-body 中栏顶部 = 列表列顶部（340px，与 ItemList 同列容器）**：spec §7「App.tsx .app-body 中栏顶部插 TabBar」+ architecture.md:57「.app-body 中栏顶部插 TabBar（与 ItemList 同列容器）」双源逐字——中栏 = 列表列（右区 = 阅读区面：spec §7 分屏行「App.tsx 右区容器」同源互证）。构造面 = .app-body 中栏 wrapper 容器（flex column：TabBar 上 + ItemList 下——App.tsx:410-415 三列 flex 行布局零改动；侧栏/阅读区/BulkActionBar 零位移）。
- **三案落位登记**（batch4 §7.4-D2 分歧面历史 + 本轮裁定）：① batch4 架构师线案 = app-body 顶部全宽横条（历史提案——被现行 architecture.md:57 中栏口径取代，登记）② batch4 设计侧案 = 阅读区列顶部单条（**备选面**——容器宽度 420-740px 自适应：条形态/交互/视觉全同零返工；容量算式重算 ≈5-8 枚溢出低频面——advisory 面；batch4 D2「两案条形态/交互/视觉规范全同（容器宽度随裁定——适配成本近零）」逐字）③ **本轮 = 中栏顶部（双源逐字直读）**——阅读区 420px/双栏 210px 算式零改动保留（batch4 §2.13 面）。
- **容量算式（340px 中栏）**：内容宽 = 340 − 条横 padding（--space-lg 10px ×2）= 320px；单标签 ≈132-140px（title max-width 结构值 ≈96-100px ellipsis + 关闭钮区 16px + gap/padding 面）→ **容量 ≈2.3 枚 → 3 枚起 = 溢出常态面**（AC-07「溢出承载按 Phase 2 选型」高频面正合——水平滚动承载 §5.4）；分屏钮独立 flex item nowrap 条尾常驻（≈56px 两字 + padding——零挤占标签流）。
- **协同点登记**：条尾位置（x ≈320-340px）= 阅读区左界邻接面——分屏控制面与条尾按钮空间邻近性在中栏落位下保留（位置稳定语义零损失——batch4 §2.2「条尾常驻」裁定承接）；TabBar 邻接面 = 列表列导航族（空间语义诚实登记——标签点击切换阅读区内容，落位在导航列顶部）。
- **零标签优先**：split.enabled=true 而打开集合空 = 窗格面零渲染（§5.5 退化形态——零标签语义优先；batch4 §2.8 登记面）。

### 5.2 条布局（batch4 §2.2 逐字承接——340px 宽度修订面）

```
[标签条]  容器 --surface 底 + 1px border-bottom（--border）+ 横 padding var(--space-lg) 10px
          + 单行水平滚动（overflow-x auto + 细滚动条族 global.css:355-372 既有——
          --scrollbar-thumb L88-89 亮值 / L274-275 暗值既有）+ flex nowrap + btn-sm 族
          自然行高（零固定高——结构值豁免口径）
  ├ 标签项 × N：容器 div（双按钮兄弟结构——嵌套 button 零合法面 a11y 结构锁）：
  │    标题按钮 = role="tab" + aria-selected（tablist 容器 role="tablist" + aria-label
  │          「打开的笔记」）；title 文本 caption 12px + ellipsis + max-width 结构值
  │          ≈96-100px（CJK 12px × 8 字档——构造侧校准权）+ min-width:0（CJK 竖排仅
  │          允许在 ellipsis 截断路径——uiux §7.3-3 纪律）
  │    激活态 = 中性强调族（--bg-alt 底 + --text + 600——list-view-switch-seg.active 同配方
  │          global.css:3926-3930「radio-group 中性态惯例 + accent 配额保护」批 2 先例逐字——
  │          零 accent 消耗）；非激活 = --text-dim + hover --bg-hover（分段控件同族 L3912-3924）
  │    关闭钮 = Icon x（--icon-size-sm 16px——icon-paths-core.ts:117 在册核验）btn-icon
  │          btn-sm 形态（三态 §5.3）
  └ [分屏] 按钮（条尾常驻）：btn-sm 纯文本两字节奏族；独立 flex item nowrap（位置稳定
          语义——分屏入口右端恒可达）；激活 = 中性强调族 + aria-pressed（split.enabled）；
          状态感知双 title（§5.6）
```

### 5.3 关闭钮三态（钉死——hover/激活/焦点；任务面逐项 + 施工防漏义务）

- **hover 浮现**：常态 visibility hidden 占位**零布局抖动**（先例族 = search-recent-x global.css:2945-2966「常态 visibility 隐藏占位零布局抖动——仅悬停/键盘高亮项可见」逐字 + 行删除钮 L3712-3721「行 hover 或行内焦点时浮现」同配方族）；标签 hover → 关闭钮 visible。
- **激活标签恒显**：激活标签关闭钮恒显（激活标签 = 高频操作面零 hover 前置——batch4 §2.3「激活标签恒显」逐字）。
- **键盘聚焦恒显**：关闭钮 focus-visible 态恒显（键盘态可达——Tab 序进入关闭钮 = 可见）；**三态钉死 = hover/激活/焦点**（任务面逐项——**施工侧防漏义务** uiux §7.3-5 登记：焦点态漏做 = 键盘用户零可发现性面）。
- 关闭钮 = Icon x 装饰 aria-hidden（全局惯例）+ 可访问名 = title「关闭标签」+ aria-label 双全（batch4 §2.11 面——按钮零文本面 a11y 名承载）；点击 = closeTab 契约（右邻优先回落、无左侧 → null → clearSelection 族——tab-state.ts closeTab 逐字承接；**非破坏性零确认**——关标签 ≠ 删笔记零内容丢失面；脏草稿关闭 = unsavedChanges 既有族复用 §5.6）。

### 5.4 溢出承载选型裁定（VS Code 三式评估——AC-07「溢出承载按 Phase 2 选型」落地）

**主承载裁定 = 单行水平滚动**（batch4 §2.3 裁定承接——overflow-x auto + 细滚动条族；R2 容量 ≈2.3 枚 → 溢出常态面：水平滚动 = 零信息丢失（全标签恒在 DOM 滚动可达）+ 零交互成本（零点击零菜单）+ 零 z-index 零序表成本）：

| 式 | 评估 | 裁定 |
|---|---|---|
| wrapped 多行 | 高度随标签数线性增长不可控（列表列纵向预算挤压——960 档视口高 − 顶栏 − 标签条 − list-header 面；Variance=3 对称语言零高度抖动；VISUAL_DENSITY=6 零高度面增） | 否决 |
| 下拉列表（more-horizontal 溢出菜单） | 仓库零下拉菜单组件基础（more-horizontal 图标预登记不激活——icon-paths 30 名零新增面维持，批 2 预登记同手法）；z-index + 焦点管理 + overlayOpen 序表成本非零（21 项零新增纪律面）；隐藏面两步操作可发现性成本；个人库标签规模单位数至十低位无需菜单级承载 | 否决（扩展面 S4 登记：标签规模长尾增长时 more-horizontal 菜单面激活——预登记零激活） |
| pin 置顶 | 优先级机制非承载机制（pin 解决「哪些标签恒显」非「溢出放哪」）；tab-state.ts TabModel = tabId+noteId 两键零 pin 字段（数据面零 pin——R3 六纯函数契约承接）；per-tab pin 按钮 UI 增量（340px 容量再挤压——关闭钮 + pin 钮双钮密度超页面） | 否决 |

- **选型结论登记**：水平滚动主承载定稿（AC-07 兑现面）；三式评估论证 = 本表（施工轮零复审义务——选型面闭合）。

### 5.5 退化形态（AC-07「零/单标签明确退化形态」逐项）

- **零标签 = 条隐藏**（batch4 C-3 裁定承接——表面清洁：零标签条 = 纯空条噪音；阅读区零选面 = EmptyState book-open 既有全幅面「**选择一条笔记**」/「**从左侧列表选择，或新建笔记**」ViewerEditor.tsx:542 实读逐字——**零改动零触**；[分屏] 钮随条隐藏——零标签分屏无意义语义自明；split.enabled=true 零集合 = 窗格面零渲染零残留（§5.1 优先面））。
- **单标签 = 呈现**（单标签面零隐藏——单标签可关性语义诚实面；关闭末标签 → closeTab 返回 null → selectedId 回落 clearSelection 族 → 零标签退化形态链完整——architecture.md:57 逐字「关闭末 tab → selectedId 回落语义按 closeTab 返回值编排（null → clearSelection 族）」）。
- **启动语义 = 既有选链零改动**（selectedId 既有自动选 → 首开 = 首标签条浮现；零选 = 空态 + 条隐藏——batch4 §2.3 登记面承接）。
- **开合动态**：首标签开 = 条浮现（条件渲染语义零动效登记——batch4 §2.10「动效：零（条件渲染语义）」逐字）。

### 5.6 tooltip 与交互

- **标签 tooltip = title 属性全题披露**（hover 原生 tooltip 零 CSS 增量——ellipsis 截断补全披露；VS Code/Obsidian 同惯例——uiux §5.1 增量 1 承接）。
- **分屏钮状态感知双 title**：启用 = 「显示分屏布局（双栏）」/ 禁用 = 「恢复单栏布局」（batch4 §2.2 提示词面逐字——状态感知双文案面）。
- **标签开 = 列表行点击**（既有 selectNote 链——**伴生接线 R11**：selectNote(id) 成功路径伴生 openTab/activateTab——lib wrapper 或函数体最小增量择一 L149 构造侧登记；store state 字段零新增 ADR-003 纪律；draft-guard 交互面核验义务——architecture.md:61 登记）。
- **标签点击 = 激活**（activateTab 契约——阅读区切换至该标签笔记；**活动窗格语义**：列表行点击/标签点击 = 在活动窗格打开——batch4 §2.1 L117 逐字面）。
- **脏草稿关闭** = unsavedChanges 既有族复用（confirm 零新面——batch4 §2.7 承接）；**中键关闭 = 扩展面登记**（首版零——按钮 affordance 足用；浏览器惯例面 S4 触发）。
- **键盘**：Tab 序 = 标签标题钮 ×N → 关闭钮 → 分屏钮（Enter = 激活——按钮原生语义；aria-selected = 激活态双通道）；Esc 零涉及（常驻面零序表插位——§10）；**标签切换键族（mod+数字）= 扩展面登记**（architecture.md:55 候选面——若增 R7 注册表冲突预检义务：mod+数字现空缺面；本轮默认零新增——Tab 序 + palette view.* 通道足用，§2.4 审计表「视图切换」行登记同纪律）。

### 5.7 状态五态（batch4 §2.8 承接——标签条与分屏共享表面；分屏专属面 §6.5）

| 态 | 设计 |
|---|---|
| 加载 | 零独立加载态——标签开 = 同步状态变化 + 笔记读取既有链（读取失败 = 状态栏既有族、标签零入集——伴生接线成功路径语义 §5.6；窗格激活刷新 = 同步渲染零加载态 §6.4） |
| 空 | 零标签 = 条隐藏 + 阅读区 EmptyState 既有（book-open——§5.5）；split enabled 零集合 = 窗格面零渲染（零标签优先） |
| 错误 | 笔记读取失败 = run() 状态栏中文既有族；分屏切换 prefs 写失败 = 本地态已生效 + 静默 catch（fire-and-forget）；CONFLICT = §6.2 既有族；脏草稿关闭 = unsavedChanges 既有链 |
| 有值 | 标签条 + 窗格组常态面（split enabled=false 单栏面——条仅） |
| 边界 | 同笔记双开合法（窗格级——R3/§6.1）；末标签关 = 空态链（§5.5）；标签溢出 = 水平滚动常态（§5.4）；340px 容量 ≈2.3 枚算式（§5.1）；关闭钮三态（焦点档施工防漏 §5.3） |

### 5.8 文案表（定稿——batch4 §2.9 逐字承接）

| 文案项 | 定稿文案 | 载体 |
|---|---|---|
| 标签文本 | {笔记标题}（ellipsis 截断——max-width 结构值；title 全题披露 §5.6） | role="tab" 按钮 |
| 标签条容器 | （零文案——aria-label「打开的笔记」） | role="tablist" |
| 分屏按钮 | 分屏（title：显示分屏布局（双栏）/ 恢复单栏布局——状态感知双文案） | btn-sm（条尾） |
| 关闭按钮 | （零文案——Icon x + title「关闭标签」+ aria-label 双全） | btn-icon btn-sm |
| CONFLICT 确认 | （零新增——§6.2 逐字） | window.confirm |
| 保存成功 | 已保存（既有 run 族——零新增） | statusMessage |
| palette 动作 | （R6 零新增建议——view.split 收敛裁定；若纳入受控预登记 §6.3） | 登记 |

### 5.9 token / a11y / 暗色 / 窄窗 / 图标

- **token**：全既有零新色值——surface/border（条底）/bg-alt + text + 600（激活态——list-view-switch-seg.active 同配方 L3926-3930）/text-dim + bg-hover（非激活）/scrollbar 族（--scrollbar-thumb L88-89 + L274-275 暗值）/btn-icon btn-sm/icon-size-sm。新类族 = .tab-bar 族（§9.4 枚四——命名建议面构造侧微调权）。
- **a11y**：tablist/tab/aria-selected 三件套（batch4 §2.11 承接）；关闭钮三态（焦点档键盘可达 §5.3——三态防漏义务）；Tab 序 = 标签 ×N → 关闭钮 → 分屏钮 + Enter 激活（§5.6）；双按钮兄弟结构（嵌套 button 零合法面 §5.2）；焦点可见零改动（全局 :focus-visible L382-385）。
- **暗色**：零新颜色 token → 暗色分区零改动自动适配（--bg-alt/--text-dim/--surface 暗值既有）；激活/非激活两态暗底可辨走查面（亮度递进语汇）；divider 暗值既有；COLOR_TOKENS 零改动。
- **窄窗**：340px 容量算式 §5.1（≈2.3 枚——溢出水平滚动常态面）；分屏钮 nowrap 独立 flex item 零挤占；title ellipsis + min-width:0（CJK 竖排零面）；960px 档条高单行零纵向压力（结构值自然行高）。
- **图标面**：**零新增名**——x 既有名复用（icon-paths-core.ts:117 在册核验；batch4 §6.4 三复用站点 x/check-square/calendar-days 之一）；关闭钮/分屏钮零其他图标面（纯文本/单图标预算纪律——icon-paths 30 名名单零增 §9.3）。

---

## 6. 分屏双窗格（iter-4 · C99 分屏施工 · R4/D4 + R5/D5 + R6/D6 裁定落地）

**七要素映射**：布局与 divider（含活动窗格指示）= §6.1；CONFLICT 交互（D5）= §6.2；palette 动作面（D6）= §6.3；降载/数据面/持久化 = §6.4；状态五态与文案 = §6.5；token/a11y/暗色/窄窗/图标 = §6.6。

### 6.1 布局与 divider 视觉面（R4/D4 只读等分裁定——batch4 §2.4 承接）

```
[窗格组]  grid 1fr 1fr（split.enabled = true 时——App.tsx 右区容器 = ViewerEditor 区；
          spec §7 逐字「App.tsx 右区容器」；ViewerEditor 实例上限 2——architecture §2.3
          降载面；缺省分支（split off）= 现有单栏零行为变化——noteId prop 参数化缺省面）
[divider] 1px var(--border-strong) 竖线（**不可拖纯视觉**——R4 裁定只读等分；divider =
          视觉分隔面非交互面——零 resize cursor 语义诚实登记）
[窗格 ×2] 各窗格 = ViewerEditor 完整阅读面实例化（per-pane header 完整阅读面——batch4 §2.2
          提示词面；面板族全局互斥零改动 + 锚定活动窗格容器 position:relative 登记——
          z-index 44-45 阶梯既有；uiux §5.2 增量登记面）
```

- **ratio 交互裁定 = 只读等分（D4 设计侧闭合）**：ratio = prefs 缺省 0.5 只读消费（grid 1fr 1fr 结构值实现面——ratio 0.5 等分）；**拖拽把手 = spec §3 不做清单逐字**（「分屏拖拽把手高级交互（若 Phase 2 裁定只读比例）｜设计师面裁定 D4」——本轮裁定只读比例 → 不做面成立）；setSplit clamp [0.2,0.8] 纯核 + prefs-service v4 后端已建 = **预留面登记**（数据面/机制面在位零拖拽 UI 面——后续若裁拖拽 = 扩展面 S4/用户反馈触发；clamp 窄侧像素算式在册：960 阅读区 420 → ratio 0.2 = 窗格 84px 窄窗防御面，batch4 §7.4-D4 异议面——若拖拽激活则 clamp 下限像素算式或范围收敛 0.35-0.65 复审义务登记）。
- **活动窗格指示 = 两态中性表面语言**（batch4 §2.4/附录 C-4 逐字：活动窗格 = surface 底 + border 发丝框（现状阅读区形态）；非活动窗格 = bg-alt 底（次级表面降档——亮度递进语汇 uiux §3.2「暗色以亮度递进表达层级」同谱）；**零 accent 消耗**（list 选中行 1 + 面板按钮激活 1 已占 2 配额——accent ≤2/屏核算 batch4 §11 面；squint test 两态可辨面））。
- **活动窗格语义**（batch4 §2.1 L117 逐字）：点击窗格内任意处 = 该窗格设为活动窗格（焦点语义）；列表行点击/标签点击 = 在活动窗格打开（目标窗格 = 活动窗格）；paneB 笔记选择 = 先点 paneB 内设其为活动窗格再列表行点击（机制面诚实登记——零独立 paneB 选择器 UI；paneBNoteId 独立选择零标签联动——closeTab 零 paneB 清空 §6.4）。

### 6.2 CONFLICT 交互视觉面（R5/D5——既有乐观锁逐字）

- **触发面 = findDualPaneNote**（tab-state.ts 六纯函数在册——paneA 活动标签笔记 === paneB 笔记 → 同笔记双开合法（R3 窗格级承载）+ 保存时冲突检测面；双开语义 = 窗格级独立选择零互斥）。
- **确认文案 = 既有逐字零新增**（window.confirm——store.ts:941；batch4 §2.5 逐字：「该笔记已被其他程序（或 MCP 客户端）修改。\n\n确定「覆盖保存」？取消则放弃本次修改并重新加载。」——**文案零改动纪律**承用；A 窗格保存 CONFLICT → confirm → 覆盖 = commitDraft 既有族 / 取消 = 放弃本次修改并重新加载）。
- **B 窗格 best-effort 刷新分态**（batch4 §2.5 登记面）：B 非脏 = 静默刷新（零打扰面——watcher/激活刷新链）；B 脏草稿 = 草稿保留零强刷（零内容丢失红线——B 保存时 CONFLICT 既有族触发面闭环）；**零静默覆盖红线**：watcher 回流协同（他窗格保存 → kb:changed → 列表行刷新；窗格内容 = 保存时快照陈旧披露口径——冻结非丢失诚实）；状态栏辅助披露词族兼容面登记「此笔记在其他视图已保存更新」（batch4 §7.4-D5 架构师线「重新加载单动作 + 披露词族」兼容面——构造侧实现面，设计侧零新增文案锁定）。
- **状态栏披露**：覆盖保存成功 = 「已保存」既有 run 族（零新增状态栏文案——batch4 §2.9 面）。

### 6.3 palette 动作面（R6/D6——零新增建议闭合）

- **裁定 = 零新增建议（44 顶格维持）**：分屏入口 = TabBar 条尾常驻按钮（§5.2——位置稳定语义；Obsidian v1.16.2 分屏入口标签菜单邻近放置实证互证面；batch4 §6.1 view.splitToggle 收敛裁定三理由承接：位置稳定/动作数零增/可发现性零损——条尾常驻 = 恒可达面）。44 现状实读自证：view.weekly（42）/ view.review（43）/ note.encrypt（44——D6 顶格预登记，commands.ts:385-398 注释面逐字）三枚已建 = 顶格面在位。
- **若编排者裁纳入 → 受控三点套预登记**（spec §5 逐字「view.split 若入批=44→45 受控更新+本轮独立 D6 裁定（不得援引批 4 先例自动放行——架构师 advisory）」）：① bulk-pdf-plan.test.ts:53-57 断言 toHaveLength(44) → 45 受控更新（三先例法——语义保持 + 仅增量；注释链增量行）② commands.ts 头注增量行（43→44→45 先例同纪律）③ contract-guards 限量断言面联动复核。**view.split 零键位绑定 → palette 行零 kbd 徽章**（AC-03——无绑定零假徽章 §2.4 纪律一逐字）；label/keywords 建议面（若纳入）：label「分屏」group 视图 keywords ['分屏','双栏','窗格','pane','split']——构造侧定稿权。

### 6.4 降载/数据面/持久化（R13 + C100 协同）

- **降载 = shouldLoadContent 三层**（tab-state.ts 六纯函数在册：活动标签笔记 + paneB 笔记加载、其余降载——渲染预算减半面；C100 虚拟滚动/分片协同——batch4 §2.6「非激活窗格零订阅零重渲 + 激活瞬时刷新呈现」EARS「When 非激活视图存在，系统必须降载」逐字面；零转场零闪烁——C100 分片边界零闪烁口径同谱；**冻结非丢失诚实**：降载窗格 = 激活时刷新呈现面非快照陈旧内容长驻）。
- **R13 view-state split 切片断链修复**（architecture 风险面——view-state.ts 实读现仅 {viewMode, dbSubView} 零 split 切片）：split 消费/写入面增量 = useViewState += split + setSplit 编排单点 + recordViewStateSlice split 解包 + prefs 写入 fire-and-forget（setViewMode 同族编排单点谱）；机制面 = 架构师/构造权设计侧零处方——**语义锁**：即切即存零确认（可逆非破坏——C94 同族）+ 重启按 prefs 恢复 enabled（PREFS_VERSION 3→4 迁移面——batch4 §8 四件套登记；prefs-service v4 后端已建 = 机制面在位零触——prefs-split-layout.test.ts 保护面）+ 零标签优先（§5.1/§5.5）。
- **paneBNoteId 独立选择**（tab-state 面：零标签联动——closeTab 零 paneB 清空；paneB 零选面 = ViewerEditor 空态既有族零触「选择一条笔记」面 §5.5）。

### 6.5 状态五态与文案（分屏专属面——共享表 §5.7/§5.8 承接）

| 态 | 设计（分屏专属增量） |
|---|---|
| 加载 | 窗格激活刷新 = 同步渲染零加载态（§6.4 降载面——激活即刷新零转场） |
| 空 | split enabled 零集合 = 窗格面零渲染（零标签优先 §5.1）；paneB 零选 = ViewerEditor 空态既有族零触 |
| 错误 | prefs 写失败 = 本地态已生效 + 静默 catch（fire-and-forget）；CONFLICT = §6.2 既有族；笔记读取失败 = 状态栏既有族 |
| 有值 | 双栏等分面（divider 1px border-strong；两态中性表面——活动 surface/非活动 bg-alt） |
| 边界 | 同笔记双开 + CONFLICT（§6.2）；960 双栏 210px 算式（§6.6）；编辑态活动窗格语义（batch4 §2.8 登记——编辑窗格 = 活动窗格面语义；脏草稿 B 窗格保留零强刷 §6.2） |

- **文案面 = §5.8 表逐字**（分屏钮状态感知双 title / CONFLICT 逐字 / 已保存既有族——零分屏独立新文案面；batch4 §2.9 单表承接）。

### 6.6 token / a11y / 暗色 / 窄窗 / 图标

- **token**：全既有零新色值——surface + border（活动窗格）/bg-alt（非活动——亮度递进）/--border-strong（divider）/grid 结构值。新类族 = .split 族（§9.4 枚五——命名建议面）。
- **a11y**：分屏钮 = aria-pressed 双通道（中性强调视觉 + pressed 态）；窗格组 = 零新增 region 语义（ViewerEditor 既有面各自承载）；键盘 = 分屏钮 Tab 序 + Enter（条尾——§5.6）；焦点管理 = 面板族锚定活动窗格容器（position:relative 面）；零焦点圈定面（常驻面非模态）。
- **暗色**：零新颜色 token → 暗色分区零改动；两态中性表面暗底 = 亮度递进面（--bg-alt 暗值分层——uiux §3.2 逐字面）；divider 暗值既有；squint test 两态可辨走查面。
- **窄窗（960px 算式——batch4 §2.13 承接）**：960 − 侧栏 200 − 列表列 340 = 阅读区 420 → 双栏各 ≈210px（min-width:960 窗口下限面——main/index.ts:287 minWidth 960 逐字登记）；窗格标题 ellipsis + 正文 CJK 折行 + 长词 break-word（markdown 族既有）；per-pane viewer-header flex-wrap（Bug #3 防御零改动——batch4 §2.13 面）；210px 窄窗格动作行按钮面 = flex-wrap 折行承载（零横向溢出）。
- **图标面**：零新增名——分屏钮纯文本两字（零图标面——位置稳定按钮 = 文本节奏族）；窗格组零图标（ViewerEditor 既有面零触）；icon-paths 30 名名单本轮零增（§9.3 自证面）。

---

## 7. StatusBar 到期位与快捷键第二暴露面（iter-3/iter-5 · C-8 族 · R9/R10 裁定落地）

**七要素映射**：到期位 = §7.1；第二暴露面裁定 = §7.2；落位与累加宽 = §7.3；复习会话指示位 = §7.4；文案表 = §7.5；token/a11y/暗色/窄窗/图标 = §7.6。

### 7.1 到期位「今日 {n} 卡待复习」（C-8 零点击语义逐字面）

- **形态 = 纯文本 .status-item**（零新类零新 CSS 零点击语义——StatusBar.tsx:65-66 注释逐字面承接「零点击语义纯文本（.status-item 既有族零新类零新 CSS）」；C-8 零点击语义先例 = 摘要进度指示位同族——系统状态面零 affordance 暗示）。
- **渲染条件 = total>0 且复习会话非 active**（零到期零渲染零噪音——C-8 族条件渲染语义；**会话 active = 进度指示位交接承载**（§7.4——零冗余面：「今日 5 卡待复习」与「复习中 2/5」并存 = 同面语义冗余——交接裁定；done 终态 total=0 = 自然隐）。
- **title 引导 = 「命令面板可打开复习视图」**（palette 引导 title 通道零视觉增量——C-8 零点击纪律：到期位自身零点击零 affordance，引导由 title hover 面承载；构造侧可升级 formatCombo('mod+k') 消费面登记——单一来源纪律面；数据面 = srs:due total（今日到期数截断前口径——ipc.ts:289-293 注释面承接））。
- **刷新面 = 挂载拉取 + 事件驱动零周期泵**（应用挂载 srs:due 拉取（total 面）+ 复习评分/重现伴生本地事件驱动更新——**零周期轮询热路径纪律**（spec §10「新功能默认不入热路径」逐字面；C92 摘要面「终泵经既有 refreshNotes 泵」同族先例——零新泵零新定时器）。

### 7.2 快捷键表第二暴露面裁定（R9——StatusBar 面）

- **裁定 = StatusBar 面**（vs 设置面）：① 常驻可见（设置面 = 模态内面——可发现性需先开设置；? 键/palette 两通道已在，第二暴露面价值 = **第三通道常驻面**）② 点击先例（status-video-task 可点击面 StatusBar.tsx:44-59——cursor pointer + onClick + title 族 + 内联按钮 stopPropagation 先例——可点击状态面零新机制）③ 同面知识族（到期位 = 复习知识族邻位——状态栏知识状态族落位语义）④ 960px 累加宽可行（§7.3 算式）。
- **设置面 = 备选登记**（SettingsDialog 分区面——否决理由：模态内面可发现性低 + 设置面本轮零触纪律 + 第三通道价值流失）。
- **形态 = .status-link 可点击文本「快捷键」**（新单规则块族 §9.4 枚三——cursor pointer 面；title = 「查看键盘快捷键（? 键）」双披露（功能 + ? 键次级通道）；**click = help.open 同信号源**（ShortcutHelpDialog 既有——modal-title「快捷键」ShortcutHelpDialog.tsx:28 实读；**? 键/palette/状态栏三入口同面**——OQ9 双入口原则延展面）。键盘等价通道 = ? 键（状态栏入口 = 指针通道补充——span 可点击面键盘不可达 = 既有面同状况登记；构造侧可 button 语义承载 role/tabIndex——两面合法设计侧登记）。

### 7.3 落位与 960px 累加宽算式

- **右组顺序裁定**（DOM 序）= [statusMessage 位（既有条件 L38-40）｜视频任务位（既有条件 L44-59）｜摘要进度位（既有条件 L60-70）｜**复习进度位（新——会话条件 §7.4）**｜**到期位（新——条件 §7.1）**｜**快捷键入口（新——恒在）**｜MCP 状态项（既有末位零触 L71-74）]。落位纪律 = 摘要位注释「视频任务指示位之后 MCP 状态项之前（任务指示族相邻——T03 落位断言零触碰）」同谱延展（StatusBar.tsx:64 逐字）——新三枚插摘要位后 MCP 前 = 既有三位相对序零触。
- **960px 累加宽算式**：常态右组 = 到期位 ≈110px（「今日 5 卡待复习」8 字 ×12px + gap）+ 快捷键 ≈40px（「快捷键」3 字）+ MCP ≈80px + gaps ≈20px ≈ 250px；左组 = 笔记计数 ≈60px + 标签过滤（条件）+ status-path（max-width 320 ellipsis 弹性——global.css:1789-1795 面）+ spacer（flex:1 可压缩零）≈380-400px；合计 ≈650px < 960px ✓。**极限累加面**（视频任务 320 max-width + 摘要 ≈120 + 复习进度 ≈150 + 到期 + 快捷键 + MCP 全在场）≈ 右组 850px + 左组基础 ≈60px ≈ 910px < 960px——status-path ellipsis 弹性 + spacer 压缩双防御零溢出（rig 走查面登记）。

### 7.4 复习会话指示位（进度点②承载——§4.5 三点表面）

- **「复习中 {done}/{total} · 连对 {n}」**（.status-item 既有族零新类零新 CSS——C-8 零点击语义面；落位 = 到期位邻位（§7.3 序——交接面：会话 active 到期位隐、进度位承——语义交接零冗余）；连对 = 连续「掌握」计数（模糊/忘记归零——§4.5 登记；依据 = batch4 §7.4-D10 收敛面「连对数」）；数据面 = 会话本地计数（review-session 态）+ dueRemaining 主侧对账（§4.4））。
- **排期轻提示共存面**：「下次复习：{M月d日}」（statusMessage info 位 L38-40 右组首独立位——5s 自清）与复习进度指示位共存 = 双位语义零重叠（轻提示 = 一次性瞬态 / 进度位 = 会话常驻）✓。
- **会话结束面**：Esc/[退出复习] → 进度位条件卸载（会话 null = 条件渲染卸载——C92 摘要面「完成自清（条件卸载）」同纪律零残留）。

### 7.5 文案表（定稿——本轮增量面）

| 文案项 | 定稿文案 | 载体 |
|---|---|---|
| 到期位 | 今日 {n} 卡待复习（title：命令面板可打开复习视图） | .status-item 纯文本（n = srs:due total） |
| 快捷键入口 | 快捷键（title：查看键盘快捷键（? 键）） | .status-link 可点击文本（click = help.open 同信号源） |
| 复习进度 | 复习中 {done}/{total} · 连对 {n} | .status-item 常驻指示位（会话条件） |
| 排期轻提示 | 下次复习：{M月d日}（§4.4——statusMessage kind info 既有面零新文案机制） | status-msg-info |

### 7.6 token / a11y / 暗色 / 窄窗 / 图标

- **token**：status 族全既有（global.css:1769-1802——.status-bar/.status-item L1782/.status-path L1789/.status-video-task L1797 可点击面先例）+ status-msg-info（statusMessage 既有族）+ text-dim/text 档。新类族 = .status-link 单规则块（§9.4 枚三——cursor pointer；hover 色面可选登记零锁定）。
- **a11y**：到期位/进度 = 纯文本通道零色依赖；快捷键入口 = 可访问名「快捷键」（文本）+ title 双全；键盘等价 = ? 键（零键盘可达性缺口——双通道论证 §7.2）；MCP 末位零触（T03 断言面）；焦点可见零改动（若构造侧 button 语义承载 = 全局 focus-visible 族）。
- **暗色**：零新颜色 token → 暗色分区零改动自动适配（status 族暗值既有）；到期位文本 = text/text-dim 既有档。
- **窄窗**：§7.3 累加宽算式（常态 ≈650px/极限 ≈910px < 960——path ellipsis + spacer 压缩双防御）。
- **图标面**：零新增名（到期位/进度/快捷键入口 = 纯文本面；MCP dot = 既有零触；icon-paths 30 名零增）。

---

## 8. badge-enc 加密徽标（iter-1 · C106 徽标面 · 类名定稿 badge-enc）

**七要素映射**：类名裁定 = §8.1；视觉规格 = §8.2；落位四站点 = §8.3；双徽标共存与 a11y = §8.4；暗色/窄窗/图标 = §8.5。

### 8.1 独立类名裁定（batch4 .badge-encrypted → badge-enc 定稿）

- **类名 = badge-enc 独立结构类名**（spec §7/R6 权威定稿；batch4 §5.3 提案名 .badge-encrypted 本轮修订——badge 族短名谱系同谱：badge/badge-note/badge-link/badge-video/badge-music（global.css:1011-1046 实读））。
- **三源码钉零触面**（item-list-lock-badge.test.ts:20-26,41——「badge badge-lock」源码正则计数 = 3 钉：普通/置顶组行 L359 + 回收站行 L421 + 待办行 L490 三站点实读核验；badge-enc 独立类名 = 零碰撞面——lock-badge 钉零触；**spec §11 坑清单登记面**）。
- **架构师线兼容承载**（「badge-lock 族同构 · 零新增图标密度纪律」——色彩配方同族（§8.2）+ 类名单源分立（防碰撞）= batch4 §5.3 两口径统一面）。

### 8.2 视觉规格（文本形态——badge-lock 先例同构零新色值）

```
.badge-enc = .badge 形态底（global.css:1011-1019——inline-block + padding 0 var(--space-sm)
             + --radius-xs + micro 11px/500 + line-height 18px badge 族配方零新体系）
             + badge-lock 配方同构（global.css:2042-2045 先例——底 = var(--badge-lock)
             亮值既有（L73-75 token 面）/ 暗值既有覆盖（L261-262——batch4 §5.9 对校面）
             + fg = var(--text-dim)——弱化态徽标词族 C55 先例同族）
文本 = 已加密 ｜ title = 已加密 · 已排除出思源同步 · 密文对外部工具与 MCP 不可读
（§1.6 文案表逐字面——锁态显式披露词族）
```

零新色值（全色值 = token 变量名指称零字面量——COLOR_TOKENS 名单零改动；badge 族文本形态零图标面——badge-lock/badge-note 同纪律）。

### 8.3 落位四站点（AC-02「ItemList 行内显示 badge-enc」逐字 + viewer 面）

| 站点 | 落位 | 渲染条件 |
|---|---|---|
| ① ItemList 普通/置顶组行 | badge-lock 邻位（L359——badge 链尾） | note.encrypted = true |
| ② ItemList 回收站行 | badge-lock 邻位（L421） | 同（回收站加密笔记面诚实披露） |
| ③ ItemList 待办行 | badge-lock 邻位（L490） | 同 |
| ④ ViewerEditor viewer-meta | badge 区（L1003 badge-lock 邻位——类型徽标/同步徽标链尾；batch4 §5.1 落位谱系） | 同（加密态阅读面） |

- **渲染条件数据面** = note.encrypted（Note.encrypted 运行时派生面——architect §5.4 listAll 占位 Note 裁定同源：meta.title =「加密笔记」占位（§1.6 文案表）+ encrypted 派生；decrypt = 徽标消失 + 标题还原（§1.4 成功三面联动））。
- **徽标顺序登记** = 类型徽标 → 同步/警示徽标 → 锁徽标 → **enc 徽标**（状态徽标链尾——加密 = 文件级状态、锁 = 编辑级状态层次序面）。
- **列表行标题联动面** =「加密笔记」占位（加密）↔ 实际标题（明文）——selectNote 读取面联动零新机制。

### 8.4 双徽标共存与 a11y（C55 锁 × C106 加密——Part 1 §1.5 引用面）

- **双徽标共存 = 合法面**（C55「已锁定」× C106「已加密」并列显示——语义分立文本通道各自诚实；共存概率低登记（加密笔记典型为锁定态——双徽标 = 状态完整披露面零隐藏）；batch4 §5.3 面）。
- **a11y**：徽标 = 文本通道零色-only 依赖（中性徽标零语义色——弱化态词族）；徽标文本可读（屏幕阅读器通道天然）；title 全披露面（hover 补全）。
- **暗色**：零新颜色 token → --badge-lock 暗值既有（L261-262 覆盖——batch4 §5.9 对校逐字）自动适配；暗底 text-dim 对比既有档走查面。
- **窄窗**：列表行 meta 区 flex-wrap 既有（list-item-meta global.css:962-968 flex-wrap 面——徽标累加型超宽风险区防御既有语汇；340px 行面徽标链折行零横向溢出）；viewer-meta flex-wrap（Bug #3 面同谱）。
- **图标面**：零新增名（文本形态——badge 族零图标先例；「零新增图标密度纪律」架构师线承载面）。

### 8.5 状态五态与施工注记

零独立状态面（徽标 = 条件渲染原子面：encrypted true/false 二值——加载/错误面随宿主分支既有（ItemList 加载「加载中…」L395 / 读取失败状态栏既有族）；无空态语义（未加密笔记 = 零徽标零噪音——§1.5 空态面登记同谱）。施工注记：四站点接入 = badge-lock 邻位同谱插桩（源码正则钉零触纪律——§8.1）；viewer-meta 站点 = L1003 badge-lock 邻位插桩。

---

## 9. 横切义务（分歧闭合 · 空态词族全表 · 零新增自证 · 施工预检）

### 9.1 batch4 §7.4 分歧登记处置总表（D1-D8 本轮处置 + D9-D12 收敛承接）

> 性质承接：batch4 §7.4 声明「D1-D8 = 待编排者裁定分歧（裁定权 = 编排者）；D9-D12 = 已收敛」——本轮处置 = 设计侧建议定稿（spec 权威逐字依据在册），编排者可逐项否决（§0.2 同口径）。

| D | 分歧项 | batch4 两线立场 | 本轮处置（设计侧） |
|---|---|---|---|
| D1 | C105 落位 | 架构师 = 五段 viewMode + 列表列外提；设计侧 = 阅读区表面置换 | **闭合（R1）**：五段 viewMode 'review' + ItemList review 分支——spec §7 已裁面；适配承诺兑现 = §4.2 窄列算式 + §3.5 五段走查修订（batch4 D1「若裁五段 → 卡面/评分/翻面面列表列 340px 适配算式 + 五段窄窗走查修订」承诺逐字履行） |
| D2 | 标签条落位 | 架构师 = app-body 顶部全宽横条；设计侧 = 阅读区列顶部 | **闭合（R2）**：中栏顶部 = 列表列顶部（spec §7「中栏顶部」+ architecture.md:57「与 ItemList 同列容器」双源逐字直读——§5.1 三案登记；全宽案 = 历史提案被现行口径取代；阅读区案 = 备选面容器宽自适应） |
| D3 | 双开语义 | 架构师 = noteId#instanceSeq 实例序号双开；设计侧 = id 唯一集 + 窗格级 | **闭合（R3）**：tab-state.ts 实现面逐字承接（openTab 幂等唯一集 + tabId=noteId#instanceSeq 命名承接 + 窗格级双开 paneBNoteId 承载——两线融合面实现已建；设计侧零增量） |
| D4 | ratio 面 | 架构师 = 拖拽 0.2-0.8 clamp 首版纳入；设计侧 = 等分不可拖首版 | **闭合（R4）**：只读等分（spec §3 不做清单「若 Phase 2 裁定只读比例」条件面成立；拖拽 = 扩展面 S4；clamp 窄侧像素算式/范围收敛 0.35-0.65 复审义务在册 §6.1） |
| D5 | CONFLICT 交互 | 架构师 = 重新加载单动作 + 披露词族；设计侧 = commitDraft confirm 逐字 | **闭合（R5）**：既有 window.confirm 逐字（store.ts:941——文案零改动纪律）+ best-effort 分态 + 「此笔记在其他视图已保存更新」披露词族兼容面登记（§6.2——架构师线兼容承载） |
| D6 | palette 成员 | 架构师 = 三枚含 view.split；设计侧 = view.split 收敛 | **闭合（R6）**：零新增建议（44 顶格维持——weekly/review/encrypt 三枚已建实读自证 §6.3；若纳入 = 受控三点套预登记 + 零 kbd 徽章纪律） |
| D7 | C106 入口面 | 架构师 = 动作行按钮 + palette 零；设计侧 = palette + 动作行零新增 | **闭合（R7）**：spec iter-1「动作行双入口」逐字——两线合一（palette 死入口修复 + 动作行「加密」按钮新建；同信号源 §1.1 四路入口表） |
| D8 | 评分三档文案/色面 | 架构师 = 不知道/模糊/知道 + 彩色映射；设计侧 = 忘记/模糊/掌握 + 中性 | **收敛（batch4 §4.3 定稿承接 + spec §8 锁定面）**：忘记/模糊/掌握 + btn-sm 中性三档（§4.3——spec §8 三态 = 卡状态面映射非评分档 + 中性按钮族纪律；「若裁彩色评分」面未触发——状态微行三态色点承载 spec §8 映射） |
| D9-D12 | 空态判据/披露键盘句法/对话框结构/数据源 | batch4 已收敛行 | **零改动承接登记**（D9 四计数全零 EmptyState = §3.6；D10 连对数/空格翻面/键位预检/句法锁定/加密卡协同 = §4.3-§4.5；D11 三态单对话框/会话主案/三分类/复输/明文确认 = §1.2-§1.3；D12 现状计数 + 披露微行 = §3.2-§3.3） |

### 9.2 空态文案词族全表（EmptyState title/description 定稿逐字粒度——任务面）

| 面 | glyph | title 逐字 | description 逐字 | 动作 | 判据/语气审计 |
|---|---|---|---|---|---|
| WeeklyView 零活动（新增） | calendar-days（既有名复用） | 本周还没有动静 | 新建一条笔记，或随机回顾已有笔记，让本周的计数动起来 | [新建笔记] [随机回顾] btn ×2 | 四计数全零判据（batch4 §3.6 架构师线判据——D9 收敛面）；具体行动双通道 ✓（iter-5 行动引导审计） |
| ReviewView 零到期（新增） | check-square（既有名复用） | 今天没有要复习的卡片 | 在笔记正文中以 srs 围栏块标记卡片，到期后系统会安排复习 | 零 | R11 单面收敛（§4.7——total=0 不可区分面）；标记卡引导 = description 承载 ✓（行动引导审计：句法引导诚实披露） |
| ReviewView done 终态面（非空态） | — | 今日复习完成 | 本次完成 {n} 次评分 · 今日队列已清空 | [退出复习] | sessionDone 面（§4.7）——终态非空态面（零队列诚实 + 成果披露） |
| 零标签阅读区（既有面零触） | book-open | 选择一条笔记 | 从左侧列表选择，或新建笔记 | 零 | ViewerEditor.tsx:542 既有逐字——batch4 C-3 承接（§5.5） |
| **既有面零改动登记** | file-text / trash / palette 族 | 知识库还是空的 ／ 回收站是空的 ／ 未找到匹配的笔记或动作 ／ 未找到匹配的笔记 | 创建你的第一条笔记，或导入现有 Markdown 文件 ／ 删除的笔记会移到这里，随时可以恢复 ／（零）／（零） | 既有面各自 | 列表零笔记/回收站/palette 零命中/switcher 零命中——**全部既有面零触**（C122/C99/iter-5 面非触登记——文案表权威零碰撞；语域一致性：「回收站是空的」「本周还没有动静」同谱口语语体） |

- **语气双要求审计（uiux §5.7 成文化）**：新增空态两面 = 全部具体行动（零空洞打气）+ 诚实披露（零指标虚构）✓；零到期面零动作裁定理由 = 数据面不可区分诚实（§4.7 R11——description 句法引导承载行动性）；onboarding 三通道克制范式（palette/帮助面板/空态行动引导——**零第四通道**：零轮播零引导遮罩零阻断面；iter-5 引导轻面 = 三通道既有面增强 + §7 状态栏引导位（到期位 title + 快捷键入口）——引导轻面零新面登记）。

### 9.3 零新增 token/图标/动效/z-index 确认（自证面）

- **icon-paths 30 名清点实读自证**（2026-12-25 grep 全量核验）：core 20 名（menu-list/link/history/crosshair/archive/expand/arrow-up-right/star/search/network/check-square/square/chevron-down/chevron-up/caret-right/chevron-left/chevron-right/alert-triangle/message-square/**x@L117**）+ objects 8 名（filter-off/trash/clipboard-list/file-text/book-open/tag/sliders-horizontal/**calendar-days**）+ media 2 名（rewind/fast-forward）= 30 名。**本轮消费清单**：x（TabBar 关闭钮——core）/ check-square（ReviewView 空态——core）/ calendar-days（WeeklyView 空态——objects）/ book-open（零标签阅读区既有面引用——objects）——**全部在册零新增**（spec §8「icon-paths 30 名」锁定逐字面）；icon-paths 三文件行数面零增量（每文件 ≤300 行余量维持）。
- **零新颜色 token**：七类族零新色值（§9.4 全表面色值 = token 变量名指称零字面量——COLOR_TOKENS 名单零改动；暗色分区 L201-302 零改动自动适配）。
- **零新动效**：本轮零新动画面（NoteKeyDialog = modal 族 kb-fade-in/kb-rise-in 既有 keyframes L412-419 面；卡面推进/条浮现 = 条件渲染零动效——batch4 §2.10 逐字；Motion=2 零增；reduced-motion 全局归零面既有 L397-402 零涉及）。
- **零新 z-index**：NoteKeyDialog = modal 族 z-index 100 既有；TabBar/分屏/到期位/快捷键入口 = 常驻面零浮层；面板族锚定活动窗格容器（z-index 44-45 阶梯既有——§6.1）。
- **结构值豁免口径**：宽/高/max-width/行高数值档 = 结构值族（tokens.test ④ 治理面零占用——C-20/batch4 §0.1 口径承接；§9.7 算式面全结构值）。

### 9.4 新样式类族全表（七枚——全引既有 token 零新色值；命名 = 建议面施工侧微调权、形态零改动纪律）

| # | 类族 | 节 | 配方面（全既有 token 引用） | 迭代 |
|---|---|---|---|---|
| 1 | .kbd 键帽族 | §2.2 | --border/--surface/--text-faint/--font-mono/--font-size-micro/--radius-xs/--space-sm（五要素 = search-kbd 逐要素承用） | iter-1 |
| 2 | .badge-enc | §8.2 | .badge 形态 + --badge-lock 底 + --text-dim fg（badge-lock 同构） | iter-1 |
| 3 | .status-link | §7.2 | cursor pointer 单规则（hover 色面可选零锁定） | iter-1/iter-3 |
| 4 | .tab-bar 族（.tab-bar/.tab-bar-item/.active/.tab-bar-close/.tab-bar-split） | §5.2 | --surface/--border/--bg-alt/--text-dim/--text/bg-hover/scrollbar 族 | iter-4 |
| 5 | .split 族（.split-panes/.split-pane/.split-pane-inactive/.split-divider） | §6.1 | surface+border（活动）/bg-alt（非活动）/--border-strong（divider） | iter-4 |
| 6 | .weekly-view 族（.weekly-view/.weekly-card-grid/.weekly-card/.weekly-card-label/.weekly-card-value/.weekly-note/.weekly-queue） | §3.2 | surface/border/radius-sm/--space-xl/--space-lg/组头四 token/font-size-xl | iter-2 |
| 7 | .review-session 族（.review-session/.review-header/.review-card/.review-status/.review-grade-row/.review-keys） | §4.2 | surface/border/radius-lg/--space-3xl/--ok--warn--danger（色点）/btn-sm 族 | iter-3 |

- **append-only 纪律**：全部新规则置 global.css 追加位（token 分区 L11-303 唯一字面量区零触；批 3 续篇分区 L4503+ 面零碰撞——追加位 = 构造侧承载，设计侧锁：零 token 区插入、零既有规则改动）。

### 9.5 暗色双底映射总表（零新颜色 token → 暗色分区零改动自动适配走查面）

| 组件面 | 暗色适配机制 | 走查点 |
|---|---|---|
| NoteKeyDialog | modal 族/form 族暗值既有（L201-302 面） | 遮罩 blur 面暗底可辨；password 输入暗值既有 |
| .kbd 键帽 | --surface/--border/--text-faint 暗值既有 | 键帽对行底暗底分层可辨 |
| WeeklyView 计数卡 | surface 对画布 bg 暗值分层既有 | 2×2 卡暗底边界可辨；数字 text 暗对比既有档 |
| ReviewView 卡面 | surface 卡对列底暗分层；三态色点 --ok/--warn/--danger 暗覆盖既有（L235-249 档面） | 色点暗底对比 ≥3:1（uiux §6 非文本对比标准） |
| TabBar | --bg-alt 激活态暗值分层既有 | 激活/非激活两态 squint 可辨；divider 暗值既有 |
| 分屏两态 | surface（活动）/bg-alt（非活动）亮度递进面 | uiux §3.2 逐字面——暗色以亮度递进表达层级 |
| 状态栏三新位 | status 族暗值既有 | text-dim 暗档既有；MCP dot 零触 |
| .badge-enc | --badge-lock 暗值既有（L261-262） | 暗底 text-dim 对比既有档 |
| COLOR_TOKENS 名单 | 零改动（tokens.test ① 治理面零触） | — |

### 9.6 a11y 汇总（keyboard-first 专项权重高于往轮——任务面；uiux §6.4 十项口径）

- **键盘全路径逐组件**：NoteKeyDialog（autofocus + Tab 序 + Enter 提交 + Esc 零确认 + 任务锁期零响应）；palette（U+2191/U+2193 循环 + Enter 既有——CommandPalette.tsx:6/L188-195）；ReviewView（挂载焦点 + 局部键 1/2/3/Space/Enter/Esc + Tab 序 [显示答案] → 评分三枚 → [退出复习] + 焦点回还——§4.9）；TabBar（Tab 序 标签 ×N → 关闭钮 → 分屏钮 + Enter 激活——§5.6）；分屏（分屏钮 aria-pressed + Tab/Enter；面板族零焦点圈定）；到期位（文本通道 + title 引导；键盘等价 = palette view.review 通道）；快捷键第二暴露面（指针通道 + ? 键键盘等价双通道——§7.2）。
- **焦点可见**：全局 :focus-visible 2px accent outline 既有（global.css:382-385）——全部新面零专用焦点样式（族承用）；TabBar 关闭钮焦点态恒显（§5.3 三态）。
- **reduced-motion**：全局 prefers-reduced-motion 归零面既有（global.css:397-402）——本轮零新动效零涉及。
- **对比标准**：正文文本双底既有档零降格（零新色值 = 零对比降格面）；色点/中性徽标 = 文本双通道零色-only 依赖（全局口径面）。
- **ARIA 新增面清单**：role="tablist"/role="tab" + aria-selected（TabBar）/aria-pressed（分屏钮）/region「闪卡复习」（ReviewView 会话面）/EmptyState glyph aria-hidden 容器（既有口径 EmptyState.tsx）；状态栏面 = 既有族零改动。
- **零自建 window Esc 监听**（全局惯例——注册表单源面；ReviewView 局部 keydown = 组件面 §4.1 R12）。
- **AC-G5**：会话局部键头注登记义务（lib/review-session.ts 施工——§4.3）；shortcuts 131 例零弱化。

### 9.7 窄窗防御 960px 逐件算式表（rig 走查面——uiux §7.3 义务履行）

| 组件 | 算式 | 结论 |
|---|---|---|
| NoteKeyDialog | modal 480 ≤ 960（居中 + max-height 86vh 滚动既有） | ✓ 零新算式 |
| .kbd 徽章 | palette 行 title min-width:0 flex 徽章让位；帮助表面键帽 18px 档 | ✓ |
| WeeklyView | 卡 155px（(340−20−10)/2）；五段 266 < 308；普通列表 header flex-wrap 双行登记（§3.5） | ✓ |
| ReviewView | 卡面 ≤320 + padding 16 → 内容 288；评分三枚 148 < 288；表面头 wrap 两行；键帽微行 ≈110 < 320（§4.2） | ✓（D1 窄列修订面） |
| TabBar | 340 − padding 20 = 320 内容；单标签 ≈132-140 → 容量 ≈2.3 枚；溢出 = 水平滚动常态（§5.1/§5.4） | ✓ |
| 分屏 | 960−200−340 = 420 阅读区 → 双栏 210；per-pane header wrap；标题 ellipsis（batch4 §2.13 承接） | ✓ 零改动保留 |
| StatusBar | 常态 ≈650px/极限 ≈910px < 960（path 320 ellipsis + spacer 压缩双防御——§7.3） | ✓ |
| .badge-enc | 列表行 meta flex-wrap 既有（list-item-meta L962-968） | ✓ |
| 快捷键入口 | 并入 StatusBar 算式 | ✓ |

### 9.8 施工侧预检义务登记（spec §11 已知坑承接面——任务面「施工轮可消费」）

| # | 义务 | 节 |
|---|---|---|
| ① | 三源码字面量钉碰撞：item-list-search.test.ts:27（C120 分片受控——「提示行先于命中行」语义保持 + 行为示例仅增量）/ bulk-pdf-plan.test.ts:57 toHaveLength(44)（view.split 若纳入 = 44→45 受控三点套）/ item-list-lock-badge.test.ts:41 badge-lock=3（badge-enc 独立类名零触） | §6.3/§8.1 |
| ② | R7 注册表冲突预检：TabBar 切换键族 mod+数字若增 = 预检义务（本轮默认零新增——§5.6 登记）；ReviewView 1/2/3 局部键 = 注册表 9 枚实读裸数字键零占用 + Space/Enter 零占用安全面核验（§4.3）；shortcuts 131 零弱化；review-session.ts 头注登记义务（AC-G5） | §4.3/§5.6 |
| ③ | viewSignature 零新增项（weekly/review 分支复用 viewMode 既有签名项——ItemList.tsx:235 实读） | §3.1/§4.1 |
| ④ | overlayOpen 21 零新增（NoteKeyDialog 第 21 项既有 App.tsx:256-259；ReviewView = 组件局部 keydown 非浮层；TabBar/分屏常驻面零序表插位） | §1.1/§4.1/§10 |
| ⑤ | selectNote 伴生接线（R11——函数体最小增量或 lib wrapper 择一；store state 字段零新增 ADR-003；draft-guard 交互面核验义务 architecture.md:61） | §5.6 |
| ⑥ | view-state split 切片断链修复（R13——split 消费/写入面增量；prefs-service v4 后端已建零触——prefs-split-layout.test.ts 保护面） | §6.4 |
| ⑦ | paneB × HoverPreviewCard 交互面核验（architecture 风险面登记——构造侧核验义务：分屏态 paneB 笔记 hover 预览面零新增零冲突） | §6.4 |
| ⑧ | TabBar 关闭钮三态施工防漏（hover/激活/焦点——uiux §7.3-5 义务面） | §5.3 |
| ⑨ | kb.ts 四包装方法（srsDue/srsGrade/noteEncrypt/noteDecrypt 缺位——spec §5 施工增量；preload 白名单 :124-130 已在零触） | §4.1/§1.1 |
| ⑩ | 受保护基线零弱化全面（tokens 13 例/shortcuts 131 例/ipc-contract 59 例/contract-guards 族/note-service 30 例等——①-⑨ 零触红线面清单；rig 基线三点 iter-5 承接） | 全局 |

---

## 10. Esc 层序登记（本轮零新增层——overlayOpen 21 零新增自证）

- **noteKeyDialog = 第 21 项既有**（App.tsx:256-259 isNoteKeyDialogOpen 实读核验在册；层序 = 工具对话框族段末——clipDialog 之后 lightbox 之前，batch4 §10 L741-763 序表面在册；信号源 tryCloseNoteKeyDialog 已建 lib/note-key-dialog.ts:118-121；任务锁期不关 §1.2）。
- **reviewSession = 零序表插位（修订登记）**：spec §5/§7 逐字「会话态非浮层（组件局部 keydown，SlashMenu 先例族）」+「会话局部 keydown 非 window 级（R12 预检）」；D1 五段模型列表列分支 = 视图分支零浮层（weekly 同谱处置——batch4 §10「视图模式分支零浮层零序表插位」口径）；**batch4 §10「reviewSession 浮层组末插位」= 表面置换模型旧裁定修订登记**；Esc 语义 = 会话容器局部 keydown（焦点在会话面内）+ 消费点隔离（stopPropagation——closeTopLayer 尾链零误触：焦点模式/编辑态/搜索态）；lib/review-session.ts tryClose 面 = 组件局部消费（非全局序表）——构造侧承载。
- **TabBar/分屏/到期位/快捷键入口 = 常驻面零序表插位**（batch4 §2.11 登记面；分屏切换 = 即切即存零确认零序表面）。
- **overlayOpen 21 项零新增**（spec §5 逐字——本轮零新增浮层组件面：NoteKeyDialog 槽位既有 + App.tsx:419-453 浮层挂载清单条件挂载零新项）。

---

## 11. 页面设计提示词（供前端子代理直接消费——九件紧凑表；batch4 §9 提示词体例承接）

| # | 组件 | 施工要点（设计契约直读） | 零触红线 |
|---|---|---|---|
| 1 | NoteKeyDialog（§1） | 三态单组件 mode 分支（encrypt/unlock/decrypt）+ busy 任务锁（Esc 不关）+ kind→文案映射单点（§1.3 表）+ App 条件挂载（useNoteKeyDialogState().open）+ 锁态披露面 + 动作行「加密」按钮（入口②） | lib/note-key-dialog.ts 信号源零改 / overlayOpen 21 零新增 / modal+form 族配方零新 CSS / 硬闸词族逐字 |
| 2 | kbd 徽章族（§2） | .kbd 五要素新类（§2.2 规格）+ palette 动作行徽章四枚映射单点（§2.3 ①表）+ ShortcutHelpDialog.tsx:36 tag-chip→kbd.kbd 迁移 + formatCombo 产出唯一来源 | search-kbd 零触（SearchBar.tsx:242）/ tag-chip 类零删 / 无绑定零假徽章（AC-03）/ 帮助表面四组表结构零改动 |
| 3 | badge-enc（§8） | .badge-enc 新类（.badge 形态 + badge-lock 配方同构）+ 四站点插桩（ItemList L359/L421/L490 badge-lock 邻位 + viewer-meta L1003 邻位）+ note.encrypted 派生条件渲染 + title 逐字（§8.2） | item-list-lock-badge.test.ts:41 钉零触（badge-lock=3）/ badge-lock 类零复用零改 / C55 锁徽标零改 |
| 4 | WeeklyView（§3） | 新组件 + ItemList weekly 分支（database 后插）+ 2×2 计数卡（weekly-stats.ts 消费零改）+ EmptyState 单面（§9.2 表逐字）+ ViewModeSwitch 第四段（五段含 review——§3.5） | 分支链序零改 / viewSignature 零新增 / weekly-stats.ts 零改动 / 互斥收敛 setViewMode 既有单点 |
| 5 | ReviewView（§4） | 新组件 + ItemList review 分支 + lib/review-session.ts 五态信号源新建（头注局部键登记 AC-G5）+ 卡面三段 + 容器级局部键（1/2/3/Space/Enter/Esc stopPropagation）+ 状态栏三点（§4.5/§7.4）+ kb.ts srsDue/srsGrade 包装（preload 白名单已在） | shared/srs.ts 零改 / srs:due srs:grade 频道零新增 / closeTopLayer 零插位 / 密文零披露 |
| 6 | TabBar（§5） | 新组件 + .app-body 中栏 wrapper 容器（flex column——§5.1）+ 双按钮兄弟结构（tab 钮 + 关闭钮）+ 关闭钮三态（visibility 占位 L2945-2966 先例）+ 水平滚动溢出 + 零标签条隐藏 + closeTab 右邻契约 | ItemList/list-header/list-item 既有族零改 / 阅读区几何零改（420/210 算式保留）/ selectNote 伴生接线 = R11 择一（store 字段零新增） |
| 7 | 分屏（§6） | 右区容器 grid 1fr 1fr + ViewerEditor noteId prop 参数化（缺省分支零行为变化）+ divider 1px border-strong 不可拖 + 两态中性表面（零 accent）+ CONFLICT 既有 confirm 逐字 + view-state split 切片修复（R13）+ prefs v4 fire-and-forget | store.ts 乐观锁零触 / prefs-service v4 后端零触（测试保护面）/ 面板族 z-index 阶梯既有 / 零拖拽 UI（R4） |
| 8 | StatusBar 三新位（§7） | 右组插位：复习进度（会话条件）→ 到期位（total>0 且非 active）→ 快捷键入口（恒在）→ MCP 零触；到期位纯文本 .status-item + title；入口 .status-link + help.open 同信号源；挂载拉取 + 事件驱动零周期泵 | MCP 末位 T03 断言零触 / 摘要位·视频位落位注释族零触 / C-8 零点击语义（到期位/进度位零 affordance） |
| 9 | iter-5 承接行 | C100 视觉零差异契约（batch4 §1 逐字——虚拟滚动/分片接线零视觉面）+ item-list-search.test.ts:27 受控更新（语义保持仅增量）+ 基线三点（tokens/shortcuts/contract-guards 零弱化）+ 引导轻面 = 三通道增强（§9.2 审计）零第四通道 | 受保护基线全名单零触（§9.8 ⑩）/ 真实库 E:\tool\zsk 零触达 |

---

## RoleVerdict

```yaml
verdict: pass
blocking: []
advisory:
  - id: ADV-1
    item: "R2/D2 落位直读裁定 = 列表列顶部（340px）——若编排者回退阅读区列顶部备选面：容器宽度 420-740px 自适应（条形态/交互/视觉全同零返工——容量算式重算 ≈5-8 枚溢出低频面，§5.4 选型结论不变）"
    reason: "spec §7「中栏顶部」+ architecture.md:57「与 ItemList 同列容器」双源逐字直读；batch4 §7.4-D2「容器宽度随裁定——适配成本近零」逐字（§5.1 三案登记）"
  - id: ADV-2
    item: "R6/D6 view.split 零新增建议——若裁纳入：44→45 受控三点套 + 零 kbd 徽章纪律已预登记（§6.3）；bulk-pdf-plan.test.ts:57 断言受控更新三先例法"
    reason: "spec §5「不得援引批 4 先例自动放行——架构师 advisory」；44 顶格钉实读（commands.ts:386 D6 顶格预登记注释 + 测试钉）"
  - id: ADV-3
    item: "R11 ReviewView 空态单面收敛 + title 定稿歧义登记——任务面「今日无待复习卡片」vs batch4 §4.7 定稿「今天没有要复习的卡片」：本文档以 batch4 逐字为定稿（语域一致性：回收站是空的/本周还没有动静同谱）；编排者若定稿任务面简版 = 文案表（§4.8）单点替换零语义漂移"
    reason: "srs:due 数据面 total=0 不可区分零卡/有卡零到期（诚实登记）；AC-05「空态+标记卡引导」单面逐字；batch4 双分支案修订登记（§4.7）"
  - id: ADV-4
    item: "R12 帮助面板 tag-chip→.kbd 迁移——替代面（保持 tag-chip）已登记否决理由（同键双形态 = 三处一致性违背）；迁移安全面 = ShortcutHelpDialog 零测试钉核验在册（§2.3 ③）"
    reason: "任务面「palette/QuickSwitcher/快捷键表三处呈现一致性」；QuickSwitcher = 零徽章面诚实登记（笔记条目零绑定——非缺失）"
  - id: ADV-5
    item: "view.review「when 恒可见」登记——五段模型列表列分支与编辑态分列共存合法（§4.7 边界）；batch4 srs.review「非编辑态」守卫 = 表面置换模型旧裁定修订；编排者若保留守卫 = commands.ts 受控增量面（when 字段 + 注释链）"
    reason: "commands.ts:204 注释面实读「when 恒可见（§6.7 动作表『互斥收敛同族』）」——构造面既定，设计侧登记语义不处方"
  - id: ADV-6
    item: "会话局部键屏上披露标准 = 使用点键帽微行（上下文）而非帮助面板会话键条目（全局静态面）——误按预期风险面论证已登记（§2.4 审计表/§4.3）"
    reason: "会话局部键语义 = 会话中才生效；Things 3 一等公民理念承接；batch4 §7.4-D10 收敛面「1/2/3 键位预检义务」履行"
  - id: ADV-7
    item: "连对语义定稿 = 连续「掌握」计数（模糊/忘记档归零）——依据 batch4 §7.4-D10「连对数」承接面；会话态计数零持久化（C-23 同谱）"
    reason: "连对语义诚实（零假连续）；构造轮若需「连对」精确定义以本节为权威"
  - id: ADV-8
    item: "Cognee 知识库：本会话 mcp__cognee__* 工具不在可用面——主题检索/避坑查询/沉淀三义务本轮未能经 MCP 执行（AGENTS.md §5 异常约定：不阻塞主任务）；沉淀文本已由编排侧代录（见返回报告），检索义务以本会话源码/文档实读全量替代（§0 上游依据 + 各节实读行号自证）"
    reason: "派发书「若 Cognee 工具在你的会话不可用，在 RoleVerdict advisory 中披露，编排侧代录」逐字履行"
evidence:
  - artifact_ref: "deliverables/expert-team-21/design/DESIGN.md"
    line: "§0.2 R1-R12 裁定表 / §1-§8 九件逐件契约 / §9 横切（9.1 分歧闭合 9.2 空态词族 9.4 类族七枚 9.7 窄窗算式 9.8 预检十项）/ §10 Esc 序 / §11 提示词表"
    note: "本轮产出——施工轮可消费粒度设计契约（布局算式 + 文案逐字 + token 行号 + 状态五态 + 预检义务）"
  - artifact_ref: "deliverables/expert-team-20/batch4/DESIGN.md"
    line: "§2 L107-221（C99 标签条/分屏）/ §3 L222-324（C101）/ §4 L325-450（C105）/ §5 L451-597（C106）/ §7.4 L675-697（D1-D12 全表）/ §10 L741-763（Esc 序表）"
    note: "886L 承接基底——五组件契约/文案表逐字承接源 + 分歧登记处置依据（§9.1 总表）+ reviewSession 插位修订登记对象"
  - artifact_ref: "src/shared/ipc.ts"
    line: "L104-110（note:encrypt/note:decrypt 三分类注释）/ L289-298（srs:due/srs:grade 频道——total 截断前口径 L290 + dueRemaining 披露 L295）/ L301-302（IpcErrorCode 五值）/ L833-870（SrsGradePayload/SrsDueCardView{noteTitle,questionExcerpt:null}/SrsDueResult/SrsGradeResult 全形状）"
    note: "排期可见性（R10）/ 加密卡边界（AC-06 questionExcerpt null 防线）/ 错误码族对齐（§1.3）数据面核验成立"
  - artifact_ref: "src/core/note-crypto.ts + src/core/__tests__/note-crypto.test.ts"
    line: "note-crypto.ts:68-82（NoteCryptoErrorKind 三值 + code 映射 wrong-passphrase→VALIDATION/其余→INTERNAL）/ :129,:132（损坏/版本 message 词族同源）/ test:121-139（三分类行为例 + 篡改不可区分登记）"
    note: "错误三分类 × IpcResult 五类码族对齐面实读（§1.3 映射表依据——AC-01 设计面基础）"
  - artifact_ref: "src/renderer/lib/tab-state.ts + view-state.ts + weekly-stats.ts + review-session.ts（缺位）"
    line: "tab-state.ts 全 163L（六纯函数 + TabModel/TabSplitState + SPLIT_RATIO + D3 裁定自证头注）/ view-state.ts（现仅 {viewMode,dbSubView}——R13 断链面实读）/ weekly-stats.ts（computeWeekRange/countWeeklyActivity 导出在册——零改动消费）/ review-session.ts 未建核验（iter-3 新建面）"
    note: "D3 实现面承接（R3）/ R13 断链修复义务 / AC-04 weekly-stats 在位 / §4.1 状态机新建面"
  - artifact_ref: "src/renderer/components/{ItemList,CalendarView,CommandPalette,QuickSwitcher,ShortcutHelpDialog,StatusBar,ViewerEditor,EmptyState,SearchBar}.tsx"
    line: "ItemList L235 viewSignature/L359,L421,L490 badge 三站点/L395 加载轻文本/L581-615 分支链 / CalendarView L77-99 ViewModeSwitch 三段 / CommandPalette L144-177 renderRow+L188-195 键盘面 / QuickSwitcher 113L 零动作行 / ShortcutHelpDialog L28+L36 tag-chip / StatusBar L38-74（statusMessage L40/视频位 L44-59/摘要位 L60-70 注释 L64 落位+L65-66 零点击逐字/MCP 末位 L71-74）/ ViewerEditor L532 初始化轻文本+L542 零标签空态逐字+L1003 badge-lock / EmptyState 全签名 / SearchBar L242 search-kbd"
    note: "九件视图落位承载面全量实读（2026-12-25）——本文档全部行号引用为实读锚"
  - artifact_ref: "src/renderer/lib/commands.ts + lib/shortcut-table.ts + lib/shortcuts.ts"
    line: "commands.ts L185-198（view.weekly）/ L200-213（view.review——L204 when 恒可见注释 + keywords 六枚）/ L385-398（note.encrypt——L386 44 顶格登记注释 + when 选中守卫）；shortcut-table.ts L325-452（注册表 9 枚——裸数字键/Space/Enter 零占用核验）；shortcuts.ts L119-130（formatCombo 单一来源）"
    note: "C122 徽章映射表 / R7 预检（局部键安全面）/ 44 顶格自证（§6.3）/ ADV-5 依据"
  - artifact_ref: "src/renderer/styles/global.css"
    line: "L88-89,L274-275（scrollbar 双底 token）/ L355-372（细滚动条族）/ L382-385（focus-visible）/ L397-402（reduced-motion）/ L412-419（keyframes）/ L471（app-body）/ L516-530（search-kbd）/ L962-968（list-item-meta flex-wrap）/ L1011-1046（badge 族）/ L1111-1157（empty-state 族）/ L1163（viewer-header）/ L1553-1624（modal+form 族）/ L1769-1802（status 族——status-item L1782/status-path L1789/status-video-task L1797）/ L2042-2045（badge-lock）/ L2088-2096（list-header-bulk wrap）/ L2252-2274（palette 组头/行）/ L2945-2966（visibility 占位先例）/ L3712-3721（行删除钮 hover/焦点浮现同谱）/ L3903-3930（分段控件——seg.active L3926-3930）/ L4257-4268（db-board-card）"
    note: "本文档全部 CSS 行号引用 2026-12-25 实读锚——零新 token/零 hex 字面量结论基础（§9.3 自证面）"
  - artifact_ref: "src/renderer/components/icon-paths-{core,objects,media}.ts"
    line: "core 20 名（x=L117）/ objects 8 名（book-open/calendar-days）/ media 2 名 = 30 名清点"
    note: "spec §8 icon-paths 30 名锁定核验——本轮消费 x/check-square/calendar-days/book-open 全在册零新增（§9.3）"
  - artifact_ref: "src/renderer/lib/__tests__/bulk-pdf-plan.test.ts + src/renderer/components/__tests__/item-list-lock-badge.test.ts"
    line: "bulk-pdf-plan L53-57（toHaveLength(44) + 受控更新注释链）/ lock-badge L20-26,L41（badge-lock 接入点数=3 源码正则钉）"
    note: "三源码字面量钉实读（spec §11 坑清单承接）——R6 受控更新面/§8.1 badge-enc 独立类名零触面依据"
  - artifact_ref: "src/renderer/App.tsx"
    line: "L256-259（overlayOpen 第 21 项 isNoteKeyDialogOpen）/ L410-415（app-body 三列 flex）/ L419-453（浮层挂载清单）"
    note: "overlayOpen 21 零新增自证（§10）/ NoteKeyDialog 挂载面（§1.1）/ 中栏 wrapper 构造面（§5.1）"
```

> 收尾注记：本文档 = expert-team-21 Phase 2 设计契约轮唯一交接依据；施工轮消费序 = §0.2 裁定复核（编排者）→ §11 提示词表（前端子代理）→ 各组件节七要素（施工粒度）→ §9.8 预检义务（施工前置）→ §9.7 算式表（rig 走查）。P0 三规则自查：全文零 emoji 功能图标（空态插画 = SVG 描边 glyph 既有名单零新增名）/ 零紫粉渐变（零渐变使用面）/ 零 AI 模板味文案（§9.2 词族全表语气审计——具体行动 + 诚实披露双要求）。
