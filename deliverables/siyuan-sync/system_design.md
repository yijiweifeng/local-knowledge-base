# 本地知识库 · 思源笔记同步 系统设计（增量）

> 撰写：S2 架构师 高见远 ｜ 日期：2026-12-12 ｜ 状态：**G1 设计门评审通过，已按评审意见完成修订**；T01 不受影响，T02、T03 可以开工
> PRD 基线：`deliverables/siyuan-sync/prd.md`（已确认版，含 P0-12 删除同步修订、P1-13 来源路径）
> 思源基线：**v3.9.0**（官方最新稳定版，2026-12-10 发布；也是用户实例版本）。本文所有思源侧结论均取自 **tag v3.9.0** 的源码与 `docs/API.zh-CN.md`，未参考 master。
> 应用基线：v0.5.1，Electron 33.4.11（内置 Node.js 20.18.3，出处 <https://releases.electronjs.org/release/v33.4.11>）
> 职责边界：**真实环境验证（附二）待主理人另行安排，不在本任务内完成**；工程师与 QA 只使用本机假思源（第 8 节）。

**修订记录**（工程师以此判断是否读到最新版）

| 日期 | 版本 | 修订要点 |
|------|------|----------|
| 2026-12-12 | **R2（当前）** | 依据 G1 设计门评审意见的小幅修订。① 新增显式保护 `inbound-refs`：覆盖前检测「内部块被其他文档引用」并停下确认，新增安全不变量 **S11**（1.9、1.4、1.17、1.16）。② Anything UNCLEAR 按主理人裁定落定（第 5 节）；R4 注明本期不做兜底。③ 共享知识新增三条约定：界面手工验证必须隔离、真实环境验证不在工程师与 QA 职责内、思源源码包的路径与用途（第 8 节）。④ T05 完成判定第 5 条与文首职责边界同步修改。⑤ 顺带修正三处：记录丢失后先按笔记 ID 找回身份再认领，否则确认后会重复建文档（1.8）；语句自带 `LIMIT` 时内核不做截断判断，分页完整性以行数判定（1.2 的 3）；假思源提供独立启动入口供界面验证使用（1.16、第 8 节）。⑥ 与产品经理同日修订的 PRD 对齐：只读实例文案、`inbound-refs` 与记录丢失两种场景的预览文案（第 5 节、1.17）；**删除确认的按钮语义改为与 PRD 面板一致**——未达批量阈值时「确认同步」连同删除一起执行，达到阈值才需要「仍然删除」（1.7，R1 里写成了任何删除都要点「仍然删除」，以此为准）。任务数、每个任务的文件数与依赖关系均未变 |
| 2026-12-12 | R1 | 初版；含当日自检补入的四项（更新时标题跟随、P0-07 新建专用笔记本、关闭笔记本与悬挂的区分、Token 获取位置） |

**核实标记约定**

- 【已核实】＝读过 v3.9.0 的源码或官方文档，附「仓库内路径:行号」（可在 `https://github.com/siyuan-note/siyuan/blob/v3.9.0/<路径>` 复核）。
- 【未核实】＝没有直接证据。设计按保守方式处理，并列入文末「真实环境验证清单」（该清单由主理人另行安排执行）。
- 行号对应 tag v3.9.0，其他版本可能不同。

---

## Part A：系统设计

### 1. 实现方案

#### 1.1 范围与基线

- 本期任务覆盖：**全部 P0**（含删除同步 P0-12、自动推送 P0-23）；P1 中低成本、不搭架子的 **P1-05 / 07 / 08 / 09 / 11 / 12 / 13**；P1-01 / 02 / 03 / 04 / 06 只做设计预留，不排入任务，由主理人裁剪（见「风险与可延后建议」）。
- 两条方向相互独立、均为「用户主动触发的单向覆盖」，不做合并。
- 不改现有笔记数据形态：front-matter 键、目录结构、9 个 MCP 工具的行为均不变。

#### 1.2 八项技术风险的核实结论（均为 v3.9.0）

| # | 风险 | 结论 | 出处 | 对设计的影响 |
|---|------|------|------|--------------|
| 1 | 更新已同步文档且保持文档 ID 不变 | 【已核实】可行。`/api/block/updateBlock` 以**文档块 ID**为目标时走专门分支：校验新子树 → 删除文档现有全部子块 → `appendInsert` 新内容，三步在**同一个事务**内执行，文档节点本身不被替换，文档 ID、标题与块属性保持不变 | `kernel/api/block_op.go:644-657`；`kernel/model/block_update.go:123-141`（`if ast.NodeDocument == oldNode.Type {…delete…appendInsert…}`）、`:66-70`（单事务 `performTxSyncLocked`） | 选定它作为「更新」的唯一方案，不再走 `deleteBlock`+`appendBlock`（后者跨事务、会留半写）。**限制**：该分支不保留子块 ID（ID 钉回逻辑 `pinDescendantBlockIDs` 只在非文档分支 `:143-170`），被覆盖文档的**内部块 ID 会重新生成**，指向这些内部块的引用会失效——由 `inbound-refs` 显式保护（1.9、S11），验收口径见 Anything UNCLEAR 第 1 条。文档**标题**也不会被它改动，标题的跟随见 1b |
| 1b | 更新时文档标题如何跟随 | 【已核实】需单独调用。`/api/filetree/renameDocByID`，请求 `{ id, title }`，要求管理员且可写。内核规范化标题、限制 512 个码点、空标题用默认名；标题确有变化时写入 `title` 属性，并**把 `updated` 刷为当前时间** | `kernel/api/filetree.go:588-615`；`kernel/apicontract/filetree_remaining.go:71-75`；`kernel/apicontract/contracts.go:1345`；`kernel/model/file.go:2604-2629`、`:2639-2661`、`:2676-2678` | `updateBlock` 不改标题，所以「更新」后若本地标题与文档当前标题不同，补一次 `renameDocByID`，并且必须排在回读 `updated` 之前。两个限制见 1.10 |
| 2a | 经 API 删除文档后的去向与可恢复性 | 【已核实】**可恢复**。`removeDoc` 在删除前**无条件**把 `.sy` 复制到 `<工作空间>/history/<yyyyMMdd-HHmmss>-delete/<笔记本ID>/<路径>.sy`（子文档目录一并备份）；**备份失败则中止删除**；随后把该目录写入历史索引。可在思源「数据历史」中查看并回滚；原位置已不存在时回滚到名为 `Rollback` 的笔记本 | `kernel/model/file.go:2433-2445`（`getHistoryDir(HistoryOpDelete)` → `filelock.Copy` 失败即 `return`）、`:2466-2475`（子文档备份）、`:2507-2508`（`indexHistoryDir`）、`:2526-2538`（删除文件）；`kernel/model/history.go:275-277`、`:279-571`（回滚）、`:1613-1637`（`getRollbackBox`） | 满足 P0-12 ⑤：**推送方向允许执行删除**。删除前不必额外调用接口留快照，删除后用 `searchHistory` 复核并写入结果 |
| 2b | 经 API 覆盖文档是否产生「数据历史」 | 【已核实】**默认不保证**，需主动留快照。周期性历史由定时器每 `GenerateHistoryInterval` 分钟生成（默认 10，设为 0 即整体关闭），且只拍「自上次以来改动过」的文档；若用户刚编辑完就被推送覆盖，覆盖前版本尚未入历史。可主动调用 `/api/history/createDocHistory`：读取当前文档写入 `<…>-update/` 历史目录，**不受周期开关影响** | `kernel/model/history.go:41-49`、`:61-66`（`if 1 > Conf.Editor.Load().GenerateHistoryInterval { return }`）、`:92-97`；默认值 `kernel/conf/editor.go:221-222`（10 分钟、保留 30 天）；`kernel/model/history.go:1330-1337`（`CreateDocHistory`）、`:1317-1328`、`:1380-1387` | 硬规则：**每次覆盖前先 `createDocHistory`，确认后才 `updateBlock`**（见安全不变量 S3）。该接口不在公开 API 参考文档内（见 1.12），是版本门槛定为 3.9.0 的原因之一 |
| 2c | 历史保留期 | 【已核实】每日清理一次，超过 `HistoryRetentionDays`（默认 30，最小 1，最大 3650）的历史目录与索引被删除 | `kernel/model/history.go:1198-1246`；`kernel/job/cron.go:39`；`kernel/conf/settings_normalize.go:164-168` | 「可找回」的窗口 = 用户的保留天数。结果文案写明「可在思源数据历史找回（保留期由思源设置决定）」 |
| 3 | 变更检测依据 | 【已核实】用 `/api/query/sql` 查 `blocks` 表。① 未显式写外层 `LIMIT` 时默认最多返回 `search.limit` 行（默认 **64**），必须显式 `LIMIT`+`OFFSET` 并用稳定排序分页。**语句自带 `LIMIT` 时内核不再做截断判断**（返回 `limit: 0`，`truncated` 恒为 `false`），所以分页是否取全要以「本页行数是否等于 `LIMIT`」判定；只有没写 `LIMIT` 的语句才会被内核按 `search.limit` 截断并置 `truncated=true`。② 该接口要求**管理员且可写**：发布模式下禁止访问，只读模式下同样被拦。③ `blocks` 列：`id, parent_id, root_id, box, path, hpath, content, tag, type, subtype, created, updated…`；文档 `type='d'`，`content` 为标题，`tag` 为文档标签（`#a# #b#`），`created` 取自 ID 前 14 位，`created/updated` 为 `yyyyMMddHHmmss`（思源所在机器的本地时间） | `kernel/api/sql.go:25-63`；`docs/API.zh-CN.md:1559-1593`；`kernel/conf/search.go:92`；`kernel/sql/block_query.go:401-411`、`:449-451`、`kernel/sql/query_limit.go:41-58`（自带 `LIMIT` 时的截断语义与按原文执行）；`kernel/apicontract/contracts.go:781`；`kernel/sql/database.go:2143-2147`、`:1121-1138`；`kernel/treenode/node.go:376-406`；`kernel/model/backlink.go:776` | 两个方向的预检都用「分页 SQL 取全量 + 与同步记录比对」。无增量接口可用（`updated` 只能靠全表比对）。只读实例因此**连拉取也不支持**（见 Anything UNCLEAR 第 5 条） |
| 3b | 覆盖前如何检测「内部块被其他文档引用」 | 【已核实】`refs` 表每行是一条块引用或单块嵌入，共 12 列：`id`、`def_block_id`（被引用的块）、`def_block_parent_id`、`def_block_root_id`（被引用块所在文档）、`def_block_path`、`block_id`（发起引用的块）、`root_id`（发起引用的文档）、`box`、`path`、`content`、`markdown`、`type`（引用节点类型缩写）。`def_block_id` 与 `def_block_root_id` 各有索引；块被移动时内核会回写 `def_block_root_id`。**指向文档本身** ⇔ `def_block_id = def_block_root_id`；**指向内部块** ⇔ `def_block_root_id = 文档ID 且 def_block_id <> 文档ID`——内核自己也是按这两列区分「只看文档本身」与「含子块」的。**单块嵌入与块引用同表**，不需要另外处理。查不到的：`siyuan://blocks/<id>` 超链接、条件查询式嵌入、已关闭或加密笔记本里的引用、挂件等自定义块内的引用 | `kernel/sql/database.go:289`（建表）、`:1531-1537`（索引）、`:580-634`（`refsFromTree`）、`:646-676`（`buildRef`）、`:678-702`（`buildEmbedRef`）、`:636-644`（同一块内重复引用只记一条）、`:583-585`（跳过自定义块）；`kernel/sql/block_ref.go:13-26`；`kernel/sql/queue.go:666-681`（移动块时回写）；`kernel/sql/block_ref_query.go:595-603`（内核对「文档本身 / 含子块」的区分）、`:287-300`（内核按 `def_block_root_id` 统计文档引用数）；`kernel/treenode/node.go:125-137`、`:146-148`、`:60-112` | 一条 SQL 即可检出，做成显式保护 `inbound-refs`（1.9）。查不到的四类在界面文案里如实说明，不留静默 |
| 4 | 资源文件 | 【已核实】① `/api/asset/upload` 为 multipart：字段 `file[]`，可选 `assetsDirPath`、`id`、`excludeFromCleanup`；都不传时落 `data/assets/`。② 返回 `succFiles[]`（`index/name/path`）、`failedFiles[]`、`errFiles[]`、`succMap`；**以 `succFiles[].path` 为准**（同名文件时 `succMap` 只留最后一个）。③ 文件名被改为 `<原名>-<yyyyMMdd-HHmmss-xxxxxxx><ext>`。④ 去重：按内容 etag（≤4MB 整文件 SHA1，否则每 4MB 一块再整体 SHA1）查已有资源，命中则直接返回已有路径、不重复写盘——但**仍需上传完整字节**才能算出。⑤ 内核未设置请求体大小上限（`MaxMultipartMemory=32MB` 只是内存阈值，超出落临时文件） | `kernel/apicontract/asset.go:112-117`；`kernel/api/asset.go:534-551`；`kernel/model/upload.go:334-530`；`kernel/util/etag.go:19-43`；`kernel/server/serve.go:143`；`docs/API.zh-CN.md:1051-1095` | 客户端自己维护「本地文件 → 思源路径」与内容哈希，**已上传的不再重传**（P0-09）。反向代理的请求体上限【未核实】，列入验证清单 |
| 4b | 资源下载 | 【已核实】`/api/file/getFile`，POST JSON `{ "path": "/data/assets/<名>" }`，成功返回文件（HTTP 200），不存在返回 HTTP 202 + `{"code":404}`。`/api/asset/statAsset` 可按 `assets/<名>` 查存在性与大小 | `kernel/api/file.go:357+`；`docs/API.zh-CN.md:1729-1760`；`kernel/api/asset.go:27-80` | 拉取媒体用它流式下载到本地 |
| 5a | 文档创建/更新时间 | 【已核实】「创建时间」不是独立字段，取自文档 ID 的前 14 位；「更新时间」是块属性 `updated`，每次内容写入都会被改成当前时间。`/api/filetree/createDocByParent` 允许调用方**自定文档 ID**（须符合 `yyyyMMddHHmmss-xxxxxxx`，冲突返回 `documentIDConflict`） | `kernel/util/path.go:127-134`；`docs/API.zh-CN.md:1236-1279`（更新块）、`:425-562`（createDocByParent）；`kernel/model/document_create.go:163-344` | 新建文档时 ID 的时间戳取本地 `createdAt`（换算到思源时区）→ P1-03 顺带达成（待真实环境验证）。更新时间无法保留，不承诺 |
| 5b | 标签 | 【已核实】v3.9.0 的文档标签是文档块属性 `tags`（逗号分隔）。可经 `setBlockAttrs` 设置（会触发标签面板刷新），`createDocByParent` 也直接接受 `tags` 参数。加密笔记本不支持 `tags` | `kernel/model/blockial.go:403-515`（「处理文档标签」分支）、`:287-290`；`kernel/model/document_create.go:240-246` | 推送时标签走结构化参数/块属性，**不写进正文** |
| 5c | 自定义属性命名 | 【已核实】属性名先转小写；首字符必须是小写字母，其余只能是小写字母、数字、连字符；自定义属性必须以 `custom-` 开头且后接小写字母；`on*` 事件名被拒 | `kernel/model/blockial.go:535-572`、`:614-623` | 身份属性定为 `custom-kb-note-id` 等，全部合法 |
| 5d | 导出 Markdown 的 front-matter | 【已核实】`/api/export/exportMdContent` 默认 `yfm=true`，导出内容开头带 `title / date / lastmod / tags`；可传 `yfm:false`、`addTitle:false`、`refMode`（2=锚文本块链、3=仅锚文本、4=脚注+锚点哈希，默认 4） | `kernel/api/export.go:302-345`；`kernel/model/export.go:3421-3457`、`:2773-2829`；`kernel/conf/export.go:44-51` | 拉取时显式传 `yfm:false, addTitle:false, headingNumber:false, refMode:2`，标题、时间、标签改从 SQL 行读取，并兜底剥离 front-matter |
| 5e | 只写属性是否刷新 `updated` | 【已核实】`setBlockAttrs` 路径不调用刷新 `updated` 的逻辑 | `kernel/model/blockial.go:277-321`、`:403-515` | 在文档上写身份与状态属性不会干扰「思源侧是否被改过」的判定。已列入验证清单复核 |
| 6a | 思源 → 本地：导出形态 | 【已核实】块引用导出为 `[锚文本](siyuan://blocks/<id>)`（refMode 2）或脚注（默认）；嵌入块导出时被**展开为所嵌内容**；数据库被导出为**当前视图筛选排序后的 Markdown 表格**（静态快照）；超级块被拍平（仅去掉属性）；闪卡的制卡属性 `custom-riff-decks` 导出时被去掉，正文保留为普通内容；行内标签导出为 `#标签#` | `kernel/model/export.go:3840-3878`（块引用导出模式）、`:4581-4606`、`:4040-4092`、`:1147-1157`、`:3971-3973`、`:3814-3819`；`kernel/model/flashcard.go:1529` | 「能转的转」：以上都有可读文本；同时把笔记标记为「含不完整内容」，默认不回推（P0-14）。**画板**在 Markdown 导出中的确切输出【未核实】，占位规则需在真实环境取样后微调 |
| 6b | 本地 → 思源：Markdown 解析 | 【已核实】经 API 提交的 Markdown **不解析 YAML front-matter**（只有「导入 Markdown」才开启）；单独成行且以 `<video`、`<audio` 开头的块被解析为视频/音频块；其他原始 HTML 块必须以 `<div` 包裹才会成为 HTML 块 | `kernel/util/lute.go:83,106`（`SetYamlFrontMatter(false)`）、`kernel/model/import.go:2163`；Lute `parse/html_block.go:48-59`、`:82-87`（commit `2001e0d93614`，即 v3.9.0 `kernel/go.mod:106` 所钉版本） | 推送不带 front-matter；视频/音频转成 `<video src>` / `<audio src>`；原始 HTML 块包一层 `<div>` |
| 7 | 最低支持版本 | 【已核实】逐 tag 比对 `kernel/api/router.go`，结果见 1.13 | 见 1.13 表 | **最低支持版本 = v3.9.0** |
| 7b | 新建专用笔记本（P0-07） | 【已核实】`/api/notebook/createNotebook`，请求 `{ name }`，要求管理员且可写；名称被规范化且不超过 512 个码点，空名用默认名；返回 `notebook` 对象（`id`、`name`、`closed`、`encrypted`、`subFileCount` 等） | `kernel/api/notebook.go:136-161`；`kernel/apicontract/contracts.go:180`；`kernel/apicontract/notebook.go:153-160`；`kernel/model/mount.go:54-66`、`:185-191` | 只在用户于去向选择里点击「新建专用笔记本」时调用；应用任何路径都不自行创建笔记本 |
| 8 | 身份与幂等 | 【已核实】自定义块属性随文档保存，可通过 `getBlockAttrs` 读取，也可在 `attributes` 表中按 `name` 批量查询（列：`id, name, value, type, block_id, root_id, box, path`） | `kernel/sql/database.go:2146`；`kernel/api/attr.go:35-49` | 在思源文档上写 `custom-kb-*` 身份与状态属性，本机记录丢失后可据此重建，见 1.8 |

