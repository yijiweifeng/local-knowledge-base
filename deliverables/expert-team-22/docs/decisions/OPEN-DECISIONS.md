# OPEN-DECISIONS 登记册 — expert-team-22（UI 迭代升级专项 v0.22.0→v0.26.0）

> 铁律：只追加 + 就地关闭（OPEN → RESOLVED，补 Resolution 字段）；每次 Phase 开始时把未决项复现到工作上下文最前面。
> 代理裁定口径：用户未响应确认交互时，编排者按成员建议/推荐项代理裁定并标注「待用户复核」，用户可随时否决（否决=打回修正）。

## 一、本轮 Phase 0 代理裁定（2026-12-25，定调三问未响应）

| Date | Source | Open Item | Related Constraints | Current Leaning | Blocked By | Resolves When | Status |
|---|---|---|---|---|---|---|---|
| 2026-12-25 | Phase 0 定调 Q1 | 版本规模=5迭代5版（v0.22.0→v0.26.0，每迭代独立 bump+CHANGELOG+打包；仅打包不装机，末版 v0.26.0 装机待用户确认） | 用户原话「UI迭代升级5版」；上轮仅打包纪律沿用 | 5迭代5版（推荐项采纳） | 用户复核 | 用户确认时关闭 | OPEN（编排者代理裁定·待用户复核） |
| 2026-12-25 | Phase 0 定调 Q2 | 升级维度=全四维度（全面视觉系统 token 层/布局与信息架构/组件精细化统一/交互反馈与动效），5 主题由调研结论定分配 | 用户原话「UI迭代升级」未限维度 | 全四维度+调研驱动主题分配（推荐项采纳） | 用户复核 | 用户确认时关闭 | OPEN（编排者代理裁定·待用户复核） |
| 2026-12-25 | Phase 0 定调 Q3 | 对标面=笔记类+工艺对标（GitHub 开源笔记项目+热门笔记产品+Linear/Raycast 等界面工艺参照） | 用户原话「还是一样先调研github、热门产品」 | 笔记类+工艺对标（推荐项采纳） | 用户复核 | 用户确认时关闭 | OPEN（编排者代理裁定·待用户复核） |

## 二、承接项（自 expert-team-21 复现，2026-12-25 Phase 0 落册）

| Date | Source | Open Item | Related Constraints | Current Leaning | Blocked By | Resolves When | Status |
|---|---|---|---|---|---|---|---|
| 2026-12-25（承接） | et-21 OQ1 | C110 图标治理（待用户复核） | icon-paths.ts 30 名库锁定 | 本轮 UI 升级涉图标一律沿用既有 30 名库；新增图标名需独立裁定 | 用户复核 | 用户确认时关闭 | OPEN（承接·UI 轮直接相关） |
| 2026-12-25（承接） | et-21 OQ2-OQ6 | 数据库轻量视图范围/块级引用语法/AI 密钥存储/闪卡载体/加密与思源张力（5 项待用户复核） | 非 UI 议题 | 维持原裁定不变 | 用户复核 | 用户确认时关闭 | OPEN（承接） |
| 2026-12-25（承接） | et-21 Bronze 总档 | 生产就绪总档 Bronze（单人自用口径「Bronze+差距披露」放行，待用户复核） | 本轮 QA 七维评级将重评 | 差距披露面沿用 | 本轮 QA 轮 | 本轮 QA 门禁时重评 | OPEN（承接·待用户复核） |
| 2026-12-25（承接） | et-21 v0.22 候选池 | OBS-2~7 布局观察面（OBS-2 新建零自动聚焦/OBS-3 TabBar 溢出尾置钮/OBS-4 动作行拥挤/OBS-5 palette 同标题/OBS-7 960 顶栏隐藏）+ OBS-1 子机制观测面 | UI 专项=天然承接面 | PM/设计师在主题池逐条评估吸收（吸收→入本轮主题；不吸收→注明理由续延） | Phase 1 调研 | 三文档确认时关闭 | OPEN（承接·本轮候选输入） |
| 2026-12-25（承接） | et-21 v0.22 候选池 | D-2 浏览器面大库响应/变异加固补课/ResizeObserver/C123 列表键盘流/C125 重 tour/lineIndex 五步/related-notes 缓存/wrapper 定式化 | 非 UI 或待触发条件 | 续延后续批次（C123 交互邻接——候选输入备注） | 后续批次 | 后续批次启动裁定时关闭 | OPEN（承接·续延） |
| 2026-12-25（承接） | et-21 披露项 | git 提交待补披露（全程零 git 环境，快照=回滚锚点）+ 工作区垃圾文件 2 件（决定提及不删） | 环境约束 | 本轮沿用快照纪律、严禁 git 提交 | git 环境恢复/用户裁定 | 收官披露 | OPEN（承接·披露面） |

