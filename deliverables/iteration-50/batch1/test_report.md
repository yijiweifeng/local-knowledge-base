# Test Report · 批次 1（v0.12.0「检索纵深与组织安心」）S4 测试审查

> 撰写：S4 QA 工程师 严过关 ｜ 日期：2026-12-20 ｜ 对象：50 迭代计划批次 1 全部施工提交（`70238a9..b95cc32`，10 个提交 / T01–T10）
> 依据：`deliverables/iteration-50/batch1/prd.md`（522 行，C33–C42 验收标准与文案定稿；§6 九条 OQ 代理裁定，OQ2 已获用户批准）、`deliverables/iteration-50/batch1/system_design.md`（1193 行，D1–D6 定夺 / §1.16 测试表 / §2 文件清单 / §5 UNCLEAR 14 条 / §8 共享约定 / 批次级 IS_PASS 口径）
> 施工提交：`debdf46` T01 C33 ｜ `150e463` T02 C34 ｜ `6a6e798` T03 C35 ｜ `f5805c8` T04 C36 ｜ `057347d` T05 C37 ｜ `8e68dea` T06 C38 ｜ `d5c848d` T07 C39 ｜ `f7f4894` T08 C40 ｜ `967b55a` T09 C41 ｜ `b95cc32` T10 C42；基线 `70238a9`（S2 设计提交；测试基线 v0.11.0 = 972 例 / 45 文件）

---

## 1. Summary

| 项 | 值 |
|---|---|
| Total Tests | **1087**（54 个测试文件） |
| Passed | **1087**（第 1 轮全量一次通过；第 2 轮全量复跑同样 1087/1087——历批登记 siyuan 并行抖动项本轮 QA 两次全量 **0 次触发**，详见 §2/§8） |
| Failed | **0** |
| typecheck | **绿**（`tsc --noEmit -p tsconfig.json`，无错误输出） |
| 构成 | 既有基线 **972**（全数保持，零回归）+ 新增测试文件 **88**（note-sort 8 / word-count 11 / random-review 7 / viewer-find 13 / locate-intent 6 / draft-guard 8 / tag-governance-service 13 / daily-note 9 / todo-extract 13）+ 增量扩展 **27**（shortcuts +18、config-store +5、ipc-contract +4）；972 + 88 + 27 = **1087**，与工程师声明终态逐数吻合。**逐文件例数声明口径偏差 1 枚**：T07 提交说明「draft-guard 9 例」实为 **8 例**（分列声明 9+4=13 与提交总增 12 内部矛盾；提交总数 1042 正确，实数 8+4=12=1042−1030 吻合）——与历批 P3-1 同类（文档准确性，非测试质量），定级 P3 见 §8。 |
| Routing Decision | **Send To: NoOne（全部通过）**。未发现源码缺陷；未发现需修正的测试代码缺陷（增量测试文件删改仅为夹具/toEqual 适配与新 describe 追加，既有断言零弱化——shortcuts/ipc-contract diff 零删除行，config-store 删除行仅为 list 必选段夹具适配）。 |
| 测试轮次 | 1 轮审查 + 稳定性复跑（全量两轮，均绿），未触及 2 轮上限的修复循环。 |
| build | **未运行**（遵守硬约束：QA 隔离纪律禁 build/pack、禁启动 electron）。仅 vitest / typecheck / git diff / 源码走读审查。 |

**Coverage 估计（定性）**：九个新增纯逻辑模块（note-sort / word-count / random-review / viewer-find / locate-intent / draft-guard / daily-note / todo-extract 渲染层 + tag-governance core）全部公共 API 均有用例；C40 批量写库三重兜底全链（串行 issues 不中断 / mtime 乐观锁冲突 / 零快照噪音）在 fixtures 真实文件系统上钉死；IPC 契约（tag 2 频道）显式断言钉死（线名 / 委托 / core 零 electron / KbApi 签名）；Esc 层序四层插入均有真实行为断言（层序先后 / 任务锁 / overlayOpen 源码级静态断言 / label 同步 / 全表无冲突）；C37 两态分派与 C38 交接语义有 store 状态迁移级断言。渲染层组件（ImageLightbox / ViewerFindBar / UnsavedChangesDialog / TagManageDialog / ItemList 待办形态 / Sidebar 入口 / 高亮重放 DOM 效果）为 DOM/CSS 交互，项目无 jsdom 自动化基建（设计 §1.16 豁免口径），由主理人隔离手工验证覆盖（§7，91 断言全绿已并入）。未配置覆盖率工具（零新增依赖约束），不引入。

---

## 2. 运行实录

- **`npm run typecheck`**：绿（无输出 = 无类型错误）。
- **全量 `npx vitest run` 第 1 轮**：**54 文件、1087/1087 通过**（Duration ≈ 6.4s）——终态一次通过。
- **全量第 2 轮**（逐文件例数提取轮）：54 文件、1087/1087 通过；`siyuan-sync-engine.test.ts` 48/48（3610ms）两轮均绿。**历批登记抖动项「记录丢失重建→重建后本地有改动」并行抖动（约 1/5）本轮 QA 两次全量 0 次触发**——S3 施工期该抖动出现 2 次（T02/T09 提交说明登记，工程师各自复跑确认非回归），QA 侧未遇；`git diff 70238a9..b95cc32 -- src/core/siyuan/` 为空（本批零触碰），遵守禁改约束未动任何 siyuan 源文件。判定：既有观察项，沿用历批口径（§8）。
- **增量逐数核对**（it/test 声明计数与 vitest 实跑逐文件一致）：
  - 9 个新增测试文件实跑 88 例：note-sort 8 / word-count 11 / random-review 7 / viewer-find 13 / locate-intent 6 / **draft-guard 8**（T07 提交声明 9，实为 8——唯一口径偏差，见 §8 P3-1）/ tag-governance-service 13 / daily-note 9 / todo-extract 13。
  - 3 个增量测试文件基线（70238a9）grep 计数 → 终态：config-store 49→54（+5，T01 声明 5 ✓）、shortcuts 51→69（+18 = T02+3 / T05+4 / T06+1 / T07+4 / T08+4 / T09+2，逐提交 git show 计数全部与声明吻合 ✓）、ipc-contract 35→39（+4，T08 声明 4 ✓）。
  - 逐提交总数复算：T01 972+13=985 ✓、T02 +3=988 ✓、T03 +11=999 ✓、T04 +7=1006 ✓、T05 +17=1023 ✓、T06 +7=1030 ✓、T07 +12=1042 ✓（提交总数正确，唯分列声明 9+4=13 与总增 12 矛盾）、T08 +21=1063 ✓、T09 +11=1074 ✓、T10 +13=1087 ✓——**10 个提交总数与文件数链（46/46/47/48/49/50/51/52/53/54）全部正确**。
