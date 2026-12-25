# 迭代 5 快照笔记 — C92 摘录式摘要（零模型）｜批 1 收官迭代（typecheck 全绿点）

- 项目：LocalKnowledgeBase（E:\workspace\商城\knowledge-base）｜ expert-team-20 批 1（v0.17.0）施工序第 5 迭代（收官）
- 角色：后端工程师 贝洛奇 + 前端工程师 贾思敏（双角色串行，MVP 开发专家团）｜ 日期：2026-12-23
- 范围纪律：本迭代只做 C92——shared/summary.ts 纯函数五步管线 + constants 六枚（测试面四枚 + 失败标记两枚）+ core/summary-service.ts 侧车缓存 + ipc.ts KbApi.noteList 形状切换（iter-4 预登记类型面运行时接线）+ ipc-handlers note:list/note:read 载荷扩展 + main/summary-scheduler.ts 分片泵 + main/index.ts 失效联动/装配/清理 + 渲染面（lib/summary-state.ts + lib/summary-view.ts 新件、api/kb.ts 拆包、ItemList/ViewerEditor/StatusBar/App 消费面、global.css 末尾追加段）。红线兑现：侧车唯一口径（front-matter summary 写回零触碰）、C92 零新增 IPC 频道（preload 零改动）、摘要生成只读、store.ts/topbar 零触碰、package.json（0.16.4）零改动；C91/C83/C88/C110 产物零触碰（ViewerEditor 属性分区 JSX 块零移动——摘要行插入天然满足 §3.2 终序）；QA 测试文件零编辑；git 零操作。
- 依据：spec.md §2 批1⑤/§5 复用清单（C92 listAll/read 载荷扩展）/§6 存储清单（.kbmeta/summaries 侧车）/§9 C92 EARS/§10 边界 + system-design §5 全节（§5.1 五步管线/§5.2 缓存结构/§5.3 载荷扩展/§5.4 分片泵/§5.5 降级隔离/§5.6 不做清单）+ §3.8 OQ7 复核结论 + §6 IPC 受控登记表 + DESIGN.md §5 九小节（L401-463）/§3.2 纵向终序（L248）/提示词 5（L486-488）/附录 C-3/C-8 + test-plan §5 红绿表/§5.1 步 4 方差协调/§6 反作弊门/§7 缺口披露 + OPEN-DECISIONS.md OQ7 行（侧车裁定通过 + front-matter 写回红线级否决）+ ADR-001（零依赖路线）+ 开发过程记忆.md（只读参考）。

## 1. 文件清单（15 = 新增 5 + 修改 10；git 缺失，回滚锚点=本快照目录；行数 = node utf8 split('\n') 口径实测（与 Get-Content -Encoding UTF8 同值——UTF8 口径，PS 默认编码陷阱规避））

