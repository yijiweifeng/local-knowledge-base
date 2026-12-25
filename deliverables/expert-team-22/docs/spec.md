# Spec - LocalKnowledgeBase UI 迭代升级专项 v0.22.0→v0.26.0（expert-team-22）

> 生成日期：2026-12-25（Phase 1.5，编排者生成）
> 基于：prd.md（430 行）+ architecture.md（333 行，含 ADR-22-01 路线基线/ADR-22-02 热区单写者制）+ uiux.md（424 行）——三文档门禁全 PASS+一致性核验通过
> 状态：**已确认（代理）**——用户确认交互未获响应，按代理裁定口径采「确认+推荐序 U01→U05」推进；**待用户复核**，否决=打回修正
> 图标库锁定声明：仓库内 SVG vendoring 图标模块 icon-paths 四文件 **30 名**（core 20+objects 8+media 2；IconName 编译期白名单+icon-governance 20 例守护（2026-12-25 勘误：机械锚定严格 it( 计数权威，原「22 例」陈旧——DECISION-LOG 勘误落册））——P0-1 零 emoji，**本轮零新增图标名**

---

## 1. 产品定义

- **一句话描述**：LocalKnowledgeBase（纯本地知识库桌面 APP，Electron 33+React 18+纯 TS core）UI 迭代升级专项——5 迭代×5 版（v0.22.0→v0.26.0），每迭代一主题一版，四维度全入（①视觉 token 层/②布局与信息架构/③组件精细化统一/④交互反馈与动效），在既有纸白+teal token 体系上迭代升级而非推倒重来。
- **目标用户**：单人自用主理人（Windows 装机面，1280+ 主场景，960px 硬边界）；品类对标面=笔记类+工艺对标（GitHub 开源笔记项目+热门笔记产品+Linear/Raycast 工艺参照）。
- **核心问题**：四维度 UI 工艺债——OBS-2~7 五项在册观察面（新建零自动聚焦/TabBar 溢出尾置钮出视框/动作行 18 钮三行折行/palette 同标题不可辨/960 顶栏静默隐藏）+ token 使用规则空白（高度/焦点/对比度无台账）+ 组件状态族散建（五族四态覆盖未审计）。

## 2. MVP 范围（锁定——不在此列表的功能一律不做）

| 迭代 | 版本 | 主题（维度/RICE/E） | 范围边界（触达面） | 验收摘要（详见 §9.2） |
|---|---|---|---|---|
| iter-1 | v0.22.0 | U01 焦点与输入流精细化（④/4.27/E3） | store.ts createBlankNote 函数体一行级增量（OD-22-P1 小改例外核准——置位 pendingEditorCursor: 0 零新增字段，模板路径三元语义零改动）+ global.css（组间发丝界单规则 append）[2026-12-25 设计终稿收敛勘误：MarkdownEditor.tsx/CommandPalette.tsx 组件面零改动（消费门控 :208-222/palette-row 词族既有——热区独占面维持，原预估面按 DESIGN.md §1 终稿收敛为组件面零触）] | 新建即写 30 字符零丢失；palette 两行可辨；45 恒定 |
| iter-2 | v0.23.0 | U02 视觉 token 层精细化（①/2.13/E3） | global.css token 分区 append-only（高度规则注释族/焦点环候选/对比度修正登记）+ 审计台账文档；组件面只读审计 | 13 例零弱化；焦点覆盖 100% 台账；对比度实测表；elevation 明文规则 |
| iter-3 | v0.24.0 | U03 动作行与顶栏信息架构治理（②/3.20/E4） | ViewerEditor.tsx（动作行三段分组+常驻/溢出分界）+ App.tsx（topbar 显式降级）+ global.css + **OverflowMenu 新组件（~100 行级，自构轻量容器）** | 1280 动作行 ≤2 行；960 零静默隐藏；title verbatim；层序零碰撞 |
| iter-4 | v0.25.0 | U04 TabBar 溢出承载精细化（②/2.40/E2） | TabBar.tsx（尾置分屏钮 sticky 承载）+ global.css（.tab-bar 族 append） | 溢出态钮恒在视框内+垫层零露底；title 三分支零触碰；960 零退化 |
| iter-5 | v0.26.0 | U05 组件状态精细化统一（③/1.80/E4） | global.css 五族四态矩阵收敛 + 50 组件 className 引用审计（读多改少）+ EmptyState/kbd 复查 + 审计台账 | 四态覆盖率 100% 或逐格豁免；badge/kbd/EmptyState 零弱化；双底零漂移 |

- E 合计 16；施工序=依赖序成立链：U01（行为面零分区改动）→U02（token 地基 append，O-1 elevation 词族供给）→U03（消费 elevation+溢出词族，overlayOpen 21→22 受控）→U04（复用 iter-3 溢出/钉住词族）→U05（收敛收官消费全部新 token）。
- 排期纪律：**默认全串行 1→5 最稳**（architecture §9.3；global.css 单点热区单写者制 ADR-22-02）；唯一建议并行对=分区正交+纯新建组件面（Phase 3 编排裁定，分区切分细则 OD-2 于 iter-1 派发前由架构师出具）。
- Backlog 登记（零施工）：U06 对话框骨架/U07 动效规则表（uiux §6.3 四类草案为输入）/U08 阅读排版/U09 感知层/U10 列表行节奏——触发条件见 §3。

## 3. 明确不做（Out-of-Scope — 锁定）

> 每条带原因防范围蔓延。开发中如有人提出以下功能，直接拒绝。

| 不做的功能 | 原因 | 何时考虑 |
|---|---|---|
| ItemList.tsx 任何触碰（U10 未排期） | 热区冷却——往轮已四迭代触碰（R2 纪律精神）；密度三档/行高四值已 rig 标定 ±20% 带全落，精修边际低 | v0.27 候选或 rig 走查列表违和实证 |
| U06 对话框族统一骨架（独立交付） | U05 五族收敛已覆盖 dialog 骨架主干；残余面（入场动效统一）与 U07 同批承载更优 | v0.27（与 U07 同批） |
| U07 动效规则表（独立交付） | 双收敛件同批使 iter-5 过载（E 合计 8 超 M+L 档）；规则表草案已在册（uiux §6.3） | v0.27 候选或用户动效体感痛点提出 |
| U08 阅读排版精细化 | 行高四值已标定（rig ±20% 带零修正义务），边际收益低 | rig 走查阅读区违和实证 |
| U09 加载与空态感知层 | C=60%——骨架面与 C120 虚拟窗/C121 分片调度碰撞风险中高 | v0.22+ 大库浏览器面（D-2）复测后感知痛点实证则升排 |
| palette 动作新增（45 恒定） | 零动作增量主题优先（OD-6 约束）；新增=受控三点套+独立 D6 裁定，不得援引先例自动放行 | 个别需求时独立受控裁定 |
| 图标名新增（30 名锁定） | icon-governance 名单守护；溢出钮一律复用既有名（chevron-down/menu-list 实存 core:118/:20）或纯文本钮先例 | 受控预授权先例（C95 message-square 29→30）同型裁定 |
| IPC 频道新增/MCP 工具增量/存储面新增/prefs 键新增 | 纯渲染层 UI 专项性质；契约面零新增为设计目标 | — |
| store 状态字段新增 | ADR-003 状态分层+store.ts 零触碰红线；新状态=组件本地态或 lib 信号源族（C-19 纪律） | — |
| 键位面改动（9 枚+全局 Ctrl+Alt+J） | shortcuts 131 例受保护；UI 主题不含键位 | 新键位须过注册表冲突预检 |
| 退场状态机/spring 物理/FLIP 布局过渡/scroll-linked 特效 | CSS-only 边界（零依赖红线+动效硬纪律 uiux §6.3「不做清单」；退场=React 条件渲染即时卸载先例） | 词汇参照登记不引入 |
| 埋点交付面 | prd §13=假设验证输入而非承诺交付面（单人产品 Bronze 差距披露先例） | 如需假设验证数据另行排期 |
| v0.26.0 装机 | 装机需用户确认纪律（全程仅打包不装机） | 收官时用户确认 |
| git 提交 | 零 git 环境——快照=回滚锚点（iter 镜像纪律）；提交待补披露沿用 | git 环境恢复 |

## 4. 技术架构（锁定 — 含版本锚定；零新增依赖红线 runtime 9 枚）

| 层 | 技术 | 实际版本（锚定） | 锁定原因 |
|---|---|---|---|
| 运行时 | Electron | 33.4.11（已安装） | 现网装机面一致；零升级 |
| 前端框架 | React + electron-vite | React 18 / 三入口（main/preload/renderer） | 既有体系零翻案 |
| 领域层 | 纯 TypeScript core（无 Electron 依赖） | src/core（应用与 MCP 同源） | 本轮零触碰（纯渲染层专项） |
| UI 组件 | 零 UI 框架零组件库——手写全局类名体系 | global.css 单文件 5355 行/648 类选择器/14 分区标记 | ADR-22-01：第三方组件库否决+推倒重来否决；迭代升级定位 |
| 样式 | 纯 CSS + :root token 分区 + 暗色覆盖分区 | global.css:11-303（token 分区）/:201-302（dark）/:303（结束标记） | append-only 分区纪律；ADR-22-02 单写者制 |
| 动效 | CSS-only（keyframes 五枚既有+过渡族五属性+reduced-motion 全局归零） | :397-402 唯一媒体查询 | 零动效库依赖；思源可降级承诺更彻底形态 |
| 图标 | 仓库内 SVG vendoring（path 几何数据，双层许可登记 Tabler MIT/Lucide ISC） | icon-paths 四文件 30 名 | P0-1；代码级 vendoring 非 npm 依赖 |
| 测试 | vitest + tsc --noEmit | 基线 134 文件/2307 例全绿 | PATH 前缀 E:\tool\node-v26\node-v26.15.1-win-x64 |
| 构建打包 | electron-vite build + electron-builder | 24.13.3（wrapper 口径 defaultApp=true+noAsar=true） | npx 直连不可用在册；nsis+portable 双 target |
| 版本锚定 | 五次连续 minor bump | 0.21.0→0.22.0→0.23.0→0.24.0→0.25.0→0.26.0 | 任务书「每迭代独立发一版」（OQ6 代理裁定口径） |

- 路线基线（ADR-22-01）：A token 深化/B 组件精细化/C CSS 分层治理/D 动效精细化四路线全可行零依赖可达；本轮排期取 A→(B)→收敛链（§2 施工序）。
- 性能守护（architecture §4）：C120 虚拟窗/C121 分片调度接线面零退化；唯一联动义务=行几何变化触发 rig 行高四常量重标定（±20% 带）；万条检索 <1s 基线零退化；先测后改纪律沿用。

## 5. 契约面清单（锁定 — 零新增为设计目标；唯一受控增量=overlayOpen 21→22）

| 契约面 | 现值（锁定） | 本轮口径 | 守护锚 |
|---|---|---|---|
| runtime 依赖 | 9 枚 | 零新增（五迭代全 UI 面达成） | package.json deps 面零触自证（Object.keys length=9） |
| palette 动作数 | 45 | 零新增（恒定） | bulk-pdf-plan.test.ts:54-57 精确钉+kbd-hints 例7 顶格钉 |
| overlayOpen 层序 | 21 项 | **21→22 受控（唯一增量=U03 溢出容器）**：closeTopLayer 插位+层序守护链零弱化；若 Phase 2 定稿改零浮层备选（双档布局案 c）则 21 恒定 | batch 层序守护链；D2 组合案代理裁定在册 |
| IPC 频道 | 93 | 零新增（纯渲染层） | batch4-contract-guards 钉 |
| MCP 工具 | 18 | 零增量（回归口径） | 双端同源回环 |
| 版本常量 | PREFS_VERSION=4 / INDEX_FILE_VERSION=1 / SRS_VERSION=1 | 零触 | batch4-contract-guards 钉 |
| 快捷键 | 应用内 9 枚+全局 Ctrl+Alt+J | 零触碰 | shortcuts.test 131 例 |
| 图标名单 | 30 名 | 零新增 | icon-governance :347-358 名单+:496 覆盖断言（20 例——勘误：原 22 陈旧计数，机械严格 it( 计数权威） |
| tokens | 13 例守护 | 零弱化+只增不改（新 token 全落分区内+COLOR_TOKENS 暗色名单同步义务） | tokens.test :81/:144-271/:166 等值红线 |
| 行高四值 | 64/108/116/26 | 零改动（行几何变化=rig 重标定义务 ±20% 带） | constants.ts:274-280+virtual-list 16 例 |
| store 状态字段 | 三档表（ADR-003） | 零新增（组件本地态/lib 信号源族） | 状态字段零新增红线（2026-12-25 勘误：原表述「store.ts 2347 行零触碰」红线意图=字段零新增；函数体行为增量例外=OD-22-P1 裁定核准面——iter-1 置位一行级） |
| 主题三态机制 | light/dark/system→data-theme 二值 | 零触碰（新增颜色 token 须暗色覆盖同步） | App.tsx:229-239+global.css:194-200 头注 |
| title/文案词族 | 动作行 18 钮+分屏钮三分支+组头微标签 | verbatim 零改动（分组只动排布不动文案） | rig verbatim 验收面 |

## 6. 存储清单（锁定 — 零新存储面）

- 零新 prefs 键；零新 userData 面；知识库目录结构零改动（.kbmeta/prefs.json 结构不变）；零数据库面（自研倒排索引零触碰）。
- 埋点面=非交付面（§3）；trackEvent 若后续排期沿 C95 纪律（默认关闭/仅 userData/不出网/不入知识库目录/不采集正文）。
- **真实库 E:\tool\zsk 与 E:\tool\zsk\data（junction→工作区 知识库数据，33.3GB）全程零触达**——金丝雀隔离为唯一启动面；ZERO_TOUCH_CONFIRMED mtime-in-window 扫描为终审法。

## 7. 视图清单（锁定 — 新增/改动组件与入口）

| 面 | 类型 | 迭代 | 规格要点 |
|---|---|---|---|
| OverflowMenu 轻量容器 | **新组件** | iter-3 | ~100 行级；复用 palette-row 词族（行形态/组头 micro 标签/active 态同谱）；三段分组承载（面板组/动作组/主操作组——常驻高频+低频入溢出）；z-index 与 overlayOpen 22 槽层序零碰撞；Esc 可关；钮图标 chevron-down/menu-list 既有名或纯文本「更多」先例；高度=--shadow-md+1px --border（消费 O-1 elevation 规则表） |
| MarkdownEditor.tsx | 改动 | iter-1 | pendingEditorCursor 机制扩展——普通新建路径置位（光标落位 0 语义）+focus；模板 {{cursor}} 路径语义零改动；draft-guard 受保护面零弱化 |
| CommandPalette.tsx | 改动 | iter-1 | OBS-5 主案=组间发丝界（纯 CSS append 零结构触）；次案 badge-act 触发条件=rig 复测仍不可辨；.kbd 键帽族案 B 零退化；palette 计数 45 恒定 |
| ViewerEditor.tsx | 改动 | iter-3 | 动作行 18 钮三段分组重排+常驻/溢出分界（容量算式依据：btnSumW 1276.6/rowW 633≈2.02 纯分组不足须组合案）；title 词族 verbatim；五条件条件渲染矩阵零触碰 |
| App.tsx | 改动 | iter-3 | topbar 960 显式降级——案 c 披露登记首选（D5 代理裁定）；若显式承载=主操作组保留+次级入 palette 等价+d1 状态栏轻提示通道（文案定稿前提=palette 覆盖度核验）；静默隐藏零容忍 |
| TabBar.tsx | 改动 | iter-4 | 尾置分屏钮 sticky 承载（D1 代理裁定）+实色 --surface 垫层+左发丝线候选 A（渐变遮罩 B=增强候选登记；投影 C 否决）；缝隙补偿施工细节 Phase 2 登记；title 三分支文案零触碰 |
| global.css | append 链 | 全部 | 五迭代 append-only 链（上轮先例）；分区归属切分细则 OD-2 iter-1 派发前出具；token 分区只增不改；每迭代 P0 增量扫描 NEW=0 |
| 审计台账文档 | 新文档面 | iter-2/5 | U02：焦点审计表/对比度实测表（31 对 [D-11] 基线）/elevation 使用规则表；U05：五族四态矩阵/O-16 徽标分类学/O-12 卡片配方台账 |

## 8. 设计 Token（锁定 — 零基调改动；只增不改）

- **基调**：维持纸白+teal 不换（uiux §6.1 四论据：tokens.test 等值红线+13 例守护/color-palettes 第 14 套同值同源/深色侧实测健康/Product 寄存器克制纪律）。
- **token 新增（append-only，全部落 token 分区内）**：
  - `--font-body`（O-4）：值=既有栈逐字（"Segoe UI"/"Microsoft YaHei"/system-ui/-apple-system，global.css:331 迁移 var 引用）；--font-display 不增设（单字族纪律登记）；
  - elevation 使用规则=**注释族**（O-1）：五枚既有阴影 token（--shadow-xs/sm/md/lg+--ring）零新增，规则表补「何时用哪枚」（按钮常驻 sm/卡片发丝优先/浮层候选 md+1px border/对话框 lg+mask/选中内环 inset）；
  - focus-ring 候选（O-2）：U02 审计产出，若新增须 COLOR_TOKENS 暗色名单同步义务。
- **对比度修正候选（D6/D7，Phase 2 design-tokens 定稿）**：btn-primary 底色→--accent-strong 消费面改引（值不动；5.47:1 达标；rig 明暗双底对照义务）；text-faint 治理 b1 新增专属元信息 token（append+暗色覆盖+名单同步，设计侧倾向）vs b2 消费面上调 --text-dim——Phase 2 终裁。
- **动效零新 token**：既有 --duration-fast 150ms/--duration-base 250ms/--motion-distance-sm/--motion-translate-md/--motion-scale-press 0.98/--ease-out/--ease-standard；新增动效面一律引既有 token+reduced-motion 自动覆盖（:397-402 零逐组件处理）。
- **硬纪律**：分区外零 hex 字面量（tokens.test 守护）；P0-2 禁紫粉渐变（--brand-gradient teal 族组装型零触碰）；色值表述以 token 变量名指称；字号阶梯 10 档+reader 三档零触碰。
- Phase 2 细化件（DESIGN.md+design-tokens.json/css）以本章为约束面，**不得超出本章范围**（范围检查门禁）。

## 9. 验收标准（锁定 — EARS；QA 测试以此为唯一依据）

### 9.1 批次级通用（每迭代必过，沿往轮口径）

1. Given 任一主题实现完成，When `npm run typecheck`+`npm test` 全量，Then 零类型错误且测试全绿（受保护基线 17 族零弱化，134 文件/2307 例起点只增），且每迭代一主题一提交一版。
2. Given 任一 UI 改动，When 960px 最窄+1280px 常规双档走查（rig 硬边界），Then 无竖排挤压无溢出遮挡、明暗双主题+system 态达标、图标统一 SVG 30 名内零新增非 emoji。
3. Given 任一契约面，When 核对计数，Then palette 45 零新增/overlayOpen 21→22 仅 iter-3 一处受控/IPC 93/MCP 18/版本常量三枚/runtime deps 9 全数吻合。
4. Given rig 走查，When 执行（隔离 userData+种子库+PID-scoped 树杀），Then 真实库 E:\tool\zsk 与 data 联接前后全等（mtime-in-window 扫描零命中）。
5. Given 任一主题，When P0 三禁增量扫描（emoji 功能图标/紫粉渐变/AI 模板味文案），Then NEW=0（pre 镜像对照法沿往轮）。

### 9.2 主题级验收（五迭代排期件——EARS 逐条锁定）

**U01（v0.22.0）**：①Given 普通「新建笔记」进入编辑态，When 立即键入（rig 冷启动功能地图同法 30 字符档），Then 字符零丢失零等待（基线 0/30→目标 30/30）且模板路径新建行为零改动。②Given palette「加密」过滤下动作行与占位笔记行并存，When 扫视，Then 两族可辨（发丝界主案）且 45 恒定、.kbd 案 B 零退化。③Given Esc/注册表层序，When palette 与编辑器焦点交互，Then closeTopLayer 21 槽口径零触碰。④Given draft-guard 受保护面（8 例），When 焦点扩展落地，Then 零弱化。

**U02（v0.23.0）**：①Given token 分区 append，When tokens.test 全量，Then 13 例零弱化且「分区外零 hex/rgba」断言保持。②Given 全交互面焦点审计，When 键盘 Tab 遍历（列表/工具条/palette/对话框/表单），Then focus 可见性覆盖率 100% 登记台账（每面引 token 或登记豁免）。③Given 对比度实测，When text-faint/badge 小字面明暗双底实测，Then 高风险面清单落盘+修正项走受控（31 对 [D-11] 基线输入）。④Given 高度规则表，When 卡片/浮层/对话框/下拉面复核，Then 每面阴影选型引明文规则零临场。体感锚：双底扫视无违和（rig 对照截图零漂移证据）。

**U03（v0.24.0）**：①Given 1280px 窗口，When 查看动作行，Then 行数 ≤2（基线三行；btnSumW/rowW 实测落档）。②Given 960px 窗口，When 查看顶栏，Then 次级按钮面零静默隐藏——显式承载/披露可达（目检+截图）。③Given 18 按钮，When 与 rig verbatim 面逐条对照，Then title 词族零改动；高频面常驻可达。④Given 溢出容器展开，When 与既有浮层同屏，Then z-index 层序与 overlayOpen 槽体系零碰撞；Esc 可关。⑤Given 图标面，When 溢出钮渲染，Then 30 名内既有图标名零新增。

**U04（v0.25.0）**：①Given 6+ 标签溢出态（rig 同参数 scrollW 616 vs clientW 340），When 查看 TabBar，Then 尾置分屏钮恒在视框内（sticky 案）且垫层完整覆盖零露底。②Given 分屏钮，When 单双栏切换，Then title 三分支文案零触碰、开合零退化。③Given 960px 窄窗，When TabBar 渲染，Then 单行滚动承载零退化（上轮 §5.4 主承载裁定不翻案，仅增量修正尾置钮可见性）。

**U05（v0.26.0）**：①Given btn/btn-icon/btn-sm/input/badge 五族，When 四态（hover/active/focus/disabled）审计，Then 覆盖率 100% 或逐格豁免登记（台账落盘）。②Given badge 族收敛，When 结构类核对，Then badge-enc/badge-lock 独立类名零碰撞；.kbd 案 B 零退化。③Given EmptyState 体系，When 四面同构复查，Then 零弱化。④Given 审计收敛改动，When 全量测试+rig 明暗双底走查，Then 零回归零视觉漂移声明（逐主题对照截图）。体感锚：任意按钮族任意状态「长得是一家人」。

### 9.3 双轨验收框架（体感+量化）

- **体感轨**：rig 走查（隔离 userData+种子库+960/1280 双宽度+明暗双底截图）+Nielsen 五启发式映射（本轮重点：识别而非回忆——OBS-5/7 承载；系统状态可见性——U01 焦点反馈；一致性与标准——U02/U05 词族收敛；防错——U01 输入不丢）+用户视角体感走查（每版发布前目检面）。
- **量化轨**：①布局实测档（U03 行数/U04 视框内布尔/U02 焦点覆盖计数——每迭代 rig 同参数复测入迭代笔记）②回归零退化（typecheck+vitest 全绿+受保护基线计数零弱化+P0 NEW=0）③U01 冷启动字符落达率（0/30→30/30）。

## 10. 边界与约束

- **状态边界**（prd §11 要旨）：新增承载面空态接 EmptyState 体系（文案简体中文+行动引导禁模板味）；错误族零新增（U03 溢出容器失败降级=常驻高频钮集合不受影响，防御式）；加载态零改动（U09 未排期）；边界值=960/1024/1280 三档窗口+标签数 0/1/6++动作行 17/18 两态（明文/加密解锁）+三档密度×字号三档交叉；并发=零数据写路径触碰+draft-guard 8 例零弱化+watcher 防抖纪律沿用；离线=全主题天然离线零外网行为；权限族零触碰；数据兼容=版本常量三枚零触+零新 prefs 键+零新 IPC 频道+零新 MCP 工具；可访问性=reduced-motion 全局自动生效（零逐组件处理）+focus-visible 仅键盘面（鼠标面零 ring 噪音）。
- **热区串行核验表**（prd §9.3 锁定）：global.css 五迭代 append-only 链；MarkdownEditor/CommandPalette iter-1 独占；App/ViewerEditor iter-3 独占；TabBar iter-4 独占；**ItemList 本轮零触碰（冷却裁定）**；tokens.test.ts 全程零触受保护。
- **发布纪律九步**（architecture §6）：门禁复跑→version bump（单行 Edit+JSON 自验+deps 零触自证）→CHANGELOG 条目→bump 后门禁复跑→构建（wrapper 口径+PATH 三件注入+构建窗内 src 零变动）→金丝雀 smoke（隔离 userData+PID-scoped taskkill 禁 /IM+真实配置 SHA256 对账）→产物三向对账（SHA256+大小+latest.yml sha512）→快照镜像（snapshots\iter-N，零 git 回滚锚点）→**仅打包不装机**（装机需用户另行确认）。
- **红线汇总**：零新增依赖（runtime 9）/P0 三禁/零 git（快照=回滚锚点）/并发≤2/rig 金丝雀先验+PID-scoped/真实库零触达/受保护基线零弱化/反作弊五禁（删测试/弱化断言/裸 any/配置篡改/skip 全禁）。

## 11. 内嵌已知坑（开发派发时按技术栈指纹注入）

- **环境坑**：Git Bash taskkill /IM 被转义成路径（用 PID-scoped /PID /T /F 或 PowerShell Stop-Process）；PS 内联命令经 sh 引号/$ 展开必坏（落盘 .ps1 以 -File 执行）；.ps1 内避免中文字面量（PS5.1 按 GBK 读无 BOM UTF-8——正则用纯 ASCII）；中文写文件一律 Write/Edit 工具；wc -l 不计无尾换行行（行数核验加 od 尾字节）；vitest 需 PATH 前缀 `/e/tool/node-v26/node-v26.15.1-win-x64`；node 解析中文输出 UTF-8 脚本落盘再读。
- **rig 坑**：合成 input 事件不触发 onChange（须 Input.insertText）；occluded 窗口定时器节流（setFocusEmulationEnabled+bringToFront）；单实例锁下第二实例秒退（残留态假绿）；renderer window.close() 绕过主进程拦截（须 WM_CLOSE）；终态按钮点击即销毁渲染层（evaluate 挂死须竞态超时）；evalJS 禁 node 变量简写；信封 {ok,data} 解包；后置 walk DRIFT 伪影→零触判定用双根 mtime-in-window 扫描。
- **项目坑**：加密类写路径 atomicWrite 旁路 notifyIndex→索引陈旧窗口（encrypt/decrypt 必须接索引刷新）；守护编号以文件头注实读为权威（任务书简写漂移先例）；测试计数以 it() 机械计数为权威（代理自报数字一律机械核验）；并发轮次全量重跑须错峰（CPU 负载污染浏览器面时序实测）；守护钉期望值全部溯源契约文档而非实现返回值；字面量钉碰撞首选 literal-stable 消解（接线迁就锚点）次选受控更新。
- **本轮调研坑**（Cognee 12-25 在册）：github.com HTML/raw 经 WebFetch 超时→curl api.github.com REST（中文关键词须 URL 编码否则 Bad request）；产品官网 WebFetch 直抓可达（服务端渲染）；JS SPA 文档站仅得标题→标「未验证」不虚构；bing 302→cn.bing.com 二次请求。
- **设计侧注意**：密度≠字号（:978-981 头注——密度只动间距族结构 token）；行高四值联动义务（行几何变化→rig 重标定）；global.css token 分区单写者（ADR-22-02——并行迭代须按分区切分表各写各区）；title/词族 verbatim 面；overlayOpen 层序纪律；.kbd 键帽族案 B 零退化；badge-enc/badge-lock 独立类名先例（新徽标不复用 badge-lock 类名）；reduced-motion 全局归零对新面自动生效。

## 12. 端到端验证步骤（Phase 4 执行；rig 隔离纪律全程）

```bash
# 0. 基线（每迭代开工第一步，实跑记录）：vitest 全量计数（2307 起点只增）+ tsc --noEmit exit 0
#    PATH="/e/tool/node-v26/node-v26.15.1-win-x64:$PATH" npm test
# 1. 构建：npm run build（build:mcp esbuild 先行→dist-mcp/bin.js；electron-vite 三束）
# 2. 启动冒烟：--user-data-dir=Temp\kb-smoke-02X\userdata 金丝雀隔离 + --disable-features=CalculateNativeWinOcclusion
#    窗口标题「本地知识库」在位；PE 版本资源+asar 内 package.json 版本面核验
#    真实配置 %APPDATA%\local-knowledge-base\config.json SHA256 前后对账全等
#    收尾：PID 定点 taskkill /PID x /T /F（禁 /IM）+ 金丝雀目录清理
# 3. 核心成功流（按迭代）：
#    iter-1 (v0.22.0)：普通新建→即时键入 30 字符全落达（基线 0/30）；模板 {{cursor}} 路径零改动对照；
#                      palette「加密」过滤两行可辨（session2c2 C-5 同参数）；palette 计数 45 恒定；.kbd 案 B 复查
#    iter-2 (v0.23.0)：token 分区 append 对账（tokens.test 13 例+分区外零 hex）；键盘 Tab 全交互面遍历
#                      焦点可见性台账 100%；明暗双底对比度实测（31 对基线复测+高风险面清单）；elevation 规则表四面复核
#    iter-3 (v0.24.0)：1280 动作行 ≤2 行（btnSumW/rowW 落档）；960 顶栏零静默隐藏（披露通道在场目检+截图）；
#                      title 词族 verbatim 逐条对照；溢出容器 z 层序+Esc 可关；双宽度走查（本轮回归风险最高件）
#    iter-4 (v0.25.0)：6 标签溢出态（scrollW 616/clientW 340 同参数）尾置钮恒在视框内+垫层零露底+双宽对照截图；
#                      title 三分支零触碰；960 单行滚动承载零退化
#    iter-5 (v0.26.0)：五族四态矩阵审计表 100% 或逐格豁免；badge/kbd/EmptyState 守护复查；
#                      明暗双底逐主题对照截图零漂移声明
# 4. MCP 双端同源回环：本轮零 MCP 增量——回归即可（18 工具）
# 5. 真实库零触达终审：E:\tool\zsk 与 data 联接双根 mtime-in-window 扫描零命中（337 条目口径先例）
# 6. 打包核验（每迭代九步流程 5-9）：setup/portable SHA256+大小+latest.yml sha512 三向对账全等；
#    快照镜像 deliverables\expert-team-22\snapshots\iter-N（触碰面=镜像 diff 恰合声称修改集）；仅打包不装机
```

---

> **Spec 锁定声明**：开发以本 Spec 为唯一依据；变更走「小改/大改」判定流程（team-lead.md）——小改=分区内/台账内/零契约面移动（编排者登记）；大改=契约面移动/范围变化/受保护面弱化（编排者+用户复核）。来源：三文档+ADR-22-01/02+OPEN-DECISIONS §一~§五（代理裁定 9 项待用户复核在册）。
> 生成：编排者（Phase 1.5 自动推进，无需用户介入）· expert-team-22 · 2026-12-25