- **QA 隔离纪律**：全程未触碰源码/配置，未运行 build，未启动 electron 实例，未访问 `F:\tool\zsk\data` 与真实思源，未使用 mcp__knowledge-base 工具，零 git 写操作。core 测试全部经 `createTestEnv` / `os.tmpdir()` 临时夹具 + 测后 cleanup（既有基建，非 QA 引入）。工作树 clean（仅本报告落盘），HEAD = `b95cc32` 与审查对象一致。

---

## 3. 测试质量审查（逐文件 · 断言是否真实测行为 + 边界覆盖）

### 3.1 `src/renderer/lib/__tests__/note-sort.test.ts`（8 例，新增，有效）

三档口径（updated/created 时间戳倒序、title localeCompare zh-Hans-CN 升序 + 同函数二次核对）；同时间戳并列稳定（比较器相等返 0 + 打乱输入仍保持传入序——稳定排序语义钉死）；同标题并列；空列表/单元素直返；**默认档零回归**（输入已按 updatedAt 倒序 → 输出与输入同序）；**永不原地排序**（输入序不变 + 返回新数组引用断言）。断言全部为具体序核对，无恒真。

### 3.2 `src/renderer/lib/__tests__/word-count.test.ts`（11 例，新增，有效）

OQ8 口径逐项钉死：常量 400 逐值；中英混排（CJK 逐字 + 连续词段计 1：`你好世界 hello world foo123` → 7）；**围栏内容保留为文本**（标记行移除 + 未闭合至文档尾 + ~~~ 同口径——与 preview-text 整段移除口径的差异点显式断言）；图片语法整段剥离（行内/引用式，含 alt 与目标）+ 图片外文字照常计；链接保留锚文本（行内/引用式）；标点/空白/符号不计（`你好，！@#…… 3.5 !` → 4 逐字钉死）；**⌈n/400⌉ 边界三连**（800→2 / 801→3 / 400 整→恰 1）；空正文 {0,0}；**HTML 标签不剥离**（UNCLEAR-11 字面口径，`<font color=red>` 字母段计 4 词显式断言）。

### 3.3 `src/renderer/lib/__tests__/random-review.test.ts`（7 例，新增，有效）

均匀性 = 固定种子 LCG（Numerical Recipes 常数）注入 4000 次、四候选频率 ±15% 容差（确定性无脆弱）；排除当前（两篇库 100 次恒等）；空池两形态 null；单候选必中（random 0/0.99999 双值）；excludeId null 全量；**clamp 防御**（random()=1 越界收敛末位不抛错 / =0 命中首位）；不改动入参数组序。

### 3.4 `src/renderer/lib/__tests__/viewer-find.test.ts`（13 例，新增，有效）

大小写不敏感双侧归一（含 CJK）；**游标推进不重叠口径**（'aaa' 查 'aa' → 单区间 [0,2)）；空查询/纯空白 → []；无命中/查询长于文本 → []；**UTF-16 偏移口径**（CJK 区间 + slice 回取原文验证）；**emoji 代理对不切断**（😀 = 2 码元偏移钉死）；countTextMatches 与区间计划一致；formatFindCount 两态（'3/17' 形态 + 「未找到匹配内容」——空查询空串态为组件层规则，注释如实声明分工）；next/prev 环绕流转四例（递增回绕/递减回绕/total=0 原值/单命中恒原位）。

### 3.5 `src/renderer/lib/__tests__/locate-intent.test.ts`（6 例，新增，有效）

createLocateIntent trim 空三形态（''/'   '/制表换行）→ null；非空 → trim 后对象；reduceLocateIntent OQ9 时机语义（consume 同引用保留 / switchNote/newSearch/degrade 清除 / null 输入全事件 null 安全）。末例「四事件枚举完备」与前两例轻度重叠（穷举防回归意图，无害冗余非自证循环）。

### 3.6 `src/renderer/lib/__tests__/draft-guard.test.ts`（8 例，新增，有效；提交声明 9 实为 8，见 §8）

isDraftDirty 五例：基线一致非脏；四字段各自变更判脏；**纯空白差异 trim 口径不判脏**（首尾空格/行尾空白/首尾空行/分隔符首尾）；**内部差异判脏**（行首空格/分隔符差异——trim 只消首尾噪音的正反两面）；null 安全三形态。parseDraftTags 三例：逗号/中文逗号/空格/混合分隔；空串/纯分隔符 → []；顺序敏感口径。设计 §1.16 T07 行用例清单（四字段/纯空白/null/parseDraftTags/顺序敏感）全覆盖。

### 3.7 `src/renderer/lib/__tests__/daily-note.test.ts`（9 例，新增，有效）

dailyNoteTitle 四例：本地时区分量直取（含 UTC 分歧场景注释）；个位数补零；月末/年末/跨年边界；**闰日边界**（2024-02-29 合法 / 平年 2-28）。pickDailyNote 五例：精确命中（幂等打开）；大小写敏感（拉丁标题场景）；标题与查询各自 trim；无命中/空 notes → null；多篇同名取 updatedAt 最新（乱序输入同口径）。

### 3.8 `src/renderer/lib/__tests__/todo-extract.test.ts`（13 例，新增，有效）

extractTodos 十例：三态 + checked 判定（x/X 大小写口径）；`*`/`+` 变体；围栏排除（``` 与 ~~~ 双形态 + 围栏外正常提取）；**闭围栏须同字符且长度 ≥ 开**（开 4 闭 3 不闭 / ~~~ 开 ``` 闭不闭）+ 未闭合至文档尾（arrayContaining + toHaveLength 双断言）；行内代码形态排除（行首反引号 / 文本中段反引号）；空文本跳过 + **orderIndex 跳空后连续**；缩进折算六层（0/1/2/tab=1/3/4——tab=2 空格 floor(/2) 无上限）；orderIndex 文档序；text 原样保留反引号（UNCLEAR-9）；非任务行四形态不提取。collectTodos 三例：多篇按 notes 序拼接；**单条目缓存引用同一性**（同引用 toBe 直返 / 新引用重算 not.toBe + 内容一致）；空 notes。

### 3.9 `src/core/__tests__/tag-governance-service.test.ts`（13 例，新增，有效——本批可测面最大的 fixtures 集成）

