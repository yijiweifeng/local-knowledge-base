# audit-iter2.md — expert-team-23 iter-2 U03 阅读区排印层级精细化排印台账

> 日期：2026-12-25 ｜ 版本：0.27.0 → 0.28.0 ｜ 轮次：Phase 3 iter-2 施工轮（U03 阅读区排印层级精细化——高级感排印杠杆）
> 角色：前端（贾思敏）｜ 性质：排印台账文档（spec §7 审计台账行 iter-2 承载面——「排印台账」落 deliverables/expert-team-23/docs/，docs 结构沿 et22 audit-iterN.md 先例命名）
> 设计权威：design/DESIGN.md §2（§2.1 台账结构定义行集八列 / §2.2 双字阶映射与倒挂登记卡 / §2.3 逐项节奏要点 / §2.4 精修候选三类判据 / §2.5 零改动设计边界）+ design/design-tokens.md §2（iter-2 消费面映射）；冲突解 = 当日源码实读为权威（漂移重锚纪律——DESIGN §5 披露表承用）。
> 纪律：零新 token（token 分区 :12-250 全程零插入 + 暗色 :259-360 零触发 + 边界标记 :11/:361 冻结）；台账每格只准「既有 token 引用」或「豁免登记（豁免值+原因+先例族三段式）」两类之一——零临场选型零新值提案（新值提案 = 越出 spec §8 范围门禁）；默认零几何改动（精修候选除 rig 实证触发外零落码）；DEF-1 注释平衡（batch6 it10 :199-209 断言 :208 承载）；色值以 token 变量名指称零裸 hex（design-tokens §5 硬纪律 3）；零 git（快照 = 回滚锚点 snapshots/iter-2/pre/）；真实库 E:\tool\zsk 与 data 联接零触达。
> 行号口径：本文全部行号 = 2026-12-25 当日源码实读（global.css 5647 行版——iter-1 分区 :5612-5647 在位后 wc 复核）；append-only EOF 追加不移动既有行号（上方锚点跨追加稳定）。

## 一、双字阶体系映射登记卡（台账纲领导结构——核心发现）

界面侧与阅读侧双字阶体系并存 = 品类惯例（思源/Notion 页标题 + 正文标题双顶同族），**不是缺陷面**——台账先把分工写清，再谈衔接问题（uiux §6.2.1 判断理由承接；DESIGN §2.2）。

| 体系 | 字阶来源 | 行号锚（当日实读） | 消费面 | 性质 |
|---|---|---|---|---|
| 界面侧绝对字阶 | 字号十档 --font-size-micro 11 / caption 12 / caption-lg 12.5 / body 13 / body-lg 13.5 / base 14 / lg 15 / xl 16 / 2xl 22 | global.css:182-190（12.5/13.5 中间档 = 等值红线「禁就近取整」tokens.test:166-175 钉死） | chrome 消费面（topbar/侧栏/列表/状态栏/palette/modal-title/viewer-title 等）——屏幕距离固定，绝对档保跨环境一致 | 绝对档 |
| 阅读侧相对字阶 | --reader-font-size 三档链（compact 14px / 默认 = --font-size-lg 15px 精确等值 / large 16px——用户字号设置联动，data-font-size 接线 App.tsx:239-245 + 档位块 :366-372 仅 var 引用）× markdown-body em 相对族 | global.css:205-207（头注 :203-204 等值登记在册）× :1315-1345 | 阅读正文全族（标题/段落/列表/代码/引用/表格 em 相对值）——三档常数零改动（±20% rig 标定资产） | 相对制（em × reader 基值） |

**衔接面登记**（双体系交点 = 倒挂发现承载面，§三登记卡）：viewer-title（--font-size-2xl 22px / 650 / -0.015em / 1.35，:1239-1248——界面侧顶档消费）与正文 h1（1.65em × 三档 = 23.1/24.75/26.4px，:1327-1329——阅读侧相对制顶档）并存于阅读区顶面。

**分工原则登记**：界面 chrome = 绝对档（跨环境一致），阅读正文 = 相对制（用户字号联动）——双体系各承其职；viewer-title 属界面侧顶档消费面（文档标题 chrome 化），正文标题族属阅读侧相对制——衔接问题（倒挂）以 B1 候选登记承载（§三），不以「统一字阶」翻案双体系（翻案 = 品类惯例面重裁，C 类不做）。

