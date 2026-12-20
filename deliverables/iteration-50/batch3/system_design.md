# 本地知识库 · 50 迭代计划 · 批次 3（v0.14.0 检索深化与安心守护）系统设计

> 角色：S2 架构师（高见远）｜日期：2026-12-20｜状态：可交 S3/S4 实施
> 输入：`deliverables/iteration-50/batch3/prd.md`（541 行，C53–C62 十特性；§6 九条 OQ 均附代理裁定建议且**主理人已代理裁定——全部批准按主案施工**；OQ4 删除披露文案已标记向用户点名报备；「区分分支来源」验收口径为全局门槛）、批次 2 设计先例（`iteration-50/batch2/system_design.md` 1290 行——口径/共享约定/完成判定格式照此）与 batch1 先例（1193 行）、开工前对关键落点的源码再核实（本文所有行号与结论均基于 v0.13.0 已交付基线工作区 HEAD 1dab882 实读；PRD §5 事实基线 15 条逐条复核通过，增补发现见 §1.1）
> 附图说明：本批按任务指令**只产出本文档一个文件**——模块关系图（§1.2）、类图（§3）、时序图（§4）、任务依赖图（§9）全部内嵌 Mermaid，不另立 `.mermaid` 侧车文件（批次 1/2 豁免惯例延续）。
> 任务规模裁定：沿用批次 1/2 用户裁定——本批 **10 任务 = 10 迭代 = 10 次提交**，突破技能默认 5 任务上限以用户裁定为准（PRD §3.3 施工顺序即任务顺序）。

---

## Part A：系统设计

### 1. 实现方案

#### 1.1 范围与基线

- 批次范围：10 个迭代 = 10 次 git 提交（中文 conventional），按 PRD §3.3 施工顺序：①C61 搜索历史体验修复（T01）→ ②C62 标签颜色体验增强（T02）→ ③C58 备份状态与存储体检增强（T03）→ ④C55 笔记锁定（T04，P0）→ ⑤C56 删除引用披露（T05）→ ⑥C54 文内搜索大小写与正则切换（T06）→ ⑦C53 搜索语法操作符（T07，P0）→ ⑧C59 拖拽增强（T08）→ ⑨C60 单篇 PDF 导出（T09）→ ⑩C57 MCP 工具扩展第二批（T10，置末）。排序原则沿用 PRD §3.3：低风险速赢先行（T01–T03 全 S 级）→ 共享地基先行（T03 prefs「version=2 第 N 字段」节奏 → T04 复用）→ 安心域相邻（T04/T05 共享「分支来源」断言纪律）→ 检索域居中纵深（T06 文内层小步 → T07 全局层大口径面）→ 视图面大改动与迁移重构置末（T09 隐藏窗口新形态、T10 wiki-links 迁移——避免双高关注项相邻叠加，预留兜底验证）。
- 基线：v0.13.0（批次 2 收官，HEAD b4c8994；本批开工 HEAD 1dab882 = PRD 提交），全量测试 **1230/1230（60 个测试文件，PRD §5-1 核实）**；Electron 33 + electron-vite + React 18 + TypeScript + vitest；`global.css` 单文件 token 分区 + `[data-theme="dark"]` 覆盖分区 + 动效 token；渲染层自研 CSS；`useSyncExternalStore` 极简 store（`store.ts` 1553 行）。
- 硬约束（全批次生效，PRD §3.0 逐字继承）：**零新增 npm 依赖**（C60 用 Electron 内置 `webContents.printToPDF`/`dialog.showSaveDialog`/`BrowserWindow`——框架内置能力非 npm 包；C53/C54 用 JS 内置 RegExp 与字符串 API；C58 用 Node fs 目录统计——全部零新增）；**界面文案简体中文**（PRD 定稿逐字）；**配置只增不改**——本批 config 零变更，`.kbmeta/prefs.json` 维持 **version=2 字段只增不 bump**：C55 新增 `locks: string[]`、C58 新增 `lastBackupAt: string | null`（C46/C47 字段级演进模式复用；quarantine 隔离分支仅真损坏/未知版本，零触碰）；**实时刷新**（watcher/store 链路，免重启）；**「清新高级」视觉基调**（新组件 100% token、分区外零字面量静态检查继续通过、兼容暗色覆盖分区、尊重 `prefers-reduced-motion`；本批色彩增量 = C54 切换按钮激活态、C55 锁定徽标，全部 token 化并进出场暗色覆盖分区调校；字符图标零资源原则延续——Aa/.* /✕/🔒 类一律文字或 CSS 形态）；**库数据零新增目录**（C55/C58 prefs.json 白名单文件内演进；C59 走既有 `media/videos|audio/`；C60 产物落用户选定目录库外；其余特性零落盘）；**思源同步语义零破坏**（零新增 `custom-kb-*` 属性、零转换逻辑改动；C55 锁定态仅存本地 prefs 永不进 front-matter/`noteFingerprint`/同步记录；C59 媒体插入致 body 变更按「本地改动」重推为既有语义；C57 全只读；C58/C60/C61/C62 零触库）。
- OQ 处置：九条 OQ 按代理裁定建议为默认方案推进（主理人已裁定全部批准按主案施工）；OQ4（C56 删除披露文案）已标记向用户点名报备（回退成本 = 纯函数返回现状文案一行常量）；「区分分支来源」验收口径为**全局门槛**——凡涉及链接/渲染/多分支形态者（C53/C54/C55/C56/C59 + T01/T04/T05/T07/T08 迭代切分）验收标准逐条内嵌该断言口径（batch2 P3-2 掩盖史教训）。
- 每迭代完成判定基线：`npm run typecheck` 通过 + `npm test` 全量绿（1230 例基线不回归 + 本批新增用例逐迭代计数登记）+ 一次中文 conventional 提交 + 隔离手工验证项写入提交说明；迭代期间不动 `package.json` 版本号（批次末统一 v0.14.0，release_plan 阶段）。本设计不执行任何 git 写操作（推送由主理人统一重试）。
- 验证 rig：系统 Temp 下 `kb-verify-i50b3` 隔离临时知识库 + 隔离 udd 惯例（PRD §7.4，含人为老化 `lastBackupAt` 的 prefs 样本用于 C58 提示走查、含视频/音频小样本文件用于 C59 拖拽走查）；真实数据目录 `F:\tool\zsk\data` 与真实思源实例全程零触碰（红线）；禁止 mcp__knowledge-base__* 工具、禁止 taskkill msedge.exe、禁止运行 build/pack 由设计侧遵守（S3/S4 按历批纪律执行）。
- **源码再核实增补（PRD §5 之外本设计新钉死的事实，全部 HEAD 1dab882 实读）**：
  ① `store.ts` 编辑态置位点实读六处：`startEditing()` L524（阅读区「编辑」按钮 ViewerEditor L470 与命令面板 note.edit commands.ts L199 共用）、`createBlankNote` L769、`openDailyNote` 新建分支 L799、`openInboxNote` 已有篇分支 L874、`createNoteFromUnresolved` L906、`createNoteFromTemplate` L939——其中 **openDailyNote 已有篇分支只 selectNote 不进编辑态**（L786-789 实读）；四处「新建类」路径目标恒为新 id（不可能在 locks 内）；真正可达锁定笔记的编辑态入口 = startEditing 与 openInboxNote 两处（守卫收敛设计见 D2）。
  ② `deleteSelected` L945-959 实读：脏草稿守卫（intent=delete）先行 → `window.confirm(`确认删除「${title}」？将移入回收站，可一键还原。`)`（现状文案逐字，C56 n=0 零回归基线）→ kb.deleteNote → clearSelection → refreshNotes → 状态栏「已移入回收站」；批量路径 `BulkActionBar.tsx` L144「移入回收站」→ `bulkTrashSelected`（store 动作）。
  ③ **StorageReport 已含版本历史统计**（关键发现——C58 偏差依据）：`shared/types.ts` L603 `HistoryStats { dirs, files, bytes, orphanIds }`（0.10.0 批次 3 C05 P1 资产）+ L833 `StorageReport.history?: HistoryStats`；`storage-service.ts` inspect() L118-121 注入 HistoryService 时附报告；`SettingsDialog.tsx` L676-690 **「版本历史快照」行已存在**（篇·份·字节已渲染，formatBytes 口径在位）——PRD 要求「新增 historyBytes/historyCount 字段与新行」与现状重叠，本设计**复用既有字段与行、零新增**（偏差登记 §5-1）。
  ④ `backup-service.ts` 终态结构实读：manifest 写入时机 = 复制循环完整跑完（未取消）→ `if (!agg.cancelled)` 内写 manifest + P1 自检（L337-356）；构造 `new BackupService(kbRoot, { notes, history, appVersion, safeFs })`（ipc-handlers L162 / fixtures L92 两处装配）——C58 `lastBackupAt` 记录钩子落 `!cancelled` 且 manifest 写成功处，prefs 经构造 options 注入（D3）。
  ⑤ `media-service.ts` 实读：`VIDEO_EXTS` L77 / `AUDIO_EXTS` L80 为 **core 模块导出**——渲染层不可反向 import core（分层硬约定），C59 白名单须迁 `shared/constants.ts`（偏差登记 §5-3）；`saveImage` L122 为 bytes 式先例（`safeFs.writeBufferAtomic` tmp+rename）；`saveVideoByCopy` L146 / `saveAudioByCopy` L181 为路径式（cancelablePipeline 流式）——命名口径 `noteId-<index><ext>`（nextIndex L104 + vault.videoRelPath/audioRelPath）、扩展名 ValidationError 中文口径 L152-153/L187-188 为 bytes 化新函数镜像基线。
  ⑥ `MarkdownEditor.tsx` 实读：`extractImages` L14-22 = `file.type.startsWith('image/')` MIME 判定（**非扩展名**——C59 图片分支口径零改动基线）；`handleImages` L125-139（逐张 kb.saveImage → `insertAtCursor('\n![](rel)\n')` → 状态栏「已插入 N 张图片（保存笔记后生效）」，整批 try、失败状态栏错误）；onDrop L170-172、粘贴板分支 L195-198；doSave 已含 C43 标题变更检测前置分支（L100-122）。
  ⑦ `export:html` 主进程 handler 实读（ipc-handlers L892-921）：**命名职责在主进程**——`ExportNaming.sanitizeFileStem(title, noteId)`（core/bulk/export-naming.ts L42）+ 目录扫描同名集合 + `uniqueFileName(stem, taken, '.html')` + SafeFs 原子写；载荷 = `{ dir, title, noteId, html }`；「Electron 能力留在主进程」注释纪律在位（L893-895）；`BrowserWindow`/`dialog` 已 import（ipc-handlers L5）——C60 命名职责留主进程、渲染层无目录扫描能力，载荷定 `{ title, noteId, html }`（偏差登记 §5-4）。
  ⑧ 渲染层 HTML 导出编排 `store.exportCurrentHtml`（L1452-1500+）实读：守卫（selected 非 null 且非编辑态）→ `kb.chooseDir` 目录选择（exportLastDir 会话记忆）→ 媒体预解析（kbmedia:// fetch + 8MB 护栏 + data URI）→ `rewriteBodyForExport` → ReactMarkdown 静态标签 → `buildExportHtml` → `kb.exportHtml`——C60 复用装配段须先抽取（D5）。
  ⑨ `wiki-links.ts` 依赖面实读：import `shared/constants`（UUID_PATTERN）、`shared/types`、**`./preview-text`（extractPreviewText L267 摘录）**——迁 shared 须连带迁 preview-text.ts（batch2 D5「容量 = 2 模块」预判证实）；`buildLinkGraph` 产出 `LinkGraph { titleToId, ambiguousTitles, noteIds, outBySource, inByTarget: Map<string, InLinkRef[]> }`（L70-81）——C57 `get_backlinks` 直接消费 `inByTarget`；消费方实读：wiki-links ← LinkPanel L12 / ViewerEditor L23 / url-sanitize L20 / wiki-links.test / url-sanitize.test；preview-text ← HoverPreviewCard L9 / ItemList L40 / ViewerEditor L26 / advanced-filter（正则集）/ wiki-links L20。
  ⑩ `random-review.ts`（C36 资产）实读：`pickRandomNote(notes, excludeId, random = Math.random)` 均匀随机可注入、空池 null、clamp 防御——C57 `random_note`「与 C36 同源语义」的最优落法 = 整文件迁 shared 复用（而非 MCP 侧复制 5 行）；唯一渲染层消费方 = commands.ts L26（view.randomReview）。
  ⑪ `SearchBar.tsx` 实读：`doSearch` L65-86（trim 空 → 退出搜索态；`kb.search(trimmed)` → store.set searchHits/searchQuery + viewTrash/viewTodos/locateIntent/showCompletedTodos 退出重置 + recordQuery fire-and-forget L81）；`research(q)` L97-102（下拉点击/Enter 共用——**现状只 doSearch 不回填输入框**，C61 修复点 = research 内增 `setInput(q)` 一步）；下拉项渲染 L153+（recentIndex 键盘高亮）；占位文案 L177「全文检索（中文/英文，多词为且关系）…」（C53 零回归基线）。
  ⑫ `ItemList.tsx` 搜索分支实读（L439-500）：`filterHitsByAdvanced(searchHits, ...)` C28 组合过滤在位（**操作符后置过滤与高级过滤为串联关系——C53 边界依据**）；头部「搜索「{searchQuery}」 · {n} 条命中」；命中行 = 标题 `Highlighted` + snippet 行 `Highlighted`（**snippet 空串 → 摘要行空渲染——C53 纯操作符路径形态依据**）；点击行 `openNoteAndLocate(hit.id, searchQuery)`；零结果 EmptyState「未找到匹配的笔记」现状文案。
  ⑬ `store.notes` 恒为 updatedAt 倒序（L78 头注「全量笔记列表（updatedAt 倒序）」）——C53 纯操作符路径候选过滤保序即满足「updatedAt 倒序」口径（编排函数仍显式排序防御，见 D1）。
  ⑭ `TagColorPicker.tsx` 实读：store 驱动（`tagColorPickerTag` 会话态）+ 锚点 rect fixed 定位；CSS z-index：backdrop 44 / picker 45（global.css L762-771）——**TagManageDialog 为 modal-mask z100 族**：对话框内复用时须局部提层（D6/C62 定夺）；挂载点 Sidebar L180（tagManageOpen 期间条件卸载避免双挂载）；色点类 `.tag-color-dot` / `.tag-color-{key}` / `.tag-color-btn`（global.css L707-721、Sidebar L101-108）为 C62 复用面。
  ⑮ `shortcut-table.ts` closeTopLayer 实读（L44+）：浮层组按固定序逐个检查、关闭即止——**tagColorPicker 现位 advancedFilter 之后（backupDialog/tagsManage 等 z100 锁定层之前）**：若色板在 tagManage 对话框内打开，Esc 会先关对话框（层序错误）——C62 定夺将 tagColorPicker 检查移至浮层组末（renameConfirm 之后），序表四处同步（D6）。
  ⑯ `App.tsx` bootstrap 实读（L57-68）：`kb.prefsGet().catch(() => ({ version, pins: [], recent: [] }))` 降级对象**缺 tagColors/queries 字段**（既有——store.set 只读 pins/recent 未触雷）；C58 启动轻提示读 `prefs.lastBackupAt` 须 `?? null` 防御同款；overlayOpen 布尔名单 17 项实读（L185-202：renameConfirm/commandPalette/quickSwitcher/shortcutHelp/settings/syncPanel/linkCollector/videoSaver/exportDialog/tagDialogMode/templateDialog/advancedFilter/backupDialog/importDialog/lightboxSrc/unsavedChanges/tagManage——**本批零新增浮层，名单维持 17 项**）。
  ⑰ `commands.ts` 实读：静态动作 id 31 枚核实（grep `id: '` 计 31，含动态 `filter.tag.${tag}` 生成项在 L187-196）；note.edit L199（when: selected !== null && !editing）；note.exportHtml L355 先例；本批新增 note.exportPdf（T09）+ note.lockToggle（T04 P1）→ 终态 33（动作表断言 31→32→33 逐迭代联动）。
  ⑱ `viewer-find.ts` 实读：`planTextMatches(text, query)` L16（toLowerCase 双侧 + indexOf 循环、trim 空 → []）/ `countTextMatches` L33 / `formatFindCount` L42（total=0 →「未找到匹配内容」）/ nextCurrent/prevCurrent L48-55——**签名均无 options，只增第三参扩展点成立**；`ViewerFindBar.tsx` 59 行全读（↑↓✕ 按钮 L54-56、计数区 L52、autofocus effect L20-23）——C54 两枚切换按钮插入位 = 计数区与 nav 之间。
  ⑲ `ipc.ts` 频道族实读：prefs 族 L154-162（get/togglePin/recordRecent/setTagColor/recordQuery——recordQuery 载荷 `{query?, clear?}` 一频道两态先例 L406）；media 族 L93-96（saveImage/saveVideoCopy/saveVideoRef/pickVideo）；`kb.ts` saveImage L165-168（File → arrayBuffer → Uint8Array 结构化克隆——C59 bytes 通道同构先例）；ipc-contract.test 显式断言惯例在位。
  ⑳ MCP 实读：`ToolContext { vault, notes, search, tags, tagGovernance, syncReader? }`（server.ts L31-45）；bin.ts L128 装配 `{ vault, notes, search, tags, tagGovernance, syncReader: syncStore }`；tools-read 6 工具 + tools-write 5 工具 = 11 核实；`list_todos` handler L162-194（`!checked` 过滤在位、includeCompleted 注释「列 P1」在案——C57 增参落点）；构建面 `build:mcp` = esbuild bundle src/mcp/bin.ts（package.json L12）——shared/ 纯函数对 MCP 进程可达（todo-extract C49 先例同款）。
  ㉑ `prefs-service.ts` 实读：emptyPrefs L33-35（{version, pins, recent, tagColors, queries}）；normalizeTagColors/normalizeQueries 私有助手先例；setTagColor L222 / recordQuery L251（enqueue 串行 + save 落盘 + 返回 PrefsData 全量——setLock/removeQuery 同构基线）；togglePin 载荷 UUID 校验先例（ipc.ts L386 注释）——setLock id 校验同款。
  ㉒ `SettingsDialog.tsx` 实读：存储体检分区 L661-698（目录占用行 + 版本历史快照行 + 孤儿提示 + 数据备份行 openBackupDialog）；storageReport 防抖 + watcher 联动刷新 L31-51 在位——C58「最近备份」行插入位 = 版本历史快照行之后、数据备份行之前；`BackupDialog.tsx` 终态处理 L64-111（backupRunning 任务锁、组件本地态）——C58 备份终态刷新接线点。
  ㉓ `ShortcutHelpDialog.tsx` 实读：内容 = 注册表命令清单按分类分组（CATEGORY_ORDER 导航/编辑/面板/其他）——**无自由文案区**；C53/C54 语法说明行落点定夺 = 对话框底部追加静态 form-hint 行（§1.10/§1.9，登记）。
  ㉔ 测试基线结构核实：`src/shared/__tests__/` 现势（ipc-contract/query-history/wiki-refs/todo-extract 等）；`src/renderer/lib/__tests__/` 19 个测试文件在位（wiki-links.test 48 例核实——`grep -c "it("` = 48）；core fixtures TestEnv 装配 prefs L88 / backup L92（C58 注入改动面）。

#### 1.2 总体方案与架构模式

批次 3 的十个特性沿用既有三层模式（渲染层「纯函数模块 lib/ + 组件 components/ + store 动作」；主进程「ipc-handlers 薄桥 + core 服务（可注入、无 electron 依赖）」；跨进程契约 shared/），按特性性质落位：

1. **C61 搜索历史体验修复（T01）**：`research()` 回填一步（setInput）+ `shared/query-history.ts` 增 `removeQuery` 纯函数 + `prefs:removeQuery` 新频道（一动作一频道）+ 下拉项悬停 ✕ 与 Delete 键单删。**零新存储零笔记写入**。
2. **C62 标签颜色体验增强（T02）**：TagManageDialog 标签行色点 + 悬停「颜色」按钮复用 store 驱动 TagColorPicker（对话框内提层 + Sidebar 条件卸载 + closeTopLayer 层序位移）+ 命令面板 filter.tag.* 行内色点（复用 `.tag-color-dot` 类族）。**零新存储零新 IPC**。
3. **C58 备份状态与存储体检增强（T03）**：prefs `lastBackupAt` 字段（normalize 补默认 null）+ BackupService 成功终态直调 PrefsService（core 服务间装配、**零新增 IPC**）+ 设置「最近备份」行（历史快照行**复用既有**——§1.1-③ 发现）+ 启动状态栏轻提示（判定/格式化纯函数 + bootstrap 接线）。
4. **C55 笔记锁定（T04，P0）**：prefs `locks` 字段 + `prefs:setLock` 频道 + PrefsService.setLock + 阅读区「锁定/解锁」按钮与 meta「已锁定」徽标 + **编辑态置位点全量收敛单一守卫入口 `tryBeginEditing`**（六处置位点收编，D2 逐入口定夺）+ 状态栏三文案 + P1 命令面板 note.lockToggle。
5. **C56 删除引用披露（T05）**：`buildDeleteConfirmText` 纯函数（n=0 现状逐字零回归）+ `scanWikiTitleRefs` 复用计数（排除自身/回收站天然）+ deleteSelected 接线（守卫先行口径零改动）+ 异常降级不阻断。
6. **C54 文内搜索切换（T06）**：`viewer-find.ts` 三函数同构增 `options?: { caseSensitive?, regex? }` 第三参（缺省 = 现状口径字节级零回归）+ `validateFindQuery` 有效性助手 + ViewerFindBar「Aa」「.*」两枚切换按钮（aria-pressed + data 属性机器可区分）+ 会话态切笔记/关栏重置。
7. **C53 搜索操作符（T07，P0）**：`shared/search-syntax.ts` 解析/过滤纯函数族（tag:/type:/「精确短语」/组合语义/容错）+ SearchBar doSearch 后置过滤编排（token 路径索引零改动 / 短语内存过滤 / 纯操作符全量过滤）+ 帮助面板语法说明行。**索引层零触碰、零写零新增 IPC**。
8. **C59 拖拽增强（T08）**：白名单迁 shared/constants + `lib/drop-media.ts` 纯函数族（extractMedia/文案组合/护栏常量）+ 新频道 `media:saveMediaBytes` + media-service bytes 化保存函数 + MarkdownEditor onDrop/粘贴板分支扩展 + 200MB 护栏。
9. **C60 PDF 导出（T09）**：`exportCurrentHtml` 装配段抽取共享 + 新频道 `note:exportPdf` + **新主进程模块 `main/pdf-export.ts`**（隐藏 BrowserWindow + printToPDF + showSaveDialog + finally 清理必达 + 模块级 busy 锁，依赖注入可单测）+ 阅读区按钮 + 命令面板动作。
10. **C57 MCP 第二批（T10）**：wiki-links + preview-text + random-review 三模块整文件迁 shared/（零行为变更）+ `get_backlinks`（inByTarget 消费）+ `random_note`（pickRandomNote 复用）+ `list_todos` includeCompleted 增参。工具 11→13 全只读。

