# QA 质量报告 — LocalKnowledgeBase UI 迭代升级专项 v0.26.0（expert-team-22 Phase 4 QA 质量轮）

> 角色：QA「严过关」（测试工程师，MVP 开发专家团）｜ 日期：2026-12-25
> 仓库：`E:\workspace\商城\knowledge-base`（测试对象 v0.26.0 成品：setup 85,165,619 B / portable 84,942,234 B / latest.yml sha512 在册三件互证）
> 性质：**Phase 4 QA 质量轮 = 只读实测**——源码零改动（17 文件追踪哈希收尾复验全等）；发现问题走诊断式打回清单（本轮 blocking = 1 项，详见第 8 节 DEF-1）
> 权威依据：spec.md 第 9 章 EARS / test-ledger.md 五迭代全链 / 五份 ITERATION-NOTES.md / DESIGN.md（expert-team-22）/ audit-iter5.md / 01-standards 知识库（test-integrity-anti-gaming / generated-code-failure-modes / production-readiness-scorecard）
> 口径铁律：**一切计数以当轮独立实跑为准**——vitest JSON reporter 独立复跑 + tsc 独立重跑 + 机械扫描脚本 + rig 双轨（CDP 脚本轨 + GUI 截图轨）全落 Temp 仓外面
> Cognee 避坑检索：开工前主题召回 + 避坑专项双查（命中：CDP rig 九教训 / WCAG sRGB 线性化公式自检锚点 / Git Bash GBK 显示层假象 / wc -l 无尾换行坑 / ugrep 转义坑 / asar 头解析布局）

---

## 0. 总览（verdict 与质量指标）

**verdict = fail（诊断式打回）**——blocking 1 项（DEF-1：--icon-size-sm 运行时坍缩，16 处 sm 图标 0 乘 0 像素）；P0 绝对规则面全零；其余七步全绿。打回理由与修复路径见第 8 节。

| 指标 | 值 | 目标 | 判定 |
|------|-----|------|------|
| 冒烟测试（win-unpacked 直启金丝雀，隔离 userData） | 通过（三轮冷启动均 CDP 就绪，标题「本地知识库」命中） | 通过 | 通过 |
| 功能测试 + 回归测试 | vitest 135 文件 / 2316 例 / 0 败；tsc --noEmit exit 0（独立复跑） | 0 败 0 错 | 通过 |
| 测试完整性反作弊门 | 通过（五类机械核验 fails 空集，详见第 1 节） | 通过 | 通过 |
| P0 绝对规则扫描 | emoji 区段产品 UI 面 0 / 紫粉渐变面 0 / AI 模板味词表 src 面 0（全量非增量） | 0 | 通过 |
| **blocking 缺陷** | **1 项（DEF-1 icon-sm 坍缩——潜伏缺陷非本轮引入，但存在于 v0.26.0 成品）** | 0 | **未归零** |
| 回归率 | 0（台账全链 135 文件 / 2316 例零绿转红；17 守护族钉零漂移） | 0 | 通过 |
| typecheck | exit 0 零诊断（独立重跑） | 0 错 | 通过 |
| rig 双轨实测 | 亮色 13 步 + 补测两轮 + 重启相位 + 暗色 N0-N6 + dark2/3/4 + T-step 全锚闭合；GUI 轨亮 22 + 暗 16 截图 | 零单测冒充实测 | 通过（含 DEF-1 实锤） |
| 生产就绪总档 | Bronze（七维最低档；目标 Silver 未达——短板四维披露见第 6 节） | Silver | 未达 |
| 返工次数 | 0 轮施工返工（rig 侧伪影复测三轮登记不静默，见第 8 节偏差面） | 不超过 3 | 通过 |

**上线建议**：**不放行（诊断式打回）**。DEF-1 为一行级修复（注释改写避开提前闭合序列）+ 复跑验证即可归零；归零后其余七步证据链已全绿，可直提复验轮。临界两枚对比度豁免裁定面（编排者代理裁定、待用户复核否决面）维持不改——QA 实测值与在册值逐位吻合无矛盾（第 5 节）。

