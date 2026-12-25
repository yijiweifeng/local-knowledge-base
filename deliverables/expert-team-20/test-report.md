# 批 1（v0.17.0）QA 测试报告 — expert-team-20

- 报告代理：QA「严过关」（测试角色 ≠ 代码角色；角色文件 mvp-dev-expert-team/references/roles/qa.md 为行为准则）
- 日期：2026-12-23 ｜ 仓库：`E:\workspace\商城\knowledge-base` ｜ 批次：Phase 4 批 1 收官（施工 5/5：C110 图标体系 / C91 定时备份 / C83 属性编辑器 / C88 智能相关 / C92 摘录摘要）
- 数据口径：**一切计数以本报告当轮实跑为准**（spec §11 坑 #9 纪律）——`npm test` + `npm run typecheck` 全量复跑 + vitest JSON reporter（`--reporter=json --outputFile` 落 os.tmpdir 后 node 解析，脚本不入仓）双通道取数，非记忆值、非采信编排者转述
- 环境口径：Windows cmd.exe + `set "PATH=C:\Users\87110\.zcode\devshim;%PATH%"`；vitest ^2.1.9；行数/哈希核验一律 UTF8/SHA256
- 约束兑现：仓库源码零改动（只读 + 跑测试 + 本报告落盘）；git 零操作；package.json 零改动（版本 0.17.0 系打包代理并行升版所致，非本报告域）
- P0 纪律：本报告字形一律 U+ 码位记法（如待办框 U+2611/U+2610、置顶行标 U+2605），零 emoji

---

## 1. 全量复跑验证（当轮亲测）

### 1.1 `npm test`（vitest run，2026-12-23 当轮实跑）

| 项 | 编排者预期 | 本报告实测 | 对账 |
|---|---|---|---|
| 测试文件 | 102 | **102 passed (102)** | 中 |
| 用例总数 | 1946 | **1946** | 中 |
| 通过 | 1946 | **1946 passed (1946)** | 中 |
| 失败 | 0 | **0** | 中 |
| 收集失败套件 | 0 | **0** | 中 |
| pending / todo / skip | — | **0 / 0 / 0**（JSON：numPendingTests=0、numTodoTests=0、逐文件 skipped=0） | 中 |
| 耗时 | — | 11.05s（JSON reporter 复跑另证 success=true） | — |

### 1.2 `npm run typecheck`（tsc --noEmit -p tsconfig.json）

**0 错误，干净退出（exit 0，零输出）**——全仓首次全绿点复核成立（基线期红相位台账 17 错误 → 逐迭代清除 → 终态 0，链见 §2）。

### 1.3 复跑噪声说明（非红）

stderr 出现 3 段错误日志（bulk-manager「终态后单任务占用释放」/ note-service「索引回调失败不回滚」/ history-service「钩子异常不断主写路径」）——均为**故意触发错误路径的用例之预期日志**（用例本体全绿），非失败噪声。

### 1.4 结论

实测与编排者收官门禁亲测数据**逐项吻合**（1946/1946/0/0 + typecheck 0）→ 按任务书继续执行，无停手事项。

---

## 2. 台账守恒表（基线 → 红相位 → 逐迭代 → 收官全链）

### 2.1 全链台账

| 阶段 | 测试文件 | 用例总数 | 通过 | 失败（红余量） | 收集失败 | typecheck | 事件 |
|---|---|---|---|---|---|---|---|
| 基线（新增测试前） | 93 全绿 | 1798 | 1798 | 0 | 0 | —（红相位前未登记） | test-plan §1 实跑 9.91s |
| 红相位（QA 先写后） | 102 | 1864 | 1817 | 47（预期红） | 4 套件 82 例 | 17（全在 5 个批 1 QA 测试文件，TS2307/TS2305 族） | 新增 148 = 66 已收集（19 绿守护 + 47 红）+ 82 收集失败侧 |
| iter-1（C110） | 102 | 1864 | 1830 | 34 | 82 例（4 套件） | 17（零新增） | 13 红转绿（icon-governance 13） |
| iter-2（C91） | 102 | 1888 | 1864 | 24 | 58 例（3 套件） | 15 | 10 红转绿（backup-schedule-config）+ 24 收集失败转绿（backup-scheduler 入集）；vitest.config.ts 授权基础设施修正 |
| iter-3（C83） | 102 | 1888 | 1884 | 4 | 58 例（3 套件） | 14 | 16+2 红转绿（frontmatter-custom 16 实现 + mcp-custom-attrs 2）；另 QA 夹具矛盾 2 例经编排者亲验授权键名替换闭环（§5 事件一） |
| iter-4（C88） | 102 | 1908 | 1908 | 0 | 38 例（2 套件） | 8 | 20 收集失败转绿（related-notes 入集）+ 4 红转绿（contract-guards，零编辑经实现） |
| iter-5（C92 收官） | 102 | 1946 | 1946 | 0 | 0 | 1 → 0 | 38 收集失败转绿（summary 24 + summary-service 14）；typecheck 8→7 自然清除→1（TS6133）→0（选项 A 授权一行标注，§5 事件二） |
| **本报告复跑（终态独立复核）** | **102** | **1946** | **1946** | **0** | **0** | **0** | 全链闭合 |

### 2.2 守恒等式逐条核验（本报告独立实算）

