# iter-5 施工轮迭代笔记 — C120 虚拟滚动接线 + C121 长文分片接线 + 实测基线三点 + 引导轻面（expert-team-21 收官件·批末）

> 日期：2026-12-25 ｜ 版本：0.20.0 保持不变（Phase 4 QA 轮 bump 0.21.0）｜ 冲突裁定权威：system-design.md §4/§5
> 批末定位：**expert-team-21 五迭代收官件**（iter-1 契约底座 → iter-2 批 2 → iter-3 批 3/SRS → iter-4 易用性/TabBar+分屏 → iter-5 本轮 = 保护位 C121 + 容量位 C120 + 实测基线三点 + 引导轻面 + batch5 终局裁定 + §7.4 零建确认）。
> 红绿相位：test-plan §3 iter-5 预期「红~10/绿~4」vs 实跑「红 3/绿 9+4」——纯核模块（list-window.ts / planChunks / constants 段）与测试件同轮落码致分布偏移，逐项登记「四、偏差登记」第 1 条（断言语义零偏离）。

## 一、快照自证（收尾机械核验——门禁纪律不信自报）

- **pre/ 镜像集**：施工前触碰面全量 9 文件按 repo 相对路径镜像（src/renderer/components/ItemList.tsx / components/ViewerEditor.tsx / components/__tests__/item-list-lock-badge.test.ts / components/__tests__/item-list-search.test.ts / lib/viewer-chunk.ts / lib/__tests__/bulk-pdf-plan.test.ts / lib/__tests__/virtual-list.test.ts / shared/constants.ts / shared/__tests__/batch5-contract-guards.test.ts）。
- **新建 3 件无 pre 态正确缺席**：src/renderer/lib/list-window.ts（新建纯核）+ src/renderer/lib/__tests__/viewer-chunk-schedule.test.ts + src/renderer/lib/__tests__/list-window.test.ts（新建测试件）——零触碰面零镜像语义。
- **收尾 diff 自证**（Git Bash find+cmp+diff 全 9 镜像逐一比对现状）：**恰好 6 文件与现状有差异 = 计划触碰面全集**；diff 合计 **+283/-24**（逐文件 +78/-13 ItemList / +107/-11 ViewerEditor / +34/-0 item-list-search / +33/-0 viewer-chunk / +23/-0 constants / +8/-0 batch5——纯 append-only 四件零删除行；ItemList/ViewerEditor 删除行 = 计划内替换面逐枚对账见「二、改动清单」）。**3 件受保护测试零差异自证**：item-list-lock-badge.test.ts / bulk-pdf-plan.test.ts / virtual-list.test.ts 与现状 cmp 零差异（接入点数=3 / palette 45 计数钉 / computeWindow 16 例保护面零触）。package.json / tsconfig.json / vitest.config.ts / shared/ipc.ts 不在触碰集（mtime 2026-12-24/12-10/12-23 零触——version=0.20.0 + 依赖零新增 + IPC 93 零新增机械自证）。
- **测量工具件**（design/.scratch/——零产品面零测试收集面）：iter5-baseline-measure.ts（242 行，AC-11 三点实测 + 长文纯函数面）+ iter5-render-proxy.mts（112 行，AC-09 渲染代理面）；诊断探针 probe-listall.mts 已删除（零残留纪律）。
- **镜像纪律**：中文文件写入全程 Write/Edit 工具；快照 = 施工前 cp 镜像零改写；真实库零触达（E:\tool\zsk 与 E:\tool\zsk\data 全程零读写——种子夹具全部 mkdtemp 临时目录注入，运行毕 rm 零残留）。

## 二、改动清单

### 新建（3 产品/测试文件 + 2 测量工具件）

