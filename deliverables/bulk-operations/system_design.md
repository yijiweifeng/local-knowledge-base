# 本地知识库 · 批量操作 系统设计（增量）

> 撰写：S2 架构师 高见远 ｜ 日期：2026-12-15 ｜ 状态：待 G1 设计门评审
> PRD 基线：`deliverables/bulk-operations/prd.md`（已裁定版；第 5 节决策记录 1–5 为最终依据）
> 应用基线：v0.6.0（思源同步已交付）。Electron 33 + electron-vite + React 18 + TypeScript + vitest；渲染层自研 CSS 类。
> 硬性约束：零新增 npm 依赖；不修改既有设置项；不写 `.kbmeta/siyuan-sync.json`；不破坏 0.6.0 思源同步护栏。本设计不动 `package.json` / `CHANGELOG.md`（发布归 S5）。

**核实标记约定**

- 【已核实】＝读过本仓库源码，附「文件:行号」，可直接复核。
- 【假设】＝没有直接证据或 PRD 未明确，设计按保守方式处理，并列入第 5 节 Anything UNCLEAR。

---

## Part A：系统设计

### 1. 实现方案

#### 1.1 范围与基线

- 本期覆盖全部 P0（P0-01 ～ P0-07）；P1 中低成本的 **P1-02（会话内记住导出目录 + 打开导出目录）与 P1-03（打标预览）** 排入任务；**P1-01（Ctrl/Shift 选择增强）只做设计预留、不排入本期任务**；P2 全部不做（见第 5 节第 8 条）。
- 四项操作全部是「渲染层多选 → 主进程串行执行 → 复用既有单条路径」的模式，不引入新数据形态、新存储文件、新依赖。
- 与思源同步的关系：批量删除/还原/打标产生的文件事件与单条操作完全相同（`notes/`、`.trash/` 目录变动），`VaultWatcher` → `kb:changed` → 列表刷新与自动推送防抖链路【已核实：`src/main/index.ts:40-47`】原样生效，批量层**不接触**同步记录、不调用同步管理器。

#### 1.2 总体方案与架构模式

沿用现有分层，不新增层次、不开新进程：

```
renderer（store 选择态 + ItemList 三形态 + 操作栏/对话框）
   │ window.kb.*（preload 白名单）
   ▼ IPC：<域>:<动作>，IpcResult 信封 + bulk:progress 推送
main：BulkManager（单任务约束、AbortController 取消、进度推送）
   │ 创建并驱动（依赖注入，不 import electron）
   ▼
core/bulk：BulkService（移入回收站 / 打标 / 还原 / 回收站计数）
           ExportService + ExportNaming（导出、命名、媒体改写，纯函数居多）
   │ 全部复用既有服务
   ▼
NoteService.delete / restore / readWithMtime+update ｜ StorageService.emptyTrash ｜ VaultService ｜ SafeFs
```

- **批量逻辑放 `src/core/bulk/`，纯 TS、不依赖 electron**（沿用 0.6.0 `src/core/siyuan/` 的惯例）：一切 IO 经构造注入的既有服务完成，可在 vitest node 环境下用 `createTestEnv` 的临时知识库目录直接集成测试。
- **主进程编排集中在 `src/main/bulk-manager.ts`**（对标 `siyuan-sync-manager.ts` 的角色，但轻得多）：单任务约束、runId、取消、进度回调注入。`bulk:reveal`（打开导出目录）与目录选择对话框属 Electron 能力，留在 `ipc-handlers.ts` 内直接用 `shell` / `dialog`（与现有 `dialog:chooseDir`、`media:pickVideo` 的做法一致【已核实：`src/main/ipc-handlers.ts:262-277,384-395`】）。
- **渲染层不引入新框架**：选择态与批量运行态进现有 `store.ts`（`useSyncExternalStore` 极简 store【已核实：`src/renderer/state/store.ts:96-126`】）；新组件 `BulkActionBar` / `ExportDialog` / `TagBatchDialog` 复用现有 `btn` / `badge` / 弹窗与表单样式类，新增样式类控制在最小范围。

#### 1.3 五个关键设计问题的定夺

**（1）选择状态管理放哪、三形态如何共享、清理规则**

- **放渲染层 store**（`src/renderer/state/store.ts` 新增字段）：`bulkMode: boolean`、`bulkSelectedIds: string[]`。理由：选择态是纯 UI 状态，主进程无需知道「谁被勾选」，只接收 id 数组；三形态列表都由同一个 `ItemList` 组件的三个分支渲染【已核实：`src/renderer/components/ItemList.tsx:71-155`】，天然共享同一份 store 选择态，无需跨组件传递。
- **视图签名清理规则**：定义「视图签名」= `viewTrash + filterType + filterTag + (searchHits !== null ? searchQuery : '')`。签名变化（切换回收站、改过滤、进入/退出搜索）→ 清空选择集；批量管理开关关闭 → 清空选择集。理由：PRD 裁定全选范围 = 当前视图全部条目，视图一变「已选」的语义就失效；清空是最可预测、最不易误伤的行为【假设，见 UNCLEAR 2】。
- **运行中锁定**：批量任务执行期间选择集与开关不可变更（操作栏按钮禁用），终态后清空选择并刷新列表。
- **发起操作时取交集**：渲染层把 `bulkSelectedIds ∩ 当前视图可见 id` 发给主进程（防止 watcher 刷新后选中集里混入已被外部删除的笔记）；「已选 N 条」的显示计数同样按交集计算。

**（2）服务层形态：逐条复用既有单条路径 vs 新增批量 API**

- **定夺：主进程串行循环逐条复用既有单条路径 + 进度事件 + AbortController 取消。不新增批量 API、不修改 `NoteService`。** 理由：
  1. **简单与复用**：软删除（`NoteService.delete` → rename 到 `.trash/` + 索引剔除【已核实：`src/core/note-service.ts:152-157`】）、还原（`restore` 含同 id 冲突校验【已核实：`src/core/note-service.ts:182-196`】）、打标（`readWithMtime` + `update` mtime 乐观锁【已核实：`src/core/note-service.ts:94-133`】）都是已测试、已被单条 UI 与 MCP 双入口验证的路径。批量层只是循环调用，行为与单条**天然一致**（PRD 目标 3、P0-02 验收「与单条删除完全一致」直接成立）。
  2. **可测**：core 层服务用临时目录即可测，无需模拟 IPC。
  3. **性能足够**：本地文件 rename/小文件读写，串行百条规模在秒级；并发反而引入索引重建与 mtime 竞争的复杂度（反对过度抽象）。
  4. **非回归**：`NoteService` / `StorageService` / `TagService` 一行不改，0.6.0 思源同步与既有 MCP 行为零风险。
- 进度与取消：`BulkService` 的每个方法接收 `BulkRunContext { signal: AbortSignal; onItemDone?(done, total, currentItem?) }`；循环在**每条之间**检查 `signal.aborted`，取消即停、已完成部分保留（P0-06）。
- **单任务约束**：同一时刻只允许一个批量任务（对标 `SiyuanSyncManager` 的做法）；执行中新发起返回校验错误「已有批量操作正在进行」。【假设，见 UNCLEAR 5】

**（3）导出服务的媒体链接改写规则**

