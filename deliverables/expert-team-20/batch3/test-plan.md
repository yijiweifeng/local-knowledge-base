# 批 3 测试计划与红绿台账（v0.19.0 · 智能与收集 · test-first 先写）

- 撰写：QA「严过关」（测试角色 ≠ 代码角色；本批测试全量红相位先写，Phase 3 前后端工程师转绿）
- 日期：2026-12-24 ｜ 仓库：`E:\workspace\商城\knowledge-base`
- 口径：一切计数以当轮实跑为准（spec §11 坑 #9 纪律；本文所有数字来自 vitest 默认 reporter 实跑输出 + node 解析，非记忆值）
- 契约源：spec.md §9 批 3 EARS 条款（C94/C95/C96/C109/C102 逐条映射，L197-201）+ L182（ai-native 5 态/未配置引导态）+ L259（MCP 双端同源回环批 3 起必测）+ §5 契约清单（L96-104：ai 三频道 + clip 对频道）+ §10 离线降级/数据边界①；编排者 2026-12-24 基线勘正与架构师裁定在案（见中转条）
- 环境口径：Windows cmd.exe + 便携 node（每命令前置 `set "PATH=C:\Users\87110\.zcode\devshim;%PATH%"`）；vitest ^2.1.9（vitest.config.ts 收集边界：deliverables/out/dist-mcp 排除）；node 环境无 jsdom——渲染层断言按仓库先例为源码级结构断言
- 编排者中转在案（2026-12-24）：①**IPC 频道基线勘正**——任务书「83→86」口径作废；shared/ipc.ts IPC 对象实测 84 键/84 唯一频道（编排者 node 静态计数与本文作者双通道核验一致）；batch2 system-design §7.4「82→83」漏计 note:related = 批 2 簿记勘误（编排者台账登记，历史文档不重开）；批 3 全增量 = **+5**（ai:ask/ai:cancel/ai:stream + clip:fetch/clip:save——架构师 §2-C109 裁定两 invoke 在案）→ **89 终态**；C94/C96/C102 零新频道裁定维持（C94=CLI 参数传输/C96=复用 ai:ask mode/C102=store.captureFragment 既有直用——store.ts:1137 在位亲验）。②**ipc-contract.test 亲读结论**——59 绿无全局频道计数钉：机制 = 循环遍历 Object.entries(IPC) 断言 preload/main/handlers 三覆盖（自适应新增键）+ 域级显式断言 describe 族；故本 QA 轮零编辑（59 绿零触）；ai/clip 新域显式 describe = Phase 3 施工迭代面 + 受控登记（非 Phase 2 编辑面）。③**预期红机制调整**——ai/clip 频道断言落本批新测试文件（import IPC 自 shared/ipc.ts——Phase 2 时点无 ai/clip 键 → 断言红 = 预期红落仓；Phase 3 建频道后转绿）。

---

## 1. 起点基线实测登记（红相位起点——批 2 收官现态复核，当轮实跑）

| 项 | 值 | 口径 |
|---|---|---|
| 测试文件 | 108 全绿 | `npm test` 全量当轮实跑（2026-12-24 QA 轮起点；gate 目录 vitest-b3p2-baseline.json） |
| 用例总数 | 2022 全绿（2022 过 / 0 败 / 0 收集失败 / pending 0 / todo 0） | 同上——批 2 收官交接值复核成立 |
| typecheck | 0 错误 | `npm run typecheck`（tsc --noEmit 全 src）当轮复核成立（exit 0 零诊断输出） |

**受保护面登记（批 2 交接纪律承用）**：批 2 六新测试文件（calendar-view 12 / prefs-view-state 8 / database-view 14 / query-block 11 / block-anchor 16 / template-slash 14）+ 全部 102 基线既有测试入受保护清单——零编辑纪律。受保护绿面全族起点态（批 2 报告 §10.3 点名面抽点亲验全绿）：siyuan 族 192 / note-service 30 / mcp-tools 56 / ipc-contract 59 / shortcuts 131 / contract-guards 10 / icon-governance 20 / media-player 10 / block-anchor 16 / template-slash 14 / query-block 11 / database-view 14 / calendar-view 12 / wiki-links 48 / wiki-refs 15 / preview-text 21 / bulk-pdf-plan 7 / history 24 / draft-guard 8 / tokens 13 / item-list 4+4 / bulk-action-bar 7 / prefs-service 65 / prefs-view-state 8 / history-panel 7 / search-syntax 62 / headings 34 / related-notes 20 / url-sanitize 30 / summary 24 / templates 17 / markdown-editor-paste 4 / query-history 13 / siyuan-sync-manager 17 / summary-service 14 / quick-capture 10。本批实际改动面 = 新增 8 测试文件 + 本文件（deliverables 新增）；既有测试文件零编辑；既有源码零编辑；git 零操作。

## 2. 新增后全量复跑记录（红相位全景，当轮实跑）

| 项 | 值 |
|---|---|
| 测试文件 | 116 = 108 基线全绿（零弱化——旧套件 failed 0 实测）+ 8 新增（2 收集侧 + 6 收集失败） |
| 用例总数 | 2052 已收集 = 2029 通过（2022 基线 + 7 新增绿守护）+ 23 失败（红相位预期） |
| 收集失败套件 | 6 新增文件（模块未建，64 个预定用例未及收集——套件级红「Failed to load url」解析失败） |
| 新增文件用例总数 | 94 = 30 已收集（7 绿 + 23 红）+ 64 收集失败侧 |
| typecheck | 红相位噪声 9 条 = TS2307 ×9（未建模块 import 面——逐条预登记 §2.2）；零 TS2339/TS2305/TS7006/TS2554/TS6133 |

红相位失败原因全谱系（node 解析定向跑日志归堆——23 红全数溯源未建模块/导出/接线，**零测试侧缺陷红**）：

- mcp-batch3-tools.test 16 红 = `工具未注册: get_related/get_summaries/get_vault_stats` throw ×10（it4-8/it10-12/it14-15 call 面）+ `toBeDefined` ×3（it3/it9/it13 三新工具未注册）+ `size 14≠17` ×1（it2）+ 权限关态 `isError` ×1（it16——handler 级拒绝未建，当前实现忽略开关字段正常落盘）+ MCP 侧消费面源码守护零命中 ×1（it20——tools-read 未消费 shared/related-notes、shared/summary）。
- batch3-contract-guards.test 7 红 = 频道键 undefined ×2（it1 AI 三键/it2 clip 两键——`expected undefined to be 'ai:ask'` 族）+ 计数 `84≠89` ×1（it3）+ 源码守护零命中 ×4（it4 AiStream 接线/it5 KbApi ai 面/it6 AiConfig+ConfigPatch.ai/it7 clip 接线——ipc.ts/types.ts/preload/main 现态零命中）。

