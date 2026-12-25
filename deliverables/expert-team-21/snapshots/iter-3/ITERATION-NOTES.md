# iter-3 施工轮迭代笔记 — ReviewView 闪卡复习 + F-1 死端链修复（expert-team-21 易用性专项）

> 日期：2026-12-25 ｜ 版本：0.20.0 保持不变（Phase 4 bump 0.21.0）｜ 冲突裁定权威：system-design.md §3
> 快照：本目录 pre/ = 施工前 38 文件镜像（11 触碰面 + 27 锚点/守护/零触面，MISSING=0）；新建 5 件
> （review-session.ts / srs-due-hint.ts / ReviewView.tsx / review-session.test.ts / srs-due-hint.test.ts）
> 无 pre 态正确缺席。
> 收尾 diff 自证（机械核验 find+cmp 全 38 镜像）：恰好 11 文件与现状有差异 = 计划触碰面全集
> （srs-service.ts / srs-service.test.ts / ipc-handlers.ts / tools-read.ts / kb.ts / kb-wrap.test.ts /
> CalendarView.tsx / ItemList.tsx / StatusBar.tsx / global.css / batch5-contract-guards.test.ts），
> 其余 27 文件（守护测试/零触面/锚点/package.json/tsconfig/vitest.config）零 diff——改动精确 scoped 自证。

## 一、改动清单

### 新建（5 文件；含 2 新测试文件）

| 文件 | 内容 |
|---|---|
| src/renderer/lib/review-session.ts | C105 复习会话五态信号源（277 行——§3.3 契约五态 idle/cardFront/cardBack/graded/sessionDone 零第六态；C-19 信号源族同构 note-key-dialog 先例：状态直持 + listeners Set + notify 快照迭代防御 + setState 八键等值守卫 + useSyncExternalStore hook）。openReviewSession 净态重拉（fetchSeq 序列号竞态防线 + limit 缺省上界主侧承载）/ fetchDueTotal 轻拉（limit=1 仅取 total——idle-only 写入 + 失败静默）/ flip / grade（busy 单 flight + cardBack 专属 + 值域运行时防御 + NotFoundError stale 跳过前进 + 其余失败停留 + retryLastGrade lastAttempt 记忆面）/ advance（graded 停留窗 1.5s 定时器或提前）/ abort（busy 期零响应 + total 保留零清）。头注承载 AC-G5 局部键登记义务（1/2/3/Space/Enter/Esc = 组件局部 keydown 非注册面）+ 零 store 触碰（statusMessage 承载面 = ReviewView 组件 effect） |
| src/renderer/lib/srs-due-hint.ts | 到期位/排期披露文案纯函数（36 行——buildDueHintText「今日 {n} 卡待复习」N≤0/非整数 → null 零渲染；formatNextDueLabel ISO yyyy-MM-dd 纯字符串切片 →「M月d日」零 Date 解析 + 值域防御 null；§8 文案单点纪律 video-task 同族） |
| src/renderer/components/ReviewView.tsx | C105 闪卡复习视图组件（367 行——分支体外提 ItemList weekly 后插 §3.6）。会话面三段屏（表面头组头+进度微行+[退出复习] flex-wrap / 卡面 --surface+1px --border+--radius-lg+padding --space-3xl+max-width 320px / 键位提示 .kbd×3）；局部 keydown 分派（1/2/3 评分 + Space/Enter 翻面/提前前进 + Esc 中止——按钮聚焦原生激活优先去重 + busy 零效果 + preventDefault/stopPropagation 局部消费零 window 级监听）；五面渲染（idle 加载轻文本「正在加载队列…」/ idle+error 近场 form-hint-error+[重试] / sessionDone 空态 R11 逐字与完成面判别 total===0&&gradedCount===0 / 卡面 cardFront/cardBack/graded）；加密卡边界卡面（questionExcerpt null → noteTitle+「笔记已加密——解锁后复习」+[解锁查看] openNoteKeyDialog 同信号源——零评分行零[显示答案]零密文渲染）；answer 面 parseSrsCards 直解（store 内存 body 优先 + kb.readNote 回退——三端同源声明承载面）；排期轻提示/错误分类 statusMessage 组件 effect 承载；焦点回还（挂载 activeElement 记录 + 退出恢复） |
| src/renderer/lib/__tests__/review-session.test.ts | B 档 16 例（test-plan 计划 14 + 只增追加 2——例15 评分失败双路径 §3.7-4/§4.6、例16 fetchDueTotal 轻拉 §3.3；window.kb 信封桩 kb-wrap 先例同款 + beforeEach abort 复位纪律 + vi.useFakeTimers 停留窗自动前进 + 双跑同构 tab-state it4 同纪律 + 源码扫描零注册面自证） |
| src/renderer/lib/__tests__/srs-due-hint.test.ts | A 档 6 例（test-plan 计划 4 + formatNextDueLabel 追加 2——N=0/负/非整数 null、N>0 逐字、N=1 单数、SRS_DUE_MAX 200 边界、合法 ISO 去零、非法形态值域防御） |