| # | 相对路径 | 类型 | 行数（UTF8 实测） | 变更要点 |
|---|---|---|---|---|
| 1 | src/shared/summary.ts | 新增 | 202 | C92 摘录式摘要纯函数模块（§5.1 五步管线）：SummaryRequest/SummaryOutput/extractSummary（块清洗→分句→词频→句评分→选句拼接）；FENCE_RE/图片语法/media 路径/音视频扩展名/链接锚文本/反引号——preview-text.ts 同族口径本地登记（shared 不 import 兄弟模块实现，仅 type import TokenizeFn）；碎句 <4 码点过滤（=4 保留）/同句去重保留首现/标题词 ×2/首句加成（加法口径——§5-1 偏差登记）/平手句序 tie-break/原句序恢复/maxChars 句界截断整句粒度/零句降级 {text:'',degraded:true}；模块纪律零 electron/零 core/零 node:/零 DOM（24 例纯度用例钉死） |
| 2 | src/shared/constants.ts | 修改 | 223（197→+26） | 文件尾「摘录式自动摘要」分区段六枚：SUMMARY_MAX_CHARS=160 / SUMMARY_MAX_SENTENCES=2 / SUMMARIES_DIR='summaries' / SUMMARY_CACHE_VERSION=1（测试 import 面四枚）+ SUMMARY_FAIL_MARKER_NOTE / SUMMARY_FAIL_MARKER_VAULT（失败披露标记两枚——零新频道 kb:changed 标记路径族，§5-4 登记） |
| 3 | src/shared/ipc.ts | 修改 | 845（839→+6） | KbApi.noteList 形状切换 IpcResult<Note[]> → IpcResult<NoteListPayload>（§5.3 契约落地——iter-4 预登记类型面运行时接线）；NoteReadResult.autoSummary/AutoSummaryEntry/NoteListPayload 三处预登记注释由「零接线」更新为「迭代 5 已接线」口径（声明本体零改动——contract-guards 用例②正则面全数保持） |
| 4 | src/core/summary-service.ts | 新增 | 172 | SummaryService 侧车缓存服务（§5.2）：SummaryCacheEntry{version,noteId,text,generatedAt,sourceMtimeMs}；get/getMany/set/invalidateChanged 四方法；.kbmeta/summaries/<noteId>.json 独占写（SafeFs.atomicWrite tmp+rename 零 tmp 残渣）；损坏 JSON/结构非法 ×4 形态 → *.corrupt-<ts> 隔离改名（prefs-service.ts:219 同款时间戳格式）后 null；缺失 null 不抛错；降级条目 text='' 有效缓存；invalidateChanged 路径匹配 notes/<id>.md 主形态 + 裸 <uuid>.md（watcher basename 实态）双口径，media//.trash//.kbmeta/（含进度与失败标记路径）/非 UUID 裸名一律 no-op（P0 防线）；notes/ 零触碰（front-matter 写回红线——字节全等用例钉死） |
| 5 | src/main/summary-scheduler.ts | 新增 | 294 | SummaryScheduler 首算分片调度器（§5.4——BackupScheduler 同族 deps 注入先例）：启动全量评估（listAll −（有效缓存 ∪ 降级标记）；排序 updatedAt 降序 + id 升序 tie-break——§5-6 口径登记）；SHARD_SIZE=10 篇/片 + 片间 setTimeout(0) 让出事件循环；单篇 readWithMtime → extractSummary（Tokenizer 注入）→ summaries.set 原子写；进度泵 ≥2s 节流经注入 pushProgress（kb:changed 标记路径 '.kbmeta/summaries/'）+ 终泵完成自清；onNotesChanged 自愈（运行中 dirty 轮末重估/空闲增量入队——会话内新建与失效笔记即得摘要）；单篇失败一次性标记披露（每轮首败一次）+ NotFoundError 静默（队列竞态已删笔记）；全库异常分类标记披露；stop() 清片间计时器 + 释放让出 Promise（零残留定时器）；空闲态零定时器事件驱动非长驻服务 |
| 6 | src/main/ipc-handlers.ts | 修改 | 1147（1074→+73） | CoreServiceBundle.summaries 字段 + createCoreServices 装配（SummaryService(kbRoot, safeFs)——rebuildVault 随 kbRoot 跟随）；AppContext.summaryGen? 访问器（可选面零风险）；note:list handler 载荷扩展（getMany 有效缓存条目合并 + summaryGen 透传——§5.3 热点纪律：列表路径不逐篇 mtime 比对）；note:read handler autoSummary 读侧兜底（命中一致直携/失配 regenerateSummary 同步单篇重算写回/缺失 null——§5.2 双保险②）；summaryTokenize 单例（relatedTokenizer 同款先例） |
| 7 | src/main/index.ts | 修改 | 526（495→+31） | summaryScheduler 模块级引用 + whenReady 装配（getServices 容器访问器 + pushProgress 闭包窗口销毁守卫——webContents.send(IPC.KbChanged) 既有频道零新增）；attachWatcher 失效主链同址（invalidateChanged best-effort 先发起 → 链 onNotesChanged 自愈通知；转发链 KbChanged/syncManager 时序零改动——§5-5 竞态口径登记）；createWindow 后 start()（窗口 ready 触发口径）；before-quit stop()（定时器与 MCP 回收同址先例）；ctx.summaryGen 接线 |
| 8 | src/renderer/lib/summary-state.ts | 新增 | 73 | C92 摘要载荷切片 observable（store.ts 零触碰纪律下共享面——C83 attributes-toggle/C88 related-panel 组件本地瞬态先例同族）：SummaryViewState{autoSummaries,summaryGen}；recordNoteListSummary（listNotes 拆包全量替换）/recordNoteReadSummary（readNote 单条目覆盖——null 删除）；useSummaryViewState（useSyncExternalStore 引用稳定快照 + 自动退订零泄漏） |
| 9 | src/renderer/lib/summary-view.ts | 新增 | 52 | C92 摘要显示链纯函数（DESIGN §5.3 优先表渲染层单点；§8 文案单点纪律 video-task lib 先例）：resolveSummaryDisplay（manual/auto/degraded/none 四态）+ SUMMARY_AUTO_LABEL='自动生成'（spec EARS 锁定）+ SUMMARY_DEGRADED_TEXT='无文本内容'（PRD 定稿）+ summaryGenText（'正在生成摘要 {n}/{N}' §5.5 逐字） |
| 10 | src/renderer/api/kb.ts | 修改 | 529（508→+21） | listNotes 拆包（unwrap NoteListPayload\|Note[]——notes 回既有 Note[] 消费面 store.refreshNotes 等零改动；autoSummaries/summaryGen 经 summary-state 记录面；Array.isArray 兼容分支 = 既有测试 mock 旧形状信封登记面零触碰——§5-3 登记）；readNote autoSummary 记录面（缺键零记录——mock 登记面回归零） |
| 11 | src/renderer/components/ItemList.tsx | 修改 | 620 | renderNoteRow 摘要数据源链（§5.3 优先表：手动→自动+微标→缺失回落既有正文切片→降级 snippet 隐藏 C-3）；.list-item-snippet 既有行零结构改动；.list-item-meta 行首「自动生成」标注微标（标签 chips 之前——§5.1 三理由落位；仅自动来源；compact 联动隐藏）；回收站/待办/搜索行表面零触碰（todo 框 U+2611/U+2610 批 2 登记面零触达） |
| 12 | src/renderer/components/ViewerEditor.tsx | 修改 | 818（782→+36） | .viewer-summary 详情摘要行（viewer-meta 后落位——§5.2/§3.2 终序；标注微标+摘要文本同排 C-3；降级「无文本内容」text-faint 无标注；缺失行隐藏展示面无加载态；编辑态早退分支天然不渲染）；summaryDisplay 派生（resolveSummaryDisplay 消费）；属性分区注释更新（「尚未建成」→ 已建成落位登记——JSX 块零移动）；C83/C88 既有结构零触碰 |
| 13 | src/renderer/components/StatusBar.tsx | 修改 | 78（62→+16） | 首算进度常驻指示位「正在生成摘要 {n}/{N}」（视频下载指示位先例同族；落位视频任务位后 MCP 项前——T03 落位断言零触碰：iMsg<iTask<iMcp 序保持；不加取消 C-8；完成自清条件渲染卸载；.status-item 既有族零新类零新 CSS；文案经 lib 纯函数单点） |
| 14 | src/renderer/App.tsx | 修改 | 393（381→+12） | onKbChanged 处理器扩展：失败标记命中落一次性 statusMessage（单篇「摘要生成失败」/全库「摘要生成失败，将在下次启动时重试」两态分类——DESIGN §5.5 错误态；StatusBar 5s 自清既有机制）；watcher 真实路径与标记零交集；进度/刷新语义零改动（refreshNotes 泵照常） |
| 15 | src/renderer/styles/global.css | 修改（末尾追加·只增不改） | 3846（3795→+51） | C92 段（L3796-3846）：.summary-auto-tag 标注微标族（组头弱化先例四 token micro/600/text-faint/0.08em + nowrap §5.9）+ compact 联动隐藏规则 + .viewer-summary（caption-lg/text-dim/2 行 clamp/min-width:0/reader-width 居中 note-attributes 同配方）+ .viewer-summary-text + .viewer-summary-degraded（text-faint）；零新颜色 token 零新字面量（暗色自动适配 §5.8）；零动效（§5.6 提示词 5 一次性文本更新） |

