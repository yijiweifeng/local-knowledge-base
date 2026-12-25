# 迭代 4 快照笔记 — C88 智能相关笔记（零模型共现）

- 项目：LocalKnowledgeBase（E:\workspace\商城\knowledge-base）｜ expert-team-20 批 1（v0.17.0）施工序第 4 迭代
- 角色：后端工程师 贝洛奇 + 前端工程师 贾思敏（双角色串行，MVP 开发专家团）｜ 日期：2026-12-23
- 范围纪律：本迭代只做 C88（shared/related-notes.ts 纯函数 + note:related IPC 三点接线 + 命令面板动作 note.related + 阅读区相关面板 + 互斥组第五成员 + Esc 序表插位）+ 预授权修正（bulk-pdf-plan 计数 35→36、related-notes.test TS6196 最小类型标注）+ C92 IPC 载荷类型面纯声明预登记（见 §5-2 advisory）；C92 运行时面（summary.ts/summary-service.ts/SUMMARIES_DIR/SUMMARY_* 常量/KbApi.noteList 形状切换）、store.ts、topbar、C91/C83/C110 产物、batch1-contract-guards.test（4 红零编辑经实现转绿）、package.json（0.16.4）、deliverables 设计文档/DECISION-LOG/OPEN-DECISIONS 零触达；git 零操作。
- 依据：spec.md §2 批1④/§6 存储清单（C88 行——相关计算只读零新存储）/§9 C88 EARS①②③/§10 边界/§11 坑#10 + system-design §4 全节（§4.1 接口签名/§4.2 共现算法/§4.3 增量策略/§4.4 IPC 契约/§4.5 面板落位裁定）+ §6 IPC 受控登记表（note:related 批 1 唯一新增频道）+ DESIGN.md §4（L311-400 八小节）/提示词 4（L482）/§7 Esc 序表与互斥登记汇总（L492）/§1.3 表 L99（network 图标 md+lg 预登记）+ test-plan §4 C88 映射表/§5 转绿责任表/§6 反作弊门 + uiux §5.4 判定表/§6.2 a11y 升级口径 + ADR-001（零依赖路线·方案 B）+ 开发过程记忆.md（只读参考）。

## 1. 文件清单（14 = 新增 3 + 修改 11；git 缺失，回滚锚点=本快照目录；行数 = Get-Content -Encoding UTF8 与 node utf8 双口径一致实测）