computeNextTags 四例：原位替换保序（含中文标签组）；已含 target 仅移除 source 去重（双形态）；无变化 null（source 不在集/空集）；trim/去空/去重口径 + 源标签重复出现全替换后去重。服务九例（真实临时文件系统 createTestEnv）：受影响笔记全中 + 不含者零触碰；**rename 转合并 OQ5**（双标签笔记去重 + 单标签替换，successCount=2 逐篇核对）；merge 源标签自然消失（TagService 枚举无残留）；空/同名校验 ValidationError 中文四形态；**零快照断言**（治理前后 `.kbmeta/history/<id>/` readdir 计数 0→0）；**零侵入红线字节级**（body/id/type/createdAt/title 不变 + 仅 tags 变更 + updatedAt 合理更新——parseFull 前后对照）；**乐观锁冲突确定性注入**（包装 readWithMtime：首篇返回后 appendFile 外部改动 + utimes 未来时间戳规避 mtime 粒度竞态 → ConflictError 中文「笔记已被其他进程修改」计 issues 不中断、乙篇照常完成）；单任务锁互斥（同步段 busy 置位二次发起必拒 + 终态后真实再治理）；prefs/siyuan-sync.json 逐字节不变 + `.kbmeta` 白名单目录零新增。

### 3.10 增量测试文件（3 个，+27 例，均为有效增量）

- `shortcuts.test.ts`（51 → 69，+18）：T02 3 例（lightbox 入层序 importDialog 后焦点前 / overlayOpen 名单源码级静态断言 / overlay.close label + 全表无冲突）；T05 4 例（**search.focus 两态分派真实状态迁移断言**——有选中非编辑态 → inNoteFindOpen=true 且 searchFocusTick 不动 + 已开 no-op 查询/current 保持；无选中/编辑态 → tick 递增现状路径）；T06 1 例（openInNoteFind 交接语义——预填意图查询词并清意图）；T07 4 例（**编辑态 Esc 两态**——脏 → 确认框 intent=cancelEditing 且编辑态保留 / 非脏含纯空白 → editing:false 零回归 / 无镜像直通；unsavedChanges 入层序 inNoteFind 后且同开先关搜索栏 / overlayOpen 静态断言 / label）；T08 4 例（tagsManage 入层序 / **任务锁——tagGovernRunning 时 Esc 不关终态后可关** / overlayOpen 静态断言 / label）；T09 2 例（mod+d 全表注册无冲突 + Ctrl/Cmd 双命中 / **派发触达**——预置今日标题笔记走既有篇分支，node 环境 kb 缺失 KbError 经 run 落状态栏 error 即触达确定性证明）。diff 零删除行（纯追加）。**Esc 层序终态四处同步经此测试清单钉死**。
- `config-store.test.ts`（49 → 54，+5）：list 段 describe 五例（旧配置缺失补默认 + 既有字段原样 / 三档合法保留 + 非法值/非字符串/段非对象回落 / patch 只动 list.sort 不碰其余段 + 未提供沿用 / writeConfig 往返 + 顶层未知键保留 / toPublicConfig 直通）。既有断言适配仅为 list 必选段夹具补位（四处 toEqual + DEFAULTS），语义零改动（T01 偏差②声明核实）。
- `ipc-contract.test.ts`（35 → 39，+4）：tag 2 频道线名钉死 / handlers 注册委托 `ctx.services.tagGovernance.*` 逐枚 / core 零 electron import / KbApi 两方法签名。diff 零删除行。

### 3.11 夹具改动（非断言，必要适配）

- `core/__tests__/fixtures.ts`：TestEnv 增 `tagGovernance` 装配（notes/codec 注入与 main/ipc-handlers createCoreServices 同源）；纯追加，既有 TestEnv 字段与 cleanup 零改动。
- `main/__tests__/siyuan-sync-manager.test.ts`：夹具补 list 段默认值 +2 行（AppConfig 必选段新增致类型报错，reading/theme 先例同款；**测试夹具非同步源文件**，T01 偏差①声明核实——src/core/siyuan/ 源目录零 diff）。

### 3.12 总体评价

九个新增测试文件全部断言真实行为（具体序/具体值/字节级对照/引用同一性/确定性注入触发），无空断言、无自证循环、无恒真断言；设计 §1.16 测试表逐行用例清单全覆盖无遗漏；边界钉死到位（400 字整/801 取整、未闭合围栏、开闭围栏长度、UTF-16 代理对、闰日、tab 折算、clamp 越界、乐观锁确定性注入、缓存引用同一性）。T09 派发触达断言的「kb 缺失落状态栏」手法虽间接，但为 node 环境下的确定性证明链（非脆弱时序断言），接受。

---

## 4. 设计一致性 + 偏差判定表

### 4.1 设计 D1–D6 定夺逐条核对