#### 1.3 总体方案

**架构模式**：沿用现有分层，不新增层次。

```
renderer（React + store）  ──IPC──▶  main：SiyuanSyncManager（单任务、进度推送、自动推送防抖、Token 唯一持有者）
                                          │ 创建并驱动
                                     core/siyuan：SiyuanSyncEngine（编排）
                                          ├─ SyncPlanner、MarkdownConverter   ← 纯函数，无 IO
                                          ├─ SiyuanSyncStore                   ← .kbmeta/siyuan-sync.json
                                          ├─ SiyuanClient（node:http/https）   ← 思源 v3.9.0
                                          └─ 现有 NoteService / MediaService / SearchService
mcp/bin.ts ──只读──▶ SiyuanSyncStore（P1-11 关联信息；不接触配置与 Token）
```

- **同步引擎跑在 Electron 主进程**。理由：① 需要 `ConfigStore` 里的 Token（按设计 Token 只到主进程）；② 需要当前 `CoreServiceBundle`（换知识库目录后整体重建）；③ 需要把进度经 `webContents.send` 推给渲染层；④ 需要挂接 `VaultWatcher` 实现自动推送。MCP 进程生命周期独立、拿不到也不应拿到 Token，不适合承载；不开 utility process / worker——新增进程会让取消、进度与续跑的耦合变复杂，而现有耗时操作（视频下载）也在主进程，且哈希与传输都是分块异步 IO，渲染层在独立进程不会卡顿。
- **领域逻辑全部放 `src/core/siyuan/`，纯 TS、不依赖 electron**，所有 IO（传输、时钟、哈希、文件服务）经构造函数注入，便于在 vitest 的 node 环境里用假思源服务做集成测试。
- **计划与执行分离**：`SyncPlanner` 只根据「两侧快照 + 同步记录 + 保护上下文」算出 `SyncPlan`（纯函数）；`SiyuanSyncEngine` 只负责取快照与按计划执行。所有保护规则集中在计划器里，可穷举测试。

#### 1.4 同步运行：状态机与阶段

```
prechecking ──▶ waiting-confirm ──▶ running ──▶ completed
   │                 │                 │
   │                 └── cancel ──▶ cancelled ◀── cancel(5 秒内停止)
   └── 失败 ──▶ failed              └── 异常/断网 ──▶ failed
应用退出/被强杀：落盘为 interrupted（下次启动可见，再次同步即续跑）
```

阶段（对应 P0-20）：`connect`（连接）→ `scan`（扫描变更）→ `media`（传输媒体）→ `write`（写入）→ `verify`（回读与历史复核）→ `done`。

**「删除确认」是显式状态**：计划命中保护条件时进入 `waiting-confirm`，`SyncPlan.confirmReasons` 给出原因（`first-sync` / `conflict` / `has-delete` / `batch-delete` / `large-scale` / `target-unconfirmed` / `inbound-refs`）。含删除、或命内部块引用时**必定**停在 `waiting-confirm`：前者预览列出将删除的数量，后者预览说明覆盖后引用失效的后果；用户选择后才能进入 `running`。

保护条件的定义：

- `first-sync`：该方向还从未成功同步过（同步记录里没有任何成功运行）。
- `target-unconfirmed`：推送时没有已记住的去向笔记本，或该笔记本已被关闭、删除——停下让用户重新选择，应用不自行新建笔记本（P0-07、OQ1）。去向选择在确认界面里完成：列出已打开且未加密的笔记本；用户也可以输入名称并点击「新建专用笔记本」，这是**唯一**会调用 `/api/notebook/createNotebook` 的地方，且只响应用户的点击（1.2 的 7b）。确认请求带上 `targetNotebookId`，缺失则返回校验错误「请选择去向笔记本」；用户确认的去向写入同步记录的 `target`，此后推送不再询问。
- `large-scale`：见 1.9。
- `conflict` / `has-delete` / `batch-delete`：见 1.7 与 1.9。
- `inbound-refs`：本次将被本地内容覆盖的文档里，至少一篇的内部块（非文档本身）被其他文档的块引用或单块嵌入指向。覆盖会让这些引用失效，所以必须停下，用户选「继续覆盖」才执行（见 1.9、S11）。自动推送命中时零写入。

- **同一时刻只允许一个同步任务**：`SiyuanSyncManager` 持有唯一 `current`；已有任务时 `start` 直接返回校验错误「已有同步任务在进行」。自动推送与手动同步共用这一约束。
- **自动推送与目录监听的协作**：`main/index.ts` 的 `attachWatcher` 回调里追加一句 `sync.notifyLocalChanged(files)`。管理器在开关开启且满足条件时启动 30 秒防抖定时器（每次事件重置，连续改动合并为一次），到点以 `mode=auto` 发起推送。应用启动时若开关已开启，也调度一次（覆盖「应用关闭期间的改动」）。同步引擎自己写入本地文件产生的事件不会造成回环：单任务约束下它不会被并发触发，且写完后同步记录已更新，随后的自动推送会判定「无变更」。
- **与用户正在编辑的笔记互不破坏**：
  - 推送不写本地笔记文件，只读；读到的是某次保存后的完整版本，用户在推送期间继续保存不会丢改动（下一次推送按哈希识别为有变化）。
  - 拉取写本地走现有 `NoteService.update(id, patch, baseMtimeMs)` 的 mtime 乐观锁：用户恰好在拉取期间保存过 → 同步侧得到 `CONFLICT`，该篇标记「本地编辑中，已跳过」不覆盖；用户尚未保存 → 文件被更新，用户随后保存时编辑器按现有逻辑提示「已被其他程序修改」。界面刷新沿用现有 `kb:changed` → `refreshNotes()`。

#### 1.5 同步记录的存放

**位置：`<知识库根目录>/.kbmeta/siyuan-sync.json`**（常量 `META_DIR` 已存在，`VaultService.init()` 已创建，`.gitignore` 已忽略）。

理由：

1. **换库不串（P1-07）**：记录随知识库目录走。A 库的记录只在 `A/.kbmeta`，切到 B 库读到的是 B 自己的记录。另外每条记录带 `vaultId`，与思源侧 `custom-kb-vault-id` 对账，重建时只认领本库的文档。
2. **MCP 能读且安全**：独立 MCP 进程只拿到 `--root`（见 `src/mcp/bin.ts`），不接触应用配置。同步记录在知识库内且**不含 Token**，MCP 只读关联信息时不会碰到敏感配置。
3. **不能放 front-matter**：现有 `FrontmatterCodec` 只保留固定键，未知键在下一次保存时被丢弃（`src/core/frontmatter.ts:56-94,135-146`），同步信息放进去必然丢失，也会违反「不改变笔记数据形态」。
4. **不含 Token**：Token 只存在应用数据目录的 `config.json`（`ConfigStore`）。同步记录里只存思源地址的指纹 `endpointFp`。

写入沿用 `SafeFs.atomicWrite`（tmp + rename）。文件损坏时不丢弃：隔离为 `siyuan-sync.json.corrupt-<时间戳>`，新建空记录并**标记身份不可信**（沿用 `ConfigStore` 对损坏配置的做法）。

记录结构（JSON，`version` 字段用于将来迁移）：

| 字段 | 含义 |
|------|------|
| `vaultId` | 本库身份，首次创建时生成，此后不变；记录丢失后按笔记 ID 找回（1.8），找不回才换新 |
| `endpointFp` | 上次成功同步时思源地址的指纹（不含 Token） |
| `trust.pushDeleteFollow` / `trust.pullDeleteFollow` | 该方向的「删除跟随」是否已恢复（见 1.7） |
| `target` | 推送去向笔记本（P0-07 记住的选择） |
| `pullScope.notebookIds` | 上次拉取勾选（P0-15） |
| `items[noteId]` | `docId`、`notebookId`、`hPath`（来源路径，P1-13）、`origin`（push/pull）、`state`（synced / creating / updating / deleting-remote / trashing-local）、`syncedHash`（上次达成一致时本地内容指纹）、`syncedRemoteUpdated`、`syncedAt`、`rebuilt`、`flags.lossy` / `flags.mediaIncomplete` |
| `assets[本地媒体相对路径]` | `sha256`、`size`、`mtimeMs`、`remotePath`（已上传的思源路径） |
| `mediaLocal[思源资源路径]` | `localRel`、`sha256`、`size`（已下载到本地的） |
| `tombstones[noteId]` | `kind`：`local-deleted`（本地已删、思源仍在）或 `remote-deleted`（思源已删、本地笔记已入回收站），`at`，`docId` |
| `lastRuns[]` | 最近 20 次同步汇总（P1-09），含中断的那一次 |

#### 1.6 安全不变量（设计规则，任务与测试必须逐条对照）

| 编号 | 规则 | 落实位置 |
|------|------|----------|
| S1 | **任何覆盖、删除之前，旧版本必须可找回**。思源侧覆盖前先 `createDocHistory` 并用 `searchHistory` 确认快照已入索引；确认不了就不覆盖该篇。思源侧删除由内核先备份（2a）。本地覆盖前把旧版本以**新 UUID** 存入 `.trash/`；本地删除即移入 `.trash/` | 引擎 `ensureHistory`、`applyLocal`；`NoteService.snapshotToTrash` |
| S2 | **删除只发生在「两侧身份都确认过、同步记录完整」的前提下**。删除前当场用 `getBlockAttrs` 复核 `custom-kb-note-id` 等于本地笔记 ID 且 `custom-kb-vault-id` 等于本库 | 计划器 `computeDeletePermit`；引擎 `applyRemote(trash…)` 执行前二次断言 |
| S3 | **同步记录缺失或刚重建时只允许新增、更新，不允许删除**；一个方向完成一次完整且成功的同步后，才恢复该方向的删除跟随 | `trust.*DeleteFollow` + 计划器 |
| S4 | **任一侧清单读不全是不得删除**（目录不可用、笔记本已关闭或未勾选、网络中断） | 计划器入参 `completeness` |
| S5 | **任一时刻的失败都不留下半写状态**。思源侧每篇一个事务；本地侧全部原子写。每个写操作**先落盘意图再发请求**，恢复时按意图复核结果后续跑 | 引擎写前 `store.save()`；`state` 字段 |
| S6 | **拉取不得让本地已删除的笔记复活**（回收站或已清空均适用） | 同步记录 `tombstones` + 思源侧 `custom-kb-note-id` 标记（见 1.7 ⑥） |
| S7 | **Token 不进日志、不进知识库、不进任何返回值** | 仅主进程持有；`config:get` 掩码；MCP 不接触配置 |
| S8 | **含不完整内容的笔记默认不回推**，用户选「仍然覆盖」才执行，且仍受 S1 约束 | `flags.lossy` + 计划器 |
| S9 | **嵌入式 SQL 只拼入经过严格正则校验的 ID**（`/api/query/sql` 无绑定参数），其余一律拒绝 | `SyncPlanner.buildIdInClause` |
| S10 | **自动推送永不删除**；命中任何保护条件时零写入 | 管理器以 `allowDelete=false` 发起 |
| S11 | **覆盖会使指向文档内部块的引用失效，必须知情确认**。本次将覆盖的文档，若其内部块被其他文档的块引用或单块嵌入指向，必须停在 `waiting-confirm`，用户选「继续覆盖」（`overwriteWithRefs`）后才写入；未确认时该篇零写入；自动推送命中即零写入 | 引擎在预检时查 `refs` 表并把引用数并入思源快照；计划器写入 `inbound-refs` 与逐篇的 `inboundRefCount`；管理器校验 `overwriteWithRefs`；引擎 `applyRemote` 在 `updateBlock` 之前再断言一次 |

#### 1.7 删除同步设计（P0-12）

**两个方向的删除如何发生**

| 方向 | 判定「已删除」的依据 | 动作 | 对端落点 | 可恢复 |
|------|----------------------|------|----------|--------|
| 推送：本地删 → 思源删 | 同步记录里有 `noteId → docId`，而 `notes/` 下已无该笔记（在回收站或已清空） | `POST /api/filetree/removeDocByID` | 思源 `history/<时间>-delete/<笔记本>/<路径>.sy`，「数据历史」可回滚 | 是，保留期内 |
| 拉取：思源删 → 本地移入回收站 | 记录的 `docId` 不在「所选且已打开笔记本」的**完整**清单里，且按 ID 在**全部**笔记本复查确认确实不存在（排除「只是被移到未勾选的笔记本」） | `NoteService.delete(id)` | `.trash/<noteId>.md`，现有回收站可还原 | 是 |

**删除确认流程**

```
预检（只读） → SyncPlan
   ├─ deleteCount = 0 …………………………………………… 按其余保护条件决定是否停下
   └─ deleteCount > 0
        ├─ 身份不可信（S3）或清单不全（S4）→ 计划里 deleteAllowed=false：不删除，结果说明「本次未执行删除」
        ├─ 达到批量阈值（保护②）→ batchDeleteProtected=true：默认不删除
        └─ 进入 waiting-confirm（必停），预览列出「将删除 … N 篇」
```

进入 `waiting-confirm` 后的按钮与 `decision`（按钮名与 PRD 面板一致）：

| 按钮（`decision`） | 未达批量阈值 | 达到批量阈值（`batchDeleteProtected`） |
|--------------------|--------------|----------------------------------------|
| 「不删除，其余继续」（`skip-deletes`） | 删除项剔除，其余继续；被剔除的在结果里列出 | 同左 |
| 「确认同步」（`confirm`） | **连同删除一起执行**（仍须 `deleteAllowed`，且逐项通过 S2） | **不删除**，等同「不删除，其余继续」 |
| 「仍然删除」（`proceed-with-delete`） | 不出现 | 执行删除（仍须 `deleteAllowed`，且逐项通过 S2） |
| 「取消」 | `cancelled`，两侧零写入 | 同左 |

「取消」经 `siyuan:cancel` 发出，不走 `siyuan:confirm`。任何情况下实际执行的删除都不超过 `deleteAllowed` 允许的范围。

**六条保护的落位**