| 文件 | 内容 |
|---|---|
| src/renderer/lib/list-window.ts | **行窗口布局纯核**（59 行——C120 接线承载件）：RowWindowLayout 接口（showPinTitle/padTop/padBottom/pinnedRange/restRange 五字段）+ layoutRowWindow(win, pinCount, titleHeight)——统一索引空间语义 [pinned(0..P-1), rest(P..P+R-1)]：pinnedTo=min(win.end,p) / pinnedFrom=min(win.start,pinnedTo) / restFrom=max(win.start−p,0) / restTo=max(win.end−p,0)；置顶组标题显隐 = showPinTitle: win.start===0 && p>0（窗口顶到列表顶才显示「置顶」标题——滚动后标题让位 padTop 吸收 titleOffset = win.start>0&&p>0 ? h:0）；p/h 全 Math.max(0,Math.floor) 钳位。头注登记：D-1 #6 落位 / virtual-list 同族纪律（纯函数零 react 依赖）/ computeWindow 16 例保护面零重复钉死（list-window.test 只钉布局面不重钉窗口算式） |
| src/renderer/lib/__tests__/viewer-chunk-schedule.test.ts | **A 档 6 例**（test-plan §3 iter-5 契约——C121 调度纯核）：例1 首屏分片决策（constants 30/25 值断言并入 + 85 块 → plan{30,85,3} + 首屏 slice=blockFixture(30)）/ 例2 增量队列计划 DI（[55,80,85] 序列 stub 调用数=batches + 终态 rendered=total）/ 例3 底部追加零跳动（前缀链 startsWith 逐批 + 全量 join=body 恒等）/ 例4 短笔记低于阈值（10 块 → {10,10,0} + stub 零调用）/ 例5 恰阈值边界（30 → batches 0；31 → batches 1）/ 例6 围栏跨分片原子（30 平段 + 内含空行围栏块 + 5 尾段 = 36 单元；围栏单元 index 30 含 fenceBlock verbatim + 首屏 slice 零 '```' + join 恒等） |
| src/renderer/lib/__tests__/list-window.test.ts | **A/B 档 6 例**（test-plan §3 iter-5 契约——C120 布局纯核 + D 档源码结构断言）：例1 置顶组恒顶+跨界切片（win{2,8} p=3 → showPinTitle false / padTop 242 / pinnedRange[2,3] / restRange[0,5]；start=0 → true；P=0 退化）/ 例2 切片边界四夹具（真实 computeWindow 顶/底/越界 scrollTop=99999/空库——底部 restRange[1]=10、越界 restRange[1]=10 实核定）/ 例3 spacer 透传（P=0 全量 toEqual + offset 面 padTop=526）/ 例4 非窗口化零变化（itemCount 6 → 全量 ranges）/ 例5 搜索分支窗口化面（源码字面量钉：visibleHits=allHits.slice(hitWin.start,hitWin.end) + iNotice<iMap + iSpacer 间隔链）/ 例6 renderNoteRow 零改动自证（region 内 badge badge-lock ×3 / key={note.meta.id} / isNoteLocked(locks, note.meta.id) 原样）——顶层 `await readFile(join(here,'..','..','components','ItemList.tsx'))` 源码读取（路径三级上跳修正登记偏差第 2 条） |
| design/.scratch/iter5-baseline-measure.ts | AC-11 实测工具（242 行——三规模档 1000/5000/10000 + 长文 2 万/5 万/10 万字档；mulberry32 SEED=20261225 确定性可复现；detUuid 确定性 UUID 生成——UUID_PATTERN 核验面；每点 3 跑 min/中位；档内 mkdtemp 注入 + rm 零残留；重组恒等 FAIL 即 throw） |
| design/.scratch/iter5-render-proxy.mts | AC-09 渲染代理工具（112 行——react-dom/server renderToString 无头代理；插件集 remarkGfm+rehypeRaw+rehypeCodeTables+rehypeHeadingAnchors 与 ViewerEditor 阅读管线同构；全量单次/首屏 30 块/单批 25 块/累计追加 Σ前缀四口径；同 SEED 夹具同源） |

### 修改（6 文件；repo 相对路径；收尾 diff 自证恰好此 6 件；+/- 为 diff 行数）

