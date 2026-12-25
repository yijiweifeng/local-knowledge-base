# iter-2 施工轮迭代笔记 — U02 视觉 token 层精细化（expert-team-22）

> 日期：2026-12-25 ｜ 版本：0.22.0 → 0.23.0（发布九步②单行 bump）｜ 设计权威：design/DESIGN.md §2 终稿（U02 token 精细化 + D6/D7 终裁面——冲突解以 DESIGN.md 终稿为准）
> 快照：本目录 pre/ = 施工前 5 文件镜像（4 修改面 + 1 零触邻接 tokens.test.ts）；收尾 diff 自证：5 镜像中恰好 4 文件与现状有差异 = 声称修改集全集（global.css / batch6-contract-guards.test.ts / package.json / CHANGELOG.md），其余 1 文件（tokens.test.ts）SHA256 全等（pre=cur=acee6e9d3715…）——镜像 diff 恰合声称修改集，受保护零触哈希自证。
> audit-iter2.md 新建文件无 pre 态（施工前不存在——镜像树天然缺位，登记于分歧 ⑦，同 iter-1 batch6 新建口径）。复现脚本面（仓外 Temp）：et22-iter2/{d7-switch,verify-draft,audit-data,p0-scan}.mjs + kb-pack-023/{canary-launch,canary-verify,reconcile}.mjs + window-start.txt + pack.log。

## 一、改动清单

### 新建（2 文件）

| 文件 | 内容 |
|---|---|
| deliverables/expert-team-22/docs/audit-iter2.md | 审计台账三节+尾注：一节焦点审计表 12 行（11 规则面+1 辨析）覆盖 100%；二节对比度实测（文档面确定性计算——非 GUI 实测）：2.1 基线 31 对复测 31/31 一致 / 2.2 token 值漂移核查 38/38 零漂移 + it5 草案转写修正登记 / 2.3 D6 三态组合 5.47/7.61/10.39/6.18 终裁全吻合 / 2.4 D7 清单 A 层 66 新旧行号全表 + B 层 8 + 待裁 17 逐面理由 + 残余风险 3 条；三节 elevation 五档规则表 + 消费盘点 + 四面复核 5 条 + 暗色豁免复核；尾注复现路径 |
| snapshots/iter-2/ITERATION-NOTES.md | 本文件（四节体例沿 iter-1 先例） |

### 修改（4 文件；repo 相对路径——声称修改集与镜像 diff 自证全等）

| 文件 | 增量 |
|---|---|
| src/renderer/styles/global.css | 5366→5453 行（+87 = token 分区注释族 +58 / D6 头注 +8 / iter-2 EOF 分区 +21）：① :133-153 elevation 注释族（五档规则表+何时用哪枚辨析+暗色豁免——零新 token，it4 toMatch 锚）② :155-179 对比度修正登记注释族（D6/D7 批次实测值 5.47/7.61/6.18/4.97/4.60/7.54/8.14 + 66/8/17 计数登记）③ :193-201 字体族注释 + --font-body（值 = 原 :331 body 字面栈逐字——零语义漂移；插入点 = --font-mono 后，施工侧裁定；C18 登记制）④ :389 body 迁移 font-family: var(--font-body)（原 :331 字面栈零残留）⑤ D6 实施面：:659-663 btn-primary base background/border-color accent→accent-strong + :665-668 hover accent-strong→accent-deep（active :670-672 零改动——:671 accent-deep 已在位；color --on-accent 零触碰；等值红线 :166-175 零触——D6 零值移动）⑥ D7 实施面：A 层消费面 66 处 var(--text-faint)→var(--text-dim)（组头微标签 25 / 时间戳计数 13 / 提示披露 16 / 空态描述 12——脚本行号锚定 + 逐行断言 66/66 通过；B 层豁免 8 + 待裁 17 零触；零新 token）⑦ :5434-5453 EOF iter-2 U02 主题分区头注（it4 锚「expert-team-22 iter-2」；:5432 iter-1 规则零触）。边界标记 :11/:303（现 :361）文本冻结——行号随插入漂移（分歧 ④ advisory）；字号阶梯 10 档 + reader 三档零触；分区外零 hex 字面量；COLOR_TOKENS 名单零改动 |
| src/shared/__tests__/batch6-contract-guards.test.ts | 96→121 行（+25）：EOF 追加新 describe 块（头注零回改）——it4 token 分区 append 对账五断言（边界标记文本 / --shadow-md / --ring / elevation 正则 / iter-2 头注锚）+ it5 tokens.test 13 例零弱化自证链（双反斜杠草案正则字面 --accent:\\s\\*#0d9488 与 --accent-strong / COLOR_TOKENS 名单在位 / '--text-faint' 名单在位）——test-ledger §6.3 草案逐字零偏差；it1-it3 零触；严格 it( 计数 = 5；零 skip 零 todo 零 .only |
| package.json | version 0.22.0 → 0.23.0（:3 单行 Edit + JSON.parse 自验 version=0.23.0 + deps Object.keys=9 红线完形自证 + CHANGELOG 头互证） |
| CHANGELOG.md | [0.23.0] - 2026-12-25 条目（Added ×5：elevation 规则表注释族 / --font-body / 对比度修正登记注释族 / audit-iter2.md 新建 / batch6 it4-it5 append + Changed ×2：btn-primary D6 改引 / text-faint D7 A 层切换）；字符集纪律自验：§/‖/≠ 零、emoji 零（「DESIGN 2.1」「spec 8」「tokens.test 166-175」无 § 形态——iter-1 先例同款） |

