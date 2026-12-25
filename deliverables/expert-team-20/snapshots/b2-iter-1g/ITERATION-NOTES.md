# 批 2 迭代 1g 快照笔记 — icon 治理搭载（C110 续·批 2 长尾清零+拆分+登记册退役）

- 项目：LocalKnowledgeBase（E:\workspace\商城\knowledge-base）— expert-team-20 批 2（v0.18.0）施工序迭代 1g（治理搭载线——test-plan §5 并行线，与特性迭代并行）
- 角色：前端工程师 贾思敏（主角色）｜ 日期：2026-12-24
- 范围纪律：icon-paths 12 名落地 + 拆分预案触发执行（system-design §6.3）+ 8 文件 9 名调用点迁移 + CalendarView 图标面升级（iter-1 偏差④顺延归位）+ 注释面 U+ 记法转写清零 + icon-governance.test 受控更新（编排者授权——唯一测试面）；特性模块/package.json/deliverables 文档（快照落盘面除外）/git/global.css/其余测试文件零触碰。
- 依据：batch2/DESIGN.md §1.2/§1.4/§1.5/§1.6/§6.1-§6.4/§9 提示词 6 + batch2/system-design.md §6.1-§6.5 + batch2/test-plan.md §5 治理搭载线行+受控更新碰撞表 + docs/decisions/OPEN-DECISIONS.md L19（C-20 RESOLVED 裁定原文）+ batch1/DESIGN.md §1.1-§1.6 + docs/uiux.md §4.7/§4.8/§4.9/§4.10。
- 回滚锚点：本快照目录（19 文件 UTF8 行数 + SHA256 前 16 位钉死）为唯一回滚锚点。
- 抓取纪律：12 枚 icon path 全部实抓官方源（2026-12-24，零凭记忆）——Tabler 9 枚经 @tabler/icons v3.61.0 npm 分发包镜像（jsdelivr CDN；raw 直连不稳如实登记 §3.2⑧）+ Lucide 3 枚 main 分支仓库直抓（jsdelivr gh，批 1 同口径）；抓取通道原始记录 = 临时目录 iter1g-icon-fetch（fetch/fetch2 脚本 + 原始 SVG 输出）。

## 0. 终态对账（任务书 §5 口径逐项实测——2026-12-24 当轮实跑，非记忆值）

