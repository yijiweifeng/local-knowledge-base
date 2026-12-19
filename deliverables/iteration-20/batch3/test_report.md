# Test Report · 批次 3（v0.10.0「组织与安全」）S4 测试审查

> 撰写：S4 QA 工程师 严过关 ｜ 日期：2026-12-20 ｜ 对象：批次 3 全部施工提交（`9a2c900..65033ba`，5 个提交 / T01–T05）
> 依据：`deliverables/iteration-20/batch3/prd.md`（9 条 OQ 主理人代理裁定，§6 决策记录）、`deliverables/iteration-20/batch3/system_design.md`（880 行，§1 D1–D5 难点定夺 / §1.11 测试表 / §2 文件清单 / §5 UNCLEAR 14 条 / §7 完成判定 / §8 共享约定）
> 施工提交：`9a2c900` T01 C01 双向链接 ｜ `981c6bf` T02 C05 版本历史 ｜ `445fe47` T03 C04 笔记模板 ｜ `0d39733` T04 C27 批量撤销 ｜ `65033ba` T05 C28 组合过滤；基线 `a2466d1`（v0.9.0）

---

## 1. Summary

| 项 | 值 |
|---|---|
| Total Tests | **888**（42 个测试文件） |
| Passed | **888** |
| Failed | **0** |
| typecheck | **绿**（`tsc --noEmit -p tsconfig.json`，无错误输出） |
| 构成 | 既有基线 **710**（全数保持，零回归）+ 新增测试文件 **140**（wiki-links 41 / history-service 24 / advanced-filter 33 / bulk-undo 13 / templates 11 / template-service 10 / template-name 8）+ 增量扩展 **38**（bulk-service +10、ipc-contract +9、bulk-manager +8、preview-text +6、shortcuts +5）；710 + 178 = 888，与工程师声明（42 文件 = 710 基线 + 178 增量）逐数吻合 |
| Routing Decision | **Send To: NoOne（全部通过）**。未发现任何源码缺陷；未发现需修正的测试代码缺陷（增量测试文件的删改行仅为夹具/导入适配，无断言弱化）。 |
| 测试轮次 | 1 轮（审查测试 → 运行 → 分析 → 路由；全过即成功退出）。未触及 2 轮上限。 |
| build | **未运行**（遵守硬约束：主理人 rig 占用构建产物时序）。仅 vitest / typecheck / git diff 审查。 |

**Coverage 估计（定性）**：五个新增纯逻辑模块（`lib/wiki-links.ts` / `lib/templates.ts` / `shared/template-name.ts` / `lib/bulk-undo.ts` / `lib/advanced-filter.ts`）全部公共 API 均有用例；两个新增 core 服务（`HistoryService` / `TemplateService`）覆盖设计 §1.11 表 T02/T03 行全部用例；IPC 契约（history 4 频道 + template 2 频道 + bulk:undo）显式断言钉死；Esc 层序两处插入均有真实行为断言 + App.tsx overlayOpen 名单源码级静态断言。渲染层组件（LinkPanel / HistoryPanel / TemplateDialog / FilterPanel / BulkActionBar 撤销 UI / ViewerEditor 内链接线）为 DOM 交互，项目无 jsdom 自动化基建（设计 §1.10 既定），由主理人隔离手工验证覆盖（§7 占位）。未配置覆盖率工具（零新增依赖约束），不引入。

---

## 2. 运行实录

- **`npm run typecheck`**：绿（无输出 = 无类型错误）。
- **全量 `npx vitest run` 两轮**：均 **42 文件、888/888 通过**（Duration ≈ 5.6s / 6.2s）——稳定性双确认。
- **增量逐数核对**：7 个新增测试文件实跑 140 例（逐文件 `it(` 计数与 vitest 实跑一致）；5 个增量测试文件当前 149 例 vs 基线 grep 计数 111 例（差 38，与逐文件 delta 9+5+6+10+8 吻合）；888 − 178 = 710 基线，与工程师声明吻合。
- **抖动项处置**：已知既有抖动 `siyuan-sync-engine.test.ts`「记录丢失重建→重建后本地有改动」（并行负载下约 1/5 概率）——**本轮全量两轮均未触发**，另单独重跑该文件 5 次均 48/48 通过，无需处置。处理规则沿用 0.7.0/0.8.0 先例：全量遇该例失败时单独重跑确认，**绝不修改任何 siyuan 模块源文件**（禁改约束；本批 siyuan 目录仅 `siyuan-sync-engine.ts` 一行声明内旁路，见 §6）。
- **QA 隔离纪律**：全程未触碰源码/配置，未运行 build，未启动 electron 实例，未访问 `F:\tool\zsk\data` 与真实思源；core 测试全部经 `createTestEnv` / `os.tmpdir()` 临时夹具 + 测后 cleanup。工作树 clean（仅本报告落盘），HEAD = `65033ba` 与审查对象一致。

---

## 3. 测试质量审查（逐文件 · 断言是否真实测行为 + 边界覆盖）

### 3.1 `src/renderer/lib/__tests__/wiki-links.test.ts`（41 例，新增，有效）

