# 批 3（v0.19.0）rig 视觉走查报告 — expert-team-20 Phase 4 第二波

> 走查代理：rig 视觉走查（第三波·批 3）｜日期：2026-12-24｜载体：`release/win-unpacked/LocalKnowledgeBase.exe`（188,784,128B，mtime 2026-12-24 05:54——编排者门禁实测在册；win-unpacked 直启；不装机不写注册表不自启）
> 走查面：C95 AI 面板五态 / C96 选区三态 / C109 剪藏五区 / C102 收集窗+Tray / C94 MCP 面 + 回归面抽查 + iter-3g 治理面实证 + D1/D2 分歧面核验
> 判据源：`batch3/DESIGN.md` §1-§5 五特性节 + 附录 B 走查清单、`batch3/test-report.md`（已落盘——EARS 映射/rig 归口对账）、批 3 迭代笔记 b3-iter-{1..5,3g} §6 披露项、DECISION-LOG L41-L47（含 iter-5 D1/D2 裁定）、spec §9 EARS、批 2 `rig-0.18.0/walkthrough-report.md` 方法论先例
> 隔离机制：`--user-data-dir=<Temp\kb-rig-0.19.0\userdata>` 旗标直用金丝雀双验 + Temp 种子 vault（6 笔记覆盖走查面）+ 回环 mock 双服务器（127.0.0.1:19323 AI SSE / 19324 剪藏源——零外网）+ CDP 驱动（node 24 全局 WebSocket 零依赖）+ 明暗双底（设置对话框 theme-mode radio 真实机制）+ 窄窗 Emulation.setDeviceMetricsOverride + PID-scoped taskkill 纪律
> 产物：55 张截图 PNG + 本报告 + `evidence/`（12 份机器证据 + evidence-index 三要素索引）

---

## 0. 隔离与取证披露（最高优先）

### 0.1 金丝雀实证（双会话首启即过）

- **金丝雀 A（userData 路径证据）**：`--user-data-dir=Temp\kb-rig-0.19.0\userdata` 旗标直用（批 1「APPDATA 环境变量隔离无效」教训承用——严禁环境变量）→ Chromium 标记 9 枚落盘（blob_storage/Cache/Code Cache/DawnGraphiteCache/DawnWebGPUCache/DevToolsActivePort/GPUCache/Network/Shared Dictionary——evidence/canary-result.json `foundMarkers`）；CDP 可达：会话一 559ms / 会话二 563ms。
- **金丝雀 B（种子库非真实库）**：DOM innerText 命中种子标题 6/6；状态栏 `.status-path` 回显 `C:\Users\87110\AppData\Local\Temp\kb-rig-0.19.0\vault` + 「MCP 未运行」（mcp.autoStart=false 佐证）——真实库零加载实证。
- 视口口径：1280 档 = 窗口 outer 1280×840 / inner 1264×801（与批 1/批 2 同口径）。

### 0.2 真实库零触达取证（前后抽样全等）

- 真实库 `E:\tool\zsk\data`（junction→工作区 知识库数据）+ `E:\tool\zsk` 顶层 + 真实 config `C:\Users\87110\AppData\Roaming\local-knowledge-base\config.json`：走查前后各采样一次（evidence/real-vault-before.json / real-vault-after.json / forensic-compare.json）。
- **全等声明**：notes 计数 49=49；最新 10 篇 mtime 集逐条全等；顶层结构 mtime（.kbmeta/.trash/media/notes）全等；.kbmeta 子数 3=3；zsk 顶层结构全等；真实 config SHA256 前后全等 `6EF0B0EC73FC6E9AFC22DC6874CFD00604A685BF5D59B87B4F1BA2666C184BA6`（批 1 事件取证→批 2 rig 前/后→编排者复核→批 3 打包轮第五点同值在册——**本轮第六点复核同值**）+ size/mtime 全等。**零笔记写入 / 零配置写入 / 零派生缓存写入——零触达成立**（forensic-compare.json `equal:true, diffs:[]`）。

### 0.3 进程纪律（PID-scoped，零残留）

