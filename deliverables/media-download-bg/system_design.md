# 本地知识库 · 视频下载后台化 系统设计

> 撰写：S2 架构师 高见远 ｜ 日期：2026-12-20 ｜ 状态：设计定稿（OQ1–OQ5 已按 PRD §7 建议裁定，OQ5 本设计裁定见 §1.4）
> PRD 基线：`deliverables/media-download-bg/prd.md`（G1 复核通过；§2 现状根因、§4 范围 R1–R5、§5 验收 AC-1~11、§6 文案定稿、§8 红线为最终依据）
> 应用基线：main HEAD 9c441ed（v0.16.3）。Electron 33 + electron-vite + React 18 + TypeScript + vitest；渲染层自研 CSS 单文件 token 族。测试基线 1761 例 / 91 文件（S3 开工前实跑复核）。
> 硬性约束（PRD §8 红线继承）：零新增 npm 依赖；文案 §6 定稿逐字；零新增 token 倾向；零新增浮层；执行层受保护面（video-fetcher / process-tree / siyuan / note-service / bulk-manager / pdf-export）零触碰；不动 package.json 版本号 / CHANGELOG。

**核实标记约定**

- 【已核实】＝读过本仓库源码，附「文件:行号」，可直接复核。
- 【推断】＝基于源码结构的合理推断，风险已登记 §5。

---

## Part A：系统设计

### 1. 实现方案

#### 1.1 范围与现状核实（设计事实基线）

本期覆盖 R1–R5 全部；范围外项（并发队列 / 系统通知 / 自动重试 / 本地文件路径后台化 / 表单形态优化）不做，登记见 §5。

PRD §2 三层根因逐条实读核实，全部属实：

| # | PRD 断言 | 核实结果 |
|---|---|---|
| 1 | 下载编排在主进程，渲染层仅持 Promise | 【已核实】`src/main/ipc-handlers.ts:444-493`——VideoFetcher 进度回调广播所有窗口（L444-450）；`video:downloadCopy` / `video:audioDownloadCopy` handler 内完成「下载→入库→临时目录清理」全程（L457-486）；`saveAbort` 为模块级单变量（L452） |
| 2 | 全屏遮罩阻塞 + 进度/取消绑定弹窗生命周期 | 【已核实】`VideoSaver.tsx:257` `.modal-mask` 无条件 `onClick={close}`（无 busy 守卫，对照 `ExportDialog.tsx:70` 有 `running ? undefined : closeClick` 守卫）；进度订阅 `useEffect if (!open) return`（`VideoSaver.tsx:89-92`）；进度/取消 UI 仅在弹窗内（L406-426） |
| 3 | 任务态零全局面 | 【已核实】进度为组件本地 `useState`（`VideoSaver.tsx:57`）；`App.tsx:337` `{videoSaverOpen && <VideoSaver />}` 关闭即卸载；新建条目引用为组件本地 `useRef`（`VideoSaver.tsx:59`）——**组件卸载即丢失空条目清理引用**，这是后台化后取消清理必须入 store 的直接原因 |

可复用资产核实：

- 取消通道既有：`kb.videoCancel` / `kb.videoDiscardNote`（`src/preload/index.ts:44-45`；`ipc-handlers.ts:487-500`）；`CANCELLED_MESSAGE`/`isCancelledError` 跨层契约（`src/shared/cancel.ts:12-21`）。
- 进度契约既有：`VideoProgress {phase, percent, speed?, eta?, message?}`（`src/shared/types.ts:86-99`）；`IPC.VideoProgress = 'video:progress'` 已全窗口广播（`src/shared/ipc.ts:109`；`ipc-handlers.ts:444-450`）。
- 任务锁族先例：`bulkProgress` / `pdfBatchRunning` / `backupRunning` / `exportPdfRunning`（`src/renderer/state/store.ts:154,181,203,207` 族注释）+ `LOCK_BLOCKED_MESSAGE` 拦截文案先例（`src/renderer/lib/note-lock.ts:17`，经 `statusMessage {kind:'error'}` 披露，`store.ts:654`）。
- 状态栏形态先例：`status-item` 族 + `status-msg-{info,error}` + `mcp-dot` 常驻指示（`src/renderer/components/StatusBar.tsx:24-40`；`src/renderer/styles/global.css:1741-1795`）；statusMessage 5s 自清（`StatusBar.tsx:16-20`）。
- App 级 IPC 订阅先例：`kb.onKbChanged` / `onBulkProgress` / `onSyncProgress` 均为 `useEffect(..., [])` 常驻订阅、handler 落 store（`App.tsx:233,249,258`）——本特性进度订阅照此模式，**不依赖任何弹窗开关**。
- 取消后空条目清理现状语义【重要事实】：`VideoSaver.tsx:231-235` **仅 `cancelled && source === 'link'` 才 discard 新建空条目；失败终态不清理**（空条目留列表，用户可手动删）。编排迁移必须逐字镜像该分支，不得顺手"修复"（OQ4 沿用裁定）。
- 并发度 = 1 的架构事实：`TaskCancellation` 单槽位 + `saveAbort` 单变量 + 弹窗 busy 守卫——渲染层任务锁与之对齐即可，主进程零改动。

