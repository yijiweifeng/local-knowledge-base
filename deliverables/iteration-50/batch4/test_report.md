# Test Report · 批次 4（v0.15.0「检索语法二批与安心闭环」）S4 测试审查

> 撰写：S4 QA 工程师 严过关 ｜ 日期：2026-12-20 ｜ 对象：50 迭代计划批次 4 全部施工提交（`a002dfa..cd8d201`，10 个提交 = 10 迭代 = T01–T10；HEAD `cd8d201`，main 已同步 origin——`git status -sb` 无 ahead 核实）
> 依据：`deliverables/iteration-50/batch4/prd.md`（540 行，C63–C72 验收标准与文案定稿；§6 九条 OQ——OQ1 C63 收口已获主理人代理批准、OQ4 默认变体 B 零步增、「区分分支来源」验收口径全局门槛、C69 冒泡面盘点纪律）、`deliverables/iteration-50/batch4/system_design.md`（1000 行，G1 IS_PASS；D1–D6 定夺 / §7 任务卡 / §8 共享约定 / §9 完成判定 / UNCLEAR 14 条）、10 提交说明正文（实现要点/测试计数分列/受控登记/待手工验证清单/偏差记录）、结构先例 `deliverables/iteration-50/batch3/test_report.md`
> 施工提交：`74744cc` T01 C70 ｜ `da19488` T02 C71 ｜ `07b5ae6` T03 C63 ｜ `a97d38a` T04 C64 ｜ `926fce9` T05 C65 ｜ `6071cf3` T06 C66 ｜ `f85db49` T07 C67 ｜ `7430868` T08 C68 ｜ `f3920bf` T09 C69 ｜ `cd8d201` T10 C72；基线 `d8966bb`（v0.14.0；测试基线 = 1408 例 / 67 文件）

---

## 1. Summary

| 项 | 值 |
|---|---|
| Total Tests | **1530**（73 个测试文件） |
| Passed | **1530**（QA 四轮全量均一次通过：第 1 轮常规 reporter 73 文件 1530/1530（Duration ≈ 7.6s）+ 第 2 轮 JSON reporter 逐文件计数轮 73 文件 1530 + 第 3/4 轮后台并行负载轮各 73 文件 1530——siyuan-sync-engine 48/48 ×4，**历批登记 siyuan 并行抖动项经 T10 治理后 QA 四轮全量 0 次触发**，详见 §2/§3/§9） |
| Failed | **0** |
| typecheck | **绿**（`tsc --noEmit -p tsconfig.json`，无错误输出，exit 0） |
| 构成 | 既有基线 **1408**（67 文件，全数保持零回归）+ 新增测试文件 6 枚 **52**（item-list-lock-badge 4 / storage-detail 7 / title-collision 18 / bulk-trash-disclosure 8 / bulk-pdf-plan 7 / bulk-pdf-export 8）+ 增量扩展 6 枚 **70**（storage-service +6、search-syntax +34、mcp-tools +12、delete-confirm +11、pdf-export +6、ipc-contract +1）；52 + 70 = **122**，1408 + 122 = **1530**，与工程师声明终态逐数吻合。**逐提交例数链经 git diff `it(` 行数独立实算全部吻合**（§2）——唯 T02 分列基线数「19→25」与实算「15→21」不符（增量 +6 与总数链 +13/1425/1530 正确，属分列口径记录误差，P3 登记 §5.2-⑦/§9）；文件数链 67→68→69→69→69→69→70→71→73→73 逐提交吻合。基线口径交叉验证：基线全仓 `it(` 锚定 grep 合计 1387 + url-sanitize `it.each(sharedCases)` 展开 21（sharedCases 22 − 1 行）= **1408** 精确吻合——计数惯例 1:1 钉死（storage-service 无 it.each，15→21 为确定事实）。 |
| Routing Decision | **Send To: NoOne（全部通过）**。未发现源码缺陷；受控例外 3 处逐一举证正当（断言零弱化核实，§5.2）；偏差登记 5 条复核全部接受 + QA 独立发现 2 枚 P3 级微差（T02 分列数记录误差 / BulkActionBar 终态卡呈现优先级边缘——均不阻塞，§5.2/§9）；未发现需修正的测试代码缺陷。 |
| 测试轮次 | 1 轮审查 + 稳定性复跑（全量四轮，均绿），未触及 2 轮上限的修复循环。 |
| build | **未运行**（遵守硬约束：QA 隔离纪律禁 build/pack、禁启动 electron、零 git 写操作、不触碰真实数据目录/真实思源、不使用 mcp__knowledge-base 工具）。仅 vitest / typecheck / git 只读命令 / 源码走读。 |

**Coverage 估计（定性）**：本批新增 4 个纯函数模块（renderer/lib title-collision/storage-detail/bulk-pdf-plan + delete-confirm 只增两函数）与主进程 exportPdfToDir 分支全部公共 API 均有用例；C63 词法收口全形态钉死（引号感知单遍扫描——成对短语/引号作 token 边界两形态/未闭合容错逐字回归/未闭合+后续引号交互/引号内字面/空短语边界/邻接不产生空 token/普通查询恒等主断言）；C64 排除（`-词` body 不敏感子串含围栏联动/`-tag:值` 精确/同型合取否定逐条件破坏/跨族 AND/空值诚实/`--词`/词中 `-`/引号内字面/混合与纯排除路径/hasOps+emptyResult 源码级结构断言两次增量形态钉死）；C65 任务（三前缀互斥判定序/大小写不敏感/scope 三态 × 命中未命中/checked x|X 两态/围栏排除联动/term 子串/同族 OR/跨族 AND/空值诚实/混合与纯任务路径）；C66 两工具编排（empty 四态空集/token 路径同源过滤/纯操作符 limit 截断/任务双端同源/普通查询恒等 + get_forwardlinks 聚合去重 refCount 首现序/多目标/自引用/NotFound 信封/回收站口径/**与 buildLinkGraph outBySource 同源聚合等价断言**防直算空真/零写入目录对照）；C67 纯函数 7 例 + 族文案 2 例 + 单条编排 3 例 + 批量编排 6 例（m 计数/同 id 跳过不计/集内互同名/零追加/取消态不聚合/非 restore 重置——window.kb 桩直测）；C68 计数 7 例 + 文案 4 例 + 编排 8 例（>20 零引用逐字/有引用模板/preDisclosed 标志/取消零变更/≤20 直通零确认框/终态保留/事前不重复/取消追加/非 trash 重置）；C69 主进程 6 例（命名序号大小写不敏感/清理必达/busy 互斥/落盘失败中文/**无 showSaveDialog 调用断言**/printToPDF 参数口径/现状分支防互串）+ 文案组合 7 例 + 编排 8 例（目录取消 no-op/成功路径 dir 两态载荷 + 进度双呈现捕获/篇间取消检查点/单篇失败不中断/守卫族/startBulkRun 互斥/pdfLastDir 记忆/取消与关闭动作）+ 动作表 33 维持源码级断言；C70 三分支结构断言 4 例（接入点数 = 3/类名+文案双特征/isNoteLocked 同源消费 ×3/搜索分支不接入）；C71 inspect 6 例（三子目录字节/恒等和 = media/缺失 = 0/空目录三值 0/flat 三值 0/只读断言）+ 展示纯函数 7 例（formatBytes 三档/三值组合/全零/大数/类型契约源码级钉死）。C72 治理以根因报告 + 48 例零弱化 + 10 连跑（S3）+ QA 4 轮独立观察为验收形态。渲染层组件交互（徽标并存渲染/进度区/终态卡/确认框 \n 呈现/状态栏文案）为 DOM/CSS 交互，项目无 jsdom 自动化基建（设计 §1.13 豁免口径），由主理人隔离手工验证覆盖（§8，66 断言全绿已并入）。未配置覆盖率工具（零新增依赖约束），不引入。

---

## 2. 运行实录

- **`npm run typecheck`**：绿（无输出 = 无类型错误，exit 0）。
- **全量 `npx vitest run` 第 1 轮**：**73 文件、1530/1530 通过**（Duration ≈ 7.6s）——终态一次通过。
- **全量第 2 轮**（JSON reporter 逐文件例数提取轮）：73 文件、1530/1530 通过；siyuan-sync-engine.test.ts 48/48 绿。
- **全量第 3/4 轮**（后台并行负载轮，抖动观察）：各 73 文件、1530/1530 通过；siyuan-sync-engine 48/48（6716ms/6682ms）。**QA 侧四轮全量累计 siyuan 族 0 次触发**——T10 治理后抖动消除（§3 手法实证 + §9 观察项状态更新）。
- **增量逐数核对**（三方吻合：逐提交声明计数 vs git diff `it(` 行数独立实算 vs 终态 JSON reporter 实数）：
  - 逐提交净增量实算（`git diff <prev>..<commit> -- "src/**/*.test.ts"` 锚定 `it(`/`test(` 增删行）：T01 +4−0 / T02 +13−0 / T03 +12−0 / T04 +11−0 / T05 +11−0 / T06 +13−1（净 +12——−1 为工具数断言 13→14 受控更新，§5.2 例外一）/ T07 +18−0 / T08 +19−0 / T09 +22−0 / T10 +0−0——**合计 +122**；逐提交声明 +4/+13/+12/+11/+11/+12/+18/+19/+22/+0 **全部吻合** ✓。总数链 1408→1412→1425→1437→1448→1459→1471→1489→1508→1530→1530 复算正确 ✓。
  - 6 个新增测试文件实跑 52 例：item-list-lock-badge 4 / storage-detail 7 / title-collision 18 / bulk-trash-disclosure 8 / bulk-pdf-plan 7 / bulk-pdf-export 8——与声明分列（0→4/0→7/0→18/0→8/0→7/0→8）全部吻合 ✓。
  - 6 个增量测试文件基线（d8966bb）grep 计数 → 终态 JSON 实数：search-syntax 28→62（+34 = T03+12 / T04+11 / T05+11，逐提交吻合 ✓）、mcp-tools 44→56（+12，T06 ✓）、delete-confirm 18→29（+11，T08 ✓）、pdf-export 7→13（+6，T09 ✓）、ipc-contract 56→57（+1，T09 ✓）、storage-service **15→21**（+6 增量正确；**声明分列「19→25」之基线/终态数与实算不符——P3 登记 §5.2-⑦**：基线锚定 grep 15 处 `it(`、无 it.each、T02 diff 纯增 64 行 6 枚新 `it(`、终态 vitest 21——「+6」与「+13 = 1412→1425」总数链均正确，唯分列两端的数字记录有误）。
  - 文件数链复算：67 基线 → T01 +1（item-list-lock-badge）= 68 → T02 +1（storage-detail）= 69 → T03–T06 零新文件 = 69 → T07 +1（title-collision）= 70 → T08 +1（bulk-trash-disclosure）= 71 → T09 +2（bulk-pdf-plan/bulk-pdf-export）= 73 → T10 = 73——**与逐提交声明及终态 JSON 实数 73 全部吻合** ✓。
