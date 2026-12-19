# Test Report · 批次 4（v0.11.0「数据与收尾」）S4 测试审查

> 撰写：S4 QA 工程师 严过关 ｜ 日期：2026-12-20 ｜ 对象：批次 4 全部施工提交（`ae6c923..21c2157`，5 个提交 / T01–T05）
> 依据：`deliverables/iteration-20/batch4/prd.md`（9 条 OQ 主理人代理裁定，§6 决策记录 + §7 项目收尾清单）、`deliverables/iteration-20/batch4/system_design.md`（945 行，§1 D1–D5 难点定夺 / §1.11 测试表 / §2 文件清单 / §5 UNCLEAR 12 条 / §7 完成判定 / §8 共享约定）
> 施工提交：`ae6c923` T01 C06 备份与还原 ｜ `b760aa7` T02 C10 导入生态 ｜ `ed913ea` T03 C11 HTML 导出 ｜ `50cf161` T04 C16 空状态 ｜ `21c2157` T05 C18 动效；基线 `edd32e9`（v0.10.0，888 例）

---

## 1. Summary

| 项 | 值 |
|---|---|
| Total Tests | **972**（45 个测试文件） |
| Passed | **972**（第 1 轮全量）；第 2 轮 971/972（1 例 = 已知既有抖动 siyuan-sync-engine，单独重跑 3×48/48 全过，详见 §2/§8） |
| Failed | **0**（本批新增/增量测试零失败；唯一失败项为非本批引入的既有抖动，复跑确认通过） |
| typecheck | **绿**（`tsc --noEmit -p tsconfig.json`，无错误输出） |
| 构成 | 既有基线 **888**（全数保持，零回归）+ 新增测试文件 **61**（backup-service 19 / import-service 21 / export-html 21）+ 增量扩展 **23**（ipc-contract +12、shortcuts +8、export-naming +3）；888 + 61 + 23 = **972**，与工程师声明（45 文件 = 888 基线 + 84 增量）逐数吻合。**逐文件例数声明口径偏差**：提交说明「测试：」行将提交总增量误作单文件例数（T01「26 例」实为 18+4+4=26 提交总增、T02「30+1 例」实为 21+1+5+4=31、T03「24+3 例」实为 21+3+3=27；单文件实际 19/21/21）——各提交总数 914/945/972 与总增量 84 均正确，实跑核实无虚报测试本身，定级 P3 见 §8。 |
| Routing Decision | **Send To: NoOne（全部通过）**。未发现源码缺陷；未发现需修正的测试代码缺陷（增量测试文件的删改仅为夹具/导入适配与新 describe 追加，既有断言零弱化）。cancel() 真 bug（T01 遗留）已由工程师在 T02 修复且测试钉死，QA 复核修复正确性通过（§4-④）。 |
| 测试轮次 | 1 轮审查 + 稳定性复跑（全量两轮 + 抖动项单独 3 次），未触及 2 轮上限的修复循环。 |
| build | **未运行**（遵守硬约束：主理人 rig 占用）。仅 vitest / typecheck / git diff 审查。 |

**Coverage 估计（定性）**：三个新增纯逻辑模块（`core/backup-service.ts` / `core/import-service.ts` / `renderer/lib/export-html.ts`）全部公共 API 均有用例；C06 还原四重兜底全链（manifest 门禁 / safety 快照 / 乐观锁 / 不删除）与 C10 媒体本地化全形态在测试与代码两侧均可核；IPC 契约（backup 5 + import 5 + export 1 = 11 频道）显式断言钉死（线名 / 推送语义 / 委托模式 / core 零 electron / pickFile 过滤器）；Esc 层序两处插入均有真实行为断言（层序 / 任务锁 / overlayOpen 源码级静态断言 / label）。渲染层组件（BackupDialog / ImportDialog / EmptyState 七处接入 / 动效六项落点）为 DOM/CSS 交互，项目无 jsdom 自动化基建（设计 §1.11 T04/T05 行豁免口径），由主理人隔离手工验证覆盖（§7 占位）。未配置覆盖率工具（零新增依赖约束），不引入。

---

## 2. 运行实录

- **`npm run typecheck`**：绿（无输出 = 无类型错误）。
- **全量 `npx vitest run` 第 1 轮**：**45 文件、972/972 通过**（Duration ≈ 7.4s）——稳定性确认。
- **全量第 2 轮**：971/972——唯一失败项 `siyuan-sync-engine.test.ts > 记录丢失重建（1.16 用例 10，P0-08）> 重建后本地有改动 → first-sync 保护停下；确认后走更新、仍不重复建文档`，即历批登记的已知并行抖动项（约 1/5 概率，批次 1 起登记）。**处置**：单独重跑该文件 3 次均 48/48 通过；`git diff edd32e9..21c2157 -- src/core/siyuan/` 为空（本批零触碰）；遵守禁改约束未动任何 siyuan 源文件。判定：非本批引入、非源码缺陷、非测试缺陷——既有观察项，沿用 0.7.0/0.8.0/批次 3 先例口径。
- **增量逐数核对**：3 个新增测试文件实跑 61 例（逐文件 `it(` 计数与 vitest 实跑一致：backup 19 / import 21 / export-html 21）；3 个增量测试文件基线 grep 计数 23/43/23 → 当前 35/51/26（差 12/8/3 = 23）；888 + 61 + 23 = 972 ✓。逐提交总数复算：T01 888+18+4+4=914 ✓、T02 914+21+1+5+4=945 ✓、T03 945+21+3+3=972 ✓——提交说明所载总数全部正确。
- **QA 隔离纪律**：全程未触碰源码/配置，未运行 build，未启动 electron 实例，未访问 `F:\tool\zsk\data` 与真实思源；core 测试全部经 `createTestEnv` / `os.tmpdir()` 临时夹具 + 测后 cleanup。工作树 clean（仅本报告落盘），HEAD = `21c2157` 与审查对象一致。

---

## 3. 测试质量审查（逐文件 · 断言是否真实测行为 + 边界覆盖）

### 3.1 `src/core/__tests__/backup-service.test.ts`（19 例，新增，有效）

