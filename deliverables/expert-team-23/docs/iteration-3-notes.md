# expert-team-23 · iter-3 迭代笔记（施工轮——v0.29.0 动效规则表定稿与入场统一 U04）

> 日期：2026-12-25 ｜ 作者：贾思敏（前端工程师）｜ 窗口：21:53:14（预快照）→ 21:57（门禁终跑）
> 性质：iter-3 施工轮 = U04 登记面 + 金丝雀落码；纪律 = 零规则零几何零视觉漂移（纯注释承载 + 文档落盘 + 测试落码即绿）。
> 版本面：本轮 0.28.0 零触（v0.29.0 bump = 收尾打包轮面，非本轮职责）。

## §1 施工记录（声称修改集 = 快照镜像 diff 对账面）

### 1.1 施工前快照（回滚锚——动手第一步）

- deliverables/expert-team-23/snapshots/iter-3/pre/global.css（wc 5756，与源件 cmp IDENTICAL）
- deliverables/expert-team-23/snapshots/iter-3/pre/batch7-contract-guards.test.ts（wc 294，与源件 cmp IDENTICAL）
- 快照形态 = 平铺两件（沿 iter-2/pre 惯例）；cmp 双件自证通过（施工前零漂移基线）。

### 1.2 声称修改集（file:line 明细；wc 增量逐项吻合）

| 件 | 动作 | 行范围 | wc 增量 | 口径 |
|---|---|---|---|---|
| src/renderer/styles/global.css | EOF 追加 iter-3 分区（前空行 :5757 + 分区 :5758-5864） | 头注 :5758（钉措辞「expert-team-23 iter-3 U04 动效规则表定稿与入场统一主题分区」——batch6 :184 先例同构 + iter-2 :5649 头注格式同构）；15 注释块 = 施工登记/矩阵五行（:5767-5789）/七枚对账/豁免登记/缓动校正披露/决策树①-⑤/不做清单/reduced-motion 复核/JS 面登记/纪律声明 | 5756 → 5864（+108 = 空行 1 + 分区 107） | wc -l 口径；尾换行保留（原尾结构沿册） |
| src/shared/__tests__/batch7-contract-guards.test.ts | append-only 追加 iter-3 describe（it6/it7） | describe :297-364；it6 :298-336（19 断言）；it7 :338-363（10 断言）；收束 :364 | 294 → 363（+69） | wc -l 口径；split 口径 364 行；无尾换行（仓库 TS 惯例沿册） |
| deliverables/expert-team-23/docs/audit-iter3.md | 新建（U04②③④ 台账） | 113 行 wc / 114 行 split / 无尾换行（沿 audit-iter2.md 尾态惯例）；§一枚举 18 行表 + §二 18×4 = 72 格台账 + §三现状核验结论 + §四 JS 面登记栏 + §五零触复核 + §六规则表指针 + §七 RoleVerdict | 新建 +113 | wc -l 口径 |
| deliverables/expert-team-23/snapshots/iter-3/pre/ | 新建两件（快照） | global.css + batch7-contract-guards.test.ts | 快照面（非施工面） | — |

### 1.3 进阶面登记零施工（默认姿态全登记）

- U04③ reduced-motion :455-460 唯一媒体查询锚 = 只读复核登记在位（零施工承诺沿册：零新面即零新核验义务）；rig 补走查（系统「显示动画」关闭态双通道实证）= 后续独立轮面，本轮零 GUI 动作。
- OutlinePanel.tsx :66-67 matchMedia 条款 = 只读复核登记在位（零触——it7 单测面字面量断言承载；iter-1 独占写面后零触复核）。
- modal 族 18 组件 TSX = 只读审计面（读多改少零结构触——样式全经 .modal-mask :1630 / .modal :1643 全局规则自动继承，组件级零个别消费）。
- palette 面板面（.command-palette :2284 零动画声明）= 现状登记面（§三 advisory——纳入入场统一范围与否归编排者裁定，零施工）。

## §2 门禁实跑值（2026-12-25 21:55-21:57 窗口——不信自报机械核验对账面）

| # | 门禁路 | 期望 | 实跑值 | 判定 |
|---|---|---|---|---|
| 1 | npm test 全量 | 136 文件 / 2324 例 exit 0 | 136 passed / 2324 passed（基线 2322 + it6 19 断言面 2 例增量闭合；Duration 11.67s） | 通过 |
| 2 | npx tsc --noEmit | 0 错误 | exit 0 | 通过 |
| 3 | DEF-1 注释平衡（batch6 it10 :208 口径 node split） | 平衡保持 | 425 == 425 BALANCED（施工前 410==410 + 分区 15 注释块 = +15/+15） | 通过 |
| 4 | token 行首口径（it3 计数钉同口径） | 124/67 零漂移 | :root 124 / 暗色 67（token 分区 :12-250 零插入；分区追加在 token 分区结束标记之后零影响） | 通过 |
| 5 | P0 三禁扫描（施工三件：分区段/batch7 iter-3 段/台账） | 零命中 | emoji 0 / hex 0 / 紫粉渐变 0 / AI 模板味 0（三件全零——台账 U+2713 两枚已纯文化替换，见 §6 坑 3） | 通过 |
| 6 | mtime 窗归因（窗起 21:53:00） | 命中 = 声称集 | 源根命中 5 件 = global.css / batch7 / audit-iter3.md / snapshots/iter-3/pre 两件（+ 本 notes 落盘后复扫登记）；根配置件窗内零命中 | 通过 |
| 7 | 双根判定面（真实库 E:\tool\zsk，! -path "*/.kbmeta/*" 豁免口径） | 0 命中 | 0 命中（路径式豁免口径 find 实跑） | 通过 |
| 8 | 版本面 + 框架配置五件 | 0.28.0 零触 | package.json version 0.28.0（mtime 21:45:18 窗前）；tsconfig×3/vitest.config/electron.vite.config 窗内零命中 | 通过 |