| 定夺 | 设计要求 | 实现核实 | 判定 |
|---|---|---|---|
| D1 同键两义分派 | `search.focus` **run 内分派不加 when 守卫**（when 为假会整体拦截命令失去现状兜底） | shortcut-table L151-168 核实：run 内 `selectedId !== null && !editing → openInNoteFind()`，否则 searchFocusTick+1 现状路径；两态断言钉死（§3.10） | ✅ 一致 |
| D1 文内搜索栏不入 overlayOpen | 非模态下挂轻量条不阻断全局快捷键；入 closeTopLayer 层序 | App.tsx overlayOpen 16 项核实（inNoteFind 不在列）；closeTopLayer inNoteFind 层经 closeInNoteFind 动作关闭（关+重置） | ✅ 一致 |
| D1 Esc 层序终态 | 四层插入序：importDialog → lightbox → inNoteFind → unsavedChanges → tagsManage → 焦点模式 → 编辑态 → 搜索态；四处同步 | 头注序表 ✓ + closeTopLayer if 链逐位 ✓ + overlayOpen 16 项 ✓ + shortcuts.test 四层断言 ✓（§5.2） | ✅ 一致 |
| D1 编辑态 Esc 分支扩展 | 脏 → 确认框（intent=cancelEditing）；非脏 → 现状零回归 | closeTopLayer 编辑态分支 isDraftDirty 判定核实；T07 断言三形态（脏/纯空白非脏/无镜像）钉死 | ✅ 一致 |
| D2 高亮 = DOM 后处理两遍确定性重放 | 第一遍 unwrap .kb-find-hit + normalize；第二遍 TreeWalker + planTextMatches 包裹；与折叠重放共存 | ViewerEditor L191-282 核实：querySelectorAll unwrap + normalize + createTreeWalker + planTextMatches 逐节点计划 + span 包裹（弱化/当前主色类名）；依赖数组与设计一致；degrade 零命中分支 + 滚动仅引用变化（UNCLEAR-6）+ reduced-motion → auto | ✅ 一致 |
| D2 匹配口径 | 渲染后 DOM 文本、大小写不敏感子串、单文本节点独立匹配、UTF-16 偏移 | viewer-find.ts toLowerCase+indexOf 循环；单测 UTF-16/emoji 口径钉死；跨节点不计（UNCLEAR-1 登记） | ✅ 一致 |
| D2 定位意图状态机 | createLocateIntent trim 空 → null；reduceLocateIntent consume 保留/其余清除；openNoteAndLocate 守卫拦截不设意图 | store 核实：openNoteAndLocate = create → selectNote false 即 return → set 意图；selectNote/clearSelection/doSearch 三处清除接线核实 | ✅ 一致 |
| D3 拦截点 = store 层守卫 | selectNote 顶部守卫全路径覆盖；同篇重选不拦截；返回 Promise<boolean> 只增 | store 核实：四条件守卫（editing && selectedId!==null && !==id && isDraftDirty）；run 参数放宽 Promise<unknown> 配套（偏差⑦）；typecheck 绿证明 7 处既有 run(() => selectNote) 调用点零回归 | ✅ 一致 |
| D3 草稿镜像 | 击键镜像 editorDraft；挂载 [] 依赖捕获 baseline；卸载单点清理 | MarkdownEditor diff 核实：三 effect（baseline [] / 镜像四字段 / 卸载清 null）逐一同款 | ✅ 一致 |
| D3 脏口径 = 逐字段 trim | isDraftDirty null 安全；纯空白不判脏 | draft-guard.ts + 8 例单测钉死（§3.6） | ✅ 一致 |
| D3 commitDraft 行为等价提取 | CONFLICT 文案逐字不变/放弃重载/乐观锁语义原样搬移；doSave 薄委托 | store commitDraft 核实：确认文案与原 MarkdownEditor L78 逐字一致；覆盖分支重读 mtime + selectedMtimeMs + 重试；放弃分支重载 + editing:false；错误落状态栏；payload 构建（parseDraftTags + summary trim/undefined 口径）与原 doSave 一致；doSave = setSaving 包裹薄委托 | ✅ 一致 |
| D3 放弃更改解除守卫自锁 | 执行原意图前清 editorDraft 镜像 | UnsavedChangesDialog onDiscard 核实：store.set({ editorDraft: null }) → 关框 → executeIntent | ✅ 一致 |
| D3 应用关闭保护本批不做 | P1 顺延观察（UNCLEAR-5） | 零 editor:dirty IPC 面核实（ipc.ts diff 仅 tag 2 频道）；deleteSelected P1 脏检查扩展在位（非脏路径既有 confirm 流零回归） | ✅ 一致 |
| D4 服务落位 + 构造注入 | core 新 TagGovernanceService 纯 Node；(notes, codec) 注入；不扩 TagService | 核实：tag-governance-service.ts 零 electron import（契约断言钉死）；TagService 零 diff | ✅ 一致 |
| D4 串行不复用 runSerial | 私有循环参照口径（批次 4 D1 同款定夺）；P0 无取消（UNCLEAR-7）；busy 单任务锁 | govern 私有循环核实：逐条检查/issues 中文不中断/已完成保留/finally 释锁；无 BulkService import；锁互斥断言钉死 | ✅ 一致（设计定夺非偏差） |
| D4 零快照噪音 | update 传 fresh.body → historyHook 去重规则②天然跳过；history-service 零改动 | govern 核实 patch 以 fresh 全量为基底仅覆盖 meta.tags；history-service.ts 零 diff；零快照断言（readdir 0→0）钉死 | ✅ 一致 |
| D4 fresh 态重算 | 逐篇 readWithMtime 防 listAll 快照竞态；null → skip 不计 fail | govern 核实；乐观锁冲突注入测试钉死（§3.9） | ✅ 一致 |
| D4 同源合并 OQ5 | rename target 已存在 → 自动转 merge 语义 | computeNextTags 替换+去重同构天然达成；测试双形态钉死；**注意实现未显式做「target 存在判定」分支——替换+sanitize 去重在语义上与转合并同构等价**（甲双标签笔记去重结果与 merge 一致，测试核实 successCount 与逐篇 tags） | ✅ 一致 |
| D4 预览计数零 IPC | N = 渲染层 store.notes 内存计算 | TagManageDialog affectedCount = notes.filter(tags.includes(source)).length 核实 | ✅ 一致 |
| D5 待办解析行扫描 | 不引 AST；围栏状态机 headings.ts 同款；行首锚定排行内代码；缩进 tab=2 floor(/2)；text 原样保留反引号 | todo-extract.ts + 13 例单测逐项钉死（§3.8） | ✅ 一致 |
| D5 collectTodos 单条目缓存 | notes 引用为键；仅活跃区；orderIndex 文档序 | 实现核实（引用同一性断言）；Sidebar 徽标 = collectTodos(notes).filter(!checked)——与视图列表同口径（观察项③两口径如实记录，§7） | ✅ 一致 |
| D6 字数独立管线 | 不复用 preview-text（围栏口径冲突）；五步管线；HTML 不剥离（UNCLEAR-11）；千分位不做（UNCLEAR-12） | word-count.ts 独立管线 + 11 例钉死；viewer-words 展示行尾追加 + chars=0 隐藏 + useMemo([body]) | ✅ 一致 |

### 4.2 偏差判定表（工程师登记 12 处，逐条独立判定）

