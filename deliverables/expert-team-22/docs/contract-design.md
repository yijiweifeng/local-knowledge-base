# 契约面与组件详细设计 — LocalKnowledgeBase UI 迭代升级专项（expert-team-22 Phase 2 波次 1 架构师线）

- 角色：高见远（首席架构师，MVP 开发专家团）
- 日期：2026-12-25
- 性质：设计细化——src/ 全只读零改动（本轮未写 src/ 任何文件）；真实库 E:\tool\zsk 零触达；零 git；零前台长驻服务。本文 = 本轮详细设计唯一交接依据（零 IPC/零存储——openapi.yaml 为 N/A，架构师线角色规范之 sidecar 要求在本轮纯渲染层 UI 专项下以本文承载）。
- 输入基线（全部当日实读）：spec.md（190 行，Phase 1.5 契约锁定面）/ architecture.md（333 行，Phase 1 本线产出）/ ADR-22-01（路线基线）/ ADR-22-02（global.css 单点热区治理规则）/ prd.md §9（施工序与热区串行核验表）。
- 锚点纪律：全部现状断言挂 file:line，一律 2026-12-25 当日源码实读（行号漂移坑在册——历史文档行号仅参照；Cognee 2026-12-25 设计契约轮判例承用）。判读性表述标「判读/建议」。P0 三禁合规：本文无 emoji 功能图标、无紫粉渐变方案、无模板味占位文案。
- 与设计师线零交叉：本文落盘 docs/，设计师落盘 design/（波次 1 双并发目录正交）。D6/D7 终裁权在设计师，本文 §6 只给技术面事实。

---

## §1 (a) global.css 分区归属切分细则（OD-2 解决产出——iter-1 派发前门禁件）

### 1.1 十四分区标记实读清单（grep '/* ====' 当日机械核验，global.css 总行数 5355 实读）

| # | 行号 | 标记内容（头注逐字摘要） | 结构归属 |
|---|---|---|---|
| 1 | :11 | 设计 token 分区（唯一允许字面量视觉参数的区域）——开始标记 | token 分区（:11-303） |
| 2 | :303 | token 分区结束——结束标记 | token 分区边界 |
| 3 | :404 | 微交互分区（0.11.0 批次 4 C18；三枚 keyframes + 按压反馈两枚；合成层动画红线 :405；reduced-motion 全局归零 :397-402 上方） | 特性分区 |
| 4 | :1104 | 空态统一分区（0.11.0 批次 4 C16；0.17.0 批 1 C110 图标改型；EmptyState 组件形态 + 六槽位类名族） | 特性分区 |
| 5 | :3632 | 属性分区（0.17.0 批 1 C83；阅读区内嵌折叠分区；含 :3739 智能相关笔记 C88 小节） | 特性分区 |
| 6 | :3843 | C92 摘录式摘要（0.17.0 批 1；只增不改） | 特性分区 |
| 7 | :3894 | C85 日历视图（0.18.0 批 2；append-only 零改动） | 特性分区 |
| 8 | :4084 | C84 数据库轻量视图（0.18.0 批 2 iter-2） | 特性分区 |
| 9 | :4316 | C87 文内查询块（0.18.0 批 2 iter-3） | 特性分区 |
| 10 | :4421 | C86 块级引用与嵌入（0.18.0 批 2 iter-4） | 特性分区 |
| 11 | :4487 | C108 模板斜杠菜单（0.18.0 批 2 iter-5；.slash-menu 配方 :4515-4526 surface+1px border+radius-lg+shadow-lg+z45+kb-rise-sm-in） | 特性分区 |
| 12 | :4550 | C95 AI 问答面板（0.19.0 批 3；全部消费既有 token 零新增） | 特性分区 |
| 13 | :4769 | C96 AI 选区处理（0.19.0 批 3 iter-3；区内含 :4951 C109 剪藏小节 + :4980/:5012/:5077 expert-team-21 iter-1/2/3 追加位小节） | 特性分区 |
| 14 | :5196 | expert-team-21 iter-4 C99/C116 TabBar 标签条 + 分屏双 pane（.list-column :5203/.tab-bar :5219/.tab-bar-item :5235/.tab-bar-close :5281/.tab-bar-split :5308/.viewer-panes :5333/.split-divider :5350；至 EOF :5355） | 特性分区（上轮资产） |

结构判读（判读）：:11/:303 为 token 分区成对边界标记（tokens.test.ts:145-148 边界唯一性守护件）；:304-403 为基础区（阅读字号档位 :305-314 / reset :316-345 / ::selection :337-339 / 表单继承 :341-345 / 过渡族五属性 :387-395 / reduced-motion :397-402）；:426-3631 与 :3739-3842 为正文区——数十个 ---- 小节承载原始组件族（布局骨架 :426/搜索栏 :478/按钮 :553/侧栏 :639/标签颜色 :729/条目列表 :892/徽标与标签 :1009/阅读编辑区 :1064/Markdown 排版 :1234/媒体 :1327/编辑器 :1459/弹窗 :1551/视频保存 :1642/状态栏 :1767/思源同步 :1832/批量操作 :2046/命令面板 :2215/置顶与最近 :2323/大纲折叠 :2362/焦点模式 :2458/悬浮预览 :2477/双向链接 :2544/版本历史 :2652/笔记模板 :2819/批量撤销 :2865/高级过滤 :2882/最近搜索 :2892/列表排序 :3176/图片放大 :3208/字数 :3257/文内搜索 :3266/未保存确认 :3344/标签管理 :3353/待办聚合 :3380/命中预览 :3425/快速收集 :3520/全局收集窗 :3555/重命名确认 :3601）。==== 标记为特性章节登记面而非严格连续区域分隔（判读）——分区归属按「token 分区独占 + 追加分区归属 + 既有面冻结只读」三粒度执行。EOF 追加位 = :5355 之后（expert-team-21 先例：:4980/:5012/:5077 追加位小节 + :5196 尾置大节）。

### 1.2 五迭代 append 分区归属表

| 分区面 | 位置（实读） | iter-1 U01 | iter-2 U02 | iter-3 U03 | iter-4 U04 | iter-5 U05 | 归属形态 |
|---|---|---|---|---|---|---|---|
| token 分区 :root | :11-192 | 读 | **独占写**（append-only：高度规则注释族/elevation 规则表注释 :127-131 邻接/focus-ring 候选若新增/D7-b1 若归属本迭代） | 读 | 读 | 读 | 独占（ADR-22-02 §3）+ append-only |
| 暗色覆盖分区 | :201-302 | 读 | **独占写**（新颜色 token 暗色覆盖同步——D7-b1 义务面） | 读 | 读 | 读 | 独占 + append-only |
| 边界标记 | :11 / :303 | 冻结 | 冻结 | 冻结 | 冻结 | 冻结 | 五迭代零改动（tokens.test:145-148 + ADR-22-02 §4） |
| 基础区锚点（过渡族/reduced-motion） | :387-402 | 读 | 读 | 读 | 读 | 读 | 锚点冻结（ADR-22-02 §4 既有锚点同理冻结） |
| 微交互分区 | :404-425 | 读 | 读 | 读（OverflowMenu 入场引用既有 kb-rise-sm-in :414——零写入） | 读 | 读 | 五迭代零写（U07 未排期；新动效一律引既有 token 落各自追加分区——spec §8） |
| 空态统一分区 | :1104-1160 | 读 | 读 | 读 | 读 | **审计只读**（EmptyState 四面同构复查——零弱化） | 零写默认（审计面） |
| 正文区小节族 | :426-3631 + :3739-3842 | 读（palette 族 :2215-2322/焦点环族 :513/:1503/:1527） | 读（按钮族 :553-638 若 D6 归属/D7 消费面） | 读（viewer-actions :1184-1193/按钮族/顶栏 :438/:465-469） | 读（TabBar 族见下行） | 读（五族 :553/:1009/:1551/kbd :4987） | 冻结只读面（零写默认——新规则落追加分区，CSS 级联后写优先承载） |
| et21 追加位小节（kbd/badge-enc/weekly/review） | :4980/:5012/:5077 | 读（kbd 族复查） | 读 | 读 | 读 | 读（kbd 复查） | 上轮资产冻结 |
| et21 iter-4 大节（TabBar/双 pane） | :5196-5355 | 读 | 读 | 读 | **读参照**（.tab-bar-split :5308 现状基线） | 读 | 上轮分区零写（头注「既有规则零改动」纪律承用） |
| iter-1 追加分区 | 新增（EOF :5355 后首段落） | **独占写**（palette 组间发丝界 + 焦点族 append；头注登记「expert-team-22 iter-1 U01 主题分区」） | — | — | — | — | 新建分区（append-only） |
| iter-2 追加分区 | 新增（EOF，iter-1 分区后） | — | **独占写**（对比度修正登记注释族等；D6/D7 实施面归属见 §8.3 新项 A） | — | — | — | 新建分区 |
| iter-3 追加分区 | 新增（EOF，iter-2 分区后） | — | — | **独占写**（.overflow-menu 族 + 动作行三段分组辅助规则 + topbar 960 披露面规则） | — | — | 新建分区 |
| iter-4 追加分区 | 新增（EOF，iter-3 分区后） | — | — | — | **独占写**（.tab-bar-split sticky + 垫层 + 左发丝线规则——缝隙补偿施工细节登记） | — | 新建分区 |
| iter-5 追加分区 | 新增（EOF，iter-4 分区后） | — | — | — | — | **独占写**（五族四态收敛规则——状态色/阴影/透明度面默认） | 新建分区 |

