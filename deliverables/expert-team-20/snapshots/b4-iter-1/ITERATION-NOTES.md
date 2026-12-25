# 批 4 迭代 1 快照笔记 — C100 大库性能（虚拟滚动先行 + 长文分片）纯函数建面

- 项目：LocalKnowledgeBase（E:\workspace\商城\knowledge-base）— expert-team-20 批 4（工作区收官 v0.20.0）Phase 3 施工序 · iter-1（C100 大库性能）
- 角色：实施代理 ｜ 日期：2026-12-24
- 范围纪律：恰 3 文件（virtual-list.ts 新建 + viewer-chunk.ts 新建 + constants.ts 追加段）零 stray；零新 IPC/零新跨进程面/零新依赖（9 runtime 红线）/零测试面触碰（virtual-list.test.ts SHA16 与 DECISION-LOG L50 登记全等——零漂移实证）/快照含源文件镜像（iter-1g 教训承接）。
- 依据：批 4 架构师线 system-design.md §1 C100（L61-124——§1.2 computeWindow 锁定签名/spacer 撑开/ItemList 接线增量；§1.3 块级分片/调度器施工轮承载）+ 编排者预决 I（viewer-chunk.ts 独立落位——DECISION-LOG L49 D1-D8 裁定族在册）+ QA 测试契约面 virtual-list.test.ts 16 例（155L/21exp——受控更新对齐版 D1-D8 消费）。
- 回滚锚点：本快照目录 src/shared/constants.ts 施工前镜像（SHA256 865a2e73821ebcf8351d617392f658619982b0a6057c29029016963f179a600c——certutil 镜像/源双通道全等）；virtual-list.ts/viewer-chunk.ts 施工前状态 = 不存在（新建件——回滚 = 删除两文件 + constants.ts 追加段回退至镜像）；ItemList.tsx/ViewerEditor.tsx 本轮零触碰（接线 = 施工轮承载——§2.3 裁定登记，无镜像需求——b3-iter-5「恰镜像变动文件」先例同构）。

## 0. 终态对账（任务书台账目标逐项实测——2026-12-24 当轮亲跑，非记忆值）

| 项 | 任务书预期 | 实测 | 对账 |
|---|---|---|---|
| vitest 收集用例 | 2150（2134+16 转绿） | **2150** | ✓ |
| 通过 | 2134（2118+16） | **2134** | ✓ |
| 失败 | 16（批 4 预期红谱系不变） | **16**（prefs-split-layout 6 + batch4-contract-guards 10——「预期红：Phase 3 落地转绿」在册口径，谱系逐项与基线全等） | ✓ |
| 测试文件 | 124（virtual-list collect0 消解） | **124**（7 failed / 117 passed——virtual-list.test.ts 自收集失败套件转绿文件 +1） | ✓ |
| 收集失败套件 | 6 → 5（virtual-list 消解） | **5**（note-crypto/srs-service/srs/tab-state/weekly-stats——批 4 后续迭代 iter-2~5 施工面 RED-first 前置） | ✓ |
| typecheck | 29 不变或减少（virtual-list TS2307 消解） | **27**（29−2：virtual-list.test.ts TS2307×2 消解——L61 ../virtual-list + L62 ../viewer-chunk；余 27 分布 note-crypto 1/prefs-split-layout 16/srs-service 3/tab-state 1/weekly-stats 1/srs 5——全批 4 后续迭代施工面测试文件；新三文件零错误） | ✓（减少态） |
| 足迹 | 恰 3 文件零 stray | src mtime 窗口核验（≥08:40 阈值）：恰 3 文件（§1）——iter-1g 两文件（08:38）在窗口外零涉入 | ✓ |
| 零新增依赖 | 9 runtime 红线 | package.json 零触碰（dependencies 9 枚实数复核） | ✓ |
| 零测试面触碰 | virtual-list.test.ts 16 例只读 | SHA16 838e8bffd94fb29f + 155L 与 DECISION-LOG L50 登记（virtual-list 155L/16it/21exp/838e8bffd94fb29f）全等——零漂移实证；全测试面 mtime 窗口零命中 | ✓ |
| 快照 | b4-iter-1 含源文件镜像 | src/shared/constants.ts 镜像 + SHA256 双通道全等 + 本笔记（iter-1g 快照缺失教训承接） | ✓ |
| 桌面推演 | 建议 b4i1-desksim.js | **23/23 PASS 0 FAIL**（A 系窗口 9 + B 系分片 7 + C 系边界探针 7——建件前执行纪律 §0.4-⑧兑现；仓外 _scratch-b4 落位） | ✓ |

