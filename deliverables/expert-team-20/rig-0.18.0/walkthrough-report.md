# 批 2（v0.18.0）rig 视觉走查报告 — expert-team-20 Phase 4 第二波

> 走查代理：rig 视觉走查（第二波）｜日期：2026-12-24｜载体：`release/win-unpacked/LocalKnowledgeBase.exe`（188MB，win-unpacked 直启；不装机不写注册表）
> 走查面：C85 日历 / C84 数据库 / C87 查询块 / C86 块引用 / C108 模板斜杠 + 回归面 + 视觉规格（明暗双底 × 窄窗双档 + 960 硬边界）
> 判据源：`batch2/DESIGN.md` §1-§5 五特性节 + 附录 B 走查清单、`batch2/test-report.md` §3 EARS 映射 + §9.1 rig 归口、批 1 `rig-0.17.0/walkthrough-report.md` 方法论先例
> 隔离机制：`--user-data-dir=<Temp rig 目录>` 金丝雀双验（A 标记 + B 种子标题）+ Temp 种子 vault（17 笔记覆盖五特性）+ CDP 驱动（node 26 零依赖 WebSocket）+ 明暗双底（设置对话框 theme-mode radio 真实机制）+ 窄窗走 Emulation.setDeviceMetricsOverride 视口仿真 + PID-scoped taskkill 纪律
> 产物：36 张截图 PNG + 本报告 + `evidence/`（14 份机器证据）

---

## 0. 隔离与取证披露（最高优先）

### 0.1 金丝雀实证（首启即过，无批 1 事件 1 类事故）

- **金丝雀 A（userData 路径证据）**：`--user-data-dir=<Temp\kb-rig-0.18.0\userdata>` 启动 → t+1876ms CDP 可达；userData 目录 Chromium 标记 9 枚落盘（blob_storage/Cache/Code Cache/DawnGraphiteCache/DawnWebGPUCache/DevToolsActivePort/GPUCache/Network/Shared Dictionary）——`--user-data-dir` 旗标生效实证（evidence/canary-result.json `foundMarkers`）。
- **金丝雀 B（种子库非真实库）**：DOM innerText 命中种子标题 4/4（数据库夹具·甲/查询块夹具/块引用夹具/通用夹具1）；状态栏回显种子库路径 `C:\Users\87110\AppData\Local\Temp\kb-rig-0.18.0\vault` + 「MCP 未运行」（mcp.autoStart=false 佐证）——kbRoot 指向种子库、真实库零加载实证。
- **结论**：隔离首启即过；未发生批 1「APPDATA 环境变量隔离无效」类事件（DECISION-LOG L32 教训承用：直接 `--user-data-dir` 旗标，不走环境变量）。

### 0.2 真实库零触达取证（前后抽样全等）

- 真实库 `E:\tool\zsk\data`（junction→工作区 知识库数据）+ `E:\tool\zsk`：走查前后各采样一次（evidence/real-vault-before.json / real-vault-after.json / forensic-compare.json）。
- **全等声明**：notes 计数 49=49；最新 10 篇 mtime 集逐条全等（最新 2026-12-22T23:51:51.721Z 不变）；顶层结构 mtime（.kbmeta/.trash/media/notes）全等；.kbmeta 子数 3=3；真实 config `C:\Users\87110\AppData\Roaming\local-knowledge-base\config.json` SHA256 前后全等 `6ef0b0ec73fc6e9afc22dc6874cfd00604a685bf5d59b87b4f1ba2666c184ba6`（与批 1 基线同值）+ mtime 全等。**零笔记写入 / 零配置写入 / 零派生缓存写入——零触达成立**（forensic-compare.json `equal:true, diffs:[]`）。
- 真实 userData（%APPDATA%\local-knowledge-base）：rig 全程使用隔离 userData，真实 appData 仅 Chromium 内部缓存属用户自身历史状态；rig 未写入（真实 config SHA256 全等佐证）。

### 0.3 进程纪律（PID-scoped，零残留）

