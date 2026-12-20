# 本地知识库 · 50 迭代计划 · 批次 4（v0.15.0 检索语法二批与安心闭环）系统设计

> 角色：S2 架构师（高见远）｜日期：2026-12-20｜状态：可交 S3/S4 实施
> 输入：`deliverables/iteration-50/batch4/prd.md`（540 行，C63–C72 十特性；§6 九条 OQ 附代理裁定建议——**主理人代理裁定：OQ1 C63 短语收口已批准（词法单点收口 + 未闭合容错零回归 + 无转义 + 帮助面板行追加「（短语可含空格。）」）、OQ4 默认变体 B（事后披露零步增，变体 A 仅备选不施工）、其余 7 条按建议默认推进**；「区分分支来源」验收口径与 C69 冒泡面盘点为验收门槛）、批次 3 设计先例（`iteration-50/batch3/system_design.md` 1267 行——口径/共享约定/完成判定格式照此；**批次 3 BugFix 教训：§1.1-⑮ 曾出现「实读结论与代码事实相反」——本设计全部结论以 HEAD e808c68 工作区实读为准，涉及既有行为断言处逐条核实行号，实读与 PRD 行号有出入处如实登记 §1.1 增补**）、开工前对关键落点的源码再核实（本文所有行号与结论均基于 v0.14.0 基线 HEAD e808c68 实读；PRD §5 事实基线 15 条复核通过，行号微偏与增补发现见 §1.1）
> 附图说明：按任务指令**只产出本文档一个文件**——模块关系图（§1.2）、类图（§3）、时序图（§4）、任务依赖图（§7）全部内嵌 Mermaid，不另立 `.mermaid` 侧车文件（批次 1/2/3 豁免惯例延续）。
> 任务规模裁定：沿用批次 1/2/3 用户裁定——本批 **10 任务 = 10 迭代 = 10 次提交**，突破技能默认 5 任务上限以用户裁定为准（PRD §3.3 施工顺序即任务顺序）。

---

## Part A：系统设计

### 1. 实现方案

#### 1.1 范围与基线