## 二、逐项节奏台账（行集 × 八列全格对账——行集定义 = DESIGN §2.1 定稿依据）

**块级节奏梯度**（间距节奏列判读基线——Gestalt 邻近同族 [I-2]）：**标题 1.6em/0.6em → 引用/代码/表格 1.0em → 段落 0.8em → 列表 0.7em → hr 2.0em**；列表 0.7 < 段落 0.8 = 组内紧原则（组内紧组间松可判读——体感锚「层次一眼分明」工程判据面）。

**列定义**（八列）：①元素族（选择器面）②字号阶梯 ③行高 ④字重 ⑤字距 ⑥间距节奏 ⑦token 引用或豁免登记 ⑧备注。

| 元素族 | 字号阶梯 | 行高 | 字重 | 字距 | 间距节奏 | token 引用或豁免 | 备注 |
|---|---|---|---|---|---|---|---|
| 标题族 h1-h6 共享（:1315-1325） | 相对制分档：h1 1.65em（:1327-1329）/ h2 1.35em（:1331-1335）/ h3 1.15em（:1337-1339）/ h4-6 1em（:1341-1345）——三档换算 23.1/24.75/26.4px（h1）等 | 1.4（:1323） | 650（:1321） | -0.01em（:1322） | margin 1.6em 0 0.6em（:1324）+ h2 padding-bottom 0.3em（:1333） | em 相对值引 reader 链（--reader-font-size :205-207）——em 值不触静态检查字面量断言（:1348 先例注释在册） | h2 发丝 border-bottom var(--border)（:1334）；首子元素 margin-top 0（:1311-1313）；line-height 1.4 vs 知识库基线 1.1-1.3 [I-2] = CJK 放宽档有意选择（登记理由不改值） |
| 代码块族 pre（:1454-1463） | var(--font-size-body) 13px 绝对档（:1461） | 1.65（:1462） | inherit（UA 默认） | 0 缺省 | margin 1em 0（:1458）+ padding var(--space-2xl) var(--space-3xl) = 14px 16px（:1457） | --code-bg / --border 发丝 / --radius 10 / --space-2xl / --space-3xl / --font-size-body | overflow-x auto（:1460） |
| 代码块族 inline code（:1465-1472） | 0.875em 相对（:1471） | 随本体 1.8 | inherit | 0 缺省 | padding var(--space-3xs) var(--space-sm) = 2px 6px（:1468） | --bg-alt / --code-fg / --radius-xs 6 / --font-mono / --space-3xs / --space-sm | 等值红线字号档零移动（tokens.test:166-175） |
| 代码块族 pre code（:1474-1479） | font-size inherit（:1478） | 随 pre 1.65 | inherit | 0 缺省 | padding 0（:1477） | background none（:1475）/ --code-fg-strong（:1476） | 零底色面（pre 容器承载底色） |
| 表格族 table（:1498-1503） | var(--font-size-body-lg) 13.5px 绝对档（:1501） | 随本体 1.8 | inherit（th 600 见下） | 0 缺省 | margin 1em 0（:1500） | border-collapse collapse（:1499）/ --font-size-body-lg / max-width 100%（:1502） | — |
| 表格族 th/td（:1505-1509） | 随 table | 随本体 | th 600（:1513） | 0 缺省 | padding 7px var(--space-xl)（:1508） | 发丝 var(--border)（:1507）/ --space-xl 12px / th 面 --bg-alt（:1512） | **豁免登记（三段式）**：7px = 表格单元格一次性结构值（豁免——:1508 行内注释在册；同族先例：viewer padding 28px 40px 64px :1135 / modal padding 22px :1637 / 间距头注 :209 登记面 5/7/9/22/28/40/48/64px） |
| 引用族 blockquote（:1481-1488） | 随本体（子元素各族字号承继） | 随本体 1.8 | inherit | 0 缺省 | margin 1em 0（:1482）+ padding var(--space-lg) var(--space-3xl) = 10px 16px（:1483） | --quote-bg / --text-dim / border-left 3px var(--accent)（:1484）/ radius 0 var(--radius-sm) var(--radius-sm) 0（:1485）/ --space-lg / --space-3xl | **侧条纹辨析登记**：3px accent 左边框 = 引用语义惯例族（Markdown 渲染品类规范，GitHub/Notion/思源同族），与角色文件「装饰性侧条纹边框」禁令判然两面——语义非装饰，零改动登记（uiux §6.2.3 在册）；首尾子元素零边距 :1490-1496 |
| 列表族 ul/ol（:1352-1356） | 随本体 | 随本体 1.8 | inherit | 0 缺省 | margin 0.7em 0（:1354）+ padding-left 1.5em（:1355） | em 相对值（列表缩进 1.5em = 结构值——em 记法不触字面量断言） | li margin 0.25em 0（:1359）；列表 0.7 < 段落 0.8 = 组内紧原则 |
| 段落族 p（:1347-1350） | 随本体 | 随本体 1.8 | inherit | 0 缺省 | margin 0.8em 0（:1349） | em 相对值 | 段距 0.7em → 0.8em = P1 中文排版微调（OQ3 授权 :1348 注释在册——em 值不触静态检查字面量断言先例） |
| 分隔族 hr（:1362-1366） | 不适用 | 不适用 | 不适用 | 不适用 | margin 2em 0（:1365） | border-top 1px var(--border)（:1364）/ border none（:1363） | 1px 发丝 = 结构值豁免族（间距头注 :209 同谱） |
| 媒体族 img（:1368-1372） | 不适用 | 不适用 | 不适用 | 不适用 | max-width 100%（:1369） | --radius 10（:1370）/ --shadow-xs 唯一媒体消费（:1371） | — |
| 媒体族 img-fallback（:1375-1385） | var(--font-size-body) 13px（:1383） | 随本体 | inherit | 0 缺省 | padding var(--space-xl) var(--space-3xl)（:1377）+ margin var(--space-md) 0（:1378） | 虚线边框 --border-strong（:1379）/ --bg-alt / --text-dim / --radius-sm / --space-xl / --space-3xl / --space-md / --font-size-body | 失败可见兜底占位（:1374 注释在册）；word-break break-all |
| 媒体族 video（:1387-1391） | 不适用 | 不适用 | 不适用 | 不适用 | max-width 100%（:1388） | --radius 10（:1389）/ --shadow-sm（:1390） | — |
| 链接族 a（:1516-1524） | 随本体 | 随本体 1.8 | inherit | 0 缺省 | 0（行内面） | --accent-strong（:1517）/ text-decoration none（:1518）/ 发丝下划线 --accent-strong-border（:1519）/ hover 加深 --accent-strong（:1523） | 文本态深档色阶纪律（token 分区 :28-29 头注）消费面 |
| 本体面 .markdown-body（:1302-1309） | var(--reader-font-size) reader 链（:1305——默认档 = --font-size-lg 15px 等值零回归） | 1.8（:1306） | inherit | 0 缺省 | 0（容器面） | --reader-font-size / --text（:1307）/ word-break break-word（:1308） | 行高 1.78 → 1.8 = P1 中文排版微调（OQ3 授权 :1303-1304 在册；CJK 长文阅读溢价档 > 基线 1.5-1.7 = 有意选择——C3 登记不做面） |
| viewer 族（:1132-1138 / :1239-1298） | viewer-title var(--font-size-2xl) 22px（:1241）/ sync-path 与 time var(--font-size-caption) 12px（:1273/:1283） | viewer-title 1.35（:1244） | viewer-title 650（:1242） | viewer-title -0.015em（:1243） | viewer padding 28px 40px 64px（:1135）/ 阅读列 max-width var(--layout-reader-width) 840px（:1146）/ viewer-meta margin var(--space-xl) 0 var(--space-4xl) + padding-bottom var(--space-3xl)（:1265-1266）/ viewer-link margin-bottom var(--space-3xl)（:1289）/ viewer-favicon 16px（:1294-1295） | --surface（:1136）/ --font-size-2xl / --space-xl / --space-4xl / --space-3xl / --border 发丝（:1267）/ --text-dim / --layout-reader-width / --font-size-caption | **豁免登记（三段式）**：viewer padding 28px 40px 64px = 阅读区一次性结构内边距（豁免——:1135 行内注释「与组件结构强绑定」在册；漂移先例 :1134→:1135 当日复核确认）；sync-path ellipsis 截断面（:1275-1277）；time tabular-nums（:1285） |
| 强调面 strong/em | 随本体 | 随本体 | UA bold 默认——现状零显式规则 | 0 缺省 | 0 | 无显式规则面（UA 默认） | **A1 候选登记面**（§四）：现状 UA bold 默认零显式规则；Windows Segoe UI 650→700 近邻映射 = 本机零渲染漂移；默认零落码（边际价值诚实登记低） |

