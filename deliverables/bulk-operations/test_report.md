# Test Report · 批量操作（0.7.0 候选）

> 撰写：S4 QA 工程师 严过关 ｜ 日期：2026-12-15 ｜ 对象：`src/core/bulk/*`、`src/main/bulk-manager.ts` 及关联契约/渲染接线
> 依据：`deliverables/bulk-operations/prd.md`（已裁定版，第 5 节为最终依据）、`deliverables/bulk-operations/system_design.md`（1.11 测试表、第 8 节共享约定）

## 1. Summary

| 项 | 值 |
|---|---|
| Total | **563**（29 个测试文件） |
| Passed | **563** |
| Failed | **0** |
| 构成 | 既有基线 479（全数保持）+ 工程师新增 76 + QA 补测净增 8 |
| typecheck | 绿（`tsc --noEmit`，QA 最终编辑后复跑确认） |
| Routing Decision | **Send To: NoOne（全部通过）**。审查过程中发现 2 处**测试 Bug**（非源码 Bug），均路由 QA 自修并复跑通过；未发现任何源码缺陷。 |
| 测试轮次 | 2 轮（第 1 轮：审查+补测+自修；第 2 轮：全量回归）。符合「最多 2 轮」上限。 |

**Coverage 估计（定性）**：四个新增 core/main 模块（BulkService / ExportNaming / ExportService / BulkManager）的**全部公共 API** 均有用例；关键错误路径全覆盖——逐条容错（四类操作）、mtime 冲突（ConflictError）、越界引用（resolveSafe）、缺失媒体、笔记不存在、IPC 载荷校验、取消/ dispose。未覆盖部分：① `BulkManager.run` 顶层 catch 的 `failed` 终态（防御分支，start 校验已拦截全部契约可达输入，无法在不破坏封装的前提下触发）；② 渲染层（项目无 jsdom 自动化环境，界面行为由主理人隔离手工 GUI 验证覆盖，见第 7 节）。项目未配置覆盖率工具（零新增依赖约束），不引入。

**GUI 验证说明**：主理人隔离手工 GUI 验证与本次自动化测试并行进行；其实录已由主理人送审，QA 直接采信整理并入**第 7 节**（T04 式实录整理），无需重跑。

## 2. 测试有效性审查（逐文件）

### 2.1 `src/core/bulk/__tests__/bulk-service.test.ts`（工程师 17 例，有效）
- 全部用例经真实临时知识库文件系统（createTestEnv）+ 真实 NoteService/VaultService 路径执行，**fixture 真实经过目标路径**（create→delete/restore/tag 均为被测源码实际调用的入口）。
- 断言基于文件事实（`notes/`、`.trash/` 目录计数与文件存在性、内容读取）与 outcome 计数，无空断言、无恒真断言。
- 索引剔除断言经 `setIndexWriter` 注入记录桩——验证 delete/restore 触发索引回调；索引器本体由 search-service 既有测试覆盖，依赖替换合理。
- mtime 冲突例用 `vi.spyOn` 包装真实 `readWithMtime` 并把文件 mtime 推到未来——update 重新 stat 比对后抛出的 ConflictError 为**真实路径**（已对照 `note-service.ts:105-112` 核实），非模拟错误。
- 同步记录哨兵例逐字节比对，直接对应 P0-07 验收与裁定 1。
- 错误消息断言（「笔记不存在」「笔记已存在」「回收站内不存在」「非法的笔记 id」）均与源码实际消息核对一致。

### 2.2 `src/core/bulk/__tests__/export-naming.test.ts`（23 例，有效）
- 纯函数例，输入/输出均为具体值断言；设计 1.11 表 ExportNaming 行全覆盖：非法字符替换（Windows 8 字符 + 控制字符）、空标题/纯空白回退 id、同名序号（含大小写不敏感）、三形态提取（图片/链接/HTML src）、`./media/` 与 `/media/` 归一、外部 URL（http/https/file/siyuan/锚点）豁免、按出现顺序去重、改写开关两态、改写幂等（互逆性）。
- `uniqueFileName` 的大小写例同时钉死「调用方负责存入小写形态」的约定（BAR/bar.md 双向断言），语义精确。
- 未发现实现细节耦合（只断言导出 API 的可观察行为）。

