# ADR-003: 渲染层共享状态机制族与 store 触达面裁定（三档表固化 + 动作层受控增项惯例）

## Status

Accepted（2026-12-24，批 2 设计轮·首席架构师；协调口径经设计师 batch2/DESIGN.md §8 会签——C-16 勘误文案逐字采纳）

## Background

批 1 设计与实现之间存在「处方 vs 红线」冲突并在 QA 轮显形（test-report §6-4，iter-4 §5-1 / iter-5 §5-3 / A1+A3 批复在案）：

1. **处方面**：batch1/DESIGN.md §4.1 建议 C88 相关面板「入三面板互斥组作第五成员——setViewerPanel 联合类型扩展 'related'」；batch1/system-design.md §5.3 KbApi.noteList 注释「渲染层 api/kb.ts 拆包与 store 同步更新」。
2. **红线面**：批 1 任务书「store.ts 零触碰」纪律（实落证据：ipc.ts:271-274 NoteListPayload 头注自证「store.ts 零触碰纪律」；lib/summary-state.ts 头注自证「任务书红线」）。
3. **实落机制**（红线优先于处方的消解结果，五证据面）：① lib/related-panel.ts 模块级发布订阅信号源（头注：「store.ts 零触碰纪律下模块级发布订阅为唯一共享面」）；② lib/attributes-toggle.ts 信号源（C83 同族）；③ lib/summary-state.ts 模块级 observable（useSyncExternalStore，C92 载荷切片）；④ ViewerEditor 组件本地态 relatedOpen/attrsOpen；⑤ 双向互斥 effect（开本面板 setViewerPanel(null) + 反向收起——互斥语义等价承载）。

语义等价论证（设计师 DESIGN §8.1，架构师核对成立）：互斥行为零差（任一时刻 ≤1 面板可见）、Esc 序表语义零差（tryCloseRelatedPanel 序层消费）、持久化面零差（会话瞬态不落盘同档）。编排者两案均放行（iter-4 A1 / iter-5 A3：「应升格为标准模式」）。QA §6-4 同时建议：「若批 2 仍守 store 零触红线，设计文本应改处方为『组件本地态/模块级信号源』族」——批 2 需要制度化的机制选择口径，避免处方与红线再度并行冲突。

## Decision

**裁定一：渲染层共享状态机制三档表固化为标准机制（批 1 三先例升格为惯例）：**

| 状态族 | 机制 | 先例 | 批 2 应用 |
|---|---|---|---|
| 跨组件瞬态共享（同窗口） | 模块级信号源（发布订阅 / useSyncExternalStore observable） | lib/related-panel.ts / lib/attributes-toggle.ts / lib/summary-state.ts | lib/view-state.ts（C85/C84 视图态）/ lib/slash-menu.ts（C108 菜单开合——命令面板与「/」双入口共享面） |
| 跨会话持久 | prefs 频道（部分合并语义 + PrefsService 原子写链） | prefs:setTagColor / setMediaState（ipc.ts:181/505-514） | prefs:setViewState（C85/C84 viewState，批 2 唯一新增频道） |
| 组件内部 UI 态 | 组件本地 useState | ViewerEditor relatedOpen/attrsOpen | C85 浏览月份与选中日期 / C84 编辑格单态 / C108 菜单高亮项 |

store.ts 零触碰红线延续：三档表覆盖全部渲染层共享状态需求，**设计文档处方不再复述 store 联合类型扩展类方案**（QA §6-4 建议采纳）。

**裁定二：store「动作层受控增项」惯例**——store.ts 触达面开放一类受控例外：**动作语义参数化/动作编排**（非共享状态面）：

