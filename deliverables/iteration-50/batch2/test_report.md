# Test Report · 批次 2（v0.13.0「组织深化与收集效率」）S4 测试审查

> 撰写：S4 QA 工程师 严过关 ｜ 日期：2026-12-20 ｜ 对象：50 迭代计划批次 2 全部施工提交 + BugFix（`1a9ef6b..d92f265`，11 个提交 / T01–T10 + 1 枚 P1 级 BugFix）
> 依据：`deliverables/iteration-50/batch2/prd.md`（550 行，C43–C52 验收标准与文案定稿；§6 九条 OQ，OQ1 已获批准、OQ3 prefs v2 迁移红线）、`deliverables/iteration-50/batch2/system_design.md`（1290 行，D1–D6 定夺 / T01–T10 / §8 共享约定 / UNCLEAR 17 条）、11 提交说明正文（实现要点/验证行/待手工验证清单/偏差记录）、结构先例 `deliverables/iteration-50/batch1/test_report.md`
> 施工提交：`9cb32b9` T01 C50 ｜ `f969db2` T02 C51 ｜ `a4a5506` T03 C52 ｜ `f8bd659` T04 C46 ｜ `cc4ce6f` T05 C47 ｜ `88b7de0` T06 C45 ｜ `877b8b1` T07 C48 ｜ `4f5a541` T08 C44 ｜ `2c8b5cd` T09 C49 ｜ `adc2174` T10 C43 ｜ **`d92f265` BugFix（自定义协议链接消毒剥离——C01 内链/C45 点击创建修复）**；基线 `456a362`（v0.12.0 发布；测试基线 = 1087 例 / 54 文件）

---

## 1. Summary

| 项 | 值 |
|---|---|
| Total Tests | **1230**（60 个测试文件） |
| Passed | **1230**（第 1 轮全量一次通过；第 2 轮全量复跑同样 1230/1230——历批登记 siyuan 并行抖动项本轮 QA 两次全量 **0 次触发**，详见 §2/§9） |
| Failed | **0** |
| typecheck | **绿**（`tsc --noEmit -p tsconfig.json`，无错误输出） |
| 构成 | 既有基线 **1087**（54 文件，全数保持零回归）+ 新增测试文件 **82**（query-history 7 / wiki-refs 15 / rename-refs-service 8 / hit-preview 12 / quick-capture 10 / url-sanitize 30）+ 增量扩展 **61**（config-store +4、todo-extract +6、shortcuts +14、ipc-contract +7、prefs-service +15、wiki-links +7、mcp-tools +8）；1087 + 82 + 61 = **1230**，与工程师声明终态逐数吻合。**逐提交例数链与逐文件分列声明全部与实数核对一致**（§2 链式复算）——本批未再现批次 1 P3-1 类口径偏差。todo-extract.test 迁移（renderer/lib → shared/）净增减 0，文件数链 54→55→56→57→57→59→60 逐提交吻合。 |
| Routing Decision | **Send To: NoOne（全部通过）**。未发现源码缺陷；未发现需修正的测试代码缺陷（增量测试删改仅为受控例外登记在册：prefs-service 形状断言联动、mcp-tools 工具数 9→11、wiki-links 未解析断言契约升级、config-store list 形状断言联动、siyuan-sync-manager 夹具补 density——全部逐一举证合规，§5.2/§5.5）。 |
| 测试轮次 | 1 轮审查 + 稳定性复跑（全量两轮，均绿），未触及 2 轮上限的修复循环。 |
| build | **未运行**（遵守硬约束：QA 隔离纪律禁 build/pack、禁启动 electron）。仅 vitest / typecheck / git diff / 源码走读 / node 镜像探针审查。 |

**Coverage 估计（定性）**：六个新增纯逻辑/服务模块（shared query-history/wiki-refs、core rename-refs-service、renderer hit-preview/quick-capture、renderer url-sanitize）全部公共 API 均有用例；C43 批量写库多重兜底全链（busy 锁互斥 / 标题先存失败中止 / 串行 issues 不中断 / 乐观锁确定性注入 / 快照合法触发 / 非目标字节 hash 不变 / prefs 零触碰）在 fixtures 真实文件系统上钉死；prefs v2 迁移红线（v1 读齐零丢失 + 立即回写 + quarantine 不误伤 + 未知版本仍隔离）迁移单测钉死；IPC 契约 5 新频道显式断言钉死（线名 / 委托 / core 零 electron / preload 转发）；Esc 层序四层插入均有真实行为断言（层序先后 / 任务锁 / overlayOpen 17 项源码级静态断言 / label 同步 / 全表无冲突）；BugFix 30 例含 defaultUrlTransform 逐字节一致性 it.each 21 例与字符串级链路断言（§3）。渲染层组件（TagColorPicker / QuickCaptureOverlay / HitPreviewPanel / RenameConfirmDialog / Sidebar 色点 / SearchBar 下拉 / ItemList 密度与待办分组 / ViewerEditor 拦截分支）为 DOM/CSS 交互，项目无 jsdom 自动化基建（设计 §1.16 豁免口径），由主理人隔离手工验证覆盖（§8，94 断言全绿已并入）。未配置覆盖率工具（零新增依赖约束），不引入。

---

## 2. 运行实录

- **`npm run typecheck`**：绿（无输出 = 无类型错误）。
- **全量 `npx vitest run` 第 1 轮**：**60 文件、1230/1230 通过**（Duration ≈ 7.3s）——终态一次通过。
- **全量第 2 轮**（逐文件例数提取轮）：60 文件、1230/1230 通过；`siyuan-sync-engine.test.ts` 48/48（3702ms/3724ms 两轮）均绿。**历批登记抖动项「记录丢失重建→重建后本地有改动」并行抖动（约 1/5）本轮 QA 两次全量 0 次触发**——S3 施工期该抖动在 T01/T03/T05/T08/T09 五个提交说明中登记出现，工程师均单独重跑确认非回归、零源文件改动（纪律沿用：绝不改 siyuan 源文件，QA 侧同样零触碰——`git diff 456a362..d92f265 -- src/core/siyuan/` 为空）。判定：既有观察项，沿用历批口径（§9）。
- **增量逐数核对**（it/test 声明计数与 vitest 实跑逐文件一致；逐提交 `git show <commit>:<file>` 计数与提交说明分列声明全部吻合）：
  - 6 个新增测试文件实跑 82 例：query-history 7 / wiki-refs 15 / rename-refs-service 8 / hit-preview 12 / quick-capture 10 / url-sanitize 30（vitest 运行时计数；url-sanitize 含 it.each 21 例展开——声明分列 5+21+1+1+2=30 与文件逐例清点吻合）。
  - 7 个增量测试文件基线（456a362）grep 计数 → 终态：config-store 54→58（+4，T01 声明 4 ✓）、todo-extract 13→19（+6，T02 声明 6 ✓；T09 迁移净 0 ✓）、shortcuts 69→83（+14 = T02+3 / T03+1 / T04+2 / T07+2 / T08+3 / T10+3，逐提交 git show 计数全部吻合 ✓）、ipc-contract 39→46（+7 = T03+3 / T04+1 / T05+1 / T10+2 ✓）、prefs-service 17→32（+15 = T04+9 / T05+6 ✓）、wiki-links 41→48（+7，T06 声明 7 ✓）、mcp-tools 24→32（+8，T09 声明 8 ✓）。
  - 逐提交总数复算：T01 1087+4=1091 ✓、T02 +9=1100 ✓、T03 +4=1104 ✓、T04 +12=1116 ✓、T05 +14=1130 ✓、T06 +7=1137 ✓、T07 +14=1151 ✓、T08 +13=1164 ✓、T09 +8=1172 ✓、T10 +28=1200 ✓、BugFix +30=1230 ✓——**11 个提交总数与文件数链（54/54/54/54/55/55/56/57/57/59/60）全部正确，零口径偏差**。
- **QA 隔离纪律**：全程未触碰源码/配置，未运行 build，未启动 electron 实例，未访问 `%APPDATA%\local-knowledge-base` 与 `F:\tool\zsk\data`，未连接真实思源，未 taskkill msedge，未使用 mcp__knowledge-base 工具，零 git 写操作（逐提交计数全部经 `git show`/`git diff` 只读命令）。BugFix 复核的 SSR 复现与语义探针经 `node --input-type=module -e` 内联执行（零落盘脚本文件）。工作树 clean（仅本报告落盘），HEAD = `d92f265` 与审查对象一致。

