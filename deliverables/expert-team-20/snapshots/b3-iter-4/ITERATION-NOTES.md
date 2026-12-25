# b3-iter-4 迭代笔记（批 3 施工序④位——C109 网页剪藏快照）

- 日期：2026-12-24 ｜ 施工序：①C94→②C95→③C96→③g→**④C109 本轮**→⑤C102
- 任务性质：特性施工——IPC 87→89（clip 两 invoke 零推送）+ 新模块五件 + 受控点第十九/二十枚 + 全量 failed 归零（批 3 全绿点前夜形态）
- 权威源实读：system-design §4 全节（L305-363）+ §7.1 clip 登记行 + §7.3 C109 复用面 + §7.5 存储面行 + §6.5 动作表（L454-458）；DESIGN.md 提示词 4（L689-691 定稿面）+ §11 序表登记；测试契约 = clip-snapshot.test.ts 175 行/10 例全文实读（建件前）+ batch3-contract-guards it2/it3/it7 钉原文（转绿面零编辑）
- 碰撞预检（建件前全实读）：shortcuts.test App.tsx 十一处 readFile 钉面 / video-task-indicator overlayOpen 正则 + PHASE_TEXT 钉 / template-slash commands+shortcut-table 钉 / batch1-contract-guards webContents.send 集合钉 + 动作 ≤2 钉 / calendar-view+database-view commands 钉 / icon-governance 动态全 renderer 扫描 / tokens.test 分区钉——全部零碰撞（§2/§4）

## §0 台账对账（起终——全量 failed 归零命中）

| 项 | 起点（编排者 iter-3g 门禁在册） | 终态（本轮实跑） | 对账 |
|---|---|---|---|
| vitest 总量 | 116 文件 / 2096 收集 / 2093 过 / 3 败 | **116 文件 / 2106 收集 / 2106 过 / 0 败**（vitest-b3i4.json numTotalTests/numPassedTests/numFailedTests 实测；文件数 = 逐文件清单计数 116 零增减——零新测试文件） | ✓ 2096+10 collect0 消解；2093+10+3=2106 |
| RED 区 | guards clip 侧 it2/it3/it7 唯余 | 三钉转绿（JSON 逐例 passed——§2）；全量 numFailedTests=0 | ✓ |
| collect0 | clip-snapshot / capture-inbox 两套件 | clip-snapshot 消解（10 例全收集全过）；capture-inbox 10 例仍 collect0（status=failed assertions=0 形态——归 iter-5 C102，如实保留） | ✓ |
| typecheck | 3 = TS2307×3（clip-snapshot L62/L64 + capture-inbox L59） | **1** = capture-inbox TS2307 唯余（归 iter-5）；施工面 17 文件零类型错误零 TS6133/TS7006 | ✓ 3→1 |
| 受保护基线 | siyuan 192 / note-service 30 / ipc-contract 59 零编辑零触碰 | 全绿零弱化（siyuan 族 23+43+48+67+11=192 / note-service 30 / ipc-contract 59——两新频道经 Object.entries 循环通用断言自动入网，编排者预裁决坐实） | ✓ |
| 定向五族 | —（本轮新增实测面） | 224/224 全绿（vitest-b3i4-targeted.json：clip-snapshot 10 / guards 9 / shortcuts 131 / bulk-pdf-plan 7 / bulk-pdf-export 8 / ipc-contract 59） | ✓ |

**批 3 全绿点前夜形态宣告**：全量 failed=0 达成；唯余 capture-inbox collect0（iter-5 C102 建件即消解——ledger 2116 形态预登记）。

## §1 施工面落实（恰 17 文件——新建 5 + 变更 12；stray 零：施工窗 21:32:54-21:35:24 UTC 内 src 变更 = 本清单，窗外最近 mtime 21:20:45 属 iter-3g/QA 窗）