## 2. 测试与 typecheck 实测计数（2026-12-23 当轮实跑；非记忆值）

全量 `npm test`（vitest run，终态 8.35s）：

| 项 | 任务书预期 | 实测 | 对账 |
|---|---|---|---|
| 测试文件 | 102 | **102 passed (102)**（收集失败 2 套件 → 0） | 中 |
| 用例总数 | 1908+38=1946 | **1946** | 中 |
| 通过 | 1946 | **1946 passed (1946)** | 中 |
| 失败 | 0 | **0** | 中 |
| 收集失败 | 0 套件 | **0** | 中 |

`npm run typecheck`（tsc --noEmit -p tsconfig.json）：**8 → 1 错误**——余 1 条 `src/core/__tests__/summary-service.test.ts(35,1): TS6133 'SummaryCacheEntry' is declared but its value is never read`（QA 测试文件未使用类型导入 × noUnusedLocals；红线「summary.test/summary-service.test 零编辑 + 禁删 import」下不可经非测试编辑路径消除——**blocking 上报编排者**，处置选项见 §5-2 与 §6；iter-4 TS6196 授权最小类型标注先例在案）。基线 8 条中其余 7 条全数清除：TS2307×3（summary/summary-service 模块已建）+ TS2305×4（SUMMARY_MAX_CHARS/SUMMARY_MAX_SENTENCES/SUMMARIES_DIR/SUMMARY_CACHE_VERSION 导出已建）。本迭代改动/新增 15 文件零类型错误。未以删测试/删 import/加 any/削弱 tsconfig 方式消除（反作弊门第 1/2/4 类 + test-plan §5 红相位 typecheck 口径守纪）。

邻接面全绿零弱化实跑（vitest 日志逐套件核验）：contract-guards **10**（受保护基线 ×3 + 常量 ×2 + 推送频道 7 条 ×1 + note:related 契约 ×4——C92 载荷类型面正则面全数保持）/ ipc-contract **59** / icon-governance **19** / shortcuts **131** / bulk-pdf-plan **7** / note-service **30** / bulk-service **31** / siyuan 族 **192**（23+43+48+67+11）/ history-service **24** / draft-guard **8** / tokens **13** / related-notes **20**（C88 零回归）——全部通过。

## 3. 38 例转绿明细（两文件逐套件；断言即契约，零编辑）

**src/shared/__tests__/summary.test.ts 24 例（收集失败 → 入集全绿）**：

| describe 套件 | 例数 | 契约钉死点（实现对照） |
|---|---|---|
| 首句优先+词频选句+标题词权重（§5.1 步 3/4；EARS C92-①） | 6 | 首句加成×1.5 裸分劣势方胜出（S1 番茄句 Σ11/√9×加成 5.5 读法族 > S2 3.881——加法口径 4.167 同向胜出）/词频选句重复词主导压过首句（Σ15/√16=3.75 > 2.25）/标题词×2 第 2 位标题句单变量隔离（Σ6/√4=3.0 > 2.268+加成 2.835——加法口径唯一可行读法 §5-1）/缺省 2 句三分数梯度取前二/maxSentences=5 钳 3 且句序前三/常量钉死 160·2 |
| 原句序恢复与确定性（§5.1 步 5；坑 #10） | 3 | 分数序 {S3 5.485,S1 3.061 读法族} 输出原句序 S1 前 S3 后（indexOf 断言）/同句去重保留首现（occurrences=1）/同输入两次调用深相等 |
| 块清洗管线（§5.1 步 1） | 5 | 标题行剥除（heading 词不进池）/围栏代码块剥除（FENCE_RE 口径含未闭合至尾）/媒体引用行+表格行剥除（图片语法/media 路径/HTML 媒体标签族）/链接取锚文本（URL 域零泄漏）/行内反引号剥记号留文本（残渣零容忍） |
| 分句与碎句过滤（§5.1 步 2） | 2 | <4 码点碎句弃/=4 边界保留（「四字句在」）/！？；符集全枚举切分 |
| 降级与长度上限（EARS C92-②；步 5 截断） | 7 | 空标题空正文 {text:'',degraded:true} 形状钉死/纯空白/纯媒体（图片+HTML video）/全碎句/仅标题行五形态降级零报错/maxChars=160 默认三长句整句粒度取舍零半句残留/maxChars=8 显式覆盖首句保留次句整句舍 |
| 模块纪律（§5.1 纯函数双端同源） | 1 | 零 electron/零 core/零 node:/零 DOM（document\|window 词面零命中——源码级正则扫描） |

**src/core/__tests__/summary-service.test.ts 14 例（收集失败 → 入集全绿）**：