- **受保护测试零回归**：siyuan-sync-engine 48 / siyuan-sync-planner 67 / siyuan-convert 43 / siyuan-client 23 / siyuan-sync-store 11 / note-service 30 / bulk-service 31 / search-syntax 既有 28 例 / shortcuts 95 / tokens 13 / config-store 58 等四轮全绿（计数经 JSON reporter 逐文件核对）。
- **QA 隔离纪律**：全程未触碰源码/配置/测试（本报告落盘为唯一写操作），零 git 写操作（逐提交计数全部经 `git diff`/`git show`/`git grep` 只读命令），未运行 build/pack，未启动 electron 实例，未访问 `%APPDATA%\local-knowledge-base` 与 `F:\tool\zsk\data`，未连接真实思源，未 taskkill msedge，未使用 mcp__knowledge-base 工具。工作树 clean（仅本报告新增），HEAD = `cd8d201` 与审查对象一致，main 与 origin/main 同步无 ahead。

---

## 3. T10 siyuan 并行抖动治理专项复核（C72 · `cd8d201`）

> 背景：批次 1 起历批登记「记录丢失重建→重建后本地有改动」~1/5 并行抖动（本批 S3 施工期 T06 验证期 6 次全量 4 次触发、T09 验证期 S9「非法文档 ID 丢弃」1 次触发——提交说明如实登记）；release_plan §6.5 点名议题，C72 选定治理。设计 D5 三层口径：测试层确定化默认（siyuan 源码零 diff）→ 引擎注入缝受控例外（三重登记）→ 行为语义变更红线零容忍。以下五项为 QA 独立复核（不采信提交说明结论，逐项源码/git 实证）。

### 3.a 根因报告实证 —— **根因成立，归因枚举诚实**

- **引擎 fire-and-forget 实锤**：`siyuan-sync-engine.ts` 现行源码 grep 核实 **恰 4 处** `void this.deps.store.save().catch(() => undefined)`（L644 终态保存/L757 cancel 终态/L774 persistRunSummary/L1330 markInterrupted 相关终态）——与根因报告登记行号逐一对应 ✓；save = atomicWrite tmp+rename 延迟落盘语义与报告一致 ✓。
- **症状机理复核**：两用例失败形态「预期 waiting-confirm 实得 completed」与报告推演吻合——「记录丢失重建」用例 `await firstPush()` 后立即 `rm(记录文件)`（L493/L515）：若 firstPush 终态的 fire-and-forget save 在 rm 之后落盘（并行负载 I/O 争抢下 rename 延迟），记录被旧内容「复活」→ 下次 precheck load 见非空 items → 无 first-sync/无重建 → 直跑更新 → 'completed'。「单独重跑恒绿/并行 ~1/5」症状与负载相关时序竞态完全一致 ✓。
- **候选面排除复核**：(a) sleep 面——harness 既有 `sleep: async () => undefined` 注入在位（设计 §1.1-⑫ 实锤，排除成立）；(b) Date.now（L460 startedAtMs/L660 进度节流）——复核两用例断言面确无该两字段比较（排除成立）；(d) fixture 共享态——createTestEnv per-test tmpdir 隔离在位（排除成立）；(e) 文件系统时序——与 (c) 同根（一并治理口径成立）。报告含「不可完全归因」诚实口径预留——本例归因闭环，无该形态遗留 ✓。
- **判定**：根因定位报告（提交说明 + 测试文件头注双层登记）成立，归因枚举逐条实证。**通过**。

### 3.b 修复手法正当性 —— **测试层确定化，引擎语义零改动**

- **Proxy 缝观察性核实**（现行 setup 实读）：`storeProxy = new Proxy(env.syncStore, {...})` 仅拦截 `get`——`save` 属性返回包装函数（`target.save()` 真调用 + Promise 入 pendingSaves 队列 + 原样返回同一 Promise）；其余属性 `Reflect.get(target, prop, target)` + 函数 bind(target) 委托——**引擎经 deps 获得的 store 行为与直传 env.syncStore 完全等价**（save 语义/this 绑定/其余属性访问零变化）；引擎源文件对 Proxy 无感知（fire-and-forget 语义零改动——非引擎注入缝，不触发受控例外三重登记路径，与申报一致）。
- **drainSaves 排空语义核实**：`while (pendingSaves.length > 0) { batch = splice(0); await Promise.all(batch); }`——批式循环覆盖 drain 期间新发起的链式写；firstPush/firstPull 改为 `const result = await resume(...); await h.drainSaves(); return result;`——resume 解析后、测试对记录文件的任何操作前，全部已发起写完成 → 文件状态确定。
- **竞态面覆盖核查（QA 独立枚举）**：测试文件内全部「引擎执行后触碰记录文件」操作点逐一核对——rm ×2（L493/L515，「记录丢失重建」两用例）、篡改+save（L1287，S9）、readFile（L1240，S7 Token 保密扫描）——**全部位于 firstPush/firstPull（已排空）之后** ✓；seedItem 内 save（L243/454/676/696/865）与直写 save 均处于引擎执行前（boot/makeNote 阶段，无 pending 引擎写）——无竞态面；直接 resume 不经 firstPull 的用例（S2/S4/拉取删除跟随等）resume 后仅读内存 rec() 与假思源状态，不触记录文件——排空覆盖无遗漏 ✓。
- **判定**：手法为测试层确定化（harness 装配 + 异步序排空），引擎注入缝零触碰、同步语义零改动、确定化注入属 permitted 范畴。**正当**。

### 3.c 断言零弱化对照 —— **48 例描述与断言逐字未动**

- `git diff 7430868..cd8d201 -- siyuan-sync-engine.test.ts` 全量走读：+74/−4 行构成 = 头注根因报告块（+34 行）+ Harness 接口 drainSaves 声明（+10 行）+ setup Proxy 缝与 drainSaves 装配（+22 行）+ firstPush/firstPull 各 1 行改 2 行（await 排空后返回）；**删除 4 行 = `store: env.syncStore,` ×1 + `return { env, ... }` ×1 + firstPush/firstPull 原 return 行 ×2**——全部为装配/返回结构行；**零 `it(`/`describe(`/`expect(` 行变更**（grep 实证）——48 例描述文本与断言逐字未动，受保护测试纪律达成（确定化注入 permitted、断言弱化 prohibited）。
- **判定**：零弱化成立。**通过**。

### 3.d 验收口径复核 —— **10 连跑申报 + QA 4 轮独立观察**

- S3 申报「全量 10 连跑零触发（run 1–10 全部 1530/1530，vitest 并行配置零变更）」——历史记录不可回放核验，按申报采信 + 手法正当性支撑（§3.b 竞态面覆盖无遗漏 → 触发机理消除）。
- **QA 独立观察**：四轮全量（常规 ×1 + JSON ×1 + 后台并行负载 ×2）全部 73 文件 1530/1530，siyuan-sync-engine 48/48 ×4 **零触发**——治理效果与申报一致（批次 3 QA 两轮 0 触发系低负载偶发口径，本批 T06 验证期实测高负载 4/6 触发——治理前后对照显著）。
- **判定**：验收口径达成（S3 10 连跑 + QA 4 轮双重佐证）。**通过**。

### 3.e 边界核实 —— **引擎源码零 diff + 并行配置零变更**

- `git diff a002dfa..cd8d201 --stat -- src/core/siyuan/` = 仅 `siyuan-sync-engine.test.ts` +74/−4——**引擎源文件（siyuan-sync-engine.ts/siyuan-sync-planner.ts/siyuan-convert.ts/siyuan-client.ts/siyuan-sync-store.ts）零 diff** ✓（G2 申报「仅测试文件 +74/−4」核实一致）。
- vitest 并行配置零变更（vitest.config/package.json test script 零 diff——package.json 全文件零 diff 涵盖）✓；全批 `custom-kb-*` grep 零新增（红线纪律陈述文字除外，沿历批口径）✓。

**T10 治理复核结论：IS_PASS 口径内成立——根因定位实证、手法正当（引擎零 diff/断言零弱化/竞态面覆盖无遗漏）、验收双重佐证；未触引擎注入缝受控例外路径；行为语义零变更红线达成。**

---

## 4. 测试质量审查（逐文件 · 断言是否真实测行为 + 边界覆盖）

### 4.1 `src/shared/__tests__/search-syntax.test.ts`（28→62，+34，增量有效——本批最大纯函数面）

**T03 引号感知词法收口 12 例**：多词短语含空格（`"季度 总结"` → phrases 单元素）；命中/未命中联动（body 含带空格短语命中 + 两词分散笔记不命中——提取→匹配双粒种子）；引号空格混合组合（`"a b" tag:x` 短语+tag 各就位）；引号作 token 边界（`a"b c"d` → 词 a + 短语 b c + 词 d——D1 定稿口径）；引号邻接多段（`"a"b"c"` → 短语 a + 词 b + 短语 c——收口有意变更 §1.1-① 分列钉死）；**未闭合容错零回归**（`报销 "季度 总结` → 三普通 textToken 逐字——既有形态锚）；未闭合+后续引号交互（`"a b"c"` → 短语 a b + 普通段 c"）；引号内 `-`/tag:/type: 字面不作操作符；空短语边界（`""` → 空串短语 includes('') 恒真等价无约束不抛错——UNCLEAR-13 如实）；邻接不产生空 token（`a""`）；**普通查询恒等主断言**（无引号全普通 token → 全 AST toEqual 十字段完整形态与 v0.14.0 恒等）；buildOperatorHits 纯短语路径（同型 OR + updatedAt 倒序 + snippet 空串）。
**T04 排除语法 11 例**：`-词` 提取三形态（`--词` 仅剥首个余下原样/词中 `-` 普通词）；`-词` 排除 body 不敏感子串**含围栏内同排除**（全文口径联动）；`-tag:值` 提取（trim + 空值 emptyExclude）；`-tag:值` 排除精确大小写敏感（不敏感不命中）；**同型合取否定逐条件破坏**（`-a -b` = 不含 a 且不含 b——与正向同型 OR 区分钉死）；跨族 AND（tag:报销 -归档）；空值诚实（`-`/`-tag:` → matchesSyntax false + buildOperatorHits []）；引号内 `-` 字面（`"-x"` 为短语非排除——T03 地基联动）；混合查询（meeting -work 两维各就位）；纯排除路径（全活跃减法 + 倒序 + snippet 空串）；SearchBar hasOps/emptyResult 源码级结构断言（第一次增量形态）。
**T05 任务操作符 11 例**：三前缀提取互斥（scope any/todo/done——判定序长前缀先判）；操作符名大小写不敏感（TASK:/Task-Todo:/Task-Done:）；scope 三态 × 命中/未命中（task 全含/todo 仅未完成/done 仅已完成）；checked 两态 x|X（GFM 口径联动——[X] 大写同为已完成）；围栏内任务行排除联动（extractTodos 资产口径）；term 子串大小写不敏感；同族 OR（task:a task-todo:b）；跨族 AND（tag:工作 task:报销）；空值诚实（task: 空 term）；混合查询 + 纯任务路径；SearchBar hasOps/emptyResult 第二次增量形态钉死（完整四标志断言）。
既有 28 例零弱化（受控 toEqual 扩展 3 处——§5.2 例外三）；PRD C63/C64/C65 单测清单逐项覆盖无遗漏。

