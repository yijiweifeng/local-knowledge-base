# QA 报告 · 视频下载后台化 media-download-bg

> 角色：S4 QA 工程师（严过关）｜日期：2026-12-20｜验证会话：独立 QA 复核（不照单全收主理人自验）
> 被验对象：d307443（T01）→ 8b78306（T02）→ d92bd96（T03），基线 c583931
> 依据：PRD `deliverables/media-download-bg/prd.md`（AC-1..11、§6 文案定稿、§8 红线）+ 设计 `system_design.md`（D1–D7、§2 文件清单、§5、§8 共享知识）

---

## 结论：**IS_PASS**

11 项 AC 全部通过（AC-8 含 1 项已登记 SKIP，兜底经独立复核成立）；11 条红线逐条核验零违反；4 项已知偏差全部判定可接受；测试基线 1761 → 1798 分列对账吻合。无阻断项。

---

## 1. 验证证据（本会话新鲜实跑，铁律对照）

| 验证项 | 命令/手法 | 结果 | 退出码 |
|---|---|---|---|
| 类型检查 | `npm run typecheck`（本会话实跑） | 通过 | 0 |
| 全量测试 | `npm test`（本会话实跑，21:58:12 起，8.89s） | **1798/1798 通过，93/93 文件**，0 失败 0 跳过 | 0 |
| 受保护面零 diff | `git diff --name-only c583931..d92bd96 -- src/main src/core src/shared src/preload package.json CHANGELOG.md` | **空输出**（零触碰实证） | 0 |
| rig 独立复跑 P-D | `node p-d-success.mjs`（%TEMP%\kb-verify-vdl\scripts） | **10/10 PASS**（含新截图 p4-success.png） | 0 |
| rig 独立复跑 P-E | `node p-e-fail.mjs` | **7/7 PASS**（p5-fail.png） | 0 |
| rig 独立复跑 P-F | `node p-f-lock.mjs` | **7/7 PASS**（p6-lock-busy.png 本会话重生成） | 0 |
| rig 独立复跑 P-G | `node p-g-misc.mjs` | **6/6 PASS + 1 SKIP**（本地复制，登记一致） | 0 |
| rig 独立复跑 P-G2 | `node p-g2-local.mjs` | **0/0 + SKIP**（Alt+N 驱动原生对话框仍不可达——SKIP 登记现时属实） | 0 |

- 本会话独立 rig 断言合计：**30 PASS / 0 FAIL / 2 显式 SKIP**（SKIP 不计通过，单列如上）。
- 主理人全量 58/58 之截图证据存在性核验：`%TEMP%\kb-verify-vdl\shots\p2-parse-info.png`、`p6-lock-busy.png` 在案（21:55）；系统 Temp 无 `kb-video-*`/`kb-ffmpeg-*` 残留（本会话 ls 实测）。
- rig 谱系核验：Electron 进程在跑（PID 39136，命令行含 kb-verify-vdl udd 过滤）；CDP 9334 在线（Chrome/130.0.6723.191）；mock 源 8471 HTTP 200；`out/renderer/assets/index-CM5SMg5_.js` 构建于 21:22:11，**晚于 T03 提交（21:15:57）**，且 bundle 内含「下载已在后台进行」「已有下载任务进行中」新文案——rig 实测对象确为 d92bd96 构建。
- 测试计数分列对账：基线 1761（91 文件）+ T02 增量 26（`lib/__tests__/video-task.test.ts`，`grep -c "it("` 实测 26）+ T03 增量 11（`components/__tests__/video-task-indicator.test.ts`，实测 11）= **1798 / 93 文件**，与实跑输出逐位吻合。增量测试文件零 `it.skip`/`it.todo`/`xit`（grep 实测）。

## 2. 逐 AC 判定

