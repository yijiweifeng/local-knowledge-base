# iter-4 施工轮迭代笔记 — U04 TabBar 溢出承载精细化（expert-team-22）

> 日期：2026-12-25 ｜ 版本：0.24.0 → 0.25.0（发布九步②单行 bump）｜ 设计权威：design/DESIGN.md §4 终稿（U04 .tab-bar-split sticky 六件 + 缝隙补偿 + 常态漂移披露 + 960/1280 双宽——冲突解以 DESIGN.md 终稿为准）
> 快照：本目录 pre/ = 施工前 6 文件镜像（4 修改面 + 2 零触邻接 TabBar.tsx/tab-state.ts）；收尾 diff 自证：6 镜像中恰好 4 文件与现状有差异 = 声称修改集全集（CHANGELOG.md / package.json / global.css / batch6-contract-guards.test.ts），其余 2 文件 SHA256 全等（TabBar.tsx d12217236cfb73e7… / tab-state.ts 8db107e61fee2261…）——镜像 diff 恰合声称修改集，受保护零触哈希自证。
> 新建面 0 文件（it8 落位既有 batch6 EOF append-only——五迭代最小件纯 CSS 面，零新建测试文件；测试文件总数 135 恒定）。复现脚本面（仓外 Temp）：et22-iter4/{reconcile-it8,p0-scan}.mjs + kb-pack-025/{canary-launch,canary-verify,reconcile}.mjs + {canary-tree,remaining}.ps1 + window-start.txt + pack.log + gate-tsc{,-postbump}.log/gate-vitest{,-postbump}.log + zsk-root-hits.txt/zsk-data-hits.txt + src-window-hits.txt + canary-tree.txt/canary-titles.txt/canary-pid.txt/remaining-out.txt。

## 一、改动清单

### 新建（0 文件）

无——it8 落位既有 batch6-contract-guards.test.ts EOF（contract-design §1.2 iter-4 追加分区独占写面；头注 :24-25 it8 预登记措辞为断言主题权威，零回改）。

### 修改（4 文件；repo 相对路径——声称修改集与镜像 diff 自证全等）

| 文件 | 增量 |
|---|---|
| src/renderer/styles/global.css | 5530→5570 行（+40）EOF iter-4 分区 append-only：分区头注 :5532-5556（DESIGN §4.1 六件终稿表全量承载 + §4.2 缝隙补偿语义 + §4.3 常态漂移披露与 B/C 候选裁定 + §4.4 零新断点与 412>320 判读面 + stuck 位 inset 实测核验义务在册 + 零新 token + z-index 判读 + margin-left 复述 + iter-3 分区零触 + rig deferred 登记）+ 规则注释 :5558-5561 + 规则块 :5562-5570（.tab-bar-split 六件：position sticky / right var(--space-lg) / z-index 2 / background var(--surface) / border-left 1px solid var(--border) / padding-left var(--space-md) + margin-left auto 既有块同值复述）；前缀 5530 行 pre 全等零改动自证（CSS_PREFIX_UNCHANGED=true）；尾「}\n」有换行形态保持（od 核验）；tokens.test 六规则合规（z-index 2/border 1px 豁免清单钉死面；间距全 var() 零裸刻度值；注释避 ASCII 词-冒号声明形态——forEachDeclaration 扫描面纪律）；构建 bundle 在位自证（out/renderer/assets/index-CU3SMmVK.css 内六件规则逐字在位 + 既有基线 :5374-5381 现面规则族零触照录——bundle 注释保留形态 = CSS bundle 138.92→140.90 kB 增量来源） |
| src/shared/__tests__/batch6-contract-guards.test.ts | wc 159→177（+18）EOF 新 describe append-only（头注 :1-46 零回改；describe1/2/3 零触）：describe「批 6 iter-4 契约守护（.tab-bar-split sticky 落位/TabBar.tsx 零 DOM 改动声明）」+ it8 五断言（iter-4 分区头注登记 toBeGreaterThan(-1) / 段切片锚 sticky 落位 toMatch 正则 / 垫层 --surface toContain / TabBar a11y 结构锁 toContain / aria-pressed 零触 toContain）——test-ledger §6.3 草案逐字（node 归一化逐行比对 15/15 行 IDENTICAL=true + 转义敏感正则字节级对账：单反斜杠形态 8 反斜杠计数全等——od -c 口径权威，IT8_RECONCILE_VERDICT=PASS）；严格 it( = 8（it1-it7 零触——头注预登记 append-only 兑现）；零 skip 零 todo 零 .only；尾「});」无换行形态保持（od 核验——wc -l 不计无尾换行行坑在册） |
| package.json | version 0.24.0 → 0.25.0（:3 单行 Edit + JSON.parse 自验 version=0.25.0 + deps Object.keys=9 红线完形自证——@modelcontextprotocol/sdk/gray-matter/react/react-dom/react-markdown/rehype-raw/remark-frontmatter/remark-gfm/zod；镜像 diff 恰一行） |
| CHANGELOG.md | [0.25.0] - 2026-12-25 条目（Added ×2：global.css iter-4 分区六件承载全语义链 / batch6 it8 落码）；506→513 行（+7）；字符集纪律自验：新增条目 §/‖/≠ 零、emoji 零（node codePointAt 区段扫描 ENTRY_EMOJI=0——「DESIGN 4.1」「contract-design 1.2」无 § 形态；全文件 § 计数 2 仅旧条目——往轮先例一致） |