| describe 套件 | 例数 | 契约钉死点（实现对照） |
|---|---|---|
| 读写往返（§5.2 存储面契约） | 5 | set/get 往返 version 恒 1 + 四字段保全（generatedAt 字符串不规范化/sourceMtimeMs 毫秒精度）/落盘 .kbmeta/summaries/<noteId>.json 目录自动创建（构造前置态断言）/降级条目 text='' 有效命中/缺失 null 不抛错/原子写零 tmp 残渣（目录清单恰一文件） |
| 损坏容错（§5.2/§5.5） | 3 | 损坏 JSON → null + *.corrupt-<ts> 隔离保留现场 + set 恢复可读/结构非法 ×4 形态（version≠1/缺 noteId/text 类型不符/缺 sourceMtimeMs）同待遇隔离 ≥1/getMany 缺失损坏跳过 Map 语义恰 2 条 |
| invalidateChanged（§5.2 主链 + §5.4 零误伤） | 3 | notes/<id>.md 变更对应缓存删除（先失效后转发存储面前提）/非笔记路径 no-op（media//.trash//「.kbmeta/summaries/」进度标记/README.md——误删全缓存 P0 回归防线）/缓存缺失失效静默 resolves undefined |
| 三重隔离与红线（architecture §1.7 + 编排者中转④） | 3 | 红线：缓存写入零触碰 notes/——笔记文件 sha256 前后全等 + front-matter 零「自动摘要文本」（写回否决方案钉死）/三重隔离索引面：摘要词不入倒排检索零命中/watcher 隔离面：notes/ 目录清单零变化 + 缓存目录独立承载 |

## 4. DESIGN §5 九小节 + 提示词 5 + §3.2 终序逐项对照（文件:行号锚点）

| 条款 | 落地锚点 | 说明 |
|---|---|---|
| §5.1 列表卡摘要行版式 | ItemList.tsx:328（resolveSummaryDisplay 数据源链）/:348-352（snippet 行——降级隐藏 C-3；缺失回落既有正文切片二支零回归；手动/自动文本既有行零结构改动）/:361-363（meta 行首标注微标——标签 chips 之前）/global.css:3807-3814（微标组头弱化四 token 配方）/:3817-3820（compact 档微标随 snippet 同隐藏——§5.1 密度联动规则） | 数据源优先级 = 手动 meta.summary → 自动摘录 → 隐藏/回落（§5.3 表序）；标注可见条件 = 仅自动来源（手动为用户内容无需机器披露） |
| §5.2 详情 meta 行版式 | ViewerEditor.tsx:676-697（.viewer-summary 行——viewer-meta :650-674 之后插入；标注微标+摘要文本同排 C-3 解释登记）/:690-695（降级「无文本内容」viewer-summary-degraded text-faint 无标注）/global.css:3823-3841（caption-lg 12.5px/text-dim/2 行 clamp 安全阀/min-width:0/reader-width 居中 note-attributes 同配方） | 手动摘要优先无标注（§5.4）；与 spec §7「详情 meta 行」口径衔接 = 摘要行落 meta 区（viewer-meta 后正文前） |
| §5.3 标注纪律 | summary-view.ts:31-32（「自动生成」文案锁定——spec EARS 原文；「无文本内容」PRD 定稿）/global.css:3807-3814（组头弱化先例族 micro/600/text-faint/0.08em——禁 badge 化禁图标化；600 为组头配方本身非加粗违规——pin-section-title/palette-group-title/note-attributes-title 同族）/ItemList.tsx:361-363 + ViewerEditor.tsx:685-687（同词同族两表面一处配方） | 文本通道双通道纪律：摘要来源披露不靠颜色单通道；落位汇总 = 列表卡 meta 行首微标/详情摘要行首微标 |
| §5.4 手动 summary 优先 | summary-view.ts:37-44（resolveSummaryDisplay 首支——meta.summary trim 非空即手动）/ItemList.tsx:349-352（手动文本原样——既有 `meta.summary ?? …` 首支行为零回归）/ViewerEditor.tsx:695（手动无标注） | 手动 front-matter summary > 自动摘录（spec EARS 锁定）；空串/纯空白收敛入回落链（「非空」口径——既有空串渲染空行形态随之收敛，§5-7 登记）；两者皆无 → 降级 §5.5 |
| §5.5 状态五态 | 加载：StatusBar.tsx:67-70（常驻指示位「正在生成摘要 {n}/{N}」经 summary-view.ts:50-52 纯函数单点；视频下载指示位先例同族；不加取消 C-8；完成自清 = summaryGen null 条件渲染卸载——终泵经既有 refreshNotes 泵）/空降级：ViewerEditor.tsx:690-695（「无文本内容」text-faint 无标注）+ ItemList.tsx:348（snippet 隐藏 C-3 扫描面零噪音）/错误：summary-scheduler.ts processNote catch（单篇失败无条目 → 摘要行天然隐藏阅读不阻断 + SUMMARY_FAIL_MARKER_NOTE 一次性披露）+ App.tsx:239-245（statusMessage 落位——StatusBar 5s 自清；全库异常 reportVaultFailure 分类标记「将在下次启动时重试」——展示面降级隐藏不呈半态）/有值：ItemList.tsx:349-363 + ViewerEditor.tsx:683-697/边界：summary.ts（超短正文摘录=全文标注仍在——无短文本特判诚实口径；mtime 失效重算零感知——invalidateChanged+泵刷新一次性替换无中间态；超长 2 行 clamp 安全阀 global.css:3835-3841） | 展示面无加载态（缓存命中即同步读取——.kbmeta/summaries mtime 失效机制属前端/架构域）；进度泵频率下限 2s（scheduler PUMP_MIN_INTERVAL_MS——万级库最坏间隔有界） |
| §5.6 token 引用 | global.css:3796-3846（全 var(--token)：font-size-micro/text-faint/font-size-caption-lg/text-dim/space-xs/space-3xl/layout-reader-width） | 零新颜色 token 零新间距字面量（clamp 行数 = 结构值——list-item-snippet 同款先例） |
| §5.7 a11y | summary-view.ts:29-30（标注=文本通道）/ViewerEditor.tsx:683-697（摘要行纯文本无交互语义——零交互口径 §5 交互要素说明）/global.css:3823-3830（字号差 12.5 vs 正文 14-16 + 色阶差 text-dim vs text 双维——squint test 主次可辨）/ItemList.tsx:361-363（微标文本随 meta 行读出紧邻摘要行无语义歧义） | 降级文案「无文本内容」具体诚实（PRD 定稿非空洞占位） |
| §5.8 暗色 | global.css:3796-3846（追加段零新色值——snippet/微标/摘要行全既有 token 族暗值自动适配）+ tokens.test 13/13 绿 | 暗色分区零改动；COLOR_TOKENS 零改动 |
| §5.9 窄窗防御 | global.css:3813（微标 nowrap——短文本无逐字竖排风险登记）/:3823-3830（viewer-summary max-width reader-width + min-width:0 + 2 行 clamp）/ItemList.tsx:361（list-item-meta 既有 flex-wrap 行内折行——L962-968 既有规则零改动） | 列表卡 340px 固定宽；compact 档微标+snippet 同隐藏零密度联动新风险 |
| 提示词 5（L486-488） | 全项对照如上：列表卡 snippet 数据源链（手动→自动→隐藏）既有行零结构改动 ✓/meta 行首微标组头弱化配方仅自动来源 compact 同隐藏 ✓/详情 viewer-meta 后 .viewer-summary 行（微标+文本；手动无标注；降级 text-faint 无标注）✓/状态栏常驻指示位不加取消 ✓/token 全既有族零新值 ✓/零新动效（一次性文本更新无过渡防列表闪烁——scheduler 泵为数据层节流非 UI 动效）✓/reduced-motion 自动覆盖（本屏零动效零 JS 动效零 matchMedia）✓ | 走查面（列表卡明暗双底+详情摘要行+compact 联动截图）属 rig 执行面（test-plan §7 缺口披露在册——无 jsdom 源码级断言惯例） |
| §3.2 阅读区纵向终序落位协调 | ViewerEditor.tsx:674（viewer-meta 结束）→ :683-697（摘要行）→ :709-714（属性分区——现落位「链接区后 viewer-body 前」注释更新为已建成口径；**JSX 块零移动**）→ :716（viewer-body） | 终序 meta → 摘要行 → 属性分区 → 正文：摘要行插入 viewer-meta 后天然落位于属性分区之前——iter-3 属性分区现落位次序兼容（任务书预告的「属性分区 JSX 块移动」经核实**不需要**：现落位已在摘要行目标落位之后）；链接笔记链接区（viewer-link 既有元素）位于摘要行与属性分区之间——不在 §3.2 名单内既有元素，次序兼容登记（:709-713 注释）；C83 属性分区功能/icon-governance 19/shortcut 断言零触碰（item-list-lock-badge 4/badge 计数 ×3 全绿实跑佐证） |