| 文件 | 行数（前→后 Δ） | sha16 | 改动点行号 | 口径裁定 |
|---|---|---|---|---|
| src/shared/clip-snapshot.ts（新） | 0→238（+238） | 57442194A4970E6B | 全文：ClipSnapshot 七键 L37 / buildClipNote L68 / ClipBlock 九族 L109 / FENCE_RE 副本 L124 / codeFence L128 / serializeBlock L138 / serializeClipBlocks L204 / scanRemoteImageUrls L217 / rewriteRemoteImages L233 | 落位裁定 = QA 编写面权威（测试 TS2307×2 钉面）；crypto.randomUUID 全局形态（selection-ai:292 同口径——shared 零 node: import 先例纪律 + 渲染层运行时可达模块零 Node 专属依赖） |
| src/main/clip-service.ts（新） | 0→242（+242） | A68EC3FAEF79B5D4 | 全文：validateClipUrl L57 / readCappedBody L73 / fetchClipSnapshot L99 / downloadClipImage L155 / saveClipNote L177 | 坑 #12 新逻辑外提（ipc-handlers 仅注册行）；CoreServiceBundle type-only import 零运行时环；媒体面选型 = main 直调 media-service（§6-D2） |
| src/renderer/lib/clip-dialog.ts（新） | 0→105（+105） | E3257DC3028166D2 | 全文：ClipDialogState L23（open/busy/prefillUrl 状态直持）/ useClipDialogState L64 / isClipDialogOpen L70 / openClipDialog L76 / closeClipDialog L83 / setClipBusy L90 / tryCloseClipDialog L101 | C-19 模块级信号源裁定承接（aiReplaceConfirm 同族——selection-ai §③ 模式）；store.ts 零触碰红线延续 |
| src/renderer/lib/clip-extract.ts（新） | 0→197（+197） | 4F0495524867DF9E | 全文：NOISE_SELECTOR L29 / ROOT_SELECTORS L32 / SKIP_TAGS L35 / resolveUrl L43 / resolveImageSrc L55 / inlineMarkdown L63 / walkContainer L94 / parseTable L153 / extractBlocksFromHtml L184 | DOM 遍历层落位 = 渲染层侧（设计 §4.4 模块名保落）；DOMParser Chromium 内置零依赖；rig/人工走查面（vitest node 无 DOMParser——缺口登记 §6-D11） |
| src/renderer/components/ClipDialog.tsx（新） | 0→323（+323） | 789BF08C6347605C | 全文：previewComponents 零网络占位 L54 / doFetch L88 / doSave L138 / doSaveLink L171 / 早退 L194 / 五区 JSX L196-323（modal-title L204 / modal-actions L308） | DESIGN 提示词 4 定稿面逐字（五区结构/文案/视觉序）；早退置全部 hooks 后（§5-2 教训） |
| src/shared/ipc.ts | 953→1019（+66） | 81CCB2B586583483 | L260-272 IPC ClipFetch/ClipSave（87→89）/ L754-802 三类型面 / L1002-1012 KbApi clipFetch/clipSave | §4.3 表 verbatim；零推送频道（clip:progress 批 3+ 议题头注登记） |
| src/preload/index.ts | 195→200（+5） | 5A0DF72EC26254B5 | L117-121 clipFetch/clipSave 白名单转发 | it7 钉面（/clipFetch[\s\S]{0,120}IPC\.ClipFetch/ 命中）；ipc-contract L76-78 import 白名单零触碰（零新 import——上下文类型化） |
| src/main/ipc-handlers.ts | 1251→1270（+19） | 6C633C87D91DC430 | L33-34 类型 import / L96-99 clip-service import / L1250-1262 clip 域两 handle 注册 | 注册行 + 头注；webContents.send 零触达（batch1-guards 8 枚集合钉零扰动 10/10 绿自证） |
| src/main/link-fetcher.ts | 156→159（+3） | E4ADC5384DEE480C | L45-47 extractTitle / L54-57 extractFavicon / L71-74 decodeBody——export 关键字提升 ×3 | 词族复用零行为变化（私有词族 decodeEntities/squash/extractMeta 不提升——消费面收束）；link-service.test 10/10 绿自证（mock fetcher 注入面零触达） |
| src/renderer/api/kb.ts | 561→577（+16） | F07758D59B4BC2AF | L15-18 类型 import 三名 / L535-548 clipFetch/clipSave 拆信封包装 | unwrap 族同构；渲染层零出网面（下载仅保存动作——§4.2 边界） |
| src/renderer/App.tsx | 416→430（+14） | 847D1E833B6005AB | L29-30 信号源 import / L55 ClipDialog import / L170-173 clipDialog 态 / L237-241 overlayOpen 第 20 项 / L423-427 挂载 | 受控点十九①；video-task-indicator overlayOpen 正则钉零扰动（11/11 绿自证）；PHASE_TEXT/onVideoProgress 钉面零触达 |
| src/renderer/lib/shortcut-table.ts | 410→432（+22） | 2AA04AA314EDBAE2 | L57-65 头注 C109 行 / L71 import / L84-89 序表注释 / L169-179 closeTopLayer 插位块（importDialog 后 lightbox 前）/ L358 label「网页剪藏」 | 受控点十九②；template-slash slashMenu/tagColorPicker 邻接钉零扰动（14/14 绿自证）；label 增量 = C96 先例同族（§6-D9） |
| src/renderer/lib/commands.ts | 624→640（+16） | 8E6C912BA84C2A02 | L27 头注批 3 增量行 / L41 import / L122-135 clip.open 动作（resource.save 后外部数据入库族邻位） | §6.5 动作表 verbatim（id/label/keywords 七枚/group 动作/when 恒可见缺省）；template-slash「批 2 增量」钉 + calendar/database 钉零扰动 |
| src/renderer/components/LinkCollector.tsx | 142→156（+14） | EBC1C1D4E80143DE | L9-11 import / L28-33 handoffToClip / L139-152 modal-actions 三枚重排 | DESIGN 视觉序定稿 [取消][剪藏为笔记][保存 btn-primary 右置]（§6-D8）；移交语义 = 关收藏框 + 开剪藏框 URL 预填不自动抓取 |
| src/renderer/styles/global.css | 4904→4933（+29） | EF8C519581D7828A | L4905-4933 尾部追加 .clip-preview/.clip-meta-line/.clip-error-row | 零新 token（颜色/间距/字号一律 var）；40vh = selection-ai-body 同配方结构值⑥豁免（§6-D13）；tokens 13/13 绿自证 |
| src/renderer/lib/__tests__/shortcuts.test.ts | 2014→2014（±0） | 8B4B5007785981F3 | L1128 it 标题 + L1145 toBe——受控点十九③④ | 最小 diff 字节级自证见 §4 |
| src/renderer/lib/__tests__/bulk-pdf-plan.test.ts | 59→59（±0） | F5D67FD574BCA795 | L53 describe 标题 + L54 it 标题 + L57 toHaveLength——受控点二十 | 最小 diff 字节级自证见 §4 |