## 1. 文件清单（恰 3 = 新建 2 + 修改 1；行数 = split(/\r?\n/) 口径；SHA256 前 16 位 = 施工后终态）

| # | 相对路径 | 类型 | UTF8 行 | SHA256(前16) | 变更要点 |
|---|---|---|---|---|---|
| 1 | src/renderer/lib/virtual-list.ts | 新建 | 80 | 3068b1e32036ea9e | computeWindow 纯函数（§1.2 锁定签名逐字）：firstVisible=floor(scrollTop/rowHeight)、visibleCount=ceil(viewportHeight/rowHeight)、start=max(0,firstVisible−overscan)、end=min(itemCount,firstVisible+visibleCount+overscan)、padTop=start×rowHeight、padBottom=(itemCount−end)×rowHeight；VirtualWindowInput/VirtualWindow 接口导出（§1.2 锁定面）；overscan 缺省 VIRTUAL_OVERSCAN（constants 追加段——解构缺省仅 undefined 触发，显式 0 值不吞）；spacer 撑开零绝对定位；头注登记施工轮承载面（ItemList 接线/行高标定/碰撞预检） |
| 2 | src/renderer/lib/viewer-chunk.ts | 新建 | 83 | 24ed8f0216684149 | chunkBodyByBlocks 纯函数（编排者预决 I 独立落位）：空行界分块（line.trim() 空且围栏外）+ FENCE_RE 状态机围栏原子（block-embed.ts 同口径副本先例族——≤3 前导空格/≥3 连续反引号或波浪号/闭合同字符 ≥ 开长 + 尾随空白容忍/未闭合至文档尾同族）+ 表连续 \| 行天然一块 + blocksPerChunk 顺序分组（片 = 块 '\n\n' join）；空文本零片组；blocksPerChunk 非正钳制 1（垃圾入参防御零抛错）；CRLF 纪律 = split('\n') LF 切分行尾 \r 块内保留（B7 推演修正口径） |
| 3 | src/shared/constants.ts | 修改 | 257（248→257，+9） | f745e4da2e88ad16 | 末尾追加 C100 段（只增追加段体例——AI_*/C102 段先例同族）：VIRTUAL_OVERSCAN = 5（§1.2 锁定「缺省 VIRTUAL_OVERSCAN=5——constants 追加段」）；注释诚实登记零预置面（行高常量族 = 施工轮 CSS 实测标定义务；分片常量族 VIEWER_FIRST_CHUNK_BLOCKS/VIEWER_CHUNK_BLOCKS = 调度器施工轮承载） |

P0 自检：新三文件轻量扫描（emoji 代理对区/✓✗ 字形字面量/紫粉 hex 族/bounce-elastic-cubic-bezier 关键字/lorem）——新建面零命中；constants.ts bounce 关键字单命中 = L138 SIYUAN_AUTO_PUSH_DEBOUNCE_MS（0.6.0 既有思源防抖常量——「DEB**ounce**」子串假阳性，非本轮追加段面；追加段 L249-257 零命中）。

## 2. 设计决策（设计面实读消费 + 裁定登记）

### 2.1 computeWindow（§1.2 锁定面逐字消费）

- 锁定接口/签名/公式零偏离：VirtualWindowInput 五键（scrollTop/viewportHeight/rowHeight/itemCount/overscan?）+ VirtualWindow 四键（start/end/padTop/padBottom）+ computeWindow 纯函数（零 DOM 零副作用）——D-1/B 受控对齐（itemHeight→rowHeight/totalItems→itemCount 机械改名 + offsetY 形 padTop/padBottom 对齐 + visibleCount 出参退役改 end−start 有界性断言承载）由测试契约面承载，实现逐字对齐；
- spacer 撑开技法（§1.2——零绝对定位否决 transform 平移案理由在册）：高度守恒恒等 padTop+(end−start)×rowHeight+padBottom = itemCount×rowHeight（A9 推演 + 测试第 9 例双证）；
- 越界 scrollTop 防御面登记（C 系探针外诚实披露）：滚动容器原生语义 scrollTop ≤ scrollMax（浏览器钳制）——纯函数面零额外钳制（锁定公式零偏离）；首版消费面（ItemList 接线）归施工轮；
- 窗口有界性：end−start ≤ visibleCount+2×overscan（万级行渲染压力常数级——C6 推演百万行探针复核）。

