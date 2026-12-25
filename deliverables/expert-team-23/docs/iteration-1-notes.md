# expert-team-23 · iter-1 迭代笔记（施工轮——v0.27.0 交互面工艺收敛 U01+U02）

> 日期：2026-12-25 ｜ 角色：前端（贾思敏）｜ 阶段：Phase 3 iter-1 施工轮（expert-team-23 第 6 轮）
> 性质：施工记录 + 门禁六路实跑值 + 漂移与披露登记 + advisory 登记 + 注入口径逐项对账——编排者机械核验面（不信自报：本文一切数字机械可溯）
> 工作窗口：2026-12-25 20:04:31（起点，快照前记录）→ 20:13（门禁六路完毕）；施工轮零 GUI 进程面（rig 三元组/五面走查 = QA 门禁轮承载）

## §1 施工记录（声称修改集 = 快照镜像 diff 对账面）

### 1.1 施工前快照（A 面——动手第一步）

六件复制至 `deliverables/expert-team-23/snapshots/iter-1/pre/`（wc 对账零漂移：OutlinePanel 106 / HistoryPanel 199 / StatusBar 113 / SearchBar 327 / TagBatchDialog 167 / global.css 5611——与派单锚点一致；快照 = 回滚锚点纪律）。

### 1.2 声称修改集（file:line 明细；diff 统计与 wc 增量逐项吻合）

| 件 | wc 前→后 | 改动面（施工前锚 → 施工后形态） |
|---|---|---|
| OutlinePanel.tsx | 106→123（+18/-1） | 承载面①：:89 span.outline-item-text 升格多行 span 三件套 role="button"/tabIndex={0}/onKeyDown（激活 = jumpTo(h.key) 与 div onClick 同函数）+ 注册注释 5 行；span 零 onClick（鼠标 div 冒泡/键盘 span 互斥）；div 本体 :83-88/折叠钮 :90-101/jumpTo 函数体 :58-69/stopPropagation :94 零触 |
| HistoryPanel.tsx | 199→210（+11/-0） | 承载面②：:141-145 行 div 本体三件套（激活 = void selectEntry(entry.file) 与 onClick :144 同函数）+ 注册注释 4 行；子元素三 span 零触；selectEntry :96-107/window.confirm :111/还原钮 :155-157/diff 钮 :159-165 零触 |
| StatusBar.tsx | 113→147（+34/-1） | 承载面③：span.status-link 本体三件套（激活 = store.set({ shortcutHelpOpen: true }) 与 onClick 同信号）+ 注册注释 5 行，onClick/title「查看键盘快捷键（? 键）」逐字零触；承载面④：video-task 文本包裹层 +1 inline span（className="status-video-task-text" 定稿名）三件套 + 注册注释 7 行，外层 :58 className「status-item status-video-task」+ onClick 两逐字钉串零触、取消钮 :60-70 原生语义零触（stopPropagation :65 逐字） |
| SearchBar.tsx | 327→333（+9/-3） | 站点①：:252 ×→`<Icon name="x" size="sm" />`（title「清除搜索」:246 逐字）；站点②：:314 ×→Icon x（title 模板 :311 逐字）；:4 头注「× 单独移除」→「单独移除按钮 Icon x——原 U+00D7 字符形 expert-team-23 iter-1 迁移退役」（注释词族同步——C110 治理站点先例同纪律）；两站点注册注释 |
| TagBatchDialog.tsx | 167→171（+5/-1） | 站点③：:140 ×→Icon x（aria-label 模板 :137 逐字）；Icon import 新增 1 行（原文件零 Icon import）；站点注册注释 4 行（vertical-align:middle 候选登记 = rig 对照面默认零施工） |
| global.css | 5611→5647（+36/-0） | 纯 EOF 追加（:5612 空行分隔 + 头注 1 行逐字模板 + 登记注释 14 行 + 站点①②居中三件套 2 规则（各注释 2 行 + 规则 5 行：display inline-flex/align-items/justify-content center））；head -5611 vs 快照 cmp IDENTICAL（上方全量零触——token 分区/暗色分区/边界标记/:2488 判别面全含） |
| batch7-contract-guards.test.ts | 新建 229 行 | it1-it3（台账 §2.1-§2.3 断言面零自改落码）+ 头注登记链（职责/红绿相位/碰撞面预登记/口径定义/DEF-1 声明/零重复钉声明——batch6 :1-46 体例）+ it4-it7 头注预登记（零 skip 零 todo） |