架构模式总结：渲染层三层不变；主进程延续薄桥 + core 服务惯例；C60 新增**主进程功能模块**先例（pdf-export.ts——ipc-handlers 已 900+ 行，独立模块 + 依赖注入缝为可测性而设，Electron 能力留主进程纪律强化）；数据写路径一律经既有公共方法（C59 媒体落盘 = media-service 既有语义延伸；C55/C58 仅 prefs 白名单文件内演进）；**本批零新增浮层、零新增 Esc 层**（C59 拖拽非浮层核实零插入；C62 色板复用既有 tagColorPicker 层仅做检查序位移——§8 终态序表）；浮层组件禁止自建 window Esc 监听约定延续。

**模块关系图**（本批新增/触碰模块与既有体系的关系；`«新»` 为本批新增，`«迁»` 为本批迁移）：

```mermaid
flowchart LR
    subgraph renderer["渲染层"]
        subgraph libs["lib 纯函数模块（node 可单测）"]
            QH2["query-history.ts（改：+removeQuery）"]
            VF["viewer-find.ts（改：options 第三参）"]
            SS2["«新» search-syntax.ts（shared）"]
            NL["«新» note-lock.ts"]
            DC["«新» delete-confirm.ts"]
            BS["«新» backup-status.ts"]
            DM["«新» drop-media.ts"]
            CMD["commands.ts（改：+2 动作）"]
            ST2["shortcut-table.ts（改：色板检查序位移）"]
            WL2["«迁» wiki-links.ts → shared/"]
            PT2["«迁» preview-text.ts → shared/"]
            RR2["«迁» random-review.ts → shared/"]
        end
        subgraph comps["components"]
            SB2["SearchBar.tsx（改：回填+✕+操作符编排）"]
            TMD["TagManageDialog.tsx（改：色点+色板复用）"]
            SB3["Sidebar.tsx（改：条件卸载）"]
            CP["CommandPalette.tsx（改：色点）"]
            VE2["ViewerEditor.tsx（改：锁定按钮/徽标+导出 PDF）"]
            VFB["ViewerFindBar.tsx（改：Aa/.* 按钮）"]
            ME2["MarkdownEditor.tsx（改：extractMedia 接线）"]
            SD2["SettingsDialog.tsx（改：最近备份行）"]
            SHD["ShortcutHelpDialog.tsx（改：语法说明行）"]
            TCP2["TagColorPicker.tsx（零改动复用）"]
        end
        STORE2["store.ts（改：locks/lastBackupAt 切片+tryBeginEditing+编排）"]
        APP2["App.tsx（改：bootstrap 轻提示）"]
        KB2["api/kb.ts（改：+4 方法包装）"]
    end
    subgraph main["主进程"]
        IPC2["ipc-handlers.ts（改：4 频道+装配）"]
        PDF["«新» pdf-export.ts（隐藏窗口+printToPDF）"]
        PRE2["preload/index.ts（改：+4 白名单）"]
    end
    subgraph core["core（纯 Node）"]
        PS2["prefs-service.ts（改：locks/lastBackupAt/setLock/removeQuery/setLastBackupAt）"]
        BSVC["backup-service.ts（改：prefs 注入+终态记录）"]
        MSVC["media-service.ts（改：saveVideoBytes/saveAudioBytes）"]
    end
    subgraph shared["shared（跨进程零依赖纯函数）"]
        CONS2["constants.ts（改：BACKUP_REMIND_DAYS+音视频白名单迁入）"]
        TYPES2["types.ts（改：PrefsData+2 字段/导出载荷）"]
        QH3["query-history.ts"]
        WKR["wiki-refs.ts（零改动，C56 消费）"]
        SS["search-syntax.ts «新»"]
        WLL["wiki-links.ts «迁»"]
        PTL["preview-text.ts «迁»"]
        RRL["random-review.ts «迁»"]
    end
    subgraph mcp["MCP 独立进程（零 Electron 依赖）"]
        TR2["tools-read.ts（改：+2 工具+includeCompleted）"]
    end
    QH2 --> SB2
    SS --> SB2
    NL --> STORE2
    DC --> STORE2
    BS --> APP2
    DM --> ME2
    VF --> VFB
    VF --> STORE2
    WKR --> STORE2
    CMD --> STORE2
    ST2 --> APP2
    TMD --> TCP2
    SB3 --> TCP2
    VE2 --> STORE2
    VFB --> STORE2
    ME2 --> STORE2
    SD2 --> STORE2
    SB2 --> STORE2
    STORE2 --> KB2
    KB2 --> PRE2
    PRE2 --> IPC2
    IPC2 --> PS2
    IPC2 --> MSVC
    IPC2 --> PDF
    IPC2 --> BSVC
    BSVC --> PS2
    PS2 --> QH3
    PS2 --> CONS2
    MSVC --> CONS2
    DM --> CONS2
    TR2 --> WLL
    TR2 --> RRL
    WLL --> PTL
```

#### 1.3 关键设计问题定夺（D1–D6）

**D1 C53 操作符解析口径与后置过滤编排定夺**（详见 §1.10）：

- **解析纯函数落位 = `src/shared/search-syntax.ts`**（PRD 明示 shared；C57 P1 MCP search_knowledge 参数双端同源预留 + query-history 先例同向）。导出面：`parseSearchSyntax(raw): SearchSyntaxAst`（提取）+ `filterHitsBySyntax(hits, notes, ast): SearchHit[]`（token 路径后置过滤）+ `buildOperatorHits(notes, ast): SearchHit[]`（纯操作符路径候选构造）——三函数全部零依赖纯函数（SearchHit/Note 类型来自 shared/types），node 可单测。
- **词法口径**：查询串按空白切分扫描；`"…"` 双引号段 = 精确短语（**引号内一律按字面取值——含 `tag:`/`type:` 前缀字面、含保留字，无转义语法**；未闭合引号 → 自引号起至查询尾整体容错为普通 textToken（不吞后续已切分 token——扫描序天然达成，口径单测钉死））；`tag:`/`type:` 前缀判定 = token 起始段（`toLowerCase()` 后 `startsWith('tag:')`/`startsWith('type:')`——**操作符名大小写不敏感**，`TAG:报销` 合法）；值 = 前缀后剩余段 trim；空值（`tag:` 后无内容或纯空白）→ 记 `emptyTag`/`emptyType` 标志。
- **组合语义（AST 钉死）**：`{ textTokens: string[], tags: string[], types: NoteType[], phrases: string[], emptyTag: boolean, emptyType: boolean }`——**跨类型 = AND、同类型多值 = OR**（tag:a tag:b = a 或 b；type:note type:link = note 或 link）；`emptyTag`/`emptyType` 任一为 true → 整体空候选集（零结果诚实口径——`type:` 非法枚举值同样归并 `emptyType`，两态口径单测分列）；textTokens 保持输入序（供索引路径 join）。
- **后置过滤编排落点 = SearchBar `doSearch` 内增量分支**（渲染层唯一搜索入口，store 无 search 动作——doSearch 直调 kb.search 现状；编排纯逻辑全部下沉 shared 纯函数，doSearch 仅做 IO 编排）：
  - `parseSearchSyntax(trimmed)` → 无操作符且无 empty 标志（`tags/types/phrases` 全空且 !emptyTag && !emptyType）→ **现状路径字节级直通**（`kb.search(trimmed)` 原样——零回归主断言）；
  - 有操作符且 `textTokens.length > 0` → `kb.search(ast.textTokens.join(' '))`（索引路径口径零改动：多词 AND 语义由 textTokens 承载、limit 50 原样）→ `filterHitsBySyntax(hits, store.getSnapshot().notes, ast)` 内存后置过滤（tag = 笔记 tags 数组含某值、**大小写敏感精确**（与侧栏过滤 `meta.tags.includes` / sanitizeTags 口径一致）；type = `meta.type` ∈ types；短语 = 任一短语对 `Note.body` **大小写不敏感子串**（C37/C48 口径一致）——**body 原文匹配不做围栏排除**（搜索为全文语义，C37 文内搜索对围栏内文本同样命中，口径单测钉死）；Note.body 全量在内存零 IPC（C01 先例））；
  - 有操作符且 `textTokens.length === 0`（纯操作符）→ 不调索引：`buildOperatorHits(notes, ast)` = 全活跃笔记（store.notes，不含回收站——trashNotes 独立切片天然排除）经同一过滤谓词 → 映射 `{ id, snippet: '', score: 0 }` → **显式按 updatedAt 倒序排序**（store.notes 现序即倒序——§1.1-⑬，显式排序为 sort 配置漂移防御，口径单测钉死）；
  - `emptyTag/emptyType` → 短路 `hits = []`（不发索引请求——零结果诚实）。
- **searchQuery 派生口径（S2 定夺，登记 UNCLEAR-2）**：`ast.textTokens.length > 0 ? textTokens.join(' ') : trimmed`——混合查询用 token 串（snippet `<mark>` 高亮对齐索引词 + `openNoteAndLocate` 定位可用 + C48 命中预览 body 词一致）；纯操作符用原串（头部「搜索「tag:报销」」展示最诚实；snippet 空、定位意图 trim 后查原串零命中 → 自然降级普通打开；C48 面板不弹——可接受）。
- **limit 50 交互 = 如实缩减非缺陷**（OQ1③ 批准口径）：索引路径后置过滤后条数可能 < 50——文档与提交说明披露；索引层（tokenizer/InvertedIndex/search-service）**零触碰**。
- **与侧栏过滤/高级过滤边界**：搜索模式下侧栏 filterType/filterTag 现状不参与（computeVisibleIds L1077 搜索分支直返 hits ids——零改动）；ItemList L445 `filterHitsByAdvanced` 对 searchHits 的组合过滤**继续叠加生效**（操作符过滤发生在 hits 生成时、高级过滤发生在渲染时——串联 AND，边界清晰零改动）。
- **历史联动**：`recordQuery(trimmed)` 照旧记录**原始查询串**（C47 链路零改动——重搜经下拉回放全语义）；**C61 回填（T01 先行）与操作符天然协同**：历史项原文（含操作符）回填输入框 → doSearch 全语义重放。
- **P1 裁量**：输入联想提示（tag: 弹候选）顺延（搜索建议域 M11/批次 4 复评协同）；`file:` 操作符结论记录在案不实现（文件名 UUID 无路径语义——PRD 明示）。

**D2 C55 锁定语义边界与统一守卫抽象定夺**（详见 §1.7）：

- **守卫抽象 = 收敛单一入口 `tryBeginEditing(id, extraPatch?)`（store 内私有编排 + shared 可测判定）**：现有六处 `store.set({ editing: true, ... })` 置位点（§1.1-①）**全部收编**经该入口——锁定判定纯函数 `isNoteLocked(locks, id)` 落 `src/renderer/lib/note-lock.ts`（连同拦截文案常量 `LOCK_BLOCKED_MESSAGE = '该笔记已锁定，请先解锁再编辑。'`），node 可单测；入口收敛同时达成「未来新入口经评审约定引用守卫」的防漂移纪律（PRD 风险 2 缓解）。
- **逐入口定夺表（§5-7 清单一处不漏 + 语义边界）**：

  | 入口 | 现状 | 锁定语义定夺 | 理由 |
  |---|---|---|---|
  | `startEditing()` L524（编辑按钮/note.edit 命令） | selected 笔记进编辑态 | **守卫**：selected 在 locks → 不进入 + 状态栏拦截文案 | 主误改路径（P0 本体） |
  | `openInboxNote` 已有篇 L874 | selectNote + editing | **守卫**：命中锁定收件箱 → 拦截文案不进编辑态 | 可达锁定笔记的既有篇路径 |
  | `openDailyNote` 已有篇分支 L786-789 | 只 selectNote 不进编辑态 | **无需守卫**（阅读不受锁定影响——PRD 范围外「只拦编辑」） | 零编辑态 |
  | `openDailyNote` 新建分支 L799 / `createBlankNote` L769 / `createNoteFromUnresolved` L906 / `createNoteFromTemplate` L939 | 新建笔记进编辑态 | **经 tryBeginEditing 收编但恒放行**（新 id 不可能在 locks）——收编为防漂移，非行为变更 | 新建目标非锁定笔记（PRD 边界④） |
  | quick-capture 追加（captureFragment → update 收件箱 body） | 后台追加 | **豁免**（不拦截） | 见下「豁免面裁定」 |
  | C43 引用改写（RenameRefsService 触碰被引用笔记 body） | 批量改写 | **豁免**（不跳过锁定笔记） | 见下 |
  | 文件夹导入（import） | 新建笔记 | **豁免**（新建目标非锁定笔记） | 同上 |
  | MCP update_note / 思源拉取覆写 / 删除锁定笔记 | — | **豁免/不拦截**（PRD 边界①②③逐字） | 外部治理通道/既有语义/回收站可还原 |

- **豁免面裁定（锁定语义边界核心定夺，登记 UNCLEAR-4）**：锁定语义 = **「编辑态误改防护」而非「一切写入禁行」**——判定基准三条：① 写路径是否用户显式意图动作（quick-capture 按 Enter 捕获、C43「同步更新引用」经确认框明示、导入/MCP/拉取均显式或外部治理）；② PRD §5-7 守卫清单是否列入（清单只含编辑态置位点）；③ 既有防护是否充分（删除有回收站、改写有确认框与结果披露）。三条均指向豁免——**quick-capture 追加与 C43 改写不因锁定拦截**；若用户要求「锁定即一切写入豁免拦截」，改动面 = captureFragment/RenameRefsService 前置过滤（store 层 refIds 过滤锁定项一行 + 文案披露调整，M 级）——默认口径从简。
- **状态存储与形态**：prefs `locks: string[]`（version=2 只增不 bump；normalize = toStringArray 同款 + 非字符串项剔除；**陈旧 id 无害保留不剪枝**——剪枝需删除路径挂钩收益低，口径单测钉死；PREFS_VERSION 与 v1 迁移分支零改动）；**不进 front-matter/`noteFingerprint`/同步记录**（思源零破坏红线——OQ3① front-matter 方案显式排除）。
- **IPC 契约**：`prefs:setLock` 频道（一动作一频道惯例；载荷 `{ id: string; locked: boolean }`——id UUID 校验 ValidationError 中文，togglePin 先例）+ preload 白名单 + ipc-contract 断言 + PrefsService.`setLock(id, locked)` 方法（enqueue 串行落盘 + 返回 PrefsData 全量——setTagColor 同构）。
- **UI 形态**：阅读区操作行「锁定/解锁」按钮（.btn 家族与「编辑」同族位——文案/title 定稿见 PRD）+ meta 行「已锁定」徽标（与类型徽标 `badge badge-{type}`/同步徽标 `badge-sync` 同族形态，新 token 弱化样式 + 暗色覆盖 + COLOR_TOKENS 名单）；状态栏三文案定稿「已锁定」「已解锁」「该笔记已锁定，请先解锁再编辑。」。
- **P1 裁量**：命令面板 `note.lockToggle`（label 动态「锁定当前笔记」/「解锁当前笔记」，keywords 含锁定/解锁/保护）**做**（低成本）；列表行悬停锁定标记**顺延**（ItemList 多分支渲染面——本批掩盖史纪律域，克制登记 UNCLEAR-7）。

**D3 C58 prefs 字段节奏与备份终态记录定夺**（详见 §1.6）：

- **lastBackupAt 写入时机 = 备份任务成功终态**（忠实口径）：backup-service `!agg.cancelled` 且 manifest 原子写成功处（L337-355 实读段）→ `prefs.setLastBackupAt(new Date().toISOString())`——**取消/失败不记录**；写入 **best-effort**（try/catch 吞错不阻断备份主流程——备份成功不因 prefs 写失败而失败，登记 UNCLEAR-6）。
- **core 服务间装配（零新增 IPC）**：`BackupService` 构造 options 增可选 `prefs?: PrefsService`（fixtures L92 与 ipc-handlers L162 两处装配点同步——createCoreServices 中 prefs L158 先于 backup L162 创建，注入序天然成立）；`PrefsService.setLastBackupAt(iso: string | null)` 方法（enqueue 串行 + 落盘 + 无 IPC 频道——主进程侧直调非渲染通道场景，PRD 明示）。
- **StorageReport 扩展 = 复用既有（偏差登记 §5-1）**：PRD「新增 historyBytes/historyCount」与 0.10.0 既有 `HistoryStats.files/bytes` 重叠——**零新增字段、零新增统计逻辑**；设置面板「版本历史快照」行已存在（篇·份·体积已渲染）——本批只新增「最近备份」行（`lastBackupAt` 切片 → formatLocalDateTime 或「尚未备份」）。性能护栏：既有 `history.stats()` 只在 inspect() 时执行（设置面板打开 + watcher 防抖联动——既有节奏零新增扫描面）。
- **启动轻提示编排**：判定纯函数 `backupReminderText(lastBackupAt, now, thresholdDays?)` 落 `src/renderer/lib/backup-status.ts`（null → 「尚未备份知识库，可在设置中「备份」。」；`diffDays = Math.floor((now - t) / 86_400_000)`（足 24h 计——登记 UNCLEAR-5 口径）> BACKUP_REMIND_DAYS(30) → 「距上次备份已 {n} 天，可在设置中「备份」。」；否则 null 静默）+ `formatLocalDateTime(d): string`（yyyy-MM-dd HH:mm 本地时区零填充——templates.localTimeLabel 同族手法）；接线 = App.tsx bootstrap 末尾（refreshNotes 后）读 store.lastBackupAt 切片判定 → statusMessage info——**每次启动至多一次天然达成**（bootstrap 单次）、非模态不打断、不影响既有启动链路（判定异常 try/catch 静默）。
- **同会话刷新**：备份终态（BackupDialog 终态处理点）增 `refreshNotes()` 调用——refreshNotes 内 prefsGet 联动搭车（store L449-450）即刷 `lastBackupAt` 切片 → 设置面板「最近备份」行即时（P1 达成，零新机制）。

**D4 C59 media bytes 化通道与护栏定夺**（详见 §1.11）：

- **通道定夺 = 新频道 `media:saveMediaBytes`**（一动作一频道惯例；**非**扩展 saveImage 频道族——saveImage 载荷语义为图片魔数探测 + images 目录，视频/音频目录与校验口径不同构；`<域>:<动作>` 命名族 media:saveVideoCopy 等先例）。载荷 `{ noteRel: string; kind: 'video' | 'audio'; fileName: string; data: Uint8Array }`（fileName = 拖入文件原名——扩展名判定的唯一来源；data 结构化克隆同 saveImage 先例 §1.1-⑲）→ 返回相对路径 string（saveImage 同构信封）。
- **护栏落点 = 渲染层前置 200MB**（`MEDIA_DRAG_MAX_BYTES = 200 * 1024 * 1024` 落 drop-media.ts——渲染层独有消费，不进 shared/constants）：`file.size > 阈值` → 该文件不进插入流程 + 状态栏「已跳过 {k} 个超过 200MB 限制的文件」（k 为护栏跳过计数）；IPC 大缓冲内存压力如实披露（既有视频保存为路径式磁盘复制，拖拽 bytes 过 IPC 为新增面——PRD OQ7 口径）；主进程侧 media-service 不再重复限长（护栏语义 = 交互护栏非安全边界，登记 UNCLEAR-8；流式通道升级留后续演进）。
- **media-service bytes 化新函数**：`saveVideoBytes(noteRel, buffer, fileName)` / `saveAudioBytes(...)`——镜像 saveVideoByCopy 的校验（`extname(fileName).toLowerCase()` ∈ 白名单否则 ValidationError 中文同文案口径）与命名（nextIndex + vault.videoRelPath/audioRelPath + mkdir），落盘用 `safeFs.writeBufferAtomic`（saveImage 同款 tmp+rename——bytes 已在内存无流式管线）。
- **白名单迁 shared/constants**：`VIDEO_EXTS`/`AUDIO_EXTS` 自 core/media-service 迁 `src/shared/constants.ts`（渲染层 drop-media 与 core media-service 双端同源——**core import shared 方向合法、渲染层不得反向 import core**；media-service 改 import 路径零行为变更，既有测试联动）。extractMedia 扩展名判定 = `name.toLowerCase()` 末段 `.` + ext ∈ 白名单（**.MP4/.WAV 大写形态入流程——大小写不敏感口径单测钉死**）；图片分支维持 `file.type.startsWith('image/')` MIME 判定零改动（extractImages 既有口径）。
- **插入引用语法**：视频/音频与图片同族 `insertAtCursor('\n![](' + rel + ')\n')`——video-note.ts 既有媒体内嵌形态 `![](media/videos/…)` 同款（§1.1 实读）；渲染层既有媒体内嵌管线对 videos/audio 相对路径的呈现为既有语义（零新渲染面）。
- **onDrop/粘贴板编排**：`handleDroppedMedia(files)` 取代 handleImages 调用位（onDrop L170-172 与粘贴板 L195-198 两分支同构接入）——extractMedia 三分组（images/videos/audios + ignored 静默）→ 护栏过滤 → 逐组落盘（图片走既有 kb.saveImage 通道零改动；视频/音频走新频道）→ 全部插入光标 → 状态栏三态文案（组合纯函数 `buildDropInsertMessage(img, media)`：仅图 → 现状文案逐字；仅音视频 → 「已插入 {n} 个视频/音频文件（保存笔记后生效）」；混合 → 「已插入 {n} 张图片、{m} 个视频/音频文件（保存笔记后生效）」）。**失败口径与图片分支同构**：整批 try、任一失败 → 状态栏错误（简体中文 + 原因）不静默丢弃、已插入部分保留（笔记态由用户决策保存）。
- **P1 裁量**：粘贴板音视频**做**（同构接入低成本）；跳过文件披露（非白名单「已跳过 {k} 个不支持的文件」）**顺延**（文案未定稿 + 静默跳过与图片分支现状同构，登记）。

**D5 C60 printToPDF 隐藏窗口纪律与编排定夺**（详见 §1.12）：