补充自证：零 git 操作（全程零 git 命令）；本轮零打包（零 build 动作）；装机版 C:/Program Files 零触；真实库 data 联接零触达；不关机。batch7 单跑先证（落码即绿纪律——it1-it7 7/7 passed 9ms）后全量复证。

## §3 漂移与披露登记

1. **缓动面消费实读校正披露**（DESIGN §3.1/§5 披露 4——分区内登记 + 台账 §2.6 承用）：uiux §7.2 类 1 缓动栏旧述「--ease-standard（位移项 --ease-out）」——当日 15 枚 kb-* 消费面实读全部 var(--ease-out)（grep 复核 :1202/:1630/:1643/:2446/:2560/:2629/:2737/:3112/:3157/:3288/:3827/:4591/:4641/:4851/:5491）；--ease-standard 实际消费面 = 过渡族四属性（:452）。定稿矩阵以消费面实读为准——表述校正非现状改动，零行为影响。
2. **mask 枚举三口径差**：PRD 12 组件（et22 期）/ uiux 16 文件（Phase 1）/ 当日实读 18 文件 / 19 JSX 站点（审计执行面）——台账头注三口径并列披露（DESIGN §3.4 格式），供编排者裁定在册口径更新（advisory-iter3-1）。
3. **CommandPalette/QuickSwitcher 面板面现状**：.command-palette 族零动画声明（mask 面统一在位；面板面非 .modal 继承面）——U06 承载结论「对话框入场统一」范围 = 对话框族 .modal 面（设计侧「偏差面零」结论在该范围内成立）；palette 面板面是否纳入 = 编排者裁定面（advisory-iter3-2，零施工登记）。
4. **任务书锚 vs 当日实读**：reduced-motion :455-460 / OutlinePanel:66-67 / C18 :232-234 / 通配先例 :243-244 / batch6 :184/:208 / token :229-238 / keyframes :470-472 / 过渡族 :445-453 / 按压 :475-482 / 红线 :463——全部当日复核无漂移（DESIGN §5 披露 7 同口径）。
5. **sed 行号读数陷阱**（本轮施工侧踩坑，见 §6 坑 4）：CommandPalette mask 站点经 sed 区间读数与 grep -n 相差一行——以 grep -n 权威口径裁定（:197 与契约文档一致），台账行号一律 grep -n 实读。

## §4 Advisory 登记（零施工权面——归编排者/设计/QA 轮裁决）

- frontend-advisory-iter3-1：mask 族口径差（12/16/18）——台账以 18 组件枚举为准；请编排者裁定 PRD/uiux 在册口径是否同步更新（设计侧 design-advisory-1 同口径承接）。
- frontend-advisory-iter3-2：palette 面板面零动画现状——纳入入场统一范围与否归编排者（纳入 = 新施工面须另轮派发；本轮零施工姿态）。
- frontend-advisory-iter3-3：rig 补走查面（reduced-motion 系统态双通道实证 + 矩阵五类节奏对照截图）= 后续独立轮面——本轮登记轮零 GUI 动作，走查义务沿册不消失。

## §5 注入口径施工侧落地逐项对账

