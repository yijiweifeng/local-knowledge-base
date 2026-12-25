# b3-iter-5 迭代笔记（v0.19.0 批 3 iter-5 · C102 全局收集窗 · 批 3 收官迭代）

> 施工日期 2026-12-24 ｜ 施工序⑤位 = 批 3 收官（C94→C95→C96→③g→C109→**C102**）｜ 任务源 = 编排者 iter-5 任务书
> 权威设计源：batch3/system-design.md §5（L365-418）+ §7.2 常量追加段；DESIGN.md §5（定稿面——尺寸微调/占位词族/披露文案）
> 测试契约（权威 = 测试原文）：src/renderer/lib/__tests__/capture-inbox.test.ts（164 行/10 例，建件前全文实读）+ batch3-contract-guards 9 例零编辑持续绿

## §0 台账对账

| 面 | 起点（iter-4 门禁台账） | 终点（本轮实跑） | 判定 |
|---|---|---|---|
| vitest 总量 | 116 文件 / 2106 收集 / 2106 过 / 0 败（capture-inbox.test collect0 红相位——基线定向实跑复核：Failed to load url ../capture-inbox，0 test 收集） | **116 文件 / 2116 收集 / 2116 过 / 0 败**（vitest-b3i5.json numTotalTests/numPassedTests/numFailedTests 实测；non-green files=0；zero-test files=0——collect0 消解；文件数 = 逐文件清单计 116，vitest JSON 无 numTotalSuites 字段——b3i4 坑#4 同口径） | ✓ 2106+10=2116 |
| typecheck | 1 = TS2307×1（capture-inbox.test L59,67 'Cannot find module ../capture-inbox'——基线本轮实跑复核逐字一致） | **0**（npm run typecheck 实跑零输出零错） | ✓ 1→0 = **批 3 全绿点** |
| 定向九族 | —（基线：capture-inbox collect0 + guards 9 绿） | **476/476/0**（vitest-b3i5-targeted.json：capture-inbox 10 / batch3-guards 9 / batch1-guards 10 / ipc-contract 59 / shortcuts 131 / icon-governance 20 / tokens 13 / quick-capture 10 / main 十件 214——逐文件全绿） | ✓ |
| 测试体编辑 | 零 | **零**（capture-inbox 10 例原文零触；guards 9 零触；shortcuts 131 零触；bulk-pdf-plan 41 零触——本轮零 palette 动作；8 测试文件 mtime 早于施工窗自验——purity-scan ⑦） | ✓ |

**批 3 全绿点声明**：2116 收集 / 2116 过 / 0 败 + FILES 116 green=116 red=0 collect0=0 + typecheck 0——v0.19.0 批 3「智能与收集」五特性（C94/C95/C96/C109/C102）测试面全数落地。

## §1 施工面落实（8 文件——快照镜像 8/8 src==snap 字节级自验；filestats = Temp\expert-team20-gate\b3i5-filestats.json）