- **新主进程模块 `src/main/pdf-export.ts`**（非 ipc-handlers 内联——900+ 行文件克守 + 可测性）：导出 `exportPdfFromHtml(opts, deps?)`——**依赖注入缝**（deps 可选：`createWindow/loadFile/printToPdf/showSaveDialog/scanDir/rmTmp/mkdirTmp`，缺省真实实现）：单测以 mock deps 钉死编排（取消静默/失败中文/busy 互斥/清理必达三路径），实机为隔离手工验证项（PRD 口径）。
- **编排链（OQ8 批准主案）**：模块级 `busy` 布尔（单任务锁——占用中抛 CoreError 中文「已有 PDF 导出任务进行中」，备份/还原任务锁同款语义）→ 渲染层已生成自包含 HTML（装配段抽取共享，见下）→ 临时文件 `join(tmpdir(), 'kb-export-<pid>-<ts>.html')` 写入 → `new BrowserWindow({ show: false })` → `await win.loadFile(tmp)`（**loadFile Promise 语义 ≡ did-finish-load**——Electron 33 官方口径，PRD「did-finish-load 后调用」等价达成，登记 UNCLEAR-10）→ `webContents.printToPDF({ printBackground: true, pageSize: 'A4', displayHeaderFooter: false })`（背景保留 = 「接近阅读区」口径）→ `dialog.showSaveDialog({ defaultPath: join(lastDir ?? app.getPath('home'), fileName), filters: [{ name: 'PDF', extensions: ['pdf'] }] })` → 取消 → return null（**静默**）；确认 → `fsp.writeFile` Buffer 落盘 → 返回 `{ fileName }` → **finally：隐藏窗口 destroy + 临时文件 rm（成功/失败/取消三路径清理必达红线）**。
- **命名职责留主进程（偏差登记 §5-4）**：`ExportNaming.sanitizeFileStem(title, noteId)` + lastDir 目录扫描 `.pdf` 同名集合（小写不敏感，export:html L913-918 同款）+ `uniqueFileName(stem, taken, '.pdf')`——渲染层无目录扫描能力，PRD 载荷「html + suggestedName」调整为 `{ title, noteId, html, lastDir }`（lastDir = store.exportLastDir 会话记忆同族传入，showSaveDialog defaultPath 消费）。
- **渲染层装配段抽取（exportCurrentHtml 重构，零行为变更）**：store 内抽取 `assembleExportHtml(note, opts): Promise<{ html, stats }>`（现函数体 ①媒体预解析 ②rewrite ③静态标签 ④buildExportHtml 段——kbmedia fetch/8MB 护栏/占位口径原样）；`exportCurrentHtml` 改调抽取函数（目录选择与 kb.exportHtml 段保留）；新动作 `exportCurrentPdf()` = 守卫（selected 非 null 且非编辑态——exportCurrentHtml 同款）→ assembleExportHtml → `kb.exportPdf({ title, noteId, html, lastDir })` → 成功状态栏「已导出 PDF」/ null 静默 / 异常 run 落状态栏中文；`exportPdfRunning` 任务锁布尔（busy 口径——按钮与命令面板动作置忙防御，主进程锁双保险）。
- **隐藏窗口 webPreferences 口径**：`{ show: false, webPreferences: {} }`（loadFile 本地文件、无 preload/无 node 集成——打印源为自包含静态 HTML，最小面；S4 安全走查项，登记 UNCLEAR-11）。
- **入口双落位**：阅读区操作行「导出 PDF」按钮（「⇗ 导出」相邻同族 .btn；title 定稿「将当前笔记导出为 PDF 文件」）+ 命令面板 `note.exportPdf`（when: selected !== null && !editing——note.exportHtml 同款守卫）。

**D6 C57 wiki-links 迁移重构置末口径与 C62 层序定夺**：

- **迁移面 = 三模块整文件迁移（零行为变更重构，todo-extract C49 先例同款）**：① `wiki-links.ts`（PRD 本体）——依赖 preview-text（§1.1-⑨）故 ② `preview-text.ts` **连带必迁**（batch2 D5「容量 = 2 模块」预判证实）；③ `random-review.ts` **同源增迁**（C57 random_note「与 C36 同源语义」最优落法 = 复用 pickRandomNote 可注入随机源，而非 MCP 侧复制——登记偏差 §5-5）。迁移执行 = `git mv` 三模块 + 三测试文件 → `src/shared/` 与 `src/shared/__tests__/`；模块内 import 改址（wiki-links：`../../shared/constants` → `../constants`、`../../shared/types` → `../types`、`./preview-text` 同目录不变；preview-text/random-review 零内部依赖核实）；消费方 import 改址清单（实读 + S4 grep 补全）：wiki-links ← LinkPanel L12 / ViewerEditor L23 / url-sanitize L20 / wiki-links.test / url-sanitize.test；preview-text ← HoverPreviewCard L9 / ItemList L40 / ViewerEditor L26 / advanced-filter（正则集）/ 及其测试；random-review ← commands.ts L26 / random-review.test。**既有 wiki-links 48 例测试迁移钉死不回归**（git rename 核实惯例）。
- **与 C56（T05）迁移面冲突预判 = 零冲突**：C56 消费 `shared/wiki-refs.ts`（C43 资产，**独立模块**——本批零触碰）；T10 迁移的 wiki-links/preview-text 与 wiki-refs 无 import 关系（实读核实 wiki-refs 依赖面仅 shared/types）；施工序 T05 先于 T10 天然错峰。
- **置末口径**：T10 迁移触及渲染层 ~7 消费方 + 跨进程构建面，避免与 T09 隐藏窗口新形态相邻叠加（PRD 排序原则⑤）；预留兜底验证时间（C49 T09 后置先例同款）。
- **C62 色板层序定夺（同列 D6——浮层域相邻裁定）**：TagManageDialog（modal z100）内复用 store 驱动 TagColorPicker（z44/45）三件配套——① Sidebar 挂载点条件卸载（`tagManageOpen` 期间不渲染，避免双挂载双 backdrop）；② 对话框内挂载位提层 CSS（`.tag-manage-modal .tag-color-backdrop { z-index: 101 } .tag-color-picker { z-index: 102 }` 局部覆盖——阶梯登记 §8）；③ **closeTopLayer 的 tagColorPicker 检查自 advancedFilter 后移至浮层组末（renameConfirm 之后）**——修复「对话框内色板打开时 Esc 先关对话框」层序错误（§1.1-⑮ 实读依据；z100 对话框视觉恒在 z45 色板之上，先关上层正确）。序表四处同步（shortcut-table 头注序表 + closeTopLayer + overlayOpen 名单——**名单 17 项不变**（色板非模态先例）+ shortcuts.test 清单）。既有侧栏场景回归：色板打开时上层对话框（settings/backupDialog 等）Esc 先关对话框——与现状一致或更正确（现状这些层本就排在色板检查之前）。
#### 1.4 C61 搜索历史体验修复（T01）

##### 1.4.1 回填修复（观察项转化，一步增量）

- **修复点 = `research(q)`（SearchBar L97-102）内增 `setInput(q)`**：下拉项点击与 ↑↓+Enter 选中共用 research——**先回填输入框（受控值）再 doSearch(q)**（搜索模式/高亮/历史去重置顶/退出重置全语义零改动，C47 链路本体不动只增一步）；回填词 = 历史项原文（pushQuery trim 后形态）。现状「点历史项输入框仍为空」的 batch2 §6-2② 观察项就此闭合。
- 分支来源断言口径：回填后输入框值与「手敲同词」路径产物一致（同走 doSearch、同 input 受控）；✕ 按钮点击目标与「清除记录」项点击目标区分断言（stopPropagation——✕ 不触发行点击重搜）。

##### 1.4.2 单项删除（removeQuery 全链）

- **纯函数（`src/shared/query-history.ts` 增补）**：`removeQuery(history: string[], q: string): string[]`——q trim 后与历史项大小写敏感比对（pushQuery 去重口径同款）；命中 → 返回剔除后的**新数组**（不可变）；不存在 → **原数组引用直返**（pushQuery 空写入先例同款 no-op 断言）；trim 空 → no-op 原引用。
- **PrefsService.removeQuery(q)**：removeQuery 纯函数应用 → enqueue 串行 + save 落盘 → 返回 PrefsData 全量（recordQuery 同构；空查询/不存在项原样返回不落盘——空写入零 IO）。
- **IPC 频道定夺 = 新频道 `prefs:removeQuery`**（一动作一频道惯例——setTagColor/togglePin 先例；recordQuery 保持「记录」单语义，其 clear 两态先例不扩展为三态；载荷 `{ query: string }` → PrefsData；契约链五件：ipc.ts 频道常量 + KbApi + preload 白名单 + ipc-handlers handle + kb.ts 包装 + ipc-contract 显式断言增量）。
- **UI（SearchBar 下拉项）**：每项行尾增「✕」按钮（零资源字符图标；**仅悬停/键盘聚焦项可见**——CSS `:hover`/聚焦类口径，常态隐藏占位零布局抖动）；点击 → `run` 包裹 `kb.removeQuery(q)` → `store.set({ recentQueries: data.queries })`；**无确认框无状态栏提示**（视觉消失即反馈——OQ9② 批准口径，与「清除记录」有提示口径区隔记录在案）；e.stopPropagation 防触发行重搜。
- **P1 键盘流闭环做**：输入框 onKeyDown 扩展——`recentOpen && recentIndex >= 0 && e.key === 'Delete'` → 删除该条（同 ✕ 通道）+ recentIndex 收敛（删末项后回退）；其余键位现状零回归（Esc 先关下拉/↑↓ 导航口径不动）。
- 零笔记写入零新存储（prefs queries 既有字段）；C47 既有行为零回归（记录时机/上限 10/去重置顶/清除记录全链断言）。

#### 1.5 C62 标签颜色体验增强（T02）

- **TagManageDialog 标签行接入（C40 资产复用）**：`tag-manage-list` 每项行前——有色标签渲染色点（`<span className={`tag-color-dot tag-color-${key}`} aria-hidden="true" />`，Sidebar L101 同款类族零新 CSS 主体）；行悬停显现「颜色」按钮（`.tag-color-btn` 同族，title 定稿「颜色」——侧栏同款）→ 点击 `openTagColorPicker(tag)`（store 既有动作）并记录行锚点 rect；色板浮卡 = **TagColorPicker 组件零改动复用**（store 驱动 tagColorPickerTag + 锚点 fixed 定位；含「无颜色」项）；设色/清除即写 prefs（setTagColor 既有频道零新增）+ tagColors 切片实时刷新对话框内色点（useApp 订阅天然联动）。
- **三件配套（D6 定夺）**：Sidebar 挂载点 `tagManageOpen` 期间条件卸载（防双挂载）；TagManageDialog 内挂载 `<TagColorPicker anchor={pickerRect} />` + 对话框容器增类名（局部提层 CSS z101/102——阶梯登记 §8）；closeTopLayer tagColorPicker 检查序位移至浮层组末（**Esc 层序正确性修复**：色板开着时先关色板再关对话框）。
- **命令面板色点**：CommandPalette 行渲染扩展——`filter.tag.*` 项（commands.ts L187-196 动态生成，id 前缀可判）且 `tagColors[tag]` 有色 → label 前渲染色点（行内 `.tag-color-dot tag-color-{key}` CSS 圆点 ≤8px 零图片资源；数据源 = store tagColors 既有切片 C46 联动零新增）；**命令动作结构零改动**（色点为 CommandPalette 渲染层派生，不动 CommandAction 类型——S2 定夺：动作结构增元数据字段需全动作面联动，渲染派生最小面）。无色标签项零变化。
- 零新存储零新 IPC（setTagColor 既有频道）；零笔记写入；C46 侧栏色点行为零回归（断言：侧栏设色 → 对话框/面板同步显色）。
- 单测口径：色点数据映射复用断言（tags↔colors——C46 资产同源，零新纯函数）；命令面板动作为纯函数产出断言（动作结构零改动 → 断言 filter.tag.* 项生成口径不变 + 色点渲染为组件层隔离手工）；层序断言更新（shortcuts.test——tagColorPicker 检查序位移后既有断言受控联动，登记）。

#### 1.6 C58 备份状态与存储体检增强（T03）

##### 1.6.1 prefs 字段与备份终态记录（D3 落地）

```ts
// src/shared/types.ts（PrefsData 再扩展——同 v2 不再 bump，C55 locks 同款节奏）
export interface PrefsData {
  version: number; pins: string[]; recent: string[];
  tagColors: Record<string, string>; queries: string[];
  /** 最近一次成功备份时间（ISO 8601 UTC；null = 从未备份；0.14.0 批次 3 C58 新增，
   *  仅备份成功终态写入——取消/失败不记录；core 直调非 IPC 场景） */
  lastBackupAt: string | null;
}
```

- normalize：v2 文件缺字段补默认 null；非字符串值（含意外形态）回落 null（宽松口径——时间串格式不校验，展示层格式化容错）；emptyPrefs 形状联动；**quarantine/v1 迁移分支零改动**（version=2 字段演进不触发——C46/C47 红线纪律延续）。
- `PrefsService.setLastBackupAt(iso: string | null): Promise<PrefsData>`（enqueue 串行 + 落盘；**零新增 IPC 频道**——core 服务间直调）。
- `BackupService` 构造 options 增 `prefs?: PrefsService`；终态记录点 = `!agg.cancelled` 且 manifest atomicWrite 成功后（L337-355 实读段尾）：`await this.prefs?.setLastBackupAt(new Date().toISOString())` best-effort（catch 吞错——备份主流程零打扰）；`prefs` 缺省未注入时静默跳过（测试夹具旧装配兼容）。装配点两处同步：ipc-handlers createCoreServices L162（prefs L158 先建）、fixtures L92。

##### 1.6.2 设置面板与启动轻提示

- 「最近备份」行（SettingsDialog 存储体检分区，版本历史快照行之后/数据备份行之前）：form-label「最近备份」+ 值 = `lastBackupAt` 非 null → 「最近备份：{yyyy-MM-dd HH:mm}」（formatLocalDateTime 本地时区）/ null → 「尚未备份」；**历史快照行零改动**（既有「版本历史快照」行已含份数与体积——D3 复用定夺）；watcher 联动刷新沿用既有防抖（零新联动语义）。
- `src/renderer/lib/backup-status.ts`（新纯函数模块）：`BACKUP_REMIND_DAYS = 30` 进 `src/shared/constants.ts`（阈值常量单一来源）；`formatLocalDateTime(d: Date): string`；`backupReminderText(lastBackupAt: string | null, now: Date): string | null`——null → 「尚未备份知识库，可在设置中「备份」。」；解析失败（非法时间串）→ null 静默（防御）；`Math.floor((now.getTime() - t.getTime()) / 86_400_000) > 30` → 「距上次备份已 {n} 天，可在设置中「备份」。」；否则 null。固定时钟注入单测（29/30/31 天边界钉死）。
- 启动接线（App.tsx bootstrap）：refreshNotes 后读 `store.getSnapshot().lastBackupAt` → `backupReminderText` 非 null → `store.set({ statusMessage: { kind: 'info', text } })`——状态栏轻提示非模态；**每次启动至多一次**（bootstrap 单次执行天然达成）；整体 try/catch 静默（提示失败不影响启动链路）。store 增 `lastBackupAt: string | null` 切片 + refreshNotes prefsGet 联动搭车（L449-450 同款一行扩展；bootstrap 降级对象读取 `?? null` 防御——§1.1-⑯）。
- 备份终态刷新：BackupDialog 备份成功/失败/取消终态处理点（组件本地态收敛处）增 `void refreshNotes()`——prefsGet 搭车即刷切片（设置面板开着时「最近备份」行即时——P1 达成）。

#### 1.7 C55 笔记锁定（T04 · P0）

##### 1.7.1 prefs 字段与 IPC 契约链

- `PrefsData.locks: string[]`（笔记 id 清单；normalize = toStringArray 同款 + 非字符串剔除；**陈旧 id 无害保留不剪枝**——口径单测钉死；v2 文件缺字段补默认 `[]`）。
- `PrefsService.setLock(id: string, locked: boolean): Promise<PrefsData>`——id UUID 形态校验（ValidationError 中文，togglePin 先例）；locked=true 且不在列 → push；false 且在列 → 剔除；幂等（重复锁定/解锁 no-op 仍落盘一致）；enqueue 串行 + 原子写 + 返回全量。
- IPC `prefs:setLock` 频道（载荷 `{ id, locked }`）+ preload + ipc-handlers handle + kb.ts 包装 + ipc-contract 断言——契约链五件同款。
- store：`locks: string[]` 切片（refreshNotes prefsGet 搭车）+ 动作 `setLock(id, locked)`（kb 调用 → 切片更新 → 状态栏「已锁定」/「已解锁」；失败 run 落状态栏）。

##### 1.7.2 守卫收敛与入口 UI

- `src/renderer/lib/note-lock.ts`（新）：`isNoteLocked(locks: string[], id: string): boolean` + `LOCK_BLOCKED_MESSAGE = '该笔记已锁定，请先解锁再编辑。'`——纯函数单测钉死。
- store 私有 `tryBeginEditing(id: string, extraPatch?: Record<string, unknown>): boolean`：`isNoteLocked(store.getSnapshot().locks, id)` → 拦截（状态栏 LOCK_BLOCKED_MESSAGE + return false）；否则 `store.set({ editing: true, focusMode: false, ...extraPatch })` → true。**六处置位点全量收编**（D2 定夺表）：startEditing（selected 非 null 时守卫）、openInboxNote 已有篇、openDailyNote 新建分支、createBlankNote、createNoteFromUnresolved、createNoteFromTemplate（后四者恒放行——收编防漂移）。startEditing 语义细节：`focusMode: false` 互斥收敛保持（现行为）。
- 阅读区操作行：「锁定/解锁」按钮（「编辑」按钮同族 .btn 位——文案定稿未锁定态「锁定」/已锁定态「解锁」；title 定稿「锁定笔记，防止误改」/「解锁笔记」）；meta 行「已锁定」徽标（`badge badge-lock` 同族形态——类型徽标 L488/同步徽标 L495 之后渲染；新 token `--badge-lock` 弱化样式分区 + 暗色覆盖 + COLOR_TOKENS 名单）。
- 命令面板 `note.lockToggle`（P1 做）：label 动态「锁定当前笔记」/「解锁当前笔记」（selectedPinned 同款动态 label 先例）；keywords 含「锁定/解锁/保护」；when: selected !== null。
- 边界口径五条（OQ3 批准逐项落实）：删除不拦截（deleteSelected 零改动）；MCP update_note 不约束；思源拉取覆写零改动；新建不受影响；锁定态仅存本地 prefs。
- **分支来源断言口径**：拦截分支（状态栏「该笔记已锁定，请先解锁再编辑。」）与直通分支（进入编辑态）以状态栏文案特征区分；meta 徽标断言与既有类型徽标/同步徽标渲染分支区分（`badge-lock` 类特征——同族形态多分支 P3-2 纪律）。

#### 1.8 C56 删除引用披露（T05）

##### 1.8.1 文案与计数纯函数

- `src/renderer/lib/delete-confirm.ts`（新，node 可单测）：

```ts
/** 删除确认文案：refCount=0 → 现状文案字节级零回归；>0 → 追加警示行（\n 分隔——window.confirm 呈现为隔离手工验证项） */
export function buildDeleteConfirmText(title: string, refCount: number): string {
  const base = `确认删除「${title}」？将移入回收站，可一键还原。`;
  if (refCount <= 0) return base;
  return `${base}\n另有 ${refCount} 篇笔记引用了 [[${title}]]，删除后这些链接将成为未解析链接。`;
}
```

- **计数口径（复用 C43 资产 + 排除自身）**：`scanWikiTitleRefs(store.getSnapshot().notes, title)`（shared/wiki-refs L129——围栏/行内代码/`![[` 排除口径零改动；数据源 = 内存活跃笔记全量零 IPC，回收站天然排除——trashNotes 独立切片）→ **`.filter(id => id !== selected.meta.id)` 排除被删笔记自身**（自引用不计入「另有 N 篇」——C43 含自身口径的差异点，单测钉死）→ n = 过滤后去重 id 数（scanWikiTitleRefs 产出已去重保序）。歧义同名标题按 C01 口径如实计入（引用同标题者均计入——宁多勿漏诚实披露，OQ4③）。
- 编排纯函数可测面：`countTitleRefs(notes, title, excludeId)` 薄包装落 delete-confirm.ts（或 store 内联 + 纯函数层断言——实现取薄包装，编排单测免 store 依赖）。

##### 1.8.2 deleteSelected 接线

- 现流（L945-959）改造为：脏草稿守卫（intent=delete）**先行口径零改动** → `let confirmText` 计算——try { refCount = countTitleRefs(...) ; confirmText = buildDeleteConfirmText(title, refCount) } catch { confirmText = buildDeleteConfirmText(title, 0) }（**披露计算异常 → 降级现状文案不阻断删除**——防御口径单测钉死）→ `window.confirm(confirmText)` → 后续 kb.deleteNote 链路零改动（**只增披露信息，不增交互步骤、不改删除行为**——OQ4① 批准口径）。
- P1 裁量：批量路径（BulkActionBar「移入回收站」→ bulkTrashSelected）披露**顺延**（合计去重计数需批量确认文案改造——本批范围纪律，登记 UNCLEAR-8）；引用清单展开（对话框化升级）顺延观察。
- **分支来源断言口径**：「删除确认」「未保存更改确认（intent=delete 先行框）」「重命名确认（C43）」三框同族形态——以文案特征逐字断言归属；有引用（两行）/零引用（一行现状）两分支文案差异显式断言。

#### 1.9 C54 文内搜索大小写与正则切换（T06）

##### 1.9.1 viewer-find 纯函数扩展（只增不改）

```ts
export interface FindMatchOptions { caseSensitive?: boolean; regex?: boolean }
/** 缺省 options = 现状口径（大小写不敏感子串——C37 行为字节级零回归）；
 *  caseSensitive=true → 敏感子串；regex=true → query 原文作 pattern（flags：caseSensitive ? 'g' : 'gi'
 *  ——正则默认大小写不敏感、与 Aa 叠加时去 i，OQ2 口径）；
 *  无效正则 → 捕获构造异常返回 []（不抛——有效性信号由 validateFindQuery 承载，组件层文案）；
 *  空查询（trim 空）→ []（现状口径不变） */
export function planTextMatches(text: string, query: string, options?: FindMatchOptions): Array<[number, number]>;
export function countTextMatches(text: string, query: string, options?: FindMatchOptions): number;
/** 正则有效性（regex 未开 → true；开 → try new RegExp 构造）——组件层「正则表达式无效」文案判定单一来源 */
export function validateFindQuery(query: string, options?: FindMatchOptions): boolean;
```

- 正则模式匹配实现：`new RegExp(query, flags)` + `exec` 循环（零宽匹配防御 `lastIndex` 推进——`match[0].length === 0` 时 `re.lastIndex++`，口径单测钉死）；命中对 = `[m.index, m.index + m[0].length]` UTF-16 偏移（与子串口径同构，ViewerEditor span 包裹机制零改动复用）。
- 缺省三态一致性断言：普通词（无正则元字符）上 regex+非敏感 与缺省口径命中对**完全一致**（单测钉死——迁移安全网）。

##### 1.9.2 ViewerFindBar 切换按钮与会话态

