# LocalKnowledgeBase expert-team-20 批 4（v0.20.0 装机版）细化设计 — system-design

- 角色：MVP 开发专家团 · 首席架构师（高见远）
- 日期：2026-12-24
- 批次：批 4 — 工作区与收官（施工序 ①C100 大库性能 ②C99 多标签分屏 ③C101 周度回顾 ④C105 闪卡与间隔重复 ⑤C106 笔记加密；spec.md L50-58 批 4 表 + prd.md L235 批次表锁定序）
- 基线：v0.19.0 批 3 已正式收官（DECISION-LOG L48：全绿点 2116 收集/2116 过/0 败 + tc0 + 双包哈希 + rig P0=0）→ 本批交付 v0.20.0（**唯一装机授权面**，prd L235）
- 产物定位：批 4 实现级设计唯一交接依据（数据/契约/编排面）。UI 呈现细则归设计师面（本文仅在契约必需处锁定——标记语法/文件形态/载荷形状/序表插位）；与 Spec 冲突以 Spec 与本文档裁决。本文 = 批 4 施工任务书结构参数唯一权威源（D2 分歧教训承接：设计文档与施工任务书同源纪律——设计师线与施工任务书以本文为准对齐，分歧必须在 Phase 2 内消解不留施工轮）。
- 依据文档（实读核验）：docs/spec.md（281 行；L50-58 批 4 表/L92 数据兼容红线/L101 prefs:setViewState 批 1-4 面/L105-106 srs 与 note:encrypt 频道/L108 复用既有频道面/L117 list_due_cards/L120 工具数 14→17→18/L122 shared/srs.ts 与 NoteService 加密钩子/L128 SRS 存储行/L136 加密密文行/L139 索引红线/L159-162 批 4 视图行/L164 通用纪律/L171 SRS 三态色/L202-206 五特性 EARS 原文/L211 性能红线/L217 兼容性）/ docs/prd.md（L147-159 批 4 候选行/L204-208 学习点/L235 批次表/L238 依赖链/L240 工作量缓解）/ docs/uiux.md（L359-363 闪卡落位/L372-394 会话态边界与动作规范/L407-419 键盘与动效纪律）/ docs/decisions/OPEN-DECISIONS.md（L12 OQ5/L13 OQ6/L14 OQ7 批 4 复核义务——只读零触）/ docs/decisions/DECISION-LOG.md（L41-48 批 3 全序教训与收官台账——只读零触）/ batch3/system-design.md（625 行节式先例 §0-§14 + §6 议题体例 + §7 登记体例 + §8 OQ 复核体例 + §13 ADR 草案体例）/ batch3/test-report.md（§7.5 批 2 遗留三项/§7.6 批 3+ 议题六项/§8.1 rig 第二波/§8.2 批 4 议题面五行）/ batch2/system-design.md（§6.5 palette 预警链 L470-481）
- 源码面实读锚点（本轮 node 脚本实跑 + vitest/tsc 当轮亲跑，零改动）：src/shared/（ipc.ts 1019 行 IPC 对象 89 频道字面量当轮计数/types.ts 980 行 Note L43-51/FrontMatter L16-40/ListViewMode L178/PrefsState viewState L225-235/AppConfig 12 段/HistoryStats L745-754/constants.ts 248 行 INDEX_FILE_VERSION L46=1/PREFS_VERSION L163=3/追加段体例 L230-248）、src/renderer/（components/ItemList.tsx 680 行全渲染 .map 面 L673/676/538 + renderNoteRow L342-378 + 滚动容器 section L514/623、components/ViewerEditor.tsx 1106 行头注管线族、components/CalendarView.tsx ViewModeSwitch L70-77 三段控件、App.tsx app-body L403-408 三栏 + overlayOpen 名单 20 项、lib/commands.ts 41 动作当轮计数、lib/shortcut-table.ts 432 行终态序表 L83-100、lib/selection-ai.ts 462 行 P1-1 现场 L195-198、state/store.ts viewMode 切片 L1452-1461、styles/global.css .list-item L916-993 密度三档）、src/core/（note-service.ts 328 行 create L89/read L108/readWithMtime L114-118/update L127-130 乐观锁、prefs-service.ts 524 行加载判定链 L164-175 + 迁移分支 L200-212 + 字段级 normalize 族 L48-102、siyuan/siyuan-sync-planner.ts 593 行 noteFingerprint L132-143 七字段/PlanNotebook.encrypted L49/closed S4 先例 L46-47、siyuan/siyuan-sync-engine.ts 2186 行 listAll 供给 L820-831、search/search-service.ts 150 行验收线 L141-149、search/index.ts buildAll L58/persist L247/INDEX_FILE_VERSION 校验 L91、history-service.ts 360 行 stats L270-272、summary-service.ts 先例族）、src/main/（index.ts 562 行 minWidth 960 L287、ai-key-store.ts 124 行 safeStorage 四纪律先例、siyuan-sync-manager.ts 373 行 SyncServices L32-36、ipc-handlers.ts 1270 行 prefs:setViewState L939-944）、src/mcp/（tools-read.ts 501 行 12 工具当轮计数、tools-write.ts 5 工具、server.ts 222 行 ToolContext 可选键族、bin.ts 170 行装配段、__tests__/mcp-tools.test.ts 17 钉 L93-94）、src/shared/（random-review.ts pickRandomNote L16-21、todo-extract.ts TodoItem L21-32/collectTodos L97/groupTodosByCompletion L119）、README.md L70-90 工具表 17 行当轮核、package.json（v0.19.0/9 runtime 依赖）
- 基线当轮亲跑披露：vitest 全量 JSON（vitest-b4-arch.json 本轮落 Temp）= **116 测试文件 / 2116 收集 / 2116 过 / 0 败 / 0 pending / 0 收集失败 / RED 零**；tsc --noEmit 亲跑 **exit 0 零输出**——批 3 全绿点复跑坐实（非凭记忆口径）。
- 生效裁定约束：OQ5/OQ6 代理裁定（OPEN-DECISIONS L12-13「待用户复核」状态延续）+ OQ7 批 4 前复核义务（L14 Resolves When=批 4 启动前）——本文 §8 = 三枚复核结论（实现面核验体例 = 批 3 §8 OQ4 先例）。依赖链：C100 → C99（EARS L203 原文「施工序必须 C100 在前（渲染压力前置缓解）」+ prd L238）；C105 复用 shared 纯函数族纪律（C49/C66/C94 先例）；C106 挂 NoteService 既有写路径（spec L122）。
- 硬约束：仓库源码零改动（本设计轮纯文档）；git 零操作；docs/decisions/* 零编辑（ADR 草案写本文 §13 与回传报告——编排者核定落盘；OPEN-DECISIONS/DECISION-LOG 只读承接）；真实库 E:\tool\zsk\data 与 E:\tool\zsk 零触碰（设计实读=源码只读；测试面一律 rig 种子库隔离——spec §12 rig 纪律）；零新增 npm 依赖（9 runtime 红线——C105 纯函数/C106 node:crypto 内置/C100 虚拟滚动手写零库）；P0 纪律（文档字形一律 U+ 码位记法；禁 emoji 功能图标；禁紫粉渐变；禁弹跳缓动 P0-3；禁空洞占位文案；本文零字形字面量）。
- 编排者中转指令承接（本文档全部落实，见对应节）：①五特性设计节按施工序 §1-§5（逐条 EARS 回溯 + 现状锚点源码实读 + 数据来源边界 + 模块/频道设计 + 受保护基线影响 + 明确不做）；②议题裁定建议七项 §6（裁定权=编排者）；③受控登记面批终版 §7（IPC 89→93/MCP 17→18/类型面/设置行盘点/存储面）；④OQ5/OQ6/OQ7 复核结论 §8；⑤ADR 草案建议 §13；⑥RoleVerdict 尾节 §14。

## 0. 批 4 总览

### 0.1 起点台账与施工序改动面清单

**起点台账（当轮亲跑 + DECISION-LOG L48 收官在册互证）**：116 测试文件 / 2116 收集 / 2116 过 / 0 败 / 0 收集失败 + typecheck 0（vitest-b4-arch.json + tsc 本轮实跑坐实）。v0.19.0 面闭合在册（DECISION-LOG L48⑥）：IPC 89（当轮 shared/ipc.ts IPC 对象键值对实测复核=89 与编排者静态计数互证）/ MCP 17（当轮 tools-read 12 + tools-write 5 实测）/ palette 41（当轮 commands.ts id 计数实测——含 prefs.pin.toggle/adv.filter.toggle 两枚点形 id）/ icon 30（当轮 icon-paths-core 20 + media 2 + objects 8 实测）/ settings 32 行十分区（当轮 SETTINGS_ROWS id 计数 32 + settings-search.test toHaveLength(32) 钉实测）/ overlayOpen 20（当轮 shortcuts.test toBe(20) 钉实测）/ PREFS_VERSION=3（当轮 constants.ts:163 实测）/ INDEX_FILE_VERSION=1（当轮 constants.ts:46 实测）/ 快照锚点链 b3-iter-3g（6 条目）→ b3-iter-4（18 条目）→ b3-iter-5（9 条目）在册未动（DECISION-LOG L45-47）——批 4 回滚锚点 = b3-iter-5 现状态（施工序①建件前快照面，登记）。

| 施工序 | 特性 | 路线（spec §2） | 新增 IPC | 新增磁盘写 | 新组件/模块文件 | core/main/shared/renderer 面改动 |
|---|---|---|---|---|---|---|
| ① | C100 大库性能 | A | 无（零 IPC——spec L108） | 无 | renderer/lib/virtual-list.ts（窗口计算纯函数）+ 长文分片调度 lib 面 | renderer（ItemList 增量 ≤50 行/ViewerEditor 分片增量）；core/search 零触碰（索引面只测不改——实测基线先行） |
| ② | C99 多标签分屏 | A | 无（prefs:setViewState 复用——spec L101） | prefs.json viewState.split 键（PREFS_VERSION 3→4 bump——§2.4 裁定） | TabBar.tsx + renderer/lib/tab-state.ts（信号源） | renderer（App.tsx app-body 增量/ViewerEditor 分屏增量）；core/prefs-service（version===3 迁移分支 + split normalize）；shared/types（viewState.split 可选键） |
| ③ | C101 周度回顾 | A | 无（零 IPC——spec L108 只读复用） | 无（零新存储面——全既有只读聚合） | WeeklyView.tsx + renderer/lib/weekly-stats.ts（聚合纯函数） | renderer（ItemList viewMode 分支增量/ViewModeSwitch 四段）；shared/types（ListViewMode += 'weekly'）；commands.ts（view.weekly） |
| ④ | C105 闪卡与间隔重复 | B+A | srs:due / srs:grade（两枚 invoke） | .kbmeta/srs.json（SRS_VERSION=1 侧车——原子写+损坏隔离+独占写） | ReviewView.tsx + renderer/lib/review-session.ts + shared/srs.ts + core/srs-service.ts | mcp（tools-read list_due_cards + bin 装配 + ToolContext 可选键）；main（ipc-handlers srs 域）；shared/types（ListViewMode += 'review'）；commands.ts（view.review）；constants 追加段（SRS_* 族） |
| ⑤ | C106 笔记加密 | A | note:encrypt / note:decrypt（两枚 invoke） | notes/*.md 密文格式变更（整文件 AES-256-GCM）；密钥零磁盘面（会话内存） | NoteKeyDialog.tsx + renderer/lib/note-key-dialog.ts + core/note-crypto.ts + main/note-key-store.ts | core/note-service（钩子可选依赖——30 例零弱化）；core/siyuan（engine 范围过滤 + planner 删除护栏受控增项——192 例零弱化）；shared/types（Note += encrypted）；shared/ipc（两频道）；main/ipc-handlers；preload 白名单 |

- 施工序论证见 §9（依赖链核验 + spec 锁定序维持披露）。
- 批 4 零面声明（实测口径，逐条 §7 复核）：零新增 npm 依赖（9 runtime 依赖零触碰——C100 虚拟滚动/分片手写零库 + C105 SM-2 纯函数 + C106 node:crypto/scrypt 内置）；INDEX_FILE_VERSION=1 不动（constants.ts:46 现值零触——C100 只优化读路径 spec L139 原文）；零 front-matter 新键（C105 标记载体=正文围栏 OQ5 面/C106 整文件密文零明文 front-matter 面——FRONTMATTER_KEYS 键序稳定红线零触，OQ7 复核 §8.3）；noteFingerprint 七字段零变化（siyuan-sync-planner.ts:132-143 当轮实读——title/tags/type/url/summary/createdAt/normalizeBody(body)；C106 加密笔记排除出同步范围指纹面零触发，解密恢复=原始字节指纹全等零误推送）；推送频道零新增（批 4 四频道皆 invoke——推送 8 现状 batch1-contract-guards 推送钉零触发）；设置行零新增（SETTINGS_ROWS 32 维持——§7.6 盘点）。

### 0.2 频道与工具计数基线（实测披露——编排者台账核定面）

- **IPC 频道基线实测 = 89**（本轮 node 脚本实跑：shared/ipc.ts IPC 对象键值对计数 89 唯一频道零重复；与 DECISION-LOG L41 编排者静态计数「84 键/84 唯一频道（批 3 前基线）+ 批 3 增 5 = 89」互证一致——本轮口径零勘正需求）。批 4 新增 4 频道：srs:due / srs:grade（C105，spec L105）+ note:encrypt / note:decrypt（C106，spec L106）→ **89 → 93**。
- 推送频道 **8 现状零新增**（批 4 四频道皆 invoke 语义——队列拉取/评分保存/加密/解密皆请求-应答面；既有 8 条 = kb:changed/video:progress/siyuan:progress/bulk:progress/backup:progress/import:progress/window:closeRequest/ai:stream）。
- **MCP 工具 17 → 18**（读 12 → 13：list_due_cards——spec L117「C105 今日复习队列」只读 + L120「14 → 17（批 3）→ 18（批 4）」兑现；写 5 不变）。README 工具表同步面：L70-90 现存 17 行全表（当轮实核）→ **18 行**（list_due_cards 一行增补——施工轮执行）。
- 测试契约面基线（当轮全量亲跑 + 受保护族点名）：mcp-tools 56（17 钉 L93-94「注册全部 17 个工具」toBe(17)——批 4 → 18 受控候选，钉消息自证模板族「spec §5：批 4 才 17→18」预登记）/ ipc-contract 59 / batch1-contract-guards 10（推送 8 钉零触发）/ batch3-contract-guards 9 / shortcuts 131（overlayOpen toBe(20) 钉——C106 noteKeyDialog 入名单 20→21 活碰撞面预登记，钉碰撞模板第五实例候选）/ bulk-pdf-plan 7（动作 41 钉——批 4 三动作 41→44 受控）/ siyuan 族 192（planner 67 + engine 48 + client 23 + convert 43 + store 11——C106 同步排除受控增项面）/ note-service 30（C106 钩子零弱化）/ prefs-service 65 + prefs-view-state 8（C99 bump 迁移受控面）/ item-list 族 4+4（C100 虚拟滚动结构断言碰撞预检义务）/ tokens 13 / headings 34 / preview-text 21 / templates 17 / settings-search 11 + settings-dialog 10（零新增行面零触发）/ icon-governance 20（名单 30 钉零新增面）。

### 0.3 机制口径（ADR-003 四档表批 4 应用面）

| 状态族 | 机制 | 批 4 应用面 |
|---|---|---|
| 跨组件瞬态共享（同窗口） | 模块级信号源 + useSyncExternalStore | lib/tab-state.ts（标签打开集合/激活/分屏 pane 态——§2.2，store 零触碰 ADR-003 第一档 + lib/view-state 先例族）、lib/review-session.ts（复习会话态——§4.5）、lib/note-key-dialog.ts（密钥对话框开合态——§5.5，clip-dialog.ts 105 行先例同族 C-19 裁定承接） |
| 跨会话持久 | config 段 / prefs 段（字段级 normalize） | prefs viewState.split（C99 分屏布局——PREFS_VERSION 3→4 bump + version===3 迁移分支 + 字段级 normalize C46 先例，§2.4）；.kbmeta/srs.json（C105 进度侧车——SrsService 独占，非 prefs 单文件，uiux L376 独立文件先例）；**零 config 新段**（C106 密钥策略=设计裁定面非用户设置——§5.2） |
| 组件内部 UI 态 | 组件本地 useState | 分屏 divider 拖拽瞬态/周度视图计数卡呈现态/复习卡翻面瞬态（翻面后评分即调度——会话态承载面归 lib/review-session） |
| 主进程会话态 | 主进程模块级状态 | **note-key-store 会话密钥 Map<noteId, key>**（C106——§5.2 终裁；ai-client 在途请求 Map 同档先例 C95）；SrsService 实例态（main 装配单例） |

- store.ts 零触碰红线延续（ADR-003）：C99 标签模型 = lib/tab-state 信号源承载（打开集合会话态不入 AppState——lib/view-state 模块级信号源先例 store.ts:1452-1461 同构）；激活同步经 store.selectNote 既有动作接线（lib 层编排单点——动作语义收敛非共享状态面触碰，ADR-003 动作层受控增项面第四例预登记：tab 激活联动）；C105 复习视图 = viewMode 分支面（CalendarView/DatabaseView 先例体例）；C100 零状态面（纯渲染优化）。
- 零新增依赖红线延续（ADR-001）：C100 = 手写窗口计算纯函数 + 原生 scroll/rAF 面（零虚拟滚动库——react-window/virtua 类全否决）；C105 = shared 纯函数 SM-2（零调度库）；C106 = node:crypto 内置（createCipheriv/createDecipheriv AES-256-GCM + scryptSync + randomBytes——Electron 主进程 Node 能力面，architecture §1.1「node:crypto 为内置能力」互证）+ 渲染层零 crypto 面（密钥派生/加密解密全 main 侧——渲染层永不见密钥材料 §5.2）。npm 依赖零新增；9 runtime 依赖清单零触碰。

### 0.4 通用纪律（批级，spec §9 通用条款技术映射）与批 3 教训承接

- 测试基线：批 3 终态 116 文件 / 2116 用例 / typecheck 0（当轮亲跑复证）。本批增量 = 新文件红相位预写 + 受控登记面同步（mcp-tools 17 钉→18 / ipc-contract 59→N 四频道专属登记 / shortcuts overlayOpen 钉 20→21 / bulk-pdf-plan 动作钉 41→44 / prefs-service 迁移分支受控 / siyuan 族 planner+engine 受控增项——计数一律当轮实跑，坑 #9 纪律）。
- 保护面零触碰：note-service 30（C106 钩子=可选依赖受控增项，既有 30 例零弱化）/ siyuan 族 192（C106 同步排除=受控增项——既有例零弱化 + 新行为新例登记）/ history 24 / draft-guard 8 / tokens 13（零新 token——SRS 三态 --ok/--warn/--danger 既有映射 spec L171）/ headings 34（零触——lineIndex 迁移轮批 4 不排期 §6.4）。批 4 设计变更面若触受保护模块：mcp-tools（契约——只增不改受控更新）/ ipc-contract（契约——通用断言自动入网 + 专属登记）/ shortcuts（overlayOpen 计数钉受控）/ bulk-pdf-plan（动作计数守护受控）/ prefs-service + prefs-view-state（迁移与 normalize 受控）/ siyuan planner+engine（同步排除受控增项）——逐条 §7 登记。
- 窗口 960px 最小宽 / 键盘全路径（批级 EARS spec L180-181）：分屏双 pane 窄窗防御（ratio clamp + flex-wrap + 960px 双 pane 最小可读宽走查）/ 标签条窄窗 wrap 防御 / 复习视图与周度视图键盘全路径（入口可达/Tab+方向键/Esc 焦点回还——uiux §6.2 L410 新面板验收升级口径）；图标一律 Icon 组件或零图标文本按钮（批 4 图标预算 = 零新增登记——密度纪律 C84 全文本形态先例延续；锁态徽标=文本「已加密」badge-lock 族先例 ItemList.tsx:359 同构；icon-paths 30 名零触碰——设计师线锁形字形提案 = icon-governance 受控候选登记非本文锁定面）。
- global.css 新增 = 末尾追加段（批 1→批 3 纯追加链先例严格前缀零改写延续）。
- 文件拆分纪律（坑 #12）：ItemList.tsx 680 行/ViewerEditor.tsx 1106 行/App.tsx 449 行均为增量受控面——新逻辑外提 lib 纯函数/信号源（virtual-list.ts/tab-state.ts/weekly-stats.ts/review-session.ts/note-key-dialog.ts），组件增量 ≤50-60 行/特性；新组件承载分支体（TabBar.tsx/WeeklyView.tsx/ReviewView.tsx/NoteKeyDialog.tsx 四新文件——CalendarView/DatabaseView 分支体外提先例体例）；core/note-crypto.ts 与 main/note-key-store.ts 分立（密码学纯函数 vs 密钥存储单一职责——ai-client/ai-key-store 分立先例同构）。
- 文档内字形一律 U+ 码位记法（P0）；本文对勾/叉类算术记号一律 U+2713/U+2717 记法或 pass/fail 词面——批 2 笔记元引用判例族 test-report §8.2-1 同口径，本文零字形字面量。
- **批 3 教训承接清单**（DECISION-LOG L41-48 + rig-0.19.0 实读——设计期硬约束注入）：①钉碰撞模板五实例纪律（iter-1 工具数钉/行数钉=第一二实例、iter-2 settings 三钉、iter-3 overlayOpen 钉、iter-4 clipDialog 钉=第四实例——批 4 预登记三枚候选：mcp-tools 17→18 钉/shortcuts overlayOpen 20→21 钉/bulk-pdf-plan 41→44 钉——**任务书条件面预登记省二轮往返**机制延续：钉消息自带「spec §5 批 4」随批同步条款=裁定依据模板）；②预裁决受控机制（最小 diff 零二轮待批兑现——iter-4 两枚先例）；③**D2 分歧教训（结构参数同源纪律）**：本文 = 施工任务书结构参数唯一权威源（iter-5 L47⑧ 裁定承继——任务书权威限尺寸微调/词族/披露文案，结构参数=system-design 裁定）；设计师线 DESIGN 与本文分歧须在 Phase 2 内消解（§6.3 D2 五项处置建议）；④D1 披露收敛教训（零新频道约束下结构性可达性预验——console.error 启动日志面收敛先例；批 4 应用：C100 实测基线披露载体=迭代笔记+CHANGELOG 面零新频道）；⑤C-17 四族边界（snippet 去记号 stripSnippetMarks 已落地 iter-3g——P2-4 heading 记号残留=四族边界治理扩展候选 §6.2）；⑥P1-1 根因假设在册（selection-ai.ts L195-198 dismiss 自关域 × autoFocus 选区上下文接管——双路径复现；修复面最小设计建议 §6.1）；⑦可选增强不采纳纪律两实例（新造断言内容属 QA 编写面——批 4 受控面同口径：计数钉随实增语义不变，成员断言追加不采纳）；⑧桌面推演镜像脚本纪律（批 4 应用面：虚拟滚动窗口计算算术推演 + SM-2 调度排期推演 + AES-256-GCM 加密回环/哨兵检测/密文损坏分类推演——建件前执行）。

## 1. C100 大库性能（虚拟滚动先行）——施工序①

### 1.1 现状锚点与暴露面实读

- 列表全渲染暴露（实读）：ItemList.tsx 普通模式 `{pinnedNotes.map((note) => renderNoteRow(note, true))}`（:673）+ `{restNotes.map((note) => renderNoteRow(note, false))}`（:676）+ 搜索模式 `{visibleHits.map(...)}`（:538）——三处全量 .map 零窗口化；回收站 `{trashNotes.map(...)}`（:416）与待办 `{renderedTodos.map(...)}`（:466）同族全渲染。万级笔记 = 万级 DOM 节点同屏挂载（渲染/内存/滚动三方压力源）。
- 行形态（实读）：renderNoteRow（:342-378）= .list-item（title 行 + snippet 2 行 clamp + meta 行 flex-wrap:wrap 标签 chips）；global.css .list-item L916-993——密度三档 data-density 驱动（compact 隐藏 snippet 行/loose 加大 padding）；**meta 行 flex-wrap 意味着多标签行高可变**（虚拟滚动行高度假设的边界——§1.2 防御设计）。
- 滚动容器（实读）：`<section className={sectionClass} data-density={density} onScroll={previewEnabled ? hidePreview : undefined}>`（:514/:623）——section 即滚动容器，onScroll 既有挂点（悬浮预览自关）零冲突叠加窗口重算。
- 索引面（实读）：core/search/index.ts——冷启动全量重建 buildAll（:58「万级 Markdown < 1s（设计 C4）」头注）+ 写端增量 upsert/remove + persist（:247）+ SearchService.ensureFresh dirty→persist（search-service.ts:135-137）；检索验收线 search-service.ts:141-149「1 万条量级下为纯内存操作，满足 < 1s 验收（设计 C4）」。
- 长文渲染面（实读）：ViewerEditor react-markdown 全量渲染（头注 :3 渲染管线；C86 splitBodyForEmbed 块级拆分先例 :17；C87 components.pre 拦截 :13-15）——万字级正文单次全量渲染暴露 = 批 3 §10.2 预登记协同面（「C95 流式长文渲染暴露 = 既有 Markdown 渲染面性能域（批 4 C100 长文分片协同）」）。
- test-report §8.2 预登记承接（batch3/test-report.md:301）：「C100 全渲染暴露/虚拟滚动先行 | spec §9 C102-L202 + DESIGN（批 2 报告 §9.3 承接） | 预登记在册——批 4 C100 专项」——本节兑现。

### 1.2 虚拟滚动设计（首版范围 = 先行，EARS 原文锁定）

- **范围裁定（EARS L202 原文「首版范围=虚拟滚动先行（按需加载可拆分次版）」）**：首版 = 列表渲染窗口化；按需加载（listAll 分页/增量拉取——数据面窗口化）= 次版拆分登记（触发条件 = 万级库 listAll 载荷传输/内存暴露实测超线——§1.4 实测基线面数据驱动裁定，非首版承诺）。
- **覆盖模式裁定**：虚拟滚动覆盖**普通列表模式（置顶组 + 其余）与搜索命中模式**两模式（全渲染暴露主面——万级行压力源）；回收站/待办两模式零改造（规模面 = 十级/百级——虚拟滚动收益零，范围控制纪律登记；回收站既有 10 篇实库口径）。
- **窗口计算纯函数**（renderer/lib/virtual-list.ts 新模块——node 可单测，桌面推演镜像脚本纪律 §0.4-⑧建件前执行）：

```ts
export interface VirtualWindowInput {
  scrollTop: number;        // 滚动容器 scrollTop
  viewportHeight: number;   // 容器可视高（clientHeight——resize 观测面登记）
  rowHeight: number;        // 行高常量（密度档映射——§下）
  itemCount: number;        // 全量行数
  overscan?: number;        // 上下过扫行数（缺省 VIRTUAL_OVERSCAN=5——constants 追加段）
}
export interface VirtualWindow { start: number; end: number; padTop: number; padBottom: number }
export function computeWindow(input: VirtualWindowInput): VirtualWindow; // 纯函数：零 DOM 零副作用
```

- **spacer 撑开技法**：top/bottom padding 撑开全量高度（零绝对定位——滚动容器原生滚动语义/滚动条/键盘翻页全保留；vs transform 平移案否决理由：绝对定位脱离文档流破坏 section 内既有布局族——list-header/EmptyState/truncation-hint 邻接面零扰动优先）。
- **行高度常量面（诚实设计）**：密度三档行高常量 VIRTUAL_ROW_HEIGHT_COMPACT/STANDARD/LOOSE（constants 追加段——**施工轮 CSS 实测标定义务**：.list-item 实测高 = padding 族 + title 行 + snippet 行（compact 隐藏）+ meta 行实测值登记）；**可变行高防御**：meta 行 flex-wrap 多标签行高溢出 = overscan 缓冲吸收（±over扫行容差）+ 首版恒定行高假设诚实登记；升级路径 = 实测暴露显著时动态行高测量修正面（ResizeObserver 族——批 4+ 登记非首版）。
- **ItemList 接线增量（≤50 行纪律）**：两模式 section onScroll 既有挂点叠加窗口重算（rAF 节流登记——onScroll 高频面；窗口计算 O(1) 纯函数 + rAF 合帧）；渲染切片 = 全量数组 .slice(start, end)（零数据面改动——pinnedNotes/restNotes/visibleHits 既有数组零触碰）；置顶组头/EmptyState/truncation-hint 零触碰（窗口外零渲染——组头语义 = 置顶组在窗口内才渲染，组头随组走裁定登记）；悬浮预览挂点 = 窗口内行（窗口外行零挂载天然零预览——既有四件套清理纪律零冲突）。
- **结构断言碰撞预检义务**（iter-5 §9-3 三族法）：item-list 族 4+4 案（item-list-search 4/item-list-lock-badge 4）+ item-list 主面断言 grep 预检——全量 .map 结构断言若存在 → 受控更新登记（只增不改）；施工轮预检清单面。

### 1.3 长文分片渲染（ViewerEditor 面）

- **分片调度设计**：正文块级拆分（splitBodyForEmbed 块拆分先例 C86 同族手法——块边界纯函数面）→ **首屏优先分片**（首 N 块先渲染——N = 视口估算块数，VIEWER_FIRST_CHUNK_BLOCKS 常量追加段）→ 余量分片增量追加（requestIdleCallback 族调度 + 分片大小常量 VIEWER_CHUNK_BLOCKS——施工轮可调登记）→ **底部追加零跳动纪律**（增量渲染只追加不重排既有内容——滚动位置稳定性；已渲染块零卸载）。
- **承载面**：分片调度器外提 lib 纯函数/模块（viewer-chunk.ts 或并入 virtual-list.ts 同族——施工轮择一登记）；ViewerEditor 增量 ≤50 行（渲染管线 components 族零改动——react-markdown 既有管线 per-chunk 调用面）；MarkdownEditor textarea 面零分片（textarea 原生 value 单节点渲染性能面——长文编辑 = 既有面零改造，诚实登记：编辑态长文性能域非本特性范围）。
- **C95 流式长文协同面承接**（批 3 §10.2 预登记兑现）：AI 面板流式长答案（万字级 delta 追加）= 分片调度器协同候选面——施工轮核验：流式追加若暴露卡顿 → 调度器复用登记（流式字符级追加 vs 块级分片语义差异登记——协同非硬依赖，零阻塞）。
- 折叠/大纲既有面零触碰（C03 折叠 = 整文档渲染 + DOM 级隐藏——分片渲染与折叠语义交互面：折叠态文档分片照常（DOM 隐藏面在分片后生效）——施工轮核验登记项）。

### 1.4 索引启动/persist 实测基线（EARS 原文纪律：先测后改 + 前后对比披露）

- **EARS L202 原文**：「When 优化索引启动/persist 频率，必须先实测基线再改并披露前后对比」——设计锁定三段式纪律：
  1. **实测基线三点**（施工轮①先行步骤——建件前执行）：a. 冷启动 buildAll 全量重建耗时（main/index.ts whenReady → SearchService ensureFresh 链——计时插桩面）；b. persist 触发频率与单次耗时（写端 upsert/remove → ensureFresh dirty → persist 链——触发场景穷举：编辑保存/导入/剪藏/C106 加密写各面）；c. listAll 全量读耗时（万级构造库面——rig 种子库扩容脚本或合成库 face 登记）。
  2. **测量载体**：console.time/performance.now 插桩（临时插桩施工轮清理或常设轻量计时登记——披露纪律：测量数据表入迭代笔记 + CHANGELOG 面；D1 披露收敛教训承接：零新频道——迭代笔记载体先例）。
  3. **改面（仅基线暴露时）**：persist 频率优化（写端批量合并面——hotpath 纪律「新功能默认不入热点路径…入者先测后改并披露」spec L211 直读）/ 启动懒化（buildAll 延迟面——启动链改动受控登记）/ listAll 读优化（次版按需加载协同——§1.2 范围裁定）。**零实测暴露零改动**（基线达标面：buildAll 万级 <1s 头注口径 + persist 频率现状合理 → 零改动作弊登记——「先测后改」语义双向兑现：测毕不改亦需披露基线数据）。
- **验收线零退化**：万条检索 <1s（search-service.ts:141-149 既有口径）——检索路径零改动零触发（虚拟滚动/分片 = 渲染面非检索面；倒排索引 query 面零触碰）；INDEX_FILE_VERSION=1 不动（constants.ts:46——C100 只优化读路径 spec L139 原文直读）；索引结构零变化（Doc/倒排面零触碰）。
- 热路径三线对照（spec L211）：listAll 全量读 = 实测基线面 c 测量对象（改与不改皆披露）；逐篇 stat 零新增；索引 persist = 基线面 b 测量对象；watcher 防抖窗零新窗口（C100 零写面）。

### 1.5 EARS 技术映射（spec §9 C100 条款 L202）

| EARS 条款 | 技术映射 |
|---|---|
| While 万级笔记库，列表渲染必须支持虚拟滚动（滚动窗口计算）且长文分片渲染 | §1.2 computeWindow 纯函数 + spacer 撑开 + 两模式接线（置顶/其余/搜索命中）+ §1.3 块级分片首屏优先增量调度 |
| 万条检索 <1s 验收线零退化、受保护基线零弱化 | §1.4 检索路径零改动（search-service 既有口径）+ 保护面点名（item-list 族碰撞预检/受保护全族零触）+ search-syntax 62 零触碰 |
| When 优化索引启动/persist 频率，必须先实测基线再改并披露前后对比 | §1.4 三段式纪律（三点实测 → 仅暴露时改 → 前后对比披露迭代笔记+CHANGELOG 面）；INDEX_FILE_VERSION=1 零触 |
| 首版范围=虚拟滚动先行（按需加载可拆分次版） | §1.2 范围裁定（次版拆分登记 + 触发条件 = 实测基线数据驱动） |

### 1.6 受保护基线影响与明确不做

- 受保护面影响：item-list 族 4+4（结构断言碰撞预检义务——全量 .map 断言面若存 → 受控更新登记只增不改）；search-syntax 62 / headings 34 / tokens 13（零触碰）；core/search 全族零改动（实测基线=插桩测量面非结构改动——persist/buildAll 逻辑零触除非基线暴露且披露）。
- 明确不做：零按需加载首版（EARS 原文次版拆分——§1.2 登记）；零回收站/待办模式窗口化（规模面收益零——范围控制）；零虚拟滚动第三方库（红线——手写纯函数）；零索引结构/版本改动（L139 只读路径纪律）；零编辑态长文分片（textarea 原生面——登记非范围）；零 worker 化/OffscreenCanvas（超首版范围——实测暴露升级路径登记）；零 C95 流式硬协同（候选面登记 §1.3——零阻塞）。

## 2. C99 多标签页与分屏——施工序②

### 2.1 现状锚点

- 主视图结构（实读）：App.tsx app-body L403-408 = `<Sidebar /> + <ItemList /> + <ViewerEditor /> + <BulkActionBar />` 三栏并列（零标签面零分屏面——本特性改造对象）；ViewerEditor.tsx 1106 行单实例阅读/编辑区（三面板互斥六成员族 setViewerPanel :697——大纲/链接/AI/相关/hits 面板会话态）。
- 视图态先例（实读）：store.ts:1452-1461 viewMode 切片 = **lib/view-state 模块级信号源（ADR-003 store 零触碰：视图态不入 AppState）**；ItemList viewMode 分支 + ViewModeSwitch 分段控件（CalendarView.tsx:70-77 三段「列表/日历/数据库」同文件导出）；prefs:setViewState 频道既有（ipc-handlers.ts:939-944——viewMode/dbSubView 字段级 normalize 非法值回落 list/table）。
- 乐观锁冲突先例（实读）：note-service.ts update L127-130（baseMtimeMs 与磁盘 mtime 不一致 → ConflictError 附当前 mtime）；CONFLICT UI 捕获先例 = C84 行内编辑 read-modify-write 族（batch2 §2.2）+ MergeConfirmDialog/RenameConfirmDialog 确认框族（Esc 序表锁定族）。
- 笔记切换动作面：store.selectNote 既有动作（ItemList rowClick → selectNote → 阅读区响应——tab 激活联动接线对象）。
- prefs 迁移机制（实读）：prefs-service.ts 加载判定链 L164-175（version===1/2 迁移分支先于版本等值判定——quarantine 红线；version===PREFS_VERSION → 字段级 normalize；其余版本 → 隔离+空态）+ 字段级 normalize 函数族 L48-102（tagColors C46 先例口径——缺键/非法值静默回落非 ValidationError 中断）。

### 2.2 标签模型设计（打开集合会话态/激活——lib/tab-state.ts 信号源）

- **承载裁定（ADR-003 第一档）**：renderer/lib/tab-state.ts 新模块级信号源（useSyncExternalStore——lib/view-state 先例 store.ts:1452 同构 + slash-menu/ai-view-state/clip-dialog 信号源族）；**store.ts 零触碰**（打开集合不入 AppState——批 1 任务书红线 + ADR-003 延续）。
- **TabModel 类型面（renderer 本地类型——零 shared 面零 IPC）**：

```ts
export interface TabModel {
  tabId: string;    // `${noteId}#${instanceSeq}`——实例序号面（同笔记双开合法承载）
  noteId: string;   // 笔记 id（FrontMatter.id 既有面）
}
// 信号源状态：{ tabs: TabModel[]; activeTabId: string | null; paneBNoteId: string | null; ... }
```

- **打开集合语义**：会话态（应用重启零残留——EARS L203 原文「打开集合会话态」直读；零 prefs 落盘——打开集合非用户偏好显式设置面，会话定性诚实登记）；openTab(noteId) 幂等（同 tabId 已存在 → 激活）；closeTab(tabId)（关激活 tab → 邻接激活规则 = 右侧优先回落无左侧——登记；末 tab 关闭 = 阅读区空态面既有 selectNote(null) 语义承接零新语义）；**同笔记双开合法**（instanceSeq 递增——双开语义 = 分屏/多实例场景承载，§2.5 乐观锁冲突面）。
- **激活联动接线（lib 层编排单点）**：store.selectNote 既有动作 → tab-state 接线（selectNote(id) 伴生 openTab/activateTab——lib 层 wrapper 或订阅面，施工轮择一登记）；TabBar 点击 tab → activateTab + selectNote 同步（激活驱动阅读区——既有动作面零新机制）；TabBar 关闭钮 → closeTab + 激活回落同步。
- **TabBar.tsx 新组件**：落位 = app-body 顶部全宽横条（主视图改造面——spec L162「主视图改造（标签条+分屏布局）」直读；三栏统一上方——App.tsx 增量 ≤30 行 + TabBar 组件承载）；形态 = 横向标签条（文本标签 + 关闭钮 + 激活态 accent 既有 token 族；窄窗 flex-wrap 防御 + 横向滚动溢出防御——960px 走查面）；零 topbar 新增（D8 纪律——app-body 内非 topbar）；键盘全路径（tab 间方向键流转 + 关闭钮可达——uiux §6.2 升级口径）。
- **palette 动作**：view.split（分屏切换——§6.7 动作表；标签开合零 palette 动作——行点击即开 tab 既有语义）。

### 2.3 分屏布局设计（ViewerEditor 列双 pane + prefs 持久化）

- **分屏语义裁定**：分屏 = 阅读列双 pane 并置（左右两独立笔记视图）；开启/关闭 = view.split palette 动作 + 分屏切换控件面（设计师线落位——动作行或 list-header 族候选登记）；**ratio 持久化**（prefs viewState.split.ratio——分隔条拖拽 0.2-0.8 clamp + 持久化）；分隔条拖拽 = 运行时瞬态 + 拖止落盘（节流登记）。
- **pane 笔记归属**：pane A = 激活 tab 笔记（tab-state 驱动）；pane B = 独立笔记选择（paneBNoteId 会话态——tab-state 承载）；行点击路由 = 焦点 pane（最后交互 pane 承载行点击——焦点面登记设计师线定稿；焦点语义零新状态面——pane 态即焦点态）。
- **同笔记双开承载**：双 pane 同 noteId（paneBNoteId = paneA 笔记）= 合法场景（§2.5 乐观锁冲突交互触发面——EARS L203 原文场景）。
- **非激活视图降载（EARS L203「When 非激活视图存在，系统必须降载」）**：三层降载设计——①分屏非激活 pane 渲染延迟（首激活才渲染 markdown——渲染预算半减面；pane 容器/分隔条即显零内容）；②pane B 零 tab 联动（非激活 pane 不随 tab 切换重渲染）；③ViewerEditor 实例上限 = 2（分屏双 pane——非 N tab N 实例；tab 打开集合零渲染面 TabBar 文本条承载）。
- **面板互斥族零改造**：setViewerPanel 六成员互斥现状零触碰（面板开合态全局会话面——分屏态面板归属 = 焦点 pane 渲染面，实现细节登记设计师线；互斥语义零变化）。
- **施工序 C100 在前（EARS 原文）**：分屏双 pane = ViewerEditor 渲染压力倍增面——C100 分片渲染/虚拟滚动先行缓解（§9 依赖链）；分屏 pane 内长文 = 分片调度器双实例承载（每 pane 独立调度面——零共享状态）。

### 2.4 PREFS_VERSION bump 裁定面（3→4 确认 + C46 先例字段级 normalize 读齐迁移设计）

- **裁定：PREFS_VERSION 3 → 4 bump 确认**——裁定理由三条：①EARS L203 原文「分屏布局 prefs 持久化」直读（新键 viewState.split 为结构性增量——非值域扩展）；②批 2 先例同构（viewState 键增补 2→3 bump——types.ts:225 在册「PREFS_VERSION 2→3 bump——batch2 设计 §1.2 裁定」）；③C101/C105 视图模式 = ListViewMode **值域扩展**（'weekly'/'review' 新值）非结构增量——viewMode 键既有，**零 bump 触发面**（值域扩展不触迁移——字段级 normalize 非法值回落 list 既有语义天然承载新旧互读）。
- **键设计（shared/types.ts PrefsState viewState 增可选键——零键增量惯例）**：

```ts
viewState?: {
  viewMode?: ListViewMode;   // 值域 += 'weekly' | 'review'（C101/C105——既有键零结构改动）
  dbSubView?: DbSubView;
  split?: {                  // C99 分屏布局（本批新键——bump 触发面）
    enabled?: boolean;       // 缺省 false = 现状单 pane 零回归
    ratio?: number;          // 缺省/非法 0.5；clamp [0.2, 0.8]
  };
};
```

- **迁移设计四件套（C46 先例 + 批 2 viewState 2→3 迁移分支同族）**：①prefs-service.ts 加载判定链增 **version===3 迁移分支**（先于版本等值判定——quarantine 红线 L173 纪律：v3 文件零 *.corrupt-* 产生；split 键缺失补默认 {enabled:false, ratio:0.5} 语义=键缺失即默认零主动补写惯例——「v2 文件读齐迁移不主动补写 viewState 键，首次 setViewState 写即自然落盘」types.ts:226-227 先例口径同款）+ version 回写 4（best-effort 回写失败非阻塞 L167-169 先例）；②version===4 → 字段级 normalize（split 键在则读齐：enabled 布尔校验/ratio 有限数 [0,1] 校验越界 clamp——normalizeSplit 函数 L48-102 normalize 族同构）；③零键增量惯例（split 键缺失 = 默认 false/0.5 天然成立——v3 文件迁移零主动补写）；④**降级面诚实登记**：v0.19.0（PREFS_VERSION=3）读 v4 文件 → version!==3 → 隔离 + 空档（L174-175 先例口径同款——「备份白名单已含 prefs.json 可恢复 + CHANGELOG 登记」既有面承接；用户可见影响 = 旧版读新版 prefs 全量回落空档——bump 代价诚实披露，批 2 先例同族已接受口径）。
- **setViewState 频道扩展（零新频道）**：PrefsViewStatePayload += split 子载荷（spec L101「分屏布局（字段级 normalize）」原文兑现）；ipc-handlers.ts:939-944 handler 扩展 split 透传（PrefsService.setViewState 增 split 分支——非法字段级回落非 ValidationError 中断 C46 口径）。
- 受控登记面：prefs-service 65 + prefs-view-state 8（迁移分支 + normalize 受控增项——既有例零弱化 + 新行为新例登记 §7.2）；shared/types.ts viewState 类型面扩展。

### 2.5 同笔记双开乐观锁冲突交互（CONFLICT UI 捕获先例——零新机制）

- **冲突场景**：双 pane（或双 tab 实例）同 noteId → 两视图实例共享同一磁盘文件 → 各自 readNote 时 mtime 基准相同 → 先保存者成功（mtime 前进）→ 后保存者 note:update baseMtimeMs 失配 → **ConflictError 既有面触发**（note-service.ts:127-130）。
- **交互设计（既有族承载零新机制）**：ConflictError 捕获 → CONFLICT UI 先例族承载（C84 行内编辑冲突面 + MergeConfirmDialog 族词族）——冲突披露文案面（「此笔记在其他视图已保存更新」词族设计师线定稿）+ 二动作（重新加载最新基准 = readWithMtime fresh 重读 + 丢弃本 pane 未存改动 / 保留编辑暂存用户手工合并——首版动作集裁定：**重新加载单动作 + 披露**（范围控制——合并编辑器零首版；保留暂存 = pane 态不丢用户可手工复制））；mtime 基准刷新纪律（坑 #1「写成功后 best-effort 重读基准」既有链天然承接——冲突解决后新基准入 pane 态）。
- **watcher 回流协同**：他 pane 保存 → vault-watcher → kb:changed → store.refreshNotes（既有泵）→ 本 pane 列表行刷新（笔记内容面 = pane 态保存时点快照——陈旧披露口径登记：pane 内容非实时协同编辑面，保存期乐观锁硬闸兜底——实时协同零首版范围诚实登记）。

### 2.6 EARS 技术映射（spec §9 C99 条款 L203）

| EARS 条款 | 技术映射 |
|---|---|
| While 多标签开启，系统必须支持标签模型（打开集合会话态/激活/分屏布局 prefs 持久化） | §2.2 lib/tab-state 信号源（打开集合会话态零落盘/激活 selectNote 联动/实例序号双开承载）+ §2.3 分屏双 pane + §2.4 viewState.split prefs 持久化（PREFS_VERSION 3→4 + C46 迁移四件套） |
| 同笔记双开必须触发乐观锁冲突交互（CONFLICT UI 捕获先例） | §2.5 ConflictError 既有面 + CONFLICT UI 先例族承载（重新加载单动作 + 披露——零新冲突机制） |
| When 非激活视图存在，系统必须降载 | §2.3 三层降载（非激活 pane 渲染延迟首激活才渲染/pane B 零 tab 联动重渲染/ViewerEditor 实例上限 2） |
| 施工序必须 C100 在前（渲染压力前置缓解） | §9 依赖链核验（施工序①C100 → ②C99 锁定序维持——分屏双 pane 渲染压力由虚拟滚动/分片先行缓解） |

### 2.7 受保护基线影响与明确不做

- 受保护面影响：store.ts 零触碰（ADR-003——tab-state 信号源承载；selectNote 既有动作接线 lib 层编排）；shortcuts 131（零新快捷键面——tab/pane 键盘流转 = 组件内方向键面零注册表触达；overlayOpen 零新增——标签条/分屏 = 主视图结构面非浮层）；ipc-contract 59（零新频道——prefs:setViewState 既有频道载荷扩展类型面受控）；prefs-service 65 + prefs-view-state 8（迁移分支 + normalize 受控增项）。
- 明确不做：零标签拖拽重排（打开集合顺序 = 开启序——拖拽重排批 4+ 议题登记）；零独立窗口标签（detached tab——Cherry 对标面 prd L205 仅学习点非范围）；零 tab 持久化恢复（会话态 EARS 直读——重启零残留诚实口径）；零实时协同编辑（pane 快照 + 乐观锁硬闸——§2.5 登记）；零合并编辑器（冲突面重新加载单动作——范围控制）；零面板互斥组改造（setViewerPanel 六成员现状零触）；零 tab 关闭确认框（轻动作直关——未存改动草稿态 draft-guard 既有面协同登记：脏 pane 关闭确认是否复用 unsavedChanges 层 = 设计师线/施工轮核验项登记）。

## 3. C101 周度回顾视图——施工序③

### 3.1 现状锚点

- 数据源全既有（实读）：①store.notes（note:list 载荷 NoteListPayload = notes/autoSummaries/summaryGen——ipc.ts:311-317；Note.meta.createdAt/updatedAt ISO 8601 UTC——types.ts:31-34）；②prefs.recent（PrefsState.recent: string[]——types.ts:199 最近笔记 id 数组，**无时间戳面**）+ prefsGet 启动拆包先例（ItemList.tsx:189 注释「启动 prefsGet 拆包 recordViewStateSlice」）；③shared/random-review.ts pickRandomNote(notes, excludeId)（:16-21 均匀随机排除当前选中——C36 既有动作面）；④shared/todo-extract.ts（TodoItem L21-32 noteId/text/checked/indentLevel/orderIndex + extractTodos L43 + collectTodos L97 + groupTodosByCompletion L119——C42 待办聚合既有纯函数族）。
- 视图模式先例（实读）：ItemList viewMode 分支 + CalendarView.tsx/DatabaseView.tsx 分支体外提（坑 #12 纪律——ItemList 增量 ≈30-50 行：分支 + import + viewSignature 增项；ViewModeSwitch 分段控件三段现状 CalendarView.tsx:70-77）；viewSignature += viewMode/dbSubView（视图切换清选择集惯例扩展点 ItemList.tsx:22-23）。
- EmptyState 体系（实读）：四形态既有（列表空/搜索无结果/过滤无结果/回收站空——ItemList.tsx:15-17 头注 + :524-536 搜索空态组件面 iconNode/title/description/actions 四件形）。
- 本地日期算术先例（实读）：batch2 §1.4「本地日历算术只用本地构造器/getter（new Date(y, m, d)）+ localDateStamp 时区纪律」——周窗口起点算术同族口径承接。

### 3.2 数据来源边界裁定（任务书面——逐计数源诚实登记）

| 计数面 | 数据源（全既有只读） | 周窗语义裁定 | 诚实披露 |
|---|---|---|---|
| 本周新增 | store.notes meta.createdAt ∈ 本周窗（本地周一起算——localDateStamp 时区纪律同族） | 精确周窗计数（零 IPC——店内存量数据 useMemo 单次遍历 O(n)） | 无 |
| 本周编辑 | store.notes meta.updatedAt ∈ 本周窗 | 精确周窗计数（updatedAt = 最后更新时刻既有面） | history 快照级编辑痕迹聚合 = 深化候选登记（per-note history.list = N 次 IPC 热点路径纪律否决首版；主侧 .kbmeta/history readdir 聚合面设计预登记 batch 4+——EARS 命名源「history」的深化承载面） |
| 本周回顾 | prefs.recent（string[] id 数组——**零时间戳面实读坐实**） | **现状计数面裁定**：recent 现有条数（「最近回顾 N 篇」）——周窗增量不可精确聚合（数据源边界） | 边界披露文案入视图（「最近回顾（现有数据源无周窗时间戳）」词族设计师线定稿）；周窗回顾计数 = 深化候选（回顾时刻侧车 = 新存储面——EARS「零新存储面」纪律否决首版） |
| 待办完成 | todo-extract collectTodos(notes) + groupTodosByCompletion（checked 现状态） | **现状完成计数裁定**：完成 x / 总计 y（TodoItem 零完成时刻字段——周窗完成增量不可聚合诚实登记） | 披露同上词族（「待办完成（现状态）」） |
| 随机回顾队列入口 | pickRandomNote 既有动作面（C36 view.randomReview 动作同源） | 视图内嵌「随机回顾」行动按钮（既有动作直用零新逻辑——双入口原则 uiux §5.5） | 无 |

- **零新存储面/零新频道声明**（EARS L204 原文「数据源全既有只读聚合」+ spec L108「C100/C101（零 IPC 或只读复用）」兑现）：聚合纯函数 renderer/lib/weekly-stats.ts（输入 notes/recent/todos → 输出计数对象——node 可单测；本地周窗算术纯函数面 Date 本地构造器纪律）。
- 聚合成本：useMemo 单次遍历 O(n)（n=笔记数——千级规模性能无虞 batch2 §1.4 同口径；万级规模 C100 虚拟滚动面协同非本视图面——列表渲染零涉及）。

### 3.3 视图设计（ListViewMode += 'weekly' + WeeklyView.tsx 外提）

- **视图模式扩展**：shared/types.ts ListViewMode += 'weekly'（值域扩展零 bump——§2.4 裁定面；字段级 normalize 非法值回落 list 既有语义零触——旧版读新值域文件不存在场景：'weekly' 仅 v0.20.0 写入，旧版零消费）。
- **入口与落位**：list-header 视图分段控件四段（列表/日历/数据库/周度——ViewModeSwitch 扩展；960px 窄窗四段 flex-wrap 防御 + accent 配额 ≤2 纪律 spec L171）+ palette 动作 view.weekly（双入口 OQ9——§6.7 动作表）；落位 = 列表列视图模式（spec L159 原文「列表列视图模式」直读）。
- **WeeklyView.tsx 新组件（分支体外提——CalendarView 先例体例）**：三段计数卡区（本周新增/本周编辑/最近回顾——计数数字 + 标签 + 边界披露词族）+ 待办完成区（x/y + 进度文本双通道——色点/进度条既有 token 族零新 token）+ 随机回顾行动按钮（pickRandomNote 既有动作——空池状态栏轻提示既有语义 :13 承接）+ EmptyState 接入（§3.4）。
- **viewSignature 增项**：+= viewMode（weekly 入签名——视图切换清选择集惯例同款扩展 ItemList.tsx:22-23 先例）；ItemList 增量 = 分支 + import + ViewModeSwitch 段增（≤30-50 行纪律）。
- 键盘全路径：分段控件四段方向键流转（ViewModeSwitch 既有面扩展）+ 视图内行动按钮 Tab 可达 + Esc 焦点回还（uiux §6.2 L410 新面板验收升级口径）。

### 3.4 EmptyState 接入与行动引导（EARS L204「空态必须接 EmptyState 体系并给行动引导」）

- 空态判据：本周新增+本周编辑+最近回顾+待办完成四计数全零（新库/零活动周）→ EmptyState 统一形态（四既有形态先例体例——iconNode 复用既有 icon-paths 零新增名（如 calendar/clock 族既有名施工轮核定）+ title「本周还没有动静」词族 + description 行动引导文案 + actions 两按钮）。
- 行动引导（零新逻辑——既有动作复用）：①「新建笔记」= createBlankNote 既有动作（ItemList 空态 :659 先例同款）；②「随机回顾」= pickRandomNote 既有动作（与计数区按钮同源——双入口原则）。
- 部分活动周（仅一计数非零）：零空态（计数卡照显非零项 + 零项弱化态——弱化=既有 text-faint 族零新样式面）。

### 3.5 EARS 技术映射（spec §9 C101 条款 L204）

| EARS 条款 | 技术映射 |
|---|---|
| When 进入周度回顾视图，系统必须展示本周新增/编辑/回顾计数+待办完成+随机回顾队列入口（数据源全既有：history/prefs.recent/random-review/todo-extract，只读聚合） | §3.2 数据源边界裁定表（listAll 时间戳周窗/prefs.recent 现状计数/random-review 既有动作/todo-extract 现状聚合——零新存储零新频道；history 深化候选登记）+ §3.3 WeeklyView 外提 + weekly-stats 聚合纯函数 |
| 空态必须接 EmptyState 体系并给行动引导 | §3.4 四计数全零判据 + EmptyState 统一形态 + 两既有动作引导（createBlankNote/pickRandomNote） |

### 3.6 受保护基线影响与明确不做

- 受保护面影响：item-list 族 4+4（viewMode 分支结构断言碰撞预检——CalendarView/DatabaseView 先例增项体例同款预检义务）；todo-extract/random-review 纯函数零改动（只读消费）；history 24（零触碰——深化候选登记非本批）；ipc-contract 59（零新频道）。
- 明确不做：零回顾时刻侧车/新存储面（EARS 零新存储纪律——周窗回顾/完成增量深化候选 batch 4+ 登记）；零 history per-note IPC 聚合（热点路径纪律——主侧 readdir 聚合面预登记）；零周自定义起点（周一起算固定——自定义周起始批 4+ 议题）；零图表/趋势渲染（计数卡文本面——可视化批 4+ 观察池）；零视图内编辑面（只读聚合定性 spec L159）。

## 4. C105 闪卡与间隔重复——施工序④

### 4.1 现状锚点

- 围栏拦截先例（实读）：ViewerEditor 头注 :13-15「components.pre 拦截 query info-string 围栏 → QueryBlock 组件替换渲染（块级隔离；零新 remark 插件零新 IPC 频道）」——C87 文内查询块 ```query 同族手法（本特性 ```srs 卡片围栏承载基线）；FENCE_RE 状态机副本族纪律（todo-extract.ts:38 `/^ {0,3}(`{3,}|~{3,})/` 同口径 + C109 序列化器围栏闭合纪律 iter-3 §9-3）。
- shared 纯函数双端同源先例（实读）：shared/related-notes.ts 头注「双端同源：main note:related IPC 与批 3 MCP get_related 同源消费（shared 纯函数零漂移——wiki-links/search-syntax 迁移先例 C49/C66）」；spec L122「shared/srs.ts（C105 SM-2 简化调度）」锁定。
- .kbmeta 侧车先例（实读）：SummaryService（.kbmeta/summaries 三重隔离头注 + 原子写/损坏隔离惯例）；uiux L376「独立文件先例：.kbmeta/history/、.kbmeta/templates/、siyuan-sync.json。新特性大数据量（SRS 记录）走独立文件，不塞 prefs」。
- 终态卡单面纪律（uiux L361 实读）：「复习会话：终态卡单面纪律直接适用（一卡一面、翻面即终态）；会话进度/连对数走状态栏披露（常驻指示位先例）」；SRS 三态色（spec L171）：「SRS 三态映射 --ok/--warn/--danger；状态双通道（文本+色点/图标）」。
- 复习视图落位（spec L160 实读）：「复习视图（闪卡）| 4 | 列表列视图模式或独立入口 | 视图切换+命令面板 | 终态卡单面；SRS 三态色」。

### 4.2 正文标记载体设计（OQ5 代理裁定实现面——标记语法锁定）

- **载体裁定（OQ5 代理裁定延续 + EARS L205 原文「标记载体=正文」）**：卡片标记 = 正文 ```srs 围栏块（零 front-matter 新键——OQ7 面零触发 §8.3；思源侧退化 = 明码文本围栏在思源呈现为代码块——优雅降级披露，OQ5「思源侧退化披露」原文兑现）。
- **标记语法（本文锁定面——设计师线/QA 同源）**：

```srs
问题面文本（可多行）
---
答案面文本（可多行）
```

- 围栏 info-string = `srs`（C87 query 围栏同族——components.pre 拦截判定面 `info === 'srs'`）；**两段式**：问题面/答案面以独立 `---` 分隔行分界（Anki basic 卡片语义——回忆练习承载）；**单段容错**：围栏内无 `---` 分隔 = 合法降级形态（整块 = 单段卡面，复习侧单段呈现 + 评分——零报错中断宽容族 C87 无效查询错误态对照登记：单段非无效仅降级）；空围栏 = 无效卡（解析跳过 + 计数披露词族——零崩溃）。
- **解析纯函数（shared/srs.ts）**：`parseSrsCards(body: string): SrsCardMark[]`——SrsCardMark = { ordinal: number（围栏文档序 0 起）; question: string; answer: string | null（单段降级 null）; raw: string }；FENCE_RE 同口径状态机（围栏内零嵌套 srs 判定——围栏不闭合容错：未闭合围栏至文档尾 = 整段卡面宽容登记）。
- **cardId 设计与调和纪律**：cardId = `` `${noteId}#${ordinal}` ``（ordinal = srs 围栏文档序）；**调和规则（写期执行）**：笔记扫描解析 ordinal 集 → srs.json 中该笔记 entry 的 ordinal ∉ 当前集 → **写期 prune**（卡片移除语义——标记删除/移动 = 旧卡 prune + 新 ordinal 新卡零进度）；诚实披露登记：标记移动 = 进度丢失面（首版范围纪律——卡片编辑期不做 EARS 原文；升级路径 = 内容哈希 cardId 稳定面批 4+ 登记）；新 ordinal = 新卡缺省排期（nextDue = 今日——新卡即日入队 Anki 语义）。
- **回收站协同**：getDue 队列面 = 仅活跃笔记（回收站笔记零入队——裁定登记；srs.json entry 不主动 prune（还原笔记卡片恢复语义——调和面天然承载））。

### 4.3 SM-2 简化调度（shared/srs.ts 纯函数——双端同源纪律 C94 先例族）

- **三档评分映射（EARS L205「三档评分」锁定）**：

| 档 | grade 值 | 语义 | SM-2 映射（简化裁定） |
|---|---|---|---|
| 不知道 | 'again' | 未回忆/错误 | q=1 → lapse：repetitions=0、interval=1、lapses++、EF 不变（经典 SM-2 q<3 纪律） |
| 模糊 | 'hard' | 回忆困难 | q=3 → 通过：repetitions++、EF' = EF + (0.1 − (5−3)×(0.08+(5−3)×0.02)) = EF − 0.14（经典公式直读）、floor 1.3 |
| 知道 | 'good' | 顺利回忆 | q=5 → 通过：repetitions++、EF' = EF + 0.1（经典公式 q=5 项）、cap 3.0（简化裁定登记——防无限增长）、floor 1.3 |

- **间隔公式（经典 SM-2 直读）**：q≥3 时 repetitions===1 → interval=1 日；repetitions===2 → interval=6 日；else → interval = round(prevInterval × EF)；nextDue = 今日 + interval 日（本地日期语义——与周窗算术同族时区纪律）。
- **纯函数面**：`scheduleCard(prev: SrsCardState, grade: SrsGrade, todayISO: string): SrsCardState`（确定性零 IO 零 Date.now 依赖——todayISO 注入；node 单测桌面推演镜像脚本纪律 §0.4-⑧建件前排期算术推演）；`filterDueCards(cards: SrsCardView[], todayISO: string, limit: number): SrsDueCard[]`（nextDue ≤ 今日 + 排序 (nextDue asc, noteId asc) + limit 截断 SRS_DUE_MAX 缺省 200——constants 追加段登记）。
- **三端同源声明**：shared/srs.ts = main SrsService（评分调度）+ MCP list_due_cards（队列过滤）+ 渲染层 ReviewView（队列消费/呈现）三端同源消费面（C49/C66/C94 纯函数同源纪律先例——EARS L205「SM-2 简化调度（shared 纯函数）」原文兑现；零漂移 oracle 等价断言面 §4.7）。

### 4.4 .kbmeta/srs.json 进度侧车（SRS_VERSION=1——L92 红线三件套）

- **结构（spec L128「SRS_VERSION=1；卡片标记在正文、进度在侧车」兑现）**：

```ts
// shared/srs.ts 模块本地类型（RelatedItem 同族落位——types.ts 零触或再导出施工轮择一登记）
export interface SrsCardState {
  noteId: string; ordinal: number;
  repetitions: number;      // 学习次数（SM-2 reps）
  easeFactor: number;       // EF（缺省 2.5——经典初值）
  interval: number;         // 当前间隔日数（缺省 0）
  nextDue: string;          // ISO 日期（yyyy-MM-dd 本地语义）
  lastGrade: SrsGrade | null;
  lastReviewed: string | null; // ISO 日期
  lapses: number;           // 遗忘次数
}
export interface SrsFile { version: 1; cards: Record<string, SrsCardState> } // key = cardId
```

- **core/srs-service.ts 新服务（SummaryService 先例体例）**：构造 kbRoot+safeFs；load（JSON 解析失败/顶层非对象/版本不符 → 隔离 *.corrupt-<ts> + 空态降级——prefs-service/sync-store 隔离惯例族 L92「原子写+损坏隔离+服务独占写」三件套直读）；persist（原子写 tmp+rename——config-store writeConfigText 同族手法）；grade（cardId 校验存在性 NotFoundError 中文信封族 → scheduleCard → persist）；getDue（filterDueCards 只读——活跃笔记过滤面 §4.2）；reconcile（ordinal 调和写期执行 §4.2）。
- **写权限纪律**：main 独占写（SrsService main 装配单例）；MCP 侧只读 getDue（bin.ts 装配 SrsService 只读面——summaries「写面仍 main 独占」先例 :22-23 同款口径）；三重隔离自动成立（.kbmeta 对 watcher/索引/MCP listAll 天然不可见——summaries 头注 :12-14 同构；srs.json 零笔记写入零 noteFingerprint 触达——思源同步零影响）。

### 4.5 复习视图与会话设计（ListViewMode += 'review' + 终态卡单面纪律）

- **视图落位裁定**：列表列视图模式第四段（ListViewMode += 'review'——与 C101 'weekly' 同族值域扩展零 bump；ReviewView.tsx 分支体外提 CalendarView 先例体例；ViewModeSwitch 五段现状——**窄窗防御升级登记**：四段（C101 后）+ review = 五段 960px flex-wrap 双行防御走查面 + accent 配额纪律）。
- **ReviewSession 状态机（lib/review-session.ts 信号源——ADR-003 第一档）**：态 = idle（队列拉取中/空）→ cardFront（卡面呈现——问题面）→ cardBack（翻面——答案面）→ graded（评分即调度下一卡）→ sessionDone（队列尽终态面）；**终态卡单面纪律（uiux L361 原文）**：一卡一面、翻面即终态、评分直下卡零复现（已评分卡零回炉——队列 exhausted 语义）。
- **会话交互**：srs:due 今日队列拉取（首卡即显）→ 卡面（问题面文本——markdown 渲染面 react-markdown 既有管线 per-card 调用）→「显示答案」按钮/空格键（翻面）→ 答案面 + 三档评分按钮组（不知道/模糊/知道——--danger/--warn/--ok 映射 spec L171 + 色点文本双通道纪律）→ srs:grade（评分保存）→ 下一卡；会话进度状态栏披露（n/total + 连对数——常驻指示位先例 uiux L361；连对数 = 会话态计数零持久化）。
- **EmptyState 接入**：零队列今日（无到期卡）→ EmptyState 形态（iconNode 既有名 + title「今天没有要复习的卡片」词族 + 行动引导：「去标记卡片」引导文案（正文 ```srs 标记词族说明——零新逻辑）+ 其他视图切换按钮）。
- **加密笔记卡片协同面（C106 交互诚实登记）**：队列 entry = 进度面（cardId/noteId/nextDue——srs.json 明文侧车可读）；卡面文本 = 笔记正文解析——加密笔记锁定态 = 卡面不可读（note:read EncryptedError 'locked'）→ 复习会话该卡 = 解锁引导面（NoteKeyDialog unlock 模式入口 + 披露「笔记已加密——解锁后复习」词族）；MCP list_due_cards 卡面文本 null + 加密披露（§4.7/§5.6 边界文案）。
- 键盘全路径：翻面（空格/Enter）+ 评分（1/2/3 键位候选——施工轮注册表冲突预检义务：shortcuts 131 零弱化 + 键位族避让）+ Esc 会话退出（确认框面？——裁定：Esc = 会话中止回 idle 零确认（评分已落盘语义——未评分卡零写）+ 焦点回还）。

### 4.6 srs:due / srs:grade 频道设计（spec L105）

| 频道 | 向 | 载荷 | 语义 |
|---|---|---|---|
| srs:due（invoke） | renderer→main | in: { limit?: number }；out: IpcResult<{ due: SrsDueCard[]; total: number; generatedAt: string }> | 今日队列拉取——SrsService.getDue 只读（filterDueCards 同源面；limit 缺省 SRS_DUE_MAX；total = 全量到期数截断前口径——C76 截断披露先例语义）；SrsDueCard = { cardId, noteId, noteTitle, questionExcerpt（问题面前 120 字符——列表预载面）, nextDue, interval, repetitions, lapses } |
| srs:grade（invoke） | renderer→main | in: { cardId: string; grade: 'again'\|'hard'\|'good' }；out: IpcResult<{ cardId, nextDue, interval, repetitions, dueRemaining }> | 评分保存——NotFoundError（cardId 不存在中文信封族）/ VALIDATION（grade 值域）；dueRemaining = 评分后今日剩余队列数（状态栏披露面数据源） |

- 零推送频道（两枚皆 invoke——队列拉取/评分保存请求-应答面；§0.1 推送零新增声明兑现）。
- KbApi 面：srsDue/srsGrade（invoke 白名单）；preload 白名单 += 两枚（ipc-contract 通用断言自动入网 + 专属受控登记 C75 先例形态）。

### 4.7 MCP list_due_cards（只读第 18 工具——server.ts 装配面）

```ts
name: 'list_due_cards'
inputSchema: { limit: z.number().int().min(1).max(200).optional() }
handler: ctx.srs 缺席 → isError 披露「SRS 服务不可用」（ToolContext 可选键缺席容错披露先例 §1.2 get_summaries 同款）
  → getDue(limit ?? SRS_DUE_MAX) 只读 → textResult({ due: [...], total, generatedAt })
```

- ToolContext += `srs?: SrsService`（server.ts:31-44 只增可选——坑 #12 可选键条件增纪律 iter-4 §9-5 先例；bin.ts 恒装配 new SrsService(opts.root, safeFs)——SummaryService 装配同款）；MCP 进程零写面（grade 零暴露——写面 main 独占纪律 §4.4）。
- **卡面文本边界**：list_due_cards 输出 = 进度面字段（cardId/noteId/noteTitle/nextDue/interval/repetitions/lapses）+ questionExcerpt 仅活跃非加密笔记正文解析面（加密笔记 = null + encrypted 披露字段——§5.6 边界文案同源；笔记标题面 = listAll 占位词族「加密笔记」加密行）。
- **oracle 等价断言（C94 先例族 §1.5 体例）**：同夹具下 MCP list_due_cards 输出与桌面 srs:due 输出全等（同 SrsService 同 filterDueCards——shared 纯函数同源机器可验证闭合）；加密笔记披露字段双端一致。
- 契约同步面：mcp-tools.test 17 钉 → 18（L93-94「注册全部 17 个工具」toBe(17)——**钉碰撞模板第五实例候选预登记**：钉消息随批同步条款「spec §5：工具数 14→17（批 3）→18（批 4）」L120 自证 + iter-1 受控①先例体例）；README 工具表 17→18 行（L70-90 当轮实核——list_due_cards 读行列增补 + 说明「今日复习队列（SRS 到期卡片）」词族）。

### 4.8 EARS 技术映射（spec §9 C105 条款 L205）

| EARS 条款 | 技术映射 |
|---|---|
| When 用户在正文标记卡片，系统必须解析为 SRS 卡片（标记载体=正文，OQ5 代理裁定；进度落 .kbmeta/srs.json） | §4.2 ```srs 围栏载体（C87 components.pre 拦截先例族）+ parseSrsCards 纯函数 + §4.4 srs.json 侧车（SRS_VERSION=1 三件套——L92 红线）；front-matter 零新键（OQ7 §8.3） |
| When 用户评分（三档），SM-2 简化调度（shared 纯函数）必须更新排期并进今日队列 | §4.3 三档映射 + scheduleCard/filterDueCards 纯函数（三端同源 C94 先例族）+ §4.6 srs:grade → srs:due 队列面 |
| 复习会话必须适用终态卡单面纪律、进度走状态栏披露 | §4.5 ReviewSession 状态机（一卡一面翻面即终态评分直下卡零复现）+ 状态栏进度/连对数披露（常驻指示位先例） |
| 首版范围锁定：笔记级卡片+三档评分+每日队列，不做媒体卡/牌组管理/卡片编辑期 | §4.2-§4.5 范围锁定（笔记级 = noteId#ordinal 卡片面；媒体卡/牌组/编辑期零面——「生成卡片」命令 = batch 4+ 候选登记 §6.7）；list_due_cards 只读工具（17→18）§4.7 |

### 4.9 受保护基线影响与明确不做

- 受保护面影响：mcp-tools 56（17 钉→18 受控 + 新工具 describe 族只增不改）；note-service 30（零触碰——srs 面零笔记写入；标记笔记 = 普通笔记）；siyuan 族 192（零触碰——标记笔记普通同步：```srs 围栏思源侧明文代码块退化呈现零排除零披露新义务——OQ5 退化披露语义）；shortcuts 131（评分键位候选施工轮冲突预检义务零弱化）；item-list 族 4+4（viewMode 分支碰撞预检——C101 同族义务）；ipc-contract 59（两新频道通用断言 + 专属登记）。
- 明确不做：零媒体卡/牌组管理/卡片编辑期（EARS 原文范围锁定）；零「生成卡片」自动抽取命令（uiux L362 提案面——batch 4+ 候选登记 §6.7；EARS 首版范围优先）；零卡片内容哈希 cardId（ordinal 首版 + 升级路径登记 §4.2）；零 MCP 侧评分写工具（写面 main 独占——list_due_cards 只读纪律）；零队列持久化（会话态——nextDue 侧车即队列事实源零冗余存储）；零跨设备进度同步（单机自洽 OQ5 原文——侧车在库内随库走零云面）。

## 5. C106 笔记加密（单篇级）——施工序⑤

### 5.1 现状锚点

- 写路径受保护基线（实读）：note-service.ts 328 行——create L89（原子写）/read L108/readWithMtime L114-118（mtime 乐观锁基准）/update L127-130（baseMtimeMs 失配 → ConflictError）；note-service 30 例受保护（EARS L206「受保护基线 30 例零弱化」原文）。
- safeStorage 先例（实读）：ai-key-store.ts 124 行——userData/ai-secret.enc 专档 + 四纪律（原子写 tmp+rename/损坏隔离 *.corrupt-<ts>/降级会话内存披露/对比披露）+ isEncryptionAvailable 降级面（OQ4 终裁 §8 在册）；「真实密钥只存在于主进程内存与磁盘，永不回渲染层」口径（config-store 思源 Token 脱敏先例同族）。
- 同步范围供给（实读）：siyuan-sync-engine.ts:820-831——`notes = await deps.notes.listAll()` 本地清单供给 + activeIds/noteTitles 组装；PlanNotebook.encrypted L49（**思源侧笔记本加密态既有字段**——「已加密：本期不支持（界面置灰），计划器不读取其中文档」）；S4 closed 先例 L46-47（「已关闭：不在索引中，其中文档查不到——不算悬挂、不触发删除」——**范围外不触发删除护栏语义先例**，C106 排除语义同构承载）；noteFingerprint L132-143 七字段。
- 徽标先例（实读）：ItemList.tsx:359 `isNoteLocked(locks, note.meta.id) && <span className="badge badge-lock">已锁定</span>`——badge-lock 文本徽标族（C106 锁态徽标同构承载零新图标面）。
- node:crypto 能力面（architecture §1.1 在册）：「Tray/safeStorage/node:crypto/MediaRecorder 均为内置能力」——AES-256-GCM/scryptSync/randomBytes 零依赖红线直读。

### 5.2 密钥管理裁定（Phase 2 锁定面——会话内存主案 + safeStorage 升级路径登记）

- **裁定：会话内存主案（main/note-key-store.ts Map<noteId, key>——进程生命周期零磁盘面）；safeStorage 持久化首版不落地（升级路径 batch 4+ ADR 候选登记）**。EARS L206 原文「密钥不落明文盘（会话内存或 safeStorage，Phase 2 设计锁定）」双候选合法——本文锁定会话内存。理由五条：
  1. **最小磁盘面**：零新文件零损坏隔离面零跨账户面——「密钥不落明文盘」红线最稳满足（safeStorage 密文面虽合法仍存「密文落盘 + .bak 副本 + DPAPI 跨用户」三面——ai-key-store 四纪律成本面全数引入）；
  2. **语义对比**：ai-key-store 复用面 = 单长命密钥语义（AI apiKey 一值一党）；笔记密钥 = per-noteId 多密钥注册表（enc-keys.json 新结构面 + 逐密钥损坏隔离语义）——首版单篇级低频操作下成本收益不成比例；
  3. **重启代价可接受**：重启后加密笔记 = 锁定态（需重输密钥）——诚实披露面（锁定态徽标 + 解锁浮层既有设计天然承载）；首版单篇级使用频率下重输成本低于持久化面复杂度；
  4. **跨用户面更安全**：会话密钥 = 进程内存（零跨用户账户面）——优于 safeStorage DPAPI per-user 绑定面（ai-key-store §8 诚实登记同构：多用户机器他账户读不到 = 安全属性）；
  5. **升级路径在册**：用户要求免重输 → safeStorage per-note 密钥注册表（userData/enc-keys.json——ai-key-store 四纪律同族：原子写/损坏隔离/独占写/降级披露）= batch 4+ ADR 候选（§13 ADR-007 备选面承载）。
- **密钥派生（用户口令模型）**：加密时用户输入口令（一次性输入——spec L106「密钥一次性输入→会话密钥」原文）→ key = scryptSync(passphrase, salt, 32)（node:crypto 内置；salt = randomBytes(16) 随机存文件头明文——非敏感面；N=16384 缺省参数登记施工轮可调）；口令强度 = 暴力抵抗边界诚实披露（加密对话框披露文案词族）；**不可恢复性披露硬闸**：口令丢失 = 笔记永久不可恢复（零后门——设计登记；加密确认动作硬闸文案「密钥丢失将无法恢复此笔记」词族设计师线定稿）。随机密钥生成展示一次案否决理由：用户须将密钥存于明文面（违背「密钥不落明文盘」精神——登记否决）。
- **会话密钥生命周期**：encrypt 成功 = 注册；unlock 成功 = 注册；decrypt（文件级）成功 = 删除（明文笔记零密钥驻留——状态一致性）；应用退出 = 零出（内存面天然——before-quit 链零触碰）。scryptSync 主进程同步调用 ~100ms 级单发面（坑 #7 取消语义邻接登记：单次操作低频面可接受——异步化升级路径登记非首版）。
- 渲染层零密钥材料纪律：口令输入 = NoteKeyDialog 组件本地态 → IPC 一次性载荷（note:encrypt/note:decrypt payload.passphrase——传输面即弃；ai:ask apiKey 传输面先例 :305-310 同构「IPC 传输面字段仅」语义）；会话密钥永驻 main 进程内存（渲染层零真实值——hasKey 类布尔披露面零需要：锁定态 = Note.encrypted + note:read EncryptedError 数据面天然承载）。

### 5.3 文件形态与密码学面（core/note-crypto.ts 新模块——node:crypto 零依赖）

- **整文件密文格式（spec L136「整文件 AES-256-GCM 密文（格式细节 Phase 2 设计，OQ7 复核）」——本文格式锁定）**：

```
行1（哨兵行·明文）: %%kb-enc:v1%%
行2（载荷·单行 base64）: <base64( salt(16B) ‖ iv(12B) ‖ authTag(16B) ‖ ciphertext )>
```

- 哨兵行 = 锁定态检测面（isEncryptedFile：首行正则 `^%%kb-enc:v1%%$` 判定——listAll/read/watcher 刷新链零 front-matter 解析依赖）；版本段 v1（未来格式演进判别面——版本不符 = 分类披露「不支持的加密版本」§5.6）；**明文面仅哨兵行 + base64 载荷行**——front-matter/title/tags/正文全数密文内（零明文元数据泄漏——零知识边界：锁定态应用自身亦不知标题，§5.5 占位词族裁定承载）。
- **API 面（node:crypto 内置零依赖）**：encryptNote(plainContent, passphrase) → { fileContent, salt }（scryptSync 派生 + createCipheriv('aes-256-gcm', key, iv) + getAuthTag + 拼装）；decryptNote(fileContent, passphrase) → plainContent（解析 + scryptSync + createDecipheriv + setAuthTag + final——authTag 校验失败 = 错误口令分类）；全纯函数面（salt/iv 随机注入参数化——node 单测回环算术推演 §0.4-⑧建件前执行）。
- **解密失败分类披露（EARS L206「If 解密失败，系统必须分类披露错误」）**：三分类——①错误口令（authTag 校验失败——最高频面：「密钥不正确」词族）；②密文损坏（base64 解析失败/载荷长度不足/iv-tag 越界——「密文数据损坏」词族）；③版本不支持（哨兵版本段 ≠ 1——「不支持的加密版本」词族）；分类错误信封（note-crypto 错误族 → ipc-handlers 映射 IpcResult error code + 中文 message 词族）；**零内容丢失纪律**：失败读/失败解密零写面（密文文件零触达——解密失败不落任何半成品）。

### 5.4 NoteService 写路径钩子（受保护基线 30 例零弱化——可选依赖面）

- **钩子设计（spec L122「NoteService 加密钩子（C106，挂既有写路径）」兑现）**：NoteService 构造可选依赖 += noteCrypto/keyStore 注入面（**坑 #12 可选键条件增纪律 iter-4 §9-5 先例——键缺失 = 现状零回归**：无注入面时零加密行为既有 30 例全绿）；三读写面钩子：
  1. **read 面**：读文件 → isEncryptedFile 哨兵判定 → 命中：keyStore.get(id) 会话密钥在 → note-crypto.decryptNote 透明解密（body/front-matter 还原——渲染层零感知既有 Note 形态）；密钥缺 → **EncryptedNoteError('locked')** 分类错误（UI 路由解锁浮层 §5.5）；
  2. **update 面**：写前检测文件当前态哨兵 → 命中：密钥在 → 明文 patch 序列化后 note-crypto.encryptNote 再加密原子写（**再加密语义 = 编辑透明承载**——用户无感编辑加密笔记；mtime 乐观锁既有链零触碰：加密写仍走 readWithMtime 基准比对）；密钥缺 → EncryptedNoteError('locked')（锁定态零写——解锁前置）；
  3. **listAll 面**：逐篇读哨兵判定 → 加密行 = **占位 Note**（meta.title = 「加密笔记」占位词族 + Note.encrypted = true + body = '' + createdAt/updatedAt = 文件 mtime 派生面——密文内真时间戳不可读诚实登记）；零 front-matter 解析触达（哨兵行先判——解析链零触发）。
- **Note 类型面扩展**：Note += `encrypted?: boolean`（**Note 层运行时派生面**——meta(FrontMatter)/body 同级可选键零键增量；零 front-matter 持久化键——OQ7 零触发 §8.3；MCP 序列化面 encrypted 标志携带 additive）。
- create 面零加密语义（新笔记 = 明文——加密 = 既有笔记显式动作；VALIDATION：对已加密笔记再加密 = 拒绝「笔记已加密——请先解密或经解密面处理」词族（密钥轮换 = batch 4+ 登记范围控制））。
- 既有链协同零触碰面：原子写 tmp+rename/mtime 乐观锁/路径穿越防护三纪律全量沿用（spec L212 写入三纪律）；draft-guard/保存链既有面零改动（加密笔记编辑 = 解锁态透明链）；watcher kb:changed 泵天然承载（加密写/解密写均触发刷新——listAll 哨兵面 list 行徽标更新）。

### 5.5 note:encrypt / note:decrypt 频道与 UI 面（spec L106 + L161）

| 频道 | 向 | 载荷 | 语义 |
|---|---|---|---|
| note:encrypt（invoke） | renderer→main | in: { noteId: string; passphrase: string }；out: IpcResult<{ noteId: string }> | 加密动作——read 明文面（note-service read 既有链）→ encryptNote → 原子写密文 → 会话密钥注册 → 受理信封；VALIDATION（noteId 不存在 NotFoundError 族/已加密拒绝/口令空）；**加密后本会话仍可读**（会话密钥保留语义——锁定态 = 密文且无会话密钥；重启后锁定诚实披露） |
| note:decrypt（invoke） | renderer→main | in: { noteId: string; passphrase: string; mode?: 'unlock'\|'decrypt' }；out: IpcResult<{ noteId: string }> | mode 缺省 'unlock'（默认）= 密钥校验（authTag 试验）+ 会话密钥注册 + 受理信封——**文件保持密文**（正文经 note:read 重读透明解密面可达）；mode='decrypt' = 文件级解密落盘（原子写明文——front-matter+body 原始字节还原零内容丢失；会话密钥删除）；幂等面：unlock 密钥已在 = 成功 no-op（ai:cancel 幂等先例族）；VALIDATION（明文笔记 decrypt 模式拒绝「笔记未加密」词族） |

- **正文获取面（unlock 后）**：note:read 重读（既有频道——会话密钥注册后透明解密面可达零新返回载荷）；渲染层 unlock 成功 → selectNote 重读链既有面直用。
- **NoteKeyDialog.tsx 新模态（lib/note-key-dialog.ts 信号源——clip-dialog.ts 105 行先例同族 C-19 裁定承接）**：三态一对话框（mode: 'encrypt'|'unlock'|'decrypt'）——encrypt 态 = 口令输入 + 确认口令复输 + **不可恢复性披露硬闸文案**（§5.2）+ 口令强度披露词族；unlock 态 = 口令输入 + 锁定披露（「笔记已加密——输入密钥解锁（本会话有效）」）；decrypt 态 = 口令输入 + 明文落盘确认（「解密后笔记将以明文保存」）；任务锁语义（密钥处理中不关——decrypting 面 importDialog 锁定族先例）；Esc = 取消/关（零写面语义）。
- **overlayOpen 20 → 21 + Esc 序表插位**：noteKeyDialog 入名单（模态族）——**四处同步义务**（shortcut-table.ts 体例 :57-65 先例）：①序表注释增行（插位 = **clipDialog 之后 lightbox 之前**——工具对话框族段末新插位同族：importDialog → clipDialog → noteKeyDialog → lightbox）；②closeTopLayer 实现插位；③App.tsx overlayOpen 名单增项（isNoteKeyDialogOpen() 信号源消费）；④DESIGN §11 序表摘录编排者侧同步；**shortcuts.test overlayOpen 计数钉 toBe(20) → toBe(21) 受控**（钉碰撞模板第五实例候选——iter-4 clipDialog 19→20 第四实例先例体例；预裁决最小 diff 零二轮待批机制承接）。
- **入口面（D8 topbar 零新增纪律）**：①加密入口 = 阅读区动作行「加密」按钮（note.attributes/note.related 按钮同族先例——ViewerEditor 动作行非 topbar）；②解密/解锁入口 = 锁定态自动面（密文笔记 read → EncryptedError → 阅读区锁定态呈现 + 解锁浮层按钮——spec L161「阅读区徽标+解锁浮层/自动」原文兑现）；③列表徽标 = badge-lock 族「已加密」文本徽标（ItemList.tsx:359 已锁定徽标同构——encrypted 行渲染；零新图标密度纪律）；④零 palette 动作（低频敏感操作面——动作行+自动浮层承载；§6.7 预算盘点登记）。
- 编辑态锁定面：MarkdownEditor 密文笔记锁定态 = 只读呈现 + 解锁引导（编辑前置解锁——note:update EncryptedError 零写面路由）；草稿态协同（draft-guard 既有面零触碰——锁定笔记零草稿语义）。

### 5.6 思源同步排除与外部边界披露（OQ6 代理裁定实现面——受保护基线零弱化）

- **同步排除三件套（设计核心面）**：
  1. **范围排除**：siyuan-sync-engine.ts:820-831 listAll 供给面增过滤（encrypted 笔记剔除出本地清单——`notes.filter(n => !n.encrypted)` 语义面；skip 计数与理由词族「笔记已加密，已排除出同步范围」披露——planner skip reason 既有族 :378/:407 同构）；
  2. **删除护栏范围外语义（S4 closed 先例 :46-47 同构承载）**：加密笔记的思源侧文档（既有同步记录 docId 映射）**不算悬挂、不触发删除**——planner 删除决定面以「范围外集合」豁免（encryptedIds 集入 planner 上下文——零删除触发纪律直读 closed 先例口径）；
  3. **同步记录零删除完整性（OQ6 约束「同步记录完整性」兑现）**：siyuan-sync-store 记录（docId↔noteId 映射）零删除零变更（加密期记录存续）；**解密恢复一致性验证**：解密 = 原始字节还原 → noteFingerprint 七字段（title/tags/type/url/summary/createdAt/normalizeBody——:132-143 当轮实读零变化）与记录指纹全等 → 下次同步 skip 零误推送（P0-04 零写入语义同款）；加密期零推送（范围排除天然）。
- **受保护基线影响（siyuan 族 192 零弱化）**：engine 过滤面 + planner 范围外语义 = **受控增项**（既有 192 例零弱化——新行为新例登记：engine 排除例/planner 护栏例/记录完整性例归 QA 面 §12）；PlanNotebook.encrypted（思源侧笔记本加密）既有语义零触碰（本地笔记加密 = 新面——两「加密」语义分立诚实登记：思源侧笔记本加密 = 引擎不读取；本地笔记加密 = 范围排除）。
- **密文外部工具/MCP 不可读边界（EARS L206 原文「边界披露文案」）**：
  - MCP get_note(encryptedId)：MCP 进程 NoteService 零密钥面（会话密钥 = 应用 main 进程内存——architecture §1.5 保证 3 隔离边界天然不可达）→ read EncryptedNoteError → tools guard 捕获 → isError「笔记已加密，密文对外部工具不可读」词族；
  - MCP list_notes：加密行 = 占位 Note（title「加密笔记」+ encrypted=true——§5.4 listAll 面同源）；
  - MCP search_knowledge：加密笔记 body='' 零命中（自然面——密文不可检索诚实边界披露：视图/文档级披露文案登记「加密笔记不参与检索」词族）；
  - 思源侧：加密笔记零同步零密文泄漏（思源侧零痕迹——范围排除面天然；**诚实登记**：加密前已同步的历史文档在思源侧存续至用户手动处理——排除语义 = 后续零同步非远端删除，OQ6 裁定面登记）。
- **索引/摘要/备份自然面登记**：检索索引 buildAll 加密行 body='' 零命中（自然面）；摘要调度器 body='' → summary null 天然零命中面（零改动）；备份白名单 = kbRoot 库内面——密文文件忠实副本语义（备份含密文零明文泄漏；userData 密钥面零磁盘天然零备份涉及）；回收站移动 = 文件面移动零密码学面（密文随迁还原密文——自然面登记）。

### 5.7 EARS 技术映射（spec §9 C106 条款 L206）

| EARS 条款 | 技术映射 |
|---|---|
| When 用户加密单篇笔记，系统必须经 node:crypto AES-256-GCM 整文件加密、密钥不落明文盘（会话内存或 safeStorage，Phase 2 设计锁定） | §5.2 裁定锁定会话内存主案（五理由 + safeStorage 升级路径 ADR-007 候选）+ §5.3 note-crypto AES-256-GCM/scryptSync 零依赖 + §5.4 NoteService 钩子（note:encrypt 频道 §5.5） |
| While 加密笔记存在，系统必须将其排除出思源同步范围并在锁定时明示披露 | §5.6 排除三件套（范围排除 + S4 范围外删除护栏 + 记录完整性）+ 锁态明示披露三层（列表 badge「已加密」/阅读区锁定态+解锁浮层/状态栏与 MCP 边界文案） |
| 密文对外部工具/MCP 不可读（边界披露文案） | §5.6 MCP 四面边界（get_note isError 词族/list_notes 占位/search 零命中/隔离边界天然不可达）+ 诚实登记（历史文档存续面/不可检索面） |
| 加密/解密必须挂既有 NoteService 写路径钩子（受保护基线 30 例零弱化） | §5.4 钩子可选依赖面（坑 #12 纪律——键缺失现状零回归）+ 三读写面钩子（read 透明解密/update 再加密/listAll 占位）+ 既有三纪律零触碰 + 30 例零弱化自证面 |
| If 解密失败，系统必须分类披露错误 | §5.3 三分类（错误口令/密文损坏/版本不支持）+ 分类错误信封词族 + 零内容丢失纪律（失败零写面） |
| 首版仅单篇级（工作量缓解裁定） | 全文范围锁定（零笔记本级/零库级/零密钥轮换——batch 4+ 登记；prd L240 缓解裁定承接 OPEN-DECISIONS L17） |

### 5.8 受保护基线影响与明确不做

- 受保护面影响：note-service 30（钩子可选依赖受控增项——零弱化 + 新行为新例登记）；siyuan 族 192（engine 过滤 + planner 护栏受控增项——零弱化 + 新例登记）；shortcuts 131（overlayOpen 钉 20→21 受控——四处同步义务）；ipc-contract 59（两新频道通用断言 + 专属登记）；draft-guard 8（锁定笔记零草稿语义零触碰）。
- 明确不做：零笔记本级/库级加密（首版单篇级 EARS 原文——prd L240 缓解裁定）；零密钥轮换面（再加密拒绝——batch 4+ 登记）；零 safeStorage 持久化首版（§5.2 裁定——升级路径 ADR-007 候选）；零远端删除语义（排除非删除——历史文档存续诚实登记）；零口令重置/找回面（零后门——不可恢复性披露硬闸）；零渲染层密钥面（全 main 侧——渲染层零密钥材料）；零异步 scrypt 首版（同步单发面登记）；零密文格式多版本并存（v1 单版本——版本判别面预留演进）。

## 6. 议题裁定建议（七节——建议+理由；裁定权=编排者）

### 6.1 议题①：P1-1 修复轮落位（rig-0.19.0 受理→批 4 修复轮候选）

- **在册现状**：DECISION-LOG L48④——「P1-1 受理→批 4 修复轮候选（C96 自定义指令输入变换态自关——双路径复现+根因假设 selection-ai.ts L195-198 dismiss 自关域×autoFocus 选区上下文接管；摘要/扩写/翻译/替换确认不受影响；落位=Phase 2 设计面建议+Phase 3 施工序裁定，候选：C100 前置治理搭载 iter-1g 或迭代缓冲）」。
- **根因面实读核验（本轮 selection-ai.ts L190-204 亲读）**：dismissSelectionMenuIfCollapsed（:195-198）= 「仅菜单/自定义输入态自关；处理中/结果态零干预」——phase==='custom'（自定义指令输入态）在选区塌缩事件下与 menu 态同域自关；autoFocus 输入框接管焦点 → 宿主选区塌缩 → dismiss 触发 → 输入中菜单自关（变换态自关根因假设与源码语义吻合）。
- **修复面最小设计建议（零新机制）**：dismiss 自关域判定修正——**custom 态焦点保持守卫**：dismissSelectionMenuIfCollapsed 内 phase==='custom' 分支增「自定义输入框持焦判定」（document.activeElement === 输入框引用 或 输入态标志位）→ 持焦时跳过自关（塌缩源于焦点接管非用户清除选区——语义修正）；menu 态既有自关语义零触碰（摘要/扩写/翻译/替换确认不受影响面保持——L48 在册口径）；修复体量 ~10-20 行（selection-ai.ts 单点 + lib 测试面登记）。
- **落位建议：C100 前置治理搭载 iter-1g（第一候选）**——理由三条：①C100 迭代 = 渲染性能面（ItemList/ViewerEditor/lib 新模块）与 selection-ai 修复面**文件零重叠**（搭载零冲突）；②装机版质量闸前置（v0.20.0 唯一装机授权面——P1 修复先于五特性交付面，rig 复走查即带修复态）；③备选 = 任一迭代缓冲（C101/C105 面同样零重叠——成本近零非阻塞同族 C-17 搭载口径）。裁定权归编排者（任务书面「落位=Phase 3 施工序裁定」承接）。

### 6.2 议题②：P2 收敛轮清单裁定输入（rig-0.19.0 P2 七项→批 4 收敛轮候选）

- **在册现状**：DECISION-LOG L48④「P2 七项→批 4 收敛轮候选清单（P2-1 MCP 分区头 sectionVisible 严格相等失配 SettingsDialog.tsx L863 vs settings-search.ts L34-39——可见 UX 缺陷优先/P2-3 LinkCollector 旁路钮 title 缺席 DESIGN §4.5 小修优先/P2-2 clip.open 词族七 vs 八枚口径差/P2-4 snippet 标题行 '#' heading 记号残留 C-17 四族边界治理扩展候选/P2-5 设置宽 620 vs DESIGN §1.8 480 内部失配无动作登记/P2-7 动作行 17 钮 vs 19 枚计数口径差无动作）」。
- **本设计输入（建议+理由）**：
  - **P2-1（优先收敛轮候选）**：sectionVisible 严格相等失配 = 可见 UX 缺陷（MCP 分区头显隐判定失配）——修复归属建议 = 批 4 收敛轮（迭代缓冲搭载）；受控面登记 = settings-search 11 例（判定口径修正受控）+ SettingsDialog 面；修复体量小（严格相等→包含判定或口径对齐——施工轮根因核定）。
  - **P2-3（优先收敛轮候选）**：LinkCollector 旁路钮 title 缺席 = DESIGN §4.5 小修（a11y title 属性一行面）——归属建议 = 收敛轮零成本搭载。
  - **P2-4（C-17 四族边界治理扩展候选）**：snippet 标题行 '#' heading 记号残留 = stripSnippetMarks 清洗族扩展（heading 记号剥离一支）——建议 = 收敛轮小型搭载（preview-text 面 ~10 行 + preview-text 21 受控增项）或 batch 4+ 登记（治理优先级归编排者）。
  - **P2-2/P2-5/P2-7**：口径差/内部失配无动作面——建议 = 零动作登记延续（L48 在册口径；若编排者治理轮统一裁定则随轮处置）。
- **收敛轮载体建议**：iter 缓冲（五特性任一世代替后段——C101/C105 迭代面重叠度最低）或编排者独立治理小搭载（iter-3g 先例体例——批 3 首个全净迭代零停线零受控形态）。

### 6.3 议题③：D2 五项（C102 收集窗 UX 终裁建议输入——设计师线协同）

- **在册现状**：DECISION-LOG L47⑧ D2 裁定在册——「结构参数按 system-design §5.2/§5.3+任务书同源权威执行（菜单三项 vs DESIGN §5.1 四项/Esc=关窗 destroy 弃 vs §5.3 hide 保留/Enter 提交+Shift+Enter 换行 vs Ctrl+Enter/窗口参数 skipTaskbar+resizable:false vs alwaysOnTop+min+resizable:true——DESIGN 独有语义四项全登记批 3+ 议题；编排者任务书 §1『DESIGN 定稿面』权威限尺寸微调/词族/披露文案——结构参数=system-design 施工面权威裁定）+ rig Phase 4 第二波走查面承载视觉/UX 核验（若显问题→批 4 收敛轮处置）」。
- **本文终裁建议输入（结构参数=批 3 system-design 权威面维持——D2 同源纪律承继）**：①菜单三项维持（打开收集窗/显示主窗口/退出——结构极简；DESIGN 第四项独有语义 = 批 4+ 议题面候选）；②Esc = destroy 关窗维持（输入即弃会话态边界 §5.5 批 3 在册裁定——hide 保留草稿 = 新语义面 batch 4+ 候选）；③Enter 提交维持（轻记录窗定性；Shift+Enter 换行既有面；Ctrl+Enter 案 = DESIGN 独有零采纳——双提交心智否决）；④窗口参数维持 skipTaskbar:true + resizable:false（批 3 system-design §5.3 权威面；alwaysOnTop 置顶/min 尺寸 = DESIGN 独有语义 batch 4+ 候选——置顶常驻交互后果面在册）；⑤结构极简维持（收集窗 = 单输入面定性——笔记列表/历史面 = 批 3+ 议题④在册）。
- **协同面披露**：五项终裁若设计师线 rig 第二波走查显视觉/UX 问题 → 批 4 收敛轮处置（L47⑧ 承载口径延续）；本文不推翻批 3 结构裁定（同源纪律——分歧 Phase 2 内消解零施工轮残留）。

### 6.4 议题④：批 3+ 议题排期裁定（lineIndex 迁移轮五步等九项）

- **lineIndex 迁移轮五步（批 3 §6.3 预登记在册）**：批 4 消费面核验（本轮实读）——C99 标签模型 = noteId/tabId 面零 heading lineIndex/C105 卡片 = 围栏 ordinal 面零 lineIndex/C100 = 列表行面零 lineIndex/C101 计数面零/C106 零——**批 4 零消费方**（批 3 零消费方核验同款结论延续）。建议：**批 4 不排期，OPEN 延续**（触发条件 = 真实消费方出现或编排者治理排期——迁移轮五步设计面在册 batch3 §6.3 零重开成本）；normalizeHeadingText 细化 = 与迁移轮同轮处置（批 3 §6.4-4b 口径延续）。
- **related-notes 增量缓存升级路径（批 3 §6.1 登记）**：触发条件 = 真实库规模暴露 get_related/面板延迟——建议：**C100 实测基线（§1.4 三点）为触发条件裁定输入**（若实测暴露 get_related 冷构建秒级面 → 升级路径触发独立轮建服务；批 4 内零落位——施工序饱和 + 五理由在册延续）。
- **六项议题（最小化到托盘常驻/自定义键位/位置持久化/剪贴板投喂/本地文件投喂/clip:progress 推送）**：建议 = **batch 4+ 议题面登记延续**（批 4 五特性 E 合计 27 为四批最重——spec L58 面 + prd L240 工作量缓解裁定；范围纪律零扩张）。分项在册口径：clip:progress = C109 升级路径面（媒体本地化长等待暴露触发——批 3 §4.3 登记）；最小化到托盘常驻 = window-all-closed 交互后果面（test-report §7.6① 在册）；自定义键位/位置持久化/剪贴板投喂/本地文件投喂 = 批 3 §5.7 明确不做面在册。

### 6.5 议题⑤：批 2 遗留三项承接裁定

- **在册现状**：test-report §7.5——「批 2 报告 §7 三项处置建议（L110 死断言最小修正案/五文件四闸头注逐字扩展/CSS 扫描域治理）经 test-plan §5.2 预登记为受控点候选，但批 3 施工序未承接——如实登记为『批 3 零承接遗留项』，归批 4+ 或编排者台账（授权通道 = 编排者受控点；测试文件属受保护面，扩展须授权）」。
- **承接建议**：①L110 死断言最小修正 = 批 4 收敛轮候选（授权链登记——测试文件受保护面扩展须编排者受控点授权；死断言 = 零判定力断言治理债）；②五文件四闸头注逐字扩展 = batch 4+ 或 Phase 4 QA 轮（成本近零非阻塞——夹具互检纪律披露面扩展）；③CSS 扫描域治理 = batch 4+ 治理面（P0 扫描域扩展——治理轮统一）。三项皆非阻塞（批 3 零承接先例已确立登记制合规——承接与否归编排者裁定）。

### 6.6 议题⑥：C94 回环 e2e 缺口归属建议

- **在册现状**：DECISION-LOG L48⑤——「C94 MCP 双端同源回环真实客户端（spec §12 步 4：stdio 起服务+真实客户端三工具调用+权限开关拒写回环+双端读写一致）——批 3 rig C94 面=设置+源码级登记，真实客户端回环=e2e 专项面登记归批 4 rig 第二波补面或编排者台账」。
- **建议：批 4 Phase 4 rig 轮补面（rig-0.20.0 walkthrough 承载）**——理由：①批 4 装机版叙事（v0.20.0 唯一装机授权面——MCP 双端同源 = 装机版核心卖点面真实客户端实证价值最高）；②**批 4 天然搭载面**：list_due_cards（MCP 18 工具）真实客户端调用断言与 C94 三工具回环同轮承载（spec §12 步 4 体例扩展——stdio 起服务 + 真实客户端 + 权限开关拒写回环 + 双端读写一致 + list_due_cards 队列一致性）；③测试成本面： rig harness 既有（mock 双服务器/CDP/SendKeys 对策六项在册 L48③）零新基建。归属备选 = 编排者台账专项（若 rig 轮容量饱和）。

### 6.7 议题⑦：palette 批 4 >3 动作评审（batch2 §6.5 预警链——C99/C101 动作需求盘点）

- **预警链在册**：batch2 §6.5 L481「批 3 零余量预警登记：39 动作已近临界——批 3 若需 >3 动作须走分组折叠评审」+ batch3 §6.5 L460「顶格预警延续：41 动作后批 4（C100/C99/C101/C105/C106）预算再核——批 4 派发前评审面」。
- **批 4 动作需求盘点（本文定稿）**：

| 动作 id | label | keywords（候选） | group | when 守卫 | 归属特性 |
|---|---|---|---|---|---|
| view.split | 切换分屏 | ['分屏','双栏','分屏切换','split','pane'] | 视图 | 恒可见（分屏开启态 label/守卫微调施工轮核定——互斥收敛 view.trash 先例族） | C99 |
| view.weekly | 周度回顾 | ['周度','回顾','周报','weekly','review'] | 视图 | 恒可见（互斥收敛同族） | C101 |
| view.review | 复习视图 | ['复习','闪卡','卡片','review','flashcard','srs'] | 视图 | 恒可见（互斥收敛同族） | C105 |

- **盘点结论**：C100 零动作（性能面零入口）/C106 零动作（动作行+自动浮层承载——§5.5 低频敏感操作面裁定）/C105「生成卡片」命令零首版（EARS 范围锁定——batch 4+ 候选登记 §4.9）/C99 标签开合零动作（行点击即开 tab 既有语义）。**批 4 新增 = 3 枚 ≤3 纪律达标**（41 → 44 顶格）；分组折叠评审**不触发**（≤3 条件未 met）；contract-guards 限额断言面联动复核义务（batch2 §6.5 QA §6-8 建议采纳口径延续）+ bulk-pdf-plan 动作钉 41→44 受控（第三触发族体例——describe 标题前插条目 + toHaveLength(44) + 行注释，iter-4/iter-5 先例）。
- **顶格预警延续登记**：44 动作后批 4+（若有）预算再核强制面——「>3 动作须分组折叠评审」条款延续 + 面板顶层组 ≤5 认知负荷红线（视图组 10 → 13 增员不触新组面——零新顶层组）。

## 7. IPC / 工具 / 存储受控登记面（批 4 终版）

### 7.1 新增频道全列登记（批 4 四枚：srs 两 + note 加密两）

| 列 | srs:due / srs:grade | note:encrypt / note:decrypt |
|---|---|---|
| 频道名 | srs 域两枚（invoke——命名合规 domain:verb 正则 :37 断言面；spec L105 锁定） | note 域两枚（invoke——note:encrypt/note:decrypt 与既有 note 族同域；spec L106 锁定） |
| 载荷 | §4.6 表（SrsDuePayload/SrsGradePayload/SrsDueCard/SrsGradeResult 类型面——shared/ipc.ts 受控登记；SrsCardState/SrsFile 归 shared/srs.ts 模块本地面 §4.4） | §5.5 表（NoteEncryptPayload/NoteDecryptPayload 类型面——passphrase IPC 传输面即弃语义登记 §5.2；mode 值域 'unlock'\|'decrypt'） |
| 返回 | srs:due = IpcResult<{due,total,generatedAt}>；srs:grade = IpcResult<{cardId,nextDue,interval,repetitions,dueRemaining}> | 皆 IpcResult<{noteId}> 受理信封（正文获取 = note:read 重读既有面 §5.5） |
| 错误面 | NotFoundError（cardId 不存在中文信封族）/ VALIDATION（grade 值域/limit 越界） | NotFoundError（noteId）/ VALIDATION（口令空/已加密再拒绝/明文 decrypt 拒绝）/ EncryptedError 分类族（locked/口令错误/密文损坏/版本不支持——§5.3 三分类映射 IpcResult error code） |
| preload | srsDue/srsGrade 白名单 | noteEncrypt/noteDecrypt 白名单 |
| 主进程 | ipc-handlers srs 域登记（SrsService 装配单例——main 独占写） | ipc-handlers note 加密域登记（note-key-store 会话密钥 + note-crypto 编排） |
| 测试登记 | ipc-contract 通用断言自动入网（两频道）+ 专属受控登记断言（C75 先例形态） | 同左（两频道）；EncryptedError 分类信封专属断言面登记 |

### 7.2 类型面变更登记（非新频道同表受控）

| 变更 | 位置 | 性质 |
|---|---|---|
| Note += encrypted?: boolean | shared/types.ts Note L43-51 | 只增可选（Note 层运行时派生面——零 front-matter 持久化键 OQ7 零触发；MCP 序列化 additive） |
| ListViewMode += 'weekly' \| 'review' | shared/types.ts:178 | 值域扩展（字段级 normalize 非法值回落 list 既有语义零触——零 bump 面 §2.4） |
| PrefsState.viewState += split?: {enabled?; ratio?} | shared/types.ts:230-235 | 只增可选键（零键增量惯例——缺省 false/0.5；PREFS_VERSION 3→4 bump 触发面 §2.4） |
| PrefsViewStatePayload += split 子载荷 | shared/ipc.ts | 只增（setViewState 频道扩展零新频道） |
| SrsCardState/SrsFile/SrsCardMark/SrsDueCard/SrsGrade 类型 | shared/srs.ts 模块本地导出 | 只增（RelatedItem 同族落位——types.ts 零触或再导出施工轮择一登记） |
| TabModel + tab-state 信号源类型 | renderer/lib/tab-state.ts 本地 | renderer 本地面（零 shared 零 IPC——会话态承载） |
| ToolContext += srs?: SrsService | src/mcp/server.ts:31-44 | 只增可选（坑 #12 可选键条件增纪律——bin.ts 恒装配） |
| 常量追加段：SRS_VERSION/SRS_DUE_MAX/VIRTUAL_ROW_HEIGHT_COMPACT|STANDARD|LOOSE/VIRTUAL_OVERSCAN/VIEWER_FIRST_CHUNK_BLOCKS/VIEWER_CHUNK_BLOCKS/加密格式常量（哨兵串/scrypt 参数） | shared/constants.ts 末尾追加段 + core/note-crypto.ts 模块常量 | 只增（追加段体例 AI_*/CAPTURE_* 段先例 :230-248 同族） |
| NoteKeyDialog mode 类型面 | renderer/lib/note-key-dialog.ts 本地 | renderer 本地（clip-dialog.ts 同族） |