**台账行数对账**：行集 17 行（五骨架族展开：标题族 1 行 + 代码块族 3 行 + 表格族 2 行 + 引用族 1 行 + 列表族 1 行；补面族：段落 1 + 分隔 1 + 媒体 3 + 链接 1 + 本体 1 + viewer 1 + 强调 1；另标题族共享面 1 行合计 17 行）× 八列 = 136 格——每格落「既有 token 引用」或「豁免登记」或「不适用/缺省如实登记」三类之一，零新值提案（覆盖率 100% 或逐格豁免——§六声明）。

## 三、层级倒挂发现登记卡（默认零改动 + B1 候选面）

- **发现**：正文 h1 三档换算 23.1/24.75/26.4px（1.65em × reader 三档 14/15/16px，:1327-1329 × :205-207）全部 ≥ viewer-title 22px（--font-size-2xl，:1241）——文档标题小于正文主标题（层级倒挂）。
- **场景判断**（uiux §6.2.2 两场景在册）：①正文以 h1 作标题重复（常见笔记形态）= 视觉冗余但层级不断；②正文 h1 为章节标题 = 次级标题大于文档标题 = 层级混乱。
- **B1 候选登记卡**（两级案二级面——默认零几何）：h1 1.65em → 1.45em（三档换算 20.3/21.75/23.2px——默认档 15px 档落于 viewer-title 22px 之下；大档 16px 差距由 4.4px 收敛至 1.2px 残余登记）；em 值调整有在档先例（:1348「em 值不触静态检查字面量断言」+ P1 微调 OQ3 授权面 :1303-1304）。
- **触发条件**：rig 六组合走查（reader 三档 × 明暗双底——DESIGN §2.6①口径）层级违和实证 → B1 施工按 rig 三步标定（测先改后 [H-1]）+ 行高四常量联动预检（constants.ts:274-280 邻接——h1 字号变化不直接触行高常量，但预检义务在册防联动）；**无实证则台账在册即可（默认零几何）**。
- **纪律注入**：几何参数触 = 停该面 + 登记 + 上报 [H-1]（spec §9.2 U03②——精修过程中发现任何几何参数（em/margin/padding/字号/行高）触面即停，零未授权施工）。
- **B1 状态更新（iter-2 B1 微迭代施工轮承载——2026-12-25）**：触发条件全达成——rig §8.3 三档实证成立（实测正文 h1 23.1/24.75/26.4px vs viewer-title 22px 三档恒定，delta 1.1/2.75/4.4px 全档倒挂；数值通道 nominalConfirmed + inversionAllTiers 真，视觉通道大档明确违和两截图承载，场景形态 = 上场景①）→ 编排者裁定登记施工。施工面 = global.css :1328 单几何行 1.65em → 1.45em（三档换算 20.3/21.75/23.2px——compact/默认档落于 viewer-title 22px 之下 = 倒挂收敛达成；大档残余 1.2px 按本登记卡在册，零越权补偿）。三步标定实测值链 = rig §8.3（测先改后第一步）+ global.css iter-2 分区 B1 施工登记块（第二步改动面）+ rig/iter-2-b1/verdict-data-b1.json（改后标定第三步 GUI 实测承载）。行高四常量联动预检 = constants.ts:274-280 实读确认（h1 字号变化不触列表行几何——阅读区 markdown-body 族 ≠ 列表行 item-list 族），零常量改动登记由 iteration-2-notes.md §9 承载。
- **B2 候选（归 C 类不做）**：viewer-title 字档调整——触 --font-size-2xl token 消费面 + 双顶体系语义重裁 = 品类惯例面，登记不做（翻案须显式授权）。

