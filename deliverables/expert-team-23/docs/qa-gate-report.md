# qa-gate-report.md — expert-team-23 Phase 4 QA 门禁终审轮报告（P0 归零终审 + 七维评级 + 无障碍复评 + 全链基线对账 + 零触自证）

> 角色：严过关（测试工程师，MVP 开发专家团）｜ 日期：2026-12-25 ｜ 轮次：Phase 4 QA 门禁终审轮（轮级门禁面——零施工权）
> 性质：门禁终审 = 只读机械核验 + 独立复跑承载；零源码零测试代码零 CSS 改动；产物只写本文件（报告面）。
> 权威依据：qa.md 角色文件（P0 三禁正则口径 + 测试完整性反作弊五禁 + 质量报告模板）+ SKILL.md Phase 4 门禁（P0 缺陷归零 + 七维评级 7 维 × 3 档）+ production-readiness-scorecard.md（三档判据 + 总档取最低）+ test-ledger.md §0-§7（台账权威）+ spec §9 EARS + DESIGN/contract-design 定稿面。
> 核验纪律（编排者在册硬纪律承用）：Bash 每条命令先 cd 仓库绝对路径；无尾换行文件 wc -l 少 1 + head 对照头对头同口径；grep 为 ugrep（斜杠开头模式防报错；JSON 内正则字符类禁背斜杠）；进程核验 PowerShell Get-Process 权威；node -e 临时路径以 %TEMP% 权威；先剥注释再扫负向模式防自命中；扫描脚本落仓外 %TEMP%（contract-design 纪律——不入仓）。
> Cognee 检索披露：任务前 recall 2 轮（P0 门禁扫描口径 / 七维评级 badge 豁免）命中在册——P0 五模式 python -I 脚本 UTF-8 落盘防 GBK / emoji 门适用面含交付文档本体（U+2713 装饰勾落入 2700-27BF 扫描域先例——本文成文后补扫自证）/ 文本门先定扫描面再归因（文案面 vs 注释面 vs 夹具面）/ 对比度复算半整数边界口径。数据集 agent-memory + project-LocalKnowledgeBase 双库命中。
> 符号纪律：交互字形面提及一律码点记法（U+00D7 / U+25BE / U+2023）；核验标记用文字「通过/吻合/零」不用符号记号（emoji 区段 U+2700-U+27BF 零触发——本文自身过 P0 扫描）；产物 = 工程登记语族（禁 AI 模板味）。
> 报告面自扫（成文后补扫登记——Cognee 在册「交付文档本体过门」纪律）：emoji 主三区段 + 扩展区段 0 命中；紫粉组合判定 0 命中（#be185d 5 处 = 既有 token 引用/披露参照面——零样式声明面零渐变组合，advisory-QA-gate-5 同族；gradient 出现 1 处 = teal 族 --brand-gradient 登记引用面，紫粉组合判定零）；模板味词表 0 命中。零触自证收尾复扫：src mtime 窗（本轮起点 22:16:57）0 命中 + deliverables 窗内命中面 = 仅本报告面 + 根配置五件全窗外（package.json 22:09:28 = bump 窗前）。

---

## §1 P0 五路终审核验值（全 src 面 339 文件 + 用户可见文案面）

> 扫描面：src 全树 339 文件（ts/tsx/css/html）；脚本 = %TEMP%\et23-qa-gate\p0-scan.cjs（仓外）；emoji 主三区段 U+1F300-1F9FF / U+2600-26FF / U+2700-27BF + 技能 P0-1 扩展区段双口径；先剥注释（TS/TSX 字符串感知状态机 + CSS 块注释）再扫负向模式防自命中。

### 1.1 路① emoji 功能图标——UI 代码面零命中（门禁值达成）

| 命中面 | 核验值 | 归因判定 |
|---|---|---|
| UI 代码面（components/lib/styles 渲染面） | 剥注释后**零命中**（主三区段 + 扩展区段双口径 0） | 通过——P0-1 门禁值（emoji 作 UI 功能图标零容忍）达成 |
| 测试夹具面（4 文件 8 码点命中） | fuzzy.test.ts :79/:82/:83（U+1F680 ×4）/ viewer-find.test.ts :42（U+1F600）+:141（U+1F680）/ preview-text.test.ts :104/:106（U+1F389 ×2）/ template-name.test.ts :41/:44（U+1F600 ×2） | **UGC 模拟数据面豁免口径**（P0-1 例外条款：emoji 允许出现在用户生成内容——测试夹具以 emoji 模拟用户内容 + 代理对码点完整性功能测试面，非 UI 功能图标）+ **既有基线归因**（四件 mtime 2026-12-19/12-20 全部早于 et23 窗起点 12-25 20:04——零本轮引入） |
| 注释面（防自命中登记） | fuzzy.test.ts :78 + viewer-find.test.ts :44 各 1 命中（注释内码点说明文字） | 剥注释口径已防自命中——raw 面命中与 stripped 面差集归因登记（Cognee 在册「文本门先定扫描面」纪律） |

判定：**通过**——UI 功能图标面零命中（NEW=0 增量口径与全量口径双达成）；测试夹具面 = 例外条款在册 + 既有基线零本轮引入（advisory-QA-gate-2 披露）。

### 1.2 路② 紫粉渐变——零命中