### 2.2 红相位 typecheck 9 条逐条预登记（Phase 3 消解口径 = D-6/D-2——建件自然清除，禁删测试/去 import/弱化断言消除）

| # | 位置（file:line:col） | 未建模块 | 消解迭代 |
|---|---|---|---|
| 1 | src/renderer/lib/__tests__/ai-view-state.test.ts:53:36 | ../ai-view-state | iter-2（C95） |
| 2 | src/renderer/lib/__tests__/capture-inbox.test.ts:59:67 | ../capture-inbox | iter-5（C102） |
| 3 | src/shared/__tests__/ai-answer.test.ts:59:51 | ../ai-answer | iter-2（C95） |
| 4 | src/shared/__tests__/ai-answer.test.ts:60:53 | ../ai-key | iter-2（C95） |
| 5 | src/shared/__tests__/ai-selection.test.ts:62:107 | ../ai-selection | iter-3（C96） |
| 6 | src/shared/__tests__/ai-sse.test.ts:52:66 | ../ai-sse（值 import） | iter-2（C95） |
| 7 | src/shared/__tests__/ai-sse.test.ts:53:34 | ../ai-sse（类型 import） | iter-2（C95） |
| 8 | src/shared/__tests__/clip-snapshot.test.ts:62:31 | ../clip-snapshot（值 import） | iter-4（C109） |
| 9 | src/shared/__tests__/clip-snapshot.test.ts:64:35 | ../clip-snapshot（类型 import） | iter-4（C109） |

零 TS7006 派生噪声登记（批 2 红相位 64 条中 36 条 TS7006 派生族对照）：批 3 八文件代码形态未触发错误类型传播回调隐式 any 派生面——批 1「其代码形态未触发派生面（非规则差异）」先例族同口径；撰写期自纠四类清零见 §6-1。

## 3. 新增测试文件清单（8 文件 / 94 用例）

| # | 文件 | 特性 | 行数 | it( | expect( | 用例 | 绿（守护） | 红（预期） | 收集失败 |
|---|---|---|---|---|---|---|---|---|---|
| 1 | src/mcp/`__tests__`/mcp-batch3-tools.test.ts | C94 | 445 | 21 | 67 | 21 | 5 | 16 | 0 |
| 2 | src/shared/`__tests__`/ai-sse.test.ts | C95 流式 | 149 | 12 | 34 | 12 | 0 | 0 | 12 |
| 3 | src/shared/`__tests__`/ai-answer.test.ts | C95 答案面 | 191 | 12 | 33 | 12 | 0 | 0 | 12 |
| 4 | src/renderer/lib/`__tests__`/ai-view-state.test.ts | C95 面板态 | 106 | 8 | 16 | 8 | 0 | 0 | 8 |
| 5 | src/shared/`__tests__`/ai-selection.test.ts | C96 | 154 | 12 | 35 | 12 | 0 | 0 | 12 |
| 6 | src/shared/`__tests__`/clip-snapshot.test.ts | C109 | 175 | 10 | 26 | 10 | 0 | 0 | 10 |
| 7 | src/renderer/lib/`__tests__`/capture-inbox.test.ts | C102 | 164 | 10 | 27 | 10 | 0 | 0 | 10（it5 绿守护休眠侧） |
| 8 | src/shared/`__tests__`/batch3-contract-guards.test.ts | 频道/配置契约 | 142 | 9 | 18 | 9 | 2 | 7 | 0 |
| 合计 | 8 文件 | 五特性+契约 | 1526 | 94 | 256 | 94 | 7 | 23 | 64 |

