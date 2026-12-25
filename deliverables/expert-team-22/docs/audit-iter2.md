# audit-iter2.md — expert-team-22 iter-2 U02 视觉 token 层精细化审计台账

> 日期：2026-12-25 ｜ 版本：0.22.0 → 0.23.0 ｜ 轮次：iter-2 全串行第 2 棒（U02 视觉 token 层精细化）
> 设计权威：design/DESIGN.md §2 终稿（§2.1 elevation 五档 / §2.2 焦点环零新增 / §2.3 D6 终裁 / §2.4 D7 b2 终稿 / §2.5 --font-body 义务面 / §2.7 受保护面）；冲突解 = DESIGN.md 终稿为准。
> 编排者裁定：新项 A——D6+D7 均归 iter-2；审计台账 = 本文件单文件三节；审计面 = 文档面（token 值确定性计算与清单审计，非 GUI 实测——rig 视觉锚 deferred Phase 4 rig 轮承载，偏差登记，零单测冒充实测）。
> 纪律：零 git（快照 = 回滚锚点：snapshots/iter-2/pre/ 五件镜像 + SHA256 前态指纹）；真实库零触达（E:\tool\zsk + data junction find -L 双根 mtime-in-window 扫描零命中——施工前/后双采样）；组件面零改动；tokens.test.ts 受保护全程零触（镜像 IDENTICAL 自证）。
> 方法：机械脚本复测（仓外 Temp：audit-data.mjs A-E 节 / d7-switch.mjs / verify-draft.mjs——仓内零写入）+ 基线对照（design/.scratch/research/design/contrast-audit-draft-output.txt 只读）+ 施工终态 global.css 5453 行 grep/sed 采集。判定口径：AA-normal 4.5:1 / AA-large 3:1（WCAG 2.x）。

## 一、焦点审计表（覆盖 100%）

采集法：施工终态 global.css :focus / :focus-visible / :focus-within 全量机械 grep（11 规则面 + 1 辨析登记）+ var(--ring) 消费面盘点（7 枚——与焦点规则面成对同源）。DESIGN §2.2 焦点环候选终裁 = 零新增确认：本轮零新焦点 token、零焦点规则改动（D7 66 处切换面 = 组头/时间戳/提示/空态四族，与焦点规则面零交集——机械核验；D6 按钮面 = 底色/边框色通道，焦点通道零触）。

| # | 面 | 现行号 | 焦点处理 | 结论 |
|---|---|---|---|---|
| 1 | 全局兜底 :focus-visible | :440-443 | outline 2px solid var(--accent) + outline-offset 2px | 在位（无专项面全量兜底） |
| 2 | .search-input:focus | :568-572 | 三件套：surface 底 + accent 边框色 + var(--ring)（:571） | 在位 |
| 3 | .tag-color-btn:focus-visible | :851-854 | opacity 1 披露面（行 hover/焦点同源）+ 全局 outline 兜底 | 在位 |
| 4 | .editor-input:focus | :1567-1569 | var(--ring)（:1569） | 在位 |
| 5 | .editor-textarea:focus | :1591-1593 | var(--ring)（:1593） | 在位 |
| 6 | .list-sort-select:focus-visible | :3268-3271 | var(--ring)（:3271） | 在位 |
| 7 | .viewer-find-input:focus-visible | :3366-3369 | var(--ring)（:3369） | 在位 |
| 8 | .quick-capture-input:focus | :3616-3617 | var(--shadow-lg) + var(--ring) 组合（:3617） | 在位 |
| 9 | .capture-window-input:focus | :3653-3655 | accent-border 边框色通道（:3654）+ 全局 outline 兜底 | 在位 |
| 10 | .attr-row:focus-within .attr-row-delete | :3785-3788 | focus-within 联动可见披露面（hover 同源） | 在位 |
| 11 | .tab-bar-item:focus-within .tab-bar-close / .tab-bar-close:focus-visible | :5358-5363 | focus-within 双可见披露面（C122 tab-bar 族先例） | 在位 |
| 12 | （辨析）.tag-color-swatch:hover | :919-921 | var(--ring) hover 面——ring 焦点/hover 共用 token | 辨析登记（非焦点面） |

