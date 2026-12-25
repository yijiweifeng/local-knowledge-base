# DEF-1 修复轮迭代笔记 — global.css 注释提前闭合修复 + 0.26.1 发布（expert-team-22 · Phase 4 QA 诊断式打回修复轮）

> 日期：2026-12-25 ｜ 版本：0.26.0 → 0.26.1（发布九步②单行 bump——0.26.0 已装机+三向哈希在册，禁同版本号事后换二进制，版本单调纪律）｜ 权威：qa-report §8 DEF-1 修复处方（五探针闭环+一行级修复+三锚复验）+ 编排者独立核验结论（机理/潜伏性/同模式无害定性三项——直接采用零再诊断）
> 快照：本目录 pre/ = 施工前 5 文件镜像（global.css/package.json/CHANGELOG.md/batch6/test-ledger——先取纪律）；post/ = 施工后同面镜像；fix-round-def1-notes.md 新建面镜像天然缺席（iter-5 audit-iter5.md 偏差⑫同构承用）。复现脚本面（仓外 Temp）：et22-def1-fix/{pre-capture,comment-balance-check,it10-reconcile,reconcile-def1,unpacked-css-verify,canary-launch-def1,installed-asar-compare}.mjs + {pre-count,remaining}.ps1 + gate-vitest{,-baseline,-postbump}.log/gate-tsc{,-baseline,-postbump}.log + balance-{pre,post}.log + it10-reconcile.log + reconcile.log + unpacked-css-verify.log + installed-asar-compare.log + pack.log + protected-pre.txt + window-start.txt + build-window-start.txt + src-window-hits.txt + changed-surface.txt + zsk-root-hits.txt/zsk-data-hits.txt + canary-pid.txt/canary-port.txt/canary-titles.txt + pre-count-out.txt + remaining-out.txt。

## 一、现场（QA 打回语境与过程纪律）

- QA 轮 verdict fail 诊断式打回：blocking 1 项 DEF-1（11 组件 16 处 sm 图标运行时坍缩 0×0）；其余七步全绿（vitest 135 文件 2316 例 0 败 + tsc 0 + 反作弊门 17 族钉零漂移 + P0 全量扫描 0 + 冒烟三轮冷启动 + rig 亮暗双轨全锚 + 零触 17 文件哈希全等）；总档 Bronze（无障碍维 Silver 阻断 = DEF-1 承载面）。
- 编排者独立核验（已核验直接采用——本轮零再诊断）：①机理 = global.css:243 注释内 `--motion-*/` 之 `*/` 提前闭合注释 → :243-246 散文泄漏为垃圾 token → 解析器错误恢复跳至首个 ASCII `;`（:247 行尾）吃掉 `--icon-size-sm: 16px;` 整条声明 → CSSOM :root hasSm=false（md :248 / lg :249 存活）→ 11 组件 16 处 sm 图标（规格 16px）运行时坍缩 0×0；②潜伏性 = iter-1/pre 快照 :185 已含同注释 = ≤v0.21.0 源即在册（第三轮 C110 时代引入痕迹），五轮源文本正则口径门禁全漏网，QA 真浏览器 CSSOM 探针首曝；③tokens.test.ts:60 同模式在 JS `//` 行注释内，`*/` 惰性无害 = 非缺陷，受保护哈希面（acee6e9d…）禁触裁定。
- 进程面：LocalKnowledgeBase 进程 0 实例（QA teardown 完成；本轮启动前 PRE_COUNT=0 复核在册）；Temp\et22-qa rig 面保留（QA 复验轮复用）。本轮红线：仅打包不装机（装机 = 用户确认面，编排者处理）/ 禁 git commit-push / 除冒烟外禁启动第二实例 / 真实库双根零触纪律（金丝雀隔离 userdata）。
- 修复处方（QA §8）：一行级注释改写避开提前闭合序列 + 复跑验证三锚（CSSOM :root hasSm=true + getPropertyValue 非空 + sm svg 几何 16px）——三锚 = QA 复验轮专属（本轮构建面承载静态验证，零重复探针；编排者裁定在册）。

## 二、改动清单（文件级 + 行级说明）

### 修改（5 文件；repo 相对路径——声称修改集与改动面 find -newer 复核全等）