#### 1.2 总体方案与架构模式

一句话：**执行层一行不动，把「链接下载的编排 + 任务态 + 可见性」从 VideoSaver 组件生命周期整体搬到渲染层全局（store + 独立编排模块），可见性主承接面换成状态栏常驻指示位。**

```
renderer
├─ App.tsx
│    └─ kb.onVideoProgress(handleVideoProgress)      ← App 级常驻订阅（onBulkProgress 先例同款）
│         handler 守卫：仅 videoDownloadTask.status==='running' 时写 store（解析段事件被忽略，
│         弹窗内解析进度仍走 VideoSaver 既有本地订阅——AC-8 零回归）
├─ state/store.ts
│    ├─ videoDownloadTask: VideoDownloadTask | null  ← 会话态任务字段（任务锁 + 状态机载体）
│    ├─ startVideoDownload(req)   入口守卫（并发锁）+ 建任务 + 自动收起对话框 + §6-6 提示
│    ├─ cancelVideoDownload()     置 cancelPending + kb.videoCancel()（双入口共用）
│    └─ handleVideoProgress(p)    进度写任务态
├─ lib/video-task.ts（新建，纯模块）
│    ├─ 类型：VideoTaskStatus / VideoTaskKind / VideoDownloadTask / LinkDownloadRequest
│    ├─ PHASE_TEXT（自 VideoSaver 迁入，唯一来源）
│    ├─ 纯文案函数：buildDownloadStatusText / buildProgressMessage / buildTerminalSuccessText
│    ├─ 文案常量：DOWNLOAD_BUSY_MESSAGE / BACKGROUND_DOWNLOAD_MESSAGE（§6 定稿逐字）
│    └─ runLinkDownload(req, deps)  ← 编排主体（建条目→下载→写正文→终态收敛，依赖注入可测）
├─ components/VideoSaver.tsx
│    ├─ 链接分支 doSave → 委托 store.startVideoDownload（本地 copy/ref 分支原样保留）
│    └─ task.status==='running' 时渲染「任务态视图」（进度块复用既有 progress-* 类 + 取消）；
│       终态/空闲渲染既有表单（打开即复位——AC-5 复位空闲态口径不变）
└─ components/StatusBar.tsx
     └─ task.status==='running' 时常驻指示位：文本（§6-1）+ 内联取消 btn-sm + 点击重开对话框
main（零改动）
└─ ipc-handlers.ts L444-500 原样：进度广播 / 下载入库 / 取消 / 空条目清理，全部既有通道
```

架构模式沿用现状「store（useSyncExternalStore 极简 store）+ 组件 + lib 纯模块」三层【已核实：`store.ts:1-4` 头注释】，不新增层次、不引依赖。编排函数放独立 lib 模块而非 store.ts 内联，理由：① 编排含 300 行级 async 流程与多分支终态，store.ts 已 2227 行；② 依赖注入（deps 参数）使 vitest 无需 mock 模块即可测全部分支；③ `lib/bulk-pdf-plan.ts` 等纯函数先例支持该拆分惯例。

#### 1.3 D1–D7 设计决策

**D1 任务态全局化（store 字段 + 状态机）**

store 新增会话态字段（注释纪律照 `pdfBatchRunning` 族——"仅渲染层会话态不落盘"同款登记）：

```ts
// ---- 链接视频下载任务（本期；会话态不落盘——pdfBatchRunning 族注释惯例同款登记）----
/** 链接下载任务态（null = 无任务曾发起/终态后保留终态快照；任务锁 + 状态栏指示 + 空条目清理引用载体） */
videoDownloadTask: VideoDownloadTask | null;   // 初值 null
```

状态机（`VideoTaskStatus`，类型定义见 §3）：

```
idle（task === null，初值/重启后）
  └─ startVideoDownload 通过并发锁守卫 → running（建任务：kind/progress:null/createdNoteId:null/cancelPending:false）
running
  ├─ 下载+入库成功            → success（statusMessage 成功文案 + videoSaverOpen:false + refreshNotes）
  ├─ 主进程拒绝（CoreError）  → failed（statusMessage error 透传中文消息；空条目保留——现状语义）
  └─ 取消（CANCELLED）        → cancelled（新建条目 discard+refresh 后 statusMessage CANCELLED_MESSAGE）
终态快照保留在 store（status ≠ running）：状态栏指示仅在 running 显示（结束自动消失 ✓）；
下一次发起时整对象覆盖；对话框表单视图仅在非 running 渲染（AC-5「重开显示复位空闲态」✓）。
```

