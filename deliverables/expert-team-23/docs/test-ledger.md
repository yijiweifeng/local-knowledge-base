# 测试台账 — expert-team-23（高级感+易用性 UI 迭代专项 v0.27.0→v0.29.0）

> 角色：严过关（测试工程师，MVP 开发专家团）｜ 日期：2026-12-25 ｜ Phase = expert-team-23 Phase 2 波次 2「QA 先写测试」（测试设计权面——写测试者 ≠ 写代码者纪律）
> 性质：**测试设计定稿轮 = 零测试代码文件**——编排者已裁口径直接承接（不得翻案）：batch7-contract-guards.test.ts **代码落码时机 = Phase 3 各迭代施工窗**（红绿相位沿 batch6 头注 :29-33 先例——今日实读复核在位：施工序「源码施工先行 + 测试落码即绿」；单写者随迭代切换 it1-it3/it4-it5/it6-it7）。本轮产出 = 测试设计定稿到可落码粒度（施工方按本台账落码，**零自改断言权**）；红相位以台账登记承载，零 skip 零 todo。
> 权威依据：spec.md §9 验收 EARS（测试唯一依据）+ §5 契约面清单 / contract-design.md §2 接线方案（= pin 设计定稿基础）+ §2.3 六候选面 + §2.4 反作弊五禁 + §2.5 先例引用表 / DESIGN.md 字面量定稿面（§1.1-§1.5）+ 走查口径（§1.8/§2.6/§3.7）/ design-tokens.md 消费面映射 / prd.md §11.2-§11.3 / uiux.md §5.4。结构参照 = et22 test-ledger.md 体例先例（内容以本轮 spec/contract-design/DESIGN 为权威）。
> 口径铁律：**一切计数与行号以当日（2026-12-25）实读为权威**（漂移重锚纪律——不信自报；严格 it( 行首正则机械计数为权威：grep -cE "^[[:space:]]*it\("——JS 正则不支持 POSIX 字符类，机械计数一律 grep -E 口径，Cognee 在册坑注入）。期望值一律溯源契约文档（spec §9 EARS/prd §11.2/contract-design §2.2 溯源列/DESIGN 定稿面）而非实现返回值（反作弊禁④）。
> 符号纪律（沿 DESIGN 头部）：交互字形面提及一律码点记法（× 以 U+00D7 书写；▾/‣ 以 U+25BE/U+2023 书写；数学乘号 22×22px 类与源码原文引述从其原文）；核验标记用文字「通过/吻合」不用符号记号（emoji 区段 U+2700-U+27BF 零触发）；产物 = 工程登记语族（禁 AI 模板味）。
> 本轮实跑披露：任务允许 npm test 基线机械锚定实跑（只读核验——零源码零测试代码改动；产物只写本目录）；实跑结果见 §0。Cognee 检索披露：主题 recall 1 轮（QA 先写测试/EARS 台账/canary 守护钉/反作弊）+ 避坑 CHUNKS_LEXICAL 2 轮（it( 计数口径/rig 键盘三元组+electron mock）命中在册——六坑注入本文规则（it( 严格词边界口径 / rig 键盘三元组假阴性 / vitest node 环境 vi.mock 工厂注入先例 pdf-export.test.ts:16-22（今日实读复核在位——本轮 N/A 纯渲染层登记备查）/ × 残留扫描先剥注释防自命中+三站点限定 / wc -l 不计无尾换行行 / 大载荷分块写盘）。
> 环境：vitest 须便携 node v26 PATH 前缀（E:\tool\node-v26\node-v26.15.1-win-x64）；真实库 E:\tool\zsk 与其 data 联接全程零触达；零 git（快照=回滚锚点）；产物只写 deliverables/expert-team-23/docs/。

---

## §0 基线机械锚定（2026-12-25 QA 轮——测试先写轮基线实跑锚定）

**核验方法（三路并行——Cognee 在册经验）**：① vitest 全量实跑（任务允许的只读核验面——PATH 前缀注入）；② find 测试文件计数 + grep -cE "^[[:space:]]*it\(" 逐文件严格词边界机械计数；③ it.each 表驱动展开面实读。施工轮起改 vitest JSON 实跑（npx vitest run --reporter=json --outputFile=绝对路径正斜杠——相对路径落项目根 stray 教训在册；退出码 1 = 红相位预期非故障口径登记）。

| 核验项 | 机械核验值（2026-12-25 实跑/实读） | 契约锚 | 判定 |
|---|---|---|---|
| vitest 全量实跑 | **135 文件 / 2317 例全过，0 败，exit 0**（Duration 17.54s） | spec §4 基线「135 文件/2317 例全绿（12.48s）」 | 吻合（时长波动非阻断——§5 漂移披露 4） |
| 测试文件总数（find src） | **135** | spec §4/§9.1-1 基线 135 | 吻合 |
| 常规 it( 行首严格计数 | **2296**（135 文件逐文件 grep -cE 合计） | — | 机械锚定权威 |
| it.each 表驱动展开 | **21**（url-sanitize.test.ts:68-93 sharedCases 字符串夹具 21 条——:95 it.each 展开；今日实读逐条数核定） | et22 台账 §0 同谱口径（21 条在册） | 闭合 |
| 官方计数推定 | 2296 + 21 = **2317** | spec §4 基线 2317 | **精确闭合**（机械口径与 vitest 官方计数双路一致） |
| package.json 面 | deps **9 枚**（今日实读枚举：@modelcontextprotocol/sdk / gray-matter / react / react-dom / react-markdown / rehype-raw / remark-frontmatter / remark-gfm / zod）+ version **0.26.1** | spec §4 runtime 依赖 9 枚红线 + 版本锚定 0.26.1 hash 在册 | 吻合 |

**受保护族严格 it( 机械复核全表**（§3 镜像清单依据——contract-design §2.4 禁② + §3.2 第 9 件清单；全部今日机械复核零漂移）：

| 守护面 | 契约锚定例数 | 今日机械复核 | 文件（仓内路径） |
|---|---:|---:|---|
| shortcuts | 131 | 131 通过 | src/renderer/lib/__tests__/shortcuts.test.ts |
| tokens | 13 | 13 通过 | src/renderer/styles/__tests__/tokens.test.ts |
| bulk-pdf-plan（45 钉件） | 7 例 | 7 通过 | src/renderer/lib/__tests__/bulk-pdf-plan.test.ts |
| icon-governance | 20 | 20 通过 | src/renderer/components/__tests__/icon-governance.test.ts |
| virtual-list | 16 | 16 通过 | src/renderer/lib/__tests__/virtual-list.test.ts |
| item-list-search | 6 | 6 通过 | src/renderer/components/__tests__/item-list-search.test.ts |
| item-list-lock-badge | 4 | 4 通过 | src/renderer/components/__tests__/item-list-lock-badge.test.ts |
| draft-guard | 8 | 8 通过 | src/renderer/lib/__tests__/draft-guard.test.ts |
| kbd-hints | 7 | 7 通过 | src/renderer/lib/__tests__/kbd-hints.test.ts |
| tab-state | 7 | 7 通过 | src/renderer/lib/__tests__/tab-state.test.ts |
| siyuan 族 | 192 | 192 通过（23+43+48+67+11） | src/core/siyuan/__tests__ 五件 |
| ipc-contract | 59 | 59 通过 | src/shared/__tests__/ipc-contract.test.ts |
| batch4/batch5/batch6-contract-guards | 12/13/10 | 12/13/10 通过 | src/shared/__tests__ 三件 |
| note-service / note-crypto | 30 / 10 | 30 / 10 通过 | src/core/__tests__ 两件 |
| video-task-indicator（补充登记面——iter-1 承载面④守护钉：:48-49 className/onClick 逐字钉 + :111-118 块首正则，DESIGN §1.2 在册） | 11 | 11 通过 | src/renderer/components/__tests__/video-task-indicator.test.ts |
| history-panel（补充登记面——iter-1 承载面②守护：行 div 本体未锁，DESIGN §1.2 在册） | 7 | 7 通过 | src/renderer/components/__tests__/history-panel.test.ts |

**行数/wc 口径登记**（Cognee 在册坑「wc -l 不计无尾换行行」今日三实例复核）：batch6-contract-guards.test.ts wc 209 无尾换行（尾字节 0x3b 今日 od 实读——内容 210 行口径）；global.css wc 5611 尾字节 0a 有尾换行（今日 od 实读——contract-design §1.3「追加起点 = :5612」复核成立）；TagBatchDialog.tsx wc 167（尾换行口径差——spec §11 环境坑在册；DESIGN 头部 Read 口径 = wc +1 双口径同源非漂移登记）。

---

## §1 EARS→测试用例全映射台账（spec §9——测试唯一依据；逐条映射）

> 分流图例（沿 et22 体例）：**canary 单测面** = 源码静态 readFile + toContain/toMatch 断言（batch6 全文件母版——零 jsdom 基建事实，渲染面自动化不可达）；**rig 面** = rig 走查承载（视觉/动效/交互/布局实测）；**台账面** = 文档落盘承载（审计表/规则表/迭代笔记）；**门禁面** = QA 反作弊扫描承载（机械脚本/镜像 cmp）；**人工目检面** = 用户视角体感走查（单人产品惯例：用户即美学把关人——spec §9.3 体感轨）。
> 测试类型三分类按任务口径：源码静态 canary 单测 / rig 走查 / 人工目检——下表「测试类型」列承载；台账面/门禁面为承载归属附加登记。

### 1.1 批次级通用（spec §9.1 五条——每迭代必过）

| 编号 | 来源 EARS 条款 | 测试类型 | 判定标准 | 期望值溯源契约文档 | 承载归属/相位 |
|---|---|---|---|---|---|
| G1 | §9.1-1：typecheck+test 全量零类型错误测试全绿；基线 135 文件/2317 例零弱化只增；受保护计数零漂移（tokens 13/shortcuts 131/palette 45/overlayOpen 22/icon-governance 20/IPC 93/注释平衡钉等 17 族）；每迭代一主题一版 | canary 单测面（既有钉承载）+ 门禁面 | npm test 135 文件/2317 例全绿零减（只增语义——batch7 新文件 = it 增面）；typecheck exit 0；受保护族严格 it( 计数零减（§0 全表）；受保护件镜像 cmp IDENTICAL（§3 清单） | spec §9.1-1 + §4 基线行 + §5 契约面清单（17 族 [H-1]） | 每迭代施工轮门禁（绿相位——起点即绿只增）；台账行体例 §6 |
| G2 | §9.1-2：960px 最窄+1280px 常规双档走查（rig 硬边界）+ 明暗双主题+system 态，无竖排挤压无溢出遮挡；图标统一 SVG 模块 30 名内（零新增非 emoji） | rig 走查 + canary 单测面（图标守护承载） | 双档双底截图无挤压无遮挡；图标面零新增（icon-governance 20 例机械守护 + IconName 编译期白名单 icon-paths.ts:97）；emoji 区段扫描零命中 | spec §9.1-2 + §5 图标名单 30 名锁定 + §10 P0-1 | 每迭代 rig 轮 + 守护面恒定绿 |
| G3 | §9.1-3：契约计数核对 palette 45/overlayOpen 22/IPC 93/MCP 18/版本常量三枚/runtime deps 9/图标 30 名全数零新增吻合 | canary 单测面（既有钉承载——batch7 零重复钉声明） | 全数精确吻合：bulk-pdf-plan.test.ts:57 toHaveLength(45)（今日实读 :53-57 在位）/ shortcuts.test.ts:1145 toBe(22)（今日实读 :1144-1146 在位）/ batch4-contract-guards.test.ts:108 IPC 93 / 版本常量三枚 batch4 钉 / deps 9（§0 今日自证）/ 图标 30 名 | spec §9.1-3 + §5 契约面清单（逐行锁定现值——测试唯一依据） | 恒定绿（既有钉承载；batch7 头注零重复钉登记——§2.8 面 6） |
| G4 | §9.1-4：rig 走查执行（隔离 userData+种子库+PID-scoped 树杀）→ 真实库 E:\tool\zsk 与其 data 联接目录前后全等 | rig 走查 + 门禁面 | 双根 mtime-in-window 扫描零命中（337 条目口径先例）；测试面零真实库路径引用（grep 面零命中核验——canary 全走源码 readFile/mkdtemp 临时目录） | spec §9.1-4 + §6「真实库全程零触达」+ §12 步 6 | 每迭代 rig 轮终审（§4 公共纪律） |
| G5 | §9.1-5：P0 三禁增量扫描（emoji 功能图标/紫粉渐变/AI 模板味文案）NEW=0（pre 镜像对照法沿往轮；文档级数据记法豁免先例在册，UI 代码面零豁免） | 门禁面（机械扫描脚本） | 正则扫描 NEW=0（emoji 区段 codePointAt 口径——1F300-1F9FF/2600-26FF/2700-27BF；紫粉渐变计数 --brand-gradient 5==5 同谱；AI 模板味词表+人工双口径）；命中 = P0 打回 | spec §9.1-5 + §10 红线汇总 + qa.md 团队级 P0 三禁（角色文件正则口径） | 每迭代门禁轮（NEW=0 即绿） |

### 1.2 主题级验收（spec §9.2 十三条——U01+U02 六条/U03 三条/U04 四条）

**U01+U02 交互面工艺收敛（iter-1 v0.27.0）**：

| 编号 | 来源 EARS 条款 | 测试类型 | 判定标准 | 期望值溯源契约文档 | 承载归属/相位 |
|---|---|---|---|---|---|
| U01U02-① | §9.2 U01①：大纲面板条目可聚焦（焦点环可见——:440 全局承载）且 Enter/Space 激活跳转（等价现 mouse 点击 jumpTo 语义，OutlinePanel.tsx:58-69 行为零变化） | rig 走查 + canary 单测面 | rig：Tab 落达布尔+Enter/Space 激活布尔（三元组注入——细格承载面①/粗格文件汇总双层记录 §4）；判定基准 = 键盘激活路径与鼠标点击路径行为等价（同目标态到达：大纲跳转落点一致）非仅「可聚焦」（DESIGN §1.4）；canary：it1 承载面①锚（§2.1） | spec §9.2 U01① + DESIGN §1.2 承载面①/§1.4 + contract-design §2.3 面 3 | it1 iter-1 施工轮落码即绿；rig = iter-1 走查轮 |
| U01U02-② | §9.2 U01②：历史面板 Tab 触达可聚焦可激活（等价 selectEntry 语义；折叠钮嵌套不产生 button-in-button 无效 HTML） | rig 走查 + canary 单测面 | rig：落达+激活布尔（历史预览选中一致等价判定）；canary：it1 承载面②锚（div.history-item 本体三件套 + 子元素全非交互实读注册——button-in-button 零生成面）；注：HistoryPanel 实读无折叠钮（折叠钮 = OutlinePanel :90-101；「收起对比」diff 钮 :159-165 居条目区外——contract-design §4.1 披露 5 同族） | spec §9.2 U01② + DESIGN §1.2 承载面②/§1.3 | 同① |
| U01U02-③ | §9.2 U01③：状态栏快捷键入口/视频任务指示位可聚焦可激活（等价现 onClick 语义；status-video-task 内嵌取消按钮嵌套面有效 HTML） | rig 走查 + canary 单测面 | rig：落达+激活布尔（状态栏两面合并一处文件汇总格——DESIGN §1.4 口径；弹层开启一致等价判定）；canary：it1 承载面③④锚（status-link 本体 / video-task 文本包装 +1 inline span——外层两逐字钉串零改动 video-task-indicator :48-49 联动） | spec §9.2 U01③ + DESIGN §1.2 承载面③④ | 同① |
| U01U02-④ | §9.2 U01④：承载面改动完成鼠标流零退化（click 语义/stopPropagation 面/title 词族逐字零改动——rig verbatim 验收面）；rig 键盘三元组口径 = Enter:rawKeyDown+char('\r')+keyUp / Space:rawKeyDown(' ')+keyUp（advisory-5 注入面） | rig 走查 + canary 声明面 | rig：点击热区/title 词族/取消钮 stopPropagation 逐项对照零退化（施工前后同参数）；canary：it1 行为锚零变化断言（onClick :87/:144/:105/:58 既有字面量 + stopPropagation :94/:65 逐字在位）+ 鼠标流零退化声明承载 | spec §9.2 U01④ + §11 rig 坑（三元组）+ DESIGN §1.7 | 同① |
| U01U02-⑤ | §9.2 U02⑤：搜索框清除/过滤 chip 移除/标签 chip 移除三站点以 Icon x 渲染（与 recent 单项删除同谱），文本 U+00D7 字符残留计数=0；按钮命中区/对齐/行高零布局漂移（rig 同参数对照） | rig 走查 + canary 单测面 | rig：三站点零残留扫描（先剥注释防自命中 + 三站点限定防 MediaPlayer 倍速记法误报——advisory-D）+ 同参数布局对照（22×22 命中区/line-height 20px/行盒基线）；canary：it2 三站点 Icon x 锚 + 段内 U+00D7 缺席 + title/aria-label 逐字在位 | spec §9.2 U02⑤ + DESIGN §1.5 + icon-paths-core.ts:117（'x' 既有名）+ contract-design §2.3 面 2 | it2 iter-1 施工轮落码即绿；rig = iter-1 走查轮 |
| U01U02-⑥ | §9.2 U02⑥：契约面零新增——零新快捷键注册（131 恒定）/零新 palette 动作（45）/零新 overlayOpen 槽（22）/零新增图标名（30，Icon x 既有名）；title/aria-label 词族逐字零改动 | canary 单测面（声明面） | 既有钉承载零重复（G3 同源）；it2/it3 声明式登记承载；title verbatim 字面量断言（it2 内——三站点属性形态不对称实读注册：①②仅 title / ③仅 aria-label，advisory-B 设计裁定面零代行） | spec §9.2 U02⑥ + §5 契约面清单 + contract-design §2.3 面 2（advisory-B 披露） | it2/it3 iter-1 落码即绿 |

**U03 阅读区排印层级精细化（iter-2 v0.28.0）**：

| 编号 | 来源 EARS 条款 | 测试类型 | 判定标准 | 期望值溯源契约文档 | 承载归属/相位 |
|---|---|---|---|---|---|
| U03-① | §9.2 U03①：排印台账「h1-h6/代码块/表格/引用/列表 × 字号阶梯与间距节奏」逐项登记落盘（每行引既有 token 或登记豁免——零临场选型）；viewer-title 与正文标题字阶映射衔接登记（倒挂发现：viewer-title 22px vs 正文 h1 23.1~26.4px——B1 候选在册） | 台账面 + canary 单测面 | 台账覆盖率 100% 或逐格豁免（行集 × 八列全格对账——DESIGN §2.1 行集/§2.6②）；canary：it4 分区头注钉 + 台账词族锚 + 台账文档在位 + 段落锚（§2.4） | spec §9.2 U03① + §7 iter-2 行 + DESIGN §2.1/§2.2 + prd §11.2 U03 | it4 iter-2 施工轮落码即绿；台账 = iter-2 落盘 |
| U03-② | §9.2 U03②：受控精修候选施工触几何参数停该面+登记+上报（rig 三步标定条件义务——先测后改 [H-1]；状态色/阴影/透明度优先）；reader 三档常数（14/15/16）与行高四值零改动（±20% 标定面零触） | canary 单测面 + rig 条件面 | canary：it5 constants.ts :274-276/:280 四常量 64/108/116/26 字面量在位（今日实读零漂移复核）+ reader 三档字面量在位补充面（global.css :205-207——advisory-QA-3）+ ViewerEditor 零触声明（mtime/cmp 自证体例）；rig：B1 触发时三步标定证据（默认零几何 = 零触声明） | spec §9.2 U03② + §5 行高四常量行 + DESIGN §2.5 + contract-design §2.2 it5 行 | it5 iter-2 落码即绿；rig 条件面 = B1 触发时 |
| U03-③ | §9.2 U03③：精修完成明暗双底+三档字号对照零漂移声明（rig 截图对照为零漂移证据）；行内族零退化（badge/徽标面零触） | rig 走查 + 人工目检 | 6 组合截图（reader 三档 14/15/16 × 明暗双底——长文样本 = 种子库真实笔记覆盖标题/列表/代码/引用/表格全族，DESIGN §2.6①）施工前后对照零漂移；badge/徽标面零触复核（体感锚「层次一眼分明」目检面） | spec §9.2 U03③ + §9.3 双轨框架 + DESIGN §2.6 | iter-2 rig 轮 |

**U04 动效规则表定稿与入场统一（iter-3 v0.29.0）**：

| 编号 | 来源 EARS 条款 | 测试类型 | 判定标准 | 期望值溯源契约文档 | 承载归属/相位 |
|---|---|---|---|---|---|
| U04-① | §9.2 U04①：规则表四类动效（入场·浮层/入场·内联/退场/hover/按压）矩阵触发面/时长 token/位移 token/缓动/语义全引既有 token（零新动效 token——C18 从简纪律 :232-234 [S-2]）；新面选型决策树与不做清单（spring/布局过渡/scroll-linked/退场状态机 [H-8]）登记 | 台账面 + canary 单测面 | 台账：定稿矩阵五行 × 五列 + 决策树①-⑤ + 不做清单六项零引入（DESIGN §3.1-§3.3；缓动面消费实读校正披露在册——15 枚 kb-* 全 var(--ease-out)）；canary：it6 分区头注钉 + 段切片锚 + 动效 token 七枚计数 + :455-460 锚在位声明（§2.6） | spec §9.2 U04① + §8 iter-3 行 + DESIGN §3.1/§3.2/§3.3 + prd §11.2 U04 | it6 iter-3 施工轮落码即绿；台账 = iter-3 落盘 |
| U04-② | §9.2 U04②：modal 族入场面审计逐组件核对（12 组件口径/16 文件实读枚举——口径差披露；读多改少零结构触；U06 残余面承载结论落台账） | 台账面 + canary 单测面 | 台账：18 组件四栏逐格登记（今日实读枚举 18 文件/19 JSX 站点为审计执行面——DESIGN §3.4 三口径并列披露；覆盖率 100% 或逐格豁免）；canary：it7 审计台账在位 + 枚举口径登记声明（§2.7） | spec §9.2 U04② + §7 iter-3 行 + DESIGN §3.4 + contract-design §4.1 披露 1 | it7 iter-3 落码即绿；台账 = iter-3 落盘 |
| U04-③ | §9.2 U04③：任一新增/对齐动效面 reduced-motion 匹配态复测全局归零自动覆盖（:455 唯一媒体查询——零逐组件处理承诺复核 [S-2]）；只动 opacity/transform（合成层红线 :405 族先例——当日重锚 :462-468 头注/:463 红线条句）；animation both 填充终态=自然静态值 | rig 走查 + canary 声明面 | rig：reduced-motion 补走查（系统「显示动画」关闭 → CSS 面零动效声明核验 + JS 面 matchMedia auto 路径实证——§4 iter-3 专项③）；canary：it6 :455-460 锚在位声明（零触面——规则表轮 = 登记轮零施工，承诺沿册） | spec §9.2 U04③ + §8 iter-3 行 + DESIGN §3.6 | iter-3 rig 轮 + it6 声明面 |
| U04-④ | §9.2 U04④：JS 动效面（OutlinePanel.tsx:66-67 matchMedia 条款）缺口登记在册（U04 承载或登记——iter-3 派发时编排者终裁；设计侧建议 = 双面承载） | 台账面 + canary 单测面 | 台账：JS 动效面登记栏（决策树⑤双通道条款——CSS :455 自动归零 + JS 组件侧 matchMedia 检查先例同纪律；DESIGN §3.2/§3.5）；canary：it7 OutlinePanel :66-67 既有字面量在位（零触声明面——今日实读复核在位） | spec §9.2 U04④ + DESIGN §3.5 + contract-design §2.2 it7 行 | it7 iter-3 落码即绿；承载形态终裁归编排者（设计侧建议在册） |

### 1.3 Backlog 三件零测试面登记（U05/U06/U07）

| 主题 | 登记形态 | EARS 预登记出处 | 触发条件 |
|---|---|---|---|
| U05 确认框族在app统一 | **零测试面**——本 Spec 不锁定施工面；若未来裁定施工另开台账（delete-confirm.ts:65「零新增确认框零交互步增」[S-4] + store.ts 受保护面 OD-22-P1 例外先例在册） | prd §11.2 U05（两条 EARS 预登记在册） | 双通道（rig 实证或用户痛点——OQ6 在册；spec §2 Backlog 行） |
| U06 留白节奏台账 | **零测试面**——同上（几何触风险 C=60%；台账型主题边际低于 U03/U04 实施工件） | prd §11.2 U06 | 同上 |
| U07 暗色深度语言 | **零测试面**——同上（COLOR_TOKENS 名单同步义务 tokens.test C14 守护 [S-2] 若施工在册） | prd §11.2 U07 | 同上 |

**映射台账计数统计**：批次级通用 5 条（G1-G5）+ 主题级 13 条（U01U02 六条/U03 三条/U04 四条）= EARS 映射 18 条；canary 落位 it 七枚（it1-it7——§2）；rig 走查专项面 13 面 + 公共纪律 7 件（§4）；Backlog 零测试面登记 3 件。

---

## §2 batch7-contract-guards pin 设计定稿版（it1-it7——可落码粒度；施工方按本表落码零自改断言权）

### 2.0 总则（落位/头注/红绿相位/单写者——contract-design §2.1 承接 + 当日实读复核）

| 件 | 定稿 | 依据（当日实读复核） |
|---|---|---|
| 文件名/落位 | `batch7-contract-guards.test.ts` @ src/shared/__tests__/ | batch1/3/4/5/6 全族同落位（contract-design §2.1；batch6 :52-54 路径基今日实读在位） |
| 路径基 | `const HERE = dirname(fileURLToPath(import.meta.url)); const SRC = join(HERE, '..', '..');`（= src 根）；deliverables 台账面 = join(SRC, '..', 'deliverables', 'expert-team-23', 'docs', ...)（仓根上溯一级；vitest 运行 cwd = 仓根） | batch6 :52-54 同款（今日实读：HERE/SRC 定义逐字在位）；contract-design §2.3 面 5 路径基注册 |
| 断言形态母版 | canary readFile + toContain/toMatch 族（源码级静态断言零 jsdom 基建——渲染面自动化不可达事实） | batch6 全文件母版（:56-95 it1-it3 形态今日实读复核在位）；contract-design §2.5「canary 标准件」行 |
| batch6 处置 | 冻结 it1-it10 零触（DEF-1 it10 :199-209 全局钉承载面保留——断言 :208 openCount===closeCount 今日实读在位；batch7 零重复钉） | ADR-23-02 §7；contract-design §2.1/§2.3 面 1 |
| 头注登记链 | 沿 batch6 :1-46 体例：职责逐条登记（每 it 归属迭代+契约面溯源）/ 红绿相位 / 碰撞面预登记 / 零重复钉声明 / 零真实网络零真实库声明；append-only 零 skip 零 todo | batch5 :1-12 + batch6 :1-46 双先例（今日实读复核在位） |
| 红绿相位 | 施工序「源码施工先行 + 测试落码即绿」——it1-it3 随 iter-1 施工轮落位即绿，it4-it5 随 iter-2，it6-it7 随 iter-3；红转绿轨迹压缩为单迭代交付语义零改动；后续迭代 it 以头注预登记承载（零 skip 零 todo——反作弊禁⑤「红相位以台账登记承载，禁止以 skip 静音」）；逐迭代 describe 只增追加零触前迭代 it | batch6 头注 :29-33 先例逐字承用（今日实读 :29「红绿相位与施工序」行在位）；编排者已裁口径直接承接 |
| 单写者 | batch7 写者随迭代切换：iter-1 it1-it3 → iter-2 it4-it5 → iter-3 it6-it7（编号 = 落位序，头注登记 iter 归属） | ADR-23-02 §7 + contract-design §2.1/§3.1 表 |
| 口径差披露（it1 面） | contract-design §2.2 it1 行「三承载面」= 三文件面（OutlinePanel/HistoryPanel/StatusBar）；DESIGN §1.2 注册表 = **四承载面**（①②③④——状态栏两面）；本台账以 DESIGN 四承载面为权威细格，rig 文件汇总 3/3 = 粗格（DESIGN §1.4 双层记录口径） | DESIGN §1.2/§1.4 + contract-design §2.3 面 3 注册表（①②③④四件当日实读全量在位） |

### 2.1 it1（iter-1）键盘语义承载 canary——U01①②③④ 承载（三文件四承载面）

**断言三层**（contract-design §2.3 面 3 设计意图机械断言方案）：语义属性存在性 + 事件绑定存在性 + 行为锚零变化。

| 断言面 | 接线锚（当日实读 2026-12-25） | 断言形态 | 期望值溯源 |
|---|---|---|---|
| 承载面① OutlinePanel span.outline-item-text 升格 | OutlinePanel.tsx :89（span 文本面——升格承载目标）+ :83-102（div 元素跨度——内面/元素口径差登记 contract-design §4.1 披露 7）+ :58-69 jumpTo 行为锚 + :87 onClick + :94 stopPropagation + :7/:98-100 TSX 收敛自证注释面 | readFile + 三件套字面量 toContain（OQ2 终裁面——轨 1）+ jumpTo 函数体既有字面量在位 + span **不加** onClick 声明（DESIGN §1.2：鼠标走 div/键盘走 span 互斥） | spec §9.2 U01① + DESIGN §1.2 承载面①（选型理由：div 内已有真 button 折叠钮 :90-101——div 加 role 构成 ARIA 嵌套；升格文本面 = search-recent-x :271-281 先例同构） |
| 承载面② HistoryPanel div.history-item 本体 | HistoryPanel.tsx :141-149（div 面——子元素 :146-148 全非交互零 button 嵌套实读注册）+ :144 onClick + :96-107 selectEntry 行为锚 + :111 window.confirm（OBS-10 只读零触面声明） | readFile + 三件套 toContain（div 本体）+ selectEntry 字面量在位 + 还原钮 :155-157/diff 钮 :159-165 独立区零触声明 | spec §9.2 U01② + DESIGN §1.2 承载面②（本体承载最简形态——ARIA 树每行一个 button 节点无嵌套） |
| 承载面③ StatusBar span.status-link 本体 | StatusBar.tsx :105-107（span 面——无子元素仅文本「快捷键」:106）+ :105 onClick store.set({ shortcutHelpOpen: true }) + :101-102 键盘缺口注释自证面（OBS-9 在册——本面即该登记施工承载） | readFile + 三件套 toContain + store.set 字面量在位（batch5 it10 顺序钉锚字符串面零移动——DESIGN §1.2 承载面③注册：idxSummary < idxDue < idxShortcut 顺序零破坏） | spec §9.2 U01③ + DESIGN §1.2 承载面③（语义取 button 不取 link——浮层开启非页面导航） |
| 承载面④ StatusBar status-video-task 文本包装 | StatusBar.tsx :57-72（span :58 / 状态文本 :59 / 取消钮 :60-70 / stopPropagation :65）+ :58 onClick store.set({ videoSaverOpen: true }) + 外层 className「status-item status-video-task」与 onClick 两逐字钉串（video-task-indicator.test.ts :48-49 联动——今日实读 :48-49 在位） | readFile + 包装 span（建议类名 status-video-task-text 族——派生选择器不构成 :111-118 块首正则「\s*\{」误匹配，「-text」后缀不吞——DESIGN §1.2 在册）三件套 toContain + 外层两串原样零改动断言 + 取消钮原生语义零触声明 | spec §9.2 U01③ + DESIGN §1.2 承载面④（外层有真 button 后代→文本包装承载 = 唯一干净面；备选 target guard 案已登记不取） |

**字面量双轨登记**（advisory-F 承接——OQ2 终裁已出，编排者终裁「双层分工」在册）：
- **轨 1（主断言面——OQ2 终裁字面量收敛）**：role="button" + tabIndex={0} + onKeyDown 三件套——DESIGN §1.1 施工级定稿面（键盘面三件套；激活键族 = Enter + Space 原生 button 语义同纪律；Space 处理必须 preventDefault——面板/状态栏面防页面滚动）；四承载面同族断言（DESIGN §1.1 一致性判据：一致性落在原则层——同一承载语义 + 同一激活键族 + 同一焦点环规则 :440-443，非元素形态层）。
- **轨 2（宽松锚登记——batch6 :63-64 先例体例）**：toMatch(/role="button"/) 族容错锚——主面已定稿，宽松锚仅后备登记（施工方零自改断言权——本台账主面为权威）。
- 落位判据注入（DESIGN §1.1）：键盘面落在无可交互后代的元素上（本体或文本包装层）——位差即嵌套事实差，四承载面形态「一致而不同位」。
- 最小闭环边界登记：Tab 落达 + Enter/Space 激活 + 焦点环可见；进阶面（roving tabindex/方向键/listbox/aria-pressed/aria-current）登记零施工（spec §3 不做清单第 7 行）。

**行为锚零变化断言族**（EARS ④ 约束面——鼠标面零退化）：jumpTo :58-69 函数体 / selectEntry :96-107 / store.set({ shortcutHelpOpen: true }) :105 / store.set({ videoSaverOpen: true }) :58 既有字面量在位 + onClick :87/:144/:105/:58 逐字保留 + stopPropagation :94/:65 逐字保留（包装层无 handler 冒泡拓扑零改变）。

**rig 面注入登记**（非单测承载——§4 iter-1 专项①）：三元组口径 Enter = rawKeyDown + char('\r') + keyUp / Space = rawKeyDown(' ') + keyUp（单件合成事件注入假阴性坑 Cognee agent-memory 在册；Space 注入用空格键值 ' ' 非「Space」字符串——与 onKeyDown 处理器 e.key 判定面（' ' 与 'Enter'）字节对齐 DESIGN §1.4）；12 布尔格四承载面 + 文件汇总 3/3 双层记录。

**反作弊禁条自查项（it1）**：禁① append-only 零前 it 触 / batch6 冻结零触；禁② expect 只增；禁③ 零 skip 零 todo 零 .only（红相位头注预登记承载）；禁④ 期望值全溯源 spec §9.2 + DESIGN §1.1-§1.2 定稿面（实现返回值零溯源）+ 裸 any 零 + @ts-* 零；禁⑤ 框架配置零触。

### 2.2 it2（iter-1）字形三站点 Icon x 落位——U02⑤⑥ 承载

| 站点 | 接线锚（当日实读 2026-12-25） | 断言形态 | 期望值溯源 |
|---|---|---|---|
| ① SearchBar button.search-clear | SearchBar.tsx :244-254（button 段 :244-253——className :245 / title「清除搜索」:246 / onClick :247-250 / U+00D7 文本 :252 退役面） | readFile + 段内 `<Icon name="x"` 存在（toContain）+ 段内 U+00D7 缺席（段切片 not.toContain('\u00D7')——转义记法书写防源文件字符混入，DESIGN §1.5 注释词族同步面同纪律）+ title「清除搜索」逐字在位 | spec §9.2 U02⑤⑥ + DESIGN §1.5 站点①（Icon x sm 居中——22×22px 命中区与 absolute 定位面不动；光学权重量算等值判读在册） |
| ② SearchBar button.search-chip-x | SearchBar.tsx :309-316（className :310 / title `移除条件：${chip.label}` :311 / onClick :312 / U+00D7 :314；外层 span.search-chip :307） | 同①族（段内 Icon x 存在 + U+00D7 缺席 + title 模板字面量逐字在位） | spec §9.2 U02⑤⑥ + DESIGN §1.5 站点②（16px icon < 20px 行高豁免面不动——微增判读设计意图正向面接受） |
| ③ TagBatchDialog button.bulk-chip-remove | TagBatchDialog.tsx :135-141（button 段——className :136 / aria-label `移除标签 ${tag}` :137 / onClick :138 / U+00D7 :140；外层 span.tag-chip :133）。**漂移披露**：contract-design §2.3 面 2 引 className :137/aria-label :138/onClick :139/span :134 vs 今日实读 :136/:137/:138/:133——一行偏移，本台账以当日实读为权威（U+00D7 :140 两口径一致） | 同①族（段内 Icon x 存在 + U+00D7 缺席 + aria-label 模板字面量逐字在位） | spec §9.2 U02⑤⑥ + DESIGN §1.5 站点③（行盒基线漂移风险面——vertical-align:middle 候选 rig 对照后落码，design-advisory-4 在册） |

**同族锚（收敛完成态判据——DESIGN §1.5）**：SearchBar span.search-recent-x 内 Icon x sm（:280，span 形态先例 :271-281——今日实读在位：role="button" + aria-label + stopPropagation + Icon x 全链）+ TabBar 关闭钮（batch5 it11 双按钮兄弟结构）——三站点迁移后五面同族 = glyph 纪律完成态（rig 目检面）。

**图标契约溯源**：icon-paths-core.ts:117 `'x': { d: ['M18 6l-12 12', 'M6 6l12 12'] }` 既有名（今日实读在位——零新图标名 30 名锁定；IconName 编译期白名单 icon-paths.ts:97 + icon-governance 20 例机械守护）；Icon.tsx:4-6 渲染契约（viewBox 24 / fill none / stroke currentColor / stroke-width 1.5 / round）+ :14-17 a11y 双模契约（缺省装饰 aria-hidden——三站点可访问名仍来自容器 title/aria-label 单通道，语义零改动；advisory-B 双全属性增补候选 = 设计裁定面零代行）；尺寸档 sm 16px（--icon-size-sm :247；SIZE_TOKEN 映射 Icon.tsx:41-45）。

**U+00D7 残留扫描口径（rig 面 + canary 段内断言双承载）**：三站点限定（advisory-D——MediaPlayer.tsx:233「{s}×」播放倍速数值记法今日实读复核在位，非移除字形零触碰；全渲染层当日扫描佐证 = 组件面命中仅 MediaPlayer + SearchBar :252/:314 + TagBatchDialog :140，余为注释/文档记法——contract-design §2.3 面 2）；先剥注释防自命中（Cognee 在册经验——负向扫描纪律）。

**辨析面零触登记**（DESIGN §1.5）：global.css:2505-2509 折叠装饰标记（content ' ‣' :2507 装饰字符非交互字形）/ diff-row +/- 记号 / SearchBar :318 button.search-chip-clear（文字动作钮非字形面）——五面与交互面 U+00D7 判然两面零触。

**注释词族同步面**：SearchBar.tsx:4 头注「× 单独移除」措辞随实现同步（C110 治理站点注释先例同纪律——iter-1 独占写面文件内注释同步非中缝例外属默认施工面；同步措辞以码点记法书写 U+00D7 退役表述）。

**反作弊禁条自查项（it2）**：同 it1 五禁族；另——三站点 button 容器标签保留断言（零结构触碰——内部字形通道替换；spec §7 SearchBar/TagBatchDialog 行）。

### 2.3 it3（iter-1）分区归属 + token 零插入自证——U01U02⑥ 契约面承载

| 断言面 | 接线锚（当日实读） | 断言形态 | 期望值溯源 |
|---|---|---|---|
| iter-1 追加分区头注钉 | global.css EOF 追加位 :5612 起首段（wc 5611 尾字节 0a 今日 od 实读——追加起点 :5612 复核成立；EOF 尾 = et22 iter-5 U05 分区 :5572-5611） | readFile + toContain('expert-team-23 iter-1')（batch6 :75-76 头注钉先例逐字同构——今日实读 :75-76 在位） | contract-design §1.2 归属表 iter-1 行（头注四要素格式先例 §1.3 规则 2）+ spec §8 |
| token 计数钉（口径锁定——advisory-A 已裁） | token 分区 :12-250（:root 闭括号 :250）+ 暗色覆盖 :259-360（选择器 :259/闭 :360）——行首口径 :root **124** / 暗色 **67**（今日机械复核：sed 区段 grep -cE '^\s*--' = 124/67 与 contract-design §1.4 一致） | 分区段切片内行首 -- 声明行计数断言（两段切片分别计数——:11/:361 标记 indexOf 切片族，batch6 it8 :167-171 先例）+ **头注口径定义登记**（行首 -- 声明行口径 = 架构 §1.1 机械口径；严格声明口径 121/66 差异面登记：注释续行 3+1 行 :162/:166/:196/:354-359 族 + 数字名 token 7 枚 :117/:190/:210-211/:217-219 正则 [a-zA-Z-] 盲区——防未来 QA 复算口径混淆） | spec §8「token 分区 :12-250 全程零插入（受控例外零启用）」+ prd §10.5 + ADR-23-02 §3/§4 + contract-design §1.4（计数口径披露）/§2.3 面 4 |
| 边界唯一性零重复钉声明 | tokens.test.ts:145-148（split(SECTION_START/END) toHaveLength(2)——今日实读在位） | 声明式登记（batch7 零断言——边界守护件承载） | contract-design §2.3 面 4/面 6（batch5 :5-6 零重复钉纪律） |
| DEF-1 零重复钉声明 | batch6 it10 :199-209（断言 :208 openCount===closeCount——今日实读在位；处理指引 :203-205 内嵌面=0 在册） | 头注登记「DEF-1 高危触面注入声明 + it10 承载面零重复钉」（声明式零断言；每迭代门禁复跑 it10 全绿 = 放行判据） | contract-design §2.3 面 1 + ADR-23-02 §5 + spec §11 DEF-1 坑（:243 注释序列提前闭合吞 --icon-size-sm → 16 枚 sm 图标 0×0 事故先例） |

**退化形态候选登记**（contract-design §2.3 面 4 判读归 QA——本台账裁定）：若后续注释族 append 触及行首 -- 面（台账注释含 token 名列举行）致计数钉口径漂移风险，退化为「分区段切片边界断言」（:11/:361 标记切片——token 段内零新增声明面）。**QA 裁定 = 本设计已采段切片计数形态**（主面即切片内计数，天然免疫分区外 append 扰动——退化候选已被主面吸收，零额外登记）。

**施工纪律注入（注释族高危触面）**：追加分区头注与注释文本严禁相邻 */ 序列；通配记法空格分隔（:243「--motion-* / --layout-*」现行修复面先例——今日实读 :243-244 在位）；每迭代 append 后必过 batch6 it10。

**反作弊禁条自查项（it3）**：同 it1 五禁族；另——计数期望值 124/67 溯源 contract-design §1.4 当日机械复证值（契约文档口径锁定非实现返回值——禁④）；零插入语义 = 只增不减纪律承载面。

### 2.4 it4（iter-2）排印台账分区落位——U03① 承载

| 断言面 | 接线锚（当日实读） | 断言形态 | 期望值溯源 |
|---|---|---|---|
| iter-2 追加分区头注钉 | global.css EOF（iter-1 分区后——链第二件；contract-design §1.2 归属表 iter-2 行：头注「expert-team-23 iter-2 U03 阅读区排印层级精细化主题分区」） | readFile + toContain('expert-team-23 iter-2')（batch6 :109 iter-2 先例同构） | contract-design §1.2/§1.3 规则 2 头注四要素格式 + spec §7 iter-2 行 |
| 台账注释族词族锚（宽松→定稿双轨） | iter-2 分区段切片（indexOf('expert-team-23 iter-2') 切片——防既有面全文件锚污染，batch6 it8 :167-171 先例今日实读在位） | 段切片 toMatch 台账词族宽松锚（h1/代码块/表格/引用/列表族——DESIGN §2.1 行集五骨架族 + 补面族八件）；定稿字面量随派发书收敛（batch6 :63-64 先例——本台账行集定义即定稿依据：标题族 :1315-1345 / 代码块族 :1454-1479 / 表格族 :1498-1514 / 引用族 :1481-1496 / 列表族 :1352-1360） | spec §9.2 U03① + DESIGN §2.1 行集表（选择器面当日实读锚全量）+ prd §11.2 U03 |
| 台账文档在位 + 段落锚 | deliverables/expert-team-23/docs/ 排印台账文档（join(SRC, '..', 'deliverables', 'expert-team-23', 'docs', ...)——§2.0 路径基） | readFile 存在性 + 关键段落 toContain（双字阶体系映射登记卡 + 倒挂发现登记卡——viewer-title 22px :1239 vs 正文 h1 23.1~26.4px :1327-1329，B1 候选在册） | spec §7 审计台账行 + DESIGN §2.2 登记卡形式 |
| 覆盖率声明承载 | 台账文档自身登记（行集 × 八列全格对账——「既有 token 引用」或「豁免登记（豁免值+原因+先例族三段式）」两类之一，禁新值提案） | 单测零重复（声明式登记——覆盖率 100% 或逐格豁免 = 台账文档承载，contract-design §2.3 面 5） | spec §9.2 U03① 验收摘要「台账登记覆盖率 100% 或逐格豁免」+ DESIGN §2.1 引用规则五条 |

**反作弊禁条自查项（it4）**：同 it1 五禁族；另——it1-it3 零触（append-only 单写者切换面：iter-2 写者仅 it4-it5）；台账文档路径锚 = deliverables 面（非 src——仓根上溯一级注册 §2.0）。

### 2.5 it5（iter-2）ViewerEditor 零触 + 常数零改自证——U03② 承载

| 断言面 | 接线锚（当日实读） | 断言形态 | 期望值溯源 |
|---|---|---|---|
| 行高四常量零改 | constants.ts :274-276（VIRTUAL_ROW_HEIGHT_COMPACT 64 / STANDARD 108 / LOOSE 116）+ :280（VIRTUAL_PIN_TITLE_HEIGHT 26）——今日实读四常量字面量零漂移复核在位 | readFile + 四常量字面量 toContain（「= 64;」「= 108;」「= 116;」「= 26;」精确串） | spec §9.2 U03②「行高四值零改动」+ §5 契约面行高四常量行（constants.ts:274-280 契约现值）+ contract-design §2.2 it5 行 |
| reader 三档常数零改（补充面——advisory-QA-3） | global.css :205-207（--reader-font-size 三档联动：compact 14 / 默认 = --font-size-lg 15 / large 16——头注 :203-204 等值登记在册） | 分区段内三档 token 字面量在位断言（主面 = contract-design §2.2 it5 行；本补充面溯源 spec §9.2 U03②「reader 三档常数（14/15/16）零改动」逐字） | spec §9.2 U03② + DESIGN §2.5（±20% rig 标定资产零触红线） |
| ViewerEditor 零 TSX 触声明 | ViewerEditor.tsx（wc 1478——只读审计面；markdown-body 族 :1300-1391 / viewer-title 族 :1229-1299 实读锚——spec §7 iter-2 行） | 镜像声明体例：mtime/内容指纹自证 + 零触判定双根扫描承载（contract-design §2.2 it5 行「单测面零断言或声明式登记」——本台账裁定 = 声明式登记承载，零脆弱断言） | spec §7 ViewerEditor 行「阅读区只读审计零 TSX 触（样式全在 global.css）」+ contract-design §3.1 表 |

**反作弊禁条自查项（it5）**：同 it1 五禁族；另——constants.ts 零触默认面（contract-design §3.1 表「零触默认」行——四常量断言 = 在位性自证非修改面）；ViewerEditor 零触声明零断言弱化面（声明式承载纪律）。

### 2.6 it6（iter-3）动效规则表落位——U04①③ 承载

| 断言面 | 接线锚（当日实读） | 断言形态 | 期望值溯源 |
|---|---|---|---|
| iter-3 追加分区头注钉 | global.css EOF（iter-2 分区后——链末件；头注「expert-team-23 iter-3 U04 动效规则表定稿与入场统一主题分区」） | readFile + toContain('expert-team-23 iter-3')（batch6 :184 iter-5 先例同构） | contract-design §1.2 归属表 iter-3 行 + spec §7 iter-3 行 |
| 规则表段切片锚 | iter-3 分区段切片（indexOf('expert-team-23 iter-3') 切片——:5572 后段族；防既有 :1630 animation 面全文件锚污染假绿，batch6 it8 :167-171 先例 + :169 注释「全文件锚不可靠」逐字承用） | 段切片 toMatch 四类动效矩阵词族（入场·浮层/入场·内联/退场/hover/按压——定稿矩阵五行 × 五列：触发面/时长 token/位移 token/缓动/语义，DESIGN §3.1 定稿表）+ 决策树①-⑤词族 + 不做清单六项词族（spring/FLIP/scroll-linked/退场状态机/stagger/装饰性循环——DESIGN §3.3 措辞定稿） | spec §9.2 U04① + DESIGN §3.1/§3.2/§3.3（et22 uiux §6.3 草案 = 定稿基线——OQ5 编排者终裁在册） |
| 动效 token 七枚计数（零新增） | global.css :229-238 面七枚：--duration-fast :229 / --duration-base :230 / --ease-standard :231 / --ease-out :235 / --motion-distance-sm :236 / --motion-translate-md :237 / --motion-scale-press :238（C18 从简注释 :232-234 今日实读在位——「不增 --duration-slow」逐字）+ keyframes 三枚 :470-472（今日实读在位） | 七枚字面量在位断言 + 分区段切片内零新 --duration/--motion/--ease 声明断言（段内计数口径 = 分区外零插入同纪律） | spec §9.2 U04①「零新动效 token」+ §8 iter-3 行（七枚既有——C18 从简纪律 :232-234 [S-2]）+ design-tokens §3 |
| reduced-motion 锚零触声明 | global.css :455-460（@media (prefers-reduced-motion: reduce) 唯一媒体查询——:455-457 今日实读在位；全文件唯一媒体查询零宽度断点现状延续） | :455-460 锚在位声明断言（零触面——规则表轮 = 登记轮零施工，承诺沿册：零新面即零新核验义务） | spec §9.2 U04③ + §8 iter-3 行「:455 零逐组件处理承诺」+ DESIGN §3.6 |

**缓动面校正披露登记**（施工侧注意——DESIGN §3.1/§5 披露 4）：uiux §7.2 类 1 缓动栏旧述「--ease-standard（位移项 --ease-out）」——当日 15 枚 kb-* 消费面实读全部 var(--ease-out)（--ease-standard 实际消费面 = 过渡族四属性 :452）；定稿矩阵以消费面实读为准，表述校正非现状改动零行为影响。

**反作弊禁条自查项（it6）**：同 it1 五禁族；另——it1-it5 零触（单写者切换面）；段切片锚形态 = 防假绿纪律（全文件锚污染面在册——batch6 it8 先例逐字承用）；七枚计数期望值溯源 contract-design §2.2 it6 行 + design-tokens §3（契约文档非实现返回值）。

### 2.7 it7（iter-3）mask 审计台账 + JS 面登记——U04②④ 承载

| 断言面 | 接线锚（当日实读） | 断言形态 | 期望值溯源 |
|---|---|---|---|
| 审计台账文档在位 | deliverables/expert-team-23/ 审计台账（mask 审计台账 + 动效规则表——spec §7 iter-3 行「动效规则表 + mask 审计台账」） | readFile 存在性 + 关键段落 toContain（18 组件枚举词族 + U06 残余承载结论「审计登记达标」——DESIGN §3.4 现状核验结论：18 组件 mask 面经 .modal-mask 全局规则统一 kb-fade-in fast（:1630）、面板面经 .modal 统一 kb-rise-in base（:1643）——入场统一现状已达标偏差面零） | spec §7 iter-3 行 + §9.2 U04② + DESIGN §3.4 |
| mask 枚举口径登记声明 | 今日实读枚举 = **18 文件 / 19 JSX 站点**（grep -rln 三形态机械核验今日复核：14 个 *Dialog.tsx + 4 非 Dialog 组件 CommandPalette:197/LinkCollector:96/QuickSwitcher:68/VideoSaver:232+:263 双站点） | 声明式登记（三口径并列披露：PRD 12 组件历史口径 / uiux 16 文件 Phase 1 登记口径 / 当日实读 18 = 审计执行面——DESIGN §3.4 格式；台账头注三口径并列披露供编排者裁定在册口径更新） | spec §7 iter-3 行「12 组件口径/16 文件枚举口径差披露——审计台账用实读枚举」+ DESIGN §3.4 + contract-design §4.1 披露 1 |
| JS 动效面登记（零触声明） | OutlinePanel.tsx :66-67（matchMedia('(prefers-reduced-motion: reduce)') 检查 → scrollIntoView behavior auto/smooth 二选一——全渲染层唯一 JS 动效面，今日实读逐字在位） | readFile + :66-67 既有字面量在位断言（matchMedia 条款 + scrollIntoView 字面——登记面零触声明） | spec §9.2 U04④ + DESIGN §3.5 事实面 + contract-design §2.2 it7 行 |

**mask 枚举 grep 三形态覆盖（advisory-E 注入——QA 审计脚本口径）**：className="…"（双引号形态）/ className={`…`}（反引号模板字面量形态——TagManageDialog.tsx:122 实证今日实读复核在位：`<div className={`modal-mask tag-manage-modal`}...>`——双引号模式漏检面）/ 多类组合形态；单形态 grep 必漏（本轮 17+1 实测佐证——contract-design §4.1 披露 1）。测试文件断言面（merge-confirm-dialog.test.ts:20 字符串 toContain）不计入消费面（DESIGN §3.4 在册）。

**反作弊禁条自查项（it7）**：同 it1 五禁族；另——it1-it6 零触（链末件 append-only）；OutlinePanel:66-67 = iter-1 独占写面后零触复核（iter-3 只读——承载面①施工增量不触 :66-67 条款面，DESIGN §1.2 承载面①「JS 动效面 :66-67 为零触面」spec §7 在册）；审计枚举期望值 18/19 溯源当日机械 grep 复核值（契约文档口径非实现返回值）。

### 2.8 口径锁定注入汇总（编排者已裁口径——施工方 verbatim 承接）

| 口径件 | 裁定编号 | 锁定内容 | 落位 it |
|---|---|---|---|
| token 计数钉口径 | advisory-A（已裁） | **行首口径 124/67**（grep -cE '^\s*--' 等价——与架构 §1.1 机械口径一致）+ **头注口径定义登记**（严格口径 121/66 差异面实测定量登记：注释续行 3+1 + 数字名 7 枚盲区——防未来 QA 复算混淆）；主面形态 = 分区段切片内计数（退化候选已被主面吸收 §2.3） | it3 |
| U+00D7 残留扫描口径 | advisory-D（已裁） | **三站点限定**（search-clear :252 / search-chip-x :314 / bulk-chip-remove :140——MediaPlayer.tsx:233「{s}×」倍速记法防误报）+ **先剥注释防自命中**（Cognee 在册负向扫描纪律） | it2 + rig iter-1 专项③ |
| mask 枚举口径 | advisory-E（已裁） | **grep 三形态覆盖**（className="…" / className={`…`} / 多类组合——TagManageDialog:122 反引号盲区实证；今日实读枚举 18 文件/19 JSX 站点为审计执行面） | it7 + rig iter-3 专项② |
| DEF-1 零重复钉声明 | batch6 it10 承载（ADR-23-02 §5/§7） | batch7 头注登记「DEF-1 高危触面注入声明 + it10 承载面零重复钉」（声明式零断言）；每迭代 append 后必过 it10（:199-209 断言 :208）全绿 = 放行判据；注释文本严禁相邻 */ 序列 + 通配记法空格分隔（:243-244 先例） | it3 声明 + 全 it 施工纪律 |
| 零重复钉声明面（面 6 全表） | contract-design §2.3 面 6（batch5 :5-6 纪律） | palette 45 = bulk-pdf-plan :54-57 承载 / overlayOpen 22 = shortcuts :1144-1145 承载 / IPC 93 = batch4 :108 承载 / 图标 30 名 = icon-governance 20 例承载 / tokens 13 例承载 / 注释平衡 = batch6 it10 承载 / 行高四常量 = constants.ts:274-280+virtual-list 16 例承载 / 快捷键 131 例 = shortcuts.test 承载——batch7 全 it 零重复计数钉（头注登记链承载） | 全 it 头注 |

---

## §3 反作弊门禁清单（五禁执行面——contract-design §2.4 + §3.2 清单；QA 自身 = 五禁主体）

> 执行方式：独立机械扫描脚本落仓外（Temp/——et22 gate scratch 体例）+ 快照镜像 cmp + 源码锚点实读（零 git——「文件清单 + 计数台账 + mtime 自证 + 镜像 cmp」替代 git diff，et-21 qa-report §1 体例承用）。门禁判定 = 发现任一类作弊即阻断（P0 级门禁——qa.md 角色文件测试完整性反作弊门）。

### 3.1 五禁执行面

| # | 禁项 | 执行面（检测方法——本轮锚定值） | 门禁判定 |
|---|---|---|---|
| ① | 删测试禁止 | **文件清单零缺失**：find src 测试文件计数 = **135**（今日机械核验 §0）；**it( 计数基线零减**：严格 it( 行首正则 = 2296 + it.each 展开 21 = **2317**（双路闭合 §0）；batch7 新文件 = it 增面（起点只增语义——各施工轮落码 it1-it7 逐轮 +1/+2/+2 增量闭合）；受保护计数钉零弱化（§3.2 镜像清单） | 文件数 < 135 或 it( 总数 < 2317（施工轮按增量台账判定：基线 + 已落码 it 数）= 阻断 |
| ② | 断言弱化禁止 | **expect 计数只增**（对比开发前后 expect(/assert 调用数量——qa.md 检测脚本体例；batch7 各 it 落码 expect 数 = 本台账 §2 断言面计数）+ **受保护件镜像 cmp IDENTICAL**（§3.2 清单——镜像口径 = 仓内文件 vs snapshots/iter-N/pre 镜像逐字节 cmp；零 git 替代面） | expect 计数下降或镜像 cmp 非 IDENTICAL（登记例外面除外——§3.2 例外登记零）= 阻断 |
| ③ | skip/xfail/.only/focus 禁止 | **numPending/numTodo = 0**（vitest 官方计数——每迭代门禁复跑；红相位以台账登记承载零 skip 静音——batch6 :32-33 先例 + 反作弊禁⑤「禁止以 skip 静音」逐字）；扫描面：grep -rn 'skip\|xfail\|\.only\|focus' 测试文件对比新增（qa.md 检测脚本③体例——本台账/断言草案零 skip 零 todo 零 .only 自查通过） | numPending/numTodo 非零或新增 skip 族 = 阻断 |
| ④ | 裸 any + 硬编码实现输出禁止 | **期望值一律溯源契约文档**（spec §9 EARS/prd §11.2/contract-design §2.2 溯源列/DESIGN 定稿面——§2 逐 it 溯源列全量承载；batch6 it6 :142-144 先例逐字承用「期望值溯源 spec §5 契约面反作弊禁④纪律」）；结构字面量 = 类名/export 名/属性名面避动态值；**裸 any 零 + @ts-* 零**（grep 面 tsc --noEmit 零错误承载——typecheck 全绿 = 门禁件）；未定稿面宽松锚 + 登记「定稿随派发书」零猜测硬编码（本轮 OQ2 终裁已出——字面量收敛面 §2.1 轨 1） | 断言值溯源实现返回值或裸 any/@ts 检出 = 阻断 |
| ⑤ | 框架配置篡改禁止 | **零触指纹自证**：package.json deps **9 枚**（今日实读枚举 §0——@modelcontextprotocol/sdk/gray-matter/react/react-dom/react-markdown/rehype-raw/remark-frontmatter/remark-gfm/zod）+ version 0.26.1 + **tsconfig×3**（tsconfig.json/tsconfig.node.json/tsconfig.web.json——今日 ls 实读在位）+ **vitest.config.ts** + **electron.vite.config.ts**（今日 ls 实读在位）——五件 mtime + 内容指纹自证（SHA256 前后对账体例沿往轮）；scripts.test/coverage 阈值零变更（qa.md 检测脚本⑤体例） | 五件任一枚 mtime/指纹变动或 deps 非 9 = 阻断 |

### 3.2 受保护件镜像 cmp IDENTICAL 清单（contract-design §2.4 禁② + §3.2 第 9 件；今日严格 it( 机械复核值全表见 §0）

| 镜像件 | 例数（契约锚定/今日复核） | 镜像口径 | 例外登记 |
|---|---|---|---|
| batch6-contract-guards.test.ts | 10（10 通过） | IDENTICAL（冻结 it1-it10 零触——ADR-23-02 §7；wc 209 无尾换行口径登记 §0） | 零 |
| tokens.test.ts | 13（13 通过） | IDENTICAL（守护面全程零触碰——spec §7 零触碰清单第 6 件；等值红线 :166-175 + 边界 :145-148 + COLOR_TOKENS :81 全触面零改动） | 零（本轮零 token 新增——受控例外零启用） |
| shortcuts.test.ts | 131（131 通过） | IDENTICAL（131 恒定——本轮零新键位注册 spec §5；:1144-1145 计数钉 toBe(22) 零触——零浮层新增） | 零 |
| bulk-pdf-plan.test.ts | 7 例/45 钉（7 通过） | IDENTICAL（45 恒定——零新增 palette 动作） | 零 |
| icon-governance.test.ts | 20（20 通过） | IDENTICAL（30 名零新增——U02 用既有 Icon x） | 零 |
| virtual-list.test.ts | 16（16 通过） | IDENTICAL（行高四常量联动面零触） | 零 |
| item-list-search / item-list-lock-badge | 6 / 4（全通过） | IDENTICAL（ItemList 零触冷却第二轮——spec §3 R2 纪律） | 零 |
| draft-guard.test.ts | 8（8 通过） | IDENTICAL（受保护面 8 例零弱化——spec §10 并发边界） | 零 |
| kbd-hints.test.ts | 7（7 通过） | IDENTICAL（45 钉联动面） | 零 |
| tab-state.test.ts | 7（7 通过） | IDENTICAL（TabBar 零触冷却——batch5 it11 结构锁 :216 联动） | 零 |
| siyuan 族五件 | 192（192 通过：23+43+48+67+11） | IDENTICAL（core 面零触——纯渲染层专项） | 零（siyuan-sync-engine flaky 坑在册——单跑复测确认非回归口径沿册） |
| ipc-contract / batch4 / batch5 | 59 / 12 / 13（全通过） | IDENTICAL（IPC 93 + 版本常量三枚零触；batch5 冻结先例） | 零 |
| note-service / note-crypto | 30 / 10（全通过） | IDENTICAL（core 面零触） | 零 |
| video-task-indicator / history-panel（补充登记面） | 11 / 7（全通过） | IDENTICAL（iter-1 承载面②④守护钉——:48-49 逐字钉串零触 + :111-118 块首正则零触；history-panel 行 div 本体未锁——属性增量零碰撞 DESIGN §1.2 在册） | 零 |
| 源码面镜像（零触十件——contract-design §3.2） | ItemList.tsx（wc 784）/ store.ts / MarkdownEditor.tsx（wc 550）/ CommandPalette.tsx（wc 245）/ TabBar.tsx（wc 121）/ tokens.test.ts / 暗色覆盖分区 :252-360 / batch6 / 守护钉族镜像面 / 真实库双根 | 镜像 diff 恰合声称修改集（触碰面 = snapshots/iter-N 镜像 diff 恰合归属声明——contract-design §1.5 规则 4 核验法） | 零（本轮登记例外面 = 零——受控例外零启用） |

### 3.3 测试先写轮基线机械锚定法（本轮已执行——施工轮起切换 vitest JSON 实跑）

1. **find 测试文件计数**：`find src -name "*.test.ts" -o -name "*.test.tsx" | wc -l` = 135（今日实跑值）。
2. **grep 严格 it( 逐文件**：`grep -cE "^[[:space:]]*it\("` 逐文件合计 = 2296——**严格词边界权威**（宽松 it( 计数漂移坑在册：tokens 16 vs 实 13 先例——et22 台账 §0 同谱；JS 正则不支持 POSIX 字符类 [a-zA-Z 盲区族——机械计数一律 grep -E 口径，JS 侧用 \s，Cognee 在册）。
3. **it.each 表驱动展开面实读**：url-sanitize.test.ts:68-93 sharedCases 21 条逐条数核定（:95 it.each 展开）——2296 + 21 = 2317 与 vitest 官方计数精确闭合（§0 三路并行互证）。
4. **施工轮起**：改 vitest JSON 实跑（`npx vitest run --reporter=json --outputFile=<Temp>\gate\vitest-iterN.json`——绝对路径正斜杠口径在册；每迭代台账行 §6 体例追加：文件数/收集/过/败/tc 错机械记录——不信自报，编排者门禁多路核验）。
5. **本轮特例披露**：测试先写轮通常零 vitest 实跑（et-21/et22 体例——零施工面零红灯污染）；本轮任务明确允许 npm test 基线机械锚定实跑（只读核验——零文件改动零副作用零红灯：全绿 exit 0），实跑值已入 §0 三路互证。

### 3.4 本轮 QA 自查（五禁自律声明）

| # | 禁项 | 本轮自查结果 |
|---|---|---|
| ① | 测试文件/用例被删 | 通过——零测试文件删改（本轮产物 = 台账一文件落 deliverables/；135 文件/2317 例机械核验在位 §0；npm test 实跑 = 只读核验零文件改动） |
| ② | 断言弱化 | 通过——本轮零断言改动（受保护件零触；batch7 断言设计 = §2 定稿面，expect 只增语义由各施工轮落码核验承载） |
| ③ | skip/xfail/.only/todo | 通过——本台账/断言设计零 skip 零 todo 零 .only；红相位以台账登记承载（§2.0 红绿相位——batch6 :29-33 先例） |
| ④ | 硬编码实现输出/裸 any | 通过——§2 全 it 期望值溯源契约文档（spec §9/prd §11.2/contract-design §2.2 溯源列/DESIGN 定稿面逐条注明）；结构字面量 = 类名/属性名面；零裸 any 零 @ts-*（断言设计文本承载） |
| ⑤ | 框架配置篡改 | 通过——零触（package.json/tsconfig×3/vitest.config/electron.vite.config 本轮零读写改动；deps 9 枚 + version 0.26.1 今日自证 §0） |

---

## §4 rig 走查计划稿（三迭代专项面 + 公共纪律——不写单测，零 jsdom 基建事实；本报告不以「结构断言绿」冒充「UI 验证绿」，et-21 qa-report §4.1 诚实边界纪律承用）

### 4.1 公共纪律（三迭代通用——uiux §5.4 + DESIGN §4.5 承接）

| 件 | 纪律 | 坑注入（Cognee/spec §11 在册） |
|---|---|---|
| 1 | 隔离 userData：--user-data-dir=<Temp 隔离目录> 启动参数 | Electron userData 走 SHGetKnownFolderPath（APPDATA 环境变量注入无效）——坑在册；实证：canary userdata 内 kb/ 子目录生成 = kbRoot 隔离 |
| 2 | 种子库 + 960/1280 双宽 + 明暗双底 + system 态 | 960px 硬边界（spec §1 目标用户面）；双档 = rig 硬边界（§9.1-2） |
| 3 | OBS-1 搭车复测：palette 取消置顶点击路径落达布尔——**三迭代各一次**（spec §9.3③ / §12 步 4） | prd §8.1 降级登记面（承载面 = rig 复测验证项零代码面） |
| 4 | 真实库 E:\tool\zsk 及其 data 联接**双根 mtime-in-window 扫描终审零命中** | 337 条目口径先例；junction find -L 下钻口径；后置 walk DRIFT 伪影 → 零触判定用双根扫描（spec §11 rig 坑）；E:\tool\zsk 旧安装遗留保护区勿触 |
| 5 | PID-scoped 树杀：taskkill /PID <pid> /T /F（**禁 /IM**）+ 启动前预检零 LocalKnowledgeBase 进程 + 收尾 FINAL_REMAINING=0 | Git Bash /IM 被转义成路径坑在册；单实例锁下第二实例秒退（残留态假绿）——启动前预检义务；node execFileSync 参数数组传递避转义坑 |
| 6 | 金丝雀先验：窗口标题「本地知识库」在位 + 真实配置 %APPDATA%\local-knowledge-base\config.json SHA256 前后对账 + occluded 窗口定时器节流（setFocusEmulationEnabled+bringToFront） | spec §11 rig 坑族；renderer window.close() 绕过主进程拦截须 WM_CLOSE；终态按钮点击即销毁渲染层（evaluate 挂死须竞态超时） |
| 7 | 输入注入纪律：合成 input 事件不触发 onChange（须 Input.insertText）；evalJS 禁 node 变量简写；信封 {ok,data} 解包 | spec §11 rig 坑（本轮键盘注入面沿册） |

### 4.2 iter-1 专项五面（v0.27.0——DESIGN §1.8 + uiux §5.4 承接）

| 面 | 走查内容 | 判定标准（期望值溯源） |
|---|---|---|
| ① 键盘三元组注入 | 四承载面逐一：Tab 落达布尔 ×4 + Enter 激活布尔 ×4 + Space 激活布尔 ×4 = **12 布尔格**（细格）+ **文件汇总 3/3**（粗格——大纲/历史/状态栏三处按文件计，状态栏两面合并一处——DESIGN §1.4 口径；spec §9.2 验收摘要「三处 Tab 落达布尔 3/3」对账）；注入形态 = Enter: rawKeyDown + char('\r') + keyUp / Space: rawKeyDown(' ') + keyUp（Space 用空格键值 ' ' 非「Space」字符串——e.key 判定面字节对齐） | 判定基准 = 键盘激活路径与鼠标点击路径**行为等价**（同目标态到达：大纲跳转落点一致/历史预览选中一致/弹层开启一致）非仅「可聚焦」（DESIGN §1.4 设计侧确认两点）；单件合成事件假阴性坑防再犯；目标 12/12 细格 + 3/3 粗格（spec §9.3① 量化轨） |
| ② 焦点环明暗双底可见性 | 四承载面 Tab 聚焦态双底截图（--accent 浅色 teal 族 / 暗色覆盖分区 :259-360 自动随——单规则 :440-443 保证零逐面处理） | 双底焦点环可见（:440 全局承载零新 CSS——DESIGN §1.4；--ring 防碰撞登记：box-shadow vs outline 通道 distinct 零碰撞辨析面） |
| ③ 字形三站点零残留扫描 | 交互面 U+00D7 计数 = 0（search-clear/search-chip-x/bulk-chip-remove 三站点——**先剥注释防自命中 + 三站点限定防 MediaPlayer :233 倍速记法误报**——advisory-D）；三站点与 search-recent-x + TabBar 关闭钮五面同族目检 | 残留计数 = 0（spec §9.2 U02⑤）；辨析面零触复核（global.css:2505-2509 装饰 ‣ / diff-row +/- / search-chip-clear 文字钮——DESIGN §1.5 五面判然） |
| ④ 布局零漂移同参五面 | 施工前后同参数截图比对：search-clear 22×22 命中区 / chip line-height 20px / tag-chip 行盒基线（三站点）+ 焦点环几何（环外扩 4px 与 gap 6px/14px 零重叠——DESIGN §1.4 几何核验；history 行垂直外扩 4px 侵入邻行 padding 带 = outline 不参与布局零影响观察面） | 零漂移（spec §9.2 U02⑤「命中区/对齐/行高零布局漂移」；bulk-chip-remove 行盒基线漂移候选 = vertical-align:middle 登记 rig 对照后落码——design-advisory-4，对照零漂移则候选作废） |
| ⑤ 鼠标流零退化 verbatim 对照 | 点击热区（①整行含 padding 热区 / ④外层 span 热区）/ title 词族逐字（「查看键盘快捷键（? 键）」/VIDEO_TASK_VIEW_TITLE/VIDEO_TASK_CANCEL_TITLE/VIDEO_TASK_CANCEL_LABEL 常量面）/ 取消钮 stopPropagation :65 与折叠钮 :94 逐项复核 | 零退化（spec §9.2 U01④ rig verbatim 验收面；DESIGN §1.7 施工边界线五件） |

### 4.3 iter-2 专项四面（v0.28.0——DESIGN §2.6 承接）

| 面 | 走查内容 | 判定标准 |
|---|---|---|
| ① 6 组合截图 | reader 三档（14/15/16——data-font-size 接线 App.tsx:239-245 + 档位块 :366-372 仅 var 引用）× 明暗双底 = 6 组合（长文样本 = 种子库真实笔记覆盖标题/列表/代码/引用/表格全族——uiux §6.4 专项①口径）施工前后对照 | 零漂移声明载体（默认零几何改动 = 台账注释 append 不参与渲染理论上像素级等值；注释施工若意外触几何 = DEF-1 族事故面——batch6 :208 平衡钉 + rig 对照双保险）；体感锚「层次一眼分明」密排不挤疏排不松目检（spec §9.2 U03 体感锚 [I-1]） |
| ② 台账覆盖率核验 | 行集（五骨架族 + 补面族）× 八列全格对账——每格「既有 token 引用」或「豁免登记（三段式）」两类之一；倒挂发现登记卡（viewer-title 22px vs h1 23.1~26.4px——B1 候选在册）+ 双字阶体系映射登记卡核对 | 覆盖率 100% 或逐格豁免（spec §9.3① 量化轨——台账行数登记）；零临场选型（新值提案 = 越出 spec §8 范围门禁——DESIGN §2.1） |
| ③ 零几何触声明面 | 精修候选面 = 零触声明（默认）或 rig 三步标定证据（B1 触发时：h1 1.65em→1.45em 候选——测先改后 + 行高四常量联动预检 constants.ts:274-280 邻接）；badge/徽标面零触复核；reader 三档+行高四值零改动对照（it5 单测面联动） | 几何参数触 = 停该面+登记+上报 [H-1]（spec §9.2 U03②；DESIGN §2.4 三类判据——A 零几何/B 几何 rig 实证驱动/C 不做仅登记） |
| ④ DEF-1 注释平衡钉 | iter-2 注释族 = 高危触面——append 后必过 batch6 it10（:199-209 断言 :208）；注释文本禁相邻 */ 序列 + 通配记法空格分隔（:243-244 先例）；台账词族表述（h1-h6 类）无此风险，凡通配记法/正则示例/路径示例须预检相邻序列 | it10 全绿 = 放行判据（ADR-23-02 §5；spec §11 DEF-1 坑——16 枚 sm 图标 0×0 事故先例） |

### 4.4 iter-3 专项四面（v0.29.0——DESIGN §3.7 承接）

| 面 | 走查内容 | 判定标准 |
|---|---|---|
| ① 时序对照 | 开合/悬停/按压节奏对照截图（矩阵五类各取代表面：modal 入场 kb-rise-in / 面板入场 / chip 淡入 kb-fade-in / hover 过渡 / 按压 scale 0.98——施工前后同参；双底同参——动效观感只动 transform/opacity，:467-468 头注「深色模式：动效 token 属结构族观感自然一致」复核面） | 节奏一致「有脾气但不出格」（spec §9.2 U04 体感锚——Things 3 purposeful [H-6]；每条动效回答「传达什么状态变化」） |
| ② 18 组件四栏台账逐格 | 逐组件四栏登记核验（①mask 族消费？②面板族入场消费？③动画属性落点 fade/rise+时长档——经全局规则 :1630/:1643 自动继承登记；④偏差登记？无偏差 =「统一」结论）+ 备注栏（交互面观察/双渲染面说明——VideoSaver :232/:263 互斥分支 + UnsavedChangesDialog mask 面无 onClick close 差异面）；mask 枚举 grep 三形态覆盖（advisory-E）；覆盖率 100% 或逐格豁免 | 18 组件枚举逐格全登记（今日实读枚举为审计执行面——DESIGN §3.4；U06 残余「对话框入场统一」承载结论 = 审计登记达标，et22 FINAL-REPORT.md:192 口径承接）；现状核验预核结论 = 入场统一已达标偏差面零（施工期复核义务） |
| ③ reduced-motion 补走查 | 系统「显示动画」关闭态：CSS 面零动效声明核验（:455-460 全局归零——transition/animation 双 none !important 唯一媒体查询自动覆盖零逐组件处理）+ JS 面 matchMedia auto 路径实证（**OutlinePanel :66-67——jumpTo 内 scrollIntoView behavior auto 实证**，DESIGN §3.5 条款实证面） | 全局归零自动覆盖（spec §9.2 U04③ [S-2]）；JS 面缺口登记在册核验（U04④——决策树⑤双通道条款实证） |
| ④ 规则表零 hex 扫描 | 注释族全文扫描——token 变量名记法纪律（色值全以 var(--xxx) 名承载；零裸 hex——design-tokens §5 硬纪律 1/3）；不做清单六项零引入核验（spring/FLIP/scroll-linked/退场状态机/stagger/装饰性循环）；DEF-1 注释平衡钉（同 iter-2 专项④纪律——:243-244 通配记法空格分隔先例） | 零 hex 命中 + 六项零引入（spec §9.2 U04① [H-8] 词汇参照登记不引入）；it10 全绿放行 |

---

## §5 漂移披露与 advisory 登记（当日实读权威——漂移重锚纪律）

### 5.1 漂移披露族（本轮 QA 实读新发现/复核确认）

| # | 披露项 | 旧锚/他锚 | 当日实读（权威） | 处置 |
|---|---|---|---|---|
| 1 | TagBatchDialog 站点③行号偏移 | contract-design §2.3 面 2 引 className :137 / aria-label :138 / onClick :139 / span.tag-chip :134 | 今日 grep -n 实读 = className :136 / aria-label :137 / onClick :138 / span.tag-chip :133（button 段 :135-141；U+00D7 :140 两口径一致） | 一行偏移非阻断——本台账 §2.2 it2 以当日实读为权威；断言锚 = 字面量面（className/aria-label/U+00D7 串）非行号面，零断言影响；派发书注入面沿本台账（advisory-QA-2） |
| 2 | batch6 wc 口径 | — | wc 209 无尾换行（尾字节 0x3b 今日 od 实读——内容 210 行） | contract-design §4.1 披露 4 复核确认在位；行数引用一律标注口径 |
| 3 | global.css EOF 复核 | contract-design §1.3「追加起点 :5612」 | wc 5611 + 尾字节 0a 有尾换行 + :5611 = et22 iter-5 分区尾注（今日 od/sed 实读） | 复核成立零漂移——it3/it4/it6 分区钉追加起点 :5612 链延续 |
| 4 | npm test Duration | spec §4 锚「12.48s」 | 今日实跑 17.54s（exit 0；135 文件/2317 例全绿） | 时长波动非阻断（机器负载面）——文件数/例数口径精确一致为准 |
| 5 | it1「三承载面」口径 | contract-design §2.2 it1 行「三承载面 canary」 | DESIGN §1.2 注册表 = 四承载面①②③④（三文件——状态栏两面）；contract-design §2.3 面 3 注册表同列四件 | 口径差登记非阻断——本台账 §2.0/§2.1 以 DESIGN 四承载面为权威细格，rig 文件汇总 3/3 粗格对账（DESIGN §1.4 双层记录口径） |

### 5.2 advisory 清单（供编排者裁定——不强制）

| 编号 | 建议项 | 理由/落点 |
|---|---|---|
| advisory-QA-1 | it1 字面量双轨收敛确认 | OQ2 终裁已出（双层分工）——DESIGN §1.1/§1.2 三件套定稿面 = 轨 1 主断言；施工轮落码按 §2.1 主面执行，宽松锚仅后备登记（零自改断言权纪律）；若派发书对三件套形态另有微调（如包装 span 类名定稿 status-video-task-text 族确认），随派发书注入收敛 |
| advisory-QA-2 | TagBatchDialog 站点③行号漂移披露落册 | §5.1 披露 1——contract-design §2.3 面 2 引用行号与当日实读一行偏移；建议编排者落册（非阻断——断言锚字面量面零影响）；未来轮触该文件时行号以施工当日实读为准 |
| advisory-QA-3 | it5 reader 三档字面量补充断言面 | §2.5 补充面（global.css :205-207 三档 token 在位断言）——主面 = contract-design §2.2 it5 行（constants.ts 四常量 + ViewerEditor 声明）；补充面溯源 spec §9.2 U03②「reader 三档常数（14/15/16）零改动」逐字；施工方按台账落码时两面并承载（expect 只增语义） |
| advisory-QA-4 | token 计数钉退化候选裁定登记 | contract-design §2.3 面 4 退化候选（段切片边界断言）——QA 裁定：本设计主面已采段切片内计数形态（§2.3 it3），退化候选被主面吸收零额外登记；口径漂移风险（注释族 append 触行首 -- 面）由切片口径天然免疫 |
| advisory-QA-5 | U04④ 承载形态终裁联动 it7 | spec §9.2 U04④「U04 承载或登记——iter-3 派发时编排者终裁」；设计侧建议 = 双面承载（DESIGN §3.5）；本台账 §2.7 it7 按设计侧建议设计（决策树⑤条款化 + 台账栏登记 + OutlinePanel:66-67 字面量在位断言）——若编排者终裁 = 纯登记面，it7 断言面收敛为台账登记声明（零结构断言改动，append-only 承载） |
| advisory-QA-6 | Phase 3 起每迭代施工轮实跑追加 §6 台账行 | 机械复核义务（不信自报）——vitest JSON + tsc 独立重跑 + 机械扫描脚本落 Temp 仓外面；§6 预留行已载预期增量（it 落码 +1/+2/+2）供门禁对账 |

---

## §6 台账行体例（每迭代施工轮实跑追加——沿 et-21/et22 体例；预期增量 = 机械对账锚）

> 施工轮起每迭代追加一行：`| iter-N | 文件数 | 收集 | 过 | 败 | tc 错 | 备注 |`——机械复核义务（门禁纪律不信自报，编排者门禁多路核验）；备注登记新建文件/例数增量/基线零回归/append-only 预登记兑现/偏差登记。基线起点行（本轮锚定）+ 三迭代预留行（预期值 = batch7 落码增量推算，施工轮实跑核定）：

| 迭代 | 文件数 | 收集 | 过 | 败 | tc 错 | 备注 |
|---|---:|---:|---:|---:|---:|---|
| baseline（v0.26.1 终态——et23 测试先写轮锚定） | 135 | 2317 | 2317 | 0 | 0（npm test 实跑 exit 0——本轮任务允许只读核验面；Duration 17.54s） | QA 测试先写轮机械锚定（§0 三路并行：vitest 实跑 + 严格 it( 2296 + it.each 21 = 2317 精确闭合；受保护 16 族机械复核零漂移；deps 9 枚 + version 0.26.1 自证）；typecheck 移交登记（测试先写轮零施工面——Phase 3 起每迭代门禁复跑义务，spec §9.1-1） |
| iter-1（v0.27.0 终态——预留） | 预期 136（+batch7 新建） | 预期 2320（=2317+3：it1-it3） | 预期 2320 | 预期 0 | 预期 0 | batch7 头注预登记兑现核验（零 skip 零 todo）；rig iter-1 专项五面入迭代笔记；:2488 可选面授权状态登记（advisory-1 核准——默认零触） |
| iter-1 施工轮实跑（2026-12-25 expert-team-23 前端——门禁六路对账面） | 136 | 2320 | 2320 | 0 | 0（tsc --noEmit 独立重跑 exit 0） | batch7 新建（it1-it3 = +3 例：2317→2320 闭合链对账）；npm test exit 0 Duration 10.87s + vitest JSON = C:/Users/87110/AppData/Local/Temp/gate/vitest-iter1.json（numTotalTests 2320/numPassedTests 2320/numFailedTests 0/fileResults 136——advisory-QA-6 面）；头注预登记兑现（零 skip 零 todo 零 .only——调用形 grep 零命中）；声称修改集 = snapshots/iter-1/pre 镜像 diff 六件 + batch7 新建 = mtime-in-window（≥20:04:31）src 恰 7 文件；P0 NEW=0 + --brand-gradient 5==5；batch6 10/10（it10 DEF-1 注释平衡 4 开 4 闭）；双根 find -L 0 命中（zsk 树 327/data 246 条目参考口径——337 先例口径差登记迭代笔记 §4 advisory-3）；版本面 0.26.1 零触（收尾序列写面）；:2488 可选面默认零触（advisory-1） |
| iter-2（v0.28.0 终态——预留） | 预期 136（恒定） | 预期 2322（=2320+2：it4-it5） | 预期 2322 | 预期 0 | 预期 0 | it1-it3 零触核验；排印台账落盘对账；DEF-1 高危触面 it10 全绿 |
| iter-2 施工轮实跑（2026-12-25 expert-team-23 前端——门禁六路对账面） | 136 | 2322 | 2322 | 0 | 0（tsc --noEmit 独立重跑 exit 0） | batch7 it4-it5 落位（= +2 例：2320→2322 闭合链对账——it( 计数 5 = it1-it5，it6-it7 头注预登记零触零 skip 零 todo）；npm test exit 0 Duration 10.17s + vitest JSON = C:/Users/87110/AppData/Local/Temp/gate/vitest-iter2.json（numTotalTests 2322/numPassedTests 2322/numFailedTests 0/testResults 136——advisory-QA-6 面）；中途偏差登记：首轮全量 2 败（tokens.test C13① :156 + C14 :276——根因 = iter-2 分区注释 :5727 含 #fff/#000 字面量，C13/C14 扫描分区外文本含注释不剥除）→ 单行措辞替换修复（纯白/纯黑口径——wc 恒 5730/head-5647 零触）→ 复跑两程全绿；声称修改集 = snapshots/iter-2/pre 镜像 3 件（global.css 5647→5730 +83 / batch7 229→294 +65 / ViewerEditor 1478 零触 byte-identical 89153）+ audit-iter2.md 新建 108 行 = mtime-in-window（≥21:12:40）src 恰 2 文件；P0 NEW=0（emoji 三区间 delta 0×3 + 分区 gradient/hex/rgb 全零 + --brand-gradient 定义原样）；batch6 it10 全绿（DEF-1 注释平衡 404==404）；token 计数 124/67 零插入；双根 find -L 判定面 0 命中（.kbmeta 豁免口径 48+48 登记——用户实例驻留缓存面）；版本面 0.27.0 零触（package.json:3 + CHANGELOG.md:5 恰 2 命中——收尾序列写面） |
| iter-3（v0.29.0 终态——预留） | 预期 136（恒定） | 预期 2324（=2322+2：it6-it7） | 预期 2324 | 预期 0 | 预期 0 | it1-it5 零触核验；mask 审计台账 18 组件逐格对账；reduced-motion 补走查入迭代笔记；收官全量基线 2317→2324 增量闭合链核验 |

---

## §7 RoleVerdict（结构化裁决）

```
verdict: pass
blocking: []
  （零阻断面——测试设计定稿四大件产出完整：(a) EARS→测试用例全映射台账（§1：批次级 5 条 +
   主题级 13 条逐条映射——每例含编号/来源条款/测试类型三分类/判定标准/期望值溯源契约文档；
   Backlog 三件零测试面登记 §1.3）；(b) batch7 pin 设计定稿版（§2：it1-it7 按 contract-design
   §2.2 接线表逐 it 展开——断言形态/接线锚当日实读/期望值溯源/字面量双轨/落码迭代归属/红绿
   相位/反作弊自查项七件全承载 + §2.8 口径锁定注入汇总四件）；(c) 反作弊门禁清单（§3：五禁
   执行面 + 受保护件镜像 cmp IDENTICAL 清单 16 族今日机械复核 + 基线机械锚定法）；(d) rig
   走查计划稿（§4：公共纪律 7 件 + iter-1 专项五面/iter-2 专项四面/iter-3 专项四面）。
   编排者已裁口径承接达成：batch7 代码落码时机 = Phase 3 各迭代施工窗（本轮零测试代码文件——
   施工方按台账落码零自改断言权）；红相位以台账登记承载零 skip 零 todo。源码仓只读达成
   （npm test 实跑 = 任务允许只读核验——零源码零测试代码改动）；P0 三禁达成（无 emoji 功能
   图标/无紫粉渐变/无模板味文案——符号纪律沿 DESIGN 头部码点记法）；零 git；真实库零触达；
   产物只写 deliverables/expert-team-23/docs/。）
advisory:
  - {建议项: advisory-QA-1 it1 字面量双轨收敛确认, 理由: OQ2 终裁已出——三件套定稿面 = 主断言;
    包装 span 类名等细节随派发书注入（§5.2）}
  - {建议项: advisory-QA-2 TagBatchDialog 站点③行号漂移落册, 理由: contract-design §2.3 面 2
    引用 vs 当日实读一行偏移（:137/:138/:139/:134 vs :136/:137/:138/:133）——非阻断字面量锚
    零影响（§5.1 披露 1）}
  - {建议项: advisory-QA-3 it5 reader 三档补充断言面, 理由: 主面 + 补充面并承载（spec §9.2
    U03② 逐字溯源——expect 只增语义）（§2.5）}
  - {建议项: advisory-QA-5 U04④ 承载形态终裁联动 it7, 理由: 本台账按设计侧建议双面承载设计;
    终裁 = 纯登记面则 it7 收敛为登记声明（append-only 承载零结构改动）（§5.2）}
  - {建议项: advisory-QA-6 Phase 3 起每迭代施工轮实跑追加 §6 台账行, 理由: 机械复核义务——
    预留行已载预期增量 136/2320/2322/2324 供门禁对账（§6）}
evidence:
  - {artifact_ref: deliverables/expert-team-23/docs/test-ledger.md, line: "§0-§7", 说明: 本轮
    产出全量承载（四大件 + 漂移披露 5 件 + advisory 6 件 + 台账行体例含预期增量链）；全文 wc
    口径 428 / 内容 429 行无尾换行（wc 不计无尾换行行——与 batch6 同口径登记；末段含全文）}
  - {artifact_ref: 基线机械锚定, line: "§0", 说明: npm test 实跑 135 文件/2317 例全绿 exit 0
    （Duration 17.54s——与 spec §4 锚 12.48s 波动非阻断）；find 135 + 严格 it( 2296 + it.each 21
    = 2317 三路精确闭合；受保护 16 族严格 it( 机械复核零漂移；deps 9 枚 + version 0.26.1}
  - {artifact_ref: 用例计数统计, line: "§1/§4", 说明: EARS 映射 18 条（批次级通用 5 + 主题级 13
    ——U01U02 六/U03 三/U04 四）；canary 落位 it 七枚（it1-it7——iter-1 三/iter-2 二/iter-3 二）；
    rig 走查专项面 13（iter-1 五/iter-2 四/iter-3 四）+ 公共纪律 7 件；Backlog 零测试面 3 件}
  - {artifact_ref: src/shared/__tests__/batch6-contract-guards.test.ts, line: "29-33/52-54/56-95/75-76/167-171/199-209/208", 说明: 红绿相位先例（:29「源码施工先行+测试落码即绿」今日实读）/
    SRC 路径基/it1-it3 母版/头注钉先例/段切片锚先例/it10 DEF-1 钉全锚（断言 :208）；wc 209 无尾换行（尾字节 0x3b）}
  - {artifact_ref: src/renderer/components/OutlinePanel.tsx, line: "7/58-69/66-67/83-102/87/89/90-101/94/98-100", 说明: 承载面①全锚今日实读（jumpTo/matchMedia 条款/div 元素跨度/onClick/
    文本 span 升格目标/折叠钮嵌套/stopPropagation/C110 收敛自证）；wc 106}
  - {artifact_ref: src/renderer/components/HistoryPanel.tsx + StatusBar.tsx, line: "HistoryPanel 96-107/111/141-149/144/155-165; StatusBar 57-72/58/60-70/65/101-102/105-107", 说明: 承载面②③④全锚今日实读; wc 199/113}
  - {artifact_ref: src/renderer/components/SearchBar.tsx + TagBatchDialog.tsx, line: "SearchBar 244-254/252/271-281/280/309-316/314; TagBatchDialog 133/135-141/136/137/138/140", 说明: 字形三站点锚今日实读（含站点③一行偏移漂移披露 §5.1）; wc 327/167}
  - {artifact_ref: src/renderer/styles/global.css, line: "229-238/243-244/440-443/455-460/462-468/470-472/1135/2488/5611", 说明: 动效 token 七枚/DEF-1 修复面空格分隔/focus-visible 全局规则/reduced-motion
    唯一媒体查询/微交互头注/keyframes 三枚/viewer padding 豁免/:2488 漂移面/EOF 追加起点 :5612（wc 5611 尾字节 0a 今日 od 实读）}
  - {artifact_ref: 守护测试锚, line: "tokens.test 81/145-148; shortcuts.test 1144-1146; bulk-pdf-plan 53-57; video-task-indicator 48-49/111-118; icon-governance 20 例; pdf-export.test 16-22", 说明: 计数钉/边界守护/
    逐字钉/块首正则/机械守护/vi.mock 工厂注入先例（本轮 N/A 登记备查）——全部今日实读在位}
  - {artifact_ref: modal-mask 枚举 + TagManageDialog.tsx, line: "18 文件/19 JSX 站点; TagManageDialog 122", 说明: 三形态 grep 今日机械复核（advisory-E 反引号盲区实证在位）; VideoSaver 232/263 + UnsavedChangesDialog 99 补面}
  - {artifact_ref: Cognee 检索, line: "recall 1 轮 + CHUNKS_LEXICAL 2 轮", 说明: 命中在册经验六坑全部主题相关注入（it( 严格词边界 grep -cE 口径/JS 正则 POSIX 盲区/rig 键盘三元组假阴性 + ' ' 字节对齐/vi.mock electron 工厂注入
    先例/U+00D7 残留扫描先剥注释 + 三站点限定/wc -l 无尾换行口径/大载荷分块写盘/vitest JSON outputFile 绝对路径正斜杠口径/taskkill PID-scoped 禁 /IM）}
```

—— 严过关（测试工程师）· expert-team-23 Phase 2 波次 2 QA 先写测试 · 2026-12-25 · 本文零源码零测试代码改动（测试设计定稿唯一交接依据；施工方按 §2 落码零自改断言权；产物只写 deliverables/expert-team-23/docs/）