### 7.3 逐特性既有频道复用清单（零新增佐证）

| 特性 | 复用频道 | 说明 |
|---|---|---|
| C100 | 零 IPC（spec L108「C100/C101（零 IPC 或只读复用）」兑现） | 纯渲染面优化——note:list/search:query 既有载荷零改动 |
| C99 | prefs:setViewState（spec L101 批 1-4 面——split 子载荷扩展）+ note:read/note:update（pane 笔记读写既有链）+ kb:changed（watcher 泵 §2.5） | 零自有新频道 |
| C101 | 零 IPC（店内存量数据聚合——note:list 载荷既有面 + prefsGet 启动拆包先例） | 零新频道零新存储 |
| C105 | srs 两频道（§7.1 登记面）+ note:read（卡面正文既有链——加密笔记协同面 §4.5） | 余零新增 |
| C106 | note 两频道（§7.1）+ note:read/note:update（钩子透明链既有频道）+ kb:changed（加密写刷新泵） | 余零新增 |

### 7.4 频道总数与推送面声明

- 频道总数 **89 → 93**（基线 89 当轮实测 + DECISION-LOG L41 编排者静态计数互证——零口径勘正需求；批 2 §7.4/批 3 §0.2 勘正史在册不再重开）；推送频道 **8 现状零新增**（批 4 四枚皆 invoke——batch1-contract-guards 推送钉零触发）。
- MCP 面：工具 17 → 18（list_due_cards 只读——§4.7）；ToolContext 可选扩展（§7.2）；tools/list 稳定面延续（权限开关调用期拒绝语义零触碰——ADR-006 在册面）。