- 【已核实】站内媒体引用是**相对知识库根目录**的 POSIX 路径 `media/<子目录>/<文件>`（如 `media/images/<noteId>-0.png`）：`StorageService` 的提取正则 `MEDIA_REF_PATTERN = /media\/([^\s"'<>()[\]\\|`]+)/g` 按「media/ 之后到首个非路径字符」收集【已核实：`src/core/storage-service.ts:18`】；渲染层判定 `src.startsWith('media/') || src.startsWith('./media/')` 后经 `kbmedia://kb/<相对路径>`（相对库根）加载【已核实：`src/renderer/components/ViewerEditor.tsx:42-44`、`src/renderer/api/kb.ts:261-264`】。`siyuan-convert.ts` 另有成熟的三形态提取（图片语法 / 链接语法 / HTML `src` 属性 + 路径归一 `normPath`）可参照【已核实：`src/core/siyuan/siyuan-convert.ts:124-138,222-241`】。
- **导出布局**：`.md` 文件直接落在导出目录根（`<导出目录>/<标题>.md`），媒体按原相对结构复制到 `<导出目录>/media/<子目录>/<文件>`。
- **改写映射**：导出文件位于导出目录根，媒体在其下 `media/` 子目录——**库根相对路径 `media/…` 恰好等于导出文件位置的相对路径**，因此改写规则为「仅归一、不改路径语义」：`./media/…` 与 `/media/…` 归一为 `media/…`；其余 `media/…` 原样。外部引用（`file://`、`http(s)://`、`siyuan://`、锚点）一律不处理、原样保留。
- **「包含关联媒体」关闭时**：不复制媒体、引用一律保持原样（连归一也不做），并在结果中提示「未导出媒体，引用保持原样」。
- **缺失媒体**：引用存在但库内文件不存在 → 该篇仍导出（引用保留原样），计入结果说明（`mediaMissingNotes`），不中断【PRD P0-04 验收】。
- 提取实现放在新模块 `export-naming.ts`（纯函数），**复用与 `storage-service` / `siyuan-convert` 相同的正则约定与归一规则，但不跨模块 import**（批量功能不依赖思源模块，保持低耦合；约定写入共享知识第 8 节）。

**（4）进度/取消的 IPC 与渲染层呈现**

- 参考 0.6.0 同步进度模式但保持轻量（本地操作无需阶段/速度/ETA/落盘续跑）：
  - `bulk:start` **立即返回** `{ runId, total }`（校验通过后异步执行，invoke 不等完成）；
  - 执行期间每完成一条经 `bulk:progress` 推送 `{ runId, operation, state:'running', current, total, successCount, skipCount, failCount, currentItem? }`（逐条推送即可，本地操作快，不做节流）；
  - **终态（completed / cancelled / failed）的推送附 `result: BulkResult`**，渲染层以终态推送为完成信号，不轮询、不做总览拉取；
  - `bulk:cancel { runId }` 触发 AbortController；`runId` 不匹配或无运行时为空操作（与 `siyuan:cancel` 语义一致）。
- 推送发送放在 `main/ipc-handlers.ts` 的 `broadcastBulkProgress()`（与 `broadcastSiyuanProgress` 同做法【已核实：`src/main/ipc-handlers.ts:143-149`】），现有 `ipc-contract` 测试的推送频道校验方式随之兼容（该测试对非 `KbChanged` 频道要求源码中出现 `IPC.<键>`【已核实：`src/shared/__tests__/ipc-contract.test.ts:20,36-44`】——注意：`bulk:progress` 属推送频道但**在 handlers 源码中出现即可通过现有测试**，无需改动 `PUSH_CHANNELS` 集合；T05 补显式断言）。
- 渲染层呈现：`App.tsx` 订阅 `kb.onBulkProgress`（与 `onSyncProgress` 同处【已核实：`src/renderer/App.tsx:105-124`】）写入 store；运行中 `BulkActionBar` 显示 `n/N` 进度与【取消】按钮；终态后显示结果汇总（成功/跳过/失败 + 逐条原因）并刷新列表。P0-06 要求 >20 条显示进度——设计为**执行期间一律显示进度与取消**（超集，实现更简单）【假设，见 UNCLEAR 10】。

**（5）可测性**

- `BulkService` / `ExportService` / `ExportNaming` 均为纯 TS、依赖注入，`src/core/bulk/__tests__/` 下用 `createTestEnv`（`src/core/__tests__/fixtures.ts`【已核实：`src/core/__tests__/fixtures.ts:36-64`】）的临时知识库目录直接测；导出目录另建 `os.tmpdir()` 临时目录，测后清理。
- `BulkManager`（main 层）不 import electron，进度经注入的 `pushProgress` 回调断言，可在 vitest 下测单任务约束、取消、进度序列（对标 `siyuan-sync-manager.test.ts` 的组织方式）。
- T05 把 `BulkService` / `ExportService` 装配进 `TestEnv`（fixtures 增量），供回归复用。
- 渲染层无测试环境（node、无 jsdom），界面手工验证沿用 0.6.0 共享知识的隔离约定（`--user-data-dir` 临时目录启动，见第 8 节）。

#### 1.4 批量移入回收站（P0-02）

- 渲染层：选中 ≥1 条 → 【移入回收站】。条数 > `BULK_BATCH_THRESHOLD`（20）时先 `window.confirm`（文案含确切条数、说明可还原，沿用现有确认风格【已核实：`src/renderer/state/store.ts:242`】）；≤20 直接执行。
- 主进程：`BulkService.trash(ids, ctx)` 串行逐条 `NoteService.delete(id)`——rename 到 `.trash/<id>.md`、索引剔除、**不写同步记录、不碰思源侧**（与单条删除一致，裁定 1）。媒体文件留在 `media/` 不动（既有行为）。
- 容错：单条失败（如文件被占用、笔记不存在）不中断，计入 `issues`（简体中文原因）；结束提示「已移入 N 条」，失败逐条列出。
- 刷新：watcher 监听 `.trash/` 与 `notes/` 实时生效【已核实：`src/core/vault-watcher.ts`】；渲染层终态后另主动 `refreshNotes()` 一次保证即时性（与 `deleteSelected` 现行做法一致）。

#### 1.5 批量打标签（P0-03）

- 标签来源：现有标签列表（`store.tags`，可多选）+ 新建输入；添加/移除两种模式经同一对话框（`TagBatchDialog`）。
- **P1-03 执行前预览**：按选中笔记的现有标签（store 中已有）计算「将为 N 篇笔记添加标签「x」，其中 M 篇已有该标签将被跳过」，与执行结果计数同口径（逐篇判定，见下）。
- 主进程：`BulkService.tag(ids, tags, mode, ctx)` 逐篇：
  1. `NoteService.readWithMtime(id)` 取最新内容与 mtime；
  2. 计算新标签集——添加：并集（已有者不重复）；移除：差集（只删指定标签、不动其他）；
  3. 该篇**零变化**（添加时全部已存在 / 移除时全都不存在）→ 计入 `skip`；有变化 → 构造完整 patch 经 `NoteService.update(id, patch, mtimeMs)` 写回（`update` 内部去重去空、原子写、索引重建【已核实：`src/core/note-service.ts:105-133`】）→ 计入 `success`；
  4. `ConflictError`（并发修改）→ 计入 `fail`，原因「笔记已被其他程序修改」，不中断其余。
- 不二次确认（裁定 5）。计数口径：逐篇「成功 = 至少添加/移除 1 个标签」「跳过 = 零变化」「失败 = 异常」，与预览数字一致。

#### 1.6 批量导出（P0-04 + P1-02）

- **面板**（`ExportDialog`，模态、沿用既有弹窗风格）：显示「导出 N 篇笔记」；导出目录经系统目录对话框选定（复用 `dialog:chooseDir` 频道，扩展可选 `options.title / defaultPath`，见 1.12）；「包含关联媒体」复选框**默认开启**；【开始导出】→ 进度 n/N + 【取消】→ 结果：成功 X · 失败 Y（逐条原因）· 输出目录 · 【打开目录】（P1-02，`bulk:reveal`）· 【完成】。
- **会话内记住上次目录**（P1-02）：store 新增 `exportLastDir`，下次打开面板作为 `defaultPath`。仅渲染层会话态，不落盘。
- **命名规则**（`ExportNaming.sanitizeFileStem` / `uniqueFileName`，纯函数）：
  - 标题中 Windows 非法字符 `\ / : * ? " < > |` 及控制字符（`<0x20`）替换为 `_`；去首尾空白；
  - 标题为空（或清洗后为空）回退笔记 id；
  - 同名冲突追加序号：`<标题> (2).md`、`<标题> (3).md`……比对基准 = 导出目录既有 `.md` 文件名 ∪ 本批次已规划文件名（大小写不敏感比较，适配 Windows）；
  - 扩展名固定 `.md`。