- 会话谱系：会话一 pid 4336（子 2624/9788/10480）→ 树杀（compositor 停帧诊断轮后 --disable-gpu 重启）；会话二 pid 22368（子 19984/21608/24088）→ 树杀；逐会话 `taskkill /PID <pid> /T /F`（**严禁 /IM**）；cleanup 复查 tasklist 无 LocalKnowledgeBase.exe（residue=0）+ netstat :9223 无 LISTENING（evidence/kill-record.json）。
- 零第二实例：外部父进程恰 1（单主进程 22368）+ 全子进程父指向主进程；收集窗 per-window renderer 进程 9624 随窗 destroy 自然退出（c102-evidence.json `sameProcess.topology`）。
- Temp rig 目录走查结束后删除（截图与证据先落 deliverables）；删后 if exist = **DELETED**。
- 回环 mock 双服务器（127.0.0.1:19323/19324）随走查结束停止——全程零外网（AI/剪藏 mock 仅回环面；ai-secret 用假密钥 `rig-fake-key-2026` + mock baseUrl）。

### 0.4 harness 环境对策披露（诚实纪律）

1. **--disable-gpu（会话二）**：会话一 compositor 帧产出停摆（主窗+次级窗均挂起截图）——nudge/topmost/emulation 均不恢复后会话二以软件合成重启；布局/CSS/DOM 渲染不受影响（CPU 侧管线），登记为 harness 对策非载体改动。
2. **Win32 前置顶/前台/min-restore（front-top.ps1 / front-top2.ps1）**：rig 会话中窗口被遮蔽时 Chromium 判 hidden 停帧——截图前置顶层+前台轮询 visibilityState=visible；收集窗（次级窗）另需 SW_MINIMIZE→SW_RESTORE 窗口态变更事件重置 visibility（实证后 CDP 面有真实内容）。
3. **收集窗视觉面口径**：OS CopyFromScreen 窗口区域截图在 min-restore 前呈空内容面——终捕改用 CDP captureScreenshot（min-restore 后实内容有证：c102-collected-light.png 目验「已收集」态+清空 textarea+状态行）；OS 面留档披露（c102b-visual-evidence.json）。
4. **选区建立**：CDP 合成鼠标拖选在本渲染面不产生 DOM 选区（buttons 持持态修正后仍不成立）——回退程序化 Range 选区（selectionchange 观察路径与用户选区等价）；s04 证据 `selectionPath` 逐条披露。
5. **设置输入填值**：坐标点击存在 stale-rect 落遮罩伪差（曾致设置框误关一次）——改 evaluate focus 无坐标路径 + 填值后校验。
6. **C-18 快捷键触发**：WScript.Shell SendKeys `^%j`（OS 级合成键入）；触发后焦点归位以 DOM activeElement 探针披露。

---

## 1. 逐项验收结论（走查清单 1-6 + 回归面）

### 清单 1：C95 AI 面板五态 —— **pass**

| 判据 | 取证 | 结论 |
|---|---|---|
| 未配置引导态（fresh hasKey=false） | EmptyState「AI 问答未启用」+描述逐字+message-square glyph svg+输入区隐藏零发送面+[打开设置]（c95-guide-light-1280） | ✓ EARS 引导态非报错 |
| 设置 AI 分区四行 | 分区头「AI 问答（可选 · 你配置的端点）」+启用行披露逐字+端点/模型 placeholder+密钥 password 三件+safeStorage 披露逐字（c95-settings-ai-light-1280） | ✓ DESIGN §2.7 定稿 |
| ai-secret.enc 密文实证 | 保存密钥后 userdata\ai-secret.enc 实存 48B；first16Hex 763130d4…；utf8 全可解码=false；含明文密钥=false；sha256 BB72721C…（c95-evidence.json） | ✓ safeStorage 专档密文非明文 |
| 密钥脱敏 placeholder 双态 | 「未填写」→保存后「已保存（不回显）· 输入新值可替换」 | ✓ |
| 会话空态 | 「问出你的第一个问题」+描述+披露微行「问题与检索到的库内片段将发送至 http://127.0.0.1:19323」+发送钮空输入禁用 | ✓ |
| 错误披露态（baseUrl 不可达） | 「请求失败：端点不可达」+重试钮+状态栏分类披露+用户泡保留（c95-error-light-1280）；mock 服务器零请求到达佐证 | ✓ 三分类文案逐字 |
| 流式/成功态 | 思考态→流式（.ai-cursor 静态光标+[停止]+partial 66 字）→终态「库内来源 · 1」+来源行 MCP 权限治理夹具+[存为笔记]（c95-streaming/c95-done-light-1280） | ✓ RAG 来源区实证（mock SSE 回环分块） |
| 取消面（ai:cancel） | [停止]→「已停止生成」+已收保留 149 字+发送钮恢复（c95-stopped-light-1280） | ✓ 取消终态三分支 |
| message-square 图标 | 动作行按钮 svg 在位+引导态 glyph svg（c95-guide 目验） | ✓ 禁 sparkle/魔法棒特别条款 |
| 互斥组 240px 同槽位 | 相关面板开→AI 开→相关收起；.ai-panel width=240（c95-mutex-light-1280） | ✓ 第六成员互斥语义 |
| 五态文本面明暗双底 | c95-done-dark-1280（暗底消息流+来源区）；明档全套 | ✓ |