### 4.2 `src/renderer/lib/__tests__/title-collision.test.ts`（18 例，新增，有效——C67 纯函数+编排双面）

findTitleCollisions 7 例：集外同名（活跃库同名 → 冲突）；**集内互同名**（候选 ['周报','周报','日报'] → ['周报']——多重度口径自然捕获 + 保序去重）；零冲突；excludeIds 排除（还原集自身 id 不计活跃侧——单候选场景活跃侧排除后仅 1 不冲突）；大小写敏感精确（Weekly/weekly 不冲突）；空集与空候选双空；候选标题 trim 口径（' 周报 ' 先行 trim 后精确比较）。restoreDisclosedMessage 2 例：null →「已还原」现状逐字；非 null → 定稿模板逐字（「已还原。库中已存在同名笔记「周报」，[[周报]] 相关链接将无法自动解析。」——PRD 定稿）。单条编排 3 例（window.kb 桩直测——noteRestore 调用序记录）：零冲突「已还原」逐字；有冲突定稿文案；**候选缺失防御**（trashNotes 无该 id → 现状文案 + 还原通道照常执行 restoreNoteCalls=['t1']——预检防御路径不阻断）。批量编排 6 例：m 计数（t1 冲突/t2 不冲突 → 1）；同 id 跳过不计（issues id 集排除 → 成功集空 → 0）；集内互同名 m=2；零追加 0；**取消态不聚合**（cancelled → 0——UNCLEAR-4 诚实口径）；非 restore 终态重置（初值 5 → trash 终态归零——防陈旧残留）。beforeEach store 复位 + afterEach window 恢复纪律在位。

### 4.3 `src/renderer/lib/__tests__/bulk-trash-disclosure.test.ts`（8 例，新增，有效——C68 编排面）

事前披露 4 例：>20 零引用（confirm 捕获 **双重断言**——buildBulkTrashConfirmText(25,0) 函数同源 + 现状基线文案逐字「将移入回收站 25 条笔记。回收站中的笔记可逐条还原。是否继续？」+ preDisclosed=false + refCount=0）；>20 有引用（N=2 模板 + 追加行 toContain「另有 2 篇笔记引用了本批笔记，删除后这些链接将成为未解析链接。」+ preDisclosed=true + refCount=2）；>20 取消（confirm 一次 + **未发起三证**——bulkProgress null/pendingBulkRequest null/refCount 0——取消行为零变更）；≤20 直通（**零确认框断言** confirmCalls 长度 0——零交互步增 + refCount=1 + preDisclosed=false + pendingBulkRequest 登记）。终态口径 4 例（每路径恰一次）：≤20 事后终态保留 refCount（组件消费条件成立）；>20 事前已披露终态不重复（preDisclosed=true → 组件 !preDisclosed 条件不渲染）；取消终态 refCount 保留（UNCLEAR-6 口径）；非 trash 终态重置（restore 终态归零双字段）。window.confirm mock 捕获 + 测后恢复纪律在位；seedBulk 构造器（N 选中 + M 引用者引用选中0——N=引用者并集去重口径与主理人 rig 实录一致）。

### 4.4 `src/renderer/lib/__tests__/delete-confirm.test.ts`（18→29，+11，增量有效）

countBulkTitleRefs 7 例：并集去重（多引用者引不同选中 → 2）；选中集自身排除（批内互引不计 → 0）；混合场景（批内互引+外部引用 → 仅外部计入 1）；零引用 0（零披露基线）；围栏排除联动 scanWikiTitleRefs（围栏内引用不计 0）；**同名歧义标题计入**（C01 宁多勿漏诚实披露——引用同标题者均计 2）；多选中被同一引用者引用 → 并集去重计 1。buildBulkTrashConfirmText 3 例：N=0 现状文案逐字（L1261 基线零回归）；负数防御（refCount=-1 归一现状）；N>0 两行模板（\n 分隔——呈现为隔离手工验证项 C56 T05 先例）。buildBulkTrashResultLine 1 例：定稿文案逐字（「已成为未解析链接」措辞）。既有 18 例零弱化（零删除行——纯追加 +85 行）。异常降级归编排层口径（纯函数内不吞错——store 侧 try/catch 两口径分列，bulk-trash-disclosure 与 store 走读双证）。

### 4.5 `src/main/__tests__/pdf-export.test.ts`（7→13，+6，增量有效——依赖注入缝编排面）

exportPdfToDir mock deps 记录面 6 例：成功路径（临时文件 `kb-export-<pid>-<ts>-<seq>.html` 正则钉死——每篇独立序号防御 D4⑤ + loadFile 同路径 + **printToPDF 参数口径 toEqual({printBackground:true,pageSize:'A4',displayHeaderFooter:false}) 定稿零变更** + **dialogOptions 长度 0——无保存对话框分支断言** + 命名「笔记标题.pdf」+ 返回 {fileName} + 清理必达 destroyed=1/removed=[tmp]）；同名序号大小写不敏感（dir 已存在同名 .pdf → 「笔记标题 (2).pdf」——ExportNaming 既有形态）；失败中文（printToPDF 异常 → CoreError「PDF 导出失败：模拟打印失败」+ 清理必达）；**busy 互斥确定性闸门**（占用中 rejects「已有 PDF 导出任务进行中」+ 终态释放后可再发起——非时序赌博）；落盘失败中文（writeFile 异常 →「PDF 导出失败：磁盘只读」+ 清理必达）；**exportPdfFromHtml 现状分支零回归**（dir 缺省 → 取消静默 null + 对话框照常弹一次——两态分流不互串防互串断言）。既有 7 例零弱化（7→13 纯追加 +77 行）。清理必达三路径 + busy 纪律 + 命名职责留主进程——C60 红线全复用钉死；实机窗口/打印管线为隔离手工面（观察项②）。

### 4.6 `src/renderer/lib/__tests__/bulk-pdf-export.test.ts`（8 例，新增，有效——C69 store 编排直测）

目录取消 no-op（pdfLastDir/pdfBatchRunning/pdfBatchResult 全不动 + exportCalls 0 + statusMessage null——零状态变更钉死）；成功路径（**dir 两态载荷每篇在位断言** exportCalls.every(dir==='/out-dir') + pdfLastDir 会话回写 + 终态 toEqual({okCount:2,failCount:0,failReasons:[],dir}) + 终态文案定稿逐字 + **进度双呈现捕获**——noteExportPdf 调用时刻 pdfBatchProgressText 快照「正在导出 PDF 1/2…」/「2/2…」与状态栏同源）；篇间取消检查点（首篇完成后置位 → 后篇不执行 exportCalls 长度 1 + okCount=1 + 取消文案「已取消：已完成部分保留（已导出 1 个文件）」逐字 + **终态复位 pdfCancelRequested=false**——C25 纪律）；单篇失败不中断（failReasons 逐条 [{title:'乙',reason:'PDF 导出失败：磁盘只读'}] + okCount=1/failCount=1 + 完成文案——runSerial 口径同款）；守卫族（bulkProgress 占用 → 拒绝文案 + 空选中 →「请先勾选要操作的笔记」不触达对话框）；**startBulkRun 互斥守卫一行**（pdfBatchRunning=true → bulkTrashSelected 守卫拒绝 + pendingBulkRequest null——D4③ 双向互斥）；pdfLastDir 会话记忆（二次发起 dialogChooseDir options.defaultPath 携带上次目录——stub 捕获）；cancelBulkPdf/dismissPdfBatchResult（置位 + 非运行中防御 no-op + 终态卡关闭）。

### 4.7 `src/renderer/lib/__tests__/bulk-pdf-plan.test.ts`（7 例，新增，有效）

文案组合纯函数：buildProgressText（1/3、3/3 两形态）；buildDoneText（3,0 / 2,1）；buildCancelledText（0/2——含零边界）；buildFailReasonLines 三态（title 非空「{title}：{reason}」/title 空仅 reason 防御/空清单 []）；**命令面板动作表 33 维持源码级断言**（commands.ts `id: '` 计数 = 33——零动作增量口径 T09 登记）。PRD 定稿逐字双断言（函数同源 + 字面逐字）。

### 4.8 `src/renderer/components/__tests__/item-list-lock-badge.test.ts`（4 例，新增，有效——结构断言）

三分支 badge-lock 接入点数 = 3（防漏接/重复接入）；徽标形态双特征（`className="badge badge-lock">已锁定</span>` ×3 正则计数 + 类型徽标 `badge badge-${note.meta.type}` 特征不同源断言——**分支来源口径 batch2 P3-2 纪律**）；isNoteLocked 同源消费（import 行 + `const locks = useApp((s) => s.locks)` 订阅 + `isNoteLocked(locks, note.meta.id)` 调用 ×3）；搜索分支不接入（计数恰 3 即证——§1.1-⑧ 实读如实登记非遗漏）。readFile 源码级手法（tag-manage-dialog.test 先例同款）；组件交互（实时刷新/并存渲染）为隔离手工验证项（§8 s2 覆盖 7 断言）。

### 4.9 `src/core/__tests__/storage-service.test.ts`（15→21，+6，增量有效）+ `storage-detail.test.ts`（7 例，新增）

