# LocalKnowledgeBase expert-team-20 批 2（v0.18.0）细化设计 — system-design

- 角色：MVP 开发专家团 · 首席架构师（高见远）
- 日期：2026-12-24
- 批次：批 2 — 结构化组织（施工序 ①C85 日历视图 ②C84 数据库轻量视图 ③C87 文内查询块 ④C86 块级引用与嵌入 ⑤C108 模板斜杠命令与变量增强；prd.md L233）
- 基线：v0.17.0 批 1 已交付（test-report 终态 102 测试文件 / 1946 用例 / typecheck 0 错）→ 本批交付 v0.18.0
- 产物定位：批 2 实现级设计唯一交接依据（数据/契约/编排面）。呈现层契约以 batch2/DESIGN.md（649 行，设计师，2026-12-23）为准；两者冲突以 Spec 与本文档裁决。
- 依据文档（实读核验）：docs/spec.md（281 行）/ docs/prd.md（357 行）/ docs/architecture.md（356 行）/ batch1/system-design.md（819 行）/ batch1/DESIGN.md（603 行）/ test-report.md（342 行）/ batch2/DESIGN.md（649 行）/ docs/decisions/*（DECISION-LOG、OPEN-DECISIONS、ADR-001、ADR-002——只读）
- 生效裁定约束：OQ2 代理裁定 = C84 只读投影 + 属性行内编辑（零对象模型/关系/汇总/自动化）；OQ3 代理裁定 = C86 自定 [[note#anchor]] 语法 + 思源侧退化纯文本（DECISION-LOG 在案）。依赖链：C83（批 1 已建）属性数据地基 → C84/C87；C84/C87 写/查面复用批 1 路径（C83 codec 宽读严写 / validateCustom / NoteService 写闸；C92 摘要面零触碰）。
- 硬约束：仓库源码零改动（本设计轮纯文档）；git 零操作；batch1 文档仅勘误修订项可动（§8 登记面，其余只读）；P0 纪律（文档字形一律 U+ 码位记法；禁 emoji 功能图标；禁紫粉渐变）。
- 编排者中转四点（本文档全部承接，见对应节）：①store 处方勘误 → §8.3（采纳设计师 DESIGN §8.2 C-16 文案）+ ADR-003；②C87 语法载体编排者预裁定（query info-string 围栏，DESIGN §C-4）→ §3.1 对齐锁定；③C-3 / C-6 裁定归架构师 → §1.5 / §4.6 裁定生效；④C-15 icon-paths.ts 拆分施工前置 → §6.3 落位方案。

## 0. 批 2 总览

### 0.1 施工序与改动面清单

| 施工序 | 特性 | 路线（Spec §2） | 新增 IPC | 新增磁盘写 | 新组件文件 | 新 lib/shared 模块 | core/main 面改动 |
|---|---|---|---|---|---|---|---|
| ① | C85 日历视图 | A | prefs:setViewState（批 2 唯一新增） | .kbmeta/prefs.json（PREFS_VERSION 2→3） | CalendarView.tsx | renderer/lib/view-state.ts | PrefsService（setViewState/normalize/迁移分支）+ ipc-handlers prefs 域登记 |
| ② | C84 数据库轻量视图 | A | 无（视图态落盘复用 prefs:setViewState） | 无 | DatabaseView.tsx | 无（shared/preview-text.ts 受控扩展） | 无（note:read/note:update 既有） |
| ③ | C87 文内查询块 | B+A | 无（复用 search:query） | 无 | QueryBlock.tsx | shared/query-block.ts | 无 |
| ④ | C86 块级引用与嵌入 | B+A | 无 | 无 | BlockEmbed.tsx | shared/wiki-refs.ts 与 wiki-links.ts 扩展 + renderer/lib/block-embed.ts | 无 |
| ⑤ | C108 模板斜杠命令 | A | 无（复用 template:list） | 无 | SlashMenu.tsx | renderer/lib/slash-menu.ts | 无（TemplateService 零改动，.kbmeta/templates 专属写纪律不变） |

- 施工序论证：①② 纯渲染 + prefs 面（不动渲染管线，风险最低先行；② 的 prefs:setViewState 复用 ① 频道——两特性共用一次契约登记）；③ 依赖 react-markdown components 拦截模式（批 1 a/img override 面已建，ViewerEditor.tsx:716-799）；④ 为本批共享层最深改动（wiki-refs/wiki-links/headings 三模块受控扩展），置于 ③ 之后使 components 拦截模式已熟；⑤ 独立编辑面（MarkdownEditor/命令面板），置末留缓冲。
- 依赖链落实（prd.md L238）：C84 属性列直接消费 store.notes 中 Note.meta.custom（types.ts:39 C83 custom 段——note:list 返回 Note[] 全量 meta，**属性列零逐行 IPC**，ipc.ts:275-281 NoteListPayload.notes 实读核验）；C87 查询执行复用批 1 搜索两路编排（SearchBar doSearch 同款）；C86 锚解析复用 C83 之外的标题族单源（headings.ts）与 wiki 词法族（wiki-refs.ts）。

### 0.2 视图清单对照（Spec §7 批 2 五行）与列表区分支优先级链

| Spec §7 视图 | 落位 | 本文档 | DESIGN.md |
|---|---|---|---|
| 日历视图 | 列表区 viewMode=calendar | §1 | §1.1-1.8 |
| 数据库视图 | 列表区 viewMode=database（列表列视图模式 + list-header 分段控件） | §2 | §2.1-2.9 |
| 查询块 | 正文内嵌块（非列表区） | §3 | §3.1-3.8 |
| 块级引用与嵌入 | 正文内嵌块 | §4 | §4.1-4.9 |
| 模板斜杠菜单 | 编辑态「/」浮层非模态 | §5 | §5.1-5.9 |

- ItemList.tsx 分支优先级链（现状 :386-554 四分支 viewTrash>viewTodos>searchHits>normal）增量插入 viewMode 组件：`viewTrash > viewTodos > searchHits > viewMode(calendar|database) > normal`。语义论证：回收站/待办/搜索 = 模态覆盖层（临时态），viewMode = 持久层背景视图——覆盖层优先链天然承载「互斥单主视图」（EARS 条款）；搜索态不清除 viewMode（持久层存活——返回搜索态时背景视图恢复，登记于 §1.3）。
- list-header 分段控件（DESIGN §2.1）：viewMode 三态切换（列表/日历/数据库）+ database 态下 dbSubView 二态（表格/看板）；控件 = 现有 list-header 行内追加（ItemList.tsx:567 面），按钮化 + aria-pressed（键盘可达）。

### 0.3 机制口径（ADR-003 三档表）

渲染层共享状态机制三档（批 1 QA test-report §6-4 + 设计师 DESIGN §8.2 C-16 文案采纳；批 2 起固化为标准机制，裁定全文见 docs/decisions/ADR-003）：

| 状态族 | 机制 | 既有先例 | 批 2 应用面 |
|---|---|---|---|
| 跨组件瞬态共享（同窗口） | 模块级信号源 + useSyncExternalStore | lib/attributes-toggle.ts / lib/related-panel.ts / lib/summary-state.ts | view-state.ts（§1.3）、slash-menu.ts（§5.4） |
| 跨会话持久 | prefs 频道（部分合并语义） | prefs:setTagColor/setMediaState（ipc.ts:181/505-514） | C85/C84 viewState（§1.2） |
| 组件内部 UI 态 | 组件本地 useState | ViewerEditor relatedOpen/attrsOpen | 浏览月份（§1.2）/ 编辑格单态（§2.2）/ 斜杠菜单开态（§5.2 信号源承载跨组件面） |

- store.ts 零触碰红线延续（批 1 任务书红线；summary-state.ts 头注 + ipc.ts:271-274 NoteListPayload 注释双证据面）。store **动作层受控增项**仅限「动作语义参数化」一类：§1.5 openDailyNote(date?)（ADR-003 首用）；批 4 C99 多标签分屏为预登记复用面。
- 零新增依赖红线延续（ADR-001）：五特性全纯原生——C85/C84 = DOM+CSS+既有 token；C87/C86 = 既有 remark/rehype 管线 + 纯函数模块；C108 = 既有 textarea API（MarkdownEditor insertAtCursor）。npm 依赖零新增；vendoring 零新增（图标 path 常量族见 §6）。

### 0.4 通用纪律（批级，spec §9 通用条款技术映射）

- 测试基线：批 1 终态 102 文件 / 1946 用例。本批增量 = 新文件红相位预写 + 受控登记面同步：动作计数守护 bulk-pdf-plan.test.ts:54-57（36→39，§6.5）；icon-governance.test（17→29 名 + 拆分行数断言，§6.3）；headings.test 全对象 toEqual 受控更新（lineIndex 增项，§4.4，QA §6-8 受控更新惯例）。
- 保护面零触碰：note-service 30 / bulk 31 / siyuan 族 192 / history 24 / draft-guard 8 / tokens 13。
- 窗口 960px 最小宽 / 键盘全路径（批级 EARS）：viewMode 切换、行内编辑、查询块、斜杠菜单全部键盘可达（各特性 EARS 映射表逐条）。
- global.css 新增 = 末尾追加段（批 1 纯追加链先例 iter-1→iter-5 严格前缀零改写）。
- 文件拆分纪律（Spec §11 坑 #12）：新组件文件承载分支体（ItemList.tsx 620 行为存量豁免——本批增量以新文件外提，ItemList 增量控制在 ~50 行内）；MarkdownEditor.tsx 271 行增量 ~50-60 行（状态机 reducer 外提 lib 纯函数，§5.2）。
- 文档内字形一律 U+ 码位记法（P0）；本文引用待办框字形处作 U+2611（checked）/ U+2610（unchecked）记法。

## 1. C85 日历视图

### 1.1 数据面：投影语义锁定

- 投影源：store.notes 过滤集（filterNotesByAdvanced 同源收敛——renderer/lib/advanced-filter.ts:170，ItemList.tsx:192 既有消费面同款；侧栏类型/标签过滤语义零变化）。
- 日期投影字段：updatedAt 本地日期切片（设计师 C-2 锁定）：`localDateStamp(new Date(note.updatedAt))`——updatedAt 为 ISO 8601 UTC（types.ts:33-34），本地日期 = 时区正确语义。时区纪律：本地日历算术只用本地构造器/getter（new Date(y, m, d) / getDay / getDate），禁 getUTC* 直出——EARS 跨时区条款由 localDateStamp 单源承载（renderer/lib/templates.ts:140-149 既有词族复用）。
- 点阵计算：`Map<dateKey, count>` useMemo 单次遍历（O(n)，n=笔记数——千级规模性能无虞，§10）；dateKey = 本地日期字符串（yyyy-MM-dd，localDateStamp 同款）。
- 月格构建：当月天数 = `new Date(y, m + 1, 0).getDate()`；前置空白 = `(new Date(y, m, 1).getDay() + 6) % 7`（周一起始）；5-6 行动态（月跨度）；闰年 2/28-29 自然覆盖（本地日历算术零特判）。
- 日面板行 = 该日（updatedAt 本地日期切片 == 所选日）的笔记行：标题 + 置顶图标（pin-star 批 1 已迁移面）+ 时间微行（updatedAt 切片 yyyy-MM-dd HH:mm——list-item-time 同词族，ItemList.tsx:369）；行点击 = selectNote（既有动作，零新 IPC）。
- 明确不做：月格内不投影笔记内容（点语义 only）；日历面零写操作（§1.7）。

### 1.2 视图态模型与 prefs:setViewState 契约（PREFS_VERSION 2→3）

类型面（shared/types.ts 只增）：

```ts
export type ListViewMode = 'list' | 'calendar' | 'database';   // C85/C84
export type DbSubView = 'table' | 'board';                     // C84
// PrefsData（types.ts:177）追加：
//   viewState?: { viewMode?: ListViewMode; dbSubView?: DbSubView }
// 零键增量惯例：键缺失 = 默认（list / table）——C46「可选键省略」惯例同款
```

- 频道面（shared/ipc.ts）：`prefs:setViewState` 为批 2 唯一新增频道（全列受控登记见 §7.1）；KbApi += `prefsSetViewState(payload: PrefsViewStatePayload): Promise<IpcResult<PrefsData>>`。
- 载荷语义：PrefsViewStatePayload = 两字段皆可省略的部分合并（PrefsSetMediaStatePayload ipc.ts:505-514 先例——「省略字段 = 保持当前值」）；非法值静默忽略回落默认（宽松规范化族——零 VALIDATION 面，setMediaState 同款）。
- 主进程面：prefs-service.ts 新增 `setViewState(patch)`（部分合并 + normalizeViewState + 既有原子写/串行链复用，返回全量 PrefsData）；ipc-handlers.ts prefs 域登记（handle → services.prefs.setViewState → toError 信封）；preload 白名单 += prefsSetViewState。
- PREFS_VERSION：constants.ts:158 由 2 → 3。迁移分支（prefs-service.ts 版本处理面）：
  - `version === 2` 新增分支：读齐（既有字段 normalize 照旧）+ viewState 键**不主动补写**（零键增量惯例优先——键缺失 = 默认语义天然成立；首次 setViewState 写即自然落盘）+ version 字段回写 3 + 写回失败非阻塞（下次写操作自然落盘——C46 v1→v2 先例族）。
  - `version === 1` 既有分支扩展至 v3 形状（v1→v3 直达读齐）。
  - `version > 3` 隔离（*.corrupt-<ts> + 空档，既有分支零改动）。
- 降级面诚实登记（C46 OQ3 红线族风险继承）：v0.17.0（PREFS_VERSION=2）读 v3 文件 → version!==2 → 隔离 + 空档（pin/recent/历史丢失面）。缓解：备份白名单已含 prefs.json（可恢复）+ CHANGELOG v0.18.0 发版说明登记降级风险。
- 浏览月份**不落盘**（设计师 §1.1 锁定）：组件本地态（三档表「组件内部」档）；「今天」按钮 = 月导航回当前月并选中今日。

### 1.3 lib/view-state.ts 动作绑定层模块（渲染层新增）

机制族 = 模块级信号源（瞬态档）+ prefs 频道（持久档）两级组合（ADR-003 三档表）：

- 状态面：viewMode/dbSubView 模块级信号源（toggleListeners + useSyncExternalStore 订阅族——lib/summary-state.ts 先例）；切片记录单点 = api/kb.ts prefsGet 拆包处记录（recordViewStateSlice——summary-state.ts recordNoteListSummary 同款拆包记录面，store 零涉入）。
- 动作面：`setViewMode(mode)` / `setDbSubView(sub)` 编排单点——模块态变更 + 互斥收敛（store.set({ viewTrash: false, viewTodos: false })——覆盖层互斥；此为**动作语义收敛**而非共享状态面触碰，ADR-003 动作层受控增项面第二例）+ prefs:setViewState 写 fire-and-forget best-effort（静默 catch——setMediaState 调用面先例：失败非阻塞，本地态已生效）。
- 导入纪律：本模块属「动作绑定层」同族（shortcut-table.ts:38-41 头注惯例——允许 import store/kb，不得 import 组件）；该惯例由 shortcut-table 单点扩为模块族，ADR-003 登记。
- viewSignature 增项（ItemList.tsx:216-228）：+= viewMode + dbSubView（列表重建签名——防陈旧视图残留；C84/C85 共用一次增点）。
- computeVisibleIds 增项（store.ts:1424-1442）：`viewMode !== 'list'` → 返回 []（防御分支——viewTodos :1407-1410 同款形态；normal 分支零渲染，calendar/database 由新组件接管）。
- 搜索态语义：searchHits 优先于 viewMode（§0.2 覆盖层链）；清除搜索后背景视图恢复 viewMode 持久值（不清除——登记为设计决策，DESIGN §1.1 同口径）。

### 1.4 渲染面落位（CalendarView.tsx 新组件）

- ItemList 分支增量：`viewMode === 'calendar'` → `<CalendarView />`（分支体外提新组件文件——坑 #12；ItemList 增量 ≈30-50 行：分支 + import + viewSignature 增项）。
- CalendarView 结构（DESIGN §1.2-1.8 契约）：月导航头（上月/下月/今天按钮 + 月标题「2026年12月」+ 分段控件）/ 月网格（7 列 weekday 头周一起始 + 日格）/ 日面板（所选日日题「12月23日 · 3 篇」+ 当日列表）。
- 日格：日期数字 + 点（count ≥ 1 时，--accent 系 token 圆点）+ aria-label「12月23日，3 篇笔记」（EARS 可访问性条款）；今日格高亮（--accent 族 token，禁紫粉——P0）；所选日格高亮（描边态）。
- 两段式点日期（设计师 §1.2 锁定）：月格点击 = 选中该日（日面板刷新）；「创建每日笔记」动作仅在日面板空态/操作位——零误创建面（点月格绝不创建）。
- 日面板空态：EmptyState（标题「该日没有笔记」/ 描述「为这天创建每日笔记，或在月格中选择其他日期」/ 动作按钮「创建每日笔记」→ `openDailyNote(selectedDate)`——§1.5 参数化面）。
- 图标：calendar-days（新登记 §6.4，描边语汇 16px）；月导航用 chevron-left/chevron-right（§6.4）。全文零 emoji 字形。

### 1.5 C-3 裁定：openDailyNote(date?) 参数化（ADR-003 动作层受控增项首用）

编排者中转 ③ 裁定归架构师——**裁定生效**：

- 现状：store.ts:1066-1086 openDailyNote 为 today-only（dailyNoteTitle(new Date())——lib/daily-note.ts:14-16；pickDailyNote :22-30 命中即 selectNote；未命中 createNote → refreshNotes → selectNote → tryBeginEditing → statusMessage「已创建今日笔记」）。
- 裁定：签名参数化 `openDailyNote(date?: Date)`——缺省实参 = new Date()（今日语义字节等价，既有全部调用面零回归）；非法 Date（isNaN 守卫）→ 今日回落（防御性，零新错误面）；非今日日期：title = dailyNoteTitle(date)（命名词族不变——每日笔记标题格式单源）+ statusMessage「已创建 {YYYY年M月D日} 笔记」（日期表述从 localDateStamp 词族；文案设计师/QA 可微调——登记不阻塞）。
- 机制口径：store「动作层受控增项」（动作语义参数化）非共享状态面触碰——ADR-003 首用案例；批 4 C99 多标签分屏预登记复用面（动作参数化模式可延用）。
- 施工纪律：store.ts 改动仅限 openDailyNote 函数体参数化 + statusMessage 分支（增量 ≤15 行）；测试面：store 动作测试受控增项（date 实参语义 + 非法值回落）。

### 1.6 EARS 技术映射（spec §9 C85 条款）

| EARS 条款（spec §9 原文要旨） | 技术映射 |
|---|---|
| When entering calendar view, the system shall project month cells by note dates | §1.1 updatedAt 本地日期切片 + Map<dateKey,count>；§1.3 viewMode='calendar' 分支 + §1.4 CalendarView |
| When a date is clicked, the system shall show that day's notes (empty state guides daily-note creation when none) | §1.4 两段式点日期 + 日面板；空态 → openDailyNote(selectedDate)（§1.5 参数化） |
| Month navigation (prev/next/today) shall be available | §1.4 月导航头；「今天」= 回当前月并选中今日（§1.2 浏览月份本地态） |
| View state shall persist across sessions | §1.2 prefs viewState（PREFS_VERSION 3）+ §1.3 recordViewStateSlice 拆包记录 + setViewMode 落盘 |
| 批级：键盘全路径 / 960px | §1.4 分段控件与日格按钮化 + aria-label/aria-pressed；日面板与月网格纵向堆叠响应 |

### 1.7 C85 明确不做

- 无周视图/议程视图/周数列（Spec §7 日历行锁定月格 only——范围纪律）。
- 月格内不投影笔记内容/标题（点语义 only）。
- 无日历面多选/批量操作/拖拽（零新交互面）。
- 浏览月份不落盘（§1.2 登记）。
- 日历面零笔记写操作（创建每日笔记走既有 openDailyNote 链路——§1.5 参数化非新写面）。

## 2. C84 数据库轻量视图（只读投影 + 属性行内编辑）

生效裁定口径（OQ2 代理裁定，DECISION-LOG 在案）：C84 = 只读投影 + 属性行内编辑——零对象模型 / 零 relations / 零汇总 / 零自动化。本节全部实现路线受该口径约束。

### 2.1 投影源与维度口径

- 投影源 = 过滤集（filterNotesByAdvanced 同源收敛——advanced-filter.ts:170；搜索高级过滤在 database 视图仍生效：viewMode 为背景视图，覆盖层优先 §0.2）。
- 行序：`sortNotes(notes, 'updated')` 固定口径（renderer/lib/note-sort.ts:27——updatedAt 倒序纯函数复用零新增；不依赖 store.notes 当前序假设——坑 #10 确定性纪律）。排序控件在 database 视图隐藏（设计师 §2.1 裁定理由在册：投影视图固定序、零排序配置面）。
- 列结构（DESIGN §2.2 契约）：标题列（标题 + 置顶图标）/ 类型列（TYPE_LABEL 词族 ItemList.tsx:54-59）/ 标签列（逗号分隔微行——font-size-micro + text-dim + 单行省略 + title 悬停全文）/ 属性列（各笔记 custom 键并集，**按字母序 ASCII 排**——C83 键序分区纪律族，system-design 批 1 §3.1/§3.2 字母序单源）/ 媒体列（§2.2 计数）/ 时间列（updatedAt 切片 yyyy-MM-dd HH:mm 微行）。
- 属性列数据面（实读核验闭合）：Note.meta.custom（types.ts:39）随 note:list Note[] 全量在店——**属性列纯 store.notes 派生，零逐行 IPC**；并集 = useMemo 单次遍历投影集。键序字母表纪律与 C83 序列化键序一致（读侧零转换）。
- 媒体计数：shared/preview-text.ts 受控扩展 `countMediaReferences(body): { images; videos; audios }`——detectMediaReferences（preview-text.ts:132）同源检测 helper 重构（现布尔 API 零变化：语义保持，计数为同源派生）；扩展名判定复用 VIDEO_EXTS/AUDIO_EXTS（constants.ts 既有）。total = images+videos+audios；表格媒体列显示「N 项」；零媒体显示「—」（em dash，非 emoji）。
- 行渲染量级：投影集全量渲染（无虚拟化——§2.5 性能预评诚实披露；万级笔记性能暴露为批 4 C100 预登记面）。

### 2.2 表格视图与行内编辑写路径（OQ2 收窄强制）

- 行内编辑范围（设计师 §2.2 锁定）：**仅限既有键值修改**——编辑目标 = 该笔记 custom 段已存在键的属性格；零新键创建面（新增键唯一入口 = 属性编辑器 NoteAttributesSection 既有面，批 1）。
- 写路径 = read-modify-write（NoteAttributesSection.tsx:90-118 save 先例族）：`kb.readNote(id)` fresh（取最新 body/mtime）→ custom 段目标键改值 → `validateAttrValue` 前端预闸（constants.ts CUSTOM_ATTR_* 校验规则族——kebab-case 键白名单/值域）→ `kb.updateNote(id, patch: Note 全形态, baseMtimeMs)`（NoteUpdatePayload ipc.ts:283-288——patch 完整 Note + mtime 乐观锁）→ 成功 statusMessage「属性已保存」（NoteAttributesSection 同文案族）。
- 终闸：主进程 validateCustom（FrontmatterCodec 严写——批 1 已建零触碰）；前端预闸 = 体验面即时报错，终闸 = 正确性面兜底（纵深防御双闸——C83 批 1 纪律延续）。
- CONFLICT 面：mtime 不一致 → CONFLICT 信封（IpcErrorCode ipc.ts:240 五码族）→ 文案「笔记已被其他进程修改，请重试」族 + statusMessage error 级（NoteAttributesSection catch 面同款）。
- 交互态机：格双击或 Enter = 编辑态（input 承接当前值）；Esc = 取消还原；blur/Enter = 提交；**值未变 blur 零提交防御**（防空写面——updateNote 无变更不发起）；编辑中全局键状态机不受扰（input stopPropagation——斜杠菜单状态机 §5.2 同族纪律）。
- watcher 刷新泵：自身写入经 vault-watcher debounce 泵（vault-watcher.ts:74 族）自动回流 store.notes——投影自动反映，零新刷新面。

### 2.3 看板视图（类型固定四列——C-8  concurrence）

- 分组 = 笔记类型固定四列（设计师 C-8 锁定）：note/link/video/music（VALID_NOTE_TYPES constants.ts:67——恰四类型，类型词族零新造）；分组维度可配置 = 过度工程，范围纪律否决。
- 列内行序 = §2.1 同款（sortNotes 'updated'）；列头 = 类型名 + 计数徽标。
- 零拖拽（DESIGN §2.3 锁定）：看板 = 纯投影展示面——类型迁移仅经笔记编辑（type 字段变更走属性编辑器既有面）；零拖拽 = 零新交互契约面（拖拽语义/落点判定/冲突面全免）。
- 看板卡片 = 标题 + 类型徽标 + 时间微行（DatabaseView.tsx dbSubView 分支切换；卡片点击 = selectNote 既有动作）。

### 2.4 批量/排序/防御面

- BulkHeaderControls（ItemList.tsx:567 list-header 面）：database 视图隐藏（批量操作对象 = 列表面选择态——投影视图零选择交互面，零新批量语义）。
- viewSignature += viewMode + dbSubView（§1.3 共用增点）；computeVisibleIds 防御分支共用（§1.3）。

### 2.5 性能与全量重渲染防护（EARS 条款）

- 投影 = useMemo 派生 over store.notes（零逐渲染 IPC；派生链：过滤 → 排序 → 列值映射，单次遍历族）。
- 行内编辑态 = 单格组件本地态（编辑不引发全局重渲染）；提交 = 单笔记 updateNote（watcher 泵单路回流）。
- 诚实披露：投影全量 DOM 渲染在万级笔记下有性能暴露（无虚拟化/无分页——listAll 全量读取面批 1 已锁定）；批 4 C100 大库性能专项目登记（§10）。

### 2.6 EARS 技术映射（spec §9 C84 条款）

| EARS 条款（spec §9 原文要旨） | 技术映射 |
|---|---|
| When entering database view, the system shall project notes as list rows with columns (type/tags/attributes) | §2.1 列结构 + §2.3 dbSubView 分支；属性列 = meta.custom 并集派生（零 IPC） |
| When an attribute value is modified in row, the system shall write back to the note's custom attributes (with conflict detection) | §2.2 read-modify-write + mtime CONFLICT 族 + validateCustom 终闸 + 未变零提交防御 |
| When switching to board view, the system shall group notes by type | §2.3 类型四列固定分组 + 列内同序 + 零拖拽 |
| 批级：投影渲染不得引发全列表重渲染 | §2.5 useMemo 派生 + 单格本地态 + watcher 泵单路回流 |

### 2.7 C84 明确不做（OQ2 裁定口径逐条）

- 零对象模型 / 零 relations（关系面 = 批 1 C88 边界，不越界）。
- 零汇总（计数/求和/平均全免——投影 = 纯展示；媒体「N 项」为展示计数非汇总配置面）。
- 零自动化（规则/触发器/联动零面）。
- 零拖拽排序 / 零分组维度配置 / 零列显隐配置（固定列结构——范围纪律）。
- 零新键创建面（§2.2——编辑仅限既有键）。
- 零看板拖拽（§2.3）。
- 零选择态/零批量（§2.4）。

## 3. C87 文内查询块

### 3.1 语法载体锁定（编排者预裁定确认）

编排者中转 ②：**query info-string 围栏语法采纳锁定**（设计师 DESIGN §C-4 提案四理由在册；spec §9「Spec 锁定语法」缺口闭合确认）。本文档实现路线与 EARS 映射全部对齐该语法：

```
```query
tag:工作 type:note
```
```

- 判定规则（词法单源）：围栏 info string 首段 trim + toLowerCase === QUERY_BLOCK_LANG（'query'，大小写不敏感）；非 query 围栏零触碰（既有代码块渲染面零回归——``` 围栏状态机 FENCE_RE 族纪律，wiki-refs.ts:26-27 / wiki-links.ts:84-93 各模块副本惯例）。
- 语法边界登记：块内 = 单行或多行搜索表达式（search-syntax 词族全量：tag:/type:/task:/phrases/-excludes）；空表达式 = 错误态（§3.5）；嵌套围栏 = 不支持（内层 ``` 终止外层——围栏状态机天然语义，登记）。

### 3.2 shared/query-block.ts 模块定义（新）

纯函数模块（零依赖——ADR-001 红线；批 1 shared 纯模块体例同款）：

```ts
export const QUERY_BLOCK_LANG = 'query';                    // 围栏 info-string 词法单源
export const QUERY_BLOCK_MAX_RESULTS = 10;                  // C-5 锁定：cap 10
export function isQueryBlockLang(info: string): boolean;    // 首段 trim toLowerCase 全等判定
export function parseQueryBlockInput(raw: string): { ok: true; input: string } | { ok: false; reason: 'empty' | 'incomplete'; detail?: string };
export function buildQueryBlockTruncationNotice(shown: number, total: number): string; // 「仅显示前 10 条结果（共 N 条）」
```

- **明确否决** extractQueryBlockQueries（从 Markdown 源文本预扫描提取查询块的辅助函数）：零运行时消费者 = 过度工程（渲染层经 react-markdown parse 树 components.pre 拦截为围栏唯一消费源；无「源文本级预览」需求在册）——否决理由登记防施工轮复活。
- 词法约定文档化：parseQueryBlockInput 的错误分类供 §3.5 错误态映射（空值标记族复用 search-syntax empty flags 词族——search-syntax.ts:37-61 AST 面）。

### 3.3 渲染管线落位与块级隔离

- 拦截面：ViewerEditor ReactMarkdown components.**pre** 拦截（ViewerEditor.tsx:716-799 管线——remarkPlugins=[remarkGfm] / rehypePlugins=[rehypeRaw, rehypeCodeTables, rehypeHeadingAnchors] 零改动；spec §4「零新 remark 插件」纪律）：pre 子树判定 code.language ∈ query 词法族 → 渲染 `<QueryBlock input={...} />`；非 query → 既有代码块渲染零回归。
- 块级隔离：查询块为正文内嵌块——与 C86 嵌入块（§4.3）同属「块级表面」族；查询块内部**不再递归渲染**查询块/嵌入块（深度 1——零嵌套展开，登记）。
- cap 纪律（C-5 锁定）：结果渲染 ≤10 条 + 尾行截断提示 `buildQueryBlockTruncationNotice`（「仅显示前 10 条结果（共 N 条）」——诚实披露：cap 是展示面非查询面，count 来自全量命中）。

### 3.4 查询执行编排（两路复用）与结果面

- 执行 = SearchBar doSearch 同款两路编排（SearchBar.tsx:66-105 先例）：
  - 路 A（含自由词）：textTokens → `kb.searchQuery`（既有 IPC——search:query 频道零新增）→ filterHitsBySyntax 同款收敛；
  - 路 B（纯操作符）：parseSearchSyntax → buildOperatorHits（search-syntax.ts:263-271 内存过滤——store.notes 全量 in-memory，零 IPC）。
- 点击结果 = selectNote（设计师锁定：零定位——查询块结果行不携带 C48 定位语义，与 §4.5 块锚点击区分：块锚 = openNoteAndLocate，查询结果 = selectNote）。
- 头部计数 = 总命中数 N（架构师细化——诚实披露口径：头部显示 N，cap 尾行显示「仅显示前 10 条」；N 与 10 的关系对用户透明）。
- 查询块为**只读展示面**：零写操作、零持久化（块内容 = 笔记正文一部分，保存走既有草稿/提交链路）。

### 3.5 错误态分类

| 态 | 判定 | 呈现 |
|---|---|---|
| 空表达式 | parseQueryBlockInput → 'empty' | 错误态块：「查询条件不完整：请提供搜索表达式」 |
| 前缀缺值 | 'incomplete'（tag:/type:/task: 无值——search-syntax empty flags 词族映射） | 错误态块：「查询条件不完整：{前缀} 需要值」 |
| IPC 失败 | searchQuery 信封 ok=false | 错误态弱文本 + statusMessage 分类披露（INTERNAL/NOT_FOUND 族词表） |
| 零命中 | 命中数 0 | 空态弱文本「无匹配结果」（非错误——正常语义分支） |

- 错误态块样式 = 既有错误词族（--danger 系 token，禁紫粉 P0）；错误块不阻断同页其他块渲染（块级隔离——单块异常局部化）。

### 3.6 思源退化与披露

- 思源侧：query 围栏标记以**纯文本**显示（思源无该语法——OQ3 代理裁定「自定语法 + 思源退化纯文本」口径的直接应用；同步引擎字节透传零改动——围栏块在思源侧呈原文，语义零破坏）。
- 披露面（设计师 §3.2 文案采纳）：查询块脚注「查询块在本地实时渲染；思源侧此标记以纯文本显示」——渲染于块底部（微行 text-dim）。
- 同步链路零触碰（siyuan 族 192 保护面——§9 红线复核）。

### 3.7 EARS 技术映射（spec §9 C87 条款）

| EARS 条款（spec §9 原文要旨） | 技术映射 |
|---|---|
| When the body contains a query block (Spec-locked syntax), the system shall render live search results | §3.1 语法锁定（info-string 围栏）+ §3.3 components.pre 拦截 + §3.4 两路执行 |
| Results shall be capped and disclose truncation | §3.2 QUERY_BLOCK_MAX_RESULTS=10 + §3.3 cap 尾行提示（C-5） |
| Invalid or incomplete queries shall show an error state, not crash rendering | §3.5 错误态分类（块级隔离——单块异常局部化） |
| Degradation to plain text on SiYuan shall be disclosed | §3.6 脚注披露 + 同步引擎零触碰 |
| 批级：键盘全路径 | §3.4 结果行按钮化（selectNote 键盘可达） |

### 3.8 C87 明确不做

- 无查询块嵌套/递归（深度 1——§3.3）。
- 无查询结果内编辑/写面（只读展示——§3.4）。
- 无查询块持久化/模板化（块内容即正文，零新存储面）。
- 无 extractQueryBlockQueries 源文本预扫描（§3.2 否决登记）。
- 无查询块内 C48 定位语义（结果行 = selectNote——§3.4；定位族唯一消费面为 §4.5 块锚）。
- 无新 IPC 频道（search:query 复用——§7.3）。

## 4. C86 块级引用与嵌入

生效裁定口径（OQ3 代理裁定）：自定 [[note#anchor]] 语法（笔记标题#块锚）+ 思源侧退化纯文本披露。语法为**自定扩展**——非思源块语法（思源块引用为 (块引用) 族，本库零生成零解析，§9 红线）。

### 4.1 语法与锚语义锁定

- 记法：`[[笔记标题#块锚文本]]`（wiki-link 词族扩展——WIKI_LINK_RE `/\[\[([^\[\]]+)\]\]/g` wiki-refs.ts:24 / wiki-links.ts:84-93 既有匹配面内加 '#' 段解析，正则本体零改动）。
- 锚 = 标题文本（headingKey 同族）：解析 = split 首个 '#'（标题段禁含 '#'——wiki 标题词族现状无 '#' 合法字符约定，登记词法边界）；锚匹配 = **normalizeHeadingText 双侧归一全等**（headings.ts:48-68 既有单源——架构师对设计师「trim 全等」的细化：markup 承载标题（如 `**粗体**` 标题）兼容，与大纲 headingKey 同族防口径分叉）。
- 多目标歧义：目标标题 ∈ ambiguousTitles（wiki-links.ts:224-284 computeLinkGraph 既有歧义面）→ 字面量退化（宁缺勿错纪律——同现有 wiki-link 歧义处理）。
- 片段语义（设计师 §4.1 锁定）：嵌入片段 = 锚标题起至**下一同级或更高级标题前**（递归深度 1——片段内不再展开嵌入/查询块；片段含围栏/行内代码原样——词法剥离口径随 wiki-refs FENCE_RE/maskInlineCode 族，spec §9「口径随 wiki-refs」条款落实）。
- 别名（|）不支持（UNCLEAR-1 既有登记族）：`[[note|alias]]` 现状字面量；`[[note#anchor|alias]]` 组合 → 整串字面量（'#' 前缀段判定失败即退化——§4.2 scanLine 扩展规则）。
- 独立行标记 = 块级嵌入表面；行内标记（正文中非独立行）= 链接形态（§4.3 架构师裁定——「内联嵌入」语义登记：嵌入 = 独立行块级表面，行内仅链接跳转）。

### 4.2 shared 扩展落位裁定（wiki-refs / wiki-links）

- **parseBlockAnchor 单源落位 shared/wiki-refs.ts**（spec §5 契约行「shared/wiki-refs.ts 扩展块锚」 honored）：`parseBlockAnchor(link: string): { title: string; anchor?: string } | null`——'#' 首段 split + 标题段 trim + 锚段 trim；`|`/空段组合 → null（字面量退化信号）。wiki-links.ts import 之——同层互引先例（daily-note/templates 双向词族；shared 层内互引零循环——wiki-refs 不 import wiki-links 现状方向不变）。
- wiki-refs.ts 受控扩展（rename 面）：scanLine（:77-89）titlePart 判定改经 parseBlockAnchor——**[[old#anchor]] 计入引用**（标题重命名改写面：rewriteWikiTitleRefs :147-195 整串匹配 → [[newTitle#anchor]]——锚段保留原样；字面量退化串零改写）。计数面 countWikiTitleRefs/scanWikiTitleRefs 同口径（#锚引用 = 标题引用）。
- wiki-links.ts 受控扩展（渲染图建面）：computeLinkGraph key 解析经 parseBlockAnchor——backlinks/outlinks **含块引用**（C88 相关面收益：块级引用参与相关笔记图谱，零新图建面）；ParsedLink += anchor?: string（**只增可选字段**——MCP 序列化零暴露：mcp-tools 面零触碰，批 1 测试零改动确认）；transformLine（:311-337）'#' 分支三态合成（§4.5）；transformWikiLinks（:343-371）签名 += notes?: Note[]（**只增可选参**——唯一消费者 ViewerEditor.tsx:154；MCP/同步引擎调用面零触碰——buildLinkGraph 单入口缓存 :295-301 键面需含 notes 参与判定？——**裁定：缓存键不含 notes**（图谱结构面与 notes 无关；锚存在性为渲染期查询非图建面——transformWikiLinks 合成链接时经 notes 参数即时判定，缓存语义零变化）。

### 4.3 渲染架构（splitBodyForEmbed / extractBlockFragment / BlockEmbed / a 组件扩展）

数据流（ViewerEditor 渲染面增量）：

```
body ──splitBodyForEmbed(body, graph, notes)──→ { segments: (text | embed{targetNoteId, anchorText, fragment})[] }
      └ 独立行标记（column-0 零缩进）且 parseBlockAnchor 成功且目标可解析且锚存在 → embed 段
      └ 其余（行内标记/锚缺失/笔记缺失/歧义/字面量退化）→ text 段（transformWikiLinks 既有面）
embed 段 ──BlockEmbed.tsx──→ 容器（标题微行 + 片段渲染）
片段 ──extractBlockFragment──→ transformWikiLinks(fragment, graph, notes) + 同款 ReactMarkdown 插件管线（深度 1：片段内零 splitBodyForEmbed 递归）
```

- **splitBodyForEmbed**（renderer/lib/block-embed.ts 新）：仅认**独立行标记**——行首 column-0 零缩进 + 整行仅一个 [[...#...]] 标记（行首缩进/列表延续/代码块内标记 → 行内形态处理；歧义回避纪律——坑 #8 词法族：FENCE_RE 状态机先剥围栏内文本再判定，maskInlineCode 同源）。解析异常（正则边界）→ 该标记回落行内形态（try/catch 块级隔离——单标记异常不破坏全页）。
- **extractBlockFragment(body, anchorText)**：锚标题定位（extractHeadings + normalizeHeadingText 归一匹配）→ 片段 = [锚标题行, 下一 level ≤ 锚 level 的标题行前)；锚缺失 → null（三态分流信号）。
- **BlockEmbed.tsx**（新组件）：容器 = 标题微行（「引自：{标题}」词族 + 跳转链接）+ 片段 ReactMarkdown 渲染（同款插件管线：remarkGfm + rehypeRaw/codeTables/headingAnchors + kbSafeUrlTransform——urlTransform 白名单零改动）；useMemo try/catch 预计算（解析异常 → 态② 形态回落——块级隔离）；片段内 a/img 组件 override 复用（嵌套链接可点——深度 1 内零递归展开）。
- **a 组件 KBNOTE 分支扩展**（ViewerEditor.tsx:746-779 面）：href 首 '#' split → idPart/queryPart；id = decode(idPart)；锚存在（extractHeadings+归一匹配，渲染期查询——§4.2 裁定非图建面）→ 态① 渲染（点击 = openNoteAndLocate(id, anchorText)——C48 复用零新定位机制）；锚缺失 → 态② 双段渲染（标题段 = renderWikiLink 同款可点内链 selectNote + 锚段 = 弱化 span：--wiki-unresolved 弱化色 + 虚线下划线 + title「未找到锚点「X」，点击打开笔记」；点击 = 跳笔记零定位——设计师 §4.2 锁定）；笔记缺失/歧义 → 既有 kbunresolved 分支（点击 = createNoteFromUnresolved(titlePart)——锚丢弃，C-10 口径登记 §4.5）。
- transformWikiLinks '#' 分支三态合成（transformLine 扩展）：可解析+可定址 → kbnote://enc(id)#anchor=enc(anchor) 合成；标题不可解析非歧义 → kbunresolved://enc(titlePart) 合成（显示文本 = 原始整串「note#anchor」）；歧义/字面量退化（parseBlockAnchor null）→ 不合成（字面量原样）。

### 4.4 headings.ts lineIndex 受控扩展

- HeadingInfo（headings.ts:14-23）+= **lineIndex: number**（标题所在行号——extractBlockFragment 片段边界计算消费）；extractHeadings（:90-163）单构建点填充（ATX 行 = 标题行；Setext = 段落起始行——Setext 下划线行语义归段落起点，登记）；computeCollapseSpans（:170-185）零改动（既有消费面不读 lineIndex）。
- 测试面：headings.test 全对象 toEqual 受控更新（QA §6-8 受控更新惯例——bulk-pdf-plan 动作计数同款纪律）；新增 lineIndex 断言用例（ATX/Setext/围栏内不提取 三族）。
- 纪律：lineIndex 只增不改既有字段（大纲/折叠/目录消费面零回归）；headingKey 单源零改动。

### 4.5 三态分流与点击纪律（C-10 concurrence）

| 态 | 条件 | 渲染 | 点击 |
|---|---|---|---|
| ① 锚命中 | 笔记可解析 + 锚归一匹配 | 态①：链接（标题#锚 全文可点）；独立行标记 → BlockEmbed 嵌入块 | openNoteAndLocate(noteId, anchorText)——C48 复用（store.ts:644 既有面；首匹配口径——多同名锚取首个） |
| ② 锚缺失 | 笔记可解析 + 锚不匹配 | 态②：标题段内链 + 锚段弱化 span（§4.3） | selectNote（跳笔记零定位——锚不存在） |
| ③ 笔记缺失/歧义 | 标题不可解析 / 歧义标题 | 态③：kbunresolved 弱化（既有分支；显示原始整串） | createNoteFromUnresolved(titlePart)——**锚级创建不做**（C-10 设计师锁定 concurrence：锚级创建 = 新创建语义面，超出「块级引用」范围；笔记级创建纪律不变） |

- 架构师裁定登记（设计师 §4.1 未决面）：**行内 + 双存在 → 合成内链**（非嵌入块）——块级隔离约束（独立行 = 嵌入表面；行内 = 链接形态）；「内联嵌入」一词在本文档语义 = 文内嵌入（独立行块级），登记防口径漂移。

### 4.6 C-6 裁定：思源退化披露面（编排者中转 ③ 裁定归架构师）

设计师 §4.9 两案（主案 = 同步引擎钩子披露；备选案 = 容器 title + 脚注 + 文档级）——**裁定：备选案为主案生效**：

- 披露三层：① 嵌入容器 title 属性「块锚嵌入 · 思源侧以纯文本显示」（悬停披露）+ C87 同款脚注词族（§3.6）；② 文档级：README/CHANGELOG v0.18.0 登记「[[note#anchor]] 为本地自定语法，思源侧呈纯文本」；③ 测试级：siyuan 族回归钉死退化行为（围栏/标记字节透传）。
- 主案否决理由（改动面与风险大于收益）：同步引擎钩子披露 = main→renderer 新披露频道面（IPC 受控登记新增 + siyuan 族 192 保护面周边改动）+ 同步引擎为批 1 最重保护面——为纯展示性披露承担契约面扩张，违背「披露面零新 IPC」纪律；备选案零 IPC 零引擎触碰，披露充分性（悬停 + 文档 + 测试三层）达 EARS「退化须披露」条款要求。
- 升级路径登记：若批 3+ 出现思源侧富披露需求（同步预览面），主案可重启（届时随 C94 MCP 补强批统筹契约面）。
- 同步红线（§9 复核）：C86 标记在同步链路**字节透传**（思源不识别 [[...#...]] → 呈原文，零破坏）；noteFingerprint（siyuan-sync-planner.ts:127-143）body 归一语义零变化——C86 标记不生成 (块引用) 族字形、不参与指纹（批 1 §3.6 证据链延续）。

### 4.7 EARS 技术映射（spec §9 C86 条款）

| EARS 条款（spec §9 原文要旨） | 技术映射 |
|---|---|
| When the body contains a block anchor reference, the system shall parse it and inline-embed the target fragment (fence/inline-code exclusion per wiki-refs) | §4.1 语法锁定 + §4.2 parseBlockAnchor 单源 + §4.3 splitBodyForEmbed（FENCE_RE/maskInlineCode 词法剥离）+ extractBlockFragment |
| When the anchor does not exist, the system shall show an unresolved weakened state (click discipline extended to block level) | §4.5 三态分流（态② 弱化 + 态③ 创建纪律；C-10 锚级创建不做 concurrence） |
| SiYuan degradation to plain text shall be disclosed (OQ3 ruling) | §4.6 C-6 裁定（备选案三层披露；同步引擎零触碰） |
| 批级：块级渲染不得破坏既有 wiki-link 行为 | §4.2/§4.3 只增不改（ParsedLink.anchor 可选 / transformWikiLinks 可选参 / 字面量退化串零触碰）+ wiki 族测试全量回归 |

### 4.8 C86 明确不做

- 零 (块引用) 思源语法生成/解析（OQ3 自定语法口径；同步字节透传）。
- 零锚级创建（C-10——态③ 仅笔记级创建既有纪律）。
- 零嵌套嵌入（深度 1——§4.3 片段内零递归）。
- 零别名支持（UNCLEAR-1 族延续）。
- 零新 IPC / 零 MCP 面暴露（ParsedLink.anchor 只增可选——序列化零触碰）。
- 零指纹面变化（noteFingerprint body 归一语义零改动——§9）。
- 零行内嵌入块形态（独立行 = 块级；行内 = 链接——§4.1/§4.5 裁定）。

## 5. C108 模板斜杠命令与变量增强

### 5.1 数据面与写路径

- 数据面：模板清单 = kb.templateList（template:list 既有频道——TemplateEntry ipc.ts:542-549：name/body/description；body 含 {{date}}/{{time}}/{{title}}/{{cursor}} 占位符原文）；数据源 = TemplateService .kbmeta/templates 专属写面（批 1 纪律——本特性**零改动**：斜杠菜单为只读消费面）。
- 写路径：模板插入 = 正文文本插入（insertAtCursor 既有面——MarkdownEditor.tsx:66-82）→ 草稿/提交链路（note:update 既有）——**零新写面、零 .kbmeta 写**（模板文件本身不因插入而变）。
- 内置 3 模板（lib/templates.ts:20-79 BUILTIN_TEMPLATES）+ 自定义模板（TemplateService 面）统一入菜单（findDefaultTemplate/自定义清单合并——TemplateDialog.tsx:27-31 customSummary 词族复用）。

### 5.2 触发与菜单状态机锁定

- 触发（C-11 设计师锁定）：**行首「/」**——光标前无字符或仅空白时键入「/」触发（行首判定 = 光标前文本 trim 为空；「/」为触发字符非内容字符——§5.3 移除语义）；IME 守护：`!e.nativeEvent.isComposing`（中文输入法组合期零触发——textarea keydown 既有面）。
- 菜单 = 浮层非模态（Spec §7 模板行锁定）：锚定光标坐标（textarea 行坐标测量——SlashMenu.tsx 组件本地态 + 信号源开态，§5.4）；零模态遮罩/零焦点劫持（编辑器焦点保持——键盘连续输入）。
- 菜单开启期 keydown 状态机（MarkdownEditor 增量——reducer 外提 lib/slash-menu.ts 纯函数）：

| 键 | 行为 |
|---|---|
| 可打印字符（含空格） | 过滤累积（fuzzyRank 词族——TemplateDialog.tsx:60-64 同款打分；正文零_intrusion：字符正常入正文） |
| Backspace | 过滤回退（过滤串为空 → no-op，菜单不关闭——「/」已移除语义见 §5.3） |
| ArrowUp / ArrowDown | roving 高亮线性 clamp（首尾不回绕——回绕为前端自由，登记非契约） |
| Enter | 选中高亮项（默认首匹配）→ 插入（§5.3）+ 关菜单 |
| Esc | 关菜单（「/」保留正文——设计师 §5.3 Notion 同族登记） |
| Tab | 关菜单 + 事件放行（焦点序既有语义零劫持） |

- 「/」触发字符处置（设计师 §5.2/§5.3 锁定）：选中插入时**移除触发的「/」**（替换语义——触发前缀非内容）；Esc 关闭时**保留「/」**（用户可能继续输入路径式过滤或手动删除——零吞字符纪律）。

### 5.3 插入与变量语义

- 插入 = `insertAtCursor(替换文本)`（MarkdownEditor.tsx:66-82 既有面）+ `applyPlaceholders`（templates.ts:99-114 既有纯函数——**零改动**）：
  - {{date}}/{{time}} = 插入时刻本地钟（localDateStamp/localTimeLabel :140-149——与每日笔记词族同源）；
  - {{title}} = **当前笔记 meta.title**（C-12 设计师锁定 concurrence；新建未保存笔记 = 空串——applyPlaceholders 既有 ctx.title 语义零改动；无标题语境「/」插入场景登记）；
  - {{cursor}} → 光标落位 = slashPos + cursorOffset（pendingEditorCursor 消费机制——MarkdownEditor.tsx:183-193 + store.ts:323/:453 先例族）；
  - **无标记 → 光标置于插入文本末尾**（架构师裁定——insertAtCursor 续接输入心智模型；applyPlaceholders「offset 0 = 正文起始」契约映射到插入流：无 {{cursor}} 时 cursorOffset 语义 = 插入段末端）。
- 选区语义：存在选区 → 替换选区（标准编辑语义——设计师登记面；「/」触发判定基于行首，选区态触发登记为边界：选区内键入「/」不触发——选区非行首语境）。
- 插入后菜单关闭 + 过滤态清零（信号源复位）。

### 5.4 命令面板双入口与 lib/slash-menu.ts 信号源

- 双入口：① 编辑态「/」触发（§5.2）；② 命令面板模板命令族（commands.ts template.new :344-350 既有面同族——面板内模板项选择 → 同插入管线；面板零新条目，模板子项复用 TemplateDialog 清单数据）。
- lib/slash-menu.ts（新，信号源族——related-panel.ts/attributes-toggle.ts 先例）：开态/过滤串/高亮索引模块级信号源 + useSyncExternalStore 订阅；**pending 槽位机制**：信号先于编辑器挂载（命令面板入口触发时 MarkdownEditor 未挂载）→ pending 保留至挂载消费（pendingEditorCursor 同款「先信号后消费」模式）。
- 导入纪律：动作绑定层同族（shortcut-table.ts 惯例——允许 store/kb import，禁组件 import）；模板清单获取 = 信号源内 kb.templateList fire-and-forget（缓存至菜单关闭——TemplateDialog :92/:107 空态/失败词族复用：「无匹配模板」/加载失败文案）。

### 5.5 Esc 层序与浮层纪律

- Esc 序表插位（shortcut-table.ts:50-61 终态序表）：**slashMenu 组末插位（tagColorPicker 后、终态 3 段前）**——设计师 §5.9/§10 锁定；closeTopLayer 链增项（四处同步义务：shortcut-table 序表 + closeTopLayer + 头注历史 + 测试——批 1 C88 relatedPanel 插位先例同款）。
- overlayOpen 不入 Esc 互斥面（斜杠菜单非模态——§5.2；Esc 仅关菜单不涉覆盖层）。
- 菜单开态与相关面板/属性面板互斥：无冲突（浮层 z 层级 + 焦点序天然隔离——登记核验项）。

### 5.6 EARS 技术映射（spec §9 C108 条款）

| EARS 条款（spec §9 原文要旨） | 技术映射 |
|---|---|
| When the user types "/" at line start in edit mode, the system shall show a non-modal template menu | §5.2 行首触发（C-11）+ IME 守护 + SlashMenu 浮层（非模态） |
| Typing shall filter templates; Enter inserts, Esc closes | §5.2 状态机表（fuzzyRank 过滤/Enter 插入/Esc 关闭「/」保留） |
| Placeholders shall be expanded on insertion (date/time/title/cursor) | §5.3 applyPlaceholders 零改动 + {{title}}=meta.title（C-12）+ {{cursor}} 落位 |
| Command palette shall expose template insertion | §5.4 双入口（面板模板子项复用清单数据） |
| 批级：键盘全路径 | §5.2 全键状态机（键盘连续操作零鼠标依赖）+ §5.5 Esc 序表插位 |

### 5.7 C108 明确不做

- 零模板文件写面（.kbmeta/templates 专属写纪律不变——斜杠菜单只读消费）。
- 零新占位符词族（{{date}}/{{time}}/{{title}}/{{cursor}} 四枚既有——扩展占位符 = 批 3+ 议题）。
- 零模板嵌套插入（插入文本不再触发「/」——插入瞬间关菜单天然阻断，登记）。
- 零菜单内模板预览/编辑（清单 = 名称 + 描述微行——预览面 = TemplateDialog 既有）。
- 零「/」 mid-line 触发（行首判定 only——C-11；mid-line「/」为普通字符）。
- 零模态/零焦点劫持（浮层非模态——Spec §7 锁定）。

## 6. icon 治理搭载与 icon-paths 拆分落位（C-15/C-20 承接）

批 2 = C110 治理长尾清零批（设计师 DESIGN §6.1 裁定：豁免登记册 8 条过渡条目 retire 条件均为「批 2 迁移后移除」+ 头注「批 2 触达时随扫描区扩展生效并同批退役」——全量迁移非触达搭载制；uiux §4.7 批 2 行名单与登记册 retire 条件双源一致）。本节为架构侧承接登记，迁移站点明细以 DESIGN §6.1 表为契约源（8 文件 9 名 13 字形站点：check-square/square/x/chevron-down/chevron-up/caret-right/rewind/fast-forward/alert-triangle——一名双站点收敛裁定 C-13 在册）。

### 6.1 施工纪律补充（架构侧登记）

- 注释面同步：ItemList.tsx:432 注释含 U+2611 字形字面量——迁移批随站点同步改写为 U+ 记法注释（iter-1 §3-6 注释纪律同款；登记册断言面只扫代码串不扫注释，零互扰）。
- 扫描区扩展生效（DESIGN §6.1 末段）：U+2191/2193/23EA/23E9/25B8/25BE/2023 扩展区码位入清零判定——icon-governance.test 断言面同步（QA/架构断言面，登记义务 DESIGN 附录 B 在册）。
- 豁免登记册收敛：8 条批 2 过渡条目随迁移同批移除 → 登记册归零至 shortcuts.ts D4 键位记号永久豁免 1 条（终态）。

### 6.2 待办框裁定 concurrence（C-20）与 OPEN-DECISIONS 闭环建议

- OPEN-DECISIONS.md 在册「ItemList 待办框 U+2611/U+2610 渲染终形态」批 2 设计议题（L19，Resolves When = 批 2 设计派发前）——设计师裁定（DESIGN §6.2）：迁移 Icon 组件（check-square/square 16px sm）。**架构师 concurrence**：理由四点在册（双源既定路径 / P0-1 主正则区全清——U+2611/2610 为登记册唯二主正则区遗留 / 描边统一语汇 stroke 1.5 vs 字体 glyph 字重漂移 / 成本近零）；aria-hidden 装饰面不变（EARS 可访问性零回归）；登记册「维持字形字符串」倾向注记的「内容忠实」语义由图标形态等价承载。
- 闭环执行建议（OPEN-DECISIONS 只追加+就地关闭铁律——归编排者）：L19 行就地关闭（状态 OPEN → RESOLVED + 裁定引用 DESIGN §6.2/本文 §6.2 + 日期）；不新增行。

### 6.3 icon-paths.ts 拆分落位方案（C-15 施工前置——编排者中转 ④）

触发事实（DESIGN §6.3 末段登记）：icon-paths.ts 现 245 行（≤300 硬上限 icon-governance.test L497-502）+ 批 2 增 12 名（9 迁移 + 3 新增，每枚含来源三行注释约 5-8 行）→ 预计 310-350 行，**必然超上限**——拆分预案（icon-paths.ts:73-74 自证：逼近 250 预警线按功能域拆分 + 聚合文件恒短）必然触发。架构侧落位方案（拆分执行归前端/架构，分工细则自由——DESIGN C-15 口径）：

| 文件 | 内容 | 预计行数 |
|---|---|---|
| icon-paths.ts（聚合入口，路径保留） | 双许可归属头注（~45 行：Tabler MIT / Lucide ISC 逐集如实标注先例体例）+ ICON_PATHS 聚合表 + IconName 类型导出 + 消费面 re-export（Icon.tsx/icon-governance.test 等既有 import 路径**零涟漪**——拆分对消费者透明） | ~120-150（恒短） |
| icon-paths-core.ts | 动作行/控件/导航族（含批 2 迁移 9 名主体 + chevron 对 + 既有动作族） | ~110-140 |
| icon-paths-objects.ts | 空态物件族（book-open/sliders-horizontal 等既有 ~7 名） | ~50 |
| icon-paths-media.ts | media 族（rewind/fast-forward 迁移名 + 既有媒体名） | ~20-30 |

- 纪律：per-file ≤300 硬上限（拆分后各文件余量充足）；每条目三行来源注释随条目迁移（许可披露不丢）；IconName 联合类型由聚合面导出（类型单源）。
- 执行时机：施工轮内「首次逼近 250 预警线」的迭代执行（C85 iter-1 或最早触达迁移名的迭代——前端施工自由度，方案锁定如上）；禁拖到超 300 后被动拆（预警线纪律）。
- icon-governance.test 同步（受控更新登记惯例——QA §6-8 先例族 33→34→35→36）：名单断言 17→29 名 + 新增 per-file 行数断言（拆分后四文件各自 ≤300）+ 豁免登记册 8 条 retire + 扫描区扩展（§6.1）——测试文件受控修改授权链盘点续篇（test-report §5.3 惯例）。

### 6.4 新增图标 3 枚登记（预算达标）

| 图标名 | 语义 | 落点 | 尺寸档 | 来源集 |
|---|---|---|---|---|
| chevron-left | 月导航上一月 | C85 月头行纯图标按钮（btn-sm + title/aria-label 双全） | 16px sm | Tabler（MIT）/ Lucide（ISC）双集均有——条目三行注释如实标注（先例体例） |
| chevron-right | 月导航下一月 | 同上 | 16px sm | 同上（与 caret-right 语义分立：导航 vs 折叠，命名不混用——C-13 收敛裁定面） |
| calendar-days | 日历/日期 | C85 日面板空态 EmptyState glyph | 24px lg | Lucide（ISC）原生名（book-open 同集先例）；或 Tabler calendar 族形择一 |

- 预算核算：新增 3 枚 ≤ uiux §4.10 每批约 5 枚纪律达标；「数据库视图约 5 枚」预估随 OQ2 收窄作废（分段控件与表格/看板全文本形态零图标——密度纪律）；topbar 零新增（D8 纪律零违反）；批 2 全部新表面零 emoji 字形零字符图标（P0）。

### 6.5 命令面板动作计数（36→39 顶格）与守护

新增 3 动作定稿（DESIGN §6.4 表逐字采纳——label/keywords/group/when 即定稿源）：

| 动作 id | label | keywords | group | when 守卫 |
|---|---|---|---|---|
| view.calendar | 日历视图 | ['日历','日期','月历','calendar','date'] | 视图 | 恒可见（互斥收敛：进入日历退出回收站/待办/搜索态——view.trash 先例 commands.ts:129 同族；§1.3 setViewMode 编排单点） |
| view.database | 数据库视图 | ['数据库','表格','看板','投影','database','table','kanban'] | 视图 | 恒可见（互斥收敛同上） |
| template.insert | 从模板插入 | ['模板','插入','斜杠','template','insert','slash'] | 动作 | 有选中笔记（note.attributes 同款守卫；§5.4 双入口同信号源） |

- 受控更新登记惯例（QA §6-8 三例先例 33→34→35→36）：bulk-pdf-plan.test.ts:54-57 计数断言 36→39 同批受控同步 + describe/it 标题登记 + commands.ts 头注释增量行三行（批 1 体例同款）。
- **批 3 零余量预警登记**：39 动作已近「搜索优先、浏览为辅」临界（uiux §5.5 设计侧预警口径）——批 3 若需 >3 动作须走分组折叠评审（新组评审纪律 + 面板顶层组 ≤5 认知负荷红线）；contract-guards it L148 限额断言面联动复核（QA §6-8 建议采纳）。

## 7. IPC 受控登记面（批 2 终版）

批 2 IPC 面纪律延续批 1：频道命名正则合规（domain:verb 词族）/ IpcResult 信封 / 五错误码族（ipc.ts:240）/ 受控登记三件套（ipc.ts 频道表 + preload 白名单 + ipc-contract.test 专属断言——C75/note:related 先例形态）。

### 7.1 新增频道全列登记（批 2 唯一：prefs:setViewState）

| 列 | 登记内容 |
|---|---|
| 频道名 | `prefs:setViewState`（prefs 域既有 8 频道族——ipc.ts:176-193 面；命名合规：domain:verb） |
| 载荷 | PrefsViewStatePayload { viewMode?: ListViewMode; dbSubView?: DbSubView }——部分合并语义（PrefsSetMediaStatePayload ipc.ts:505-514 先例：省略 = 保持） |
| 返回 | IpcResult<PrefsData>（全量 prefs——setTagColor/setMediaState 同族返回面） |
| 错误面 | 零 VALIDATION（宽松静默忽略非法值——setMediaState 同款纪律；INTERNAL 仅落盘失败） |
| preload | prefsSetViewState 白名单增项（KbApi ipc.ts:771-779  prefs 族注释区随批登记） |
| 主进程 | ipc-handlers.ts prefs 域 handle 登记 → prefs-service.setViewState → toError 信封 |
| 测试登记 | ipc-contract.test 专属断言（频道存在 + 载荷形状 + 信封形态——C75/note:related 先例形态；批 1 contract-guards 惯例续篇） |
| 消费面 | §1.3 setViewMode/setDbSubView fire-and-forget best-effort（C85/C84 共用——§2 零新增频道） |

### 7.2 类型面变更登记（非新频道同表受控）

| 变更 | 位置 | 性质 |
|---|---|---|
| PrefsData += viewState?（零键增量） | shared/types.ts:177 | 只增可选 |
| ListViewMode / DbSubView 类型导出 | shared/types.ts | 只增 |
| KbApi += prefsSetViewState | shared/ipc.ts:651-838 KbApi 面 | 只增 |
| transformWikiLinks 签名 += notes?: Note[] | shared/wiki-links.ts:343-371 | 只增可选参（唯一消费者 ViewerEditor；MCP/同步引擎零触碰） |
| ParsedLink += anchor?: string | shared/wiki-links.ts | 只增可选（MCP 序列化零暴露） |
| HeadingInfo += lineIndex: number | renderer/lib/headings.ts:14-23 | 必填增项（构建单点填充——headings.test 受控更新 §4.4；渲染层内部类型零 IPC 面） |
| countMediaReferences 导出 | shared/preview-text.ts | 只增（detectMediaReferences API 零变化） |
| parseBlockAnchor 导出 | shared/wiki-refs.ts | 只增 |
| QUERY_BLOCK_LANG 等导出 | shared/query-block.ts | 新模块（§3.2） |
| NoteListPayload / Note / FrontMatter | shared/ipc.ts:275-281 / types.ts | **零变化**（C84 属性列消费既有 meta.custom——§2.1 实读核验） |

### 7.3 逐特性既有频道复用清单（零新增佐证）

| 特性 | 复用频道 | 复用面说明 |
|---|---|---|
| C85 | note:create（经 openDailyNote 链）/ note:list（刷新泵）/ prefs:get | §1.5 参数化为动作层增项非新频道；prefs:setViewState 为 §7.1 唯一新增 |
| C84 | note:list / note:read / note:update | §2.2 read-modify-write 全既有（mtime 乐观锁 NoteUpdatePayload） |
| C87 | search:query | §3.4 两路编排（路 B 内存过滤零 IPC） |
| C86 | 零 IPC | 纯渲染层 + shared 纯函数（§4）；态③ 创建走既有 createNoteFromUnresolved → note:create 动作链 |
| C108 | template:list / note:update（经草稿提交链） | §5.1 只读消费 + 既有写入链；TemplateService 零改动 |

### 7.4 频道总数与推送面声明

- 频道总数 82 → **83**（唯一新增 prefs:setViewState；architecture.md §2 IPC 契约面台账随批更新——编排者登记义务）。
- 推送频道维持 7 枚零新增（kb:changed/onVideoProgress/syncProgress/bulkProgress/backupProgress/importProgress/windowCloseRequest 族——批 2 零推送面需求：C85/C84 视图态为拉取面，C87/C86/C108 零推送）。
- MCP 面零变化声明：14 工具零触碰（ParsedLink.anchor/transformWikiLinks notes 参均为渲染层内部——mcp-tools 序列化面零暴露；批 3 C94 MCP 补强为独立契约面）。

## 8. 批 1 文档勘误修订与交接议题处置

勘误纪律：batch1 文档仅勘误修订项可动（任务书约束）——本节为唯一登记面；三枚勘误就地修订于原文位置 + 本节登记 before/after 与权威链；其余章节零改动。执行日期 2026-12-24（批 2 架构轮）。

### 8.1 勘误①：§1.6 表 B 站点 16 码位笔误（U+1F3D6 → U+1F4D6）

- 位置：batch1/system-design.md §1.6 表 B 行 16（L177）。
- 原文：`U+1F3D6 [禁用示例]`；修订：`U+1F4D6 [禁用示例]`。
- 性质：表格列笔误（实际值 = book 形态 U+1F4D6；iter-1 已按实际值施工——ViewerEditor.tsx:391 注释「U+1F4D6 已退役」在册 + icon-governance.test 钉死 \u{1F4D6 断言 + DESIGN §1.3 行 14 双佐证——QA iter-1 notes §3-1 核验记录）。零行为影响（文档笔误修正）。

### 8.2 勘误②：§5.1 步 4 选句公式「首句加成 ×1.5」乘法读法 → 分子加法 +1.5

- 位置：batch1/system-design.md §5.1 步 4（L619）。
- 原文：「首句加成 ×1.5（首句优先——…）」乘法读法；修订：公式改为 `score = (Σ 句内 token 频次[标题词×2] + 首句加成 1.5) / √(句码点数)`——**分子加法**读法。
- 权威链：QA test-report §6-2（iter-5 §5-1/A1 批复在案）——乘法读法与「标题词 ×2」夹具断言集数学不可满足（逐例验算：乘法下 S1 首位加成 3.402 恒胜 S2 标题句 3.0 与断言矛盾）；实现取加法读法 24 例全绿（编排者放行——任务书「算法口径以 24 例断言反推为准」+ test-plan §5.1「不得弱化断言」双依据）；实落 summary.ts:24-35 头注「首句加成口径」偏差登记 + :84 FIRST_SENTENCE_BONUS=1.5。
- 边界登记：若日后裁定回归乘法读法，夹具断言需 QA 侧修订（非施工域可裁定——QA §6-2 口径原样承接）。

### 8.3 勘误③：store 处方（system-design §5.3「store 同步更新」+ DESIGN §4.1「setViewerPanel 联合类型扩展」）

- 编排者中转 ① 处置：设计师 DESIGN §8.2 C-16 已备勘误脚注文案——**架构师核对后采纳其文案逐字落笔**（口径一致无分歧：§8.1 事实核对五证据面 related-panel 头注/attributes-toggle/summary-state observable/互斥 effect/本地态均实读核验成立；语义等价论证——互斥行为零差/Esc 序表零差/持久化零差，红线 > 处方优先级判断正确）。
- 执行面三处：
  1. batch1/system-design.md §5.3（L680）KbApi.noteList 注释「渲染层 api/kb.ts 拆包与 store 同步更新」→ 修订为实落机制标注（api/kb.ts 拆包记录面 + lib/summary-state.ts 模块级 observable——store.ts 零触碰纪律；证据：ipc.ts:271-274 NoteListPayload 头注自证「store.ts 零触碰纪律」）。
  2. batch1/DESIGN.md §4.1（L322 后）插入 C-16 勘误脚注（文案逐字采纳 DESIGN §8.2 第 1 条）；§7 L505 互斥组行加勘误指向标注（同族处方面同步登记）。
  3. 机制族裁定固化 → **ADR-003**（docs/decisions/ 新文件——任务书「+ ADR 若需」授权面；三档表 + store 动作层受控增项惯例 + 勘误事实/等价论证 + 批 4 C99 预登记）。
- QA §6-4 建议承接：「若批 2 仍守 store 零触红线，设计文本应改处方为『组件本地态/模块级信号源』族」——本文档 §0.3 三档表即该改法的制度化（批 2 全文零 store 联合类型处方复述）。

### 8.4 A2 处置：C92 全库失败文案定稿与标记路径族登记（非勘误——批 1 文档不动）

QA §6-3 登记批 2 设计轮定稿项，本文档承接定稿（batch1 文档非勘误项零改动）：

- 全库失败文案定稿：**「摘要生成失败，将在下次启动时重试」**（单篇「摘要生成失败」批 1 已锁——全库态补锁；与单篇文案族句式对齐）。
- 标记路径族语义入册：`.kbmeta/summaries/!fail-note` / `!fail-vault`（constants.ts:220-223 SUMMARY_FAIL_MARKER_NOTE/SUMMARY_FAIL_MARKER_VAULT 已实现——kb:changed 标记路径族零新频道披露；invalidateChanged 对标记路径 no-op 钉死——P0 防御面批 1 在册）。
- 披露链路登记：标记文件 → watcher kb:changed → invalidateChanged no-op（不污染摘要缓存）→ 下次启动重试语义（summary-scheduler 首算窗口）。

### 8.5 QA advisory 九项闭环对照（test-report §6 逐条）

| # | 议题 | 批 2 处置 |
|---|---|---|
| 1 | 种子文件名分隔符变体统一 | 归批 2 QA 轮（测试文件自身口径瑕疵——非文档勘误非施工面；实现取宽提取双兼容语义不变；QA §6-1 建议原样采纳入批 2 QA 任务书） |
| 2 | 选句公式 ×1.5 读法勘误 | **本文档 §8.2 闭环**（勘误②就地修订 + 登记） |
| 3 | 失败披露文案未锁项 | **本文档 §8.4 闭环**（全库文案定稿 + 标记路径族入册） |
| 4 | store 处方勘误 | **本文档 §8.3 闭环**（C-16 文案采纳 + 三处执行面 + ADR-003） |
| 5 | 夹具一致性互检纪律 | 采纳入批 2 QA 轮纪律（红相位登记后互检三步——QA §6-5 原文口径；架构侧背书：两枚同根因事件在案） |
| 6 | 待办框 U+2611/U+2610 批 2 登记面 | **本文档 §6.2 闭环**（C-20 迁移裁定 concurrence + OPEN-DECISIONS 就地关闭建议归编排者） |
| 7 | 「属性已保存」文案微调 | 登记不阻塞：C84 §2.2 行内编辑沿用「属性已保存」同族文案（成功态零计数——属性格单键提交语义天然无计数需求；句式与既有族对齐）；微调议题（计数携带）归批 3+ 设计轮非本批锁定项 |
| 8 | 命令面板动作计数守护惯例 | **本文档 §6.5 闭环**（36→39 受控同步 + 头注增量行 + 限额断言联动 + 批 3 零余量预警） |
| 9 | C83-③ EmptyState 引导条款缺口补登 | 归编排者台账补登（test-report §7.3 建议原样承接：rig 视觉走查面核验 + 与 #6 同轮处理为宜——批 2 rig 轮登记；实现已落地零施工面） |

### 8.6 rig P2 六项处置承接（DESIGN §7 核对）

| P2 | 设计师处置 | 架构师承接 |
|---|---|---|
| P2-1 动作行 960px 折行 | 不实施（分组收纳无效/溢出菜单有效但非锁定项/图标化否决）；more-horizontal 预登记不激活 | concurrence（批 2 动作行零新增按钮——C85/C84 入口 = list-header 分段控件；折行现象维持现状防御在位） |
| P2-2 glyph 色决策点 | 维持 --text-dim（实算达标有余量/accent 配额保护/基调纪律/升级路径保留） | **concurrence 闭合**（C-19）：批 2 日历今天标记/列表选中态已使 accent ≤2 配额趋紧——glyph 全面 accent 化系统性击穿配额红线；再评估触发器 = S4 走查「整体过于沉寂」非批 2 默认 |
| P2-3 snippet 命中片段去记号 | advisory 提请编排者裁定（设计侧倾向搭载；extractPreviewText 同族纯函数 ~20 行；索引层零触碰） | **架构师侧意见**：技术面认可（渲染层剥离/热路径零触碰/三表面同语汇收益）——但批 2 施工序已饱和（五特性 + icon 治理搭载），ItemList 批 2 触达面为分支增量非搜索行；建议归批 3 搭载（C94 批搜索面协同）或编排者独立裁定小搭载（成本近零非阻塞） |
| P2-4 面板悬浮形态登记 | 登记闭环（批 2 零新增此类面板——C108 菜单 z 45 阶梯登记） | concurrence（§5.5 Esc 互斥面登记一致） |
| P2-5 C88 加载轻文本捕获窗口 | 接受登记（诚实披露纪律正确） | concurrence（零动作） |
| P2-6 种子稀有字 artifact | 接受登记（非应用缺陷） | concurrence（零动作） |

## 9. 思源兼容红线复核（批 2 逐条）

| # | 红线 | 批 2 涉及面 | 复核结论 |
|---|---|---|---|
| 1 | 同步引擎零触碰（siyuan 族 192 保护面） | C86 块锚标记 / C87 query 围栏均**字节透传**（思源不识别 → 呈原文纯文本，语义零破坏）；同步引擎代码零改动 | 合规（§3.6/§4.6；披露走备选案零引擎面） |
| 2 | noteFingerprint 零副作用延续（批 1 §3.6 证据链） | C86/C87 标记不参与指纹（body 归一语义零变化）；C84 属性 custom 段不参与指纹（types.ts:35-39 既有登记「不参与 noteFingerprint（思源零副作用）」）；C85/C108 零 body 语义变化 | 合规 |
| 3 | (块引用) 思源块语法零生成零解析 | C86 = 自定 [[note#anchor]] 语法（OQ3 代理裁定）；rewriteWikiTitleRefs 改写面输出 [[newTitle#anchor]]（本地语法族）；思源块语法族全程零触碰 | 合规（§4.2/§4.6） |
| 4 | front-matter 零新增键 | viewState 落 prefs.json 非 front-matter；C84 复用 C83 既有 custom 段；批 2 零 front-matter 键增量 | 合规 |
| 5 | 倒排索引面零触碰（INDEX_FILE_VERSION=1 不变） | C86 custom/标记不入倒排（types.ts:37 同族登记）；C87 查询块为渲染层消费面零索引参与 | 合规 |
| 6 | .kbmeta 结构纪律 | C85 仅 prefs.json viewState 字段增补（PREFS_VERSION 2→3 迁移 §1.2——结构版本化+读齐迁移 spec §10 兼容性条款落实）；C108 TemplateService .kbmeta/templates 专属写面零改动；批 2 零新 .kbmeta 目录 | 合规 |
| 7 | 写入三纪律沿用（原子写/mtime 乐观锁/路径穿越防护——spec §10） | C84 行内编辑经 note:update 既有闸（mtime 乐观锁 + CONFLICT 族 §2.2）；C85 prefs 写经 PrefsService 原子写链；C108 零新写面 | 合规 |
| 8 | kbSafeUrlTransform 白名单（坑 #8 纪律） | C86 合成链接 kbnote://id#anchor=enc(anchor) 片段形态——scheme 级白名单天然合法；**施工轮核验项**：若 transform 实现为整串匹配须补白名单登记；渲染管线改动配 wiki 族双链全量回归（§4.7） | 登记（核验项非阻塞） |

## 10. 性能预评与索引面落位

### 10.1 六维预评（architecture §3 框架，逐特性）

| 特性 | 数据量 | 渲染 | IPC | 索引 | 内存 | 启动 | 总评 |
|---|---|---|---|---|---|---|---|
| C85 | Map O(n) 单次遍历（千级笔记毫秒级） | 月格 ≤42 格 + 日面板行（单日计数级） | prefs 写 fire-and-forget | 零触碰 | viewState 2 键 + Map 瞬态 | prefsGet 既有拆包记录面零新增加载 | 局部（低风险） |
| C84 | 投影派生 O(n×列数) useMemo | 全量 DOM 行（**诚实披露**：万级暴露 → 批 4 C100 预登记 §2.5） | 行内编辑单笔记 read+update（用户触发低频） | 零触碰 | 并集派生瞬态 | 零 | 局部（全渲染暴露登记） |
| C87 | 查询块数 × 搜索（渲染 cap 10） | 块级（结果行 ≤10 + 尾行） | search:query 既有（万条检索 <1s 验收线零退化——search-service.ts:141-149） | 零触碰（只读消费） | 瞬态 | 零 | 局部 |
| C86 | 片段提取 O(body 行数)×嵌入块数 | 片段管线（深度 1 零递归展开） | 零 | 零触碰（computeLinkGraph 建期面块引用参与——O(links) 线性增量） | lineIndex 增项（HeadingInfo +1 number × 标题数——KB 级可忽略） | 零 | 局部 |
| C108 | 模板清单（内置 3 + 自定义计数级） | 菜单 ≤十余行 + fuzzyRank 过滤 | template:list（开菜单 fire-and-forget 缓存） | 零触碰 | 信号源瞬态 | 零 | 局部 |

- **批 2 零新增缓存/索引面声明**：全部派生为 store.notes / 笔记 body 上的 useMemo 纯计算——无跨会话派生数据 → 零新 .kbmeta 目录、零索引版本变化、零 persist 面变化（架构 §3 预评框架「索引/持久化」两维零新增）。
- 热路径三线零触碰（spec §10 性能纪律：listAll 全量读 note-service.ts:248-263 / 索引 persist search-service.ts:80 / watcher 防抖窗 vault-watcher.ts:74）——批 2 零触碰；C84 自身写回流走 watcher 既有泵（§2.2，坑 #4 纪律）。

### 10.2 related-notes-service 缺口诚实披露（批 1 教训承接——本批必须明确落位或诚实披露）

- 事实：core/related-notes-service.ts 确认仍缺（test-report §7.2 行 6 在册：「架构落位清单在列、任务书测试范围外；编排者登记施工后补 core 服务测试」）；C88 相关面现行为渲染层 computeLinkGraph + related-panel 信号源（批 1 实落面，功能完整）。
- **批 2 处置：不回填**。理由：① 施工序饱和判定（五特性 + icon 治理搭载已满容量——批 1 related-notes-service 缺口教训恰为「范围外缺口未明示」，本处明示而非静默）；② C84-C108 零相关数据消费面（无依赖）；③ C86 块引用参与 computeLinkGraph 为渲染层建期面收益（§4.2），不依赖 core 服务。
- 落位建议：批 3 C94 MCP 补强轮（get_related 工具同源数据面——双端同源一服务两消费：渲染层 related-panel + MCP 端 get_related；编排者批 3 任务书登记）。
- OPEN-DECISIONS 登记建议（归编排者，只追加纪律）：新增 OPEN 行「related-notes-service 增量服务落位 = 批 3 C94 轮（双端同源）」，Resolves When = 批 3 施工交付。

## 11. 已知坑与纪律对照（spec §11 十二坑表批 2 相关行）

| 坑 # | 批 2 涉及面 | 设计期硬约束落实 |
|---|---|---|
| 1 | C84 行内编辑连续保存自冲突 | §2.2 编辑流程每次 readNote fresh（基准恒新——「写成功后 best-effort 重读基准」纪律由 fresh 读天然覆盖）+ CONFLICT 文案族 + 未变零提交防御 |
| 3 | 窄窗挤压（C85 月格/分段控件、C84 表格列） | 960px 硬边界走查面：月网格响应式列宽 / 分段控件 flex-wrap / 表格列横向滚动面（设计师 §1.8/§2.9 窄窗防御登记；文本标签 nowrap 纪律） |
| 4 | watcher 防抖竞态（C84 自身写回流） | §2.2 自身写 → watcher 泵单路回流（既有防抖窗零改动）；外部变更与行内编辑并发 = readNote fresh 基准兜底 |
| 6 | 可选段零键增量（0.5.1 设置回退教训） | §1.2 viewState 零键增量（键缺失 = 默认；v2→v3 迁移不主动补写）——ConfigStore 四纪律同族（最新已存值为基底/原子写/.bak/未知键保留——prefs-service 既有面延续） |
| 8 | 自定义协议 href 被消毒剥离（0.13.0） | §9-8：kbnote://id#anchor=enc 形态施工轮核验项 + wiki 族双链全量回归纪律 |
| 9 | 测试计数凭记忆低报 | 本文全部计数实读取数（批 1 102 文件/1946 例 = test-report 实测面；82 频道 = architecture 实测面；36→39 = DESIGN §6.4 定稿面；245 行 icon-paths = DESIGN §6.3 实读面） |
| 10 | 生成式代码沉默逻辑错误（最致命） | 状态机/分支穷举：§5.2 keydown 全键表 / §2.2 编辑态机 / §4.5 三态分流 / §3.5 错误分类 / §1.5 非法值守卫；QA §6-5 夹具互检纪律采纳（§8.5-5） |
| 12 | 大文件堆砌（单文件 ≤300 行组织规范） | §0.4 新组件文件纪律（ItemList 增量 ~50 行上限 / MarkdownEditor ~50-60 行 + reducer 外提 lib 纯函数）；§6.3 icon-paths 四文件拆分方案 |

## 12. 端到端验证锚点（批 2 面——Phase 4 rig/e2e 执行参照，spec §12 体例）

- 基线：`npm run typecheck` 零错 + `npm test` 全绿（批 1 1946 例 + 批 2 新增文件红相位预写 → 全绿；受保护基线零弱化——siyuan 192 / note-service 30 / bulk 31 / history 24 / draft-guard 8 / tokens 13）。
- C85 链路：分段控件入日历 → 月格点阵（updatedAt 本地切片）→ 两段式点日期 → 日面板行 → 空态「创建每日笔记」（openDailyNote(selectedDate) 非今日语义 + statusMessage 日期表述）→ 重启后 viewMode 持久（prefs.json viewState 字段 + PREFS_VERSION 3）。
- C84 链路：入数据库视图 → 表格列（属性列并集字母序 / 媒体列 N 项计数）→ 行内编辑（Enter 提交 / Esc 取消 / 未变零提交）→ CONFLICT 模拟（外部改 mtime 后提交）→ 看板类型四列 → 重启 dbSubView 持久。
- C87 链路：正文 query 围栏（tag:/type:/词法全量）→ 实时结果渲染（两路编排）→ cap 10 尾行「仅显示前 10 条结果（共 N 条）」→ 空表达式错误态 → 零命中空态 → 思源同步侧纯文本退化（人工走查 + 脚注披露）。
- C86 链路：[[note#anchor]] 独立行 → 嵌入块片段渲染（深度 1）→ 行内态① 点击 C48 定位（openNoteAndLocate 首匹配）→ 态② 锚缺失弱化（点击跳笔记）→ 态③ 笔记缺失点击创建（锚丢弃）→ 标题重命名 [[old#anchor]] 改写面（note:rewriteRefs）→ 思源指纹前后全等（noteFingerprint 零变化验证）。
- C108 链路：行首「/」（IME 守护）→ 菜单浮层 → 可打印字符过滤 / Backspace 回退 / 方向键 roving → Enter 插入（{{date}}/{{time}}/{{title}}/{{cursor}} 展开 + 光标落位；「/」移除）→ Esc 关闭（「/」保留）→ 命令面板 template.insert 双入口同管线。
- icon 面：长尾 13 站点清零（icon-governance 29 名 + 豁免登记册余 1 条 shortcuts.ts D4）+ 拆分四文件行数断言 + 动作计数守护 36→39（bulk-pdf-plan.test 受控同步）。
- 批级：960px 走查 / 暗色双底 / 键盘全路径（EARS 批级条款）/ MCP 14 工具零退化 / 实库升级零迁移损坏（prefs v3 读齐迁移）。

## 13. RoleVerdict（回传编排者）

- **verdict: pass**（批 2 细化设计完成——五特性实现路线 + 勘误修订 + ADR-003 + 登记建议全数落盘；零阻塞项移交施工轮）
- **blocking**: []（无阻塞项。两项施工轮核验登记非阻塞：§9-8 kbSafeUrlTransform 片段形态白名单核验；§2.1 属性列数据面 note:list custom 段回归确认——types.ts:39 实读已闭合，施工首迭代复核即可）
- **advisory**:
  1. C-3 裁定生效（§1.5）：openDailyNote(date?) 参数化——store 动作层受控增项首用（ADR-003）；非今日 statusMessage 文案「已创建 {YYYY年M月D日} 笔记」设计师/QA 可微调。
  2. C-6 裁定生效（§4.6）：备选案为主案（容器 title + C87 同款脚注 + README/CHANGELOG 文档级三层披露）；主案（同步引擎钩子）否决理由 = 契约面扩张 vs 纯展示披露不成比例；升级路径在册（批 3+ 随 C94 统筹）。
  3. C87 语法载体（§3.1）：编排者预裁定（query info-string 围栏）执行对齐确认；extractQueryBlockQueries 否决登记（零消费者过度工程）。
  4. C-15 拆分方案（§6.3）：icon-paths 四文件落位（聚合入口路径保留零涟漪）+ 执行时机纪律（首逼近 250 预警线迭代执行）+ icon-governance.test 受控同步（29 名 + per-file 断言 + 登记册 retire 8 条）。
  5. C-20 concurrence（§6.2）：待办框迁移 Icon 裁定背书；OPEN-DECISIONS L19 就地关闭建议归编排者（只追加+就地关闭铁律）。
  6. related-notes-service 缺口（§10.2）：批 2 不回填（施工序饱和 + 零消费面）；落位建议 = 批 3 C94 轮双端同源；OPEN-DECISIONS 新增行建议归编排者。
  7. C-17 snippet 去记号架构师侧意见（§8.6 P2-3）：技术面认可、批 2 施工序饱和——建议批 3 搭载或编排者独立小搭载裁定（成本近零非阻塞）。
  8. A2 文案定稿（§8.4）：全库失败「摘要生成失败，将在下次启动时重试」+ 标记路径族 !fail-note/!fail-vault 语义入册（constants.ts:220-223 已实现面）。
  9. 批 3 零余量预警（§6.5）：39 动作近临界——批 3 >3 动作须分组折叠评审；C100 全渲染暴露预登记（§2.5/§10.1）。
  10. 勘误三项执行报告（§8.1-8.3）：batch1/system-design.md L177/L619/L680 就地修订 + 新增 §10 勘误登记节；batch1/DESIGN.md §4.1 C-16 脚注（逐字采纳）+ §7 L505 指向标注；ADR-003 落盘。
- **evidence**:
  - artifact_ref: deliverables/expert-team-20/batch2/system-design.md（本文档，674 行，UTF8；自哈希无法内嵌——终版 SHA256 随 RoleVerdict 消息回报）
  - artifact_ref: deliverables/expert-team-20/docs/decisions/ADR-003-渲染层状态机制与store触达面.md（67 行，SHA256 E5A914ABB87995E7D957A8496734D356CCA5DAA868C1AAF324E1CE5DC41A9013）
  - artifact_ref: deliverables/expert-team-20/batch1/system-design.md（勘误修订后 831 行，SHA256 11A032957046CFB07258998F6462579A96995B14EB0D7D85A70EF2B4AFE531DE）
  - artifact_ref: deliverables/expert-team-20/batch1/DESIGN.md（勘误脚注后 605 行，SHA256 FD407118D005FA90CB0EB68F007897268D95412B990AF165D71D1E6DD294E395）
  - 源码锚点全数实读核验（零改动）：types.ts:8/16-51/177、ipc.ts:176-193/240/271-288/505-514、constants.ts:67/158/220-223、note-sort.ts:27、advanced-filter.ts:170、store.ts:644/1066-1086/1407-1442、ItemList.tsx:43-59/192/216-228/386-567、ViewerEditor.tsx:154/716-799、MarkdownEditor.tsx:66-82/183-193、NoteAttributesSection.tsx:90-118、templates.ts:20-79/99-114/140-149、headings.ts:14-23/48-73/90-163、wiki-refs.ts:24-195、wiki-links.ts:84-371、search-syntax.ts:37-271、prefs-service.ts 版本面、shortcut-table.ts:33-61、summary.ts:24-35/84、related-panel.ts/attributes-toggle.ts/summary-state.ts 信号源族、vault-watcher.ts:74、note-service.ts:248-263、search-service.ts:80/141-149
  - 上游契约源：batch2/DESIGN.md（649 行——§1-§11/附录 C 全节对齐；C-16 文案 §8.2 逐字采纳）；test-report.md §6 九项/§7.2 行 6 缺口；spec.md §9/§10/§11/§12；prd.md L233/L238；DECISION-LOG iter-4 A1/iter-5 A1-A3/终行批 2 派发面

---

*本文档为批 2 实现级设计唯一交接依据。全部现状引用实读源码核验（文件:行号）；设计不修改任何产品源代码；与 DESIGN.md（呈现层）冲突时以 Spec 与本文（数据/契约/编排面）裁决为准。批 1 文档改动仅限 §8 登记的三枚勘误修订项。*