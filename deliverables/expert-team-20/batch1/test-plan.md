# 批 1 测试计划与红绿台账（v0.17.0 · test-first 先写）

- 撰写：QA「严过关」（测试角色 ≠ 代码角色；本批测试全量红相位先写，Phase 3 前后端工程师转绿）
- 日期：2026-12-23 ｜ 仓库：`E:\workspace\商城\knowledge-base`
- 口径：一切计数以当轮实跑为准（spec §11 坑 #9 纪律；本文所有数字来自 vitest JSON reporter 实跑解析，非记忆值）
- 环境口径：Windows cmd.exe + 便携 node（`E:\tool\node-v26\node-v26.15.1-win-x64`，每命令前置 `set "PATH=…;%PATH%"`）；vitest ^2.1.9 无配置文件（node 环境，无 jsdom——渲染层断言按仓库先例为源码级结构断言）

---

## 1. 基线实跑记录（新增测试前）

| 项 | 值 | 口径 |
|---|---|---|
| 测试文件 | 93 全绿 | `npx vitest run` 全量（2026-12-23 当轮实跑） |
| 用例总数 | 1798 全绿 | 同上；Phase 1 grep 估算「约 1778」被实跑值取代（坑 #9 处置实例） |
| 耗时 | 9.91s | 同上 |

受保护基线逐文件核验（spec §9 批次级「受保护基线零弱化」）：

| 受保护文件 | 基线计数 | 核验方式 |
|---|---|---|
| core/__tests__/note-service.test.ts | 30 | vitest 实跑 + 行首 `it(` 锚定正则双口径一致 |
| core/bulk/__tests__/bulk-service.test.ts | 31 | 同上 |
| siyuan 族（client 23 + convert 43 + sync-engine 48 + sync-planner 67 + sync-store 11） | 192 | 同上（逐文件） |
| core/__tests__/history-service.test.ts | 24 | 同上 |
| renderer/lib/__tests__/draft-guard.test.ts | 8 | 同上 |
| renderer/styles/__tests__/tokens.test.ts | 13 | 同上 |

