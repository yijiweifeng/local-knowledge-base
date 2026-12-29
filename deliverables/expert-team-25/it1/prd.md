# it1 PRD — 知识图谱视图（v0.31.0）

> 轮次：expert-team-25 迭代 1/5（功能迭代）｜ 日期：2026-12-29 ｜ 对标：Obsidian 图谱 / Logseq graph / siyuan 关系图（research.md Cand-1）
> 范围修正登记：原计划「图谱+反向链接面板」双承载；开工去重核验发现 **LinkPanel（C01）已承载入链/出链面板**（中英术语差异致先前英文 grep 漏检），RelatedPanel（C88）/HoverPreviewCard（C31）亦在位——本迭代收敛为**纯图谱视图**单主题（DECISION-LOG 同步登记）。

## 1. 用户价值

知识库的「连接」目前只有列表态呈现（入链/出链面板需逐篇打开）。图谱视图把全库笔记-链接关系一次性可视化：看出枢纽笔记、孤立笔记、聚类主题——Obsidian/Logseq/siyuan 的标志性能力，本地优先零依赖可自持实现（canvas + 手写力导引）。

## 2. 现状与数据层

- `shared/wiki-links.ts` `buildLinkGraph(notes)` 已产出 `LinkGraph`（titleToId/outBySource/inByTarget，单条目缓存，纯函数）——**图谱数据层零新建**，边=解析成功的内部链接（wiki+markdown，重名歧义不建链纪律自动继承）。
- 视图框架五值域 `ListViewMode = list|calendar|database|weekly|review`（types.ts:189）；ViewModeSwitch 分段控件（CalendarView.tsx:81）；ItemList 视图分支（坑 #12 外提纪律）；命令面板 view.* 动作 OQ9 双入口先例；prefs normalizeViewMode 值域校验（prefs-service.ts:181）。
- `computeVisibleIds` 的 `viewMode !== 'list' → []` 泛化分支——graph 自动获批量防御，store.ts 零触碰。

## 3. 需求（EARS）

- **F1 视图入口**：ViewModeSwitch 增「图谱」段（六段）；命令面板增 `view.graph` 动作（45→46，OQ9 双入口）；prefs viewMode 值域五→六（normalize 接受 'graph'，越界仍回落 list）；setViewMode 编排单点互斥收敛零新逻辑。
- **F2 图谱渲染**：中栏 canvas；节点=当前过滤集笔记（`filtered`，与其余视图同数据源——类型/标签/搜索过滤语义自动继承）；节点色=类型徽标 token（--badge-*-bg/fg 运行时读取，暗色自动适配）；节点半径=度数映射（√ 缩放，clamp）；边=去重内部链接（自环排除）；标签渲染=悬停节点+选中笔记+高度数节点（deg≥4）。
- **F3 交互**：滚轮缩放（光标中心）；空白拖拽平移；节点拖拽移动（v1 不重模拟，登记简化）；悬停高亮自身+邻接、其余淡出；单击节点=selectNote 跳转（图谱驻留不切视图）；拖拽/单击以 4px 位移阈值区分。
- **F4 空态与边界**：过滤集为空 → EmptyState（network 图标，文案「暂无可绘制的笔记」+副文案）；n=1 无边静默渲染单节点居中；大库（≥500 节点）网格斥力保持可交互。
- **F5 布局确定性**：初始位置=按索引环形排布（无随机数）；同步预布局（useMemo，数据变即重算）；平移/缩放/悬停仅触发重绘不重算布局。

## 4. 非目标（本轮不做，登记）

- 标签边/全局-局部图谱切换/持续动态模拟/拖拽重模拟/键盘图谱遍历（a11y advisory 登记：canvas role=img + aria-label 计数披露，键盘遍历 Backlog）/新图标（network 既有）/新 token/新依赖（0 新增红线）。

## 5. 守护面（同步义务）

- palette 动作 45→46：bulk-pdf-plan.test.ts:57 + kbd-hints.test.ts:97 两枚钉受控更新（注释登记增量来源）。
- 恒定项零触：overlayOpen 22 / shortcuts 131 / icon 30 / tokens 13 / 依赖 9+12。
- ItemList 增量 ≤50 行纪律（分支+import）；global.css EOF append-only 新分区（注释平衡纪律、色值 token 变量指称零裸 hex）；viewSignature 已含 viewMode 零增点。

## 6. 热区与串行

types.ts / prefs-service.ts / CalendarView.tsx / ItemList.tsx / commands.ts / global.css EOF / 新文件 graph-layout.ts+GraphView.tsx+测试。与 it2（store/StatusBar）、it3（video-fetcher）、it4/it5（ViewerEditor/global.css 中段）热区正交；全串行纪律沿用。

## 7. 验收（S4 QA 对照）

1. 六段切换含「图谱」，prefs 持久（重启恢复 graph 态）；越界值回落 list。
2. 命令面板搜「图谱/graph」命中 view.graph，执行=切图谱视图；动作计数 46 两钉全绿。
3. 有链接数据的库：节点按类型着色、边连解析成功链接、悬停高亮邻接、单击跳转阅读区、图谱驻留。
4. 空库/过滤空：EmptyState 在位；暗色主题节点色随 --badge 暗色 token 变化。
5. graph-layout 纯函数测试全绿（确定性/无 NaN/斥力展开/命中测试/邻接集/度数）；全量测试 ≥2354+新增、typecheck 零错。
6. 零新增依赖（package.json 9+12 不变）；ItemList 增量 ≤50 行；global.css 仅 EOF 追加。