# 设计线调研笔记（证据锚点底稿）— expert-team-22 UI 迭代升级专项

> 角色：颜好看（UI/UX 设计师）｜ 日期：2026-12-25 ｜ 性质：Phase 1 设计调研底稿，供 docs/uiux.md 引用
> 锚点体系：[D-n] = 设计线本轮实时核实；[D-12] = PM 线同日引证转注；[H-n] = 往轮在册引证；[I-n] = 行业知识库基线；[S-n] = 本轮源码只读盘点
> 核实状态两档：「实时核实（日期+渠道）」vs「行业知识，非实时核实」

## 一、设计线本轮实时核实（2026-12-25）

### [D-1] Things 3 官网 culturedcode.com/things/（渠道：WebFetch）

动效目的性与组件工艺口碑锚点（逐字引文全文见 official-site-fetches-2026-12-25.md §一.1）。设计线价值：④动效维度的「purposeful」纪律一手语境（Craig Mod 原文 + MacStories「Lovely, unfolding animations keep your place」）；③组件维「crafted to perfection / pure craft」工艺叙事。往轮 [H-2] 仅引单句，本轮官网实抓补全语境（升级引证，非翻案）。

### [D-2] Obsidian 官网 obsidian.md（渠道：WebFetch）

主题定制与个人化空间叙事锚点（逐字见 official-site-fetches §一.2）。设计线价值：①token 层「主题体系可演进」品类叙事（与思源 snippet/Trilium 双轨同谱）；JS 渲染限制注记在册（UI 截图/动画未捕获，五面零文字陈述不虚构）。

### [D-3] Anytype 官网 anytype.io（渠道：WebFetch）

「Compose beautifully」块编辑美学叙事 + 组件面点名（Block-based editor/Databases/Templates/Widgets；Table/Kanban/Gallery 视图）。设计线价值：①/③维度「编辑面美学即产品承诺」品类话术锚点。JS 渲染限制注记在册。

### [D-4] Notion 官网 notion.com（渠道：WebFetch）

设计语言零引文（价值主张全 AI/团队知识叙事）；「Design system」仅为 Figma 客户示例文件夹标签。设计线处置：本轮不作 Notion 视觉断言——负面结果登记（与 PM 线「Notion 零引证」口径一致互证）。

### [D-5] 语雀 www.yuque.com（渠道：WebFetch）

JS 渲染 SPA 仅得标题「语雀，为每一个人提供优秀的文档和知识库工具 · 语雀」——标「未验证（标题级）」，除定位句外零断言。

### [D-6] 飞书 www.feishu.cn（渠道：WebFetch）

/product/notes 404；/product/docs 仅得标题「文档 - 飞书官网」——标「未验证（标题级）」。负面结果披露。

### [D-7] Typora typora.io / typora.club（渠道：WebFetch）

国际站 Connect Timeout（443，10s）；备用站 typora.club DNS ENOTFOUND——双域不可达，负面结果披露（与 PM 线附录 §六同环境互证）。本轮不作 Typora 视觉断言。

### [D-8] GitHub 仓快照 14 仓（渠道：Bash curl api.github.com）

star/pushed_at 全表见 github-star-snapshot-design-2026-12-25.md。与 PM 线 13 仓重叠复采一致（同日微漂移 3 仓：anytype 9,242/131,540/37,368 vs PM 9,241/131,539/37,366——活账户计数正常）。设计线新增 lucide（26,735）/feather（26,044）。

### [D-9] Lucide README（渠道：api.github.com /readme raw）

「Beautiful & consistent icon toolkit made by the community. Open-source project and a fork of Feather Icons.」「2000+ vector (svg) files」；拒收品牌 logo 理由含「design consistency concerns」。

### [D-10] Feather README（渠道：api.github.com /readme raw）

「Each icon is designed on a 24x24 grid with an emphasis on simplicity, consistency, and flexibility.」；默认 stroke-width 2 / round / currentColor。对照本产品 Icon.tsx 契约（viewBox 24 / stroke-width 1.5 / currentColor / round——源码实读 [S-10]）：网格惯例一致，笔画 1.5 更轻（有意选择登记）。

### [D-11] 对比度脚本实测（渠道：node 脚本 contrast-audit-draft.mjs，本目录落盘+输出 txt）