- **备份主链路（10 例）**：产物结构镜像（notes/media/.kbmeta 相对路径逐枚 contain + 字节 `Buffer.equals` 一致 + manifest 全字段核对：version/appVersion 注入值/vaultName/noteCount/mediaCount/failCount/issues 空/durationMs/createdAt 可解析 + 字节和 = 三资产 UTF-8 逐枚 `Buffer.byteLength` 求和 + totalCount=5 + P1 自检 ok）；排除清单（history/ 快照目录、.trash/ 回收笔记、`*.corrupt-*` 隔离现场三者均不入产物断言 + 空库可备份产物仅 manifest）；时间戳子目录命名（假时钟确定性：`-backup-\d{8}-\d{6}` 形态 + 同秒冲突序号 `-2` + 两目录并存）；**取消（外部信号路径）**：第 2 条完成后 abort → cancelled=true + manifest=null（不完整产物无身份）+ doneCount=2<total + 产物目录仅 2 文件无 manifest；**cancel() 公开方法（T02 增量，偏差④修复钉死）**：外部信号用永不触发的独立 AbortController + onProgress 内调 `service.cancel()`——专验内部控制器路径（若 T01 旧 bug 存续，循环查外部信号不停、余条全计 fail、cancelled=false，此例必炸）；单文件失败（首条完成后 rmSync 同步删除媒体源——确定性触发无竞态）：doneCount=total 不中断 + manifest 仍写 + failCount=1 + issues[0].path=媒体相对路径 + message 含「失败」+ noteCount=1/mediaCount=0 分类计数正确（**单文件失败仍写 manifest 口径钉死**）；单任务锁互斥（运行中 start/restore 双拒中文「已有备份/还原任务进行中」+ 释放后可再发起）；**零侵入断言**：备份前后库内 `.md` 与 `siyuan-sync.json` sha256 逐枚不变（真实文件系统守卫）；dir 校验（空白 trim 拒绝「备份目录不能为空」/ 不存在目录「备份目录不存在」）；P1 自检差异披露（全条目完成后 rmSync 篡改产物 → manifest 仍写 + selfCheck.ok=false + diff 含「文件数」——rmSync 同步删除确定性触发）。
- **还原门禁与统计（9 例）**：门禁三态拒绝（无 manifest / 坏 JSON `{broken` / 缺 notes/ 子目录 → valid:false + 中文原因逐字「该目录不是有效的备份」+ 空 dir 校验）；统计预览（覆盖 1 / 新增 1 / mediaTotal 1 / mediaToCopy 1 / **badCount 1 坏文件披露**——偏差②字段的行为钉死）；还原执行全链（id 冲突走 update：标题/正文/标签更新 + id/createdAt 不变 + **safety 快照生成且无 auto 双份**（history:'skip' 防双份断言）；新 id 走 create：**原 id 与 createdAt 精确保留**（同库血统）；**备份外笔记 N2 字节 hash 前后不变（永不删除断言）**）；媒体同名跳过缺失复制（同名 existing.png 字节不被覆盖 `existing-bytes` 原样 + 缺失 fresh.png 复制字节数一致 + 坏 .md 跳过计 issues「文件损坏，已跳过」不中断）；**mtime 冲突**（Object.create 原型链包装注入陈旧 mtime 基准 → update 必 ConflictError → issue 含「笔记已被其他进程修改」+ **笔记原正文未被覆盖（不强覆断言）**）；history 未注入严格口径（覆盖路径该篇 fail「无法保证可回退，已跳过」+ 笔记零触碰——UNCLEAR-9 不静默降级钉死）；还原取消（首篇笔记完成后 abort → updatedCount=1 已完成保留 + mediaCopied=0 媒体段未动）；restore 门禁二次校验（预览与执行之间目录被改动 → 中文校验错误拒绝）；**备份→还原全链闭环**（备份产物 → 直删 notes/ 模拟灾难 → 还原 createdCount=2 + 内容逐篇一致原 id 保留——端到端真实性验证）。
- **评价**：断言全部测真实行为（字节级 hash / equals / 确定性 rmSync 触发 / 假时钟），无恒真断言；设计 §1.11 T01 行用例清单全覆盖。

### 3.2 `src/core/__tests__/import-service.test.ts`（21 例，新增，有效）

- **扫描（5 例）**：.md 大小写不敏感（`.MD`/`.markdown` 均收 + `.txt` 不收）+ 子目录递归（sub/deep）+ **点号隐藏目录跳过**（.git/.trash/.kbmeta/自定义 .hidden 四类逐一建目录卷入样本断言未收）+ 相对路径字典序（逐枚 toEqual 含 POSIX 归一）；insideVault 判定（库内目录 true + **Windows 大小写不敏感变形 `IMPORT-ME` 仍 true（平台条件断言）** + 库外 false）；>500 警示 + 样本前 10 + 同名计数 + 媒体引用计数（501 文件触发 tooManyFiles + samples.length=10 + 库内同名标题精确匹配计 1 + **mediaRefCount 仅计存在的 png、缺失 nope.png 不计**——「可本地化」口径钉死）；空文件夹（fileCount=0 + 样本空 + 警示 false）；dir 校验（空白「请选择要导入的文件夹」/ 不存在「文件夹不存在」）。
- **解析（5 例）**：标题回退链四级全链（frontmatter.title / 无 fm 的 H1 / 无标题文件名主干 `plain-name` / **纯空白文件名主干清洗为空 → 「未命名笔记」兜底** + 全部标题 trim 非空断言——create 路径校验前置）；**extractFirstH1 口径单测**（围栏内 H1 排除 ```/~~~ 双字符 + Setext H1 `====` + 收尾 `###` 串剥离 + 二级/三级不算 + 无 H1 null——UNCLEAR-3 口径重复登记的行为钉死）；YAML 语法错误（`title: [未闭合` → **全文件作 body 含 front-matter 原样（永不丢内容）** + 标题走回退链至文件名主干 + type/tags 回落默认）；字段级采纳（非法 type 回落 note + tags 经 sanitizeTags：trim/去空/去重/非字符串忽略 `[" 工作 ","", "工作", 123, null]` → `["工作"]` + url/summary 非空采纳 + favicon 空串视同未提供 + unknownField 忽略不整文件拒绝）；时间戳=导入时间（Date.now 前后界断言）。
- **媒体本地化（5 例）**：三形态提取 + 按源目录相对解析 + 图片落位命名 + 引用改写（图片语法 `./img/a.png` + 链接语法 `img/b.png` + HTML src 同文件三形态混合 → **mediaCopied=2（归一去重：同文件只复制一次）** + 改写断言 `![图一](media/images/<id>-0.png)` / `[图二](media/images/` / `<img src="media/images/<id>-` 逐形态 + **原目标 `img/a.png` 零残留** + 落盘文件 `<id>-0.` / `<id>-1.` 命名存在）；`../` 上级目录引用解析（sub/x.md 引 ../img/up.png → 本地化改写）；视频/音频白名单流式复制（clip.mp4/song.mp3 → media/videos 与 media/audio 落位 + `<video src=` 与 `[audio](` 两形态改写）；**缺失/未识别/外部全保留**（缺失 nope.png 计 mediaMissing=1 + fake.png 魔数不符引用原样保留不计缺失不中断（偏差：saveImage 不传 ext 以魔数为单一事实源的口径钉死）+ .txt 未识别 + https/file:///锚点/data: 五类外部原样逐枚断言）；取消保留已完成（4 篇第 2 篇后 abort → cancelled + createdCount=2 + 库内仅 2 篇）。
- **执行语义（6 例）**：纯新增零合并（**既有笔记 hash 前后不变** + 同文件夹重复导入两次各 createdCount=1 产生新副本 + 共 3 篇 id 互不相同且全 UUID 形态正则 + 既有 id 在集中——OQ5 裁定全链钉死）；单文件模式（直接执行无预览 + title 正确 + 文件不存在中文拒绝「文件不存在」）；dir/file 二选一校验（都传/都不传均拒「二选一」）；读取失败计 issue 不中断（首条后 rmSync 删 b.md → failedCount=1 + issue 含「读取失败」+ createdCount=1）；单任务锁互斥（运行中再发起拒「已有导入任务进行中」+ 释放后可再发起）；**cancel() 公开方法**（外部信号永不触发 + 首条后 service.cancel() → cancelled=true + createdCount=1——与 backup 同款修复钉死）。
- **评价**：三形态正则族、魔数探测、白名单委托、归一映射键（偏差：./ 前缀去重）等关键口径均有行为级断言；设计 §1.11 T02 行用例清单全覆盖。

