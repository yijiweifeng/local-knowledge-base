# iter-4 施工轮迭代笔记 — C115 TabBar 多标签 + C116 分屏双 pane + D6 view.split（expert-team-21 易用性专项）

> 日期：2026-12-25 ｜ 版本：0.20.0 保持不变（Phase 4 bump 0.21.0）｜ 冲突裁定权威：system-design.md §4
> 滑落守卫状态：**未滑落**——D6 独立裁定纳入已执行（编排者 OPEN-DECISIONS RESOLVED 落册），全范围交付
> （TabBar + split 双 pane + ViewerEditor 参数化 + 受控三点套 + 双测试件全落码）；零自我判断预先削减范围
> （spec §2 iter-4 守卫纪律）。L 级三风险集中件（R10 参数化回归 / R11 伴生回路 / R13 split 断链）。

## 一、快照自证（收尾机械核验——门禁纪律不信自报）

- **pre/ 镜像集**：施工前触碰面全量 10 文件按 repo 相对路径镜像（src/renderer/App.tsx / components/ViewerEditor.tsx / lib/commands.ts / lib/tab-state.ts / lib/view-state.ts / state/store.ts / styles/global.css / lib/__tests__/bulk-pdf-plan.test.ts / lib/__tests__/kbd-hints.test.ts / shared/__tests__/batch5-contract-guards.test.ts）。
- **新建 2 件无 pre 态正确缺席**：src/renderer/components/TabBar.tsx（新建组件）+ src/renderer/lib/__tests__/view-state.test.ts（新建测试件）——零触碰面零镜像语义。
- **收尾 diff 自证**（Git Bash find+cmp 全 10 镜像逐一比对现状）：**恰好 10 文件与现状有差异 = 计划触碰面全集**；diff 行数合计 **+545/-20**（逐文件计数见「二、改动清单」）。package.json / tsconfig.json / vitest.config.ts / shared/ipc.ts / core/prefs-service.ts 不在触碰集（零 diff——version=0.20.0 + 依赖零新增 + IPC 93 零新增机械自证）。
- **镜像纪律**：中文文件写入全程 Write/Edit 工具；快照 = 施工前 cp 镜像零改写。

## 二、改动清单

### 新建（2 文件；含 1 新测试文件）

| 文件 | 内容 |
|---|---|
| src/renderer/components/TabBar.tsx | C99/C115 标签条组件（121 行——.app-body 中栏 .list-column 顶部 .list-column 包裹容器内 ItemList 之上落位，R2/D2 双源 architecture.md:57 + spec §7 逐字）。退化形态 §5.5：零标签整条隐藏 return null（[分屏] 钮随条隐藏）；溢出承载 §5.4 主裁定 = 单行水平滚动（容量算式 ≈2.3 枚 → 3 枚起溢出常态面 AC-07 正合；wrapped/下拉/pin 三式否决论证承接）。a11y 结构锁 §5.2：role="tablist" + aria-label「打开的笔记」三件套 + 双按钮兄弟（标题按钮 role="tab" aria-selected / 关闭钮——嵌套 button 零合法面）。关闭钮三态 §5.3：hover 浮现（visibility hidden 占位零布局抖动 = search-recent-x global.css 先例配方）/ 激活恒显 / 键盘聚焦恒显（focus-within + :focus-visible 双通道）；关闭 = 非破坏性零确认。编排面 §4.2/§4.3：tab 点击 = activateTabInSession 镜像先行 → selectNote 真源驱动 → 伴生同值幂等收敛，拦截（脏/加密 return false）finally 回滚 prev = 激活态不动；关闭 = closeTabInSession 返回值编排（wasActive 守卫——非激活关闭零选择联动；激活关闭 → null ? clearSelection() : selectNote(右邻 noteId 直读 instanceSeq 零抽取)）。条尾 [分屏] 钮：setSplitEnabled 取反（OQ9 双入口同信号源）+ aria-pressed + 状态感知双 title（§5.8 文案）。数据面 = useTabState() 会话镜像 + notes 内存面 id lookup（笔记消失边缘 = noteId 直读回落诚实面）。零新依赖零新图标名（x 复用 icon-paths-core.ts:117）零新 token 全引既有零 emoji |
| src/renderer/lib/__tests__/view-state.test.ts | B 档 10 例（test-plan §2.2 AC-07 十例契约——view-state.ts 零测试覆盖历史缺口补测 + split 新面 R13 承载）：例1 缺省切片三键全量 / 例2 recordViewStateSlice 全量替换非部分合并（缺席键回落默认自证）/ 例3 split 键读齐（缺键→默认{false,0.5}/在位→透传/字段级缺键→?? 回落）/ 例4 非法信封回落全默认（version 无关化）/ 例5 setViewMode 编排（模块态+互斥收敛 store.set viewTrash/viewTodos 双 false + prefs 载荷捕获 {viewMode}）/ 例6 weekly/review 值域 + 载荷逐枚捕获 / 例7 setSplitEnabled 写面（镜像写 getTabState().split 断言 + prefs {split:{enabled,ratio}} 载荷捕获 + ViewStateSlice.split 不回写启动快照面语义 + 部分合并 ratio 保持）/ 例8 订阅 notify 计数/退订零泄漏 / 例9 快照引用稳定性（零写入同引用 toBe + 写入面整体替换 not.toBe）/ 例10 双跑同构（tab-state it4 同纪律——同 record 序列终态同构 toEqual + 引用分立）。window.kb 信封桩（bulk-pdf-export.test.ts 先例同款：savedWindow 保存/afterAll 恢复 + ok 信封 helper + capturedPayloads 捕获阵列）——桩必要性实证 = 无桩 node 环境 api() 同步抛（kb.ts window 缺失）契约钉死桩手法禁裸调。红绿相位压缩登记见「四、偏差登记」第 14 条 |