| 注入件 | 落地面 | 对账 |
|---|---|---|
| U04① 定稿矩阵五行 × 五列 | 分区 :5767-5789 五行注释块（入场·浮层/入场·内联/退场/hover/按压——触发面/时长 token/位移 token/缓动/语义五列全引既有七枚 token） | 落地（it6 词族 toMatch 锚承载） |
| U04① 决策树①-⑤ + 不做清单六项 | 分区决策树块（⑤ = U04④ 规范面条目化）+ 不做清单块（spring/FLIP/scroll-linked/退场状态机/stagger/装饰性循环——[H-8] 参照登记不引入） | 落地（it6 双 toMatch 锚承载） |
| U04② 审计台账 18 组件四栏 | audit-iter3.md §一/§二（72 格全格对账覆盖率 100% 逐格豁免零）+ 三口径并列披露头注 | 落地（it7 锚承载） |
| U04③ reduced-motion 零触复核 | 分区复核登记块 + 台账 §五（:455-460 锚在位——零新面即零新核验义务承诺沿册） | 落地（it6 :455-460 三断言承载） |
| U04④ 双面承载（编排者终裁 = 采纳设计侧建议） | 规范面 = 决策树⑤条款化（分区）；事实面 = 台账 §四 JS 动效面登记栏；OutlinePanel:66-67 零触 | 落地（it6 ①-⑤ 词族 + it7 :66-67 字面量双承载） |
| 单写者切换面（it6-it7） | batch7 append-only 追加 describe :297-364；it1-it5 零触（快照 cmp 对账面承载——:94-295 既有面零改） | 落地 |
| 段切片锚防假绿 | it6 css.slice(css.indexOf('expert-team-23 iter-3'))——batch6 it8 :167-171 先例 + :169「全文件锚不可靠」口径逐字承用 | 落地 |
| 期望值溯源契约文档（禁④） | 七枚计数 → contract-design §2.2 it6 行 + design-tokens §3；词族 → DESIGN §3.1-§3.3 定稿面；台账锚 → DESIGN §3.4；:66-67 → spec §9.2 U04④ + DESIGN §3.5 | 落地（it6/it7 尾注登记承载） |
| DEF-1 高危触面纪律 | 分区注释文本禁相邻星号-斜杠序列 + 通配记法空格分隔（:243-244 先例）；施工后 425==425 平衡自证 | 落地 |
| grep 三形态口径（advisory-E） | 台账 §一：双引号 17 站点 / 反引号模板字面量（TagManageDialog:122 实证）/ 多类组合（ShortcutHelpDialog:26）；测试断言面不计消费面 | 落地 |

## §6 踩坑登记（本轮新发现——Cognee 沉淀面）

- 坑 1：现象 = Git Bash grep 实为 ugrep，`grep -v "//$"` 类以斜杠开头的模式被解析为选项报「invalid option -」→ 根因 = ugrep 选项解析面与 GNU grep 差异 → 方案 = JSX 站点枚举改 className 过滤口径（grep -rn className | grep modal-mask——注释行天然不含 className 零污染）。
- 坑 2：现象 = iter-3 分区首版段内行首口径 2 枚违规（七枚对账块续行以 --duration-fast / --motion-distance-sm 开头）→ 根因 = 注释续行折行时 token 名落行首 → 方案 = 行包重写（续行一律中文/非 -- 字符起头）+ 施工脚本段内 /^\s*--(duration|motion|ease)/ 计数 = 0 机械自证；教训 = 注释施工前预登记「行首禁 --token 名」折行纪律（it3 计数钉同源口径）。
- 坑 3：现象 = 台账正文两处 U+2713 勾号字符落入 P0-1 emoji 区段扫描（2700-27BF Dingbats；本笔记以码点记法书写为审计对象非视觉元素——DESIGN §6 U+00D7 同纪律）→ 根因 = 文档散文装饰符号未过扫描口径 → 方案 = 纯文文化替换（「mask 面统一在位」）——声称集 P0 零命中自设严格口径，不依赖「.md 非 UI 代码」豁免（icon-governance 扫描域 ts/tsx/jsx 口径虽不触 .md，零命中面更净）。
- 坑 4：现象 = sed -n 区间读数与 grep -n 行号相差一行（CommandPalette mask 站点）→ 根因 = 区间读数目视数行易错位（空行/return 行计差）→ 方案 = 行号登记一律 grep -n 权威口径（:197 与契约文档在册值一致自证）；Cognee 在册「行号漂移重锚」纪律同源延伸。

## §7 零触自证汇总

- token 分区 :12-250 / 暗色覆盖 :259-360 / 边界标记 :11/:361 全程零插入（it3 计数钉 124/67 复验零漂移；tokens.test 13 例全绿承载）。
- 既有分区 :11-5756 零改动（append-only 链——iter-1/iter-2/B1 块既有登记措辞零改；快照 cmp 对账面：施工前镜像 = 源件，施工后 diff = 声称集纯追加）。
- it1-it5 零触（batch7 :94-295 既有面——单写者切换面纪律；it6/it7 纯追加 describe）。
- OutlinePanel.tsx / modal 族 18 组件 TSX / ViewerEditor / ItemList / store.ts / MarkdownEditor / CommandPalette / TabBar / tokens.test 零触（spec §7 零触碰清单 + 热区串行纪律——本轮 TSX 面零写入）。
- 版本面 0.28.0 / 框架配置五件（package.json/tsconfig×3/vitest.config/electron.vite.config）窗内零命中（mtime 归因自证）。
- 真实库 E:\tool\zsk 双根判定面 0 命中（.kbmeta 豁免口径）；装机版零触；零 git；零打包；不关机。

## §8 诚实边界声明

- 本轮 = 登记轮零施工：规则表/台账/决策树/不做清单 = 注释与文档承载面，零 CSS 规则零几何零视觉改动——像素级等值为理论声明（注释不参与渲染），rig 对照实证 = 后续独立轮面（§4 advisory-iter3-3）。
- 审计 = 静态实读面（grep/readFile 机械核验），零运行时动效时序测量；reduced-motion 系统态双通道实证（CSS 面零动效声明 + JS 面 behavior auto 路径）= rig 补走查面，本轮未执行 GUI 动作。
- palette 面板面零动画 = 现状登记非缺陷裁决（U06 承载范围裁定权归编排者）；「入场统一现状已达标偏差面零」结论的范围限定（.modal 族承载面）已在台账 §三如实披露。
- 受保护计数零漂移声明承载于既有守护件（tokens 13 / shortcuts 131 / palette 45 / overlayOpen 22 / icon-governance 20 / IPC 93 / DEF-1 平衡钉 / 行高四常量——全量 2324 例复跑全绿承载）；batch7 零重复钉纪律沿册（头注声明面）。