| 文件 | 增量 |
|---|---|
| src/shared/constants.ts | **+23/-0 纯插入**：VIRTUAL_OVERSCAN=:264 后新段「施工轮承载面落位（0.21.0 expert-team-21 iter-5 C120/C121）」——VIRTUAL_ROW_HEIGHT_COMPACT=64 / STANDARD=108 / LOOSE=116 / VIRTUAL_PIN_TITLE_HEIGHT=26 / VIEWER_FIRST_CHUNK_BLOCKS=30 / VIEWER_CHUNK_BLOCKS=25——各值附 CSS 估算推导注释（compact = padding 12 + 标题行 21.6 + meta 26 ≈ 64；standard ≈ + 摘要 2 行 clamp 37.2 ≈ 108；loose ≈ padding 28 ≈ 116；标题高 = padding 6+2 + micro 11px×1.6 ≈ 26）+ **rig 标定义务登记**（估算值 = 结构推算，Phase 4 rig 走查以实测校准——AC-09 先测后改义务承载） |
| src/renderer/lib/viewer-chunk.ts | **+33/-0 纯 append**：头注追加 iter-5 施工轮承载落位段（§5.5 裁定 = 族增补——调度器纯核落 viewer-chunk 族而非新文件）+ 文件末新导出 ChunkSchedulePlan 接口 {initialCount,total,batches} + planChunks(unitCount, firstN, chunkN)——Math.floor 钳位 + total≤first → {initialCount:total,batches:0} 否则 ceil((total-first)/per)；**D-1 机械对齐登记**：设计提案 chunks 形态 vs 落位 scalar 单元计数形态（见偏差第 3 条） |
| src/renderer/components/ViewerEditor.tsx | **+107/-11**（删除 11 行 = block-embed import 行扩族替换 / 2 处 effect 依赖行替换 / 渲染注释块+segments.map 块整体替换——计划内）：C121 长文分片接线——① import 扩族（splitBodyForEmbed 既有 + chunkBodyByBlocks/planChunks + 两常量）；② 模块级 groupRenderUnits(units, count)——连续 text 块 join('\n\n') 合并单管线组 / embed 原子独立组（稳态组序列 ≡ 段序列 → key 结构同构零漂移）；③ 调度块（segments memo 后）：units useMemo（embed 原子 push + text 经 chunkBodyByBlocks(seg.text,1) 展平）→ plan useMemo planChunks(units.length,30,25) → schedKey/renderedCount useState + **render-phase reset**（selected?.meta.id ?? null ≠ schedKey 时 setState 重置——React 派生自 props 模式零额外 commit 帧）→ chunkFull 判定 → requestIdleCallback(timeout 500)+setTimeout(16) 兜底双通道 tick（+VIEWER_CHUNK_BLOCKS 上限钳制）+ cancelled/cancelIdleCallback/clearTimeout 清理；④ fold replay effect 加 `if (!chunkFull) return;` 门 + 依赖扩 chunkFull；⑤ find effect 加 `if (!chunkFull) { setFindTotal(0); return; }` 门 + 依赖扩；⑥ 渲染面 segments.map → groupRenderUnits(units, renderedCount).map（embed → BlockEmbed / text → ReactMarkdown 同 props）；⑦ 头注追加 C121 承载落位行。代码行 ≈45（除注释）≤50 纪律达标。it13 六钉全存活（tab-state import / Props 接口 / noteId? 形 / 签名 / shouldLoadContent / noteId==null?storeEditing:false——batch5 12/12 绿自证） |
| src/renderer/components/ItemList.tsx | **+78/-13**（删除 13 行 = react import 行扩族 / visibleHits 声明行替换 / 2 处 section 标签行替换 / header 计数行 / 空态判定行 / 置顶-其余渲染块替换——计划内）：C120 虚拟滚动接线——(A) react import 扩 useLayoutEffect/useRef/type UIEvent；(B) 新 import（computeWindow/layoutRowWindow/四常量）；(C) 窗口化块（清理四件套 effect 后 ~:328）：rowHeight 密度三元映射（compact/standard/loose）+ listRef + scrollState useState{scrollTop,viewportHeight} + scrollRafRef + handleListScroll（**复合 onScroll**：previewEnabled 时 hidePreview() + rAF 节流 pendingRef 单在途 + setScrollState 同值零写守卫）+ no-deps useLayoutEffect 量测（identity-guarded setScrollState）+ rAF cleanup effect；(D) 搜索分支：allHits=filterHitsByAdvanced(...) → hitWin=computeWindow(...) → **`const visibleHits = allHits.slice(hitWin.start, hitWin.end);`（:27 字面量钉零改动接线——literal-stable 方式，受控登记见「五」）**；section 加 ref/onScroll/data-density；header 计数 allHits.length；空态 allHits.length===0；map 前后 padTop/padBottom spacer div（aria-hidden）；(E) 常规分支：restNotes 后 rowWin/rowLayout=layoutRowWindow(...) → section ref+onScroll → 渲染 padTop spacer → showPinTitle 时「置顶」标题 → pinnedNotes.slice(...).map(renderNoteRow(note,true)) → restNotes.slice(...).map(renderNoteRow(note,false)) → padBottom spacer → preview card。**C100 视觉零差分契约 verbatim 承载**：spacer 总高容器 + 零 absolute 定位 + append = 自然文档流推移零自动跟随（C100 batch4 契约逐字兑现——renderNoteRow 零改动 = list-window.test 例6 region 自证）。双 pane 分屏 = 两实例各自独立分片（per-instance 内聚——iter-4 预留面兑现） |
| src/renderer/components/__tests__/item-list-search.test.ts | **+34/-0 纯 append**：头注追加 iter-5 受控更新登记（**三点套法**：①锚点字面量零改动 = literal-stable 接线方式——「const visibleHits = allHits.slice(...)」以变量声明行整体替换原 `visibleHits` 派生行但 :27 锚点字面量形态零改动；②语义保持自证——切片语义 = 原全量渲染语义的窗口子集，全量命中集不变（header 计数/空态判定用 allHits.length 全量口径）；③行为例只增 +2）+ 新例2：「iter-5 窗口化行为例①」（chain iHeader<iNotice<iSpacer<iMap 源码顺序钉）+「iter-5 窗口化行为例②」（style={{ height: hitWin.padTop }} / padBottom 内联形态 + spacer 在 hint 后零碰撞） |
| src/shared/__tests__/batch5-contract-guards.test.ts | **+8/-0 纯 append**：it11 describe 前追加 iter-5 裁定执行终局登记注释——**裁定梯度消费面**：梯度①头注显式映射 = 保留位零指派（kbd-hints 例6 承载位）；梯度②test-plan §3 iter-5 行核验 = 零 it6 新建要求（分歧零）；**裁定 = 吸收登记零新建**——batch5 终态 = 12 例 + it6 归属登记（头注承载，append-only）；零 skip 零 todo 零新建（反作弊禁⑤） |