### 修改（10 文件；repo 相对路径；收尾 diff 自证恰好此 10 件；+/- 为 diff 行数）

| 文件 | 增量 |
|---|---|
| src/renderer/lib/tab-state.ts | **信号源壳增补**（+129/-0——纯核六函数与 tab-state.test 7 例零触碰 additive 纪律）：头注壳增补登记段（:48-52——施工轮承载面兑现 + 「13 例」vs 实读 7 例分歧登记）+ react import 一行（useSyncExternalStore——纯函数面零 react 依赖原样）+ 文件末壳节（模块态 current EMPTY 同形初值 + listeners Set + notify 直接遍历 + 九导出：getTabState/subscribeTabState/useTabState hook/openTabInSession/activateTabInSession/activateTabForNote/closeTabInSession（返回快照供编排）/setSplitInSession/setPaneBInSession——各 action 同值零变更原样引用守卫零 notify 纪律 + paneB 手势面扩展面登记注释）。SPLIT_RATIO_MIN/MAX/DEFAULT 模块私有界值零 export 触碰纯核面 |
| src/renderer/lib/view-state.ts | **split 切片（R13 断链修复）**（+44/-6——删除 6 行 = 头注段扩展/ViewStateSlice 注释重写/current 初值行/recordViewStateSlice 签名行整体替换）：ViewStateSlice += split: TabSplitState（启动快照面语义——消费面 = 镜像同步源非反应面；lib→lib import 合法零循环 tab-state 零 view-state import）；current 初值 split:{enabled:false,ratio:0.5}（0.5 = SPLIT_RATIO_DEFAULT 同口径副本——模块私有界值零 export 纪律）；recordViewStateSlice 拆包读齐（签名扩 split 可选键 + 体 ?? 回落默认/在位透传——主侧 normalize 值域权威渲染层零重复 normalize）；setSplitEnabled 编排单点导出（setSplitInSession 镜像写 + kb.prefsSetViewState({split}) fire-and-forget——setViewMode :75-80 先例逐字同构；OQ9 双入口；ViewStateSlice.split 不回写 = 双反应源分歧零面） |
| src/renderer/state/store.ts | **selectNote 伴生接线（R11 案 B）**（+10/-0——AppState 字段零新增红线合规）：import { activateTabForNote, openTabInSession } from '../lib/tab-state'（方向/零循环注释）+ selectNote 成功路径 store.set 十一键后两行（openTabInSession(id) 幂等唯一集 + activateTabForNote(id) 镜像同步——store.selectedId 激活真源纪律 activeTabId = 镜像）；迭代-1 加密路由 KbError catch 零破坏（伴生两行仅在成功路径——拦截路径零伴生）；D5 乐观锁 window.confirm :959 逐字零触自证 |
| src/renderer/lib/commands.ts | **view.split 第 45 动作（受控）**（+24/-1——删除 1 行 = import 行替换 setViewMode→setSplitEnabled+setViewMode 扩族）：头注批 5 iter-4 增量行 + view.split 动作块（label「分屏」/keywords 五枚/group「视图」/run = setSplitEnabled({enabled: !getTabState().split.enabled}) 取反/when 恒可见字段缺省——零键位绑定 → palette 行零 kbd 徽章 AC-03 防通胀纪律①）；D6 独立裁定 + §4.6 推荐纳入四理由 + 三点套登记注释块 |
| src/renderer/App.tsx | **落位手术**（+48/-2——删除 2 行 = 原 <ItemList /> 与 <ViewerEditor /> 单行被包裹容器/双 pane 分支替换）：import 三行（tab-state setSplitInSession/useTabState + view-state getViewState + TabBar）+ useTabState 唯一订阅点（const tabState/split/tabs/paneBNoteId 解构——§4.4 双反应源分歧零面）+ 启动镜像同步 effect（ready 门控一次性——getViewState().split 磁盘真相 → setSplitInSession；盘缺省幂等零写零 notify）+ .app-body 手术：.list-column 包裹容器（TabBar 上 + ItemList 下 340px 同列——三列 flex 行布局零改动侧栏/阅读区/BulkActionBar 零位移）+ 右区双 pane 容器（split.enabled && tabs.length > 0 守卫 = 零标签优先；viewer-panes data-split-ratio 披露面；paneBNoteId !== null 守卫 → split-divider + ViewerEditor noteId 注入；else 分支 <ViewerEditor /> 单 pane 原样零行为变化） |
| src/renderer/components/ViewerEditor.tsx | **noteId 参数化（R10）**（+47/-3——删除 3 行 = 原函数签名/selected/editing 三行消费替换）：ViewerEditorProps 接口（noteId?: string \| null 双缺省口径）+ 签名参数化（默认 {} 解构——App 缺省分支零传参零行为变化红线）+ selected 收敛单点（noteId == null ? storeSelected : shouldLoadContent(getTabState(), noteId) ? paneNote : null——?? 语义承接设计 noteId ?? selectedId）+ paneNote useMemo 派生（notes.find 内存面零新 IPC）+ editing 收敛裁定（noteId == null ? storeEditing : false——注入 pane 只读防双编辑器共享草稿损坏）+ gate import（组件→lib 方向合法零循环） |
| src/renderer/styles/global.css | **EOF 追加位新类族**（+161/-0——token 分区 :root 豁免区零插入零既有规则改动；.review-keys :5194 后追加）：.list-column（flex column/width var(--layout-list-width)/flex-shrink 0/min-height 0）+ .list-column > .item-list（flex:1/min-height:0——scoped 补充规则 .item-list 既有块 :894 零触，tokens ⑤ regex 首命中面自证）；.tab-bar 族七规则（flex/nowrap/overflow-x auto 单行滚动承载 + gap var(--space-2xs) + surface bg + border-bottom 1px；.tab-bar-item hover/active bg 态；.tab-bar-title ellipsis max-width 100px 截断 + active text/600；.tab-bar-close visibility hidden 三态链 + hover；.tab-bar-split margin-left auto 条尾 + active 态）；.viewer-panes（flex/flex 1/min-width 0——既有 .viewer flex:1 min-width:0 = grid 1fr 1fr 等价语义）+ .viewer-panes > .split-divider + .viewer（bg-alt 非激活面）+ .split-divider（width 1px/align-self stretch/bg --border-strong 纯视觉分隔——R4 只读等分拖拽把手扩展面零建）。全引既有 token 零裸 hex 零新色值（机械扫描 0 命中）；结构值豁免族（1px 边框/100px max-width——tokens ④ SPACING_PROP_RE 零覆盖面 + ③ max-width 不在 border-radius/font-size 钉区） |
| src/renderer/lib/__tests__/bulk-pdf-plan.test.ts | **受控三点套②**（+3/-3——describe 标题行/测试标题行/expect 行三行原位替换零测试体删改）：describe 头注前置追加「0.21.0 expert-team-21 iter-4 view.split 唯一增量（任务书 D6 独立裁定——受控 44→45 三点套：commands.ts 动作 + 本钉 + kbd-hints 例7 顶格钉同轮登记；不得援引批 4 先例自动放行——architecture §3.3 纪律原文 + system-design §4.6 推荐纳入四理由承接）」（§6.2 协议 verbatim 核心短语在位 + 文件本地版本前缀惯例——偏差登记第 15 条）；测试标题 "= 44"→"= 45" + C116 分屏布局动作登记；expect(ids).toHaveLength(45) 精确计数零弱化 |
| src/renderer/lib/__tests__/kbd-hints.test.ts | **受控三点套③（双钉联动同轮）**（+8/-5——例3 注释行/例7 标题行/例7 注释块/expect 行原位替换）：例3 注释「其余 40 动作」→「其余 41 动作零绑定零徽章面（45 枚口径——iter-4 view.split 零键位绑定入列）」；例7 标题 44→45 枚 + 注释重写（受控更新登记/双钉联动两文件同轮/非注册表成员交集零漂移）+ expect(paletteIds).toHaveLength(45)（message「palette 动作 45 枚顶格（view.split 受控增量——D6 独立裁定登记）」）；交集断言 :102-103 {help.open} 唯一枚零改动（view.split 非注册表成员——AC-03 零漂移自证） |
| src/shared/__tests__/batch5-contract-guards.test.ts | **iter-4 describe append-only**（+71/-0——iter-1 it1/it3/it4/it5 + iter-2 it7 + iter-3 it2/it8/it9/it10 十面零触零弱化）：新 describe「批 5 iter-4 契约守护」三面 canary——it11 TabBar 落位 + App 挂载（TabBar 信号源/退化/a11y 三件套/关闭钮/Icon x/aria-pressed/取反编排 9 钉 + App import/订阅/list-column/挂载/守卫/viewer-panes/divider/paneB 注入 8 钉）；it12 view-state split 面 + tab-state 壳 + store 伴生 + commands view.split（切片/编排单点/镜像写 3 钉 + 壳九导出循环钉 + react import + store 伴生 3 钉 + commands 3 钉 + App 镜像同步 effect 1 钉——test-plan §3 iter-4「commands 面受控更新载体并入 batch5」行吸收）；it13 ViewerEditor 参数化（gate import/Props 接口/noteId 形/签名/gate 消费/编辑收敛 6 钉）。describe 头注注释承载：it6 保留位双源登记（头注映射清单零指派 + iter-3 handoff #4 提示 AC-03 审计面）+ it11-13 映射承谱 + 施工序单迭代压缩登记 + 头注 :5「palette 44」历史语句零回改登记 |

