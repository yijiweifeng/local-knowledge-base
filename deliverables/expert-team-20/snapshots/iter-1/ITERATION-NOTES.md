# 迭代 1 快照笔记 — C110 图标体系统一（治理）

- 项目：LocalKnowledgeBase（E:\workspace\商城\knowledge-base）｜ expert-team-20 批 1（v0.17.0）施工序第 1 迭代
- 角色：前端工程师 贾思敏（MVP 开发专家团）｜ 日期：2026-12-23
- 范围纪律：本迭代只做 C110；C91/C83/C88/C92 由后续迭代代理施工，未触碰（批 2 长尾文件与 store.ts 零触达）。
- 依据：spec.md §2 批1①/§8/§9 C110 EARS/§10/§11 + system-design §1（§1.6 终表=20 站点唯一名单）+ DESIGN.md §1 + design-tokens.css/json + ADR-002 + test-plan §5/§6。

## 1. 文件清单（12 = 新增 2 + 修改 10；git 缺失，回滚锚点=本快照目录）

| # | 相对路径 | 类型 | 变更要点 |
|---|---|---|---|
| 1 | src/renderer/components/Icon.tsx | 新增（70 行） | 组件唯一出口：name+size（三档）+className+label props；viewBox 24/stroke 1.5/fill none/currentColor/round cap+join 恒定；a11y 双模（缺省 aria-hidden，label→role=img+aria-label+title）；focusable=false；尺寸经 SIZE_TOKEN 映射 var(--icon-size-*)，零裸 px；全 renderer 唯一 <svg> 模板 |
| 2 | src/renderer/components/icon-paths.ts | 新增（245 行） | ICON_PATHS 常量表 17 名（DESIGN §1.3 十五迁移名+network/sliders-horizontal）+ IconName=keyof typeof（编译期白名单）+ IconPathDef；双层 attribution：文件头 Tabler MIT 全文+Lucide ISC 全文+vendoring 摘录声明，每枚三行注释（语义/来源含集名+许可名+版本/参数基准）；path 数据纯 ASCII，全部实抓自官方仓库（2026-12-23） |
| 3 | src/renderer/styles/global.css | 修改 | ① token 分区 --motion-scale-press 后增 --icon-size-sm:16px/md:20px/lg:24px（C18 程序注释+暗色豁免/非颜色类声明）；② 暗色分区豁免登记注释追加 --icon-size-* 一行；③ .empty-state-icon 增 color:var(--text-dim)（glyph 色，DESIGN §1.4）；④ .btn-icon 新类（inline-flex+gap var(--space-xs)，仅动作行 8 枚挂接）；⑤ .pin-star font-size→var(--icon-size-sm)（站点 20 单行改动）；⑥ 注释面 9 处字形字面量→U+ 码位记法（含 3 处 btn-*-active 陈旧注释同步 Icon 口径） |
| 4 | src/renderer/components/EmptyState.tsx | 修改 | iconNode: ReactNode 必填单轨改型（旧 icon 字符通道移除，不留双轨）；容器 aria-hidden 与 52px 形态零改动；头注更新 |
| 5 | src/renderer/components/ViewerEditor.tsx | 修改 | 动作行 8 枚迁移（A1 menu-list/A2 link/A3 history/A4 crosshair/A5 archive/A6 expand/A7 arrow-up-right/A8 star，均 md 档+btn-icon）+ 空态 B8 book-open lg；title 双文案/条件可见性/激活态类/行为逻辑零改动（纯视图层）；注释面字形清理 |
| 6 | src/renderer/components/ItemList.tsx | 修改 | 空态 5 处（B2 search/B3 filter-off/B4 trash/B5 clipboard-list/B7 file-text，lg 档）+ 置顶行标 C1 star sm 档；待办框 U+2611/2610 代码串零触达（批 2 登记面）；头注 ★→U+2605 记法 |
| 7 | src/renderer/components/CommandPalette.tsx | 修改 | 空态 B1 search lg |
| 8 | src/renderer/components/TemplateDialog.tsx | 修改 | 空态 B6 clipboard-list lg |
| 9 | src/renderer/components/Sidebar.tsx | 修改 | 空态 B9 tag lg |
| 10 | src/renderer/components/FilterPanel.tsx | 修改 | 空态 B10 tag lg |
| 11 | src/renderer/components/HistoryPanel.tsx | 修改 | 空态 B11 history lg（U+27F2 退役）；头注 💾→U+1F4BE 记法 |
| 12 | src/renderer/styles/__tests__/tokens.test.ts | 修改（受控） | 仅 NEW_TOKENS 名单追加三枚 --icon-size token+登记注释（编排者放行，QA advisory #1/D-2）；断言零改动，it( 计数 13 不变（batch1-contract-guards 钉死口径守住的强化项） |