| # | 偏差 | 登记处 | QA 核实 | 判定 |
|---|---|---|---|---|
| ① | siyuan-sync-manager.test.ts 夹具补 list 段默认值（设计文件清单外） | T01 提交 | diff 核实仅 +2 行（注释 + `list: { sort: 'updated' }`）；AppConfig 必选段新增致夹具类型报错，与 config-store.test/siyuan 段先例同款；**测试夹具非同步源文件**——src/core/siyuan/ 源目录零 diff，「思源同步主体零触碰」指源文件语义，登记合规 | **接受** |
| ② | config-store.test.ts 四处全对象 toEqual 断言补 list: DEFAULTS.list | T01 提交 | diff 核实删除行仅为 theme: DEFAULTS.theme → +list 适配（4 处）+ DEFAULTS 夹具 1 处；必选段新增后 normalizeConfig 输出必含该段，reading/theme 增量先例同款；既有断言语义零改动 | **接受** |
| ③ | stepInNoteFind 签名增 total 参数（设计 1.8.2 为 dir 单参） | T05 提交 | store 核实：`stepInNoteFind(dir: 1 \| -1, total: number)`——设计三字段约束（inNoteFindOpen/Query/Current）下 store 无命中总数会话字段，环绕流转需 total；ViewerFindBar 持 total（组件 prop，ViewerEditor 重放 effect 计算传入）+ displayCurrent 夹取防越界；total<=0 no-op 语义与纯函数 nextCurrent/prevCurrent 一致；代码注释如实登记。**重点复核结论：签名微增不改语义，设计「环绕流转」目标完整达成** | **接受** |
| ④ | formatFindCount 保持二参签名（空查询空串态在组件层达成） | T05 提交 | viewer-find.ts 核实：纯函数两态（'i/n'/「未找到匹配内容」）单测钉死；ViewerFindBar countText = trim 空查询 → ''（设计 1.8.1 注释「空查询 → ''」的组件层分工）；单一来源不破（组件仅做 trim 判空路由） | **接受** |
| ⑤ | 「locateIntent 交接预填与清除」shortcuts 断言随 locateIntent 字段落地归 T06 | T05 提交 | 设计 §1.16 将 locateIntent 列入 T06 store 增量；T05 openInNoteFind 时点无意图源；T06 提交兑现 +1 例交接断言（预填 + 清意图）；语义不变、测试时点后移一格登记合规 | **接受** |
| ⑥ | run() 参数放宽 Promise<void> → Promise<unknown>（设计未列） | T06 提交 | store L341 核实：`run(action: () => Promise<unknown>)`——selectNote 只增签名 Promise<boolean> 后 7 处既有 `run(() => selectNote(...))` 调用点的必然配套（否则编译失败）；run 实现零逻辑变化（仅类型签名）；typecheck 绿证明调用点全数覆盖 | **接受** |
| ⑦ | shortcuts.test 增 T06 交接断言 1 例（设计文件清单未列 T06 增量） | T06 提交 | 与偏差⑤同一事实的两面（T05 登记时点后移、T06 落地）；纯增量不改既有断言（diff 零删除行） | **接受** |
| ⑧ | MarkdownEditor parseTags 本地函数移除而非「委托 parseDraftTags」 | T07 提交 | diff 核实：doSave 委托 commitDraft 后草稿以 {title, tagsText, summary, body} 原样传 store，parseDraftTags 在 commitDraft 内消费（tags: parseDraftTags(draft.tagsText)）——本地 parseTags 确无消费点（noUnusedLocals 红线）；**口径单一来源经 parseDraftTags 达成（设计语义不变）**；分隔符口径（[,，\s]+）与原 parseTags 正则一致，draft-guard 单测钉死 | **接受** |
| ⑨ | 确认框执行期 busy 为组件本地态（设计字段清单外零新增 store 字段） | T07 提交 | UnsavedChangesDialog 核实 useState busy + 三按钮 disabled={busy}；设计 §3 关键接口补充「进度/执行态为组件本地态或轻量 store 布尔」明示允许；Esc 在 commitDraft await 期间经 closeTopLayer 关框的理论窗口极小（无后台任务 await 即终态），设计登记说明同款 | **接受** |
| ⑩ | 渲染层校验提示文案为新增（PRD 仅裁定「校验提示不执行」未给定稿字面） | T08 提交 | TagManageDialog 核实：「新标签名不能为空」「新标签名不能与源标签相同」「请选择目标标签」等与 core ValidationError 中文消息同族措辞；PRD C40 P0 只钉死「校验提示不执行」行为语义，文案字面留实现裁量合规；「新标签名」占位定稿未受影响 | **接受** |
| ⑪ | core 校验消息「目标标签不能为空」（rename 场景语义即「新标签名」） | T08 提交 | acquire 核实：rename/merge 共用校验（通用措辞）；渲染层占位文案「新标签名」定稿不受影响；防御层通用化合理 | **接受** |
| ⑫ | BulkActionBar.tsx / TagBatchDialog.tsx 各一行增量（computeVisibleIds 调用点传 viewTodos；设计文件清单未列两文件） | T10 提交 | **重点复核结论：签名必选增量击穿清单外调用点属实**——computeVisibleIds 参数类型 viewTodos: boolean 为必选，两文件调用点不传则编译必然失败（typecheck 绿证明清单内 ItemList/store bulkSelectedInVisible 外仅此两处）；diff 核实纯机械传参 + 依赖数组同步（零语义变化）；「待办视图 → []」防御语义贯通批量面 = 设计防御意图的完整达成而非偏离 | **接受** |

**判定汇总**：12 处偏差全部**接受**——均为「设计清单外必然配套/字面留裁量/时点后移登记」的合规登记，无一处偏离 PRD 裁定语义或红线；四处重点独立复核项（③ stepInNoteFind 签名、⑧ parseTags 移除、D4 串行不复用、⑫ computeVisibleIds 击穿清单）逐一核实成立。另 T02/T03/T04/T09 四提交声明「无偏差」核实属实（对应文件 diff 与设计清单逐项吻合）。

---

## 5. 回归与红线审查

### 5.1 既有 972 零回归

- 全量 1087 = 972 基线 + 115 增量（§1/§2 逐数吻合）；两轮全量既有测试零失败。
- 增量测试文件既有断言零弱化：shortcuts.test/ipc-contract.test diff **零删除行**（纯追加）；config-store.test 删除行仅为 list 必选段夹具适配（偏差②核实）；siyuan-sync-manager.test 仅夹具 +2（偏差①核实）。
- 既有受保护测试全数通过：siyuan-sync-engine 48/48、siyuan-sync-planner 67/67、siyuan-convert 43/43、note-service 30/30、history-service 24/24、bulk-service 31/31、tokens.test 13/13 等。

### 5.2 Esc 层序终态四处同步（主理人硬约束）

- **最终序核实**（shortcut-table.ts 头注 + closeTopLayer if 链）：浮层（commandPalette → quickSwitcher → shortcutHelp → settings → syncPanel → linkCollector → videoSaver → exportDialog（锁定）→ tagDialog（锁定）→ templateDialog → advancedFilter → backupDialog（锁定）→ importDialog（锁定）→ **lightbox → inNoteFind（非模态，不入 overlayOpen）→ unsavedChanges → tagsManage（锁定）**）→ 焦点模式 → 编辑态（脏检查扩展）→ 搜索态——与设计 §8 终态序表逐位一致。
- **四处同步逐一核实**：① 头注序表（T02/T05/T07/T08 四行追加注释 + 完整终态序表）✅；② closeTopLayer（四 if 分支按序插入，lightbox/inNoteFind/unsavedChanges/tagsManage 各经动作关闭，tagsManage/unsavedChanges 锁定语义保留）✅；③ App.tsx overlayOpen 名单 **16 项**（既有 13 + lightboxSrc !== null + unsavedChangesOpen + tagManageOpen；inNoteFind 依 D1 定夺不在列）✅；④ shortcuts.test 清单（四层序断言 + 三 overlayOpen 源码级静态断言 + 任务锁断言 + label 断言，共 18 例增量）✅。
- 浮层组件零自建 window Esc 监听：ImageLightbox/ViewerFindBar/UnsavedChangesDialog/TagManageDialog grep addEventListener **零命中** ✅（批次 1 共享约定延续）。