### 清单 2：C96 选区三态 —— **pass（含 P1-1 缺陷登记）**

| 判据 | 取证 | 结论 |
|---|---|---|
| 选区浮层菜单四行 | role=listbox aria「选区 AI 操作」+摘要/扩写/翻译/自定义指令…+选区保留 13 字（c96-menu-light-1280） | ✓ DESIGN §3.1 |
| 结果卡+默认暗示 | 「AI 结果 · 摘要」+「预览 · 未改动原文」常驻+动作行[插入为新笔记][复制][替换选区][x]+替换 title 需确认（c96-card-light-1280） | ✓ 三态默认仅预览 |
| 替换硬闸零写面 | 确认前哈希全等（zeroWriteBeforeConfirm.equal=true）；确认框「替换选区」+{N} 个字说明+原文/结果双摘录+[取消][替换选区 primary 右置]（c96-confirm-light-1280） | ✓ AiReplaceConfirmDialog 硬闸 |
| 确认替换写入 | 状态栏「已替换选中内容」+笔记哈希变更+锚点句消失+结果文在位（c96-replaced-light-1280 + 文件实读） | ✓ 阅读区即时写路径 |
| Esc 序表插位+选区保留 | 菜单态 Esc→关菜单+选区保留 3 字（escSelectionKeptClean）；序表 selectionAi slashMenu 后插位源码级（shortcut-table.ts L51-52） | ✓ |
| overlayOpen 20 不穿透 | clip 模态期 Ctrl+K→.command-palette 缺席+clip 仍开；Esc 关 clip | ✓ 第 19/20 项语义 |
| 自定义指令输入变换态 | **P1-1 缺陷**：点击/键盘双路径下输入态开启即自关（浮层全关+选区塌缩）——见 §3 P1-1 | ✗ 登记 |
| 明暗双底 | c96-menu/card/confirm-dark-1280 三形态暗底 | ✓ |

### 清单 3：C109 剪藏五区 —— **pass**

