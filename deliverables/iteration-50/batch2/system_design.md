# 本地知识库 · 50 迭代计划 · 批次 2（v0.13.0 组织深化与收集效率）系统设计

> 角色：S2 架构师（高见远）｜日期：2026-12-20｜状态：可交 S3/S4 实施
> 输入：`deliverables/iteration-50/batch2/prd.md`（550 行，C43–C52 十特性；§6 九条 OQ 均附代理裁定建议，其中 **OQ1（C43 确认框+批量改写）已获主理人批准**——任务指令明示，按批准态施工，降级方案仅留档；OQ3 prefs v2 迁移为红线级约束；§5 事实基线 15 条）、批次 1 设计先例（`iteration-50/batch1/system_design.md` 1193 行——口径/共享约定/完成判定格式照此）与 iteration-20 batch3/4 设计先例（结构口径）、开工前对关键落点的源码再核实（本文所有行号与结论均基于 v0.12.0 已交付基线工作区 HEAD 1dbaf20 实读）
> 附图说明：本批按任务指令**只产出本文档一个文件**——模块关系图（§1.2）、类图（§3）、时序图（§4）、任务依赖图（§9）全部内嵌 Mermaid，不另立 `.mermaid` 侧车文件（批次 1 豁免惯例延续）。
> 任务规模裁定：沿用批次 1 用户裁定——本批 **10 任务 = 10 迭代 = 10 次提交**，突破技能默认 5 任务上限以用户裁定为准（PRD §3.3 施工顺序即任务顺序）。

---

## Part A：系统设计

### 1. 实现方案

#### 1.1 范围与基线

- 批次范围：10 个迭代 = 10 次 git 提交（中文 conventional），按 PRD §3.3 施工顺序：①C50 列表密度切换（T01）→ ②C51 待办显示已完成（T02）→ ③C52 在文件夹中显示与复制路径（T03）→ ④C46 标签颜色（T04，prefs v2 迁移地基）→ ⑤C47 搜索历史（T05）→ ⑥C45 未解析双链点击创建（T06）→ ⑦C48 搜索命中段落预览列表（T07）→ ⑧C44 快速收集（T08）→ ⑨C49 MCP 工具扩展（T09）→ ⑩C43 笔记重命名与引用同步（T10，本批唯一批量写库 + OQ1 已批准）。排序原则沿用 PRD：低风险速赢先行（T01–T03 全 S 级）→ 共享地基先行（T04 prefs v2 迁移 → T05 复用同版本追加字段）→ 中风险输入/检索项居中（T06/T07，穿插 T08 P0 收集特性）→ 迁移重构与最高关注项置末（T09/T10）。
- 基线：v0.12.0（批次 1 收官），全量测试 **1087/1087（54 个测试文件，PRD §5-1 核实）**；Electron 33 + electron-vite + React 18 + TypeScript + vitest；`global.css` 单文件 2877 行（token 分区 L11–243 含 `[data-theme="dark"]` 覆盖分区 L162 起 + 动效 token 分区 L344 + 空态统一分区 L860）；渲染层自研 CSS；`useSyncExternalStore` 极简 store（`store.ts` 1254 行）。
- 硬约束（全批次生效，PRD §3.0 逐字继承）：**零新增 npm 依赖**；**界面文案简体中文**（PRD 定稿逐字）；**配置只增不改**——C50 在既有 `list` 段新增 `density` 字段、C46/C47 在 `.kbmeta/prefs.json` 新增 `tagColors`/`queries` 字段（**prefs 结构演进须版本化迁移且既有 pins/recent 零丢失**——PREFS_VERSION 1→2，quarantine 隔离分支不得误伤 v1 读路径，OQ3 红线级）；**实时刷新**（watcher/store 链路，免重启）；**「清新高级」视觉基调**（新组件 100% token，分区外零字面量静态检查继续通过，兼容暗色覆盖分区，尊重 `prefers-reduced-motion`；本批色彩增量 = C46 八色色板、C45 未解析链接样式、C51 完成项弱化色，全部 token 化并进出场暗色覆盖分区调校）；**库数据零新增目录**（C43/C44/C45 只经既有写通道触碰既有 `notes/` 文件；C46/C47 为 prefs.json 白名单**文件内**字段演进）；**思源同步语义零破坏**（零新增 `custom-kb-*` 属性、零转换逻辑改动，`noteFingerprint`/`siyuan-sync.json` 结构零改动）。
- OQ 处置：九条 OQ 按代理裁定建议为默认方案推进；**OQ1（C43 重命名确认框与批量改写）已获批准**，本设计按批准态施工（三选设计 + 标题先存/引用后改 + 重名警示如实披露）；OQ3（prefs v2）为红线级约束重点设防（D3）；其余七条为增量口径选择，无破坏性风险。
- 每迭代完成判定基线：`npm run typecheck` 通过 + `npm test` 全量绿（1087 例基线不回归 + 本批新增用例逐迭代计数）+ 一次中文 conventional 提交 + 隔离手工验证项写入提交说明；迭代期间不动 `package.json` 版本号（批次末统一 v0.13.0，release_plan 阶段）。
- 验证 rig：系统 Temp 下 `kb-verify-i50b2` 隔离临时知识库 + 隔离 udd 惯例（PRD §7.4，含真实 v1 prefs 文件样本用于 C46 迁移走查）；真实数据目录 `F:\tool\zsk\data` 与真实思源实例全程零触碰（红线）。
- 源码再核实增补（PRD §5 之外本设计新钉死的事实）：① `wiki-links.ts` 提取侧**别名语法 `[[x|y]]` 不提取、保留字面**（L171/L308——C43 引用扫描与改写的别名匹配须自带口径，不能复用 `extractBodyLinks` 产出）；② `MarkdownEditor.doSave` 已是 `commitDraft` 薄委托（L90-97），标题变更检测接入点在 doSave 委托前；③ `store.ts` `refreshNotes` 末尾已联动 `kb.prefsGet()`（L385-387）——tagColors/queries 经同一切片搭车刷新；④ `NoteService.listAll` 返回含完整 body 与 absolutePath 的 Note（toNote L297-300）——C49 `list_todos` 与 C52 路径解析可直接消费；⑤ `mcp/bin.ts` ToolContext 现装配 `{vault, notes, search, tags, syncReader}`（L123）——C49 `rename_tag` 须扩展 `tagGovernance`；⑥ `shortcuts.test.ts` 在 node 环境经 shortcut-table 传递 import store 并执行 store 动作（1087 例在案）——**store 层会话态布尔/重置语义可直接单测**（C51 开关状态机可测面成立）；⑦ 既有 `prefs-service.test.ts` 以 `PREFS_VERSION` 符号断言 getData() 形状（L63/L81/L106）——v2 演进后形状断言须受控联动更新（D3 登记例外）；「版本不符」用例采用 `PREFS_VERSION + 999`（L101）——迁移后仍隔离，行为断言零改动；⑧ 注册表现任 8 命令键位 mod+f/mod+s/esc/?/mod+k/mod+o/mod+e/mod+d——**mod+j 未占用核实无误**；⑨ 命令面板动作 27 枚逐一点数核实；⑩ `Note.absolutePath` 由 `toNote` 恒填充（L299）；⑪ `localTimeLabel`（templates.ts L123-126）已输出本地时区 HH:mm 零填充——C44 追加行时间戳单一来源直接复用；⑫ `daily-note.ts pickDailyNote`（精确标题匹配大小写敏感/trim/多篇取 updatedAt 最新）——C44 收件箱定位与 C45 点击复检的同款口径资产；⑬ `ItemList` 普通/搜索行均含 `list-item-snippet` 摘要行、待办行无摘要行（C50 compact「摘要行隐藏」口径落点）；⑭ `.list-item` 现行 `padding: var(--space-lg) var(--space-xl)`（global.css L689-693），间距 token 族 --space-3xs(2)/xs(4)/sm(6)/md(8)/lg(10)/xl(12)/2xl(14)/3xl(16) 齐备；⑮ `settings` 分区实况：外观（主题）→ 阅读（阅读字号三档 radio-group 先例）→ 通用（快捷键开关）→ 思源 → MCP → 存储体检。

#### 1.2 总体方案与架构模式

批次 2 的十个特性沿用既有三层模式（渲染层「纯函数模块 lib/ + 组件 components/ + store 动作」；主进程「ipc-handlers 薄桥 + core 服务（可注入、无 electron 依赖）」），按特性性质落位：

1. **C50 列表密度（T01）**：`AppConfig.list` 段第二字段 `density`（normalizeConfig/mergeConfigPatch/defaultConfig 三处增量 + ConfigPatch 经 `Partial<ListConfig>` 自动覆盖零改动——C33 先例同款）+ 设置页「外观」分区三态 radio 行 + 列表容器 `data-density` 属性驱动 CSS（token 引用零字面量）。**零 IPC 新频道零写文件**。
2. **C51 待办显示已完成（T02）**：`todo-extract.ts` 增分组纯函数 `groupTodosByCompletion` + store `showCompletedTodos` 会话态（viewTrash/viewTodos 同款不落盘，退出点重置机械扩展）+ ItemList 待办视图分组渲染（删除线+弱化色 token+「☑」）。**零写零新增 IPC**（todo-extract 已输出 checked，纯消费）。
3. **C52 文件夹/路径（T03）**：IPC 双频道 `note:reveal`/`note:copyPath` + 主进程 `shell.showItemInFolder`/`clipboard.writeText`（BulkReveal「Electron 能力留主进程」纪律同款）+ 阅读区操作行两按钮 + 命令面板两动作。**零笔记写入零内容触碰**。
4. **C46 标签颜色（T04）**：**prefs v2 迁移地基**（PREFS_VERSION 1→2 + v1 读齐即迁回写 + quarantine 边界收窄——D3）+ 八色 token 化色板（含暗色覆盖 + COLOR_TOKENS 名单更新）+ `prefs:setTagColor` 频道 + 侧栏悬停色点按钮与色板浮卡。**笔记 .md 零触碰、颜色不进指纹不进同步**。
5. **C47 搜索历史（T05）**：prefs v2 追加 `queries` 字段（同版本不再 bump）+ `shared/query-history.ts` 维护纯函数 + `prefs:recordQuery` 频道 + SearchBar 聚焦空查询「最近搜索」下拉（重搜/清除记录）。**零笔记写入**。
6. **C45 未解析双链（T06）**：`transformWikiLinks` 口径有意增量升级——未解析且无重名标题合成 `kbunresolved://` 标记链接 + `a` 组件拦截分支渲染未解析样式（既有 kbnote:// 拦截先例同构）+ store 点击复检与 note:create 创建流。**编辑态零改动、目标笔记零触碰**。
7. **C48 命中段落预览（T07）**：分段/摘录纯函数 `lib/hit-preview.ts`（标题块边界/空行回落/围栏排除）+ `HitPreviewPanel` 浮层（setViewerPanel 互斥组第四成员 + 独立 Esc 层登记——D6）+ 定位复用 C37/C38 机制（LocateIntent 增可选 `targetHitIndex`）。**纯内存计算零写零新增 IPC**。
8. **C44 快速收集（T08）**：追加行纯函数 `lib/quick-capture.ts`（localTimeLabel 单一来源）+ `QuickCaptureOverlay` 非模态输入浮层（captureOverlay 层序登记）+ store 捕获动作（pickDailyNote 同款定位幂等、note:create/update 复用、mtime 乐观锁、失败保输入）+ 命令面板两动作 + `capture.open` mod+j。**零新增目录零新增写路径**。
9. **C49 MCP 扩展（T09）**：`todo-extract.ts` 迁 `src/shared/`（零行为变更重构，D5）+ `list_todos` 只读工具（shared 纯函数消费）+ `rename_tag` 写入工具（TagGovernanceService 复用，ToolContext 扩展装配）。**MCP 独立进程零新增 Electron IPC 频道**。
10. **C43 重命名引用同步（T10）**：`shared/wiki-refs.ts` 扫描/改写纯函数（C40 同族纪律：串行 + mtime 乐观锁 + issues 简体中文不中断 + 零快照噪音口径辨析）+ core `RenameRefsService` + `note:rewriteRefs` 频道 + MarkdownEditor doSave 标题变更检测 + `RenameConfirmDialog` 确认框（三按钮 + 重名警示 + 任务锁 + 结果面板）。**本批唯一批量写库特性**（OQ1 已批准），施工置末。

架构模式总结：渲染层三层不变；主进程延续薄桥 + core 服务惯例；**数据写路径一律经 NoteService 既有公共方法，零新写路径**（本批 C43 批量改写与 C44 追加均复用 update/create，C45 复用 create）；新模态/浮层一律入 Esc 固定层序（本批插入四层，终态见 §8/D6；其中确认框模态入 overlayOpen 名单 16→17，三个非模态浮层沿 inNoteFind 先例不入）；浮层组件禁止自建 window Esc 监听（批次 1 约定延续）。

**模块关系图**（本批新增/触碰模块与既有体系的关系；`«新»` 为本批新增，`«迁»` 为本批迁移）：

```mermaid
flowchart LR
    subgraph renderer["渲染层"]
        subgraph libs["lib 纯函数模块（node 可单测）"]
            HP["«新» hit-preview.ts"]
            QC["«新» quick-capture.ts"]
            WL["wiki-links.ts（改：未解析标记+scheme）"]
            LI["locate-intent.ts（改：targetHitIndex 可选）"]
            TE2["«迁» todo-extract.ts → shared/"]
            ST["shortcut-table.ts（改：四层序+mod+j）"]
            CMD["commands.ts（改：+4 动作）"]
        end
        subgraph comps["components"]
            IL["ItemList.tsx（改：密度/待办分组/命中按钮）"]
            VE["ViewerEditor.tsx（改：未解析拦截/操作行/定位滚动）"]
            ME["MarkdownEditor.tsx（改：doSave 标题检测）"]
            SB["Sidebar.tsx（改：色点+色板）"]
            SBR["SearchBar.tsx（改：最近搜索下拉）"]
            SDG["SettingsDialog.tsx（改：密度行）"]
            TCP["«新» TagColorPicker.tsx"]
            QCO["«新» QuickCaptureOverlay.tsx"]
            HPP["«新» HitPreviewPanel.tsx"]
            RCD["«新» RenameConfirmDialog.tsx"]
        end
        STORE["store.ts（改：10 组增量字段与动作）"]
        APP["App.tsx（改：overlayOpen+2 浮层挂载）"]
        KB["api/kb.ts（改：+5 方法包装）"]
    end
    subgraph main["主进程"]
        IPC["ipc-handlers.ts（改：5 频道+装配 renameRefs）"]
        PRE["preload/index.ts（改：+5 白名单）"]
        CFG["config-store.ts（改：density 字段）"]
    end
    subgraph core["core（纯 Node）"]
        PS["prefs-service.ts（改：v2 迁移+tagColors/queries）"]
        RRS["«新» RenameRefsService"]
        TGS["TagGovernanceService（零改动，C49 复用）"]
        NS["NoteService（零改动，既有 create/update/read）"]
        HIST["HistoryService（零改动，快照口径天然达成）"]
    end
    subgraph shared["shared（跨进程零依赖纯函数）"]
        WR["«新» wiki-refs.ts"]
        QH["«新» query-history.ts"]
        TE["«迁» todo-extract.ts"]
        CONS["constants.ts（改：PREFS_VERSION=2+两常量）"]
        TYPES["types.ts（改：PrefsData/ListConfig/RenameRefsResult）"]
    end
    subgraph mcp["MCP 独立进程（零 Electron 依赖）"]
        SRV["server.ts（改：ToolContext+tagGovernance）"]
        TR["tools-read.ts（改：list_todos）"]
        TW["tools-write.ts（改：rename_tag）"]
        BIN["bin.ts（改：装配 TagGovernanceService）"]
    end
    HP --> HPP
    QC --> QCO
    WL --> VE
    LI --> VE
    TE --> IL
    TE --> SB
    TE --> TR
    ST --> APP
    CMD --> STORE
    IL --> STORE
    VE --> STORE
    ME --> STORE
    SB --> TCP
    SBR --> STORE
    SDG --> STORE
    QCO --> STORE
    HPP --> STORE
    RCD --> STORE
    STORE --> KB
    KB --> PRE
    PRE --> IPC
    IPC --> PS
    IPC --> RRS
    IPC --> NS
    RRS --> WR
    RRS --> NS
    NS --> HIST
    PS --> QH
    PS --> CONS
    SRV --> TR
    SRV --> TW
    BIN --> SRV
    BIN --> TGS
    TW --> TGS
    TR --> TE
```

#### 1.3 关键设计问题定夺（D1–D6）

**D1 C43 批量改写的引用扫描口径与编排链定夺**（详见 §1.13）：

- **扫描与改写纯函数落位 = `src/shared/wiki-refs.ts`（跨层同源，登记偏差）**：PRD 字面「引用提取 = 纯函数（`src/renderer/lib/`）」；本设计落 `shared/`——判定理由：改写纯函数为 core `RenameRefsService` 消费（core 不得反向 import renderer 为硬约定），扫描与改写若分落两层则围栏/行内代码/匹配口径存在两份实现（口径漂移风险）；shared/ 为「零依赖纯函数两端同源」落点（C49 todo-extract 迁移同方向 + `shared/template-name.ts`/`video-note.ts` 纯助手先例）。扫描口径与 C01 解析口径逐字对齐：`[[标题]]` 精确匹配（内文本 trim、大小写敏感——Map 语义同款）+ `[[旧标题|别名]]` 前缀匹配（首 `|` 前段 trim 后全等）；代码围栏排除（FENCE_RE 状态机，headings/todo-extract/wiki-links 逐模块自带同口径副本先例）；行内代码跨度排除（maskInlineCode 口径镜像 wiki-links.ts L91-131）；`![[` 嵌入块排除（前一字符 `!` 判定同款）。**注意 wiki-links.ts 提取侧别名不提取（L171）——C43 不能复用 `extractBodyLinks` 产出，须自带含别名的 wiki 正则**（`WIKI_LINK_RE` 内文本含 `|` 时拆分判定）。
- **自引用口径**：扫描集 = 全量活跃笔记（含被改名笔记自身——自身 body 内 `[[旧标题]]` 同为合法引用，改写同批执行）；确认框计数 n = 扫描集大小（「另有 {n} 篇笔记引用了 [[旧标题]]。」文案定稿逐字）；自引用在场时「另有」计数含本篇——边缘场景（笔记自链旧标题）文案微瑕，定稿优先，登记 UNCLEAR-1。
- **编排链 = 标题先存 / 引用后改（OQ1 批准主案）**：① 检测点 = MarkdownEditor `doSave` 委托 `commitDraft` **之前**——`title.trim()` 与 `editorBaseline.title.trim()`（挂载快照，D3/批次 1 口径）不等即触发检测；相等（含纯空白差异）→ 现状 commitDraft 直通零回归。② 检测 = 渲染层内存扫描 `scanWikiTitleRefs(store.notes, oldTitle)`（零 IPC，C01 全量扫描先例）→ 空集 → 现状 commitDraft 直通**零弹窗零回归**；非空 → 打开确认框（不保存、留编辑态）。③ 「同步更新引用」→ `commitDraft(editorDraft)` 先存标题（失败 → 中止、不触碰任何引用笔记、错误已落状态栏）→ `renameRefsRunning` 任务锁 → `kb.rewriteRefs({ ids, oldTitle, newTitle })` 单次 IPC → 终态结果面板（「引用更新完成：成功 {n} 篇 · 失败 {m} 篇」+ 失败逐条，C40 结果面板先例）→ `refreshNotes`。④ 「仅改标题」→ 现状 commitDraft（纯标题保存——history-service 去重规则②「纯元数据变更（body 未变）跳过」天然零快照噪音，L231-232 实证）。⑤ 「取消」/ Esc → 关框留编辑态零写入。
- **core 服务定夺 = 新 `RenameRefsService` + `note:rewriteRefs` 频道（非渲染层循环）**：理由①「编排单测」验收口径（T10）须 fixtures tmpdir 可测——store 编排含 kb.* 调用 node 不可测，core 服务 + createTestEnv 装配是 C40 `tag-governance-service.test.ts` 已验证路径；② 单次 IPC = 单锁面（busy 单任务锁，占用中 ValidationError 中文）；③ PRD 明示「C40 runSerial 纪律同款」。服务内私有串行循环（不复用 BulkService.runSerial——批次 4 D1/批次 1 D4 同款定夺）：逐篇 `readWithMtime` 取 fresh 态 → `rewriteWikiTitleRefs(fresh.body, old, new)`（replaced === 0 → 计 skip 不计 fail——并发已改）→ `notes.update(id, { ...fresh, body: rewritten }, mtimeMs)`（**meta 传 fresh.meta 原样 = 标题已由步骤①落盘，本次只改 body**）→ 单条异常（ConflictError/NotFoundError）计 fail + issues 简体中文不中断。
- **快照口径辨析（与 C40 相反方向，如实登记）**：C40 纯标签变更 body 不变 → 去重规则②天然零快照；**C43 引用改写 body 有变 → 自动快照合法触发**（去重规则②不命中——PRD P0「引用改写 body 有变 → 自动快照合法触发，每篇被改笔记可经历史面板还原」——history-service 既有语义零改动达成）；「仅改标题」路径 body 未变 → 天然零快照（既有语义）。零新增快照语义、零快照参数变更。
- **重名警示**：newTitle（trim）命中其他笔记标题（排除自身）→ 确认框追加警示行「库中已存在同名笔记，更新后相关链接将无法自动解析。」（C01 歧义不建链口径如实披露；渲染层内存判定零 IPC）；不阻断执行（用户自决）。
- **P1 裁量**：确认框引用笔记清单（refIds → store.notes 映射标题，可滚动 max-height）**做**（成本低、与 refIds 同源）；大 N 进度（n/N）与取消**顺延**（C40 UNCLEAR-7 同款：单人工具规模秒级）。
- **思源零破坏**：title/body 均在 noteFingerprint 内 → 受影响笔记下次同步按「本地改动」重推（既有语义）；零新增属性；`siyuan-sync.json` 结构不变；置顶/最近（prefs）零触碰。

**D2 C45 未解析链接渲染契约升级与点击创建编排定夺**（详见 §1.9）：

