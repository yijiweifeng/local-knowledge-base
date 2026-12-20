# 本地知识库 · 50 迭代计划 · 批次 5（v0.16.0 收官治理与安心闭环）系统设计

> 角色：S2 架构师（高见远）｜日期：2026-12-20｜状态：可交 S3/S4 实施
> 输入：`deliverables/iteration-50/batch5/prd.md`（601 行，C73–C82 十特性；§6 十条 OQ 附代理裁定建议——**OQ3（C75 退出保护·交互步增类）按批次 1 OQ2/批次 2 OQ1/批次 4 OQ1 先例：默认施工 + 用户复核窗口登记 + T08 迭代范围隔离可回退（否决回退路径已写明）**；其余 9 条按代理裁定建议默认推进；「区分分支来源」验收口径逐特性内嵌与 C73 冒泡面盘点设计期完成为验收门槛）、批次 4 设计先例（`iteration-50/batch4/system_design.md` 1001 行——结构/口径/格式照此）、**批次 4 §1.1-⑮ 教训：凡既有行为断言一律以 HEAD bac6896 工作区实读为准**——本设计全部结论以 2026-12-20 HEAD bac6896 实读核实，PRD §5 事实基线 17 条逐条复核，行号微偏与增补发现见 §1.1
> 附图说明：按任务指令**只产出本文档一个文件**——模块关系图（§1.2）、类图（§3）、时序图（§4）、任务依赖图（§7）全部内嵌 Mermaid，不另立 `.mermaid` 侧车文件（批次 1–4 豁免惯例延续）。
> 任务规模裁定：沿用批次 1–4 用户裁定——本批 **10 任务 = 10 迭代 = 10 次提交**，突破技能默认 5 任务上限以用户裁定为准（PRD §3.3 施工顺序即任务顺序）。

---

## Part A：系统设计

### 1. 实现方案

#### 1.1 范围与基线