| 扫描面 | 核验值 | 归因 |
|---|---|---|
| gradient 声明组合面（剥注释后全 src） | **零命中**（紫族 × 粉族 hex/词族组合声明 0 条；rgb/rgba 紫粉粗判据 0 命中） | 通过 |
| 紫族 hex 名单面（9 色） | **零命中** | 通过 |
| 粉族 hex 名单面（7 色） | 1 命中：global.css :72 `#be185d` = --badge-music-fg（音乐徽标语义前景色） | token 分区（:12-250）内**纯色值**零渐变组合 + COLOR_TOKENS 名单钉死 + 等值红线零触 + 既有基线（0.14.0 批次 C 系在册）——P0-2 判定面（紫粉**渐变**主视觉）非命中；advisory-QA-gate-5 披露 |
| tokens 面 --brand-gradient 同谱口径 | raw 5 处（5==5 台账口径吻合：定义 :38 + 注释引用 :151/:284/:355 + 消费 :519）；定义行逐字 = `linear-gradient(135deg, var(--accent-bright) 0%, var(--accent) 55%, var(--accent-strong) 100%)` | **teal 谱系零紫粉触**（accent 族 = teal 主色）——与往轮登记值同谱 |

判定：**通过**——紫粉渐变零命中（组合面/紫族面/tokens 面三路全零；#be185d 为语义纯色非渐变面）。

### 1.3 路③ AI 模板味文案——用户可见面零命中

| 扫描面 | 核验值 |
|---|---|
| title / aria-label / placeholder 属性值面（全 ts/tsx 剥注释后正则提取，模板词表 26 条中英双语） | **零命中**（用户可见属性值扫描面全量过词表零触发） |
| 空态文案面（EmptyState 十槽位 title/description 实读） | **零命中**——「无匹配的笔记或动作 / 暂无标签 / 暂无快照 / 回收站是空的 / 暂无待办 / 今天没有要复习的卡片 / 今日复习完成 / 本周还没有动静 / 选择一条笔记 / 暂无自定义模板」全为具体工程登记语族中文（零空洞占位零营销套话）；iconNode 全为 Icon SVG 模块（零 emoji 图标联动面） |
| CHANGELOG 三条目新插入段（行 5-31，[0.29.0]/[0.28.0]/[0.27.0]，至 [0.26.1] :32 前） | 模板词表**零命中** + emoji 区段**零命中** + 紫粉 hex**零命中**（三重复扫全零）——用户可见语言（expert-team/iter/轮次编号零出现） |

判定：**通过**——AI 模板味文案零命中（属性面/空态面/CHANGELOG 三条目面三路全零）。

### 1.4 路④ 硬编码颜色——token 分区外零命中（豁免口径在册）

| 扫描面 | 核验值 | 归因 |
|---|---|---|
| global.css token 分区外（:12-250 与 :259-360 之外，剥注释后） | hex 字面量**零命中**（严格于 #fff/#000 豁免口径——与 tokens.test C13/C14 绿态一致：分区外零 hex 含豁免口径字面量文本） | 通过 |
| #fff/#000 豁免命中定位（3 枚） | global.css :17 --surface #ffffff（token 分区内表面 token 定义）/ :35 --on-accent #fff（token 分区内）/ export-html.ts :222 @media print 打印面 #ffffff | 全部落在 P0-3 唯一例外（#fff/#000）豁免口径内 |
| TS/TSX 面 hex（剥注释后） | export-html.ts :196-227（导出 HTML 模板内嵌样式表约 20 枚 hex）+ 测试断言字面量面（tokens.test :168-170 / batch6 :115-116 / export-html.test :191-193——契约值钉死断言合法面） | export-html.ts = **既有基线**（mtime 2026-12-20 01:16 早于 et23 窗）+ 自包含导出模板工程面（导出 HTML 脱离应用渲染须内嵌色值）+ 测试钉死承载；et23 三迭代零新增零触碰——advisory-QA-gate-1 披露（P0-3 严格口径治理面归独立轮授权） |

判定：**通过**——et23 三迭代硬编码颜色零新增（token 分区外零命中 + 豁免口径 3 枚在册 + 既有导出模板面披露）。

### 1.5 路⑤ 依赖红线——runtime 9 / devDeps 12 零新增

node JSON.parse 面（package.json 机械读取）：version **0.29.0**；dependencies **9 枚**（@modelcontextprotocol/sdk / gray-matter / react / react-dom / react-markdown / rehype-raw / remark-frontmatter / remark-gfm / zod）；devDependencies **12 枚**（@types/node / @types/react / @types/react-dom / @vitejs/plugin-react / electron / electron-builder / electron-vite / esbuild / tsx / typescript / vite / vitest）。package-lock.json 零触（mtime 2026-12-12 陈旧——既有漂移面编排者裁定维持零触在册）。打包面缓存全命中零网络（iteration-2/3-notes 登记）。

判定：**通过**——runtime 9 红线 / devDeps 12 零新增复核达成。

### 1.6 U+00D7 三站点残留（advisory-D 沿册）

SearchBar.tsx（search-clear/search-chip-x 两站点）raw/stripped = 0/0；TagBatchDialog.tsx（bulk-chip-remove）raw/stripped = 0/0；MediaPlayer.tsx 豁免面 = 8 处（「{s}×」播放倍速数值记法——非交互关闭面，三站点限定口径外，advisory-D 防误报口径）；判别面（global.css :2505-2509 折叠装饰 U+2023 / diff-row 加减记号 / search-chip-clear 文字动作钮）零触。判定：**通过**——三站点 U+00D7 字符残留零（iter-1 施工后持续态复核成立）。

---

## §2 七维评级表（逐维值 + 证据引用；总档取最低）