| 保护 | 由谁保证 |
|------|----------|
| ① 知情并确认 | 计划器：`deleteCount > 0` 时强制写入 `confirmReasons` 含 `has-delete`；管理器拒绝在没有 `confirm` 的情况下 `resume` |
| ② 异常批量删除 | 计划器 `evaluateProtections`：`threshold = min(10, 已同步篇数 × 50%)`（两个数都可在设置里调，默认 10 / 0.5）；`deleteCount ≥ threshold` 即 `batchDeleteProtected`。达到阈值时，只有 decision=`proceed-with-delete`（「仍然删除」）才执行删除，`confirm` 按不删除处理 |
| ③ 身份不可信 | 计划器 `computeDeletePermit`，输入四项：`trust.<方向>DeleteFollow`、本次是否由思源侧重建（`rebuilt`）、思源地址指纹是否变化、每个候选项的身份是否已复核。任一不满足 → `deleteAllowed=false`。`trust` 在一次该方向的**完整成功**同步结束后才置为 true；取消、失败、中断都不恢复 |
| ④ 清单不完整 | 引擎在取快照时产出 `completeness`：`notes/` 列目录失败 → 整次同步失败；`lsNotebooks` 显示记录所涉笔记本已关闭、或本次未勾选 → 该范围标为不完整并设 `completeness.complete=false`；分页未取全（本页行数等于 `LIMIT`）或 `truncated=true` → 同上。计划器据此 `deleteAllowed=false` |
| ⑤ 思源侧可恢复性 | 架构核实结论：**可恢复**（1.2 的 2a），故推送方向允许删除。若真实环境验证推翻该结论，把 `src/shared/constants.ts` 里的 `SIYUAN_REMOTE_DELETE_RECOVERABLE` 置为 false 即可整体关闭推送方向的删除，并在结果中说明「思源侧删除不可恢复，本应用不执行删除」 |
| ⑥ 不复活 | 三层：`tombstones.local-deleted` 命中 → 跳过并提示「本地已删除、思源仍存在 N 篇」；本地笔记在 `.trash/` → 同上；思源文档带 `custom-kb-note-id` 但该 ID 在 `notes/` 与 `.trash/` 都不存在 → **永不自动拉取**（即使本机记录已丢失），只在结果中列出，留给 P1-04「重新拉取」 |

**额外的删除护栏（PRD 未提，但源码显示有必要）**

- **含子文档的文档不删**：思源删除父文档会连同其全部子文档一起删除（`kernel/model/file.go:2455-2475`）。推送删除前用 SQL 查 `parent_id = docId` 的文档数，大于 0 时不删除，标记「该文档在思源中含有 N 篇子文档，未删除，请手动处理」。
- **笔记本文档不删**：内核本身拒绝（`kernel/model/file.go:2337-2339`），按失败项列出。
- **删除后复核**：批量删除后等待历史索引提交（周期 3 秒，`kernel/util/runtime.go:298`），用 `searchHistory(type=3, op=delete)` 按文档 ID 复核，在结果里写明「已确认可在思源数据历史找回」；复核不到给出醒目提示但不回滚（备份在删除前已落盘）。

**从回收站还原后再推送，思源文档不被删除**：拉取方向的删除会在记录里留 `tombstones.remote-deleted`。本地笔记被还原后，推送把它当作「思源原文档已不存在」的悬挂项跳过并标记，不做任何删除，等 P1-04「重新推送到指定笔记本」。

**自动推送不同步删除（P0-23）**：以 `allowDelete=false` 发起，待删除项只在常驻提示里报数：「N 篇删除待手动推送」。

#### 1.8 身份与幂等

**身份双向记录**

- 思源文档上（文档块属性，一次 `setBlockAttrs` 与 `tags` 一起写）：

  | 属性 | 值 | 用途 |
  |------|----|------|
  | `custom-kb-note-id` | 本地笔记 UUID | **身份**。重建、删除前复核、防写错文档都靠它 |
  | `custom-kb-vault-id` | 本库 `vaultId` | 防串库；重建时只认领本库 |
  | `custom-kb-synced-hash` | 上次达成一致时的本地内容指纹 | 记录丢失后判断「本地是否改过」 |
  | `custom-kb-synced-updated` | 上次同步时文档的 `updated` | 记录丢失后判断「思源是否改过」 |
  | `custom-kb-type` / `custom-kb-url` / `custom-kb-summary` / `custom-kb-created-at` | 本地元数据 | 本地专有概念的保真；`created-at` 兼作 P1-03 的可读保留 |

- 本地：`items[noteId] → docId`（1.5）。**不靠标题或路径推断**（P0-08）。

**为什么状态也镜像到思源侧**：只记身份，重建后无法知道两侧是否变过，只能要么全当冲突、要么盲目覆盖。把指纹与 `updated` 一并镜像后，重建出来的记录与原记录等价，冲突判定照常工作。

**幂等创建**：新文档 ID 由本应用生成并**先写入同步记录（`state=creating`）再调用** `createDocByParent`。中断后重试用同一个 ID：返回 `documentIDConflict` 即视为「上次已创建」，继续后续步骤。因此不会产生重复文档。

**记录丢失后的重建**（推送、拉取共用）

1. 分页 SQL：`attributes` 中 `name = 'custom-kb-note-id'` 的行，联同这些文档的 `custom-kb-*` 属性、`box`、`hpath`、`updated`。
2. **先确定本库身份，再认领**。记录丢失后新建的记录里，`vaultId` 是新生成的；直接拿它去比对会一行都对不上，后果是本地笔记全部被当作新增，用户确认后重复建文档（违反 P0-08）。所以：
   - 优先用**笔记 ID** 找回：取 `custom-kb-note-id` 等于某个本地笔记 ID（`notes/` 或 `.trash/` 中存在）的行；若这些行的 `custom-kb-vault-id` 只有一个取值，就把该值写回记录，作为本库 `vaultId`。笔记 ID 是本地生成的 UUID，不会与别的库撞。
   - 找不到这样的行时：记录里已有 `vaultId` 且已有 `items`（说明此前用这个 ID 同步过）→ 继续用它；否则视为**找不回**——保持新生成的 ID，一行都不认领，并在预览里提示（文案见第 5 节第 3 条）。
3. 只认领 `custom-kb-vault-id` 等于本库 `vaultId` 的行：笔记在本地存在 → 重建 `items` 条目并标 `rebuilt=true`；笔记不在本地 → 记为 `tombstones.local-deleted`，按 ⑥ 处理。带标记但本地没有对应笔记的文档，无论属于哪个库，都按 1.7 ⑥ 的第三层处理，**不自动拉取**。
4. 本次同步 `trust` 两个方向均为 false → 不删除。首次同步保护（P0-10）同时生效：预览展示将新增的篇数，并显示「同步记录曾丢失」的提示，要求确认。

#### 1.9 变更检测与冲突判定

**本地是否变过**：`noteFingerprint(note)` = 规范化字符串（标题、标签排序、类型、链接、摘要、创建时间、正文）的 SHA-256，与 `syncedHash` 比较。文件 `size + mtime` 未变时直接复用上次结果，不必重算。正文引用的媒体文件若 `size + mtime` 变化，重算其 SHA-256 并视为该笔记有变化。只改了 `updatedAt` 而内容没变 → 判「未变化」（满足 P0-04 第 3 次无写入）。

**思源是否变过**：分页 SQL 取已记录文档的 `updated`，与 `syncedRemoteUpdated` 比较。用户在思源里给文档改名也会刷新 `updated`（【已核实】`kernel/model/file.go:2676-2678`），所以改名同样能被检测到；拉取时本地标题取自 SQL 行的 `content`，推送时标题的跟随见 1.10。本应用每次写完都回读 `updated` 写回记录，所以自己的写入（含改名）不会被误判为用户改动。

- **位置以思源当前所在为准（P0-06）**：预检的 SQL 快照同时取每篇文档的 `box` 与 `hpath`，写回 `items` 的 `notebookId`、`hPath`。用户在思源里把文档移到别的笔记本或改了名，推送仍按文档 ID 写回同一篇；阅读区的来源路径（P1-13）与 `get_note` 的关联信息随之更新。
- **两种「查不到」必须区分**：① 记录所在笔记本处于关闭状态。思源关闭笔记本时会把它移出索引（【已核实】`kernel/model/mount.go:494-522`，`unmount0` 末尾调用 `box.Unindex()`），其中的文档用 SQL 查不到。这类笔记记为「所在笔记本已关闭，已跳过」，**不算悬挂**，也不触发任何删除（S4）。② 笔记本开着、但按文档 ID 查不到，才是「悬挂」（原文档确已被删除，留给 P1-04）。判定顺序：先按 `lsNotebooks` 的 `closed` 排除 ①，再判 ②。文档在思源已不存在 → 推送方向为「悬挂」，拉取方向为「待删除」。

| 本地变过 | 思源变过 | 计划动作 |
|:--:|:--:|------|
| 否 | 否 | 未变化 |
| 是 | 否 | 推送＝更新思源；拉取＝未变化（本地改动留待推送） |
| 否 | 是 | 推送＝未变化；拉取＝更新本地（旧版本入回收站） |
| 是 | 是 | **冲突**，跳过并停下等用户选「以本地为准」或「以思源为准」（一次选择作用于本次全部冲突篇，与 PRD 面板的两个按钮一致） |

**大规模保护**（P0-10 / OQ3）：单次更新 ≥ 30 篇或新增 ≥ 100 篇 → `large-scale`，停下确认。阈值可在设置里调（P1-05）。

**覆盖前的内部块引用保护（`inbound-refs`，S11；对应 P0-06 与 P0-10）**

用 `updateBlock` 覆盖文档后，文档内全部子块的 ID 都会重新生成（1.2 的 1）。指向**文档本身**的引用不受影响；来自其他文档、指向文档**内部块**的引用会失效。这个后果做成与 `conflict`、`has-delete` 同级的显式保护，不引入新模块、新表，只是预检多一条 SQL。

| 环节 | 做法 |
|------|------|
| 查什么 | 思源 `refs` 表（1.2 的 3b）。`def_block_id` 是被引用的块，`def_block_root_id` 是它所在的文档，`block_id` 是发起引用的块，`root_id` 是发起引用的文档 |
| 对谁查 | **只查本次可能被本地内容覆盖的文档**：本地有变化、且同步记录里已有 `docId` 的笔记，包含「将更新」与「冲突」两类。纯新增的笔记不查，拉取方向不查，推送方向的删除不查（另有 `has-delete` 确认） |
| 何时查 | 预检的 `scan` 阶段。本地指纹先算完（不联网）得到候选文档 ID，再按每批 ≤ 400 个调用 `POST /api/query/sql`（`mode: "readonly"`），结果并入思源快照的 `inboundRefs`（文档 ID → 引用数），然后才调 `planSync`。查询失败与 `updated` 快照查询失败同等对待：预检失败并提示原因，不继续执行 |
| SQL | 见下 |
| 读结果 | 只返回命中的文档，两列 `doc_id`、`ref_count`，按别名取值；没出现的文档引用数为 0。自带 `LIMIT` 的语句，内核按原文执行，结果列名就是语句里的别名（【已核实】`kernel/sql/block_query.go:449-451`、`:462`、`:479-481`）。没写 `LIMIT` 的语句会被解析器重新序列化后再执行，别名可能被改写，所以本应用发出的语句一律自带 `LIMIT`。每个文档至多一行，而每批文档数不超过 400，所以 `LIMIT 400` 不会被截断 |
| 计划 | 计划项带 `inboundRefCount`（未命中为 0）。只要有一篇「将更新」或「冲突」的文档引用数大于 0，`confirmReasons` 就加上 `inbound-refs`；`counts.docsWithInboundRefs`（篇数）与 `counts.inboundRefs`（处数）进预览。冲突篇计入，因为用户选「以本地为准」时同样会覆盖它们 |
| 确认 | 命中时停在 `waiting-confirm`。确认请求必须带 `overwriteWithRefs: true`（对应「继续覆盖」），否则被拒绝并停留在 `waiting-confirm`。引擎在 `updateBlock` 之前再断言一次：引用数大于 0 而本次运行没有该确认 → 该篇不写，记为「未确认，已跳过」 |
| 自动推送 | `mode=auto` 命中即零写入（S10 已有规则），常驻提示「自动推送已暂停：N 篇文档的内部段落被引用，待手动推送确认」 |

```sql
SELECT def_block_root_id AS doc_id, COUNT(DISTINCT block_id) AS ref_count
FROM refs
WHERE def_block_root_id IN ('<文档ID 1>', '<文档ID 2>', '<文档ID n>')
  AND def_block_id <> def_block_root_id
  AND root_id <> def_block_root_id
GROUP BY def_block_root_id
ORDER BY def_block_root_id
LIMIT 400
```

- `IN` 里只拼入通过 `^\d{14}-[0-9a-z]{7}$` 校验的文档 ID（S9），每批不超过 400 个。
- `def_block_id <> def_block_root_id`：只看指向内部块的，指向文档本身的排除。
- `root_id <> def_block_root_id`：只看来自其他文档的。同一文档内引用自己内部块的内容随旧正文一起被替换，不影响别的文档，不计。
- `COUNT(DISTINCT block_id)`：统计发起引用的块数，与内核统计文档引用数的口径一致。走 `idx_refs_def_block_root_id` 索引，耗时与「指向这些文档的引用条数」成正比，不随全库大小增长。

**检测范围**（界面文案里如实说明，不留静默）

| 引用形态 | 能否检出 | 依据 |
|----------|:--:|------|
| 块引用（静态、动态）指向内部块，来自其他文档 | 能 | `buildRef`，`kernel/sql/database.go:646-676` |
| 单块嵌入指向内部块 | 能 | 与块引用同表：`buildEmbedRef`（`:678-702`）、`GetEmbedBlockRefID`（`kernel/treenode/node.go:60-112`） |
| 指向文档本身的引用、反链 | 无需检出 | 文档 ID 不变，不受影响 |
| 同一文档内引用自己的内部块 | 不计 | 见上 |
| `siyuan://blocks/<块ID>` 形式的超链接 | **查不到** | 内核不把它记入 `refs`：`IsBlockRef` 只认 `block-ref`（`kernel/treenode/node.go:125-137`） |
| 条件查询式嵌入（按文档或按条件，而非单个块 ID） | **查不到** | 只有 `WHERE id = '块ID'` 形式入表（`node.go:92-100`） |
| 已关闭笔记本里的引用 | **查不到** | 关闭笔记本时，其中文档发起的引用行随之删除（`kernel/model/index.go:100-112`；`kernel/sql/database.go:1299-1310`） |
| 加密笔记本里的引用 | **查不到** | 存放在各自的加密库（`kernel/sql/block_ref_query.go:293-303`）；加密笔记本本期不支持 |
| 挂件等自定义块内部的引用 | **查不到** | 建索引时跳过其子树（`kernel/sql/database.go:583-585`） |

「查不到」的五类是已知的漏检面，本期不做额外检测。其中只有 `siyuan://blocks/` 超链接在普通笔记本里常见，要检出它需要对全库正文做文本匹配，代价与收益不成比例，列入可延后。处理方式是如实告知：确认界面的说明行写明检测范围，真实环境验证 B15 取样确认。

**对预检耗时的影响（P1-10：1000 篇 ≤ 10 秒）**：新增往返次数 = ⌈候选文档数 ÷ 400⌉。首次推送全是新增，不查，耗时不变；常规增量（改 1–30 篇）多 1 次往返；最坏情况（1000 篇全部要更新）多 3 次。每次是索引范围查询，内核自己也用同一条路径按 512 个一批统计文档引用数（`kernel/sql/block_ref_query.go:287-300`、`kernel/sql/encrypted_query.go:152`），说明这个批量规模是常规用法。估计每次查询在几十毫秒以内【未实测】，相对 10 秒预算可以忽略；实测值在真实环境验证 E1 记录。若占比明显，可改为与 `updated` 快照查询并行发出（候选集不依赖那次查询的结果）。

**降级检测**（P0-14，拉取时）：对本次涉及的文档各跑一次汇总 SQL——`blocks.type in ('s','av','iframe','widget','query_embed','mindmap','tabs','callout')` 的计数、`refs` 表中指向文档外的块引用计数、`attributes` 中 `custom-riff-decks` 的计数。命中任意一项 → `flags.lossy=true`，正文顶部加一段可见说明列出未能完整转换的内容与数量。v3.9.0 同期引入了新的闪卡格式，其存储与检测方式【未核实】，需在真实环境取样后补上（见验证清单 C2）。

#### 1.10 内容转换规则

**本地 → 思源**（`MarkdownConverter.toSiyuanMarkdown`，纯函数）

