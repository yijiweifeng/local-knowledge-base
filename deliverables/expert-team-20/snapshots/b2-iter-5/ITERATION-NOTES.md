# 批 2 iter-5 迭代笔记 — C108 模板斜杠（批 2 收官迭代 = 全绿点迭代）

- 日期：2026-12-24 ｜ 仓库：`E:\workspace\商城\knowledge-base` ｜ 特性位：C108 模板斜杠（批 2 五特性之 5/5）
- 地位声明：本迭代完工 = **批 2 全绿点**（类比批 1 iter-5：typecheck 8→0 = 批 1 全绿点 = v0.17.0 打包点）；本迭代**不打包不升版**（CHANGELOG/package.json version 零触——v0.18.0 归 Phase 4）
- 口径：一切计数以当轮实跑为准（spec §11 坑 #9 纪律；本文所有数字来自 vitest JSON reporter 实跑输出 + node 解析，非记忆值）；行数 = split(/\r?\n/) 口径（iter-2/3/4 同口径）；SHA256 前 16 位 = node crypto（与 Get-FileHash 互证惯例同族）

## 0. 终态对账（任务书 §三预期 vs 实测逐项——2026-12-24 当轮实跑，非记忆值）

| 项 | 任务书预期 | 实测 | 对账 |
|---|---|---|---|
| vitest 全量 | 2022 收集/2022 过/0 败 = 批 2 全绿点 | **2022/2022/0**（108 套件；JSON vitest-b2i5.json numTotalTests=2022 numPassedTests=2022 numFailedTests=0） | ✓ |
| RED 区 | 零 | **零**（failedSuites=0；逐套件 failed=0 全量枚举实证 §2） | ✓ |
| 收集失败 | 0 维持 | **0**（108 套件 = 102 基线 + 6 批 2 新增全收集） | ✓ |
| template-slash.test.ts | 11 例全转绿（3 绿守护保持）→ 14/14 | **14/14**（定向单跑 4ms；describe×5/it×14/expect×55 完整性对照——本体零改动） | ✓ |
| typecheck | 0（9 条全消解——D-6 纪律） | **零输出 = 0 错误**（TS2305×3 随三导出建件消解 + TS7006×6 随 filterSlashTemplates 类型化消解——全数自然清除零测试侧类型缺陷残留） | ✓ |
| 步骤 0 基线 | 2022/2011/11 + typecheck 9 | **实测吻合**（vitest-b2i5-baseline.json：2022/2011/11；typecheck 9 = TS2305×3 + TS7006×6 逐条与台账码谱一致）——未触发停线 | ✓ |
| 受保护绿面 | 全绿点名（siyuan 族 192 等三十套件） | **全数 failed=0**（逐套件计数 §2 表——siyuan 族 192=23+43+48+67+11 精确吻合） | ✓ |
| 快照 | 8 文件镜像 + 源==快照自验 | **8/8 MATCH**（§1 清单 sha16 双侧同值） | ✓ |
| P0 六模式 | 施工面零命中 | **零命中**（8 文件 + global.css C108 分区 64 行，§5） | ✓ |
| 桌面推演 | 建件前独立脚本镜像全量跑夹具 | **44/44 PASS 零捕获**（%TEMP%\c108-iter5-desktop\mirror.mjs——一次全绿互证，§9-1） | ✓ |

**批 2 全绿点达成声明素材 → §12（终态台账 + 五特性映射）。**

## 1. 文件清单（8 = 新增 2 + 修改 5 + 受控测试更新 1；行数 = split(/\r?\n/) 口径（iter-2/3/4 同口径）；SHA256 前 16 位 = node crypto；尾态：TS/TSX 无尾换行符 = 仓库存量惯例（新建件 slash-menu.ts/SlashMenu.tsx 与存量面惯例一致，iter-4 §1 同口径），global.css 有尾换行 = 原文件尾结构 Edit 保留（iter-3/4 同口径））