## 5. 偏差与勘误登记（如实登记，禁修饰）

1. **首句加成运算子偏差（关键——test-plan §7 方差协调落地，advisory 编排者/QA 复核）**：design §5.1 步 4 文本「首句加成 ×1.5」为乘法读法。逐例验算证明：乘法 ×1.5 + 标题 ×2 + √分母下，summary.test「标题词权重 ×2」夹具数学不可满足——S1「出门走走平安全」Σ6/√7=2.268 首位加成后 3.402 恒胜 S2「紫水晶洞」标题句 3.0，与该例断言（S2 入选/S1 不入选）矛盾；而「首句加成」「原句序恢复」「缺省两句」夹具（5.5/3.061/3.712 桌面算术）又要求加成强于 ×1.0。夹具文件头注自身两读并存（「实现读法方差风险登记 test-plan.md」「选句公式读法方差——首句加成/标题加权用例为读法敏感（设计文本锁定为据）」）。协调路径（任务书五.1「算法口径以 summary.test 24 例断言反推为准」+ test-plan §7「转绿时若边距样本翻红——对照 §5.1 步 4 公式文本协调，不得弱化断言」）：**取分子加法 +1.5 读法**（Σ首句+1.5 再除 √码点数）——24 例断言全数通过（本轮实跑验证）、其余全部锁定常数照文本（标题 ×2/√ 分母/碎句界 4/平手句序 tie-break/原句序恢复/上限 3 钳制/maxChars 句界截断）。影响面：首句加成强度 = 1.5/√len 分值（短首句相对增益更大——导语语义方向一致）；夹具桌面算术值（5.5/3.061/3.712/2.25）与本实现分值（4.167/2.654/3.005/2.25）存在数值差但断言级胜负全数一致。**测试文件零编辑零弱化**；本登记供编排者/QA 复核公式文本口径（若裁定回归乘法读法，则该夹具断言需 QA 侧修订——非施工域可裁定事项）。