根守卫零触达：package.json/package-lock/tsconfig 三件/DECISION-LOG/spec/ADR/设计文档全零触碰（施工窗 mtime 证据 + 本轮零写操作如实声明）。

## §2 转绿面核验（定向 JSON = Temp\expert-team20-gate\vitest-b3i4-targeted.json——224/224/0 实测）

**clip-snapshot 10 例逐例（红→绿全数——契约 = 测试原文零编辑）**：
1. it1 快照夹具七键模型面 passed ｜ 2. it2 正常构造 type=note+meta.url+title+body 字节级 passed ｜ 3. it3 Note 模型合规 UUID+now 注入+空草稿 passed ｜ 4. it4 重复剪藏独立草稿两 id 互异 passed ｜ 5. it5 渲染输入契约字节级透传 passed ｜ 6. it6 降级 C02 元数据行为 link 型 passed ｜ 7. it7 降级零抛错 passed ｜ 8. it8 url trim 空抛原生 Error passed ｜ 9. it9 title 空 fallback 非空 passed ｜ 10. it10 fetchedAt ISO 形态判别 passed

**guards 三钉（it2/it3/it7 红→绿；原文零编辑）**：it2 clip 双频道线名 clip:fetch/clip:save passed ｜ it3 频道总数 89 passed ｜ it7 KbApi clipFetch/clipSave + preload 白名单 passed；绿守护 it8（PREFS_VERSION=3 + FRONTMATTER_KEYS 九键序零漂移——剪藏笔记既有键序纪律自证）/it9（五频道命名规范）持续绿；it1/it4/it5/it6（ai 面）零回归。