## 三、Phase 1 架构师线落册（高见远回传，2026-12-25，architecture.md §8 六行逐字转录）

| Date | Source | Open Item | Related Constraints | Current Leaning | Blocked By | Resolves When | Status |
|---|---|---|---|---|---|---|---|
| 2026-12-25 | 架构师 §2.2 | 5 主题终选（prd.md §6 候选池 U01-U10）vs 路线依赖序（A token 地基→D/B 并行→B 收敛→C 压轴/降级）如何合并 | 热区串行纪律；global.css 单点热区（ADR-22-02） | 调研定主题终选，架构侧依赖序作排期约束输入；U02（token 层）宜居首迭代位；C 类全文件治理若入选须独占迭代，预算不足降级「分区内治理」 | PM/调研线定稿 | Phase 2 设计定稿时 | OPEN（待 Phase 2 合并裁定） |
| 2026-12-25 | 架构师 §3.2 | global.css 分区归属切分细则（双迭代并行唯一安全形态的分区边界清单） | ADR-22-02；token 分区独占制 | 迭代排期确定后按主题归属出具分区切分表 | 迭代排期定稿 | iter-1 派发前 | RESOLVED（2026-12-25：contract-design §1 分区归属切分表产出——14 分区标记实读+五迭代 append 归属表+单写者制五条细则；iter-1 派发门禁件在位） |
| 2026-12-25 | 架构师 §7.2 | OBS-3 修复案选择：sticky（推荐，零 canary 触）vs 结构重构（it11 受控） | batch5 it11 a11y 结构锁逐字钉 | 案 ① sticky | 设计师面视觉裁定 | 对应主题迭代派发时 | OPEN（待设计裁定） |
| 2026-12-25 | 架构师 §7.3 | OBS-4 方向：分组重排 vs more 菜单（图标受控新增 or 纯文本）vs 双档布局 | ViewerEditor 热区；overlayOpen 受控成本；30 名图标锁定 | 案 a 分组重排（零图标零浮层） | 设计师面裁定 | 对应主题迭代派发时 | OPEN（待设计裁定） |
| 2026-12-25 | 架构师 §7.5 | OBS-7 处置：设计化降级 vs 仅披露 | 单人自用装机口径；palette 等价入口覆盖度核验 | 披露或轻降级（PM 按自用口径裁定） | PM 裁定 | v0.22 启动裁定时 | OPEN（待 PM 裁定） |
| 2026-12-25 | 架构师 §0/§5.4 | UI 主题是否新增 palette 动作（45 顶格）——若新增每动作独立 D6 裁定三点套 | bulk-pdf-plan :57 计数钉；不得援引先例自动放行 | 优先零动作增量主题（OQ9 双入口既有面承载） | 主题分配定稿 | Phase 2 设计定稿时 | OPEN（约束在册） |

> 编排者注（OD-1 张力点明示）：PM 线 §9 推荐序已出（U01→U02→U03→U04→U05，RICE 优先），架构师建议 U02（token 地基）宜居首迭代位——两者张力（U01 动效件前置 vs token 地基先行）登记于此，Phase 2 设计定稿时合并裁定（若 U01 实施需触碰 token 值则重排为 U02 先行）。

## 四、Phase 1 PM 线 OQ 落册（许清楚回传，2026-12-25，prd.md §14 七行逐字转录+编排者代理裁定）