inspect mediaDetail 6 例：三 fixed 子目录各自字节（{images:4,videos:5,audio:4} 具体值）；**恒等断言**（images+videos+audio = dirSizes.media——分解自洽）；缺失子目录 = 0（{images:0,videos:5,audio:0}——dirBytes 缺失 = 0 口径）；空媒体目录三值 0；**flat 布局三值 0**（无子目录诚实口径 + dirSizes.media=5 散落文件形态如实——UNCLEAR-5 登记面）；只读断言（inspect 前后目录字节零变化 + entries 不变）。storage-detail 7 例：formatBytes 三档（0/512 B、1024/1536 → 1.0/1.5 KB 一位小数、1MB/8.4MB → 1.00/8.40 MB 两位小数——收编口径逐字钉死）；formatMediaDetailLine 三值组合 + 全零 0 B（OQ8④ 恒渲染）+ 大数（1GB → 1024.00 MB）；types.ts 源码级钉死 mediaDetail? 可选字段形态（只增契约）。

### 4.10 `src/mcp/__tests__/mcp-tools.test.ts`（44→56，+12，增量有效）

search_knowledge 操作符编排 5 例：**empty 四态空集**（tag:/type:非法/-/task: → total 0 hits [] 不发索引请求——桌面空短路同源）；token 路径过滤（tag:报销 -归档 跨族 AND 与桌面 filterHitsBySyntax 同源等价——干净笔记命中断言）；纯操作符路径（buildOperatorHits 全活跃过滤 + limit 截断——UNCLEAR-11 参数语义忠实）；任务操作符双端同源（task-todo: 与桌面 matchesSyntax 同一纯函数——shared 天然可达）；普通查询恒等零回归（token 直通 + 溯源）。get_forwardlinks 7 例：聚合去重 refCount（双引同目标合并计数——首现序保序 counter 镜像）；多目标各计其数；自引用忠实含入（出链节现——UNCLEAR-2 对称）；NotFound 中文信封逐字（「笔记不存在: {id}」）；回收站不可为目标/来源（删后来源侧不建链——宁缺勿错 wiki-links L272 口径）；**与 buildLinkGraph(notes).outBySource 同源聚合等价断言**（防直算空真——get_backlinks 先例同款）；零写入（调用前后 notes/ 目录清单不变——全只读纪律）。工具数受控更新（13→14 注册断言 + 名单含 get_forwardlinks + Token 扫描 texts 14——§5.2 例外一）。

### 4.11 夹具与受保护测试改动（非断言弱化）

- 受保护测试全数零 diff：note-service 30/bulk-service 31/siyuan 族（engine 48 仅 T10 治理装配面——§3.c 断言零弱化实证/planner 67/convert 43/client 23/store 11）/frontmatter 16/safe-fs 18/history-service 24——四轮全绿。
- tokens.test.ts 零 diff（COLOR_TOKENS 名单零增量——global.css 零 diff 同证）；shortcuts.test.ts 零 diff（Esc 层序 17 项零插入——D4⑥ 盘点结论落地）；commands.ts 零 diff（动作表 33 维持——bulk-pdf-plan.test 源码级断言钉死）。
- 既有断言受控变更全数在册（§5.2 例外一至三 + 偏差①②）：mcp-tools 工具数联动/ipc-contract import 行与载荷两态/search-syntax toEqual 形态扩展——其余一律只增不改（逐文件删除行核实：delete-confirm/storage-service/pdf-export/bulk 系列零删除行；search-syntax 删除行仅结构性 1 处 EOF 行 + toEqual 期望对象 2 处字段行——§5.2-①）。

### 4.12 总体评价

六个新增测试文件 + 六个增量文件全部断言真实行为（具体值/逐字对照/引用同一性/确定性注入（busy 闸门/调用时刻进度捕获/confirm 捕获）/跨模块口径联动（scanWikiTitleRefs·buildLinkGraph·ExportNaming·note-lock·todo-extract）/源码级结构断言（ItemList 三分支/SearchBar 两次增量/动作表 33/types 契约）），无空断言、无自证循环、无恒真断言；设计 §1.13 测试表逐行用例清单全覆盖无遗漏；边界钉死到位（空短语/未闭合交互/词中 -/checked 大写/flat 散落文件/负数防御/首篇即取消/终态复位/候选缺失防御/取消态不聚合/陈旧值重置）。

---

## 5. 设计一致性 + 偏差判定表

### 5.1 设计 D1–D6 定夺逐条核对（重点项）

| 定夺 | 设计要求 | 实现核实 | 判定 |
|---|---|---|---|
| D1 C63 词法收口 | scanTokens 私有单遍扫描；引号内字面/引号作 token 边界/未闭合并入当前段/邻接不产生空 token；判定链序 tag:→type:→（T04）`-`→（T05）task 三前缀→兜底；quoted 永不进前缀判定；普通查询恒等 | search-syntax.ts 实读全量走查：扫描逻辑与 D1 逐条吻合（含 `a"b c"d`/`"a"b"c"`/`"a b"c"` 三边界形态与未闭合 `报销 "季度 总结` 容错——QA 手工推演与单测双证）；判定链序实读一致；12 例钉死 | ✅ 一致 |
| D2 C64/C65 AST 与组合语义 | AST 只增（excludes/excludedTags/emptyExclude + tasks/emptyTask）；排除 = body 不敏感子串合取否定 + excludedTags 精确；任务 = extractTodos 单调用 + scope 三态 + term 子串 + 同族 some OR；empty 四标志首检；matchesSyntax 单一来源 filter/build 零变更；hasOps 两次增量同点错峰；emptyResult 四标志族 | 实读一致：AST 十字段终态（既有 5 + 新 5）；排除检查位于正向链后（合取否定语义）；任务条件单调用复用；matchesSyntax 头注口径差异如实登记（正向词索引族 vs 排除/短语 body 族）；filterHitsBySyntax/buildOperatorHits 零 diff；SearchBar hasOps/emptyResult 两次增量终态与结构断言钉死吻合；todo-extract import 方向合法（shared 同层）零改动 | ✅ 一致 |
| D3 C67 还原同名复检 | findTitleCollisions 多重度 ≥2 统一口径；单条预检（trashNotes 未刷新时序安全 + try/catch 降级）；变体 B 零步增；批量成功集 = pendingBulkRequest.ids − issues id 集；patch 前聚合；cancelled 不聚合；同 id 跳过天然排除；note-service/bulk-service 零变更红线 | store.ts 实读：restoreFromTrash 预检在 kb.restoreNote 之前（trashNotes 旧快照——时序安全）；handleBulkProgress 聚合块在 store.set(patch) 与 refreshNotes 之前（旧快照读——§1.1-⑦ 时序实锤吻合）；成功集差口径 buildUndoRecord 同款；cancelled 条件排除；try/catch 降级双处；note-service/bulk-service 零 diff 核实（红线检查空）；bulkRestoreCollisions 会话态三时点重置纪律（startBulkRun 置 0/终态先 0 后聚合/非 restore 归零） | ✅ 一致 |
| D4 C69 批量 PDF 编排 | 渲染层串行；一频道两态（payload.dir? 只增零新频道）；不扩 BulkOperation 联合；三向互斥守卫 + startBulkRun 守卫一行 + exportCurrentPdf 双向互斥；进度双呈现/篇间取消/终态卡非模态；清理必达/busy/ExportNaming 纪律复用；每篇独立 tmp 序号；冒泡面零新增（overlayOpen 17 项不变/closeTopLayer 零改动） | pdf-export.ts/ipc-handlers/store/BulkActionBar 实读全吻合：exportPdfToDir 无 showSaveDialog 分支（dialogOptions 0 断言）+ tmpSeq 序号防御 + finally 清理必达；分流 dir 非空 → ToDir/缺省 → FromHtml 零回归；BulkOperation 联合零扩展（OPERATION_LABEL Record 零触碰——types.ts diff 仅 mediaDetail）；三向守卫 + startBulkRun 一行 + exportCurrentPdf 互斥行实读在位；进度区/终态卡非模态 bulk-result 族（App.tsx 零 diff——17 项名单不变、shortcut-table 零 diff、shortcuts.test 零 diff 三证）；kb.bulkReveal 复用零新频道 | ✅ 一致 |
| D5 C72 治理边界 | 测试层确定化默认（siyuan 源码零 diff）；受控例外三重登记路径；断言零弱化；10 连跑验收；兜底报告 | §3 专项复核五项全部通过：引擎零 diff + Proxy 观察性 + drainSaves 排空 + 竞态面覆盖无遗漏 + 48 例断言零弱化 + QA 4 轮零触发；未触例外路径（无需三重登记） | ✅ 一致 |
| D6 C68 双表面零步增 | countBulkTitleRefs 并集去重 − 选中集自身；buildBulkTrashConfirmText 基线 = L1261 逐字（与单篇并存不同源）；N 发起时一次计算缓存；preDisclosed =（>20 && N>0）每路径恰一次；取消路径追加照旧（UNCLEAR-6）；异常降级归编排层 | delete-confirm.ts/store/BulkActionBar 实读吻合：纯函数并集−自身（Set 差）；基线文案与 bulkTrashSelected 原 confirm 逐字一致（diff 删除行对照）；bulkTrashSelected 发起时计数 + startBulkRun 重置在先 + 发起成功后登记覆盖（ok 判定后 set——失败保持 0）；BulkResultSummary trash 特有行条件 `refCount>0 && !preDisclosed`——每路径恰一次结构性达成；取消终态保留（trash 终态不重置）；store 侧 try/catch 降级 0 | ✅ 一致 |
| §1.4 C70 三分支同位 | L319/L364/L427 三分支 badge badge-lock +「已锁定」；isNoteLocked 复用；locks 切片订阅；搜索分支不接入；--badge-lock token 复用零新增；P1 悬停 title 顺延 | ItemList.tsx diff 实读：三分支接入点数恰 3（普通/置顶组行 title 行类型徽标后/回收站行同位/待办行 meta 区 Fragment 包裹同位）；DOM 序 checkbox→pin→类型徽标→锁定徽标→标题与设计一致；搜索分支零触碰；global.css 零 diff（token 复用）；结构断言 4 例钉死 | ✅ 一致 |
| §1.5 C71 媒体细分 | mediaDetail? 只增（history? 先例形态）；fixed 子目录常量路径直构不经 vault 方法；缺失 = 0；dirSizes.media 零变更；面板行插入位（汇总组后/版本历史快照行前）；全零恒渲染；watcher 防抖沿用；零新 IPC | storage-service.ts 实读：IMAGES/VIDEOS/AUDIO_SUBDIR 常量 join(mediaAbs) 直构（vault 方法零调用——flat 约束 §1.1-⑨ 达成）；dirBytes try/catch 缺失 = 0；mediaDetail 组装插入 report（dirSizes 既有行零变更）；SettingsDialog 行插入位实读吻合（计数行后/版本历史快照行前——「倾向 media 语义相邻」定夺落地）；`?? 0` 全零恒渲染；REPORT_DEBOUNCE_MS 联动零改动；storageInspect 同频道零新 IPC | ✅ 一致 |
| §1.7 C66 MCP | schema 零变更 + description 定稿；三路径桌面同源；纯操作符 slice(0,limit)；enrichment 两路径统一；get_forwardlinks outBySource 镜像聚合 + NotFound 信封 + 自引用 + 回收站口径；工具 13→14；ToolContext/bin.ts 零扩展 | tools-read.ts 实读吻合：query z.string().min(1) 零变更、description/describe 定稿逐字；三路径与 SearchBar doSearch 结构同源（empty 短路/token join+filter/纯操作符 build+slice）；enrichment Promise.all 块对两路径 hits 统一适用；get_forwardlinks counter 首现序镜像 + titleById 映射 + `?? ''` 防御 + NotFoundError 逐字；tools-write 零触碰（红线检查含 mcp 目录外文件——tools-write.ts 零 diff 核实：不在 31 文件清单）；bin.ts/server.ts/ToolContext 零 diff | ✅ 一致 |
| §1.8/§1.9 编排落地细节 | C67 族文案纯函数化 restoreDisclosedMessage；C68 事后行不入 confirm 纯函数；C69 PdfBatchResult 类型/会话字段族注释登记/取消 no-op/空目录防御 | title-collision.ts/delete-confirm.ts/bulk-pdf-plan.ts/store 实读逐项吻合（含 bulkExportPdfSelected 的 targetDir trim 空防御与 chooseDir null no-op——设计未显式、实现防御性增补如实零副作用） | ✅ 一致 |