## 三、测试证据（全部实跑数——2026-12-25 施工收尾）

### 全量与基线

- **全量 vitest**：**134 文件 / 2300 收集 / 2300 过 / 0 败 / 0 pending** + **typecheck 0 错**（`npx vitest run` + `npx tsc --noEmit`，node v26.15.1；全量一次通过零返工）。
- **基线零回归**：iter-4 132 文件/2286 例全数保持通过（2300 = 2286 + 新增 14；134 = 132 + 新建测试文件 2 件）；零弱化零删减（item-list-search 删除 0 行纯 append；batch5 删除 0 行纯 append；ItemList/ViewerEditor 删除行 = 计划内替换面逐枚对账）。
- **新增 14 例**：viewer-chunk-schedule.test.ts 6（新建件）+ list-window.test.ts 6（新建件）+ item-list-search.test.ts +2 行为例（受控面）。
- **定向 6 文件 50/50 绿**：viewer-chunk-schedule 6 / list-window 6 / item-list-search 6（4 旧 + 2 新）/ virtual-list 16（computeWindow 保护面零触自证）/ item-list-lock-badge 4（接入点数=3 零触自证）/ batch5-contract-guards 12（it13 六钉存活自证）。

### 红绿相位（诚实披露）

- **红 3**（test-plan §3 iter-5 预期红面实数）：list-window 例5（搜索分支源码字面量——接线前不可见）+ item-list-search 新例①②（同上）。红证据 = 未接线态定向跑捕获（ENOENT 路径修正前的首轮红 + 修正后干净红——登记偏差第 2 条）。
- **绿 9 + 4**：viewer-chunk-schedule 6（纯核 viewer-chunk.ts planChunks/constants 段与测试件同轮落码——先建纯核后跑测试）+ list-window 例1②③④⑥ + item-list-search 旧 4 例。分布偏移 test-plan 预估（红~10/绿~4）——原因 = 纯核模块先行落码，非断言语义偏离（登记偏差第 1 条）。

### 实测基线三点（AC-11——种子夹具临时目录注入；真实库零触达）

环境：node v26.15.1 / Windows / mkdtemp 临时库 / SEED=20261225 可复现 / 每点 3 跑报中位（首跑含冷读暖机效应登记）。

| 规模档 | 总 CJK | listAll 中位 | buildAll 中位 | persist 中位 | reindexAll 端到端 | search('知识库',200) 中位 |
|---|---:|---:|---:|---:|---:|---:|
| 1000 条 | 566,405 | 111.9ms | 160.1ms | 115.3ms | 313.9ms | 33.21ms |
| 5000 条 | 2,845,407 | 555.3ms | 876.3ms | 349.0ms | 1797.6ms | 187.52ms |
| 10000 条 | 5,666,628 | 1105.8ms | 2146.0ms | 624.3ms | 4277.0ms | 375.48ms |

- 种子生成耗时参考：1000 条 431ms / 5000 条 2216ms / 10000 条 4312ms（批次并发写 200/批）。
- 读数解读：三档均无性能悬崖（线性区间内）；10000 条档 search 375ms = 大库响应可感但未触 AC 红线面；reindexAll = buildAll+persist+listAll 复合面参考读数。

### 长文分片纯函数面（AC-09 先测后改——接入前基线读数）

