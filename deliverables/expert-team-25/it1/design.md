# it1 系统设计 — 知识图谱视图（v0.31.0）

## 1. 架构分层（沿 ADR-003 三档）

- **纯函数层** `src/renderer/lib/graph-layout.ts`（新）：图模型构建+力导引布局+命中测试，零 React/零 DOM——vitest 直测。
- **组件层** `src/renderer/components/GraphView.tsx`（新）：canvas 渲染+指针交互+主题色读取；props=`{ notes: Note[] }`（与 CalendarView 同形态）。
- **接线层**：types.ts 值域 / prefs-service normalize / CalendarView ViewModeSwitch 段 / ItemList 分支 / commands.ts 动作——全部既有编排单点增项，零新信号源。
- store.ts 零触碰红线：无 AppState 增量（viewMode 走 lib/view-state 模块信号源既有通道）。

## 2. graph-layout.ts API（纯）

```ts
export interface GraphNode { id: string; title: string; type: NoteType; degree: number; x: number; y: number; }
export interface GraphEdge { source: string; target: string; }
export interface GraphModel { nodes: GraphNode[]; edges: GraphEdge[]; }
export function buildGraphModel(notes: Note[], graph: LinkGraph): GraphModel;
export interface LayoutOptions { width: number; height: number; idealLength?: number; ticks?: number; }
export function layoutGraph(model: GraphModel, opts: LayoutOptions): void; // 原地写 x/y
export function hitTest(nodes: GraphNode[], x: number, y: number, radius: number): GraphNode | null;
export function neighborIds(edges: GraphEdge[], id: string): Set<string>;
```

- buildGraphModel：节点=notes 全集（含零度孤立点）；边=遍历 `graph.outBySource`，`source !== targetId` 且 targetId ∈ 节点集，Set 去重（无向化：a→b 与 b→a 合并一条）。度数=in+out 合并计数（边表两向累计）。
- layoutGraph：初始=环形（索引角 `2πi/n`，半径 `min(w,h)*0.35`，确定性零随机）；模拟=网格斥力（cell=idealLength，邻居 3×3 格库仑斥力 `k²/d`）+ 边弹簧（胡克 `k*(d-L)`）+ 向心（`0.015*中心偏移`）+ 阻尼 0.85；ticks 缺省 300，alpha 线性冷却 1→0.05；输出 clamp 进画布留白。
- hitTest：线性扫描取半径内最近节点（n≤数千可接受）。

## 3. GraphView.tsx 渲染与交互

- canvas：`ResizeObserver` 容器尺寸 → DPR 缩放重绘；绘制序=边（`--border` 色，悬停态邻接边 `--accent`）→节点（类型色填充+`--surface` 描边；悬停/邻接全亮、其余 globalAlpha 0.25 淡出）→标签（悬停/选中/deg≥4，`--text` 色 11px）。
- 主题色：`getComputedStyle(document.documentElement).getPropertyValue('--badge-note-bg')` 等 8 枚运行时读取缓存；`MutationObserver` 监听 html `data-theme` 属性变更→重读+重绘（暗色 :312 族自动适配，零裸 hex）。
- 交互：pointerdown 命中节点→拖拽模式（move 更新 x/y 重绘）；命中空白→平移模式（offset 更新）；位移 ≤4px 且 pointerup→单击语义（节点=selectNote(id)；空白=无动作）；wheel=`preventDefault` 缩放（光标为不动点，scale clamp 0.3–3）。
- 布局 useMemo：`[notes, size]` 变化→buildGraphModel+layoutGraph 重算；平移/缩放/悬停/拖拽仅重绘。
- 头部：ItemList 分支 header=ViewModeSwitch+「共 N 篇 · M 连接」计数文本；空态=EmptyState iconNode=`<Icon name="network" size="lg" />` title「暂无可绘制的笔记」description「笔记之间建立 [[链接]] 后，这里会显示关系图谱」。
- a11y：canvas `role="img"` + `aria-label`=`知识图谱：N 个节点，M 条连接`；键盘遍历 Backlog（advisory 登记）。

## 4. CSS 分区（global.css EOF append-only）

新分区「图谱视图分区」：`.graph-view{flex:1;position:relative;min-height:0}`、`.graph-canvas{position:absolute;inset:0;cursor:grab}`、`.graph-canvas.dragging{cursor:grabbing}`、`.graph-canvas.node-hover{cursor:pointer}`、`.graph-count`（header 计数，text-dim caption 同族）。全 token 引用；注释平衡纪律（禁相邻星号-斜杠序列）；零新 keyframes/零动效面（reduced-motion 零触——无 CSS 动效即零核验义务，沿 U04 纪律声明）。

## 5. 接线增量清单

| 文件 | 增量 |
|---|---|
| shared/types.ts:189 | ListViewMode += 'graph' |
| core/prefs-service.ts:181 | normalizeViewMode 值域 += 'graph'（注释五→六） |
| components/CalendarView.tsx:83 | segments += { mode:'graph', label:'图谱' } |
| components/ItemList.tsx | graph 分支（review 分支后）≈15 行 + import |
| lib/commands.ts | view.graph 动作（view.review 后插入） |
| lib/__tests__/bulk-pdf-plan.test.ts:57 | 45→46 钉更新 |
| lib/__tests__/kbd-hints.test.ts:97 | 45→46 钉更新 |
| styles/global.css | EOF 新分区追加 |
| 新文件 | graph-layout.ts / GraphView.tsx / graph-layout.test.ts |

## 6. 测试设计

- graph-layout.test：①确定性（同输入两次布局逐坐标相等）②零 NaN/有限值③边弹簧收敛（相连对距离 < 初始环形距）④孤立点斥力展开（两孤立点距 > 0 且被推离）⑤hitTest 半径内最近/半径外 null⑥neighborIds 双向合并/自环排除⑦buildGraphModel 去重+歧义标题不建链继承（graph.titleToId 缺键天然排除）。
- prefs-view-state.test：normalize 'graph' 接受 + 越界回落。
- view-state.test：setViewMode('graph') 模块态+载荷。
- 守护钉两枚受控更新；全量 ≥2354+新增。

## 7. 风险与简化登记

- 拖拽不重模拟（v1 简化，节点位置即所得）；大库 O(n²) 以网格斥力规避；buildLinkGraph 单条目缓存与 LinkPanel 交替调用=缓存颠簸（纯函数正确性无虞，性能可忽略——登记披露）。