## 二、测试证据（全部实跑数）

- **全量 vitest（bump 后门禁复跑）**：135 文件 / 2312 收集 / 2312 过 / 0 败 / 0 pending（9.60s）+ **tsc exit 0**。
- **基线零回归**：iter-1 135 文件/2310 例全数保持通过（2312 = 2310 + batch6 it4/it5 两例增量闭合）；机械计数权威口径 `grep -cE "^[[:space:]]*it\\("`（宽松 grep 超计数坑在册——POSIX 严格形态）。
- **严格计数三项**：shortcuts.test.ts 131 零变化 / batch6 严格 it( = 5 / 全仓零 skip 零 todo 零 .only（实测 0 行）。
- **反作弊五禁机械核验**：零测试删改（append-only + 受保护面哈希全等自证）、零断言弱化（it5 双反斜杠字面 = 台账草案逐字）、零裸 any、零 tsconfig/vitest 配置弱化（pre 镜像 tokens.test.ts SHA256 全等 acee6e9d3715…——全程零触）、零 skip 静音。
- **P0 扫描**：触碰文件 emoji 区段（U+1F000-1FAFF/2600-27BF/2B00-2BFF/FE00-FE0F，JS codePointAt 代理对处理）pre 镜像对照 NEW=0（global.css / batch6）+ audit-iter2.md 新建面直扫 HITS=0；紫粉渐变零触碰（--brand-gradient :38 cur==pre teal 族零触）；AI 模板味文案增量 NEW=0。
- **对比度实测（文档面 = token 值确定性计算——编排者裁定非 GUI 实测）**：基线 31 对复测 31/31 一致 + token 值漂移核查 38/38 零漂移 + D6 组合 on-accent×accent-strong/accent-deep 双主题 5.47/7.61/10.39/6.18 与终裁全吻合 + D7 dim 双主题四值 4.97/4.60/7.54/8.14 吻合——WCAG 2.x 公式 Temp 脚本复算（et22-iter2/audit-data.mjs A-D 节）。
- **构建窗纪律**：windowStart=2026-12-25T05:50:08.258Z（kb-pack-023/window-start.txt），窗内 src find -newer 扫描零命中（src-window-hits.txt = 0 行）；renderer CSS bundle 131.27→135.89 kB（+4.62 kB = 注释族增量压缩前形态）；组件 JS bundle 1,709.00 kB 恒定（hash 差异 = CSS 资产引用名联动——组件面零改动旁证，写入面白名单零交叉成立）；dist-mcp/bin.js 1,119,968 B 恒定（mcp 面零触旁证）。

## 三、偏差与文档分歧登记（设计冲突以 DESIGN.md §2 终稿为准——逐项不静默）

1. **D7 计数 66 vs DESIGN §2.4 约数「~64」**：机械计数（脚本行号锚定 + 逐行断言 66/66 通过）为准——66 面四族分解（组头 25/时间戳 13/提示 16/空态 12）全表列 audit-iter2.md 2.4 新旧行号；「~64」为设计文档约数措辞不构成实质冲突（advisory 登记）。B 层豁免 8（placeholder ×4/.search-kbd/.kbd/状态点 ×2 双通道）+ 待裁 17 豁免倾向默认（弱化族 8/操作钮面 9——编排者裁定面）；91 全量闭合（66+8+17）。
2. **it5 草案正则转写修正**：施工中段摘要曾将台账草案误转写为单反斜杠形态 /--accent:\\s*#0d9488/（对 tokens.test 源码判不命中）——回读台账原文（test-ledger :306-307）确认草案实为双反斜杠字面形态（匹配 tokens.test 源码中字面反斜杠+s+星号三字符序列），node 实测两正则 true/true。落码按台账草案逐字零偏差；误转写事件登记于 audit-iter2.md 2.2 节（诚实披露——非草案缺陷）。
3. **--font-body 插入点施工侧裁定**：编排者委托「插入点施工侧裁定」——落 --font-mono（原 :143，现 :191）后、字体族注释（:193-200）邻接；值 = 原 :331 body 字面栈逐字（"Segoe UI", "Microsoft YaHei", system-ui, -apple-system, sans-serif——零语义漂移），:389 body 迁移消费；C18 登记制程序（token 分区 append-only + tokens.test COLOR_TOKENS 名单零改动——--font-body 非颜色 token 不入名单）。
4. **行号漂移 advisory**：token 分区结束标记 :303→:361、字号注释 :133→:181、--font-mono :143→:191 等——边界标记文本冻结（tokens.test split length 2 唯一性守护安全：:253 既有暗色注释散文提及「token 分区结束」字样但完整标记字符串仍唯一——grep 计 2 虚惊已核验），行号随插入自然漂移；下游文档引用以现行号为准（audit-iter2.md 全表用已核验现行号）。
5. **PE 版本面结构口径（iter-1 分歧 ④ 同构）**：electron-builder.yml signAndEditExecutable:false（既有配置——规避 winCodeSign 工具链）→ PE 版本资源面 = Electron|33.4.11 运行时锚而非 0.23.0（金丝雀实测照录）；应用版本面由 asar 内 package.json=0.23.0 承载（实测全等）。结构后果非缺陷——登记。
6. **rig 视觉锚 deferred Phase 4**：U02 视觉锚（token 对比度 GUI 实测面 / elevation 视觉可辨性）= GUI 实测面，非单测可替代（编排者裁定：不得以单测冒充实测；文档面 = token 值确定性计算与清单审计）。施工轮交付 = 源码级结构守护（batch6 it4/it5）+ 对比度确定性复算（audit-data.mjs）+ 金丝雀 smoke（标题/隔离/版本面/配置零写入）。
7. **audit-iter2.md 新建无 pre 态**：施工前不存在，镜像树天然缺位（iter-1 batch6 新建同款登记口径）。
8. **金丝雀 userdata 列举证据未留存**：上一棒体例（et-21 ops-report §5 表「金丝雀内默认库目录结构创建实证」列举）本轮清理前未留存——以真实库双根零触达扫描为替代直接证据（更强口径）：窗口参照 2026-12-25T05:00:00Z（保守宽窗，覆盖施工+构建+金丝雀全程）ROOT_HITS=0 / DATA_HITS=0；金丝雀 --user-data-dir=kb-smoke-023 隔离结构性成立（默认库位于金丝雀内 userData/kb——真实库路径零引用；进程树四 PID 全部 LocalKnowledgeBase* 同源，父链 23836→{8260,10788,19856}）。
9. **构建目录命名与 wrapper 复用**：kb-pack-023（版本号命名惯例——kb-pack-0XX 对应 v0.2X.0；上一棒 kb-pack-022 = 0.22.0 轮目录留 Temp 零触零复用）；wrapper 复用 kb-pack-017/eb-wrapper.cjs（用前存在性预检通过：1278 B / Dec 23 22:48——Temp 清理幸存者偏差坑面在册预防）；PATH 三件注入 = devshim + node_modules\\7zip-bin\\win\\x64（7za 依赖）+ node-v26（在册定式序）。

## 四、发布记录（九步摘要；详细对账见回传 RoleVerdict）

- 门禁：施工收尾 tsc exit 0 + vitest 135/2312/0 全绿 → bump → CHANGELOG → bump 后门禁复跑（tsc 0 + 135/2312/0，9.60s）——两轮全绿。
- 构建：kb-pack-023（windowStart=2026-12-25T05:50:08.258Z）；npm run build exit 0（build:mcp esbuild → dist-mcp/bin.js 1.1mb + electron-vite 三束 main/preload/renderer）→ wrapper --win exit 0（electron-builder 24.13.3 / electron 33.4.11 / nsis+portable 双 target）；日志 Temp\\kb-pack-023\\pack.log（仓外）；警告两条均存量面（default Electron icon + gray-matter eval——与往轮一致零新增）；缓存全命中零网络；构建窗内 src 零变动自证。
- 产物：setup 85,161,225 B SHA256=8D76E87D…BDE7 / portable 84,937,888 B SHA256=C8915948…552B；latest.yml version=0.23.0 + sha512 raw→base64 全等（Ti4kYlXw…IMrg==）+ size=85,161,225 全等 ALL_MATCH=true；增量对照 0.22.0（iter-1 笔记在册 85,161,139/84,937,811 B）setup +86 B / portable +77 B——注释族增量压缩后量级相称，与在册尺寸精确互证；blockmap 88,955 B；win-unpacked mcp/bin.js = dist-mcp 1,119,968 B 互证。
- 金丝雀 smoke：--user-data-dir=Temp\\kb-smoke-023\\userdata 隔离 + --disable-features=CalculateNativeWinOcclusion；PID 23836 窗口标题「本地知识库」命中（TITLE_OK）；asar 内 version=0.23.0 实测全等；真实配置 %APPDATA%\\local-knowledge-base\\config.json SHA256 前后全等 = 78FFFFC99D7123249BE96074A1B64C74F6F5429A1D0A675F7D9D3EAD0CD906CD（816 B）——零写入隔离维持实证；PID 定点 taskkill /PID 23836 /T /F（树四 PID 23836→{8260,10788,19856} 全数终止，/IM 零使用）+ FINAL_REMAINING=0 进程消失确认 + 金丝雀目录清理（kb-smoke-023 Temp 零残留）。
- 真实库零触达终审：E:\\tool\\zsk 根扫描 + E:\\tool\\zsk\\data（junction→工作区知识库数据）find -L 下钻双根 mtime-in-window（窗口参照 2026-12-25T05:00:00Z 保守宽窗）ROOT_HITS=0 / DATA_HITS=0——ZERO_TOUCH_CONFIRMED=true。
- 装机：仅打包不装机（装机需用户确认——零安装动作执行）。