| Date | Source | Open Item | Related Constraints | Current Leaning | Blocked By | Resolves When | Status |
|---|---|---|---|---|---|---|---|
| 2026-12-25 | PM OQ1 | 推荐组合第 5 位：U05（1.80，维度③硬约束件）替换 U10（2.13，纯排序件）——纪律优先于分数的裁量确认（§9.4 三条理由） | 任务书「四维度全入」硬要求；ItemList 热区冷却（往轮已四迭代触碰） | 维持替换（PM 建议） | 用户复核 | 三文档确认时 | OPEN（编排者代理裁定：采纳 PM 建议·待用户复核） |
| 2026-12-25 | PM OQ2 | U03 溢出容器形态：自构轻量容器（复用 palette-row 词族）vs 原生 details/summary vs 下拉面板 | 30 名图标锁定；层序可控性；details 的 Esc/层序语义不可控 | 自构轻量容器（PM 建议） | Phase 2 设计定稿 | iter-3（U03）派发时 | OPEN（deferred to Phase 2·架构师/设计师） |
| 2026-12-25 | PM OQ3 | U02 对比度审计目标线：WCAG AA（4.5:1）全面达标 vs 高风险面修正+台账登记 | 单人产品口径；text-faint 小字面实测后定 | 高风险面修正+台账登记（PM 建议；全面达标为 P2 登记） | 用户复核 | 三文档确认时 | OPEN（编排者代理裁定：采纳 PM 建议·待用户复核） |
| 2026-12-25 | PM OQ4 | U01 自动聚焦范围：仅普通新建路径 vs 含「编辑既有笔记」路径 | OBS-2 登记面=普通新建；编辑路径焦点行为为既有面不翻案 | 仅普通新建（PM 建议） | 用户复核 | 三文档确认时 | OPEN（编排者代理裁定：采纳 PM 建议·待用户复核） |
| 2026-12-25 | PM OQ5 | U07 动效规则表是否随 iter-5 U05 附带（同属收敛型）vs 独立 Backlog | iter-5 收官件范围纪律 | 独立 Backlog（PM 建议；U07 触发=v0.27 候选或用户体感痛点提出） | 用户复核 | 三文档确认时 | OPEN（编排者代理裁定：采纳 PM 建议·待用户复核） |
| 2026-12-25 | PM OQ6 | 每迭代「独立发一版」的打包节奏：每版一 bump 一可发布态 vs 每版一 bump+批末统一打包产物 | 任务书「独立发一版」语义；装机需用户确认纪律 | 每版一 bump 一可发布态（PM 建议；与 §一-Q1 代理裁定口径一致） | 用户复核 | 三文档确认时 | OPEN（编排者代理裁定：采纳 PM 建议·待用户复核） |
| 2026-12-25 | PM OQ7 | U04 承载方案：分屏钮钉住（固定视框）vs 标签区独立滚动+按钮恒显 vs 尾置钮入溢出菜单 | 「恒可达」承诺；VS Code pin 语汇 [H-1] 同构；溢出菜单方案对恒可达最弱 | 钉住/独立滚动区（PM 建议） | Phase 2 设计裁定 | iter-4（U04）派发时 | OPEN（deferred to Phase 2·设计师） |

> 编排者注：OQ1/OQ3/OQ4/OQ5/OQ6 五项编排者按 PM 建议代理裁定（均标注「待用户复核」，将在三文档确认唯一交互点向用户汇总呈现，用户可随时否决=打回修正）；OQ2/OQ7 归 Phase 2 设计定稿裁定（设计师 uiux.md 在途，其 OBS-3/OBS-4/OBS-7 设计侧建议将作为裁定输入）。

## 五、Phase 1 设计师线落册（颜好看回传，2026-12-25，uiux.md §8 七行逐字转录+编排者代理裁定）