### 修改（11 文件；repo 相对路径；收尾 diff 自证恰好此 11 件；+/- 为 diff 行数）

| 文件 | 增量 |
|---|---|
| src/core/srs-service.ts | **F-1 修复核心（案 B）**（+53/-3——删除 3 行全部为头注「写权限纪律」段重写为双端同谱口径）：新方法 registerCardsFromMark(noteId, body, todayISOStr)（grade() 与 reconcileNote() 之间插入）——parseSrsCards 文档序遍历，已存在 cardId 零触碰（既有进度保全），新卡缺省形注册（repetitions=0/EF=2.5/interval=0/nextDue=今日/lastGrade=null/lapses=0），registered>0 时 fire-and-forget enqueuePersist；加密 body='' 零围栏天然排除（AC-06 数据面零额外判别代码 §3.7-1）；Anki 语义「标记即注册」 |
| src/main/ipc-handlers.ts | srs:due handler 注册调和装配（+12/-3——删除 3 行为块注释更新）：byId Map 构建后、active 过滤前插入 `for (const n of notes) ctx.services.srs.registerCardsFromMark(n.meta.id, n.body, today)`——F-1 死端链闭合（注册先于过滤：新标记卡当日入队）；srs:grade dueRemaining 零改动（§3.2-4 确认） |
| src/mcp/tools-read.ts | list_due_cards 同构闭合（+7/-0）：与 ipc srs:due 同位置同形态注册循环（C94 双端同源——MCP 端 :528 缺口消除）；工具 description「零写入」措辞零改动（设计零触面；注册 = 侧车调和写面以行内注释登记） |
| src/renderer/api/kb.ts | srs 族双包装（+20/-0——clipSave 后新小节）：srsDue(limit?) → SrsDueResult（limit 缺省载荷 {} 零 limit 键——上界单一来源主侧 normalizeSrsLimit/SRS_DUE_MAX 承载）+ srsGrade({cardId, grade}) → SrsGradeResult（设计定稿签名逐字 §3.4）；shared/ipc 类型导入扩 SrsDueResult/SrsGradeResult + shared/srs SrsGrade type import |
| src/renderer/components/CalendarView.tsx | ViewModeSwitch 四段→五段（+12/-9——删除 9 行 = doc comment 八行重写 + weekly 段行尾逗号追加）：segments 追加 `{ mode: 'review', label: '复习视图' }`（段标签 = palette view.review label 逐字 commands.ts:207）；doc comment 四段→五段 + iter-3 落地登记；ListViewMode 类型域 'review' shared/types.ts:189 iter-2 F-2 已扩——类型面零再触 |
| src/renderer/components/ItemList.tsx | review 分支（+16/-0——weekly 分支后、普通列表注释前 §3.6 插入点）：`if (viewMode === 'review')` 分支 = ViewModeSwitch 五段单控件 header（weekly 分支同构形态）+ `<ReviewView />`；ReviewView import（WeeklyView import 后）；badge-enc 三分支/badge-lock 计数 3/接入点数钉零触碰（it4 绿守护自证） |
| src/renderer/components/StatusBar.tsx | 到期位（+24/-0）：summaryGen 条件块后、快捷键链接前插入（DESIGN §7.1 右组顺序钉）——`session.total > 0` 条件渲染 `<span className="status-item" title="命令面板可打开复习视图">{buildDueHintText(session.total)}</span>`（C-8 零点击语义纯文本零 onClick；AC-06「When 到期卡数>0」逐字零值不显示）；useReviewSession total 切片消费（单信号源双消费者）+ 挂载 effect fetchDueTotal 一次轻拉（零轮询）；MCP 末位零触 |
| src/renderer/styles/global.css | EOF 追加位 .review-session 族 14 规则（+119/-0——§9.4 枚七六枚设计命名 + 构造侧微调命名承载：.review-session/.review-header/.review-title/.review-progress/.review-card/.review-status/.review-status-dot×3/.review-note/.review-actions/.review-grade-row/.review-keys）；全引既有 token 零新色值零裸 hex（surface/border/radius-lg/--space-3xl/--space-lg/--space-md/--space-sm/组头四 token/font-size-micro/text/text-dim/text-faint/--ok--warn--danger 色点）；结构值豁免（8px 色点 sync-dot 先例/320px max-width/1px 边框）；token 分区 L11-303 零插入零既有规则改动 |
| src/core/__tests__/srs-service.test.ts | F-1 行为例**只增** +8（+142/-0——新增 describe「iter-3 F-1 注册链 registerCardsFromMark」：新卡注册缺省形/多卡 ordinal 文档序+空围栏跳过/重复注册幂等/零围栏零注册+零落盘/加密占位空 body 零注册/注册后 getDue 含新卡/F-1 死端链闭合 NotFoundError→注册后 grade 可达/注册落盘读回 waitForPersistedCard 有界等待 helper）；既有 9 例零触碰零弱化（srs-service.test 9 例受保护基线） |
| src/renderer/api/__tests__/kb-wrap.test.ts | iter-3 扩展 +4（+109/-1——唯一删除行 = installWindowStub 桩初始化尾行加逗号延展：共享桩 srsDue/srsGrade 频道加性挂载，iter-1 例1-例4 测试体零编辑零弱化）：例5 srsDue 两形态透传（缺省 {} 零 limit 键/显式 {limit:1}）+ SrsDueResult 全形状落地；例6 srsGrade 三档载荷透传 + SrsGradeResult 落地；例7 srs 错误信封（NOT_FOUND stale 词族/VALIDATION/INTERNAL → KbError）；例8 四包装存在性（batch5 it1/it2 联动） |
| src/shared/__tests__/batch5-contract-guards.test.ts | iter-3 canary +4（+64/-0——append-only 新 describe「批 5 iter-3 契约守护」）：it2 kb srs 双包装签名 + api().srsDue/srsGrade 频道形状 + preload :124-125 白名单在位；it8 review-session 五态类型域 + C-19 三件套 + kb 导入 + 零 addEventListener；it9 ItemList review 分支 + ReviewView import + ViewModeSwitch 第五段 + commands setViewMode('review')；it10 StatusBar 到期位（信号源/文案纯函数/total>0 条件/挂载轻拉/C-8 零点击 span 形状/右组顺序 index 钉 + MCP 末位零触）；iter-1 it1/it3/it4/it5 + iter-2 it7 七面零触碰（全绿自证） |

