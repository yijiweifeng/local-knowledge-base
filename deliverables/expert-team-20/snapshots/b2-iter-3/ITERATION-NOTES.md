# 批 2 迭代 3 快照笔记 — C87 文内查询块（shared 纯函数 + QueryBlock 组件渲染编排 + pre 拦截接线）

- 项目：LocalKnowledgeBase（E:\workspace\商城\knowledge-base）— expert-team-20 批 2（v0.18.0）施工序迭代 3/6
- 角色：iter-3 施工代理（代码/测试/笔记亲手写；编排者只协调与门禁）｜ 日期：2026-12-24
- 范围纪律：本迭代只做 C87（query info-string 围栏语法载体——编排者 2026-12-23 预裁定中转① + DESIGN §3.1 C-4 提案锁定 + system-design §3.1 对齐锁定）；iter-4（block-anchor C86）/iter-5（template-slash C108）测试文件与目标模块零触；wiki-refs/wiki-links 相关面零触；零新增 IPC 频道（83 不变）/preload 零改动/零新增依赖（package.json 零触）/front-matter 新键禁止/noteFingerprint 零影响/INDEX_FILE_VERSION 不动；真实库 E:\tool\zsk\data 零触达；不打包不升版（CHANGELOG/version 零触）；git 零操作（快照 = 回滚锚点）。
- 依据：spec §9 C87 EARS（行 194）+ spec §5「C87 解析」落位锁定 + batch2/DESIGN.md §3.1-§3.8/§9 提示词 3/附录 C-4·C-5 + batch2/system-design.md §3.1-§3.8/§0.2 模块落位表/§7 触达面 + batch2/test-plan.md §3/§4（C87 映射）/§5（iter-3 行）/§7.1-§7.2/§8 D-1·D-2·D-6 + docs/decisions/OPEN-DECISIONS.md + ADR-003（store carve-out 条款——本轮触发条件未 met 零触碰）+ snapshots/b2-iter-2 §11 裁决登记（红相位掩盖族标准处置链）与 b2-iter-1g/b2-iter-1 教训（icon 迁移纪律/注释面 U+ 记法/源码子串断言碰撞/夹具四闸互检）。
- 回滚锚点：git 零操作纪律——本快照目录（4 文件 UTF8 行数 + SHA256 钉死，源==快照 4/4 MATCH 自检 + Get-FileHash 互证）为唯一回滚锚点。
- 停线事项：**本轮零停线**——红相位掩盖族预警项（query-block 11 例 QA 先写从未真正执行）经建件后实测核验：11 例一次全绿，零测试自身矛盾/不可满足断言/下游被掩盖断言新失败显形（第六枚未出现；§11 登记）。

## 0. 终态对账（任务书 §三预期 vs 实测逐项——2026-12-24 当轮实跑，非记忆值；套件例数写前磁盘实测 it( 计数）