## 2. 测试与 typecheck 实测计数（2026-12-23 当轮实跑，vitest ^2.1.9 JSON reporter 解析；非记忆值）

全量 `npx vitest run`（终态代码复跑确认）：

| 项 | 值 |
|---|---|
| 用例总数 | 1864（= 红相位台账 1864 全量守恒） |
| 通过 | 1830（= 红相位 1817 + 本迭代 icon-governance 红转绿 13） |
| 失败（红余量） | 34（全部为非图标批 1 模块，预期红名单见 §4） |
| 收集失败套件 | 4（模块未建，82 预定用例未及收集——C91/C88/C92） |
| 受保护基线 | note-service 30 / bulk-service 31 / siyuan 族 192（23+43+48+67+11）/ history-service 24 / draft-guard 8 / tokens 13 —— 全绿零弱化 |

本迭代责任文件：

| 文件 | 结果 |
|---|---|
| src/renderer/components/__tests__/icon-governance.test.ts | **19/19 全绿**（红相位 6 绿守护保持 + 13 红全部转绿；词法剥离自检×3/全 renderer P0-1 扫描扣豁免登记册零命中/§1.6 终表 20 站点清零/Icon 契约/a11y/描边/三档 token 全过） |
| src/shared/__tests__/batch1-contract-guards.test.ts | 6 绿守护保持（受保护基线×3/常量×2/推送频道×1）；4 红=note:related 契约钉（C88 迭代 4 责任，预期红保留） |
| src/renderer/styles/__tests__/tokens.test.ts | 13/13 绿（NEW_TOKENS 追加三枚后断言②「名单 token 在分区内全部定义」持续通过——强化非弱化） |

`npm run typecheck`（tsc --noEmit，终态复跑）：**17 错误，全部位于 5 个批 1 QA 测试文件**（frontmatter-custom 1/summary-service 5/backup-scheduler 2/related-notes 6/summary 3——TS2307/TS2305 未建模块族及其伴随形态）；**本迭代改动/新增文件零错误，零新增类型错误**。未以删 import/删测试/加 any 方式消除噪声（反作弊门第 1/2 类守纪）。

## 3. 偏差与勘误

1. **U+1F4D6 勘误落实**（任务书勘误项）：system-design §1.6 站点 16（ViewerEditor.tsx:332 阅读区未选择空态）表列 U+1F3D6 为笔误，实库该处为 U+1F4D6（书本）——QA 双佐证（DESIGN.md §1.3 行 14 + icon-governance 测试文件头注），测试按实值 \u{1F4D6 钉死}。本迁移以实值为准：该站点字符形已移除（iconNode=Icon book-open lg），治理断言按实值通过。
2. **.btn-icon 新类**（实现级裁定，登记）：DESIGN §1.1 要求「图标与文字 gap 走 --space-xs + flex 容器保证对齐」，但既有 .btn 非 flex 且全仓 30+ 文本按钮共用——为守住「纯视图层替换零行为变更」与最小波及面，新增 scope 化 .btn-icon（display:inline-flex/align-items:center/gap:var(--space-xs)），仅动作行 8 枚挂接；其余按钮零影响。激活态类族（btn-outline-active 等）零改动，图标 currentColor 随父级 color 流动（暗色 EARS 结构性成立）。tokens.test ①③④ 口径全过（gap 为 var 引用零字面量）。
3. **图标几何来源如实登记**（D2 许可诚实纪律）：network 契约名固定（测试白名单），几何实取 Tabler Icons v1.0 share（官方 tags 含 network，节点互联形）；expand 几何实取 Tabler v1.0 arrows-maximize；book-open/sliders-horizontal 取 Lucide Icons（ISC——如实标注非 MIT，ADR-002 两集混用允许）；其余 13 枚 Tabler（版本逐枚注于来源行：menu-2 v1.11/link v1.0/history v1.7/crosshair v1.11/archive v1.0/arrow-up-right v1.0/star v1.0/search v1.0/filter-off v1.26/trash v1.0/clipboard-list v1.0/file-text v1.0/tag v3.22）。全部 path 数据 2026-12-23 实抓自官方仓库 main 分支（raw.githubusercontent.com），非凭记忆书写。Lucide main 分支文件无版本号注释，来源行如实注「main 分支仓库抓取（2026-12-23）」，不虚构版本号。
4. **Tabler 许可文本非纯 ASCII 登记**：design-tokens 头注称「许可文本天然 ASCII」，实际 Tabler MIT 版权行含 U+0142（Paweł 的 ł）——不在 P0-1 任何扫描区，许可文本按红线②「不得移除或改写」原样保留，如实登记该偏差。
5. **icon-paths.ts 245 行**：设计预估 120-160 行，实际 245（两套许可全文约 45 行+每枚三行注释 17×4 行+数据）；低于 250 预警线/300 硬上限；拆分预案（按功能域拆 core/objects/media+聚合）已登记于文件头注释，批 2-4 增量触线时执行。
6. **注释面清理超出迁移点位**（纪律执行登记）：global.css 9 处+HistoryPanel 1 处既有注释字形字面量（☑☐☰⛶🔗✕↑↓💾）按「注释内符号一律 U+ 码位记法」纪律转写；其中 3 处 btn-*-active 注释原文引用已退役字符形（陈旧），同步更新为 Icon 组件口径。批 2 登记面代码串（ItemList 待办框 U+2611/2610 等）零触达。
7. **EmptyState font-size-2xl 行保留**：DESIGN §1.4 明示「保留或移除均零视觉影响，前端自选」——选择保留（最小 diff）；glyph 色经新增 color:var(--text-dim) 一行落地（提示词 1「EmptyState 分区补一行」口径）。

