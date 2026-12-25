# ADR-008：C105 SRS 标记载体与调度架构（正文围栏载体 + shared 纯函数三端同源 + ordinal cardId）

> 状态：Accepted（编排者核定 2026-12-24——批 4 Phase 2 三线门禁登记）
> 来源：deliverables/expert-team-20/batch4/system-design.md §13.2 草案 verbatim 编译（692 行版 SHA 86EFE221…782C7 在册）
> 关联：OQ5（OPEN-DECISIONS L12——代理裁定主案确认，待用户复核状态延续）/ OQ7（L14——批 4 复核通过已就地关闭）/ C87 query 围栏先例 / C94 双端同源纪律（ADR-006 面）
> 编号延续：批 3 ADR-004/005/006 在册面

## 决策

卡标记 = 正文 ```srs 围栏（两段式问题/答案 `---` 分隔 + 单段降级容错；components.pre 拦截零新 remark 插件）；cardId = noteId#ordinal（文档序）+ 写期调和 prune 纪律；调度 = shared/srs.ts SM-2 简化纯函数（三档映射 again=q1 lapse / hard=q3 / good=q5；EF floor 1.3 cap 3.0；interval 1/6/round(prev×EF) 经典公式直读）；进度 = .kbmeta/srs.json 侧车（SRS_VERSION=1 三件套——独立文件不塞 prefs uiux L376）；三端同源 = main SrsService / MCP list_due_cards（只读）/ ReviewView 消费 shared 纯函数零漂移。

## 备选与否决

- **front-matter 键载体案**（否决——OQ7 键序面扰动 + OQ5 代理裁定正文载体）。
- **内容哈希 cardId 案**（否决首版——编辑稳定性收益 vs ordinal 首版范围纪律；升级路径登记）。
- **渲染层调度案**（否决——MCP list_due_cards 双端同源需 shared 纯函数承载）。
- **prefs 承载进度案**（否决——uiux L376 独立文件先例 + 大数据量面）。

## 后果

标记移动 = 进度丢失（诚实披露 + 升级路径）；思源侧围栏明文退化（零崩溃降级）；卡片文本入检索索引自然面；MCP 只读第 18 工具（写面 main 独占）。