| 文件 | 行 Δ | sha16 | 改动点行号 | 裁定 |
|---|---|---|---|---|
| src/renderer/lib/capture-inbox.ts（新） | 0→67（+67） | 133EB356DFC61DA7 | 全文：SubmitCaptureInput/SubmitCaptureResult L26-37 / buildCaptureEntry L43-45 / appendInboxLine L52-54 / submitCapture L63-73 | 测试契约钉面落位（renderer/lib 与 quick-capture.ts 同层——测试头注 L20-22 提案口径）；C44 captureLine/appendCaptureLine **同源 oracle 等价委托**（格式零漂移单一来源——同层纯函数互引先例）；submitCapture = write 注入依赖倒置编排面；**施工裁定登记**：运行时提交链 = store.captureFragment 既有直用不变（§5.3「零新逻辑面」纪律——本模块为可测子集提取，双轨并存） |
| src/main/tray-icon.ts（新） | 0→27（+27） | 0719C9A58E2A8C1E | 全文：头注 L1-21（vendoring 先例/色值同源/P0 纪律/生成方式登记）/ TRAY_ICON_DATA_URL_STANDARD L23-24（16×16 PNG 101B）/ TRAY_ICON_DATA_URL_HIGH_DPI L26-27（32×32 PNG 127B） | 仓库零既有图标资源实读核验（electron-builder.yml「无自定义图标」+ win.signAndEditExecutable:false + build/ 仅 installer.nsh）→ vendored PNG base64 常量（icon-paths path 常量 vendoring 先例同族——零依赖红线不破）；图形 = teal #0d9488 单色几何形（下箭头落入托盘 U——收件箱语义；= global.css:29 --accent token 同源色值在册）；自绘像素网格零第三方资产零许可面；生成 = Temp 脚本 PNG 最小编码（IHDR/IDAT zlib/IEND + CRC32 全链自验四真）；DESIGN §5.1「既有构建资源」口径与实读冲突——以 system-design §5.2 实读裁定为准（披露 §6） |
| src/main/tray-window.ts（新） | 0→175（+175） | 80E1E35CB4708353 | 全文：结构常量 L28-32 / 模块级引用 L34-36 / TrayCaptureDeps L38-45 / setupTrayAndCapture L47-97（Tray try/catch L50-75 + 快捷键双闸 L79-97）/ teardownTrayAndCapture L99-112 / showMainWindow L114-124 / toggleCaptureWindow L126-140 / openCaptureWindow L142-175 | 模块外提承载 index.ts 增量 ≤40 行纪律（§5.7）；窗口参数任务书面：420×320（DESIGN 定稿面可调——本轮零微调）/frame:true/skipTaskbar:true/resizable:false/标题「快速收集」（DESIGN 文案表）/显式屏幕居中坐标（Electron 默认 placement 非保证居中——DESIGN §5.2「首次打开 = 屏幕居中」定稿面实现，零位置持久化 §5.5）；Tray 左键切换/菜单三项+退出分隔（任务书 §2——DESIGN 四项分歧披露 §6）/退出 = app.quit 既有退出链承接（C-15 新入口面不绕过）；降级 = try/catch + console.error 披露（§6 状态栏面收敛登记）；快捷键 = isRegistered 预检 + register 返回值双闸 + 占用面披露；teardown before-quit 对称（unregister+destroy）；零第二实例进程（:352/:356-361 锁面零触碰——代码面扫描自验）；零频道面（零 ipcMain/webContents.send——扫描自验） |
| src/renderer/components/CaptureWindow.tsx（新） | 0→102（+102） | 6E3FCCB2FF08E4A2 | 全文：头注 L1-19 / 净态+autofocus L26-29 / Esc 自有 keydown 面 L31-42 / submit L44-61（trim 空 no-op 守卫前置 + 成功清空保持焦点「已收集」+ 失败输入保留「收集失败，输入已保留：{原因}」经 store.statusMessage 同源透传）/ Enter+Shift+Enter L63-68 / onChange 成功态回落 L70-75 / 渲染 L77-90（textarea placeholder「想到什么，随手记下…」QuickCaptureOverlay:45 同源单源 + 状态行 role=status aria-live=polite 三态） | 任务书 §3 组件面逐点落实；**裁定登记**：Enter=提交（任务书钉死）+ Shift+Enter=换行（textarea 多行能力保留——DESIGN §5.3 Enter=换行/Ctrl+Enter=提交面与任务书收敛裁定）；失败原因透传 = captureFragment 错误面同步置位 store.statusMessage 后 return false（读取时序确定——防御回落固定文案）；零旁路裁定（「打开主窗口」旁路=零——Tray 菜单承载） |
| src/shared/constants.ts（编辑） | 238→248（+10） | 865A2E73821EBCF8 | L239-248 末尾追加段（段头注释 L239-242 + CAPTURE_WINDOW_ACCELERATOR 注释 L243-247 + 常量 L248） | §7.2 追加段体例（AI_* 段先例同族——只增）；键位 = 'CommandOrControl+Alt+J'（**Phase-2 C-18 裁定锁定**——DECISION-LOG L41 在册：注册表键位族 mod+k/o/f/s/e/d/j+esc/? 均不撞核实；system-design §5.4 'CommandOrControl+Shift+Space' 候选面作废）；托盘图标常量双落位：base64 资产面归 tray-icon.ts（§7.2「shared/constants.ts 追加段 + main/tray-icon.ts」双落位读法）；PREFS_VERSION 零 bump（it8 绿守护持续——guards 9/9 实测） |
| src/main/index.ts（编辑） | 548→562（**+14 ≤40**） | 26D52D4ACF94459A | L34-36 import（注释 2 + 解构 1）/ L527-535 setup 接线（注释 3 + 调用 5——whenReady 内 MCP 自启动块后、activate 前）/ L560 teardown（before-quit 链末增项 1 + 行尾注释） | 增量纪律实测 14 行；C75 握手面（:325-348 域）零触碰；requestSingleInstanceLock/second-instance 面零触碰；before-quit 既有清理链（watcher/MCP/siyuan/bulk/backup/summary/ai）零改动仅末位增项；主窗 close 退出语义零变化（托盘不改退出语义——window-all-closed 与收集窗并存的交互后果披露 §6） |
| src/renderer/App.tsx（编辑） | 430→449（+19） | 1BBA02722A5C5D8C | L56-58 import（注释 1 + 1）/ L62-67 IS_CAPTURE_MODE 模块级常量（注释 4 + 判定 1）/ L211-221 快捷键 effect 门控（注释 3 增量 + `if (IS_CAPTURE_MODE) return;` 1）/ L354-363 mode 分支渲染（注释 5 + 分支 3） | §5.3「App.tsx mode 分支 → CaptureWindow 模式组件」落实；location.search 判定（?mode=capture——主窗加载零 query 恒 false 零回归）；**hooks 全执行纪律**：分支置全部 hooks 后——bootstrap/主题/store.notes 就绪面在收集窗上下文照跑（captureFragment pickDailyNote 命中追加语义数据前提——见 §5 教训①）；快捷键平面门控（独立窗口零主窗 shortcut-table 触达——任务书 §3）；钉死串全保留核验（video-task 逐字行/PHASE_TEXT/s.templateDialogOpen 等 5 枚——purity-scan ④） |
| src/renderer/styles/global.css（编辑） | 4933→4979（+46） | 30B531610BFED5FD | L3555-3600 capture-window 族块（注释 5 + .capture-window/.capture-window-input/::placeholder/:focus/.capture-window-status/.capture-window-status-error 六类——quick-capture 族后插位） | DESIGN §5.6 token 面：全既有 token 消费零新色值（surface 底 + 1px border + radius 同谱——quick-capture 族视觉语言）；tokens.test ①③④ 合规自验（分区外零 hex/rgb；border-radius/font-size 全 var；间距全 --space-* token）——tokens 13/13 实测绿；暗色全既有 token 零新调校 |