## 二、测试证据（全部实跑数——2026-12-25 施工收尾）

- **全量 vitest**：131 文件 / 2273 收集 / 2273 过 / 0 败 / 0 pending + **typecheck 0 错**（`npx vitest run` + `npx tsc --noEmit`，便携 node v26 PATH 前缀；一次通过零返工）。
- **基线零回归**：iter-2 129 文件/2235 例全数保持通过（2273 = 2235 + 新增 38；131 = 129 + 新建测试文件 2 件）；零弱化零删减（三测试文件 diff 删除行 = srs-service.test 0 / batch5 0 / kb-wrap 1 = 桩初始化行加逗号延展——测试体零删改）。
- **新增 38 例**：srs-service +8（F-1 注册链，9→17）+ review-session 16（新建件）+ srs-due-hint 6（新建件）+ kb-wrap +4（4→8）+ batch5 +4（it2/it8/it9/it10，5→9）。
- **受保护族实跑绿**：srs.test 15（三端同源零改动消费）/ srs-service 17（9 受保护 + 8 只增）/ siyuan 192 / note-service 30 / ipc-contract 59 / shortcuts 131 / bulk-pdf-plan 44 计数钉 / item-list-lock-badge 4（接入点数=3 钉零漂移）/ icon-governance 20 / batch4-contract-guards（IPC 93/SRS_VERSION=1 钉）/ tokens 13 / prefs 族 82 / weekly 族 16——全数在全量 2273 绿内零触碰。
- **F-1 死端链闭合验证**：srs-service.test 例「F-1 死端链闭合」——存在性检查 NotFoundError → 注册后 grade 可达（死端链「grade 唯一写点 ← 存在性检查抛 ← reconcileNote 仅剪枝 ← getCards 零注册 = 零卡」四环闭合自证）；ipc srs:due 与 MCP list_due_cards 双端装配同构（C94 双端同源——同夹具同注册语义）。
- **AC-05 链路机械验证**（单元/结构级——E 档 rig 全链走查归 QA 轮）：标记 srs 围栏 → registerCardsFromMark 注册（srs-service 例1/6）→ srs:due 队列（review-session 例2 形状透传）→ ReviewView 卡面（it9 分支在位 + 卡面渲染面）→ grade 1/2/3（例4 三档透传 + GRADE_KEY_TO_LINE 映射）→ 终泵 dueRemaining 回写（例4/6）→ 排期披露 formatNextDueLabel（srs-due-hint 例5 + ReviewView statusMessage effect）；Esc 中止零确认（例8）；空态 R11 逐字（例7 + ReviewView 文案面逐字断言源）。
- **AC-06 验证**：到期位 buildDueHintText total>0 条件（srs-due-hint 例1-4 + it10 结构钉）；单信号源双消费者（useReviewSession——卡面队列 + StatusBar 计数同源零漂移）；密文卡零入队数据面（srs-service「加密占位空 body 零注册」例 + review-session 例10 透传零判别）；边界卡面披露（ReviewView questionExcerpt null 分支——零密文渲染）。
- **反作弊五禁扫描（机械核验）**：新测试文件零 skip/only/todo（grep 零命中）、零裸 any（grep 零命中——例9 档外值以 string 宽化 cast 承载非 any）、零 toMatchSnapshot；tsconfig.json/vitest.config.ts/package.json 与快照零 diff（version=0.20.0 + 依赖零新增）；CSS 新族零裸 hex 零新色值（3-8 位 hex 正则零命中）；触碰源文件 emoji 区段零命中（P0-1——图标 = Icon check-square 既有名唯一出口，icon-paths 30 名锁定零新增）；紫粉渐变零命中。
- **零真实网络零真实库**：测试全走 window.kb 信封桩/内存夹具/源码 readFile（E:\tool\zsk 与 data 目录零读写——grep 零命中）；AI 密钥 safeStorage 面零触碰。
- **台账**：docs/test-ledger.md 追加 iter-3 行（131/2273/2273/0/0）。