| # | 相对路径 | 类型 | 行数（UTF8 实测） | 变更要点 |
|---|---|---|---|---|
| 1 | src/shared/related-notes.ts | 新增 | 148 | C88 共现纯函数模块（§4.1/§4.2）：TokenizeFn 依赖倒置注入 / NoteFeature·RelatedIndex·RelatedDimension·RelatedReason·RelatedStrength·RelatedItem 六类型 / buildRelatedIndex（buildLinkGraph 同源复用 + 标题正文各自 CJK run 分词去重）/ scoreRelated（三维加权 ×3/×2/×1 + 候选剪枝零信号不入 + 强度三档 + 三级 tie-break + top-N 截断）；零 electron/零 core/零 node:/零 DOM 纯函数纪律（§5 纯度用例钉死） |
| 2 | src/renderer/lib/related-panel.ts | 新增 | 56 | 相关面板开合信号（模块级发布订阅）——命令面板 note.related 与动作行「相关」按钮双入口共享同一函数入口（OQ9 防行为分叉；attributes-toggle 同族先例）+ Esc 关闭通道（注册即开态，closeTopLayer 经此读开态）；store.ts 零触碰纪律下唯一共享面（§4.1 组件本地 state 档） |
| 3 | src/renderer/components/RelatedPanel.tsx | 新增 | 183 | 相关笔记面板组件（DESIGN §4 全节）：note:related 只读信封消费（KbError 拆封）+ kb:changed 订阅重取（EARS② 增量）+ 状态五态（加载轻文本/空态 EmptyState network lg/错误轻文本+重试 btn-sm+状态栏/有值 top-N 两行结构/边界滚动·ellipsis·弱关联）+ 理由维度文案口径转换（§4.3 定稿：共链/共标签最多列2+等n个/正文词重叠/·分隔/关联较弱）+ a11y 键盘全路径（role=region/roving tabindex/方向键/Enter/Esc 焦点回还——§4.6 P1 零顺延） |
| 4 | src/shared/constants.ts | 修改 | 197 | RELATED_TOP_N = 8 追加（C-7 锁定——设计侧建议 8 架构批准；scoreRelated limit 缺省值单一来源；文件尾新增「智能相关笔记」分区段） |
| 5 | src/shared/ipc.ts | 修改 | 839 | IPC.NoteRelated='note:related' 频道常量（note 域 note:reveal/note:copyPath 同构——批 1 唯一新增频道）+ KbApi.noteRelated 方法 + RelatedItem 类型转出（re-export）+ C92 载荷类型面纯声明预登记（NoteListPayload/AutoSummaryEntry/NoteReadResult.autoSummary——见 §5-2 advisory，零运行时接线） |
| 6 | src/preload/index.ts | 修改 | 178 | noteRelated 白名单条目（invoke(IPC.NoteRelated, noteId) 同构——note:reveal 先例）；ipcRenderer 本体零暴露；白名单零额外新增（仅 noteRelated 一条） |
| 7 | src/main/ipc-handlers.ts | 修改 | 1074 | NoteRelated handler 接线（note 域 note:copyPath 后）：listAll 只读 → NotFoundError 存在性闸 → buildRelatedIndex/scoreRelated 纯函数（relatedTokenizer 单例注入 TokenizeFn）；toError 信封既有；增量缓存服务面（core/related-notes-service.ts）属任务范围外缺口披露 |
| 8 | src/renderer/lib/shortcut-table.ts | 修改 | 344 | Esc 序表 relatedPanel 插位（四处同步之①②③）：头注释序表追加行 + 完整终态序表摘录更新（hitsPreview 后 captureOverlay 前）+ closeTopLayer 实现插位（tryCloseRelatedPanel）+ overlay.close label 追加「相关笔记面板」；overlayOpen 判定零改动（非模态不入名单——③）；④设计文档序表摘录已含本行（deliverables 禁触面，编排者侧） |
| 9 | src/renderer/lib/commands.ts | 修改 | 555 | note.related 命令面板动作（label「切换相关笔记面板」+ keywords 五枚定稿 DESIGN §4.2 + when=有选中且非编辑态 note.attributes 同款 + run=信号源 toggleRelatedPanel）；文件头增量注释行；动作表 35→36 |
| 10 | src/renderer/api/kb.ts | 修改 | 508 | noteRelated 消费面包装（unwrap RelatedItem[]——KbError 惯例；笔记不存在 NOT_FOUND 中文信封）+ RelatedItem 类型 import |
| 11 | src/renderer/components/ViewerEditor.tsx | 修改 | 782 | 互斥组第五成员落位：relatedOpen 会话态 + ref 镜像 + applyRelatedOpen/toggleRelatedPanelLocal（开本面板先 setViewerPanel(null) 关其余四）+ 反向收起 useLayoutEffect（其余四任一打开 paint 前收起本面板——零重叠帧）+ Esc 关闭通道注册（焦点回还 relatedBtnRef）；动作行「命中」后「快照」前插 network 图标 md 按钮「相关」（恒显·title 双文案·btn-panel-active）；面板渲染 relatedOpen && RelatedPanel |
| 12 | src/renderer/styles/global.css | 修改（末尾追加·只增不改） | 3795 | 相关面板样式段（.related-panel 族 9 规则）：link-panel 同配方（absolute right/top + width --layout-outline-width + z-index 45 + surface/border/radius-lg/shadow-lg + kb-rise-sm-in 入场）；列表项两行结构（标题 nowrap ellipsis + 理由微行 caption/text-dim 自然折行）；当前项 accent-softer 浅染 + accent-strong 字；全 var(--token) 零新字面量零新颜色 token（暗色自动适配——§4.8） |
| 13 | src/renderer/lib/__tests__/bulk-pdf-plan.test.ts | 修改（既有计数守护随批受控同步·预授权） | 59 | 动作 id 计数 35→36 + describe/it 标题受控更新登记（C88 note.related 唯一增量）——该测试自身惯例（34→35 C83 先例载题）；精确计数守护语义零弱化（仅值同步至新契约） |
| 14 | src/shared/__tests__/related-notes.test.ts | 修改（QA 文件·最小类型标注修正·预授权） | 325 | L134 强度断言增 `as RelatedStrength` 同型标注（TS6196 授权残项处置——任务书 §二「若个别残留→按授权最小类型标注修正」；文件既有 as RelatedDimension[] 转换惯用法同款）；断言语义/运行时行为/import 零改动（反作弊门第 1/3/4 类守纪） |