diff 统计（< > 合计）：OutlinePanel 19 / HistoryPanel 11 / StatusBar 38 / SearchBar 12 / TagBatchDialog 6 / global.css 纯增 36——与 wc 增量（17/11/34/6/4/36）逐项吻合（global.css head-5611 IDENTICAL 自证纯 EOF）。

### 1.3 进阶面登记零施工

roving tabindex/方向键/listbox/aria-pressed/aria-current = spec §3 非目标清单登记面（触发 = 独立 a11y 专项排期）；站点③ vertical-align:middle 候选 = rig 对照面默认零施工（design-advisory-4 同族）；:2488 漂移注释（▾/‣ 字符）= advisory-1 核准可选面默认零触（本轮实读复核 :2488-2509 判别面零触——head-5611 IDENTICAL 机械自证）。

## §2 门禁六路实跑值（2026-12-25 20:10-20:13 窗口）

1. **npm test**（PATH 前缀 /e/tool/node-v26/node-v26.15.1-win-x64）：**136 文件 / 2320 例全绿 exit 0**（Duration 10.87s）= 台账 §6 预期增量链 135+1/2317+3 精确对账；vitest JSON = `C:\Users\87110\AppData\Local\Temp\gate\vitest-iter1.json`（advisory-QA-6 口径——numTotalTests 2320 / numPassedTests 2320 / numFailedTests 0 / fileResults 136）。
2. **tsc**：npm run typecheck（tsc --noEmit -p tsconfig.json）**exit 0** 零类型错误。
3. **DEF-1 batch6 it10**：focused run batch6-contract-guards.test.ts **10/10 全绿**（it10 :199-209 断言 :208 openCount===closeCount 过——iter-1 追加分区注释 4 开 4 闭平衡）。
4. **P0 扫描 NEW=0**：emoji codePointAt 三区段（1F300-1F9FF/2600-26FF/2700-27BF）六件 pre/post 镜像全 [0,0,0] 零 delta + batch7 [0,0,0] + newTotal=0；--brand-gradient 5==5 同谱（紫粉渐变零触）；扫描脚本 = `Temp\et23-iter1-p0-scan.mjs`（仓外面）。
5. **受保护镜像 cmp**：mtime-in-window（≥20:04:31）src 全扫描 = **恰 7 文件**（声称修改集 6 件 + batch7 新建——受保护面零命中）；head -5611 global.css vs 快照 **IDENTICAL**；wc 对账 ItemList 784 / MarkdownEditor 550 / CommandPalette 245 / TabBar 121 / batch6 209（尾字节 0x3b 无尾换行冻结态）/ store.ts 2347 / tokens.test 278；守护钉族严格 it( 行首机械计数（grep -cE "^[[:space:]]*it\("）：shortcuts 131 / icon-governance 20 / virtual-list 16 / item-list-search 6 / item-list-lock-badge 4 / draft-guard 8 / kbd-hints 7 / tab-state 7 / bulk-pdf-plan 7（其 45 钉 = :57 toHaveLength(45) 在位复核）/ siyuan 五件 23+43+48+67+11=192。
6. **双根扫描**：find -L E:/tool/zsk mtime-in-window **0 命中** + data 联接（E:\tool\zsk\data → E:\workspace\笔记本知识库\知识库数据，cmd dir 实读 <JUNCTION>）find -L **0 命中**；条目数参考口径 zsk 树 327 / data 246（337 先例 = 往轮时点/口径差登记，见 §4 advisory-3）。

## §3 漂移与披露登记

- 派单锚点复核：五 TSX wc/行号锚/global.css EOF 尾字节 0a/token 计数 124-67/标记唯一性（':root {' 与 '[data-theme="dark"] {' 花括号形唯一）——**零漂移**；TagBatchDialog 锚 = 台账当日实读权威口径（:136/:137/:138/:133/:140——contract-design 一行偏移披露同口径，U+00D7 :140 两口径一致）。
- wc 口径登记：五 TSX 施工前 wc = Read 口径 wc+1 双口径同源非漂移（台账 :47 在册——TagBatchDialog 167 尾换行口径差同族）；施工后 wc = 123/210/147/333/171/5647/229（batch7 有尾换行）。
- 转义记法落地面：batch7 not.toContain 用 '\u00D7' 单反斜杠转义（台账 §2.2「转义记法书写防源文件字符混入」口径）——工具参数管线 \uXXXX 自动解码坑在册（§5 坑 1）；od -c 字节级核验单反斜杠在位 + batch7 文件 × 字形 = 0。
- 披露：承载面④包裹层 onKeyDown 冒泡拓扑观察 = §4 advisory-1（施工侧零自改权——按定稿面落码）。

## §4 Advisory 登记（零施工权面——归编排者/设计/QA 轮裁决）

1. **advisory-iter1-1（承载面④ keydown 冒泡观察）**：包裹层 span onKeyDown 为 React 合成冒泡面——取消钮（原生 button）持焦时按 Enter 会同时触发原生 click（取消）与冒泡至包裹层 handler（store.set videoSaverOpen），双触发风险理论上存在。DESIGN §1.2 称「零双触发 via stopPropagation 与 target 归属」——stopPropagation 为取消钮 onClick 面（click 事件通道），不拦 keydown 冒泡；target guard 备选案 DESIGN 已登记「不取」。施工侧按定稿面精确落码（包裹层三件套，零 target guard——零自改权），本观察供编排者/设计/rig 轮裁决（rig 键盘三元组 = 取消钮持焦 + Enter 组合实测面）。影响面评估：取消钮 disabled 切换面（cancelPending），双触发后果 = 取消点击与视频下载器开启并存——低概率低语义噪声，非功能损坏。
2. **advisory-iter1-2（站点③ vertical-align 候选）**：bulk-chip-remove 行盒基线候选 = rig 对照面（design-advisory-4 同族）——默认零施工已落码；rig 对照显漂移则后续轮承接。
3. **advisory-iter1-3（双根条目数口径）**：本轮实跑 zsk 树 327 / data 246 条目 vs 337 先例——mtime 零命中为门禁面，条目数为参考口径差登记（往轮时点/finder 口径差），零阻断。

## §5 注入口径施工侧落地逐项对账

- **advisory-A（token 计数口径锁定）**：it3 断言面 = 行首口径 :root 124 / 暗色 67——段切片边界 :root 段尾取「深色模式 token 覆盖分区」头注行（非暗色选择器——:258 破折号开头注释续行陷阱：吞该行致 125 漂移）；严格声明口径 121/66 差异面（注释续行 3+1 + 数字名 token 7 枚盲区）登记于 batch7 头注。
- **advisory-B（三站点属性形态不对称）**：①②仅 title / ③仅 aria-label——施工侧零代行（双全属性增补候选 = 设计裁定面），it2 按站点属性形态如实断言。
- **advisory-D（三站点限定）**：U+00D7 退役/扫描限 SearchBar :252/:314 + TagBatchDialog :140 三站点——MediaPlayer :233「{s}×」倍速记法零触（施工后实跑复核：SearchBar/TagBatchDialog × 字形 = 0，MediaPlayer 未触）；判别面（global.css :2505-2509 ‣ / diff-row +/- / search-chip-clear 文字钮）零触。
- **advisory-QA-6（§6 台账行追加 + JSON 实跑）**：vitest JSON 落 Temp\gate\vitest-iter1.json（绝对路径正斜杠——stray 教训在册）+ §6 行追加（append-only 新行，预留行零触）+ 机械扫描脚本落 Temp 仓外面（et23-iter1-p0-scan.mjs / et23-iter1-fix-escapes.mjs）。
- **OQ2 终裁（轨 1）**：三件套字面量面 role="button" + tabIndex={0} + onKeyDown——it1 轨 1 断言落地；轨 2 宽松锚 = 后备登记零施工（施工方零自改断言权——台账主面为权威）。
- **DEF-1 纪律**：追加分区注释零相邻星号-斜杠序列（4 开 4 闭平衡）+ 通配记法空格分隔 + it10 复跑全绿（门禁 3）。
- **rig 键盘三元组（advisory-5）**：= QA 走查轮面（Enter=rawKeyDown+char('\r')+keyUp / Space=rawKeyDown(' ')+keyUp）——施工轮零 GUI 进程面（本轮实跑：零 app/rig 进程启动，门禁全 CLI 静态面）。
- **反作弊五禁**：零测试删除/断言弱化（batch7 只增新建；batch1-6 冻结零触）；零 skip/xfail/.only/todo（调用形 grep 零命中——头注「零 skip 零 todo」为登记文本非调用）；零裸 any/零 @ts-*（grep 零命中）；期望值全溯源契约文档（124/67→contract-design §1.4；三件套→DESIGN §1.1；it4-it7→台账 §2.4-§2.7 预登记）；框架配置零触（vitest/tsconfig/package.json 零改动）。
- **版本面零触**：package.json version 0.26.1 未动（typecheck 输出自证 local-knowledge-base@0.26.1）——CHANGELOG/constants.ts 版本常量零触（迭代收尾序列写面——bump 0.26.1→0.27.0 归 QA 门控收尾序列）。
- **零 git 提交**：本轮零 git 写操作（源库纪律）。

## §6 踩坑登记（本轮新发现——Cognee 沉淀面）

1. **工具参数管线 \uXXXX 自动解码**：Write/Edit 参数内 '\u00D7'（单反斜杠）→ 落盘为 × 字形（假转义——源文件字符混入）；'\\u00D7' → 落盘双反斜杠（JS 语义 = 字面文本 "\u00D7" 非 × 字符 → not.toContain 假绿）。解法 = node 脚本 String.fromCharCode(92) 构造反斜杠字节级修复 + od -c 核验单反斜杠在位（Git Bash 无 perl——command not found 在册）。
2. **CSS token 计数段切片破折号续行陷阱**：:258 暗色头注注释续行「--surface 对比度…」匹配 /^\s*--/——naive 切片（:11 标记→暗色选择器）吞该行致 125≠124。解法 = 段尾边界取「深色模式 token 覆盖分区」头注行（:252）；it3 已落地 + 陷阱注册入测试头注。
3. **wc -l 不计无尾换行行**：五 TSX 施工前 = Read wc+1 双口径同源非漂移（台账 :47 在册同族）——快照/对账一律 wc -l 口径同源对照。

## §7 零触自证汇总

版本面（package.json/CHANGELOG/constants.ts）零触；git 零写；受保护十件零触（mtime 窗口扫描恰 7 文件 + wc 对账 + head-5611 cmp IDENTICAL 三路自证）；真实库 E:\tool\zsk + data 联接双根 find -L 零命中；token 分区 :12-250 / 暗色 :259-360 / 边界标记 :11/:361 零插入（it3 计数钉 124/67 自证）；:2488/:2505-2509 判别面零触；MediaPlayer 零触；batch1-6 守护件冻结（mtime 零命中 + batch6 10/10 绿）；GUI 进程零启动；npm 依赖零新增（runtime 9 红线——package.json 零触自证）。

> 声明完毕：iter-1 施工轮声称修改集/门禁六路实跑值/漂移披露/advisory 登记/注入口径对账如上；一切数字机械可溯（快照 diff/mtime 扫描/JSON 报告/od 字节核验四路承载）。

---

## §8 iter-1 QA rig 门禁轮走查记录（expert-team-23 第 6 轮 / 严过关）

> 追加节——前端 §1-§7 施工轮内容零触（append-only 纪律）。本轮性质 = iter-1 QA rig 门禁轮：五面走查（test-ledger §4.2 定稿口径）+ 行为等价判定 + 证据落盘。走查产物 = deliverables/expert-team-23/rig/iter-1/（shots 16 张 + verdict-data.json + scripts/ 八轮迭代）。

### §8.1 走查环境与进程纪律自证

- **rig 实例归属三证**：electron.exe（项目根 + 隔离 userData %TEMP%\kb-rig-et23-iter1 + CDP 9223 + --disable-gpu）启动；① 主窗口标题「本地知识库」（PowerShell base64-UTF16 读 MainWindowTitle 避 GBK 乱码）；② CDP marker window.__RIG_ET23__=et23-iter1-vN-〈pid〉；③ status-path = rig vault（kbRoot 隔离实证 = C:\Users\87110\AppData\Local\Temp\kb-rig-et23-iter1\vault）。
- **用户驻留实例豁免面**：LocalKnowledgeBase.exe 5 PID [6168, 2964, 20436, 15096, 24784] + 用户侧 spawn 28460（走查窗内观测）= 豁免登记；绝禁杀（taskkill /IM 禁 + 任何形式 kill 用户驻留 PID 禁）+ 绝禁向用户实例窗口注入（误操作用户真实库 = 事故面）。rig 实例以 electron.exe 镜像运行（归属无歧义）。
- **进程纪律**：PID-scoped 树杀（execFileSync taskkill /PID /T /F 参数数组——严禁 /IM）仅限 rig 自身树；收尾 electron.exe 残留 0 + 用户 PID 完好（userPreSetIntact 通过）+ FINAL_REMAINING=0。
- **种子夹具**：8 篇 UUID 笔记（crypto.randomUUID——vault.assertNoteId UUID_PATTERN 强校验面）+ 历史快照 3 枚（auto/manual/bulk 三源）；listAll:8 离线实证。
- **mock 载体**：回环 127.0.0.1:9321（testsrc2 真实 MP4 49.4MiB 自适应滴流 ~420s running 窗；零外网纪律）。
- **键盘三元组注入**：Enter = rawKeyDown(key=Enter, vk=13) + char(反斜杠 r) + keyUp；Space = rawKeyDown(key=空格字符) + keyUp（key 值非「Space」字符串——e.key 判定面字节对齐）；Tab = rawKeyDown + keyUp。单件合成事件 = 假阴性坑防再犯。
- **单进程整合走查**：Windows job-object 子进程回收（node 父退 → electron 子死）→ 单进程全程持有 + 后台任务维持。

### §8.2 承载面① 键盘三元组细格（12 布尔格 + 960/1280 双宽）——行为等价判定通过

四承载面 × (Tab-reach / Enter / Space) × 双宽，判定口径 = 行为等价（键盘激活与鼠标点击同信号）：

| 承载面 | 选择器 | 1280 Tab/Enter/Space | 960 Tab/Enter/Space |
| --- | --- | --- | --- |
| outline（大纲条目） | span.outline-item-text | 通过(1 压)/通过/通过 | 通过(1 压)/通过/通过 |
| history（历史条目） | div.history-item | 通过(2 压)/通过/通过 | 通过(46 压)/通过/通过 |
| statusLink（快捷键链接） | span.status-link | 通过(27 压)/通过/通过 | 通过(1 压)/通过/通过 |
| videoText（视频任务文本） | span.status-video-task-text | 通过(1 压)/通过/通过 | 通过(59 压)/通过/通过 |

- 鼠标等价（enterMouseEquivalence）：outline / history / statusLink / videoText 1280 档均通过（键盘 Enter 落达与鼠标点击同结果）。
- 行为实证样例：outline Enter 落达目标标题「第二节子节 索引结构」（topHeadingText 吻合）；history Enter 激活版本二预览（activeIndex 吻合 + previewText 含「版本二」）；Space 激活聚焦项 + 预览切换（activeIndex===focusIndex + 预览 !== Enter 态）。
- 960 顶栏窄态保存资源钮 unmounted → videoText 960 档经 palette（Ctrl+K）入口起任务（paletteEntry 登记）。

### §8.3 承载面② 焦点环 light/dark 双底截图 ×4 承载面——零新 CSS

- **环几何测量**（G5 受控——tabReach 键盘落达 :focus-visible 激活后测 computed + el.matches(':focus-visible') 实证）：四承载面均 outlineWidth 2px + outlineOffset 2px（= 4px 延展，吻合派单规格「2px+2px offset = 4px extension」）+ focusVisible 通过 + --accent teal（浅色 #0d9488 / 暗色 #2dd4bf）。
- **截图 8 张**：face2-ring-{outline,history,statuslink,videotask}-{light,dark}.png（shots 目录）。
- **主题受控根因（G3）**：系统偏好暗色（osPrefersDark:true）→ 应用启动即暗底；v4 初跑未显式切浅色致「light」截图实为暗底（误标根因）；v5/v6 setTheme() 显式控制（设置弹层 theme-mode 单选 0 浅 / 1 深 / 2 系统）+ dataTheme 实证登记。
- 零新 CSS：焦点环 = :focus-visible 全局规则自动承载（global.css iter-1 分区），承载面零新增样式。

### §8.4 承载面③ 字形三站点零残留——通过

- 交互面 U+00D7（乘号字形）计数 = 0（strip 注释后）：SearchBar.tsx / TagBatchDialog.tsx / OutlinePanel.tsx / HistoryPanel.tsx / StatusBar.tsx / TabBar.tsx 六文件 raw/stripped 全 0；threeSitesZero 通过。
- MediaPlayer.tsx :233「{s}×」倍速记法豁免（exemptCount 8——非交互关闭面，U+00D7 退役三站点限定口径外）。
- 五面目检 + face3 截图五张（search-clear / search-recent / search-chip / bulk-chip / tabbar-close）。

### §8.5 承载面④/⑤ 布局零漂移 + 鼠标流零回归——通过

- **契约值几何**（诚实登记：契约值测量面 ≠ 前后对比基线面——零基线口径如实登记）：
  - search-clear 22×22（site1 rect w22 h22 + display flex）吻合；
  - chip line-height 20px（site2 chipLineHeight 20px / chipRowLineHeight 22.4px）吻合；
  - 环延展 4px（2px outline + 2px offset）vs 承载面 gap——ringStatusLinkV5 barGap 14px（环不溢出 gap）；
  - history 行 rectsBefore/After 相同 [110,164]（layoutUnaffected 通过——零漂移）。
- **advisory-iter1-2 登记**（零自改权）：bulk-chip-remove vertical-align:baseline（tagChipBaseline：chipH 20 / removeTop 500 / iconTop 500 / iconH 16 / chipLineHeight 20px）——候选面登记，后续轮承接（design-advisory-4 同族）。
- **鼠标流零回归**：
  - title 词族逐字（constMatch 通过）：statusLink「查看键盘快捷键（? 键）」吻合；video 查看下载进度 / 取消当前下载任务 / 取消 三常量吻合（lib/video-task 单点）。
  - stopPropagation 评审（全通过）：videoOuterHotzone（热区 elementFromPoint 命中 status-item status-video-task + inOuter + 点击重开对话框）；cancelStopProp（取消钮点击 → 任务取消 + 对话框不重开，bool 通过）；collapseStopProp（大纲折叠钮点击 → viewer.scroll 不变，bool 通过）；outlinePaddingHotzone（条目 padding 热区点击 → 跳转 scrollAfter 大于 0，bool 通过）。

### §8.6 advisory-iter1-1 实测结论（取消钮持焦 + Enter 三元组）——双触发未实证

- **实测序列**：视频任务 running → 取消钮（button[title=取消当前下载任务]）聚焦 + Enter 三元组注入 → 观测取消与弹层是否并存。
- **实测值**：cancelFired = 通过（taskAlive 转 false + statusHasCancelled 通过）；dialogOpened = false（弹层未重开）；coexistence = false。
- **结论**：双触发未实证——仅取消触发。取消钮为包裹层 span.status-video-task 之子（status-video-task-text 之兄弟节点），包裹层 onKeyDown 不在其祖先链（DOM 拓扑实证）；注入实测（Enter 仅取消不重开弹层）与 DOM 拓扑双通道印证 stopPropagation 生效（取消钮 onClick e.stopPropagation 拦 click 冒泡面）。
- **分支归属**：走派单「未实证 → 登记实测结论」分支；施工侧零自改权（按定稿面落码正确——DESIGN §1.2「零双触发 via stopPropagation」实证成立）。

### §8.7 OBS-1 piggyback（palette 取消置顶点击路径可达性）——reached 通过

- 序列：置顶走查笔记 → 置顶钮激活（pinBtnActivated 通过）→ Ctrl+K palette（CDP + JS KeyboardEvent 双通道，paletteOpened 通过）→ 输入「取消置顶」→ paletteActionFound（取消置顶当前笔记动作命中）→ 执行 → stateAfterUnpin {pinnedBtn:false, unpinnedBtn:true}。
- **reached = 通过**：prd §8.1 降级面（palette 取消置顶点击路径）复测验证通过。

### §8.8 收尾值（机械可溯四路承载）

- **config SHA**（用户 C:/Users/87110/AppData/Roaming/local-knowledge-base/config.json）：v4/v5/v6 三轮前后一致 422c3e7be85af8555eb40d9140ec469e5b935d772d57a878a55f11237401308e——rig 零触用户配置（configMatchVsStart 通过）。
- **进程残留**：electron.exe 0（rig 树杀净）；LocalKnowledgeBase.exe = 用户 5 PID + 28460 完好（userPreSetIntact 通过）；FINAL_REMAINING = 0（开发残留口径）。
- **双根扫描**（mtime-in-window）：E:/tool/zsk 0 命中 + E:/workspace/笔记本知识库/知识库数据（data 联接目标内容面）0 命中 → zero-touch-pass；.kbmeta 缓存面豁免命中 1（知识库数据/.kbmeta/prefs.json——用户应用写入，豁免面登记口径）。
- **npm test**：136 Test Files / 2320 Tests passed（exit 0；v4/v5/v6 多轮复跑一致，Duration ~14-16s）。
- **源码零改动自证**：走查面只观察零新增施工（P0 三禁：禁 emoji 功能图标 / 禁紫粉渐变 / 禁 AI 模板味）；源码仓零写入（零 git；本记录为 deliverables 追加面）。

### §8.9 走查脚本根因修复链（rig 工程面——非产品缺陷，供后续轮复用）

走查历经 walk-A → v2 → v3 → v4 → v5 → v6 → v6r2 → v6r3 八轮迭代，根因修复链（全部 rig 工程面，产品源码零触）：
- RC1 UUID 种子：自定义 id 被 vault.assertNoteId UUID_PATTERN 拒 → listAll 静默归零「0 条笔记」；改 crypto.randomUUID。
- RC2 byText 父容器遮蔽：querySelectorAll 文档序，textContent 全等父 div 先于真按钮（解析钮点击未触发）；tagRank 排序（BUTTON/A 先）。
- RC3 computedOf 连字符：getComputedStyle(el).line-height 解析为减法 → ReferenceError；改括号记法。
- RC4 overlayOpen 泄漏：中断遗留 advancedFilterOpen 等 22 旗标拦截 Ctrl+K；阶段间 cleanState()。
- RC5 面板门控：面板关闭时常驻钮不入标题栏（ViewerEditor:1221 gate headings.length 大于 0 且 outlineOpen），藏于「展开更多操作」溢出菜单（buildOverflowGroups:775）；openPanel 溢出菜单路径。
- RC6 advisory 守卫：成功路径 R.advisory.iter11 赋值无 R.advisory 空对象守卫（仅 catch 有）→ TypeError；启动即全子对象守卫。
- G3 主题受控：系统暗底偏好致「light」截图误标；setTheme() 显式控制 + dataTheme 实证。
- G4 视频任务序列重排：暗底 videotask 截图在任务 running 窗内捕获（取消置后）免重启解析失败。
- v6 异步竞态：HistoryPanel useEffect(:87) IPC 异步加载快照，countOf 过早返 0 → focus([-1]) 抛 TypeError；waitFor 历史条目浮现门控。
- v6 面板已开跨阶段：前档打开的面板跨阶段持续开（toggle 变常驻隐藏钮不入溢出菜单）致 dark/960 档 openPanel 误判；already-open 前置检测。
- v6r2 断言修正：space-1280 硬编期望文本「版本三」误（面板 newest-first 排序——索引 2 实为版本一）改 activeIndex===focusIndex + 预览切换判等价；layoutUnaffected 比较式 slice(1) 对 slice(1) 修正。
- v6r3 ringShot 测量靶：盲取 querySelector[0] 而 tabReach 落达项未必 DOM 首项（暗底 history focusVisible 假阴性）；改测 document.activeElement（若匹配 sel）+ measuredIsFocused 实证。

### §8.10 诚实边界声明

- 不以「结构断言绿」冒充「UI 验证绿」：本节点径 = GUI 走查实测面（CDP 注入 + 截图 + computed 测量 + 行为等价判定），非静态结构断言。
- rig 工程缺陷披露（非产品面）：v4「light」截图暗底误标（G3 已修）；v6 初跑 space-1280 bool 假阴性 + layoutUnaffected 假阴性（断言缺陷，v6r2 已修）；v6 初跑 dark/960 history openPanel 误判（面板已开根因，v6r2 already-open 已修）；v6 暗底 history ringShot focusVisible 假阴性（测量靶 artifact，v6r3 已修）；verdict-data incremental-save 下 safeFace 成功路径不清错误键致 v6 初跑错误键残留（已清除 + 本记录披露）。
- 承载面④包裹层 onKeyDown 冒泡拓扑观察 = §4 advisory-iter1 施工轮登记面；本轮 rig 实测 = 双触发未实证（§8.6）——施工侧零自改权按定稿面落码正确。

> 声明完毕（rig 门禁轮）：五面走查 / 12 布尔格 + 双宽 / 焦点环四承载面 / 字形零残留 / 布局契约值 / 鼠标流 / advisory-iter1-1 / OBS-1 / 收尾值如上；一切数字机械可溯（verdict-data.json + shots 16 张 + 走查脚本八轮迭代根因链承载）。