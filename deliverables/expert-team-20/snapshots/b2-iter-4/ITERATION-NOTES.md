# 批 2 迭代 4 快照笔记 — C86 块级引用与嵌入（parseBlockAnchor 单源 + 三态分流 + splitBodyForEmbed/BlockEmbed 渲染消费面）

- 项目：LocalKnowledgeBase（E:\workspace\商城\knowledge-base）— expert-team-20 批 2（v0.18.0）施工序迭代 4/6
- 角色：iter-4 施工代理（代码/测试/笔记亲手写；编排者只协调与门禁）｜ 日期：2026-12-24
- 范围纪律：本迭代只做 C86（[[note#anchor]] 自定语法——OQ3 代理裁定 + system-design §4.2 落位裁定承接：parseBlockAnchor 单源 = shared/wiki-refs.ts + wiki-links 消费）；iter-5（template-slash C108）测试文件与其目标模块零触；零新增 IPC 频道（83 不变）/preload 零改动/零新增依赖（package.json 零触）/不打包不升版（CHANGELOG/version 零触）/front-matter 新键禁止/noteFingerprint 零影响/INDEX_FILE_VERSION 不动/headings.ts 零触（§3-① 登记）/侧车红线承接；真实库 E:\tool\zsk\data 零触达（测试只用夹具；不启动应用不跑 rig）；git 零操作（快照 = 回滚锚点）。
- 依据：spec §9 C86 EARS 三条款（行 195）+ spec §5「shared/wiki-refs.ts 扩展块锚」落位 + batch2/DESIGN.md §4.1-§4.9 + 附录 C-6·C-9·C-10 + batch2/system-design.md §4.1-§4.8/§7.2 类型面变更表/§9 红线复核 + batch2/test-plan.md §5（iter-4 行 = 受控更新唯一授权清单）/§7.1-§7.2/§8 D-1·D-6 + docs/decisions/OPEN-DECISIONS.md OQ3（代理裁定·待用户复核）+ snapshots/b2-iter-3 §11（零停线核验 + 建件前桌面推演纪律）/b2-iter-2 §11（停线裁决闭环链）/b2-iter-1g（注释面 U+ 记法纪律）。
- 回滚锚点：git 零操作纪律——本快照目录（6 文件 UTF8 行数 + SHA256 钉死，源==快照 6/6 MATCH 自检 + Get-FileHash 双通道互证同值）为唯一回滚锚点。
- 停线事项：**本轮零停线**——block-anchor 14 例（红相位已执行面）建件后定向首跑一次全绿（红相位掩盖族第六枚未出现）；设计双源冲突全部按先例族在授权内收敛（§3 十三项登记）；基线实跑 = 任务书现态精确一致（§0）。

## 0. 终态对账（任务书 §三预期 vs 实测逐项——2026-12-24 当轮实跑，非记忆值；套件例数写前磁盘实测 it( 计数）

| 项 | 任务书预期 | 实测 | 对账 |
|---|---|---|---|
| 步骤 0 基线 | 2022 收集/1997 过/25 败 + typecheck 14 | 108 文件/2022/1997/25；RED 区 block-anchor 14（16 收集，2 绿守护）+ template-slash 11（14 收集，3 绿守护）；收集失败 0 套件；typecheck 14（码谱总量 TS2305×5 + TS7006×9——分文件归属：template-slash TS2305×3+TS7006×6 / block-anchor TS2305×2+TS7006×3，§3-⑪ 口径登记）——开跑前亲跑确认（vitest-b2i4-baseline.json），基线相符未触发停线 | ✓ |
| vitest 收集 | 2022 | **2022**（assertionResults 合计实测 = numTotalTests 双通道） | ✓ |
| 通过 | 2011 | **2011**（1997+14——block-anchor 14 红转绿） | ✓ |
| 失败 | 11 | **11**（template-slash 唯余——一位不动，JSON 逐套件实测） | ✓ |
| 收集失败套件 | 0 | **0 套件**（108 文件全入集——zero-collect 清单空；template-slash status=failed 系测试失败面非收集失败） | ✓ |
| block-anchor.test | 14 例全转绿（2 绿守护保持） | **16/16 全绿**（建件后定向首跑即全绿 458ms——红相位掩盖族第六枚未出现，§11；终态全量收集复验 16/16；it( 磁盘实测 16/expect( 56/describe( 4 与写前一致——本体零改动） | ✓ |
| typecheck | 9（template-slash 唯余） | **9**（template-slash TS2305×3+TS7006×6——block-anchor 5 条随建件消解：TS2305×2 导出建件 + TS7006×3 类型推断自然清除；施工面 6 文件零错误零 TS7006——D-6 纪律达成） | ✓ |
| 受保护绿面 | 全绿 | **全绿**（JSON 逐套件实测：siyuan 族 192=client 23+convert 43+engine 48+planner 67+store 11/note-service 30/wiki-links 48/wiki-refs 15/database-view 14/calendar-view 12/query-block 11/preview-text 21/shortcuts 131/contract-guards 10/ipc-contract 59/icon-governance 20/media-player 10/bulk-pdf-plan 7/history-service 24/draft-guard 8/tokens 13/item-list 族 4+4/bulk-action-bar 7/prefs-service 65/prefs-view-state 8/history-panel 7/search-syntax 62） | ✓ |
| 邻接绿面 | 零扰动 | headings 34/34（lineIndex 零改动自证）/related-notes 20/20/mcp-tools 56/56（ParsedLink.anchor 条件增键序列化零变化自证）/url-sanitize 30/30（前缀级白名单 §9-8 核验项零触碰闭合）/summary 24/24 | ✓ |
| 受控更新 | 唯一清单授权制 | **零受控**（bulk-pdf-plan 38 不变——C86 零新增命令动作；store 零触碰；图标零新增名零使用；测试文件零编辑——QA import 零改址 §8.5；headings.test 零触 §3-①） | ✓ |
| 图标 | 复用既有 29 名/新名登记 | **零新增名零使用**（DESIGN §4.5「Icon 零使用——容器与弱化态全文本形态，密度纪律」verbatim；icon-governance 登记册零触碰 20/20 绿机械守纪面） | ✓ |
| P0 六模式 | 自检零命中 | 施工面 TS/TSX 5 文件全 CLEAN；global.css 命中 5 行 6 枚全为既有存量（L484/2422 同行双码位/2439/2441/2986——iter-3 §3-⑪ 同源登记互证；C86 分区 L4375-4440 零字形零 hex 零 rgba 含注释面） | ✓ |
| 快照 | 全部改动/新增 src 文件镜像 + 笔记 | 6 文件（src/ 相对路径镜像）+ 本笔记；SHA 自检 6/6 MATCH + Get-FileHash 双通道互证同值 | ✓ |
| 零新增 IPC/preload | 83 不变、preload 零改动 | ipc.ts/preload/main/ipc-handlers 零触碰（C86 零 IPC——system-design §7.3 表「纯渲染层 + shared 纯函数」口径；态③ 创建走既有 createNoteFromUnresolved → note:create 动作链；ipc-contract 59 绿自证） | ✓ |
| 零新增依赖 | 9 运行时依赖红线 | package.json 零触碰（零 npm 安装；react-markdown components 层 + 既有插件管线——spec §4 零新 remark 插件纪律） | ✓ |
| 不打包不升版 | CHANGELOG/package.json version 零触 | 零触碰（Phase 4 事项——C-6 层② 文档级披露同归 Phase 4，§3-⑥ 登记） | ✓ |

## 1. 文件清单（6 = 新增 2 + 修改 4；行数 = split(/\r?\n/) 口径（iter-2/iter-3 同口径）；SHA256 前 16 位 = node crypto 与 Get-FileHash 互证同值；尾态：TS/TSX 无尾换行符 = 仓库存量惯例（wiki-refs/wiki-links/ViewerEditor/QueryBlock 全量 same；新建件 block-embed.ts/BlockEmbed.tsx 惯例一致），global.css 有尾换行 = 原文件尾结构 Edit 保留）

| # | 相对路径 | 类型 | UTF8 行 | SHA256(前16) | 变更要点 |
|---|---|---|---|---|---|
| 1 | src/shared/wiki-refs.ts | 修改 | 243（+48） | 8e9a22cb8e224b78 | C86 受控扩展（§4.2 落位裁定——spec §5「wiki-refs 扩展块锚」honored）：parseBlockAnchor 单源导出 + ParsedBlockAnchor 接口（'#' 首段 split + 两段 trim；'|'/空段组合 → null 字面量退化信号；无 '#' = 纯标题段——scanLine 零回归口径）；scanLine titlePart 判定改经 parseBlockAnchor（[[旧#锚]] 计入引用——命中携 anchor 数据面；别名首 '| ' 前段拆分先于 '#' 判定——UNCLEAR-2 丢弃口径不变）；rewriteWikiTitleRefs 锚段就地保留（[[新#锚]] 整串替换——桌面推演捕获拼接序 bug 后修正，§9-1）；计数面 countWikiTitleRefs/scanWikiTitleRefs 同口径自动；头注 C86 段（同层互引零循环方向登记） |
| 2 | src/shared/wiki-links.ts | 修改 | 590（+219） | 2dd3d43f00cdfa37 | parseBlockAnchor import（wiki-links→wiki-refs 同层互引——§4.2 许可方向）；BlockAnchorRef/BlockAnchorState/BlockAnchorResolution 类型（测试契约面 verbatim）；extractBlockAnchors（复用 extractBodyLinks 排除口径逐字——围栏/行内代码/![[/别名零词法副本新增；含 '#' 前置过滤 = 笔记级双链域边界；orderIndex 块锚域独立重编号）；extractHeadingLines 私有行位扫描器（extractHeadings 口径镜像——围栏感知 + ATX 收尾 # 剥离 + Setext 段落回溯；ATX=标题行/Setext=段落起始行 §4.4 语义；逐模块同口径副本先例族第六枚）；resolveBlockAnchor（三态分流 + 片段标准节语义「锚标题起至下一同级或更高级标题前」+ 同名歧义首个匹配 OQ1 同口径 + depthLimited=片段内 extractBlockAnchors 词法判定；歧义标题 missing-note 路由 §3-⑧ 登记）；computeLinkGraph wiki 分支经 parseBlockAnchor（块引用参与建图——C88 相关面收益；ParsedLink.anchor 条件增键——undefined 不设键序列化零变化）；transformLine '#' 分支三态合成（可解析+可定址 → kbnote://enc(id)#anchor=enc(anchor)；标题不可解析非歧义 → kbunresolved 标题段显示原始整串；歧义/字面量退化 → 原样）；头注 C86 段（思源字节透传/§4.6 同步红线） |
| 3 | src/renderer/lib/block-embed.ts | 新增 | 148 | cc1cc9effcbf2a2e | splitBodyForEmbed（system-design §4.3 数据流入口）：独立行标记判定（column-0 零缩进 + 整行仅一个 [[...#...]] + 尾随空白容忍；行首缩进/列表延续/行中 → 行内形态 text 段）+ FENCE_RE 状态机先剥围栏内文本 + 升 embed 段四条件（parse 成功/标题可解析非歧义/noteId 命中/态① embed）+ 单标记 try/catch 块级隔离（异常回落行内形态——DESIGN §4.4 错误态不崩溃）+ text 段连续行合并；BodySegment 类型族（BlockEmbedSegment 六字段/BodyTextSegment）；头注词法纪律四点（含行内代码与独立行形态互斥理由登记——反引号起讫破坏锚定天然排除） |
| 4 | src/renderer/components/BlockEmbed.tsx | 新增 | 120 | 3aa2fc588be4debb | 嵌入容器组件（态① 渲染面）：容器 div role=region aria-label=「嵌入块：{笔记标题}」（DESIGN §4.6 a11y）+ title C-6 层① 披露「块锚嵌入 · 思源侧以纯文本显示」（悬停零视觉噪音）；容器头 = button 语义「引自：{标题}」（Enter/Space 原生；点击 openNoteAndLocate(noteId, anchorText) C48 复用——§3-⑤ 双源收敛登记）；片段 = transformWikiLinks(fragment, graph) + ReactMarkdown 同管线（remarkGfm + rehypeRaw/codeTables/headingAnchors + kbSafeUrlTransform——urlTransform 白名单零改动；a/img override 复用 = bodyComponents props 注入——嵌套链接可点含 hover 预览全保真）+ pre 普通回落（片段内零 QueryBlock 递归——深度 1 纪律对称面 §3-⑦）；useMemo try/catch 块级隔离；空节判定（首个非空行后全空白 → 「（本节暂无内容）」text-faint micro 弱文本 §3-⑨ 口径）；Icon 零使用；头注五态/C-6 三层/同步红线全登记 |
| 5 | src/renderer/components/ViewerEditor.tsx | 修改 | 944（+110） | 2ff90c0ba361c8c1 | ①头注批 2 增量行 +3（C86 条目——iter-1/2/3 惯例同族）；②imports +5（Components 类型/openNoteAndLocate/resolveBlockAnchor/splitBodyForEmbed/BlockEmbed）；③renderedBody → segments useMemo（splitBodyForEmbed(body, graph, notes)——依赖 [body, graph, notes]）；④renderBlockAnchorLink（a 组件 '#' 分支专用：idPart/queryPart split + decode + resolveBlockAnchor 共享单源态判定——态① 全文可点 span（wiki-link 类 + hover 预览同族 + openNoteAndLocate）/态② 双段（标题段可点内链 + 锚段 wiki-link-unresolved 弱化 span「未找到锚点「X」，点击打开笔记」——点击跳笔记零定位 C-10）/解码失败/陈旧 id/结构异常/missing-note → null 回落既有路径字面降级）；⑤bodyComponents 命名常量提取（img/a/pre 三分支 verbatim 移置——media-player 源码断言四案面 MediaPlayer JSX/import 行逐字在位 10/10 绿自证；a 组件 KBNOTE 分支增 '#' 前置拦截；KBUNRESOLVED 分支 C86 态③ 注释增量两行）；⑥JSX article 段序 map（text 段 ReactMarkdown components={bodyComponents} + transformWikiLinks(segment.text, graph)；embed 段 BlockEmbed 注入）——折叠重放/大纲/hover/命中预览 effect 面零触碰（DOM 结构 article 根不变） |
| 6 | src/renderer/styles/global.css | 修改 | 4440（+66） | 02669f75bf5ca966 | 文末 C86 分区 append-only（既有规则零改动——tokens.test 13/13 + history-panel .diff-* 钉 + item-list-search .search-trunc-hint 钉 + video-task-indicator .status-video-task 钉全绿自证；C87 分区零触碰）：容器 .block-embed（margin 1em 0 = .query-block 同节奏词族 + padding space-md + background --bg 阅读列同级 surface + 1px border hairline + radius-sm——「内容引用」语义区别于查询块 bg-alt §4.2）/hover = border-strong（零 accent 零新动效声明）/容器头 .block-embed-header（button UA 复位 palette-row/.query-block-row 先例词族 + 组头弱化四 token micro/600/text-faint/0.08em + ellipsis + min-width:0 §4.8）/片段区 .block-embed-fragment（min-width:0——长代码/表格走 markdown-body 既有承载）/空节 .block-embed-empty（text-faint micro 轻文本同族）；全 var 引用零 hex 零 rgba（含注释面）；弱化态零新类（.wiki-link/.wiki-link-unresolved 既有配方复用）；暗色分区零改动（token 自动适配 §4.7）；尾换行保留 |

## 2. 测试与 typecheck 实测计数（当轮实跑——全量 JSON：C:\Users\87110\AppData\Local\Temp\expert-team20-gate\vitest-b2i4.json；基线 JSON：vitest-b2i4-baseline.json）

- 全量 vitest（终态）：**108 文件 / 收集 2022 / 通过 2011 / 失败 11**；失败谱系 = template-slash 11（iter-5 面唯余——一位不动）；**收集失败 0 套件**（108 文件 assertionResults 合计 2022 = numTotalTests 双通道一致）。
- block-anchor.test 定向（建件后首跑）：**16/16 全绿**（Duration 458ms）；终态全量复验 16/16 二次确认。绿面 16 枚 = C86-① 解析 6 案（命中分段/围栏排除/行内代码排除/![[ 排除/同文多标记/别名零提取）+ 片段范围 5 案（标准节语义/至文档尾两形态/Setext 锚/同名歧义首匹配/深度 1）+ 三态分流 3 案（embed/missing-anchor/missing-note）+ 思源退化绿守护 2 案（toSiyuanMarkdown 字节原样 + transformWikiLinks 笔记级零污染——当前即绿激活保持）。
- 受保护绿面（JSON 逐套件）：siyuan 族 192/192（client 23+convert 43+engine 48+planner 67+store 11）、note-service 30/30、wiki-links 48/48、wiki-refs 15/15、database-view 14/14、calendar-view 12/12、query-block 11/11、preview-text 21/21、shortcuts 131/131、batch1-contract-guards 10/10、ipc-contract 59/59、icon-governance 20/20、media-player 10/10、bulk-pdf-plan 7/7（38 计数案绿——零新增命令动作）、history-service 24/24、draft-guard 8/8、tokens 13/13、item-list-lock-badge 4/4、item-list-search 4/4、bulk-action-bar 7/7、prefs-service 65/65、prefs-view-state 8/8、history-panel 7/7、search-syntax 62/62。
- 邻接绿面：headings 34/34（lineIndex 零改动自证）、related-notes 20/20、mcp-tools 56/56（buildLinkGraph 同源聚合等价断言面零碰撞——锚条件增键零涉入）、url-sanitize 30/30（kbnote:// 前缀白名单往返解码断言面零触碰）、summary 24/24。
- typecheck（npm run typecheck = tsc --noEmit -p tsconfig.json）：**9 错误**（基线 14 → 9，-5 = block-anchor 5 条随建件自然消解——TS2305×2 导出建件 + TS7006×3 错误类型传播派生全清，D-6 纪律兑现）；分布 = template-slash 9（TS2305×3 + TS7006×6——iter-5 预期红）；**施工面（6 文件）零错误零 TS7006**；未以删 import/删测试/加 any/tsconfig 弱化/skip/it.only 消除噪声（反作弊门守纪）。
- 桌面推演（建件前——iter-3 §11 教训承接）：独立脚本镜像实现方案跑 14 例测试夹具 + wiki-refs/wiki-links 受保护回归夹具 + '#' 合成推演 = **68 检查项全过**（含 1 枚实现方案 bug 建件前捕获——§9-1）；推演与建件后实测互证一致。

## 3. 偏差登记（诚实披露全量——本轮零停线零 blocking；设计双源冲突收敛 + 实现口径收敛 + 硬约束不落地项十三枚）

| # | 偏差/裁定 | 登记 |
|---|---|---|
| ① | **HeadingInfo lineIndex 不落地**（design §4.4「必填增项」+ §7.2 表登记项） | 三重硬约束叠加：(a) headings.test 全对象 toEqual 形状（mk() 4 键构造 L48/67/68/73/104）——lineIndex 增项必破该面，而 headings.test 不在 iter-4 唯一授权清单（任务书 §四）且台账收集 2022 不变禁新增用例（design §4.4「新增 lineIndex 断言用例」不可执行）；(b) 片段边界计算真实消费方 = shared 层 resolveBlockAnchor（测试契约落位）——shared 零 renderer import 硬约束（ipc-contract.test:500「main 模块不得 import renderer」守卫口径 + wiki-links 被 mcp/tools-read.ts 与 shared/related-notes.ts 消费——反向 import 拖 renderer 代码入 MCP 包）下 headings.ts 不可达；(c) 强制落地任一路径均破授权/台账红线。收敛：HeadingInfo/extractHeadings/computeCollapseSpans 零改动（headings 34/34 绿自证）；片段边界由 shared 自足行位扫描器 extractHeadingLines 承载（口径镜像 extractHeadings——ATX=标题行/Setext=段落起始行 §4.4 语义保留；FENCE_RE/ATX/UNDERLINE 逐模块同口径副本先例族第六枚）。升级路径：批 3+ headings shared 迁移轮（lineIndex + headings.test 受控更新走编排者授权）可一并处置 |
| ② | **transformWikiLinks += notes?: Note[] 参数不落地**（§7.2 表「只增可选参」登记项） | tsconfig noUnusedParameters=true——合成点零消费的死参数 = TS6133 新错误（台账 typecheck 9 目标不可达）；设计动机句「transformWikiLinks 合成链接时经 notes 参数即时判定」在终态实现中零落点：'#' 分支合成为锚无关（kbnote#anchor= 无条件形态——§4.3 verbatim），锚存在性态①/②判定 = a 组件渲染期面（ViewerEditor 闭包直接消费 notes——§4.2 裁定「锚存在性为渲染期查询非图建面」honored）。升级路径：未来合成侧出现真实消费面（C94/同步预览）时增参并配套消费 |
| ③ | **锚匹配 normalizeHeadingText 双侧归一细化不落地**（system-design §4.1 架构师对设计师「trim 全等」的细化） | 细化前提（headings.ts 单源可达）在 shared 落位面不成立（同①(b) 层向硬约束）；本轮以设计师原文口径为基线——DESIGN §4.1 verbatim「匹配 = trim 全等，同名歧义首个匹配——大纲同口径」；markup 承载标题（如 **粗体** 标题）锚缺口诚实登记（退化为 missing-anchor 弱化态——降级不崩溃）。匹配口径单源保证：resolveBlockAnchor = 唯一判定函数（a 组件态①/② 与 splitBodyForEmbed 同函数消费——零分叉）。升级路径：批 3 headings shared 迁移后双侧归一可低成本落地 |
| ④ | **extractBlockFragment 独立函数未建**（design §4.3 renderer/lib/block-embed.ts 面） | 片段提取单源于 shared resolveBlockAnchor（测试契约落位治理——fragment 字段数据面 verbatim）；splitBodyForEmbed = 渲染侧段序编排（design 数据流 honored：独立行判定/embed 段晋升/深度 1 零递归）。零消费者函数不建——C87 extractQueryBlockQueries 否决先例同族纪律（iter-3 §3-④ 登记面） |
| ⑤ | **容器头文案双源收敛** | DESIGN §4.2「容器头 = 组头弱化四 token『{笔记标题}』（归属微行）」vs system-design §4.3「标题微行（『引自：{标题}』词族 + 跳转链接）」——system-design 收敛（实现设计面 + 跳转 affordance 显式 + 归属语义更明；「引自：」为词族前缀非新文案族）；aria-label「嵌入块：{笔记标题}」DESIGN §4.6 verbatim 照落。先例族 = iter-3 §3-⑤⑥ 设计双源收敛登记 |
| ⑥ | **C-6 披露层② README/CHANGELOG 文档级登记归 Phase 4** | 不打包不升版红线（CHANGELOG/version 零触——iter-3 §6 先例）+ v0.18.0 发布轮汇总体例；层① 容器 title「块锚嵌入 · 思源侧以纯文本显示」+ 层③ siyuan 族回归绿守护钉死（toSiyuanMarkdown 字节透传——block-anchor 绿守护当前激活）本轮落地，披露充分性三层之二在位、层② 登记归编排者 Phase 4 调度 |
| ⑦ | **片段 pre 组件面普通回落**（零 QueryBlock 递归） | design「同管线」口径 = remark/rehype 插件层 + urlTransform + a/img override 复用（verbatim「片段内 a/img 组件 override 复用」）；pre 组件面收敛为普通 <pre> 回落——C87 §3.3「查询块内部不再递归渲染查询块/嵌入块（深度 1）」纪律对称面（嵌入片段内不展开查询块）；登记防口径漂移 |
| ⑧ | **歧义标题 missing-note 路由**（test-plan §7.2 待定项 4 两读） | 取 missing-note 路由读（createTitle = 标题段）；渲染管线实测无碰撞：歧义标题 → splitBodyForEmbed text 段（ambiguousTitles 排除）→ transformLine '#' 分支字面退化（宁缺勿错既有纪律——不合成不可点链接）——resolveBlockAnchor missing-note 仅直接 API 消费面信号；两读均闭合登记 |
| ⑨ | **空节判定口径**（DESIGN §4.4 空态「锚存在但节内容为空」） | 判定 = 首个非空行（锚标题行）之后全空白 → 「（本节暂无内容）」弱文本；Setext 下划线行计内容行边界（仅标题 Setext 节形态照渲染标题——诚实呈现零弱文本）；ATX 形态精确命中。设计未钉检测算法面——解释性裁定登记（rig 走查观察项） |
| ⑩ | **块锚行内词法边界**（标题段禁 '#'） | system-design §4.1 登记面延伸：'[[C#]]' 形态（标题字面含 '#'）parseBlockAnchor 空锚段 → null 字面量退化（既有行为：titleToId.get('C#') 若命中标题建链——词法边界收窄角）；零测试覆盖（wiki 族夹具零 '#' 用例——wiki-links.test/wiki-refs.test 实读核验）；test-plan §7.2 待定项 3「首 # 分」口径承载（锚文本含后续 # 不转义——'a#b#c' → anchor 'b#c'） |
| ⑪ | **基线 typecheck 码谱口径差** | 任务书「template-slash 9=TS7006×9 + block-anchor 5=TS2305×5」系码谱总量口径（TS2305×5 + TS7006×9 = 14）；实测分文件归属：template-slash = TS2305×3（L66 import 三名单）+ TS7006×6，block-anchor = TS2305×2（extractBlockAnchors/resolveBlockAnchor 缺导出）+ TS7006×3（L124-126 回调参数）；总量 14/9/5 全一致——iter-3 §0 同族口径（「TS2305×5+TS7006×9」总量登记）非偏差 |
| ⑫ | **红线文件 mtime 会话窗口异常登记** | store.ts/commands.ts（31 min 前）与 query-block.ts/QueryBlock.tsx（17-18 min 前）mtime 落于本会话时间窗——本会话写操作零记录该四件（Edit/Write 调用全清单自证）；内容不变证明四重：query-block 两件 sha16 与 iter-3 快照登记逐字一致（c048efe4f101427d/17d8fd47b5faa447）+ store.ts 2320 行与会话中探针读数一致 + 终态全量绿面行为证明（bulk-pdf-plan 38/shortcuts 131/prefs-service 65 等 store 消费套件全绿）+ commands.ts 584 行与 iter-1/2 增量后预期一致——环境性 mtime（前序流水线/门禁触碰），非施工触碰，如实登记 |
| ⑬ | **态① 行内链接 hover 预览复用** | renderBlockAnchorLink 态① span 接 scheduleLinkPreview/hideLinkPreview（renderWikiLink 同族机制——设计未钉面收敛：块锚行内链接与既有内链交互一致性优先；态② 双段 span 零 hover——弱化面噪音抑制解释性登记） |

## 4. 遗留预期红清单（批 2 后续迭代责任——保留不动零弱化）

- template-slash 11 红（iter-5 C108 面——templates.ts 斜杠扩展 findSlashTrigger/filterSlashTemplates/applyTemplateInsert 未建；template.insert 动作未登记）+ typecheck 9（TS2305×3+TS7006×6）——**本迭代零触碰零误绿实证**：bulk-pdf-plan 38 计数案绿自证（commands.ts 零触）。
- commands.ts 头注批 2 增量行：template.insert 行归 iter-5（批 2 三行体例前两行已落——iter-3 §4 登记延续）。
- C86 rig/e2e 人工走查面（test-plan §7.1）：三态明暗双底/嵌入容器与正文及查询块形态区分 squint test/960px 阅读列/点击 openNoteAndLocate 定位/片段嵌套链接可点/空节弱文本/态② 双段弱化视觉——归 Phase 4 rig（spec §12）。
- 片段标题 data-kb-key 碰撞边（design「同管线」口径固有面：片段 rehypeHeadingAnchors 注入 fragment-local key 与正文 key 理论同 key——折叠/大纲 querySelector 边缘；触发条件 = 跨文档同 level+归一文本+orderIndex 标题共存且片段渲染在前——登记 rig 走查观察项，批 3+ 若显形走编排者调度）。
- C-6 披露层② README/CHANGELOG v0.18.0 文档级登记——归 Phase 4 升版轮（§3-⑥）。
- OQ3 代理裁定「待用户复核」状态延续（OPEN-DECISIONS 在册——本迭代实现面 = 裁定口径 verbatim：自定语法 + 退化纯文本 + 披露三层）。

## 5. P0 自检结果（实跑——六模式 × 6 改动文件，node 脚本当轮落 os.tmpdir 不入仓；口径 = b2-iter-2 §5 / b2-iter-3 §5 先例：raw 含注释面不剥离加严 + global.css 分区命中甄别）

| 模式 | 结果 |
|---|---|
| ① emoji 主正则（P01_RE 全区 /gu 码位——icon-governance 同口径）+ 扩展区 7 码位（U+2023/2191/2193/23E9/23EA/25B8/25BE） | 施工面 TS/TSX 5 文件（wiki-refs/wiki-links/block-embed/BlockEmbed/ViewerEditor）**零命中**；global.css 命中 5 行 6 枚全为既有存量（L484 U+25BE 注释/L2422 同行 U+25BE+U+2023 双码位/L2439 U+2023 注释/L2441 content ' ‣' 代码/L2986 U+25BE 注释——iter-3 §3-⑪ 同源登记互证：行口径 5 处 vs 命中口径 6 枚）；C86 分区（L4375-4440）**零字形含注释面**——新增注释面「·」U+00B7/「—」U+2014/「…」U+2026/「≠」U+2260/「→」U+2192/「①⑥」U+2460 系均 P01 主区/扩展区外文案标点码位（U+ 记法纪律兑现——iter-1g §0 先例） |
| ② 紫粉渐变（六 hex + iter-1g 扩展集 c084fc/e879f9/fb7185/f0abfc/9333ea/db2777 + from-purple/to-pink/via-* 类名） | 6 文件**零命中**（CSS C86 分区全 var 零 hex 字面量含注释面——token 分区扫描实测；tokens.test 13/13 绿自证） |
| ③ bounce 缓动（cubic-bezier 控制点越界 [0,1] + bounce/elastic 关键字） | **零命中**——本轮施工面零 animation/零 transition 新声明（.block-embed hover border-color 即时变化零动效——全局 transition 词族零触碰 §4.5「零新动效」） |
| ④ 硬编码颜色走 token | TS/TSX 零色值字面量（hex/rgba 扫描 CLEAN）；global.css C86 分区零 hex 零 rgba（node 扫描实测——容器/头/片段/空节全 var()：--bg/--border/--border-strong/--text-faint/--space-md/--space-sm/--radius-sm/--font-size-micro）；结构字面量仅 1em 块距 + 1px 发丝 border（⑥ 豁免族在册——iter-3 同族） |
| ⑤ Lorem / Welcome to Our App / Sign up today | 6 文件**零命中**（UI 文案全按设计文档字句：引自：{标题}/嵌入块：{标题}/块锚嵌入 · 思源侧以纯文本显示/未找到锚点「X」，点击打开笔记/（本节暂无内容）/点击打开笔记并定位锚点/点击打开链接目标——DESIGN §4.2/§4.4/§4.6 + system-design §4.3/§4.6 verbatim 面） |
| ⑥ 块注释 glob 字面量（**/ 形态；JSDoc 定界符剥离后判定） | 6 文件**零命中** |

## 6. 禁触合规声明

- **block-anchor.test.ts 本体：零改动**（14 例断言原文不动——转绿靠实现；反作弊门五项全守：零删 import/零删测试/零弱化断言/零加 any/零 skip/零 it.only——该测试文件整体零编辑，it( 16/expect( 56/describe( 4 磁盘实测与写前一致；QA import 机械改址预授权零触发——测试 import 面与 §4.2 裁定兼容零冲突，§8.5 登记）。
- template-slash.test.ts 及其目标模块（templates.ts 斜杠面/模板插入链）：**零触碰**（iter-5 施工面——11 红 + 3 绿守护一位不动；it( 14 计数不变）。
- icon-paths 四文件/Icon.tsx/icon-governance.test：**零触碰**（零新增图标名零使用——DESIGN §4.5 密度纪律；登记册 20/20 机械守纪面）。
- shared/ipc.ts/preload/index.ts/main/index.ts/main/ipc-handlers.ts：**零触碰**（零新增 IPC 频道——83 不变；推送频道 7 枚不变；C86 零 IPC——system-design §7.3 表口径；ipc-contract 59 绿自证）。
- shared/types.ts/shared/constants.ts/shared/query-block.ts：**零触碰**（Note/NoteType/NoteListPayload/FrontMatter 零变化；INDEX_FILE_VERSION 不动；query-block.ts sha16 与 iter-3 登记一致零触——C87 建件面邻接纪律）。
- renderer/lib/headings.ts：**零触碰**（lineIndex 不落地——§3-① 三重硬约束登记；headings 34/34 绿自证；normalizeHeadingText/extractHeadings 单源形状零变化）。
- renderer/state/store.ts/renderer/lib/commands.ts/renderer/lib/shortcut-table.ts：**零触碰**（C86 零新增命令动作——bulk-pdf-plan 38 不变；store 零新增状态/动作面——BlockEmbed/splitBodyForEmbed 消费既有 openNoteAndLocate/createNoteFromUnresolved/selectNote/run 动作，ADR-003 carve-out 触发条件未 met，§8.2 登记；mtime 异常 §3-⑫ 诚实登记）。
- core/main 层（siyuan-convert/sync 引擎/FrontmatterCodec/NoteService/PrefsService/vault-watcher/summary 侧车）：**零触碰**（siyuan 族 192 绿自证——C86 标记字节透传零转换 §4.6 同步红线；noteFingerprint 零参与——body 归一语义零变化；侧车红线承接零新侧车；front-matter 新键禁止）。
- 真实库 E:\tool\zsk\data：**零触碰**（测试只用夹具；不启动应用、不跑 rig——rig 属 Phase 4）。
- package.json/CHANGELOG.md：**零触碰**（不打包不升版——9 运行时依赖红线零新增；v0.17.0 保持；C-6 层② 文档级披露归 Phase 4 §3-⑥）。
- global.css：仅文末 append-only C86 分区（既有规则零改动——tokens.test 13/13 + history-panel/item-list-search/video-task-indicator 钉全绿自证；C87 分区 iter-3 建件面零触碰）。
- QueryBlock.tsx（iter-3 建件面）：**零触碰**（sha16=17d8fd47b5faa447 与 iter-3 登记一致——pre 拦截面零涉入；C86 片段 pre 回落系 BlockEmbed 局部口径零交叉）。
- git：**零操作**（全程未执行任何 git 命令——快照 = 回滚锚点）。
- deliverables 文档：只读（本目录快照 6 文件 + 本笔记为唯一新增产物）。
- 测试文件：**零编辑**（本轮零受控更新——§8 登记五项授权条件未 met/零触发论证）。

## 7. 提交信息草稿（Phase 4 汇总用——本迭代零 git 操作）

```
feat(renderer,shared): 批2-iter4 C86 块级引用与嵌入——[[note#anchor]] 自定语法 + 三态分流 + BlockEmbed 容器

- shared/wiki-refs.ts：parseBlockAnchor 单源导出（§4.2 落位裁定——spec §5「wiki-refs 扩展块锚」honored；'|'/空段 → null 字面量退化）+ scanLine titlePart 改经其判定（[[旧#锚]] 计入引用）+ rewriteWikiTitleRefs 锚段就地保留（[[新#锚]] 整串替换）
- shared/wiki-links.ts：extractBlockAnchors（复用 extractBodyLinks 排除口径逐字——围栏/行内代码/![[/别名）+ resolveBlockAnchor（三态分流 + 标准节片段提取 + depthLimited；标题行位扫描器 = extractHeadings 口径镜像）+ computeLinkGraph 块引用参建（ParsedLink.anchor 条件增键——MCP 序列化零暴露）+ transformLine '#' 分支三态合成（kbnote#anchor= / kbunresolved 标题段 / 字面退化）
- renderer/lib/block-embed.ts：splitBodyForEmbed 独立行块级拆分（column-0 判定 + FENCE 状态机 + 单标记 try/catch 块级隔离——EARS「单块解析失败不阻断其余正文」）
- renderer/components/BlockEmbed.tsx：嵌入容器（容器头 button「引自：{标题}」+ 片段同管线渲染 a/img override 注入 + pre 普通回落深度 1 对称 + 空节弱文本 + C-6 层① 容器 title 披露 + role=region aria-label）
- ViewerEditor：segments 段序渲染（text 段 ReactMarkdown 既有管线 / embed 段 BlockEmbed）+ bodyComponents 命名常量提取（verbatim 移置——media-player 源码断言四案面逐字在位）+ a 组件 '#' 分支 renderBlockAnchorLink（态① openNoteAndLocate C48 复用 / 态② 双段弱化跳笔记零定位 / 异常回落字面降级）
- global.css：C86 分区 append-only（容器 surface+hairline 框定 / hover border-strong / 容器头组头弱化四 token / 全 var 引用零 hex）
- 台账：2022 收集/2011 过/11 败（RED 区 template-slash 11 一位不动；收集失败 0 套件——block-anchor 16/16 全转绿）；typecheck 9（block-anchor 5 条随建件消解——D-6）；P0 六模式施工面零命中
```

## 8. 受控更新登记（任务书 §四授权面——本轮零受控；授权条件未 met/零触发逐项论证）

### 8.1 bulk-pdf-plan 登记条目（任务书 §四.2 条件触发制）：未触发

C86 零新增命令面板动作（设计文档零 view.*/embed.* 动作条款——test-plan §5 iter-4 行施工域 = 块锚扩展建件 + 三态分流渲染 + C-6 披露面钩子，无 commands.ts 面；§4.6 C-6 裁定备选案 = 零同步引擎钩子零 IPC 面）；计数 38 维持（bulk-pdf-plan.test 7/7 绿自证——零触碰）。iter-1 36→37/iter-2 37→38/iter-3 零受控先例族延续。

### 8.2 store 函数面（任务书 §四.3 ADR-003 carve-out）：未触发

设计文档未要求块锚/嵌入状态入 store——片段渲染 = 组件本地纯函数面（splitBodyForEmbed useMemo 瞬态；BlockEmbed 零本地状态除 useMemo 预计算）；点击动作全既有（openNoteAndLocate/createNoteFromUnresolved/selectNote/run——store 导出面零增项）；graph/notes = useApp 既有只读订阅（ViewerEditor L143/156 先例）。carve-out 条款适用前提（设计要求 store 新增状态）未 met，零触碰即合规最优解（iter-3 §8.2 同族论证）。

### 8.3 图标（任务书 §四.4）：未触发

零新增名零使用——DESIGN §4.5 verbatim「Icon 零使用（嵌入容器与弱化态全文本形态，密度纪律）」；既有 29 注册名零复用需求；icon-governance 登记册/名单/扫描区零触碰（20/20 绿机械守纪面——新件 BlockEmbed.tsx/block-embed.ts 入扫描域零字形零图标自证）。

### 8.4 注释面纪律（任务书 §四.5）：兑现

全部新增注释零字形字面量（U+ 记法纪律——§5-① 码位甄别面：「·—…≠→①⑥§「」」均 P01 主区/扩展区 7 码位外文案标点）；TS7006/TS6133/TS6196 零新增（施工面 typecheck 零错误——renderBlockAnchorLink let→const 闭包收窄固化先例手法沿用；Components 类型显式标注零隐式 any）。

### 8.5 QA import 机械改址（任务书 §四.1 预授权）：零触发

测试 import 面（'../wiki-links'：buildLinkGraph/extractBlockAnchors/KBNOTE_SCHEME/KBUNRESOLVED_SCHEME/resolveBlockAnchor/transformWikiLinks + core/siyuan/siyuan-convert 测试侧特权）与 §4.2 落位裁定（parseBlockAnchor 单源 wiki-refs.ts + wiki-links 消费）**兼容零冲突**：裁定单源面 = parseBlockAnchor 词法函数（测试零 import 该函数）；测试消费面（extract/resolve/transform/图建）= wiki-links 渲染消费面（§4.2 wiki-links 受控扩展节 verbatim 落位）。零改址 = 零受控点登记（先例族：D-1 机械改址仅在真冲突时启动——本轮无冲突，测试本体连同 import 行零编辑）。

### 8.6 headings.test（design §4.4 预期受控面）：零触发

lineIndex 不落地（§3-① 三重硬约束）——headings.test 全对象 toEqual 形状零碰撞零编辑；design §4.4「新增 lineIndex 断言用例」与台账收集 2022 不变约束冲突面随不落地决策消解。

## 9. 教训沉淀

1. **桌面推演脚本的 bug 捕获面值（本轮零停线收敛的第一道闸）**：建件前以独立脚本镜像实现方案全量跑测试夹具（68 检查项——14 例 + 受保护回归夹具 + '#' 合成推演），捕获 1 枚实现方案 bug（rewriteWikiTitleRefs 锚段拼接序：`[[新题]]#锚` 锚段落双方括号外 vs design §4.2 verbatim `[[新题#锚]]`）——修正后建件，定向首跑 16/16 一次全绿与推演互证。推演纪律价值实证：捕获面在入仓前，零返工零红相位显形。
2. **测试契约落位 vs 设计落位冲突的「兼容面核验」解法**：block-anchor.test import 面（wiki-links）与 design §4.3（renderer 侧 extractBlockFragment）表面冲突——核验 §4.2 裁定实际单源面（parseBlockAnchor 词法层）与测试消费面（渲染消费层）可分离 → 零改址结论（§8.5）。禁未核验先改址：机械改址预授权仅在真冲突时启动（先例族 D-1）；本轮把「冲突」收敛为「分层落位各半」——测试零编辑 + 裁定 honored 双闭合。
3. **多重硬约束叠加时的「不落地 + 登记 + 升级路径」裁决法**：§7.2 表三项（HeadingInfo lineIndex/transformWikiLinks notes 参/normalizeHeadingText 细化）各自与编译器配置（noUnusedParameters）/授权清单（headings.test 在外）/台账不变量（收集 2022）中至少一项硬约束冲突——强行落地任一项必破红线；收敛 = 设计意图语义保留（行位语义/渲染期判定/trim 全等原文口径）+ 偏差诚实登记 + 升级路径归批 3+。禁静默绕过禁强行实现。
4. **组件提取移置三重纪律**：verbatim 移置（media-player 源码断言四案面改前盘点——MediaPlayer JSX/import 行 toContain 逐字在位）+ 注释面改后逐字对照（捕获 1 处移置笔误「提示→浮层」即改回——人工转录偏差面值）+ 类型显式标注（Components 导入——isolatedModules/noImplicitAny 面零 TS7006）。
5. **可选键条件增纪律（序列化形状零变化防御）**：ParsedLink.anchor 仅块锚链接设键（undefined 不设）——mcp-tools 56/56 聚合等价断言与 JSON 序列化面零碰撞自证；「只增可选」设计的机器可验证闭合形态（toEqual/JSON.stringify 双通道语义）。

## 10. Cognee 记录

- **recall（动工前检索）**：query="C86 块引用 wiki-refs 思源退化 批2"，dataset=project-LocalKnowledgeBase，top_k=5 → **命中 5 条**（直接命中：批 2 设计轮 C86 落位裁定记忆——parseBlockAnchor 单源 wiki-refs + wiki-links 互引/normalizeHeadingText 双侧归一细化/HeadingInfo lineIndex 受控扩展/C-6 备选案为主案三层披露/同步红线字节透传；iter-3 终态台账 2022/1997/25 + typecheck 14 分布——本迭代步骤 0 基线对照源；红相位掩盖族处置链先例；FENCE_RE 逐模块副本先例族）。
- **remember（任务后沉淀）**：dataset=project-LocalKnowledgeBase → **data_id=902ce4bf-0e65-4673-9df8-6fcc14c291fe**（pipeline_run 60799d3b-cc38-4ead-ad4c-9cae6a242695 PipelineRunCompleted；cognify a7596963-1b8f-46f3-bd4f-721299952f2b PipelineRunCompleted——建索引完成）。内容按模板：日期/任务类型/涉及项目/关键结论（台账全命中 + 施工足迹 6 文件 + 零受控 + 落地面全景）/踩坑记录六枚（现象→根因→方案：lineIndex 三重硬约束/notes 参死参数/归一细化层向约束/移置注释笔误/锚段拼接序 bug/mtime 异常）/可复用经验五枚/相关命令。

## 11. 停线裁决登记——本轮零停线（红相位掩盖族核验 + 停线条款逐项核验记录；§0-§10 登记面完整）

- **预警项**（任务书 §三点名）：block-anchor 14 例系红相位已执行面（断言失败面非 query-block 式潜伏收集失败）——建件后若暴露测试自身矛盾/不可满足断言/下游被掩盖断言新失败 → 停线上报（附行级证据 + 最小修正建议案），禁盲迭代禁改测试（先例 = iter-2 裁决闭环链：停线上报→编排者行级亲验→批准受控修正→执行→重收敛）。
- **核验结果（当轮实跑）**：建件后定向首跑 **16/16 一次全绿**（458ms）——零测试自身矛盾显形、零不可满足断言、零下游被掩盖断言新失败（终态全量收集复验 16/16 二次确认）。**红相位掩盖族第六枚未出现**；停线条款无需启动，零受控测试修正。
- **建件前桌面推演执行记录**（iter-3 教训承接——断言可满足性数学推演）：14 例夹具逐项桌面验算（主目标笔记行谱 0-10 与片段边界算术：'核心观点' H2 行 3 → 边界行 9 片段 = 行 3..8 H3 细节不截断/'总览' H1 行 0 → 至文档尾/'行动项' 末 H2 行 9 → 至文档尾；Setext 段落起始行行 0 片段含下划线行 ReactMarkdown 重渲染所见即所得；同名'备注'首匹配行 0 边界行 3；深度 1 夹具独立节零污染；三态夹具键空间 disjoint 互斥）+ 独立脚本 68 检查项实跑全过（§9-1——1 枚 bug 建件前捕获）；推演与实测全绿互证，测试头注夹具算术披露（L37-45）零矛盾。
- **停线协议（任务书 §九）逐项核验**：设计矛盾——零（双源冲突 13 项全按先例族在授权内收敛 §3；§4.4 lineIndex 冲突面以「不落地+登记」闭合未上升停线——三重硬约束下裁决路径唯一，非授权模糊地带）；台账冲突——零（基线实跑 = 任务书现态精确一致：2022/1997/25 + typecheck 14 + RED 区谱系）；测试自身矛盾——零（16/16 全绿实证）；改址超机械范畴——零（零改址 §8.5）；范围不明——零（iter-4 行施工域 verbatim 边界 + §7.1 rig 面归属清晰）。
- 登记口径：本节为「零停线」收敛形态登记（非沉默——核验动作与证据在案）；批 2 全序受控点计数维持 iter-1g 第五 + iter-2 第三/四 = 七枚，本轮零增。