- **单篇导出流程**（`ExportService.exportNotes`，串行、逐条容错）：
  1. `NoteService.read(id)` 取笔记（不存在 → fail）；
  2. 规划文件名（上规则）；
  3. `includeMedia` 开启时：`ExportNaming.extractMediaRefs(body)` 提取站内引用（按出现顺序去重），逐个经 `VaultService.resolveSafe` 解析绝对路径（防越界），`fsp.copyFile` 到 `<导出目录>/<归一相对路径>`（`mkdir recursive` 建子目录）；目标已存在则跳过复制（同批次共用媒体不重复写）；库内缺失 → 记 `mediaMissingNotes`，引用保留；
  4. 正文媒体引用改写（1.3（3）规则）；front-matter 经现有 `FrontmatterCodec` 往返（`serialize(parseFull(raw))`，键序与格式同应用写入口径；外部手工改过的 front-matter 会被规范化【假设，见 UNCLEAR 4】）；
  5. `SafeFs.atomicWrite` 写 `<导出目录>/<文件名>.md`（tmp + rename，取消/失败不留半写文件）；
  6. 单篇任何一步失败 → 计入 `issues`，不中断其余。
- **取消**：每条之间检查 signal；已导出文件保留，终态推送已完成数量（PRD 验收：50 篇中途取消 → 面板显示已完成数量）。
- 导出是**只读**知识库 + 写导出目录：不触碰 `notes/`、`.trash/`、索引与同步记录，不触发 watcher。

#### 1.7 回收站批量（P0-05）

- **批量还原**：回收站视图开启批量管理后多选 → 操作栏【还原所选】→ `BulkService.restore(ids, ctx)` 逐条 `NoteService.restore(id)`：
  - 活跃区同 id 冲突（`ValidationError`「笔记已存在，无法还原」）→ **跳过并报告**（不覆盖，PRD 验收）；
  - 「回收站内不存在」（`NotFoundError`，如执行期间被并发清空）→ 计入失败（异常情况）【假设，见 UNCLEAR 6】；
  - 不二次确认（裁定 5）。
- **清空回收站入口**：回收站视图操作栏提供【清空回收站…】（`btn-danger`）。**执行完全复用现有 `storage:emptyTrash` 频道**（`StorageService.emptyTrash`：永久删除 `.trash/` 全部内容含已清理媒体、保留目录结构【已核实：`src/core/storage-service.ts:160-180`】），与设置→存储体检面板入口语义一致，不重复造轮子。
- **确认弹窗显示计数**：新增轻量频道 `bulk:trashCounts` → `BulkService.trashCounts()`：笔记数（`VaultService.listTrashFiles()` 长度）+ 媒体数（`.trash/media/` 递归文件计数，跳过 `.tmp`）。确认文案：「回收站内有 N 条笔记、M 个媒体文件。清空后将被永久删除，不可恢复。」`window.confirm` 后调 `kb.emptyTrash()`。既有 `StorageReport` 结构不改（不掺和既有体检语义）【见 UNCLEAR 12】。
- 清空无条件确认（裁定 5）；P2-01 输入确认词不做。

#### 1.8 进度、取消与规模保护（P0-06、裁定 5）

- **阈值常量**：`src/shared/constants.ts` 新增 `BULK_BATCH_THRESHOLD = 20`（同一常量用于「>20 二次确认」与「>20 显示进度」两处判定；PRD 裁定 5 明确**本期不新增配置项**，故放常量而非设置——任务背景允许「新增设置字段」，但以 PRD 裁定为准，见 UNCLEAR 1）。确认弹窗与进度呈现都由渲染层用该常量判断，主进程只负责执行与事实计数。
- 打标/还原不二次确认；清空回收站无条件确认；移入回收站 >20 条二次确认（显示条数、说明可还原）。
- 取消语义：`bulk:cancel` → AbortController → 进行中那一条完成或放弃后不再开始下一条 → 终态 `cancelled` + 已完成计数。与视频下载的 `CANCELLED_MESSAGE` 契约（`src/shared/cancel.ts`）**不同**：批量操作的 invoke 已提前返回 runId，取消不经过错误信封，终态由 `bulk:progress` 推送表达。

#### 1.9 一致性与非回归（P0-07）

- **watcher 实时刷新**：批量删除/还原/打标全部产生既有形态的目录事件，`VaultWatcher`（300ms 防抖）→ `kb:changed` → `refreshNotes()` 链路零改动；渲染层终态后另主动刷新一次（现行惯例）。
- **思源同步零接触**：批量层不 import 同步模块、不写 `.kbmeta/siyuan-sync.json`；批量删除后发起推送的行为与单条删除完全一致（计划器懒处理 + 护栏不变）。自动推送若开启，会因 watcher 事件照常防抖调度——与单条删除产生的事件无异，护栏行为不变。
- **配置零变更**：不改 `AppConfig` / `ConfigStore` / `defaultConfig()`；`config.json` 既有字段升级前后逐字节一致（纯批量操作后）。
- **依赖零新增**：目录选择用现有 `dialog.showOpenDialog`；文件复制用 `node:fs`；原子写复用 `SafeFs`。
- 错误提示复用状态栏机制（`statusMessage`）与操作栏结果区；全部简体中文；无英文堆栈外显（core 错误经 `toError` 信封透传，消息本身中文）。

#### 1.10 框架与库选型及理由

| 选择 | 理由 |
|------|------|
| 零新增运行时依赖 | 目录选择复用 `dialog.showOpenDialog`（已有先例）；复制用 `node:fs` `copyFile`；原子写复用 `SafeFs.atomicWrite`；front-matter 复用现有 `FrontmatterCodec`（gray-matter 已是依赖） |
| 不引入状态管理库 | 选择态进现有 `store.ts`，`useApp(selector)` 订阅，与全 app 一致 |
| 不引入 Markdown 解析库 | 媒体引用改写只需识别本应用自己的固定引用形态（`media/…`），用与 `storage-service` 相同的正则约定即可；remark/unified 未在 package.json 声明，不得依赖（沿 0.6.0 结论） |
| 串行执行 | 本地 IO 秒级完成；并发带来索引/mtime 竞争，收益为负（1.3（2）） |
| 不开 worker/新进程 | 全部操作是主进程既有能力的循环调用；进度与取消用 AbortController 即可（现有视频下载同模式【已核实：`src/main/ipc-handlers.ts:288-330`】） |

#### 1.11 测试设计（vitest，核心批量逻辑用临时知识库目录直测）