## 2. 测试与 typecheck 实测计数（2026-12-23 当轮实跑；非记忆值）

全量 `npm test`（vitest run，终态）：

| 项 | 任务书预期 | 实测 | 对账 |
|---|---|---|---|
| 测试文件 | 102 | **102**（100 passed + 2 收集失败） | 中 |
| 用例总数 | 1888+20=1908 | **1908** | 中 |
| 通过 | 1884+24=1908 | **1908** | 中 |
| 失败 | 0 | **0** | 中 |
| 收集失败 | 2 套件 38 例（summary 24/summary-service 14） | **2 套件 38 例**（summary.test 24 / summary-service.test 14——迭代 5 责任） | 中 |

`npm run typecheck`（tsc --noEmit）：**8 错误**——summary-service 5（TS2307×2/TS2305×2/TS6133×1）/ summary 3（TS2307×1/TS2305×2），全部位于迭代 5 责任测试文件（未建模块族噪声）；**本迭代改动/新增文件零类型错误**；related-notes 6 条基线噪声 5 条随实现自然清除（TS2307 模块已建/TS2305 RELATED_TOP_N 导出/TS7006 参数获类型），余 1 条 TS6196 经授权最小类型标注修正清除（§1-14）。未以删 import/删测试/加 any 方式消除噪声（反作弊门第 1/2 类守纪）。

本迭代责任文件逐例明细：

| 文件 | 结果 |
|---|---|
| src/shared/__tests__/related-notes.test.ts | **20/20 全绿**（收集失败 20 例 → 入集全绿：buildRelatedIndex 特征面 4 + 三维评分权重表 8 + 排序 tie-break 3 + 候选剪枝/自身排除/空态 3 + 纯度与模块纪律 2） |
| src/shared/__tests__/batch1-contract-guards.test.ts | **10/10 全绿**（6 绿守护保持 + 4 红转绿——见 §3） |

受保护基线（batch1-contract-guards 6 绿守护 + 实跑核验）：note-service 30 / bulk-service 31 / siyuan 族 192（23+43+48+67+11）/ history-service 24 / draft-guard 8 / tokens 13 —— **全绿零弱化**；icon-governance 19 全绿；FRONTMATTER_KEYS 九键序/INDEX_FILE_VERSION=1/PREFS_VERSION=2 常量守护绿；推送频道 7 条不变绿（note:related 为请求频道非推送——webContents.send 扫描面零新增）。

邻接面零回归实跑：ipc-contract 59（新频道 note:related 经 Object.entries(IPC) 通用断言自动入网——preload 引用/命名正则/值唯一性/handler 注册全绿）/ shortcuts 131（Esc 层序/overlay.close label/命令表断言零漂移——relatedPanel 插位未触碰既有层序检查）/ bulk-pdf-plan 7（计数同步 36 后）/ settings-search 11 / settings-dialog 10 —— 全绿。

## 3. 24 例转绿明细（两文件逐套件）

**related-notes.test.ts 20 例（收集失败 → 入集全绿；断言即算法契约，实现逐格对照 system-design §4.2 权重表）**：