### 2.2 chunkBodyByBlocks（§1.3 + 预决 I + C86 先例族）

- 落位：编排者预决 I = viewer-chunk.ts 独立模块（列表窗口化与正文块级分片关注点分离——§1.3「施工轮择一登记」开放位收敛；DECISION-LOG L49 I 项在册）；
- 函数名裁定：任务书叙述名 splitBodyForEmbed（C86 先例族指称）vs 测试契约名 chunkBodyByBlocks——**测试面权威**（D-1 登记：§1.3 未锁定逐字签名；实现须与测试契约对齐非测试对齐实现——virtual-list.test.ts L62 import 实钉）；C86 splitBodyForEmbed（block-embed.ts）语义零触碰（块级嵌入判定族——本模块零嵌入语义纯分片）；
- 块边界语义：空行界分隔（围栏外 trim 空）+ 围栏原子状态机（FENCE_RE 同口径副本——逐模块副本先例族第七枚）+ 表原子性（连续 | 行无空行界天然一块——GFM 表格无内嵌空行语义同口径）；
- CRLF 纪律：split('\n') LF 切分——CRLF 行尾块内保留（\r 随行尾），块界 = LF 空行规范分隔（B7 推演捕获 CRLF 块界重组歧义当场修正口径——重组字节恒等 B7 实证）；
- 重组恒等面诚实登记：良构夹具（单空行界）chunks.join('\n\n') = 原文全等（B1/B2/B4/B7 四例钉）；首尾/连续空行界规范化归一（空行零内容语义——C7 探针登记：'body\n' → ['body'] 尾随空行界跳过）。

### 2.3 集成面延期裁定（ItemList/ViewerEditor 本轮零接线——任务书「可选」条件面裁定）

- **碰撞预检实证（§1.2 预检义务兑现）**：item-list-search.test.ts:27 源码级结构断言 `itemListSrc.indexOf('{visibleHits.map((hit: SearchHit)')` **存在**（实读核验——搜索模式全量 .map 结构断言钉死）→ ItemList 窗口化接入（.slice(start,end) 改造）必触该断言 → 设计面裁定路径 =「受控更新登记（只增不改）」= 施工轮预检清单面义务（零测试面触碰纪律下本轮不可承接）；item-list-lock-badge.test.ts 同族源码断言（mounts/occurrences/usages 3 钉）在册；
- **行高常量面**：VIRTUAL_ROW_HEIGHT_COMPACT/STANDARD/LOOSE = 施工轮 CSS 实测标定义务（§1.2 诚实设计——.list-item 实测高 = padding 族 + title 行 + snippet 行 + meta 行实测值登记）——本轮无浏览器实测面，零预置零杜撰（constants 追加段注释诚实登记）；
- **调度器编排**：首屏优先分片调度（VIEWER_FIRST_CHUNK_BLOCKS/VIEWER_CHUNK_BLOCKS + requestIdleCallback 族 + 底部追加零跳动纪律）= 调度器施工轮承载面（测试头注 L30-32 在册：「本批钉块级拆分纯函数面，调度编排归 rig/施工轮」）；
- **DECISION-LOG 互证**：L51 在册 iter-1 口径 =「virtual-list.ts/viewer-chunk.ts 建面 16 例转绿；足迹预期 3 文件」——集成面非本轮承载；
- 结论：本轮 = 纯函数建面迭代（16 例转绿 + 常量缺省段落位）；ItemList 两模式接线/ViewerEditor per-chunk 渲染编排 = 施工轮（iter-2+ 或 rig 轮）承载——advisory §9 登记。

## 3. 测试转绿证据（16/16 全绿——一次通过零返工）