| 模块 | 关键用例 |
|------|----------|
| BulkService.trash | 30 条全入 `.trash/`、`notes/` 消失、索引剔除；构造 1 条失败（预先 rename 占用/删除目标文件）其余照常、issues 含中文原因；取消后已完成保留、剩余未动；批量删除后 `.kbmeta/siyuan-sync.json` 逐字节不变 |
| BulkService.tag | 添加幂等（已有标签计跳过）；移除只删指定标签；部分成功计 success；构造 mtime 冲突 → 该篇 fail 其余成功；新建标签名含空格/空串的清洗口径与 `FrontmatterCodec.sanitizeTags` 一致 |
| BulkService.restore | 同 id 冲突 → 跳过并报告；正常还原回 `notes/` 且索引重建；「回收站内不存在」计失败 |
| BulkService.trashCounts | 笔记数与 `.trash/media/` 递归媒体数（含子目录、跳过 `.tmp`） |
| ExportNaming | 非法字符替换；空标题回退 id；同名加序号（含大小写不敏感、同批次规划名参与比对）；引用提取（图片/链接/HTML src 三形态、`./media/` 与 `/media/` 归一、外部 URL 不提取）；改写规则（开启=归一、关闭=原样） |
| ExportService | 3 篇含图笔记导出 → md + `media/images/` 对应文件、引用可解析；缺失媒体 → 仍导出、引用保留、计入说明；同名文件 `(2)` 序号；取消 → 已导出保留、终态计数一致；导出目录外越界引用被拒（resolveSafe）；front-matter 往返与原文件一致（应用写入口径） |
| BulkManager | 单任务约束（执行中再 start 返回校验错误）；start 立即返回 runId+total；进度推送序列（running×N → 终态附 result）；cancel 对未知 runId 为空操作；dispose 取消进行中任务 |
| 既有测试回归 | `ipc-contract` 自动覆盖新频道（T01 过渡注册）；`note-service` / `storage-service` / siyuan 全部测试不改且通过；`config-store` 测试不改且通过 |

#### 1.12 UI 落位与 `dialog:chooseDir` 扩展

- **列表头部**（三形态统一）：新增【批量管理】开关按钮；开启后头部显示「已选 N 条 [全选] [清空]」，每行显示复选框、点击行切换选中（不再进阅读区）。回收站头部另加【清空回收站…】（`btn-danger`）。
- **底部批量操作栏**（`BulkActionBar`，选中 ≥1 或执行中时浮出于列表底部）：
  - 普通/搜索视图：`已选 N 条 │ [移入回收站] [添加标签] [移除标签] [导出] [取消]`；
  - 回收站视图：`已选 N 条 │ [还原所选] [清空回收站…] [取消]`；
  - 执行中：按钮禁用，显示 `n/N` 进度与【取消】；终态后显示结果汇总（成功/跳过/失败 + 逐条原因，可关闭）。
- **批量管理模式开启时**：回收站行的单条【还原】按钮隐藏（避免与「还原所选」语义重叠）【假设，见 UNCLEAR 9】。
- **`dialog:chooseDir` 扩展（增量、向后兼容）**：处理器新增可选参数 `options?: { title?: string; defaultPath?: string }`；缺省时行为与现状完全一致（标题仍为「选择知识库根目录」【已核实：`src/main/ipc-handlers.ts:384-395`】），现有调用方 `SettingsDialog` 不动。导出面板传 `{ title: '选择导出目录', defaultPath: exportLastDir }`。备选方案（若评审判定不应动既有频道）：新增 `bulk:chooseDir` 频道——**本设计采用扩展既有频道**（改动最小、纯增量）【见 UNCLEAR 11】。
- 新增样式类控制在最小范围：`bulk-bar`（底部操作栏）、`bulk-check`（行复选框）、`bulk-result-list`（结果逐条列表）、`bulk-progress`（进度行）。其余全部复用既有 `btn` / `btn-danger` / `badge` / `list-header` / 弹窗与 `form-row` 类。

---

### 2. 文件清单

标注：`[新增]` / `[修改]`。路径相对项目根目录。**不改**：`package.json`、`CHANGELOG.md`、`README.md`、`electron.vite.config.ts`、`tsconfig*.json`、`src/main/config-store.ts`、`src/core/note-service.ts`、`src/core/storage-service.ts`、`src/core/tag-service.ts`、`src/core/vault.ts`、思源同步全部文件、MCP 全部文件。

```
knowledge-base/
└── src/
    ├── shared/
    │   ├── types.ts                              [修改] 批量操作类型（BulkOperation/BulkProgress/BulkResult/BulkIssue 等）
    │   ├── constants.ts                          [修改] BULK_BATCH_THRESHOLD = 20（阈值常量，不入配置）
    │   ├── ipc.ts                                [修改] 5 个新频道常量、载荷类型、KbApi 新方法、dialog:chooseDir 可选 options
    │   └── __tests__/
    │       └── ipc-contract.test.ts              [修改] T05：bulk 频道显式断言（现有循环已自动覆盖）
    ├── core/
    │   ├── bulk/                                 [新增] 批量领域模块（纯 TS，不依赖 electron）
    │   │   ├── bulk-service.ts                   [新增] 移入回收站/打标/还原/回收站计数（串行循环 + 取消 + 逐条容错）
    │   │   ├── export-service.ts                 [新增] 导出编排（命名规划、媒体复制、引用改写、原子写）
    │   │   ├── export-naming.ts                  [新增] 纯函数：文件名清洗/去重、媒体引用提取与改写
    │   │   └── __tests__/
    │   │       ├── bulk-service.test.ts          [新增]
    │   │       ├── export-service.test.ts        [新增]
    │   │       └── export-naming.test.ts         [新增]
    │   └── __tests__/
    │       └── fixtures.ts                       [修改] T05：TestEnv 装配 BulkService/ExportService
    ├── main/
    │   ├── bulk-manager.ts                       [新增] 单任务约束、runId、取消、进度推送（不依赖 electron）
    │   ├── ipc-handlers.ts                       [修改] bulk 频道注册（T01 过渡桩 → T02 真实委托）、AppContext.bulk、broadcastBulkProgress、dialog:chooseDir options、bulk:reveal
    │   ├── index.ts                              [修改] BulkManager 装配、before-quit 取消
    │   └── __tests__/
    │       └── bulk-manager.test.ts              [新增]
    ├── preload/
    │   └── index.ts                              [修改] 4 个请求方法 + onBulkProgress 订阅
    └── renderer/
        ├── api/
        │   └── kb.ts                             [修改] 类型化包装（bulkStart/bulkCancel/bulkTrashCounts/bulkReveal/onBulkProgress、chooseDir options）
        ├── state/
        │   └── store.ts                          [修改] bulkMode/bulkSelectedIds/bulkProgress/bulkResult/exportDialogOpen/tagDialog/exportLastDir 与动作
        ├── App.tsx                               [修改] 挂载 BulkActionBar/ExportDialog/TagBatchDialog、订阅 bulk:progress
        ├── components/
        │   ├── ItemList.tsx                      [修改] 三形态批量管理模式（复选框/开关/全选/清空）、回收站批量入口
        │   ├── BulkActionBar.tsx                 [新增] 底部批量操作栏（含进度、取消、结果汇总）
        │   ├── ExportDialog.tsx                  [新增] 导出面板（目录选择、媒体开关、进度、结果、打开目录）
        │   └── TagBatchDialog.tsx                [新增] 添加/移除标签对话框（现有标签多选 + 新建输入 + P1-03 预览）
        └── styles/
            └── global.css                        [修改] bulk-bar / bulk-check / bulk-result-list / bulk-progress 少量新类
```

合计：新增 11 个文件，修改 13 个文件。零新增依赖。

---

### 3. 数据结构与接口

完整类图见同目录 `class-diagram.mermaid`。