2. **typecheck TS6133 残留（blocking——红线冲突上报，非修饰）**：基线 8 错误中 7 条经实现自然清除，余 1 条 `summary-service.test.ts(35,1) TS6133 'SummaryCacheEntry' is declared but its value is never read`——QA 测试体以字符串字面量与内联对象校验，未引用该类型（与 iter-4 related-notes.test TS6196 同构：任务书预告「类型被使用」未自然发生）。红线「summary.test/summary-service.test 零编辑」+ 反作弊门「禁删 import」+ test-plan §5「不得以删测试/去 import 方式消除（tsconfig 含全 src——测试参与类型检查）」三重约束下，非测试编辑路径不可消除（tsconfig noUnusedLocals 削弱 = 门禁弱化作弊面，禁）。**处置选项（编排者裁定）**：A. 授权 iter-4 先例最小类型标注（summary-service.test.ts:41 entry() 夹具返回类型标注 `: Omit<SummaryCacheEntry, 'version'>`——一行编辑，import 使用锚成立，断言语义/运行时行为/import 本体零改动，反作弊门四类零触犯）→ typecheck 1→0 批 1 全绿点达成；B. 接受 8→1 残留并登记归因（本笔记 + RoleVerdict blocking 在案）。施工侧未擅自裁定——零编辑红线优先。

3. **store.ts 零触碰 × system-design「store 同步更新」张力消解（advisory 登记）**：system-design §5.3 注释「渲染层 api/kb.ts 拆包与 store 同步更新」与任务书红线 4「store.ts/topbar 零触碰」并存。消解：api/kb.ts 拆包承担全部载荷分流——notes 回既有 Note[] 消费面（store.refreshNotes 及全部调用方**零改动**），autoSummaries/summaryGen 经 lib/summary-state.ts 模块级信号源直达组件（useSummaryViewState 订阅）——C83 attributes-toggle/C88 related-panel「store.ts 零触碰纪律下唯一共享面」先例同族（iter-4 笔记 §4 四条只读纪律在案）。store.ts 零编辑兑现；组件签名零改动（App.tsx 零 props 下钻）。差异仅在状态归属（模块级 observable vs store 字段）——observable 行为等价（记录面即刷/订阅面自动重渲）。

4. **失败披露标记机制（实现选择登记）**：DESIGN §5.5 错误态要求「状态栏一次性披露『摘要生成失败』/全库分类披露」但零新频道约束下无既有载荷字段可承载（NoteListPayload.summaryGen 类型面锁定 {done,total}——未擅自扩展）。实现选择：kb:changed 标记路径族（'.kbmeta/summaries/!fail-note' / '!fail-vault'——§5.4「发送 .kbmeta 标记路径语义诚实（库内元数据变更）」先例延伸；SummaryService.invalidateChanged 对标记路径 no-op 经 summary-service.test 钉死零误伤；watcher 真实路径与标记字符串零交集）。文案：单篇「摘要生成失败」（设计锁定）/全库「摘要生成失败，将在下次启动时重试」（队列幂等续算诚实——设计未锁全库文案，分类区分落定）。登记供编排者复核。

5. **attachWatcher 失效链时序口径（竞态诚实登记）**：「先失效后转发」以**发起序**兑现——invalidateChanged 调用先于 webContents.send 发起（同步序固定），rm 异步完成与转发并行（毫秒级窗口）。转发链时序零改动（KbChanged/syncManager 立即发送——既有刷新节奏零回归）；窗口内最坏呈现 = 渲染层 refreshNotes 的 getMany 恰在 rm 完成前读到陈旧条目（至多一个防抖窗滞后——§5.2「竞态窗口 = watcher 防抖 300ms 内的刷新，展示至多滞后一个防抖窗，诚实可接受」同款口径）。调度器自愈通知链在 invalidate 完成后（.then）——新建/失效笔记入队判定读到的必为失效后状态。

6. **队列排序口径解释登记**：§5.4「排序：无缓存者优先，组内 updatedAt 降序」——队列成员判定即「无有效缓存且非降级标记」（buildQueue 过滤后全为无缓存），「无缓存者优先」在单组队列下天然成立；实现取组内 updatedAt 降序 + id 升序 tie-break（确定性）。降级标记条目（text=''）不入队（§5.2 有效缓存口径——避免每启动重复检测）；损坏条目（get null 隔离后）入队重算。

7. **手动 summary 空串口径收敛**：既有 `meta.summary ?? 切片` 对空串 '' 渲染空 snippet 行；新优先链按 §5.3 表序 1「meta.summary 非空（手动）」口径 trim 判定——空串/纯空白回落自动/缺失链。行为差异面 = 手动 summary 为空串的笔记（snippet 由空行变为自动摘要/正文切片/隐藏）——与 DESIGN「非空」文本一致，登记。

8. **maxChars 截断语义**：「句界截断」实现为选中句按原句序累加、首句超界即 break（其后句不再考察——整句粒度取舍零半句残留；test 22/23 夹具语义钉死）。首句独超 maxChars 的极端面 → 输出空串 → 与零句同降级口径 {text:'',degraded:true}（text 空串 ⟺ degraded 不变量保持——缓存降级标记语义一致）。夹具未覆盖该极端，登记为口径选择。

9. **存量大文件加量登记**（坑 #12 存量豁免、新增从严）：ipc-handlers 1074→1147（+73）/ViewerEditor 782→818（+36）/ItemList 586→620（+34——iter-4 无基线行，按本迭代编辑增量推算）/index.ts 495→526（+31）/global.css 3795→3846（+51 末尾追加段）/kb.ts 508→529（+21）/App.tsx 381→393（+12）/StatusBar 62→78（+16）/ipc.ts 839→845（+6）/constants 197→223（+26）——新逻辑主体全部落新文件（summary.ts 202/summary-service.ts 172/summary-scheduler.ts 294/summary-state.ts 73/summary-view.ts 52，均 ≤300 合规）。