- 目标面单跑：npx vitest run src/renderer/lib/__tests__/virtual-list.test.ts → **Test Files 1 passed (1) / Tests 16 passed (16) / Duration 403ms**；
- 窗口族 9 例（顶部首屏 [0,18)/中部 [97,118)+有界 21/底部钳制 [9982,10000)/overscan 顶部钳制 [0,21)/空库 [0,0)/非整数 scrollTop/小库截断/视口小于行高/spacer 高度守恒）全绿；
- 分片族 7 例（基本块分片+重组恒等/围栏原子/表原子/恰界整除/空文本零片组/单块原样/CRLF+首屏逐块）全绿；
- 桌面推演前置互证：b4i1-desksim.js 23/23 PASS（A1-A9/B1-B7 契约面期望值与测试文件逐字对齐 + C 系边界探针——建件前算法验证，实现与镜像零偏差）。

## 4. 偏差登记（诚实披露）

| # | 偏差/观察 | 登记 |
|---|---|---|
| ① | 任务书函数名 splitBodyForEmbed vs 实现名 chunkBodyByBlocks | 测试面权威（D-1 登记：§1.3 未锁定逐字签名——virtual-list.test.ts L62 import 实钉 chunkBodyByBlocks；实现与测试契约对齐纪律——「零测试面触碰」约束下测试契约 = 唯一权威）；splitBodyForEmbed = C86 先例族指称（block-embed.ts 既有面零触碰） |
| ② | tsc 27 vs 任务书「tc29」字样 | 任务书同时锁定「29 错误不变**或减少**——virtual-list TS2307 消解」——27 = 减少态兑现（TS2307×2 如预期消解；DECISION-LOG L51「tc29」为施工前基线口径）；余 27 全归批 4 后续迭代施工面测试文件（iter-2~5 建件自然消解面） |
| ③ | 集成面（ItemList/ViewerEditor）延期 | 任务书「可选——若设计面要求」条件面裁定：设计面 §1.2/§1.3 将接线/调度归施工轮（CSS 标定义务/碰撞受控更新义务/调度器承载面三重义务在册）+ 碰撞预检实证（item-list-search.test.ts:27 全量 .map 断言存在——§2.3）；DECISION-LOG L51 iter-1 口径互证（足迹 3 文件） |
| ④ | 足迹第 3 文件 = constants.ts（非集成面） | 任务书括号「virtual-list.ts + viewer-chunk.ts + 可选集成面」与「恰 3 文件」之调和：§1.2 锁定 overscan 缺省「VIRTUAL_OVERSCAN=5——constants 追加段」（设计面明文落位）——constants.ts 追加段 = 第 3 文件；集成面零接线（③）；行高/分片常量族零预置（施工轮标定义务——杜撰值零容忍） |
| ⑤ | 尾随/连续空行界规范化（C7 探针） | 块界规范化 = 单空行语义（空行零内容语义——重组恒等面限良构夹具：首尾/连续空行归一非字节恒等）；测试夹具面全部良构单空行界（B 系七例字节恒等全绿）；真实长文消费面（施工轮调度器接线时）首尾空行归一零语义影响诚实登记 |
| ⑥ | 越界 scrollTop 纯函数面零钳制 | 锁定公式零偏离纪律（max/min 钳制 = 公式固有面）；防御承载 = 滚动容器原生 clamp（scrollTop ≤ scrollMax——浏览器语义）；ItemList 接线面（施工轮）如暴露异常滚动路径 → 届时防御修正面登记 |

## 5. 台账实测明细（当轮亲跑——2026-12-24 08:42-08:50 窗口）