## 三、偏差与文档分歧登记（文档冲突以 system-design §3 为准——逐项不静默）

1. **again 档会话内重注入（batch4 §4.4 vs system-design §3.3）**：batch4 DESIGN §4.4「again → 该卡重进今日队列（会话局部队列再注入，total 分母诚实增）」；system-design §3.3 = SM-2 简化调度权威——again lapse（reps=0/interval=1/lapses++/EF 不变）→ nextDue=明日，**离队不重现**。裁定 = §3.3 权威（again 明日再评——排期面诚实）；batch4 §4.4 分歧登记。测试承载：review-session 例4 档一 again 终泵回写。
2. **状态键第 8 枚 error（设计七键 vs 承载面需要）**：§3.3 七键（phase/queue/cursor/total/gradedCount/busy/lastGrade）+ 追加 `error: string | null`（test-plan 例14「会话态披露标记」+ DESIGN §4.7 近场错误面承载——「队列加载失败」/「评分保存失败」词族单点）。phase 五态零增（loading = idle+fetching 组件面判别承载）。
3. **零到期 → sessionDone 非 idle**：test-plan 例7「idle + 空标记」= 设计侧速记；§3.3/§3.5 权威 = 零到期拉取 → sessionDone（total=0 + gradedCount=0 = 空态判别面 R11 单面收敛——srs:due 数据面不可区分「零卡」与「有卡零到期」诚实收敛）。review-session 例7 按权威口径断言 + 头注分歧登记。
4. **stale 评分（NotFoundError）静默跳过**：§3.7-4「跳过该卡 + 队列前进 + statusMessage 一次性轻提示词族（『复习队列中存在加密笔记，已跳过』——文案设计师面定稿让渡）」——实施 = 跳过前进（cursor+1 零中止）+ **gradedCount 零虚增** + error 零披露（静默）；轻提示词族承载面让渡登记（跳过前进即诚实行为——文案面设计侧未定稿零自创）。非 stale 失败 = 停留 cardBack + error 近场 + retryLastGrade（§4.6 双口径收敛）。
5. **statusMessage 写入承载面**：review-session 零 store 触碰（信号源壳纯净 + 测试面 window.kb 桩独租零 store 单例污染）——lastGrade/error → statusMessage 轻提示 = ReviewView 组件 effect 消费（§3.3「lastGrade = statusMessage 数据源」语义承载面让渡组件层）。
6. **tabIndex=0 vs DESIGN §4.1「tabIndex −1」**：system-design §3.5 权威「ReviewView 根容器 tabIndex=0 + 会话启动 autofocus」——§4.1 −1 = 设计侧程序焦点速记；0 = Tab 可达 a11y 读法（§4.9 键盘全路径权重高于往轮）。实施 0（§3 权威 + a11y 保守面）。
7. **进度微行分母派生口径**：DESIGN §4.2「今日队列 · {done}/{total}」与 §3.3 终泵 total=dueRemaining 回写组合产生「3/2」破损推进（评 3 卡后 done=3 > total=2）——实施分母 = `gradedCount + total`（合成截断前初始 total：每次评分 nextDue≥明日离队 → done+remaining 恒等于初始 total；零本地假推进 §4.5 语义保全）。派生口径登记（主侧 dueRemaining 真值 + 本地计数合成——零契约面触碰）。
8. **卡面状态三态派生口径**（队列面携带字段 nextDue/repetitions/lapses——零 easeFactor/lastGrade）：新卡（interval 0 且 rep 0 且 lapses 0）→ 零状态行（首评前无态诚实）；nextDue < 今日 → 逾期/danger；rep ≥ 2 且零遗忘 → 掌握/ok（健康排期）；其余已学卡 → 即将到期/warn。spec §8 三态锁定映射（色点+文本双通道）承载；派生细则施工侧登记。
9. **加密残留卡边界卡面取代 §3.7-2 盲跳过**：§3.7-2「队列含卡而卡面不可达 → 跳过该卡 + 队列前进 + 轻提示」；DESIGN §4.5-② 权威 = 边界卡面（noteTitle +「笔记已加密——解锁后复习」+ [解锁查看] + 零评分行零[显示答案]零密文渲染）。实施 = §4.5-② 边界卡面（引导面非评分面——密文零披露零评分语义；键盘面数字键 cardFront 期零效天然阻断边界卡评分路径）。§3.7-2 盲跳过口径让渡登记。
10. **键位提示微行渲染时机**：.review-keys「快捷键 [1][2][3] 评分」仅 cardBack 期渲染（评分行同屏——使用点上下文披露 §4.3；cardFront 期零评分渲染同族）；graded 停留窗以排期回显微行「下次复习：{M月d日}」替换评分行/键位行（1.5s 停留——§3.5 graded 面 + statusMessage 双披露同谱）。
11. **keydown 分派细则（施工侧承载登记）**：按钮聚焦态 Space/Enter 早退（原生 click 委托——容器面零双效，DESIGN §4.1 语义锁翻面单效）；busy 期全键零效果（信号源 guard 同源）；cardFront 期 Space/Enter=翻面、数字零效；cardBack 期数字=评分、Space/Enter 零效（翻面单效）；graded 期 Space/Enter/数字=提前前进；Esc/动作键 preventDefault+stopPropagation（closeTopLayer 尾链零误触 + App 全局 keydown 面零触碰零插位）。
12. **退出语义双路径**：显式退出（Esc/[退出复习]）= abort() + setViewMode('list') + 焦点回还（挂载期 activeElement 记录恢复单点）；被动卸载（段切换/palette view.* 切换——viewMode 已由切换方置位）= 仅 abort()（零确认零焦点管理——切换方语义）。
13. **fetchDueTotal 落位**：StatusBar 挂载 effect（常驻挂载 = 应用挂载等价语义；idle-only 写入 + 会话 active 期零覆写终泵权威 + 失败静默）；§7.4 会话指示位「复习中 {done}/{total} · 连对 {n}」**未实施**（任务书 iter-3 范围仅到期位——连对计数面归后续轮；handoff 登记）。到期位条件 = total>0 单条件（§7.1「非 active」子句耦合未建 §7.4 面——登记）。
14. **测试例数增补**：review-session 16（计划 14 + 例15 评分失败双路径 + 例16 fetchDueTotal——设计面承载只增零弱化）；srs-due-hint 6（计划 4 + formatNextDueLabel 2——§4.4 排期文案面）；kb-wrap +4（表行 4-6 三行 + srs 错误信封面凑四——任务书「扩展 4 例」口径）。
15. **CSS 族 14 规则 vs §9.4 枚七**：§9.4 命名 = 建议面施工侧微调权——六枚设计命名（.review-session/.review-header/.review-card/.review-status/.review-grade-row/.review-keys）+ 八枚承载命名（.review-title/.review-progress/.review-status-dot 及三 tone 修饰/.review-note/.review-actions）；形态零改动（全引既有 token——§4.9 token 清单逐项消费）。
16. **截断边缘诚实局限**：队列 >SRS_DUE_MAX(200) 截断时队列尽 → sessionDone，终态面「今日队列已清空」在余卡未评场景欠精确（重入净态重拉天然续 queue）——设计文案表逐字优先 + 诚实局限登记（S4 反馈触发面）。
17. **MCP list_due_cards「零写入」description 零改动**：注册循环 = 侧车调和写面（F-1 案 B 双端同源义务）——工具描述措辞设计零触面让渡；写面以行内注释 + 本笔记登记承载。
18. **卡面 noteTitle 承载**：system-design §3.5 cardFront 三件套「noteTitle + questionExcerpt + 翻面提示」vs DESIGN §4.2 线骨架（行1 状态/行2 问题/行3 答案）——实施 = noteTitle 以 micro text-faint 行落位状态行与问题面之间（§4.2 线骨架零改动 + §3 三件套承载；来源笔记语境披露）。
19. **施工序压缩**：test-plan §1.5 红相位先行；本轮按任务书「新增全绿」交付边界实施「源码施工先行 → 测试落码即绿」（iter-1 分歧⑧/iter-2 分歧⑧同谱单迭代压缩）；零 skip（反作弊禁⑤——红相位以台账登记承载非 skip 静音）。
20. **batch5 内部编号映射（it7 先例同谱）**：任务书 it2/it8/it9/it10 与文件内部编号一致落位（it2 = kb srs 双包装——iter-2 头注「it2 = kb srs 双包装（iter-3 勿动）」预登记兑现；it8/it9/it10 = 头注预登记三面）；新 describe「批 5 iter-3 契约守护」append-only 承载，iter-1/iter-2 七面零触。