| describe 套件 | 例数 | 用例摘要（契约钉死点） |
|---|---|---|
| C88 buildRelatedIndex 特征面（§4.1） | 4 | ①索引形状 features Map 逐篇建档 + builtAt ISO；②tokens=标题+正文 2-gram 集去重（标题词入集）；③outLinkIds 仅出链（单向直链不反注入链侧）；④未解析标题不入 outLinkIds（宁缺勿错） |
| C88 三维评分权重表（§4.2 ×3/×2/×1） | 8 | ⑤shared-tag×3（2 标签=6 medium）；⑥shared-link×2（1 共链=2 medium）；⑦单方向直链不构成 shared-link（S→B 直链零信号=[]）；⑧token-overlap×1（3 重叠=3 weak）；⑨标题词参与 token 集（番茄=1）；⑩三维叠加（标签3+共链2+重叠2=7 strong 各维至多一条）；⑪二维叠加（标签+共链=5 strong ≥2 维下界）；⑫共链 2 条=4（权重逐条累计） |
| C88 排序与稳定 tie-break（§4.2/坑#10） | 3 | ⑬score 同分→updatedAt 降序→id 字典序三级 tie-break 全链；⑭score 降序优先于时间（新不如分高）；⑮limit 缺省=RELATED_TOP_N=8 + 显式覆盖切片保持排序 |
| C88 候选剪枝/自身排除/空态（EARS①③） | 3 | ⑯零信号候选排除（三维交集均空不入——不得呈虚假关联）；⑰自身排除（含自指链接也不得入结果）；⑱空库/仅自身/目标缺失一律空数组不抛错 |
| C88 纯度与模块纪律（EARS②/§4.1 硬约束） | 2 | ⑲深冻结输入不抛错 + 两次调用深相等（确定性——增量刷新零漂移）；⑳模块纪律零 electron/零 core/零 node:/零 DOM import（esbuild MCP bundle 可达性） |

**batch1-contract-guards.test.ts 4 红转绿（零编辑测试，经实现转绿）**：

| 用例 | 转绿依据（实现锚点） |
|---|---|
| ① IPC.NoteRelated 频道值钉死 note:related | ipc.ts:94 `NoteRelated: 'note:related'`（命名规范 <域>:<动作> 合规——ipc-contract 正则自动入网） |
| ② shared/ipc.ts 源码接线 KbApi.noteRelated + C92 载荷类型面 + ConfigPatch.backup | ipc.ts:667 noteRelated KbApi 方法 + :272 NoteListPayload/:264 AutoSummaryEntry/:275 autoSummaries/:277 summaryGen/:258 autoSummary（C92 类型面纯声明预登记——§5-2 advisory）+ :361 backup（C91 既有） |
| ③ preload 白名单 + ipc-handlers 注册接线 | preload/index.ts:28 noteRelated invoke + ipc-handlers.ts:395 IPC.NoteRelated handle 注册（toError 信封既有） |
| ④ 批 1 命令面板动作 ≤2 枚受控（note.attributes + note.related） | commands.ts:241 note.related 动作（note.attributes 迭代 3 已登记——第 2 枚受控登记，限额 ≤3 内） |

## 4. DESIGN §4 八小节 + 四条只读纪律逐项落地对照（文件:行号锚点）

**§4 八小节**：