| 本地写法 | 思源写法 | 备注 |
|----------|----------|------|
| `![alt](media/images/<笔记ID>-<n>.<ext>)` | `![alt](assets/<名>-<id>.<ext>)` | 路径取自 `succFiles[].path`；上传失败则原位置留 `> 图片缺失：<路径>（原因）` 并标 `mediaIncomplete` |
| `![](media/videos/…mp4)` 或指向视频的链接 | 独占一行的 `<video src="assets/…mp4"></video>` | 本应用用图片语法引用视频，思源需要视频块 |
| `![](media/audio/…mp3)` | 独占一行的 `<audio src="assets/…mp3"></audio>` | 同上 |
| `file://` 外部引用的视频 | 原样保留为文本，并加一行「该视频为外部引用，未同步」 | 引用模式保存的视频不在知识库内 |
| front-matter 的 `tags` | `tags` 参数 / 块属性 | 含英文或中文逗号的标签会被思源按逗号切分：替换为「、」，并逐条列入结果（P0-05） |
| `link` 类型的 `url`、`summary` | 正文首行 `[原文链接](url)`，摘要在其下作引用块；同时写入 `custom-kb-*` | 思源没有独立字段，保证可见且可点击 |
| 不以 `<div`、`<video`、`<audio`、`<iframe` 开头的原始 HTML 块 | 整块包进 `<div>…</div>` | 否则思源不会把它当 HTML 块（1.2 的 6b）；转换失败的标签逐条列入结果 |
| 标题（新建） | `title.text` | 去零宽字符与私用区字符、去首尾空白、截断到 512 个码点；`.` / `..` 用「未命名」；被调整的标题逐条列入结果。若思源仍判 `invalidTitle`，退一步只保留字母、数字、汉字与空格重试 |
| 标题（更新） | `updateBlock` 之后按需调用 `renameDocByID` | `updateBlock` 不改文档标题（1.2 的 1）。更新前把清洗后的本地标题与快照里的文档标题比较，不同则在 `updateBlock` 成功后调用 `renameDocByID(docId, 标题)`，再写属性、回读 `updated`（改名会刷新 `updated`，1.2 的 1b）。该篇任何一步失败都不写回 `syncedHash`，下次推送整篇重做。**两个限制**：① 标题为富文本格式的文档，内核拒绝改名（`kernel/model/file.go:2633-2637`），该篇记为「正文已更新、标题未更新」并列出；② 笔记本文档（文档 ID 等于笔记本 ID）不参与改名——内核会把它当作重命名整个笔记本（`:2589-2600`），引擎直接跳过并列出。哪些文档会带富文本标题【未核实】，列入验证清单 B12 |

**思源 → 本地**（`MarkdownConverter.fromSiyuanMarkdown`，纯函数）

| 思源导出形态 | 本地写法 |
|--------------|----------|
| `![alt](assets/…)` | 下载后写 `![](media/images/<笔记ID>-<n>.<ext>)` |
| `<video src="assets/…">` | 下载后写 `![](media/videos/<笔记ID>-<n>.<ext>)` |
| `<audio src="assets/…">` | 下载后写 `![](media/audio/<笔记ID>-<n>.<ext>)` |
| 图片、视频、音频之外的附件 | 原位置留 `> 附件未同步：<名>（本地知识库仅同步图片、视频、音频）`，标 `mediaIncomplete`，列入结果 |
| `[锚文本](siyuan://blocks/<id>)`、展开的嵌入块、静态表格、拍平的超级块、闪卡正文 | 原样保留为可读文本，笔记标 `lossy`（1.9） |
| 画板 | 留 `> 画板未能转换，请在思源中查看`，标 `lossy`；确切匹配规则待真实环境取样后确定【未核实】 |

下载失败的资源在原位置留占位并计入结果（P0-19），不连坐其他内容。

#### 1.11 媒体同步

- **去重依据是内容**：本地文件 SHA-256。`assets` 记录命中（哈希、大小未变）→ 不上传；远端路径经 `statAsset` 确认仍在才复用，被用户在思源清理掉的重新上传。同一文件被多篇笔记引用只上传一次（P0-18）。
- **上传不重复传输已完成项**：每个文件上传成功立刻写 `assets` 记录。中断后只有「进行中的那一个文件」会重传（P0-09）。
- **大文件走流式**：`node:http/https` 的 `request` + `fs.createReadStream` 手工拼 multipart，带 `Content-Length`，全程不把文件读进内存；进度按已写入字节计算；取消即 `destroy`。
- **为什么上传不用全局 `fetch`**：【已核实】Node 20.18.1 内置 undici 的 `headersTimeout` 默认 300 秒且全局 `fetch` 无法配置；该计时在请求体发完、等待响应头期间生效（`deps/undici/undici.js` 的 `resumeH1`：`socket[kParser].statusCode < 200` 时 `setTimeout(headersTimeout, TIMEOUT_HEADERS)`）。思源上传大文件后还要重新读一遍算哈希再落盘，慢盘上可能超过 300 秒。`http.request` 的超时完全由我们控制。因此 `SiyuanClient` 的**所有请求统一走 `node:http/https`**，另两个附带好处：自签名 HTTPS 证书可由用户选择放行；取消语义直接。

#### 1.12 长任务：进度、取消、续跑

- **流程**：预检 → 预览/确认 → 执行（可取消）→ 结果。
- **进度推送**：主进程经推送频道 `siyuan:progress` 发 `SyncProgress`（阶段、`i/n`、百分比、速度、剩余时间、成功/失败计数、当前项）。节流为每 300 毫秒至多一条，满足 P0-20「每秒至少刷新 1 次」。订阅放在 `App.tsx`（与 `onKbChanged` 同处），面板关闭后顶栏入口仍显示进度。
- **取消**：每次运行一个 `AbortController`。`cancel` → 中断进行中的请求 → 不再开始下一项 → 落盘已完成项 → `cancelled` 并显示「已取消，已完成 N/M」。本地文件只可能是完整的新旧之一（tmp + rename），`notes/` 下不会残留临时文件（P0-21）。
- **断网**：整体性错误 → `failed`，面板顶部醒目提示「无法连接思源」（P0-22），已完成项保留。
- **应用退出**：`before-quit` 里取消并让运行落为 `interrupted`。下次启动在总览里可见「上次同步被中断」。再次点击推送或拉取即续跑：`state=creating` 的按已落盘 `docId` 复核；`updating` / `deleting-remote` 的按内容与存在性复核后重做；这些操作都是幂等的。
- **结果**：`lastRuns` 持久化（最近 20 次），重启后「上次同步时间与结果」仍可见。失败、冲突、降级项可点击定位到笔记。

#### 1.13 最低支持版本与探测

**逐 tag 核对结果**（`kernel/api/router.go` 中是否存在该路由；`Y` 存在，`-` 不存在）

| 接口 | v3.9.0 | v3.8.0 | v3.7.0 | v3.6.0 | v3.5.0 | v3.4.0 | v3.3.0 | v3.2.0 | v3.1.0 | v3.0.0 |
|------|:--:|:--:|:--:|:--:|:--:|:--:|:--:|:--:|:--:|:--:|
| `/api/filetree/createDocByParent` | Y | - | - | - | - | - | - | - | - | - |
| `/api/history/createDocHistory` | Y | Y | Y | - | - | - | - | - | - | - |
| `/api/block/checkBlocksExist` | Y | Y | Y | - | - | - | - | - | - | - |
| `/api/filetree/renameDocByID`、`removeDocByID`、`getPathByID` | Y | Y | Y | Y | Y | Y | Y | Y | - | - |
| `/api/attr/batchGetBlockAttrs`、`/api/block/getDocsInfo`、`/api/asset/getDocAssets` | Y | Y | Y | Y | Y | Y | Y | Y | - | - |
| `/api/filetree/listDocTree`、`/api/asset/statAsset` | Y | Y | Y | Y | Y | Y | Y | Y | Y | - |
| `/api/system/version`、`notebook/lsNotebooks`、`notebook/createNotebook`、`filetree/createDocWithMd`、`block/updateBlock`、`attr/setBlockAttrs`、`attr/getBlockAttrs`、`query/sql`、`sqlite/flushTransaction`、`asset/upload`、`file/getFile`、`export/exportMdContent`、`history/searchHistory` | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |

（`v3.7.3` 与 v3.8.x 各补丁版未逐一核对，不影响结论。）

**结论与建议**

- 路由存在不等于行为一致。本设计依赖的关键行为——「`updateBlock` 支持文档块」「`createDocByParent` 自定 ID」「删除前留历史」「`createDocHistory` 不受周期开关影响」「`exportMdContent` 的 `yfm/addTitle/refMode` 选项」「`tags` 作为文档标签」——**只在 v3.9.0 上做过源码核实**；其中 `createDocByParent` 更是 v3.9.0 才有（v3.8.0 无）。
- **最低支持版本建议值：v3.9.0。** 低于它不支持，不为旧版本另写分支（要同时替换创建接口与存在性判断，且关键行为未核实，收益不抵风险）。高于它的版本放行，但以「测试连接」的能力探测为准。
- **公开性提醒**：`/api/history/createDocHistory`、`/api/history/searchHistory` 不在 `docs/API.zh-CN.md` 的公开接口清单内。该文档明确「只有在本文档中设有独立接口说明的接口属于公开 API。其他内核路由…不承诺兼容性和行为稳定性」（`docs/API.zh-CN.md:144`）。本设计在 v3.9.0 上使用它们，思源升级后若失效，表现是「覆盖前无法确认快照 → 该篇不覆盖并报出原因」，不会损坏数据。

**「测试连接」的探测顺序**（全部只读或无害，10 秒内出结果）

1. `POST /api/system/version`（公开接口，不需要 Token）：拿不到 → 按网络错误分类。
2. `POST /api/notebook/lsNotebooks`：HTTP 401 → Token 无效；429 → 认证失败次数过多。
3. 版本比较：低于 3.9.0 → 版本过低。
4. `POST /api/query/sql`（`mode=readonly`，`SELECT 1`）：失败 → SQL 不可用（发布模式或权限不足）。
5. `POST /api/sqlite/flushTransaction`：返回 `code:-1` 且消息为只读提示（`只读模式下不支持该操作`，`kernel/model/session.go:215-224`）→ 只读。
6. `SELECT strftime('%s','now'), strftime('%Y-%m-%d %H:%M:%S','now','localtime')` → 计算思源所在机器的时区偏移（把 `created/updated` 换算成 UTC，满足 P0-17「时间误差 ≤ 1 秒」）。该查询依赖 SQLite 的 `localtime` 修饰符，**未在真实实例验证**；失败则退回「按本机时区换算」并在结果中注明。

**Token 的位置与请求头**：【已核实】v3.9.0 把 API token 展示在「设置 → 关于」页（`app/appearance/langs/zh-CN.json:3640-3641`，键 `about13` / `about14`）。请求头用 `Authorization: Token <token>`；内核同时接受 `Token ` / `token ` / `Bearer ` / `bearer ` 四种前缀（`kernel/model/session.go:281-297`）。本应用固定发 `Token `，界面上只说「设置 → 关于」。

**提示文案**

- 版本过低：`思源版本过低：当前 x.y.z，本功能需要思源 v3.9.0 或更高版本。请先在 NAS 上升级思源笔记，再点击「测试连接」。`
- 只读：`已连接，但该实例为只读模式：无法推送，也无法拉取。请关闭思源的只读模式后再试。`
- Token 无效：`Token 无效：请核对思源「设置 → 关于」中的 API token 后重新填写。`
- 无法连接：`无法连接思源：请检查地址与端口是否正确、思源是否已启动。`
- 版本达标但探测失败：`已连接（思源 x.y.z），但缺少同步所需的接口（发布模式下不可用）。请在普通模式下使用。`
- 成功：`已连接 · 思源 x.y.z · N 个笔记本`

#### 1.14 配置与 Token 保密

`AppConfig` 新增 `siyuan` 段，由 `ConfigStore` 管理并沿用其「先落盘再更新内存、未知键保留」的规则：

```
siyuan: {
  baseUrl, token,
  autoPush,                        // 默认 false
  thresholds: { largeUpdateCount: 30, largeCreateCount: 100, batchDeleteCount: 10, batchDeleteRatio: 0.5 },
  connection: { testedFp, version, notebookCount, readonly, testedAt }
}
```

- **Token 不回显给渲染层**：`config:get` 返回 `AppConfigPublic`——`siyuan.token` 恒为空串，另附 `hasToken`。`config:set` 里 `token` 省略表示保持不变，空串表示清除。设置界面的 Token 输入框提交后即清空，只显示「已保存」。
- **提交时机**：Token 与思源地址在失焦或回车时提交，与现有端口输入框的做法一致，避免逐键写盘。
- **「通过测试」的判定**：`connection.testedFp` 等于当前「地址 + Token」的指纹。地址或 Token 一改即视为未测试：同步入口不可用（P0-03），自动推送开关不可开启（P0-23）。指纹随配置持久化，重启后仍有效。**只读实例与版本过低的实例同样视为未通过**：推送与拉取都不可发起，自动推送开关不可开启（P0-02）。
- **MCP 进程不接收任何配置**（`bin.ts` 的启动参数不变）。
- 新增规则：禁止在日志里打印配置对象或 HTTP 请求头；`SiyuanError` 的消息由本应用生成，不透传可能含地址的原始报错。

#### 1.15 框架与库选型及理由

| 选择 | 理由 |
|------|------|
| 不新增运行时依赖 | HTTP 用 `node:http` / `node:https`，哈希用 `node:crypto`，YAML 需要时用已有的 `gray-matter`。`src/mcp` 是 esbuild 单文件打包，零新增依赖也就没有打包风险 |
| Markdown 转换用基于字符串的纯函数 | 需要识别的只是本应用自己生成的几种媒体写法与思源导出的几种固定形态。`remark` / `unified` 在 `node_modules` 里是 `react-markdown` 的间接依赖，并未在 `package.json` 声明，core 层不应依赖它们 |
| 渲染层不引入新框架 | 沿用现有 `store + useSyncExternalStore`、`btn` / `form-row` / `badge` / `progress-*` 样式类（P0-24） |
| 不开新进程 | 见 1.3 |

#### 1.16 可测性设计

**纯函数模块**（无 IO，直接单测）：`SyncPlanner`（全部保护规则、冲突判定、SQL 拼接）、`MarkdownConverter`（全部转换规则）、`SiyuanSyncStore`（用真实临时目录）。

**假思源服务**：`src/core/siyuan/__tests__/fake-siyuan-server.ts`，用 `node:http` 在 `127.0.0.1` 随机端口起一个内存版思源，实现本设计用到的端点子集，并支持注入故障：第 N 次调用失败、上传慢速、401、只读提示、SQL 返回 `truncated`。因为 `SiyuanClient` 走真实 HTTP，测试会经过真实的 multipart 编码与流式上传，不需要任何 mock 框架。`/api/query/sql` 只需按语句形态识别本设计会发出的几类查询：按文档 ID 取 `blocks` 行、取 `custom-kb-*` 属性、按 `def_block_root_id` 统计 `refs`。假思源内部按 1.2 的 3b 的列语义维护引用行，能表达文档级引用、内部块引用、同文档自引用、单块嵌入四种情形。截断行为与真实内核一致：未写 `LIMIT` 的语句按 64 行截断并返回 `truncated`，自带 `LIMIT` 的语句返回 `limit: 0`。该文件另提供独立启动入口（`npx tsx src/core/siyuan/__tests__/fake-siyuan-server.ts --port 16806`），只监听 `127.0.0.1`，数据只在内存，供界面手工验证使用（第 8 节）。端口刻意避开思源默认的 6806。

**关键用例清单**