## 四、§3.8 受控登记执行记录（system-design §3.8 义务逐项）

| 守护面 | 现值 | iter-3 执行结果 |
|---|---|---|
| shared/srs.ts 15 例 | 零改动消费（三端同源声明承载） | **零触碰**——parseSrsCards/todayISO/SrsGrade 纯函数消费面（review-session/ReviewView/srs-service 注册链）；srs.test 15 例实跑绿 |
| srs-service.test 9 例 | 零弱化 + 行为例只增（§3.2-5） | **只增 +8**（F-1 注册链 describe 追加——既有 9 例零编辑；diff 删除行 0 自证）；17/17 实跑绿 |
| IPC 93 / SRS_VERSION=1 | batch4-contract-guards:156-159 钉 | **零触**——ipc.ts/constants.ts 不在触碰集（收尾 diff 自证零 diff）；batch4-contract-guards 实跑绿 |
| MCP 18 工具计数 | 零增（方法体内部增量） | **零增**——tools-read.ts 仅 list_due_cards 方法体内部注册循环（+7/-0）；工具数/描述零改动 |
| overlayOpen 21 | 零增（会话态非浮层） | **零触**——App.tsx 不在触碰集；ReviewView 局部 keydown 零 window 级监听（it8 源码钉 + review-session 例13 自证） |
| shortcuts 131 / palette 44 | 局部键非注册面 + 头注登记义务履行 | **零触**——shortcut-table.ts/commands.ts 不在触碰集（commands view.review 既有 :206-215 零改动消费）；shortcuts 131 实跑绿；AC-G5 头注登记 = review-session.ts 头注逐字承载 |
| tokens.test | 零新类（键帽消费 .kbd iter-1 已建族） | **零新 token**——CSS 新族 14 规则全引既有 token；.kbd 复用 iter-1 族；tokens 13 例实跑绿 |
| prefs 族 82 / PREFS_VERSION=4 | review 值域 iter-2 F-2 已覆盖 | **零再触**——prefs-service.ts 不在触碰集；review viewMode 持久读回既有链路消费（normalizeViewMode 五值含 review） |
| 热区串行（§6.3） | srs-service/ipc-handlers/tools-read + ItemList 分支区 + StatusBar 右组 + kb.ts | **同轮串行完成零交叉**——ItemList review 分支插 weekly 后（badge-enc 谱系零触）；StatusBar 右组 summaryGen 后快捷键前（T03 类落位序钉 it10 index 断言）；kb.ts srs 族小节追加（note 域零触） |