设计取舍：终态快照**不**立即清 null——保留 kind 供潜在展示与测试断言，代价为零（会话态、下次发起即覆盖）。cancelPending 标志防重复点击取消（点击→置位→按钮禁用→任务 Promise 拒绝终态复位）。

**进度订阅脱离弹窗**：App 级 `useEffect(() => kb.onVideoProgress(handleVideoProgress), [])` 常驻订阅（`onBulkProgress` 先例同款，`App.tsx:249`）。handler 守卫 `task?.status === 'running'` 才写 store——解析段（无任务）的进度事件在 App 层被忽略，VideoSaver 既有本地订阅继续服务弹窗内解析进度展示（AC-8 解析语义零回归）。同一通道多监听者合法（`ipcRenderer.on` 支持），无双写冲突（各自守卫不同生命周期）。

**D2 编排解耦（独立编排模块 + store 薄动作）**

- 编排主体 `runLinkDownload(req, deps)`（lib/video-task.ts）：自 `VideoSaver.doSave` 链接分支（`VideoSaver.tsx:156-244`）逐语义迁移——
  1. 目标解析：new → `kb.createNote`（meta 按 kind 三分支：video/music 条目 + url/summary 仅链接来源——镜像现状 L174-191），记录 `createdNoteId` 入任务态（**替代组件 useRef，卸载不丢**）；existing → `findNote` 查 `store.getSnapshot().notes`，不存在 throw「目标笔记不存在，请刷新后重试」（逐字）。
  2. 下载入库：kind==='music' → `kb.videoAudioDownloadCopy`；'video'/'mv' → `kb.videoDownloadCopy`（现状 isAudioOnly 判定折叠进 kind，三分支语义等价）。
  3. 正文写入：`buildVideoNoteBody` / `buildMusicNoteBody` / `buildMusicMvNoteBody`（既有 shared/video-note 纯函数）+ `appendToNote`（读-改-写带 mtime，自 VideoSaver 迁入模块——本地分支仍用自己的副本还是共用？→ 共用：模块导出 `appendToNote`，本地分支 import，消除重复；行为逐字不变）。
  4. 终态收敛（唯一收敛点）：成功 → `refreshNotes` + `statusMessage` 成功文案（§6-4 逐字）+ `videoSaverOpen:false` + task.status='success'；取消 → `createdNoteId !== null` 时 `kb.videoDiscardNote`（失败静默——现状注释口径 L146-147）+ `refreshNotes` + statusMessage `CANCELLED_MESSAGE`（info）+ task.status='cancelled'；失败 → statusMessage error（`err.message` 透传）+ task.status='failed'。
- **取消入口双保留、清理不重复**：对话框内「取消任务」按钮（既有）与状态栏「取消」（新增）都只调 `store.cancelVideoDownload()` = 置 cancelPending + `kb.videoCancel()`；空条目清理**只**发生在 runLinkDownload 的取消 catch 分支——单点收敛，两入口并发点击天然幂等（videoCancel 幂等 + discard 仅一次，createdNoteId 用后置 null）。
- 对话框收起/重开不中断任务：任务编排完全脱离组件（store + 模块闭包持 deps），`videoSaverOpen` 只是可见性开关。
- 本地 copy/ref 分支、解析（doParse）：留在组件内逐字不动（AC-8）。

**D3 状态栏指示（常驻指示位）**

- 落位：`StatusBar.tsx` footer 内、`statusMessage` 槽之后、MCP 状态项之前（spacer 右侧最显眼位；指示存续期与 statusMessage 一次性消息可短暂共存，语义不冲突）。
- 形态（§6 定稿逐字 + 零新增 token）：

```tsx
{task?.status === 'running' && (
  <span className="status-item status-video-task" title="查看下载进度" onClick={重开对话框}>
    {buildDownloadStatusText(task)}
    <button className="btn btn-sm" title="取消当前下载任务" disabled={task.cancelPending}
      onClick={(e) => { e.stopPropagation(); void cancelVideoDownload(); }}>取消</button>
  </span>
)}
```

- 文本 `buildDownloadStatusText`：`下载中 · {message}`；message = `progress.message ?? (progress ? PHASE_TEXT[phase] : '准备中…')`（镜像现状 L416 兜底表达式）；`percent !== null` 追加 `（{n}%）`（`Math.round`，镜像 L419）；`speed` 追加 ` · {speed}`。**eta 不进状态栏**（§6-1 未列；窄条空间取舍，弹窗任务视图仍显示完整 eta）。
- 新增 CSS 仅一个辅助类 `.status-video-task`（cursor:pointer + max-width/ellipsis 复用 `status-path` 同款声明 + 取消按钮内联间距）——**纯类、零新增设计 token（--var）**、零动画（prefers-reduced-motion 天然满足）。
- 结束自动消失：指示渲染条件 `status === 'running'`，终态快照即隐藏。
- 点击重开：`store.set({ videoSaverOpen: true })` → VideoSaver 任务态视图（D4）。取消按钮 `stopPropagation` 防触发重开。