- 基线自跑（施工前核验——禁记忆纪律）：vitest 124 文件/2134 收集/2118 过/16 败/8.96s + tsc 29 错误——与 b4-iter-1g 台账登记全等（DECISION-LOG L50-51 互证）；
- 终态全量（施工后）：vitest **124 文件（7 failed/117 passed）/ 收集 2150 / 通过 2134 / 失败 16 / Duration 8.91s**；失败谱系 = prefs-split-layout 6 例（C99 分屏 prefs——iter-2 施工面）+ batch4-contract-guards 10 例（srs/note 频道钉/93 频道钉/KbApi 接线/载荷类型/MCP 18 钉/思源 canary/NoteService 钩子/SRS_VERSION/PREFS bump——iter-4/5 施工面）——谱系与基线逐项全等零新增；
- 收集失败 5 套件（0 例计入 2150）：note-crypto/srs-service/srs/tab-state/weekly-stats——Failed to load url（目标模块未建——iter-2~5 施工面 RED-first 前置零触碰）；
- typecheck：**27 错误**（分布 §0 表——virtual-list.test.ts 2×TS2307 消解；新三文件零错误零 TS7006；余量全批 4 后续迭代测试文件面）；
- 消费者零涟漪自证：computeWindow/chunkBodyByBlocks/VIRTUAL_OVERSCAN 全 src 引用面 = virtual-list.test.ts（契约面）+ 新模块自身（findstr 全 src 实读核验——零既有消费方零涟漪）；constants.ts 追加 = 只增面（具名导入测试族 FRONTMATTER_KEYS/PREFS_VERSION/INDEX_FILE_VERSION/UUID_PATTERN/QUERY_HISTORY_MAX/RELATED_TOP_N/SUMMARY_* 零涉入——Object.keys 全测试面零命中复核）。

## 6. 禁触合规声明

- **测试面**：零编辑零受控更新零新增——virtual-list.test.ts SHA16 838e8bffd94fb29f 零漂移实证（DECISION-LOG L50 登记互证）；批 4 RED 测试文件（5 收集失败套件 + prefs-split-layout/batch4-contract-guards 2 文件 16 例）零触碰零弱化；item-list 族 4+4 源码断言面零触碰（碰撞预检 = 实读登记非改动——§2.3）；
- **package.json**：零改动（零新增依赖——9 runtime 红线实数复核）；
- **global.css**：零触碰（纯函数面零样式面——spacer 撑开为消费面内联 style 语义，施工轮接线承载）；
- **deliverables 文档**：只读——system-design/DESIGN/test-plan/DECISION-LOG 零编辑；快照落盘面 snapshots/b4-iter-1/ 为任务书指定写入点（b3-iter-5/b4-iter-1g 先例同构）；
- **ItemList.tsx/ViewerEditor.tsx/block-embed.ts**：零触碰（集成面 = 施工轮承载——§2.3 裁定；C86 splitBodyForEmbed 既有面零涉入）；
- **索引/检索面**：零触碰（core/search 全族/INDEX_FILE_VERSION=1/search-service <1s 验收线——§1.4 零改动作弊登记：实测基线三点 = 施工轮①先行步骤面，本轮纯函数建面零索引面涉入——EARS「先测后改」语义基线披露归施工轮迭代承载，advisory §9 登记）；
- **git**：零操作（无 commit/push/分支动作——提交信息草拟 §8 供 Phase 4 汇编）；
- **受保护面弱化自查**：断言删除零/skip 零/预期红消解零（16 红 + 5 收集失败套件 + tc27 余量原样保留——virtual-list 16 例转绿 = 预期红消解的唯一合规通道兑现）。

## 7. 临时产物处置

- 台账日志临时文件（_vitest-b4i1-base.log/_tsc-b4i1-base.log/_vitest-b4i1-vl.log/_vitest-b4i1-final.log/_tsc-b4i1-final.log/_tsc-dist.tmp——项目根）：读数入账（§0/§5）后即删——零 stray 纪律（快照区/笔记面为唯一留痕面；iter-1g 同构处置）；
- 桌面推演脚本 E:\workspace\笔记本知识库\_scratch-b4\b4i1-desksim.js：仓外 scratch 工作区落位（架构师线 scratch 纪律——收官清理登记；仓内零足迹）。

## 8. 提交信息草拟（Phase 4 汇编用——本迭代零 git 操作；按实际定稿）