### 7.5 存储面登记（spec §6 批 4 行兑现）

| 存储 | 路径 | 结构要点 | 写权限/容错 |
|---|---|---|---|
| SRS 卡片与进度 | .kbmeta/srs.json | SRS_VERSION=1；卡片标记在正文（```srs 围栏）、进度在侧车（spec L128 原文）；cards: Record<cardId, SrsCardState> | SrsService 服务独占写（main 装配）；原子写 tmp+rename + 损坏隔离 *.corrupt-<ts> + 降级空态（L92 三件套直读——SummaryService 先例族）；三重隔离天然（watcher/索引/MCP listAll 零可见）；零笔记写入零 noteFingerprint 触达 |
| 加密笔记密文 | notes/*.md（格式变更） | 整文件 AES-256-GCM 密文：哨兵行 %%kb-enc:v1%% + base64 载荷（salt‖iv‖tag‖ciphertext）——§5.3 格式锁定（OQ7 复核 §8.3：零明文 front-matter 键面） | NoteService 写路径钩子（§5.4 可选依赖零弱化）；原子写/mtime 乐观锁/穿越防护三纪律沿用；思源同步排除（§5.6 三件套）；备份忠实副本语义（密文随备零明文泄漏） |
| 笔记密钥 | **零磁盘面**（会话内存） | main/note-key-store.ts Map<noteId, key>——进程生命周期（§5.2 裁定） | 主进程独占；退出零出；safeStorage 持久化 = batch 4+ 升级路径（ADR-007 候选）；不入备份白名单（零磁盘天然） |
| prefs.json viewState.split | .kbmeta/prefs.json | split?: {enabled?; ratio?}——PREFS_VERSION 3→4 bump + version===3 迁移分支（§2.4 四件套） | PrefsService 独占写零触碰纪律延续；字段级 normalize C46 口径 |
| 索引面 | .kbmeta/index（既有） | **零结构变化**（INDEX_FILE_VERSION=1 不动——C100 只优化读路径 L139；加密行 body='' 零命中自然面 §5.6） | 既有写端零触碰（实测基线插桩面非结构改动 §1.4） |

### 7.6 其他受控面登记（图标/tokens/设置行/README/钉面）

- **overlayOpen 20 → 21**（C106 noteKeyDialog 一枚——§5.5 四处同步义务 + shortcuts.test 计数钉 toBe(20)→toBe(21) 受控：钉碰撞模板第五实例候选预登记，iter-4 clipDialog 第四实例先例体例 + 预裁决最小 diff 零二轮待批机制承接）。
- **Esc 序表插位**：noteKeyDialog = clipDialog 之后 lightbox 之前（工具对话框族段末——§5.5；序表终态 :86-100 实读基线）。
- **icon 面零新增**：锁态徽标 = 文本「已加密」badge-lock 族（ItemList.tsx:359 同构——密度纪律 C84 全文本形态先例）；周度/复习视图 iconNode = 既有名复用（施工轮核定）；icon-paths 30 名零触碰；设计师线锁形字形提案 = icon-governance 受控候选登记（30→31 面非本文锁定——预算 ≤5 纪律内编排者/设计师线核定）。
- **tokens 面零新增**：SRS 三态 = --ok/--warn/--danger 既有映射（spec L171 原文——零新 token tokens 13 零触碰）；分屏/标签条/周度计数卡 = 既有 surface/text/accent token 族；条件项 --info 色族零触发（spec L170 条件未 met）。
- **设置行面零新增（盘点结论）**：C106 密钥策略 = 设计裁定面非用户设置（会话内存主案 §5.2——零设置行；safeStorage 升级若落地 = 未来轮设置行盘点面）；C105 复习设置零首版（范围锁定）；C99 分屏 = 拖拽交互面零设置行；C100/C101 零——**SETTINGS_ROWS 32 维持 + settings-search 11/settings-dialog 10 受控面零触发**（P2-1 收敛轮若搭载 = 独立受控登记 §6.2）。
- **README 工具表 17 → 18 行**（list_due_cards 读行列增补——§4.7；L70-90 当轮实核 17 行基线）。
- **mcp-tools 17 钉 → 18**（L93-94 toBe(17)——钉消息随批同步条款预登记「spec §5：工具数 14→17（批 3）→18（批 4）」L120 自证 + iter-1 受控①先例；新工具 describe 族只增不改 + 既有 56 例零弱化自证三件）。
- **bulk-pdf-plan 动作钉 41 → 44**（view.split/view.weekly/view.review 三枚——§6.7；commands.ts 头注增量行三枚批 2 体例）。

## 8. OQ 复核结论（OQ5/OQ6/OQ7——实现面核验体例 = 批 3 §8 OQ4 先例）

### 8.1 OQ5 复核结论（C105 代理裁定：正文标记 + .kbmeta/srs.json 进度单机自洽思源侧退化披露）

- **复核结论：OQ5 代理裁定实现面复核通过，终裁建议 = 代理裁定主案确认**（OPEN-DECISIONS L12「待用户复核」状态延续——用户否决时影响 ≤1 特性契约且不改核心流程 = 小改面口径）。实现面核验五条（本轮源码实读支撑）：
  1. **标记载体可达性**：正文 ```srs 围栏 = C87 query 围栏 components.pre 拦截先例同族（ViewerEditor 头注 :13-15 零新 remark 插件纪律）；FENCE_RE 状态机口径同族（todo-extract.ts:38 实读）；思源侧退化 = 明码文本围栏在思源呈现代码块（优雅降级零崩溃——OQ5「思源侧退化披露」原文兑现；零排除零新披露义务——标记笔记普通同步 §4.9）。
  2. **存储位置终裁**：.kbmeta/srs.json 独立侧车（否决 prefs 单文件案——uiux L376「新特性大数据量（SRS 记录）走独立文件，不塞 prefs」原文 + history/templates/siyuan-sync.json 独立文件先例族）；L92 红线三件套全数承载（原子写/损坏隔离/服务独占写——§4.4）。
  3. **front-matter 零新键（OQ7 联动面）**：标记 = 正文围栏零 front-matter 键增（FrontMatter L16-40 零触——键序稳定红线零扰动；FRONTMATTER_KEYS 零改动）。
  4. **单机自洽与双端同源**：进度侧车在库内（随库走零云面）；shared/srs.ts 三端同源（main SrsService/MCP list_due_cards/ReviewView——C49/C66/C94 纯函数同源纪律）；MCP 只读（写面 main 独占——summaries 先例口径）。
  5. **影响面诚实登记**：检索——卡片文本入正文索引自然命中面（围栏内容 tokenize 同族 C87 口径）；同步——标记笔记普通同步零排除；AI——卡片文本入 RAG 上下文自然面；回收站——队列零入队裁定（§4.2）；进度丢失面——标记移动 = prune + 新卡（诚实披露 + 内容哈希升级路径登记）。