| 判据 | 取证 | 结论 |
|---|---|---|
| palette clip.open 入口 | Ctrl+K「剪藏」→「剪藏快照」动作行命中+笔记行（c109-palette-hit-light-1280） | ✓ 41 动作面 |
| URL 输入+抓取+预览就绪 | 标题行默认页面标题+来源行+媒体提示「正文含 2 张图片…」+正文预览（c109-preview-light-1280） | ✓ 五区结构 |
| 预览零网络面 | 预览 img 标签 0 枚+img-fallback 占位 ×2（「预览不加载，保存时本地化」）+mock 日志预览期 /img/* 请求 0 | ✓ 远程图占位实证 |
| 保存+媒体本地化 | 状态栏「1 张图片未能本地化，已保留原始链接」；新笔记 type note+meta.url 既有键+body 首行「> 来源：… · 剪藏时间：ISO」；media/images/<noteId>-0.png 实存+body 重写本地相对路径+ok 图远程消失+坏图保留远程 | ✓ 写序+单图失败降级 |
| 降级卡面 | alert-triangle 前缀+「正文提取失败，将降级为链接收藏：仅保存标题与描述元数据」+[保存链接收藏][重试]；保存后「正文提取失败，已保存为链接收藏」+link 型笔记 body 四行披露逐字（元数据笔记必成功不崩溃） | ✓ 两类失败分态 |
| 抓取失败面（不可达 URL） | 「抓取失败：网络不可达或请求失败」+重试（c109-error-light-1280）；Esc 关框 | ✓ 诚实口径登记：不可达 URL 呈错误态（非降级笔记）；元数据笔记经降级卡路径实证 |
| LinkCollector 旁路移交 | 三按钮序[取消][剪藏为笔记][保存 primary]；移交后收藏框关+剪藏框开+URL 预填+引导轻文本在位+mock /article 请求增量 0（不自动抓取） | ✓ prefillUrl 语义 |
| 620px 960 容纳 | modal-wide 620 @960 视口 left 170 right 790 无溢出（c109-960.png） | ✓ |
| 明暗双底 | c109-input-dark-1280 | ✓ |

### 清单 4：C102 收集窗+Tray —— **pass（D2 分歧面核验在册）**

| 判据 | 取证 | 结论 |
|---|---|---|
| C-18 快捷键 SendKeys ^%j | OS 级合成键入→globalShortcut 触发→收集窗显（/json/list 见 ?mode=capture target） | ✓ 触发实证 |
| 收集窗显+autofocus | textarea 焦点=activeElement+placeholder「想到什么，随手记下…」+默认状态行「收集内容将追加到收件箱笔记」+role=status aria-live=polite（c102-window-light.png） | ✓ |
| 输入+Enter 提交 | 「已收集」+清空+焦点保持（c102-collected-light.png 目验） | ✓ Enter 提交语义（D2 面） |
| 收件箱回流双证 | vault 实读末行「- 06:30 Rig 走查捕获·Ctrl+Alt+J 验证条目」格式匹配+既有行保留；主窗搜索「Rig 走查捕获」命中收件箱行（c102-mainwindow-reflow-light-1280） | ✓ 幂等追加 C44 同源 |
| Esc 关窗弃输入 | 弃输入测试→Esc→target 消失（会话断开副证）→重开净态（textarea=''） | ✓ destroy 弃语义（D2 面） |
| 快捷键再按切换显隐 | 隐→显序列重显截图成功；隐藏态视觉面双口径物理限制诚实登记 | ✓ 切换语义 |
| 同进程零第二实例 | 进程计数 4→5（+1=per-window renderer）→外部父进程恰 1+全子进程父指向主进程（拓扑实证） | ✓ 口径修正披露 |
| Tray 面 | 图标 vendored PNG base64 双档 16/32 解码渲染目验（teal #0d9488 下箭头落入 U 形托盘几何形）；菜单三项+退出分隔源码级登记（tray-window.ts L66-71）；tooltip「本地知识库 — 快速收集」；D1 降级披露=console.error 源码级 | ✓（桌面级菜单运行时操作=诚实登记面不强求） |
| 明暗双底 | c102-window-dark.png | ✓ |

### 清单 5：C94 MCP 面 —— **pass**

| 判据 | 取证 | 结论 |
|---|---|---|
| 设置 mcp-write-permission 行 | 写权限 form-label+checkbox「允许外部客户端写入知识库」默认勾选+披露行逐字（c94-mcp-write-light-1280 / dark） | ✓ DESIGN §1.2 |
| 设置搜索词族命中 | 「写权限」→1 行/「AI」→4 行/「端点」→1 行/「权限」→1 行（C81 词族） | ✓ |
| 十分区 32 行面 | 运行时 .form-row 计数 32=SETTINGS_ROWS 32；分区头源码 10 分区 vs 运行时渲染 7（P2-1 登记：MCP 分区头 sectionVisible 严格相等失配不渲染） | ✓ 行面全等 |
| MCP 工具 17 面 | 源码级：读 12（search_knowledge/get_note/list_notes/list_tags/list_todos/list_trash/get_backlinks/get_forwardlinks/random_note/get_related/get_summaries/get_vault_stats）+写 5（save_note/update_note/delete_note/rename_tag/restore_note）=17（14→17 增量三枚在册） | ✓ |
| 状态栏 MCP 未运行 | 金丝雀 B（mcp.autoStart=false 佐证） | ✓ |

### 清单 6：回归面抽查 —— **pass（含 P2-4/5/7 观察）**

- 列表/搜索/编辑明暗双底：c-list-dark-1280 / c-overview-light-1280 / c-regression-edit-light-1280（编辑态 textarea+Esc 干净退出零对话框）。
- 窄窗档：960×600（c-regression-960-light：动作行折行在位无溢出；c95-panel-960-light：AI 面板 240 槽位容纳 left 708 right 948；c94-settings-960-light：620 容纳）+1024×600（c-list-1024-light）+1280×720（c-overview-1280x720）。
- **iter-3g 治理面实证**：搜索「治理记号」命中行 snippet 无 `**`/反引号/`](` 记号（snippetStrip.clean=true，c-regression-snippet-light-1280 目验）；P2-4 登记：snippet 起首标题行 heading 记号「#」残留（治理四记号族=内联记号口径外）。
- quick-capture Ctrl+J 既有面零回归：浮层显+autofocus+Esc 关（c-regression-quickcapture-light-1280）。
- 命令面板：空查询 46 行（最近+常用动作分组——DOM 行计数选择器口径依赖承批 2 P2-1 交叉登记：41 顶格以 bulk-pdf-plan 守护+commands.ts 源为基准）。
- P0 三红线目验：走查全程主视图/面板/模态/收集窗截图零 emoji 功能图标/零紫粉渐变/零 AI 模板味（message-square 对话语义形；teal 全族）。

---

## 2. 截图索引表（55 张）

| 文件名 | 清单项 | 明/暗 | 窗宽/口径 |
|---|---|---|---|
| c-overview-light-1280.png | 6 总览 | 明 | 1280 |
| c-overview-1280x720.png | 6 窄窗档 | 明 | 1280×720 |
| c-list-dark-1280.png | 6 列表暗底 | 暗 | 1280 |
| c-list-1024-light.png | 6 1024 档 | 明 | 1024 |
| c95-guide-light-1280.png | 1 引导态 | 明 | 1280 |
| c95-settings-ai-light-1280.png | 1/5 设置 AI 分区 | 明 | 1280 |
| c95-empty-session-light-1280.png | 1 会话空态 | 明 | 1280 |
| c95-error-light-1280.png | 1 错误披露态 | 明 | 1280 |
| c95-streaming-light-1280.png | 1 流式态 | 明 | 1280 |
| c95-done-light-1280.png | 1 终态+来源区 | 明 | 1280 |
| c95-stopped-light-1280.png | 1 取消面 | 明 | 1280 |
| c95-mutex-light-1280.png | 1 互斥组 240px | 明 | 1280 |
| c95-done-dark-1280.png | 1 暗底 | 暗 | 1280 |
| c95-panel-960-light.png | 1/6 960 容纳 | 明 | 960 |
| c96-menu-light-1280.png | 2 选区菜单 | 明 | 1280 |
| c96-card-light-1280.png | 2 结果卡 | 明 | 1280 |
| c96-confirm-light-1280.png | 2 替换确认框 | 明 | 1280 |
| c96-replaced-light-1280.png | 2 替换后+状态栏 | 明 | 1280 |
| c96-custom-light-1280.png | 2 自定义指令态（P1-1 现场） | 明 | 1280 |
| c96-esc-menu-light-1280.png | 2 Esc 序表面 | 明 | 1280 |
| c96-menu-dark-1280.png / c96-card-dark-1280.png / c96-confirm-dark-1280.png | 2 暗底三形态 | 暗 | 1280 |
| c109-palette-hit-light-1280.png | 3 palette 命中 | 明 | 1280 |
| c109-input-light-1280.png | 3 对话框输入态 | 明 | 1280 |
| c109-preview-light-1280.png | 3 预览零网络面 | 明 | 1280 |
| c109-saved-status-light-1280.png | 3 保存降级披露 | 明 | 1280 |
| c109-degraded-light-1280.png | 3 降级卡 | 明 | 1280 |
| c109-degraded-saved-light-1280.png | 3 降级保存成功 | 明 | 1280 |
| c109-error-light-1280.png | 3 抓取失败面 | 明 | 1280 |
| c109-linkcollector-light-1280.png | 3 旁路三按钮序 | 明 | 1280 |
| c109-handoff-light-1280.png | 3 移交预填不抓取 | 明 | 1280 |
| c109-input-dark-1280.png | 3 暗底 | 暗 | 1280 |
| c109-960.png | 3 960 容纳 | 明 | 960 |
| c102-window-light.png / c102-typed-light.png / c102-collected-light.png / c102-typed-esc-test.png / c102-reopen-clean-light.png / c102-toggle-show-light.png | 4 收集窗序列 | 明 | 420×320 窗（CDP 内容面） |
| c102-mainwindow-reflow-light-1280.png | 4 主窗回流 | 明 | 1280 |
| c102-window-dark.png | 4 暗底 | 暗 | 420×320 |
| c102-tray-icon-16.png / c102-tray-icon-32.png | 4 tray 图标资产 | — | vendored PNG 解码 |
| c94-mcp-write-light-1280.png / c94-mcp-write-dark-1280.png | 5 写权限行 | 明/暗 | 1280 |
| c94-search-writeperm-light-1280.png / c94-search-ai-light-1280.png | 5 设置搜索命中 | 明 | 1280 |
| c94-settings-ai-dark-1280.png | 5 设置 AI 暗底 | 暗 | 1280 |
| c94-settings-960-light.png | 5/6 960 容纳 | 明 | 960 |
| c-regression-960-light.png | 6 960 动作行折行 | 明 | 960 |
| c-regression-snippet-light-1280.png | 6 snippet 去记号 | 明 | 1280 |
| c-regression-edit-light-1280.png | 6 编辑态 | 明 | 1280 |
| c-regression-quickcapture-light-1280.png | 6 Ctrl+J 既有面 | 明 | 1280 |
| c-regression-palette-light-1280.png | 6 命令面板 | 明 | 1280 |

窗口口径：1280 档=outer 1280×840/inner 1264×801；1024/1280×720/960 档=Emulation 视口仿真；C102 收集窗=独立窗口面（OS 窗框 420×320 标准边框+系统按钮目验；内容面 CDP captureScreenshot 口径）。

---

## 3. 问题分级

### P0（打回返工）：0 项

### P1（显著缺陷）：1 项

**P1-1 C96 自定义指令输入变换态开启即自关（全输入路径不可达）**：选区菜单点「自定义指令…」（真鼠标 CDP trusted input）或键盘（ArrowDown roving+Enter）后，phase=custom 输入态挂载即浮层全关（menu/custom/card 皆缺席+选区塌缩 0 字）——双路径复现（s04b 证据 customInstructionDefect）。根因假设：自定义输入 `<input autoFocus>` 挂载聚焦→文档选区上下文被输入框选区上下文接管→ViewerEditor evaluateViewerSelection 判文本空→dismissSelectionMenuIfCollapsed（phase custom 在自关域内，selection-ai.ts L195-198）→closeSelectionAi 自毁。影响：DESIGN §3.1 菜单变换输入形态+附录 B 清单 2「自定义指令输入变换态」不可达；摘要/扩写/翻译与替换确认路径不受影响（无输入框挂载）。归批 4 修复轮候选（编排者裁决）。

### P2（观察/口径登记）：7 项

1. **MCP 服务分区头运行时不渲染**：sectionVisible('MCP 服务（供 AI 客户端读写本知识库）') 与 SETTINGS_ROWS section 值 'MCP 服务' 严格相等失配（SettingsDialog.tsx L863 vs settings-search.ts L34-39）——分区行正常渲染仅分区头缺席；运行时分区头 7 个 vs 源码 10 分区。视觉观察登记。
2. **clip.open 词族口径差**：实现 label「剪藏快照」+keywords 七枚（commands.ts L128-130）vs DESIGN §4.1/§4.5「网页剪藏」+八枚（含「正文」）——搜索「剪藏」命中不受影响；文案族微调面归批 4。
3. **LinkCollector「剪藏为笔记」按钮 title 缺席**：DESIGN §4.5 定稿 title「以网页正文快照保存为笔记」未落（LinkCollector.tsx L144 仅文本钮）——a11y 文本通道在位；观察登记。
4. **搜索命中 snippet 标题行 heading 记号残留**：snippet 起首「# 治理面夹具·记号笔记」含「#」——iter-3g 治理四记号族=内联记号（链接/行内代码/粗体/斜体族）口径外；记号不入屏目验在内联族成立。归批 4 口径裁定。
5. **设置对话框实测宽 620（modal-wide）vs DESIGN §1.8「--layout-modal-width 480px」口径**：DESIGN 内部 §4.2 亦引 SettingsDialog:403 modal-wide 先例——内部口径差异；960 容纳在位。
6. **C102 收集窗内容面本 rig 会话呈空内容**：次级窗 Chromium visibility 计算异常（hidden 停帧；min-restore 重置后 CDP 面有真实内容；OS CopyFromScreen 面 min-restore 前空内容）——归因未定（rig 会话次级窗合成异常 vs 产品缺陷）；语义面（DOM/回流/提交链）全实证；建议批 4 真实会话复核（若复现升级 P1 排查）。
7. **动作行 960 实测 17 按钮 7 行折行 vs 任务书/DESIGN「19 枚」计数口径**：.viewer-actions 实测 17（960 无溢出折行在位）——计数口径差登记（视觉无缺陷）。

### D2 分歧面核验结论（iter-5 裁定承载面——归批 4 收敛轮登记）

| 项 | 实现 | DESIGN | 核验 |
|---|---|---|---|
| 菜单项数 | 打开收集窗/显示主窗口/(分隔)/退出＝三项＋分隔 | 四项（含打开收件箱） | 源码级登记（tray-window.ts L66-71）；UX 面：收件箱唤缺席归批 4 |
| Esc 语义 | 关窗 destroy 弃输入 | hide 保留 | 运行时实证（弃输入重开净态）；UX 风险披露归批 4 |
| Enter 提交 | Enter 提交+Shift+Enter 换行 | Enter 换行/Ctrl+Enter 收集 | 运行时实证（「已收集」）；无动作行/收集按钮结构收敛（buttonCount=0 佐证） |
| 窗口参数 | skipTaskbar:true+resizable:false+frame:true+420×320 居中 | alwaysOnTop+min 340×240+resizable:true+skipTaskbar:false | 源码级登记；置顶态运行时核验=CDP 只辖渲染面诚实登记 |
| D1 降级披露 | console.error 启动日志面+快捷键占用双披露 | 主窗状态栏一次性 info | 裁定收敛在册（零新频道硬约束结构性不可达）；源码级登记 |

---

## 4. 真实库取证对照（前后抽样全等声明）

见 §0.2。forensic-compare.json `equal:true / diffs:[]`：notes 计数、最新 mtime 集、顶层结构 mtime、.kbmeta 子数、zsk 顶层、真实 config SHA256（第六点同值 6EF0B0EC…819B）与 size/mtime 全部前后一致。**真实库 E:\tool\zsk\data 与 E:\tool\zsk 零触达成立。**

---

## 5. 清理自证（零残留）

- **进程**：两会话 pid 4336/22368 均 PID-scoped `taskkill /PID <pid> /T /F` 树杀（零 /IM）；cleanup 复查 tasklist 无 LocalKnowledgeBase.exe（kill-record.json residue=0）。
- **端口**：9223 无 LISTENING（kill-record portListening=false）；回环 mock 19323/19324 随会话停止。
- **Temp**：`C:\Users\87110\AppData\Local\Temp\kb-rig-0.19.0` 已删除（截图与证据先落 deliverables；删后 if exist=DELETED）。
- **仓库**：源码零改动（走查代理无施工权——发现只登记）；DECISION-LOG/spec/设计文档/测试体零触；harness 脚本仅落 Temp 后删；零 git；deliverables 仅 rig-0.19.0/ 新增（55 PNG + 本报告 + evidence/ 12 份 + evidence-index）。

---

## 6. 方法论承用声明

承批 1/批 2 先例（verbatim 承用）：种子库构建法 / `--user-data-dir` 旗标金丝雀法（不走环境变量）/ 种子 config mcp.autoStart=false / PID-scoped taskkill 纪律 / 明暗双底×窄窗双档截图法（theme-mode radio 真实机制 + Emulation 仿真）/ 960px 硬边界 / 缺陷分级口径（P0 阻塞/P1 显著/P2 轻微）/ 真实面前后取证对照 / 证据三要素纪律（哈希+路径+方法——evidence-index.json 落盘后实算）。批 3 新增承用：回环 mock 双服务器零外网面 / OS 级 SendKeys 全局快捷键触发 / 多 target CDP 枚举附次级窗 / 证据卫生缺口承用（批 2 登记 configSha 路径字段缺失——本轮索引补全）。

---

## 7. RoleVerdict（回传编排者）

```
verdict: pass（P1-1 登记非红线——修复轮归属编排者裁决；P0=0）
blocking: []
advisory:
  - {建议项: "P1-1 自定义指令输入变换态自关缺陷（双路径复现+根因假设在案）", 理由: "C96 自定义指令入口全输入路径不可达；selection-ai.ts dismiss 自关域+autoFocus 选区上下文接管组合面；归批 4 修复轮候选"}
  - {建议项: "D2 分歧面五项+D1 披露收敛登记归批 4 收敛轮", 理由: "菜单三项/Esc destroy/Enter 提交/窗口参数/结构极简——结构参数按 system-design/任务书权威执行在册；UX 风险面（弃输入/收件箱唤缺席）诚实披露"}
  - {建议项: "P2 七项观察登记", 理由: "MCP 分区头失配/clip.open 词族差/旁路钮 title 缺席/snippet heading 记号/设置宽 620 口径/收集窗内容面归因未定/动作行计数口径——皆非阻塞"}
  - {建议项: "收集窗内容面批 4 真实会话复核", 理由: "本 rig 会话次级窗合成异常归因未定；语义面全实证；若真实会话复现空内容升级 P1 排查"}
evidence:
  - {artifact_ref: "deliverables/expert-team-20/rig-0.19.0/walkthrough-report.md", line: "全文（§1 清单 1-6 逐项 / §3 分级 P0=0 P1=1 P2=7 / §4 取证全等第六点 / §5 清理自证）", 说明: "逐项验收结论与问题分级"}
  - {artifact_ref: "deliverables/expert-team-20/rig-0.19.0/（55 PNG）", line: "截图索引表 §2", 说明: "五特性明暗双底+窄窗三档+回归面+收集窗序列+tray 资产"}
  - {artifact_ref: "deliverables/expert-team-20/rig-0.19.0/evidence/canary-result.json + real-vault-before/after + forensic-compare", line: "canaryA/B=true / equal:true diffs:[] / configSha 第六点同值", 说明: "隔离金丝雀双验 + 真实库零触达全等声明"}
  - {artifact_ref: "deliverables/expert-team-20/rig-0.19.0/evidence/c95/c96/c109/c102/c102b/c102c/s07-evidence.json", line: "五特性 DOM 探针+哈希零写面+vault 实读+进程拓扑+密文取证", 说明: "机器证据逐特性面"}
  - {artifact_ref: "deliverables/expert-team-20/rig-0.19.0/evidence/kill-record.json + evidence-index.json", line: "residue=0 portListening=false / 12 份证据 sha256 三要素索引", 说明: "零残留证明 + 证据卫生纪律"}
```

---

*本报告为批 3（v0.19.0）视觉走查面唯一交接依据。走查全程仓库源码零改动；真实用户数据面零触达（§0.2 全等声明）；隔离金丝雀双会话首启即过（§0.1）；发现只登记不施工（零代码改动权）。*