- 批次范围：10 个迭代 = 10 次 git 提交（中文 conventional），按 PRD §3.3 施工顺序：①C77 批量终态卡单面纪律（T01，QA P3-2 转化 · 最小改动开篇）→ ②C76 搜索截断披露（T02）→ ③C78 选区 URL 粘贴链接化（T03）→ ④C79 窗口尺寸记忆（T04，config 只增 window 段 + 主进程写缝）→ ⑤C82 笔记副本（T05，动作表 33→34）→ ⑥C80 新建笔记默认模板（T06）→ ⑦C81 设置搜索（T07，与 C80 同 SettingsDialog 错峰）→ ⑧C75 退出路径草稿保护（T08，close 拦截 + IPC 握手 + C39 意图扩展）→ ⑨C74 历史快照差异对照（T09）→ ⑩C73 笔记合并（T10，本批最大编排 + 唯一新增模态 · 置末预留兜底）。排序原则沿用 PRD §3.3：低风险速赢先行 → 主进程域独立面次之 → 创建域相邻 → 安心域置中后 → 最大视图改动与批量写库置末。
- 基线：v0.15.0（批次 4 收官；本批开工 HEAD bac6896 = S1 PRD 提交）。**开工核验实跑（2026-12-20 本会话）**：`npx tsc --noEmit` 通过（exit 0，只读校验）；`npm test` 全量 **1530/1530（73 个测试文件）** 通过（Duration ~8.2s）——PRD §5-1 基线逐字复核通过。Electron 33.4.11 + electron-vite + React 18 + TypeScript + vitest；`global.css` 单文件 token 分区 + `[data-theme="dark"]` 覆盖分区；渲染层自研 CSS；`useSyncExternalStore` 极简 store（`store.ts` 实读 1905 行）。
- 硬约束（全批次生效，PRD §3.0 逐字继承）：**零新增 npm 依赖**（C73 = 既有 IPC 频道组合 note:rewriteRefs/note:read/note:update/note:delete + 渲染层串行编排（C69 先例）；C74 = 手写 LCS 行级差异纯函数；C75 = Electron 内置窗口事件 + 既有 IPC 惯例；C76/C78/C81 = JS 内置正则/textarea 选区 API/子串匹配；C79 = Electron 窗口事件 + config 段只增；C80 = 模板资产复用；C82 = note:create 复用——全部零新增）；**界面文案简体中文**（PRD 定稿逐字）；**不更改既有设置只增**——本批 config 演进 = **window 段（C79）+ templates 段（C80）两个新段**（批次 4 的「config 零变更」为本批特有严约束**不继承**——段级只增纪律 C33 list 段先例；**prefs 零新增字段维持**：PREFS_VERSION=2 不动、v1 迁移分支/quarantine 隔离分支零触碰）；**实时刷新**（C73 终态 refreshNotes 既有链路 + C74 当前 body = store.notes 订阅 + C80 设置行对话框打开拉取 TemplateDialog 先例 + 其余零新联动语义）；**「清新高级」视觉基调 + 零新增 token 为倾向口径**（C74 差异着色实读核实：`--ok`/`--ok-ring` + `--danger`/`--danger-soft` 既有语义色族在位且暗色分区 `--ok` 覆盖已存在——§1.1-⑮，**零新增 token 定稿可达**；确需新增则 tokens.test 名单同步 + 暗色分区）；**零新增目录、零新增落盘写类型**（C73 = 既有通道组合：.md body 更新 / `.trash/` 移动 / history 快照全为白名单既有语义；C79 window 段 = config.json 既有文件字段增量（userData 域非库域）；C80 自定义模板读取 = templates/ 白名单域只读；其余零写）；**思源同步语义零破坏**（默认验收门槛 `src/core/siyuan/` 零 diff——C73 引用改写/追加 → 指纹变化下次同步重推 = C43 D1 既有语义如实登记；C75/C76/C77/C79/C81 零笔记触碰；C74/C78/C80 零笔记写入）；**S7 Token 保密**（本批零 MCP 改动，14 工具维持）；**红线**（真实数据目录 `F:\tool\zsk\data` 与 userData、真实思源实例开发期零触碰；禁止 taskkill msedge.exe；禁止 mcp__knowledge-base__* 工具；git 写操作 = 主理人职责；全部验证在隔离 rig `kb-verify-i50b5`）。
- **IPC 频道新增仅限 C75 必要面**：`window:closeRequest`（main→renderer 推送）+ `window:closeResponse`（renderer→main 应答）频道对——逐频道契约测试只增更新（T08）；其余九特性零新增 IPC 频道（C73 = 既有频道组合零 BulkOperation 扩展；C79 渲染层零改动零新 IPC；C80 走 config:set 既有频道 templates 段扩展）。
- OQ 处置：十条 OQ 按代理裁定建议为默认推进；**OQ3 交互步增类**——默认施工 + 用户复核窗口 + T08 迭代范围隔离可回退（否决回退路径 = close 拦截单点 revert + IPC 频道对删除 + 意图联合回退，见 D5/UNCLEAR-3）。「区分分支来源」验收口径为**全局门槛**——凡多分支共用形态特性（C73/C74/C75/C76/C78/C80/C82）验收断言以文案逐字/类名/状态栏/落盘字节等可测特征区分分支归属（batch2 P3-2 掩盖史教训）；**C73 冒泡面盘点设计期完成**（batch3 教训红线——结论见 D7⑥：本设计取组件模态 MergeConfirmDialog，mask/stopPropagation/overlayOpen 层序插入全套登记，内嵌交互零枚）。
- 每迭代完成判定基线：`npm run typecheck` 通过 + `npm test` 全量绿（**基线 1530 例/73 文件实跑为准**，增量登记——「单文件例数 + 提交总增量分列附合计自校验」，分列基线数须以实跑/grep 为准勿凭记忆（batch4 P3-1 教训重申））+ 一次中文 conventional 提交 + 隔离手工验证项写入提交说明；迭代期间不动 `package.json` 版本号（批次末统一 v0.16.0，release_plan 阶段）。本设计不执行任何 git 写操作、不运行 build/pack。
- 验证 rig：系统 Temp 下 `kb-verify-i50b5` 隔离临时知识库 + 隔离 udd（PRD §7.5 种子需求：C73 ≥3 篇互引笔记选中集 + 外部引用笔记 + 同名重复标题种子对；C74 多次保存快照链笔记；C76 高频词 × ≥50 篇种子；C77 任意两篇 + PDF 输出目录；C80 自定义模板种子 .kbmeta/templates/；C82 标题「X」种子；C75/C78/C79/C81 为 GUI 手工面种子非必需）。**任务卡「隔离手工验证项」区分：rig 可驱动面（kb-verify-i50b5 隔离库 + 隔离 udd 可走查）vs 装后实机走查面（PRD §7.3 清单——C75 关窗四路径/C79 多屏 DPI/C73 GUI 全流程/C81 交互/C78 粘贴实机等 GUI 不可自动化面留装后或隔离 udd 手工）**；真实数据目录开发期全程零触碰；收尾清理沿用「待用户确认」口径（历批 rig + i50b5 共 9 枚）。
- **源码再核实增补（PRD §5 之外本设计新钉死的事实，全部 HEAD bac6896 实读；批次 4 §1.1-⑮ 教训——凡既有行为断言一律以实读为准，宁缺勿错）**：
  ① `BulkActionBar.tsx` 254 行实读与 PRD §5-3 一致：L148 running = bulkProgress !== null；L150 浮出条件；L152-196 buttonGroup（回收站视图 L155-167；普通视图 L168-194——**「导出 PDF」按钮 L185-192（C69 入口），C73「合并」按钮 = 其后同族追加位**）；L143-146 selectedCount = bulkSelectedIds ∩ visibleIds（computeVisibleIds 单一来源）；**L200-252 渲染三元序实锤：running(L200) → pdfBatchRunning(L213) → bulkResult !== null(L225) → pdfBatchResult !== null(L227) → 按钮组(L250)——QA P3-2 遮蔽面实证（bulkResult 先于 pdfBatchResult）**；L45-118 BulkResultSummary（C67 bulkRestoreCollisions 追加行 L89-93 / C68 buildBulkTrashResultLine 追加行 L94-96 / 撤销按钮 C27 L78-82——**C67/C68 追加行消费面零变更基线**）。
  ② `store.ts` 1905 行实读：UnsavedPendingIntent 联合 L74-77（三意图 select/cancelEditing/delete——C75 'quit' 只增扩展点）；createBlankNote L853-871（kb.createNote title '未命名笔记' body '' → refreshNotes → selectNote → tryBeginEditing L869——**C80 接线点**）；toggleBulkSelected L1259-1266（**Set 插入序 `[...set]` L1265——取消重选移至表尾；C73「首选中」= bulkSelectedIds[0] 依据**）；**startBulkRun L1284-1318（单点收敛实证：L1292-1295 pdfBatchRunning 互斥守卫一行（C69 先例）；L1305-1312 发起 set 含 `bulkResult: null`（批量方向清场已在）+ bulkRestoreCollisions/bulkTrashRefCount/bulkTrashPreDisclosed 重置——C77② 对称卫生插入点 = 此 set 增 `pdfBatchResult: null`）**；**bulkExportPdfSelected L1395-1444（L1413 store.set {pdfLastDir, pdfBatchRunning, pdfCancelRequested, pdfBatchProgressText, pdfBatchResult}——未清 bulkResult，C77① 唯一必改点实证；L1432-1437 终态 set）**；dismissPdfBatchResult L1453；dismissBulkResult L1674；handleBulkProgress L1463 起（patch 前聚合时序 C67 先例）；openUnsavedChanges L723 / closeUnsavedChanges L728；commitDraft L809（DraftCommitOutcome 'saved'|'discarded'|'failed'）；startEditing L619 / tryBeginEditing L608（模块内函数，extraPatch 参数支持 pendingEditorCursor 置位——C04/C80/C82 链）；createNoteFromTemplate L1021-1045（C04 全链先例：applyPlaceholders → note:create → refreshNotes → selectNote → tryBeginEditing(id, {pendingEditorCursor})——**C80 编排模板同款**）；pdf 会话字段族 L157-169（注释纪律先例）；exportLastDir L175；exportCurrentPdf/exportPdfRunning L1874-1903（finally 必达）。
  ③ `main/index.ts` 347 行实读：defaultConfig() L63-91（八段 + list 段 C33/C50「只新增不改旧」注释族先例——**C79/C80 新段注释同款落点**）；ConfigStore 实例化 L253（whenReady 内、createWindow 调用 L313 之前——**C79 读缝时序可达**）；createWindow L201-234（**L202-213：width 1280 / height 840 / minWidth 960 / minHeight 600——固定尺寸实证且未传 x/y（默认居中）**；L216-221 setWindowOpenHandler 外链 deny；L231-233 closed → mainWindow = null）；单实例锁 L237-246（second-instance 聚焦）；activate 重建窗口 L328-330；**L337-339 window-all-closed → app.quit()（非 darwin）；L342-347 before-quit 清理（vaultWatcher.stop / mcpManager.stopImmediate / syncManager.dispose / bulkManager.dispose）——关闭路径零草稿确认拦截静默丢失实证**；**全文件无自定义 Menu 注册——菜单退出/关闭走 Electron 默认菜单 → window 'close' 事件统一口径（X/Alt+F4/默认菜单/任务栏关闭四面同拦截点）**。
  ④ `config-store.ts` 413 行实读（C79 写缝定夺核心证据）：ConfigFs 注入缝 L19-27 + nodeConfigFs L30-38（writeText 能力在位——测试可注入模拟落盘失败）；normalizeConfig L80-165（八段逐个校验——「必选补默认」注释族：siyuan L108/shortcuts L130/reading L135/theme L144/list L152）；mergeConfigPatch L168-193（段级字段合并族 L184-191）；**writeConfig L315-351：`{...raw, ...config}` 展开 L323-324 = 未知键保留机制（旧版本忽略新段 + 保存带回——C79/C80 回滚兼容性论证实锤）；每次保存 copy 主文件 → config.json.bak L342-348**；**ConfigStore 类 L378-413：仅 get()/replace() 两个公开方法——replace → writeConfig（.bak 拷贝 + blocked 时抛错 L406-408）。主进程无既有自主段级写路径——C79 防抖高频写若走 replace() 将每次销毁上一版 .bak 备份且 blocked 抛错，故定夺新增专用最小方法（D4）**。`shared/ipc.ts` ConfigPatch L296-310（八段——无 window/templates；C80 templates 段补丁扩展点，C79 window 不入 patch——主进程专属段）。
  ⑤ `shared/types.ts` 846 行实读：AppConfig L191-209 **八段**（kbRoot/mediaLayout/mcp/siyuan/shortcuts/reading/theme/list——后四段「normalizeConfig 保证补默认，必选」注释族逐字在位）；BulkOperation L505 五值联合（C73 零扩展口径）；PrefsData v2 只增先例注释族（lastBackupAt/locks——本批 prefs 零触碰对照）。
  ⑥ `MarkdownEditor.tsx` 248 行实读：onPaste L224-234（extractMedia 三分组——**有媒体即 preventDefault + handleDroppedMedia；纯非白名单文件不 preventDefault——文本/URL 粘贴零处理实证**，C78 链接分支 = 媒体分支未命中后追加）；insertAtCursor L66-81（selectionStart/End + body.slice 拼接 + requestAnimationFrame 焦点归还 + setSelectionRange——C78 光标落位同族手法）；pendingEditorCursor 消费 L182-192（clamp 进正文长度 + 一次性清除——C80 光标落位复用）；bodyRef L38；editorDraft 镜像 effect L54-56 / 卸载清理 L58-63（C75 脏裁决数据源零改动）；doSave L89 起（C43 标题变更检测先例）。
  ⑦ 搜索截断面实读：`search-service.ts` L144-148 search(q, limit = SEARCH_DEFAULT_LIMIT) → `index.query(trimmed).slice(0, limit)`——**静默截断实证**；`constants.ts` L48 SEARCH_DEFAULT_LIMIT = 50；`SearchBar.tsx` 323 行 doSearch（起点约 L66——**PRD §5-8 记 L76-99 沿用旧版行号，微偏登记**；parseSearchSyntax → hasOps 三族十字段（tags/types/phrases/empty×2/excludes/excludedTags/emptyExclude/tasks/emptyTask——批次 4 C64/C65 已扩）→ 无操作符直通 kb.search(trimmed) / 操作符三路径（emptyResult 空短路 / token 路径 filterHitsBySyntax(await kb.search(...)) / 纯操作符路径 buildOperatorHits 全量无截断）→ searchQuery 派生（textTokens 非空 → join，否则原串）→ recordQuery 原始串）；**`ItemList.tsx` 577 行搜索分支 L448 起（PRD §5-8 记「L169 搜索命中按 id 反查」为旧版行号——ItemList 批次 4 增长后微偏，搜索分支实读 L448+）**：header 行 L458-461「搜索「{searchQuery}」 · {visibleHits.length} 条命中」；visibleHits = filterHitsByAdvanced(searchHits, ...) L454（**高级过滤后计数——C76 截断披露触发口径取原始 searchHits.length（索引层截断口径），与 header 计数双口径如实登记**）；零结果计数/截断提示面零实证。
  ⑧ 历史面板实读（C74）：`HistoryPanel.tsx` 144 行——预览区头部仅「还原到此版本」按钮（L127-131）；本地 state entries/selectedFile/previewBody/previewFailed（L44-48）；selectEntry → kb.historyRead（L71-81）；restore → window.confirm → restoreFromHistory → 列表重拉（L84-95）；history:list 本地拉取失败静默空态（L51-60）；**grep「差异/对比/diff」零命中——零差异能力实证**；挂载面 = ViewerEditor L643 `{historyOpen && <HistoryPanel noteId={meta.id} />}`；`history-service.ts` 受保护实读（头注快照去重两规则 + 手动/批量/安全恒写入口 L183/L229——**C74 零改动红线确认**）。
  ⑨ Esc 层序与浮层现状实读：`shortcut-table.ts` 319 行头注完整终态序表（L40-53：… unsavedChanges → tagsManage（锁定 + 色板前置专检）→ renameConfirm（C43 锁定）→ tagColorPicker（非模态浮层组末）→ 焦点模式 → 编辑态 → 搜索态）+ closeTopLayer 实现 L55 起（关闭即止）；`App.tsx` 353 行 overlayOpen 名单 **17 项逐项复核通过**（renameConfirm/commandPalette/quickSwitcher/shortcutHelp/settings/syncPanel/linkCollector/videoSaver/exportDialog/tagDialogMode/templateDialog/advancedFilter/backupDialog/importDialog/lightboxSrc/unsavedChanges/tagManage——约 L195-215，PRD 记 L199-216 微偏登记）；unsavedChangesOpen 渲染分支 L343（C75 复用零新分支；**C73 MergeConfirmDialog = 本批唯一新渲染分支**）；浮层组件禁止自建 window Esc 监听共享约定延续。**测试计数（HEAD 实跑 grep）**：shortcuts.test 95 处 it(/test( 命中；ipc-contract.test 58 处（batch4 登记 57——差 1 枚为批次 4 增量后漂移，以 vitest 运行计数为准）。
  ⑩ 合并资产链实读（C73 核心）：`shared/ipc.ts` NoteRewriteRefs 频道 L79 + RenameRefsPayload L422 + KbApi.noteRewriteRefs L591；`core/rename-refs-service.ts` rewrite({ids, oldTitle, newTitle}) L44（**busy 单任务锁 ValidationError「已有引用同步任务进行中」/ mtime 乐观锁 readWithMtime 逐篇 fresh / replaced===0 计 skip 不中断 / 单条失败计 issues 中文不中断 / 快照合法触发 D1（body 变更 → historyHook 自动快照）/ 零侵入红线只改 body 链接字面**）；`core/note-service.ts` **delete L182-187（rename .md → .trash/<id>.md + notifyIndex——id 保留可原样还原）** / **snapshotToTrash L196-207（新 UUID + 标题追加「（label）」全角括号——注释明示「restore(id) 只认 .trash/<id>.md 文件名」**；C73 源篇通道定夺依据见 D7③）/ restore L210 起；`renderer/lib/delete-confirm.ts` countBulkTitleRefs L48 / buildBulkTrashConfirmText L70 / buildBulkTrashResultLine L81；`shared/wiki-refs.ts` scanWikiTitleRefs L129 / rewriteWikiTitleRefs L147（围栏/行内代码/`![[` 排除资产）；C69 渲染层串行编排先例（store L1395-1444）；**`RenameConfirmDialog.tsx` mask 族口径实证：L33 `modal-mask onClick={() => { if (!running) closeRenameConfirm(); }}` + L34 `modal onClick={(e) => e.stopPropagation()}`——C73 MergeConfirmDialog 同款（任务锁「执行中不关」mask 禁用 + 内嵌容器阻断）**。
  ⑪ 数据形态实锤（C73/C82 编排）：`shared/ipc.ts` NoteReadResult {note, mtimeMs} L229-232 + NoteUpdatePayload {id, patch: Note, baseMtimeMs} L235-239 + KbApi.noteCreate(note: Note) L580（**createBlankNote 载荷形态 = meta{id:''/type/title/tags/createdAt/updatedAt} + body + relativePath:'' + absolutePath:undefined——C82 副本载荷同构**）；`renderer/api/kb.ts` readNote L97-99 / updateNote(id, patch, baseMtimeMs) L101。
  ⑫ 模板资产实读（C80）：`renderer/lib/templates.ts` BUILTIN_TEMPLATES 三套常量（会议纪要/周报/读书笔记——含 {{date}}/{{time}}/{{cursor}} 占位）+ applyPlaceholders(body, ctx) L99（{{date}}/{{time}}/{{title}} 全局替换 + {{cursor}} 码点偏移移除 → TemplateDraft{body, cursorOffset}；{{title}} = 传入标题即模板名口径）+ localDateStamp/localTimeLabel；`core/template-service.ts` list()（文件名 zh-CN 升序 / 目录缺失空列表 / 坏文件跳过 / **list 携带 body（UNCLEAR-4 避免第三频道）**）；`TemplateDialog.tsx` 分组「内置」组先 + 自定义组（fuzzyRank 过滤——**C80 选项列表与查找序同源依据**）；`daily-note.ts`（dailyNoteTitle/pickDailyNote——C41 独立路径零触碰）。
  ⑬ 命令/操作行/副本现状实读（C82）：`commands.ts` 500 行 grep `id: '` 计 **33 复核通过**；动作形态先例（note.exportHtml：id/label/keywords/group:'动作'/when 守卫 `selected !== null && !editing`/run）；`ViewerEditor.tsx` 650 行操作行 **15 按钮实读**（大纲/链接/历史/命中预览/快照/焦点/⇗ 导出/导出 PDF/复制正文/在文件夹中显示/复制路径/编辑/锁定/删除/置顶——L429-515，PRD 记 L429-509 微偏登记；**C82「创建副本」落点 = 「编辑」之后「锁定」之前（PRD 倾向）——第 16 按钮拥挤度如实登记**）；store grep「duplicate/复制笔记」零命中——零副本能力实证；**动作表 33 断言联动面实锤：`bulk-pdf-plan.test.ts` L53-57 toHaveLength(33) + `shortcuts.test.ts` L1209/L1246 增量口径断言——C82 33→34 受控更新需三处联动登记**。
  ⑭ 设置对话框实读（C80/C81 落点）：`SettingsDialog.tsx` 773 行——form-row 行族约 20 行（form-label：知识库根目录 L292/媒体目录布局 L301/主题 L330/列表密度 L368/阅读字号 L408/思源地址 L464/Token L479/连接状态 L502/自动推送 L529/保护阈值 L545/传输方式 L596/HTTP 端口 L622/自启动 L634/状态 L647/目录占用 L662/媒体细分 L676/版本历史快照 L691/最近备份 L710/数据备份 L725/孤儿媒体 L733/客户端接入 L757）；**settings-divider 分隔 6 处（L326/404/444/460/592/658）——无显式分区标题结构（C81「分区标题命中」口径 S2 定夺依据，见 D8）**；modal-mask onClick=close + modal stopPropagation（L287-288 冒泡治理先例）；存储体检面板（sidebar-title L659）。
  ⑮ token 实读（C74 差异着色定夺依据）：`global.css` token 分区——`--ok`（L53）/`--ok-ring`（L54）+ `--danger` 族五枚（L48-52）在位；**暗色分区 `--ok`/`--ok-ring` 覆盖已存在（dark 区 --ok: #4cc47f）**——diff-add 绿系 / diff-del 红系零新增 token 可行定稿；tokens.test 实际落位 = `src/renderer/styles/__tests__/tokens.test.ts`（LEGACY_TOKENS 26 + NEW_TOKENS 清单——PRD 记「COLOR_TOKENS 名单」为泛称口径，实际变量名如实登记）；分区外零字面量静态检查（token 分区结束标记之外零 hex/rgba）继续生效。
  ⑯ history-service 受保护确认：头注「自动快照去重两规则（onBeforeOverwrite）」+ 手动/批量/安全恒写入口——C74 只读对照零触碰（history:read/history:list 既有频道语义零变更）。
  ⑰ 测试基建实读：73 测试文件分布 core 19 + bulk 3 + siyuan 5 + main 7（含 config-store.test.ts——**C79 writeWindowSegment 单测落点既有**）+ mcp 1 + renderer/components 2（tag-manage-dialog/item-list-lock-badge——**组件结构断言先例落位**）+ renderer/lib 25 + renderer/styles 1（tokens.test）+ shared 10（含 ipc-contract.test——推送频道名单 L21 + 频道值唯一性断言）；无 jsdom 基建（组件行为隔离手工覆盖，纯逻辑一律下沉可单测层）；store 编排直测经 shortcuts.test 传递 import 先例。
  ⑱ 主窗口与写缝时序：mainWindow 模块级变量 L35（closed 置 null）；createWindow 模块级函数（whenReady L313 调用——ConfigStore L253 先建，**C79 读缝 = 模块级 configStore 引用（mainWindow 同族模式）或 createWindow 参数化——S3 定夺，设计约束 = activate 重建路径（L328-330）同缝可达**）；**C75 close 拦截与 C79 bounds 末次写共享 window 'close' 事件——施工时序 T04 先行（bounds 末次写落定）→ T08 后置包裹（拦截裁决在末次写之后裁决放行）——迭代顺序论证**。

#### 1.2 总体方案与架构模式

批次 5 的十个特性沿用既有三层模式（渲染层「纯函数模块 lib/ + 组件 components/ + store 动作」；主进程「ipc-handlers 薄桥 + core 服务 + main 功能模块」；跨进程契约 shared/），按特性性质落位：

1. **C77 批量终态卡单面纪律（T01）**：store 两处发起点互清对方终态字段——bulkExportPdfSelected L1413 set 增 `bulkResult: null`（唯一必改点）+ startBulkRun L1305-1312 set 增 `pdfBatchResult: null`（对称卫生，单点收敛实证 §1.1-②）。**渲染序零变更、零文案零新 IPC 零新存储**。
2. **C76 搜索结果截断披露（T02）**：lib 纯函数（触发条件 + 文案组合）+ ItemList 搜索分支提示行（弱化色小字既有 hint 族）。路径态判定 = searchQuery 重解析（零新 store 字段——D2 定夺）；search-service/契约零触碰。
3. **C78 选区 URL 粘贴链接化（T03）**：lib 判定纯函数（四条件）+ MarkdownEditor onPaste 链接分支接线（媒体分支先行零回归）+ setSelectionRange 光标落位（insertAtCursor 同族手法）。
4. **C79 窗口尺寸记忆（T04）**：AppConfig 第九段 window（可选段——D4 定夺）+ main clampWindowBounds 纯函数 + createWindow 接线 + resize/move 防抖与 close 末次写 + **ConfigStore.writeWindowSegment 专用最小写方法**（D4——replace() 的 .bak 拷贝与 blocked 抛错不适配高频写）。渲染层零改动零新 IPC。
5. **C82 笔记副本（T05）**：uniqueCopyTitle 纯函数（全角括号「（复制）」递增）+ store 编排（note:create 复用 + 进编辑态）+ 命令面板动作 note.duplicate（33→34 受控更新三处联动 §1.1-⑬）+ ViewerEditor「创建副本」按钮双入口。
6. **C80 新建笔记默认模板（T06）**：AppConfig templates 段（可选段名字引用——D6 定夺）+ ConfigPatch.templates 扩展 + SettingsDialog「默认模板」行（template:list 拉取，TemplateDialog 先例）+ createBlankNote 接线（applyPlaceholders/pendingEditorCursor C04 资产零改动复用；默认「无」零回归；未命中回落空白静默）。
7. **C81 设置搜索（T07）**：lib 过滤纯函数（行 label 子串 + 分区元数据命中整分区——D8 定夺：既有结构无分区标题，引入匹配元数据常量表零 UI 变更）+ SettingsDialog 顶部搜索框 + 行条件渲染 + Esc 输入框内口径（零 window 级监听）。
8. **C75 退出路径草稿保护（T08）**：主进程 close 拦截（'close' 事件 preventDefault + isQuitting 重入标志 + 3s 握手超时默认放行）+ **IPC 频道对 window:closeRequest/window:closeResponse（本批唯一新增 IPC 面）** + 渲染层 isDraftDirty 裁决 + UnsavedChangesDialog 意图 'quit' 扩展（三按钮文案定稿；overlayOpen 名单 17 项零增量）+ 三意图编排（保存失败留应用/放弃清镜像/取消留态）。
9. **C74 历史快照差异对照（T09）**：lib/text-diff.ts 手写 LCS 行级纯函数 + HistoryPanel「与当前对比」/「收起对比」切换 + 差异视图（diff-add/diff-del 类名 + --ok/--danger token 族零新增 §1.1-⑮）+ 当前 body = store.notes 订阅。只读零写零新 IPC。
10. **C73 笔记合并（T10）**：同名拦截纯函数 + k 计数（scanWikiTitleRefs C68 族口径）+ **MergeConfirmDialog 新模态（四处同步 17→18 + mask 族口径 §1.1-⑩）** + BulkActionBar「合并」入口 + 渲染层串行编排（逐源 rewriteRefs → read → 追加分隔段 → delete，mergeRunning 单任务锁 finally 复位）+ 终态/失败文案纯函数。零新增 IPC 频道、零 BulkOperation 扩展。

架构模式总结：渲染层三层不变；主进程新增 window-bounds 纯函数模块 + ConfigStore 专用写方法 + close 拦截（main/index.ts 单文件域）；config 体系段级只增两新段（window 主进程专属段 / templates 渲染层驱动段——两条写入路径形态区分见 D4/D6）；shared 契约面最小演进（AppConfig 两段 + ConfigPatch 一段 + IPC 频道对 2 枚）；**本批新增 IPC 频道 = 仅 C75 频道对 2 枚**（C73 零新频道 = 既有通道组合；C79 渲染层零改动；C80 走 config:set 既有频道）；**新增浮层 = 仅 C73 MergeConfirmDialog 1 个**（overlayOpen 17→18；C75 复用既有 unsavedChanges 层名单零增量）；浮层组件禁止自建 window Esc 监听约定延续。

**模块关系图**（本批新增/触碰模块与既有体系的关系；`«新»` 为本批新增模块/函数，其余为修改）：

```mermaid
flowchart LR
    subgraph renderer["渲染层"]
        subgraph libs5["lib 纯函数模块（node 可单测）"]
            ST2["«新» search-truncation.ts<br/>buildTruncationNotice"]
            PL["«新» paste-link.ts<br/>buildSelectionLinkPaste"]
            NDT["«新» note-duplicate.ts<br/>uniqueCopyTitle"]
            TPL2["templates.ts（改：+findDefaultTemplate 查找序）"]
            SS2["«新» settings-search.ts<br/>SETTINGS_ROWS 元数据 + filterSettingsRows"]
            TD["«新» text-diff.ts<br/>lineDiff LCS"]
            MP["«新» merge-plan.ts<br/>findDuplicateMergeTitles + 文案/分隔组合"]
            DG["draft-guard.ts（零改动——isDraftDirty 复用）"]
            DC2["delete-confirm.ts（零改动——countBulkTitleRefs 复用）"]
        end
        subgraph comps5["components"]
            IL2["ItemList.tsx（改：搜索分支截断提示行）"]
            ME["MarkdownEditor.tsx（改：onPaste 链接分支）"]
            VE["ViewerEditor.tsx（改：创建副本按钮）"]
            SD3["SettingsDialog.tsx（改：默认模板行 + 搜索框/行可见性）"]
            HP["HistoryPanel.tsx（改：对比切换 + 差异视图）"]
            MCD["«新» MergeConfirmDialog.tsx"]
            BAB2["BulkActionBar.tsx（改：合并按钮）"]
            UCD["UnsavedChangesDialog.tsx（改：意图 quit 三按钮文案）"]
        end
        STORE5["store.ts（改：C77 互清 ×2 + C82 duplicateCurrentNote +<br/>C80 createBlankNote 接线 + C75 quit 意图与握手裁决 +<br/>C73 mergeSelectedNotes 串行编排 + mergeConfirm/mergeRunning 会话字段）"]
        APP2["App.tsx（改：overlayOpen 18 项 + MergeConfirmDialog 渲染分支 +<br/>window close 握手订阅接线）"]
        KB5["api/kb.ts（改：windowCloseRequest 订阅/应答白名单包装）"]
    end
    subgraph mainproc5["主进程"]
        IDX["main/index.ts（改：createWindow clamp + resize/move 防抖持久化 +<br/>close 拦截握手 + isQuitting + defaultConfig 新段注释）"]
        CS2["config-store.ts（改：normalizeConfig/mergeConfigPatch 两段增量 +<br/>«新» writeWindowSegment 专用写方法）"]
        WB["«新» window-bounds.ts<br/>clampWindowBounds"]
    end
    subgraph core5["core（本批零变更红线）"]
        NS2["note-service.ts（零改动——delete/snapshotToTrash/restore 语义复用）"]
        RRS["rename-refs-service.ts（零改动——rewrite 复用）"]
        HS["history-service.ts（受保护零触碰）"]
        TS["template-service.ts（零改动——list 复用）"]
        SY["siyuan/*（零 diff 默认）"]
    end
    subgraph shared5["shared（跨进程契约）"]
        TYT2["types.ts（改：AppConfig.window?/templates? + WindowBounds/TemplatesConfig——只增）"]
        IPC2["ipc.ts（改：«新» WindowCloseRequest/WindowCloseResponse 频道对 +<br/>KbApi 扩展 + ConfigPatch.templates?）"]
        PRE["preload/index.ts（改：频道对白名单订阅/应答）"]
    end
    ST2 --> IL2
    PL --> ME
    NDT --> STORE5
    TPL2 --> STORE5
    SS2 --> SD3
    TD --> HP
    MP --> STORE5
    DG --> STORE5
    DC2 --> STORE5
    STORE5 --> MCD
    STORE5 --> UCD
    APP2 --> MCD
    APP2 --> KB5
    KB5 --> PRE
    PRE --> IPC2
    IDX --> CS2
    IDX --> WB
    CS2 --> TYT2
    STORE5 -.note:rewriteRefs/read/update/delete 既有频道.-> NS2
    STORE5 -.note:rewriteRefs.-> RRS
```

#### 1.3 关键设计问题定夺（D1–D8）

**D1 C77 终态卡清场纪律定夺（T01——QA P3-2 转化，两处单点互清）**：

- **① PDF 方向清 bulkResult（PRD 唯一必改点）**：`bulkExportPdfSelected` L1413 store.set 增 `bulkResult: null`——旧批量汇总卡在 PDF 任务发起即清场（QA P3-2 原场景：渲染序 bulkResult 先于 pdfBatchResult L225/L227，旧卡滞留遮蔽 PDF 终态卡）。
- **② 批量方向清 pdfBatchResult（对称卫生）**：`startBulkRun` L1305-1312 发起 set 增 `pdfBatchResult: null`——**单点收敛实证**（trash/tag/restore/export 四操作全部经 startBulkRun 发起，§1.1-②）；该 set 已含 `bulkResult: null`（批量方向清场既有）——本增量补齐反向。取消路径/失败路径不动（清场发生在发起成功 set 时点，与 C67/C68 会话字段重置纪律同点同款）。
- **③ 渲染序零变更**：L200-252 三元序保持（清场后次序不敏感——渲染序调整备选案 = OQ5② 记录在案不施工）。dismissBulkResult/dismissPdfBatchResult 保留；撤销按钮面 C27 零变更；C67/C68 追加行消费面（BulkResultSummary L89-96）零变更。
- **④ 零文案零 IPC 零存储**：两字段均为既有会话态；互清不引入新状态。互斥矩阵单测钉死（PDF 发起清 bulkResult 且 pdfBatchResult 置位链零变化 / 批量发起清 pdfBatchResult / 正常单任务流关闭/撤销/追加行现状零回归）。

**D2 C76 截断披露路径态判定定夺（T02——零新 store 字段的保守替代）**：

- **判定口径**：`buildTruncationNotice(searchHits, searchQuery): string | null`（«新» lib/search-truncation.ts）——触发 = `searchHits.length ≥ SEARCH_DEFAULT_LIMIT(50)` ∧ **非纯操作符路径**。路径态判定 = `parseSearchSyntax(searchQuery)` 重解析：hasOps ∧ textTokens.length === 0 → 纯操作符路径（buildOperatorHits 全量无截断）→ null；其余（无操作符直通 / 混合查询 token 路径）→ 可截断 → 文案。
- **重解析正确性论证（零新 store 字段的依据）**：searchQuery 派生口径 = textTokens 非空 → token 串 join（重解析丢操作符上下文——但路径分类只需「是否经索引路径」：纯词串重解析必无操作符（操作符词不可能成为 textToken）→ 判定「可截断」正确）；纯操作符 → searchQuery = 原始串（重解析恢复 hasOps ∧ 空 textTokens → 抑制正确）；空短路查询 → hits = [] length 0 天然不触发。边界如实登记（UNCLEAR-1）。
- **备选记录**：store 会话态字段记录路径态（PRD 提示「store 渲染层会话态字段只增可行」）——需发起/退出/重搜三处生命周期重置纪律，字段面大于重解析方案；重解析方案零字段零生命周期，取之（若 S3 遇重解析边界不可达场景可切备选，改动面 = store 一字段 + doSearch 两分支置位）。
- **计数口径**：原始 searchHits.length（索引层截断面），非 header 的 visibleHits.length（高级过滤后——C28 叠加口径）；两者差异如实登记（UNCLEAR-2）。落点 = ItemList 搜索分支 list-header 之后、命中行之前（弱化色小字 .form-hint 族 + 新类 .search-trunc-hint——间距 token 纪律 §8）；文案定稿「已显示前 {n} 条结果，细化搜索词可更精确。」（n = SEARCH_DEFAULT_LIMIT 常量单一来源注入）；恰 50 条诚实登记（OQ4②——启发式无法区分「恰满/截断」，文案在该场景仍为有效建议）。

**D3 C78 链接化判定与接线定夺（T03——四条件纯函数 + 媒体分支后追加）**：

- **纯函数**：`buildSelectionLinkPaste(selection: string, clipText: string): string | null`（«新» lib/paste-link.ts）——四条件全满足：① selection.trim() 非空；② 单行（不含 \n——多行零干预）；③ clipText.trim() 匹配 `^https?://\S+$`（ftp/mailto/相对路径/普通文本零干预；URL 含空格零干预——\S+ 口径如实登记 UNCLEAR-6）；④ selection 不含 `[`、`]`、`(`、`)`（含则零干预——不猜语法意图）。返回 `[${sel.trim()}](${url.trim()})` 否则 null。
- **接线**：MarkdownEditor onPaste——媒体分支先行零回归（extractMedia 命中即 preventDefault 现状语义逐字不变）；媒体未命中 → `buildSelectionLinkPaste(el.value.slice(selectionStart, selectionEnd), e.clipboardData.getData('text'))` → 非 null：preventDefault + setBody(body.slice(0, start) + link + body.slice(end)) + requestAnimationFrame 焦点归还 + setSelectionRange(start + link.length)（insertAtCursor L66-81 同族手法）；null：零干预（默认粘贴行为现状）。
- **零写零 IPC**：草稿层行为——保存由用户 commitDraft 决策（既有通道）；思源零触碰（body 变更走既有链）。

**D4 C79 window 段形态与主进程写缝定夺（T04——本批 config 演进第一实例）**：

- **① 字段形态 = 可选段（OQ7② 倾向定稿）**：`window?: { x?: number; y?: number; width: number; height: number }`（AppConfig 第九段——types.ts 只增；x/y 可缺省回落屏幕默认位置）。**normalizeConfig 口径 = 段缺失或 width/height 非法 → 键整体省略（不补默认键）**——与 C33「必选补默认」族的语义差异如实登记：可选段以「键不存在」表达「无记录 → 1280×840 现状默认零回归」（defaultConfig() 零键增量，仅注释登记——「三处增量」纪律在可选段口径下 = types.ts + normalizeConfig + mergeConfigPatch 三处，defaultConfig 为注释零改动）。
- **② 主进程自主写缝 = «新» ConfigStore.writeWindowSegment(segment)（实读定夺——§1.1-④）**：既有唯一写路径 replace() 不适配高频窗口写——每次 writeConfig copy 主文件 → .bak（L342-348）会反复销毁「上一版配置备份」（损坏恢复语义被窗口写噪声破坏）且 blocked 时抛错（L406-408）。专用方法口径：blocked → false 静默；`this.raw = {...this.raw, window: segment}` + **`this.current` 同步更新（内存态与磁盘态一致纪律——后续渲染层驱动 replace() 时 `{...raw, ...config}` 展开不丢不旧）**；原子写（writeConfigText temp+rename 复用）；**无 .bak 拷贝**（窗口段非用户设置——上一版备份语义保留给真实设置变更）；失败静默 false（best-effort——C58 lastBackupAt 防御纪律同款）。单测落 config-store.test.ts（注入 ConfigFs 模拟失败/blocked）。
- **③ 段持久一致性**：writeConfig 的 `{...raw, ...config}` 展开下，raw.window 被后续设置保存天然保留（config 无 window 键时不覆盖）；writeWindowSegment 同步更新 current 消除陈旧覆盖。normalizeConfig 合法段校验（width/height 正整数；x/y 数值可缺省）防脏数据。
- **④ clampWindowBounds 纯函数**（«新» src/main/window-bounds.ts）：`clampWindowBounds(bounds: {x?, y?, width, height} | undefined, workArea: {x, y, width, height}, minWidth, minHeight): {x?, y?, width, height}`——workArea 交集钳制（超屏/负坐标/部分越界）+ width/height 下限（960/600）+ 坐标缺失回落（不传 x/y = Electron 默认居中——首启零回归）+ 非法值（NaN/非正）回落默认。全形态单测（正常值/超屏/负坐标/多屏 workArea/字段缺失/最小尺寸下限）。
- **⑤ 接线与持久化**：createWindow 读 configStore 引用（模块级引用——mainWindow 同族模式；activate 重建路径同缝可达 §1.1-⑱）→ clamp → BrowserWindow bounds；resize/move 事件防抖 **500ms**（OQ7④ 倾向定稿）合并写 + window 'close' 事件**末次写**（在 C75 拦截裁决之前——T04 先行时序 §1.1-⑱）；渲染层零改动零新 IPC；写失败静默。
- **⑥ 回滚兼容性论证**：回滚至 0.15.0 时 config.json 的 window 段 → 旧版 normalizeConfig 不识别该键（忽略）+ writeConfig raw 保留机制（`{...raw, ...config}` L323-324）在旧版任何设置保存时原样带回——**无数据兼容风险**（§7.1 承诺的设计期论证落地）。最大化/全屏态不记忆（P1 观察——bounds 恢复语义简单，OQ7⑥）。

**D5 C75 退出握手协议与拦截面定夺（T08——本批唯一新增 IPC 面，OQ3 批准性质在案）**：

- **① 拦截面 = window 'close' 事件单点**（§1.1-③ 实读：无自定义 Menu——X 按钮/Alt+F4/默认菜单退出/任务栏关闭四面统一走 'close'）：close 事件 → **C79 bounds 末次写先行（T04 已落定）** → 脏裁决握手 → isQuitting 重入标志放行。app.quit() 路径（window-all-closed → quit）下各窗口 'close' 同样触发——before-quit 清理链（vaultWatcher/mcpManager/syncManager/bulkManager）零变化。
- **② IPC 频道对（契约测试只增更新）**：`IPC.WindowCloseRequest = 'window:closeRequest'`（main→renderer 推送——webContents.send）+ `IPC.WindowCloseResponse = 'window:closeResponse'`（renderer→main invoke，payload {allow: boolean}）。preload 白名单扩展（订阅回调 + 应答方法——既有事件订阅模式同款）；ipc-contract.test 推送频道名单 +2 受控登记（频道值唯一性断言天然通过——命名不冲突）。
- **③ 渲染层裁决（同步分流）**：closeRequest 到达 → 若 quit 对话框已开（重复 close 事件）→ 忽略不重复应答；`isDraftDirty(editorBaseline, editorDraft)`（draft-guard 零改动复用）→ **净 → 即时应答 allow=true**；**脏 → 应答 allow=false（main 取消定时器，窗口保持）+ openUnsavedChanges({kind:'quit'})**。对话框终态：保存并退出 → commitDraft → saved → 应答 allow=true / failed → 应答 allow=false 留应用（状态栏既有错误消息）；放弃并退出 → 先清 editorDraft 镜像（解除守卫自锁 C39 口径）→ 应答 allow=true；取消/Esc → 应答 allow=false。
- **④ main 侧协议**：close 拦截 → preventDefault → send request + **3s 定时器**（OQ3④ 倾向定稿）→ 收 allow=true → `isQuitting = true` → `mainWindow.close()` 重入（close 事件二次触发 → isQuitting 守卫跳过 preventDefault 放行）；收 allow=false → 清定时器无动作；**超时（渲染层无响应极端场景）→ 清定时器 + isQuitting = true + close() 默认放行**（退出可用性优先；草稿丢失风险如实登记——**超时仅约束首段握手（同步裁决），对话框阶段用户驱动无超时**：脏路径首段应答恒为即时 allow=false，用户长时间不操作时窗口保持打开非死锁，取消即可恢复——登记 UNCLEAR-3）。
- **⑤ 意图扩展形态**：UnsavedPendingIntent 联合只增 `{ kind: 'quit' }`；UnsavedChangesDialog 按钮文案按意图映射（既有三意图文案逐字零回归；'quit' → [取消] [放弃并退出] [保存并退出]，btn-primary = 保存并退出——视觉序 C39 先例）；标题「有未保存的更改」/提示「当前笔记的修改尚未保存。」复用；executeIntent 增 quit 分支（走应答通道）；任务锁 busy 同款；**overlayOpen 名单 17 项零增量、closeTopLayer 零改动**（复用 unsavedChanges 层——框自身 Esc = 取消既有层语义延续 → 应答 allow=false）。
- **⑥ OQ3 批准性质处置**：交互步增类（静默丢弃 → 确认框）——按批次 1 OQ2/批次 2 OQ1/批次 4 OQ1 先例默认施工 + 用户复核窗口登记 + **T08 迭代范围隔离可回退**：否决回退路径 = main close 拦截单点 revert（含 isQuitting/定时器）+ IPC 频道对 2 枚删除（ipc.ts/preload/ipc-contract 联动）+ UnsavedPendingIntent 'quit' 分支回退 + 对话框文案映射回退——改动面集中于四处，迭代隔离零返工作面。

**D6 C80 默认模板查找序与占位符口径定夺（T06）**：

- **① 名字引用口径（OQ8① 定稿）**：`templates?: { defaultTemplate?: string }`（可选段——undefined/空串 = 无默认零回归；模板删除回落空白而非冻结旧内容）。normalizeConfig：非空 trim 字符串保留，否则省略键；mergeConfigPatch：`templates` 段字段合并（ConfigPatch.templates?: {defaultTemplate?}——渲染层经 config:set 既有频道驱动，SettingsDialog saveConfig 先例链路）；defaultConfig 零键（注释登记）。
- **② 查找序 = 内置优先、自定义次之（OQ8④ 定夺）**：BUILTIN_TEMPLATES 常量先查（name 精确匹配）→ 未命中查 kb.templateList() 自定义（name 精确匹配）——**TemplateDialog 分组序同源**（内置组先 + 自定义组后，§1.1-⑫）；两级均未命中（模板已删）→ 回落空白笔记 + 静默（OQ8③ 零错误噪音）。
- **③ {{title}} 口径（OQ8② 定稿）**：applyPlaceholders ctx.title = 新笔记初始标题「未命名笔记」（C04「{{title}} = 传入标题」语义在默认模板场景取实际初始标题诚实；用户重命名不回填——body 已渲染，登记）。
- **④ 编排接线**：createBlankNote 增量——config.templates?.defaultTemplate 非空 → 查找（②）→ 命中：`applyPlaceholders(template.body, {date: localDateStamp(now), time: localTimeLabel(now), title: '未命名笔记'})` → kb.createNote({...meta, body: draft.body}) → tryBeginEditing(id, {pendingEditorCursor: draft.cursorOffset})（**createNoteFromTemplate L1021-1045 先例同款链**）；未命中/无默认：现状字节级恒等（body ''）。**openDailyNote（C41）/快速收集（C44）/TemplateDialog 显式建模板路径零触碰**（Obsidian 1.16 边界口径同款）。自定义模板查找失败（templateList IPC 异常）→ 回落空白静默（UNCLEAR-9）。
- **⑤ 设置行**：SettingsDialog 新增「默认模板」form-row（form-label + select 控件族既有形态）——选项 = 「无」（''）+ 内置 3 套 + 自定义模板名（列表源 = template:list 对话框打开拉取——TemplateDialog 先例）；title 提示定稿「新建笔记将自动以此模板的内容起始（每日笔记与快速收集不受影响）」；变更即存即效免重启（config:set 链路）。

**D7 C73 笔记合并编排定夺（T10——本批最大改动，含冒泡面盘点）**：

- **① 入口与守卫**：BulkActionBar 普通视图「导出 PDF」（L185-192）之后同族追加「合并」按钮（.btn btn-sm；title 定稿「将所选笔记合并为首选中的笔记，源笔记移入回收站（可还原）」；disabled = `running || pdfBatchRunning || mergeRunning || selectedCount < 2`——PRD 口径逐字；回收站视图不接入）。命令面板零新增动作（动作表 33 维持断言——C69 同款口径）。
- **② 同名前置拦截**：`findDuplicateMergeTitles(titles: string[]): string[]`（«新» lib/merge-plan.ts）——所选集标题 trim 精确（C01 大小写敏感口径）重复检测（含目标与源、源与源互重）；命中 → 不进入确认框，状态栏定稿「无法合并：所选笔记中存在同名笔记。」零写。零重复 → 直通确认框。
- **③ 源篇通道定夺 = note:delete 简单移动（非 snapshotToTrash）**：delete（L182-187）= rename .md → .trash/<id>.md，**id 保留标题原样**——restore(id) 原样可还原、回收站行标题即原标题（用户辨识成本最低）；snapshotToTrash（L196-207）的新 UUID + 「（label）」标题追加为「清空回收站」批量场景设计（label 语义不匹配合并场景）。PRD「note:delete 源软删除（.trash/<id>.md + snapshotToTrash 既有通道可还原）」取 delete 分支落地（可还原性等价——登记偏差）。
- **④ k 计数与 refIds 口径（OQ1③ 定夺）**：确认框打开时 k = 逐源标题 scanWikiTitleRefs(活跃笔记, 源题) 命中集**并集去重 − 选中集自身**（C68 countBulkTitleRefs 族口径——目标笔记引用源笔记的改写计入执行不计入披露，诚实登记）；执行期逐源 rewriteRefs 的 ids = **处理该源前实时重扫 scanWikiTitleRefs(当前活跃笔记, 源题) 全命中集**——已处理源经 delete 离开活跃库天然排除（互引笔记引用归一）；目标篇体内对源的引用亦被改写（[[源]] → [[目标]] 自引用——诚实登记 UNCLEAR-5）；服务侧 replaced===0 计 skip 既有语义零改动。
- **⑤ 串行编排（C69 先例——零新增 IPC 频道、零 BulkOperation 扩展）**：确认 → 关框 → mergeRunning = true（store 会话字段——pdfBatchRunning 族形态；执行期按钮禁用 + finally 复位零锁残留）→ 逐源（选择序 bulkSelectedIds 顺序）：ⅰ note:rewriteRefs（④口径）→ ⅱ note:read fresh 读源 body（trim 空 → 跳过分隔追加仍移回收站——n 计数含之，OQ1④ 定稿）→ ⅲ 目标 body 追加分隔段（note:read fresh 目标 + body += `\n\n---\n\n## 来源：{源题}\n\n{源body}` + note:update mtime 乐观锁——NoteReadResult.mtimeMs 基准 §1.1-⑪）→ ⅳ note:delete 源。失败中断：状态栏定稿「合并失败：{reason}（已完成部分保留）」（reason = 既有中文错误消息原样）——已完成部分保留（C25 纪律：已移回收站源可还原、已改写笔记快照可还原）；finally：mergeRunning = false + refreshNotes + **bulkSelectedIds 清空（终态清选——源已离库，防陈旧选中；登记偏差/定夺）**；成功终态文案纯函数（k>0/k=0 两态定稿逐字）。无取消无进度（秒级单人规模——C40 UNCLEAR-7 先例同款登记）。
- **⑥ 冒泡面盘点结论（batch3 教训红线——设计期定稿）**：MergeConfirmDialog = **modal-mask + modal 家族组件模态**（RenameConfirmDialog §1.1-⑩ 同款）：mask onClick = 取消（任务锁 mergeRunning 期间不关——renameConfirm 同款守卫）；modal 容器 onClick stopPropagation（阻断内嵌冒泡）；**内嵌交互零枚**（内容为静态文本行 + 两按钮 [取消] [确认合并]——无下拉/色板/输入控件；按钮点击不触发 mask）；四处同步全套：overlayOpen 名单 17→18（mergeConfirmOpen/mergeConfirmPlan 状态）+ closeTopLayer 插入位 **renameConfirm 之后、tagColorPicker 之前**（确认框族相邻——PRD 建议位采纳；锁定语义「执行中不关」）+ shortcuts.test 断言增量 + App.tsx 渲染分支（L343 unsavedChanges 同区）。
- **⑦ 分隔格式（OQ1② 定稿——S2 行使终定夺权维持 PRD 案）**：「\n\n---\n\n## 来源：{源题}\n\n{源body}」——水平线 + 二级标题（OutlinePanel 大纲可导航协同）；与目标 body 既有同名标题共存 = 大纲重复标题呈现（既有行为非缺陷——登记）。
- **⑧ 快照与思源口径**：目标追加/引用改写 body 变更 → historyHook 自动快照合法触发（D1 语义——每篇可经历史面板还原）；源 delete = 移动语义（零 body 变更零快照——0.7.0 口径族）；引用改写/追加 → noteFingerprint 变化 → 下次同步按「本地改动」重推（C43 既有语义零破坏如实登记）；src/core/siyuan/ 零 diff。

**D8 C81 设置搜索行组织定夺（T07——无分区标题结构的落地形态）**：

- **① 现状约束（§1.1-⑭ 实读）**：SettingsDialog 行族为内联 JSX（form-row × ~20），divider 分隔 6 处但**无显式分区标题结构**——PRD「分区标题命中 → 该分区全部行保留（S2 依既有分区结构定夺标题字段）」在既有结构下无标题字段可取。
- **② 定夺 = 匹配元数据常量表（零 UI 变更）**：«新» lib/settings-search.ts 导出 `SETTINGS_ROWS: ReadonlyArray<{ id: string; label: string; section: string }>`（行 id + label 文本 + 所属语义分区名——分区名仅作匹配元数据**不渲染**：知识库与媒体/外观/阅读/思源同步/MCP 服务/存储体检/客户端接入）+ `filterSettingsRows(rows, query): Set<string>`（行 label 大小写不敏感子串命中 → 保留；query 命中任一分区名 → 该分区全部行保留；空 query → 全量）。
- **③ 过滤实现 = 条件渲染（OQ9② 倾向定稿）**：每 form-row 包一层 `{visible('行id') && …既有 JSX 原样…}`（机械包裹——行内容零改动）；divider 可见性 = 相邻可见行均隐藏时分隔线随之隐藏（规则登记——结构断言适配）；query 非空 ∧ 可见集空 → 空态行「没有匹配的设置项」（C16 空态族文案口径）；清空 → 全量恢复现状恒等。
- **④ Esc 口径（OQ9③ 定稿）**：搜索框 onKeyDown 组件级处理器（**非 window 级监听——共享约定合规**）：Escape ∧ 文本非空 → 清文本 + preventDefault + stopPropagation（不触达全局注册表）；文本空 → 不拦截（冒泡走既有 closeTopLayer settings 层现状语义）。搜索态零改变行控件行为（变更即存即效链路零变更）。
- **⑤ 搜索框落点**：modal-title「设置」之后、首个 form-row 之前（顶部行）；input.editor-input 族既有形态；占位符定稿「搜索设置…」；无防抖（单机规模）。
#### 1.4 C74 历史快照差异对照落地细节（T09）

（定夺见 D 系列与 §1.3 语境；本节落地细节）

- **LCS 纯函数**：`lineDiff(prevLines: string[], nextLines: string[]): DiffRow[]`（«新» src/renderer/lib/text-diff.ts）——`DiffRow = { kind: 'same' | 'add' | 'del'; text: string; prevIndex?: number; nextIndex?: number }`；prev = 快照 body 行、next = 当前 body 行；经典 DP 表 + 回溯（O(n·m)——数百行规模可接受，C42 注释同款；内存 O(n·m) 单人工具规模登记）；边界钉死：双空 → []、单空全 add/全 del、完全相同全 same、重复行 LCS 标准语义（保序子序列）。
- **面板交互**：HistoryPanel 本地 state 增 `diffMode: boolean`；预览区头部（L127-131）「还原到此版本」相邻同族追加「与当前对比」按钮；点击 → diffMode = true → 预览区切换为差异视图（**替代 ReactMarkdown 预览——面板内滚动区既有容器复用**）；再点（按钮文案切换定稿「收起对比」）→ diffMode = false 回只读预览现状；切换选中条目（selectEntry）→ diffMode 复位 false（基线随新快照重算——useMemo 依赖 selectedFile/previewBody/currentBody 天然达成）。
- **当前 body 数据源**：`useApp((s) => s.notes.find((n) => n.meta.id === noteId)?.body ?? '')`——watcher 实时订阅（§3.0-4）；**编辑态期间 currentBody = 最近保存 body（editorDraft 未提交面）**——快照 vs 已保存现状的对照语义如实登记（UNCLEAR-4）。
- **渲染与着色（零新增 token——§1.1-⑮ 实锤）**：差异行渲染 `<div className="diff-row diff-add">+ {text}</div>` / `diff-del` / 同文行原样（无 kind 类）；global.css 新类 .diff-row/.diff-add/.diff-del——着色全 token 引用：add 行 `color: var(--ok)` + 背景 `var(--ok-ring)`（软绿）；del 行 `color: var(--danger)` + 背景 `var(--danger-soft)`；暗色分区 --ok/--danger 覆盖已存在（零暗色新增面）；计数行定稿「与当前版本对比：新增 {n} 行 · 删除 {m} 行」（n=0 ∧ m=0 → 「与当前版本对比：无内容变化」）+ 图例行定稿「− 为快照有而当前无 · + 为当前新增（快照 → 当前）」。
- **零写零快照零新 IPC**：history:read 既有 + store.notes 内存 body；「还原到此版本」confirm 流零回归；面板非模态 z-index 45 族不入 overlayOpen 零层序改动；history:list 拉取链路零变更。

#### 1.5 零侵入与非回归策略

| 保护对象 | 策略 | 验证手段 |
|---|---|---|
| 笔记 `.md` 文件 | C73 = 用户动作驱动的既有写通道组合（rewriteRefs/update/delete——除用户动作外零附加写入）；C82 = note:create 用户动作驱动；C74/C78 零写；C75/C76/C77/C79/C81 零笔记触碰；C80 模板渲染内存态 | 特性操作前后非用户动作 `.md` 字节 hash 不变断言；C73/C82 断言口径 = 除用户动作外零附加写入 |
| prefs.json | **零新增字段零新增段维持**（本批新增持久面全部在 config——window/templates 两段；会话态字段 mergeConfirm/mergeRunning 等不落盘） | 既有 prefs 断言不改且通过；隔离 rig 走查 prefs.json 字节不变 |
| config | **段级只增**：window（T04 主进程专属）/templates（T06 渲染层驱动）两个新可选段；既有八段零变更；normalizeConfig 缺段省略键（首启/回滚零回归） | config-store.test 增量（新段缺省补默认语义/脏数据回落/回滚忽略）；既有 config 测试零弱化全绿 |
| 思源同步 | 零新增 custom-kb-* 属性零转换逻辑改动；C73 指纹变化重推 = C43 既有语义；`src/core/siyuan/` 零 diff 默认 | 单测同步记录文件不变断言沿用 + siyuan 族受保护测试全绿 + `git diff --stat src/core/siyuan/` 空断言 |
| history-service | **受保护零触碰**（C74 只读对照；C73 快照全走既有 historyHook 自动链） | 文件零 diff 走查 + 既有 history 测试全绿 |
| note-service/rename-refs-service/bulk-service | 零变更红线（C73 复用 delete/rewrite 语义零改动） | 受保护基线零弱化全绿 + 文件零 diff 走查 |
| 搜索索引层 | search-service/index/tokenizer/slice(0,50) 零触碰（C76 渲染层启发式） | search 既有测试不改且通过；三路径行为零回归断言 |
| 既有批量流 | startBulkRun/bulkExportPdfSelected 各增一行清场字段（D1）；渲染序三元序零变更；C67/C68 追加行消费面零变更 | 既有批量测试全绿 + 渲染序结构断言钉死 |
| 既有 Esc 层序/浮层 | **新增 1 层**（C73 mergeConfirm——四处同步全套）；C75 复用既有层名单零增量；C74/C81 零新浮层 | shortcuts.test 增量断言 + App.tsx 名单 18 项 + closeTopLayer 序结构断言 |
| 既有 token/动效 | **零新增 token 定稿**（C74 差异色复用 --ok/--danger 族——暗色覆盖已在）；零新增动效；reduced-motion 天然覆盖 | tokens.test 名单零增量 + 分区外零字面量检查通过 |
| 既有 IPC/preload | 新增频道仅 C75 频道对 2 枚（契约受控登记）；C73 零新频道（既有四频道组合）；C79 渲染层零改动 | ipc-contract.test 频道名单 +2 受控 + 频道值唯一性断言 |
| 命令面板动作表 | 33 → 34 受控更新（仅 C82 note.duplicate）；三处断言联动（bulk-pdf-plan.test L53-57 + shortcuts.test L1209/L1246——§1.1-⑬） | 动作表计数断言受控更新登记 |
| 既有测试基线 | 1530 例/73 文件不回归；受控例外预期仅四处逐一举证：ipc-contract 频道 +2（T08）/ bulk-pdf-plan+shortcuts 动作表 33→34（T05）/ overlayOpen+closeTopLayer 层序断言增量（T10）/ 新段 config 断言增量（T04/T06）——其余一律只增不改 | 每迭代 npm test 全量绿 + 例外清单入提交说明 |

#### 1.6 框架与库选型及理由

- **零新增依赖**（硬约束，package.json 零变化）：LCS/截断判定/链接化判定/标题递增/同名拦截/设置过滤全部手写纯函数（口径精确可控且可单测——text-diff/wiki-refs/templates 先例族成熟）；C75 = Electron 内置 BrowserWindow close 事件 + ipcMain/ipcRenderer 既有机制；C79 = Electron 窗口事件 + screen/workArea API（框架内置）；C78 = textarea 选区 API + JS 内置正则；差异着色/提示行/对话框 = 既有 token 体系 + CSS + React 条件渲染。
- 落位理由：渲染层专属纯函数进 `src/renderer/lib/`（search-truncation/paste-link/note-duplicate/settings-search/text-diff/merge-plan «新» 六枚 + templates 只增——node 可单测；lib 零 DOM 约定）；主进程纯函数进 `src/main/`（window-bounds «新»——clamp 可 node 单测）；ConfigStore 扩展留 config-store.ts 同模块（writeWindowSegment 私有方法域）；close 拦截留 main/index.ts（窗口生命周期域）；DOM 操作留组件层。
- 不复用 BulkManager 编排合并（渲染层 HTML/kb 装配依赖 + C69 先例同款定夺——D7⑤）；不扩 BulkOperation 联合（merge 非主进程 bulk 域——types/ipc 四文件耦合避免）；C75 不做草稿持久化（OQ3 备选不推荐——prefs 边界复杂）；C79 不走 replace() 写窗口段（.bak 语义破坏——D4②）；C76 不做契约对象化 total（双消费方契约面大——OQ4① 在案）；C80 不做内容快照口径（冻结语义混乱——OQ8① 在案）。

#### 1.7 测试设计（vitest，逐迭代成表；渲染层 DOM 交互无 jsdom 基建——组件行为以隔离手工验证覆盖为准，纯逻辑一律下沉可单测层；store 层会话态动作经 shortcuts.test 传递 import 先例可 node 直测）

| 迭代 / 文件 | 关键用例 |
|------|----------|
| T01 store 直测（编排面） | PDF 发起 → bulkResult 置 null 且 pdfBatchResult 置位链零变化；批量发起（trash/tag/restore/export 四操作抽查）→ pdfBatchResult 置 null；互不污染矩阵；取消/失败路径不清场现状 |
| T01 渲染序结构断言（源码级——components/__tests__ 先例手法） | BulkActionBar L200-252 三元序零变更钉死（running → pdfBatchRunning → bulkResult → pdfBatchResult → 按钮）；单任务锁互斥既有断言零回归 |
| T02 `lib/__tests__/search-truncation.test.ts`（新增） | 触发矩阵：49/50/51 × token 路径/混合路径/纯操作符路径/空短路 × 搜索模式态；文案 n 注入逐字；纯操作符 ≥50 零提示；空态零提示 |
| T02 ItemList 结构断言 | 提示行类名/文案双特征 + 落点位（list-header 后）源码级钉死；既有搜索测试零回归 |
| T03 `lib/__tests__/paste-link.test.ts`（新增） | http/https 触发；ftp/mailto/无协议/含空格文本零干预；选区空/纯空白/多行/含 []() 零干预；trim 边界；URL 尾部空白；拼接串形态逐字 |
| T03 MarkdownEditor 结构断言 | onPaste 分支顺序（媒体先/链接后）源码级钉死；既有编辑器测试零回归 |
| T04 `main/__tests__/window-bounds.test.ts`（新增） | clampWindowBounds 全形态（正常值/超屏/负坐标/多屏 workArea/字段缺失回落/最小尺寸下限/NaN 防御） |
| T04 `main/__tests__/config-store.test.ts`（增量） | normalizeConfig window 段（缺省省略键零回归/合法段透传/脏数据回落）；writeWindowSegment（raw+current 双更新/无 .bak 拷贝断言/blocked false/落盘失败静默 false——注入 ConfigFs）；mergeConfigPatch 保留 window 键；回滚兼容（旧版忽略 + raw 保留） |
| T05 `lib/__tests__/note-duplicate.test.ts`（新增） | uniqueCopyTitle 全形态（无冲突首选/冲突递增（复制 2）（复制 3）/序号边界/空集/大小写敏感精确/trim 口径） |
| T05 store 直测 + 动作表 | duplicateCurrentNote 编排（create 载荷字段断言——meta type/tags 复制/body 原样/空串口径；状态栏「已创建副本《X》。」；selectNote+编辑态置位）；**动作表 33→34 受控更新（bulk-pdf-plan.test L53-57 + shortcuts.test L1209/L1246 联动）**；note:create 既有测试零回归 |
| T06 `lib/__tests__/templates.test.ts`（增量） | findDefaultTemplate 查找序（内置命中/自定义命中/未命中回落 null/空名 null）；applyPlaceholders 既有单测零弱化；createBlankNote 编排 mock（默认应用 body 骨架+光标/无默认现状字节恒等/未命中回落/自定义查找失败回落） |
| T06 config-store.test 增量 | templates 段三处（normalizeConfig 空串省略/mergeConfigPatch 字段合并/defaultConfig 零键）；SettingsDialog 行结构断言（select 选项源/title 定稿文案） |
| T07 `lib/__tests__/settings-search.test.ts`（新增） | filterSettingsRows 全形态（label 命中/分区名命中整分区/大小写不敏感/多行混合/空查询全量/零命中空集）；SETTINGS_ROWS 元数据完整性断言（行 id 唯一/分区名清单钉死） |
| T07 SettingsDialog 结构断言 | 搜索框存在 + 占位符「搜索设置…」+ 空态文案「没有匹配的设置项」+ Esc 处理器组件级（非 window 级）源码级钉死；既有设置行为零回归 |
| T08 `shared/__tests__/ipc-contract.test.ts`（增量） | 频道对 2 枚受控登记（window:closeRequest 推送名单 + window:closeResponse invoke——频道值唯一性/命名正则天然断言） |
| T08 store 直测（意图编排） | quit 意图裁决（净 → allow 即时/脏 → 对话框 + allow=false/对话框已开重复请求忽略）；保存并退出三分支（saved → allow / failed → 留应用状态栏 / busy 锁）；放弃 → 清镜像 + allow；取消 → allow=false；既有 C39 三意图测试零回归 |
| T08 UnsavedChangesDialog 结构断言 | 'quit' 意图三按钮文案逐字 [取消][放弃并退出][保存并退出] + 既有三意图文案零变化 + btn-primary 视觉序 |
| T08 主进程 close 拦截 | Electron 生命周期面不可单测——**隔离手工验证项如实登记**（X/Alt+F4/默认菜单/任务栏四路径 + MCP 子进程回收链任务管理器核验） |
| T09 `lib/__tests__/text-diff.test.ts`（新增） | lineDiff 全形态（纯增/纯删/混合/单空/双空/完全相同/重复行歧义/LCS 保序正确性——子序列钉死/prevIndex/nextIndex 归属）；计数行文案组合（+0/−0/无变化） |
| T09 HistoryPanel 结构断言 | 「与当前对比」/「收起对比」按钮文案切换 + diff-add/diff-del 类名与前缀 +/− 双特征 + 计数行/图例行文案定稿 + 还原 confirm 流零变化——源码级手法 |
| T10 `lib/__tests__/merge-plan.test.ts`（新增） | findDuplicateMergeTitles（目标重复/源间重复/零重复/trim 口径/大小写敏感/空集）；分隔段组合（「\n\n---\n\n## 来源：{源题}\n\n{源body}」逐字）；终态文案（k>0/k=0/失败中断三态定稿）；同名拦截状态栏文案 |
| T10 store 直测（编排） | 串行序（逐源 rewrite→read→append→trash——mock kb 捕获调用序）；失败中断保留已完成 + mergeRunning finally 复位；空源跳过分隔仍移回收站；k 计数（并集去重 − 选中集/围栏排除联动/降级 0）；终态清选；note:rewriteRefs/update/delete 既有测试零回归 |
| T10 四处同步结构断言 | overlayOpen 名单 18 项 + closeTopLayer 序（mergeConfirm 在 renameConfirm 后 tagColorPicker 前）+ shortcuts.test 断言增量 + App.tsx 渲染分支——源码级先例手法；动作表 33 维持断言（零命令增量登记） |
| 既有回归（全批次） | note/bulk/search/config/templates/history/draft-guard/shortcuts/wiki-refs 全部测试不改且通过（受控例外四处逐一举证——§1.5 表）；渲染层无测试基建现状不破坏（新测试全部 node 可跑） |

#### 1.8 OQ 处置落位对照表（§6 十条 → 设计落点）

| OQ | 代理裁定建议（推进状态） | 设计落点 |
|----|------|------|
| OQ1 C73 合并语义（目标/分隔/改写/空源/同名） | 首选中/分隔定稿/全库改写/空源跳过仍移回收站/同名拦截——按建议推进 | D7（④refIds 实时重扫定夺 ⑤空源 n 含之 ⑦分隔维持；P1 面板化/预览克制不夹带） |
| OQ2 C74 差异形态与 token | 快照 vs 当前/行级 LCS/面板内切换/零新增 token 倾向——按建议推进 | §1.4 + D 系列（token 实锤零新增可达 §1.1-⑮；词级/互比 P1 观察） |
| OQ3 C75 退出保护（**需用户明示批准**） | 复用对话框意图扩展三按钮 + 超时 3s 默认放行——默认施工 + 复核窗口 | D5（④超时口径细化：仅首段握手/对话框阶段用户驱动；⑥否决回退路径 = 四处单点 revert） |
| OQ4 C76 实现面与文案 | 渲染层启发式/恰 50 诚实登记/文案定稿/落点 S2 定夺——按建议推进 | D2（落点 = ItemList list-header 后；路径态零新字段定夺） |
| OQ5 C77 清场策略 | 清场案 + 双向卫生 + 渲染序零变更——按建议推进 | D1（startBulkRun 单点收敛实证——对称卫生插入点钉死） |
| OQ6 C78 触发边界 | 四条件/正则口径/空选区零干预/媒体先行——按建议推进 | D3（含空格 URL 零干预如实登记） |
| OQ7 C79 存储位置与写缝 | config window 段/可选段倾向/写缝 S2 核实/防抖 500ms——按建议推进 | D4（写缝实读核实 = 无既有自主路径 → 专用方法定夺——.bak 语义论证） |
| OQ8 C80 默认模板口径 | 名字引用/{{title}} 初始标题/未命中静默/查找序 S2 定夺——按建议推进 | D6（查找序 = 内置优先自定义次之——TemplateDialog 同源定夺） |
| OQ9 C81 搜索口径 | label 匹配 + 分区命中整分区（标题字段 S2 定夺）/条件渲染倾向/Esc 口径——按建议推进 | D8（分区标题不存在 → 元数据常量表定夺——零 UI 变更） |
| OQ10 C82 副本入口与递增 | 双入口/全角括号递增/复制范围/编辑态进入——按建议推进 | §1.4 后文任务卡 T05（ViewerEditor 落点 = 编辑后锁定前；16 按钮拥挤度登记） |

**升级判定落实**：仅 OQ3 命中「需用户明示批准」判据——按批次 1 OQ2 先例代理批准推进 + 用户复核窗口 + T08 迭代范围隔离可回退；其余 9 条零暂停。

---

### 2. 文件清单

标注：`[新增]` / `[修改]`；方括号内为归属迭代。路径相对项目根。**全批不改**：`package.json`、`CHANGELOG.md`（批次末 release_plan 阶段统一）、`README.md`、`electron.vite.config.ts`、`tsconfig*.json`、`src/core/note-service.ts`（**C73 复用零改动**）、`src/core/rename-refs-service.ts`（**C73 复用零改动**）、`src/core/history-service.ts`（**受保护零触碰**）、`src/core/template-service.ts`（复用零改动）、`src/core/bulk/`（零触碰——C73 零 BulkOperation 扩展）、`src/core/siyuan/`（**零 diff 默认**）、`src/core/prefs-service.ts`（**prefs 零新增字段——零触碰**）、`src/core/search/`（search-service/index/tokenizer 零触碰——C76 渲染层启发式）、`src/mcp/`（零改动——14 工具维持）、`src/renderer/lib/draft-guard.ts`（isDraftDirty 复用零改动）、`src/renderer/lib/delete-confirm.ts`（countBulkTitleRefs 复用零改动）、`src/shared/wiki-refs.ts`（scanWikiTitleRefs/rewriteWikiTitleRefs 复用零改动）、`src/shared/constants.ts`（SEARCH_DEFAULT_LIMIT 已存在——零触碰）、`src/renderer/components/SearchBar.tsx`（doSearch 零改动——C76 重解析口径零接线）、`src/renderer/lib/shortcut-table.ts`（closeTopLayer **仅 T10 层序插入一处**，头注序表更新）——`src/renderer/components/BulkActionBar.tsx` 渲染序域（零触碰——仅 T10 按钮追加）。

```
knowledge-base/
└── src/
    ├── shared/
    │   ├── types.ts                     [修改][T04] AppConfig.window?（第九段——WindowBounds 接口只增）
    │   │                                          [修改][T06] AppConfig.templates? + TemplatesConfig（第十段——只增）
    │   ├── ipc.ts                       [修改][T06] ConfigPatch.templates?（字段合并补丁——只增）
    │   │                                          [修改][T08] «新» WindowCloseRequest/WindowCloseResponse 频道对 +
    │   │                                          WindowCloseResponsePayload + KbApi 扩展（本批唯一新增 IPC 面）
    │   └── __tests__/
    │       └── ipc-contract.test.ts     [修改][T08] 频道对 2 枚受控登记（推送名单 + invoke 覆盖 + 唯一性）
    ├── main/
    │   ├── index.ts                     [修改][T04] createWindow clamp 接线 + resize/move 防抖 + close 末次写 +
    │   │                                          defaultConfig 新段注释登记（零键增量）
    │   │                                          [修改][T08] close 拦截握手 + isQuitting 重入 + 3s 超时默认放行
    │   ├── config-store.ts              [修改][T04] normalizeConfig/mergeConfigPatch window 段 + writeWindowSegment «新»
    │   │                                          [修改][T06] normalizeConfig/mergeConfigPatch templates 段
    │   ├── window-bounds.ts             [新增][T04] clampWindowBounds 纯函数
    │   └── __tests__/
    │       ├── window-bounds.test.ts    [新增][T04]
    │       └── config-store.test.ts     [修改][T04][T06] 两段三处增量 + writeWindowSegment 用例
    ├── renderer/
    │   ├── App.tsx                      [修改][T08] window close 握手订阅接线（裁决编排）
    │   │                                          [修改][T10] overlayOpen 名单 17→18 + MergeConfirmDialog 渲染分支
    │   ├── api/
    │   │   └── kb.ts                    [修改][T08] windowCloseRequest 订阅/应答白名单包装（KbApi 扩展面）
    │   ├── state/
    │   │   └── store.ts                 [修改][T01] bulkExportPdfSelected L1413 清 bulkResult + startBulkRun 清 pdfBatchResult
    │   │                                          [修改][T05] duplicateCurrentNote 编排 + 状态栏文案
    │   │                                          [修改][T06] createBlankNote 默认模板接线
    │   │                                          [修改][T08] UnsavedPendingIntent 'quit' 只增 + 裁决/应答编排 + 会话字段
    │   │                                          [修改][T10] mergeSelectedNotes 串行编排 + mergeConfirm/mergeRunning 会话字段
    │   ├── lib/
    │   │   ├── search-truncation.ts     [新增][T02] buildTruncationNotice
    │   │   ├── paste-link.ts            [新增][T03] buildSelectionLinkPaste
    │   │   ├── note-duplicate.ts        [新增][T05] uniqueCopyTitle
    │   │   ├── templates.ts             [修改][T06] +findDefaultTemplate 查找序（applyPlaceholders 零改动复用）
    │   │   ├── settings-search.ts       [新增][T07] SETTINGS_ROWS 元数据 + filterSettingsRows
    │   │   ├── text-diff.ts             [新增][T09] lineDiff LCS + DiffRow
    │   │   ├── merge-plan.ts            [新增][T10] findDuplicateMergeTitles + 分隔段/终态文案组合
    │   │   └── __tests__/
    │   │       ├── search-truncation.test.ts [新增][T02]
    │   │       ├── paste-link.test.ts   [新增][T03]
    │   │       ├── note-duplicate.test.ts [新增][T05]
    │   │       ├── templates.test.ts    [修改][T06] 查找序用例增量（既有零弱化）
    │   │       ├── settings-search.test.ts [新增][T07]
    │   │       ├── text-diff.test.ts    [新增][T09]
    │   │       ├── merge-plan.test.ts   [新增][T10]
    │   │       └── （store 编排直测随 shortcuts.test 传递 import 先例——[修改][T01][T05][T06][T08][T10]）
    │   └── components/
    │       ├── ItemList.tsx             [修改][T02] 搜索分支截断提示行（list-header 后）
    │       ├── MarkdownEditor.tsx       [修改][T03] onPaste 链接分支 + 光标落位
    │       ├── ViewerEditor.tsx         [修改][T05] 「创建副本」按钮（编辑后锁定前）
    │       ├── SettingsDialog.tsx       [修改][T06] 「默认模板」行（select——template:list 拉取）
    │       │                                          [修改][T07] 顶部搜索框 + 行可见性条件渲染 + 空态行
    │       ├── HistoryPanel.tsx         [修改][T09] 对比切换按钮 + 差异视图 + 计数/图例行
    │       ├── UnsavedChangesDialog.tsx [修改][T08] 意图 'quit' 三按钮文案映射 + executeIntent quit 分支
    │       ├── MergeConfirmDialog.tsx   [新增][T10] 合并确认模态（mask 族口径 §1.1-⑩）
    │       ├── BulkActionBar.tsx        [修改][T10] 「合并」按钮（导出 PDF 后同族）
    │       └── __tests__/
    │           ├── bulk-action-bar.test.ts [新增][T01] 渲染序结构断言
    │           └── （ItemList/MarkdownEditor/SettingsDialog/HistoryPanel/MergeConfirmDialog/UnsavedChangesDialog
    │                结构断言——components/__tests__ 落位先例，S4 依 tag-manage-dialog.test 手法归置）
    ├── preload/
    │   └── index.ts                     [修改][T08] 频道对白名单订阅/应答（既有事件订阅模式同款）
    └── renderer/styles/
        └── global.css                   [修改][T09] .diff-row/.diff-add/.diff-del 类（全 token 引用零新增）
                                               [修改][T02][T07] 提示行/搜索框/空态行结构类（间距 token 纪律）
                                               [修改][T10] MergeConfirmDialog 复用 modal 族（预期零新增——源计划登记）
```

合计（去重）：**新增 7 个纯函数模块 + 6 个对应测试**（renderer/lib：search-truncation/paste-link/note-duplicate/settings-search/text-diff/merge-plan 六枚 + main/window-bounds 一枚；测试 6 新增 + templates/config-store/ipc-contract 等增量）+ **1 个新组件**（MergeConfirmDialog）；**修改约 24 个文件**（跨迭代文件按各迭代分别计入 §7 任务行）。零新增依赖；**新增 IPC 频道 2 枚（仅 C75 频道对——契约受控登记）**；新增快捷键 0 条；**新增 Esc 层 1 个（overlayOpen 17→18——仅 C73）**；命令面板动作 33→34 受控更新（仅 C82）；**新增 token 0 枚**（tokens.test 名单零增量——C74 差异色复用定稿）。
---

### 3. 数据结构与接口

> 类图（`«模块»` = 纯函数模块，`«组件»` = React 组件，`«类型»` = 跨层契约类型，`«服务»` = 主进程/类）。

```mermaid
classDiagram
    direction LR

    %% ========== 契约类型演进 ==========
    class AppConfig5 {
        <<类型 types.ts T04/T06 只增>>
        +string kbRoot / MediaLayout mediaLayout
        +McpConfig mcp / SiyuanConfig siyuan
        +ShortcutsConfig shortcuts / ReadingConfig reading / ThemeConfig theme / ListConfig list
        +WindowBounds window?（T04 第九段——可选）
        +TemplatesConfig templates?（T06 第十段——可选）
    }
    class WindowBounds {
        <<类型 T04 新增>>
        +number? x / number? y
        +number width / number height
    }
    class TemplatesConfig {
        <<类型 T06 新增>>
        +string? defaultTemplate（名字引用——undefined/空 = 无默认）
    }
    class ConfigPatch5 {
        <<类型 ipc.ts T06 只增>>
        +既有八段补丁字段
        +TemplatesConfig? templates（字段合并——window 不入 patch：主进程专属段）
    }
    class UnsavedPendingIntent5 {
        <<联合 store.ts T08 只增>>
        +select(targetId) / cancelEditing / delete
        +quit（T08 新增）
    }
    class WindowClosePayload5 {
        <<类型 ipc.ts T08 新增>>
        +boolean allow（renderer → main 应答）
    }

    %% ========== renderer lib 新模块 ==========
    class SearchTruncationModule {
        <<模块 lib/search-truncation.ts 新 T02>>
        +buildTruncationNotice(hits, query) string~null~
    }
    class PasteLinkModule {
        <<模块 lib/paste-link.ts 新 T03>>
        +buildSelectionLinkPaste(selection, clipText) string~null~
    }
    class NoteDuplicateModule {
        <<模块 lib/note-duplicate.ts 新 T05>>
        +uniqueCopyTitle(existingTitles, base) string
    }
    class TemplatesModule5 {
        <<模块 lib/templates.ts 改 T06>>
        +applyPlaceholders(body, ctx) TemplateDraft（零改动复用）
        +findDefaultTemplate(name, builtin, custom) TemplateDef~null~（新）
    }
    class SettingsSearchModule {
        <<模块 lib/settings-search.ts 新 T07>>
        +SETTINGS_ROWS ReadonlyArray~{id,label,section}~
        +filterSettingsRows(rows, query) Set~string~
    }
    class TextDiffModule {
        <<模块 lib/text-diff.ts 新 T09>>
        +lineDiff(prevLines, nextLines) DiffRow[]
    }
    class DiffRowT {
        <<类型 T09>>
        +'same'|'add'|'del' kind
        +string text
        +number? prevIndex / nextIndex
    }
    class MergePlanModule {
        <<模块 lib/merge-plan.ts 新 T10>>
        +findDuplicateMergeTitles(titles) string[]
        +buildSeparatorBlock(sourceTitle, sourceBody) string
        +buildMergeDoneText(n, targetTitle, k) string
        +buildMergeFailedText(reason) string
    }

    %% ========== 主进程 ==========
    class WindowBoundsModule {
        <<模块 main/window-bounds.ts 新 T04>>
        +clampWindowBounds(bounds~, workArea, minWidth, minHeight~) bounds
    }
    class ConfigStore5 {
        <<服务 main/config-store.ts 改 T04/T06>>
        +get() / replace()（零变更）
        +writeWindowSegment(segment) boolean（新——无 .bak/blocked 静默/失败静默）
        -normalizeConfig（+window 段）
        -mergeConfigPatch（+window 保留 +templates 合并）
    }
    class MainIndex5 {
        <<main/index.ts 改 T04/T08>>
        -createWindow（+clamp 接线 +resize/move 防抖 +close 末次写）
        -close 拦截（T08：preventDefault + 握手 + isQuitting + 3s 超时）
    }

    %% ========== 组件 ==========
    class MergeConfirmDialog5 {
        <<组件 新 T10——modal-mask + modal 族>>
        mask onClick = 取消（mergeRunning 锁定不关）
        modal stopPropagation
        +标题「合并笔记」/目标行/源笔记行/影响行（k>0|k=0）/快照行
        +[取消] [确认合并]（btn-primary）
    }
    class HistoryPanel5 {
        <<组件 改 T09>>
        -diffMode boolean（本地 state）
        +「与当前对比」/「收起对比」切换
        +差异视图（diff-add/diff-del + 计数行 + 图例行）
    }
    class UnsavedChangesDialog5 {
        <<组件 改 T08>>
        意图文案映射：quit → [取消][放弃并退出][保存并退出]
        executeIntent +quit 分支（应答通道）
    }

    %% ========== store 增量 ==========
    class AppStateSlice5 {
        <<store.ts 增量会话字段（全部不落盘）>>
        +boolean mergeRunning（T10）
        +MergeConfirmPlan mergeConfirm（T10——{targetId, targetTitle, sourceIds, sourceTitles, k}）
        +boolean quitHandshakePending（T08——对话框重复请求防重）
    }

    AppConfig5 o-- WindowBounds
    AppConfig5 o-- TemplatesConfig
    ConfigPatch5 ..> TemplatesConfig
    ConfigStore5 ..> AppConfig5
    MainIndex5 o-- ConfigStore5 : read window / writeWindowSegment
    MainIndex5 o-- WindowBoundsModule : clamp
    TextDiffModule ..> DiffRowT
    HistoryPanel5 o-- TextDiffModule : 差异计算
    HistoryPanel5 ..> AppConfig5 : 当前 body = store.notes 订阅
    SettingsSearchModule ..> SettingsSearchModule : 元数据自供
    MergeConfirmDialog5 ..> AppStateSlice5 : plan 消费
    UnsavedChangesDialog5 o-- UnsavedPendingIntent5
    AppStateSlice5 o-- UnsavedPendingIntent5
```

关键接口补充说明：

- `buildTruncationNotice(searchHits, searchQuery): string | null`——触发 = `searchHits.length ≥ SEARCH_DEFAULT_LIMIT` ∧ 非纯操作符路径（`parseSearchSyntax(searchQuery)` 重解析：hasOps ∧ textTokens 空 → 抑制）；n 常量注入单一来源；纯函数零副作用。
- `buildSelectionLinkPaste(selection, clipText): string | null`——四条件（trim 非空/单行/http(s) `^https?://\S+$`/不含 `[]()`）；返回 `[sel](url)` 双 trim 拼接串。
- `uniqueCopyTitle(existingTitles: string[], base: string): string`——首选 `base + "（复制）"`（全角括号——snapshotToTrash「（label）」文化一致）；冲突递增 `（复制 2）`…；大小写敏感精确匹配（C01 口径）；空集首选即得。
- `findDefaultTemplate(name, builtin: readonly TemplateDef[], custom: TemplateEntry[]): TemplateDef | null`——内置先查（name 精确）→ 自定义次之 → 未命中 null（回落空白静默——编排层语义）。
- `filterSettingsRows(rows, query): Set<string>`——空 query → 全量 id 集；label 大小写不敏感子串命中保留；query 命中分区名 → 该分区全部行保留。
- `lineDiff(prevLines, nextLines): DiffRow[]`——LCS DP + 回溯；保序子序列钉死；重复行标准语义。
- `clampWindowBounds(bounds | undefined, workArea, minWidth, minHeight)`——workArea 交集钳制 + 下限 + 坐标缺失回落 + 非法值防御；undefined/非法 → 调用侧现状默认（1280×840）。
- `ConfigStore.writeWindowSegment(segment: WindowBounds): boolean`——blocked → false；raw+current 双更新（内存态与磁盘态一致纪律）；原子写无 .bak；失败静默 false；node 可单测（ConfigFs 注入）。
- `MergeConfirmPlan`（store 会话类型，T10）= `{ targetId: string; targetTitle: string; sourceIds: string[]; sourceTitles: string[]; refCount: number }`——确认框渲染数据源（首选/源集/k 计数）；mergeSelectedNotes 消费；执行终态清空。
- `mergeSelectedNotes(): Promise<void>` 编排语义（D7⑤）——守卫（selectedCount < 2 / mergeRunning / bulkProgress / pdfBatchRunning → 拒绝）→ 同名拦截（命中 → 状态栏定稿零写）→ 打开确认框（plan 置位）→ 确认 → 关框 → mergeRunning = true → 逐源串行（rewrite → read → append → delete）→ finally 复位 + 清选 + refreshNotes → 终态文案。调用方经 run() 包裹。
- C75 渲染层裁决编排（App.tsx 订阅接线 + store 动作）：closeRequest → 对话框已开（quitHandshakePending）忽略；isDraftDirty → 净 → `kb.windowCloseRespond({allow: true})`；脏 → 应答 false + openUnsavedChanges({kind:'quit'}) + pending 置位；对话框终态 → 应答（saved/放弃 → true；failed/取消 → false）+ pending 复位。
- store 新增会话字段全部沿用既有惯例：不落盘 + 初值 + 重置纪律注释登记（pdfBatchRunning/lastBulkUndo 先例族）；**prefs 零触碰维持**。

---

### 4. 程序调用流程

> 关键特性时序（任务指令下限三条：①C73 合并串行编排 ②C75 退出握手 ③C79 窗口记忆持久化；增补 ④C74 差异对照链——T01/T02/T03/T05/T06/T07/T08 对话框面/T10 对话框为局部增量/纯函数消费/既有链路直达，以 §7 完成判定与隔离手工覆盖）。

**时序一：C73 笔记合并（BulkActionBar 入口 → 同名拦截 → 确认框 → 串行编排四通道 → 终态）**

```mermaid
sequenceDiagram
    participant U as 用户
    participant BA as BulkActionBar(「合并」按钮——导出 PDF 后同族)
    participant S as store(mergeSelectedNotes)
    participant MP as lib/merge-plan(findDuplicateMergeTitles)
    participant WR as scanWikiTitleRefs(shared/wiki-refs 零改动)
    participant DLG as MergeConfirmDialog(新模态——四处同步 18)
    participant RRS as note:rewriteRefs(rename-refs-service 零改动)
    participant NS as note:read/update/delete(note-service 零改动)

    U->>BA: 勾选 ≥2 篇（普通视图非回收站）→ 点「合并」
    BA->>S: mergeSelectedNotes()（run() 包裹；disabled 口径 running||pdfBatchRunning||mergeRunning||selectedCount<2）
    S->>MP: findDuplicateMergeTitles(所选集标题 trim 精确——大小写敏感 C01 口径)
    alt 存在同名（含目标与源/源与源互重）
        MP-->>S: 冲突清单 → 状态栏「无法合并：所选笔记中存在同名笔记。」零写 return
    else 零重复
        S->>WR: 逐源标题 scanWikiTitleRefs(活跃笔记) → 命中并集去重 − 选中集自身 = k
        S->>S: mergeConfirm = {targetId: bulkSelectedIds[0]（首选中——Set 插入序）,<br/>sourceIds/sourceTitles（选择序）, refCount: k} 置位 → 打开确认框
        Note over DLG: 「合并笔记」/「将所选笔记合并入《T》（首选中的笔记）。」/<br/>「源笔记（{n} 篇）：《S1》《S2》…」/影响行 k>0|k=0 两态/<br/>「源笔记将移入回收站（可逐条还原）；正文变更将自动生成版本快照。」
        U->>DLG: [取消]（mask 点击同款——mergeRunning 锁定不关）→ 关框零写；或 [确认合并]
        DLG->>S: 关框 → mergeRunning = true → 关框后串行循环（逐源选择序）
        loop 逐源 i（渲染层串行——C69 先例；零新增 IPC 频道零 BulkOperation 扩展）
            S->>WR: 实时重扫 scanWikiTitleRefs(当前活跃笔记, 源题)——已处理源经 delete 离库天然排除
            S->>RRS: note:rewriteRefs({ids: 命中集, oldTitle: 源题, newTitle: 目标题})<br/>（busy 锁/乐观锁/replaced===0 计 skip——服务语义零改动）
            S->>NS: note:read(源id) fresh body——trim 空 → 跳过分隔追加仍移回收站（n 计数含之）
            alt body 非空
                S->>NS: note:read(目标id) fresh → body += 「\n\n---\n\n## 来源：{源题}\n\n{源body}」→<br/>note:update({id, patch, baseMtimeMs: mtimeMs})（乐观锁既有通道；historyHook 自动快照合法触发）
            end
            S->>NS: note:delete(源id)——rename .trash/<id>.md（id 保留标题原样——可原样还原 D7③）
            alt 任一通道失败
                NS-->>S: 异常捕获 → 状态栏「合并失败：{reason}（已完成部分保留）」中断（C25 纪律——<br/>已移回收站源可还原/已改写笔记快照可还原）
            end
        end
        S->>S: finally：mergeRunning = false + bulkSelectedIds 清空 + refreshNotes →<br/>终态「合并完成：{n} 篇源笔记已合并入《T》并移入回收站（可还原）；{k} 篇笔记的引用已同步改写。」<br/>（k=0 →「…（可还原）。」）
    end
    Note over U,NS: 冒泡面盘点（D7⑥）：mask 取消 + modal stopPropagation + 内嵌交互零枚 + 四处同步（overlayOpen 18/<br/>closeTopLayer renameConfirm 后插入/shortcuts.test/App.tsx 分支）；动作表 33 维持；思源零 diff；<br/>分支来源断言五组：拦截/合并、k>0/k=0、成功/失败、空源跳过/正常追加、取消/确认零写
```

**时序二：C75 退出握手（close 拦截 → IPC 频道对 → 意图扩展对话框 → 三意图编排）**

```mermaid
sequenceDiagram
    participant U as 用户(X/Alt+F4/默认菜单/任务栏——'close' 统一口径)
    participant BW as mainWindow('close' 事件——main/index.ts)
    participant CS as ConfigStore(T04 bounds 末次写先行)
    participant PR as preload(window:closeRequest 订阅)
    participant S as store(裁决编排——isDraftDirty 复用零改动)
    participant DLG as UnsavedChangesDialog(意图 'quit'——名单 17 项零增量)
    participant CD as commitDraft(既有通道 L809)

    U->>BW: 关闭窗口（四面统一）
    BW->>BW: isQuitting？→ 是：放行（preventDefault 跳过）；否：preventDefault
    BW->>CS: T04 末次写 window bounds（best-effort 静默）
    BW->>PR: webContents.send(window:closeRequest) + 启动 3s 定时器
    alt 渲染层净态（isDraftDirty = false / 非编辑态）
        PR->>S: closeRequest 到达
        S->>BW: window:closeResponse({allow: true})（即时）
        BW->>BW: 收 allow → isQuitting = true → close() 重入放行 → window-all-closed →<br/>app.quit → before-quit 清理链零回归（vaultWatcher/mcpManager/syncManager/bulkManager）
    else 脏态且对话框未开
        PR->>S: closeRequest 到达
        S->>DLG: 应答 {allow: false}（main 清定时器——窗口保持）+ openUnsavedChanges({kind:'quit'})<br/>+ quitHandshakePending = true
        Note over DLG: 「有未保存的更改」/「当前笔记的修改尚未保存。」/<br/>[取消] [放弃并退出] [保存并退出]（btn-primary——文案按意图映射；既有三意图逐字零回归）
        alt 保存并退出
            DLG->>CD: commitDraft(editorDraft)（mtime 乐观锁既有通道）
            alt saved → 应答 {allow: true} → main isQuitting → close() 放行退出（重开变更在）
            else failed → 应答 {allow: false}——留应用留编辑态（状态栏既有错误消息 C39 口径同款）
        else 放弃并退出
            DLG->>DLG: 清 editorDraft 镜像（解除守卫自锁 C39 口径）→ 应答 {allow: true} → 退出（重开无变更）
        else 取消 / 框自身 Esc（closeTopLayer unsavedChanges 层既有语义）
            DLG->>DLG: 应答 {allow: false}——留编辑态零动作
        end
    else 对话框已开（重复 close 事件）
        PR->>S: quitHandshakePending → 忽略不重复应答（窗口保持——用户驱动）
    end
    Note over BW,S: 超时口径：3s 定时器仅约束首段握手（渲染层无响应极端场景 → isQuitting 放行——退出可用性优先，<br/>草稿丢失风险如实登记 OQ3④）；对话框阶段用户驱动无超时（取消即恢复非死锁）；<br/>主进程生命周期面 = 隔离手工验证项（四路径 + MCP 子进程回收任务管理器核验）；<br/>分支来源断言五组：脏/净、保存成功/失败、放弃/取消、Alt+F4 与 X 同口径
```

**时序三：C79 窗口尺寸记忆（createWindow 读缝 → clamp → 事件防抖/末次写 → ConfigStore 专用写方法）**

```mermaid
sequenceDiagram
    participant AP as app.whenReady(main/index.ts)
    participant CS as ConfigStore(L253 实例化)
    participant CW as createWindow(T04 接线)
    participant WB as lib clampWindowBounds(«新» window-bounds.ts)
    participant BW as BrowserWindow(1280×840 默认)
    participant FS as config.json(userData)

    AP->>CS: new ConfigStore(userData, defaultConfig())——window 段缺省 = 键省略（normalizeConfig 口径）
    AP->>CW: createWindow()（模块级 configStore 引用——mainWindow 同族模式；activate 重建路径同缝）
    CW->>CS: get().window → WindowBounds | undefined
    CW->>WB: clampWindowBounds(bounds, screen workArea, 960, 600)
    alt 无记录/非法值
        WB-->>CW: 现状默认（1280×840 不传 x/y = Electron 默认居中——首启零回归）
    else 有记录
        WB-->>CW: 钳制后 bounds（workArea 交集/下限/坐标缺失回落）
    end
    CW->>BW: new BrowserWindow({...clamp 结果})
    Note over BW: resize/move 事件挂载
    loop 用户调整窗口
        BW->>BW: resize/move → 防抖 500ms 合并 → CS.writeWindowSegment({x,y,width,height})
        CS->>FS: raw+current 双更新 + 原子写（temp+rename）——无 .bak 拷贝/失败静默 blocked 静默
    end
    U->>BW: 关闭窗口 → 'close' → 末次写（T04 先行——C75 T08 后置包裹拦截裁决在末次写之后）
    Note over CS,FS: 回滚兼容：旧版 normalizeConfig 忽略 window 键 + writeConfig `{...raw, ...config}` raw 保留——<br/>0.15.0 读取/保存零破坏；渲染层零改动零新 IPC；分支来源断言四组：<br/>首启默认/常规恢复/钳制/最小尺寸下限——以窗口 bounds 终态断言
```

**时序四（增补）：C74 历史快照差异对照（选中快照 → LCS → 差异视图切换 → 收起/基线重算）**

```mermaid
sequenceDiagram
    participant U as 用户
    participant HP as HistoryPanel(本地 state)
    participant KB as kb.historyRead(history:read 既有——零新 IPC)
    participant ST as store.notes(watcher 实时订阅)
    participant TD as lib/text-diff lineDiff(«新» LCS)

    U->>HP: 选中快照条目 → selectEntry → kb.historyRead(noteId, file) → previewBody（既有链路）
    U->>HP: 点「与当前对比」→ diffMode = true
    HP->>ST: currentBody = notes.find(id === noteId)?.body ?? ''（保存态 body——编辑态期间 = 最近保存）
    HP->>TD: lineDiff(previewBody.split('\n'), currentBody.split('\n'))
    TD-->>HP: DiffRow[]（same/add/del——prev/next 索引归属；保序 LCS）
    Note over HP: 差异视图替代 ReactMarkdown 预览（面板滚动区既有容器）：<br/>计数行「与当前版本对比：新增 {n} 行 · 删除 {m} 行」（0/0 → 「无内容变化」）+<br/>图例行「− 为快照有而当前无 · + 为当前新增（快照 → 当前）」+<br/>行渲染 diff-add（--ok/--ok-ring）/diff-del（--danger/--danger-soft）/同文原样——零新增 token
    alt 再点「收起对比」
        U->>HP: diffMode = false → 回只读预览现状（ReactMarkdown 链路零变化）
    else 切换选中条目
        U->>HP: selectEntry → diffMode 复位 false（基线随新快照重算——useMemo 依赖天然达成）
    end
    Note over U,TD: 零写入零快照触发（history:read + 内存 body）；「还原到此版本」confirm 流零回归；<br/>非模态面板不入 overlayOpen 零层序改动；history-service 受保护零 diff；<br/>分支来源断言四组：有/无变化文案逐字、add/del/same 类名+前缀双特征、视图切换态、还原互不干扰
```

---

### 5. Anything UNCLEAR（含所做假设与默认口径）

以下各条均已按「最贴近 PRD 裁定 + 最小实现」做出假设并落入上文设计；主理人若推翻任一条，改动面已在条目内注明（批次 1–4 §5 同款格式）。

1. **C76 searchQuery 重解析的路径态边界**：混合查询派生串 = token join（重解析必判「可截断」——正确）；纯操作符 = 原串（正确抑制）；假设：token 词不可能重解析出操作符形态（操作符词在 parseSearchSyntax 已被消费）。若 S3 发现边界反例（理论面极低）：切备选 = store 会话字段记录路径态（doSearch 两分支置位 + 退出重置——改动面一处字段三处接线）。
2. **C76 披露计数 = 原始 searchHits.length vs header 的 visibleHits.length（高级过滤后）**：假设取原始值（索引层截断口径——披露「库中命中被截断」语义）。若要求与 header 计数一致（过滤后口径）：条件改传 visibleHits.length 一处（但过滤后 <50 时截断事实仍在——诚实性下降，不推荐）。
3. **C75 超时默认放行的草稿丢失风险**：仅首段握手（渲染层无响应）场景 3s 放行——脏草稿丢失（极端：渲染进程假死）。假设：退出可用性优先（PRD OQ3④ 定稿口径）。若要求超时会话保留：需渲染层心跳机制（复杂度不成比例，不推荐）；否决整特性回退路径 = D5⑥ 四处单点 revert。
4. **C74 编辑态期间 currentBody = 最近保存 body**：editorDraft 未提交面不参与对照。假设：「快照 vs 已保存现状」语义可接受（面板打开时通常非编辑态；watcher 实时性覆盖外部变更）。若要求含草稿：currentBody 取 editorDraft?.body ?? notes body 一处（草稿语义边界需再定义——登记观察）。
5. **C73 目标篇自引用改写**：目标 body 内对源笔记的 [[源]] 引用在执行中被改写为 [[目标]]（自链接）。假设：可接受（链接不断语义成立；自引用在链接面板/图谱呈现为自环——既有面板同款口径）。若要求目标篇豁免改写：rewriteRefs ids 排除 targetId 一处（但目标篇内 [[源]] 链接将成未解析——诚实性下降）。
6. **C78 URL 含空格零干预**：`^https?://\S+$` 口径——含空格 URL（编码前形态）不触发链接化。假设：可接受（OQ6② 定稿正则；%20 编码 URL 正常触发）。若要求宽松：正则调整一处（误触面扩大——不推荐）。
7. **C79 最大化态不记忆**：仅 bounds 记忆（最大化窗口关闭时 bounds = 最大化尺寸——重开为最大化尺寸的普通窗口）。假设：语义简单可接受（OQ7⑥ 倾向）。若要求 isMaximized 记忆：Electron maximize/restore 事件 + 段字段增量（config 段字段只增——可行但语义分支多，P1 观察）。
8. **C81 分区元数据为匹配专用不渲染**：SETTINGS_ROWS 分区名不出现于 UI（既有结构无分区标题——不新造 UI）。假设：「分区标题命中」验收口径经元数据达成（用户输入「阅读」→ 阅读分区行保留——行为符合验收意图）。若要求 UI 显式分区标题：信息架构改动域外（设置面重排范围外清单）。
9. **C80 自定义模板查找 IPC 失败回落**：template:list 异常 → 回落空白笔记静默。假设：可接受（低频边缘 + 零错误噪音文化）。若要求状态栏轻提示：编排一处分支（文案需定稿——PRD 未给，暂不夹带）。
10. **C73 分隔标题与既有标题共存**：目标 body 已含「## 来源：X」同名标题时追加重复标题（大纲重复呈现）。假设：既有行为非缺陷（Markdown 无标题唯一性约束）；去重改写为范围外清单。
11. **C77 清场时点 = 发起成功 set**：取消目录对话框/守卫拒绝不清场（no-op 语义）。假设：可接受（清场与新任务绑定——「新任务发起 = 旧终态卡关闭」定稿口径字面成立：任务未发起不触发）。
12. **C82 副本编辑态进入 = 标题态**：tryBeginEditing 后光标默认（正文起始）；正文尾/标题全选列 P1。假设：现状口径可接受（PRD P1 倾向「标题态即现状」）。
13. **测试基线分列计数口径**：开工实跑 1530 例/73 文件；PRD §5 部分行号（SearchBar L76-99/ItemList L169）沿用旧版有偏移（§1.1-⑦ 登记）——以 HEAD 实读与实跑为准。假设：微偏为批次 4 增量致行号漂移非事实分歧。若 S3 遇结构性不符：登记实际数为准（零返工面）。
14. **字符图标与视觉裁量**（C73 对话框行距/源笔记清单全列 vs 滚动——PRD「全列或滚动呈现 S2 定夺」：**取全列 + modal 内滚动区既有 overflow 语义**（选中集规模单人克制，无虚拟列表需求）；C74 差异行内边距；C76 提示行间距；C81 搜索框布局）：零资源原则与既有 token 内微调（历批 UNCLEAR 先例同款）；类名/文案为稳定标识。

---
## Part B：任务分解

### 6. 依赖包清单

```
（无新增——package.json dependencies / devDependencies 零变化）

复用既有能力：
- React 18 + useSyncExternalStore：store 与组件（既有）
- Electron 33 内置能力（非 npm 依赖）：BrowserWindow close/resize/move 事件与 screen workArea（C79/C75）/
  webContents.send + ipcMain/ipcRenderer（C75 频道对——既有机制）
- 既有 IPC 通道（C73 零新频道组合）：note:rewriteRefs（C43）/ note:read（NoteReadResult.mtimeMs）/
  note:update（mtime 乐观锁）/ note:delete（软删除）；C80 config:set（templates 段扩展）/
  template:list（TemplateDialog 先例）；C82 note:create；C74 history:read/history:list
- shared 纯函数资产：wiki-refs（scanWikiTitleRefs/rewriteWikiTitleRefs 零改动——C73 k 计数与改写）/
  search-syntax（parseSearchSyntax 零改动——C76 重解析）/ constants（SEARCH_DEFAULT_LIMIT 单一来源）
- renderer lib 资产：draft-guard（isDraftDirty 零改动——C75 裁决）/ delete-confirm（countBulkTitleRefs
  口径参照零改动——C73）/ templates（applyPlaceholders/BUILTIN_TEMPLATES/localDateStamp/localTimeLabel
  零改动复用——C80；查找序只增）/ shortcut-table（closeTopLayer——仅 T10 层序插入一处）
- core 资产（零改动复用）：rename-refs-service.rewrite / note-service.delete+read+update /
  template-service.list / history-service（受保护只读面）
- Node fs/path：C79 原子写复用 config-store 既有 writeConfigText；os/Electron screen：workArea
- vitest：全量测试（基线 1530 例 / 73 文件——开工实跑核验）；TypeScript tsc --noEmit 门槛

手写/零依赖替代方案（零依赖原则）：
- 行级差异：手写 LCS DP + 回溯纯函数（text-diff），不引 diff 库（jsdiff 等一律拒绝——零依赖红线）
- 截断/链接化/标题递增/同名拦截/设置过滤：JS 内置字符串与集合运算（Set/Map/正则/includes/slice）
- 合并编排：渲染层 async 串行循环（C69 先例），不引队列库/worker 池
- 退出握手：Electron 内置事件 + 既有 IPC 机制，不引第三方进程管理库
- 差异着色/提示行/对话框：既有 token 体系 + CSS + React 条件渲染，不引 UI 库
```

### 7. 任务列表（按依赖排序，共 10 个 = 10 个迭代 = 10 次提交 · 用户裁定突破 5 任务上限）

| Task ID | 名称 | 迭代（特性） | 文件数 | Dependencies | Priority | 预估规模 |
|---------|------|:--:|:--:|--------------|----------|------|
| T01 | C77 批量终态卡单面纪律：两处发起点互清 + 渲染序零变更钉死 | 1 | 2-3 | 无 | P2 | S（~60 行增量） |
| T02 | C76 搜索截断披露：提示条件纯函数 + ItemList 提示行 | 2 | 3 | 无（与 T01 开篇双小步） | P1 | S（~120 行增量） |
| T03 | C78 选区 URL 粘贴链接化：判定纯函数 + onPaste 接线 | 3 | 3 | 无 | P2 | S（~130 行增量） |
| T04 | C79 窗口尺寸记忆：window 段 + clamp + 写缝 + 防抖/末次写 | 4 | 6 | 无（主进程域独立面） | P1 | S-M（~280 行增量） |
| T05 | C82 笔记副本：uniqueCopyTitle + note:create 编排 + 双入口 | 5 | 6 | 无（创建域先行——T06 相邻） | P2 | S（~220 行增量） |
| T06 | C80 新建笔记默认模板：templates 段 + 设置行 + createBlankNote 接线 | 6 | 7 | T04（同 config 文件不同段错峰）/ T05（store 创建面相邻） | P1 | S-M（~300 行增量） |
| T07 | C81 设置搜索：过滤纯函数 + 搜索框 + 行可见性 | 7 | 3 | T06（同 SettingsDialog 组件相邻错峰——行与搜索框两面） | P2 | S-M（~260 行增量） |
| T08 | C75 退出路径草稿保护：close 拦截 + IPC 频道对 + 意图 'quit' 扩展 | 8 | 8 | T04（close 事件上 T04 末次写先行） | P0 | M（~380 行增量） |
| T09 | C74 历史快照差异对照：LCS 纯函数 + HistoryPanel 差异视图 | 9 | 4 | 无（最大视图改动后置） | P0 | M（~360 行增量） |
| T10 | C73 笔记合并：拦截/计数纯函数 + MergeConfirmDialog + 串行编排 | 10 | 9 | T01（BulkActionBar/store 批量面首尾错峰）/ T08（对话框族面相邻） | P0 | M（~520 行增量） |

**任务依赖图**：

```mermaid
graph LR
    BASE["v0.15.0 基线 bac6896（1530 例测试 · token 分区 · Esc 层序 17 项 ·<br/>C43/C68/C69 合并资产链 · C04 模板资产 · C39 草稿保护资产在位）"]
    BASE -.QA P3-2 移交/store 批量面.-> T01["T01 C77 终态卡纪律（迭代1）"]
    BASE -.search-service 截断面/ItemList.-> T02["T02 C76 截断披露（迭代2）"]
    BASE -.MarkdownEditor onPaste.-> T03["T03 C78 粘贴链接化（迭代3）"]
    BASE -.ConfigStore/main index.-> T04["T04 C79 窗口记忆（迭代4）"]
    BASE -.note:create/命令面板/操作行.-> T05["T05 C82 笔记副本（迭代5）"]
    T04 -.config 文件同域错峰.-> T06["T06 C80 默认模板（迭代6）"]
    T05 -.store 创建面相邻.-> T06
    T06 -.SettingsDialog 同组件错峰.-> T07["T07 C81 设置搜索（迭代7）"]
    T04 -.close 事件末次写先行.-> T08["T08 C75 退出保护（迭代8·OQ3 复核窗口）"]
    BASE -.HistoryPanel/history:read.-> T09["T09 C74 差异对照（迭代9）"]
    T01 -.BulkActionBar/store 首尾错峰.-> T10["T10 C73 笔记合并（迭代10·置末兜底）"]
    T08 -.对话框族面相邻.-> T10
    T02 -.T01/T02 开篇双小步.-> T01
    T09 -.最大视图改动后置.-> T10
```

依赖说明：**硬依赖零条**——十任务对基线均为惯例复用（虚线：store/lib/组件模式、token 分区、Esc 层序机制、C43/C68/C69/C04/C39 资产）。软依赖六条为施工顺序考量非代码等待：**T04 → T06**（config 文件同域不同段——三处增量纪律错峰，全量回归覆盖）；**T05 → T06**（store 创建面相邻——createBlankNote 与 duplicateCurrentNote 函数隔离错峰）；**T06 → T07**（SettingsDialog 同组件相邻——默认模板行与搜索框两面错峰）；**T04 → T08**（close 事件上 T04 bounds 末次写先行落定，T08 拦截裁决后置包裹）；**T01 → T10 / T08 → T10**（BulkActionBar/store 批量面与对话框族面首尾错峰——T01 清场纪律先落定，中间八迭代全量回归覆盖两触点）。共享追加面（store.ts 各迭代独立函数区/会话字段区、SettingsDialog 行两次、config-store 两段、global.css 类两次）均为纯追加式共存，提交顺序串行（迭代顺序）即无冲突。每任务文件数均 ≥2（最小 T01 = 2-3——单点卫生低风险速赢，规模下限如实登记不拆凑）。无「项目基础设施」任务——零新增依赖、零配置工程演进（批次 1–4 先例同款）。用户裁定 10 任务突破技能默认 5 任务上限，以裁定为准。

---

**T01 · C77 批量终态卡单面纪律（迭代 1 · QA P3-2 转化 · 最小改动开篇）**

- 新增：无；修改：`src/renderer/state/store.ts`（bulkExportPdfSelected L1413 set 增 `bulkResult: null` + startBulkRun L1305-1312 set 增 `pdfBatchResult: null`——D1 两点各一行）、store 编排直测（shortcuts.test 传递 import 先例面）、BulkActionBar 渲染序结构断言测试（components/__tests__ 落位——tag-manage-dialog.test 手法）。
- 目标：终态卡单面纪律——新任务发起 = 旧终态卡关闭（双向互清）；渲染序零变更；QA P3-2 闭环提交说明登记（P1 项：QA 移交处置证据——§7.4 收官核验项）。
- 关键接口/状态：两字段既有会话态；单点收敛（startBulkRun 四操作全经——§1.1-② 实证）。
- 验收标准（可测口径）：store 编排断言（互清矩阵/零污染/取消路径不清场现状）；渲染序结构断言（三元序零变更钉死）；单任务锁互斥既有断言零回归；typecheck + 全量测试绿。**隔离手工（rig 可驱动）**：QA P3-2 原场景复现（旧 bulk 汇总未关 → 发起批量 PDF → 终态卡直接呈现 PDF 卡）；反方向（旧 PDF 卡未关 → 发起批量任务 → 新终态卡）；正常单任务流零回归（关闭/撤销/C67·C68 追加行现状）。
- 测试策略：store 编排直测 + 结构断言全可单测；卡片呈现为隔离手工（rig 走查）。
- **分支来源口径**：旧卡清场/新卡呈现/零互污染以 store 字段终态 + 呈现卡片归属断言（禁止仅凭「有结果卡」跨分支通过）。
- 预估规模：S（~60 行增量）。

**T02 · C76 搜索结果截断披露（迭代 2 · 开篇双小步之二）**

- 新增：`src/renderer/lib/search-truncation.ts`、`src/renderer/lib/__tests__/search-truncation.test.ts`；修改：`src/renderer/components/ItemList.tsx`（搜索分支 list-header 后提示行）、ItemList 结构断言测试（或随 T01 结构断言文件归置——S4 落位定夺）。
- 目标：命中 ≥50 ∧ 非纯操作符路径 → 提示行「已显示前 {n} 条结果，细化搜索词可更精确。」；纯操作符/空态/<50/非搜索模式零提示；search-service/契约零触碰；弱化色小字 .form-hint 族 + .search-trunc-hint 结构类（间距 token 纪律）。
- 关键接口/状态：buildTruncationNotice 纯函数（D2 重解析口径——零新 store 字段）；SEARCH_DEFAULT_LIMIT 常量单一来源。
- 验收标准（可测口径）：条件矩阵单测（49/50/51 × token/混合/纯操作符/空短路 × 搜索态）；文案 n 注入逐字；结构断言（类名+文案双特征+落点）；既有搜索测试零回归；typecheck + 全量测试绿。**隔离手工（rig 可驱动）**：≥50 篇高频词种子宽查询提示行逐字；<50 零提示；纯操作符（tag:）≥50 命中零提示；空态零提示；非搜索模式零提示。
- 测试策略：纯函数全可单测；提示行呈现为隔离手工。
- **分支来源口径**：提示显示/不显示/操作符抑制以查询形态 + 提示行存在性（.search-trunc-hint 类特征）区分断言。
- 预估规模：S（~120 行增量）。

**T03 · C78 选区 URL 粘贴链接化（迭代 3）**

- 新增：`src/renderer/lib/paste-link.ts`、`src/renderer/lib/__tests__/paste-link.test.ts`；修改：`src/renderer/components/MarkdownEditor.tsx`（onPaste 链接分支——媒体分支后追加 + setSelectionRange 光标落位）、编辑器结构断言（onPaste 分支顺序）。
- 目标：四条件全满足 → preventDefault + `[sel](url)` 替换选区 + 光标落链接后；任一不满足零干预（默认粘贴现状）；媒体粘贴分支先行零回归；零写零 IPC 零文案。
- 关键接口/状态：buildSelectionLinkPaste 纯函数（D3）；insertAtCursor 同族手法（rAF 焦点归还）。
- 验收标准（可测口径）：纯函数全形态单测（http/https 触发/ftp/mailto/无协议/含空格零干预/选区空/纯空白/多行/含 []() /trim 边界/URL 尾部空白）；分支顺序结构断言；既有编辑器测试零回归；typecheck + 全量测试绿。**隔离手工（装后实机走查面为主——粘贴实机 PRD §7.3-9 归并；隔离 udd 可先行）**：选区+URL 粘贴 → 链接串 + 光标位；非 URL/多行/含括号/空选区零干预；媒体粘贴（图片/音视频）零回归文案逐字；保存后落盘正确。
- 测试策略：纯函数全可单测；粘贴交互为隔离手工面。
- **分支来源口径**：干预/零干预以 body 字节级断言区分（零新文案 = 无状态栏面特征）；媒体分支与链接分支以粘贴内容形态区分。
- 预估规模：S（~130 行增量）。

**T04 · C79 窗口尺寸记忆（迭代 4 · 主进程域独立面）**

- 新增：`src/main/window-bounds.ts`、`src/main/__tests__/window-bounds.test.ts`；修改：`src/shared/types.ts`（AppConfig.window? + WindowBounds）、`src/main/config-store.ts`（normalizeConfig/mergeConfigPatch window 段 + writeWindowSegment «新»）、`src/main/__tests__/config-store.test.ts`、`src/main/index.ts`（createWindow clamp + 防抖 500ms + close 末次写 + defaultConfig 注释）。
- 目标：config window 段只增（可选段——缺省 = 首启 1280×840 现状默认零回归）；clamp 防御（多屏断开/DPI/最小尺寸）；防抖 + close 末次写双保险；写失败/blocked 静默 best-effort；渲染层零改动零新 IPC；回滚兼容（旧版忽略 + raw 保留——D4⑥）。
- 关键接口/状态：clampWindowBounds 纯函数；writeWindowSegment（raw+current 双更新/无 .bak/静默失败——D4②）；模块级 configStore 引用（activate 重建同缝）。
- 验收标准（可测口径）：clamp 全形态单测；normalizeConfig/mergeConfigPatch/writeWindowSegment 单测（含无 .bak 拷贝断言/回滚兼容）；持久化编排 mock（防抖合并/末次写/失败静默）；typecheck + 全量测试绿。**隔离手工（装后实机走查面——多屏/DPI PRD §7.3-9；隔离 udd 常规面可先行）**：调整大小/拖动 → 退出重开还原；首启（无记录）1280×840；多屏断开钳制主屏；最小尺寸下限；config.json window 段落盘正确。
- 测试策略：clamp/normalize/写方法全可单测（注入 ConfigFs）；真实窗口行为为隔离手工面。
- **分支来源口径**：首启默认/常规恢复/钳制/下限以窗口 bounds 终态断言区分归属。
- 预估规模：S-M（~280 行增量）。

**T05 · C82 笔记副本（迭代 5 · 创建域先行）**

- 新增：`src/renderer/lib/note-duplicate.ts`、`src/renderer/lib/__tests__/note-duplicate.test.ts`；修改：`src/renderer/state/store.ts`（duplicateCurrentNote 编排）、`src/renderer/lib/commands.ts`（note.duplicate 动作 33→34）、`src/renderer/components/ViewerEditor.tsx`（「创建副本」按钮——编辑后锁定前）、`src/renderer/lib/__tests__/bulk-pdf-plan.test.ts` + `shortcuts.test.ts`（动作表计数受控更新联动两处）、store 编排直测。
- 目标：uniqueCopyTitle（全角括号「（复制）」递增——大小写敏感）；note:create 复用（meta type/tags 复制/body 原样/媒体引用相对路径库级有效/createdAt·updatedAt 空串既有口径）；refreshNotes → selectNote → tryBeginEditing（编辑态即刻可改名）；状态栏「已创建副本《{t}》。」；双入口（命令面板 when 守卫 note.exportHtml 族同款 + 操作行按钮）；置顶/最近不自动加入（prefs 零触碰）。
- 关键接口/状态：uniqueCopyTitle 纯函数；duplicateCurrentNote 编排；动作表 33→34 受控（三处断言联动——§1.1-⑬）。
- 验收标准（可测口径）：纯函数全形态单测；编排 mock 单测（create 载荷字段/文案/编辑态置位）；动作表 34 计数断言受控登记；note:create 既有测试零回归；typecheck + 全量测试绿。**隔离手工（rig 可驱动）**：标题「X」种子 → 副本《X（复制）》/冲突《X（复制 2）》逐字；body/tags/type 复制完整；状态栏文案；进编辑态可即改名（C43 零引用直通）；双入口触达一致。
- 测试策略：纯函数与编排（mock kb）全可单测；呈现为隔离手工。
- **分支来源口径**：首选/递增分支以新笔记标题逐字断言；状态栏与「已还原」族以《》书名号特征区分；编辑态与阅读态以标题可改性区分。
- 预估规模：S（~220 行增量）。

**T06 · C80 新建笔记默认模板（迭代 6 · config 第二实例）**

- 新增：无；修改：`src/shared/types.ts`（TemplatesConfig + AppConfig.templates?）、`src/shared/ipc.ts`（ConfigPatch.templates?）、`src/main/config-store.ts`（两段增量）、`src/main/__tests__/config-store.test.ts`、`src/renderer/lib/templates.ts`（+findDefaultTemplate）、`src/renderer/lib/__tests__/templates.test.ts`、`src/renderer/state/store.ts`（createBlankNote 接线）、`src/renderer/components/SettingsDialog.tsx`（默认模板行）、SettingsDialog 结构断言、store 编排直测。
- 目标：templates 段只增（名字引用——默认「无」零回归字节级恒等）；查找序内置优先自定义次之（TemplateDialog 同源）；applyPlaceholders 复用（{{date}}/{{time}} 本地时区、{{title}} =「未命名笔记」、{{cursor}} → pendingEditorCursor）；未命中回落空白静默；openDailyNote/快速收集/TemplateDialog 显式路径零触碰；设置行 select（template:list 对话框打开拉取）+ title 定稿 + 即存即效。
- 关键接口/状态：findDefaultTemplate 纯函数；createBlankNote 增量（config 读取 + 查找 + 渲染 + tryBeginEditing extraPatch——createNoteFromTemplate 先例链）；ConfigPatch.templates 字段合并。
- 验收标准（可测口径）：查找纯函数单测（内置/自定义/未命中/空名）；applyPlaceholders 既有单测零弱化；编排 mock（默认应用骨架+光标/无默认恒等/未命中回落/IPC 失败回落）；config 三处增量断言；typecheck + 全量测试绿。**隔离手工（rig 可驱动——自定义模板种子 .kbmeta/templates/）**：设默认模板 → 新建笔记 body 骨架起始 + 光标落位；设「无」→ 现状空白恒等；删自定义模板 → 回落空白零噪音；每日笔记/快速收集/TemplateDialog 显式路径不受影响。
- 测试策略：纯函数与编排全可单测；设置行交互为隔离手工。
- **分支来源口径**：应用/无默认/未命中回落以 body 字节 + 设置行状态特征区分；每日笔记独立路径以标题日期格式特征区分。
- 预估规模：S-M（~300 行增量）。

**T07 · C81 设置搜索（迭代 7 · 与 T06 同组件错峰）**

- 新增：`src/renderer/lib/settings-search.ts`、`src/renderer/lib/__tests__/settings-search.test.ts`；修改：`src/renderer/components/SettingsDialog.tsx`（顶部搜索框 + 行可见性条件渲染 + 空态行 + Esc 处理器）、SettingsDialog 结构断言、global.css（搜索框/空态结构类——间距 token）。
- 目标：搜索框（占位「搜索设置…」）输入即过滤（无防抖）；行 label 子串 + 分区元数据命中整分区（D8）；零命中空态「没有匹配的设置项」；清空全量恢复；Esc 非空清文本（组件级处理器零 window 监听）；行控件行为零变更。
- 关键接口/状态：SETTINGS_ROWS 元数据表（行 id 唯一 + 分区名清单钉死）；filterSettingsRows 纯函数；divider 可见性规则（UNCLEAR/§1.3-D8③）。
- 验收标准（可测口径）：过滤纯函数全形态单测；元数据完整性断言；结构断言（搜索框/占位符/空态文案/Esc 处理器）；既有设置行为零回归断言（各分区控件变更即存即效链路）；typecheck + 全量测试绿。**隔离手工（装后实机走查面——交互 PRD §7.3-9；隔离 udd 可先行）**：关键词命中过滤；分区命中整分区保留；零命中空态逐字；清空全量恢复；各分区控件行为不变。
- 测试策略：纯函数与元数据全可单测；输入交互为隔离手工。
- **分支来源口径**：命中/分区命中/空态/清空以可见行数 + 空态文案断言区分归属。
- 预估规模：S-M（~260 行增量）。

**T08 · C75 退出路径草稿保护（迭代 8 · 本批唯一新增 IPC 面 · OQ3 复核窗口）**

- 新增：无（IPC 载荷类型入 shared/ipc.ts 既有域）；修改：`src/shared/ipc.ts`（频道对 2 枚 + payload + KbApi）、`src/shared/__tests__/ipc-contract.test.ts`（受控登记）、`src/preload/index.ts`（白名单订阅/应答）、`src/main/index.ts`（close 拦截 + isQuitting + 3s 超时——D5④）、`src/renderer/App.tsx`（握手订阅接线）、`src/renderer/state/store.ts`（'quit' 意图 + 裁决编排 + quitHandshakePending）、`src/renderer/components/UnsavedChangesDialog.tsx`（文案映射 + executeIntent quit 分支）、UnsavedChangesDialog 结构断言、store 直测。
- 目标：脏草稿关窗三按钮确认（保存并退出/放弃并退出/取消）；净态直退零回归；保存失败留应用；放弃清镜像；对话框已开重复 close 忽略；超时默认放行（仅首段握手）；before-quit 清理链零回归；overlayOpen 名单 17 项零增量。
- 关键接口/状态：D5 全协议（频道对/裁决分流/重入标志/超时口径）；draft-guard isDraftDirty 零改动复用；commitDraft 既有通道。
- 验收标准（可测口径）：意图编排单测（净/脏分流/重复忽略/三分支 mock commitDraft/镜像清除/锁语义）；IPC 契约断言（频道对 +2 受控）；对话框结构断言（quit 文案逐字 + 既有三意图零变化）；既有 C39 测试零回归；**主进程 close 拦截为 Electron 生命周期面不可单测——隔离手工验证项如实登记**；typecheck + 全量测试绿。**隔离手工（装后实机走查面——四路径 PRD §7.3-9；隔离 udd 手工可先行）**：脏草稿 X/Alt+F4/默认菜单关闭 → 三按钮文案逐字；保存并退出 → 重开变更在；放弃 → 重开无变更；取消 → 留编辑态；净态直退零弹窗；MCP 子进程回收链核验（任务管理器）。
- 测试策略：裁决编排（mock kb/commitDraft/store 直测）与契约全可单测；主进程生命周期为隔离手工面。
- **分支来源口径**：五分支——①脏弹窗/净直退（对话框存在性）；②保存成功（重开变更在）/失败（留应用+状态栏）；③放弃（重开无变更+镜像已清）；④取消（留编辑态零变化）；⑤Alt+F4 与 X 同口径——以退出结果+状态栏+重开态断言归属，禁止仅凭「有弹窗」跨分支通过。
- 预估规模：M（~380 行增量）。**OQ3 关联**：交互步增类——需用户明示批准（代理建议 = 加；批次 1 OQ2 先例复核窗口推进）；否决回退 = D5⑥ 四处单点 revert（迭代范围隔离）。

**T09 · C74 历史快照差异对照（迭代 9 · 最大视图改动后置）**

- 新增：`src/renderer/lib/text-diff.ts`、`src/renderer/lib/__tests__/text-diff.test.ts`；修改：`src/renderer/components/HistoryPanel.tsx`（对比切换 + 差异视图 + 计数/图例行）、`src/renderer/styles/global.css`（.diff-row/.diff-add/.diff-del——全 token 引用）、HistoryPanel 结构断言。
- 目标：lineDiff LCS 行级纯函数（保序钉死）；「与当前对比」/「收起对比」切换（预览区替代渲染——面板容器复用）；计数行/图例行文案定稿；着色 --ok/--ok-ring + --danger/--danger-soft（暗色覆盖已在——零新增 token）；条目切换基线重算；零写零快照零新 IPC；还原 confirm 流零回归；history-service 零 diff。
- 关键接口/状态：DiffRow 类型；lineDiff 纯函数；diffMode 本地 state；currentBody = store.notes 订阅。
- 验收标准（可测口径）：lineDiff 全形态单测（增/删/同/混合/单空/双空/相同/重复行/LCS 保序/索引归属）；计数文案组合（+0/−0/无变化）；面板结构断言（按钮/类名/前缀/文案——tag-manage-dialog.test 手法）；既有 HistoryPanel 相关测试零回归；typecheck + 全量测试绿。**隔离手工（rig 可驱动——多次保存快照链种子）**：多保存笔记 → 选快照 → 对比 → 绿红行归属正确 + 计数准确；无变化态文案逐字；收起回预览；还原功能零回归；零写入（磁盘终审 .md hash 不变 + 零快照触发）。
- 测试策略：LCS 纯函数全可单测（本任务可测面核心）；面板交互为隔离手工。
- **分支来源口径**：有/无变化以计数行文案逐字；add/del/same 以类名 + 前缀双特征；差异视图与预览视图以切换态；还原与差异互不干扰（confirm 流零变化）——类名+文案双特征断言归属。
- 预估规模：M（~360 行增量）。

**T10 · C73 笔记合并（迭代 10 · 本批最大编排 + 唯一新增模态 · 置末兜底）**

- 新增：`src/renderer/lib/merge-plan.ts`、`src/renderer/lib/__tests__/merge-plan.test.ts`、`src/renderer/components/MergeConfirmDialog.tsx`；修改：`src/renderer/state/store.ts`（mergeSelectedNotes 串行编排 + mergeConfirm/mergeRunning 会话字段）、`src/renderer/components/BulkActionBar.tsx`（「合并」按钮）、`src/renderer/App.tsx`（overlayOpen 18 项 + 渲染分支）、`src/renderer/lib/shortcut-table.ts`（closeTopLayer 层序插入 + 头注序表更新）、`src/renderer/lib/__tests__/shortcuts.test.ts`（层序断言增量）、store 直测、四处同步结构断言、global.css（预期零新增——复用 modal 族；如 S3 需结构类则登记）。
- 目标：同名前置拦截零写；k 计数披露（C68 族口径）；确认框四处同步（mask 取消/stopPropagation/内嵌交互零枚——D7⑥）；串行编排四通道（rewrite → read → append → delete；失败中断保留已完成；finally 锁复位 + 清选）；终态/失败文案纯函数；动作表 33 维持；零新增 IPC 频道零 BulkOperation 扩展；思源零 diff。
- 关键接口/状态：merge-plan 三纯函数；MergeConfirmPlan 会话类型；mergeRunning 任务锁；scanWikiTitleRefs 实时重扫口径（D7④）。
- 验收标准（可测口径）：拦截/计数/文案组合纯函数单测；编排 mock 单测（串行序/失败中断保留已完成/锁 finally 复位/空源跳过/清选）；四处同步结构断言（overlayOpen 18 + closeTopLayer 序 + shortcuts.test + App.tsx 分支）；动作表 33 维持断言；rewriteRefs/update/delete/create 既有测试零回归；typecheck + 全量测试绿。**隔离手工（rig 可驱动——互引笔记/外部引用/同名种子；GUI 全流程留装后 §7.3-9）**：选 3 篇互引笔记合并 → 目标 body 追加分隔段逐字；引用改写全量（围栏排除）；源入回收站可还原；快照生成；状态栏终态文案逐字（k>0/k=0）；同名拦截文案；对话框 Esc/mask/任务锁；取消零写；合并后列表/大纲/链接面板实时一致；思源零 diff 核验。
- 测试策略：纯函数与编排（mock kb）全可单测；GUI 全流程与四处同步实机为隔离手工面。
- **分支来源口径**：五组分支——①同名拦截/正常合并（状态栏文案特征）；②k>0/k=0 披露行（对话框 + 终态双特征）；③成功/失败中断；④空源跳过/正常追加（目标 body 字节级）；⑤取消/确认（零写 vs 写）——禁止仅凭「有提示」跨分支通过。
- 预估规模：M（~520 行增量）。**置末兜底**：若施工受阻按迭代范围隔离回退（G1 仍有 C74 支撑收官价值——PRD T10 口径）。

### 8. 共享知识（跨文件约定）

```
命名与分层
- src/renderer/lib/ 新增纯函数模块六枚（search-truncation/paste-link/note-duplicate/settings-search/
  text-diff/merge-plan）+ templates 只增：零依赖零 DOM 约定；merge-plan 允许 import shared/wiki-refs
  （同层方向合法——delete-confirm 先例）；DOM 操作留组件层；lib 零 DOM
- src/main/window-bounds.ts 为主进程纯函数模块（clamp 可 node 单测——main/__tests__ 落位）；
  close 拦截/握手留 main/index.ts（窗口生命周期域——单文件单点）
- 文案常量单一来源纪律：merge-plan 终态/拦截文案/UnsavedChangesDialog quit 文案/提示行文案——
  PRD 定稿逐字即代码逐字；「（复制）」全角括号与 snapshotToTrash「（label）」文化一致

合并编排口径族（C73——C43/C68/C69 衔接一致）
- 编排 = 渲染层串行循环（C69 先例）：零新增 IPC 频道零 BulkOperation 扩展；单任务锁 mergeRunning
  （pdfBatchRunning 族形态）finally 必达复位；失败中断保留已完成（C25 纪律）+ 中文披露不静默
- refIds = 逐源处理前实时重扫 scanWikiTitleRefs(当前活跃笔记)——已处理源经 delete 离库天然排除；
  k 披露 = 命中并集去重 − 选中集自身（C68 口径）；服务侧 replaced===0 计 skip 语义零改动
- 源篇通道 = note:delete 简单移动（id 保留标题原样可原样还原——非 snapshotToTrash 的 label 场景）；
  分隔格式「\n\n---\n\n## 来源：{源题}\n\n{源body}」（大纲可导航协同）；空源跳过分隔仍移回收站（n 含之）；
  终态清选（源已离库防陈旧选中）；快照全走既有 historyHook 自动链（D1 语义）
- 同名前置拦截 = trim 精确大小写敏感（C01 口径）；歧义标题下 rewrite 不可靠诚实拦截

退出握手口径（C75——C39 衔接一致）
- 拦截面 = window 'close' 单点（无自定义 Menu——四面统一）；isQuitting 重入标志；close 事件内
  T04 bounds 末次写先行（迭代时序钉死）；3s 超时仅约束首段握手（对话框阶段用户驱动无超时）
- IPC 频道对：window:closeRequest（推送）/ window:closeResponse（invoke {allow}）——preload 白名单
  订阅/应答既有模式；对话框已开重复请求忽略（quitHandshakePending 防重）
- 意图扩展 = UnsavedPendingIntent 'quit' 只增；按钮文案按意图映射（既有三意图逐字零回归）；
  放弃先清 editorDraft 镜像（解除守卫自锁 C39 口径同款）；保存失败留应用（C39 failed 口径同款）

config 段演进纪律（C79 window / C80 templates——两条写入路径形态区分）
- 可选段口径：normalizeConfig 缺省/非法 → 键省略（不补默认键——「无记录」语义自然表达）；
  defaultConfig 零键增量（注释登记——与 C33「必选补默认」族语义差异如实登记）；
  mergeConfigPatch：window 不入 ConfigPatch（主进程专属段——渲染层零改动）；templates 入 patch
  （字段合并——渲染层驱动）；writeConfig `{...raw, ...config}` raw 保留机制 = 回滚兼容基座
- 主进程自主写缝 = ConfigStore.writeWindowSegment 专用方法（无 .bak 拷贝——上一版备份语义保留给
  真实设置变更；raw+current 双更新——内存态与磁盘态一致纪律；blocked/失败静默 false best-effort）
- 防抖 500ms + close 末次写双保险；写失败静默不阻断（C58 lastBackupAt 防御同款）

token 与视觉口径
- 零新增 token 定稿：C74 差异色 --ok/--ok-ring（add）+ --danger/--danger-soft（del）复用——
  暗色分区 --ok 覆盖已存在；C76 提示行/C81 搜索框 = 既有族 + 结构类（间距/圆角一律 --space-*/--radius-*
  token——分区外零字面量静态检查继续生效）；零新增动效；字符图标零资源原则延续
- modal 族口径（C73）：modal-mask + modal（--layout-modal-width/btn/btn-primary/--ring）；
  mask 点击 = 取消（任务锁期间不关）+ modal 容器 stopPropagation——RenameConfirmDialog 同款

Esc 分层终态（本批 +1 层——仅 C73）
- 插入位：renameConfirm 之后、tagColorPicker 之前（确认框族相邻）；锁定语义「执行中不关」
  renameConfirm 同款；overlayOpen 名单 17→18；四处同步（shortcut-table 头注序表 + closeTopLayer +
  shortcuts.test + App.tsx 名单与渲染分支）；C75 复用 unsavedChanges 层名单零增量；
  C74/C81 零新浮层；浮层组件禁止自建 window Esc 监听约定延续（C81 搜索框 Esc 为组件级 onKeyDown）

IPC/契约口径（本批新增仅限 C75 频道对）
- 新增频道 2 枚（window:closeRequest 推送 / window:closeResponse invoke）——ipc-contract.test
  受控登记；C73 零新频道（note:rewriteRefs/read/update/delete 既有组合）；C79 渲染层零改动；
  C80 config:set 既有频道 templates 段扩展；preload 白名单仅 T08 扩展；KbApi 签名仅 T08 扩展
- 动作表 33→34 受控更新（仅 note.duplicate）——bulk-pdf-plan.test L53-57 + shortcuts.test
  L1209/L1246 三处断言联动登记；BulkOperation 联合零扩展；MCP 14 工具零变更

测试口径
- 纯逻辑一律下沉 node 可单测层（lib/main/store 直测）；组件 DOM 交互无 jsdom 基建 = 隔离手工
  验证项 + 源码级结构断言（tag-manage-dialog.test readFile 手法）双轨覆盖；
  任务卡「隔离手工验证项」区分 rig 可驱动面（kb-verify-i50b5）vs 装后实机走查面（PRD §7.3 归并）
- 受保护测试纪律：note-service/rename-refs-service/history-service/siyuan 族/C39 draft-guard
  既有断言零弱化；受控例外四处（ipc-contract 频道 +2 / 动作表 33→34 三处 / 层序断言增量 /
  config 新段断言）逐一举证
- 「区分分支来源」全局门槛（batch2 P3-2 教训）：凡多分支共用形态（C73/C74/C75/C76/C78/C80/C82）
  验收断言以文案逐字/类名/状态栏文案/落盘字节等可测特征区分分支归属——禁止单一形态断言跨分支
  通过（§7 各任务已内嵌）
- 分列计数纪律（batch4 P3-1 教训重申）：提交说明「单文件例数 + 提交总增量分列附合计自校验」；
  分列基线数须以实跑/grep 为准勿凭记忆（开工实跑 1530/73 为起点）

受控例外登记格式（三重登记——批次 3 §3.c 先例门槛延续）
- 触发面：siyuan 源文件任何改动（默认零 diff）/既有断言任何弱化（受控更新四处之外的断言变更）
- 登记三件：① 提交说明显式登记（例外项 + 位置 + 理由）；② 语义等价论证；③ 单测钉死；
  另附 QA 复核位（test_report 登记——S4 复核例外清单逐一举证）

验证与隔离（硬约定，沿用 0.6.0～0.15.0）
- 界面手工验证必须隔离：构建后 npx electron . --user-data-dir=<系统临时目录新目录>；禁读真实应用
  数据目录（F:\tool\zsk\data）与真实思源实例；本批 rig 名 kb-verify-i50b5（种子需求 PRD §7.5）；
  验证后清理沿用「待用户确认」口径（历批 rig + i50b5 共 9 枚不删除——§7.3-11）
- core 测试一律 fixtures 临时知识库 + 测后 cleanup；渲染层/shared 纯逻辑测试放 __tests__（node 环境）
- 每迭代提交前：typecheck + 全量 vitest 绿 + 中文 conventional 提交信息 + 隔离手工项写入提交说明；
  迭代期间不动 package.json 版本号（批次末统一 v0.16.0）
```

### 9. 批次级完成判定（IS_PASS 口径）

1. **迭代级（每迭代强制）**：`npm run typecheck` 通过；`npm test` 全量绿（**1530 例/73 文件实跑基线**不回归 + 本迭代新增用例，计数登记 test_report 惯例——「单文件例数 + 提交总增量分列附合计自校验」分列基线数实跑为准；**既有断言受控例外仅四处逐一举证**——ipc-contract.test 频道 +2（T08）/ bulk-pdf-plan.test + shortcuts.test 动作表 33→34（T05 三处联动）/ shortcuts.test + App.tsx 层序断言增量（T10）/ config-store.test 新段断言（T04/T06），其余一律只增不改）；一次中文 conventional 提交；渲染层无法自动化的部分在提交说明中列明「隔离手工验证项」（区分 rig 可驱动面 vs 装后实机走查面）；零侵入断言——特性操作前后非用户动作 `.md` 字节 hash 不变（C73/C82 = 用户动作驱动既有写通道，断言口径 = 除用户动作外零附加写入；C74/C78 零写）。
2. **批次级 IS_PASS**：① 10 迭代 = 10 次提交全部完成且各自通过迭代级门槛；② 全量测试绿（基线 + 增量），既有测试断言零修改（四处受控例外除外且逐一举证）；③ **四类约束走查**——**token 零新增**（tokens.test 名单零增量 + 分区外零字面量——C74 差异色复用定稿核验）、**prefs 零新增字段**（prefs-service/types PrefsData 零 diff + rig 走查 prefs.json 字节不变）、**config 段级只增**（window/templates 两新可选段 + 既有八段零变更 + normalizeConfig 缺省省略键 + 回滚兼容论证：旧版 0.15.0 忽略新段 + writeConfig raw 保留——release_plan 阶段实测登记）、**IPC 频道仅 +2**（ipc-contract 频道对受控登记——C75 必要面；其余九特性零新频道走查）；④ Esc 层序钉死——overlayOpen 名单 **18 项**（17→18 仅 mergeConfirm）+ closeTopLayer 插入位（renameConfirm 后 tagColorPicker 前）+ shortcuts.test 增量全绿 + C75 名单零增量核验；⑤ 思源零破坏——`src/core/siyuan/` 零 diff + 零新增 custom-kb-* 属性 + siyuan 族受保护测试全绿 + C73 指纹重推语义 = C43 既有语义登记；⑥ note-service/rename-refs-service/history-service 零 diff 断言（受保护基线零弱化全绿）；⑦ C75 主进程 close 拦截「隔离手工验证项」四路径核验记录（X/Alt+F4/默认菜单/任务栏 + MCP 子进程回收任务管理器）；⑧ CHANGELOG v0.16.0 条目（Added 九特性 + C77 纪律项；Changed 如实评估——C75 退出路径行为增量（OQ3 批准性质在案）/C79 窗口记忆行为增量（首启默认零回归）/C80 默认模板默认「无」零回归/C76 提示行为增量/C73 合并治理新能力；口径由 S5 评估）；⑨ **收官项：v0.16.0 装机核验**（S5 静默升级 + 启动——F:\tool\zsk 先例；回滚锚点 = 0.15.0 安装包留盘；config window/templates 新段回滚兼容核验——旧版读取忽略新字段无害性实测）与**项目收尾报告素材**（50 迭代总账：功能账 C01–C82/测试账 972→1530→批次末增量/教训纪律账——PRD §7.4 素材源）；⑩ 知识沉淀（Cognee 项目库「个人项目与工具」批次 5 交付状态条目 + 50 迭代计划收官总条目；经验库按栈打标【Electron/桌面】【React/前端】【TypeScript】——既有 IPC 频道组合编排零新频道模式/Electron close 拦截握手/config 段只增三处增量/终态卡单面纪律/LCS 行级差异纯函数等 ✅/⚠️ 两面——PRD §7.4 纪律）。
3. **回滚锚点**：0.15.0 安装包留盘（历批惯例）；每迭代独立可验收、独立可回退（迭代间范围隔离——**OQ3 否决回退 = T08 四处单点 revert（D5⑥）**；T10 兜底 = 迭代范围隔离回退，G1 仍有 C74 支撑）；本批 config 两新段回滚兼容性 = 旧版 normalizeConfig 忽略 + raw 保留（D4⑥ 论证——无数据兼容风险）。

---

### 附：P0 需求覆盖矩阵

| 需求 | 设计落点 | 任务 | 备注 |
|------|----------|------|------|
| C77 PDF 发起清 bulkResult（L1413 唯一必改点） | D1① | T01 | QA P3-2 转化；互清矩阵单测 |
| C77 批量发起清 pdfBatchResult 对称卫生（startBulkRun 单点） | D1② | T01 | 单点收敛实证 §1.1-② |
| C77 渲染序零变更 + 既有终态流零回归 | D1③ | T01 | 结构断言钉死三元序 |
| C76 提示行（触发口径/文案定稿/常量单一来源） | D2 | T02 | 49/50/51 矩阵单测 |
| C76 纯操作符路径零提示 + 空短路零提示 + 恰 50 诚实登记 | D2 | T02 | 重解析口径（零新 store 字段） |
| C76 零核心改动零 IPC（search-service/契约零触碰） | D2、§1.5 | T02 | 渲染层启发式 |
| C78 判定纯函数四条件（trim/单行/URL 正则/brackets） | D3 | T03 | 全形态单测 |
| C78 onPaste 接线（媒体先行零回归/光标落位/零干预恒等） | D3 | T03 | insertAtCursor 同族手法 |
| C79 config window 段三处增量（可选段/缺省零回归） | D4①③ | T04 | defaultConfig 注释零键登记 |
| C79 clampWindowBounds 纯函数（workArea/下限/回落/防御） | D4④ | T04 | 全形态单测 |
| C79 主进程写缝（writeWindowSegment 专用方法/防抖 500ms/末次写/best-effort） | D4②⑤ | T04 | .bak 语义论证；渲染层零改动 |
| C82 uniqueCopyTitle 全角括号递增（大小写敏感） | §1.3 语境、T05 卡 | T05 | snapshotToTrash 文化一致 |
| C82 双入口（命令面板 33→34 受控 + 操作行按钮）+ note:create 编排 + 编辑态进入 | T05 卡 | T05 | 三处断言联动 §1.1-⑬ |
| C80 config templates 段（名字引用/默认无零回归/三处增量） | D6① | T06 | ConfigPatch.templates 扩展 |
| C80 设置行（template:list 拉取/title 定稿/即存即效） | D6⑤ | T06 | TemplateDialog 先例 |
| C80 createBlankNote 接线（applyPlaceholders/pendingEditorCursor 复用/未命中回落/独立路径零触碰） | D6②③④ | T06 | createNoteFromTemplate 先例链 |
| C81 搜索框（占位定稿/行过滤/分区命中整分区/空态/清空恢复/Esc 口径） | D8 | T07 | 元数据常量表定夺（零 UI 变更） |
| C81 零新浮层零 window 监听（组件级 Esc） | D8④ | T07 | 共享约定合规 |
| C75 主进程 close 拦截（四面统一/isQuitting/超时 3s 默认放行/清理链零回归） | D5①②④ | T08 | 隔离手工验证项登记 |
| C75 IPC 频道对（契约只增/preload 白名单） | D5② | T08 | 本批唯一新增 IPC 面 |
| C75 渲染层脏裁决（isDraftDirty 复用/净态即时放行零回归） | D5③ | T08 | draft-guard 零改动 |
| C75 意图 'quit' 扩展（三按钮文案定稿/名单 17 项零增量/三意图编排） | D5⑤ | T08 | OQ3 批准性质在案；回退路径 D5⑥ |
| C74 lineDiff LCS 纯函数（保序/边界/重复行钉死） | §1.4 | T09 | O(n·m) 规模口径 |
| C74 对比切换 + 差异视图（类名/着色/计数行/图例行定稿/基线重算） | §1.4 | T09 | 零新增 token（--ok/--danger 实锤） |
| C74 零写零快照零新 IPC + 还原零回归 + history-service 受保护 | §1.4、§1.5 | T09 | 只读对照 |
| C73 入口（按钮/title/disabled 口径/回收站视图不接入） | D7① | T10 | 动作表 33 维持 |
| C73 同名前置拦截纯函数（trim 精确/大小写敏感/零写） | D7② | T10 | C01 口径联动 |
| C73 k 计数披露（C68 族并集口径/围栏排除/降级 0） | D7④ | T10 | scanWikiTitleRefs 复用 |
| C73 MergeConfirmDialog（文案定稿四处同步 17→18/mask 族/内嵌交互零枚） | D7⑥ | T10 | 冒泡面盘点设计期完成 |
| C73 串行编排（逐源四通道/失败中断保留/finally 复位/空源跳过） | D7③⑤ | T10 | 零新 IPC 零 BulkOperation 扩展 |
| C73 终态/失败文案（k>0/k=0/失败三态定稿逐字） | D7⑤ | T10 | merge-plan 纯函数 |
| C73 零新目录/思源零破坏/快照全走既有链/置顶最近零触碰 | D7⑧、§1.5 | T10 | C43 D1 语义登记 |
| 每迭代 typecheck + 全量测试绿 + 一提交 | §7 各任务、§9 | T01–T10 | 1530/73 实跑基线增量逐迭代登记 |

---

*本设计为 50 迭代计划批次 5（v0.16.0，收官批）唯一架构侧交付物；主理人可交 S3/S4 实施。§7 各任务完成判定与 §8 共享约定为实施纪律基线；UNCLEAR 14 条均附默认口径与改动面，主理人复核推翻任一条按迭代范围隔离返工。与 PRD 的偏差/定夺登记共 10 处（C73 源篇通道取 note:delete 简单移动而非 snapshotToTrash（可还原性等价——D7③）、C73 refIds 口径 = 逐源实时重扫命中集（PRD「全活跃 id 或扫描命中 id」之定夺——D7④）、C73 终态清选（PRD 未显式——D7⑤ 登记）、C73 源笔记清单取全列 + modal 滚动（PRD「全列或滚动呈现 S2 定夺」——UNCLEAR-14）、C79 可选段口径 normalizeConfig 省略键（与 C33「必选补默认」族语义差异——D4①）、C79 写缝 = ConfigStore 专用方法（实读核实无既有自主写路径 + .bak 语义论证——D4②）、C76 路径态 = searchQuery 重解析零新字段（PRD 提示会话字段可行的更保守替代——D2）、C80 查找序 = 内置优先自定义次之（TemplateDialog 同源——D6②）、C81 分区命中 = 匹配元数据常量表（既有结构无分区标题——D8①②）、C75 超时口径细化 = 仅首段握手（对话框阶段用户驱动——D5④））已在 §5 与相关小节逐条登记；OQ3 为「需用户明示批准」项（交互步增类）——按批次 1 OQ2 先例默认施工 + 用户复核窗口 + T08 迭代范围隔离可回退；10 任务突破技能默认 5 任务上限沿用批次 1–4 用户裁定；开工核验 `npx tsc --noEmit` 通过 + 全量测试 1530/1530（73 文件）实跑记录在案（2026-12-20 本会话）。*