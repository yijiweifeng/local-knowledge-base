# 批 3 迭代 2 快照笔记 — C95 AI 问答面板（用户自配端点 opt-in：主进程代理面 + SSE 流式 + 五态面板 + 互斥组第六成员）

- 项目：LocalKnowledgeBase（E:\workspace\商城\knowledge-base）— expert-team-20 批 3（v0.19.0 智能与收集）施工序迭代 2/5（特性位 C95，批 3 五特性之 2/5）
- 角色：iter-2 施工代理（代码/受控面/笔记全部亲手写；编排者只协调与门禁，不代写）｜ 日期：2026-12-24
- 范围纪律：本迭代只做 C95（shared 三纯函数面 + AiConfig 第十二段 + ai 三频道 + main 代理面两件 + config-store ai 段 + preload 白名单 + renderer 信号源/面板/接线/设置段/图标）；iter-1 施工面零触回退（mcp 七模块/mcp-command/C94 设置行零触）；iter-3..5 面零触（ai-selection/clip-snapshot/capture-inbox 三模块与其测试文件 + C96 选区卡/C109 clip/收件箱面零施工）；零真实网络测试/零新增 IPC 超 ai 三枚/零新增依赖（9 runtime——SSE 自研零库）/front-matter 零新键/INDEX_FILE_VERSION=1 与 PREFS_VERSION=3 不动/真实库 E:\tool\zsk\data 零触达（不启动应用）/不打包不升版（package.json v0.18.0/CHANGELOG/dist-mcp 零触）/git 零操作（快照 = 回滚锚点）/store.ts 零触碰（C-19 模块级信号源先例族）。
- 依据：spec §9 L182 ai-native 5 态 + §5 契约清单 ai 三频道 + §10 离线降级；batch3/system-design.md §2 C95（L151-252）/§7/§11；docs/decisions/ADR-004-C95-AI通道架构.md（Accepted——主进程代理面强制）+ OPEN-DECISIONS.md L11 OQ4 Resolution（默认关闭 + 发送前披露）；batch3/DESIGN.md §2 C95（L120-254——文案定稿表 §2.7 权威）；batch3/test-plan.md §5 iter-2 行 + 碰撞表；四个测试文件头注契约（ai-sse 12 例/ai-answer 12 例/ai-view-state 8 例/batch3-contract-guards 9 例——API 签名权威面 D-1 纪律）；snapshots/b3-iter-1 §11（钉碰撞模板——教训第 6 枚「钉消息自带随批同步条款 = 裁定依据；零触 + 行级证据 + 建议案；待批期红态如实保留」）。
- 回滚锚点：git 零操作纪律——本快照目录（29 文件 UTF8 行数 + SHA256 钉死；源==快照 29/29 MATCH 自检）为唯一回滚锚点。
- 停线事项预告：**#2/#3/#4 32 例转绿 + guards AI 侧四枚转绿零停线达成**（建件后定向首跑一次全过——红相位掩盖族零显形）；全量终态暴露**三枚钉碰撞**（settings-search.test 分区名清单钉 + 行数钉、settings-dialog.test divider 计数钉——任务书 §五.4 条件面「设置 ai 段行→SETTINGS_ROWS/分区清单钉随批同步」预登记「登记待批」面，非「仅此」预授权清单面）——按任务书 §十一停线协议零触登记 + 行级证据 + 最小修正建议案 + 裁决申请。**已裁决收敛（编排者 2026-12-24 行级亲验三锚坐实钉消息自证条款后批准选项 A = 受控点④⑤——批 3 全序第十六/十七受控点；「可选增强不采纳」裁决口径在册；修后定向 21/21 全绿、终态 2084/2081/3 命中台账目标；执行与自验全登记 §11）。**待批期台账历史值 2084/2078/6（Δ=3 钉红精确归因）如实登记 §3-⑰/§11.3。

## 0. 终态对账（任务书 §二目标态 vs 实测逐项——2026-12-24 当轮实跑，非记忆值）

| 项 | 任务书预期 | 实测 | 对账 |
|---|---|---|---|
| 步骤 0 基线 | 116 文件/2052 收集/2045 过/7 败 + tc9；RED=guards it1-it7；收集失败 6 套件 | 全命中（gate vitest-b3i2-baseline.json 落仓；tc9=TS2307×9 分布一致；收集失败 6 套件含 AI 三 32 例）——开跑前亲跑确认，基线相符未触发停线 | ✓ |
| #2 ai-sse | 12 例全转绿 | **12/12 全绿**（建件后定向首跑一次全过——断言原文零改动自证：本会话对该文件零 Edit/Write，mtime 1.3h = QA 落仓窗口 §3-⑪） | ✓ |
| #3 ai-answer | 12 例全转绿 | **12/12 全绿**（含 it7/it8 真实 env oracle——createTestEnv+SearchService 夹具面；零真实网络零真实库非弱化红线） | ✓ |
| #4 ai-view-state | 8 例全转绿 | **8/8 全绿** | ✓ |
| guards AI 侧 | it1/it4/it5/it6 转绿；clip 侧 it2/it3/it7 保持红（iter-4 面） | **6 passed + 3 failed（9 例实测）**——it1 AI 三线名/it4 AiStream 接线/it5 KbApi ai 面/it6 AiConfig+ConfigPatch.ai 转绿 + it8/it9 绿守护保持；it2/it3/it7 clip 侧红保持（与目标态完全一致） | ✓ |
| vitest 总量 | 2084 收集/2081 过/3 败 | **2084/2081/3**（裁决④⑤收敛后终态——同路径 JSON 覆写实测；修前历史值 2078/6 登记 §3-⑰/§11.3） | ✓（裁决④⑤收敛后实测） |
| RED 区 | clip 侧 3 唯余（一位不得动） | **guards it2/it3/it7 3 唯余**（JSON 逐例核验；settings 钉红裁决后收敛归零） | ✓ |
| 收集失败 | 3 套件 32 例（ai-selection 12/clip-snapshot 10/capture-inbox 10） | **3 套件 32 例**（iter-3..5 面零触实证——JSON assertionResults 空集逐套件核验） | ✓ |
| typecheck | 4（TS2307：ai-selection 1/clip-snapshot 2/capture-inbox 1） | **4 = TS2307×4 同分布**（施工面 29 文件零错误零 TS6133/TS7006——D-6 纪律；未以删 import/删测试/加 any/tsconfig 弱化消除噪声） | ✓ |
| IPC | 84→87 | ipc.ts 87 键实测（ai:ask/ai:cancel/ai:stream 三枚受控登记；guards it3 红保持 87≠89——clip 二枚 iter-4 面自证） | ✓ |
| 零新增依赖 | 9 runtime 不变 | package.json/锁文件零触碰（SSE 自研零库——link-fetcher.ts fetch 先例族） | ✓ |
| 零新 IPC 超 ai 三枚 | 恰三枚 | AiAsk/AiCancel/AiStream（第 8 推送频道 = 受控①钉面随批同步） | ✓ |
| front-matter/版本常量 | 零新键/版本号不动 | batch1-contract-guards 10/10 绿（FRONTMATTER_KEYS 九键序/INDEX_FILE_VERSION=1/PREFS_VERSION=3 零触自证——guards it8） | ✓ |
| 真实库 | E:\tool\zsk\data 零触达 | 不启动应用；测试只用夹具（createTestEnv os.tmpdir 隔离——ai-answer it7/it8 oracle 面） | ✓ |
| 不打包不升版 | package.json/CHANGELOG 零触 | 零触碰（version 0.18.0 保持；dist-mcp 产物零触） | ✓ |
| git | 零操作 | 全程零 git 命令（快照 = 回滚锚点） | ✓ |
| iter-1 施工面 | 零触回退 | mcp 七模块/mcp-command/C94 设置行零触（mtime 0.5-0.6h 簇 = iter-1 既有面 §3-⑪ 甄别登记；SettingsDialog 增量仅 C95 段） | ✓ |
| iter-3..5 面 | 零触 | ai-selection/clip-snapshot/capture-inbox 三模块零施工零误绿；C96 选区卡接线面（AiAskPayload.mode='selection' 预登记键）零消费 | ✓ |
| 受保护绿面 | 全族零弱化 | **JSON 逐套件实测全 /0 failed**（mcp-tools 56/ipc-contract 59/shortcuts 131/tokens 13/siyuan 族 192=23+43+48+67+11/note-service 30/bulk-service 31/config-store 73/mcp-custom-attrs 4/mcp-batch3-tools 21/template-slash 14/media-player 10/video-task-indicator 11/calendar-view 12/database-view 14/history-panel 7/item-list-search 4/related-notes 20/backup-schedule-config 13/mcp-command 5/video-task 26/media-state 13/save-mtime 3/history-service 24/draft-guard 8 等——§2 全名单） | ✓ |
| store.ts | 零触碰 | 零 Edit（互斥组第六成员 = 组件本地态 aiOpen + C-19 模块级信号源——C83/C88 先例口径） | ✓ |
| 桌面推演 | 建件前镜像预验 | **32/32 PASS**（b3i2-desk-sim.js 落 os tmpdir 不入仓；镜像实现与三测试文件夹具全相容）+ 建件后定向首跑全绿互证（§3-⑫） | ✓ |
| P0 六模式 | 施工面零真命中 | 3 命中甄别 = **既有 DEBOUNCE 子串误报 ×3**（constants L138 SIYUAN_AUTO_PUSH_DEBOUNCE_MS + SettingsDialog L83/L129 REPORT_DEBOUNCE_MS——iter-1 §5-③ 先例族；增量面零命中；sparkle ×1 = icon-paths-core 禁形引用注释面 advisory §5） | ✓ |
| 快照 | 全部改动/新增文件镜像 + 源==自验 | **29 文件**（新增 7 + 修改源 17 + 受控测试 5）+ 本笔记；SHA 自检 **29/29 MATCH**（node crypto 双读互证） | ✓ |