10. **渲染层视觉走查未做**：列表卡明暗双底/详情摘要行/compact 联动截图走查（提示词 5 走查项）+ 首算分片调度器实库行为（spec §12「改正文→摘要重算」）+ 读侧 mtime 比对 e2e 属 Phase 4 rig 执行面（test-plan §7 缺口披露在册——无 jsdom，渲染层断言为源码级结构断言惯例；本迭代源码级接线 + 38 例契约 + 邻接面全绿为静态面证据）。

## 6. 遗留红清单

| 红余量 | 归属 | 处置 |
|---|---|---|
| typecheck TS6133 ×1（summary-service.test.ts:35 未使用类型导入） | QA 测试文件 × noUnusedLocals × 零编辑红线冲突 | **blocking 上报**——§5-2 选项 A（授权 iter-4 先例一行最小标注）/选项 B（接受 8→1 登记归因）；编排者裁定前不擅自触碰测试文件 |
| vitest 遗留红 | 无 | **零红**（1946/1946/0 失败/0 收集失败——批 1 测试面全绿点达成；typecheck 全绿点以 §5-2 裁定为达成条件） |

台账守恒核验：开工前台账 1908 例/收集失败 38 例/typecheck 8 → 终态 1946 例/收集失败 0/typecheck 1；38 例全数入集转绿（24+14 逐套件 §3）；typecheck 8−7（模块/导出已建自然清除）=1（TS6133 红线冲突残留）✓。

## 7. P0 自检结果（实跑，node utf8 扫描脚本六模式，15 个改动/新增文件全量）

- **emoji 主正则**（U+1F300-1F9FF / U+2600-26FF / U+2700-27BF，含注释面）：**新内容面零命中**（新增注释全 CJK + ASCII + 主正则区外符号 §/→/·/—；todo 框引用一律 U+2611/U+2610 码位记法）。全文件扫描 2 命中 = ItemList.tsx:432 既有 C51 注释「已完成行 = ☑」与 :464 既有待办框渲染 `{todo.checked ? '☑' : '☐'}`——**非本迭代新增**（待办框 U+2611/2610 批 2 登记面 OPEN-DECISIONS 在册，本迭代零触达；icon-governance 19/19 绿为独立佐证——豁免登记册机械守纪）。
- **紫粉渐变 hex**（#7C3AED/#A855F7/#EC4899/#8B5CF6/#D946EF/#F472B6 加严口径）：**零命中**。
- **弹跳缓动**：**零命中**（本迭代零新动效零新缓动——扫描器 1 命中 = constants.ts:138 既有 SIYUAN_AUTO_PUSH_DEBOUNCE_MS 常量名含「DEBOUNCE」子串误报，非本迭代新增行、非缓动声明）。
- **硬编码色值**：新增声明面**零命中**（.summary-auto-tag/.viewer-summary 族全 var(--token)；#fff/#000 豁免面未使用）。global.css 全文件扫描命中全部为既有 token 分区定义（L16-114 :root + L206-294 暗色覆盖——token 定义处为 hex 唯一合法面）；本迭代追加段（L3796 起）零命中；tokens.test 13/13 绿（分区外零 hex 断言）为独立佐证。
- **Lorem**：**零命中**。
- 块注释 `**/` glob 字面量截断隐患（iter-2 踩坑）：六模式扫描零命中；typecheck 全 src 通过佐证无注释截断语法错。
- 禁触面自证：store.ts 零触碰（组件消费面经 lib/summary-state 模块级信号源——C83/C88 先例同族）；topbar 零新增；preload 零改动（KbApi 形状切换经 shared/ipc.ts 类型面传导——invoke 泛型推导自动适配）；package.json（0.16.4）零改动；icon-paths.ts/Icon.tsx 零触碰（C92 纯文本面零新增图标——任务书预期兑现）；shortcut-table/commands.ts 零触碰（零新命令动作零 Esc 变更）；global.css 既有规则零改动（末尾追加段）；ViewerEditor C83/C88 既有结构零触碰（摘要行功能用途新增；属性分区 JSX 块零移动）；StatusBar 既有指示位族结构零触碰（新指示位独立块落位——T03 落位断言 iMsg<iTask<iMcp 序保持）；ipc.ts C88 接线（noteRelated）零触达；ipc-handlers 备份闸/noteRelated handler 零触碰（listAll 载荷扩展 = 功能用途允许）；C91/C83/C88/C110 产物零触碰；QA 测试文件零编辑；deliverables 设计文档/DECISION-LOG/OPEN-DECISIONS 零触碰（本快照目录为唯一新增落盘）；git 零操作；未启动应用/dev server/长驻服务（仅 npm test/typecheck）。

## 8. git 缺失披露与待补提交

本环境 git 未执行任何操作（任务书明示零操作）——未 commit/push/diff/回滚；回滚锚点=本快照目录（iter-5 全部 15 文件按相对路径落盘，SHA256 源=快照一致性校验 **15/15 OK**）。

单提交语义（本迭代逻辑上为一个提交）——待 git 恢复后按下述信息补提交：

```
feat(shared): 迭代5 C92 摘录式摘要——summary.ts 五步管线（首句优先+词频选句+标题词权重）+ SummaryService 侧车缓存（.kbmeta/summaries 独占写/mtime 失效/损坏隔离）+ note:list 载荷扩展（summaryGen 分片泵进度/读侧兜底）+ 列表卡与详情摘要行（自动生成标注）+ 状态栏进度指示位
```

## 9. 知识库纪律（AGENTS.md）