### 5.2 受控例外（3 处）与偏差判定表（工程师登记 5 条 + QA 独立发现 2 枚，逐条判定）

**受控例外三处逐一举证（设计 §9.1 两处 + 设计外新登记一处——断言零弱化核实）**：

| # | 例外 | 登记处 | QA 独立核实 | 判定 |
|---|---|---|---|---|
| 一 | mcp-tools.test 工具数断言 13→14（T06 特性本体） | T06 提交说明受控登记（设计 §9.1 例外一） | diff 删除行全数核对 = 注释行 ×3 + `it('注册全部 13 个工具')` 更名 + `toBe(13)`→`toBe(14)` + 13 工具名单行（替换为含 get_forwardlinks 的 14 名单）+ `toHaveLength(13)`→`toHaveLength(14)` + Token 扫描调用列增 get_forwardlinks 一行——**全部为特性本体的计数/名单联动**；get_forwardlinks 调用入 Token 保密扫描列（保密纪律覆盖不降反升）；其余断言零修改 | **接受**（零弱化——断言严格化方向） |
| 二 | ipc-contract.test note:exportPdf 载荷两态 + import 行断言（T09） | T09 提交说明受控登记（设计 §9.1 例外二 + 偏差②） | import 行断言：旧断言 `toContain("import { exportPdfFromHtml } from './pdf-export'")` 在新 import 行（含 exportPdfToDir）下必然失败——**更新为双名断言为分流实现之必然**，且新断言更严（两名称均须在位 + `exportPdfToDir({` 调用在位 + 原 exportPdfFromHtml 调用/空校验/lastDir trim 断言全保留）；新增 1 例载荷两态（`dir\?: string;` 字段形态 + `IPC.NoteExportPdf === 'note:exportPdf'` 频道名不变钉死）——频道名单零增量自证；+1 例（56→57）与申报吻合 | **接受**（断言严格化方向，零弱化） |
| 三 | search-syntax.test parseSearchSyntax 全形态 toEqual 断言 3 处随 AST 只增扩展（**设计外新登记**——T04 偏差①如实登记供 QA 复核） | T04 提交说明偏差① + T05 受控登记 + S3 申报受控例外三 | 三处逐一核实：①普通查询恒等（既有 L26 族）与②混合查询（既有 L92 族）——cumulative diff 删除行仅 `emptyType: false` ×2（改为带逗号行）+ 新增五字段期望值（excludes/excludedTags/tasks 空数组 + emptyExclude/emptyTask false）——**toEqual 严格形态断言下新字段显式入期望 = 断言强化非弱化**（少一字段即失败）；③C63 恒等主断言为 T03 新增测试（cumulative diff 纯 + 形态——T04/T05 扩展折叠于新增块内，终态十字段完整形态实读在位）；T03 `});` 删除行 = EOF 结构行（旧文件无尾换行 → 追加新 describe——结构性零断言变更）；T05 emptyResult 断言去尾分号 substring 化——前缀保留 + **完整四标志形态由同批新断言独立钉死**（`ast.emptyTag \|\| ast.emptyType \|\| ast.emptyExclude \|\| ast.emptyTask` 逐字）非弱化 | **接受**（AST 只增之必然；三处全部严格化方向；设计 §9.1 例外清单未预见到此形态——T04 如实登记为设计外新受控例外，登记纪律达成） |

**偏差登记五条复核（S3 申报）+ QA 独立发现两枚**：

| # | 偏差 | 登记处 | QA 核实 | 判定 |
|---|---|---|---|---|
| ① | parseSearchSyntax toEqual 全形态断言 3 处随 AST 只增扩展（设计外新受控例外） | T04 提交说明偏差① | 见上表例外三——零弱化逐处实证 | **接受** |
| ② | ipc-contract import 行断言随 T09 分流扩展 | T09 提交说明偏差②（受控登记范围内） | 见上表例外二 | **接受** |
| ③ | store 会话字段增 pdfBatchProgressText（设计 §3 类图四字段外） | T09 提交说明偏差①（注释登记） | store.ts 实读：会话态初值 ''/不落盘/重置纪律（发起置空+终态置空）与 pdfBatchRunning 同族；用途 = BulkActionBar 进度区与状态栏双呈现同源数据（进度文案单一来源防漂移）；零 prefs 零 config 零 IPC——类图外增量属实现细节面，申报如实 | **接受** |
| ④ | formatBytes 由 SettingsDialog 局部函数收编至 lib/storage-detail.ts（零行为变化） | T02 提交说明实施登记（设计 §1.5「formatter 复用断言 = formatBytes 口径同源」落地形态） | **新旧实现逐行对照一致**（d8966bb SettingsDialog L286-290 局部函数 vs storage-detail.ts——三分支判断/模板字串/toFixed 位数逐字相同）；既有 7 消费点（笔记/媒体/回收站/总计/历史快照/孤儿合计/孤儿行）全部改为 import 同一函数——调用面签名零变化；storage-detail.test 3 例钉死 B/KB/MB 三档口径（0/512 B、1.0/1.5 KB、1.00/8.40 MB）；单一来源防漂移方向正确 | **接受**（零行为变化实证成立） |
| ⑤ | T08 计数初稿 +20 实为 +19（--amend 修正） | S3 申报偏差⑤ | 终态核实正确：T08 提交说明（7430868 现行版）「+19 = 1489→1508」与 git diff 净增量实算 +19（delete-confirm +11 + bulk-trash-disclosure +8）吻合；初稿 +20 因 --amend 已不可考（历史重写）——如实登记修正动作本身诚实，终态零口径问题 | **接受**（终态正确；初稿不可核验如实说明） |
| ⑥ | **QA 独立发现（未登记）**：T02 分列基线数「19→25」与实算「15→21」不符 | 本报告 §2/§9 P3-1 | 基线锚定 grep 15 处 `it(`（无 it.each——展开系数 1:1 确定）；T02 diff 纯增 64 行 = 6 枚新 `it(`（mediaDetail 族——增行清单实读）；终态 vitest 21。**增量 +6、提交总增量 +13、总数链 1412→1425→…→1530、文件数链 69 全部正确**——唯分列两端数字（19/25）记录有误（疑为笔误或误读相邻文件计数）；P3 纪律「提交说明计数与实算偏差逐一举证」登记在案 | **接受**（P3 记录口径偏差——不影响测试有效性与总数链；建议主理人 roadmap 登记勘误） |
| ⑦ | **QA 独立发现（未登记）**：BulkActionBar 终态卡呈现优先级边缘——旧 bulkResult（未关闭）与新 pdfBatchResult 共存时 bulkResult 分支在前，PDF 终态卡被遮蔽 | 本报告 §9 P3-2 | BulkActionBar.tsx 实读：渲染三元序 `running → pdfBatchRunning → bulkResult !== null → pdfBatchResult !== null → 按钮组`——bulkResult 先于 pdfBatchResult；bulkExportPdfSelected 不清 bulkResult（非 bulk 域操作）→ 旧批量汇总未关闭时发起批量 PDF：运行期进度区优先呈现（无感），终态后旧汇总复现遮蔽 PDF 卡；缓解面：状态栏终态文案照常（buildDoneText/buildCancelledText 双呈现之第二面）+ 关闭旧汇总后 PDF 卡即现（可恢复）+ 低可达（需旧汇总未关闭时序叠加）；设计 D4④ 未显式规定两卡共存优先级 | **接受**（P3 观察级——非红线非回归；如需修复 = 渲染序调整一处或 PDF 发起时清 bulkResult，批次 5 评估；不阻塞） |

**判定汇总**：受控例外 3 处全部接受（断言零弱化逐处实证——全部为严格化方向或特性本体计数联动）；偏差 5 条（工程师登记）+ 2 枚（QA 独立发现）共 7 条全部接受——无一处偏离 PRD 裁定语义或红线。T01/T03/T06/T07 四提交声明「无偏差」核实属实（T03 的 toEqual 扩展登记于 T04/T05——T03 自身纯增量零删除行核实）；T05 申报「无偏差」与实算吻合（emptyResult substring 微调已在提交说明如实登记）。

---

## 6. 回归与红线审查

### 6.1 既有 1408 零回归

- 全量 1530 = 1408 基线 + 122 增量（§2 逐数吻合）；四轮全量既有测试零失败。
- 既有受保护测试全数通过（四轮）：siyuan-sync-engine 48/48、siyuan-sync-planner 67/67、siyuan-convert 43/43、siyuan-client 23/23、siyuan-sync-store 11/11、note-service 30/30、bulk-service 31/31、history-service 24/24、frontmatter 16/16、safe-fs 18/18、config-store 58/58、tokens 13/13、shortcuts 95/95、search-syntax 既有 28 例（零弱化——§5.2 例外三）等。
- 增量测试既有断言零弱化（逐文件删除行核实）：delete-confirm/storage-service/pdf-export/bulk-trash-disclosure/bulk-pdf-plan/bulk-pdf-export/item-list-lock-badge/storage-detail/title-collision 零删除行（纯新增）；search-syntax 删除行仅 3 处（toEqual 期望字段行 ×2 + EOF 结构行 ×1——§5.2 例外三）；mcp-tools 删除行 = 工具数受控更新（§5.2 例外一）；ipc-contract 删除行 = import 断言受控替换（§5.2 例外二）；siyuan-sync-engine 删除行 = 装配结构行（§3.c）。