| 小节 | 落地锚点 | 说明 |
|---|---|---|
| §4.1 互斥组落位（第五成员） | ViewerEditor.tsx:229-264（relatedOpen 态+toggle+反向收起 effect）/related-panel.ts:36-54（信号源）/shortcut-table.ts:154（Esc 关闭通道） | 同槽位 z-45/240px 物理事实——开本面板 setViewerPanel(null) 关其余四 + 其余四打开 useLayoutEffect paint 前收起本面板（双向互斥零重叠帧）；架构师裁定采纳（system-design §4.5） |
| §4.2 按钮与面板形态 | ViewerEditor.tsx:534-543（network md 按钮「相关」恒显·title 双文案·btn-panel-active）/RelatedPanel.tsx:138-176（.related-panel 面板）/global.css:3700-3717（link-panel 同配方） | Icon network 20px（预登记名零新增）；面板 right/top/width/z-45/surface+border+radius-lg+shadow-lg/kb-rise-sm-in 入场；列表项两行结构点击 selectNote 跳转 |
| §4.3 理由维度展示形态（文本非徽标） | RelatedPanel.tsx:42-73（formatSharedLink/formatSharedTags/formatTokenOverlap/formatReasons） | 文案口径定稿逐字：共链 {n}/共标签 {名1} {名2}（最多列 2 超出「等 {n} 个」）/正文词重叠 {n} 词/「 · 」分隔/弱关联追加「关联较弱」；数据源=RelatedReason.detail 逐维口径转换（转换失败回落原始 detail） |
| §4.4 状态五态 | RelatedPanel.tsx:140-176（加载轻文本/空态 EmptyState network lg/错误轻文本+重试+状态栏/有值 top-N/边界滚动·ellipsis·弱关联） | loading ≠ empty 语义区分（轻文本非 EmptyState）；错误状态栏分类披露「相关笔记计算失败：{原因}」中文不暴露技术细节 |
| §4.5 Esc 序表插位（四处同步） | shortcut-table.ts:51/56（头注释序表①）/:148-156（closeTopLayer 实现插位②）/ViewerEditor.tsx:258-264（关闭通道+焦点回还）；overlayOpen 判定零改动（③——非模态不入名单） | 插位 hitsPreview 之后 captureOverlay 之前；关闭=setViewerPanel(null) 互斥语义+焦点回还「相关」按钮；④设计文档序表摘录已含本行（DESIGN §7 L496——deliverables 禁触面，编排者侧同步） |
| §4.6 a11y 键盘全路径（P1 零顺延） | RelatedPanel.tsx:126-135（handleKeyDown 方向键）/:138（role=region aria-label）/:157-172（roving tabindex 当前项）/ViewerEditor.tsx:260-263（Esc 焦点回还 relatedBtnRef） | 入口可达（动作行按钮+命令面板双入口）/面板内 Tab+方向键流转/当前项高亮（accent-softer 浅染）/Enter 打开/ Esc 关闭焦点回还——uiux §6.2 升级口径（hitsPreview 历史 P1 欠账不由本面板顺延） |
| §4.7 token 引用（零新色值） | global.css:3700-3795（全 var(--token)） | surface/border/radius-lg/shadow-lg/--layout-outline-width/--space-xl/--space-lg/z-45 阶梯注释/bg-hover/accent-softer/accent-strong/text-dim/caption/EmptyState 族/Icon network md+lg；零新颜色 token 零新布局 token（240px 复用 --layout-outline-width） |
| §4.8 暗色 | global.css:3700-3795（零新色值）+ tokens.test 13 绿 | currentColor 图标自动适配；面板/列表项/EmptyState 全既有 token 族暗值；暗色分区零改动；COLOR_TOKENS 零改动 |
| §4.9 窄窗防御（960px 容纳） | global.css:3700-3717（width token+right 锚定）/ViewerEditor.tsx:534（动作行第 18 按钮 flex-wrap 在位） | 容纳算式：侧栏 200+列表 340=540，余 420 ≥ 面板 240+右距 24=264；标题行 nowrap ellipsis + 理由行自然折行 min-width:0 |

**四条只读纪律**：

| 纪律 | 落地证据 |
|---|---|
| 相关计算零写笔记（noteFingerprint 零影响/siyuan 族 192 绿/INDEX_FILE_VERSION 不动） | ipc-handlers.ts:395-400 handler 只读（listAll → 纯函数评分，零写路径）；siyuan-sync-planner noteFingerprint 七字段零触碰；siyuan 族 192 例全绿实跑；INDEX_FILE_VERSION=1 常量守护绿（contract-guards） |
| 面板瞬态=组件本地 state（uiux §5.4 判定表，C83「会话态不落盘」先例） | ViewerEditor.tsx:229 relatedOpen useState（会话瞬态不落盘）+ related-panel.ts 模块级信号源（store.ts 零触碰纪律下唯一共享面——attributes-toggle 同族）；零 prefs 落盘零 .kbmeta 写入 |
| store.ts 零触碰 | state/store.ts 零编辑（互斥组第五成员经 setViewerPanel(null) 既有公开面 + 组件本地态 + 反向收起 effect 实现——未扩展 ViewerPanel 联合类型，见 §5-1 advisory） |
| 零新增依赖/定时器/长驻服务禁 | package.json 零改动（0.16.4）；related-notes.ts 纯函数零 IO；RelatedPanel kb:changed 订阅为事件驱动非轮询定时器；未启动应用/dev server |