## §9 iter-3 QA rig 门禁轮走查记录（QA/严过关——GUI 实证面；本节追加，§1-§8 与锚零触）

> 日期：2026-12-25 ｜ 窗口：21:59:58（P0 预检）→ 22:06（收尾闭合）｜ 性质：rig 门禁轮 = 零源码施工（只测不改）；权威 = test-ledger §4.4 专项四面 + §4.1 公共纪律七件 + DESIGN §3.7 走查口径。
> rig 基建：CDP 9227 隔离（iter-2=9225/B1=9226 链承）+ 隔离 userData %TEMP%\kb-rig-et23-iter3（--user-data-dir 启动参数；SHGetKnownFolderPath 环境注入无效——坑在册）+ 三证明归因全过（marker window.__RIG_ET23__=et23-iter3-14716 / 窗口标题「本地知识库」PowerShell UTF8 权威 / status-path kb-rig-et23-iter3/vault）+ 种子库 UUID×5（crypto.randomUUID）+ 960/1280 双宽（960×700 覆写登记；默认 innerWidth 1264×801 = 1280 档）+ 明暗双底 + system 态（radio [浅色,深色,跟随系统] 三枚在位；system 态解析 dark = OS 暗色模式）。

### 9.1 专项① 时序对照五类代表面（同参双底 + 运行时证据）

| 类 | 代表面（触发路径） | 判定值（light/dark 双底同参） | 运行时证据 |
|---|---|---|---|
| 1 modal 入场 | SettingsDialog（header 设置钮） | mask kb-fade-in 0.15s ease-out both（:1630）+ 面板 kb-rise-in 0.25s ease-out both（:1643）双底命中 | Animation 域 animationCreated 具名事件 kb-rise-in/kb-fade-in 承载（生命周期实证） |
| 2 面板入场 | outline-panel（更多→大纲 :2446） | kb-rise-sm-in 0.25s ease-out both 双底命中（4px 位移次级档） | Animation 事件 kb-rise-sm-in 具名承载 |
| 3 chip 淡入 | search-filter→图文 checkbox→search-chip（:3112） | chip kb-fade-in 0.15s 双底命中 + filter-panel kb-rise-sm-in fast 档 0.15s（:3157） | Animation 事件 kb-fade-in/kb-rise-sm-in 具名承载 |
| 4 hover 过渡 | .list-item 过渡族（:445-450） | computed 五属性（background-color/color/border-color/box-shadow/transform）0.15s 五段 + 缓动 ease×4 + cubic-bezier(0.16,1,0.3,1)×1（:451-452 四属性 ease-standard + transform 项 ease-out 逐字吻合）双底一致 | 背景差量：主走查采样行 = 激活行差量不显（坑 9.6-1）→ 非激活行补充复核 bgBefore rgba(0,0,0,0) → bgMid rgba(27,35,43,0.686)（mid 过渡插值态）→ bgAfter rgb(27,35,43)（hover 终态）差量链闭合 |
| 5 按压 scale 0.98 | header 设置钮 mousePressed 持压（:475-477） | computed transform matrix(0.98,0,0,0.98,0,0) + :active 匹配 + 外部释放零点击（落达布尔 true）双底命中 | 持压采样 300ms（过渡窗 0.15s 后终态） |

- 960 档边界：modal 入场 mask/panel 规则命中（innerWidth 960 登记；timing-modal-entry-960-light.png）。
- 施工前后对照：登记轮零施工 = 像素级等值理论声明（分区纯注释 :5758-5864 剥注释残留 0 机械实证 + head-5756 cmp IDENTICAL）+ rig 同参截图零漂移登记基线（shots 14 张：主 10 + 960 档 1 + hover 复核 1 + reduced-motion 1 + unsaved 1）。
- 体感锚目检：「有脾气但不出格」——五类节奏 150-250ms 区间收敛（C18 从简）；明暗双底几何/排版/结构逐字一致（仅表面/文字色随 token）= :467-468「深色模式：动效 token 属结构族，观感自然一致」复核目检成立（Things 3 purposeful [H-6]）。

### 9.2 专项② 18 组件 72 格台账逐格对账