| 项 | 任务书预期 | 实测 | 对账 |
|---|---|---|---|
| 步骤 0 基线 | 2011 收集/1986 过/25 败 + typecheck 21 | 108 文件（105 绿+2 红+1 收集失败）/2011/1986/25；RED 区 block-anchor 14+template-slash 11；收集失败 1 套件 query-block（it( 磁盘实测 11 枚）；typecheck 21（template-slash 9/block-anchor 5/query-block 7；TS2305×5+TS7006×15+TS2307×1）——开跑前亲跑确认，基线相符未触发环境漂移预案 | ✓ |
| vitest 收集 | 2022（2011+11 入集） | **2022**（query-block 收集侧入集——11 例全转绿） | ✓ |
| 通过 | 1997 | **1997**（1986+11） | ✓ |
| 失败 | 25 | **25**（block-anchor 14 + template-slash 11——RED 区一位未动，JSON 逐套件实测） | ✓ |
| 收集失败套件 | 0 套件 | **0 套件**（zero-collect 清单空——JSON 逐套件 status 实测） | ✓ |
| query-block.test | 11 例全转绿 | **11/11 全绿**（建件后定向首跑即全绿——红相位掩盖族第六枚未出现，§11；终态全量收集复验 11/11） | ✓ |
| typecheck | 14（template-slash 9+block-anchor 5） | **14 同分布**（TS2305×5+TS7006×9；query-block 7 条随建件消解——TS2307×1+TS7006×6；施工面 4 文件零错误零 TS7006——D-6 纪律达成） | ✓ |
| 受保护绿面 | 全绿 | **全绿**（JSON 逐套件实测：database-view 14/calendar-view 12/preview-text 21/shortcuts 131/contract-guards 10/ipc-contract 59/icon-governance 20/media-player 10/bulk-pdf-plan 7/note-service 30/siyuan 族 192=client 23+convert 43+engine 48+planner 67+store 11/history-service 24/draft-guard 8/tokens 13/item-list 族 4+4/bulk-action-bar 7/prefs-service 65/prefs-view-state 8/history-panel 7） | ✓ |
| 邻接绿面 | 零扰动 | search-syntax 62/62（复用面单源零回归）/wiki-links 48/48/wiki-refs 15/15（FENCE_RE 先例面零触碰自证） | ✓ |
| 受控更新 | 条件触发制 | **零受控**（bulk-pdf-plan 38 不变——C87 零新增命令动作；store 零触碰——设计未要求查询块状态入 store；图标零新增——DESIGN §3.5 Icon 零使用；query-block.test.ts 本体零改动——§8 登记） | ✓ |
| 图标 | 优先复用既有 29 名 | **零新增名零使用**（DESIGN §3.5「Icon 零使用——块头为文本组头密度纪律；查询块零图标登记」；icon-governance 登记册零触碰 20/20 绿） | ✓ |
| P0 六模式 | 自检零命中 | 施工面 TS/TSX 3 文件全 CLEAN；global.css 命中 6 处全为既有存量（行口径 5 处 L484/2422/2439/2441/2986——iter-2 §3.3⑫ 同源登记；命中口径 6 枚 = L2422 同行 U+25BE+U+2023 双码位；全部位于 C87 分区之前零触碰——§5） | ✓ |
| 快照 | 全部改动/新增 src 文件镜像 + 笔记 | 4 文件（src/ 相对路径镜像）+ 本笔记；SHA 自检 4/4 MATCH + Get-FileHash 双通道互证同值 | ✓ |
| 零新增 IPC/preload | 83 不变、preload 零改动 | ipc.ts/preload/ipc-handlers 零触碰（search:query 复用——spec §5「C87/C86 search:query + 渲染层解析」口径；ipc-contract 59 绿自证） | ✓ |
| 零新增依赖 | 9 运行时依赖红线 | package.json 零触碰（零 npm 安装；react-markdown components 层拦截——spec §4 零新 remark 插件纪律） | ✓ |
| 不打包不升版 | CHANGELOG/package.json version 零触 | 零触碰（Phase 4 事项） | ✓ |

## 1. 文件清单（4 = 新增 2 + 修改 2；行数 = split(/\r?\n/) 口径（iter-2 同口径）；SHA256 前 16 位 = node crypto 与 Get-FileHash 互证同值；尾态：TS/TSX 无尾换行符 = 仓库存量惯例（search-syntax/wiki-refs/SearchBar/database-view 全量 same），global.css 有尾换行 = 原文件尾结构 Edit 保留）

| # | 相对路径 | 类型 | UTF8 行 | SHA256(前16) | 变更要点 |
|---|---|---|---|---|---|
| 1 | src/shared/query-block.ts | 新增 | 218 | c048efe4f101427d | C87 纯函数模块（spec §5 落位锁定；零依赖零 DOM 零 store 零 electron——search-syntax 同层内部 import，ADR-001 红线延续）：QUERY_BLOCK_LANG='query' 词法单源 + QUERY_BLOCK_RESULT_LIMIT=10（C-5 锁定；命名收敛登记 §3-①）+ QueryBlockMarker 接口（query 内容原样零 trim/info 行余段原样/lineIndex 围栏起始行 0 起/orderIndex 文档序 0 起）+ QueryBlockErrorKind（四 AST 标志 + 'empty' 收敛枚——§3-③）+ QueryBlockResult（测试契约四字段原样 + total 只增——§3-②）+ QueryBlockInputParse + isQueryBlockLang（首段 trim toLowerCase 全等）+ parseQueryBlockInput（§3.2 签名 verbatim——empty/incomplete+detail 前缀标签）+ buildQueryBlockTruncationNotice（「仅显示前 N 条结果（共 M 条）」）+ firstEmptyKind 私有（AST 声明序确定性优先级）+ extractQueryBlocks（FENCE_RE 状态机第三副本——查询块态与围栏态两层正交：非 query 围栏照常跳过内容零产出/未闭合查询块至文档尾落定/嵌套围栏内层终止外层天然语义）+ runQueryBlock（空表达式 error 'empty'/空值族 error 零命中 AND 短路/buildOperatorHits 同源零重实现/cap 内化 > LIMIT 才截断）；头注含模块面分工/语法载体裁定链/错误态口径全登记 |
| 2 | src/renderer/components/QueryBlock.tsx | 新增 | 248 | 17d8fd47b5faa447 | 渲染组件 + 拦截词法单源：queryBlockInputFromPre 导出（pre 子树 code 元素 className 'language-' 前缀剥离 + isQueryBlockLang 判定 + flattenCodeText 文本平铺防御性递归—— rehypeRaw 管线兼容；非 query 返回 null 回落既有渲染零回归）+ QueryBlock 组件（props {input} 围栏内容原样；useLayoutEffect [input]——路 A textTokens → kb.search + filterHitsBySyntax 异步（loading「正在检索…」+ cancelled 竞态防御 + IPC 失败错误弱文本 + 状态栏 run() 口径分类披露）/路 B 纯操作符 runQueryBlock 同步直出零加载态（store.getSnapshot().notes 全量内存零 IPC——SearchBar 先例）；预检 parseQueryBlockInput 错误态零 IPC 短路 + 路 B 防御支 queryBlockErrorText + try/catch 块级隔离兜底；五态渲染：块头「查询结果 · N 篇」组头弱化四 token（N=总命中——system-design §3.4）/空「没有匹配的笔记」轻文本/错误 form-hint-error 族/结果行 button 语义（aria-label=标题 §3.6；Enter/Space 原生；selectNote 只读跳转零定位 run() 包裹；TYPE_LABEL 徽标模块私有 const 本地定义先例纪律；时间微行 list-item-time 词族 UTC ISO 前缀分钟精度 + tabular-nums + nowrap）/cap 尾行 buildQueryBlockTruncationNotice/脚注披露每块一行定稿文案；role=region aria-label=查询块结果；rows useMemo 陈旧 id 跳过诚实口径；Icon 零使用 §3.5 密度纪律） |
| 3 | src/renderer/components/ViewerEditor.tsx | 修改 | 834（+16） | 59bff1a9ad733335 | C87 接线三面（+16 = 头注 3 + import 1 + pre 拦截 12）：①头注批 2 增量行 +3（文内查询块条目——iter-1/iter-2 头注增量行惯例同族）；②import QueryBlock/queryBlockInputFromPre +1；③components.pre 拦截 +12（queryBlockInputFromPre 判定 → QueryBlock 替换渲染/非 query 回落 <pre>{children}</pre> 零回归；remarkPlugins/rehypePlugins 管线零改动——spec §4 零新 remark 插件纪律；块级隔离 EARS「不得阻断其余正文渲染」渲染结构保证）；既有 img/a 组件分支/media-player 守护四案面/calendar 折叠重放/文内搜索 TreeWalker 高亮面零触碰（media-player.test 10/10 绿自证——pre 新增零碰撞：其 ViewerEditor 四案断言面 import/MediaPlayer JSX/裸 video-audio 零涉入） |
| 4 | src/renderer/styles/global.css | 修改 | 4374（+105） | a7ffb737af9a5eb5 | 文末 C87 分区 append-only（既有规则零改动——tokens.test 13/13 绿自证）：容器 .query-block（bg-alt 底 + 1px border hairline + radius-sm + space-md——表面分层三级语汇 squint test 双维区分；margin 1em 0 = .markdown-body pre 同节奏既有词族）/块头组头弱化四 token（micro/600/text-faint/0.08em palette-group-title 同族配方 + nowrap §3.8）/结果行 button 复位词族（palette-row 先例：border none/background none/text-align left/cursor pointer/font-family inherit + font-size body 档密度 compact 收敛 + hover bg-hover §3.2）/行标题 ellipsis+min-width:0（db-card-title 词族面同源 §3.8）/时间微行 micro+text-dim（DESIGN §3.2 显式）+tabular-nums+nowrap/空态·加载轻文本 micro+text-faint（C92 附录 C-3 行级轻文本口径）/cap 尾行 micro+text-faint/脚注 micro+text-faint（§3-⑦ 收敛登记）；全 var 引用零 hex 零 rgba（含注释面）；暗色分区零改动（token 自动适配 §3.7）；结构字面量仅 1em 块距与 1px 发丝（⑥ 豁免族在册） |

## 2. 测试与 typecheck 实测计数（当轮实跑——全量 JSON：C:\Users\87110\AppData\Local\Temp\expert-team20-gate\vitest-b2i3.json；基线 JSON：vitest-b2i3-baseline.json）

- 全量 vitest（终态）：**108 文件 / 收集 2022 / 通过 1997 / 失败 25**；失败谱系 = block-anchor 14（iter-4 面）+ template-slash 11（iter-5 面）——RED 区一位不动；**收集失败 0 套件**（query-block 11 例收集侧入集全转绿）。
- query-block.test 定向（建件后首跑 + 终态全量复验双跑）：**11/11 全绿**（Duration 449ms/454ms 两次）。绿面 11 枚 = C87-① 围栏识别 4 案（```query 命中四字段/非 query info 零识别/~~~ 变体同族/同文多块独立）+ C87-② 复用执行 3 案（操作符族命中语义同源七查询/复用证明 oracle 等价五查询/多行单行同语义）+ C87-③ 错误态与 cap 3 案（空值标记族 ×6 形态四 errorKind/零命中 ≠ 错误 + 全形态零抛错/cap 12→10 截断 + 恰上限界值 + LIMIT=10 钉死）+ 思源零转换绿守护 1 案（toSiyuanMarkdown 围栏字节级原样 + issues 零条目 + lossy=false——休眠侧激活）。
- 受保护绿面（JSON 逐套件）：database-view 14/14、calendar-view 12/12、preview-text 21/21、shortcuts 131/131、batch1-contract-guards 10/10、ipc-contract 59/59、icon-governance 20/20、media-player 10/10、bulk-pdf-plan 7/7（38 计数案绿——零新增命令动作）、note-service 30/30、siyuan 族 192/192（client 23+convert 43+engine 48+planner 67+store 11）、history-service 24/24、draft-guard 8/8、tokens 13/13、item-list-lock-badge 4/4、item-list-search 4/4、bulk-action-bar 7/7、prefs-service 65/65、prefs-view-state 8/8、history-panel 7/7。
- 邻接绿面：search-syntax 62/62（复用面单源零回归——matchesSyntax/buildOperatorHits/parseSearchSyntax 零改动自证）、wiki-links 48/48、wiki-refs 15/15（FENCE_RE 先例面零触碰）。
- typecheck（npm run typecheck = tsc --noEmit -p tsconfig.json）：**14 错误**（基线 21 → 14，-7 = query-block.test 7 条随建件自然消解——TS2307×1 模块未建 + TS7006×6 错误类型传播派生全清，D-6 纪律兑现）；分布 = template-slash 9 / block-anchor 5（码谱 TS2305×5 + TS7006×9——全部批 2 后续迭代 QA 测试文件预期红）；**施工面（4 文件）零错误零 TS7006**；未以删 import/删测试/加 any 消除噪声（反作弊门守纪）。

## 3. 偏差登记（诚实披露全量——本轮零 blocking；设计文档双源冲突四处收敛 + 实现口径收敛登记）

| # | 偏差/裁定 | 登记 |
|---|---|---|
| ① | cap 常量命名收敛 | 测试契约名 QUERY_BLOCK_RESULT_LIMIT 治理（query-block.test.ts L49 import + L184 toBe(10) 钉死 + test-plan §5 iter-3 行同源命名）；system-design §3.2 提案名 QUERY_BLOCK_MAX_RESULTS 归并不另立别名——语义同一 C-5 cap 10，D-1「机械改址语义零改动」族；模块头注登记 |
| ② | QueryBlockResult += total 字段 | 测试契约四字段（status/errorKind/hits/truncated）原样只增；依据 = system-design §3.4「头部计数 = 总命中数 N（架构师细化）」+ §3.3 cap 尾行「共 N 条」需数据面供给（runQueryBlock 知 cap 前计数——组件二次计算违反数据面单源纪律）；测试形状锁零涉入（result 无 Object.keys 锁——11 例逐行核验） |
| ③ | errorKind += 'empty' 变体 | 空表达式（trim 后空）错误态——test-plan §7.2 待定项 1（「全命中 vs 错误态」）按 system-design §3.5「空表达式 → 错误态块：查询条件不完整：请提供搜索表达式」收敛（非全命中）；测试逐案单标志面零碰撞（'empty' 不在测试本地四枚 union 内——运行时无冲突） |
| ④ | extractQueryBlocks vs 否决登记 extractQueryBlockQueries | system-design §3.2 明确否决 extractQueryBlockQueries（零消费者源文本预扫描 = 过度工程）——该否决名未建件（否决理由登记尊重）；extractQueryBlocks = 测试契约面（test-plan §5 iter-3 行显式命名 + C87-① 围栏识别/lineIndex/orderIndex/内容原样断言载体）——不同名不同物，测试先写契约治理 |
| ⑤ | 头部计数口径 | DESIGN §3.2「计数 = 实际返回数，cap 时见 §3.3」vs system-design §3.4「头部计数 = 总命中数 N（架构师细化——头部显示 N，cap 尾行显示仅显示前 10 条；N 与 10 的关系对用户透明）」——system-design 收敛（架构师细化显式声明；诚实披露口径两全：头部 N + 尾行共 N 透明） |
| ⑥ | 空态文案 | DESIGN §3.4「没有匹配的笔记」vs system-design §3.5「无匹配结果」——DESIGN 收敛（测试头注 L171「没有匹配的笔记」轻文本数据面同源；UI 文案按设计文档字句 P0 门禁纪律） |
| ⑦ | 脚注披露色 | DESIGN §3.2「组头弱化同族」（text-faint 族）+「C83 属性分区脚注披露同族先例」+「micro 弱化墨色噪音可控」vs system-design §3.6「微行 text-dim」——text-faint micro 收敛（DESIGN 三源一致；弱披露语义优先；与块头 text-faint 同族系设计意图「组头弱化同族」显式）；时间微行 text-dim = DESIGN §3.2 显式（非偏差面——照单落地） |
| ⑧ | 计算触发口径 | 设计未钉面（test-plan §7.1 rig/e2e 缺口族）——收敛：计算触发 = input 变化（挂载/围栏内容变化；SearchBar「计算即执行」同款哲学）；行标题经 useApp notes 反应式解析（笔记改名实时跟随——计算面零 IPC 重发）；解释性裁定登记 |
| ⑨ | 行字号/时间格式/徽标文案 | 行字号 = font-size-body 档（DESIGN「行高密度语汇」compact 档收敛——设计未钉面）；时间微行 = ItemList list-item-time 词族（UTC ISO 前缀分钟精度 slice(0,16).replace('T',' ')——行级词族先例；database-view 本地截断形系表格列词族非行词族）；徽标文案 = TYPE_LABEL 中文标签（ItemList L358/420/489 行级徽标先例同语汇——模块私有 const 本地定义先例纪律：跨组件 import 成环防御） |
| ⑩ | IPC 失败块级弱文本 | 「查询执行失败」最小诚实文案（设计未钉字句——「发生了什么 + 怎么修」公式之「怎么修」经状态栏 run() 口径 err.message 中文信封承载；DESIGN §3.4 ②③ 双通道分工） |
| ⑪ | global.css P0 扫描命中甄别 | 6 处命中全为既有存量（L484 U+25BE 注释/L2422 同行 U+25BE+U+2023 注释双码位/L2439 U+2023 注释/L2441 content ' ‣' 代码/L2986 U+25BE 注释）——iter-2 §3.3⑫「5 处」为行口径（本扫描命中口径 6 枚，L2422 双码位）同源存量确认；全部位于 C87 分区（文末追加段）之前零触碰；icon-governance walk 扫描域 /\.(tsx\|ts\|jsx)$/ 不含 .css（域外 advisory 族——iter-2 同族登记）；本迭代 C87 分区零字形（含注释面） |
| ⑫ | 新建件尾行换行符 | 仓库 TS/TSX 存量惯例 = 无尾换行符（search-syntax/wiki-refs/wiki-links/SearchBar/CalendarView/database-view/DatabaseView/calendar-view/query-block.test 全量实测 same）——新建件 query-block.ts/QueryBlock.tsx 惯例一致；global.css 有尾换行 = 原文件尾结构 Edit 追加保留；行数登记 split(/\r?\n/) 口径注明尾态（防台账漂移——iter-1g §3 store.ts CRLF 口径先例同族） |

## 4. 遗留预期红清单（批 2 后续迭代责任——保留不动零弱化）

- block-anchor 14 红（iter-4 C86 面——wiki-links/wiki-refs 块锚扩展未建；落位分歧 spec §5 wiki-refs vs DESIGN §4.1 wiki-links 施工前裁定在案 D-1）+ typecheck 5。
- template-slash 11 红（iter-5 C108 面——templates.ts 斜杠扩展未建；template.insert 动作未登记——本迭代 commands.ts 零触碰零误绿实证：bulk-pdf-plan 38 计数案绿自证）+ typecheck 9。
- commands.ts 头注批 2 增量行：批 2 三行体例已落两行（view.calendar iter-1/view.database iter-2）；template.insert 行归 iter-5。
- query-block 收集失败 11 例 + typecheck 7——**本轮已收敛**（11/11 绿 + 7 条消解；台账 2022/1997/25 + 14 命中）。
- C87 rig/e2e 人工走查面（test-plan §7.1）：索引路径编排异步加载态视觉/查询块与正文视觉区分 squint test/cap 弱文本/错误态/960px 阅读列/键盘全路径实测——归 Phase 4 rig（spec §12）。

## 5. P0 自检结果（实跑——六模式 × 4 改动文件，node 脚本当轮落 os.tmpdir 不入仓；口径 = b2-iter-2 §5 / iter-1g §5 先例：raw 含注释面不剥离加严 + global.css 模式④按 token 分区结束标记后正文）

| 模式 | 结果 |
|---|---|
| ① emoji 主正则（P01_RE 全区 /gu 码位——icon-governance 同口径）+ 扩展区 7 码位（U+2023/2191/2193/23E9/23EA/25B8/25BE） | 施工面 TS/TSX 3 文件**零命中**；global.css 命中 6 处全为既有存量（§3-⑪ 甄别——C87 分区零字形含注释面；新增注释零字形字面量 U+ 记法纪律兑现——「·」U+00B7/「—」U+2014/「…」U+2026/「≠」U+2260/「→」U+2192 均文案标点非 P01 主正则区/扩展区码位面） |
| ② 紫粉渐变（六 hex + iter-1g 扩展集 c084fc/e879f9/fb7185/f0abfc/9333ea/db2777 + from-purple/to-pink/via-* 类名） | 4 文件**零命中**（CSS 新增分区全 var 零 hex 字面量含注释面；tokens.test ① 13/13 绿自证） |
| ③ bounce 缓动（cubic-bezier 控制点越界 [0,1] + bounce/elastic 关键字） | **零命中**——本轮施工面无 debounce 子串误报族（iter-1/iter-2 先例零复发；新增 CSS 零 animation/零 transition 声明——全局 button transition 规则自动覆盖零新动效） |
| ④ 硬编码颜色走 token | TS/TSX 零色值字面量；global.css token 分区结束标记后正文（含 C84/C85/C87 分区）零 hex 零 rgba（node 扫描实测——C87 分区全 var 引用；结构字面量仅 1em 块距 + 1px 发丝 border 豁免族） |
| ⑤ Lorem / Welcome to Our App / Sign up today | 4 文件**零命中**（UI 文案全按设计文档字句：查询结果 · N 篇/正在检索…/没有匹配的笔记/查询条件不完整：请提供搜索表达式/查询条件不完整：{prefix} 需要值/查询执行失败/仅显示前 10 条结果（共 N 条）/查询块在本地实时渲染；思源侧此标记以纯文本显示/图文·链接·视频·音乐） |
| ⑥ 块注释 glob 字面量（**/ 形态；JSDoc 定界符剥离后判定） | 4 文件**零命中** |

## 6. 禁触合规声明

- **query-block.test.ts 本体：零改动**（11 例断言原文不动——转绿靠实现；反作弊门五项全守：零删 import/零删测试/零弱化断言/零加 any/零 skip/零 it.only——该测试文件整体零编辑，it( 11/expect( 45/describe 4 磁盘实测与写前一致）。
- block-anchor.test/template-slash.test 及其目标模块（wiki-links/wiki-refs 块锚扩展/templates.ts 斜杠面）：**零触碰**（iter-4/iter-5 施工面；wiki-links 48/wiki-refs 15 绿自证）。
- icon-paths 四文件/Icon.tsx/icon-governance.test：**零触碰**（零新增图标名零使用——DESIGN §3.5 密度纪律；登记册 20/20 机械守纪面）。
- shared/ipc.ts/preload/index.ts/main/ipc-handlers.ts：**零触碰**（零新增 IPC 频道——83 不变；推送频道 7 枚不变；search:query 复用；ipc-contract 59 绿自证）。
- shared/constants.ts/shared/types.ts/shared/search-syntax.ts/shared/wiki-refs.ts/shared/wiki-links.ts：**零触碰**（INDEX_FILE_VERSION 不动；VALID_NOTE_TYPES/NoteType/SearchHit/Note 全既有复用；search-syntax 62 绿自证——matchesSyntax/buildOperatorHits/parseSearchSyntax 单源消费零改动；FENCE_RE 先例面只读引用口径）。
- renderer/lib/commands.ts/shortcut-table.ts/store.ts：**零触碰**（C87 零新增命令动作——bulk-pdf-plan 38 不变；store 零触碰——查询块状态 = 组件本地瞬态，ADR-003 carve-out 触发条件未 met，§8 登记）。
- core/main 层（siyuan-convert/同步引擎/FrontmatterCodec/NoteService/PrefsService/vault-watcher/summary 侧车）：**零触碰**（siyuan 族 192 绿自证——围栏字节透传纪律；.kbmeta/summaries 侧车红线承接零新侧车；noteFingerprint 零影响——query 围栏不入指纹 body 归一语义零变化；front-matter 新键禁止）。
- 真实库 E:\tool\zsk\data：**零触碰**（测试只用夹具；不启动应用、不跑 rig——rig 属 Phase 4）。
- package.json/CHANGELOG.md：**零触碰**（不打包不升版——Phase 4 事项；9 运行时依赖红线零新增；v0.17.0 保持）。
- global.css：仅文末 append-only C87 分区（既有规则零改动——tokens.test 13/13 + history-panel .diff-* 钉 + item-list-search .search-trunc-hint 钉 + video-task-indicator .status-video-task 钉全绿自证）。
- git：**零操作**（全程未执行任何 git 命令——快照 = 回滚锚点）。
- deliverables 文档：只读（本目录快照 4 文件 + 本笔记为唯一新增产物）。
- 测试文件：**零编辑**（本轮无受控更新——§8 登记三项触发条件未 met 论证）。

## 7. 提交信息草稿（Phase 4 汇总用——本迭代零 git 操作）

```
feat(renderer,shared): 批2-iter3 C87 文内查询块——query 围栏语法载体 + 两路编排渲染

- shared/query-block.ts：extractQueryBlocks（FENCE_RE 状态机第三副本——内容原样/lineIndex/orderIndex）+ runQueryBlock（buildOperatorHits 同源零重实现 + cap 内化 LIMIT=10 C-5）+ parseQueryBlockInput/isQueryBlockLang/buildQueryBlockTruncationNotice 设计侧 API（错误态分类/词法判定/截断披露单源）
- renderer/components/QueryBlock.tsx：两路编排组件（路 A textTokens → kb.search + filterHitsBySyntax 异步加载态/路 B 纯操作符同步直出）+ 五态渲染（块头计数 N/空态轻文本/错误 form-hint-error/cap 尾行/脚注披露每块一行）+ 结果行 button 语义（aria-label=标题 selectNote 只读跳转）+ queryBlockInputFromPre 词法判定单源
- ViewerEditor：components.pre 拦截（query 词法族 → QueryBlock 替换渲染；非 query 回落既有 pre 零回归；零新 remark 插件零新 IPC）
- global.css：C87 分区 append-only（容器 bg-alt+hairline/radius-sm/组头弱化四 token/行 hover bg-hover/全 var 引用）
- 台账：2022 收集/1997 过/25 败（RED 区 block-anchor 14 + template-slash 11 一位不动；收集失败 0 套件——query-block 11 例全转绿）；typecheck 14（query-block 7 条随建件消解）；P0 六模式施工面零命中
```

## 8. 受控更新登记（任务书 §四授权面——本轮零受控；三项授权条件未 met 论证）

### 8.1 bulk-pdf-plan 登记条目（任务书 §四.1）：未触发

C87 零新增命令面板动作（设计文档零 view.*/query.* 动作条款——test-plan §5 iter-3 行施工域 = shared 建件 + QueryBlock 组件渲染编排，无 commands.ts 面）；计数 38 维持（bulk-pdf-plan.test 7/7 绿自证——零触碰）。触发条件「如设计需查询/命令面入口」未 met。

### 8.2 store 函数面（任务书 §四.2 ADR-003 carve-out）：未触发

设计文档未要求查询块状态入 store——system-design §3.4「查询块为只读展示面：零写操作、零持久化（块内容 = 笔记正文一部分，保存走既有草稿/提交链路）」+ 状态五态全部组件本地（uiux 判定表「组件本地 state」档——C83 attrsOpen/C88 relatedOpen 先例同款）；行解析消费 = useApp((s) => s.notes) 既有只读订阅 + store.getSnapshot().notes 计算时点快照（SearchBar 先例）——共享状态面/动作层零增项。carve-out 条款适用前提（设计文档要求 store 新增查询块状态）未 met，零触碰即合规最优解。

### 8.3 图标（任务书 §四.3）：未触发

零新增名零使用——DESIGN §3.5「Icon 零使用（块头为文本组头——密度纪律；查询块零图标登记）」verbatim；既有 29 注册名零复用需求（无图标界面元素）；icon-governance 登记册/名单/扫描区零触碰（20/20 绿机械守纪面）。登记义务未触发。

### 8.4 注释面纪律（任务书 §四.4）：兑现

全部新增注释零字形字面量（U+ 记法纪律——§5-① 码位甄别面）；TS7006/TS6196 类派生错误零新增（施工面 typecheck 零错误——iter-5 `: Omit<…>` 单行标注/iter-4 `as RelatedStrength` cast 先例族本轮无适用面：组件面零错误类型传播——路 A async IIFE 全注解、flattenCodeText/queryBlockInputFromPre 参数显式 ReactNode/unknown 收窄）。

## 9. 教训沉淀

1. **QA 先写测试契约 vs 设计文档 API 提案面冲突的最小风险解（本轮零停线收敛的关键）**：query-block.test.ts import 面（extractQueryBlocks/runQueryBlock/QUERY_BLOCK_RESULT_LIMIT）与 system-design §3.2 提案面（QUERY_BLOCK_LANG/QUERY_BLOCK_MAX_RESULTS/isQueryBlockLang/parseQueryBlockInput/buildQueryBlockTruncationNotice）不同名不同构——解法 = 测试契约 + test-plan §5 iter 行为绑定验收面（任务书零改动红线），设计侧 API 按 verbatim 签名并行落地（QueryBlock 组件真实消费——非过度工程），命名/字段收敛逐条 §3 登记（D-1 机械改址族）。禁二选一硬裁：超集面双文档各自闭合，偏差透明可审计。
2. **红相位掩盖族核验的「一次全绿」也是收敛形态**：iter-2 两枚潜伏缺陷（L122/L200）系「建件后显形红」；本轮 11 例建件后一次全绿 = 停线条款（下游被掩盖断言解封即绿）的自然满足形态——核验动作不可省（实测非推定），但零显形时登记「第六枚未出现」而非沉默（§11）。
3. **FENCE_RE 状态机第三副本的两层正交结构**：查询块态（queryOpen/content/queryStartLine/queryInfo）与围栏态（fenceChar/fenceLen/fenceCloseRe）分离——非 query 围栏（js/无 info/queryx）照常进入围栏态跳过内容行（普通代码块零误吞）但不产出标记；未闭合查询块至文档尾落定（族自然语义）；闭围栏同字符长度 ≥ 开围栏口径逐字沿 wiki-refs L114/wiki-links L171 先例。测试四案（单块/非 query 混杂/~~~ 变体/多块行号）全数命中零返工。
4. **react-markdown v9 pre 拦截落地三要点**：①Components['pre'] props.children = code 元素 ReactElement（非文本——className/children 经 props 取）；②'language-' 前缀剥离后 isQueryBlockLang 首段判定（多词 info 'query foo' 天然兼容——首段语义）；③非 query 回落 <pre>{children}</pre> 与默认渲染等价（rehypeCodeTables 产物 properties 空对象实证——pre 无属性注入面；heading 锚点插件只施 h1-h6）。media-player.test ViewerEditor 四案守护面改前全盘点零碰撞（iter-2 教训 2 正向执行）。
5. **useLayoutEffect 同步直出 + cancelled 竞态防御组合**：路 B setResult 在 paint 前完成（DESIGN「同步路径零加载态直出」零首帧闪烁兑现）；路 A async IIFE + input 变化 cleanup cancelled 标志（siyuanGetAssociations ViewerEditor L106-122 先例同款）；loading/setLoading 与 failureText/result 三态正交（预检失败支 setLoading(false) 防陈旧加载态残留）。

## 10. Cognee 记录

- **recall（动工前检索）**：query="C87 查询块 批2 query block"，dataset=project-LocalKnowledgeBase，top_k=5 → **命中 5 条**（直接命中：批 2 iter-2 终态台账 2011/1986/25 + typecheck 21 分布 + RED 区谱系——本迭代步骤 0 基线核验对照源；批 2 测试先写红相位登记（query-block 11 例收集失败侧 + C87 语法载体预裁定）；iter-1 QA 夹具修正案 5；批 1 收官门禁台账守恒法——十迭代批次施工模式邻接数据集弱相关 2 条）。
- **remember（任务后沉淀）**：dataset=project-LocalKnowledgeBase → **data_id=3bcaa0b8-6fe0-4ff5-804d-744ac1fd4e71**（pipeline_run cd9ed159-a538-422d-87d0-f6e0ff8a8fba PipelineRunCompleted；cognify 38462501-cbe4-4265-a96a-bf007cd0ccd3 PipelineRunCompleted——建索引完成）。内容按模板：日期/任务类型/涉及项目/关键结论（建件四件套 + 台账终态 + 红相位掩盖族第六枚未现 + API 命名收敛 + 零受控）/踩坑记录三枚（P0 命中口径甄别/尾行换行符惯例/设计双源冲突四处收敛——现象→根因→方案）/可复用经验五枚/相关命令。

## 11. 停线裁决登记——本轮零停线（红相位掩盖族预警项核验通过记录；§0-§10 登记面完整）

- **预警项**（任务书 §三点名）：query-block 11 例系 QA 测试先写、因模块未建（TS2307 收集失败）从未真正执行——iter-2 刚收敛两枚此类潜伏缺陷（database-view L122 变量作用域笔误/L200 插入序笔误 = 掩盖族第四/五枚）。若建件后暴露测试自身矛盾/不可满足断言/下游被掩盖断言新失败 → 停线上报（附最小受控修正建议案），禁盲迭代/禁单方面弱化/禁改测试本体。
- **核验结果（当轮实跑）**：建件后定向首跑 **11/11 一次全绿**（449ms）——零测试自身矛盾显形、零不可满足断言、零下游被掩盖断言新失败（终态全量收集复验 11/11 二次确认）。**红相位掩盖族第六枚未出现**；停线条款（先例 = iter-2 裁决闭环链）无需启动，零受控测试修正。
- **iter-2 教训 1 之预防性执行**（建件转绿前断言可满足性数学推演）：本轮建件前已对 11 例做桌面推演——夹具 updatedAt 倒序算术（n3 12-23 > n1 12-22 > n2 12-21 > n4 12-20 与 buildOperatorHits 显式倒序钉死面一致）/tag 大小写敏感精确（meta.tags.includes）/phrase 不敏感子串（matchesSyntax lowerBody）/-排除合取否定/task-todo extractTodos 联动/cap 12→10 界值（> 才截断）/空值标记 ×6 归并（type:bogus → emptyType 既有口径）/oracle 等价（buildOperatorHits 同源）——推演与实测全绿互证，夹具算术披露（测试头注 L30-41）零矛盾。
- 登记口径：本节为「零停线」收敛形态登记（非沉默——核验动作与证据在案）；批 2 全序受控点计数维持 iter-1g 第五 + iter-2 第三/四 = 七枚，本轮零增。