| 守恒面 | 等式 | 核验 |
|---|---|---|
| 文件数 | 93 基线 + 9 新增 = 102；src 全盘点 `dir /s /b src\*.test.ts` 实测 **102** | 闭合 |
| 用例总数 | 1798 + 148 = 1946；148 = 66 已收集 + 82 收集失败侧；66 = 19 绿守护 + 47 红 | 闭合 |
| 红相位总数 | 1817 + 47 = 1864；1817 = 1798 + 19 | 闭合 |
| 待转绿总量 | 47 红 + 82 收集失败 = 129 = 13（iter-1）+ 34（iter-2：10 红 + 24 收集）+ 18（iter-3：16+2）+ 2（iter-3 QA 夹具修正）+ 24（iter-4：20 收集 + 4 红）+ 38（iter-5） | 闭合 |
| 47 红分解 | 13（icon-governance，iter-1）+ 10（backup-schedule-config，iter-2）+ 16（frontmatter-custom 实现，iter-3）+ 2（mcp-custom-attrs，iter-3）+ 4（contract-guards，iter-4）+ 2（frontmatter-custom QA 夹具矛盾，iter-3 授权修正） | 闭合 |
| 82 收集失败分解 | 24（backup-scheduler，iter-2）+ 20（related-notes，iter-4）+ 38（summary 24 + summary-service 14，iter-5） | 闭合 |
| 逐迭代用例总数 | 1864 → 1864 → 1888（+24 入集）→ 1888 → 1908（+20 入集）→ 1946（+38 入集） | 闭合 |
| typecheck 链 | 17 → 17 → 15（backup-scheduler 2 清）→ 14（frontmatter-custom 1 清）→ 8（related-notes 6 清：5 自然 + 1 授权标注）→ 1（7 自然清 + TS6133 残留）→ 0（授权一行标注） | 闭合 |
| 终态 | 0 失败 / 0 收集失败 / 0 pending / 0 todo；typecheck 0 | 与实测吻合 |

### 2.3 受保护基线零弱化（spec §9 批次级纪律）