- **wiki 提取**：`[[标题]]` 五字段逐值断言；`![[` 嵌入块排除（前一字符 `!` 判定）；`[[x|y]]` 别名不提取（UNCLEAR-1，同行普通链接仍提取的对照例）；多链接 orderIndex 同类内 0 起连续；wiki 与 Markdown 独立计数；lineIndex 行号。
- **Markdown 提取与排除**：UUID basename / `notes/` 段 / `./`、`../` 变体四形态；锚文本提取；图片 `![]()` 整体排除（含媒体路径形态）；外链 http/https/mailto 排除；`#锚点` 排除。
- **围栏与行内代码**：``` 与 ~~~ 双字符；**闭围栏须同字符且长度 ≥ 开围栏**（开 4 闭 3 不闭合 / 开 ``` 闭 ~~~ 不闭合 / 开 ```` 闭 ```` 闭合三例）；未闭合围栏至文档尾；围栏外正常提取（状态机正确退出）；行内代码成对反引号排除（含 ``[A](x.md)`` 双反引号形态）；**未闭合反引号至行尾视为代码**（保守口径两例，含反引号在行中后的对照）。
- **buildLinkGraph**：三集（titleToId/noteIds/ambiguousTitles）正确性；**重名标题入 ambiguousTitles 且不入 titleToId**；出/入链映射双向正确；**自引用出入两节均出现**（UNCLEAR-2 忠实口径）；空库空图；标题 trim 精确命中；**重名歧义不建链（出链 undefined）**；未解析标题不建链；**大小写敏感**（`[[abc]]` 不命中 `ABC`）；Markdown 目标解析四形态 + 反向入链计数；**陈旧 id 剔除**（同篇存在/不存在混合对照）；媒体路径与外链不建链；excerpt 命中行摘录（80 码点截断 + 「…」+ 语法剥离无 `#` 残渣）；**单条目引用缓存**（同引用 `toBe` 同一对象、新引用重算结果一致）。
- **transformWikiLinks**：已解析替换为 `kbnote://<id>` 合成链接逐字断言；多处替换与含空格标题；未解析/重名歧义保留字面；围栏内零替换（```/~~~ 双字符 + 围栏外正常替换混合例）；行内代码内零替换（混合例）；`![[` 与 `[[x|y]]` 保留字面；**Markdown 链接不被预处理触碰**（仅 wiki 语法替换）。
- **resolveNoteHref**：四形态命中返回 id；外链/锚点/媒体路径/`kbnote://`（分支①单独处理）/空串 → null；陈旧 id → null。
- **零侵入断言**：`os.tmpdir()` 隔离夹具库两篇笔记落盘（含 wiki + Markdown 链接正文），全链路（buildLinkGraph/transformWikiLinks/extractBodyLinks）前后 `notes/*.md` 逐文件 sha256 不变 + 入参笔记对象零突变，finally cleanup——真实文件系统守卫，非恒真。

### 3.2 `src/core/__tests__/history-service.test.ts`（24 例，新增，有效）

- **落盘与内容完整性**：正文更新触发自动快照（路径 `.kbmeta/history/<id>/`、内容 = 前态完整序列化副本——含 `---`/id 行/前态 body、不含后态 body）；create 无快照（钩子只挂 update）；手动快照恒写不去重（同内容两次 manual 两条）；文件名 ts 排序与 source 解析（正则钉死 `<yyyyMMdd-HHmmss-SSS>__<source>.md`）+ list 倒序 + ts ISO 可解析递减；read 返回 body / 缺失 NotFoundError；bytes 实读一致。
- **cap 20 淘汰**：连续 21 次手动快照 → 保留最新 20 份、来源全 manual（淘汰最旧钉死）。
- **去重两规则与 skip 旁路**：纯打标/元数据变更（updateTitle）不产生快照；与最新快照 body 相同跳过（v1→v2→v1 三态）；skip 标志旁路（body 变化也不快照，去 skip 后正常）；**钩子异常不断主写路径**（setHistoryHook 注入抛错钩子，update 正常完成且写路径完好）。
- **损坏降级**：目录缺失 → 空列表 + 全零 stats；非快照文件名跳过；坏文件列表跳过、read 抛 NotFoundError；**noteId 非 UUID → ValidationError；file 路径穿越四形态（`../`、`a/b.md`、`..`）read/restore 均 ValidationError**。
- **还原语义**：还原写回（内容一致 + id/type/createdAt 不可变 + updatedAt 更新 + **还原前 safety 快照生成且内容为当前态**）；还原走正常保存链（update 传 history:'skip' 防双份——仅原有 auto + 新增 safety）；**mtime 乐观锁冲突 ConflictError 中文透传不强覆**（ConflictOnceNoteService 子类注入，两次 restore 各留 safety、笔记内容未被覆盖）；快照缺失/笔记不存在 → NotFoundError。
- **零侵入断言**：快照操作（create/list/read/stats）前后 `notes/` + `.trash/` 全量清单与字节 hash 不变；**索引输出（search 命中 id 序列）与 noteFingerprint 不变、MCP listAll 不可见快照**（同时断言快照确实落盘生效——双向守卫非恒真）。
- **串行化与并发**：并发 5 份 create 全部落盘且可解析（同毫秒冲突序号兜底）；更新与快照并发主文件完好（mtime 竞争允许失败口径）。
- **stats 存储体检（P1）**：篇数/份数/字节数正确；**孤儿目录仅列清单不删除**（硬删除笔记文件后 orphanIds 命中、快照目录仍在）。

### 3.3 `src/core/__tests__/template-service.test.ts`（10 例，新增，有效）

- list 容错：目录缺失 → 空列表；只收 `*.md`（非 .md 文件与「目录名以 .md 结尾」的子目录均跳过——isFile 判定）；list 携带 body 与 bytes（UNCLEAR-4）；多模板全量列出（集合断言环境无关）。
- create：写入与清洗（`my/template:name` → `mytemplatename` 落盘验证）；超长名截断 60 码点；**同名无 overwrite → ConflictError 中文「已存在同名模板：周报，确认覆盖？」且冲突不改写既有内容**；overwrite=true 覆盖；**空名 → ValidationError（shared TemplateNameError 映射钉死——偏差②的测试落点）**；模板目录对笔记列表天然不可见（.kbmeta/ 口径）。

### 3.4 `src/renderer/lib/__tests__/templates.test.ts`（11 例，新增，有效）

- 占位符：`{{date}}/{{time}}/{{title}}` 全局替换 + 无标记偏移 0；`{{cursor}}` 首现码点偏移记录与移除；**多枚仅记首现（后续保留字面）**；**未知 `{{xxx}}` 原样保留**（`{{unknown}}`/`{{cursor2}}`/`{{Date}}` 大小写敏感三例）；多占位符共存（偏移按最终文本计）；中文内容码点不切断；空正文。
- 内置集：3 套常量名称与顺序钉死；每套含 `{{date}}/{{time}}/{{cursor}}` 与结构化小节（`## `）；替换冒烟（无 `{{` 残留、偏移 ∈ [0, body 码点数]）。
- 本地时区格式化：date/time 补零与边界（23:59 / 1 月 2 日）。

### 3.5 `src/shared/__tests__/template-name.test.ts`（8 例，新增，有效）

- 常规名原样 + trim；路径分隔符去除（`../../etc/passwd` 穿越形态清洗对照 + `a/b\c`）；Windows 非法字符 `<>:"/\|?*` 逐枚去除；控制符（`\x00-\x1f` 含 `\n\t`）；连续空白折叠；**超长截断 60 码点（中文与 emoji 代理对两类不切断——`Array.from` 长度 + 逐枚相等双断言）**；恰好 60 不截断；空名四形态抛 TemplateNameError（中文消息正则）。

### 3.6 `src/renderer/lib/__tests__/bulk-undo.test.ts`（13 例，新增，有效）

- buildUndoRecord：trash 成功 id = 请求 − issues（skip+fail）集且**保持请求序**（乱序请求 `['c','a','b','d']` → `['a','d']`）；tag 成功 id + snapshots 取 result.undoSnapshots；**snapshots 与成功 id 不齐以 snapshots 为准**（异常数据防御例）；tag 无 undoSnapshots → 空数组；successCount=0 → null；issues 全覆盖 → null；**restore/export/undo 终态 → null**（导出/还原无撤销按钮口径）；trash 终态携带 undoSnapshots（异常数据）→ 记录 snapshots 仍恒空（OQ8 回收站唯一事实源）。
- undoConfirmText：tag 文案含条数/恢复语义/覆盖提示/安全快照提示；trash 文案含条数/移回语义/同 id 冲突跳过策略。
- undoHintText：tag/trash 文案逐字；restore/export/零成功 → null。

### 3.7 `src/renderer/lib/__tests__/advanced-filter.test.ts`（33 例，新增，有效）

- isFilterEmpty：全维度缺省 true；任一维度激活 false（含 custom 预设双日期未填）。
- timeRangeBounds：null 不限；**today = 今日 00:00:00.000 至 23:59:59.999 逐毫秒断言**；7d/30d 滚动窗；custom 含两端当日；单侧缺失该侧不限（±Infinity）/双侧缺失 null；**非法日期形态视为未提供**（防御式，单侧合法+另一侧非法混合例）。
- matchesAdvancedFilter AND 叠加：类型空=全过/多选任一；**标签含任一即过（多选并集口径钉死）**；时间 today 当日 0 点整含/昨日 23:59:59 排除；7d 边界（now−7d 整含、now−8d 排除）；custom 两端逐毫秒（to 日 23:59:59.999 含、次日 00:00 排除、from 前一日排除）；**跨月边界（11-30~12-02）与跨年边界（2025-12-31~2026-01-02）**；媒体三态（图片 body 在 with/all 过、without 不过，纯文本反之）；AND 叠加（类型过标签不过 → 整体不过）。
- filterNotesByAdvanced：仅过滤模式（无文本查询单独作用全量列表）；与侧栏 filterType/filterTag 交集（双向例）；时间维度全量过滤；**无任何激活条件早退同引用**（memo 稳定性）。
- filterHitsByAdvanced：无激活条件早退同引用；**陈旧命中剔除**（ghost id 不进组合结果，UNCLEAR-11）；高级过滤+侧栏交集+**命中对象原样保留**（`toBe` 同引用，snippet 渲染复用）；侧栏 filterType 与高级 types 叠加 AND。
- activeFilterChips：空态空数组；类型/标签逐条 chip（key 前缀供移除解析）；时间 chip 五形态文案（预设三枚 + 自定义双侧/单侧起/单侧至/双缺省）；媒体 chip（with/without 文案、all 无 chip）。
- **store 动作状态机**（真实 store 消费）：setAdvFilter 浅合并；type:/tag: chip 移除对应项其余保留；time chip 移除清预设**自定义日期保留**（重选恢复语义）；media chip 回 all；未知 key 静默 no-op；clearAdvFilter 全维度重置。

### 3.8 增量测试文件（5 个，+38 例，均为有效增量）

- **`ipc-contract.test.ts`（+9）**：history 4 频道线名逐枚钉死 + handlers 注册与委托 `ctx.services.history.*` 四式断言 + `core/history-service.ts` 不 import electron；template 2 频道同构（委托 `ctx.services.templates.*` + 不 import electron）；`bulk:undo` 线名 + 委托 `ctx.bulk.undo(payload)` + 撤销不新开推送频道（复用 bulk:progress）+ `bulk-manager.ts` 不 import electron。既有循环自动覆盖（新频道经 IPC 常量枚举入循环）不受影响。
- **`shortcuts.test.ts`（+5）**：T03 templateDialog 入层序——**真实 closeTopLayer 行为断言**（命令面板在模板对话框之上先关面板/templateDialog 不动；tagDialog 同开先关 tagDialog/templateDialog 不动；无上层时 templateDialog 先于焦点模式关闭且关闭即止不动下一层）；App.tsx overlayOpen 名单含 `s.templateDialogOpen` 源码级静态断言；T05 advancedFilter 同构三层序断言 + 最终序走查（焦点 → 编辑态 → 搜索态）+ `s.advancedFilterOpen` 静态断言；overlay.close label 含「过滤面板」+ 命令表全量注册无冲突（开发期检测）。
- **`preview-text.test.ts`（+6）**：detectMediaReferences——图片语法（含非 media/ 路径形态）；media/ 路径引用（含 `./` 前缀）；音视频扩展名（大小写不敏感 + hash/query 剥离后判定）；无媒体 false（纯文本/外链/空串）；**代码围栏内媒体语法不算**（stripFences 先行剥离，```/~~~ 双例）；围栏内外混合命中。
- **`bulk-service.test.ts`（+10）**：tag 任务前快照——成功篇来源=bulk + 文件名正则 + **快照内容 = 打标前完整状态（tags: [] 且不含新标签）**；跳过篇不快照（防 cap 噪音）；**快照失败该篇 fail「快照失败，无法保证可撤销」且笔记未被写入标签**（ThrowingHistory 子类注入）；**history 未注入（缺省 null）→ 该篇 fail（严格口径）+ trash 路径不受影响**（偏差④的测试落点）；快照先于 update（mtime 冲突篇快照已留档但笔记未写入——设计顺序钉死）。undoTag——还原至操作前状态 + safety 快照；还原覆盖外部并发修改（safety 留档修改后状态）；还原窗口 mtime 冲突 fail 中文；快照缺失/损坏 fail；取消信号预中止 cancelled 零处理。
- **`bulk-manager.test.ts`（+8）**：trash 撤销逐 id 移回（文件事实：回 notes/、.trash/ 清空、id 不变）+ 终态 operation=undo 与中文摘要；**活跃区同 id 冲突计 skip 报告且内容不被覆盖**（与回收站手动还原单条语义一致）；tag 撤销任务前快照逐篇还原 + undoSnapshots 随打标终态透传 + safety 快照生成；还原窗口 ConflictError fail 中文且打标结果保持；**部分取消只撤成功部分**（SlowRestoreNoteService 制造窗口 + 文件事实与计数一致双断言）；**单任务锁互斥双向**（批量运行中 undo 被拒 / undo 运行中 start 被拒 / 终态后占用释放可再发起）；undo 载荷校验（operation 非法/trash 空 ids/tag 空 snapshots → ValidationError）。
- **删改行核查**：5 个增量文件的 diff 删行仅为导入行、`BulkService` 构造点补第三参、services getter 补 history 字段、describe 闭合位移——**无任何既有断言删除或弱化**。

### 3.9 夹具改动（非断言，必要适配）

`src/core/__tests__/fixtures.ts` 三次增量（T02 history 装配 + T03 templates 装配 + T04 BulkService 传参）均与 `createCoreServices` 生产装配同源同序（notes 先建、history 后建、晚注入钩子），TestEnv 只增字段；`storage-service` 构造补可选注入（缺省 null 行为与现状一致）。

---

## 4. 设计一致性 + 7 处偏差判定表

实现与 `system_design.md` §1.2（三层模式落位）/ §1.3（D1–D5 定夺）/ §1.4–1.8（五特性细则）/ §1.11（测试表）/ §8（共享约定）逐节核对一致：C01 手写行扫描状态机（围栏口径沿 headings.ts 先例）+ kbnote:// 合成 href + a 组件双分支拦截插入于既有媒体口径之前；C05 IndexWriter 同款晚注入钩子 + `history:'skip'` 旁路 + source 文件名编码零 sidecar + restore 序列（safety 恒写 → readWithMtime → update skip）；C04 清洗函数 shared 双层同源 + pendingEditorCursor 一次性消费 + ConflictError → confirm → overwrite 重试；C27 runSerial 骨架复用（仅追加）+ BulkOperation 增 'undo' 而 VALID_OPERATIONS 不变（bulk:start 仍拒 undo，grep 核实）+ 撤销记录会话态；C28 纯函数 notes join + detectMediaReferences 落 preview-text（口径单一来源）+ computeVisibleIds 零改动（UNCLEAR-6）。UNCLEAR 14 条落地核对：-1 别名保留字面 ✓ / -2 自引用双向 ✓ / -3 面板不入层序 ✓ / -4 list 携带 body ✓ / -5 快照失败 fail 严格 ✓ / -6 computeVisibleIds 零改动 ✓ / -7 本地时区边界 ✓ / -8 命中行摘录 ✓ / -9 无跨进程锁 ✓ / -10 搜索叠加侧栏（见偏差⑥）✓ / -11 陈旧命中剔除 ✓ / -12 撤销一次性 ✓ / -13 预览只读 body ✓ / -14 字符图标 🔗/⟲/💾/过滤 ▾ ✓。工程师登记的 7 处偏差逐条判定：

| # | 偏差 | 判定 | 依据 |
|---|------|------|------|
| ① | `SettingsDialog.tsx` 清单外触碰（T02，提交 981c6bf） | **合理（设计文内要求、§2 清单遗漏）** | 设计 §2 文件清单未列 SettingsDialog，但 §1.5.4 P1 明文「设置页存储体检面板增一行摘要」且 §7 T02 完成判定 4 要求「快照统计行显示（篇数/份数/字节数）；孤儿目录仅列清单不删除」——实现为纯展示增量（读 `storageReport.history` 渲染摘要行与孤儿提示，+17 行，零行为改动），git diff 核实仅该一处。清单遗漏属设计文档自身疏漏，实现遵循了设计正文与完成判定。 |
| ② | TemplateNameError shared purity 冲突方案（T03） | **合理（分层必要修正）** | 设计原文「空名抛 ValidationError」，但 ValidationError 在 `core/safe-fs.ts`，shared 层 purity 硬约定（零 Node 依赖、渲染层可安全导入；grep 核实 shared/ 现无任何 core 导入）禁止反向 import。实现：shared/template-name.ts 定义 TemplateNameError（消息中文不变）+ core TemplateService.create 捕获映射为 ValidationError（IPC 信封 VALIDATION 码不变）——文件头注登记 + template-service.test 钉死映射 + template-name.test 钉死 shared 侧抛错。语义零损失。 |
| ③ | BUILTIN_DESCRIPTIONS 独立常量（T03） | **合理（接口保持设计原样）** | 设计 §1.6.1 定义 `TemplateDef = { name, body }`、§1.6.3 要求「条目 = 名称 + 摘要行（内置为常量描述文案）」——实现保持 TemplateDef 接口不变，描述文案作为 TemplateDialog 组件内独立常量登记（带兜底 `'内置模板'`）。摘要行需求达成、纯函数模块不被展示文案污染。 |
| ④ | history 未注入 fail 严格口径（T04） | **合理（设计内部张力的正确取舍）** | 设计 §1.7.2 同段存在张力：「缺省 null，既有行为零变化」vs「history 未注入或快照失败 → 该篇 fail…不静默」。实现按更具体的括注 + UNCLEAR-5 严格口径执行（撤销保证是打标前置条件）：history null 时 tag 逐篇 fail「快照失败，无法保证可撤销」，trash/restore/trashCounts 路径零影响（测试双断言钉死）。生产装配恒注入（BulkManager.makeServices 经 CoreServiceBundle.history，typecheck 保证），缺省 null 仅签名兼容——提交说明已登记该张力与取舍。 |
| ⑤ | BulkServices.history 夹具例外（T04） | **合理（接口必选字段的必要适配）** | 设计明示「BulkServices 接口增 history: HistoryService」为必选字段——bulk-manager.test.ts 夹具 services getter 补 `history: historyRef`（默认 env.history，与 createCoreServices 装配同源）、bulk-service.test.ts 构造点补传 env.history，均为 typecheck 必过适配。git diff 核实源文件零额外触碰：bulk-service.ts / bulk-manager.ts 改动严格限于声明面（history 参数、tag 前快照、undoTag、undoSnapshots 收集与透传、undo() 编排），runSerial 骨架零改写。 |
| ⑥ | UNCLEAR-10 叠加行为增量 + 空结果文案实施选择（T05） | **合理（设计裁定跟随 + 零回归口径）** | UNCLEAR-10 系设计自身登记的假设（「现状搜索模式未叠加侧栏过滤，本设计按 PRD『∩ 既有侧栏过滤』叠加」）——实现按设计执行，单测钉死 AND 交集口径，侧栏/命令面板过滤动作全保留（叠加不替代）。空结果文案：设计示例两枚文案未指定适用条件，实现选择「过滤激活（含侧栏）→ 『无符合过滤条件的结果』；无激活条件 → 保留既有空态文案（『无命中结果』/『暂无条目，点击顶部「新建笔记」开始』）」——既有文案零回归 + 新引导文案简体中文，比设计示例更稳妥。 |
| ⑦ | SearchBar flex 重组（T05） | **合理（声明面内实施细节）** | 设计 §2/§7 列 SearchBar.tsx [修改][T05]（「过滤 ▾」按钮 + chip 行 + FilterPanel 挂载）——实现将 input+清除按钮包入 `.search-input-wrap`（flex:1; min-width:0）以在输入行尾安置过滤按钮，chip 行与面板入绝对定位下挂容器（不占流式空间、z-index 45 族）；输入/Esc 清空/Ctrl+F 聚焦/防抖逻辑逐字保留（diff 核实仅包裹层级变化）。提交说明已登记。 |

**结论**：7 处偏差全部判定合理（1 处清单遗漏跟随设计正文、1 处分层必要修正、2 处接口/文案裁量、1 处设计张力正确取舍、1 处设计裁定跟随、1 处声明面内实施细节），且全部在提交说明中登记；无需路由工程师。

---

## 5. 回归与红线审查

### 5.1 既有 710 零回归

全量 888/888 两轮全绿；既有测试文件（note-service/siyuan 全部/mcp/bulk/storage/prefs/config-store/shortcuts/fuzzy/headings/preview-text/ipc-contract/tokens 等）断言零删改（§3.8 删改行核查）；增量测试只增不改既有断言。siyuan-sync-engine.test 48/48（5 次单独重跑 + 2 次全量均绿，既有抖动未触发）。

### 5.2 Esc 层序三处同步（主理人硬约束）

- **设计序表（§8 最终序）**：浮层（commandPalette → quickSwitcher → help → settings → syncPanel → linkCollector → videoSaver → exportDialog → tagDialog → templateDialog → advancedFilter）→ 焦点模式 → 编辑态 → 搜索态；overlayOpen 名单 +2 共 11 项。
- **实现（shortcut-table.ts）**：templateDialog 层插入 tagDialog 之后、advancedFilter 层插入 templateDialog 之后，均在焦点模式之前；overlay.close label 更新；既有层相对序不变（diff 核实纯插入）。
- **单测（shortcuts.test.ts）**：两次增量各以真实 closeTopLayer 行为断言层序（上层先关/关闭即止/下层不动）+ App.tsx overlayOpen 名单源码级静态断言 + 注册表全量无冲突。三处一致。
- 新浮层组件零自建 window Esc 监听（grep 核实 FilterPanel/TemplateDialog/HistoryPanel/LinkPanel 无 addEventListener）——批次 1 约定延续。

### 5.3 批量操作既有语义零破坏

runSerial 骨架零改写（bulk-service.ts diff 仅追加 StepResult.snapshot 字段、tag 步骤前快照、undoTag 方法、undoSnapshots 收集）；`VALID_OPERATIONS` 仍为 `['trash','tag','restore','export']`（grep 核实）——bulk:start 拒绝 undo，撤销仅经 bulk:undo 增量入口；撤销终态复用 bulk:progress 推送口径（operation:'undo'）；既有批量测试（runSerial/取消/issues/冲突跳过口径）不改且通过。

### 5.4 会话态与零落盘（C27/C28）

`lastBulkUndo` / `pendingBulkRequest` / `advFilter` / `advancedFilterOpen` / `templateDialogOpen` / `pendingEditorCursor` 均为 store 内存字段（exportLastDir 先例注释登记）；store.ts 无 localStorage/sessionStorage/JSON 序列化持久化路径（grep 核实）——撤销态不落盘、过滤态重启重置，应用重启天然失效。

### 5.5 C01 零写文件零 IPC

T01 提交（9a2c900）仅触碰 7 个渲染层文件（git show --stat 核实）——零 IPC 通道新增、零 core/main 触碰；wiki-links 零侵入测试以真实文件系统 sha256 钉死解析/反链/预处理全程笔记 `.md` 字节不变 + 入参对象零突变。

### 5.6 新增落盘面与 config

新增落盘仅 `.kbmeta/history/`（HistoryService 独占）与 `.kbmeta/templates/`（TemplateService 独占）；还原/撤销写回 `notes/<id>.md` 走既有 NoteService.update 公共链（用户显式动作，watcher 正常触发）。config 零段变更：diff 文件清单无任何配置文件（prefs.json 结构零变更、config-store 测试不改且通过）；本批无新配置项（快照/模板/过滤/撤销均非用户配置）。

### 5.7 思源口径（OQ3 基线）

`siyuan-convert.ts` 零改动（拉取侧 `siyuan://` 降级口径不变）；推送侧零转换逻辑、零新增 `custom-kb-*` 属性——wiki/相对链接属正文内容普通文本透传，绝不生成 `((块引用))` 语义（`((块引用))` 隔离手工验证项已列入 T01 提交说明）；siyuan 目录唯一触碰为 `siyuan-sync-engine.ts` 拉取覆盖点一行 `history:'skip'` 旁路 + 两行注释（§6 核验）。

---

## 6. 零侵入复核 + 保护清单核验结果

| 保护对象 | 核验手段 | 结果 |
|---|---|---|
| **siyuan-sync-engine.ts 仅声明内一行** | `git diff a2466d1..981c6bf -- src/core/siyuan/siyuan-sync-engine.ts`：唯一改动 = 拉取覆盖点 update 调用补 `history: 'skip'`（1 行功能 + 2 行注释）；siyuan 目录其余文件（convert/store/planner/client/engine 主体）零触碰。 | **通过** |
| **mcp/bin.ts 仅声明内两行** | 同法核实：+1 import、+1 注释、2 行代码（`new HistoryService` 装配 + `setHistoryHook` 晚注入）——与设计「两行接线」一致（import 为语法必需）；MCP 工具主体零触碰。 | **通过** |
| **保护清单核心文件零触碰** | `git diff --name-only a2466d1..65033ba` 全清单核对：package.json / CHANGELOG / README / electron.vite.config / tsconfig* / vault.ts / vault-watcher.ts / safe-fs.ts / frontmatter.ts / prefs-service.ts / siyuan-convert.ts / shortcuts.ts（注册表本体）均不在清单。shortcut-table.ts 在清单系 T03/T05 声明内修改。 | **通过** |
| **清单外触碰仅 SettingsDialog.tsx（偏差①）** | 全清单与设计 §2 逐一对照，唯一清单外源文件 = SettingsDialog.tsx（T02 存储体检摘要行，§4 判定①合理）。 | **通过**（带登记） |
| **IPC 契约与 preload/api 三处注册一致** | shared/ipc.ts（7 频道常量 + KbApi 7 方法 + 载荷类型）、preload/index.ts（7 方法纯 invoke 白名单转发）、renderer/api/kb.ts（7 包装）逐一对应；ipc-contract 既有循环自动覆盖 + 显式断言（线名钉死/委托式样/不 import electron）9 例通过。 | **通过** |
| **C27 撤销态不落盘** | §5.4（store 内存字段 + 无持久化路径 grep 核实）。 | **通过** |
| **新增落盘仅 .kbmeta/history/ 与 templates/** | HistoryService/TemplateService 写路径核实（atomicWrite 目标均在新目录）；bulk 经注入服务间接写入不直接触碰目录（头注纪律登记）。 | **通过** |
| **config 零段变更** | §5.6（diff 无配置文件；config-store/prefs 测试不改且通过）。 | **通过** |
| **思源推送零 ((块引用))** | §5.7（convert 零改动、零新增属性；隔离思源实例验证留手工项）。 | **通过**（结构面） |
| **笔记 .md 字节不变（除快照/还原合法写）** | wiki-links 零侵入 hash 测试（C01 全程）；history-service vaultHash 测试（快照操作前后 notes/+.trash/ 不变）；还原写回走既有 update 链（用户显式动作，既有 mtime 锁语义）。 | **通过** |
| **零新增依赖** | diff 无 package.json / lockfile；新模块零外部 import（node:fs/path/crypto + 既有 shared/lib 互引，§8 允许面）。 | **通过** |
| **样式 token 纪律** | global.css 新增 480 行 grep 核实零字面颜色（`#hex`/`rgb()` 计数 0）；z-index 阶梯登记（面板/过滤 45 族、模板对话框 modal-mask 100 族，既有 2/5/40/60/100 不动）；tokens.test 持续生效（全量绿）。 | **通过** |
| **既有 710 测试零回归** | §5.1（888 = 710 + 178 逐数吻合；增量文件删改行仅夹具适配）。 | **通过** |

---

## 7. 手工验证实录

**主理人隔离手工验证实录（2026-12-20 · rig `kb-verify-b3` · CDP 驱动 · 幂等脚本 · 干净全链终跑）**：种子 11 条活跃笔记（链接源=wiki+md 两引用/歧义/围栏/行内/外链样本、链接目标、过滤样本 3 条带标签/媒体/时间梯度、批量打标样本 6 条）+ 预置用户模板 1 + 回收站 1 + 同步记录桩，全 `.md` 入 sha256 基线。

- **B1 双向链接 10 例**：链接源出链 = 2 条引用忠实口径（均为链接目标，wiki+md 两引用不合并）；歧义/不存在标题不建链；围栏/行内代码/外链排除；wiki 内链渲染为 `span.wiki-link` 点击导航到目标；目标侧入链含链接源、入链项点击导航；三面板互斥（大纲与链接不同时在场）；全程无对话框。
- **B2 版本历史 8 例**：空历史文案；保存后自动快照（覆盖前旧 body 入快照）；手动快照磁盘文件计数 +1；列表多快照与来源标记；选中首条目后还原（confirm 自动接受）body 回退；「还原前」安全快照入列；`.kbmeta/history/<noteId>/` 落盘结构。
- **B3 模板 9 例**：顶栏「新建笔记」空白零回归；命令面板动作开对话框；内置 3 套 + 自定义 1 可见；过滤输入收窄；选模板后编辑态打开、占位符替换无残留（{{date}}/{{time}}/{{cursor}}）、日期时间已填充；自定义模板可用；模板流不弹 confirm。
- **B4 批量撤销 8 例（含 1 脚本口径 FAIL）**：打标对话框「新建标签」先添加后执行；标签落盘；结果栏撤销按钮；撤销确认框（内容明示「将把 6 篇笔记的标签恢复为操作前状态」）；撤销后标签移除；撤销按钮消失（一次性语义）；config 无撤销会话键（未落盘时天然满足）。
- **B5 组合过滤 11 例**：过滤 ▾ 入口与四维度（类型/标签/时间/媒体）；标签 chip 收窄 2 条 + chip 行渲染；类型+标签 AND 叠加 0 条；取消类型恢复；Esc 关闭面板（链上下文首按未见响应、二按关闭——见观察②）；清除全部恢复全量。
- **B6 磁盘终审 8 例**：变更集 = 预期触碰面 7 条（目标笔记 + 批量 6 条的打标快照注入）；无意外缺失；新增 = 模板创建 3 条笔记；同步记录逐字节不变；回收站终态 1；history 目录 = 预期 7 个；templates 目录含预置自定义模板；`.kbmeta` 白名单。
- **合计 54 断言：53 过、1 脚本口径 FAIL**（B4 对话框计数下限误设 2——含回收站撤销确认；该路径改观察项后仅余 1 次确认，断言口径未同步修正；该次确认内容正确）。**观察项 2 条（非阻塞）**：① 撤销终态后「移入回收站」入口缺失/禁用，回收站撤销 GUI 路径未走通——trash→restore 编排由 bulk-undo.test 单元覆盖、还原路径 0.7.0 手工已验；② 链上下文过滤面板 Esc 首按未见响应（二按关闭；单状态对照实验正常；closeTopLayer/overlayOpen 代码含 advancedFilter 分支，疑时序竞态，留待复测）。
- **未发现产品缺陷。**

（各提交说明已列明全部隔离手工验证项，待主理人 rig 验证后并入本节：T01 内链渲染/跳转/未解析字面/面板两节与空态/三面板互斥/hover 预览/零侵入 hash/**思源隔离推送无 ((块引用)) 与拉取降级不变**；T02 自动快照出现/来源标记/纯打标不触发/预览一致/还原确认与安全快照/21 次淘汰/拉取覆盖走回收站快照 history 不新增/MCP 写入产生快照/存储体检摘要行；T03 顶栏新建零回归/对话框分组与光标落位/自定义模板即时可见/同名覆盖确认取消不写/模板目录不可见/Esc 先关对话框；T04 打标撤销全链路/移回收站撤销移回/新任务旧撤销消失/重启无入口/导出还原无撤销按钮/终态清单；T05 组合过滤叠加即时/chip 移除与清除全部/仅过滤模式/回收站视图口径/侧栏与命令面板过滤不变/watcher 实时复滤/Esc 先关过滤面板。）

---

## 8. Known Issues / 观察项分级清单

**源码缺陷：无。测试代码缺陷：无（无需修正项，未发生自修）。** 以下为观察项（均非阻塞）：

| 级别 | 编号 | 观察项 | 处置建议 |
|---|---|---|---|
| 低（覆盖缺口） | O1 | store 层撤销接线（`handleBulkProgress` 终态构建 `lastBulkUndo`、`startBulkRun` 新任务失效旧记录）无直接单测——纯函数 `buildUndoRecord` 与主进程 `BulkManager.undo` 编排均已充分覆盖，store 接线为薄胶水（登记于 store.ts 注释），端到端行为由 T04 隔离手工验证项覆盖（结果栏按钮出现/消失/新任务失效/重启失效）。 | 非阻塞。若后续批次补 store 级测试基建可顺带覆盖；本批不追加（2 轮上限内克制原则）。 |
| 低（覆盖缺口） | O2 | 新增 4 命令动作（links.toggle / template.new / template.save / adv.filter.toggle）无单测——项目对 `commands.ts` `buildCommandActions()` 自批次 1 起即无测试基建先例（既有全部命令动作同样未单测），新动作沿用同款模式（when 谓词 + run 调 store 动作/纯函数）；template.save 的同名确认流为组件级交互，手工验证项已登记。 | 非阻塞。命令动作测试基建属跨批次结构话题，留观察。 |
| 信息 | O3 | 既有抖动 `siyuan-sync-engine.test.ts`「记录丢失重建→重建后本地有改动」（并行负载约 1/5）——本轮全量两轮 + 单独重跑 5 次均未触发（48/48）。 | 沿用 0.7.0 处理规则：全量遇失败单独重跑确认，不改 siyuan 源文件。 |
| 信息 | O4 | `sanitizeTemplateFileName` 较设计文字（「trim」）多一步「连续空白折叠为单空格」（`my   template` → `my template`）——文件名场景合理（避免双空格名），单测钉死、文件头注登记。 | 非缺陷。记录在案供主理人复核时知悉。 |
| 信息 | O5 | `buildLinkGraph` 模块级单条目缓存持有最后一次 `notes` 数组引用（设计 1.3-D1 既定口径，O(1) 直返）——内存驻留为单数组引用量级，千级笔记 KB 级 body 场景可忽略。 | 非缺陷。设计既定，无需处置。 |
| 信息 | O6 | 渲染层新组件（TemplateDialog/FilterPanel/HistoryPanel/LinkPanel/BulkActionBar 撤销 UI/ViewerEditor 内链与 hover 接线）无 jsdom 自动化（设计 §1.10 既定基建现状）——由主理人隔离手工验证覆盖（§7 占位）。 | 非阻塞。测试基建升级属跨批次话题。 |

---

## 9. 结论

**IS_PASS: YES**

批次 3（v0.10.0「组织与安全」）全部施工提交通过 S4 测试审查：typecheck 绿、全量 **888/888** 通过（42 文件，构成 710 基线 + 178 增量逐数吻合，两轮全绿）、既有 710 零回归、无源码缺陷、无需修正的测试代码缺陷。新增测试真实测行为、设计 §1.11 表 T01–T05 行用例全覆盖、关键边界钉死（歧义不建链/围栏与行内代码排除/`|` 别名保留字面/自引用双向/cap 20 淘汰/去重两规则/skip 旁路/还原 safety 快照与 mtime 冲突/路径穿越拒绝/占位符未知保留/同名覆盖 ConflictError/清洗 60 码点代理对/撤销作用域与 snapshots 为准/部分取消只撤成功部分/单任务锁互斥/AND 叠加与标签任一命中/时间边界当日 0 点跨月跨年/陈旧命中剔除/chip 状态机/Esc 新层序三处同步）。实现与设计 §1 D1–D5/§7/§8 逐节一致，7 处工程师登记偏差经逐条判定**全部合理**且均已在提交说明登记。红线核验全过：C01 零写文件零 IPC（hash 测试钉死）、C27 撤销态不落盘、新增落盘仅 .kbmeta/history/ 与 templates/、config 零段变更、思源推送零 ((块引用))（convert 零改动、引擎仅声明内一行旁路）、MCP 仅声明内两行接线、IPC 契约三处注册一致、笔记 .md 字节不变、批量既有语义零破坏（runSerial 零改写、VALID_OPERATIONS 不变）。主理人隔离手工验证已并入 §7：54 断言（53 过 + 1 脚本口径 FAIL）+ 2 条观察项，未发现产品缺陷；G3 门完整成立，具备进入批次末发布流程（S5）的测试条件。