```mermaid
classDiagram
    direction LR

    class BulkOperation {
        <<enumeration>>
        trash 移入回收站
        tag 打标签
        restore 还原
        export 导出
    }
    class BulkIssue {
        <<data>>
        +string id
        +string title 可空
        +string message 简体中文原因
    }
    class BulkResult {
        <<data>>
        +BulkOperation operation
        +number successCount
        +number skipCount
        +number failCount
        +BulkIssue[] issues
        +string exportDir 仅导出
        +number mediaCopied 仅导出
        +number mediaMissingNotes 仅导出
    }
    class BulkProgress {
        <<data>>
        +string runId
        +BulkOperation operation
        +string state running/completed/cancelled/failed
        +number current
        +number total
        +number successCount
        +number skipCount
        +number failCount
        +string currentItem 可空
        +string message 可空
        +BulkResult result 终态附带
    }
    class BulkRunContext {
        <<data>>
        +AbortSignal signal
        +onItemDone(done, total, currentItem) 回调
    }
    class BulkOutcome {
        <<data>>
        +number successCount
        +number skipCount
        +number failCount
        +BulkIssue[] issues
        +boolean cancelled
        +number doneCount
    }
    class BulkService {
        -VaultService vault
        -NoteService notes
        +trash(ids, ctx) Promise~BulkOutcome~
        +tag(ids, tags, mode, ctx) Promise~BulkOutcome~
        +restore(ids, ctx) Promise~BulkOutcome~
        +trashCounts() Promise~BulkTrashCounts~
        -runSerial(ids, ctx, step) Promise~BulkOutcome~
    }
    class ExportNaming {
        <<utility>>
        +sanitizeFileStem(title, id) string
        +uniqueFileName(stem, taken) string
        +extractMediaRefs(body) string[]
        +rewriteMediaRefs(body, includeMedia) string
    }
    class ExportService {
        -VaultService vault
        -SafeFs safeFs
        -FrontmatterCodec codec
        +exportNotes(ids, opts, ctx) Promise~ExportOutcome~
        -exportOne(note, opts, taken, ctx) Promise~单篇结果~
    }
    class BulkManager {
        -BulkService bulk
        -ExportService exporter
        -function pushProgress
        -current 运行中任务或空
        +start(payload) Promise~BulkStartResult~
        +cancel(runId) Promise~void~
        +trashCounts() Promise~BulkTrashCounts~
        +dispose() void
        -run(payload, runId, abort) Promise~void~
    }
    class BulkStartPayload {
        <<data>>
        +BulkOperation operation
        +string[] ids
        +string[] tags 仅打标
        +string tagMode add/remove 仅打标
        +string dir 仅导出
        +boolean includeMedia 仅导出
    }
    class BulkStartResult {
        <<data>>
        +string runId
        +number total
    }
    class BulkTrashCounts {
        <<data>>
        +number noteCount
        +number mediaCount
    }
    class DialogChooseDirOptions {
        <<data>>
        +string title 可空 缺省为现有文案
        +string defaultPath 可空
    }
    class RendererBulkState {
        <<data>>
        +boolean bulkMode
        +string[] bulkSelectedIds
        +BulkProgress bulkProgress 运行中
        +BulkResult bulkResult 终态快照
        +boolean exportDialogOpen
        +string tagDialogMode null/add/remove
        +string exportLastDir P1-02 会话内
    }

    BulkManager --> BulkService : 串行执行 trash/tag/restore
    BulkManager --> ExportService : 串行执行 export
    BulkManager ..> BulkProgress : 经注入的 pushProgress 回调推送
    BulkManager ..> BulkStartPayload : 校验并产出 BulkStartResult
    BulkService --> NoteService既有 : 复用 delete/restore/readWithMtime/update
    BulkService --> VaultService既有 : trashCounts 目录计数
    BulkService ..> BulkRunContext : 每条之间检查取消
    BulkService ..> BulkOutcome : 产出
    ExportService --> VaultService既有 : resolveSafe 媒体绝对路径
    ExportService --> SafeFs既有 : atomicWrite 导出文件
    ExportService --> FrontmatterCodec既有 : front-matter 往返
    ExportService ..> ExportNaming : 命名/提取/改写
    ExportService ..> BulkRunContext
    RendererBulkState ..> BulkManager : 经 IPC bulk:start/cancel 驱动
    RendererBulkState ..> BulkProgress : 订阅 bulk:progress 呈现
    NoteService既有 --> VaultService既有
```

**IPC 契约**（频道名须匹配现有测试正则 `^[a-z]+:[a-zA-Z]+$`；每个新频道必须同时出现在 `shared/ipc.ts`、`preload/index.ts`、`main/ipc-handlers.ts`，`ipc-contract` 测试自动校验）

| 频道 | 方向 | 请求 | 响应 |
|------|------|------|------|
| `bulk:start` | 请求 | `BulkStartPayload`（operation + ids；tag 另需 tags/tagMode；export 另需 dir/includeMedia） | `BulkStartResult { runId, total }`（校验失败返回 IpcError：ids 为空 / dir 为空 / 已有批量操作正在进行） |
| `bulk:cancel` | 请求 | `{ runId }` | 无（runId 不匹配或无运行 = 空操作） |
| `bulk:trashCounts` | 请求 | 无 | `BulkTrashCounts { noteCount, mediaCount }`（清空回收站确认弹窗计数用） |
| `bulk:reveal` | 请求 | `{ dir }` | 无（`shell.openPath`；失败抛中文校验错误）——P1-02 |
| `bulk:progress` | 推送 | — | `BulkProgress`（终态附 `result`） |
| `dialog:chooseDir` | 请求（扩展） | 可选 `DialogChooseDirOptions { title?, defaultPath? }` | `string \| null`（缺省参数时行为与现状一致） |

**对现有代码的最小改动点**

- `KbApi.chooseDir(options?)`：新增可选参数，现有无参调用不受影响；`ipc-handlers.ts` 的处理器把 `options.title ?? '选择知识库根目录'` 与 `defaultPath` 传入 `showOpenDialog`。
- `AppState` 新增字段均为增量；`refreshNotes` 不改（选择集清理在 ItemList 的视图签名 effect 中做）。
- `AppContext` 新增 `bulk: BulkManager` 字段；`main/index.ts` 装配并在 `before-quit` 调 `dispose()`（与 `syncManager?.dispose()` 并列【已核实：`src/main/index.ts:325-329`】）。
- `ipc-handlers.ts` 的 T01 过渡态：bulk 四个请求频道先注册为返回中文错误「批量操作尚未接入」（对标 0.6.0 T01 的「同步引擎尚未接入」做法），T02 替换为真实委托——保证 T01 时点 `ipc-contract` 测试全绿。

---

### 4. 程序调用流程

完整时序图见同目录 `sequence-diagram.mermaid`。