### 6.2 四类零变更约束走查（设计 §9.2-③——git diff 与源码双核实）

| 约束 | 核实手段 | 结果 |
|---|---|---|
| **config 零变更** | `git diff a002dfa..cd8d201 --stat -- src/main/config-store.ts src/main/index.ts` 空；package.json/package-lock.json/electron.vite.config.ts/tsconfig*.json 全空；版本号 0.14.0 未动（typecheck 输出头核实——批次末统一 v0.15.0 纪律）；迭代期零禁区键触碰（siyuan/shortcuts/reading/theme/mcp 五段零新增——C69 目录记忆走渲染层会话态 pdfLastDir） | ✅ |
| **prefs 零新增字段** | prefs-service.ts 零 diff；types.ts diff 仅 StorageReport.mediaDetail（PrefsData 零触碰）；PREFS_VERSION=2/v1 迁移分支/quarantine 隔离分支零触碰；store 新增 8 会话字段（bulkRestoreCollisions/bulkTrashRefCount/bulkTrashPreDisclosed/pdfLastDir/pdfBatchRunning/pdfCancelRequested/pdfBatchProgressText/pdfBatchResult）全部 initialState 会话态不落盘（exportLastDir/backupLastDir 先例注释登记）；测试桩 prefsGet 返回标准 v2 形态（零新字段消费）；主理人 rig s6 磁盘终审 prefs 键集合 ⊆ v2 已知键硬断言 + version=2 不 bump（§8） | ✅ |
| **token 零新增** | global.css **零 diff**（不在 31 文件清单）；tokens.test.ts 零 diff（COLOR_TOKENS 名单零增量——13 例全绿）；C70 复用 --badge-lock（C55 交付）、C68/C69 复用 bulk-result/bulk-result-meta/btn/bulk-progress 族、C71 复用 form-row/form-label/form-inline 族；分区外零字面量静态检查持续通过；零新增动效（reduced-motion 天然覆盖） | ✅ |
| **IPC 频道零新增** | shared/ipc.ts diff 仅 NoteExportPdfPayload.dir? 字段 + 注释（IPC 频道常量零新增——grep 核实）；preload/index.ts 零 diff（白名单零改动）；ipc-contract.test 频道名单循环断言（Object.entries(IPC) 全覆盖 + 频道值全局唯一）未修改且全绿；C66 = MCP 独立进程零 Electron IPC；C67/C68/C70/C71 零 IPC（渲染层内存/同频道搭车）；C69 终态卡【打开目录】复用 bulk:reveal 既有频道；kb.ts diff 仅 exportPdf 载荷签名 +dir?（透传零新方法） | ✅ |

**附带零变更核实**（设计 §9.2-④⑤）：Esc 层序终态钉死——App.tsx 零 diff（overlayOpen 名单 17 项不变）+ shortcut-table.ts 零 diff（closeTopLayer 零改动）+ shortcuts.test 零 diff（三证——C69 冒泡面盘点结论 D4⑥ 落地：原生目录对话框非 DOM 浮层 + 进度区/终态卡非模态汇总条无 mask 无关闭语义）；浮层组件零自建 window Esc 监听（BulkActionBar 无 addEventListener——grep 零命中口径沿历批）；命令面板动作表 33 维持（commands.ts 零 diff + bulk-pdf-plan.test 源码级计数断言）。

### 6.3 思源语义零破坏

- `src/core/siyuan/` 引擎源文件全数零 diff（仅测试文件 +74/−4——§3.e）；noteFingerprint/siyuan-sync.json 结构/note-service/history-service/frontmatter 零 diff ✅；全 diff grep `custom-kb-*` 零新增源码属性 ✅；C67/C68 移动语义 = 用户动作驱动既有通道（.trash/ ↔ notes/——零 body 覆写零快照触发：主理人 rig s6 磁盘终审 history 零新增 + 活跃/回收站逐字节 = 种子 hash 双证——§8）；C69 零笔记触碰（只读 body → 产物库外）；C63–C66/C70/C71/C72 零笔记触碰。

### 6.4 界面文案与 PRD 定稿逐字抽查

| 文案 | PRD 定稿 | 实现核实 | 结果 |
|---|---|---|---|
| C63 帮助面板行（更新） | 「搜索支持 tag:标签名、type:类型、"精确短语" 组合检索。（短语可含空格。）」 | ShortcutHelpDialog diff 逐字（既有行追加） | ✅ |
| C64 帮助面板行（新增） | 「搜索支持排除语法：词前加 - 排除含该词的结果；-tag:标签名 排除含该标签的笔记。」 | 同上逐字 | ✅ |
| C65 帮助面板行（新增） | 「搜索支持任务操作符：task:关键词 找含该任务的笔记，task-todo: 仅未完成，task-done: 仅已完成。」 | 同上逐字 | ✅ |
| C67 单条有冲突 | 「已还原。库中已存在同名笔记「{title}」，[[{title}]] 相关链接将无法自动解析。」 | restoreDisclosedMessage 模板逐字 + 编排捕获断言 | ✅ |
| C67 零冲突 | 「已还原」（现状逐字零回归） | 同上 null 分支 + 编排断言 | ✅ |
| C67 批量追加行 | 「还原的笔记中有 {m} 篇存在同名笔记，其标题的相关链接将无法自动解析。」 | BulkActionBar restore 特有行逐字 | ✅ |
| C68 事前追加行 | 「将移入回收站 {n} 条笔记。回收站中的笔记可逐条还原。是否继续？\n另有 {N} 篇笔记引用了本批笔记，删除后这些链接将成为未解析链接。」 | buildBulkTrashConfirmText 基线逐字 + \n 追加行逐字 | ✅ |
| C68 事后追加行 | 「另有 {N} 篇笔记引用了本批笔记，这些链接已成为未解析链接。」 | buildBulkTrashResultLine 逐字 | ✅ |
| C69 按钮/title | 「导出 PDF」+「将所选笔记批量导出为 PDF 文件到选定目录」 | BulkActionBar 逐字 | ✅ |
| C69 进度/取消/终态 | 「正在导出 PDF {i}/{N}…」/「已取消：已完成部分保留（已导出 {n} 个文件）」/「PDF 导出完成：成功 {n} 个 · 失败 {m} 个」 | bulk-pdf-plan 三函数逐字（+失败原因行「{title}：{reason}」） | ✅ |
| C69 主进程失败/busy | 「PDF 导出失败：{原因}」/「已有 PDF 导出任务进行中」 | pdf-export pdfFailureMessage 复用 + ValidationError 逐字 | ✅ |
| C69 对话框 title | 「选择 PDF 导出目录」 | store bulkExportPdfSelected chooseDir 参数逐字 | ✅ |
| C70 徽标 | 「已锁定」（C55 阅读区徽标同源） | ItemList 三分支 + badge-lock 类逐字 | ✅ |
| C71 细分行 | 「媒体细分」label +「图片 {x} · 视频 {y} · 音频 {z}」 | SettingsDialog form-label + formatMediaDetailLine 逐字 | ✅ |
| C66 两工具 description | 定稿两段（search_knowledge 更新/get_forwardlinks 新增） | tools-read 逐字（含 query describe「检索关键词，支持中英文与操作符语法」） | ✅ |
| C66 NotFound 信封 | 「笔记不存在: {id}」（get_backlinks 先例同源） | tools-read get_forwardlinks 逐字 | ✅ |
| 搜索占位/文内搜索行 | 零回归 | SearchBar 占位零 diff + ShortcutHelpDialog 文内搜索行零改动 | ✅ |

### 6.5 视觉与样式红线

- global.css 零 diff——本批零新增 CSS 规则零 token（C70 badge-lock/C68 C69 bulk-result-meta/bulk-progress/C71 form-row 全复用既有类）✅；字符图标零资源原则延续（零图片资源）✅；暗色覆盖分区零新增面 ✅；z-index 阶梯零触碰（无新浮层）✅。
- BulkActionBar 浮出条件扩展（pdfBatchRunning/pdfBatchResult 入判定）为渲染条件增量——零布局新面；进度区/终态卡 CSS 族复用（bulk-progress/bulk-result/bulk-result-head/bulk-result-list/bulk-result-actions 既有类族——global.css 零 diff 同证）。

---

## 7. 零侵入复核 + 保护清单核验结果