- 首用案例（批 2 C-3 裁定，batch2/system-design.md §1.5）：`openDailyNote(date?: Date)` 参数化——缺省实参今日语义字节等价（既有调用面零回归）；非法值守卫回落今日；statusMessage 日期表述分支。增量 ≤15 行纪律。
- 第二例（batch2/system-design.md §1.3）：setViewMode/setDbSubView 编排单点内的覆盖层互斥收敛（store.set({viewTrash:false, viewTodos:false})）——动作语义收敛非状态面触碰。
- 预登记复用面：批 4 C99 多标签分屏（打开集合/激活态若需 store 动作编排，沿用本惯例；分屏布局持久化仍走 prefs 档——三档表不变）。
- 纪律边界：动作层增项须满足 ① 语义为动作编排/参数化（非组件共享状态）；② 增量受控（函数体级，禁 store 结构性重构）；③ 测试受控增项登记（store 动作测试面）。

**裁定三：「动作绑定层」模块族惯例扩展**——shortcut-table.ts:38-41 头注纪律（允许 import store/kb，不得 import 组件）由单点扩展为模块族：lib/view-state.ts、lib/slash-menu.ts 及后续同类信号源模块适用；模块头注自证义务延续（三先例头注体例——「store.ts 零触碰」声明 + 机制说明）。

**勘误执行**（本 ADR 为权威链一环，就地修订见 batch1 文档 §10 勘误登记节）：

- batch1/system-design.md §5.3「store 同步更新」→ 实落机制标注（api/kb.ts 拆包记录面 + lib/summary-state.ts 模块级 observable）。
- batch1/DESIGN.md §4.1 → C-16 勘误脚注（设计师 DESIGN §8.2 文案逐字采纳：互斥语义由互斥 effect 承载，行为零差）。

## Consequences

**正面**：

- 红线与处方冲突制度化消解——批 2+ 设计文档零「store 联合类型」类处方复述，机制选择有表可查；
- 三先例升格为惯例后，批 2 两处新共享面（view-state/slash-menu）零机制论证成本直接落位；
- 动作层受控增项为批 4 C99 预铺路（多标签动作编排有惯例可依，届时不致再度处方-红线冲突）；
- 勘误闭环后批 1 文档与实落机制一致（文档即交接依据的可信度修复）。

**负面 / 代价**：

- 模块级信号源为窗口级生命周期（模块单例）——跨窗口场景不在适用范围（本应用单窗口纪律，无现实暴露）；测试需经信号源注入面（useSyncExternalStore mock 先例族已有）；
- 动作层受控增项边界需逐例裁定（本 ADR 给出三条件判据；越界者仍走任务书红线流程——编排者裁定面）；
- 勘误脚注使批 1 文档出现「原文 + 修订标注」双形态——以 §10 登记节为唯一索引面防口径漂移。

**风险**：若未来确需 store 结构性扩展（如批 4 分屏状态树），三档表「组件内部/瞬态/持久」三档可能不足——届时按 DECISION-LOG 流程出 ADR 增补档位，禁静默突破红线。

## Related

- ADR-001（实现路线）：零新增依赖红线——三档表全部为既有原语（React 18 useSyncExternalStore / 既有 prefs 频道 / 模块单例），零状态库引入（zustand/jotai/redux 类方案随红线排除）。
- ADR-002（图标方案）：批 2 长尾迁移与 icon-paths 拆分（batch2/system-design.md §6）——图标治理面与本 ADR 状态面正交，无交叉。
- DECISION-LOG.md：iter-4 A1（本地态机制裁定通过 + store 勘误登记）、iter-5 A1/A3（选句公式加法读法 + 「应升格为标准模式」）、终行批 2 派发交接清单（勘误 4 项含 store 处方）。
- test-report.md §6-4（store 处方勘误议题）、§6-8（受控更新登记惯例——动作层增项测试同族纪律）。
- batch2/DESIGN.md §8（事实核对五证据面 + C-16 勘误文案 + 机制三档表设计侧口径——本 ADR 与其一致，文案逐字采纳）。
- batch2/system-design.md §0.3（三档表批 2 应用面）/ §1.3 / §1.5（C-3 裁定）/ §8.3（勘误执行面）。