---

## 3. BugFix 独立复核（重点 · `d92f265` P1 级潜伏缺陷）

> 背景：主理人隔离手工验证发现 react-markdown 9.1.0 `defaultUrlTransform` 白名单在 `a` 组件收到 href 前剥离一切非白名单协议 → C01 wiki 内链（`kbnote://`）**自 v0.10.0 首发即失效** + 本批 C45（`kbunresolved://`）同样失效。修复 = `src/renderer/lib/url-sanitize.ts` `kbSafeUrlTransform`（组合复用具名导出的 `defaultUrlTransform`，两自定义协议大小写不敏感放行）+ ViewerEditor 一行接线 + 30 例测试。以下五项为 QA 独立复核（不采信提交说明结论，逐项实证）。

### 3.a 剥离实证独立复现 —— **根因成立**

- **函数级**：`defaultUrlTransform('kbnote://abc-123') === ''`、`defaultUrlTransform('kbunresolved://x') === ''`（QA node 实跑，非采信提交说明）。
- **SSR 级**：`renderToStaticMarkup(<ReactMarkdown>[内链](kbnote://abc-123))` → `<p><a href="">内链</a></p>`；`kbunresolved://某概念` 同 → `<a href="">`。href 在到达 `components.a` 前已被置空，`startsWith` 分支永不命中——与提交说明根因链逐环吻合。
- **源码级**：`node_modules/react-markdown/lib/index.js` L113 `safeProtocol = /^(https?|ircs?|ircs?|mailto|xmpp)$/i` 实读核实；`defaultUrlTransform`（L416-439）对无白名单协议一律返回 `''`；具名导出核实（index.js 尾部 `export { ..., defaultUrlTransform }`、index.d.ts L6）——组合复用的依赖前提成立。
- **潜伏时间线**：`git log -S KBNOTE_SCHEME` 核实该常量由 `9a2c900`（迭代 1 C01，v0.10.0）引入；react-markdown 9.1.0 自始为当前依赖（本批 package.json/lockfile 零 diff）——「自 v0.10.0 首发即失效、非本批回归」 mechanistically 成立。

### 3.b kbSafeUrlTransform 语义审查 —— **口径正确**

- **两协议放行**：`kbnote://` / `kbunresolved://` 前缀大小写不敏感放行（`url.toLowerCase().startsWith(...)`，与默认 safeProtocol `/i` 口径一致）；放行返回**原串**（保留大小写与 encodeURIComponent 载荷）。
- **委托一致性**：其余一律 `return defaultUrlTransform(url)`——相对路径/`#fragment`/白名单协议/危险协议阻断口径与默认实现**逐字节一致**（组合复用，测试 it.each 21 例逐字节对照钉死，§3.c）。
- **危险协议阻断**：`javascript:` / `JaVaScRiPt:`（大小写混排）/ `data:` / `vbscript:` 均经 defaultUrlTransform 置 `''`（QA 探针 + 测试双重核实）。
- **前缀判定边界**：QA 镜像探针 21 例全过——`kbnotes://x`、`kbunresolvedx://x`、`kbnote:x`（无 `//`）**均不误放**（回落 defaultUrlTransform 剥离为 `''`）；`x?y=kbnote://z`、`a#kbnote://b`（冒号在 `?`/`#` 之后）按相对路径口径原样放行（默认实现同款语义）。
- **空串安全**：`''` → `''` 不抛异常。

### 3.c url-sanitize.test.ts 30 例断言质量 —— **有效**

分列 5（站内协议放行：uuid/编码载荷/中文标题/大小写/前缀命中）+ 21（it.each 与 defaultUrlTransform 逐字节一致：相对路径 6 / 白名单协议 5 / 危险协议 5 / 边界形态 5）+ 1（危险协议阻断为 `''`）+ 1（空串安全）+ 2（字符串级链路）= 30，与声明吻合。链路断言含 transformWikiLinks 合成 → 正则提取 href → 消毒保留 → `startsWith` 必命中 → `decodeURIComponent` 往返还原 id/中文标题，且**回归对照例钉死缺陷根因**（`defaultUrlTransform(href) === ''` vs `kbSafeUrlTransform(href) === href`）——非恒真、非自证循环。轻微观察：前缀**不误放**边界（`kbnotes://x` 系）未在测试文件钉死（QA 镜像探针已覆盖且语义正确）——P3 观察级，见 §9。

### 3.d 接线面审查 —— **仅 ViewerEditor，HistoryPanel 不接线核实成立**

- 全仓 `<ReactMarkdown` 用法仅两处：ViewerEditor（L519，`urlTransform={kbSafeUrlTransform}` 一行接线，L528）与 HistoryPanel（L136，未接线）。
- ViewerEditor `a` 组件三分支（kbnote:// L547 / kbunresolved:// L558 / 站内 Markdown L580）与其余渲染逻辑零改动（diff 核实仅 +import、+urlTransform 一行、+注释）。
- HistoryPanel 只读预览**不经 transformWikiLinks 合成**（零 import、零 kbnote/kbunresolved 处理——渲染原始 body，`[[x]]` 保持字面文本，不产出自定义协议 href），默认消毒行为不变——「不受影响、不接线」声明核实成立。

### 3.e 批次 3 假阳性掩盖根因 —— **成立，登记 Known Issues**

ViewerEditor 分支②（L580-584）对站内 Markdown 相对链接（`notes/<id>.md`，`resolveNoteHref` 命中）渲染**同款 `span.wiki-link`**（`renderWikiLink` 两分支共用，L382-396）。批次 3 rig 种子笔记含相对路径 md 链接，主理人手工验证「span.wiki-link 可点击」时被该分支渲染的同类 span 掩盖——`[[wiki 内链]]`（kbnote://）实际始终被剥离为 `href=""` 不可导航，手工断言仍通过（**假阳性**）。本批 C45 上线后同缺陷面扩大至 kbunresolved://，由主理人隔离手工验证（点击创建不导航）钉死暴露。修复回归已由 §8 s5 断言覆盖（C01 内链回归：span.wiki-link 渲染 + 点击导航）。教训登记 §9 Known Issues（掩盖性缺陷：同类 DOM 形态多分支共用时，手工断言须区分分支来源）。

**BugFix 复核结论：IS_PASS 口径内修复正确、完整、零副作用；无需返工。**
---

## 4. 测试质量审查（逐文件 · 断言是否真实测行为 + 边界覆盖）

### 4.1 `src/shared/__tests__/query-history.test.ts`（7 例，新增，有效）

pushQuery 设计 1.8.1 口径逐项钉死：trim 空/纯空白 → **原数组引用直返**（toBe 同引用断言——不写入语义）；trim 后入列原样保留；去重 = trim 后**大小写敏感**比对（'ABC' vs 'abc' 各自保留）+ 全等词旧项被新入 trim 形态替换置顶；**内部空格不同的词各自成词**（'报销 流程' ≠ '报销流程'——去重口径边界）；上限 QUERY_HISTORY_MAX 截断（超限 3 条循环推送，最新在前/最早淘汰/末位钉死）；**不可变**（输入数组快照对照 + 新数组引用断言）；连续推送 MRU 序（a→b→c→重推 a 置顶）。无空断言。

### 4.2 `src/shared/__tests__/wiki-refs.test.ts`（15 例，新增，有效——本批纯函数面最大）