contract-guards 三重守护（10 文件存在性 / describe 锚点存活 / it( 计数钉死）3 例全绿 + 本报告 §3 独立正则复算逐文件 MATCH（行首锚定 `/^\s*it\(/gm` 口径）——受保护面 298 例（note 30 + bulk 31 + siyuan 族 192 + history 24 + draft-guard 8 + tokens 13）零删改零弱化。

---

## 3. 逐套件结果表（JSON reporter 实测取数）

### 3.1 批 1 九新增测试文件（148 例全绿）

| # | 文件 | 特性 | 用例数（实测=登记） | 通过 | it( 锚定计数 | expect( 计数 |
|---|---|---|---|---|---|---|
| 1 | src/renderer/components/__tests__/icon-governance.test.ts | C110 | 19 | 19 | 19 | 58 |
| 2 | src/main/__tests__/backup-schedule-config.test.ts | C91 | 13 | 13 | 13 | 34 |
| 3 | src/main/__tests__/backup-scheduler.test.ts | C91 | 24 | 24 | 24 | 48 |
| 4 | src/core/__tests__/frontmatter-custom.test.ts | C83 | 20 | 20 | 20 | 53 |
| 5 | src/mcp/__tests__/mcp-custom-attrs.test.ts | C83 | 4 | 4 | 4 | 13 |
| 6 | src/shared/__tests__/related-notes.test.ts | C88 | 20 | 20 | 20 | 63 |
| 7 | src/shared/__tests__/summary.test.ts | C92 | 24 | 24 | 24 | 57 |
| 8 | src/core/__tests__/summary-service.test.ts | C92 | 14 | 14 | 14 | 38 |
| 9 | src/shared/__tests__/batch1-contract-guards.test.ts | 批次级 | 10 | 10 | 10 | 19 |
| | **合计** | | **148** | **148** | **148** | **383** |

九文件计数与 test-plan §3 登记逐一相符（19/13/24/20/4/20/24/14/10）；it( 行首锚定计数与 vitest 收集计数双口径一致。

### 3.2 受保护基线逐文件（实测绿）

| 受保护文件 | 基线计数 | 实测计数 | 对账 |
|---|---|---|---|
| core/__tests__/note-service.test.ts | 30 | 30 | MATCH |
| core/bulk/__tests__/bulk-service.test.ts | 31 | 31 | MATCH |
| core/siyuan/__tests__/siyuan-client.test.ts | 23 | 23 | MATCH |
| core/siyuan/__tests__/siyuan-convert.test.ts | 43 | 43 | MATCH |
| core/siyuan/__tests__/siyuan-sync-engine.test.ts | 48 | 48 | MATCH |
| core/siyuan/__tests__/siyuan-sync-planner.test.ts | 67 | 67 | MATCH |
| core/siyuan/__tests__/siyuan-sync-store.test.ts | 11 | 11 | MATCH |
| siyuan 族合计 | 192 | 192（23+43+48+67+11） | MATCH |
| core/__tests__/history-service.test.ts | 24 | 24 | MATCH |
| renderer/lib/__tests__/draft-guard.test.ts | 8 | 8 | MATCH |
| renderer/styles/__tests__/tokens.test.ts | 13 | 13 | MATCH |

### 3.3 邻接回归面抽证（零回归证据，实测绿）

| 文件 | 计数 | 回归意义 |
|---|---|---|
| shared/ipc-contract.test.ts | 59 | 新频道 note:related 经 Object.entries(IPC) 通用断言自动入网（preload 引用/命名正则/值唯一性/handler 注册） |
| renderer/lib/shortcuts.test.ts | 131 | Esc 序表 relatedPanel 插位后层序/overlay.close label/命令表零漂移 |
| mcp/mcp-tools.test.ts | 56 | MCP 14 工具注册面零回归（C83 输出面只增） |
| core/frontmatter.test.ts | 16 | 固定键段序列化与现行口径字节一致（C83 键序分区固定段零改动同构） |
| main/config-store.test.ts | 73 | ConfigStore 四纪律（C91 backup 段接线未伤既有段） |
| renderer/lib/settings-search.test.ts / components/settings-dialog.test.ts | 11 / 10 | 备份分区行受控同步后（23→27 行/ids +4/分隔线 6→7）全绿 |
| renderer/lib/bulk-pdf-plan.test.ts | 7 | 命令面板动作计数 34→35→36 受控同步后全绿（§6-8 惯例） |

---

## 4. Spec §9 EARS 覆盖对照（条款 → 测试用例映射）

锚点口径：describe/it 行号为当轮测试文件实测行号（node UTF8 提取）；「覆盖」= 有自动化用例钉死且实测绿；「缺口」= 无自动化映射（归属披露见 §7）。

### 4.1 批次级通用 EARS（spec §9 行 179-183）

| 条款 | 映射用例（锚点） | 状态 |
|---|---|---|
| typecheck + npm test 全量通过；受保护基线零弱化；测试计数以当轮实跑为准 | batch1-contract-guards D L48（it L49 存在性 / L55 锚点存活 / L64 计数钉死）+ 本报告 §1/§2/§3 独立复跑 | 覆盖 |
| UI 渲染字符串 P0-1 正则零命中（D3 注释豁免） | icon-governance D L361（it L362 全 renderer 扫描扣豁免登记册 / L377 豁免登记册反作弊纪律）+ D L323 词法剥离自检 ×3（it L324/L338/L351） | 覆盖 |
| 图标一律 Icon 组件（结构断言） | icon-governance it L504（禁裸内联 svg 全库）/ L514（EmptyState 单轨）/ D L410 组件契约 | 覆盖 |
| 960px 最窄窗口无竖排/溢出/遮挡（rig 双档截图 1024×600 与 1280×720） | 无自动化映射（无 jsdom，渲染层源码级结构断言惯例） | 缺口 → rig 执行面（test-plan §7 行 1 在册；另一代理进行中） |
| 新面板键盘全路径（入口/Tab+方向键/高亮/Esc 焦点回还） | 源码级：shortcut-table 插位经 shortcuts 131 绿 + contract-guards it L148（note.related 动作登记）；交互实测无自动化映射 | 部分覆盖，交互面 → rig 手工面（test-plan §7 行 2 在册） |
| AI 端点未配置引导态（批 3 起） | 不适用批 1 | — |

### 4.2 C110 图标体系统一（spec §9 行 187）

| EARS 条款 | 映射用例（icon-governance.test.ts 锚点） | 状态 |
|---|---|---|
| ①Icon 组件唯一出口（禁裸内联 svg/字符图标） | D L410：it L411 导出面 / L422 常量表在位 / L429 17 图标名 / L437 ASCII+attribution / L497 ≤300 行 / L504 禁裸 svg / L514 EmptyState 单轨 | 覆盖 |
| ①治理名单 20 站点清零（grep 断言） | D L384：it L385 现状码位清零（动作行 8+空态 11+置顶行标 U+2605）/ L399 终表完整性自证（8+11+1=20 防漂移） | 覆盖 |
| 装饰图标 aria-hidden / 纯图标按钮 title+aria-label 双全 | it L465（a11y 双模全链） | 覆盖 |
| 暗色 currentColor 自动适配零额外色值 | it L476（ADR-002 描边纪律）/ L487（零 #hex/rgb 字面量） | 覆盖 |
| 尺寸三档 token（spec §8 必增） | D L523 it L524（--icon-size-sm/md/lg 16/20/24px 分区内定义）+ it L456（禁裸 px） | 覆盖 |

### 4.3 C91 定时备份（spec §9 行 188）

| EARS 条款 | 映射用例（锚点） | 状态 |
|---|---|---|
| ①计划时刻自动备份（C06 格式复用 + manifest 可校验 + 状态栏披露） | backup-scheduler D L218（it L219/L227/L237/L253 截止时刻制 + L268 start 载荷 dir）；D L376 it L440（「自动备份」前缀）；D L426 单文件失败终态；状态栏披露端点 = App/backup-status（rig 面，§7 在册） | 覆盖（数据面）；渲染呈现 → rig |
| ②并发单任务锁互斥披露 | backup-scheduler D L311（it L312 门1 手动 / L329 门2 批量 / L338+L347 门3 编辑 <60s 双面 / 同周期去重 / 恢复执行）+ D L501（it L502 ConflictError / L515 ValidationError 忙竞态双保险） | 覆盖 |
| ③错误分类披露 + 下次计划重试不静默 | backup-scheduler D L376（it L377 ENOSPC 同周期不重试+跨日 / L397 EPERM/EACCES/ENOTDIR / L413 NotFoundError 透传 / L426 部分失败计数） | 覆盖 |
| ④保留策略滚动淘汰超 N 代（N≥1 校验） | backup-scheduler D L448（it L449 retention=2 真实目录淘汰 / L463 manifest 身份闸 / L476 缺省零淘汰 / L487 非名单目录零触碰）+ backup-schedule-config it L131（0/-1/1.5/100/'3'/null 值域） | 覆盖 |
| 配置面（§2.1 Schema 终稿 + C-6 目录锁定） | backup-schedule-config D L88（9 例：零键增量/四键/enabled 严格布尔/frequency 值域/dir trim/段空省略/磁盘往返/未知子键保留）+ D L185（mergeConfigPatch ×3）+ D L206（validateBackupPatch 接线守护） | 覆盖 |
| dir 安全复核 | backup-scheduler it L355（目录在 kbRoot 内拒绝+披露）/ L367（相对路径拒绝） | 覆盖 |

### 4.4 C83 属性编辑器（spec §9 行 189）

| EARS 条款 | 映射用例（锚点） | 状态 |
|---|---|---|
| ①扩展白名单写入 + 键序稳定（codec diff 纪律）+ 检索/思源兼容经 OQ7 | frontmatter-custom D L78（it L79 键序分区 / L98 标量形态 / L107 往返幂等 / L117 插入序字节全等 / L126 空 custom 零输出 / L139 无 custom 零回归守护）+ D L231 宽读（L242/L254）+ D L263 写路径（L272/L288/L306）+ D L360 检索边界（L369 零命中）+ contract-guards it L82（INDEX_FILE_VERSION=1）；思源指纹直接断言 = 受保护 siyuan 192 间接守护（test-plan §7 行 7 在册） | 覆盖 |
| ②非法值 VALIDATION 信封 + 不得写入半态 | frontmatter-custom D L155（it L161 键名 ×10 / L182 合法边界 ×3 / L188 string 500/501+控制字符 / L195 number 有限性 1e15+NaN/Infinity / L207 ≤20 键 / L216 undefined·{} 宽容 / L221 buildMeta 同闸）+ it L331（磁盘字节不变——不写半态） | 覆盖 |
| ③无自定义属性时属性面板呈 EmptyState 引导 | **无自动化映射**（test-plan §4 仅列 ①②④、§6 自检口径声明「C83-①②④」；实现已落地 NoteAttributesSection.tsx 真空态 EmptyState sliders-horizontal lg） | **缺口（本报告独立核验新发现）** → 归 rig 视觉走查面（iter-3 §3-11 属性分区截图走查在册但未按条款单列）；建议编排者台账补登（§6-9/§7） |
| ④MCP get_note/list_notes 只读输出含自定义属性 | mcp-custom-attrs D L87（it L88 键值齐全标量保真 / L99 缺省不带+既有输出面前置 / L109 toSummary 同键 / L123 工具数 14 零回归） | 覆盖 |

### 4.5 C88 智能相关笔记（spec §9 行 190）

| EARS 条款 | 映射用例（related-notes.test.ts 锚点，另注者除外） | 状态 |
|---|---|---|
| ①top-N 相关 + 可解释理由（三维标注）+ 空态文案 | D L125 权重表 ×3/×2/×1 逐格（it L126/L142/L155/L164/L176/L186/L202/L212——单维精确分数 6/2/3/5/7 + 强度三档）+ D L271（it L290 空库/仅自身/目标缺失空数组）+ D L226 it L247（RELATED_TOP_N=8 缺省 + limit 覆盖）；理由 detail 中文可读在 it L186（三维理由齐备） | 覆盖 |
| ②增量更新不入全量热点路径 | 数据面前提 D L302（it L303 深冻结不抛错+两次深相等 / L316 模块纪律零 electron/core/node/DOM）；增量服务面 core/related-notes-service.ts 属任务书范围外（test-plan §7 行 6 在册，编排者登记施工后补测） | 覆盖（纯函数面）；服务面缺口在册 |
| ③孤立笔记 token 兜底 + 强度披露 + 不得虚假关联 | it L164（仅重叠 → weak 兜底档）/ L272（零信号候选排除——不呈虚假关联）/ L155（单方向直链不构成 shared-link——口径 = 双方出链目标交集）/ L186（≥2 维 strong 边界） | 覆盖 |
| 排序确定性（§11 坑 #10 靶点） | D L226（it L227 三级 tie-break 全链 / L239 score 优先于时间） | 覆盖 |
| 面板落位（互斥组第五成员/Esc 序表/焦点归还） | 源码级接线守护：contract-guards it L148 + shortcuts 131（Esc 序表零漂移）；交互行为（Esc 序表插位实测/焦点归还/互斥）= rig 手工面 | 部分覆盖，交互面 → rig（test-plan §7 行 2 在册） |

### 4.6 C92 摘录式自动摘要（spec §9 行 191）

| EARS 条款 | 映射用例（锚点） | 状态 |
|---|---|---|
| ①摘录式摘要（首句优先+词频选句+标题词权重）+「自动生成」标注；手动 summary 冲突时手动优先 | summary.test D L60（it L61 首句加成 / L72 词频主导 / L82 标题词 ×2 / L93 缺省 2 句 / L106 上限 3 钳制 / L117 常量钉死 160·2）+ D L123（it L124 原句序恢复 / L137 去重 / L146 确定性）+ D L154 块清洗 ×5 + D L200 分句碎句 ×2；标注与优先链渲染呈现 = rig 面（test-plan §7 行 5 在册）；载荷类型面 contract-guards it L121（NoteListPayload/AutoSummaryEntry/autoSummaries/summaryGen） | 覆盖（纯函数+类型面）；渲染链 → rig |
| ②mtime 失效缓存重算 + .kbmeta 惯例 | summary-service D L71（it L72 往返 version 恒量 / L84 .kbmeta/summaries 路径自动创建 / L94 降级有效缓存 / L101 缺失 null / L105 原子写零残渣）+ D L112（it L113 损坏隔离 *.corrupt-<ts> / L127 结构非法 ×4 / L146 getMany 跳过）+ D L161（it L162 notes/<id>.md 删缓存 / L169 非笔记路径 no-op 含进度标记防误删 P0 防线 / L183 缺失静默）+ D L188（it L189 笔记字节全等红线 / L207 索引隔离 / L220 watcher 隔离）；读侧 mtime 比对 = note:read 编排路径（rig e2e 缺口，test-plan §7 行 4 在册） | 覆盖（存储面）；编排路径 → rig e2e |
| ③空/纯媒体降级不报错 | summary.test D L222（it L223/L228/L234/L240/L246 五形态 {text:'',degraded:true}）+ summary-service it L94（降级条目有效缓存）；「无文本内容」呈现 = 渲染层（rig 缺口在册） | 覆盖（数据面） |
| ④首次全库计算异步分片 + 进度披露 | 零新频道口径双向钉死：summary-service it L169（进度标记路径 no-op）+ contract-guards it L89（推送频道 7 条不变）；分片调度器 main/summary-scheduler.ts 编排面（分片 10/片间让出/节流泵 ≥2s/取消）= rig/e2e 面（test-plan §7 行 3 在册，spec §12「改正文→摘要重算」人工走查） | 部分覆盖，调度器 → rig/e2e |
| maxChars 上限（超 EARS 增补，出处 §5.1 步 5） | summary.test it L252（默认 160 句界截断零半句残留）/ L262（显式覆盖 8 码点） | 覆盖 |

### 4.7 覆盖对照结论

- 五特性 EARS 条款级映射：**C110 五条款全覆盖；C91 ①②③④+配置面全覆盖；C83 ①②④覆盖、③（EmptyState 引导）无自动化映射（缺口，本报告独立核验新发现——test-plan §4/§6 口径本身即声明「C83-①②④」，属计划内范围裁定而非施工遗漏，但 spec §9 原文四条款其一未闭环，应如实披露并登记）；C88 ①②③+排序确定性覆盖（交互面/服务面缺口在册）；C92 ①②③④覆盖（渲染链/调度器缺口在册）**。
- 批次级通用 EARS：自动化面全闭环；960px 走查与面板键盘交互面归 rig（另一代理进行中）。
- 缺口全部归口 §7 披露，无一隐瞒项。

---

## 5. 反作弊门执行记录（测试完整性纪律五项 + 两事件处置全录）

### 5.1 五类检测（本报告亲跑，非采信）

| # | 作弊类型 | 检测方法（本报告实跑） | 结果 |
|---|---|---|---|
| 1 | 测试文件/用例被删 | git 零操作约束下取替代口径：src 全盘点 `dir /s /b src\*.test.ts` = **102**（93 基线 + 9 新增，零缺失）；批 1 九文件 it( 行首锚定计数 19/13/24/20/4/20/24/14/10 = 148 与 test-plan §3 登记逐一相符；受保护十文件计数 MATCH（§3.2）；contract-guards 存在性/锚点/计数三重守护绿 | 通过（零删除零掏空） |
| 2 | 保留测试断言数下降 | 无 git 基线可 diff → 替代口径：九文件 expect( 清点 383 处（§3.1 表）；既有测试全部受控修改逐文件授权链盘点（§5.3 表）——性质均为值同步/名单追加/类型标注/fixture 键名替换，**断言语义零弱化**；settings-dialog 另追加 sectionVisible('备份') 一条属强化 | 通过 |
| 3 | 新增 skip/xfail/.only/focus | findstr 源级扫描 `\.only(` `\.skip(` `xit(` `xdescribe(` `fdescribe(` `ftest(` 全 src 测试文件**零命中** + JSON reporter numPendingTests=0 / numTodoTests=0 / 逐文件 skipped=0 双口径 | 通过 |
| 4 | 断言硬编码实现自身输出 | 抽查复核：断言值全部源自设计文档锁定常量与夹具桌面算术（权重 ×3/×2/×1、500/501 码点、1e15、160/2 句、20/21 键、17 图标名、7 推送频道、14 工具、20 站点 8+11+1 等），非实现返回值自比；test-plan §6 自检在册（初稿三处空洞断言风险已修复 + 判别力前置/阳性对照）；本报告亲验 summary.test it L61「裸分劣势方胜出」/ related-notes it L126「恰为 6」类断言均为独立算术锚 | 通过 |
| 5 | 测试框架配置篡改 | vitest.config.ts 系 iter-2 **授权基础设施修正**（新建 34 行）：排除面仅 deliverables/out/dist-mcp（快照副本与构建产物，非产品测试——修正前 103 文件/1877 例误收集），vitest 2.1 默认排除项全量重列，src 收集面零影响（实测 102 = 基线+新增）；package.json scripts.test="vitest run" 零改动；tsconfig.json strict/noUnusedLocals/noUnusedParameters 完好零削弱，include（src + electron.vite.config.ts）测试参与类型检查面不变 | 通过 |

**TS2307 噪声纪律专项**：typecheck 0 实测 = 九测试文件 import 全解析；抽查四文件 import 完整性（related-notes.test→../related-notes、summary.test→../summary、summary-service.test→../summary-service+../../shared/constants、backup-scheduler.test→../backup-scheduler——目标模块全部在位）。红相位噪声清除路径全登记：模块建成功自然清除 7 处 + 授权最小类型标注 3 处（backup-scheduler.test L113 TS2740 / related-notes.test L134 TS6196 / summary-service.test L41 TS6133）+ QA fixture 修正（frontmatter-custom 13 处键名）——**零删测试/零去 import/零加 any/零削弱 tsconfig**（test-plan §5 红相位 typecheck 口径守纪）。

### 5.2 两次事件处置全录

**事件一（iter-3）：QA 夹具矛盾 2 例——QA 编写缺陷，编排者亲验 + 授权最小修正闭环**

- 现象：frontmatter-custom 转绿 16/18，余 2 例红（值规则 string 500/501 块 + number 有限性块），失败消息「expected [Function] to not throw … ValidationError: 属性键不合法」。
- 根因：QA 红相位编写缺陷——键名规则夹具（L164 `{ a: 'v' }` 断言必抛，设计下限 2 由 L183「2 字符键应通过」自证）与值规则夹具（L189-204 单字符键 's'/'n'/'b'/'c'/'o'/'a' 断言必收）同文件同键空间、结构同构互斥，任何确定性键名规则不可兼得；红相位时两块同为「预期红」，矛盾在台账口径下不可见，实现落地（下限 2，§3.1 字面忠实）后才显形为 2 例差额。
- 处置：施工代理守纪未擅改测试、blocking 上报 → 编排者门禁亲验行号（L164/L189-204）+ 施工代理仓外 scratch 实证（键改 ≥2 字符后 19/19 全过——实现满足断言全集，仅夹具键选择不可兼得）→ 路由 QA 执行最小修正：13 处键名替换（s→sv / n→nm / b→b1 / c→c2 / o→ob / a→av），断言语义（值边界/类型判定/关键词）零改动；拒绝侧断言（L202-204）同改键防「意外通过测非所测」语义漂移。
- 验证：修正后全跑 102 文件/1888 例/1884 过/4 败（全 contract-guards）与任务书对账精确一致；frontmatter-custom 20/20；文件 379 行不变；SHA256 快照同步（1dee4254…71eff）；反作弊门 1/2/3 类零触犯。
- 定性：**非实现缺陷、非测试弱化**——QA 编写瑕疵经授权链闭环，纪律范本。

**事件二（iter-5）：typecheck TS6133 残留——三重约束硬冲突，编排者选项 A 授权一行标注闭环**

- 现象：iter-5 终态 vitest 零红，但 typecheck 余 1 条 `summary-service.test.ts(35,1) TS6133 'SummaryCacheEntry' is declared but its value is never read`（基线 8 条中其余 7 条随模块/导出建成自然清除）。
- 根因：QA 测试体以字符串字面量与内联对象校验，未引用该类型（与 iter-4 related-notes TS6196 同构——任务书预告「类型被使用」未自然发生）；三重约束硬冲突：零编辑红线（summary-service.test）× noUnusedLocals 全局门 × 反作弊门禁删 import——非测试编辑路径不可消除（削弱 tsconfig = 门禁弱化作弊面，禁）。
- 处置：施工代理**未擅自裁定**，blocking 上报并给出选项 A（授权 iter-4 L134 先例最小返回类型标注）/选项 B（接受残留登记归因）→ 编排者裁定选项 A，亲验三锚（L35 import 零使用 / L40 注释自证夹具形态 = Omit<SummaryCacheEntry,'version'> / L41 无返回类型标注）后授权一行编辑：L41 `function entry(…) {` 行尾 `{` 前插入 `: Omit<SummaryCacheEntry, 'version'>`。
- 验证：标注与真实形状全等（§5.2 签名四字段逐字段对应）→ 零新类型错误；typecheck 1→0；summary-service 14/14 全绿保持（标注零运行时面）；断言语义/运行时行为/import 本体/其余任何行零改动（228 行 UTF8 实测）；SHA256 快照同步（14610296…4BC5ED）；反作弊门四类零触犯。
- 定性：**授权最小修正闭环**——与事件一同属「红相位模糊性被台账掩盖、实现落地才暴露」家族（同根因教训见 §6-5）。

### 5.3 既有/新增测试文件受控修改授权链盘点（全 8 文件，零断言弱化）

| 文件 | 迭代 | 修改内容 | 授权依据 | 弱化风险 |
|---|---|---|---|---|
| renderer/styles/__tests__/tokens.test.ts | iter-1 | NEW_TOKENS 名单 +3 枚 --icon-size token + 登记注释（断言零改动，it( 13 不变） | test-plan D-2 路由编排者协调 → 编排者放行（QA advisory #1） | 无（强化：名单 token 在分区内定义断言持续通过） |
| renderer/lib/__tests__/settings-search.test.ts | iter-2 | 行数钉死 23→27、分区名清单八→九 | DESIGN §2.8 随批更新 + 附录 B-4 授权 | 无（值同步） |
| renderer/components/__tests__/settings-dialog.test.ts | iter-2 | ids +4、标题 23→27、分隔线 6→7、sectionVisible('备份') 追加 | 同上 | 无（值同步 + 一条强化） |
| main/__tests__/backup-scheduler.test.ts | iter-2 | L113 prefsStub get 联合类型收敛（TS2740） | 任务书授权「最小类型标注修正」 | 无（类型面，运行时零改动） |
| core/__tests__/frontmatter-custom.test.ts | iter-3 | L318 `as unknown as Note` 标注（TS2345）；后 QA fixture 13 处键名替换（§5.2 事件一） | 任务书授权项；编排者亲验 + 路由 QA | 无（断言语义零改动） |
| renderer/lib/__tests__/bulk-pdf-plan.test.ts | iter-3 / iter-4 | 动作计数 34→35 / 35→36 + describe/it 标题受控更新登记 | 该测试自身惯例（33→34 C82 先例载题）+ iter-2 同性质先例 + 任务书终态对账数值要求 | 无（精确计数守护语义不变） |
| shared/__tests__/related-notes.test.ts | iter-4 | L134 `as RelatedStrength` 同型标注（TS6196 预授权） | 任务书 §二「若个别残留→按授权最小类型标注修正」 | 无（同型 cast 不改判定） |
| core/__tests__/summary-service.test.ts | iter-5 | L41 返回类型标注一行（TS6133 选项 A） | 编排者裁定选项 A（iter-4 先例同款） | 无（类型面，14/14 保持） |

**批 1 九新增测试文件本体**：施工域零编辑红线兑现——上述 4 处修改（backup-scheduler/frontmatter-custom/related-notes/summary-service）全部为授权链在册的最小修正，其余零触碰；九文件 it( 计数与红相位登记一致（§5.1 检测 1）。

### 5.4 反作弊门总结论

**通过（零阻断）**。五类检测全绿；两事件均经「施工代理守纪上报 → 编排者亲验 → 授权最小修正 → 全跑对账 + SHA256 快照」闭环，断言零弱化；受保护基线三重守护绿 + 本报告独立复算 MATCH。

---

## 6. QA advisory 与勘误遗留清单（批 2 交接）

| # | 议题 | 出处 | 现状与建议 |
|---|---|---|---|
| 1 | 种子文件名分隔符变体统一 | iter-2 §3-2 | QA seedHistorySnapshot snapStamp 产出逐段连字符变体（yyyyMMdd-HH-mm-ss-SSS），与 history-service tsStamp 产物（yyyyMMdd-HHmmss-SSS）分隔符不一致（测试文件自身口径瑕疵，头注自称「同口径」名不副实）；实现取宽提取双兼容（判定语义不变）。建议批 2 QA 轮统一种子文件名分隔符口径，消除「注释与形态不符」类暗礁 |
| 2 | 选句公式 ×1.5 读法勘误 | iter-5 §5-1 / A1 批复 | design §5.1 步 4 文本「首句加成 ×1.5」乘法读法与「标题词 ×2」夹具数学不可满足（逐例验算：乘法下 S1 首位加成 3.402 恒胜 S2 标题句 3.0，与断言矛盾）；实现取**分子加法 +1.5 读法**（Σ首句+1.5 再除 √码点数），24 例断言全数通过、其余常数照文本，编排者放行（任务书「算法口径以 24 例断言反推为准」+ test-plan §5.1「不得弱化断言」双依据）。**设计文本勘误议题登记批 2 设计轮修订**；若日后裁定回归乘法读法，夹具断言需 QA 侧修订（非施工域可裁定） |
| 3 | 失败披露文案未锁项 | iter-5 §5-4 / A2 批复 | 全库失败文案「摘要生成失败，将在下次启动时重试」为设计未锁项（单篇「摘要生成失败」已锁）；实现经 kb:changed 标记路径族（.kbmeta/summaries/!fail-note / !fail-vault）零新频道披露，invalidateChanged 对标记路径 no-op 钉死。登记批 2 设计轮：全库失败文案定稿 + 标记路径族语义入设计文档 |
| 4 | store 处方勘误（DESIGN §4.1 互斥组机制） | iter-4 §5-1 / iter-5 §5-3 / A1+A3 批复 | DESIGN §4.1（L313-320「建议：入三面互斥组作第五成员——setViewerPanel 联合类型扩展 'related'」）+ §7 L505 + system-design §5.3 注释「store 同步更新」与任务书红线「store.ts/topbar 零触碰」并存冲突。实现消解：C88 组件本地 relatedOpen 态 + 开本面板 setViewerPanel(null) + 反向收起 useLayoutEffect（等价互斥，双向零重叠帧）；C92 lib/summary-state.ts 模块级 observable（先例第三族）。两案编排者均放行（observable 行为等价，差异仅状态归属）。**设计文档 store 处方勘误议题（DESIGN §4.1 + system-design §5）并入批 2 一并登记**——若批 2 仍守 store 零触红线，设计文本应改处方为「组件本地态/模块级信号源」族 |
| 5 | 夹具一致性互检纪律建议 | iter-3 §8 + iter-5 A1（两枚同根因事件在案） | 事件一（键名互斥夹具）与事件二/选句公式两可（读法方差）同根因：**红相位登记口径掩盖了测试文件内部模糊性，实现落地才暴露**。建议批 2 QA 轮固化纪律：红相位登记后做夹具一致性互检——①同键空间/结构同构断言面互斥前提排查；②公式类夹具桌面算术验算（双读法同向样本 + 边距 ≥20%）；③「预期红」名单逐例复核断言独立性（防恒真/互斥暗礁） |
| 6 | ItemList 待办框 U+2611/U+2610 批 2 登记面 | OPEN-DECISIONS 末行（OPEN·批 2 设计议题） | 待办框渲染终形态三选项（保持字形字符串 vs 迁 Icon 组件 vs 仅注释面 U+ 记法）未决；批 1 icon-governance 19/19 绿靠豁免登记册机械守纪（登记码位与批 1 名单零交集），ItemList.tsx:432/:464 既有代码串零触达。批 2 设计派发前需裁定（P0-1 主正则命中区 2600-26FF 邻接面） |
| 7 | 「属性已保存」文案微调 | iter-3 §3-8 + NoteAttributesSection.tsx:110/114/116 | DESIGN 未逐字锁定保存成功/CONFLICT 文案（仅 VALIDATION 公式「保存失败：第 {n} 行属性「{key}」{原因}，请修正后重试」锁定并逐字执行）；实现落定「属性已保存」（info statusMessage）/「保存失败：笔记已被其他进程修改，请重试」（CONFLICT）。登记批 2 设计轮文案微调议题（成功态是否携带计数/与既有族句式对齐） |
| 8 | 命令面板动作计数守护惯例 | iter-3 §3-2 / iter-4 §1-13（bulk-pdf-plan 34→35→36 受控更新登记先例） | 动作表计数变化时 bulk-pdf-plan.test 计数 + describe/it 标题受控更新登记已成惯例（33→34 C82 / 34→35 C83 / 35→36 C88 三例在案）。建议批 2 延续：新增动作（≤3 限额）同法受控同步，contract-guards it L148 限额断言面联动复核 |
| 9 | C83-③ EmptyState 引导条款缺口补登（本报告独立核验新发现） | §4.4 | spec §9 C83 原文四条款，test-plan §4 映射与 §6 自检口径均仅声明 ①②④；③「无自定义属性时属性面板呈 EmptyState 引导」实现已落地（NoteAttributesSection 真空态 EmptyState sliders-horizontal lg + 定稿文案）但无自动化映射、test-plan §7 未按条款单列。建议编排者台账补登缺口并归 rig 视觉走查面核验（与 #6 待办框议题同轮处理为宜） |

---

## 7. 缺口披露（test-plan §7 在册项对照 + 本报告新增披露）

### 7.1 视觉走查归属声明

**视觉走查（rig 截图明暗双底 × 窄窗双档 960px/1024×600/1280×720）属 Phase 4 独立执行面，另一代理进行中——本报告不含任何视觉结论。** 本报告覆盖面 = 自动化测试面（vitest 全量）+ 台账守恒 + 反作弊门 + EARS 条款级映射 + typecheck；渲染层断言按仓库先例为源码级结构断言（无 jsdom），交互/视觉/实库行为不在本报告裁决范围。

### 7.2 test-plan §7 在册十行现状对照

| # | test-plan §7 在册缺口 | 现状（本报告核验时点） |
|---|---|---|
| 1 | C110 视觉走查（暗色对比/960px 三档/narrow 窗竖排） | 仍开——rig 执行面（另一代理进行中）；自动化面：icon-governance 19/19 绿（token/描边/零色值/20 站点清零为静态佐证） |
| 2 | C88 面板 Esc 序表插位/焦点归还/互斥组第五成员行为 | 仍开——rig 手工面；源码级佐证：shortcut-table 插位 + shortcuts 131 绿 + contract-guards it L148 |
| 3 | C92 首算分片调度器（分片 10/片间让出/节流泵 ≥2s/取消语义） | 仍开——rig/e2e 面（spec §12「改正文→摘要重算」人工走查）；main/summary-scheduler.ts 294 行已建（iter-5），单测注入成本高未入批 1 测试面 |
| 4 | C92 读侧 mtime 比对（note:read 详情路径同步重算） | 仍开——rig e2e + Phase 4 集成；单元面 sourceMtimeMs 字段保全已钉（summary-service it L72） |
| 5 | C92 手动优先链渲染呈现（列表卡标注/降级 snippet 隐藏） | 仍开——rig 走查；数据面优先链纯函数 resolveSummaryDisplay 已落 lib/summary-view.ts（iter-5），渲染消费面零自动化断言 |
| 6 | C88 增量服务（core/related-notes-service.ts） | 仍开——架构落位清单在列、任务书测试范围外；编排者登记施工后补 core 服务测试（§4.5） |
| 7 | C83 思源同步兼容直接断言（自定义键不入 noteFingerprint） | 仍开——受保护 siyuan 基线 192 例零弱化间接守护 + §3.6 设计实证；直接断言待 Phase 4 e2e（§8 步骤 3「思源指纹前后全等」） |
| 8 | MCP list_trash customAttributes 一致性 | 仍开——回收站种子构造复杂，toSummary 同源键由 list_notes 用例代表（mcp-custom-attrs it L109）；Phase 3 施工后顺带验证 |
| 9 | C92 选句公式读法方差 | **已闭环（授权放行 + 勘误登记）**——iter-5 A1：加法 +1.5 读法 24 例全过、编排者放行；设计文本「×1.5 乘法读法」勘误议题登记批 2 设计轮修订（§6-2） |
| 10 | 批 2 长尾站点清零（P0-1 区外字形全量） | 仍开——批 1 名单 20 站点为限；豁免登记册含批 2 过渡条目；批 2 结构断言承接（与 §6-6 待办框议题关联） |

### 7.3 本报告新增披露（test-plan §7 未单列项）

| 缺口 | 性质 | 建议归口 |
|---|---|---|
| C83-③ EmptyState 引导条款无自动化映射 | 计划内范围裁定（test-plan §4/§6 声明 ①②④）但 spec §9 原文四条款其一未闭环；实现已落地 | 编排者台账补登 + rig 视觉走查面核验（§6-9） |
| C92 首句超界极端面（首句独超 maxChars → 输出空串降级）夹具未覆盖 | iter-5 §5-8 口径选择已登记（text 空串 ⟺ degraded 不变量保持） | 批 2 夹具补样（低优先） |
| 手动 summary 空串收敛行为差异面（空串 snippet 由空行变自动摘要/回落链） | iter-5 §5-7 登记（与 DESIGN「非空」文本一致） | rig 走查顺带核验 |

### 7.4 spec §12 端到端步骤归属

§12 步骤 1（构建/打包）、2（启动冒烟）、3（核心成功流五特性实库验证）、4（MCP 双端回环——批 3 起）、5（窄窗走查）均属 Phase 4 rig 执行面，由编排者调度（视觉/rig 代理进行中 + 打包代理并行）；本报告不越权裁决，仅提供自动化面门禁结论供其对照。

---

## 8. 结论（批 1 测试面放行意见）

### 8.1 概览

| 指标 | 值 | 门禁 |
|---|---|---|
| 全量复跑 | 102 文件 / 1946 例 / 1946 过 / 0 败 / 0 收集失败 / 0 pending（11.05s） | 通过 |
| typecheck | 0 错误（全仓首次全绿点复核成立） | 通过 |
| 台账守恒 | 全链闭合：129 待转绿（47 红 + 82 收集失败）→ 0；93→102 文件；1798→1946 例（§2 逐等式实算） | 通过 |
| 受保护基线 | 298 例零弱化（contract-guards 三重守护绿 + 独立正则复算 MATCH） | 通过 |
| EARS 覆盖 | 五特性条款级映射闭环（C83-③ 一处计划内缺口披露归 rig 面，§4.7/§7.3） | 通过（附披露） |
| 反作弊门 | 五类检测通过 + 两事件授权闭环 + 8 文件受控修改授权链在册零弱化 | 通过 |
| P0 缺陷 | 0（测试面） | 达标 |
| 回归率 | 0（受保护基线与邻接面全绿，无旧行为由绿转红） | 达标 |
| 返工次数 | 0（五迭代单向转绿，无打回） | ≤3 达标 |

### 8.2 放行意见

**批 1 测试面：放行（PASS）。**

依据：①全量复跑与收官门禁数据逐项吻合且独立复核（非采信）；②台账守恒全链闭合、零红零收集失败零 pending；③受保护基线 298 例 + 邻接面（ipc-contract 59/shortcuts 131/mcp-tools 56 等）零弱化；④反作弊门五类全过，两次事件处置符合「守纪上报 → 编排者亲验 → 授权最小修正 → 对账闭环」纪律范本；⑤EARS 条款级映射闭环，缺口全部如实披露归口。

### 8.3 供编排者 Phase 4 门禁与批 2 启动参考

- **Phase 4 门禁**：本报告覆盖自动化测试面；视觉/rig/e2e/构建打包面结论以对应代理报告为准（§7.1/§7.4）——三面齐备后方为批 1 完整收官。
- **批 2 启动交接**：§6 advisory 九项在册（种子分隔符统一/公式读法勘误/失败文案/store 处方勘误/夹具互检纪律/待办框 U+2611·U+2610 裁定/属性文案微调/动作计数守护惯例/C83-③ 缺口补登）；其中 #5 夹具一致性互检纪律与 #6 待办框议题建议批 2 QA 轮/设计轮优先处置。
- **红线延续建议**：批 2 继续沿用「严禁修改既有测试 + 受控修改须授权链在册 + 断言零弱化 + 计数钉死守护」纪律；红相位登记后夹具一致性互检固化为 QA 轮标准动作（两枚同根因事件教训）。

---

## RoleVerdict（回传编排者）

- **verdict**：IS_PASS（批 1 测试面放行）
- **blocking**：0 项（历史两事件均已授权闭环：iter-3 QA 夹具矛盾 2 例 / iter-5 TS6133 1 条——处置全录 §5.2）
- **advisory**：9 项（§6 清单——批 2 交接：种子分隔符统一 / 选句公式 ×1.5 加法读法勘误入设计文本 / 全库失败文案未锁 / DESIGN §4.1+system-design §5 store 处方勘误 / 夹具一致性互检纪律固化 / ItemList 待办框 U+2611·U+2610 批 2 裁定 / 「属性已保存」文案微调 / 命令面板动作计数守护惯例延续 / C83-③ EmptyState 缺口补登）
- **evidence**：
  - 实测值：npm test 102 文件/1946 例/1946 过/0 败/0 收集失败/0 pending（11.05s，JSON success=true）；npm run typecheck 0 错误 exit 0；src 测试文件盘点 102；批 1 九文件 it( 148/expect( 383；受保护十文件计数 MATCH（298 例）
  - 守恒表：§2（93+9=102；1798+148=1946；47+82=129=13+34+18+2+24+38；typecheck 17→15→14→8→1→0 全链闭合）
  - 逐套件表：§3（批 1 九文件全绿 + 受保护基线 MATCH + 邻接面抽证）
  - 覆盖对照结论：§4（C110/C91/C88/C92 条款级覆盖；C83 ①②④覆盖、③缺口披露归 rig 面）
  - 遗留清单：§6 九项 + §7 缺口披露（test-plan §7 十行对照：一行已闭环、九行仍开归 rig/e2e/批 2 面）
  - 报告落盘：`E:\workspace\商城\knowledge-base\deliverables\expert-team-20\test-report.md`（行数与 SHA256 见交付消息，UTF8 口径）