**定向五族**：shortcuts 131/131（含受控点十九 it 转绿）｜ bulk-pdf-plan 7/7（含受控点二十 it 转绿）｜ bulk-pdf-export 8/8（族面零回归）｜ ipc-contract 59/59（零编辑——两新频道通用断言自动入网 + 域级显式断言零碰撞）｜ guards 9/9。

**全量**：vitest-b3i4.json = 2106/2106/0（§0 表）；typecheck 自跑 = 1 错（capture-inbox TS2307 L59,67——归 iter-5）。

## §3 桌面推演记录（建件前必做——批 3 先例族：iter-3 12/12、iter-3g 44/44）

- 脚本：C:\Users\87110\AppData\Local\Temp\expert-team20-gate\b3i4-desksim.js（独立镜像不入仓；b3i3g-desksim.js 同族）
- 首轮 113 过/9 捕 → 收敛后 **122/122 全过零残留捕获**（9 枚捕获全为镜像脚本自身口径笔误，非实现分歧：①tilde run 误计反引号围栏选长——收敛「仅反引号 run 计入」②表格分隔线列数向量笔误 ×2——收敛「分隔线跟随 header 列数」③URL 非根路径尾斜杠臆断——收敛「new URL 仅根路径补尾斜杠」④mock create 未透传 favicon⑤B 组 2.jpg/2.png 笔误⑥剩余计数口径统一为返回 body 扫描同源）
- 覆盖面：①序列化 45 例（heading 6 含 level 钳制/空白折叠、paragraph 2、list 4 含空项剔除、link 3 含空锚 href 兜底、image 3 含本地路径透传、code 9 含围栏闭合防御 5 例——反引号 run/5 连/tilde/4 空格缩进/CRLF、blockquote 3、table 5 含升 header/转义/空行剔除、html 兜底 2、组合 6 含测试夹具同构形状实证）②URL 校验 21 例（合法 3+IDN 1+私网不拦截 4+危险协议阻断 6+无效形态 6+protocol 判别 1）③scan/rewrite 7 例（去重保序/data:相对路径排除/非图片语法零命中/仅图片语法替换不误伤链接/alt 保留）④buildClipNote 镜像 21 例（测试契约 10 例语义预演全数——七键集/正常/降级/UUID/时钟/fallback/拒绝面）⑤写序编排 11 组 A-K（零图 create-only/全成功时序/单图失败降级/全失败零 update/预标记跳过/degraded 全面形态/favicon 携带/CONFLICT 透传/非法 URL 零落盘/基准 fresh 核验/best-effort 重读兜底）
- 口径收敛（施工前锁定）：FENCE_RE 副本选长口径/表格列数口径/披露首行文案/剩余计数双端同源——实现一次转绿零返工（「预验闭合」形态 iter-5 同族）

## §4 受控登记（两枚——预裁决最小 diff 直接执行 + 字节级自证；其余测试面零触碰）

