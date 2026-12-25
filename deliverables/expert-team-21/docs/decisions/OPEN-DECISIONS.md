# OPEN-DECISIONS 登记册 — expert-team-21（易用性专项 v0.21.0）

> 铁律：只追加 + 就地关闭（OPEN → RESOLVED，补 Resolution 字段）；每次 Phase 开始时把未决项复现到工作上下文最前面。
> 代理裁定口径：用户未响应确认交互时，编排者按成员建议代理裁定并标注「待用户复核」，用户可随时否决（否决=打回修正）。

## 一、承接项（自 expert-team-20 复现，2026-12-25 Phase 0 落册）

| Date | Source | Open Item | Related Constraints | Current Leaning | Blocked By | Resolves When | Status |
|---|---|---|---|---|---|---|---|
| 2026-12-23（承接） | expert-team-20 PRD §13 OQ1 | C110 图标治理：独立治理迭代 vs 并入批 1 特性位 | 20 特性额度完整性 | 并入批 1（已交付）；本次专项若涉图标增量按 uiux 既有纪律 | — | 用户复核 | OPEN（代理裁定·待用户复核·承接） |
| 2026-12-23（承接） | expert-team-20 PRD §13 OQ2 | C84 数据库轻量视图范围差异 | 投影视图收窄已交付 | 维持收窄口径；本次易用性专项不扩数据库面 | — | 用户复核 | OPEN（代理裁定·待用户复核·承接） |
| 2026-12-23（承接） | expert-team-20 PRD §13 OQ3 | C86 块级引用语法口径 | 思源兼容红线 | [[note#anchor]] 自定语法+思源侧退化纯文本已交付 | — | 用户复核 | OPEN（代理裁定·待用户复核·承接） |
| 2026-12-23（承接） | expert-team-20 PRD §13 OQ4 | C95 AI 密钥存储与披露交互 | safeStorage 专档已交付 | Electron safeStorage+默认关闭+发送前披露已交付 | — | 用户复核 | OPEN（代理裁定·待用户复核·承接） |
| 2026-12-23（承接） | expert-team-20 PRD §13 OQ5 | C105 闪卡标记载体与进度存储 | .kbmeta 三重隔离 | 正文标记+.kbmeta/srs.json 已交付；本次 ReviewView 接线沿用 | — | 用户复核 | OPEN（代理裁定·待用户复核·承接） |
| 2026-12-23（承接） | expert-team-20 PRD §13 OQ6 | C106 加密笔记与思源同步张力 | note-service 写路径基线 | 加密排除出思源同步+锁定时披露已交付 | — | 用户复核 | OPEN（代理裁定·待用户复核·承接） |
| 2026-12-24（承接） | expert-team-20 批 4 §5 议题面 | 施工轮承载延期五件：TabBar/分屏双 pane/WeeklyView/ReviewView/NoteKeyDialog 组件 UI | 信号源/频道/palette 入口已建 | **本次 expert-team-21 方向①正面承接**——Phase 1 评估后定接线方案 | Phase 1 架构师评估 | Phase 1 三文档确认后关闭 | OPEN（本次专项承接·评估中） |
| 2026-12-24（承接） | expert-team-20 批 4 §5 议题面 | C100 虚拟滚动 computeWindow/chunkBodyByBlocks 已建未集成（item-list-search.test.ts:27 碰撞） | 受保护基线零弱化 | **本次 expert-team-21 方向③正面承接**——集成路径与测试碰撞处理待架构师评估 | Phase 1 架构师评估 | Phase 1 三文档确认后关闭 | OPEN（本次专项承接·评估中） |
| 2026-12-24（承接） | expert-team-20 批 4 §5 议题面 | palette 44 顶格预警链（>3 折叠评审不触发但顶格需关注） | 本次易用性专项可能新增 palette 动作 | 若需新增动作：先评审折叠/合并既有动作再扩 | Phase 2 设计定稿 | 设计定稿时关闭 | OPEN（约束在册） |
| 2026-12-24（承接） | expert-team-20 批 4 §5 议题面 | lineIndex 迁移轮五步（零消费方核验在册） | 批 4+ OPEN 延续 | 不在本次五迭代预算内——维持 OPEN 延续 | — | 后续批次 | OPEN（延续·不在本次预算） |
| 2026-12-24（承接） | expert-team-20 批 4 §5 议题面 | related-notes 增量缓存升级路径（C100 实测基线为触发条件） | 冷构建成本已承接 | 本次感知性能轮若集成虚拟滚动，实测数据可作触发输入 | — | 后续裁定 | OPEN（延续·观察池） |

## 二、本次专项新登记（Phase 1 三文档回流，2026-12-25）

| Date | Source | Open Item | Related Constraints | Current Leaning | Blocked By | Resolves When | Status |
|---|---|---|---|---|---|---|---|
| 2026-12-25 | Phase 1 一致性检查 | 迭代计划方案：PM RICE 序 vs 架构师依赖序 vs 编排者合并方案 | 热区串行纪律（ItemList 四迭代/ViewerEditor 三迭代）；C122 最高 RICE 3.60 | 合并方案：架构师串行骨架+注入 C122 入 iter-1+NoteKeyDialog R1 升首件（DECISION-LOG Phase 1 条目） | 用户确认（唯一交互点） | 用户确认时关闭 | OPEN（编排者裁定·待用户复核） |
| 2026-12-25 | 架构师 R1 裁定 | NoteKeyDialog 死入口（v0.20.0 已发布面 palette 动作触发不可见状态变更）修复时点 | PM OQ4 原判 Backlog+披露；架构师核定后端完成度五件最高（S~M） | iter-1 首件修复（治理一致——易用性专项不留死端）；CHANGELOG 登记 | 用户确认 | 用户确认时关闭 | OPEN（编排者裁定·待用户复核） |
| 2026-12-25 | PM OQ2+架构师 §1.2 | 分屏双 pane（C116）处置：随 TabBar 入 iter-4 vs 延期 v0.22 | prefs split 持久化后端已建成（超出预期）；R10 双实例参数化为最大重构面 | iter-4 随 TabBar+滑落守卫（超支则分屏滑 v0.22，TabBar 保底） | 用户确认 | 用户确认时关闭 | OPEN（编排者裁定·待用户复核） |
| 2026-12-25 | PM OQ3+架构师 R5 | palette 44 顶格：view.split 若入则 44→45 受控更新+本轮独立 D6 裁定（不得援引批 4 先例自动放行） | bulk-pdf-plan.test.ts:57 计数钉；批 4 三次受控更新先例 | **D6 终决=纳入 view.split**（44→45 受控三点套+零 kbd 徽章预登记；条件=分屏滑落守卫仍效——iter-4 超支分屏滑 v0.22 则动作不入 palette 恒 44） | — | 已裁定 | RESOLVED（Resolution：编排者 D6 终决纳入——view.* 族一致性/发现性主题对齐/受控先例成熟/顶格系预警链非禁止线；设计师行尾按钮退路登记为降级面；DECISION-LOG Phase 2 条目⑤） |
| 2026-12-25 | PM OQ6 | C123 列表键盘流延期 v0.22（与 C120 合并候选组？——合并方案中 C120 已入 iter-5 容量位） | ItemList 热区已四迭代触碰（R2）；C123 E=3 | 延期 v0.22 维持（键盘流与窗口化同批施工更优——v0.22 候选组口径调整：C120 入本批 iter-5，C123 留 v0.22 与分屏反馈合并评估） | — | 用户确认时一并复核 | OPEN（编排者裁定·待用户复核） |
| 2026-12-25 | PM OQ1+架构师 §4.3 | 方向④引导形态：轻面（空态行动引导+状态栏到期位）vs 重 tour（overlayOpen 21→22 受控） | 单人自用产品引导边际价值低；tour 成本非零 | 轻面（PM/架构师双侧一致）；C125 重 tour 留 Backlog 触发条件（rig 启发式发现性痛点实证 ≥2 处或用户明确提出） | — | 用户确认时一并复核 | OPEN（编排者裁定·待用户复核） |
| 2026-12-25 | Phase 1 勘误 | PRD §11 图标计数「29 名」陈旧 vs 源文件 30 名（icon-paths.ts:87 自证 17+12+1） | icon-governance 名单守护 29→30 随批 3 同步 | 采 30 名口径；Spec 修正 PRD 引用；五组件零新增图标名结论不受影响 | — | Spec 生成时关闭 | RESOLVED（Resolution：源文件实读核定 30 名，PRD 计数陈旧勘误） |
| 2026-12-25 | Phase 2 设计师 advisory | Phase 2 须闭合 batch4 DESIGN §7.4 分歧五面（D1 C105 落位/D2 标签条落位/D4 ratio 拖拽/D5 冲突交互/D6 palette 分屏动作）+.kbd 键帽族案 A/B 裁决（设计侧推荐案 B） | batch4 DESIGN 契约为承接基底 | **已闭合**——DESIGN.md R1-R12 裁定落定（kbd 案 B 键帽族定案/第二暴露面 StatusBar/D1-D8 分歧处置总表 §9）+架构师 §6.1 闭合表双侧落定（D4 架构线拖拽首版立场明示撤回） | — | 已闭合 | RESOLVED（Resolution：Phase 2 设计门禁核验通过——分歧五面双侧闭合+键帽族案 B 定案；DECISION-LOG Phase 2 条目） |
| 2026-12-25 | QA test-plan §0.3/§11.1 | 文档测试计数勘误：tab-state.test.ts 实跑 **7 例**（it() 机械计数编排者复核确认）vs architecture.md「13 例」/prd.md「多标签 14 例」——Phase 1 两文计数均误（代码面零问题：测试全绿，仅文档计数漂移） | test-plan.md 契约以实跑为权威（D-1 纪律）；基线 2200 例实跑复证无损 | 勘误登记；Phase 3 施工轮引用 tab-state 基线时以 7 例为准；两文不回头改（往轮文档冻结惯例），以 test-plan §0.3 披露面为勘误载体 | — | 随 Phase 3 引用面自然校正 | RESOLVED（Resolution：实跑计数为权威，编排者 it() 机械复核 7 例确认；勘误载体=test-plan §0.3） |
| 2026-12-25 | iter-1 施工轮附带发现（代理 WARNINGS②） | encrypt/decrypt 写盘不经 notifyIndex → 加密/解密操作后搜索索引陈旧窗口至下次 reindexAll（搜索结果仍显加密前标题/正文片段——加密笔记内容经搜索面泄漏风险待实证） | batch4 受保护面（note-service 写路径基线 30 例零触）；修复=受控变更需裁定 | 转 Phase 4 QA/rig 复核实证影响面（rig 步骤：加密笔记后立即搜索旧标题——明文片段是否残留可见）；若实证且裁定修=note-service 受控变更+batch5 守护接线；若仅披露=CHANGELOG 登记 | **裁定已落册（编排者）=受控变更修复**——rig 实证成立：GUI_LEAK_CONFIRMED（明文片段泄漏 id 451af311…）+bin.ts:118 MCP 共享索引面披露矛盾；selfHealOnDecrypt=true 在册；手术轮 iter-5b 承载：encrypt 写路径（ipc-handlers:1408-1433）索引刷新+batch5 守护接线+decrypt 自愈复核判定；验证锚点=rig-forensic-stale.ts 复跑 leakConfirmed→false；OBS-1 归因判别并入次要任务（time-boxed 三向判定） 手术轮门禁 PASS 时已闭合 | RESOLVED（Resolution：手术轮 iter-5b 门禁 PASS 2026-12-25——三收敛点受控修复（reindexDoc 加密面双分支占位收敛/refreshChanged 密文面哨兵先判/encrypt handler 定向 best-effort）+相邻泄漏面 updateEncrypted 双泄漏同时闭合；取证 leakConfirmed true→false；不变量六例+batch5 it14 七钉守护；2307 全绿；OBS-1 归因=② rig 伪影判定；DECISION-LOG iter-5b 条目） |
| 2026-12-25 | QA 质量轮生产就绪评级 | 总档 **Bronze**（取最低法）——短板二维：可观测（埋点面默认不建=spec §6 范围纪律产物非施工欠账）+发布安全（零 git 环境声明非缺陷）；余五维 Silver 族（测试/契约/安全 Silver、无障碍 Bronze-Silver 边界、性能 Silver 候选） | spec §1 产品定位=个人本地笔记本 APP（单人自用装机口径）；商业生产交付口径需埋点面+git 发布管线 | **编排者裁定=单人自用装机口径「Bronze+差距披露」放行**：两短板非施工欠账；差距披露入 CHANGELOG v0.21.0+最终报告；若用户要求商业交付口径则此项重开（埋点面+发布管线列 v0.22 议题） | 用户复核 | 用户确认时关闭 | OPEN（编排者裁定·待用户复核） |
| 2026-12-25 | rig 双轨验收轮+QA 质量轮 | v0.22 候选池登记：D-2 浏览器面大库响应偏差（search IPC 4.56s vs 节点 369ms ×12.3/listAll 信封 count null 异常/boot 13.6s 启动索引窗承载——方法学混杂注记在册：金丝雀复用+手动 IPC 探针）+OBS-2 新建零自动聚焦（MarkdownEditor.tsx:212-220 pendingEditorCursor 仅模板路径——既有面）+OBS-3 TabBar 溢出尾置分屏钮出视框+OBS-4 动作行 18 钮三行折行拥挤（17 钮基线既有）+OBS-5 palette 同标题不可辨+OBS-7 960 顶栏次级按钮隐藏+变异定向加固补课（QA advisory④ test-plan §9.1 预案）+ResizeObserver 增补（S4 候选 iter-5 在册）+ OBS-1 子机制观测面（pane 感知 pin 消歧——rig 方法学演进 iter-5b 登记） | v0.21.0 范围纪律（五迭代+手术轮定死）；OBS-1 归因=② rig 方法学伪影已裁（产品代码正确零改动——观测面并入本池）；OBS-6 并入 D-1 披露面（iter-5b 闭合）；OBS-8~10 方法学已沉淀 agent-memory | v0.22 迭代会题池——触发=v0.22 启动或用户提出 | 用户复核 | v0.22 启动裁定时关闭 | OPEN（后续批次候选池） |