- 两枚切换按钮插入位 = 计数区与 ↑↓ nav 之间（§1.1-⑱ 实读结构）：「Aa」（title「区分大小写」）与「.*」（title「正则表达式」）——字符图标零资源同族；**激活态 = `aria-pressed={on}` + `data-active` 属性 + token 主色浅染类**（新 token `--find-toggle-active` 分区 + 暗色覆盖 + COLOR_TOKENS 名单——**机器可区分**，OQ2 口径服务分支来源断言）。
- store 会话态两字段 `inNoteFindCaseSensitive`/`inNoteFindRegex`（初值 false 不落盘——C37 查询同族）+ toggle 动作；**重置点**：closeInNoteFind（关栏）与 selectNote/clearSelection（切笔记——inNoteFind 三项重置同款补丁位）各增两字段 false；切换即重算 = ViewerEditor 高亮重放 effect 依赖数组增两开关（与「查询变化实时重算」链路同构）。
- ViewerEditor 消费：planTextMatches/countTextMatches 调用传 options（从 store 订阅两开关）；ViewerFindBar 计数区：query 非空 && regex && !validateFindQuery → countText = 「**正则表达式无效**」（文案定稿；total 按 0 处理——↑↓ nextCurrent/prevCurrent total<=0 天然 no-op，流转按钮无效口径零额外代码）。
- 高亮与定位复用既有机制零改动（mark 范围 = 匹配对数组；scrollIntoView + reduced-motion 沿用）；与 C48 命中预览并存互不干扰（各自层序不变——ViewerFindBar 非 overlayOpen 先例零变化）；零写零新增 IPC；C48 全局搜索口径不受影响（范围外显式——索引层无正则/大小写能力，M11 观察池域）。
- **分支来源断言口径**：ViewerEditor 渲染多分支同形态元素——文内搜索高亮 span（viewer-find 产出类）、C45 未解析链接 span（`.wiki-link-unresolved`）、wiki 内链 span（`.wiki-link`）、`<mark>` snippet（列表层）各自以类名/协议前缀特征断言归属，禁止仅凭「存在高亮样式」跨分支通过（P3-2 直接对应面）。
- P1 裁量：帮助面板追加行「文内搜索支持正则（.* 按钮）与大小写敏感（Aa 按钮）。」**做**（与 C53 说明行同位一次落，§1.10）；全词匹配开关顺延。

#### 1.10 C53 搜索语法操作符（T07 · P0 · 本批最大口径面）

（解析与编排定夺见 D1；本节落地细节）

- `src/shared/search-syntax.ts` 导出面（D1 口径）：`SearchSyntaxAst` 类型 + `parseSearchSyntax(raw)` + `filterHitsBySyntax(hits, notes, ast)` + `buildOperatorHits(notes, ast)` + 谓词单一来源 `matchesSyntax(note, ast): boolean`（tag 精确大小写敏感/type 枚举/短语 body 不敏感子串——filter 与 build 共用，口径漂移零风险）。
- SearchBar doSearch 改造（增量分支，现状路径直通零回归）：

```
doSearch(q):
  trimmed 空 → 现状退出搜索态（零改动）
  ast = parseSearchSyntax(trimmed)
  hasOps = ast.tags.length>0 || ast.types.length>0 || ast.phrases.length>0 || ast.emptyTag || ast.emptyType
  if (!hasOps) → 现状 kb.search(trimmed) 直通（含 recordQuery/退出重置全语义零改动）
  else run(async () => {
    void_ = ast.emptyTag || ast.emptyType
    hits = void_ ? [] : (ast.textTokens.length > 0
      ? filterHitsBySyntax(await kb.search(ast.textTokens.join(' ')), store.getSnapshot().notes, ast)
      : buildOperatorHits(store.getSnapshot().notes, ast))
    store.set({ searchHits: hits, searchQuery: ast.textTokens.length > 0 ? ast.textTokens.join(' ') : trimmed,
                viewTrash: false, viewTodos: false, locateIntent: null, showCompletedTodos: false })  // 退出重置全语义同款
  })
  recordQuery(trimmed) fire-and-forget 原样（原始查询串入历史——C47/C61 联动）
```

- UI 口径：占位文案 L177 **零回归**；帮助面板说明行——ShortcutHelpDialog 底部（分组清单之后）追加静态 form-hint 两行（定稿：「搜索支持 tag:标签名、type:类型、"精确短语" 组合检索。」+ C54 行「文内搜索支持正则（.* 按钮）与大小写敏感（Aa 按钮）。」——T06/T07 先后落位同区）；搜索结果行渲染/snippet `<mark>` 高亮零改动（ItemList 搜索分支零触碰——纯操作符 hits 的 snippet 空串经既有 Highlighted 渲染空摘要行，S4 走查形态）。
- 零回归主断言：`parseSearchSyntax('报销 流程')` → `{ textTokens: ['报销','流程'], 其余空 }`（普通查询解析恒等——纯函数层钉死）；doSearch 无操作符路径代码分支与 v0.13.0 逐字节一致。
- **分支来源断言口径**：「搜索命中行渲染分支」（searchHits 路径——头部「搜索「…」· N 条命中」+ snippet 行）与「普通列表行渲染分支」以搜索模式状态特征（头部行存在性 + list-item-snippet 内容来源）区分断言；snippet 高亮归属索引分支（操作符后置过滤不产生新 snippet 路径——纯操作符 hits snippet 恒空串断言）。
- P1/P2 裁量：联想提示顺延；file: 结论记录在案不实现；MCP search 参数列 P1 顺延（T10 迁移后天然可达——批次 4 快跟项）；排除语法 `-词` 批次 4 复评；操作符高亮回显不做。

#### 1.11 C59 拖拽增强（T08）

（通道与护栏定夺见 D4；本节落地细节）

- `src/renderer/lib/drop-media.ts`（新纯函数模块）：`extractMedia(files): { images: File[]; videos: File[]; audios: File[]; ignored: File[] }`——图片 = `file.type.startsWith('image/')`（extractImages 既有口径原样内联——**不改动 MarkdownEditor 现状图片判定**）；视频/音频 = 扩展名 `toLowerCase()` 末段 ∈ 白名单（shared/constants 迁入的 VIDEO_EXTS/AUDIO_EXTS——**.MP4/.WAV 大写入流程钉死**）；其余入 ignored（静默跳过零错误噪音——与图片分支现状同构）。注：一文件同时 MIME image/ 且扩展名音视频（罕见构造）→ 图片判定先行（extractMedia 分组互斥：图片优先）。
- `MEDIA_DRAG_MAX_BYTES = 200 * 1024 * 1024` + `buildDropInsertMessage(imgCount, mediaCount): string`（三态组合——仅图 → 现状文案「已插入 {n} 张图片（保存笔记后生效）」逐字；仅音视频 → 「已插入 {n} 个视频/音频文件（保存笔记后生效）」；混合 → 「已插入 {n} 张图片、{m} 个视频/音频文件（保存笔记后生效）」；(0,0) → ''）+ `buildOversizeMessage(k): string`（「已跳过 {k} 个超过 200MB 限制的文件」——k>0 时拼接主文案尾注或独立状态栏，S4 实现取**独立追加**（主文案后空格拼接，单测钉死组合形态））。
- MarkdownEditor 改造：`handleImages` 升级为 `handleDroppedMedia(files: File[])`——extractMedia → 护栏过滤（超限入 oversize 计数）→ 图片组走既有 kb.saveImage 循环（零改动）+ 视频/音频组走 `kb.saveMediaBytes({ noteRel, kind, fileName: file.name, data })` 循环（逐文件 `file.arrayBuffer()` → Uint8Array——saveImage 包装同款）→ 全部 `insertAtCursor('\n![](' + rel + ')\n')` → 状态栏 = buildDropInsertMessage（全零插入且有过限 → buildOversizeMessage）；失败口径与现状同构（整批 try、错误状态栏简体中文不静默）。onDrop（L170-172）与粘贴板分支（L195-198）调用位替换（extractImages → extractMedia 经 handleDroppedMedia——图片单拖场景文案逐字零回归）。
- media-service：`saveVideoBytes(noteRel, buffer, fileName)` / `saveAudioBytes(...)`（D4 镜像口径）；`saveVideoCopy` 等路径式函数与 VideoSaver/链接下载链路零改动。
- 契约链：`media:saveMediaBytes` 频道五件（ipc.ts 常量 + MediaSaveMediaBytesPayload + KbApi + preload + handle + kb.ts + ipc-contract 断言）。
- 零新增目录（media/videos|audio 既有）；正文变更 → 历史快照合法触发（既有语义）+ 思源「本地改动」重推（C43/C44 先例）；**分支来源断言口径**：onDrop 三分支（图片/视频音频/忽略）以状态栏文案 + 落盘文件扩展名（media/images|videos|audio 目录归属）双特征区分断言，禁止仅凭「拖入有反应」跨分支通过。
- 零侵入断言口径（PRD §3.0 本批唯一例外登记）：C59 媒体插入为**目标笔记本体的有意变更**——断言 = 非目标笔记字节不变 + 目标笔记仅引用行变更（其余特性全部零写）。

#### 1.12 C60 单篇 PDF 导出（T09）

（编排定夺见 D5；本节落地细节）

- `src/main/pdf-export.ts`（新）：`exportPdfFromHtml(opts: { title: string; noteId: string; html: string; lastDir?: string }, deps?: Partial<PdfExportDeps>): Promise<{ fileName: string } | null>`——编排链与清理红线见 D5；`PdfExportDeps` 注入缝类型导出（测试 mock 面）；模块级 busy 锁（占用 ValidationError 语义 CoreError 中文「已有 PDF 导出任务进行中」——finally 必释放）。
- ipc-handlers：`note:exportPdf` handle 薄委托 pdf-export（「Electron 能力留主进程」纪律——模块本身即主进程模块）；契约链五件（载荷 `{ title, noteId, html, lastDir? }` → `{ fileName }`）。
- store：`assembleExportHtml` 抽取（exportCurrentHtml 体 ①–④ 段，零行为变更——HTML 导出回归断言钉死）+ `exportCurrentPdf()` 动作（守卫同款 + exportPdfRunning 锁 + 三态反馈：成功「已导出 PDF」/null 静默/异常状态栏中文）+ `exportPdfRunning: boolean` 会话字段（任务锁语义注释登记——backupRunning 先例）。
- 入口：ViewerEditor 操作行「导出 PDF」按钮（「⇗ 导出」相邻；title「将当前笔记导出为 PDF 文件」；busy 期间禁用态）+ commands.ts `note.exportPdf`（label 同文案定稿；keywords 含「导出/pdf/PDF」；when: selected !== null && !editing）——动作表 31→32。
- 零笔记写入零内容触碰（只读 body → 产物落用户选定目录库外）；思源零触碰；临时文件与隐藏窗口 finally 清理必达（单测 mock 编排断言清理调用 + 实机隔离手工验证项——任务管理器/临时目录核验）。
- P1/P2 裁量：PDF 元数据标题（printToPDF 无 title 参数——headerTemplate 关闭口径先行）观察；导出预设（纸张/边距）观察；批量 PDF/书签顺延。

#### 1.13 C57 MCP 工具扩展（第二批）（T10 · 置末）

（迁移面定夺见 D6；本节落地细节）

- 迁移执行面（零行为变更）：`git mv` wiki-links.ts / preview-text.ts / random-review.ts + 三测试文件 → shared/；模块内与消费方 import 改址（D6 清单——S4 以 grep 全量补全防漏）；**既有 wiki-links 48 例迁移全绿 = 同源断言**（git rename 核实惯例）。
- **get_backlinks（只读，tools-read 第 7 工具）**：description 简体中文定稿「查询某篇笔记的反链清单（哪些笔记以 [[标题]] 或 Markdown 链接引用了它）。去重笔记清单 + 每目标引用次数。零写入。」；inputSchema `{ id: z.string() }`（list_notes 先例口径）；handler：`ctx.notes.listAll()` → id 不存在 → **NotFound 中文信封**（既有工具错误口径——guard/CoreError 转换先例）→ `buildLinkGraph(notes).inByTarget.get(id)`（InLinkRef[] ——自引用忠实口径含入，LinkPanel 同源）→ 按来源笔记去重聚合 `[{ noteId, noteTitle, refCount }]`（noteTitle 经 id→title 映射）；回收站笔记不可为目标（listAll 活跃区天然）；围栏/`![[`/别名排除口径 = buildLinkGraph 既有零改动。
- **random_note（只读，第 8 工具）**：description 定稿「从全部活跃笔记（不含回收站）中均匀随机抽取一篇完整笔记用于回顾。零写入。」；handler：listAll → `pickRandomNote(notes, null)`（shared/random-review 迁移复用——random 源缺省 Math.random，测试注入）→ 空池 → **isError 中文「暂无可回顾的笔记」**（与 C36 状态栏文案同源）；非空 → 返回完整笔记 `{ meta, body }`（get_note 返回形态同族）。
- **list_todos 增参**：inputSchema += `includeCompleted: z.boolean().optional()`；handler：`includeCompleted === true` → 跳过 `!checked` 过滤（全量含已完成，字段契约不变）；默认（undefined/false）→ 现状仅未完成**零回归**；description 同步增补说明。
- 工具总数 **11 → 13**；mcp-tools.test「注册全部 11 个工具」断言受控更新为 13（特性本体登记）；Token 保密扫描遍历 13 工具（textstoHaveLength 惯例——新工具返回值无 Token 契约天然满足）；既有 11 工具契约零回归。
- ToolContext/bin.ts **零扩展**（新工具消费面 = notes 服务 + shared 纯函数——无新服务装配）；MCP 纪律不变（工具定义结构/错误信封/独立进程红线/ensureFresh 口径——新工具走 listAll 直读文件非索引路径，list_todos 先例同款）。
- P1/P2 裁量：search_knowledge 操作符参数**顺延**（C53 解析函数落 shared 天然可达——批次 4 快跟项登记 UNCLEAR-13）；get_forwardlinks（outBySource 同产出）观察；search_in_note 观察；权限开关明确出范围（C32 余域）。

#### 1.14 零侵入与非回归策略

| 保护对象 | 策略 | 验证手段 |
|---|---|---|
| 笔记 `.md` 文件 | 触碰面仅 C59（目标笔记引用行——特性本体有意变更；非目标笔记零触碰）；其余九特性零写文件（C55/C58 仅 prefs、C60 产物库外） | 每特性 fixtures/单测字节断言 + 隔离手工复核（C59 口径 = 非目标笔记 hash 不变 + 目标仅引用行变更） |
| prefs.json | version=2 字段只增不 bump（locks/lastBackupAt 两字段）；quarantine 仅真损坏/未知版本；pins/recent/tagColors/queries 语义零改动；v1 迁移分支零触碰 | normalize 单测（缺字段补默认/非法剔除/陈旧 id 保留）+ 既有 prefs 断言不改且通过 + 隔离 rig 走查（老化 lastBackupAt 样本） |
| 思源同步 | 锁定态不进指纹不进同步记录；C59 body 变更「本地改动」重推既有语义；C57 全只读；零新增属性零转换；`siyuan-sync.json` 结构不变 | 单测同步记录文件不变断言沿用 + `src/core/siyuan/` 零 diff + 隔离实例走查（C59 重推） |
| 搜索索引层 | tokenizer/InvertedIndex/search-service 零触碰（C53 纯后置过滤；limit 50 口径零改动） | search 既有测试不改且通过；解析纯函数普通查询恒等断言 |
| 既有保存/删除流 | deleteSelected 仅 confirm 文案来源替换（n=0 逐字零回归）；doSave C43 检测链零触碰；脏守卫先行口径零改动 | 三框文案归属逐字断言 + 既有删除流测试回归 |
| 既有编辑态语义 | 未锁定笔记全路径直通（tryBeginEditing 收编不改行为——四新建路径恒放行断言）；focusMode 互斥收敛保持 | 状态机单测逐入口 + shortcuts/commands 测试联动 |
| 既有快捷键与 Esc 层序 | 零新增快捷键零新增层；仅 tagColorPicker 检查序位移（D6——浮层组末）；overlayOpen 名单 17 项不变 | shortcuts.test 序表断言受控联动（登记）+ 其余零改动 |
| 既有渲染契约 | viewer-find 缺省口径字节级回归；TagColorPicker 组件零改动；wiki-links 迁移零行为变更；ItemList 搜索分支零触碰 | 既有测试全绿 + 受控例外清单（§1.16）逐一举证 |
| 既有测试基线 | 1230 例不回归；受控例外仅三处：prefs-service.test 形状断言（T03/T04 字段演进必然）、mcp-tools.test 工具数 11→13（T10 特性本体）、shortcuts.test 色板层序断言（T02 位移联动）——其余一律只增不改 | 每迭代 `npm test` 全量绿 + 例外清单入提交说明 |
| 既有 token 与动效 | 新色 token（--find-toggle-active/--badge-lock）分区定义 + 暗色覆盖 + COLOR_TOKENS 名单更新；其余全 var() 引用；reduced-motion 全局归零天然覆盖 | tokens.test 名单增量更新后全断言通过 |

#### 1.15 框架与库选型及理由

- **零新增依赖**（硬约束，package.json 零变化）：搜索操作符解析/后置过滤、文内正则匹配、删除文案/计数、拖拽提取/文案组合、备份提醒判定全部手写纯函数（口径需精确可控且可单测——先例族成熟）；PDF = Electron 内置 `webContents.printToPDF`/`dialog.showSaveDialog`/`BrowserWindow`（官方文档 PRD 本轮直取——框架内置能力非 npm 包）；色点/徽标/按钮 = 既有 token 体系 + CSS + React 条件渲染；目录统计 = Node fs 既有（storage-service 先例）。
- 落位理由：跨进程同源纯函数进 `src/shared/`（search-syntax 新增 + wiki-links/preview-text/random-review 迁入——C49 迁移文化延续）；渲染层专属纯函数进 `src/renderer/lib/`（note-lock/delete-confirm/backup-status/drop-media——node 可单测）；主进程功能模块 `src/main/pdf-export.ts`（依赖注入缝可测性——Electron 能力留主进程纪律强化）；core 服务演进（prefs/backup/media——注入惯例 + fixtures 可测）；DOM 操作留组件层（lib 零 DOM 约定不破）。
- 不复用 `BulkService.runSerial`（private + 批量域耦合——历批同款）；不复用 saveVideoByCopy/saveAudioByCopy 承载 bytes（路径式流式管线语义不同构——镜像其校验/命名口径新写 bytes 函数）；MCP random_note 不复制 pickRandomNote 逻辑（迁移同源优先）；C58 不新增 StorageReport 字段（既有 HistoryStats 复用——D3）。

#### 1.16 测试设计（vitest，逐迭代成表；渲染层 DOM 交互无 jsdom 基建——浮层/组件行为以隔离手工验证覆盖为准，纯逻辑一律下沉可单测层；store 层会话态动作经 shortcuts.test 传递 import 先例可 node 直测）

| 迭代 / 文件 | 关键用例 |
|------|----------|
| T01 `shared/__tests__/query-history.test.ts`（增量） | removeQuery：存在剔除新数组/不存在原引用直返/trim 口径/大小写敏感/不可变；pushQuery 既有断言零改动 |
| T01 `core/__tests__/prefs-service.test.ts`（增量） | removeQuery 编排（存在落盘/不存在 no-op 零 IO/串行化）；getData 形状断言受控联动（T03/T04 字段再演进——登记） |
| T01 `shared/__tests__/ipc-contract.test.ts`（增量） | prefs:removeQuery 线名 + 委托 ctx.services.prefs.removeQuery + preload 覆盖 + core 不 import electron |
| T02 `lib/__tests__/shortcuts.test.ts`（增量+受控联动） | tagColorPicker 检查序位移后 Esc 层序断言更新（色板开着先关色板）；既有层序断言其余零改动 |
| T03 `lib/__tests__/backup-status.test.ts`（新增） | backupReminderText：null/29/30/31 天边界/新鲜静默/非法串静默（固定时钟注入）；formatLocalDateTime：零填充/本地时区形态 |
| T03 `core/__tests__/prefs-service.test.ts`（增量） | v2 缺 lastBackupAt 补默认 null/非字符串回落 null/setLastBackupAt 落盘；emptyPrefs 形状联动 |
| T03 `core/__tests__/backup-service.test.ts`（增量） | 成功终态记录 lastBackupAt（ISO 形态）/取消不记录/任务级失败不记录/prefs 未注入静默跳过/记录失败不阻断备份（best-effort） |
| T04 `lib/__tests__/note-lock.test.ts`（新增） | isNoteLocked：命中/未命中/空 locks/陈旧 id；LOCK_BLOCKED_MESSAGE 文案常量 |
| T04 `core/__tests__/prefs-service.test.ts`（增量） | locks normalize（缺字段补默认 []/非字符串剔除/陈旧 id 保留）；setLock 两态/幂等/UUID 校验 ValidationError/串行化并发收敛（setTagColor 同款） |
| T04 `shared/__tests__/ipc-contract.test.ts`（增量） | prefs:setLock 线名 + 委托 + 载荷断言 |
| T04 store 直测（shortcuts.test 先例面） | tryBeginEditing 状态机：锁定拦截（文案）/未锁定直通/四新建路径恒放行；note.lockToggle 动作产出（label 动态/when 守卫） |
| T05 `lib/__tests__/delete-confirm.test.ts`（新增） | buildDeleteConfirmText：n=0 现状逐字/n>0 模板/标题特殊字符；countTitleRefs：自身排除/回收站排除（活跃区天然）/去重/歧义同名计入/围栏排除联动 scanWikiTitleRefs/异常降级 |
| T05 store 直测（编排面） | deleteSelected 编排：脏守卫先行/降级不阻断（mock confirm 文案捕获）/零引用现状文案 |
| T06 `lib/__tests__/viewer-find.test.ts`（增量） | planTextMatches/countTextMatches options 三态（缺省回归逐字/敏感子串/正则 gi 与 g flags/无效正则 []/零宽匹配防御/特殊字符转义口径/中英混排偏移/正则与普通词一致性断言）；validateFindQuery 三态 |
| T06 store 直测 | 会话态状态机：toggle 翻转/closeInNoteFind 重置/selectNote 重置 |
| T07 `shared/__tests__/search-syntax.test.ts`（新增） | parseSearchSyntax：操作符提取/值 trim/操作符名大小写不敏感（TAG:）/未闭合引号容错/引号内保留字字面/空值标志/非法 type 归并 emptyType/同型多值/普通查询恒等零回归；filterHitsBySyntax：tag 精确大小写敏感/type 枚举/短语不敏感子串含围栏内命中/跨型 AND 同型 OR/空集短路；buildOperatorHits：全量过滤/updatedAt 倒序/snippet 空串/score 0 |
| T07 历史链路联动断言 | recordQuery 原始查询串（doSearch 编排层——隔离手工 + 纯函数层 parse 不触历史口径说明） |
| T08 `lib/__tests__/drop-media.test.ts`（新增） | extractMedia：扩展名白名单/大小写不敏感（.MP4/.WAV）/MIME 图片优先/混合/空/ignored 归组；buildDropInsertMessage 三态分句省略/(0,0) 空串；buildOversizeMessage；MEDIA_DRAG_MAX_BYTES 常量值 |
| T08 `core/__tests__/media-service.test.ts`（增量） | saveVideoBytes/saveAudioBytes：白名单校验中文/命名 nextIndex 序号/media/videos|audio 目录落盘/空 buffer ValidationError/非目标文件零触碰；白名单迁 shared 后既有断言零改动 |
| T08 `shared/__tests__/ipc-contract.test.ts`（增量） | media:saveMediaBytes 线名 + 载荷 + 委托 |
| T09 `main/__tests__/pdf-export.test.ts`（新增，mock deps） | 编排：取消（showSaveDialog 取消）静默 null/失败中文/busy 互斥（二次进入拒绝）/finally 清理必达三路径（窗口 destroy + 临时文件 rm 调用断言）/命名（sanitizeFileStem + 同名序号 .pdf——ExportNaming 既有单测联动）/printToPDF 参数口径（printBackground/pageSize A4/displayHeaderFooter false） |
| T09 `shared/__tests__/ipc-contract.test.ts`（增量） | note:exportPdf 线名 + 委托 pdf-export + core/main 分层断言 |
| T09 动作表断言（增量） | 命令面板动作 31→32（note.exportPdf when 守卫/label/keywords） |
| T10 `shared/__tests__/wiki-links.test.ts`（迁移） | 既有 48 例全绿（同源断言 + git rename 核实）；import 改址零行为变化 |
| T10 `shared/__tests__/preview-text.test.ts` / `random-review.test.ts`（迁移） | 既有断言全绿（同源） |
| T10 `mcp/__tests__/mcp-tools.test.ts`（增量+工具数受控更新） | 注册 13 工具；get_backlinks（去重/refCount/自引用忠实/NotFound 中文/回收站不可为目标/与 LinkPanel 口径一致断言）；random_note（均匀性固定种子/排除口径——null exclude 全量/空库 isError 中文「暂无可回顾的笔记」）；includeCompleted（默认回归仅未完成/true 全量含 checked/字段契约不变）；既有 11 工具零回归；Token 保密扫描覆盖 13 |
| 既有回归（全批次） | note/media/history/bulk/siyuan/config-store/storage/template/tag/link/search 全部测试、wiki-refs/draft-guard/locate-intent/hit-preview/export-html/todo-extract/query-history 等既有测试不改且通过（三处受控例外逐一举证上表）；渲染层无测试基建现状不破坏（新测试全部 node 可跑） |
---