**受控点第十九枚（shortcuts 四处——C-19 裁定在册 + 钉碰撞模板第四实例）**：
- ①App.tsx overlayOpen 表达式 + clipDialog（L237-241：isAiReplaceConfirmOpen() 后增 || + 注释 3 行 + isClipDialogOpen(),——成员 19→20、|| 计数 18→19、count=20；注释零 || 字符——block 切片计数口径守护）
- ②shortcut-table.ts Esc 序表 importDialog 之后插位（模态组末新插位——头注 L57-65 + 序表注释 L84-89 + closeTopLayer L169-179 插位块 + import L71 + overlay.close label L358「网页剪藏」增枚）
- ③shortcuts.test.ts L1128 it 标题「19 项」→「20 项」+ C109 注（C73/C96 史保留：「批次 5 T10 C73…17→18 + 批 3 iter-3 C96…18→19 + 批 3 iter-4 C109 clipDialog 受控同步 19→20」）
- ④L1145 toBe(19)→toBe(20) + 注释同步（原注「clipDialog 归 iter-4」= 钉消息自带随批同步条款自证 = 裁定依据，新注明记）
- 字节级自证：sha16 6EC2FE1B09B0B2A9 → 8B4B5007785981F3；行数 2014→2014 **零增量**；it 计数 131→131 **零漂移**；expect 计数 460→460 **零漂移**；旧值 toBe(19)/「布尔名单 19 项」node includes 扫描**零残留**；新值 toBe(20)/「布尔名单 20 项」在位自证。成员断言（renameConfirm/mergeConfirm）/负向钉（tagColorPickerTag/hitsOpen/captureOverlayOpen 三条 not.toContain）/其余 130 例零触——131/131 绿全量自证。

**受控点第二十枚（bulk-pdf-plan 三处——第三触发族体例 iter-5 §9-4 直接援引）**：
- ①L53 describe 标题前插条目（「0.19.0 批 3 iter-4 C109 受控更新③ 40→41——clip.open 网页剪藏快照唯一增量（任务书 §5 预登记 + system-design §6.5 动作表定稿）」前插，C95②/C108/C85/C84/C88/C83/C82 史全保留）
- ②L54 it 标题「计数 = 40」→「= 41」+ C109 网页剪藏快照动作枚入列 + 受控更新登记③
- ③L57 toHaveLength(40)→toHaveLength(41) + 行注释同步（40→41 受控更新③——DESIGN 提示词 4/system-design §6.5 定稿表；先例链补 C95）
- 字节级自证：sha16 E81BFEFA9DCA492D → F5D67FD574BCA795；行数 59→59 **零增量**；it 7→7 **零漂移**；expect 10→10 **零漂移**；旧值 toHaveLength(40)/「计数 = 40」**零残留**；配套 commands.ts 头注增量行 L27（批 2 体例 :23-25 先例）+ contract-guards 限额断言面联动复核（batch1-guards L148 钉 = note.attributes/note.related includes 判定——零计数形态零扰动 10/10 绿自证）。

**反作弊五禁零触**：零删测试 import/零删测试/零弱化断言/零 any/零 tsconfig 弱化/零 skip——全量 2106 过自证；测试体编辑仅上述两受控点七处（③④+①②③），其余 114 测试文件零触碰（stray 窗分类自证 §1）。

## §5 教训面

1. **cmd.exe 破坏内联脚本（iter-3g §5-1 同族重演）**：node -e 复合正则/引号嵌套管道链 SyntaxError ×1 实录（受控点自证脚本内联化失败）→ 落盘 .js 脚本再执行固定手法（本轮 b3i4-controlled-stats/b3i4-filestats/b3i4-markers/b3i4-snapshot/b3i4-parse-targeted 五件全落盘）——该教训已成批 3 例行纪律，建议 test-plan 体例升格为常驻条款。
2. **React hooks 顺序违例（建件期自查捕获）**：ClipDialog 初稿早退 `if (!clip.open) return null` 置于 useState 后但 useCallback 组前——关框重渲染时 hook 数漂移风险（「Rendered fewer hooks than expected」）；AiReplaceConfirmDialog 先例早退合法系因其后零 hooks（纯函数编排）——组件形态差异须个案审视非模板照搬。修正 = 早退移至全部 hooks 后（L192-193）+ 注释登记。
3. **镜像推演捕获三类口径漂移**（§3 九枚捕获收敛）：围栏选长/表格列数/URL 尾斜杠——「先镜像后施工」纪律在纯函数面持续有效（坑 #10 生成式代码沉默逻辑错误防线）；捕获全数在镜像层归零，施工实现零返工。
4. **vitest JSON reporter 无 numTotalSuites 字段**（undefined 实测）——套件计数须逐文件清单累加口径（本轮 116 = 逐文件计数；b3i4-parse-targeted.js 承载）。