### 5.3 批量/导出/同步既有语义零破坏

- 批量域：bulk-service.ts 零 diff；computeVisibleIds 签名增量（viewTodos 必选）为 store.ts 内聚改动，四处调用点全数适配（§4.2-⑫）；批量「选中 ∩ 可见」口径经 viewTodos → [] 防御分支贯通。
- 导出域：零触碰（diff 文件清单无 export 相关文件）。
- 思源：**src/core/siyuan/ 全目录零 diff** ✅；C40 标签变更 → tags ∈ noteFingerprint → 「本地改动」重推为既有语义零特殊处理代码；C41 新笔记无同步记录 → 「新增」推送为 C10 先例既有语义；siyuan-sync.json 结构零改动（零侵入测试逐字节断言钉死）；noteFingerprint/note-service/history-service 零 diff。
- note-service / history-service / prefs-service / frontmatter / vault / vault-watcher / safe-fs / shortcuts.ts 注册表本体 / tag-service：全部零 diff ✅（C40 写库全经 NoteService 既有 update 公共路径，C41 全经 note:create 复用——零新写路径纪律达成）。

### 5.4 零新增依赖与零 config 禁区

- `git diff 70238a9..b95cc32 -- package.json package-lock.json` **空** ✅；package.json 版本号迭代期未动（0.11.0，typecheck 输出头核实）；CHANGELOG.md/README/electron.vite.config.ts/tsconfig 零 diff ✅。
- config 变更仅 C33 一个 list 段（types.ts ListSortMode/ListConfig/AppConfig.list + config-store normalize/merge + main/index defaultConfig + ipc.ts ConfigPatch.list）✅；**零禁区键**——siyuan/shortcuts/reading/theme/mcp 五段结构零触碰（diff 核实）；「旧配置缺失补默认、非法值回落」惯例三值枚举写法与 reading/theme 先例同款；config-store 5 例增量断言钉死（补默认/回落/patch 合并/未知键保留/旧配置行为不变）。
- 库内零新增目录、零 prefs 结构变更 ✅：C40 只经 NoteService.update 触碰既有 notes/ 文件；C41 只经 note:create；其余八特性纯渲染层零落盘；`.kbmeta/` 白名单不动（零侵入测试 readdir 对照断言）；store 新增字段全部会话态不落盘（lightboxSrc/inNoteFind 三项/locateIntent/editorDraft/editorBaseline/unsavedChanges 两项/tagManageOpen/tagGovernRunning/viewTodos——头注登记惯例）。

### 5.5 界面文案与 PRD 定稿逐字抽查（重点六项 + 扩展）

| 文案 | PRD 定稿 | 实现核实 | 结果 |
|---|---|---|---|
| 排序档位标签 | 「排序」「更新时间」「创建时间」「标题」 | ItemList L492-504 label + 三 option 逐字 | ✅ |
| 查找栏占位 | 「在笔记中查找…」 | ViewerFindBar L50 placeholder 逐字 | ✅ |
| 无命中文案 | 「未找到匹配内容」 | viewer-find.ts L43 formatFindCount 逐字 | ✅ |
| 标签治理结果 | 「更新完成：成功 N 篇 · 失败 M 篇」 | TagManageDialog L186 逐字 | ✅ |
| 标签治理预览 | 「将为 N 篇笔记更新标签。」 | TagManageDialog L175 逐字 | ✅ |
| 待办空态 | 主「暂无待办」副「笔记中未完成的清单事项会汇总在这里」 | ItemList L379 EmptyState 逐字 | ✅ |
| 扩展抽查 | 「已创建今日笔记」（store L659）/「暂无可回顾的笔记」（commands L167）/「图片加载失败」（ImageLightbox L24）/「关闭」（ImageLightbox L29）/「有未保存的更改」「当前笔记的修改尚未保存。」「取消」「放弃更改」「保存并继续」（UnsavedChangesDialog L80-85）/「新标签名」占位（TagManageDialog）/ CONFLICT「该笔记已被其他程序（或 MCP 客户端）修改…」（commitDraft 与原 doSave 逐字一致）/「待办」侧栏入口 | 全部逐字核实 | ✅ |

### 5.6 视觉与样式红线

- global.css +217 行新增**零字面量颜色**（grep hex/rgb 零命中——全 var() token 引用）；tokens.test 零 diff + 13 例全过（分区外零字面量静态检查持续生效）✅。
- z-index 阶梯登记依设计 §8（ViewerFindBar 45 族 / lightbox 遮罩族 / 两对话框 modal 家族）；字符图标零资源原则延续（↑↓✕☐📋）✅。

---

## 6. 零侵入复核 + 保护清单核验结果

| 保护对象 | 核验手段 | 结果 |
|---|---|---|
| C33–C39/C41/C42 八特性零写文件 | 代码核实：除 C40（NoteService.update tags）与 C41（note:create）外全部纯渲染层（store 会话态/DOM 后处理/内存计算）；单测零落盘依赖（lib 纯函数 + fixtures 仅 C40/core） | ✅ |
| C40 只改 tags 字段 | 零侵入测试字节级断言（body/id/type/createdAt/title 不变 + updatedAt 合理更新）；govern patch 以 fresh 全量为基底仅覆盖 meta.tags 核实 | ✅ 测试与代码两侧均可核 |
| C40 零快照噪音 | historyHook 去重规则②天然达成（history-service 零改动）+ fixtures readdir 计数 0→0 断言钉死 | ✅ |
| C40 置顶/最近/prefs 零触碰 | fixtures 断言 prefs.get() 前后相等 + .kbmeta 目录清单不变 | ✅ |
| C41 幂等零新写路径 | openDailyNote 核实（pickDailyNote 命中 → selectNote；未命中 → note:create 复用）；9 例纯函数钉死匹配口径 | ✅（GUI 幂等链 §7 s9 覆盖） |
| C42 零写零 IPC | collectTodos 纯内存（C01 反链先例）；todo-extract/视图/store 增量零 IPC 面（ipc.ts diff 仅 tag 2 频道）；仅活跃区（store.notes） | ✅ |
| 思源同步语义零破坏 | src/core/siyuan/ 零 diff；noteFingerprint/siyuan-sync.json/note-service/history-service 零 diff；C40/C41 同步语义均既有路径零特殊处理 | ✅（隔离实例 GUI 核验列主理人 §7 口径） |
| C39 不改保存通道/乐观锁语义 | commitDraft 为行为等价提取（CONFLICT 文案逐字/覆盖重读 mtime/放弃重载/错误落状态栏原样搬移）；saveSelected/note:update/mtime 锁零改动（note-service 零 diff） | ✅ |
| C34 零写零 IPC | ImageLightbox 仅消费 store.lightboxSrc + img onError 占位；isMediaSrc/toMediaUrl 字节路径零改动 | ✅（DevTools 核验列主理人 §7 s2） |
| C37/C38 零写零 IPC + hash 不变 | viewer-find/locate-intent 纯函数 + DOM 后处理（渲染层）；高亮 span 包裹不改 .md 字节 | ✅（§7 s5/s6 覆盖） |
| 浮层禁自建 window Esc 监听 | 四新组件 grep addEventListener 零命中 | ✅ |
| IPC 2 频道三处注册一致 | shared/ipc.ts 常量 2 枚 + preload 白名单 2 方法（纯 invoke 转发）+ ipc-handlers 2 handle（信封既有）+ kb.ts 2 包装 + fixtures 装配 + ipc-contract 显式断言 4 例 | ✅ 三处一致 |
| tokens.test / 受保护测试零改动 | tokens.test diff 空 + 13 例过；siyuan/note/history/bulk 测试零 diff 全过 | ✅ |