```mermaid
sequenceDiagram
    autonumber
    participant U as 用户
    participant R as 渲染层（ItemList/操作栏/对话框）
    participant M as BulkManager（主进程）
    participant B as BulkService / ExportService（core）
    participant N as NoteService / StorageService（既有）
    participant F as 文件系统（notes/ .trash/ 导出目录）

    rect rgb(232, 245, 243)
    Note over U,F: A 批量移入回收站（>20 条二次确认、进度、可取消）
    U->>R: 开启「批量管理」→ 勾选/全选（当前视图）
    U->>R: 点击「移入回收站」
    alt 选中 > 20 条（BULK_BATCH_THRESHOLD）
        R->>U: window.confirm「将移入回收站 N 条…可还原」
    end
    U->>R: 确认
    R->>M: bulk:start { operation: trash, ids }
    M-->>R: { runId, total }（立即返回）
    loop 串行逐条（每条之间检查取消）
        M->>B: trash(ids, ctx{ signal })
        B->>N: NoteService.delete(id)
        N->>F: rename notes/<id>.md → .trash/<id>.md；索引剔除
        N-->>B: 成功或中文错误（计入 issues，不中断）
        B-->>M: 逐条进度
        M-->>R: bulk:progress { running, n/N }
    end
    M-->>R: bulk:progress { completed, result「已移入 N 条」+ 失败清单 }
    R->>R: refreshNotes（watcher 已实时刷新，主动再刷一次）；清空选择
    end

    rect rgb(255, 248, 235)
    Note over U,F: B 批量打标签（乐观锁冲突计入失败；P1-03 预览）
    U->>R: 选中 → 「添加标签」/「移除标签」→ 对话框（现有标签多选 + 新建输入）
    R->>U: 预览「将为 N 篇添加标签 x，其中 M 篇已有将被跳过」（P1-03）
    U->>R: 开始
    R->>M: bulk:start { operation: tag, ids, tags, tagMode }
    loop 串行逐篇
        B->>N: readWithMtime(id) 取最新内容与 mtime
        alt 该篇零变化（已有/不存在）
            B->>B: 计入跳过
        else 有变化
            B->>N: update(id, patch, mtimeMs)
            alt mtime 冲突（并发修改）
                N-->>B: ConflictError → 计入失败，不中断
            else 成功
                N->>F: 原子写回 + 索引重建
            end
        end
        B-->>M: 进度
    end
    M-->>R: 终态 result：成功/跳过/失败计数 + 逐条原因
    end

    rect rgb(244, 246, 249)
    Note over U,F: C 批量导出（媒体复制与引用改写、进度、可取消）
    U->>R: 选中 → 「导出」→ 面板：目录选择（dialog:chooseDir，会话记住上次目录）+「包含关联媒体」默认开
    U->>R: 开始导出
    R->>M: bulk:start { operation: export, ids, dir, includeMedia }
    M-->>R: { runId, total }
    loop 串行逐篇（每条之间检查取消）
        B->>B: ExportNaming 规划文件名（非法字符/空标题回退 id/同名序号）
        opt includeMedia 开启
            B->>F: 提取 media/… 引用 → copyFile 到 <导出目录>/media/…（缺失引用保留并记录）
            B->>B: 正文引用归一为 media/…（外部引用不处理）
        end
        B->>F: SafeFs.atomicWrite <导出目录>/<标题>.md（front-matter 经 codec 往返）
        B-->>M: 进度（成功/失败逐条容错）
        M-->>R: bulk:progress { running, n/N }
    end
    M-->>R: 终态 result：成功 X · 失败 Y（逐条原因）· 输出目录 · 媒体计数
    R->>U: 结果面板：[打开目录]（bulk:reveal → shell.openPath）[完成]
    end

    rect rgb(243, 242, 250)
    Note over U,F: D 回收站批量还原 与 清空回收站（两入口语义一致）
    U->>R: 回收站视图开启批量管理 → 勾选 → 「还原所选」
    R->>M: bulk:start { operation: restore, ids }
    loop 串行逐条
        B->>N: NoteService.restore(id)
        alt 活跃区同 id 笔记已存在
            N-->>B: ValidationError → 跳过并报告（不覆盖）
        else 成功
            N->>F: rename .trash/<id>.md → notes/<id>.md；索引重建
        end
    end
    M-->>R: 终态 result（还原 N · 跳过 M 含原因）
    U->>R: 点击「清空回收站…」（设置面板入口同语义）
    R->>M: bulk:trashCounts
    M-->>R: { noteCount, mediaCount }
    R->>U: confirm「N 条笔记、M 个媒体文件，永久删除不可恢复」
    U->>R: 确认
    R->>N: 既有 storage:emptyTrash（永久删除 .trash/ 内容，保留目录结构）
    N->>F: 删除全部文件；保留 .trash/ 与 .trash/media/ 目录
    R->>R: refreshNotes；watcher 实时刷新
    end

    rect rgb(238, 238, 238)
    Note over U,M: E 取消（任何批量任务，>20 条要求可取消）
    U->>R: 进度旁点击「取消」
    R->>M: bulk:cancel { runId }
    M->>M: AbortController.abort()
    M->>B: 进行中条目完成后不再开始下一条
    B-->>M: 已完成部分计数
    M-->>R: bulk:progress { cancelled, result「已处理 n/N，已完成部分保留」}
    end
```

---

### 5. Anything UNCLEAR

以下各条均写明**所做假设**；工程师按「设计」列实现，主理人若裁定不同只需改对应小节。

1. **阈值 20 的存放位置**。PRD 裁定 5 说「本期不新增配置项」，任务背景说「只允许新增字段，不动既有字段」，两处口径不完全一致。**假设**：以 PRD 为准——放 `src/shared/constants.ts` 常量 `BULK_BATCH_THRESHOLD = 20`，不触碰 `config.json`。将来若需用户可调，新增 `bulk` 配置段（纯增量字段，不动既有）。
2. **选中集清理规则**（PRD 未明确）。**假设**：视图签名变化（回收站切换 / 过滤变化 / 进入退出搜索）即清空选择；开关关闭清空；执行期间锁定；发起操作时按「选中 ∩ 当前视图可见」取交集。
3. **导出改写的相对路径基准**。**已核实**引用为库根相对 `media/…`；**假设**导出后用户不移动 `.md` 文件位置（md 在导出目录根、媒体在其 `media/` 下，归一后的引用即正确相对路径）。若用户把 md 移到子目录，引用会失效——面板文案不承诺这一点。
4. **导出文件内容形态**。**假设**：导出原始笔记（含 front-matter）原样 + 仅正文媒体引用改写；front-matter 经现有 codec 往返（键序固定），外部手工编辑过的非常规 front-matter 会被规范化。不做「合并为单文件」（P2-02）。
5. **并发约束**。**假设**：同一时刻仅一个批量任务（与思源同步一致的单任务惯例）；执行中新发起返回校验错误。导出与打标能否并行——不做，保持简单。
6. **还原的两类失败分类**。活跃区同 id 冲突 → 跳过（PRD 明确）；「回收站内不存在」→ **假设**计失败（属异常情况，如执行期间被并发清空）。
7. **打标跳过计数粒度**。**假设**：逐篇判定——零添加/零移除的篇计跳过，部分生效计成功；与 P1-03 预览数字同口径（PRD 示例按此理解）。
8. **P1 项取舍**。**假设**：P1-02（会话记住目录 + 打开目录）与 P1-03（打标预览）成本低、排入任务（T04/T05）；P1-01（Ctrl/Shift）仅设计预留（选择模型用 `toggleBulkSelected(id)` 天然支持追加语义，范围选择只需记住锚点下标），不排入本期；P2 全部不做。
9. **回收站视图批量模式下的单条【还原】按钮**。**假设**：隐藏（避免与「还原所选」语义重叠、误点）；非批量模式保持现状。
10. **进度显示粒度**。P0-06 只要求 >20 条显示进度。**假设**：执行期间一律显示进度与取消按钮（实现更简单、体验超集）。
11. **`dialog:chooseDir` 扩展 vs 新频道**。**假设**：扩展既有频道加可选 `options`（向后兼容、改动最小）；若 G1 评审认为不应触碰既有频道签名，退路是新增 `bulk:chooseDir`（其余设计不变）。
12. **清空回收站确认的媒体计数来源**。既有 `StorageReport` 不含 `.trash/media/` 计数。**假设**：新增 `bulk:trashCounts` 频道（递归计数、跳过 `.tmp`），不改 `StorageService.inspect` 的既有语义。
13. **`bulk:progress` 与现有 `ipc-contract` 测试**。**已核实**该测试对推送频道只要求 `KbChanged` 在 `main/index.ts` 出现、其余频道键在 handlers 源码出现【已核实：`src/shared/__tests__/ipc-contract.test.ts:20,36-44`】；`bulk:progress` 经 handlers 内的 `broadcastBulkProgress` 发送即可通过，无需改 `PUSH_CHANNELS`。T05 仍补显式断言防回归。

**仍然开放的事项**（不影响 T01～T03 开工）：第 3 条的「导出后移动文件」场景文案措辞、第 11 条的频道取舍，可在 G1 评审时定夺。

---

## Part B：任务分解

### 6. 依赖包清单