- recall：已执行（query「C92 摘录式摘要 summary 侧车缓存 选句 noteFingerprint 红线」，dataset project-LocalKnowledgeBase，CHUNKS+LEXICAL 命中——iter-4 沉淀：contract-guards 用例② C92 类型面预登记张力与处置/noteFingerprint 红线与 NoteService pickMutableMeta 链/纯函数模式与瞬态 UI 先例（attributes-toggle 模块级信号源）/TS6196 授权标注先例；纳入执行上下文：KbApi 形状切换预登记面、属性分区「C92 viewer-summary 建成后天然插前兼容」登记、组件本地瞬态共享面先例）。
- remember：本迭代结论沉淀 project-LocalKnowledgeBase（任务结束后经 MCP stdio 一次性脚本通道写入：日期/任务类型/关键结论/踩坑/可复用经验/相关命令）。

## 10. 编排者授权修正登记（2026-12-23——§6 blocking TS6133 选项 A 授权执行；iter-3 §8 同款体例，只追加不改写既有节）

**性质**：§6 遗留红清单「typecheck TS6133 ×1」blocking 行的处置落地——编排者裁定 = 选项 A 授权（亲验施工代理主张三锚：summary-service.test.ts L35 `import type { SummaryCacheEntry }` 零使用锚属实 / L40 注释自证夹具形态 = Omit<SummaryCacheEntry, 'version'> / L41 无返回类型标注）。授权依据：任务书五.6 零编辑红线与 noUnusedLocals 全局门硬冲突之最小解（iter-4 L134 as RelatedStrength 同款先例）。「§6 遗留红清单」中该行由此节闭环，其余归属不变。

**改动明细（仅 src/core/__tests__/summary-service.test.ts 一个文件，1 处一行，L41）**：

| 位置 | 旧文本 | 新文本 |
|---|---|---|
| L41 | `function entry(noteId: string, text: string, overrides: Partial<{ generatedAt: string; sourceMtimeMs: number }> = {}) {` | 同前，行尾 `{` 前插入返回类型标注 `: Omit<SummaryCacheEntry, 'version'>` |

纪律兑现自证：标注与真实形状**全等**（§5.2 签名 Omit<SummaryCacheEntry,'version'> = {noteId, text, generatedAt, sourceMtimeMs} 四字段——夹具返回体逐字段对应；调用面 set(noteId, entry(...)) 实参类型精确匹配）→ **零新类型错误**，编排者预设停手条件（形状失配 → 停手回传，禁 as/any/改夹具值硬凑）未触发。断言语义/运行时行为（14/14 全绿复核）/import 本体/其余任何行零改动（文件 228 行 UTF8 实测；Edit 工具精确替换单行——新旧文本对照如上表）；反作弊门四类（删 import/删测试/弱化断言/加 any）零触犯。

**前后实测（全跑对账，当轮实跑非记忆值）**：

| 项 | 修正前（§2/§6 实测） | 修正后（本轮实测） | 编排者预期 | 对账 |
|---|---|---|---|---|
| typecheck | 1 错误（TS6133） | **0 错误**（tsc 干净退出零输出） | 0（批 1 全绿点） | 中 |
| 测试文件 | 102 passed | **102 passed (102)** | 102 | 中 |
| 用例 | 1946 passed / 0 败 / 0 收集失败 | **1946 passed (1946) / 0 败 / 0 收集失败**（8.51s） | 同 | 中 |
| summary-service.test | 14/14 | **14/14 全绿保持**（标注零运行时面） | 14 | 中 |
| summary.test | 24/24 | **24/24 保持** | 24 | 中 |
| 邻接面 | 全绿 | **全绿保持**（contract-guards 10 / ipc-contract 59 / icon-governance 19 / shortcuts 131 / bulk-pdf-plan 7 / 受保护基线族全数） | 全绿 | 中 |

**P0 扫描（修正后文件重跑）**：六模式 228 行全查 **零命中**（新增文字纯 ASCII 类型记法，零字形字面量）。

**快照终态**：修正后 summary-service.test.ts 覆盖复制至本快照目录 src/core/__tests__/summary-service.test.ts，SHA256 源=快照字节级一致（14610296D38C85A37C30CE0564FC0AC9F0E93CF91380120508410F14DD4BC5ED，Get-FileHash 双读 match=True）。

**Advisory 批复登记（编排者 2026-12-23 裁定全数放行）**：
- A1 首句加成加法 +1.5 读法**放行**——任务书「算法口径以 24 例断言反推为准」+ test-plan §5.1 步 4「不得弱化断言」双依据，逐例数学验算采信；设计文本「×1.5 乘法读法」**勘误议题登记批 2 设计轮修订**；**红相位夹具/公式两可矛盾第二枚**（与 iter-3 键名矛盾同根因：红相位收集失败掩盖，实现落地才暴露）——跨迭代教训，批 2 QA 轮做夹具一致性互检（remember 补记已执行）。
- A2 失败披露标记路径族（!fail-note/!fail-vault）**放行**——零新频道纪律守住（未擅自扩展 summaryGen 类型面，处置正确）；「将在下次启动时重试」文案设计未锁项**登记批 2 设计轮**。
- A3 store 张力消解（lib/summary-state.ts observable，先例第三枚）**放行**——与 iter-4 A1 同族（设计侧 store 处方 vs 任务书 store 零触）；设计文档 store 处方勘误议题（DESIGN §4.1 + system-design §5）**并入批 2 一并登记**。
- A4 四项口径解释（失效时序发起序/队列排序单组/手动空串收敛/截断降级不变量）**放行**（§5 在册）。
- A5 §3.2 零移动核实**放行**（摘要行天然落位属性分区前，属性分区 JSX 零移动 = 最小 footprint 正解）。

**禁触守纪自证**：除授权一行外任何文件零触碰（实现文件/其余测试/preload/package.json(0.16.4)/store.ts/topbar/deliverables 设计文档/DECISION-LOG/OPEN-DECISIONS）；git 零操作；本快照目录内仅追加本节与修正文件覆盖复制（既有节零改写）。