## 4. 遗留预期红清单（test-plan §5 口径，保留不动——后续迭代转绿责任）

| 红余量 | 归属 | 迭代 |
|---|---|---|
| frontmatter-custom.test 18 红 + mcp-custom-attrs.test 2 红 | C83 属性编辑器（FrontmatterCodec custom 键序/validateCustom/MCP 输出扩展） | 迭代 3 |
| backup-schedule-config.test 10 红 + backup-scheduler.test 收集失败 24 例 | C91 定时备份（backup 段接线/调度器） | 迭代 2 |
| batch1-contract-guards.test 4 红（note:related 契约钉）+ related-notes.test 收集失败 20 例 | C88 智能相关笔记（IPC/preload/handlers/commands） | 迭代 4 |
| summary.test 收集失败 24 例 + summary-service.test 收集失败 14 例 | C92 摘录式摘要（shared 纯函数/缓存服务） | 迭代 5 |
| typecheck 17 错误（同上一一未建模块 TS2307/TS2305 族） | 同上四特性 | 迭代 2-5 |

合计：红 34 + 收集失败 82 例（4 套件）+ typecheck 17——与本迭代开工前红相位台账（47 红-13 转绿=34）精确守恒。

## 5. P0 自检结果（实跑）

- **emoji 主正则扫描**（12 个改动文件，含注释面、治理测试扩展区超集口径）：**零命中**（批 2 登记面 ItemList U+2611/2610 代码串在豁免登记册内，属渲染字符串面非注释面，零触达）。
- **硬编码色值**：Icon.tsx/icon-paths.ts 零 #hex/rgb（治理测试零色值断言绿）；global.css 分区外零命中（token 分区为唯一合法字面量区——tokens.test ①② 13 例绿佐证）；本迭代新增声明零色值（glyph 色走 var(--text-dim)）。
- **弹跳缓动**：零（global.css 全量 cubic-bezier 仅既有 ease-out 0.16,1,0.3,1；本迭代零新动效零新缓动）。
- **topbar**：零新增（无 .topbar 规则改动；topbar 零新增纪律 D8 守住）。
- 视觉 rig 走查（明暗双底截图 10+2 张）属 Phase 4 执行面，本迭代未做（任务书口径；test-plan §7 缺口披露在册）。

## 6. git 缺失披露与待补提交

本环境 **git 不可用**（任务书明示禁止任何 git 操作）——未执行 commit/push/diff/回滚；回滚锚点=本快照目录（iter-1 全部 12 文件按相对路径落盘）。

单提交语义（本迭代逻辑上为一个提交）——待 git 恢复后按下述信息补提交：

```
feat(渲染层): 迭代1 C110 图标体系统一（T01）—— Icon 组件+17 枚 path 常量+20 站点迁移+token 三档
```

## 7. 知识库纪律（AGENTS.md）

- recall：已执行（主题「C110 图标体系 Icon 组件 SVG 迁移 token」，CHUNKS 模式无 LLM key——正常；库内无本项目图标治理先例条目，按「检索为空正常执行」推进）。
- remember：本迭代结论沉淀 agent-memory（任务结束后经 MCP stdio 调用写入；本会话工具集无 Cognee MCP 工具，经 F:\tool\Cognee\.venv python + server.py stdio JSON-RPC 通道代呼）。