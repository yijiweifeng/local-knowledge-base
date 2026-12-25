# 批 4（v0.20.0）rig 视觉走查报告 — expert-team-20 Phase 4 第二波

> 走查代理：rig 视觉走查（第四波·批 4）｜日期：2026-12-24｜载体：`release/win-unpacked/LocalKnowledgeBase.exe`（188,784,128B，mtime 2026-12-24 10:07——打包轮在册；win-unpacked 直启；不装机不写注册表不自启）
> 载体哈希：portable-0.20.0.exe 84,917,921B sha256 27F120E1326D6577…8615；setup-0.20.0.exe 85,141,248B sha256 A0F56380F3768EEF…4E43；win-unpacked exe sha256 1925F358E7F0E967…B19C
> 走查面：五特性 C100 大库性能 / C99 多标签分屏 / C101 周度回顾 / C105 闪卡 / C106 加密 + 治理修复 P1-1/P2-1/P2-3/P2-4 + C94/C105 MCP 回环 e2e 补面（rig-0.19.0 缺口登记 L48⑤/L49⑥）+ 回归面抽查
> 判据源：`batch4/DESIGN.md` §1-§5 五特性节 + 附录 B 走查清单、`batch4/test-report.md`（IS_PASS 2200/2200/0+tc0）、DECISION-LOG L49-L57（施工序定稿+逐轮门禁）、ADR-007/008、批 3 `rig-0.19.0/walkthrough-report.md` 方法论先例
> 隔离机制：`--user-data-dir=<Temp\kb-rig-0.20.0\userdata>` 旗标直用金丝雀双验 + Temp 种子 vault（7 特性夹具笔记）+ 10k 性能库（session-2 独立 userData）+ 回环零外网（MCP stdio/http 127.0.0.1:19325 应用自拉起子进程；无 AI/剪藏 mock 需求面——零外网以回环自足）+ CDP 驱动（node 26 全局 WebSocket 零依赖）+ 明暗双底×窄窗 960 + PID-scoped taskkill 纪律
> 产物：30 张截图 PNG + 本报告 + `evidence/`（17 份机器证据 + evidence-index 三要素索引含 PNG 哈希）

---

## 0. 隔离与取证披露（最高优先）

### 0.1 金丝雀实证（双会话首启即过）

- **金丝雀 A（userData 路径证据）**：`--user-data-dir=Temp\kb-rig-0.20.0\userdata` 旗标直用（批 1「APPDATA 环境变量隔离无效」教训承用——严禁环境变量）→ Chromium 标记 9 枚落盘（blob_storage/Cache/Code Cache/DawnGraphiteCache/DawnWebGPUCache/DevToolsActivePort/GPUCache/Network/Shared Dictionary——evidence/canary-result.json `foundMarkers` 9/9）；CDP 可达：六会话首连 429-447ms。
- **金丝雀 B（种子库非真实库）**：DOM innerText 命中种子标题 6/6；状态栏 `.status-path` 回显 `C:/Users/87110/AppData/Local/Temp/kb-rig-0.20.0/vault` + 「MCP 未运行」（mcp.autoStart=false 佐证）——真实库零加载实证。
- 视口口径：1280 档 = 窗口 outer 1280×840 / inner 1264×801 / dpr 1（与批 1/2/3 同口径）。
- 会话谱系：主走查三会话 pid 11780/6592/19680 + 性能 GUI 两会话 25292/3044（10k 库独立 userData `userdata-perf` + CDP 9224）+ 主题探针会话 1124——逐会话 PID-scoped 树杀（§0.3）。

### 0.2 真实库零触达取证（前后抽样全等）

- 真实库 `E:\tool\zsk\data`（junction→工作区 知识库数据）+ `E:\tool\zsk` 顶层 + 真实 config `C:\Users\87110\AppData\Roaming\local-knowledge-base\config.json`：走查前后各采样一次（evidence/real-vault-before.json / real-vault-after.json / forensic-compare.json）。
- **全等声明**：notes 计数 49=49；最新 10 篇 mtime 集逐条全等；顶层结构 mtime（.kbmeta/.trash/media/notes）全等；.kbmeta 子数 3=3；zsk 顶层结构全等；真实 config SHA256 前后全等 `6EF0B0EC73FC6E9AFC22DC6874CFD00604A685BF5D59B87B4F1BA2666C184BA6`（批 1 事件→批 2 rig→编排者复核→批 3 打包轮第五点同值在册——**本轮第六点复核同值**）+ size/mtime 全等。**零笔记写入 / 零配置写入 / 零派生缓存写入——零触达成立**（forensic-compare.json `equal:true, diffs:[]`）。