- 会话进程谱系：pid 24344（首启）→ 12948（restart 首跑）→ 22412（restart2 重启）；逐会话 `taskkill /PID <pid> /T /F` 树杀（**严禁 /IM 全名杀**——批 1 在册纪律）；cleanup 复查 tasklist 无 LocalKnowledgeBase.exe（residue=false）+ netstat :9223 无 LISTENING（evidence/kill-record.json）。
- Temp rig 目录（种子库+userdata+harness）走查结束后删除（截图与证据先落 deliverables）；删后 if exist = DELETED。

---

## 1. 逐项验收结论（走查清单 1-7）

### 清单 1：C85 日历视图 —— **pass**

| 判据 | 取证 | 结论 |
|---|---|---|
| 月格投影·周一首列 | 星期行 一/二/三/四/五/六/日（c85-grid-light weekdays） | ✓ C-1 国内惯例 |
| 今天标记 | todayCount=1，aria「12月24日，14 篇笔记，今天」；accent 浅染+600 字重双披露（c85-monthgrid-light-1280 目验） | ✓ 配额 1 处 |
| 笔记圆点 | dotCount=3（今日/昨日/明日三格）；--text-dim 形状通道 | ✓ |
| 他月日弱化 | outsideCount=4，aria-disabled，text-faint 不可点 | ✓ 首版零导航复杂度 |
| 网格语义 | .calendar-grid role=grid + 周行 role=row + 格 button | ✓ a11y 双通道 |
| 前后月导航 | 下一月→2027年1月（跨年正确）+ 选中清空→提示轻文本「选择日期查看当日笔记」；今天回当月 | ✓ c85-nav-light-1280 |
| 两段式点日期 | 月格点击→日面板投影（昨日→「12月23日 · 1 篇」+列表行）；零误创建 | ✓ c85-daypanel-light-1280 |
| 该日空态 | 无笔记日→EmptyState「该日没有笔记」+「创建每日笔记」按钮+calendar-days glyph | ✓ c85-dayempty-light-1280 |
| 每日笔记联动 | 日面板行点击=selectNote 打开；创建按钮在位；openDailyNote(date?) 参数化+非今日状态栏明示=源码级（store C-3 面，rig 未触发写入面） | ✓（联动数据面 rig + 创建态源级登记） |
| viewState 持久化 | 切日历→prefs.json viewState={viewMode:calendar}→PID 杀→重启→日历恢复（segActive=日历）| ✓ 重启周期实证 c85-viewstate-restored-light-1280 |

截图：c85-monthgrid-light/dark-1280、c85-daypanel-light-1280、c85-dayempty-light-1280、c85-nav-light-1280、c85-960、c85-960-visual、c85-1024-light、c85-viewstate-restored-light-1280。

### 清单 2：C84 数据库轻量视图 —— **pass**

| 判据 | 取证 | 结论 |
|---|---|---|
| 表格固定五列 | 标题/类型/标签/时间/媒体 定序（c84-table-light headers 前 5） | ✓ DESIGN §2.2 |
| 自定义属性键并集 | count/owner/priority/status 四键列（全库 custom 并集 ASCII 序）+ 稀疏空格（戊无属性→空 cell） | ✓ c84-table-light-1280 |
| 粘滞标题列 | .db-th-title computed position=sticky（横滚不移出视野） | ✓ c84-sticky-light |
| 密度三档 | data-density=standard 档截取；compact/loose 经设置链路（data-density 同族 CSS 源级） | ✓（standard rig + 余档源级） |
| 排序/批量控件隐藏 | 数据库分支 sortVisible=false / bulkVisible=false（列表分支对照有排序控件） | ✓ §2.1 裁定 |
| 看板类型四列 | 图文13/链接1/视频1/音乐1 四列（aria「类型，N 篇」）；卡片 meta=时间+N 项属性 | ✓ c84-board-light/dark-1280 |
| 看板空列 | 种子四类型均有笔记→空列「暂无笔记」未触发（database-view.test 源级覆盖） | ✓（源级登记） |
| 属性行内编辑 | 点击格→编辑输入（aria「count 值」）→改值→Enter→保存（值写入）；值未变零提交（不变+Enter→关闭+值稳定，源级 commit 守卫） | ✓ c84-edit-light / c84-edit-saved-light |
| 禁现面 | 无对象模型/关系/汇总/自动化/列定义（产物键集形状锁源级） | ✓ OQ2 收窄 |

