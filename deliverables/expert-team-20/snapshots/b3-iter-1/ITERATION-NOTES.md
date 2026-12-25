# 批 3 迭代 1 快照笔记 — C94 MCP 工具面补强（只读优先：三新工具 14→17 + 读写权限开关）

- 项目：LocalKnowledgeBase（E:\workspace\商城\knowledge-base）— expert-team-20 批 3（v0.19.0 智能与收集）施工序迭代 1/5（特性位 C94，施工序锁定首位）
- 角色：iter-1 施工代理（代码/测试受控面/笔记亲手写；编排者只协调与门禁，不代写）｜ 日期：2026-12-24
- 范围纪律：本迭代只做 C94（三新工具 + 权限开关 CLI 链 + 设置 UI 行 + 受控①②）；iter-2..5 施工面七模块（ai-sse/ai-answer/ai-key/ai-view-state/ai-selection/clip-snapshot/capture-inbox）零触；零新增 IPC（84 基线不变）/零推送频道/零 prefs 键/零 front-matter 新键/零新增依赖（9 runtime）/noteFingerprint 零影响/INDEX_FILE_VERSION=1 与 PREFS_VERSION=3 不动/侧车红线承接（summaries 只读装配零写触达）/真实库 E:\tool\zsk\data 零触达（测试只用夹具；不启动应用不跑 rig——rig 三步骤归 Phase 4）/不打包不升版（package.json v0.18.0/CHANGELOG/dist-mcp 产物零触）/git 零操作（快照 = 回滚锚点）。
- 依据：spec §9 C94 EARS 四条款 + §5 契约清单 L120「工具数：14 → 17（批 3）」+ §12 步 4 双端同源回环；batch3/system-design.md §1（C94 节）/§6.1（related-notes-service 同源层裁定）/§7（受控登记面）/§11（坑表对照）/§13.3（ADR-006 草案）；docs/decisions/ADR-006-C94-MCP读写权限开关.md（Accepted）+ OPEN-DECISIONS.md L20 Resolution（双层拆分裁定）；batch3/DESIGN.md §1（C94 设置行 mcp-write-permission 定稿文案 + SETTINGS_ROWS 登记）；batch3/test-plan.md §5.1 iter-1 行/§2.2/碰撞表/#1 文件头注契约面；src/mcp/__tests__/mcp-batch3-tools.test.ts（21 例断言原文零改动转绿目标）；snapshots/b2-iter-2 §11（停线裁决闭环链）/b2-iter-4 §9-1（桌面推演捕获纪律）/b2-iter-5（受控前插条目体例）。
- 回滚锚点：git 零操作纪律——本快照目录（14 文件 UTF8 行数 + SHA256 钉死——含受控点③④ mcp-custom-attrs.test.ts 与 settings-search.test.ts 镜像 §11；源==快照 14/14 MATCH 自检 + Get-FileHash 六文件双通道互证同值）为唯一回滚锚点。
- 停线事项预告：**#1 转绿目标零停线达成（21/21 全绿）**；但全量终态暴露**两枚预登记外钉碰撞**（mcp-custom-attrs.test L124 工具数钉 14 / settings-search.test L70 行数钉 27——均为施工面结构性强制、上游契约（spec/DESIGN）明示随批演进的单行级机械钉）——按任务书 §五.3「若触发先笔记登记待编排者授权」+ §十一停线协议（单方面扩范围禁止）**零触登记**，最小修正建议案附 §11 待批（裁决闭环链先例 = b2-iter-2 §11）。台账终态 2052/2043/9 vs 目标 2052/2045/7——Δ 恰为两枚钉红（批准执行后收敛归零）。**已裁决收敛（编排者 2026-12-24 批准受控点③④——批 3 全序第十一/十二受控点；两枚单行级机械同步落地，定向 4/4+11/11 全绿，终态 2052/2045/7 命中台账目标；执行与自验全登记 §11）。**

## 0. 终态对账（任务书 §二目标态 vs 实测逐项——2026-12-24 当轮实跑，非记忆值）