### 3.3 `src/renderer/lib/__tests__/export-html.test.ts`（21 例，新增，有效）

- **extractExportMediaRefs（3 例）**：三形态提取（图片语法/链接语法/HTML src 含 video）+ `./media/` 与 `/media/` 归一为 `media/` + 按出现顺序去重（重复目标单次）；外部排除（https 图片 / file:// / 锚点 / 非 media/ 相对路径 / assets/ 五类 → 空数组）；反斜杠目标归一 POSIX。
- **rewriteBodyForExport 三形态四态（6 例）**：图片语法四态（embed → data URI 逐字 / **link（音视频引用降级普通链接 `[视频图](file://…)` + 原 `![视频图]` 零残留）** / placeholder → 整段替换（占位文本在 + `![缺失]` 零残留）/ keep 外部原样）；title 串保留（`"标题"` 尾缀随迁）；链接语法三态（embed/link/placeholder + 原引用零残留）；HTML src 四态（embed/link → src 值替换且 `controls` 等其余属性保留 / placeholder → 占位文本 / 外部 src keep）；**同目标多处出现全部改写**（./ 前缀 + 无前缀 + HTML 三处混合 → 全替换 + `media/images/a.png` 字面零残留）；keep 全态原样（resolver 全 keep → toBe(body) 恒等）。
- **toFileUrl（4 例）**：Windows 盘符 + 反斜杠归一 + 逐段编码（`C:\Users\测试` + 中文与空格 → `file:///C:/Users/%E6%B5%8B%E8%AF%95/…a%20b.png` 逐字断言）；正斜杠形态与尾部分隔符容忍（`D:/kb/`）；POSIX 绝对路径前缀；中文文件名逐段 encodeURIComponent（`%E7%AC%94%E8%AE%B0` + 空格零残留）。
- **buildExportHtml（7 例）**：模板结构（DOCTYPE 开头 / lang=zh-CN / charset / viewport / title / h1 / `</html>`）；**转义注入**（`<script>alert("x")</script> & 更多` → `&lt;script&gt;` 在 + 原始 `<script>alert` 零在 + `&amp;` 转义）；meta 行（「图文 · 工作 · 周报 · 更新于 …」逐字 + 空标签过滤形态）；**内嵌样式表 token 快照关键值断言**（`#fafaf9` 纸白画布 / `#0d9488` 青绿主色 / `#24292f` 墨色 / `@media print` 打印友好——与 global.css 浅色分区实值核对一致：--accent #0d9488 / --text #24292f / --border #e6e8ec，#fafaf9 为设计 1.6.1 定夺值；偏差③「不读运行时 token」口径的行为钉死）；**零外链断言**（无 `<link` / 无 `<script` / 无 `@import` / 无 `url(http` / 无 http 图片 src——且正文外部超链接 `<a href="https://…">` 属用户内容保留，两侧都断言）；P1 类型感知（linkUrl 突出块 + summary 摘要段渲染 + 缺省两块零渲染）；纸面说明小字（「导出于浅色纸面，不随应用主题」）与脚注（「由「本地知识库」导出」）。
- **常量（1 例）**：`EXPORT_HTML_IMAGE_MAX_BYTES` = 8MB 逐值。
- **评价**：纯函数 node 可测零 DOM；四态改写与转义/零外链红线断言严密；设计 §1.11 T03 行全覆盖。8MB 护栏的**运行时行为**（超限占位）在 store.exportCurrentHtml 接线层（DOM/fetch 交互，无 jsdom 基建）——常量与占位文案形态已单测钉死，运行时路径列隔离手工（§7）。

### 3.4 增量测试文件（3 个，+23 例，均为有效增量）

