# 批 3 迭代 3 快照笔记 — C96 AI 选区处理（摘要/扩写/翻译/自定义——双触发面 + 落地三态 + 默认不改原文）

- 项目：LocalKnowledgeBase（E:\workspace\商城\knowledge-base）— expert-team-20 批 3（v0.19.0 智能与收集）施工序迭代 3/5（特性位 C96，批 3 五特性之 3/5）
- 角色：iter-3 施工代理（代码/受控面/笔记全部亲手写；编排者只协调与门禁，不代写）｜ 日期：2026-12-24
- 范围纪律：本迭代只做 C96（shared/ai-selection 建件 + main ai-client mode='selection' 预登记门开放 + renderer 信号源/浮层/确认框/双触发面接线/Esc 序表四处同步/global.css C96 分区）；iter-1/iter-2 施工面零触回退（ai-client = C96 预登记门面开放登记 §3-②——C95 chat 路径语义零变更）；iter-4..5 面零触（clip-snapshot/capture-inbox 模块 + guards clip 侧三例 + C109 clip/收件箱面零施工）；零真实网络测试/零新 IPC（87 不变——AiAskPayload selection 键族 = iter-2 契约预登记面零结构改动消费）/零新增依赖（9 runtime）/侧车红线/front-matter 零新键（guards it8 九键序钉）/noteFingerprint 零影响/INDEX_FILE_VERSION=1/PREFS_VERSION=3 零 bump/真实库 E:\tool\zsk\data 零触达（不启动应用）/不打包不升版（package.json/CHANGELOG/dist-mcp 零触）/git 零操作（快照 = 回滚锚点）/store.ts 零触碰（C-19 模块级信号源——selection-ai 独立信号实例）/palette 零动作（bulk-pdf-plan 40 不变）。
- 依据：spec §9 L199 C96 EARS（落地三态 + 默认不改原文 + 显式确认）+ §2 批 3 表③ + §5 L102-103（ai:ask/ai:cancel C95/C96 共用）；batch3/system-design.md §3 C96（L253-304——双触发面/动作四项/落地三态/合成外提/零新频道裁定）+ §7 受控登记面（§7.3 C96 行「ai:ask/ai:cancel/ai:stream 复用 mode='selection' + note:create + note:update——零自有新频道」）；batch3/DESIGN.md §3 C96（L256-373——文案定稿表 §3.7 权威/按钮层级附录 C-9/结构值 C-20）+ §11 Esc 序表（aiReplaceConfirm 确认框族相邻 + selectionAi 浮层组末 slashMenu 后 + overlayOpen 18→20 双枚本迭代承 aiReplaceConfirm 一枚）+ 提示词 3；batch3/test-plan.md §5 iter-3 行 + §4 C96 表；ai-selection.test.ts 12 例头注契约（API 签名权威面 D-1 纪律——编排者亲验 import 面 = ../ai-selection）；教训笔记 b3-iter-2 §11（钉碰撞模板第二实例 + 「可选增强不采纳」口径 + 待批期 Δ 归因）+ b3-iter-1 §11（模板首枚）+ b2-iter-2 §11（停线裁决闭环链）；b3-iter-2 §3 偏差清单（C-19 信号源等裁定口径——C96 复用 ai:ask 管线对齐）。
- 回滚锚点：git 零操作纪律——本快照目录（11 文件 UTF8 行数 + SHA256 钉死；源==快照 11/11 MATCH 自检——裁决⑱受控 shortcuts.test 镜像补入第 11 件）为唯一回滚锚点。
- 停线事项预告：**#5 ai-selection 12 例全转绿零停线达成**（建件后定向首跑一次全过——红相位掩盖族零显形；桌面推演 12/12 建件前互证）；全量终态暴露**一枚钉碰撞**（shortcuts.test L1145 overlayOpen 计数钉 18——任务书 §五条件面「overlayOpen/四处同步若触测试钉→模板停线登记」预登记面，非预授权清单面）——按模板零触登记 + 行级证据 + 最小修正建议案 + 裁决申请（§11.1）。**已裁决收敛（编排者 2026-12-24 行级亲验五锚坐实批准——受控点第十八枚 = 批 3 全序第十八受控点；「可选增强不采纳」口径在册；修后定向 131/131 全绿、终态 2096/2093/3 命中台账目标；执行与自验全登记 §11）**。待批期台账历史值 2096/2092/4（Δ=1 钉红精确归因）如实登记 §3-①/§11.2；guards clip 侧 3 唯余 = 预期遗留（iter-4 面一位未动）。

## 0. 终态对账（任务书 §二目标态 vs 实测逐项——2026-12-24 当轮实跑，非记忆值）

| 项 | 任务书预期 | 实测 | 对账 |
|---|---|---|---|
| 步骤 0 基线 | 116 文件/2084 收集/2081 过/3 败 + tc4；收集失败 3 套件 32 例 | 全命中（gate vitest-b3i3-baseline.json 落仓；RED=guards it2/it3/it7；tc4=TS2307×4 同分布）——开跑前亲跑确认，基线相符未触发停线 | ✓ |
| #5 ai-selection | 12 例全转绿（收集侧入集） | **12/12 全绿**（建件后定向首跑一次全过——断言原文零改动自证：本会话对该文件零 Edit/Write，mtime 3.48h = QA 落仓窗口 §3-⑪；桌面推演 12/12 互证 §3-⑳） | ✓ |
| vitest 总量 | 2096 收集/2093 过/3 败 | **2096/2093/3**（裁决⑱收敛后终态——同路径 JSON 覆写实测；修前历史值 2096/2092/4 登记 §3-①/§11.2） | ✓（裁决⑱收敛后实测） |
| RED 区 | guards clip 侧 3 唯余（一位不得动——iter-4 面） | **guards it2/it3/it7 3 唯余**（JSON 逐例核验；shortcuts 钉红裁决⑱后收敛归零） | ✓ |
| 收集失败 | 2 套件 20 例（clip-snapshot 10/capture-inbox 10） | **2 套件 20 例**（ai-selection 入集实证——JSON assertionResults 空集逐套件核验） | ✓ |
| typecheck | 3（clip-snapshot 2/capture-inbox 1——ai-selection 1 随建件消解 D-6；施工面零类型错误） | **3 = TS2307×3 同分布**（施工面 10 文件零错误零 TS6133/TS7006——D-6 纪律；未以删 import/删测试/加 any/tsconfig 弱化消除噪声） | ✓ |
| IPC | 87 不变（零新频道——C96 复用 ai:ask mode='selection'） | ipc.ts 零触（AiAskPayload selection 键族 = iter-2 契约预登记面零结构改动消费）；guards it3 红保持 87≠89（clip 二枚 iter-4 面自证） | ✓ |
| 零新增依赖 | 9 runtime 不变 | package.json/锁文件零触碰 | ✓ |
| front-matter/版本常量 | 零新键/版本号不动 | batch1-contract-guards 10/10 绿（FRONTMATTER_KEYS 九键序/INDEX_FILE_VERSION=1/PREFS_VERSION=3 零触自证——it8；插入为新笔记 = 标题公式 + 正文来源行，零 front-matter 键） | ✓ |
| 真实库 | E:\tool\zsk\data 零触达 | 不启动应用；测试只用夹具 | ✓ |
| 不打包不升版 | package.json/CHANGELOG 零触 | 零触碰（version 0.18.0 保持；dist-mcp 产物零触） | ✓ |
| git | 零操作 | 全程零 git 命令（快照 = 回滚锚点） | ✓ |
| iter-1/iter-2 施工面 | 零触回退 | iter-2 面零触（AiPanel/ai-view-state/ai-sse/ai-answer/ai-key/ai-key-store mtime 4.3-4.7h 簇 = iter-2 既有面甄别登记 §3-⑪）；**ai-client = C96 预登记门开放 + run() 模式分支重排（chat 路径语义零变更——§3-② 登记）**；iter-1 mcp 七模块零触（mtime 4.1h 簇） | ✓ |
| iter-4..5 面 | 零触 | clip-snapshot/capture-inbox 两模块零建件零误绿；guards clip 侧三例红保持；C109 clip/收件箱面零施工 | ✓ |
| 受保护绿面 | 全族零弱化 | **JSON 逐套件实测全 /0 failed**（mcp-tools 56/ipc-contract 59/batch1 guards 10/template-slash 14/tokens 13/icon-governance 20/bulk-pdf-plan 7（40 不变）/settings-search 11/settings-dialog 10/mcp-batch3-tools 21/mcp-custom-attrs 4/AI 三文件 32（ai-sse 12/ai-answer 12/ai-view-state 8）/shortcuts 131/131（裁决⑱收敛后——修前 130/131 钉红历史值 §11）等） | ✓ |
| store.ts | 零触碰 | 零 Edit（C-19 模块级信号源——lib/selection-ai 浮层状态机 + 替换确认独立信号实例；closeTopLayer 经信号源 tryClose 承载） | ✓ |
| palette/图标受控预授权面 | 预计零受控 | palette 零动作（C96 架构师裁定——选区触发键盘可达；commands.ts 零触 bulk-pdf-plan 40 不变 7/7 绿）；图标零新增（关闭 x = 既有名 icon-paths-core L117 复用——20/20 绿）；shortcuts 键位零触（Esc 序表 = 注释面追加行不触键位绑定——131/131 绿，裁决⑱后；修前 1 红 = 计数钉非键位面 §11） | ✓ |
| 桌面推演 | 建件前镜像预验 | **12/12 PASS**（b3i3-desk-sim.js 落 os tmpdir 不入仓；镜像实现与 12 例夹具全相容）+ 建件后定向首跑全绿互证（§3-⑳） | ✓ |
| P0 六模式 | 施工面零真命中 | 足迹 10 文件 **TOTAL HITS 0**（scan-b3i3.js 当轮落 os tmpdir；global.css 增量尾段切片口径；码位甄别登记 §5） | ✓ |
| 快照 | 全部改动/新增文件镜像 + 源==自验 | **11 文件**（新增 4 + 修改源 6 + 受控测试 1——裁决⑱ shortcuts.test 镜像补入）+ 本笔记；SHA 自检 **11/11 MATCH**（node crypto 双读互证 + b3i3-filestats.json 落 gate） | ✓ |
| 足迹 mtime 自检 | 施工足迹与清单一一对应 | 会话窗口（≥04:53）src 全量扫描 **恰 10 文件**与 §1 清单一一对应；测试文件簇 mtime 3.3-4.8h = QA 落仓/前迭代窗口（本会话零 Edit/Write 记录——§3-⑪） | ✓ |