| 保护对象 | 核验手段 | 结果 |
|---|---|---|
| 十特性零写文件（C63–C66/C70–C72） | 代码核实：纯函数/只读统计/渲染层会话态/MCP 只读/测试层治理——零新增落盘写类型；单测零落盘依赖（fixtures tmpdir 惯例） | ✅ |
| C67/C68 移动语义口径（用户动作驱动既有通道） | note-service.restore/bulk-service 零 diff（受保护基线 30/31 例零弱化全绿）；.trash/ ↔ notes/ 既有通道零变更；主理人 rig s6 磁盘终审：活跃 11 篇/回收站 24 篇逐字节 = 种子 hash（移动语义零改写）+ history 零新增（零快照触发）双证（§8） | ✅ |
| C69 产物库外零新增目录 | exportPdfToDir 落用户选定目录（join(dir, fileName)）；rig s6 库根目录白名单零新增目录 + config 未落盘 + 媒体三文件零改动（§8）；临时文件库内 tmpdir 且 finally rm 必达（三路径断言钉死） | ✅ |
| prefs.json version=2 字段只增不 bump（本批零演进——严于历批） | prefs-service/types PrefsData 零 diff；8 新会话字段全部不落盘（初值+重置纪律注释登记）；rig s6 硬断言：prefs 键集合 ⊆ v2 已知键（**批次 4 零新增字段**）+ version=2 不 bump + locks 终态空 + siyuan-sync.json 逐字节不变（§8） | ✅ OQ3 红线达成 |
| 思源同步语义零破坏 | src/core/siyuan/ 引擎零 diff + 零新增 custom-kb-* + C67/C68 移动语义不影响同步记录（rig s6 siyuan-sync.json 逐字节不变）+ C69 零笔记触碰 + siyuan 族受保护测试四轮全绿 + T10 治理后抖动消除（§3） | ✅ |
| 搜索索引层零触碰 | src/core/search/（tokenizer/InvertedIndex/search-service）零 diff（红线检查空）；limit 50 口径零改动；解析纯函数普通查询恒等主断言钉死（T03）；hasOps 三路径结构零变更（仅判定表达式增量） | ✅ |
| note-service/bulk-service 零变更红线 | 两文件零 diff（git diff --stat 空核实）；restore 同 id 守卫/跳过报告语义维持；受保护基线 30/31 例零弱化全绿 | ✅ |
| 既有批量流 | startBulkRun 仅增一行互斥守卫（D4③）+ 会话字段重置三行；bulkTrashSelected/bulkRestoreSelected 行为链零变更（只增披露——confirm 捕获断言取消行为零变更/零新增确认框）；bulk-manager 零触碰（BulkOperation 联合零扩展） | ✅ |
| 既有导出/HTML/PDF 流 | assembleExportHtml 零行为变更复用（store diff 零触碰该函数）；exportCurrentPdf 仅增一行互斥守卫；exportPdfFromHtml 现状分支零回归（pdf-export.test 既有 7 例 + 防互串断言双证；ipc-handlers 分流 dir 缺省走原路径） | ✅ |
| 既有 Esc 层序/浮层 | 零新增浮层零层序插入（App.tsx/shortcut-table/shortcuts.test 三文件零 diff 三证）；overlayOpen 名单 17 项不变；BulkActionBar 零自建 Esc 监听 | ✅ |
| 既有渲染契约 | SearchBar 占位/下拉域/recordQuery/searchQuery 派生零改动（diff 仅 hasOps/emptyResult 两表达式）；ItemList 搜索分支零触碰；SettingsDialog 既有体检行零变化（rig s3 断言：既有汇总组零变化——§8）；TagColorPicker/TagManageDialog 零触碰 | ✅ |
| 既有测试基线 | 1408 例不回归（§6.1）；受控例外仅登记在册三处（§5.2）——其余一律只增不改（逐文件删除行核实） | ✅ |
| 受保护源文件零 diff | package.json/config-store/main-index/prefs-service/shortcut-table/commands/preload/note-service/bulk//CHANGELOG/README/note-lock/todo-extract/wiki-links/wiki-refs/constants/vault/safe-fs/frontmatter/history-service/search//siyuan 引擎//mcp server/bin/tools-write/electron.vite.config/tsconfig 全数零 diff（git diff --stat 核实空——31 文件清单对照） | ✅ |
| 隐藏窗口生命周期红线（C69） | exportPdfToDir finally destroy + rmTmp 三路径调用断言钉死（成功/失败/落盘失败——pdf-export.test +6）；busy 互斥确定性闸门；实机任务管理器/临时目录核验留批次 5 装后走查（观察项②） | ✅ 自动化面达成 |
| 「区分分支来源」全局门槛（batch2 P3-2 教训） | C67 四组/C68 四组/C69 四组分支断言逐一抽查达标（§5.1 各行 + §4.2–4.6 用例清单）：文案逐字/类名+文案双特征/标志位条件/调用序与载荷特征区分归属——无单一形态断言跨分支通过；DOM 面分支（确认框 \n 呈现/按钮并存渲染/状态栏消息段）由主理人 rig 手工验证覆盖（§8——8 处脚本级修正含状态栏消息段选择器口径，如实记录） | ✅ |

---

## 8. 手工验证实录

### 8.1 主理人隔离手工验证实录（已并入 · 2026-12-20）

**环境**：rig `kb-verify-i50b4`，构建后 `npx electron . --user-data-dir=隔离udd --remote-debugging-port=9333`，CDP 驱动。真实数据目录（`F:\tool\zsk\data`）与思源实例零触碰。种子：同名笔记对（C67）、被引用笔记 + 批量选中集（C68）、多类型媒体小样本（C71）、多笔记选中集（C69 面）、锁定笔记（C70）。

**断言 tally（全绿 66 · 零产品缺陷）**：

| 脚本 | 结果 | 覆盖要点 |
|---|---|---|
| s1 C63/C64/C65 检索语法 | **16/16** | 引号短语「季度 报销流程」仅中短语-甲/无引号「季度 报销」甲乙双中（收口前后对照）；排除语法（-排除词甲 零结果、-分散词 排除乙、tag:工作 跨族 AND、tag:工作 -批量 零结果）；task:/task-todo:/task-done: 三态各中任务-样本、task:不存在xyz 零结果；帮助面板三行定稿逐字 + Esc 关闭 |
| s2 C70 锁定标记 | **7/7** | 锁定行 badge-lock 实时出现/「已锁定」逐字/解锁即消失；回收站行同位显示（通用-纯文本 锁定→批量移入→回收站行徽标→还原→状态栏「已还原」逐字）；搜索分支无徽标面如实登记（设计口径——无同位面非遗漏）；待办行分支无种子——单测结构断言覆盖，rig 跳过登记（观察项③） |
| s3 C71 媒体细分 | **8/8** | 设置面板「媒体细分」行 = 图片 70 B · 视频 16 B · 音频 28 B 与磁盘字节精确一致；既有汇总组零变化 |
| s4 C67 还原同名 | **6/6** | 零冲突「已还原」逐字零回归；冲突定稿逐字「已还原。库中已存在同名笔记「同名-样本」，[[同名-样本]] 相关链接将无法自动解析。」；批量还原终态卡「还原：成功 2」+ restore 特有追加行「还原的笔记中有 1 篇存在同名笔记，其标题的相关链接将无法自动解析。」逐字 |
| s5 C68 批量删除披露 | **13/13** | >20 确认文案基线逐字 + 事前追加行「另有 1 篇笔记引用了本批笔记，删除后这些链接将成为未解析链接。」（N=引用者 id 并集去重口径——宿主 1 篇引用 3 篇选中）+ 终态不重复（每路径恰一次）；≤20 直通无确认 + 事后追加行「另有 1 篇笔记引用了本批笔记，这些链接已成为未解析链接。」逐字；零引用（批量-丙）无追加行零回归 |
| s6 磁盘终审 | **16/16** | 活跃 11 篇/回收站 24 篇逐字节 = 种子 hash（移动语义零改写）；媒体三文件零改动；**prefs 键集合 ⊆ v2 已知键（批次 4 零新增字段硬断言）+ version=2 不 bump + locks 终态空**；siyuan-sync.json 逐字节不变；history 零新增；.kbmeta 白名单；库根目录白名单（零新增目录）；config 未落盘 |

**合计 66 断言 0 失败，零产品缺陷。**

**验证期脚本级修正 8 处（全部 rig 口径，零产品缺陷）**：① 状态栏消息段 = `.status-msg`（`.status-bar` 全量多段组合——选择器口径）；② 批量模式行点击 = 切换勾选（归一化前导必备）；③ 批量模式下单条还原按钮隐藏（现状语义——UNCLEAR 9 裁定面）；④ 终态结果卡呈现期间操作按钮行被替换（测试间须关结果卡）；⑤ '?' 帮助快捷键被输入框聚焦吞（先去焦点）；⑥ palette 类名 `[class*=palette]` 非 `.command-palette`；⑦ VIDEOS_SUBDIR='videos' 复数（种子目录名）；⑧ N=引用者去重笔记数非引用次数；s4 终态停空回收站视图（s5 归一化先行）。

**观察项 3 枚（均非缺陷——§9 登记）**：① C66 MCP 真实客户端走查（14 工具清单/操作符桌面一致/get_forwardlinks 与链接面板一致）留装后；② C69 批量 PDF GUI 实机面（原生目录对话框不可 CDP 自动化——进度/取消/终态卡/打开目录/同名序号）留批次 5 装后走查（设计 T09 已明示）；③ C70 待办行分支无种子（单测结构断言覆盖）。

**对照各提交「待手工验证」清单的覆盖声明**：T01 锁定五项（s2 七断言：实时出现/解锁消失/回收站同位/「已锁定」逐字/与类型徽标并存——类名+文案双特征；待办行分支观察项③；零写零 IPC 以 s6 磁盘终审 locks 终态空 + prefs 零新增字段覆盖）✅；T02 媒体细分五项（s3 八断言：与磁盘一致/全零恒渲染以 storage-detail 单测覆盖/既有行零变化/防抖沿用零新联动；媒体目录变更防抖刷新以 C58 既有链路零改动 + 代码核实覆盖）✅；T03 短语收口六项（s1 引号短语命中/不命中双粒 + 帮助面板行逐字 + Esc；无引号恒等以 search-syntax 恒等主断言覆盖；历史回放原始串以 recordQuery 零改动代码核实；SearchBar 零改动核验——diff 仅 hasOps/emptyResult）✅；T04 排除六项（s1 排除四形态 + 帮助面板行；纯排除全活跃减法/空值空态以单测 11 例覆盖）✅；T05 任务六项（s1 三态 + 跨族；大小写/围栏/checked 两态以单测覆盖）✅；T06 MCP 五项（观察项① 独立进程留装后——12 例契约覆盖）✅ 口径内；T07 还原六项（s4 六断言 + title-collision 18 例；移动语义以 s6 逐字节 hash 覆盖；同 id 冲突面以 note-service 受保护基线覆盖）✅；T08 披露五项（s5 十三断言全路径 + \n 呈现 confirm 捕获核实 + delete-confirm 11 例 + bulk-trash-disclosure 8 例）✅；T09 PDF 七项（观察项② GUI 实机面留批次 5——13+7+8 例单测覆盖编排/命名/清理/busy/文案/守卫全面；.md 字节不变与零快照以 s6 磁盘终审覆盖；库外产物零新增目录以 s6 库根白名单覆盖）✅ 口径内；T10 N/A 如实登记（纯测试治理零产品面——§3 专项复核）。

---

## 9. Known Issues / 观察项分级清单