### 1.3 单写者制落地细则（ADR-22-02 承载——串行默认 vs 分区正交并行的安全边界）

1. **串行默认（推荐形态，§8.1 裁定建议）**：1→5 全串行时单写者制自动满足（任一时刻仅一个迭代活跃，EOF 追加位唯一）。每迭代派发书必须声明本迭代分区归属表（ADR-22-02 §5 施工预检纪律注入）；门禁核验镜像 diff 恰合归属声明——允许写入面 = 本迭代追加分区 + 独占分区面（iter-2 之 token 分区），超出 = 违规。
2. **分区正交并行（唯一安全形态，工期压力时启用）**：两迭代 global.css 写入面必须文本不相交（按 §1.2 表核验）+ 分区头注登记归属。本轮主题布局下文本不相交对：iter-2（token 分区 :11-303 独占）∥ iter-4（EOF/TabBar 区增量）；iter-2 ∥ iter-3 亦文本不相交，但 iter-3 为本轮最大件（E=4 双热区+新组件+双宽度走查）并行风险最高，不建议（判读）。
3. **零 git 写序串行（并行启用的硬前置）**：零 git 环境无分支合并机制——双迭代同文件同时写 = last-writer 覆盖风险（快照=回滚锚点是事后机制非并发安全网）。并行启用时须编排层写序串行：A 迭代完成写入+快照锚定后 B 迭代方可写入（或两迭代写入时间错开 + 镜像 diff 恰合归属声明兜底）。真并发写不推荐（判读——ADR-22-02 §2 分区切分是文本级安全形态，物理写序安全须编排层承载）。
4. **边界标记冻结**：:11/:303（token 分区边界）与 :387-402（过渡族/reduced-motion 锚点）五迭代零改动；违反 = tokens.test:145-148 结构守护红 + 门禁拒绝。
5. **违反处置**：跨分区写入 = 文件级冲突高危面——镜像 diff 检出超归属写入面，打回编排者按「小改/大改」判定流程处置（team-lead.md 体例；契约面移动 = 大改）。

---

## §2 (b) overlayOpen 21→22 插位案（U03 溢出容器受控增量）

### 2.1 既有 21 项名单实读盘点

**overlayOpen 表达式块**（App.tsx:258-288，keydown 时刻 plain 读取零订阅）逐项（21 项机械核验）：

1. s.renameConfirm !== null（:259）/ 2. s.commandPaletteOpen（:260）/ 3. s.quickSwitcherOpen（:261）/ 4. s.shortcutHelpOpen（:262）/ 5. s.settingsOpen（:263）/ 6. s.syncPanelOpen（:264）/ 7. s.linkCollectorOpen（:265）/ 8. s.videoSaverOpen（:266）/ 9. s.exportDialogOpen（:267）/ 10. s.tagDialogMode !== null（:268）/ 11. s.templateDialogOpen（:269）/ 12. s.advancedFilterOpen（:270）/ 13. s.backupDialogOpen（:271）/ 14. s.importDialogOpen（:272）/ 15. s.lightboxSrc !== null（:273）/ 16. s.unsavedChangesOpen（:274）/ 17. s.tagManageOpen（:275）/ 18. s.mergeConfirm !== null（:276）/ 19. isAiReplaceConfirmOpen()（:280，C96 信号源）/ 20. isClipDialogOpen()（:284，C109 信号源）/ 21. isNoteKeyDialogOpen()（:288，C106 信号源）。

**门控语义**：shortcuts.ts:192 `if (ctx.overlayOpen && !isEscDef(def)) return null;`——overlayOpen 为真时非 Esc 快捷键全部屏蔽（模态纪律）；Esc 定义（overlay.close）恒放行。

**负断面**（shortcuts.test.ts:1147-1149）：三非模态层不入名单断言（tagColorPickerTag/hitsOpen/captureOverlayOpen）；非模态八层先例族 = inNoteFind/hitsPreview/aiPanel/relatedPanel/captureOverlay/tagColorPicker/slashMenu/selectionAi（closeTopLayer 序表实读 :209-321 各层头注「非模态不入 overlayOpen」逐条申明）。

**closeTopLayer 层序表**（shortcut-table.ts:116-341，33 检查链实读）：浮层 16 层（commandPalette :119 → quickSwitcher → shortcutHelp → settings → syncPanel → linkCollector → videoSaver → exportDialog（锁定）→ tagDialog（锁定）→ templateDialog → advancedFilter → backupDialog（锁定）→ importDialog（锁定）→ clipDialog（锁定 :188）→ noteKeyDialog（锁定 :199））→ lightbox（:205）→ inNoteFind（:212）→ hitsPreview（:219）→ aiPanel（:230）→ relatedPanel（:239）→ captureOverlay（:245）→ unsavedChanges（:252）→ tagManage 同开态前置专检（:261）+ tagsManage（:268）→ renameConfirm（:276）→ mergeConfirm（:283）→ aiReplaceConfirm（:293）→ tagColorPicker（:301）→ slashMenu（:309）→ selectionAi（:319）→ 焦点模式（:323）→ 编辑态（:329 脏检查 → unsavedChanges）→ 搜索态（:338）。单一入口纪律：浮层组件零自建 window 级 Esc 监听（App.tsx:249 共享约定 + shortcut-table.ts:91）。

### 2.2 U03 溢出容器插位案（建议——判读）

spec §5 锁定面：overlayOpen 21→22 受控（唯一增量=U03 溢出容器）；若 Phase 2 定稿改零浮层备选（双档布局案 c）则 21 恒定。spec §2 iter-3 范围已锁 OverflowMenu 新组件（~100 行级自构轻量容器）——浮层容器案为活跃路径。插位案四件 + 同步义务：

1. **closeTopLayer 插位**：浮层组末——selectionAi（:319-321）之后、焦点模式（:322-326）之前。理由（判读）：菜单类瞬态面同族段（slashMenu :305-311 / selectionAi :312-321 先例语义链「Esc 先关菜单再触发焦点/编辑态」）；OverflowMenu = 锚定下拉菜单（slashMenu 同族形态）； viewer 动作行作用域（阅读区上下文）——焦点模式/编辑态为后段语义，既有三段链零扰动。
2. **overlayOpen 增项**：App.tsx:288 isNoteKeyDialogOpen() 之后加 isOverflowMenuOpen()（C96/C109/C106 信号源消费同族先例 :280/:284/:288——keydown 时刻 plain 读取零订阅）。
3. **挂载块**：App.tsx:510 NoteKeyDialog 挂载行之后追加 `{overflowMenuOpen && <OverflowMenu />}`（挂载区尾 = DOM 尾 = z45 族最上 paint 层，§2.4 论证）。
4. **lib 信号源**：lib/overflow-menu.ts 新建（C-19 模块级信号源——slash-menu.ts/related-panel.ts 同族：注册即开态 + tryCloseOverflowMenu(): true = 曾打开且已请求关闭（序层消费）/ false = 未打开（序表续下）——related-panel.ts:51 签名先例逐字）。
5. **四处同步义务**（C106 DESIGN §5.5 先例 + 本文补全）：① shortcut-table.ts 头注 + 序表注释登记（:93-114 序表注释面）② closeTopLayer 实现插位（本文件承载）③ App.tsx overlayOpen 名单增项 ④ **shortcuts.test.ts:1145 计数钉受控更新（21→22）+ :1128 it 标题链登记**——关键发现：任务书碰撞面清单未登记此钉；shortcuts.test.ts:1144-1145 实读确认 `(block.match(/\|\|/g)).length + 1` 计数断言 expect(count).toBe(21)——U03 名单增项不做受控更新必红。此为同类第四次受控同步实例（先例链 17→18 C73 / 18→19 C96 / 19→20 C109 / 20→21 C106 / 21→22 U03——it 标题内登记链逐字在册 :1128）。

### 2.3 Esc 链分析

