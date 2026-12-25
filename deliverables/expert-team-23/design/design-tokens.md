# expert-team-23 · design-tokens 消费面映射声明（零新增 token）

> 日期：2026-12-25 ｜ 作者：颜好看（UI/UX 设计师）｜ 阶段：Phase 2 波次 1（设计细化）
> 性质：本轮**零新增 token** 约束面（spec §8 锁定）下的消费面映射声明——三迭代全部视觉参数消费既有 token/词族，本文登记「每迭代消费哪些既有 token/词族 + 行号锚」，供 Phase 3 施工对账与编排者机械核验。
> 配套件：design/DESIGN.md（三迭代施工级设计规范）——本文与其 §1.5/§2.1/§3.1 消费面口径一致。

## §0 格式选择与理由（任务面「格式自选并说明理由」）

**选择 = Markdown 映射表（本文形态），不产出 design-tokens.json/css sidecar。** 理由三条：

1. **产物性质匹配**：本轮零新增 token——交付物是「消费面映射**声明**」（登记文档），不是「token 定义文件」。JSON sidecar 的用途 = 给前端提供可 import 的 token 定义数据（et22 batch4 先例 design-tokens.json 80 行服务的是 --font-body 单 token 增补场景——有定义面才有 sidecar）；本轮 token 分区零插入，无定义面可导出，产出 JSON 反而制造「有 json 无新增」的误导面。
2. **机械可核验性**（「不信自报」纪律匹配）：Markdown 表的行/列/锚点可被编排者直接 grep 对账（token 名 + 行号双锚）；JSON 的 value 字段在零新增场景下只会重复既有值——重复即冗余，冗余即核验噪音。
3. **硬纪律自洽**：spec §8「色值以 token 变量名指称」——Markdown 表天然以变量名 + 行号承载（本文全表零 hex 字面量）；JSON 的 value 字段惯例承载色值字面量，与守护面（tokens.test 分区外零字面量断言 :152 的同源纪律）表述习惯相抵。

## §1 iter-1 消费面映射（v0.27.0 交互面工艺收敛 U01+U02）

| 消费面 | token/契约 | 行号锚（当日实读） | 消费方式 |
|---|---|---|---|
| 焦点环（四承载面） | :focus-visible 全局规则（outline 2px solid var(--accent) + outline-offset 2px） | global.css:439-443 | 自动承载零新 CSS——键盘聚焦态唯一规则（§DESIGN §1.4） |
| 焦点环主色 | --accent（teal 族） | token 分区 :29-45（暗色覆盖 :259-360 自动随） | 既有值消费零新增 |
| 图标名 | Icon x（30 名锁定内既有名） | icon-paths-core.ts:117 | 双线段交叉路径；零新图标名（icon-governance 20 例守护） |
| 图标尺寸 | --icon-size-sm 16px | global.css:247（三档头注 :240-246；SIZE_TOKEN 映射 Icon.tsx:41-45） | sm 档三站点渲染 |
| 图标契约 | viewBox 24 / fill none / stroke currentColor / stroke-width 1.5 / round cap+join | Icon.tsx:4-6 头注（组件内部常量不入 token——:245-246 防过度 token 化在册） | 契约常量消费 |
| 字形三站点状态色 | --text-faint（①③常态）/ --text（①hover）/ --bg-hover（①hover 底）/ --accent-strong（②常态）/ --accent-deep（②hover）/ --danger（③hover） | token 分区既有值（:24-26 墨色族 / :29-45 主色族 / :48-61 语义色族） | 既有值消费零新增——样式族复核 append 仅布局三件套（inline-flex/align/justify 居中），色值面零触碰 |
| 几何核验引证间距 | --space-sm 6px（①④gap）/ --space-2xl 14px（状态栏 gap） | global.css:213 / :217（消费面 :1851/:1838） | 环外扩 4px 零重叠核验引证（§DESIGN §1.4 几何核验） |
| 命中区/行盒结构值 | search-clear 22×22px（:595-596）/ chip 容器 line-height 20px 豁免（:3110）/ tag-chip line-height 20px（:1121） | global.css:590-609 / 3101-3113 / 1114-1123 | 零漂移对照基线（rig 同参数面）——一次性结构值豁免口径沿册（:209 头注族） |

## §2 iter-2 消费面映射（v0.28.0 阅读区排印层级精细化 U03）