- mask 枚举 grep 三形态复核：形态一 className="modal-mask 前缀 18 站点 + 形态二反引号模板 TagManageDialog:122 一站 = 19 站点/18 文件与台账 §一吻合；形态三多类组合 = ShortcutHelpDialog:26（双引号形态双归属）+ TagManageDialog:122（反引号形态多类）。
- GUI 对账四对话框：ShortcutHelpDialog（mask kb-fade-in 0.15s + 面板 kb-rise-in 0.25s + 多类组合在位）/ CommandPalette（mask 统一 + 面板 animationName none 0s = palette 族零动画现状登记 GUI 实证——advisory-iter3-2 面）/ QuickSwitcher（同族现状登记）/ UnsavedChangesDialog（mask kb-fade-in + mask onClick 属性无 + mask 角落点击不关闭行为实证 + 取消收尾闭合）。
- 备注栏源读：VideoSaver :232（任务态）/:263（表单态）互斥分支（running 早退面）双站点 mask onClick={close} 在位；UnsavedChangesDialog :99 mask 面无 onClick = 交互面差异非动效面差异（台账备注逐字吻合）。
- 覆盖率口径：72 格 = GUI 实证 4 组件 × 4 栏 + 静态 grep/站点在位/类继承逻辑对账 14 组件（③栏全局规则 :1630/:1643 类继承——每类族一经 GUI 采样即证规则 + 站点在位 = 格对账；深流程 GUI 窗内不可达如实登记非等价 GUI 实证）；偏差登记零（「统一」16 格 + palette 现状登记 2 格面 GUI 实证）。U06 承载结论「审计登记达标」复核成立。

### 9.3 专项③ reduced-motion 补走查

- Emulation.setEmulatedMedia prefers-reduced-motion=reduce 匹配态：matchMedia matches=true；CSS 面 computed 零动效——mask/btn/listItem 三面 animationName none + animationDuration 0s + transitionProperty none + transitionDuration 0s（:455-460 全局归零双 none !important computed 面实证——零逐组件处理自动覆盖）。
- JS 面 matchMedia auto 路径实证：OutlinePanel :66-67 jumpTo 滚动差量——reduce 态 t40=t600=1169（instantLike=true auto 即时）vs no-preference t40=9→t600=1169（instantLike=false smooth 时依）——三元二分支运行时差量链闭合（DESIGN §3.5 条款实证面）。
- 诚实边界：CDP 仿真态承载 ≠ 系统级「显示动画」真实开关（OS 级操作本轮未执行——边界登记）；仿真态下 matchMedia/CSS 零动效实证成立。

### 9.4 专项④ 规则表零 hex 与零引入

- 分区 :5758-5864（107 行）扫描：hex 字面量 0 + rgb/rgba 0（token 变量名记法纪律——design-tokens §5 硬纪律 1/3）；剥注释残留非空行 0（纯注释承载机械实证）。
- 不做清单六项零引入：spring/FLIP/scroll-linked/退场状态机/stagger/装饰性循环仅在不作清单登记注释承载（:5821-5827 段）；全文件 @keyframes 5==5 零新增；infinite 消费面 :1774/:1943 两枚不变（+1 命中 = 分区注释豁免登记措辞 :5805——误报如实披露非消费面）。
- batch6 it10 独立复跑 10/10 全绿放行判据；DEF-1 node split 425==425 BALANCED。
- 快照 cmp：global.css head-5756 IDENTICAL + diff 恰单 hunk 5756a5757,5864 纯追加；batch7 diff 294a295,363 纯追加（pre 尾行「});」无尾换行保全为 :295——内容零改 + 必要换行终结符追加，it1-it5 既有面零触）。

### 9.5 公共纪律执行与门禁