**D4 对话框收起形态（OQ5 裁定：自动收起）**

裁定 **发起后自动收起 + 状态栏接管**（PRD 倾向项），论证：

1. **交互成本最低**：少一个「后台运行」按钮、少一个中间态（表单→手动收起→任务视图）；用户点「保存」的意图已是"开始下载"，再问一次"要后台吗"是冗余决策。
2. **实现成本更低**：VideoSaver 状态视图从「表单态 + 运行态 + 收起切换」三态收敛为两态（running→任务视图 / 非 running→表单），分支测试面更小。
3. **语义安全**：ExportDialog 遮罩守卫的存在理由是「进度与取消须可见直至终态」——状态栏指示位已完整承接可见性与取消入口，收起不产生"黑盒"（PRD §2.1 根因 2 的反面正是我们要消除的）。
4. **一致体验**：配合 §6-6 一次性提示「下载已在后台进行，可继续浏览其它笔记。」给用户收起时机以解释，行为可预期。
5. 重开路径完备：运行中点工具栏「保存资源」/状态栏指示 → 任务态视图（进度 + 取消 + 关闭）；终态/空闲 → 复位表单（AC-5）。

两方案均满足 AC-1；本裁定不引入新浮层（复用既有 modal-mask 族）。

**D5 并发任务锁**

- 守卫单点：`startVideoDownload` 入口——`getSnapshot().videoDownloadTask?.status === 'running'` 时直接 `statusMessage {kind:'error', text: DOWNLOAD_BUSY_MESSAGE}` 返回，**不调任何 kb、不 spawn 第二任务**（AC-7）。
- 文案：`已有下载任务进行中，请等待完成或先取消。`（§6-5 逐字；kind 取 **error 族**——对齐 `LOCK_BLOCKED_MESSAGE` 拦截先例的置法（`store.ts:654`），拦截语义一致）。
- 双保险：运行中对话框渲染任务态视图（无表单、无保存按钮），锁拦截是防御纵深（防未来新增入口绕过 UI）。
- 解析段不占任务锁：解析是弹窗内同步等待语义（busy 守卫既有），与任务链互不感知；「任务运行中 + 用户重开对话框再解析」的窗口被任务态视图关闭（运行中无表单）——规避 `TaskCancellation` 单槽位上 parse 与 download 互踩（§5-3 登记）。

**D6 IPC 面结论：零新增频道、零载荷变更**

逐项核实所需能力全部既有：进度 `video:progress` 推送（广播，`ipc-handlers.ts:444-450`）、发起 `video:downloadCopy` / `video:audioDownloadCopy`、取消 `video:cancel`、空条目清理 `video:discardNote`、建条目 `note:create`（createNote 既有）、正文更新 `note:update`。**主进程编排段无需微调**——取消/清理本就是独立 IPC 由渲染层编排（现状即如此），主进程不存在"编排依赖渲染层存活"的耦合。`src/shared/ipc.ts`、`src/shared/types.ts`、preload、ipc-contract 测试**零 diff**。此点较 PRD 预估（"ipc-handlers 编排段微调"）更优，登记 §5-1。

**D7 执行层零触碰**

零改动（受保护面全数确认）：`src/main/video-fetcher.ts`、`src/main/process-tree.ts`、`src/main/ipc-handlers.ts`、`src/core/siyuan/`、note-service、bulk-manager、pdf-export、`src/shared/*`、`src/preload/*`、`src/main/index.ts`。改动面收敛为：**渲染层 5 个既有文件 + 1 个新模块 + 2 个测试文件**（清单 §2）。无越界项。

#### 1.4 OQ 裁定落实（按 PRD §7 建议 + OQ5 本设计定夺）

| # | 裁定 | 设计落点 |
|---|---|---|
| OQ1 | 并发=1，不做队列（沿建议） | D5 任务锁；TaskCancellation 单槽位不动 |
| OQ2 | 不做系统通知（沿建议） | 仅状态栏指示 + statusMessage |
| OQ3 | 不做自动重试/断点续传（沿建议） | 失败仅手动重试=重开对话框重新解析→保存；编排无重试逻辑 |
| OQ4 | 取消清理沿用现状口径（沿建议） | D2：仅 cancelled 分支 discard 新建条目；失败保留空条目（现状语义逐字，§1.1 事实）；挂载场景 createdNoteId=null 零触碰 |
| OQ5 | **自动收起**（本设计定夺，论证见 D4） | D2/D3/D4 |
| UNCLEAR-1/2 | 范围澄清沿建议 | 表单形态与本地保存路径均不在改动面 |

#### 1.5 回滚与兼容