```
（无新增）
- node:fs / node:path: 文件复制（copyFile）、目录遍历、路径拼接（Node 内置）
- 既有依赖复用：gray-matter（经 FrontmatterCodec，导出 front-matter 往返）
- Electron 既有能力复用：dialog.showOpenDialog（目录选择）、shell.openPath（打开导出目录）
```

不引入状态管理库、Markdown 解析库、压缩库；`package.json` dependencies 零变化（P0-07 验收）。

### 7. 任务列表（按依赖排序，共 5 个）

| Task ID | 名称 | 文件数 | Dependencies | Priority |
|---------|------|:--:|--------------|----------|
| T01 | 共享基础层：类型、阈值、IPC 契约、批量服务骨架（回收站/打标/还原） | 8 | 无 | P0 |
| T02 | 导出服务与主进程编排（命名/改写、管理器、IPC 注册、装配） | 8 | T01 | P0 |
| T03 | 渲染层批量管理模式与选择状态（三形态 + 回收站批量 + 操作栏） | 4 | T01 | P0 |
| T04 | 操作对话框与 App 接线（导出面板、打标对话框、进度订阅） | 3 | T01、T03（端到端需 T02） | P0 |
| T05 | 集成回归、P1 增强与非回归验证 | 4 | T02、T03、T04 | P0 / P1 |

**T01 共享基础层：类型、阈值、IPC 契约、批量服务骨架**

- 修改：`src/shared/types.ts`（Bulk 全部类型）、`src/shared/constants.ts`（`BULK_BATCH_THRESHOLD`）、`src/shared/ipc.ts`（5 个频道 + 载荷 + KbApi + `DialogChooseDirOptions`）、`src/preload/index.ts`（4 个请求方法 + `onBulkProgress`）、`src/renderer/api/kb.ts`（类型化包装）、`src/main/ipc-handlers.ts`（**过渡注册**：bulk 频道返回中文「批量操作尚未接入」；`broadcastBulkProgress` 就位）
- 新增：`src/core/bulk/bulk-service.ts`、`src/core/bulk/__tests__/bulk-service.test.ts`
- 完成判定：
  1. `npm run typecheck` 与 `npm test` 全绿；`ipc-contract` 测试自动覆盖 5 个新频道（正则、唯一性、preload/handlers 出现性）。
  2. `BulkService` 在 `createTestEnv` 临时知识库上通过 1.11 表中 trash / tag / restore / trashCounts 的全部用例（含 >20 规模串行、逐条容错、取消保留已完成、打标幂等与跳过计数、还原冲突跳过、`.kbmeta/siyuan-sync.json` 逐字节不变）。
  3. 既有测试（note-service / storage-service / siyuan 全部）不改且通过；`NoteService` / `StorageService` 源码零改动。
  4. `bulk:start` 等频道处于显式过渡态（中文错误），T02 完成判定中替换。

**T02 导出服务与主进程编排**

- 新增：`src/core/bulk/export-naming.ts`、`src/core/bulk/export-service.ts`、`src/core/bulk/__tests__/export-naming.test.ts`、`src/core/bulk/__tests__/export-service.test.ts`、`src/main/bulk-manager.ts`、`src/main/__tests__/bulk-manager.test.ts`
- 修改：`src/main/ipc-handlers.ts`（过渡桩替换为真实委托；`AppContext.bulk`；`dialog:chooseDir` 可选 options；`bulk:reveal`）、`src/main/index.ts`（BulkManager 装配、`before-quit` dispose）
- 完成判定：
  1. `ExportNaming` 纯函数用例全过（非法字符替换、空标题回退 id、同名序号含大小写不敏感与同批次规划名、三形态引用提取、`./media/` 与 `/media/` 归一、外部 URL 不处理、includeMedia 开关两态）。
  2. `ExportService` 在临时知识库 + 临时导出目录上通过 1.11 表全部用例（媒体复制与相对路径可解析、缺失媒体仍导出并记录、越界引用被拒、取消保留已导出、原子写无半写文件）。
  3. `BulkManager` 用例：单任务约束、start 立即返回、进度推送序列（running×N → 终态附 result）、cancel 未知 runId 空操作、dispose 取消进行中。
  4. T01 的「批量操作尚未接入」分支不再可达：四类操作经 IPC 全链路（临时库上以 BulkManager 直调模拟）走通。
  5. `config.json` 相关代码零改动；思源同步文件零改动。

**T03 渲染层批量管理模式与选择状态**

- 新增：`src/renderer/components/BulkActionBar.tsx`
- 修改：`src/renderer/state/store.ts`（bulk 状态字段与动作：开关、勾选切换、全选/清空、发起操作、视图签名清理）、`src/renderer/components/ItemList.tsx`（三形态复选框与开关、头部「已选 N 条/全选/清空」、回收站视图批量入口与清空按钮、批量模式下隐藏单条还原按钮）、`src/renderer/styles/global.css`（bulk-bar / bulk-check / bulk-result-list / bulk-progress）
- 完成判定：
  1. `npm run typecheck` 与 `npm run build` 通过。
  2. store 动作逻辑经代码走查 + 构建验证：开关关闭清选择、视图签名变化清选择、全选范围 = 当前视图可见列表、发起操作传「选中 ∩ 可见」交集、执行期间锁定。
  3. 三形态（普通/搜索/回收站）均可开启/关闭批量管理；开启后点击行切换选中而不进阅读区；操作栏按视图形态显示对应按钮组；执行中显示 n/N 与取消、终态显示结果汇总。
  4. 手工界面验证（隔离实例，见第 8 节约定）在 T05 集中执行；本任务完成判定以构建 + 逻辑走查为准，与 T02 联调后由 T05 验收 P0-01/05/06 的界面行为。

**T04 操作对话框与 App 接线**

- 新增：`src/renderer/components/ExportDialog.tsx`、`src/renderer/components/TagBatchDialog.tsx`
- 修改：`src/renderer/App.tsx`（挂载三个新组件、订阅 `onBulkProgress` 写 store、终态触发 refreshNotes 与状态栏摘要）
- 完成判定：
  1. `npm run typecheck` 与 `npm run build` 通过。
  2. 导出面板：目录经系统对话框选定（标题「选择导出目录」）、「包含关联媒体」默认开启、进度 n/N + 取消、结果（成功/失败逐条原因、输出目录、媒体提示）、【打开目录】按钮（P1-02）。
  3. 打标对话框：现有标签多选 + 新建输入、添加/移除两模式、P1-03 预览数字（与执行结果同口径）、不二次确认。
  4. 全部界面文案简体中文；弹窗/按钮复用既有样式类与新增最小类集；移入回收站 >20 条的确认文案含确切条数与「可还原」。

**T05 集成回归、P1 增强与非回归验证**

- 修改：`src/core/__tests__/fixtures.ts`（TestEnv 装配 BulkService/ExportService）、`src/shared/__tests__/ipc-contract.test.ts`（bulk 频道显式断言）、`src/renderer/state/store.ts` + `src/renderer/components/ExportDialog.tsx`（P1-02：`exportLastDir` 会话内记住上次目录并作为 defaultPath）
- 完成判定：
  1. 全量 `npm test` 与 `npm run typecheck` 绿；`package.json` dependencies 无新增；思源同步、MCP、单条删除/还原/打标相关测试全部不改且通过（非回归）。
  2. 隔离实例手工验证（`npm run build` + `--user-data-dir` 临时目录，见第 8 节）逐条覆盖 PRD 验收：P0-01 三形态批量管理；P0-02 选 30 条确认框含「30」、构造 1 条失败其余完成、删除后推送思源行为与单条一致；P0-03 选 5 篇（2 篇已有「工作」）添加「工作」+「归档」的跳过/添加计数、移除后其余标签不受影响、并发冲突计入失败；P0-04 三篇含图导出可被外部 Markdown 工具正常显示、同名 `(2)` 序号、50 篇中途取消显示已完成数、缺失媒体仍导出；P0-05 回收站 3 条其中 1 条同 id 冲突 → 2 还原 1 跳过、清空确认含笔记/媒体计数且两入口（设置/回收站视图）行为一致；P0-06 50 条删除执行中取消 → 已完成数一致、剩余不变；P0-07 操作后列表免重启实时刷新、`config.json` 既有字段不变、纯批量操作后同步记录逐字节一致。
  3. P1-02 验证：同一次运行内第二次导出默认定位上次目录；【打开目录】调起系统文件管理器。P1-01 未实现（设计预留），P2 未开工。
  4. 回归结论记录：单条删除/还原/打标、思源推送拉取护栏、存储体检与孤儿媒体清理行为与 0.6.0 一致（对照既有测试与手工抽查）。