| AC | 判定 | 证据 |
|---|---|---|
| AC-1 下载期间浏览不受阻 | **PASS** | 代码级：`startVideoDownload` 发起即 `videoSaverOpen:false`（store.ts diff）；指示位在状态栏非浮层，overlayOpen 名单零增量（App.tsx L203–221 实测，`videoDownloadTask` 不在名单）。rig 实证：P-D 下载进行中 `clickRow` 连续切换 Vdl-Delta/Vdl-Alpha 成功（列表行点击即切，无遮罩拦截）——本会话复跑 |
| AC-2 跨笔记切换任务不丢 | **PASS** | rig P-D 本会话复跑 10/10：切篇期间指示位存续 ×2；终态后新条目在列表、正文落盘、`![](media/videos/*.mp4)` 引用、媒体文件字节非空。单测：编排脱离组件生命周期（createdNoteId 入 store，`video-task.test.ts` L259–325 成功/挂载四例）。编排主体在 `runLinkDownload` 模块闭包，与 `videoSaverOpen` 无耦合（diff 复核） |
| AC-3 后台进度可见 | **PASS** | 单测：`handleVideoProgress` 订阅独立于 `videoSaverOpen`（开合任意值结果一致，L495–502）；终态后迟到事件忽略（同引用零写入，L504–509）。代码级：App.tsx 恰一处常驻 `useEffect(() => kb.onVideoProgress(handleVideoProgress), [])`（indicator 测试断言 occurrences===1 实测）。rig：P-D 指示位文本 `下载中 ·` 前缀断言通过 |
| AC-4 后台取消可用 | **PASS** | 单测：取消编排三分支（新建 discard 一次/挂载零调用/清理失败静默，L356–388）+ `cancelVideoDownload` 三例（置位/幂等/非 running 无操作，L450–474）。rig：P-F 本会话复跑——取消按钮可点 → 指示消失 → 空条目随取消丢弃（无 -2/-3 重复条目）。进程树终止以任务 Promise 拒绝为代理（PRD §9 口径）。取消语义逐字镜像基线：仅 cancelled 分支 discard、失败保留（§5-2 事实锁定，diff 逐行比对 `runLinkDownload` catch 分支与基线 `VideoSaver.tsx:231-235` 一致） |
| AC-5 完成披露 | **PASS** | rig P-D 本会话复跑：终态指示消失 + statusMessage 逐字 `{kind:'info', text:'视频已保存'}`。单测：`buildTerminalSuccessText` 三分支逐字（视频已保存/音乐已保存/MV 已保存，L241–245）+ 三 kind 编排成功终态各断言。重开复位：任务视图为 `status==='running'` 独立早退分支，终态渲染既有表单（T03 diff + indicator 测试 L67–70） |
| AC-6 失败披露 | **PASS** | rig P-E 本会话复跑 7/7：error 级消息、中文原因、指示消失、**失败终态保留空条目**（列表可见、正文无媒体引用）。临时目录清理在主进程既有 finally（`src/main/**` 零 diff 实证）。偏差③判定见 §4 |
| AC-7 并发任务锁 | **PASS** | rig P-F 本会话复跑：§6-5 拦截文案逐字（实际 UI DOM 断言）+ 仅一个任务。单测：running 中再发起 → error DOWNLOAD_BUSY_MESSAGE + 零 kb 调用（noteCreate/videoDownloadCopy/videoAudioDownloadCopy 计数均 0）+ 原任务**同引用零写入** + 对话框不收起（L437–448）。代码级：锁检查点唯一（`startVideoDownload` 入口，store.ts diff）；任务态视图运行中无表单，双保险（D5） |
| AC-8 既有路径零回归 | **PASS**（含 1 登记 SKIP，兜底复核成立） | ① 本地 copy/ref：UI 自动化 SKIP（偏差②）——兜底经我独立复核成立：主进程执行路径 `IPC.MediaSaveVideoCopy` handler（ipc-handlers.ts:416）零 diff；渲染层本地分支 diff 逐行比对为**行为等价简化**（仅移除 source==='link' 恒假的分支条件：entryType/meta url+summary/成功文案/discard 四处，本地来源下取值与基线逐字一致；`appendToNote` 迁移缺省 kbApi=kb 行为不变）；共享 helper `appendToNote` 有直接单测（L390–400）。② 解析等待语义：弹窗本地订阅 useEffect 未动（T02 diff 上下文核实）；rig P-E/P-D 解析成功 + P-G 解析取消「已取消」+ 回空闲 6/6 通过。③ 未发起即关框：P-G 复跑——无遮罩/无指示/零写入。④ 既有测试零弱化：测试面 diff 仅 2 个**新建**文件，既有测试文件零触碰 |
| AC-9 文案与形态纪律 | **PASS** | §6 六条逐字核对（代码常量 + 单测逐字断言 L247–253 + rig P-F 实际 UI 文案）全吻合（§3 明细）；文案单点：StatusBar/VideoSaver 新增文案零内联（indicator 测试 `not.toContain('下载中')` 等三断言实测；VideoSaver 内「视频已保存」「取消任务」两处字面量为**基线既有文案保留**，非新增）。零新增 token：`.status-video-task` 仅 max-width/overflow/text-overflow/cursor，无任何 var()/背景/动画（global.css diff L1767–1775 + indicator 测试 L111–120）。零新增浮层：overlayOpen 名单零增量（实测）。零新增依赖：package.json/package-lock 零 diff（实测） |
| AC-10 受控登记与零侵入 | **PASS** | 受控登记①（info 字段）：d307443 提交说明在案（「受控登记（主理人已批准）：LinkDownloadRequest 在设计 §3 八字段基础上纯增补 info: VideoInfo 载体字段…」），设计 §3 八字段（url/kind/target/noteTitle/tags/targetNoteId/description/webpageUrl）在 `LinkDownloadRequest` 接口全数保留，增补附语义论证注释。IPC：`src/shared/ipc.ts`/`types.ts`/`src/preload/**` 零 diff → 零新增频道零载荷变更（D6 结论实证）。受保护面零 diff（§1 git 实测）。非用户动作 .md 零附加写入：编排写正文仅经用户发起的 appendToNote/createNote 既有通道 |
| AC-11 测试基线 | **PASS** | `npm run typecheck` 退出码 0；`npm test` 1798/1798、93 文件、退出码 0（本会话实跑）；分列计数 1761+26+11=1798 对账吻合（§1） |