countWikiTitleRefs 六例：`[[旧]]` 精确（内文本 trim 归一/多次计数/大小写敏感 'work note'≠'Work Note'）；`[[旧|别名]]` 前段匹配（首 `|` 前段 trim 全等/前段不等不救/多 `|` 仅首段为标题候选）；围栏排除（``` 与 ~~~ 双形态 + **未闭合至文档尾**）；行内代码排除（反引号跨度/成对外正常/**未闭合反引号至行尾保守口径**）；`![[` 前一字符排除；零命中（无引用/前缀超集 '[[工作笔记集]]' 不算）。scanWikiTitleRefs 三例：**去重保 notes 序 + 含被改名笔记自身**（自引用在场——D1/UNCLEAR-1 口径钉死）；空库/零命中 []；同 id 去重防御。rewriteWikiTitleRefs 六例：整段替换别名丢弃（UNCLEAR-2）/trim 归一化/排除口径与扫描一致（围栏/行内代码/`![[` 不改写逐行对照）/replaced 计数与无命中 body 原样（同引用返回）/大小写敏感与前缀超集不改写/**scan 与 rewrite 口径联动**（scan 命中 → rewrite 必 replaced>0）。断言全部具体值对照。

### 4.3 `src/core/__tests__/rename-refs-service.test.ts`（8 例，新增，有效——fixtures 集成）

真实临时文件系统（createTestEnv 惯例）：空 ids → {0,0,[]} + 空/相同/trim 后相同 ValidationError 三形态；**busy 锁互斥**（包装 readWithMtime 挂起首篇 → 锁内并发二次发起必拒「已有引用同步任务进行中」→ 放行后首任务正常完成——确定性注入非时序赌博）；受影响笔记全中改写（`[[旧]]`/`[[旧|别名]]` → `[[新]]` 逐篇 body 断言 + successCount）；**replaced=0 计 skip 不计 fail**（无引用笔记 body 原样零写）；**乐观锁冲突确定性注入**（readWithMtime 后 appendFile 外部改动 + utimes 未来时间戳规避 mtime 粒度竞态——tag-governance 同款手法 → ConflictError 计 issues 中文不中断、乙篇照常完成）；**快照合法触发断言**（.kbmeta/history/<id>/ readdir +1——body 有变去重规则②不命中，D1 辨析可还原性）；零侵入（非目标笔记 sha256 字节不变 + 目标 meta id/type/createdAt 不可变）；置顶/最近/prefs 零触碰（prefs 文件字节不变 + .kbmeta 目录清单对照——**仅白名单 history/ 因快照合法触发新增，如实注释**）。

### 4.4 `src/renderer/lib/__tests__/hit-preview.test.ts`（12 例，新增，有效）

分段六例：ATX 标题块边界（标题命中归标题段/正文命中归正文段/无命中段不入列/hitCount 逐段）；Setext 下划线（标题 = 上行 + 下划线同段——T07 偏差登记口径的 headings.ts para 近似，startLine/endLine 行界钉死）；无标题回落空行分段（连续空行不产生空段）；**围栏排除**（围栏内命中不计 hitCount/不入摘录，围栏外正常计）；空查询/空 body → []；无命中段不入列。摘录与计数六例：±40 截断（短段无省略号 + UTF-16 偏移 [2,4]）；长段两侧省略号 + **摘录本体逐字符构造对照**（A×40+目标词+B×40）+ marks 坐标映射；hitCount 多命中全计 + cumulativeBefore 前序累计 + index 序；大小写不敏感（Latin 混排 + marks 偏移）；**与 viewer-find planTextMatches 口径一致性断言**（独立重算围栏排除后逐行命中合计 = 纯函数 hitCount 合计——跨模块口径联动非自证）；段行界（startLine/endLine 原文行号）。

### 4.5 `src/renderer/lib/__tests__/quick-capture.test.ts`（10 例，新增，有效）

captureLine 五例：固定时钟注入（本地构造 Date——HH:mm 零填充 09:05/23:59/00:00 三边界）；跨零点各自独立成行；text trim 空三形态 → null；trim 后入列内部空格原样；**普通 `- ` 行不污染待办联动断言**（collectTodos 对捕获行 + 普通项 + 星号项零提取——跨模块口径联动）。appendCaptureLine 四例：空 body 直返/纯空白 body 直返（含 `\n  \n`）/尾空行归一（多种尾态产出一致 + 连续追加行距恒单 `\n`）/幂等拼接（同日三碎片 = 单 body 三行）。INBOX_TITLE 常量定稿「收件箱」。

### 4.6 `src/renderer/lib/__tests__/url-sanitize.test.ts`（30 例，新增，有效）

见 §3.c——it.each 逐字节一致性对照 + 链路断言 + 回归对照钉死根因。轻微观察：前缀不误放边界未在文件内钉死（P3 观察，§9）。

### 4.7 增量测试文件（7 个，+61 例，均为有效增量）

- **config-store.test.ts**（54→58，+4）：list.density 规范化 describe 四例——旧配置无 density 补默认 standard 且 sort 原样/三档合法保留 + 非法值（'dense'）与非字符串（7）回落 + sort 不受牵连/patch 按字段合并（density 提供 sort 沿用、sort 提供 density 沿用）/writeConfig 往返（顶层 futureFlag 未知键保留 + 落盘值重加载生效）。既有 list 形状断言 3 个测试块受控联动（T01 偏差登记「三处」= 按测试块计——loaded/mergeConfigPatch/writeConfig+toPublicConfig 同块，逐处核实合规）；夹具补 density 与 reading/theme 先例同款。T01 第二偏差「段内未知键保留初版假设被测试证伪改顶层 futureFlag」核实属实——writeConfig 未知键保留惯例本就仅覆盖顶层键，测试改为断言真实惯例（诚实修正非弱化）。
- **todo-extract.test.ts**（13→19，+6；T09 迁移净 0）：groupTodosByCompletion 六例——未完成前/完成后两组序 + 组内保序（collectTodos 输出序）/空数组两组皆空/全完成 pending 空 done 全量保序/全未完成 done 空 pending 保序/不可变 + collectTodos 联动。迁移后既有用例原样全绿（R086/R064 git rename 核实）。
- **shortcuts.test.ts**（69→83，+14）：T02 3 例（toggle 翻转会话态/toggleTodoView 退出重置/commands 退出点重置源码级契约）；T03 1 例（note.reveal/note.copyPath label 定稿 + when 守卫）；T04 2 例（tagColorPicker 层序 advancedFilter 后/overlay.close label + 非模态不入 overlayOpen 源码级静态断言）；T07 2 例（hitsPreview 层序 inNoteFind 后/captureOverlay 前 + label + 静态断言）；T08 3 例（capture.open mod+j 全表无冲突 + label + 派发触达/captureOverlay 层序/命令动作在位）；T10 3 例（renameConfirm 层序 tagsManage 后焦点前/**任务锁 renameRefsRunning 中 Esc 不关**/overlayOpen 名单 17 项源码级静态断言 + label）。**Esc 层序终态四处同步经此测试清单钉死**（§5.3）。
- **ipc-contract.test.ts**（39→46，+7）：T03 3 例（note:reveal/note:copyPath 线名钉死/handlers 注册 notes.read + shell.showItemInFolder + clipboard.writeText 委托核对/preload 白名单 2 方法载荷 id 直传）；T04 1 例（prefs:setTagColor 线名 + 委托 ctx.services.prefs.setTagColor）；T05 1 例（prefs:recordQuery 同构）；T10 2 例（note:rewriteRefs 线名 + 委托 ctx.services.renameRefs.rewrite/**core rename-refs-service 不 import electron**钉死）。
- **prefs-service.test.ts**（17→32，+15）：T04 9 例——**v1 读齐零丢失红线**（version:1 + pins/recent 实值 → getData 完整 + 磁盘回写 v2 逐字段对照 + **零 *.corrupt-* 产生** + 原路径保留）、迁移后写操作沿用（togglePin 落盘保 tagColors）、v2 缺 tagColors 补默认、非法色键剔除（'neon'/数字 42/空值键 '' 三形态剔除 + 合法键原样——陈旧标签保留）、未知版本（PREFS_VERSION+999/0/3/缺失四形态）仍隔离；setTagColor 4 例（设色/改色/清除 null 与空串两态 + 落盘一致/空 tag 与非法键与大小写敏感 'RED' ValidationError/**串行化并发收敛**（同 tag 后写覆盖）/零侵入笔记字节 hash 不变）；T05 6 例（v2 缺 queries 补默认/normalize trim 空项剔除 + 大小写敏感去重首见保留 + 上限截断/空不写入/服务端上限/clear 两态/写路径字段保全）。既有 getData 形状断言受控联动（T04 4 处 + tagColors / T05 5 处 + queries——按测试块计与声明吻合，行为类断言零改动，D3 登记例外）。
- **wiki-links.test.ts**（41→48，+7）：C45 未解析判定六态 describe——① 不存在 → kbunresolved 合成标记（含内文本 trim 归一）/② 唯一已解析 → kbnote 既有零回归/③ 重名歧义 → 字面保留不可点击（宁缺勿错）/④ 别名 → 字面保留/⑤ 围栏与行内代码 → 字面保留/⑥ `![[` → 字面保留 + 混合形态。「未解析保留字面」旧断言 1 处按新契约受控更新（D2/UNCLEAR-16 登记例外——本批三处既有断言受控例外之一）；可解析/歧义/围栏/`![[` 既有断言零改动通过。
- **mcp-tools.test.ts**（24→32，+8）：工具数 9→11 受控更新（特性本体）+ Token 保密扫描遍历 11 工具（textstoHaveLength(11)——rename_tag 写入工具返回值纳入扫描，S7 纪律覆盖）；list_todos 4 例（**与桌面待办视图口径一致**——checked 排除 + 字段契约 noteId/noteTitle/text/checked/indentLevel/orderIndex 逐项/回收站天然不含（delete_note 后零残留）/type-tag 过滤 + 空库 total=0/零写入 notes 目录清单前后对照）；rename_tag 4 例（改名成功原位替换保序/to 既有标签自动转合并语义 C40 OQ5/空与同名 isError 中文信封/纯标签变更零快照噪音 .kbmeta/history readdir 对照）。

### 4.8 夹具改动（非断言，必要适配）

- `core/__tests__/fixtures.ts`：TestEnv 增 renameRefs 装配（与 createCoreServices 同源——与批次 1 tagGovernance 装配先例同款）。
- `main/__tests__/siyuan-sync-manager.test.ts`：夹具 list 段补 density: 'standard'（+2 行注释与字段；AppConfig 必选字段演进必然，批次 1 T01 偏差①同款先例；**测试夹具非同步源文件**——src/core/siyuan/ 源目录零 diff）。

### 4.9 总体评价

六个新增测试文件 + 七个增量文件全部断言真实行为（具体值/字节级对照/引用同一性/确定性注入/跨模块口径联动/固定时钟），无空断言、无自证循环、无恒真断言；设计 §1.16 测试表逐行用例清单全覆盖无遗漏；边界钉死到位（未闭合围栏/未闭合反引号/前缀超集/多 `|` 别名/乐观锁确定性注入/busy 锁挂起窗口/快照 readdir 对照/UTF-16 摘录偏移/Setext 行界/HH:mm 三边界/串行化收敛/未知版本四形态）。

---

## 5. 设计一致性 + 偏差判定表

### 5.1 设计 D1–D6 定夺逐条核对（重点项）

| 定夺 | 设计要求 | 实现核实 | 判定 |
|---|---|---|---|
| D1 引用扫描口径 | `[[旧]]` trim 大小写敏感全等 + `[[旧|别名]]` 首段前缀匹配；FENCE_RE/maskInlineCode/`![[` 排除；**自带含别名 wiki 正则不复用提取侧**（wiki-links L171 别名不提取） | wiki-refs.ts 实读 + 15 例单测逐项钉死（§4.2）；提取侧零触碰 | ✅ 一致 |
| D1 自引用口径 | 扫描集含被改名笔记自身；计数 n = 扫描集大小（UNCLEAR-1 文案微瑕登记） | scanWikiTitleRefs 测试 ids=['a','b','d'] 含自身钉死；RenameConfirmDialog「另有 {n} 篇」n = refIds.length 核实 | ✅ 一致 |
| D1 编排链 | doSave 委托前检测（editorBaseline trim 口径）→ 零引用直通零回归 → 确认框（不保存留编辑态）→ 标题先存失败中止 → 单次 IPC → 结果面板 | MarkdownEditor doSave L94-122 逐行核实（baseline ?? meta.title trim / scanWikiTitleRefs 零 IPC / 空集直通 / duplicateTitle 内存判定）；store confirmRenameWithRefs L668-682（running 锁 → commitDraft → noteRewriteRefs → result → refreshNotes）；titleOnlyRename L694-698 | ✅ 一致 |
| D1 core 服务 | 新 RenameRefsService + note:rewriteRefs 频道；私有串行（不复用 runSerial）；busy 锁；readWithMtime fresh + meta 传原样只改 body；Conflict/NotFound 计 issues 中文不中断 | rename-refs-service.ts 实读 + 8 例 fixtures 测试钉死（§4.3）；ipc-contract core 零 electron 断言 | ✅ 一致 |
| D1 快照口径辨析 | 引用改写 body 有变 → 快照合法触发；仅改标题 body 未变 → 去重②天然零快照；history-service 零改动 | 快照触发断言（readdir +1）钉死；history-service.ts 零 diff（保护清单核实） | ✅ 一致 |
| D2 C45 渲染契约升级 | 未解析且无重名合成 kbunresolved:// 标记链接 + a 组件拦截分支（kbnote:// 同构）；重名/别名/围栏/`![[` 字面保留；可解析零回归 | wiki-links.ts transformLine L315-333 实读（![[ / 别名 / ambiguous / 空 key 四重排除后未解析分支）；ViewerEditor L558-578 分支①b；六态单测钉死；旧断言受控更新 D2 登记 | ✅ 一致 |
| D2 点击创建编排 | 即时复检（trim 大小写敏感精确，含歧义首中即判存在）→ note:create 空 body → refreshNotes → selectNote 守卫让位 → editing → 双文案 | store createNoteFromUnresolved L889-908 逐行核实（openDailyNote 同构边界注释在案） | ✅ 一致 |
| D3 prefs v2 迁移红线 | load 判定链重排：损坏 → quarantine（不变）；version===1 → 读齐迁移 + 立即回写（best-effort）；version===2 → 字段级 normalize；其余 → quarantine（不变）；**迁移分支必须先于版本等值判定** | prefs-service.ts load L109-149 实读：v1 分支（L132）先于 `version !== PREFS_VERSION`（L149）；quarantine 仅真损坏/未知版本；迁移单测五例钉死（零丢失/回写/零 corrupt/字段补默认/非法键剔除）+ §8 s1 手工 9/9 | ✅ 一致 |
| D3 色板 token | TAG_COLOR_KEYS 八键（存键不存值）+ 分区内 --tag-color-{key} 八枚 + 暗色覆盖分区 + COLOR_TOKENS 名单 | constants.ts / global.css / tokens.test 名单 +10 键（八色 + --wiki-unresolved + --todo-done）核实；13 例全过 | ✅ 一致 |
| D4 追加写链路 | pickDailyNote 收件箱定位（C41 口径复用）→ 命中 readNote+appendCaptureLine+updateNote mtime 锁；未命中 note:create；冲突 → 中文错误 + 输入保留；成功 → 「已收集」+ 清输入 | store captureFragment L836-860 逐行核实；QuickCaptureOverlay Enter 分支（true 清/false 保留）；quick-capture 10 例钉死 | ✅ 一致 |
| D5 todo-extract 迁移 | git mv 两文件 + 模块内 import 改址 + 消费方两处改址 + 口径零改动；ToolContext += tagGovernance 必选装配 | git rename R086/R064 核实；ItemList/Sidebar import 改址；server.ts L41 + bin.ts L115/L128 装配核实；迁移后既有用例全绿 | ✅ 一致 |
| D5 双工具 | list_todos 只读（listAll → type/tag 过滤 → extractTodos → !checked → noteTitle 补全）；rename_tag 复用 TagGovernanceService（同名转合并/issues/零快照） | mcp-tools 8 例钉死（§4.7）；tools-read/tools-write 实读 | ✅ 一致 |
| D6 Esc 层序终态 | 四层插入（tagColorPicker→hitsPreview→captureOverlay→renameConfirm）；四处同步；overlayOpen 17 项；三非模态不入名单；renameConfirm 任务锁 | 头注序表 ✓ + closeTopLayer if 链逐位 ✓（advancedFilter→tagColorPicker→backup→import→lightbox→inNoteFind→hitsPreview→captureOverlay→unsavedChanges→tagsManage→renameConfirm→焦点→编辑→搜索）+ App.tsx overlayOpen 17 项 ✓ + shortcuts.test 14 例增量 ✓（§5.3） | ✅ 一致 |
| D6 C48 浮层形态 | setViewerPanel 互斥组第四成员（'hits'）；selectNote/clearSelection 增 hitsOpen:false 重置（搜索会话驱动例外）；自动展开一次 hitPreviewShownIds 名单 | store L483/L506 重置核实；ViewerEditor L134 useMemo + L293-298 自动展开 effect（意图新设 && 查询非空 && 有段落 && 未展开过）+ L251-254 targetHitIndex ?? 0 clamp | ✅ 一致 |
| C50 密度 | list.density 三值枚举 + data-density 类驱动 + compact 收紧+摘要隐藏/loose 放宽/standard 零规则 | config-store normalize 三值写法核实（sort 同款）；ItemList 五处 section data-density；global.css L920-935 覆盖块全 var 引用（--space-sm/--space-2xl）；字号不变 margin-bottom 不动注释在案 | ✅ 一致 |
| C51 分组 | groupTodosByCompletion 稳定分区（OQ8）；8 处退出点重置；☑/删除线/--todo-done；空态口径扩展；徽标未完成口径不变 | 分组 6 例 + shortcuts 3 例钉死；ItemList L389-402 分组渲染 + L402「显示已完成」；空态口径注释在案 | ✅ 一致 |
| C52 双频道 | note:reveal/note:copyPath 一动作一频道；shell.showItemInFolder/clipboard.writeText 主进程；回收站天然不可达；无选中置灰 | ipc-handlers L304-316 实读；commands when = selected 守卫；absolutePath 空值守卫「笔记文件路径不可用」中文 CoreError | ✅ 一致 |
| C47 下拉 | 聚焦空查询有历史 → 「最近搜索」卡片；重搜走 doSearch 既有路径；清除记录无确认框 + 「已清除搜索记录」；Esc 组件级先关下拉；局部会话态不入 overlayOpen/closeTopLayer | SearchBar 实读（局部 recentOpen 会话态；清除走 kb.clearQueries → recordQuery({clear:true}) 一频道两态）；shortcuts.test 无 SearchBar 层序断言（不入层序口径） | ✅ 一致 |

### 5.2 偏差判定表（工程师登记 9 处，逐条独立判定）

| # | 偏差 | 登记处 | QA 核实 | 判定 |
|---|---|---|---|---|
| ① | T01 config-store.test 夹具补 list.density + 三处既有形状断言受控联动 + 新用例「段内未知键保留」初版假设被测试证伪改顶层 futureFlag | T01 提交 | 夹具 +2 行与 reading/theme/siyuan 先例同款；形状断言 3 个测试块（loaded/mergeConfigPatch/writeConfig+toPublicConfig 同块）逐处核实仅 +density 字段、sort 行为断言不变；writeConfig 未知键保留惯例本就仅覆盖顶层键——测试改为断言真实惯例（诚实修正） | **接受** |
| ② | T03 设计代码块假设 shell.showItemInFolder 返回错误字符串——Electron 33 类型面实际返回 void；失败面收敛为路径不可用守卫 + notes.read NotFound 中文信封 | T03 提交 | ipc-handlers L304-312 实读：注释如实登记类型面事实；shell.showItemInFolder 确为 void 返回（Electron 33 API 事实，仅 shell.openPath 有回执）；reveal 失败面 = 空路径守卫 + NotFound 信封，契约断言同步「笔记文件路径不可用」——设计假设修正为真实 API 面，语义完整 | **接受** |
| ③ | T04/T05 PRD「零新增 IPC（prefs 既有通道）」读作频道族纪律沿用——新增 prefs:setTagColor / prefs:recordQuery 两频道 | T04/T05 提交 | 设计 §1.7.1/§1.8.1 已登记此读法（无既有频道可写 tagColors/queries；一动作一频道惯例 togglePin/recordRecent 同构；recordQuery 载荷 clear 可选一频道两态 UNCLEAR-14）；契约链五件齐全 + ipc-contract 显式断言 | **接受** |
| ④ | T05 pushQuery 落位 shared/query-history.ts 非 PRD 字面 renderer/lib | T05 提交 | UNCLEAR-8 已登记（唯一强制口径消费方为 core PrefsService，core 不得反向 import renderer 硬约定；renderer/lib 落位则 core 须复制逻辑双实现）；shared 纯助手先例（template-name/video-note）同向 | **接受** |
| ⑤ | T07 Setext 分段口径细化：下划线行跟随普通内容行时并入当前段（标题 = 上行+下划线——headings.ts「上一行为段落行才判标题」口径近似），非独立开段 | T07 提交 | hit-preview.ts L138-145 实读（paraTail 条件判定）；设计字面「下划线行开启新段」在 Setext 语义下会把标题与其文字割裂——headings.ts 既有口径近似更忠实；单测钉死（startLine=0/endLine=1 行界断言） | **接受** |
| ⑥ | T08 首次创建 body 直接携带首行（单写）——PRD 字面「新建 body=空 再追加」两步 | T08 提交 | store L846-851 实读（createNote body: line）；UNCLEAR-4 已登记：结果字节等价（同文件同内容）+ 避免「先建空再 update」的空态自动快照噪音（去重规则②不命中会落一条空 body 版本）——语义等价且更优 | **接受** |
| ⑦ | T08 捕获成功分支清空输入（PRD 未明示） | T08 提交 | UNCLEAR-5 已登记（flomo 连续捕获心智；PRD 仅明示失败保留——失败保留红线达成：catch 分支 return false 浮层不清空） | **接受** |
| ⑧ | T09 模块内 import 路径 './types'（设计文字 '../types' 按 renderer/lib 视角书写） | T09 提交 | shared/todo-extract.ts L18 实读：'./types' 为同目录正确引用（types.ts 同在 src/shared/）；设计文字系迁移前视角笔误，实际落点修正语义零差异 | **接受** |
| ⑨ | T10 自引用在场时「另有 {n} 篇」计数含本篇 + 别名改写丢弃别名 | T10 提交 | UNCLEAR-1/UNCLEAR-2 均已登记（定稿文案优先/PRD 执行语义字面「→ [[新标题]]」且 C01 别名语法本就不解析——改写为纯链接反使引用恢复可解析）；测试双口径钉死 | **接受** |

**判定汇总**：9 处偏差全部**接受**——均为「设计假设修正为真实 API 面/PRD 字面读法登记/口径近似/语义等价优化/视角笔误修正」的合规登记，无一处偏离 PRD 裁定语义或红线；四处重点独立复核项（T03 shell void 返回值、T07 Setext 近似、T08 单写携带首行、T09 import 路径）逐一核实成立。另 T02/T06 两提交声明「无偏差」核实属实（T06 受控断言更新为设计 D2 登记的例外本身）。

---

## 6. 回归与红线审查

### 6.1 既有 1087 零回归

- 全量 1230 = 1087 基线 + 143 增量（§2 逐数吻合）；两轮全量既有测试零失败。
- 既有受保护测试全数通过：siyuan-sync-engine 48/48、siyuan-sync-planner、siyuan-convert 43/43、note-service 30/30、history-service 24/24、bulk-service 31/31、tokens.test 13/13、frontmatter 16/16、safe-fs 18/18 等（两轮全绿）。
- 增量测试既有断言零弱化：shortcuts.test diff 零删除行（纯追加 14 例）；ipc-contract.test 零删除行；wiki-links.test 删除行仅「未解析保留字面」旧断言 1 处（D2/UNCLEAR-16 登记例外——契约升级本体）；prefs-service.test 删除行仅形状断言 +tagColors/+queries 联动（D3 登记例外，行为断言零改动——PREFS_VERSION+999 隔离用例原样通过）；config-store.test 删除行仅 list 形状断言 +density 联动（T01 登记）；mcp-tools.test 删除行仅工具数 9→11 与 Token 扫描计数联动（特性本体登记）。

### 6.2 零新增依赖与零 config 禁区

- `git diff 456a362..d92f265 -- package.json package-lock.json` **空** ✅；迭代期版本号未动（0.12.0，typecheck 输出头核实）；CHANGELOG.md/README/electron.vite.config.ts/tsconfig 零 diff ✅。
- config 变更仅 C50 一个 list 段 density 字段（types.ts ListDensityMode/ListConfig.density + config-store normalize 三值枚举 + main/index defaultConfig + mergeConfigPatch/ConfigPatch 零改动天然覆盖——Partial 自动含 density）✅；**零禁区键**——siyuan/shortcuts/reading/theme/mcp 五段结构零触碰（diff 核实）；「旧配置缺失补默认、非法值回落」惯例与 sort 同款写法；config-store 4 例增量断言钉死（补默认/回落/patch 合并/未知键保留）。
- prefs 演进仅 C46/C47 白名单**文件内**字段（tagColors/queries，PREFS_VERSION 1→2 版本化迁移 OQ3 显式设计）——零新增目录 ✅；.kbmeta 白名单其余成员（siyuan-sync.json/templates//history/）不增不改（rename-refs 测试目录清单对照钉死——history/ 因 C43 快照合法触发为白名单内既有语义）。

### 6.3 Esc 层序终态四处同步（主理人硬约束）

- **最终序核实**（shortcut-table.ts 头注序表 + closeTopLayer if 链）：浮层（commandPalette → quickSwitcher → shortcutHelp → settings → syncPanel → linkCollector → videoSaver → exportDialog（锁定）→ tagDialog（锁定）→ templateDialog → advancedFilter → **tagColorPicker（非模态，C46）** → backupDialog（锁定）→ importDialog（锁定）→ lightbox → inNoteFind（非模态）→ **hitsPreview（非模态，C48）** → **captureOverlay（非模态，C44）** → unsavedChanges → tagsManage（锁定）→ **renameConfirm（C43，锁定）**）→ 焦点模式 → 编辑态 → 搜索态——与设计 D6/§8 终态序表逐位一致。
- **四处同步逐一核实**：① 头注序表（T04/T07/T08/T10 四行追加注释 + 完整终态序表「批次 5-2 四层插入完毕」）✅；② closeTopLayer（四 if 分支按序插入，tagColorPicker/hitsPreview/captureOverlay 无执行态 Esc 即关、renameConfirm 经动作关闭保留任务锁）✅；③ App.tsx overlayOpen 名单 **17 项**（既有 16 + renameConfirm !== null；三非模态浮层依 inNoteFind 先例不在列）✅；④ shortcuts.test 清单（四层序断言 + 任务锁断言 + overlayOpen 17 项源码级静态断言 + label 断言，共 14 例增量）✅。
- 浮层组件零自建 window Esc 监听：TagColorPicker/QuickCaptureOverlay/HitPreviewPanel/RenameConfirmDialog grep addEventListener **零命中** ✅（批次 1 共享约定延续）。
- 注册表 8→9 命令：仅新增 capture.open（mod+j，L282 注释「注册表无冲突核实」+ shortcuts.test 全表无冲突断言钉死）✅。

### 6.4 IPC 5 频道三处注册一致

shared/ipc.ts 常量 5 枚（note:reveal/note:copyPath/prefs:setTagColor/prefs:recordQuery/note:rewriteRefs）+ preload 白名单 5 方法（纯 invoke 转发；recordQuery 载荷 {query?, clear?} 一频道两态）+ ipc-handlers 5 handle（信封既有；reveal/copyPath 主进程 shell/clipboard——BulkReveal「Electron 能力留主进程」纪律）+ kb.ts 5 包装（recordQuery/clearQueries 双包装同频道）+ ipc-contract 显式断言 7 例（线名钉死/委托核对/core 零 electron）——**三处（含第四处 kb.ts 包装）一致** ✅。MCP 独立进程零新增 Electron IPC 频道（C49 经 core 服务直装）✅。

### 6.5 MCP 工具 11 枚 + Token 纪律

工具数断言 9→11（特性本体受控更新）；**Token 保密扫描遍历全 11 工具**（textstoHaveLength(11)——rename_tag 写入工具返回值纳入扫描，S7 纪律覆盖新工具）；独立进程红线保持（bin.ts 仅 --root/--index-dir 既有面，不接触应用配置）；跨进程锁边界如实登记（UNCLEAR-12：两进程 busy 锁独立，mtime 乐观锁兜底）。

### 6.6 思源语义零破坏

- **src/core/siyuan/ 全目录零 diff** ✅；noteFingerprint/siyuan-sync.json 结构/note-service/history-service 零 diff ✅；零新增 `custom-kb-*` 属性（全 diff grep 零命中）✅。
- C43 title/body 变更 → 「本地改动」重推、C44 收件箱追加/新建 → 重推/新增推送、C45 新笔记 → 「新增」推送——均既有语义零特殊处理代码（C10/C41 先例）；C46 颜色仅存本地 prefs 永不进笔记与同步记录（prefs 零侵入测试字节级钉死）；C49 rename_tag 经 TagGovernanceService 同纪律。

### 6.7 界面文案与 PRD 定稿逐字抽查

| 文案 | PRD 定稿 | 实现核实 | 结果 |
|---|---|---|---|
| 最近搜索分区标题 | 「最近搜索」 | SearchBar 下拉卡片逐字 | ✅ |
| 清除反馈 | 「已清除搜索记录」 | SearchBar 状态栏逐字 | ✅ |
| 重命名确认框标题 | 「重命名笔记」 | RenameConfirmDialog 逐字 | ✅ |
| 引用计数提示 | 「另有 {n} 篇笔记引用了 [[旧标题]]。」 | RenameConfirmDialog L40 模板逐字（n = refIds.length） | ✅ |
| 重名警示 | 「库中已存在同名笔记，更新后相关链接将无法自动解析。」 | L43 逐字 | ✅ |
| 三按钮 | 「同步更新引用」「仅改标题」「取消」 | L56-63 视觉序 [取消][仅改标题][同步更新引用]（btn-primary 右置线框同款）逐字 | ✅ |
| 结果面板 | 「引用更新完成：成功 {n} 篇 · 失败 {m} 篇」 | L74 逐字 | ✅ |
| 收集占位 | 「想到什么，随手记下…」 | QuickCaptureOverlay L45 placeholder 逐字 | ✅ |
| 捕获反馈 | 「已收集」 | store captureFragment 逐字 | ✅ |
| 复制路径反馈 | 「已复制文件路径」 | store/commands 逐字 | ✅ |
| 双入口按钮 | 「在文件夹中显示」「复制路径」 | ViewerEditor 操作行 + commands 两动作逐字 | ✅ |
| 待办开关 | 「显示已完成」 | ItemList L402 逐字 | ✅ |
| 密度行 | 「列表密度」「紧凑」「标准」「宽松」+ hint「切换立即生效，重启后仍然有效。」 | SettingsDialog L370-400/L443 逐字（字号行同款文案惯例） | ✅ |
| 点击创建双文案 | 「已创建笔记」/「同名笔记已存在」 | store createNoteFromUnresolved 逐字 | ✅ |
| hover 提示 | 「创建笔记「{标题}」」 | ViewerEditor L573 title 逐字 | ✅ |
| 色点按钮提示 | 「颜色」 | Sidebar 悬停色点按钮 title 逐字 | ✅ |
| 待办空态 | 「暂无待办」/「笔记中未完成的清单事项会汇总在这里」 | ItemList 现状文案不变（空态口径扩展核实） | ✅ |
| 收件箱未命中提示 | 「还没有收件箱笔记，按 Ctrl/Cmd+J 随手记一条即可」 | store L877（formatCombo 平台化）逐字 | ✅ |

### 6.8 视觉与样式红线

- global.css 新增 hex 字面量**仅 token 分区定义**（--todo-done/--wiki-unresolved/--tag-color-* 八枚 + 暗色覆盖分区对应）——分区外零字面量静态检查（tokens.test 13 例）持续通过 ✅；COLOR_TOKENS 名单 +10 键（防漏调校名单惯例）✅。
- 密度覆盖块全 var() 引用（--space-sm/--space-xl/--space-2xl/--space-3xs）；暗色覆盖分区零改动（间距结构 token 非颜色族——设计 §8 口径）✅。
- z-index 阶梯登记依设计 §8：TagColorPicker/HitPreviewPanel/QuickCaptureOverlay 走 45 族、RenameConfirmDialog 走 modal 100 族；字符图标零资源原则延续（☑/◎/▸/✕/色点 CSS 圆点）✅。

---

## 7. 零侵入复核 + 保护清单核验结果

| 保护对象 | 核验手段 | 结果 |
|---|---|---|
| C45/C47/C48/C50/C51/C52 六特性零写文件 | 代码核实：纯渲染层（store 会话态/纯函数/内存计算/类驱动 CSS）+ C52 零内容触碰（shell/clipboard 只读路径）；单测零落盘依赖 | ✅ |
| C43 仅改目标 title + 被引用 body 链接字面 | rename-refs 测试零侵入断言（非目标 sha256 不变 + 目标 meta id/type/createdAt 不可变）+ doSave 检测仅增量前置分支（现状路径字节级直通） | ✅ 测试与代码两侧均可核 |
| C43 快照合法触发（可还原性） | readdir +1 断言钉死；history-service 零改动（既有语义） | ✅ |
| C44 除收件箱外零触碰 | note:create/update 复用零新写路径；幂等定位 pickDailyNote；§8 s10 磁盘终审（变更集恰三篇/收件箱新建） | ✅ |
| C45 新建另一文件 + 目标 .md 零触碰 | createNote 复用；store 动作不触目标笔记 | ✅ |
| C46/C47 prefs 字段演进零丢失 | 迁移单测（v1 读齐/回写/零 corrupt）+ §8 s1 手工 9/9（真实 v1 样本走查）+ setTagColor/recordQuery 零侵入字节断言 | ✅ OQ3 红线达成 |
| C49 零快照噪音（rename_tag） | mcp-tools readdir 对照断言钉死（body 未变去重②跳过） | ✅ |
| 思源同步语义零破坏 | src/core/siyuan/ 零 diff + 零新增 custom-kb-* + 同步记录文件不变断言沿用（§6.6） | ✅ |
| C43 不改保存通道/乐观锁语义 | doSave 检测为前置增量分支；commitDraft/note:update/mtime 锁零改动（note-service 零 diff） | ✅ |
| C52 零写入零内容触碰 | shell/clipboard 只读；回收站视图天然不可达（不可 selectNote） | ✅ |
| 浮层禁自建 window Esc 监听 | 四新组件 grep addEventListener 零命中 | ✅ |
| IPC 5 频道注册一致 | §6.4 三处（+kb.ts 包装）一致 + 契约断言 | ✅ |
| tokens.test / 受保护测试零改动 | tokens.test 仅 COLOR_TOKENS 名单增量（+10 键）+13 例全过；siyuan/note/history/bulk/frontmatter/safe-fs 测试零 diff 全过 | ✅ |
| 受保护源文件零 diff | vault/vault-watcher/safe-fs/frontmatter/note-service/history-service/tag-governance-service/tag-service/search//bulk//siyuan//templates/daily-note/viewer-find/preview-text/OutlinePanel/ViewerFindBar/shortcuts.ts（注册表本体——仅 shortcut-table 增一条 def）/CHANGELOG/README/electron.vite.config 全数零 diff（git diff --stat 核实空） | ✅ |

---

## 8. 手工验证实录

### 8.1 主理人隔离手工验证实录（已并入 · 2026-12-20）

**环境**：rig `kb-verify-i50b2`，单一干净谱系终跑，%TEMP% 隔离 udd + 9 篇种子笔记 + prefs v1 文件（非空 pins/recent）。CDP 驱动，真实数据目录与思源实例零触碰。

**断言 tally（全绿 94）**：

| 脚本 | 结果 | 覆盖要点 |
|---|---|---|
| s1 prefs v2 迁移红线 | **9/9** | v1→v2 原地升级 / pins 严格保留 / recent 超集 / tagColors·queries 补齐 / 零 quarantine / 置顶呈现 |
| s2 C50 密度 | **8/8** | 默认 standard 零回归 / 三档即存即效 data-density / config 落盘与 sort 并存 / 待办视图外控件语义 |
| s3 C51 | **8/8** | 徽标未完成口径 / 完成组后置渲染 / 退出点重置 |
| s4 C44 | **8/8** | mod+j 浮层 / 占位文案逐字 / 连续捕获 HH:mm 行 / 收件箱幂等追加 / 落盘恰一篇 |
| s5 C45 | **7/7** | .wiki-link-unresolved span 渲染 / 别名六态口径保留字面 / 点击创建进编辑态 / 落盘 / 同名竞态降级 GUI 不可驱动记观察① / **C01 内链回归：span.wiki-link 渲染 + 点击导航** |
| s6 C46 | **8/8** | 八色板 / 设色清除 / Esc / 落盘 |
| s7 C47 | **7/7** | 搜索即记录置顶 / 下拉 / 清除按钮存在 / 点击重搜进入搜索模式 |
| s8 C48 | **7/7** | 命中行点击自动展开一次 / 「命中预览（2 段）」围栏排除 / 摘录 <mark> / 点击定位高亮 / ✕ 关闭 |
| s9 C43 | **15/15** | 确认框披露 / 引用清单 / 同步改写 ≥2 处 / 围栏保留 / 别名丢弃口径实测 / 结果面板 / 仅改标题路径丙引用原样 / 零引用直接保存 / 收尾复原无冲突——乐观锁 CONFLICT 防护实证 |
| s10 磁盘终审 | **17/17** | 变更集={甲,乙,plain}恰三篇丙零触碰 / 新增={收件箱,不存在标题} / 围栏与丙 body 原样 / 同步记录逐字节不变 / 回收站 0 / history⊆{乙,收件箱} / prefs 终态 v2+tagsColors 清+queries 含词 / config list 段 / .kbmeta 白名单 / 媒体零改动 |

**合计 94 断言 0 失败，无产品缺陷。**

**观察项 4 枚（均非缺陷）**：
- ① C45 同名竞态降级 GUI 不可驱动（创建后标题即解析——复检单测覆盖）。
- ② C47 UX 观察：历史项点击后重搜进入搜索模式但输入框不回填（设计口径「走 doSearch 既有路径」未承诺回填——留用户反馈评估）。
- ③ C44 收件箱快照噪音：每次碎片追加按既有 body 覆写语义产生合法快照（3 碎片→2 快照）——是否豁免属产品裁量留观察池。
- ④ BugFix 掩盖史：批次 3 假阳性通过根因（种子 md 链接同渲染 span）——已修复并回归验证（§3.e）。

**环境 artifact（非产品缺陷）**：rig 遮挡窗口后台定时器/rAF 节流（防抖 300ms 可推迟数十秒）——焦点模拟 + 轮询防线，真实前台无此问题。

**验证期脚本级修正 7 枚（均 rig 口径非产品）**：radio 组精确点击、徽标按钮误配最近分区笔记项、回收站按钮文案「查看回收站」、s7 顺序敏感断言（清除记录须在下拉在场面核对）、s9 收尾乐观锁旧基线冲突（改 fresh 重开路径）、s10 预期口径（丙零触碰/收件箱快照合法/prefs recent 超集语义）、s5 同名场景不可驱动改观察项。

**对照各提交「待手工验证」清单的覆盖声明**：T01 密度五项（s2 八断言 + 磁盘终审 config 落盘）✅；T02 待办五项（s3 八断言）✅；T03 文件夹四项（s10 零触碰终审 + 代码核实 shell/clipboard 主进程面；GUI reveal 选中高亮为 rig 不可驱动面——shell API 默认行为）✅；T04 颜色五项红线级（s1 迁移九断言 + s6 八断言 + 磁盘终审 prefs 终态）✅；T05 搜索历史五项（s7 七断言；重启记忆以 prefs 落盘链路代码核实 + s10 prefs 终态 queries 含词）✅；T06 点击创建六项（s5 七断言；暗色对比度走查留安装后抽查）✅；T07 命中预览五项（s8 七断言；watcher 命中消失收起以条件渲染代码核实）✅；T08 收集六项（s4 八断言 + s10 磁盘终审；并发冲突以 mtime 乐观锁代码核实 + rig 不可驱动面）✅；T09 MCP 四项（mcp-tools 8 例单测覆盖工具面；独立进程跑通留 rig 外抽查口径）✅；T10 重命名五项（s9 十五断言 + s10 磁盘终审十七断言；隔离思源「本地改动重推」以零代码触碰 + 指纹既有语义核实替代）✅；BugFix 复核五项（s5 C01 内链回归断言 + §3 QA 独立复核五项实证）✅。

---

## 9. Known Issues / 观察项分级清单

| 级别 | 项 | 说明与处置 |
|---|---|---|
| P3-1 | **url-sanitize.test 前缀不误放边界未钉死（本批 1 枚，测试覆盖微缺口）** | 测试文件未含 `kbnotes://x` / `kbunresolvedx://x` / `kbnote:x`（无 `//`）等「相似前缀不得误放」边界例——QA 镜像探针 21 例已核实语义正确（相似前缀回落 defaultUrlTransform 剥离为 ''，零误放），实现无缺陷。处置：登记在案；建议后续批次补 1-2 例边界断言（一行 it 成本），不阻塞不返工。 |
| P3-2 | **批次 3 假阳性掩盖史（掩盖性缺陷教训——本 BugFix 根因链）** | 批次 3 手工验证「span.wiki-link 可点击」通过系被种子笔记相对路径 md 链接经 a 组件分支②（resolveNoteHref 命中）渲染的**同款 span.wiki-link** 掩盖——`[[wiki 内链]]`（kbnote://）自 v0.10.0 起实际始终被 defaultUrlTransform 剥离为 href="" 不可导航。教训：**同类 DOM 形态多分支共用时，手工断言须区分分支来源**（如以 href 前缀或 data 属性区分 kbnote:// 与相对路径渲染路径）；潜伏缺陷跨多个批次未被自动化捕获（无 jsdom 基建 + 手工断言粒度不足），本批由主理人隔离手工验证钉死暴露并修复回归（§8 s5）。处置：已修复（d92f265）+ 回归验证；教训入观察池与知识沉淀（§10）。 |
| 观察项（既有，非本批引入） | siyuan-sync-engine「记录丢失重建→重建后本地有改动」并行抖动约 1/5 | 批次 1 起历批登记在案；本批 S3 施工期 T01/T03/T05/T08/T09 五提交说明登记出现，工程师各自单独重跑确认非回归（零源文件改动）；**QA 侧两轮全量 0 次触发**（siyuan-sync-engine 48/48 ×2），src/core/siyuan/ 本批零 diff。处置：沿用先例——全量遇该例失败单独重跑确认，绝不改 siyuan 源文件；继续留观察池。 |
| 观察项（主理人 §8 移交） | GUI 不可驱动观察 4 枚（①同名竞态降级 ②C47 输入框不回填 ③C44 收件箱快照噪音豁免裁量 ④掩盖史已修复）+ 环境 artifact + rig 脚本修正 7 枚 | 均非产品缺陷（§8.1 如实记录）；②③留用户反馈/产品裁量观察池。 |

**无 P0/P1/P2 级问题**：未发现源码缺陷（BugFix 修复经五项独立实证正确）、未发现测试断言缺陷、未发现红线违例、未发现回归。

---

## 10. 收尾清单核对（PRD §7 · 文档侧登记核对）

| §7 项 | 本批可核事实 | 文档侧待办（S5/主理人） |
|---|---|---|
| 7.1 交付完整性 | 11 提交中文 conventional 齐备 ✅；每迭代 typecheck + 全量绿（1091/1100/1104/1116/1130/1137/1151/1164/1172/1200/1230 声明与实算吻合，终态 1230/1230 实跑核实）✅；测试基线登记 1087→1230 增量逐数吻合（本报告 §1/§2，**本批零口径偏差**——batch1 移交纪律 §6-5「单文件例数 + 提交总增量分列附合计自校验」执行到位）✅；git 主线干净（工作树仅本报告）✅ | CHANGELOG v0.13.0 条目（Added 十特性 + **Changed 如实登记**——C43 确认框为既有保存流交互增量（OQ1 已批准）、C45 未解析样式为渲染契约有意增量、prefs v2 迁移为内部演进、C46/C47 prefs 字段新增对外可感知说明；**BugFix d92f265 建议入 Fixed**——C01 内链自 v0.10.0 失效修复属用户可感知行为修正，S5 评估）；安装包批次末统一 v0.13.0（S5）；roadmap 批次 2 裁定登记（主理人） |
| 7.2 验证 rig | 本批 rig = kb-verify-i50b2（主理人已完成验证，§8 并入） | release_plan「发布后事项」列 rig 清单终版供用户一键确认；清理时机 = 发布验证通过后经用户确认 |
| 7.3 观察池复评 | 本批新增观察项已在 §9 登记（P3-1 边界例缺口/P3-2 掩盖史教训/siyuan 既有抖动/GUI 观察 4 枚含 C44 快照噪音裁量项）；PRD §7.3 落选候选 19 项去向与既有观察池口径不变 | 复评机制 = 发布后 2–4 周试用观察期（主理人汇总）；C47 回填 UX 与 C44 快照豁免留用户反馈 |
| 7.4 知识沉淀 | 本报告 + PRD/设计/提交说明为沉淀载体；✅/⚠️ 两面素材齐备（✅ prefs 版本化迁移零丢失三保险/确定性冲突注入测试手法/组合复用官方消毒实现零依赖扩展/掩盖性缺陷独立复核实证链；⚠️ 批次 3 假阳性掩盖史——同类 DOM 形态多分支共用手控断言须区分分支来源、潜伏缺陷跨批次未被自动化捕获的基建缺口） | 主理人收尾 Cognee remember（项目库「个人项目与工具」批次 2 交付状态条目 + 经验库【Electron/桌面】【React/前端】【CSS/前端】打标条目，PRD §7.3 纪律——含 BugFix 掩盖史教训） |

---

## 11. 结论

**IS_PASS = true。**

- 全量 1230/1230（60 文件）实跑核实：typecheck 绿、基线 1087 零回归、增量 143 逐数吻合（82 新增 + 61 增量）；11 个提交总数与文件数链全部正确、逐文件分列声明零口径偏差；历批登记 siyuan 并行抖动 QA 两轮全量 0 次触发。
- **BugFix（d92f265）独立复核五项全部通过**：剥离根因 SSR/函数级/源码级三重实证成立（潜伏自 v0.10.0，非本批回归）；kbSafeUrlTransform 语义镜像探针 21/21（两协议大小写不敏感放行/相似前缀不误放/危险协议阻断/委托默认逐字节一致）；30 例断言质量有效（it.each 逐字节对照 + 链路断言 + 回归对照钉死根因）；接线面仅 ViewerEditor 一行（HistoryPanel 不经合成不接线核实成立）；批次 3 假阳性掩盖根因成立（分支②同款 span 掩盖）并登记 Known Issues。
- 六个新增测试文件公共 API 全覆盖、断言测真实行为（具体值/字节级对照/确定性注入/跨模块口径联动/固定时钟）、设计 §1.16 用例清单无遗漏；边界钉死到位（未闭合围栏/反引号/前缀超集/多 `|` 别名/乐观锁确定性注入/busy 锁挂起窗口/快照 readdir/UTF-16 摘录偏移/HH:mm 三边界/串行化收敛/未知版本四形态）。
- 红线全数通过：零新增依赖（package.json/lockfile diff 空）、config 仅 C50 list 段 density 零禁区键、prefs v2 迁移零丢失（OQ3 红线——迁移单测 + §8 s1 手工 9/9 双证）、受保护文件全数零 diff、Esc 层序终态四处同步（头注/closeTopLayer/overlayOpen 17 项/shortcuts.test 14 例）、IPC 5 频道三处注册一致、MCP 11 工具 + Token 扫描覆盖 rename_tag、思源语义零破坏（零代码触碰零新增属性）、界面文案 PRD 定稿逐字抽查 18 项全过、浮层零自建 Esc 监听、token 分区外零字面量。
- 9 处偏差逐条独立判定全部接受（四处重点复核项——T03 shell void 返回值、T07 Setext 近似、T08 单写携带首行、T09 import 路径修正——逐一核实成立）；无一处源码 bug。
- 已知问题 4 枚均 P3/观察级（url-sanitize 边界例微缺口 / 批次 3 掩盖史教训 / siyuan 既有抖动 / GUI 观察移交），无阻塞项。
- §8 主理人隔离手工验证实录已并入（rig kb-verify-i50b2：94 断言 0 失败 + 4 观察项 + 环境 artifact 与 7 枚脚本修正如实记录，无产品缺陷）。

**路由判定：Send To: NoOne（全部通过）**——可交主理人进入 S5 发布阶段（CHANGELOG v0.13.0 条目含 Changed 登记与 BugFix Fixed 评估、安装包、rig 清理与知识沉淀按 §10 清单执行）。

*本报告为 50 迭代计划批次 2（v0.13.0）S4 测试审查交付物；落盘 `deliverables/iteration-50/batch2/test_report.md`。*