- **渲染方案定夺 = 合成标记链接 + `a` 组件拦截分支，否 DOM 后处理**：`transformWikiLinks` 现行对「未解析（titleToId 无且非 ambiguous）且无别名」的 `[[标题]]` 保留字面（L313 `continue`）——本批升级为输出 `[标题](kbunresolved://<encodeURIComponent(标题)>)` 合成链接；ViewerEditor `a` 组件既有 kbnote:// 拦截分支（L504-511）同构新增 kbunresolved:// 分支：解码标题（失败降级字面文本）→ 渲染未解析 span（`.wiki-link-unresolved`：token 化弱化色 `--wiki-unresolved` + 虚线下划线族 + cursor pointer + P1 title 悬停提示「创建笔记「{标题}」」）→ onClick → store `createNoteFromUnresolved(title)`。**否决 DOM 后处理**：C37 高亮重放机制服务查询词命中，与「按标题解析态渲染」语义不同构，且未解析判定依赖引用图（渲染前内存可得）——预处理层输出标记链接是 C01 既有模式的自然延伸，零新渲染机制。
- **排除口径零改动**：别名 `[[x|y]]` 保留字面（不可点击——PRD P2 别名点击创建范围外）；`![[` 保留字面；代码围栏内保留字面；**重名歧义标题保留字面不可点击**（宁缺勿错口径延续——点击创建仅对「库内完全无此标题」生效）；可解析链接渲染零回归（kbnote:// 分支零触碰）。「保留字面」契约升级为「保留字面 + 未解析样式」为 **PRD 明示的有意视觉增量**——`wiki-links.test.ts` 既有「未解析保留字面」断言按新契约受控更新（本批三处既有断言受控例外之一，登记 §1.16/IS_PASS）。
- **未解析判定纯函数口径**：标题 trim 后不在 `titleToId` 唯一表且不在 `ambiguousTitles`（复用 computeLinkGraph 产出——transformLine 内既有判定结构，增量分支）；六态（不存在/唯一/重名/别名/围栏/`![[`）单测经 `transformWikiLinks` 输出断言钉死（wiki-links.test.ts 增量）。
- **点击创建编排（store 动作，openDailyNote 同构）**：即时复检（库可能已变）——`store.notes.find(n => n.meta.title.trim() === 标题.trim())`（大小写敏感 trim 精确——与 C43 重名判定、C41 pickDailyNote 同口径族，标题唯一性口径三特性衔接一致）→ 命中（含渲染后新建的同名、歧义多篇）→ 不创建，状态栏「同名笔记已存在」（竞态降级分支）；未命中 → `kb.createNote`（title = 该标题、type = note、body = 空——C41 克制先例）→ `refreshNotes` → `selectNote`（守卫拦截 → 让位确认框，openDailyNote 同款边界）→ `editing: true` 进编辑态 → 状态栏「已创建笔记」。零新增 IPC（note:create 复用）；目标笔记自身 `.md` 零触碰（新建的是另一文件）。
- **交互范围**：仅阅读态（编辑态 textarea 无富文本语义零改动——editing 分支不渲染 article 天然达成）；思源：新笔记无同步记录 → 按「新增」推送（C10/C41 先例）。

**D3 C46 prefs v2 迁移红线设计定夺**（详见 §1.7）：

- **迁移路径 = 读取即迁移 + 立即回写（v1 文件原地升级为 v2，不留备份副本）**：`PrefsService.load()` 判定链重排——JSON 解析失败 / 顶层非对象 → quarantine + 空态（**不变**）；`version === 1` → **迁移分支**：pins/recent 经既有 `toStringArray` 原样读入、`tagColors` 回落 `{}`（T05 后 queries 回落 `[]`）、内存置 v2 → **立即 `save()` 回写 v2**（best-effort：回写失败不阻断——内存已 v2，下次写操作自然落盘；迁移单测钉死回写成功路径）；`version === 2` → 正常读路径 + 字段级 normalize；**其余版本（0/3/99/缺失）→ quarantine + 空态（不变）**。
- **quarantine 边界收窄红线**：现行 `parsed['version'] !== PREFS_VERSION → quarantine`（L86）在 PREFS_VERSION=2 下会把 v1 文件误隔离 = 用户置顶/最近丢失（事故级）——迁移分支必须先于版本等值判定；quarantine 仅对**真损坏（解析失败/非对象）与真未知版本**生效。既有测试「版本不符 → 隔离」用例采用 `PREFS_VERSION + 999`（=1001，核实 L101）——迁移后仍走 quarantine，**行为断言零改动**；`getData()` 形状断言（toEqual {version, pins, recent}）随 v2 演进受控联动（+tagColors，T05 后 +queries）——**零修改红线的受控例外**（PrefsData 形状演进的必然结果，D3/§1.16 登记；行为类断言——隔离触发条件/剪枝/串行化/零侵入——一律不改）。
- **隔离 rig 走查**：以真实 v1 样本文件（version:1 + pins/recent 实值）经 `kb-verify-i50b2` 升级路径手工走查（PRD §7.4）：升级后置顶/最近完好 + 文件变 v2 + 无 *.corrupt-* 残留。
- **字段级 normalize 惯例**（config normalizeConfig 同款）：tagColors 逐键校验——键为非空字符串原样保留（陈旧标签的颜色项不剪枝——标签回归即恢复颜色，克制）；值 ∉ TAG_COLOR_KEYS → 剔除该键（回落无色）；queries 经 toStringArray + `pushQuery` 同口径截断。
- **色板 token 化**：八色键常量 `TAG_COLOR_KEYS`（shared/constants.ts）= `['red','orange','amber','green','sky','indigo','violet','pink']`（八色相环克制取八，避开主色青绿 --accent #0d9488 近邻——green 取草绿向、sky 取湖蓝向与 accent 拉开）；色值进 token 分区 `--tag-color-{key}` 八枚 + `[data-theme="dark"]` 覆盖分区八枚对应调校（暗色提亮保对比度）+ `tokens.test.ts` COLOR_TOKENS 名单八键更新（防漏调校名单钉死惯例）；无自由取色（克制）。具体色值为设计建议值，S4 明暗双底对比度走查（≥3:1）微调（UNCLEAR-11）。
- **写入通道**：`prefs:setTagColor` 频道（{ tag, colorKey }，colorKey 空 = 清除）→ PrefsService `setTagColor` 方法（tag trim 非空校验 ValidationError 中文；色键 ∉ TAG_COLOR_KEYS → ValidationError；enqueue 串行化 + 原子写既有纪律）→ 返回 PrefsData 全量（togglePin/recordRecent 同构）。store `tagColors` 切片经 refreshNotes 既有 prefsGet 联动搭车（L385-387 实读——零新增拉取路径）。
- **思源零破坏**：颜色仅存本地 prefs，不进笔记 front-matter、不进 noteFingerprint、不进同步记录；零新增 `custom-kb-*`；笔记 `.md` 字节零触碰。

**D4 C44 快速收集追加写链路定夺**（详见 §1.11）：

- **定位幂等 = `pickDailyNote(notes, '收件箱')` 复用**：精确标题匹配（trim、大小写敏感）、多篇兜底取 updatedAt 最新——C41 口径同款（PRD 明示）；用户既有同名笔记天然兼容直接追加。命中 → `kb.readNote` 取最新 body + mtime → `appendCaptureLine(body, line)` 拼接 → `kb.updateNote(id, { ...fresh, body }, mtimeMs)` 写回（mtime 乐观锁）。
- **首次创建 = 直接携带首行内容（单写，登记偏差）**：PRD 字面「note:create 新建（body = 空）再追加」两步；本设计 create 时 body 即 `line`——理由：① 结果字节等价（同一文件同一内容）；② 避免「空 body 快照噪音」——若先建空再 update 追加，update 触发 historyHook 且 body 有变 → 自动快照落一条**空态版本**（去重规则②不命中）；直接携带则首次捕获零快照。语义等价性登记 UNCLEAR-4。
- **追加行纯函数（`src/renderer/lib/quick-capture.ts`）**：`captureLine(now, text)`——text trim 空 → null（空内容 Enter no-op 不落错误）；否则 `- {HH:mm} {text}`，HH:mm = `localTimeLabel(now)` **既有单一来源直接复用**（templates.ts L123-126：本地时区 24 小时制零填充，核实无误），固定时钟注入单测；**普通 `- ` 列表行口径钉死**（非 `- [ ]`——不污染待办视图，collectTodos 正则不命中普通列表行）。`appendCaptureLine(body, line)`——body 空（或纯空白行尾归一后为空）→ line；否则 body 去尾部空行 + `\n` + line（连续捕获行距稳定口径，单测钉死）。
- **并发口径**：readNote → updateNote 窗口被外部（MCP/watcher 并发写）改动 → ConflictError → 状态栏简体中文错误且**输入内容保留在浮层**（失败不丢输入红线——捕获动作返回 false，浮层不清空输入框）；成功 → 状态栏「已收集」+ 输入清空（连续捕获心智——成功分支清空为设计定夺，登记 UNCLEAR-5）+ **浮层保持打开**（Enter 连续捕获不关）。mtime 乐观锁 = 冲突检测唯一机制（不重试不静默覆盖——与编辑器保存通道同纪律）。
- **watcher 衔接**：追加/新建写 `notes/` → 既有 watcher（300ms 防抖）→ refreshNotes → 列表/搜索/索引实时一致；收件箱笔记若正被选中阅读，refreshNotes 选中态同步刷新（L370-380 既有逻辑）天然覆盖。新建收件箱无同步记录 → 下次推送按「新增」；追加 → 按「本地改动」重推（均既有语义，C10/C41 先例）。
- **浮层形态与层序**：非模态输入浮层 `QuickCaptureOverlay`（App.tsx 挂载；fixed 定位居中偏上、z-index 45 族、单行输入 autofocus、占位「想到什么，随手记下…」）；**入 closeTopLayer 层序（captureOverlay 层，inNoteFind 之后族段）不入 overlayOpen**（inNoteFind 非模态先例——不阻断全局快捷键；输入框聚焦态 Esc 经注册表放行命中层序，shortcuts.test「输入态 Esc 放行」既有断言天然覆盖）；禁止自建 window Esc 监听约定延续。mod+j 注册 `capture.open`（注册表 8→9 命令，冲突检测单测钉死——核实 mod+j 未占用）。
- **失败编排边界**：捕获动作不触 selectNote/编辑态（后台追加，不打断当前阅读/编辑——浮层与主界面并存）；无脏草稿守卫交互（不切换笔记）。

**D5 C49 todo-extract 迁 shared/ 与 MCP 双工具装配定夺**（详见 §1.12）：

- **迁移面 = 零行为变更重构**：`git mv src/renderer/lib/todo-extract.ts → src/shared/todo-extract.ts`（T02 已增 `groupTodosByCompletion` 分组纯函数——迁移连带，迭代顺序保证）；模块内部 import `'../../shared/types'` → `'../types'`（路径改址）；消费方 import 改址两处（实读核实）：`ItemList.tsx` L41 与 `Sidebar.tsx` L10 → `'../../shared/todo-extract'`；测试文件同迁 `src/renderer/lib/__tests__/todo-extract.test.ts → src/shared/__tests__/todo-extract.test.ts`（含 T02 分组用例）。**口径零改动**：提取正则/围栏状态机/缩进折算/单条目缓存原样；迁移后既有 todo 测试全绿 = 同源断言。
- **迁移动机核实**：`src/mcp/` 经 `../core/*`/`../shared/*` 相对路径构建（bin.ts 实读），renderer/lib 对 MCP 进程不可达（tsconfig 构建面分离）——shared/ 为唯一可达落点；shared/ 现势纯助手模块（template-name.ts/video-note.ts）与零依赖文化吻合。
- **ToolContext 扩展**：`server.ts` ToolContext += `tagGovernance: TagGovernanceService`（**必选装配**——bin.ts 与 mcp 测试夹具同供）；bin.ts main() 增 `new TagGovernanceService(notes, new FrontmatterCodec())`（notes 先建后注入惯例；FrontmatterCodec 纯 Node 可达）。
- **list_todos（只读，tools-read.ts）**：`ctx.notes.listAll()`（含完整 body——toNote 实读核实）→ type/tag 过滤（list_notes 先例 zod 口径）→ 逐篇 `extractTodos(note.meta.id, note.body)`（shared 纯函数——迁移后可达性成立）→ **P0 仅未完成项**（`!checked` 过滤；includeCompleted 参数列 P1 顺延）→ 返回 `{ total, todos: [{ noteId, noteTitle, text, checked, indentLevel, orderIndex }][] }`（noteTitle 经 note 映射补全——TodoItem 契约零改动）；回收站天然不含（listAll 活跃区）；零写入。
- **rename_tag（写入，tools-write.ts）**：参数 `{ from, to }`（z.string().min(1)）→ `ctx.tagGovernance.rename({ source: from, target: to })`——**to 为既有标签自动转合并语义**（C40 rename 内部既有行为，零改动复用）；返回 TagGovernResult（successCount/failCount/issues 简体中文）经 textResult；guard() 包裹 → ValidationError/ConflictError → isError 结果（既有信封）。
- **跨进程锁边界（如实登记）**：MCP 进程 TagGovernanceService 实例 busy 锁与桌面主进程实例**各自独立**（两进程内存不共享）——跨进程并发治理靠 mtime 乐观锁保数据一致（ConflictError → issues 简体中文不中断）；不引入文件锁/跨进程协调（单人工具规模 + 零依赖克制，UNCLEAR-12）。
- **P1 容量评估结论（get_backlinks，本批不做）**：`wiki-links.ts` 依赖 `preview-text.ts`（extractPreviewText，零依赖纯函数——import 实读核实）+ `shared/constants` UUID_PATTERN（已在 shared）——迁移**可行**，容量 = 2 模块 + 2 测试文件 + 多消费方 import 改址（ViewerEditor/LinkPanel/ItemList/HoverPreviewCard 等）≈ M 级；P1 非承诺，评估结论留档批次 3+。
- **工具总数 9 → 11**：mcp-tools.test.ts「注册全部 9 个工具」断言受控更新为 11（既有断言修改例外登记——特性本体）；Token 保密扫描用例遍历全工具自动覆盖新工具（返回值无 Token——契约天然满足）。

**D6 Esc 层序与本批浮层登记终态定夺**（详见 §8 序表）：

- **本批插入四层（四任务四增量，三处同步纪律照批次 4/批次 1 D1）**：T04 tagColorPicker（advancedFilter 之后——侧栏/面板族非模态浮卡）→ T07 hitsPreview（inNoteFind 之后——阅读区会话浮层族）→ T08 captureOverlay（hitsPreview 之后——输入型会话浮层族段末）→ T10 renameConfirm（tagsManage 之后、焦点模式之前——**PRD 明示插入位**，模态）。全部位于浮层段，相对序：非模态浮层聚族（tagColorPicker 随 advancedFilter、hitsPreview/captureOverlay 随 inNoteFind）、模态确认框殿后（unsavedChanges → tagsManage → renameConfirm）。
- **本批插入后完整终态序表**（shortcut-table 头注序表 + closeTopLayer + App.tsx overlayOpen 名单 + shortcuts.test 清单**四处同步**）：

  > 浮层（commandPalette → quickSwitcher → shortcutHelp → settings → syncPanel → linkCollector → videoSaver → exportDialog（锁定）→ tagDialog（锁定）→ templateDialog → advancedFilter → **tagColorPicker（非模态，C46）** → backupDialog（锁定）→ importDialog（锁定）→ lightbox → inNoteFind（非模态）→ **hitsPreview（非模态，C48）** → **captureOverlay（非模态，C44）** → unsavedChanges → tagsManage（锁定：执行中不关）→ **renameConfirm（C43，锁定：执行中不关）**）→ 焦点模式 → 编辑态 → 搜索态

- **overlayOpen 布尔名单**：App.tsx 既有 16 项 + renameConfirmOpen = **17 项**；tagColorPicker/hitsPreview/captureOverlay 三非模态浮层**不入名单**（inNoteFind 先例——不阻断全局快捷键；输入态/浮层态 Esc 经注册表放行命中层序）。renameConfirm 入名单语义：确认框打开期间注册表仅放行 Esc（mod+j 等被抑制——模态正当语义）；二次 Esc 关框后落编辑态分支（脏检查 → unsavedChanges 确认框——「取消重命名但草稿仍脏」场景链路自然正确）。
- **任务锁语义**：renameConfirm 执行期（renameRefsRunning）与 tagsManage 同款——closeTopLayer 层经动作关闭保留锁定（执行中 Esc/遮罩点击不关，取消只能经对话框按钮终态后）；tagColorPicker/hitsPreview/captureOverlay 无执行态、Esc 即关。
- **C48 浮层形态定夺**：`HitPreviewPanel` 入 **setViewerPanel 互斥组第四成员**（ViewerPanel 类型 += 'hits'；store hitsOpen 布尔；「◎ 命中」按钮仅当前笔记有正文命中时渲染于 viewer-actions）——理由：与大纲/链接/历史同族悬浮形态（PRD OQ5「与大纲面板同族悬浮形态」采纳）、互斥杜绝与大纲面板屏幕重叠；**例外口径如实登记**：既有三面板「selectNote 不重置面板开关」（批次 1 约定），hitsOpen 因 PRD 明示「切换笔记收起」+「watcher 命中消失收起」为**搜索会话驱动**——selectNote/clearSelection 增 hitsOpen: false 重置（与 inNoteFind 三项重置同款补丁位）。Esc 层登记（hitsPreview 层）与按钮再点双入口。
- **新增快捷键仅 mod+j 一条**（capture.open；注册表冲突检测单测钉死）；overlay.close label 增补四层层文案（批次 1 惯例）。

#### 1.4 C50 列表密度切换（T01）

##### 1.4.1 配置字段与契约（只增不改，C33 list 段第二字段模式）

```ts
// src/shared/types.ts（ListConfig 扩展）
/** 列表密度档位（0.13.0 批次 5-2 C50 新增；normalizeConfig 保证补默认，必选） */
export type ListDensityMode = 'compact' | 'standard' | 'loose';
export interface ListConfig { sort: ListSortMode; density: ListDensityMode }
```

- `normalizeConfig`（config-store.ts L151-158 list 段增量）：`density ∈ {'compact','standard','loose'}` 原样采纳、缺失/非法回落 `defaults.list.density`（sort 同款三值枚举写法）。
- `mergeConfigPatch`（L186）**零改动**——既有 `list: { ...current.list, ...(patch.list ?? {}) }` 按字段合并天然覆盖 density；`ConfigPatch.list?: Partial<ListConfig>`（ipc.ts L279）**零改动**——Partial 自动含 density；`config:set` 既有频道零改动。
- `defaultConfig()`（main/index.ts L91 list 行）：`list: { sort: 'updated', density: 'standard' }`——**默认档 = 现状零回归**。
- config-store 单测增量：旧配置无 density 补默认 'standard'、非法值回落、patch 合并不丢 list.sort（C33 同款扩展）。

##### 1.4.2 设置控件与效果实现

- store 动作 `setListDensity(mode)`：`kb.setConfig({ list: { density: mode } })` → `store.set({ config: next })`（setListSort L356-359 同构；调用方 run 包裹失败落状态栏）。
- SettingsDialog「外观」分区（主题行之后）新增 form-row：form-label「列表密度」+ radio-group 三档（文案定稿「紧凑」「标准」「宽松」——0.9.0 阅读字号三档同族形态，OQ7 采纳设置分区裁定）+ form-hint「切换立即生效，重启后仍然有效。」（字号行同款文案惯例）；变更即存即效免重启。P1 列表头部快捷切换入口不做（头部拥挤——搜索/批量/排序三控件在场，PRD 同判断）。
- 效果实现 = **列表容器 `data-density` 属性驱动 CSS**：ItemList 四形态分支（回收站/待办/搜索/普通）与加载态的 `<section className={sectionClass}>` 统一增 `data-density={density}`（`useApp(s => s.config?.list?.density ?? 'standard')` 防御式缺省与默认档一致）；global.css 组件区增量块（分区外零字面量——全 var() 引用）：
  - `compact`：`.list-item` 行距收紧 `padding: var(--space-sm) var(--space-xl)`（6/12，现行 10/12）+ **摘要行隐藏** `.list-item-snippet { display: none; }`（口径定夺：摘要行 = list-item-snippet——普通/搜索行实读在位，待办/回收站行无摘要行天然不受影响；S4 像素走查钉死）；
  - `loose`：行距放宽 `.list-item { padding: var(--space-2xl) var(--space-xl); }`（14/12）；
  - `standard`：零规则零回归（默认档与 v0.12.0 像素级一致——隔离手工截图对照）。
  - **字号不变**（密度 ≠ 字号，克制——阅读字号仅阅读区 0.9.0 边界延续）；margin-bottom 维持 --space-3xs 不动。
- 四形态列表（普通/置顶组/搜索/回收站）与待办视图同受控（口径统一——data-density 挂 section 级，CSS 选择器 `.item-list[data-density=...]` 覆盖全部行形态）；watcher 刷新后密度保持（类驱动天然满足）；深色模式走查（间距结构 token 无颜色增量，暗色覆盖分区零改动）。零写文件零新增 IPC。

#### 1.5 C51 待办显示已完成（T02）

- **分组纯函数（`src/renderer/lib/todo-extract.ts` 增补——同域扩展，T09 迁移连带）**：

```ts
/** 按完成态稳定分组：未完成组在前、已完成组在后（OQ8 采纳）；组内保持输入序（collectTodos 输出序——笔记序 + orderIndex，零新排序语义）；永不做原地修改 */
export function groupTodosByCompletion(todos: TodoItem[]): { pending: TodoItem[]; done: TodoItem[] }
```

- **store**：`showCompletedTodos: boolean`（初值 false，会话态不落盘——viewTrash/viewTodos 同款）+ 动作 `toggleShowCompletedTodos()`；**退出重置机械扩展（viewTodos:false 退出点逐点列明，实读 8 处）**：toggleTodoView（取反退出时同置 false）+ Sidebar 类型项/标签项/回收站按钮三处 + commands.ts view.all/view.trash/filter.type.*/filter.tag.* 四处 + SearchBar doSearch 一处——各 set 补丁增 `showCompletedTodos: false`（视图退出即重置，「重启/切换视图重置」口径达成）；**store 层动作可在 node 单测直测**（shortcuts.test 传递 import store 先例——重置状态机可测面成立）。
- **ItemList 待办分支扩展**：头部「待办 · {n} 项」行（n = 未完成计数**不变**——现状零回归）行尾增轻量 checkbox 开关（label 文案定稿「显示已完成」，checked = showCompletedTodos）；开启后列表 = `groupTodosByCompletion(collectTodos(notes))` 两组依序渲染（未完成组前 + 已完成组后）；已完成行 = 「☑」图标（现状未完成「☐」零改动）+ 删除线 + 弱化色（新 token `--todo-done`，见 §1.7 色板节）+ 点击同走 `openNoteAndLocate(todo.noteId, todo.text)`（同口径）；**空态口径**：未完成 = 0 且开启显示已完成且有完成项 → 展示完成项列表（不展示空态）；两者皆空 → 现状空态（文案定稿不变「暂无待办」/「笔记中未完成的清单事项会汇总在这里」）。
- 零写文件零新增 IPC（todo-extract 已输出 checked——纯消费零提取改动）；笔记 `.md` 字节 hash 不变；勾选回写源笔记红线维持（范围外）；与 C49 口径差异说明：MCP list_todos P0 仅未完成、includeCompleted 列 P1。P1 折叠记忆/按来源分组不做（顺延登记）。