## 5. 偏差与勘误登记（如实登记，禁修饰）

1. **互斥组第五成员实现机制（advisory——编排者复核）**：DESIGN §4.1/system-design §4.5 裁定「入 setViewerPanel 互斥组作第五成员（联合类型扩展 'related'）」，但任务书禁触清单明列 store.ts 零触碰。二者张力下的实现选择：**不扩展 ViewerPanel 联合类型**（store.ts 零编辑），改以「组件本地 relatedOpen 态 + 开本面板调 setViewerPanel(null) 关其余四 + 其余四打开经 useLayoutEffect 反向收起本面板」达成等价互斥语义（同槽位 z-45/240px 几何重叠由双向互斥杜绝，任一时刻至多一面板可见）。observable 行为与联合类型扩展方案一致（开一必关其余/单见保证）；差异仅在状态归属（本地态 vs store 字段）。**未擅自裁定**——登记供编排者复核：若编排者认定必须扩展 ViewerPanel 联合类型（store.ts 编辑），则本实现需返工；当前选择系在「store.ts 零触碰」硬约束下达成 DESIGN §4.1 互斥语义的最小路径。

2. **C92 IPC 载荷类型面纯声明预登记（advisory——关键，编排者复核）**：batch1-contract-guards 用例②（L121-137）断言 shared/ipc.ts 含 NoteListPayload/AutoSummaryEntry/autoSummaries/summaryGen/autoSummary（C92 §5.3/§5.4 载荷类型面）+ backup（C91 既有）。任务书要求「contract-guards 4 红全部经实现转绿，不动测试」+ 终态「失败 0」——用例② 转绿的唯一路径是在 ipc.ts 登记这些类型。禁触清单「C92 面（summary*/SUMMARIES_DIR/SUMMARY_* 常量——迭代 5 责任）」指向 summary.ts 模块与常量，**未涵盖 ipc.ts 内 IPC 载荷类型声明**。处置：以**纯类型 interface 预登记**（NoteListPayload/AutoSummaryEntry/NoteReadResult.autoSummary 可选字段——零运行时接线、零 KbApi.noteList 形状切换、noteList 仍返回 Note[]），迭代 5 保留全部 C92 运行时施工责任（shared/summary.ts/core/summary-service.ts/KbApi 形状切换/store.ts/api/kb.ts 消费）。**未触 summary.ts/SUMMARIES_DIR/SUMMARY_* 常量**；typecheck 8 错误全在 summary 族测试文件（本预登记类型零类型错误）；vitest 1908 全绿佐证无破坏。登记理由：任务书用例②描述（「KbApi.noteRelated」）为简化口径，实际测试断言面含 C92 类型——以实际测试文件为准（任务书「断言即契约」原则），类型面预登记为满足契约的最小零运行时 footprint。若编排者认定 C92 类型面预登记越界，替代方案为用例② 留红（违反「失败 0」硬对账）——二者不可兼得，取「失败 0」+ 类型面纯声明（运行时零侵扰）。

3. **related-notes.test.ts TS6196 最小类型标注修正（预授权项执行）**：基线 related-notes 6 条 typecheck 噪声，5 条随实现自然清除（TS2307 模块已建/TS2305 RELATED_TOP_N 导出/TS7006 参数获类型），余 1 条 TS6196（RelatedStrength 类型导入未被测试体使用——noUnusedLocals）。任务书 §二预告「TS6196 类型被使用」未自然发生（测试体以字符串字面量 .toBe('medium') 校验强度档，未引用 RelatedStrength 类型）。按任务书授权「若个别残留→按授权最小类型标注修正，断言语义零改动」执行：L134 强度断言增 `as RelatedStrength` 同型标注（文件既有 `as RelatedDimension[]` 转换惯用法同款——L194），类型导入使用锚成立。**零删 import/零删测试/零弱化断言/零加 any**（反作弊门第 1/3/4 类守纪）；断言语义与运行时行为零改动（同型 cast 不改变 expect 值/消息/判定）。

