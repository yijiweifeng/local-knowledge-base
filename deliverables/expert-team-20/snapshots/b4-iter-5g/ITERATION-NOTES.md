# 批 4 迭代 5g 快照笔记 — 收敛轮 P2 治理三项修复（P2-1 sectionVisible 归一化 MCP 分区头修复 / P2-3 LinkCollector 旁路钮 title 定稿 / P2-4 stripSnippetMarks heading 族扩展）

- 项目：LocalKnowledgeBase（E:\workspace\商城\knowledge-base）— expert-team-20 批 4（工作区收官 v0.20.0 开发期，package.json 现值 0.19.0 Phase 4 打包时升版）Phase 3 施工序 · iter-5g（**收敛轮**——rig-0.19.0 P2 七项治理收敛，零新特性零新测试零台账变化）
- 角色：实施代理 ｜ 日期：2026-12-24
- 范围纪律：恰 4 文件（SettingsDialog.tsx/settings-search.ts/LinkCollector.tsx/preview-text.ts——任务书足迹预期 3-4 文件全数命中）零 stray；**收敛轮纪律全守**：零新测试零测试编辑（124 测试文件 mtime 全数窗口外——最近测试文件 01:25:55Z = iter-5 终态）零台账变化（2200/2200/0 维持 + tc0 维持，当轮亲跑实证）；零新增依赖（9 runtime 红线——package.json mtime 2026-12-23T21:53:18Z 窗口外实证）；快照含源文件镜像（iter-1g/iter-2/iter-3/iter-4/iter-5 教训承接——4 镜像施工前状态 SHA256 全等回环自证）。
- 依据：rig-0.19.0 walkthrough-report.md §3 P2 七项（L186-192）+ 批 4 DESIGN.md §7.2 P2 七项设计面终裁建议（L661-667——P2-1 匹配逻辑归一化裁定/P2-3 title 定稿文案逐字重呈/P2-4 渲染层治理扩展口径 endorse）+ 批 3 DESIGN.md §4.5 文案表（L448 旁路按钮 title「以网页正文快照保存为笔记」定稿）+ system-design.md §6.2/§6.3（L458 在册现状 DECISION-LOG L48④ P2 七项→批 4 收敛轮候选清单/L460 P2-1 受控面登记/L676 议题②收敛轮优先裁定）+ DECISION-LOG L49（批 4 Phase 2 三线设计门禁——编排者裁定权在册）。
- 回滚锚点：本快照目录 4 镜像源文件施工前状态（SHA256 前 16：SettingsDialog 5af3b96449a7d875 / LinkCollector ebc1c1d4e80143de / settings-search 0064ae241d90bce2 / preview-text 7f7dd48093f32a02——镜像回环自证 4/4 镜像与施工前源文全等；回滚 = 4 镜像回退，零新建件零受控钉回退——本轮零测试面触碰零 IPC/零 palette/零频道面）。

## 0. 终态对账（任务书台账目标逐项实测——2026-12-24 当轮亲跑，非记忆值）

| 项 | 任务书预期 | 实测 | 对账 |
|---|---|---|---|
| vitest 收集用例 | 2200 维持 | **2200** | ✓（零漂移——收敛轮零测试面触碰自证；124 测试文件全数可收集） |
| 通过 | 2200 维持 | **2200** | ✓（零漂移） |
| 失败 | 0 维持 | **0** | ✓（pending 0/todo 0 零漂移；611 套件全绿） |
| typecheck | 0 错维持 | **0**（tsc --noEmit -p tsconfig.json 全 src 零诊断） | ✓（tc0 维持） |
| 足迹 | 3-4 文件零 stray | **恰 4 文件**（mtime 窗口 01:33:23-01:33:32Z；窗口前最近文件 01:25:55Z = iter-5 终态——iter-1g..iter-5 施工面零触碰） | ✓ |
| 零新增依赖 | 9 runtime 红线 | package.json 零触碰（mtime 2026-12-23T21:53:18Z 窗口外；deps 计数 9 不变） | ✓ |
| 零测试面触碰 | 收敛轮纪律 | 124 测试文件 mtime 全数窗口外（最近 01:25:55Z = batch3-guards iter-5 终态）；受控面预演：settings-search 11 例/settings-dialog 10 例断言族 desksim h5 镜像全绿零编辑 | ✓ |
| 快照 | b4-iter-5g 含源文件镜像 | 4 镜像（SHA256 施工前状态全等回环自证 4/4）+ 本笔记 | ✓ |
| 桌面推演 | 可选（体量小） | **b4i5g-desksim.mts 49/49 PASS 0 FAIL**（仓外 _scratch-b4 落位零 stray——真实模块导入推演：settings-search/preview-text 仓内源文件直读 + H4/H5 静态源文断言） | ✓（超越可选口径——收敛轮小体量亦推演实证） |
| P2-2/P2-5/P2-7 | 零动作/口径差登记 | 零动作（L49 在册口径延续——system-design §6.3 议题②「P2-2/5/7 零动作登记延续」；见 §2.4） | ✓ |