覆盖 100% 结论：全 CSS 焦点面全部具备可见焦点处理（全局 outline 兜底或 ring/边框色/联动披露专项面——零无处理裸面）；ring 7 枚消费面（:571/:920/:1569/:1593/:3271/:3369/:3617）与上表焦点规则面成对同源（:920 = hover 辨析面）。本轮 D6/D7 改动与焦点面零交集（机械核验）——焦点审计覆盖 100%、零回归、零新增（DESIGN §2.2 终裁确认）。

## 二、对比度实测表（31 对 [D-11] 基线复测 + 高风险面清单）

复测法：WCAG 2.x 相对亮度（sRGB 通道线性化 → L = 0.2126R + 0.7152G + 0.0722B → CR = (L_hi + 0.05) / (L_lo + 0.05)）；脚本 = audit-data.mjs A 节（仓外 Temp，只读基线 txt + 施工终态 CSS）；31 对逐对复算并与基线表列值对照。

### 2.1 31 对基线复测——31/31 一致（零算值漂移）

浅色 16 对：

| 消费面（fg × bg） | 基线 | 复测 | 判定 |
|---|---|---|---|
| text #24292f × surface #ffffff | 14.65 | 14.65 | 一致 — AA-normal PASS |
| text #24292f × bg #f5f6f8 | 13.55 | 13.55 | 一致 — AA-normal PASS |
| text-dim #667085 × surface #ffffff | 4.97 | 4.97 | 一致 — AA-normal PASS（D7 A 层 light 主消费面） |
| text-dim #667085 × bg #f5f6f8 | 4.60 | 4.60 | 一致 — AA-normal PASS（D7 A 层 light 次消费面） |
| text-faint #98a2b3 × surface #ffffff | 2.58 | 2.58 | 一致 — FAIL (<3:1)（治理对象——A 层 66 处切换完成；残surface 见 2.4） |
| text-faint #98a2b3 × bg #f5f6f8 | 2.38 | 2.38 | 一致 — FAIL (<3:1)（同上） |
| accent #0d9488 × surface #ffffff | 3.74 | 3.74 | 一致 — AA-large only（D6 base 改引前基线 = 修正动机） |
| accent-strong #0f766e × surface #ffffff | 5.47 | 5.47 | 一致 — AA-normal PASS（D6 base 终裁消费面——白字主色面对称同值） |
| badge-note #0f766e × #e6f6f3 | 4.91 | 4.91 | 一致 — AA-normal PASS |
| badge-link #0b6bcb × #e3f1fd | 4.59 | 4.59 | 一致 — AA-normal PASS |
| badge-video #b45309 × #fdf0d5 | 4.45 | 4.45 | 一致 — AA-large only |
| badge-music #be185d × #fde8f0 | 5.17 | 5.17 | 一致 — AA-normal PASS |
| badge-lock #667085 × #e7ebf0 | 4.15 | 4.15 | 一致 — AA-large only |
| on-accent #fff × accent #0d9488（btn-primary 基线） | 3.74 | 3.74 | 一致 — AA-large only（D6 修正动机面） |
| warn-fg #92600a × warn-bg #fdf6e8 | 5.01 | 5.01 | 一致 — AA-normal PASS |
| mark-text #6b4e00 × mark #ffe9a8 | 6.44 | 6.44 | 一致 — AA-normal PASS |

深色 15 对：