| 文件 | 增量 | 行级说明 |
|---|---|---|
| src/renderer/styles/global.css | 183,360→183,362 B（+2）；5611 行恒定 | :243 单行：`（--motion-*/--layout-* 同族先例：` → `（--motion-* / --layout-* 同族先例：`（加两空格拆开 `*` `/` 相邻——QA 处方 verbatim）；注释块 :240-246 其余字符逐字零改动；:247-249 三档声明逐字零触；全文件不得有第二处改动——diff 自证恰 :243 单行（reconcile CSS_DIFF_ONLY_LINE_243 + CSS_243_EXACT_TWO_SPACE_INSERT + CSS_243_DELTA_TWO_CHARS 三项） |
| src/shared/__tests__/batch6-contract-guards.test.ts | wc 196→209（实际 197→210；尾 `});` 无尾换行形态保持） | EOF 新 describe append-only：describe「批 6 DEF-1 修复轮契约守护（global.css 注释平衡守护钉——提前闭合/缺失闭合类级守护）」+ it10 注释平衡守护钉（test-ledger §10 草案逐字——33 项对账 PASS：断言体 10/10 行字节全等 +2 缩进还原 + 标题逐字全等 + 反斜杠零纪律）；头注 :1-46 + it1-it9 逐字零回改（pre 字节 = current 前缀直证 BATCH6_PREFIX_UNCHANGED——append-only 兑现）；严格 it( = 10 / describe = 6 / 零 skip 零 todo 零 .only |
| package.json | :3 单行 version 0.26.0 → 0.26.1 | deps 9 / devDeps 12 红线零变（JSON.parse 自验 DEPS=9 DEVDEPS=12）；47 行恒定；diff 恰一行（镜像对账直证） |
| CHANGELOG.md | 522→528 行（+6） | 头部插入 [0.26.1] - 2026-12-25 节（承 iter-5 4a5 插入形态——前 4 行零回改 HEAD_FOUR_LINES 直证）；Fixed 节单条 = DEF-1 四要素（现象 = 11 组件 16 处 sm 图标运行时坍缩 0×0 / 根因 = :243 注释提前闭合序列吞 --icon-size-sm 声明 / 潜伏定性 = ≤v0.21.0 源潜伏、QA 轮真浏览器 CSSOM 探针首曝 / 修复 = 注释改写 + 注释平衡守护钉）+ 版本单调纪律句；字符集纪律：emoji 0 / § 0 / ‖ 0 / ≠ 0（node utf8 实测 ENTRY_EMOJI_HITS=0 等四项） |
| deliverables/expert-team-22/docs/test-ledger.md | wc 516→539（实际 517→540；无尾换行形态保持） | EOF 追加 §10 DEF-1 修复轮守护钉草案节（原 517 行逐字零回改 LEDGER_PREFIX_UNCHANGED 直证）；§10 = 背景裁定链（编排者条件采纳裁定）+ 预检实值（388/389→388/388 + 内嵌=0 → 采纳路径成立）+ 落码体例 + it10 草案（照 it9 草案格式——```typescript 围栏 + it 标题/断言体/处理指引注释全量） |

### 新建（1 文件）

- deliverables/expert-team-22/docs/fix-round-def1-notes.md（本文件——四节体例循 ITERATION-NOTES 先例；镜像天然缺席偏差登记 ⑥）

## 三、自检证据（全部实跑数）

### 门禁三轮（九步④纪律——Node 26 PATH 注入独立复跑）

- 基线轮（施工前）：vitest 135 文件 / 2316 收集 / 2316 过 / 0 败（10.00s）+ tsc exit 0——在册基线全等闭合
- 施工收尾轮：vitest 135 / 2317 / 0（11.11s）+ tsc exit 0——it10 增量闭合（2316+1）
- bump 后轮：vitest 135 / 2317 / 0（11.30s）+ tsc exit 0
- it10 定向跑：batch6 文件 10/10 PASS（verbose reporter——it10 标题「global.css 注释平衡守护钉（DEF-1 修复轮…）」命中直证）
- 全仓纪律：测试文件 135 恒定零新建；skip/todo/.only = 0 命中（node 扫描 135 文件实测）

### 计数平衡预检/自检（node 口径——ugrep 反斜杠转义坑避用；comment-balance-check.mjs 双口径：原始计数 + 状态机扫描）

- 修复前（balance-pre.log）：OPEN(/*)=388 / CLOSE(*/)=389（DELTA=+1 提前闭合指纹）+ DEF1 签名(--motion-*/)=1 + 状态机 STRAY_CLOSE 单命中（:246——提前闭合后本意闭合位成孤立闭合，机理直证）+ FINAL_STATE=normal
- 修复后（balance-post.log）：OPEN=388 / CLOSE=388（DELTA=0 BALANCED=true）+ 签名=0 + 修复形态(--motion-* / --layout-*)=1
- 字符串/URL 内嵌排查：STRING_OR_URL_EMBEDDED=0（状态机口径 + url() 正则口径双确认；388 个 `/*` 全数真实注释定界——T3 守护钉计数口径无误报面）→ **条件采纳路径成立**

### it10 草案 vs 落码字节级对账（it10-reconcile.mjs 33 项 PASS——IT10_RECONCILE_VERDICT=PASS）

- 草案围栏提取 10 行 / 落码块提取 10 行（去 describe 包裹 +2 缩进还原 10/10 行字节全等）/ it 标题草案=落码逐字全等（IT_TITLE_IDENTICAL）/ 反斜杠计数草案=0 落码=0（String.fromCharCode(92) 口径）/ batch6 前缀零回改 + 尾形态两项（无尾换行 `});`）/ 行数增长 210 闭合 / 严格 it(=10 / describe=6 / 零 skip todo only / css 单行 diff + 两空格插入 + +2B / 平衡复验 388=388 / 签名零 + 修复形态一 / 台账前缀零回改 + 尾形态

### 构建（九步⑤；构建窗 windowStart=2026-12-25 15:45:39 local）

- npm run build exit 0：esbuild build:mcp 60ms（dist-mcp/bin.js=1,119,968 B——先例面全等）+ electron-vite 三束（main 592.94 kB 报数 / 650,296 B 落盘 + preload 20.48 kB / 27,073 B + renderer 460 模块 CSS 143.66 kB 报数 / 183,362 B 落盘 ≡ 源 cmp IDENTICAL + JS 1,716.79 kB / 1,762,479 B）
- CSS bundle 文件名 hash 变更（index-Del1E_S0.css → index-DctdFvAb.css——内容变更侧果，偏差登记 ③）；out/renderer/assets 无陈旧文件（vite emptyOutDir——stale 核查零命中）
- 构建窗 src 零变动：find -newer build-window-start = 0 命中（src-window-hits.txt 零行）
- electron-builder 24.13.3 / electron 33.4.11（wrapper kb-pack-017 --win）exit 0；builder 段零下载行（缓存命中口径）；警告 2 条均存量面（default Electron icon + gray-matter eval）零新增
- PATH 三件注入承用（devshim + 7zip-bin /e/ 风格 + node-v26——iter-4/5 在册坑承用零复发一次成功；7za.exe 在位 + wrapper 存在性预检通过）

### 构建面静态验证（运行时 CSSOM 三锚探针 = QA 复验轮专属——本面零探针）

- win-unpacked asar 内 CSS（index-DctdFvAb.css）：183,362 B ≡ 源字节全等（ASAR_CSS_EQ_SRC_BYTES=true）+ 修复后注释形态 `--motion-* / --layout-*`=1 + 提前闭合序列=0 + `--icon-size-sm: 16px;` 声明=1 + 平衡 388/388（UNPACKED_CSS_VERDICT=PASS）
- asar 内 package.json version=0.26.1 硬面 MATCH
- 装机版 0.26.0 asar 对比（只读——决策日志 #16 二进制同一性先例口径）：CSS 装机 183,360 B vs 当前 183,362 B，首差字节位 13174 恰为两空格插入面（装机 ctx「豁免（--motion-*/--layout-* 同族先例」vs 当前「豁免（--motion-* / --layout-* 同族先例」——资产名级差异面直证）；JS bundle bytesEqual=true（1,762,479 B 零差——零 JS 改动面最强硬证）

### 产物三向对账（reconcile-def1.mjs——RECONCILE_VERDICT=PASS）

- setup 0.26.1：SHA256=6649663CBADF803FE56FBA75389265C6D6B625FE10C92989445A2761781D74EB / 85,164,062 B
- portable 0.26.1：SHA256=C1025CA081092336E22838C61DDDD99BEB0AC87CD304945BBE309626E1373E01 / 84,940,701 B
- blockmap 88,895 B；latest.yml 四字段：version=0.26.1 MATCH / path=LocalKnowledgeBase-setup-0.26.1.exe MATCH / sha512 raw→base64 定向 setup 精确文件名独立重算 MATCH=true（iter-3/4 教训承用——wyo4whzlSoyIuQnLflwZYU3mU6niGhAPWOtb8I3NskHmkDDB8IrNOD2nRuWbJqqsmWHmENZch0KczNWq+v2F/g==）/ size=85,164,062 SIZE_MATCH=true——ALL_MATCH=true
- 增量对照 0.26.0 在册值（实盘 85,165,619/84,942,234 = 在册值全等自证）：setup -1,557 B / portable -1,533 B（安装包面——偏差登记 ②口径分歧登记）；**asar 面算术互证全等**：24,144,203 vs 在册 24,144,201 = +2 B（恰 = CSS 注释增量——内容面恒等硬证）；mcp/bin.js win-unpacked=dist-mcp=1,119,968 B 先例面全等 MATCH

### 金丝雀冒烟（既定五步纪律——最小化，零重复探针）

- ①隔离 userdata 启动：--user-data-dir=Temp\et22-def1-fix-userdata + --disable-features=CalculateNativeWinOcclusion + --remote-debugging-port=9223（空闲端口探测 9223 起）；启动前 PRE_COUNT=0（在途进程零触碰纪律）；pid=13108 detached 记录
- ②CDP 就绪 + 标题命中：CDP_READY iter=0（http://127.0.0.1:9223/json/version 200——Chrome/130.0.6723.191 Electron 33 运行时锚）+ TITLE_OK line=13108|4655010|本地知识库（PS 文件中转避 GBK 坑）
- ③双根 -L 零命中扫描：ROOT_HITS=0（E:\tool\zsk 根，data 子树单列——扫描面非空自证 76 文件 = 在册全等）/ DATA_HITS=0（E:\tool\zsk\data junction -L 下钻——229 文件 = 在册全等）；窗口参照 15:42:40 保守宽窗（施工+构建+金丝雀全程覆盖）
- ④PID-scoped teardown：taskkill //PID 13108 //T //F 树四进程全数终止（13108+21652+25448+21880；/IM 零使用——严禁面零触）
- ⑤零残留自证：FINAL_REMAINING=0（进程消失确认）+ 金丝雀 userdata 清理（Temp et22-def1-fix-userdata 零残留）+ 真实配置后值 816 B / SHA256 78FFFFC99D7123249BE96074A1B64C74F6F5429A1D0A675F7D9D3EAD0CD906CD 前值全等（七轮连续零写入实证）

### 改动面/受保护面复核

- 改动面 find -newer 复核（宽窗 15:42:40，剔除快照镜像面后）：恰 5 件声称修改集（global.css/package.json/CHANGELOG.md/batch6/test-ledger）零偏差（changed-surface.txt）
- 受保护面 SHA256 pre=post 全等（9 文件——protected-pre.txt 对账 PROTECTED_ALL_EQ=true）：tokens.test.ts acee6e9d371544b8…（iter-2 在册受保护哈希跨轮连续自证——:60 同模式无害面零触）/ ItemList.tsx a1ab70ebc67cbd5c… / App.tsx f71563389c504709… / TabBar.tsx d12217236cfb73e7… / tab-state.ts 8db107e61fee2261… / shortcut-table.ts 7f4d4ebe48a81669… / ViewerEditor.tsx 3ec646bd1efda839… / OverflowMenu.tsx 8e7cf9dacabfe51c… / overflow-menu.ts b7fd0c168bc9f39b…
- P0 emoji 扫描：5 修改面 pre vs cur NEW=0 + 新建面 fix-round-def1-notes.md 全面口径 emojiHits=0（node codePointAt 代理对口径实测——P0_EMOJI_NEW_TOTAL=0）
- 快照回滚锚：snapshots/def1-fix/{pre,post}/ 五文件镜像（pre = 改动前先取；post = 改动后取——镜像面与声称修改集全等）

## 四、偏差与裁量裁定登记（全部裁量裁定逐条零静默）

1. **T3 条件路径取舍（条件义务兑现）**：预检 STRING_OR_URL_EMBEDDED=0（状态机 + url() 正则双口径）→ 采纳路径成立——预检先行（balance-pre/post.log）→ 台账草案（§10）→ 落码（batch6 EOF）三段纪律兑现；若预检遇内嵌合法面 = 缓议登记理由不强上脆弱守护（本轮未触发，基线未保持 2316 而是 +1 至 2317）。
2. **安装包增量负值口径登记**：setup -1,557 B / portable -1,533 B vs 0.26.0 在册值——内容面恒等三重硬证（asar +2 B = CSS 增量算术全等 + 装机 vs 当前 JS bytesEqual=true + CSS 首差恰两空格插入面）；安装包面负值归因 NSIS LZMA 压缩匹配结构重排（2 字符内容变更对 24 MB 流的匹配预测重排——压缩面量级约 0.002% 可忽略）；任务书预期量级「注释 +2 字符」为内容面口径，安装包面为压缩口径——口径分歧登记（零内容影响）。
3. **JS 资产文件名 hash 变更登记（零内容影响）**：renderer JS hash j2-Xo041（0.26.0 装机版）→ DIf2p_zJ（0.26.1）而 bytesEqual=true（内容零差）+ HTML bytesEqual=false（仅资产引用面——index.html 内资产名随 hash 更新）——vite 文件名 hash 口径观察面登记（hash 输入面非本轮核验面）；核验口径 = 内容字节恒等（bundle ≡ 源 + asar ≡ 源 + 装机对比三重硬证全绿）——hash 名非核验面。
4. **it10 describe/it 标题施工侧裁定**：头注预登记机制承载 it1-it9 五迭代（头注 :26-27 it9 措辞权威先例）——修复轮为编排者派发新增面，头注 :1-46 零回改纪律优先（任务书红线）；describe 标题沿 it1-9 模式施工侧拟定，it 标题 = test-ledger §10 草案逐字（对账 IT_TITLE_IDENTICAL 自证）。
5. **台账 §8 表行未追加**：§8 表体例 =「每迭代施工轮实跑追加一行」——修复轮非迭代轮（U01-U05 五迭代已闭合）；§10 修复轮节承载草案 + 预检实值；基线实跑值（135/2317/0）由本笔记 §三承载——口径分歧登记（编排者若需 §8 行追加可零风险补位）。
6. **新建面镜像天然缺席**：fix-round-def1-notes.md 新建文件无 pre 态——镜像 diff 口径天然 5 文件（pre/post 同面）；新建面 P0 全面口径承载（iter-5 audit-iter5.md 偏差⑫同构承用）。
7. **vite 报数口径（iter-5 在册坑承用零新）**：CSS 143.66 kB 报数 = 字符数口径（落盘 183,362 B）；main 592.94 kB vs 650,296 B；JS 1,716.79 kB vs 1,762,479 B——体积核验一律以落盘实测为准。
8. **PS 执行策略坑承用（iter-5 偏差⑬同构零复发）**：pre-count/remaining 两脚本 -ExecutionPolicy Bypass -File 执行；PS 逻辑全 ASCII-only file-based（bash $ 展开坑 + GBK 坑双避——中文标题经文件中转 node 侧判读）。
9. **CDP 端口面**：9223 空闲端口探测（9223 起递增——QA 轮端口特定值未在册面；CDP 零依赖 = Node 26 内置 fetch；就绪判据 = /json/version 200 + Browser 字段）。
10. **devshim 面存在**（node.cmd/npm.cmd/npx.cmd）——PATH 三件注入 verbatim 承用 iter-5 命令定式；7za.exe 在位预检通过；wrapper kb-pack-017 存在性预检通过（Temp 清理幸存者偏差防护——失则循在册模板重建）。
11. **装机版 asar 只读对比面**：C:\Program Files\LocalKnowledgeBase\resources\app.asar 只读提取核验（零修改零覆盖零卸载——决策日志 #16 二进制同一性核验先例口径）；装机版零启动零干扰（装机 ≠ 启动——启动时机留用户）。