## 1. 文件清单（29 = 新增 7 + 修改源 17 + 受控测试更新 5；行数 = split(/\r?\n/) 口径（b2/b3-iter-1 同口径）；SHA256 前 16 位 = node crypto 单通道 + 源==快照字节级 MATCH 29/29 自验）

| # | 相对路径 | 类型 | UTF8 行 | SHA256(前16) | 变更要点 |
|---|---|---|---|---|---|
| 1 | src/shared/ai-sse.ts | 新增 | 138 | D7CE9CCC854F5304 | SSE 自解析零依赖：AiSseParser 行缓冲状态机（\n 分割 + \r 剥除 + 空行帧终止 + data 多行 \n 连接 + 单导前空格剥除 + :注释行丢弃 + event 透出 + [DONE]→done 哨兵）+ AiErrorKind 五值（'unreachable'/'invalid-key'/'timeout'/'aborted'/'unknown'——测试契约权威面 D-1）+ classifyAiError（network→unreachable; 401/403→invalid-key; 余 status→unreachable; timeout/abort/default 分流）+ isAiErrorRetryable（unreachable/timeout→true） |
| 2 | src/shared/ai-answer.ts | 新增 | 76 | FB38FF5FB6F80323 | formatAiCitations（计数等式输入 N=输出 N + noteId/title 双键原样透传 + 空源 hint='未检索到库内来源' EARS 逐字）+ buildAiContext（topK 缺省 AI_RAG_TOP_K=5 钳制 [1,20] + hits 原序 slice 零重排）——双端共用纯函数（ADR-001 方案 B） |
| 3 | src/shared/ai-key.ts | 新增 | 48 | C8987BDEEDD5CAD1 | toAiConfigPublic（契约 5 字段形状 enabled ?? false/baseUrl ?? ''/model ?? ''/apiKey:''/hasKey: length>0——hasKey 布尔面渲染层永不见真实密钥）+ resolveAiKeyPatch 三态（undefined→current 零触碰/''→clear/非空→save）+ AiConfigPublic 类型转出（types.ts 定义——SiyuanConfigPublic 先例族零类型环） |
| 4 | src/main/ai-key-store.ts | 新增 | 124 | A81C1C9F155DF3B5 | safeStorage（DPAPI）专档 userData/ai-secret.enc：constructor degraded=!isEncryptionAvailable()+console.warn 降级披露；save 原子写 tmp+rename（降级=内存面）；load 解密失败 *.corrupt-<ts> 隔离+null；clear/has/encryptionDegraded getter |
| 5 | src/main/ai-client.ts | 新增 | 307 | 80AAACA1DB248FFC | ADR-004 主进程代理面：AiClientDeps 窄接口（getConfig/search/readNote/keys/push）+ 校验闸（enabled!==true∥baseUrl/model 空→'AI 端点未配置或不可用'；mode='selection'→'选区处理暂未开放' C96 面；question trim 空/上限 2000 码点/重复 requestId）+ 受理即返回 void this.run() + RAG 编排（aiTokenizer→search top-5→buildAiContext→标题补全 readNote 失败回落 id→noteIds 全文块→sources 流首推送 hits+selected）+ fetch POST baseUrl.replace(/\/+$/,'')+'/chat/completions'（Bearer 仅密钥存在时）+ 首字节超时 30s + AiSseParser 流式 delta 推送 + 错误五分类映射（timedOut→timeout/abort→'aborted'/'已停止生成'/TypeError→unreachable/余 unknown）+ cancel 幂等 + abortAll（before-quit 面）+ buildSystemPrompt（纪律三条+命中块【笔记：标题】snippet 逐条+选中全文块） |
| 6 | src/renderer/lib/ai-view-state.ts | 新增 | 306 | C48AA233FDE0A478 | C-19 模块级信号源三段（slash-menu/summary-state 先例族）：①deriveAiPanelState 五态纯函数（优先级序 unconfigured>loading>error>ready>empty——aborted 归用户动作回落答案基分流；errorKind string\|null 宽容登记=测试夹具 spread 透传面）②会话态（messages/draft/requestId + beginAsk/failAsk 陈旧守卫/retryAssistant 原位替换/routeAiStreamEvent requestId 关联路由——sources/delta/done/error 四事件面；非当前请求忽略多路复用预登记）③开合信号（onToggleAiPanel/toggleAiPanel/onRequestAiPanelClose/tryCloseAiPanel——related-panel 同族）；零 DOM 零 IPC 零落盘；store.ts 零触碰 |
| 7 | src/renderer/components/AiPanel.tsx | 新增 | 446 | 30E2E4286E861868 | 五态组件：引导态 EmptyState（message-square lg +「AI 问答未启用」+ 描述定稿 + [打开设置] settingsOpen 既有链；输入区隐藏零发送面）/会话空 EmptyState（零 actions）/思考态「正在思考…」轻文本/流式 ReactMarkdown(remarkGfm+kbSafeUrlTransform)+markdown-body 类复用+静态 accent 光标+自动跟随滚动（近底 24px 阈值）/stopped「已停止生成」/error 三分类文案表逐字+[重试]闸（isAiErrorRetryable）+状态栏转移检测披露；来源区（formatAiCitations+组头「库内来源 · {N}」+两行结构 button 语义+snippet 微行+点击定位 jumpSource）+[存为笔记]（标题公式+正文拼装）；披露微行 origin 解析（失败回落「你配置的端点」）；textarea IME 守护（isComposing）+单飞 [发送]/[停止] 切换+auto-grow 4 行上限；role="region"/role="log" aria-live="off" |
| 8 | src/shared/constants.ts | 修改 | 238 | 40B50C2CB2CC4DE7 | 尾部 ai 段追加：AI_RAG_TOP_K=5 / AI_MAX_QUESTION_CHARS=2000 / AI_FIRST_BYTE_TIMEOUT_MS=30_000——既有常量零触（INDEX_FILE_VERSION/PREFS_VERSION/FRONTMATTER_KEYS 零改动 guards 自证） |
| 9 | src/shared/types.ts | 修改 | 980 | 8A80B476BD930F67 | AiConfig 接口（enabled?/baseUrl?/model?/apiKey?——apiKey 注释=传输面仅绝不落盘 config.json）+ AiConfigPublic（enabled/baseUrl/model/apiKey:''/hasKey/keyDegraded?）置于 BackupScheduleConfig 后；AppConfig += ai?: AiConfig（第十二段注释）；AppConfigPublic 改 extends Omit<AppConfig,'siyuan'\|'ai'> + ai?: AiConfigPublic |
| 10 | src/shared/ipc.ts | 修改 | 953 | F0DAD926DD3DA2FE | IPC += AiAsk:'ai:ask'/AiCancel:'ai:cancel'/AiStream:'ai:stream'（84→87 受控登记注释——第 8 推送频道 handlers broadcastAiStream 路线 bulk:progress 先例）+ ConfigPatch += ai?: Partial<AiConfig>（backup 段后）+ 四载荷类型（AiAskPayload{requestId,question,mode,noteIds?,selectionText?,actionType?,instruction?}/AiCancelPayload/AiSourceRef{id,title,snippet?}/AiStreamEvent{requestId,sources?,delta?,done?,error?}）+ KbApi += aiAsk/aiCancel/onAiStream 三方法声明 |
| 11 | src/main/config-store.ts | 修改 | 583 | 5BCC4840D7D561A9 | normalizeConfig ai 段宽容归一（enabled/baseUrl/model——apiKey 零摄取；零键增量条件展开）+ mergeConfigPatch ai 三键显式复制（apiKey 不落）+ writeConfig stripRawAiKey（delete rest['apiKey']）三闸零落盘 + toPublicConfig 第二参数 aiKeys（load()+encryptionDegraded→toAiConfigPublic 组装 + keyDegraded 条件披露）——ConfigStore 四纪律延续（最新已存值基底/原子写/未知键保留/零键增量） |
| 12 | src/main/ipc-handlers.ts | 修改 | 1251 | 3CF32024C666E6C1 | broadcastAiStream 导出（webContents.send(IPC.AiStream) 所有窗口——broadcastImportProgress 先例；batch1 guards ①钉面扫描命中自证）+ validateAiPatch 单参数（baseUrl /^https?:\/\/\S+$/i 空串合法/model 字符串/enabled 布尔/apiKey 字符串——签名差异注释披露：ai 段零组合规则依赖）+ AppContext += aiKeys/aiClient 必选两键 + ConfigGet/ConfigSet ai 段接线（validateAiPatch + 密钥三分支 resolveAiKeyPatch→clear/save + toPublicConfig 携 aiKeys）+ registerIpcHandlers 尾部 AiAsk/AiCancel 薄委托 handler |
| 13 | src/main/index.ts | 修改 | 548 | D8B6B5817B822E75 | AiClient/AiKeyStore/broadcastAiStream imports + 模块级 aiClient 引用 + whenReady summaryScheduler 后装配（aiKeys=new AiKeyStore(userData) + aiClient=new AiClient({getConfig,search,readNote,keys,push:broadcastAiStream})）+ ctx 两键 + before-quit abortAll |
| 14 | src/preload/index.ts | 修改 | 195 | C596BF6ECB6BCBB7 | 类型 imports 三枚 + kbApi += aiAsk/aiCancel invoke（windowCloseRespond 后 C95 段注释）+ onAiStream 订阅白名单（onImportProgress 后——返回取消函数不暴露 ipcRenderer 本体） |
| 15 | src/renderer/api/kb.ts | 修改 | 561 | 6874C9BC0EC8639D | 类型 imports += AiAskPayload/AiCancelPayload/AiStreamEvent + kb 对象尾 += aiAsk/aiCancel unwrap 包装 / onAiStream 直通（C95 段注释——ADR-004 代理面渲染层仅受理信封与流事件） |
| 16 | src/renderer/components/ViewerEditor.tsx | 修改 | 1023 | 4D6387C87483748B | 头注 C95 行；imports += ai-view-state 信号源两枚 + AiPanel；开合态声明段前置相关面板块（aiOpen/aiOpenRef/aiBtnRef/applyAiOpen/toggleAiPanelLocal——TDZ 纪律 §3-④）；relatedOpen 互斥 effect 扩展 aiOpen 成员；AI 侧反向收起 effect（deps 不含 aiOpen 防同帧互关竞态）+ onToggleAiPanel 订阅 + Esc 关闭通道 effect（注册即开态+焦点回还）；动作行 AI 按钮（相关后快照前——btn btn-icon+btn-panel-active+title 双文案+Icon message-square md+「AI」；第 19 按钮拥挤度登记）；{aiOpen && <AiPanel />}（RelatedPanel 后） |
| 17 | src/renderer/components/SettingsDialog.tsx | 修改 | 1262 | 5AF3B96449A7D875 | 头注 C95 行；状态四枚（aiBaseUrlText/aiModelText/aiKeyText/showAiKey——密钥永不回填）；open 同步 effect 四行（重开=输入空+显示/隐藏复位）；回调五枚（changeAiEnabled/commitAiBaseUrl/commitAiModel/commitAiKey 空输入 no-op/clearAiKey——applyPatch 通道 §3-⑨）；JSX AI 问答分区（mcp-status 后存储体检前：sectionVisible 分区头 divider+sidebar-title「AI 问答（可选 · 你配置的端点）」+ 四行——启用 checkbox+EARS hint 逐字/端点 placeholder+hint/模型 placeholder/密钥三件 siyuan-token 同族+keyDegraded hint 替换） |
| 18 | src/renderer/components/icon-paths-core.ts | 修改 | 164 | A2C0D4270EF657FE | message-square 条目（三行来源注释：Lucide ISC 官方源 2026-12-24 实抓单 path 纯 ASCII；禁 sparkle/魔法棒陈词形引用——uiux §4.10；任务书 §5③ 受控预授权登记）+ 头注批 3 一名行（19→20 名） |
| 19 | src/renderer/components/icon-paths.ts | 修改 | 97 | 5EC3C7CC67987D61 | 聚合头注 29→30 名（批 3 1 名构成）+ core 19→20 名 + Lucide 许可节批 3 抓取行 + message-square 现行形披露（重设计几何与 Feather 原始形不同构——诚实纪律）；许可全文零改写（attribution 红线②） |
| 20 | src/renderer/App.tsx | 修改 | 401 | 9437FC3C50A2CF04 | routeAiStreamEvent import（./lib/ai-view-state——video-task-indicator「零 from ./lib/video-task」钉面零碰撞）+ onAiStream App 级常驻订阅 effect（同步进度块后——onBulkProgress/onBackupProgress 同先例族；overlayOpen 块/PHASE_TEXT/onVideoProgress 恰一处零触） |
| 21 | src/renderer/lib/commands.ts | 修改 | 624 | D6765C702DD9BA14 | ai.ask 动作（note.related 后：label「AI 问答面板」/keywords 七枚定稿 verbatim/group 动作/when 有选中且非编辑态同款/run=toggleAiPanel）+ import + 头注批 3 增量行（39→40——bulk-pdf-plan 受控②随批） |
| 22 | src/renderer/lib/shortcut-table.ts | 修改 | 377 | 56A2938FD263F66C | 头注 C95 历史行（四处同步义务①②③④）+ 序表注释 aiPanel 行（hitsPreview 后）+ tryCloseAiPanel import（字母序位）+ closeTopLayer hitsPreview 块后 relatedPanel 块前插位（D7——注释全量：层序/非模态/互斥组第六成员/信号源注册即开态）+ overlay.close label「命中预览」后插「AI 问答面板」（shortcuts.test toContain 族零碰撞 131/131 绿自证） |
| 23 | src/renderer/lib/settings-search.ts | 修改 | 81 | 0064AE241D90BCE2 | SETTINGS_ROWS += ai 四行（mcp-status 后 storage-usage 前——ai-enabled/启用 AI 问答、ai-base-url/端点地址、ai-model/模型名称、ai-api-key/API 密钥，section='AI 问答'；C95 注释行；钉碰撞 §11 裁决④收敛——DESIGN §2.7 定稿四行 verbatim） |
| 24 | src/renderer/styles/global.css | 修改 | 4722 | 7E01DC574B563977 | 尾部追加 .ai-panel 族（~219 行：面板容器 related-panel 配方逐字（absolute/right var(--space-xl)/top var(--space-lg)/width var(--layout-outline-width)/max-height calc/surface/border/radius-lg/shadow-lg/z-45/kb-rise-sm-in base 入场）+ 面板头组头四 token nowrap + 消息区 flex:1/min-height:0 + 用户泡 bg-alt pre-wrap + 回答行 + .ai-answer-md 密度覆盖（markdown-body 类复用同特异性后置 font-size-body——阅读链 15px 不延用）+ 光标（width 2px 结构字面量⑥豁免/margin token/静态零动画）+ 思考/停止弱文本 + 错误行 flex（form-hint-error 族类承载）+ 来源区族（组头/两行按钮/hover 下划线 wiki-link 词族 §2.8）+ 零来源弱文本 + 披露微行 + 输入区族（editor-input 叠加 flex:none/padding token/resize:none）+ 按钮行右对齐 + 空态槽位 related-empty 先例；全 var() 零 hex/rgb 零新 token 零新 @keyframes——tokens.test 13/13 绿自证） |
| 25 | src/shared/__tests__/batch1-contract-guards.test.ts | 受控①（任务书 §五.1 授权） | 155 | 6614AF88EF8F5179 | 推送频道钉 7→8（describe/it 标题 + 断言消息 + toEqual 数组 'AiStream' 排序首位插入——C95 注记「受控新增第 8 枚任务书 §五① 预授权」）；it(/expect( 计数零变化；broadcastAiStream webContents.send(IPC.AiStream) 扫描命中实测 |
| 26 | src/renderer/lib/__tests__/bulk-pdf-plan.test.ts | 受控②（任务书 §五.2 授权） | 59 | E81BFEFA9DCA492D | 动作计数钉 39→40（describe 标题前置 C95 受控更新②行 + it 标题「= 40（…+ C95 AI 问答面板动作）」+ toHaveLength(40) + 注释「批 3 C95 唯一动作增量 = ai.ask，DESIGN §2.7/§6.1 定稿表；断言仍为精确计数零弱化」）；it(/expect( 计数零变化 |
| 27 | src/renderer/components/__tests__/icon-governance.test.ts | 受控③（任务书 §五.3 授权） | 608 | E36F96619756ECAA | ICON_NAMES += 'message-square'（29→30——批 3 C95 行内注释）+ 名单头注 30 构成 + 「常量表覆盖」it 标题 29→30 + 缺失消息 30 口径 + toBe(29)→toBe(30) + 消息「!= 30（…+ 批 3 1——C95 受控同步）」+ 来源行消息「不足 30」；动态断言（唯一性/Set/kebab/ASCII/来源行 ≥ICON_NAMES.length）零编辑；it(/expect( 计数零变化 |
| 28 | src/renderer/lib/__tests__/settings-search.test.ts | 受控④（编排者裁决——批 3 全序第十六受控点） | 78 | 7E4180839D7EE65D | 分区清单钉：toEqual 'MCP 服务' 后插 'AI 问答'（以实现实际首现序对齐——§11.1 披露）+ it 标题「九分区」→「十分区」+C95 注记；行数钉：toHaveLength(28)→(32) + 标题「行数 = 32」+「+ C95 AI 问答分区 4 行，DESIGN §2.8/§1.2/§2.7 随批同步」；零弱化自验：行数 78 零增量/it( 11/expect( 21 计数不变/旧片段零残留/动态面（id 唯一/label 非空/注入行表/零命中空集）零触——§11.1 |
| 29 | src/renderer/components/__tests__/settings-dialog.test.ts | 受控⑤（编排者裁决——批 3 全序第十七受控点） | 91 | 91C555EE73504C94 | divider 计数钉：toHaveLength(7)→(8) + 注释「六处分隔线 + C91 备份分区一处 + C95 AI 问答分区一处，随批同步（DESIGN §2.1/§2.8/§2.7——精确计数守护语义不变）」；零弱化自验：行数 91 零增量/it( 10/expect( 26 计数不变/旧片段零残留/宽容族零触（sectionVisible 三行+27 id 清单循环原样——「可选增强不采纳」裁决口径 §11.2）；修前基证未镜像（iter-1 快照不含本文件——单行替换自证面） |

## 2. 测试与 typecheck 实测计数（当轮实跑——全量 JSON：C:\Users\87110\AppData\Local\Temp\expert-team20-gate\vitest-b3i2.json；基线 JSON：vitest-b3i2-baseline.json；typecheck 基线：tsc-b3i2-baseline.txt）

- 全量 vitest（裁决④⑤收敛后终态——同路径 JSON 覆写当轮实跑）：**116 文件 / 收集 2084 / 通过 2081 / 失败 3**；失败谱系 = batch3-contract-guards 3 唯余（it2 clip 线名/it3 总数 89/it7 clip 接线——iter-4 面一位未动）；收集失败 3 套件 32 例（ai-selection/clip-snapshot/capture-inbox）。修前历史值 2084/2078/6（Δ=3 钉红——登记 §3-⑰/§11.3）。
- AI 三文件定向（建件后首跑）：**32/32 全绿一次通过**（ai-sse 12 + ai-answer 12 + ai-view-state 8——红相位掩盖族零显形：零测试自身矛盾/零不可满足断言/零下游被掩盖断言；桌面推演 32/32 命中互证 §3-⑫）。
- guards 定向：**6 passed + 3 failed（9 例）**——AI 侧 it1/it4/it5/it6 转绿 + it8/it9 绿守护保持；clip 侧 it2/it3/it7 红保持（iter-4 面正确形态，与任务书目标态完全一致）。
- 受控面定向：batch1-contract-guards **10/10**（①AiStream 第 8 频道钉绿）/bulk-pdf-plan **7/7**（②40 计数钉绿）/icon-governance **20/20**（③30 名单钉绿——条目形态/唯一性/kebab/ASCII/来源行全断言）/settings-search **11/11** + settings-dialog **10/10**（④⑤裁决后收敛——修前 9/11 + 9/10）。
- 修后收敛定向（裁决文序列步 1——§11.5-1）：settings-search **11/11** + settings-dialog **10/10** = **21/21 全绿**。停线条款核验：修后同文件零新失败、零下游被掩盖断言解封面。
- 受保护绿面（收敛 JSON 逐套件实测全 /0 failed）：mcp-tools 56/ipc-contract 59/shortcuts 131/tokens 13/siyuan 族 192（23+43+48+67+11）/note-service 30/bulk-service 31/bulk-manager 31/config-store 73/mcp-custom-attrs 4/mcp-batch3-tools 21/mcp-command 5/template-slash 14/media-player 10/media-playback 25/video-task-indicator 11/video-task 26/calendar-view 12/database-view 14/history-panel 7/item-list-search 4/item-list-lock-badge 4/related-notes 20/backup-schedule-config 13/backup-scheduler 24/backup-service 24/history-service 24/draft-guard 8/url-sanitize 30/wiki-links 48/wiki-refs 15/query-block 11/block-anchor 16/search-syntax 62/prefs-service 65/prefs-view-state 8/summary 24/summary-service 14/quick-capture 10/frontmatter-custom 20/frontmatter 16/templates 17/template-slash 14/save-mtime 3/media-state 13/headings 34/preview-text 21/word-count 11/hit-preview 12/locate-intent 6/title-collision 18/text-diff 13/note-duplicate 6/note-lock 6/note-sort 8/paste-link 6/drop-media 15/storage-detail 7/fuzzy 13/daily-note 9/delete-confirm 29/merge-plan 13/export-html 21/bulk-trash-disclosure 8/bulk-undo 13/bulk-pdf-export 8/bulk-action-bar 7/advanced-filter 33/tag-governance-service 13/tag-service 6/template-name 8/template-service 10/rename-refs-service 8/safe-fs 18/vault 12/vault-watcher 6/process-tree 12/inverted-index 13/tokenizer 6/search-service 7/query-history 13/search-truncation 8/export-naming 26/export-service 12/import-service 21/media-service 25/link-service 10/random-review 7/todo-extract 19/unsaved-changes-dialog 6/merge-confirm-dialog 6/tag-manage-dialog 3/window-bounds 9/siyuan-sync-manager 17/backup-status 12/storage-service 21/video-fetcher 17/video-note 13/bulk-pdf-plan 7/icon-governance 20 等——全族零弱化。
- typecheck（npm run typecheck = tsc --noEmit -p tsconfig.json）：**4 错误 = TS2307×4 与任务书预期同分布**（ai-selection.test 1/clip-snapshot.test 2/capture-inbox.test 1——iter-3..5 建件自然清除面 D-6/D-2 口径；基线 9 枚中 ai-view-state 1/ai-answer 2/ai-sse 2 共 5 枚经本迭代建件清除；施工面 29 文件零错误零 TS6133 零 TS7006——D-6 纪律达成；未以删 import/删测试/加 any/tsconfig 弱化消除噪声——反作弊门守纪）。

## 3. 偏差登记（诚实披露全量——32 例+guards AI 侧零停线达成；三枚钉碰撞 §11 登记待批→裁决收敛；其余为授权内收敛/施工轮裁定登记）

| # | 偏差/裁定 | 登记 |
|---|---|---|
| ① | AiErrorKind 五值以测试为准（D-1 纪律） | 设计面早期文本 'auth'/'http' 与 ai-sse.test 钉死五值（'unreachable'/'invalid-key'/'timeout'/'aborted'/'unknown'）分歧——测试契约权威面收敛：机械映射 auth→invalid-key（401/403）、http→unreachable（余 status）；classifyAiError 单点承载；语义零损失（三分类文案表面 unreachable/invalid-key/timeout 全可达） |
| ② | 信号源落位 ai-view-state.ts（任务书）vs lib/ai-panel.ts（DESIGN §2.1） | 任务书 §三.7 施工面文字权威（C-19 模块级信号源三段职责）；DESIGN lib/ai-panel.ts 命名让位——同族先例（slash-menu/summary-state 落位命名各自为政先例）；模块职责零差异 |
| ③ | configured 判定 = baseUrl+model 双非空（不含 hasKey） | system-design §2.5「密钥缺失」vs DESIGN §2.4「端点未填」引导态分歧——DESIGN 权威（引导态 = 端点不可用面；密钥缺失 = 运行面 invalid-key 错误态非引导态——两态语义互斥 disjoint 与 ai-view-state.test it4 注释「不可达归 error 态非 unconfigured」同构）；本地无密钥端点（http 局域网 Ollama 类）零密钥合法面兼容 |
| ④ | 首次启用无确认对话框 | system-design §8 对话框建议 vs DESIGN §2.4 form-hint 常驻权威 + 任务书文案表随 DESIGN——落地 = 启用行 EARS hint 常驻披露（§2.4 第 1 层）+ 面板披露微行（第 2 层）；对话框 = 升级路径登记（S4 判定披露强度不足时——附录 C-6 同族） |
| ⑤ | AI_MAX_QUESTION_CHARS=2000 | system-design §2.4 上限口径；constants 登记面施工轮可调（受理闸校验面单点——ai-client 校验闸消费） |
| ⑥ | AiSourceRef.snippet 可选键 | DESIGN §2.2 行2 命中片段微行数据面需要（main ai-client 检索命中 ±60 字符片段填充；显式选中笔记无片段→微行缺席诚实退化——AiSourceRef.snippet optional 承载） |
| ⑦ | 重试 = 错误消息原位替换新尝试（retryAssistant 扩展面） | §2.6「重发该问」语义承载；beginAsk 双消息追加会造成用户泡重复+连续双 assistant——聊天面「重新生成」惯例收敛（ai-view-state.ts 本迭代建件扩展导出——测试文件仅 import deriveAiPanelState 零碰撞自证）；isAiErrorRetryable 闸渲染侧承载（unknown 受理失败面不呈重试——端点修正面语义） |
| ⑧ | 存为笔记标题/正文实现细节 | 标题 = 首个用户问题前 20 码点截断（Array.from 码点安全）+「（AI 问答）」后缀；空 stem 防御回落「AI 问答」；正文 = ## 问题 n/## 回答 n 分节（零内容回答不落——error/stopped 空壳零填充禁编造族）+ ## 来源 - [[title]] 去重（wiki 链接族 C96 §3.3 同源）+ 零来源「未检索到库内来源」EARS 逐字 + 「> 生成于：{formatLocalDateTime}」时间行（system-design「问题+回答+来源清单+时间」要素）；落位 = kb.createNote 既有链（note:create）+ refreshNotes + 状态栏「已存为笔记」；不自动打开新笔记（克制——阅读语境保持） |
| ⑨ | 设置 ai 行 = applyPatch 通道零近场错误态 | 对照 siyuan-url urlError 近场族——ai 行主进程 validateAiPatch 校验闸 + applyPatch catch 状态栏统一落点（run() 中文不暴露技术细节纪律）；baseUrl/model 提交 = trim + 即存（siyuan-url 同族 onBlur/Enter 时机）；密钥 commitAiKey 空输入 no-op（commitToken 同纪律） |
| ⑩ | keyDegraded = AiConfigPublic 附加可选键 | toAiConfigPublic 保持契约 5 字段形状零改动（ai-key.test 钉面）；降级披露 hint 替换文案「系统加密不可用，密钥仅本次会话有效。」= ADR-004 降级披露面施工轮文案（诚实两分支：降级/正常） |
| ⑪ | 足迹自检 mtime 窗口登记 | 0.0-0.3h 窗口扫描 = 施工足迹 29 件与清单一一对应（clean 间隔 0.3-0.5h）；0.5-0.6h mcp 簇（mcp-command/bin/server/tools-read/tools-write/两测试）= iter-1 既有面（本会话零 Edit/Write 记录）；1.0-1.3h 测试簇（AI 三文件 + clip-snapshot/ai-selection/capture-inbox/batch3-guards）= QA 落仓窗口——**32 例断言原文零改动之 mtime 佐证**；b3-iter-1 §3-⑬ 同口径登记（环境性 mtime 非施工触碰） |
| ⑫ | 桌面推演记录（零显形型） | b3i2-desk-sim.js（os tmpdir 不入仓）镜像实现跑三测试文件 32 例夹具：**建件前 32/32 PASS**（零捕获——镜像逻辑与夹具全相容：SSE 状态机/分类映射/计数等式/topK 钳制/五态优先级序/路由面/信号源面）；建件后定向首跑全绿互证——红相位掩盖族零显形（b2-iter-4 §9-1 纪律兑现；iter-1 85 项/iter-2 32 项同族先例） |
| ⑬ | 流式光标独立行形态 | react-markdown 块级输出（p/ul 块流）+ 光标 inline-block = 文本末尾独立行呈现——§2.3「回答末尾 accent 静态块」语义承载（「生成中」指示成立）；markdown 流内行内注入 = components text 定制面升级路径登记——零新渲染栈红线优先（C86/C87 同口径） |
| ⑭ | bodyComponents 未抽取复用 | DESIGN §2.2「bodyComponents 同组件」vs 落地「react-markdown + remarkGfm + kbSafeUrlTransform + markdown-body 类复用（.ai-answer-md 后置同特异性 font-size 覆盖——阅读链 15px 不延用 §2.2 密度档）」——ViewerEditor bodyComponents 与阅读态深度耦合（QueryBlock 拦截/折叠锚点/灯箱/wiki-links a 组件/embed 段管线），抽取 = 大面重构风险；「零新渲染栈」红线不变（同库同插件）；抽取 = 升级路径登记 |
| ⑮ | 来源行点击定位 = snippet 查询面 | openNoteAndLocate(id, query=snippet) 片段级定位（locateIntent 复用——C38/C48 同管线 planTextMatches；零命中既有链 graceful 降级正常打开——防御内建）；无 snippet（显式选中笔记面）→ selectNote 仅打开——DESIGN §2.5「无位置信息时退化为仅打开笔记，诚实退化登记」承载；点击后 AI 面板保持打开（selectNote/openNoteAndLocate 零重置组件本地开合态——C88 同款） |
| ⑯ | deriveAiPanelState 组件消费面 | 面板级分支判定 = unconfigured 引导态单点；loading/error/ready/empty 四态 = 消息流消息级渲染承载（思考态/错误行/来源区/动作行按消息终态分流）——五态语义全承载（ai-native 验收面）；推导纯函数测试契约面（8 例）与组件消费面分离零耦合 |
| ⑰ | 待批期台账历史值 | 全量首跑（裁决前）：2084 收集/2078 过/6 败——Δ=3 钉红逐枚精确归因（settings-search 分区清单+行数、settings-dialog divider——§11.1/§11.2）；待批期红态如实保留零擅自消除（反作弊门第 1/2 类纪律——iter-1 §11.3 同口径）；裁决④⑤批准后收敛 2081/3 命中目标 |
| ⑱ | 输入区 placeholder 施工轮文案 | 「提问（Enter 发送 / Shift+Enter 换行）」= 实现面机制提示文案（§2.7 定稿表未登记该槽位——诚实登记防口径漂移；机制提示与 §2.2 交互定稿一致） |
| ⑲ | aria-live="off" 显式置位 | role="log" 隐式 polite live region 与 §2.9「流式过程零播报、终态单面播报」纪律冲突——显式 aria-live="off" 承载（文本通道可见性保留；读屏主动导航读取——终态单面纪律）；组件面裁定零测试碰撞 |

## 4. 遗留预期红清单（批 3 后续迭代责任——保留不动零弱化）

- batch3-contract-guards 3 红（it2 clip 双频道线名 clip:fetch/clip:save/it3 频道总数 89——当前 87，ai 三已入集 clip 二待建/it7 clip 接线面 KbApi clipFetch/clipSave + preload——iter-4 C109 建频道转绿；it3 的 89 终态三数在册：实测基线 84 + AI 三 + clip 二）。
- 收集失败 3 套件 32 例（ai-selection 12 → iter-3 C96 建件转绿；clip-snapshot 10 → iter-4 C109；capture-inbox 10 → iter-5 收件箱面）。
- typecheck 4 TS2307（ai-selection 1/clip-snapshot 2/capture-inbox 1——iter-3..5 建件自然清除；D-6/D-2 口径）。
- iter-3..5 施工面零触实证：ai-selection/clip-snapshot/capture-inbox 三模块零建件；C96 选区卡接线面（AiAskPayload.mode='selection'/selectionText/actionType/instruction 预登记键零消费——契约面预登记非施工）；C109 clip 面零触。
- C95 视觉面 rig 走查（960px 窄窗硬边界/明暗双底/键盘全路径 Tab 序/流式光标视觉/五态文案走查/暗色 bg-alt 泡可辨——test-plan §7 缺口披露面；Phase 4 rig 三步骤 + 真实端点回环——零真实网络测试红线面）。
- C95 真实端点验证面（OpenAI 兼容端点实连/密钥无效真实 401/超时真实信号——测试面零真实网络红线；ai-client 分类映射以夹具/镜像承载，实连归 Phase 4 rig）。

## 5. P0 自检结果（实跑——六模式 × 29 文件，scan-b3i2.js 当轮落 os tmpdir 不入仓；口径 = b3-iter-1 §5 / b2-iter-2 §5 先例：raw 含注释面不剥离加严 + 扩展区 7 码位甄别 + global.css 增量尾段切片）

| 模式 | 结果 |
|---|---|
| ① emoji 主正则（1F000-1FAFF/2600-27BF/2B00-2BFF/FE00-0FE 区间 /gu）+ 扩展区 7 码位（U+2023/2191/2193/23E9/23EA/25B8/25BE） | 29 文件**零命中**（icon message-square 走 Icon 组件注册名字面——任务书 §十 P0 口径兑现；零 emoji 图标字面） |
| ② 紫粉渐变六 hex + 扩展集（c084fc/e879f9/fb7185/f0abfc/9333ea/db2777 + from-purple/to-pink/via-*） | 29 文件**零命中**（global.css 增量尾段全 var() 零色值；tokens.test 13/13 绿自证；禁紫青——uiux §3.4 特别条款零触） |
| ③ bounce 缓动（cubic-bezier 0.68 控制点 + bounce/elastic 关键字） | 3 命中甄别 = **既有 DEBOUNCE 子串误报 ×3**（constants.ts L138 SIYUAN_AUTO_PUSH_DEBOUNCE_MS + SettingsDialog L83/L129 REPORT_DEBOUNCE_MS——防抖定时器术语非缓动语义；iter-1 §5-③「SIYUAN_AUTO_PUSH_DEBOUNCE_MS/REPORT_DEBOUNCE_MS 先例族」在册既有行零新增；增量面零 animation/零 transition/零新 @keyframes 声明——流式光标 = 静态零动效 §2.3/tokens 断言⑥纪律） |
| ④ 硬编码颜色走 token | TS/TSX 24 文件零色值字面量零 rgba（HEXCAND 甄别零命中）；global.css 增量尾段零 hex/rgb（全 var() 零新 token——COLOR_TOKENS 名单零改动；光标 width 2px = 结构字面量⑥豁免口径——width 非 ③④ 扫描面 + DESIGN §2.3 明载） |
| ⑤ Lorem / Welcome to Our App / Sign up today | 29 文件**零命中**（UI 文案全按 DESIGN §2.7 定稿表字句：思考态/已停止/零来源/组头/三分类错误/引导态/会话空/披露微行/设置分区标题/四行 label+placeholder+hint——verbatim 面；实现面文案两处诚实登记 §3-⑱⑩） |
| ⑥ 块注释 glob 字面量（**/ 形态） | 29 文件**零命中** |

advisory 登记：sparkle 字面 ×1 = icon-paths-core.ts message-square 条目禁形引用注释（「禁 sparkle/魔法棒陈词形——uiux §4.10 特别条款」——P0-2 语义 = 零 sparkle 图标形态使用；本批新增形 message-square = 对话语义形非陈词形；禁形引用注释面非使用面——advisory 不纳命中）。码位甄别登记：新增注释面 U+2014（—）/U+00B7（·）/U+00A7（§）/U+2192（→）/U+2460-2465（①-⑥）/U+2026（…）/U+2265（≥）——均 P01 主区/扩展区外文案标点码位（iter-1 §5 甄别族同口径非命中面）；新增注释零字形字面量（U+ 记法惯例）。

## 6. 禁触合规声明

- **三测试文件本体（ai-sse/ai-answer/ai-view-state）：零改动**（32 例断言原文零改动——转绿全赖实现面；反作弊五禁全守：零删 import/零删测试/零弱化断言/零加 any/零 skip/零 it.only/零 tsconfig 改动——mtime 1.0-1.3h QA 落仓窗口佐证 §3-⑪）。
- **batch3-contract-guards.test.ts：零编辑**（guards 文件零触红线——AI 侧 it1/it4/it5/it6 转绿全赖接线落地；clip 侧 it2/it3/it7 红保持 iter-4 面）。
- **受控测试文件仅五处**：①batch1-contract-guards（推送频道钉 7→8——任务书 §五①）②bulk-pdf-plan（计数钉 39→40——§五②）③icon-governance（名单 29→30——§五③）④settings-search（分区清单+行数——编排者裁决受控点④）⑤settings-dialog（divider——受控点⑤）；其余全部测试文件零编辑（受保护绿面全族 /0 failed JSON 实证）。
- **iter-1 施工面零触回退**：mcp 七模块（server/bin/tools-read/tools-write/mcp-command/两测试）/SettingsDialog C94 行（changeWritePermission/mcp-write-permission 行）零触——mtime 0.5-0.6h 簇甄别登记 §3-⑪。
- **iter-3..5 面零触**：ai-selection/clip-snapshot/capture-inbox 三模块零建件；C96 选区卡/C109 clip/收件箱面零施工（AiAskPayload selection 键族 = 契约预登记零消费）。
- **store.ts：零触碰**（C-19 模块级信号源——互斥组第六成员开合态 = ViewerEditor 组件本地态 aiOpen（relatedOpen 同族）；store 联合类型零复述——ADR-003 裁定一纪律）。
- **shared/ipc.ts：零新 IPC 超 ai 三枚**（AiAsk/AiCancel/AiStream = 84→87 受控登记；PUSH_CHANNELS 硬编码集合零触碰——ipc-contract 59/59 绿自证）。
- **shared/constants.ts：零既有键触碰**（ai 三常量尾部追加段；INDEX_FILE_VERSION=1/PREFS_VERSION=3/FRONTMATTER_KEYS 九键序零改动——batch1 guards 10/10 绿自证）。
- **真实库 E:\tool\zsk\data：零触碰**（不启动应用；测试只用夹具 createTestEnv os.tmpdir 隔离）。
- **package.json / CHANGELOG.md / dist-mcp / electron-builder.yml：零触碰**（不打包不升版——version 0.18.0 保持；9 runtime 依赖零新增——SSE 自研零库）。
- **git：零操作**（全程零 git 命令——快照 = 回滚锚点）。
- **deliverables 文档：只读**（本目录快照 29 文件 + 本笔记为唯一新增产物）。
- **零真实网络测试**：ai-client fetch 面以夹具/镜像/桌面推演承载；三测试文件零 fetch 实连（ai-answer it7/it8 oracle = 真实 env 检索面非网络面）。

## 7. 提交信息草稿（Phase 4 汇总用——本迭代零 git 操作）

```
feat(shared,main,preload,renderer): 批3-iter2 C95 AI 问答面板——用户自配端点 opt-in + 主进程代理面 SSE 流式

- shared：ai-sse.ts（SSE 自解析零依赖 AiSseParser + AiErrorKind 五分类 + classifyAiError/isAiErrorRetryable）+ ai-answer.ts（formatAiCitations 计数等式/空源 EARS 逐字 + buildAiContext top-k 钳制原序）+ ai-key.ts（toAiConfigPublic hasKey 布尔面 + resolveAiKeyPatch 三态）+ types.ts AiConfig 第十二段（apiKey=传输面仅零落盘）+ ipc.ts ai 三频道（84→87；ai:stream=第 8 推送频道）+ constants ai 三常量
- main：ai-key-store.ts（safeStorage 专档 userData/ai-secret.enc + 原子写 + 损坏隔离 + 降级披露）+ ai-client.ts（ADR-004 代理面：校验闸/RAG top-k/fetch SSE 流/首字节超时/取消幂等/五分类映射/abortAll）+ config-store.ts ai 段（normalize 零键增量 + merge/write stripRawAiKey 三闸 + toPublicConfig aiKeys）+ ipc-handlers.ts（broadcastAiStream + validateAiPatch + 密钥三分支 + AiAsk/AiCancel handlers）+ index.ts 装配 + before-quit abortAll
- preload：aiAsk/aiCancel invoke + onAiStream 订阅白名单（第 8 推送频道）
- renderer：ai-view-state.ts（C-19 模块级信号源三段——deriveAiPanelState 五态/会话态/开合信号；store 零触碰）+ AiPanel.tsx（五态/静态光标/披露微行/来源区/存为笔记/IME 守护/单飞）+ ViewerEditor.tsx（互斥组第六成员——aiOpen 本地态 + 双向互斥 + Esc 序表 hitsPreview 后插位 D7 + 动作行 AI 按钮）+ App.tsx（onAiStream App 级常驻路由）+ commands.ts ai.ask（39→40）+ shortcut-table.ts aiPanel 层 + SettingsDialog.tsx（AI 问答分区四行——DESIGN §2.7 定稿 verbatim）+ settings-search.ts 四行 + global.css .ai-panel 族（全 token 零新色值零新动画）+ message-square 图标（Lucide ISC 实抓 29→30）
- 受控更新：batch1 guards 推送频道 7→8 + bulk-pdf-plan 计数 39→40 + icon-governance 名单 29→30 + 裁决④⑤ settings-search 两处/settings-dialog 一处单行级机械同步（计数随实增零弱化）
- 台账：2084 收集/2081 过/3 败（RED = guards clip 侧 it2/it3/it7 iter-4 面唯余）；typecheck 4（TS2307×4 iter-3..5 面）；收集失败 3 套件 32 例；P0 六模式增量面零真命中；桌面推演 32/32 建件前后互证
```

## 8. 受控更新登记（任务书 §五授权面 + 编排者裁决——批 3 全序受控点计数：本迭代五枚 = 全序第十三/十四/十五（①②③预授权）+ 第十六/十七（④⑤裁决））

### 8.1 受控①：batch1-contract-guards.test.ts 推送频道钉 7→8（任务书 §五.1 预授权）

- 授权链：任务书 §五.1「batch1-contract-guards 推送频道钉 7→8」预授权清单面 + DESIGN §2.3（ai:stream = 第 8 条推送频道）+ spec §5 契约清单。
- 变更内容：describe 标题追加 C95 受控更新①注记；it 标题「既有 7 枚」→「既有 8 枚（0.19.0 批 3 C95 ai:stream 受控新增…）」；断言消息追加 AiStream 枚（受控新增第 8 枚——broadcastAiStream handlers 路线 bulk:progress 先例）；toEqual 数组 'AiStream' 排序首位插入（'A'<'B' ASCII 序——sort() 口径不变）。
- 零弱化自证：断言仍精确集合等式（零下限零近似）；it(/expect( 计数零变化；遍历扫描逻辑（walk/matchAll）零触；batch1 guards 10/10 全绿实测；broadcastAiStream 的 webContents.send(IPC.AiStream) 被扫描命中（ipc-handlers.ts）——钉面实测入集。

### 8.2 受控②：bulk-pdf-plan.test.ts 动作计数钉 39→40（任务书 §五.2 预授权）

- 授权链：任务书 §五.2「bulk-pdf-plan 39→40」预授权 + DESIGN §2.7/§6.1（ai.ask 定稿表行）+ 头注纪律「若你施工致动作计数变化超 40 停线」（实测恰 40——未触发停线面）。
- 变更内容：describe 标题前置「0.19.0 批 3 C95 受控更新② 39→40——ai.ask AI 问答面板开合唯一增量（任务书 §五② 预授权）」；it 标题「= 39」→「= 40」+ 名单追加「+ C95 AI 问答面板动作」；toHaveLength(39)→(40) + 注释更新（批 3 C95 唯一动作增量 = ai.ask——DESIGN §2.7/§6.1 定稿表；C108/C85/C84/C88/C83/C82 先例同纪律——断言仍为精确计数零弱化）。
- 零弱化自证：it(/expect( 计数零变化；commands.ts `id: '` 计数实测 40（matchAll 扫描）；bulk-pdf-plan 7/7 全绿。

### 8.3 受控③：message-square 图标登记——icon-paths 29→30 + icon-governance 钉随批同步（任务书 §五.3 预授权）

- 授权链：任务书 §五.3「message-square 图标登记（icon-paths 29→30 + icon-governance 钉随批同步）」预授权 + DESIGN §2.12（新名登记建议 1 枚——「登记建议归编排者授权流程，施工面归迭代」：编排者经任务书 §五.3 授权，施工面本迭代落地）。
- 变更内容（源面两件）：icon-paths-core.ts += message-square 条目（单 path d 纯 ASCII——Lucide 官方源 raw.githubusercontent.com/lucide-icons/lucide main 分支 2026-12-24 实抓；三行来源注释：name/语义/来源集与许可 + 同名两档两用注记（动作行 md 20px + EmptyState lg 24px——history 先例）+ 禁 sparkle 引用；头注批 3 一名行 19→20）；icon-paths.ts 聚合头注 29→30 名 + core 计数 + Lucide 许可节批 3 抓取行 + 现行形披露（重设计几何与 Feather 原始形不同构——诚实纪律；许可全文零改写——attribution 红线②）。Tabler 集 message 形 404 无对应（实抓核验）——Lucide ISC 原生名取用（DESIGN §2.12 来源集双选项之一）。
- 变更内容（测试面一件——icon-governance.test.ts）：ICON_NAMES += 'message-square'（行内注释批 3 C95）+ 名单头注 30 构成 + 「常量表覆盖 29→30」it 标题 + 缺失消息 30 口径 + toBe(29)→toBe(30) + 消息措辞 + 来源行消息「不足 29→30」；动态断言（唯一性/Set 去重/kebab/ASCII/来源行 ≥ICON_NAMES.length）零编辑——名单长度动态驱动。
- 零弱化自证：it(/expect( 计数零变化；断言仍精确计数；icon-governance 20/20 全绿实测（含条目形态正则/ASCII/许可/vendoring/尺寸 token 全断言面）。

### 8.4 受控④：settings-search.test.ts 两处（编排者裁决——批 3 全序第十六受控点）

零触登记 → 行级证据 + 最小修正建议案 + 裁决申请 → **编排者 2026-12-24 批准（选项 A 最小修正体例；「可选增强不采纳」）**——全量登记 §11.1。

### 8.5 受控⑤：settings-dialog.test.ts 一处（编排者裁决——批 3 全序第十七受控点）

同构零触登记 → 裁决批准——全量登记 §11.2。

### 8.6 条件面登记（任务书 §五.4——零碰撞实证）

- **shortcuts 键位面**：C95 零新键（Esc 关闭走既有 overlay.close 注册表动作——aiPanel 层 closeTopLayer 插位承载；互斥组开合零键位）——shortcuts.test 131/131 绿自证（overlayOpen 18 项计数钉/负向钉/序表行为钉全绿；overlay.close label toContain 族「AI 问答面板」插入零碰撞）。
- **prefs viewState 面**：零 prefs（默认预期兑现——面板态 = ViewerEditor 组件本地态 aiOpen + 会话态模块信号源；零 prefs 键零落盘——guards it8 PREFS_VERSION=3 零 bump 纪律零触碰）。

## 9. 教训沉淀

1. **钉碰撞模板第二实例——分区清单/divider 计数面首覆盖 + 「可选增强不采纳」裁决口径**：iter-1 §11 教训第 6 枚模板（工具数钉/行数钉面）延伸——本迭代三枚钉碰撞首覆盖**分区名清单 toEqual 面与 divider 精确计数面**；新增裁决口径在册：施工侧建议案应把「必须收敛项」（计数随实增——钉红消除最小集）与「可选一致性项」（新造断言内容——sectionVisible('AI 问答') toContain/ids 清单追加四行）**分列**，可选项超出最小受控修正授权（新造断言 = QA 测试编写面——批 2 L110 死断言裁决原则同族）；编排者裁决「可选增强不采纳」即该口径首实例。处置链全兑现：全仓同值钉 grep 预检（iter-1 教训 1——本迭代 settings 钉面施工前逐一排查在册）→ 碰撞零触登记（行级证据+建议案分列）→ 待批期红态如实保留（2078/6 Δ 精确归因）→ 批准执行（单行级机械同步）→ 收敛序列六步。
2. **待批期台账 Δ 精确归因 = 对账自证面**：2084/2078/6 vs 目标 2084/2081/3——Δ=3 钉红逐枚可归因可复跑核验（首跑 JSON 与收敛跑 JSON 双落盘）；红态如实保留 + 裁决收敛双跑对照 = 编排者门禁最省力核验面（iter-1 §11.3 同口径延伸——多钉并发场景的 Δ 分解登记体例）。
3. **C-19 模块级信号源 + 互斥组多成员 TDZ/deps 竞态纪律**：relatedOpen 互斥 effect 需读 aiOpen 而 deps 数组渲染期求值（TDZ）→ 声明段前置 + effect 段后置拆分；AI 侧 effect deps 不含 aiOpen（单 effect 单向职责）——开合切换时刻对侧成员尚未收敛的同帧竞态由 deps 选取消除（推演四场景核验：开 AI 关相关/开相关关 AI/开 store 面板双收/同开态不可达）。后续批互斥组扩容（第七成员）可援引本体例。
4. **密钥三态单函数面 + 三闸零落盘**：resolveAiKeyPatch（undefined 零触碰/''清除/非空 save——三分支语义单点承载，ConfigSet handler 消费）+ stripRawAiKey 三闸（normalize 零摄取/merge 零复制/write 零落盘）——「apiKey=传输面仅」纪律的存储面完整闭环；toPublicConfig 携 aiKeys 第二参数（可选注入——config-store.test 零参数调用面零回归）。
5. **桌面推演 32/32 首跑命中 + 建件后首跑全绿双向互证**：镜像实现（b3i2-desk-sim.js）与三测试文件夹具全相容零捕获（零显形型）——建件后定向首跑一次全过（红相位掩盖族零）；iter-1 85 项/iter-2 32 项先例族——「建件前推演 + 建件后互证」双保险纪律在 C95 面兑现（测试契约权威面 D-1 的先导核验价值再证）。

## 10. Cognee 记录

- **recall（动工前检索）**：dataset=project-LocalKnowledgeBase，top_k=5 → **命中 5 条**（批 3 相关设计定稿面/先例族记忆——直接消费指导施工面与钉面排查；动工前检索纪律兑现）。
- **remember（任务后沉淀）**：dataset=project-LocalKnowledgeBase → **data_id=cefcef78-5557-4fe7-8240-954eedaa6c24**（pipeline_run 001e9dde-5147-4fdc-a75d-6386c0c6800c PipelineRunCompleted；cognify b60d46b7-6b6e-4cd7-8304-4f79c2642c9e PipelineRunCompleted——建索引完成）。内容按模板六要素：日期/任务类型/涉及项目/关键结论（施工面 29 文件全景 + 台账终态 2084/2081/3 + 受控五处）/踩坑三枚（现象→根因→方案：settings 钉碰撞待批处置/互斥 deps TDZ 竞态/流式光标行内注入矛盾）/可复用经验四枚（钉碰撞模板第二实例 + Δ 精确归因/密钥三态三闸/桌面推演互证）/相关命令。

## 11. 裁决登记——停线事项三钉（settings-search 两枚 + settings-dialog 一枚；零触 + 行级证据 + 最小修正建议案 + 授权申请 → **编排者批准受控点④⑤执行收敛**）与零停线核验

### 11.1 停线事项一：settings-search.test.ts 两钉（分区名清单 L64-66 + 行数 L69-70——批 3 全序受控点④，已裁决收敛）

- **行级证据**：L64 it 标题「分区名清单钉死（九分区——…『备份』= 0.17.0 批次 1 C91 新增分区，DESIGN §2.8 随批同步）」+ L66 toEqual 九分区清单 + L69 it 标题「行数 = 28（…iter-1 C94 MCP 服务分区 mcp-write-permission 1 行，DESIGN §2.8/§1.2 随批同步）」+ L70 toHaveLength(28)——实测失败消息（修前 JSON 逐字）：「expected [ '知识库与媒体', '外观', '阅读', '通用', …(6) ] to deeply equal [ …(5) ]」（L66）与「expected [ { id: 'kb-root', …(2) }, …(31) ] to have a length of 28 but got 32」（L70）。
- **上游契约依据**：DESIGN §2.7 定稿表「SETTINGS_ROWS 登记 | ai-enabled/启用 AI 问答、ai-base-url/端点地址、ai-model/模型名称、ai-api-key/API 密钥——section『AI 问答』四行 | settings-search.ts 元数据表」（设计强制面——任务书 §三.9 施工面）+ 任务书 §五.4 条件面预登记「设置 ai 段行→SETTINGS_ROWS/分区清单钉随批同步」+ 钉消息自证条款两枚（「C91 新增分区，DESIGN §2.8 随批同步」/「iter-1 C94 …随批同步」）+ iter-1 先例同构（C94 加行 27→28 随批同步在册 = 编排者受控④历史面）。
- **授权面核验**：任务书 §五「受控更新预授权清单（仅此）」①②③不含本文件；§五.4 = 条件面登记待批；§十一停线协议「钉碰撞→停线上报编排者（行级证据+最小修正建议案），禁单方面弱化/扩范围/静默绕过」→ 零触执行 + 本登记 + 裁决申请。
- **最小修正建议案（分列体例——教训 1 固化）**：必须收敛项 = L70 toHaveLength(28)→(32) + L69 标题「行数 = 32」+ C95 增量口径；L66 toEqual 清单 'MCP 服务' 后插 'AI 问答'（以实现实际首现序为准）+ L64 标题「九分区」→「十分区」+C95 注记。可选一致性项（不采纳——新造断言内容属 QA 测试编写面）：无（本文件建议案即最小集）。
- **影响面**：批准执行后 settings-search 11/11 全绿——与 §11.2 合计收敛 2081/3 命中目标。
- **裁决收敛（编排者 2026-12-24）**：建议案获批 = **受控点④（批 3 全序第十六受控点）**；编排者行级亲验完成（L64-70 亲读 + iter-1 修后原文在册比对 + 钉消息自证条款坐实——裁决文五依据在册：任务书 §五.4 预登记/iter-1 先例同构/钉消息自证/DESIGN §2.7 强制行/零弱化）。
- **批准 diff 执行（修前基证 sha256=49C5E3DA100C7D02…，78 行——iter-1 快照镜像同源钉死）**：L64-66 分区清单 it（标题「十分区」+ C95 注记 + toEqual 十分区 'AI 问答' 插 'MCP 服务' 后——**实现实际首现序对齐核验：ai 四行落 mcp-status 与 storage-usage 之间 → 分区首现序 = MCP 服务→AI 问答→存储体检，与登记建议一致零披露偏差**）；L69-70 行数 it（标题「行数 = 32」+「+ C95 AI 问答分区 4 行，DESIGN §2.8/§1.2/§2.7 随批同步」+ toHaveLength(32)）。
- **零弱化自验（修前/修后完整性对照实测——b3i2-verify45.js 当轮落 os tmpdir）**：行数 78 零增量（同位替换）；it( 计数 11 零变化；expect( 计数 21 零变化；旧片段零残留（toHaveLength(28)/九分区/「行数 = 28」全文子串检索 false）；新片段逐字在位（toHaveLength(32)/行数 = 32/十分区/清单序 MCP 服务→AI 问答→存储体检）；动态面零触（L59-61 id 唯一循环/L73-77 label 非空循环/L44-46 零命中空集/L48-55 注入行表——11/11 全绿自证）；断言语义零变更（精确计数守护不变）；P0 复扫 CLEAN（§11.5-5）。
- **修后 sha256=7E4180839D7EE65D…**（快照镜像同源钉死，§11.5-4）。

### 11.2 停线事项二：settings-dialog.test.ts divider 计数钉（L87-88——批 3 全序受控点⑤，已裁决收敛）

- **行级证据**：L83 it 标题「分区可见性成对隐藏：divider 与 sidebar-title 包于 sectionVisible（D8③ 规则）」+ L87 divider 正则计数 + L88 toHaveLength(7)「六处分隔线 + C91 备份分区一处（DESIGN §2.1/§2.8 随批同步——精确计数守护语义不变）」——实测失败消息（修前 JSON 逐字）：「expected [ …(8) ] to have a length of 7 but got 8」（L88）。
- **上游契约依据**：DESIGN §2.7 定稿「设置分区标题 | AI 问答（可选 · 你配置的端点） | sidebar-title + settings-divider（分区位置 = MCP 服务之后）」——AI 分区 settings-divider 一处 = 设计强制面（任务书 §三.9）；钉消息自证条款（「C91 备份分区一处…随批同步——精确计数守护语义不变」——分区扩容随批惯例在册）；iter-1 先例同构。
- **授权面核验 + 建议案分列**：同 §11.1（§五.4 条件面 + §十一）→ 零触 + 登记。必须收敛项 = L88 toHaveLength(7)→(8) + 注释「+ C95 AI 问答分区一处，随批同步」措辞。可选一致性项（**编排者裁决不采纳**——新造断言内容属 QA 测试编写面，超出最小受控修正授权，批 2 L110 死断言裁决原则同族）：L84-86 追加 sectionVisible('AI 问答') toContain + L49-55 ids 清单追加四 ai id（该钉为逐项 toContain 宽容形——不加亦绿自证；施工侧自注正确）。
- **裁决收敛（编排者 2026-12-24）**：建议案获批 = **受控点⑤（批 3 全序第十七受控点）**；行级亲验完成（L83-89 编排者亲读——divider 钉消息「随批同步」条款 + L86 C91 先例注记在位坐实）。
- **批准 diff 执行（修前基证未镜像——iter-1 快照不含本文件；单行替换自证面）**：L88 toHaveLength(7)→(8) + 注释「六处分隔线 + C91 备份分区一处 + C95 AI 问答分区一处，随批同步（DESIGN §2.1/§2.8/§2.7——精确计数守护语义不变）」。
- **零弱化自验（b3i2-verify45.js 当轮实测）**：行数 91 零增量；it( 计数 10 零变化；expect( 计数 26 零变化；旧片段零残留（toHaveLength(7); /旧注释措辞全文子串检索 false）；新片段逐字在位（toHaveLength(8)/C95 AI 问答分区一处，随批同步）；宽容族零触（L84-86 sectionVisible 三行原样/L49-55 27 id 清单循环原样——client-example 尾位检索 true 自证）；红线遵守（单行级 + 标题/注释措辞，其余零触）；P0 复扫 CLEAN（§11.5-5）。
- **修后 sha256=91C555EE73504C94…**（快照镜像同源钉死，§11.5-4）。

### 11.3 台账影响与收敛路径（已收敛归零）

- 目标态 2084/2081/3 vs 修前实测 2084/2078/6：Δ = 三钉红（settings-search 2 + settings-dialog 1——各单行级）——待批期红态如实保留（反作弊门第 1/2 类纪律正确执行——iter-1 §11.3 同纪律）；**裁决④⑤执行后收敛归零：修后全量实测 2084/2081/3 命中（RED = guards clip 侧 it2/it3/it7 唯余；§11.5-2）**。
- 回滚锚点：本快照 29/29 文件（受控④⑤两文件镜像在册——修后 sha16 双登记 §11.1/§11.2 + 修前基证 settings-search = iter-1 镜像 49C5E3DA100C7D02 同源可溯）。

### 11.4 零停线核验（停线协议五类逐项——任务书 §十一）

- **设计矛盾**——收敛不升级（§3 十九项施工轮裁定登记：测试契约权威面 D-1/任务书优先/DESIGN 文案权威逐枚依据在册；零单方面弱化零扩范围）。
- **台账冲突**——三钉碰撞按停线协议执行（§11.1/§11.2：零触 + 行级证据 + 分列建议案 + 裁决申请；非静默绕过非单方面扩范围）；台账目标态与实测逐项对账 §0 全 ✓。
- **测试自身矛盾**——零（32/32 全绿实证；guards AI 侧四枚转绿实证；红相位掩盖族未出现——桌面推演 32/32 建件前互证 + 建件后定向首跑全绿双保险）。
- **隔离边界疑问**——零（ADR-004 主进程代理面自证：fetch 唯 main ai-client；渲染层永不见真实密钥——hasKey 布尔面 + safeStorage 专档 + stripRawAiKey 三闸零 config.json 落盘 + toAiConfigPublic apiKey:'' 恒零；EARS「应用唯一的主动对外通道」披露三层承载）。
- **范围不明**——零（iter-2 施工面十项 verbatim 边界；C96/C109/收件箱面零触；rig/e2e 归 Phase 4 明确不涉）。
- 登记口径：本节为「32 例+guards AI 侧零停线 + 三钉碰撞停线登记 → 裁决④⑤收敛」混合形态——核验动作与证据在案；批 3 全序受控点计数核定 = 本迭代五枚（编排者 2026-12-24：全序第十三/十四/十五预授权 + 第十六/十七裁决批准）。

### 11.5 修后收敛序列执行记录（裁决文六步——逐步实跑）

1. **定向复跑两文件 → 21/21 全绿**（settings-search 11/11 + settings-dialog 10/10）。停线条款核验：修后同文件零新失败、零下游被掩盖断言解封面（红相位掩盖族未出现）。
2. **全量 JSON 覆写**（同路径 C:\Users\87110\AppData\Local\Temp\expert-team20-gate\vitest-b3i2.json）→ **116 文件 / 2084 收集 / 2081 过 / 3 败**（目标命中）；RED 区 = guards clip 侧 3 一位未动（JSON 逐例核验）；收集失败 3 套件 32 例；AI 三文件 32/32 入集全绿；受保护绿面全绿（§2 逐套件名单——全族 /0 failed）。
3. **typecheck 复跑 → 4 不变**（TS2307×4 同分布——ai-selection 1/clip-snapshot 2/capture-inbox 1；施工面+受控面零类型错误）。
4. **快照镜像**：b3-iter-2/ 全 29 文件（含受控④⑤两钉文件——受控登记 §8.4/§8.5）；源==快照自验 **29/29 MATCH**（node crypto 双读互证）。
5. **P0 复扫**（29 文件六模式 raw 口径——scan-b3i2.js os tmpdir）：增量面**全 CLEAN 零真命中**（3 命中甄别 = 既有 DEBOUNCE 子串误报 ×3——iter-1 §5-③ 先例族既有行；sparkle ×1 = 禁形引用注释 advisory §5）。
6. **笔记更新**：本文件十二节完整（§0 对账 21 行全 ✓ + §1 清单 29 文件 + §2 实测计数 + §3 偏差十九项 + §4 遗留红 + §5 P0 + §6 禁触 + §7 提交草稿 + §8 受控五枚 + §9 教训五枚 + §10 Cognee data_id + §11 裁决登记）。

### 11.6 修后台账终态（iter-2 完工判据全命中）

| 项 | 任务书/裁决目标 | 实测 | 对账 |
|---|---|---|---|
| vitest | 2084 收集/2081 过/3 败 | 116 文件/2084/2081/3 | ✓ |
| #2 ai-sse | 12 例全绿 | 12/12 | ✓ |
| #3 ai-answer | 12 例全绿 | 12/12 | ✓ |
| #4 ai-view-state | 8 例全绿 | 8/8 | ✓ |
| guards AI 侧 | it1/it4/it5/it6 转绿；clip 侧 3 保持红 | 6 passed + 3 failed（clip 侧唯余） | ✓ |
| RED 区 | clip 侧 3 唯余 | it2/it3/it7 一位未动 | ✓ |
| 收集失败 | 3 套件 32 例 | ai-selection 12/clip-snapshot 10/capture-inbox 10 | ✓ |
| typecheck | 4 不变 | 4（TS2307×4 同分布） | ✓ |
| IPC | 84→87 | 87 键（ai 三枚受控登记） | ✓ |
| 受控点 | ①②③预授权 + ④⑤裁决——单行级、其余零触 | 行数零增量（78/91）；it/expect 计数不变；旧片段零残留 | ✓ |
| 快照 | 全改动镜像 + 源==自验 | 29/29 MATCH + §0-§11 十二节完整 | ✓ |