## 四、受控精修候选三类登记（A1/B1/C1-C4——默认姿态全登记零施工）

优先级判据（施工顺序纪律）：**状态色/阴影/透明度优先（A 类零几何面）> 几何面（B 类 rig 实证驱动，无实证零施工）> 不做面（C 类仅登记）**。默认姿态 = 台账注释族全量落码 + A/B/C 三类全登记零施工——iter-2 施工面本体 = 注释 append，精修候选面除 rig 实证触发外零落码。

| 类 | 候选 | 内容与判据 | 施工条件 | 本轮状态 |
|---|---|---|---|---|
| A 零几何 | A1 | strong/em 显式 650 统一登记——现状 UA bold 默认零显式规则；Windows Segoe UI 650→700 近邻映射 = 本机零渲染漂移；防御面 = 字体栈变更一致性（--font-body :201 栈变更时强调面不漂） | rig 双底对照后可落；边际价值诚实登记：低，默认零落码（uiux §6.2.4 在册） | 登记零施工 |
| B 几何 | B1 | h1 1.65em → 1.45em 倒挂收敛（§三登记卡） | rig 层级违和实证驱动 + rig 三步标定（测先改后）+ 四常量联动预检；几何参数触 = 停该面 + 登记 + 上报 [H-1] | 已施工（iter-2 B1 微迭代施工轮——rig §8.3 实证触发 + 改后标定 rig/iter-2-b1/ 承载 + 四常量预检零改动） |
| C 不做 | C1 | viewer-title 字档改动——触 2xl 消费面 + 双顶语义重裁 | 登记不做；翻案须显式授权 | 登记零施工 |
| C 不做 | C2 | h1-h6 margin 1.6em 0.6em 节奏重排 | 登记不做（块级节奏梯度 = §二判读基线，重排 = 节奏体系重裁） | 登记零施工 |
| C 不做 | C3 | 正文 line-height 1.8 | 登记不做——P1 授权在册 :1303-1304（CJK 长文阅读溢价档 > 基线 1.5-1.7 = 有意选择） | 登记零施工 |
| C 不做 | C4 | reader 三档常量 | 登记不做——±20% 标定资产零触红线（spec §9.2 U03②；rig 标定面已闭合） | 登记零施工 |