行首锚定正则口径 `/^\s*it\(/gm` 经全文件双正则比对验证（与本仓库 it( 全部行首单行形态一致），已固化进 batch1-contract-guards.test.ts 计数钉死断言（10 文件 × 锚点 × 计数三重守护）。

## 2. 新增后全量复跑记录（红相位全景，修复测试侧 bug 后终态）

| 项 | 值 |
|---|---|
| 测试文件 | 102 = 93 基线全绿（零弱化）+ 9 新增全红/部分绿 |
| 用例总数 | 1864 = 1817 通过（1798 基线 + 19 新增绿守护）+ 47 失败（红相位预期） |
| 收集失败套件 | 4 新增文件（模块未建，82 个预定用例未及收集——套件级红） |
| 新增文件用例总数 | 148 = 66 已收集（19 绿 + 47 红）+ 82 收集失败侧 |
| 耗时 | 7.92s |

## 3. 新增测试文件清单（9 文件 / 148 用例）

| # | 文件 | 特性 | 用例数 | 绿（守护） | 红（预期） | 收集失败 |
|---|---|---|---|---|---|---|
| 1 | src/renderer/components/__tests__/icon-governance.test.ts | C110 | 19 | 6 | 13 | 0 |
| 2 | src/main/__tests__/backup-schedule-config.test.ts | C91 | 13 | 3 | 10 | 0 |
| 3 | src/main/__tests__/backup-scheduler.test.ts | C91 | 24 | — | — | 24（main/backup-scheduler.ts 未建） |
| 4 | src/core/__tests__/frontmatter-custom.test.ts | C83 | 20 | 2 | 18 | 0 |
| 5 | src/mcp/__tests__/mcp-custom-attrs.test.ts | C83 | 4 | 2 | 2 | 0 |
| 6 | src/shared/__tests__/related-notes.test.ts | C88 | 20 | — | — | 20（shared/related-notes.ts 未建） |
| 7 | src/shared/__tests__/summary.test.ts | C92 | 24 | — | — | 24（shared/summary.ts 未建） |
| 8 | src/core/__tests__/summary-service.test.ts | C92 | 14 | — | — | 14（core/summary-service.ts 未建） |
| 9 | src/shared/__tests__/batch1-contract-guards.test.ts | 批次级 | 10 | 6 | 4 | 0 |

落位说明：#2 初稿落 core/__tests__，实跑暴露 config-store.ts 在 main/（import 解析失败），按仓库惯例（config-store.test.ts 同址）移至 main/__tests__——移动的是本批新增文件自身，既有测试零触碰。#9 为任务书「批次级通用守护断言」载体。

## 4. 用例 ↔ EARS 映射表

### C110 图标体系统一（spec §9 行 187；§1.6 终表 20 站点 + 17 图标名）

| EARS 条款 | 测试用例（describe > it 摘要） | 文件 |
|---|---|---|
| ①Icon 组件唯一出口（禁裸内联 svg/字符图标） | Icon.tsx 契约（导出面/IconName=keyof/17 名/ASCII path/许可头/≤300 行）；零裸内联 svg 扫描（当前绿守护）；EmptyState iconNode 单轨 | #1 |
| ①治理名单点位清零（grep 断言） | 20 站点现状码位清零断言（§1.6 终表逐站点，含 U+2605 置顶行标 C-1 批准项）+ 终表完整性自证（8+11+1=20） | #1 |
| 批次级：UI 渲染字符串 P0-1 零命中（D3 注释豁免） | 全 renderer 扫描域 P0-1 命中扣豁免登记册后为零（SKILL 正则原样口径）；豁免登记册纪律（登记码位与批 1 名单零交集）；词法剥离自检 ×3（含 FENCE_RE 反引号正则实测坑形态——扫描面界定正确性自证） | #1 |
| ①装饰图标 aria-hidden / 纯图标按钮 title+aria-label 双全 | a11y 双模断言（aria-hidden/aria-label/role=img/title/focusable 全链） | #1 |
| 暗色 currentColor 自动适配零额外色值 | 零色值字面量断言（Icon.tsx/icon-paths.ts 无 #hex/rgb）+ ADR-002 描边纪律（viewBox 24/fill none/currentColor/strokeWidth 1.5/round cap+join） | #1 |
| 尺寸三档 token（spec §8 必增） | global.css token 分区 --icon-size-sm/md/lg 16/20/24px + Icon.tsx 禁裸 px；另 tokens.test NEW_TOKENS 三枚以本文件钉死（决策 D-2，见 §8） | #1 |

### C91 定时备份（spec §9 行 188）

| EARS 条款 | 测试用例 | 文件 |
|---|---|---|
| ①计划时刻自动备份（复用 C06 格式 + manifest 可校验 + 状态栏披露） | 截止时刻制判定（daily 本地日历日界/weekly 本地周一 00:00/锚点 prefs.lastBackupAt/30s tick+首查即检）；start 载荷 dir；成功播报「自动备份」前缀；ENOSPC→「磁盘空间不足」；EPERM/EACCES/ENOTDIR→「不可写」；NotFoundError→「自动备份失败」+原因透传；部分失败「自动备份完成」+「失败 n 条」 | #3 |
| ②并发单任务锁互斥披露 | 三门禁（手动备份进行中/批量任务/编辑中 <60s）+ 同周期披露去重 + 恢复后执行；ConflictError 透传；ValidationError 忙竞态双保险 | #3 |
| ③错误分类披露 + 下次计划重试不静默 | ENOSPC 同周期不重试 + 跨日重试；失败集合按周期键隔离 | #3 |
| ④保留策略滚动淘汰超 N 代（N≥1） | retention=2 淘汰最旧两代（真实临时目录）；manifest 身份闸（无 manifest 目录不删）；retention 缺省零淘汰；非名单用户目录零触碰；N≥1 值域校验（0/-1/1.5/100/'3'/null 省略键） | #2/#3 |
| 配置面（§2.1 Schema 终稿 + C-6 目录锁定） | backup 段零键增量；四键逐字段保留；enabled 严格布尔；frequency 值域；dir trim/非空；段空/全非法/非对象整体省略；磁盘往返；未知子键保留；mergeConfigPatch 字段级合并 ×3；validateBackupPatch 源码级接线守护 | #2 |
| dir 安全复核 | 目录在 kbRoot 内拒绝 + 「知识库内」披露 + 修复后恢复；相对路径拒绝 | #3 |

### C83 属性编辑器（spec §9 行 189）

| EARS 条款 | 测试用例 | 文件 |
|---|---|---|
| ①扩展白名单写入 + 键序稳定（FrontmatterCodec diff 纪律） | 固定键段 FRONTMATTER_KEYS 序零改动 + 自定义段字母序（ASCII）；标量形态（string 双引号/number/boolean 原生）；往返幂等字节级；同键集插入序字节全等（含判别力前置）；custom 空/undefined 零输出行（含阳性对照）；create 落盘 + 读回保全；update 缺键存活/{} 清空（整对象替换）；宽读非法键剔除不断篇 + 合法键保全 + 标量保真 | #4 |
| ②非法值 VALIDATION 信封 + 不得写入半态 | validateCustom 键名规则 ×10 违规形态（空键/单字符/65 字符/空格/大写/数字开头/固定键碰撞 ×3/custom-kb- 前缀）+ 合法边界 ×3；string 500/501 码点界 + 控制字符；number 有限性/1e15 界/NaN/Infinity；boolean；object/array/null 拒；≤20 键（21 拒/20 过）；undefined/{} 宽容；buildMeta 同闸；update 非法 custom → ValidationError + 磁盘字节 sha256 全等 | #4 |
| 检索索引与思源同步兼容（OQ7 复核口径） | custom distinctive 词不入倒排（search 零命中）；INDEX_FILE_VERSION=1/PREFS_VERSION=2 常量守护；自定义键不入 noteFingerprint 为设计已实证面（§3.6 表——受保护 siyuan 基线 192 例零弱化间接守护，直接断言属 Phase 4 e2e，缺口披露） | #4/#9 |
| ④MCP get_note/list_notes 只读输出含自定义属性 | get_note customAttributes 键值齐全（标量保真）；无属性缺省不带（含既有输出面前置自证）；list_notes 摘要同键（toSummary）；工具数 14 零回归（读 9 + 写 5 全量注册） | #5 |

### C88 智能相关笔记（spec §9 行 190）

| EARS 条款 | 测试用例 | 文件 |
|---|---|---|
| ①top-N 相关 + 可解释理由（三维标注）+ 空态文案 | 三维评分权重表逐格钉死（shared-tag ×3/条、shared-link ×2/条、token-overlap ×1/个——单维样本精确分数断言 6/2/3/5/7）；理由 detail 中文可读 + 共享标签名披露；三维叠加各维至多一条；候选剪枝（零信号不入）；空库/仅自身/目标缺失空数组；top-N 缺省 RELATED_TOP_N=8 + limit 覆盖 | #6 |
| ②增量更新不入全量热点路径 | 数据面前提：深冻结输入不抛错 + 两次调用深相等（确定性）；模块纪律（零 electron/零 core/零 node IO/零 DOM——TokenizeFn 依赖倒置）；增量服务面（core/related-notes-service.ts）属架构落位清单但任务书范围外（缺口披露） | #6 |
| ③孤立笔记 token 兜底 + 强度披露 + 不得虚假关联 | 仅 token 重叠 → weak（EARS ③ 兜底档）；零重叠 → 空结果；单方向直链不构成 shared-link 维度（口径 = 双方出链目标交集——§4.2 表钉死）；强度三档（≥2 维 strong/恰 1 维非重叠 medium/仅重叠 weak） | #6 |
| 排序确定性（§11 坑 #10 靶点） | score 降序 → updatedAt 降序 → id 字典序三级 tie-break 全链钉死 | #6 |
| 面板落位（互斥组第五成员，编排者中转①/③） | Esc 序表/焦点归还/面板走查 = 渲染层 rig 手工面（缺口披露）；IPC/命令面板动作接线守护 | #9 |

### C92 摘录式自动摘要（spec §9 行 191；编排者中转④口径）

| EARS 条款 | 测试用例 | 文件 |
|---|---|---|
| ①摘录式摘要（首句优先+词频选句+标题词权重）+「自动生成」标注 | 首句加成 ×1.5（裸分劣势方胜出样本）；词频选句（重复词主导压过首句——双频次读法稳健性）；标题词 ×2（第 2 位标题句单变量隔离样本）；缺省 2 句/maxSentences 上限 3；原句序恢复（分数序 ≠ 原句序定向钉死——沉默逻辑错误高发区）；同句去重保留首现；块清洗五类（标题行/围栏/媒体+表格行/链接锚文本/反引号）；分句符集 + <4 码点碎句过滤（4 码点边界保留）；确定性 | #7 |
| ①手动 summary 优先 | 优先链属载荷/渲染层（§5.3 表序 1——meta.summary 非空即手动，不进 extractSummary 入参）；纯函数面零手动语义；渲染链 = rig 手工面（缺口披露）；载荷类型面 NoteListPayload/AutoSummaryEntry/autoSummaries/summaryGen 源码守护 | #9/#7 |
| ②mtime 失效缓存重算 + .kbmeta 惯例 | SummaryService get/set 往返（version=1 恒量/字段保全/毫秒级 mtime）；落盘路径 .kbmeta/summaries/<noteId>.json 自动创建；降级条目 text='' 有效缓存；缺失 null 不抛错；原子写零 tmp 残渣；损坏 JSON → null + *.corrupt-<ts> 隔离 + 恢复；结构非法 ×4 形态同待遇隔离；getMany 缺失/损坏跳过；invalidateChanged notes/<id>.md 删缓存 + 非笔记路径 no-op（含「.kbmeta/summaries/」进度标记不误删——P0 回归防线）+ 缺失静默；常量 SUMMARIES_DIR/SUMMARY_CACHE_VERSION 钉死；读侧 mtime 比对 = note:read 编排路径（rig e2e 缺口披露） | #8 |
| ③空/纯媒体降级不报错 | 空标题空正文/纯空白/纯媒体（图片语法+HTML video）/全碎句/仅标题行 → {text:'', degraded:true} 五形态；「无文本内容」呈现属渲染层（rig 缺口披露） | #7/#8 |
| 首算分片 + 进度披露（零新频道口径） | 进度泵经既有 kb:changed + note:list summaryGen（推送频道总数 7 条守护 #9）；分片调度器（main/summary-scheduler.ts）= rig/e2e 面（缺口披露——spec §12「改正文→摘要重算」人工走查） | #8/#9 |
| maxChars 上限 | 默认 160 句界截断（三长句样本：整句粒度取舍零半句残留）+ maxChars 显式覆盖（8 码点样本） | #7 |

### 批次级通用守护（#9）

| 守护面 | 用例 | 状态 |
|---|---|---|
| 受保护基线（10 文件存在性 + describe 锚点存活 + it( 计数钉死） | 3 用例 | 当前绿（零弱化） |
| 数据面常量（FRONTMATTER_KEYS 九键序/INDEX_FILE_VERSION=1/PREFS_VERSION=2） | 2 用例 | 当前绿 |
| 推送频道总数 7 条不变（src/main 全量源码扫描 webContents.send(IPC.Xxx) 常量集） | 1 用例 | 当前绿 |
| 批 1 唯一新增频道 note:related（IPC 值/ipc.ts 载荷类型面/preload 白名单/ipc-handlers 注册） | 3 用例 | 预期红 |
| 命令面板动作 ≤3 限额（note.attributes + note.related 登记） | 1 用例 | 预期红 |

## 5. 红绿状态表（Phase 3 责任登记）

绿 = 当前即绿的前向守护（Phase 3 施工须保持绿——破坏即回归）；红 = 红相位预期红（Phase 3 落地转绿）；收集失败 = 模块未建（模块落地后用例参与红绿）。

| 文件 | 绿守护（保持绿义务） | 红用例转绿责任（Phase 3） |
|---|---|---|
| #1 icon-governance | 词法剥离自检 ×3 / 豁免登记册纪律 / 终表完整性自证 / 裸 svg 扫描 | 前端工程师：Icon.tsx + icon-paths.ts 建件（system-design §1.1-§1.4）；20 站点迁移（§1.6 终表）；global.css 三 token（§1.7）；EmptyState 单轨改型 |
| #2 backup-schedule-config | 零键增量 ×2 / 两侧无 backup 省略 | 前端+主进程：normalizeConfig/mergeConfigPatch/writeConfig backup 段接线（§2.1）；validateBackupPatch 挂 ConfigSet 校验缝 |
| #3 backup-scheduler | —（整文件收集失败） | 主进程工程师：main/backup-scheduler.ts 建件（§2.2 截止时刻制 + §2.3 保留淘汰 + §2.4 失败分类表）；测试注入时钟口径 = 构造 deps.now + vi.setSystemTime |
| #4 frontmatter-custom | 无 custom 零回归守护 / 检索索引边界守护 | 全栈：FrontmatterCodec custom 键序分区 + 宽读 + validateCustom（§3.1-§3.4）；NoteService pickMutableMeta/update 接线（§3.3） |
| #5 mcp-custom-attrs | 无属性缺省钉死（含既有输出面前置）/ 工具数 14 | MCP 面：get_note textResult + toSummary customAttributes 扩展（§3.7）；mcp-tools.test.ts 契约断言同步更新属 Phase 3 施工域（既有测试触碰须走编排者——本批以新文件覆盖同断言面） |
| #6 related-notes | —（整文件收集失败） | 全栈：shared/related-notes.ts 建件（§4.1 签名 + §4.2 算法——权重/强度/tie-break/剪枝逐格对照本文件夹具算术） |
| #7 summary | —（整文件收集失败） | 全栈：shared/summary.ts 建件（§5.1 五步管线——夹具算术披露于文件头；选句公式读法方差风险见 §7） |
| #8 summary-service | —（整文件收集失败） | 主进程/core：core/summary-service.ts 建件（§5.2 四方法 + 损坏隔离惯例族）；constants 两枚追加 |
| #9 batch1-contract-guards | 受保护基线 ×3 / 常量 ×2 / 推送频道 ×1 | 全栈：IPC.NoteRelated + ipc.ts/preload/ipc-handlers 接线（§4.4/§6）；commands.ts 两动作（§6）；ipc-contract.test.ts 专属断言更新属 Phase 3 施工域（同 #5 纪律） |

红相位 typecheck 口径：静态 import 未建模块产生 TS2307/TS2305 属预期红噪声（tsconfig 含全 src——测试参与类型检查）；不得以删测试/去 import 方式消除（测试完整性反作弊门第 1/2 类）。

## 6. 反作弊自检结论（测试完整性纪律五项）

1. **无空洞断言**：逐条排查「恒真断言」——初稿三处风险已修复并复跑验证：① #4 插入序用例随机 id 假红（修复）后在红相位空转，补「custom 段在位」判别力前置 → 现红（正确）；② #4 空 custom 用例同病，补阳性对照前置 → 现红；③ #4 清空用例红相位「本就没写入」空洞绿，补 create 落盘先决断言 → 现红；④ #5 缺省钉死用例补既有输出面（title/body）前置自证。全文件无 expect(true) 形态、无仅快照断言。
2. **非快照Only**：零 toMatchSnapshot/toThrowErrorSnapshot——全部为行为断言/结构断言/精确值断言（权重表逐格、字节级往返、错误码+中文消息关键词）。
3. **错误/边界/超时分支穷尽（vs §11 坑）**：边界——500/501 码点、20/21 键、64/65 字符键名、1e15 上界、4 码点碎句界、retention 1/99 界、maxChars 8/160、三级 tie-break；错误族——ENOSPC/EPERM/EACCES/ENOTDIR/NotFoundError/ConflictError/ValidationError 分类披露、损坏 JSON/结构非法 ×4 隔离、编辑锁三门禁；超时/时序——fake timers 30s tick、跨日/跨周重试、同周期去重、mtime 毫秒保全。
4. **断言 ↔ EARS 1:1**：§4 映射表逐条款对齐；EARS 无反向缺项（C91-①②③④/C83-①②④/C88-①②③/C92-①②③④/C110 五条款全覆盖）；测试侧超出 EARS 的增补（如 tie-break、终表完整性自证）均标注设计出处（§4.2/§1.6）。
5. **可追溯命名**：describe 一律「特性 ID + 契约出处」前缀（C110/C91/C83/C88/C92/批 1）；it 标题含场景与断言意图；断言消息含中文场景 + 设计条款引用（禁「应该如此」空洞文案——逐条含「为什么」）。
6. **同义反复填充**：零「重复实现逻辑」式断言（如自算自比）；词法剥离自检 ×3 为扫描面界定正确性的独立自证（防假绿/假红），非产品逻辑复述。

## 7. 已知缺口披露（需 rig 人工/Phase 4 e2e 验证的面）

| 缺口 | 原因 | 验证途径 |
|---|---|---|
| C110 视觉走查（暗色对比/960px 三档/narrow 窗竖排） | 无 jsdom——渲染层断言为源码级结构断言（仓库先例） | rig 双档截图 + 960px/1024×600/1280×720 走查（system-design §8 步骤 1/6） |
| C88 面板 Esc 序表插位/焦点归还/互斥组第五成员行为 | 渲染层交互面（store.ts setViewerPanel 组语义） | rig 手工走查（§4.5 四处同步纪律清单） |
| C92 首算分片调度器（分片大小 10/片间让出/进度节流泵 ≥2s/取消语义） | main/summary-scheduler.ts 编排面——单测注入成本高，进度泵经既有 kb:changed | rig/e2e（spec §12「改正文→摘要重算」人工走查） |
| C92 读侧 mtime 比对（note:read 详情路径同步重算） | 跨 note:read 编排 + stat 时序——单元面已钉 sourceMtimeMs 字段保全 | rig e2e + Phase 4 集成 |
| C92 手动优先链渲染呈现（列表卡「自动生成」标注/降级 snippet 隐藏） | 渲染层消费面（§5.3 优先表） | rig 走查（§8 步骤 5） |
| C88 增量服务（core/related-notes-service.ts 失效联动/懒重建） | 架构落位清单在列但任务书测试范围外（纯函数面已钉） | Phase 3 施工后补 core 服务测试（编排者登记） |
| C83 思源同步兼容直接断言（自定义键不入 noteFingerprint） | siyuan-sync-planner 指纹面为受保护基线（192 例零弱化间接守护）；直接断言需同步引擎夹具 | §3.6 表设计已实证 + Phase 4 e2e（§8 步骤 3「思源指纹前后全等」） |
| MCP list_trash customAttributes 一致性 | 回收站种子构造复杂（快照回收站条目）——toSummary 同源键由 list_notes 用例代表 | Phase 3 施工后顺带验证（§3.7「顺带一致」） |
| C92 选句公式读法方差 | score 公式实现读法（Σ 去重频次 vs 逐现计）存在窄边距——夹具已选双读法同向样本（词频用例 3.75/5.25 均胜）+ 主钉样本边距 ≥20%；首句加成/标题加权用例为读法敏感（设计文本锁定为据） | Phase 3 转绿时若边距样本翻红——对照 §5.1 步 4 公式文本协调，不得弱化断言 |
| 批 2 长尾站点清零（P0-1 区外字形全量） | 编排者中转①：批 1 名单 20 站点为限；豁免登记册已含批 2 过渡条目 | 批 2 结构断言 |

## 8. 契约口径与决策记录

- **D-1（API 契约来源）**：初稿三文件曾按 QA 提案 API（computeRelatedNotes/buildSummary/attrs 键）先写；system-design §4.1/§5.1/§3.7 锁定后全量重写为 buildRelatedIndex/scoreRelated、extractSummary、customAttributes——测试契约以 system-design 锁定文本为唯一依据，QA 提案面全部废弃（无残留）。
- **D-2（编排者中转② tokens.test NEW_TOKENS 增补 advisory——QA 落仓版决定）**：不触碰 tokens.test.ts（硬约束「严禁修改既有测试」）；三枚 --icon-size token 改由 #1 icon-governance.test.ts global.css 分区断言钉死（--icon-size-sm/md/lg = 16/20/24px，红相位预期红）；NEW_TOKENS 名单同步更新留给 Phase 3 施工域走编排者协调。
- **D-3（C92 进度口径，编排者中转④）**：进度披露零新频道——kb:changed + note:list summaryGen 字段；#9 推送频道 7 条守护 + #8 invalidateChanged 进度标记路径 no-op 用例双向钉死。front-matter summary 写回方案红线级否决——#8 红线用例（笔记文件字节全等）钉死 .kbmeta 侧车唯一口径。
- **D-4（C110 迁移名单终口径，编排者中转①）**：20 站点 = 动作行 8 + 空态 11 + 置顶行标 1（ItemList.tsx U+2605，C-1 批准）；图标名 17（DESIGN.md §1.3 十五 + network/sliders-horizontal 两新增）；#1 终表完整性自证（8+11+1）防名单漂移。站点 16 码位以实跑扫描为准（U+1F4D6，§1.6 表 U+1F3D6 为笔误——DESIGN.md §1.3 行 14 佐证，测试文件头注登记）。
- **D-5（豁免登记册口径）**：扫描正则 = SKILL P0-1 原样（任务书指定）；uiux §4.1 扩展区不属 P0-1 的批 1 字形（U+27F2/U+25CE/U+21D7）由 §1.6 终表逐站点码位断言覆盖（表比正则更严）；批 2 过渡字形入登记册（登记码位与批 1 名单零交集用例守反作弊面）。
- **D-6（分文件跑口径）**：本轮全量 `npx vitest run` 单次通过（7.92s，未超时无需分文件）；分文件跑仅用于红绿状态解析（JSON reporter --outputFile + node 解析脚本，临时脚本落 os.tmpdir 不入仓）。

## 9. RoleVerdict 证据锚点（见交付消息）

测试产物：§3 清单 9 文件；台账：§2/§4/§5；自检：§6；缺口：§7；决策：§8。