| 消费面（fg × bg） | 基线 | 复测 | 判定 |
|---|---|---|---|
| text #e4e9ee × surface #161c22 | 14.05 | 14.05 | 一致 — AA-normal PASS |
| text #e4e9ee × bg #0f1418 | 15.16 | 15.16 | 一致 — AA-normal PASS |
| text-dim #a3adb8 × surface #161c22 | 7.54 | 7.54 | 一致 — AA-normal PASS（D7 A 层 dark 主消费面——富余） |
| text-dim #a3adb8 × bg #0f1418 | 8.14 | 8.14 | 一致 — AA-normal PASS（D7 A 层 dark 次消费面——富余） |
| text-faint #717d89 × surface #161c22 | 4.08 | 4.08 | 一致 — AA-large only（dark 残面可接受登记——见 2.4） |
| text-faint #717d89 × bg #0f1418 | 4.41 | 4.41 | 一致 — AA-large only（同上） |
| accent #2dd4bf × surface #161c22 | 9.22 | 9.22 | 一致 — AA-normal PASS |
| on-accent #062a25 × accent #2dd4bf | 8.26 | 8.26 | 一致 — AA-normal PASS |
| badge-note #5eead4 × #12352f | 9.01 | 9.01 | 一致 — AA-normal PASS |
| badge-link #7cc0f7 × #0f2a44 | 7.48 | 7.48 | 一致 — AA-normal PASS |
| badge-video #fbbf24 × #32270d | 8.79 | 8.79 | 一致 — AA-normal PASS |
| badge-music #f7a8c9 × #3a1530 | 8.57 | 8.57 | 一致 — AA-normal PASS |
| badge-lock #a3adb8 × #2c343d | 5.54 | 5.54 | 一致 — AA-normal PASS |
| warn-fg #fcd34d × warn-bg #32270d | 10.17 | 10.17 | 一致 — AA-normal PASS |
| mark-text #ffe9a8 × mark #57450b | 7.73 | 7.73 | 一致 — AA-normal PASS |

### 2.2 token 值漂移核查（D6 零值移动实证）——38/38 命中

方法：基线行出现之全部 hex 值 ⊆ 当前分区 token 值集（浅色 19 值 + 深色 19 值，按主题去重计 38）——全数命中 = token 值零漂移；D6「仅改引用不动值」在 token 值层面实证（audit-data.mjs B 节）。同锚互证：等值红线 tokens.test :166-175 值钉在位（:169 accent / :170 accent-strong——测试件受保护零触，镜像 IDENTICAL）+ batch6 it5 自证链（草案正则双反斜杠形态 = 与测试件源码字面 \s* 形态匹配——verify-draft.mjs 实测 true/true；单反斜杠转写形态 = false——误转写修正登记，草案逐字零偏差落码）。

### 2.3 D6 高风险面——btn-primary 三态组合复测（终裁值全吻合）

| 态 | 组合 | light | dark | 判定 |
|---|---|---|---|---|
| base（改后现状 :659-663） | on-accent × accent-strong | 5.47（终裁 5.47 吻合） | 10.39（补充计算） | AA-normal PASS 双主题 |
| hover（改后现状 :665-668） | on-accent × accent-deep | 7.61（终裁 7.61 吻合） | 6.18（终裁 6.18 吻合） | AA-normal PASS 双主题 |
| active（零改动 :670-672） | on-accent × accent-deep | 同 hover（accent-deep 改前已在位） | 同 hover | 同上 |
| 基线对照（改前） | on-accent × accent | 3.74 AA-large only = 修正动机 | 8.26 AA-normal PASS | — |

登记：active 规则零改动（background --accent-deep 改前已在位——DESIGN §2.3 四行终裁对应）；color :662 --on-accent 零触碰；按压差异化 = .btn:active scale(var(--motion-scale-press)) transform 通道（:475-477——hover 与 active 底色同值 = accent-deep 档唯一性约束，最优分布登记）；同色聚集披露 = .btn-restore :691（文字色角色 --accent-strong :697——D6 后主按钮底色与还原按钮文字色共享 token 面，角色不同零碰撞）；tsx 面零改动（btn-primary className 消费面恒定）。