> 评级口径 = production-readiness-scorecard.md 七维 × 三档（Bronze 最低可上线 / Silver 生产稳健 / Gold 加固）；证据四源 = rig 面（verdict json + shots）+ 台账面（audit-iter2/iter3 + test-ledger §1-§7）+ 测试面（npm test 独立实跑值）+ 代码面（关键锚实读复核）。

| 维度 | 档位 | 证据引用（四源） | 离下一档差项 |
|---|---|---|---|
| 测试 + 回归 | **Silver** | 测试面：npm test 独立复跑 136 文件/2324 例 exit 0（本轮实跑 Duration 11.39s）+ tsc exit 0；台账面：test-ledger §3 反作弊五禁全过 + §6 增量链 2317→2320→2322→2324 零弱化；代码面：batch7 严格 it( = 7（it1-it7）/ batch6 = 10 / 受保护族 shortcuts 131 / tokens 13 / icon-governance 20 零漂移 + DEF-1 注释平衡 425==425 + token 计数 124/67；rig 面：回归率零（三迭代各轮 exit 0） | Gold 差项：关键路径 pass^k / 变异加固未做（独立测试作者纪律已备——测试设计者 ≠ 落码者零自改断言权承载） |
| 契约 | **Silver** | 台账面：spec §5 契约面清单 13 章 + contract-design.md 接线定稿 + batch4-7 契约守护族（IPC 93 / palette 45 / overlayOpen 22 / 快捷键 131 / tokens 13 / 图标 30 名——全数零新增机械守护绿）；测试面：batch7 it1-it7 源码级 canary 契约钉（三件套/字形/token 计数/词族/台账锚）；代码面：契约计数钉锚实读在位（bulk-pdf-plan :57 toHaveLength(45) / shortcuts :1144-1146 toBe(22)） | Gold 差项：契约破坏 CI 即红（零 git 纪律无 CI 面——镜像 cmp + 机械守护承载等价）+ 版本弃用策略（单用户产品 N/A） |
| 安全 | **Silver**（单用户桌面范围适配） | 测试面：输入校验守护族全绿（url-sanitize 21 例 / siyuan 族 192 例 / note-crypto 10 例 / draft-guard 8 例——2324 例承载）；代码面：依赖红线 9/12 零新增 JSON.parse 自证（§1.5）+ 本地加密面（note-crypto）+ 密钥会话内存口径（et22 OQ6 先例承用）；台账面：扫描脚本仓外纪律 + 缓存零网络 | Silver 判据「授权(RBAC)/限额/输入校验齐」中 RBAC/限额 = 单用户桌面无多租户面（范围纪律 N/A 登记）；Gold 差项：供应链加固/SAST 扫描门未做 |
| 无障碍 | **Silver**（条件——badge 临界两枚豁免有效性重评通过，待用户复核） | rig 面：键盘可达 12 布尔格全真 + 行为等价判定（§3.1）+ 焦点环双底 8 截图 + reduced-motion 双通道实证（§3.3）；代码面：:440-443 全局焦点环 + :455-460 唯一媒体查询 + OutlinePanel :66-67 matchMedia 实读在位；测试面：主阅读面对比度 12:1 在册（audit-iter2 §六）+ icon-governance 20 例 + aria-label/title 词族 verbatim 零改动；台账面：et22 豁免登记 + 本轮复算 delta 0.0000（§3.4） | 条件面：badge-video 4.4481 / badge-lock 4.1550 低于 AA 4.5 线——豁免口径（辅助通道判读）在册待用户复核；否决则本维降 Bronze（OPEN-DECISIONS §二承接项）；Gold 差项：屏读端到端走查未做 |
| 性能 | **Bronze**（诚实披露） | 代码面：virtual-list 16 例（虚拟列表防全量加载）/ 倒排索引测试 / siyuan 超时面守护绿；rig 面：动效时序五类实测 150-250ms token 收敛（iter-3 timing 承载——动效节奏面非库级性能）；台账面：et21 大库响应延期面 OPEN-DECISIONS 续延登记 | Bronze 判据达成（无明显 N+1/全量加载 + 关键页可用 rig 走查承载）；Silver 差项：热点路径定量基准未测（库级渲染/搜索基准零数据——范围纪律未测披露沿册） |
| 可观测 | **Bronze**（范围纪律未测续延） | 代码面：statusMessage 用户可见轻提示机制（StatusBar 5s 自清）+ 错误态承载 + vault-watcher/sync 引擎日志面在册；rig 面：三迭代走查零静默失败（各轮 verdict json 结构化值承载） | Bronze 判据达成（有日志、出错看得见）；Silver 差项：结构化日志 + 关键指标 + SLI/SLO 企业栈 = 单用户桌面范围纪律未测（零施工面——UI 迭代专项零可观测建设） |
| 发布安全 | **Bronze** | 代码面/工件面：回退能力达成——快照回滚锚链五轮零违例（global.css 5355→5611→5647→5730→5756→5864 append-only + 各轮 head-N cmp IDENTICAL 自证）+ release/ 历史谱系 0.1.0→0.29.0 完整 + 三版本双工件 SHA256 在册（本轮复算全吻合 §4.2）+ latest.yml sha512 复验吻合 + 版本单调纪律（0.26.0 装机哈希在册禁同版本换二进制）+ 装机需用户确认门控 | Bronze 判据达成（能回退）；Silver 差项：回滚预案演练面缺席（快照锚结构在位且反复自证，但零演练记录）+ 特性开关 N/A（单用户）；Gold 差项：自动回滚触发零 |
| **总档（取最低）** | **Bronze** | 四维 Silver（测试+回归/契约/安全/无障碍）+ 三维 Bronze（性能/可观测/发布安全——范围纪律未测披露，非缺陷发现） | 与 et22 总档口径一致（OPEN-DECISIONS §二承接登记「总档 Bronze 三维范围纪律未测披露」）；et23 零三维升级证据（UI 迭代专项零性能基准/可观测建设/发布演练面）；商业级 Silver 目标需三维专项补测（advisory-QA-gate-3） |

---

## §3 无障碍复评（含 badge 豁免重评）

### 3.1 键盘可达三元组 12 格口径复核（ledger §4.2①——细格/粗格双层）

- **细格 12 布尔格**（4 承载面 × Tab 落达/Enter 激活/Space 激活，1280 主档）：outline（span.outline-item-text）通过/通过/通过；history（div.history-item）通过/通过/通过；statusLink（span.status-link）通过/通过/通过；videoText（span.status-video-task-text）通过/通过/通过 = **12/12 全真**（rig/iter-1/verdict-data.json face1.w1280 结构化值承载）。
- **960 双宽补面**：四承载面 × 三键 = 12/12 全真（face1.w960——窄档顶栏保存资源钮 unmounted 经 palette 入口起任务登记面）。
- **粗格 3/3**（文件汇总——DESIGN §1.4 口径：大纲/历史/状态栏三处按文件计，状态栏两面合并一处）：OutlinePanel.tsx 通过 / HistoryPanel.tsx 通过 / StatusBar.tsx（两面合并）通过 = 3/3。
- **判定基准 = 行为等价非仅可聚焦**（DESIGN §1.4 设计侧确认两点）：enterMouseEquivalence 四承载面全真——outline Enter 落达目标标题「第二节子节 索引结构」与鼠标点击同结果；history Enter 激活版本二预览（activeIndex 吻合 + previewText 含「版本二」）与鼠标一致；Space 激活聚焦项（activeIndex===focusIndex）+ 预览切换（!==Enter 态）行为等价实证；statusLink/videoText 弹层开启一致等价。键盘激活路径与鼠标点击路径同目标态到达——判定成立。
- 单件合成事件假阴性坑防再犯（Enter = rawKeyDown + char 回车 + keyUp / Space = rawKeyDown 空格键值 + keyUp 三元组口径——iter-1 §8.9 根因链承用）。

### 3.2 焦点环明暗双底（:440-443 全局承载）

- 代码面实读：global.css :440-443 = `:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }` 全局单规则承载——零逐面处理（本轮实读复核在位零漂移）。
- rig 面：四承载面环几何实测 outlineWidth 2px + outlineOffset 2px = 4px 延展全吻合；focusVisible 实证 + --accent teal（浅色 #0d9488 / 暗色 #2dd4bf）明暗双底可见性单规则保证；face2-ring-{outline,history,statuslink,videotask}-{light,dark} 8 截图承载。
- 防碰撞登记：box-shadow vs outline 通道 distinct 零碰撞（DESIGN §1.4 辨析面）；history 行垂直外扩 4px 侵入邻行 padding 带 = outline 不参与布局零影响（layoutUnaffected 通过——rectsBefore/After 相同 [110,164]）。

### 3.3 reduced-motion 双通道（CSS 全局归零 + JS matchMedia）

- **CSS 面**：global.css :455-460 = `@media (prefers-reduced-motion: reduce)` 全文件唯一媒体查询（transition/animation 双 none !important——本轮实读复核在位）；iter-3 rig 补走查：Emulation.setEmulatedMedia reduce 匹配态下 mask/btn/listItem 三面 computed animationName none + animationDuration 0s + transitionProperty none + transitionDuration 0s——全局归零自动覆盖零逐组件处理实证（[S-2] 承诺复核成立）。
- **JS 面**：OutlinePanel.tsx :66-67 实读逐字在位——`window.matchMedia('(prefers-reduced-motion: reduce)').matches` 检查 → `scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' })` 二选一（全渲染层唯一 JS 动效面）；iter-3 rig 差量链闭合：reduce 态 t40=t600=1169（instantLike=true auto 即时）vs no-preference t40=9→t600=1169（smooth 时依）——三元二分支运行时差量实证。
- 双通道结论：CSS 媒体查询自动归零 + JS 组件侧 matchMedia 检查（决策树⑤双通道条款）——U04③/U04④ 承载闭合。

### 3.4 badge 豁免重评（前轮登记口径有效性复核）

**et22 先例定位**（deliverables/expert-team-22/ 在案——对照承载）：
- audit-iter5.md :20——badge 静态族四态全格豁免登记（hover/active/focus/disabled 四格：badge 族 grep 零命中非交互面 cursor default 零状态语义；焦点可达性由全局 :focus-visible 承载 badge 非可聚焦面零 ring 需求；零 disabled 消费语义）。
- audit-iter5.md §二 O-16——徽标 13 类三语义台账 + 临界两枚路径 2 豁免登记（badge-video 4.45 / badge-lock 4.15——WCAG 复算与 DESIGN D-11 实测稿三方全吻合；等值红线零触）。
- qa-report.md :82——对比度 GUI 实测五徽标 = 4.9106 / 4.4481 / 4.59 / 5.1687 / 4.155；临界两枚 fg/bg hex 在册逐字吻合（badge-video #b45309 乘 #fdf0d5、badge-lock #667085 乘 #e7ebf0）——豁免裁定面维持不改（用户复核否决面披露）。
- et23 承接登记：spec.md :178「无障碍豁免在册面（badge-video 4.45/badge-lock 4.15——et22 豁免登记，本轮零对比度施工面不重评，Phase 4 复评义务）」+ OPEN-DECISIONS §二 :20/:37 承接项（本轮 QA 七维评级重评承载——本即本报告 §2/§3.4 承载面）。

**豁免范围/理由/零触声明有效性复核（本轮实读 + 机械复算）**：

| 复核面 | 核验值 | 判定 |
|---|---|---|
| 零触声明（结构面） | et23 三迭代零触 badge 面：U03-③ badge/徽标面零触复核（test-ledger §4.3③ 承载 + iteration-2-notes §8.2 目检）；iter-3 18 组件只读审计零结构触（audit-iter3 §一 :2106-2109 .badge-lock 规则面零改动）；badge token 值所在 token 分区 :64-78 零插入（it3 计数钉 124/67 零漂移自证）——badge 族结构/规则/token 三面零触 | 仍成立 |
| 零触声明（对比度面） | badge 色值 token 零移动（等值红线零触——tokens.test 13 例绿态承载 + COLOR_TOKENS 名单钉死）：--badge-video-bg #fdf0d5 / --badge-video-fg #b45309 / --badge-lock #e7ebf0 / --text-dim #667085（:25）实读在位零漂移 | 仍成立 |
| 复算有效性（确定性 WCAG sRGB 线性化复算——本轮独立重算） | badge-video 浅色 = **4.4481**（在册 4.4481，delta 0.0000）；badge-lock 浅色 = **4.1550**（在册 4.155，delta 0.0000）；暗侧旁证：badge-video 暗 = 8.7869 / badge-lock 暗（#a3adb8 × #2c343d）= 5.5394 健康；badge-music 浅色 = 5.1687（五徽标在册谱系吻合） | 在册值精确有效 |
| 豁免理由不变性 | ①徽标 = 类型/状态辅助通道非核心阅读面（核心阅读面 = 正文 text 档 12:1 在册）②badge-video 4.4481 = 舍入临界（距 4.5 线 0.05）③等值红线零触 + 最小契约面移动纪律——理由链五段（audit-iter5 §二路径 2 豁免登记）零失效面 | 仍成立 |
| 否决权口径 | OPEN-DECISIONS §二承接项状态 OPEN（承接·待用户复核）——否决则无障碍维度降 Bronze → 总档 Bronze（代理裁定口径：用户可随时否决） | 沿册不变 |

**重评结论**：badge/徽标面豁免口径**有效性成立**——豁免范围（四态全格 + 临界两枚路径 2）/ 豁免理由（辅助通道判读五段）/ 零触声明（结构/规则/token/对比度四面）全部仍成立；本轮确定性复算 delta 0.0000 证在册值零漂移。无障碍维度维持 **Silver（条件）** 评级——条件面 = 豁免待用户复核（非本轮施工权面；QA 门禁轮零施工权如实登记）。

---

## §4 全链基线对账表

### 4.1 增量闭合链 2317→2320→2322→2324 逐轮对账

| 轮次 | 文件数 | 例数 | 增量归因 | 证据源（三源同谱） |
|---|---:|---:|---|---|
| baseline（v0.26.1 终态） | 135 | 2317 | 测试先写轮锚定（严格 it( 2296 + it.each 21 双路闭合） | test-ledger §0 + §6 基线行 |
| iter-1（v0.27.0） | 136（+batch7 新建） | 2320（+3 = it1-it3） | batch7 新建 it1-it3 落码即绿 | iteration-1-notes §2.1（136/2320 exit 0 Duration 10.87s）+ ledger §6 实跑行 + CHANGELOG :30 基线句 |
| iter-2（v0.28.0） | 136（恒定） | 2322（+2 = it4-it5） | batch7 it4-it5 追加（单写者切换面——it1-it3 零触） | iteration-2-notes §2.1（136/2322 exit 0 Duration 10.17s——中途 2 败修复后复跑全绿偏差披露在册）+ ledger §6 实跑行 + CHANGELOG :18 基线句 |
| iter-3（v0.29.0） | 136（恒定） | 2324（+2 = it6-it7） | batch7 it6-it7 追加（it1-it5 零触） | iteration-3-notes §2.1（136/2324 exit 0 Duration 11.67s）+ ledger §6 预留行 + CHANGELOG :11 基线句 |
| **本轮独立复跑** | **136** | **2324** | **exit 0（Duration 11.39s——本轮 22:17:49 实跑）** | 本报告 §4.3——不信自报纪律独立复证 |

链判定：**闭合**——135→136 文件恒定（batch7 新建后）+ 2317→2320→2322→2324 增量逐轮 +3/+2/+2 精确对账 + 零弱化（各轮 exit 0）+ batch7 严格 it( = 7（it1-it7）/ batch6 = 10 机械复核吻合 + 测试文件 find 计数 136 吻合。

### 4.2 三版本工件面登记对账（release/ 字节 + SHA）

| 版本 | 工件 | 实读字节 | 在册登记值 | 判定 |
|---|---|---:|---|---|
| 0.27.0 | setup exe | 85,164,650 | 85,164,650（DECISION-LOG :24） | 吻合 |
| 0.27.0 | portable exe | 84,941,313 | 84,941,313（DECISION-LOG :24） | 吻合 |
| 0.27.0 | setup blockmap | 88,950 | 88,950（DECISION-LOG :24） | 吻合 |
| 0.28.0 | setup exe | 85,167,878 | 85,167,878（iteration-2-notes §10.4） | 吻合 |
| 0.28.0 | portable exe | 84,944,500 | 84,944,500（iteration-2-notes §10.4） | 吻合 |
| 0.28.0 | setup blockmap | 88,926 | 88,926（iteration-2-notes §10.4） | 吻合 |
| 0.29.0 | setup exe | 85,170,390 | 85,170,390（iteration-3-notes §10.4） | 吻合 |
| 0.29.0 | portable exe | 84,947,000 | 84,947,000（iteration-3-notes §10.4） | 吻合 |
| 0.29.0 | setup blockmap | 88,965 | 88,965（iteration-3-notes §10.4） | 吻合 |
| 0.29.0 | latest.yml | 367 | 367（iteration-3-notes §10.4） | 吻合 |

**0.29.0 全量哈希复核（本轮独立计算）**：
- setup SHA256 = ee3703b0ed75d1f685f0aa7aee461f2cd4ac2cc96727b93204b064904c38ae31 —— 在册值**精确吻合**。
- portable SHA256 = 5fc17e4e95167fe18e3b42b466c51b2be16e25c976e1fa27d9a64cb9c1bd713e —— 在册值**精确吻合**。
- blockmap SHA256 = 235d52ad900319d58c1ce68dec2bc2d43c5fc0e00f011c15cbc6e032b737a635 —— 在册值**精确吻合**。
- latest.yml sha512（base64）实算 = s2k4NQNLHrMxhww2SNr9+SKI4maF1/GiFHGAYV31DVQjetJaFPgk/4ZqII49UPPHkRJ1wNFpg3lfdpDQ/D3g/w== —— 与 latest.yml 登记值**逐字吻合**；size 字段 85,170,390 = 实读字节吻合；version 0.29.0 吻合。
- 0.27/0.28 字节抽验全吻合（上表）；SHA256 抽验口径 = 0.29.0 全量（任务书口径承用——0.27/0.28 在册 SHA256 值 iteration-2-notes §10.4 登记面在案备查）。

### 4.3 测试/类型/镜像三路独立复跑

- **npm test**：136 文件 / 2324 例全绿 **exit 0**（Start 22:17:49，Duration 11.39s——本轮独立实跑，PATH 前缀 node-v26 口径）。
- **tsc --noEmit -p tsconfig.json**：**exit 0** 零诊断（本轮独立实跑）。
- **batch7 cmp 与快照 iter-3/pre 纯追加三路**：① head -c 34425 源面 | cmp 快照面 = **IDENTICAL**（既有内容零改——快照 294 行 / 34,425 B 在册值吻合）② 源面 wc 363 = 登记值（45,115 B；无尾换行口径——尾字节 0x3b od 核验）③ 源面 mtime 21:55:31 在 iter-3 施工窗内（收尾窗零写入）。global.css 旁证：head -5756 vs 快照 iter-3/pre（wc 5756）= **IDENTICAL** + 源面 wc 5864 = 5756 + 108（空行 1 + 分区 107）纯追加吻合。
- **batch6 it10 DEF-1 钉**：注释平衡 node split 口径 425==425 BALANCED（与 iteration-3-notes §2 登记值吻合）。

---

## §5 零触自证（门禁轮零源码施工）

| 核验面 | 核验值（本轮 22:16:57 起点窗） | 判定 |
|---|---|---|
| src mtime 窗 | find src -newermt 本轮起点 = **0 命中**（339 文件非空自证） | 零源码施工 |
| deliverables mtime 窗 | 本轮起点后命中 = **仅本报告面**（qa-gate-report.md——快照面零新增；扫描脚本落 %TEMP% 仓外零入仓） | 报告面仅 |
| 根配置五件 | package.json 22:09:28（= v0.29.0 bump 窗前编辑——窗外）/ vitest.config 12-23 / tsconfig ×3 12-10 / electron.vite.config 12-10——全窗外 | 框架配置零触 |
| 双根判定面（路径式豁免 ! -path */.kbmeta/*，et23  era 窗 20:00 起） | E:/tool/zsk **0 命中** + 联接目标（E:\workspace\笔记本知识库\知识库数据）**0 命中**；豁免面登记 47+14 命中（用户驻留实例 .kbmeta 元数据活动——豁免面非判定面） | 真实库零触达 |
| 装机版 | C:\Program Files\LocalKnowledgeBase 窗内 **0 命中**（76 文件非空自证） | 装机版零触 |
| 用户 6 PID | PowerShell Get-Process 权威 = **2964,6168,15096,20436,24784,28460 六枚完好**（与在册集合精确一致——绝禁杀纪律全程遵守） | 用户实例完好 |
| 进程残留 | electron.exe = 0（开发残留零） | 零残留 |
| git 面 | 本轮**零 git 命令**（零提交零写操作——快照 = 回滚锚点纪律承用） | 零 git |
| 安装/关机面 | 零安装动作 + 不关机 | 纪律达成 |

---

## §6 Advisory 登记（零施工权面——归编排者/用户裁定）

| 编号 | 建议项 | 理由/落点 |
|---|---|---|
| advisory-QA-gate-1 | export-html.ts 导出模板面硬编码色值治理披露 | 既有基线（mtime 12-20 早于 et23 窗）+ 自包含导出模板工程必然（导出 HTML 脱离应用渲染须内嵌色值）+ export-html.test :191-193 测试钉死承载；et23 P0 门禁口径 NEW=0 增量达成零本轮引入；若需纳入 token 治理面 = 独立轮显式授权（零施工权面如实登记） |
| advisory-QA-gate-2 | emoji 测试夹具面 4 文件登记 | UGC 模拟例外条款（P0-1：emoji 允许出现在用户生成内容）+ 代理对码点完整性功能测试面双重合法；既有基线 mtime 归因零本轮引入；UI 代码面零命中门禁值不受影响——例外口径与功能面双通道披露防未来轮误判 |
| advisory-QA-gate-3 | 三维范围纪律未测续延（性能/可观测/发布安全） | et23 零升级证据（UI 迭代专项零性能基准/可观测建设/发布演练面）；总档 Bronze 与 et22 口径一致非缺陷发现；商业级 Silver 目标需三维专项补测（性能库级基准 / 可观测栈范围裁定 / 回滚演练）——归编排者排期裁定 |
| advisory-QA-gate-4 | badge 临界两枚豁免待用户复核 | 本轮有效性重评通过（零触四面 + 复算 delta 0.0000 + 理由链五段零失效）；OPEN-DECISIONS §二承接项状态沿册 OPEN——否决则无障碍维度降 Bronze → 总档 Bronze（否决权在用户） |
| advisory-QA-gate-5 | #be185d 音乐徽标语义色披露 | 粉族名单命中但 = token 分区内纯色值零渐变组合（P0-2 判定面紫粉渐变非命中）+ COLOR_TOKENS 钉死 + 既有基线（0.14.0 批次在册）——披露防未来轮紫粉名单复扫误报 |

---

## §7 诚实边界声明

- 本轮 = 门禁终审轮零施工权：全部核验面 = 只读机械扫描 + 独立复跑 + 文档对账；零源码零测试代码零 CSS 改动零 GUI 动作零 git 零安装零关机。
- rig 证据面 = 既有轮（iter-1/iter-2/iter-2-b1/iter-3）GUI 实测承载（verdict json 四件 blocked 全空 + shots 16/6/2/14 张计数复核吻合）——本轮零 GUI 动作，不以「结构断言绿」冒充「UI 验证绿」（rig 实测面 = 各迭代 rig 门禁轮承载，本轮复核其结构化值与登记值一致性）。
- reduced-motion 系统级「显示动画」开关实证 = CDP 仿真态承载（iter-3 §9.7 登记边界沿册）——仿真态下 matchMedia/CSS 零动效实证成立，OS 级真实开关切换 = 未执行面。
- 七维评级 = scorecard 口径机械评级：三维 Bronze 为范围纪律未测披露非缺陷发现；无障碍 Silver 为条件评级（badge 豁免待用户复核）——评级值随用户复核结果联动（advisory-QA-gate-4）。
- badge 豁免重评 = 在册口径有效性复核（辅助通道判读 + 确定性复算），非 WCAG 符合性声明——badge-video 4.4481 / badge-lock 4.1550 客观低于 AA 4.5 线，豁免 = 产品级辅助通道裁定（等值红线零触 + 用户否决权在册）。
- CHANGELOG 三条目扫描段 = 行 5-31（[0.26.1] :32 前）——用户可见文案面扫描范围登记；0.26.x 及更早条目为往轮承载面非本轮门禁面。
- 测试夹具 emoji 命中 = raw 扫描面归因披露（先剥注释防自命中口径下代码面零命中为门禁值）——不依赖「.md/.test.ts 非 UI 代码」豁免，以 P0-1 UGC 例外条款 + 既有基线 mtime 归因双通道承载。

---

## §8 RoleVerdict（结构化裁决——QA 门禁终审轮）

```
verdict: pass
blocking: []
  （零阻断面——P0 五路终审全达成：emoji UI 代码面零命中（测试夹具面 UGC 例外条款 +
   既有基线归因在册）/ 紫粉渐变零命中（组合面 + 紫族面 + tokens 面三路全零，#be185d
   语义纯色非渐变面披露）/ AI 模板味零命中（属性面 + 空态面 + CHANGELOG 三条目面三路
   全零）/ 硬编码颜色零新增（token 分区外零命中 + 豁免 3 枚在册 + export-html 既有
   基线披露）/ 依赖红线 runtime 9 devDeps 12 零新增（JSON.parse 自证）；U+00D7 三站点
   残留零 + MediaPlayer 豁免面 8 在册；七维评级总档 Bronze（四维 Silver + 三维范围
   纪律未测续延——与 et22 口径一致非缺陷发现）；无障碍复评达成（12 布尔格全真 +
   行为等价判定 + 焦点环双底 + reduced-motion 双通道 + badge 豁免有效性重评通过）；
   全链基线对账闭合（2317→2320→2322→2324 三源同谱 + 三版本工件字节 SHA 全吻合 +
   npm test 136/2324 exit 0 独立复跑 + tsc exit 0 + batch7 纯追加三路）；零触纪律面
   全过（src 窗 0 命中 + 双根判定面 0+0 + 装机版 0 + 用户 6 PID 完好 + 零 git +
   零安装不关机）。）
advisory:
  - {建议项: advisory-QA-gate-1 export-html 导出模板面硬编码色治理披露, 理由: 既有
    基线 mtime 12-20 早于 et23 窗 + 自包含工程必然 + 测试钉死承载；治理需独立轮授权}
  - {建议项: advisory-QA-gate-2 emoji 测试夹具面 4 文件登记, 理由: UGC 模拟例外条款
    + 代理对完整性功能面双合法 + 既有基线归因；防未来轮误判}
  - {建议项: advisory-QA-gate-3 三维范围纪律未测续延, 理由: 性能/可观测/发布安全零
    升级证据——总档 Bronze 沿 et22 口径；商业级 Silver 需三维专项补测归编排者排期}
  - {建议项: advisory-QA-gate-4 badge 临界两枚豁免待用户复核, 理由: 本轮有效性重评
    通过（复算 delta 0.0000 + 零触四面 + 理由链零失效）；否决权在用户——否决则总档
    Bronze 维持（无障碍维度降档）}
  - {建议项: advisory-QA-gate-5 #be185d 音乐徽标语义色披露, 理由: 粉族名单命中但
    纯色值零渐变组合非 P0-2 判定面——防未来轮紫粉复扫误报}
evidence:
  - {artifact_ref: deliverables/expert-team-23/docs/qa-gate-report.md, line: "§1-§8",
    说明: 本轮产出全量承载（P0 五路核验值 + 七维评级表 + 无障碍复评含 badge 豁免重评 +
    全链基线对账表 + 零触自证 + advisory 5 件 + 诚实边界 7 条）；本文自身过 P0 扫描
    （成文后补扫——Cognee 在册「交付文档本体 emoji 门」纪律）}
  - {artifact_ref: P0 五路扫描, line: "§1.1-§1.6", 说明: 全 src 339 文件剥注释扫描——
    emoji UI 代码面 0 / 紫粉组合面 0 + 紫族 hex 0 / 模板味属性面 0 + 空态面 0 +
    CHANGELOG 31 行段 0 / token 分区外 hex 0 + 豁免 3 枚 / deps 9+12 JSON.parse /
    U+00D7 三站点 0+0 + MediaPlayer 豁免 8；脚本 %TEMP%\et23-qa-gate\p0-scan.cjs 仓外}
  - {artifact_ref: 七维评级, line: "§2", 说明: 测试+回归 Silver / 契约 Silver / 安全
    Silver（单用户范围适配）/ 无障碍 Silver（条件——badge 豁免待用户复核）/ 性能
    Bronze（热路径基准未测）/ 可观测 Bronze（企业栈范围纪律）/ 发布安全 Bronze（回退
    能力达成演练缺席）/ 总档 Bronze 取最低——四维 Silver + 三维未测续延}
  - {artifact_ref: 无障碍复评, line: "§3.1-§3.4", 说明: 键盘 12 布尔格全真（细格）+
    3/3（粗格）+ 行为等价四承载面 enterMouseEquivalence 全真；焦点环 :440-443 实读
    在位 + 环几何 2px+2px 四承载面吻合 + 双底 8 截图；reduced-motion CSS :455-460 +
    JS OutlinePanel :66-67 双通道实证；badge 豁免 et22 先例定位（audit-iter5 :20 +
    §二 + qa-report :82）+ 复算 badge-video 4.4481 / badge-lock 4.1550 delta 0.0000 +
    暗侧 8.7869/5.5394 健康 + 零触四面成立}
  - {artifact_ref: 全链基线对账, line: "§4.1-§4.3", 说明: 增量链 2317→2320→2322→2324
    三源同谱（ledger §6 + 各轮 notes 门禁值 + CHANGELOG 基线句）；三版本工件字节 10 项
    全吻合 + 0.29.0 SHA256 三枚精确吻合 + latest.yml sha512 base64 逐字吻合；npm test
    136/2324 exit 0（Duration 11.39s 本轮实跑）+ tsc exit 0 + batch7 head -c 34425 cmp
    IDENTICAL + wc 363 + mtime 窗内三路 + global.css head-5756 IDENTICAL + DEF-1
    425==425}
  - {artifact_ref: 零触自证, line: "§5", 说明: src mtime 窗 0 命中 + deliverables 窗
    内仅报告面 + 根配置五件窗外 + 双根判定面 0+0（路径式豁免，豁免面 47+14 登记）+
    装机版 0（76 文件非空自证）+ 用户 6 PID [2964,6168,15096,20436,24784,28460]
    PowerShell Get-Process 完好 + electron 残留 0 + 零 git + 零安装不关机}
  - {artifact_ref: rig 证据面复核, line: "§2/§3/§4", 说明: 四件 verdict json（iter-1/
    iter-2/iter-2-b1/iter-3）blocked 全空 + shots 计数 16/6/2/14 吻合 + iter-1 face1
    12 布尔格结构化值提取全真 + closing residue 用户 6 PID 完好 + dualRoot
    zero-touch-pass；台账面 audit-iter2（17 行 × 八列 100% + B1 登记卡）+ audit-iter3
    （18 组件 × 四栏 72 格 100% 豁免零）+ test-ledger §1-§7 全量对账}
  - {artifact_ref: 遇坑与根因, line: "§1.1/§7", 说明: 本轮新坑一枚 = P0 emoji 扫描
    测试夹具面命中归因（现象 = 全量扫描 4 文件 8 码点命中；根因 = UGC 模拟数据面 +
    代理对完整性功能测试面非 UI 功能图标 + 既有基线 mtime 归因；方案 = 例外条款 +
    基线归因 + UI 代码面零命中三通道判定，raw/stripped 差集注释面防自命中登记）——
    Cognee 沉淀面；沿册坑零再犯（ugrep 口径 / wc 尾换行 / 先剥注释 / %TEMP% 权威 /
    PowerShell 进程权威）}
```

—— 严过关（测试工程师）· expert-team-23 Phase 4 QA 门禁终审轮 · 2026-12-25 · 本文零源码零测试代码零 CSS 改动（轮级门禁面零施工权；产物只写本报告面；DECISION-LOG 非本轮写面——编排者职责）