### 8. 共享知识（跨文件约定）

```
进程与分层
- src/core/bulk/ 不得 import electron；BulkService/ExportService 的依赖（VaultService/NoteService/StorageService/SafeFs/FrontmatterCodec）经构造注入
- BulkManager 是主进程唯一编排点：单任务约束、runId、AbortController；进度经注入的 pushProgress 回调（ipc-handlers 的 broadcastBulkProgress 与 broadcastSiyuanProgress 同做法）
- shell.openPath / dialog 等 Electron 能力只出现在 ipc-handlers.ts，不进 core 与 manager

IPC
- 频道命名 <域>:<动作>，须匹配 ^[a-z]+:[a-zA-Z]+$；响应统一 IpcResult 信封；错误消息简体中文
- 每个新频道必须同时出现在 shared/ipc.ts、preload/index.ts、main/ipc-handlers.ts（ipc-contract 自动校验）
- bulk:start 立即返回 { runId, total }；执行结果只经 bulk:progress 终态推送（state=completed/cancelled/failed，附 result）送达，渲染层不轮询
- 取消契约与视频下载不同：批量取消不抛 CANCELLED_MESSAGE 错误信封，终态由推送表达
- dialog:chooseDir 的 options 参数可选；缺省行为（标题「选择知识库根目录」）不得改变

批量执行
- 串行逐条；每条之间检查 signal.aborted；单条失败计入 issues（简体中文原因）不中断；已完成部分在取消/失败后保留
- 全部写操作复用既有单条路径：删除=NoteService.delete、还原=NoteService.restore、打标=readWithMtime+update（乐观锁）、清空=既有 storage:emptyTrash；批量层禁止绕过 NoteService 直接改 notes/ 或 .trash/ 文件
- 批量层禁止写 .kbmeta/（同步记录）与调用 SiyuanSyncManager；导出对知识库只读，只写用户选定的导出目录
- 阈值只用常量 BULK_BATCH_THRESHOLD（=20），确认与进度判定都在渲染层，主进程只执行与事实计数；两侧数字必须同口径（同一选中集）
- 同一时刻仅一个批量任务；执行中新发起返回校验错误「已有批量操作正在进行」

渲染层选择态
- store 是唯一事实源：bulkMode / bulkSelectedIds；ItemList 三形态共享
- 视图签名（viewTrash + filterType + filterTag + 搜索态 query）变化即清空选择；开关关闭清空；执行期间锁定
- 发起操作与「已选 N 条」显示都按「选中 ∩ 当前视图可见 id」交集计算

导出规则
- 文件名：非法字符 \ / : * ? " < > | 与控制字符（<0x20）替换为 _；去首尾空白；空标题回退 id；同名追加「 (2)」「 (3)」…（大小写不敏感，比对既有文件 ∪ 本批次规划名）
- 媒体引用只处理站内 media/… 形态（含 ./media/、/media/ 归一）；file://、http(s)、siyuan://、锚点一律原样
- includeMedia=false 时不复制、不改写（连归一也不做），结果提示「未导出媒体，引用保持原样」
- 缺失媒体：引用保留、该篇仍导出、计入 mediaMissingNotes
- 导出文件用 SafeFs.atomicWrite 写入；媒体复制目标已存在则跳过（同批次共用）
- front-matter 经 FrontmatterCodec 往返（serialize(parseFull(raw))），不手工拼 YAML

现有约定（保持不变）
- front-matter 键固定、时间戳 ISO 8601 UTC、媒体引用 POSIX 相对路径（库根基准）
- watcher（notes/ 与 .trash/，300ms 防抖）实时刷新机制零改动；批量终态后渲染层另主动 refreshNotes() 一次（现行惯例）
- 界面文案全部简体中文；错误经 IpcError 信封透传，状态栏显示；不新增依赖、不改既有设置字段、不动 package.json/CHANGELOG（发布归 S5）

验证与隔离（硬约定，沿用 0.6.0）
- 界面手工验证必须隔离：先 npm run build，再 npx electron . --user-data-dir=<系统临时目录下的新目录> 启动（默认知识库落在该数据目录 kb/ 下）
- 禁止：用真实用户配置启动（不带 --user-data-dir）；读写真实应用数据目录 C:\Users\87110\AppData\Roaming\local-knowledge-base 与 F:\tool\zsk\data；在测试或验证中填入真实 Token
- 关闭验证实例只按 PID 关自己启动的进程；验证结束删除自建的临时目录
- core 测试一律用 createTestEnv 临时知识库 + 独立临时导出目录，测后 cleanup
```

### 9. 任务依赖图

```mermaid
graph LR
    T01["T01 共享基础层：契约与服务骨架"] --> T02["T02 导出服务与主进程编排"]
    T01 --> T03["T03 渲染层批量模式与选择状态"]
    T03 --> T04["T04 操作对话框与 App 接线"]
    T02 --> T05["T05 集成回归、P1 增强与非回归验证"]
    T04 --> T05
```

T02 与 T03 都只依赖 T01，可并行；T04 依赖 T03（组件挂载与选择态），其端到端联调需要 T02，但可先按契约开发（联调顺延到 T05）；T05 是收敛点。最长链 T01 → T03 → T04 → T05（三步），无超过此长度的线性依赖；没有一文件一任务的伪分解，每个任务 ≥3 个相关文件且按层次/模块分组。

---

## 附：P0 需求覆盖矩阵

| 需求 | 设计落点 | 任务 | 备注 |
|------|----------|------|------|
| P0-01 批量管理模式 | 1.3（1）、1.12 | T03 | 三形态统一；全选=当前视图；开关关闭清选择 |
| P0-02 批量移入回收站 | 1.4、1.8 | T01、T02（进度）、T03、T05 | 复用 NoteService.delete；>20 二次确认；不碰同步记录 |
| P0-03 批量打标签 | 1.5 | T01、T03、T04（P1-03 预览） | 乐观锁冲突计失败；幂等与跳过口径见 UNCLEAR 7 |
| P0-04 批量导出 | 1.3（3）、1.6 | T02、T04 | 媒体默认复制+归一改写；命名/序号/回退规则；逐条容错 |
| P0-05 回收站批量 | 1.7 | T01、T02（trashCounts）、T03 | 冲突跳过并报告；清空复用既有频道+计数确认 |
| P0-06 进度与取消 | 1.3（4）、1.8 | T01、T02、T03 | >20 显示进度可取消；设计为执行期间一律显示（UNCLEAR 10） |
| P0-07 一致性与非回归 | 1.9、第 8 节 | 全部任务 | watcher 零改动；同步记录/配置/依赖零变更；T05 回归验收 |
| P1-02 导出体验 | 1.6、1.12 | T04、T05 | 会话记住目录 + 打开目录（bulk:reveal） |
| P1-03 打标预览 | 1.5 | T04 | 预览与结果同口径 |
| P1-01 选择增强 | 1.3（1）预留 | 不排入本期 | toggle 语义天然支持追加；UNCLEAR 8 |