### 2.4 D7 高风险面清单——A 层 66 处 + B 层豁免 8 + 待裁 17（合计 91 = 全量盘点闭合）

A 层切换清单（var(--text-faint) → var(--text-dim)，66 处——旧行号 = 施工前盘点基线；新行号 = 施工终态 old+66；d7-switch.mjs 逐行精确匹配断言 + audit-data.mjs D 节双机械核验 66/66）：

| 族 | 数 | 旧行号（盘点基线） | 新行号（施工终态） | §2.4 锚点核验例（选择器 × 现行号） |
|---|---|---|---|---|
| 组头/节头微标签族 | 25 | 657/911/2256/2337/2387/2570/2581/2685/2912/3097/3455/3659/3769/3971/4063/4116/4244/4340/4460/4533/4584/4678/4853/4933/5104 | 723/977/2322/2403/2453/2636/2647/2751/2978/3163/3521/3725/3835/4037/4129/4182/4310/4406/4526/4599/4650/4744/4919/4999/5170 | sidebar-title :723 / list-header :977 / palette-group-title :2322 / pin-section-title :2403 |
| 时间戳/计数/元信息族 | 13 | 705/973/1218/2295/2516/2610/2724/3262/3399/3516/4300/4965/5051 | 771/1039/1284/2361/2582/2676/2790/3328/3465/3582/4366/5031/5117 | type-count :771 / list-item-time :1039 / viewer-time :1284 / palette-row-time :2361 |
| 提示/披露文本族 | 16 | 1544/1618/1779/2212/2795/2859/2879/3594/3891/4393/4409/4418/4734/4862/5066/5166 | 1610/1684/1845/2278/2861/2925/2945/3660/3957/4459/4475/4484/4800/4928/5132/5232 | editor-hint :1610 / form-hint :1684 |
| 空态描述族 | 12 | 887/997/1092/1147/2310/2618/2752/3119/4307/4401/4484/4720 | 953/1063/1158/1213/2376/2684/2818/3185/4373/4467/4550/4786 | sidebar-empty :953 / list-empty :1063 / empty-state-desc :1213 |

实测对照：切换后消费面 = --text-dim——light 4.97/4.60 双底 AA-normal PASS（2.1 表），dark 7.54/8.14 富余。族归类依据 = DESIGN §2.4 b2 终稿族定义 + 当日实读语境（施工侧裁定；~64 为约数，族清单 66 为准——偏差登记于 ITERATION-NOTES）。

B 层豁免 8 处（零触——豁免理由逐面登记）：

| 面 | 旧 → 新 | 豁免理由 |
|---|---|---|
| placeholder ×4（输入占位族） | 503→561 / 2243→2309 / 3547→3613 / 3584→3650 | 瞬态面——输入态才现，非持久阅读面；边框/焦点色面承载辨识义务 |
| .search-kbd 键帽 | 525→583 | 键帽词族五要素同配方——.kbd 案 B 五要素先例（padding/border/radius/surface/faint/mono/micro/line-height 16px——键帽语义面；「search-kbd 同配方先例」注释在册） |
| .kbd 键帽 | 4993→5059 | 同上（键帽词族——.kbd 规则现行 :5053-5063） |
| mcp-dot.off 状态点 background | 1829→1895 | 状态点背景消费双通道——JSX 文本标签伴生（「MCP 运行中/未运行」+ title——StatusBar.tsx:108-111 核验，文本标签非唯一载体） |
| sync-dot base 状态点 background | 1872→1938 | 同双通道——sync-status-text + title 伴生（App.tsx:429-432 核验；running/warn/ok/err 态环面另族零触） |

归册待裁两面 17 处豁免倾向默认（零触——登记备复核；编排者复核若升档任一面 → 受控增量 + it5 名单 +1 行条件例外联动（test-ledger §6.3 草案消息在册面——b1 先例）；b2 终稿 = 本轮名单零改动）：