## 三、测试证据（全部实跑数——2026-12-25 施工收尾）

- **全量 vitest**：**132 文件 / 2286 收集 / 2286 过 / 0 败 / 0 pending** + **typecheck 0 错**（`npx vitest run` + `npx tsc --noEmit`，便携 node v26 PATH 前缀；一次通过零返工——自检循环第 1 轮即全绿）。
- **基线零回归**：iter-3 131 文件/2273 例全数保持通过（2286 = 2273 + 新增 13；132 = 131 + 新建测试文件 1 件）；零弱化零删减（bulk-pdf-plan 删除 3 行 = 标题/expect 原位替换计数更新；kbd-hints 删除 5 行 = 注释/标题/expect 原位替换——测试体与交集断言零删改；batch5 删除 0 行 = 纯 append-only）。
- **新增 13 例**：view-state.test.ts 10（新建件 AC-07 十例）+ batch5 it11/it12/it13 +3（9→12）。
- **定向首轮绿**（43 例）：view-state 10 / bulk-pdf-plan 7（45 计数钉）/ kbd-hints 7（例7 45 枚）/ batch5 12 / tab-state 7（**纯核零触自证**——QA 7 例原样全绿）。
- **受保护族零触自证**（全数在 2286 绿内）：tab-state 纯核 7 例 / prefs 族（prefs-split-layout 6 + prefs-service 65 + prefs-view-state 8——split 持久化后端全链 batch4 已建零触）/ srs 族 / weekly 族 / item-list-lock-badge 接入点数=3 钉 / shortcuts 131 / siyuan 192 / note-service 30 / ipc-contract 59 / tokens 13（新 CSS 类族 governance 绿）/ media-player（ViewerEditor 源钉——MediaPlayer import + JSX 四行 + 零 <video src= 面零触）/ icon-governance（glyph 注册表——ViewerEditor A1-A8/B8 位零漂移，本轮零 glyph 零 emoji 增量）/ batch4-contract-guards（IPC 93/SRS_VERSION=1 钉）。
- **AC-07 TabBar 机械验证**（单元/结构级——E 档 rig 全链走查归 QA 轮）：溢出承载 = .tab-bar overflow-x auto + item flex-shrink 0 单行滚动（global 细滚动条 :353-372 * 规则继承）；零/单标签退化 = return null + 末标签关闭 clearSelection 链完整（TabBar onClose 编排 + it11 钉）；同 noteId 不共现 = 纯核 openTab 幂等唯一集 D3（tab-state.test 保护面）；窗格级双开 = paneBNoteId 数据面 + App 注入分支（it11 钉）；[分屏] 钮取反 = setSplitEnabled({enabled: !getTabState().split.enabled})（it11 钉 + OQ9 与 palette 同信号源）。
- **AC-08 split 机械验证**：view.split 动作在位（it12 commands 钉 + 45 计数钉）→ 双 pane（viewer-panes 容器 + split.enabled && tabs.length > 0 守卫 it11 钉）→ ratio 0.5 只读等分（data-split-ratio 披露面 + prefs 缺省 0.5 + view-state 例1/例3 断言）→ paneBNoteId 独立选择（setPaneBInSession 数据面 + ViewerEditor noteId 注入 it13 钉）→ 持久化读回（recordViewStateSlice 拆包读齐 view-state 例3 + App 挂载镜像同步 effect it12 钉——prefs setSplit clamp [0.2,0.8] batch4 既有面零触消费）。
- **D3/D5 收敛确认**（§4.7 verbatim）：D3 = 分屏双开承载 paneBNoteId 窗格级而非双 tab 实例（openTab 幂等唯一集同 noteId 不共现——纯核 D3 裁定自证 + App 单 paneA 实例 + paneB 注入实例架构）；D5 = 乐观锁冲突 window.confirm store.ts:959 逐字零触（commitDraft 面 diff 零行）+ 刷新 bifurcation（B 非脏静默刷新 = watcher 泵 → store.notes → paneNote 派生自动链零强制刷新；B 脏 = editing 全局属 paneA、注入 pane 只读收敛 = 共享草稿损坏结构性不可能零强制刷新）。
- **反作弊五禁扫描（机械核验）**：新测试文件零 skip/todo/only（grep 零命中——describe/it 全量实跑）；零裸 any（grep 零命中——window 桩以 `as unknown as` cast 先例承载）；零 toMatchSnapshot；tsconfig/vitest.config/package.json 零触（version=0.20.0 + 依赖零新增）；断言零弱化（45 = 精确计数钉非区间；交集断言 {help.open} 逐字零改动）。
- **P0 三禁扫描（机械核验）**：emoji 0 命中（7 修改文件 added 行 + 2 新建文件全文——Unicode emoji 区段正则）；裸 hex/rgba 0 命中（global.css added 行）；紫粉渐变 0 命中（CSS added 行 gradient/色值正则）。图标 = Icon name="x" 既有名唯一出口（icon-paths 30 名锁定零新增——it11 钉）。
- **零真实网络零真实库**：测试全走 window.kb 信封桩/内存夹具/源码 readFile（E:\tool\zsk 与 E:\tool\zsk\data 零读写）；零 git 操作；零关机动作。
- **台账**：docs/test-ledger.md 追加 iter-4 行（132/2286/2286/0/0——append-only）。