```
perf(renderer): 批4-iter1 C100 大库性能——虚拟滚动窗口计算 + 长文块级分片纯函数建面

- virtual-list.ts 新建（§1.2 锁定签名逐字）：computeWindow 窗口算术（firstVisible/visibleCount/overscan 钳制 + padTop/padBottom spacer 撑开零绝对定位——高度守恒恒等）+ VirtualWindowInput/VirtualWindow 锁定接口；万级行窗口有界 = visibleCount+2×overscan
- viewer-chunk.ts 新建（编排者预决 I 独立落位）：chunkBodyByBlocks 块级分片（空行界 + FENCE_RE 状态机围栏原子——block-embed C86 先例族同口径副本；表连续行天然一块；CRLF 块内保留 LF 块界规范分隔——重组字节恒等；空文本零片组/非正 chunksPer 钳制防御）
- constants.ts C100 追加段：VIRTUAL_OVERSCAN=5（§1.2 缺省锁定——只增追加段体例；行高/分片常量族施工轮标定义务诚实登记零预置）
- 对账：virtual-list.test.ts 16/16 全绿（一次通过）；vitest 124 文件/2150 收集/2134 过/16 败（批 4 预期红谱系不变——prefs-split-layout 6 + batch4-contract-guards 10）/收集失败 6→5 套件；typecheck 29→27（virtual-list TS2307×2 消解）；足迹恰 3 文件零 stray；零测试面触碰（SHA16 零漂移实证）；零新 IPC/零新依赖；桌面推演 23/23 PASS 建件前兑现
```

## 9. advisory（建议项——归编排者/施工轮/后续迭代）

1. **施工轮 ItemList 接线承载**（§1.2 增量 ≤50 行纪律）：两模式（置顶组+其余/搜索命中）section onScroll 既有挂点叠加窗口重算（rAF 节流——onScroll 高频面）+ 全量数组 .slice(start, end) 渲染切片 + 行高常量族 CSS 实测标定（VIRTUAL_ROW_HEIGHT_COMPACT/STANDARD/LOOSE——.list-item 三密度档实测值登记）+ **碰撞受控更新登记**（item-list-search.test.ts:27 全量 .map 结构断言 + item-list-lock-badge 3 钉——只增不改；回收站/待办两模式零改造范围裁定延续）；
2. **施工轮 ViewerEditor 调度器承载**（§1.3）：VIEWER_FIRST_CHUNK_BLOCKS 首屏优先 + VIEWER_CHUNK_BLOCKS 余量增量 + requestIdleCallback 族调度 + 底部追加零跳动纪律（增量只追加不重排——滚动位置稳定性；已渲染块零卸载）；折叠/大纲既有面交互核验登记项（C03 折叠态文档分片照常）；C95 流式长答案协同候选面核验（施工轮——流式追加暴露卡顿 → 调度器复用登记，零阻塞）；
3. **§1.4 实测基线三点承载**（EARS「先测后改」纪律——施工轮①先行步骤）：冷启动 buildAll 耗时/persist 触发频率与单次耗时/listAll 全量读耗时（万级构造库面）——测量数据表入迭代笔记 + CHANGELOG 面（零实测暴露零改动作弊登记——基线达标面 buildAll 万级 <1s 头注口径）；
4. **批 4 后续迭代施工面**（零触碰在册）：iter-2 C99（tab-state.ts——收集失败 7 例 + prefs-split-layout 16 错 + PREFS_VERSION 3→4 bump 受控）、iter-3 C101（weekly-stats.ts——9 例）、iter-4 C105（srs.ts/srs-service.ts——24 例 + SRS_VERSION 钉 + MCP 17→18 钉）、iter-5 C106（note-crypto.ts——10 例 + note:encrypt/note:decrypt 频道钉）；
5. **尾随空行归一面**（§4-⑤）：施工轮调度器接线时如消费面需字节级恒等（如 diff/校验场景）——分片前 trim 边界显式化登记候选（零本轮动作）。

## 10. RoleVerdict

**PASS** — 交付齐套：①virtual-list.ts（computeWindow §1.2 锁定面逐字）②viewer-chunk.ts（chunkBodyByBlocks 预决 I 独立落位）③constants.ts C100 追加段（VIRTUAL_OVERSCAN=5）④快照 b4-iter-1 含源文件镜像（iter-1g 教训承接——SHA256 双通道全等）⑤16/16 全绿证据（一次通过 + 桌面推演 23/23 前置互证）⑥台账 2150/2134/16 + tsc27（任务书「不变或减少」兑现）⑦本笔记。门禁全数合规：足迹恰 3 文件零 stray/零测试面触碰（SHA16 零漂移实证）/零新 IPC 零新依赖/零受保护面弱化/快照锚点完整。阻塞项：零。