| # | 相对路径 | 类型 | UTF8 行 | SHA256(前16) | 变更要点 |
|---|---|---|---|---|---|
| 1 | src/renderer/lib/slash-menu.ts | 新增 | 182 | ed91840b441acf7d | 菜单开合信号源（system-design §5.4 建件面——related-panel/attributes-toggle 先例同族 + view-state 同批 useSyncExternalStore 快照形态）：SlashMenuState 切片 {open, customTemplates, loading, failed}（loading≠empty≠failed 口径 §5.4）+ 引用稳定快照（仅写入面替换）+ pending 槽位（信号先于编辑器挂载——consumePendingSlashMenuOpen 挂载消费，pendingEditorCursor 同款先信号后消费）+ requestSlashMenuOpen 双入口共享单点（已开 no-op 守卫 openCaptureOverlay 同款；订阅者零记 pending）+ closeSlashMenu 复位（缓存清零「缓存至菜单关闭」+ 代际++ 在途响应作废）+ tryCloseSlashMenu（closeTopLayer 序层消费：true=曾开且已关/false=序表续下）+ fetchCustomTemplates fire-and-forget（代际守卫陈旧响应丢弃；failed → 组内轻文本面数据）+ reduceSlashMenuKeydown 纯函数 reducer（system-design §5.2 状态机表逐行：IME isComposing 零拦截/ArrowUp/Down roving 线性 clamp 首尾不回绕/Enter 选中/Tab 关+放行/Esc 零拦截注册表单一入口/其余键透传正文零侵入）；头注 ADR-003 三档表落位自证 + 动作绑定层导入纪律（允许 kb import 禁组件 import）+ store.ts 零触碰声明（三先例头注体例延续） |
| 2 | src/renderer/components/SlashMenu.tsx | 新增 | 105 | 266d11af4aeda22a | 菜单浮层组件（纯展示面零 hooks——开合/过滤/高亮状态由 MarkdownEditor + 信号源承载）：容器 role=listbox aria-label「插入模板」（DESIGN §5.6 verbatim）+ 内置组（组头「内置」+ BUILTIN_DESCRIPTIONS 同语汇摘要行 TemplateDialog:20-24 副本）/自定义组（组头「我的模板」+ customSummary 首非空行 40 码点截断 :27-31 同口径副本）+ template-item 同族行（名称+摘要微行；鼠标点击行=选中 §5.1）+ option 行 role=option aria-selected + id 锚 slash-menu-option-N（aria-activedescendant 指向面）+ 展平序游标（内置先/自定义后——高亮序渲染序同源）+ 五态文本面（「正在加载模板…」/「自定义模板加载失败，请关闭后重试」:104 同文案/「无匹配模板」:92/:107 同文案/「暂无自定义模板」:112 词族轻文本化——搜索态/库空态语义区分 :105-107 口径）+ 零全空态（内置恒在 §5.4 登记不可达——flatCount===0 守卫承载）；Icon 零使用（§5.5——模板行文本形态 TemplateDialog 零图标先例同族）；头注副本词族承载登记（FENCE_RE 同口径副本先例族同构——TemplateDialog 零触碰面优先） |
| 3 | src/renderer/lib/templates.ts | 修改 | 257（+108） | 344736be486ace48 | C108 斜杠面纯函数三枚（落位提案 = templates.ts 扩展 D-1——C04 模板域纯函数族中枢同层域聚；test-plan §5 iter-5 行授权面）：findSlashTrigger（行首触发判定——码点偏移 Array.from 防代理对/当前行内后扫最近「/」且为行内首个非空白字符位→命中/扫描不越行界跨行零触发/filter=「/」后至光标文本含空格 §5.4 边界/单点判定边缘口径：同行多「/」取后扫最近者非行首→null 登记）+ filterSlashTemplates（两组过滤 fuzzyRank 同口径 TemplateDialog:60-64 先例——空词全集原序基线分/层级序/不匹配剔除；SLASH_MENU_TEMPLATE_LIMIT=50 :61/:65 先例同口径；分组产物内置先/自定义后）+ applyTemplateInsert（四步合成 §5.2：①条件「/」移除——cps[slashIndex]==='/' 才移除非「/」防御保全零覆盖 ②applyPlaceholders 既有纯函数零改动 ③前后字节保全合成 ④cursorOffset=slashIndex+模板内偏移码点合成；防御夹取 Math.min/max）+ SlashTrigger/SlashTemplateGroups 接口 + 头注 C108 增量段（fuzzy.ts 同层纯函数复用登记——「零依赖」口径=零 DOM/零 IPC/零 store 不破坏 node 直接单测面）；既有面（BUILTIN_TEMPLATES/applyPlaceholders/findDefaultTemplate/localDateStamp/localTimeLabel）零改动——templates.test 17/17 绿自证 |
| 4 | src/renderer/components/MarkdownEditor.tsx | 修改 | 427（+156） | 334627ee592ff1b2 | 斜杠面接线：①头注 C108 条目 + imports +4（templates 六名/slash-menu 六名/SlashMenu/react useMemo+KeyboardEvent 类型——ViewerEditor:20 inline type 先例同族）②C108 状态块（slashMenu 信号源快照 + slashFilter/slashHighlight 组件本地态 ADR-003 第三档 + slashTriggerRef 触发锚 + composingRef IME 守护）③slashGroups/flatSlashItems useMemo（filterSlashTemplates 实时过滤——过滤词=「/」后正文键入零独立输入框）④refreshSlashTrigger（onChange/compositionEnd 值面单一来源——UTF-16 selectionStart→码点换算/命中→锚+过滤词+高亮回首匹配+requestSlashMenuOpen；失效→触发路径关闭；面板路径锚 null 不参与关闭判定）⑤insertSlashTemplate（插入锚：触发路径=「/」码点位/面板路径=当前光标码点位；ctx C-12 date/time 本地钟+title=note.meta.title；applyTemplateInsert→setBody→closeSlashMenu→rAF 焦点归还+码点偏移→UTF-16 索引换算 setSelectionRange——insertAtCursor/pendingEditorCursor 同族手法）⑥handleSlashKeyDown（菜单未开零拦截既有面零回归；reducer 分派：高亮拦截 preventDefault/选中拦截+默认首匹配/Tab 关+零 preventDefault 放行/none 透传——Esc 零拦截全局注册表单一入口）⑦pending 挂载消费 effect + 卸载清理（getSlashMenuState().open 守卫幂等——切笔记菜单随卸载 §5.4 边界）+ 关闭复位 effect（open false 共用路径本地态归零 §5.3 过滤态清零）⑧JSX：editor-textarea-wrap 锚定层包裹（position relative 浮层底缘下挂 §5.1——布局等价 flex:1+column）+ textarea 增 onChange 触发刷新/onKeyDown/onCompositionStart/End/aria-activedescendant + SlashMenu 条件渲染；onPaste 面全字面量字节在位（markdown-editor-paste 4/4 绿实证——仅缩进前缀 +2 空格重排 §3-⑪ 登记） |
| 5 | src/renderer/lib/commands.ts | 修改 | 604（+20） | 9bde2791ace087e5 | template.insert 动作（template.save 之后模板命令族聚位）：id 'template.insert' + label「从模板插入」逐字（§6.4 定稿）+ keywords 定稿六枚 ['模板','插入','斜杠','template','insert','slash']（template.new 既有「模板」枚不具判别力取 distinctive 枚——测试断言面'斜杠'/'slash' 在位）+ group 动作 + when 有选中笔记（note.attributes 同款先例）+ run 确保编辑态（非编辑态先 startEditing；重读编辑态再发开信号——锁定拦截未进编辑态→零 pending 置位防陈旧槽位）+ 头注批 2 增量行（38→39 动作体例——批 1 note.attributes/note.related 与批 2 view.calendar/view.database 四行同族）+ import requestSlashMenuOpen（slash-menu 信号源——OQ9 双入口原则防行为分叉）；动作注释块含 DESIGN §5.2/system-design §5.4 pending 机制/§6.4 keywords 定稿源/受控更新登记指引 |
| 6 | src/renderer/lib/shortcut-table.ts | 修改 | 358（+14） | 17f7be532cff0b54 | slashMenu Esc 序表组末插位（四处同步义务①②本文件承载）：①头注 C108 行（tagColorPicker 之后组末——编辑态作用域非模态浮层/不入 overlayOpen inNoteFind 同办/无执行态 Esc 即关 hitsPreview 同口径/信号源注册即开态零 store 触达面/四处同步①②③④归属登记）+ closeTopLayer docstring 终态序表更新（C108 slashMenu 组末插位——「Esc 先关菜单再触发编辑态脏检查」前插语义 DESIGN §5.9/§10 verbatim）②closeTopLayer 实现插位（tagColorPicker 检查之后、终态三段之前——tryCloseSlashMenu() 序层消费 true 即止）③overlayOpen 零改动确认（App.tsx 零触碰——非模态不入名单 18 项不变；shortcuts.test App.tsx 源码级静态断言面零碰撞 131/131 绿自证）+ import tryCloseSlashMenu（related-panel import 同族位）+ overlay.close label 增「模板斜杠菜单」词（标签族 toContain 断言面零破坏——C88/C48/C44 每层词族入 label 先例同族，§3-④ 登记）；测试守护面：'slashMenu' token 在位（头注+docstring 双处）+ tagColorPicker 邻接 400 字符内（头注行「slashMenu tagColorPicker 之后组末」邻接实证） |
| 7 | src/renderer/styles/global.css | 修改 | 4502（+62） | 921ae570e8fcbc72 | 文末 C108 分区 append-only（既有规则零改动——tokens.test 13/13 + history-panel/item-list-search/video-task-indicator 钉全绿自证；C87/C86 分区零触碰）：.editor-textarea-wrap（position relative 菜单锚 + flex:1+min-height:0+min-width:0+column 布局等价原直接子面）/.slash-menu（面板族配方 link-panel 同配方 surface+1px border+radius-lg+shadow-lg/z 45 阶梯/绝对定位 top:100% textarea 底缘下挂/宽随编辑列+max-width --layout-modal-width 480px 收敛 §5.8/max-height 40vh 内部滚动——视口相对高度结构值豁免档 template-list 30vh 先例/margin-top space-2xs/入场 kb-rise-sm-in duration-base ease-out 既有二选零新动效零新缓动）/.slash-menu-group（组头弱化四 token link-panel-title 同配方 micro/600/text-faint/0.08em+nowrap §5.8）/.slash-menu .template-item（既有族叠加——横距 space-sm 收敛+min-width:0 ellipsis 承载）/.slash-menu-item-active（高亮浅染 history-item-active 同族 accent-softer——瞬态高亮不占常驻 accent 配额批 1 §8 口径）；全颜色 var() 零 hex 零 rgba 零新 token（P0 扫描实证含注释面）；尾换行保留 |
| 8 | src/renderer/lib/__tests__/bulk-pdf-plan.test.ts | 受控更新 | 59（±0） | 0c1ae17bda32b7b1 | 计数守护 38→39（§8.1 受控登记——test-plan §5 碰撞表预登记「命令计数 36→39｜iter-1/2/5 三动作落地」第三触发）：三行变更（describe 标题前插「0.18.0 批 2 iter-5 C108 受控更新 38→39——template.insert 模板斜杠插入唯一增量」条目/it 标题 =38→=39 + 词族增「C108 模板斜杠插入动作」/toHaveLength(38)→(39) + 行注释同族体例更新）；零弱化自验三件：it( 7 不变/expect( 10 不变/旧值 toHaveLength(38) 全文子串检索 false；断言仍为精确计数零弱化（iter-2 受控①同款纪律） |

**足迹自验**：会话施工窗（≥18:19Z）内 src 改动恰为上表 8 文件——窗口内另 5 文件（wiki-refs/wiki-links/block-embed/BlockEmbed/ViewerEditor，mtime 18:07-18:10Z）经 sha16 对照 iter-4 登记值 **5/5 MATCH 内容零变化实证**（归因 = iter-4 自身施工窗落点，早于本会话首写；iter-4 §3-⑫ 环境性 mtime 登记同族观察）。

## 2. 测试与 typecheck 实测计数（当轮实跑——全量 JSON：C:\Users\87110\AppData\Local\Temp\expert-team20-gate\vitest-b2i5.json；基线 JSON：vitest-b2i5-baseline.json）

- **基线（步骤 0，动工前亲跑）**：108 文件（107 绿 + template-slash 1 红）/ 2022 收集 / 2011 过 / 11 败 / 收集失败 0 套件；typecheck 9（TS2305×3 L66 import 三名单 + TS7006×6 L139/140/145/146/148/159 回调参数——码谱与任务书/iter-4 §4 登记逐条一致）。基线=台账吻合，停线条款未触发。
- **终态（完工全量）**：**2022 收集 / 2022 过 / 0 败 / 108 套件 / 收集失败 0 = 批 2 全绿点**；typecheck **零输出 = 0 错误**。
- **定向**：template-slash.test.ts 单跑 14/14（4ms）。
- **受保护绿面逐套件点名（终态 JSON 实枚——全数 failed=0）**：siyuan 族 192（siyuan-client 23 + siyuan-convert 43 + siyuan-sync-engine 48 + siyuan-sync-planner 67 + siyuan-sync-store 11；另 siyuan-sync-manager 17 独立套件绿）/ note-service 30 / block-anchor 16 / wiki-links 48 / wiki-refs 15 / database-view 14 / calendar-view 12 / query-block 11 / preview-text 21 / shortcuts 131 / batch1-contract-guards 10 / ipc-contract 59 / icon-governance 20 / media-player 10 / bulk-pdf-plan 7（受控后仍 7 例零弱化）/ history-service 24 / draft-guard 8 / tokens 13 / item-list 族 4+4（lock-badge + search）/ bulk-action-bar 7 / prefs-service 65 / prefs-view-state 8 / history-panel 7 / search-syntax 62 / headings 34 / related-notes 20 / mcp-tools 56 / url-sanitize 30 / summary 24（另 summary-service 14）/ templates 17 / markdown-editor-paste 4 / query-history 13 / template-slash 14（11 转绿+3 守护）。
- **红相位掩盖族核验**：template-slash 11 例系红相位已执行面（基线 11 败 = 断言失败面实证，非潜伏收集失败型）——建件后一次全绿 = 零测试自身矛盾显形/零不可满足断言/零下游被掩盖断言新失败（§11 登记）。

## 3. 偏差登记（诚实披露全量——本轮零停线零 blocking；设计双源冲突收敛 + 实现口径收敛 + 边缘判定登记）

| # | 偏差/裁定 | 登记 |
|---|---|---|
| ① | **信号源辖面双源冲突收敛**（system-design §5.4「开态/过滤串/高亮索引模块级信号源」vs ADR-003 三档表「C108 菜单高亮项 = 组件内部 UI 态档——组件本地 useState」） | ADR-003（Accepted 裁定文档，制度化机制选择口径——「批 2 两处新共享面零机制论证成本直接落位」其表内 slash-menu.ts 落位明确为「菜单开合——命令面板与『/』双入口共享面」）优先于实现设计文档描述面：信号源辖开态 + 自定义组缓存切片（真跨组件共享面）；过滤词/高亮索引 = MarkdownEditor 组件本地 useState（第三档）。过滤词值面本质 = textarea 正文派生态（「/」后文本）——组件本地承载天然单源。先例族 = iter-3 §3 设计双源冲突收敛登记 |
| ② | **面板入口（template.insert）路径口径**（设计未钉面） | 零「/」锚：过滤词恒空串（全集展示）；插入位 = 选择时刻当前光标码点位（applyTemplateInsert 条件移除天然承接——光标非「/」位零移除）；触发判定刷新不关闭面板路径菜单（slashTriggerRef null 不参与「触发失效→关闭」判定——过滤面 = 触发路径专属口径，§5.1 过滤词 =「/」后正文键入 verbatim 推导）；IME/键盘状态机同适用（reducer 与锚无关）。升级路径：若批 3+ 设计钉面板路径过滤面，增量局部（refreshSlashTrigger 分支） |
| ③ | **applyTemplateInsert 条件移除读法**（四步契约①「slashIndex 码点处『/』移除」vs 夹具 '旧内容' slashIndex 0 body[0]='旧' 期望字节保全） | 实现 = 仅 cps[slashIndex]==='/' 时移除，非「/」形态防御性原样保全（零覆盖纪律扩展读法）——测试断言为唯一裁决（it1 消息「触发『/』移除…旧内容字节保全」双语义并存实证）；夹具 it3（'第一行\n/第二行剩余' slashIndex 4='「/」'）承载真移除语义。红相位掩盖族零显形互证（11 例一次全绿） |
| ④ | **overlay.close label 增「模板斜杠菜单」词**（四处同步清单未含 label 面） | 先例族驱动：C88 relatedPanel/C48 hitsPreview/C44 captureOverlay 每层词族入 label 枚举面（现行 label 实证含「相关笔记面板/命中预览/快速收集」）+ 快捷键帮助面板准确性义务；shortcuts.test label 断言族全 toContain 包含式判定——零破坏（131/131 绿自证）。登记为第五同步面（先例族同构，非四处清单扩权——清单义务①②③④全数履行） |
| ⑤ | **触发判定承载面**（system-design §5.2「IME 守护：textarea keydown 既有面」vs 实现 onChange/compositionEnd 值面） | keydown 面承载状态机拦截（isComposing 守护 verbatim 入 reducer 首行）；触发判定/过滤累积承载面 = onChange 值面单一来源（selectionStart UTF-16→码点换算在函数内）+ compositionEnd 补完（浏览器组合事件序差异——compositionend/change 先后不定——幂等重算天然吸收）。语义等价论证：过滤词 =「/」后正文键入文本——值面即其天然单源；keydown 时点新值未生效无法承载值派生状态。登记口径差非语义差 |
| ⑥ | **BUILTIN_DESCRIPTIONS/customSummary 同语汇副本**（TemplateDialog.tsx:20-31 未导出） | 副本而非导出/提取：FENCE_RE 同口径逐模块副本先例族同构（iter-4 教训 3 第六枚族——wiki-links extractHeadingLines 镜像先例）；TemplateDialog 零触碰面优先（icon-governance B6 登记站点邻接件）。双源漂移风险登记：文案未来变更须双处同步（或批 3+ 迁 lib 共享模块——编排者调度面） |
| ⑦ | **Enter 零命中 no-op 边界**（菜单开态过滤零匹配按 Enter） | 零操作菜单留开态（Esc 可关）——设计未钉该边界；「默认首匹配」语义在零命中时无匹配可落，插入空操作强关菜单反违「Esc 即关」单一关闭语义注册。登记边缘口径（rig 走查观察项） |
| ⑧ | **高亮索引过滤词变化复位首匹配**（§5.2 roving clamp 未言复位面） | 过滤词变化 → setSlashHighlight(0)（「默认首匹配」§5.2 verbatim 推导——roving 起点随清单重排复位；不复位则高亮位可能越界/错位指向）；渲染面另有 Math.min clamp 双保险。登记实现判定 |
| ⑨ | **Backspace 口径双读收敛**（system-design §5.2「过滤回退（过滤串为空 → no-op，菜单不关闭）」） | reducer default 分支零拦截放行（no-op verbatim）——过滤回退 = 正文回退值面同源自然承载；「菜单不关闭」读法 = reducer 层不主动关闭（零 close 动作）；「/」本体被删除时触发判定重算失效 → 关闭（§5.3「用户自行删除」零吞字符纪律——值面裁决）。两读观测等价（过滤串与正文同一值面），登记收敛 |
| ⑩ | **菜单 max-height 40vh 结构值**（§5.4 边界「菜单 max-height 随视口收敛」未钉数值） | 40vh 取 template-list 30vh 视口相对高度豁免档同族放大（菜单浮层跨 editor-actions 区下挂——30vh 偏保守）；结构值豁免口径在册（global.css 86vh/70vh/30vh 先例族）。rig 走查观察项（960px 档视口收敛实证） |
| ⑪ | **MarkdownEditor onPaste 面缩进重排**（editor-textarea-wrap 包裹致 textarea 块整体 +2 空格前缀） | onPaste 全部源码断言字面量字节在位实证（markdown-editor-paste.test 4/4 绿——indexOf 字面量/matchAll 调用计数/窗口 toContain 三族断言全数保持；字面量匹配不含行首空白前缀故缩进零影响）；布局等价（wrap flex:1+column = 原直接子面）；零语义变更。登记披露（源码级结构断言邻接面重排先例——media-player「四件齐」verbatim 移置纪律同族审慎执行） |
| ⑫ | **桌面推演零捕获**（iter-4 捕获 1 枚 vs 本轮 0 枚） | 镜像脚本一次 44/44 全过——非推演纪律松弛，系三函数契约（码点算术/分组序/条件移除）经测试头注夹具算术披露 + 镜像预验全量闭合（iter-3 §9-2「一次全绿也是收敛形态」同族）；实现 bug 零入仓 = 纪律目标达成形态 |
| ⑬ | **基线窗口 mtime 观察**（iter-4 面 5 文件 18:07-18:10Z 落点） | 归因 = iter-4 自身施工窗（其笔记/快照落盘 02:11-02:13 local 前序）；sha16 对照 iter-4 登记值 5/5 MATCH 内容零变化实证——非本会话触碰（本会话首写 18:19Z）；iter-4 §3-⑫ 环境性 mtime 登记同族观察，如实披露 |

## 4. 遗留预期红清单（批 2 后续责任——**预期 = 零红**：全量 0 败实证；以下为 rig/e2e 人工走查面与编排者侧登记，非测试红）

- **测试红：零**（2022/2022/0——批 2 全绿点；批 2 无后续测试迭代）。
- C108 rig/e2e 人工走查面（test-plan §7.1 行 10 + 行 161——归 Phase 4 rig + e2e）：浮层形态/z 45 阶梯/入场动效两档（本实现选 kb-rise-sm-in base 档）/高亮浅染/键盘全路径实测（触发/流转/选择/Esc）/菜单开合信号源/keydown 拦截/textarea 焦点保持族/template:list 拉取面/960px 编辑列走查（走查清单 5：DESIGN 附录 B）。
- C108 视觉走查细节：max-height 40vh 视口收敛实证（§3-⑩）/Enter 零命中边界观感（§3-⑦）/面板路径插入位光标语义观感（§3-②）。
- DESIGN §10 序表摘录四处同步义务④（deliverables 禁触面）：DESIGN.md §10 批 2 终态序表摘录**已含 slashMenu 行**（设计文档撰写期预含——编排者侧零动作确认即可；本笔记 §1-6 为施工面实证对照）。
- 批 2 全序受控点计数：iter-3 §11 登记面「七枚维持」+ 本迭代 bulk-pdf-plan 第三触发（§8.1）——全序序列号归编排者台账核定（本笔记按触发事实登记不预编号）。
- OQ1-OQ7 代理裁定「待用户复核」状态延续（OPEN-DECISIONS 在册——与 C108 零交集，批末沉淀面编排者汇总）。

## 5. P0 自检结果（实跑——六模式 × 8 改动文件 + global.css C108 分区 64 行，node 脚本当轮落 %TEMP%\c108-iter5-desktop\ 不入仓；口径 = b2-iter-2 §5 / b2-iter-3 §5 / b2-iter-4 §5 先例：raw 含注释面不剥离加严 + global.css 按 C108 分区扫描 + P01_RE/EXTENDED_RE 取 icon-governance.test.ts:74/:88 同源正则）

| 模式 | 结果 |
|---|---|
| ① emoji 主正则（P01_RE 全区 /gu 码位——icon-governance 同口径）+ 扩展区 7 码位（U+2023/2191/2193/23E9/23EA/25B8/25BE） | 8 文件 + C108 分区**零命中**（注释面 U+ 记法纪律兑现——iter-1g §0 先例：新增注释面零字形字面量；「Esc 先关菜单」「零吞字符纪律」等交互文案 = 设计文档字句汉字面；ArrowUp/ArrowDown 词族记法零字形字面量——U+2191/U+2193 扩展区码位规避，本笔记同纪律） |
| ② 紫粉渐变（六 hex + iter-1g 扩展集 c084fc/e879f9/fb7185/f0abfc/9333ea/db2777 + from-purple/to-pink/via-* 类名） | **零命中**（C108 分区全 var 零 hex 字面量含注释面——token 分区扫描实测；tokens.test 13/13 绿自证） |
| ③ bounce 缓动（cubic-bezier 控制点越界 [0,1] + bounce/elastic 关键字） | **零命中**——入场动效 = kb-rise-sm-in 既有 keyframes + var(--duration-base)/var(--ease-out) token 引用（P0-3 零新缓动零弹跳；全局 reduced-motion 归零规则自动覆盖零逐组件处理） |
| ④ 硬编码颜色走 token | TS/TSX 7 文件零色值字面量（hex/rgba/hsla 扫描 CLEAN 含注释面）；global.css C108 分区零 hex 零 rgba（node 扫描实测——浮层/组头/行/高亮全 var()：--surface/--border/--radius-lg/--shadow-lg/--text-faint/--font-size-micro/--space-*/--accent-softer/--layout-modal-width/--duration-base/--ease-out）；结构字面量仅 1px 发丝 border + z-index 45 + 40vh + 0.08em + 600（⑥ 豁免族在册——link-panel-title/template-list 先例同族） |
| ⑤ Lorem / Welcome to Our App / Sign up today | **零命中**（UI 文案全按设计文档字句：插入模板/内置/我的模板/正在加载模板…/自定义模板加载失败，请关闭后重试/无匹配模板/暂无自定义模板/从模板插入/模板斜杠菜单——DESIGN §5.1/§5.4/§5.6 + §6.4 verbatim 面） |
| ⑥ 块注释 glob 字面量（**/ 形态；JSDoc 定界符剥离后判定） | **零命中**（8 文件全文子串扫描） |

**合计命中：0**（六模式 × 9 扫描面）。

## 6. 禁触合规声明

- **template-slash.test.ts 本体：零改动**（11 例断言原文不动——转绿靠实现；it( 14/expect( 55/describe( 5 磁盘实测登记；mtime 2026-12-23T16:29:27Z 早于本会话施工窗 18:19Z——零 Edit 调用动作日志自证；反作弊门五项全守：零删 import/零删测试/零弱化断言/零加 any/零 skip/零 it.only）。红相位掩盖族口径：11 例 = 红相位已执行面（断言失败面非潜伏型）——建件后一次全绿零显形（§11），停线条款（先例 = iter-2 裁决闭环链）未启动。
- **不打包不升版**：package.json/CHANGELOG.md **零触碰**（mtime 2026-12-23T14:33Z 早于会话窗实证；v0.17.0 保持；9 运行时依赖红线零新增——fuzzy.ts/react useSyncExternalStore 均既有原语，ADR-001 零依赖红线承接）。
- **零新增 IPC 频道**：shared/ipc.ts（mtime 16:48Z）/preload/index.ts（16:48Z）/main/index.ts（14:20Z）/main/ipc-handlers.ts（16:51Z）**零触碰**——频道 83 不变；推送频道 7 枚不变；template:list 既有频道只读消费（system-design §5.1 零新写面/零 .kbmeta 写——TemplateService 独占写纪律不变）；ipc-contract 59/59 绿自证。
- **store.ts 零触碰**（mtime 17:39Z 早于会话窗）：零新增状态/零新增动作/零 set 调用增项——ADR-003 carve-out 触发条件未 met（slash-menu.ts = 三档表第一档模块级信号源标准机制，非动作层受控增项；§8.2 登记）；store 消费套件全绿自证（prefs-service 65/shortcuts 131/contract-guards 10 等）。
- **iter-4 面零触**：wiki-refs.ts/wiki-links.ts/block-embed.ts/BlockEmbed.tsx/ViewerEditor.tsx **sha16 对照 iter-4 登记值 5/5 MATCH**（内容零变化实证；mtime 落点归因 iter-4 自身施工窗——§3-⑬）。
- **icon 面零触**：icon-paths 四文件（mtime 17:16Z）/Icon.tsx（02:33Z）/icon-governance.test 零触碰——C108 零新增图标名零图标使用（DESIGN §5.5 Icon 零使用 verbatim）；登记册 20/20 机械守纪面零擅改。
- **front-matter 新键禁止/noteFingerprint 零影响/INDEX_FILE_VERSION 不动**：shared/types.ts（16:43Z）/shared/constants.ts（16:43Z）零触碰；C108 = 正文文本插入面零 front-matter 涉入零指纹参与零索引版本变更。
- **侧车红线承接**：core/main 层（siyuan-convert/sync 引擎/FrontmatterCodec/NoteService/PrefsService/vault-watcher/summary 侧车）**零触碰**——siyuan 族 192 绿自证；零新侧车。
- **真实库 E:\tool\zsk\data：零触碰**（动作日志全量自证——零命令访问该路径；测试只用夹具；不启动应用不跑 rig——rig 属 Phase 4）。
- **既有测试文件零编辑**（唯一例外 = §8.1 受控登记 bulk-pdf-plan.test.ts 三行——test-plan §5 碰撞表预登记授权面）：shortcuts.test/markdown-editor-paste.test/templates.test/calendar-view.test/database-view.test/block-anchor.test 等零触（全绿自证）。
- **TemplateDialog.tsx/App.tsx/SettingsDialog.tsx/daily-note.ts/quick-capture.ts**：零触碰（App.tsx overlayOpen 名单零改动 = 四处同步③实证；TemplateDialog 词族副本承载 §3-⑥）。
- **global.css**：仅文末 append-only C108 分区（既有规则零改动——iter-3/4 同纪律；tokens.test 13/13 绿自证）。
- **git：零操作**（全程未执行任何 git 命令——快照 = 回滚锚点；提交信息草稿归 Phase 4 编排者）。
- **deliverables 文档：只读**（本目录快照 8 文件 + 本笔记为唯一新增产物）。

## 7. 提交信息草稿（Phase 4 汇总用——本迭代零 git 操作）

```
feat(renderer): 批2-iter5 C108 模板斜杠——行首「/」触发 + 斜杠菜单 + template.insert 双入口（批 2 收官：全绿点 2022/2022/0 + typecheck 0）

- renderer/lib/templates.ts：C108 斜杠面纯函数三枚（findSlashTrigger 行首触发判定——C-11 行首口径/码点偏移/后扫限当前行内 + filterSlashTemplates 两组过滤 fuzzyRank 同口径 + applyTemplateInsert 四步插入合成——条件「/」移除/变量渲染/零覆盖/光标码点合成）
- renderer/lib/slash-menu.ts：菜单开合信号源新建件（ADR-003 三档表第一档——双入口共享面 + pending 槽位先信号后消费 + template:list fire-and-forget 代际守卫 + keydown reducer 外提纯函数）
- renderer/components/SlashMenu.tsx：菜单浮层新建件（面板族配方 + z 45 + kb-rise-sm-in base 档 / 内置+我的模板两组 / 五态文本面 / listbox+aria-activedescendant / Icon 零使用）
- renderer/components/MarkdownEditor.tsx：斜杠面接线（onChange 值面单一来源触发判定 + composingRef IME 守护 + 键盘状态机 + 插入光标码点→UTF-16 换算落位 + pending 消费 + 卸载清理菜单随卸载）
- renderer/lib/commands.ts：template.insert 动作（label「从模板插入」+ keywords 定稿六枚 + when 有选中 + 确保编辑态防陈旧 pending；38→39 动作）
- renderer/lib/shortcut-table.ts：Esc 序表 slashMenu 组末插位四处同步①②（tagColorPicker 后终态三段前——「Esc 先关菜单再触发编辑态脏检查」；overlay.close label 词族增补）
- global.css：C108 分区 append-only（浮层面板族配方全 var / 组头弱化四 token / 高亮 accent-softer / 既有 keyframes 零新动效）
- 台账：2022 收集/2022 过/0 败 = 批 2 全绿点（RED 区零；收集失败 0）；typecheck 9→0（TS2305×3+TS7006×6 随建件全消解——D-6）；P0 六模式施工面零命中
```

**批 2 收官 feat 行（Phase 4/收官 git 补提交披露用）**：

```
feat: 批 2（v0.18.0）结构化组织五特性全落地——C85 日历视图 + C84 数据库视图 + C87 查询块 + C86 块引用 + C108 模板斜杠（批 2 全绿点：vitest 2022/2022/0 + typecheck 0；五迭代 iter-1..iter-5 + 治理搭载 iter-1g）
```

## 8. 受控更新登记（任务书 §四授权面——编排者门禁核验依据）

### 8.1 bulk-pdf-plan 登记条目（任务书 §四.1 条件触发制）：**已触发**（批 2 全序第三触发——序列号归编排者台账核定）

- **改了什么**：src/renderer/lib/__tests__/bulk-pdf-plan.test.ts 三行——describe 标题前插「0.18.0 批 2 iter-5 C108 受控更新 38→39——template.insert 模板斜杠插入唯一增量」条目（既有条目零改动）；it 标题「静态动作 id 计数 = 38」→「= 39」+ 词族增「C108 模板斜杠插入动作」；toHaveLength(38)→toHaveLength(39) + 行注释同族体例更新（「批 2 iter-5 C108 唯一动作增量 = template.insert 从模板插入，DESIGN §6.4 定稿表；C85/C84/C88/C83/C82 先例同纪律——断言仍为精确计数零弱化」）。
- **为什么**：commands.ts 静态动作 id 计数 38→39（template.insert = 批 2 第三动作增量——批 2 ≤3/批纪律顶格：view.calendar 36→37 + view.database 37→38 + template.insert 38→39）；不更新则计数守护必红（精确计数断言）。
- **依据**：任务书 §四.1 条件触发制 + test-plan §5 受控更新碰撞面表「bulk-pdf-plan.test.ts 命令计数 36→39｜iter-1/2/5 三动作落地｜33→34→35→36 三例在册惯例（DESIGN §6.4 预评估）」+ DESIGN §6.4 定稿表 + iter-2 受控①（37→38）同族先例。
- **零弱化自验三件（iter-2 §11.3 同构）**：it( 计数 7 零变化 / expect( 计数 10 零变化（node substring 计数）/ 旧值 toHaveLength(38) 全文子串检索 false + 新值 (39) 在位 true；断言仍为精确计数（非放宽区间）；其余 6 例文本零触达。修后 sha16=0c1ae17bda32b7b1（快照镜像同源钉死）。

### 8.2 store 函数面（任务书 §四.2 ADR-003 carve-out）：**未触发**

零 store.set 调用增项/零动作编排/零参数化增项——slash-menu.ts = ADR-003 三档表第一档「模块级信号源」标准机制预登记落位面（表内 verbatim「lib/slash-menu.ts（C108 菜单开合——命令面板与『/』双入口共享面）」）；动作层受控增项三条件判据（动作语义参数化/受控增量/测试受控登记）零满足。commands.ts template.insert run 消费既有 startEditing（零改动）。

### 8.3 图标（任务书 §四.3）：**未触发**

零新增图标名零图标使用（DESIGN §5.5「Icon 零使用（模板行文本形态——TemplateDialog 零图标先例同族）」verbatim）；既有 29 注册名零触达；icon-governance 登记册零擅改（20/20 机械守纪面全绿自证）。

### 8.4 注释面纪律（任务书 §四.4）：**兑现**

新注释零字形字面量（U+ 记法纪律——P0 ① 扫描零命中实证：扩展区 7 码位含 ↑↓ 规避，ArrowUp/ArrowDown 词族记法）；「Esc 插位守护」族交互文案按设计文档字句（「Esc 先关菜单再触发编辑态脏检查」DESIGN §5.9 verbatim/「零吞字符纪律」system-design §5.2 verbatim/「先信号后消费」system-design §5.4 verbatim/「缓存至菜单关闭」verbatim/「注册即开态」C88 先例词族）。

### 8.5 其余测试面零触声明

shortcuts.test（131）/markdown-editor-paste.test（4）/templates.test（17）/calendar-view.test（12）/database-view.test（14）/block-anchor.test（16）/icon-governance.test（20）等全数零编辑——全绿自证；MarkdownEditor.tsx onPaste 面缩进重排披露见 §3-⑪（字面量断言面 4/4 绿实证零语义变更）。

## 9. 教训沉淀

1. **桌面推演镜像脚本「一次全过」形态**：本轮 44/44 零捕获（iter-4 捕获 1 枚）——推演纪律的价值 = 预验闭合而非必捕 bug：三函数契约经测试头注夹具算术披露（码点合成 0+4=4/14/astral 2、触发偏移 E:/tool=7 等）+ 镜像独立实现互证，实现一次转绿零返工。登记：推演脚本与镜像实现同构风险（自证循环）由「夹具原文照抄 + 断言消息语义核对」缓解——镜像只验算术不验契约理解，契约理解经头注 EARS 回溯面承载。
2. **ADR（裁定文档）优先于实现设计文档描述面**：§3-① 双源冲突收敛——ADR-003 三档表系 Accepted 制度化口径且落位表 verbatim 点名 slash-menu.ts 辖面（「菜单开合——双入口共享面」），实现设计文档 §5.4 描述面（过滤串/高亮索引入信号源）让位；收敛登记透明（升级路径在册）。先例族 = iter-3 §3 设计双源冲突收敛。
3. **源码结构断言碰撞预检三族法**（iter-1g 字形代理串教训之非字形面正向执行）：施工前盘点 commands.ts 消费断言面五文件（bulk-pdf-plan 计数族/calendar-view+database-view+template-slash includes 族/batch1-contract-guards 登记族）+ MarkdownEditor.tsx 字面量族（markdown-editor-paste 四案）+ shortcut-table 邻接族（shortcuts label toContain/App.tsx overlayOpen 静态断言）+ templates.ts 消费面九文件（named import 零形状锁）——零碰撞零停线。固化：改既有文件前先 grep 测试面 readFile+断言三族（计数/字面量/包含式）。
4. **受控更新第三触发族定型**（bulk-pdf-plan 36→37→38→39 三迭代节奏）：describe 标题「唯一增量」前插条目 + toHaveLength 值行注释同族体例 + 零弱化自验三件（it 计数/expect 计数/旧值残留）——批 3+ 动作增量轮可直接援引。
5. **值面单一来源 IME/触发防御**：keydown 面只承载拦截判定（isComposing verbatim 入 reducer），触发词/过滤态全走 onChange+compositionEnd 幂等重算——浏览器组合事件序差异（compositionend/change 先后不定）天然吸收，零竞态标志位；selectionStart UTF-16→码点换算单点收敛于 refreshSlashTrigger/insertSlashTemplate 两函数（findSlashTrigger 码点契约与 DOM API UTF-16 契约的唯一桥接面）。
6. **ES 信号源「已开 no-op + 代际守卫」组合**：requestSlashMenuOpen 已开 no-op（openCaptureOverlay 守卫同款）防重复拉取；closeSlashMenu 代际++ 作废在途响应（fetch .then/.catch 双侧代际核对）——菜单快速开合/切笔记卸载竞态零陈旧写入；pending 槽位与快照订阅双通道并存（挂载消费复位本地态——先信号后消费完整闭环）。

## 10. Cognee 记录

- **recall（动工前检索）**：query="C108 模板斜杠 批2 转义双读"，dataset=project-LocalKnowledgeBase，top_k=5 → **命中 4 条**（直接命中：批 2 设计轮 C108 裁定要点——行首「/」触发防路径误触/textarea 焦点保持+keydown 拦截/插入=移除触发斜杠+insertAtCursor+applyPlaceholders/{{title}}=当前笔记标题裁定/Esc 序表组末插位四处同步/template.insert 面板动作；批 2 icon 预算与命令面板 36→39 顶格面；iter-4 台账终态 2022/2011/11 + RED 区谱系（步骤 0 基线核验对照源）；devshim/UTF8/findstr 假阴性纪律族——邻接数据集弱相关）。
- **remember（任务后沉淀）**：dataset=project-LocalKnowledgeBase → **data_id=c3b91037-596c-4ee7-9164-82d23fd895de**（add pipeline_run 26d4d9b0-3bee-4752-aa84-912f995b29ef PipelineRunCompleted；cognify pipeline_run 968b419a-75d5-4f8c-a937-de9393d056a7 PipelineRunCompleted——建索引完成）。内容按模板：日期/任务类型/涉及项目/关键结论（C108 四件套落位 + 全绿点终态）/踩坑记录三枚（ADR 优先双源收敛/面板路径口径/条件移除读法——现象→根因→方案）/可复用经验四枚（推演零捕获形态/断言碰撞预检三族法/受控第三触发定型/值面单一来源 IME 防御）/相关命令（定向/全量 JSON/typecheck）。

## 11. 停线裁决登记——本轮零停线（红相位掩盖族核验 + 停线条款逐项核验记录；§0-§10 登记面完整）

- **停线条款核验**（任务书 §三红相位掩盖族口径 + §九）：template-slash 11 例系**红相位已执行面**（断言失败面，非潜伏型——基线实跑 11 败即执行证据，与 iter-3 query-block 收集失败侧「从未真正执行」型不同族）；建件后定向首跑 **14/14 一次全绿**（4ms）——零测试自身矛盾显形、零不可满足断言、零下游被掩盖断言新失败（终态全量 2022/2022/0 复验）。**停线协议未启动**（先例 = iter-2 裁决闭环链/iter-3 §11 零停线收敛形态同族——核验动作与证据在案非沉默）。
- **桌面推演预验**（iter-3/iter-4 先例承接）：建件前镜像脚本全量跑夹具 **44/44 PASS**（%TEMP%\c108-iter5-desktop\mirror.mjs——三函数镜像实现 + fuzzyRank/applyPlaceholders 移植 + template-slash 红 9 例纯函数夹具 + 绿守护关联面 2 组原文照抄）；推演与实测全绿互证，夹具算术披露（测试头注 L40-54）零矛盾；实现 bug 零入仓。
- **基线停线核验**（步骤 0）：实测 2022/2011/11 + typecheck 9 与任务书台账逐项吻合——「基线不符立即停线上报」条款未触发。
- **批 2 全序受控点计数**：iter-3 §11 登记面「七枚维持」基础上的本迭代增量 = bulk-pdf-plan 第三触发（§8.1 受控登记）——全序序列号归编排者台账核定（本笔记按触发事实登记不预编号）。

## 12. 批 2 全绿点达成声明素材（终态台账 + 五特性映射——Phase 4 QA 报告/v0.18.0 打包/收官披露消费面）

### 12.1 终态台账（当轮实跑——非记忆值）

| 项 | 批 2 起点（QA 红相位） | iter-1..4 演进 | **iter-5 终态（全绿点）** |
|---|---|---|---|
| 测试文件 | 108（102 基线 + 6 新增） | 收集失败 3→1→0 套件 | **108 套件全收集全绿** |
| 用例 | 1984 收集/1951 过/33 败 | 1986/25（iter-2）→ 2011/14（iter-3）→ 2011/11（iter-4） | **2022 收集/2022 过/0 败** |
| typecheck | 64 噪声 | 21（iter-2/3）→ 9（iter-4） | **0（零输出）** |
| 动作计数 | 36 | 37（iter-1）→ 38（iter-2） | **39 顶格**（≤3/批纪律达标零余量——批 3 预警在册 DESIGN §6.4/§11） |
| 版本 | v0.17.0 | v0.17.0 | **v0.17.0（不打包不升版——v0.18.0 归 Phase 4）** |

### 12.2 五特性映射（spec §9 EARS ↔ 测试套件 ↔ 落位模块）

| 特性 | 迭代 | 测试套件（终态例数） | 核心落位 |
|---|---|---|---|
| C85 日历视图 | iter-1 | calendar-view.test 12 + prefs-view-state.test 8 | renderer/lib/calendar-view.ts + CalendarView.tsx + view-state.ts 信号源 + prefs:setViewState 频道 + view.calendar 动作 |
| C84 数据库轻量视图 | iter-2 | database-view.test 14 | renderer/lib/database-view.ts + DatabaseView.tsx + view.database 动作（受控点③④收敛面） |
| C87 文内查询块 | iter-3 | query-block.test 11 | shared/query-block.ts + QueryBlock.tsx（react-markdown pre 拦截） |
| C86 块级引用与嵌入 | iter-4 | block-anchor.test 16 | shared/wiki-refs parseBlockAnchor + wiki-links 块锚扩展 + block-embed.ts + BlockEmbed.tsx + ViewerEditor 段序渲染 |
| **C108 模板斜杠** | **iter-5（本迭代）** | **template-slash.test 14（11 转绿 + 3 守护）** | **templates.ts 斜杠三函数 + slash-menu.ts 信号源 + SlashMenu.tsx 浮层 + MarkdownEditor 接线 + template.insert 动作 + slashMenu Esc 组末插位** |
| icon 治理搭载（C110 续） | iter-1g | icon-governance.test 20（登记册收敛） | icon-paths 拆分四文件 + 12 名落地 + 豁免登记册退役（批 1 面承接） |

### 12.3 全绿点声明

**批 2 全绿点达成**：2022/2022/0 + typecheck 0 + 受保护绿面全数点名实证 + RED 区零 + 收集失败零——Phase 4 派发条件 met（QA 报告 + v0.18.0 打包 + rig 走查清单 1-5 + Cognee 批末沉淀归编排者；本迭代零 git 操作零打包零升版合规在案）。