### 2. 文件清单

标注：`[新增]` / `[修改]` / `[迁移]`；方括号内为归属迭代（跨迭代文件逐迭代标注）。路径相对项目根。**全批不改**：`package.json`、`CHANGELOG.md`（批次末 release_plan 阶段统一）、`README.md`、`electron.vite.config.ts`、`tsconfig*.json`、`src/core/vault.ts`、`src/core/vault-watcher.ts`、`src/core/safe-fs.ts`、`src/core/frontmatter.ts`、`src/core/note-service.ts`、`src/core/history-service.ts`（受保护文件——快照语义零变更）、`src/core/rename-refs-service.ts`（C43 资产零改动——D2 豁免裁定）、`src/core/tag-governance-service.ts`、`src/core/tag-service.ts`、`src/core/search/`（search-service/index/tokenizer **零触碰**——C53 红线）、`src/core/bulk/`（export-naming 复用零改动）、`src/core/storage-service.ts`（inspect 零改动——HistoryStats 复用 D3）、思源同步引擎/规划器/客户端/存储主体、`src/main/index.ts`、`src/main/config-store.ts`（config 零变更）、`src/renderer/lib/shortcut-table.ts` 注册表本体（仅 closeTopLayer 检查序位移 + 头注序表——零新增命令）、`src/renderer/lib/templates.ts`、`src/renderer/lib/daily-note.ts`、`src/renderer/lib/preview-text.ts` 迁移后本体口径、`src/renderer/components/TagColorPicker.tsx`（零改动复用）、`src/renderer/components/ItemList.tsx`（搜索分支零触碰——仅 import 改址连带）、`src/renderer/components/BulkActionBar.tsx`（C56 P1 顺延零触碰）、`src/mcp/server.ts` 传输层主体（ToolContext 零扩展）、`src/mcp/bin.ts`（零扩展装配）、`src/mcp/tools-write.ts`。

```
knowledge-base/
└── src/
    ├── shared/
    │   ├── constants.ts                 [修改][T03] BACKUP_REMIND_DAYS=30
    │   │                                          [修改][T08] VIDEO_EXTS/AUDIO_EXTS 迁入（core media-service 改 import）
    │   ├── types.ts                     [修改][T03] PrefsData.lastBackupAt
    │   │                                          [修改][T04] PrefsData.locks
    │   │                                          [修改][T08] MediaSaveMediaBytesPayload
    │   │                                          [修改][T09] NoteExportPdfPayload/Result
    │   ├── ipc.ts                       [修改][T01] prefs:removeQuery + KbApi + 载荷
    │   │                                          [修改][T04] prefs:setLock + KbApi + 载荷
    │   │                                          [修改][T08] media:saveMediaBytes + KbApi + 载荷
    │   │                                          [修改][T09] note:exportPdf + KbApi + 载荷
    │   ├── query-history.ts             [修改][T01] +removeQuery 纯函数
    │   ├── search-syntax.ts             [新增][T07] SearchSyntaxAst/parseSearchSyntax/filterHitsBySyntax/buildOperatorHits/matchesSyntax
    │   ├── wiki-links.ts                [迁移][T10] renderer/lib → shared/（依赖 preview-text 连带；import 改址）
    │   ├── preview-text.ts              [迁移][T10] renderer/lib → shared/（wiki-links 依赖连带）
    │   ├── random-review.ts             [迁移][T10] renderer/lib → shared/（random_note 同源连带）
    │   └── __tests__/
    │       ├── ipc-contract.test.ts     [修改][T01][T04][T08][T09] 四批频道显式断言增量
    │       ├── query-history.test.ts    [修改][T01] removeQuery 用例
    │       ├── search-syntax.test.ts    [新增][T07]
    │       ├── wiki-links.test.ts       [迁移][T10] 既有 48 例同源
    │       ├── preview-text.test.ts     [迁移][T10]（如现势存在——S4 grep 核实）
    │       └── random-review.test.ts    [迁移][T10]
    ├── core/
    │   ├── prefs-service.ts             [修改][T01] removeQuery 方法
    │   │                                          [修改][T03] lastBackupAt normalize + setLastBackupAt + emptyPrefs
    │   │                                          [修改][T04] locks normalize + setLock
    │   ├── backup-service.ts            [修改][T03] 构造 options += prefs? + 成功终态 best-effort 记录
    │   ├── media-service.ts             [修改][T08] 白名单改 import shared + saveVideoBytes/saveAudioBytes
    │   └── __tests__/
    │       ├── fixtures.ts              [修改][T03] BackupService 装配注入 prefs
    │       ├── prefs-service.test.ts    [修改][T01][T03][T04] 三批字段/方法用例增量 + 形状受控联动
    │       ├── backup-service.test.ts   [修改][T03] 终态记录编排用例
    │       └── media-service.test.ts    [修改][T08] bytes 函数用例
    ├── main/
    │   ├── ipc-handlers.ts              [修改][T01][T04] prefs 两频道 handle
    │   │                                          [修改][T03] createCoreServices backup 装配注入 prefs
    │   │                                          [修改][T08] media:saveMediaBytes handle
    │   │                                          [修改][T09] note:exportPdf handle（薄委托 pdf-export）
    │   └── pdf-export.ts                [新增][T09] exportPdfFromHtml（隐藏窗口+printToPDF+busy 锁+清理必达，依赖注入缝）
    │       （测试：main/__tests__/pdf-export.test.ts [新增][T09]）
    ├── preload/
    │   └── index.ts                     [修改][T01] removeQuery 白名单
    │                                      [修改][T04] setLock
    │                                      [修改][T08] saveMediaBytes
    │                                      [修改][T09] exportPdf
    ├── mcp/
    │   ├── tools-read.ts                [修改][T10] +get_backlinks +random_note +list_todos includeCompleted
    │   └── __tests__/
    │       └── mcp-tools.test.ts        [修改][T10] 工具数 11→13 受控更新 + 新工具用例
    └── renderer/
        ├── api/
        │   └── kb.ts                    [修改][T01] removeQuery 包装
        │                                      [修改][T04] setLock 包装
        │                                      [修改][T08] saveMediaBytes 包装
        │                                      [修改][T09] exportPdf 包装
        ├── state/
        │   └── store.ts                 [修改][T02] （零 store 改动——色板复用既有动作；如 CommandPalette 需 tagColors 订阅则为组件层）
        │                                      [修改][T03] lastBackupAt 切片 + refreshNotes 联动 + BackupDialog 终态 refreshNotes 接线（组件侧）
        │                                      [修改][T04] locks 切片 + setLock 动作 + tryBeginEditing 收敛六置位点
        │                                      [修改][T05] deleteSelected confirm 文案接线
        │                                      [修改][T06] inNoteFindCaseSensitive/inNoteFindRegex + toggle + 重置点
        │                                      [修改][T09] assembleExportHtml 抽取 + exportCurrentPdf + exportPdfRunning
        ├── App.tsx                      [修改][T03] bootstrap 启动轻提示接线（overlayOpen 名单 17 项不变）
        ├── lib/
        │   ├── viewer-find.ts           [修改][T06] FindMatchOptions + planTextMatches/countTextMatches 第三参 + validateFindQuery
        │   ├── note-lock.ts             [新增][T04] isNoteLocked + LOCK_BLOCKED_MESSAGE
        │   ├── delete-confirm.ts        [新增][T05] buildDeleteConfirmText + countTitleRefs
        │   ├── backup-status.ts         [新增][T03] formatLocalDateTime + backupReminderText
        │   ├── drop-media.ts            [新增][T08] extractMedia + buildDropInsertMessage + buildOversizeMessage + MEDIA_DRAG_MAX_BYTES
        │   ├── commands.ts              [修改][T04] note.lockToggle（31→32）
        │   │                                          [修改][T09] note.exportPdf（32→33）
        │   │                                          [修改][T10] random-review import 改址
        │   ├── shortcut-table.ts        [修改][T02] tagColorPicker 检查序位移（浮层组末）+ 头注序表
        │   ├── url-sanitize.ts          [修改][T10] wiki-links import 改址
        │   ├── advanced-filter.ts       [修改][T10] preview-text import 改址
        │   └── __tests__/
        │       ├── note-lock.test.ts    [新增][T04]
        │       ├── delete-confirm.test.ts [新增][T05]
        │       ├── backup-status.test.ts [新增][T03]
        │       ├── drop-media.test.ts   [新增][T08]
        │       ├── viewer-find.test.ts  [修改][T06] options 三态增量
        │       ├── shortcuts.test.ts    [修改][T02][T04][T06] 层序位移/动作/状态机增量
        │       ├── wiki-links.test.ts   [迁移][T10]
        │       ├── url-sanitize.test.ts [修改][T10] import 改址
        │       ├── random-review.test.ts [迁移][T10]
        │       └── （preview-text 相关测试随迁——S4 grep 补全）
        └── components/
            ├── SearchBar.tsx            [修改][T01] research 回填 + ✕ 单删 + Delete 键
            │                                          [修改][T07] doSearch 操作符编排分支
            ├── TagManageDialog.tsx      [修改][T02] 标签行色点 + 颜色按钮 + 色板挂载 + 容器类名
            ├── Sidebar.tsx              [修改][T02] tagManageOpen 条件卸载色板
            │                                          [修改][T10] preview-text/wiki-links import 改址
            ├── CommandPalette.tsx       [修改][T02] filter.tag.* 行内色点渲染
            ├── ViewerEditor.tsx         [修改][T04] 锁定/解锁按钮 + meta 已锁定徽标
            │                                          [修改][T09] 导出 PDF 按钮
            │                                          [修改][T10] wiki-links/preview-text import 改址
            ├── ViewerFindBar.tsx        [修改][T06] Aa/.* 切换按钮 + 无效正则文案
            ├── MarkdownEditor.tsx       [修改][T08] handleDroppedMedia + onDrop/粘贴板接线
            ├── SettingsDialog.tsx       [修改][T03] 「最近备份」行
            ├── BackupDialog.tsx         [修改][T03] 备份终态 refreshNotes 接线
            ├── ShortcutHelpDialog.tsx   [修改][T06][T07] 语法说明静态行（两特性先后落位同区）
            ├── ItemList.tsx             [修改][T10] preview-text import 改址（渲染零改动）
            ├── HoverPreviewCard.tsx     [修改][T10] preview-text import 改址
            ├── LinkPanel.tsx            [修改][T10] wiki-links import 改址
            └── styles/
                ├── global.css           [修改][T02] 对话框内色板提层 + 命令面板色点 + ✕ 按钮悬停态
                │                                          [修改][T03] 最近备份行（既有 form-row 族零新样式或微量）
                │                                          [修改][T04] --badge-lock 分区 + 暗色 + 徽标样式
                │                                          [修改][T06] --find-toggle-active 分区 + 暗色 + 切换按钮样式
                │                                          [修改][T08] 拖拽视觉零新增（既有 onDrop 无视觉态——如增 dragover 反馈走 token）
                └── __tests__/
                    └── tokens.test.ts   [修改][T04] COLOR_TOKENS += --badge-lock
                                           [修改][T06] COLOR_TOKENS += --find-toggle-active
```

合计（去重）：**新增 9 个文件**（shared 1 纯函数 + 1 测试、renderer lib 4 纯函数 + 4 测试、main 1 模块 + 1 测试——pdf-export 测试计入 main/__tests__），**迁移 6 个文件**（wiki-links/preview-text/random-review + 三测试，git mv 不计新增），**修改约 38 个文件**（跨迭代文件按各迭代分别计入 §7 任务行）。零新增依赖；新增 IPC 频道 **4 枚**（prefs:removeQuery / prefs:setLock / media:saveMediaBytes / note:exportPdf——C58 零新增 IPC（core 直调）、C57 MCP 独立进程零 Electron IPC 频道）；新增快捷键 **0 条**；新增 Esc 层 **0 个**（仅 tagColorPicker 检查序位移）；命令面板动作 **31 → 33**（note.lockToggle + note.exportPdf）。

---

### 3. 数据结构与接口

> 类图（`«模块»` = 纯函数模块，`«组件»` = React 组件，`«类型»` = 跨层契约类型）。

```mermaid
classDiagram
    direction LR

    %% ========== shared 纯函数模块 ==========
    class SearchSyntaxModule {
        <<模块 shared/search-syntax.ts T07>>
        +parseSearchSyntax(raw) SearchSyntaxAst
        +matchesSyntax(note, ast) boolean
        +filterHitsBySyntax(hits, notes, ast) SearchHit[]
        +buildOperatorHits(notes, ast) SearchHit[]
    }
    class QueryHistoryModule2 {
        <<模块 shared/query-history.ts 改 T01>>
        +pushQuery(history, q) string[]
        +removeQuery(history, q) string[]
    }
    class WikiLinksModule2 {
        <<模块 shared/wiki-links.ts T10 迁入>>
        +buildLinkGraph(notes) LinkGraph
        +transformWikiLinks(body, graph) string
        +KBNOTE_SCHEME / KBUNRESOLVED_SCHEME string
    }
    class PreviewTextModule {
        <<模块 shared/preview-text.ts T10 迁入>>
        +extractPreviewText(body, max) string
        +HOVER_DELAY_MS / PREVIEW_EMPTY_TEXT
    }
    class RandomReviewModule {
        <<模块 shared/random-review.ts T10 迁入>>
        +pickRandomNote(notes, excludeId, random) string|null
    }
    class NoteLockModule {
        <<模块 lib/note-lock.ts T04>>
        +isNoteLocked(locks, id) boolean
        +LOCK_BLOCKED_MESSAGE string
    }
    class DeleteConfirmModule {
        <<模块 lib/delete-confirm.ts T05>>
        +buildDeleteConfirmText(title, refCount) string
        +countTitleRefs(notes, title, excludeId) number
    }
    class BackupStatusModule {
        <<模块 lib/backup-status.ts T03>>
        +formatLocalDateTime(d) string
        +backupReminderText(lastBackupAt, now) string|null
    }
    class DropMediaModule {
        <<模块 lib/drop-media.ts T08>>
        +extractMedia(files) MediaGroups
        +buildDropInsertMessage(img, media) string
        +buildOversizeMessage(k) string
        +MEDIA_DRAG_MAX_BYTES number
    }
    class ViewerFindModule2 {
        <<模块 lib/viewer-find.ts 改 T06>>
        +planTextMatches(text, query, options) Pair[]
        +countTextMatches(text, query, options) number
        +validateFindQuery(query, options) boolean
    }

    %% ========== 跨层契约类型 ==========
    class SearchSyntaxAst {
        <<类型 T07>>
        +string[] textTokens
        +string[] tags
        +NoteType[] types
        +string[] phrases
        +boolean emptyTag
        +boolean emptyType
    }
    class PrefsDataV3Fields {
        <<类型 T03/T04>>
        +number version
        +string[] pins
        +string[] recent
        +Record tagColors
        +string[] queries
        +string|null lastBackupAt
        +string[] locks
    }
    class MediaSaveMediaBytesPayload {
        <<类型 T08>>
        +string noteRel
        +video|audio kind
        +string fileName
        +Uint8Array data
    }
    class NoteExportPdfPayload {
        <<类型 T09>>
        +string title
        +string noteId
        +string html
        +string lastDir?
    }
    class MediaGroups {
        <<类型 T08>>
        +File[] images
        +File[] videos
        +File[] audios
        +File[] ignored
    }
    class FindMatchOptions {
        <<类型 T06>>
        +boolean caseSensitive?
        +boolean regex?
    }

    %% ========== core / main 服务 ==========
    class PrefsServiceV3 {
        <<服务 core 改 T01/T03/T04>>
        +removeQuery(q) Promise~PrefsData~
        +setLastBackupAt(iso) Promise~PrefsData~
        +setLock(id, locked) Promise~PrefsData~
    }
    class BackupService2 {
        <<服务 core 改 T03>>
        -PrefsService prefs?
        +runBackup(...)（终态 best-effort 记录）
    }
    class MediaService2 {
        <<服务 core 改 T08>>
        +saveVideoBytes(noteRel, buffer, fileName) Promise~string~
        +saveAudioBytes(noteRel, buffer, fileName) Promise~string~
    }
    class PdfExportModule {
        <<模块 main/pdf-export.ts T09>>
        +exportPdfFromHtml(opts, deps?) Promise~{fileName}|null~
        -boolean busy
    }

    %% ========== MCP ==========
    class McpTools2 {
        <<mcp T10>>
        +get_backlinks handler
        +random_note handler
        +list_todos handler(includeCompleted)
    }

    %% ========== store 增量切片 ==========
    class AppStateSlice3 {
        <<store.ts 增量字段>>
        +string|null lastBackupAt
        +string[] locks
        +boolean inNoteFindCaseSensitive
        +boolean inNoteFindRegex
        +boolean exportPdfRunning
    }

    SearchSyntaxModule ..> SearchSyntaxAst : 产出
    PrefsServiceV3 ..> PrefsDataV3Fields : 读写
    PrefsServiceV3 o-- QueryHistoryModule2 : removeQuery
    BackupService2 o-- PrefsServiceV3 : setLastBackupAt（best-effort）
    DeleteConfirmModule ..> WikiLinksModule2 : countTitleRefs 复用 scanWikiTitleRefs
    McpTools2 o-- WikiLinksModule2 : get_backlinks buildLinkGraph
    McpTools2 o-- RandomReviewModule : random_note pickRandomNote
    WikiLinksModule2 o-- PreviewTextModule : extractPreviewText
    PdfExportModule ..> NoteExportPdfPayload : 消费
    MediaService2 ..> MediaSaveMediaBytesPayload : 消费（fileName 扩展名校验）
    DropMediaModule ..> MediaGroups : 产出
    ViewerFindModule2 ..> FindMatchOptions : 消费
    AppStateSlice3 ..> PrefsDataV3Fields : lastBackupAt/locks 切片
```

关键接口补充说明：

- `parseSearchSyntax(raw): SearchSyntaxAst`——纯提取零过滤；普通查询恒等（textTokens=原词其余空）；emptyTag/emptyType 为「空候选集贡献」标志（AND 短路语义）。
- `matchesSyntax(note, ast): boolean`——单笔记判定单一来源（filter/build 共用）：tag = `note.meta.tags.includes(v)`（大小写敏感精确）；type = `ast.types.includes(note.meta.type)`；短语 = 任一 `note.body.toLowerCase().includes(phrase.toLowerCase())`（**围栏不排除**——全文语义）。
- `buildOperatorHits(notes, ast): SearchHit[]`——`{ id, snippet: '', score: 0 }` 映射 + updatedAt 倒序显式排序（store.notes 现序即倒序——防御性排序）。
- `removeQuery(history, q)`——不存在原引用直返（no-op 不可变断言）；trim 口径；大小写敏感比对。
- `PrefsService.setLock(id, locked)`——UUID 校验中文；幂等；enqueue 串行；返回全量。`setLastBackupAt(iso)` 无校验（best-effort 语义——宽松写入）。
- `exportPdfFromHtml(opts, deps?)`——返回 `{ fileName } | null`（null = 用户取消静默）；busy 占用抛 CoreError 中文；finally 窗口 destroy + 临时文件 rm 必达；deps 注入缝覆盖窗口创建/加载/打印/保存框/目录扫描/清理六面。
- `MediaService.saveVideoBytes(noteRel, buffer, fileName)`——`extname(fileName).toLowerCase()` 白名单校验（ValidationError 中文与路径式同文案）；`nextIndex` + `vault.videoRelPath` 命名；`safeFs.writeBufferAtomic` 落盘。
- `isNoteLocked(locks, id)` / `LOCK_BLOCKED_MESSAGE`——守卫判定与文案单一来源；tryBeginEditing 唯一消费。
- `buildDeleteConfirmText(title, refCount)`——refCount<=0 现状逐字；>0 两行模板（`\n` 分隔）。
- `backupReminderText(lastBackupAt, now)`——null/超阈值出文案、新鲜/非法串 null；`BACKUP_REMIND_DAYS=30` 常量单一来源。
- `extractMedia(files)`——分组互斥（图片 MIME 判定优先）；扩展名 toLowerCase 白名单；ignored 归组（本批静默、P1 披露预留）。
- `planTextMatches(text, query, options?)`——缺省三参形态与二参完全一致（零回归）；regex 无效返回 []（不抛）；validateFindQuery 为组件层文案判定单一来源。
- store 增量字段全部沿用既有惯例：会话态布尔不落盘（inNoteFind 族先例）；任务锁布尔（exportPdfRunning——backupRunning 同款注释登记）；prefs 切片经 refreshNotes prefsGet 搭车（lastBackupAt/locks 零新增拉取路径）。
- MCP 新工具 handler 经 guard 包裹（CoreError → isError 中文信封既有）；ToolContext 零扩展（无新服务）。