- **零 prefs / config / 落盘新字段**：`videoDownloadTask` 为会话内存态，重启即 idle；`PREFS_VERSION` 不动；红线 3 满足。
- **老行为零回归（AC-8）**：本地 copy/ref、解析等待、未发起即关框、引擎就绪常规流——四条路径代码逐字保留；唯一共享化改动是 `appendToNote` 提为模块导出（行为等价重构）。
- **回滚**：单提交 revert 即可（无数据迁移、无配置残留）；主进程零改动使回滚面天然最小。
- 老版本兼容不适用（渲染层与主进程同包发布）。

#### 1.6 测试设计

**单测（可自动化面，vitest node 环境，deps 注入 mock kb/store）**——新建 `src/renderer/lib/__tests__/video-task.test.ts`：

| 组 | 断言 | 分支来源口径 |
|---|---|---|
| 纯文案函数 | `buildDownloadStatusText`：有/无 percent × 有/无 speed 四组合逐字（§6-1）；message 缺省走 PHASE_TEXT；progress null 走「准备中…」 | ④ 有/无 percent |
| 终态文案 | `buildTerminalSuccessText` 三分支：视频已保存 / 音乐已保存 / MV 已保存（§6-4 逐字） | ① 视频/音乐/MV |
| 编排·成功 | videoDownloadCopy（或 audio 分支按 kind）→ appendToNote 正文含信息块 → refreshNotes → statusMessage 成功文案 + task=success + videoSaverOpen:false | ① ×③ |
| 编排·失败 | 下载 reject 非取消错误 → statusMessage error 透传消息原样 + task=failed + **discardNote 不调用**（现状失败保留语义） | ③ + 新建分支 |
| 编排·取消（新建） | reject CANCELLED → `videoDiscardNote(createdNoteId)` 调用一次 + refreshNotes + CANCELLED_MESSAGE + task=cancelled | ② 新建 + ③ |
| 编排·取消（挂载） | createdNoteId=null → **discardNote 零调用** + 其余同取消 | ② 挂载 |
| 编排·取消清理失败静默 | videoDiscardNote reject → 不掩盖取消终态 | ② |
| 并发锁 | running 中再调 startVideoDownload → statusMessage=DOWNLOAD_BUSY_MESSAGE（error）+ videoDownloadCopy/createNote 零调用 + 原任务字段不动 | AC-7 |
| 进度订阅 | handleVideoProgress：running → task.progress 更新；无任务（解析段）→ 不写任何字段——**订阅不依赖 videoSaverOpen 的断言：videoSaverOpen 任意值不影响结果** | AC-3 |
| 取消动作 | cancelVideoDownload：running → kb.videoCancel 一次 + cancelPending 置位；cancelPending 中重复点击 → 不再调用（幂等）；非 running → 无操作 | AC-4 前端面 |
| 任务锁互斥手法 | 沿用 bulkProgress 互斥族测试先例（`lib/__tests__/bulk-pdf-export.test.ts` 手法参照） | — |

组件层（可选增量，`components/__tests__/` 新文件）：StatusBar 指示渲染——running 显示 §6-1 文本 + 取消按钮 + title 三常量；终态/无任务不渲染；点击重开置 videoSaverOpen。VideoSaver 任务态视图渲染断言（running → 无表单 + 进度块 + 取消）。

**既有零回归**：`video-fetcher.test.ts` / `process-tree.test.ts` / `ipc-contract.test.ts` 零改动零弱化；全量 `npm test` ≥1761 例 + 增量（AC-11）；`npm run typecheck` 通过。

**隔离手工面（渲染/Electron 生命周期，提交说明列明）**：AC-1 收起后浏览不受阻（列表点击即切、无遮罩）；AC-2 连续切 ≥3 篇（含编辑退出）任务存活 + 落库字节断言；AC-3 指示实时刷新与跨视图存续；AC-4 取消全链（进程树终止以任务 Promise 拒绝为代理 + 回收站可见空条目）；AC-6 失败披露中文原因 + 临时目录无残留；AC-8 四分支回归走查。测试用链接取小体积资源或 mock 源（网络域纪律沿历批）。

#### 1.7 UI 落位与样式纪律

- 指示位：`.status-item` 族 + 新增唯一辅助类 `.status-video-task`（声明仅限 cursor/ellipsis/间距，复用既有 `--space-*` / `--text-faint` / `--font-size-caption` var）；取消按钮复用 `.btn .btn-sm`。
- 任务态视图：复用 `.modal-mask` / `.modal` / `.progress-track` / `.progress-fill`（含 `.indeterminate`）/ `.progress-row` / `.progress-text` / `.btn-sm` 全既有类，零新类。
- 零新增浮层：overlayOpen 名单（`App.tsx:203-222`）零增量；Esc 层序表（`shortcut-table.ts:83-84`）零改动；tokens.test 预期零更新（无新 token）。

### 2. 文件清单