| 模块 | 用例 |
|------|------|
| SiyuanClient | 401/429/超时/拒绝连接分别归类；只读探测；时区探测失败回退；分页取全（自带 `LIMIT` 时以行数判定，未写 `LIMIT` 时校验 `truncated`）；大文件上传不把文件读入内存（以流式读取计数断言）；上传中断可取消；`succFiles` 同名文件时取对路径 |
| SiyuanSyncStore | 原子写；损坏后隔离并标记不可信；缺省字段补齐；`vaultId` 稳定 |
| SyncPlanner | P0-04 三连推；同标题两篇互不覆盖；四种变更组合；冲突识别；大规模阈值；**六条删除保护逐条**（含 100 篇删 20 篇默认不删、记录丢失后零删除、笔记本未勾选零删除、本地已删不复活）；**删除确认按钮与 `decision` 的映射**（未达批量阈值时 `confirm` 执行删除，达到阈值时 `confirm` 不删除、只有 `proceed-with-delete` 才删除；`skip-deletes` 两种情况都剔除删除项）；**删除跟随按方向恢复**（推送完整成功后只有推送方向恢复，拉取方向仍零删除；一次拉取完整成功后才恢复）；含子文档不删；身份不符不删不覆盖；**记录所在笔记本已关闭时记为「笔记本已关闭」而非悬挂**；`lossy` 默认跳过；自动推送永不删除；SQL 拼接拒绝非法 ID；**`inbound-refs`**（命中时 `confirmReasons` 含该原因、`inboundRefCount` 逐篇正确、冲突篇计入篇数与处数；仅有指向文档本身的引用或同文档自引用时不命中；纯新增与拉取方向的计划不出现该原因） |
| MarkdownConverter | 四类笔记的媒体写法互转；HTML 块包裹；标题与标签清洗；占位与结果条目；思源导出的 front-matter 被剥离 |
| SiyuanSyncEngine（配假思源） | 推送全流程与结果计数；中断续跑（50% 处取消后重传计数为 0）；创建中断后 `documentIDConflict` 续跑无重复文档；覆盖前快照确认失败则不覆盖；本地覆盖前旧版本进回收站且可还原；拉取后新笔记时间取自思源；**本地改标题后推送，思源文档改名且文档 ID 不变；改名步骤失败时该篇不写回 `syncedHash`**；取消后 `notes/` 无临时文件；单任务约束；**记录丢失后按笔记 ID 找回身份**（对得上的笔记被认领、推送不重复建文档；本地没有笔记能对上时一行都不认领并带提示；别的库的标记不被认领）；**预检只对本地有变化的文档发引用数查询，每批 ≤ 400；命中 `inbound-refs` 时停在 `waiting-confirm`，未确认零写入；带 `overwriteWithRefs` 后才覆盖；纯新增时不发该查询** |
| SiyuanSyncManager | 自动推送 30 秒防抖（5 次保存只触发 1 次）；命中保护时零写入并给出待处理原因；未配置时不发网络请求；**去向未确认时缺少 `targetNotebookId` 的确认被拒绝；确认后 `target` 落盘，再次推送不再要求选择去向；`createNotebook` 只经该频道、不经任何同步路径**；**命中 `inbound-refs` 的自动推送零写入并给出常驻提示；确认请求缺少 `overwriteWithRefs` 时被拒绝** |
| 现有测试的扩展 | `config-store`：`siyuan` 段缺省、保留、Token 清除语义；`ipc-contract`：新频道同时出现在 preload 与 handlers（现有循环自动覆盖）；`note-service`：`snapshotToTrash`；`mcp-tools`：`get_note` 带关联信息且不含 Token |

渲染层没有测试环境（node 环境、无 jsdom），界面靠手工验证。手工验证**一律按第 8 节的隔离约定执行**：先 `npm run build`，再用独立的 `--user-data-dir` 启动，思源地址只指向本机假思源；步骤写进 T04 的完成判定。

#### 1.17 界面落位

- **顶栏**：新增「推送到思源」「从思源拉取」两个按钮（一次点击可达，P0-24），右侧一个状态入口（状态点 + 上次结果摘要；进行中显示进度）。未配置时点击给出「请先在设置中配置思源地址与 Token」并打开设置。未通过测试（含只读实例、版本过低）时两个按钮置灰，点击时说明原因。
- **设置弹窗**：在「媒体目录布局」之后新增「思源笔记同步」区：思源地址、API Token（掩码输入 + 显示切换 + 获取位置提示「在思源 设置 → 关于 中查看 API token」+ 清除）、「测试连接」及其结果、自动推送开关、三个保护阈值。全部复用现有表单行样式。
- **同步面板**（新组件 `SiyuanSyncPanel`，非模态，可随时关闭）：① 动作与拉取范围（已关闭的笔记本置灰并标注「已关闭」，加密笔记本置灰并标注「已加密」；未勾选任何笔记本时「开始拉取」不可用，P0-15；笔记本列表在面板打开时经 `siyuan:listNotebooks` 取得，记住上次勾选）；② 预览（新增 / 更新 / 删除 / 冲突 / 跳过篇数，媒体文件数与总大小；将删除的数量单列一行；「内部块被引用」的篇数与处数单列一行，逐篇可展开看文档标题与引用处数，可点击定位）；命中删除时按钮为「不删除，其余继续」「确认同步」，达到批量阈值时「确认同步」不删除并另出现「仍然删除」（见 1.7）；③ 去向选择（仅命中去向未确认时出现）：笔记本下拉列表（已关闭、已加密的置灰）+「新建专用笔记本」的名称输入框与按钮——按钮只在用户点击时调用 `siyuan:createNotebook`，成功后新笔记本出现在列表中并被选中，不自动开始同步；④ 进行中（进度条、速度、剩余时间、取消）；⑤ 结果（汇总、可点击的问题项）。
- **`inbound-refs` 的确认界面**（预览命中该原因时出现，S11）：
  - 提示（醒目样式，位于预览上方；前半句与 PRD P0-06 的验收文案逐字一致）：「{N} 篇文档的内部块被其他文档引用，覆盖后这些块引用会失效；指向文档本身的引用不受影响。」若这 N 篇里有 K 篇是冲突文档，追加一句：「其中 {K} 篇是冲突文档，选择「以本地为准」时才会覆盖。」
  - 说明行（次要文字）：「能检测到的是块引用和单块嵌入。已关闭笔记本中的引用、以链接形式指向段落的内容无法检测。」
  - 按钮：主按钮由「确认同步」改为「**继续覆盖**」，另有「取消」。点「继续覆盖」即以 `overwriteWithRefs: true` 发确认请求，`decision` 仍按 1.7 的规则取值；其余原因所需的控件（「不删除，其余继续」、批量阈值下的「仍然删除」、冲突取舍、去向选择）照常显示。用户点之前两侧零写入。
  - 自动推送的常驻提示：「自动推送已暂停：{N} 篇文档的内部段落被引用，待手动推送确认」。
- **阅读区**（`ViewerEditor`）：已同步笔记显示来源路径（如「工作笔记 / 项目 / 某文档」，P1-13）与「含不完整内容」「媒体不完整」徽标（P0-14、P0-19）。
- 新增样式类控制在最小范围：`sync-alert`（整体性错误的醒目提示）、`sync-scope-list`、`sync-result-list`、`badge-warn`、`badge-sync`。

---

### 2. 文件清单

标注：`[新增]` / `[修改]`。路径相对项目根目录。

```
knowledge-base/
├── package.json                                  [修改] 版本号 0.5.1 → 0.6.0
├── README.md                                     [修改] P1-12：手动导入会丢图片与视频，引导使用本功能
├── CHANGELOG.md                                  [修改] 0.6.0 条目
└── src/
    ├── shared/
    │   ├── types.ts                              [修改] 同步相关的全部类型（SiyuanConfig、SyncPlan、SyncProgress 等）
    │   ├── constants.ts                          [修改] 阈值默认值、超时、防抖、属性名、记录文件名、最低版本、删除可恢复开关
    │   └── ipc.ts                                [修改] 9 个新频道、载荷类型、KbApi 新方法
    ├── core/
    │   ├── siyuan/                               [新增] 同步领域模块（纯 TS，不依赖 electron）
    │   │   ├── siyuan-client.ts                  [新增] HTTP 客户端、传输接口、错误归类、流式上传与下载
    │   │   ├── siyuan-sync-store.ts              [新增] .kbmeta/siyuan-sync.json 读写、重建、墓碑
    │   │   ├── siyuan-sync-planner.ts            [新增] 纯函数：计划、保护规则、指纹、SQL 拼接
    │   │   ├── siyuan-convert.ts                 [新增] 纯函数：双向内容转换、清洗、文档 ID 生成
    │   │   ├── siyuan-sync-engine.ts             [新增] 编排：预检、执行、取消、续跑
    │   │   └── __tests__/
    │   │       ├── fake-siyuan-server.ts         [新增] 内存版假思源（127.0.0.1 随机端口，可注入故障）
    │   │       ├── siyuan-client.test.ts         [新增]
    │   │       ├── siyuan-sync-store.test.ts     [新增]
    │   │       ├── siyuan-sync-planner.test.ts   [新增]
    │   │       ├── siyuan-convert.test.ts        [新增]
    │   │       └── siyuan-sync-engine.test.ts    [新增]
    │   ├── note-service.ts                        [修改] create/update 增加「保留更新时间」选项；新增 snapshotToTrash
    │   └── __tests__/
    │       ├── fixtures.ts                       [修改] 测试环境装配 SiyuanSyncStore
    │       └── note-service.test.ts              [修改] 覆盖新增选项与方法
    ├── main/
    │   ├── siyuan-sync-manager.ts                [新增] 单任务、进度推送、自动推送防抖、引擎装配（不依赖 electron）
    │   ├── __tests__/
    │   │   ├── siyuan-sync-manager.test.ts       [新增]
    │   │   └── config-store.test.ts              [修改] siyuan 段
    │   ├── config-store.ts                       [修改] siyuan 段的规范化与补丁合并（Token 保持/清除语义）
    │   ├── ipc-handlers.ts                       [修改] 9 个频道注册、config:get 掩码、进度转发、AppContext.sync
    │   └── index.ts                              [修改] 默认配置；目录监听接入自动推送；退出前取消
    ├── preload/
    │   └── index.ts                              [修改] 8 个请求方法 + onSyncProgress
    ├── renderer/
    │   ├── api/kb.ts                             [修改] 类型化包装
    │   ├── state/store.ts                        [修改] config 类型改为 AppConfigPublic；同步运行态与总览
    │   ├── App.tsx                               [修改] 顶栏入口、面板挂载、进度订阅
    │   ├── components/
    │   │   ├── SiyuanSyncPanel.tsx               [新增] 同步面板
    │   │   ├── SettingsDialog.tsx                [修改] 「思源笔记同步」区
    │   │   └── ViewerEditor.tsx                  [修改] 来源路径与状态徽标
    │   └── styles/global.css                     [修改] 少量新样式类
    └── mcp/
        ├── server.ts                             [修改] ToolContext 增加只读的同步记录读取器
        ├── bin.ts                                [修改] 装配读取器
        ├── tools-read.ts                         [修改] get_note 返回 siyuan 关联信息（P1-11）
        └── __tests__/mcp-tools.test.ts           [修改] 关联信息断言与 Token 不泄漏断言
```

合计：新增 14 个文件，修改 24 个文件。不新增依赖，不改 `electron.vite.config.ts`、`tsconfig*.json`、`electron-builder.yml`。

---

### 3. 数据结构与接口

完整类图见同目录 `class-diagram.mermaid`。

```mermaid
classDiagram
    direction LR

    class SiyuanConfig {
        <<data>>
        +string baseUrl
        +string token
        +boolean autoPush
        +SiyuanThresholds thresholds
        +SiyuanConnectionState connection
    }
    class SyncStoreData {
        <<data>>
        +number version
        +string vaultId
        +string endpointFp
        +SyncTrust trust
        +SyncTarget target
        +Map~string~SyncItem~ items
        +Map~string~AssetRecord~ assets
        +Map~string~MediaRecord~ mediaLocal
        +Map~string~Tombstone~ tombstones
        +SyncRunSummary[] lastRuns
    }
    class SyncItem {
        <<data>>
        +string noteId
        +string docId
        +string notebookId
        +string hPath
        +string origin
        +string state
        +string syncedHash
        +string syncedRemoteUpdated
        +boolean rebuilt
        +SyncItemFlags flags
    }
    class SyncPlan {
        <<data>>
        +string direction
        +SyncPlanItem[] items
        +SyncPlanCounts counts
        +string[] confirmReasons
        +boolean deleteAllowed
        +boolean batchDeleteProtected
    }
    class SiyuanTransport {
        <<interface>>
        +request(SiyuanTransportRequest) Promise~SiyuanTransportResponse~
    }
    class NodeHttpTransport {
        -SiyuanTransportOptions opts
        +request(SiyuanTransportRequest) Promise~SiyuanTransportResponse~
    }
    class SiyuanError {
        +SiyuanErrorKind kind
        +number httpStatus
    }
    class SiyuanClient {
        -string baseUrl
        -SiyuanTransport transport
        +probeCapabilities() Promise~SiyuanCapabilities~
        +lsNotebooks() Promise~SiyuanNotebook[]~
        +createNotebook(string) Promise~SiyuanNotebook~
        +sql(string) Promise~SiyuanRow[]~
        +flushTransaction() Promise~void~
        +createDocByParent(CreateDocRequest) Promise~string~
        +updateBlock(string, string) Promise~void~
        +renameDocByID(string, string) Promise~void~
        +removeDocByID(string) Promise~void~
        +setBlockAttrs(string, AttrMap) Promise~void~
        +getBlockAttrs(string) Promise~AttrMap~
        +exportMdContent(string) Promise~ExportResult~
        +createDocHistory(string) Promise~void~
        +countHistory(string, string) Promise~number~
        +uploadAsset(UploadRequest) Promise~UploadResult~
        +downloadFile(string, string) Promise~void~
    }
    class SiyuanSyncStore {
        -SyncStoreData state
        +load() Promise~SyncLoadResult~
        +save() Promise~void~
        +getAssociation(string) SyncAssociation
    }
    class SyncPlanner {
        <<utility>>
        +planSync(PlanInput) SyncPlan
        +evaluateProtections(SyncPlan, SiyuanThresholds) ProtectionResult
        +computeDeletePermit(DeleteGuardContext) DeletePermit
        +noteFingerprint(Note) string
        +buildIdInClause(string[]) string
    }
    class MarkdownConverter {
        <<utility>>
        +toSiyuanMarkdown(string, MediaMapping[]) ConversionResult
        +fromSiyuanMarkdown(string, MediaMapping[]) ConversionResult
        +extractLocalMediaRefs(string) LocalMediaRef[]
        +extractRemoteAssetRefs(string) RemoteAssetRef[]
        +sanitizeDocTitle(string) TitleResult
        +sanitizeTags(string[]) TagsResult
        +newDocId(Date, string) string
    }
    class SiyuanSyncEngine {
        -SiyuanSyncStore store
        -SiyuanClient client
        -SyncEngineDeps deps
        +precheck(SyncDirection, SyncOptions) Promise~SyncRun~
        +resume(string, SyncDecision) Promise~SyncRun~
        +cancel(string) void
        -executePlan(SyncPlan) Promise~SyncRun~
        -ensureHistory(string[]) Promise~boolean~
        -applyRemote(SyncPlanItem) Promise~void~
        -applyLocal(SyncPlanItem) Promise~void~
    }
    class SiyuanSyncManager {
        -SiyuanSyncEngine engine
        +testConnection() Promise~SiyuanConnectionResult~
        +listNotebooks() Promise~SiyuanNotebook[]~
        +createNotebook(string) Promise~SiyuanNotebook~
        +start(SyncStartPayload) Promise~SyncRunSnapshot~
        +confirm(SyncConfirmPayload) Promise~SyncRunSnapshot~
        +cancel(string) Promise~void~
        +getOverview() SyncOverview
        +getAssociations(string[]) Map~string~SyncAssociation~
        +notifyLocalChanged(string[]) void
    }
    class ConfigStore {
        +get() AppConfig
        +replace(AppConfig) AppConfig
    }
    class VaultWatcher {
        +start() void
        +stop() void
    }
    class NoteService {
        +listAll() Promise~Note[]~
        +create(Note, CreateOptions) Promise~Note~
        +update(string, Note, number, UpdateOptions) Promise~Note~
        +delete(string) Promise~void~
        +snapshotToTrash(Note, string) Promise~Note~
    }
    class MediaService {
        +saveImage(string, Buffer, string) Promise~string~
        +saveVideoByCopy(string, string) Promise~string~
        +saveAudioByCopy(string, string) Promise~string~
    }
    class SearchService {
        +reindexDoc(string) Promise~void~
    }
    class VaultService {
        +resolveSafe(string) string
        +listNoteFiles() Promise~string[]~
    }
    class SafeFs {
        +atomicWrite(string, string) Promise~void~
    }
    class McpGetNote {
        +handler(ToolArgs) Promise~ToolResult~
    }

    SiyuanSyncManager --> SiyuanSyncEngine : 创建并驱动，同一时刻仅一个任务
    SiyuanSyncManager ..> SiyuanClient : 测试连接
    SiyuanSyncManager ..> ConfigStore : 读取配置，Token 只在主进程
    VaultWatcher ..> SiyuanSyncManager : kb:changed 触发自动推送
    SiyuanSyncEngine --> SiyuanSyncStore : 读写同步记录
    SiyuanSyncEngine --> SiyuanClient : 调用思源接口
    SiyuanSyncEngine ..> SyncPlanner : 调用纯函数
    SiyuanSyncEngine ..> MarkdownConverter : 调用纯函数
    SiyuanSyncEngine --> NoteService : 本地笔记读写
    SiyuanSyncEngine --> MediaService : 媒体落盘
    SiyuanSyncEngine --> SearchService : 写入后重建索引
    SiyuanClient --> SiyuanTransport : 注入
    NodeHttpTransport ..|> SiyuanTransport : 实现
    SiyuanClient ..> SiyuanError : 错误归类为中文原因
    SiyuanSyncStore --> VaultService : 定位 .kbmeta 目录
    SiyuanSyncStore --> SafeFs : 原子写
    SiyuanSyncStore ..> SyncStoreData : 持久化
    SyncStoreData *-- SyncItem : 每条同步笔记一项
    SyncPlanner ..> SyncPlan : 产出
    McpGetNote ..> SiyuanSyncStore : 只读关联信息 P1-11
    NoteService --> VaultService
    NoteService --> SafeFs
    MediaService --> VaultService
```