受保护面零触达核验：ipc-contract 59（零新频道——IPC 键集 89 不变 guards it3 绿）/ shortcuts 131（零触碰——globalShortcut 独立平面；overlayOpen 20 项不变——收集窗独立窗口非模态浮层零登记）/ note-service 30（captureFragment 既有链零改动）/ batch1-guards 10 / bulk-pdf-plan 41（零 palette 动作）。根守卫零触达：package.json/package-lock/tsconfig 三件/electron-builder.yml/DECISION-LOG/spec/ADR/设计文档全零触碰（本轮零写操作如实声明——施工面即上表 8 文件）。

## §2 转绿面核验（定向 JSON = Temp\expert-team20-gate\vitest-b3i5-targeted.json——476/476/0 实测）

capture-inbox 10 例逐例（红→绿全数 PASSED——b3i5-parse-targeted.js 逐例清单实跑输出）：

| # | 例 | 结果 |
|---|---|---|
| it1 | buildCaptureEntry oracle：=== captureLine(now, text)（「- 09:05 记住这件事」实算值） | PASSED |
| it2 | trim 空 no-op 同源：null === captureLine 同口径 | PASSED |
| it3 | HH:mm 本地时区零填充：23:59 跨零点夹具 | PASSED |
| it4 | appendInboxLine oracle：=== appendCaptureLine（「body\n- 09:05 x」实算值） | PASSED |
| it5 | INBOX_TITLE 常量同源：=== 收件箱（绿守护休眠侧激活） | PASSED |
| it6 | 成功提交追加：write 注入 → ok=true + body + 幂等追加二次 | PASSED |
| it7 | 失败保输入：write 抛错 → ok=false + retained 原文 | PASSED |
| it8 | 失败-再成功序列：retained 二投入 body（零丢失链） | PASSED |
| it9 | 空文本保守面：trim 空 → ok=false + retained + 零落盘 | PASSED |
| it10 | 确定性：同输入两次深相等 + write 序列同构 | PASSED |