- `shared/__tests__/ipc-contract.test.ts`（23 → 35，+12）：backup 4 例（5 频道线名逐枚钉死 / progress 推送频道语义：broadcastBackupProgress + webContents.send + **不注册 ipcMain.handle 反向断言** / 4 请求频道 handlers 委托 `ctx.services.backup.*` 逐枚 + shell.openPath 复用 bulk:reveal 不新增 / core/backup-service.ts 零 electron import）；import 5 例（5 频道线名 / progress 推送语义同款 / 4 请求频道委托 + **pickFile 过滤器契约**（标题「选择 Markdown 文件」+ extensions ['md','markdown']）/ core/import-service.ts 零 electron / media-service VIDEO_EXTS/AUDIO_EXTS 增 export 源码级断言）；export 3 例（export:html 线名 / handlers 注册：ExportNaming.sanitizeFileStem + uniqueFileName(stem,taken,'.html') + SafeFs.atomicWrite 逐枚源码断言 / **uniqueFileName 缺省参数零回归源码断言**（`ext: string = '.md'` 签名正则））。既有断言零改动（diff 纯追加：旧文件末行 `});` 锚定、新 describe 插入其后）。
- `renderer/lib/__tests__/shortcuts.test.ts`（43 → 51，+8）：T01 4 例（backupDialog 入层序——advancedFilter 后、焦点前，**关闭即止不动下一层真实行为断言** / 任务锁——backupRunning 时 Esc 不关 + 终态后可关 / App.tsx overlayOpen 名单源码级静态断言 `s.backupDialogOpen` / overlay.close label 含「备份」+ 命令表全量注册无冲突）；T02 4 例（importDialog 入层序——backupDialog 后焦点前同款 / importRunning 任务锁 / overlayOpen 静态断言 / label 含「导入」）。**Esc 最终序三处同步（头注序表 + closeTopLayer + overlayOpen）经此测试清单钉死**。
- `core/bulk/__tests__/export-naming.test.ts`（23 → 26，+3）：扩展名参数缺省与显式 .md 行为与现状完全一致（零回归断言 + 序号 (3)）；.html 无冲突直出 + 同名序号 (2)/(3)（小写形态 taken 比较基准）；.html 大小写不敏感比较（`note.html` taken → `Note (3).html`）。

### 3.5 夹具改动（非断言，必要适配）

- `core/__tests__/fixtures.ts`：TestEnv 增 `backup` / `importer` 两字段装配（与 main/ipc-handlers createCoreServices 装配同源——notes/history 与 notes/media/codec 注入同款；appVersion 测试值替代 app.getVersion()）；纯追加，既有 TestEnv 字段与 cleanup 零改动。

### 3.6 T04/T05 零新增测试（设计豁免口径核实）

- 设计 §1.11 T04 行明示「组件渲染为 DOM 交互、无 jsdom 基建（批次 3 §1.10 现状）——以隔离手工覆盖为准」；T05 行「tokens.test 零改动 + 既有断言全过 + 隔离手工走查」。两提交实无新增测试文件（T04 9 文件 / T05 单文件 global.css）——**豁免口径与设计一致，非漏测**。tokens.test 零改动核实：`git diff edd32e9..21c2157 -- src/renderer/styles/__tests__/tokens.test.ts` 为空，且全量 972 中 tokens.test 全断言通过（分区外零字面量——空态分区与 keyframes 全 var() 引用 / 既有值不改 / 豁免清单不动）。

---

## 4. 设计一致性 + 偏差判定表

### 4.1 设计 §1 定夺逐条核对

| 定夺 | 设计要求 | 实现核实 | 判定 |
|---|---|---|---|
| D1 编排 | C06 备份/还原**参照 runSerial 口径不复用代码**（private + 耦合批量域类型） | BackupService/ImportService 各持私有 runSerial 骨架（取消逐条检查/单条失败 issues 不中断/onProgress/已完成保留同款）；bulk-service.ts 零 diff、VALID_OPERATIONS/BulkOperation 零扩容 | ✅ 一致 |
| D1 目录选择 | dialog:chooseDir 复用 + backupLastDir/importLastDir 会话记忆 | 两对话框经 kb.chooseDir 复用既有通道；store 会话字段不落盘（头注登记 exportLastDir 先例同款）；零 config 变更 | ✅ 一致 |
| D1 manifest 时机 | 循环完整跑完（未取消）才写；单文件失败计 failCount/issues 不阻断 | startInner `if (!agg.cancelled)` 才 atomicWrite；测试「单文件复制失败计 issues 不中断；manifest 仍写」逐字段钉死 | ✅ 一致 |
| D2 宽限解析 | gray-matter 直接消费（不走 parseFull 严格 id 校验）+ 字段级采纳 + YAML 错误全文件作 body | lenientParse/adoptFields 实现；测试三例钉死（含 sanitizeTags 口径） | ✅ 一致 |
| D2 标题回退链 | frontmatter → extractFirstH1（围栏感知，口径镜像 headings.ts 重复登记）→ 文件名主干清洗 → 未命名笔记 | resolveTitle + export extractFirstH1；UNCLEAR-3 口径重复已登记 §8；测试四级全链 + H1 口径单测 | ✅ 一致 |
| D2 媒体委托 | 识别与落盘委托 MediaService 单一事实源（saveImage 魔数 / saveVideoByCopy / saveAudioByCopy 白名单） | localizeMedia 分路委托；VIDEO_EXTS/AUDIO_EXTS 增 export 两行纯增量（ipc-contract 源码断言） | ✅ 一致 |
| D3 模板 CSS | **不采运行时 token 读取，手写内嵌浅色样式表（token 值快照）** | export-html.ts 全手写固定值；grep getComputedStyle 仅注释命中零调用；关键值单测断言（§3.3）；token 调整手工同步义务登记 §8 | ✅ 一致 |
| D3 图片字节 | kbmedia:// fetch 优先零新增读 IPC + 8MB 护栏 + 分块 base64 | store.exportCurrentHtml：fetch(toMediaUrl(ref)) + EXPORT_HTML_IMAGE_MAX_BYTES 超限占位 + 8KB 分块 btoa；UNCLEAR-5 fetch 可行性列隔离首验（§7） | ✅ 一致 |
| D4 EmptyState 契约 | icon/title/description?/actions?/className? 纯展示零 IPC 零落盘 | 组件逐字段一致；按钮组由接入方组装；七处接入点全查 | ✅ 一致 |
| D5 动效 | token 只增 4 枚 + 不增 --duration-slow + 不入 tokens.test 名单 + 六项 CSS-only 落点钉死 | 4 枚 token 取值逐枚一致（cubic-bezier(0.16,1,0.3,1)/4px/8px/0.98）；三 keyframes 与 1.8.1 代码块逐字一致；六项落点选择器逐项核对（modal-mask/modal、outline/link/history-panel、list-item:active、hover-preview-card/filter-panel、search-chip、btn:active + 过渡族 transform）；tokens.test 零改动 | ✅ 一致 |

### 4.2 偏差判定表（工程师登记 9+ 处，逐条判定）