---

### 4. 程序调用流程

> 关键特性时序（任务指令下限三条 + 增补一条）：①C55 锁定守卫链 ②C60 PDF 隐藏窗口 ③C53 操作符解析 ④C59 拖拽媒体落盘。其余特性（T01 回填单删/T02 色点触达/T03 备份状态/T05 删除披露/T06 文内切换/T10 MCP 工具）为局部增量/既有链路直达/纯函数消费，以 §7 完成判定与隔离手工覆盖（T10 get_backlinks/random_note 为 tools-read 既有 guard 信封形态直达，无新时序面）。

**时序一：C55 锁定守卫链（编辑入口 → tryBeginEditing → 拦截/直通 → prefs 落盘）**

```mermaid
sequenceDiagram
    participant U as 用户
    participant VE as ViewerEditor(编辑按钮)
    participant CM as commands(note.edit)
    participant S as store(tryBeginEditing)
    participant NL as lib/note-lock(isNoteLocked)
    participant KB as kb(prefs:setLock)
    participant PS as PrefsService(core)

    U->>VE: 点「编辑」（或命令面板 note.edit）
    VE->>S: startEditing()
    CM->>S: startEditing()（when: selected!==null && !editing）
    alt selected === null
        S->>S: 现状行为保持（no 锁定判定——防御式）
    else 判定
        S->>NL: isNoteLocked(store.locks, selected.meta.id)
        alt 已锁定（拦截分支）
            NL-->>S: true
            S->>S: store.set({ statusMessage: { kind:'error', text:'该笔记已锁定，请先解锁再编辑。' } })
            Note over S: 不进入编辑态（editing 不置位）——状态栏文案特征 = 分支来源断言
        else 未锁定（直通分支）
            NL-->>S: false
            S->>S: store.set({ editing: true, focusMode: false })——现状语义零改动
        end
    end
    Note over S: 六处置位点全量收编 tryBeginEditing：<br/>startEditing / openInboxNote 已有篇（守卫可达）/<br/>openDailyNote 新建 / createBlankNote / createNoteFromUnresolved / createNoteFromTemplate（恒放行——新 id 不在 locks，收编防漂移）
    U->>VE: 点「锁定」/「解锁」（阅读区操作行）
    VE->>KB: setLock(selected.meta.id, !locked)
    KB->>PS: setLock（UUID 校验 + enqueue 串行 + 原子写 prefs.json）
    PS-->>KB: PrefsData（locks 全量）
    KB-->>S: store.set({ locks: data.locks, statusMessage: '已锁定'/'已解锁' })
    Note over S,PS: 实时刷新免重启；笔记 .md / front-matter / noteFingerprint / 同步记录零触碰；<br/>删除锁定笔记不拦截（回收站可还原）；MCP/思源拉取不受约束（OQ3 边界）
```

**时序二：C60 PDF 导出隐藏窗口（装配 → IPC → 主进程编排 → 清理必达）**

```mermaid
sequenceDiagram
    participant U as 用户
    participant VE as ViewerEditor(导出 PDF 按钮)
    participant S as store(exportCurrentPdf)
    participant AH as assembleExportHtml(抽取共享)
    participant KB as kb(note:exportPdf)
    participant PE as main/pdf-export(exportPdfFromHtml)
    participant BW as 隐藏 BrowserWindow(show:false)
    participant DLG as dialog.showSaveDialog
    participant FS as fs(临时文件/产物)

    U->>VE: 点「导出 PDF」（busy 期间禁用）
    VE->>S: exportCurrentPdf()（守卫：selected!==null && !editing）
    S->>S: exportPdfRunning=true（任务锁——主进程 busy 双保险）
    S->>AH: assembleExportHtml(note)——媒体预解析(kbmedia fetch+8MB 护栏)/rewrite/静态标签/buildExportHtml（exportCurrentHtml 同段抽取零行为变更）
    S->>KB: exportPdf({ title, noteId, html, lastDir: exportLastDir })
    KB->>PE: exportPdfFromHtml（busy 占用 → CoreError 中文拒绝）
    PE->>FS: 写临时文件 kb-export-<pid>-<ts>.html（tmpdir）
    PE->>BW: new BrowserWindow({ show: false })
    PE->>BW: await win.loadFile(tmp)（≡ did-finish-load 语义）
    PE->>BW: webContents.printToPDF({ printBackground:true, pageSize:'A4', displayHeaderFooter:false }) → Buffer
    PE->>PE: fileName = ExportNaming.sanitizeFileStem(title, noteId) + lastDir 扫描同名序号(.pdf)
    PE->>DLG: showSaveDialog({ defaultPath: join(lastDir ?? home, fileName), filters:[pdf] })
    alt 用户取消
        DLG-->>PE: canceled
        PE-->>S: null（静默——不落错误）
    else 用户确认
        PE->>FS: fsp.writeFile(path, buffer)（失败 → CoreError 中文向上）
        PE-->>S: { fileName }
        S->>S: statusMessage「已导出 PDF」
    end
    PE->>PE: finally：win.destroy() + rm(临时文件)——成功/失败/取消三路径清理必达（红线）
    S->>S: finally：exportPdfRunning=false
    Note over S,FS: 零笔记写入（只读 body → 产物库外）；思源零触碰；<br/>失败（打印/写入异常）→ run 落状态栏中文（BulkReveal/C52 错误口径）；<br/>隐藏窗口无泄漏 = 隔离手工验证项（任务管理器/临时目录核验）
```

**时序三：C53 操作符解析与后置过滤（doSearch 编排 → 三路径）**

```mermaid
sequenceDiagram
    participant U as 用户
    participant SB as SearchBar(doSearch 防抖 300ms)
    participant SS as shared/search-syntax(parseSearchSyntax)
    participant IDX as kb.search → search-service(limit 50)
    participant MEM as store.notes(内存全量 body)
    participant IL as ItemList(搜索分支)

    U->>SB: 输入 `tag:报销 "季度总结"`（防抖触发）
    SB->>SS: parseSearchSyntax(trimmed)
    SS-->>SB: { textTokens:['报销']？——本例 textTokens 空、tags:['报销']、phrases:['季度总结'] }
    Note over SB: hasOps 判定——无操作符且无 empty 标志 → 现状 kb.search(trimmed) 直通（零回归分支）
    alt 有操作符 且 textTokens 非空
        SB->>IDX: kb.search(textTokens.join(' '))——索引路径口径零改动（多词 AND、limit 50）
        IDX-->>SB: SearchHit[]（snippet/score 既有）
        SB->>MEM: filterHitsBySyntax(hits, notes, ast)——tag 精确大小写敏感 ∧ type 枚举 ∧ 短语 body 不敏感子串（围栏不排除）
        MEM-->>SB: 过滤后 hits（≤50 如实缩减非缺陷——OQ1③）
    else 有操作符 且 textTokens 空（纯操作符）
        SB->>MEM: buildOperatorHits(notes, ast)——全活跃笔记（不含回收站）同谓词过滤 → {id, snippet:'', score:0}[] + updatedAt 倒序显式排序
        MEM-->>SB: hits（零 IPC）
    else emptyTag / emptyType（空值或非法 type 值）
        SB->>SB: hits = []（空候选集诚实——不发索引请求）
    end
    SB->>IL: store.set({ searchHits: hits, searchQuery: textTokens非空?token串:trimmed, 退出重置全语义同款 })
    IL->>IL: filterHitsByAdvanced 组合过滤照常叠加（C28 边界：串联 AND 零改动）；头部「搜索「…」· N 条命中」；行渲染/snippet mark 零改动
    SB->>SB: recordQuery(trimmed) fire-and-forget——原始查询串入历史（C47 零改动；C61 回填重放全语义）
    Note over U,IL: 点击命中行 openNoteAndLocate(hit.id, searchQuery)——token 串定位可用；<br/>纯操作符 trimmed 原串零命中 → 自然降级普通打开（D1 登记口径）
```

**时序四：C59 拖拽媒体落盘（onDrop → extractMedia → 护栏 → bytes IPC → 引用插入）**

```mermaid
sequenceDiagram
    participant U as 用户
    participant ME as MarkdownEditor(onDrop)
    participant DM as lib/drop-media(extractMedia)
    participant KB as kb(saveImage / saveMediaBytes)
    participant MS as core media-service
    participant W as watcher(300ms)

    U->>ME: 拖入 1 图 + 1 .MP4 + 1 .txt
    ME->>DM: extractMedia(files)
    DM-->>ME: { images:[图], videos:[.MP4——toLowerCase 命中白名单], audios:[], ignored:[.txt] }
    ME->>ME: 护栏过滤：file.size > 200MB → oversize 计数（超限跳过——中文提示）
    loop 图片组（既有通道零改动）
        ME->>KB: kb.saveImage(noteRel, file, ext) → media/images/ 落盘
    end
    loop 视频/音频组（新通道）
        ME->>KB: kb.saveMediaBytes({ noteRel, kind:'video', fileName:'X.MP4', data: Uint8Array })
        KB->>MS: saveVideoBytes（extname lowercase 白名单校验 + nextIndex 命名 + writeBufferAtomic）→ media/videos/<noteId>-<i>.mp4
        MS-->>KB: rel
        KB-->>ME: rel
    end
    ME->>ME: 逐项 insertAtCursor('\n![](rel)\n')——光标处插入引用（图片/媒体同族语法）
    ME->>ME: 状态栏 buildDropInsertMessage(1, 1) =「已插入 1 张图片、1 个视频/音频文件（保存笔记后生效）」（+ 超限尾注如适用）
    Note over ME,W: 失败口径与图片分支同构：整批 try、错误状态栏中文不静默丢弃；<br/>ignored 静默跳过（P1 披露顺延）；正文变更 → 历史快照合法触发 + 思源「本地改动」重推（既有语义）；<br/>粘贴板分支（L195-198）同构接入 extractMedia；<br/>分支来源断言 = 状态栏文案 + 落盘扩展名/目录双特征（三分支区分——P3-2 纪律）
```

---

### 5. Anything UNCLEAR（含所做假设与默认口径）

以下各条均已按「最贴近 PRD 裁定 + 最小实现」做出假设并落入上文设计；主理人若推翻任一条，改动面已在条目内注明（批次 1/2 §5 同款格式）。

1. **C58 StorageReport 复用既有 HistoryStats（偏差）**：PRD 字面「新增 historyBytes/historyCount 字段与两行」；实读发现 0.10.0 既有 `HistoryStats.files/bytes` 与设置面板「版本历史快照」行（篇·份·体积）——新增重复字段属冗余。假设：复用可接受（本批实际增量 = 「最近备份」行 + lastBackupAt 链路）。若主理人坚持 PRD 字面：StorageReport 增两字段映射 history.files/bytes + 新行一处（纯冗余展示，无功能差异）。
2. **C53 searchQuery 派生口径**：混合查询 = textTokens.join(' ')（snippet mark 对齐 + 定位可用 + C48 词一致）；纯操作符 = trimmed 原串（头部展示诚实）。假设：短语命中行点击定位不含短语高亮（自然降级普通打开）可接受。若要求短语定位：openNoteAndLocate 传参改首短语（一处）——但多短语/混合语义需再定义。
3. **C53 纯操作符路径 snippet 空串形态**：命中行摘要行为空（Highlighted 空串渲染）——PRD「不产生新 snippet 路径」的字面达成。假设：可接受（标题行信息完备）。若要求摘要：snippet = extractPreviewText(body)（新 snippet 路径——与 PRD 字面冲突，须主理人改判）。
4. **C55 锁定豁免面（quick-capture 追加 / C43 引用改写 / 导入 / MCP / 思源拉取）**：锁定语义 = 编辑态误改防护，非一切写入禁行（D2 三条判据裁定豁免）。假设：可接受（PRD §5-7 守卫清单与边界①②③的字面延伸）。若要求「锁定即一切写入拦截」：captureFragment 前置判定 + RenameRefsService refIds 过滤锁定项 + 文案披露（M 级改动，且 C43 为已交付资产须回归）。
5. **C58 「自然日差」口径 = 足 24 小时计数**：`Math.floor((now - t) / 86_400_000) > 30`。假设：可接受（「已 31 天」直觉一致）。若要求日历日界差（跨零点即 +1）：纯函数一处改定（日界对齐计算）。
6. **C58 lastBackupAt best-effort 写入**：prefs 写失败不阻断备份主流程（catch 吞错）。假设：备份成功语义优先可接受。若要求严格：记录失败 → 备份终态报错（改动一处，但备份可用性受损）。
7. **C55 P1 列表行锁定标记顺延**：PRD「应该」（列表行悬停/徽标区标记，形态 S2 定夺）。假设：顺延可接受（ItemList 多分支渲染面——本批掩盖史纪律域，P0 徽标 + 命令面板动作已覆盖触达）。若要求做：ItemList 行渲染增量（普通/搜索两分支 + 徽标区——S4 走查分支来源断言）。
8. **C56 P1 批量路径披露顺延**：PRD「应该」（BulkActionBar 移入回收站合计计数警示）。假设：顺延可接受（单篇路径 P0 本体交付；批量确认文案改造独立小项）。若要求做：bulkTrashSelected 确认文案接 buildDeleteConfirmText 族（合计去重计数——S-M 增量）。
9. **C59 护栏 200MB 仅渲染层前置**：主进程不重复限长（交互护栏非安全边界）。假设：可接受（IPC 载荷经渲染层闸门）。若要求双保险：media-service bytes 函数增尺寸校验一处（ValidationError 中文）。
10. **C60 loadFile Promise ≡ did-finish-load**：PRD 字面「did-finish-load 后调用」；Electron 33 `win.loadFile` 返回 Promise（加载完成 resolve）——等价语义更简。假设：可接受。若严格事件口径：win.webContents.once('did-finish-load') 包装一处（行为等价）。
11. **C60 隐藏窗口 webPreferences 最小面**：`{ show: false, webPreferences: {} }`（无 preload/无 node 集成）。假设：自包含静态 HTML 打印源安全面最小可接受；S4 安全走查项。若走查发现问题：按走查结论收紧/调整。
12. **C62 色板层序位移（tagColorPicker 检查移至浮层组末）**：修复对话框内色板 Esc 层序错误（D6）。假设：位移对既有侧栏场景无回归（z100 对话框恒视觉在上）。若主理人要求零位移：替代案 = 对话框内色板独立局部态（不复用 store tagColorPickerTag——组件改动面上升，不推荐）。
13. **C57 MCP search_knowledge 操作符参数顺延（P1）**：C53 解析函数落 shared 天然可达——批次 4 快跟项。假设：顺延可接受（T10 已含三模块迁移 + 两新工具 + 一增参，范围纪律）。若要求本批做：tools-read search_knowledge 编排增操作符分支（parse + listAll + filterHitsBySyntax——~30 行，契约测试联动）。
14. **C61 Delete 键单删（P1 做）**：↑↓ 聚焦项上 Delete = 删除该条。假设：低成本收录取代顺延可接受。若不要：SearchBar onKeyDown 删一分支。
15. **字符图标与视觉裁量**（C54「Aa」/「.*」形态与激活态浅染色值、C55 🔒 类徽标字符与 --badge-lock 色值、C61 ✕ 尺寸、C62 色点尺寸沿用 ≤8px、C59 dragover 视觉如有）：零资源原则下的视觉裁量，S4 实施可在同族字符与既有 token 内微调（历批 UNCLEAR 先例同款）；新色值 S4 明暗双底对比度走查（≥3:1）微调，键名/类名为稳定标识。
---

## Part B：任务分解

### 6. 依赖包清单

```
（无新增——package.json dependencies / devDependencies 零变化）

复用既有能力：
- React 18 + useSyncExternalStore：store 与组件（既有，不引状态管理库）
- Electron 33 内置能力（非 npm 依赖）：webContents.printToPDF（C60——PRD 本轮官方文档直取实证）/
  dialog.showSaveDialog（C60）/ BrowserWindow 隐藏窗口（C60 新形态）/ shell / clipboard / contextBridge 白名单
- 既有 IPC 通道：media:saveImage（C59 图片分支零改动复用）/ prefs 族（C61/C55 字段动作频道族惯例）/
  export:html 链路（C60 装配段共享）/ note:create/update（零触碰声明）
- shared 纯函数资产：wiki-refs scanWikiTitleRefs（C56 计数复用零改动）/ query-history pushQuery（C61 同族）/
  todo-extract（C57 先例）/ video-note ![](rel) 内嵌形态口径（C59 引用语法参照）
- renderer lib 资产：viewer-find（C54 扩展基线）/ daily-note pickDailyNote（零触碰）/
  templates localTimeLabel（C58 formatLocalDateTime 同族手法参照）/ ExportNaming core/bulk（C60 主进程复用）
- Node fs / path：目录统计（C58 复用 storage-service 既有 history.stats 零新增扫描）；os.tmpdir（C60 临时文件）
- vitest：全量测试（node 环境默认收集，基线 60 文件 1230 例）
- TypeScript（tsc --noEmit）：typecheck 门槛

手写/零依赖替代方案（零依赖原则）：
- 搜索操作符解析/后置过滤：手写词法扫描 + RegExp 子串/枚举匹配（search-syntax.ts），不引搜索语法库
- 文内正则：JS 内置 new RegExp（flags 口径自定），不引正则扩展库
- 拖拽媒体提取：File API + 扩展名白名单手写，不引 mime/db 库
- PDF：Electron 内置打印管线（printToPDF），不引 puppeteer/pdfkit 类库
- 色点/徽标/切换按钮：既有 token 体系 + CSS + React 条件渲染，不引 UI 库
- MCP 工具：既有 @modelcontextprotocol/sdk 注册面扩展（既有依赖非新增）
```

### 7. 任务列表（按依赖排序，共 10 个 = 10 个迭代 = 10 次提交 · 用户裁定突破 5 任务上限）

| Task ID | 名称 | 迭代（特性） | 文件数 | Dependencies | Priority | 预估规模 |
|---------|------|:--:|:--:|--------------|----------|------|
| T01 | C61 搜索历史体验修复：research 回填 + removeQuery 纯函数/频道 + ✕ 单删 + Delete 键 | 1 | 11 | 无 | P2 | S（~220 行增量） |
| T02 | C62 标签颜色体验增强：对话框色点+色板复用提层 + 命令面板色点 + 层序位移 | 2 | 8 | 无 | P2 | S（~200 行增量） |
| T03 | C58 备份状态与存储体检增强：lastBackupAt 字段+终态记录 + 最近备份行 + 启动轻提示 | 3 | 13 | 无 | P2 | S-M（~300 行增量） |
| T04 | C55 笔记锁定（P0）：locks 字段+setLock 频道 + tryBeginEditing 全入口收敛 + 按钮/徽标 + lockToggle | 4 | 15 | 软依赖 T03（prefs 字段节奏） | P0 | M（~420 行增量） |
| T05 | C56 删除引用披露：buildDeleteConfirmText + 计数口径 + deleteSelected 接线 + 降级 | 5 | 4 | 无（wiki-refs 零改动复用） | P1 | S-M（~200 行增量） |
| T06 | C54 文内搜索切换：viewer-find options 扩展 + Aa/.* 按钮 + 会话态重置 + 无效正则 | 6 | 8 | 无 | P1 | M（~330 行增量） |
| T07 | C53 搜索操作符（P0）：search-syntax 纯函数族 + doSearch 后置过滤编排 + 帮助面板行 | 7 | 5 | 软依赖 T01（SearchBar 组件改动错峰） | P0 | M（~420 行增量） |
| T08 | C59 拖拽增强：extractMedia + saveMediaBytes 频道/函数 + 护栏 + 三态文案 + 粘贴板 | 8 | 11 | 无 | P2 | M（~400 行增量） |
| T09 | C60 单篇 PDF 导出：pdf-export 主进程模块 + note:exportPdf + 装配段抽取 + 双入口 | 9 | 10 | 无 | P2 | M（~450 行增量） |
| T10 | C57 MCP 第二批：三模块迁 shared + get_backlinks/random_note/includeCompleted + 契约 11→13 | 10 | 16 | 软依赖 T07（search-syntax shared 落位协同）；**置末预留兜底验证** | P1 | M（~450 行增量 + 迁移） |

> 文件数按 §2 清单归属迭代统计（跨迭代修改文件按各迭代分别计入，合计与 §2 去重总数有交叉，以清单为准）。**硬依赖零条**——十任务对基线均为惯例复用；软依赖三条为施工顺序考量非代码等待：T03 → T04（prefs「version=2 第 N 字段」节奏先行，PRD §3.3 明示）、T01 → T07（SearchBar 组件改动错峰——T01 先修回填/单删，T07 后叠操作符编排，PRD 明示）、T07 → T10（search-syntax 落 shared 为 C57 P1 MCP 参数预留同源——T10 置末天然满足）。共享追加面（global.css 各迭代独立块、store.ts 各迭代独立字段区、commands.ts 追加动作、ipc-contract.test 四次增量、shortcuts.test 三次增量）均为纯追加式共存，提交顺序串行（迭代顺序）即无冲突。每任务文件数均 ≥3（最小 T05 = 4）。无「项目基础设施」任务——零新增依赖、prefs 演进分别归入 T03/T04 特性任务（批次 1–2 先例同款）。用户裁定 10 任务突破技能默认 5 任务上限，以裁定为准。

**T01 · C61 搜索历史体验修复（迭代 1 · 基础/低风险项，观察项转化）**

- 新增：无；修改：`src/shared/query-history.ts`（removeQuery）、`src/shared/__tests__/query-history.test.ts`、`src/shared/ipc.ts`（prefs:removeQuery + KbApi + 载荷）、`src/preload/index.ts`、`src/main/ipc-handlers.ts`（handle）、`src/core/prefs-service.ts`（removeQuery 方法）、`src/core/__tests__/prefs-service.test.ts`、`src/shared/__tests__/ipc-contract.test.ts`、`src/renderer/api/kb.ts`、`src/renderer/components/SearchBar.tsx`（research 回填 + ✕ + Delete 键）、`src/renderer/styles/global.css`（✕ 悬停态样式）。
- 目标：历史项点击/Enter 先回填输入框再 doSearch（C47 链路零改动只增一步）；悬停/聚焦 ✕ 单条删除（无确认无状态栏提示——视觉消失即反馈）；Delete 键删聚焦项（P1 做）；C47 既有行为零回归（记录时机/上限 10/去重置顶/清除记录全链）。
- 关键接口/状态：`removeQuery(history, q)` 纯函数（不可变/trim/不存在原引用直返）；`prefs:removeQuery` 频道（载荷 {query} → PrefsData）；PrefsService.removeQuery（enqueue 串行）；research(q) 内 setInput(q) 一步；✕ 按钮 CSS 悬停/聚焦可见。
- 验收标准（可测口径）：removeQuery 单测（存在删除/不存在 no-op 原引用/trim/大小写敏感/不可变）；prefs removeQuery 编排单测（落盘一致/不存在零 IO/串行化）；ipc-contract 断言；typecheck + 全量测试绿。隔离手工：搜索两次「报销」「季度」→ 点「报销」→ 输入框显示且进入搜索模式（回填分支 vs 手敲分支产物一致断言）；悬停显 ✕ → 点击该条消失其余保留、重启记忆；✕ 与「清除记录」点击目标区分断言；↑↓ 聚焦项 Delete 删除；Esc 关下拉层序不变；清除记录仍整体清除。
- 测试策略：纯函数与 prefs/契约层全可单测；下拉交互/回填为 DOM 豁免（隔离手工）。
- **分支来源口径**：回填后输入框值与手敲同词路径产物一致（同走 doSearch）；✕ 按钮与「清除记录」项以点击目标与 stopPropagation 行为区分断言。
- 预估规模：S（~220 行增量）。