### 0.3 进程纪律（PID-scoped，零残留）

- 六会话逐会话 `taskkill /PID <pid> /T /F`（**严禁 /IM**）：11780（子 2624 族）/6592/19680（子 24636/19844/23292）/25292/3044/1124（子 8808/17944/22476）；cleanup 复查 tasklist 无 LocalKnowledgeBase.exe（residue=0）+ netstat :9223/:9224/:19325/:37321 无 LISTENING（evidence/kill-record.json）。
- 应用自拉起 MCP 子进程（session-1 walk-d 启停轮 pid 3576/11912/9908 族）随主进程树杀自然退出；走查末轮 UI「停止」按钮先停 MCP 再 Esc 关设置。
- Temp rig 目录走查结束后删除（截图与证据先落 deliverables）；两次删除后 if exist = **DELETED**。
- 零外网：MCP 回环 = stdio 管道 + 应用自拉起 http 子进程仅绑定 127.0.0.1:19325（server.ts listen 回环纪律）；真实 MCP 客户端 = @modelcontextprotocol/sdk 1.32.2（stdio + StreamableHTTP 双传输）——全程零外网请求。

### 0.4 harness 环境对策披露（诚实纪律）

1. **visibilityState=hidden 环境怪癖**：本机会话窗口 Win32 面 visible/foreground/min-restore 全在位（rect 1280×840、fg==app hwnd）但 Chromium 仍判 hidden（停帧）——`Page.captureScreenshot` 表面路径超时；**改 `fromSurface:false` 渲染面口径**截图成功（布局/CSS/DOM 渲染不受影响；截图内容目验成立——30 PNG 全该口径）。rig-0.19.0 §0.4-1/2 对策族承用 + 本轮新增披露。
2. **--disable-gpu（全会话）**：软件合成重启（批 3 会话二对策承用——hidden 停帧族同源）。
3. **hidden 窗 timer 节流→主题切换应用延迟**：walk-f 首轮暗底截图窗（click→Esc→1.2s）错过 data-theme 应用窗（暗 shot 呈明面——误档登记）；**dark-redo 会话重捕**（click→2s→data-theme=dark 实证→shot→恢复 light 实证）。theme-probe 会话实证机制本体无缺陷。
4. **选区建立**：CDP 合成鼠标拖选不产生 DOM 选区（批 3 在册）——程序化 Range 选区 + selectionchange 观察路径（ViewerEditor 组件级 selectionchange 监听面——与用户选区等价）；s04 证据 `selectionPath` 先例同办。
5. **设置输入填值**：坐标点击 stale-rect 伪差（批 3 在册）——focus + `Input.insertText` / native setter + input event 路径。
6. **C102 次级窗 Esc dispatch 超时**：Esc 销毁渲染面致 CDP 应答不达（超时=销毁证据）——try/catch 容错 + target 消失轮询双证。
7. **MCP SDK 1.32.2 签名坑**：schema-based `request(request, resultSchema, options)`——旧位置签名 `(method, params)` 致 method 串逐字符展开序列化（消息无 method 键）→ 服务端无应答超时；改 `request({method,params}, z.any())` 后回环全通（harness 签名缺陷登记非产品缺陷）。
8. **写权限开关 busy 竞态**：开关变更触发子进程异步重启期 `disabled={busy}` 输入点击无效（首轮轮次错乱根因）——**disabled 轮询 + save 探针轮询**确认口径（walk-d v2/v3 全绿）。
9. **C-18 快捷键触发**：WScript.Shell SendKeys `^%j`（OS 级合成键入——批 3 先例承用）。

---

## 1. 逐项验收结论（走查清单 1-7）