## 四、偏差与文档分歧登记（文档冲突以 system-design §4 为准——逐项不静默）

1. **divider 落位（§4.5 sketch 尾位 vs §6.1「视觉分隔面」语义）**：§4.5 布局 sketch 将 divider 置于双 pane 之后（尾位），但尾位 divider 零分隔功能；§6.1 语义 = 两 pane 间视觉分隔。裁定 = 语义胜——divider 渲染于两 pane 之间（JSX fragment 包裹）；非激活 pane 背景选择器相应适配 `.viewer-panes > .split-divider + .viewer`。sketch 尾位偏差登记于此。
2. **flex vs grid 实现选型**：设计面 ratio grid 语义（grid 1fr 1fr 等价）；实现 = flex 容器（既有 .viewer flex:1 min-width:0 天然均分——零新布局范式）；paneB 缺席 = 单 pane 全宽自然退化；ratio 只读消费 = data-split-ratio 属性披露面（R4 只读等分——拖拽把手 = 扩展面零建，见「六、handoff」第 8 条）。
3. **§5.6 分屏钮 title 映射疑似动作反转**：设计表 enabled →「显示分屏布局（双栏）」/ disabled →「恢复单栏布局」按字面为动作反转（已开启时分屏钮提示「显示分屏」语义倒挂）；裁定 = 动作披露惯例校准（enabled →「恢复单栏布局」= 点击将执行的动作 / disabled →「显示分屏布局（双栏）」），两字符串均 §5.8 表逐字零自创文案。
4. **关闭编排 wasActive 守卫**：设计 verbatim「null ? clearSelection() : selectNote(active)」若机械套用于任意关闭路径，将与纯核「关非激活 → 激活态不动」语义（tab-state :111/:122 守卫——保护面 7 例钉死）冲突；裁定 = verbatim 仅施于激活关闭路径，非激活关闭 = 零选择联动（纯核解耦语义承接——wasActive 守卫承载）。
5. **激活回滚编排**：tab 点击 = 镜像先行（同步视觉反馈）+ selectNote 真源驱动 + finally 块拦截回滚（脏草稿/加密 return false → activateTabInSession(prev) 恢复 = 激活态不动——store.selectedId 激活真源纪律镜像零漂移；prev===null 不变式防御注释承载）。
6. **paneB 手势面 = 扩展面登记（设计侧自认面）**：活动窗格跟踪 + 列表行点击路由被三重约束阻断（ItemList 热区 iter-4 零授权 + store AppState 字段零新增红线 + TabModelState 形零触）；setPaneBInSession = 数据面/编排面承载（未来手势面同信号源）；App paneBNoteId !== null 守卫 = 退化诚实面（单 pane paneA 全宽 + divider 隐藏）——设计「机制面诚实登记——零独立 paneB 选择器 UI」（DESIGN §6.1/batch4 §2.1）口径承接。
7. **编辑态收敛裁定权行使**：注入 pane 强制只读（noteId == null ? storeEditing : false）——双编辑器共享同一 store.editing 全局草稿的零渲染防数据损坏面（editing 全局属 paneA）；设计面未显式锁定注入 pane 编辑态，裁定依据 = 数据完整性优先 + R10 红线（缺省分支零行为变化不受影响）。
8. **paneNotes 双订阅**：ViewerEditor 订阅 s.notes（paneNote lookup 数据源）——App/ItemList 既有订阅者零改动（zustand selector 切片订阅 additive；listAll body 常驻核验面同源零新 IPC）。
9. **镜像同步 ready 门控**：挂载 effect 与异步 bootstrap 竞态——[ready] 依赖 = 一次性语义承载（ready false→true 单翻；prefsGet 未 resolve 时快照尚为默认）；盘缺省 false/零残留 → 纯核零变更原样引用 → 幂等零写零 notify（§4.4 verbatim）。
10. **system-design「13 例」vs tab-state.test 实读 7 例**：architecture/system-design 文档面称 tab-state.test 13 例，实读 7 例（EMPTY 夹具单 describe）；以实读为准（tab-state.ts 头注追加段分歧登记；纯核零触纪律不受影响——7 例原样全绿）。
11. **shouldLoadContent 防御性消费**：注入分支 gate 在 App 守卫（paneBNoteId !== null）下恒真——防御性登记（纯核语义面消费诚实：gate 判定与降载契约同源零双源）；**不消费 split 实读核定**（tab-state :167-171——iter-3 handoff 注记 #1 核定面延续，App 侧 split.enabled 守卫独立承载）。
12. **kbd-hints 例3 注释联动**：「其余 40 动作」→「其余 41 动作零绑定零徽章面（45 枚口径）」——双钉联动同轮登记伴随面（例3 断言体零改动——六枚 toBeNull 原样）。
13. **Tab 标题回落**：note?.meta.title ?? tab.noteId——笔记消失边缘（删除/不在列）= id 直读回落诚实面（title 全披露 §5.6 tooltip 链完整）。
14. **红绿相位压缩（test-plan §3 iter-4 预期分歧）**：test-plan 预期 = 补测面即绿 + it3/it7 split 面红显形（切片未建）→ iter-4 转绿（小计红 ~4 / 绿 ~6）；本施工轮按任务书「新增全绿」交付边界实施「源码施工先行 + 测试落码即绿」单迭代压缩（batch5 头注 :17-19 iter-1 同谱先例纪律）——断言语义零改动，红转绿轨迹以 view-state.test 头注 + 本笔记登记承载。
15. **bulk-pdf describe 头注版本前缀**：§6.2 协议 verbatim「v0.21.0 expert-team-21 iter-4…」vs 文件本地惯例「0.20.0 批 4 iter-5…」（无 v 前缀）；登记从文件本地惯例（核心短语「iter-4 view.split 唯一增量（任务书 D6 独立裁定」逐字在位 + 三点套枚举扩展 + 纪律原文承接——协议意图零偏离）。
16. **batch5 头注 :5「palette 44」历史语句零回改**：头注 = iter-1 交付面（append-only 纪律零触）；bulk-pdf 钉面 iter-4 同轮受控更新 45——历史语句指 iter-1 交付时点职责划分，登记于 it11-13 describe 头注注释（零回改零弱化）。
17. **it6 归属双源登记**：batch5 头注映射清单（it2/it7/it8/it9/it10 逐枚在册）从未显式指派 it6；iter-3 handoff 注记 #4 提示 = AC-03 键位覆盖审计面（test-plan :554「AC-03 it1/it6」Phase 2 设计轮产物消费——运行时面 iter-1 已以 kbd-hints 例6 承载，batch5 源码级 canary 版从未显式圈定）；头注映射为准 = 保留位零指派诚实登记（iter-5 任务书承接裁定，零自创指派）。