## 1. 文件清单（恰 4 文件；行数 = split(/\r?\n/) 口径；SHA256 前 16 位 = 施工后终态）

| # | 相对路径 | 类型 | 行数（前→后） | SHA256(前16) | 变更要点 |
|---|---|---|---|---|---|
| 1 | src/renderer/lib/settings-search.ts | 修改 | 81→92（+11） | 145e2d491bb2b551 | P2-1 分区匹配键归一化单点纯函数（§2.1）：sectionMatchKey(section) 导出（L62-71——SETTINGS_ROWS 元数据与 filterSettingsRows 之间插位；`section.replace(/\s*（[^）]*）\s*$/, '')` 剥离全角括号后缀描述 + 前后空白容忍；幂等——无后缀名原样返回）；SETTINGS_ROWS/filterSettingsRows 本体零改动（十分区/32 行元数据钉死面零触碰——C81 词族命中零变化纪律）；导出面 additive（新导出零既有 import 面扰动——settings-search.test 11 例 import 面零编辑自证） |
| 2 | src/renderer/components/SettingsDialog.tsx | 修改 | 1262→1266（+4） | 757b39f5514869d1 | P2-1 消费面（§2.1）：import 增量 sectionMatchKey（L29——字母序位 SETTINGS_ROWS/filterSettingsRows 后）+ sectionVisible 本体归一化（L152-158——箭头函数体展开：`const key = sectionMatchKey(section)` 后严格相等比较 `r.section === key && visibleIds.has(r.id)` 语义保持；显示名与匹配键分立——八分区头 call site 实参逐字零改动（含 L863 MCP 长显示名——显示面不动）；divider/sidebar-title 结构零增减（计数钉 8/8 镜像保持） |
| 3 | src/renderer/components/LinkCollector.tsx | 修改 | 156→158（+2） | 1419c26f3c6d4adf | P2-3 旁路钮 title 定稿（§2.2）：「剪藏为笔记」钮（L146）补 `title="以网页正文快照保存为笔记"`（批 3 DESIGN §4.5 文案表 L448 定稿逐字——a11y affordance 增强零红线）+ modal-actions 注释块增 2 行谱系登记（定稿出处/收敛轮 P2-3/rig-0.19.0 登记）；取消/保存钮零 title 误加（desksim h4c 镜像）；handoffToClip/doSave/doFetch/close 行为面零触碰 |
| 4 | src/shared/preview-text.ts | 修改 | 243→254（+11） | 675cac8c0a6716fd | P2-4 heading 族扩展（§2.3）：①文件头注 iter-5g 增量行 2（L16-17）②HEADING_RE 文件级共享常量（L31-33——`/^ {0,3}#{1,6}(?=[ \t]|$)[ \t]*/` 自 stripBlockMarkers 标题行内联正则提升，源文逐字同——iter-3g LINK_SYNTAX_RE_G/INLINE_CODE_RE 提升先例同纪律单一口径零第二份）③stripBlockMarkers 标题行改消费 HEADING_RE（L85-86 注释同步——行为恒等：正则源文逐字同，extractPreviewText 全管线零语义变更）④stripSnippetMarks 族⑤插位（L250——执行序 = 图片→链接→行内代码→**标题**→强调；标题先于强调序理由 + docstring 四记号族→五记号族重写 + 口径差登记「无块记号」→「无引用列表记号」修正）；extractPreviewText/detectMediaReferences/countMediaReferences 本体零改动（21 例基线自证面） |