| 级别 | 项 | 说明与处置 |
|---|---|---|
| P3-1 | **T02 分列基线数记录误差（QA 独立发现——本批唯一计数口径偏差）** | T02 提交说明与 S3 申报之 storage-service.test.ts 分列「19→25」与实算「15→21」不符（基线 grep 15 处 `it(` 无 it.each、T02 diff 纯增 6 枚、终态 vitest 21）——增量 +6/总增量 +13/总数链 1425…1530/文件数链 69 全部正确，唯分列两端数字记录有误（batch1 P3-1 同类口径偏差本批再现一例）。处置：登记在案并逐一举证（§2/§5.2-⑥）；建议主理人 roadmap 或批次 5 文档修订顺手勘误；不阻塞不返工。**纪律重申**：「单文件例数 + 提交总增量分列附合计自校验」执行时基线数须以实跑/grep 为准勿凭记忆。 |
| P3-2 | **BulkActionBar 终态卡呈现优先级边缘（QA 独立发现）** | 旧 bulkResult 汇总未关闭时发起批量 PDF：终态后 bulkResult 分支渲染序在前，PDF 终态卡（pdfBatchResult）被遮蔽——状态栏终态文案照常兜底 + 关闭旧汇总后 PDF 卡即现（可恢复）+ 低可达时序叠加。非红线非回归（设计 D4④ 未显式规定共存优先级；正常单任务流零影响）。处置：观察池登记；如需修复 = 渲染序调整一处或 PDF 发起时清 bulkResult（批次 5 评估），不阻塞。 |
| 观察项（主理人 §8 移交） | GUI 不可驱动观察 3 枚（① C66 MCP 真实客户端独立进程走查 ② C69 批量 PDF 原生目录对话框实机面 ③ C70 待办行分支无种子）+ 脚本级修正 8 枚（rig 口径零产品缺陷） | 均非产品缺陷（§8.1 如实记录）；①②实机走查留批次 5 装后（与批次 3 观察 3 枚同批登记）；③单测结构断言覆盖（item-list-lock-badge 4 例）。 |
| 观察项（既有——状态更新） | siyuan-sync-engine「记录丢失重建/S9」并行抖动 | **本批 T10 治理达成**：根因实证（引擎 fire-and-forget save 延迟落盘 vs 测试同步 rm/篡改竞态）+ 测试层确定化（Proxy 缝 + drainSaves——引擎零 diff/断言零弱化）+ S3 10 连跑零触发 + QA 4 轮全量（含并行负载轮）零触发（§3）。处置：从「历批待治理抖动」升级为「已治理，留持续观察」——后续批次全量若再现该族失败，先核 T10 harness 装配面是否被触碰，再按旧纪律单独重跑确认；绝不改 siyuan 源文件纪律不变。 |
| 观察项（批次 3 移交闭环核验） | batch3 P3-1 多词短语局限 → 本批 C63 收口达成（s1 引号短语 16 断言 + 词法 12 例——局限消除）；P3-2 载荷落位勘误/P3-3 ✕ a11y → 主理人安排非特性修订/复评维持（PRD §2.1 判断 8 处置在案）；批次 3 GUI 观察 3 枚 → 与本批观察项②合并批次 5 走查 | 闭环状态如实登记（§10-7.3）。 |

**无 P0/P1/P2 级问题**：未发现源码缺陷（十特性实现与设计 D1–D6 逐条一致）、未发现测试断言缺陷（受控例外全部严格化方向）、未发现红线违例（四类零变更 + 受保护文件全数零 diff）、未发现回归（1408 基线四轮零失败）。

---

## 10. 收尾清单核对（PRD §7 · 文档侧登记核对）

| §7 项 | 本批可核事实 | 文档侧待办（S5/主理人） |
|---|---|---|
| 7.1 交付完整性 | 10 提交中文 conventional 齐备 ✅；每迭代 typecheck + 全量绿声明与 QA 终态实算吻合（1412/1425/1437/1448/1459/1471/1489/1508/1530/1530 逐提交净增量 git diff 独立实算全对——§2）；测试基线登记 1408→1530 增量 122 逐数吻合（唯 T02 分列基线数记录误差 P3-1 登记——合计自校验纪律执行到位、分列数字纪律待强化）✅；git 主线干净（工作树仅本报告；main 与 origin 同步）✅；CHANGELOG v0.15.0 条目（Added 九特性 + 治理项；Changed 如实评估——C63 帮助面板行追加/C64 C65 新增两行/C67 C68 披露文案/C69 新按钮与终态卡/C70 列表徽标/C71 体检行均为界面可感知增量；C72 治理项入 Internal 口径由 S5 评估——PRD §7.1 倾向）；安装包批次末统一 v0.15.0（S5；回滚锚点 0.14.0 留盘——**本批零 prefs/config 演进，回滚无数据兼容风险**：rig s6 prefs 键集合 ⊆ v2 已知键硬断言佐证）；roadmap 批次 4 裁定登记（主理人）+ T02 分列数勘误顺手项（P3-1） | 见左 |
| 7.2 验证 rig | 本批 rig = kb-verify-i50b4（主理人已完成验证 66 断言全绿，§8 并入） | release_plan「发布后事项」列 rig 清单终版供用户一键确认（历批 kb-verify-bulk/b1/b2/b3/b4/i50b1/i50b2/i50b3/i50b4 待确认口径）；清理时机 = 发布验证通过后经用户确认 |
| 7.3 观察池复评 | 本批新增观察项已在 §9 登记（P3-1 分列数勘误/P3-2 呈现优先级/GUI 观察 3 枚/siyuan 抖动治理后状态更新）；批次 3 移交 5 组处置闭环核验在案（P3-1 收口达成/勘误主理人安排/a11y 维持/GUI 合批走查/复核窗口零回炉）；批次 5 方向建议（收官装机 v0.16.0/观察池全量复评/实机走查两批合并/rig 清理终版/batch3 设计勘误核验——含本批 P3-1/P3-2 顺手项）在案（PRD §7.3） | 复评机制 = 发布后 2–4 周试用观察期（主理人汇总）；C66 MCP 真实客户端 + C69 GUI 实机面 = 批次 5 装后走查项 |
| 7.4 知识沉淀 | 本报告 + PRD/设计/提交说明为沉淀载体；✅/⚠️ 两面素材齐备（✅ 引号感知词法单遍扫描收口与未闭合容错零回归/AST 只增三批扩展 matchesSyntax 单一来源零漂移/MCP 双端同源三路径编排 + outBySource 镜像聚合防直算空真/零步增披露双表面每路径恰一次（preDisclosed 标志）/渲染层内存预检 + pendingBulkRequest 集合差零 core 落地/一频道两态载荷零新频道/测试层确定化治理 Proxy 观察缝 + drain 排空手法（引擎零 diff 消竞态）；⚠️ 分列基线数凭记忆记录致口径偏差（T02 P3-1——基线数须实跑/grep 为准）/多卡共存渲染序未设计期盘点（P3-2）/fire-and-forget 异步写与测试同步文件操作的竞态是并行抖动通因（T10 根因——凡测试触碰引擎落盘面须排空已发起写）） | 主理人收尾 Cognee remember（项目库「个人项目与工具」批次 4 交付状态条目 + 经验库【Electron/桌面】【React/前端】【通用】打标条目，PRD §7.3 纪律——含 T10 治理手法与分列数纪律教训） |

---

## 11. 结论

**IS_PASS = true。**

- 全量 1530/1530（73 文件）实跑核实（QA 四轮全量均绿：常规/JSON/并行负载 ×2）：typecheck 绿、基线 1408 零回归、增量 122 逐数吻合（52 新增 + 70 增量）；逐提交净增量经 git diff `it(` 行数独立实算 +4/+13/+12/+11/+11/+12/+18/+19/+22/+0 与声明全对；文件数链 67→73 逐提交吻合；基线口径交叉验证（grep 1387 + it.each 展开 21 = 1408）钉死计数惯例。**唯 T02 分列基线数「19→25」与实算「15→21」不符——P3 记录口径偏差登记（增量与总数链正确，§5.2-⑥/§9）**。
- **T10 siyuan 治理专项复核五项全部通过**：根因报告实证（引擎 4 处 fire-and-forget save 行号逐一核实 + 症状机理吻合 + 候选面排除成立）；手法正当（Proxy 观察缝语义等价 + drainSaves 排空 + 竞态面覆盖无遗漏——引擎注入缝零触碰）；断言零弱化（48 例逐字未动——diff 删除行全为装配结构行）；验收双重佐证（S3 10 连跑申报 + QA 4 轮零触发）；边界核实（引擎源码零 diff + 并行配置零变更）。
- 六个新增测试文件公共 API 全覆盖、六个增量文件断言测真实行为（具体值/逐字对照/确定性注入（busy 闸门/进度捕获/confirm 捕获）/跨模块口径联动/源码级结构断言/同源聚合等价防直算空真）；设计 §1.13 用例清单无遗漏；边界钉死到位（空短语/未闭合交互/词中 -/checked 大写/flat 散落/负数防御/首篇取消/终态复位/候选缺失/取消态不聚合/陈旧重置/每篇 tmp 序号）。
- 红线全数通过：零新增依赖（package.json/lockfile diff 空）、**四类零变更约束走查全过**（config 零变更零禁区键/prefs 零新增字段——8 会话字段不落盘 + rig s6 键集合硬断言双证/token 零新增——global.css 与 tokens.test 零 diff/IPC 频道零新增——ipc.ts 仅载荷字段 + preload 零 diff + 频道名单循环断言未动全绿）、受保护文件全数零 diff（note-service/bulk-service/siyuan 引擎/note-lock/todo-extract/wiki-links/wiki-refs/constants/vault/search//mcp server/shortcut-table/commands/preload/App.tsx 等）、Esc 层序三证零插入、动作表 33 维持断言、MCP 14 工具 + Token 扫描覆盖、界面文案 PRD 定稿逐字抽查 17 组全过、隐藏窗口清理必达三路径断言、思源语义零破坏（rig s6 siyuan-sync.json 逐字节不变 + history 零新增）。
- 受控例外 3 处逐一举证全部接受（断言零弱化——全部严格化方向或特性本体计数联动）；偏差登记 5 条 + QA 独立发现 2 枚共 7 条全部接受（formatBytes 收编零行为变化逐行对照实证；T08 --amend 修正终态正确）；无一处源码 bug。
- 已知问题 2 枚均 P3 级（T02 分列数记录误差/BulkActionBar 终态卡呈现优先级边缘），另有 GUI 不可驱动观察 3 枚与 siyuan 抖动治理后状态更新如实移交，无阻塞项。
- §8 主理人隔离手工验证实录已并入（rig kb-verify-i50b4：66 断言 0 失败零产品缺陷 + 脚本级修正 8 处 rig 口径如实记录 + 观察项 3 枚 + 各提交待手工验证清单覆盖声明逐条对照）。

**路由判定：Send To: NoOne（全部通过）**——可交主理人进入 S5 发布阶段（CHANGELOG v0.15.0 条目含 Changed/Internal 口径评估、安装包 v0.15.0、rig 清理与知识沉淀按 §10 清单执行；实机走查两项——C66 MCP 真实客户端/C69 批量 PDF GUI 面——留批次 5 装后与批次 3 观察项合并；P3-1 勘误与 P3-2 呈现优先级顺手项留批次 5 评估）。

*本报告为 50 迭代计划批次 4（v0.15.0）S4 测试审查交付物；落盘 `deliverables/iteration-50/batch4/test_report.md`。*