```
F:\workspace\商城\knowledge-base\
├─ src/renderer/
│  ├─ lib/
│  │  ├─ video-task.ts                    ★ 新建——任务类型/PHASE_TEXT/文案常量与纯函数/编排主体/appendToNote
│  │  └─ __tests__/
│  │     └─ video-task.test.ts            ★ 新建——编排与纯函数单测（§1.6 全组）
│  ├─ state/
│  │  └─ store.ts                         ✎ 改——videoDownloadTask 字段 + startVideoDownload/cancelVideoDownload/handleVideoProgress 三薄动作
│  ├─ components/
│  │  ├─ VideoSaver.tsx                   ✎ 改——链接分支委托编排 + 任务态视图 + PHASE_TEXT/appendToNote 改 import
│  │  ├─ StatusBar.tsx                    ✎ 改——常驻指示位（文本/取消/重开）
│  │  └─ __tests__/
│  │     └─ video-task-indicator.test.ts  ★ 新建（可选增量）——指示位/任务视图渲染断言
│  └─ App.tsx                             ✎ 改——kb.onVideoProgress 常驻订阅接线（1 处 useEffect）
└─ src/renderer/styles/
   └─ global.css                          ✎ 改——.status-video-task 辅助类（1 个，零新 token）
```

受保护面（零触碰）：`src/main/**`（含 ipc-handlers / video-fetcher / process-tree）、`src/core/**`、`src/shared/**`、`src/preload/**`、`package.json`、`CHANGELOG.md`。

### 3. 数据结构与接口

```mermaid
classDiagram
    class VideoTaskStatus { <<type>> running | success | failed | cancelled }
    class VideoTaskKind { <<type>> video | music | mv }
    class VideoDownloadTask {
        +VideoTaskStatus status
        +VideoTaskKind kind
        +VideoProgress|null progress
        +string|null createdNoteId 取消清理引用（新建条目；挂载=null）
        +boolean cancelPending 防重复取消
    }
    class LinkDownloadRequest {
        +string url 解析后最终链接
        +VideoTaskKind kind
        +string target new|existing
        +string noteTitle
        +string[] tags
        +string targetNoteId existing 时用
        +string description 简介（clipText 200 摘要入 meta）
        +string|undefined webpageUrl
    }
    class VideoTaskDeps {
        <<interface 依赖注入>>
        +kbApi KbApi
        +setStore(patch) void
        +getSnapshot() AppState
        +refreshNotes() Promise
    }
    class videoTaskModule {
        <<module lib/video-task.ts>>
        +PHASE_TEXT Record~phase,string~
        +DOWNLOAD_BUSY_MESSAGE string 常量§6-5
        +BACKGROUND_DOWNLOAD_MESSAGE string 常量§6-6
        +buildProgressMessage(p:VideoProgress|null) string
        +buildDownloadStatusText(task) string §6-1
        +buildTerminalSuccessText(kind) string §6-4
        +runLinkDownload(req,deps) Promise~void~ 编排+终态收敛
        +appendToNote(noteId,text) Promise~void~ 自VideoSaver迁入
    }
    class StoreActions {
        <<store.ts 薄动作>>
        +startVideoDownload(req) Promise~void~ 并发锁守卫+建任务+收起+§6-6提示
        +cancelVideoDownload() Promise~void~ cancelPending+videoCancel
        +handleVideoProgress(p:VideoProgress) void 仅running写任务态
    }
    class VideoSaver {
        +doSave() 本地分支原样/链接分支委托startVideoDownload
        +任务态视图 task.status==running 时渲染
    }
    class StatusBar {
        +指示位 task.status==running 渲染
    }
    class App {
        +useEffect kb.onVideoProgress(handleVideoProgress) 常驻订阅
    }
    videoTaskModule --> VideoDownloadTask : 产出/消费
    videoTaskModule --> LinkDownloadRequest : 入参
    videoTaskModule --> VideoTaskDeps : 注入
    StoreActions --> videoTaskModule : 委托编排
    VideoSaver --> StoreActions : 发起/取消
    StatusBar --> StoreActions : 取消/重开
    App --> StoreActions : 进度落任务态
    StoreActions --> VideoDownloadTask : 读写 store 字段
```

`VideoProgress` / `NoteType` / `StatusMessage` 沿用 `src/shared/types.ts` 与 store 既有定义，零变更。

### 4. 程序调用流程