**IPC 契约**（频道名须匹配现有测试的正则 `^[a-z]+:[a-zA-Z]+$`）

| 频道 | 方向 | 请求 | 响应 |
|------|------|------|------|
| `siyuan:testConnection` | 请求 | 无（用已保存配置） | `SiyuanConnectionResult` |
| `siyuan:listNotebooks` | 请求 | 无 | `SiyuanNotebook[]` |
| `siyuan:createNotebook` | 请求 | `{ name }` | `SiyuanNotebook`（仅用户在去向选择里点击「新建专用笔记本」时调用，P0-07） |
| `siyuan:start` | 请求 | `{ direction, mode, notebookIds? }` | `SyncRunSnapshot`（预检后返回；命中保护时状态为 `waiting-confirm`） |
| `siyuan:confirm` | 请求 | `{ runId, decision, conflictChoice?, overwriteLossy?, targetNotebookId?, overwriteWithRefs? }`。`decision` 取 `confirm`（确认同步）/ `skip-deletes`（不删除，其余继续）/ `proceed-with-delete`（仍然删除），语义见 1.7；`targetNotebookId` 在命中去向未确认时必填；`overwriteWithRefs` 在命中 `inbound-refs` 时必须为 `true`，否则请求被拒绝 | `SyncRunSnapshot` |
| `siyuan:cancel` | 请求 | `{ runId }` | 无 |
| `siyuan:getOverview` | 请求 | 无 | `{ run, lastRuns, autoPushHint }`（面板打开、应用启动时拉取，避免漏掉订阅前的进度） |
| `siyuan:getAssociations` | 请求 | `{ ids }` | `Map<noteId, SyncAssociation>`（来源路径与徽标） |
| `siyuan:progress` | 推送 | — | `SyncProgress` |

`siyuan:progress` 的发送放在 `main/ipc-handlers.ts`（与现有 `video:progress` 同样的做法），这样现有的 `ipc-contract` 测试无需改动即可通过：该测试要求非推送频道的键出现在 `ipc-handlers.ts`，而 `VideoProgress` 的先例说明在 handlers 里发送即可。

**对现有代码的最小改动点**

- `NoteService.create(note, options?)` 与 `update(id, patch, baseMtimeMs, options?)` 增加 `preserveUpdatedAt`：现有 `buildMeta` 与 `update` 都把 `updatedAt` 写成当前时间（`src/core/note-service.ts:108`、`src/core/frontmatter.ts:169`），拉取需要保留思源的更新时间（P0-17）。选项缺省时行为不变，现有调用方与 MCP 不受影响。
- `NoteService.snapshotToTrash(note, label)`：以新 UUID 生成一条回收站条目，标题加「（同步覆盖前的版本）」。之所以不能直接往 `.trash/<原ID>.md` 放副本：现有 `listTrashFiles` 会列出它，而 `restore(id)` 只认 `.trash/<id>.md` 这个文件名，副本将无法经界面还原。
- `AppState.config` 与 `kb.getConfig()` 的类型改为 `AppConfigPublic`。只有 `siyuan.token` / `hasToken` 两处与 `AppConfig` 不同，现有读取 `kbRoot` / `mediaLayout` / `mcp` 的代码无需改动。

---

### 4. 程序调用流程

完整时序图见同目录 `sequence-diagram.mermaid`。

```mermaid
sequenceDiagram
    autonumber
    participant U as 用户
    participant R as 渲染层（同步面板）
    participant M as SiyuanSyncManager（主进程）
    participant E as SiyuanSyncEngine（core）
    participant P as SyncPlanner（纯函数）
    participant C as SiyuanClient
    participant K as SiyuanSyncStore（.kbmeta）
    participant L as NoteService / MediaService
    participant Y as 思源 v3.9.0

    rect rgb(232, 245, 243)
    Note over U,Y: A 推送：预检 → 预览确认 → 执行 → 结果
    U->>R: 点击「推送到思源」
    R->>M: siyuan:start(direction=push, mode=manual)
    M->>M: 校验配置与连接状态，未配置则不发网络请求
    M->>E: precheck(push)
    E->>C: probeCapabilities()
    C->>Y: version、lsNotebooks、SQL 探测、只读探测、时区偏移
    Y-->>C: 版本、笔记本、能力
    E->>K: load()，记录缺失则先按笔记 ID 找回身份再重建，并标记身份不可信
    E->>L: listAll()
    E->>P: noteFingerprint(每篇笔记及其媒体)
    E->>C: sql(按已记录文档 ID 批量取 updated、标题、custom-kb 属性)
    C->>Y: POST /api/query/sql，显式 LIMIT 分页取全
    Y-->>C: 文档行
    E->>C: sql(refs 表，本地有变化的文档被其他文档引用的内部块数)
    Y-->>C: 每篇文档的引用数
    E->>P: planSync(本地快照, 思源快照, 同步记录, 保护上下文)
    P-->>E: SyncPlan，含 confirmReasons、deleteAllowed、batchDeleteProtected
    alt 命中保护条件（首次、冲突、含删除、大规模、身份不可信、内部块被引用）
        E-->>M: SyncRun(state=waiting-confirm)
        M-->>R: 返回预览并推送 siyuan:progress
        R->>U: 展示「将更新 N 篇、将删除思源中 M 篇」，去向未确认时另示去向选择
        R->>U: 内部块被引用时提示「N 篇文档的内部块被其他文档引用，覆盖后这些块引用会失效」
        U->>R: 选择去向笔记本，或点击「新建专用笔记本」
        R->>M: siyuan:createNotebook(name)，仅用户点击新建时
        U->>R: 确认同步 / 仍然删除 / 冲突取舍 / 继续覆盖 / 取消
        R->>M: siyuan:confirm(runId, decision, targetNotebookId, overwriteWithRefs)
        M->>E: resume(runId, decision)
    else 常规小范围变更
        E->>E: 自动继续，不停顿
    end
    loop 媒体：仅新增或内容有变化的文件
        E->>C: uploadAsset(流式 multipart，带进度)
        C->>Y: POST /api/asset/upload
        Y-->>C: succFiles 的 path
        E->>K: save()，逐文件落盘，可续跑
    end
    E->>C: ensureHistory(将覆盖或删除的文档)
    C->>Y: POST /api/history/createDocHistory
    E->>C: countHistory(确认快照已入历史索引)
    loop 写入：逐篇
        E->>K: save()，先落盘意图 creating / updating / deleting-remote
        E->>C: createDocByParent 或 updateBlock（标题有变再 renameDocByID）或 removeDocByID
        C->>Y: 单事务写入，文档 ID 不变
        E->>C: setBlockAttrs(tags 与 custom-kb 身份、状态)
        E->>K: save()，写回 syncedHash、syncedRemoteUpdated
    end
    E->>C: flushTransaction() 后 sql(回读 updated)
    E->>K: save()，写入 lastRuns 与身份可信状态
    E-->>M: SyncRun(state=completed)
    M-->>R: siyuan:progress(结果)
    R->>U: 展示结果，失败与冲突项可点击定位
    end

    rect rgb(255, 248, 235)
    Note over U,Y: B 拉取：含删除确认与清单完整性保护
    U->>R: 勾选笔记本，点击「开始拉取」
    R->>M: siyuan:start(direction=pull, notebookIds)
    M->>E: precheck(pull)
    E->>C: lsNotebooks()，已关闭或未勾选的笔记本记为清单不完整
    E->>C: sql(所选笔记本全部文档，分页取全)
    E->>P: planSync(...)
    P-->>E: SyncPlan，思源已删除的文档为 trash-local 且必须确认
    E-->>M: SyncRun(state=waiting-confirm)，含删除必停
    M-->>R: 预览「将把 N 篇笔记移入回收站」
    U->>R: 确认同步 / 仍然删除 / 冲突取舍 / 取消
    R->>M: siyuan:confirm(runId, decision)
    M->>E: resume(runId, decision)
    loop 新增或更新的文档
        E->>C: exportMdContent(yfm=false, addTitle=false, refMode=2)
        E->>P: 降级检测（数据库、画板、闪卡、块引用、嵌入块）
        loop 文档引用的资源
            E->>C: downloadFile(/data/assets/...)，流式下载
        end
        E->>L: create / update，保留思源时间，覆盖前旧版本存入回收站
        E->>C: setBlockAttrs(custom-kb 身份与状态)
        E->>K: save()
    end
    E->>C: sql(将移入回收站的文档 ID 在全部笔记本复查)
    loop 复查确认已在思源删除的文档
        E->>L: delete(noteId)，移入 .trash 可还原
        E->>K: save()，写入 tombstones
    end
    E-->>M: SyncRun(state=completed)
    end

    rect rgb(244, 246, 249)
    Note over U,Y: C 取消、中断与续跑
    U->>R: 点击「取消同步」
    R->>M: siyuan:cancel(runId)
    M->>E: cancel(runId)
    E->>C: abort()，中断进行中的请求
    E->>K: save()，已完成项保留
    E-->>M: SyncRun(state=cancelled，已完成 N/M)
    Note over E,K: 应用退出或断网时运行记为 interrupted，意图已随每一步落盘
    U->>R: 再次点击推送
    R->>M: siyuan:start(direction=push)
    M->>E: precheck(push) 后 resume
    E->>C: 按已落盘的 docId 复核，documentIDConflict 视为已创建
    E->>E: 仅重传未完成的笔记与媒体
    end

    rect rgb(243, 242, 250)
    Note over L,Y: D 自动推送（默认关闭，只处理新增与更新）
    L-->>M: VaultWatcher kb:changed（界面保存或 MCP 写入）
    M->>M: 30 秒防抖，连续改动合并为一次
    M->>E: precheck(push, mode=auto, allowDelete=false)
    alt 命中保护条件（冲突、待删除、大规模、不可写、去向未确认、内部块被引用）
        E-->>M: 不做任何写入，返回待处理原因
        M-->>R: 常驻提示，如「1 篇删除待手动推送」「2 篇内部段落被引用，待手动推送确认」
    else 常规变更
        E->>E: 自动执行新增与更新
    end
    end
```

---

### 5. Anything UNCLEAR

G1 设计门评审（2026-12-12）已对下列各项作出裁定。**裁定即设计**：工程师按每条的「裁定」实现，不再按「假设」理解。

1. **P0-06「反链与块引用仍可跳转」的范围**。思源侧【已核实】：用 `updateBlock` 更新文档会重新生成文档内全部子块的 ID。指向**文档本身**的引用、反链不受影响；指向文档**内部某个块**的引用在覆盖后会失效。**裁定**：做成与 `conflict`、`has-delete` 同级的显式保护，不能只在预览里笼统提示。**设计**：`inbound-refs` 与 S11（1.9）。验收口径：指向文档本身的引用不受影响；指向内部块的引用在用户确认「继续覆盖」后允许失效，未确认时该篇零写入。PRD P0-06 已写入该保护与验收文案。
2. **「一次完整同步成功后才恢复删除跟随」是按方向还是按整体**。**裁定**：按方向——推送的完整成功只恢复推送方向，拉取同理。理由：两个方向各自依赖不同侧的清单，一个方向成功不能证明另一个方向的清单可信。**设计**：1.7 保护 ③ 的 `trust.pushDeleteFollow` 与 `trust.pullDeleteFollow` 各自恢复。
3. **记录丢失后，「已彻底删除」与「从未拉取过」无法区分**。记录丢失后只能依靠思源侧的 `custom-kb-note-id` 标记重建：带标记的文档不会让本地已删除的笔记复活；不带标记的内容一律当作新增。若标记本身没写成功（例如创建文档后、写属性前被中断），就分不清「本地已彻底删除」与「从未同步过」。**裁定**：接受该限制。**设计**：1.8 先按笔记 ID 找回身份；预览提示文案见本节末。PRD P0-08 已写入该限制与验收文案。
4. **加密与已锁定的笔记本本期不支持**。PRD 未提及。**裁定**：设计不变；PRD 已由产品经理对齐（「本期限制」第 1 条）。**设计**：在推送去向与拉取范围里置灰并标注「已加密」。依据：加密笔记本不支持标签，且多数接口要求先解锁（`kernel/model/blockial.go:415-423`）。
5. **只读实例连拉取也不可用**。PRD 最初只写了「只读时推送被拦截」。思源侧【已核实】：变更检测所依赖的 SQL 接口在只读模式下同样被拦截，`listDocTree` 也要求可写。**裁定**：设计不变；PRD 已由产品经理对齐（P0-02：只读实例推送与拉取都不可用）。**设计**：只读实例提示「已连接，但该实例为只读模式：无法推送，也无法拉取」，推送与拉取都不可发起。OQ8 已定为普通模式，应不影响用户。
6. **思源所在机器的时区**。P0-17 要求时间误差 ≤ 1 秒。`created/updated` 是思源所在机器的本地时间，需要知道它的时区才能换算成 UTC。**裁定**：保留现设计。**设计**：用 SQL 的 `localtime` 探测【未在真实实例验证】，失败时退回本机时区并在结果中注明。若 NAS 与电脑同时区（多数情况），回退也准确。
7. **非媒体附件与不支持的音视频格式**。PRD 只要求图片、视频、音频。**裁定**：设计不变；PRD 已由产品经理对齐（「本期限制」第 2 条）。**设计**：PDF、压缩包等附件以及 `MediaService` 扩展名白名单之外的格式，原位置留占位并列入结果，不下载。
8. **冲突取舍的粒度**。PRD 面板是「以本地为准 / 以思源为准」两个按钮。**裁定**：一次选择作用于本次同步的全部冲突篇，不做逐篇取舍。**设计**：`conflictChoice` 一次传入（1.9）。
9. **画板在 Markdown 导出中的确切输出**【未核实】。**裁定**：待真实环境取样，设计不变。**设计**：1.10 的占位规则；验证清单 C2 取样后如需调整，只改转换规则表。
10. **历史类接口不在公开 API 参考文档内**（见 1.13）。在 v3.9.0 上可用，但思源升级后的行为不在官方承诺内。**裁定**：本期接受该风险，不做 R4 的本地兜底副本（与 PRD P0-13 一致，控制范围）。**设计**：失效时的表现是「无法确认快照 → 该篇不覆盖并报出原因」，不会损坏数据；附一 R4 已注明。
11. **应用启动时是否自动补推「关闭期间的改动」**。P0-23 只描述了「保存后 30 秒」。**裁定**：采纳——开关开启时，应用启动后调度一次自动推送。**设计**：1.4「自动推送与目录监听的协作」。
12. **含子文档的文档不自动删除**（1.7 的额外护栏）。PRD 未覆盖。**裁定**：采纳——不删除并提示用户手动处理，避免连带删除未同步的子文档。
13. **标签含逗号**。思源按逗号切分标签。**裁定**：采纳——逗号替换为「、」并逐条列入结果。
14. **去向笔记本后来被关闭或删除**。**裁定**：采纳——推送在预检阶段停下并提示重新选择去向，不自动新建笔记本（与 OQ1 一致）。

**第 3 条的预览提示文案**（同步记录丢失后重建身份的那一次同步，显示在预览顶部；其中「将新增的均为从未同步过的文档」与 PRD P0-08 的验收文案逐字一致）

- 身份已找回（有本地笔记能与思源文档对上）：
  「本机同步记录曾丢失，已根据思源文档上的同步标记重建。将新增的均为从未同步过的文档（本次新增 N 篇），请先核对预览再确认。本次不会执行任何删除。」
- 身份未找回（没有本地笔记能对上）：
  「本机同步记录丢失，且无法从思源文档的同步标记找回身份。将新增的均为从未同步过的文档（本次新增 N 篇）。本次不会执行任何删除。」
- 拉取方向存在「带标记但本地没有对应笔记」的文档时，上面两种情况都追加一句（M 为 0 时不显示）：
  「思源中带同步标记、但本地没有对应笔记的 M 篇文档不会被拉取，只在结果中列出。」