- 批次范围：10 个迭代 = 10 次 git 提交（中文 conventional），按 PRD §3.3 施工顺序：①C70 列表行锁定标记（T01）→ ②C71 存储体检媒体细分（T02）→ ③C63 多词短语收口（T03，词法地基）→ ④C64 排除语法（T04）→ ⑤C65 任务操作符（T05）→ ⑥C66 MCP 第三批（T06）→ ⑦C67 还原同名复检（T07）→ ⑧C68 批量删除披露（T08）→ ⑨C69 批量 PDF 导出（T09，本批最大视图改动）→ ⑩C72 siyuan 抖动治理（T10，置末兜底）。排序原则沿用 PRD §3.3：低风险速赢先行（T01/T02 开篇双小步）→ 共享地基先行（T03 词法 → T04/T05 两扩展 → T06 消费解析终态）→ 安心域相邻（T07/T08 共享零步增披露验证节奏）→ 批量与最大视图改动后置（T09）→ 不确定项置末预留兜底（T10）。
- 基线：v0.14.0（批次 3 收官，HEAD d8966bb；本批开工 HEAD e808c68 = S1 PRD 提交），全量测试 **1408/1408（67 个测试文件）**；Electron 33 + electron-vite + React 18 + TypeScript + vitest；`global.css` 单文件 token 分区 + `[data-theme="dark"]` 覆盖分区 + 动效 token；渲染层自研 CSS；`useSyncExternalStore` 极简 store（`store.ts` 实读约 1720+ 行）。本设计开工时 `npx tsc --noEmit` 实测通过（exit 0，只读校验）。
- 硬约束（全批次生效，PRD §3.0 逐字继承）：**零新增 npm 依赖**（C63–C65 依赖 JS 内置字符串与数组 API；C66 依赖 shared 同源 + 既有 zod；C69 依赖 Electron 内置 printToPDF/dialog/BrowserWindow——框架内置能力非 npm 包；C71 依赖 Node fs 只读统计；C72 纯测试层——全部零新增）；**界面文案简体中文**（PRD 定稿逐字）；**本批 config 零变更且 prefs 零新增字段**（严于批次 3——C70 locks 只读；C69 目录记忆 = 渲染层会话态 pdfLastDir（exportLastDir L144 先例）；C71 StorageReport = 运行时契约字段（types.ts 只增，非持久化）；PREFS_VERSION=2 / v1 迁移分支 / quarantine 隔离分支零触碰）；**实时刷新**（watcher/store 链路；C70 locks 切片订阅 C46/C55 先例、C71 防抖联动 C58 先例、C69 终态即达）；**「清新高级」视觉基调 + 本批零新增 token**（C70 复用 --badge-lock（C55 已交付）、C69 终态卡/按钮族复用 bulk-result/btn/badge 族、C71 体检行族复用 form-label/form-hint——tokens.test COLOR_TOKENS 名单零增量预期）；**零新增目录、零新增落盘写类型**（C67/C68 = 既有 `.trash/` 移动语义用户动作驱动；C69 产物落用户选定目录库外；history/ 零触发——还原/批量移回收站为移动语义非 body 覆写）；**思源同步语义零破坏**（C72 默认口径 = `src/core/siyuan/` 零 diff；受控例外须三重登记）。
- OQ 处置：**OQ1 已获主理人代理批准（收口口径）**，按批次 1 OQ2 先例推进 + 用户复核窗口；**OQ4 按默认变体 B 施工（零步增事后披露），变体 A 不施工**（若用户后续批准变体 A，切换口径见 D3/UNCLEAR-3）；OQ2/OQ3/OQ5/OQ6/OQ7/OQ8/OQ9 按代理裁定建议为默认方案推进。「区分分支来源」验收口径为**全局门槛**——凡涉及链接/渲染形态/多分支共用者（C64/C65/C67/C68/C70 + T09 终态分支）验收标准逐条内嵌该断言口径（batch2 P3-2 掩盖史教训）；**冒泡关框纪律（batch3 教训）在 C69 设计期完成盘点**（结论见 D4⑥：本设计零新增 mask 浮层，冒泡面零新增）。
- 每迭代完成判定基线：`npm run typecheck` 通过 + `npm test` 全量绿（1408 例基线不回归 + 本批新增用例逐迭代计数登记——「单文件例数 + 提交总增量分列附合计自校验」）+ 一次中文 conventional 提交 + 隔离手工验证项写入提交说明；迭代期间不动 `package.json` 版本号（批次末统一 v0.15.0，release_plan 阶段）。本设计不执行任何 git 写操作。
- 验证 rig：系统 Temp 下 `kb-verify-i50b4` 隔离临时知识库 + 隔离 udd（PRD §7.4：同名笔记对种子（C67）、被引用笔记 + 批量选中集种子（C68）、多类型媒体小样本（C71）、多笔记选中集（C69）、锁定笔记种子（C70））；真实数据目录 `F:\tool\zsk\data` 与真实思源实例全程零触碰（红线）；禁止 taskkill msedge.exe、禁止运行 build/pack 由设计侧遵守。
- **源码再核实增补（PRD §5 之外本设计新钉死的事实，全部 HEAD e808c68 实读；批次 3 §1.1-⑮ 教训——凡既有行为断言一律以实读为准）**：
  ① `shared/search-syntax.ts` 144 行实读与 PRD §5-3 一致：L46-48 `isQuotedSegment`（startsWith/endsWith `"` 且长度 ≥2）、L54-99 `parseSearchSyntax`（L64 `raw.split(/\s+/)` → L66 引号段短语 push `slice(1,-1)` → L73-80 tag:（trim/空值 emptyTag/值原样）→ L82-95 type:（toLowerCase 枚举/非法归并 emptyType）→ L96 textToken 兜底含未闭合引号原样）、L106-115 `matchesSyntax`（L107 emptyTag/emptyType 首检短路；L110-113 短语 body 大小写不敏感子串——围栏不排除）、L122-129 `filterHitsBySyntax`（byId Map）、L137-145 `buildOperatorHits`（L139-143 updatedAt 倒序显式排序；L144 snippet 恒空串 score 0）。**引号邻接现状行为**：`"a"b"c"` 经 split 为单 token `"a"b"c"` → isQuotedSegment 成立 → slice(1,-1) = `a"b"c` 单短语——C63 收口后该形态行为变化（引号作 token 边界 → 短语 `a` + 词 `b` + 短语 `c`），属收口有意变更（PRD P0「引号作 token 边界……S2 微调权」授权面），单测分列钉死。
  ② `components/SearchBar.tsx` doSearch 实读 **L66-113**（PRD §5-3 记 L76-96 有偏移）：L76 `parseSearchSyntax(trimmed)`；**L77-78 hasOps**（tags|types|phrases|emptyTag|emptyType——与 PRD 一致）；L79-86 无操作符直通 `kb.search(trimmed)`；L88-104 操作符三路径（L89-91 emptyResult→[] 空短路；L92-93 token 路径 `filterHitsBySyntax(await kb.search(textTokens.join(' ')), notes, ast)`；L94 纯操作符路径 `buildOperatorHits`）；L100 searchQuery 派生（textTokens 非空→join，否则原串）；L110-112 recordQuery fire-and-forget 原始串。**C64/C65 增量点 = L77-78 hasOps 只增两次（同点错峰）+ L89 emptyResult 判定族扩展**。
  ③ `shared/todo-extract.ts` 实读与 PRD §5-4 一致：L21-31 `TodoItem{noteId,text,checked,indentLevel,orderIndex}`、L35 `TASK_LINE_RE = /^([ \t]*)([-*+]) \[( |x|X)\] (.*)$/`、L38 FENCE_RE、L43-86 `extractTodos`（围栏内一律不提取/空文本项跳过/tab=2 空格折算）、L97-106 `collectTodos`（模块级引用缓存）、L119-124 `groupTodosByCompletion`。**C65 消费口径 = extractTodos(noteId, body) 零改动复用**。
  ④ **restore 链路实锤（C67 核心证据，与 PRD §5-6 一致）**：`core/note-service.ts` L213-227 restore——L216-218 NotFoundError「回收站内不存在: {id}」；**L220-221 仅同 id 守卫**（`fileExists(noteAbs)` → ValidationError「笔记已存在，无法还原: {id}」——**无同名检查，缺口实锤**）；L223 fsp.rename 移动语义。`store.ts` L1038-1042 `restoreFromTrash`（L1039 kb.restoreNote → L1040 refreshNotes → L1041 状态栏「已还原」——**无同名预检**）；L1273-1275 `bulkRestoreSelected`（不二次确认直通 startBulkRun）。
  ⑤ **批量还原成功集不可达实锤（C67 批量聚合的数据源定夺依据）**：`shared/types.ts` BulkOutcome（L573-584）与 BulkResult（L524-538）**只含 counts + issues，无成功 id 清单**；`core/bulk/bulk-service.ts` restore L148-166 success 项含 title（L157）但 runSerial（L234-278）**仅把 skip/fail 的 title 写入 issues**（L271-273）——渲染层终态拿不到成功集标题。但 **渲染层既有同款口径先例**：`renderer/lib/bulk-undo.ts` buildUndoRecord 注释钉死「成功 id = 请求 ids − issues（skip+fail）id 集」（集合差纯函数，bulk 终态编排先例）+ store L137-138/L1241-1246 `pendingBulkRequest: {operation, ids}`（**全部 operation 发起即登记**，含 restore）+ trashNotes 切片（store L100/L455——回收站标题数据源）。C67 批量聚合可零 core 改动落地（口径与约束见 D3④）。
  ⑥ `bulkTrashSelected` 实读 **L1255-1265**（PRD §5-7 记 L1254-1265，函数体 L1255 起）：L1257 bulkProgress 守卫 → L1259 ids.length===0 return → **L1260-1263 仅 `ids.length > BULK_BATCH_THRESHOLD`（=20，shared/constants）有 window.confirm**（文案「将移入回收站 ${ids.length} 条笔记。回收站中的笔记可逐条还原。是否继续？」逐字）→ L1264 startBulkRun（≤20 直通——裁定 5 文化实锤）。
  ⑦ **批量终态面实读（C67/C68 追加行落点依据）**：`store.ts` L1306-1329 `handleBulkProgress`——running 更新 bulkProgress；终态 patch（bulkProgress 清空 + bulkResult = progress.result + bulkSelectedIds 清空；trash/tag 经 pendingBulkRequest 构建撤销记录——**restore 终态 buildUndoRecord 返回 null**（bulk-undo.ts L31 仅 trash/tag））；L1325-1327 statusMessage = progress.message（主进程文案）；**L1328 `void run(refreshNotes)` 在 patch 之后**——聚合计算须在 patch 前用旧快照（trashNotes 刷新前标题可达）。`components/BulkActionBar.tsx` L38-70+ `BulkResultSummary`（终态汇总条：标题行「{操作}：成功 x · 跳过 y · 失败 z」+ issues 逐条 + 撤销/关闭按钮；**export 特有信息行先例**（exportDir/mediaCopied——L74+ 「输出目录」行族）——C67/C68 追加行同族落点）。
  ⑧ `ItemList.tsx` 569 行实读：**类型徽标三分支 = L319（普通/置顶组行 renderNoteRow——title 行内 badge）/ L364（回收站行 trashNotes.map——title 行内 badge）/ L427（待办行 meta 区 badge——来源笔记存在时）**；`TYPE_LABEL` L48；**搜索分支（searchHits!==null，L439+ 渲染）title 行无类型徽标**（仅 BulkRowCheck + Highlighted 标题——**徽标同位面在搜索分支不存在，C70 覆盖天然止于三分支**，如实登记）；单条还原按钮 L370-376（批量模式隐藏——UNCLEAR 9 裁定现状）；`note-lock.ts` isNoteLocked/LOCK_BLOCKED_MESSAGE 资产在位；store locks 切片 L286/L371/L477（refreshNotes prefsGet 搭车）在位。
  ⑨ 存储体检实读（C71）：`shared/types.ts` StorageReport L822-842（dirSizes{notes,media,trash}/totalBytes/noteCount/trashCount/orphans/**history?（L841 只增可选字段先例逐字在位）**）；`core/storage-service.ts` inspect L84-131（dirBytes×3 + 孤儿扫描 + L122-129 history 注入面 + L125-126 dirSizes/totalBytes 组装——**mediaDetail 组装插入点 L125-130**）；**`core/vault.ts` 媒体布局可切换 fixed/flat（L59-71：flat 布局下 imageDir/videoDir/audioDir 一律返回 media 根——C71 细分统计不可经 vault 方法，须按 fixed 子目录常量路径）**；`shared/constants.ts` L11-17 MEDIA_DIR/IMAGES_SUBDIR/VIDEOS_SUBDIR/AUDIO_SUBDIR 在位；`SettingsDialog.tsx` 体检面板 L665-700（span 汇总组 L670-673 笔记/媒体/回收站/总计 + 版本历史快照行 L681-690 + 最近备份行 L695+；formatBytes L286；REPORT_DEBOUNCE_MS=400 L47-55）。
  ⑩ PDF/导出管线实读（C69）：`main/pdf-export.ts`——L36 PdfPrintOptions / L43 PdfWindowHandle / L50 PdfExportDeps（六面注入缝：createWindow/showSaveDialog/writeFile/rmTmp/scanDir/homeDir）/ L73 模块级 busy / L96+ exportPdfFromHtml（busy 占用 ValidationError 中文「已有 PDF 导出任务进行中」；finally 清理必达；pdfFailureMessage「PDF 导出失败：{原因}」）；`core/bulk/export-naming.ts` L42 ExportNaming（sanitizeFileStem L48 + uniqueFileName 同名序号大小写不敏感）；`store.ts` L1573 `assembleExportHtml(note)`（C60 D5 抽取共享——媒体预解析/rewrite/静态标签/buildExportHtml 全段）、L1686-1712 `exportCurrentPdf`（守卫 + **exportPdfRunning 任务锁（store L326 初值 false）** + finally 释放——C69 互斥面基线）；`ipc.ts` NoteExportPdf 频道 L212 + NoteExportPdfPayload{title,noteId,html,lastDir?}（**一频道两态先例**：recordQuery {query?, clear?} L406 注释族）；`kb.ts` L251 chooseDir(options?)（dialog:chooseDir——原生目录对话框，C69 目录选择落点）；`BulkActionBar.tsx` L144-154 常规视图四按钮族（移入回收站/添加标签/移除标签/导出——C69 新按钮同族位）+ L29-35 `OPERATION_LABEL: Record<BulkOperation, string>`（**若扩 BulkOperation 联合须同步此 Record**——D4② 不扩的论据之一）；`types.ts` L505 BulkOperation 五值联合。
  ⑪ MCP 实读（C66）：`mcp/tools-read.ts` search_knowledge L79-104（description L80-81、query `z.string().min(1)` + describe「检索关键词，支持中英文」L84、limit 默认 SEARCH_DEFAULT_LIMIT(=50，constants L48) max 200、L85 `ctx.search.search(query, limit)`、L87-100 findPathById 并发容错 enrichment、L102 textResult{query,total,hits}）；get_backlinks L223-252（L228 listAll 活跃区直读、L231-235 NotFoundError「笔记不存在: {id}」、L238 `buildLinkGraph(notes).inByTarget.get(id)`、L240-247 来源级 counter 首现序聚合）；工具 8+5=13 复核；`shared/wiki-links.ts` **outBySource: Map<string, ParsedLink[]>（L78 契约 / L248 建 / L281 set / L283 return）**——get_forwardlinks 消费面零改动可达；ParsedLink{targetId,anchorText,kind,orderIndex,excerpt}（L51-58）。
  ⑫ siyuan 抖动面实读（C72）：`siyuan-sync-engine.test.ts` **grep 实测 54 处 it(/test( 命中**（PRD 登记口径 48 例——差异如实登记，S3 以 vitest 运行计数为准）；L413 describe「记录丢失重建（1.16 用例 10，P0-08）」/ L440 抖动用例「重建后本地有改动 → first-sync 保护停下…」在位；**关键发现：测试 harness 已注入 `sleep: async () => undefined`（test L100——「删除后历史复核等待 3 秒 → 测试注入 0」）**，引擎 `SyncEngineDeps.sleep?: (ms) => Promise<void>` 注入缝（engine L115/L1280）**已被测试消费——sleep 面已确定化**；引擎残留时点 = L376-377 defaultSleep（仅 deps 未注入路径）/ L460 startedAtMs: Date.now() / L660 进度节流 Date.now（**两者皆为展示/节流字段，不参与断言比较**）；planner L402/L536 localChanged = fp !== item.syncedHash 在位。归因候选面与治理口径见 D5。
  ⑬ Esc/浮层现状（C69 盘点依据）：`shortcut-table.ts` closeTopLayer L55（头注序表 L50-52：tagColorPicker 已在浮层组末 renameConfirm 之后——批次 3 D6 交付终态）；App.tsx overlayOpen 名单（renameConfirm 注释「16→17」L157——**17 项现状**）；非模态浮层不入名单先例（tagColorPicker/hitsPreview/captureOverlay/inNoteFind）。**C69 本设计零新增浮层（D4⑥ 盘点结论）→ 名单 17 项不变、closeTopLayer 零改动**。
  ⑭ `renderer/lib/delete-confirm.ts` 实读（C68 复用基线）：buildDeleteConfirmText（base「确认删除「{title}」？将移入回收站，可一键还原。」+ refCount>0 追加「\n另有 {n} 篇笔记引用了 [[{title}]]，删除后这些链接将成为未解析链接。」）+ countTitleRefs（scanWikiTitleRefs 复用 + excludeId 自身排除 + 去重保序）——**单篇口径与批量口径文案基线不同源**（批量确认基线 = bulkTrashSelected L1261 文案），C68 新文案纯函数落同模块只增（D6）。
  ⑮ 帮助面板现状（C63/C64/C65 UI 落点）：`ShortcutHelpDialog.tsx` L45「搜索支持 tag:标签名、type:类型、"精确短语" 组合检索。」（C53 行——C63 更新对象）+ L46 文内搜索行（C54）——两行同区 form-hint 静态行先例（批次 3 D 登记形态），C64/C65 新增行同区追加。
  ⑯ 测试基线计数实测：search-syntax.test grep 28 处命中（PRD 28 例一致）、note-service.test 30、bulk-service.test 31、ipc-contract.test grep 57 处（PRD 56 例微偏登记——以运行计数为准）、mcp-tools.test 44；vitest `npm test` = `vitest run`；无 jsdom 基建（组件行为隔离手工覆盖，纯逻辑下沉可单测层——历批口径）。
  ⑰ 动作表实读：`commands.ts` grep `id: '` 计 **33**（note.lockToggle L227 / note.exportPdf L390 在位）——**本批零新增命令动作**（C69 入口 = BulkActionBar 按钮非命令面板），动作表 33 维持口径 T09 登记断言。
  ⑱ store 会话态先例族实读：exportLastDir L144（不落盘注释先例）、backupLastDir L151-153、exportPdfRunning L326、bulkResult L318、pendingBulkRequest L138——C67/C68/C69 新增会话字段全部同族登记（会话态不落盘注释同款）。

#### 1.2 总体方案与架构模式

批次 4 的十个特性沿用既有三层模式（渲染层「纯函数模块 lib/ + 组件 components/ + store 动作」；主进程「ipc-handlers 薄桥 + core 服务 + main 功能模块（pdf-export 先例）」；跨进程契约 shared/），按特性性质落位：

1. **C70 列表行锁定标记（T01）**：ItemList 三分支（§1.1-⑧）类型徽标同位接入 `<span className="badge badge-lock">已锁定</span>`（--badge-lock token 复用零新增）+ isNoteLocked 纯函数复用 + locks 切片订阅（C55 资产全复用）。**零新存储零新 IPC 零写入**。
2. **C71 存储体检媒体细分（T02）**：StorageReport 只增可选字段 mediaDetail（history? 先例）+ inspect 三 fixed 子目录只读统计（缺失 = 0）+ 设置面板「媒体细分」行（既有 formatBytes 口径）。**零写零新 IPC（storageInspect 同频道）**。
3. **C63 多词短语收口（T03 · 词法地基）**：parseSearchSyntax 词法改造为**引号感知单遍扫描**（内部 tokenize：`"…"` 段 = 一个短语可含空格、引号作 token 边界、未闭合引号容错现状零回归、普通查询恒等）——单模块单点改造，消费方零改动。**零组件零 IPC 零写**。
4. **C64 排除语法（T04）**：AST 只增 excludes/excludedTags/emptyExclude + matchesSyntax 排除检查（正向通过后追加——合取否定）+ SearchBar hasOps 第一次增量 + 帮助面板行。索引零触碰。
5. **C65 任务操作符（T05）**：AST 只增 tasks/emptyTask + matchesSyntax 任务条件（extractTodos 复用三 scope + term 子串 + 同族 OR）+ SearchBar hasOps 第二次增量 + 帮助面板行。todo-extract 零改动。
6. **C66 MCP 第三批（T06）**：search_knowledge 操作符感知（schema 零变更、三路径与桌面同源编排、纯操作符路径 limit 截断）+ 新只读工具 get_forwardlinks（outBySource 镜像消费）。工具 13→14 全只读。
7. **C67 还原同名复检（T07）**：findTitleCollisions 纯函数（renderer/lib）+ 单条还原状态栏披露（**变体 B 零步增**）+ 批量还原终态聚合追加行（成功集 = pendingBulkRequest.ids − issues id 集口径，零 core 改动）。**note-service/bulk-service 零变更红线**。
8. **C68 批量删除披露（T08）**：countBulkTitleRefs 纯函数（并集去重 − 选中集自身）+ >20 确认追加行（事前）+ 终态结果面追加行（事后全路径，**每路径恰一次**）+ 降级不阻断。零新增确认框。
9. **C69 批量 PDF 导出（T09）**：**渲染层串行编排 + note:exportPdf 一频道两态扩展（载荷只增 dir——零新增 IPC 频道）+ 主进程 exportPdfToDir 目录写入分支（无保存对话框）+ 原生目录对话框（kb.chooseDir）+ BulkActionBar 进度区/终态卡扩展（非模态族复用——零新增浮层零冒泡面）**。
10. **C72 siyuan 抖动治理（T10）**：根因定位报告 + 测试层确定化修复（siyuan 源码零 diff 默认；sleep 面已注入确定化——§1.1-⑫）+ 引擎注入缝受控例外三重登记路径 + 兜底报告。

架构模式总结：渲染层三层不变；主进程 pdf-export 模块扩展（依赖注入缝/busy/清理必达纪律全复用——C60 先例延续）；跨进程 shared 纯函数族演进（search-syntax 三点扩展 + types 只增）；**本批零新增 IPC 频道**（C66 走 MCP 独立进程非 Electron IPC；C69 = note:exportPdf 载荷只增 dir 字段一频道两态——recordQuery 两态先例同款）；**本批零新增浮层、零 Esc 层序插入**（C69 盘点结论 D4⑥——overlayOpen 名单 17 项不变）；浮层组件禁止自建 window Esc 监听约定延续。

**模块关系图**（本批新增/触碰模块与既有体系的关系；`«新»` 为本批新增纯函数/函数，其余为修改）：

```mermaid
flowchart LR
    subgraph renderer["渲染层"]
        subgraph libs["lib 纯函数模块（node 可单测）"]
            TC["«新» title-collision.ts<br/>findTitleCollisions"]
            DC2["delete-confirm.ts（改：+countBulkTitleRefs<br/>+buildBulkTrashConfirmText）"]
            NL2["note-lock.ts（零改动复用）"]
            SS2["search-syntax.ts（shared——C63/C64/C65 三点扩展）"]
            BUL["bulk-undo.ts（口径参照零改动）"]
        end
        subgraph comps["components"]
            IL["ItemList.tsx（改：三分支锁定徽标）"]
            SBAR["SearchBar.tsx（改：hasOps 两次增量）"]
            SD2["SettingsDialog.tsx（改：媒体细分行）"]
            SHD["ShortcutHelpDialog.tsx（改：行更新1+新增2）"]
            BAB["BulkActionBar.tsx（改：导出 PDF 按钮+<br/>进度区+终态卡扩展——非模态族）"]
        end
        STORE3["store.ts（改：restoreFromTrash 预检+<br/>bulkTrashSelected 披露+handleBulkProgress 聚合+<br/>批量 PDF 编排 bulkPdfRun+pdfLastDir/pdfBatchRunning 会话态）"]
        KB3["api/kb.ts（改：exportPdf 载荷扩展包装——零新方法或同名扩展）"]
    end
    subgraph mainproc["主进程"]
        IPC3["ipc-handlers.ts（改：note:exportPdf 委托面 dir 分支）"]
        PDF2["pdf-export.ts（改：+exportPdfToDir 目录写入分支<br/>——无对话框/busy/清理必达/ExportNaming 复用）"]
    end
    subgraph core3["core（本批零变更）"]
        NS["note-service.ts（零变更红线——restore 同 id 守卫维持）"]
        BSV["bulk-service.ts（零变更红线——同 id 跳过报告维持）"]
        STS["storage-service.ts（改：inspect += mediaDetail 三子目录统计）"]
        SY["siyuan/*（零 diff 默认——C72 治理例外须三重登记）"]
    end
    subgraph shared3["shared（跨进程零依赖纯函数）"]
        SST["search-syntax.ts（改：词法收口+excludes+tasks）"]
        TED["todo-extract.ts（零改动——C65 复用）"]
        WKL["wiki-links.ts（零改动——C66 outBySource 消费）"]
        WKR2["wiki-refs.ts（零改动——C68 scanWikiTitleRefs 复用）"]
        TYT["types.ts（改：StorageReport.mediaDetail?<br/>+NoteExportPdfPayload.dir?——只增）"]
        IPS["ipc.ts（改：NoteExportPdfPayload 注释+字段——零新频道）"]
    end
    subgraph mcp3["MCP 独立进程（零 Electron IPC）"]
        TR3["tools-read.ts（改：search_knowledge 操作符编排<br/>+«新» get_forwardlinks）"]
    end
    TC --> STORE3
    DC2 --> STORE3
    NL2 --> IL
    SS2 --> SBAR
    SST --> SBAR
    TED --> SST
    WKL --> TR3
    SST --> TR3
    STS --> TYT
    STORE3 --> KB3
    KB3 --> IPC3
    IPC3 --> PDF2
    BAB --> STORE3
    SD2 --> STORE3
    STORE3 -.bulkResult 追加行.-> BAB
    STORE3 -.状态栏披露.-> STORE3
```

#### 1.3 关键设计问题定夺（D1–D6）

**D1 C63 引号感知词法定夺（T03 词法地基——详见 §1.6）**：

- **改造落点 = `shared/search-syntax.ts` 单模块单点**（L54-99 parseSearchSyntax 内部词法；导出面 parseSearchSyntax/matchesSyntax/filterHitsBySyntax/buildOperatorHits/SearchSyntaxAst 全部对外签名零变更——消费方 SearchBar/MCP 零改动特征）。
- **实现形态 = 内部私有扫描函数 `scanTokens(raw: string): Token[]`**，`Token = { text: string; quoted: boolean }`：单遍字符扫描——普通态按空白切分累积；遇 `"`（非引号态内）进入引号态向后寻找下一个 `"`：找到 → 产出 `{ text: 引号间字面, quoted: true }`（**引号内允许空格、一律字面**——含 tag:/type:/task:/- 前缀字面与保留字，slice(1,-1) 等价口径不变，无转义语法）；**未找到（未闭合）→ 该 `"` 字符按普通字符并入当前累积段继续扫描**（现状容错形态逐字保持：`报销 "季度 总结` → 普通段 `报销`、`"季度`、`总结` 三 textToken——§1.1-① 既有单测语义零变更锚）。主循环消费 Token[]：quoted → phrases.push(text)（**前缀判定跳过**——引号内字面零变更）；非 quoted → 现行 tag:/type:/textToken 判定链零改动。
- **引号作 token 边界的精确口径（PRD P0 授权 S2 微调权，本设计定稿）**：引号字符出现处即当前普通段的结束点——`a"b c"d` → 普通段 `a` + 短语 `b c` + 普通段 `d`；`"a"b"c"` → 短语 `a` + 词 `b` + 短语 `c`（与现状单 token `a"b"c` 行为差异 = 收口有意变更，§1.1-① 登记 + 单测分列钉死）。引号邻接不产生空 token（`a""` → 词 `a` + 空短语 `""`→ slice 口径空串——**空短语边界登记**：空串短语对 body 的 `includes('')` 恒 true（JS 语义）——如实口径：等价「无约束」，单测钉死该边界形态不抛错）。
- **未闭合引号 + 后续引号的交互口径**：`"a b"c"` → 首 `"` 入引号态寻得下一 `"` → 短语 `a b`；余 `c"` → 普通段 `c"`（尾引号未闭合按普通字符）——与逐 token 独立扫描等价（扫描序天然达成）。
- **操作符判定次序（C64/C65 共享地基约束，本定夺先行钉死）**：quoted token 永不进前缀判定；非 quoted token 判定链 = tag: → type:（现行）→ **（T04 增）`-` 前缀 → （T05 增）task:/task-todo:/task-done: 前缀（三前缀先于 task: 判定——`task-todo:x` 不以 `task:` 起始天然无碰撞，判定序防御性钉死）** → textToken 兜底。全部前缀判定 in lowercase 域进行、大小写不敏感（tag: 族口径）。
- **普通查询恒等主断言**：无引号无操作符查询 → scanTokens 产出全 `{quoted:false}` token → textTokens = 原词、其余空——与 v0.14.0 字节级恒等（既有 28 例零弱化回归）。短语匹配口径零变更（matchesSyntax L110-113 只改提取不改匹配）；hasOps/SearchBar 零变更（短语已计 hasOps L78）。
- OQ1 批准口径落实：收口 + 未闭合容错零回归 + 无转义 + 帮助面板行「搜索支持 tag:标签名、type:类型、"精确短语" 组合检索。（短语可含空格。）」（CHANGELOG Changed 登记）；回退成本 = 词法单点 revert + 测试 revert（迭代范围隔离）。

**D2 C64/C65 AST 扩展与组合语义定夺（T04/T05——详见 §1.6）**：

- **AST 只增不改（T04）**：`SearchSyntaxAst += { excludes: string[]; excludedTags: string[]; emptyExclude: boolean }`——`-` 起始非引号 token：剥首个 `-` 后剩余段为空 → `emptyExclude = true`（空候选集诚实——emptyTag/emptyType 族）；`-tag:值`（剥 `-` 后命中 tag: 前缀）→ excludedTags.push(值)（值口径与 tag: 一致：trim + 大小写敏感精确；`-tag:` 空值 → emptyExclude）；`--词` → 仅剥首个 `-`，余下 `-词` 原样为 excludes 词；词中 `-`（abc-def）→ 普通 textToken 零变更；引号内 `-` 字面（D1 词法地基——quoted 永不进 `-` 判定）。
- **AST 只增不改（T05）**：`SearchSyntaxAst += { tasks: Array<{ scope: 'any' | 'todo' | 'done'; term: string }>; emptyTask: boolean }`——前缀判定序 task-todo: → task-done: → task:（lowercase 域；大小写不敏感）；term = 前缀后剩余段 trim（**term 为单 token 内段——不跨空白**；含空格需求须引号包裹为短语场景，记录观察——Obsidian 嵌套括号 `task:(a OR b)` 范围外）。空值（`task:` 空 term）→ emptyTask true。
- **组合语义（matchesSyntax 增量口径，单测钉死）**：正向链零变更（empty 首检族扩展为 emptyTag||emptyType||emptyExclude||emptyTask → false；tag/type/短语同型 OR 跨型 AND 零变更）→ **追加排除检查**：excludes 任一命中 `note.body` **大小写不敏感子串**（含围栏内——body 全文族与短语同口径；**与正向词的索引族口径差异如实记录**：正向词经索引 content = summary+tags+url+body（§1.1 search-service 实读，MCP/桌面同）——排除/短语 = body 族，口径差异在案非缺陷）→ false；excludedTags 任一 `note.meta.tags.includes(值)`（大小写敏感精确）→ false——**排除同型多值 = 合取否定（AND）**：`-a -b` = 不含 a 且不含 b（逐条件破坏单测）；**任务条件**：tasks 非空 → `extractTodos(note.meta.id, note.body)` 一次取项（单笔记单调用——多 task 条件复用同数组）→ `tasks.some(item => scope 满足且 item.text.toLowerCase().includes(term.toLowerCase()))`（scope='any' 恒 / 'todo' = !checked / 'done' = checked；term 大小写不敏感子串；围栏排除 = extractTodos 资产口径联动）→ 不满足任一 → false；**task 三前缀同族 OR**（some 语义天然达成）；tasks 空 → 本维直通零回归。
- **matchesSyntax 单一来源纪律延续**：filterHitsBySyntax/buildOperatorHits 零变更（L102-104 头注纪律）；matchesSyntax 需 import todo-extract（shared 内同层方向合法——todo-extract 零依赖纯函数）。性能口径：纯任务查询全量 extractTodos 扫描 = C42 collectTodos 同族（P0 单人工具规模可接受）。
- **SearchBar hasOps 两次增量（同点错峰）**：T04 改 L77-78 → `|| ast.excludes.length > 0 || ast.excludedTags.length > 0 || ast.emptyExclude`；T05 再增 → `|| ast.tasks.length > 0 || ast.emptyTask`；L89 emptyResult 判定同步扩展（四 empty 标志 → [] 空短路——**空短路零结果现状空态、不发索引请求**）。三路径结构零变更：纯排除/纯任务（textTokens 空）→ buildOperatorHits 全活跃过滤 updatedAt 倒序；混合 → token 路径（索引 limit 50 如实缩减同族 OQ1③ 口径）。searchQuery 派生零变更（L100：textTokens 空 → 原串——排除/任务串照旧入原串展示）；历史记录原始查询串照旧（L110 零改动）。
- **帮助面板**：T04 新增行「搜索支持排除语法：词前加 - 排除含该词的结果；-tag:标签名 排除含该标签的笔记。」；T05 新增行「搜索支持任务操作符：task:关键词 找含该任务的笔记，task-todo: 仅未完成，task-done: 仅已完成。」（L45-46 同区 form-hint 追加——§1.1-⑮）。

**D3 C67 还原同名复检定夺（T07——变体 B 默认零步增）**：

- **纯函数落位 = `src/renderer/lib/title-collision.ts`（«新»）**：`findTitleCollisions(activeNotes: Note[], candidateTitles: string[], excludeIds: string[]): string[]`——口径 = **还原后活跃库同名多重度 ≥2 的标题清单**（统一口径：集外活跃同名与还原集内互同名一并覆盖）：candidateTitles ∪ activeNotes 中标题 ∈ candidateTitles 且 id ∉ excludeIds 的笔记标题 → 统计每个候选标题在「活跃库（排除 excludeIds）」中的出现数 + 候选集中出现数，总数 ≥2 → 冲突。标题精确匹配（大小写敏感——C01/wiki-links trim 精确口径族；候选标题先行 trim 口径登记）。单条/批量两消费方同源。
- **单条还原接线 = store.restoreFromTrash（L1038-1042）增量，变体 B 事后披露**：还原前预检——候选标题 = trashNotes 切片中该 id 笔记标题（还原成功前 trashNotes 未刷新——时序安全）；活跃库 = store.notes；excludeIds = [id]。try { 预检 } catch { 冲突清单 = []（降级不阻断——C56 防御口径同款）} → kb.restoreNote 既有通道零改动 → 成功后状态栏：零冲突 = 「已还原」（L1041 现状**逐字零回归**）；有冲突（取首个冲突标题 title）= 定稿「已还原。库中已存在同名笔记「{title}」，[[{title}]] 相关链接将无法自动解析。」（族一致：C43 RenameConfirmDialog L41-43 + C56 [[标题]] 族）。**变体 A 不施工**（OQ4 代理裁定默认；若用户后续批准——切换口径 = 预检命中时先行 window.confirm 定稿文案「库中已存在同名笔记「{title}」，还原后 [[{title}]] 相关链接将无法自动解析。仍然还原？」取消即 return，改动面 = restoreFromTrash 一处分支 + 文案常量，UNCLEAR-3 登记）。
- **批量还原聚合 = handleBulkProgress restore 终态增量，零 core 改动**：成功集判定 = **pendingBulkRequest.ids − result.issues 的 id 集**（buildUndoRecord L26-27 同款集合差口径——§1.1-⑤ 实锤先例）；候选标题 = trashNotes 切片按成功集 id 映射（**计算时机 = handleBulkProgress patch 前**——L1328 refreshNotes 之前 trashNotes 未刷新，§1.1-⑦ 时序实读）；excludeIds = 成功集 ids（集内互同名经多重度自然捕获）。**完成态（completed）聚合**：m = findTitleCollisions 冲突涉及篇数（成功集中标题 ∈ 冲突清单的篇数）→ m > 0 → store 会话字段 `bulkRestoreCollisions: number` 置 m（BulkResultSummary restore 特有行渲染——export exportDir 特有行先例同族）；m = 0 → 零追加（现状零回归）。**取消态（cancelled）不聚合**：取消时未处理项不进 issues、成功集不可精确判定（集合差会把未处理项误计为成功——D3 定夺：取消态跳过聚合不追加行，终态消息「已取消：已处理 x/N 条，已还原部分保留」为既有诚实面——口径如实登记 UNCLEAR-4）。同 id 跳过项（skip）经 issues id 集天然排除不计 m。**note-service/bulk-service 零变更红线**：restore 同 id 守卫/跳过报告语义零触碰（受保护基线 30/31 例全绿断言）。
- **零 IPC 零落盘**：单条预检与批量聚合全部渲染层内存计算（store.notes + trashNotes 全量在内存——C01 先例）；披露计算零落盘；`.trash/` → `notes/` 移动语义零变更。
- 状态存储：`bulkRestoreCollisions: number`（会话态初值 0 不落盘——bulkResult 先例注释同款；startBulkRun 发起时重置 0 + handleBulkProgress trash/tag 等非 restore 终态重置 0——防陈旧值残留）。

**D4 C69 批量 PDF 导出编排定夺（T09——本批最大改动，含冒泡面盘点）**：

- **① 编排落点 = 渲染层串行循环（OQ6① 倾向定稿）**：store 新动作 `bulkExportPdfSelected()`——守卫（selectedCount === 0 || bulkProgress !== null || pdfBatchRunning || exportPdfRunning → 状态栏拒绝，文案「已有 PDF 导出任务进行中」/「请先勾选要操作的笔记」族）→ 目录选择 `kb.chooseDir({ title: '选择 PDF 导出目录', defaultPath: pdfLastDir })`（**原生目录对话框——取消 → null 即 no-op 零状态变更**）→ pdfLastDir 会话回写 → pdfBatchRunning = true → 逐篇循环：`assembleExportHtml(note)`（L1573 资产零行为变更复用）→ `kb.exportPdf({ title, noteId, html, dir })`（**dir 分支——见②**）→ 每篇完成更新进度（状态栏「正在导出 PDF {i}/{N}…」+ BulkActionBar 进度区）→ 取消检查点（篇间——pdfCancelRequested 标志，当前篇完成后终态）→ 终态结果卡数据（成功 n / 失败 m + 失败原因逐条——单篇异常捕获计 fail 不中断，bulk-service runSerial 单条失败不中断口径同款）。主进程侧循环备选不取（HTML 装配依赖 React/kbmedia 必须渲染层——迁移不推荐，PRD 同款）。
- **② 通道形态定夺 = note:exportPdf 一频道两态扩展（零新增 IPC 频道）**：NoteExportPdfPayload **只增 `dir?: string`**——dir 存在 → 主进程走**新函数 exportPdfToDir 目录写入分支**（pdf-export 模块内：临时文件 + 隐藏窗口 + printToPDF + **ExportNaming.sanitizeFileStem + dir 目录扫描同名序号（大小写不敏感——scanDir 注入缝复用）+ uniqueFileName + writeFile 直接落 dir**——**无 showSaveDialog**；busy 锁复用模块级；finally 清理必达三路径同款）；dir 缺省 → 现行 exportPdfFromHtml 保存对话框分支**字节级零回归**。一频道两态先例 = recordQuery {query?, clear?}（§1.1-⑩）。**不扩 BulkOperation 联合**——论据：bulk 域 = 主进程 BulkManager 串行语义（VALID_OPERATIONS L41 / OPERATION_LABEL Record L29-35 / bulk-manager 编排 / bulk:progress 推送族全链耦合），PDF 编排为渲染层串行不进主进程 bulk 域，扩联合将迫使四文件同步且语义错位（BulkResultSummary 的 successCount/issues 结构亦与 PDF 终态口径不同构）；一动作一频道惯例下本设计以「载荷两态」达成零新频道（比新频道更克制——契约面最小）。
- **③ 任务锁与互斥**：渲染层 `pdfBatchRunning: boolean` 会话态（批量 PDF 任务锁——exportPdfRunning 先例注释同款）；C69 发起守卫见①；**startBulkRun 入口增一行守卫**（pdfBatchRunning → 状态栏「已有 PDF 导出任务进行中」拒绝——既有批量操作与批量 PDF 互斥，C25 单任务纪律同款）；单篇 PDF（exportCurrentPdf）与批量 PDF 经 exportPdfRunning/pdfBatchRunning 双向守卫互斥；主进程模块级 busy 保留（单篇频道自用 + 批量目录写入分支复用同一锁——串行循环下逐篇 await 天然无碰撞）。
- **④ 进度/取消/终态文案（PRD 定稿逐字）**：进度 = 状态栏「正在导出 PDF {i}/{N}…」逐篇更新 + BulkActionBar 常规视图进度区（bulkProgress !== null 渲染条件扩展 `|| pdfBatchRunning`——「正在导出 PDF {i}/{N}…」+【取消】按钮置 pdfCancelRequested = true（篇间生效——文案「已取消：已完成部分保留（已导出 {n} 个文件）」——BackupDialog L234 族一致）；终态结果卡 = **非模态汇总条**（bulk-result 族 CSS/结构复用，BulkActionBar 底部渲染——pdfBatchResult 会话字段：{okCount, failCount, failReasons: string[]}）：「PDF 导出完成：成功 {n} 个 · 失败 {m} 个」+ 失败原因逐条 + 【打开目录】（bulk:reveal 复用——BulkRevealPayload{dir} 既有频道零新增）+【完成】（清 pdfBatchResult）。
- **⑤ 隐藏窗口/临时文件生命周期红线沿用 C60**：exportPdfToDir 内部与 exportPdfFromHtml 同款 finally（窗口 destroy + 临时文件 rm——成功/失败/取消三路径清理必达）；临时文件名同款 `kb-export-<pid>-<ts>.html`（逐篇复用同一临时文件路径可行——串行无并发，但**每篇独立 tmp 路径防御性口径**（Date.now 同毫秒碰撞防御——`-<i>` 序号追加），实现细节登记 S4）。零笔记写入零 body 变更 → 历史快照零触发；产物库外零新增目录。
- **⑥ 模态内嵌浮层冒泡面盘点结论（batch3 教训红线——本特性盘点定稿）**：本设计 C69 **零新增 mask 浮层**——目录选择 = 原生系统对话框（kb.chooseDir，非 DOM 浮层无 mask 无冒泡面）；进度区/终态卡 = BulkActionBar 非模态汇总条（无 mask、不属 overlayOpen 名单、无关闭按钮冒泡语义——【完成】/【打开目录】为普通按钮点击）。**结论：TagManageDialog 阻断容器治理面（mask onClick 关框 + 内嵌按钮 stopPropagation）不触发；overlayOpen 名单 17 项不变；closeTopLayer 零改动；Esc 层序零插入**。若 S3 实施偏离本设计改用组件模态对话框（不推荐）→ 须补：mask 关框语义盘点 + 内嵌按钮 stopPropagation 登记 + 结构断言 + overlayOpen/Esc 层序插入（改动面上升）。
- **⑦ 大批次护栏 = 不设（S2 登记口径）**：串行 + 进度 + 篇间取消已界定成本；N 上限护栏无需求侧驱动（克制）；实机大批次时长走查为隔离手工验证项。
- **⑧ 入口**：BulkActionBar 常规视图「导出」按钮（L153）之后同族追加「导出 PDF」按钮（`.btn btn-sm`；title「将所选笔记批量导出为 PDF 文件到选定目录」；disabled 口径同款 running || selectedCount === 0）。命令面板零新增动作（动作表 33 维持断言）。回收站视图批量 PDF 范围外（批量模式 trash 形态语义复杂）。

**D5 C72 抖动治理边界定夺（T10——测试层确定化优先）**：

- **治理边界三层口径（OQ9 代理裁定落实）**：① 默认 = **测试层确定化修复，`src/core/siyuan/` 零 diff**（零行为变更纪律）；② 引擎侧根因且测试层不可达 → 最小注入缝 = **受控例外路径**：三重登记（提交说明显式登记 + 语义等价论证——注入缝不改变任何同步语义（C57 wiki-links 迁移零行为变更重构纪律同款）+ 注入缝自身行为单测钉死）；③ **任何行为语义变更 = 红线不合规零容忍**（§3.0-7）。兜底 = 根因报告落档 + 既有「单独重跑确认」纪律维持（批次 3 口径不恶化即达标下限——迭代范围隔离可回退）。
- **归因候选面枚举（S3 实证排除/确认——报告如实含「不可完全归因」诚实口径）**：(a) **sleep 面——已排除**（§1.1-⑫ 实锤：harness 已注入 `sleep: async () => undefined`，test L100——非候选）；(b) 引擎时点 Date.now（L460 startedAtMs / L660 进度节流）——**断言面复核**：两者皆展示/节流字段不参与用例断言比较（S3 逐断言复核确认——若确认则排除）；(c) 测试层异步序（boot/makeNote/firstPush/updateBody 时序——mtime 乐观锁链 notes.update 与文件事件）；(d) fixture 共享态（跨用例/跨文件并行污染——harness per-test TestEnv tmpdir 隔离复核；模块级缓存面 grep：todo-extract lastNotes 等与本用例无关）；(e) 文件系统时序（Windows rename/readdir 顺序性——低概率候选）。报告落点 = 提交说明 + 测试文件头注登记（S3 定夺）。
- **确定化手法候选（S2/S3 依根因定夺）**：假时钟（vi.useFakeTimers 或固定时钟注入——backup-status 固定时钟先例）、固定种子、harness 队列注入强化、异步序显式 await 钉死、用例间状态复位核验。**受保护测试纪律**：siyuan-sync-engine 既有断言零弱化（确定化注入 permitted、断言弱化 prohibited——确需改断言 = 受控例外登记 + 正当性论证，批次 3 shortcuts.test 受控改断言先例 §3.c 门槛同款）。
- **验收**：全量测试 **10 连跑零触发**（单次失败作废重计；vitest 并行配置零变更前提）+ typecheck 绿 + 全量回归绿（1408 + 前序增量）+ siyuan 族受保护测试全绿 + 零 UI 文案零产品面（「隔离手工验证项」N/A 如实登记）。

**D6 C68 双表面零步增定夺（T08——每路径恰一次披露）**：

- **计数纯函数落位 = `renderer/lib/delete-confirm.ts` 只增**（C56 家族同模块——scanWikiTitleRefs 同消费）：`countBulkTitleRefs(notes: Note[], selectedIds: string[]): number`——逐选中笔记以 C56 countTitleRefs 同族口径（scanWikiTitleRefs(活跃笔记, 标题)——围栏/行内代码/`![[` 排除零改动）扫描 → **引用者 id 并集去重 − 选中集自身**（批内互引非外部损害——Set 差运算）→ N = 并集 size；标题重复（同名歧义）经标题扫描天然覆盖；N=0 → 零披露；计数异常 → 降级 N=0 不阻断（C56 防御口径——调用侧 try/catch）。
- **文案纯函数同模块只增**：`buildBulkTrashConfirmText(n: number, refCount: number): string`——base = bulkTrashSelected L1261 现状文案逐字「将移入回收站 {n} 条笔记。回收站中的笔记可逐条还原。是否继续？」；refCount > 0 → 追加「\n另有 {N} 篇笔记引用了本批笔记，删除后这些链接将成为未解析链接。」（\n 呈现 = 隔离手工验证项——C56 T05 先例）；N=0 → 现状文案逐字零回归。**不与单篇 buildDeleteConfirmText 混用**（基线文案不同源——§1.1-⑭ 实读；两函数同模块并存，各自单一来源）。事后追加行文案（结果面）= 「另有 {N} 篇笔记引用了本批笔记，这些链接已成为未解析链接。」（BulkResultSummary trash 特有行——export exportDir 特有行先例同族落点，**不入 confirm 文案纯函数**）。
- **每路径恰一次披露口径（编排定夺）**：N 在 **bulkTrashSelected 发起时一次计算**（选中集在 startBulkRun 前不变；缓存 store 会话字段 `bulkTrashRefCount: number`——发起即置、非 trash 终态重置 0）；>20 路径 = **事前确认追加行 only**（confirm 文案经 buildBulkTrashConfirmText；终态不重复追加——以「发起了确认且 N>0」为事前披露标志：会话字段 `bulkTrashPreDisclosed: boolean`（>20 && N>0 时 true，startBulkRun 时随任务重置））；≤20 路径 = **事后结果面 only**（终态 bulkTrashRefCount > 0 且 !bulkTrashPreDisclosed → BulkResultSummary trash 特有行渲染；事前无确认——裁定 5 文化维持）；取消路径（cancelled 终态）：结果面追加行照旧口径（成功移入部分已成删除事实——「已成为未解析链接」措辞成立；OQ5⑦ 倾向同族追加定稿）。零新增确认框零交互步增；取消/确认行为零变更。
- **零写零 IPC**：计数纯内存扫描（C01 全量扫描先例）；确认/结果面均为既有通道文案增量。

#### 1.4 C70 列表行锁定标记（T01 · 基础/低风险项）

- **接入形态（三分支逐支定夺——§1.1-⑧ 实读语义）**：
  - **L319 普通/置顶组行**（renderNoteRow title 行内，类型徽标之后）：`{isNoteLocked(locks, note.meta.id) && <span className="badge badge-lock">已锁定</span>}`——类型徽标同位、紧随其后（DOM 序：复选框 → 置顶星 → 类型徽标 → **锁定徽标** → 标题）。
  - **L364 回收站行**（trashNotes.map title 行内）：同位接入（**回收站行同位显示——OQ7② 一致性优先，不新增「回收站隐藏」特例**；类型徽标在回收站行同显故锁定徽标同族；批量模式行形态 = 同款 title 行——同位原则天然覆盖）。
  - **L427 待办行**（meta 区类型徽标同位——来源笔记存在分支内）：meta 区徽标同位接入（锁定判定 = 来源笔记 id）。
  - **搜索分支不接入**（实读：搜索行 title 无类型徽标——徽标同位面不存在；如实登记非遗漏）。
- **判定与数据源**：isNoteLocked(locks, note.meta.id) 纯函数复用（note-lock.ts 零改动）；数据源 = store locks 切片（C55 已交付——订阅经 useApp 既有选择器模式，ItemList 现势消费面核实后取用；**零新增 IPC 零新增存储**——locks 只读，setLock 零写）。实时刷新：锁定/解锁 → store locks 更新 → 列表即时（C46/C55 先例链路零改动）。
- **样式**：`badge badge-lock` 类复用（--badge-lock token C55 已交付——**零新增 token**；tokens.test COLOR_TOKENS 名单零增量预期）。文案「已锁定」与 C55 阅读区徽标同源逐字。
- **P1 裁量**：悬停 title 提示「该笔记已锁定」——**顺延**（类型徽标现无 title——维持零 title 一致性优先；登记观察）。快速切换器/命令面板接入顺延。
- 零回归：C55 阅读区徽标/守卫行为零变化（本特性纯增量渲染）；未锁定笔记行零变化。

#### 1.5 C71 存储体检媒体目录细分（T02 · 基础/低风险项）

- **类型契约（shared/types.ts StorageReport 只增）**：`mediaDetail?: { images: number; videos: number; audio: number }`（字节数；注释注明「只增可选字段」惯例——history? L841 先例同款形态；**运行时契约字段非持久化——零 prefs 零 config**）。
- **统计口径（storage-service inspect 增量）**：三 fixed 子目录 = `join(vault 根, MEDIA_DIR, IMAGES_SUBDIR/VIDEOS_SUBDIR/AUDIO_SUBDIR)`（**shared/constants 常量路径直构——不经 vault.imageDir() 等方法**：flat 布局下方法返回 media 根会重复计入，§1.1-⑨ 实读约束）；每目录 dirBytes 只读递归统计（**目录缺失 = 0**——C58 history 缺失 = 0 口径同款）；`dirSizes.media` 既有合计口径零变更（mediaDetail 为其细分分解）。**恒等断言口径定稿**：fixed 布局下 images+videos+audio = media（media 根下除三子目录与 .tmp 外无其他文件——孤儿清理落点 .trash/media/ 库外；S4 以隔离 rig 实测断言，若 media 根存在散落文件则恒等断言降为「≤」口径——登记 UNCLEAR-5）；**flat 布局三值 0**（无子目录——诚实口径，行渲染 0 B 三值）。
- **面板行（SettingsDialog 体检分区）**：插入位 = span 汇总组（笔记/媒体/回收站/总计 L670-673）**之后独立一行**（「媒体细分」label 行——版本历史快照行之前，条目序倾向 media 语义相邻）：form-label「媒体细分」+ 值「图片 {x} · 视频 {y} · 音频 {z}」（formatBytes 既有口径复用——L286）；**全零恒渲染**（OQ8④ 定稿：新库/目录全缺渲染「媒体细分：图片 0 B · 视频 0 B · 音频 0 B」诚实展示——替代「全零隐藏行」）；report null（面板未开/未加载）→ 既有 open 守卫族零渲染；watcher 防抖联动沿用（REPORT_DEBOUNCE_MS=400 零新联动）。
- **零新 IPC**：storageInspect 同频道（mediaDetail 随 StorageReport 送达）；零写零新增目录。
- **渲染映射纯函数（可测面）**：`formatMediaDetailLine(detail): string`（或组件内映射——落 lib/storage-detail.ts «新»微模块或直接 SettingsDialog 内联 + 纯函数单测；**取 lib 微模块**：`src/renderer/lib/storage-detail.ts`——`formatMediaDetail(images, videos, audio): string` 三值格式化组合，node 可单测；formatter 复用断言 = formatBytes 口径同源）。

#### 1.6 C63/C64/C65 检索语法二批（T03–T05 · 词法地基与两扩展）

（解析/组合语义定夺见 D1/D2；本节落地细节）

- **T03 词法收口**：scanTokens 私有扫描函数（D1 口径）+ parseSearchSyntax 主循环改造（Token 消费：quoted → phrases；非 quoted → 现行判定链）；对外导出面零变更。**普通查询恒等主断言 + 既有 28 例零弱化回归**为验收锚；未闭合容错现状形态逐字回归（§1.1-①）。帮助面板 L45 行更新（追加「（短语可含空格。）」——CHANGELOG Changed 登记）。
- **T04 排除**：parseSearchSyntax 非 quoted 判定链增 `-` 前缀分支（D2 口径：emptyExclude/--词/词中 `-`/引号内字面）；AST 三字段只增；matchesSyntax 正向链后追加排除检查（excludes body 不敏感子串同型**合取否定**；excludedTags 精确大小写敏感）；SearchBar hasOps/emptyResult 第一次增量；帮助面板新增行。
- **T05 任务**：parseSearchSyntax 判定链增 task-todo:/task-done:/task: 三前缀分支（判定序防御 + 互斥单测钉死）；AST 两字段只增；matchesSyntax 追加任务条件（extractTodos 单笔记单调用 + scope/term 判定 + 同族 some OR）；SearchBar hasOps/emptyResult 第二次增量（**与 T04 同点两次增量——迭代间全量回归错峰**）；帮助面板新增行。
- **matchesSyntax import 面**：search-syntax → todo-extract（shared 同层——todo-extract 零依赖纯函数，import 方向合法）；search-syntax → constants（VALID_NOTE_TYPES 既有）不变。
- **三路径编排零变更**（SearchBar L88-104 结构原样——空短路族扩展后语义一致）：纯排除/纯任务查询 → buildOperatorHits 全活跃过滤 updatedAt 倒序 snippet 空串（C53 L134 口径）；混合查询 → token 路径索引 limit 50 如实缩减同族；searchQuery 派生/历史记录/占位文案全部零变更。
- **索引层零触碰红线延续**：tokenizer/InvertedIndex/search-service/limit 50 全零改动。

#### 1.7 C66 MCP 工具扩展第三批（T06）

（口径见 PRD；本节落地细节）

- **search_knowledge 操作符感知（tools-read.ts L79-104 改造）**：**schema 零变更**（query 串原生承载操作符——z.string().min(1) 不动）；description 更新定稿「全文检索本地知识库（倒排索引，中文按双字切分，多词 AND 语义）。支持 tag:/type:/task: 操作符与 "精确短语" 组合（同型 OR 跨型 AND，- 排除）。」；query describe 更新「检索关键词，支持中英文与操作符语法」。编排 = 桌面三路径同源（**import shared/search-syntax——C57 迁移后 MCP 进程可达**；shared/todo-extract C49 先例同款）：
  - `ast = parseSearchSyntax(query)`；**emptyTag/emptyType/emptyExclude/emptyTask 任一 → `{ query, total: 0, hits: [] }`**（不发索引请求——桌面空短路 L89-91 同源）；
  - `textTokens 非空` → `ctx.search.search(ast.textTokens.join(' '), limit)` → `filterHitsBySyntax(hits, await ctx.notes.listAll(), ast)`（listAll 直读先例 get_backlinks L228 同款）；
  - 纯操作符（textTokens 空）→ `buildOperatorHits(await ctx.notes.listAll(), ast).slice(0, limit)`（**MCP limit 参数语义忠实「最大返回条数」——桌面纯操作符路径全量口径差异如实记录：参数语义使然非漂移**）；
  - limit 默认 SEARCH_DEFAULT_LIMIT(50)/max 200 零变更；**溯源 enrichment（findPathById 并发容错）对两路径命中统一适用**（操作符路径 snippet 恒空串——relativePath 照补）。
- **get_forwardlinks（新只读工具——tools-read 第 9 枚）**：description 定稿「查询某篇笔记的出链清单（它以 [[标题]] 或 Markdown 链接引用了哪些笔记）。去重笔记清单 + 每目标引用次数；未解析与歧义链接不建链（与链接面板同口径）。零写入。」；inputSchema `{ id: z.string() }`（get_backlinks 同构）；handler：listAll → id 不存在 → NotFoundError「笔记不存在: {id}」信封（L233 先例逐字同源）→ `buildLinkGraph(notes).outBySource.get(id) ?? []`（wiki-links L78 资产零改动）→ **按 targetId 首现序聚合** `[{ targetId, targetTitle, refCount }]`（get_backlinks L240-247 counter 同款手法镜像；targetTitle 经 notes id→title 映射补全——targetId 必为已解析活跃笔记（wiki-links L272 未解析/歧义不建链口径保证映射必命中））→ textResult({ id, total, links })。**自引用忠实含入**（笔记链接自身——出链入链两节均现，UNCLEAR-2 wiki-links L277-281 同源口径）；回收站不可为目标（listAll 活跃区天然）。
- **工具 13 → 14**（tools-read 8→9 + tools-write 5）；MCP 纪律不变（工具定义结构/错误信封/独立进程红线——bin.ts/ToolContext **零扩展**：新面消费 = notes 服务 + shared 纯函数）；Token 保密扫描遍历 14 工具（mcp-tools.test textstoHaveLength 惯例）；契约测试更新（13→14 受控——工具数断言登记特性本体）。

#### 1.8 C67 还原同名复检（T07）/ C68 批量删除披露（T08）

（编排定夺见 D3/D6；本节落地细节与验收口径）

- **C67 单条链路**：restoreFromTrash 增量 = 预检（findTitleCollisions）→ kb.restoreNote（零改动）→ refreshNotes → 状态栏两分支文案（零冲突「已还原」逐字 / 有冲突定稿——**族文案纯函数化**：`restoreDisclosedMessage(title: string | null): string` 落 title-collision.ts（null → 「已还原」；title → 定稿模板）——编排单测免 store 依赖）。异常降级：预检抛错 → try/catch → title = null（走现状文案不阻断）。
- **C67 批量链路**：handleBulkProgress 终态分支增量（patch 前聚合——D3③ 时序）；BulkResultSummary 增 restore 特有行（`result.operation === 'restore' && bulkRestoreCollisions > 0` → 「还原的笔记中有 {m} 篇存在同名笔记，其标题的相关链接将无法自动解析。」）；会话字段 bulkRestoreCollisions 生命周期（startBulkRun 重置/handleBulkProgress 非 restore 终态重置）。
- **C68 链路**：bulkTrashSelected 增量 = 计数（countBulkTitleRefs，try/catch 降级 0）→ 缓存 bulkTrashRefCount/bulkTrashPreDisclosed → >20 确认文案经 buildBulkTrashConfirmText（N=0 逐字回归）；handleBulkProgress trash 终态增量（!preDisclosed && N>0 → BulkResultSummary trash 特有行）；会话字段重置纪律同 C67 族。
- **零 core 改动红线（两特性共同）**：note-service.restore / bulk-service（trash/restore 路径）零变更断言——受保护基线（note-service 30 例 / bulk-service 31 例）零弱化全绿。`.trash/` 移动语义零变更（用户动作驱动既有通道）；零历史快照触发（移动语义非 body 覆写）。

#### 1.9 C69 批量 PDF 导出（T09）

（编排定夺见 D4；本节落地细节）

- **主进程扩展（pdf-export.ts）**：`exportPdfToDir(opts: { title: string; noteId: string; html: string; dir: string }, deps?: Partial<PdfExportDeps>): Promise<{ fileName: string }>`——编排：busy 锁（同模块级——占用 ValidationError 中文「已有 PDF 导出任务进行中」）→ 临时文件（每篇独立路径——`kb-export-<pid>-<ts>-<seq>.html` 序号防御）→ 隐藏窗口（createRealWindow 复用——零新窗口形态）→ loadFile → printToPDF（参数定稿零变更 {printBackground:true, pageSize:'A4', displayHeaderFooter:false}）→ **命名 = ExportNaming.sanitizeFileStem + deps.scanDir(dir) 同名集合（小写不敏感）+ uniqueFileName(stem, taken, '.pdf')**（export:html 主进程命名先例同源——渲染层无目录扫描能力）→ fsp.writeFile 落 dir → finally 清理必达。失败 CoreError 中文「PDF 导出失败：{原因}」（pdfFailureMessage 复用）。**无 showSaveDialog 分支**（目录已由原生对话框选定）。
- **ipc-handlers**：note:exportPdf handle 分流——payload.dir 非空 → exportPdfToDir；缺省 → exportPdfFromHtml（现状零回归）。「Electron 能力留主进程」纪律延续。
- **契约面（零新频道）**：ipc.ts NoteExportPdfPayload += `dir?: string`（注释登记两态语义）；KbApi 签名零变更（noteExportPdf 同载荷）；preload 白名单零变更；ipc-contract.test 增量断言（载荷字段两态——受控登记）；kb.ts exportPdf 包装零改动（载荷透传）。
- **store 编排（bulkExportPdfSelected + 取消 + 终态）**：D4①③④ 全落地——pdfLastDir/pdfBatchRunning/pdfCancelRequested/pdfBatchResult 会话字段族（初值/重置纪律注释登记——exportLastDir/backupLastDir 先例同款）；进度 = 状态栏 + BulkActionBar 进度区双呈现；取消 = 篇间检查点（pdfCancelRequested 置位后当前篇完成即终态——「已取消：已完成部分保留（已导出 {n} 个文件）」）；终态卡 = 非模态 bulk-result 族（成功/失败计数 + 失败原因逐条 + 【打开目录】bulk:reveal 复用 + 【完成】）。
- **BulkActionBar 扩展**：「导出 PDF」按钮（D4⑧）；渲染条件 `bulkProgress !== null || pdfBatchRunning || pdfBatchResult !== null`（进度区/终态卡分支——非模态汇总条，无 mask 无关闭语义）。
- **零触碰面**：笔记 .md 字节零变更（只读 body）；历史快照零触发；思源零触碰；库外产物零新增目录；命令面板零新增动作（33 维持断言）；回收站视图批量 PDF 范围外。

#### 1.10 C72 siyuan 并行抖动治理（T10 · 置末兜底）

（治理边界定夺见 D5；本节落地细节）

- **交付物三件**：① 根因定位报告（归因候选面 (a)–(e) 逐 candidate 实证排除/确认——提交说明 + 测试文件头注登记；含「不可完全归因」诚实口径）；② 测试层确定化修复（手法候选见 D5——siyuan 源码零 diff 默认；**既有断言零弱化对照**——48 例（PRD 登记口径；grep 实测 54 处命中——§1.1-⑫ 差异在案）描述文本与断言逐字对照，受控例外除外登记）；③ 10 连跑验收记录附提交说明（单次失败作废重计）。
- **注入缝单测（如引入引擎缝——受控例外路径）**：确定性注入可复现断言（固定种子/固定时钟族手法——backup-status 固定时钟先例）；语义等价论证随提交说明登记。
- **兜底路径**：根因不可达 → 报告落档 + 既有「单独重跑确认」纪律维持（**批次 3 口径不恶化即达标下限**——迭代范围隔离可回退）。
- **零产品面**：零 UI 文案零产品改动（「隔离手工验证项」N/A 如实登记）；vitest 并行配置零变更前提（pool/隔离配置审视列 P1——零依赖口径内评估）。

#### 1.11 零侵入与非回归策略

| 保护对象 | 策略 | 验证手段 |
|---|---|---|
| 笔记 `.md` 文件 | 全特性零新增写路径：C63–C66/C70–C72 零写；C67/C68 = 既有 `.trash/` 移动语义（用户动作驱动既有通道）；C69 产物库外 | 特性操作前后非用户动作 `.md` 字节 hash 不变断言；C67/C68 断言口径 = 除用户动作外零附加写入 |
| prefs.json | **零新增字段零新增段**（C70 locks 只读；C69 pdfLastDir/pdfBatchRunning 等全部会话态不落盘） | 既有 prefs 断言不改且通过；隔离 rig 走查 prefs.json 字节不变 |
| config | 零变更（PREFS_VERSION/quarantine/v1 迁移分支零触碰） | 既有 config 测试零改动全绿 |
| 思源同步 | 零新增 custom-kb-* 属性零转换逻辑改动；C67/C68 移动语义不影响同步记录；C69 零笔记触碰；**C72 默认 src/core/siyuan/ 零 diff** | 单测同步记录文件不变断言沿用 + siyuan 族受保护测试全绿 + `git diff --stat src/core/siyuan/` 空断言（T10 受控例外除外登记） |
| 搜索索引层 | tokenizer/InvertedIndex/search-service/limit 50 零触碰（C63–C65 纯函数面） | search 既有测试不改且通过；解析恒等断言 |
| 搜索既有行为 | 无引号无操作符查询字节级恒等（T03 主断言）；既有 search-syntax 28 例零弱化；SearchBar 无操作符直通分支零改动 | 恒等断言 + 全量回归 |
| note-service/bulk-service | **零变更红线**（restore 同 id 守卫/跳过报告语义维持） | 受保护基线 30/31 例零弱化全绿 + 文件零 diff 走查 |
| 既有批量流 | startBulkRun 仅增一行互斥守卫（D4③）；bulkTrashSelected/bulkRestoreSelected 行为链零变更（只增披露） | 既有批量测试全绿 + mock confirm/状态栏捕获断言 |
| 既有导出/HTML 流 | assembleExportHtml 零行为变更复用；exportCurrentPdf/exportCurrentHtml 零改动（note:exportPdf dir 缺省分支逐字回归） | 既有 pdf-export 7 例 + export-html 测试全绿 |
| 既有 Esc 层序/浮层 | **零新增浮层零层序插入**（C69 盘点结论 D4⑥）；overlayOpen 名单 17 项不变；closeTopLayer 零改动 | shortcuts.test 零改动全绿 + App.tsx 名单零 diff |
| 既有 token/动效 | 零新增 token（--badge-lock/bulk-result/btn/form-label 族复用）；零新增动效；reduced-motion 天然覆盖 | tokens.test COLOR_TOKENS 名单零增量 + 全断言通过 |
| 既有测试基线 | 1408 例不回归；受控例外预期仅：mcp-tools.test 工具数 13→14（T06 特性本体）+ ipc-contract.test 载荷字段增量（T09 两态）——其余一律只增不改 | 每迭代 npm test 全量绿 + 例外清单入提交说明 |

#### 1.12 框架与库选型及理由

- **零新增依赖**（硬约束，package.json 零变化）：词法/操作符/计数/文案组合全部手写纯函数（口径需精确可控且可单测——search-syntax/delete-confirm/wiki-refs 先例族成熟）；C69 = Electron 内置 printToPDF/dialog/BrowserWindow（批次 3 已交付框架内置能力）+ Node fs；C71 = Node fs 只读统计（storage-service 既有 dirBytes 手法）；C72 纯测试层；徽标/进度/终态卡 = 既有 token 体系 + CSS + React 条件渲染。
- 落位理由：跨进程同源纯函数留 `src/shared/`（search-syntax 演进——MCP 双端同源）；渲染层专属纯函数进 `src/renderer/lib/`（title-collision «新» + delete-confirm/storage-detail 只增——node 可单测）；主进程功能模块 pdf-export 扩展（注入缝纪律延续——C60 先例）；DOM 操作留组件层（lib 零 DOM 约定不破）。
- 不复用 BulkManager 编排 PDF（主进程无 HTML 装配能力——渲染层串行定夺，D4①）；不扩 BulkOperation 联合（bulk 域语义错位 + 四文件耦合——D4②）；不新建 PDF 结果卡对话框浮层（非模态汇总条零冒泡面零层序——D4⑥）；C67 不新增 IPC/不改 core（渲染层内存预检 + pendingBulkRequest 口径复用——D3）；C69 目录选择不用组件对话框（原生 chooseDir 最简——D4⑥）。

#### 1.13 测试设计（vitest，逐迭代成表；渲染层 DOM 交互无 jsdom 基建——组件行为以隔离手工验证覆盖为准，纯逻辑一律下沉可单测层；store 层会话态动作经 shortcuts.test 传递 import 先例可 node 直测）

| 迭代 / 文件 | 关键用例 |
|------|----------|
| T01 `ItemList` 结构断言（源码级——tag-manage-dialog.test 先例手法：readFile + 正则/toContain） | 三分支 badge-lock 接入点数钉死（L319/L364/L427 同位模式 ×3）；「已锁定」文案与 badge-lock 类名双特征；isNoteLocked 映射复用断言（note-lock.test 既有 6 例零改动——同源消费断言）；tokens.test 通过（零新 token 预期） |
| T02 `core/__tests__/storage-service.test.ts`（增量） | inspect mediaDetail：三目录各自字节/缺失 = 0/fixed 布局恒等（和 = media）/flat 布局三值 0/只读断言（零写入）；类型契约断言（mediaDetail 可选——只增） |
| T02 `lib/__tests__/storage-detail.test.ts`（新增） | formatMediaDetailLine：三值格式化组合/全零 0 B 形态/大数格式化（formatBytes 口径同源断言） |
| T03 `shared/__tests__/search-syntax.test.ts`（增量——既有 28 例零弱化） | scanTokens 词法：多词短语（含空格）/引号作 token 边界（`a"b c"d`、`"a"b"c"`）/未闭合容错逐字回归（`报销 "季度 总结`）/引号邻接不产生空 token/空短语边界（`""`）/引号内 tag:/-字面不作操作符/普通查询恒等（无引号零回归主断言）；matchesSyntax 短语 body 命中联动（围栏内命中口径）；buildOperatorHits 纯短语路径 |
| T04 同文件（增量） | `-词` 排除（body 子串大小写不敏感/围栏内同排除）；`-tag:值` 精确大小写敏感；同型合取否定 `-a -b`（逐条件破坏）；跨族 AND（`tag:x -y`）；空值 `-`/`-tag:` → emptyExclude；`--词` 仅剥首个；词中 `-` 普通词；引号内 `-` 字面；纯排除路径（buildOperatorHits）；普通查询零回归 |
| T05 同文件（增量） | 三 scope（any/todo/done × 命中/未命中）；checked 两态 x/X（GFM 口径联动）；围栏内任务行排除联动（extractTodos 资产口径）；term 子串大小写不敏感；同族 OR（`task:a task-todo:b`）；跨族 AND；空值 emptyTask；三前缀互斥（`task-todo:` 不误判 `task:`；TASK:/Task-Done: 大小写不敏感）；普通查询零回归 |
| T04/T05 `components/SearchBar` hasOps 断言（源码级结构断言先例手法） | hasOps 表达式两次增量形态钉死；emptyResult 四标志族断言 |
| T06 `mcp/__tests__/mcp-tools.test.ts`（增量 + 工具数受控更新 13→14） | search_knowledge 操作符编排：empty 四态空集（total 0 hits [] 零索引请求）/token 路径过滤（与桌面 filterHitsBySyntax 同源等价断言）/纯操作符路径 limit 截断/普通查询恒等零回归/enrichment 联动（relativePath 补全）；get_forwardlinks：聚合去重/refCount 首现序/自引用含入/NotFound 中文信封/回收站不可为目标/**与 buildLinkGraph(notes).outBySource 同源聚合等价断言**（get_backlinks L238 同款防直算空真）；既有 13 工具零回归；Token 扫描 14 |
| T07 `lib/__tests__/title-collision.test.ts`（新增） | findTitleCollisions：集外同名/集内互同名/零冲突/excludeIds 排除/大小写敏感精确/空集/空候选；restoreDisclosedMessage：null →「已还原」逐字/title → 定稿模板逐字 |
| T07 store 直测（编排面——shortcuts.test 传递 import 先例） | 单条编排：零冲突现状文案逐字/有冲突定稿/预检异常降级不阻断；批量编排：handleBulkProgress restore completed 聚合 m 计数（成功集 = ids − issues id 口径）/同 id 跳过不计/零追加/取消态不聚合/非 restore 终态重置 |
| T07 受保护基线 | note-service.test 30 例 + bulk-service.test 31 例零弱化全绿（零变更断言——两文件零 diff 走查） |
| T08 `lib/__tests__/delete-confirm.test.ts`（增量——既有 18 例零弱化） | countBulkTitleRefs：并集去重/选中集自身排除（批内互引不计）/零引用 0/围栏排除联动 scanWikiTitleRefs/异常降级 0/同名歧义标题计入；buildBulkTrashConfirmText：N=0 现状逐字（L1261 基线）/N>0 两行模板；事后行文案常量 |
| T08 store 直测 | bulkTrashSelected 编排：>20 确认文案（N=0 逐字/N>0 模板——mock confirm 捕获）/取消行为零变更/≤20 直通；bulkTrashRefCount/bulkTrashPreDisclosed 生命周期；handleBulkProgress trash 终态追加行触发口径（每路径恰一次——>20 不追加/≤20 追加/取消追加） |
| T09 `main/__tests__/pdf-export.test.ts`（增量——既有 7 例零弱化） | exportPdfToDir mock deps 编排：命名序号（sanitizeFileStem + scanDir 同名集合 + uniqueFileName）/清理必达三路径/失败中文「PDF 导出失败：{原因}」/busy 互斥/无 showSaveDialog 调用断言（目录分支零对话框）/printToPDF 参数口径；exportPdfFromHtml 现状分支零回归（dir 缺省） |
| T09 `shared/__tests__/ipc-contract.test.ts`（增量） | note:exportPdf 载荷 dir 字段两态断言（受控登记——频道数零增量）；core/main 分层断言延续 |
| T09 `lib/__tests__/bulk-pdf-plan.test.ts`（新增——编排纯函数） | 进度文案「正在导出 PDF {i}/{N}…」组合/终态文案「PDF 导出完成：成功 {n} 个 · 失败 {m} 个」组合/取消终态「已取消：已完成部分保留（已导出 {n} 个文件）」组合/失败原因列表构造（drop-media 文案组合先例同构） |
| T09 动作表断言 | 命令面板动作 33 维持（零动作增量口径记录——T09 断言登记） |
| T10 `siyuan-sync-engine.test.ts`（受控面） | 既有断言零弱化对照（48 例登记口径——描述文本与断言逐字对照）；注入缝行为单测（如引入——确定性可复现）；全量 10 连跑零触发记录（提交说明附） |
| 既有回归（全批次） | search/note/bulk/prefs/storage/export-html/pdf/mcp/wiki-links/todo-extract 全部测试不改且通过（受控例外仅 mcp 工具数 + ipc-contract 载荷两处逐一举证）；渲染层无测试基建现状不破坏（新测试全部 node 可跑） |

#### 1.14 OQ 处置落位对照表（§6 九条 → 设计落点）

| OQ | 代理裁定建议（主理人裁定状态） | 设计落点 |
|----|------|------|
| OQ1 C63 收口口径与批准性质 | 收口 + 未闭合容错零回归 + 无转义 + 帮助面板追加——**已获批准** | D1/§1.6/T03（scanTokens + 容错现状锚 + L45 行更新；回退 = 词法单点 revert） |
| OQ2 操作符子集与组合口径 | 排除子集/合取否定/任务同族 OR/空值诚实/--词剥首个——按建议推进 | D2/§1.6/T04/T05（AST 与 matchesSyntax 全形态单测钉死；分组排除/-type: 记录不实现） |
| OQ3 MCP 参数形态与出链聚合 | query 串原生/三路径同源/limit 截断/聚合镜像/自引用——按建议推进 | §1.7/T06（schema 零变更；口径差异在案 UNCLEAR-11） |
| OQ4 同名披露交互形态 | **默认变体 B 零步增；变体 A 需批准（仅备选）** | D3/§1.8/T07（变体 B 施工；A 切换口径已备 UNCLEAR-3） |
| OQ5 批量披露表面组合 | 双表面每路径恰一次/并集 N/N=0 逐字/降级/落点与取消 S2 定夺 | D6/§1.8/T08（落点 = BulkResultSummary 特有行；取消路径追加定稿 UNCLEAR-6） |
| OQ6 批量 PDF 编排与目录记忆 | 渲染层串行/ExportDialog 族/进度取消/终态卡/单任务锁/护栏不设——按建议推进 | D4/§1.9/T09（目录选择 S2 定夺原生对话框 UNCLEAR-7；护栏不设 UNCLEAR-8；终态卡落位 UNCLEAR-9） |
| OQ7 锁定徽标三分支与回收站 | 三分支逐支接入/回收站同位/文案 token 复用/locks 订阅——按建议推进 | §1.4/T01（三分支语义实读钉死 §1.1-⑧；待办行 UNCLEAR-12） |
| OQ8 媒体细分字段与行口径 | mediaDetail 只增/行文案/零新 IPC/全零恒渲染/恒等断言——按建议推进 | §1.5/T02（fixed/flat 分口径 UNCLEAR-5） |
| OQ9 治理边界与验收 | 测试层优先/受控例外三重登记/10 连跑/兜底报告——按建议推进 | D5/§1.10/T10（sleep 面已排除实锤 §1.1-⑫；断言计数口径 UNCLEAR-10） |

---

### 2. 文件清单

标注：`[新增]` / `[修改]`；方括号内为归属迭代。路径相对项目根。**全批不改**：`package.json`、`CHANGELOG.md`（批次末 release_plan 阶段统一）、`README.md`、`electron.vite.config.ts`、`tsconfig*.json`、`src/main/index.ts`、`src/main/config-store.ts`（config 零变更）、`src/core/note-service.ts`（**C67 零变更红线**）、`src/core/bulk/bulk-service.ts`（**C67 零变更红线**）、`src/core/bulk/bulk-manager.ts`（**C69 不扩 BulkOperation——零触碰**）、`src/core/bulk/export-naming.ts`（复用零改动）、`src/core/history-service.ts`（受保护）、`src/core/vault.ts`、`src/core/vault-watcher.ts`、`src/core/safe-fs.ts`、`src/core/frontmatter.ts`、`src/core/prefs-service.ts`（**prefs 零新增字段——零触碰**）、`src/core/search/`（search-service/index/tokenizer **零触碰**）、`src/core/siyuan/`（**C72 默认零 diff**——受控例外除外登记）、`src/renderer/lib/note-lock.ts`（C70 复用零改动）、`src/renderer/lib/bulk-undo.ts`（口径参照零改动）、`src/shared/todo-extract.ts`（C65 复用零改动）、`src/shared/wiki-links.ts`（C66 消费零改动）、`src/shared/wiki-refs.ts`（C68 复用零改动）、`src/shared/constants.ts`（IMAGES_SUBDIR 等已存在——零触碰）、`src/renderer/components/SearchBar.tsx` 占位/下拉域（零触碰——仅 hasOps 两处表达式增量归 T04/T05）、`src/renderer/components/ShortcutHelpDialog.tsx` 结构（仅文案行——T03/T04/T05）、`src/renderer/lib/shortcut-table.ts`（**零改动**——C69 零层序插入）、`src/renderer/lib/commands.ts`（**零新增动作**——33 维持）、`src/preload/index.ts`（**零改动**——note:exportPdf 白名单已在位，载荷字段透传）、`src/mcp/server.ts`/`src/mcp/bin.ts`/`src/mcp/tools-write.ts`（ToolContext/装配零扩展）。

```
knowledge-base/
└── src/
    ├── shared/
    │   ├── search-syntax.ts             [修改][T03] scanTokens 词法收口（引号感知）
    │   │                                          [修改][T04] +excludes/excludedTags/emptyExclude + matchesSyntax 排除检查 + import todo-extract
    │   │                                          [修改][T05] +tasks/emptyTask + matchesSyntax 任务条件
    │   ├── types.ts                     [修改][T02] StorageReport.mediaDetail?（只增可选字段）
    │   │                                          [修改][T09] NoteExportPdfPayload.dir?（只增——ipc.ts 载荷定义处）
    │   ├── ipc.ts                       [修改][T09] NoteExportPdfPayload.dir? 字段与注释（零新频道）
    │   └── __tests__/
    │       ├── search-syntax.test.ts    [修改][T03][T04][T05] 词法/排除/任务三批用例增量（既有 28 例零弱化）
    │       ├── ipc-contract.test.ts     [修改][T09] note:exportPdf 载荷两态断言（受控登记）
    │       └── storage-report 相关契约（如现势独立文件——S4 grep 核实，无则随 storage-service.test）
    ├── core/
    │   ├── storage-service.ts           [修改][T02] inspect += mediaDetail（fixed 子目录三值只读统计，缺失 = 0）
    │   └── __tests__/
    │       └── storage-service.test.ts  [修改][T02] mediaDetail 用例增量（恒等/缺失/flat）
    ├── main/
    │   ├── ipc-handlers.ts              [修改][T09] note:exportPdf handle 分流（dir → exportPdfToDir）
    │   └── pdf-export.ts                [修改][T09] +exportPdfToDir 目录写入分支（无对话框；注入缝/busy/清理必达/ExportNaming 复用）
    │       （测试：main/__tests__/pdf-export.test.ts [修改][T09] exportPdfToDir 编排用例 + 既有 7 例零弱化）
    ├── mcp/
    │   ├── tools-read.ts                [修改][T06] search_knowledge 操作符编排 + «新» get_forwardlinks（description 定稿）
    │   └── __tests__/
    │       └── mcp-tools.test.ts        [修改][T06] 工具数 13→14 受控更新 + 两工具用例 + Token 扫描 14
    └── renderer/
        ├── api/
        │   └── kb.ts                    [修改][T09] （零新方法——exportPdf 载荷透传 dir 已覆盖；如包装签名注释更新则登记）
        ├── state/
        │   └── store.ts                 [修改][T07] restoreFromTrash 预检披露 + handleBulkProgress restore 聚合 +
        │                                      bulkRestoreCollisions 会话字段 + startBulkRun 重置纪律
        │                                      [修改][T08] bulkTrashSelected 计数/确认文案 + bulkTrashRefCount/
        │                                      bulkTrashPreDisclosed 会话字段 + handleBulkProgress trash 终态追加
        │                                      [修改][T09] bulkExportPdfSelected 串行编排 + 取消检查点 + 终态 +
        │                                      pdfLastDir/pdfBatchRunning/pdfCancelRequested/pdfBatchResult 会话字段 +
        │                                      startBulkRun 互斥守卫一行 + assembleExportHtml 零改动复用
        ├── lib/
        │   ├── title-collision.ts       [新增][T07] findTitleCollisions + restoreDisclosedMessage
        │   ├── delete-confirm.ts        [修改][T08] +countBulkTitleRefs +buildBulkTrashConfirmText + 事后行文案
        │   ├── storage-detail.ts        [新增][T02] formatMediaDetailLine
        │   ├── bulk-pdf-plan.ts         [新增][T09] 进度/终态/取消文案组合纯函数
        │   └── __tests__/
        │       ├── title-collision.test.ts [新增][T07]
        │       ├── delete-confirm.test.ts  [修改][T08] 批量计数/文案用例增量
        │       ├── storage-detail.test.ts  [新增][T02]
        │       ├── bulk-pdf-plan.test.ts   [新增][T09]
        │       └── （store 编排直测随 shortcuts.test 传递 import 先例——[修改][T07][T08][T09]）
        └── components/
            ├── ItemList.tsx             [修改][T01] 三分支锁定徽标同位接入（L319/L364/L427）
            ├── SettingsDialog.tsx       [修改][T02] 「媒体细分」行（汇总组后独立行）
            ├── ShortcutHelpDialog.tsx   [修改][T03] L45 行更新（追加「（短语可含空格。）」）
            │                                          [修改][T04] 排除语法新增行
            │                                          [修改][T05] 任务操作符新增行
            ├── SearchBar.tsx            [修改][T04] hasOps 第一次增量 + emptyResult 族扩展
            │                                          [修改][T05] hasOps 第二次增量
            ├── BulkActionBar.tsx        [修改][T09] 「导出 PDF」按钮 + 进度区（pdfBatchRunning 分支）+
            │                                          终态卡（bulk-result 族 pdfBatchResult 渲染）+
            │                                          restore/trash 特有追加行渲染（T07/T08 消费 bulkResult 会话字段）
            └── （ItemList 结构断言测试——源码级手法落 lib/__tests__ 或独立结构测试文件——S4 依 tag-manage-dialog.test 落位先例）
```

合计（去重）：**新增 4 个纯函数模块 + 4 个对应测试**（renderer/lib：title-collision/storage-detail/bulk-pdf-plan 三个 + delete-confirm 只增——测试 4 个含 delete-confirm 增量）；**修改约 20 个文件**（跨迭代文件按各迭代分别计入 §7 任务行）。零新增依赖；**新增 IPC 频道 0 枚**（C66 = MCP 独立进程零 Electron IPC；C69 = note:exportPdf 载荷只增 dir 字段一频道两态——recordQuery 先例同款）；新增快捷键 0 条；新增 Esc 层 0 个（overlayOpen 名单 17 项不变——C69 盘点结论 D4⑥）；命令面板动作 33 维持（零动作增量）；**新增 token 0 枚**（COLOR_TOKENS 名单零增量）。

---

### 3. 数据结构与接口

> 类图（`«模块»` = 纯函数模块，`«组件»` = React 组件，`«类型»` = 跨层契约类型）。

```mermaid
classDiagram
    direction LR

    %% ========== shared 演进模块 ==========
    class SearchSyntaxModule4 {
        <<模块 shared/search-syntax.ts 改 T03/T04/T05>>
        -scanTokens(raw) Token[]（T03 私有——引号感知）
        +parseSearchSyntax(raw) SearchSyntaxAst
        +matchesSyntax(note, ast) boolean
        +filterHitsBySyntax(hits, notes, ast) SearchHit[]
        +buildOperatorHits(notes, ast) SearchHit[]
    }
    class SearchSyntaxAst4 {
        <<类型 T03 基 + T04/T05 只增>>
        +string[] textTokens
        +string[] tags
        +NoteType[] types
        +string[] phrases
        +string[] excludes（T04）
        +string[] excludedTags（T04）
        +boolean emptyExclude（T04）
        +TaskTerm[] tasks（T05）
        +boolean emptyTask（T05）
        +boolean emptyTag / emptyType
    }
    class TaskTerm {
        <<类型 T05>>
        +'any'|'todo'|'done' scope
        +string term
    }
    class TodoExtractModule {
        <<模块 shared/todo-extract.ts 零改动 C65 复用>>
        +extractTodos(noteId, body) TodoItem[]
    }

    %% ========== renderer lib ==========
    class TitleCollisionModule {
        <<模块 lib/title-collision.ts 新 T07>>
        +findTitleCollisions(activeNotes, candidateTitles, excludeIds) string[]
        +restoreDisclosedMessage(title) string
    }
    class DeleteConfirmModule4 {
        <<模块 lib/delete-confirm.ts 改 T08>>
        +countBulkTitleRefs(notes, selectedIds) number
        +buildBulkTrashConfirmText(n, refCount) string
    }
    class StorageDetailModule {
        <<模块 lib/storage-detail.ts 新 T02>>
        +formatMediaDetailLine(images, videos, audio) string
    }
    class BulkPdfPlanModule {
        <<模块 lib/bulk-pdf-plan.ts 新 T09>>
        +buildProgressText(i, total) string
        +buildDoneText(okCount, failCount) string
        +buildCancelledText(doneCount) string
        +buildFailReasonLines(failReasons) string[]
    }

    %% ========== core / main ==========
    class StorageService4 {
        <<服务 core 改 T02>>
        +inspect() Promise~StorageReport~（+mediaDetail）
    }
    class PdfExportModule4 {
        <<模块 main/pdf-export.ts 改 T09>>
        +exportPdfFromHtml(opts, deps?) Promise~{fileName}|null~（零回归）
        +exportPdfToDir(opts, deps?) Promise~{fileName}~（新——无对话框）
        -boolean busy
    }
    class McpTools4 {
        <<mcp T06>>
        +search_knowledge handler（操作符编排）
        +get_forwardlinks handler（outBySource 聚合）
    }

    %% ========== 契约类型 ==========
    class StorageReport4 {
        <<类型 T02 只增>>
        +dirSizes / totalBytes / noteCount / trashCount / orphans / history?
        +mediaDetail?: {images, videos, audio}
    }
    class NoteExportPdfPayload4 {
        <<类型 T09 只增>>
        +string title / noteId / html
        +string lastDir?
        +string dir?（两态：dir 有值 = 目录写入分支）
    }

    %% ========== store 增量 ==========
    class AppStateSlice4 {
        <<store.ts 增量会话字段（全部不落盘）>>
        +number bulkRestoreCollisions（T07）
        +number bulkTrashRefCount（T08）
        +boolean bulkTrashPreDisclosed（T08）
        +string pdfLastDir（T09）
        +boolean pdfBatchRunning / pdfCancelRequested（T09）
        +PdfBatchResult pdfBatchResult?（T09）
    }

    SearchSyntaxModule4 ..> SearchSyntaxAst4 : 产出
    SearchSyntaxModule4 o-- TodoExtractModule : C65 任务条件
    DeleteConfirmModule4 ..> WikiRefsModule4 : countBulkTitleRefs 复用 scanWikiTitleRefs
    McpTools4 o-- SearchSyntaxModule4 : 三路径同源
    McpTools4 ..> WikiLinksModule4 : get_forwardlinks outBySource
    StorageService4 ..> StorageReport4 : 产出 mediaDetail
    PdfExportModule4 ..> NoteExportPdfPayload4 : 消费 dir 分流
    AppStateSlice4 ..> TitleCollisionModule : restore 聚合消费
    AppStateSlice4 ..> BulkPdfPlanModule : 终态文案消费
    BulkActionBar4 ..> AppStateSlice4 : 进度/终态/追加行渲染
```

关键接口补充说明：

- `scanTokens(raw): Token[]`（T03 私有）——单遍扫描：`"` 入引号态寻闭合（成对 → `{text, quoted:true}` 字面短语）；未闭合 → 引号字符按普通字符继续；引号作 token 边界（邻接不产生空 token）。parseSearchSyntax 对外签名与恒等口径零变更。
- `parseSearchSyntax` AST 只增演进——T03 零字段新增（词法内改）；T04 +3 字段；T05 +2 字段；既有字段语义与恒等断言零变更；empty 标志族四枚（emptyTag/emptyType/emptyExclude/emptyTask）任一 true → matchesSyntax 首检 false + SearchBar 空短路。
- `matchesSyntax(note, ast)`——单一来源纪律延续：正向链零变更 → 排除检查（excludes body 不敏感子串**合取否定**；excludedTags 精确）→ 任务条件（extractTodos 单调用 + tasks.some scope/term）。**排除 = 减法（AND 否定）、任务 = 同族 OR**——口径单测分列钉死。
- `findTitleCollisions(activeNotes, candidateTitles, excludeIds)`——还原后同名多重度 ≥2 统一口径（集外/集内一致）；标题精确大小写敏感（trim 口径登记）；返回冲突标题清单（保序）。
- `restoreDisclosedMessage(title)`——null → 「已还原」逐字；非 null → 「已还原。库中已存在同名笔记「{title}」，[[{title}]] 相关链接将无法自动解析。」（族文案单一来源）。
- `countBulkTitleRefs(notes, selectedIds)`——scanWikiTitleRefs 逐选中标题扫描 → 引用者 id 并集 − 选中集自身 → size；异常由调用侧 try/catch 降级 0（纯函数内不吞错——降级归编排层，两口径登记单测分列）。
- `buildBulkTrashConfirmText(n, refCount)`——refCount<=0 现状逐字（bulkTrashSelected L1261 基线）；>0 追加「\n另有 {N} 篇笔记引用了本批笔记，删除后这些链接将成为未解析链接。」。**与单篇 buildDeleteConfirmText 并存不同源**（基线文案不同——§1.1-⑭）。
- `exportPdfToDir(opts, deps?)`——**无 showSaveDialog 分支**；命名 = ExportNaming + deps.scanDir(dir) 同名集合（小写不敏感）+ uniqueFileName；busy 锁/清理必达三路径同款红线；失败 CoreError 中文。返回恒 `{ fileName }`（取消语义不存在——目录已选定，取消在渲染层篇间检查点表达）。
- `PdfBatchResult`（store 会话类型）= `{ okCount: number; failCount: number; failReasons: Array<{ title: string; reason: string }>; dir: string }`（终态卡渲染数据——失败原因逐条含笔记标题定位）。
- `bulkExportPdfSelected()` 编排语义——守卫族（bulkProgress/pdfBatchRunning/exportPdfRunning/selectedCount）→ chooseDir（取消 no-op）→ 串行循环（assembleExportHtml → kb.exportPdf({...,dir}) → 进度 → 篇间取消检查）→ 终态（pdfBatchResult 置位；取消/完成文案经 bulk-pdf-plan 纯函数）。
- store 新增会话字段全部沿用既有惯例：不落盘 + 初值 + 重置纪律注释登记（exportLastDir/backupLastDir/exportPdfRunning 先例族）；**零 prefs 零 config**。

---

### 4. 程序调用流程

> 关键特性时序（任务指令下限三条：①C63–C65 解析链 ②C69 批量编排 ③C67 复检链；增补一条 ④C66 MCP 双端同源编排——T01/T02/T08/T10 为局部增量/纯函数消费/既有链路直达，以 §7 完成判定与隔离手工覆盖）。

**时序一：C63–C65 解析链（doSearch → scanTokens 词法收口 → AST 三批扩展 → matchesSyntax 全维判定）**

```mermaid
sequenceDiagram
    participant U as 用户
    participant SB as SearchBar(doSearch L66-113)
    participant SS as shared/search-syntax
    participant IDX as kb.search → search-service(limit 50)
    participant MEM as store.notes/trashNotes(内存全量)
    participant TE as shared/todo-extract(零改动)

    U->>SB: 输入 `tag:报销 "季度 总结" -归档 task-todo:跟进`（防抖触发）
    SB->>SS: parseSearchSyntax(trimmed)
    SS->>SS: scanTokens（T03 引号感知——单遍扫描）
    Note over SS: `"` 入引号态寻下一 `"`：成对 → 短语 token（可含空格、字面口径）；<br/>未闭合 → 引号按普通字符继续（现状容错零回归——D1）；<br/>引号作 token 边界（a"b c"d → a / 短语 b c / d）
    SS-->>SB: AST = { textTokens:[], tags:['报销'], phrases:['季度 总结'],<br/>excludes:['归档'], tasks:[{scope:'todo',term:'跟进'}], empty 四标志 false }
    Note over SB: hasOps（L77-78 两次增量后）= tags|types|phrases|<br/>excludes|excludedTags|tasks|四 empty 任一 > true；<br/>textTokens 空 → 纯操作符路径
    alt textTokens 非空（混合查询）
        SB->>IDX: kb.search(textTokens.join(' '))——索引路径零改动（limit 50 如实缩减同族）
        IDX-->>SB: SearchHit[]（snippet/score 既有）
        SB->>MEM: filterHitsBySyntax(hits, notes, ast)
        MEM->>MEM: matchesSyntax 单一来源：empty 首检 → tag 精确 OR → type 枚举 →<br/>短语 body 不敏感子串 → 排除检查（excludes body 子串/**合取否定**；excludedTags 精确）→<br/>任务条件（extractTodos(noteId, body) 单调用——scope/term 子串/同族 some OR；<br/>围栏排除 = 资产口径联动）
        MEM-->>SB: 过滤后 hits
    else 纯操作符（textTokens 空）
        SB->>MEM: buildOperatorHits(notes, ast)——全活跃笔记同谓词过滤 →<br/>{id, snippet:'', score:0}[] + updatedAt 倒序显式排序（零 IPC）
    else emptyTag/emptyType/emptyExclude/emptyTask 任一
        SB->>SB: hits = []（空候选集诚实——不发索引请求——L89-91 族扩展）
    end
    SB->>SB: store.set({ searchHits, searchQuery: textTokens非空?join:trimmed（L100 零变更）,<br/>退出重置全语义同款 })
    SB->>SB: recordQuery(trimmed) 原始串（L110 零改动——操作符串全语义入历史）
    Note over U,MEM: 索引层零触碰；C63 收口只改提取不改匹配（matchesSyntax L110-113 短语口径零变更）；<br/>分支来源断言 = 搜索模式状态 + 结果集特征 + snippet 恒空串（纯操作符路径——C53 L134 口径）
```

**时序二：C69 批量 PDF 编排（BulkActionBar 入口 → 原生目录对话框 → 渲染层串行 → note:exportPdf dir 分支 → 终态卡）**

```mermaid
sequenceDiagram
    participant U as 用户
    participant BA as BulkActionBar(「导出 PDF」按钮)
    participant S as store(bulkExportPdfSelected)
    participant DLG as kb.chooseDir(原生目录对话框)
    participant AH as assembleExportHtml(store L1573 零改动复用)
    participant KB as kb.exportPdf(note:exportPdf——dir 两态载荷)
    participant PE as main/pdf-export(exportPdfToDir 新分支)
    participant BW as 隐藏 BrowserWindow(show:false)
    participant FS as fs(临时文件/产物/dir)

    U->>BA: 勾选 N 篇 → 点「导出 PDF」（disabled: running||selectedCount===0）
    BA->>S: bulkExportPdfSelected()
    S->>S: 守卫：bulkProgress!==null || pdfBatchRunning || exportPdfRunning →<br/>状态栏拒绝；selectedCount===0 → 「请先勾选要操作的笔记」
    S->>DLG: chooseDir({ title:'选择 PDF 导出目录', defaultPath: pdfLastDir })
    alt 用户取消目录对话框
        DLG-->>S: null → no-op（零状态变更）
    else 选定目录
        DLG-->>S: dir（pdfLastDir 会话回写）
        S->>S: pdfBatchRunning=true; pdfCancelRequested=false; 进度基线置位
        loop 逐篇 i = 1..N（渲染层串行——OQ6① 定稿）
            alt pdfCancelRequested（篇间检查点）
                S->>S: 终态 = 取消：「已取消：已完成部分保留（已导出 {n} 个文件）」
            else 继续
                S->>S: 状态栏「正在导出 PDF {i}/{N}…」+ BulkActionBar 进度区
                S->>AH: assembleExportHtml(note)（媒体预解析/rewrite/静态标签——零行为变更）
                S->>KB: exportPdf({ title, noteId, html, dir })
                KB->>PE: payload.dir 有值 → exportPdfToDir（busy 锁——占用中文拒绝）
                PE->>FS: 临时文件 kb-export-<pid>-<ts>-<seq>.html 写入
                PE->>BW: new BrowserWindow({show:false, webPreferences:{}}) → loadFile(tmp)
                PE->>BW: printToPDF({printBackground:true, pageSize:'A4', displayHeaderFooter:false}) → Buffer
                PE->>PE: ExportNaming.sanitizeFileStem + scanDir(dir) 同名集合 + uniqueFileName(.pdf)
                PE->>FS: writeFile(join(dir, fileName), buffer)（失败 → CoreError 中文「PDF 导出失败：{原因}」）
                PE->>PE: finally：win.destroy() + rm(临时文件)（三路径清理必达——C60 红线同款）
                PE-->>KB: { fileName }
                alt 该篇失败
                    KB-->>S: 异常捕获 → failReasons.push({title, reason})（不中断——runSerial 口径同款）
                else 成功
                    KB-->>S: okCount += 1
                end
            end
        end
        S->>S: pdfBatchRunning=false; pdfBatchResult={okCount,failCount,failReasons,dir} 置位
        Note over S,BA: 终态卡 = BulkActionBar 非模态汇总条（bulk-result 族）：「PDF 导出完成：成功 {n} 个 · 失败 {m} 个」<br/>+ 失败原因逐条 +【打开目录】(bulk:reveal 复用 bulk:reveal 频道) +【完成】
        U->>BA: 【打开目录】→ kb.bulkReveal({dir})（既有频道零新增）
    end
    Note over S,FS: 零笔记写入（只读 body）零快照触发（零 body 变更）；思源零触碰；产物库外零新增目录；<br/>互斥：startBulkRun 增守卫（pdfBatchRunning 拒绝——D4③）；单篇 exportCurrentPdf 双向守卫互斥；<br/>**冒泡面盘点结论（D4⑥）：零新增 mask 浮层——原生对话框 + 非模态汇总条，overlayOpen 17 项不变，<br/>closeTopLayer 零改动，Esc 层序零插入**；隐藏窗口无泄漏 = 隔离手工验证项
```

**时序三：C67 还原同名复检链（单条预检披露 + 批量终态聚合——零 core 改动）**

```mermaid
sequenceDiagram
    participant U as 用户
    participant IL as ItemList(回收站行【还原】按钮 L370-376)
    participant S as store(restoreFromTrash L1038-1042)
    participant TC as lib/title-collision(findTitleCollisions)
    participant NS as core note-service.restore(L213-227 零变更)
    participant S2 as store(handleBulkProgress L1306-1329)

    U->>IL: 点【还原】（单条）
    IL->>S: restoreFromTrash(id)
    S->>TC: 预检——候选标题 = trashNotes 切片该 id 标题；<br/>activeNotes = store.notes；excludeIds = [id]
    alt 预检正常
        TC-->>S: 冲突标题清单（还原后同名多重度 ≥2 口径——集外/集内统一）
    else 预检异常
        TC-->>S: try/catch → 清单 = []（降级不阻断——C56 防御口径）
    end
    S->>NS: kb.restoreNote(id)（既有通道零改动——同 id 守卫 L220-221 ValidationError 维持；<br/>NotFoundError「回收站内不存在」维持；rename 移动语义维持）
    NS-->>S: Note（成功）/ 异常（run 落状态栏——「笔记已存在，无法还原」既有面零变更）
    S->>S: refreshNotes → 状态栏：零冲突 = restoreDisclosedMessage(null)「已还原」逐字；<br/>有冲突 = restoreDisclosedMessage(首冲突标题)「已还原。库中已存在同名笔记「X」，<br/>[[X]] 相关链接将无法自动解析。」（变体 B 零步增——OQ4 代理裁定）
    Note over U,S: ---- 批量还原（回收站视图【还原所选】）----
    U->>S: bulkRestoreSelected()（不二次确认——裁定 5；startBulkRun 登记 pendingBulkRequest{operation:'restore', ids}）
    Note over S: 主进程 bulk-service.restore 串行（零变更）：同 id 冲突 skip 报告（issues）；<br/>成功项 title 不入 BulkResult（§1.1-⑤ 实锤）——bulk:progress 终态推送
    S->>S2: handleBulkProgress(progress)（patch 前聚合——trashNotes 未刷新时序 §1.1-⑦）
    alt progress.state === 'completed' 且 operation === 'restore'
        S2->>S2: 成功集 = pendingBulkRequest.ids − result.issues id 集（buildUndoRecord 口径同款）
        S2->>TC: findTitleCollisions(store.notes, 成功集标题(trashNotes 映射), 成功集 ids)
        TC-->>S2: 冲突标题清单 → m = 成功集中标题 ∈ 冲突清单的篇数
        S2->>S2: m>0 → bulkRestoreCollisions = m（BulkResultSummary restore 特有行）；<br/>m=0 → 0（零追加现状零回归）
    else cancelled
        S2->>S2: 不聚合（成功集不可精确判定——D3③ 诚实口径；终态消息「已取消：已处理 x/N 条」既有面）
    end
    S2->>S2: patch（bulkResult/状态栏 progress.message）→ void run(refreshNotes)
    Note over U,S2: 分支来源断言四组：零冲突/有冲突文案逐字；同 id ValidationError 面/同名披露新面文案特征区分；<br/>批量零追加/有追加；成功/失败分支——禁止仅凭「有提示」跨分支通过（P3-2 纪律）；<br/>note-service/bulk-service 零 diff（30/31 例受保护基线）
```

**时序四（增补）：C66 MCP 双端同源编排（search_knowledge 操作符 + get_forwardlinks）**

```mermaid
sequenceDiagram
    participant AG as 外部 Agent(MCP 客户端)
    participant TR as tools-read(search_knowledge/get_forwardlinks)
    participant SS as shared/search-syntax(桌面同源——C57 迁移可达)
    participant IDX as ctx.search.search(索引)
    participant NA as ctx.notes.listAll(活跃区直读)
    participant WL as shared/wiki-links(零改动)

    AG->>TR: search_knowledge({query:"tag:报销 -归档 task-todo:跟进", limit})
    TR->>SS: parseSearchSyntax(query)——与桌面 SearchBar 同一纯函数（双端同源零漂移）
    alt empty 四标志任一
        TR-->>AG: { query, total: 0, hits: [] }（不发索引请求——桌面空短路同源）
    else textTokens 非空
        TR->>IDX: ctx.search.search(textTokens.join(' '), limit)
        IDX-->>TR: SearchHit[]
        TR->>NA: await ctx.notes.listAll()（get_backlinks L228 先例）
        TR->>TR: filterHitsBySyntax(hits, notes, ast)（桌面同源过滤）
    else 纯操作符
        TR->>NA: await ctx.notes.listAll()
        TR->>SS: buildOperatorHits(notes, ast).slice(0, limit)（MCP limit 语义忠实——桌面全量差异在案）
    end
    TR->>TR: enrichment（findPathById 并发容错——两路径统一；操作符路径 snippet 恒空串 relativePath 照补）
    TR-->>AG: { query, total, hits }（信封零变更）
    AG->>TR: get_forwardlinks({id})
    TR->>NA: listAll → id 不存在 → NotFoundError「笔记不存在: {id}」信封
    TR->>WL: buildLinkGraph(notes).outBySource.get(id) ?? []（wiki-links 零改动——未解析/歧义不建链 L272 口径）
    TR->>TR: 按 targetId 首现序聚合 {targetId, targetTitle, refCount}（get_backlinks counter 镜像；<br/>自引用忠实含入——UNCLEAR-2 口径；targetTitle 经 id→title 映射必命中）
    TR-->>AG: { id, total, links }（textResult 信封）
    Note over AG,TR: 工具 13→14 全只读零新增写路径；ToolContext/bin.ts 零扩展；<br/>Token 保密扫描遍历 14；目录清单前后对照断言（零写入验收）
```

---

### 5. Anything UNCLEAR（含所做假设与默认口径）

以下各条均已按「最贴近 PRD 裁定 + 最小实现」做出假设并落入上文设计；主理人若推翻任一条，改动面已在条目内注明（批次 1/2/3 §5 同款格式）。

1. **C63 引号邻接边界收口口径**：`"a"b"c"` 由现状单短语 `a"b"c` 变为 短语 `a` + 词 `b` + 短语 `c`（引号作 token 边界——PRD P0 授权 S2 微调权）。假设：可接受（Obsidian 引号即边界心智）。若要求保守（引号仅段首段尾成对才生效）：scanTokens 增「引号前邻字符」判定一处（边界形态单测联动）。
2. **C65 term 不跨 token**：`task:报销 流程` 解析为 term「报销」+ 普通词「流程」AND（term 含空格需引号包裹为短语场景——无操作符化 term 语法）。假设：可接受（Obsidian 嵌套括号 `task:(a OR b)` 记录观察不实现——PRD P1 范围外）。若要求跨段 term：词法需引号式 term 语法（`task:"报销 流程"`）——scanTokens 与判定链联动扩展（M 级，不推荐）。
3. **C67 变体 A 备选不施工**：OQ4 代理裁定默认变体 B（事后披露零步增）；变体 A（事前确认框）仅备选。假设：默认 B 可接受。若用户批准 A：restoreFromTrash 预检命中时先行 window.confirm（定稿文案 D3 已备）+ 取消即 return——改动面 = 一处分支 + 文案常量（零返工面）；批量路径不适用确认（裁定 5 不二次确认文化维持，聚合披露照旧）。
4. **C67 批量取消态不聚合**：cancelled 终态时成功集不可精确判定（未处理项不进 issues——集合差会误计）→ 不追加行（终态消息「已取消：已处理 x/N 条，已还原部分保留」为既有诚实面）。假设：可接受（取消态低频 + 主进程文案已披露处理量）。若要求取消态也披露：需主进程终态附成功 id 清单 = bulk-service/bulk-manager 改动（破零 core 红线——须主理人明示批准；不推荐）。
5. **C71 media 恒等断言的 flat 布局与散落文件口径**：fixed 布局 images+videos+audio = media 恒等（单测钉死）；flat 布局三值 0（无子目录——诚实）；若 media 根存在散落文件（理论面——fixed 布局下媒体仅落三子目录）则恒等降「≤」口径。假设：fixed 恒等成立。若 S4 rig 实测破坏恒等：断言改「≤」一处（统计逻辑零改动）。
6. **C68 取消路径事后追加行**：OQ5⑦ 倾向「已取消…\n另有…」同族追加——本设计定稿 = 取消终态结果面追加行照旧（成功移入部分已成删除事实，「已成为未解析链接」措辞成立）。假设：可接受。若要求取消态不追加：handleBulkProgress trash 终态增 state 判定一处（口径反转，零返工面）。
7. **C69 目录选择用原生对话框而非组件对话框**：PRD「ExportDialog 族形态——S2 定夺复用 vs 独立小对话框」授权 S2；本设计取 kb.chooseDir 原生目录对话框（零新浮层零冒泡面零 Esc 插入——D4⑥ 盘点最简路径）。假设：可接受（BulkActionBar 已明示选中数——无独立确认面板需求；PDF 无媒体开关需求）。若要求组件对话框形态：新浮层 + overlayOpen 名单 17→18 + closeTopLayer 插入 + mask/内嵌按钮 stopPropagation 登记 + 结构断言（M 级改动面——PRD 冒泡纪律全套）。
8. **C69 大批次不设护栏**：串行 + 进度 + 篇间取消已界定成本，N 上限护栏无需求驱动。假设：可接受（S2 登记口径——PRD P1 倾向不设）。若 S4 实机走查发现超长批次体验问题：渲染层加确认提示一处（阈值常量待定——届时定夺）。
9. **C69 终态卡落位 = 非模态 bulk-result 汇总条**：PRD「终态结果卡 = BackupDialog 族」按「形态族参照」理解（成功/失败计数 + 原因逐条 + 打开目录 + 完成四要素齐备）；落位取 BulkActionBar 非模态汇总条（exportDir 特有行先例同族——零浮层零层序）。假设：可接受（要素齐备 + 冒泡面零新增最优）。若要求 BackupDialog 式模态对话框：新浮层全套（同 UNCLEAR-7 改动面）。
10. **C72 断言基线计数口径**：PRD 登记 48 例 vs grep 实测 54 处 it(/test( 命中（§1.1-⑫）——以 vitest 运行计数为准（S3 开工首跑登记实际例数）。假设：差异为 grep 口径误差（嵌套 describe/注释命中）非实质分歧。若运行计数与 48 显著不符：登记实际数并以运行数为准（零返工面——验收口径「零回归」以逐字对照为准）。
11. **C66 纯操作符路径 limit 截断 vs 桌面全量**：MCP slice(0, limit)（参数语义忠实）与桌面 buildOperatorHits 全量存在口径差异（OQ3② 在案——参数语义使然非漂移）。假设：可接受。若要求双端一致：桌面纯操作符路径截断 limit（破 C53 全量口径——不推荐）或 MCP 不截断（破 limit 参数语义——不推荐）。
12. **C70 待办行锁定徽标接入**：L427 待办行 meta 区与类型徽标同位（来源笔记存在分支内）。假设：待办行属三分支清单（PRD §5-9）应接入（一致性优先）。若 S3 判定待办行不属锁定触达面：跳过该分支（接入点数 3→2——结构断言联动）。
13. **C63 空短语边界**：`""` → 空串短语 → body.includes('') 恒 true（等价无约束）。假设：如实口径不特殊处理（边界形态单测钉死不抛错即可）。若要求空短语视同无效（emptyTag 族诚实口径）：parseSearchSyntax 增空串过滤一处（行为变更——引号空段语义需再定义）。
14. **字符图标与视觉裁量**（C69 终态卡/进度区复用 bulk-result/btn 族的排版微调、C70 徽标与类型徽标并存间距、C71 行内分隔「·」形态）：零资源原则与既有 token 内微调（历批 UNCLEAR 先例同款）；类名/文案为稳定标识。

---

## Part B：任务分解

### 6. 依赖包清单

```
（无新增——package.json dependencies / devDependencies 零变化）

复用既有能力：
- React 18 + useSyncExternalStore：store 与组件（既有）
- Electron 33 内置能力（非 npm 依赖）：webContents.printToPDF / BrowserWindow 隐藏窗口 / dialog /
  shell（C69 批量 PDF——批次 3 C60 已交付同款；dialog:chooseDir 原生目录对话框既有通道）
- 既有 IPC 通道：note:exportPdf（C69 载荷只增 dir 两态——recordQuery 两态先例）/ bulk:reveal（终态卡
  打开目录复用）/ dialog:chooseDir（目录选择）/ storageInspect（C71 同频道）/ bulk:start/bulk:progress
  （C67/C68 终态面既有）/ note 域还原频道（C67 单条既有通道零改动）
- shared 纯函数资产：search-syntax（C63 词法基 + C64/C65 扩展基——双端同源）/ todo-extract
  （C65 extractTodos 零改动）/ wiki-links（C66 outBySource 零改动）/ wiki-refs（C68 scanWikiTitleRefs
  零改动）/ constants（SEARCH_DEFAULT_LIMIT/IMAGES_SUBDIR 族已存在）
- renderer lib 资产：delete-confirm（C68 同模块只增——countTitleRefs 口径参照）/ note-lock（C70
  isNoteLocked 零改动）/ bulk-undo（C67 成功集差口径参照——buildUndoRecord 注释先例）
- core/main 资产：ExportNaming sanitizeFileStem/uniqueFileName（C69 命名）/ pdf-export 注入缝六面
  （C69 exportPdfToDir 复用）/ storage-service dirBytes（C71 统计手法）
- Node fs / path：C71 只读统计；os.tmpdir（C69 临时文件）
- vitest：全量测试（基线 1408 例 / 67 文件）；TypeScript tsc --noEmit 门槛

手写/零依赖替代方案（零依赖原则）：
- 引号感知词法：手写单遍字符扫描（scanTokens），不引解析器生成器/搜索语法库
- 排除/任务操作符：JS 内置字符串 includes/slice/toLowerCase + 数组 some（纯函数面）
- 同名冲突判定/批量引用计数：Map/Set 集合运算（bulk-undo 差集口径同款）
- 批量 PDF 编排：渲染层 async 串行循环（Electron printToPDF），不引队列库/worker 池
- 锁定徽标/进度区/终态卡：既有 token 体系 + CSS + React 条件渲染，不引 UI 库
```

### 7. 任务列表（按依赖排序，共 10 个 = 10 个迭代 = 10 次提交 · 用户裁定突破 5 任务上限）

| Task ID | 名称 | 迭代（特性） | 文件数 | Dependencies | Priority | 预估规模 |
|---------|------|:--:|:--:|--------------|----------|------|
| T01 | C70 列表行锁定标记：三分支徽标同位 + locks 订阅复用 | 1 | 2 | 无 | P2 | S（~120 行增量） |
| T02 | C71 存储体检媒体细分：mediaDetail 字段 + inspect 统计 + 面板行 | 2 | 5 | 无 | P2 | S（~180 行增量） |
| T03 | C63 多词短语收口：scanTokens 引号感知词法 + 帮助面板行更新 | 3 | 3 | 无 | P1 | S-M（~220 行增量） |
| T04 | C64 排除语法：AST 三字段 + matchesSyntax 排除 + hasOps 第一次 | 4 | 4 | T03（词法地基） | P1 | S（~260 行增量） |
| T05 | C65 任务操作符：AST 两字段 + matchesSyntax 任务条件 + hasOps 第二次 | 5 | 4 | T03/T04（词法与 AST 形态） | P1 | S-M（~280 行增量） |
| T06 | C66 MCP 第三批：search_knowledge 操作符编排 + get_forwardlinks | 6 | 3 | T03–T05（解析终态 shared 天然可达） | P1 | M（~320 行增量） |
| T07 | C67 还原同名复检：findTitleCollisions + 单条披露 + 批量聚合 | 7 | 5 | 无（安心域相邻） | P1 | S-M（~280 行增量） |
| T08 | C68 批量删除披露：countBulkTitleRefs + 双表面每路径恰一次 | 8 | 4 | 无（与 T07 store 批量面错峰） | P2 | S（~240 行增量） |
| T09 | C69 批量 PDF 导出：渲染层串行编排 + exportPdfToDir + 进度/取消/终态卡 | 9 | 9 | 无（批量写库与最大视图改动后置） | P2 | M（~480 行增量） |
| T10 | C72 siyuan 抖动治理：根因报告 + 测试层确定化 + 10 连跑验收 | 10 | 2-3 | 无（**置末预留兜底验证时间**） | P1 | S-M（测试层为主） |

**任务依赖图**：

```mermaid
graph LR
    BASE["v0.14.0 基线（1408 例测试 · token 分区 · Esc 层序 17 项 · C55/C56/C58/C60/C53/C42 资产在位）"]
    BASE -.C55 note-lock/locks 切片/--badge-lock.-> T01["T01 C70 锁定徽标（迭代1）"]
    BASE -.C58 inspect/体检行族.-> T02["T02 C71 媒体细分（迭代2）"]
    BASE -.C53 search-syntax 词法.-> T03["T03 C63 短语收口（迭代3）"]
    T03 ==词法地基（引号感知）==> T04["T04 C64 排除语法（迭代4）"]
    T04 ==AST/hasOps 形态延续==> T05["T05 C65 任务操作符（迭代5）"]
    T05 ==解析终态 shared 同源==> T06["T06 C66 MCP 第三批（迭代6）"]
    BASE -.restore 流/pendingBulkRequest 口径.-> T07["T07 C67 还原复检（迭代7）"]
    T07 -.安心域验证节奏共享（store 批量面错峰）.-> T08["T08 C68 批量披露（迭代8）"]
    BASE -.C60 管线/C25 批量纪律/BulkActionBar.-> T09["T09 C69 批量 PDF（迭代9）"]
    BASE -.历批抖动登记/受保护基线.-> T10["T10 C72 抖动治理（迭代10·置末兜底）"]
    T02 -.T01/T02 开篇双小步.-> T01
    T09 -.批量写库与最大视图改动后置.-> T10
```

依赖说明：**硬依赖零条**——十任务对基线均为惯例复用（虚线：store/lib/组件模式、token 分区、Esc 层序机制、C55/C56/C58/C60/C42 资产、pdf-export 注入缝）。软依赖四条为施工顺序考量非代码等待：**T03 → T04 → T05**（词法地基与 AST 形态延续——一地基两扩展，PRD §3.3 明示「共享地基先行」）；**T05 → T06**（解析终态 shared 天然可达——MCP 消费桌面同源纯函数，地基就绪后消费）。共享追加面（ShortcutHelpDialog 文案行三次、SearchBar hasOps 两次、search-syntax.test 三批增量、store.ts 各迭代独立字段区、delete-confirm.test 增量）均为纯追加式共存，提交顺序串行（迭代顺序）即无冲突。每任务文件数均 ≥2（最小 T01 = 2 / T10 = 2-3——T01 为单组件单断言面低风险速赢，规模下限如实登记不拆凑）。无「项目基础设施」任务——零新增依赖、零配置演进（批次 1–3 先例同款）。用户裁定 10 任务突破技能默认 5 任务上限，以裁定为准。

---

**T01 · C70 列表行锁定标记（迭代 1 · 基础/低风险项）**

- 新增：无；修改：`src/renderer/components/ItemList.tsx`（三分支 L319/L364/L427 同位接入）、ItemList 结构断言测试文件（源码级手法落位——tag-manage-dialog.test 先例）。
- 目标：锁定笔记列表行类型徽标同位显「已锁定」徽标（--badge-lock 复用）；回收站行同位显示（OQ7②）；待办行 meta 区同位（UNCLEAR-12 登记）；搜索分支不接入（无同位面——§1.1-⑧ 实读）；锁定/解锁实时刷新；C55 阅读区徽标/守卫零回归。
- 关键接口/状态：isNoteLocked(locks, id) 复用（note-lock.ts 零改动）；store locks 切片订阅（useApp 既有选择器）；`badge badge-lock` 类 + 「已锁定」文案（C55 同源逐字）；零新存储零新 IPC（locks 只读）。
- 验收标准（可测口径）：三分支接入结构断言（readFile + 正则钉死 badge-lock 接入点数 = 3 + 类名与文案双特征）；isNoteLocked 映射复用断言；tokens.test 通过（零新 token）；typecheck + 全量测试绿。隔离手工：锁定笔记行显「已锁定」且与类型徽标并存渲染正确；解锁即消失；阅读区锁定/解锁操作行切换实时刷新；回收站行同位显示；未锁定笔记零变化；待办行来源笔记锁定态徽标；零笔记写入零新 IPC。
- 测试策略：结构断言与纯函数复用断言可单测；组件交互为隔离手工验证项（无 jsdom 基建豁免口径）。
- **分支来源口径**：锁定徽标（badge-lock/「已锁定」）与类型徽标（badge-{type}/TYPE_LABEL）同族形态多分支——以类名 + 文案双特征断言归属；三分支（普通/回收站/待办）逐支断言（batch2 P3-2 教训直接对应面）。
- 预估规模：S（~120 行增量）。

**T02 · C71 存储体检媒体目录细分（迭代 2 · 基础/低风险项）**

- 新增：`src/renderer/lib/storage-detail.ts`、`src/renderer/lib/__tests__/storage-detail.test.ts`；修改：`src/shared/types.ts`（StorageReport.mediaDetail? 只增）、`src/core/storage-service.ts`（inspect 三 fixed 子目录统计）、`src/core/__tests__/storage-service.test.ts`、`src/renderer/components/SettingsDialog.tsx`（媒体细分行）。
- 目标：体检面板汇总组后新增「媒体细分：图片 {x} · 视频 {y} · 音频 {z}」行（formatBytes 既有口径）；全零恒渲染 0 B 三值（OQ8④）；flat 布局三值 0 诚实；watcher 防抖联动沿用；零新 IPC（storageInspect 同频道）零写。
- 关键接口/状态：mediaDetail?: {images,videos,audio}（history? 先例形态——运行时契约非持久化）；inspect 内 fixed 子目录常量路径直构（**不经 vault 方法**——flat 约束 §1.1-⑨）；dirBytes 缺失 = 0；formatMediaDetailLine 纯函数。
- 验收标准（可测口径）：inspect 细分单测（三目录各自字节/缺失 = 0/fixed 恒等和 = media/flat 三值 0/零写入断言）；行渲染映射单测（全零 0 B/大数格式化——formatBytes 同源）；类型契约断言（只增）；typecheck + 全量测试绿。隔离手工：rig 种子媒体（多类型小样本）→ 行值与磁盘实际一致；媒体目录变更防抖刷新；新库全零渲染 0 B；既有体检行（笔记/媒体/回收站/总计/版本历史快照/最近备份/孤儿）零变化；零写零新 IPC。
- 测试策略：统计/映射纯函数全可单测；面板行为为隔离手工（rig 走查）。
- **分支来源口径**：新行与既有行以「媒体细分：」前缀特征区分断言（禁止仅凭「有一行」跨行通过）。
- 预估规模：S（~180 行增量）。

**T03 · C63 多词短语收口（迭代 3 · 词法地基项 · OQ1 已批准）**

- 新增：无；修改：`src/shared/search-syntax.ts`（scanTokens 词法收口 + parseSearchSyntax 主循环改造）、`src/shared/__tests__/search-syntax.test.ts`（词法用例增量——既有 28 例零弱化）、`src/renderer/components/ShortcutHelpDialog.tsx`（L45 行更新追加「（短语可含空格。）」）。
- 目标：`"…"` 段 = 一个短语可含空格（引号内字面口径零变更）；引号作 token 边界（UNCLEAR-1）；未闭合引号容错现状零回归（`报销 "季度 总结` 三 textToken 逐字）；普通查询字节级恒等；匹配口径零变更（收口只改提取）；hasOps/SearchBar 零改动（零组件面）；帮助面板行更新。
- 关键接口/状态：scanTokens(raw): Token[]{text, quoted} 私有；parseSearchSyntax 对外签名零变更；AST 零字段新增；空短语边界如实口径（UNCLEAR-13）。
- 验收标准（可测口径）：词法单测全形态（多词短语命中/未命中含空格、`"a b" tag:x` 组合、引号邻接 `a"b c"d`/`"a"b"c"`、未闭合容错逐字回归、普通查询恒等、引号内 tag: 字面不作操作符、空短语边界、引号邻接不产生空 token）；既有 28 例零弱化回归；typecheck + 全量测试绿。隔离手工：`"季度 总结"` 命中含该带空格短语笔记、不命中仅含两词分散笔记；帮助面板行更新逐字；无引号查询与 v0.14.0 行为一致；未闭合 `"季度 总结` 容错现状；历史回放含短语原串；SearchBar 零改动核验。
- 测试策略：词法/匹配纯函数全可单测（本任务可测面核心）；SearchBar 编排为 DOM 豁免（零改动特征 + rig 走查）。
- **分支来源口径**：短语命中分支与词命中分支以结果集特征区分（含空格短语笔记 vs 分散两词笔记双粒种子）；帮助面板行更新以行文本逐字区分（Changed 登记）。
- 预估规模：S-M（~220 行增量）。OQ1 关联：已获代理批准；若用户否决按迭代范围隔离回退（词法单点 revert + 测试 revert）。

**T04 · C64 排除语法（迭代 4）**

- 新增：无；修改：`src/shared/search-syntax.ts`（AST +3 字段 + `-` 前缀判定 + matchesSyntax 排除检查 + import todo-extract 归 T05）、`src/shared/__tests__/search-syntax.test.ts`、`src/renderer/components/SearchBar.tsx`（hasOps/emptyResult 第一次增量）、`src/renderer/components/ShortcutHelpDialog.tsx`（新增行）。
- 目标：`-词`（body 不敏感子串——围栏内同排除）/`-tag:值`（精确大小写敏感）排除；同型合取否定（`-a -b`）；跨族 AND；空值 emptyExclude 空候选集；`--词` 仅剥首个；词中 `-` 普通词；引号内 `-` 字面（T03 地基）；纯排除 → 全活跃减法 updatedAt 倒序；普通查询零回归。
- 关键接口/状态：excludes/excludedTags/emptyExclude；matchesSyntax 正向链后追加排除检查（AND 否定语义——与正向同型 OR 区分钉死）；hasOps L77-78 第一次增量；emptyResult L89 族扩展。
- 验收标准（可测口径）：排除单测全形态（`-词` body 子串大小写不敏感/围栏内联动、`-tag:值` 精确、同型合取逐条件破坏、跨族 AND、emptyExclude（`-`/`-tag:`）、`--词`、词中 `-`、引号内字面、纯排除路径、混合路径、普通查询零回归）；hasOps 结构断言；typecheck + 全量测试绿。隔离手工：`meeting -work` 排除含 work 结果；`-tag:工作` 排除该标签；`meeting -work -meetup` 双排除；`tag:报销 -归档` 跨族；纯 `-词` 全活跃减法；`-` 空值零结果现状空态；帮助面板行逐字；历史原始串；零写零索引触碰。
- 测试策略：解析/匹配纯函数全可单测；SearchBar 编排 DOM 豁免。
- **分支来源口径**：排除命中/正向命中/零结果三分支以搜索模式状态特征 + 结果集特征区分（同查询族三形态）；snippet 高亮归属索引分支断言（纯操作符路径 snippet 恒空串——C53 L134 口径）。
- 预估规模：S（~260 行增量）。

**T05 · C65 任务操作符（迭代 5）**

- 新增：无；修改：`src/shared/search-syntax.ts`（AST +2 字段 + 三前缀判定 + matchesSyntax 任务条件——import todo-extract）、`src/shared/__tests__/search-syntax.test.ts`、`src/renderer/components/SearchBar.tsx`（hasOps/emptyResult 第二次增量——与 T04 同点错峰）、`src/renderer/components/ShortcutHelpDialog.tsx`（新增行）。
- 目标：task:/task-todo:/task-done: 三前缀（大小写不敏感、互斥无碰撞）；term 单 token 内 trim 段（UNCLEAR-2）；scope 三态（any/todo/done）+ term 子串不敏感；extractTodos 复用（围栏排除/GFM 两态资产口径联动）；同族 OR 跨族 AND；空值 emptyTask；纯任务 → 全活跃过滤；普通查询零回归。
- 关键接口/状态：tasks: TaskTerm[]/emptyTask；matchesSyntax 任务条件（extractTodos 单笔记单调用——多条件复用同数组）；hasOps 第二次增量；search-syntax → todo-extract import（shared 同层合法）。
- 验收标准（可测口径）：任务单测全形态（三 scope × 命中/未命中、checked x|X 两态、围栏内任务行排除联动、term 子串大小写不敏感、同族 OR、跨族 AND（tag ∧ task）、emptyTask、三前缀互斥（task-todo: 不误判 task:；TASK:/Task-Done: 大小写）、纯任务路径、普通查询零回归）；hasOps 第二次结构断言；typecheck + 全量测试绿。隔离手工：`task:报销` 完成未完成均含；`task-todo:报销` 仅未完成；`task-done:报销` 仅已完成；`task:a task-todo:b` 同族 OR；`tag:工作 task:报销` 跨族 AND；纯任务查询全活跃过滤；帮助面板行逐字；零写零索引触碰。
- 测试策略：纯函数全可单测；性能口径（纯任务查询全量 extractTodos 扫描）以 rig 走查体感登记（P0 单人规模——C42 同族口径）。
- **分支来源口径**：任务命中与普通文本命中分支以结果集特征 + 搜索模式状态区分断言（同 C64 纪律）。
- 预估规模：S-M（~280 行增量）。

**T06 · C66 MCP 工具扩展第三批（迭代 6）**

- 新增：无；修改：`src/mcp/tools-read.ts`（search_knowledge 操作符编排 + get_forwardlinks + 两枚 description 定稿）、`src/mcp/__tests__/mcp-tools.test.ts`（工具数 13→14 受控更新 + 用例 + Token 扫描 14）。
- 目标：search_knowledge schema 零变更操作符感知（empty 四态空集/token 路径同源过滤/纯操作符路径 limit 截断/enrichment 统一）；get_forwardlinks 只读出链聚合（outBySource 镜像 + refCount + 自引用含入 + NotFound 信封 + 回收站口径）；工具 13→14 全只读；ToolContext/bin.ts 零扩展。
- 关键接口/状态：import shared/search-syntax（C57 迁移可达）+ shared/wiki-links（零改动）；编排三路径与桌面同源（漂移零风险——matchesSyntax 单一来源）；limit 默认 50/max 200 零变更；textResult 信封零变更。
- 验收标准（可测口径）：编排单测（empty 四态零索引请求/token 过滤同源等价断言/纯操作符 limit 截断/普通查询恒等/enrichment 联动）；get_forwardlinks 单测（聚合去重/refCount 首现序/自引用/NotFound/回收站/与 buildLinkGraph outBySource 同源聚合等价断言）；既有 13 工具零回归；Token 扫描 14；typecheck + 全量测试绿。隔离手工：独立 MCP 进程（dist-mcp/bin.js）跑通 14 工具清单；操作符查询与桌面同查询结果一致（limit 差异面除外）；get_forwardlinks 与桌面链接面板出链一致（自引用含入）；失败信封简体中文；零写入目录清单前后对照。
- 测试策略：编排/聚合纯逻辑全可单测（fixtures 装配）；独立进程走查为隔离手工面。
- **分支来源口径**：empty 空集/token 过滤/纯操作符三路径以返回形态特征区分断言（total/hits 结构 + snippet 空串）；get_forwardlinks 与 get_backlinks 聚合以字段名（links/backlinks、targetId/sourceId）特征区分。
- 预估规模：M（~320 行增量）。

**T07 · C67 回收站还原同名一致性复检（迭代 7 · 安心域）**

- 新增：`src/renderer/lib/title-collision.ts`、`src/renderer/lib/__tests__/title-collision.test.ts`；修改：`src/renderer/state/store.ts`（restoreFromTrash 预检披露 + handleBulkProgress restore 聚合 + bulkRestoreCollisions 会话字段 + startBulkRun 重置纪律）、`src/renderer/components/BulkActionBar.tsx`（BulkResultSummary restore 特有行）、store 编排直测（shortcuts.test 传递 import 先例面）。
- 目标：单条还原零冲突「已还原」逐字/有冲突定稿披露（变体 B 零步增——OQ4 代理裁定）；批量还原终态聚合追加行（completed 态 m 计数；取消态不聚合 UNCLEAR-4）；异常降级不阻断；note-service/bulk-service 零变更红线。
- 关键接口/状态：findTitleCollisions（还原后同名多重度 ≥2 统一口径——集外/集内一致）；restoreDisclosedMessage（null/定稿两态）；成功集 = pendingBulkRequest.ids − issues id 集（buildUndoRecord 口径）；bulkRestoreCollisions 会话字段（零持久化）；patch 前聚合时序（trashNotes 未刷新——§1.1-⑦）。
- 验收标准（可测口径）：纯函数单测（集外同名/集内互同名/零冲突/excludeIds/大小写敏感/空集/空候选）；单条编排单测（现状文案逐字/定稿/异常降级——mock kb 捕获）；批量编排单测（m 计数口径/同 id 跳过不计/零追加/取消态不聚合/重置纪律）；受保护基线 30/31 例零弱化 + 两文件零 diff 走查；typecheck + 全量测试绿。隔离手工：rig 同名笔记对种子——同名还原 → 状态栏定稿文案逐字；零冲突还原 →「已还原」现状；批量还原含同名 → 结果追加行；同 id 跳过报告现状零变化；取消/失败分支零披露；移动语义核验（.trash → notes）。
- 测试策略：纯函数与编排（mock kb/store 直测）全可单测；状态栏/结果面呈现为隔离手工。
- **分支来源口径**：四组分支——①单条零冲突/有冲突文案逐字；②同 id ValidationError 面（「笔记已存在，无法还原」）与同名披露新面以文案特征区分；③批量零追加/有追加；④成功/失败分支——禁止仅凭「有提示」跨分支通过。
- 预估规模：S-M（~280 行增量）。

**T08 · C68 批量移入回收站引用披露（迭代 8）**

- 新增：无；修改：`src/renderer/lib/delete-confirm.ts`（+countBulkTitleRefs +buildBulkTrashConfirmText + 事后行文案）、`src/renderer/lib/__tests__/delete-confirm.test.ts`、`src/renderer/state/store.ts`（bulkTrashSelected 计数/确认文案 + bulkTrashRefCount/bulkTrashPreDisclosed + handleBulkProgress trash 终态追加）、`src/renderer/components/BulkActionBar.tsx`（BulkResultSummary trash 特有行）。
- 目标：>20 确认追加行（事前——N>0 两行模板/N=0 逐字回归）；≤20 终态结果面追加行（事后——每路径恰一次：>20 终态不重复/≤20 事前无确认）；取消路径追加行照旧（UNCLEAR-6）；计数异常降级 N=0 不阻断；零新增确认框零交互步增；确认/取消行为零变更。
- 关键接口/状态：countBulkTitleRefs（并集去重 − 选中集自身——批内互引不计）；buildBulkTrashConfirmText（L1261 基线 + 追加行——与单篇 buildDeleteConfirmText 并存不同源）；bulkTrashRefCount/bulkTrashPreDisclosed 会话字段（发起即置/非 trash 终态重置）。
- 验收标准（可测口径）：计数单测（并集去重/自身排除/零引用 0/围栏排除联动/同名歧义计入/异常降级归编排层）；文案单测（N=0 逐字/N>0 模板）；编排单测（>20 确认捕获 mock confirm/≤20 直通/终态追加触发口径/每路径恰一次）；bulk-service 零变更断言；typecheck + 全量测试绿。隔离手工：rig 被引用笔记 + 批量选中集种子——>20 条含引用批量 → 确认框追加行逐字（\n 呈现核验——C56 T05 先例）；≤20 条含引用批量 → 结果面追加行；零引用批量 → 现状文案逐字；取消/确认行为零变化；零新增确认框；零写。
- 测试策略：纯函数与编排（mock confirm/store 直测）全可单测；confirm 呈现为隔离手工。
- **分支来源口径**：四组分支——①>20 有披露/无披露；②≤20 事后有追加/无追加；③披露行与既有确认行/结果行文案归属逐字；④取消路径与成功路径——以文案特征逐字断言归属。
- 预估规模：S（~240 行增量）。

**T09 · C69 批量 PDF 导出（迭代 9 · 本批最大视图改动）**

- 新增：`src/renderer/lib/bulk-pdf-plan.ts`、`src/renderer/lib/__tests__/bulk-pdf-plan.test.ts`；修改：`src/main/pdf-export.ts`（+exportPdfToDir——无对话框分支）、`src/main/__tests__/pdf-export.test.ts`、`src/main/ipc-handlers.ts`（note:exportPdf 分流）、`src/shared/ipc.ts`（NoteExportPdfPayload.dir? 注释）、`src/shared/__tests__/ipc-contract.test.ts`（载荷两态受控登记）、`src/renderer/state/store.ts`（bulkExportPdfSelected + 取消 + 终态 + 会话字段族 + startBulkRun 互斥守卫）、`src/renderer/components/BulkActionBar.tsx`（导出 PDF 按钮 + 进度区 + 终态卡）。
- 目标：BulkActionBar「导出 PDF」（文案/title/disabled 定稿）→ 原生目录对话框（pdfLastDir 会话记忆——取消 no-op）→ 渲染层串行逐篇（assembleExportHtml 零改动复用 + 篇间取消检查点）→ 主进程目录写入（ExportNaming 同名序号/清理必达/busy）→ 进度「正在导出 PDF {i}/{N}…」→ 取消「已取消：已完成部分保留（已导出 {n} 个文件）」→ 终态卡「PDF 导出完成：成功 {n} 个 · 失败 {m} 个」+ 原因逐条 + 打开目录（bulk:reveal 复用）+ 完成；单任务锁与既有批量互斥；exportPdfFromHtml/exportCurrentPdf/exportCurrentHtml 零回归；动作表 33 维持。
- 关键接口/状态：exportPdfToDir（注入缝六面复用 + 无 showSaveDialog 断言）；payload.dir 两态分流；pdfLastDir/pdfBatchRunning/pdfCancelRequested/pdfBatchResult 会话字段族；bulk-pdf-plan 文案组合纯函数（drop-media 先例同构）；startBulkRun 守卫一行。
- 验收标准（可测口径）：编排纯函数单测（进度/终态/取消文案组合/失败原因列表）；主进程入口 mock deps 单测（命名序号/清理必达三路径/busy/失败中文/零对话框调用——pdf-export 7 例先例同款）；ipc-contract 载荷两态断言；动作表 33 维持断言；typecheck + 全量测试绿。隔离手工：rig 选 3 篇导出 → 目录得 3 个 PDF（命名序号/内容可读/中文图片渲染——单篇管线 C60 已验）；进度 n/N 可见；篇间取消 → 定稿文案；含坏笔记 → 结果卡失败原因列出 + 成功数正确；「打开目录」定位；连续两次导出同名序号；导出中重复触发单任务口径；与批量操作互斥守卫；导出前后笔记 .md 字节不变 + 零快照触发；隐藏窗口无泄漏（任务管理器）；库外产物零新增目录；**GUI 实机面（原生对话框族）留批次 5 装后走查同批登记**。
- 测试策略：文案组合/主进程编排（mock deps）/契约全可单测；真实窗口与打印管线为隔离手工面（实机核验项——批次 5 走查并入）。
- **分支来源口径**：四组分支——①成功/失败/取消三终态文案特征逐字；②单篇失败与整体成功（结果卡失败原因列出）；③进度分支（状态栏/进度区文案）与终态分支（结果卡）；④与既有「导出」（Markdown）按钮分支（文案 + 产物扩展名 .pdf vs .md 双特征）——禁止仅凭「有反应」跨分支通过。
- 预估规模：M（~480 行增量）。冒泡面盘点结论（D4⑥）已入设计：零新增 mask 浮层零层序插入。

**T10 · C72 siyuan 并行抖动治理（迭代 10 · 置末兜底）**

- 修改：`src/core/siyuan/__tests__/siyuan-sync-engine.test.ts`（确定化修复——harness/异步序/复位手法，既有断言零弱化对照）、测试文件头注（根因报告登记）；（如引入引擎注入缝——受控例外：`src/core/siyuan/siyuan-sync-engine.ts` 最小缝 + 三重登记 + 缝行为单测——**默认零 diff**）。
- 目标：根因定位报告（候选面 (a)–(e) 实证排除/确认——sleep 面已排除 §1.1-⑫；报告落提交说明 + 头注）；测试层确定化修复（siyuan 源码零 diff 默认）；全量 10 连跑零触发验收；兜底 = 报告落档 + 纪律维持（达标下限）。
- 关键接口/状态：D5 三层口径（测试层默认/注入缝受控例外三重登记/行为变更红线零容忍）；受保护测试纪律（断言零弱化——确定化注入 permitted）。
- 验收标准（可测口径）：全量 10 连跑零触发（单次失败作废重计——记录附提交说明）；typecheck 绿；全量回归绿（1408 + 前序增量）；siyuan-sync-engine 既有断言零回归 + 逐字对照（受控例外登记除外）；受保护测试全数绿（siyuan 族）；注入缝单测（如引入——固定种子/固定时钟族手法）；`git diff --stat src/core/siyuan/` 空断言（例外除外）。
- 测试策略：纯测试治理——全部可自动验证；「隔离手工验证项」N/A 如实登记（零产品面）。
- **分支来源口径**：N/A（零产品面）；治理结论以 10 连跑记录 + 根因报告为验收形态。
- 预估规模：S-M（测试层为主；引擎缝如引入 ≤30 行 + 三重登记）。

### 8. 共享知识（跨文件约定）

```
命名与分层
- src/shared/ search-syntax 三点演进入既有模块（不拆新模块——单模块单点纪律延续）；types/ipc 载荷只增；
  core/renderer/MCP 多端同源消费（core 不得反向 import renderer；renderer 不得反向 import core——硬约定）
- src/renderer/lib/ 新增纯函数模块 title-collision/storage-detail/bulk-pdf-plan + delete-confirm 只增：
  零依赖零 DOM 约定；delete-confirm 允许 import shared/wiki-refs、search-syntax 允许 import shared/todo-extract
  （同层/跨层方向合法）；DOM 操作留组件层；lib 零 DOM
- src/main/pdf-export.ts 扩展延续「主进程功能模块 + 依赖注入缝」惯例（C60 先例）：Electron 能力留主进程、
  渲染层无目录扫描能力（命名职责留主进程——export:html/note:exportPdf 同款）
- 文案常量单一来源纪律：LOCK_BLOCKED_MESSAGE（既有）/restoreDisclosedMessage（T07 新）/
  buildBulkTrashConfirmText（T08 新）——PRD 定稿逐字即代码逐字；「已锁定」与 C55 阅读区徽标同源

检索口径族（C53/C63/C64/C65 衔接一致）
- 解析单一来源 shared/search-syntax（parse/matches 纯函数——桌面与 MCP 双端同源零漂移）；
  词法 = 引号感知单遍扫描（引号内一律字面、引号作 token 边界、未闭合容错现状、无转义）
- 操作符判定链次序钉死：引号段跳过 → tag: → type: → -（T04）→ task-todo:/task-done:/task:（T05，
  长前缀先判防御）→ textToken 兜底；全部 lowercase 域判定（操作符名大小写不敏感）
- 匹配口径族：tag/excludedTags = 精确大小写敏感；短语/excludes/term = body 大小写不敏感子串（围栏不排除
  ——全文语义）；组合 = 正向同型 OR 跨型 AND、排除同型合取否定、任务三前缀同族 OR、跨族 AND；
  empty 四标志（emptyTag/emptyType/emptyExclude/emptyTask）任一 → 空候选集诚实（matchesSyntax 首检
  + SearchBar 空短路双端一致）
- 索引层零触碰红线：tokenizer/InvertedIndex/search-service/limit 50 全零改动；缩减为如实口径非缺陷；
  正向词 = 索引族（summary+tags+url+body）vs 排除/短语/term = body 族——口径差异在案

批量与披露口径族（C67/C68 共享 + C56/C25 衔接）
- 成功集判定单一口径 = 请求 ids − 终态 issues id 集（buildUndoRecord 先例——渲染层集合差，零 core 改动）；
  终态聚合时序 = handleBulkProgress patch 前（trashNotes 刷新前快照可达）；会话字段重置纪律 =
  startBulkRun 置初 + 非本 operation 终态归零（防陈旧残留）
- 零步增披露纪律：只增文案行不增交互步骤不增确认框（裁定 5 文化）；>20 确认基线文案 =
  bulkTrashSelected L1261 逐字（与单篇 buildDeleteConfirmText 基线不同源——两函数并存各自单一来源）；
  计数异常降级 0 不阻断（C56 防御口径）；移动语义 = 用户动作驱动既有通道（零 body 覆写零快照触发）
- 批量任务锁族：bulkProgress（主进程域）/exportPdfRunning（单篇 PDF）/pdfBatchRunning（批量 PDF，新）——
  互斥守卫双向登记（startBulkRun + 各发起入口）；单任务纪律 C25 同款

PDF 管线口径（C60 → C69 延续）
- printToPDF 参数定稿零变更 { printBackground: true, pageSize: 'A4', displayHeaderFooter: false }；
  命名职责留主进程（ExportNaming.sanitizeFileStem + uniqueFileName 同名序号大小写不敏感）；
  隐藏窗口生命周期红线：finally 窗口 destroy + 临时文件 rm（成功/失败/取消三路径清理必达）；
  装配段 assembleExportHtml 为 HTML/PDF/批量 PDF 共享（零行为变更复用）；
  note:exportPdf 一频道两态：dir 有值 = 目录写入分支（无对话框）/缺省 = 保存对话框分支（零回归）

Esc 分层终态（本批零新增层零新增快捷键零新增浮层——零插入）
- 终态序表沿用批次 3 交付态（shortcut-table 头注 + closeTopLayer L55 + App.tsx overlayOpen 名单
  17 项 + shortcuts.test 四处同步——**本批四处全部零改动**）：浮层组序（commandPalette → quickSwitcher →
  shortcutHelp → settings → syncPanel → linkCollector → videoSaver → exportDialog（锁定）→ tagDialog（锁定）→
  templateDialog → advancedFilter → backupDialog（锁定）→ importDialog（锁定）→ lightbox → inNoteFind（非模态）→
  hitsPreview（非模态）→ captureOverlay（非模态）→ unsavedChanges → tagsManage（锁定）→ renameConfirm（锁定）→
  tagColorPicker（非模态——浮层组末，批次 3 D6 终态））→ 焦点模式 → 编辑态 → 搜索态
- **C69 冒泡面盘点结论（batch3 教训红线，设计期定稿）**：零新增 mask 浮层——目录选择 = 原生系统对话框
  （dialog:chooseDir，非 DOM）、进度区/终态卡 = BulkActionBar 非模态汇总条（无 mask 无关闭语义）；
  TagManageDialog 阻断容器治理面不触发；若 S3 偏离改用组件模态对话框 → 须补 mask/stopPropagation/结构断言/
  层序插入全套（UNCLEAR-7/9 登记）
- 浮层组件禁止自建 window Esc 监听约定延续

IPC/契约口径（本批四类零变更约束）
- **IPC 频道零新增**：C66 = MCP 独立进程（零 Electron IPC）；C69 = note:exportPdf 载荷只增 dir? 字段
  （recordQuery 两态先例同款）；C67/C68/C70/C71 零 IPC（渲染层内存/同频道搭车）；preload 白名单零改动；
  ipc-contract.test 频道名单零增量（仅 T09 载荷字段受控登记增量）
- **token 零新增**：COLOR_TOKENS 名单零增量（--badge-lock/bulk-result/btn/form-label 族复用）；
  分区外零字面量静态检查继续生效；暗色覆盖分区零新增面；零新增动效
- **config 零变更 + prefs 零新增字段**：新增会话态（pdfLastDir/pdfBatchRunning/pdfCancelRequested/
  pdfBatchResult/bulkRestoreCollisions/bulkTrashRefCount/bulkTrashPreDisclosed）全部不落盘
  （exportLastDir/backupLastDir 先例注释登记）；PREFS_VERSION=2/v1 迁移分支/quarantine 零触碰；
  StorageReport.mediaDetail 为运行时契约字段（非持久化）
- BulkOperation 联合零扩展（C69 不进主进程 bulk 域——D4② 论据）；VALID_OPERATIONS/bulk-manager 零触碰

测试口径
- 纯逻辑一律下沉 node 可单测层（lib/shared/core/main mock deps）；组件 DOM 交互无 jsdom 基建 = 隔离手工
  验证项 + 源码级结构断言（tag-manage-dialog.test readFile 手法）双轨覆盖
- 受保护测试纪律：note-service 30 例/bulk-service 31 例/siyuan 族（sync-engine 登记 48 例——grep 实测
  54 处命中差异在案 §1.1-⑫）/search-syntax 既有 28 例零弱化；确定化注入 permitted、断言弱化 prohibited
- 「区分分支来源」全局门槛（batch2 P3-2 教训）：凡多分支共用形态（C64/C65/C67/C68/C70/C69 终态）验收断言
  以文案逐字/类名/状态栏文案/扩展名等可测特征区分分支归属——禁止单一形态断言跨分支通过（§7 各任务已内嵌）

受控例外登记格式（三重登记——批次 3 §3.c 先例门槛延续）
- 触发面：siyuan 源文件任何改动（T10 默认零 diff）/既有断言任何弱化（T06/T09 契约受控更新之外的断言变更）
- 登记三件：① 提交说明显式登记（例外项 + 位置 + 理由）；② 语义等价论证（注入缝/断言变更不改变任何
  既有行为语义——C57 零行为变更重构纪律同款）；③ 单测钉死（注入缝自身行为/等价性断言）；
  另附 QA 复核位（test_report 登记——S4 复核例外清单逐一举证）
- 行为语义变更 = 红线不合规零容忍（§3.0-7 思源同步语义零破坏）

验证与隔离（硬约定，沿用 0.6.0～0.14.0）
- 界面手工验证必须隔离：构建后 npx electron . --user-data-dir=<系统临时目录新目录>；禁读真实应用数据目录
  （F:\tool\zsk\data）与真实思源实例；本批 rig 名 kb-verify-i50b4（含同名笔记对/被引用笔记 + 批量选中集/
  多类型媒体小样本/多笔记选中集/锁定笔记种子——PRD §7.4）；验证后清理沿用「待用户确认」口径
- core 测试一律 fixtures 临时知识库 + 测后 cleanup；渲染层/shared 纯逻辑测试放 __tests__（node 环境）
- 每迭代提交前：typecheck + 全量 vitest 绿 + 中文 conventional 提交信息 + 隔离手工项写入提交说明
```

### 9. 批次级完成判定（IS_PASS 口径）

1. **迭代级（每迭代强制）**：`npm run typecheck` 通过；`npm test` 全量绿（1408 例基线不回归 + 本迭代新增用例，计数登记 test_report 惯例——「单文件例数 + 提交总增量分列附合计自校验」；**既有断言受控例外仅两处逐一举证**——mcp-tools.test 工具数 13→14（T06 特性本体）、ipc-contract.test note:exportPdf 载荷字段增量（T09 两态受控登记），其余一律只增不改）；一次中文 conventional 提交；渲染层无法自动化的部分在提交说明中列明「隔离手工验证项」；零侵入断言——特性操作前后非用户动作 `.md` 字节 hash 不变（C67/C68 移动语义 = 用户动作驱动既有通道，断言口径 = 除用户动作外零附加写入；C69 产物库外）。
2. **批次级 IS_PASS**：① 10 迭代 = 10 次提交全部完成且各自通过迭代级门槛；② 全量测试绿（基线 + 增量），既有测试断言零修改（两处受控例外除外且逐一举证）；③ **四类零变更约束走查**——config 零变更（config-store/normalizeConfig 零 diff）、prefs 零新增字段（prefs-service/types PrefsData 零 diff + rig 走查 prefs.json 字节不变）、**token 零新增**（tokens.test COLOR_TOKENS 名单零增量 + 分区外零字面量）、**IPC 频道零新增**（ipc-contract 频道名单零增量——C69 仅载荷字段增量；C66 独立进程零 Electron 频道）；④ Esc 层序终态钉死——overlayOpen 名单 **17 项不变** + closeTopLayer 零改动 + shortcuts.test 零改动全绿（C69 冒泡面盘点结论 D4⑥ 落地核验）；⑤ 思源零破坏——`src/core/siyuan/` 零 diff（T10 受控例外除外登记）+ 零新增 custom-kb-* 属性 + siyuan 族受保护测试全绿 + 10 连跑零触发记录；⑥ 检索零回归双断言——无引号无操作符查询与 v0.14.0 行为一致（T03）+ 既有 search-syntax 28 例零弱化（T03–T05 逐迭代）；⑦ note-service/bulk-service 零 diff 断言（T07/T08——30/31 例受保护基线零弱化）；⑧ C69 隐藏窗口与临时文件零泄漏（隔离手工核验——任务管理器/临时目录）+ exportPdfFromHtml/exportCurrentHtml 零回归走查；⑨ CHANGELOG v0.15.0 条目（Added 九特性 + 治理项；Changed 如实评估——C63 帮助面板行追加为界面可感知增量、C64/C65 新增两行、C67/C68 披露文案为安心域文案增量、C72 治理项入 Changed/Fixed 或 Internal 口径由 S5 评估）；⑩ 安装包批次末统一 v0.15.0（release_plan 阶段职责；回滚锚点 = 0.14.0 安装包留盘——**本批零 prefs/config 演进，回滚至 0.14.0 无数据兼容风险**）；⑪ 知识沉淀（Cognee 项目库「个人项目与工具」批次 4 交付状态条目 + 经验库按栈打标【Electron/桌面】【React/前端】【通用】✅/⚠️ 两面——PRD §7.3 纪律）。
3. **回滚锚点**：0.14.0 安装包留盘（历批惯例）；每迭代独立可验收、独立可回退（迭代间范围隔离——OQ1 否决回退 = 词法单点 revert；T10 兜底 = 报告落档纪律维持）；OQ4 变体 A 切换成本 = restoreFromTrash 一处分支（零返工面）。

---

### 附：P0 需求覆盖矩阵

| 需求 | 设计落点 | 任务 | 备注 |
|------|----------|------|------|
| C63 引号感知词法收口（短语可含空格/引号作边界/未闭合容错零回归/引号内字面） | D1、§1.6 | T03 | scanTokens 单遍扫描；OQ1 已批准 |
| C63 普通查询恒等 + 匹配口径零变更 + 零组件改动 | D1、§1.6 | T03 | 恒等主断言；hasOps 零改动 |
| C63 帮助面板行更新（追加「（短语可含空格。）」） | §1.4 | T03 | CHANGELOG Changed 登记 |
| C64 AST 只增（excludes/excludedTags/emptyExclude）+ `-` 词法族 | D2、§1.6 | T04 | --词/词中 -/引号内字面 |
| C64 matchesSyntax 排除检查（body 子串合取否定/tag 精确） | D2 | T04 | 单一来源纪律；口径差异记录 |
| C64 hasOps 第一次增量 + 空短路族 + 帮助面板行 | D2、§1.6 | T04 | 与 T05 同点错峰 |
| C65 AST tasks/emptyTask + 三前缀互斥 + 同族 OR | D2、§1.6 | T05 | extractTodos 零改动复用 |
| C65 matchesSyntax 任务条件（scope/term/围栏联动） | D2 | T05 | 单笔记单调用性能口径 |
| C66 search_knowledge 操作符编排（schema 零变更/三路径同源/limit 截断/enrichment） | §1.7 | T06 | 双端同源零漂移 |
| C66 get_forwardlinks（聚合/refCount/自引用/NotFound/回收站口径） | §1.7 | T06 | outBySource 镜像 |
| C66 工具 13→14 + Token 扫描 + 契约受控 + description 定稿 | §1.7 | T06 | ToolContext 零扩展 |
| C67 findTitleCollisions 纯函数（多重度统一口径） | D3、§1.8 | T07 | 集外/集内一致 |
| C67 单条披露变体 B（零冲突逐字/定稿/降级不阻断） | D3、§1.8 | T07 | OQ4 默认；变体 A 备选不施工 |
| C67 批量聚合（成功集差口径/取消态不聚合/同 id 不计） | D3、§1.8 | T07 | 零 core 改动；patch 前时序 |
| C67 note-service/bulk-service 零变更红线 | §1.11 | T07 | 30/31 例受保护基线 |
| C68 countBulkTitleRefs（并集去重 − 自身）+ 文案纯函数 | D6、§1.8 | T08 | delete-confirm 同模块只增 |
| C68 >20 确认追加行 + 终态结果面追加行（每路径恰一次） | D6 | T08 | 零新增确认框零步增 |
| C68 降级不阻断 + bulk-service 零变更 | D6 | T08 | C56 防御口径同款 |
| C69 入口（按钮/文案/disabled/目录选择会话记忆） | D4⑧、§1.9 | T09 | BulkActionBar 同族位 |
| C69 渲染层串行编排 + 主进程目录写入（命名/清理/busy） | D4①②⑤、§1.9 | T09 | 一频道两态零新 IPC |
| C69 进度/取消/终态卡（文案定稿/打开目录/单任务锁/互斥） | D4③④ | T09 | bulk-pdf-plan 纯函数 |
| C69 零触碰 + 生命周期红线 + 冒泡面盘点结论 | D4⑥、§1.9 | T09 | 零新增浮层零层序插入 |
| C70 三分支徽标同位（badge-lock 复用/isNoteLocked/locks 订阅） | §1.4 | T01 | 回收站同位；搜索分支无同位面 |
| C70 零新存储零新 IPC + 实时刷新 + 分支来源口径 | §1.4 | T01 | 类名+文案双特征 |
| C71 mediaDetail 只增字段 + inspect 三子目录统计（缺失 = 0/恒等） | §1.5 | T02 | fixed 常量路径；flat 三值 0 |
| C71 面板行（定稿文案/全零恒渲染/防抖沿用/零新 IPC） | §1.5 | T02 | OQ8④ 口径 |
| C72 根因定位报告（候选面实证/诚实口径） | D5、§1.10 | T10 | sleep 面已排除（实锤） |
| C72 测试层确定化（siyuan 零 diff 默认/断言零弱化） | D5 | T10 | 受控例外三重登记路径 |
| C72 10 连跑验收 + 兜底报告 | D5 | T10 | 达标下限口径 |
| 每迭代 typecheck + 全量测试绿 + 一提交 | §7 各任务、§9 | T01–T10 | 1408 例基线增量逐迭代登记 |

---

*本设计为 50 迭代计划批次 4（v0.15.0）唯一架构侧交付物；主理人可交 S3/S4 实施。§7 各任务完成判定与 §8 共享约定为实施纪律基线；UNCLEAR 14 条均附默认口径与改动面，主理人复核推翻任一条按迭代范围隔离返工。与 PRD 的偏差/定夺登记共 8 处（C69 目录选择定夺原生对话框（PRD 授权 S2——D4⑥ 零浮层最简）、C69 通道形态定夺 note:exportPdf 载荷两态零新频道（PRD 授权 S2）、C69 终态卡落位非模态汇总条（形态族参照理解）、C67 批量成功集差口径（outcome 既有面不达渲染层的零 core 落地——PRD 授权最小披露通道之免改形态）、C67 取消态不聚合（PRD 未显式——诚实口径登记 UNCLEAR-4）、C63 引号邻接边界收口（PRD 授权 S2 微调权）、C71 恒等断言 fixed/flat 分口径（PRD「和 = media 恒等」的布局细化）、C65 term 不跨 token（PRD「含空格需引号包裹场景记录 S2 定夺」之定夺））已在 §5 与相关小节逐条登记；10 任务突破技能默认 5 任务上限沿用批次 1/2/3 用户裁定；PRD §7.1 移交的批次 3 设计文档两项勘误（P3-2 IPC 载荷落位字面 + §1.1-⑮/D6 层序结论留档）属主理人安排的非特性修订，不在本设计范围。*