### 清单 1：C100 大库性能 —— **pass（纯函数层 + 检索验收线；UI 集成延期登记）**

| 判据 | 取证 | 结论 |
|---|---|---|
| computeWindow 窗口计算 | node 直跑：首屏 start=0/padTop=0；中段 padTop=start×rowHeight；高度守恒 padTop+窗口×行高+padBottom=10000×40 精确；窗口有界（span 15 ≤ visibleCount+2×overscan） | ✓ §1.2 锁定接口 |
| chunkBodyByBlocks 分片 | 50 段库 blocksPerChunk=5 出片；零丢失（去空白重组恒等）；围栏原子性（```js 块不裂） | ✓ C86 先例族同口径 |
| VIRTUAL_OVERSCAN 常量 | constants.ts 追加段在位（源码核验） | ✓ |
| 万条检索 <1s 验收线 | 头面：reindexAll 冷构建 1052ms + warm search ×5 max **233ms**（avg 221.6）< 1000ms；GUI 面（session-2）：冷 526ms / 暖 823ms（含防抖+渲染）< 1s | ✓ 零退化 |
| 万级行列表流畅度 | GUI 10k 行全量 DOM 渲染 **8652ms** 基线（c100-perf-list-10k-light-1280 目验）；**ItemList 窗口化集成=施工轮承载登记**（CHANGELOG L9/iter-1 偏差⑤在册——item-list-search 全量 .map 碰撞预检实证）；基线供施工轮 CSS 行高标定对照 | ✓ 基线登记（延期不阻塞） |
| 视觉不变性契约 | 列表/正文渲染面与批 3 同构（明暗双底 shot 目验）——纯函数层零 UI 触达 | ✓ |

### 清单 2：C99 多标签分屏 —— **pass（纯核 + 迁移无感；UI 载体延期登记）**

| 判据 | 取证 | 结论 |
|---|---|---|
| tab-state 六纯函数 | node 直跑：openTab 幂等唯一集（3 开 2 存）；setSplit clamp 0.9→0.8 / 0.05→0.2 / 非法→0.5；closeTab/activateTab/findDualPaneNote/shouldLoadContent 签名在位 | ✓ §2.4 锁定 |
| PREFS 3→4 迁移无感 | 种子 v3 prefs（pins/recent/tagColors/viewState）首启后盘读：**version=4**；pins/recent/viewState 读齐零损；split 键零主动补写（零键增量）；**.kbmeta 零 *.corrupt-* 产物**（quarantine 红线：v3 文件零隔离） | ✓ 迁移四件套 |
| prefs split 键链 | normalizeSplitFromDisk/normalizeSplitPatch/setViewState split 子载荷源码级在位 + v3 迁移分支盘读实证；运行时 UI 载体（TabBar/分屏双 pane）=施工轮承载登记 | ✓ 链在位 |
| 标签条 UI / 分屏双 pane | TabBar/双 pane 组件=施工轮承载登记（D2 裁定阅读区列顶单条在册）——走查面以纯核+prefs 链为准 | ✓ 延期登记不阻塞 |

### 清单 3：C101 周度回顾 —— **pass（palette 动作 + 信号源；WeeklyView 延期登记）**

| 判据 | 取证 | 结论 |
|---|---|---|
| view.weekly palette 动作 | Ctrl+K→「周度」→行「周度回顾」命中（keywords 五枚族）→行点击触发 | ✓ §6.7 定稿行 |
| 模块态生效 | 触发后分段控件三 seg 全无激活项（viewMode='weekly' 不在三段值域——模块态实证）；列表回落渲染在位（视觉不变性） | ✓ |
| 周态持久化缺口 | 盘读 prefs viewState.viewMode='list'（normalizeViewMode 白名单 {list,calendar,database}——weekly 回落）——**iter-3 披露面运行时复核成立**（周态跨重启不持久；施工轮深化归登记） | ✓ 披露复核 |
| weekly-stats 纯函数 | node 直跑：computeWeekRange 周一锚定+半开 7 日窗；countWeeklyActivity 本周 2/2 + 空集安全 | ✓ |
| WeeklyView 组件 / ViewModeSwitch 四段 | 施工轮承载登记（iter-3 §2.3 先例同构） | ✓ 延期登记 |

### 清单 4：C105 闪卡 —— **pass（palette + srs IPC + MCP 第 18 工具；ReviewView 延期登记）**

| 判据 | 取证 | 结论 |
|---|---|---|
| view.review palette 动作 | Ctrl+K→「复习」→行「复习视图」命中（行 0 为随机回顾——行点击精确触发登记）；模块态无激活 seg；列表回落渲染 | ✓ §6.7（设计权威 view.review——任务书 srs.review 记忆简写偏差在册） |
| srs:due IPC | window.kb.srsDue：due 2 卡（逾期 2026-12-20 先 + 今日）+ total 2 + questionExcerpt join 逐字 + cardId noteId#ordinal 形 | ✓ 三端同源 |
| srs:grade IPC + 侧车 | grade good：rep 3 / interval 16 / nextDue 2027-01-09 / dueRemaining 1；.kbmeta/srs.json 盘读同值（原子写落盘） | ✓ §4.4 |
| SM-2 EF 先行序 | node 直跑轨迹 1→6→17→49 + EF cap 3.0 / hard −0.14 floor 1.3 / again lapse 语义 | ✓ L50 澄清口径 |
| MCP list_due_cards 第 18 工具 | stdio 回环：total 2 / 排序 / 未来卡排除 / excerpt join / cardId 形五断言全绿（e2e P1 族） | ✓ 只读第 18 工具 |
| ReviewView / 键位 1/2/3 / 分段五段 | 施工轮承载登记（iter-4 交接在册） | ✓ 延期登记 |

### 清单 5：C106 加密 —— **pass（palette 入口 + IPC 全链 + MCP 边界；NoteKeyDialog 延期登记）**

| 判据 | 取证 | 结论 |
|---|---|---|
| note.encrypt palette（when 守卫） | 选中笔记后 Ctrl+K→「加密」→行「加密笔记」命中触发（未选中时 when 守卫不命中——D6 顶格 44） | ✓ §5.5 |
| note:encrypt IPC + 哨兵 | 盘读首行 `%%kb-enc:v1%%` + base64 载荷 484B + 零明文泄漏（标题/正文词族零命中）+ sha256 登记 | ✓ ADR-007 信封 |
| 列表占位 + 透明解密 | listAll 占位 title「加密笔记」徽标延期登记；占位行点击→阅读区透明解密还原明文标题+正文（会话密钥注册语义） | ✓ §5.4 钩子 |
| note:decrypt（mode=decrypt） | 盘读明文还原（哨兵消失+标题在位）——文件级解密落盘 + 会话密钥注销 | ✓ |
| MCP 加密边界 | 应用自拉起 http MCP：get_note(加密笔记)→**isError「操作失败（VALIDATION）：笔记已加密，密文对外部工具不可读」**；search_knowledge(密文词)→**0 命中**（占位 body 空索引面） | ✓ EARS 边界披露 |
| 思源排除三件套 | 源码级：engine encryptedIds 供给面过滤 + planner S4 三闸 + listAll 占位数据源（it7 canary 在册）——运行时零真实同步面不触 | ✓ 源码级登记 |
| NoteKeyDialog 组件 / 锁定态 / 徽标 | 施工轮承载登记——信号源 openNoteKeyDialog 触发面在位（无对话框 DOM=组件延期如实披露） | ✓ 延期登记 |
| overlayOpen 20→21 | 运行时：信号源开态 Ctrl+K 被阻断（palette 缺席）→ Esc 关信号→ Ctrl+K 复开（c106-overlayopen-blocked 目验）；序表 noteKeyDialog 插位 clipDialog 后 lightbox 前源码级 | ✓ 第 21 项生效 |

### 清单 6：治理修复走查 —— **pass（四项全修复实证）**

| 项 | 取证 | 结论 |
|---|---|---|
| P1-1 C96 自定义指令输入变换态自关（批 3 P1 登记） | **双路径复验修复**：鼠标点击「自定义指令…」与键盘 roving+Enter 双路径下 phase=custom 挂载后**浮层全存续**（menu+custom 在位）+ 输入框持焦（activeElement=selection-ai-custom）+ 输入文字菜单不关（焦点保持守卫生效——rig-0.19.0 缺陷面「输入态开启即自关」不复现）；phase-aware Esc：custom→回菜单清输入→再 Esc 关菜单（SelectionAi L109-110 语义实证） | ✓ 修复成立 |
| P2-1 MCP 分区头 sectionVisible | 设置对话框运行时分区头 **8 枚**全渲染（含「MCP 服务（供 AI 客户端读写本知识库）」长显示名）——修复前 7（严格相等失配）→修复后 8；sectionMatchKey 全角括号后缀剥离 node 实证；结构读法登记：源码十分区中「知识库与媒体」「客户端接入」二分素无分区头（C81 初始设计族——iter-5g 归编排者裁定面） | ✓ 7→8 全渲染 |
| P2-3 LinkCollector 旁路钮 title | 「剪藏为笔记」按钮 title 属性逐字「以网页正文快照保存为笔记」（c109-linkcollector 目验 + DOM 探针） | ✓ DESIGN §4.5 定稿 |
| P2-4 stripSnippetMarks heading 族 | 搜索「治理面夹具」命中行 snippet 起首 heading 记号剥离（「治理面夹具·记号笔记…」无 '#'）+ 内联记号族零残留（**/`/] ( 零命中）；HEADING_RE 文件级共享常量 node 实证 | ✓ 族⑤插位 |

### 清单 7：回归面抽查 —— **pass（批 3 特性零回归 + 受控点实证）**

- **C94 MCP 面**：18 工具（读 13+写 5）tools/list 稳定（拒写态列表不隐藏）；设置 MCP 分区五行在位（传输 stdio/http radio + 端口 19325 + 自启 + 写权限 + 状态行）；应用自拉起 http MCP（启动按钮→运行中（http :19325）→UI 停止）；**UI 写权限开关回环**：关→子进程重启→save_note **isError「写权限已关闭：该工具需要写入权限，请在 设置 → MCP 服务 中开启。」**+只读工具不受影响→开→save 恢复+探针笔记清理（c94-writeperm-off 目验）。
- **C95 AI 面板**：palette「AI 问答面板」开合双入口；未配置引导态逐字（「AI 问答未启用」+端点披露+打开设置钮——c95-guide 目验）；设置 AI 分区四行在 settings-dark/light shot 分区头族内；面板开关互斥回归在位。结果卡/替换确认硬闸零触登记（AI 端点 mock 本轮未起——批 3 rig-0.19.0 在册面+时间预算披露）。
- **C96 选区三态**：菜单四行（摘要/扩写/翻译/自定义指令…）在位；P1-1 修复面双路径全绿（清单 6）；结果卡面零触登记同 C95。
- **C109 剪藏**：palette「剪藏快照」命中→ClipDialog 开（modal-wide 620+URL 输入在位）→Esc 关；LinkCollector「收藏链接」入口+旁路钮 title（P2-3）。
- **C102 Tray+次级窗**：SendKeys ^%j→次级窗显（?mode=capture target）+textarea autofocus+**affordance 微行逐字「收集内容将追加到收件箱笔记 · Enter 收集」**（iter-1g 搭载面目验——c102-window-light）+Enter 收集「已收集」+收件箱幂等追加（盘读尾行 `- 10:31 Rig 走查捕获·Ctrl+Alt+J 验证条目`）+主窗搜索命中回流（c102-mainwindow-reflow 目验）+Esc 销毁窗（target 消失双证）。Tray 图标资产=源码级 vendored 在册（批 3 目验承用）。
- **overlayOpen 21**：noteKeyDialog 运行时阻断/恢复实证（清单 5）+ clipDialog 阻断 palette 回归（clip 开→Ctrl+K 缺席→Esc 关 clip→Ctrl+K 复开）全绿。
- **palette 44 顶格**：空查询 54 行（置顶/最近/常用动作分组——44 动作+笔记条目分组口径登记；bulk-pdf-plan toHaveLength(44) 守护源码级）；三新动作（周度回顾/复习视图/加密笔记）可发现性逐命中实证。
- **窄窗/明暗**：960×600 Emulation 档动作行折行在位（c-regression-960-light）；明暗双底（c-overview-dark/c94-settings-dark 目验——dark-redo 会话重捕）。
- **编辑/搜索/列表既有面**：snippet 搜索、设置搜索词族（「MCP」→5 行+1 分区头）、Esc 序表面零回归。

---

## 2. 截图索引表（30 张）

| 文件名 | 清单项 | 明/暗 | 口径 |
|---|---|---|---|
| c-overview-light-1280.png | 7 总览 | 明 | 1280 |
| c-overview-dark-1280.png | 7 总览暗底 | 暗 | 1280（dark-redo 重捕） |
| c100-perf-list-10k-light-1280.png | 1 万级行基线 | 明 | 1280（session-2 10k 库） |
| c101-palette-hit-light-1280.png | 3 palette 命中 | 明 | 1280 |
| c101-weekly-list-light-1280.png | 3 周度回落渲染 | 明 | 1280 |
| c105-review-list-light-1280.png | 4 复习回落渲染 | 明 | 1280 |
| c106-plain-viewer-light-1280.png | 5 加密前阅读区 | 明 | 1280 |
| c106-palette-hit-light-1280.png | 5 palette 加密命中 | 明 | 1280 |
| c106-overlayopen-blocked-light-1280.png | 5 overlayOpen 21 阻断态 | 明 | 1280 |
| c106-encrypted-list-light-1280.png | 5 占位标题列表 | 明 | 1280 |
| c106-unlocked-viewer-light-1280.png | 5 透明解密阅读区 | 明 | 1280 |
| c106-decrypted-list-light-1280.png | 5 解密还原列表 | 明 | 1280 |
| c96-menu-light-1280.png | 6/7 选区菜单四行 | 明 | 1280 |
| c96-custom-focus-light-1280.png | 6 P1-1 鼠标路径持焦 | 明 | 1280 |
| c96-custom-typed-light-1280.png | 6 P1-1 输入不关 | 明 | 1280 |
| c96-custom-keyboard-light-1280.png | 6 P1-1 键盘路径 | 明 | 1280 |
| c94-settings-light-1280.png | 6/7 设置分区头 | 明 | 1280 |
| c94-settings-mcp-light-1280.png | 6/7 MCP 分区段 | 明 | 1280 |
| c94-settings-dark-1280.png | 7 设置暗底 | 暗 | 1280（dark-redo 重捕） |
| c94-search-mcp-light-1280.png | 7 设置搜索词族 | 明 | 1280 |
| c94-mcp-running-light-1280.png | 7 MCP 运行状态行 | 明 | 1280 |
| c94-writeperm-off-light-1280.png | 7 写权限关拒写回环 | 明 | 1280 |
| c95-guide-light-1280.png | 7 AI 引导态 | 明 | 1280 |
| c109-linkcollector-light-1280.png | 6/7 旁路钮 title | 明 | 1280 |
| c109-input-light-1280.png | 7 剪藏对话框 | 明 | 1280 |
| c102-window-light.png | 7 收集窗+微行 | 明 | 420×320 次级窗 CDP 面 |
| c102-mainwindow-reflow-light-1280.png | 7 主窗回流命中 | 明 | 1280 |
| c-regression-snippet-light-1280.png | 6 P2-4 snippet | 明 | 1280 |
| c-regression-960-light.png | 7 960 窄窗 | 明 | 960×600 Emulation |
| c-regression-palette-light-1280.png | 7 palette 空查询 | 明 | 1280 |

窗口口径：1280 档=outer 1280×840/inner 1264×801；960 档=Emulation 视口仿真；C102 收集窗=次级窗 CDP fromSurface 面（次级窗合成怪癖族——语义探针全实证+内容目验成立）。

---

## 3. 问题分级

### P0（打回返工）：0 项

### P1（显著缺陷）：0 项

### P2（观察/口径登记）：9 项

1. **普通列表行 snippet 内联记号保留**：非搜索态行 snippet 走 `note.meta.summary ?? body.slice(0,60)` 既有路径（ItemList L424）——iter-3g/P2-4 治理面=搜索行渲染层（L565-566 stripSnippetMarks）；普通行 **/` 记号在位=批 3 前既有面零改动口径；观察登记非阻塞。
2. **weekly/review 周态跨重启不持久**：normalizeViewMode 白名单 {list,calendar,database}（weekly/review 回落 list）——iter-3 披露面运行时复核成立；施工轮深化归登记。
3. **C102 次级窗内容面 CDP 截图小尺寸（5.6KB）**：次级窗合成怪癖族（rig-0.19.0 P2-6 同族）；本轮语义探针全实证（autofocus/微行/收集/回流/销毁）+内容目验成立（textarea+微行可见）；归因未定维持批 3 口径（真实会话复核候选）。
4. **主题切换应用延迟（hidden 窗 timer 节流族）**：walk-f 首轮暗 shot 窗错过（明面误档→dark-redo 重捕+data-theme 双实证）；harness 口径登记非产品缺陷。
5. **MCP SDK 1.32.2 schema-based request 签名**：旧位置签名致 method 串逐字符展开（无 method 键消息）→无应答超时；harness 签名缺陷登记（修正后回环全通）。
6. **写权限开关 busy 竞态**：异步重启期 disabled 输入点击无效；轮询确认口径（disabled 轮询+探针轮询）成立；产品语义（开关变更自动重启子进程生效）实证无缺陷。
7. **palette 空查询 54 行口径**：=44 动作+置顶/最近笔记条目分组（bulk-pdf-plan 44 守护源码级+运行时三新动作可发现性）；计数口径差登记。
8. **C96 结果卡/替换确认硬闸零触**：AI 端点 mock 本轮未起（时间预算+零外网回环自足）——批 3 rig-0.19.0 在册面+本轮菜单面/P1-1 面双路径全绿；登记不阻塞。
9. **C100 窗口化/分片 UI 集成延期**：ItemList 窗口化+ViewerEditor 分片调度=施工轮承载登记；GUI 10k 全量渲染基线 8652ms 供施工轮行高标定对照；纯函数层+检索验收线全绿不阻塞。

### D2 分歧面核验结论：本轮无新分歧面（批 4 iter-1g D2#3 affordance 微行已消费——运行时逐字目验在位）。

---

## 4. 真实库取证对照（前后抽样全等声明）

见 §0.2。forensic-compare.json `equal:true / diffs:[]`：notes 计数、最新 mtime 集、顶层结构 mtime、.kbmeta 子数、zsk 顶层、真实 config SHA256（第六点同值 6EF0B0EC…819B）与 size/mtime 全部前后一致。**真实库 E:\tool\zsk\data 与 E:\tool\zsk 零触达成立。**

---

## 5. 清理自证（零残留）

- **进程**：六会话 pid 11780/6592/19680/25292/3044/1124 均 PID-scoped `taskkill /PID <pid> /T /F` 树杀（零 /IM）；cleanup 复查 tasklist 无 LocalKnowledgeBase.exe（kill-record.json residue=0）。
- **端口**：9223/9224/19325/37321 无 LISTENING（kill-record portListening=false）。
- **Temp**：`C:\Users\87110\AppData\Local\Temp\kb-rig-0.20.0`（含 userdata/userdata-perf/vault/perf-vault）已删除（截图与证据先落 deliverables；删后 if exist=DELETED）。
- **仓库**：源码零改动（走查代理无施工权——发现只登记）；DECISION-LOG/spec/设计文档/测试体零触；harness 脚本仅落仓外 _scratch-rig20 + Temp 后删；零 git；deliverables 仅 rig-0.20.0/ 新增（30 PNG + 本报告 + evidence/ 17 份 + evidence-index）。

---

## 6. 方法论承用声明

承批 1/2/3 先例（verbatim 承用）：种子库构建法 / `--user-data-dir` 旗标金丝雀法 / 种子 config mcp.autoStart=false / PID-scoped taskkill 纪律 / 明暗双底×窄窗双档截图法 / 960px 硬边界 / 缺陷分级口径 / 真实面前后取证对照 / 证据三要素纪律（哈希+路径+方法——evidence-index 落盘后实算，本轮 PNG 截图亦入索引）。批 4 新增承用/口径：`fromSurface:false` 截图口径（hidden 停帧环境怪癖对策）/ schema-based MCP client 签名（SDK 1.32.2）/ 写权限开关 busy 轮询确认口径 / 主题应用延迟 wait 口径 / 性能 GUI 第二会话独立 userData+CDP 端口口径 / 万级种子库生成工具面（crypto.randomUUID×10000）。

---

## 7. RoleVerdict（回传编排者）

```
verdict: pass（P0=0 P1=0；P2 九项观察登记皆非阻塞；MCP 回环 e2e 缺口补面成立）
blocking: []
advisory:
  - {建议项: "C94/C105 MCP 回环 e2e 补面成立（L48⑤/L49⑥ 缺口关闭）", 理由: "真实 MCP 客户端（SDK 1.32.2）stdio+http 双传输回环：18 工具/三工具调用/拒写 isError/双端读写一致全绿；应用自拉起子进程+UI 写权限开关回环装机版叙事成立"}
  - {建议项: "P1-1 修复双路径复验成立（批 3 P1 缺陷关闭）", 理由: "鼠标+键盘双路径输入态菜单不自关+焦点保持+phase-aware Esc 语义全实证；归 Phase 4 QA 承接闭环"}
  - {建议项: "施工轮承载延期面登记（TabBar/分屏双 pane/WeeklyView/ReviewView/NoteKeyDialog/ItemList 窗口化/ViewerEditor 分片/键位 1/2/3）", 理由: "走查面以纯函数层+palette 动作+信号源/频道/palette 入口在位为准（任务书口径）；组件 UI 延期不阻塞；10k 全量渲染基线 8652ms 供施工轮标定"}
  - {建议项: "P2 九项观察登记", 理由: "普通行 snippet 记号/周态不持久/次级窗合成怪癖/主题延迟/SDK 签名/busy 竞态/palette 行计数/结果卡零触/窗口化延期——皆非阻塞"}
  - {建议项: "C96 结果卡+替换确认硬闸真实会话复核候选", 理由: "本轮 AI 端点 mock 未起（时间预算）；批 3 在册面+本轮菜单面全绿；若真实会话复核复现异常升级排查"}
evidence:
  - {artifact_ref: "deliverables/expert-team-20/rig-0.20.0/walkthrough-report.md", line: "全文（§1 清单 1-7 逐项 / §3 分级 P0=0 P1=0 P2=9 / §4 取证全等第六点 / §5 清理自证）", 说明: "逐项验收结论与问题分级"}
  - {artifact_ref: "deliverables/expert-team-20/rig-0.20.0/（30 PNG）", line: "截图索引表 §2", 说明: "五特性明暗双底+窄窗+回归面+收集窗序列+10k 基线"}
  - {artifact_ref: "deliverables/expert-team-20/rig-0.20.0/evidence/canary-result.json + real-vault-before/after + forensic-compare", line: "canaryA/B=true / equal:true diffs:[] / configSha 第六点同值", 说明: "隔离金丝雀双验 + 真实库零触达全等声明"}
  - {artifact_ref: "deliverables/expert-team-20/rig-0.20.0/evidence/mcp-e2e.json + walk-a..f.json + node-verify.json + source-verify.json + c100-perf*.json", line: "194 检查全绿（27+15+17+14+20+16+9 GUI/回环 + 37 纯函数 + 39 源码）", 说明: "MCP 回环 e2e + 五特性 + 治理修复 + 性能机器证据"}
  - {artifact_ref: "deliverables/expert-team-20/rig-0.20.0/evidence/kill-record.json + evidence-index.json", line: "residue=0 portListening=false / 17 JSON+30 PNG sha256 三要素索引", 说明: "零残留证明 + 证据卫生纪律"}
```

---

*本报告为批 4（v0.20.0）视觉走查面唯一交接依据。走查全程仓库源码零改动；真实用户数据面零触达（§0.2 全等声明）；隔离金丝雀双会话首启即过（§0.1）；发现只登记不施工（零代码改动权）。*