## §6 披露项（诚实登记）

- **D1 模块落位裁定**：设计 §4.4 言 renderer/lib/clip-extract.ts vs 测试契约钉 shared/clip-snapshot.ts（TS2307×2 实测）——偏差裁定 = QA 编写面权威（测试体零编辑红线）：shared/clip-snapshot.ts 承载 ClipSnapshot+buildClipNote+ClipBlock 类型+序列化层+scan/rewrite（node 可单测纯函数面）；DOM 遍历层落 renderer/lib/clip-extract.ts（设计模块名保落——两层分离 §4.4 语义零变化）。
- **D2 媒体面选型择一**（§7.3 登记）：main 内编排直调 media-service.saveImage（非 media:saveImage 频道往返）——理由：网络下载与落盘同进程（FETCH_MAX_BYTES/timeout/AbortSignal 纪律单点）、渲染层零出网面（§4.2 边界强化）、零 IPC 大载荷往返（图片 bytes 不经结构化克隆）。
- **D3 图标词族**：零新字形（icon-governance 名单钉零碰撞——停线事项零触发）；alert-triangle 既有复用（Icon sm 档 aria-hidden 默认装饰语义——DESIGN 降级卡前缀 verbatim）；占位呈现复用 .img-fallback 既有类（.markdown-body 作用域）。
- **D4 写序披露**：来源披露首行文案「> 来源：{sourceUrl} · 剪藏时间：{fetchedAt}」施工轮定稿（设计未钉字面——link-service body 词族同构）；fetchedAt = 保存编排时刻（payload 零 fetchedAt 键 §4.3 verbatim——抓取时刻不携带，语义差诚实登记）；空 bodyMarkdown = 降级推断面（payload 零 degraded 键——契约内唯一诚实判别，「正文提取失败」通用原因文案）；degradedImages v1 渲染层零产出（契约完整性预留——预标记图跳过本地化保留远程计入披露计数）。
- **D5 状态栏计数披露收敛**：「N 张图片未能本地化，已保留原始链接」N = 渲染层扫描返回 note.body 剩余远程图（scanRemoteImageUrls 双端同源 shared 纯函数）——IpcResult<Note> 信封锁定零扩展 + 零新推送频道（clip:progress 批 3+ 议题在册）约束下的最诚实承载；main 侧 body 不加披露行（body 纯净面 = 披露首行 + 提取原文 + 本地化重写）。
- **D6 best-effort 重读实现口径**：update 成功 → readWithMtime 重读（fresh.note 为返回真值；失败零阻断 update 响应兜底）——§4.5「写成功后 best-effort 重读基准纪律」字面承载。
- **D7 零图零 update**：本地化映射空 → skip update 直返 created（零 pointless write 零历史快照噪音——C05 语义诚实；失败/预标记图保留远程由 D5 计数披露承载）。
- **D8 LinkCollector 视觉序重排**：既有 DOM [保存 primary][取消] → [取消][剪藏为笔记][保存 btn-primary 右置]（DESIGN 提示词 4 定稿视觉序 verbatim——确认框族「取消左置 primary 右置」惯例对齐 AiReplaceConfirmDialog 同构）；既有保存行为零变化。
- **D9 overlay.close label 增枚**：「网页剪藏」入括号枚举（C96「选区 AI 菜单/替换选区确认」同先例——label 枚举面诚实；既有全部 toContain 钉零碰撞 131/131 绿自证）。
- **D10 提取口径边界（常见文章结构集诚实登记——prd L199 同族）**：data: 图内联透传零丢失（膨胀/索引面如实登记）；不可解析图 src 剪枝（零有效引用）；hr/iframe/video/audio/object/embed/canvas/svg/表单控件跳过（非正文级——零媒体嵌入解析首版）；li 嵌套列表展平单行；blockquote 嵌套 p 单行收敛；ragged 表行原样输出（GFM 渲染边缘诚实）；Markdown 元字符暴露面原样（html 兜底零丢失纪律优先于转义膨胀）。
- **D11 DOM 遍历层测试缺口**：vitest node 环境无 DOMParser——clip-extract = rig/人工走查面（test-plan 体例缺口登记非施工阻塞；C109 链路 §12 端到端锚点承载）；序列化层 node 单测面 = clip-snapshot 10 例契约（QA 编写面）。
- **D1 私网地址不拦截**：单人本地工具语义（link-fetcher 现状同族诚实登记 §4.2）——scheme 白名单 http/https 之外的协议全阻断（javascript:/file:/data:/ftp: 等构造可达协议拒绝）。
- **D13 CSS 结构值**：.clip-preview max-height 40vh = selection-ai-body 同配方一次性结构值（C-20 结构值清单⑥豁免哲学「结果卡摘录 max-height」同族）；三类零新 token（颜色/间距/字号一律 var()）；暗色随 [data-theme] token 覆盖自动适配零暗色专属规则；tokens.test 13/13 绿自证。
- **D14 思源兼容**：剪藏笔记 = 普通 Markdown 笔记（body 无自定语法——零退化面零披露义务）；同步引擎字节透传零触碰（siyuan 族 192 绿自证）；front-matter 零新键（OQ7 零触发——type/title/tags/url/favicon/createdAt/updatedAt 全既有键；favicon 有则携带；tags 零自动打标）。
- 存储面（§7.5 verbatim）：剪藏笔记 = notes/*.md NoteService 既有写路径（原子写/mtime 乐观锁/穿越防护）；剪藏媒体 = media/images/ <noteId>-<n>.<ext> 既有管线零改动；prefs.json 零新键零 bump（PREFS_VERSION=3 不动——it8 绿守护自证）。

## §7 Cognee 沉淀

- 任务前 recall：query「剪藏 clip:fetch clip:save 媒体本地化 正文提取 Markdown 序列化」top_k=5 命中 5 条（project-LocalKnowledgeBase C109 既有裁定面 2 条 + 踩坑经验库 kbSafeUrlTransform 白名单教训 2 条 + 个人项目与工具 1 条）——纳入上下文指导执行（两层分离/meta.url 复用/预览零网络/降级 C02 裁定承用 + urlTransform 显式传参加持）。
- 任务后 remember：dataset=project-LocalKnowledgeBase（dataset_id 38e5c282-a8e5-5bb5-8fa8-43b8e4676d76），data_id=e80ccf2d-e16c-4549-ae15-ace29dc4c7e9（PipelineRunCompleted；add+cognify 双管道完成——ledger 对账/落位裁定/媒体选型/写序纪律/受控点两枚/踩坑四条/命令速查全要素沉淀）。

## §8 回滚锚点声明

- 本快照 deliverables\expert-team-20\snapshots\b3-iter-4\ = 唯一回滚锚点：17 施工面文件镜像（保留相对路径）+ 本笔记；源==快照 SHA256 互证 17/17 MATCH（b3i4-snapshot.js 实跑）。
- **git 不可用——严禁 git 提交**（纪律红线）；回滚 = 以镜像文件覆写源路径 + 受控点两测试文件按 §4 修前指纹（sha16 6EC2FE1B09B0B2A9 / E81BFEFA9DCA492D）对照恢复。
- 上一阶段锚点 b3-iter-3g 保留未动（snapshots\b3-iter-3g\ 零触碰）；真实库 E:\tool\zsk\data 与 E:\tool\zsk 全程零触碰（测试面仅 fixtures 临时库——clip 测试面零真实网络零真实库，QA 原文头注口径承用）。