### 2.3 `src/core/bulk/__tests__/export-service.test.ts`（12 例，有效）
- 集成例：真实知识库 + `os.tmpdir()` 独立导出目录，测后 `rm` 清理；断言含落盘文件内容、媒体目录结构、复制计数、取消后无 `*.tmp` 残留（原子写验证）。
- 越界例（`media/../../secret.png`）走真实 `VaultService.resolveSafe` 抛出路径，消息断言与源码一致（`路径穿越被拒绝`）。
- front-matter 往返例与应用写入口径**逐字节**比对 + 键序对 FRONTMATTER_KEYS 断言，非恒真。
- 缺失媒体例同时验证「引用保留（归一后仍在）」「该篇仍导出」「mediaMissingNotes 计数」「真实引用照常复制」四个事实。
- QA 修订记录见第 3 节（skipCount 断言并入、空标题例移除）。

### 2.4 `src/main/__tests__/bulk-manager.test.ts`（工程师 20 例，**发现 1 处测试 Bug，已自修**）
- `SlowDeleteNoteService` 子类制造确定性时间窗；`waitForTerminal` 轮询带 5s 超时保护，无挂死风险；取消例对条目边界窗口给出 `done ∈ [2,3]` 的合理容差，且用文件事实（trash/notes 计数）与计数交叉验证。
- 设计 1.11 表 BulkManager 行与 T02 完成判定 4（四类操作经管理器直调走通）均有对应用例。
- **测试 Bug（已修）**：「校验失败不占用单任务名额」例中 `const result = h.manager.start(...)` 缺 `await`，`result.total` 恒为 undefined，该例在当前文件状态下必然失败（实测复现：`expected undefined to be 1`）。QA 补 `await` 后通过。
  - **备注（请主理人留意）**：此前工程师与主理人各自报告的「555/555 绿」与该行的当前形态矛盾——之前全量跑时该行可能尚未是现在这个形态。建议后续全量绿结论以本轮（563/563）为准。
- 其余 19 例逐例审查有效：单任务约束、立即返回（elapsed<50ms vs 3×60ms 串行）、进度序列（running×3 的 current 递增、终态附 result、计数与文件事实一致）、cancel 未知 runId 空操作、dispose 取消并可再发起、载荷校验 5 例、四类操作全链路、trashCounts 委托。

### 2.5 `src/shared/__tests__/ipc-contract.test.ts`（+4 组显式断言，有效；QA 另补 1 例）
- 静态源码级断言，与该文件既有风格（main/preload 依赖 Electron 无法直接 import）一致：5 频道线名钉死、`bulk:progress` 推送语义（handlers 内发送、不注册 handle）、4 请求频道委托 BulkManager/shell、批量 core 模块零 electron 依赖（共享知识硬约定）。
- QA 补 1 例钉死 `dialog:chooseDir` options 扩展契约（实现决策 4）：KbApi 可选参数签名、缺省标题「选择知识库根目录」不得改变、defaultPath 非空才透传——对应设计第 8 节「缺省行为不得改变」硬约定。

## 3. 覆盖评审与补测（第 1 轮）

对照 PRD P0-01～P0-07、P1-02/P1-03 验收标准与设计 1.11 测试表逐行核对：**1.11 表各行均已有对应通过用例**；渲染层可测性缺口按任务约定不造测试基建（GUI 手工验证覆盖）。在 core/main 可测范围内发现以下缺口并处置：

| # | 缺口 | 处置 | 结果 |
|---|------|------|------|
| 1 | `BulkService.tag` 移除模式「笔记未包含所选标签」跳过分支（不写盘）无用例 | 补测（含 mtime 不变断言） | 通过 |
| 2 | `BulkService.restore` 非法 id 形态（非 UUID）防御分支无用例（IPC 载荷不可信） | 补测（混合场景：合法条目照常还原） | 通过 |
| 3 | `BulkService.trash` 后媒体文件留在 `media/`（P0-02 既有行为、设计 1.4）无批量层断言 | 补测 | 通过 |
| 4 | `BulkRunContext.onItemDone` 四参契约（实现决策 1）无服务层直接断言 | 补测（done/total/currentItem/status 全序列断言） | 通过 |
| 5 | 导出 `skipCount` 恒 0（实现决策 9）无断言 | 并入「3 篇含图笔记导出」既有用例 | 通过 |
| 6 | `BulkManager` export 省略 `includeMedia` → 默认开启分支无用例 | 补测 | 通过 |
| 7 | `BulkManager` 载荷校验边界：tag 省略 tags 字段、export dir 纯空白、operation 缺省 | 补测（2 例） | 通过 |
| 8 | `dialog:chooseDir` options 契约（决策 4）无防回归钉死 | ipc-contract 补静态断言 1 例 | 通过 |