- **单一入口**：OverflowMenu 零自建 window Esc 监听（共享约定 App.tsx:249）——Esc 经 closeTopLayer 注册面（lib 信号源 tryClose 承载，store 零触达）。
- **同开面零扰动证明**：菜单槽位 = 浮层组末 → 与任何上层（palette/对话框族）同开时 Esc 先关上層（固定序表语义——代码库既有固定优先级模型，非时新模型，全层一致）；与焦点模式/编辑态/搜索态同开时菜单先关（槽位在其前）——「Esc 先关菜单再触发编辑态脏检查」语义链零扰动（slashMenu 先例同口径）。
- **任务锁面**：OverflowMenu 零写面（菜单项点击即执行既有动作闭包）——Esc 即关（hitsPreview/slashMenu 同口径），零锁定需求；对比 clipDialog/noteKeyDialog 锁定族（close busy 内部 no-op）不适用（判读）。
- **注册表键位零触**：shortcuts 131 例受保护面——U03 零新键位（spec §3 键位面锁定）；overlay.close 定义零改动，仅名单计数面受控（§2.2 ④）。

### 2.4 零碰撞证明面

- **z-index**：OverflowMenu = 45 族（slash-menu :4524 z45 先例——锚定菜单同阶；阶梯登记 :2365「高于批量操作栏 5、低于同步面板 60 与遮罩 100」）。DOM 尾挂载（挂载区尾）= 同阶 z45 最上（三面板 :2378/:2561/:2669 互斥 / 命中预览 :3440 / 最近搜索 :2899 / 文内搜索条 :3274 / slash-menu :4524 同阶——DOM 序 tie-break）。更高阶（同步面板 60 :1919 / modal 100 :1561 / tagManage 族 101-102 :805/:809）不受扰——菜单不跨阶。
- **层序**：closeTopLayer 33 检查链插位浮层组末——上层语义零变（证明面 §2.3）。
- **计数钉**：shortcuts.test:1145 受控更新后判别力零弱化（精确计数 22 保持；期望值溯源 spec §5 契约面而非实现返回值——反作弊禁④纪律）。
- **负断言面**：isOverflowMenuOpen() 新项与 shortcuts.test:1147-1149 三非模态负断言（tagColorPickerTag/hitsOpen/captureOverlayOpen）零碰撞（新项不同词法）。
- **batch5 it3 面**：NoteKeyDialog canary（App 挂载/overlayOpen 第 21 项既有）——U03 挂载区尾增量零触 NoteKeyDialog 行，toContain 面零碰撞（batch5 头注 :30-31「App 挂载区增量零触碰 overlayOpen 块正则面」纪律承用）。

### 2.5 非模态先例张力登记（判读/advisory——非代理裁定）

代码库先例：非模态八层全部不入 overlayOpen（§2.1 负断面）。若 OverflowMenu 循 slashMenu 非模态先例 → 仅 closeTopLayer 插位 + 挂载，overlayOpen 21 恒定 + shortcuts :1145 受控更新豁免（四处同步缩为两处：插位 + 挂载）——成本更低。但 spec §5 锁定「21→22 受控（唯一增量=U03 溢出容器）」+ §7「overlayOpen 22 槽层序零碰撞」——本契约按 spec 锁定面给出插位案（§2.2）；张力事实登记于此，若设计师/编排者裁定改采非模态先例面，属 spec 变更（大改判定流程，编排者裁定）。本文不代行裁定。

---

## §3 (c) OverflowMenu 组件契约（iter-3 新组件——spec §7 锁定面承载）

### 3.1 文件落位

| 文件 | 形态 | 承载 |
|---|---|---|
| src/renderer/components/OverflowMenu.tsx | 新建（~100 行级——spec §7 锁定） | 纯展示组件（SlashMenu.tsx 同族纪律：零 hooks 零监听——开合/键盘状态由调用面 + 信号源承载，SlashMenu.tsx:20-21 先例） |
| src/renderer/lib/overflow-menu.ts | 新建（C-19 模块级信号源） | 开合态 + tryCloseOverflowMenu（related-panel.ts:51 / slash-menu.ts 同族签名） |
| src/renderer/App.tsx | 改动（挂载区尾 + overlayOpen 增项） | §2.2 ②③ |
| src/renderer/components/ViewerEditor.tsx | 改动（动作行三段分组重排） | 常驻/溢出分界 + moreBtnRef 焦点回还（§3.4） |
| src/renderer/lib/shortcut-table.ts | 改动（closeTopLayer 插位 + 头注登记） | §2.2 ①② |
| src/renderer/styles/global.css | iter-3 追加分区（.overflow-menu 族） | §1.2 归属表 |
| src/shared/__tests__/batch6-contract-guards.test.ts | it6/it7 canary 追加 | §5.1 |

### 3.2 props 接口建议（判读/建议——~100 行级结构）

```typescript
/** 溢出菜单项（ViewerEditor 侧原动作闭包注入——title 词族 verbatim 零改动，spec §5） */
export interface OverflowMenuItem {
  id: string;        // 稳定键（canary 锚点面 + React key）
  label: string;     // 按钮文案 verbatim（原动作行 title 词族——分组只动排布不动文案）
  title: string;     // hover 披露 verbatim（原 title 属性逐字）
  icon?: IconName;   // 图标面（chevron-down/menu-list 既有名或零图标——纯文本钮先例；30 名锁定零新增）
  run: () => void;   // 动作闭包（ViewerEditor 侧原闭包——零动作逻辑迁移，五条件渲染矩阵零触碰）
}

export interface OverflowMenuProps {
  groups: ReadonlyArray<{ title: string; items: OverflowMenuItem[] }>; // 三段分组承载（面板组/动作组/主操作组——常驻高频 + 低频入溢出）；单组退化面零组头
  onClose: () => void; // 关闭回调（信号源消费面——项选中后 ViewerEditor 侧 run + close 编排）
}
```

结构建议（判读）：组件本体 ~60 行（组头循环 + 项行循环 + aria 面）+ 信号源 ~30 行 + 类型 ~10 行 ≈ 100 行级达成。项行形态 = 原生 button 元素（Tab 可达 + 点击即执行）；组头 = micro 标签族（§3.5）。

### 3.3 z-index 取值与高度配方

- z-index: 45（slash-menu :4524 先例同阶）+ DOM 尾挂载 = 同阶最上（§2.4 证明面）。
- 高度/边框配方（spec §7 锁定）：box-shadow: var(--shadow-md) + border: 1px solid var(--border) + radius-lg——消费 O-1 elevation 规则表（§7.3 首消费者登记；slash-menu :4521-4523 同配方参照——唯阴影档不同：slash-menu lg，OverflowMenu md）。
- 入场：kb-rise-sm-in 既有 keyframe（:414）+ var(--duration-base) var(--ease-out)（slash-menu :4525 同配方；零新动效 token——spec §8；reduced-motion :397-402 自动覆盖零逐组件处理）。

### 3.4 Esc 与焦点管理

- **Esc**：closeTopLayer 注册即开态（§2.2 ①——lib 信号源 tryCloseOverflowMenu 承载）；零组件自建 window 监听（共享约定）。
- **焦点回还**：关闭时焦点回还「更多」钮——aiPanel/relatedPanel 先例同族（ViewerEditor.tsx:485 relatedBtnRef.current?.focus() / :506 aiBtnRef.current?.focus()）；ViewerEditor 持 moreBtnRef。
- **开启焦点**：零自动聚焦（判读——下拉菜单无输入面；palette 自动聚焦 :64-66 为输入框语义，不同族）。菜单项原生 button = Tab 可达。
- **roving 高亮**（可选增强面，判读）：slashMenu highlightIndex 先例（SlashMenu.tsx:43-44 roving 高亮索引 + aria-selected 双通道）——OverflowMenu 若需键盘 roving = 调用面状态机承载（组件零监听纪律）；~100 行级最小契约面建议零 roving（点击 + Tab 承载），设计师终裁。
- **外部点击关闭**（设计决策面，advisory）：slashMenu 先例无外部点击关闭（Esc/选中仅）；若需外部点击关闭 = document 级 mousedown 监听（零 Esc 自建面，不违共享约定）。最小契约面建议：Esc + 项点击 + more 钮 toggle 关闭（三通道），零遮罩零外部点击（判读——设计师终裁）。

### 3.5 palette-row 词族引用清单（global.css 实读——spec §7「复用 palette-row 词族：行形态/组头 micro 标签/active 态同谱」）