| 项 | 任务书预期 | 实测 | 对账 |
|---|---|---|---|
| 步骤 0 基线 | 2052 收集/2029 过/23 败 + tc9；gate vitest-b3p2.json 可比对 | 116 文件/2052/2029/23；tc 9=TS2307×9；RED=mcp-batch3-tools 16+batch3-contract-guards 7；收集失败 6 套件 64 例（it( 磁盘实测 12/12/8/12/10/10）；gate b3p2 三数互证一致——开跑前亲跑确认，基线相符未触发停线 | ✓ |
| #1 mcp-batch3-tools | 16 例全转绿（5 绿守护保持）→ 21/21 | **21/21 全绿**（建件后定向首跑一次全过——红相位掩盖族未出现；断言原文零改动自证：本会话对该文件零 Edit/Write，mtime 25min = QA 落仓窗口） | ✓ |
| vitest 总量 | 2052 收集/2045 过/7 败 | **2052/2045/7**（修后终态——裁决③④收敛后同路径 JSON 覆写实测；修前历史值 2043/9 登记 §3-②/§11） | ✓（裁决③④收敛后实测） |
| RED 区 | guards 7 唯余（一位不得动） | **guards 7 唯余一位未动**（it1-it7 ai/clip 面——JSON 逐套件实测；修前两枚钉红裁决③④后收敛归零） | ✓ |
| 收集失败 | 6 套件 64 例不变 | **6 套件 64 例不变**（ai-sse 12/ai-answer 12/ai-view-state 8/ai-selection 12/clip-snapshot 10/capture-inbox 10——iter-2..5 面零触） | ✓ |
| typecheck | 9 不变（TS2307×9；C94 零关联；施工面零类型错误） | **9 = TS2307×9 同分布**（ai-view-state 1/capture-inbox 1/ai-answer 2/ai-selection 1/ai-sse 2/clip-snapshot 2——逐条与 test-plan §2.2 预登记一致；施工面 12 文件零错误零 TS7006） | ✓ |
| mcp-tools 56 | 受控①钉行外零触零弱化 | **56/56 全绿**（含 17 钉——it( 1/expect( 2 计数不变自证） | ✓ |
| 受保护绿面 | 全族零弱化 | **逐套件全绿**（JSON 实测：ipc-contract 59/batch1-contract-guards 10（L89-112 推送 7 钉——C94 零推送零碰撞实证）/shortcuts 131/siyuan 族 192=23+43+48+67+11/note-service 30/related-notes 20/summary 24/summary-service 14/quick-capture 10/config-store 73/mcp-command 5/settings-dialog 10/backup-schedule-config 13（源码守护 validateBackupPatch 在位）/icon-governance 20/tokens 13/bulk-pdf-plan 7（39 计数案绿——C94 零动作）/headings 34/preview-text 21/wiki-links 48/wiki-refs 15/url-sanitize 30/media-player 10/query-block 11/block-anchor 16/template-slash 14/prefs-service 65/prefs-view-state 8/frontmatter-custom 20/templates 17/search-syntax 62/history-service 24/draft-guard 8） | ✓ |
| 桌面推演 | 建件前镜像预验（捕获型/零显形型双形态登记） | 三轮：轮 1 捕获推演脚本自身 bug 2 枚（修正）/轮 2 85 过+4 建件前现状缺口确认/建件后复跑 **89/89 全绿**（缺口 4 枚经真实模块转绿——推演与实测互证一致，§3-⑫） | ✓ |
| P0 六模式 | 施工面零命中 | 12 文件零真命中（4 命中甄别 = SettingsDialog REPORT_DEBOUNCE_MS debounce 子串误报 ×2（既有行）+ README 目录说明节 ★ U+2605 既有 ×2（施工面外零触节）；§5 甄别登记） | ✓ |
| 快照 | 全部改动/新增文件镜像 + 源==自验 | 14 文件（新增 0——C94 零新文件面，design §0.1「新组件/模块文件：无」兑现；含受控点③④两文件镜像 §11）+ 本笔记；SHA 自检 **14/14 MATCH** + Get-FileHash 六文件双通道同值 | ✓ |
| 零新增 IPC | 84 基线不变 | ipc.ts/preload/index.ts 零触碰；ipc-contract 59 绿 + batch3-contract-guards it3（84≠89）红保持——零新频道自证 | ✓ |
| 零新增依赖/不打包不升版 | 9 runtime/package.json/CHANGELOG 零触 | 零触碰（version 0.18.0 保持；dist-mcp 产物零触——§3-⑭） | ✓ |
| 图标 | 零新增名需求 | 零新增零使用（设置行 checkbox = DESIGN §1.1 口径零图标；icon-governance 20/20 绿自证） | ✓ |

## 1. 文件清单（12 = 修改 11 + 受控测试更新 1；新增 0；另有受控点③④ mcp-custom-attrs.test.ts 与 settings-search.test.ts 镜像为快照第 13/14 文件——§11；行数 = split(/\r?\n/) 口径（b2 同口径）；SHA256 前 16 位 = node crypto 与 Get-FileHash 互证（六文件双通道同值，余 node 单通道+源==快照字节级 MATCH））

| # | 相对路径 | 类型 | UTF8 行 | SHA256(前16) | 变更要点 |
|---|---|---|---|---|---|
| 1 | src/shared/types.ts | 修改 | 938 | 84079C0836372191 | McpConfig += allowWrites?: boolean（零键增量——键缺失 = true 现状零回归；ADR-006/传输面/生效面注释自证；ConfigPatch.mcp = Partial<McpConfig> 自动继承零 ipc.ts 触碰） |
| 2 | src/main/config-store.ts | 修改 | 512 | 15B39782A265F0F3 | normalizeConfig mcp 段 allowWrites 读侧条件拾取（typeof boolean 才拾——键缺失/非布尔 = 键省略；backup 段读侧宽容同款纪律；重启往返存活前提——§3-④；mergeConfigPatch 字段级合并既有 spread 零改动核验 config-store.test 73/73 绿自证） |
| 3 | src/main/mcp-command.ts | 修改 | 66 | 8248F129D6566180 | buildMcpCommand += allowWrites===false → args.push('--no-write-tools')（传输面唯一合法通道——MCP 进程零接触应用配置；键缺失/true 零附加参数现状零回归；mcp-command.test 5/5 绿自证） |
| 4 | src/mcp/server.ts | 修改 | 222 | D9F14482FC4D3F25 | ToolContext += summaries?/storage?/writeToolsEnabled? 三可选键（坑 #12 可选键条件增纪律；type-only import SummaryService/StorageService——bundle 零增重） |
| 5 | src/mcp/bin.ts | 修改 | 170 | 6854F344905985B8 | CliOptions += writeToolsEnabled（缺省 true）；USAGE += --no-write-tools 行；parseCliArgs 旗标解析；装配 += new SummaryService(opts.root, safeFs) + new StorageService(vault, history)（恒装配——design §1.2）+ ctx 三键传递 |
| 6 | src/mcp/tools-read.ts | 修改 | 501 | 8E07A3BD9D7DA8B8 | 三新工具（14→17 读面 9→12）：get_related（buildRelatedIndex/scoreRelated 直调 + mcpTokenize 注入 + NotFoundError 中文信封 + 全候选排序→limit slice（total=候选数截断前口径）+ builtAt 冷构建披露）/get_summaries（extractSummary 同源读侧计算 + 手动优先 meta.summary trim 非空 + noteIds 定向缺失跳过 + limit 缺省 20）/get_vault_stats（listAll/listTrash/countByTag 聚合 + byType 四键全携 + scanMediaFiles media/ 递归 readdir withFileTypes 扩展名分类（VIDEO_EXTS/AUDIO_EXTS 常量复用 + IMAGE_EXTS_LOCAL siyuan-convert 词族副本）+ includeStorage 显式启用（inspect 字节面/缺席 null 披露）+ generatedAt）；mcpTokenizer/mcpTokenize 单例（main 先例同款）；头注 C94 增量行 |
| 7 | src/mcp/tools-write.ts | 修改 | 193 | 2E13A9B34441574F | 权限前置闸：writeToolsDeniedResult()（DESIGN §1.2 定稿文案）+ isWriteDenied(ctx) 判定（=== false 拒绝——缺省/true 放行零回归）+ 五写工具 handler 首行闸（零写入不变量——库侧零副作用；工具注册不变 tools/list 稳定） |
| 8 | src/main/ipc-handlers.ts | 修改 | 1175 | ED03865185E11346 | ConfigSet handler else 分支 += mcp.allowWrites 变更检测（patch.mcp 在位 ∧ 两侧 ?? true 归一比对）→ ctx.mcp.status().running 时 restart(next.mcp) 即时生效（目录切换重启先例族 followMcp 同族；重启失败 console 不阻断保存；transport/port 变更零自动重启——范围控制）；rebuildVault 路径 followMcp 已携新 mcp 段零双重启 |
| 9 | src/renderer/components/SettingsDialog.tsx | 修改 | 1126 | 4C85B828202F44CA | 头注 C94 增量行；changeWritePermission 回调（setConfig 即存 + mcpStatus 拉取派生状态栏两分支披露——§3-⑤ + busy/错误 run() 同款纪律）；MCP 分区 mcp-autostart 之后 mcp-status 之前插 mcp-write-permission 行（form-row/form-label「写权限」+ checkbox「允许外部客户端写入知识库」checked=config.mcp.allowWrites ?? true + form-hint 披露行——DESIGN §1.2 定稿文案 verbatim；disabled=busy 不禁 running——DESIGN §1.3 裁定；零新 CSS 零新类零图标） |
| 10 | src/renderer/lib/settings-search.ts | 修改 | 75 | 692511C0691076DF | SETTINGS_ROWS += { id: 'mcp-write-permission', label: '写权限', section: 'MCP 服务' }（mcp-autostart 与 mcp-status 之间——行序即语义序；C94 注释行；settings-dialog.test 27 id 硬编码清单循环零碰撞绿自证——show() 接线在位） |
| 11 | src/mcp/__tests__/mcp-tools.test.ts | 受控①（任务书 §五.1 授权） | 809 | 101A3221DF3A2570 | 工具数钉 14→17 三面同步（§8.1 登记）：注释增量行（批 3 C94 先例族体例——spec §5 依据 + 授权链）+ it 标题「注册全部 17 个工具」+ toBe(17) + 名单 +3 名（get_related/get_summaries/get_vault_stats 字母序位插入——sort() 口径不变）；it( 1/expect( 2 计数零变化；断言仍精确计数零弱化 |
| 12 | README.md | 受控②（任务书 §五.2 授权） | 100 | 164E29A7C7B1AE32 | MCP 工具表 7→17 行全表（既有 7 行描述逐字零触 + 历批缺口 7 条补齐【含 design §0.2「缺口 6 条」漏计 restore_note 勘正——§3-⑩】+ 批 3 新 3 条；读/写列 + 说明列）+ 写权限开关说明段（「设置 → MCP 服务」关闭语义 + 重启即时生效披露）+ 既有「所有写入经路径穿越防护与原子写」段保持；README 其余节零触 |

## 2. 测试与 typecheck 实测计数（当轮实跑——全量 JSON：C:\Users\87110\AppData\Local\Temp\expert-team20-gate\vitest-b3i1.json；基线 JSON：vitest-b3i1-baseline.json；typecheck：tsc-b3i1.txt）

- 全量 vitest（修后终态——裁决③④收敛后同路径 JSON 覆写当轮实跑）：**116 文件 / 收集 2052 / 通过 2045 / 失败 7**；失败谱系 = batch3-contract-guards 7 唯余（it1-it7——ai/clip 面 iter-2/4 责任，一位未动）；收集失败 6 套件 64 例不变。（修前历史值 2043/9——两枚钉碰撞所致，登记 §3-②/§11）
- #1 mcp-batch3-tools 定向（建件后首跑）：**21/21 全绿**（266ms——16 红转绿 + 5 绿守护保持：it1 既有 14 零回归/it17 开态默认写可用/it18 关态读可用/it19 桌面侧 related 消费面/it21 桌面侧 summary 消费面）。红相位掩盖族核验：零测试自身矛盾显形、零不可满足断言、零下游被掩盖断言新失败。
- 受控①面定向：mcp-tools **56/56 全绿**（17 钉案绿——三面同步零弱化）；mcp-custom-attrs **4/4 全绿**（裁决③收敛后——修前 3/4 L124 钉红登记 §11）。
- 设置面定向：settings-dialog **10/10**（27 id show() 接线循环零碰撞）/mcp-command **5/5**（默认路径零回归）/config-store **73/73**（normalizeConfig 拾取零碰撞）/settings-search **11/11 全绿**（裁决④收敛后——修前 10/11 L70 钉红登记 §11；行 id 唯一/九分区清单/label 非空动态断言全绿——新行零碰撞自证）。
- 修后收敛定向（裁决文六步步 1——§11.5-1）：mcp-custom-attrs **4/4** + settings-search **11/11** 全绿（15/15，679ms）——停线条款核验：修后同文件零新失败、零下游被掩盖断言。
- 受保护绿面（JSON 逐套件）：见 §0 表——全族零弱化（siyuan 192/note-service 30/ipc-contract 59/batch1-guards 10/shortcuts 131 等逐一点名实测）。
- typecheck（npm run typecheck = tsc --noEmit -p tsconfig.json）：**9 错误 = TS2307×9 与基线逐条同分布**（test-plan §2.2 预登记九条原样——iter-2..5 建件自然清除面；施工面 12 文件零错误零 TS7006 零 TS6133——D-6 纪律达成；未以删 import/删测试/加 any/tsconfig 弱化消除噪声——反作弊门守纪）。
- 桌面推演复跑（建件后互证）：**89/89 全绿**（建件前轮 2 的 4 枚现状缺口确认 CLI-3/CLI-4/CFG-2/CFG-3 经真实模块验证转绿——mcp-command --no-write-tools 传输/尾位 + normalizeConfig 布尔拾取 true/false 双面；推演与实测互证一致，b2-iter-4 §9-1 纪律兑现）。

## 3. 偏差登记（诚实披露全量——#1 零停线；两枚钉碰撞 §11 登记待批；其余为授权内收敛登记）

| # | 偏差/裁定 | 登记 |
|---|---|---|
| ① | **设计-测试形状分歧三工具（语义级分歧——测试形状优先收敛 + 升级路径）** | 任务书 §三.1 施工面文字（get_summaries=SummaryService 只读装配/manual 优先三态源）与 #1 测试断言面互斥：it9 键集锁 {degraded,id,text,title}（source/manualSummary/autoSummary/generatedAt 键零容身）+ it10 oracle（text === extractSummary 直调）+ 夹具 ctx.summaries 缺席（design「缺席 → isError 摘要服务不可用」与 it9 成功路径直撞）。收敛依据：任务书 §二目标态（16 转绿）+ §四零改动红线（断言原文不动）为完工判据；test-plan §5.1 iter-1 行自身即「get_summaries = summary extractSummary 同源」口径（流水线双文档分歧——测试文件与目标态同口径）；EARS C94「shared 纯函数复用」由 extractSummary/buildRelatedIndex 纯函数直调承载（双端同源语义零损失）。落地：get_related = items 键（测试断言面）+ builtAt 携带（任务书施工面+design）；get_summaries = extractSummary 读侧计算（桌面 note:read 读侧兜底先例同款纪律）+ 手动优先语义承载（meta.summary trim 非空 → manual 文本）+ SummaryService/bin.ts 装配保留（design §1.2/§7.2 字段在位——handler 消费面 = 升级路径登记，待形状锁定后随编排者裁定落地缓存消费 manual/auto/none 全形状）；get_vault_stats = 测试四键 {noteCount,trashCount,tagCount,byType} + design 附加键 media/storage/generatedAt 并集口径（测试未钉顶层键集——toHaveProperty 存在性断言；任务书施工面「readdir 计数 + includeStorage 显式启用」全兑现）。先例族 = b2-iter-4 §3-⑤ 设计双源收敛登记 |
| ② | **两枚钉碰撞零触登记 → 裁决收敛（mcp-custom-attrs L124 / settings-search L70）** | 施工面结构性强制（17 工具/28 行落地即红）但不在任务书 §五授权清单——按 §五.3「若触发先笔记登记待编排者授权」+ §十一「单方面扩范围禁止」零触执行；上游契约依据（spec L120「14 → 17（批 3）」/pin 自身消息「spec §5：批 3 才 14→17」/DESIGN §8.1「单测完整性断言随批同步」）+ 行级证据 + 最小修正建议案全量 §11.1/§11.2 待批。**已裁决收敛（编排者 2026-12-24 批准受控点③④——批 3 全序第十一/十二受控点；两枚单行级机械同步落地 §11.1/§11.2 批准 diff；修后 4/4+11/11 全绿、终态 2045/7 实测命中 §11.5/§11.6）** |
| ③ | 拒写披露文案取舍 | DESIGN §1.2 定稿「写权限已关闭：该工具需要写入权限，请在 设置 → MCP 服务 中开启。」优先（test-plan §7.2-2 文案措辞 = C94 设计轮待定归属 + DESIGN「文案框架设计侧定稿」标签 + 与设置区名/UI 标签自洽）；system-design §1.3 变体「操作被拒绝：MCP 写工具已由权限开关关闭（设置 → MCP → 允许外部代理写入）」登记（#1 it16 断言面仅钉非空——机制无关可观测契约，两案均满足；#1 测试消息「文案措辞设计待定 §7.2」自证） |
| ④ | config-store.ts normalizeConfig 拾取增项（设计未点名文件） | design §1.3/§7.2 只点名 types.ts——但零键增量纪律（C91 backup 段「读侧宽容、写侧严格」先例）要求读侧拾取：不拾取则重启往返丢键（内存 config.mcp.allowWrites=undefined → spawn 零参数 + 渲染层初值失真——开关失效级缺陷）；桌面推演 CFG-2/3 预验钉死该前提。落地 = typeof boolean 条件拾取（键缺失/非布尔 = 键省略——零键增量同款）；config-store.test 73/73 绿自证零碰撞 |
| ⑤ | 状态栏披露两分支 | design 原文案「MCP 写权限开关已生效（子进程已重启）」以重启事实为前提——未运行时重启不发生，单分支文案即虚披露。落地两分支：running → design 原文案 verbatim；非 running → 「MCP 写权限开关已保存（下次启动 MCP 时生效）」（诚实口径——下次启动/autoStart 路径携新参数自证：McpStart handler getConfig().mcp → buildMcpCommand 旗标链） |
| ⑥ | DESIGN §1.3 条件 form-hint「权限变更将在 MCP 重启后生效」未渲染 | DESIGN 原文「若需重启生效，状态行追加 form-hint…（条件渲染，仅在需重启口径下呈现；设计侧不预设）」——ADR-006 裁定 = 自动重启 + 状态栏披露（生效语义已完成时）；hint 文案蕴含手动重启语义与自动重启矛盾（误导面）→ 不渲染，状态栏披露承载生效时机；登记防口径漂移 |
| ⑦ | get_summaries noteIds 缺失跳过口径 | design「noteIds 给定 → getMany(noteIds）」之 SummaryService.getMany「缺失/损坏条目跳过不报错——部分失效不拖垮整批」纪律同款承载于笔记选择面（缺失 id 跳过；noteIds 给定向序）；#1 测试零覆盖该参数面（夹具只走缺省路径）——设计 discretion 登记 |
| ⑧ | 媒体计数 total 口径 | total = media/ 递归全部非 .tmp 文件数；images/videos/audio 三分类为 total 子集（扩展名白名单外文件仅计入 total——诚实口径注释承载；design 形状 { images, videos, audio, total } 四键全携零增键）；.tmp 跳过 = StorageService TMP_SUFFIX 同口径；目录缺失 = 全零（dirBytes 缺失 = 0 同口径）；withFileTypes 递归 = 零 stat（廉价面——storage.inspect 昂贵面另经 includeStorage 显式启用） |
| ⑨ | IMAGE_EXTS_LOCAL 本地副本 | 图片白名单 = siyuan-convert.ts IMAGE_EXTS 词族（png/jpg/jpeg/gif/webp/svg/bmp/ico/avif——媒体类型分类同语义先例 :119/:138）+ 点前缀归一对齐 VIDEO_EXTS/AUDIO_EXTS 常量形态；该模块与 import-service.ts IMAGE_EXTS 均私有面——零触碰改导出，逐模块同口径副本先例族（FENCE_RE 副本族第七枚；summary.ts AUDIO_VIDEO_EXT_RE 先例同族）；design §1.2「施工轮核定既有词族」路径兑现（constants 登记路径未取——零 constants 触碰面更小） |
| ⑩ | README 缺口清单算术勘正 | design §0.2「陈旧缺口 6 条（list_todos/list_trash/get_backlinks/get_forwardlinks/random_note/rename_tag）」漏计 restore_note——实测陈旧 7 条；17 全表 = 既有 7 行（描述逐字零触）+ 缺口补齐 7 + 批 3 新 3；任务书「现存 7 条陈旧一并补全至 17」口径兑现（7+7+3=17 算术闭合） |
| ⑪ | S7 Token 扫描面 advisory（不纳新工具） | 批 4 C66 先例（mcp-tools.test L317-318 注释「get_forwardlinks 自动覆盖」）蕴含新工具应纳入 Token 保密扫描——但本轮受控授权范围 = L91-96 钉行（任务书 §五.1「56 绿其余零触」）→ S7 硬编码 14 调用清单例（L306-346）保持绿零触（texts 长度 14 断言与 17 注册面零碰撞——清单驱动非全量遍历）；三新只读工具零 Token 接触由隔离边界保证承载（MCP 进程不触应用 config——architecture §1.5-3，bin.ts:117-119 先例注释同款）；扫描纳入 = advisory 登记（批 4+ 受控面或 Phase 4 顺带——非本轮授权面） |
| ⑫ | 桌面推演三轮记录（双形态登记） | 轮 1（建件前首跑）：**捕获型 2 枚——均为推演脚本自身 harness bug 非实现方案 bug**：(a) 子 env 块 {...ctx} 展开仍指外层 env 服务（IT10/11/EX 族 8 检查项假 FAIL——修正 mkCtx 逐 env 绑定）；(b) DEFAULTS 残缺形状致 normalizeConfig TypeError（CFG 族中断——按 config-store.test DEFAULTS 夹具同构补全 siyuan/shortcuts/reading/theme/list 段）。轮 2（修正后建件前）：85 过 / 4 失败 = **建件前现状缺口确认**（CLI-3/4 = mcp-command 旗标未建 + CFG-2/3 = normalizeConfig 未拾取——计划变更面预期红，非方案缺陷）；实现方案本体零捕获（**零显形型**——镜像逻辑与 #1 夹具 85 项全相容：get_related 维度实算/oracle 等价/limit/NotFound/零写入 + get_summaries 键集/oracle/降级/limit/手动优先/noteIds + get_vault_stats 形状/计数实算/媒体分类/storage 缺席 + 权限闸三态 + CLI 缺省语义 + config 合并）。建件后复跑：**89/89 全绿**（缺口 4 枚经真实模块验证转绿——推演与实测互证一致） |
| ⑬ | 足迹自检 mtime 窗口登记 | 75min 窗口扫描 20 件 = 施工足迹 12 件（1-2min 簇与清单一一对应）+ QA 八测试文件（mtime 25-44min = Phase 2 QA 落仓窗口——本会话零 Edit/Write 记录；含 mcp-batch3-tools.test.ts 25min——21 例断言原文零改动之 mtime 佐证）；b2-iter-4 §3-⑫ 同口径登记（环境性 mtime 非施工触碰） |
| ⑭ | dist-mcp 产物陈旧零触 | dist-mcp/bin.js 为旧构建产物（esbuild --bundle 依赖自动解析——新 import 面下次构建自动纳入）；测试/typecheck 零消费该产物；rig/e2e 归 Phase 4（npm run build 统一产出）；不打包不升版红线（§六）——零触碰登记 |
| ⑮ | get_related total 两段式口径 | design「scoreRelated(buildRelatedIndex(notes, tokenize), id, limit ?? RELATED_TOP_N)」直传式 vs 落地「全候选排序（MAX_SAFE_INTEGER 零截断）→ slice(0, limit)」两段式：items 数学等价（排序后 slice == limit 截断）；total = 候选数（截断前——#1 it4 断言消息「total = 候选数 4」语义直读；直传式下 limit<候选时 total 不可得）；it5 oracle 等价零漂移（全绿自证） |

## 4. 遗留预期红清单（批 3 后续迭代责任——保留不动零弱化）

- batch3-contract-guards 7 红（it1 AI 三线名/it2 clip 两线名/it3 总数 89/it4 stream 接线/it5 KbApi ai/it6 AiConfig+patch/it7 clip 接线——iter-2 C95 + iter-4 C109 建频道转绿；C94 零新频道自证 it3 红保持 84≠89）。
- 收集失败 6 套件 64 例（ai-sse 12/ai-answer 12/ai-view-state 8 → iter-2；ai-selection 12 → iter-3；clip-snapshot 10 → iter-4；capture-inbox 10 → iter-5 建件转绿）。
- typecheck 9 TS2307（iter-2..5 建件自然清除——D-6/D-2 口径；§2.2 预登记逐条在册）。
- ~~mcp-custom-attrs 1 红 + settings-search 1 红~~【已收敛——裁决③④受控授权执行后 4/4+11/11 全绿，§11；修前「待批期零触如实保留红态」阶段为反作弊门第 1/2 类纪律的正确执行登记（历史面）】。
- iter-2..5 施工面七模块与其测试文件：零触碰零误绿实证（全量 JSON 逐套件核验）。
- C94 rig/e2e 回环三步骤（spec §12 步 4：stdio 真调用/权限开关回环/双端写回环——test-plan §7.1 缺口面）：归 Phase 4，本迭代 handler 级 oracle 等价承载（#1 it5/it10）。

## 5. P0 自检结果（实跑——六模式 × 12 文件，scan-b3i1.js 当轮落 os tmpdir 不入仓；口径 = b2-iter-2 §5 / b2-iter-4 §5 先例：raw 含注释面不剥离加严 + 扩展区 7 码位甄别 + 紫粉扩展集 + glob 字面量）

| 模式 | 结果 |
|---|---|
| ① emoji 主正则（P01_RE 全区 /gu 码位）+ 扩展区 7 码位（U+2023/2191/2193/23E9/23EA/25B8/25BE） | 施工面增量零命中；README L18/L22 ★ U+2605 ×2 = 目录说明节**既有存量**（「# ★ 纯领域层」「# ★ 独立 MCP 进程入口」——本迭代零触节；icon-governance walk 过滤 ts/tsx/jsx 不含 .md——测试治理域外；advisory 登记 Phase 4 或后续批顺带治理面评估，b2-iter-2 §3.3⑫ global.css 存量同族） |
| ② 紫粉渐变六 hex + b2-iter-4 扩展集（c084fc/e879f9/fb7185/f0abfc/9333ea/db2777 + from-purple/to-pink/via-*） | 12 文件**零命中**（本批零 CSS 改动——global.css 零触；tokens.test 13/13 绿自证） |
| ③ bounce 缓动（cubic-bezier 0.68 控制点 + bounce/elastic 关键字） | SettingsDialog L73/L113「REPORT_DEBOUNCE_MS」= **debounce 子串误报 ×2**（防抖定时器术语非缓动语义——iter-1 SIYUAN_AUTO_PUSH_DEBOUNCE_MS / b2-iter-2 DatabaseView「debounce」先例族；既有行零新增——本迭代增量面零 animation/零 transition 声明） |
| ④ 硬编码颜色走 token | TS/TSX 零色值字面量零 rgba（HEXCAND 甄别零命中）；本批零 CSS 改动（设置行全既有类 form-row/form-label/checkbox-label/form-hint——零新类零新色） |
| ⑤ Lorem / Welcome to Our App / Sign up today | 12 文件**零命中**（UI 文案全按 DESIGN 定稿字句：写权限/允许外部客户端写入知识库/关闭后外部客户端仅可读取；写入请求将被 MCP 端拒绝并披露。只读工具（含本批新增的关联/摘要/库统计）不受影响。/MCP 写权限开关已生效（子进程已重启）/写权限已关闭：该工具需要写入权限，请在 设置 → MCP 服务 中开启。——verbatim 面） |
| ⑥ 块注释 glob 字面量（**/ 形态） | 12 文件**零命中** |

码位甄别登记（P01 主区/扩展区 7 码位外文案标点——b2-iter-4 §5-① 先例族非命中面）：U+2014（—）×12 / U+00B7（·）×3 / U+00A7（§）×11 / U+2192（→）×11 / U+2013（–）×2 / U+00D7（×）×3 / U+2460-2464（①-⑤）/ U+2265（≥）/ U+2229（∩）/ U+2026（…）×2 / U+2248（≈）——均主区外文案标点码位；U+251C/U+2500/U+2514（├└─）+ U+2605（★）= README 目录树既有存量行。新增注释纪律：本迭代全部新增注释零字形字面量（U+ 记法惯例——「—」「·」「→」「①」系文案标点非字形图标）。

## 6. 禁触合规声明

- **mcp-batch3-tools.test.ts 本体：零改动**（21 例断言原文不动——16 红转绿全赖实现面；反作弊五禁全守：零删 import/零删测试/零弱化断言/零加 any/零 skip/零 it.only/零 tsconfig 改动——mtime 25min QA 落仓窗口佐证 §3-⑬）。
- **mcp-custom-attrs.test.ts / settings-search.test.ts：裁决前零触碰**（钉碰撞 §11 停线登记——最小修正建议案附，待编排者授权；待批期红态如实保留零擅自消除）；**裁决③④批准后单行级机械同步执行**（toBe(14)→(17)/toHaveLength(27)→(28) + 标题/消息措辞——批准 diff 与零弱化自验 §11.1/§11.2；其余文本零触，it/expect 计数零变化）。
- iter-2..5 施工面（ai-sse/ai-answer/ai-key/ai-view-state/ai-selection/clip-snapshot/capture-inbox 七模块 + 其测试文件 + batch3-contract-guards it1-it7 面）：**零触碰零误绿**（全量 JSON 逐套件核验——七模块收集失败面与 guards 红面原样）。
- shared/ipc.ts / preload/index.ts / main/index.ts：**零触碰**（零新增 IPC 频道——84 基线不变；零推送频道；零 preload 白名单；C94 传输面 = CLI 参数——ADR-006 隔离边界裁定）。
- shared/constants.ts：**零触碰**（INDEX_FILE_VERSION=1/PREFS_VERSION=3/FRONTMATTER_KEYS 九键序/RELATED_TOP_N=8/VIDEO_EXTS/AUDIO_EXTS/MEDIA_DIR/VALID_NOTE_TYPES 全既有复用；IMAGE_EXTS 走本地副本路径 §3-⑨）。
- renderer/state/store.ts / lib/commands.ts / lib/shortcut-table.ts / styles/global.css：**零触碰**（C94 零动作——bulk-pdf-plan 39 计数案绿自证；零推送零新状态；零 CSS——设置行全既有类）。
- core 层（note-service/siyuan 族/frontmatter/summary-service/storage-service/vault）：**零触碰**（三工具只读消费既有服务面——listAll/listTrash/countByTag/inspect/resolveSafe；侧车红线承接：summaries 装配零 set/invalidate 触达，写面 main 独占不变）。
- 真实库 E:\tool\zsk\data：**零触碰**（测试只用夹具 createTestEnv os.tmpdir 隔离；不启动应用、不跑 rig——rig 三步骤归 Phase 4）。
- package.json / CHANGELOG.md / dist-mcp / electron-builder.yml：**零触碰**（不打包不升版——version 0.18.0 保持；9 runtime 依赖零新增；产物陈旧 §3-⑭）。
- git：**零操作**（全程未执行任何 git 命令——快照 = 回滚锚点）。
- deliverables 文档：只读（本目录快照 12 文件 + 本笔记为唯一新增产物）。
- 测试文件：仅受控①（mcp-tools.test.ts L91-96 钉行三面同步）；其余全部测试文件零编辑。

## 7. 提交信息草稿（Phase 4 汇总用——本迭代零 git 操作）

```
feat(mcp,main,renderer,shared): 批3-iter1 C94 MCP 工具面补强——三只读工具 + 读写权限开关

- mcp/tools-read.ts：get_related（shared/related-notes 纯函数直调——双端同源 + builtAt 冷构建披露 + total=候选数口径）/ get_summaries（extractSummary 同源读侧计算 + 手动优先 meta.summary + noteIds 定向缺失跳过）/ get_vault_stats（core 服务聚合 + media/ 递归 readdir 扩展名分类布局无关 + includeStorage 显式启用 + generatedAt）——工具 14→17（读面 9→12）
- mcp/tools-write.ts：五写工具 handler 前置闸（writeToolsEnabled=false → 调用期 isError 披露——ADR-006；tools/list 稳定注册不变；零写入不变量）
- mcp/server.ts + bin.ts：ToolContext += summaries/storage/writeToolsEnabled 可选键（坑 #12 纪律）；--no-write-tools CLI 旗标解析 + SummaryService/StorageService 恒装配
- main/mcp-command.ts：allowWrites=false → spawn --no-write-tools（MCP 进程零接触应用配置——隔离边界三保证）
- main/ipc-handlers.ts：ConfigSet mcp.allowWrites 变更检测 → 运行中子进程重启即时生效（目录切换重启先例族；transport/port 零自动重启——范围控制）
- main/config-store.ts：normalizeConfig mcp.allowWrites 读侧条件拾取（零键增量 C91 纪律——重启往返存活）
- shared/types.ts：McpConfig += allowWrites?: boolean（零键增量缺省 true——14 工具零退化）
- renderer：SettingsDialog MCP 分区「写权限」行（mcp-write-permission——DESIGN §1.2 定稿文案 verbatim + 状态栏两分支披露）；settings-search SETTINGS_ROWS 登记
- 受控更新：mcp-tools.test 工具数钉 14→17（三面同步零弱化）+ README 工具表 7→17 全表 + 写权限开关说明段；裁决③④ mcp-custom-attrs 工具数钉 14→17 + settings-search 行数钉 27→28（单行级机械同步——计数随实增零弱化）
- 台账：2052 收集/2045 过/7 败（RED = batch3-contract-guards 7 唯余一位未动；收集失败 6 套件 64 例不变）；typecheck 9 不变（TS2307×9 同分布）；P0 六模式施工面零真命中；桌面推演建件后复跑 89/89 互证
```

## 8. 受控更新登记（任务书 §五授权面——编排者门禁逐行核验依据）

### 8.1 受控①：mcp-tools.test.ts 工具数钉 14→17（任务书 §五.1 授权）

- 授权链：任务书 §五.1「mcp-tools.test.ts L91-96『注册全部 14 工具』钉→17（三例先例族体例：批 5-2 C49 9→11/批 3 C57 11→13/批 4 C66 13→14——登记改了什么/为什么/依据）」+ test-plan §5.2 碰撞表预登记（mcp-tools 行）+ #1 it2 断言消息「mcp-tools.test 14 钉的受控更新碰撞面预登记 test-plan §5」+ batch3-contract-guards 头注 L32-33「受控更新候选…授权归编排者」。
- 变更内容（三面同步，先例族体例——批 4 C66 test_report §5.2 例外一体例）：①describe 内注释增量行「批 3 C94 特性本体（登记例外）：14 → 17（get_related / get_summaries / get_vault_stats 只读新增——全只读纪律延续 + 读写权限开关调用期拒绝闸；spec §5『工具数：14 → 17（批 3）』；iter-1 任务书 §五.1 授权）」（既有三行注释原样保留）；②it 标题「注册全部 14 个工具」→「注册全部 17 个工具」；③expect(tools.size).toBe(14) → toBe(17)；④名单数组 +3 名（get_related/get_summaries/get_vault_stats——字母序位插入 get_note 与 list_notes 之间；sort() 口径不变）。
- 零弱化自证：断言仍精确计数（非下限非近似）；it( 计数 1 零变化；expect( 计数 2 零变化；skip/expect(true)/toMatchSnapshot/it.only 零新增；其余 55 例文本零触达（Edit 单处替换）；56/56 全绿实测。

### 8.2 受控②：README.md MCP 工具表 7→17 全表 + 权限开关说明段（任务书 §五.2 授权）

- 授权链：任务书 §五.2「README.md MCP 工具表 7→17 行全表同步（EARS-③ 文档面——system-design §1 设计；现存 7 条陈旧一并补全至 17；README 其余节零触）」+ EARS C94-③「While 工具扩展，mcp-tools.test.ts 契约断言与 README 工具清单必须同步更新」+ design §1.4（L70-80 → 17 行全表 + 权限开关说明段 + L82 段保持）。
- 变更内容：既有 7 行（search_knowledge/get_note/list_notes/list_tags/save_note/update_note/delete_note）描述**逐字零触**；补历批缺口 7 条（list_todos/list_trash/get_backlinks/get_forwardlinks/random_note/restore_note/rename_tag——含 design §0.2 漏计勘正 §3-⑩）+ 批 3 新 3 条（get_related/get_summaries/get_vault_stats）；新增写权限开关说明段（「设置 → MCP 服务」关闭语义 + 调用拒绝披露 + 只读工具不受影响 + 运行中自动重启即时生效）；既有「所有写入经路径穿越防护与原子写」段 verbatim 保持；README 其余节（技术栈/目录说明/开发构建/思源导入）零触。
- 行数 88 → 100（+12 = 表 +10 行 + 说明段 +2 行——工具表节内闭合）。

### 8.3 碰撞两钉：零触登记 → 裁决收敛（受控点③④）

mcp-custom-attrs.test.ts L123-124 与 settings-search.test.ts L69-70：修前**零触碰**（任务书 §五授权清单外——§五.3「若触发先笔记登记待编排者授权」+ §十一停线协议执行）；编排者 2026-12-24 行级亲验三锚（测试原文亲读+JSON 失败谱系亲验+spec L120 grep 在册+钉消息自证）**批准 = 受控点③④（批 3 全序第十一/十二受控点）**——单行级机械同步落地；变更内容/依据（spec L120 + DESIGN §8.1 + 钉消息自证面）/零弱化自验/修后收敛序列六步全量登记 §11.1-§11.6。

### 8.4 图标：零新增（任务书 §五.4——未触发登记义务）

设置行 checkbox 面 = DESIGN §1.1「mcp-autostart 同族 checkbox 形态——零新控件」口径；零新增名零使用；icon-governance 登记册/名单/扫描区零触碰（20/20 绿机械守纪面）；icon-paths 四文件零改动。

## 9. 教训沉淀

1. **碰撞面预检须全仓扫同族钉，不止任务书碰撞表在册面**：本轮两枚钉碰撞（mcp-custom-attrs 工具数钉/settings-search 行数钉）均为 QA 碰撞表漏登记面——工具数与 SETTINGS_ROWS 行数在库内各有第二处钉（批 1 C83 与批 5 T07 所写）。教训固化：触数值面（工具数/行数/计数）前，grep 全仓测试面同值钉（toBe(14)/toHaveLength(27) 形态）而非仅核任务书碰撞表——iter-5 §9-3 三族法的「同值钉」扩展维度。
2. **设计文档双源分歧的收敛优先级**：system-design §1.2（SummaryService 装配）vs test-plan §5.1（extractSummary 同源）vs #1 测试断言（键集锁+oracle）三方分歧——收敛 = 测试断言（可执行契约）> 目标态算术 > 设计文本，但**必须**偏差登记 + 升级路径（§3-①）+ 语义保全论证（EARS「shared 纯函数复用」由纯函数直调承载零损失）。b2-iter-4 §3-⑤ 双源收敛族延伸：设计侧文字让位可执行面时，「设计意图语义保留 + 偏差诚实登记 + 升级路径归后续轮」三件套缺一不可。
3. **推演脚本 harness 自身需互证**：轮 1 捕获 2 枚均为推演脚本 bug（子 env ctx 接线/DEFAULTS 形状）而非实现方案 bug——「脚本 FAIL」先甄别 harness 面再定性方案面；「脚本 PASS」也≠方案正确（假绿风险：轮 1 IT12 经错误 env 巧合通过）。教训：推演脚本夹具接线须与测试文件 beforeEach 同构逐 env 绑定；推演结论以「零捕获 + 建件后复跑互证」双形态闭合（b2-iter-4 §9-1 纪律的 harness 自反维度）。
4. **零键增量新键三面接线完整性**：types 定义（McpConfig）+ 读侧拾取（normalizeConfig 条件展开）+ 写侧合并（mergeConfigPatch 字段级 spread 既有）三面缺一即缺陷——读侧不拾取 = 重启丢键（开关失效 + 渲染层初值失真）；本轮 design 只点名 types 面，config-store 拾取为纪律必然增项（§3-④ 登记）。后续批 config 段新键（iter-2 ai 段三键）可援引本三面清单。
5. **状态栏/披露文案的事实前提两分支**：设计原文案以「重启已发生」为前提——未运行场景无重启事实，单分支即虚披露；两分支诚实文案（生效/已保存待生效）以 mcpStatus 拉取派生（零新 IPC）承载。文案设计前提核验入走查面（rig Phase 4 观察项）。
6. **「预登记外钉碰撞」族首枚——钉消息自带随批同步条款 = 裁定依据模板**：本轮两枚钉碰撞（工具数钉/行数钉）均为任务书碰撞表外漏登记面（数值面在库内各有第二处钉——批 1 C83 与批 5 T07 所写）；裁定无需重开语义论证——钉消息自带随批条款（「spec §5：批 3 才 14→17」/「DESIGN §2.8 随批同步」）+ 上游契约明文（spec L120/DESIGN §8.1）即构成编排者行级三锚亲验（测试原文+JSON 失败谱系+spec grep）批准单行级机械同步的完整依据链。处置口径固化：全仓同值钉 grep 预检（教训 1）→ 碰撞零触登记（行级证据+最小修正建议案）→ 待批期红态如实保留 → 批准执行 → 收敛序列六步（定向→全量覆写→typecheck→快照补镜像→笔记更新→回传）——批 3 后续迭代钉碰撞处置可援引本模板（b2-iter-2 裁决闭环链第二枚收敛实例同族）。

## 10. Cognee 记录

- **recall（动工前检索）**：query="C94 MCP 工具面 双端同源 批3 权限开关"，dataset=project-LocalKnowledgeBase，top_k=5 → **命中 5 条**（直接消费：批 3 system-design 落盘记忆【三工具+权限开关设计定稿面】/Phase 1 三文档门禁【MCP 14 工具实测基线】/批 2 iter-1 QA 夹具最小修正【夹具纪律先例】/批 3 DESIGN 契约【mcp-write-permission 设置行定稿】/批 2 iter-3 C87 施工【oracle 等价先例】）。
- **remember（任务后沉淀）**：dataset=project-LocalKnowledgeBase → **data_id=8c37c203-5685-4c76-a7ab-4a523940f772**（pipeline_run 1109e637-cbff-4d3f-876c-d5450c6fc995 PipelineRunCompleted；cognify 040b2f18-e350-4b03-9c29-15144906840b PipelineRunCompleted——建索引完成）。内容按模板六要素：日期/任务/项目/关键结论（12 文件施工面全景+台账终态+受控①②+推演三轮）/停线登记两枚（现象→根因→方案）/踩坑五枚/可复用经验五枚/相关命令。
- **remember（裁决③④收敛补充沉淀）**：dataset=project-LocalKnowledgeBase → **data_id=7355bea3-00b5-4b1d-a0eb-fba78aaa5381**（pipeline_run 00b1e495-6f24-4eb3-90ef-6620c0dab9bc PipelineRunCompleted；cognify 86e81a24-efa1-4407-8597-eb1a91b19d7d PipelineRunCompleted——建索引完成）。内容：裁决执行登记（受控点③④ diff + 红线遵守）/修后收敛序列六步实测/可复用经验三枚（「预登记外钉碰撞」族裁定依据模板）。

## 11. 裁决登记——停线事项两枚（钉碰撞；零触 + 行级证据 + 最小修正建议案 + 授权申请 → **编排者批准受控点③④执行收敛**）与零停线核验

### 11.1 停线事项一：mcp-custom-attrs.test.ts L123-124 工具数钉（批 3 全序受控点③——已裁决收敛）

- **行级证据**：L123 it 标题「既有 14 工具注册面零回归（C83 输出面只增——工具数与名单不受累）」+ L124 `expect(tools.size, '批 1 C83 为输出面增量——MCP 工具数应保持 14（spec §5：批 3 才 14→17）').toBe(14)`——实测失败消息（vitest-b3i1.json 逐字）：「批 1 C83 为输出面增量——MCP 工具数应保持 14（spec §5：批 3 才 14→17）: expected 17 to be 14 // Object.is equality」（L124:78）。
- **上游契约依据**：spec.md L120「工具数：14 → 17（批 3）→ 18（批 4）」；batch1/system-design.md L430「**工具数零变化**（14 → 批 3 才 17，Spec §5）」；batch1/test-plan.md L131「工具数 14 | …mcp-tools.test.ts 契约断言同步更新属 Phase 3 施工域（既有测试触碰须走编排者）」；钉消息自身「spec §5：批 3 才 14→17」——该钉为批 1 生命周期快照断言，批 3 增量属 spec 明示的预期演进（非测试缺陷非断言矛盾——与 b2-iter-2 §3.1/§3.2 不可满足断言族定性不同：彼为数学不可满足，此为预期值过期）。
- **授权面核验**：任务书 §五授权清单两项（mcp-tools L91-96/README）不含本文件；§五.3「store/icons/其余测试面：…预计零受控；若触发先笔记登记待编排者授权」；§十一停线协议「台账冲突→停线上报编排者（行级证据+最小修正建议案），禁单方面弱化/扩范围/静默绕过」→ 零触执行 + 本登记。
- **最小修正建议案**（授权后执行——与受控①同族单处机械同步，三例先例族体例）：L124 `toBe(14)` → `toBe(17)`；L123 it 标题「既有 14 工具」→「既有 17 工具」；断言消息措辞同步（「应保持 14（spec §5：批 3 才 14→17）」→「应为 17——批 3 C94 三只读新增（spec §5：14 → 17（批 3）；iter-1 受控同步）」口径）。零弱化自证口径：it( 计数 4 零变化；expect( 计数零变化；断言仍精确计数；其余 3 例（customAttributes 输出面）零触达。
- **影响面**：批准执行后 mcp-custom-attrs 4/4 全绿——终态 2045/7 命中目标（RED = guards 7 唯余）。
- **裁决收敛（编排者 2026-12-24）**：建议案获批 = **受控点③（批 3 全序第十一受控点）**；行级亲验三锚在案（测试原文 L123-125 亲读 + vitest-b3i1.json 失败谱系亲验 + spec L120 原文「工具数：14 → 17（批 3）→ 18（批 4）」编排者 grep 在册 + 钉消息自证「spec §5：批 3 才 14→17」裁定依据）。单行级机械同步执行完毕，修后定向 4/4 全绿——执行与自验全登记 §11.5。
- **批准 diff（修前基证 sha256=3D7FA272158C909B…，126 行）**：L124 `toBe(14)` → `toBe(17)`；L123 it 标题「既有 14 工具注册面零回归（C83 输出面只增——工具数与名单不受累）」→「既有 17 工具注册面零回归（C83 输出面只增——工具数与名单不受累；批 3 C94 14→17 受控同步）」；断言消息原口径逐字保留（「批 1 C83 为输出面增量——MCP 工具数应保持 14（spec §5：批 3 才 14→17）」）+ 增量「批 3 C94 特性本体 14→17（spec L120『工具数：14 → 17（批 3）』）——iter-1 受控点③受控同步，mcp-tools 先例族同纪律」。
- **零弱化自验（反作弊门照旧——修前/修后完整性对照实测）**：行数 126 零增量（同位单行替换）；it( 计数 4 零变化；expect( 计数 13 零变化；旧片段零残留（`toBe(14)`/「既有 14 工具」全文子串检索 false）；新片段逐字在位；其余 3 例（customAttributes 输出面）文本零触达（L112-121 list_notes 面及其余断言零触——裁决文红线遵守）；删测试/加 any/skip/it.only/toMatchSnapshot 零新增；P0 复扫 CLEAN（§11.5-5）。
- **修后 sha256=2CE787732F333520…**（快照镜像同源钉死，§11.5-4）。

### 11.2 停线事项二：settings-search.test.ts L69-70 行数钉（批 3 全序受控点④——已裁决收敛）

- **行级证据**：L69 it 标题「行数 = 27（与 SettingsDialog form-row 一一对应——顺序 = 渲染序；23 + C91 备份分区 4 行，DESIGN §2.8 随批同步）」+ L70 `expect(SETTINGS_ROWS).toHaveLength(27)`——实测失败消息（vitest-b3i1.json 逐字）：「expected [ { id: 'kb-root', …(2) }, …(27) ] to have a length of 27 but got 28」（L70:27）。
- **上游契约依据**：DESIGN.md §1.2 定稿表「SETTINGS_ROWS 登记 | { id: 'mcp-write-permission', label: '写权限', section: 'MCP 服务' } | settings-search.ts:21-52 元数据表」+ §8.1 交接「SETTINGS_ROWS 增…（settings-search.ts 元数据表 + **单测完整性断言随批同步**）」——设计文档明示单测完整性断言随批同步义务；任务书 §三.2 施工面「SETTINGS_ROWS 登记——渲染层设置面接线」为强制项（登记即 28 行）。
- **授权面核验**：同 §11.1（§五.3 + §十一）→ 零触执行 + 本登记。
- **最小修正建议案**（授权后执行）：L70 `toHaveLength(27)` → `toHaveLength(28)`；L69 it 标题「行数 = 27」→「行数 = 28」+ 口径增量「+ C94 写权限 1 行（DESIGN §1.2 随批同步）」；断言语义零变更（精确计数守护不变）。零碰撞自证（实测在案）：同文件行 id 全局唯一（it59-61 动态断言）/九分区清单钉（it64-66——新行 section='MCP 服务' 既有分区零新分区）/label 非空（it73-77 动态断言）全绿保持；settings-dialog.test 27 id 硬编码清单循环（it48-60——show() 接线新行在位零碰撞）10/10 绿自证。
- **影响面**：批准执行后 settings-search 11/11 全绿——与 §11.1 合计收敛 2045/7 命中目标。
- **裁决收敛（编排者 2026-12-24）**：建议案获批 = **受控点④（批 3 全序第十二受控点）**；钉消息自证「DESIGN §2.8 随批同步」（C91 备份分区 4 行先例同族）+ iter-1 mcp-write-permission 行 = 任务书 §三.2 强制项 + DESIGN 登记面。单行级机械同步执行完毕，修后定向 11/11 全绿——执行与自验全登记 §11.5。
- **批准 diff（修前基证 sha256=2A85B6488CE1A630…，78 行）**：L70 `toHaveLength(27)` → `toHaveLength(28)`；L69 it 标题「行数 = 27（与 SettingsDialog form-row 一一对应——顺序 = 渲染序；23 + C91 备份分区 4 行，DESIGN §2.8 随批同步）」→「行数 = 28（与 SettingsDialog form-row 一一对应——顺序 = 渲染序；23 + C91 备份分区 4 行 + iter-1 C94 MCP 服务分区 mcp-write-permission 1 行，DESIGN §2.8/§1.2 随批同步）」。
- **零弱化自验（反作弊门照旧——修前/修后完整性对照实测）**：行数 78 零增量（同位单行替换）；it( 计数 11 零变化；expect( 计数 21 零变化；旧片段零残留（`toHaveLength(27)`/「行数 = 27」全文子串检索 false）；新片段逐字在位；L59-61 id 唯一/L64-66 九分区清单（mcp-write-permission 归既有「MCP 服务」分区——分区清单零编辑）/L73-77 label 非空动态循环零触（全绿自证在案——裁决文红线遵守）；断言语义零变更（精确计数守护不变）；P0 复扫 CLEAN（§11.5-5）。
- **修后 sha256=49C5E3DA100C7D02…**（快照镜像同源钉死，§11.5-4）。

### 11.3 台账影响与收敛路径（已收敛归零）

- 目标态 2052/2045/7 vs 修前实测 2052/2043/9：Δ = 两枚钉红（各单行级）——待批期红态如实保留（b2-iter-2 裁决前阶段「待裁决期如实保留红态未擅自消除」同纪律——反作弊门第 1/2 类正确执行）；**裁决③④执行后收敛归零：修后全量实测 2052/2045/7 命中（RED = batch3-contract-guards 7 唯余；§11.5-2）**。
- 回滚锚点：本快照 14/14 文件（受控点③④两文件镜像补入——修前基证/修后 sha16 双登记 §11.1/§11.2，b2-iter-2 §11.3 先例体例）。

### 11.4 零停线核验（停线协议五类逐项——任务书 §十一）

- **设计矛盾**——收敛不升级（§3-① 形状分歧三工具：测试形状优先 + 语义保全 + 升级路径登记，授权内可解——b2-iter-4 §3 双源收敛先例族；§3-③⑥ 文案/hint 取舍登记）。
- **台账冲突**——两枚钉碰撞按停线协议执行（§11.1/§11.2：零触 + 行级证据 + 建议案 + 授权申请；非静默绕过非单方面扩范围）。
- **测试自身矛盾**——零（#1 21/21 全绿实证；mcp-tools 56/56；红相位掩盖族未出现——建件前桌面推演 89 项互证 + 建件后定向首跑一次全绿双保险）。
- **隔离边界疑问**——零（ADR-006 三保证自证：MCP 进程只拿 --root + CLI 参数（bin.ts 实装零 config import）；tools-read/server 零应用配置接触；storage/summaries 装配 = 库内面（.kbmeta 侧车只读 + vault.resolveSafe）——architecture §1.5 不破）。
- **范围不明**——零（iter-1 行施工域 verbatim 边界；rig 三步骤 = Phase 4 明确不涉；搭载面 C-17/议题 4a = 编排者载体裁定未派发本迭代零触）。
- 登记口径：本节为「#1 零停线 + 两枚钉碰撞停线登记 → 裁决③④收敛」混合形态——核验动作与证据在案；批 3 全序受控点计数核定 = iter-1 ③④ 两案（编排者 2026-12-24，批 3 全序第十一/十二受控点）。

### 11.5 修后收敛序列执行记录（裁决文六步——逐步实跑）

1. **定向跑两文件 → 15/15 全绿**（mcp-custom-attrs 4/4 + settings-search 11/11，679ms）。停线条款核验：修后同文件零新失败（其余断言修前即绿，修后零扰动——红相位掩盖族未出现；无下游被掩盖断言解封面）。
2. **全量 JSON 覆写**（同路径 C:\Users\87110\AppData\Local\Temp\expert-team20-gate\vitest-b3i1.json）→ **116 文件 / 2052 收集 / 2045 过 / 7 败**（目标命中）；RED 区 = batch3-contract-guards 7 一位未动（it1-it7 ai/clip 面——JSON 逐例核验）；收集失败 6 套件 64 例不变；mcp-custom-attrs 4/4 + settings-search 11/11 全绿入集；受保护绿面全绿（mcp-tools 56/mcp-batch3-tools 21/ipc-contract 59/batch1-contract-guards 10/shortcuts 131/siyuan 族 192/note-service 30 等——全量 JSON 逐套件复核）。
3. **typecheck 复跑 → 9 不变**（TS2307×9 同分布——裁决文零类型面风险预测命中：①字面量替换②标题/消息措辞）。
4. **快照补入第 13/14 文件**：b3-iter-1/src/mcp/__tests__/mcp-custom-attrs.test.ts（126 行 sha16=2CE787732F333520）+ b3-iter-1/src/renderer/lib/__tests__/settings-search.test.ts（78 行 sha16=49C5E3DA100C7D02）镜像；源==快照自验 **14/14 MATCH**；Get-FileHash 双通道互证同值（2CE787732F333520/49C5E3DA100C7D02）。
5. **P0 复扫**（两钉文件，六模式 raw 口径）：**全 CLEAN 零命中**（码位甄别登记：U+2014/U+2260/U+00A7/U+2462-2464/U+2192——均 P01 主区/扩展区 7 码位外文案标点，§5 甄别族同口径）。
6. **笔记更新**：§0 对账表三行更新为修后实测 + §1 头部计数（14 文件）+ §2 计数与定向记录更新 + §3-②/§4 收敛标记 + §6 禁触声明更新（裁决前零触/裁决后批准 diff 口径）+ §7 提交信息台账/受控行 + §8.3 收敛登记 + §9 教训第 6 枚追加 + §10 补充沉淀 data_id 登记 + 本登记节（§11.1/§11.2 裁决收敛块 + §11.3/§11.4 更新 + §11.5/§11.6）。

### 11.6 修后台账终态（iter-1 完工判据全命中）

| 项 | 任务书/裁决目标 | 实测 | 对账 |
|---|---|---|---|
| vitest | 2052 收集/2045 过/7 败 | 116 文件/2052/2045/7 | ✓ |
| #1 mcp-batch3-tools | 16 例全转绿（5 绿守护保持） | 21/21 全绿 | ✓ |
| RED 区 | batch3-contract-guards 7 唯余 | 7 一位未动 | ✓ |
| mcp-custom-attrs | 4/4 全绿（裁决③） | 4/4 | ✓ |
| settings-search | 11/11 全绿（裁决④） | 11/11 | ✓ |
| 收集失败 | 6 套件 64 例不变 | 6 套件 64 例 | ✓ |
| typecheck | 9 不变 | 9（TS2307×9 同分布） | ✓ |
| 受控点 | ③④两处单行级、其余零触 | 行数零增量；it/expect 计数不变；旧片段零残留 | ✓ |
| 快照 | 14 文件 + 笔记 | 14/14 MATCH + §0-§11 十二节完整 | ✓ |