| 消费面 | token/契约 | 行号锚（当日实读） | 消费方式 |
|---|---|---|---|
| 字号阶梯十档 | --font-size-micro 11 / caption 12 / caption-lg 12.5 / body 13 / body-lg 13.5 / base 14 / lg 15 / xl 16 / 2xl 22 | global.css:182-190（12.5/13.5 中间档 = 等值红线「禁就近取整」tokens.test:166-175 钉死） | 台账字号列绝对档引用（table body-lg / pre body / fallback body 等） |
| reader 三档链 | --reader-font-size（= --font-size-lg）/ --reader-font-size-compact 14px / --reader-font-size-large 16px | global.css:205-207（头注 :203-204；接线 App.tsx:239-245 + 档位块 :366-372 仅 var 引用） | 台账阅读侧 em 相对制基值——**三档常数零改动**（±20% rig 标定资产） |
| 行高四值（列表行几何面） | 64/108/116/26 | constants.ts:274-276/:280 | **零改动边界**——U03 阅读区排印族零触列表行几何；B1 施工时联动预检义务 |
| 阅读区行高现状面 | 本体 1.8（:1306）/ 标题共享 1.4（:1323）/ pre 1.65（:1462）/ viewer-title 1.35（:1244） | global.css 排印族 | 台账行高列照录——零改动（C3 登记不做面：1.8 = P1 授权在册 :1303-1304） |
| 字重现状三档 | 650（标题族 :1321 / viewer-title :1242 / modal-title :1652）/ 600（th :1513 / list-item-title :1006）/ 500（list-header :976） | global.css | 台账字重列照录——零显式规则面（strong/em UA 默认）= A1 候选登记面 |
| 字距现状面 | -0.01em（标题 :1322）/ -0.015em（viewer-title :1243）/ 0 缺省 | global.css | 台账字距列照录 |
| 间距族结构 token 十档 | --space-3xs 2 至 --space-4xl 24（十档） | global.css:210-219（豁免头注 :209——5/7/9/22/28/40/48/64px 一次性结构值豁免族） | 台账间距列 token 引用（pre padding 14px 16px = 2xl/3xl；blockquote padding 10px 16px = lg/3xl；img-fallback padding = xl/3xl） |
| 豁免结构值登记面 | viewer padding 28px 40px 64px（:1135）/ th td 7px（:1508）/ modal padding 22px（:1637） | global.css 行内豁免注释在册 | 台账豁免登记「豁免值+原因+先例族」三段式引证（§DESIGN §2.1） |
| 密度纪律 | 密度 ≠ 字号（头注逐字「字号不变（密度 ≠ 字号，阅读字号仅阅读区 0.9.0 边界延续）」） | global.css:1044-1047 头注 / :1046 登记行（**当日实读重锚**——任务书 :978-981 为 et22 旧锚，漂移披露 DESIGN §5） | 密度三档只动间距族结构 token（:1048-1059 覆盖块）——阅读区排印台账与密度块零交叠 |
| 颜色/圆角/阴影引用族 | code-bg/code-fg/code-fg-strong/quote-bg/bg-alt/border/accent 族（颜色）；radius 八档 :117-124；shadow 五枚 :127-131（img shadow-xs :1371 / video shadow-sm :1390） | global.css token 分区 | 台账 token 引用列五族规则（§DESIGN §2.1 引用规则） |
| 阅读列宽 | --layout-reader-width 840px | global.css:225（消费面 :1146） | 台账 viewer 族照录（舒适行宽判读） |

## §3 iter-3 消费面映射（v0.29.0 动效规则表定稿与入场统一 U04）