#### 1.6 C52 在文件夹中显示与复制路径（T03）

- **IPC 双频道定夺（OQ9 裁量）**：`note:reveal` 与 `note:copyPath`（载荷 = id 字符串直传——note:delete 同构；`<域>:<动作>` 一动作一频道惯例——tag:rename/merge、prefs:togglePin/recordRecent 同款；否单一 note:fileAction 带 action 参数——动作语义分频道更贴既有命名族，UNCLEAR-13）。主进程实现（ipc-handlers.ts，BulkReveal L567-598 同族纪律「Electron 能力留在主进程」）：

```ts
// note:reveal —— shell.showItemInFolder（BulkReveal shell.openPath 同族）
const note = await ctx.services.notes.read(id);          // UUID 校验 + 存在性（NotFoundError 中文信封）
const err = await shell.showItemInFolder(note.absolutePath); // toNote 恒填充 absolutePath（核实 L299）
if (err.length > 0) throw new CoreError(`在文件夹中显示失败：${err}`, 'INTERNAL');  // BulkReveal 错误口径先例
// note:copyPath —— clipboard.writeText（electron clipboard 新增 import；主进程剪贴板较渲染层 navigator.clipboard 更稳——窗口失焦场景）
clipboard.writeText(note.absolutePath);
```

- 路径口径 = 笔记绝对路径（`notes/<uuid>.md`；OQ9 采纳绝对路径——外部工具协同心智；相对路径变体列 P1 不做）。
- **入口双落位（OQ9 采纳）**：① 阅读区操作行两按钮（ViewerEditor viewer-actions「复制正文」之后同族增「在文件夹中显示」「复制路径」——.btn 家族零新样式）；② 命令面板两动作 `note.reveal` / `note.copyPath`（label 同文案定稿；when = selected !== null——无选中置灰口径沿面板既有守卫机制）。回收站视图行不提供入口（克制范围外——回收站笔记不可 selectNote（readNote 走 notes/ 目录 NotFound）天然不可达，零特判）。
- store 动作 `revealNoteFile()` / `copyNotePath()`：selected 守卫 → kb 包装调用 → 失败经 run 落状态栏（简体中文前缀 + Electron 返回信息）；copyPath 成功 → 状态栏轻提示「已复制文件路径」（文案定稿）。
- 契约链：shared/ipc.ts 频道常量 2 枚 + KbApi 方法 `noteReveal/noteCopyPath` → preload 白名单 2 方法（纯 invoke 转发）→ ipc-handlers 2 handle（信封既有）→ kb.ts 2 包装 → `ipc-contract.test.ts` 显式断言 describe 增量（线名钉死 + 委托核对，bulk/prefs 先例同款）。零笔记写入零内容触碰。

#### 1.7 C46 标签颜色（T04 · prefs v2 迁移地基）

##### 1.7.1 prefs v2 结构与迁移（D3 定夺落地）

```ts
// src/shared/constants.ts
export const PREFS_VERSION = 2;                          // 1→2（本批唯一 bump；T05 queries 同版本追加不再 bump）
/** 标签色板八键（0.13.0 批次 5-2 C46 新增；prefs tagColors 值域单一来源） */
export const TAG_COLOR_KEYS = ['red', 'orange', 'amber', 'green', 'sky', 'indigo', 'violet', 'pink'] as const;
// src/shared/types.ts（PrefsData 扩展——跨进程契约）
export interface PrefsData {
  version: number;
  pins: string[];
  recent: string[];
  /** 标签名 → 色键（TAG_COLOR_KEYS 值域；0.13.0 C46 新增；v1 文件迁移回落 {}；非法色键读取时剔除） */
  tagColors: Record<string, string>;
}
```

- `PrefsService.load()` 判定链（D3）：解析失败/非对象 → quarantine + 空态（不变）→ `version === 1` → 迁移分支（pins/recent 原样读入、tagColors = {}、内存置 v2、**立即 save() 回写**——best-effort 失败不阻断）→ `version === 2` → 字段级 normalize（toStringArray pins/recent 既有 + normalizeTagColors 新私有助手：键非空字符串保留、值 ∉ TAG_COLOR_KEYS 剔除）→ 其余版本 → quarantine + 空态（不变）。`emptyPrefs()`/getData()/save() 形状随 v2 联动；剪枝/串行化/原子写纪律零改动。
- `setTagColor(tag: string, colorKey: string | null)` 方法：tag trim 非空否则 ValidationError 中文「标签不能为空」；colorKey null/空串 → 删除该键（清除无色）；非空且 ∉ TAG_COLOR_KEYS → ValidationError 中文「无效的颜色键」；enqueue 串行 + save 落盘 → 返回 getData()（togglePin 同构）。
- IPC 频道 `prefs:setTagColor`（载荷 PrefsTagColorPayload { tag, colorKey }→ PrefsData）+ preload 白名单 + ipc-handlers handle + kb.ts 包装 + ipc-contract 显式断言增量。**PRD「零新增 IPC（prefs 既有通道）」读作「沿用 prefs 频道族与落盘纪律、字段级动作一动作一频道（togglePin/recordRecent 同构）、零新增域/子系统」——字面零频道不可行（无既有频道可写 tagColors），偏差登记见 §5-UNCLEAR 与汇报**）。
- store：`tagColors: Record<string, string>` 切片 + 动作 `setTagColor(tag, key)`（kb 调用 → store.set 返回切片；失败 run 落状态栏）；refreshNotes prefsGet 联动增 `tagColors: data.tagColors`（L385-387 搭车——watcher 刷新/删除/批量终态全路径覆盖）。
- 测试红线（迁移单测钉死，prefs-service.test.ts 增量）：**v1 文件读齐零丢失**（version:1 + pins/recent 实值 → load → getData 完整 + 文件回写 v2 + tagColors {}）；v2 缺 tagColors 补默认 {}；非法色键剔除回落无色；**quarantine 不误伤 v1**（v1 文件零 *.corrupt-* 产生）；真损坏/未知版本（PREFS_VERSION+999）隔离行为不变；setTagColor 校验与清除；置顶/最近操作前后笔记字节/同步记录不变断言沿用。既有形状断言受控联动（D3 登记例外）。

##### 1.7.2 色板 token 与侧栏交互

- 色值 token：分区内 `--tag-color-red: #cf5b56; --tag-color-orange: #d98a4e; --tag-color-amber: #c2992a; --tag-color-green: #5aa46a; --tag-color-sky: #4e9cc4; --tag-color-indigo: #6b7cc4; --tag-color-violet: #9a6cc9; --tag-color-pink: #cd6f9e;`（**设计建议值**——「清新高级」基调、与主色青绿 #0d9488 拉开色相距离；S4 明暗双底对比度 ≥3:1 走查微调，UNCLEAR-11）+ 暗色覆盖分区八键对应提校（如 --tag-color-red: #e07d78 族）+ `tokens.test.ts` COLOR_TOKENS 名单 += 八键（防漏调校名单钉死惯例）。
- 侧栏交互（Sidebar.tsx + 新组件 `TagColorPicker.tsx`）：标签项（tag-item）悬停显现色点按钮（≤8px 圆点区、title 提示文案定稿「颜色」；已着色者常态显色点、未着色者悬停显按钮）→ 点击开色板浮卡（八色网格 + 「无颜色」项；定位 = 锚点 rect 派生 fixed 坐标——HoverPreviewCard 定位手法同款；选中或 Esc 或点击外部关闭）；点选即生效 → `setTagColor(tag, key)`（「无颜色」= null 清除）；侧栏标签名前色点渲染（≤8px 圆点、`.tag-color-{key}` 类 background: var(--tag-color-{key})——组件区 var 引用零字面量）；实时刷新免重启（store 切片 + prefs 落盘通道既有）；笔记 `.md` 零触碰。
- 浮层登记：store `tagColorPickerTag: string | null`（会话态）+ closeTopLayer tagColorPicker 层（D6 位：advancedFilter 之后）+ **不入 overlayOpen**（非模态浮卡）；禁自建 window Esc 监听约定延续。
- P1 裁量：命令面板标签过滤项色点、TagManageDialog 同色板入口——**本批不做**（发现性增强顺延登记，P0 侧栏闭环 + 迁移红线优先）。思源零破坏：颜色仅存本地 prefs（D3）。

#### 1.8 C47 搜索历史（最近搜索词）（T05）

##### 1.8.1 prefs queries 字段与维护纯函数

```ts
// src/shared/constants.ts
export const QUERY_HISTORY_MAX = 10;   // 最近搜索词上限（PRD 定夺）
// src/shared/types.ts（PrefsData 再扩展——同 v2 不再 bump）
export interface PrefsData { version: number; pins: string[]; recent: string[]; tagColors: Record<string, string>; queries: string[] }
// src/shared/query-history.ts（新——维护纯函数；落位 shared/ 理由见下）
/** 历史维护：trim 空串忽略（返回原数组引用）；去重 = trim 后大小写敏感比对、新入置顶原样保留（口径单测钉死，PRD 倾向项采纳）；
 *  截断上限 QUERY_HISTORY_MAX；返回新数组不可变（永不原地修改） */
export function pushQuery(history: string[], q: string): string[];
```

- **落位定夺**：PRD 字面「`src/renderer/lib/`」；本设计落 `shared/query-history.ts`——判定理由：唯一消费方为 core `PrefsService.recordQuery`（服务端强制口径，recordRecent MRU+截断同款纪律），core 不得反向 import renderer 为硬约定；落 renderer/lib 则 core 侧须复制逻辑（口径两份）或纯函数成死代码。shared/ 纯助手落点先例（template-name.ts/video-note.ts）+ C49 todo-extract 迁移方向一致。偏差登记 UNCLEAR-8。
- PrefsService：`queries` 字段级 normalize（v2 文件缺 queries 补默认 `[]`——toStringArray 同款 + pushQuery 口径截断）；`recordQuery(q: string): Promise<PrefsData>` 方法——trim 空 → 原样返回不落盘（空查询不写入）；否则 `this.data.queries = pushQuery(this.data.queries, q)` → enqueue 串行 + save → getData()。IPC 频道 `prefs:recordQuery`（载荷 { query }→ PrefsData）+ 契约链同 §1.7.1 同款五件（偏差登记同前：PRD「零新增 IPC」读作沿用 prefs 频道族纪律）。
- store：`recentQueries: string[]` 切片 + refreshNotes prefsGet 联动增 `recentQueries: data.queries`（搭车既有拉取）；doSearch 执行时机调 `kb.recordQuery(trimmed)`（fire-and-forget，`.then(data => store.set({ recentQueries: data.queries })).catch(() => undefined)`——recordRecent 静默先例同款，失败不打扰搜索主流程）。
- **写入时机定夺（PRD「SearchBar 防抖提交口径，S2 核对」核对结论）**：= doSearch 防抖执行时机同源（300ms 静默即一次搜索执行即一次记录；空查询提前 return 不写入）。碎片前缀条目（输入停顿 >300ms 的中间态）受上限 10 + 去重 + 「清除记录」三重约束——可接受；若改 Enter 显式提交口径，SearchBar onKeyDown 增一处记录调用即可（UNCLEAR-7）。

##### 1.8.2 SearchBar「最近搜索」下拉

- 交互（SearchBar.tsx 组件局部会话态 `recentOpen: boolean`——**非模态下拉不入 overlayOpen 亦不入 closeTopLayer 层序**，inNoteFind 非模态先例同款 + PRD「SearchBar 局部会话态」明示）：输入框聚焦（onFocus）且查询为空（input 空）且有历史（recentQueries.length > 0）→ 展示下拉卡片（分区标题文案定稿「最近搜索」；列表项 = 搜索词文本；底部「清除记录」项）。点击项 / ↑↓+Enter 选中 = 以该词重搜（`doSearch(词)` 既有路径——含进入搜索模式、viewTrash/viewTodos 退出、locateIntent 清除全语义零改动；重搜同词经 recordQuery 去重置顶天然幂等）。**Esc 关闭下拉** = 输入框组件级 onKeyDown 扩展（现行 Escape 清空逻辑之前：下拉开着 → 先关下拉 consume；否则既有清空行为零回归——「输入框内 Esc 为组件级行为」既有注释口径延续，非 window 监听不违共享约定）。点击外部关闭（失焦 onBlur 延迟关卡片——HoverPreviewCard 计时手法同款，S4 实现细节）。
- 「清除记录」点击 → 直接清空 + 状态栏「已清除搜索记录」（文案定稿；无确认框——克制）+ 下拉消失（recentQueries 空 → 条件渲染天然收起）。**清除通道定夺**：`prefs:recordQuery` 载荷扩展可选字段 `{ query?: string; clear?: boolean }`——clear=true 时 queries 置空落盘（一频道两态；载荷可选字段向后兼容惯例——siyuan Token「省略=保持」同款语义族）；不增独立频道 prefs:clearQueries（频道克制；若主理人倾向独立频道，改动面 = 频道常量 + handle + 契约断言三处，UNCLEAR-14）。
- 无历史 → 不展示下拉；零笔记写入；查询词本地 prefs 无敏感处理需求。P1 单项删除（悬停 ✕——须增删除语义通道，顺延）、快速切换器联动——不做。

#### 1.9 C45 未解析双链点击创建（T06）

（渲染契约与编排定夺见 D2；本节落地细节）