**T02 · C62 标签颜色体验增强（迭代 2 · 低风险速赢）**

- 新增：无；修改：`src/renderer/components/TagManageDialog.tsx`（行色点 + 颜色按钮 + 色板挂载 + 容器类名）、`src/renderer/components/Sidebar.tsx`（tagManageOpen 条件卸载）、`src/renderer/components/CommandPalette.tsx`（filter.tag.* 色点渲染）、`src/renderer/lib/shortcut-table.ts`（tagColorPicker 检查序位移 + 头注序表）、`src/renderer/lib/__tests__/shortcuts.test.ts`（层序断言受控联动）、`src/renderer/styles/global.css`（对话框内提层 + 命令面板色点）、`src/shared/__tests__/` 无（零新纯函数——C46 资产同源复用）。TagColorPicker 组件零改动。
- 目标：标签管理对话框行前色点 + 悬停「颜色」→ TagColorPicker 复用（含无颜色）设色即写 prefs 实时刷新；命令面板有色标签过滤项行内色点（无色零变化）；色板 Esc 先于对话框关闭（层序位移修复）。
- 关键接口/状态：openTagColorPicker/tagColorPickerTag 既有 store 动作与状态零改动；`.tag-color-dot tag-color-{key}` 类族复用；closeTopLayer tagColorPicker 检查移至浮层组末（renameConfirm 后）；overlayOpen 名单 17 项不变。
- 验收标准（可测口径）：shortcuts.test 层序断言更新通过（色板开着先关色板）；动作表/色点数据映射复用断言（tags↔colors 同源）；tokens.test 通过（零新 token）；typecheck + 全量测试绿。隔离手工：对话框内设色 → 行前色点即显 → 侧栏同步；「无颜色」清除；命令面板有色项带色点无色项零变化；Esc 先关色板再关对话框；侧栏色板场景回归；零笔记写入零新 IPC。
- 测试策略：层序断言可单测；色点/色板交互为 DOM 豁免。
- **分支来源口径**：对话框内色板与侧栏色板以挂载容器（modal 内/侧栏）区分断言；命令面板有色/无色项以色点 DOM 存在性区分。
- 预估规模：S（~200 行增量）。

**T03 · C58 备份状态与存储体检增强（迭代 3 · 建立「version=2 第 N 字段」节奏）**

- 新增：`src/renderer/lib/backup-status.ts`、`src/renderer/lib/__tests__/backup-status.test.ts`；修改：`src/shared/constants.ts`（BACKUP_REMIND_DAYS）、`src/shared/types.ts`（PrefsData.lastBackupAt）、`src/core/prefs-service.ts`（normalize + setLastBackupAt + emptyPrefs）、`src/core/backup-service.ts`（prefs 注入 + 终态记录）、`src/core/__tests__/fixtures.ts`（装配）、`src/core/__tests__/prefs-service.test.ts`、`src/core/__tests__/backup-service.test.ts`、`src/main/ipc-handlers.ts`（createCoreServices 注入）、`src/renderer/state/store.ts`（lastBackupAt 切片 + 联动）、`src/renderer/App.tsx`（bootstrap 轻提示）、`src/renderer/components/SettingsDialog.tsx`（最近备份行）、`src/renderer/components/BackupDialog.tsx`（终态 refreshNotes）。
- 目标：lastBackupAt 仅成功终态记录（取消/失败不记录、best-effort）；设置「最近备份」行（时间或「尚未备份」；历史快照行复用既有零改动）；启动状态栏轻提示（null/超 30 天两态、每次启动至多一次、非模态）；备份终态同会话刷新设置面板。
- 关键接口/状态：PrefsData.lastBackupAt（normalize 补默认 null）；setLastBackupAt（core 直调零 IPC）；BackupService options.prefs?；backupReminderText/formatLocalDateTime 纯函数；BACKUP_REMIND_DAYS=30；store lastBackupAt 切片（refreshNotes prefsGet 搭车）。
- 验收标准（可测口径）：提醒判定纯函数单测（null/29/30/31 天/非法串/新鲜静默——固定时钟）；时间格式化单测；prefs 字段用例；备份终态记录编排单测（成功记录/取消不记录/任务级失败不记录/未注入跳过/记录失败不阻断）；typecheck + 全量测试绿。隔离手工：从未备份启动 → 状态栏定稿文案；完成一次备份 → 体检行即时显示时间（面板开着）/重开设置显示；人为改老 lastBackupAt（rig prefs 样本）→ 重启「距上次备份已 N 天」；历史快照行份数/体积与 .kbmeta/history 实际一致；轻提示每次启动至多一次非模态。
- 测试策略：纯函数/prefs/core 编排全可单测；启动提示与面板行为为 DOM 豁免（rig 走查）。
- 预估规模：S-M（~300 行增量）。

**T04 · C55 笔记锁定（迭代 4 · P0 · 全入口守卫）**

- 新增：`src/renderer/lib/note-lock.ts`、`src/renderer/lib/__tests__/note-lock.test.ts`；修改：`src/shared/types.ts`（PrefsData.locks）、`src/shared/ipc.ts`（prefs:setLock + 载荷）、`src/preload/index.ts`、`src/main/ipc-handlers.ts`、`src/core/prefs-service.ts`（locks normalize + setLock）、`src/core/__tests__/prefs-service.test.ts`、`src/shared/__tests__/ipc-contract.test.ts`、`src/renderer/api/kb.ts`、`src/renderer/state/store.ts`（locks 切片 + setLock + tryBeginEditing 收敛六置位点）、`src/renderer/components/ViewerEditor.tsx`（锁定按钮 + 徽标）、`src/renderer/lib/commands.ts`（note.lockToggle）、`src/renderer/styles/global.css`（--badge-lock + 暗色）、`src/renderer/styles/__tests__/tokens.test.ts`（名单）。
- 目标：锁定笔记一切编辑态入口拦截且状态栏告知；未锁定全路径零回归；阅读区锁定/解锁按钮 + meta「已锁定」徽标；命令面板 lockToggle（P1 做）；列表行标记顺延（登记）；删除/MCP/思源拉取不拦截（OQ3 边界披露）。
- 关键接口/状态：PrefsData.locks（陈旧 id 保留）；setLock（UUID 校验/幂等/串行）；isNoteLocked + LOCK_BLOCKED_MESSAGE；tryBeginEditing 单一守卫入口（六置位点收编——两守卫可达 + 四恒放行收编防漂移）；note.lockToggle 动态 label；--badge-lock token。
- 验收标准（可测口径）：locks normalize 单测（缺字段/非字符串剔除/陈旧 id 保留）；setLock 契约与编排单测（两态/幂等/落盘/串行化——setTagColor 同款）；守卫纯函数单测；tryBeginEditing 状态机 node 直测（锁定拦截文案/未锁定直通/新建路径恒放行）；ipc-contract 断言；typecheck + 全量测试绿。隔离手工：锁定 → 编辑按钮/命令面板编辑/收件箱直达全路径拦截且状态栏文案；解锁后恢复；徽标与类型/同步徽标并存渲染正确；重启记忆；笔记 .md 与同步记录字节零触碰；删除锁定笔记不拦截。
- 测试策略：normalize/契约/守卫纯函数/store 状态机全可单测；按钮/徽标渲染为 DOM 豁免。
- **分支来源口径**：拦截分支与直通分支以状态栏文案特征区分；`badge-lock` 徽标断言与既有类型徽标（badge-{type}）/同步徽标（badge-sync）以类名特征区分（同族形态多分支——P3-2 纪律）。
- 预估规模：M（~420 行增量）。

**T05 · C56 删除引用披露（迭代 5 · 安心域相邻）**

- 新增：`src/renderer/lib/delete-confirm.ts`、`src/renderer/lib/__tests__/delete-confirm.test.ts`；修改：`src/renderer/state/store.ts`（deleteSelected confirm 文案接线 + 计数编排）。
- 目标：删有引用笔记时确认框两行披露（另有 N 篇 + 未解析警示）；零引用现状文案逐字零回归；计数排除自身与回收站、歧义同名如实计入；异常降级现状文案不阻断删除；删除/取消行为零变化（只增披露不增步骤）。
- 关键接口/状态：buildDeleteConfirmText(title, refCount)；countTitleRefs（scanWikiTitleRefs 复用 + 自身排除 + 去重）；deleteSelected 编排（脏守卫先行 → try 计数/catch 降级 → confirm → 既有删除链路）。
- 验收标准（可测口径）：文案纯函数单测（n=0 逐字零回归/n>0 模板/标题特殊字符/负数防御）；计数口径单测（自身排除/回收站排除/去重/歧义计入/围栏排除联动 scanWikiTitleRefs）；编排单测（守卫先行/降级不阻断——mock confirm 捕获文案）；typecheck + 全量测试绿。隔离手工：删 3 篇引用的笔记 → 两行文案逐字；删零引用 → 现状单行；删除与取消行为零变化；三框（删除/未保存/重命名）文案归属逐字区分；\n 换行呈现核验；零写文件。
- 测试策略：纯函数与编排（mock window.confirm）全可单测；confirm 呈现为隔离手工。
- **分支来源口径**：三确认框以文案特征逐字断言归属；有引用/零引用两分支文案差异显式断言。
- 预估规模：S-M（~200 行增量）。

**T06 · C54 文内搜索大小写与正则切换（迭代 6 · 检索域浅步）**

- 新增：无；修改：`src/renderer/lib/viewer-find.ts`（FindMatchOptions + 三函数第三参 + validateFindQuery）、`src/renderer/lib/__tests__/viewer-find.test.ts`、`src/renderer/components/ViewerFindBar.tsx`（Aa/.* 按钮 + 无效正则文案）、`src/renderer/components/ViewerEditor.tsx`（重放 effect options 传参与依赖）、`src/renderer/state/store.ts`（两会话态字段 + toggle + 重置点）、`src/renderer/lib/__tests__/shortcuts.test.ts`（状态机增量）、`src/renderer/components/ShortcutHelpDialog.tsx`（说明行——与 T07 同区先后落位）、`src/renderer/styles/global.css`（--find-toggle-active + 按钮样式）、`src/renderer/styles/__tests__/tokens.test.ts`（名单）。
- 目标：Aa/.* 两枚切换（激活态 token 浅染 + aria-pressed/data 属性机器可区分）；正则默认不敏感、Aa 叠加去 i；无效正则计数区「正则表达式无效」且流转 no-op；切笔记/关栏重置全关；缺省口径字节级零回归；高亮/定位复用零改动；C48/全局搜索口径不受影响。
- 关键接口/状态：planTextMatches/countTextMatches(text, query, options?)；validateFindQuery；store inNoteFindCaseSensitive/inNoteFindRegex（会话态）+ closeInNoteFind/selectNote 重置；ViewerEditor effect 依赖扩展。
- 验收标准（可测口径）：options 三态单测（缺省回归逐字/敏感/正则 gi 与 g/无效正则 []/零宽防御/特殊字符/中英混排偏移/Aa 叠加/普通词一致性断言）；validateFindQuery 三态；状态机单测（toggle/关栏重置/切笔记重置）；tokens.test 通过；typecheck + 全量测试绿。隔离手工：搜「Work」开 Aa → 小写不命中、关 Aa 全命中；开 .* 输 `colou?r` 两形态命中计数正确；`([` → 「正则表达式无效」且 ↑↓ no-op；切笔记重置；零写文件。
- 测试策略：纯函数与状态机全可单测；按钮视觉/激活态为 DOM 豁免。
- **分支来源口径**：文内搜索高亮 span（viewer-find 类）、C45 未解析 span（.wiki-link-unresolved）、wiki 内链 span、列表 `<mark>` snippet 以类名/协议前缀特征区分归属断言（P3-2 直接对应面）。
- 预估规模：M（~330 行增量）。

**T07 · C53 搜索语法操作符（迭代 7 · P0 · 本批最大口径面）**

- 新增：`src/shared/search-syntax.ts`、`src/shared/__tests__/search-syntax.test.ts`；修改：`src/renderer/components/SearchBar.tsx`（doSearch 操作符编排分支）、`src/renderer/components/ShortcutHelpDialog.tsx`（语法说明行）。ItemList/store/search-service **零触碰**。
- 目标：`tag:`/`type:`/「精确短语」操作符子集（同型 OR 跨型 AND、空值/非法值空集、未闭合引号容错、引号内字面）；token 路径索引零改动后置过滤、纯操作符路径全量过滤 updatedAt 倒序、limit 50 如实缩减；无操作符查询字节级零回归；历史照旧原始串；占位文案零回归；帮助面板语法说明行。
- 关键接口/状态：SearchSyntaxAst + parseSearchSyntax + matchesSyntax + filterHitsBySyntax + buildOperatorHits（shared 纯函数族）；doSearch 增量分支（hasOps 判定三路径）；searchQuery 派生口径（D1/UNCLEAR-2）。
- 验收标准（可测口径）：解析纯函数单测（全形态 + 普通查询恒等零回归断言）；过滤编排单测（同型 OR/跨型 AND/空值空集/非法 type/短语含围栏内命中/tag 大小写敏感/纯操作符倒序与 snippet 空串）；与 C47 历史链路联动断言（原始查询入历史）；typecheck + 全量测试绿。隔离手工：`tag:报销` 仅该标签笔记；`tag:报销 type:note "季度总结"` 组合正确；同型多值 OR；`tag:` 空值零结果现状空态；未闭合引号容错；无操作符查询与 v0.13.0 行为一致；历史下拉回放含操作符原串且重搜语义一致；C61 回填 + 操作符协同走查。
- 测试策略：解析/过滤纯函数全可单测（本任务可测面核心）；SearchBar 编排与行渲染为 DOM 豁免（rig 走查）。
- **分支来源口径**：搜索命中行分支（searchHits 路径头部/snippet 行）与普通列表行分支以搜索模式状态特征区分；snippet 高亮归属索引分支（纯操作符 snippet 恒空串断言——不产生新 snippet 路径）。
- 预估规模：M（~420 行增量）。

**T08 · C59 拖拽增强（迭代 8 · bytes 通道）**

- 新增：`src/renderer/lib/drop-media.ts`、`src/renderer/lib/__tests__/drop-media.test.ts`；修改：`src/shared/constants.ts`（VIDEO_EXTS/AUDIO_EXTS 迁入）、`src/core/media-service.ts`（import 改址 + saveVideoBytes/saveAudioBytes）、`src/core/__tests__/media-service.test.ts`、`src/shared/ipc.ts`（media:saveMediaBytes + 载荷）、`src/preload/index.ts`、`src/main/ipc-handlers.ts`、`src/shared/__tests__/ipc-contract.test.ts`、`src/renderer/api/kb.ts`、`src/renderer/components/MarkdownEditor.tsx`（handleDroppedMedia + onDrop/粘贴板接线）。
- 目标：图片/视频/音频/忽略四分组提取（扩展名大小写不敏感）；200MB 护栏超限跳过中文提示；bytes IPC 落盘 media/videos|audio（命名与校验口径镜像路径式函数）；光标插入引用；三态状态栏文案；失败中文不静默；粘贴板同构（P1 做）；非白名单静默（P1 披露顺延）。
- 关键接口/状态：extractMedia/buildDropInsertMessage/buildOversizeMessage/MEDIA_DRAG_MAX_BYTES；media:saveMediaBytes 频道（载荷 kind/fileName/data）；saveVideoBytes/saveAudioBytes；handleDroppedMedia 取代 handleImages 调用位（图片通道内部零改动）。
- 验收标准（可测口径）：extractMedia 单测（白名单/大小写 .MP4/.WAV/MIME 图片优先/混合/空/ignored）；文案组合单测（三态分句省略/(0,0)/超限尾注组合）；media-service bytes 单测（校验中文/命名序号/目录落盘/空 buffer）；ipc-contract 断言；typecheck + 全量测试绿。隔离手工：拖 .mp4 → media/videos 落盘 + 光标插入 + 文案；拖 .mp3 → media/audio；图+视频混合合并文案；大写 .MP4 入流程；.txt 忽略；超护栏中文提示跳过；保存后引用合法预览可播；快照合法触发；思源「本地改动」重推（隔离实例）；粘贴板音视频。
- 测试策略：纯函数/core 函数/契约全可单测；拖拽交互为 DOM 豁免（rig 小样本走查）。
- **分支来源口径**：三分支（图片/视频音频/忽略）以状态栏文案 + 落盘扩展名/目录归属双特征区分断言（P3-2 纪律）；C59 为零侵入断言唯一例外（目标笔记仅引用行变更 + 非目标笔记不变）。
- 预估规模：M（~400 行增量）。

**T09 · C60 单篇 PDF 导出（迭代 9 · 隐藏窗口新形态置末段）**

- 新增：`src/main/pdf-export.ts`、`src/main/__tests__/pdf-export.test.ts`；修改：`src/shared/ipc.ts`（note:exportPdf + 载荷）、`src/preload/index.ts`、`src/main/ipc-handlers.ts`（薄委托 handle）、`src/shared/__tests__/ipc-contract.test.ts`、`src/renderer/api/kb.ts`、`src/renderer/state/store.ts`（assembleExportHtml 抽取 + exportCurrentPdf + exportPdfRunning）、`src/renderer/components/ViewerEditor.tsx`（导出 PDF 按钮）、`src/renderer/lib/commands.ts`（note.exportPdf——31→32）。
- 目标：双入口（阅读区按钮 + 命令面板）；主进程编排（临时文件/隐藏窗口/loadFile/printToPDF A4 背景/保存框同名序号/落盘）；取消静默/失败中文/单任务锁；成功「已导出 PDF」；finally 清理必达；exportCurrentHtml 回归零改动。
- 关键接口/状态：exportPdfFromHtml(opts, deps?)（注入缝 + 模块级 busy）；NoteExportPdfPayload {title, noteId, html, lastDir?}；ExportNaming 主进程命名复用；exportPdfRunning store 锁；assembleExportHtml 抽取共享。
- 验收标准（可测口径）：pdf-export mock deps 编排单测（取消静默 null/失败中文/busy 互斥/三路径清理必达调用断言/printToPDF 参数口径/命名序号）；ipc-contract 断言；动作表 31→32 断言；typecheck + 全量测试绿。隔离手工：导出图文笔记 → 默认文件名正确 → PDF 可打开中文图片背景正常；取消静默无残留；连续两次同名序号；导出中重复触发单任务；只读目录失败中文；导出前后笔记 .md 字节不变；隐藏窗口无泄漏（任务管理器）；临时目录无残留；HTML 导出回归走查。
- 测试策略：编排（mock deps）/契约/命名全可单测；真实窗口与打印管线为隔离手工面（实机核验项）。
- 预估规模：M（~450 行增量）。

**T10 · C57 MCP 工具扩展第二批（迭代 10 · 迁移重构置末预留兜底）**

- 迁移：`src/renderer/lib/wiki-links.ts`/`preview-text.ts`/`random-review.ts` + 三测试文件 → `src/shared/`（git mv，D6 清单）；修改：消费方 import 改址（LinkPanel/ViewerEditor/url-sanitize/ItemList/HoverPreviewCard/advanced-filter/commands + 相关测试——S4 grep 全量补全）、`src/mcp/tools-read.ts`（get_backlinks/random_note/list_todos includeCompleted + description 定稿）、`src/mcp/__tests__/mcp-tools.test.ts`（工具数 11→13 受控更新 + 新工具用例）。
- 目标：三模块两端同源（零行为变更，既有 wiki-links 48 例迁移全绿）；get_backlinks 反链清单（去重 + refCount + 自引用忠实 + NotFound 中文 + 回收站不可为目标）；random_note 均匀随机（与 C36 同源、空库中文信封）；includeCompleted 默认零回归；工具 11→13 全只读零新增写路径；MCP 纪律不变（独立进程/信封/ensureFresh）。
- 关键接口/状态：shared/wiki-links（buildLinkGraph.inByTarget 消费）；shared/random-review（pickRandomNote 复用）；ToolContext 零扩展；list_todos inputSchema 增参。
- 验收标准（可测口径）：迁移后既有测试全绿（同源断言 + git rename 核实）；get_backlinks 单测（去重/refCount/自引用/NotFound/回收站口径/与 LinkPanel 一致）；random_note 单测（均匀性固定种子/排除/空库信封）；includeCompleted 单测（默认回归/true 全量/字段契约）；Token 扫描 13 工具；既有 11 工具零回归；typecheck + 全量测试绿。隔离手工：独立 MCP 进程（dist-mcp/bin.js）跑通 13 工具；get_backlinks 与桌面链接面板一致；random_note 与 C36 语义同源；includeCompleted 与待办视图口径一致；失败信封简体中文；渲染层链接面板/内链渲染/悬浮预览/词数统计迁移后零回归走查。
- 测试策略：迁移同源断言 + 三工具契约/fixtures 全可单测；独立进程与渲染回归走查为隔离手工面。
- 预估规模：M（~450 行增量 + 迁移改址）。

### 8. 共享知识（跨文件约定）