- npm test 136 文件/2324 例 exit 0（22:00:05 / 10.56s）；batch6 独立 10/10。
- OBS-1 搭车复测 reached=true（pinActivated/actionFound/取消后 pinnedBtn=false/paletteClosed/returnLongSample 全 true——spec §9.3③ 取消置顶点击路径落达布尔）。
- 双根终审（窗起 2026-12-25T13:58:00Z = 上轮末写 21:57:23+08 与本轮首写之间）：E:/tool/zsk 77 条目 0 命中 + 知识库数据 148 条目 0 命中（.kbmeta 路径式豁免 ! -path "*/.kbmeta/*"——kbmetaHits 1 = 用户驻留实例元数据活动面归因，判定面 0 = 门禁值）。
- 进程纪律：预检 electron 0 + 端口 9227 空闲；收尾 PID-scoped 树杀 taskkill /PID 14716 /T /F（禁 /IM）+ 复核轮树杀 7052；FINAL_REMAINING=0；用户 6 PID [2964,6168,15096,20436,24784,28460] pre=post 完好（PowerShell Get-Process 权威）。
- config SHA256 pre=post=422c3e7b…1308e（轮内 pre=post 口径）。
- mtime 窗归因：窗内命中 = rig 工件面 18 件（scripts×3 + shots×14 + verdict-data-iter3.json）+ DECISION-LOG.md（编排者派发条目 21:59:22——编排者裁定登记侧活动先例在册）+ 本节 §9（追加后复扫 20 件）；src/** 与根配置五件零命中；版本面 0.28.0 零触。
- 零 git / 零打包 / 装机版零触 / 不关机。

### 9.6 踩坑与根因（Cognee 沉淀面）

- 坑 1：现象 = 面 D hover 背景差量 mid/settled 不显（bgBefore=bgMid=bgAfter 三采样同值）→ 根因 = 采样目标 rows[0] = 当前选中激活行（.list-item-active 背景优先于 hover 态——active/hover 同色结构面）→ 方案 = 非激活行（rows[1]）补充复核脚本 rig-iter3-hover-recheck.mjs 差量链闭合（rgba 0→0.686 插值→终态）；教训 = hover 差量采样须避激活行（active 态背景优先结构）。
- 坑 2：现象 = node -e readFileSync('/tmp/…') ENOENT（解析为 E:\tmp\…）→ 根因 = Git Bash /tmp = %TEMP% MSYS 映射，node Windows 侧字面 /tmp 按当前盘解析 → 方案 = process.env.TEMP 拼接权威；教训 = node -e 读 Git Bash 临时件须 %TEMP% 环境变量非 /tmp 字面。
- 坑 3（沿册复核确认）：ugrep 选项解析面——grep 模式一律 -F 固定串口径（mask 枚举三形态复核零误报）；窗口标题 PowerShell [Console]::OutputEncoding=UTF8 权威（GBK 乱码坑避）。

### 9.7 诚实边界

- reduced-motion 系统级开关 = CDP 仿真态承载（仿真态），非 OS 真实开关切换——边界登记；仿真态下 matchMedia/CSS 零动效实证成立。
- 时序对照 = 同参截图登记 + computed/Animation 事件运行时测量；帧级平滑度（60fps 体感）不可测——「有脾气但不出格」体感锚 = 截图目检 + token 区间收敛实证承载。
- 施工前后像素级等值 = 理论声明（纯注释不参与渲染）+ head-5756 cmp + 分区纯度三路；rig 截图 = 本轮基线登记面（施工前 GUI 截图不存在——施工轮零 GUI 动作 advisory-iter3-3 在册）。
- 台账 14 组件 = 静态 grep + 站点在位 + 类继承逻辑对账（深流程 GUI 窗内不可达——VideoSaver 任务态/ClipDialog 等需业务前置），如实登记非等价 GUI 实证。

### 9.8 RoleVerdict（结构化裁决——QA rig 门禁轮）

```yaml
role: 严过关（QA）
verdict: pass
blocking: []
advisory:
  - id: qa-advisory-iter3-1
    item: hover 差量采样激活行结构坑（active 背景优先差量不显）
    suggestion: 非激活行采样纪律注入后续 rig hover 面派发模板（rig-iter3-hover-recheck.mjs 补充复核模式在册）
  - id: qa-advisory-iter3-2
    item: reduced-motion 系统态双通道实证本轮承载 = CDP 仿真态
    suggestion: 系统级「显示动画」开关实证需 OS 级操作独立轮派发；仿真态证据链已闭合（matchMedia + CSS 零动效 computed + jumpTo 差量）
evidence:
  - artifact_ref: rig/iter-3/verdict-data-iter3.json + shots×14 + scripts×3（seed/walk/hover-recheck）+ 本节 §9
  - source_anchors: global.css :455-460/:1630/:1643/:2446/:3112/:3157/:445-453/:475-482/:470-472/:229-238/:5758-5864 + OutlinePanel.tsx:66-67 + batch6:208 + audit-iter3.md §一-§七
  - coverage: 专项四面全判定 + 公共纪律七件全执行 + OBS-1 reached=true + 双根判定面 0 + FINAL_REMAINING=0 + config SHA pre=post
```
- v0.29.0 版本 bump 与 CHANGELOG/打包面 = 收尾轮职责，本轮零触。

## §10 v0.29.0 收尾序列记录（expert-team-23 打包轮——版本面 bump + 门禁三路 + wrapper 打包 + 零触自证）

> 追加节——§1-§9 内容零触（append-only 纪律——文件追前无尾换行态实读确认（尾字节「。」无尾换行），追加面前置换行，尾字节无尾换行惯例保持）。本轮性质 = iter-3 收尾序列（打包轮）：版本面 bump + CHANGELOG 条目 + 门禁三路 + wrapper 打包（仅打包不装机）+ 零触自证套件。打包口径 = kb-pack-028 wrapper 在册口径（defaultApp=true + noAsar=true；kb-pack-017 原口径直承——「npx electron-builder --win」直连因 yargs hideBin × Electron node 模式缺陷在册不可用，口径等价承用）。

### §10.1 预快照（回滚锚）

- 两件复制至 snapshots/iter-3-close/pre/：package.json（1,413 B，version 0.28.0 态）+ CHANGELOG.md（87,027 B）——cp 后 cmp IDENTICAL 两件全过（源=快照全等自证）。

### §10.2 版本面（单行 diff + 头部纯插入）

- **package.json:3** "0.28.0"→"0.29.0"——唯一改动面：node JSON.parse 自证（PARSE_OK version=0.29.0）+ runtime deps 9 / devDeps 12 零变化 + diff vs 快照恰一行（3c3 版本行）；package-lock.json 零触（mtime 2026-12-12 23:14:04 陈旧——既有漂移面零触承纪律）。
- **CHANGELOG.md** 头部新增 [0.29.0] - 2026-12-25 条目（体例承 [0.28.0] 同构先例）：Added 三条（U04 动效规则表定稿与入场统一落地——矩阵四类五行（入场·浮层 / 入场·内联 / 退场 / hover / 按压）× 五列（触发面 / 时长 token / 位移 token / 缓动 / 语义）全引既有七枚动效 token 零新增 + 决策树五条与不做清单六项零引入 + 纯注释承载形态 / mask 审计台账与 reduced-motion 复核登记——18 组件 72 格覆盖率 100% + 唯一媒体查询自动覆盖与 JS 面 matchMedia 双通道 / 契约守卫 it6/it7 落码——测试基线 136 文件/2322 例 → 136 文件/2324 例（+2 = it6/it7），零弱化——基线句从 0.28.0 先例）；diff vs 快照 = 纯插入 4a5,12 八行既有内容零改；grep -F "0.29.0" = package.json:3 + CHANGELOG.md:5 恰 2 命中自证（0.28.0 残留零）；用户可见语言——expert-team/iter/轮次编号零出现。

### §10.3 门禁三路实跑值（2026-12-25 22:09-22:10 窗口）

- **npm test**（PATH 前缀 /e/tool/node-v26/node-v26.15.1-win-x64）：**136 文件 / 2324 例全绿 exit 0**（Start 22:09:39，Duration 10.41s——恒定基线延续：it6/it7 + batch6 it10 DEF-1 钉 + tokens.test 全绿承载）。
- **tsc --noEmit**：exit 0 零诊断。
- **batch7 零自改（纯追加三路口径）**：snapshots/iter-3/pre/batch7-contract-guards.test.ts = iter-3 施工前态（wc 294 / 34,425 B，it1-it5 面）；源面 = iter-3 末态（wc 363 / 45,115 B，it6/it7 追加后）。判定三路：① head -c 34425 源面 | cmp 快照面 IDENTICAL（既有内容零改）② wc 363 = §1.2 登记值全符 ③ mtime 21:55:31 在 iter-3 施工窗内（收尾窗零写入）。任务书「cmp 全等（wc 363 双侧）」措辞分歧披露：快照锚 = 施工前 294 行态，与 363 行源面字节级全等不可能；零自改判定成立（§10.6 坑 1）。

### §10.4 打包（仅打包不装机）

- **wrapper**：Temp\kb-pack-028\eb-wrapper.cjs 复制至 Temp\kb-pack-029\（cmp IDENTICAL——defaultApp=true + noAsar=true + require electron-builder cli.js；在册口径承用零重建；asar-verify.cjs 同步直承 cmp IDENTICAL）。
- **PATH 注入**：node-v26.15.1-win-x64 + 7zip-bin Git Bash /e/ 风格路径（在册口径承用）。
- **构建三束**（pack.log 40 行全量）：esbuild dist-mcp/bin.js 1.1mb（39ms）+ main 162 模块 592.94 kB/593ms + preload 20.48 kB/13ms + renderer 460 模块 JS 1,719.06 kB + CSS 159.66 kB/1.26s。
- **electron-builder 24.13.3** + electron 33.4.11：nsis setup + blockmap + portable；缓存全命中零网络（日志 download/fetch/http 零命中）。
- **日志零 warn 零 error**：字面 warn/error/fail 扫描零命中；在册存量面两条 = default Electron icon ×1 + gray-matter eval ×1（存量面允许登记——两条词法面无 warn 字面，全文实读登记，iter-2-close 同口径）。
- **CSS 束增量机械归因**：153.11 kB（kb-pack-028/v0.28.0）→ 159.66 kB（+6.55 kB）——增量 = §1.2 追加区 6,552 字符（UTF-8 11,174 B）纯注释字节留于构建面（vite 报数口径 = 字符数；构建 CSS 面「动效规则」2 命中实读确认）；JS 三束字节数零变化（main 592.94 / preload 20.48 / JS 1,719.06 与 0.28.0 面全等）；源 diff 纯注释归因三路（head-5756 cmp IDENTICAL + diff 单 hunk 5756a5757,5864 + 剥注释残留 0 行）——零规则面成立。
- **产物**（release/——electron-builder.yml directories.output: release 配置面实读确认）：
  - LocalKnowledgeBase-setup-0.29.0.exe **85,170,390 B**（vs 0.28.0 85,167,878 B +2,512 B）SHA256 ee3703b0ed75d1f685f0aa7aee461f2cd4ac2cc96727b93204b064904c38ae31
  - LocalKnowledgeBase-portable-0.29.0.exe **84,947,000 B**（vs 0.28.0 84,944,500 B +2,500 B）SHA256 5fc17e4e95167fe18e3b42b466c51b2be16e25c976e1fa27d9a64cb9c1bd713e
  - LocalKnowledgeBase-setup-0.29.0.exe.blockmap **88,965 B**（vs 0.28.0 88,926 B +39 B）SHA256 235d52ad900319d58c1ce68dec2bc2d43c5fc0e00f011c15cbc6e032b737a635
  - latest.yml 367 B（version: 0.29.0 + setup sha512 s2k4NQNL…w== + size 85170390 全符 + releaseDate 2026-12-25T14:11:11.739Z）
- **发布链核验**：asar 内 package.json version = 0.29.0（@electron/asar extractFile 核验——ASAR_PKG_VERSION=0.29.0 + ASAR_PKG_NAME=local-knowledge-base；signAndEditExecutable:false 结构后果在册，应用版本面以 asar 内为准）；extraResources MCP 拷贝字节一致（release/win-unpacked/resources/mcp/bin.js vs dist-mcp/bin.js cmp IDENTICAL，1,119,968 B 双侧全等）。
- **仅打包不装机**：零安装品启动动作（双工件落盘不运行）；装机需用户确认（纪律面）。

### §10.5 零触自证套件（打包窗 = 2026-12-25 22:10:44.937 +0800 / 14:10:44Z 标记文件承载）

- **src mtime 窗**：窗后扫描 0 命中（339 文件非空自证——本任务自证面 = package.json/CHANGELOG.md 根面（22:09:28 窗前编辑）+ deliverables 快照面，src 面零写入）。
- **关键 wc 抽查九件全符**：ItemList 784 / MarkdownEditor 550 / CommandPalette 245 / TabBar 121 / batch6 209 / store.ts 2347 / tokens.test 278 / batch7 363 / global.css 5864。
- **根配置面 mtime 陈旧**：electron-builder.yml 12-11 / tsconfig×3 12-10 / vitest.config 12-23 / electron.vite.config 12-10 / package-lock.json 12-12——全在窗外 + 窗后 find -newer 零命中。
- **双根扫描**（find -L，.kbmeta 路径式豁免 ! -path "*/.kbmeta/*"）：判定面 **0+0 命中**；豁免面窗内 1+1 命中登记 = .kbmeta/prefs.json（双根路径同一文件）用户驻留实例外部活动；非空自证 = 豁免后口径 zsk **224** / 联接目标 **148**（任务书登记值全符——raw 口径 291/215 含 .kbmeta 豁免面 67 文件）。
- **装机面**：C:\Program Files\LocalKnowledgeBase 窗内 0 命中（76 文件非空自证；exe mtime 15:46 窗外）——装机版零触。
- **进程面**：用户驻留 6 PID [2964,6168,15096,20436,24784,28460] pre=post 完好（PowerShell Get-Process 权威口径——ALL_6_PIDs_INTACT）；构建残留进程零（electron/app-builder/7za/nsis 扫描 BUILD_RESIDUAL_ZERO）；零杀进程。
- **纪律面**：零 git 命令（零提交）；零新增 npm 依赖（runtime 9 红线——deps 9/devDeps 12 JSON.parse 自证 + package-lock 零触）；零安装动作；不关机；TEMP rig vault 四目录（kb-rig-et23-iter1/iter2/iter2b1/iter3）并存 = 先例模式在册非违规。

### §10.6 踩坑登记（本轮——Cognee 沉淀面）

- **坑 1（任务书门禁措辞 vs 快照锚实态）**：现象 = 任务书 batch7 门禁「cmp 与快照 iter-3/pre 全等（wc 363 双侧）」与快照实态分歧（wc 294 / 34,425 B 施工前态）；根因 = 快照锚为施工前镜像，it6/it7 系施工后追加（+69 行——§1.2/§9.4 在册）；方案 = 纯追加关系三路判定（§10.3 ①②③）——零自改判定面照常成立。教训 = 门禁期望值须对照快照锚实态核对；判定面（零自改）不受措辞分歧影响。
- **坑 2（CSS 束增量机械归因）**：现象 = CSS 153.11 → 159.66 kB（+6.55 kB）与「纯注释零规则」直觉分歧；根因 = 构建面保留 CSS 注释（vite 字符数报数口径）——增量 = 追加区 6,552 字符纯注释字节；方案 = 源 diff 纯注释三路归因（§10.4）机械闭合——零规则面成立非新施工面。

### §10.7 诚实边界声明

- 本轮 = 打包轮（仅打包不装机）——装机与 PE 面核验 = 用户确认门控面；GUI 实测面零（本轮门禁全 CLI 静态面 + 机械核验面，不以结构断言绿冒充 UI 验证绿）。
- DECISION-LOG 非本轮写面（编排者职责）；advisory 零新增（本轮零施工权面——版本面与打包面按既定口径执行）。
- iteration-3-notes.md wc 177 → 235（本节追加——追前无尾换行态登记，追加面前置换行，尾字节无尾换行惯例保持；§1-§9 锚行位 7/31/46/54/60/75/82/91/98 零漂移复核）。

> 声明完毕（v0.29.0 收尾序列）：版本面 0.28.0→0.29.0（package.json:3 单行 diff 3c3 + CHANGELOG 头部纯插入 4a5,12 八行）+ 门禁三路全绿（npm test 136/2324 exit 0 Duration 10.41s + tsc exit 0 + batch7 纯追加三路零自改）+ wrapper 打包双工件登记（setup 85,170,390 B + portable 84,947,000 B + blockmap 88,965 B，SHA256 在册，asar 版本 0.29.0 核验 + MCP 拷贝字节一致 1,119,968 B）+ 零触自证九路全过（src 窗 0/339 + wc 九件 + 根配置陈旧 + 双根判定面 0+0 + 装机面 0 + 进程 6 PID 完好 + 零 git + 零依赖 + 不关机）；一切数字机械可溯（pack.log 40 行 + 快照 diff + mtime 窗扫描 + SHA256 + asar extractFile 承载）。