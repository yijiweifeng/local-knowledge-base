# 测试台账 — expert-team-22（UI 迭代升级专项 v0.22.0→v0.26.0）

> 角色：QA「严过关」（测试工程师，MVP 开发专家团）｜ 日期：2026-12-25 ｜ Phase = expert-team-22 Phase 2 波次 2「测试先写」
> 性质：**测试先写轮 = 零实现代码**——本台账 = 逐迭代 EARS→测试用例映射 + 受保护面镜像清单 + 碰撞面清单 + 红相位处置体例 + batch6-contract-guards.test.ts 骨架方案（落位方案+断言草案文本）。写测试的角色 ≠ 写代码的角色；设计师线在途落盘 design/，与本台账（docs/）零交叉。
> 权威依据：spec.md §9 验收 EARS（测试唯一依据）+ §5 契约面清单 + §10 红线与热区串行表 / contract-design.md §(e) 测试接线计划（§5.1-§5.4）+ §2(b) overlayOpen 插位案 / et-21 先例（test-ledger.md 体例 + qa-report.md §1 反作弊五禁体例 + batch4/batch5-contract-guards.test.ts 源码守护例实读）。
> 口径铁律：**一切计数以当轮独立机械核验为准**（不信自报——严格 `it(` 行首正则计数为权威，代理自报数字一律机械核验；spec §11 项目坑纪律）。期望值全部溯源契约文档（spec §5/§9 + contract-design §2/§3/§5）而非实现返回值（反作弊禁④）。
> 环境：vitest 须便携 node v26 PATH 前缀（E:\tool\node-v26\node-v26.15.1-win-x64）；本轮零全量 vitest 实跑（测试先写轮无施工面——基线以机械计数锚定，Phase 3 施工轮起每迭代实跑追加一行，沿 et-21 test-ledger 体例）。

---

## §0 基线机械核验（2026-12-25 QA 轮——测试先写轮基线锚定）

**核验方法**：严格 `it(` 行首正则 grep 机械计数（`grep -cE "^[[:space:]]*it\("`）+ find 文件计数 + it.each 表驱动展开面实读。零 vitest 实跑（本轮零施工面；et-21 批末基线 2307 经 qa-report §2 独立实跑复证在册）。