---

## 7. 手工验证实录

### 7.1 主理人隔离手工验证实录（已并入 · 2026-12-20）

**环境**：rig `kb-verify-i50b1`，单一干净谱系，%TEMP% 隔离 udd + 11 篇种子笔记。CDP 驱动，真实数据目录与思源实例零触碰。

**断言 tally（全绿）**：

| 脚本 | 结果 | 覆盖要点 |
|---|---|---|
| s1 C33 排序 | **9/9** | 控件/默认档序/created 档序变/config 落盘/title 档/待办视图隐藏/toggle 恢复值记忆/复位零回归 |
| s2 C34 图片放大 | **8/8** | .kb-zoomable-img 接线/缺失外链占位形态/实存图开合三路径 Esc+关闭按钮+遮罩/无残留 |
| s34 C35+C36 | **5/5** | 字数行格式逐字「约 N 字 · 阅读约 M 分钟」/⌈n/400⌉/随机三次排除当前笔记 |
| s5 C37 文内搜索 | **12/12** | 阅读态 Ctrl+F 两态分派/占位文案逐字/计数 /4 大小写不敏感/高亮 .kb-find-hit/环绕步进/未找到文案逐字/Esc 关栏高亮清除/全局搜索零残留/切换笔记重置 |
| s6 C38 段落定位 | **5/5** | 搜索命中 <mark>/点击命中行开笔记+定位高亮 ≥1/来源笔记正确/「清除搜索」按钮/清除后输入框空 |
| s7 C39 草稿保护 | **12/12** | 三意图全路径：取消留编辑态/放弃更改磁盘零写入+原意图执行/保存并继续落盘+原意图执行/Esc=取消/非脏切换零弹框 |
| s8 C40 标签治理 | **11/11** | 计数清单/预览「将为 2 篇笔记更新标签。」/重命名+合并结果面板逐字/磁盘甲乙变更丙零触碰/零快照噪音/侧栏实时刷新 |
| s9 C41 每日笔记 | **9/9** | 落盘恰一篇/标题=本地日期 2026-12-20/空正文进编辑态/零字数行隐藏/动作与 mod+d 双路幂等 |
| s10 C42 待办视图 | **7/7** | 徽标=3 未完成口径/围栏排除/行内代码防误判/点击定位高亮/toggle 切回 |
| s11 磁盘终审 | **13/13** | 变更集={plain 草稿保存, 甲乙 标签治理}恰三篇/丙零触碰/新增恰一篇标题今日/同步记录逐字节不变/回收站 0/history⊆{plain}/config list 段合法且无禁区键/.kbmeta 白名单/媒体零改动 |

**合计 91 断言 0 失败，无产品缺陷。**

**观察项 3 枚（均 GUI 不可驱动、单元覆盖或静态核对）**：
- ① lightbox-fallback 分支：实存图恒加载成功、缺失/外链在 viewer 层已占位不可点——ImageLightbox onError 占位路径以单元层「失败按 src 记忆换图自动复位」实现走查 + 代码核实覆盖。
- ② 随机回顾空池提示：库恒有笔记无法制造空池——random-review 单测空池返回 null 两形态 + commands 状态栏文案逐字核实覆盖。
- ③ 待办视图已完成项不入列表：collectTodos 列表口径 = 未完成、徽标只计未完成——**两口径如实记录**（P0 仅未完成为 OQ7 代理裁定钉死语义，徽标与列表同口径一致，非缺陷）。

**环境 artifact（非产品缺陷）**：rig 窗口持续遮挡 → Chromium 后台定时器节流（搜索防抖 300ms 可推迟至数十秒），s6 以焦点模拟 + 轮询等待解决；真实前台使用无此问题。

**验证期脚本级修正 4 枚（均 rig 脚本缺陷非产品）**：行标题徽标前缀匹配、待办按钮误配最近分区笔记项（.type-count 收紧）、同值写入被 React value-tracker 拦截（强制两段变更）、合成 input 事件不触发 onChange（改真实 insertText 路径）。

**对照各提交「待手工验证」清单的覆盖声明**：T01 排序七项（s1 全覆盖 + 磁盘终审 config 落盘）✅；T02 放大六项（s2 三路径/占位形态/无残留；DevTools 零 IPC 以代码核实替代——ImageLightbox 零 IPC 面）✅；T03 字数六项（s34 格式逐字 + s9 零字数行隐藏；watcher 跟随以 useMemo([body]) 代码核实）✅；T04 回顾五项（s34 随机排除当前；空池观察项②）✅；T05 文内搜索七项（s5 十二断言全覆盖）✅；T06 定位八项（s6 五项 + 降级/交接以单测与代码核实覆盖）✅；T07 草稿保护七项（s7 十二断言三意图全路径；CONFLICT 覆盖流以 commitDraft 逐字搬移核实 + 关闭保护不做 UNCLEAR-5 登记）✅；T08 标签治理六项（s8 十一断言 + 磁盘终审；隔离思源实例「本地改动」重推以零代码触碰 + 指纹既有语义核实替代）✅；T09 每日笔记五项（s9 九断言幂等双路；跨日翻转以固定时钟单测覆盖）✅；T10 待办六项（s10 七断言 + s11 终审；watcher 实时重算以 useMemo + collectTodos 缓存代码核实）✅。

---

## 8. Known Issues / 观察项分级清单