## 五、受控登记执行记录（system-design §4.6 + §6.2 协议义务逐项）

### §4 面（view.split 动作——本轮唯一契约增量）

| 要素 | 定稿 | 依据 |
|---|---|---|
| id / label | 'view.split' / 「分屏」 | §4.6 动作表定稿 |
| keywords | ['分屏','双栏','窗格','pane','split'] 五枚 | §4.6（view.* 族 keywords 先例同谱） |
| group | 「视图」 | view.* 族区落位（view.review 邻位后插） |
| run | setSplitEnabled({ enabled: !getTabState().split.enabled }) 取反 | 编排单点同信号源（OQ9——TabBar 条尾钮双入口防行为分叉） |
| when | 恒可见（字段缺省——CommandAction when 可选面） | §4.6（分屏无前置态依赖——零标签退化语义由 TabBar/App 守卫独立承载） |
| 键位绑定 | **零**——palette 行零 kbd 徽章 | AC-03 防通胀纪律①（无绑定者不显示假徽章——kbd-hints 例3/例7 联动登记） |

### 受控三点套执行记录（§6.2 协议——D6 独立裁定入批路径①）

| 点 | 文件 | 执行结果 |
|---|---|---|
| ① 动作增量 | src/renderer/lib/commands.ts | +24/-1——view.split 动作块（view.review 后 view.notes 前）+ 头注增量行 + import 扩族；/id: '/g 计数 = 45 机械自证（注释块零 'id: ' 字符串污染——正则面零假阳性） |
| ② 计数钉 | src/renderer/lib/__tests__/bulk-pdf-plan.test.ts:53-57 | describe 头注前置追加（§6.2 verbatim 核心 + 三点套枚举 + 「不得援引批 4 先例自动放行——architecture §3.3 纪律原文」逐字）；标题 44→45；toHaveLength(45) 精确计数零弱化 |
| ③ 顶格钉 | src/renderer/lib/__tests__/kbd-hints.test.ts 例7（+ 例3 注释联动） | 双钉联动两文件同轮登记（iter-1 handoff 纪律）；标题/注释/toHaveLength(45) + message；交集断言 {help.open} 唯一枚零改动（view.split 非注册表成员零漂移） |