| 目标字数 | 实际 CJK | 块数（含围栏/表原子块） | plan | 逐块分片 | 首屏 join | 重组恒等 |
|---|---:|---:|---|---:|---:|---|
| 20,000 | 20,086 | 220 | {30,220,8} | 0.63ms | 0.003ms | PASS |
| 50,000 | 50,135 | 514 | {30,514,20} | 0.34ms | 0.003ms | PASS |
| 100,000 | 100,094 | 1055 | {30,1055,41} | 0.56ms | 0.003ms | PASS |

### 渲染面代理（AC-09——react-dom/server renderToString 无头代理；浏览器 commit/paint 面 = rig 走查承载）

| 目标字数 | 实际 CJK | 块数 | 全量单次 | 首屏(30块) | 占比 | 单批(25块) | 累计追加 Σ前缀 |
|---|---:|---:|---:|---:|---:|---:|---:|
| 20,000 | 20,046 | 206 | 26.9ms | 2.2ms | 8.3% | 2.0ms | 48.6ms |
| 50,000 | 50,060 | 525 | 16.8ms | 1.4ms | 8.6% | 0.9ms | 171.8ms |
| 100,000 | 100,063 | 1049 | 37.0ms | 1.0ms | 2.6% | 0.7ms | 631.6ms |

- **首屏收益**：首屏渲染占比 2.6%~8.6%（100k 档 37.0ms → 1.0ms = 37 倍缩减）；单批增量 0.7~2.0ms = 空闲 tick 成本可忽略。
- **O(ticks×content) 重解析代价面（诚实量化——回滚候选登记）**：累计追加 Σ前缀 = 48.6/171.8/631.6ms vs 全量单次 26.9/16.8/37.0ms——100k 档累计代价 ≈ 全量的 17 倍（631.6/37.0）。根因 = bodyComponents 闭包恒等不稳定零 memo 化 → 每 tick 全前缀重解析（增量批仅渲染新增部分但 ReactMarkdown 调用按组全量重 parse）。**此为回滚候选面**：若 Phase 4 rig 走查实测浏览器面收益不抵此代价，回滚 = 恢复全量单调用（接线面 6 文件可整体 revert——viewer-chunk.ts/list-window.ts 纯核零依赖保留）。裁定依据 = 首屏 37 倍收益 vs 累计 17 倍代价的权衡面登记， rig 实测裁决权移交。
- 夹具偏差登记：render-proxy 与 baseline-measure 的 generateBody 同 SEED 同参数但块数微差（206 vs 220 / 525 vs 514 / 1049 vs 1055）——baseline-measure 含 PUNCT_POOL 标点注入分支（rnd() 消耗流偏移），render-proxy 无该分支；两者各自确定性可复现，互不影响（登记偏差第 8 条）。

### 引导轻面（§9.2 空态词族全表动作引导审计——零结构增量）

- **EmptyState 调用面实读 = 20 处 / 14 文件**（设计 §9.2 表列 17——实读 20 分歧登记偏差第 5 条）：AiPanel(2) / CalendarView(1) / CommandPalette(1) / DatabaseView(1) / FilterPanel(1) / HistoryPanel(1) / ItemList(5) / NoteAttributesSection(1) / RelatedPanel(1) / ReviewView(2) / Sidebar(1) / TemplateDialog(1) / ViewerEditor(1) / WeeklyView(1)。
- **新增两词族零改动自证**（iter-2/iter-3 已建承载面）：WeeklyView「本周还没有动静 / 新建一条笔记，或随机回顾已有笔记，让本周的计数动起来」+ [新建笔记][随机回顾] 双钮；ReviewView「今天没有要复习的卡片 / 在笔记正文中以 srs 围栏块标记卡片，到期后系统会安排复习」+ 零动作（R11）——均与 §9.2 表 verbatim 一致。
- **既有词族漂移登记**（源码面权威零触，偏差第 6 条）：§9.2 表引既有文案为近似（如 §9.2「创建你的第一条笔记，或导入现有 Markdown 文件」vs 源码「新建第一条笔记，或导入已有的 Markdown 文件」；回收站「删除的笔记会移到这里，随时可以恢复」vs 源码「删除的笔记会移入这里，可随时恢复」）——**源码面为权威，零触零回改，漂移事实登记**。
- **C122 三通道一致性核验**：? 键（shortcut-table.ts:391）→ palette（commands.ts:687-692 'help.open'）→ StatusBar :105 status-link——三通道同 store.set({shortcutHelpOpen:true}) 同信号源，零漂移。
- **§7.4 会话指示位**：**零施工确认**——StatusBar「复习中/连对」grep 零命中（iter-3 handoff #5 / iter-4 handoff #5 承接 = Backlog 登记确认承载于本笔记「六」，零代码面）。
- **StatusBar 引导文案定稿**：零结构增量——:91-95 due title / :105-107 shortcut title 均 §7.5 verbatim 现状零触自证。