| 项 | 任务书预期 | 实测 | 对账 |
|---|---|---|---|
| vitest 测试文件 | 108 | 108（103 passed + 5 failed） | ✓ |
| 收集用例 | 1996 不变 | **1997**（+1） | ✁ 偏差①（icon-governance it 19→20——任务「it( 计数新值登记」指令面，§3.2①） |
| 通过 | 1971 不变 | **1971**（+1 治理案 −1 media-player 碰撞案） | ✓ 数值不变 |
| 失败 | 25 不变 | **26**（block-anchor 14 + template-slash 11 + media-player 1） | ✁ 偏差② = **blocking**（media-player 陈旧字形代理碰撞——§3.1，契约冲突按任务书 §6 上报） |
| 收集失败套件 | 2 套件 25 例不变 | 2 套件（query-block 14 + database-view 11）= 25 例（模块未建——iter-3/iter-2 施工面） | ✓ |
| typecheck | 36 不变 | **36**（database-view 15 / template-slash 9 / block-anchor 5 / query-block 7——与基线同分布；施工面零错误零 TS7006；拆分为同符号重导出零涟漪实证） | ✓ |
| icon-governance | 更新后全绿（it 计数新值登记） | **20/20 全绿**；it( 计数 19→20 登记（头注受控登记块 + 本笔记 §3.2①/§8） | ✓ |
| shortcuts | 131 绿 | **131 绿** | ✓ |
| P0 调用点清零 | 字形字面量调用点清零（登记册退役后扫描区扩展全绿） | renderer 全量 raw 扫描（P0-1 全区 + 扩展区 7 码位，含注释面不剥离）：迁移前 42 行命中 → **0 行**；icon-governance 20/20 绿 | ✓ |
| P0 注释面 | U+ 记法清零 | 同扫描（raw 口径天然含注释面）= **0**（30 行注释面字形字面量全数 U+ 记法转写） | ✓ |
| P0 六模式扫描 | 改动文件零命中 | **19 文件全 CLEAN 零命中**（node 脚本当轮，§5） | ✓ |
| 快照 | 改动/新增文件（含拆分三子文件）→ b2-iter-1g/ + ITERATION-NOTES.md | 19 文件（src/ 相对路径镜像）+ 本笔记 | ✓ |
| 受控更新面 | 仅 icon-governance.test.ts | 测试面编辑唯一 = icon-governance.test.ts；其余测试文件零编辑（media-player 碰撞未擅动——blocking 上报待裁决） | ✓ |
| bulk-pdf-plan | 37 不变（零新增命令动作） | 零触碰（commands.ts 仅 L402 注释面转写一行，动作面零改动；bulk-pdf-plan.test 全绿） | ✓ |

## 1. 文件清单（19 = 新增 3 + 修改 15 + 受控测试更新 1；行数 = split(/\r?\n/) 口径 = icon-governance ≤300 断言同口径）

| # | 相对路径 | 类型 | UTF8 行 | SHA256(前16) | 变更要点 |
|---|---|---|---|---|---|
| 1 | src/renderer/components/icon-paths-core.ts | 新增 | 149 | 1ea34d78605e5bfc | 拆分落位（system-design §6.3）：动作行/控件/导航族 19 名 = 批 1 既有 10 名（menu-list/link/history/crosshair/archive/expand/arrow-up-right/star/search/network——条目逐字迁移零语义改动）+ 批 2 九名（迁移 7：check-square/square/x/chevron-down/chevron-up/caret-right/alert-triangle + 新增 2：chevron-left/chevron-right）；每枚三行来源注释随条目（许可披露不丢）；CORE_PATHS as const |
| 2 | src/renderer/components/icon-paths-objects.ts | 新增 | 117 | f084e98c08d5f6cf | 空态物件族 8 名 = 批 1 既有 7 名（filter-off/trash/clipboard-list/file-text/tag/book-open/sliders-horizontal——逐字迁移）+ 批 2 新增 1 名 calendar-days（Lucide ISC main 直抓；rect→path 忠实转换 §3.2⑦）；OBJECTS_PATHS as const |
| 3 | src/renderer/components/icon-paths-media.ts | 新增 | 36 | b13f76642a834f30 | media 族 2 名 = 批 2 迁移 rewind/fast-forward（Lucide ISC——Tabler v3.61.0 实测 404 无形，§3.2⑥；配「10s」文本语境）；批 1 既有媒体名零（media 族首承载，后续增量预留）；MEDIA_PATHS as const |
| 4 | src/renderer/components/icon-paths.ts | 修改（重写为聚合入口） | 92 | 32a4a4b29093282a | 245→92 行（恒短纪律）：双许可归属头注保留并如实增补（Tabler 批 2 抓取通道 v3.61.0 npm 镜像 + Lucide 五枚清单增补 calendar-days/rewind/fast-forward）；IconPathDef 形态契约保留；ICON_PATHS = 三子文件展开聚合（键集零损耗）；IconName = keyof typeof ICON_PATHS 类型单源；消费者 import 路径零涟漪（Icon.tsx 零编辑实证） |
| 5 | src/renderer/components/ItemList.tsx | 修改 | 655 | e86bf8f798d56617 | 待办框行标迁移（C-20 RESOLVED 裁定落地）：L476 ☑/☐ 三元 → Icon check-square/square sm（.todo-check span 包裹 aria-hidden 装饰面不变 + pin-star 16px 同档先例）；L444 注释 ☑ 字形转写；L337-338 注释「批 2 登记面零触达」陈旧语义刷新（迁移落点指引）；日历分支/viewSignature/函数面零触碰（禁触面） |
| 6 | src/renderer/components/SearchBar.tsx | 修改 | 328 | 4e718084fa4b1667 | 两站点迁移：✕ 单删 span（L278）→ Icon x sm（role=button/aria-label 删除「{q}」零变化）；过滤 ▾ 按钮（L294）→ 「过滤」文字 + Icon chevron-down sm（btn-icon 既有配方）；注释面 8 行 U+ 转写（L3/8/42/132/205/220/221/288）；import Icon 增项 |
| 7 | src/renderer/components/HitPreviewPanel.tsx | 修改 | 53 | d5720e4290aa4ae6 | 两站点迁移：✕ 关闭按钮（L31）→ Icon x sm + btn-icon（title「关闭命中预览（Esc）」零变化）；▸ 项前缀（L42）→ Icon caret-right sm（span aria-hidden 既有不变）；头注 2 行 U+ 转写；import Icon 增项 |
| 8 | src/renderer/components/OutlinePanel.tsx | 修改 | 107 | 9caaa34081765278 | 折叠控件双态迁移：‣/▾（L97）→ Icon caret-right/chevron-down sm 三元同名切换（C-13 单名收敛；title 展开/折叠本节零变化）+ btn-icon；头注 L7 U+ 转写；import Icon 增项 |
| 9 | src/renderer/components/ViewerFindBar.tsx | 修改 | 109 | a6be6e59289f20c2 | trio 迁移（D4 边界兑现——U+2191/2193 功能按钮用形不豁免）：↑/↓/✕（L97-99）→ Icon chevron-up/chevron-down/x sm + btn-icon；title 键位提示括注 \u 转义转写（渲染文案零变化——§3.2③）；注释面 5 行 U+ 转写（L5/6/10/14/76）；import Icon 增项 |
| 10 | src/renderer/components/MediaPlayer.tsx | 修改 | 245 | b1828da98b8d75e5 | 两站点迁移：⏪ 10s（L223）→ Icon rewind sm + 「10s」文本；10s ⏩（L233）→ 「10s」文本 + Icon fast-forward sm（uiux §4.7 配 10s 文本；title 快退/快进 10 秒零变化）+ btn-icon；注释面 2 行 U+ 转写（L13/209）；import Icon 增项；**media-player.test 碰撞面——§3.1 blocking** |
| 11 | src/renderer/components/ImportDialog.tsx | 修改 | 279 | 945b81c0c79d879c | 警示前缀迁移：⚠（L215）→ Icon alert-triangle sm 行内前缀（form-hint-error danger 色族随 currentColor；错误文本通道逐字不变）；import Icon 增项 |
| 12 | src/renderer/components/CalendarView.tsx | 修改 | 256 | 66063067b25d1b3d | 图标面升级（iter-1 偏差④顺延归位）：月导航上月/下月纯文本按钮 → Icon chevron-left/chevron-right sm 纯图标按钮（btn-sm 族 + btn-icon + title/aria-label 双全「上一月」/「下一月」——DESIGN §1.2/§1.6）；「今天」纯文本按钮零改动；空态 file-text 占位 → calendar-days lg（DESIGN §1.4）；头注偏差登记块刷新为图标面定稿描述；函数面/view-state/ViewModeSwitch 零触碰（禁触面） |
| 13 | src/renderer/components/CommandPalette.tsx | 修改 | 229 | 0a0769edbf7309d1 | 注释面 L6 ↑↓ → U+2191/U+2193 转写（单行；代码面零改动） |
| 14 | src/renderer/components/FilterPanel.tsx | 修改 | 149 | 1748b3d4cbc3affd | 注释面 L3 「过滤 ▾」→ Icon chevron-down + U+25BE 记法转写（单行；代码面零改动） |
| 15 | src/renderer/components/QuickSwitcher.tsx | 修改 | 113 | e039c9ee65acdd27 | 注释面 L3 ↑↓ → U+2191/U+2193 转写（单行；代码面零改动） |
| 16 | src/renderer/lib/commands.ts | 修改 | 570 | 3b8a12d7b27637a3 | 注释面 L402 「过滤 ▾」→ U+25BE 记法转写（单行；动作面零改动——bulk-pdf-plan 37 不变实证） |
| 17 | src/renderer/lib/shortcut-table.ts | 修改 | 344 | ef61e1f42f1da0cd | 注释面 L143 ✕ → U+2715 记法转写（单行；Esc 序表实现面零改动） |
| 18 | src/renderer/state/store.ts | 修改 | 2309 | 75c725f2053de0af | 注释面 4 行单行转写（任务书点名面）：L705 ✕→U+2715（+Icon x 迁移注）/ L723 💾→U+1F4BE（+批 1 Icon archive 迁移注）/ L1116 ✕→U+2715 / L2077 ▾→U+25BE（+Icon chevron-down 迁移注）；函数面零改动（CRLF 文件行数零变化——iter-1 登记 2308 为换行数口径，本表 split 口径 2309 同文件零增量） |
| 19 | src/renderer/components/__tests__/icon-governance.test.ts | 受控更新（编排者授权——唯一测试面） | 606 | a67533edaf1f971d | 五处受控变更（§8 登记）：①豁免登记册 8 条批 2 条目退役（→shortcuts.ts D4 永久 1 条终态；C-20 闭环引用）②扫描区扩展（EXTENDED_RE 7 码位 + extHits + 独立用例——it 19→20）③名单 17→29（+键集恰好 29 无重复/聚合入口三子文件 import 在位双收紧）④per-file 断言同步（四文件各自 ≤300 + 名单覆盖/ASCII/attribution/来源行/色值改四文件合并扫描面）⑤头注受控登记块；批 1 断言面零弱化（20 站点终表/词法自检 3 案/token/EmptyState/裸 svg 原样） |

## 2. 测试与 typecheck 实测计数（当轮实跑）

- 全量 vitest（npm test）：108 文件 / 收集 1997 / 通过 1971 / 失败 26 / Duration 8.43s；失败谱系 = block-anchor 14（iter-4 面）+ template-slash 11（iter-5 面）+ media-player 1（碰撞——§3.1）；收集失败 2 套件 = query-block 14 例 + database-view 11 例（模块未建 TS2307 预期红——零触碰）。
- 定向：icon-governance 20/20 绿（19→20）；shortcuts 131/131 绿；calendar-view 12/12 绿；prefs-view-state 8/8 绿；bulk-pdf-plan 全绿（零新增命令动作——37 计数面零触碰）。
- typecheck（tsc --noEmit -p tsconfig.json）：36 错误 = 基线同分布（database-view.test 15 / template-slash.test 9 / block-anchor.test 5 / query-block.test 7——全部批 2 后续迭代 QA 测试文件预期红）；施工面（19 改动文件 + Icon.tsx + 全部组件/lib）零错误零 TS7006。
- 消费者零涟漪自证：Icon.tsx 零编辑（import 面不变）+ typecheck 36 同分布 + 全量 vitest 除已知红外零新增失败（唯一例外 = media-player 碰撞——非涟漪系而是断言代理面陈旧，§3.1）。

## 3. 偏差登记（诚实披露——含一项 blocking 级发现）

### 3.1 【blocking 级】media-player.test 陈旧字形代理碰撞（契约冲突——任务书 §6「契约冲突→blocking 上报」）

- **现象**：media-player.test.ts L24-30「附加控制条四件齐」案（iter50-post5 红线——源码级结构断言手法）硬编码源码子串断言 `expect(playerSrc).toContain('⏪ 10s')`（L26）与 `toContain('10s ⏩')`（L27）。
- **根因**：本迭代施工范围条款 3 明确要求 MediaPlayer U+23EA/U+23E9 → Icon rewind/fast-forward 迁移（四源一致：DESIGN 批 2 §6.1 行 8「与 10s 文本组合」/ uiux §4.7 批 2 行 / 豁免登记册 MediaPlayer 条目 retire 条件「批 2 迁移后移除」/ 扫描区扩展 U+23EA/23E9 入清零判定）。迁移后源码不再含该两子串 → 该绿守护必红。**任务书 §五「25 败不变」× §四「其余测试文件零编辑（绿守护零触碰）」× 施工范围条款 3（MediaPlayer 迁移）三者不可同立——契约冲突**（test-plan §5 受控更新碰撞表未登记 media-player 行——碰撞表盲区，如实上报）。
- **影响面**：唯一新增红 = 1 案（失败 26 vs 25）；其余全部对账项中（§0）；施工面本身零缺陷。
- **本迭代执行面**：MediaPlayer 迁移按施工范围完成（rewind/fast-forward 已落常量表 + 调用点已迁）；**未对 media-player.test 做任何未授权编辑**（§四 零编辑纪律遵守）。
- **期望裁决（建议案 a——两字符串受控更新，与 icon-governance 登记册退役同族纪律：迁移完成 = 断言代理面同步，「四件齐」意图零弱化）**：编排者授权 media-player.test.ts 最小受控更新——
  - it 标题：`附加控制条四件齐：音乐续播提示入条首 + ⏪10s + 倍速 select + 10s⏩（视频续播为媒体中央浮层）` → `附加控制条四件齐：音乐续播提示入条首 + rewind 图标+10s + 倍速 select + 10s+fast-forward 图标（视频续播为媒体中央浮层；批 2 iter-1g icon 迁移——原 U+23EA/U+23E9 字形代理退役）`
  - L26：`toContain('⏪ 10s')` → `toContain('<Icon name="rewind" size="sm" />')`
  - L27：`toContain('10s ⏩')` → `toContain('<Icon name="fast-forward" size="sm" />')`
  - 零变更面自证：L25 kb-media-bar / L28 kb-media-speed / L29 kb-media-resume-overlay 断言原样；L32-37 文案定稿案（「快退 10 秒」/「快进 10 秒」title 逐字）原样——文本通道与 title 面迁移前后零变化；其余 8 案零涉入。
- **备选裁决（案 b——不推荐）**：回退 MediaPlayer 迁移至字形残留态 → 同时违反施工范围条款 3 / 登记册退役终态 / 扫描区扩展清零（U+23EA/23E9 代码面残留）/ C110 EARS——不可立。
- **登记义务**：若裁决案 a 通过，media-player.test 更新须入下一迭代受控更新碰撞面登记（test-plan §5 表补行建议——advisory ③）。

### 3.2 偏差登记清单

| # | 偏差 | 登记 |
|---|---|---|
| ① | it( 计数 19→20（收集 1996→1997） | 扫描区扩展以独立用例承载（断言隔离——P0-1 案与扩展案失败消息分立；批 1「词法自检 3 案独立」先例同构）；任务「it( 计数新值登记」指令执行——新值 20 登记于测试头注受控登记块 + 本笔记 §8；「断言语义零弱化（收紧非放松）」兑现 = +1 断言面 |
| ② | media-player 碰撞（失败 26 vs 25） | §3.1 blocking 上报——未擅自消除 |
| ③ | ViewerFindBar title 键位提示括注处置 | `title="上一处（↑）"` → `title={'上一处（\u2191）'}`（↓ 同款）——U+ 码位转写记法三重复利：渲染 tooltip 文案零变化（「迁移站点 aria/语义零变化」纪律兑现——较「删除括注」方案更忠实）+ 源码零字形字面量（扩展区清零判定兑现）+ D4 文本提示豁免语境（uiux §4.9「键位提示文案」档）；项目先例同构：icon-governance 登记册/词法自检案 \u{...} 码位记法、template-slash 案名「转义记法入源零字形字面量」 |
| ④ | btn-icon 类追加面（6 文件 9 按钮） | ViewerFindBar trio / HitPreviewPanel 关闭 / OutlinePanel 折叠钮 / MediaPlayer 两钮 / SearchBar 过滤钮 / CalendarView 两导航钮——批 1 ViewerEditor 动作行 `btn btn-icon`（inline-flex + align-center + gap --space-xs）既有配方复用，图标容器居中零新 CSS（global.css 零触碰兑现——「仅本特性必要追加」判定为不必要）；span 包裹行标（todo-check/hit-preview-arrow/search-recent-x）沿 pin-star 批 1 先例零类追加 |
| ⑤ | CalendarView 月导航布局维持 iter-1 实现 | 月标题左 + 导航组右（flex——DESIGN §1.2 正文口径「flex（月标题左 + 导航组右）」）；§1.2 ASCII 示意「[上月按钮] 标题 [下月按钮]」位序差异登记——本迭代范围 = 图标面升级（文本钮→Icon 纯图标钮 + 空态 glyph），布局重构非范围面（禁触面：calendar-view 函数面/ItemList 日历分支零触碰） |
| ⑥ | rewind/fast-forward 来源集 = Lucide（ISC） | Tabler 集 @tabler/icons v3.61.0 实测 404 无 rewind/fast-forward 形（抓取原始记录在案）——DESIGN §6.3 来源集选择自由度（「Tabler MIT / Lucide ISC 双集」体例）；Lucide 原生名与 uiux §4.7 名单名全等；条目三行注释如实登记 404 实测与选择理由 |
| ⑦ | calendar-days rect→path 忠实转换 | 源文件唯一非 path 元素 `<rect x="3" y="3" width="18" height="18" rx="2"/>` → `M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z`（SVG 规范 rect 圆角弧转换——几何逐参数忠实：x3-21/y3-21/rx2；条目来源注释登记转换事实；Icon 组件仅渲染 d 数组之结构约束下唯一忠实路径） |
| ⑧ | Tabler 批 2 条目抓取通道 | raw.githubusercontent.com 直连不稳（实测 fetch failed/404 间歇——首抓脚本原始记录）→ @tabler/icons v3.61.0 npm 分发包镜像（jsdelivr CDN）抓取成功 11 枚中 9 枚（rewind/fast-forward 该集无形——⑥）；分发包为仓库镜像同源几何；聚合头注如实登记通道与日期（批 1 条目 main 分支 2026-12-23 / 批 2 条目 v3.61.0 镜像 2026-12-24）；Lucide = main 分支仓库直抓（jsdelivr gh——与 lucide-static v1.96.0 npm 双通道几何一致性互证） |
| ⑨ | store.ts L723 💾 注释 = 批 1 迁移面残留引用 | 「viewer-actions 💾 快照按钮」指向批 1 已迁移 archive Icon 的按钮——转写为「快照」按钮（批 1 迁 Icon archive——原 U+1F4BE 字符形退役）双信息如实；L705/L1116/L2077 同族单行转写 |
| ⑩ | QuickCaptureOverlay ✕ 注释考证 | store.ts L1116 注释「✕/失焦共用」之 ✕ 实体考证：QuickCaptureOverlay 组件无 ✕ 按钮（关闭通道 = Esc 注册表 closeCaptureOverlay——shortcut-table.ts:161 唯一消费者；组件内零 button/零字形）——注释转写保持原义（U+2715 关闭按钮/失焦共用）；既有注释精度问题（所指实体不存在）非本迭代范围，登记不修（store 函数面/组件面禁触） |
| ⑪ | global.css 两处陈旧注释零触碰 | L3313-3314（viewer-find 切换钮族注释「批 2 迁移面」时态措辞）+ L3886-3888（月头行注释「btn-sm 族纯文本…iter-1g 治理面」偏差登记措辞）——禁触清单「global.css 仅本特性必要追加只增不改」→ 零触碰零追加（两注释均 U+ 记法零 P0 命中零治理面影响）；刷新义务登记 advisory ② |
| ⑫ | DESIGN §6.1「13 字形站点」口径 vs 实测 | 实测迁移面 = 8 文件 12 JSX 表达式（含 ItemList ☑☐/OutlinePanel ‣▾ 两三元双形）15 按钮内容字形字符（双形分别计）+ ViewerFindBar title 2 处键位提示括注（\u 转写）；DESIGN 13 口径 = 三元双形收敛计数（ItemList 2 + SearchBar 2 + HitPreview 2 + Outline 1 + ViewerFind 3 + Media 2 + Import 1）——两口径如实登记；清零判定以实测面为准（raw 扫描 0 命中——严格于任一口径） |

## 4. 遗留预期红清单（批 2 后续迭代责任——保留不动零弱化）

- block-anchor 14 例（iter-4 C86 施工面）+ template-slash 11 例（iter-5 C108 施工面）+ query-block 收集失败 14 例（iter-3 C87 面）+ database-view 收集失败 11 例（iter-2 C84 面）+ typecheck 36（同源 4 QA 测试文件 TS2307/TS7006 预期红）——本迭代零触碰零删零弱化（测试完整性反作弊门第 1/2 类纪律）。
- media-player 1 例（§3.1 blocking——待编排者裁决收敛；裁决前如实保留红态）。
- commands.ts 头注批 2 增量行惯例（view.calendar 已在批——iter-1 落 36→37；view.database/template.insert 归 iter-2/iter-5）——本迭代零动作零登记义务。

## 5. P0 自检结果（实跑——六模式 × 19 改动文件，node 脚本当轮；口径 = b2-iter-1 §5 先例）

| 模式 | 判定面 | 结果 |
|---|---|---|
| ① emoji 主正则 + 扩展区 | P0-1 /gu 全区（1F300-1F9FF/2600-26FF/2700-27BF/FE00-FE0F/1F000-1F02F/1F0A0-1F0FF/1F100-1F64F/1F680-1F6FF/1FA00-1FA6F/1FA70-1FAFF/200D/20E3/E0020-E007F）+ 扩展区 7 码位（2023/2191/2193/23E9/23EA/25B8/25BE）；含注释面（raw 不剥离——iter-1 先例加严口径） | **19 文件零命中**；renderer 全量 raw 扫描迁移前 42 行 → 迁移后 **0 行** |
| ② 紫粉渐变 hex | 紫粉系 hex（a855f7/d946ef/ec4899/f472b6/c084fc/e879f9/fb7185/f0abfc/9333ea/db2777）+ from-purple/to-pink/via-* 类名 | 零命中 |
| ③ 弹跳缓动 | cubic-bezier 控制点越界 [0,1] + bounce/elastic 关键字 | 零命中（本迭代零动效面） |
| ④ 硬编码色值 | #hex（3-8 位，#fff/#000 族豁免外）+ rgb(/rgba( | 零命中（图标零色值 currentColor 纪律；12 枚 path 纯 ASCII 几何零色值） |
| ⑤ Lorem | lorem 大小写不敏感 | 零命中 |
| ⑥ 块注释 glob 字面量 | 块注释剥离 JSDoc 定界符（/** 首与 */ 尾与 " * " 行 prefix）后 glob 元字符判定（** / *.ext / \w+\.\w+\*） | 零命中（首跑 JSDoc /** 定界符自匹配假红 392——脚本修正剥离定界符后复跑全 CLEAN，修正过程如实登记） |

补充自查（超出六模式）：全 renderer raw 扫描（含 __tests__ 外全部 ts/tsx/jsx）P0-1+扩展区 = 0；viewer-find.test/hit-preview.test 等 lib 纯函数面零涉入（ViewerFindBar 组件面迁移不改 lib）；「过滤 ▾」等注释面引用全数转写后 lib/commands.ts、shortcut-table.ts 仅注释单行变更（动作面/序表实现面零改动）。

## 6. 禁触合规声明（证据⑨）

- **特性模块**：lib/calendar-view.ts（纯函数面）/lib/view-state.ts/ItemList 日历分支（viewSignature/分支体/header）/store 函数面——零触碰；store.ts 仅注释面 4 行单行转写（任务书 §5 点名面 L705/L723/L1116 + 同族 L2077）；ItemList 仅待办分支行标站点 + 两注释（施工范围条款 3 责任面）。
- **package.json**：零改动——12 名零新增 npm 依赖（vendoring 红线不破；@tabler/icons 仅抓取通道非项目依赖）。
- **deliverables 文档**：只读——DESIGN/system-design/test-plan/OPEN-DECISIONS/DECISION-LOG 零编辑；快照落盘面 snapshots/b2-iter-1g/ 为任务书 §5 指定写入点（先例 b2-iter-1 同构）。
- **git**：零操作（无 commit/push/分支动作；提交信息草拟 §7 供 Phase 4 汇编）。
- **global.css**：零触碰零追加（图标容器对齐全数既有 btn-icon 配方——「仅本特性必要追加」判定不必要；§3.2⑪ 两处陈旧注释按「只增不改」纪律登记不修）。
- **其余测试文件**：零编辑——media-player.test 碰撞未擅动（blocking 上报 §3.1 待裁决）；bulk-pdf-plan.test 零触碰（37 不变）；批 1 九文件/命名六族/其余绿守护零触碰（icon-governance 为唯一受控更新面——编排者授权链 §8）。
- **受保护面弱化自查**：断言删除零/skip 零/预期红消解零（36 typecheck + 25 已知红原样保留）；icon-governance 变更全为收紧向（§8 自证）。

## 7. 提交信息草拟（Phase 4 汇编用——本迭代零 git 操作；按实际定稿）

```
feat(renderer): 批2-iter1g icon 治理搭载——12 名落地+拆分+长尾清零+登记册退役

- icon-paths 拆分落位（system-design §6.3）：core(19 名/149 行)+objects(8 名/117 行)+media(2 名/36 行)+聚合入口(92 行恒短)——消费者零涟漪（Icon.tsx 零编辑，typecheck 36 同分布）
- 12 名落地：迁移 9（check-square/square/x/chevron-down/chevron-up/caret-right/rewind/fast-forward/alert-triangle）+ 新增 3（chevron-left/chevron-right 16px 月导航 + calendar-days 24px 空态）——Tabler v3.61.0/MIT + Lucide main/ISC vendoring，每枚三行注释，path 实抓官方源零凭记忆
- 调用点迁移 8 文件 12 表达式（DESIGN §6.1 表）：待办框 C-20 裁定落地/ViewerFindBar trio D4 边界兑现（title 括注 \u 转写渲染零变化）/MediaPlayer 配 10s 文本/ImportDialog 警示前缀
- CalendarView 图标面升级：月导航 chevron 对纯图标钮（title+aria-label 双全）+ 空态 calendar-days lg（iter-1 偏差④归位）
- 注释面 U+ 记法转写清零：renderer raw 扫描 42 行 → 0（store.ts L705/L723/L1116/L2077 点名面 + 全量同族）
- icon-governance.test 受控更新五处（编排者授权）：登记册 8→1 退役/扫描区扩展 7 码位独立案（it 19→20）/名单 17→29/per-file 四文件 ≤300/头注登记——断言零弱化四收紧
- 对账：vitest 108 文件/1997 收集/1971 过/26 败（已知红谱 25 不变 + media-player 1 碰撞待裁决）/收集失败 2 套件 25 例不变；typecheck 36 不变；P0 六模式 19 文件零命中
```

## 8. 编排者授权链登记——icon-governance.test 受控更新五处（本迭代唯一测试面编辑；授权 = 任务书 §三.6/§四 + test-plan §5 碰撞表 icon-governance 行 + DESIGN 批 2 §6.1/system-design §6.3）

1. **豁免登记册退役**：8 条批 2 过渡条目移除（ItemList/SearchBar/HitPreviewPanel/OutlinePanel/ViewerFindBar/MediaPlayer/ImportDialog 七文件条目——retire 条件「批 2 迁移后移除条目」逐条兑现；登记册收敛至 shortcuts.ts D4 键位记号永久豁免 1 条终态）；待办框行 C-20 RESOLVED 闭环引用 = OPEN-DECISIONS L19「批 2 迁移 Icon+豁免登记册同批退役」；登记册头注刷新（退役事实 + 扫描区扩展生效口径 + D4 边界）。
2. **扫描区扩展**：EXTENDED_RE（U+2023/2191/2193/23E9/23EA/25B8/25BE 码位级枚举）+ extHits（p01Hits 同构）+ 独立 describe/it 承载（全 renderer 扫描域除 __tests__ + 码位级豁免扣除同口径 + 失败消息含 D4 边界说明）——it( 计数 19→20 登记。
3. **名单 17→29**：ICON_NAMES 增 12 名（批 2 迁移 9 + 新增 3——注释登记出处）；新增双收紧断言：键集恰好 29 枚（条目数断言）+ 零重复（Set 基数断言——三子文件功能域分治防跨域重名）。
4. **per-file 断言同步（拆分后子文件面）**：名单覆盖/kebab-case/ASCII/许可头/vendoring/来源行（≥29 阈值）/零色值七断言改拆分族四文件合并扫描面（iconFamilyPaths 常量）；文件组织纪律案改 Icon.tsx + 四文件各自 ≤300（system-design §6.3 per-file 断言）；聚合入口案增三子文件 import 在位断言（防死文件收紧）。
5. **头注受控登记块**：授权链 + 变更五处 + it 计数登记 + 零触碰面声明（批 1 断言面原样保留清单）。

**断言语义零弱化自证（迁移完成 = 治理断言收紧非放松）**：批 1 原 19 案意图与断言逐字保留（词法剥离自检 3 案/P0-1 零命中案/登记册纪律案/20 站点终表 2 案/Icon 契约 11 案/token 分区案）；净变化 = +1 扩展案 +4 收紧断言（键集恰 29/零重复/子文件 import 在位/来源行阈值 17→29）+ 登记册 8 条退役（退役条件系登记册自带 retire 字段预约——非弱化系兑现）；skip/toMatchSnapshot/expect(true) 零新增。

## 9. 12 名落地清单（语义/档/来源/许可——全部实抓官方源 2026-12-24，零凭记忆）

| 名 | 语义 | 尺寸档 | 落点 | 来源集·版本·许可 | 条目位置 |
|---|---|---|---|---|---|
| check-square | 待办完成行标（C-20 裁定落地；原 U+2611 退役） | 16px sm | ItemList 待办行标 | Tabler v3.61.0 square-check · MIT | core |
| square | 待办未完成行标（原 U+2610 退役） | 16px sm | ItemList 待办行标 | Tabler v3.61.0 square · MIT | core |
| x | 关闭/单删（原 U+2715 退役；同名三站点） | 16px sm | SearchBar 单删/HitPreview 关闭/ViewerFind 关闭 | Tabler v3.61.0 x · MIT | core |
| chevron-down | 下拉/折叠展开态（原 U+25BE 退役；同名三站点） | 16px sm | SearchBar 过滤/Outline 展开态/ViewerFind 下一处 | Tabler v3.61.0 chevron-down · MIT | core |
| chevron-up | 文内搜索上一处（原 U+2191 功能按钮用形退役——D4 边界） | 16px sm | ViewerFind 上一处 | Tabler v3.61.0 chevron-up · MIT | core |
| caret-right | 折叠前缀/折叠态（原 U+25B8/U+2023 双形单名收敛 C-13；同名两站点） | 16px sm | HitPreview 项前缀/Outline 折叠态 | Tabler v3.61.0 caret-right · MIT | core |
| chevron-left | 月导航上一月（批 2 新增；与 caret-right 语义分立 C-13） | 16px sm | CalendarView 月头行纯图标钮 | Tabler v3.61.0 chevron-left · MIT | core |
| chevron-right | 月导航下一月（批 2 新增） | 16px sm | CalendarView 月头行纯图标钮 | Tabler v3.61.0 chevron-right · MIT | core |
| alert-triangle | 导入警示前缀（原 U+26A0 退役；错误文本通道不变） | 16px sm | ImportDialog 同名重复警示行内前缀 | Tabler v3.61.0 alert-triangle · MIT | core |
| rewind | 媒体快退 10 秒（原 U+23EA 退役；配「10s」文本） | 16px sm | MediaPlayer ±10s 跳转 | Lucide main · ISC（Tabler 集实测 404 无形——§3.2⑥） | media |
| fast-forward | 媒体快进 10 秒（原 U+23E9 退役；配「10s」文本） | 16px sm | MediaPlayer ±10s 跳转 | Lucide main · ISC（同上） | media |
| calendar-days | 日历/日期空态（批 2 新增；C85 日面板空态） | 24px lg | CalendarView 日面板 EmptyState glyph | Lucide main · ISC 原生名（rect→path 忠实转换 §3.2⑦） | objects |

预算核算：批 2 新增 3 枚 ≤ uiux §4.10 每批约 5 枚纪律达标；topbar 零新增（D8 零违反）；批 2 全部新表面零内联 emoji（P0-1）；命名合计 17+12 = 29 名。

## 10. 迁移站点清单（字形 → Icon 对照；aria/语义变化面 = 零——除 §3.2③ title 括注 \u 转写渲染零变化外）

| 文件 | 迁移前（U+ 记法） | 迁移后 | aria/语义变化面 |
|---|---|---|---|
| ItemList.tsx（待办分支） | ☑ U+2611 / ☐ U+2610（.todo-check span 内三元） | Icon check-square / square sm（span aria-hidden="true" 包裹不变） | 零（装饰面 aria-hidden 既有；行标位 16px 与 pin-star 同档） |
| SearchBar.tsx 单删 | ✕ U+2715（span role=button 内容） | Icon x sm | 零（role=button + aria-label「删除「{q}」」逐字保留） |
| SearchBar.tsx 过滤 | 「过滤 ▾」U+25BE（纯文本钮） | 「过滤」+ Icon chevron-down sm（+btn-icon 类） | 零（title 双文案逐字；onClick 同函数） |
| HitPreviewPanel.tsx 关闭 | ✕ U+2715（button 内容） | Icon x sm（+btn-icon 类） | 零（title「关闭命中预览（Esc）」逐字） |
| HitPreviewPanel.tsx 项前缀 | ▸ U+25B8（span aria-hidden） | Icon caret-right sm（span aria-hidden 不变） | 零 |
| OutlinePanel.tsx 折叠钮 | ‣ U+2023 / ▾ U+25BE（三元双态） | Icon caret-right / chevron-down sm 三元（+btn-icon 类） | 零（title 展开/折叠本节逐字；stopPropagation 同构） |
| ViewerFindBar.tsx 上一处 | ↑ U+2191（button 内容）+ title 括注 | Icon chevron-up sm（+btn-icon）+ title \u2191 转写 | 零（§3.2③——渲染 tooltip 逐字不变；D4 文本提示豁免语境） |
| ViewerFindBar.tsx 下一处 | ↓ U+2193 同上 | Icon chevron-down sm + title \u2193 转写 | 零（同上） |
| ViewerFindBar.tsx 关闭 | ✕ U+2715 | Icon x sm（+btn-icon） | 零（title「关闭（Esc）」逐字） |
| MediaPlayer.tsx 快退 | ⏪ U+23EA + 「 10s」文本 | Icon rewind sm + 「10s」文本（+btn-icon；gap 4px 配方） | 零（title「快退 10 秒」逐字；handleJump 同参） |
| MediaPlayer.tsx 快进 | 「10s 」+ ⏩ U+23E9 | 「10s」文本 + Icon fast-forward sm | 零（title「快进 10 秒」逐字） |
| ImportDialog.tsx 警示 | ⚠ U+26A0 文本前缀 | Icon alert-triangle sm 行内前缀（+空格文本节点） | 零（错误文案逐字；form-hint-error danger 色族 currentColor） |
| CalendarView.tsx 月导航×2 | 纯文本钮「上月」/「下月」（iter-1 占位——偏差④） | Icon chevron-left/right sm 纯图标钮 + title/aria-label 双全「上一月」/「下一月」（DESIGN §1.2/§1.6 定稿） | 语义升级面 = iter-1 占位 → DESIGN 定稿（可访问名由「上月/下月」文本变 aria-label 同义表述；任务面 = 偏差④归位） |
| CalendarView.tsx 空态 | file-text lg 占位（iter-1 借位） | calendar-days lg（DESIGN §1.4 定稿名） | 零结构（EmptyState iconNode 单轨面既有；文案三件套逐字） |

## 11. advisory（建议项——归编排者/后续迭代）

1. **media-player.test 受控更新授权**（§3.1 建议案 a 两字符串 + it 标题）——裁决前本迭代红态如实保留；建议同时 test-plan §5 碰撞表补登 media-player 行（碰撞表盲区——批 2 后续迭代若再触媒体面同族碰撞可援引）。
2. **global.css 两处陈旧注释刷新**（§3.2⑪：L3313-3314「批 2 迁移面」时态 + L3886-3888「btn-sm 族纯文本…偏差登记」措辞）——本迭代按「只增不改」零触碰；建议 iter-2（C84 月头/控件面同域触达时）或 Phase 4 rig 前顺带刷新。
3. **拆分族后续维护口径**：icon-paths 四文件 ≤300/文件断言已钉（governance per-file 案）；批 3+ 新增名按功能域落对应子文件（聚合入口恒短纪律）；250 预警线因拆分已解除（现最大子文件 core 149 行）。
4. **rig 走查面**（附录 B 清单同族）：迁移 8 文件逐站点明暗双底截图 + CalendarView 月导航纯图标钮（btn-sm 宽 padding 下 16px 图标视觉重量）+ ImportDialog 警示行内前缀基线对齐（inline svg baseline 档——字体字形同族落位逻辑）+ MediaPlayer 图标与「10s」gap 4px 配方——视觉走查归 rig（无 jsdom 基建口径）。

## 12. 编排者授权第五受控点登记（2026-12-24 裁定收敛——media-player.test.ts 受控更新；只追加节，§0-§11 登记面零改写）

### 12.1 冲突根因与裁定

- **根因（双源）**：① 任务书三条款互斥——§五「25 败不变」× §四「其余测试文件零编辑（绿守护零触碰）」× 施工范围条款 3（MediaPlayer U+23EA/U+23E9 → Icon rewind/fast-forward 迁移；四源一致 = DESIGN 批 2 §6.1 行 8 / uiux §4.7 批 2 行 / 豁免登记册 retire 条件 / 扫描区扩展 U+23EA/23E9 入清零判定）不可同立（§3.1 全论证）；② 碰撞表盲区——test-plan §5 受控更新碰撞面表未登记 media-player 行（iter-1g 施工中发现 → §3.1 blocking 上报 → 本轮补登 §12.4-3）。
- **裁定 = 案 a 授权**（编排者 2026-12-24）：media-player.test.ts 最小受控更新 = 本迭代**第五受控点**（授权链 = 编排者裁定回复 + 本登记节）；**案 b（回退迁移）正式否决**——迁移强制面四源一致不可回退。
- **授权 diff（三行单行替换；行号 = 更新前文件）**：
  - L24 it 标题：旧标题（含 U+23EA/U+23E9 字形代理串）→「附加控制条四件齐：音乐续播提示入条首 + rewind 图标+10s + 倍速 select + 10s+fast-forward 图标（视频续播为媒体中央浮层；批 2 iter-1g icon 迁移——原 U+23EA/U+23E9 字形代理退役）」
  - L26：旧 toContain 字形代理串（U+23EA 前缀 + 10s 文本）→ `toContain('<Icon name="rewind" size="sm" />')`
  - L27：旧 toContain 字形代理串（10s 文本 + U+23E9 后缀）→ `toContain('<Icon name="fast-forward" size="sm" />')`
  - 旧串逐字证据 = §3.1 verbatim 引用面（本节从 U+ 记法零字形字面量——第六模式纪律自证）。

### 12.2 零弱化自证（反作弊门照旧——禁删 import/删测试/加 any/弱化其余断言）

- 三断言逐字零变更：L25 `toContain('className="kb-media-bar"')` / L28 `toContain('className="kb-media-speed"')` / L29 `toContain('kb-media-resume-overlay')`——「四件齐」意图经 Icon 元素面保全（音乐续播提示 + rewind 控件 + 倍速 select + fast-forward 控件四件断言面同构）。
- L32-37 文案定稿案逐字零变更：「从 {formatMediaTime(resumeAt)} 继续」+ title「快退 10 秒」/「快进 10 秒」/「播放倍速」用户裁定逐字面——文本通道迁移前后不变（title 面零涉入）。
- 其余 8 案零涉入（原生 controls 两分支/文案定稿/倍速六档/节流步进常量/持久化接线/ViewerEditor 四案）；import 面零变更；测试零删（77 行 split 口径零增量——三行单行替换）；skip/expect(true)/any 零新增。

### 12.3 修后全量台账（编排者核验口径逐项实测——2026-12-24 当轮实跑）

| 项 | 裁定台账预期 | 实测 | 对账 |
|---|---|---|---|
| vitest 测试文件 | 108 | 108（104 passed + 4 failed） | 中 |
| 收集用例 | 1997 | 1997 | 中 |
| 通过 | 1972 | 1972 | 中 |
| 失败 | 25（block-anchor 14 + template-slash 11） | 25（已知红谱——media-player 碰撞案消除） | 中 |
| 收集失败套件 | 2 套件 25 例 | 2 套件（query-block 14 + database-view 11） | 中 |
| typecheck | 36 不变 | 36（同分布：database-view 15/template-slash 9/block-anchor 5/query-block 7） | 中 |
| icon-governance | 20/20 绿 | 20/20 绿 | 中 |
| media-player 案 | 绿 | 10/10 绿（定向 + 全量双跑确认） | 中 |
| shortcuts | 131 绿 | 131 绿 | 中 |
| 前后对比 | 26→25 | 26（§0 台账）→ 25（本节）——唯一差 = media-player 碰撞案收敛 | 中 |

### 12.4 登记落实（三处）

1. **快照覆盖**：snapshots/b2-iter-1g/src/renderer/components/__tests__/media-player.test.ts——SHA256 自检源==快照 **MATCH**（542b8c037e2e96dc4b7a1d774dd66cd48351fd07c8bc9e99b9f642c35ba6fc04；77 行 split 口径零增量）。快照面收敛 **20 文件**（原 19 + 本案）。
2. **本登记节**（ITERATION-NOTES 只追加）：§0「失败 26 偏差②=blocking」与 §3.1 为裁定前历史证据登记（原样保留），本节为裁定后收敛登记——两面并立成完整决策链（冲突→上报→裁决→收敛）。
3. **test-plan §5 碰撞表补行落实**：media-player 行插于 icon-governance 行后（碰撞面/触发条件/先例依据三列——字形调用点迁移 × 源码子串断言守护 + 教训入表「字形调用点迁移前必 grep 测试面 readFile+toContain 代理串」+ 批 3+ 触媒体面可援引；advisory #1 照单采纳落实）。

### 12.5 P0 六模式复扫（本轮改动文件）

- **media-player.test.ts**：模式①（P0-1 全区 + 扩展区 7 码位）/③/④/⑤/⑥ **零命中**——更新后文件零字形字面量（标题 U+ 记法 + Icon 断言串面）。
- **test-plan.md 补行**：**零命中**（本行 U+23EA/U+23E9 记法；文档 L142 预存六模式说明词属批 2 QA 撰写面元文本——本轮零涉入，如实登记）。
- **本节（§12）**：零字形字面量零模式触发词（U+ 记法面自证）。
- **笔记 §0-§11 登记面**：证据引用字面量（§1/§3.1/§3.2/§10 迁移前字形 verbatim 引用）+ §0 表记号 + §5 模式说明词——b2-iter-1 先例同族面（iter-1 笔记 §5 同族证据登记面）登记；**施工面源文件 20 件六模式全 CLEAN**（§5 首跑 + 本节复扫）。

### 12.6 提交信息定稿增量（Phase 4 汇编面——§7 草拟追加行；对账行按终态数字收敛）

- §7 要点清单追加一行：`- 第五受控点收敛（编排者裁定案 a）：media-player.test 两字符串字形代理→Icon 元素面 + it 标题同步——零弱化（三断言 + 快退/快进 10 秒文案逐字不变；「四件齐」意图 Icon 元素面保全）`
- §7 对账行定稿：`vitest 108 文件/1997 收集/1972 过/25 败（block-anchor 14 + template-slash 11 已知红谱不变）/收集失败 2 套件 25 例不变；typecheck 36 不变；P0 六模式施工面 20 文件零命中`