| 消费面 | token/契约 | 行号锚（当日实读） | 消费方式 |
|---|---|---|---|
| 动效 token 七枚 | --duration-fast 0.15s / --duration-base 0.25s / --ease-standard ease / --ease-out cubic-bezier(0.16, 1, 0.3, 1) / --motion-distance-sm 4px / --motion-translate-md 8px / --motion-scale-press 0.98 | global.css:229-238（C18 从简注释 :232-234 在册） | 规则表矩阵全引既有七枚——**零新动效 token**（§DESIGN §3.1 对账行） |
| keyframes 三枚 | kb-fade-in（零位移）/ kb-rise-in（translateY 8px）/ kb-rise-sm-in（translateY 4px）——只动 opacity/transform | global.css:470-472 | 矩阵位移 token 列绑定登记；零新 keyframes |
| 过渡族五属性六选择器 | background-color/color/border-color/box-shadow/transform × button/.list-item/.tag-chip/.search-input/.editor-input/.editor-textarea | global.css:445-453（C18 ③⑥ transform 项注释 :451） | 矩阵类 4 hover/选择行登记面 |
| 按压两枚 | .btn:active / .list-item:active scale(var(--motion-scale-press)) | global.css:475-477 / 480-482 | 矩阵类 5 按压行登记面 |
| reduced-motion 归零 | 唯一媒体查询（transition/animation 双 none !important） | global.css:455-460 | 决策树⑤ CSS 通道承诺——零逐组件处理（:455 自动覆盖） |
| 合成层红线 | 头注「只动 opacity/transform——合成层动画，零布局属性动画红线」 | global.css:462-468 分区头注 / :463 红线条句（**当日实读重锚**——任务书 :405 族为 et22 旧锚，漂移披露 DESIGN §5） | 新面准入判据文案入规则表 |
| JS 动效面先例 | matchMedia('(prefers-reduced-motion: reduce)') 组件侧检查 → scrollIntoView behavior auto/smooth | OutlinePanel.tsx:66-67 | 决策树⑤ JS 通道条款引证（§DESIGN §3.5——本轮零 JS 动效新增） |
| 消费面基线（台账登记基） | 15 枚 kb-* 消费（:1202/:1630/:1643/:2446/:2560/:2629/:2737/:3112/:3157/:3288/:3827/:4591/:4641/:4851/:5491）+ 2 枚分区外豁免（progress-slide 消费 :1774 / sync-pulse 消费 :1943；定义面 :1777/:1961） | global.css 当日 grep 复核 | 规则表触发面清单基——杜绝「规则表与消费面脱节」（uiux §7.1 在册） |

## §4 零新增声明（token 分区零插入）

- **token 分区 :12-250 全程零插入**（:root 块 124 枚严格机械计数——architecture §1.1 在册，边界标记 :11/:361 当日复核在位）；暗色覆盖分区 :259-360（67 枚颜色覆盖）零触发登记；COLOR_TOKENS 名单 23 名零移动（tokens.test:81）；tokens.test 13 例守护零弱化（等值红线 :166-175 / 分区外零字面量 :152 / 边界 :145-148 全触面零改动）。
- 受控例外零启用——et22 --font-body 单 token 增补先例（:193-201 登记制程序）**不援引**（spec §8「受控例外零启用」锁定）；C18 增补注释 :232-234「不增 --duration-slow」从简立场零触。
- 三迭代施工面 = 组件 TSX 属性增量（iter-1）+ global.css EOF 追加分区注释族/复核规则（:5611 后，append-only 链）——**零 token 定义面触碰**。

## §5 硬纪律登记（施工侧强制——每迭代对账）

1. **分区外零 hex 字面量**：tokens.test 守护（:152 断言）；#fff/#000 例外口径沿册（本轮零触发）；本文与 DESIGN.md 全部色值以 token 变量名指称（零 hex 自验通过）。
2. **禁紫粉渐变**（P0-2）：--brand-gradient 为 teal 族组装型（:38 附近，token 分区在册）零触碰；三迭代零渐变提案面。
3. **色值以 token 变量名指称**：设计产物（DESIGN.md/本文/施工注释）禁裸 hex——iter-2/iter-3 注释族施工时台账/规则表内所有颜色表述走 var(--xxx) 名。
4. **DEF-1 注释平衡**（batch6-contract-guards.test.ts:208 断言 openCount===closeCount）：注释族施工面禁相邻 `*/` 序列；通配记法空格分隔写法（「--motion-* / --layout-*」:243-244 先例）；每迭代 append 后必过钉——iter-2 排印台账/iter-3 规则表为高危触面（DEF-1 先例 :243 事故在册）。
5. **badge-enc/badge-lock 独立类名先例**：派生选择器命名纪律（iter-1 承载面④ status-video-task-text 派生名不构成守护钉正则误匹配——video-task-indicator.test.ts:111-118「\s*\{」口径在册）。
6. **等值红线**：字号十档既有值（含 12.5/13.5 中间档）零移动零就近取整——台账登记面只引用不改值。

> 声明完毕：本轮零新增 token；三迭代消费面全量映射如上；硬纪律六条施工侧强制对账。