| 级别 | 项 | 说明与处置 |
|---|---|---|
| P3-1 | **逐文件例数声明口径不精确（本批 1 枚，文档准确性非测试质量）** | T07 提交说明「新增 draft-guard 9 例 + shortcuts 增量 4 例」分列合计 13 与提交总增 12（1030→1042）内部矛盾——draft-guard 实跑与 it( 计数均为 **8 例**；提交总数 1042 正确、实数 8+4=12 完全吻合，不虚报测试本身。与批次 4 P3-1 同类（该批为总增误作单文件，本批为单文件数多记 1）。其余 9 个提交的逐文件声明（note-sort 8/word-count 11/random-review 7/viewer-find 13/locate-intent 6/tag-governance 13/daily-note 9/todo-extract 13/config-store 5/shortcuts 逐提交 +3+4+1+4+4+2/ipc-contract 4）**全部与实跑吻合**。处置：登记在案；建议后续批次提交说明沿用「单文件例数 + 提交总增量」分列并附合计自校验（S5/release_plan 可附本表）。 |
| P3-2 | locate-intent.test 末例轻度冗余 | 「四事件枚举完备」例与前两例（consume 保留/其余清除）断言重叠——穷举防回归意图，无害非自证循环。处置：不阻塞不返工，观察。 |
| 观察项（既有，非本批引入） | siyuan-sync-engine「记录丢失重建→重建后本地有改动」并行抖动约 1/5 | 批次 1 起历批登记在案；本批 S3 施工期出现 2 次（T02/T09 提交说明登记，工程师各自复跑确认非回归）；**QA 侧两轮全量 0 次触发**（siyuan-sync-engine 48/48 ×2），src/core/siyuan/ 本批零 diff。处置：沿用先例——全量遇该例失败单独重跑确认，绝不改 siyuan 源文件；继续留观察池。 |
| 观察项（主理人 §7 移交） | GUI 不可驱动观察 3 枚 + 环境 artifact + rig 脚本修正 4 枚 | 均非产品缺陷（§7.1 如实记录）；lightbox-fallback/随机空池留安装后抽查口径。 |

**无 P0/P1/P2 级问题**：未发现源码缺陷、未发现测试断言缺陷、未发现红线违例、未发现回归。

---

## 9. 收尾清单核对（PRD §7 · 文档侧登记核对）

| §7 项 | 本批可核事实 | 文档侧待办（S5/主理人） |
|---|---|---|
| 7.1 交付完整性 | 10 提交中文 conventional 齐备 ✅；每迭代 typecheck + 全量绿（985/988/999/1006/1023/1030/1042/1063/1074/1087 声明与实算吻合，终态 1087/1087 实跑核实）✅；测试基线登记 972→1087 增量逐数吻合（本报告 §1/§2）✅；git 主线干净（工作树仅本报告）✅ | CHANGELOG v0.12.0 条目（Added 十特性 + **Changed 如实登记 C39 Esc 语义变更**——OQ2 已批准，S5）；安装包批次末统一 v0.12.0（S5）；roadmap 批次 1 裁定登记（主理人） |
| 7.2 验证 rig | 本批 rig = kb-verify-i50b1（主理人已完成验证） | release_plan「发布后事项」列 rig 清单终版供用户一键确认；清理时机 = 发布验证通过后经用户确认 |
| 7.3 观察池复评 | 本批新增观察项已在 §8 登记（P3-1 口径/P3-2 冗余/siyuan 既有抖动/GUI 观察 3 枚）；PRD §7.3 落选候选 15 项 + 既有观察池 12 项 + batch4 观察 8 项口径不变 | 复评机制 = 发布后 2–4 周试用观察期（主理人汇总） |
| 7.4 知识沉淀 | 本报告 + PRD/设计/提交说明为沉淀载体；✅/⚠️ 两面素材齐备（✅ 零快照噪音经既有去重规则天然达成/确定性冲突注入测试手法/乐观锁+串行+issues 三重兜底；⚠️ 提交说明逐文件例数自校验缺失教训——「分列数字须与总增自洽」纪律） | 主理人收尾 Cognee remember（项目库「个人项目与工具」批次 1 交付状态条目 + 经验库【Electron/桌面】【React/前端】【CSS/前端】打标条目，PRD §7.3 纪律） |

---

## 10. 结论

**IS_PASS = true。**

- 全量 1087/1087（54 文件）实跑核实：typecheck 绿、基线 972 零回归、增量 115 逐数吻合（88 新增 + 27 增量）；10 个提交总数与文件数链全部正确；历批登记 siyuan 并行抖动 QA 两轮全量 0 次触发。
- 九个新增测试文件公共 API 全覆盖、断言测真实行为（具体序/字节级对照/引用同一性/确定性注入/固定种子容差）、设计 §1.16 用例清单无遗漏；边界钉死到位（⌈n/400⌉ 三边界/未闭合围栏/开闭围栏长度/UTF-16 代理对/闰日/tab 折算/clamp/乐观锁确定性注入/缓存引用同一性/零快照 readdir 对照）。
- 红线全数通过：零新增依赖（package.json/lockfile diff 空）、config 仅 C33 list 段零禁区键、受保护文件（note/history/bulk/frontmatter/siyuan 主体/tokens.test/shortcuts.ts/vault/safe-fs/prefs/tag-service）零 diff、Esc 层序终态四处同步（头注/closeTopLayer/overlayOpen 16 项/shortcuts.test）、思源语义零破坏（零代码触碰零特殊处理）、界面文案 PRD 定稿逐字抽查全过、浮层零自建 Esc 监听、global.css 新增零字面量。
- 12 处偏差逐条独立判定全部接受（四处重点复核项——T05 stepInNoteFind 签名增参、T07 parseTags 移除、T08 串行不复用 runSerial、T10 computeVisibleIds 击穿清单外调用点——逐一核实成立）；无一处源码 bug。
- 已知问题 4 枚均 P3/观察级（T07 例数声明多记 1 / locate-intent 末例冗余 / siyuan 既有抖动 / GUI 观察移交），无阻塞项。
- §7 主理人隔离手工验证实录已并入（rig kb-verify-i50b1：91 断言 0 失败 + 3 观察项 + 环境 artifact 与脚本修正如实记录，无产品缺陷）。

**路由判定：Send To: NoOne（全部通过）**——可交主理人进入 S5 发布阶段（CHANGELOG v0.12.0 条目含 Changed 登记、安装包、rig 清理与知识沉淀按 §9 清单执行）。

*本报告为 50 迭代计划批次 1（v0.12.0）S4 测试审查交付物；落盘 `deliverables/iteration-50/batch1/test_report.md`。*