定向九族数字（逐文件全绿）：capture-inbox 10 / batch3-contract-guards 9（it8 PREFS_VERSION=3 绿守护持续）/ batch1-contract-guards 10 / ipc-contract 59（通用断言零触发——零新频道）/ shortcuts 131 / icon-governance 20（扫描区 = renderer only——main/ vendoring 面零碰撞预检兑现）/ tokens 13 / quick-capture 10（C44 族零回归）/ src/main/__tests__ 十件 214（backup-schedule-config 13 / backup-scheduler 24 / bulk-manager 31 / config-store 73 / mcp-command 5 / pdf-export 13 / process-tree 12 / siyuan-sync-manager 17 / video-fetcher 17 / window-bounds 9）。

**全量**：vitest-b3i5.json = 2116/2116/0（§0 表）；typecheck 自跑 = 0（施工前基线 1 → 建件消解）。

## §3 桌面推演记录（脚本 = Temp\expert-team20-gate\b3i5-desksim.js——批 3 先例族：iter-4 122/122、iter-3g 44/44）

四面 + 契约预演，**三轮收敛 84/84/0**：

- 第一轮 78/79：捕获 1 枚**镜像脚本自身期望值手书错**——32×32 杆行 2× 放大误写箭头头行形态（实算 = 14 点+4px+14 点）；镜像逻辑零错。修正 + 增补双行成对/箭头头行/托盘底行三枚断言。
- 第二轮 81/82：再捕获 1 枚期望值手书错——托盘底行 12px×2 = 24 个 # 误写 20 个；改**计数断言**防手书错（教训 §5⑦）。
- 第三轮 84/84/0 收敛。
- ① 提交状态机 17 例：成功清空+「已收集」+焦点保持 / 失败保输入+近场披露 / 空 no-op 零调用 / 失败-再成功序列 / 成功态再输入回落默认提示 / capture-inbox 三函数契约 10 例语义预演（oracle 等价 + 实算值 + write 注入面全数与测试契约同口径）。
- ② 窗口生命周期 9 例：首开 create / 可见→hide / 隐藏→show+focus / closed→null / 重开净态 / 陈旧 closed identity 守卫（旧窗回调不置空新引用）/ destroy 路径零持久化调用。
- ③ Tray 降级面 15 例：正常路径（base64 data URL 图标源/tooltip/click 处理器/菜单三项+分隔序）/ 主窗唤回三分支（在位 focus/最小化 restore+focus/不在位创建）/ 退出 = app.quit / 构造抛错降级（托盘零呈现 + 披露文案 + 快捷键兜底注册成功 + C44 入口零触碰）/ isRegistered 占用预检跳过 / register false 失败态零残留 / teardown 对称（unregister+destroy×2）。
- ④ 会话态边界 8 例：PREFS_VERSION=3 实读 / 开合路径零 bounds 写 / 草稿会话态关窗即弃 / base64 面 P0-1+紫粉零命中 / #0d9488 token 同源在册 / 16×16 网格算术（行数列数/箭头杆列 7/托盘底列 2-13/填充像素量）/ 32×32 双行成对放大算术。
- 图标资产自验（b3i5-icon-gen.js）：PNG 16×16 = 101B / 32×32 = 127B；签名/IHDR 宽高/IEND/CRC 全链四真 ×2 档。
- 纯度/纪律补充扫描（b3i5-purity-scan.js）**68/68/0**：P0-1+扩展区+紫粉+bounce 七文件零命中；css 增量块零 hex/rgb；capture-inbox 零 IO；tray-window 代码面零频道/零持久化/零锁触碰/零渲染层依赖（注释剥离口径——§5⑧）；index.ts 增量 14≤40 + 接线标记精确计数；App.tsx 钉死串 7 枚保留；constants 追加段形态；tray-icon base64 纯 ASCII + PNG 解码自验；8 测试文件 mtime 早于施工窗。