- 用户否决时影响面：标记语法定变更体（围栏 → 他载体）= shared/srs.ts 解析面单点重设计 + srs.json 结构不变（进度面载体无关）——影响收敛单模块小改面。

### 8.2 OQ6 复核结论（C106 代理裁定：加密笔记排除出思源同步范围 + 锁定时明示披露）

- **复核结论：OQ6 代理裁定实现面复核通过，终裁建议 = 代理裁定主案确认 + 密钥管理 Phase 2 锁定会话内存主案**（OPEN-DECISIONS L13「待用户复核」状态延续；L14 OQ7 联动复核见 §8.3）。实现面核验六条：
  1. **同步排除三件套可达性**：engine listAll 供给面过滤（:820-831 实读——单点插入面）+ S4 closed 先例同构删除护栏（:46-47「不算悬挂、不触发删除」语义直读承载范围外豁免）+ 同步记录零删除完整性（siyuan-sync-store 记录存续；解密恢复 = 原始字节 → noteFingerprint 七字段全等 → 零误推送——P0-04 语义同款验证闭合）。
  2. **锁定时明示披露三层**：列表 badge「已加密」（badge-lock 族 :359 同构）/阅读区锁定态 + 解锁浮层（spec L161 原文）/状态栏与 MCP 边界文案（§5.6 词族）——EARS「锁定时明示披露」全数承载。
  3. **note-service 写路径受保护基线**：钩子 = 可选依赖面（坑 #12 纪律——键缺失现状零回归 30 例全绿路径）；三读写面钩子零既有链触碰（原子写/乐观锁/穿越防护三纪律沿用 spec L212）。
  4. **密文外部工具/MCP 不可读**：会话密钥 = main 进程内存（architecture §1.5 保证 3 隔离边界——MCP 进程天然不可达）；get_note isError 词族/list_notes 占位/search 零命中四面边界诚实登记（§5.6）；历史文档存续面诚实登记（排除非远端删除）。
  5. **跨用户面**：会话内存密钥零跨用户账户面（优于 safeStorage DPAPI per-user 绑定——ai-key-store §8 诚实登记同构反向适用）；多用户机器密钥不泄漏面天然。
  6. **密钥派生与不可恢复性**：scrypt 派生（内存硬化——口令强度 = 暴力抵抗边界披露）+ 不可恢复性硬闸文案（零后门设计诚实披露）+ salt 文件头明文非敏感面登记。