| 词族面 | 锚点 | 现状配方 | OverflowMenu 引用形态 |
|---|---|---|---|
| .palette-row（行形态） | :2261-2274 | flex / gap --space-sm / padding --space-sm --space-xl / font-size --font-size-body / cursor pointer / border none / background none / color --text | 行形态同谱（菜单项行） |
| .palette-row.active（active 态） | :2276-2282 | background --accent-softer + title --accent-strong | active/高亮态同谱 |
| .palette-row-title | :2284-2290 | flex:1 / min-width:0 / ellipsis | 项文案承载同谱 |
| .palette-group-title（组头 micro 标签） | :2252-2259 | --font-size-micro / 600 / --text-faint / uppercase / letter-spacing 0.08em | 组头同谱（三段分组组头） |
| .kbd（键帽族） | :4987-4997（C122 案 B） | 五要素泛化（padding 1px/1px border/radius-xs/surface 底/text-faint/micro/line-height 16px） | 零引用（判读——菜单项为动作行按钮无键位绑定，actionBindingFor 零映射面） |
| .slash-menu 菜单配方（增强参照） | :4515-4526 | surface + 1px border + radius-lg + shadow-lg + z45 + kb-rise-sm-in | 容器配方参照（阴影档改 md——spec §7 锁定） |
| .slash-menu-group（组头参照） | :4529-4536 | --space-3xs --space-md / micro / 600 / text-faint / 0.08em / nowrap | 组头紧凑档参照 |
| .slash-menu-item-active | :4544-4546 | accent-softer 浅染（history-item-active 同族——瞬态高亮不占常驻配额） | 高亮行浅染参照 |

### 3.6 a11y 结构建议（判读——设计师 a11y 终裁面）

- 代码库先例：SlashMenu = role="listbox" + aria-label + role="option" + aria-selected + id 锚（SlashMenu.tsx:60-72——「选择菜单」语义：模板选择）。
- OverflowMenu = 动作菜单（项点击即执行）——语义上 menu/menuitem 更准确；但代码库先例 = listbox 族。建议（判读）：role="menu" + role="menuitem"（a11y 标准动作菜单语义）或循先例 listbox/option——设计师终裁；无论哪案，按钮 title + aria-label 双全纪律（Icon.tsx:15-16 纯图标按钮支撑面）+ 溢出钮图标 chevron-down（icon-paths-core.ts:121）/menu-list（:20）既有名或纯文本「更多」（WeeklyView 纯文本先例——architecture §7.3）。

### 3.7 batch6 canary 测试锚点面建议（§5.1 it6 承载）

锚点选型纪律（判读）：锚 = 稳定结构字面量（类名/export 名/id 属性），避动态值；batch5 canary 族形态（readFile + toContain 源码级静态断言——零 jsdom 基建先例 item-list-search/tag-manage-dialog 手法）。建议锚点面：OverflowMenu.tsx 文件在位 + `export interface OverflowMenuProps` + lib/overflow-menu.ts `tryCloseOverflowMenu` 导出在位 + App.tsx 挂载行字面量 + `isOverflowMenuOpen()` overlayOpen 增项字面量 + shortcut-table.ts `tryCloseOverflowMenu()` 插位字面量 + shortcuts.test :1145 受控更新后计数 22 自证 + ViewerEditor 分组容器类名锚 + topbar 披露面锚。

---

## §4 (d) 行几何联动检查（VIRTUAL_ROW_HEIGHT 四常量重标定义务逐迭代裁定）

### 4.1 行几何触面定义（实读）

VIRTUAL_ROW_HEIGHT 四常量（constants.ts:274-276 COMPACT 64 / STANDARD 108 / LOOSE 116 + :280 PIN_TITLE 26）仅治理 ItemList .list-item 行几何（C120 窗口化消费面 ItemList.tsx:342 密度→行高映射）。行几何触面清单（global.css 实读）：.list-item padding（:917）/ .list-item-title font-size（:941）/ .list-item-snippet line-height 1.55 + 2 行 clamp（:952-960）/ .list-item-meta margin-top（:962-968）/ 行内 badge 几何（badge 族 :1009-1063；ItemList.tsx:406-411 普通分支/:472-475 回收站分支/:543 周分支行内承载实读）/ .btn-restore height 26px（:628 行内）/ 密度覆盖块（:982-993）。

### 4.2 五主题行几何触面扫描与逐迭代裁定（±20% 带口径）

| 迭代 | 触面扫描（实读判读） | 是否触 padding/字号/摘要行/行高 | 重标定义务裁定 |
|---|---|---|---|
| iter-1 U01 | MarkdownEditor 焦点（零几何）+ palette 组间发丝界（.palette-group border——palette 行 ≠ ItemList 行）+ 焦点族 append（focus-ring = box-shadow 面零几何） | 否 | **零义务**（四常量不动） |
| iter-2 U02 | token 分区 append（注释族/focus-ring 候选/对比度修正登记）——色/阴影/注释面；字号阶梯 10 档零触碰（spec §8 硬纪律）；D6/D7 = 色引用面零几何 | 否 | **零义务** |
| iter-3 U03 | viewer 动作行（:1184-1193 flex-wrap——动作行 ≠ ItemList 行）+ topbar（App.tsx:406-437）+ OverflowMenu 新组件行（palette-row 词族 ≠ ItemList 行） | 否 | **零义务** |
| iter-4 U04 | .tab-bar-split sticky + 垫层（TabBar ≠ ItemList；sticky 在流内零几何变化——tab-bar 自然行高结构值豁免 :5217 头注） | 否 | **零义务** |
| iter-5 U05 | 五族四态收敛——默认面 = 状态色/阴影/透明度（hover/active/focus/disabled）零几何；**条件触发面** = 行内族：badge-{type}/badge-lock/badge-enc（ItemList 行内承载实读）+ btn-restore（:625-637 行内）——若四态收敛触 badge/btn-restore padding/字号/line-height → 行几何变化成立 | 条件触（仅几何参数变更时） | **条件义务**（触发条件见 §4.3） |

### 4.3 iter-5 条件义务裁定细则

- **触发条件**：四态收敛改动触及行内族（badge/btn-restore）几何参数（padding/字号/line-height/height）。
- **裁定程序**（触发时）：rig 三步标定法 §5.4（CSS 结构估算 → rig 抽样实测 → ±20% 带判定 → 常量回写注释 + ITERATION-NOTES 登记；AC-09 measure-before-change——architecture §4.1 红线件）。
- **带口径基线锚**：rig 实测 57.2/104.4/112.4/25.6 vs 名义 64/108/116/26（全落 ±20% 带零修正义务——CHANGELOG [0.21.0] 披露，architecture §0 当日实读转承）；带边界 = 名义值 × 0.8~1.2。
- **守护前置预检**（触发时）：item-list-lock-badge 4 例（接入点数=3 钉——architecture §4.1 renderNoteRow 行内面义务）+ item-list-search 6 例。
- **关键依赖面事实（判读）**：badge 几何收敛若需触 ItemList.tsx 源码面，与 ItemList 本轮零触碰冷却裁定（spec §3「ItemList.tsx 任何触碰——热区冷却」）冲突 → badge 收敛应一律承载于 CSS 面（global.css badge 族规则 + iter-5 追加分区），零 ItemList.tsx 触碰；若 CSS 面不足（结构级变更）→ 编排者重裁冷却裁定（大改判定流程）。本文按「零 ItemList 触碰」前提给出裁定。
- **密度面零触确认**：密度三档（:978-993）非五主题触面（U10 未排期；密度 ≠ 字号 :978-981 头注）——零义务。

---

## §5 (e) 测试接线计划

### 5.1 batch6-contract-guards.test.ts canary 族结构建议（判读）

- **落位**：src/shared/__tests__/batch6-contract-guards.test.ts 新建（本轮新守护体系；batch5 保持冻结 13 例——architecture §5.3 建议①承载；守护文件单写者纪律 ADR-22-02 同构）。
- **头注登记链**（batch5 :1-35 模板承用）：各 it 职责逐条登记 + 后续迭代预登记（append-only 承载零 skip 零 todo——反作弊禁⑤面「红相位以台账登记承载」）+ 碰撞面预登记（含 §5.4 全表转承）。
- **逐迭代 itX 落位建议**（编号 = 落位序，头注登记 iter 归属；append-only = 对前迭代 it 零触）：

| 迭代 | it 落位 | canary 锚点面 |
|---|---|---|
| iter-1 | it1 createBlankNote 普通新建路径置位（store.ts 函数体增量锚——R11 案 B 面；AppState 字段零新增自证）；it2 palette 发丝界 CSS 落位（global.css iter-1 追加分区 + .palette-group 相邻选择器字面量）；it3 overlayOpen 21 恒定自证（shortcuts.test :1145 面零触声明——iter-1 零 overlayOpen 增量） | 源码级 readFile + toContain |
| iter-2 | it4 token 分区 append 对账（高度规则注释族落位 + D6/D7 实施面若归属本迭代——§8.3 新项 A）；it5 tokens.test 13 例零弱化自证链（COLOR_TOKENS 面若 b1 名单 +1 行登记） | 同上 |
| iter-3 | it6 OverflowMenu 全链 canary（组件/信号源/App 挂载/overlayOpen 第 22 项/closeTopLayer 插位/shortcuts :1145 受控更新登记——§3.7 锚点面）；it7 ViewerEditor 三段分组锚 + topbar 披露面锚 | 同上 |
| iter-4 | it8 .tab-bar-split sticky 落位（global.css iter-4 追加分区字面量 + TabBar.tsx 零 DOM 改动声明——batch5 it11 全字面量零触自证） | 同上 |
| iter-5 | it9 五族四态收敛 canary + 审计台账落位 + badge/kbd/EmptyState 零弱化声明（条件义务面裁定结果登记） | 同上 |