- **不得援引批 4 先例自动放行**：§6.2 纪律原文 + 头注 verbatim 承载（D6 独立裁定 = 任务书裁定权 + 编排者 OPEN-DECISIONS RESOLVED 落册 + system-design §4.6 推荐纳入四理由承接——三源齐备非先例援引）。
- **§6.2 ③ 行为例只增（可选面）**：「view.split when 恒可见/互斥收敛面可增 1 例」= 可选未增——commands 面结构断言由 batch5 it12 承载（test-plan §3 iter-4「受控更新载体并入 batch5」行吸收），bulk-pdf-plan 零新增例（计数钉单点纪律）。
- **受保护面零弱化自证**：tab-state 7 例（实测绿）/ prefs 族 82（split-layout 6 + service 65 + view-state 8 + 族余）/ srs 族 / weekly 族 / lock-badge 接入点数=3 / shortcuts 131 / siyuan 192 / note-service 30 / ipc-contract 59 / tokens 13 / media-player / icon-governance——全数实跑绿零触（受控更新唯一例外 = 三点套②③计数面，零测试体删改）。

### 契约面对照（收口）

IPC 93（零新增——prefs:setViewState 既有频道 split 键消费，shared/ipc.ts 零触）/ prefs setSplit 既有面零触（batch4 normalizeSplitFromDisk/PrefsViewStatePayload.split 全链已建）/ overlayOpen 21（零增——分屏非浮层，TabBar/双 pane = 常驻布局面）/ SRS_VERSION=1（零触）/ version 0.20.0（不变）/ 依赖零新增（package.json 零触）/ 真实库零触（E:\tool\zsk 与 data 零读写）。**view.split 动作 = 本轮唯一契约增量（受控登记完毕）**。