**另：一项「补测后判定移除」的记录**——QA 曾补「空标题导出 → 文件名回退 id」端到端用例，实测确定性失败。经核实判定为**测试前提不可达（测试 Bug，非源码 Bug）**：写入口 `FrontmatterCodec.buildMeta` 与读入口 `normalizeMeta`（`front-matter 缺少 title`）**双向拒绝空标题**，空标题笔记在现有设计约束下（复用 NoteService.read、note-service/frontmatter 为禁改文件）无法构造；「空标题回退 id」规则在唯一可达层级（纯函数）已由 export-naming.test.ts 两例覆盖。处置：移除该 e2e 搭建，其 skipCount 半句独立价值并入第 5 项。源码行为正确（一致地维持「标题非空」不变量），不路由工程师。

**工程师 11 项实现决策抽查结论**（对照设计/PRD）：决策 1（onItemDone 第 4 参）✅ 已补契约断言；决策 2（构造器注 NoteService）✅ 源码注释已记录为对类图的已记录偏差，符合设计 1.6 步骤 1；决策 3（makeServices 按运行构造）✅ bulk-manager 源码核实；决策 4（chooseDir options）✅ 已补契约钉死；决策 5/6/7（归一含缺失引用、越界计 fail、mediaMissingNotes 按篇计）✅ 源码与测试断言一致；决策 8（清空双落位）为渲染层，GUI 验证覆盖；决策 9（skipCount 恒 0）✅ 已补断言；决策 10（载荷校验）✅ 源码核实 + 测试覆盖；决策 11（UNCLEAR 按 G1 裁定）✅ 阈值常量 20 核实于 `shared/constants.ts:120`，其余为渲染层/既有模块口径，GUI 验证与既有测试覆盖。

## 4. Failed Tests（最终状态）

**无**。最终全量回归 563/563 通过。

过程记录（均已闭环，路由 QA 自修）：
1. `bulk-manager.test.ts`「校验失败不占用单任务名额」缺 `await` → 测试 Bug，补 await，复跑通过。
2. QA 补测的「空标题 e2e」前提不可达 → 测试搭建 Bug，移除用例，规则由纯函数层既有用例覆盖。

## 5. 第 2 轮回归与全量数字

- `npm run typecheck`：绿（QA 最终编辑后复跑）。
- 全量 `npx vitest run`：**29 文件、563/563 通过**（Duration ≈ 5s）。
- 抖动项处置：本轮全量中 `siyuan-sync-engine.test.ts` 48/48 通过（该文件既有抖动项本轮未触发；处理规则见第 6 节）。
- QA 全程未触碰源码/配置，未运行 build，未启动 GUI 实例，未访问真实数据目录；全部测试用临时目录（createTestEnv / os.tmpdir()）且测后清理。

## 6. Known Issues

1. **`siyuan-sync-engine.test.ts`「记录丢失重建→重建后本地有改动」既有抖动**：并行全量负载下约 1/5 概率时序抖动；排除新增测试文件的基线同样抖动；单独运行该文件 48/48 恒过。**非本次引入**（主理人已对照实验确认）。处理规则：全量遇该例失败时单独重跑该文件确认，确认后记入本清单，**不改思源模块任何文件**（超出本期范围、禁改约束）。本轮全量该文件通过，无需处理。
2. **（说明性）空标题导出的端到端场景不可达**：应用读写双入口均拒绝空标题，「标题为空回退 id」仅在纯函数层可达并已覆盖（export-naming.test.ts 两例）。若未来产品放开空标题（改 note-service/frontmatter，当前禁改），需同步补 e2e。
3. **（主理人 GUI 实录观察项，非缺陷）**：删除与 `.trash/` 既有文件同 id 的笔记时 rename 覆盖旧回收站文件（无提示）——该状态经 UI 不可达（创建拒绝同 id、还原冲突拦截），仅人工构造可触发，属 rename 语义固有行为；NoteService 为禁改文件，本期不处理，记录在案。
4. **（已闭环，记录在案）**：回收站视图首开陈旧（磁盘有内容但显示 0 条）经对照 0.5.2 快照核实为**既有缺陷**（非 0.6.0/本期引入）；工程师已修复（App.tsx 新增 viewTrash effect 触发 refreshNotes，+7 行零语义改动，typecheck/build 绿），主理人 S6 复验通过。