### 5.2 受保护面镜像清单（cmp IDENTICAL 面——机械 it( 锚定计数当日核验，2026-12-25）

| 守护面 | 例数（机械锚定核验） | 文件 | 镜像口径 |
|---|---|---|---|
| siyuan 族 | 192（23+43+48+67+11） | core/siyuan/__tests__ 五件 | IDENTICAL |
| note-service | 30 | core/__tests__/note-service.test.ts | IDENTICAL |
| shortcuts | 131 | renderer/lib/__tests__/shortcuts.test.ts | **登记例外**：iter-3 :1128 标题 + :1144-1145 计数钉受控更新面（21→22，C106 同类第四实例）；其余例面 IDENTICAL |
| tokens | 13 | renderer/styles/__tests__/tokens.test.ts | **条件登记例外**：若 D7-b1 归属落地 → COLOR_TOKENS :81-116 名单 +1 行（append-only 零弱化，C46/C55/C54 先例）；否则 IDENTICAL |
| virtual-list | 16 | renderer/lib/__tests__/virtual-list.test.ts | IDENTICAL |
| item-list-search | 6 | renderer/components/__tests__/item-list-search.test.ts | IDENTICAL（ItemList 零触） |
| ipc-contract | 59 | shared/__tests__/ipc-contract.test.ts | IDENTICAL（零新增频道） |
| batch4-contract-guards | 12 | shared/__tests__/ | IDENTICAL（版本常量零触） |
| batch5-contract-guards | 13 | shared/__tests__/ | IDENTICAL（冻结；batch6 新文件承载） |
| kbd-hints | 7 | renderer/lib/__tests__/kbd-hints.test.ts | IDENTICAL（45 恒定） |
| icon-governance | **20**（机械锚定计数） | renderer/components/__tests__/icon-governance.test.ts | IDENTICAL（零新增图标名）。**计数漂移登记**：spec §5/architecture §0/§5.1 记「22 例」为陈旧计数——文件头注 :34/:431「it( 计数 19→20 登记」双重在册为权威（纪律「测试计数以 it() 机械计数为权威——代理自报数字一律机械核验」spec §11）；镜像清单以 20 为准，漂移因判读 = 陈旧计数沿 architecture→spec（Phase 1.5 生成链）传递，待编排者落册确认 |
| tab-state | 7 | renderer/lib/__tests__/tab-state.test.ts | IDENTICAL |
| item-list-lock-badge | 4 | renderer/components/__tests__/item-list-lock-badge.test.ts | IDENTICAL（iter-5 条件义务预检面） |
| draft-guard | 8 | renderer/lib/__tests__/draft-guard.test.ts | IDENTICAL（iter-1 U01④ 零弱化） |
| note-crypto | 10 | core/__tests__/note-crypto.test.ts | IDENTICAL |
| viewer-chunk-schedule | 6 | renderer/lib/__tests__/viewer-chunk-schedule.test.ts | IDENTICAL |
| list-window | 6 | renderer/lib/__tests__/list-window.test.ts | IDENTICAL |

总量基线：134 测试文件（find 机械计数当日核验）——文件清单零缺失；it( 计数零减（2307 起点只增——architecture §0 基线转承）。源码面镜像：ItemList.tsx（零触）/ store.ts（状态面零触——函数体伴生最小增量先例 R11 案 B 除外，iter-1 声明面）/ constants.ts（四常量零触）/ commands.ts（45 零触）/ shortcut-table.ts（除 iter-3 插位面）——镜像 diff 恰合声称修改集（architecture §6 步 8 纪律）。

### 5.3 反作弊五禁执行面（architecture §5.2 承用）

① 测试文件/用例被删禁止（文件清单零缺失 + it( 计数零减——134/2307 起点只增）；② 保留测试断言数下降/删 import 族禁止（expect 计数只增 + 受保护件镜像 cmp IDENTICAL——§5.2 登记例外面除外）；③ 新增 skip/xfail/.only/focus 禁止（numPending/numTodo=0；红相位以台账登记承载零 skip 静音）；④ 断言硬编码实现输出/裸 any/tsconfig 弱化禁止（batch6 canary 期望值溯源契约文档——结构字面量非实现返回值；裸 any 零；@ts-* 零）；⑤ 框架配置篡改禁止（package.json deps 面/tsconfig×3/vitest.config.ts/electron.vite.config.ts 零触——UI 专项全部在源码面达成；mtime + 内容指纹自证）。执行方式：独立机械扫描脚本落仓外（Temp/）+ 快照镜像 cmp + 源码锚点实读（仓库非 git——「文件清单 + 计数台账 + mtime 自证 + 镜像 cmp」替代 git diff）。

### 5.4 literal-stable 碰撞预判（逐项——含本轮新发现面）

| 碰撞面 | 锚点（实读） | 本轮预判 | 处置 |
|---|---|---|---|
| item-list-search.test.ts:27 锚点 | `{visibleHits.map((hit: SearchHit)`（:33 indexOf 锚——当日实读落点 :31-35 区间） | **零碰撞**——ItemList 本轮零触裁定（spec §3 冷却）；未来轮触碰时 literal-stable 消解先例适用（改接线迁就锚点——C120 先例 architecture §1.5） | 零动作 |
| batch5 it11 a11y 结构锁 | `<div className="tab-bar" role="tablist" aria-label="打开的笔记">`（batch5:216 实读）+ it11 全字面量族（:211-232 实读：import 面/aria-pressed/setSplitEnabled/App 挂载行等 17 断言） | **零碰撞（案 ① sticky）**——U04 推荐案 ① 零 DOM 改动（architecture §7.2）；案 ② 结构重构 = 碰撞（受控更新） | 案 ① 锁定则零动作；案 ② 则受控更新（canary 锚点更新 + 语义保持 + 行为例只增） |
| bulk-pdf-plan.test.ts:54-57 计数钉 | commands.ts `id: '` match toHaveLength(45)（:54-57 实读；it 标题受控更新链全登记） | **零碰撞**——本轮零新增 palette 动作（45 恒定锁定 spec §5；OverflowMenu 项 = 既有动作行按钮重排非新增 palette 动作） | 零动作 |
| kbd-hints 例7 顶格钉 | 例7「palette 动作 id × 注册表 def id 交集面钉 = {help.open}（45 枚同源口径）」（kbd-hints.test.ts:90 实读） | **零碰撞**——零新增动作；U01 badge-act 次案与 kbd 面正交（actionBindingFor 四枚映射零触——architecture §7.4） | 零动作 |
| **shortcuts.test.ts:1145 overlayOpen 计数钉** | `(block.match(/\|\|/g)).length + 1` → expect(count).toBe(21)（:1144-1145 实读；it 标题 :1128 链登记面） | **必受控更新面（本轮新发现——任务书碰撞面清单未登记）**：U03 overlayOpen 21→22 → 计数 22 → 钉红 | 受控更新（:1145 toBe(22) + :1128 标题链登记「21→22 U03 溢出容器——C106 同类第四实例」）；判别力零弱化自证（精确计数保持；期望值溯源 spec §5 契约面——禁④纪律）。处置序 = 碰撞预判在册 → 受控更新（architecture §5.4 协议：锚点原位替换 + 头注登记链 + 行为例只增） |
| batch5 it3 NoteKeyDialog canary | App 挂载/overlayOpen 第 21 项既有字面量（batch5:57-71 头注面） | **零碰撞**——U03 挂载区尾增量零触 NoteKeyDialog 行；toContain 面词法零交集 | 零动作 |
| ViewerEditor 动作行按钮计数 | batch5 头注 :32「按钮计数 17→18 = 设计师 R7 已登记拥挤度面（零测试钉现值——grep 核定）」 | **零碰撞**——分组重排零按钮增减（20 渲染面 = 17 无条件 + 3 条件，ViewerEditor.tsx:956-1137 实读盘点） | 零动作 |

---

## §6 (f) D6/D7 技术面复核（供设计师终裁输入——终裁权在设计师，本文给技术面事实）

### 6.1 D6：btn-primary 底色改引 --accent-strong 消费面盘点

- **定义面**（global.css 实读）：.btn-primary base :593-597（background var(--accent) #0d9488 / border-color var(--accent) / color var(--on-accent)）+ hover :599-602（background var(--accent-strong)）+ active :604-606（background var(--accent-deep)）。
- **tsx 消费面**（机械计数）：20 文件 34 处 className 引用（BackupDialog×6 / App.tsx:411 新建笔记 / ExportDialog×2 / MergeConfirmDialog / MarkdownEditor:542 / RenameConfirmDialog×2 / NoteAttributesSection / NoteKeyDialog / ShortcutHelpDialog / ClipDialog / ImportDialog / SiyuanSyncPanel / SettingsDialog / UnsavedChangesDialog / TagManageDialog / VideoSaver / ItemList / LinkCollector / TagBatchDialog / AiReplaceConfirmDialog）——**D6 = 纯 CSS 单点改引（:594-595 两行），tsx 零改动**（className 不变）。
- **对比事实**：light 侧 #0d9488→#0f766e（白字对比升——spec §8「5.47:1 达标」口径转承；rig 明暗双底对照义务在册）；dark 侧 --accent-strong 暗值 #5eead4（:220）+ --on-accent 暗值 #062a25（:223，头注「on-accent 亮主色按钮上深字保对比」:218）——暗侧按钮变亮（亮底深字，对比方向安全；视觉重量变化 = 设计师目检面）。
- **hover 同色碰撞事实（设计师须裁定）**：hover 现值 = var(--accent-strong)（:600）——base 改引后 base 与 hover 同色，hover 反馈消失。阶梯需重裁（判读/建议：hover→accent-deep、active→更深档，或 hover 保留过渡族可辨性——设计师终裁）。
- **同色集中披露**：.btn-restore（:631）已消费 --accent-strong（文字色）——D6 后 btn-primary 与 btn-restore 共用 accent-strong 色面（角色不同：主按钮底/次按钮文字色，零碰撞，披露面）。
- **守护面**：tokens.test 等值红线 :166-175 钉 --accent #0d9488 / --accent-strong #0f766e 值——D6 零值移动（仅改引用）→ 13 例零弱化自证成立。

### 6.2 D7-b1：新增专属元信息 token 义务面

- **现状**：--text-faint 定义 :26（light #98a2b3）/ 暗色覆盖 :216（#717d89）；COLOR_TOKENS 名单 :85 在列（防漏调校面）；暗色头注 :213「弱文字为元信息级非正文」定位已登记。
- **消费面**（机械计数）：91 行 var(--text-faint) 引用——族分类（实读归置）：元信息/时间/计数族 ~20 处（list-item-time :973/viewer-time :1218/type-count :705/palette-row-time :2295/link-item-time/history-item-bytes/viewer-words/hit-preview-count/db-card-meta/weekly-card-label 等）+ 组头/标题微标签族 ~24 处（sidebar-title :657/list-header :911/palette-group-title :2256/pin-section-title :2337/outline-title/link-panel-title/filter-section-title/ai-panel-title 等）+ 提示/占位族 ~18 处（search-input/palette-input placeholder/editor-hint :1544/form-hint :1618/palette-empty-hint/query-block 族等）+ 空态族 ~10 处（sidebar-empty :887/list-empty :997/viewer-empty/empty-state-desc :1147 等）+ 弱化/非活动族 ~10 处（todo-check :3393/calendar-cell-outside/db-td-faint/summary-auto-tag 等）+ 操作钮面 ~7 处（search-clear/search-recent-x/bulk-chip-remove/hit-preview-close 等）+ 指示点背景面 2 处（mcp-dot.off :1829/sync-dot :1872——background 消费非文字对比面）+ kbd 键帽面 1 处（.kbd :4993）。
- **b1 义务面（四同步点）**：① :root 新 token 定义（token 分区 append-only——iter-2 独占面）② 暗色覆盖分区新 token 暗值（:201-302）③ COLOR_TOKENS 名单 +1 行（tokens.test.ts:81-116——append-only 零弱化；先例 C46 标签色板八键 :109-111 / C55 badge-lock :112-113 / C54 find-toggle-active :114-115 三例名单追加惯例逐字在册）④ 消费面切换（元信息族子集 N 行——具体子集 = 设计师 D7 终裁面）。
- **b1 成本判读**：镜像清单 tokens.test.ts 登记例外面（+1 行）；语义增益 = 元信息专属词族（text/dim/faint 三阶梯保留 + meta 档新增；U02 台账/U05 状态族稳定词族供给——spec §8「设计侧倾向」在册）。

### 6.3 D7-b2：消费面上调 --text-dim 触面

- **b2 = 零新 token**，元信息消费面由 text-faint 切换至 --text-dim（既有更深档 :25 #667085 / dark :215 #a3adb8）。
- **触面**：同 ④ 消费面切换 N 行（零 ①②③ 义务——无新 token/无暗色覆盖/无名单）。
- **对比面**：text-dim 消费现值 59 行（机械计数）——meta 面并入 dim 档后 --text-dim 消费面 59+N 行扩张；语义混同成本 = 三阶梯（text/dim/faint）退化为两阶，元信息与次级正文同色（设计语义裁定面——spec §8「设计侧倾向 b1」在册）。
- **守护面**：b1/b2 均零触等值红线（text-faint/text-dim 值不在 :166-175 钉名单）；rig 明暗双底实测义务同（31 对 [D-11] 基线输入——spec §9.2 U02③）。

### 6.4 两案落地成本对比表（设计师 D6/D7 终裁输入）

| 维度 | D6（btn-primary→accent-strong） | D7-b1（新 meta token） | D7-b2（消费面→text-dim） |
|---|---|---|---|
| 改动面 | global.css 2 行（:594-595） | global.css 2 行（:root+dark）+ tokens.test 1 行 + 消费 N 行 | 消费 N 行（global.css） |
| tsx 面 | 零（20 文件 34 处 className 不变） | 零 | 零 |
| 守护面 | tokens 13 零弱化（零值移动） | tokens 13 零弱化 + 名单 +1 行（登记例外） | tokens 13 零弱化 |
| 须裁定面 | hover 阶梯重裁（同色碰撞 §6.1）+ 暗侧视觉重量目检 | 元信息族子集划定（91 行 → N 行） | 同子集划定 + 语义混同接受度 |
| 成本判读 | S（单点） | M（四同步点 + 子集划定） | S-M（子集划定同，零同步义务） |
| spec 倾向 | — | 设计侧倾向（spec §8 在册） | — |

---

## §7 (g) elevation 规则表技术复核（O-1「现状映射」列输入）

### 7.1 五枚阴影 token 定义 + 消费面盘点（global.css:127-131 定义实读；消费计数机械 grep -c 核验 + 选择器归属 awk 实读）

| token | 定义（:127-131 逐字） | 消费数 | 消费面归属（实读） |
|---|---|---|---|
| --shadow-xs | 0 1px 3px rgba(16,24,40,0.08)（:127） | 1 | .markdown-body img（:1305） |
| --shadow-sm | 0 1px 2px rgba(16,24,40,0.05)（:128） | 5 | .topbar-brand::before（:462 复合 sheen）/ .btn（:565）/ .markdown-body video（:1324）/ .search-chip-row（:3032）/ .viewer-find-bar（:3274 邻接区） |
| --shadow-md | 0 4px 12px rgba(16,24,40,0.08)（:129） | 2 | .kb-media-resume-overlay（:1385）/ .bulk-bar（:2062）——悬浮条族 |
| --shadow-lg | 0 24px 64px rgba(16,24,40,0.18)（:130） | 18 | 浮层/对话框/面板全族：.tag-color-picker（:835）/.modal（:1575）/.sync-panel（:1918）/.command-palette（:2226）/.outline-panel（:2377）/.hover-preview-card（:2490）/.link-panel（:2560）/.history-panel（:2668）/.search-recent-drop（:2906）/.filter-panel（:3084）/.lightbox-img（:3238）/.hit-preview-panel/.quick-capture-input（×2 含 focus 复合）/.related-panel/.slash-menu（:4523）/.ai-panel/.selection-ai |
| --ring | 0 0 0 3px var(--accent-soft)（:131） | 7 | 焦点面专用：.search-input:focus（:513）/.tag-color-swatch:hover（:854）/.editor-input:focus（:1503）/.editor-textarea:focus（:1527）/.list-sort-select:focus-visible/.viewer-find-input:focus-visible/.quick-capture-input:focus（复合） |

暗色豁免登记（:296-297 实读）：--shadow-* 家族暗底阴影感知弱沿用不覆盖；--ring/--brand-gradient var 组装自动随——elevation token 暗色面零动作确认。box-shadow 零色值字面量守护（tokens.test:187-195）——五 token 消费面全 var 引用合规。

### 7.2 O-1 规则表「现状映射」列输入（判读/建议——规则表定稿权在设计师/U02 台账）

spec §8 规则表草案五行的现状映射：

| 规则行（spec §8 草案） | 现状映射（实读） | 判读 |
|---|---|---|
| 按钮常驻 sm | .btn :565 shadow-sm ✓ | 现状支持 |
| 卡片发丝优先 | 卡片面 = border 发丝主导（.list-item 零阴影；db-board-card active inset）——阴影非卡片面 | 现状支持 |
| 浮层候选 md+1px border | **现状分歧登记**：既有浮层 18 枚全用 lg；md 现状消费仅 2 枚（.kb-media-resume-overlay/.bulk-bar 悬浮条族） | 分歧面诚实登记——设计师终裁：(i) 规则表细化「对话框 lg / 菜单类 md+border」两档（OverflowMenu 循新规则）或 (ii) OverflowMenu 循现状 lg（零分歧但破 spec §7 锁定面）。本文给事实不代行裁定 |
| 对话框 lg+mask | .modal :1575 lg ✓ + modal-mask z100 ✓（:1561 区） | 现状支持 |
| 选中内环 inset | inset 词族现状：.list-item.active inset accent-ring（:929）/.tag-color-swatch.active inset surface/.calendar-cell-selected inset border-strong/.db-board-card.active inset——inset 内环词族有现状 ✓；--ring token（外环 3px accent-soft）7 消费全焦点面专用 | 现状支持（内环 inset 与外环 --ring 语义分立登记） |

### 7.3 OverflowMenu elevation 消费契约（spec §7 锁定面）

高度 = --shadow-md + 1px --border（零新 token——O-1 注释族承载）；border 面 = 1px solid var(--border)（slash-menu :4521 同配方参照）；**md+border 配方首消费者登记**（现状 md 消费 2 枚均悬浮条族——菜单类首用，§7.2 分歧面联动）。入场 = kb-rise-sm-in（:414）+ duration-base/ease-out（零新动效 token）。

---

## §8 (h) Phase 3 派发建议

### 8.1 串行 vs 分区正交并行裁定建议（判读/建议——编排裁定面）

**建议：全串行 1→5（默认形态）**。三论据：

1. **零 git 无合并**：global.css 五迭代共同单点热区（prd §9.3 热区串行核验表）——双迭代同文件同时写 = last-writer 覆盖风险（零 git 环境无分支合并；快照=回滚锚点是事后机制非并发安全网）。ADR-22-02 §2 分区归属切分是文本级安全形态，真并行须编排层写序串行（§1.3 规则 3）——并行收益（工期压缩）有限且携覆盖风险。
2. **热区重叠事实**：iter-3 为本轮最大件（E=4：ViewerEditor+App 双热区 + 新组件 + 双宽度走查——本轮回归风险最高件，spec §12 iter-3 面）——与任何迭代并行均放大回归风险。
3. **依赖链成立**：U02 token 地基供给 U03（elevation 词族）/U05（焦点环/状态族）——串行 = 依赖序天然满足（spec §2 施工序）。

**唯一并行对候选**（工期极端压力时）：iter-2 ∥ iter-4——分区文本不相交（iter-2 = token 分区 :11-303 独占；iter-4 = EOF/TabBar 区增量）+ 组件面不相交（U02 组件面只读审计 vs U04 TabBar.tsx 独占）。前置条件：编排层写序串行（§1.3 规则 3）+ 镜像 diff 恰合归属声明（ADR-22-02 §5 预检）。iter-2 ∥ iter-3 亦文本不相交但 iter-3 最大件不建议（判读）。当前 Phase 2 波次 1 = 架构师线（docs/）∥ 设计师线（design/）——目录正交零文件冲突面（并发上限 2 合规）。

### 8.2 每迭代开发任务面清单（文件级——含守护测试面）

**iter-1（v0.22.0，U01 焦点与输入流精细化，E=3）**：
- store.ts createBlankNote 函数体最小增量（普通新建路径 pendingEditorCursor: 0 置位——R11 案 B 先例；AppState 字段零新增——pendingEditorCursor store.ts:331/:461 已在，architecture §7.1 转承；模板 {{cursor}} 路径语义零改动；tryBeginEditing 共享入口 :1271 草稿路径零触）。
- MarkdownEditor.tsx 零改动（消费门控 :208-222 已具备——当日实读确认：字段非 null → focus + setSelectionRange 落位 + 一次性消费清字段 + el null 挂载未完成保留字段）。
- CommandPalette.tsx 零改动（主案 = 纯 CSS 发丝界；次案 badge-act = rig 复测仍不可辨触发面）。
- global.css iter-1 追加分区（palette 组间发丝界 + 焦点族 append——头注登记归属）。
- 守护面：batch6 it1-it3 新建 + draft-guard 8 例零弱化 + shortcuts 131 零触（21 恒定）+ palette 45 恒定 + tokens 13 零触。
- rig 面：冷启动 30 字符落达率（基线 0/30→目标 30/30）+ palette「加密」过滤两行可辨（session2c2 C-5 同参数）+ .kbd 案 B 复查。

**iter-2（v0.23.0，U02 视觉 token 层精细化，E=3）**：
- global.css token 分区 append-only（高度规则注释族 :127-131 邻接 elevation 规则表 + focus-ring 候选 token 若新增 + 对比度修正登记注释）——iter-2 独占面（§1.2）。
- D6/D7 实施面（若归属裁定落 iter-2——§8.3 新项 A）：btn-primary :594-595 改引 + hover 阶梯重裁 + text-faint 治理（b1 四同步点或 b2 消费面切换）。
- 审计台账文档面（deliverables：焦点审计表/对比度实测表 31 对 [D-11]/elevation 规则表 O-1——U02 验收面）。
- 守护面：batch6 it4-it5 新建 + tokens 13 零弱化 + COLOR_TOKENS 面（若 b1 名单 +1 行登记例外）。
- rig 面：明暗双底对比度实测 + 焦点覆盖 100% 台账（键盘 Tab 全交互面遍历）+ elevation 规则四面复核 + 双底扫视零漂移证据。

**iter-3（v0.24.0，U03 动作行与顶栏信息架构治理，E=4 本轮最大件）**：
- OverflowMenu.tsx 新建（~100 行级——§3.1/§3.2 契约）+ lib/overflow-menu.ts 信号源新建。
- ViewerEditor.tsx 动作行三段分组重排（常驻/溢出分界——容量算式 btnSumW 1276.6/rowW 633≈2.02 纯分组不足须组合案，spec §7；title 词族 verbatim；五条件渲染矩阵零触碰；20 渲染面 = 17 无条件 + 3 条件实读盘点 :956-1137）。
- App.tsx topbar 960 显式降级（案 c 披露登记首选——D5 代理裁定在册 spec §7；挂载区尾 OverflowMenu 挂载 + overlayOpen 第 22 项 isOverflowMenuOpen()）。
- shortcut-table.ts closeTopLayer 插位（浮层组末 selectionAi 后——§2.2 ①）+ 头注序表登记。
- global.css iter-3 追加分区（.overflow-menu 族 + 分组辅助 + topbar 披露面）。
- **守护面：batch6 it6-it7 新建 + shortcuts.test :1128/:1144-1145 受控更新（21→22，C106 同类第四实例——§5.4）+ batch5 13 零触 + ViewerEditor it13 canary 邻接预检 + lock-badge 4 例零触**。
- rig 面：1280 动作行 ≤2 行（btnSumW/rowW 落档）+ 960 顶栏零静默隐藏（披露通道目检+截图）+ title verbatim 逐条对照 + z 层序/Esc 可关 + 双宽度走查（本轮回归风险最高件）。

**iter-4（v0.25.0，U04 TabBar 溢出承载精细化，E=2）**：
- TabBar.tsx 零 DOM 改动（案 ① sticky 纯 CSS——batch5 it11 全字面量零触，:211-232 实读 17 断言面）。
- global.css iter-4 追加分区（.tab-bar-split position:sticky right:0 + 实色 --surface 垫层 + 左发丝线候选 A——渐变遮罩 B 增强候选登记/投影 C 否决，spec §7；缝隙补偿施工细节登记）。
- 守护面：batch6 it8 新建 + batch5 it11 零触自证 + tab-state 7 零触。
- rig 面：6+ 标签溢出态（scrollW 616/clientW 340 同参数）尾置钮恒在视框内 + 垫层零露底 + title 三分支零触碰 + 960 单行滚动零退化（上轮 §5.4 主承载裁定不翻案）。

**iter-5（v0.26.0，U05 组件状态精细化统一，E=4）**：
- global.css iter-5 追加分区（五族四态收敛规则——btn/btn-icon/btn-sm/input/badge 状态色/阴影/透明度面默认）。
- 50 组件 className 引用审计（读多改少——审计台账面：五族四态矩阵/O-16 徽标分类学/O-12 卡片配方台账）。
- EmptyState/kbd 复查（四面同构零弱化 + 案 B 零退化）。
- 守护面：batch6 it9 新建 + lock-badge 4 例 + kbd-hints 7 + badge-enc/badge-lock 独立类名面（新徽标不复用 badge-lock 类名——spec §11）。
- **条件义务面：行内族（badge/btn-restore）几何触 → rig 重标定义务（±20% 带——§4.3）；ItemList.tsx 零触裁定承载（收敛一律 CSS 面；触源码面 → 编排者重裁冷却——大改）**。
- rig 面：四态覆盖率 100% 或逐格豁免台账 + 明暗双底逐主题对照截图零漂移声明 + v0.26.0 收官（装机需用户确认——仅打包不装机）。

### 8.3 OPEN-DECISIONS 新项登记（编排者统一落册）

| 新项 | 内容 | Related Constraints | Current Leaning | Blocked By | Resolves When |
|---|---|---|---|---|---|
| 新项 A | D6/D7 实施迭代归属未定（spec §2 iter-2「对比度修正登记」vs §8「Phase 2 终裁」vs iter-5 五族收敛承载面）——技术面事实：若 iter-2 承载 → 写入面含按钮小节 :593-606（token 分区外，受控面 + 头注登记）；若 iter-5 承载 → 五族收敛分区 + 按钮小节。两路径串行默认下均零碰撞；分区归属表（§1.2）与镜像清单（§5.2）随裁定更新 | §1.2 归属表；§5.2 tokens 镜像例外面；§6.4 成本对比 | 设计师 D6/D7 终裁 + 编排者归属裁定（本文不代行） | 设计师终裁 | iter-2 派发前 |
| 新项 B | OverflowMenu 模态纪律张力（spec §5 锁 21→22 vs slashMenu 非模态八层不入名单先例 + shortcuts.test:1147-1149 负断言面）——本文按 spec 锁定面给插位案（§2.2，含 shortcuts :1145 受控更新义务）；若裁定改非模态先例面 → overlayOpen 21 恒定 + :1145 零更新 + 四处同步缩为两处 | spec §5/§7；§2.5 张力登记 | 按 spec 锁定面执行（21→22）；非模态面为成本更低备选（判读披露） | 设计师/编排者裁定 | iter-3 派发前 |
| 新项 C | icon-governance 计数漂移（spec §5/architecture §0/§5.1「22 例」vs 机械锚定计数 20 + 文件头注 :34/:431「it( 计数 19→20 登记」双重在册）——镜像清单以 20 为准（纪律「测试计数以 it() 机械计数为权威」）；漂移因判读 = 陈旧计数沿 generation 链传递 | §5.2 镜像清单；spec §11 项目坑 | 机械计数 20 为权威 | 编排者确认 | 落册更新时 |
| OD-2 解决面 | 本文 §1 分区归属切分表 = OD-2（global.css 分区归属切分细则）解决产出——按任务指令口径 OD-2 以本文产出视为已解决；落册更新由编排者执行 | ADR-22-02；§1.2/§1.3 | 已解决（本文承载） | — | 落册更新时 |

---

## §9 RoleVerdict（结构化裁决）

```
verdict: pass
blocking: []
  （零阻塞面——src/ 全只读零改动达成；P0 三禁达成（无 emoji 功能图标/无紫粉渐变/无模板味文案）；
   零 git 达成；E:\tool\zsk 零触达；八节 (a)-(h) 产出完整；spec 锁定面零超出——§5 契约面/§7 视图清单/
   §8 设计 Token/§10 热区串行表全部按锁定面承载，细化件未超出范围检查门禁）
advisory:
  - {建议项: D6 hover 阶梯重裁登记, 理由: base 改引 accent-strong 后与 hover（:600）同色，hover 反馈消失——设计师终裁面（§6.1）}
  - {建议项: elevation「浮层」行规则表两档细化（对话框 lg / 菜单类 md+border）, 理由: 现状 lg×18 vs 新规则 md+border 分歧面须诚实登记——OverflowMenu 为 md+border 首消费者（§7.2）}
  - {建议项: icon-governance 镜像计数以 20（机械锚定）为准, 理由: spec/architecture「22 例」陈旧漂移——机械核验纪律（§5.2 新项 C）}
  - {建议项: OverflowMenu 非模态先例面复议候选, 理由: slashMenu 八层先例 + shortcuts :1145 零更新成本更低——spec 锁定面张力已登记，终裁权在设计师/编排者（§2.5 新项 B）}
  - {建议项: iter-5 行内族几何条件义务预检注入派发书, 理由: badge/btn-restore 行内承载面——触发 → rig 重标定（±20% 带）+ ItemList 零触裁定承载（§4.3）}
  - {建议项: shortcuts.test :1145 受控更新面注入 iter-3 派发书碰撞面清单, 理由: 任务书碰撞面清单未登记此钉——本轮实读新发现（§5.4）}
evidence:
  - {artifact_ref: src/renderer/styles/global.css, line: "11/303/404/1104/3632/3843/3894/4084/4316/4421/4487/4550/4769/5196", 说明: 14 分区标记 grep 实读（§1.1）；总行数 5355 wc 核验}
  - {artifact_ref: src/renderer/App.tsx, line: "258-288", 说明: overlayOpen 21 项名单机械核验（§2.1）；:406-437 topbar 六钮 + sync-status 实读；:471-510 挂载区}
  - {artifact_ref: src/renderer/lib/shortcut-table.ts, line: "116-341", 说明: closeTopLayer 33 检查链层序表实读（§2.1）；:93-114 序表头注登记面}
  - {artifact_ref: src/renderer/lib/shortcuts.ts, line: "192", 说明: overlayOpen 门控语义（非 Esc 全屏蔽）}
  - {artifact_ref: src/renderer/lib/__tests__/shortcuts.test.ts, line: "1128/1144-1145/1147-1149", 说明: 21 项计数钉（|| 计数断言）+ 三非模态负断言——U03 必受控更新面（§5.4 新发现）}
  - {artifact_ref: src/shared/constants.ts, line: "274-276/280", 说明: VIRTUAL_ROW_HEIGHT 四常量 64/108/116/26 实读（§4.1）}
  - {artifact_ref: src/renderer/components/ViewerEditor.tsx, line: "956-1137", 说明: 动作行 20 渲染面盘点（17 无条件 + 3 条件）；:485/:506 焦点回还先例}
  - {artifact_ref: src/renderer/components/SlashMenu.tsx, line: "1-91", 说明: 锚定菜单先例全文件（零监听/listbox a11y/信号源承载）}
  - {artifact_ref: src/renderer/components/CommandPalette.tsx, line: "153-245", 说明: palette 行结构/组头/焦点/Esc 共享约定实读}
  - {artifact_ref: src/renderer/styles/global.css, line: "2261-2311/4515-4547/553-638/1184-1193/5196-5355/892-1008", 说明: palette-row 词族/slash-menu 配方/按钮族/viewer-actions/TabBar 大节/条目列表行几何实读}
  - {artifact_ref: src/renderer/styles/global.css, line: "127-131/296-297", 说明: 五枚阴影 token 定义 + 暗色豁免登记（§7.1）；消费计数机械核验 xs1/sm5/md2/lg18/ring7}
  - {artifact_ref: src/renderer/styles/global.css, line: "593-606/625-637/26/216/220/223", 说明: btn-primary 三段 + btn-restore + text-faint/accent 族明暗值（§6）}
  - {artifact_ref: src/renderer/styles/__tests__/tokens.test.ts, line: "81-116/145-175/187-195/260-264", 说明: COLOR_TOKENS 名单/边界守护/等值红线/box-shadow 守护/暗色覆盖断言方向}
  - {artifact_ref: src/shared/__tests__/batch5-contract-guards.test.ts, line: "1-35/211-232", 说明: 头注登记链模板 + it11 TabBar 全字面量 17 断言面（U04 案 ① 零触证明）}
  - {artifact_ref: src/renderer/components/__tests__/item-list-search.test.ts, line: "27-54", 说明: literal-stable 锚点面实读（本轮零碰撞——ItemList 零触）}
  - {artifact_ref: src/renderer/lib/__tests__/bulk-pdf-plan.test.ts, line: "48-60", 说明: 45 计数钉 + 受控更新链登记面}
  - {artifact_ref: src/renderer/components/__tests__/icon-governance.test.ts, line: "34/431", 说明: it( 计数 19→20 双重登记（机械锚定 20——spec「22 例」漂移权威裁定依据）}
  - {artifact_ref: src/renderer/components/TabBar.tsx, line: "109-118", 说明: 分屏钮 JSX（案 ① sticky 零 DOM 改动证明）}
  - {artifact_ref: src/renderer/components/MarkdownEditor.tsx, line: "208-222", 说明: pendingEditorCursor 消费门控在位（U01 零改动证明）}
  - {artifact_ref: src/renderer/state/store.ts, line: "1004-1045", 说明: createBlankNote 模板路径 cursorOffset 仅默认模板命中（U01 增量面）}
```

—— 高见远（首席架构师）· expert-team-22 Phase 2 波次 1 · 2026-12-25 · 本文零源码改动（详细设计唯一交接依据）