## 3. §6 文案定稿逐字核对（六条）

| §6 | 定稿 | 代码落点 | 核对 |
|---|---|---|---|
| 6-1 | `下载中 · {message}` + `（{n}%）` + ` · {speed}` | `buildDownloadStatusText`（video-task.ts）；Math.round 镜像现状；eta 不进状态栏（§5-5 假设执行） | 逐字✓（单测四组合 L227–239 + rig P-D 前缀断言） |
| 6-2 | `取消` / title `取消当前下载任务` | `VIDEO_TASK_CANCEL_LABEL` / `VIDEO_TASK_CANCEL_TITLE` | 逐字✓ |
| 6-3 | `查看下载进度` | `VIDEO_TASK_VIEW_TITLE` | 逐字✓ |
| 6-4 | `视频已保存`/`音乐已保存`/`MV 已保存`；取消沿用 `CANCELLED_MESSAGE`（'已取消'，shared/cancel.ts 零 diff）；失败既有消息原样不新造包装 | `buildTerminalSuccessText` 三分支 + catch 分支 `err.message` 直透 | 逐字✓（rig P-D/P-E/P-F 实际 UI 断言） |
| 6-5 | `已有下载任务进行中，请等待完成或先取消。` | `DOWNLOAD_BUSY_MESSAGE`（error 族，对齐 LOCK_BLOCKED_MESSAGE 先例，D5 裁定） | 逐字✓（rig P-F 实际 UI 逐字断言） |
| 6-6 | `下载已在后台进行，可继续浏览其它笔记。` | `BACKGROUND_DOWNLOAD_MESSAGE`（info 族 5s 自清） | 逐字✓（单测 L410–413 时序断言：noteCreate 时刻已落） |

PHASE_TEXT 隔离（§5-6）：lib/video-task.ts 五阶段映射与基线 VideoSaver 常量逐字一致（迁入唯一来源）；App.tsx L88 批量 PDF `PHASE_TEXT: Record<string, string>`（connect 域）独立保留未合并——indicator 测试 L90–95 双向断言实测。

## 4. 偏差清单与判定

| # | 偏差 | 判定 | 依据 |
|---|---|---|---|
| ① | LinkDownloadRequest 纯增补 `info: VideoInfo`（设计 §3 八字段之外） | **可接受** | 受控登记已批准且载于 d307443 提交说明（实核在案）；八字段全数保留；增补必要性成立——正文构造函数 `build*NoteBody(info, rel)` 签名要求全量 VideoInfo，逐字镜像现状正文必须持全量 info；字段带语义论证注释 |
| ② | AC-8 本地复制分支 UI 自动化 SKIP | **可接受** | 本会话 P-G2 复跑确认原生对话框 Alt+N 驱动仍不可回填（SKIP 登记现时属实，非过期）；显式 SKIP 不计通过（无刷绿）；兜底三层经独立复核成立：主进程 handler 零 diff + 渲染层本地分支行为等价简化（逐行比对，§2 AC-8）+ appendToNote 直接单测 |
| ③ | 失败消息含 yt-dlp 英文片段（如「视频下载失败：ERROR: unable to download video data: HTTP Error 404: Not Found」，P-E 实捕获） | **可接受** | PRD §6-4 纪律「不新造包装」——渲染层直透既有 CoreError 消息（diff 核实 catch 分支零包装）；「视频下载失败：」前缀为基线既有 failLabel（video-fetcher.ts:615，受保护面零 diff），消息形态与 v0.16.3 逐字同源，非本交付新引入；AC-6「无英文堆栈」指非堆栈直出——此为既有引擎消息通道的既定形态。若用户后续要求失败消息全中文化，属主进程错误构造变更（受保护面），另立项 |
| ④ | 截图部分 SKIP（窗口遮挡，断言已覆盖） | **可接受** | 在案截图 p2-parse-info.png / p6-lock-busy.png 存在（本会话 ls 实测；p6 经 P-F 复跑重生成）；功能断言全部为 DOM 级实断言（指示文本/消息 kind+text/条目与字节检查），截图仅辅助——断言覆盖面不受截图缺失影响 |