N 取预览的新增篇数，为 0 时括号省略；M 取「带标记但本地没有对应笔记」的文档数。

与 PRD P0-08 验收的对应：「带身份标记的文档零自动拉取、只在结果中列出」指**带标记但本地没有对应笔记**的文档。能按笔记 ID 对上本地笔记的文档，属于 P0-08 要求的「从思源侧重新识别已同步文档」，照常按增量处理：未变化的不写，有变化的在确认后更新。

**仍然开放的事项**（不影响 T02、T03 开工）

1. 第 9 条的画板导出形态：等真实环境取样，由主理人另行安排。
2. 【未核实】项：反向代理的请求体上限、v3.9.0 新闪卡格式的检测方式、SQLite `localtime` 时区探测、富文本标题的适用范围、`inbound-refs` 查询的实测耗时。对应的验证项都在附二。
3. 1.9 边界表里「查不到」的五类引用：本期如实说明、不做检测。若主理人认为需要覆盖 `siyuan://blocks/` 超链接，另立任务评估。

---

## Part B：任务分解

### 6. 依赖包清单

```
（无新增）
- node:http / node:https: 思源 HTTP 客户端与流式上传（Node 内置）
- node:crypto: SHA-256 指纹与哈希（Node 内置）
- gray-matter@^4.0.3: 已有依赖，仅在需要解析带 front-matter 的文本时复用
```

不引入 YAML 解析新包：拉取时显式要求思源不输出 front-matter，兜底剥离复用现有 `FrontmatterCodec`。不引入 multipart 解析包：生产代码只「写」multipart（手工拼接），测试里的假思源只需按分隔符切分取文件段，几十行即可。

### 7. 任务列表（按依赖排序，共 5 个）

| Task ID | 名称 | 文件数 | Dependencies | Priority |
|---------|------|:--:|--------------|----------|
| T01 | 同步基础设施：共享契约、配置、同步记录、思源客户端与连接 | 14 | 无 | P0 |
| T02 | 同步计划与内容转换（纯函数） | 4 | T01 | P0 |
| T03 | 同步引擎与主进程编排：推送、拉取、删除同步、自动推送 | 10 | T01、T02 | P0 |
| T04 | 渲染层：设置区、同步面板、顶栏入口与进度 | 6 | T01 | P0 |
| T05 | MCP 只读关联、来源路径展示、文档与集成回归 | 8 | T01；集成回归部分需 T03、T04 | P0 / P1 |

**T01 同步基础设施：共享契约、配置、同步记录、思源客户端与连接**

- 新增：`src/core/siyuan/siyuan-client.ts`、`src/core/siyuan/siyuan-sync-store.ts`、`src/core/siyuan/__tests__/fake-siyuan-server.ts`（先实现连接与查询子集）、`src/core/siyuan/__tests__/siyuan-client.test.ts`、`src/core/siyuan/__tests__/siyuan-sync-store.test.ts`、`src/main/siyuan-sync-manager.ts`
- 修改：`src/shared/types.ts`、`src/shared/constants.ts`、`src/shared/ipc.ts`、`src/preload/index.ts`、`src/main/config-store.ts`、`src/main/__tests__/config-store.test.ts`、`src/main/ipc-handlers.ts`、`src/main/index.ts`
- 完成判定：
  1. `npm run typecheck` 与 `npm test` 全绿，`ipc-contract` 测试覆盖 9 个新频道。
  2. 「测试连接」对假思源能区分成功、401、超时、只读、版本过低、SQL 不可用六种结果，文案与 1.13 一致，全程不超过 10 秒。
  3. `siyuan:createNotebook` 对假思源能创建成功并返回笔记本对象；名称超长或实例只读时返回中文原因（有测试）。除此之外，应用没有任何创建笔记本的路径。
  4. `config:get` 返回值里 Token 恒为空串且 `hasToken` 正确；`config:set` 省略 Token 时保持不变、传空串时清除（有测试）。
  5. 同步记录能原子写入与读回；人为写坏后下次加载会把坏文件隔离、新建空记录并标记身份不可信（有测试）。
  6. `siyuan:start / confirm / cancel` 三个频道已注册，在引擎接入前（T03）返回中文的「同步引擎尚未接入」错误——这是 T01 与 T03 之间的显式过渡状态，不是遗留占位；T03 的完成判定里会替换它。
  7. 不配置思源时，现有全部测试通过，笔记文件没有任何变化。

**T02 同步计划与内容转换（纯函数）**

- 新增：`src/core/siyuan/siyuan-sync-planner.ts`、`src/core/siyuan/siyuan-convert.ts`、`src/core/siyuan/__tests__/siyuan-sync-planner.test.ts`、`src/core/siyuan/__tests__/siyuan-convert.test.ts`
- 完成判定：
  1. 1.16 列出的 SyncPlanner 与 MarkdownConverter 用例全部通过，**六条删除保护逐条有对应用例**（含阈值边界：100 篇删 9 篇不触发、删 10 篇触发；50% 更低时以 50% 为准）。**`inbound-refs` 的用例齐全**：命中；仅有指向文档本身的引用时不命中；同文档自引用不命中；冲突篇计入篇数与处数；纯新增与拉取方向的计划不出现该原因（S11）。
  2. 两个文件不 import 任何做 IO 的模块（可用测试断言源码的 import 列表）。
  3. SQL 拼接对不符合 `^\d{14}-[0-9a-z]{7}$` 的 ID 一律抛错（有测试）。

**T03 同步引擎与主进程编排：推送、拉取、删除同步、自动推送**

- 新增：`src/core/siyuan/siyuan-sync-engine.ts`、`src/core/siyuan/__tests__/siyuan-sync-engine.test.ts`、`src/main/__tests__/siyuan-sync-manager.test.ts`
- 修改：`src/core/note-service.ts`、`src/core/__tests__/note-service.test.ts`、`src/core/__tests__/fixtures.ts`、`src/core/siyuan/__tests__/fake-siyuan-server.ts`（补齐文档写入、资源上传下载、历史、引用行、故障注入，并提供独立启动入口）、`src/main/siyuan-sync-manager.ts`、`src/main/ipc-handlers.ts`、`src/main/index.ts`
- 完成判定：
  1. 1.16 列出的 SiyuanSyncEngine 与 SiyuanSyncManager 用例全部通过，对照安全不变量 S1–S11 每条至少一个用例。
  2. T01 的「同步引擎尚未接入」分支不再可达：`siyuan:start` 对假思源能走完「预检 → 预览 → 确认 → 执行 → 结果」全流程。
  3. 对照 PRD 的 P0-04、P0-06、P0-07、P0-08、P0-09、P0-11、P0-12、P0-16、P0-21 在假思源上的验收用例全部通过（删除同步的六条验收各一个用例；P0-06 含本地改标题后文档改名且 ID 不变、内部块被引用时未确认零写入而确认后才覆盖；P0-07 含去向未确认时缺少 `targetNotebookId` 被拒绝、确认后去向落盘；P0-08 含删除同步记录后按笔记 ID 找回身份、推送不重复建文档）。
  4. `NoteService` 新增选项缺省时行为不变：现有 `note-service`、`mcp-tools` 测试全部通过。
  5. 自动推送：5 次间隔保存只触发 1 次；命中保护时零写入并给出待处理原因（有测试），含命中 `inbound-refs` 时提示「N 篇文档的内部段落被引用，待手动推送确认」。

**T04 渲染层：设置区、同步面板、顶栏入口与进度**

- 新增：`src/renderer/components/SiyuanSyncPanel.tsx`
- 修改：`src/renderer/api/kb.ts`、`src/renderer/state/store.ts`、`src/renderer/App.tsx`、`src/renderer/components/SettingsDialog.tsx`、`src/renderer/styles/global.css`
- 完成判定：
  1. `npm run typecheck`、`npm run build` 通过。
  2. 手工验证**一律按第 8 节的隔离约定执行**：先 `npm run build`，再 `npx electron . --user-data-dir=<系统临时目录下的新目录>` 启动，思源地址只指向本机 `127.0.0.1` 的假思源；不得使用真实配置、真实知识库或真实思源。验证点：设置区「变更即保存」、失焦后重启应用配置仍在、地址非 http/https 时即时提示；Token 输入框提交后不回显；顶栏一次点击可发起推送或打开拉取范围；首次推送的去向选择既能选已有笔记本，也能点击新建专用笔记本，未确认前零写入；命中内部块引用时预览显示提示与「继续覆盖」按钮，未点之前零写入；面板关闭后顶栏仍显示进度；整体性错误醒目显示；可见文案全部为简体中文。
  3. 新增界面只使用现有的 `btn` / `form-row` / `badge` / `progress-*` 等样式类与第 1.17 节列出的少量新类，没有第二套按钮或输入框风格。
  4. 端到端的真实流程验证以 T03 完成为前提；若与 T02、T03 并行开发，这一部分顺延到 T05 的集成回归。

**T05 MCP 只读关联、来源路径展示、文档与集成回归**

- 修改：`src/mcp/tools-read.ts`、`src/mcp/server.ts`、`src/mcp/bin.ts`、`src/mcp/__tests__/mcp-tools.test.ts`、`src/renderer/components/ViewerEditor.tsx`、`README.md`、`CHANGELOG.md`、`package.json`
- 完成判定：
  1. MCP 工具仍是 9 个，名称与既有行为不变；`get_note` 对已同步笔记返回 `siyuan` 关联信息（是否已同步、所在笔记本、文档标题、来源路径、上次同步时间），未同步返回空；全部工具返回值中检索 Token 命中 0 处（有测试）。
  2. 阅读区显示来源路径与状态徽标。
  3. `npm run build` 产出 `dist-mcp/bin.js`，零新增依赖。
  4. README 的「思源笔记导入（手动）」注明会丢失图片与视频并引导使用本功能；`CHANGELOG` 有 0.6.0 条目；`package.json` 版本为 0.6.0。
  5. 集成回归：全量测试与 typecheck 通过；P0-25 的回归结论（不配置思源时笔记文件哈希不变）在临时知识库上有记录。**真实环境验证待主理人另行安排，不在本任务内完成**（附二由主理人在 QA 之后凭用户提供的地址、Token 与专用测试笔记本执行）。

### 8. 共享知识（跨文件约定）

```
进程与分层
- src/core/siyuan/ 不得 import electron；引擎的一切 IO 经构造函数注入（传输、时钟、哈希、文件服务）
- Token 只在 main 进程出现：SiyuanClient 通过 tokenProvider() 惰性取用；同步记录、IPC 返回值、MCP、日志里都不得出现
- 同一时刻只有一个同步任务；自动推送与手动同步共用 SiyuanSyncManager.current

IPC
- 频道命名 <域>:<动作>，须匹配 ^[a-z]+:[a-zA-Z]+$；响应统一走 IpcResult 信封
- 每个新频道必须同时出现在 shared/ipc.ts、preload/index.ts、main/ipc-handlers.ts（ipc-contract 测试自动校验）
- 推送频道在 ipc-handlers.ts 里经 webContents.send 发送（沿用 video:progress 的做法）

思源调用
- 统一经 SiyuanClient，不直接发 HTTP；请求头 Authorization: Token <token>
- /api/query/sql 一律显式写 LIMIT 与 OFFSET，并用 ORDER BY 保证稳定；自带 LIMIT 的语句内核按原文执行、不做截断判断（truncated 恒为 false），分页是否取全以本页行数是否等于 LIMIT 判定；结果列名即语句里的别名
- SQL 语句里只允许拼入通过 ^\d{14}-[0-9a-z]{7}$ 校验的 ID，单次 IN 不超过 400 个
- 写操作之后如需立刻读 SQL，先调用 /api/sqlite/flushTransaction
- 更新文档的固定顺序：createDocHistory → updateBlock →（标题有变）renameDocByID → setBlockAttrs → 回读 updated；renameDocByID 会刷新 updated，不得对笔记本文档调用
- createNotebook 只由 siyuan:createNotebook 频道触发（用户点击），同步引擎与管理器不得调用
- 预检阶段对「本地有变化且已有 docId」的文档查 refs 表（SQL 见 1.9），每批不超过 400 个；命中 inbound-refs 必停，确认请求必须带 overwriteWithRefs（S11）
- 思源时间（created/updated，14 位数字）是思源所在机器的本地时间，换算用预检取得的时区偏移
- 文档属性名统一为 custom-kb- 前缀的小写字母、数字、连字符
- 失败原因由本应用映射为中文，不把思源的英文原始报错直接展示

同步记录（.kbmeta/siyuan-sync.json）
- 只经 SiyuanSyncStore 读写，原子写；修改结构时递增 version 并写迁移
- 每个远端写操作之前先落盘意图（state），完成后再落盘结果
- 本地内容指纹 = SHA-256(规范化字符串)，字段顺序固定：title、tags（排序后）、type、url、summary、createdAt、body
- 记录丢失后先按笔记 ID 找回 vaultId：取 custom-kb-note-id 对得上本地笔记的行，其 custom-kb-vault-id 唯一才采纳；找不回则一行都不认领。禁止拿新生成的 vaultId 直接去认领

现有约定（保持不变）
- front-matter 键固定，时间戳 ISO 8601 UTC，媒体引用为 POSIX 风格相对路径
- 笔记与 MCP 写入一律经 NoteService（路径校验 + 原子写 + mtime 乐观锁）
- 界面文案全部简体中文；配置读写集中在 ConfigStore

验证与隔离（硬约定，工程师与 QA 都适用）
- 界面手工验证必须隔离：先 npm run build，再用 npx electron . --user-data-dir=<系统临时目录下的新目录> 启动
- 默认知识库在该数据目录的 kb/ 下（src/main/index.ts:52），天然落在临时目录里，不需要另选目录
- 假思源独立启动：npx tsx src/core/siyuan/__tests__/fake-siyuan-server.ts --port 16806（只监听 127.0.0.1，数据只在内存，重启即清空）
- 隔离实例的思源地址只能填 http://127.0.0.1:16806。端口刻意避开思源默认的 6806，防止误连本机可能运行的真实思源
- 禁止：用真实用户配置启动应用（即不带 --user-data-dir 启动）；读写真实应用数据目录与真实知识库；连接任何真实思源实例；在测试或验证中填入真实 Token
- 关闭验证实例只按 PID 关自己启动的那个进程，不得结束其他进程；验证结束删除自己建的临时目录
- 真实环境验证（附二）不在工程师与 QA 的职责内：待主理人在 QA 之后另行安排，不在本任务内完成
- 思源 v3.9.0 源码包只读留存，供查阅接口字段与内核行为：C:\Users\87110\AppData\Local\Temp\tmp.JVO1AHCLXz\v390\siyuan-3.9.0\
  内含 kernel/（内核源码）、docs/API.zh-CN.md、app/appearance/langs/zh-CN.json。只读使用：不修改、不删除、不编译运行；项目结束后由主理人清理
```

### 9. 任务依赖图

```mermaid
graph LR
    T01["T01 同步基础设施"] --> T02["T02 同步计划与内容转换"]
    T01 --> T03["T03 同步引擎与主进程编排"]
    T02 --> T03
    T01 --> T04["T04 渲染层界面"]
    T01 --> T05["T05 MCP 关联、文档与集成回归"]
    T03 --> T05
    T04 --> T05
```

T02、T04、T05 的 MCP 与文档部分都只依赖 T01，可以并行；T03 依赖 T02；T05 的集成回归部分需要 T03 与 T04 都完成。没有超过两步的链式依赖（T01 → T02 → T03）。

---

## 附一：风险与可延后建议（供主理人裁剪）