4. **NoteFeature.updatedAt 只增字段（设计缺口最小补齐）**：system-design §4.1 NoteFeature 签名表未列 updatedAt，但 §4.2 tie-break（updatedAt 降序）在 scoreRelated 阶段需该数据源。处置：NoteFeature 追加 updatedAt 字段（只增——测试钉死断言面零破坏：buildRelatedIndex 特征面用例只验 id/title/tags/outLinkIds/tokens，未断言 NoteFeature 无额外字段）；文件头注释登记缺口补齐缘由。批 3 MCP get_related 同构复用不受影响。

5. **增量缓存服务面缺口披露（test-plan §7 在册）**：core/related-notes-service.ts（RelatedNotesService 增量缓存/watcher 失效联动/懒重建）属架构落位清单但任务书测试范围外（test-plan §4 C88 行「增量服务面…任务书范围外（缺口披露）」）。本迭代 handler 直调 shared 纯函数（listAll → buildRelatedIndex → scoreRelated），冷构建成本由 §4.3 第 5 点承接（面板打开动作 + 渲染层 loading 态；38 笔记实库亚秒级）。EARS② 「增量更新不入全量热点路径」的纯函数单篇按需计算面已钉死（⑲深冻结确定性用例）；增量服务编排在 Phase 3 施工后补 core 服务测试（编排者登记）。

6. **存量大文件加量登记**（坑 #12 存量豁免、新增从严）：ViewerEditor 717→782（+65）/ipc-handlers 1052→1074（+22）/ipc.ts 819→839（+20）/commands 536→555（+19）/shortcut-table 328→344（+16）/global.css 3691→3795（+104 末尾追加段）/constants 192→197（+5）/kb.ts 502→508（+6）/preload 176→178（+2）——新逻辑主体全部落新文件（related-notes.ts 148/RelatedPanel.tsx 183/related-panel.ts 56，均 ≤300 合规）。

7. **渲染层视觉走查未做**：相关面板明暗双底 × 窄窗 960px/1024×600 截图走查（DESIGN 附录 B-4）+ Esc 焦点回还实测属 Phase 4 rig 执行面（任务书口径；test-plan §7 缺口披露在册——无 jsdom，渲染层断言为源码级结构断言惯例；本迭代 Esc 序表/互斥组行为经 shortcuts 131 绿 + 源码级接线守护，rig 手工面留 Phase 4）。

8. **命令面板动作 label 定稿**：note.related label「切换相关笔记面板」——DESIGN §4.2 锁定 keywords（相关/关联/相似/related/similar）与 when 守卫（有选中且非编辑态 note.attributes 同款），label 文案未逐字锁定，按命令面板族惯例（outline.toggle「切换大纲面板」/links.toggle「切换链接面板」同族句式）落定，登记。

## 6. 遗留预期红清单（test-plan §5 口径，保留不动——后续迭代转绿责任）

| 红余量 | 归属 | 迭代 |
|---|---|---|
| summary.test 收集失败 24 例（typecheck 3：TS2307 summary 模块/TS2305 SUMMARY_MAX_CHARS·SUMMARY_MAX_SENTENCES） | C92 摘录式摘要（shared/summary.ts 纯函数五步管线） | 迭代 5 |
| summary-service.test 收集失败 14 例（typecheck 5：TS2307×2 summary-service 模块/TS2305×2 SUMMARIES_DIR·SUMMARY_CACHE_VERSION/TS6133 SummaryCacheEntry） | C92 摘录式摘要（core/summary-service.ts 缓存独占写 + constants 两枚） | 迭代 5 |

合计：红 0 + 收集失败 38 例（2 套件）+ typecheck 8——与开工前台账守恒核验：24 红（4 contract-guards + 20 related-notes 收集失败侧不计红）− 24 转绿（20 related-notes 入集 + 4 contract-guards）= 0 ✓；58 收集失败 − 20（related-notes 入集）= 38 ✓；14 typecheck − 6（related-notes 5 自然 + 1 授权标注）= 8 ✓。C88 面零遗留红。

## 7. P0 自检结果（实跑，node utf8 扫描脚本六模式，14 个改动/新增文件全量）