## 7. 主理人隔离手工 GUI 验证实录（并入 · T04 式实录整理）

> 主理人已执行、QA 直接采信整理。环境：`npm run build` 后 `npx electron . --user-data-dir=<临时目录>` 隔离实例 + CDP 驱动（9333 端口，仅按 PID 关自启进程）；种子知识库 95+40+1 条（批量组/打标组/导出组/取消组/注入组/回收站组定向数据）；真实数据目录与真实思源零接触。

**批次结果（8 批 102 断言）**：

| 批次 | 结果 | 要点 |
|------|------|------|
| S0 基础 sanity | 10/10 | 列表加载、批量管理开关、行点击选择（不进阅读区）、全选/清空、退出还原、基线哈希 |
| S1 搜索形态与签名清理 | 11/12 | 搜索视图批量/全选、退出搜索/切过滤/切回收站清空选择均通过；唯一失败 = 回收站首开陈旧（既有缺陷，已修复并复验，见第 6 节第 4 条） |
| S2 批量移入回收站 | 15/15 | 选 30 → 确认文案含「30」与可还原说明、成功 30、notes 实时刷新；故障注入（文件名与 front-matter id 不一致）→ 成功 2 · 失败 1、原因逐条列出、注入文件不破坏；≤20 无二次确认；同步记录逐字节不变、config.json 未落盘（3 处断言口径修正后全过；trash 33→32 为冲突副本 rename 覆盖，见观察项） |
| S3 批量打标签 | 14/14 | 添加「工作」+新建「归档」→ 预览「将为 5 篇…0 篇零变化」与结果「成功 5」同口径（P1-03）；幂等与原有标签保留；移除只删指定 |
| S4 批量导出 | 20/20 | 面板默认（媒体开、无目录禁用开始）、目录手填、同名「导出同名 (2).md」序号、共用媒体只复制 1 次、`./media/` 归一改写、缺失媒体仍导出+引用保留+结果提示、打开目录复原无报错（P1-02）、会话记住目录 |
| S5 批量取消 | 9/9 | 选 40 → 确认含「40」→ 执行中捕获进度 n/N → 抢点取消 → 已处理数 k<40、notes/trash 增减恰好 = k、剩余未动（P0-06） |
| S6 回收站批量 | 19/19 | 修复复验——首开立即显示磁盘计数 41；批量模式复选框、单条还原按钮隐藏（UNCLEAR 9）；还原选 3（冲突 1 跳过「笔记已存在」+ 成功 2）；清空确认含动态计数（39 笔记/2 媒体/永久删除不可恢复）；清空后目录结构保留、视图归零空态（P0-05） |
| S7 终检 | 4/4 | 同步记录逐字节不变（全程操作后）、config.json 全程未落盘、列表行数=磁盘数（实时刷新一致）、控件文案全中文（唯一拉丁命中 = 既有侧栏提示中 `.trash/` 目录名，属 0.6.0 技术词白名单）（P0-07） |

**GUI 未覆盖、由自动化测试覆盖的项**：导出中途取消（bulk-manager 用例）、打标并发冲突时序（bulk-service ConflictError 用例）、载荷校验边界；P1-01（Ctrl/Shift）本期未实现（设计预留）。

**PRD 验收映射结论**：P0-01（S0/S1）、P0-02（S2 + 自动化 trash 用例）、P0-03（S3 + 自动化 tag 用例）、P0-04（S4 + 自动化 export 用例）、P0-05（S6 + 自动化 restore/trashCounts 用例）、P0-06（S5 + 自动化取消用例）、P0-07（S7 + 同步记录哨兵用例）——全部有「GUI 手工 或 自动化」至少一路证据；P1-02（S4）、P1-03（S3）通过。

---

**结论**：代码过严过关这一关。全量 563/563 绿、typecheck 绿、无源码缺陷、GUI 手工验证与自动化互为补充，0.7.0 候选具备进入发布流程（S5）的测试条件。