P0 自检：4 文件全 CLEAN（emoji 代理对区 U+1F300-1FAFF/U+2600-27BF/✓✗☑☐ 字形字面量/紫粉 hex 族 D946EF·F472B6·8B5CF6·7C3AED/cubic-bezier(0.68/sparkle·魔法棒·lorem——desksim 后独立扫描零命中；iter-3/4/5 口径延续）。消费者涟漪自证：sectionMatchKey 全 src 消费面 = settings-search.ts（定义）/SettingsDialog.tsx（单点消费）/b4i5g-desksim.mts（仓外推演）三点；HEADING_RE 消费面 = stripBlockMarkers/stripSnippetMarks 双点（文件内私有零外泄）；stripSnippetMarks 消费面 = ItemList.tsx:566 单点（C-17 先例同位——零新增消费面）；LinkCollector title = 纯属性面零行为涟漪；tsc 零新错实证（类型流无断点——tc0 维持；noUnusedLocals 零触发——sectionMatchKey/HEADING_RE 双消费点在位）。

## 2. 设计决策（设计面实读消费 + 裁定登记）

### 2.1 P2-1 sectionVisible 归一化（批 4 DESIGN §7.2 P2-1 裁定 verbatim 承载）

- **根因核定**（施工轮实读）：SettingsDialog.tsx L863 call site 实参 = 分区头显示名「MCP 服务（供 AI 客户端读写本知识库）」（携全角括号后缀描述），settings-search.ts L34-39 元数据匹配键 = 短名「MCP 服务」；sectionVisible 本体（原 L153-154）严格相等 `r.section === section` 失配 → **恒 false**（非仅搜索态——空查询默认态亦不渲染：desksim h2b 修复前对照实证）→ MCP 分区头（divider+标题）运行时恒缺席 = rig-0.19.0 登记「运行时分区头 7 vs 源码 10 分区」之 7 缺口根因。其余七分区分区头 call site 实参 = 元数据短名逐字（严格相等恰合）——唯 MCP 一枚失配。
- **裁定消费**（§7.2 P2-1）：对齐口径 = **匹配逻辑归一化**——sectionVisible 比较前剥离全角括号后缀描述；元数据「MCP 服务」= 匹配键语义保持（设置搜索「MCP」词族命中零变化 C81 纪律——filterSettingsRows 零触碰自证）；分区头显示名（含描述）与匹配键分立——**单点纯函数**（sectionMatchKey 落位 settings-search.ts = 元数据归属模块，匹配键口径与 SETTINGS_ROWS 同文件同源）；设计侧零视觉目标态变更（分区头渲染 = 既有族 settings-divider+sidebar-title——零新样式零新结构）。
- **落位裁定**：sectionMatchKey 导出自 settings-search.ts（而非 SettingsDialog 内联私有）三理由：①匹配键语义 = 元数据模块职责（SETTINGS_ROWS.section 短名口径的伴生归一化面）②「单点纯函数」纪律——未来分区头显示名扩展（如 AI 问答显示名形态 call site 化）复用同一函数零第二份 ③受控面登记「settings-search 11 例（判定口径修正受控）」同源对应（口径修正落位元数据模块）。SettingsDialog 消费面 = import + sectionVisible 本体一行归一化（显示名 call site L863 逐字不动——显示面零变更）。
- **「十分区全渲染」目标态口径核定**（§4-① 诚实登记）：修复后运行时分区头 = **8/8 全渲染**（源码既有八分区头结构全数——空查询态 desksim h2a 实证）；「知识库与媒体」（首分区）/「客户端接入」（末分区）二分源码素无分区头结构 = **C81 初始设计族**（初始 8 分区 6 divider——首末分区无头先例；settings-dialog.test divider 计数钉 8 在册「精确计数守护语义不变」）。任务书「设计目标态十分区全渲染」之结构扩展读法（增二分区头）与收敛轮零测试编辑纪律不相容（divider 钉 8→10 受控同步义务）——本轮承载 = 裁定机制面（归一化单点纯函数）全数 + 既有结构全渲染；结构扩展读法归编排者裁定（修复轮/批 4+ 候选——§6 交接登记）。
- **成对隐藏语义保持**（D8③）：分区内全部行隐藏时 divider/标题随之隐藏——desksim h2c-h2i 回环实证（「MCP」查询→MCP 头显/外观头隐；「外观」查询反向；「端口」label 命中→MCP 头显；零命中→八头全隐）。

### 2.2 P2-3 LinkCollector title（批 3 DESIGN §4.5 文案表定稿逐字）

- 定稿出处核定：批 3 DESIGN.md §4.5 文案表（L431 节）L448「旁路按钮 | 剪藏为笔记（LinkCollector modal-actions——title「以网页正文快照保存为笔记」）| btn」——批 4 DESIGN §7.2 P2-3 逐字重呈供施工（「a11y 文本通道在位下 title = affordance 增强零红线」）。实读 LinkCollector.tsx L144 现状 = 纯文本钮零 title 属性（rig-0.19.0 P2-3 登记属实）。
- 实施：title 属性逐字「以网页正文快照保存为笔记」补齐于 handoffToClip 钮（desksim h4a/h4b 逐字+行形态断言；h4c 取消/保存钮零误加）；注释块谱系 2 行（定稿出处/收敛轮登记）。移交语义（关收藏框+开剪藏框 URL 预填不自动抓取）零触碰。

### 2.3 P2-4 stripSnippetMarks heading 族扩展（批 4 DESIGN §7.2 P2-4 endorse 口径）

- **缺陷面**（rig-0.19.0 P2-4）：搜索命中 snippet 起首标题行「# 治理面夹具·记号笔记」heading 记号「#」残留——iter-3g 治理四记号族（链接/行内代码/强调/图片 = 内联记号口径）之外；buildSnippet 空白折叠单行产物（search/index.ts L243 `\s+→' '` + trim——首分区命中 start=0 时 snippet 起首 = 文档起首 heading 记号）。
- **裁定消费**（§7.2 P2-4）：渲染层治理扩展口径 endorse——stripSnippetMarks heading 记号族扩展（块级「#」族剥离；ItemList.tsx:566 C-17 先例同函数单点；索引层零触碰纪律同谱——buildSnippet 不变/MCP snippet 输出零变化契约面）。
- **实施口径**：①HEADING_RE 提为文件级共享常量（stripBlockMarkers 标题行内联正则源文逐字同提升——iter-3g 正则提升先例同纪律「单一口径零第二份」；stripBlockMarkers 行为恒等——extractPreviewText 全管线零语义变更，21 例基线 + desksim h6 族双证）②族⑤插位执行序 = 图片→链接→行内代码→**标题**→强调（承接 extractPreviewText 相对序：块记号先于强调同属步⑤；**标题先于强调**序理由 = '**#** title' 形态字面 '#' 保留——desksim h3g 实证：标题族先行不匹配（^ 锚 '*' 起首）→ 强调剥后 '# title' 与渲染文本一致；若强调先行则误剥字面 '#'）③边界口径（ATX 同口径 = stripBlockMarkers 标题行同正则）：'#hashtag' 字面保留/h3c、七号# 非 ATX 保留/h3d、前导 ≤3 空格剥离/h3e、四空格缩进代码块保留/h3f、行中 # 不剥（^ 锚单行面）/h3i。
- **保守边界登记**（§4-③）：buildSnippet '…' 截断前缀 + heading 组合（'…# 标题'——slice 边界恰落于行首 # 前的罕见形态）不剥（^ 锚 = snippet 起首保守口径；h3k 登记）——剥之则误伤 '…' 后字面 '#' 文本风险大于收益（截断边界不可判知行首语义）。
- **零测试面纪律**：preview-text 21 受控例零编辑（任务书「preview-text 21 受控增项（或 batch 4+ 登记——治理优先级归编排者）」——收敛轮零新测试纪律下取后件：heading 族行为实证 = desksim h3 族 16 断言 + S4 面搜索行前后对照续篇归 rig 走查——批 4+ 测试增项登记候选）。

### 2.4 P2-2/P2-5/P2-7 零动作登记（L49 在册口径延续）

- **P2-2**（clip.open 词族差：实现「剪藏快照」七枚 vs DESIGN「网页剪藏」八枚）：§7.2 P2-2 endorse 实现口径为文案目标态（「剪藏快照」四字 = 动作+产物双语义更具体；「正文」keyword 不补——检索 affordance 低价值七枚维持）——零动作。
- **P2-5**（设置框实测 620 modal-wide vs DESIGN §1.8 480 口径内部失配）：§7.2 P2-5 目标态 = modal-wide 620 既有类（批 3 DESIGN §1.8 文字 = 描述性笔误；修订建议逐字归编排者零触面）——批 4 零涉及，零动作。
- **P2-7**（动作行 960 实测 17 钮 vs「19 枚」计数口径差）：§7.2 P2-7 计数口径双登记（满配 19 设计口径/运行时 17 条件渲染族——大纲/链接/命中条件可见性）；批 4 动作行零新增按钮 → 运行时计数零增量维持——零动作。
- P2-6（C102 收集窗内容面 rig 会话空内容）：§7.2 P2-6 零设计动作（归因未定——真实会话复核归 rig/施工轮）——本轮零触碰（CaptureWindow.tsx mtime 窗口外）。

## 3. 台账重跑证据（2026-12-24 当轮亲跑——收敛轮零台账变化纪律）

- **vitest 全量**（--reporter=json，JSON 落仓外 _scratch-b4/b4i5g-vitest.json——相对路径 stray 教训延续）：**124 测试文件 / 611 套件 / 2200 收集 / 2200 通过 / 0 失败 / 0 pending / 0 todo**——与 iter-5 终态逐字全等零漂移（收敛轮硬门禁达成：三项治理修复零测试面触碰零台账变化）。
- **typecheck**：tsc --noEmit -p tsconfig.json **0 错**（tc0 维持——全 src 零诊断）。
- **受控面预演**（desksim h5 族镜像 settings-dialog.test 断言）：divider 计数钉 8/8 + 三分区 call site 逐字（外观/存储体检/备份）+ MCP 长名 call site 逐字 + filterSettingsRows 调用恰一次 + sidebar-title 计数 8——settings-dialog 10 例/settings-search 11 例断言族零编辑全绿（全量跑内含实证）。
- **桌面推演**：b4i5g-desksim.mts **49/49 PASS 0 FAIL**（仓外 _scratch-b4 落位零 stray；.mts ESM——iter-5 CJS top-level await 坑承接；tsx 直跑仓内源文件——真实模块导入推演非复刻）：H1 sectionMatchKey 归一化 10 断言（含幂等/半角口径/内嵌括号/多组后缀登记）+ H2 sectionVisible 回环 10 断言（含 h2b 修复前严格相等恒 false 根因实证 + C81 词族零变化 + D8③ 成对隐藏）+ H3 stripSnippetMarks heading 族 16 断言（rig 缺陷案例 + ATX 边界族 + 四记号族零回归 + 五族全组合）+ H4 LinkCollector title 静态 3 断言 + H5 SettingsDialog 静态受控钉镜像 7 断言 + H6 extractPreviewText 零变更 3 断言。

## 4. 踩坑记录 / 偏差登记 / 可复用经验

- **① 「十分区全渲染」结构读法 vs 收敛轮纪律不相容**（§2.1 承载诚实披露）：DESIGN §7.2 P2-1「分区头结构目标态 = 十分区全渲染/10 分区头齐渲染即目标态」若取结构扩展读法（增「知识库与媒体」「客户端接入」二分区头）则 divider 计数钉 8→10 受控同步义务——与收敛轮「零测试编辑」硬纪律冲突；且 C81 初始设计首末分区无头先例（8 分区 6 divider 史实）+「设计侧零视觉目标态变更」表述。本轮取机制面承载（归一化单点纯函数 + 既有八结构全渲染 7→8）+ 结构扩展读法归编排者裁定登记（§6 交接）。**可复用经验**：设计文本目标态表述与受控钉冲突时——收敛轮/治理轮以「硬纪律（零测试编辑）> 目标态读法歧义」序处置，机制面全承载 + 结构面诚实登记归裁定。
- **② findstr 中文检索码页不可靠复发**（iter-2 踩坑记录在册）：「以网页正文快照保存为笔记/剪藏为笔记/MCP 分区头」findstr 零命中假象（UTF-8 内容 GBK 码页乱码漏配）→ node -e fs 检索兑现（本轮三度实证——项目仓内中文文本检索一律 node 口径）。
- **③ cmd 变量同行 set+引用展开坑**（本轮自纠）：`set "SNAP=..." & mkdir "%SNAP%\..."` 同行 %SNAP% 解析期为空 → 目录落字面量 %SNAP%  stray——改全路径直书一轮消解 + rmdir 清 stray（仓外工作区零残留核验）。
- **④ heading 族执行序裁定**（§2.3 承载）：「标题先于强调」序 = '**#** title' 字面 '#' 保留关键（强调先行则误剥）——与 extractPreviewText 块记号先于强调相对序天然一致；'^ 锚 + ATX 正则' 单行面保守口径（行中 # 零误伤——'问题 #123' 类字面文本安全）。
- **⑤ 收敛轮推演超越口径**：任务书「桌面推演可选（体量小）」——本轮仍建 desksim（真实模块导入 .mts 直读仓内源文件——非逻辑复刻推演，49 断言含修复前根因对照实证 h2b）；成本近零（单脚本 tsx 直跑）+ 根因实证/受控钉镜像/S4 前置行为证据三收益——**可复用经验**：收敛轮小体量修复推演取「真实模块导入」形态（tsx .mts 跨仓相对路径直读——中文路径 ESM 解析无碍实证）。
- **iter-5g 后批 4 状态**：收敛轮 P2 三项治理交付（P2-1 可见 UX 缺陷修复/P2-3 a11y 小修/P2-4 清洗族扩展）+ P2-2/5/7 零动作登记延续；批 4 全台账 2200/2200/0+tc0 维持；余留收敛面 = P1-1（C96 选区自关——iter-1g 已修复，rig-0.19.0 复验归走查面）+ D2 分歧面五项维持收敛登记（§7.1 裁定承载）+ 结构扩展读法（§4-①）归编排者。

## 5. RoleVerdict

**PASS**——阻塞项清单：零。

- 治理三项全数兑现：①P2-1 sectionVisible 归一化（sectionMatchKey 单点纯函数落位元数据模块 + SettingsDialog 消费——MCP 分区头运行时 7→8 全渲染，C81 词族零变化，D8③ 成对隐藏保持，desksim h2 族 10 断言含根因对照实证）②P2-3 旁路钮 title 定稿逐字「以网页正文快照保存为笔记」（批 3 DESIGN §4.5 文案表出处，a11y affordance 增强，零行为涟漪）③P2-4 stripSnippetMarks heading 族扩展（HEADING_RE 共享常量源文逐字同提升 + 族⑤插位标题先于强调序 + ATX 边界口径全数——rig 缺陷案例剥离实证，extractPreviewText/索引层/MCP 输出零变更）。
- 收敛轮纪律全守：零新测试零测试编辑（124 测试文件 mtime 窗口外）零台账变化（2200/2200/0+tc0 当轮亲跑维持）；零新增依赖（9 runtime 红线 package.json 窗口外）；足迹恰 4 文件零 stray；P0 质量闸 4 文件全 CLEAN。
- 快照回滚锚点齐套（4 镜像源文件 SHA256 施工前状态全等回环自证 + 零新建件回滚指引）；桌面推演 49/49（真实模块导入形态）；P2-2/P2-5/P2-7 零动作登记在册。

## 6. 交接登记（批 4+ / 编排者裁定候选族）

1. **P2-1 结构扩展读法**（§4-①）：「知识库与媒体」「客户端接入」二分区分区头增补 = 编排者裁定候选（若裁定执行：divider 计数钉 8→10 受控同步 + settings-dialog 断言族随批——非收敛轮面，归修复轮/批 4+）。
2. **preview-text heading 族测试增项**（§2.3）：stripSnippetMarks 族⑤行为单测（desksim h3 族 16 断言可移植）= 批 4+ 登记候选（收敛轮零新测试纪律下未落——S4 面搜索行前后对照归 rig 走查续篇）。
3. **'…' 截断前缀 + heading 组合边界**（§2.3 保守登记）：'…# 标题' 形态不剥——若真实语料出现误披露再议（剥之误伤风险登记）。
4. **sectionMatchKey 半角括号口径**（§2.1）：半角 '(desc)' 后缀不剥（裁定口径 = 全角）——若未来显示名半角形态出现，扩展面登记。
5. **rig Phase 4 走查面**：P2-1 修复后设置对话框十分区/八分区头运行时目验（c94-settings 族截图续篇）+ P2-3 title 悬停 affordance 目验 + P2-4 搜索行 snippet 起首 heading 剥离前后对照（S4 面）。