## §4 受控登记（零预期——纯收官轮）

**受控预期零枚兑现**：本轮零钉碰撞零停线。预检面逐项核验全数通过——icon-governance 20 绿（扫描区 = src/renderer only 实读确认：walkRendererSourceFiles 起点 rendererRoot——main/ vendoring 面结构性零碰撞；CaptureWindow.tsx 字符串面 P0-1/扩展区零命中）；batch3-guards it3 频道总数 89 绿（零新频道）；it4 AiStream 接线绿（index.ts 既有 broadcastAiStream 保留）；shortcuts.test App.tsx 钉死串 5 枚全保留（mode 分支为增量非改量）；video-task-indicator 钉死行逐字保留；tokens.test 13 绿（css 增量全 var token）；ipc-contract 59 绿（零新频道通用断言零触发）。反作弊五禁零违例：零删测试 import/零删测试/零弱化断言/零 any/零 tsconfig 弱化/零 skip。

## §5 教训面

1. **次级窗口上下文数据就绪（本轮最大裁定面）**：收集窗 = 独立渲染上下文——store.notes 初始为空，captureFragment 的 pickDailyNote(store.notes) 未命中即走 createNote 分支 → 收件箱已存在时首投**重复建收件箱**（幂等追加 EARS 破坏）。根因 = 复用 bundle 不等于复用主窗会话数据；方案 = App「hooks 全执行 + 渲染面分支」纪律——mode 分支置全部 hooks 之后，bootstrap（config/tags/refreshNotes）在收集窗上下文照跑 → store.notes 就绪 + data-theme 同源（DESIGN §5.2 明暗双底全适配零额外代码）+ 快捷键注册面单独门控（IS_CAPTURE_MODE return——任务书「独立窗口零主窗 shortcut-table 触达」）。桌面推演未覆盖此面（推演起于纯函数层）——施工前实读 store.ts:1137-1161 + App.tsx 挂载面捕获，属**建件前实读纪律**兑现（任务书 §1「动手前先读」）。
2. **零新频道硬约束下的披露面收敛**：任务书「主窗在位→状态栏披露」与零新频道（guards it3=89 钉死 + ipc-contract 通用断言）结构性冲突——8 推送频道皆强类型业务载荷；kb:changed 标记路径族（SUMMARY_FAIL_MARKER 先例）存在但 whenReady 内 tray 构造时渲染层未挂载（loadURL committed ≠ React 订阅就绪）必丢披露。收敛 = console.error 启动日志披露 + 批 3+ 议题登记（§6②）——EARS「降级路径+披露」仍兑现（降级路径 = 快捷键 + C44 Ctrl+J 双兜底，收集能力不中断）。
3. **任务书面 vs DESIGN 定稿面分歧收敛法**：菜单项数/窗口参数/Esc 语义/提交键位四处分歧一律「任务书 + system-design §5.2/§5.3 为准；DESIGN 定稿面独有语义（置顶/min 尺寸/任务栏可恢复/草稿 hide 保留/四项菜单）登记批 3+ 议题」——任务书明示 DESIGN 管辖面仅「尺寸微调/占位词族/披露文案」，逐项照办（占位词「想到什么，随手记下…」与失败文案词族同源兑现）。
4. **Electron 默认 placement ≠ 居中**：DESIGN「首次打开 = 屏幕居中」不可依赖默认行为（Windows CW_USEDEFAULT 级联）——显式 screen bounds 居中坐标（零持久化纪律不变）。
5. **门控增量零钉碰写法**：App.tsx 快捷键 effect 门控以「注释 + 单行 return」插入 effect 头部——ctx 对象钉死串（s.templateDialogOpen 等）与 video-task 逐字行零扰动，shortcuts/video-task-indicator 两族测试零编辑持续绿。
6. **测试面零编辑自验法**：git 不可用 → mtime 对比自验（8 测试文件 mtime < 施工窗 tray-window.ts mtime）+ 操作日志面声明双轨。
7. **桌面推演期望值手书错两枚（镜像逻辑零错）**：32×32 放大行期望值手书像素数错（24 个 # 误写 20；杆行误写头行形态）——推演脚本自身也是手书产物；修正法 = 计数断言（split+filter 数 #）替代字面串期望。推演纪律价值再证：**捕获的分歧全部在期望值面而非实现逻辑面**——实现语义三轮零改动收敛。
8. **扫描正则假命中 docblock 纪律文字**：纯度扫描 /ipcMain|prefs|requestSingleInstanceLock/ 命中 tray-window.ts 头注「零 ipcMain/零 prefs 持久化/锁面零触碰」纪律描述——修正 = 注释剥离口径（icon-governance stripCommentsAndRegexLiterals 同族简化版）后代码面扫描。**代码内写「零 X」纪律注释会命中扫 X 的正则**——扫描面与文档面须词法分离（批 2 词法剥离先例同谱）。