### 机械扫描（反作弊五禁 + P0 三禁——零命中自证）

- **反作弊**：新测试件零 skip/todo/only/xit/xdescribe（grep 零命中）；零裸 any（ItemList/ViewerEditor/list-window/viewer-chunk grep 零命中）；零 toMatchSnapshot 新增；断言零弱化（精确计数/字面量钉全保留）；tsconfig/vitest.config/package.json 零触。
- **P0**：emoji 零命中（6 修改文件 added 行 + 3 新建文件全文）；裸 hex/rgba 零命中（本轮零 CSS 类新增——spacer 全内联 style height 值 = C-20 tokens.test 结构值豁免族合法面，width/height 内联样式先例承载）；紫粉渐变零命中；icon-paths 30 名锁定零新增（ItemList/ViewerEditor 改动面零 Icon 调用增量）。

## 四、偏差与文档分歧登记（文档冲突以 system-design §4 为准——逐项不静默）

1. **红绿相位分布偏移**：test-plan §3 iter-5 预估「红~10/绿~4」vs 实跑「红 3/绿 13」——纯核模块（list-window.ts / planChunks / constants 段）与测试件同轮落码（先建纯核后跑测试），非断言语义偏离；batch5 头注 iter-1「源码先行 + 测试即绿」同谱先例纪律承接。
2. **list-window.test 源码读取路径**：初版 `join(here,'..','ItemList.tsx')` 自 lib/__tests__ 解析为 lib/ItemList.tsx（不存在）→ 收集 ENOENT 红；修正 `join(here,'..','..','components','ItemList.tsx')` 三级上跳——红证据重捕获干净（修正前后两轮证据均在册）。
3. **planChunks 形态 D-1 机械对齐**：设计提案 chunks 数组形态 vs 落位 scalar 单元计数形态 {initialCount,total,batches}——viewer-chunk.ts 文件末注释登记；调度消费面（ViewerEditor tick）只读三标量零数组语义，机械等价。
4. **§5.2 首屏/增量常量张力**：30/25 双常量 vs §5.2 单一分片尺寸表述——裁定 = 双常量承载（首屏 30 块保上下文完整性 + 增量 25 块保 tick 粒度），constants 段注释登记推导。
5. **EmptyState 调用面 20 vs 17**：§9.2 表列 17 处 vs 实读 20 处/14 文件——实读为准（表设计时点 vs 现状漂移），分歧登记零回改。
6. **§9.2 既有文案近似引用**：表内既有词族为近似转写 vs 源码逐字——源码面权威零触，漂移事实登记（见「三、引导轻面」）。
7. **constants 行高为结构估算**：64/108/116/26 = CSS 推算非实测——rig 标定义务登记（AC-09 先测后改：Phase 4 rig 走查以实测校准，偏差超 ±20% 须回改常量）。
8. **测量夹具双脚本块数微差**：见「三、渲染面代理」夹具偏差登记（PUNCT_POOL 分支消耗流差异）。
9. **:27 锚点字面量处置**：item-list-search.test.ts:27 源码字面量钉 = 本轮唯一受控例外候选——**以 literal-stable 接线方式消解**（「const visibleHits = allHits.slice(hitWin.start, hitWin.end);」替换原派生行但锚点字面量形态零改动），三点套①「锚点字面量零改动」零执行登记（无需改钉）——受控登记见「五」。
10. **CHANGELOG 顺延登记**：expert-team-21 iter-1~4 先例 = 零 CHANGELOG 条目（迭代内零发布动作）；本轮实测数据入本笔记 + test-ledger——CHANGELOG 顺延至 Phase 4 QA 轮 0.21.0 统一承载，登记决策于此。
11. **§8 增长表口径**：设计预估累计 ~2286（iter-5 批末）vs 实际 2300——实际自 iter-1 起持续超前设计预估（预估表 = 契约设计面，其自身注记「实际以实跑为准」），登记不调整。
12. **resize 陈旧性**：scrollState 量测挂载时一次（no-deps useLayoutEffect）——容器 resize（窗口缩放/密度切换）不自动重测量 = 已知陈旧面；rAF 滚动重测在位（滚动即刷新）；密度切换经 rowHeight 重算窗口边界自洽。登记为 Phase 4 rig 走查观察项（ResizeObserver 增补 = 候选非本轮义务）。

## 五、受控登记执行记录

### :27 字面量钉三点套法执行（本轮唯一受控例外候选——以零改动方式消解）