```
分层与依赖方向
- src/shared/ 本批 1 个新纯函数模块（search-syntax）+ 3 个迁入模块（wiki-links/preview-text/random-review）：
  零依赖、零 DOM、零 electron、零 store——node 可单测；core/renderer/MCP 多端同源消费
  （core 不得反向 import renderer 为硬约定；renderer 不得反向 import core——C59 白名单迁 shared 的直接依据）
- src/renderer/lib/ 本批 4 个新纯函数模块（note-lock/delete-confirm/backup-status/drop-media）：同零依赖约定；
  delete-confirm 允许 import shared/wiki-refs（scanWikiTitleRefs 复用）——跨层方向合法（renderer → shared）
- src/main/pdf-export.ts 为主进程功能模块（Electron 能力留主进程纪律强化）：依赖注入缝（deps 可选）为可测性而设，
  缺省真实实现；ipc-handlers 薄委托；模块级 busy 锁
- src/core/ 演进面（prefs/backup/media）：注入惯例 + fixtures 可测；core 不 import electron 红线延续；
  数据写路径一律经既有公共方法（media bytes 函数为既有语义延伸，零新写路径类型）
- DOM 操作留组件层；lib 零 DOM 约定不破；preload 只做白名单转发

prefs v2 演进（C58/C55 共享节奏，T03 产出 T04 复用）
- PREFS_VERSION 维持 2（本批零 bump——字段只增不 bump，C46/C47 模式延续）；
  PrefsData = {version, pins, recent, tagColors, queries, lastBackupAt, locks}——跨进程契约，写权限归 PrefsService 独占
- load() 判定链零改动（quarantine 仅真损坏/未知版本；v1 迁移分支零触碰——version=2 字段演进不触发）
- 字段级 normalize 惯例：locks = toStringArray 同款 + 非字符串剔除 + 陈旧 id 保留不剪枝；
  lastBackupAt = 非字符串回落 null（宽松——展示层格式化容错）
- 落盘纪律沿用：enqueue 串行化 + SafeFs.atomicWrite；字段写入一动作一频道（prefs:setLock——togglePin/setTagColor
  同构；prefs:removeQuery 同构）；lastBackupAt 为 core 直调例外（零 IPC——主进程侧服务间装配场景）；
  store 切片经 refreshNotes prefsGet 联动搭车（零新增拉取路径）

搜索口径族（C53/C54/C61/C47/C37 衔接一致）
- 全局搜索：操作符解析单一来源 shared/search-syntax（parse/matches 纯函数）；tag 匹配 = 大小写敏感精确
  （侧栏过滤/sanitizeTags 同款）；短语 = body 大小写不敏感子串且围栏不排除（全文语义——与 C37 文内搜索
  围栏内可命中口径一致）；同型 OR 跨型 AND；空值/非法值 = 空候选集诚实
- 索引层零触碰红线：tokenizer/InvertedIndex/search-service/limit 50 全零改动——缩减为如实口径非缺陷
- 文内搜索：viewer-find options 缺省 = 现状口径（字节级回归）；正则默认不敏感、Aa 叠加去 i；
  无效正则 [] + validateFindQuery 文案判定（组件层）；命中对 UTF-16 偏移口径与子串同构
- 历史：pushQuery/removeQuery 同族不可变口径；recordQuery 照旧原始查询串（操作符串全语义可回放）

编辑入口与锁定（C55）
- tryBeginEditing 为编辑态置位唯一入口（六置位点收编——未来新入口经评审约定引用，防漂移纪律）；
  判定单一来源 isNoteLocked；拦截文案单一来源 LOCK_BLOCKED_MESSAGE
- 锁定语义边界 = 编辑态误改防护：quick-capture 追加/C43 引用改写/导入/MCP/思源拉取/删除均豁免（D2 裁定
  登记 UNCLEAR-4）；锁定态仅存本地 prefs（不进 front-matter/noteFingerprint/同步记录——思源零破坏）

确认与披露（C56）
- buildDeleteConfirmText 单一来源：n=0 现状逐字（deleteSelected 与未来批量路径共用基线）；
  计数口径 = scanWikiTitleRefs 复用 + 自身排除 + 回收站天然排除 + 歧义同名如实计入；异常降级不阻断
- 三确认框（删除/未保存/重命名）文案特征归属纪律——分支来源断言基础

媒体与拖拽（C59）
- 白名单单一来源 shared/constants（VIDEO_EXTS/AUDIO_EXTS——core 与 renderer 双端同源）；
  扩展名判定 toLowerCase 大小写不敏感；图片 = MIME 判定既有口径零改动
- 引用语法 ![](rel) 同族（video-note 内嵌形态参照）；落盘命名 nextIndex 序号口径与路径式函数一致；
  护栏 MEDIA_DRAG_MAX_BYTES = 200MB 渲染层前置（交互护栏语义）

PDF 导出（C60）
- 命名职责留主进程（ExportNaming.sanitizeFileStem + uniqueFileName .pdf——export:html 先例同源）；
  printToPDF 参数定稿 { printBackground: true, pageSize: 'A4', displayHeaderFooter: false }；
  隐藏窗口生命周期红线：finally 窗口 destroy + 临时文件 rm（成功/失败/取消三路径清理必达）；
  装配段 assembleExportHtml 为 HTML/PDF 共享（exportCurrentHtml 行为零变更）

MCP 纪律（C57）
- 工具定义结构/错误信封（guard → CoreError → isError 中文）/独立进程红线（dist-mcp esbuild bundle、
  不接触应用配置）/只读索引容忍陈旧 ensureFresh 口径不变；新工具全只读零新增写路径；
  迁移重构纪律：git mv + import 改址 + 零行为变更 + 既有测试全绿（todo-extract C49 先例三度延续）

Esc 分层固定序（本批零新增层零新增快捷键；仅 tagColorPicker 检查序位移——T02 一处更新）
- 终态序表（shortcut-table 头注 + closeTopLayer + App.tsx overlayOpen 名单 + shortcuts.test 四处同步）：
  浮层（commandPalette → quickSwitcher → shortcutHelp → settings → syncPanel → linkCollector → videoSaver →
  exportDialog（锁定）→ tagDialog（锁定）→ templateDialog → advancedFilter → backupDialog（锁定）→
  importDialog（锁定）→ lightbox → inNoteFind（非模态）→ hitsPreview（非模态）→ captureOverlay（非模态）→
  unsavedChanges → tagsManage（锁定）→ renameConfirm（锁定）→ tagColorPicker（非模态——T02 移至组末：
  修复对话框内色板 Esc 层序，D6））→ 焦点模式 → 编辑态 → 搜索态
- overlayOpen 布尔名单维持 17 项（零新增——C59 拖拽非浮层、C60 原生保存框、C55/C58 无浮层——核实零插入写明）；
  浮层组件禁止自建 window Esc 监听约定延续；SearchBar 局部下拉/ViewerFindBar 非模态先例延续

样式与 z-index
- 新组件样式一律消费 token（分区外零字面量静态检查持续生效）；暗色兼容 = 新颜色 token 进覆盖分区 +
  COLOR_TOKENS 名单（--badge-lock/--find-toggle-active 两枚）；字符图标零资源原则延续（🔒/Aa/.* /✕ 类文字或 CSS 形态）
- z-index 阶梯登记（既有 2/5/40/44/45/60/100 不动）：TagManageDialog 内色板提层走局部覆盖
  （backdrop 101 / picker 102——modal 100 族之上、同对话框内最高）；其余零新 z 面
- 色点仅辅助非唯一信息通道（标签文本恒在——可访问性口径延续 C46）

现有约定（保持不变）
- front-matter 键集固定、时间戳 ISO 8601 UTC、媒体引用 POSIX 相对路径；既有目录零新增
  （C59 走既有 media/videos|audio；C60 产物库外）；watcher 300ms 防抖实时刷新零改动；原子写 tmp+rename；
  索引 reindexDoc 联动既有语义
- 界面文案全部简体中文（本设计引用处即 PRD 定稿逐字）；零新增依赖；迭代期不动 package.json 版本号与 CHANGELOG

验证与隔离（硬约定，沿用 0.6.0～0.13.0）
- 界面手工验证必须隔离：构建后 npx electron . --user-data-dir=<系统临时目录新目录>；禁止真实用户配置启动；
  禁读真实应用数据目录（F:\tool\zsk\data）与真实思源实例；本批 rig 建议名 kb-verify-i50b3
  （含人为老化 lastBackupAt 的 prefs 样本——C58 走查；含视频/音频小样本——C59 拖拽走查）；
  验证后清理自建临时目录（收尾清理沿用「待用户确认」口径）
- core 测试一律 createTestEnv/fixtures 临时知识库 + 测后 cleanup；渲染层/shared 纯逻辑测试放 __tests__（node 环境）
- 每迭代提交前：typecheck + 全量 vitest 绿 + 中文 conventional 提交信息 + 隔离手工项写入提交说明；
  推送由主理人统一重试（本地领先远端 1 提交现状——设计侧零 git 写操作）
```

### 9. 任务依赖图

```mermaid
graph LR
    BASE["v0.13.0 基线（1230 例测试 · token 分区 · Esc 层序 17 项 · prefs v2 字段模式 · wiki-refs/query-history/TagColorPicker 资产在位）"]
    BASE -.C47/query-history 资产.-> T01["T01 C61 历史回填单删（迭代1）"]
    BASE -.C40/C46 色板资产.-> T02["T02 C62 颜色触达（迭代2）"]
    BASE -.prefs 字段模式/backup-storage.-> T03["T03 C58 备份状态（迭代3）"]
    T03 ==prefs 第 N 字段节奏（软）==> T04["T04 C55 锁定 P0（迭代4）"]
    BASE -.wiki-refs/deleteSelected.-> T05["T05 C56 删除披露（迭代5）"]
    BASE -.C37 viewer-find/ViewerFindBar.-> T06["T06 C54 文内切换（迭代6）"]
    T01 ==SearchBar 组件错峰（软）==> T07["T07 C53 操作符 P0（迭代7）"]
    BASE -.onDrop/media-service/saveImage.-> T08["T08 C59 拖拽媒体（迭代8）"]
    BASE -.export-html/Electron 内置.-> T09["T09 C60 PDF 导出（迭代9）"]
    T07 ==search-syntax shared 同源协同（软）==> T10["T10 C57 MCP 第二批（迭代10）"]
    T04 -.安心域验证节奏共享.-> T05
    T06 -.检索域一浅一深.-> T07
```

依赖说明：**硬依赖零条**——十任务对基线均为惯例复用（虚线：store/lib/组件模式、token 分区、Esc 层序机制、prefs v2 字段模式、NoteService/media/prefs 公共路径、C40/C46/C47/C37/C43 资产）。软依赖三条为施工顺序考量（非代码等待，迭代顺序天然满足）：**T03 → T04**（prefs「version=2 第 N 字段」节奏先行——T03 建立 lastBackupAt 首字段范式、T04 复用同模式加 locks，PRD §3.3 明示）；**T01 → T07**（SearchBar 组件改动错峰——T01 先修回填/单删并稳定下拉结构，T07 后叠 doSearch 操作符编排，PRD 明示同组件错峰）；**T07 → T10**（search-syntax 落 shared 为 C57 P1 MCP 参数预留同源——T10 置末天然满足且 wiki-links 迁移与 C56 wiki-refs 消费零冲突）。共享追加面（global.css 独立块、store 独立字段区、commands 追加动作、ipc-contract.test 四次增量、shortcuts.test 三次增量）为纯追加式共存，提交顺序串行（迭代顺序 T01→T10）即无冲突。提交顺序即迭代顺序（PRD §3.3 施工顺序）；最长软耦合链 BASE→T03→T04 与 BASE→T01→T07→T10；每任务文件数 11/8/13/15/4/8/5/11/10/16，均 ≥3。T10 置末预留兜底验证时间（C49/C43 后置先例同款）；T09 隐藏窗口新形态置于 T10 迁移之前避免双高关注项相邻叠加（PRD 排序原则⑤）。

---

## 附：P0 需求覆盖矩阵

| 需求 | 设计落点 | 任务 | 备注 |
|------|----------|------|------|
| C53 解析纯函数（tag:/type:/短语/大小写口径/围栏不排除） | 1.10、D1 | T07 | shared/search-syntax；引号内字面/未闭合容错 |
| C53 组合语义（同型 OR 跨型 AND/空值空集/AST 钉死） | 1.3-D1、1.10 | T07 | emptyTag/emptyType 标志；非法 type 归并 |
| C53 后置过滤编排（token 路径/短语内存/纯操作符全量/倒序/limit 50 如实） | 1.10、D1 | T07 | doSearch 增量分支；索引层零触碰 |
| C53 零回归与零新增面（普通查询恒等/历史原始串/零写零 IPC） | 1.10 | T07 | 恒等断言钉死；占位文案零回归 |
| C53 UI 口径（占位零回归/帮助面板行/snippet 零改动） | 1.10 | T07 | ShortcutHelpDialog 静态行（D 登记） |
| C53 分支来源口径 | 1.10 | T07 | 搜索命中行 vs 普通列表行；snippet 归属索引分支 |
| C54 viewer-find options 只增扩展（缺省零回归/正则 flags/无效正则文案/空查询不变） | 1.9.1 | T06 | validateFindQuery 文案判定；零宽防御 |
| C54 两枚切换按钮（Aa/.* token 激活态/机器可区分/即切即算） | 1.9.2 | T06 | aria-pressed + data-active；--find-toggle-active |
| C54 会话态重置/高亮定位复用/C48 并存/零写零 IPC | 1.9.2 | T06 | closeInNoteFind/selectNote 重置点 |
| C54 分支来源口径 | 1.9.2 | T06 | 高亮 span 族类名/协议前缀区分 |
| C55 prefs locks 字段（补默认/非法剔除/陈旧保留/版本零改动） | 1.7.1 | T04 | C46/C47 模式复用 |
| C55 prefs:setLock 频道契约链五件 + setLock 方法 | 1.7.1 | T04 | UUID 校验/幂等/串行化 |
| C55 全入口守卫（§5-7 清单一处不漏/统一抽象/纯函数可测/零回归） | 1.7.2、D2 | T04 | tryBeginEditing 六置位点收敛；逐入口定夺表 |
| C55 入口 UI（按钮/徽标/三文案/即写 prefs/实时刷新） | 1.7.2 | T04 | .btn 同族 + badge-lock token |
| C55 边界口径五条（删除/MCP/思源/新建/front-matter） | 1.7.2、D2 | T04 | OQ3 批准逐项落实 |
| C55 零笔记写入 + 单测族 + 分支来源口径 | 1.7.2 | T04 | 拦截/直通文案区分；徽标族区分 |
| C56 buildDeleteConfirmText（n=0 逐字/n>0 模板） | 1.8.1 | T05 | 文案单一来源 |
| C56 计数口径（自身/回收站排除/去重/歧义计入/内存零 IPC） | 1.8.1 | T05 | scanWikiTitleRefs 复用 + filter 自身 |
| C56 deleteSelected 接线（守卫先行/行为零变化/降级不阻断） | 1.8.2 | T05 | 只增披露不增步骤 |
| C56 分支来源口径（三框区分/两分支差异） | 1.8.2 | T05 | 文案特征逐字断言 |
| C57 wiki-links 迁移前置（shared 落位/零行为变更/48 例钉死） | 1.13、D6 | T10 | 三模块连带（preview-text/random-review） |
| C57 get_backlinks（去重/refCount/NotFound/回收站口径/零写入） | 1.13 | T10 | inByTarget 消费 LinkPanel 同源 |
| C57 random_note（均匀/排除/空库信封同源） | 1.13 | T10 | pickRandomNote 复用 |
| C57 includeCompleted（默认零回归/全量/契约不变） | 1.13 | T10 | list_todos 增参 |
| C57 工具 11→13 + 纪律不变 + description 定稿 + 契约测试 | 1.13 | T10 | Token 扫描覆盖 |
| C58 prefs lastBackupAt（补默认 null/成功终态/取消失败不记录/core 直调零 IPC） | 1.6.1、D3 | T03 | BackupService prefs 注入 best-effort |
| C58 存储体检扩展（历史统计复用/最近备份行/文案定稿/防抖沿用） | 1.6.2 | T03 | 偏差登记：HistoryStats 复用（§5-1） |
| C58 启动轻提示（两态文案/30 天阈值/至多一次/非模态/不影响启动链路） | 1.6.2 | T03 | backupReminderText + bootstrap 接线 |
| C58 零写零目录 + 单测族（固定时钟/编排三态） | 1.6、1.16 | T03 | — |
| C59 extractMedia（图片既有口径/白名单大小写不敏感/忽略同构） | 1.11、D4 | T08 | 白名单迁 shared（偏差登记 §5-3） |
| C59 bytes 落盘通道（新频道/media-service 函数/引用语法/200MB 护栏） | 1.11、D4 | T08 | saveMediaBytes 定夺；护栏渲染层前置 |
| C59 状态栏三态文案 + 失败不静默 | 1.11 | T08 | buildDropInsertMessage/buildOversizeMessage |
| C59 零新增目录 + 快照/思源语义 + 单测族 + 分支来源口径 | 1.11 | T08 | 双特征区分断言；零侵入例外口径 |
| C60 note:exportPdf 契约链 + 主进程编排（临时文件/隐藏窗口/printToPDF/保存框/落盘/清理） | 1.12、D5 | T09 | pdf-export.ts 注入缝；清理必达红线 |
| C60 双入口（按钮 + 命令面板/文案定稿/置灰口径） | 1.12 | T09 | 31→32 动作 |
| C60 反馈口径（成功/取消静默/失败中文/单任务锁） | 1.12 | T09 | exportPdfRunning + 主进程 busy 双保险 |
| C60 零触碰 + 隐藏窗口生命周期红线 + 单测族 | 1.12、1.16 | T09 | mock deps 编排单测 + 实机核验项 |
| C61 回填修复（点击/Enter → setInput + doSearch/口径原文） | 1.4.1 | T01 | research 一步增量 |
| C61 单项删除（✕ 悬停/无确认无提示/通道定夺/即存 prefs） | 1.4.2 | T01 | prefs:removeQuery 新频道定夺 |
| C61 removeQuery 纯函数（trim/no-op 原引用/不可变）+ prefs 方法 | 1.4.2 | T01 | pushQuery 同族口径 |
| C61 零写零新存储 + C47 零回归 + 单测族 | 1.4 | T01 | 回填为隔离手工验证项 |
| C62 对话框色点 + 颜色按钮 + 色板复用（含无颜色/层序登记/即写 prefs） | 1.5、D6 | T02 | 提层三件配套 + 层序位移 |
| C62 命令面板 filter.tag.* 色点（行内 CSS 零图片/无色零变化/数据源既有） | 1.5 | T02 | CommandPalette 渲染派生（动作结构零改动） |
| C62 零存储零 IPC + C46 零回归 + 单测口径 | 1.5 | T02 | 交互隔离手工 |
| 每迭代 typecheck + 全量测试绿 + 一提交 | §7 各完成判定、§8 | T01～T10 | 1230 例基线不回归，增量逐迭代登记 |

### 批次级完成判定（IS_PASS 口径）

1. **迭代级（每迭代强制）**：`npm run typecheck` 通过；`npm test` 全量绿（1230 例基线不回归 + 本迭代新增用例，计数登记 test_report 惯例；**三处既有断言受控例外逐一举证**——prefs-service.test getData 形状联动（T01/T03/T04 字段演进必然）、mcp-tools.test 工具数 11→13（T10 特性本体）、shortcuts.test 色板层序断言（T02 位移联动），其余一律只增不改）；一次中文 conventional 提交；渲染层无法自动化的部分在提交说明中列明「隔离手工验证项」；零侵入断言——特性操作前后库内既有 `.md` 字节 hash 不变（**C59 除外**：目标笔记仅引用行变更为特性本体，断言口径 = 非目标笔记字节不变 + 目标仅引用行变更；其余九特性全部零写）。
2. **批次级 IS_PASS**：① 10 迭代 = 10 次提交全部完成且各自通过迭代级门槛；② 全量测试绿（基线 + 增量），既有测试断言零修改（三处受控例外除外且逐一举证）；③ Esc 层序终态四处同步钉死（shortcut-table 头注序表 + closeTopLayer + App.tsx overlayOpen 名单 **17 项不变** + shortcuts.test 清单——本批零新增层，仅 tagColorPicker 检查序位移）；④ tokens.test 全断言通过（COLOR_TOKENS 名单增量：--badge-lock + --find-toggle-active 两枚；分区外零字面量）；⑤ ipc-contract 增量显式断言通过（**4 新频道**：prefs:removeQuery / prefs:setLock / media:saveMediaBytes / note:exportPdf——C58 零新增 IPC、C57 独立进程零 Electron 频道）；⑥ prefs v2 字段演进红线走查——隔离 rig：locks/lastBackupAt 缺字段补默认 + 非法剔除 + 陈旧 id 保留 + quarantine 零误伤 + pins/recent/tagColors/queries 零丢失（T03/T04 迭代级即验，批次级复核）；⑦ 思源零破坏——零新增属性、`siyuan-sync.json` 结构不变、锁定态不进指纹、C59 隔离实例「本地改动重推」核验、`src/core/siyuan/` 零 diff；⑧ 检索零回归双断言——无操作符查询与 v0.13.0 行为一致（T07）+ viewer-find 缺省口径命中对一致（T06）；⑨ 隐藏窗口与临时文件零泄漏（T09 实机核验——任务管理器/临时目录）；⑩ CHANGELOG v0.14.0 条目（Added 十特性；Changed 如实登记——C56 删除确认文案增量（OQ4 已报备）、C54 文内搜索栏新增按钮、C53 帮助面板文案行、C58 启动轻提示为新行为、C61 观察项修复可入 Fixed 口径评估；release_plan 阶段统一评估）；⑪ 安装包批次末统一 v0.14.0（QA/release_plan 阶段职责；回滚锚点 = 0.13.0 安装包留盘——**本批 prefs 演进为 version=2 字段追加，回滚至 0.13.0 无版本降级风险**：0.13.0 读 v2 文件对 locks/lastBackupAt 为未知字段，normalize 按字段读取不受牵连——PRD §7.1 口径，release_plan 阶段核实登记）；⑫ 知识沉淀（Cognee 项目库「个人项目与工具」批次 3 交付状态条目 + 经验库按栈打标【Electron/桌面】【React/前端】等 ✅/⚠️ 两面——搜索操作符零索引触碰后置过滤、prefs version=2 字段追加零迁移、编辑入口多点守卫收敛、隐藏窗口 printToPDF 生命周期、bytes 拖拽 IPC 护栏、wiki-links 三模块迁移等，PRD §7.3 纪律）。
3. **回滚锚点**：0.13.0 安装包留盘（历批惯例）；每迭代独立可验收、独立可回退（迭代间范围隔离，PRD §3.3 排序原则⑥）；T10 置末预留兜底验证时间（C40/C49 后置先例同款）；OQ4 回退成本 = buildDeleteConfirmText 返回现状文案一行常量（零返工面）。

---

*本设计为 50 迭代计划批次 3（v0.14.0）唯一架构侧交付物；主理人可交 S3/S4 实施。§7 各任务完成判定与 §8 共享约定为实施纪律基线；UNCLEAR 15 条均附默认口径与改动面，主理人复核推翻任一条按迭代范围隔离返工。与 PRD 的偏差共 9 处（C58 StorageReport 复用既有 HistoryStats 零新增字段、C61 单删通道定夺 prefs:removeQuery、C59 音视频白名单迁 shared/constants、C60 IPC 载荷命名职责留主进程、C57 迁移面扩为三模块（preview-text/random-review 连带）、C53 searchQuery 派生口径 S2 定夺、C55 P1 列表行标记顺延（lockToggle 命令做）、C56 P1 批量路径披露顺延、C54 无效正则实现形态（纯函数返 [] + validateFindQuery 文案判定））已在 §5 与相关小节逐条登记；10 任务突破技能默认 5 任务上限沿用批次 1/2 用户裁定。*