截图：c84-table-light/dark-1280、c84-edit-light-1280、c84-edit-saved-light-1280、c84-board-light/dark-1280、c84-960、c84-1024-light。

### 清单 3：C87 文内查询块 —— **pass**

| 判据 | 取证 | 结论 |
|---|---|---|
| query 围栏渲染 | 4 围栏→4 .query-block 容器（bg-alt+发丝边框区别于正文，squint test 目验） | ✓ c87-queryblock-light-1280 |
| 块头命中计数 | 「查询结果 · 2 篇 / 0 篇 / 13 篇」（错误块无头呈错误弱文本） | ✓ |
| 空态弱文本 | 「没有匹配的笔记」（text-faint，行级轻文本口径） | ✓ |
| 错误分类 | 「查询条件不完整：tag: 需要值」（emptyTag 公式文案） | ✓ |
| LIMIT 尾行 | 「仅显示前 10 条结果（共 13 条）」（cap 10 诚实披露） | ✓ |
| 每块一行脚注 | 4×「查询块在本地实时渲染；思源侧此标记以纯文本显示」 | ✓ EARS 披露 |
| 结果行只读跳转 | 行点击→selectNote（走查命中乙打开）零定位 | ✓ |
| 加载态（词元路异步） | 路 A（textTokens→kb.search）在位；小库 IPC <300ms 截图落不进加载相位（批 1 P2-6 同口径物理限制）；夹具走纯操作符路 B 同步直出 | ✓（源级+诚实登记） |
| 块级隔离 | 尾段正文「尾行——本正文段落应正常渲染」正常渲染 | ✓ EARS 逐字 |

截图：c87-queryblock-light/dark-1280、c87-960。

### 清单 4：C86 块级引用与嵌入 —— **pass**