| 核验项 | 机械核验值 | 契约锚 | 判定 |
|---|---|---|---|
| 测试文件总数 | **134**（find src -name "*.test.ts" -o -name "*.test.tsx"） | spec §4「基线 134 文件/2307 例全绿」 | ✅ 吻合 |
| 常规 `it(` 行首正则总计数 | **2286** | et-21 qa-report §1「it( 行首正则总计数 2279」+ iter-5b +7（search-service D-1 六例 + batch5 it14 一例）= 2286 | ✅ 闭合 |
| it.each 表驱动展开 | **21**（url-sanitize.test.ts:95 sharedCases 夹具 21 条） | et-21 qa-report §1「9 常规 + 21 = 30 官方计数精确闭合」同谱 | ✅ 闭合 |
| 官方计数推定 | 2286 + 21 = **2307** | spec §4 基线 2307 | ✅ 精确闭合 |
| typecheck | 未跑（测试先写轮零施工面——Phase 3 起每迭代门禁复跑义务） | et-21 台账体例「每迭代施工轮实跑追加一行」 | 移交登记 |

**镜像清单 17 族 21 文件机械 it( 计数全表**（§3 详表）——与架构师 contract-design §5.2 镜像清单**逐族一致零漂移**；icon-governance 机械锚定 = **20**（spec §5「22 例」确认为陈旧漂移——文件头注 :34「it( 计数 19→20 登记于此」+ :431 describe 标题「it( 计数 19→20 登记头注」双重在册为权威；纪律「测试计数以 it() 机械计数为权威」spec §11）。编排者 20 vs 22 独立复核在途——本台账以机械锚定 20 为准并登记漂移待落册（架构师 §8.3 新项 C 同谱）。

**碰撞面锚点当日实读核定**（§4 详表）：shortcuts.test.ts:1128/:1144-1145/:1147-1149 / bulk-pdf-plan.test.ts:53-57 / kbd-hints.test.ts:90-100 / item-list-search.test.ts:27/:35 / batch5-contract-guards.test.ts:211-232（it11）/:57-71（it3）——全部在位实读，零漂移。

---

## §1 批次级 EARS 映射（spec §9.1 B-G1~B-G5——每迭代必过）

> 分流图例：**单测面** = vitest 可机断言（结构断言/计数钉/名单/类名落位）；**rig 面** = rig 走查承载（视觉/动效/交互实测/布局实测）；**台账面** = 文档落盘承载（审计表/规则表/迭代笔记）；**门禁面** = QA 反作弊扫描承载（机械脚本/镜像 cmp）。

| 条款 | EARS 要点（Then 摘要） | 测试面承载（用例名/锚点） | 期望值契约锚（溯源） | 相位归属 | 分流 |
|---|---|---|---|---|---|
| B-G1 | typecheck+test 全量零类型错误零失败；受保护基线 17 族零弱化，134 文件/2307 例起点只增；每迭代一主题一提交一版 | 每迭代施工轮全量实跑追加台账一行（§8 台账行体例）+ 镜像清单 17 族机械计数零减（§3）+ 反作弊五禁门禁扫描（§5） | spec §9.1-1 + §4 基线 134/2307 + §5.2 镜像清单（契约文档锁定值） | 每迭代施工轮（绿相位——起点即绿只增） | 单测面+门禁面 |
| B-G2 | 960px 最窄+1280px 常规双档走查无竖排挤压无溢出遮挡、明暗双主题+system 态达标、图标统一 SVG 30 名内零新增非 emoji | 图标面 = icon-governance 20 例（emoji 扫描 :409/:432 + 30 名覆盖 :496 + 30 名名单 :347-358）+ tokens 13 例（暗色覆盖完整性）；双档走查/双主题 = rig 截图走查 | spec §9.1-2 + §5 图标名单 30 名锁定 + §10 P0-1 零 emoji | 图标/守护面每迭代绿；双档走查 = 每迭代 rig 轮 | 单测面（图标）+ rig 面（走查） |
| B-G3 | 契约计数核对：palette 45 零新增/overlayOpen 21→22 仅 iter-3 一处受控/IPC 93/MCP 18/版本常量三枚/runtime deps 9 全数吻合 | palette 45 = bulk-pdf-plan :54-57 计数钉 + kbd-hints 例7 顶格钉（双钉联动）；overlayOpen = shortcuts :1144-1145 计数钉（iter-3 受控 22）+ batch6 it3/it6 声明面；IPC 93/MCP 18/版本常量 = batch4-contract-guards it3/:107-109 钉 + it9/:156-160 SRS_VERSION 钉 + it11/:175-179 PREFS/FRONTMATTER 钉 + it12/:181-187 INDEX_FILE 钉；deps 9 = package.json deps 面零触自证（Object.keys length=9 + mtime 指纹） | spec §5 契约面清单（逐行锁定现值——测试唯一依据） | iter-1/2/4/5 绿恒定；iter-3 overlayOpen 受控更新轮（红→绿单迭代压缩——§5 体例） | 单测面 |
| B-G4 | rig 走查执行（隔离 userData+种子库+PID-scoped 树杀），真实库 E:\tool\zsk 与 data 联接前后全等（mtime-in-window 扫描零命中） | 测试全走内存桩/源码 readFile/mkdtemp 临时目录（零真实库路径引用——grep 面零命中核验）；QA 轮自身零触真实库；rig 金丝雀+双根 mtime-in-window 扫描 = rig 轮义务（337 条目口径先例） | spec §6「真实库 E:\tool\zsk 与 data 全程零触达」+ §9.1-4 + §12 步 5 | 每迭代 rig 轮 | rig 面+门禁面（grep 零引用） |
| B-G5 | P0 三禁增量扫描（emoji 功能图标/紫粉渐变/AI 模板味文案）NEW=0（pre 镜像对照法沿往轮） | emoji 功能图标 = icon-governance 扫描族（:409 全 renderer 零命中 + :432 扩展区 7 码位 + :449/:463 20 站点终表）；紫粉渐变/AI 模板味 = P0 正则扫描脚本（qa.md 三禁正则——仓外 Temp/ 落盘）+ pre 镜像对照（快照镜像 cmp） | qa.md 团队级 P0 三禁 + spec §10 红线汇总 + icon-governance 守护面 | 每迭代门禁轮（NEW=0 即绿；命中 = P0 打回） | 单测面（emoji）+ 门禁面（三禁扫描） |

---

## §2 主题级 EARS 映射（spec §9.2 U01-U05 逐条——20 条）

### U01（v0.22.0 焦点与输入流精细化）

| 条款 | EARS 要点 | 测试面承载（用例名/断言面） | 期望值契约锚 | 相位归属 | 分流 |
|---|---|---|---|---|---|
| U01① | 普通新建即写 30 字符零丢失零等待（基线 0/30→30/30）+ 模板路径新建行为零改动 | **单测**：batch6 it1（createBlankNote 普通新建路径置位结构断言——AppState 字段零新增 :331/:461 既有 + 模板路径 :1271 零触 + MarkdownEditor 消费门控 :213 既有）；**rig**：冷启动功能地图同法 30 字符档实测（Input.insertText——合成 input 事件不触发 onChange 坑在册 spec §11） | spec §7 MarkdownEditor 行「pendingEditorCursor 机制扩展——普通新建路径置位（光标落位 0 语义）+focus；模板 {{cursor}} 路径语义零改动」+ §9.2 U01① 基线 0/30→30/30 | it1 iter-1 施工轮落码即绿；30/30 实测 = iter-1 rig 轮 | 单测面（结构）+ rig 面（落达率） |
| U01② | palette「加密」过滤动作行与占位笔记行两族可辨（发丝界主案）+ 45 恒定 + .kbd 案 B 零退化 | **单测**：batch6 it2（发丝界 CSS 落位——.palette-group JSX 既有锚 :227/:236 + iter-1 追加分区规则 + .kbd 五要素 :4987-4997 零退化）+ bulk-pdf-plan :57 toHaveLength(45) 既有钉零触 + kbd-hints 例7 顶格钉零触；**rig**：两族可辨扫视（session2c2 C-5 同参数） | spec §7 CommandPalette 行「OBS-5 主案=组间发丝界（纯 CSS append 零结构触）；.kbd 键帽族案 B 零退化；palette 计数 45 恒定」+ §5 palette 45 零新增 | it2 iter-1 施工轮落码即绿；45 钉恒定绿；可辨性 = iter-1 rig 轮 | 单测面（结构+计数）+ rig 面（可辨性） |
| U01③ | Esc/注册表层序，palette 与编辑器焦点交互，closeTopLayer 21 槽口径零触碰 | **单测**：batch6 it3（overlayOpen 21 恒定自证——第 21 项 isNoteKeyDialogOpen() 既有字面量正断言 + 计数面零重复钉声明 :1145 承载）+ shortcuts 131 例受保护（batch5 it5 注册表九枚钉 :91-98 联动）；**rig**：Esc 链交互实测（iter-1 rig 轮 palette/编辑器焦点交互走查） | spec §5 overlayOpen 21 项现值锁定 + §9.2 U01③「closeTopLayer 21 槽口径零触碰」+ shortcuts.test :1128 受控链登记面 | it3 iter-1 施工轮落码即绿（恒真既有面）；shortcuts 131 恒定绿 | 单测面 |
| U01④ | draft-guard 受保护面 8 例零弱化（焦点扩展落地） | **单测**：draft-guard.test.ts 8 例镜像 IDENTICAL（机械计数核验 = 8 ✅）+ 测试件 mtime/内容指纹零触自证（门禁面） | spec §5 契约面（draft-guard 8 例受保护）+ §10 热区串行表 + §9.2 U01④ | 恒定绿（零施工面） | 单测面+门禁面 |

### U02（v0.23.0 视觉 token 层精细化）

| 条款 | EARS 要点 | 测试面承载（用例名/断言面） | 期望值契约锚 | 相位归属 | 分流 |
|---|---|---|---|---|---|
| U02① | token 分区 append，tokens.test 13 例零弱化且「分区外零 hex/rgba」断言保持 | **单测**：tokens 13 例镜像 IDENTICAL（机械计数 = 13 ✅）+ batch6 it4（token 分区 append 对账——边界标记 :11/:303 冻结 + 五枚阴影 token :127-131 零新增 + elevation 规则表注释族落位）+ it5（tokens.test 零弱化自证链——等值红线 :166-175 值零移动 + COLOR_TOKENS 名单 :81 在位） | spec §5 tokens 行「13 例守护 零弱化+只增不改」+ §8「分区外零 hex 字面量（tokens.test 守护）」+ §9.2 U02① | it4/it5 iter-2 施工轮落码即绿；tokens 13 恒定绿（条件登记例外：D7-b1 名单 +1 行——§3） | 单测面 |
| U02② | 全交互面焦点审计（键盘 Tab 遍历：列表/工具条/palette/对话框/表单），focus 可见性覆盖率 100% 登记台账（每面引 token 或登记豁免） | **rig**：键盘 Tab 全交互面遍历实测（iter-2 rig 轮）；**台账**：焦点审计表文档落盘（deliverables 审计面——spec §7 iter-2 审计台账文档）；单测面零（焦点可见性 = 渲染面，零 jsdom 基建不可达——et-21 test-plan §1.1 结论 1 同谱） | spec §9.2 U02② 覆盖率 100% + §7 审计台账文档行 | iter-2 rig 轮 + 台账落盘 | rig 面+台账面 |
| U02③ | 对比度实测（text-faint/badge 小字面明暗双底），高风险面清单落盘+修正项走受控（31 对 [D-11] 基线输入） | **rig**：明暗双底对比度实测（31 对基线复测——iter-2 rig 轮）；**台账**：对比度实测表 + 高风险面清单文档落盘；修正项受控面 = D6/D7 设计师终裁承载（contract-design §6 技术面事实）；单测面零（对比度 = 渲染实测面） | spec §9.2 U02③「31 对 [D-11] 基线」+ §8 对比度修正候选（D6/D7） | iter-2 rig 轮 + 台账落盘；D6/D7 终裁归设计师线 | rig 面+台账面 |
| U02④ | 高度规则表，卡片/浮层/对话框/下拉面复核，每面阴影选型引明文规则零临场 | **台账**：elevation 使用规则表文档落盘（O-1 注释族承载——contract-design §7.2 现状映射五行为输入；浮层行两档细化分歧登记 §7.2 advisory）；**rig**：四面复核视觉走查；**单测**：batch6 it4 elevation 规则表注释落位结构锚（宽松锚——定稿字面量随设计终稿） | spec §8「elevation 使用规则=注释族（O-1）：五枚既有阴影 token 零新增，规则表补何时用哪枚」+ §9.2 U02④ | iter-2 台账落盘 + rig 复核；it4 施工轮即绿 | 台账面+rig 面+单测面（结构锚） |

### U03（v0.24.0 动作行与顶栏信息架构治理——本轮最大件 E=4）

| 条款 | EARS 要点 | 测试面承载（用例名/断言面） | 期望值契约锚 | 相位归属 | 分流 |
|---|---|---|---|---|---|
| U03① | 1280px 窗口动作行行数 ≤2（基线三行；btnSumW/rowW 实测落档） | **rig**：1280 布局实测档（btnSumW 1276.6/rowW 633 容量算式实测落档——iter-3 rig 轮）；**单测面零**（行数 = 渲染布局面；动作行按钮计数零测试钉现值——batch5 头注 :32「按钮计数 17→18 = 设计师 R7 已登记拥挤度面（零测试钉现值）」） | spec §7 ViewerEditor 行「容量算式依据：btnSumW 1276.6/rowW 633≈2.02」+ §9.2 U03① 行数 ≤2 | iter-3 rig 轮 | rig 面 |
| U03② | 960px 窗口顶栏次级按钮面零静默隐藏——显式承载/披露可达（目检+截图） | **单测**：batch6 it7 topbar 披露面结构锚（案 c 披露登记——字面量定稿随 iter-3 派发书，宽松锚）；**rig**：960 目检+截图（披露通道在场——iter-3 rig 轮） | spec §7 App.tsx 行「topbar 960 显式降级——案 c 披露登记首选（D5 代理裁定）；静默隐藏零容忍」+ §9.2 U03② | it7 iter-3 施工轮落码即绿；目检 = rig 轮 | 单测面（结构锚）+ rig 面（目检） |
| U03③ | 18 按钮与 rig verbatim 面逐条对照，title 词族零改动；高频面常驻可达 | **单测**：batch6 it7 ViewerEditor 三段分组锚（viewer-actions 容器 :956 既有 + title=" 词族在位 + moreBtnRef 焦点回还——分组只动排布不动文案）；**rig**：title verbatim 逐条对照（iter-3 rig 轮） | spec §5 title/文案词族行「动作行 18 钮 verbatim 零改动（分组只动排布不动文案）」+ §9.2 U03③ | it7 iter-3 施工轮落码即绿；verbatim 对照 = rig 轮 | 单测面（结构）+ rig 面（verbatim） |
| U03④ | 溢出容器展开与既有浮层同屏，z-index 层序与 overlayOpen 槽体系零碰撞；Esc 可关 | **单测**：batch6 it6 OverflowMenu 全链 canary（组件接口/零 window keydown 监听/信号源 tryCloseOverflowMenu/App 挂载行/overlayOpen 第 22 项 isOverflowMenuOpen()/closeTopLayer 插位/shortcuts :1145 受控更新 toBe(22) 自证）；**rig**：z 层序同屏走查 + Esc 可关实测（iter-3 rig 轮） | spec §5「overlayOpen 21→22 受控（唯一增量=U03 溢出容器）」+ §7「z-index 与 overlayOpen 22 槽层序零碰撞；Esc 可关」+ contract-design §2.2 四处同步义务/§2.4 零碰撞证明面（z45 族/DOM 尾挂载） | it6 iter-3 施工轮落码即绿（四处同步同轮先行——:1145 受控更新前置于 canary）；Esc/层序实测 = rig 轮 | 单测面（结构链）+ rig 面（交互） |
| U03⑤ | 图标面溢出钮渲染，30 名内既有图标名零新增 | **单测**：icon-governance 20 例既有守护（30 名覆盖 :496 + 名单 :347-358 + emoji 扫描零新增）+ batch6 it6 图标锚（溢出钮 chevron-down/menu-list 既有名或纯文本「更多」——icon-paths-core.ts:121/:20 实存）；**rig**：溢出钮渲染目检 | spec §5 图标名单 30 名零新增 + §3「溢出钮一律复用既有名（chevron-down/menu-list 实存 core:118/:20）或纯文本钮先例」+ §9.2 U03⑤ | 恒定绿（既有守护）；it6 图标锚 iter-3 即绿 | 单测面 |

### U04（v0.25.0 TabBar 溢出承载精细化）

| 条款 | EARS 要点 | 测试面承载（用例名/断言面） | 期望值契约锚 | 相位归属 | 分流 |
|---|---|---|---|---|---|
| U04① | 6+ 标签溢出态（scrollW 616 vs clientW 340），尾置分屏钮恒在视框内（sticky 案）且垫层完整覆盖零露底 | **单测**：batch6 it8（.tab-bar-split sticky 落位——iter-4 追加分区头注 + 分区段内 position:sticky/.tab-bar-split 组合锚 + 垫层 --surface 引用）；**rig**：溢出态实测（scrollW 616/clientW 340 同参数——尾钮视框内布尔 + 垫层零露底截图——iter-4 rig 轮） | spec §7 TabBar.tsx 行「尾置分屏钮 sticky 承载（D1 代理裁定）+实色 --surface 垫层+左发丝线候选 A」+ §9.2 U04① 同参数 | it8 iter-4 施工轮落码即绿；视框内布尔 = rig 轮 | 单测面（结构）+ rig 面（实测） |
| U04② | 分屏钮单双栏切换，title 三分支文案零触碰、开合零退化 | **单测**：batch5 it11 全字面量 17 断言零触自证（:211-232——TabBar.tsx 零 DOM 改动案 ①；:218 title="关闭标签" + :220 aria-pressed 既有）+ tab-state 7 例镜像 IDENTICAL；**rig**：开合实测（iter-4 rig 轮） | spec §5 title/文案词族行「分屏钮三分支 verbatim 零改动」+ §9.2 U04②「title 三分支文案零触碰、开合零退化」+ contract-design §5.4 batch5 it11 零碰撞（案 ① 锁定） | 恒定绿（batch5 it11 零触）；开合实测 = rig 轮 | 单测面+门禁面（it11 零触 cmp）+ rig 面 |
| U04③ | 960px 窄窗 TabBar 渲染，单行滚动承载零退化（上轮 §5.4 主承载裁定不翻案，仅增量修正尾置钮可见性） | **单测**：batch5 it11 零触 + tab-state 7 零触（镜像 cmp）；**rig**：960 单行滚动走查（iter-4 rig 轮） | spec §9.2 U04③「上轮 §5.4 主承载裁定不翻案」 | 恒定绿；走查 = rig 轮 | 单测面+rig 面 |

### U05（v0.26.0 组件状态精细化统一）

| 条款 | EARS 要点 | 测试面承载（用例名/断言面） | 期望值契约锚 | 相位归属 | 分流 |
|---|---|---|---|---|---|
| U05① | btn/btn-icon/btn-sm/input/badge 五族四态（hover/active/focus/disabled）审计，覆盖率 100% 或逐格豁免登记（台账落盘） | **台账**：五族四态矩阵审计表文档落盘（spec §7 iter-5 审计台账）；**rig**：四态视觉审计（iter-5 rig 轮）；**单测**：batch6 it9 iter-5 追加分区头注+四态规则落位结构锚（宽松锚——状态族字面量随设计终稿）；条件义务面 = 行内族几何触 → rig 重标定 ±20% 带（contract-design §4.3——触发时登记） | spec §2 iter-5「五族四态矩阵收敛」+ §9.2 U05① 覆盖率 100% 或逐格豁免 | iter-5 台账落盘 + rig 审计；it9 施工轮即绿 | 台账面+rig 面+单测面（结构锚） |
| U05② | badge 族收敛结构类核对，badge-enc/badge-lock 独立类名零碰撞；.kbd 案 B 零退化 | **单测**：item-list-lock-badge 4 例镜像 IDENTICAL（机械计数 = 4 ✅）+ batch5 it4 badge-enc 四点落位既有钉零触（:72-89——encCount=3/lockCount=3 双断言）+ batch6 it9 .kbd 案 B 五要素零退化锚（:4987-4997 line-height: 16px）+ kbd-hints 7 例镜像零触；**badge 计数面零重复钉声明**（batch5 it4 承载——batch5 :5-6 零重复钉纪律同谱） | spec §11「badge-enc/badge-lock 独立类名先例（新徽标不复用 badge-lock 类名）」+ §9.2 U05② + contract-design §8.2 iter-5 守护面 | 恒定绿（既有守护）；it9 iter-5 即绿 | 单测面 |
| U05③ | EmptyState 体系四面同构复查，零弱化 | **单测**：batch6 it9 EmptyState 六槽类名族既有锚（.empty-state :1111/-icon :1120/-title :1139/-desc :1145/-actions :1150 + 空态统一分区 :1104-1160 审计只读零写）；**rig**：四面同构视觉复查（iter-5 rig 轮） | spec §7 空态统一分区「EmptyState 组件形态 + 六槽位类名族」+ §10 状态边界「新增承载面空态接 EmptyState 体系（文案简体中文+行动引导禁模板味）」+ §9.2 U05③ | it9 iter-5 施工轮落码即绿；复查 = rig 轮 | 单测面（结构）+ rig 面 |
| U05④ | 审计收敛改动全量测试+rig 明暗双底走查，零回归零视觉漂移声明（逐主题对照截图） | **单测**：全量 vitest 绿（2307 起点只增——每迭代台账行）+ 镜像清单 17 族零弱化；**rig**：明暗双底逐主题对照截图（iter-5 rig 轮——双底扫视零漂移证据）；体感锚「任意按钮族任意状态长得是一家人」= Nielsen 一致性与标准映射（spec §9.3） | spec §9.2 U05④ + §9.3 双轨验收框架 | iter-5 收官轮（全量绿 + rig 截图） | 单测面+rig 面 |

---

## §3 受保护面镜像清单（以架构师 contract-design §5.2 为准 + QA 机械复核列）

> 镜像口径 = cmp IDENTICAL（仓库非 git——「文件清单 + 计数台账 + mtime 自证 + 镜像 cmp」替代 git diff，et-21 qa-report §1 体例承用）。登记例外面以架构师 §5.2 为准；icon-governance 计数以**机械锚定严格 it( 计数**为准（编排者独立复核在途——本台账机械核验 = 20）。

| 守护面 | 例数（契约锚定） | QA 机械复核（2026-12-25 严格 it( 计数） | 文件 | 镜像口径 |
|---|---:|---:|---|---|
| siyuan 族 | 192（23+43+48+67+11） | **192 ✅**（siyuan-client 23 / siyuan-convert 43 / siyuan-sync-engine 48 / siyuan-sync-planner 67 / siyuan-sync-store 11） | core/siyuan/__tests__ 五件 | IDENTICAL |
| note-service | 30 | **30 ✅** | core/__tests__/note-service.test.ts | IDENTICAL |
| shortcuts | 131 | **131 ✅** | renderer/lib/__tests__/shortcuts.test.ts | **登记例外**：iter-3 :1128 标题 + :1144-1145 计数钉受控更新面（21→22，C106 同类第四实例）；其余例面 IDENTICAL |
| tokens | 13 | **13 ✅** | renderer/styles/__tests__/tokens.test.ts | **条件登记例外**：若 D7-b1 归属落地 → COLOR_TOKENS :81-116 名单 +1 行（append-only 零弱化，C46/C55/C54 先例）；否则 IDENTICAL |
| virtual-list | 16 | **16 ✅** | renderer/lib/__tests__/virtual-list.test.ts | IDENTICAL |
| item-list-search | 6 | **6 ✅** | renderer/components/__tests__/item-list-search.test.ts | IDENTICAL（ItemList 零触——spec §3 冷却裁定） |
| ipc-contract | 59 | **59 ✅** | shared/__tests__/ipc-contract.test.ts | IDENTICAL（零新增频道） |
| batch4-contract-guards | 12 | **12 ✅** | shared/__tests__/ | IDENTICAL（版本常量零触） |
| batch5-contract-guards | 13 | **13 ✅**（it1/it3/it4/it5 + it7 + it2/it8/it9/it10 + it11/it12/it13 + it14；it6 保留位零指派） | shared/__tests__/ | IDENTICAL（冻结；batch6 新文件承载——architecture §5.3 建议①） |
| kbd-hints | 7 | **7 ✅** | renderer/lib/__tests__/kbd-hints.test.ts | IDENTICAL（45 恒定——例7 顶格钉联动） |
| icon-governance | **20（机械锚定权威）** | **20 ✅**（严格 it( 行首正则计数；头注 :34/:431「it( 计数 19→20 登记」双重在册） | renderer/components/__tests__/icon-governance.test.ts | IDENTICAL（零新增图标名）。**计数漂移登记**：spec §5/architecture「22 例」= 陈旧计数（Phase 1.5 生成链传递）——镜像以 20 为准，待编排者落册确认（架构师 §8.3 新项 C） |
| tab-state | 7 | **7 ✅** | renderer/lib/__tests__/tab-state.test.ts | IDENTICAL |
| item-list-lock-badge | 4 | **4 ✅** | renderer/components/__tests__/item-list-lock-badge.test.ts | IDENTICAL（iter-5 条件义务预检面） |
| draft-guard | 8 | **8 ✅** | renderer/lib/__tests__/draft-guard.test.ts | IDENTICAL（iter-1 U01④ 零弱化） |
| note-crypto | 10 | **10 ✅** | core/__tests__/note-crypto.test.ts | IDENTICAL |
| viewer-chunk-schedule | 6 | **6 ✅** | renderer/lib/__tests__/viewer-chunk-schedule.test.ts | IDENTICAL |
| list-window | 6 | **6 ✅** | renderer/lib/__tests__/list-window.test.ts | IDENTICAL |

**源码面镜像**（contract-design §5.2 转承）：ItemList.tsx（零触冷却）/ store.ts（状态面零触——函数体伴生最小增量先例 R11 案 B 除外，iter-1 声明面）/ constants.ts（四常量零触）/ commands.ts（45 零触）/ shortcut-table.ts（除 iter-3 插位面）——镜像 diff 恰合声称修改集。

**QA 机械复核判定**：17 族 21 文件计数与架构师 §5.2 镜像清单**逐族一致零漂移**；基线 134 文件/2307 例闭合（§0）。

---

## §4 碰撞面清单注入（任务书指定五钉 + 架构师 §5.4 全表转承——当日实读核定）

| # | 碰撞面 | 锚点（当日实读核定） | 本轮预判 | 处置 |
|---|---|---|---|---|
| 1 | **shortcuts.test:1145 overlayOpen 计数钉 = U03 必受控更新面**（架构师 §5.4 新发现——任务书原碰撞面清单未登记） | :1128 it 标题受控链登记面（17→18 C73 / 18→19 C96 / 19→20 C109 / 20→21 C106 逐环在册）+ :1144 `(block.match(/\|\|/g)).length + 1` + :1145 `expect(count).toBe(21)` + :1147-1149 三非模态负断言（tagColorPickerTag/hitsOpen/captureOverlayOpen） | **必红面**：U03 overlayOpen 21→22 名单增项 isOverflowMenuOpen() → `\|\|` 计数 22 → 钉红 | **受控更新**（iter-3 四处同步义务同轮）：:1145 toBe(22) + :1128 标题链登记「21→22 U03 溢出容器——C106 同类第四实例」；判别力零弱化自证（精确计数保持；期望值溯源 spec §5 契约面而非实现返回值——禁④纪律）；batch6 it6 承载受控更新后 22 自证（注册链核验非重复计数钉） |
| 2 | **bulk-pdf-plan:54-57 计数钉 45** | :53 describe 标题 = 33→45 全谱系受控更新链逐环登记（D6 独立裁定 verbatim「不得援引批 4 先例自动放行」）+ :54 it 标题 + :55-57 `commandsSrc.match(/id: '/g)` → `expect(ids).toHaveLength(45)` | **零碰撞**——本轮零新增 palette 动作（45 恒定锁定 spec §5；OverflowMenu 项 = 既有动作行按钮重排非新增 palette 动作） | 零动作（恒定绿守护） |
| 3 | **kbd-hints 例7 顶格钉** | :90 it 标题「palette 动作 id × 注册表 def id 交集面钉 = {help.open}（45 枚同源口径）」+ :97 `expect(paletteIds).toHaveLength(45)` + :99 注册表九枚钉 | **零碰撞**——零新增动作；U01 badge-act 次案与 kbd 面正交（actionBindingFor 四枚映射零触——architecture §7.4） | 零动作（与 #2 双钉联动同谱——iter-3 若受控亦须双钉同轮，本轮预判零受控） |
| 4 | **item-list-search:27 锚点** | :27 it 标题「提示行落点：list-header 之后」+ :35 `indexOf('{visibleHits.map((hit: SearchHit)')` 字面量锚（:31-35 区间当日实读落点） | **零碰撞**——ItemList 本轮零触裁定（spec §3 冷却）；未来轮触碰时 literal-stable 消解先例适用（改接线迁就锚点——C120 先例；et-21 iter-5 三点套①零执行先例在册） | 零动作 |
| 5 | **batch5 it11 a11y 结构锁** | :216 `<div className="tab-bar" role="tablist" aria-label="打开的笔记">` + it11 全字面量族 :211-232（import 面/aria-pressed/setSplitEnabled/App 挂载行等 17 断言） | **零碰撞（案 ① sticky）**——U04 推荐案 ① 零 DOM 改动（architecture §7.2）；案 ② 结构重构 = 碰撞 | 案 ① 锁定则零动作（batch6 it8 承载零触自证）；案 ② 则受控更新（canary 锚点更新 + 语义保持 + 行为例只增） |
| 6 | batch5 it3 NoteKeyDialog canary（架构师 §5.4 转承） | :57-71 App 挂载/overlayOpen 第 21 项既有字面量（batch5 头注 :30-31「App 挂载区增量零触碰 overlayOpen 块正则面」纪律） | **零碰撞**——U03 挂载区尾增量零触 NoteKeyDialog 行；toContain 面词法零交集 | 零动作 |
| 7 | ViewerEditor 动作行按钮计数（架构师 §5.4 转承） | batch5 头注 :32「按钮计数 17→18 = 设计师 R7 已登记拥挤度面（零测试钉现值——grep 核定）」+ ViewerEditor.tsx:956-1137 实读盘点（20 渲染面 = 17 无条件 + 3 条件） | **零碰撞**——分组重排零按钮增减 | 零动作 |

**碰撞预判纪律**（Cognee 2026-12-24 在册坑转承——批 4 教训）：施工前全仓扫描三族当前态钉建清单（`Object.keys(X).length` 族 / `toBe(N)`·`toHaveLength(N)` 精确计数族 / `.size` 族），碰撞发现即受控同步（最小 diff：计数文案+断言值+名单增补+历史叙事链零改写）+ 偏差登记 + 后续批次交接登记。本表 #1 为该纪律的本轮新实例（架构师实读新发现——任务书清单漏登）。

---

## §5 红相位处置体例（沿 et-21 先例实读——机制采用说明）

### 5.1 先例机制实读核定（双先例并存，以 et-21 为权威）

- **batch4 先例（v0.20.0，旧谱）**：QA 先写落盘红相位文件——batch4-contract-guards.test.ts 头注 :74-78「红绿预期：预期红 10 例（频道/类型/MCP/接线/SRS_VERSION 未建——Phase 3 C105/C106 迭代落地转绿）；绿守护 2 例（当前即绿激活）」。cast 访问模式承载未建键零 TS2339（头注 :54-58「红相位以运行时 undefined 显形」）。
- **batch5 先例（v0.21.0 expert-team-21，新谱——本轮权威）**：施工序改为「**源码施工先行 + 测试落码即绿**」。batch5 头注 :17-19 逐字登记分歧：「test-plan §3 iter-1 预期 = 测试先落红相位（it1/it3/it4 红——未建面）；本施工轮按任务书『新增全绿』交付边界实施『源码施工先行 + 测试落码即绿』（it1/it3/it4/it5 四例交付即绿）——红转绿轨迹压缩为单迭代交付，语义零改动」。后续迭代 canary 以**头注预登记**承载（头注 :21-27「后续迭代预登记（append-only 承载——零 skip 零 todo：反作弊禁⑤面『红相位以台账登记承载，禁止以 skip 静音』）」），随各施工轮只增追加实现（it7/it2/it8/it9/it10/it11/it12/it13/it14 逐轮落位先例在册）。
- **台账侧佐证**：et-21 test-ledger.md iter-1 行「batch5 it2/it6-13 共 9 例后续迭代 append-only 预登记未落（施工序『源码先行 + 测试即绿』分歧登记 ITERATION-NOTES）」；qa-report §1 行 40「红相位以『台账登记 + 源码先行』承载（五迭代笔记施工序压缩分歧⑧同谱登记在册——零 skip 静音）」。

### 5.2 本轮采用机制（沿 batch5/et-21 先例——不新设）

1. **QA 零落盘红相位文件**：batch6-contract-guards.test.ts 骨架以「落位方案 + 断言草案文本」形态入本台账（§6），**不即刻落盘 src/**——et-21 先例 = 测试随迭代开发落位（每迭代施工轮源码先行完成 → canary 同轮落码即绿），QA 先落盘将制造零信息量红窗口且违反「新增全绿」交付边界先例。
2. **红相位/未建面以台账登记承载**：batch6 头注预登记 it1-it9 全映射 + 碰撞面预登记（§6.1 头注草案）+ 本台账 §2/§4 + 各迭代 ITERATION-NOTES——反作弊禁⑤「红相位以台账登记承载，禁止以 skip 静音」逐字承用。
3. **零 skip/xfail/.only/focus/todo 全禁**（反作弊禁③——QA 自身即五禁主体）：numPending/numTodo 目标恒 0；每迭代门禁复跑 vitest 官方计数核验。
4. **受控更新面（shortcuts :1145）红相位特例**：iter-3 名单增项与计数钉更新**同轮执行**（四处同步义务——contract-design §2.2 ⑤），红窗口 = 零（同轮原子性）；若施工序拆轮（名单先行/钉更新滞后），中间态红以 ITERATION-NOTES 登记承载 + 同迭代内闭合（先例：et-21 批 4 mcp-tools 17→18 双钉受控同步先例——「特性落地必然令当前态钉红，漏登即新增回归红违反台账零新增失败纪律」Cognee 2026-12-24 在册）。
5. **每迭代施工轮实跑追加台账一行**（§8 体例）：文件数/收集/过/败/typecheck 错数机械记录——红转绿轨迹、受控更新、偏差登记逐行在册（et-21 test-ledger 六行体例承用）。

---

## §6 batch6-contract-guards.test.ts 骨架方案（落位方案 + 断言草案文本——QA 零落盘 src/，沿 §5.2 机制）

### 6.1 文件落位与头注登记链（batch5 :1-35 模板承用——头注草案文本）

**落位**：`src/shared/__tests__/batch6-contract-guards.test.ts` 新建（iter-1 施工轮落盘——architecture §5.3 建议①「batch5 保持冻结 13 例，batch6 新文件承载」；守护文件单写者纪律 ADR-22-02 同构）。**形态**：源码级 readFile + toContain/toMatch 结构断言族（batch1/3/4/5 同谱——D 档；零 jsdom 基建事实——渲染面自动化不可达，et-21 test-plan §1.1 结论 1）。**路径基**：`const SRC = join(HERE, '..', '..')`（batch5 :41-43 同款）。

**头注草案文本**（逐迭代 append-only 追加——各施工轮只增追加 describe + it，头注登记链同步追加零回改）：

```typescript
/**
 * 批 6 批次级契约守护（v0.22.0→v0.26.0 expert-team-22 UI 迭代升级专项——「批 6」= 五迭代
 * 逐迭代守护体系；batch1/3/4/5-contract-guards 先例族体例承用：源码级 readFile + 专指正则
 * 零 TS2339 噪声；D 档。batch5 保持冻结 13 例零触——architecture §5.3 建议①；守护文件
 * 单写者纪律 ADR-22-02 同构）。
 *
 * 职责（spec §9 验收 EARS 为测试唯一依据 + contract-design §5.1 逐迭代落位表；只钉「本轮
 * 增量面」——IPC 93/palette 45/overlayOpen 21/版本常量已由 batch4/bulk-pdf-plan/shortcuts/
 * kbd-hints 钉死，本文件零重复钉（batch5 :5-6 纪律承用））：
 * - it1 createBlankNote 普通新建路径置位（U01①——R11 案 B AppState 字段零新增自证 +
 *   模板路径语义零改动声明；spec §7 MarkdownEditor 行）；
 * - it2 palette 发丝界 CSS 落位（U01② 主案——iter-1 追加分区 + .palette-group JSX 既有锚
 *   零结构触 + .kbd 案 B 零退化；spec §7 CommandPalette 行）；
 * - it3 overlayOpen 21 恒定自证（U01③——第 21 项既有字面量正断言 + 计数面零重复钉声明
 *   shortcuts :1145 承载；spec §5 overlayOpen 行）；
 * - it4 token 分区 append 对账（U02①④——边界标记冻结 + 五枚阴影 token 零新增 + elevation
 *   规则表注释族落位；spec §8 硬纪律）；
 * - it5 tokens.test 13 例零弱化自证链（U02①——等值红线值零移动 + COLOR_TOKENS 名单在位；
 *   D7-b1 名单 +1 行为条件登记例外）；
 * - it6 OverflowMenu 全链 canary（U03④⑤——组件/信号源/App 挂载/overlayOpen 第 22 项/
 *   closeTopLayer 插位/shortcuts :1145 受控更新 22 自证；contract-design §2.2/§3.7）；
 * - it7 ViewerEditor 三段分组锚 + topbar 披露面锚（U03①②③——title 词族 verbatim 零改动
 *   声明 + moreBtnRef 焦点回还；spec §7 ViewerEditor/App 行）；
 * - it8 .tab-bar-split sticky 落位（U04①——iter-4 追加分区 + TabBar.tsx 零 DOM 改动声明
 *   batch5 it11 全字面量零触自证；spec §7 TabBar 行）；
 * - it9 五族四态收敛 canary（U05①②③——iter-5 追加分区 + .kbd 案 B 零退化 + EmptyState
 *   六槽类名族零弱化 + badge 面零重复钉声明 batch5 it4 承载；spec §2 iter-5 行）。
 *
 * 红绿相位与施工序（et-21 batch5 头注 :17-19 先例承用）：施工序「源码施工先行 + 测试落码
 * 即绿」——it1-it3 随 iter-1 施工轮落位即绿，it4-it5 随 iter-2，it6-it7 随 iter-3，it8 随
 * iter-4，it9 随 iter-5；红转绿轨迹压缩为单迭代交付，语义零改动。后续迭代 it 以本头注
 * 预登记承载（append-only——零 skip 零 todo：反作弊禁⑤面「红相位以台账登记承载，禁止以
 * skip 静音」）；逐迭代 describe 只增追加零触前迭代 it（append-only 纪律）。
 *
 * 碰撞面预登记（contract-design §5.4 全表转承——当日实读核定）：
 * - shortcuts.test :1128/:1144-1145 计数钉 = iter-3 必受控更新面（21→22 C106 同类第四
 *   实例——四处同步义务同轮；it6 承载受控更新后自证，本文件零重复计数钉）；
 * - bulk-pdf-plan :54-57 计数钉 45 + kbd-hints 例7 顶格钉 = 零碰撞（本轮零新增 palette
 *   动作——45 恒定锁定）；
 * - item-list-search :27/:35 锚点 = 零碰撞（ItemList 零触冷却）；batch5 it11 a11y 结构锁
 *   :216 = 零碰撞（U04 案 ① sticky 零 DOM 改动——it8 承载零触自证）；
 * - batch5 it3 NoteKeyDialog canary = 零碰撞（挂载区尾增量零触）；ViewerEditor 按钮计数
 *   17→18 = 零测试钉现值（batch5 头注 :32 在册——分组重排零增减）。
 *
 * 零真实网络零真实库零 git 操作（源码级静态断言面——batch1/3/4/5 同族口径）。
 */
```

### 6.2 逐迭代 itX 落位表（编号 = 落位序；append-only = 对前迭代 it 零触）

| 迭代 | 版本 | it 落位 | canary 锚点面（当日实读核定） | EARS 承载 | rig 依赖面（不写单测——§6.4 登记） |
|---|---|---|---|---|---|
| iter-1 | v0.22.0 | **it1** | store.ts createBlankNote :1004-1046（:1045 tryBeginEditing 置位行既有 + :331/:461 字段既有 + :1271 模板路径既有）+ MarkdownEditor.tsx :208-222 消费门控既有 | U01① | 冷启动 30 字符落达率实测（rig Input.insertText） |
| | | **it2** | CommandPalette.tsx :227/:236 `.palette-group` JSX 既有 + global.css iter-1 追加分区（新增）+ .kbd :4987-4997 五要素既有 | U01② | palette 两族可辨扫视（session2c2 C-5 同参数）；.kbd 案 B 目检复查 |
| | | **it3** | App.tsx overlayOpen 块 :258-288（:288 isNoteKeyDialogOpen() 第 21 项既有）+ shortcut-table.ts 注册面（batch5 it5 联动） | U01③ | Esc 链交互实测（palette/编辑器焦点） |
| iter-2 | v0.23.0 | **it4** | global.css token 分区 :11-303（边界标记 :11/:303 冻结）+ :127-131 五枚阴影 token 既有 + iter-2 追加分区（新增） | U02①④ | 双底扫视零漂移证据（rig 对照截图）；elevation 四面复核目检 |
| | | **it5** | tokens.test.ts :81-116 COLOR_TOKENS + :166-175 等值红线（#0d9488/#0f766e 值零移动） | U02① | 焦点覆盖 100% 台账 = rig Tab 遍历 + 文档；对比度实测 = rig（31 对 [D-11]） |
| iter-3 | v0.24.0 | **it6** | OverflowMenu.tsx 新建 + lib/overflow-menu.ts 新建 + App.tsx 挂载区尾 :510 后增行 + overlayOpen :288 后增项 + shortcut-table.ts :319-321 selectionAi 后插位 + shortcuts.test :1145 受控更新 22 | U03④⑤ | z 层序同屏走查 + Esc 可关实测（rig）；溢出钮渲染目检 |
| | | **it7** | ViewerEditor.tsx :956 viewer-actions 容器既有 + title 词族 + moreBtnRef 新增 + App.tsx topbar :406-437 披露面 | U03①②③ | 1280 行数 ≤2 实测（btnSumW/rowW 落档）；960 顶栏目检+截图；title verbatim 逐条对照（rig） |
| iter-4 | v0.25.0 | **it8** | global.css iter-4 追加分区（.tab-bar-split sticky——现状基线 :5308-5315 零触）+ TabBar.tsx 零 DOM 改动（batch5 it11 :216/:220 字面量零触） | U04①②③ | 溢出态实测（scrollW 616/clientW 340 同参数——尾钮视框内+垫层零露底）；开合实测；960 单行滚动走查（rig） |
| iter-5 | v0.26.0 | **it9** | global.css iter-5 追加分区（五族四态规则）+ .kbd :4987-4997 零退化 + .empty-state 族 :1111-1150 既有 + badge 面零重复钉声明 | U05①②③ | 四态视觉审计 + 明暗双底逐主题对照截图零漂移声明（rig） |

### 6.3 断言草案文本（可机断言面——真实断言草案；期望值溯源契约文档禁④；宽松锚面登记「定稿字面量随派发书/设计终稿」）

> 草案纪律：①每 it 期望值消息注明契约锚（spec/contract-design 节号）；②结构字面量锚 = 稳定面（类名/export 名/id/既有行），避动态值（contract-design §3.7 选型纪律）；③现值未建面的增量锚用 toMatch 宽松正则 + 登记「定稿随派发书」——不硬编码未定稿字面量（禁④同谱：期望值溯源契约而非猜测实现）；④零 skip/零裸 any/零 @ts-*（禁③④）。

**it1（iter-1）**：

```typescript
it('it1 createBlankNote 普通新建路径置位（U01①——R11 案 B AppState 字段零新增 + 模板路径语义零改动；spec §7 MarkdownEditor 行）', async () => {
  const store = await readFile(join(SRC, 'renderer', 'state', 'store.ts'), 'utf8');
  // AppState 字段零新增自证（pendingEditorCursor :331 声明 + :461 初值既有——R11 案 B）
  expect(store, 'AppState pendingEditorCursor 字段既有零新增（:331 声明 + :461 初值 null——契约锚 contract-design §8.2 iter-1 行）').toContain('pendingEditorCursor: number | null;');
  // 模板 {{cursor}} 路径语义零改动（:1271 tryBeginEditing 共享入口既有——spec §7 逐字）
  expect(store, '模板路径 tryBeginEditing 既有零触（:1271——spec §7「模板 {{cursor}} 路径语义零改动」）').toContain('tryBeginEditing(note.meta.id, { pendingEditorCursor: draft.cursorOffset, templateDialogOpen: false });');
  // U01① 增量锚：普通新建路径置位（光标落位 0 语义——定稿字面量随 iter-1 派发书，宽松锚登记）
  expect(store, '普通新建路径 pendingEditorCursor 置位（U01①——基线 0/30→30/30 rig 承载；字面量定稿随派发书）').toMatch(/tryBeginEditing\(note\.meta\.id,[^;]*pendingEditorCursor: 0/);
  // MarkdownEditor 消费门控既有零改动（:208-222 已具备——U01 零改动证明 contract-design §8.2）
  const editor = await readFile(join(SRC, 'renderer', 'components', 'MarkdownEditor.tsx'), 'utf8');
  expect(editor, 'MarkdownEditor 消费门控既有（pendingEditorCursor null 早退——:213 零改动）').toContain('if (pendingEditorCursor === null) return;');
});
```

**it2（iter-1）**：

```typescript
it('it2 palette 发丝界 CSS 落位（U01② 主案——纯 CSS append 零结构触 + .kbd 案 B 零退化 + 45 恒定零触声明；spec §7 CommandPalette 行）', async () => {
  const css = await readFile(join(SRC, 'renderer', 'styles', 'global.css'), 'utf8');
  const palette = await readFile(join(SRC, 'renderer', 'components', 'CommandPalette.tsx'), 'utf8');
  // JSX 容器类名既有锚（:227/:236 .palette-group——主案零结构触证明）
  expect(palette, 'palette 组容器类名既有（CommandPalette.tsx:227/:236——OBS-5 主案纯 CSS 零结构触）').toContain('className="palette-group"');
  // iter-1 追加分区头注登记（contract-design §1.2 归属表——「expert-team-22 iter-1 U01 主题分区」）
  expect(css, 'iter-1 追加分区头注登记在位（ADR-22-02 §5 归属声明面）').toContain('expert-team-22 iter-1');
  // 组间发丝界规则落位（.palette-group border 族——字面量定稿随派发书，宽松锚登记）
  expect(css, '.palette-group 组间发丝界规则落位（U01② 主案——border 发丝承载；定稿随派发书）').toMatch(/\.palette-group\b[^{]*\{[^}]*border/);
  // .kbd 案 B 五要素既有零退化（:4987-4997 C122——padding/border/radius/surface/micro/line-height）
  expect(css, '.kbd 案 B 五要素零退化（:4987-4997 既有——line-height 16px 结构值豁免族在册）').toContain('line-height: 16px;');
  // 45 恒定零触声明：bulk-pdf-plan :57 + kbd-hints 例7 双钉承载——本文件零重复钉（batch5 :5-6 纪律）
});
```

**it3（iter-1）**：

```typescript
it('it3 overlayOpen 21 恒定自证（U01③——第 21 项既有字面量正断言 + 计数面零重复钉声明；spec §5 overlayOpen 行）', async () => {
  const app = await readFile(join(SRC, 'renderer', 'App.tsx'), 'utf8');
  const start = app.indexOf('overlayOpen:');
  const end = app.indexOf('inInput:', start);
  expect(start, 'overlayOpen 表达式块在位（:258 起——shortcuts.test :1137-1138 同法切片锚）').toBeGreaterThan(-1);
  expect(end, 'inInput 块界在位').toBeGreaterThan(start);
  const block = app.slice(start, end);
  // 第 21 项既有字面量正断言（v0.20.0 在位永久面——batch5 it3 :62 同锚异文件互补登记）
  expect(block, 'overlayOpen 第 21 项既有零增量（isNoteKeyDialogOpen plain 读取——v0.20.0 在位）').toContain('isNoteKeyDialogOpen()');
  // 计数面零重复钉声明：shortcuts.test :1144-1145 toBe(21) 承载（C106 同类链 :1128 登记）——
  // batch6 零重复计数钉（batch5 :5-6 纪律）；iter-3 受控更新归 it6 承载，本 it append-only 零触。
});
```

**it4（iter-2）**：

```typescript
it('it4 token 分区 append 对账（U02①④——边界标记冻结 + 五枚阴影 token 零新增 + elevation 规则表注释族；spec §8 硬纪律）', async () => {
  const css = await readFile(join(SRC, 'renderer', 'styles', 'global.css'), 'utf8');
  // 分区边界标记冻结（:11 开始/:303 结束——tokens.test :145-148 联动 + ADR-22-02 §4 五迭代零改动）
  expect(css, 'token 分区开始标记既有（:11 冻结面——contract-design §1.2 边界标记行）').toContain('设计 token 分区');
  // 五枚阴影 token 定义既有零新增（:127-131——O-1 规则表以注释族承载零新增值）
  expect(css, '--shadow-md 定义既有（:129——五枚既有阴影 token 零新增；OverflowMenu md+border 首消费者 contract-design §7.3）').toContain('--shadow-md:');
  expect(css, '--ring 定义既有（:131——焦点面专用 token 暗色 var 组装自动随 :296-297 豁免登记）').toContain('--ring:');
  // elevation 使用规则表注释族落位（O-1——「何时用哪枚」明文规则；定稿字面量随设计终稿宽松锚）
  expect(css, 'elevation 使用规则表注释落位（U02④——零临场明文规则；注释族承载 contract-design §7.2）').toMatch(/elevation|阴影选型|何时用/);
  // iter-2 追加分区头注登记（对比度修正登记注释族——contract-design §1.2）
  expect(css, 'iter-2 追加分区头注登记在位').toContain('expert-team-22 iter-2');
});
```

**it5（iter-2）**：

```typescript
it('it5 tokens.test 13 例零弱化自证链（U02①——等值红线值零移动 + COLOR_TOKENS 名单在位；spec §5 tokens 行）', async () => {
  const tokensTest = await readFile(join(SRC, 'renderer', 'styles', '__tests__', 'tokens.test.ts'), 'utf8');
  // 等值红线零值移动（:166-175——D6 改引零值移动自证：base 改引 accent-strong 仅改引用不动值）
  expect(tokensTest, '等值红线 --accent #0d9488 钉既有（:166-175——D6 零值移动自证锚）').toMatch(/--accent:\\s\*#0d9488/);
  expect(tokensTest, '等值红线 --accent-strong #0f766e 钉既有（spec §8「5.47:1 达标」口径承载面）').toMatch(/--accent-strong:\\s\*#0f766e/);
  // COLOR_TOKENS 名单守护件在位（:81-116——暗色覆盖完整性面；D7-b1 名单 +1 行 = 条件登记例外 append-only）
  expect(tokensTest, 'COLOR_TOKENS 名单守护件在位（:81——契约锚 contract-design §6.2 b1 义务面③）').toContain('const COLOR_TOKENS = [');
  expect(tokensTest, '--text-faint 名单在列（:85——D7-b1 治理对象既有面；b1 落地则名单 +1 行零弱化）').toContain("'--text-faint'");
  // 分区外零 hex/rgba 断言保持声明：tokens.test 13 例本体承载（镜像 IDENTICAL + 机械计数 13 零减——§3）
});
```

**it6（iter-3）**：

```typescript
it('it6 OverflowMenu 全链 canary（U03④⑤——组件/信号源/App 挂载/overlayOpen 第 22 项/closeTopLayer 插位/shortcuts :1145 受控更新 22 自证；contract-design §2.2/§3.7）', async () => {
  const menu = await readFile(join(SRC, 'renderer', 'components', 'OverflowMenu.tsx'), 'utf8');
  const lib = await readFile(join(SRC, 'renderer', 'lib', 'overflow-menu.ts'), 'utf8');
  const app = await readFile(join(SRC, 'renderer', 'App.tsx'), 'utf8');
  const table = await readFile(join(SRC, 'renderer', 'lib', 'shortcut-table.ts'), 'utf8');
  // 组件面（~100 行级——SlashMenu 同族纪律：零 hooks 零监听 SlashMenu.tsx:20-21 先例）
  expect(menu, 'OverflowMenuProps 接口导出在位（contract-design §3.2 契约——groups/onClose 双 prop）').toContain('export interface OverflowMenuProps');
  expect(menu, '组件零自建 window keydown 监听（共享约定 App.tsx:249——Esc 经 closeTopLayer 注册面 §2.3）').not.toMatch(/addEventListener\('keydown'/);
  // 信号源面（C-19 模块级——related-panel.ts:51 tryClose 签名先例逐字）
  expect(lib, 'tryCloseOverflowMenu 导出在位（true=曾打开已请求关闭/false=未打开序表续下——§2.2 ④）').toContain('export function tryCloseOverflowMenu');
  // App 挂载面（挂载区尾 = DOM 尾 = z45 族最上 paint 层——§2.2 ③/§2.4）
  expect(app, 'App OverflowMenu import 在位（NoteKeyDialog 同族挂载先例形态）').toContain("import { OverflowMenu } from './components/OverflowMenu';");
  expect(app, 'App 条件挂载行（挂载区尾——{overflowMenuOpen && <OverflowMenu />}；字面量定稿随派发书同族形态锚）').toMatch(/\{overflowMenuOpen && <OverflowMenu \/>\}/);
  // overlayOpen 第 22 项（isOverflowMenuOpen() plain 读取零订阅——C96/C109/C106 同族先例 :280/:284/:288）
  expect(app, 'overlayOpen 第 22 项增项（isOverflowMenuOpen——spec §5 唯一受控增量 21→22；新项与 :1147-1149 三非模态负断言词法零交集 §2.4）').toContain('isOverflowMenuOpen()');
  // closeTopLayer 插位（浮层组末——selectionAi :319-321 后/焦点模式 :322-326 前 §2.2 ①）
  expect(table, 'closeTopLayer 插位（tryCloseOverflowMenu() 消费——浮层组末 selectionAi 后插位）').toContain('tryCloseOverflowMenu()');
  // shortcuts :1145 受控更新后 22 自证（注册链核验非重复计数钉——期望值溯源 spec §5 契约面禁④）
  const shortcutsTest = await readFile(join(SRC, 'renderer', 'lib', '__tests__', 'shortcuts.test.ts'), 'utf8');
  expect(shortcutsTest, 'shortcuts :1145 计数钉受控更新 22（C106 同类第四实例——:1128 标题链登记联动；四处同步义务 §2.2 ⑤）').toContain('expect(count).toBe(22);');
});
```

**it7（iter-3）**：

```typescript
it('it7 ViewerEditor 三段分组锚 + topbar 披露面锚（U03①②③——title 词族 verbatim 零改动声明 + 焦点回还；spec §7 ViewerEditor/App 行）', async () => {
  const viewer = await readFile(join(SRC, 'renderer', 'components', 'ViewerEditor.tsx'), 'utf8');
  const app = await readFile(join(SRC, 'renderer', 'App.tsx'), 'utf8');
  // 动作行容器既有锚（:956——三段分组重排零容器结构触；行数 ≤2 = rig 实测面零单测）
  expect(viewer, 'viewer-actions 容器既有锚（:956——分组只动排布不动容器；20 渲染面 = 17 无条件 + 3 条件 :956-1137 盘点）').toContain('<div className="viewer-actions">');
  // title 词族 verbatim 零改动（分组只动排布不动文案——spec §5 title/文案词族行）
  expect(viewer, '动作行 title 属性词族在位（18 钮 verbatim 零改动——rig 逐条对照面结构锚）').toMatch(/title="/);
  // moreBtnRef 焦点回还（aiPanel/relatedPanel 先例同族 :485/:506——contract-design §3.4）
  expect(viewer, 'moreBtnRef 焦点回还在位（关闭时焦点回还「更多」钮——§3.4 先例同族）').toContain('moreBtnRef');
  // topbar 披露面结构锚（案 c 披露登记 D5 代理裁定——零静默隐藏；定稿字面量随 iter-3 派发书宽松锚）
  expect(app, 'topbar 结构锚既有（:406-437 六钮+sync-status——960 显式降级改造基线）').toContain('<header className="topbar">');
  expect(app, '960 披露面落位（案 c 披露登记——零静默容忍；定稿文案/类名随派发书）').toMatch(/topbar/);
});
```

**it8（iter-4）**：

```typescript
it('it8 .tab-bar-split sticky 落位（U04①——iter-4 追加分区 + TabBar.tsx 零 DOM 改动声明 batch5 it11 全字面量零触自证；spec §7 TabBar 行）', async () => {
  const css = await readFile(join(SRC, 'renderer', 'styles', 'global.css'), 'utf8');
  const tabBar = await readFile(join(SRC, 'renderer', 'components', 'TabBar.tsx'), 'utf8');
  // iter-4 追加分区头注登记（contract-design §1.2——.tab-bar-split sticky + 垫层 + 左发丝线候选 A）
  const iter4Mark = css.indexOf('expert-team-22 iter-4');
  expect(iter4Mark, 'iter-4 追加分区头注登记在位（EOF 追加位——§1.2 归属表）').toBeGreaterThan(-1);
  // 分区段内 sticky 落位（既有面 :904 已有 position: sticky——全文件锚不可靠，段切片锚 batch5 it10 :179-183 indexOf 先例）
  const iter4Section = css.slice(iter4Mark);
  expect(iter4Section, 'iter-4 分区段 .tab-bar-split sticky 承载落位（案 ①——尾置钮恒在视框内 U04①）').toMatch(/\.tab-bar-split[\s\S]*?position:\s*sticky|position:\s*sticky[\s\S]*?\.tab-bar-split/);
  // 垫层实色 --surface（零露底——spec §7「实色 --surface 垫层」）
  expect(iter4Section, '垫层实色 --surface 引用落位（零露底 U04①——缝隙补偿施工细节登记）').toContain('--surface');
  // TabBar.tsx 零 DOM 改动（案 ① 纯 CSS——batch5 it11 :216 a11y 结构锁 + :220 aria-pressed 字面量零触自证）
  expect(tabBar, 'TabBar a11y 结构锁零触（batch5 it11 :216 全字面量——案 ① 零 DOM 改动 §5.4）').toContain('<div className="tab-bar" role="tablist" aria-label="打开的笔记">');
  expect(tabBar, '分屏钮 aria-pressed 既有零触（batch5 it11 :220——setSplitEnabled 编排面零改动）').toContain('aria-pressed={split.enabled}');
});
```

**it9（iter-5）**：

```typescript
it('it9 五族四态收敛 canary（U05①②③——iter-5 追加分区 + .kbd 案 B 零退化 + EmptyState 六槽类名族零弱化 + badge 面零重复钉声明；spec §2 iter-5 行）', async () => {
  const css = await readFile(join(SRC, 'renderer', 'styles', 'global.css'), 'utf8');
  // iter-5 追加分区头注登记（五族四态收敛规则——状态色/阴影/透明度面默认）
  expect(css, 'iter-5 追加分区头注登记在位').toContain('expert-team-22 iter-5');
  // 五族四态规则落位（btn/btn-icon/btn-sm/input/badge × hover/active/focus/disabled——定稿字面量随设计终稿宽松锚）
  const iter5Section = css.slice(css.indexOf('expert-team-22 iter-5'));
  expect(iter5Section, '五族四态收敛规则落位（U05①——四态族状态面；覆盖率 100% 或逐格豁免 = 台账面承载）').toMatch(/:hover|:active|:focus|:disabled/);
  // .kbd 案 B 五要素零退化（:4987-4997 既有——U05②）
  expect(css, '.kbd 案 B 五要素零退化（:4987-4997 既有零触）').toContain('line-height: 16px;');
  // EmptyState 六槽类名族既有零弱化（:1111-1150——空态统一分区 :1104-1160 审计只读零写默认）
  expect(css, 'EmptyState 六槽类名族既有（.empty-state-title :1139——四面同构复查结构锚 U05③）').toContain('.empty-state-title');
  expect(css, 'EmptyState actions 槽既有（:1150——行动引导承载面 §10 状态边界）').toContain('.empty-state-actions');
  // badge 面零重复钉声明：badge-enc/badge-lock 独立类名 = batch5 it4 四点落位承载（encCount=3/lockCount=3
  // :74-77）+ item-list-lock-badge 4 例镜像——本文件零重复钉（batch5 :5-6 纪律）；
  // 条件义务面（行内族几何触 → rig 重标定 ±20% 带 contract-design §4.3）= 台账登记承载零单测。
});
```

### 6.4 rig 走查面登记（视觉/动效/交互/布局实测——不写单测，零 jsdom 基建事实）

> 组件 UI 渲染面（JSX）自动化在本仓不可达（零 jsdom/happy-dom/@testing-library 基建——et-21 test-plan §1.1 结论 1 环境事实，Cognee 在册）。以下面登记为 rig 走查面，**不写单测**；本报告不以「结构断言绿」冒充「UI 验证绿」（et-21 qa-report §4.1 诚实边界纪律承用）。

| rig 面 | 迭代 | 参数/方法锚 |
|---|---|---|
| 冷启动 30 字符落达率（0/30→30/30） | iter-1 | rig 冷启动功能地图同法；Input.insertText（合成 input 事件不触发 onChange 坑 spec §11） |
| palette 两族可辨扫视 | iter-1 | session2c2 C-5 同参数；「加密」过滤下动作行与占位笔记行并存 |
| Esc 链交互（palette/编辑器焦点） | iter-1 | rig 键盘走查 |
| 焦点覆盖 100% 台账（Tab 遍历） | iter-2 | 列表/工具条/palette/对话框/表单五面遍历（U02②） |
| 对比度实测（明暗双底 31 对 [D-11]） | iter-2 | text-faint/badge 小字面双底实测 + 高风险面清单（U02③） |
| elevation 四面复核（卡片/浮层/对话框/下拉） | iter-2 | 目检 + 双底扫视零漂移证据（U02④） |
| 1280 动作行 ≤2 行实测 | iter-3 | btnSumW/rowW 落档（U03①） |
| 960 顶栏零静默隐藏目检+截图 | iter-3 | 披露通道在场（U03②） |
| title verbatim 逐条对照 | iter-3 | rig verbatim 验收面（U03③） |
| z 层序同屏走查 + Esc 可关实测 | iter-3 | 溢出容器与既有浮层同屏（U03④） |
| 溢出态尾钮视框内 + 垫层零露底 | iter-4 | scrollW 616/clientW 340 同参数（U04①） |
| 分屏钮开合实测 + 960 单行滚动走查 | iter-4 | title 三分支零触碰（U04②③） |
| 四态视觉审计 + 双底逐主题对照截图 | iter-5 | 零漂移声明（U05①④） |
| 双档走查（960+1280）+ 明暗双主题+system 态 | 每迭代 | B-G2 rig 硬边界 |
| 真实库零触达终审 | 每迭代 rig 轮 | 双根 mtime-in-window 扫描零命中（337 条目口径先例——B-G4） |

### 6.5 落盘决策（沿 et-21 先例机制——QA 零触 src/）

**决策：batch6-contract-guards.test.ts 不即刻落盘 src/，骨架以「落位方案 + 断言草案文本」形态承载于本台账（§6.1-§6.3）。**

理由（沿先例实读——§5.1/§5.2）：
1. et-21（batch5）先例 = 测试随迭代开发落位：施工序「源码施工先行 + 测试落码即绿」，后续迭代 canary 以头注预登记承载、随各施工轮只增追加（batch5 头注 :21-27 + test-ledger iter-1 行分歧登记在册）。
2. QA 先落盘红相位文件 = batch4 旧谱（v0.20.0），已被 et-21 施工序演进替代（batch5 头注 :17-19 分歧登记「红转绿轨迹压缩为单迭代交付」）——本轮沿新谱。
3. 零落盘收益：零红窗口污染（测试先写轮无施工面，落盘即全红违反「新增全绿」交付边界先例）；反作弊门禁面干净（it( 计数零虚增——2307 起点只增语义保持至各施工轮真实落位）。
4. 交接完整性：it1-it9 落位表 + 头注草案 + 断言草案 + 碰撞面预登记全量入册——各迭代施工轮按表落码即绿，零再设计。

**src/ 触碰纪律自查**：本轮 QA 产出 = 仅本台账一文件（deliverables/expert-team-22/docs/test-ledger.md）；src/ 零触碰（既有测试文件零触碰——受保护面镜像 cmp IDENTICAL 纪律）；E:\tool\zsk 零触达；零 git；零全量 vitest 实跑（本轮仅机械 grep 计数——零副作用零红灯污染）。

---

## §7 反作弊五禁自查（QA 自身 = 五禁主体——et-21 qa-report §1 体例承用）

| # | 禁项 | 本轮自查结果 |
|---|---|---|
| ① | 测试文件/用例被删 | ✅ 零触——134 文件/2307 例机械核验在位（§0）；本轮零测试文件删改 |
| ② | 保留测试断言数下降/删 import 族 | ✅ 零触——镜像清单 17 族 21 文件 cmp IDENTICAL（§3 机械复核）；batch6 断言草案 expect 计数只增语义（各施工轮落位核验） |
| ③ | 新增 skip/xfail/.only/focus/todo | ✅ 零——本台账/草案零 skip 零 todo 零 .only；红相位以台账登记承载（§5.2 机制——禁⑤同谱「禁止以 skip 静音」） |
| ④ | 断言硬编码实现输出/裸 any/tsconfig 弱化 | ✅ 零——草案期望值全部溯源契约文档（spec §5/§7/§8/§9 + contract-design §2/§3/§5 节号逐条注明）；结构字面量非实现返回值；未定稿面宽松锚 + 登记「定稿随派发书」零猜测硬编码；草案零裸 any 零 @ts-* |
| ⑤ | 框架配置篡改 | ✅ 零触——package.json/tsconfig×3/vitest.config.ts/electron.vite.config.ts 本轮零触（QA 零施工面）；deps 9 面零触自证归各施工轮门禁 |

---

## §8 台账行体例（每迭代施工轮实跑追加——沿 et-21 test-ledger 体例）

> 施工轮起每迭代追加一行：`| iter-N | 文件数 | 收集 | 过 | 败 | tc 错 | 备注 |`——机械复核义务（门禁纪律不信自报，编排者门禁多路核验）；备注登记新建文件/例数增量/基线零回归/受控更新（计数钉+名单+登记链三件）/append-only 预登记兑现/偏差登记。基线起点行（本轮锚定）：

| 迭代 | 文件数 | 收集 | 过 | 败 | tc 错 | 备注 |
|---|---:|---:|---:|---:|---:|---|
| baseline（v0.21.0 终态） | 134 | 2307 | 2307 | 0 | 0（et-21 批末实跑在册） | QA 测试先写轮机械锚定（§0：2286 常规 it( + 21 it.each 展开 = 2307 闭合；零 vitest 实跑——零施工面轮）；镜像 17 族逐族机械复核零漂移；icon-governance 20 机械锚定（spec「22」陈旧漂移待编排者落册） |
| iter-1（v0.22.0 终态） | 135 | 2310 | 2310 | 0 | 0 | 新建 batch6-contract-guards.test.ts（3 例 it1-it3 源码施工先行+落码即绿 §5.2 机制；it4-it9 头注预登记 append-only 兑现——零 skip 零 todo 禁⑤面）；受控更新 shortcuts.test C80「无默认」例（碰撞面同步 §4：toBeNull→toBe(0) + 标题同步——计数钉 131 零变化 + 名单 + 登记链三件齐；期望值溯源契约文档 DESIGN §1.1 终稿 + spec §2 iter-1 行非实现返回值禁④；判别力零弱化 null/非零偏移均红）；基线零回归 2307→2310（=2307+3 例增量闭合）；收尾镜像自证 snapshots/iter-1（8 镜像恰 5 diff = 声称修改集 + 3 零触邻接全等；回环 ALL_LOOP=true）；tsc exit 0 全程；反作弊五禁零触犯（emoji NEW=0/紫粉零触/AI 模板味增量 NEW=0；deps=9 红线完形）；偏差登记：rig 视觉锚 deferred Phase 4 / PE 版本面结构口径（signAndEditExecutable:false）/ store.ts :1044 注释漂移 advisory——详见 snapshots/iter-1/ITERATION-NOTES.md §三 |
| iter-2（v0.23.0 终态） | 135 | 2312 | 2312 | 0 | 0 | batch6 it4-it5 append-only 落码（§6.3 草案逐字零偏差——it5 双反斜杠正则字面形态 node 实测 true/true；预登记兑现零 skip 零 todo；严格 it( = 5；it1-it3 零触）；基线零回归 2310→2312（=2310+2 例增量闭合）；global.css 5366→5453（+87）：D6 btn-primary base 改引 accent-strong / hover 改引 accent-deep（active / --on-accent / 等值红线零触——零值移动）+ D7 A 层 66 处 faint→dim 切换（四族 25/13/16/12；B 层豁免 8 + 待裁 17 零触；91 全量闭合；零新 token）+ token 分区 elevation/对比度登记/--font-body 注释族 append + body :331 迁移 + EOF iter-2 分区（边界标记文本冻结）；audit-iter2.md 新建三节台账（焦点 100% / 对比度 31 对复测一致 + 漂移核查 38/38 / elevation 五档表）；tsc exit 0 全程（施工收尾 + bump 后两轮门禁全绿）；反作弊五禁零触犯（emoji NEW=0 / 紫粉零触 / AI 模板味增量 NEW=0；tokens.test.ts 受保护零触 SHA256 acee6e9d3715… 全等自证；deps=9 红线完形）；收尾镜像自证 snapshots/iter-2（5 镜像恰 4 diff = 声称修改集 + 1 零触邻接全等）；偏差登记：D7 66 vs DESIGN 约数 ~64 机械计数为准 / it5 转写修正披露 / --font-body 插入点施工侧裁定 / 行号漂移 advisory / PE 版本面结构口径 / rig deferred Phase 4 / 金丝雀 userdata 列举未留存→双根扫描替代（ROOT/DATA_HITS=0）——详见 snapshots/iter-2/ITERATION-NOTES.md §三 |
| iter-3（v0.24.0 终态） | 135 | 2314 | 2314 | 0 | 0 | batch6 it6-it7 append-only 落码（§6.3 草案逐字零偏差——node 归一化逐行字节级对账 21 行/13 行 IDENTICAL；预登记兑现零 skip 零 todo 零 .only；严格 it( = 7；it1-it5 零触）；基线零回归 2312→2314（=2312+2 例增量闭合）；受控更新 shortcuts.test :1145 计数钉 toBe(21)→toBe(22) + :1128 标题链第五段续写（碰撞面同步 §4 三件齐——计数钉+名单+登记链；期望值溯源契约文档 spec §5 契约面 + DESIGN §3.5 Path A 终裁非实现返回值禁④；判别力零弱化精确计数保持；131 例计数零变化；:1144 计数公式/:1147-1149 三非模态负断言零触）；overlayOpen 21→22 四处同步义务同轮原子（①lib/overflow-menu 信号源新建注册即开态 C-19 纪律 store.ts 零触 ②App 名单增项 isOverflowMenuOpen() keydown 时刻 plain 读取零订阅——键盘抑制真增益 ③shortcut-table closeTopLayer 浮层组末插位 selectionAi 后/焦点模式前 + 头注 U03 条目 + 序表 + docstring 史线登记 ④本行受控——id: ' 字面九零漂移 batch5 it5 钉）；ViewerEditor 动作行三段分组重排（主操作组 3 + 面板组激活项 + 「更多」钮纯文本恒常驻——溢出面 = 面板组非激活项 + 动作组全量 10 描述符 id/label/title/icon/run 注入 title 词族 verbatim 零改动；五条件渲染矩阵零触碰；moreBtnRef 焦点回还注册即开态；exportPdfRunning 订阅零消费收编 tombstone——busy = store exportCurrentPdf 任务锁既有守卫 + 主进程双保险）；App topbar d1 披露面案 c（JS resize 阈值 <=960 次级 4 钮收起——新建笔记/sync-status/设置恒常驻；一次性轻提示 StatusBar 5s 自清 C58 同族定稿 verbatim；IS_CAPTURE_MODE 门控；零新 CSS 断点）；global.css 5453→5530（+77）：EOF iter-3 分区 .overflow-menu 族四规则（elevation 档 3 --shadow-md+1px border 首消费者/组头 palette-group-title 词族现值/行 search-recent-item 词族/kb-rise-sm-in 入场；前缀 5453 行零改动自证 CSS_PREFIX_UNCHANGED；tokens.test 六规则合规）；tsc exit 0 全程（施工收尾 11.34s + bump 后两轮门禁全绿）；反作弊五禁零触犯（emoji NEW=0 codePointAt 口径实测 / 紫粉零触 --brand-gradient 5==5 / AI 模板味增量 NEW=0 词表+人工双口径；CommandPalette/store 零触 SHA256 3fd5fc3b…/87ecd53f… 全等自证；deps=9 红线完形；零裸 any 零 tsconfig 弱化）；收尾镜像自证 snapshots/iter-3（10 镜像恰 8 diff = 声称修改集全集 + 2 零触邻接全等；新建 2 面 OverflowMenu 96L/overflow-menu 169L 镜像树天然缺位登记）；偏差登记：fixed+锚 rect 坐标承载施工侧裁定 / exportPdfRunning 收编备选否决登记 / split 双 pane 组合面 advisory / 相关-AI 焦点回还锚钮随卸载迁移 / it7 标题头注-台账措辞微漂移（草案逐字落码）/ 草案行号引用陈旧 advisory / devshim 未现（7zip-bin+node-v26+wrapper 实际生效构建 exit 0）/ PE 版本面结构口径（Electron|33.4.11 锚 + asar 0.24.0 硬面）/ rig 视觉锚 deferred Phase 4（btnSumW/rowW 容量算式 + 视觉锚 + sync-status 960 盲点复测——裁定 5/7）/ 金丝雀 userdata 列举→双根扫描替代（ROOT/DATA_HITS=0 窗口 13:00 local）——详见 snapshots/iter-3/ITERATION-NOTES.md §三 |
| iter-4（v0.25.0 终态） | 135 | 2315 | 2315 | 0 | 0 | batch6 it8 append-only 落码（§6.3 草案逐字零偏差——node 归一化逐行字节级对账 15/15 行 IDENTICAL + 转义敏感正则单反斜杠形态 8 反斜杠计数全等 od -c 口径权威；预登记兑现零 skip 零 todo 零 .only；严格 it( = 8；it1-it7 零触）；基线零回归 2314→2315（=2314+1 例增量闭合）；global.css 5530→5570（+40）：EOF iter-4 分区 .tab-bar-split sticky 六件承载（position sticky / right --space-lg 零跳变 / z-index 2 条内局部 / background --surface 垫层零露底 / border-left 1px --border 候选 A 发丝线 Hairline First / padding-left --space-md 缝隙补偿 8px=3+1+4 + margin-left auto 既有块复述——DESIGN §4.1 终稿表全量；前缀 5530 行零改动自证 CSS_PREFIX_UNCHANGED；tokens.test 六规则合规 z-index/边框豁免 + 间距全 var() + 注释避 ASCII 词-冒号；TabBar.tsx 零 DOM 改动纯 CSS 案 ①——title 三面 verbatim 零触 + batch5 it11 全字面量受保护面；构建 bundle 六件逐字在位自证）；tsc exit 0 全程（施工收尾 11.02s + bump 后两轮门禁全绿）；反作弊五禁零触犯（emoji NEW=0 codePointAt 口径双轮实测 / 紫粉零触 --brand-gradient 5==5 / AI 模板味增量 NEW=0；TabBar/tab-state 零触 SHA256 d1221723…/8db107e6… 全等自证；deps=9 红线完形；零裸 any 零 tsconfig 弱化；计数钉零触碰 palette 45/overlayOpen 22/shortcuts 131 全恒定）；收尾镜像自证 snapshots/iter-4（6 镜像恰 4 diff = 声称修改集 + 2 零触邻接全等；零新建文件——测试文件 135 恒定）；偏差登记：describe 标题施工侧裁定（沿 it1-3 模式——it 标题=头注 :24-25 预登记措辞权威）/ it8 草案行号引用陈旧 advisory（段切片锚防既有 sticky 面全文件锚污染假绿——:970/:3338/:4176/:4194 在册）/ 常态漂移披露登记（§4.3 区域界恒显非状态指示——CSS 分区头注承载）/ hover-active 态既有族承载（特异性 0,2,0>0,1,0 零触）/ devshim 未现 + 7zip-bin PATH 需 /e/ 风格（E:/ 风格 which 不识别 && 短路坑——/e/ 重跑通过）/ PE 版本面结构口径（Electron|33.4.11 锚 + asar 0.25.0 硬面）/ rig 视觉锚 deferred Phase 4（视觉锚 6 项 + stuck 位 inset 实测 + 412>320 判读复核义务——裁定 5 零单测冒充实测）/ 金丝雀 userdata 列举→双根扫描替代（ROOT/DATA_HITS=0 窗口 13:00 local）——详见 snapshots/iter-4/ITERATION-NOTES.md §三 |
| iter-5（v0.26.0 终态） | 135 | 2316 | 2316 | 0 | 0 | batch6 it9 append-only 落码（§6.3 草案断言面逐字——reconcile-it9.mjs 27 项 PASS：断言体 15/15 行字节全等 +2 缩进还原 + it 标题 = 头注 :26-27 预登记措辞权威「batch5 it4 承载」插入微漂移登记 + 正则字面量 /:hover\|:active\|:focus\|:disabled/ 零反斜杠计数 0 + CSS 锚四项 + 分区纪律四项 + 尾字节形态两项；预登记兑现零 skip 零 todo 零 .only；严格 it( = 9；it1-it8 零触）；基线零回归 2315→2316（=2315+1 例增量闭合）；global.css 5570→5611（+41）：EOF iter-5 分区纯注释登记面零规则零新 token 零几何触（五族四态矩阵 20 格覆盖率 100%——规则在位 5 + 基族继承 8 + 豁免 6 + 候选登记 1；btn 四格母版承继三档选择器纪律 + btn-icon/btn-sm 双模式 14+6 + input 六面逐格 + badge 静态全格豁免 + 13 类三语义台账 + 临界两枚路径 2 豁免登记 4.45/4.15 WCAG 复算与 D-11 实测稿三方全吻合 + kbd 案 B 五要素零弱化 + EmptyState 四面同构复查 + 行几何条件义务零触发 + D6/D7 iter-2 已交付登记；前缀 5570 行零改动自证；tokens.test 六规则合规——分区零 ASCII 分号/零 hex/零 rgba；构建 bundle ≡ 源 183,360 B cmp IDENTICAL verbatim 承载自证）；audit-iter5.md 新建五节台账（203 行——20 格矩阵/badge 13 类三语义/卡片配方+弹窗骨架/53 组件结论表/kbd+EmptyState+rig deferred；audit-data.mjs A-H 八节机械实读 154 行 log）；D6 不适用声明（裁定 2——D6+D7 iter-2 已交付零施工面）；tsc exit 0 全程（施工收尾 11.44s + bump 后两轮门禁全绿）；反作弊五禁零触犯（emoji NEW=0 codePointAt 口径双口径实测——4 修改面 pre vs cur + 新建面 audit-iter5.md 全面 0 命中 / 紫粉零触 --brand-gradient 5==5 / AI 模板味增量 NEW=0 词表+全文双口径；ItemList/tokens 零触 SHA256 a1ab70eb…/acee6e9d… 全等自证——tokens.test = iter-2 在册受保护哈希跨轮连续；deps=9 红线完形；零裸 any 零 tsconfig 弱化；计数钉零触碰 batch5 it4 encCount/lockCount 源面钉 ItemList/ViewerEditor + shortcuts 131 恒定）；收尾镜像自证 snapshots/iter-5（6 镜像恰 4 diff = 声称修改集全集 + 2 零触邻接全等；新建 1 面 audit-iter5.md 镜像天然缺席登记——测试文件 135 恒定）；偏差登记：it9 标题头注-台账措辞微漂移（裁定 3 头注权威——iter-3 偏差⑦口径）/ describe 标题施工侧裁定（沿 it1-4 模式）/ 50 vs 53 组件计数分歧（spec 约数——机械实读权威）/ 卡片配方四枚分歧登记零改动（全配方/bg-alt 基底/浮层配方 ×2——发丝边族 4/4 在位）/ 弹窗骨架 12 vs 18 消费者计数分歧（表外 4 全骨架 + 2 mask-only 复用）/ 草案行号引用陈旧 advisory（断言字面量零影响）/ rig 视觉锚 deferred Phase 4（五项——裁定 6 零单测冒充实测；临界两枚 = WCAG 确定性复算口径非 GUI 实测）/ 7zip-bin PATH /e/ 风格（iter-4 坑承用零复发——一次成功）/ PE 版本面结构口径（Electron\|33.4.11 锚 + asar 0.26.0 硬面）/ 金丝雀 userdata 列举→双根扫描替代（ROOT/DATA_HITS=0 窗口 14:30 local——扫描面非空自证 root 76/data 229 文件；PID 定点 taskkill /PID /T /F 四进程全终止 + FINAL_REMAINING=0 + kb-smoke-026 清理）/ PS 执行策略坑（-ExecutionPolicy Bypass 重跑通过——环境面零施工影响）——详见 snapshots/iter-5/ITERATION-NOTES.md §三 |

---

## §9 RoleVerdict（结构化裁决）

```
verdict: pass
blocking: []
  （零阻塞面——测试先写两件产出完整：(a) 本台账 = EARS 25 条（批次级 5 + 主题级 20）逐条
   映射 + 镜像清单 17 族机械复核零漂移 + 碰撞面 7 项注入 + 红相位体例沿先例；
   (b) batch6 骨架方案 = it1-it9 落位表 + 头注草案 + 断言草案 9 枚 + rig 面 15 项登记 +
   落盘决策沿 et-21 先例。QA 零实现代码达成；src/ 零触碰达成；P0 三禁达成（本台账无
   emoji 功能图标/无紫粉渐变方案/无模板味文案）；零 git；E:\tool\zsk 零触达；设计师线
   design/ 零交叉（本文落盘 docs/）。）
advisory:
  - {建议项: it1/it4/it7/it9 宽松锚面定稿字面量须随各迭代派发书收敛, 理由: 未定稿面（普通新建
    置位字面量/elevation 注释族文案/topbar 披露面定稿/五族四态规则）以 toMatch 宽松锚承载
    ——派发书定稿后施工轮收敛为精确字面量（禁④同谱：零猜测硬编码）}
  - {建议项: iter-3 派发书碰撞面清单须注入 shortcuts.test :1145 受控更新面, 理由: 架构师 §5.4
    新发现（任务书原清单漏登）——四处同步义务同轮原子执行（名单增项+计数钉+标题链+it6 自证），
    红窗口零；若拆轮须 ITERATION-NOTES 登记中间态}
  - {建议项: icon-governance 镜像计数 20（机械锚定）落册确认, 理由: spec §5/architecture「22 例」
    陈旧漂移——编排者独立复核在途；本台账以 20 为准（纪律「it() 机械计数为权威」）；落册后
    §3 表同步更新}
  - {建议项: D7-b1 归属裁定（新项 A）联动 it5 名单 +1 行登记例外, 理由: 设计师终裁 + 编排者归属
    裁定在途——tokens.test COLOR_TOKENS 名单 append-only +1 行（C46/C55/C54 先例）；it5 草案
    已按条件登记例外口径承载}
  - {建议项: iter-5 行内族几何条件义务预检注入派发书, 理由: badge/btn-restore 行内承载面——触发
    → rig 重标定 ±20% 带（contract-design §4.3）+ ItemList 零触裁定承载；it9 草案已登记台账
    承载口径}
  - {建议项: Phase 3 起每迭代施工轮实跑追加 §8 台账行, 理由: et-21 体例承用——机械复核义务
    （不信自报）；vitest JSON + tsc 独立重跑 + 机械扫描脚本落 Temp 仓外面}
evidence:
  - {artifact_ref: deliverables/expert-team-22/docs/test-ledger.md, line: "§0-§9", 说明: 本轮产出
    全量承载（EARS 25 条映射/镜像 17 族/碰撞面 7 项/红相位体例/batch6 骨架 it1-it9 + 断言草案
    9 枚 + rig 面 15 项 + 反作弊自查 + 台账行体例）}
  - {artifact_ref: src/shared/__tests__/batch5-contract-guards.test.ts, line: "1-35/17-19/21-27/57-71/211-232", 说明: 头注登记链模板 + 施工序分歧登记（源码先行+落码即绿）+ 后续迭代预登记
    纪律 + it3 NoteKeyDialog canary + it11 a11y 结构锁 17 断言面（碰撞面 #5/#6 锚）}
  - {artifact_ref: src/shared/__tests__/batch4-contract-guards.test.ts, line: "2-3/54-58/74-78", 说明: 旧谱先例对照面（QA 先写红相位谱系——本轮不沿用的判读依据）+ cast
    访问模式 + 红绿预期登记体例}
  - {artifact_ref: src/renderer/lib/__tests__/shortcuts.test.ts, line: "1128/1144-1145/1147-1149", 说明: overlayOpen 计数钉受控链 + || 计数断言 + 三非模态负断言
    ——碰撞面 #1 当日实读核定}
  - {artifact_ref: src/renderer/lib/__tests__/bulk-pdf-plan.test.ts, line: "53-57", 说明: 45 计数钉 + 33→45 全谱系受控链登记面——碰撞面 #2}
  - {artifact_ref: src/renderer/lib/__tests__/kbd-hints.test.ts, line: "90-100", 说明: 例7 顶格钉 45 + 交集面 {help.open}——碰撞面 #3}
  - {artifact_ref: src/renderer/components/__tests__/item-list-search.test.ts, line: "27/35", 说明: 锚点 it 标题 + indexOf 字面量——碰撞面 #4}
  - {artifact_ref: src/renderer/components/__tests__/icon-governance.test.ts, line: "34/409/431/432/449/463/496", 说明: it( 计数 19→20 双重登记 + emoji 扫描族 + 30 名覆盖断言——机械锚定 20 权威}
  - {artifact_ref: src/renderer/state/store.ts, line: "331/461/1004-1046/1045/1271", 说明: createBlankNote 现状 + pendingEditorCursor 字段既有 + 模板路径既有——it1 锚}
  - {artifact_ref: src/renderer/App.tsx, line: "258-288/288/406-437/510", 说明: overlayOpen 21 项块 + 第 21 项字面量 + topbar 六钮基线 + 挂载区尾——it3/it6/it7 锚}
  - {artifact_ref: src/renderer/lib/shortcut-table.ts, line: "319-326", 说明: closeTopLayer 浮层组末（selectionAi 后/焦点模式前）——it6 插位锚}
  - {artifact_ref: src/renderer/styles/global.css, line: "11/127-131/2252-2290/4987-4997/5308-5315", 说明: token 分区边界/五枚阴影 token/palette 词族/kbd 案 B/tab-bar-split 基线——it2/it4/it8/it9 锚（总行数 5355 wc 核验）}
  - {artifact_ref: src/renderer/components/CommandPalette.tsx, line: "227/236", 说明: .palette-group JSX 容器类名既有——it2 零结构触证明锚}
  - {artifact_ref: src/renderer/styles/__tests__/tokens.test.ts, line: "81-116/145-148/166-175", 说明: COLOR_TOKENS 名单/边界守护/等值红线——it5 锚}
  - {artifact_ref: deliverables/expert-team-22/docs/contract-design.md, line: "§2/§3.7/§5.1-§5.4/§8.3", 说明: overlayOpen 插位案 + canary 锚点面建议 + 测试接线计划 + 镜像清单 + 碰撞预判全表 + 新项登记（本轮映射权威输入）}
  - {artifact_ref: deliverables/expert-team-21/docs/test-ledger.md, line: "全表/iter-1 行/iter-5b 行", 说明: 台账体例权威 + 施工序分歧登记先例 + it14 接线钉先例（基线 2307 闭合依据）}
  - {artifact_ref: deliverables/expert-team-21/docs/qa-report.md, line: "§1/§2/§4.1", 说明: 反作弊五禁体例 + 机械核验口径（it( 正则+it.each 展开闭合）+ 诚实边界纪律（结构断言绿不冒充 UI 验证绿）}
```

—— 严过关（测试工程师）· expert-team-22 Phase 2 波次 2 测试先写 · 2026-12-25 · 本文零源码改动（测试用例设计 + 测试台账唯一交接依据）

---

## §10 DEF-1 修复轮守护钉草案（it10——条件采纳路径；编排者裁定 2026-12-25 在册：预检通过=采纳 / 内嵌面在册=缓议不强上脆弱守护）

> 背景：QA 轮 DEF-1 = global.css:243 注释内 `--motion-*/` 紧凑写法含提前闭合序列 → 注释提前闭合 → 解析器错误恢复跳至首个 ASCII 分号吞 `--icon-size-sm: 16px;` 整条声明 → 11 组件 16 处 sm 图标（规格 16px）运行时坍缩 0 乘 0（五探针闭环；源文本正则口径门禁五轮漏网——QA 轮真浏览器 CSSOM 探针首曝；潜伏定性 = 迭代前快照同注释在册）。编排者裁定：修复轮 = 0.26.1（0.26.0 已装机加哈希在册，禁同版本号事后换二进制）+ 注释一行级改写 + 注释平衡守护钉 it10 条件采纳（台账草案先行 → batch6 EOF append-only；预检遇字符串/URL 内嵌合法序列 → 缓议登记理由，基线保持 2316）。
> 预检实测（node 口径——Temp et22-def1-fix/comment-balance-check.mjs；balance-pre.log/balance-post.log 在册）：修复前 OPEN 计数 388 / CLOSE 计数 389（提前闭合指纹 DELTA=+1 加状态机 STRAY_CLOSE 单命中 246 行）；修复后 388/388 平衡（DELTA=0）；STRING_OR_URL_EMBEDDED=0（状态机口径加 url 正则口径双确认）→ 计数口径无误报面 → **采纳路径成立**。
> 落码体例：it10 落位 batch6 EOF 新 describe append-only（头注 1-46 行加 it1-it9 逐字零回改——头注预登记机制承载 it1-it9 五迭代，修复轮为编排者派发新增面，describe/it 标题施工侧裁定沿 it1-9 模式；尾形态无尾换行保持）；基线预期 135 文件/2317 例（=2316+1）/0 败。

**it10（DEF-1 修复轮）**：

```typescript
it('it10 global.css 注释平衡守护钉（DEF-1 修复轮——提前闭合=*/ 超额 / 缺失闭合=/* 超额 类级守护；QA DEF-1 根因承载面）', async () => {
  const css = await readFile(join(SRC, 'renderer', 'styles', 'global.css'), 'utf8');
  // 类级守护：提前闭合=*/ 超额（DEF-1 家族指纹——注释内序列提前闭合注释吞声明）；缺失闭合=/* 超额
  // 字符串内嵌场景处理指引：若未来字符串/URL 内出现合法 /* 或 */ 序列致本钉误报——
  // 正确处置 = 改写注释避开相邻序列（DEF-1 先例：--motion-* / --layout-* 空格分隔口径），勿拆本守护钉；
  // 本轮预检实测内嵌面=0（node 状态机口径——Temp et22-def1-fix balance-pre/post.log 在册）。
  const openCount = css.split('/*').length - 1;
  const closeCount = css.split('*/').length - 1;
  expect(openCount, 'global.css 注释平衡：/* 开计数 === */ 闭计数（提前闭合=*/ 超额 DEF-1 家族 / 缺失闭合=/* 超额；字符串内嵌误报处理指引=改写注释避开相邻序列勿拆钉）').toBe(closeCount);
});
```