```mermaid
sequenceDiagram
    autonumber
    actor U as 用户
    participant VS as VideoSaver
    participant ST as store(动作)
    participant OR as runLinkDownload(lib)
    participant KB as kb(preload→main)
    participant APP as App(订阅)
    participant SB as StatusBar

    Note over VS: 链接模式：解析完成(info就绪)后点「保存」
    U->>VS: doSave（链接分支）
    VS->>ST: startVideoDownload(req)
    alt 并发锁：task.status==running
        ST-->>U: statusMessage error「已有下载任务进行中，请等待完成或先取消。」（不 spawn）
    else 空闲
        ST->>ST: videoDownloadTask={running,kind,createdNoteId:null,...}
        ST->>ST: videoSaverOpen:false（自动收起 OQ5）+ statusMessage info §6-6
        ST->>OR: runLinkDownload(req, deps)
        OR->>KB: note:create（target=new）→ createdNoteId 写入 task
        OR->>KB: video:downloadCopy / video:audioDownloadCopy（await）
        loop 下载全程（主进程 VideoFetcher 驱动）
            KB--)APP: video:progress 广播（全窗口）
            APP->>ST: handleVideoProgress(p)（守卫 running）
            ST->>SB: task.progress 更新 → 指示「下载中 · {msg}（n%） · speed」实时刷新
        end
        alt 成功
            OR->>KB: note:update（正文=信息块+简介+媒体引用）
            OR->>ST: refreshNotes + statusMessage「视频已保存/音乐已保存/MV 已保存」+ task=success
        else 失败（CoreError）
            OR->>ST: statusMessage error（中文原因透传）+ task=failed（空条目保留）
        else 取消（CANCELLED）
            U->>SB: 点「取消」（或对话框内「取消任务」）
            SB->>ST: cancelVideoDownload() → cancelPending + kb.videoCancel()
            KB--)OR: 下载 Promise reject(CANCELLED)
            OR->>KB: video:discardNote(createdNoteId)（仅新建；失败静默）
            OR->>ST: refreshNotes + statusMessage「已取消」+ task=cancelled
        end
    end
    Note over SB: task.status≠running → 指示自动消失；终态经 statusMessage 5s 披露
```

重开路径：运行中点状态栏指示 / 工具栏「保存资源」→ `videoSaverOpen:true` → VideoSaver 渲染任务态视图（task.progress + 取消 + 关闭）；终态后重开 → 既有复位表单。

### 5. Anything UNCLEAR / 偏差与新发现登记

1. **【偏差·更优】ipc-handlers 编排段无需微调**：PRD §10 预估改动面含"ipc-handlers 编排段微调"，实读确认主进程编排零渲染层耦合（取消/清理皆独立 IPC），**主进程零 diff**（D6）。施工时如发现例外须回补登记。
2. **【事实锁定】失败终态不清理空条目**：现状仅取消分支 discard（`VideoSaver.tsx:231-235`）。编排逐字镜像，不顺手扩展；若用户后续反馈"失败留空条目烦人"，属新需求另立。
3. **【设计关闭的窗口】解析与任务链共用 TaskCancellation 单槽位**：若任务运行中允许弹窗表单解析，parse 可能与 download 互踩。任务态视图（运行中无表单）+ 并发锁双保险关闭该窗口；解析段自身语义（弹窗内等待、可取消）零改动。
4. **【推断】指示位与 statusMessage 共存**：终态时指示消失与 5s 消息同屏无冲突；发起时 §6-6 info 消息与指示同屏属预期（消息 5s 自清后仅剩指示）。无实现风险，列为交互走查项。
5. **【假设】eta 不进状态栏文本**：§6-1 未列 eta，按定稿执行；如 S3 实感空间充裕想加，属文案变更须回 G1，不在本设计预留。
6. **【纪律提醒】**：`App.tsx:87` 已有批量 PDF 的同名 `PHASE_TEXT`（不同域、不同映射）——迁移 VideoSaver 的 PHASE_TEXT 至 lib/video-task.ts 时**不得**与 App 内常量混淆或合并；VideoSaver/App 两处 import 来源各自明确。

---

## Part B：任务分解

### 6. 依赖包清单

**零新增 npm 依赖**（红线 1）。全部以既有能力实现：

```
- react@^18.2.0（既有）: useSyncExternalStore 订阅 / 组件渲染
- vitest（既有 devDep）: 单测；无新测试框架
- electron IPC / preload（既有）: video:* 通道零增量
```

### 7. 任务列表（按依赖排序，共 3 个）

> 硬约束自检：≤5 任务 ✓；每任务 ≥3 文件 ✓；首任务为基础设施 ✓；依赖链短（T02/T03 仅依赖 T01）✓。

**T01 任务态基础设施：类型/常量/纯函数模块 + store 字段 + 样式辅助类**（P0，依赖：无）

- Source Files: `src/renderer/lib/video-task.ts`（新建骨架：VideoTaskStatus/VideoTaskKind/VideoDownloadTask/LinkDownloadRequest/VideoTaskDeps 类型、PHASE_TEXT 迁入、DOWNLOAD_BUSY_MESSAGE/BACKGROUND_DOWNLOAD_MESSAGE 常量、buildProgressMessage/buildDownloadStatusText/buildTerminalSuccessText 纯函数）、`src/renderer/state/store.ts`（videoDownloadTask 字段声明+初值+族注释）、`src/renderer/styles/global.css`（.status-video-task 辅助类）
- 验收锚点：typecheck 通过；纯函数四组合/三分支文案逐字（§6）；零新 token。

**T02 编排与状态接线：runLinkDownload + store 三动作 + App 订阅 + VideoSaver 委托**（P0，依赖：T01）