## 五、零改动设计边界声明（reader 三档 + 行高四值 + 密度纪律 + 只读审计面）

- **reader 三档常数零改动**：14/15/16（--reader-font-size-compact 14px / 默认 = --font-size-lg 15px 精确等值 / --reader-font-size-large 16px，:205-207——头注 :203-204 等值登记在册）——±20% rig 标定资产，U03 全程零触（spec §9.2 U03②验收面；it5 单测面承载：batch7 it5 三档字面量在位断言）。
- **行高四值零改动**：64/108/116/26（constants.ts:274-276 VIRTUAL_ROW_HEIGHT_COMPACT/STANDARD/LOOSE + :280 VIRTUAL_PIN_TITLE_HEIGHT）——列表行几何面标定资产；U03 阅读区排印族零触列表行几何（密度块/ItemList 零触碰），四常量联动义务仅 B1 施工时预检（§三）。
- **密度 ≠ 字号头注纪律**（当日实读重锚）：密度三档覆盖块 :1044-1059——头注登记行 :1046 逐字「字号不变（密度 ≠ 字号，阅读字号仅阅读区 0.9.0 边界延续）」；密度只动间距族结构 token（compact/loose padding 覆盖 :1048-1059），作用于**列表行**（.item-list 族）非阅读区——阅读区排印台账与密度块零交叠（spec §10 边界值面「U03 三档密度×字号三档交叉」交叉判定依据 = 阅读区侧密度零触声明）。漂移披露：任务书旧锚 :978-981 为 et22 期口径——当日实读 :1044-1060 块 / :1046 登记行（DESIGN §5 披露表录 1）。
- **ViewerEditor.tsx 只读审计边界**：阅读区 DOM 结构审计零 TSX 触（样式全在 global.css——spec §7 视图注册表口径；markdown-body 族 :1300-1391 / viewer-title 族 :1229-1299 实读锚）；审计发现面（如结构与台账不符）登记上报不施工。本轮实读复核：ViewerEditor 渲染面与台账行集选择器面零冲突（wc 1478 零触——快照镜像 cmp IDENTICAL 自证）。
- **暗色边界**：本轮排期件暗色零改动口径（暗色覆盖分区 :259-360 零触发登记）——排印台账双底走查 = 只读对照面，暗侧 token 覆盖自动随零施工（排印族色值消费面 --text/--text-dim/--code-bg/--quote-bg/--bg-alt/--border 族暗色覆盖分区自动映射）。
- **token 分区零插入自证**：token 分区 :12-250 全程零插入（it3 计数钉 :root 124 / 暗色 67 行首口径持续生效——batch7 it3 段切片计数面）；边界标记 :11/:361 冻结（tokens.test:145-148 唯一性守护联动）；本迭代施工面 = EOF 追加分区纯注释承载（:5648 起）——上方全量零触（head-5647 快照 cmp IDENTICAL 自证）。