- 用户否决时影响面：排除语义改「同步但密文透传」案 = engine/planner 面反转（不推荐——密文透传违背「密文对外部工具不可读」张力面）；密钥存储改 safeStorage = §5.2 升级路径面（enc-keys.json 注册表 + 四纪律——影响收敛 note-key-store 单模块）。

### 8.3 OQ7 复核结论（C105/C106 批 4 前复核义务——OPEN-DECISIONS L14 Resolves When=批 4 启动前）

- **复核结论：C105/C106 批 4 前复核通过（零键序漂移/零指纹漂移/零索引版本漂移）**——批 1 复核先例体例（C83 宽读严写+键序分区通过/C92 侧车裁定通过红线级否决 summary 写回）同款核验口径：
  1. **C105 面**：front-matter 零新键（标记 = 正文围栏——§8.1 第 3 条）；FrontmatterCodec 严格校验零触发（frontmatter.ts:52-54 解析面零触达——围栏属 body 面）；键序稳定红线零扰动。
  2. **C106 面**：文件格式变更 = 整文件密文 + 哨兵行（spec L136 原文授权面「格式细节 Phase 2 设计，OQ7 复核」——本文 §5.3 格式锁定即为复核标的）；**零明文 front-matter 新键**（front-matter 全数密文内——FRONTMATTER_KEYS 键序零改动；加密文件哨兵行先判零 front-matter 解析触达 §5.4）；解密还原 = 原始字节（front-matter 逐字节恢复零漂移）。
  3. **noteFingerprint 七字段零变化**：siyuan-sync-planner.ts:132-143 当轮实读（title/tags/type/url/summary/createdAt/normalizeBody(body)）——加密笔记排除同步指纹面零触发；解密恢复指纹全等零误推送（§8.2 第 1 条）。
  4. **INDEX_FILE_VERSION=1 零触**：constants.ts:46 当轮实测 = 1；C100 只优化读路径（L139 原文——buildAll/persist 结构零改动 §1.4）；索引 Doc 结构零变化（加密行 body='' 自然面）。
  5. **处置归编排者**：OPEN-DECISIONS L14 行就地更新/追加行归编排者铁律面（本文零触 docs/decisions/*——复核结论 = Resolution 输入承载；L14 现态「OPEN（批 4 部分；批 1 部分已裁定）」之「批 4 部分」待本结论落册关闭）。

## 9. 施工序建议（依赖链披露）

- **建议序 = spec/prd L235 锁定序维持：①C100 → ②C99 → ③C101 → ④C105 → ⑤C106**（零调整——依赖链核验通过披露如下）。
- 依赖链核验：C100 独立（渲染性能基座——零批 4 内依赖；先行 = 虚拟滚动/分片为 C99 分屏渲染压力前置缓解，EARS L203 原文「施工序必须 C100 在前」直读）；C99 硬依赖 C100（渲染压力前置——依赖链 prd L238「C100（批 4 首位）→ C99（多标签渲染压力前置缓解）」在册）；C101 独立（只读聚合——零批 4 内依赖；viewMode 值域扩展与 C105 同族先例但零数据依赖）；C105 独立（shared 纯函数族 + 侧车自建面；与 C101 视图扩展同族体例零耦合）；C106 独立（加密面自建面）；**C105→C106 交互面**（加密笔记卡片边界披露 §4.5/§5.6——④在⑤前序满足：卡片面先行落地，加密交互面后行叠加零返工）。
- 风险面披露：C99 为本批最重结构面（E=6——主视图改造 + 分屏 + prefs bump 迁移三子面叠加）置②（C100 性能基座缓冲后——渲染压力先缓解再叠结构）；C100 实测基线面为「先测后改」纪律执行位（①先行 = 测量数据驱动后续迭代性能核验）；C106 为安全面风险峰值（E=6——密码学/密钥/同步排除/受保护基线四线）置⑤（经验缓冲末位 + rig 走查收官面）；C101/C105 中段位独立面缓冲（E=4/5）。
- 搭载面载体（归编排者核定）：P1-1 修复（§6.1 建议 iter-1g C100 前置治理搭载——文件零重叠核验）+ P2 收敛轮候选（§6.2——iter 缓冲或独立治理小搭载 iter-3g 先例体例）。
- 每迭代一特性一提交+推送纪律 + 受保护基线零弱化逐迭代门禁（批 2/批 3 先例体例）；快照锚点链延续（b4-iter-0=b3-iter-5 现状态起锚——每迭代建件前快照义务）。

## 10. 性能预评与索引面落位（architecture §3 六维框架）

### 10.1 六维预评（逐特性）

| 特性 | 数据量 | 渲染 | IPC | 索引 | 内存 | 启动 | 总评 |
|---|---|---|---|---|---|---|---|
| C100 | 万级行窗口化 O(可视行)（vs 全量 O(n) 改善面）；分片渲染首屏 O(首屏块)；实测基线三点测量面 | 虚拟滚动 + 分片 = 本特性主体（渲染压力下降面） | 零新增 | 零结构改动（只读路径优化纪律——buildAll/persist 插桩测量面） | DOM 节点万级 → 百级（窗口面）——内存下降 | 启动链实测基线测量（改与不改皆披露） | 局部（全局性能基座） |
| C99 | 标签集合 O(打开数) 会话态；分屏双 pane O(2) 实例上限 | 双 pane 渲染（C100 分片协同——非激活 pane 延迟渲染降载） | prefs:setViewState 既有扩展 | 零触碰 | pane 态/信号源 KB 级 | 零 | 局部 |
| C101 | 聚合 O(n) 单次遍历 useMemo（千级无虞——batch2 §1.4 同口径） | 计数卡文本面轻量 | 零新增（零 IPC） | 零触碰 | 聚合对象 KB 级 | 零 | 局部 |
| C105 | 队列 O(到期数)（SRS_DUE_MAX 200 截断）；srs.json 侧车读 O(cards) | 复习卡单卡渲染（一卡一面） | 两 invoke（低频用户动作） | 零触碰（.kbmeta 三重隔离天然） | 会话态 KB 级 | 零 | 局部 |
| C106 | 单篇加解密 O(body)（scrypt ~100ms 单发 + AES-GCM 流式）；listAll 哨兵判定 O(1)/行 | 锁定态占位行渲染（轻量） | 两 invoke（低频显式动作） | 零结构触碰（加密行 body='' 自然面） | 会话密钥 Map O(加密数) | 零（note-key-store 惰性装配） | 局部 |

- **批 4 索引面纪律声明**：INDEX_FILE_VERSION=1 零触（§8.3 第 4 条）；persist 频率零主动改动（实测基线纪律——先测后改披露 §1.4）；.kbmeta 新目录仅 srs.json 单文件（三件套承载 §7.5）；加密密文 = notes/ 库内面（备份忠实副本语义）。
- 热路径三线零触碰核验（spec L211）：listAll 全量读 = C100 实测基线测量对象 + C106 哨兵判定 O(1)/行零新增热点（listAll 既有频率零变化）；逐篇 stat 零新增；索引 persist 零主动触发面变化；watcher 防抖窗零新窗口（C106 加密写/解密写经既有泵）。

### 10.2 万级暴露诚实登记（批 3 §10.2 三面承接 + 批 4 新增）

- **批 3 承接面一：get_related 冷构建**（10k 级 tokenize CPU 秒级暴露）——C100 实测基线协同：若测量暴露与 C94 冷构建同窗叠加 → related-notes 增量缓存升级路径触发裁定输入（§6.4）；批 4 内零落位。
- **批 3 承接面二：get_vault_stats includeStorage stat 遍历**——现状零变化（显式启用面诚实披露延续）；C100 零触碰。
- **批 3 承接面三：C95 流式长文渲染**——分片调度器协同候选面承接（§1.3——施工轮核验流式追加卡顿面；零硬依赖零阻塞）。
- **批 4 新增面**：①万级库 listAll 载荷传输/内存（次版按需加载拆分触发面——§1.2 实测数据驱动裁定）；②C106 万级密文行 listAll 哨兵判定（O(1)/行首行读取——首行哨兵判定零全文读取成本面：哨兵检测仅读首行，密文体零触达——登记核验项）；③C105 srs.json 万级卡片读（单文件 JSON 全量解析面——万级 entry MB 级暴露诚实登记；升级路径 = 分片侧车批 4+ 登记非首版）。

## 11. 已知坑与纪律对照（spec §11 十二坑表批 4 相关行）

| 坑 # | 批 4 涉及面 | 设计期硬约束落实 |
|---|---|---|
| 1 | 连续保存自冲突（C99 同笔记双开/C106 再加密写） | C99 = mtime 乐观锁既有链 + ConflictError CONFLICT UI 先例（§2.5 零新机制）；C106 再加密 = readWithMtime 基准既有链（写成功后 best-effort 重读基准纪律承接） |
| 2 | 握手标志卡死（C106 NoteKeyDialog） | noteKeyDialog 零 close 握手（C75 面主窗专属零扩展）；任务锁 = 密钥处理中不关（decrypting 面 importDialog 锁定族先例）；Esc = 取消零写面语义全路径穷举 |
| 3 | 窄窗按钮行挤压竖排（分屏/标签条/分段控件四段五段） | 960px 硬边界走查面：分屏双 pane ratio clamp [0.2,0.8] + 双 pane 最小可读宽防御；标签条 flex-wrap + 横向滚动溢出；ViewModeSwitch 五段 flex-wrap 双行防御；文本标签 nowrap 纪律 |
| 4 | watcher 防抖竞态（C106 加密写回流/C99 他 pane 保存） | 既有泵单路回流（C44 同款零新窗口）；C99 双 pane 并发写 = readWithMtime fresh 基准 + 乐观锁硬闸兜底（§2.5）；C106 加密写 kb:changed → listAll 哨兵面刷新天然承载 |
| 5 | CDP/React 测试伪象（C99 分屏/C105 复习会话自动化） | rig 面登记：分屏拖拽 = 程序化 ratio 设置面（拖拽模拟等价）；复习会话 = 信号源直操面（键位注册表冲突预检义务）；单实例锁秒退防假绿纪律承接 |
| 6 | 设置被改回默认值（批 4 零设置行面） | 零 SettingsDialog 改动（§7.6 盘点）——prefs split 迁移走 PrefsService 四纪律面（最新已存值为基底惯例天然承载） |
| 7 | 下载取消不生效（C106 scrypt 同步面邻接） | scryptSync 主进程同步单发 ~100ms 级登记（零下载面零取消语义——异步化升级路径登记 §5.2）；C100 零网络面 |
| 8 | 自定义协议 href 被消毒剥离 | 批 4 零新协议面（复习卡 markdown 渲染 = react-markdown 既有管线 kbSafeUrlTransform 零改动；密文哨兵行零渲染协议触达） |
| 9 | 测试计数凭记忆低报 | 本文全部计数当轮实跑（IPC 89/MCP 17+5/palette 41/overlayOpen 钉 20/SETTINGS_ROWS 32/icon 30/测试 116-2116-2116-0/tc0——node 脚本 + vitest + tsc 本轮亲跑口径） |
| 10 | 生成式代码沉默逻辑错误（虚拟滚动窗口计算/SM-2 排期/AES-GCM 回环） | 桌面推演镜像脚本纪律（§0.4-⑧——computeWindow 边界算术/排期 interval 序列/加密解密回环+哨兵检测+损坏分类三件建件前执行）+ 错误/边界分支穷举（§5.3 三分类/§4.2 单段降级/§2.4 迁移分支）+ 独立验证者只看 diff |
| 12 | 大文件堆砌（ItemList 680/ViewerEditor 1106/App 449 增量面） | 新逻辑外提 lib 纯函数/信号源（virtual-list/tab-state/weekly-stats/review-session/note-key-dialog 五新模块）+ 新组件承载分支体（TabBar/WeeklyView/ReviewView/NoteKeyDialog 四新文件）；组件增量 ≤50-60 行/特性纪律（C99 App.tsx ≤30 行/ItemList ≤30-50 行面） |

## 12. 端到端验证锚点（批 4 面——Phase 4 rig/e2e 执行参照，spec §12 体例）

- 基线：`npm run typecheck` 零错 + `npm test` 全绿（批 3 2116 例 + 批 4 新增文件红相位预写 → 全绿；受保护基线零弱化——note-service 30/siyuan 族 192/bulk 31/history 24/draft-guard 8/tokens 13/shortcuts 131（计数钉受控后全绿））。
- C100 链路：万级构造库（rig 种子库扩容脚本或合成库面——施工轮登记）→ 列表滚动窗口渲染（万级行零卡顿面/滚动条语义/键盘翻页）→ 长文分片（万字笔记首屏即显 + 增量追加零跳动）→ 实测基线三点数据表（buildAll/persist/listAll 耗时——迭代笔记+CHANGELOG 披露）→ 检索 <1s 验收线复测零退化 → 回收站/待办模式零改造核验。
- C99 链路：行点击开 tab（集合/激活/关闭回落）→ 同笔记双开（双 pane）→ 双开编辑冲突（先存成功/后存 ConflictError CONFLICT UI/重新加载基准）→ 分屏开启（ratio 拖拽 + prefs 持久化）→ 重启恢复布局（PREFS_VERSION=4 迁移：v3 文件读齐 + split 默认 + 回写）→ 非激活 pane 延迟渲染核验（降载面）→ 旧版降级面（v0.19.0 读 v4 → 隔离空档 + 备份白名单恢复——诚实披露核验）。
- C101 链路：视图入口（分段控件四段 + palette view.weekly 双入口）→ 计数准确（本周新增/编辑周窗算术 + 时区纪律）→ 最近回顾/待办完成现状面披露词族 → 随机回顾按钮（pickRandomNote 既有动作 + 空池轻提示）→ 空态（四计数全零 EmptyState + 两行动引导）。
- C105 链路：正文 ```srs 标记（两段式 + 单段降级 + 空围栏跳过）→ srs:due 今日队列（新卡即日入队 + 截断披露）→ 翻面/三档评分（srs:grade 落盘 + dueRemaining）→ SM-2 排期正确性（reps/EF/interval 序列桌面推演对照）→ 重启队列持续（侧车持久）→ 终态卡单面（零复现）→ 状态栏进度/连对披露 → MCP list_due_cards 同源（oracle 等价 + 真实客户端回环 §6.6）→ 加密笔记卡片协同（锁定态解锁引导面）。
- C106 链路：动作行加密入口 → 口令输入 + 不可恢复性披露硬闸 → 密文落盘（哨兵行 + base64 载荷核验）→ 列表徽标「已加密」→ 阅读区锁定态 + 解锁浮层（口令校验 + 会话密钥 + note:read 透明解密）→ 编辑透明链（解锁态编辑保存再加密）→ 重启锁定态（会话密钥零残留诚实面）→ 文件级解密（原始字节还原 + front-matter 逐字节对照）→ 同步排除（engine 过滤 + 删除护栏范围外 + 记录完整性 + 解密恢复指纹零误推送）→ MCP 边界（get_note isError 词族/list_notes 占位/search 零命中）→ 解密失败三分类（错口令/损坏/版本）→ 已加密再拒绝 VALIDATION。
- 批级：960px 走查（分屏双 pane/标签条/分段控件五段/复习视图）/ 暗色双底 / 键盘全路径（EARS 批级条款 + uiux §6.2 升级口径）/ MCP 18 工具零退化（既有 17 行为全等）/ 实库升级零迁移损坏（prefs v3→v4 迁移 + 索引零版本变化 + srs.json 新文件零存量迁移）/ palette 44 动作守护 / rig 第二波补面（§6.6 C94 回环 + C105 list_due_cards 真实客户端）。

## 13. ADR 草案（待编排者核定落盘——本文档零编辑 docs/decisions/* 纪律承接；编号延续批 3 ADR-004/005/006 在册面）

### 13.1 ADR-007 草案：C106 加密密钥管理与文件形态（会话内存主案 + 哨兵密文格式 + 同步排除三件套）

- 状态草案：Accepted 候选（待编排者核定）；关联：OQ6（OPEN-DECISIONS L13）/OQ7（L14）/ADR-004（safeStorage 密钥边界先例）/architecture §1.5 隔离边界/§5 数据边界绝对清单④。
- 决策：笔记密钥 = 用户口令 scrypt 派生（salt 文件头明文非敏感）；密钥存储 = main 进程会话内存 Map（零磁盘面——进程生命周期；锁定态 = 密文且无会话密钥）；文件形态 = 哨兵行 %%kb-enc:v1%% + base64(salt‖iv‖tag‖ciphertext) 整文件 AES-256-GCM 密文（零明文 front-matter 面）；NoteService 钩子 = 可选依赖三读写面（read 透明解密/update 再加密/listAll 占位）；同步排除三件套 = engine 范围过滤 + S4 范围外删除护栏 + 记录零删除完整性；MCP/外部工具 = 零密钥面不可达 + isError 边界披露文案。
- 备选与否决：safeStorage per-note 注册表面（否决首版——多密钥注册表新结构面 + 损坏隔离面 + DPAPI 跨用户面成本收益不成比例 §5.2 五理由；升级路径 = 用户免重输需求触发 batch 4+）；随机密钥展示一次案（否决——用户须明文存密钥违背「密钥不落明文盘」精神）；渲染层派生案（否决——密钥材料必达渲染层违反零密钥材料纪律）；明文 front-matter 保留标题案（否决——标题泄漏违背零知识边界 + OQ7 键序面扰动）。
- 后果：重启后锁定态重输密钥（诚实披露面）；口令丢失 = 不可恢复（硬闸文案）；思源侧历史文档存续（排除非删除登记）；siyuan 族/note-service 受保护基线受控增项零弱化。

### 13.2 ADR-008 草案：C105 SRS 标记载体与调度架构（正文围栏载体 + shared 纯函数三端同源 + ordinal cardId）

- 状态草案：Accepted 候选（待编排者核定）；关联：OQ5（OPEN-DECISIONS L12）/OQ7（L14）/C87 query 围栏先例/C94 双端同源纪律（ADR-006 面）。
- 决策：卡标记 = 正文 ```srs 围栏（两段式问题/答案 `---` 分隔 + 单段降级容错；components.pre 拦截零新 remark 插件）；cardId = noteId#ordinal（文档序）+ 写期调和 prune 纪律；调度 = shared/srs.ts SM-2 简化纯函数（三档映射 again=q1 lapse/hard=q3/good=q5；EF floor 1.3 cap 3.0；interval 1/6/round(prev×EF) 经典公式直读）；进度 = .kbmeta/srs.json 侧车（SRS_VERSION=1 三件套——独立文件不塞 prefs uiux L376）；三端同源 = main SrsService/MCP list_due_cards（只读）/ReviewView 消费 shared 纯函数零漂移。
- 备选与否决：front-matter 键载体案（否决——OQ7 键序面扰动 + OQ5 代理裁定正文载体）；内容哈希 cardId 案（否决首版——编辑稳定性收益 vs ordinal 首版范围纪律；升级路径登记）；渲染层调度案（否决——MCP list_due_cards 双端同源需 shared 纯函数承载）；prefs 承载进度案（否决——uiux L376 独立文件先例 + 大数据量面）。
- 后果：标记移动 = 进度丢失（诚实披露 + 升级路径）；思源侧围栏明文退化（零崩溃降级）；卡片文本入检索索引自然面；MCP 只读第 18 工具（写面 main 独占）。

## 14. RoleVerdict（回传编排者）

- **verdict: pass**（批 4 细化设计完成——五特性实现路线按施工序全数落盘 + 议题七节裁定建议 + OQ5/OQ6/OQ7 三枚复核结论 + ADR 草案两枚 + 受控登记面批终版 + 施工序建议；零阻塞项移交编排者核定与施工轮）
- **blocking**: []（无阻塞项。四项编排者核定面非阻塞：①§2.4 PREFS_VERSION 3→4 bump 裁定确认（EARS 持久化直读 + 批 2 先例——迁移四件套设计在册）；②§5.2 密钥管理会话内存主案锁定（safeStorage 升级路径 ADR-007 候选登记）；③§6 议题七节裁定建议核定（P1-1 iter-1g 落位/P2 收敛轮清单/D2 五项终裁输入/批 3+ 排期/批 2 遗留承接/e2e 归属/palette 三枚顶格）；④§8.3 OQ7 复核结论落册（OPEN-DECISIONS L14 批 4 部分关闭归编排者铁律面））
- **advisory**:
  1. 议题①（§6.1）：P1-1 修复 = selection-ai.ts L195-198 dismiss 自关域 × autoFocus 焦点接管守卫（~10-20 行面）；建议载体 = C100 前置治理 iter-1g（文件零重叠核验）或迭代缓冲。
  2. 议题②（§6.2）：P2-1（sectionVisible 失配）/P2-3（title 缺席）优先收敛轮；P2-4 = C-17 扩展候选；P2-2/5/7 零动作登记延续。
  3. 议题③（§6.3）：D2 五项 = 批 3 system-design 结构权威面维持（菜单三项/Esc destroy/Enter 提交/窗口参数/结构极简）；DESIGN 独有语义四项 = batch 4+ 候选 + rig 第二波走查承载。
  4. 议题④⑤⑥（§6.4-§6.6）：lineIndex 迁移轮批 4 零消费方 OPEN 延续（C100 实测基线 = related-notes 升级路径触发输入）；批 2 遗留三项收敛轮/后续轮承接归编排者；C94 回环 e2e = rig-0.20.0 补面（list_due_cards 真实客户端同轮）。
  5. 议题⑦（§6.7）：palette 批 4 = 3 枚（view.split/view.weekly/view.review）≤3 达标 44 顶格；分组折叠评审不触发；顶格预警延续批 4+ 强制复核。
  6. OQ5/OQ6 复核（§8.1/§8.2）：两枚代理裁定主案确认（实现面核验五/六条）——待用户复核状态延续；OQ7 复核（§8.3）：C105/C106 批 4 前复核通过（零键序/零指纹/零索引版本漂移）——落册归编排者。
  7. ADR 草案两枚（§13）：ADR-007（密钥管理与文件形态）/ADR-008（SRS 载体与调度）——待编排者核定落盘 docs/decisions/（编号延续批 3 在册 004/005/006）。
  8. 施工序（§9）：spec 锁定序维持（依赖链核验披露——C99 硬依赖 C100 EARS 原文；C105→C106 交互面序满足）；P1-1/P2 搭载载体归编排者调度。
  9. 万级暴露预登记（§10.2）：批 3 三面承接（get_related 冷构建/get_vault_stats stat/ C95 流式长文）+ 批 4 新增三面（listAll 载荷次版触发/密文行哨兵 O(1) 核验/srs.json 万级 entry）诚实登记。
- **evidence**:
  - artifact_ref: deliverables/expert-team-20/batch4/system-design.md（本文档；行数/字节/SHA256 随回传消息报告——自哈希无法内嵌）
  - 源码锚点全数实读核验（零改动，本轮 node 脚本实跑 + vitest/tsc 亲跑）：src/shared/ipc.ts（IPC 对象 89 键值对当轮计数/NoteListPayload :311-317/ConfigPatch apiKey 传输面 :305-310）、src/shared/types.ts（Note L43-51/FrontMatter L16-40/ListViewMode L178/DbSubView L182/PrefsState recent L199/viewState L225-235/AppConfig 12 段/HistoryStats L745-754）、src/shared/constants.ts（INDEX_FILE_VERSION :46=1/PREFS_VERSION :163=3/FRONTMATTER_KEYS :70/追加段体例 :230-248）、src/shared/random-review.ts（pickRandomNote :16-21）、src/shared/todo-extract.ts（TodoItem :21-32/FENCE_RE :38/extractTodos :43/collectTodos :97/groupTodosByCompletion :119）、src/renderer/components/ItemList.tsx（全渲染 .map :673/:676/:538/:416/:466/renderNoteRow :342-378/滚动容器 :514/:623/badge-lock :359/ViewModeSwitch 头注 :18-23）、src/renderer/components/ViewerEditor.tsx（头注管线族 :1-30）、src/renderer/components/CalendarView.tsx（ViewModeSwitch :70-77）、src/renderer/App.tsx（app-body :403-408/overlayOpen 名单 :173-180）、src/renderer/lib/commands.ts（41 动作当轮计数/头注增量行体例）、src/renderer/lib/shortcut-table.ts（终态序表 :83-100/四处同步义务 :55-65）、src/renderer/lib/selection-ai.ts（P1-1 现场 :190-204）、src/renderer/state/store.ts（viewMode 切片 :1452-1461/setViewerPanel :697）、src/renderer/styles/global.css（.list-item :916-993 密度三档）、src/core/note-service.ts（create :89/read :108/readWithMtime :114-118/update :127-130）、src/core/prefs-service.ts（加载判定链 :164-175/迁移分支 :200-212/normalize 族 :48-102）、src/core/siyuan/siyuan-sync-planner.ts（noteFingerprint :132-143/PlanNotebook.encrypted :49/S4 closed :46-47/skip 词族 :378）、src/core/siyuan/siyuan-sync-engine.ts（listAll 供给 :820-831）、src/core/search/search-service.ts（验收线 :141-149/ensureFresh persist :135-137）、src/core/search/index.ts（buildAll :58/persist :247/版本校验 :91）、src/core/history-service.ts（stats :270-272）、src/main/index.ts（minWidth 960 :287）、src/main/ai-key-store.ts（四纪律先例 :1-60）、src/main/siyuan-sync-manager.ts（SyncServices :32-36）、src/main/ipc-handlers.ts（prefs:setViewState :939-944）、src/mcp/tools-read.ts（12 工具当轮计数）、src/mcp/tools-write.ts（5 工具）、src/mcp/server.ts（ToolContext 可选键族）、src/mcp/__tests__/mcp-tools.test.ts（17 钉 :93-94/受控史注 :90-92）、src/renderer/lib/__tests__/shortcuts.test.ts（overlayOpen toBe(20) 钉当轮核）、src/renderer/lib/__tests__/bulk-pdf-plan.test.ts（动作钉当轮核）、src/renderer/lib/settings-search.ts（SETTINGS_ROWS 32 当轮核）、src/renderer/components/icon-paths-core|media|objects.ts（30 名当轮核）、README.md（工具表 17 行 :70-90 当轮核）
  - 上游契约源：spec.md §2 批 4 表 L50-58/§4 红线 L88-92/§5 契约 L94-122/§6 存储 L124-139/§7 视图 L141-164/§8 token L166-175/§9 EARS L177-206/§10 边界 L208-217/§11 坑表 L219-230/§12 rig L255-265；prd.md L147-159/L204-208/L235/L238/L240；uiux.md L359-363/L372-394/L407-419；OPEN-DECISIONS.md L12-14（只读承接）；DECISION-LOG.md L41-48（只读承接——批 3 全序教训/收官台账/批 4 议题面交接）；batch3/system-design.md（625 行节式先例 + §6/§7/§8/§13 体例）；batch3/test-report.md §7.5/§7.6/§8.1/§8.2；batch2/system-design.md §6.5 L470-481（palette 预警链）
  - 当轮亲跑披露：vitest-b4-arch.json（116 文件/2116 收集/2116 过/0 败/0 pending/0 收集失败/RED 零）+ tsc --noEmit exit 0 零输出——批 3 全绿点复跑坐实（非凭记忆）

---

*本文档为批 4 实现级设计唯一交接依据与施工任务书结构参数唯一权威源（D2 同源纪律）。全部现状引用实读源码核验（文件:行号，本轮 node 脚本实跑口径）；全部计数当轮实测（禁凭记忆）；设计不修改任何产品源代码；docs/decisions/* 零编辑（ADR 草案归编排者核定落盘；OPEN-DECISIONS/DECISION-LOG 只读承接）；与 Spec 冲突时以 Spec 与本文（数据/契约/编排面）裁决为准。*