## 1. 文件清单（11 = 新增 4 + 修改源 6 + 受控测试更新 1（裁决⑱——批 3 全序第十八受控点）；行数 = split(/\r?\n/) 口径（b2/b3 同口径）；SHA256 前 16 位 = node crypto 单通道 + 源==快照字节级 MATCH 11/11 自验）

| # | 相对路径 | 类型 | UTF8 行 | SHA256(前16) | 变更要点 |
|---|---|---|---|---|---|
| 1 | src/shared/ai-selection.ts | 新增 | 127 | 7807185E9EFD13CB | C96 选区解析 + 落地三态纯函数面（测试契约权威面 D-1）：extractSelectionText（UTF-16 code unit 口径——无效五输入拒绝 start<0/end>len/倒置/零长/null）+ resolveLandingPlan（replace∧¬confirmed → canApply:false+needsConfirm:true 确认闸；insert/preview 免确认）+ applySelectionResult（三态分派——preview/insert nextBody 字节级原样零写入反作弊面；replace+confirmed slice 算术实算；未确认拒绝零写入；非法范围防御零写入）+ SELECTION_LANDING_DEFAULT='preview' 缺省常量（EARS「默认不得改动原文」数据面）；四闸零适用披露 |
| 2 | src/renderer/lib/selection-ai.ts | 新增 | 462 | BAF67D19D7E85174 | C-19 模块级信号源三段（slash-menu/ai-view-state 先例族）：①浮层状态机（菜单/自定义输入/处理中/结果四相位 + 选区快照模块态瞬态档——openSelectionMenu 在途守卫/结果态新意图重置 + dismissSelectionMenuIfCollapsed 塌缩自关 + closeSelectionAi 处理中取消在途流 + phase-aware Esc 关闭通道 onRequestSelectionAiClose/tryCloseSelectionAi）+ 发送编排（sendSelectionAction/retrySelectionAsk——ai:ask mode='selection' 零新频道；kb fire-and-forget slash-menu 先例；受理失败 failSelectionAsk 陈旧守卫）+ routeSelectionAiEvent（requestId 关联路由——delta 累积/done 空结果判别/error 分类 aborted→stopped；sources 防御忽略；非当前请求忽略多路复用）+ 替换确认独立信号实例（open/close/setRunning 任务锁/tryCloseAiReplaceConfirm 层消费/isAiReplaceConfirmOpen overlayOpen 消费面——App 订阅面与流式 delta 解耦）+ 编辑区手术处理器注册桥（registerEditorSelectionReplace）；store 零触达；动作序/菜单文案/结果名映射常量（DESIGN §3.7/§3.3 定稿表） |
| 3 | src/renderer/components/SelectionAi.tsx | 新增 | 389 | 75035123626A991E | 双作用域浮层组件（阅读区/编辑区双挂载——scope prop 判别同刻仅一挂载）：菜单四行 template-item 族单行（摘要/扩写/翻译/自定义指令…）+ 自定义输入形态变换（editor-input 展宽卡族宽度即时变换零动画）+ 结果卡（卡头组头「AI 结果 · {动作名}」micro 四 token + 「预览 · 未改动原文」微行常驻暗示① + 正文 max-height 40vh 滚动 ReactMarkdown 同栈 + 静态光标 + 思考态「正在思考…」）+ 终态动作行 [插入为新笔记][复制][替换选区] btn-sm 中性三枚暗示②（替换 title「需确认」置末位）+ 关闭 x（btn btn-icon btn-sm + title/aria-label 双全）+ 处理中 [停止]；落地编排（插入 = note:create 标题公式「{源标题}（AI {结果名}）」+ 正文首行「> 来源：[[{源标题}]]」wiki-link 零新 front-matter 键 + 不自动打开克制 + 「已插入为新笔记」；复制 = copyBody 先例词族；替换 = openReplaceConfirm 信号）；错误/空/已停止全文本通道 + 重试闸（isAiErrorRetryable）+ 状态栏转移检测披露；键盘（阅读态容器 roving/编辑态宿主受控高亮）+ IME 守护 + mousedown preventDefault 选区保持 + 卸载/切笔记代际清理 |
| 4 | src/renderer/components/AiReplaceConfirmDialog.tsx | 新增 | 140 | 8A09BA9AE35949C0 | 替换选区确认框（renameConfirm 同形 modal 家族——DESIGN §3.4 结构逐字）：modal-title「替换选区」+ form-hint 影响说明双变体（阅读区「将用 AI 结果替换原文中选中的 {N} 个字。此操作直接写入笔记，请确认。」/编辑区「将替换草稿中选中的 {N} 个字，保存后生效。」——N = 码点数）+ 双摘录块（bg-alt max 2 行 clamp「所见即所换」+ 原文/结果微标签）+ [取消]（缺省焦点 autoFocus）[替换选区 btn-primary 右置] + 任务锁（running 禁用「替换中…」+ 遮罩/Esc 不关）；写入编排三分支（编辑区 = 注册处理器手术桥/阅读区 = fresh readNote + indexOf 首次出现精确匹配 + updateNote mtime 乐观锁 + refreshNotes；定位失败/选区漂移 = 「原文已变化，未找到选中内容」卡错误态诚实降级；CONFLICT/网络 = 状态栏中文）；成功「已替换选中内容」+ 关卡 |
| 5 | src/main/ai-client.ts | 修改 | 387 | 58B5F310FC1138AA | C96 预登记门开放（iter-2 门面「选区处理暂未开放」诚实披露门 → 受理）：ask() 校验闸模式分支（selection = validateSelectionPayload 三面——selectionText trim 非空/actionType 四值域/custom 指令非空；chat = question 非空/上限现状逐字）+ run() 模式分支重排（步骤 1-4 检索/sources 收编 else 分支重缩进——chat 路径步骤序/语义零变更；selection 路径零检索零 sources——选区文本即全部上下文）+ fetch/SSE 解析/错误映射共用段两模式复用零新机制 + buildSelectionMessages（system 选区处理纪律 + user 动作指令模板与选区文本块）+ SELECTION_ACTION_TYPES 四值常量；头注 C96 段 + ask() 文档注更新 |
| 6 | src/renderer/components/MarkdownEditor.tsx | 修改 | 551 | 9197CA19A557EEE2 | 编辑态触发面接线：evaluateEditorSelection（mouseup/select 双入口——extractSelectionText 纯函数判别 + IME 守护 composingRef C108 同族 + 斜杠菜单族优先边缘让位 + 在途守卫 + 塌缩菜单族自关）+ handleSelectionMenuKeyDown（textarea keydown 状态机——ArrowUp/Down roving clamp + Enter 选中/自定义行变换输入态；IME 守护；Esc 零拦截放行注册表 phase-aware 单一入口）+ selHighlight 受控高亮本地态（slashHighlight 同族 ADR-003 档三）+ 替换手术处理器注册 effect（活体 selectionStart/End + 快照等值漂移守卫 + applySelectionResult slice 合成 + rAF 光标落位——[body] 依赖刷新）+ textarea wiring（onKeyDown 合成/onMouseUp/onSelect）+ SelectionAi editor 作用域挂载（editor-textarea-wrap 内 SlashMenu 后——底缘下挂锚定）+ 头注 C96 段 |
| 7 | src/renderer/components/ViewerEditor.tsx | 修改 | 1106 | 351369AF83DACF45 | 阅读区触发面接线：computeViewerSelectionAnchor 模块级纯函数（选区矩形锚定——clamp + 翻转 + 极端窄窗回落；结构值估算登记 C-20 同族）+ evaluateViewerSelection useCallback（selectionchange 组件生命周期监听 + article mouseup 双入口——锚节点 article 内守卫防侧栏/搜索框选区误触 + 渲染文本面 sel.toString() WYSIWYG + 塌缩自关 + 在途守卫）+ 切笔记代际作废 effect（closeSelectionAi——在途流取消陈旧写入防御）+ article onMouseUp wiring + SelectionAi viewer 作用域挂载（AiPanel 后）+ 头注 C96 段 + useCallback import 增项 |
| 8 | src/renderer/App.tsx | 修改 | 416 | 9C46881FFD376EB7 | 四处同步之③④承载：overlayOpen 表达式 +isAiReplaceConfirmOpen()（18→19——C-19 信号源消费改造面；keydown 时刻 plain 读取零订阅；**shortcuts.test L1145 计数钉碰撞 §11.1——裁决⑱收敛修后 131/131**）+ onAiStream 订阅双路由（routeAiStreamEvent + routeSelectionAiEvent——多路复用兑现各自 requestId 守卫）+ aiReplaceConfirm 开合态订阅（useAiReplaceConfirmState 独立信号实例——delta 无关重渲染零）+ AiReplaceConfirmDialog 挂载（MergeConfirmDialog 后——模态族挂载位惯例）+ imports 三枚 |
| 9 | src/renderer/lib/shortcut-table.ts | 修改 | 410 | E9E60307F76ECE89 | 四处同步之①②承载：头注 C96 历史行（双块插位 + 四处同步义务逐枚注记）+ closeTopLayer 序表注释更新（aiReplaceConfirm 确认框族相邻/selectionAi 浮层组末）+ imports（tryCloseAiReplaceConfirm/tryCloseSelectionAi）+ closeTopLayer 双块插位（mergeConfirm 后 aiReplaceConfirm 块——任务锁层消费语义；tryCloseSlashMenu 后 selectionAi 块——phase-aware 关闭注记）+ overlay.close label 追加「选区 AI 菜单 / 替换选区确认」（toContain 钉族零碰撞 130/131 实测自证） |
| 10 | src/renderer/styles/global.css | 修改 | 4904 | 6D31D155C4B5DF5F | 尾部追加 C96 .selection-ai 族 + .ai-replace-excerpts 族（~180 行：容器面板族配方逐字 surface/border/radius-lg/shadow-lg/z-45/kb-rise-sm-in base 入场既有档 + 编辑态 absolute 底缘下挂/阅读态 fixed + 菜单 min160/max280 宽随内容 + custom-phase 360 展宽 + 卡宽 360 max-width calc(100vw-32px) + 行 template-item 族叠加 + 高亮 accent-softer 瞬态 + 卡头 micro 四 token + 暗示微行 text-faint + 正文 40vh 滚动 + 光标 2px 结构字面量⑥豁免静态 + 思考/停止/错误弱文本族 + 动作行 flex-wrap Bug #4 整块折行 + 摘录块 bg-alt 2 行 clamp）；全 var() 零 hex/rgb 零新 token 零新 @keyframes——tokens.test 13/13 绿自证 |
| 11 | src/renderer/lib/__tests__/shortcuts.test.ts | 受控⑱（编排者裁决 2026-12-24——批 3 全序第十八受控点） | 2014 | 6EC2FE1B09B0B2A9 | overlayOpen 计数钉受控同步 18→19（单行级两处）：L1128 it 标题「18 项」→「19 项」+ C96 注记追加（C73 17→18 历史记录面保留——「批次 5 T10 C73 mergeConfirm 受控更新 17→18 + 批 3 iter-3 C96 aiReplaceConfirm 受控同步 18→19」）；L1145 toBe(18)→toBe(19) + 注释同步（既有 18 项 + aiReplaceConfirm = 19——设计 D7⑥/C96 批 3 受控同步，iter-3 受控点第十八枚体例；clipDialog 归 iter-4）；L1142-1143 成员断言/L1147-1149 负向钉零触；aiReplaceConfirm 成员断言不追加（「可选增强不采纳」——新造断言内容属 QA 编写面）；零弱化自验（b3i3-verify45.js）：行数 2014 零增量/it( 131/expect( 460 计数不变/旧片段零残留 ×4/新片段在位 ×6/反作弊五禁零新增；修前基证 sha256=53BB5AE9B82C4BAE |

## 2. 测试与 typecheck 实测计数（当轮实跑——全量 JSON：C:\Users\87110\AppData\Local\Temp\expert-team20-gate\vitest-b3i3.json；基线 JSON：vitest-b3i3-baseline.json；typecheck 基线：tsc 4 → 终态 3）

- 全量 vitest（裁决⑱收敛后终态——同路径 JSON 覆写当轮实跑）：**116 文件 / 收集 2096 / 通过 2093 / 失败 3**；失败谱系 = batch3-contract-guards clip 侧 3 唯余（it2 clip 线名/it3 总数 89/it7 clip 接线——iter-4 面一位未动）；收集失败 2 套件 20 例（clip-snapshot 10/capture-inbox 10——ai-selection 入集 +12 实证 2084→2096）。修前历史值 2096/2092/4（Δ=1 钉红——登记 §3-①/§11.2）。
- #5 定向（建件后首跑）：**12/12 全绿一次通过**（红相位掩盖族零显形：零测试自身矛盾/零不可满足断言/零下游被掩盖断言；桌面推演 12/12 命中互证 §3-⑳）。
- guards 定向：**6 passed + 3 failed（9 例）**——AI 侧 it1/it4/it5/it6 绿保持 + it8/it9 绿守护保持；clip 侧 it2/it3/it7 红保持（iter-4 面正确形态，与任务书目标态完全一致）。
- shortcuts 定向：修前 **130/131**（overlayOpen 计数钉红——碰撞 §11.1；层序行为钉/负向钉/label toContain 族/键位绑定 130 例全绿——Esc 序表插位零键位触碰自证）；裁决⑱修后 **131/131 全绿**（收敛步 1——停线条款核验：修后同文件零新失败零下游被掩盖断言解封面，红相位掩盖族未出现）。
- 受保护绿面逐套件实测（JSON /0 failed）：mcp-tools 56/ipc-contract 59/batch1-contract-guards 10/template-slash 14/tokens 13/icon-governance 20/bulk-pdf-plan 7（动作计数 40 不变——palette 零动作）/settings-search 11/settings-dialog 10/mcp-batch3-tools 21/mcp-custom-attrs 4/ai-sse 12/ai-answer 12/ai-view-state 8/shortcuts 131（裁决⑱收敛后）等——全族零弱化（修前 shortcuts 1 钉红 = 碰撞非弱化历史值 §11）。
- typecheck（npm run typecheck = tsc --noEmit -p tsconfig.json）：**3 错误 = TS2307×3 与任务书预期同分布**（clip-snapshot.test 2/capture-inbox.test 1——iter-4..5 建件自然清除面 D-6/D-2 口径；基线 4 枚中 ai-selection.test 1 枚经本迭代建件清除；施工面 10 文件零错误零 TS6133 零 TS7006——D-6 纪律达成；未以删 import/删测试/加 any/tsconfig 弱化消除噪声——反作弊门守纪）。

## 3. 偏差登记（诚实披露全量——12 例零停线达成；一枚钉碰撞 §11 裁决⑱收敛；其余为授权内收敛/施工轮裁定登记）

| # | 偏差/裁定 | 登记 |
|---|---|---|
| ① | shortcuts overlayOpen 计数钉碰撞（18→19） | 任务书 §五条件面预登记「overlayOpen/四处同步若触测试钉→模板停线登记」面触发：源面按 DESIGN §11 设计合规执行（App.tsx isAiReplaceConfirmOpen() 消费——C-19 信号源裁定承接）→ L1145 钉红（expected 19 to be 18）→ **测试文件零触** + §11.1 行级证据 + 最小修正建议案 + 裁决申请；待批期红态如实保留（2096/2092/4 Δ=1 精确归因——iter-2 §11.3 同口径）。**已裁决收敛（编排者 2026-12-24 批准——受控点第十八枚；修后 131/131 全绿、终态 2096/2093/3 命中；执行与自验全登记 §11.1/§11.4）** |
| ② | ai-client.ts run() 模式分支重排（iter-2 面文件修改） | C96 预登记门开放 = 任务书 §三施工面 #3「复用 ai:ask mode='selection'」实现前提（门注自证「C96 选区处理 = iter-3 面」预登记）；run() 步骤 1-4 收编 else 分支重缩进——chat 路径步骤序/载荷/语义零变更（requestBody 构建位与密钥取用序对调无语义影响——纯同步无副作用）；selection 路径复用 fetch/SSE/错误映射共用段（DESIGN §3.3「流式/取消/错误三分类全复用 C95 面零新机制」兑现）；红线「iter-2 面零触回退」口径 = C95 行为零回归（非文件零编辑）——本迭代面零 C95 测试触碰（ai-sse/ai-answer/ai-view-state 12+12+8 全绿自证） |
| ③ | question 空串占位 | 选区路径 aiAsk 载荷 question=''（类型必填字段；main 校验闸模式分支跳过 question 校验——选区文本即内容面；AiAskPayload 类型零结构改动消费 iter-2 预登记键族） |
| ④ | translate 目标语言 = 中文 | DESIGN §3.3「summarize/expand/translate 中文指令词族——设计师/QA 可微调面登记」施工轮裁定（中文语境应用主用例：外文→中文；中文选区点翻译 = 模型行为面诚实承载）；指令词族四条文案登记可微调面（语义锁定「直接输出结果不附加解释」system 纪律承载） |
| ⑤ | 选区长度零 cap | system-design §3.5「选区长度零 cap——检索上下文 = 选区全文」裁定面；提示词拼装零截断（截断策略归架构师——首版零截断诚实登记；AI_MAX_QUESTION_CHARS 上限仅 chat 面） |
| ⑥ | 新选区触发边界口径 | 处理中在途守卫 no-op（单飞纪律——C95 生成中发送 no-op 同族；避免孤儿流）；结果态新选区触发 = 重置回菜单态（新意图取代旧预览——仅预览语义零写面不变；「卡随显式」vs「新触发取代」边界口径登记：塌缩自关仅菜单族，结果卡存续至显式关闭/新触发） |
| ⑦ | 处理中关闭 = aiCancel 在途流 | 资源诚实登记裁定（DESIGN 未明载关即弃语义延伸——关菜单弃结果；在途流取消防端点继续生成浪费；取消失败静默终态事件流面仍达 + requestId 置 null 路由守卫双保险） |
| ⑧ | 编辑区替换手术 = 活体选区 + 漂移守卫 | DESIGN §3.5「textarea selectionStart/End 快照手术」口径裁定：确认时刻活体读取（textarea 失焦保留 selectionStart/End——按钮点击不清零）+ 快照等值漂移守卫（活体选区文本 ≠ 触发快照 → 失败路径诚实披露「原文已变化，未找到选中内容」族）——严于纯快照偏移（处理期用户改动选区/正文场景零错构替换）；applySelectionResult slice 合成纯函数消费（shared/ai-selection 契约面——落地规则单一来源） |
| ⑨ | 阅读区替换定位 = 渲染文本面 vs 源 body | DESIGN §3.4「选区文本首次出现精确匹配定位」+ §3.5「阅读区 = 渲染面可见文本（WYSIWYG）」口径承载：sel.toString() 渲染文本 indexOf 源 body——跨 Markdown 格式选区（wiki-link/标记语法渲染差）定位失败降级披露不丢诚实（诚实纪律面非缺陷——S4 走查登记边界场景） |
| ⑩ | {N} 个字 = 码点口径 | Array.from(selectionText).length（「个字」计数 = Unicode 码点——astral 字符单计；确认框文案面） |
| ⑪ | 复制成功文案「已复制结果」 | DESIGN §3.7 定稿表未载该槽位文案（施工轮文案——iter-2 §3-⑱ 同族诚实登记防口径漂移）；失败文案 = copyBody 先例逐字「复制失败：浏览器剪贴板不可用」 |
| ⑫ | 卡头动作名「自定义指令」 | 菜单行「自定义指令…」（定稿表含省略号）卡头取干净名「自定义指令」（ACTION_CARD_NAMES 映射——「AI 结果 · 自定义指令」可读性；微裁定登记） |
| ⑬ | 摘录块微标签「原文」/「结果」 | DESIGN §3.4 结构未载标签（施工轮文案——「所见即所换」双块对照可辨性承载；micro 组头四 token 族零新样式） |
| ⑭ | 空源标题防御 | 插入为新笔记：源标题 trim 空（实践近不可达——标题非空校验链）→ 新笔记标题回落「AI {结果名}」+ 来源行「> 来源：原笔记（标题缺失）」诚实披露（零造名——不虚构标题词族） |
| ⑮ | 信号源函数扩展面 | enterCustomInstruction/setSelectionInstruction 两函数施工轮增项（自定义输入形态变换 + 草稿写入——DESIGN §3.1 交互定稿承载；ai-selection.test 契约面零涉入自证——12 例仅 import shared 纯函数面） |
| ⑯ | 阅读态菜单焦点口径 | 容器 tabIndex 0 + 菜单相位 focus effect（键盘 roving 可达承载）；关闭焦点回还 = body 回落（DESIGN §3.9「无单一触发元素——焦点回还阅读区/编辑区容器，登记」口径——阅读区 article 非聚焦容器零强制）；编辑态 = textarea refocus（onRefocusEditor 回调——SlashMenu 焦点纪律延续） |
| ⑰ | 阅读区选区观察 = document selectionchange 组件生命周期 | DESIGN §3.1「组件级 selectionchange/mouseup 观察」口径：document 级事件组件挂载期订阅/卸载退订（非 window 级 Esc 监听——共享约定零涉入）+ article mouseup 双入口冗余安全；锚节点 article 内守卫（侧栏/搜索框选区零误触） |
| ⑱ | 斜杠菜单族优先边缘裁定 | 同开边缘（选区触发时 slashMenu 已开/斜杠菜单开态选区键盘）：evaluateEditorSelection/handleSelectionMenuKeyDown slashMenu.open 守卫让位——菜单重叠零共存（登记边缘裁定；正常路径零触碰） |
| ⑲ | MarkdownEditor 重渲染面 | selHighlight 本地态（方向键级重渲染——SelectionAi 订阅内部化零父级 delta 重渲染；textarea value 受控 body 零变更 React  DOM 更新跳过）；渲染成本口径登记 |
| ⑳ | 桌面推演记录（零显形型） | b3i3-desk-sim.js（os tmpdir 不入仓）镜像实现跑 12 例夹具：**建件前 12/12 PASS**（零捕获——镜像逻辑与夹具全相容：范围五输入拒绝/astral code unit 判别/slice 算术/确认闸两态/三态分派零写入/默认常量）；建件后定向首跑全绿互证——红相位掩盖族零显形（b2-iter-4 §9-1 纪律兑现；iter-1 85 项/iter-2 32 项同族先例第三实例） |
| ㉑ | 足迹自检 mtime 窗口登记 | 会话窗口（≥04:53）src 全量扫描恰 10 文件与 §1 清单一一对应（04:59-05:05 簇）；4.1-4.8h 簇（mcp/ai/ipc/preload/kb/icon/settings/commands/bulk 等）= iter-1/iter-2 既有面；测试文件簇（3.3-4.8h）= QA 落仓/受控更新窗口——**ai-selection.test/shortcuts.test/guards 零触碰之 mtime 佐证**（本会话零 Edit/Write 记录）；b3-iter-2 §3-⑪ 同口径登记 |

## 4. 遗留预期红清单（批 3 后续迭代责任——保留不动零弱化）

- batch3-contract-guards 3 红（it2 clip 双频道线名 clip:fetch/clip:save/it3 频道总数 89——当前 87，ai 三已入集 clip 二待建/it7 clip 接线面 KbApi clipFetch/clipSave + preload——iter-4 C109 建频道转绿；it3 的 89 终态三数在册：实测基线 84 + AI 三 + clip 二）。
- ~~shortcuts overlayOpen 计数钉 1 红~~ **已收敛归零**（裁决⑱批准受控同步 18→19——修后 131/131 全绿 §11.4；批 3 全序第十八受控点在册）。
- 收集失败 2 套件 20 例（clip-snapshot 10 → iter-4 C109；capture-inbox 10 → iter-5 收件箱面）。
- typecheck 3 TS2307（clip-snapshot 2/capture-inbox 1——iter-4..5 建件自然清除；D-6/D-2 口径）。
- C96 视觉面 rig 走查（菜单/卡/确认框三形态明暗双底 × 阅读区/编辑区双锚定 × 960 阅读区 420 卡宽 clamp × 替换确认双摘录块 × 自定义输入变换态 × 翻转 clamp 边界——test-plan §7 缺口披露面；Phase 4 rig 三步骤 + 真实端点回环——零真实网络测试红线面；C96 真实端点验证 = 选区四动作实连/密钥无效真实 401/超时真实信号——分类映射以夹具承载实连归 rig）。

## 5. P0 自检结果（实跑——六模式 × 10 文件，scan-b3i3.js 当轮落 os tmpdir 不入仓；口径 = b3-iter-1 §5 / b3-iter-2 §5 / b2-iter-2 §5 先例：raw 含注释面不剥离加严 + 扩展区 7 码位甄别 + global.css 增量尾段切片（C96 分区标记起））

| 模式 | 结果 |
|---|---|
| ① emoji 主正则（1F000-1FAFF/2600-27BF/2B00-2BFF/FE00-0FE 区间 /gu）+ 扩展区 7 码位（U+2023/2191/2193/23E9/23EA/25B8/25BE） | 10 文件**零命中**（关闭 x 走 Icon 组件注册名字面——icon-paths-core 'x' 既有名复用；零 emoji 图标字面；astral 夹具 U+30EDD 仅测试文件面零施工触碰） |
| ② 紫粉渐变六 hex + 扩展集（c084fc/e879f9/fb7185/f0abfc/9333ea/db2777 + from-purple/to-pink/via-*） | 10 文件**零命中**（global.css 增量尾段全 var() 零色值；tokens.test 13/13 绿自证；禁紫青/sparkle——uiux §3.4 特别条款 + DESIGN 承用零触） |
| ③ bounce 缓动（cubic-bezier 0.68 控制点 + bounce/elastic 关键字） | 10 文件**零命中**（增量面零 animation/零 transition/零新 @keyframes 声明——入场复用 kb-rise-sm-in 既有档；光标 = 静态零动效；DEBOUNCE 子串误报族零新增——足迹文件无该词族） |
| ④ 硬编码颜色走 token | TS/TSX 9 文件零色值字面量零 rgba（HEXCAND 甄别零命中）；global.css 增量尾段零 hex/rgb（全 var() 零新 token——COLOR_TOKENS 名单零改动；光标 width 2px/卡宽 360/菜单 min160 max280/40vh/视口边距 32 = 结构字面量⑥豁免口径——C-20 登记 DESIGN §3.11 明载卡宽 ≤360 + §12 结构值清单同族） |
| ⑤ Lorem / Welcome to Our App / Sign up today | 10 文件**零命中**（UI 文案全按 DESIGN §3.7 定稿表字句：菜单四行/自定义 placeholder/卡头/暗示微行「预览 · 未改动原文」逐字/思考态/停止已停止/落地三枚+title/插入成功/空结果/确认框标题说明双变体/替换成功/定位失败——verbatim 面；实现面文案四处诚实登记 §3-④⑪⑫⑬） |
| ⑥ 块注释 glob 字面量（**/ 形态） | 10 文件**零命中** |

码位甄别登记：新增注释/文案面 U+2014（—）/U+00B7（·）/U+00A7（§）/U+2192（→）/U+2460-2465（①-⑳）/U+2026（…）/U+2265（≥）/U+2260（≠）——均 P01 主区/扩展区 7 码位外文案标点码位（iter-1 §5/iter-2 §5 甄别族同口径非命中面）；新增注释零字形字面量（U+ 记法惯例）。TOTAL HITS: 0。

## 6. 禁触合规声明

- **ai-selection.test.ts：零改动**（12 例断言原文零改动——转绿全赖实现面；反作弊五禁全守：零删 import/零删测试/零弱化断言/零加 any/零 skip/零 it.only/零 tsconfig 改动——mtime 3.48h QA 落仓窗口佐证 §3-㉑）。
- **shortcuts.test.ts：零编辑**（overlayOpen 计数钉红保持 = 待批期正确形态——模板零触纪律；行级证据 + 建议案 + 裁决申请 §11.1；禁单方面弱化/静默绕过）。
- **batch3-contract-guards.test.ts：零编辑**（guards 文件零触红线——clip 侧 it2/it3/it7 红保持 iter-4 面；AI 侧 it1/it4/it5/it6 + 绿守护 it8/it9 保持绿全赖接线落地）。
- **受控测试文件：本迭代零受控更新**（预授权清单逐条自检：palette bulk-pdf-plan 40 不变零触 7/7 绿/shortcuts 键位零触（130/131——1 红为计数钉非键位面）/图标名单 30 不变零触 20/20 绿；钉碰撞待批 = §11 裁决申请面非预授权清单面）。
- **iter-1/iter-2 施工面零触回退**：iter-2 面（AiPanel 五态/ai-view-state/ai-sse/ai-answer/ai-key/ai-key-store）零 Edit（mtime 4.3-4.7h 簇甄别 §3-㉑）；ai-client = C96 预登记门开放 + run() 模式分支重排登记 §3-②（C95 chat 路径语义零变更——AI 三文件 32 例全绿自证）；iter-1 mcp 七模块/mcp-command/C94 设置行零触（mtime 4.1h 簇）。
- **iter-4..5 面零触**：clip-snapshot/capture-inbox 两模块零建件零误绿；C109 clip 面/收件箱面零施工；guards clip 侧三例红保持。
- **store.ts：零触碰**（C-19 模块级信号源——lib/selection-ai 浮层状态机 + 替换确认独立信号实例；closeTopLayer 经信号源 tryClose 承载；ViewerPanel 类型/AppState 联合类型零扩展）。
- **shared/ipc.ts：零触碰**（零新频道 87 不变——AiAskPayload selectionText/actionType/instruction 键族 = iter-2 契约预登记面零结构改动消费；PUSH_CHANNELS 硬编码集合零触——ipc-contract 59/59 绿自证）。
- **shared/constants.ts / shared/types.ts / preload / commands.ts / SettingsDialog / settings-search / icon-paths 族：零触碰**（C96 零设置行/零图标新增/零命令面板动作——架构师裁定选区触发键盘可达）。
- **真实库 E:\tool\zsk\data：零触碰**（不启动应用；测试只用夹具）。
- **package.json / CHANGELOG.md / dist-mcp / electron-builder.yml：零触碰**（不打包不升版——version 0.18.0 保持；9 runtime 依赖零新增）。
- **git：零操作**（全程零 git 命令——快照 = 回滚锚点）。
- **deliverables 文档：只读**（本目录快照 10 文件 + 本笔记为唯一新增产物；DESIGN §11 摘录④编排者侧同步义务登记不代写）。
- **零真实网络测试**：ai-client 选区路径 = 既有 fetch 面共用段零新增网络面；测试零 fetch 实连（selection 编排面归 rig/e2e——ai-client 无单测先例口径延续）。

## 7. 提交信息草稿（Phase 4 汇总用——本迭代零 git 操作）

```
feat(shared,main,renderer): 批3-iter3 C96 AI 选区处理——双触发面选区菜单 + 落地三态 + 默认不改原文（零新频道复用 ai:ask mode='selection'）

- shared：ai-selection.ts（extractSelectionText UTF-16 code unit 口径五输入拒绝 + resolveLandingPlan 确认闸 + applySelectionResult 三态分派零写入反作弊面 + SELECTION_LANDING_DEFAULT='preview' 缺省常量）
- main：ai-client.ts C96 预登记门开放（ask() 校验闸模式分支 selectionText/actionType/custom 指令三面 + run() 模式分支重排 chat 语义零变更 + buildSelectionMessages 动作指令模板中文词族/custom 原文 + fetch/SSE/错误映射共用段复用零新机制 + 选区长度零 cap）
- renderer：lib/selection-ai.ts（C-19 模块级信号源三段——浮层状态机四相位 + 选区快照/发送编排 + routeSelectionAiEvent 多路复用路由/替换确认独立信号实例任务锁 + 编辑区手术处理器桥；store 零触达）+ SelectionAi.tsx（双作用域浮层——菜单四行 template-item 族 + 自定义输入变换 + 结果卡同锚零跳变 + 「预览 · 未改动原文」暗示微行 + 落地三枚 btn-sm 中性替换末位 title 需确认 + 关闭 x + 插入为新笔记 note:create 标题公式/来源 wiki-link 零新 front-matter 键 + 复制 copyBody 词族 + 错误/空/已停止全文本通道重试闸）+ AiReplaceConfirmDialog.tsx（renameConfirm 同形 modal——影响说明双变体 + 双摘录块 2 行 clamp + btn-primary 右置 + 任务锁 + 阅读区 fresh 读取 indexOf 定位乐观锁/编辑区草稿手术漂移守卫 + 定位失败诚实降级）+ MarkdownEditor.tsx（编辑态 mouseup/select 触发 + IME 守护 + 斜杠族优先让位 + 键盘 roving 受控高亮 + 替换手术注册）+ ViewerEditor.tsx（阅读区 selectionchange/mouseup 观察 + article 内守卫 + 矩形锚定 clamp 翻转 + 切笔记代际作废）+ App.tsx（overlayOpen +isAiReplaceConfirmOpen 18→19 + onAiStream 双路由 + 确认框挂载）+ shortcut-table.ts（Esc 序表四处同步①②——aiReplaceConfirm mergeConfirm 后/selectionAi slashMenu 后组末 + label 追加）+ global.css .selection-ai 族（面板配方/z-45/入场既有档全 var() 零新 token 零新动画）
- 受控更新：裁决⑱一处（shortcuts.test overlayOpen 计数钉 18→19 单行级两处——批 3 全序第十八受控点；palette 40 不变/图标零新增 x 复用/shortcuts 键位零触保持）
- 台账：2096 收集/2093 过/3 败（RED = guards clip 侧 it2/it3/it7 iter-4 面唯余）；typecheck 3（TS2307×3 iter-4..5 面）；收集失败 2 套件 20 例；P0 六模式足迹 10 文件零真命中；桌面推演 12/12 建件前后互证
```

## 8. 受控更新登记（任务书 §五授权面自检——本迭代受控点一枚 = 裁决⑱ shortcuts.test 计数钉同步（批 3 全序第十八受控点，编排者 2026-12-24 批准）；预授权清单三面零触自检通过）

### 8.1 palette 面：零动作（自检通过）

C96 零命令面板动作（架构师裁定——system-design §3.6「零选区菜单命令面板动作（选区触发 only——palette 预算零占用 §6.5）」+ DESIGN §6.2「选区触发即语境入口——键盘可达性自足」）：commands.ts 零触；bulk-pdf-plan 动作计数 40 不变（7/7 绿自证——C95 ai.ask 后批 3 累计 41 口径为 DESIGN §6.1 全批两动作面，本迭代零增量）。

### 8.2 shortcuts 面：键位零触（自检通过；计数钉碰撞另册 §11）

Esc 序表插位 = 注释面（头注历史行 + 序表注释）+ closeTopLayer 实现插位（信号源 tryClose 承载）——零新键位注册（Esc 走既有 overlay.close 注册表动作；键位绑定面零触碰——shortcuts.test 键位/注册表/解析族全数零回归——Esc 序表插位零键位触碰自证）。overlay.close label 追加「选区 AI 菜单 / 替换选区确认」= toContain 钉族零碰撞（L1130 toContain('重命名确认') 保持真——131/131 实测）。**原唯一红 = overlayOpen 计数钉 L1145（18→19）——非键位面，模板停线登记 §11.1 → 裁决⑱批准受控同步收敛（修后 131/131 全绿——批 3 全序第十八受控点）**。

### 8.3 图标面：零新增（自检通过）

结果卡关闭 x = 既有名复用（icon-paths-core.ts L117 'x'——HitPreviewPanel 关闭先例同族；DESIGN §7.2 既有名复用清单在册）；菜单行/落地按钮/停止/重试全纯文本（密度纪律 §3.12「零新增图标名」）；icon-governance 名单 30 不变（20/20 绿自证）。

### 8.4 条件面：overlayOpen/四处同步触钉 → 模板停线登记（§11.1）

四处同步义务执行核验：①shortcut-table.ts 头注释序表追加行 = 注释面（C96 历史行 + 序表注释双块）✓ ②closeTopLayer 实现插位（aiReplaceConfirm mergeConfirm 后/selectionAi slashMenu 后——信号源 tryClose 双块）✓ ③Esc 序表（closeTopLayer 文档注序表更新）✓ ④overlayOpen 名单（App.tsx isAiReplaceConfirmOpen() 消费——C-19 信号源裁定承接；selectionAi 不入 overlayOpen slashMenu 同办非模态）✓——④触 shortcuts.test L1145 计数钉 → 模板停线登记（零触 + 行级证据 + 建议案 + 裁决申请 §11.1）→ **裁决⑱批准受控同步收敛（修后 131/131 全绿——§11.4）**。DESIGN §11 摘录④ = 编排者侧同步义务（deliverables 只读纪律——本笔记登记不代写）。

## 9. 教训沉淀

1. **钉碰撞模板第三实例——overlayOpen 计数钉面首覆盖（「表达式析取计数」机制族）+ 裁决闭环**：iter-1 §11（工具数钉/行数钉首枚）+ iter-2 §11（分区名清单/divider 计数第二实例）延伸——本迭代碰撞面 = 源码级 `'||'` 计数钉（App.tsx overlayOpen 块 block.match(/\|\|/g).length + 1 = 名单项数）：新计数机制首覆盖（非清单枚举非行数——析取计数对「新增成员」天然敏感）。处置链全兑现闭环：全仓同值钉 grep 预检（L1128-1150 全钉面施工前亲读在册——iter-1 教训 1 纪律）→ 源面设计合规执行 → 碰撞零触登记（行级证据 + 建议案分列）→ 待批期红态如实保留（2096/2092/4 Δ=1 精确归因）→ **编排者 2026-12-24 批准（受控点第十八枚——行级亲验五锚 + 五点裁定依据在册）→ 单行级机械同步执行 → 收敛序列六步完毕（§11.4——131/131 + 2096/2093/3 命中）**。前瞻登记：iter-4 clipDialog 入 overlayOpen 将再触同钉（19→20——DESIGN §11 双枚口径；L1145 新注释已载「clipDialog 归 iter-4」）。
2. **任务书内部张力双轨对账法**：§三施工面（overlayOpen 18→19 强制项）vs §六红线（shortcuts 131 受保护绿面）vs §五条件面（触钉 → 模板停线登记）——三处口径对账解 = 条件面优先于目标态数字预期：施工按设计执行（模态纪律铁律），钉红待批期如实保留（本案裁决⑱收敛闭环——教训 1），Δ 归因自证（目标态数字 = 零碰撞理想态；模板 = 碰撞现实处置——双轨登记防「为凑数字弱化设计」与「为设计无视红线」两偏）。后续批互斥组/模态扩容可援引本对账口径。
3. **C96 双作用域信号源架构**：单模块三段（浮层状态机 + 发送编排/路由 + 替换确认独立信号实例）——App 订阅面分离设计（replace 独立实例 → overlayOpen 消费 plain 读取 + 挂载条件订阅与流式 delta 解耦零无关重渲染）；closeTopLayer phase-aware 关闭经组件注册通道承载（「浮层组件零 window 级 Esc 监听」共享约定 + system-design §3.4「输入态 Esc 放行」注册表单一入口语义——回菜单/关卡/关菜单三语义集中 SelectionAi 关闭处理器）；双触发面接线宿主化（触发判定归宿主组件——SelectionAi 零触发判定纯渲染面）。
4. **桌面推演 12/12 首跑命中 + 建件后首跑全绿双向互证（第三实例）**：镜像实现（b3i3-desk-sim.js）与测试夹具全相容零捕获（零显形型）——iter-1 85 项/iter-2 32 项先例族；「建件前推演 + 建件后互证」双保险纪律在 C96 面兑现（测试契约权威面 D-1 先导核验价值再证——shared 纯函数面推演成本近零收益全额）。

## 10. Cognee 记录

- **recall（动工前检索）**：dataset=project-LocalKnowledgeBase，query「C96 AI 选区 落地三态 批3 选区菜单」，top_k=5 → **命中 5 条**（批 3 测试先写基线/批 3 设计定稿/iter-2 施工登记/PRD 三文档门禁/批 2 iter-4 台账先例——直接消费指导施工面与钉面排查；动工前检索纪律兑现）。
- **remember（任务后沉淀）**：dataset=project-LocalKnowledgeBase → **data_id=da46cb8a-33e9-4537-87d3-d68fff780ba0**（pipeline_run d700e54e-5044-417a-b71b-6e6e5bf4cc0a PipelineRunCompleted；cognify c0f5162c-c872-4b18-9f2e-9713e9627c35 PipelineRunCompleted——建索引完成）。内容按模板六要素：日期/任务类型/涉及项目/关键结论（施工面 10 文件全景 + 台账终态 2096/2092/4 Δ=1 归因 + 受控零枚 + 钉碰撞待批）/踩坑三枚（现象→根因→方案：overlayOpen 计数钉碰撞处置/ai-client 模式分支重排零回归口径/阅读区渲染文本 vs 源 body 定位差诚实降级）/可复用经验四枚（钉碰撞模板第三实例计数机制族/任务书张力双轨对账法/双作用域信号源架构/桌面推演互证第三例）/相关命令。
- **补充沉淀（裁决⑱收敛登记）**：data_id=**4b371637-00f9-4974-9376-11a8a338b49a**（pipeline_run 9edc7ae0-7e8b-4fec-a4b1-faa042d5d183 PipelineRunCompleted；cognify e8eb95d6-c086-4816-9bdd-5021d9e37d8b PipelineRunCompleted）。内容：裁决⑱事件链（五锚批准→单行级两处同步→六步收敛）+ 修前/修后基证双 sha + 终态 2096/2093/3 + 模板第三实例闭环经验 + iter-4 同钉前瞻（19→20 clipDialog）。

## 11. 裁决登记——停线事项一枚（shortcuts overlayOpen 计数钉碰撞；零触 + 行级证据 + 最小修正建议案 + 授权申请 → **编排者批准受控点第十八枚执行收敛**）与零停线核验

### 11.1 停线事项：shortcuts.test.ts L1128/L1144-1145 overlayOpen 计数钉（18→19——批 3 全序受控点第十八枚，已裁决收敛）

- **行级证据**：L1128 it 标题「overlayOpen 布尔名单 18 项（源码级静态断言——批次 5 T10 C73 mergeConfirm 受控更新 17→18）+ label 含重命名确认文案」+ L1144 `const count = (block.match(/\|\|/g) ?? []).length + 1;`（block = App.tsx 源「overlayOpen:」起至「inInput:」前表达式块）+ L1145 `expect(count).toBe(18); // 既有 17 项 + mergeConfirm = 18（设计 D7⑥ 终态——本批唯一新增浮层）`——实测失败消息（vitest-b3i3.json 逐字）：「expected 19 to be 18 // Object.is equality」。
- **上游契约依据**：DESIGN §11 L713「aiReplaceConfirm（C96）｜入序表（确认框族相邻）+ 入 overlayOpen｜模态确认框（renameConfirm 同形）；Esc = 取消语义；任务锁（running 不关）」+ L716「overlayOpen 名单｜18 → **20**（+clipDialog +aiReplaceConfirm）｜批 3 新增模态两面；状态面机制两候选（C-19——信号源 vs store 字段，归架构师）」+ 任务书 §三施工面 #8「aiReplaceConfirm overlayOpen 18→19 + 四处同步义务（…C-19 模块级信号源裁定承接…）」——设计强制面（新模态 overlayOpen 登记 = 批模态族纪律铁律；renameConfirm 16→17/mergeConfirm 17→18 先例同构在册）。钉消息自证条款核验：L1145 注释「本批唯一新增浮层」之「本批」= 批次 5 T10 生命周期快照口径——批 3 DESIGN §11 明示 18→20 两面新增（expected 值过期属 spec/设计明示演进面，非测试缺陷非断言矛盾——b3-iter-1 §11.1 mcp-custom-attrs 14 钉「spec §5：批 3 才 14→17」自证条款同构定性）。
- **授权面核验**：任务书 §五预授权清单（palette/shortcuts 键位/图标）不含本文件计数钉；§五条件面「overlayOpen/四处同步若触测试钉→模板停线登记」预登记在案；§四钉碰撞模板（iter-1 §11 首枚/iter-2 §11 第二实例）+ §十一停线协议「钉碰撞→停线上报编排者（行级证据+最小修正建议案），禁单方面弱化/扩范围/静默绕过」→ 零触执行 + 本登记 + 裁决申请。
- **最小修正建议案**（授权后执行——单处单行级机械同步，b3-iter-1/2 同族体例）：L1145 `toBe(18)` → `toBe(19)`；L1128 it 标题「18 项」→「19 项」+ C96 注记追加（「批 3 C96 aiReplaceConfirm 受控更新 18→19——DESIGN §11 随批同步」口径）；L1145 行尾注释措辞同步（「既有 17 项 + mergeConfirm = 18」→「+ aiReplaceConfirm = 19（批 3 C96——DESIGN §11；clipDialog 归 iter-4）」）。零弱化自证口径：it( 计数零变化；expect( 计数零变化；断言仍精确计数；L1139-1143 块边界/成员 toContain 断言（'s.renameConfirm !== null'/'s.mergeConfirm !== null'——本迭代零触该两成员行）+ L1147-1149 负向钉零触（isAiReplaceConfirmOpen() 不命中负向钉字符串族）+ L1130 label toContain('重命名确认') 零触（本迭代 label 追加不涉该子串）。
- **可选一致性项（不采纳建议——新造断言内容属 QA 测试编写面，「可选增强不采纳」裁决口径 iter-2 §11.2 在册承用）**：无（本文件建议案即最小集——块边界注释措辞等一致性项超出最小受控修正授权）。
- **影响面**：批准执行后 shortcuts 131/131 全绿——与 guards clip 侧 3 合计终态 **2096/2093/3 命中任务书目标态**（Δ=1 收敛归零；RED = guards clip 侧 3 唯余 iter-4 面）。
- **待批期台账历史值**：2096 收集/2092 过/4 败（Δ=1 钉红逐枚精确归因可复跑核验——首跑 JSON vitest-b3i3.json 落盘；红态如实保留 + 裁决收敛双跑对照 = 编排者门禁最省力核验面——iter-2 §11.3 同口径延伸）。
- **裁决收敛（编排者 2026-12-24）**：建议案获批 = **受控点第十八枚（批 3 全序第十八受控点）**；行级亲验五锚完成（L1115-1156 亲读——钉定位 L1128 标题面/L1144-1145 断言面双行号口径准确 + JSON 失败谱系 guards 3+shortcuts 1=4 亲验 + typecheck 3 亲验 TS2307×3 分布吻合 + 足迹 10 文件 04:59-05:05 窗零 stray/shortcuts.test 零触待批正确形态 + 行数十件全符 + AI_SEL_TEST 154/12/35 零漂移）；裁定依据五点在册（①DESIGN §11 L713/L716 设计锁定面 ②任务书 §三.8 编排者强制面 ③钉标题自载受控先例——计数钉随批惯例在案 ④四处同步源面在位——App.tsx 416 行 = ③④承载 ⑤零弱化——计数随实增「精确计数守护语义不变」族口径；「可选增强不采纳」口径承用——aiReplaceConfirm 成员断言不追加）。
- **批准 diff 执行（修前基证 sha256=53BB5AE9B82C4BAE…，2014 行）**：L1128 it 标题「18 项」→「19 项」+ C96 注记追加（C73 17→18 历史记录面保留——「批次 5 T10 C73 mergeConfirm 受控更新 17→18 + 批 3 iter-3 C96 aiReplaceConfirm 受控同步 18→19」）；L1145 toBe(18)→toBe(19) + 注释同步（「既有 18 项 + aiReplaceConfirm = 19（设计 D7⑥/C96 批 3 受控同步——iter-3 受控点第十八枚体例；clipDialog 归 iter-4）」）；L1142-1143 成员断言/L1147-1149 负向钉零触。
- **零弱化自验（b3i3-verify45.js 当轮实测）**：行数 2014 零增量（同位单行替换 ×2）；it( 计数 131 零变化；expect( 计数 460 零变化；旧片段零残留（toBe(18)/布尔名单 18 项/本批唯一新增浮层/既有 17 项 + mergeConfirm = 18 全文子串检索 false ×4）；新片段逐字在位（toBe(19)/布尔名单 19 项/受控同步 18→19/受控点第十八枚/aiReplaceConfirm = 19/clipDialog 归 iter-4 true ×6）；C73 历史记录面保留 true；成员断言/负向钉/其余 130 例零触（全绿自证）；aiReplaceConfirm 成员断言未追加（可选增强不采纳）；删测试/加 any/skip/it.only/toMatchSnapshot 零新增；P0 复扫 CLEAN（§11.4-5）。
- **修后 sha256=6EC2FE1B09B0B2A9…**（快照镜像同源钉死，§11.4-4）。

### 11.2 台账影响与收敛路径（已收敛归零）

- 目标态 2096/2093/3 vs 待批期实测 2096/2092/4：Δ = 一钉红（单处单行级）——待批期红态如实保留（反作弊门第 1/2 类纪律正确执行——iter-1 §11.3/iter-2 §11.3 同纪律）；**裁决⑱执行后收敛归零：修后全量实测 2096/2093/3 命中（RED = guards clip 侧 3 唯余；§11.4-2）**。
- 收敛序列执行完毕（裁决文六步——iter-2 §11.5 同构；执行记录 §11.4）。
- 回滚锚点：本快照 11/11 文件（受控⑱ shortcuts.test.ts 镜像补入——修前基证 53BB5AE9B82C4BAE/修后 6EC2FE1B09B0B2A9 双登记 §11.1 + b3i3-filestats.json note 键）。

### 11.3 零停线核验（停线协议五类逐项——任务书 §十一）

- **设计矛盾**——零（施工面十项 verbatim 边界；DESIGN/任务书/system-design 三文档口径对账 §3 逐枚登记；D-1 测试契约权威面零冲突——ai-selection 12 例断言原文零改动转绿；ai-client 门开放 = iter-2 预登记面兑现非设计变更）。
- **台账冲突**——一枚钉碰撞按停线协议执行（§11.1：零触 + 行级证据 + 建议案 + 裁决申请；非静默绕过非单方面扩范围）；台账目标态与实测逐项对账 §0 全 ✓（Δ=1 归因在册）。
- **测试自身矛盾**——零（12/12 全绿实证；guards AI 侧 6 绿保持；红相位掩盖族未出现——桌面推演 12/12 建件前互证 + 建件后定向首跑全绿双保险）。
- **隔离边界疑问**——零（ADR-004 主进程代理面自证：选区路径 fetch 唯 main ai-client 共用段——渲染层永不见真实密钥（ai:ask 载荷零密钥面）；零新频道 87 维持；选区文本 = 用户自选内容用户显式触发动作面——architecture §5 数据边界清单零违反；EARS「默认不得改动原文」三态全显式动作承载零过程写入）。
- **范围不明**——零（iter-3 施工面十项 verbatim 边界；C109/收件箱面零触；rig/e2e 归 Phase 4 明确不涉）。
- 登记口径：本节为「12 例零停线 + 一枚钉碰撞停线登记 → 裁决⑱收敛」混合形态——核验动作与证据在案；受控点计数核定 = 编排者 2026-12-24 批准受控点第十八枚（批 3 全序第十八受控点——iter-2 五枚后全序计数延续；裁决文五依据在册 §11.1）。

### 11.4 修后收敛序列执行记录（裁决文六步——逐步实跑）

1. **定向复跑一文件 → 131/131 全绿**（Test Files 1 passed / Tests 131 passed (131)）。停线条款核验：修后同文件零新失败、零下游被掩盖断言解封面（红相位掩盖族未出现）。
2. **全量 JSON 覆写**（同路径 C:\Users\87110\AppData\Local\Temp\expert-team20-gate\vitest-b3i3.json）→ **116 文件 / 2096 收集 / 2093 过 / 3 败**（目标命中）；RED 区 = guards clip 侧 3 一位未动（JSON 逐例核验——it2 clip 线名/it3 总数 89/it7 clip 接线）；收集失败 2 套件 20 例（clip-snapshot 10/capture-inbox 10）；ai-selection 12/12 入集全绿；受保护绿面全绿（shortcuts 131/131 裁决后收敛——§2 逐套件名单）。
3. **typecheck 复跑 → 3 不变**（TS2307×3 同分布——clip-snapshot 2/capture-inbox 1；裁决文零类型面风险预测命中：①字面量替换②标题/注释措辞）。
4. **快照补入第 11 文件**：b3-iter-3/src/renderer/lib/__tests__/shortcuts.test.ts 镜像（2014 行 sha16=6EC2FE1B09B0B2A9——修后；修前基证 53BB5AE9B82C4BAE 登记 §11.1 + filestats note 键双登记）；源==快照自验 **11/11 MATCH**（node crypto 双读互证）。
5. **P0 复扫**（钉文件，六模式 raw 口径——node 直跑）：shortcuts.test.ts **TOTAL HITS 0 全 CLEAN**（码位甄别：既有面 U+2014/U+00B7/U+2192/U+2460-2465 等文案标点码位——甄别族同口径；新增注释面零字形字面量）。
6. **笔记更新**：§0 对账四行修后实测（vitest 总量/RED 区/受保护绿面/快照）+ 回滚锚点/停线预告收敛块 + §1 头部 11 文件 + 清单行 11（受控⑱）+ §2 计数（全量/shortcuts 定向双形态）+ §3-① 收敛标记 + §4 收敛划线 + §7 提交草稿受控/台账行 + §8 头部/§8.2/§8.4 收敛 + §9 教训 1 闭环（iter-4 同钉前瞻 19→20）+ §10 补充沉淀 data_id + 本登记节（§11.1 裁决收敛块 + §11.2/§11.3 更新 + §11.4/§11.5）。

### 11.5 修后台账终态（iter-3 完工判据全命中）

| 项 | 任务书/裁决目标 | 实测 | 对账 |
|---|---|---|---|
| vitest | 2096 收集/2093 过/3 败 | 116 文件/2096/2093/3 | ✓ |
| #5 ai-selection | 12 例全绿 | 12/12（定向首跑一次全过——桌面推演互证） | ✓ |
| RED 区 | guards clip 侧 3 唯余 | it2/it3/it7 一位未动 | ✓ |
| shortcuts | 131/131（裁决⑱） | 131/131（零弱化自验：2014 行/131 it/460 expect 不变；旧片段零残留 ×4） | ✓ |
| 收集失败 | 2 套件 20 例 | clip-snapshot 10/capture-inbox 10 | ✓ |
| typecheck | 3 不变 | 3（TS2307×3 同分布） | ✓ |
| 受控点 | 第十八枚单处单行级、其余零触 | 行数零增量（2014）；it/expect 计数不变；成员断言/负向钉/其余 130 例零触 | ✓ |
| 快照 | 11 文件 + 笔记 | 11/11 MATCH + §0-§12 完整 | ✓ |

## 12. 桌面推演记录（双形态登记——任务书 §四纪律）

- **建件前形态**：b3i3-desk-sim.js（os tmpdir 不入仓；node 直跑）镜像实现方案（extractSelectionText 五输入拒绝/resolveLandingPlan 确认闸/applySelectionResult 三态分派/SELECTION_LANDING_DEFAULT）跑 ai-selection.test 12 例夹具全量断言镜像：**12/12 PASS / FAIL 0**（零捕获——镜像逻辑与夹具全相容；astral U+30EDD 判别夹具 length=5/{0,2}/{1,2} 孤立码元/slice 算术/disjoint 夹具组/边界全选零偏移逐条核验）。
- **建件后形态**：定向首跑 src/shared/__tests__/ai-selection.test.ts → **12 passed (12) 一次全过**（Test Files 1 passed）——与桌面推演互证闭环（红相位掩盖族零显形；批 3 已两枚潜伏缺陷先例零重演——本迭代测试自身矛盾/不可满足断言零）。
- 先例族：iter-1 85 项/iter-2 32 例/iter-4 68 项同口径——「建件前推演 + 建件后互证」双保险纪律第三特性位兑现。