## 六、iter-5 handoff（虚拟滚动 + 长文分片 + 引导轻面 + 扩展面注册）

1. **C120 虚拟滚动 ItemList 接线**（prd §6.6 方向③已建待接线；architecture :261 iter-5 行：ItemList 行窗口化 ≤50 行 + 行高常量标定 + rAF + 搜索分支受控更新——item-list-search.test.ts 受控面）：iter-4 承接面 = .list-column 包裹容器终态（min-height:0 + .item-list flex:1 滚动容器形态已承载——虚拟滚动直连零再手术；三列布局零改动延续）。
2. **C121 长文分片渲染接线**（prd §6.6；ViewerEditor 首屏优先分片 ≤50 行）：iter-4 承接面 = ViewerEditor 参数化终态（noteId 注入面双实例——**per-instance 内聚预留**：paneNote/shouldLoadContent gate/editing 收敛皆实例级派生，分片器外提零跨实例纠缠）；披露面耦合（prd :213——分片渲染进度披露 = C121 验收强耦合面；viewer-chunk.ts 零改动消费或调度器外提择一 = architecture :261 承载件清单）。
3. **实测基线三点（①全批先行步骤——可提前至批首插桩）**：architecture :261「实测基线三点为全批①先行步骤」；iter-4 基线现值 = **132 文件/2286 例全绿 + tsc 0 错**（本笔记「三、测试证据」）——ItemList 行窗口化/ViewerEditor 分片/搜索分支三点实测以 iter-4 终态为对照基线。
4. **引导轻面**（architecture :224「空态动作按钮 + 状态栏引导」轻面替代重 tour——任何 tour 浮层 = overlayOpen 名单增量 21→22 受控 + closeTopLayer 插位成本非零）：iter-5 引导面轻组件；iter-4 可发现性承接面三候选 = TabBar 首标签浮现（条件渲染零动效 §5.5）+ [分屏] 钮双 title 状态披露 + 阅读区空态既有面——轻组件落位勿触 overlayOpen 名单（零增量纪律）。
5. **§7.4 会话指示位归属核查（iter-5 面——本轮 DO NOT build）**：iter-3 handoff 注记 #5 已登记 =「复习中 {done}/{total} · 连对 {n}」（连对 = 连续「掌握」计数，模糊/忘记档归零）；归属结论 = **StatusBar 右组到期位邻位**（it10 顺序钉邻位预留——非 TabBar 族）；数据面在位（gradedCount/lastGrade.lastGrade 连对可派生）；iter-5 任务书承接实施。
6. **batch5 剩余面映射**：it6 = 保留位（头注映射清单零显式指派 + iter-3 handoff #4 提示 AC-03 键位覆盖审计面——test-plan :554；运行时面 kbd-hints 例6 已承载）——iter-5 任务书承接裁定；it11/it12/it13 = 本轮已落（append-only 后续迭代只增追加纪律延续）。
7. **F-1 扫描成本面 DO NOT touch**（iter-3 handoff 注记 #6）：注册调和 = 拉取时点扫描语义（srs:due/list_due_cards 每次调用全库扫描 O(notes)）——S4 触发面当前零实测热点零预优化；note:list 泵联动注册演进候选仅登记不施工。
8. **扩展面注册三点（S4 候选——零预建）**：① paneB 用户手势面（活动窗格跟踪 + 列表行点击路由——三重约束：ItemList 热区授权 + store AppState 字段 + 纯核形；setPaneBInSession 数据面已承载同信号源）；② split-divider 拖拽把手（ratio clamp [0.2,0.8] 纯核 + setSplitEnabled({ratio}) 编排已承载——UI 手势面 = pointer 事件 + data-split-ratio 披露面转真值消费）；③ TabBar 溢出下拉（more-horizontal 图标名——icon-paths 30 名零新增纪律下新名需独立裁定；§5.4 否决论证在册 S4 预登记零激活）。
9. **view.split 计数钉 45 顶格**：下一动作增量 = 新 D 裁定 + 三点套双钉联动同轮纪律延续（bulk-pdf-plan :53-57 + kbd-hints 例7——先例族头注登记链零中断）。