- **wiki-links.ts 增量**：`export const KBUNRESOLVED_SCHEME = 'kbunresolved://';`；`transformLine` 未解析分支（key 非空、非 ambiguous、titleToId 无命中、无别名、非 `![[`、围栏外——既有判定结构增量）输出 `[${key}](${KBUNRESOLVED_SCHEME}${encodeURIComponent(key)})`；其余分支（可解析/歧义/别名/嵌入/代码内）零改动。remark 对合成链接正常渲染 `<a href>` → `a` 组件拦截。
- **ViewerEditor `a` 组件增量分支**（kbnote:// 分支同构，插入位：KBNOTE_SCHEME 判定之后、站内 Markdown 判定之前）：`href.startsWith(KBUNRESOLVED_SCHEME)` → `decodeURIComponent` 标题（try/catch 失败降级 `<>{children}</>` 字面）→ 渲染未解析 span：`className="wiki-link-unresolved"` + `title="创建笔记「{标题}」"`（P1 hover 提示**做**——title 属性零成本）+ onClick → `void run(() => createNoteFromUnresolved(title))`。
- **样式 token**：分区内 `--wiki-unresolved: #8a94a6;`（建议值——弱化灰蓝，与可解析链接 accent-strong 形成「主色下划线 vs 虚线弱化」区分；S4 走查微调）+ 暗色覆盖分区对应校 + COLOR_TOKENS 名单 += 一键；组件区 `.wiki-link-unresolved { color: var(--wiki-unresolved); border-bottom: 1px dashed var(--wiki-unresolved); cursor: pointer; }`（hover 态 S4 走查，虚线下划线族 PRD 口径）。
- **store 动作 `createNoteFromUnresolved(title: string)`**（D2 编排，openDailyNote 同构）：trim 空 → no-op；复检命中（含歧义多篇——find 首中即判存在）→ 状态栏「同名笔记已存在」（info）不创建；未命中 → note:create（title = 该标题、type = note、body = 空）→ refreshNotes → selectNote（守卫拦截让位确认框——边界同 openDailyNote 头注口径）→ `editing: true` → 状态栏「已创建笔记」。
- 单测：判定六态（不存在→合成标记 / 唯一已解析→kbnote 标记 / 重名→字面 / 别名→字面 / 围栏→字面 / `![[`→字面）经 transformWikiLinks 输出断言（wiki-links.test.ts 增量）；既有「可解析/歧义/围栏/![[ 零改动」断言不改且通过；「未解析保留字面」旧断言按新契约受控更新（D2 登记例外）；创建编排复检通过/同名分支 = store 层 node 可测面（kb.createNote 经 window.kb 不可达 → 复检判定纯逻辑下沉断言 + 编排隔离手工）。

#### 1.10 C48 搜索命中段落预览列表（T07）

##### 1.10.1 分段与摘录纯函数（`src/renderer/lib/hit-preview.ts`，新）

```ts
export interface HitParagraph {
  index: number;            // 段落序（0 起，文档序）
  startLine: number;        // 起始行（含标题行）
  endLine: number;          // 结束行（不含下一标题行）
  excerpt: string;          // 首个命中处前后各约 40 字符摘录（超出截断省略号「…」——命中处左侧不足 40 起始、右侧不足 40 至段尾）
  excerptMarks: Array<[number, number]>;  // 摘录内命中区间（UTF-16 偏移，<mark> 渲染用）
  hitCount: number;         // 段内命中总数（大小写不敏感子串——C37/C38 一致口径）
  cumulativeBefore: number; // 前序段落 hitCount 累计（点击定位 targetHitIndex 计算单一来源）
}
/** body → 命中段落列表：无命中段落不入列；空查询 → []；空 body → [] */
export function splitHitParagraphs(body: string, query: string): HitParagraph[];
```

- **分段口径**：标题块边界 = ATX（≤3 前导空格 + 1-6 `#`）/Setext（下划线行）标题行开启新段（headings.ts 口径资产——ATX_RE/UNDERLINE_RE/FENCE_RE 逐模块同口径副本先例）；**无标题文档回落空行分段**（连续空行切段，口径单测钉死）；段 = 标题行（如有）+ 其后至下一标题行/文档尾；代码围栏排除（围栏状态机——围栏内行并入当前段文本但**命中判定跳过围栏内行**——「代码围栏排除（既有状态机口径）」PRD 口径：围栏内命中不计入 hitCount/摘录）；命中 = 当前搜索词大小写不敏感子串（`planTextMatches` 同款 toLowerCase+indexOf 口径——viewer-find 一致性断言单测钉死）。
- 命中段落 = hitCount > 0 的段；excerpt 取首个命中位置 ±40 字符（段内源文本原样——markdown 语法字符不剥离，忠实口径 UNCLEAR-10）。
- **定位机制（复用 C37/C38，零新 DOM 机制）**：`locate-intent.ts` LocateIntent 接口增**可选字段** `targetHitIndex?: number`（缺省 undefined——既有 openNoteAndLocate 产出零改动零回归）；store 动作 `locateHitPreview(paragraph: HitParagraph)`：`createLocateIntent(searchQuery)` → 非 null 时 `store.set({ locateIntent: { ...intent, targetHitIndex: paragraph.cumulativeBefore } })`；ViewerEditor 消费 effect 既有重放+滚动链不变，滚动目标 = 高亮 span 序列第 `targetHitIndex ?? 0` 个（clamp [0, total-1]——**口径漂移登记 UNCLEAR-9**：DOM 命中序列含代码围栏可见文本命中（C37 渲染层口径「围栏内可见文本可命中」），body 分段口径排除围栏——查询命中围栏内文本时段累计索引与 DOM 序列可能错位，clamp 就近兜底；若要求精确对齐须改段落元素锚点方案（rehype 锚点扩展，改动面大收益低））。点击项 → 定位 + 既有全部命中弱化高亮持续（C38 口径不变）。

##### 1.10.2 HitPreviewPanel 浮层与联动

- **组件**（新 `HitPreviewPanel.tsx`）：阅读区右侧悬浮（.app-body 内绝对定位——OutlinePanel 同族形态 z-index 45 族；setViewerPanel 互斥组第四成员杜绝与大纲重叠——D6）；头部「命中预览（{N} 段）」+「✕」关闭按钮；项列表 = 每项「▸ 摘录（<mark> 命中高亮）+ 命中数徽标 [{hitCount}]」（PRD 线框同构）；可滚动（max-height token 族）；点击项 → `locateHitPreview(p)`。键盘 ↑↓ 流转/当前定位项高亮联动 = P1 顺延。
- **数据与可见性（ViewerEditor）**：`hitParagraphs = useMemo(() => splitHitParagraphs(selected.body, searchQuery), [selected.body, searchQuery])`（watcher 改 body/新搜索实时重算）；viewer-actions 增「◎ 命中」按钮（仅 hitParagraphs.length > 0 渲染；激活态 btn-panel-active 同族；onClick = setViewerPanel(hitsOpen ? null : 'hits')）；面板挂载 `{hitsOpen && hitParagraphs.length > 0 && <HitPreviewPanel .../>}`（watcher 命中消失 → 条件渲染收起——PRD「命中消失收起」达成）。
- **store**：`hitsOpen: boolean` + `hitPreviewShownIds: string[]`（会话态不落盘——自动展开去重名单）+ `setViewerPanel` 扩展第四成员（ViewerPanel += 'hits'；既有三按钮传参零改动）+ `closeHitsPreview()` 动作；**selectNote/clearSelection 增 `hitsOpen: false`**（切换笔记收起——PRD 明示；既有三面板「不重置」口径的会话驱动例外，D6 登记）；hitPreviewShownIds 不随切换清除（「同笔记再进入不自动展开」跨切换生效）。
- **自动展开一次（OQ5 采纳）**：ViewerEditor 定位消费 effect 内——locateIntent 新设（引用变化）且 searchQuery 非空且 hitParagraphs.length > 0 且 `!hitPreviewShownIds.includes(selectedId)` → `setViewerPanel('hits')` + pushShownIds；否则不自动展开（手动按钮可达）。搜索定位未发生（普通打开）→ 永不自动展开。
- 零写文件零新增 IPC（纯内存计算 + 渲染层）；操作前后笔记 `.md` 字节 hash 不变；与 C37 文内搜索栏并存互不干扰（各自层序/各自状态）；与定位高亮机制同源共存（重放 effect 共享，D2 批次 1 地基零改动）。

#### 1.11 C44 快速收集（碎片收件箱）（T08）

（追加写链路定夺见 D4；本节落地细节）

- **纯函数（`src/renderer/lib/quick-capture.ts`，新）**：`INBOX_TITLE = '收件箱'`（约定值常量）；`captureLine(now, text)` / `appendCaptureLine(body, line)`（D4 口径；localTimeLabel 单一来源；固定时钟注入单测——时区口径/零填充/跨零点边界/空文本跳过/行距归一）。
- **store 动作 `captureFragment(text): Promise<boolean>`**（D4 编排）：captureLine null（trim 空）→ return false 且零副作用（no-op：不落错误不提示不清空——空内容 Enter 无意义，浮层保持焦点）；定位 `pickDailyNote(store.notes, INBOX_TITLE)`（复用 C41 精确匹配口径——import daily-note 同层纯函数互引先例）；命中 → readNote → appendCaptureLine → updateNote(mtime 乐观锁)；未命中 → note:create（body = line 直接携带——D4 登记偏差）；成功 → refreshNotes + 状态栏「已收集」（statusMessage 先例 5s 自清）+ return true（浮层清空输入）；异常 → 状态栏错误（简体中文——ConflictError 中文消息既有）+ return false（**输入保留**）。
- **store 动作 `openInboxNote()`**（P1 **做**——PRD「应该提供」低成本收录取代顺延）：pickDailyNote 命中 → selectNote + `editing: true`（PRD「直达 selectNote + 编辑态」字面）；未命中 → 状态栏 info「还没有收件箱笔记，按 Ctrl/Cmd+J 随手记一条即可」（不代建——创建职责归捕获，克制；组合键文案经 formatCombo 平台化，S4 实现细节）。
- **QuickCaptureOverlay 组件**（新）：`captureOverlayOpen` 会话态门控挂载（App.tsx）；fixed 浮卡（居中偏上、z-index 45 族、modal 家族 --shadow-lg/--radius-lg 视觉语言）；单行输入 autofocus + 占位「想到什么，随手记下…」（文案定稿）；Enter → captureFragment：true → 清空输入保持焦点（连续捕获）；false → 输入保留；Esc → closeTopLayer captureOverlay 层（D6 位）关闭；打开即清残留输入（重开净态）。浮层不触 selectNote/编辑态（后台追加）。
- **命令面板动作两枚**：`note.capture`「快速收集」（keywords：收集/碎片/收件箱/随手记/capture；run → openCaptureOverlay()——已开 no-op）+ `note.openInbox`「打开收件箱」（keywords：收件箱/inbox/打开；run → openInboxNote()）。
- **注册表 `capture.open`（mod+j）**：label「快速收集」category 导航；run → openCaptureOverlay()；无 when 守卫（编辑态亦可唤起——后台追加语义天然兼容；输入态 mod 组合放行既有判定覆盖）；冲突检测单测钉死（注册表 8→9）。
- 幂等断言：同日多次捕获 = 一篇笔记（pickDailyNote 定位 + 仅首次 create）；碎片行 `- 14:32 文本` 普通列表行不污染待办视图（collectTodos 正则 `- [ ]` 形态不命中——单测钉死）。

#### 1.12 C49 MCP 工具扩展（第一批）（T09）

（迁移与装配定夺见 D5；本节落地细节）

- **迁移执行面（零行为变更）**：`git mv` 两文件（todo-extract.ts + todo-extract.test.ts）→ src/shared/ 与 src/shared/__tests__/；模块内 import 改址一处（'../../shared/types' → '../types'）；消费方改址两处（ItemList.tsx L41 / Sidebar.tsx L10 → '../../shared/todo-extract'）；**提取/分组/缓存口径零改动**；迁移后既有 todo 测试（含 T02 分组用例）全绿 = 同源断言。
- **ToolContext 扩展**：server.ts `ToolContext += tagGovernance: TagGovernanceService`；bin.ts main() 装配 `new TagGovernanceService(notes, new FrontmatterCodec())` 传入 McpServer（notes 先建后注入惯例；FrontmatterCodec/TagGovernanceService import 自 ../core——MCP 进程既有 core 可达面）。
- **list_todos（tools-read.ts 第 6 只读工具）**：description 简体中文定稿「汇总全部活跃笔记（不含回收站）的未完成 GFM 清单项，可按类型与标签过滤。零写入。」；inputSchema：type（z.enum 四型可选）/ tag（z.string 可选，精确匹配）——list_notes 先例口径；handler：listAll → 过滤 → extractTodos 逐篇（shared 纯函数）→ `!checked` 过滤（P0 仅未完成——与 C51 视图口径联动说明入 description）→ `{ total, todos: [{ noteId, noteTitle, text, checked, indentLevel, orderIndex }][] }`（noteTitle 经 id→title 映射补全）；guard 包裹（异常信封既有）。
- **rename_tag（tools-write.ts 第 5 只写入工具）**：description 定稿「重命名标签（全部笔记）。to 为既有标签时自动转合并语义。串行 + mtime 乐观锁，单条失败逐条报告不中断。」；inputSchema：from/to（z.string().min(1)）；handler：`ctx.tagGovernance.rename({ source: from, target: to })` → textResult(TagGovernResult)；空校验/同名校验 ValidationError → isError 中文（acquire 既有防御）。
- **纪律沿用**：工具定义结构/错误信封/ToolResult 形态零改动；独立进程红线保持（不接触应用配置——bin.ts 仅 --root/--index-dir 既有面）；只读索引容忍陈旧 ensureFresh 口径不受影响（list_todos 走 listAll 直读文件，非索引路径）；MCP 写入同经 NoteService 钩子链（历史快照/索引重建与应用一致——bin.ts 既有装配注释口径）。
- **测试**：mcp-tools.test.ts——「注册全部 9 个工具」→ 11（受控更新，特性本体）；list_todos 用例（提取口径与桌面待办视图一致断言/排除回收站/type-tag 过滤/字段契约/仅未完成）；rename_tag 用例（改名成功/同名转合并/空校验 isError/issues 不中断/零快照噪音断言 .kbmeta/history/ 零新增——tag-governance-service.test.ts 同款）；既有 9 工具契约零回归；Token 保密扫描自动覆盖新工具。
- P1 顺延：includeCompleted 参数、get_backlinks（容量评估结论见 D5）、工具使用文档同步。范围外：权限开关/白名单（C32 余域）、HTTP 传输面改动。

#### 1.13 C43 笔记重命名与引用同步（T10 · 本批唯一批量写库 · OQ1 已批准）

（扫描与编排定夺见 D1；本节落地细节）

##### 1.13.1 shared 纯函数（`src/shared/wiki-refs.ts`，新）

```ts
/** 单篇 body 内的旧标题引用命中数（围栏排除/行内代码掩码排除/`![[` 排除；
 *  `[[标题]]` 内文本 trim 全等（大小写敏感）或 `[[标题|别名]]` 前段 trim 全等——C01 解析口径对齐） */
export function countWikiTitleRefs(body: string, oldTitle: string): number;
/** 全量笔记扫描（零 IPC，C01 全量扫描先例）：返回引用旧标题的笔记 id 清单（去重、保 notes 序、含被改名笔记自身——D1 自引用口径） */
export function scanWikiTitleRefs(notes: Note[], oldTitle: string): string[];
/** 引用改写：命中处 `[[旧]]`/`[[旧|别名]]` 整段替换为 `[[新]]`（别名丢弃——UNCLEAR-2；trim 归一化内文本空格）；
 *  排除口径同扫描；返回 { body, replaced }（replaced = 替换处数；0 = 无变化——调用方计 skip） */
export function rewriteWikiTitleRefs(body: string, oldTitle: string, newTitle: string): { body: string; replaced: number };
```

实现 = 行扫描状态机（FENCE_RE 开闭 + 未闭合至文档尾——headings/todo-extract/wiki-links 逐模块副本先例）+ 行内代码掩码（maskInlineCode 口径镜像 wiki-links.ts L91-131：反引号串配对、未闭合至行尾保守口径）+ `![[` 前字符判定；wiki 正则内文本含 `|` 时拆分首段判定（**wiki-links.ts 提取侧别名不提取——本模块自带含别名口径，D1**）。

##### 1.13.2 core 服务（`src/core/rename-refs-service.ts`，新，纯 Node 零 electron）

```ts
export interface RenameRefsResult {   // 镜像 TagGovernResult 形态（shared/types.ts）
  successCount: number;
  failCount: number;
  issues: Array<{ id: string; title?: string; message: string }>;  // 简体中文原因
}
export class RenameRefsService {
  private busy = false;
  constructor(private readonly notes: NoteService) {}
  /** ids 空 → {0,0,[]}；oldTitle/newTitle trim 后空或相同 → ValidationError 中文；
   *  busy 占用 → ValidationError「已有引用同步任务进行中」；
   *  串行逐篇：readWithMtime → rewriteWikiTitleRefs(fresh.body, old, new)（replaced===0 → skip 不计 fail）
   *  → notes.update(id, { ...fresh, body: rewritten }, mtimeMs)（meta 传 fresh 原样——标题已先存，本次只改 body）
   *  → 成功 successCount++；异常（Conflict/NotFound）计 fail + issues 中文不中断 */
  async rewrite(payload: { ids: string[]; oldTitle: string; newTitle: string }): Promise<RenameRefsResult>;
}
```

- **快照口径**：引用改写 body 有变 → NoteService.historyHook 收到 nextBody !== prevBody → 自动快照**合法触发**（去重规则②不命中——history-service 既有语义零改动；每篇被改笔记可经历史面板还原）；「仅改标题」路径 body 未变 → 去重规则②跳过 → 天然零快照噪音（D1 辨析）。
- 契约链：shared/ipc.ts `NoteRewriteRefs: 'note:rewriteRefs'` + KbApi `noteRewriteRefs` + 载荷 RenameRefsPayload → preload 白名单 → ipc-handlers handle（bundle.renameRefs 装配——CoreServiceBundle += renameRefs，createCoreServices/ipc-handlers 装配点 notes 先建后注入惯例）→ kb.ts 包装 → ipc-contract 显式断言增量（线名 + 委托 + core 不 import electron 钉死，tag 频道先例同款）→ fixtures.ts TestEnv 装配 renameRefs。
- busy 锁与 TagGovernanceService 独立（两服务各自锁面；同刻并发治理+改名场景由 mtime 乐观锁兜底——登记 UNCLEAR 族说明，不单列）。

##### 1.13.3 检测接入与确认框

- **MarkdownEditor doSave 检测接入**（委托 commitDraft 之前，D1 编排）：

```
doSave():
  const baseline = store.getSnapshot().editorBaseline;
  const oldTitle = (baseline?.title ?? note.meta.title).trim();
  if (title.trim() === oldTitle) { → 现状 commitDraft 直通（含 CONFLICT 流）; return; }   // 标题未变零回归
  const refIds = scanWikiTitleRefs(store.getSnapshot().notes, oldTitle);                    // 含自身
  if (refIds.length === 0) { → 现状 commitDraft 直通; return; }                             // 零引用零弹窗零回归
  const duplicateTitle = store.getSnapshot().notes.some(n => n.meta.id !== note.meta.id && n.meta.title.trim() === title.trim());
  store.set({ renameConfirm: { oldTitle, newTitle: title.trim(), refIds, duplicateTitle }, renameRefsResult: null });
  // 不保存、留编辑态——确认框接管
```

- **RenameConfirmDialog.tsx**（模态，modal 家族 --layout-modal-width）：标题「重命名笔记」；提示「另有 {n} 篇笔记引用了 [[旧标题]]。」（文案定稿，n = refIds.length）；重名时警示行「库中已存在同名笔记，更新后相关链接将无法自动解析。」；P1 引用清单（refIds → store.notes 标题映射，可滚动 max-height token）；三按钮视觉序 [取消] [仅改标题] [同步更新引用]（btn-primary 右置——PRD 线框同款）。状态机：confirming（三按钮可用）→ running（renameRefsRunning 任务锁：按钮禁用 + Esc/遮罩不关——closeTagManageDialog 先例）→ result（「引用更新完成：成功 {n} 篇 · 失败 {m} 篇」+ 失败逐条 id/标题/原因 + 「关闭」按钮——C40 结果面板先例）；关闭 → 清 renameConfirm/renameRefsResult。
- **store 编排**：`renameConfirm: {...} | null` + `renameRefsRunning: boolean` + `renameRefsResult: RenameRefsResult | null` 字段；动作 `openRenameConfirm`（doSave 检测直 set）/ `closeRenameConfirm()`（running 中不关）/ `confirmRenameWithRefs()`：running 锁 → ① `commitDraft(editorDraft)`（'failed' → 解锁返回——不触碰任何引用笔记，错误已落状态栏）→ ② `kb.noteRewriteRefs({ ids: renameConfirm.refIds, oldTitle, newTitle })` → renameRefsResult → `refreshNotes()`（watcher 亦触发双保险）→ 解锁（对话框停留 result 态）；`titleOnlyRename()`：`commitDraft(editorDraft)` → 'saved'/'discarded' → closeRenameConfirm（saveSelected 已退编辑态——现状行为）；'failed' → 留框留编辑态。
- **层序登记**：closeTopLayer renameConfirm 层（tagsManage 之后、焦点模式之前——D6 终态序表）+ App.tsx overlayOpen += renameConfirmOpen（16→17）+ shortcuts.test 增量 + 头注序表四处同步。
- **零侵入红线**：仅改目标笔记 title（经既有 commitDraft 通道）与被引用笔记 body 链接字面（经 RenameRefsService）；id/type/createdAt 不可变口径沿用；**非目标笔记 `.md` 字节 hash 不变（fixtures 单测断言）**；置顶/最近（prefs）零变更。思源：title/body ∈ noteFingerprint → 「本地改动」重推（既有语义）。
- P2（修复历史断链/别名更细口径）范围外；PRD 降级方案（仅状态栏断链提醒）**仅留档不施工**（OQ1 已批准主案）。

#### 1.14 零侵入与非回归策略

| 保护对象 | 策略 | 验证手段 |
|---|---|---|
| 笔记 `.md` 文件 | 触碰面仅三特性：C43（目标 title + 被引用 body 链接字面，用户显式批准）、C44（收件箱追加/新建）、C45（新建另一文件）；C50/C51/C52/C46/C47/C48/C49 零写文件 | 每特性 fixtures/单测字节断言（C43 非目标笔记 hash 不变；C44 除收件箱外不变；C45 新建外不变）+ 隔离手工复核 |
| prefs.json（置顶/最近红线） | v2 迁移 v1 读齐零丢失（D3）；quarantine 仅真损坏/未知版本；tagColors/queries 字段级新增；pins/recent 语义零改动 | 迁移单测钉死（v1 样本读齐 + 回写 + 零 corrupt 产生）+ 隔离 rig 真实 v1 样本走查 + 既有剪枝/串行断言不改 |
| 思源同步 | 零新增属性零转换；C43 title/body、C44 body/新建、C45 新笔记均属既有同步语义（本地改动重推/新增推送）；C46 颜色不进指纹；`siyuan-sync.json` 结构不变 | T10 隔离思源实例验证重推；单测：同步记录文件不变断言沿用 |
| 既有保存流（C43 重点） | doSave 标题未变路径/零引用路径字节级直通现状 commitDraft（含 CONFLICT 流）；检测仅增量前置分支 | 隔离手工：非标题变更保存、标题变更零引用保存零弹窗回归；单测：纯函数层钉死检测判定 |
| watcher / 索引 / 倒排 | 库内零新增目录；C43/C44 写 notes/ 经正常链 watcher 实时刷新、索引 reindexDoc 联动（既有语义）；C44 浮层后台追加不触选中态 | 既有测试不改且通过；隔离手工列表实时一致走查 |
| 既有设置 | 仅 C50 list 段 density 字段（缺失补默认/非法回落/patch 合并/未知键保留）；C46/C47 为 prefs 文件内字段（D3）；其余零 config 变更 | config-store 单测增量（旧配置无 density 行为不变断言）+ 既有断言不改且通过 |
| 既有快捷键与 Esc 层序 | 仅新增 mod+j 一条（capture.open，注册表无冲突）；层序插入四层（tagColorPicker/hitsPreview/captureOverlay/renameConfirm），既有层相对序不变 | shortcuts.test 增量断言（新序表钉死 + overlayOpen 名单 17 项源码级静态断言先例）+ 既有断言不改且通过 |
| 既有渲染契约 | C45 未解析样式为 PRD 明示有意增量（可解析/歧义/围栏/`![[` 路径零改动断言入单测）；C37/C38 高亮定位机制零改动（LocateIntent 只增可选字段） | wiki-links.test 既有断言不改且通过（唯一例外：未解析字面断言按新契约受控更新，D2 登记） |
| 既有测试基线 | 1087 例不回归；受控例外仅三处且逐一举证：prefs-service.test 形状断言（v2 演进必然）、mcp-tools.test 工具数 9→11（特性本体）、wiki-links.test 未解析断言（契约升级）——其余一律只增不改 | 每迭代 `npm test` 全量绿 + 例外清单入提交说明 |
| 既有 token 与动效 | 新色 token（八色板/--wiki-unresolved/--todo-done）分区内定义 + 暗色覆盖分区对应 + COLOR_TOKENS 名单更新；密度/浮层样式全 var() 引用；reduced-motion 全局归零天然覆盖 | tokens.test 名单增量更新后全断言通过（分区外零字面量/必备名单/豁免清单不动） |

#### 1.15 框架与库选型及理由

- **零新增依赖**（硬约束，package.json dependencies/devDependencies 零变化）：引用扫描/改写、命中分段/摘录、追加行格式、历史维护、待办分组全部手写纯函数（口径需精确可控且可单测——headings/wiki-links/preview-text/todo-extract 先例族）；色板/浮层/确认框 = 既有 token 体系 + modal/浮卡家族 CSS + React 条件渲染，不引 UI 库；剪贴板 = Electron 主进程 clipboard（既有能力）；reveal = shell.showItemInFolder（既有能力）。
- 落位理由：跨进程同源纯函数进 `src/shared/`（wiki-refs/query-history/todo-extract——C49 迁移方向确立的文化）；渲染层专属纯函数进 `src/renderer/lib/`（hit-preview/quick-capture——node 可单测）；批量写库编排进 `src/core/`（RenameRefsService——无 electron 依赖硬约定 + fixtures 可测）；DOM 操作留组件层（lib 零 DOM 约定）；跨进程契约落 shared/（types/ipc/constants 惯例）。
- 不复用 `BulkService.runSerial`（private + 批量域类型耦合——批次 4 D1/批次 1 D4/本批 D1 同款定夺）；不复用 `extractBodyLinks` 做 C43 扫描（提取侧别名不提取 L171——口径不匹配，D1）；不复用 C37 高亮重放做 C48 段落定位映射（语义不同构——D2/§1.10.1 定夺）。

#### 1.16 测试设计（vitest，逐迭代成表；渲染层 DOM 交互无 jsdom 基建——批次 3 §1.10 先例，浮层/组件行为以隔离手工验证覆盖为准，纯逻辑一律下沉可单测层；store 层会话态动作经 shortcuts.test 传递 import 先例可 node 直测）

| 迭代 / 文件 | 关键用例 |
|------|----------|
| T01 `main/__tests__/config-store.test.ts`（增量） | 旧配置无 density 补默认 'standard'；非法值回落；mergeConfigPatch list 按字段合并（density 提供/缺省两态）；writeConfig 未知键保留；sort 既有断言不改且通过 |
| T02 `lib/__tests__/todo-extract.test.ts`（增量） | groupTodosByCompletion：未完成前/完成后两组序、组内保序（笔记序+orderIndex）、空数组、全完成、全未完成；提取既有断言零改动 |
| T02 `lib/__tests__/shortcuts.test.ts` 或 store 直测（增量） | showCompletedTodos 会话态：toggle 翻转；toggleTodoView 退出重置 false；退出点机械扩展重置语义（node 直测 store 动作——先例成立） |
| T03 `shared/__tests__/ipc-contract.test.ts`（增量） | note:reveal/note:copyPath 线名钉死 + preload 覆盖 + handlers 注册显式断言（shell/clipboard 委托核对）；既有循环自动覆盖 |
| T04 `core/__tests__/prefs-service.test.ts`（增量+形状受控联动） | **v1 读齐零丢失**（pins/recent 实值完整 + 回写 v2 + tagColors {}）；v2 缺 tagColors 补默认；非法色键剔除；**v1 零 corrupt 产生**；PREFS_VERSION+999 隔离行为不变；setTagColor 增删改/空 tag/非法键 ValidationError；串行化并发收敛；零侵入断言沿用 |
| T04 `shared/__tests__/ipc-contract.test.ts`（增量） | prefs:setTagColor 线名 + 委托 ctx.services.prefs.setTagColor + core 不 import electron |
| T04 `styles/__tests__/tokens.test.ts`（名单增量） | COLOR_TOKENS += 八键 --tag-color-*；暗色分区覆盖定义齐全（防漏调校名单）；分区外零字面量断言不改且通过 |
| T05 `shared/__tests__/query-history.test.ts`（新增） | pushQuery：trim 空忽略返原引用；去重（大小写敏感、新入置顶原样）；上限 10 截断；不可变（新数组）；连续推送序 |
| T05 `core/__tests__/prefs-service.test.ts`（增量） | v2 缺 queries 补默认 []；recordQuery 空串不落盘；上限/去重服务端强制；clear 置空；getData 形状联动（queries） |
| T06 `lib/__tests__/wiki-links.test.ts`（增量+受控更新） | 未解析六态（不存在→kbunresolved 合成标记 / 唯一→kbnote / 重名→字面 / 别名→字面 / 围栏→字面 / `![[`→字面）；可解析/歧义既有断言零改动；「未解析保留字面」旧断言按新契约更新（D2 登记例外） |
| T07 `lib/__tests__/hit-preview.test.ts`（新增） | 分段：ATX/Setext 标题边界、无标题空行回落、围栏内行命中不计、空 body/空查询 []；摘录：±40 字符截断省略号、excerptMarks 偏移、首命中口径；hitCount/cumulativeBefore；与 viewer-find planTextMatches 口径一致性断言（同文本同查询命中数相等） |
| T07 `lib/__tests__/shortcuts.test.ts`（增量） | hitsPreview 入层序（inNoteFind 后、captureOverlay 前——T08 后终态）；overlay.close label 增补 |
| T08 `lib/__tests__/quick-capture.test.ts`（新增） | captureLine：固定时钟注入（HH:mm 本地时区零填充/跨零点/23:59 边界）、空文本 null、`- ` 普通行形态；appendCaptureLine：空 body 直返 line、尾空行归一、连续追加行距；**普通行不污染待办断言**（collectTodos 对捕获行零提取——跨模块口径联动） |
| T08 `lib/__tests__/shortcuts.test.ts`（增量） | capture.open mod+j 全表注册无冲突 + 派发断言；captureOverlay 入层序（hitsPreview 后、unsavedChanges 前）；overlay.close label |
| T09 `shared/__tests__/todo-extract.test.ts`（迁移） | 迁移后既有提取/分组用例全绿（同源断言）；import 路径改址零行为变化 |
| T09 `mcp/__tests__/mcp-tools.test.ts`（增量+工具数受控更新） | 注册 11 工具；list_todos（与桌面待办视图一致/排除回收站/type-tag 过滤/字段契约/仅未完成）；rename_tag（改名/同名转合并/空校验 isError/issues 不中断/零快照断言）；既有 9 工具零回归；Token 保密扫描覆盖新工具 |
| T10 `shared/__tests__/wiki-refs.test.ts`（新增） | countWikiTitleRefs：`[[旧]]`/`[[旧|别名]]`/内文本空格 trim/大小写敏感/围栏排除/行内代码排除/`![[` 排除/多篇计数；scanWikiTitleRefs：去重保序/含自身/空库 [];rewriteWikiTitleRefs：整段替换（别名丢弃）/排除口径一致/replaced 计数/无命中 body 原样 |
| T10 `core/__tests__/rename-refs-service.test.ts`（新增，createTestEnv 惯例） | 空/同名校验 ValidationError；busy 锁互斥；受影响笔记全中改写；单条失败 issues 中文不中断；乐观锁冲突路径；replaced=0 计 skip；**引用改写 body 有变 → 自动快照合法触发断言（.kbmeta/history/ 新增条目）**；非目标笔记字节 hash 不变；title 先存失败中止路径（服务面：ids 不变 body 不变）；置顶/最近/prefs 零触碰 |
| T10 `shared/__tests__/ipc-contract.test.ts`（增量） | note:rewriteRefs 线名 + 委托 ctx.services.renameRefs.rewrite + core 不 import electron |
| T10 `lib/__tests__/shortcuts.test.ts`（增量） | renameConfirm 入层序（tagsManage 后、焦点前）+ 任务锁（running 中不关）；overlayOpen 名单 17 项源码级静态断言 |
| 既有回归（全批次） | note/media/history/bulk/siyuan/config-store/storage/template/tag/link 全部测试、wiki-links/draft-guard/locate-intent/viewer-find/advanced-filter/export-html 等既有测试不改且通过（三处受控例外逐一举证 §1.14）；渲染层无测试基建现状不破坏（新测试全部 node 可跑） |

---

### 2. 文件清单

标注：`[新增]` / `[修改]` / `[迁移]`；方括号内为归属迭代（跨迭代文件逐迭代标注）。路径相对项目根。**全批不改**：`package.json`、`CHANGELOG.md`（批次末 release_plan 阶段统一）、`README.md`、`electron.vite.config.ts`、`tsconfig*.json`、`src/core/vault.ts`、`src/core/vault-watcher.ts`、`src/core/safe-fs.ts`、`src/core/frontmatter.ts`、`src/core/note-service.ts`（C43/C44/C45 复用既有 create/update/read 路径，零签名变更）、`src/core/history-service.ts`（快照口径天然达成，零改动）、`src/core/tag-governance-service.ts`（C49 复用零改动）、`src/core/tag-service.ts`、`src/core/search/`（search-service/index/tokenizer 零触碰）、`src/core/bulk/`、思源同步引擎/规划器/客户端/存储主体、`src/main/index.ts` 除 defaultConfig 外主体、`src/renderer/lib/shortcuts.ts`（注册表本体零改动——本批仅新增一条 def）、`src/renderer/lib/templates.ts`（localTimeLabel 复用零改动）、`src/renderer/lib/daily-note.ts`（pickDailyNote 复用零改动）、`src/renderer/lib/viewer-find.ts`（C48 口径镜像零改动）、`src/renderer/lib/preview-text.ts`、`src/renderer/components/OutlinePanel.tsx` 等既有面板组件、`src/renderer/components/ViewerFindBar.tsx`、`src/mcp/server.ts` 传输层主体（仅 ToolContext 接口扩展）。

```
knowledge-base/
└── src/
    ├── shared/
    │   ├── constants.ts                 [修改][T04] PREFS_VERSION=2 + TAG_COLOR_KEYS 八键
    │   │                                          [修改][T05] QUERY_HISTORY_MAX=10
    │   ├── types.ts                     [修改][T01] ListDensityMode / ListConfig.density
    │   │                                          [修改][T04] PrefsData.tagColors
    │   │                                          [修改][T05] PrefsData.queries
    │   │                                          [修改][T10] RenameRefsResult
    │   ├── ipc.ts                       [修改][T03] note:reveal / note:copyPath + KbApi + 载荷
    │   │                                          [修改][T04] prefs:setTagColor + KbApi + PrefsTagColorPayload
    │   │                                          [修改][T05] prefs:recordQuery + KbApi（clear 可选字段）
    │   │                                          [修改][T10] note:rewriteRefs + KbApi + RenameRefsPayload
    │   ├── query-history.ts             [新增][T05] pushQuery 纯函数（core/renderer 同源）
    │   ├── wiki-refs.ts                 [新增][T10] countWikiTitleRefs / scanWikiTitleRefs / rewriteWikiTitleRefs
    │   ├── todo-extract.ts              [迁移][T09] renderer/lib → shared/（T02 分组纯函数连带；import 改址）
    │   └── __tests__/
    │       ├── ipc-contract.test.ts     [修改][T03][T04][T05][T10] 四批频道显式断言增量
    │       ├── query-history.test.ts    [新增][T05]
    │       ├── wiki-refs.test.ts        [新增][T10]
    │       └── todo-extract.test.ts     [迁移][T09] renderer/lib/__tests__ → shared/__tests__（T02 分组用例连带）
    ├── core/
    │   ├── prefs-service.ts             [修改][T04] load v2 迁移链 + tagColors normalize + setTagColor
    │   │                                          [修改][T05] queries normalize + recordQuery（clear 置空）
    │   ├── rename-refs-service.ts       [新增][T10] RenameRefsService（busy 锁 + 串行改写 + issues）
    │   └── __tests__/
    │       ├── fixtures.ts              [修改][T10] TestEnv 装配 renameRefs
    │       ├── prefs-service.test.ts    [修改][T04][T05] 迁移/字段用例增量 + getData 形状受控联动
    │       └── rename-refs-service.test.ts [新增][T10]
    ├── main/
    │   ├── config-store.ts              [修改][T01] normalizeConfig density 字段
    │   ├── index.ts                     [修改][T01] defaultConfig list.density='standard'
    │   ├── ipc-handlers.ts              [修改][T03] note:reveal/note:copyPath（shell/clipboard）+ bundle 装配
    │   │                                          [修改][T04][T05] prefs 两频道 handle
    │   │                                          [修改][T10] bundle.renameRefs 装配 + note:rewriteRefs handle
    │   └── __tests__/
    │       └── config-store.test.ts     [修改][T01] density 增量用例
    ├── preload/
    │   └── index.ts                     [修改][T03] noteReveal / noteCopyPath 白名单
    │                                      [修改][T04] setTagColor
    │                                      [修改][T05] recordQuery
    │                                      [修改][T10] noteRewriteRefs
    ├── mcp/
    │   ├── server.ts                    [修改][T09] ToolContext += tagGovernance
    │   ├── bin.ts                       [修改][T09] TagGovernanceService + FrontmatterCodec 装配
    │   ├── tools-read.ts                [修改][T09] list_todos 工具
    │   ├── tools-write.ts               [修改][T09] rename_tag 工具
    │   └── __tests__/
    │       └── mcp-tools.test.ts        [修改][T09] 工具数 9→11 受控更新 + 新工具用例
    └── renderer/
        ├── api/
        │   └── kb.ts                    [修改][T03] noteReveal / noteCopyPath 包装
        │                                      [修改][T04] setTagColor 包装
        │                                      [修改][T05] recordQuery 包装
        │                                      [修改][T10] noteRewriteRefs 包装
        ├── state/
        │   └── store.ts                 [修改][T01] setListDensity 动作
        │                                      [修改][T02] showCompletedTodos + toggleShowCompletedTodos + 退出点重置
        │                                      [修改][T03] revealNoteFile / copyNotePath 动作
        │                                      [修改][T04] tagColors 切片 + setTagColor 动作 + refreshNotes 联动扩展
        │                                      [修改][T05] recentQueries 切片 + recordQuery 联动（doSearch 侧接线在 SearchBar）
        │                                      [修改][T06] createNoteFromUnresolved 动作
        │                                      [修改][T07] hitsOpen + hitPreviewShownIds + setViewerPanel 第四成员 + closeHitsPreview + locateHitPreview + selectNote/clearSelection 重置扩展
        │                                      [修改][T08] captureOverlayOpen + open/closeCaptureOverlay + captureFragment + openInboxNote
        │                                      [修改][T10] renameConfirm/renameRefsRunning/renameRefsResult + open/close/confirmRenameWithRefs/titleOnlyRename
        ├── App.tsx                      [修改][T08] QuickCaptureOverlay 挂载
        │                                      [修改][T10] overlayOpen += renameConfirmOpen（17 项）+ RenameConfirmDialog 挂载
        ├── lib/
        │   ├── quick-capture.ts         [新增][T08] INBOX_TITLE / captureLine / appendCaptureLine
        │   ├── hit-preview.ts           [新增][T07] splitHitParagraphs + HitParagraph
        │   ├── locate-intent.ts         [修改][T07] LocateIntent += targetHitIndex?（只增可选字段）
        │   ├── wiki-links.ts            [修改][T06] KBUNRESOLVED_SCHEME + transformLine 未解析分支
        │   ├── todo-extract.ts          [迁移][T09] → shared/（T02 先增 groupTodosByCompletion）
        │   ├── commands.ts              [修改][T03] note.reveal / note.copyPath
        │   │                                          [修改][T08] note.capture / note.openInbox（27→31 动作）
        │   ├── shortcut-table.ts        [修改][T04] tagColorPicker 层 + 头注序表
        │   │                                          [修改][T07] hitsPreview 层 + label 增补
        │   │                                          [修改][T08] capture.open mod+j + captureOverlay 层 + label
        │   │                                          [修改][T10] renameConfirm 层 + label
        │   └── __tests__/
        │       ├── hit-preview.test.ts  [新增][T07]
        │       ├── quick-capture.test.ts [新增][T08]
        │       ├── wiki-links.test.ts   [修改][T06] 未解析六态增量 + 旧断言受控更新
        │       ├── todo-extract.test.ts [迁移][T09] → shared/__tests__（T02 分组用例连带）
        │       └── shortcuts.test.ts    [修改][T04][T07][T08][T10] 层序/冲突增量（四次增量）
        └── components/
            ├── ItemList.tsx             [修改][T01] data-density 四形态 + 加载态
            │                                      [修改][T02] 待办头部开关 + 分组渲染 + ☑/删除线/弱化色 + 空态口径
            │                                      [修改][T09] import 路径改址（../lib → ../../shared）
            ├── ViewerEditor.tsx         [修改][T03] 操作行两按钮
            │                                      [修改][T06] a 组件 kbunresolved:// 拦截分支 + 未解析 span
            │                                      [修改][T07] 命中按钮 + HitPreviewPanel 挂载 + 自动展开 effect + 滚动 targetHitIndex 消费
            ├── MarkdownEditor.tsx       [修改][T10] doSave 标题变更检测前置分支
            ├── Sidebar.tsx              [修改][T04] 标签悬停色点按钮 + TagColorPicker 挂载 + 色点渲染
            │                                      [修改][T09] import 路径改址
            ├── SearchBar.tsx            [修改][T05] 最近搜索下拉 + 清除记录 + doSearch recordQuery 接线
            ├── SettingsDialog.tsx       [修改][T01] 「列表密度」三态行（外观分区）
            ├── TagColorPicker.tsx       [新增][T04] 色板浮卡（八色 + 无颜色）
            ├── QuickCaptureOverlay.tsx  [新增][T08] 收集输入浮层
            ├── HitPreviewPanel.tsx      [新增][T07] 命中预览浮层（摘录 + mark + 计数）
            ├── RenameConfirmDialog.tsx  [新增][T10] 重命名确认框（三按钮 + 警示 + 清单 + 结果面板 + 任务锁）
            └── styles/
                ├── global.css           [修改][T01] data-density 覆盖块（全 var 引用）
                │                                      [修改][T02] 待办完成行样式（--todo-done 引用 + 删除线）
                │                                      [修改][T04] --tag-color-* 八枚分区 + 暗色八枚 + 色点/浮卡样式
                │                                      [修改][T05] 最近搜索下拉样式
                │                                      [修改][T06] --wiki-unresolved 分区 + 暗色 + .wiki-link-unresolved
                │                                      [修改][T07] HitPreviewPanel 样式（大纲同族）
                │                                      [修改][T08] QuickCaptureOverlay 样式
                │                                      [修改][T10] RenameConfirmDialog 样式（modal 家族增量）
                └── __tests__/
                    └── tokens.test.ts   [修改][T04] COLOR_TOKENS += 八键
                                           [修改][T06] COLOR_TOKENS += --wiki-unresolved
                                           [修改][T02] COLOR_TOKENS += --todo-done
```

合计（去重）：**新增 14 个文件**（shared 2 纯函数 + 2 测试、core 1 服务 + 1 测试、renderer 2 lib 纯函数 + 2 测试、组件 4），**迁移 2 个文件**（todo-extract.ts + 测试，git mv 不计新增），**修改约 34 个文件**（跨迭代文件按各迭代分别计入 §7 任务行）。零新增依赖；新增 IPC 频道 **5 枚**（prefs:setTagColor / prefs:recordQuery / note:reveal / note:copyPath / note:rewriteRefs——C49 MCP 独立进程零 Electron IPC 频道）；新增快捷键 **1 条**（mod+j）；命令面板动作 **27→31**。

---

### 3. 数据结构与接口

> 类图（`«模块»` = 纯函数模块，`«组件»` = React 组件，`«类型»` = 跨层契约类型）。

```mermaid
classDiagram
    direction LR

    %% ========== shared 纯函数模块 ==========
    class WikiRefsModule {
        <<模块 shared/wiki-refs.ts T10>>
        +countWikiTitleRefs(body, oldTitle) number
        +scanWikiTitleRefs(notes, oldTitle) string[]
        +rewriteWikiTitleRefs(body, oldTitle, newTitle) RenameResult
    }
    class QueryHistoryModule {
        <<模块 shared/query-history.ts T05>>
        +pushQuery(history, q) string[]
    }
    class TodoExtractModule {
        <<模块 shared/todo-extract.ts T09 迁入>>
        +extractTodos(noteId, body) TodoItem[]
        +collectTodos(notes) TodoItem[]
        +groupTodosByCompletion(todos) TodoGroups
    }
    class HitPreviewModule {
        <<模块 lib/hit-preview.ts T07>>
        +splitHitParagraphs(body, query) HitParagraph[]
    }
    class QuickCaptureModule {
        <<模块 lib/quick-capture.ts T08>>
        +INBOX_TITLE string
        +captureLine(now, text) string|null
        +appendCaptureLine(body, line) string
    }
    class WikiLinksModule {
        <<模块 lib/wiki-links.ts 改 T06>>
        +KBUNRESOLVED_SCHEME string
        +transformWikiLinks(body, graph) string
    }
    class LocateIntentModule {
        <<模块 lib/locate-intent.ts 改 T07>>
        +createLocateIntent(query) LocateIntent|null
        +reduceLocateIntent(intent, event) LocateIntent|null
    }

    %% ========== 跨层契约类型 ==========
    class ListDensityMode {
        <<类型 T01>>
        compact | standard | loose
    }
    class PrefsDataV2 {
        <<类型 T04/T05>>
        +number version
        +string[] pins
        +string[] recent
        +Record~string,string~ tagColors
        +string[] queries
    }
    class RenameRefsResult {
        <<类型 T10>>
        +number successCount
        +number failCount
        +Array issues
    }
    class HitParagraph {
        <<类型 T07>>
        +number index
        +number startLine
        +number endLine
        +string excerpt
        +Array excerptMarks
        +number hitCount
        +number cumulativeBefore
    }
    class TodoGroups {
        <<类型 T02>>
        +TodoItem[] pending
        +TodoItem[] done
    }
    class TodoItem2 {
        <<类型 零改动>>
        +string noteId
        +string text
        +boolean checked
        +number indentLevel
        +number orderIndex
    }

    %% ========== core 服务 ==========
    class NoteServiceRef {
        <<core 既有 零改动>>
        +readWithMtime(id) NoteWithMtime
        +update(id, patch, mtimeMs) Promise~Note~
    }
    class RenameRefsService {
        <<服务 core T10>>
        -NoteService notes
        -boolean busy
        +rewrite(payload) Promise~RenameRefsResult~
    }
    class PrefsServiceV2 {
        <<服务 core 改 T04/T05>>
        +load() Promise~void~
        +setTagColor(tag, colorKey) Promise~PrefsData~
        +recordQuery(q, clear) Promise~PrefsData~
    }
    class TagGovernanceServiceReuse {
        <<服务 core 零改动 T09 复用>>
        +rename(payload) Promise~TagGovernResult~
    }

    %% ========== MCP ==========
    class McpTools {
        <<mcp T09>>
        +list_todos handler
        +rename_tag handler
    }

    %% ========== 组件 ==========
    class TagColorPicker {
        <<组件 T04>>
        +tag string
        +colorKey string|null
    }
    class QuickCaptureOverlay {
        <<组件 T08>>
        +input string（本地态）
    }
    class HitPreviewPanel {
        <<组件 T07>>
        +paragraphs HitParagraph[]
        +query string
    }
    class RenameConfirmDialog {
        <<组件 T10>>
        +state confirming|running|result
        +duplicateTitle boolean
    }

    %% ========== store 增量切片 ==========
    class AppStateSlice {
        <<store.ts 增量字段>>
        +ListDensityMode config.list.density
        +boolean showCompletedTodos
        +Record~string,string~ tagColors
        +string|null tagColorPickerTag
        +string[] recentQueries
        +boolean hitsOpen
        +string[] hitPreviewShownIds
        +boolean captureOverlayOpen
        +object renameConfirm
        +boolean renameRefsRunning
        +RenameRefsResult renameRefsResult
    }

    WikiRefsModule ..> RenameRefsResult : 形态镜像
    TodoExtractModule ..> TodoGroups : 产出
    TodoGroups o-- TodoItem2 : 分组
    HitPreviewModule ..> HitParagraph : 产出
    RenameRefsService o-- WikiRefsModule : rewriteWikiTitleRefs
    RenameRefsService ..> RenameRefsResult : 产出
    RenameRefsService o-- NoteServiceRef : readWithMtime/update
    PrefsServiceV2 o-- QueryHistoryModule : recordQuery
    PrefsServiceV2 ..> PrefsDataV2 : 读写
    TagGovernanceServiceReuse ..> McpTools : rename_tag 委托
    TodoExtractModule ..> McpTools : list_todos 提取
    HitPreviewPanel ..> HitParagraph : 渲染
    HitPreviewModule ..> LocateIntentModule : cumulativeBefore → targetHitIndex
    QuickCaptureOverlay ..> QuickCaptureModule : captureLine
    TagColorPicker ..> PrefsDataV2 : tagColors
    RenameConfirmDialog ..> RenameRefsResult : 结果面板
    AppStateSlice ..> PrefsDataV2 : tagColors/queries 切片
```

关键接口补充说明：

- `scanWikiTitleRefs(notes, oldTitle): string[]`——去重、保 notes 序、含被改名笔记自身（D1）；渲染层内存全量扫描零 IPC。
- `rewriteWikiTitleRefs(body, oldTitle, newTitle): { body, replaced }`——replaced=0 → 调用方计 skip；整段替换（`[[旧]]`/`[[旧|别名]]` → `[[新]]`，别名丢弃 UNCLEAR-2）。
- `RenameRefsService.rewrite({ ids, oldTitle, newTitle })`——busy 锁 + 校验（空/相同 ValidationError 中文）+ 串行 + mtime 乐观锁 + issues 简体中文不中断；构造注入 `(notes)` 单参（FrontmatterCodec 不需要——只改 body 不触标签规范化）。
- `PrefsService.load()` v2 迁移链：损坏/非对象 → quarantine（不变）；version===1 → 读齐迁移 + 立即回写；version===2 → 字段级 normalize；其余 → quarantine（不变）。`setTagColor(tag, colorKey|null)` / `recordQuery(q?, clear?)` 均 enqueue 串行 + 原子写 + 返回 PrefsData 全量。
- `splitHitParagraphs(body, query): HitParagraph[]`——无命中段不入列；cumulativeBefore 为点击定位 targetHitIndex 单一来源。
- `LocateIntent.targetHitIndex?: number`——只增可选字段；undefined → 滚动首个命中（既有行为零回归）。
- `groupTodosByCompletion(todos): { pending, done }`——稳定分区（组内保序）；计数徽标 = pending.length（现状口径零回归）。
- `captureLine(now, text)`——localTimeLabel 单一来源（HH:mm 本地时区）；text trim 空 → null。
- store 增量字段全部沿用既有惯例：布尔浮层/会话态字段不落盘（viewTrash/tagManageOpen 先例注释登记）；renameConfirm 为对象切片（unsavedPendingIntent 同构）；执行锁布尔（tagGovernRunning/backupRunning 先例）。
- MCP ToolContext 扩展：`tagGovernance: TagGovernanceService`（必选装配——bin.ts 与测试夹具同供）；list_todos/rename_tag handler 经 guard 包裹（CoreError → isError 中文信封既有）。

---

### 4. 程序调用流程

> 关键特性时序（任务指令下限三条 + 增补一条）：①C43 批量改写链路 ②C46 prefs v2 迁移链路 ③C44 追加写链路 ④C49 MCP 双工具链路。其余特性（T01 密度/T02 待办分组/T03 文件夹路径/T05 搜索历史/T06 点击创建/T07 命中预览）为单组件/单动作/既有链路直达，以 §7 完成判定与隔离手工覆盖（C45 点击创建编排与 openDailyNote 同构、C48 定位复用 C37/C38 既有链路，均无新时序面）。

**时序一：C43 重命名引用同步（doSave 检测 → 确认框 → 标题先存 → 串行改写 → 结果面板）**

```mermaid
sequenceDiagram
    participant U as 用户
    participant ME as MarkdownEditor
    participant S as store
    participant DLG as RenameConfirmDialog
    participant IPC as ipc(note:rewriteRefs)
    participant RRS as RenameRefsService(core)
    participant NS as NoteService
    participant H as HistoryService(钩子)

    U->>ME: 改标题「工作笔记」→「工作」，Ctrl+S/保存
    ME->>S: doSave 检测：title.trim() ≠ editorBaseline.title.trim()
    ME->>S: scanWikiTitleRefs(store.notes, 旧标题)——内存全量零 IPC（围栏/行内代码/![[ 排除；精确+别名）
    alt 引用数 = 0
        ME->>S: 现状 commitDraft 直通（零弹窗零回归——纯标题保存，body 未变 → 去重②天然零快照）
    else 引用数 > 0（含自身）
        ME->>DLG: renameConfirm={oldTitle,newTitle,refIds,duplicateTitle}（不保存、留编辑态；overlayOpen+层序生效）
        U->>DLG: 「同步更新引用」
        DLG->>S: confirmRenameWithRefs()（renameRefsRunning=true 任务锁，Esc 不关）
        S->>S: ① commitDraft(editorDraft)——标题先存（失败 → 解锁中止，不触碰任何引用笔记，错误已落状态栏）
        S->>IPC: ② kb.noteRewriteRefs({ ids: refIds, oldTitle, newTitle })
        IPC->>RRS: rewrite（busy 锁 + 校验）
        loop 串行逐篇（runSerial 纪律同款）
            RRS->>NS: readWithMtime(id) → fresh 态
            RRS->>RRS: rewriteWikiTitleRefs(fresh.body, old, new)（replaced=0 → skip 不计 fail）
            RRS->>NS: update(id, {...fresh, body: rewritten}, mtime)——只改 body（标题已先存）
            NS->>H: onBeforeOverwrite——body 有变 → 自动快照合法触发（可还原；非 C40 零快照方向）
            NS-->>RRS: ConflictError 等 → 计 issues 中文不中断
        end
        RRS-->>DLG: RenameRefsResult → 结果面板「引用更新完成：成功 {n} 篇 · 失败 {m} 篇」+ 逐条原因
        DLG->>S: refreshNotes（watcher 亦触发双保险）
        Note over U,DLG: 「仅改标题」= 现状 commitDraft（零快照）；「取消」/Esc = 关框留编辑态零写入；<br/>思源：title/body ∈ 指纹 → 「本地改动」重推（既有语义）；非目标笔记字节 hash 不变
    end
```

**时序二：C46 prefs v2 迁移（load 三分支：v1 读齐回写 / v2 读齐 / 损坏隔离）**

```mermaid
sequenceDiagram
    participant APP as 应用启动(main)
    participant PS as PrefsService.load()
    participant FS as 磁盘 .kbmeta/prefs.json
    participant S as store(refreshNotes 联动)

    APP->>PS: load()
    PS->>FS: readFile prefs.json
    alt 缺失（ENOENT）
        PS->>PS: 空态 v2（version:2, pins/recent [], tagColors {}）
    else JSON 解析失败 / 顶层非对象
        PS->>FS: quarantine → *.corrupt-时间戳（既有纪律不变）
        PS->>PS: 静默降级空态 v2
    else version === 1（迁移分支——quarantine 不得误伤）
        PS->>PS: pins/recent = toStringArray 原样读入；tagColors = {}（零丢失）
        PS->>PS: 内存置 v2
        PS->>FS: 立即 save() 回写 v2（best-effort：失败不阻断，下次写操作自然落盘）
    else version === 2
        PS->>PS: 字段级 normalize：pins/recent toStringArray；tagColors 键值校验（非法色键剔除）；queries（T05）补默认 []
    else 其余版本（0/3/99/缺失字段）
        PS->>FS: quarantine → *.corrupt-时间戳（真未知版本——不变）
        PS->>PS: 静默降级空态 v2
    end
    S->>PS: get()（refreshNotes prefsGet 联动搭车）
    PS-->>S: { pins, recent, tagColors(, queries) } → store 切片（pinnedIds/recentIds/tagColors/recentQueries）
    Note over PS,S: 后续 setTagColor/recordQuery 均 enqueue 串行 + 原子写 v2；剪枝/置顶语义零改动；<br/>笔记 .md / 思源指纹 / 同步记录零触碰（颜色不进笔记不进指纹）
```

**时序三：C44 快速收集（mod+j → 浮层 → Enter 捕获 → 定位/创建 → 追加写 → 失败保输入）**

```mermaid
sequenceDiagram
    participant U as 用户
    participant A as App(keydown)
    participant R as ShortcutRegistry
    participant S as store
    participant OVL as QuickCaptureOverlay
    participant KB as kb(note:create/update/readNote)
    participant W as watcher(300ms)

    U->>A: Ctrl/Cmd+J
    A->>R: match(mod+j) → capture.open run
    R->>S: openCaptureOverlay()（已开 no-op）
    S-->>OVL: captureOverlayOpen=true 挂载（autofocus；不入 overlayOpen——非模态）
    U->>OVL: 输入碎片「报销口径待确认」+ Enter
    OVL->>S: captureFragment(text)
    S->>S: captureLine(new Date(), text)——localTimeLabel HH:mm；trim 空 → no-op
    S->>S: pickDailyNote(store.notes, '收件箱')——精确匹配/多篇取最新（C41 口径复用）
    alt 未命中（首次）
        S->>KB: note:create（title=收件箱、type=note、body=line 直接携带——D4 单写口径）
    else 命中（幂等追加）
        S->>KB: readNote(id) → fresh body + mtimeMs
        S->>S: appendCaptureLine(body, line)——尾空行归一 + '\n' 拼接
        S->>KB: note:update(id, {...fresh, body}, mtimeMs)——mtime 乐观锁
    end
    alt 成功
        S->>S: refreshNotes + statusMessage「已收集」→ return true
        S-->>OVL: 清空输入保持焦点（连续捕获，浮层不关）
        KB->>W: 写 notes/ → watcher 刷新 → 列表/搜索/索引实时一致；收件箱推送思源按「新增」/「本地改动」（既有语义）
    else 失败（Conflict/NotFound 等——MCP/watcher 并发写收件箱）
        S->>S: statusMessage 错误（简体中文——ConflictError 中文既有）→ return false
        S-->>OVL: **输入内容保留**（失败不丢输入红线，可重试）
    end
    U->>A: Esc
    A->>S: closeTopLayer → captureOverlay 层 → 关闭（禁自建 window 监听约定）
    Note over S,OVL: 全程不触 selectNote/编辑态（后台追加）；普通 `- ` 行不污染待办视图；零新增目录零新增写路径
```

**时序四：C49 MCP 双工具（独立进程装配 → list_todos 只读 / rename_tag 写）**

```mermaid
sequenceDiagram
    participant AG as 外部 Agent(MCP 客户端)
    participant BIN as dist-mcp/bin.js
    participant SRV as McpServer
    participant TR as tools-read(list_todos)
    participant TW as tools-write(rename_tag)
    participant TGS as TagGovernanceService
    participant NS as NoteService

    BIN->>BIN: 装配 vault/notes(钩子链同桌面)/search/tags/syncStore<br/>+ «新» TagGovernanceService(notes, FrontmatterCodec)
    BIN->>SRV: new McpServer({ ..., tagGovernance })（ToolContext 扩展）
    AG->>SRV: list_todos({ type?, tag? })
    SRV->>TR: handler（guard 包裹）
    TR->>NS: listAll()——活跃区含完整 body（回收站天然不含）
    TR->>TR: type/tag 过滤 → extractTodos 逐篇（shared/todo-extract——迁移后可达）→ !checked（P0 仅未完成）
    TR-->>AG: { total, todos: [{noteId,noteTitle,text,checked,indentLevel,orderIndex}] }（零写入）
    AG->>SRV: rename_tag({ from, to })
    SRV->>TW: handler（guard 包裹）
    TW->>TGS: rename({ source: from, target: to })——to 已存在自动转合并（C40 既有行为）
    Note over TGS: busy 锁（进程内）；跨进程并发由 mtime 乐观锁兜底（D5/UNCLEAR-12）
    loop 串行逐篇（与桌面 tag:rename 同纪律）
        TGS->>NS: readWithMtime → computeNextTags → update（body=fresh.body → 去重② → 零快照噪音）
        NS-->>TGS: ConflictError 等 → issues 中文不中断
    end
    TGS-->>AG: TagGovernResult { successCount, failCount, issues }
    Note over AG,NS: 桌面侧 watcher 实时一致；受影响笔记思源按「本地改动」重推；工具总数 9→11；Token 保密扫描覆盖新工具
```

---

### 5. Anything UNCLEAR（含所做假设与默认口径）

以下各条均已按「最贴近 PRD 裁定 + 最小实现」做出假设并落入上文设计；主理人若推翻任一条，改动面已在条目内注明（批次 1 §5 同款格式）。

1. **C43 自引用计数与「另有 {n} 篇」文案**：扫描集含被改名笔记自身（自身 body 的 `[[旧标题]]` 同为合法引用，改写同批执行）；确认框计数 n = 扫描集大小，自引用在场时「另有」计数含本篇（文案定稿逐字优先）。假设：自链旧标题为边缘场景可接受。若要求排除自身计数：scanWikiTitleRefs 增 excludeId 参数一处（但改写集仍须含自身——计数与改写集分离，两处口径需同步说明）。
2. **C43 别名改写丢弃别名**：`[[旧标题|别名]]` → `[[新标题]]`（别名不保留——PRD 执行语义字面「→ [[新标题]]」；且 C01 别名语法本就不解析、渲染保留字面，改写为纯链接反而使该引用恢复可解析）。假设：可接受。若要求保留别名改写为 `[[新标题|别名]]`：rewriteWikiTitleRefs 替换段一处改定（渲染仍字面——收益有限）。
3. **C43 纯函数落位 shared/wiki-refs.ts**（PRD 字面 `src/renderer/lib/`）：改写纯函数为 core 服务消费，core 不得反向 import renderer 为硬约定；扫描与改写分落两层将产生围栏/掩码/匹配口径双实现（漂移风险）。假设：shared/ 落位可接受（C49 todo-extract 迁移同方向 + shared 纯助手先例）。若坚持 PRD 字面：wiki-refs.ts 迁 renderer/lib + core 侧复制改写口径（双实现，不推荐）。
4. **C44 首次捕获创建直接携带首行**（PRD 字面「新建 body=空 再追加」两步）：单写结果字节等价 + 避免空态自动快照噪音（先建空再 update 会落一条空 body 版本快照）。假设：语义等价可接受。若严格两步：store 动作拆两次 IPC 一处改定（空态快照噪音随之而来）。
5. **C44 捕获成功清空输入**：PRD 明示失败保留输入，未明示成功分支；清空 = flomo 连续捕获心智（敲一条即待下一条）。假设：可接受。若要求成功后保留文本：QuickCaptureOverlay 去除清空一处（但连续捕获体验受损）。
6. **C44 「打开收件箱」未命中不代建**：状态栏提示「还没有收件箱笔记…」（创建职责归捕获动作，避免空收件箱噪音；PRD P1 未指明未命中行为）。假设：提示口径可接受。若要求代建空笔记：openInboxNote 增 createNote 分支一处。
7. **C47 历史写入时机 = 防抖搜索执行时机**（PRD「同源，S2 核对」核对结论）：输入停顿 >300ms 的中间态（碎片前缀）会入历史——受上限 10 + 去重 + 「清除记录」三重约束。假设：可接受（正常语速输入间隔 <300ms 仅终态入列）。若改 Enter 显式提交：SearchBar onKeyDown Enter 增记录调用一处（但 Enter 现无提交语义——需同步定义 Enter 行为，改动面上升）。
8. **C47 pushQuery 落位 shared/query-history.ts**（PRD 字面 `src/renderer/lib/`）：唯一消费方为 core PrefsService（服务端强制口径），core 不得反向 import renderer；渲染层 UI 仅消费 IPC 返回的更新数组。假设：shared/ 落位可接受（template-name/video-note 先例）。若坚持字面：纯函数迁 renderer/lib + core 复制 6 行逻辑（双实现）。
9. **C48 targetHitIndex 全局索引口径漂移**：DOM 高亮序列含代码围栏可见文本命中（C37 渲染层口径），body 分段口径排除围栏——查询命中围栏内文本时，段落累计索引与 DOM span 序列可能错位（clamp 就近兜底：多数场景零错位——围栏内命中查询词本身低频）。假设：可接受。若要求精确对齐：改段落元素锚点方案（rehype 块级锚点扩展 + DOM 映射，改动面 M 级）。
10. **C48 摘录展示原文**：excerpt 为段内源文本原样切片（markdown 语法字符如 `**` 不剥离——忠实口径，与 todo text 原样保留反引号同款取向）。假设：个人库摘录场景语法字符占比低可接受。若要求剥离：excerpt 生成接 extractPreviewText 同款剥离管线一处改定（但命中区间偏移映射须同步重算）。
11. **C46 色板八色具体色值为设计建议**：--tag-color-* 浅色八枚 + 暗色八枚为建议值（色相环克制取八、与主色青绿拉开）；S4 须明暗双底对比度走查（≥3:1）与「清新高级」基调微调。假设：键名（red/orange/amber/green/sky/indigo/violet/pink）为稳定标识不随色值微调变化（prefs 存键不存值——色值可安全调校）。
12. **C49 跨进程锁边界**：MCP 进程与桌面主进程的 TagGovernanceService/RenameRefsService busy 锁各自独立（两进程内存不共享）——跨进程并发治理靠 mtime 乐观锁保数据一致（ConflictError → issues 简体中文）。假设：单人工具规模可接受。若要求跨进程互斥：文件锁或经应用主进程代理（改动面 L 级且引入 IPC 协调，不推荐）。
13. **C52 双频道 vs 单一 note:fileAction**：定夺双频道 note:reveal/note:copyPath（PRD 给两案 S2 定夺）——`<域>:<动作>` 一动作一频道惯例（tag:rename/merge、prefs:togglePin/recordRecent 同款），动作语义分频道更贴既有命名族。假设：可接受。若改单一频道带 action 参数：频道常量 + handle 分支 + 契约断言三处改定。
14. **C47 清除记录通道形态**：recordQuery 载荷扩展 `clear?: boolean` 一频道两态（频道克制）vs 独立 prefs:clearQueries。假设：前者可接受。若改独立频道：频道常量 + handle + 契约断言三处改定。
15. **C50 compact/loose 具体步长为设计建议**：compact 行距 --space-sm(6px) + 摘要行隐藏、loose --space-2xl(14px)；standard 零规则零回归。假设：S4 像素级走查可微调（token 引用不变，仅 token 档位选择）。
16. **C45 既有「未解析保留字面」断言受控更新**：transformWikiLinks「保留字面」契约升级为「保留字面 + 未解析样式」为 PRD 明示有意增量——wiki-links.test.ts 相关旧断言按新契约更新（本批三处既有断言受控修改例外之一；可解析/歧义/围栏/`![[` 断言零改动）。假设：无。若主理人要求旧断言字面保留：与新契约矛盾，不可能成立（此条为登记非选项）。
17. **字符图标与视觉裁量**（C51「☑」/C44 浮层定位坐标/C52 按钮图标形态/C46 色点尺寸 ≤8px 与浮卡网格排布/C48「◎」图标）：零资源原则下的视觉裁量，S4 实施可在同族字符与既有 token 内微调（批次 3 UNCLEAR-14/批次 4 UNCLEAR-10/批次 1 UNCLEAR-14 先例）。

---

## Part B：任务分解

### 6. 依赖包清单

```
（无新增——package.json dependencies / devDependencies 零变化）

复用既有能力：
- React 18 + useSyncExternalStore：store 与组件（既有，不引状态管理库）
- react-markdown 9 + remark-gfm + rehype-raw 既有渲染管线：正文渲染零改动（C45 为预处理层合成标记链接 + 既有 a 组件拦截，零插件改动）
- Electron 33 既有能力：shell.showItemInFolder（C52 reveal，BulkReveal shell.openPath 同族）/ clipboard（C52 copyPath，主进程）/ contextBridge 白名单
- 既有 IPC 通道：note:create（C44/C45 复用）/ note:update（C43/C44 经 NoteService）/ config:set（C50 密度即存）/ prefs 族（C46/C47 字段演进）
- templates.ts localTimeLabel（C44 HH:mm 单一来源）/ daily-note.ts pickDailyNote（C44/C45 精确匹配口径复用）/ viewer-find.ts（C48 口径镜像）
- Node fs / crypto：core 服务经 NoteService 公共路径（零直接 IO）
- vitest：全量测试（node 环境默认收集 src/**/*.test.ts，基线 54 文件 1087 例已核实）
- TypeScript（tsc --noEmit）：typecheck 门槛

手写/零依赖替代方案（零依赖原则）：
- 引用扫描/改写：行扫描状态机 + 反引号掩码手写（wiki-links/headings/todo-extract 口径先例），不引 remark AST 面
- 命中分段/摘录：行扫描分段手写（headings.ts 口径资产镜像），不引块级解析库
- 色板/浮层/确认框：既有 token 体系 + modal/浮卡家族 CSS + React 条件渲染，不引 UI 库/取色库
- 搜索历史维护：pushQuery 手写纯函数，不引存储库；剪贴板/目录定位 = Electron 既有 API，不引 node 原生绑定
- MCP 工具：既有 @modelcontextprotocol/sdk 注册面扩展（既有依赖非新增），不引新传输/权限库
```

### 7. 任务列表（按依赖排序，共 10 个 = 10 个迭代 = 10 次提交 · 用户裁定突破 5 任务上限）

| Task ID | 名称 | 迭代（特性） | 文件数 | Dependencies | Priority | 预估规模 |
|---------|------|:--:|:--:|--------------|----------|------|
| T01 | C50 列表密度切换：list.density 字段 + 设置页三态行 + data-density CSS 驱动 | 1 | 9 | 无 | P2 | S（~200 行增量） |
| T02 | C51 待办显示已完成：分组纯函数 + 会话态开关 + 分组渲染 + 空态口径 | 2 | 7 | 无 | P2 | S（~220 行增量） |
| T03 | C52 在文件夹中显示与复制路径：IPC 2 频道 + shell/clipboard + 双入口 | 3 | 8 | 无 | P2 | S（~230 行增量） |
| T04 | C46 标签颜色：prefs v2 迁移（红线）+ 八色 token 色板 + 侧栏色点/色板浮卡 | 4 | 14 | 无 | P1 | M（~420 行增量） |
| T05 | C47 搜索历史：queries 字段 + pushQuery 纯函数 + recordQuery + 最近搜索下拉 | 5 | 13 | **T04**（同 v2 结构） | P1 | S-M（~300 行增量） |
| T06 | C45 未解析双链点击创建：合成标记 + a 拦截 + 复检创建编排 + token 样式 | 6 | 6 | 无 | P1 | M（~330 行增量） |
| T07 | C48 命中段落预览：分段纯函数 + HitPreviewPanel + targetHitIndex 定位 + 联动 | 7 | 10 | 无（软依赖 C37/C38 既有机制——零改动复用） | P1 | M（~450 行增量） |
| T08 | C44 快速收集：追加纯函数 + 输入浮层 + 幂等捕获编排 + mod+j + 层序 | 8 | 9 | 无 | P0 | M（~400 行增量） |
| T09 | C49 MCP 扩展：todo-extract 迁 shared/ + list_todos + rename_tag + 契约测试 | 9 | 9 | **T02**（分组纯函数连带迁移）；C40 服务零改动复用 | P1 | M（~400 行增量） |
| T10 | C43 重命名引用同步：wiki-refs 纯函数 + RenameRefsService + doSave 检测 + 确认框（OQ1 已批准） | 10 | 15 | 无（C40 纪律复用；置末预留兜底验证） | P0 | M-L（~600 行增量） |

> 文件数按 §2 清单归属迭代统计（跨迭代修改文件按各迭代分别计入，合计与 §2 去重总数有交叉，以清单为准）。硬依赖仅两条：**T04 → T05**（prefs v2 迁移模式先行——同文件字段演进一次迁移到位，PRD 明示）与 **T02 → T09**（todo-extract 迁移携带 T02 分组纯函数，迭代顺序保证）；其余任务零代码依赖（对基线为惯例复用）。共享追加面（global.css 各迭代独立块、store.ts 各迭代独立字段区、commands.ts 各迭代追加动作、shortcut-table.ts 四次层序/命令增量、shortcuts.test.ts 四次增量、ipc-contract.test.ts 四次增量）均为纯追加式共存，提交顺序串行（迭代顺序）即无冲突。每任务文件数均 ≥3（最小 T06 = 6）。无「项目基础设施」任务——零新增依赖、配置/prefs 演进分别归入 T01/T04 特性任务（批次 1–4 先例同款）。用户裁定 10 任务突破技能默认 5 任务上限，以裁定为准。

**T01 · C50 列表密度切换（迭代 1 · 基础/低风险项，建立「list 段第二字段」模式）**

- 新增：无；修改：`src/shared/types.ts`（ListDensityMode + ListConfig.density）、`src/main/config-store.ts`（normalizeConfig density）、`src/main/index.ts`（defaultConfig）、`src/main/__tests__/config-store.test.ts`（增量）、`src/renderer/state/store.ts`（setListDensity）、`src/renderer/components/SettingsDialog.tsx`（外观分区「列表密度」三态行）、`src/renderer/components/ItemList.tsx`（四形态 + 加载态 data-density）、`src/renderer/styles/global.css`（密度覆盖块）
- 目标：紧凑/标准/宽松三档即存即效；compact 行距收紧 + 摘要行隐藏、loose 放宽、standard = v0.12.0 像素级零回归；字号不变；四形态列表与待办视图口径统一。
- 涉及文件清单：见上（8 个修改文件，零新增——本任务无新文件）。
- 关键接口/状态：`ListDensityMode` 类型；`setListDensity(mode)` store 动作（setListSort 同构）；`data-density` 属性 + `.item-list[data-density=...]` CSS 块（全 var 引用）。
- 验收标准（可测口径）：config-store 单测——旧配置无 density 补默认 'standard'/非法回落/patch 合并不丢 sort/未知键保留；typecheck + 全量测试绿；隔离手工——默认档截图对照 v0.12.0 一致、三档即时生效重启记忆、四形态+待办统一、字号不变、深色走查。
- 测试策略：config 层全可单测；控件/密度 CSS 观感为 DOM 层豁免（隔离手工 + 截图对照）。
- 预估规模：S（~200 行增量）。

**T02 · C51 待办显示已完成（迭代 2）**

- 新增：无；修改：`src/renderer/lib/todo-extract.ts`（groupTodosByCompletion 增补）、`src/renderer/lib/__tests__/todo-extract.test.ts`（增量）、`src/renderer/state/store.ts`（showCompletedTodos + toggle + 退出点重置）、`src/renderer/components/Sidebar.tsx`（标签项退出点重置）、`src/renderer/lib/commands.ts`（四处退出点重置）、`src/renderer/components/SearchBar.tsx`（doSearch 退出点重置）、`src/renderer/components/ItemList.tsx`（头部开关 + 分组渲染 + ☑/删除线/弱化色 + 空态口径）、`src/renderer/styles/global.css`（--todo-done token + 完成行样式）
- 目标：待办头部「显示已完成」开关（会话态）；开启后未完成组前 + 已完成组后（组内沿用 collectTodos 输出序）；计数徽标维持未完成口径；空态口径扩展；完成项点击同走 openNoteAndLocate。
- 关键接口/状态：`groupTodosByCompletion(todos): { pending, done }` 稳定分区纯函数；store `showCompletedTodos` + `toggleShowCompletedTodos` + 8 处退出点重置（toggleTodoView/Sidebar 三/commands 四/SearchBar 一）；`--todo-done` 弱化色 token（分区 + 暗色 + COLOR_TOKENS）。
- 验收标准（可测口径）：分组纯函数单测（前/后/组内序/空组/全完成）；开关状态机 node 直测（toggle/退出重置——store 可测面先例）；tokens.test 名单增量通过；typecheck + 全量测试绿；隔离手工——删除线展示排后/徽标不变/全完成+开启不显空态/两者皆空现状空态/完成项定位正常/watcher 实时重算/零写文件。
- 测试策略：分组纯函数与 store 状态机全可单测；行样式为 DOM 豁免。
- 预估规模：S（~220 行增量）。

**T03 · C52 在文件夹中显示与复制路径（迭代 3）**

- 新增：无；修改：`src/shared/ipc.ts`（2 频道 + KbApi）、`src/preload/index.ts`（2 方法）、`src/main/ipc-handlers.ts`（2 handle + clipboard import + shell.showItemInFolder）、`src/shared/__tests__/ipc-contract.test.ts`（显式断言增量）、`src/renderer/api/kb.ts`（2 包装）、`src/renderer/state/store.ts`（revealNoteFile/copyNotePath）、`src/renderer/components/ViewerEditor.tsx`（操作行两按钮）、`src/renderer/lib/commands.ts`（note.reveal/note.copyPath）
- 目标：阅读区两按钮 + 面板两动作；reveal = 资源管理器选中高亮；copyPath = 绝对路径入剪贴板；错误简体中文；回收站视图无入口（天然不可达）；无选中置灰口径。
- 关键接口/状态：IPC `note:reveal`/`note:copyPath`（载荷 = id 字符串直传——note:delete 同构）；主进程 notes.read(id) 取 absolutePath（NotFound 中文信封既有）；shell.showItemInFolder / clipboard.writeText；store 动作 selected 守卫 + run 包裹。
- 验收标准（可测口径）：ipc-contract 2 频道断言；动作表增量单测（27→29 口径——本批终态 31 含 T08 两动作）；typecheck + 全量测试绿；隔离手工——资源管理器选中高亮/粘贴核验绝对路径/错误路径状态栏简体中文/回收站无入口/无选中置灰/笔记内容零触碰。
- 测试策略：契约层可单测；shell/剪贴板系统交互为 DOM 豁免（隔离手工）。
- 预估规模：S（~230 行增量）。

**T04 · C46 标签颜色（迭代 4 · prefs v2 迁移地基——红线级）**

- 新增：`src/renderer/components/TagColorPicker.tsx`；修改：`src/shared/constants.ts`（PREFS_VERSION=2 + TAG_COLOR_KEYS）、`src/shared/types.ts`（PrefsData.tagColors）、`src/shared/ipc.ts`（prefs:setTagColor + KbApi + 载荷）、`src/core/prefs-service.ts`（load 迁移链 + normalizeTagColors + setTagColor）、`src/core/__tests__/prefs-service.test.ts`（迁移用例 + 形状受控联动）、`src/shared/__tests__/ipc-contract.test.ts`（增量）、`src/preload/index.ts`、`src/main/ipc-handlers.ts`、`src/renderer/api/kb.ts`、`src/renderer/state/store.ts`（tagColors 切片 + setTagColor + refreshNotes 联动）、`src/renderer/components/Sidebar.tsx`（色点按钮 + 浮卡挂载 + 色点渲染）、`src/renderer/styles/global.css`（八枚分区 + 暗色 + 色点/浮卡）、`src/renderer/styles/__tests__/tokens.test.ts`（COLOR_TOKENS += 八键）、`src/renderer/lib/shortcut-table.ts`（tagColorPicker 层 + 头注序表）
- 目标：v1 文件读齐迁移零丢失（pins/recent 原样 + 立即回写 v2）；quarantine 仅真损坏/未知版本；八色 token 色板（无自由取色）；侧栏悬停色点 → 浮卡点选即生效；笔记 .md 零触碰；颜色不进指纹/同步。
- 关键接口/状态：PREFS_VERSION 1→2；PrefsData += tagColors: Record<string,string>；TAG_COLOR_KEYS 八键常量；PrefsService.setTagColor(tag, colorKey|null)；store tagColors 切片 + tagColorPickerTag 会话态；closeTopLayer tagColorPicker 层（advancedFilter 后，不入 overlayOpen）。
- 验收标准（可测口径）：迁移单测——v1 读齐零丢失 + 回写 v2 + 零 corrupt 产生、v2 缺字段补默认、非法色键剔除、PREFS_VERSION+999 隔离不变、setTagColor 校验；色键校验/映射纯逻辑单测；tokens.test 名单更新通过；typecheck + 全量测试绿；隔离手工——**真实 v1 prefs 样本升级走查置顶/最近完好（红线级）**、点色即显重启记忆、无颜色清除、笔记 .md 零触碰、思源不受影响、暗色对比度走查。
- 测试策略：迁移/校验/映射全可单测（本任务可测面核心）；浮卡交互为 DOM 豁免。
- 预估规模：M（~420 行增量）。

**T05 · C47 搜索历史（最近搜索词）（迭代 5 · 依赖 T04 同 v2 结构）**

- 新增：`src/shared/query-history.ts`、`src/shared/__tests__/query-history.test.ts`；修改：`src/shared/constants.ts`（QUERY_HISTORY_MAX）、`src/shared/types.ts`（PrefsData.queries）、`src/shared/ipc.ts`（prefs:recordQuery + KbApi + 载荷含 clear 可选）、`src/core/prefs-service.ts`（queries normalize + recordQuery）、`src/core/__tests__/prefs-service.test.ts`（增量 + 形状联动）、`src/shared/__tests__/ipc-contract.test.ts`（增量）、`src/preload/index.ts`、`src/main/ipc-handlers.ts`、`src/renderer/api/kb.ts`、`src/renderer/state/store.ts`（recentQueries 切片 + refreshNotes 联动）、`src/renderer/components/SearchBar.tsx`（最近搜索下拉 + 清除记录 + doSearch recordQuery 接线）、`src/renderer/styles/global.css`（下拉样式）
- 目标：搜索执行即记录（trim 非空）；上限 10 去重新入置顶最近在前；聚焦空查询展示「最近搜索」下拉（点击/↑↓+Enter 重搜走 doSearch 既有路径；「清除记录」无确认框 + 状态栏「已清除搜索记录」）；Esc 组件级关下拉；空查询不写入；重启记忆。
- 关键接口/状态：pushQuery(history, q) 纯函数（shared）；PrefsData += queries；recordQuery({ query?, clear? })；store recentQueries 切片（refreshNotes prefsGet 搭车）；SearchBar 局部会话态 recentOpen（不入 overlayOpen/closeTopLayer——PRD 明示）。
- 验收标准（可测口径）：pushQuery 单测（去重/上限/trim/空串/不可变）；prefs 单测（v2 缺 queries 补默认/服务端截断/clear 置空）；typecheck + 全量测试绿；隔离手工——搜两次「报销」「季度」空查询聚焦见下拉新在前、点击重搜进入搜索模式、清除记录文案且下拉消失、无历史不展示、Esc 不触顶层序、重启记忆、零写笔记。
- 测试策略：纯函数与 prefs 层全可单测；下拉交互为 DOM 豁免。
- 预估规模：S-M（~300 行增量）。

**T06 · C45 未解析双链点击创建（迭代 6）**

- 新增：无；修改：`src/renderer/lib/wiki-links.ts`（KBUNRESOLVED_SCHEME + transformLine 未解析分支）、`src/renderer/lib/__tests__/wiki-links.test.ts`（六态增量 + 旧断言受控更新）、`src/renderer/components/ViewerEditor.tsx`（a 组件拦截分支 + 未解析 span）、`src/renderer/state/store.ts`（createNoteFromUnresolved）、`src/renderer/styles/global.css`（--wiki-unresolved 分区 + 暗色 + .wiki-link-unresolved）、`src/renderer/styles/__tests__/tokens.test.ts`（COLOR_TOKENS += 一键）
- 目标：未解析且无重名 `[[标题]]` 渲染弱化样式 + 虚线下划线可点击（hover 提示「创建笔记「{标题}」」）；点击复检 → note:create 空正文 → 进编辑态 → 状态栏「已创建笔记」；同名（含竞态新建/歧义）→「同名笔记已存在」不创建；重名/别名/围栏/`![[` 字面不可点击；可解析链接零回归；编辑态零改动。
- 关键接口/状态：KBUNRESOLVED_SCHEME = 'kbunresolved://'；transformLine 未解析分支（合成标记链接）；a 组件第三拦截分支；store 动作（pickDailyNote 同款复检口径——find trim 全等）；--wiki-unresolved token。
- 验收标准（可测口径）：判定六态单测（transformWikiLinks 输出断言）；既有可解析/歧义/围栏/![[ 断言零改动通过；tokens.test 通过；typecheck + 全量测试绿；隔离手工——未解析样式可点击/点击新建进编辑态/双文案/重名不可点击/可解析样式零变化/编辑态 textarea 无交互/新笔记思源「新增」推送核验。
- 测试策略：判定与输出六态全可单测；点击编排 store 层 node 面 + DOM 豁免（复检纯逻辑下沉断言）。
- 预估规模：M（~330 行增量）。

**T07 · C48 搜索命中段落预览列表（迭代 7）**

- 新增：`src/renderer/lib/hit-preview.ts`、`src/renderer/lib/__tests__/hit-preview.test.ts`、`src/renderer/components/HitPreviewPanel.tsx`；修改：`src/renderer/lib/locate-intent.ts`（targetHitIndex 可选）、`src/renderer/state/store.ts`（hitsOpen + hitPreviewShownIds + setViewerPanel 第四成员 + closeHitsPreview + locateHitPreview + selectNote/clearSelection 重置）、`src/renderer/components/ViewerEditor.tsx`（hitParagraphs useMemo + 「◎ 命中」按钮 + 面板挂载 + 自动展开 effect + 滚动目标消费）、`src/renderer/lib/shortcut-table.ts`（hitsPreview 层 + label）、`src/renderer/lib/__tests__/shortcuts.test.ts`（增量）、`src/renderer/styles/global.css`（面板样式）
- 目标：搜索定位打开笔记后阅读区悬浮「命中预览」列出全部命中段落（摘录 + mark 高亮 + 计数）；点击项定位该段首命中；自动展开一次/同笔记再进入不展开；无正文命中不展示；切换笔记/watcher 命中消失收起；与文内搜索栏并存；零写零新增 IPC。
- 关键接口/状态：splitHitParagraphs(body, query) → HitParagraph[]（标题块边界/空行回落/围栏排除/±40 摘录/cumulativeBefore）；LocateIntent.targetHitIndex?（只增可选——既有行为零回归）；hitsOpen（setViewerPanel 第四成员 + selectNote 重置例外口径 D6）；hitPreviewShownIds 会话名单；closeTopLayer hitsPreview 层（inNoteFind 后）。
- 验收标准（可测口径）：分段/摘录纯函数单测（多段/无标题/围栏/空 body/截断口径/hitCount/与 viewer-find 口径一致性断言）；层序断言更新；typecheck + 全量测试绿；隔离手工——多命中词打开浮层摘录计数正确/点击滚动定位高亮/仅标题命中不展示/切换笔记收起/watcher 命中消失收起/再进不自动展开/与文内搜索栏并存/Esc 层序正确/零写文件。
- 测试策略：分段/摘录/口径一致性全可单测；浮层交互与滚动定位时序为 DOM 豁免面。
- 预估规模：M（~450 行增量）。

**T08 · C44 快速收集（碎片收件箱）（迭代 8 · P0 特性）**

- 新增：`src/renderer/lib/quick-capture.ts`、`src/renderer/lib/__tests__/quick-capture.test.ts`、`src/renderer/components/QuickCaptureOverlay.tsx`；修改：`src/renderer/state/store.ts`（captureOverlayOpen + open/close + captureFragment + openInboxNote）、`src/renderer/lib/commands.ts`（note.capture/note.openInbox）、`src/renderer/lib/shortcut-table.ts`（capture.open mod+j + captureOverlay 层 + label）、`src/renderer/App.tsx`（浮层挂载）、`src/renderer/lib/__tests__/shortcuts.test.ts`（增量）、`src/renderer/styles/global.css`（浮层样式）
- 目标：mod+j/面板动作唤起非模态输入浮层；Enter 捕获保持打开连续录入（成功清输入/失败保输入）；Esc 关闭；空内容 no-op；「收件箱」幂等定位（未命中 note:create 直接携带首行）；追加 mtime 乐观锁；状态栏「已收集」；「打开收件箱」P1 动作；碎片普通 `- ` 行不污染待办；零新增目录零新增写路径。
- 关键接口/状态：INBOX_TITLE/captureLine/appendCaptureLine 纯函数（localTimeLabel 单一来源）；captureFragment 返回 boolean（浮层清空/保留分支）；pickDailyNote 复用；capture.open（mod+j 注册表无冲突）；captureOverlay 层序（hitsPreview 后、unsavedChanges 前，不入 overlayOpen）。
- 验收标准（可测口径）：行格式纯函数单测（固定时钟/时区/零填充/跨零点/空文本/行距归一/不污染待办联动断言）；定位与多篇兜底单测（pickDailyNote 复用口径）；幂等断言（多次捕获一篇——store 层 node 面 + 纯函数层钉死）；mod+j 冲突检测单测；typecheck + 全量测试绿；隔离手工——首次捕获新建+追加+「已收集」/连续捕获同篇/既有同名笔记直接追加/并发写冲突（rig 模拟 MCP 写入）错误提示且输入保留/Esc 关浮层/新收件箱思源「新增」/碎片不污染待办。
- 测试策略：纯函数全可单测；浮层交互/并发冲突为 DOM 豁免面（rig 隔离手工模拟）。
- 预估规模：M（~400 行增量）。

**T09 · C49 MCP 工具扩展（第一批）（迭代 9 · 依赖 T02 迁移连带）**

- 迁移：`src/renderer/lib/todo-extract.ts` → `src/shared/todo-extract.ts`、`src/renderer/lib/__tests__/todo-extract.test.ts` → `src/shared/__tests__/todo-extract.test.ts`（git mv；T02 分组纯函数连带）；修改：`src/renderer/components/ItemList.tsx` 与 `src/renderer/components/Sidebar.tsx`（import 改址）、`src/mcp/server.ts`（ToolContext += tagGovernance）、`src/mcp/bin.ts`（TagGovernanceService + FrontmatterCodec 装配）、`src/mcp/tools-read.ts`（list_todos）、`src/mcp/tools-write.ts`（rename_tag）、`src/mcp/__tests__/mcp-tools.test.ts`（工具数 9→11 受控更新 + 新工具用例）
- 目标：todo-extract 两端同源（零行为变更）；list_todos 只读汇总未完成清单项（type/tag 过滤、排除回收站、noteTitle 补全、零写入）；rename_tag 复用 TagGovernanceService（同名转合并、串行 + 乐观锁 + issues 简体中文、纯标签变更零快照噪音）；工具总数 9→11；MCP 纪律不变（独立进程/信封/ensureFresh 口径）。
- 关键接口/状态：ToolContext.tagGovernance（必选装配）；list_todos inputSchema（type/tag zod——list_notes 先例）；rename_tag inputSchema（from/to min(1)）；shared/todo-extract 导出面零改动。
- 验收标准（可测口径）：迁移后既有 todo 测试全绿（同源断言）；list_todos 单测（过滤/排除回收站/字段契约/仅未完成/与桌面视图一致）；rename_tag fixtures 单测（改名/同名转合并/空校验/issues 不中断/零快照断言）；既有 9 工具契约零回归；typecheck + 全量测试绿；隔离手工——独立 MCP 进程（dist-mcp/bin.js 不依赖 Electron）跑通 11 工具清单、list_todos 与桌面待办视图一致、rename_tag 改名 → 桌面侧栏/搜索实时一致、历史零快照噪音、失败逐条简体中文、隔离思源实例「本地改动重推」核验。
- 测试策略：迁移同源断言 + 两工具契约/fixtures 全可单测；独立进程手工跑通为隔离手工面。
- 预估规模：M（~400 行增量）。

**T10 · C43 笔记重命名与引用同步（迭代 10 · 本批唯一批量写库 + 最高关注项置末 · OQ1 已批准）**

- 新增：`src/shared/wiki-refs.ts`、`src/shared/__tests__/wiki-refs.test.ts`、`src/core/rename-refs-service.ts`、`src/core/__tests__/rename-refs-service.test.ts`、`src/renderer/components/RenameConfirmDialog.tsx`；修改：`src/shared/types.ts`（RenameRefsResult）、`src/shared/ipc.ts`（note:rewriteRefs + KbApi + 载荷）、`src/main/ipc-handlers.ts`（bundle.renameRefs 装配 + handle）、`src/core/__tests__/fixtures.ts`（TestEnv 装配）、`src/shared/__tests__/ipc-contract.test.ts`（增量）、`src/preload/index.ts`、`src/renderer/api/kb.ts`、`src/renderer/state/store.ts`（renameConfirm 三字段 + 编排动作）、`src/renderer/components/MarkdownEditor.tsx`（doSave 检测前置分支）、`src/renderer/lib/shortcut-table.ts`（renameConfirm 层 + 头注序表 + label）、`src/renderer/App.tsx`（overlayOpen 17 项 + 挂载）、`src/renderer/lib/__tests__/shortcuts.test.ts`（增量）、`src/renderer/styles/global.css`（确认框样式）
- 目标：标题变更（editorBaseline 口径）触发引用检测；零引用零弹窗零回归；有引用确认框（计数文案定稿 + 重名警示 + P1 清单 + 三按钮 + 任务锁 + 结果面板）；「同步更新引用」= 标题先存（失败中止）→ 串行改写（乐观锁 + issues 不中断）→ 结果反馈；「仅改标题」= 现状零快照；「取消」零写入；被改笔记历史可还原（快照合法触发）；非目标笔记字节不变。
- 关键接口/状态：countWikiTitleRefs/scanWikiTitleRefs/rewriteWikiTitleRefs（shared 纯函数，C01 口径对齐 + 别名含匹配）；RenameRefsService（busy 锁 + RewriteRefsResult）；IPC note:rewriteRefs；store renameConfirm/renameRefsRunning/renameRefsResult + confirmRenameWithRefs/titleOnlyRename；closeTopLayer renameConfirm 层（tagsManage 后）+ overlayOpen 17 项。
- 验收标准（可测口径）：引用提取纯函数单测（`[[旧]]`/`[[旧|别名]]` 命中、内文本 trim、大小写敏感、围栏/行内代码/`![[` 排除、计数、空库、含自身）；编排单测（零引用不弹框——纯函数层、标题保存失败中止、引用失败 issues 不中断、非目标笔记字节不变断言、快照合法触发断言）；层序断言更新；typecheck + 全量测试绿；隔离手工——3 篇引用计数正确/同步更新后 `[[新]]` 可点击解析/结果面板文案/仅改标题断链知情且零快照/取消留编辑态/重名警示条件/历史面板可还原/隔离思源「本地改动重推」+ siyuan-sync.json 结构不变/置顶最近不受影响。
- 测试策略：纯函数 + core 服务 fixtures 全可单测（本批可测面最大任务之一）；确认框/编辑器交互为 DOM 豁免面（本批唯一批量写库 + 触及既有保存流，隔离手工逐项覆盖）。
- 预估规模：M-L（~600 行增量）。

### 8. 共享知识（跨文件约定）

```
分层与依赖方向
- src/shared/ 本批 3 个纯函数模块（wiki-refs/query-history/todo-extract 迁入）：零依赖、零 DOM、零 electron、
  零 store——node 可单测；core 与 renderer/MCP 双端同源消费（core 不得反向 import renderer 为硬约定）
- src/renderer/lib/ 本批 2 个新纯函数模块（hit-preview/quick-capture）：同零依赖约定；quick-capture 允许 import
  templates（localTimeLabel 单一来源）与 daily-note（pickDailyNote 复用）——同层纯函数互引先例（批次 1 daily-note）
- src/core/rename-refs-service.ts 不得 import electron（ipc-contract 显式断言钉死，tag-governance 先例同款）；
  NoteService 经构造注入；数据写路径一律经 NoteService 公共方法，零新写路径纪律（C43/C44/C45 均复用 create/update）
- DOM 操作留组件层；lib 零 DOM 约定不破；Electron 能力（shell/clipboard）只出现在 main 层；preload 只做白名单转发

prefs v2 演进（C46/C47 共享地基，T04 产出 T05 复用）
- PREFS_VERSION = 2（T04 唯一 bump；T05 queries 同版本追加不再 bump）；PrefsData = {version, pins, recent,
  tagColors, queries}——跨进程契约（types.ts），写权限归 PrefsService 独占
- load() 判定链：损坏/非对象 → quarantine + 空态（不变）；version===1 → 读齐迁移（pins/recent 原样 + 新字段
  回落默认）+ 立即 save() 回写 v2（best-effort）；version===2 → 字段级 normalize；其余版本 → quarantine（不变）
- **quarantine 红线**：仅对真损坏/真未知版本生效，v1 读路径必须兼容（误伤 = 用户置顶/最近丢失）；
  字段级 normalize 惯例：数组 toStringArray、tagColors 键值校验（非法色键剔除）、queries 截断
- 落盘纪律沿用：enqueue 串行化 + SafeFs.atomicWrite（tmp+rename）+ recent 剪枝口径零改动；
  字段写入一动作一频道（prefs:setTagColor / prefs:recordQuery——togglePin/recordRecent 同构；recordQuery
  载荷 clear 可选字段一频道两态）；store 切片经 refreshNotes prefsGet 联动搭车（零新增拉取路径）

标签色板与色彩 token（C46/C45/C51 共用纪律）
- TAG_COLOR_KEYS 八键（red/orange/amber/green/sky/indigo/violet/pink）为稳定标识——prefs 存键不存值，
  色值可安全调校；--tag-color-{key} 分区内定义 + [data-theme="dark"] 覆盖分区对应调校 + tokens.test
  COLOR_TOKENS 名单同步（防漏调校名单钉死惯例）；--wiki-unresolved / --todo-done 同款纪律
- 色点仅辅助非唯一信息通道（标签文本恒在——可访问性口径）；「无颜色」= 键删除（非空值哨兵）

链接口径族（C01 资产 + 本批延伸，三特性口径衔接一致）
- 标题匹配单一口径族：trim 后精确、大小写敏感（C01 解析 / C41 pickDailyNote / C43 扫描与重名判定 /
  C44 收件箱定位 / C45 点击复检——五处同款，禁各自拼口径）
- wiki 链接排除口径族：代码围栏（FENCE_RE 状态机）/ 行内代码（反引号掩码）/ `![[` 嵌入块 / 别名 `|`
  ——C43 扫描改写与 C01 提取对齐但**别名处理不同**（C01 提取侧别名不提取；C43 匹配含别名前段、改写丢弃别名）
- C45 未解析标记 = kbunresolved:// 合成链接 + a 组件拦截分支（kbnote:// 同构）；重名歧义不可点击
  （宁缺勿错延续）；C43 同步更新至重名 → 链接歧义不建链（警示行如实披露，口径闭环）

批量写库纪律（C43 复用 C40 同族，D1）
- 私有串行循环（不复用 BulkService.runSerial——批次 4 D1/批次 1 D4 同款）：单条失败计 issues 简体中文
  不中断、已完成部分保留；busy 单任务锁（占用中 ValidationError 中文）；逐篇 readWithMtime fresh 态 +
  mtime 乐观锁；P0 无取消/进度（C40 UNCLEAR-7 同款顺延）
- 快照口径两向辨析：纯元数据变更（body 未变）→ 去重②天然零快照（C40/C43「仅改标题」路径）；
  body 有变 → 自动快照合法触发（C43 引用改写路径——可还原性优先，零新增快照语义）
- 终态结果形态镜像 TagGovernResult：{successCount, failCount, issues[{id, title?, message}]}

追加写与幂等（C44）
- 收件箱定位 = pickDailyNote 同款精确匹配（trim/大小写敏感/多篇取 updatedAt 最新）；幂等 = 同日多次捕获一篇
- 追加 = readNote fresh body + appendCaptureLine 归一拼接 + note:update mtime 乐观锁；冲突/失败 →
  状态栏简体中文错误 + 输入保留（不静默丢弃）；成功 → 清空输入连续捕获
- 捕获行 = 普通 `- ` 列表行（HH:mm localTimeLabel 本地时区）——非 `- [ ]`（不污染待办视图，跨模块口径联动单测）

搜索历史（C47）
- pushQuery 单一来源（shared/query-history.ts）：trim 空忽略/去重新入置顶/上限 QUERY_HISTORY_MAX=10/不可变；
  服务端（recordQuery）与纯函数同口径；写入时机 = doSearch 防抖执行同源（空查询不写入）
- 下拉为 SearchBar 局部会话态（非模态不入 overlayOpen/closeTopLayer——inNoteFind 先例；输入框内 Esc
  组件级行为先例延续：下拉开着先关下拉）

命中预览与定位（C48 复用 C37/C38 地基，零改动）
- 分段 = 标题块边界（ATX/Setext）/无标题回落空行/围栏内命中不计（headings 口径资产镜像）；
  命中 = 大小写不敏感子串（viewer-find planTextMatches 同款——一致性断言单测钉死）
- 定位 = LocateIntent.targetHitIndex?（只增可选字段；undefined → 首命中零回归）；cumulativeBefore 单一来源；
  DOM 索引 clamp 兜底（UNCLEAR-9 口径漂移登记）
- 浮层 = setViewerPanel 互斥组第四成员（'hits'）+ 独立 closeTopLayer 层登记（PRD Esc 要求）；
  selectNote/clearSelection 重置 hitsOpen（会话驱动例外——既有三面板不重置口径区分登记）；
  自动展开一次 = hitPreviewShownIds 会话名单（跨切换生效）

Esc 分层固定序（本批四次更新，shortcuts.test 单测清单同步钉死；四处同步 = shortcut-table 头注序表 +
closeTopLayer + App.tsx overlayOpen 名单 + shortcuts.test 清单——批次 1 D1 同款纪律）
- T04 后：浮层（… advancedFilter → tagColorPicker）→ backupDialog → …
- T07 后：浮层（… inNoteFind → hitsPreview）→ unsavedChanges → …
- T08 后：浮层（… hitsPreview → captureOverlay）→ unsavedChanges → …
- T10 后（最终序）：浮层（commandPalette → quickSwitcher → shortcutHelp → settings → syncPanel → linkCollector
  → videoSaver → exportDialog（锁定）→ tagDialog（锁定）→ templateDialog → advancedFilter → tagColorPicker
  → backupDialog（锁定）→ importDialog（锁定）→ lightbox → inNoteFind → hitsPreview → captureOverlay →
  unsavedChanges → tagsManage（锁定）→ renameConfirm（锁定））→ 焦点模式 → 编辑态 → 搜索态
- overlayOpen 布尔名单（App.tsx）同步 +renameConfirmOpen（共 17 项）；tagColorPicker/hitsPreview/captureOverlay
  三非模态不入名单（inNoteFind 先例）；浮层组件禁止自建 window Esc 监听；本批新增快捷键仅 mod+j（capture.open）

样式与 z-index
- 新组件样式一律消费 token（分区外零字面量静态检查持续生效）；暗色兼容 = 新颜色 token 进覆盖分区 + COLOR_TOKENS
  名单（C46 八枚/--wiki-unresolved/--todo-done）；密度为结构 token（暗色覆盖分区零改动——间距族非颜色族）；
  入场动效如添走既有微交互分区 token 档（只增不改，C18 先例）
- z-index 阶梯登记（既有 2/5/40/45/60/100 不动）：TagColorPicker/HitPreviewPanel/QuickCaptureOverlay 走 45 族
  （浮卡/悬浮层，HoverPreviewCard/大纲面板同族）；RenameConfirmDialog 走 modal 家族 100 族
- 字符图标零资源原则延续：☑（完成项）/◎（命中按钮）/▸（预览项）/✕（关闭）/色点 CSS 圆点；按钮 = .btn 家族

现有约定（保持不变）
- front-matter 键集固定、时间戳 ISO 8601 UTC、媒体引用 POSIX 相对路径；既有目录（notes/、media/、.trash/、
  .kbmeta/*）零新增；库内零新增目录（本批全部文件内演进 + 既有 notes/ 写通道）
- watcher（300ms 防抖）实时刷新机制零改动；原子写一律 tmp+rename（SafeFs）；索引 reindexDoc 联动既有语义
- 界面文案全部简体中文（本设计引用处即 PRD 定稿逐字）；零新增依赖；迭代期不动 package.json 版本号与 CHANGELOG

验证与隔离（硬约定，沿用 0.6.0～0.12.0）
- 界面手工验证必须隔离：npm run build 后 npx electron . --user-data-dir=<系统临时目录新目录>；禁止用真实
  用户配置启动；禁读真实应用数据目录（F:\tool\zsk\data）与真实思源实例；本批 rig 建议名 kb-verify-i50b2
  （含真实 v1 prefs 文件样本——C46 迁移红线走查）；验证后清理自建临时目录（收尾清理沿用「待用户确认」口径）
- core 测试一律 createTestEnv/fixtures 临时知识库 + 测后 cleanup；渲染层/shared 纯逻辑测试放 __tests__（node 环境）
- 每迭代提交前：typecheck + 全量 vitest 绿 + 中文 conventional 提交信息 + 隔离手工项写入提交说明
```

### 9. 任务依赖图

```mermaid
graph LR
    BASE["v0.12.0 基线（1087 例测试 · token 分区 · Esc 层序 · NoteService/HistoryService/TagGovernanceService/命令面板在位）"]
    BASE -.惯例复用.-> T01["T01 C50 列表密度（迭代1）"]
    BASE -.C42 待办资产.-> T02["T02 C51 显示已完成（迭代2）"]
    BASE -.BulkReveal/复制正文先例.-> T03["T03 C52 文件夹/路径（迭代3）"]
    BASE -.prefs-service.-> T04["T04 C46 标签颜色（迭代4）"]
    T04 ==prefs v2 迁移模式==> T05["T05 C47 搜索历史（迭代5）"]
    BASE -.wiki-links/note:create.-> T06["T06 C45 未解析点击创建（迭代6）"]
    BASE -.C37/C38 定位机制.-> T07["T07 C48 命中预览（迭代7）"]
    BASE -.note:create/update + C41 先例.-> T08["T08 C44 快速收集（迭代8）"]
    T02 ==todo-extract 迁移连带==> T09["T09 C49 MCP 扩展（迭代9）"]
    BASE -.C40 纪律/C01/C39 资产.-> T10["T10 C43 重命名引用同步（迭代10）"]
    T01 -.global.css/store/commands 追加面串行.-> T03
    T04 -.shortcut-table/shortcuts.test 追加面串行.-> T07
    T07 -.shortcut-table 追加面串行.-> T08
```

依赖说明：硬依赖仅两条边——**T04 → T05**（prefs v2 迁移模式先行，同文件字段演进一次迁移到位，PRD §3.3 明示）与 **T02 → T09**（todo-extract 迁移携带 T02 分组纯函数，迭代顺序保证零行为变更衔接）；其余任务对基线为惯例复用（虚线：store/lib/组件模式、token 分区、Esc 层序机制、NoteService/note:create 公共路径、C40 批量纪律、C37/C38 定位机制）。共享追加面（global.css 独立块、store 独立字段区、commands 追加动作、shortcut-table 四次增量、shortcuts.test/ipc-contract.test 四次增量）为纯追加式共存，提交顺序串行（迭代顺序 T01→T10）即无冲突，不构成等待依赖。提交顺序即迭代顺序（PRD §3.3 施工顺序）；最长耦合链 BASE→T04→T05 与 BASE→T02→T09；每任务文件数 9/7/8/14/13/6/10/9/9/15，均 ≥3。

---

## 附：P0 需求覆盖矩阵

| 需求 | 设计落点 | 任务 | 备注 |
|------|----------|------|------|
| C50 AppConfig.list.density（补默认/回落/合并/未知键保留） | 1.4.1 | T01 | C33 第二字段模式；ConfigPatch/mergeConfigPatch 零改动天然覆盖 |
| C50 三态控件（设置分区/文案定稿/即存即效） | 1.4.2 | T01 | 外观分区 radio-group（字号三档同族）；OQ7 采纳 |
| C50 data-density 效果（compact 收紧+摘要隐藏/loose 放宽/standard 零回归/字号不变/四形态+待办统一） | 1.4.2 | T01 | 类驱动 CSS 全 var；深色走查；watcher 保持 |
| C51 显示已完成开关（会话态/文案定稿/重置口径） | 1.5 | T02 | viewTrash 同款不落盘；8 处退出点重置；node 直测 |
| C51 分组渲染（未完成前/完成后/组内序/☑/删除线/弱化色/点击定位同口径） | 1.5 | T02 | groupTodosByCompletion 稳定分区；OQ8 采纳 |
| C51 计数徽标口径不变 + 空态口径扩展 | 1.5 | T02 | 现状零回归；文案定稿不变 |
| C51 零写零 IPC + hash 不变 | 1.5 | T02 | 纯消费 checked |
| C52 IPC 能力（reveal/copyPath）+ preload + 契约测试 | 1.6 | T03 | 双频道定夺（UNCLEAR-13）；shell/clipboard 主进程纪律 |
| C52 双入口（操作行两按钮 + 面板两动作）+ 文案定稿 | 1.6 | T03 | OQ9 采纳；.btn 家族零新样式 |
| C52 口径与反馈（绝对路径/错误简体中文/「已复制文件路径」） | 1.6 | T03 | BulkReveal 错误口径先例 |
| C52 零触碰 + 回收站无入口 + 无选中置灰 | 1.6 | T03 | 回收站天然不可达；面板 when 守卫既有 |
| C46 prefs v2 迁移（PREFS_VERSION 1→2/v1 读齐零丢失/quarantine 不误伤/字段级 normalize） | 1.7.1、D3 | T04 | **红线级**；立即回写定夺；测试受控例外登记 |
| C46 色板（8 色 token/暗色对应校/无自由取色） | 1.7.2 | T04 | TAG_COLOR_KEYS + COLOR_TOKENS 名单；S4 走查微调 |
| C46 指派交互（悬停色点/浮卡含无颜色/点选即生效/色点显示/即写 prefs/实时刷新/.md 零触碰） | 1.7.2 | T04 | TagColorPicker 浮卡；tagColorPickerTag 会话态 + 层序 |
| C46 思源零破坏（颜色不进笔记/指纹/同步） | 1.7.1 | T04 | prefs 本地独占 |
| C46 单测（迁移/色键校验/映射纯函数） | 1.7.1 | T04 | prefs-service.test 增量钉死 |
| C47 queries 字段（同 v2 不 bump/缺字段补默认/上限 10/去重置顶/最近在前） | 1.8.1 | T05 | QUERY_HISTORY_MAX；服务端强制口径 |
| C47 pushQuery 纯函数（trim/空忽略/去重/截断/不可变） | 1.8.1 | T05 | shared 落位（UNCLEAR-8）；写时机 = 防抖同源（UNCLEAR-7） |
| C47 交互（聚焦空查询下拉/重搜走 doSearch/清除记录无确认/无历史不展示/Esc 局部） | 1.8.2 | T05 | 局部会话态不入层序（PRD 明示）；文案定稿逐字 |
| C47 零笔记写入 + prefs 既有通道 | 1.8.1/1.8.2 | T05 | 两态频道定夺（UNCLEAR-14） |
| C45 未解析标记渲染（token 弱化+虚线下划线/暗色调校/可解析零回归） | 1.9、D2 | T06 | kbunresolved:// 合成链接 + a 拦截；契约升级登记 |
| C45 未解析判定纯函数（不存在/唯一/重名/别名/围栏/![[ 六态） | 1.9 | T06 | transformWikiLinks 输出断言；重名不可点击 |
| C45 点击创建（复检/note:create/refreshNotes/selectNote/编辑态/双文案/同名分支） | 1.9、D2 | T06 | openDailyNote 同构；竞态降级 |
| C45 交互范围（仅阅读态/目标 .md 零触碰/零新增 IPC/思源「新增」） | 1.9 | T06 | 编辑态天然不渲染 |
| C48 命中段落提取纯函数（标题边界/空行回落/围栏排除/命中口径/摘录截断/hitCount） | 1.10.1 | T07 | 与 viewer-find 一致性断言 |
| C48 命中预览浮层（大纲同族/摘录+mark+计数/点击定位/自动展开一次/再进不展开） | 1.10.2、D6 | T07 | setViewerPanel 第四成员；targetHitIndex；ShownIds 名单 |
| C48 降级与联动（无命中不展示/watcher 消失收起/切换收起/与 C37 并存） | 1.10.2 | T07 | 条件渲染 + selectNote 重置（例外口径登记） |
| C48 零写零 IPC + hash 不变 | 1.10 | T07 | 纯内存计算 |
| C44 面板动作 + 快捷键（note.capture/mod+j/注册表无冲突/层序登记/禁自建 Esc） | 1.11、D4 | T08 | capture.open + captureOverlay 层 |
| C44 输入浮层（占位定稿/Enter 连续捕获/Esc 关/空 no-op/「已收集」） | 1.11 | T08 | 成功清输入定夺（UNCLEAR-5） |
| C44 捕获语义（收件箱精确匹配/note:create 复用/追加行格式/HH:mm 本地时区/mtime 乐观锁） | 1.11、D4 | T08 | pickDailyNote 复用；单写口径（UNCLEAR-4） |
| C44 失败不丢输入（冲突/失败 → 错误提示 + 输入保留） | 1.11、D4 | T08 | captureFragment 返回 boolean 分支 |
| C44 零新增目录/写路径 + 快照/思源语义 + 单测（格式/匹配/幂等/冲突检测） | 1.11 | T08 | note:create/update 复用；不污染待办联动断言 |
| C49 todo-extract 迁 shared/（零行为变更/import 全改/测试迁移钉死） | 1.12、D5 | T09 | git mv + 两处消费方改址 |
| C49 list_todos（汇总/过滤/字段契约/仅未完成/排除回收站/零写入） | 1.12 | T09 | shared 纯函数消费；list_notes 先例口径 |
| C49 rename_tag（复用 TagGovernanceService/同名转合并/issues/乐观锁/零快照） | 1.12 | T09 | ToolContext 扩展装配；跨进程锁边界登记 |
| C49 工具总数 9→11 + 纪律不变 + description 定稿 + 契约测试 | 1.12 | T09 | 独立进程红线保持；Token 扫描覆盖 |
| C43 标题变更检测（editorBaseline 口径/doSave 接入/零引用零回归） | 1.13.3、D1 | T10 | 检测仅增量前置分支；现状路径字节级直通 |
| C43 引用提取纯函数（全量扫描零 IPC/围栏与 ![[ 排除/精确+别名匹配/计数） | 1.13.1 | T10 | shared/wiki-refs（UNCLEAR-3）；含自身口径（UNCLEAR-1） |
| C43 确认框（模态/文案定稿/重名警示/三按钮/层序登记/P1 清单） | 1.13.3 | T10 | overlayOpen 17 项；任务锁；OQ1 已批准 |
| C43 执行语义（标题先存失败中止/串行改写乐观锁 issues 不中断/结果反馈文案） | 1.13.2/1.13.3 | T10 | RenameRefsService + note:rewriteRefs |
| C43 历史快照口径（body 有变合法触发/仅改标题零快照噪音） | 1.13.2、D1 | T10 | history-service 既有语义零改动 |
| C43 思源零破坏 + 零侵入红线（非目标笔记 hash 不变/置顶最近不影响） | 1.13.2 | T10 | fixtures 字节断言钉死 |
| 每迭代 typecheck + 全量测试绿 + 一提交 | §7 各完成判定、§8 | T01～T10 | 1087 例基线不回归，增量逐迭代登记 |

### 批次级完成判定（IS_PASS 口径）

1. **迭代级（每迭代强制）**：`npm run typecheck` 通过；`npm test` 全量绿（1087 例基线不回归 + 本迭代新增用例，计数登记 test_report 惯例；**三处既有断言受控例外逐一举证**——prefs-service.test 形状联动（T04/T05）、mcp-tools.test 工具数 9→11（T09）、wiki-links.test 未解析断言契约升级（T06），其余只增不改）；一次中文 conventional 提交；渲染层无法自动化的部分在提交说明中列明「隔离手工验证项」；零侵入断言——特性操作前后库内既有 `.md` 字节 hash 不变（**C43/C44/C45 除外**：其正常写库/建库为特性本体，口径见各特性验收——仅「非目标笔记」字节不变）。
2. **批次级 IS_PASS**：① 10 迭代 = 10 次提交全部完成且各自通过迭代级门槛；② 全量测试绿（基线 + 增量），既有测试断言零修改（三处受控例外除外且逐一举证）；③ Esc 层序终态四处同步钉死（shortcut-table 头注序表 + closeTopLayer + App.tsx overlayOpen 名单 17 项 + shortcuts.test 清单）；④ tokens.test 全断言通过（COLOR_TOKENS 名单增量：八色板 + --wiki-unresolved + --todo-done；分区外零字面量）；⑤ ipc-contract 增量显式断言通过（5 新频道：prefs:setTagColor / prefs:recordQuery / note:reveal / note:copyPath / note:rewriteRefs）；⑥ **prefs v2 迁移红线走查通过**——隔离 rig 以真实 v1 样本升级：pins/recent 零丢失 + 文件回写 v2 + 零 corrupt 产生（T04 迭代级即验，批次级复核）；⑦ config-store 旧配置兼容断言通过（无 density 行为不变）；⑧ CHANGELOG v0.13.0 条目（Added 十特性；**Changed 如实登记**——C43 确认框为既有保存流交互增量（OQ1 已批准）、C45 未解析样式为渲染契约有意增量、prefs v2 迁移为内部演进、C46/C47 prefs 字段新增对外可感知说明；release_plan 阶段统一评估）；⑨ 安装包批次末统一 v0.13.0（QA/release_plan 阶段职责，不在本设计范围；回滚锚点 = 0.12.0 安装包留盘）；⑩ 知识沉淀（Cognee 项目库「个人项目与工具」批次 2 交付状态条目 + 经验库按栈打标 ✅/⚠️ 两面——prefs 版本化迁移零丢失、双链重命名批量改写、零依赖碎片捕获幂等、MCP 跨进程纯函数迁移等，PRD §7.3 纪律）。
3. **回滚锚点**：0.12.0 安装包留盘（历批惯例）；每迭代独立可验收、独立可回退（迭代间范围隔离，PRD §3.3 排序原则⑤）；T10 置末预留兜底验证时间（C40 后置先例同款）；OQ1 降级方案（状态栏断链提醒）仅留档不施工。

---

*本设计为 50 迭代计划批次 2（v0.13.0）唯一架构侧交付物；主理人可交 S3/S4 实施。§7 各任务完成判定与 §8 共享约定为实施纪律基线；UNCLEAR 17 条均附默认口径与改动面，主理人复核推翻任一条按迭代范围隔离返工。与 PRD 的偏差共 5 处（C43 纯函数落位 shared/、C47 纯函数落位 shared/、C46/C47 prefs 字段写入新增 2 频道、C44 首次创建单写、C52 双频道定夺）已在 §5 与相关小节逐条登记。*