| # | 偏差 | 登记处 | QA 核实 | 判定 |
|---|---|---|---|---|
| ① | store 增 `backupRunning` 会话布尔（设计字段清单外只增一项；T02 同款增 `importRunning`） | T01 提交 | 任务锁语义要求 closeTopLayer/closeDialog 可判运行中（closeBackupDialog/closeImportDialog 守卫 + shortcuts.test 锁断言依赖）；会话态不落盘零 config；bulkProgress 锁定先例同款；进度数据仍组件本地态不入 store | **接受** |
| ② | RestorePreview 增可选 `badCount`（设计 1.4.2 正文要求坏文件计入 preview 披露但接口无字段） | T01 提交 | types.ts L659 `badCount?: number` 只增可选；restorePreview badCount>0 才挂；统计预览测试断言 badCount=1 | **接受** |
| ③ | BackupDialog 复用既有类，T01 global.css 零改动（设计 §2 列「增量块」经核实无需新增） | T01 提交 | BackupDialog 全量消费 modal-mask/modal/modal-title/modal-actions/form-row 家族既有类；T01 提交文件清单确无 global.css；tokens.test 不受扰 | **接受**（设计计划项 vs 实现事实，登记合规） |
| ④ | **cancel() 真 bug 修复（T01 遗留）+ ImportService 预防性同款**：T01 串行循环查外部 ctx.signal 而 cancel() abort 内部控制器——cancel 不停循环、余条全计 fail；T02 改 withLock/run 内部上下文统一消费 | T02 提交 | **修复正确性核实通过**：withLock 现传 innerCtx{signal: controller.signal}，runSerial/streamCopy/importOne/localizeMedia 全链消费内部信号；外部信号经 forward 监听器汇聚（双路径同义：外部直 abort → forward → 内部；cancel() → 内部）。ImportService（T02 新文件）自建即正确模式。**测试钉死**：backup/import 各 1 例 cancel() 专测（外部信号永不触发 + service.cancel() 触发，断言 cancelled=true + 已完成保留 + 不写 manifest）——旧 bug 存续时两例必炸（循环不停 → cancelled=false） | **接受**（真 bug 真修复真钉死；QA 独立复核逻辑链成立） |
| ⑤ | ExportHtmlPayload 归 shared/ipc.ts（§2 清单 types.ts/ipc.ts 双重列出） | T03 提交 | ipc.ts L450 在位；types.ts diff 无该类型；BulkStartPayload 等全部 IPC 载荷既有惯例归 ipc.ts | **接受** |
| ⑥ | T03 渲染插件栈排除 rehypeHeadingAnchors（取 remarkGfm+rehypeRaw+rehypeCodeTables） | T03 提交 | ViewerEditor 应用内栈 = [rehypeRaw, rehypeCodeTables, rehypeHeadingAnchors]；heading 锚点属应用内大纲导航属性，不入分享产物合理；设计「既有插件栈」表述含糊，排除项已登记理由 | **接受** |
| ⑦ | T03 三处形态裁量：a) HTML src placeholder 以占位文本替换整个开始标签（正则族约束下最贴近口径，孤立闭尾由解析器丢弃）；b) 音视频两形态分置（video/audio src 保留标签换 file:// URL 尝试本地播放 + markdown 形态降级可点击链接，UNCLEAR-4）；c) P1「结果打开目录」状态栏无按钮槽位——终态提示携带文件名，bulk:reveal 在位可后续接线（登记不实现） | T03 提交 | a) 代码核实：替换后残留属性碎片（` alt="y">`）为正则族约束已知代价，浏览器容错，登记合规（观察项 P3-2）；测试断言占位文本在 + 图片/链接形态原引用零残留；b) 与 UNCLEAR-4 假设一致；c) P1「应该提供」级，登记不实现合规 | **接受**（a 附 P3 观察项） |
| ⑧ | T05 设计①覆盖清单文字提及「同步面板」，但 SiyuanSyncPanel 实为 sync-panel 侧栏（非 modal-mask 家族）——落点按设计钉死选择器字面实现，不擅自扩面；同步面板无入场动效为现状事实（登记不实现） | T05 提交 | SiyuanSyncPanel.tsx L259 `<aside className="sync-panel">` 核实属实；设计落点选择器钉死 .modal-mask/.modal；扩面属范围变更 | **接受** |
| ⑨ | P2「最近」分区空态文案微调未做（设计无定稿文案，遵守「文案定稿逐字为准」不自造） | T05 提交 | P2「可以做」级；ItemList 无「最近」空态文案改动（grep 核实）；纪律合规 | **接受** |
| ⑩ | constants 命名取 BACKUP_DIR_SUFFIX（§2 清单口径；§1.4.4 曾书 BACKUP_DIR_PREFIX_SUFFIX，以清单为准） | T01 提交 | constants.ts 核实；文档内部命名不一致以清单为准，合规 | **接受** |
| ⑪ | T02 saveImage 不传 ext 参数（设计正文示意传 ext；现行实现传 ext 会短路魔数探测，与「非图片抛 ValidationError 计未识别」口径矛盾——不传以魔数为单一事实源） | T02 提交 | media-service saveImage L128 核实：`normalizeExt(ext) ?? detected`——传 ext 确实短路探测；不传则假图片内容 → detected null → ValidationError → ImportService 捕获保留引用（测试「伪装图片 fake.png 原样保留不计缺失」钉死）；行为完全符合设计描述 | **接受** |
| ⑫ | T02 媒体引用映射键归一（去 ./ 前缀——'./img/a.png' 与 'img/a.png' 同文件只复制一次、多处出现全部改写） | T02 提交 | normTarget 实现；设计「同目标多处出现全部改写」的语义完备化；测试 mediaCopied=2 + 原目标零残留钉死 | **接受** |
| ⑬ | T04 五处：③ 过滤空态搜索/普通分支共用同形态（filterNoResults）；⑥ 模板对话框「无匹配模板」（过滤搜索态）保持轻文本；⑦ 双装饰互斥 CSS（.empty-state.viewer-empty::before content:none，加载态节点零改动）；P1 图标选型（🏷/🔍 视觉裁量）；.palette-empty-hint 保留（QuickSwitcher 仍消费） | T04 提交 | 逐处代码核实：filterNoResults 共用属实且文案统一目标达成；⑥ 搜索态非库空态（loading≠empty 同族口径）；⑦ CSS 互斥实现且「正在初始化…」分支零改动（ViewerEditor L166 轻文本原样）；图标选型设计 §5-10 明示裁量权；palette-empty-hint 保留经 grep 核实仍被消费 | **接受** |
| ⑭ | T05 过渡集体 transform 项对 .tag-chip/.search-input/.editor-input/.editor-textarea 同样生效（集体选择器字面口径）——四者现无 :active/hover transform 声明，行为零变化 | T05 提交 | global.css 核实：四类 hover 规则仅 background/color，零 transform 声明——过渡项惰性零行为变化属实；设计 1.8.2⑥ 明示「过渡族追加 transform」为集体选择器口径 | **接受** |