---

## 1. 测试完整性反作弊门（五类机械核验）

执行方式：独立机械扫描脚本（Temp 仓外 `qa-gate-scan.mjs` + 日志落盘）+ 快照镜像字节对账 + 源码锚点实读。**仓库非 git——以「文件清单 + 计数台账 + mtime 自证 + 镜像 cmp」替代 diff**（先例口径承用）。结果 fails 空集。

| 序号 | 检测项 | 结果 | 当轮实测详情 |
|---|---|---|---|
| 1 | 零删测试 | 通过 | 测试文件 135 = 基线在册；it( 行首计数与 vitest 官方 numTotalTests 2316 精确闭合（唯一合法差异 = url-sanitize it.each 表驱动展开 +21，夹具实读 21 条形态合法）；受保护基线族计数钉抽验全中：shortcuts 131 / palette 45 / overlayOpen 22 / icon-governance 20 / tokens 13 等 17 族零漂移 |
| 2 | 零断言弱化 | 通过 | it9 落码字节 vs test-ledger 6.3 节草案逐字抽验吻合；expect( 计数只增不减；镜像 cmp：受保护件 IDENTICAL、计划触碰面 DIFF 恰合台账声明 |
| 3 | 零裸 any | 通过 | 机械扫描 0 命中（tsconfig strict 面 + tsc exit 0 双证） |
| 4 | 零配置弱化 | 通过 | vitest/tsconfig 配置面哈希与 mtime 自证零触（扫描日志 G 节落盘） |
| 5 | 零 skip 静音 | 通过 | skip/only/todo/xfail 全测试文件 0 命中；vitest 官方 numPendingTests 0 / numTodoTests 0 |
| 附 | global.css append-only | 通过 | 5355 行基线至 5611 行（+256 行纯追加，前 5355 行字节零改动——镜像 cmp 双证） |

---

## 2. 冒烟测试（金丝雀直启）

- **启动面**：release/win-unpacked 直启（不装机不写注册表）；旗标 `--user-data-dir` 隔离 + `--remote-debugging-port=9333` + 防遮挡双旗标。三轮冷启动（PID 5148 / 23508 / 23348）均 CDP 就绪（最快 569 毫秒）；窗口标题「本地知识库」命中（PS 转 UTF-8 文件中转后 node utf8 读权威——GBK 显示层假象坑规避）。
- **版本面**：asar 内 version 0.26.0 实读命中；index.html 引用 assets/index-Del1E_S0.css（offset 1302 / size 183,360 B，与源 global.css 字节全等——asar 头解析布局实测修正：数据基址 = 8 + headerPickleSize）。
- **配置零触三要素**：真实配置 `%APPDATA%\local-knowledge-base\config.json` SHA256 = 78ffffc99d7123249be96074a1b64c74f6f5429a1d0a675f7d9d3ead0cd906cd / 816 B——启动前、二次冷启动后、teardown 终值三次取证全等（方法 = node createHash 字节口径）。
- **产物互证**：mcp bin.js 1,119,968 B / app.asar 24,144,201 B 与在册全等；setup / portable / latest.yml 三件哈希在册互证（任务书派发值逐字对照）。

---

## 3. 功能测试 + 回归测试（独立复跑）

- vitest 全量：PATH 注入 Node 26 后独立复跑——**135 文件 / 2316 例 / 0 败**（JSON reporter 落盘 vitest-full.json + vitest-run.log）。
- tsc --noEmit：**exit 0** 零诊断（tsc.log 落盘）。
- 与批末基线（test-ledger 2316 例口径）精确一致——回归率 0。

---

## 4. 失效模式核对（六类口径——generated-code-failure-modes.md）

| 失效模式 | 当轮核对结果 | 判定 |
|---|---|---|
| Happy-path / 错误处理偏差 | 空态族全在位（viewer 空 / palette 空 / weekly 空 / 零标签退化整条隐藏）；锁定笔记编辑拦截链在位；状态栏消息族 5 秒自清在位 | 未命中 |
| **沉默逻辑错误（最致命）** | **命中——DEF-1**：--icon-size-sm 声明源文本在位、构建在位、测试绿、运行时 CSSOM 独缺该 token（编译通过跑得动结果错）。五探针根因链闭环见第 8 节 | **命中（blocking）** |
| 幻觉依赖 / 接口 | tsc exit 0 + vitest 全绿 + asar 构建完整；QA rig 零新增依赖（Node 26 内置 WebSocket） | 未命中 |
| 缺失系统上下文 | 隔离面自证：userData 隔离生效（真实配置三次全等）；双根零触（第 9 节）；AI 密钥面零触（safeStorage 专档） | 未命中 |
| 性能无考量 | 本轮范围未做热点压测（UI 迭代轮口径）；万级库 O(n) useMemo 单点设计在册——无 contrary 证据亦无 Silver 证据，披露登记 | 未测披露 |
| 静默缺失 import / 未用结果 | tsc 静态门 exit 0 承载 | 未命中 |

---

## 5. rig 双轨实测（脚本轨 + GUI 轨——零单测冒充实测纪律）

### 5.1 脚本轨亮色相位（13 步 + 补测两轮 + 重启相位，全锚）

- **对比度 GUI 实测**（WCAG sRGB 线性化复算，阈值 0.03928）：五枚徽标 = 4.9106 / 4.4481 / 4.59 / 5.1687 / 4.155；临界两枚 fg/bg hex 与在册逐字吻合（badge-video #b45309 乘 #fdf0d5、badge-lock #667085 乘 #e7ebf0）——实测与复算无矛盾，豁免裁定面维持不改（用户复核否决面披露）。公式自检锚点全过：白黑 21.0 / 灰乘白 3.9494 / 灰乘黑 5.3172 / 灰 Y 0.215861；负控制同色 = 1.0（防空断言）。
- **容量算式复核（iter-3）**：btnSumW 272 / rowW 296 单行成立；960 最态 352 / 340 折两行 = DESIGN 估算下限精确命中（yLevels 1 与 2 双态实读）。
- **TabBar 溢出（iter-4）**：scrollW 717 / clientW 340 溢出态；尾钮视框内布尔 true；stuck 位 inset 实测 20 = 20 零跳变（.tab-bar padding 0 10px 口径闭合）；412 大于 320 溢出起点判读复核（实测 424 大于 297 同结论）。
- **溢出容器（iter-3）**：z45 fixed 同阶；15 枚 item text+title verbatim 逐条对照全 match；Esc 关闭 + 焦点回还（activeElement 回更多钮）+ toggle 双态 + click-outside 全链。
- **960 窄态**：d1 提示 verbatim「窄窗口下部分按钮已收起，可用命令面板调用全部操作」命中（status-msg-info 族）；sync-status 盲点复测 visible right 849.3 小于 960 在视框内。
- **palette + kbd（iter-1/iter-5）**：54 行；kbd 五要素（帽高 20 / 字 11px / 内距 16px 族 / 边框 1px / 圆角 6 / mono 字族 / faint 色）。
- **btn 四态 + input 焦点环（iter-5）**：hover 色阶 / active scale 0.98 / disabled opacity 0.45 + not-allowed + 去影 / 焦点环 2px accent；搜索框焦点三件套（border accent rgb(13,148,136) + ring shadow）。
- **30 字符落达（iter-1）**：30/30 落达 + 盘上字节验证 + 「已保存」状态消息在位。
- **weekly 空态（iter-5）**：「本周还没有动静」六槽全（icon / title / desc / 双动作钮 / 容器 / 计数面）。
- **零标签退化**：tab-bar 整条隐藏（零跳变零残影）。

### 5.2 脚本轨暗色相位（N0-N6 + dark2/3/4 + T-step）

- **主题切换链**：SettingsDialog theme-mode radio 三枚（浅色/深色/跟随系统）——点选深色即时生效 data-theme=dark 免重启；Esc 关对话框零残影。
- **暗色对比度**：五枚 = 9.0074 / 8.7869 / 7.4845 / 8.5718 / 5.5394——临界两枚 dark 侧 8.79 / 5.54 与在册逐位吻合；全族大于等于 4.5 AA 常规档；公式自检 + 负控制双相位复跑全过。
- **暗色锚面**：bodyBg rgb(15,20,24)；viewer-actions 272/296 同算式；TabBar 暗色 717/340 + stuck inset 20/20 + 垫层暗色 surface rgb(22,28,34) + border-left 在位；溢出菜单暗色 z45 / 15 枚 / 视框内 / Esc 焦点回还；palette 暗色 54 行 + kbd 暗色 token；d1 提示暗色 verbatim（reload 重置一次性 ref 后复测命中——源侧 ref 门控设计意图披露见第 8 节 D-5）；搜索框焦点环暗色 accent rgb(45,212,191) + 3px ring（与亮色同构）；weekly 暗色空态六槽（empty-state icon 非零 = lg 24px 存活——反证坍缩仅 sm 档）。
- **T-step title verbatim 20 钮逐条对照（DESIGN 3.1/4.5 可见态实读口径）**：常驻 4 枚（编辑零 title / 焦点 / 置顶 / 更多双态分支）+ 溢出 15 枚 text+title 全 match + TabBar 三面（tab 全题等于全题文本 / 关闭标签 / 分屏双态「显示分屏布局（双栏）」与「恢复单栏布局」切换复还）+ 顶栏 sync「打开同步面板」——全 match 零偏差。条件钮（链接/命中面板）于锁定笔记载体不显 = 五条件渲染矩阵在位，计数分歧三口径（spec 18 / DOM 20 / 可见态实读）照 DESIGN 3.1 台账登记承用。

### 5.3 GUI 轨截图走查（亮 22 + 暗 16，命名 对象-night/day.png，存 Temp 仓外）

- 亮色族：app-full / badges / btn-disabled / elevation-menu / empty-palette / empty-weekly / focus-ring / input-focus / kbd / narrow960 / narrow960-outline-open / overflow-menu / palette / panel-outline-open / split / states / tabbar-normal / tabbar-stuck / topbar-960 / viewer-actions / viewer-empty / weekly（-day.png）。
- 暗色族：app-full / badges / empty-weekly / input-focus / input-focus-search / kbd / narrow960 / overflow-menu / palette / tabbar-normal / tabbar-stuck / topbar-960 / topbar / viewer-actions / viewer-locked / weekly（-night.png）。
- 目视走查记录（本轮亲阅四枚关键 night 面）：app-full-night（暗色全窗渲染正确、徽标可辨、md 档图标在位、tab 关闭叉不可见 = DEF-1 视觉实证）；tabbar-stuck-night（垫层零露底 + 尾钮分屏在视框内 + border-left 分隔在位）；badges-night（暗色徽标对比目视可辨）；empty-weekly-night（六槽暗色渲染干净、lg 图标在位）。其余截图为数值锚承载面（几何/色值/对比度实测），目视面登记为捕获未亲阅——不冒充走查。

---

## 6. 生产就绪评级（七维 三档——production-readiness-scorecard.md 口径；对象 = v0.26.0 全面）

| 维度 | 档位 | 证据 / 短板披露 |
|---|---|---|
| 测试 + 回归 | Silver | 2316 例零败 + 回归率 0 + 回归集（17 族钉）进门禁 + 反作弊门通过；缺口披露：tokens.test 源文本正则口径未覆盖运行时 token 可解析性（DEF-1 漏网根因——advisory 建议运行时 CSSOM 守护钉） |
| 契约 | Silver | 契约先行（contract-design / spec 锁定面）+ batch5/batch6 契约守护钉进门禁 + frontmatter/prefs 形状测试在位 |
| 安全 | Silver | AI 密钥 safeStorage 专档隔离（渲染层永不见真实值）+ 依赖存在性（9 runtime 红线零新增）+ 输入校验（frontmatter normalizeTimestamp）+ 本地应用威胁面小；SAST/扫描门未设 = 非 Gold |
| 无障碍 | **Bronze** | 键盘全链可达（45 键位 + palette + Esc 族）+ 焦点环 2px accent + 对比度 AA 实测（临界两枚豁免面登记）——**但 DEF-1 使 16 处控件字形 0 乘 0 不可感知（关闭叉/清除叉/日历 chevron 等主控件可发现性破面）= Silver 阻断** |
| 性能 | **Bronze** | 本轮 UI 迭代轮未做热点压测/容量审查——无 contrary 证据亦无 Silver 证据（诚实披露，非施工欠账掩盖） |
| 可观测 | **Bronze** | 状态栏消息族 + 同步状态 + MCP 运行指示在位；结构化日志/指标/SLI 面未在本轮范围取证 |
| 发布安全 | **Bronze** | 产物三件哈希在册互证 + 版本面实读；渐进发布/回滚预案演练未执行（装机需用户确认面——本轮不装机纪律下无法演练） |

**总档 = 各维最低档 = Bronze**（目标 Silver 未达）。离目标 Silver 差距清单：无障碍维 DEF-1 归零 + 性能/可观测/发布安全三维补证（后三维为范围纪律产物非本轮施工欠账——披露口径照 et21 先例）。

---

## 7. P0 最终全量扫描（全量非增量）

- emoji 区段（U+1F000-1FAFF / 2600-27BF / 2B00-2BFF / FE00-FE0F，codePointAt 代理对处理）：src 与 deliverables 全面口径扫描——**产品 UI 面 0 命中**（登记面：文档/测试夹具非 UI 面命中按三分类甄别命中法披露在册，不入产品面）。
- 紫粉渐变面（--brand-gradient 族 + 在册紫粉变体色值）：**0 命中**。
- AI 模板味词表：**src 面 0 命中**。
- 本报告自身合规：emoji 零；新条目不引入禁用符号面（章节引用以「第 x 节」承载）。

---

## 8. 缺陷与偏差登记（逐项不静默）

### DEF-1（blocking）：--icon-size-sm 运行时坍缩——16 处 sm 图标 0 乘 0 像素

- **现象**：全部 Icon size="sm" 站点运行时 svg 几何 0 乘 0（规格 16px 字形实跑 0px）；md 20px / lg 24px 档存活。视觉实证：tab 关闭叉不可见（tabbar-stuck-night.png 亲阅面）。
- **根因链（五探针闭环）**：global.css 第 243 行注释文本「结构类尺寸 token 暗色豁免（--motion-*/--layout-* 同族先例：尺寸与主题无关，」中 `--motion-*/` 含提前闭合序列 `*/` 使注释提前终止；其后散文成垃圾 token，CSS 错误恢复跳至第一个 ASCII 分号（即第 247 行 `--icon-size-sm: 16px;` 行尾）导致 sm 声明整条被吃；md/lg 声明在其后存活。探针证据：源字节干净（hex 逐码位）+ 渲染器实加载文本含声明（fetch sheet.href hasSmDecl=true）+ CSSOM :root hasSm=false / hasMd=true / hasLg=true + getComputedStyle getPropertyValue('--icon-size-sm') 空串 + asar 内 css 与源全等——纯 Chromium 解析器吃掉，文件字节无恙。
- **影响面（实跑量化）**：16 处 / 11 组件——TabBar 关闭叉、SearchBar 清除叉 + chevron-down、ViewerFindBar 3 钮、ItemList pin-star + todo-check、MediaPlayer rewind/fast-forward、CalendarView 2 chevron、HitPreviewPanel 2、OutlinePanel caret、SelectionAi 叉、ClipDialog/ImportDialog alert-triangle。
- **潜伏属性**：pre-iter-5 快照 global.css 同含该注释 + sm 声明在位（grep 计数 1）——缺陷自 C110 注释引入期即死，**非 Phase 3 迭代引入**；但存在于 v0.26.0 受测成品。
- **为何 blocking**：shipped 成品视觉契约违反（规格字形实跑 0px）涉主控件可发现性；scorecard 无障碍维 Silver 阻断；「P0 缺陷必须归零才 pass」纪律面。
- **修复建议（一行级）**：注释改写避开提前闭合序列（如「--motion-* / --layout-*」加空格分隔）；复跑验证三锚：CSSOM :root hasSm=true + getPropertyValue 非空 + sm svg 几何 16px。
- **复现路径**：win-unpacked 直启隔离 userData 任意库 → CDP 读 getComputedStyle(document.documentElement).getPropertyValue('--icon-size-sm') 为空串即复现。
- **配套 advisory**：tokens.test 增运行时可解析性守护钉（CSSOM 或解析器口径断言 :root 三档 token 非空）——堵沉默逻辑错误类漏网。

### 偏差登记（D-1 至 D-8）

- D-1：DEF-1 如上（blocking 面）。
- D-2：临界两枚对比度亮色 4.4481 / 4.155 低于 AA 常规 4.5——在册豁免（编排者代理裁定、待用户复核否决面）维持不改；QA 实测与在册逐位吻合无矛盾，不触发「实测与复算矛盾」blocking 上报面。
- D-3：rig 侧伪影三枚登记不静默——S11 误触新建笔记（产品 createBlankNote 正常行为 + rig 坐标伪影）；D2/F6/G6 tab close 失败 = 目标标签滚动视口外裁剪 + close 钮 hover 不现（产品关闭链经真鼠标循环复证健全）；N6 weekly 非空 = rig 自污染 recent 计数（净零重铺后暗色空态六槽复证通过）。
- D-4：asar 头解析两次偏移伪影（首版 json@12 与 base=4+size2 错）——实测修正 base=8+headerPickleSize 后三方字节全等；实加载文本以 fetch sheet.href 为权威口径登记。
- D-5：d1 窄态提示为会话一次性（源侧 useRef 门控 :425-432 设计意图）——暗色 verbatim 经 reload 重置后复测命中；非缺陷，披露承载。
- D-6：U03(3)「18 钮」与 DOM 全量 20 计数分歧——DESIGN 3.1 三口径台账承用；rig 可见态实读面（常驻 4 + 溢出 15 + TabBar 三面 + 顶栏 1）全 match。
- D-7：readCssTokens 暗色侧 helper 返回亮色值（暗色徽标色非该解析区 token 驱动）——GUI computed 值为权威口径，helper 局限披露。
- D-8：PS/tasklist 输出 GBK 乱码 = Git Bash 显示层假象（在册坑指纹）——node utf8 读权威承载，无行动面。

---

## 9. 零触与过程纪律自证

- **src 零触**：17 文件追踪哈希收尾复验全等（含 global.css SHA256 96d73d4e5e90550244ec55c49d2880543beca45efbe93ad23a54cafdff989f95 / 183,360 B）——QA 只读纪律自证。
- **真实配置零触**：三次取证全等（78ffff… / 816 B）。
- **双根零触**：E:\tool\zsk 递归 76 文件（跳过 data 子树单列）/ E:\tool\zsk\data 递归 229 文件——与在册计数全等（非空自证防空目录假绿）；QA 窗内修改面 0 命中。
- **保护区**：E:\tool\zsk\LocalKnowledgeBase 遗留安装目录与 C:\Program Files\LocalKnowledgeBase 装机版（v0.21.0 用户日常面）零触达零覆盖零卸载。
- **进程纪律**：两轮拆除均 PID-scoped taskkill /PID 加 /T /F（严禁面零触）；拆除后 tasklist 复查全实例零残留。
- **依赖与网络**：零新增依赖（CDP 走 Node 26 内置 WebSocket）；零真实网络（mock/回环 only）；AI 密钥面零触。
- **中文写文件纪律**：报告与脚本一律 Write/Edit 工具落盘（bash echo/cat 编码风险规避）。

---

## 10. 复验轮（0.26.1）——DEF-1 销项与评级更新

**背景**：DEF-1 修复轮已闭合（DECISION-LOG #18 在册）——global.css :243 注释按本 QA 处方 verbatim 改写（加空格拆相邻）；batch6 EOF 注释平衡守护钉落码（测试基线 2316 至 2317，135 文件恒定）；版本 0.26.1；产物三件在册。复验轮 = 本 QA 三锚专属面（修复轮零重复探针；vitest/tsc 编排者已独立复跑，本轮免跑）。

### 10.1 预检（静态面）

- 修复形态：:243 含空格拆相邻形态 true；:243 行内提前闭合序列 false；:247-249 三档声明在位。
- global.css 字节 183,362（派发在册）/ SHA256 280bd9cbbb5e01e8668240a0ed37c11359d193ab27bf444df553771aabc727fc。
- asar 0.26.1：package.json version 0.26.1；css 条目 out/renderer/assets/index-DctdFvAb.css（offset 1763781 / size 183,362）与源字节全等 true；index.html 引用命中。
- 基线：config 前值 78ffff 全等 816 B；双根前基线 root 76 / data 229；src 17 文件新基线落盘（global.css 280bd9cb 与 batch6 65de2fa9 为修复轮落码面变动）。

### 10.2 金丝雀与三锚复跑（真浏览器 CSSOM 口径）

- 启动：PID 5496，隔离 userData 为 Temp 直下 et22-qa-reverify-userdata（派发示例口径）；CDP 就绪 +570ms（端口自探测 9333 空闲）；标题「本地知识库」命中；亮色十篇净种子。
- 锚一（CSSOM）：:root 规则 cssText hasSm=true（hasMd/hasLg 同真；smIdx 3442 / len 3509——修复前同口径 len 3487 无 sm 声明）。
- 锚二（计算值）：getPropertyValue('--icon-size-sm') = 16px（md 20px / lg 24px 对照同真）。
- 锚三（几何，四组件超派发三组件下限）：TabBar 关闭叉 16 乘 16（可见态）/ SearchBar 过滤钮 chevron 16 乘 16 / ItemList pin-star 16 乘 16（置顶链触发）/ CalendarView 上一月下一月双 chevron 16 乘 16；md 对照 20 乘 20、lg 对照 24 乘 24；负控制：全树 sm 站点 svg zero 计数 0（修复前同口径 zero 大于 0 坍缩——负控制反转成立）。
- 暗色相位：SettingsDialog 切深色即时生效；锚一/锚二复跑同真（16px）；三组件几何 16 乘 16；sm 站点 zero 计数 0。
- 截图实证：sm-icon-visible-day.png / searchbar-chevron-day.png / pin-star-day.png / calendar-chevrons-day.png / sm-icon-visible-night.png / searchbar-chevron-night.png（存 Temp 仓外 shots 族）。亲阅走查：sm-icon-visible-night.png 关闭叉可见——与修复前 tabbar-stuck-night.png 同角度不可见面构成前后对照实证。

### 10.3 DEF-1 销项声明与评级更新

- **销项声明**：三锚亮暗双相位全命中 + 视觉前后对照实证 → DEF-1（--icon-size-sm 运行时坍缩）**销项**；blocking 清单归零。
- **verdict 更新**：原轮 fail（诊断式打回）转 **pass（复验轮口径）**。
- **无障碍维评级更新**：Bronze 升 **Silver（条件面）**——DEF-1 销项恢复控件可感知面；对比度/焦点/语义 AA 实测面在册；条件 = 临界两枚豁免面（编排者代理裁定、待用户复核否决面）若否决则降回 Bronze。
- **总档更新声明**：维持 **Bronze**——性能/可观测/发布安全三维为范围纪律未测披露面（派发令勿扩面补测），取最低档纪律不变；离目标 Silver 差距清单收缩为该三维补证面。

### 10.4 复验轮偏差登记

- R-1：亮色首跑 L4-L6 三失败归因 = rig 靶标伪影非产品缺陷——搜索态掩蔽视图开关与 pin-star 行（搜索模式替换列表头）；SearchBar clear 按钮为文本字形乘号非 sm 图标位（源码 245-253 实读）；修正态（清搜索 + 恒在位 chevron 站点 + 置顶链）重测全锚。
- R-2：预检误 prep 嵌套残目录（Temp\et22-qa 下空目录）——启动脚本已清理，披露承载。
- R-3：0.26.1 构建 css 内容 hash 文件名变更（index-Del1E_S0 至 index-DctdFvAb）——asar 泛树搜索承载 + 引用命中自证。
- R-4：src 基线变动面披露——global.css（修复落码 +2 字节）与 batch6-contract-guards.test.ts（守护钉落码）哈希较原轮 K 节基线变动；其余 15 文件全等；本轮零触对账以复验轮新基线承载。

---

## 尾注（复现路径与证据清单）

- rig 脚本与证据（Temp 仓外 `C:\Users\87110\AppData\Local\Temp\et22-qa\`）：rig-lib.mjs / rig-launch.mjs / rig-light.mjs / rig-light-fix.mjs / rig-light-fix2.mjs / rig-restart-day2.mjs / rig-restart-night3.mjs / rig-dark.mjs / rig-dark2.mjs / rig-dark3.mjs / rig-dark4.mjs / rig-title-audit.mjs / rig-teardown.mjs / rig-probe2-6.mjs；证据 JSON：canary-evidence.json / rig-evidence-light(-fix/-fix2).json / rig-evidence-day2.json / rig-evidence-night3.json / rig-evidence-dark(-2/-3/-4).json / rig-evidence-title-audit.json / rig-evidence-teardown.json / rig-evidence-summary.json；日志 rig-*.log + qa-gate-scan.log + p0-scan.log + vitest-full.json + vitest-run.log + tsc.log。
- 截图族（`Temp\et22-qa\shots\`，38 枚 = 亮 22 + 暗 16，命名 对象-day/night.png）。
- 隔离 userData：`C:\Users\87110\AppData\Local\Temp\et22-qa-userdata\`（kb 十篇净种子 + prefs version 4）。
- 复验轮证据（同目录）：rig-rv-precheck.mjs/.json/.log / rig-rv-launch.mjs/.json/.log / rig-rv-light.mjs / rig-rv-light2.mjs / rig-rv-diag.mjs / rig-rv-dark.mjs / rig-rv-teardown.mjs/.json/.log / rig-rv-src-baseline.json / rv-port.txt / rv-launch-pid.txt / rig-evidence-rv-light.json / rig-evidence-rv-light2.json / rig-evidence-rv-dark.json；截图 sm-icon-visible-day/night.png / searchbar-chevron-day/night.png / pin-star-day.png / calendar-chevrons-day.png。
- 复跑命令口径：vitest 与 tsc 以 PATH 注入 Node 26（`/e/tool/node-v26/node-v26.15.1-win-x64`）独立复跑；rig 脚本以同 PATH node 执行（零 npm 依赖）。复验轮免跑单测面（编排者已独立复跑 135 文件 / 2317 例 / 0 败 + tsc 0）。
- 评级与失效模式口径：production-readiness-scorecard.md 七维三档（总档取最低档）；generated-code-failure-modes.md 六类（出现即不合格）。
- 署名：QA 严过关（expert-team-22 Phase 4）——verdict fail 诊断式打回；DEF-1 归零后可直提复验轮（其余七步证据链已全绿在册）。