弱化/非活动族 8 处：

| 面 | 旧 → 新 | 豁免理由（弱化语义 = 设计目的面） |
|---|---|---|
| 折叠弱化标记 | 2442→2508 | 折叠态弱化标记面——升档破坏折叠/展开层级 |
| filter-date-sep 装饰分隔 | 3172→3238 | 装饰性非阅读文本面 |
| todo-check 完成弱化标记 | 3393→3459 | 完成态弱化 = 设计目的面（完成/未完成层级通道） |
| attr-col-key 列头 | 3679→3745 | 列头弱化面 + 双通道（列签文本伴生——NoteAttributesSection.tsx:173-175「属性名/属性值」列签核验） |
| attr-col-value 列头 | 3686→3752 | 同上 |
| summary-auto-tag | 3856→3922 | 自动标签弱化披露面（非交互） |
| calendar-cell-outside | 4011→4077 | 跨月单元格弱化 = 日历惯例面 |
| db-td-faint | 4202→4268 | 数据库表格单元格弱化面（表格密度可读性优先） |

操作钮面 9 处：

| 面 | 旧 → 新 | 豁免理由 |
|---|---|---|
| search-clear | 542→600 | 图标操作钮面（aria-label 伴生） |
| bulk-chip-remove | 2194→2260 | chip 移除钮面（图标钮） |
| outline-collapse-btn | 2429→2495 | 幽灵钮面（btn-icon 组合——图标 currentColor 随父级流动） |
| search-recent-x | 2952→3018 | 最近搜索清除图标钮 |
| search-recent-clear | 2975→3041 | 清除全部钮面 |
| search-chip-clear | 3067→3133 | chip 清除图标钮 |
| list-sort-label | 3189→3255 | 排序控件组件标签面（控件族，非阅读文本） |
| hit-preview-close | 3461→3527 | 关闭钮面（图标钮） |
| hit-preview-arrow | 3499→3565 | aria-hidden 装饰图标面（装饰箭头——非文本阅读面） |

残余风险登记（高风险面清单闭合）：
1. faint light 2.58/2.38 (<3:1 FAIL) 残面 = B 层瞬态/键帽/状态点（双通道）+ 待裁弱化/钮面——豁免理由逐面上表登记；rig 轮复核若需升档 → 上表受控增量路径。
2. faint dark 4.08/4.41（AA-large only）——dark 残面可接受登记（b2 终稿实测口径：dark 侧单 token 语义已达标——豁免面非 dark 治理对象）。
3. 层级语义补偿（contract-design §6.3 披露面）：A 层切换后元信息与正文共享 dim 色面——层级由字号通道承载（micro 11 / caption 12 vs body 13 既有阶梯零触——等值红线字号族 :182-190 零移动）+ 字重通道（既有档位零触）——同色代价非阻断（双底实测 PASS）。

## 三、elevation 规则表（五档 + 现状盘点 + 四面复核）

规则表承载 = token 分区注释族 :133-153（elevation 使用规则表——DESIGN §2.1 五档终稿 + uiux §4.6 O-1 机会表；注释族承载零新 token——spec §8「五枚既有阴影 token 零新增」锁定面；五枚定义 :127-131 既有零新增机械计数确认）。五档规则表（注释族逐字面见 global.css :133-153——本表 = 审计复核视角）：