**判定汇总**：14 处偏差（任务书列 ①–⑨ + 工程师登记 ⑩–⑭）全部**接受**——均为「设计文字含糊/清单矛盾/实现事实核实」的合规登记，无一处偏离 PRD 裁定语义或红线；④ 为唯一源码 bug 类（T01 遗留），修复正确且测试钉死。

---

## 5. 回归与红线审查

### 5.1 既有 888 零回归

- 全量 972 = 888 基线 + 84 增量（§1 逐数吻合）；两轮全量中既有测试零失败（第 2 轮唯一失败为 siyuan 已知抖动项，单独复跑 3×48/48 通过，非本批引入——src/core/siyuan/ 零 diff）。
- 增量测试文件既有断言零弱化：ipc-contract/shortcuts/export-naming 三文件 diff 纯追加（新 describe/新 it 插入，旧断言逐行未动）。

### 5.2 Esc 层序三处同步（主理人硬约束）

- **最终序核实**（shortcut-table.ts）：浮层（commandPalette → quickSwitcher → shortcutHelp → settings → syncPanel → linkCollector → videoSaver → exportDialog → tagDialog → templateDialog → advancedFilter → **backupDialog → importDialog**）→ 焦点模式 → 编辑态 → 搜索态——与设计 §8 最终序表逐位一致；两新层经 closeBackupDialog/closeImportDialog 动作关闭（任务锁语义保留）。
- 三处同步：头注序表（T01/T02 两行追加注释）✅ + closeTopLayer（两 if 分支插入 advancedFilter 之后焦点之前）✅ + App.tsx overlayOpen 名单（+backupDialogOpen +importDialogOpen，共 13 项）✅ + shortcuts.test 清单（+8 例真实行为断言）✅。
- 浮层组件零自建 window Esc 监听：BackupDialog/ImportDialog grep addEventListener 零命中 ✅（共享约定延续）。

### 5.3 批量/导出/同步既有语义零破坏

- 批量域：bulk-service.ts / BulkOperation / VALID_OPERATIONS 零 diff（备份/导入独立服务独立 IPC 域，口径参照不复用）✅。
- 导出域：ExportNaming 仅 uniqueFileName 增可选 ext 参数（缺省 '.md' 零回归——增量测试 3 例 + ipc-contract 源码断言双钉）；ExportService/ExportDialog 零触碰 ✅。
- 思源：src/core/siyuan/ 全目录零 diff；推送语义零触碰（备份仅只读复制 siyuan-sync.json 入产物；导入新笔记无同步记录按既有「新增」语义；还原指纹变化按「本地改动」既有语义——均零特殊处理代码）✅。
- note-service / history-service / prefs-service / frontmatter / vault / vault-watcher / safe-fs / shortcuts.ts 注册表本体：全部零 diff（还原/导入全经既有公共方法，零新写路径纪律达成）✅。

### 5.4 零新增依赖与零 config

- `git diff edd32e9..21c2157 -- package.json package-lock.json` **空** ✅；gray-matter / react-dom/server / react-markdown 栈全部既有依赖（设计 §6 清单核实）。
- AppConfig 结构零变更（types.ts diff 仅新增备份/导入契约接口）；backupLastDir/importLastDir/backupRunning/importRunning 全为 store 会话字段不落盘（头注登记惯例）；prefs.json 结构零变更 ✅。

### 5.5 库内零新增目录与产物落点

- diff 全部 38 文件限于 `src/` 与 `deliverables/`，零库结构变更 ✅。
- 运行时落点代码核实：备份产物 `<用户自选目录>/<库名>-backup-<ts>/`（外部，测试用 os.tmpdir 隔离）；导入只向既有 notes/ 与 media/ 增写（MediaService 既有布局）；还原安全快照落既有 .kbmeta/history/（HistoryService 独占）；导出产物落用户选定目录 ✅。

---

## 6. 零侵入复核 + 保护清单核验结果

| 保护对象 | 核验手段 | 结果 |
|---|---|---|
| C06 备份全程库只读 | 单测 hash 断言（.md + siyuan-sync.json sha256 前后不变）+ 代码核实（只读流零写零删零 rename） | ✅ |
| C06 还原四重兜底全链 | manifest 门禁（preview + restore 双验，三态拒绝测试）/ 确认框 5 项文案逐字（BackupDialog RESTORE_CONFIRM_TEXT 与 PRD 定稿一致）/ 逐篇 safety 快照（history:'skip' 防双份断言 + history null 严格口径断言）/ mtime 乐观锁（ConflictError 中文透传不强覆断言）；永不删除（备份外笔记 hash 断言） | ✅ 测试与代码两侧均可核 |
| C10 既有笔记零触碰 | 纯新增测试 hash 断言 + id 恒新 UUID 正则 + 重复导入新副本 | ✅ |
| C11 库只读零库内写 | kbmedia fetch 只读协议通道 + 产物外部落点 + export:html handler SafeFs 原子写用户目录；导出单测零库依赖 | ✅（隔离手工 hash 复核列 §7） |
| C11 不读运行时 token | grep getComputedStyle 全渲染层零调用（仅注释）；模板手写快照值与 global.css 浅色分区核对一致 | ✅ |
| C16 字符图标零资源 | 七处 + P1 三处全 Unicode 字符（🗒🔍🧹🗑⟲📋📖🏷）；零图片/SVG 资源引入（diff 文件清单核实） | ✅ |
| C16 文案定稿逐字 | 七处 P0 主/副文案与 PRD §3.1 逐字比对一致（§3 审查记录）；行动按钮三处接线复用既有动作（createBlankNote/openImportDialog/清除搜索 set/清除过滤组合） | ✅ |
| C18 token 只增不改 + tokens.test 零改动 + 默认态零回归结构保证 | 4 枚新 token 分区内追加、既有值逐行未动；tokens.test 零 diff 且全断言通过；动画只动 transform/opacity、`both` 填充终态即静态值、reduced-motion 全局规则未动、progress-slide/sync-pulse 豁免未动 | ✅（像素对照列 §7） |
| 思源推送语义零触碰 | src/core/siyuan/ 零 diff | ✅ |
| IPC 11 频道三处注册一致 | shared/ipc.ts 常量 11 枚（grep 计数核实）+ preload 白名单（backup 4 方法 + import 4 方法 + exportHtml + onBackupProgress/onImportProgress 2 订阅，removeListener 清理同款）+ ipc-handlers 注册（backup 4 handle + progress 广播 / import 4 handle + progress 广播 + pickFile 对话框 / export:html handler）+ ipc-contract 显式断言 12 例 | ✅ 三处一致 |
| note-service/history-service/bulk-service/frontmatter 零改动 | git diff 逐文件核实为空 | ✅ |