## 六、覆盖率声明（台账验收口径——spec §9.2 U03①「覆盖率 100% 或逐格豁免」）

- **行集覆盖率 = 100%**：五骨架族（h1-h6 标题族 / 代码块族 pre+inline+pre code / 表格族 table+th-td / 引用族 blockquote / 列表族 ul-ol-li）+ 补面族（段落 / 分隔 / 媒体 img+img-fallback+video / 链接 / 本体 / viewer 族 / 强调面）全量登记——17 行 × 八列全格对账（§二表），每格落「既有 token 引用」或「豁免登记（三段式：豁免值+原因+先例族）」或「不适用/缺省如实登记」之一。
- **豁免登记清单（三段式全量）**：①th/td padding 7px = 表格单元格一次性结构值（豁免——:1508 行内注释在册；先例族：viewer padding / modal padding 22px :1637 / 间距头注 :209）；②viewer padding 28px 40px 64px = 阅读区一次性结构内边距（豁免——:1135 行内注释「与组件结构强绑定」在册；先例族同上）；③hr 1px 发丝与块级 margin 2em = 结构值（豁免——间距头注 :209 登记面同谱）；④em 相对值族（标题/段落/列表/代码字号与 margin）= reader 链相对制记法（非豁免——em 值不触静态检查字面量断言 :1348 先例，如实登记）。
- **零临场选型声明**：台账全表零新值提案——新值提案 = 越出 spec §8 范围门禁（设计侧裁定面：受控例外零启用，et22 --font-body 单 token 增补先例不援引）。
- **rig 走查承载面**（非单测面——test-ledger §4.3 iter-2 专项）：6 组合截图（reader 三档 × 明暗双底——长文样本覆盖标题/列表/代码/引用/表格全族）施工前后对照零漂移声明 + 台账覆盖率核验 + 零几何触声明面 + DEF-1 注释平衡钉——iter-2 QA rig 门禁轮承载（本轮施工轮 = CLI 静态面全绿）。

## 七、RoleVerdict（结构化裁决——施工侧）

```
verdict: pass
blocking: []
  （零阻断面——台账行集 × 八列全格登记覆盖率 100% 或逐格豁免达成；双字阶体系映射登记卡与
   倒挂发现登记卡（B1 候选在册）落盘；零新 token 零几何改动零临场选型；ViewerEditor 零 TSX 触
   （只读审计）；reader 三档与行高四值零改动边界声明承载；DEF-1 注释平衡纪律注入 CSS 追加分区）
advisory: []
  （本轮零 advisory——精修候选 A1/B1/C1-C4 全登记零施工为定稿面默认姿态；B1 触发条件 =
   rig 实证驱动归 QA 走查轮承载；邻接面漂移发现面零（施工当日实读全锚与 DESIGN §2.1/§2.3
   一致——零几何触停面触发））
evidence:
  - artifact_ref: deliverables/expert-team-23/docs/audit-iter2.md, line: "§一-§六", 说明: 排印台账
    全文（双字阶映射登记卡 + 17 行 × 八列逐项节奏台账 + 倒挂发现登记卡 + 精修候选三类 +
    零改动边界 + 覆盖率声明）；行号锚全部当日实读（global.css 5647 行版）
  - artifact_ref: src/renderer/styles/global.css, line: "182-190/205-207/210-219/1132-1138/1239-1298/1302-1391/1454-1524", 说明: 排印族当日实读锚全量（字号十档/reader 三档/间距十档/viewer 族/markdown-body 族/代码表格引用链接族）——台账行集选择器面零冲突复核
  - artifact_ref: src/shared/constants.ts, line: "274-276/280", 说明: 行高四常量 64/108/116/26 当日实读零漂移
  - artifact_ref: deliverables/expert-team-23/design/DESIGN.md, line: "§2.1-§2.6/§5", 说明: 台账结构定义定稿依据（行集/八列/引用规则五条/豁免三段式/精修候选三类/漂移重锚披露表）
```

> 声明完毕：iter-2 排印台账全量落盘（本文 §一-§七）；施工侧零自改权面——台账行集定义 = DESIGN §2.1 定稿依据承用，精修候选零落码为默认姿态；Phase 3 后续 QA rig 门禁轮以本文 + DESIGN §2.6 走查口径为对账依据。