## 5. 红线逐条核验（PRD §8，11 条）

1. 零新增 npm 依赖：package.json / package-lock.json 零 diff（git 实测）✓
2. 界面文案简体中文 §6 定稿：§3 六条逐字核对通过；失败消息为既有中文 CoreError 通道 ✓
3. 不改用户既有设置：`videoDownloadTask` 仅 AppState 会话态（initialState null），零 prefs/config 新字段，PREFS_VERSION 未动（shared 零 diff）✓
4. 实时刷新：store/watcher 既有链路，无重启语义 ✓
5. 视觉基调：零新增 token（CSS 实测无 var()）、零动画（prefers-reduced-motion 天然满足）✓
6. 库数据白名单：媒体落 `media/videos/` 既有通道（P-D 字节级断言）；取消/失败临时目录清理沿用主进程既有逻辑（零 diff）✓
7. 思源同步语义零破坏：`src/core/**` 零 diff（git 实测）✓
8. 执行层受保护面零触碰：`src/main/**`、`src/core/**`、`src/shared/**`、`src/preload/**` 零 diff（git 实测空输出）✓
9. IPC 受控登记：零新增频道/载荷（shared/ipc.ts、types.ts、preload 零 diff）✓
10. 数据安全：验证全程隔离 rig（kb-verify-vdl udd + mock 8471）；未触真实数据目录；未 taskkill msedge；仅查自有进程（按命令行 kb-verify-vdl 过滤）✓
11. 浮层与 Esc 层序纪律：零新增模态（指示位在状态栏）；overlayOpen 名单零增量（实测）；shortcut-table 零 diff ✓

附加纪律：不改 package.json version / CHANGELOG（零 diff，S5 职责保留——T03 提交说明已附 CHANGELOG 定稿句建议）✓；git 改动面仅 8 个显式路径（与设计 §2 文件清单逐一对应）✓；未 build/pack 发布物（复用 out/ 既有构建）✓。

## 6. 多视角评审结果

- 视角覆盖：边界✓（取消/失败/清理失败静默/迟到进度事件/幂等）安全✓（零 IPC 增量/零新依赖/数据目录零触碰）性能–（渲染层纯状态编排，无热路径新增，不适用专项）一致性✓（与 LOCK_BLOCKED/bulkProgress/onBulkProgress 先例族对齐）需求覆盖✓（AC 矩阵逐条）视觉还原✓（零新 token/既有类复用）
- 发现：3 条 → Fix: 0 / Defer: 2 / Decision: 0
  - [Defer] 取消判定为消息单条件比对（`err.message === CANCELLED_MESSAGE`，未用 `isCancelledError` 双条件 helper）——**基线 VideoSaver 同款口径逐字镜像**（diff 核实基线即消息单条件），非本交付引入；shared/cancel.ts 受保护零 diff。影响面：理论上非取消错误若恰好消息为「已取消」会被误判——概率极低且与 v0.16.3 行为一致。建议去向：后续迭代如触碰 shared/cancel.ts 时统一为 isCancelledError。
  - [Defer] 主理人登记口径措辞「本地复制分支代码路径与 v0.16.3 零 diff」不严格准确——渲染层本地分支存在行为等价简化（移除 link-only 恒假条件），真正零 diff 的是主进程执行路径。行为等价经我逐行 diff 复核成立，不影响判定；建议交付汇报采用「行为逐字等价 + 主进程零 diff」措辞。

## 7. 已知问题 / 遗留清单

- [SKIP·登记] AC-8 本地复制分支 UI 自动化（P-G2 复跑确认不可达）——兜底成立（§4-②），用户知情：随交付汇报。
- [Defer] 取消判定单条件比对（§6，基线同款，非本交付引入）。
- 无熔断项；无阻断项；测试 1 轮即全绿（无第 2 轮需求）。

---

## 最终判定

**IS_PASS** —— d307443 → 8b78306 → d92bd96 三提交交付通过 QA 质量门：11 AC 全过、11 红线零违反、文案六条逐字、测试 1798/1798 全绿（分列对账吻合）、受保护面零 diff（git 实证）、rig 独立复跑 30/0/2SKIP 无失败。可进入 S5 发布环节（CHANGELOG/version 为 S5 职责，T03 已附定稿句建议）。

> 验证人：S4 QA 严过关 ｜ 全部证据为本会话新鲜实跑（§1 时间戳），符合验证协议铁律。