| 档 | 消费类 | 规则 | 现状盘点证据（机械计数） |
|---|---|---|---|
| 1 常驻控制面 | .btn 族常驻控件 | --shadow-sm | sm 5 枚：:520 topbar-brand::before（品牌组合——sheen inset 复合）/ :623 .btn（常驻模板配方）/ :1390 markdown-body video / :3098 search-chip-row / :3352 viewer-find-bar |
| 2 卡片/静态容器 | weekly-card/db-board-card 族 | 发丝优先零默认影（1px var(--border)） | Hairline First 族在位（design-commands [I-2]）——卡片面零默认影值 |
| 3 菜单类轻量浮层 | OverflowMenu（iter-3 首消费者） | --shadow-md + 1px var(--border) | 既有 md 2 枚现面在册：:1451 kb-media-resume-overlay / :2128 bulk-bar（非菜单类族——读多改少现面保留零翻案，登记） |
| 4 对话框/遮罩族重浮层 | .modal 族/遮罩 | --shadow-lg + modal-mask | lg 18 枚机械计数在册：:901/:1641/:1984/:2292/:2443/:2556/:2626/:2734/:2972/:3150/:3304/:3505/:3606/:3617（lg+ring 组合）/:3824/:4589/:4638/:4849——.modal :1641 + mask z100 族同谱 |
| 5 列表选中态 | .list-item.active 族 | inset 内环零影 | inset 词族 4 枚：:925 swatch.active（2px surface 内环）/ :995 list-item.active（1px accent-ring 先例）/ :4101 calendar-cell-selected（1px border-strong）/ :4342 db-board-card.active（1px accent-ring） |

辨析登记：--ring = 焦点态环非高度档（7 枚消费面——一节表面成对 + :920 hover 辨析面）；--shadow-xs = 媒体框轻影唯一消费（:1371 markdown-body img 1 枚）。

四面复核清单审计（spec §9.2 U02④——卡片/浮层/对话框/下拉面，每面阴影选型引明文规则零临场）：
1. 卡片面复核：档2 规则 = 发丝优先——weekly-card/db-board-card 1px border 族在位，零影默认值——规则引用面在位（零临场）。
2. 浮层面对核：档3 规则 = md+border——OverflowMenu 首消费者登记（iter-3 实施承载 contract-design §7.3）；既有 md 2 枚 = 媒体续播浮层/批量操作栏（非菜单类族——现面保留零重排；规则表治理新增选型面——读多改少登记）。
3. 对话框面复核：档4 规则 = lg+mask——存量 lg 18 枚零翻案零重排（.modal :1641 / 调色板面板 :901 / mask z100 同谱）——18 枚 = grep 机械计数权威口径。
4. 下拉面复核：既有下拉族现面在册（标签调色板面板 :901 lg 在册；最近搜索族面板面）——新增下拉类（OverflowMenu）选型 = 档3 md+border 明文登记——零临场。
5. 选中态面附带复核（档5）：inset 内环词族 4 枚零影（三节表）——list-item.active accent-ring 先例面在位。

暗色豁免复核：--shadow-* 族暗底阴影感知弱沿用零覆盖 + --ring/--brand-gradient var 组装自动随——暗色豁免登记注释族 :354-359 在册（既有面零触）——elevation token 暗面零动作确认（b2 零新 token 联动面）。

## 审计复现路径（尾注）

- 机械脚本（仓外 Temp——仓内零写入）：C:/Users/87110/AppData/Local/Temp/et22-iter2/audit-data.mjs（A-E 节：基线复算/漂移核查/D6 组合行/A 层新行号/焦点采集）+ d7-switch.mjs（D7 切换 + 计数核验 91→25 / 59→125）+ verify-draft.mjs（it4/it5 草案正则验证）。
- 复跑：PATH 注入 /e/tool/node-v26 后 node audit-data.mjs（只读基线 txt + 施工终态 CSS——幂等可重跑）。
- 数据源：基线 txt = design/.scratch/research/design/contrast-audit-draft-output.txt（31 对只读）；施工终态 = global.css 5453 行（5366→5453：token 分区 +58 / D6 头注 +8 / iter-2 分区 +21）+ batch6 121 行（96→121：it4/it5 describe +25）。
- 机械计数口径：grep -cE "^[[:space:]]*it\("（严格行首口径——宽松 grep 超计数坑在册）；elevation 消费数 = grep -c "var(--shadow-XX)" 现行号面。