it( 计数口径：行首锚定正则 `/^\s*it\(/gm`（批 1 固化口径）——94 = 30 收集侧 + 64 未收集侧，与 vitest 收集数逐文件相符（21+9 = 30 收集侧）。

- **绿守护 7 枚**：#1 it1（既有 14 工具零回归）/it17（权限开默认写可用）/it18（关态读可用——只读优先）/it19（桌面侧 related 消费面现状）/it21（桌面侧 summary 消费面现状）+ #8 it8（PREFS_VERSION=3 + FRONTMATTER_KEYS 九键序）/it9（五频道命名规范自证）——当前即绿激活，Phase 3 施工破坏即回归。
- **绿守护休眠侧登记（批 2 D-5 口径承用）**：#7 it5（INBOX_TITLE 常量同源——断言对象 = 既有 quick-capture.ts 常量，文件级未建 import 致收集失败红相位不跑，建件后激活）；#3 it7/it8（真实 env oracle——oracle 对象 = 既有 SearchService，绿性依赖未建 buildAiContext）。
- **落位说明（D-1 QA 提案面）**：C94 = tools-read.ts 扩展（三新工具只读优先；或新 tools-batch3.ts 建件——import 机械改址预授权批 2 C86 先例）；C95 = shared/ai-sse + shared/ai-answer + shared/ai-key（双端共用面）+ renderer/lib/ai-view-state（渲染层单端规则）；C96 = shared/ai-selection（规则类提案——架构域可裁定 renderer/lib）；C109 = shared/clip-snapshot（模型/构造规则——抓取编排归 main）；C102 = renderer/lib/capture-inbox（与 quick-capture 同层互引先例——quick-capture.ts import templates.ts 纪律）。设计锁定/架构裁定冲突时断言机械改址改名、语义零改动。

## 4. 用例 ↔ EARS 映射表（spec §9 批 3 条款逐条映射）

### C94 MCP 工具面补强（spec §9 行 197；§12 步 4 双端同源回环必测）

| EARS 条款 | 测试用例（describe > it 摘要） | 文件 |
|---|---|---|
| ①三工具返回与桌面端同源数据（shared 纯函数复用，14→17） | 注册完整性 2 例（既有 14 零回归绿守护 + 17 总数/三新名名单）；get_related 6 例（schema id 必填/成员维度 C=6 strong[shared-link,token-overlap]·T=4 weak·B=3 medium·D=3 weak·E 零候选排除·A 自身排除——三轮实算钉死/oracle 等价 handler===scoreRelated∘buildRelatedIndex 直调/limit=2→top-2[C,T]/NotFound 中文信封「笔记不存在」逐字同源/零写入文件数不变）；get_summaries 4 例（形状键集锁/单句 oracle 尾句号剥除实算值「紫水晶洞的形成需要高温高压环境」/空笔记 degraded text 空串 C92-②同源/limit 截断）；get_vault_stats 3 例（形状四类型键全携含零值/计数 3 活跃-1 回收-3 标签-byType note2+link1 实算/零写入）；双端同源源码守护 3 例（桌面侧 related 消费面绿 ipc-handlers L65/L459 + MCP 侧消费面红 + 桌面侧 summary 消费面绿 L87/L220+L38/L254） | #1 |
| ②读写权限开关关闭写工具 → MCP 端拒写并披露 | 关态拒绝不变量（库零写入 + handler 在位时 isError=true + 披露文案非空——机制两读 §7.2-2 登记）+ 开态默认写可用零回归绿 + 关态读工具仍可用绿（只读优先——C94 标题口径）；机制链 = CLI 参数传输（架构师裁定在案：config 段→mcp-manager spawn 传参→bin.ts→ToolContext 装配端点——architecture §1.5-3「MCP 进程不触应用 config」纪律下唯一合法通道） | #1 |
| ③mcp-tools.test 契约断言与 README 工具清单同步 | mcp-tools.test L91「14 工具」钉死断言 = 受控更新候选 14→17（§5 碰撞表预登记——编排者授权通道；本批受保护面零触碰，#1 承载批 3 增量守护）；README 工具表 7 条陈旧→17 = 文档面归迭代/Phase 4（§5 预登记） | #1/#8 |

### C95 AI 问答面板（spec §9 行 198 + 批次级 L182；§2 批 3 表② opt-in）

| EARS 条款 | 测试用例 | 文件 |
|---|---|---|
| L182 未配置呈「未配置」引导态而非报错 + ai-native 5 态（加载/空/错误/有值/边界） | deriveAiPanelState 8 例：unconfigured 引导 ×2（configured=false / enabled=false 默认关闭面——非 error 判别力）/loading/错误三分类透传（unreachable·invalid-key·timeout 各→error）/aborted 非错误回落（+答案基分流复验）/ready-empty-trim（空白答案→empty 边界维）/优先级 disjoint 三组（unconfigured>loading·error>ready·loading>ready）/转移链（error→loading→ready 重试序列 + 连续提问再入 stale 不阻塞——边界维覆盖） | #4 |
| SSE 自解析流式渲染可取消（原生 fetch+ReadableStream——零依赖红线） | AiSseParser 10 例：单完整帧（帧长 22 实算）/跨 chunk 半帧累积（11+11=22 恰半切分——前半零事件后半合成）/多行 data \\n 连接/event 字段透出/[DONE] 终止哨兵/CRLF 变体（帧长 11）/注释行丢弃/不完整帧零事件（半帧抑制）/空 feed 幂等/单 feed 多帧保序——**零真实网络纪律：全合成字符串夹具，mock/注入端点之纯函数面承载**；真实 fetch 编排归 rig（§7.1） | #2 |
| 端点不可达/密钥无效/超时三分类错误+重试按钮 | classifyAiError 5 输入映射（network→unreachable/401→invalid-key/403→invalid-key/timeout→timeout/500→unreachable 提案 §7.2-3）+ isAiErrorRetryable 五态确定序列 [true,false,true,false,false]（重试按钮数据面；invalid-key 重试无益/aborted 取消非错误非重试） | #2 |
| 答案附来源笔记引用链接（点击定位 locateIntent 复用）；无来源明示「未检索到库内来源」禁止编造 | formatAiCitations 4 例：非空计数等式（输入 2→输出 2）+noteId/title 透传+empty=false+hint=null/空源 hint 逐字「未检索到库内来源」+items=[]/禁编造输入集成员判别（虚构 noteId 即红）/锚定形状锁双键 | #3 |
| 密钥 safeStorage 加密存 userData 渲染层永不见真实值（OQ4 代理裁定——「省略=保持、空串=清除」沿思源 Token 先例） | toAiConfigPublic 3 例：apiKey 恒空串+hasKey=true+序列化扫描零命中真实值（AppConfigPublic.siyuan.token 同构先例 ipc.ts L721）/空密钥形态 hasKey=false/resolveAiKeyPatch 三分支（替换/省略=保持/空串=清除——SiyuanConfigPatch L345 先例）+零残留链扫描；**真实 safeStorage 行为归 rig/e2e（测试面到纯函数/接口层为止——任务书口径）** | #3 |
| RAG top-k 复用检索（同源断言） | buildAiContext 4 例：topK 缺省 5 提案（8 条截 5）/钳制边界七点实算表（0→1/-3→1/1→1/5→5/8→8/20→20/25→20——min(max(k,1),20)）/真实 env oracle（SearchService 直出 hits === ctx.hits 原样——零重排零再过滤判别力；休眠侧 D-5）/question 字节级透传 | #3 |
| 对话内容默认会话态不落盘，「存为笔记」仅显式动作 | 纯函数面零落盘（确定性断言 = 会话态不落盘可测前提）；持久化编排/存为笔记动作面 = rig 缺口（§7.1） | #3/#7 |
| D7 插位互斥组 + 禁紫青配色与 sparkle 图标（P0-2 邻接） | 视觉/交互面 = rig 走查（§7.1——uiux §1 组件族复用纪律）；色彩 token 纪律 = tokens.test 13 绿受保护面 | rig |

### C96 AI 选区处理（spec §9 行 199；复用 C95 管线——架构师裁定 ai:ask mode 复用零新频道）

| EARS 条款 | 测试用例 | 文件 |
|---|---|---|
| 选区触发动作（摘要/扩写/翻译/自定义指令）复用 C95 管线流式处理 | 管线面 = ai:ask mode 复用（裁定在案零新频道）；选区解析纯函数 4 例：合法提取实算（'知识库检索功能'{2,5}→'库检索'）/无效三重拒绝（负 start/越界 end/倒置）/零长 no-op（start===end + range=null）/astral code unit 口径判别（U+30EDD 扩展 B 区非 emoji P0 零涉入——len 5/{0,2}→'𰻝'/{1,2}→孤立代理码元 len=1 钉死；codepoint 读法分歧 §7.2-5） | #5 |
| 落地三态：插入为新笔记/替换选区（必须显式确认）/仅预览 | 确认闸 2 例（replace 未确认 canApply=false+needsConfirm=true/已确认放行；insert-preview 免确认）+ 落地 4 例（preview 零写入 nextBody 字节级原样+applied=false/insert 零写入原文不变+newNoteContent=resultText 新笔记路径反作弊面/replace+confirmed slice 实算「前置内容改写结果后置内容」（start=4 end=8）/replace 未确认拒绝零写入+needsConfirm=true——disjoint 夹具组） | #5 |
| 默认不得改动原文 | 零写入断言面 3 例：SELECTION_LANDING_DEFAULT==='preview' 常量面 + 默认模式应用零写入 + preview/insert 两态字节级原样（反作弊五禁承用面——「默认」语义数据面钉死） | #5 |

### C109 网页剪藏快照（spec §9 行 200；§10 数据边界①用户显式触发出网）

| EARS 条款 | 测试用例 | 文件 |
|---|---|---|
| 正文级内容存为 Markdown 笔记（含来源链接；媒体本地化复用 C10 管线） | buildClipNote 5 例：七键模型形状锁 lite（必备六键+degradeReason 可选——database-view 形状即契约先例同族）/正常构造 type=note+meta.url 来源链接+body=markdown/Note 模型合规（id UUID_PATTERN 实核+createdAt/updatedAt=now 注入 ISO 固定时钟+relativePath 空草稿 tools-write.draftNote 同族）/重复剪藏独立草稿（两 id 互异——去重语义 §7.2-6 登记）/渲染输入契约 body===markdown 字节级透传（危险协议 sanitize = url-sanitize 30 绿受保护面引用声明零重复建设）；媒体本地化 C10 管线复用 = rig/集成面（§7.1） | #6 |
| 正文提取失败降级既有 C02 元数据行为并披露、不得丢内容不得报错崩溃 | 降级 2 例：type=link（C02 元数据行为同族——link:save 先例）+url/title 保留+披露 body 非空（「不得丢内容」数据面：失败事实披露载体；措辞 §7.2-6）/零抛错异常安全（EARS「不得报错崩溃」）；channel 面 = clip:fetch/clip:save 两 invoke（#8 it2 线名钉 + it7 KbApi/preload 接线守护） | #6/#8 |
| 首版仅承诺常见文章结构（文案诚实披露） | 文案面 = rig（§7.1）；数据契约面 = markdown 透传例承载 | #6/rig |

### C102 全局收集窗（spec §9 行 201；托盘+独立小窗——同进程次级 BrowserWindow 单实例锁纪律）

| EARS 条款 | 测试用例 | 文件 |
|---|---|---|
| 应用非前台可收集（托盘图标与独立小窗） | 托盘/窗口行为 = rig 面（§7.1：Tray 注册/次级窗口/单实例锁/全局快捷键唤起——Electron 能力面零 node 单测可承载）；收集模型纯函数面 10 例本批承载（提交路径 = store.captureFragment 既有直用——架构师裁定在案，store.ts:1137 在位亲验零新 IPC 面） | #7/rig |
| 幂等追加「收件箱」语义（C44 复用）+ 失败保输入 | C44 同源 oracle 4 例：captureLine 等价（'- 09:05 记住这件事' 实算值——格式零漂移）/trim 空 null 同口径/HH:mm 本地时区零填充（23:59 跨零点夹具）/appendCaptureLine 等价（尾随空行归一 'body\n- 09:05 x' 实算）+ INBOX_TITLE 常量同源绿守护（'收件箱'——OQ2 代理裁定常量零漂移；休眠侧 D-5）+ 成功追加（write 注入——追加不新建单收件箱两行实算）+ 失败保输入（write 抛错→ok=false+retained 原文字节级——EARS「失败保输入」判别力）+ 失败-再成功序列（retained 入 body 零丢失链）+ 空文本保守面（两读 §7.2-7）+ 确定性双注入同构（会话态零落盘可测前提） | #7 |

### 批次级通用（spec §9 批次级 L180-183 + 编排者勘正口径）

| 守护面 | 用例 | 状态 |
|---|---|---|
| 受保护基线零弱化（108 文件全绿实测 + 旧套件 failed 0） | 本轮全量实跑复核（§1/§2；gate JSON 亲验） | 绿 |
| 推送频道总数 7→8（ai:stream 第 8 条——架构 §1.4 既有 7 条口径 +1） | batch1-contract-guards L89-112 钉死断言碰撞预登记（§5——受控更新候选 expected +AiStream + 计数文案 7→8）；#8 it4 接线面守护红承载 | 预期红（Phase 3 落地 + 受控更新授权面） |
| 频道计数三数在册（84 基线/+5 增量/89 终态——编排者勘正） | #8 it1/it2 线名钉红 + it3 总数面红（84≠89）；D-3 口径承用 | 预期红 |
| 命令面板动作 ≤3/批（39 顶格零余量预警——system-design L662 批 3 在册） | 批 3 命令面设计待定（§7.2-9）；零新频道裁定在案；若新增动作 → bulk-pdf-plan 受控更新预登记（§5） | 登记（派发前评审面） |
| typecheck 红相位 9 条 TS2307 | §2.2 逐条预登记 + D-2/D-6 消解口径（建件自然清除——批 1「8−7 自然清除」纪律族承用） | 预期红噪声 |
| P0 六模式自跑（批 2 §6-6 口径承用——raw 含注释面加严） | 8 测试文件 1526 行全 CLEAN 零命中（TOTAL HITS 0）+ 扩展区标点甄别登记（U+2192→/U+2260≠/U+A7§/U+2460-2464①-⑤/U+2026…——批 2「文案标点码位均 P01 主区外」判例族非命中面）+ 首跑 P0-6 脚本误报修正披露（§6-1④——工具面非产品面） | 绿 |

### 议题搭载面（批 2 报告 §9.2 承接）

| 议题 | 处置 | 落点 |
|---|---|---|
| related-notes-service 双源落位（OPEN-DECISIONS L20——「批 3 C94 轮双端同源落位（架构师建议）」） | C94 轮消费 C88 纯函数承载：#1 it19-21 双端同源源码守护 3 例（桌面侧 related/summary 消费面绿守护 + MCP 侧消费面红——实现面登记）；双源漂移防 = oracle 等价断言（handler vs 直调深相等） | #1 |
| C-17 snippet 去记号（OPEN-DECISIONS L20「同载批 3」） | **测试面零涉入判定**：snippet 形态 = core/search 受保护面（search-service.test）；批 3 五特性零 snippet 断言面——若编排者裁定搭载，受控更新归迭代任务书（§5 登记不擅改） | §5/§7.3 |
| HeadingInfo lineIndex 迁移（iter-4 §3-①——「批 3+ headings shared 迁移轮可一并处置」） | **建议面登记只不擅改**：headings.test 34 绿受保护面全对象 toEqual 形状钉死；迁移轮受控更新建议登记（§5）；批 3 五特性零 HeadingInfo 消费面（迁移后低成本落地窗口——iter-4 §3-③ normalizeHeadingText 双侧归一细化同载） | §5/§7.3 |
| 媒体面触达纪律（media-player 碰撞教训——批 2 iter-1g 字形代理串族） | C109 媒体本地化归 rig（§7.1）；本批测试面零媒体代理串断言（clip-snapshot 头注登记）；施工若触媒体调用点必先 grep 测试面 readFile+toContain 代理串（§5 教训入表纪律承用——批 3+ 可援引条款首次消费面） | #6 头注/§5 |

## 5. 红绿状态表（Phase 3 转绿责任表——五特性→迭代映射 + 碰撞表预登记）

绿 = 当前即绿的前向守护（Phase 3 施工须保持绿——破坏即回归）；红 = 红相位预期红（Phase 3 落地转绿）；收集失败 = 模块未建（模块落地后用例参与红绿）。施工序预排依据：spec §2 批 3 表序（①C94 ②C95 ③C96 ④C109 ⑤C102）+ 依赖面（C96 复用 C95 管线 → C95 在前）+ 架构师零新频道三裁定在案。

### 5.1 迭代责任表（五特性→迭代映射——施工序建议，与架构师面对齐说明随表）

| 迭代（预排） | 归属特性 | 转绿责任（施工域） | 对应用例 |
|---|---|---|---|
| iter-1 | C94 MCP 工具面补强 | MCP 域：tools-read 三新工具建件（get_related=related-notes 同源消费+TokenizeFn 注入 core/search/tokenizer / get_summaries=summary extractSummary 同源 / get_vault_stats=core 服务聚合）+ 权限开关 CLI 参数链（bin.ts 参数→ToolContext 装配端点——架构师裁定面）+ mcp-tools.test 14→17 受控更新（编排者授权通道）+ README 工具表同步（文档面） | #1 ×21（5 绿保持 + 16 红转绿）+ #8 频道面关联 |
| iter-2 | C95 AI 问答面板 | 全栈：shared/ai-sse + ai-answer + ai-key 建件 + renderer/lib/ai-view-state 建件 + AI 面板组件（D7 插位互斥组/禁紫青 sparkle P0-2）+ ipc.ts ai 三频道受控登记（AiAsk/AiCancel/AiStream——第 8 条推送频道接线 = batch1-contract-guards 受控更新授权面）+ main ai-ask handler（原生 fetch+SSE 编排/safeStorage 密钥链——rig/e2e 面）+ 设置 ai 段（AiConfig/config.json——siyuan Token 同族脱敏面） | #2 ×12 + #3 ×12 + #4 ×8 + #8 it3-it6 |
| iter-3 | C96 AI 选区处理 | 前端：shared/ai-selection 建件（或架构域裁定 renderer/lib 改址 D-1）+ 选区动作菜单 + MarkdownEditor 选区接线 + ai:ask mode 复用编排（零新频道——裁定面） | #5 ×12 |
| iter-4 | C109 网页剪藏快照 | 全栈：shared/clip-snapshot 建件 + clip:fetch/clip:save 频道受控登记（两 invoke——架构师 §2 裁定）+ main fetch 编排（用户显式触发 §10① 纪律）+ 媒体本地化 C10 管线复用（触媒体调用点先 grep 测试面代理串——教训纪律）+ 降级披露面 | #6 ×10 + #8 it2/it7 |
| iter-5 | C102 全局收集窗 | 前端/主进程：renderer/lib/capture-inbox 建件（C44 同源复用）+ 托盘 + 次级 BrowserWindow（同进程——单实例锁纪律）+ 全局快捷键唤起 + store.captureFragment 既有直用（裁定面零新 IPC） | #7 ×10 |
| 治理搭载线（并行） | advisory 三项承接（批 2 报告 §7 处置建议归批 3） | L110 死断言修正（database-view.test toEqual 五值案 + 消息词族校正）/四闸头注逐字扩展（五文件）/CSS 扫描域治理（walk 纳入 .css + 扩展区判定）——**均为受控点候选：编排者授权通道，本批 QA 零擅改**（§5.2 表登记） | 非本批新增用例 |

**与架构师面对齐说明**：施工序与三项零新频道裁定无冲突——C94 权限开关走 CLI 参数链（iter-1 装配端点面）、C96 复用 ai:ask mode（iter-3 零频道面）、C102 走 store.captureFragment 既有直用（iter-5 零 IPC 面）；C95 在前依赖（C96 管线复用）由 iter-2→iter-3 序满足；C94 独立前置（零新依赖——shared 纯函数已建，仅 MCP 侧装配 + CLI 链，RICE 2.40 批 3 最高）；iter 序 = spec §2 表序承用（批 2 C85→C84→C87→C86→C108 先例同构）。

### 5.2 受控更新碰撞面预登记（编排者授权通道——既有测试零触碰纪律之例外流程；**QA 只登记建议不擅改，授权归编排者+迭代任务书**）

| 碰撞面 | 触发条件 | 先例/依据 |
|---|---|---|
| ipc-contract.test.ts（59 绿） | **零编辑判定（编排者 2026-12-24 亲读结论在案）**——无全局频道计数钉：循环遍历 Object.entries(IPC) 三覆盖断言自适应新增键 + 域级显式断言 describe 族；ai/clip 新域显式 describe = Phase 3 施工迭代面 + 受控登记（非 Phase 2 编辑面）；PUSH_CHANNELS 硬编码集合零触 = handlers 内 broadcast 发送路线（bulk:progress 先例） | 批 2 §5 ipc-contract 行「预期零触碰」同口径 + 编排者勘正② |
| mcp-tools.test.ts（56 绿） | L91-96「注册全部 14 工具」钉死（size 14 + 名单 sort）——C94 14→17 落地即红：受控更新候选（expected 17 + 三新名 + 头注增量行） | 批 5-2 C49 9→11 / 批 3 C57 11→13 / 批 4 C66 13→14 三例在册惯例 |
| batch1-contract-guards.test.ts（10 绿） | L89-112「推送频道总数 7 条」钉死——ai:stream 落地（webContents.send(IPC.AiStream) 接线）即红（7→8）：受控更新候选（expected 集合 +AiStream + 计数文案）；L84 PREFS_VERSION=3 钉——批 3 ai 段归 config.json 不入 prefs **零碰撞判定登记**；FRONTMATTER_KEYS——C109 剪藏笔记既有键序纪律零碰撞 | 批 1「新增推送频道必须先更新本守护 = 受控登记纪律」自证条款（L89 it 标题逐字） |
| bulk-pdf-plan.test.ts（7 例/39 断言顶格） | 批 3 命令动作面设计待定（§7.2-9）：零新频道裁定在案——若新增动作 ≤3 则 39→42 顶格（>3 须分组折叠评审——system-design L662 零余量预警在册）；若批 3 零新增动作则**零触** | 批 2 36→37→38→39 递增在册惯例 + 批 3 派发前评审面 |
| README.md MCP 工具表 | 现状 7 条陈旧（实际 14 工具——search_knowledge/get_note/list_notes/list_tags/save_note/update_note/delete_note）→ 批 3 后 17 条：C94 EARS-③「README 工具清单必须同步更新」——**文档面归迭代/Phase 4**（预登记；测试面碰撞 = mcp-tools 行上行） | C94 EARS-③ + 批 2 C-6 层② 打包代理并行面先例（README/CHANGELOG 披露归 Phase 4） |
| advisory 三项承接（批 2 报告 §7 处置建议归批 3） | ① L110 死断言修正（database-view.test expect 无 matcher no-op——最小断言修正案 toEqual(['标题','类型','标签','时间','媒体']) + 消息词族校正建议）；② 四闸头注逐字扩展（批 2 五文件现 disjoint 口径——本批八新文件头注已四闸逐字口径登记，五文件扩展仍归受控点）；③ CSS 扫描域治理（icon-governance walk 纳入 .css + 扩展区判定——受保护面测试编辑须授权） | 批 2 报告 §7-1/§7-2/§7-3 处置建议原文 + DECISION-LOG L36 登记链 |
| headings.test.ts（34 绿） | HeadingInfo lineIndex 迁移建议面——**只登记建议不擅改**（迁移轮受控更新归编排者授权；全对象 toEqual 形状钉死 + shared 零 renderer import 三重硬约束 iter-4 §3-① 在案） | iter-4 §3-① 升级路径「批 3+ headings shared 迁移轮」在册 |
| media-player.test.ts（10 绿） | C109 媒体本地化若触媒体调用点——**教训入表纪律承用**：字形调用点迁移前必先 grep 测试面 readFile+toContain 代理串（批 2 iter-1g 碰撞教训——源码级结构断言先例面使 UI 迁移与测试代理串耦合；「批 3+ 触媒体面可援引」条款首次消费面）。本批测试面零媒体代理串断言（#6 头注登记） | 批 2 test-plan §5 L129 教训入表 + iter-1g §12 第五受控点先例 |

红相位 typecheck 口径（§2.2 九条逐条预登记；D-2/D-6 承用）：静态 import 未建模块产生 TS2307 属预期红噪声——**不得以删测试/去 import/弱化断言方式消除**（测试完整性反作弊门第 1/2 类）。转绿判定：Phase 3 各迭代建件后 typecheck 噪声自然清除 + 对应用例转绿（批 1「typecheck 8−7 自然清除」纪律族）。

### 5.3 台账闭合表（三侧逐例登记——编排者门禁核验用）

| 侧 | 数 | 逐例登记 |
|---|---|---|
| 绿（守护） | 7 | #1 it1（既有 14 工具零回归）/it17（权限开默认写可用）/it18（关态读可用）/it19（桌面侧 related 消费面）/it21（桌面侧 summary 消费面）；#8 it8（PREFS_VERSION=3+FRONTMATTER_KEYS）/it9（命名规范自证） |
| 红（预期） | 23 | #1 it2（17 总数）/it3（get_related 注册）/it4（维度成员）/it5（oracle）/it6（limit）/it7（NotFound）/it8（零写入）/it9（summaries 注册）/it10（单句 oracle）/it11（degraded）/it12（limit）/it13（stats 注册）/it14（计数）/it15（零写入）/it16（关态拒写）/it20（MCP 消费面）=16 枚；#8 it1（AI 三线名）/it2（clip 两线名）/it3（总数 89）/it4（stream 接线）/it5（KbApi ai）/it6（AiConfig+patch）/it7（clip 接线）=7 枚 |
| 收集失败 | 64 | #2 ×12（ai-sse 未建）+ #3 ×12（ai-answer/ai-key 未建）+ #4 ×8（ai-view-state 未建）+ #5 ×12（ai-selection 未建）+ #6 ×10（clip-snapshot 未建）+ #7 ×10（capture-inbox 未建）——vitest「Failed to load url」套件级红；其中 #7 it5 绿守护休眠侧 + #3 it7/it8 oracle 休眠侧登记（D-5） |
| 闭合等式 | — | 7 绿 + 23 红 = 30 收集侧；30 + 64 = 94 新增总例；2022 基线 + 30 = 2052 收集；2029 过 + 23 败 = 2052 ✓；116 套件 = 108 + 8 ✓；typecheck 9 = TS2307 ×9（§2.2）✓ |

## 6. 反作弊自检结论（测试完整性纪律五项 + 批 2 增量 + 批 3 承用）

1. **无空洞断言**：94 例全数行为/结构/精确值断言——零 expect(true) 形态、零仅快照断言。撰写期自查修正四类（登记披露——均口径修正非断言弱化，红相位登记即终态）：①matcher 消息位错误 ×2（TS2554 arity 拦截——toContain/toBe 第二参数 → expect 第二参数仓库口径；mcp-batch3-tools L327/capture-inbox L73）；②未用类型 import ×1（TS6133——ai-answer TestEnv 标注冗余清除）；③同义反复断言 ×1（ai-sse it12 首稿 Set-size 自比恒真 → 五态可重试性确定序列实算值 [true,false,true,false,false] 替换）；④P0-6 扫描脚本模式名不匹配误报 ×14（工具面缺陷——单行块注释误报；脚本修正后复跑全 CLEAN TOTAL HITS 0——「编排者侧簿记披露」同族纪律：工具缺陷如实披露不掩盖）。
2. **非快照 Only**：零 toMatchSnapshot——全部行为断言/结构断言/精确值断言（score 6/4/3/3 实算钉死、维度序列 toEqual、线名串逐字、slice 算术、HH:mm 实算值、code unit 判别、计数等式）。
3. **错误/边界/超时分支穷尽**：边界——topK 钳制七点（0/-3/1/5/8/20/25）、limit 0/1/2 截断、零长选区、空 body、空 url、空 title、astral 中缝、尾句号剥除、cap 恰界、半帧抑制、CRLF/注释帧、跨零点 HH:mm；错误族——无效选区三重、NotFound 中文信封、url 校验拒绝 ×2、降级零抛错、空文本保守面、分类五输入、aborted 非错误、无效范围空 body 越界；时序——失败-再成功序列、转移链 error→loading→ready、连续提问再入、确定性双注入同构。
4. **断言 ↔ EARS 1:1**：§4 映射表逐条款对齐（C94①②③/C95 六条款组/C96 三条款/C109 三条款/C102 两条款 + 批次级五行 + 议题搭载四行——EARS 无反向缺项）；测试侧超出 EARS 的增补（astral 判别/形状锁 lite/转移链/零写入反作弊面/命名规范自证等）均标注设计出处（§7.2 待定登记或批 2 先例族）。
5. **可追溯命名**：describe 一律「特性 ID + 契约出处」前缀（C94/C95/C96/C109/C102/批 3）；it 标题含场景与断言意图；断言消息含中文场景 + 设计条款引用（禁空洞文案——逐条含「为什么」）。
6. **同义反复填充零**：C94 oracle 等价断言为复用证明的独立自证（MCP handler vs shared 纯函数直调——双端同源面界定自证，非产品逻辑复述；批 2 C87 oracle 同族）；评分权重细节归 related-notes.test（20 绿受保护面）零重复建设；六模式扫描自跑零命中（8 测试文件 1526 行 + 本计划新内容面全查——raw 含注释面加严口径；扩展区标点甄别登记见 §4 批次级表）。

**批 2 纪律继承清单（执行记录——任务书指令承用）**：

- **夹具一致性互检（四闸口径）**：八文件头注各设「夹具互检披露」节——四闸逐字口径（合法性/存在性/剪枝/容量）按文件适用性登记：合法性闸 = 夹具 id UUID 形态（UUID_PATTERN 实核）+ mcp 种子真实装配（assertValidId 盘上路闸前置）；存在性闸 = T 目标笔记真实落盘（链接解析命中前提）+ ai-answer 种子笔记 stat 前提；剪枝/容量闸 = 零适用面判定逐文件如实披露（批 3 五特性零 recent/prefs/容量写路径夹具——批 2 报告 §7-1 容量闸零适用先例同口径，防后续批误读为遗漏）。互斥胜负夹具桌面算术联立验算（批 2 掩盖族根因教训预防性执行）：B 标题「笔记」token 污染第一轮实算显形（A∩B=["笔记"]）→「树木年轮记录」修正入仓前钉死（复算 A∩B=∅）——矛盾在登记时暴露而非实现落地后。
- **夹具算术披露**：每文件头注「夹具算术披露」节——批 3 适用面 = scoreRelated 实算值族（C6/T4/B3/D3 + 维度序 + E 排除）、extractSummary 尾句号剥除实算、localTimeLabel HH:mm 零填充、captureLine/appendCaptureLine 实算值、选区 slice 算术（{2,5}/astral len 5/孤立码元/replace {4,8}）、SSE chunk 边界（11+11=22/帧长 22/CRLF 11）、topK 钳制表七点、频道计数（84 双通道核验）——全部 node 实跑验算后落夹具（scratch 三轮脚本仓外——D-7）。
- **零分词链接目标技巧**：适用性裁定 = C94 get_related oracle 面 token 维度参与评分（D 夹具纯 token 重叠），但 oracle 等价断言（handler vs 直调同源对照）对 token 算术自证——免手算绝对分；维度隔离夹具以真实 Tokenizer bigram 交集实算核验（A∩B=∅/A∩E=∅/A∩D=3 枚实算钉死）——技巧适用面承批 2 口径登记为「真实 Tokenizer 注入核验」形态。
- **预期红机制延续**：TS2307 ×9 未建面红 = 预期噪声禁删禁弱化（§2.2 逐条预登记）；红台账 = 23 红 + 64 收集失败侧 + typecheck 9（§2 全谱系登记）；转绿责任表 §5.1 初版逐迭代预排在先（五特性→iter-1..5 + 治理搭载线）。
- **AI 面零真实网络（批 3 新纪律承任务书）**：八文件零 fetch 零端点零端口监听——SSE 面 = 合成字符串纯函数（mock/注入端点纪律之纯函数面承载）；ai-answer 真实 env 面 = 本地 SearchService 直调（零网络）；C109 fetch 编排归 rig（§7.1 用户显式触发纪律）；C94 MCP 面 = handler 直调（stdio/HTTP 传输层回环 = rig/e2e spec §12 步 4 面）。
- **零触真实库**：全部夹具 = createTestEnv os.tmpdir 隔离（E:\tool\zsk\data 零触达——批 2 同口径）；scratch 脚本（验算/解析/统计/P0 扫描四件）落 os tmpdir 仓外不入仓。
- **反作弊五禁承批 2**：禁删/禁弱化/禁 any/禁 tsconfig 改动/禁 skip——本批零既有测试文件编辑、零源码编辑、零 skip/todo、零 any 逃逸（oracle 面用本地接口 RelatedItemView 显式类型化）。

## 7. 已知缺口披露（需 rig 人工/Phase 4 e2e 验证的面 + 设计待定项）

### 7.1 视觉/交互/集成面归 rig（无 jsdom——渲染层断言为源码级结构断言，仓库先例）

| 缺口 | 验证途径 |
|---|---|
| C95 AI 面板视觉面（5 态样式/加载骨架/流式渲染滚动/来源引用点击定位 locateIntent 接线/重试按钮交互/960px 窄窗/暗色双底/键盘全路径 L183/D7 插位互斥组/禁紫青配色+sparkle P0-2/首次启用披露交互「内容将发送至你配置的端点」） | rig 双档截图 + uiux 走查面 |
| C95 safeStorage 真实加密行为（密钥 userData 存储链/渲染层输入即送 main 加密链——测试面到纯函数/接口层为止任务书口径） | rig/e2e（真实 safeStorage 行为面） |
| C95 会话态持久化编排（存为笔记显式动作面/面板态 store 接线/对话不落盘边界编排面） | rig + Phase 4 e2e |
| C96 选区动作菜单 UI + MarkdownEditor 选区事件接线 + 流式处理编排（C95 管线复用面——ai:ask mode 携带） | rig + Phase 4 e2e |
| C109 fetch 编排（用户显式触发§10①）+ 正文提取算法（常见文章结构承诺面）+ 媒体本地化 C10 管线 + clip:save 落笔记 IPC 编排 + 状态栏披露文案 | rig/e2e（种子库 + mock 端点——零真实网络纪律延续） |
| C102 托盘注册 + 次级 BrowserWindow（同进程）+ 单实例锁 + 全局快捷键唤起 + 收集窗小窗 UI | rig（Electron 能力面零 node 单测可承载） |
| C94 MCP 双端同源回环真实客户端（spec §12 步 4：node dist-mcp/bin.js stdio 起服务 + 真实 MCP 客户端调用三工具 + 权限开关关写拒写回环 + 应用端与 MCP 端同笔记双端读写一致） | rig/e2e（本批测试面 = handler 级 oracle 等价——传输层/客户端面缺口在此） |

### 7.2 设计待定项（Phase 2 设计轮/架构域裁定——本批夹具未钉面，登记透明）

| # | 待定项 | 归属 |
|---|---|---|
| 1 | C94 三工具入参 schema 面（limit 缺省/cap 值；get_summaries 形状 manual meta.summary 优先 vs 仅 auto 两读——C92 EARS 手动优先链属桌面渲染面，MCP 侧口径待定；get_vault_stats noteCount 口径 = 活跃区?） | C94 设计轮 |
| 2 | C94 权限开关字段命名 + config 段面（CLI 参数链裁定在案——writeToolsEnabled 字段名系提案面）+ 拒写披露文案措辞 | C94 设计轮 |
| 3 | C95 SSE done 哨兵口径（[DONE] data 值 vs done 事件字段两读）+ 错误分类 5xx 归并（unreachable vs unknown）+ topK 缺省与 cap（提案 5/[1,20]） | C95 设计轮 |
| 4 | C95 AiConfig 字段集（enabled/baseUrl/apiKey/model 提案）+ question trim 面归属（提交守卫）+ ai:stream 载荷形状（chunk 字段集） | C95 设计轮/架构域 |
| 5 | C96 选区偏移口径（UTF-16 code unit vs codepoint 两读——astral 夹具判别力已登记）+ resultText 空串落地语义 + insert 新笔记标题回退 | C96 设计轮 |
| 6 | C109 降级披露文案 + title 空 fallback 措辞 + url 校验错误类型（原生 Error vs 信封——shared 零 core import 方向纪律下 ValidationError 不可达）+ 重复剪藏去重语义 + mediaRefs 笔记侧载体面 | C109 设计轮 |
| 7 | C102 空文本提交两读（no-op 成功 vs 保守失败 retained）+ 会话态草稿保持面（窗口生命周期）+ 含换行文本处理口径 | C102 设计轮 |
| 8 | 模块落位裁定面（shared vs renderer/lib——ai-selection/clip-snapshot 系 shared 提案；capture-inbox/ai-view-state 系 renderer/lib 提案；D-1 改址预授权承用） | 架构域施工前 |
| 9 | 批 3 命令面板动作面（39 顶格零余量——若新增动作须分组折叠评审；零新频道裁定在案） | 编排者派发前评审面 |

### 7.3 议题搭载面登记（批 2 报告 §9.2 承接——处置建议归编排者）

| 议题 | 本批处置 |
|---|---|
| related-notes-service 双源落位 | OPEN——C94 轮消费承载（#1 it19-21）；双源漂移防 = oracle 等价断言；冷构建成本承接面（批 1 handler 直调纯函数先例）不回填判定维持 |
| C-17 snippet 去记号 | OPEN——测试面零涉入判定（snippet 形态 core/search 受保护面；批 3 五特性零 snippet 断言面）；搭载裁定归编排者，受控更新归迭代任务书 |
| HeadingInfo lineIndex 迁移 | OPEN——建议面登记只不擅改（headings.test 34 绿；迁移轮受控更新归编排者授权；批 3 零消费面——迁移后 normalizeHeadingText 双侧归一细化低成本承接窗口） |
| 双源漂移风险两枚（BUILTIN_DESCRIPTIONS/customSummary 同语汇副本 + normalizeHeadingText） | 升级路径在册——批 3 零触面登记（headings 迁移轮若落地则一并处置建议） |

## 8. 契约口径与决策记录

- **D-1（API 契约来源与落位改址纪律）**：契约源 = spec §9 EARS（任务书指令）+ 编排者 2026-12-24 基线勘正（频道三数 84/+5/89）+ 架构师裁定三条（C94=CLI 参数传输/C96=ai:ask mode 复用/C102=store.captureFragment 既有直用——零新频道在案）+ spec §5 契约清单（clip 对两 invoke）。模块落位/API 签名为 QA 提案面（§3 落位说明）——设计锁定/架构裁定冲突时断言机械改址改名、语义零改动（批 1 D-1 全量重写先例 + 批 2 C86 改址预授权同族）。
- **D-2（预期红机制与 typecheck 口径）**：TS2307 ×9 = 未建模块 import 面预期噪声（§2.2 逐条预登记——批 2 database-view TS2307 期先例承用）；零 TS7006 派生面（批 3 代码形态未触发派生——批 1「其代码形态未触发派生面（非规则差异）」先例族登记）；撰写期自纠四类清零（§6-1 登记）；转绿判定 = Phase 3 对应迭代建件自然清除 + 对应用例转绿（D-6 口径承用——iter-5「typecheck 8−7 自然清除」纪律族）。
- **D-3（频道计数基线勘正承用）**：任务书「83→86」作废 → 实测 84 基线（node 正则×2 法双通道 + 编排者静态计数互验一致；batch2 system-design §7.4「82→83」漏计 note:related = 批 2 簿记勘误编排者台账登记历史文档不重开）；批 3 全增量 +5（AI 三 + clip 二——架构师 §2-C109 裁定）→ 89 终态；三数（84/+5/89）于本节 + §5.2 + #8 it3 三处在册。
- **D-4（oracle 等价断言面界定）**：C94 双端同源 = handler 输出 vs shared 纯函数直调深相等（C87 query-block oracle 先例——复用证明的独立自证非产品逻辑复述）；评分权重细节归 related-notes.test（20 绿受保护面）零重复建设；本批仅钉维度 presence/强度/成员资格 + 等价 + limit/NotFound/零写入契约面。
- **D-5（绿守护休眠侧）**：#7 it5（INBOX_TITLE 常量——既有 quick-capture 面）位于收集失败侧文件——红相位不跑、建件后激活（批 2 D-5 口径承用）；#3 it7/it8 真实 env oracle 同族休眠登记（oracle 对象 = 既有 SearchService，绿性依赖未建 buildAiContext）。
- **D-6（收集失败侧口径）**：六文件 64 例套件级红（vitest「Failed to load url」解析失败——模块未建）；三侧台账登记（7 绿 + 23 红 + 64 收集失败）；收集失败套件不计入 numTotalTests（批 2 1984 口径同构——2052 = 2022 + 30 收集侧）。
- **D-7（分文件跑口径 + scratch 仓外）**：全量单次通过（新基线实跑——vitest-b3p2.json 落 gate 目录 Temp\expert-team20-gate\ 批 2 先例位置同构）+ 定向跑（八新文件红绿状态解析与失败原因归堆——23 红全数溯源核验）；夹具算术验算 scratch 三轮脚本（verify/verify2/verify3.mts）+ 解析/统计/P0 扫描脚本落 os tmpdir 仓外不入仓（批 2 D-7 先例）；P0-6 首跑误报修正披露（§6-1④——工具面缺陷如实登记不掩盖）。

## 9. RoleVerdict 证据锚点（见交付消息）

测试产物：§3 清单 8 文件 / 94 例 / 256 expect（行数与 SHA256 见交付消息）；台账：§1 基线实测 / §2 红相位全景（三侧 + typecheck 9 条逐条）/ §4 EARS 映射（五特性 + 批次级 + 议题搭载）/ §5 转绿责任表五迭代 + 碰撞表八行预登记 + 台账闭合表；自检：§6（五项 + 批 2 纪律继承清单七项执行记录）；缺口：§7（rig 面七行 + 设计待定九项 + 议题搭载四项）；决策：§8（D-1..D-7）。