- Source Files: `src/renderer/lib/video-task.ts`（runLinkDownload/appendToNote 实现）、`src/renderer/state/store.ts`（startVideoDownload 并发锁守卫/cancelVideoDownload/handleVideoProgress）、`src/renderer/App.tsx`（onVideoProgress 常驻订阅 1 处 useEffect）、`src/renderer/components/VideoSaver.tsx`（链接分支委托 + 本地分支保留 + appendToNote/PHASE_TEXT 改 import）、`src/renderer/lib/__tests__/video-task.test.ts`（新建，§1.6 全组：纯函数/编排三分支/取消双分支/并发锁/进度订阅独立于弹窗/取消幂等）
- 验收锚点：单测全绿覆盖 §1.6 单测表；AC-2/AC-3/AC-4/AC-7 的 mock 断言面齐备；本地分支/解析路径逐字未动。

**T03 呈现层：状态栏指示位 + 对话框任务态视图 + 基线验证**（P1，依赖：T01、T02）

- Source Files: `src/renderer/components/StatusBar.tsx`（指示位渲染：文本/取消/重开/终态消失）、`src/renderer/components/VideoSaver.tsx`（任务态视图：running 时进度块+取消+关闭；终态复位表单）、`src/renderer/components/__tests__/video-task-indicator.test.ts`（新建：指示渲染三态 + 任务视图断言）
- 收口子任务（非文件）：`npm run typecheck` + `npm test` 全量基线（≥1761+增量，AC-11）；隔离手工走查清单（AC-1/2/3/4/6/8）随提交说明列明；文案/浮层/token 纪律自检（AC-9）。

### 8. 共享知识（跨文件约定）

- **文案单点**：全部新增用户可见文案常量与组装函数只存在于 `lib/video-task.ts`（§6 定稿逐字：`下载中 · {message}（{n}%） · {speed}` / `取消` / `取消当前下载任务` / `查看下载进度` / `已有下载任务进行中，请等待完成或先取消。` / `下载已在后台进行，可继续浏览其它笔记。` / 成功三分支与 `已取消` 沿用既有）；组件不得内联字符串字面量。
- **终态单点收敛**：成功/失败/取消的 statusMessage、task 状态迁移、空条目清理只在 runLinkDownload 内发生；取消入口（对话框/状态栏）只触发 `cancelVideoDownload`，不得自行 discard。
- **并发锁单点守卫**：`startVideoDownload` 是唯一发起入口与唯一锁检查点；新增任何发起路径必须经它。
- **PHASE_TEXT 唯一来源** = lib/video-task.ts（VideoSaver import）；与 App.tsx 批量 PDF 的同名常量互不相干、禁止合并（§5-6）。
- **会话态纪律**：videoDownloadTask 不落盘、不进 prefs/config；store 字段注释照 pdfBatchRunning 族惯例登记。
- **受保护面零 diff**：`src/main/**`、`src/core/**`、`src/shared/**`、`src/preload/**` 施工全程禁改；越界即停并回补登记。
- **样式纪律**：新增 CSS 仅 `.status-video-task` 一个辅助类，声明限 cursor/ellipsis/间距，复用既有 var；零新 token、零动画。

### 9. 任务依赖图

```mermaid
graph LR
    T01[T01 基础设施<br>类型/纯函数/store字段/CSS] --> T02[T02 编排与状态接线<br>runLinkDownload+动作+订阅+委托+单测]
    T01 --> T03[T03 呈现层<br>状态栏指示+任务视图+基线验证]
    T02 --> T03
```

---

## 附：AC 覆盖矩阵

| AC | 设计落点 |
|---|---|
| AC-1 浏览不受阻 | D4 自动收起 + 零遮罩存续；手工走查 |
| AC-2 跨笔记任务不丢 | D2 编排脱离组件生命周期（store+模块闭包）；createdNoteId 入 store |
| AC-3 进度可见 | D1 App 级订阅 + D3 指示文本；单测「订阅不依赖 videoSaverOpen」 |
| AC-4 后台取消 | D2 双入口共用 cancelVideoDownload + 单点清理（新建/挂载两分支单测）|
| AC-5 完成披露 | buildTerminalSuccessText 三分支 + 终态指示消失 + 重开复位表单 |
| AC-6 失败披露 | 编排失败分支 error 透传 + 空条目保留（现状语义）；临时目录清理在主进程既有 finally |
| AC-7 并发锁 | D5 startVideoDownload 守卫 + 任务态视图双保险 |
| AC-8 零回归 | 本地/解析/关框/常规流代码逐字保留；既有测试零弱化 |
| AC-9 文案形态纪律 | §8 文案单点 + 零新 token + overlayOpen 零增量 + package.json 零 diff |
| AC-10 受控登记 | D6/D7 零 IPC 增量、受保护面零 diff |
| AC-11 测试基线 | T03 收尾 typecheck + 全量实跑 |