| 点 | 要求 | 执行结果 |
|---|---|---|
| ① 锚点字面量零改动 | 优先 literal-stable 接线方式 | **达成**——`const visibleHits = allHits.slice(hitWin.start, hitWin.end);` 整行替换原 visibleHits 派生行，:27 锚点字面量 `const visibleHits` 声明形态零改动（grep 原字面量零命中变化）；三点套①零执行登记（无需动钉） |
| ② 语义保持自证 | 切片 = 原语义窗口子集 | 达成——全量命中集不变（header 计数/空态判定 = allHits.length 全量口径）；visibleHits = 窗口子集仅供渲染 map；C100 零差契约 spacer 总高容器承载 |
| ③ 行为例只增 | 可增则增 | 达成 +2（item-list-search 新例①②——源码顺序链钉 + spacer 内联形态钉）；旧 4 例零改动 |

### batch5 it6 终局裁定执行（编排者已裁定——吸收登记零新建）

- **裁定梯度消费**：梯度①头注显式映射 = 保留位零指派（batch5 头注映射清单 it6 从未显式指派——kbd-hints 例6 运行时承载位）；梯度②test-plan §3 iter-5 行核验 = 零 it6 新建要求；**裁定 = 吸收登记零新建**。
- **执行**：batch5-contract-guards.test.ts +8/-0 纯 append 注释（裁定梯度 + it6 归属登记 + 反作弊禁⑤自证）——**batch5 终态 = 12 例（零新增例）**；零 skip 零 todo 零新建测试件。

### 契约面对照（收口——五迭代终值）

| 契约面 | iter-4 终值 | iter-5 终值 | 增量 |
|---|---|---|---|
| IPC 频道 | 93 | 93 | 零 |
| palette 动作 | 45（顶格） | 45 | 零（上限零新增动作红线达成） |
| overlayOpen 名单 | 21 | 21 | 零（引导轻面零浮层——零 tour 纪律） |
| SRS_VERSION | 1 | 1 | 零 |
| PREFS_VERSION | 4 | 4 | 零 |
| package.json version | 0.20.0 | 0.20.0 | 零（Phase 4 bump 0.21.0 承载） |
| 依赖 | 零新增 | 零新增 | 零（package.json mtime 零触） |
| icon-paths 名族 | 30 | 30 | 零（零新 Icon 调用） |
| CSS 类 | 既有族 | 既有族 | 零（spacer 全内联 style——C-20 结构值豁免族） |

### 扩展面注册三点（S4 候选——零预建确认）

iter-4 handoff #8 三点承接零施工确认：① paneB 用户手势面（setPaneBInSession 数据面已承载）；② split-divider 拖拽把手（ratio clamp + setSplitEnabled 编排已承载——UI 手势面零建）；③ TabBar 溢出下拉（more-horizontal 图标名需独立裁定——§5.4 否决论证在册 S4 预登记零激活）。**F-1 扫描成本面 DO NOT touch 确认**（srs:due/list_due_cards 拉取时点扫描语义——零实测热点零预优化）。

## 六、批末收束注记（五迭代全量对账——expert-team-21 终局）

### 台账演进（docs/test-ledger.md 五行全链）

| 迭代 | 文件 | 收集 | 过 | 败 | tc 错 | 定位 |
|---|---:|---:|---:|---:|---:|---|
| baseline | 124 | 2200 | 2200 | 0 | 0 | v0.20.0 QA 基线 |
| iter-1 | 128 | 2224 | 2224 | 0 | 0 | 契约底座（batch5 4 例起 + kb-wrap + kbd-hints + note-key-dialog） |
| iter-2 | 129 | 2235 | 2235 | 0 | 0 | 批 2（weekly AC-04 + prefs F-2 + canary） |
| iter-3 | 131 | 2273 | 2273 | 0 | 0 | 批 3/SRS（review-session 16 + srs-due-hint 6 + F-1 死端闭合） |
| iter-4 | 132 | 2286 | 2286 | 0 | 0 | 易用性（TabBar C115 + split C116/D6 + view.split 受控 44→45） |
| **iter-5** | **134** | **2300** | **2300** | **0** | **0** | **收官件（C120/C121 接线 + 实测三点 + 引导轻面 + batch5 终局）** |

五迭代净增：+10 文件 / +100 例（2200→2300）/ 零败零回归全程；受控增量仅 iter-4 view.split（palette 44→45）一处 + 本轮 :27 字面量钉 literal-stable 消解（零实际改动）。

### 契约面终态表（五迭代累计——Phase 4 QA 交接基线）