## §6 披露项

1. **tray vendoring 面**：仓库零图标资源（electron-builder.yml 实读）→ vendored PNG base64 双档常量（tray-icon.ts）；DESIGN §5.1「应用图标（既有构建资源）」口径与实读冲突——以 system-design §5.2 实读裁定为准；图形 = 自绘 teal 几何形（零第三方资产零许可面）；视觉质量走查 = rig 面登记（本轮不验——批 3 Phase 4 第二波）。
2. **降级披露收敛**：托盘/快捷键注册失败披露 = console.error 启动日志面（任务书「主窗在位→状态栏披露」在零新频道硬约束下不可达——§5② 根因）；状态栏一次性 info（DESIGN 文案表「系统托盘注册失败，全局收集不可用；应用内 Ctrl+J 快速收集仍可用」词族已备）= 批 3+ 议题登记（需频道或时序面设计——编排者授权通道）。
3. **两平面分立**：globalShortcut（系统级，C-18 锁定键位 CommandOrControl+Alt+J）与 shortcuts.ts/ShortcutsConfig（应用级 C23 体系）分立零触碰；isRegistered 冲突预检 + register 返回值双闸 + 系统级占用面诚实披露（注册失败 = 降级披露——Tray 主入口仍在）。
4. **零旁路裁定**：收集窗「打开主窗口」旁路 = 零——Tray 菜单「显示主窗口」承载主窗唤回（在位 focus/不在位重建——主进程原生面零 IPC），收集窗保持极简。
5. **菜单/参数/Esc/提交键位四处任务书面 vs DESIGN 分歧**：§5③ 收敛法登记——任务书三项菜单（打开收集窗/显示主窗口/退出 + 退出前分隔）为准（DESIGN 四项「快速收集/打开收件箱」= 批 3+ 议题）；窗口参数任务书面为准（skipTaskbar:true/resizable:false/无 alwaysOnTop——DESIGN 置顶/min 340×240/任务栏可恢复性 = 批 3+ 议题）；Esc = 关窗 destroy 弃草稿为准（DESIGN hide 保草稿 = 批 3+ 议题——§5.5 会话态边界诚实登记）；Enter = 提交为准 + Shift+Enter 换行施工裁定（DESIGN Ctrl+Enter/按钮面作废——零动作行零按钮极简面）。
6. **批 3+ 议题登记面**（本轮零范围扩张）：① 主窗关闭最小化到托盘常驻（§5.2 披露——托盘服务态 = 应用非前台态；window-all-closed 与收集窗并存交互后果：收集窗在位时主窗关闭不触发退出——应用经托盘常驻，用户经托盘「退出」收尾——既有退出链语义零改动）；② 全局快捷键自定义配置面；③ 收集窗位置/大小持久化；④ 收集窗笔记列表/历史面；⑤ 状态栏降级披露频道面；⑥ alwaysOnTop 置顶/min 尺寸/草稿 hide 保留/托盘四项菜单扩展。
7. **收集窗上下文边界诚实登记**：收集窗不订阅 kb:changed 推送（main 仅 send mainWindow——watcher 泵零新面纪律）；长驻隐藏窗 + 外部收件箱变更 = 陈旧列表边缘（首投 createNote 重复面）——典型会话（开→输入→Enter→关）由挂载 bootstrap 覆盖；mtime 乐观锁 + NotFound catch 保输入兜底（C44 同纪律）。
8. **Tray/快捷键运行时行为 = rig 走查面**：vitest node 环境零 Tray——capture-inbox 10 例 = 纯函数/逻辑面；Tray 注册/次级窗口/单实例锁/全局快捷键唤起 = 批 3 Phase 4 rig 第二波核验（capture-inbox.test 头注 §7 缺口登记口径承接）。
9. **C102 零新频道兑现**：提交路径 = store.captureFragment 既有直用（spec L108「C102（note:create 复用）」）；IPC 键集 89 不变；数据一致性 = watcher 既有泵零新面（收集窗写收件箱 → vault-watcher → kb:changed → 主窗 refreshNotes 自动回流）。