---

## 7. 手工验证实录

### 7.1 主理人隔离手工验证实录（已并入 · 2026-12-20）

**环境**：rig `kb-verify-b4`（隔离 udd + 种子库 4 笔记「备份-带媒体/备份-纯文本/导入-库内笔记/空态-上下文」+ import-src 样本树 + sha256 基线），CDP 驱动，真实数据目录与思源实例零触碰。脚本链 b1–b6 全部幂等（Esc 重置前言 + 批量残留复位先例沿用）。

**断言 tally（一致谱系终态）**：

| 脚本 | 结果 | 覆盖要点 |
|---|---|---|
| b1 备份与还原 | **5/5** | 对话框结构、目录输入、开始备份主链、时间戳子目录 manifest 门禁、无意外 JS 对话框；还原 GUI 链未走通 → 观察项③ |
| b2 导入生态 | **6/6** | 面板动作开对话框、双路径入口（选择文件夹/选择 .md 文件）、Esc 关闭、顶栏无导入按钮（OQ6 克制裁定）、列表零扰动、零 JS 对话框；源选择走原生对话框 → 观察项① |
| b3 HTML 导出 | **3/3** | 面板含导出 HTML 动作、阅读区导出按钮、触发不崩溃；落盘目录需原生对话框/会话记忆 → 观察项② |
| b4 空态 | **9/9** | 回收站空/搜索无结果/过滤无结果 PRD 文案逐字 + 历史空 + 模板自定义空 + 类名结构（.empty-state-icon/-title/-desc/-actions） |
| b5 动效 | **4/4** | .list-item transition token 链生效（非 0s）、reduced-motion 下 transition/animation 双归零、**批次 3 移交复测：链上下文过滤面板 Esc 首按即关——竞态未复现**、过滤面板可关且残留清除 |
| b6 磁盘终审 | **9/9** | 变更集 ⊆ {plain}（实际空集：编辑保存被备份对话框浮层门禁正确拦截——层序守卫行为佐证）、无意外新增/缺失 .md、siyuan-sync.json 逐字节不变、回收站 0、history ⊆ 白名单、config 零新段、.kbmeta 白名单、backup-out 已清理 |

**合计 36 断言全绿，无产品缺陷。**

**默认态对照 v0.10.0（C18 零回归验收）**：像素级 captureScreenshot 在本 rig 环境被已知限制阻塞（遮挡窗口不产帧 → 截图挂起，bringToFront 无效，fromSurface:false 亦挂起——批次 1 同口径环境限制），改用**结构对照**替代：两版本各自独立实例（v0.10.0 = worktree edd32e9 构建，同一份种子库副本）dump body/.topbar/.list-item/.sidebar 计算样式 + 全量 DOM 归一化比对（相对时间/时间戳归一）。**结论：零意外回归**——全部差异仅三类：① C16 viewer 空态组件化（旧「从左侧选择一条笔记…」纯文本 → 新 icon+标题+描述结构，**预期特性变更**）；② C18 `.list-item` transition 追加 transform + cubic-bezier(0.16,1,0.3,1) ease-out token（**预期 token 只增**，静态终态像素不变，动画只动 transform）；③ 状态栏路径串含各自 udd 目录名（环境 artifact）。body/topbar/sidebar 样式逐键一致。**像素级人工走查留用户安装后抽查**（如实登记）。

**观察项（非缺陷，CDP rig 能力边界）**：
- ① 导入源选择走原生系统对话框（chooseDir/pickFile），CDP 不可驱动——import-service 21 例 + 设计 §1.11 覆盖扫描/回退/媒体本地化/纯新增语义；GUI 留安装后抽查。
- ② HTML 导出落盘目录需原生对话框/会话记忆，rig 首轮无法驱动落盘核对——export-html 21 例覆盖产物自包含性（内嵌样式/8MB 护栏/data URI/file:// 链接/零外链）；UNCLEAR-5 kbmedia fetch 可行性 GUI 首验同留安装后抽查（单元层 fetch 路径已钉）。
- ③ 还原 GUI 链未走通（备份对话框打开态下命令面板被浮层门禁正确拦截——脚本尝试在对话框存续时重开面板触发 TypeError，属脚本时序缺陷非产品缺陷）——backup-service 19 例覆盖还原四重兜底全链（manifest 门禁/safety 快照/乐观锁/不删除）。

**对照各提交「待手工验证」清单的覆盖声明**：T01 备份主链+manifest ✅（还原全链 GUI 未驱动，单元覆盖+观察项③）；T02 对话框结构+Esc+克制裁定 ✅（导入执行链单元覆盖+观察项①）；T03 动作+按钮+触发 ✅（落盘产物单元覆盖+观察项②）；T04 空态七处中 rig 可达 5 处文案逐字 ✅（余两处需空库/加载态，结构断言覆盖）；T05 token+归零+移交复测 ✅（像素对照以结构对照替代，理由如上）。

---

## 8. Known Issues / 观察项分级清单