WCAG 2.x 相对亮度公式，31 对 token 色对实测。关键结果（比值详见输出文件）：

- 浅色高风险：--text-faint on --surface 2.58:1 / on --bg 2.38:1（低于 3:1 UI 组件线，更远低于正文 4.5:1 线）；--on-accent(#fff) on --accent 3.74:1（btn-primary 13px/500 属正常字号——AA 不达标）；badge-video fg on bg 4.45:1（临界）；badge-lock fg on bg 4.15:1（临界）
- 浅色达标面：--text 13.55-14.65:1；--text-dim 4.60-4.97:1；--accent-strong on surface 5.47:1；四枚类型徽标 fg 除 video 外均 ≥4.59:1；warn/mark 面 5.01/6.44:1
- 深色整体健康：--text 14.05-15.16:1；--text-dim 7.54-8.14:1；--text-faint 4.08-4.41:1（正常字号线下方、3:1 线上方——元信息级边缘）；--accent on surface 9.22:1；btn-primary 暗值 8.26:1；暗色徽标族 5.54-10.17:1 全达标
- 判读注记：本测为设计侧粗测稿（token 对级），消费面全量台账（哪个组件哪个字号实际消费）= U02 迭代交付物；修正值若触 token = 只增不改纪律内处理或豁免登记（prd.md §10.2 U02 验收口径）

## 二、PM 线同日引证转注（设计线不重复抓取）

### [D-12] PM 线 research-notes.md [R-1]~[R-15]（渠道与日期在该文件在册，2026-12-25）

设计线引用映射：思源 [R-1][R-2]（排版实时呈现/动效可降级/snippet 定制）；Raycast [R-8]（组件库分层「push the pixels」/键盘优先/毫秒体感）；Joplin [R-5]；Trilium [R-3]；Logseq [R-4]；Zettlr [R-6]（desktop design principles）；Obsidian [R-7]；shadcn/ui [R-11]；Radix [R-12]；Headless UI [R-13]；Motion [R-14]（仅词汇参照）；Linear [R-9]（弱证据降级）；star 快照 [R-15]。

## 三、往轮在册引证

### [H-1] VS Code 标签溢出三式 + 钉住语汇（expert-team-21 research-evidence.md E-3，2026-12-25 同日实抓）

「If you'd like an editor tab to always be visible, you can pin it to the editor tab bar.」；溢出三式（下拉列表/wrapped 多行/钉住 pin）；面板内「?」发现性。设计线价值：②布局维度 OBS-3/OBS-4 承载语汇参照系（U03/U04 主题判据）。

### [H-2] Things 3「Each animation is purposeful.」（expert-team-21 research-evidence.md E-8 UGC 锚点）

本轮 [D-1] 官网实抓已补全一手语境（升级引证）。

## 四、行业知识库基线（技能包内，非联网）

### [I-1] content-platform.md + color-palettes.md 第 14 套 + typography-pairings.md + token-standard.md + design-commands.md

- 内容平台规范：留白充足/阅读舒适/视觉层次分明；「信息密度与阅读舒适度的平衡」；骨架屏+渐显；空态引导文案；反模式（emoji 图标/千篇一律卡片/忽视空态）
- color-palettes 第 14 套「生产力青绿」：Primary #0D9488（与本产品 --accent 同值同源）——设计意图「Teal 让人专注，橙 CTA 推动行动」；适用行业「生产力工具、笔记、任务管理」
- token-standard：四层 Token（A1/A2/B/C）+ --font-display/--font-body/--font-mono 三栈 + 动效五级时长（150ms 收敛值）+ 字距规则（ALL CAPS ≥0.06em/标题负字距/正文 0）+ 字重三级（400/510/590）
- design-commands：Product 寄存器纪律（克制配色/功能性动效 150-250ms/全状态组件）；colorize 检查项（OKLCH/语义完整/不靠颜色单一传递信息）；animate 检查项（100/300/500 时长规则/永不 bounce/退场比入场快约 75%/reduced-motion 必尊重/不随意动画 width/height/top/left）；harden（text-overflow/min-width:0/逻辑属性）；a11y 审计分离原则
- 反 AI 散文 denylist 与 P0 三禁（角色文件）

## 五、现状源码盘点（设计线本轮只读补充，零改动）

### [S-10] 图标体系实读（2026-12-25）

Icon.tsx 头注渲染契约（viewBox 24/fill none/stroke currentColor/stroke-width 1.5/round cap+join；三档尺寸 token 引用禁裸 px；a11y 双模 aria-hidden/role=img+aria-label+title；唯一 svg 模板出口）；icon-paths 30 名 = core 20 + objects 8 + media 2（grep 实测）；vendoring 自 Tabler Icons（MIT，Paweł Kuna 版权行在册）+ Lucide 集；IconName 编译期白名单。

### [S-11] 字体栈实读（2026-12-25）

global.css:331 body font-family = "Segoe UI", "Microsoft YaHei", system-ui, -apple-system, sans-serif（分区外字面量——字体栈非色彩字面量，tokens.test 治理面为 #hex/rgba 不涉字体栈）；--font-mono :143（Consolas/Cascadia Mono/ui-monospace/SF Mono/Menlo）；无 --font-body/--font-display token（token 层缺口登记）；global.css:4 头注「仅使用系统字体，零外部资源（离线可用）」。

### [S-12] palette 分组结构实读（2026-12-25）

CommandPalette.tsx:38 GROUP_ORDER = ['动作','视图','笔记'] 三分组；:226-241 分组渲染（defaultSections/GROUP_ORDER 双路）；palette-group-title CSS :2252-2259（micro 11px/600/text-faint/uppercase/letter-spacing 0.08em——CJK 无 uppercase 效果、字距加宽微标签形态）；行渲染 :171-193（笔记行 = badge+title+time；动作行 = title+kbd 仅有绑定时）。OBS-5 设计面证据：组头存在但微标签视觉权重低（faint 色+11px）。

### [S-13] 焦点/动效/无障碍面实读（2026-12-25）

:focus-visible 全局 :382-385（2px accent outline + 2px offset）+ 特定面 4 处（:786 tag-color-btn/:3202 list-sort-select/:3300 viewer-find-input/:5295 tab-bar-close）；reduced-motion 全局归零 :397-402（唯一媒体查询）；过渡族五连 :387-395（bg/color/border-color/box-shadow 150ms ease-standard + transform ease-out）；keyframes 三枚 :412-414（只动 opacity/transform）；按压两枚 :417-424（scale 0.98）；aria- 属性 106 处（grep 实测）；aria-live=polite（CaptureWindow.tsx:98）；role=grid/group/tablist 族（CalendarView 等）。

### [S-14] 组件族尺寸实读（2026-12-25）

.btn 32px 高/radius-sm 8/shadow-sm/13px 500（:555-566）；.modal 480px/radius-lg 14/shadow-lg/kb-rise-in 250ms（:1567-1578）；modal-mask z100/blur(2px)/kb-fade-in 150ms（:1553-1565）；.status-bar 30px/caption 12/text-faint（:1769-1780）；.tab-bar 单行 overflow-x auto（:5219-5229）+ .tab-bar-split margin-left:auto 条尾（:5309 区）；.search-input 34px/bg-alt/focus 三件（surface 底+accent 边+ring 影 :490-514）；.list-item padding lg/xl/radius 10/active = accent-softer 底+inset 1px accent-ring+title accent-strong（:916-935）；密度三档 :982-993；EmptyState 52px 渐变容器+四 token 文案族+kb-fade-in（:1111-1161）；badge 族 13 类（:1011-1039/:2030-2045/:2729-2747/:5001-5004）；.kbd 五要素（:4987-4997）；viewer-actions flex-wrap+row-gap space-sm+min-width 0（:1184-1193）。

## 六、负面结果汇总（诚实披露）

1. Typora 双域不可达（[D-7]）——零断言
2. 语雀/飞书仅标题级（[D-5][D-6]）——未验证
3. Notion 首页设计语言零引文（[D-4]）——不作视觉断言
4. obsidian.md/help/ 文档站 JS 渲染（PM 线 [R-7] 注记）——文档级细节未验证
5. Logseq/Trilium/Joplin 动效面本轮零新引证（PM 线 §3.1 同口径）——不作断言
6. github.com HTML / raw.githubusercontent 直抓超时（环境在册）——GitHub 面全部走 api.github.com curl
7. GitHub search 品类词检索以 AI 周边仓为主（PM 线 search_pkz.json 判读）——未采纳入对标矩阵