## 二、测试证据（全部实跑数）

- **全量 vitest（bump 后门禁复跑）**：135 文件 / 2315 收集 / 2315 过 / 0 败（11.02s）+ **tsc exit 0**。
- **两轮门禁全绿**：施工收尾轮（tsc 0 + 135/2315/0——gate-tsc.log/gate-vitest.log）→ bump → CHANGELOG → bump 后复跑轮（tsc 0 + 135/2315/0——gate-tsc-postbump.log/gate-vitest-postbump.log）。lint 脚本零（package.json scripts 零 lint 项——自检循环 lint 步不适用登记）。
- **基线零回归**：iter-3 135 文件/2314 例全数保持通过（2315 = 2314 + batch6 it8 一例增量闭合）；机械计数权威口径 `grep -cE "^[[:space:]]*it\("`（宽松 grep 超计数坑在册——POSIX 严格形态）。
- **严格计数三项**：shortcuts.test.ts 131 零变化 / batch6 严格 it( = 8 / 全仓零 skip 零 todo 零 .only（grep 实测 0 行）；测试文件总数 135 恒定（find 实测——零新建测试文件）。
- **it8 字节级对账**：落码 vs test-ledger §6.3 草案——node 归一化逐行比对 15/15 行 IDENTICAL=true；正则字节级对账 REGEX_BYTE_IDENTICAL=true（`\.tab-bar-split[\s\S]*?position:\s*sticky|position:\s*sticky[\s\S]*?\.tab-bar-split/` 单反斜杠形态 8 反斜杠计数全等——od -c 口径；reconcile-it8.mjs 首跑 FAIL 系脚本 marker 命中 §6.2 落位表行——修正为 `**it8（iter-4）**` 全角括号标记后 PASS，脚本自身 bug 非施工面问题登记）。
- **反作弊五禁机械核验**：零测试删改（append-only + 零触邻接 2 面 SHA256 全等自证——TabBar.tsx d12217236cfb73e7…/tab-state.ts 8db107e61fee2261…）、零断言弱化（it8 五断言草案逐字；计数钉零触碰——palette 45/overlayOpen 22/shortcuts 131 全恒定）、零裸 any、零 tsconfig/vitest 配置弱化、零 skip 静音。
- **碰撞面零触核验**：shortcuts.test.ts :1145 toBe(22) 在位照录 / bulk-pdf-plan.test.ts :57 toHaveLength(45) 在位（src/renderer/lib/__tests__/）/ kbd-hints.test.ts :97 palette 45 枚在位——三处计数钉零触碰。
- **P0 扫描（p0-scan.mjs 双轮实测）**：emoji 区段（U+1F000-1FAFF/2600-27BF/2B00-2BFF/FE00-FE0F，codePointAt 代理对处理）4 修改面 pre vs cur NEW=0（NONZERO_DELTA 零输出）+ 新建面 0——P0_EMOJI_NEW_TOTAL=0；紫粉渐变零触（--brand-gradient 出现次数 pre=5 cur=5——token 分区前缀零改动旁证）；AI 模板味文案增量 NEW=0（词表扫描修改面增量行零命中——六件规则面纯技术语义零模板味）。
- **构建窗纪律**：windowStart=2026-12-25T06:40:44.000Z（kb-pack-025/window-start.txt），窗内 src find -newer 扫描零命中（src-window-hits.txt = 0 行）；renderer CSS bundle 138.92→140.90 kB（+1.98 = iter-4 分区增量——bundle 注释保留形态照录），组件 JS bundle 1,716.79 kB 恒定（纯 CSS 面旁证——零 JS 改动）；out/main/index.js 592.94 kB / out/preload/index.js 20.48 kB 恒定（main/preload 面零触旁证——写入面白名单零交叉成立）；renderer 模块 460 恒定（零新建文件旁证）；dist-mcp/bin.js 1.1mb（win-unpacked 1,119,968 B 金丝雀④互证 MATCH=true）；pack.log 警告 2 条均存量面（default Electron icon + gray-matter eval——零新增）；builder 段零下载行（缓存命中口径）。

## 三、偏差与文档分歧登记（设计冲突以 DESIGN.md §4 终稿为准——逐项不静默）

1. **describe 标题施工侧裁定（裁定 2 承载）**：契约未钉死 iter-4 describe 标题——沿 it1/it2/it3 模式「批 6 iter-4 契约守护（.tab-bar-split sticky 落位/TabBar.tsx 零 DOM 改动声明）」施工侧拟定；it 标题 = 头注 :24-25 预登记措辞权威（「U04①——iter-4 追加分区 + TabBar.tsx 零 DOM 改动声明 batch5 it11 全字面量零触自证；spec §7 TabBar 行」逐字转写）。
2. **it8 草案行号引用陈旧 advisory（iter-2 偏差④/iter-3 偏差⑥同款）**：草案内行号引用（.tab-bar-split :5308 / 既有 sticky :904 / et21 iter-4 大节 :5196-5355 / batch5 it11 :216/:220）= test-ledger 草案撰写时点现值——施工后现面漂移（et21 节 :5262-5421 / .tab-bar-split :5374 / sticky :970；iter-2 token 分区插入 +66 行致漂移）；断言字面量（toContain/toMatch 子串与正则面）零影响；段切片锚（css.indexOf('expert-team-22 iter-4')）为防既有 sticky 面全文件锚污染假绿的设计面（既有 :970/:3338/:4176/:4194 position:sticky 在册）——漂移不影响断言判别力。
3. **rig 视觉锚 deferred Phase 4（裁定 5）**：视觉锚 6 项（溢出态尾置钮恒在视框内布尔面/垫层完整覆盖零露底 normal/stuck 双态/左发丝区域界双态/title 三面对照 + 单双栏开合零退化/960 单行滚动零退化对照/960/1280 双宽明暗双底走查）+ stuck 位 inset 实测核验 + 412>320 溢出起点判读复核 = Phase 4 rig 轮承载（本轮施工交付 = 源码级结构守护 it8 + 金丝雀 smoke——零单测冒充实测纪律）；412>320 = DESIGN 4.4 文档面计算（标签宽度估算面——rig 复核义务在册）。
4. **常态漂移披露（DESIGN 4.3 诚实披露——CSS 分区头注 :5545-5549 承载）**：border-left 1px 竖线恒显 + padding-left 8px 左延在 normal 态（零溢出/未 stuck）同样可见——静态面零状态感知（CSS-only 零 JS 纪律）；语义裁定 = 「滚动标签区｜常驻控制区」区域界恒显（信息诚实：区域边界非状态指示）——漂移即设计语义登记披露；候选 B 渐变遮罩 = 增强候选登记零施工（滚动感知联动版需 JS 监听——零 JS 纪律不做）；候选 C 投影垫层 = 否决（Hairline First——O-1 规则表档 2 纪律面）。
5. **hover/active 态既有族承载登记**：既有 .tab-bar-split:hover / .tab-bar-split.active 规则（现面 :5383-5392）特异性（0,2,0）高于追加分区基规则（0,1,0）——hover/active 态样式仍由既有族承载零触；追加分区仅承载基态 sticky 六件——CSS 级联语义登记（「既有规则零改动」纪律承用）。
6. **PE 版本面结构口径（iter-1 偏差④/iter-2 偏差⑤/iter-3 偏差⑧同构）**：electron-builder.yml signAndEditExecutable:false（既有配置）→ PE 版本资源面 = Electron|33.4.11 运行时锚而非 0.25.0（金丝雀实测 PE_VERSION_INFO=Electron|33.4.11|33.4.11 照录）；应用版本面由 asar 内 package.json=0.25.0 承载（ASAR_MATCH=true 实测硬面）。结构后果非缺陷——登记。
7. **devshim 未现 + 7zip-bin PATH 风格坑（iter-3 偏差⑦承用 + 本轮新登记）**：devshim 历史环境产物判定保持（全位寻检零命中——真实 node PATH 时代零必要）；本轮 7zip-bin PATH 注入需 Git Bash /e/ 风格路径（node_modules/7zip-bin/win/x64——E:/ 盘符风格 PATH 项 which 不识别致 && 链短路 wrapper 首跑未执行；/e/ 风格重跑 7za.exe 在位预检通过 + wrapper exit 0）；wrapper（defaultApp=true + noAsar=true——ZCode 捆绑运行时历史 workaround 面，头注自证；存在性预检通过）。
8. **金丝雀 userdata 列举证据（iter-2 偏差⑧/iter-3 偏差⑩口径保持）**：以真实库双根零触达扫描为替代直接证据（更强口径）：ROOT_HITS=0 / DATA_HITS=0（find -L 双根 mtime-in-window，窗口参照 2026-12-25 13:00:00 local 保守宽窗——施工+构建+金丝雀全程覆盖）；金丝雀 --user-data-dir=kb-smoke-025\userdata 隔离结构性成立（真实库路径零引用）；进程树四 PID 全部 LocalKnowledgeBase* 同源父链 20412→{12228,16220,14852}（根父 26188）；PID 定点 taskkill /PID 20412 /T /F（四进程全数终止，/IM 零使用）+ FINAL_REMAINING=0 进程消失确认 + kb-smoke-025 清理（Temp kb-smoke-* 零残留）。

## 四、发布记录（九步摘要；详细对账见回传 RoleVerdict）

- 门禁：施工收尾 tsc exit 0 + vitest 135/2315/0 全绿（11.02s）→ bump → CHANGELOG → bump 后门禁复跑（tsc 0 + 135/2315/0）——两轮全绿。
- 构建：kb-pack-025（windowStart=2026-12-25T06:40:44.000Z）；npm run build exit 0（build:mcp esbuild → dist-mcp/bin.js 1.1mb + electron-vite 三束 main 592.94 kB/preload 20.48 kB/renderer 460 模块 CSS 140.90 kB+JS 1,716.79 kB）→ wrapper --win exit 0（electron-builder 24.13.3 / electron 33.4.11 / nsis+portable 双 target）；日志 Temp\kb-pack-025\pack.log（仓外）；警告 2 条均存量面零新增；builder 段零下载行缓存命中；构建窗内 src 零变动自证（0 命中）。
- 产物：setup 85,163,288 B SHA256=B1389008D211AAEBF23F1B19201CF5C11D711273D1864E4A053F0F9A5854ACDD / portable 84,939,882 B SHA256=8F47580B6065AE3F6F6F5CBB654CA114D380921792173D1CE0A8384798E709ED；latest.yml version=0.25.0 + sha512 raw→base64 全等（EVm3EX60TuZtP5xANYPv5MEAjg0x2wr/hz7XESgJtZHVtV4/N41bP7m592UGCXMNUAgFt4q5WBxm0m6O5kOL7A==）+ size=85,163,288 全等 ALL_MATCH=true；增量对照 0.24.0（iter-3 笔记在册 85,162,931/84,939,589 B）setup +357 B / portable +293 B——纯 CSS 规则增量（JS bundle 零增量旁证；注释文本 LZMA 压缩后量级相称）；blockmap 89,022 B；win-unpacked mcp/bin.js = dist-mcp 1,119,968 B 互证。
- 金丝雀 smoke：--user-data-dir=Temp\kb-smoke-025\userdata 隔离 + --disable-features=CalculateNativeWinOcclusion；PID 20412 窗口标题「本地知识库」命中（TITLE_OK line=20412|460670|本地知识库）；asar 内 version=0.25.0 实测全等；真实配置 %APPDATA%\local-knowledge-base\config.json SHA256 前后全等 = 78FFFFC99D7123249BE96074A1B64C74F6F5429A1D0A675F7D9D3EAD0CD906CD（816 B——前值金丝雀启动前实测在册）——零写入隔离维持实证；PID 定点 taskkill /PID 20412 /T /F（树四 PID 全数终止，/IM 零使用）+ FINAL_REMAINING=0 进程消失确认 + 金丝雀目录清理（kb-smoke-025 Temp 零残留）。
- 真实库零触达终审：E:\tool\zsk 根扫描 + E:\tool\zsk\data（junction→工作区知识库数据）find -L 下钻双根 mtime-in-window（窗口参照 2026-12-25 13:00:00 local 保守宽窗）ROOT_HITS=0 / DATA_HITS=0——ZERO_TOUCH_CONFIRMED=true。
- 装机：仅打包不装机（装机需用户确认——零安装动作执行）。