## 五、契约面零增量对照（§3.8 收口）

IPC 93（零新增——srs:due/srs:grade 既有频道消费）/ PREFS_VERSION=4（零 bump）/ SRS_VERSION=1（零触）/ overlayOpen 21（零增——会话态非浮层）/ palette 44（零新增——view.review 既有动作消费；view.split 属 iter-4 勿动）/ MCP 18 工具（零增）/ 依赖零新增（package.json 快照零 diff）/ version 0.20.0 不变。

## 六、iter-4 handoff（TabBar + 分屏 + 受控预登记）

1. **TabBar 多标签 + 分屏双 pane**（system-design §4——R10/R11/R13 三风险集中件）：tab-state.ts 164 行六纯函数在位（openTab/closeTab/activateTab/setSplit/findDualPaneNote/shouldLoadContent——**shouldLoadContent 不消费 split 实读核定**）；selectNote 伴生接线 = 案 B 函数体最小增量（成功路径 store.set 后两行——头注 tab-state.ts:6-10 施工轮承载面逐字）；App.tsx .app-body :410-414 现值三列结构（TabBar 挂载 canary = batch5 it11 红转绿面）。
2. **view.split 44→45 受控**（§4.6 D6）：架构侧建议 = 纳入（四理由）vs 设计师 R6 零新增建议（44 顶格——条尾常驻按钮）——**裁定权 = 编排者**（spec §5「不得援引批 4 先例自动放行」）；两案设计均已施工就绪（commands.ts view.* 族区 view.review :206 邻位落位 + 互斥收敛语义差异登记）。
3. **view-state split 切片（R13 断链）**：ViewStateSlice :22-27 现值仅 {viewMode, dbSubView}——split 键读齐 = iter-4 增量（view-state.test 10 例 iter-4 落位——test-plan §3 iter-4 清单）；prefs 后端全链在位（normalizeSplitFromDisk/normalizeSplitPatch + PrefsViewStatePayload.split——batch4 it11 受保护零触）。
4. **batch5 it11-13 映射提示**：it11 = TabBar.tsx 在位 + App.tsx 挂载 canary（test-plan :269 逐字）；it13 = ViewerEditor noteId prop 参数化缺省分支 canary（:269 逐字——R10 缺省 prop 现行为零变化）；it12 = view-state split 面（batch5 头注族序推断——test-plan 未显式编号，落位时以头注映射为准并登记）；it6 = AC-03 键位覆盖审计面（:554——Phase 2 设计轮产物消费）。
5. **§7.4 会话指示位遗留**：「复习中 {done}/{total} · 连对 {n}」（连对 = 连续「掌握」计数——模糊/忘记档归零）未实施（iter-3 任务书范围外）；数据面在位（gradedCount/lastGrade.lastGrade 线名档可派生连对）；落位 = 到期位邻位（StatusBar 右组——it10 顺序钉邻位预留）。
6. **F-1 后续观察面**：注册调和为「拉取时点扫描」语义（srs:due/list_due_cards 每次调用全库扫描注册）——笔记量大时扫描成本 = O(notes) 每 次拉取（fire-and-forget 落盘已异步化）；若成为热点可演进为 note:list 泵联动注册（S4 触发面——当前零实测热点零预优化）。