| 级别 | 项 | 说明与处置 |
|---|---|---|
| P3-1 | **逐文件例数声明口径不精确**（文档准确性，非测试质量） | 提交说明「测试：」行将提交总增量误作单文件例数：T01「backup-service.test 26 例」实为提交总增 26（backup 18 + ipc-contract 4 + shortcuts 4，单文件 18→19 含 T02 cancel 增量）；T02「import-service 30 例 + backup cancel 1 例」实为总增 31（import 21 + backup 1 + ipc 5 + shortcuts 4）；T03「export-html 24 例 + export-naming 3 例」实为总增 27（21 + 3 + ipc 3）。各提交总数 914/945/972 与总增量 84 均正确，972/972 实跑属实、设计 §1.11 用例清单覆盖完整——**不虚报测试本身**，仅归因口径瑕疵。处置：登记在案；建议后续批次提交说明将「单文件例数」与「提交总增量」分列（S5/release_plan 可附本表）。 |
| P3-2 | HTML src placeholder 替换后残留属性碎片 | `<img src="缺失路径" alt="y">` 经正则族替换后残留 ` alt="y">` 碎片（T03 偏差⑦a 已登记：孤立闭尾由 HTML 解析器丢弃，浏览器容错，分享产物功能性零影响）。测试断言占位文本在 + 图片/链接形态原引用零残留，未钉死 HTML 形态碎片清理。处置：观察项登记，不阻塞；若日后收口属 rewriteBodyForExport 一处增强。 |
| 观察项（既有，非本批引入） | siyuan-sync-engine「记录丢失重建→重建后本地有改动」并行抖动约 1/5 | 批次 1 起历批登记在案；本轮第 2 次全量触发 1 例，单独重跑 3×48/48 通过，src/core/siyuan/ 本批零 diff。处置：沿用先例——全量遇该例失败单独重跑确认，绝不改 siyuan 源文件；继续留观察池（批次 3 §6 同口径移交）。 |

**无 P0/P1/P2 级问题**：未发现源码缺陷、未发现测试断言缺陷、未发现红线违例、未发现回归。

---

## 9. 收尾清单核对（PRD §7 · 文档侧登记核对）

| §7 项 | 本批可核事实 | 文档侧待办（S5/主理人） |
|---|---|---|
| 7.1 交付完整性 | 5 提交中文 conventional 齐备 ✅；每迭代 typecheck+全量绿（914/945/972 声明与实算吻合，终态 972/972 实跑核实）✅；测试基线登记 888→972 增量逐数吻合（本报告 §1/§2）✅；git 主线干净（工作树仅本报告）✅ | 安装包 0.11.0（S5）；CHANGELOG 0.11.0 条目（S5）；roadmap.md「决策记录」批次 4 关键裁定追加（主理人——注：批次 1–3 亦未在 roadmap 追加，历批以各批 prd.md §6 为裁定载体，口径一致）；roadmap 交付文档索引 4 批齐备核终（本报告落盘后 batch4 = prd/system_design/test_report + 2 mermaid，release_plan 由 S5 补） |
| 7.2 验证 rig 清理 | 本批 rig 建议名 kb-verify-b4（§7 占位） | release_plan「发布后事项」列 rig 清单终版（含存量 kb-verify-bulk/b1/b2/b3 + b4）供用户一键确认；清理时机 = 发布验证通过后经用户确认 |
| 7.3 卸载入口观察项 | **本批零打包配置变更核实**：package.json/lockfile diff 空，与「维持现状」裁定一致 ✅ | release_plan 登记「结项后备选改进」（NSIS 注册表研究三件套验证口径） |
| 7.4 观察池复评 | 本批新增观察项 6 枚已在 PRD §7.4 登记（备份 zip/定期提醒/zip·Notion 导入/哈希去重/PDF/空态插画）✅；本报告 §8 另附 2 枚技术观察项（P3-2 碎片 / siyuan 抖动） | 复评机制 = 发布后 2–4 周试用观察期（主理人汇总，复评前不排期） |
| 7.5 沿用复测 | ① 批量撤销终态「移入回收站」入口——rig 手工项（§7 待并入）；② 链上下文过滤面板 Esc 首按竞态——C18 单测层 Esc 层序断言 8 例全过（新浮层动效零影响层序行为），rig 复测待并入 | S5 发布验证时随 rig 走查 |
| 7.6 知识沉淀 | 本报告 + PRD/设计/提交说明为沉淀载体；本批 ✅/⚠️ 两面素材齐备（✅ cancel() bug 修复闭环 / 魔数单一事实源口径；⚠️ T01 串行循环查外部信号的取消失效教训——「锁内信号必须全链统一消费」可复用纪律） | 主理人收尾阶段 Cognee remember（项目库交付状态条目 + 经验库【Electron/桌面】【React/前端】【CSS/前端】打标条目） |
| 7.7 关机准备 | 本批 S4 侧无阻塞项 | S5 打包 → 关机前置核对（四版安装包/CHANGELOG/回滚锚/ rig 清单/观察池/沉淀）由主理人执行 |

---

## 10. 结论

**IS_PASS = true。**

- 全量 972/972（45 文件）实跑核实：typecheck 绿、基线 888 零回归、增量 84 逐数吻合（61 新增 + 23 增量）；第 2 轮唯一失败为历批登记 siyuan 并行抖动项，单独复跑 3×48/48 通过，非本批引入。
- 三个新增核心模块公共 API 全覆盖、断言测真实行为（字节 hash / 确定性触发 / 假时钟 / 形态逐字）、设计 §1.11 用例清单无遗漏；边界钉死到位（单文件失败仍写 manifest / 坏文件跳过 / 同名媒体跳过不覆盖字节 / mtime 冲突不强覆 / 8MB 护栏常量 / 占位替换原引用零残留 / 标题四级回退非空兜底 / id 恒新 / 备份外笔记永不删除）。
- 红线全数通过：零新增依赖、零 config 变更、库内零新增目录、受保护文件（note/history/bulk/frontmatter/siyuan/tokens.test/shortcuts.ts）零 diff、C11 不读运行时 token、C18 token 只增 + tokens.test 零改动、IPC 11 频道三处注册一致、Esc 最终序三处同步。
- 14 处偏差逐条判定全部接受；cancel() 真 bug（T01 遗留）修复正确性独立复核通过且双服务测试钉死。
- 已知问题 3 枚均 P3/观察级（例数声明口径 / HTML src 碎片残留 / siyuan 既有抖动），无阻塞项。
- §7 主理人隔离手工验证实录已并入（rig kb-verify-b4：36 断言全绿 + 3 观察项，无产品缺陷；默认态对照 v0.10.0 结构对照零意外回归，像素级走查留安装后抽查）。

**路由判定：Send To: NoOne（全部通过）**——可交主理人进入 S5 发布阶段（隔离手工验证与 rig 走查按 §7 清单执行）。

*本报告为批次 4 S4 测试审查交付物；落盘 `deliverables/iteration-20/batch4/test_report.md`。*