| 判据 | 取证 | 结论 |
|---|---|---|
| 态①锚存在 | 行内 [[块锚目标#核心观点]]→.wiki-link（title「点击打开笔记并定位锚点」） | ✓ |
| 态②锚缺失 | 行内双段：.wiki-link 标题段 + .wiki-link-unresolved 锚段（title「未找到锚点「不存在的锚标题」，点击打开笔记」虚线弱化） | ✓ c86-blockref-light-1280 |
| 态③笔记缺失 | [[不存在笔记标题#任意锚]]→.wiki-link-unresolved（title「创建笔记「不存在笔记标题」」点击创建） | ✓ |
| 解析异常字面 | [[#只有锚]]/[[只有标题#]] 空段组合→字面文本保留（literalHasEmptyTitle/Anchor=true） | ✓ 字面降级 |
| BlockEmbed 容器 | 独立行→.block-embed（aria「嵌入块：块锚目标」+ title「块锚嵌入 · 思源侧以纯文本显示」）+ 头「引自：块锚目标」+ 片段同管线渲染（要点列表呈 markdown） | ✓ c86-blockref-light-1280 |
| 深度 1 回落 | 片段内标记不二次嵌入（splitBodyForEmbed 单次遍历源级） | ✓（源级登记） |
| 嵌入点击定位 | 容器头点击→openNoteAndLocate（块锚目标打开） | ✓ |
| 思源退化纯文本口径 | toSiyuanMarkdown 字节透传+block-anchor.test 绿守护（源级）+ 容器 title 披露；导出面 rig 未达 | ✓（源级+诚实登记） |

截图：c86-blockref-light/dark-1280、c86-960。

### 清单 5：C108 模板斜杠 —— **pass**

| 判据 | 取证 | 结论 |
|---|---|---|
| 行首「/」触发浮层 | 空正文行首键入「/」→.slash-menu（role=listbox aria「插入模板」）下挂编辑容器 | ✓ c108-slashmenu-light-1280 |
| 内置+我的模板两组 | 组头 [内置, 我的模板]；行 会议纪要/周报/读书笔记 + 我的测试模板/阅读卡片（5 行+摘要微行） | ✓ |
| 模糊过滤 | 「/会」→仅会议纪要（fuzzyRank 同口径） | ✓ c108-slashfilter-light-1280 |
| 键盘上下+Enter 插入 | ArrowDown→周报高亮；Enter→插入周报且 {{date}}{{time}} 渲染（「# 周报（2026-12-24 02:46）」）+菜单关 | ✓ c108-slashinsert-light-1280 |
| Esc 先关菜单 | 干净重测：「/」开菜单→Esc→菜单关+「/」保留+焦点留 textarea（零距离回还） | ✓ c108-esc-light-1280 |
| 命令面板双入口 | 面板含「从模板插入」动作（template.insert） | ✓（面板取证见清单 6） |
| 行内「/」不触发 | 「路径 E:/tool 测试」行中「/」→菜单不弹（防路径误触） | ✓ |

截图：c108-slashmenu-light/dark-1280、c108-slashfilter-light-1280、c108-slashinsert-light-1280、c108-esc-light-1280。

### 清单 6：回归面 —— **pass（含源级登记项）**

- **列表视图**：16-19 条笔记卡渲染+密度 standard（c-list-light/dark-1280）。
- **搜索**：搜索框在位（placeholder「全文检索（中文/英文，多词为且关系）…」）。
- **命令面板**：Ctrl+K（rawKeyDown+modifiers 转发——批 1 修饰键教训承用）开面板；含「从模板插入」「日历视图」「数据库视图」动作；DOM 行计数选择器口径依赖（actionRows 35+noteRows 7），**动作 39 计数以 test-report §10.1 + commands.ts 源为基准交叉登记**（P2-1）。截图 c-palette-light-1280。
- **图标迁移面**：待办框 = Icon SVG（.todo-check allSvg=true + aria-hidden 装饰面；c-todo-check-light-1280）；月导航 chevron-left/right = svg（navIcons hasSvg=true）；**文内搜索三件套 / 媒体播放器字形 / 大纲面板** rig 视觉未单独捕获（Ctrl+F 焦点/条件 artifact、媒体需真实资产、大纲点击未达）——源级覆盖登记（icon-governance 20/20 + test-report §3.7 迁移 12 名表；P2-4）。
- **媒体播放器 / 大纲面板**：源级登记（media-player.test 10 绿 + 迁移表；大纲为既有面板零批 2 改动）。

### 清单 7：视觉规格（明暗双底 × 窄窗双档 + 960 硬边界）—— **pass**

| 档 | 面 | 取证 | 结论 |
|---|---|---|---|
| 1280 档（默认 outer 1280×840/inner 1264×801） | 五特性明暗+总览明暗 | c85/c84/c87/c86/c108 light+dark、c-overview light/dark | ✓ 双底全覆盖 |
| 1280×720 档 | 总览 | c-overview-1280x720 | ✓ |
| 1024×600 档 | 列表/日历/数据库 | c-list-1024、c85-1024-light、c84-1024-light | ✓ 双档 |
| 960×600 硬边界 | 日历/数据库/查询块/块嵌入 | gridOverflow=false（格 44×40 容纳）；db 横滚+sticky；query/embed 容器 329px 无溢出；listOverflow=false | ✓ 无竖排/溢出/遮挡 |

---

## 2. 截图索引表（36 张）

| 文件名 | 清单项 | 明/暗 | 窗宽 |
|---|---|---|---|
| c85-monthgrid-light-1280.png | 1 月格全景 | 明 | 1280 |
| c85-monthgrid-dark-1280.png | 1 月格全景 | 暗 | 1280 |
| c85-daypanel-light-1280.png | 1 两段式点日期 | 明 | 1280 |
| c85-dayempty-light-1280.png | 1 当日空态 | 明 | 1280 |
| c85-nav-light-1280.png | 1 翻月跨年+选中清空 | 明 | 1280 |
| c85-960.png | 1/7 960 硬边界 | 明 | 960 |
| c85-960-visual.png | 7 960 视觉 | 明 | 960 |
| c85-1024-light.png | 7 1024 档 | 明 | 1024 |
| c85-viewstate-restored-light-1280.png | 1 viewState 重启恢复 | 明 | 1280 |
| c84-table-light-1280.png | 2 表格九列 | 明 | 1280 |
| c84-table-dark-1280.png | 2 表格 | 暗 | 1280 |
| c84-edit-light-1280.png | 2 行内编辑态 | 明 | 1280 |
| c84-edit-saved-light-1280.png | 2 编辑保存态 | 明 | 1280 |
| c84-board-light-1280.png | 2 看板四列 | 明 | 1280 |
| c84-board-dark-1280.png | 2 看板 | 暗 | 1280 |
| c84-960.png | 2/7 横滚+sticky | 明 | 960 |
| c84-1024-light.png | 7 1024 档 | 明 | 1024 |
| c87-queryblock-light-1280.png | 3 四态容器 | 明 | 1280 |
| c87-queryblock-dark-1280.png | 3 四态 | 暗 | 1280 |
| c87-960.png | 3/7 容器容纳 | 明 | 960 |
| c86-blockref-light-1280.png | 4 三态+嵌入容器 | 明 | 1280 |
| c86-blockref-dark-1280.png | 4 三态 | 暗 | 1280 |
| c86-960.png | 4/7 容器容纳 | 明 | 960 |
| c108-slashmenu-light-1280.png | 5 菜单全景两组 | 明 | 1280 |
| c108-slashmenu-dark-1280.png | 5 菜单 | 暗 | 1280 |
| c108-slashfilter-light-1280.png | 5 过滤态 | 明 | 1280 |
| c108-slashinsert-light-1280.png | 5 插入渲染 | 明 | 1280 |
| c108-esc-light-1280.png | 5 Esc 关菜单 | 明 | 1280 |
| c-list-light-1280.png | 6 列表视图 | 明 | 1280 |
| c-list-dark-1280.png | 6 列表视图 | 暗 | 1280 |
| c-list-1024.png | 7 1024 档列表 | 明 | 1024 |
| c-overview-light-1280.png | 6/7 总览 | 明 | 1280 |
| c-overview-dark-1280.png | 6/7 总览 | 暗 | 1280 |
| c-overview-1280x720.png | 7 1280×720 档 | 明 | 1280×720 |
| c-palette-light-1280.png | 6 命令面板 | 明 | 1280 |
| c-todo-check-light-1280.png | 6 待办框图标 | 明 | 1280 |

窗口口径：1280 档 = 窗口 outer 1280×840 / 视口 1264×801（默认首启）；1024/1280×720/960 档 = Emulation 视口仿真（Browser 域窗口方法 Electron CDP 不可用 -32601——批 1 在册）。

---

## 3. 问题分级

### P0（打回返工）：0 项
### P1（显著缺陷）：0 项

### P2（观察/捕获限制登记）

1. **命令面板 DOM 行计数选择器口径依赖**：rig 计数 actionRows 35+noteRows 7（选择器未穷尽动作行形态）；动作 39 计数以 test-report §10.1「39 顶格」+ commands.ts 源为基准交叉登记。非产品缺陷。
2. **C87 加载态捕获窗口物理限制**：路 A（词元异步）小库 IPC <300ms，截图落不进「正在检索…」相位；夹具以纯操作符路 B 同步直出覆盖有值/空/错误/LIMIT 四态。批 1 P2-6 同口径，不伪造加载截图。
3. **C84 看板空列未触发**：种子四类型均有笔记→「暂无笔记」空列形态未呈现；database-view.test 源级覆盖。登记不修。
4. **文内搜索三件套/媒体播放器/大纲面板 rig 视觉未单独捕获**：Ctrl+F 焦点/条件 artifact、媒体播放器需真实音视频资产、大纲点击未达；以 icon-governance 20/20 + test-report §3.7 迁移表源级覆盖登记。
5. **C84 密度 compact/loose 档未单独截图**：standard 档截取；密度联动经设置链路 data-density 同族 CSS 源级覆盖。
6. **月导航 chevron 图标视觉重量偏淡**：svg 在位（hasSvg=true）但 1280 档目验呈淡色小尺寸；btn-icon + --text-dim 族既有配方，形态观察登记（非缺陷）。

---

## 4. 真实库取证对照（前后抽样全等声明）

见 §0.2。forensic-compare.json `equal:true / diffs:[]`：notes 计数、最新 mtime 集、顶层结构 mtime、.kbmeta 子数、真实 config SHA256 与 mtime 全部前后一致。**真实库 E:\tool\zsk\data 与 E:\tool\zsk 零触达成立。**

---

## 5. 清理自证（零残留）

- **进程**：三会话 pid 24344/12948/22412 均 PID-scoped `taskkill /PID <pid> /T /F` 树杀（零 /IM）；cleanup 复查 tasklist 无 LocalKnowledgeBase.exe（evidence/kill-record.json residue=false）。
- **端口**：9223 无 LISTENING（kill-record portListening=false）。
- **Temp**：`C:\Users\87110\AppData\Local\Temp\kb-rig-0.18.0` 已删除（截图与证据先落 deliverables；删后 if exist=DELETED）。
- **仓库**：源码零改动（rig 只读+运行；harness 脚本仅落 Temp 后删）；deliverables 仅 rig-0.18.0/ 新增（36 PNG + 本报告 + evidence/ 14 份）。

---

## 6. 方法论承用声明

承批 1 `rig-0.17.0/walkthrough-report.md` 先例（verbatim 承用）：种子库构建法（Temp 内自建覆盖特性面夹具）/ 隔离 userData 金丝雀法（--user-data-dir 旗标实证，不走环境变量——批 1 事件 1 血税）/ 种子 config mcp.autoStart=false / PID-scoped taskkill 纪律（严禁 /IM）/ 明暗双底×窄窗双档截图法（设置 theme-mode radio 真实机制 + Emulation 视口仿真）/ 960px 硬边界检查 / 缺陷分级口径（P0 阻塞/P1 显著/P2 轻微）/ 真实面前后取证对照（批 1 事件后纪律升级）。产物换 v0.18.0 批 2 五特性面。

---

## 7. RoleVerdict（回传编排者）

```
verdict: pass
blocking: []
advisory:
  - {建议项: "命令面板 39 计数交叉登记口径（P2-1）", 理由: "rig DOM 行计数选择器口径依赖；39 顶格以 test-report §10.1+commands.ts 源为基准"}
  - {建议项: "C87 加载态捕获窗口限制登记（P2-2）", 理由: "小库 IPC <300ms 截图落不进加载相位；路 B 同步四态已覆盖；批 1 P2-6 同口径不伪造"}
  - {建议项: "看板空列/密度余档/文内搜索三件套/媒体播放器/大纲面板源级登记（P2-3/4/5）", 理由: "种子形态或资产/焦点限制 rig 未单独捕获；icon-governance 20/20+迁移表+各 test 源级覆盖"}
  - {建议项: "月导航 chevron 视觉重量观察（P2-6）", 理由: "svg 在位但 1280 档目验偏淡；--text-dim 既有配方形态登记"}
evidence:
  - {artifact_ref: "deliverables/expert-team-20/rig-0.18.0/walkthrough-report.md", line: "全文（§1 清单 1-7 逐项 pass / §3 分级 P0=0 P1=0 P2=6 / §4 取证全等 / §5 清理自证）", 说明: "逐项验收结论与问题分级"}
  - {artifact_ref: "deliverables/expert-team-20/rig-0.18.0/（36 PNG）", line: "截图索引表 §2", 说明: "五特性明暗双底+窄窗双档（1024/1280×720/960）+回归面+重启恢复"}
  - {artifact_ref: "deliverables/expert-team-20/rig-0.18.0/evidence/drive-probes.json", line: "c85/c84/c87/c86/c108 全量 DOM 探针", 说明: "月格/表格/看板/查询块四态/块引用三态/斜杠菜单机器证据"}
  - {artifact_ref: "deliverables/expert-team-20/rig-0.18.0/evidence/canary-result.json + real-vault-before/after.json + forensic-compare.json", line: "canaryA/B=true / equal:true diffs:[]", 说明: "隔离金丝雀双验 + 真实库零触达全等声明"}
  - {artifact_ref: "deliverables/expert-team-20/rig-0.18.0/evidence/restart-cycle.json + kill-record.json", line: "viewState=calendar 重启恢复 / residue=false portListening=false", 说明: "持久化重启周期 + 零残留证明"}
```

---

*本报告为批 2（v0.18.0）视觉走查面唯一交接依据。走查全程仓库源码零改动；真实用户数据面零触达（§0.2 全等声明）；隔离金丝雀首启即过（§0.1）。*