IPC 93 / palette 45（顶格——下轮动作增量需新 D 裁定 + 三点套双钉联动）/ overlayOpen 21 / SRS_VERSION=1 / PREFS_VERSION=4 / version 0.20.0（待 Phase 4 bump）/ 依赖零新增 / icon-paths 30 / tokens 13 / shortcuts 131 / tab-state 纯核 7 / batch5 12 例终态。

### OPEN Backlog（S4 候选——零预建登记）

1. **扩展面三点**（iter-4 handoff #8）：paneB 手势面 / split-divider 拖拽把手 / TabBar 溢出下拉——数据面/编排面均承载，UI 手势面待独立裁定。
2. **§7.4 会话指示位**：「复习中 {done}/{total} · 连对 {n}」归 StatusBar 右组到期位邻位（it10 顺序钉邻位预留）；数据面在位（gradedCount/lastGrade 连对可派生）——DO NOT build 确认，Backlog 登记承载。
3. **F-1 扫描成本面**：拉取时点扫描 O(notes)——零实测热点，note:list 泵联动注册演进候选仅登记。
4. **rig 标定义务**：constants 行高四值（64/108/116/26）结构估算 → Phase 4 rig 实测校准（偏差 ±20% 须回改）。
5. **O(ticks×content) 回滚候选**：长文分片累计重解析代价面（100k 档 17 倍）——rig 实测浏览器面收益/代价裁决；回滚路径 = 6 文件整体 revert 纯核保留。
6. **resize 重测量**：scrollState 挂载时一次量测陈旧面（滚动重测在位）——ResizeObserver 增补候选。

### rig 走查义务（E 档汇总——Phase 4 QA 承载）

- C120：.list-column 滚动容器实滚 + rAF 节流手感 + 置顶组标题显隐滚动态 + spacer 总高与真实行数一致性（密度三档行高校准）。
- C121：长文 2 万/5 万/10 万字档浏览器首屏 vs 全量渲染对比（代理面 37 倍收益的浏览器面验证）+ 空闲 tick 增量追加零跳动目检 + 分屏双实例独立分片行为。
- AC-09 复测：接入后渲染读数对比本笔记代理面基线（先测后改闭环）。
- AC-10/AC-11：大库响应（10000 条档 search 375ms 参考）+ 三点实测复测口径对齐。

### AC-G1~G5 批级就绪度（test-plan §2.1——Phase 4 QA 入口判定）

- **G1 契约零漂移**：就绪——IPC 93/palette 45/overlayOpen 21/SRS=1/PREFS=4/version/deps 全表零增量（「五」对照表机械自证）。
- **G2 测试全绿**：就绪——134/2300/0 败 + tsc 0 错（本笔记「三」实跑数）。
- **G3 保护位纪律**：就绪——C121/C120 视觉零差契约 verbatim 承载（C100 spacer 总高容器 + 零 absolute）+ 测量登记 + 回滚候选诚实披露（「三」渲染面 O(ticks×content) 量化）。
- **G4 真实库零触达**：就绪——种子夹具全 mkdtemp 临时目录（E:\tool\zsk 与 data 零读写机械自证）+ 测试零真实网络（window.kb 信封桩/内存夹具/源码 readFile）。
- **G5 交付物齐备**：就绪——源码 src/ + 快照 snapshots/iter-5/（pre/ 9 镜像 + 本笔记）+ test-ledger 六行 + 本批末收束注记。

## 七、Phase 4 QA 交接

1. **基线**：134 文件/2300 例全绿 + tsc 0 错（0.20.0 终态）——QA 轮以此为对照基线，bump 0.21.0 时 CHANGELOG 统一承载（iter-1~5 顺延决策登记「四」第 10 条）。
2. **受保护面清单**（QA 零触纪律承接）：siyuan 192 / note-service 30 / ipc-contract 59 / lock-badge 接入点数=3 / bulk-pdf 45 顶格钉 / tab-state 7 / shortcuts 131 / prefs 族 / srs 族 / weekly 族 / batch5 12 例终态 / virtual-list 16 例 / tokens 13 / icon-governance。
3. **测量数据载体**：本笔记「三」四表（三点实测/长文纯函数/渲染代理/扫描）+ .scratch 两工具件可复现（SEED=20261225）。
4. **rig 义务移交**：「六」rig 走查义务四条 + 回滚候选裁决权 + 行高校准义务。
5. **已知诚实面**（QA 复核勿误判为缺陷）：resize 陈旧量测（「四」第 12 条）/ O(ticks×content) 累计代价（回滚候选在册）/ §9.2 文案近似引用漂移（源码权威）/ EmptyState 20 vs 17（实读为准）/ 测量夹具双脚本块数微差（各自确定性）。