| # | 事项 | 说明 | 建议 |
|---|------|------|------|
| R1 | **删除同步（推送方向）是本功能中破坏面最大的操作** | 思源侧可恢复（保留期内），且每次都要确认、有批量保护、有三重身份校验。剩余风险：历史保留期到期后找不回；用户在思源里的「数据历史」入口较深，未必知道去哪找回 | 按用户决定保留为 P0。建议文案里每次都写明找回路径。若想再降一档风险，可考虑先只上「拉取方向」（本地进回收站，零数据损失），推送方向的删除延后一个版本——需用户确认 |
| R2 | **自动推送（P0-23）** | 实现本身不复杂，但它是唯一「不经用户点击就写入思源」的路径，与冲突、删除、去向未确认等保护的组合场景多 | 建议放在 T03 最后实现、默认关闭，并在真实环境验证（主理人另行安排）把手动同步验证通过后再建议用户开启。若工期紧张，它是最适合降为 P1 的 P0 项，不影响其余功能 |
| R3 | **覆盖会让思源文档内部的块 ID 重新生成** | 对「拉取后又推送回去」的文档，其他文档对它内部块的引用会失效。G1 设计门已裁定做成显式保护：命中必停，用户选「继续覆盖」后才写入（1.9 的 `inbound-refs`、S11）。另有五类引用查不到（1.9 的边界表） | 本期接受：失效只发生在用户确认之后，且界面写明检测范围。彻底解决需要按块差量更新，工作量大，列为后续能力；若要覆盖查不到的几类（主要是 `siyuan://blocks/` 超链接），另立任务评估 |
| R4 | **依赖思源的历史类接口，不在公开 API 文档内** | 升级思源后若接口变化，表现为「无法确认快照 → 不覆盖并报出原因」，安全但功能受损 | **主理人决定：本期不做兜底，列入已知风险**（与 PRD P0-13 一致，控制范围）。版本门槛设为 3.9.0，真实环境验证清单里包含历史找回。曾评估过的兜底方案记录备查：覆盖前用公开接口 `exportMdContent` 把旧正文另存一份到 `.kbmeta/siyuan-sync/backup/`，约二十行代码，不提供取回界面——本期不实施 |
| R5 | **大文件上传** | 思源内核未设请求体上限，但反向代理的上限【未核实】；思源没有断点续传，取消后进行中的那个文件要整份重传，2 GB 视频成本高 | 接受。单文件大小上限已有 P1-06 可用。真实环境先测 2 GB |
| R6 | **用户的思源若开启了官方同步或快照** | 多 GB 媒体会占用同步流量与快照空间 | 需用户确认其配置；必要时用 P1-06 的上限控制 |
| R7 | **预检性能（P1-10：1000 篇 ≤ 10 秒）未实测** | 设计上只需读本地小文件加两三条 SQL，预计可达标；本次修订新增 `inbound-refs` 查询，最坏多 3 次往返（1.9） | 在真实环境验证（主理人另行安排，附二 E1）里记录实测值，含引用数查询耗时；不达标再优化（如指纹缓存落盘、查询并行发出） |
| R8 | **降级检测与占位规则依赖真实导出形态** | 画板的确切输出、v3.9.0 新闪卡格式的存储方式均【未核实】；数据库、嵌入块的导出细节可能与源码阅读有出入 | T02 先按本文规则实现并留出集中的规则表；真实环境取样后如需调整只改 `siyuan-convert.ts` 与计划器里的检测语句 |
| R9 | **Electron 33 已停止官方支持**（Node 20.18.3） | 与本功能无直接冲突，本文的 HTTP 行为结论都以它为基线 | 与本功能无关，另行评估升级 |

**可延后的 P1**（设计已预留，不排入本期任务）：P1-01 单篇推送、P1-02 预览逐篇勾选与文档数（`lsNotebooks` 已返回 `subFileCount`）、P1-03 创建时间（已随文档 ID 顺带做到，待验证）、P1-04 悬挂后重新关联（墓碑与 `rebuilt` 已为其留好数据）、P1-06 单文件大小上限（媒体传输处加一个判断）。

---

## 附二：真实环境验证清单（思源 v3.9.0）

用户尚未提供思源地址与 Token。以下事项**只能在真实实例上确认**。**执行人：由主理人在 QA 之后，凭用户提供的地址、Token 与专用测试笔记本另行安排；不在工程师与 QA 的职责内，也不在本任务内完成**——他们只使用假思源（第 8 节）。按步骤执行并记录结果；任何一项与本文结论不符，先回到设计再继续。

**开始前需用户提供或确认**

1. 思源地址（`http://NAS:6806` 或经反向代理的地址）与 API Token（在思源「设置 → 关于」中查看，v3.9.0 已核实）。
2. 是否经过反向代理；若是，其请求体大小上限。
3. 是否为只读实例、是否开启了「发布服务」。
4. 思源「设置 → 编辑器 → 历史记录」中的生成间隔与保留天数。
5. 是否开启了思源官方同步或快照。
6. NAS 的时区。
7. 用一个**专门的测试笔记本**做首批验证，不直接用正式笔记本。

**A. 连接与能力**

| # | 步骤 | 预期 |
|---|------|------|
| A1 | 填入地址与 Token，点「测试连接」 | 10 秒内显示「已连接 · 思源 3.9.0 · N 个笔记本」 |
| A2 | 故意填错 Token 再测 | 显示「Token 无效」，界面无英文报错 |
| A3 | 断开网络再测 | 10 秒内显示「无法连接思源」 |
| A4 | 对照思源里一篇已知文档的创建时间，检查拉取后的本地时间 | 误差 ≤ 1 秒（验证时区探测；P0-17） |

**B. 推送**

| # | 步骤 | 预期 |
|---|------|------|
| B1 | 推送四种类型各 3 篇（含 ≥ 10 张图片、1 个视频、1 个音频） | 标题正文一致；图片可见；视频、音频可播放；无失效资源链接 |
| B2 | 在思源标签面板检索推送的标签 | 全部可检索到（验证 `tags` 属性；P0-05） |
| B3 | 推送一篇标题含 `/ : ? " *` 等字符的笔记与一篇原始 HTML 块（如 CSDN 文章）的笔记 | 标题被正确创建或按规则调整并列入结果；HTML 块在思源中保持结构 |
| B4 | 推送一篇创建时间较早的笔记，对照思源显示的创建时间 | 一致（P1-03）；若不一致，记录实际表现 |
| B5 | 100 篇首次推送 → 改 1 篇再推 → 不改再推 | 「新增 100」→「新增 0 · 更新 1 · 未变化 99」→「无变更」 |
| B6 | 推送前在该文档内找一个段落，从另一篇思源文档引用它，再从第三篇文档引用该文档本身；本地修改该文档后推送 | 预检命中 `inbound-refs`，停在预览并显示「1 篇文档的内部块被其他文档引用，覆盖后这些块引用会失效」；未点「继续覆盖」前零写入；点「继续覆盖」后文档级引用仍可跳转，内部块引用失效（如实记录）；点「取消」零写入（S11；PRD P0-06 的 3 篇场景同理） |
| B7 | 推送覆盖前，在思源「数据历史」里确认覆盖前版本可见 | 可见、可回滚（P0-13）；记录历史条目出现所需的等待时间 |
| B8 | 两篇同标题笔记连续推送 3 次 | 两篇独立文档，文档总数不变 |
| B9 | 上传一个 ≥ 2 GB 的视频，中途取消后重新推送 | 可取消；已完成部分不重传；最终可播放（验证代理上限与超时；R5） |
| B10 | 删除一个被引用的图片文件后推送 | 其余全部成功；结果列出该文件及中文原因；笔记带占位 |
| B11 | 在思源里把两篇已同步文档移到别的笔记本、改其中一篇的名字，本地修改后推送 | 写回原文档，无重复文档（P0-06） |
| B12 | 本地把 1 篇已同步笔记改标题（其中 1 篇为拉取来的文档）后推送；再在思源里给 1 篇已同步文档改名后拉取 | 推送后思源文档标题随之改变、文档 ID 不变；拉取后本地标题随之改变。若出现「正文已更新、标题未更新」，**把该文档在思源中的标题格式（是否为富文本标题）原样记录下来交回架构**（1.10 的限制 ①） |
| B13 | 新建 1 篇笔记后首次推送，在去向选择里点击「新建专用笔记本」 | 仅点击时创建 1 个笔记本，笔记出现在该笔记本下；未点「确认推送」前零文档写入；再次推送不再询问去向、笔记本总数不变（P0-07） |
| B14 | 在思源里关闭一个含有已同步文档的笔记本，本地修改该文档后推送；再重新打开该笔记本推送 | 关闭期间：该篇被跳过并标注「所在笔记本已关闭」，不被当作悬挂，思源零写入；重新打开后推送成功写回原文档（验证 1.9 的「两种查不到」） |
| B15 | 对已同步文档分别制造五种指向它的引用后推送：同一文档内的自引用、指向文档本身的引用、单块嵌入、`siyuan://blocks/` 超链接、已关闭笔记本中的引用 | 前两种不命中；单块嵌入命中；后两种不命中，属于已知漏检面（如实记录，对照 1.9 的边界表）；记录每次引用数查询的耗时 |

**C. 拉取**

| # | 步骤 | 预期 |
|---|------|------|
| C1 | 勾选两个笔记本拉取 | 新增篇数等于文档总数；未勾选笔记本零写入；关闭的笔记本置灰 |
| C2 | 拉取含数据库、画板、闪卡、块引用、嵌入块各一篇 | 对应位置有可读替代或占位；结果列出 5 篇含不完整内容；**把画板的导出文本原样记录下来交回架构**（R8） |
| C3 | 断开与思源的网络后打开拉取的笔记 | 媒体全部可显示、可播放；全文检索可搜到正文 |
| C4 | 对 C2 的笔记本地修改后推送 | 默认跳过并说明原因，思源原文档不变；选「仍然覆盖」后执行，且覆盖前版本可在数据历史找回 |
| C5 | 在思源改 1 篇后拉取两次 | 「新增 0 · 更新 1」；第二次笔记数与 `media/` 文件数都不变 |

**D. 删除同步（逐条对应 P0-12 的验收）**

| # | 步骤 | 预期 |
|---|------|------|
| D1 | 本地删除 1 篇已同步笔记后推送 | 预览显示「将删除思源中 1 篇文档」；确认前零删除；确认后文档消失，且在思源「数据历史」中可找回 |
| D2 | 在思源删除 1 篇已同步文档后拉取 | 预览显示「将把 1 篇笔记移入回收站」；确认后笔记在本地回收站可见并可还原 |
| D3 | D2 之后从回收站还原，再推送 | 思源不被删除，该篇标记为悬挂 |
| D4 | 已同步 100 篇时本地一次删除 20 篇后推送 | 默认零删除；选「仍然删除」后才执行 |
| D5 | 本地删 2 篇、思源删 1 篇（均未同步），删除 `.kbmeta/siyuan-sync.json` 后重新推送与拉取 | 两侧零删除，结果说明「本次未执行删除」；此后新发生的删除可正常跟随；重建后无重复文档、无重复笔记；预览顶部显示「本机同步记录曾丢失…」的提示（第 5 节第 3 条），身份按笔记 ID 找回、其余笔记全部被认领 |
| D6 | 取消勾选某个笔记本后拉取 | 其对应的本地笔记零删除 |
| D7 | 本地删除 1 篇（尚未推送）后拉取 | 该笔记不重新出现，结果提示「本地已删除、思源仍存在 1 篇」 |
| D8 | 在思源里给一篇已同步文档加一个子文档，然后本地删除父文档并推送 | 父文档不被删除，结果提示含子文档 |
| D9 | 把思源里一篇已同步文档移到未勾选的笔记本后拉取 | 本地笔记保留，不被移入回收站 |
| D10 | 依次执行：删除本机同步记录后推送一次 → 本地新删 1 篇并推送 → 在思源新删 1 篇后拉取 → 再完整拉取一次 → 在思源再新删 1 篇后拉取 | 第一次推送：结果说明「本次未执行删除」；第二次推送：新删除跟随（推送方向已恢复）；第一次拉取：零删除（拉取方向尚未成功过），完成后拉取方向恢复；第二次拉取：上一步已删的那篇此时进入删除确认，选「不删除，其余继续」或「确认同步」后完成；最后一次拉取：新发生的思源删除跟随（PRD P0-12 ③，按方向恢复） |

**E. 实时反馈与自动推送**

| # | 步骤 | 预期 |
|---|------|------|
| E1 | 推送 1000 篇含 2 GB 媒体；之后把这 1000 篇全部改一遍再推送 | 进度每秒至少刷新 1 次；滚动与编辑无卡顿；关闭面板后顶栏仍显示进度；两次都记录预检耗时（P1-10），第二次单独记下 `inbound-refs` 查询（3 次往返）的耗时（1.9） |
| E2 | 在预检、传媒体、写入三个阶段各取消一次 | 5 秒内停止并显示「已取消，已完成 N/M」；`notes/` 下无临时文件，front-matter 均可解析 |
| E3 | 同步中断网 | 10 秒内出现「无法连接思源」的醒目提示 |
| E4 | 开启自动推送后对同一笔记每 5 秒保存一次共 5 次 | 仅触发 1 次，且在最后一次保存后 30 秒内完成 |
| E5 | 经 MCP `update_note` 修改 1 篇已同步笔记 | 30 秒内被推送 |
| E6 | 制造 1 篇冲突后编辑并等待 1 分钟 | 思源零写入；出现「自动推送已暂停：1 篇冲突待处理」 |
| E7 | 本地删除 1 篇后等待 1 分钟 | 思源零删除；出现「1 篇删除待手动推送」 |
| E8 | 同步进行中直接退出应用，重启后再次推送 | 显示上次被中断；续跑后两侧完整，无重复文档与重复媒体 |
| E9 | 对一篇内部块被引用的已同步笔记，开启自动推送后修改它并等待 1 分钟 | 思源零写入；出现「自动推送已暂停：1 篇文档的内部段落被引用，待手动推送确认」 |

**F. 保密、兼容与 MCP**

| # | 步骤 | 预期 |
|---|------|------|
| F1 | 完成一次成功与一次失败的同步后，在应用数据目录与知识库目录全文检索 Token | 命中 0 处（`config.json` 本体除外） |
| F2 | 调用 MCP `get_note` 读取一篇已同步笔记与一篇未同步笔记 | 前者带关联信息，后者为空；返回值中检索 Token 命中 0 处；工具总数仍为 9 |
| F3 | 升级安装后不配置思源，正常使用 | 现有功能全部正常；`notes/` 目录文件哈希与升级前一致 |
| F4 | 同步过的笔记用 9 个 MCP 工具读写 | 全部正常 |
| F5 | 重启应用 | 配置仍在；「上次同步时间与结果」仍可见 |

---

## 附三：P0 需求覆盖矩阵

| 需求 | 设计落点 | 任务 | 备注 |
|------|----------|------|------|
| P0-01 连接设置 | 1.14、1.17 | T01、T04 | |
| P0-02 测试连接 | 1.13、1.14 | T01、T04 | 识别只读与版本过低两类不可用实例；只读实例推送与拉取都不可发起（UNCLEAR 第 5 条） |
| P0-03 Token 保密 | 1.5、1.14、S7 | T01 | |
| P0-04 增量推送 | 1.9 | T02、T03 | |
| P0-05 内容完整 | 1.10 | T02、T03 | 含逗号标签会被调整并列入结果 |
| P0-06 回写原文档 | 1.2 的 1、1b，1.8、1.9 | T02、T03、T04 | 位置与标题以思源当前所在为准；内部块引用由 `inbound-refs` 显式保护（S11），验收口径见 UNCLEAR 第 1 条 |
| P0-07 去向确认 | 1.4 的 `target-unconfirmed`、1.17 的去向选择、1.2 的 7b | T01、T02、T03、T04 | 含用户点击新建专用笔记本（`siyuan:createNotebook`）；应用不自行创建 |
| P0-08 幂等与重建 | 1.8 | T02、T03 | 记录丢失后先按笔记 ID 找回身份，再认领 |
| P0-09 可续 | 1.11、1.12、S5 | T03 | |
| P0-10 预检与保护 | 1.4、1.7、1.9 | T02、T03、T04 | 必停条件：首次、冲突、含删除、大规模、去向未确认、内部块被引用 |
| P0-11 冲突 | 1.9 | T02、T03、T04 | 一次选择作用于全部冲突篇 |
| P0-12 删除同步 | 1.7、S2–S6 | T02、T03、T04 | 推送方向可删除的前提是思源侧可恢复（已核实） |
| P0-13 可找回 | S1 | T03 | 应用不自建备份系统 |
| P0-14 降级保护 | 1.9、1.10、S8 | T02、T03 | 画板规则待取样 |
| P0-15 拉取范围 | 1.4、1.17 | T03、T04 | 未勾选时「开始拉取」不可用；加密笔记本本期不支持 |
| P0-16 拉取增量 | 1.9、1.11 | T03 | |
| P0-17 拉取可用 | 1.10、1.13、第 3 节 | T02、T03 | 时区探测待验证 |
| P0-18 媒体同步 | 1.11 | T03 | |
| P0-19 失败不连坐 | 1.10 | T02、T03 | |
| P0-20 实时反馈 | 1.12 | T03、T04 | |
| P0-21 可取消 | 1.12 | T03 | |
| P0-22 错误可见 | 1.13、1.17 | T01、T04 | |
| P0-23 自动推送 | 1.4、1.7、1.9、S10、S11 | T03、T04 | 见 R2；启动后调度一次（UNCLEAR 第 11 条）；命中 `inbound-refs` 同样零写入 |
| P0-24 体验与中文 | 1.17 | T04 | |
| P0-25 兼容 | 第 3 节的最小改动点 | T01、T05 | |