- **emoji 主正则**（U+1F300-1F9FF / U+2600-26FF / U+2700-27BF，含注释面）：新内容面**零命中**（新增注释全 CJK + ASCII + 主正则区外符号——§/→ U+2192/·/—/（）；无字形字面量）。全文件扫描 1 命中 = shortcut-table.ts:143 既有 C48 hitsPreview 注释「与面板 ✕ 按钮双入口」之 ✕（U+2715）——**非本迭代新增**（C48 既有注释面，本迭代未触碰该行；icon-governance 渲染字符串扫描 D3 注释豁免口径 19/19 绿为独立佐证；本迭代 relatedPanel 注释块 L148-153 零字形字面量）。
- **紫粉渐变 hex**（#7C3AED/#A855F7/#EC4899/#8B5CF6/#D946EF/#F472B6，iter-3 加严口径）：**零命中**。
- **弹跳缓动**（cubic-bezier(0.68…)）：**零命中**（本迭代零新动效零新缓动——面板入场 kb-rise-sm-in 既有 keyframes）。
- **硬编码色值**：新增声明面**零命中**（相关面板全 var(--token)；#fff/#000 豁免面未使用）。global.css 全文件扫描 99 命中**全部为既有 token 分区定义**（L16-114 :root 浅色 + L206-294 [data-theme=dark] 暗色覆盖——token 定义处为 hex 唯一合法面，tokens.test 断言①治理口径）；本迭代追加段（L3693 起 .related-panel 族）零命中；tokens.test 13/13 绿（分区外零 hex 断言）为独立佐证。
- **Lorem**：**零命中**。
- 块注释 `**/` glob 字面量截断隐患（iter-2 踩坑）：六模式扫描零命中；typecheck 全 src 通过佐证无注释截断语法错。
- 禁触面自证：store.ts 零触碰（RelatedPanel/ViewerEditor 仅消费 setViewerPanel/statusMessage/selectNote 既有公开面）；topbar 零新增；Icon.tsx/icon-paths.ts 零触碰（network 用预登记名，零新增图标——任务书预期兑现）；global.css 既有规则零改动（末尾追加段）；C91/C83/C110 产物零触碰；summary.ts/SUMMARIES_DIR/SUMMARY_* 常量零触碰；package.json（0.16.4）零改动；batch1-contract-guards.test.ts 零编辑（4 红经实现转绿）；deliverables 设计文档/DECISION-LOG/OPEN-DECISIONS 零触碰（本快照目录为唯一新增落盘）；git 零操作。

## 8. git 缺失披露与待补提交

本环境 **git 不可用**（任务书明示零操作）——未执行 commit/push/diff/回滚；回滚锚点=本快照目录（iter-4 全部 14 文件按相对路径落盘，SHA256 源=快照一致性已校验 OK：14/14）。

单提交语义（本迭代逻辑上为一个提交）——待 git 恢复后按下述信息补提交：

```
feat(shared): 迭代4 C88 智能相关笔记——related-notes 共现纯函数（三维加权/强度/tie-break）+ note:related IPC（批 1 唯一新增频道）+ 阅读区相关面板（互斥组第五成员/Esc 序表插位/理由维度/状态五态/a11y 键盘全路径）+ 命令面板 note.related 双入口
```

## 9. 知识库纪律（AGENTS.md）

- recall：已执行（query「C88 相关笔记 共现 note:related 互斥面板」，dataset project-LocalKnowledgeBase，CHUNKS+LEXICAL 4 条命中——iter-3 QA 夹具矛盾最小修正沉淀、Edit 工具 \u 转义被 JSON 解码为控制字符踩坑、快照 SHA256 一致性校验惯例（certutil/Get-FileHash）、C83 渲染层属性分区先例（内嵌折叠非互斥组成员/瞬态 UI 双入口 pub-sub 模式/互斥组先例）；纳入执行上下文：基线对账数字、互斥组第五成员落位、组件本地 state 档判定、行数 UTF8 口径核验）。
- remember：本迭代结论沉淀 project-LocalKnowledgeBase（任务结束后经 MCP stdio 一次性脚本通道写入：日期/任务类型/关键结论/踩坑/可复用经验/相关命令）。