| Date | Source | Open Item | Related Constraints | Current Leaning | Blocked By | Resolves When | Status |
|---|---|---|---|---|---|---|---|
| 2026-12-25 | 设计线 §7.2 | OBS-3/U04 承载终裁：设计侧答案 = sticky 案（架构案 ①）+ 实色 --surface 垫层 + 左发丝线（候选 A）；渐变遮罩（B）为增强候选登记；投影垫层（C）否决 | batch5 it11 a11y 结构锁逐字钉零触；PRD OQ7 设计师面；上轮 §5.4 主承载裁定增量修正口径 | sticky+垫层 A | 编排者确认 | U04 迭代派发时 | OPEN（编排者代理裁定：采纳设计侧答案·待用户复核） |
| 2026-12-25 | 设计线 §7.3 | U03 溢出容器形态（PRD OQ2）：设计侧答案 = 自构轻量容器复用 palette-row 词族 + 分组重排组合案；容量算式披露纯分组不足以稳达 ≤2 行；overlayOpen 21→22 受控义务在册；零浮层备选 = 双档布局案 c（零断点现状打破须登记） | overlayOpen 受控三点套；30 名图标锁定；title verbatim 面；ViewerEditor 热区独占 | 分组+自构溢出容器组合 | 编排者/架构师裁定 | U03 迭代派发前 | OPEN（编排者代理裁定：采纳组合案·待用户复核） |
| 2026-12-25 | 设计线 §7.1 | OBS-2 自动聚焦范围（架构 §7.1 设计师面裁定点 + PRD OQ4）：设计侧裁定建议 = 仅普通新建路径（编辑路径零触） | pendingEditorCursor 既有机制；draft-guard 受保护面零弱化；MarkdownEditor 热区 iter-1 独占 | 仅普通新建 | 编排者确认 | U01 迭代派发时 | OPEN（与 OQ4 代理裁定一致·待用户复核） |
| 2026-12-25 | 设计线 §7.4 | OBS-5 方案选择：设计侧建议 = 组间发丝界主案（纯 CSS append）/badge-act 次案（触发 = rig 复测仍不可辨）；占位标题差异化否决确认 | CommandPalette 热区 iter-1 独占；kbd 族正交零触；badge 分类学纪律（O-16） | 发丝界主案 | rig 复测反馈 | U01 迭代验收时 | OPEN（主案采纳，次案触发条件在册） |
| 2026-12-25 | 设计线 §7.5 | OBS-7 处置（架构 §7.5 案 c 登记面 :304，PM 裁定面）：设计侧建议 = 案 c 披露登记首选；若施工则显式承载 + 披露通道 d1/d2 + 文案候选在册（定稿前提 = palette 覆盖度核验） | 静默隐藏零容忍纪律；单人 1280+ 主场景口径；App.tsx 热区 iter-3 独占 | 案 c 首选 | PM 裁定 | v0.24 启动裁定时 | OPEN（编排者代理裁定：采纳案 c·待用户复核） |
| 2026-12-25 | 设计线 §6.1 候选 A | btn-primary 对比度修正：白字对主色底 3.74:1 不达 AA 正常字号线（[D-11] 实测）——候选 = 底色取 --accent-strong 明档（既有 token，对表面 5.47:1）；视觉漂移面（最高频 CTA）+ rig 明暗双底对照义务 | tokens 只增不改（值不动仅消费面改引）；U02 OQ3 目标线联动；btn-primary 消费面全量核验 | D6 终裁已出（Phase 2 设计师线）：三态级联改引（base→accent-strong/hover→accent-deep/active·color 零改动） | 已解决（施工归属=iter-2 同批） | iter-2 派发时 | RESOLVED（2026-12-25 Phase 2 设计师终裁 D6+编排者归属裁定 iter-2 同批——对比度动因同源/rig 明暗双底同批验收；消费面全量枚举=U02 审计台账交付件；待用户复核） |
| 2026-12-25 | 设计线 §6.1 候选 B | text-faint 元信息档治理：浅色侧 2.38-2.58:1 全 token 集最低面——b1 新增专属元信息 token（append+暗色覆盖+COLOR_TOKENS 名单同步）vs b2 消费面上调 --text-dim（层级差收窄代价）；设计侧倾向 b1 | tokens 只增不改（append 合法先例 :174-176）；消费面清单（§4.6）；U02 OQ3 | b2 终裁（b1 否决=实测混合区间双主题值域矛盾+light 侧达标落点缺失；Phase 1「b1 倾向」修订披露在册——数据驱动非偏好变更） | 已解决（施工归属=iter-2 受控修正批次） | iter-2 派发时 | RESOLVED（2026-12-25 Phase 2 设计师终裁 D7 b2 采纳+编排者归属裁定；A 层切换/B 层豁免/归册待裁两面=iter-2 台账逐处裁定面；待用户复核） |