## §7 Cognee 沉淀

- 任务前 recall：命中 project-LocalKnowledgeBase 3 枚（C102 施工裁定要点/设计师定稿面/架构师零新频道三裁定）——纳入上下文指导施工。
- 任务后 remember：dataset=project-LocalKnowledgeBase（dataset_id 38e5c282-a8e5-5bb5-8fa8-43b8e4676d76），**data_id=209214fb-27a4-4e96-9474-9253d9b5cf74**（add: PipelineRunCompleted 926e6307-e3c8-4ee9-b536-8b4a6f0dca56；cognify: PipelineRunCompleted 0b22be7b-eed2-4dea-b9a1-9e63e4170dc8）。

## §8 回滚锚点声明

- **快照 = 唯一回滚锚点**：deliverables\expert-team-20\snapshots\b3-iter-5\（施工面 8 文件全镜像保留相对路径 + 本笔记；src==snap 8/8 字节级自验）。
- **git 不可用——严禁提交**（任务书 §11 红线；零 git 操作本轮如实声明）。
- 前锚链：b3-iter-4（iter-4 门禁快照）→ b3-iter-5（本轮）；回滚 = 以快照镜像覆盖施工面 8 文件（新件 4 枚删除 + 编辑件 4 枚还原）。
- 真实库 E:\tool\zsk\data（junction→工作区知识库数据，33.3GB）与 E:\tool\zsk 零触碰（测试面仅 fixtures 临时库；本轮零盘上夹具——write 全注入）。