> 编排者注：D1/D2/D3/D5 四项采纳设计侧答案（三文档一致核验通过：D1 sticky+垫层发丝候选 A 与架构师案 ① 及 PM OQ7 倾向一致；D2 组合案有容量算式实据 1276.6/633≈2.02 且与 PM OQ2/架构师 OD-4 倾向一致，overlayOpen 21→22 受控义务在册；D3 与 OQ4 代理裁定一致；D5 案 c 与架构师 OD-5「披露或轻降级」及 PM OBS-7→U03 吸收一致，若 U03 实触顶栏面则显式承载+d1 披露通道、文案定稿前提=palette 覆盖度核验）——均标注「待用户复核」。D4/D6/D7 维持 OPEN 待触发条件（D4=U01 rig 复测反馈；D6/D7=U02 对比度/消费面台账产出）。

## 六、Phase 2 新落册（2026-12-25，架构师线 contract-design 回传+编排者核验）

| Date | Source | Open Item | Related Constraints | Current Leaning | Blocked By | Resolves When | Status |
|---|---|---|---|---|---|---|---|
| 2026-12-25 | contract-design §(f)/新项 A | D6/D7 实施迭代归属未定：iter-2（U02 对比度修正登记面承载）vs iter-5（U05 五族收敛承载）——两路径串行零碰撞，分区归属表与镜像清单随裁定更新 | U02 范围=审计台账+登记（prd §6.2）；U05=状态族收敛施工面；token 只增不改 | 编排者归属裁定（D6/D7 终裁产出→归属裁定） | 已解决 | 已裁定 | RESOLVED（2026-12-25 编排者裁定：D6=iter-2 同批——对比度修正动因同源/rig 明暗双底同批验收/:593-606 按钮小节受控面+头注登记；D7=iter-2 受控修正批次——A 层子集切换（台账逐处裁定产出驱动）/一迭代一主题纪律（D6/D7=U02 token 层主题施工面，不混入 iter-5 状态族收敛主题）；iter-5 提示词第 3 项 D6 条件面维持休眠；分区归属表与镜像清单随 contract-design §1.2 iter-2 承载面更新；待用户复核） |
| 2026-12-25 | contract-design 新项 B | OverflowMenu 模态纪律张力：spec §5 锁 overlayOpen 21→22 受控（含 shortcuts.test:1145 计数钉四处同步义务）vs slashMenu 等八层非模态先例（不入 overlayOpen——shortcuts.test 三条 not.toContain 断言实证纪律在册）=成本更低备选（21 恒定） | spec 锁定面 vs 先例面张力；Esc/焦点管理差异；视觉形态差异 | 按 spec 锁定面执行（模态 21→22）；非模态=备选登记 | 设计师（设计面形态终裁）+编排者（契约面变更裁定） | 已解决 | 已裁定 | RESOLVED（2026-12-25 编排者契约面裁定：Path A 模态 21→22 准——spec §5/§7 锁定面零偏离最高权重+overlayOpen ctx 键盘抑制真实增益+计数钉受控先例链 C73/C96/C109/C106 模板+视觉规格两路径零差别（设计侧 §3.4 同效）；Path B 非模态否决（构成 spec 变更大改判定流程）；iter-3 派发书注入面=四处同步义务+:1145 toBe(21)→toBe(22) 受控更新+:1128 标题链登记+:1147-1149 负断言零碰撞自证；待用户复核） |
| 2026-12-25 | contract-design 新项 C | icon-governance 计数漂移：architecture §0:27/:76「22 例」陈旧 vs 机械锚定严格 it( 计数=20 权威（头注 :34/:431 登记链「it( 计数 19→20」在位） | 测试计数文档漂移纪律（it() 机械计数为权威——tab-state 13→7 勘误先例） | 20 权威——spec.md 两处勘误已改（22→20），architecture.md 成员文档不改动勘误落册面 | 编排者落册 | 本条落册+spec 勘误即闭合 | RESOLVED（2026-12-25 勘误落地：spec 头注+§5 两处 22→20；architecture :27/:76 以本登记为勘误面） |

## 七、Phase 2 设计师线回传落册（2026-12-25，DESIGN.md §7 五行转录+编排者裁定）

| Date | Source | Open Item | Related Constraints | Current Leaning | Blocked By | Resolves When | Status |
|---|---|---|---|---|---|---|---|
| 2026-12-25 | DESIGN.md §7 OD-22-P1 | store.ts createBlankNote 函数体增量归属——spec §2 iter-1 范围清单（MarkdownEditor/CommandPalette/global.css 三面）未列 store.ts；设计置位建议登记不发施工指令；contract-design §8.2 已列 iter-1 任务面=两线登记一致；AppState 字段零新增自证（pendingEditorCursor :331/:461 既有） | spec §3 store 字段新增禁止（函数体增量≠字段增量——R11 案 B 先例同谱）；小改定义=分区内/台账内/零契约面移动（spec :189 锁定声明） | 编排者裁定：**小改例外核准**——红线意图=零新增状态字段（ADR-003/C-19 状态分层），一行级行为置位（四入口同源单置位点 App :413/DatabaseView :416/ItemList :762/WeeklyView :86）+draft-guard 守卫链零触（tryBeginEditing :1271 入口不动）+模板路径三元语义零移动；spec §2 iter-1 行+:83 约束面勘误落地 | — | iter-1 派发前（已裁） | RESOLVED（2026-12-25 小改例外核准+spec 勘误落地；标注待用户复核——否决=施工面收回+迭代序重议） |
| 2026-12-25 | DESIGN.md §7 范围检查结论 | 施工建议面零超出 spec §8 token 范围与 §7 视图清单范围——唯一超面项=OD-22-P1（登记不发施工指令）；design-tokens 双件增补面=--font-body 单项（spec §8 明定授权）+注释/映射草案零新颜色 token | spec §8 :116 范围门禁句 | 门禁自证采纳——编排者独立复核：P0 扫描三件 hard hits 0（防弱化 diff+独立复跑合）/范围抽验合/iter-1 施工面收敛（设计终稿 MarkdownEditor/CommandPalette 组件面零改动——热区独占面维持） | — | 随本落册 | RESOLVED（2026-12-25 设计师线门禁 PASS） |

> 编排者注（三项修订披露采纳+新项 C 承用确认+advisory 处置）：设计师线三项修订披露全部采纳落册（诚实披露面）——(1) D7 Phase 1「倾向 b1」→Phase 2「b2 终裁」（实测驱动：混合区间 t 值双主题值域矛盾+light 侧达标落点缺失，非偏好变更；§五候选 B 行已就地 RESOLVED 同步）；(2) OverflowMenu z-index 早期候选 61 档→45 同阶+DOM 尾挂载收敛（contract-design §2.4/§3.3 证明面消费——slash-menu :4524 z45 逐字实证/z-45 浮层族惯例 :2365/:4772 注释多处在册；61 档零碰撞证据留 .scratch 备查）；(3) 动作行按钮计数三口径分歧（spec 18/DOM 全量 20/rig 可见态 18-19 并列——裁定口径=DOM 全量 20；编排者独立粗核 sed :956-1137 <button 计数=20 机械吻合）。新项 C 承用确认：icon-governance 20 权威设计侧确认承用（「更多」纯文本钮零图标消耗——ViewerEditor :966 menu-list 大纲钮占用面实证）。advisory 六项处置：OD-22-P1/新项 B/新项 A 三项经本裁定闭合；badge 临界两枚（badge-video 4.45/badge-lock 4.15——token append C18 登记制或豁免台账双路径）→iter-5 审计台账裁定面；sync-status 960 可见性盲点复测→iter-3 施工侧 rig 面（确隐藏则触发 d1 变体文案）；D7 归册待裁两面（弱化/非活动族+操作钮面设计侧倾向豁免）→iter-2 台账逐处裁定面——均入 Phase 3 派发注入面在册。
