# LocalKnowledgeBase expert-team-20 批 3（v0.19.0）细化设计 — system-design

- 角色：MVP 开发专家团 · 首席架构师（高见远）
- 日期：2026-12-24
- 批次：批 3 — 智能与收集（施工序 ①C94 MCP 工具面补强 ②C95 AI 问答面板 ③C96 AI 选区处理 ④C109 网页剪藏快照 ⑤C102 全局收集窗；prd.md L234）
- 基线：v0.18.0 批 2 已交付（test-report §10.1 终态 108 测试文件 / 2022 用例 / 0 败 / typecheck 0）→ 本批交付 v0.19.0
- 产物定位：批 3 实现级设计唯一交接依据（数据/契约/编排面）。UI 呈现细则归设计师面（本文仅在契约必需处锁定——D7 插位/Esc 序表/载荷形状）；与 Spec 冲突以 Spec 与本文档裁决。
- 依据文档（实读核验）：docs/spec.md（281 行；L40-46 批 3 表/L91-92 密钥与数据兼容红线/L101-108 频道表/L110-120 工具表/L155-158 视图行/L182 ai-native/L197-201 逐特性 EARS/L215 离线/L259-263 MCP 回环）/ docs/prd.md（357 行；L105-107 AI 三形态/L194-200 批 3 学习点/L234 批次表/L343 OQ4）/ docs/architecture.md（356 行；§1.5 MCP 双端同源三保证/§3 纪律/§5 数据边界绝对清单/§7 受保护清单）/ batch2/system-design.md（674 行格式先例 + §6.5 palette 预警 + L660/L662 议题源）/ batch2/test-report.md（§9.2 批 3 议题面全表）/ docs/decisions/OPEN-DECISIONS.md（L11 OQ4 代理裁定在册/L20 批 3 议题在册——只读）
- 源码面实读锚点（本轮 node 脚本实跑，零改动）：src/mcp/（tools-read.ts 337 行 9 工具/server.ts 203 行 ToolContext/bin.ts 144 行装配段 L100-128）、src/shared/（related-notes.ts 148 行/summary.ts 202 行/ipc.ts 865 行 IPC 对象 84 频道字面量/types.ts 930 行 AppConfig 11 段+McpConfig L113-119/constants.ts 228 行/preview-text.ts 212 行）、src/main/（ipc-handlers.ts 1157 行 note:related 直调纯函数面/index.ts 526 行 L274 窗口/L347 单实例锁/link-fetcher.ts 156 行 L108-119 fetch+getReader 先例/config-store.ts toPublicConfig 脱敏先例）、src/mcp/__tests__/mcp-tools.test.ts（807 行 56 例）、README.md（88 行；L70-80 工具表现存 7 条陈旧）、package.json（v0.18.0；9 runtime 依赖实读）
- 生效裁定约束：OQ4 代理裁定 = AI 密钥 Electron safeStorage + 默认关闭 + 发送前披露（OPEN-DECISIONS L11 在册·待用户复核；本文 §8 复核结论 = 实现面终裁建议）。依赖链：C88/C92（批 1 已建 shared 纯函数与 core 服务）→ C94 工具面数据源；C95 → C96（管线复用硬依赖）；C102 复用 C44 收件箱语义（0.13.0 已建）。
- 硬约束：仓库源码零改动（本设计轮纯文档）；git 零操作；docs/decisions/* 零编辑（ADR 草案写本文 §13 与回传报告——编排者核定落盘）；真实库 E:\tool\zsk\data 零触达（设计与测试面一律 rig 种子库隔离——spec §12 rig 纪律）；P0 纪律（文档字形一律 U+ 码位记法；禁 emoji 功能图标；禁紫粉渐变；禁弹跳缓动 P0-3；禁空洞占位文案）。
- 编排者中转指令承接（本文档全部落实，见对应节）：①议题落位五节裁定建议（§6，编排者核定）；②OQ4 复核结论 safeStorage 实现面（§8）；③ADR 草案三枚待核定（§13）；④施工序建议+依赖链披露（§9）；⑤MCP 双端同源回环测试设计面供 QA 消费（§1.5，spec L259 批 3 起必测）。

## 0. 批 3 总览

### 0.1 施工序与改动面清单

| 施工序 | 特性 | 路线（Spec §2） | 新增 IPC | 新增磁盘写 | 新组件/模块文件 | core/main/shared 面改动 |
|---|---|---|---|---|---|---|
| ① | C94 MCP 工具面补强 | B+A | 无（config:set mcp 段扩展载荷） | userData/ai-secret.enc 零涉及；config.json mcp 段新键 | 无新组件 | mcp/（tools-read 三工具 + tools-write 权限闸 + bin 装配 + server ToolContext 扩展）；main/（mcp-manager spawn 参数 + config:set mcp 段重启接线）；shared/types.ts（McpConfig += allowWrites） |
| ② | C95 AI 问答面板 | A | ai:ask / ai:cancel / ai:stream（三频道——第 8 条推送） | userData/ai-secret.enc（safeStorage 密文）+ config.json ai 段 | AiPanel.tsx + lib/ai-panel.ts + main/ai-client.ts + main/ai-key-store.ts | main/（ai-client/ai-key-store 新模块 + ipc-handlers ai 域）；shared/ipc.ts 类型面 + preload 白名单 |
| ③ | C96 AI 选区处理 | A | 无（复用 ai:ask mode='selection' + ai:stream） | 无（落地走既有 note:create/note:update 草稿链） | SelectionMenu.tsx + lib/selection-menu.ts | MarkdownEditor 增量（替换选区合成）；ViewerEditor 增量（选区触发面）；shortcut-table Esc 插位 |
| ④ | C109 网页剪藏快照 | A+B | clip:fetch / clip:save（两频道） | 无新存储面（笔记走既有 notes/ 管线 + media/ 本地化） | ClipDialog.tsx + lib/clip-extract.ts | main/（clip-fetcher 或 link-fetcher 扩展面 + clip:save 编排）；shared/ipc.ts 类型面 + preload |
| ⑤ | C102 全局收集窗 | A | 无（C44 复用 note:create/read/update 既有频道） | 无新存储面（收件箱笔记既有面） | CaptureWindow 模式组件（App.tsx mode 分支）+ main/tray 模块（main/tray-window.ts） | main/（Tray + 次级 BrowserWindow + globalShortcut——原生能力面零 IPC） |

- 施工序论证见 §9（依赖链核验 + prd L234 锁定序维持披露）。
- 批 3 零面声明（实测口径，逐条 §7/§10 复核）：零新增 npm 依赖（9 runtime 依赖零触碰）；零 PREFS_VERSION bump（constants.ts:163 现值 3 不动——C95 会话态不落盘/C102 会话态/C96 零持久化/C94 config 段非 prefs/C109 零 prefs 面）；零 INDEX_FILE_VERSION 变更（constants.ts:46 现值 1 不动——C95 RAG 只读消费）；零 front-matter 新键（C109 复用既有 meta.url 键——FrontMatter.url 既有字段，OQ7 面零触发）；noteFingerprint 七字段零变化（siyuan-sync-planner.ts 实读——title/tags/type/url/summary/createdAt/normalizeBody(body)；批 3 零 body 语义变化，C109 剪藏笔记 url = 新笔记合法字段值零漂移）。

### 0.2 频道与工具计数基线（实测披露——编排者台账核定面）

- **IPC 频道基线实测 = 84**（node 脚本实跑：src/shared/ipc.ts IPC 对象唯一频道字面量计数；note 域 13 含批 1 note:related + exportPdf；prefs 域 9 含批 2 prefs:setViewState）。**口径披露**：batch2/system-design.md §7.4「频道总数 82 → 83」基线漏计批 1 note:related 增项（architecture.md 82 = v0.16.4 基线，批 1 +1 = 83，批 2 +1 = 84）——本文以实测 84 为批 3 基线，建议编排者对 architecture §2 IPC 契约面台账与批 2 §7.4 登记做一次口径勘定（台账更新义务归编排者）。
- 批 3 新增 5 频道：ai:ask / ai:cancel / ai:stream（C95/C96，spec L102-103）+ clip:fetch / clip:save（C109，spec L104）→ **84 → 89**。任务书「83→86」口径与实测差一枚（批 1 note:related），逐频道语义不受影响。
- 推送频道 7 → **8**（ai:stream 为第 8 条推送频道——spec L103 锁定口径兑现；既有 7 条 = kb:changed/video:progress/siyuan:progress/bulk:progress/backup:progress/import:progress/window:closeRequest）。
- **MCP 工具 14 → 17**（读 9 → 12：get_related/get_summaries/get_vault_stats；写 5 不变——spec L120「14 → 17（批 3）」兑现；读写权限开关 = 写工具调用期拒绝闸非新工具）。
- **README 工具表同步面**：README.md L70-80 现存 7 条（search_knowledge/get_note/list_notes/list_tags/save_note/update_note/delete_note）——陈旧缺口 6 条（list_todos/list_trash/get_backlinks/get_forwardlinks/random_note/rename_tag 历批未同步）+ 批 3 新 3 条 = **同步面终态 17 行全表 + 权限开关说明行**（施工轮执行；设计登记同步面清单见 §1.4）。
- 测试契约面基线（批 2 终态点名，test-report §10.3）：mcp-tools 56 / ipc-contract 59 / batch1-contract-guards 10 / shortcuts 131 / bulk-pdf-plan 计数守护 39 / headings 34 / preview-text 21 / templates 17 / related-notes 20 / summary 24 / tokens 13 / note-service 30 / siyuan 族 192 / history 24 / draft-guard 8。

### 0.3 机制口径（ADR-003 三档表批 3 应用面）

| 状态族 | 机制 | 批 3 应用面 |
|---|---|---|
| 跨组件瞬态共享（同窗口） | 模块级信号源 + useSyncExternalStore | lib/ai-panel.ts（面板开态/会话消息/流式态——§2.6）、lib/selection-menu.ts（选区菜单态——§3.2） |
| 跨会话持久 | config 段（ConfigStore 四纪律） | config ai 段（baseUrl/model/enabled——非密钥面）、config mcp 段（allowWrites——§1.3）；**批 3 零 prefs 新键**（C95 会话态不落盘 spec L198；C102 输入草稿会话态 §5.5） |
| 组件内部 UI 态 | 组件本地 useState | 剪藏对话框 URL 输入/预览态（§4.6）、收集窗输入框（§5.3） |
| 主进程会话态（批 3 新档——本表第四档登记） | 主进程模块级状态 | ai-key-store 会话内存降级密钥（§8）、ai-client 在途请求 Map（requestId → AbortController——§2.3）、Tray/次级窗口生命周期（§5.2-5.3） |

- store.ts 零触碰红线延续（批 1 任务书红线 + ADR-003）：C95/C96 面板开合 = lib 信号源承载；互斥收敛经 setViewerPanel 族动作面（§2.6 裁定——动作语义收敛非共享状态面触碰，ADR-003 动作层受控增项面第三例预登记）；C102 收集窗 = 独立 BrowserWindow 自有渲染实例（主窗 store 零触达——捕获动作复用 store.captureFragment 既有导出，App.tsx mode 分支面）。
- 零新增依赖红线延续（ADR-001）：C95 = Node 内置 fetch/ReadableStream/TextDecoder/AbortController + Electron safeStorage + crypto.randomUUID（渲染层 Chromium 内置）；C96 = C95 管线复用；C109 = Node fetch（link-fetcher.ts:108-119 先例）+ 渲染层 DOMParser（Chromium 内置）+ 手写 Markdown 序列化器；C102 = Electron 内置 Tray/BrowserWindow/globalShortcut/nativeImage.createFromDataURL + vendored PNG base64 常量（代码级 vendoring——icon-paths path 常量 vendoring 先例同族，红线不破）。npm 依赖零新增；9 runtime 依赖清单零触碰。

### 0.4 通用纪律（批级，spec §9 通用条款技术映射）与批 2 教训承接

- 测试基线：批 2 终态 108 文件 / 2022 用例 / typecheck 0。本批增量 = 新文件红相位预写 + 受控登记面同步（mcp-tools 56→N 三工具+权限开关断言 / ipc-contract 59→N 专属登记断言 / bulk-pdf-plan 计数守护 39→41 / preview-text 或 templates 受控增项——计数一律当轮实跑，坑 #9 纪律）。
- 保护面零触碰：note-service 30 / bulk 31 / siyuan 族 192 / history 24 / draft-guard 8 / tokens 13 / headings 34（议题 3 不排期——§6.3）。批 3 设计变更面若触受保护模块：mcp-tools（契约——只增不改受控更新）/ ipc-contract（契约——通用断言自动入网 + 专属登记）/ bulk-pdf-plan（计数守护受控）——逐条 §7 登记。
- 窗口 960px 最小宽 / 键盘全路径（批级 EARS）：AI 面板/选区菜单/剪藏对话框/收集窗全键盘可达（各特性 EARS 映射表逐条）；图标一律 Icon 组件或零图标文本按钮（批 3 图标预算 = 零新增登记——密度纪律 C84 全文本形态先例延续；P0-1 主正则区零新增字形）。
- global.css 新增 = 末尾追加段（批 1→批 2 纯追加链先例 iter-1→iter-5 严格前缀零改写）。
- 文件拆分纪律（坑 #12）：新组件/模块承载分支体（MarkdownEditor.tsx 427 行 / ViewerEditor.tsx 944 行 / SettingsDialog.tsx 1083 行均为增量受控面——新逻辑外提 lib 纯函数，组件增量 ≤50-60 行/特性）；main/ai-client.ts 与 main/ai-key-store.ts 分立（密钥存储单一职责——§8）。
- 文档内字形一律 U+ 码位记法（P0）；本文引用码位处作 U+ 记法（含对勾/叉类算术记号一律 U+2713/U+2717 记法转写——批 2 笔记元引用判例族 test-report §8.2-1 同口径，本文零字形字面量）。
- **批 2 迭代教训承接清单**（b2-iter-1..5 §教训/§偏差实读——设计期硬约束注入）：①桌面推演镜像脚本纪律（iter-3/4/5——批 3 应用面：C95 SSE 解析器 chunk 边界/行分割/[DONE] 哨兵/delta 提取算术推演 + C94 三工具 oracle 等价推演 + C109 序列化器 Block 数组→Markdown 算术推演，建件前执行）；②ADR 优先于设计描述面（iter-5 §9-2——本文 §13 ADR 草案经编排者核定后，施工轮以 ADR 为准）；③源码结构断言碰撞预检三族法（iter-5 §9-3——批 3 触达既有文件前 grep 测试面三族：commands.ts 消费断言五文件 / shortcut-table 邻接族 / MarkdownEditor 字面量族 markdown-editor-paste 四案 / ViewerEditor media-player 族）；④受控更新第三触发族（iter-5 §9-4——bulk-pdf-plan 39→41 直接援引体例）；⑤值面单一来源 IME/触发防御（iter-5 §9-5——C96 选区触发面 isComposing 守护继承）；⑥ES 信号源「已开 no-op + 代际守卫」组合（iter-5 §9-6——lib/ai-panel 与 lib/selection-menu 竞态防御：笔记切换/卸载代际++作废在途 ai:stream 响应）；⑦QA 测试契约 vs 设计 API 提案面冲突最小风险解（iter-3 §9-1——禁二选一硬裁，超集面双文档各自闭合）；⑧红相位掩盖族「一次全绿也是收敛形态」（iter-3 §9-2）；⑨FENCE_RE 状态机副本族（iter-3 §9-3——C109 序列化器代码围栏闭合口径登记副本面）；⑩react-markdown pre 拦截三要点（iter-3 §9-4——C109 剪藏预览面复用既有管线口径）；⑪useLayoutEffect 同步直出 + cancelled 竞态防御（iter-3 §9-5——流式结果渲染竞态面）；⑫多重硬约束叠加「不落地+登记+升级路径」裁决法（iter-4 §9-3——议题 1/3/4b 裁定方法来源）；⑬组件提取移置三重纪律（iter-4 §9-4——C96 编辑器增量移置面）；⑭可选键条件增纪律（iter-4 §9-5——ToolContext 可选扩展 JSON 序列化零碰撞防御）；⑮测试契约落位 vs 设计落位冲突「兼容面核验」解（iter-4 §9-2）。

## 1. C94 MCP 工具面补强（只读优先）

### 1.1 现状锚点与同源基础

- 工具现状（实读）：tools-read.ts 9 工具（search_knowledge/get_note/list_notes/list_tags/list_todos/list_trash/get_backlinks/get_forwardlinks/random_note）+ tools-write.ts 5 工具（save_note/update_note/delete_note/restore_note/rename_tag）= 14；统一返回 { content:[{type:'text',text:JSON}] }；guard/businessErrorResult 异常族（tools-read.ts:25-51）；toSummary 摘要形（:73-85，customAttributes 只增可选键先例 :66-71）。
- 同源基础（批 1 已建——头注自证）：shared/related-notes.ts 头注「双端同源：main note:related IPC 与批 3 MCP get_related 同源消费（shared 纯函数零漂移——wiki-links/search-syntax 迁移先例 C49/C66）」+「批 3 MCP 消费面同构不受影响」；shared/summary.ts 头注「批 3 get_summaries 复用面预留」。buildRelatedIndex/scoreRelated 纯函数（零 IO/零 Electron/TokenizeFn 依赖倒置）；RelatedIndex.builtAt 既有字段（:52）；RelatedItem 形状既有（id/title/score/strength/reasons——:67-75）。
- main 侧消费现状：ipc-handlers.ts note:related handler = listAll → 存在性判定（NotFoundError 中文信封）→ scoreRelated(buildRelatedIndex(notes, relatedTokenize), noteId) 直调；relatedTokenizer 模块级单例（core/search/tokenizer——2-gram 口径单一来源，分词器单例先例）。
- 隔离边界（architecture §1.5 保证 3 + bin.ts:117-119 实读）：MCP 进程只拿 --root，不接触应用配置与 Token；.kbmeta/summaries 在库根内（MCP 可读）；userData 不可达。

### 1.2 三工具设计（14 → 17）

**get_related**（读）：

```ts
name: 'get_related'
inputSchema: { id: z.string().min(1), limit: z.number().int().min(1).max(50).optional() }
handler: listAll → 存在性判定（NotFoundError `笔记不存在: {id}`——note:related handler 同构消息族）
  → scoreRelated(buildRelatedIndex(notes, tokenize), id, limit ?? RELATED_TOP_N)
  → textResult({ id, total, related: RelatedItem[], builtAt })
```

- 同源机制 = shared 纯函数直调（C49/C66 先例族——EARS C94「shared 纯函数复用，14→17 工具」原文兑现）；tokenize 注入 = MCP 侧 Tokenizer 单例闭包（main relatedTokenizer 同款先例——core/search/tokenizer 纯 Node，MCP bundle 已含 core）。
- builtAt 携带 = 索引构建时刻诚实披露（RelatedIndex 既有字段零新造）；冷构建成本承接 = 批 1 §4.3 第 5 点已裁定面（面板打开动作 + loading 态承接；MCP 侧只读工具单次冷构建可接受——10k 级库 tokenize CPU 成本披露入测试设计面 §1.5，listAll 既有读路径零新增磁盘面）。
- limit 缺省 = RELATED_TOP_N（constants.ts:202 现值 8——单一来源）；输出形状 = RelatedItem[] 既有共享类型（JSON 可序列化零新类型面）。

**get_summaries**（读）：

```ts
name: 'get_summaries'
inputSchema: { noteIds: z.array(z.string()).max(100).optional(), limit: z.number().int().min(1).max(100).optional() }
handler: ctx.summaries 缺席 → isError 披露「摘要服务不可用」；
  noteIds 给定 → getMany(noteIds)；缺省 → listAll 序（updatedAt 倒序——list_notes 同口径）top limit（缺省 20）
  → 逐篇组装 { id, title, manualSummary?, autoSummary?, source: 'manual'|'auto'|'none', generatedAt? }
```

- 手动优先语义（EARS C92 口径复用）：meta.summary 存在 → source='manual'（手动 front-matter summary 既有只读消费面）；否则缓存条目 text 非空 → source='auto'（携带 generatedAt）；两者皆无 → source='none'。
- 数据源 = SummaryService（core/summary-service.ts:91-95 构造 kbRoot+safeFs——bin.ts 装配 new SummaryService(opts.root, safeFs)；只读消费面 getMany——**写面仍 main 独占**（summary-scheduler 首算专属——MCP 侧零写入零首算触发，缓存缺失 = null 不抛错「首算窗口期常态」惯例 :22-23 复用）。
- 三重隔离自动成立（summary-service.ts:12-14 头注）：.kbmeta 对 watcher/索引/MCP listAll 天然不可见——get_summaries 为 MCP 侧唯一显式消费面（设计登记的受控例外：只读 getMany，零 set/invalidate 触达）。
- 陈旧披露：条目携带 generatedAt（源 mtime 失效链为 main 侧 watcher 主链——MCP 侧读时不比对 mtime 零 stat 热点；agent 侧新鲜度判断数据面 = generatedAt 对照 get_note 的 updatedAt——诚实口径登记）。

**get_vault_stats**（读）：

```ts
name: 'get_vault_stats'
inputSchema: { includeStorage: z.boolean().optional().describe('true 时附存储字节统计（需遍历媒体目录，默认关闭）') }
handler: notes.listAll()（total/byType 四类型分组）+ notes.listTrash()（trash 计数）
  + tags.countByTag()（unique 计数——枚举面 = list_tags 既有工具零重复）
  + 媒体计数：media/ 目录递归 readdir 扩展名分类（VIDEO_EXTS/AUDIO_EXTS constants 复用；images = 图片扩展名白名单——施工轮核定既有词族或 constants 登记）
  + includeStorage=true → ctx.storage.inspect()（StorageService——notesBytes/mediaBytes/trashBytes；stat 遍历昂贵面显式启用 + 披露）
  → textResult({ notes: {...}, tags: { unique }, media: { images, videos, audio, total }, storage?, generatedAt })
```

- 布局无关设计：MCP 隔离边界不接触应用配置（mediaLayout fixed/flat 不可达）→ 媒体计数 = media/ 递归 readdir + 扩展名分类（fixed 与 flat 两种布局同口径——设计裁定登记）；StorageService.inspect 面天然布局无关（dirBytes(MEDIA_DIR) 递归）。
- 昂贵面诚实披露：storage 字节 = 逐文件 stat 遍历（真实库 33.3GB 媒体面——文件计数级非字节级开销可控，但万级媒体文件暴露）→ includeStorage 默认 false + 描述文案披露 + MCP 独立进程（应用主进程零感知——热点路径纪律 §10）。
- ToolContext 扩展（server.ts:31-44 只增可选——坑 #12 可选键条件增纪律 iter-4 §9-5 先例）：`summaries?: SummaryService; storage?: StorageService`——bin.ts 恒装配（§1.2 各 handler）；缺席容错披露面（测试夹具可缺席——断言披露行为）。

### 1.3 读写权限开关（config mcp 段 + CLI 参数传输 + MCP 侧拒绝）

- 配置面：McpConfig（types.ts:113-119 {transport, port, autoStart}）+= `allowWrites?: boolean`（**零键增量**——键缺失 = true 现状零回归，spec L217「MCP 14 工具行为零退化」兑现）；ConfigPatch mcp 段类型面同步扩展；toPublicConfig 零脱敏面（allowWrites 非敏感——渲染层可见）。
- 传输面裁定（隔离边界不破）：MCP 进程不读应用配置（architecture §1.5 保证 3）→ 开关经 **McpManager spawn CLI 参数**传输：config mcp.allowWrites=false → spawn 参数追加 `--no-write-tools`；bin.ts parseCliArgs 新参数解析 → ToolContext.writeToolsEnabled=false（缺省 true——参数缺席 = 现状）。
- 生效面：config:set mcp 段 allowWrites 变更检测（ipc-handlers ConfigSet handler mcp 段分支增项——与现值比对）→ MCP 子进程在跑则 McpManager 重启携新参数（目录切换自动跟随重启先例 main/index.ts:380-390 同族）+ 状态栏披露「MCP 写权限开关已生效（子进程已重启）」；其余 mcp 段字段（transport/port）变更 = 既有手动启停面零触碰（范围控制——EARS 即时性要求仅约束 allowWrites）。
- MCP 侧拒绝（EARS「拒写并披露」）：tools-write.ts 五写工具 handler 前置闸——writeToolsEnabled=false → 返回 isError「操作被拒绝：MCP 写工具已由权限开关关闭（设置 → MCP → 允许外部代理写入）」；**工具注册不变**（tools/list 稳定——agent 可发现性零变化；拒绝发生在调用期 = 「拒写」语义直读，Notion 管控思想落地口径登记：管控 = 调用期拒绝而非列表隐藏——设计裁定理由：列表稳定可预测 + 拒绝原因显式披露）。
- 应用侧 UI：SettingsDialog MCP 配置分区 += 写权限开关（「允许外部代理写入笔记」语义文案——设计师面定稿）；KbApi config 面零新方法（config:set 既有）。

### 1.4 契约断言与 README 同步面

- mcp-tools.test.ts 受控更新（56 → N 当轮实跑——只增不改）：①三工具 describe 族（get_related/get_summaries/get_vault_stats——C66 search_knowledge 操作符编排 describe :675 先例体例）；②权限开关 describe（五写工具拒绝 isError + 披露文案 + 开关开启零回归对照）；③ToolContext 夹具扩展（summaries/storage 装配或缺席披露断言）；④既有 56 例零弱化自证（it(/expect( 计数 + 旧值残留三件——iter-5 §9-4 第三触发族体例）。
- README.md 工具表同步（施工轮执行）：L70-80 现存 7 条 → **17 行全表**（补齐历批缺口 6 条 + 批 3 新 3 条，读/写列 + 说明列）+ 权限开关说明段（「设置 → MCP 可关闭外部代理写权限」）+ L82 既有「所有写入经路径穿越防护与原子写」段保持。同步面 = 文档级（零代码断言——登记 Phase 4 打包代理或施工轮执行，体例 C-6 层②先例）。
- ipc-contract.test.ts：config:set 载荷类型面扩展为类型级变更（零新频道——通用断言自动入网零触发；ConfigPatch 类型断言面若有则受控同步——施工轮核验项登记）。

### 1.5 MCP 双端同源回环测试设计面（spec L259 批 3 起必测——QA 消费）

- **自动化面**（mcp-tools.test 受控更新承载）：三工具契约断言（输入校验/输出形状/错误信封——NotFoundError 中文消息族/isError 披露文案）+ 权限开关断言 + **oracle 等价断言**（C66 先例族）：同夹具下 get_related 输出与 note:related handler 输出全等（同函数同输入——shared 纯函数同源机器可验证闭合）；get_summaries 与 note:list autoSummaries 同缓存同文（manual 优先语义同口径）；get_vault_stats 计数与 storage:inspect/list_tags 同源面一致。
- **回环面**（rig/e2e——Phase 4 spec §12 步 4 执行参照）：① stdio 真调用：`node dist-mcp/bin.js --root <种子库>` 起服务 → 真实 MCP 客户端调用三工具（断言输出形状与桌面端一致）；② 权限开关回环：config set allowWrites=false → MCP 子进程重启披露 → save_note 调用 → isError 拒写 + 应用端笔记零变化 → 开关回开 → 写恢复；③ 双端写回环：MCP save_note → 应用 watcher kb:changed 泵 → 应用侧列表可见（C44/C88 既有泵零新面）；应用 note:update → MCP get_note 可见（mtime 乐观锁双端一致——tools-write.ts:95-107 读-改窗口口径）。
- **性能期望披露**（坑 #10 沉默逻辑错误防线——测试面登记）：get_related 冷构建 = listAll + 全库 tokenize（种子库 38 笔记级毫秒；万级库 CPU 秒级暴露诚实登记——批 4 C100 协同面预登记 §10.2）；get_vault_stats includeStorage=true = stat 遍历（媒体文件计数级开销）。
- QA 消费清单：逐工具断言点表 + 回环三步骤 + 披露文案核验（拒写文案/builtAt 携带/缺席披露）+ 受控更新三件自证（it 计数/expect 计数/旧值残留）。

### 1.6 EARS 技术映射（spec §9 C94 条款 L197）

| EARS 条款 | 技术映射 |
|---|---|
| When 外部 Agent 调用 get_related/get_summaries/get_vault_stats，系统必须返回与桌面端同源数据（shared 纯函数复用，14→17 工具） | §1.2 三工具（get_related = buildRelatedIndex/scoreRelated 直调；get_summaries = SummaryService 只读 + manual 优先；get_vault_stats = listAll/countByTag/readdir 同源面）+ §1.5 oracle 等价断言 |
| When 读写权限开关关闭写工具，MCP 端必须拒写并披露 | §1.3 allowWrites 零键增量 + CLI 参数传输（隔离边界不破）+ tools-write handler 前置闸 isError 披露 + 子进程重启即时生效 |
| While 工具扩展，mcp-tools.test.ts 契约断言与 README 工具清单必须同步更新 | §1.4 受控更新（只增不改）+ README 7→17 全表同步面 |
| 批级：MCP 14 工具行为零退化（新工具只增） | §1.3 缺省 true 零回归 + §1.5 既有 56 例零弱化自证 + spec L217 兼容性条款 |

### 1.7 受保护基线影响与明确不做

- 受保护面影响：mcp-tools 56（契约——受控更新登记 §1.4）；note-service 30（零触碰——三工具零写入，listAll/read 既有只读面）；siyuan 族 192（零触碰——MCP 侧 syncReader 既有面零改动）；ipc-contract 59（零新频道——通用断言零触发 + 类型面受控）。
- 明确不做：零新写工具（写 5 不变——list_due_cards 归批 4 C105）；零 MCP 侧摘要首算触发（写面 main 独占）；零 MCP 侧 watcher/缓存服务（议题 1 裁定 §6.1）；零权限粒度细化（开关 = 写工具整体闸——Notion 管控思想首版粒度，逐工具粒度 = 批 3+ 议题登记）；零 get_vault_stats 历史/回收站字节细分（storage.inspect 既有三面口径复用）。

## 2. C95 AI 问答面板（用户自配端点 opt-in）

### 2.1 现状锚点

- 配置面现状：AppConfig 11 段（types.ts:231-260——backup 第十一段先例 :255-259 注释体例）；ConfigStore 四纪律（config-store.ts 头注——最新已存值为基底/原子写/.bak/未知键保留）；toPublicConfig 脱敏先例（siyuan.token 恒空串 + hasToken——「真实 Token 只存在于主进程内存与磁盘，永不回渲染层」）；ConfigSet handler 校验闸族（validateSiyuanPatch/validateBackupPatch——保存期校验先例）。
- 主进程 fetch 先例：link-fetcher.ts:108-119（Node fetch + res.body.getReader() 流式读取）+ video-fetcher.ts:332-337（fetch + AbortController signal）——architecture §5 形态②「SSE 流式解析自研能力先例」实证面。
- 检索面：SearchService.search（倒排 top-k——万条 <1s 验收线 search-service.ts:141-149）；SearchHit 形状（id/score/snippet——snippet ±60 字符 constants SNIPPET_RADIUS）。
- 面板先例：RelatedPanel（阅读区右侧非模态会话浮层——lib/related-panel 信号源 + Esc 序表 relatedPanel 插位）；三面板互斥（ViewerEditor.tsx:11 头注）。

### 2.2 config ai 段与 safeStorage 密钥面

- **config ai 段**（AppConfig 第十二段——可选段零键增量惯例 window/templates/backup 三段先例）：

```ts
export interface AiConfig {
  baseUrl?: string;   // OpenAI 兼容端点基址（http/https——validateAiPatch URL 校验）
  model?: string;     // 模型名（非空校验）
  enabled?: boolean;  // 启用开关（缺省 = false 默认关闭——EARS「默认关闭」；非敏感 UI 态键）
}
// AppConfig += ai?: AiConfig；ai 段渲染层可见（无敏感字段——密钥不在此，spec L133 锁定）
```

- **设计细化披露**：spec L133 ai 段载荷要点 = {baseUrl?, model?} 两键；本文增 enabled 第三键（非敏感启用态——「默认关闭」语义需要持久化承载；密钥仍独立 safeStorage 不入 config）——编排者核定面（判小改：不改核心流程，spec §13 变更记录体例）。
- **密钥面（safeStorage——OQ4 代理裁定实现面）**：专档 userData/ai-secret.enc（**不入 config.json**——避免文本配置混二进制 + .bak 密钥副本面；原子写 tmp+rename 主进程 fs 面——config-store writeConfigText 同族手法；损坏隔离 *.corrupt-<ts> + 密钥清除披露——prefs-service 隔离惯例族）；main/ai-key-store.ts 新模块单一职责（save/load/clear/has + isEncryptionAvailable 降级面——§8 终裁建议全文）。
- 密钥传输面（渲染层永不见真实值）：config:set ConfigPatch.ai += { apiKey?: string }（**IPC 传输面一次性载荷**——思源 Token 同族先例 ipc.ts:303-307「省略=保持、空串=清除」语义；main 侧 encryptString 后落 ai-secret.enc，**永不写入 config.json**——mergeConfigPatch ai 段剥离 apiKey 字段登记）；显示面恒 hasKey 布尔（toPublicConfig 同族派生面——ai.hasKey = 密钥档存在且可解密）；apiKey 输入框占位「已配置——输入以覆盖，空以清除」词族。
- validateAiPatch（ConfigSet handler 第三校验闸——validateSiyuanPatch/validateBackupPatch 同族）：baseUrl http/https URL 构造校验（危险协议阻断——kbSafeUrlTransform 白名单口径族，坑 #8 纪律）；model 非空；enabled 布尔；apiKey 形态（空串 = 清除语义合法）；非法 → VALIDATION 信封。

### 2.3 主进程 AI 代理面与 SSE 自解析（三频道设计）

**层级裁定（密钥纪律强制）**：fetch 必须发生于**主进程**——渲染层永不见真实密钥（§2.2），且 ai:stream 为推送频道（main→renderer webContents.send）天然要求主流生成方。主进程 fetch 先例 = link-fetcher/video-fetcher（§2.1）。

- **main/ai-client.ts 新模块**（主进程 AI 代理面）：
  1. 取密钥：ai-key-store.load()（safeStorage 解密；降级面 = 会话内存）；
  2. 组装请求：POST {baseUrl 去尾斜杠}/chat/completions（OpenAI 兼容端点拼接规则登记——用户配置基址面）；Authorization: Bearer {key}；body = { model, messages, stream: true }；
  3. fetch + AbortSignal（复合信号：用户取消 controller + 首字节超时定时器——首块到达后清定时器；超时值 = 新常量 AI_FIRST_BYTE_TIMEOUT_MS 设计登记 30s 面，施工轮可调——constants.ts 追加段）；
  4. SSE 自解析（零依赖——TextDecoder + 行缓冲跨 chunk 拼接）：按行分割 → `data: ` 前缀行提取 → JSON 解析 → choices[0].delta.content 增量提取 → `data: [DONE]` 哨兵终止；非 data 行（event:/id:/retry:/空行/注释行）跳过；解析失败行跳过不中断（容错纪律——单行异常局部化，C87 块级隔离同族）；
  5. 流式推送：每增量 → webContents.send(IPC.AiStream, { requestId, delta })；流首（检索完成后首块前）→ send sources 面；终止 → send done 或 error 面；
  6. 错误三分类映射：fetch 网络异常（TypeError/ENOTFOUND/ECONNREFUSED）→ kind='unreachable'；HTTP 401/403 → kind='auth'；首字节超时/AbortSignal.timeout → kind='timeout'；其余非 2xx → kind='http'（状态码披露）；用户取消 → kind='aborted'（非错误——取消语义）；EARS 三分类（不可达/密钥无效/超时）为最小显示语汇，实现面五 kind 渲染层映射三分类 + aborted 态（诚实登记——超集面）。
- **频道设计（84 → 87 之 ai 三枚；推送 7 → 8）**：

| 频道 | 向 | 载荷 | 语义 |
|---|---|---|---|
| ai:ask（invoke） | renderer→main | in: { requestId: string（渲染层 crypto.randomUUID 生成——关联面）, question: string, mode: 'chat'\|'selection', noteIds?: string[]（显式上下文——全文面）, selectionText?: string, actionType?: 'summarize'\|'expand'\|'translate'\|'custom', instruction?: string }；out: IpcResult<{ requestId }>（受理信封） | 提问受理——校验闸（ai 段已配置且 enabled + 密钥可用 + question/selectionText 非空 → 否则 VALIDATION「AI 端点未配置或不可用」引导态数据面）；受理后启动检索 + fetch 流 |
| ai:cancel（invoke） | renderer→main | in: { requestId }；out: IpcResult<void> | 中止流——AbortController.abort() + Map 清理；幂等（重复 cancel no-op） |
| ai:stream（推送） | main→renderer | { requestId: string, sources?: { id: string; title: string }[]（流首一次性）, delta?: string（增量文本）, done?: boolean, error?: { kind: 'unreachable'\|'auth'\|'timeout'\|'http'\|'aborted'; message: string } } | 流式 chunk 推送（第 8 条推送频道——preload「返回取消订阅函数」模式封装先例 preload/index.ts:109-173 同族） |

- 主进程在途请求面：Map<requestId, { controller: AbortController }>；完成/取消/异常即清理；应用退出（before-quit 既有面）abort 全部；重复 requestId → VALIDATION 防御（渲染层 randomUUID 天然唯一）。并发语义：多 requestId 并行允许（C95 面板 + C96 选区同时流式——requestId 多路复用，渲染层按 id 路由）。
- KbApi 面：aiAsk/aiCancel（invoke 白名单）+ onAiStream（推送订阅——取消订阅函数返回先例）；preload 白名单 += 三枚（ipc-contract 通用断言自动入网——Object.entries(IPC) 迭代零额外代码 + 专属受控登记断言 C75 先例形态）。

### 2.4 RAG = 既有倒排索引 top-k 检索复用

- 检索编排（main ai-client 内）：question 分词（Tokenizer 单例——relatedTokenize/summaryTokenizer 同族先例）→ search.search(tokens.join(' '), AI_RAG_TOP_K)（缺省 5——新常量登记）→ SearchHit[]（id/score/snippet 既有形状）。
- **发送面最小化裁定**（architecture §5 清单 3「仅发送用户选中内容」语义细化——设计裁定登记，编排者/用户复核面）：自动检索命中 = **snippet 级**（标题补全经 notes.read 批量 k≤5 低频可接受 + ±60 字符片段——非全文）；用户显式选择 noteIds（面板上下文选择面——设计师面入口）= **全文面**（用户选中内容字面兑现）。
- 提示词拼装（ai-client）：system = 知识库助手纪律（**禁编造条款**：「仅依据提供的库内上下文回答；无来源时明示『未检索到库内来源』——EARS C95 禁编造面提示词承载」+ 语言随用户提问）+ context 块（【笔记：标题】+ snippet 逐条 + 显式选中笔记全文块）+ user = question（或 mode='selection' 时 actionType 指令模板 + selectionText——§3.3）。
- 来源引用锚定：sources = 检索命中 + 显式选中笔记清单（流首推送——渲染层来源卡即显）；来源卡点击 = locateIntent 复用（renderer/lib/locate-intent.ts 既有模块——EARS「点击定位，locateIntent 复用」）；零来源 → 渲染层「未检索到库内来源」明示文案（spec L198 原文——数据面 = sources 空数组）。
- 索引面零触碰：只读消费（ensureFresh 既有面）；INDEX_FILE_VERSION=1 不动；persist 频率零变化（写端零触达）。

### 2.5 ai-native 5 态与离线降级引导态（spec L182/L215）

| 态 | 判定 | 呈现（契约面） |
|---|---|---|
| 加载 | ai:ask 受理后至 done/error 前 | 流式逐字渲染（delta 追加）+ 取消按钮（ai:cancel）+ 来源卡（sources 流首已推——加载态即显来源） |
| 空 | 会话零消息 | 引导态文案 + 示例问题提示（模板文案——设计师面；零编造纪律：示例为提示非内容） |
| 错误 | error 面到达 | 三分类文案映射（unreachable→「端点不可达」/auth→「密钥无效或无权限」/timeout→「请求超时」/http→「端点返回错误（状态码）」）+ 重试按钮（重发上一问——unreachable/timeout/http 面；auth 面重试 = 密钥修正后语义）；aborted ≠ 错误（回空闲态——取消语义） |
| 有值 | done 且消息非空 | 完整答案 + 来源引用卡（点击 locateIntent 定位）+「存为笔记」显式动作按钮（note:create 既有面——body = 问 + 答 + 来源清单 + 时间；标题词族设计师面） |
| 边界 | 输入/上下文超限 | 问题长度上限（AI_MAX_QUESTION_CHARS 新常量登记——超限 VALIDATION 前置披露）+ 检索 top-k 上限（AI_RAG_TOP_K=5）+ 端点上下文溢出（HTTP 400 → http kind 透传「上下文超限」映射——端点侧错误透明） |

- 离线降级（spec L215「未配置/不可达」引导态）：未配置（ai 段缺省/enabled=false/密钥缺失）→ 面板开 = 引导态「AI 端点未配置」+「前往设置」按钮（设置对话框打开面——SettingsDialog 既有开态动作）；不可达 → 错误态 + 重试；**本地特性零影响**（AI 通道故障不触达任何本地面——PRD §11 可用性 P0）。
- 会话态不落盘（spec L198）：消息列表 = lib/ai-panel 信号源模块级会话态（应用重启零残留）；「存为笔记」仅显式动作（§2.5 有值态）；清除会话按钮（会话管理——设计师面）。

### 2.6 面板落位与 Esc 层序（D7）与命令面板动作

- 落位（spec L155 D7 锁定）：右侧悬浮面板（阅读区）——**Esc 序表插位 = hitsPreview 之后**（shortcut-table.ts:58-68 终态序表 inNoteFind → hitsPreview → **aiPanel（本批插位）** → relatedPanel → captureOverlay 族）；closeTopLayer 链增项（四处同步义务：序表 + closeTopLayer + 头注历史 + 测试——批 1 C88 relatedPanel 插位先例同款）；overlayOpen 不入（非模态——relatedPanel「非模态不入 overlayOpen」先例 shortcut-table.ts:34 同口径）。
- 互斥组裁定（spec L155「入互斥组」）：AI 面板 = 阅读区右侧会话浮层族（relatedPanel 同族）——**与相关面板互斥**（开一关一——右侧重叠面板语义）；大纲/链接面板既有互斥面零触碰。机制面：lib/ai-panel.ts 信号源（开态）+ 互斥收敛经 setViewerPanel 族动作面编排单点（batch2 §1.3 setViewMode 互斥收敛先例——「动作语义收敛而非共享状态面触碰」ADR-003 动作层受控增项面第三例预登记；store.ts 增量 ≤10 行面——viewerPanel 联合类型 += 'ai' 或信号源承载二择，施工轮按 ADR-003 核定面执行——登记两案皆合规）。
- 双入口（spec L155 + OQ9 双入口族）：① 命令面板动作 ai.ask（§2.6 动作表）；② 阅读区按钮（ViewerEditor 动作行——note.attributes/note.related 按钮同族先例；topbar 零新增 D8 纪律——动作行非 topbar）。
- 命令面板动作定稿（bulk-pdf-plan 39 → 41 之一；≤3/批纪律达标——§6.5）：

| 动作 id | label | keywords | group | when 守卫 |
|---|---|---|---|---|
| ai.ask | AI 问答 | ['ai','问答','助手','提问','assistant','ask','chat'] | 动作（既有组零新组——分组折叠评审不触发 §6.5） | 恒可见（未配置态点击 = 引导态面板——EARS 引导态非错误） |

- P0 视觉纪律（spec L171）：禁紫青系配色与 sparkle/魔法棒类图标（P0-2 邻接 + AI 模板味识别点）；面板色彩 = 既有 surface/text/accent token 族（teal 体系零新 token——tokens 13 零触碰）；流式字符 = 纯文本渲染（零特效动效——禁弹跳缓动 P0-3，transform/opacity 两档既有）；阅读区 AI 入口 = 文本按钮「AI 问答」（**批 3 图标预算 = 零新增登记**——密度纪律 C84 全文本形态先例；icon-paths 29 名零触碰）。

### 2.7 EARS 技术映射（spec §9 C95 条款 L198）

| EARS 条款 | 技术映射 |
|---|---|
| If 用户未配置或未启用 AI 段，入口必须呈引导态而非报错 | §2.5 离线降级（引导态 + 前往设置）+ §2.3 ai:ask VALIDATION 数据面 |
| 首次启用必须披露「内容将发送至你配置的端点」 | 设置面首次 enabled 切换 = 确认对话框硬闸（披露文案 EARS 原文；§2.2 设置分区）+ 发送前预览面登记（可展开默认折叠——设计师面，architecture §5「发送前请求预览」口径） |
| When 用户提问，系统必须经原生 fetch+ReadableStream SSE 自解析流式渲染、可取消 | §2.3 main/ai-client.ts（Node fetch + getReader + TextDecoder 行缓冲自解析——零依赖）+ ai:stream 推送 + ai:cancel AbortController |
| 端点不可达/密钥无效/超时三分类错误+重试按钮 | §2.3 错误映射五 kind → 渲染层三分类语汇 + §2.5 错误态重试按钮 |
| 答案必须附来源笔记引用链接（点击定位，locateIntent 复用）；无来源必须明示「未检索到库内来源」、禁止编造 | §2.4 sources 流首推送 + locateIntent 复用 + 空来源明示文案 + 提示词禁编造条款 |
| 密钥必须 safeStorage 加密存 userData、渲染层永不见真实值 | §2.2 ai-secret.enc 专档 + toPublicConfig hasKey 派生面 + ConfigPatch.apiKey 传输面剥离登记（§8 终裁建议） |
| 对话内容默认会话态不落盘，「存为笔记」仅显式动作 | §2.5 会话态信号源 + note:create 显式动作面 |
| AI 面板必须按 D7 插位并入互斥组；禁紫青配色与 sparkle 图标 | §2.6 Esc 序表 hitsPreview 后插位 + relatedPanel 互斥 + P0 视觉纪律零新 token |
| 批级：ai-native 5 态（spec L182）/ 键盘全路径 / 960px | §2.5 五态表 + 面板键盘全路径（入口可达/Tab+方向键/Esc 焦点回还——批级 EARS）+ 右侧面板窄窗防御（960px 走查面） |

### 2.8 受保护基线影响与明确不做

- 受保护面影响：tokens 13（零新 token——既有族）；ipc-contract 59（三新频道通用断言自动入网 + 专属登记受控——C75 先例）；shortcuts 131（零触碰——AI 面板无快捷键面）；note-service 30（「存为笔记」= note:create 既有面零改动）。
- 明确不做：零内置模型/零向量库（红线——spec §3；Reor 归档教训）；零 AI 密钥入 config.json/.kbmeta（spec L91/L213 绝对清单）；零会话持久化（spec L198——存为笔记仅显式）；零「测试连接」按钮（范围控制——ask 即测试；批 3+ 议题登记）；零多端点配置（单端点面——baseUrl/model 单值；多提供商 = 批 3+ 议题）；零思源 Token 迁 safeStorage（既有明文面零触达——统一敏感段治理 = 批 3+ 议题 §8 披露）；零流式渲染入笔记主链（prd L197「流式渲染独立于笔记主链」——面板面独立）。

## 3. C96 AI 选区处理（摘要/扩写/翻译/自定义）

### 3.1 现状锚点

- 编辑态选区面（实读）：MarkdownEditor.tsx textarea selectionStart/selectionEnd（:82-83 insertAtCursor 同族；:387 el.value.slice(selectionStart, selectionEnd) 选区读取先例）；insertAtCursor（:76-89）；C108 斜杠菜单锚定先例（:346-347 editor-textarea-wrap position relative——浮层 textarea 底缘下挂零光标像素计算）。
- 阅读区选区面：ViewerEditor 渲染区 DOM 选区（window.getSelection——Chromium 内置；selectionchange/mouseup 事件面）。
- 写路径先例：C84 行内编辑 read-modify-write（batch2 §2.2——readNote fresh + updateNote mtime 乐观锁 + CONFLICT 族）；确认框族（MergeConfirmDialog/RenameConfirmDialog——Esc 序表锁定族先例 shortcut-table.ts:65-66）。
- C95 管线（§2.3）：ai:ask mode='selection' + ai:stream 流式 + ai:cancel——本特性零新频道复用。

### 3.2 选区动作菜单与触发面

- **触发**：编辑态 = textarea mouseup/selectionchange → 选区非空（selectionEnd > selectionStart）→ 菜单浮现；阅读区 = window.getSelection 非折叠选区（selectionchange/mouseup）→ 菜单浮现于选区矩形（range.getBoundingClientRect——DOM 内置面）。IME 守护：!e.nativeEvent.isComposing（C108 同族——组合期零触发，iter-5 §9-5 教训承接）。
- **锚定**：编辑态 = textarea 底缘下挂（SlashMenu :346-347 先例——零光标像素计算纪律继承；选区矩形在 textarea 内不可得 DOM 面）；阅读区 = 选区矩形锚定（getBoundingClientRect 可得）。
- **菜单项**（spec L156）：摘要 / 扩写 / 翻译 / 自定义指令——文本按钮（零图标密度纪律 §2.6）；自定义指令 = 菜单内联输入框（input + Enter 发送——零模态）。
- **状态机**（lib/selection-menu.ts 信号源——开态/动作态/结果态/落地态；iter-5 §9-6「已开 no-op + 代际守卫」组合承接：笔记切换/组件卸载代际++作废在途流——陈旧写入防御）：

| 态 | 行为 |
|---|---|
| 菜单开 | 动作四选（或自定义输入）；Esc 关（焦点回还——批级键盘全路径） |
| 发送中 | ai:ask mode='selection' 受理 → 浮层结果区流式渲染（delta 追加）+ 取消按钮（ai:cancel 复用） |
| 结果就绪 | 落地三按钮组显（插入为新笔记/替换选区/仅预览默认）+ 取消/重发面 |
| 落地 | 三态之一执行（§3.3）→ 菜单关；默认（未点落地）= 仅预览语义（关菜单即弃——零原文触碰） |

### 3.3 C95 管线复用与落地三态（EARS「默认不改原文」）

- 管线复用：ai:ask { mode:'selection', selectionText: 选区文本（阅读区 = selection.toString() 渲染文本面——非源码 Markdown，诚实登记；编辑态 = value.slice(selectionStart, selectionEnd) 源码面）, actionType, instruction }——提示词指令模板（main ai-client：summarize/expand/translate 中文指令词族——设计师/QA 可微调面登记；custom = 用户指令原文）。流式/取消/错误三分类全复用 C95 面（零新机制）。
- **落地三态**：
  - **仅预览（默认）**：浮层结果区展示（流式即预览——零写面）；关闭 = 弃（用户手动选区复制 = 自然面，零新频道——复制按钮面登记批 3+ 议题）；
  - **插入为新笔记**：note:create 既有面（body = 结果 Markdown + 来源披露首行词族；标题词族设计师面——「AI {动作} · {源笔记标题摘录}」候选面）；**原文零触碰**；
  - **替换选区（须显式确认——EARS 硬闸）**：确认对话框（MergeConfirmDialog 族先例）→ 编辑态 = textarea 选区替换（selectionStart/End + 合成替换——**合成逻辑外提 lib 纯函数**（applyTemplateInsert 码点合成同族手法——Array.from 码点口径防代理对切断；MarkdownEditor 增量 ≤30-50 行 + lib 外提，坑 #12 纪律）→ 替换后 = **草稿态**（用户经既有保存链显式提交——零即时写面，「默认不改原文」强化面）；阅读区 = 替换按钮禁用 + 披露「阅读区为只读，替换选区请进入编辑态」（零模式切换副作用——范围控制裁定）。写路径 = 既有草稿/note:update 链（mtime 乐观锁——C84 先例纪律天然承接）。
- **默认不改原文**（spec L199 EARS）三态语义核验：仅预览零写面；插入为新笔记零原文触碰；替换选区 = 显式确认 + 草稿态（非即时写）——三态全部用户显式动作承载，菜单开合/流式过程零笔记写。

### 3.4 Esc 层序与浮层纪律

- Esc 序表插位：**slashMenu 之后**（shortcut-table 终态序表浮层组末族——批 3 新插位登记；四处同步义务同款：序表 + closeTopLayer + 头注历史 + 测试）；overlayOpen 不入（非模态——slashMenu/hitsPreview 同口径）。
- 与 AI 面板共存：独立浮层（z 层级 + 焦点序天然隔离——C108 §5.5「菜单开态与相关面板/属性面板互斥：无冲突」先例登记核验项）；选区菜单与 C95 面板流式并行允许（requestId 多路复用 §2.3）。
- 焦点纪律：菜单开态编辑器焦点保持（SlashMenu 先例——键盘连续输入零劫持）；输入态 Esc 放行（quick-capture.ts:7-8 注册表放行先例同族）。

### 3.5 EARS 技术映射（spec §9 C96 条款 L199）

| EARS 条款 | 技术映射 |
|---|---|
| When 用户选区并触发动作（摘要/扩写/翻译/自定义指令），系统必须复用 C95 管线流式处理 | §3.2 触发面 + §3.3 ai:ask mode='selection' 复用（零新频道零新机制） |
| 结果落地三态：插入为新笔记/替换选区（必须显式确认）/仅预览 | §3.3 三态（note:create 既有面 / 确认对话框硬闸 + 草稿态 / 默认零写面） |
| 默认不得改动原文 | §3.3 三态语义核验（全显式动作；过程零写） |
| 批级：键盘全路径 / Esc 层序 | §3.4 序表插位四处同步 + 菜单键盘可达（动作选择/落地按钮 Tab+Enter） |

### 3.6 受保护基线影响与明确不做

- 受保护面影响：markdown-editor-paste 四案（MarkdownEditor 字面量族——碰撞预检义务 §0.4-③）；media-player 族（ViewerEditor 断言面预检）；shortcuts 131（零触碰）；note-service 30（落地写面全既有）。
- 明确不做：零阅读区替换选区（只读面禁用 + 披露——§3.3 裁定）；零即时写面（替换 = 草稿态——保存链显式提交）；零复制按钮频道（批 3+ 议题登记）；零选区菜单命令面板动作（选区触发 only——palette 预算零占用 §6.5）；零新图标（密度纪律）；零多轮会话（单轮选区处理——多轮归 C95 面板面）。

## 4. C109 网页剪藏快照

### 4.1 现状锚点

- 主进程抓取先例：link-fetcher.ts（Node fetch + FETCH_MAX_BYTES=1MB/FETCH_TIMEOUT_MS=10s constants 复用 + title/meta/favicon 正则提取 + 任何失败返回 null 手动降级先例 :1-3 头注）——C02 链接收藏元数据行为 = 本特性降级基线。
- 媒体本地化管线（C10 导入面）：media-service.ts 图片本地化命名 <noteId>-<n>.<ext>（:1-5）；SaveImagePayload 既有频道面（media:saveImage）。
- front-matter url 键既有：FrontMatter.url（types.ts——link 类型族既有字段；noteFingerprint 七字段含 url——siyuan-sync-planner 实读）。
- 渲染管线：react-markdown 既有（剪藏预览面复用——kbSafeUrlTransform 白名单坑 #8 纪律；iter-3 §9-4 pre 拦截三要点先例）。

### 4.2 剪藏数据来源边界裁定（零出网纪律承接——离线边界诚实设计）

- **边界定性**：剪藏 = 第五个用户显式触发对外网络行为面（既有四：思源同步/yt-dlp 引擎下载/链接条目抓取/C109 剪藏——architecture §5 清单 1「应用自身行为永不主动出网」纪律零违反：触发 = 用户输入 URL + 点击抓取/保存，应用零主动行为）。
- **数据来源设计**（任务书命题裁定）：首版数据来源 = **用户输入 URL 主面**（剪藏对话框 URL 输入——用户显式键入/粘贴；外部 Agent 经 MCP 投喂面 = 零（MCP 工具面零新增网络工具——只读优先纪律 + 零出网边界：MCP 进程不抓取）；系统剪贴板投喂面 = 登记为增强候选非首版（范围控制——剪贴板读取 = clipboard.readText 主进程面，批 3+ 议题）；本地 HTML 文件投喂面 = 零（首版仅 URL 面——文件选择器面登记批 3+ 议题））。
- **离线边界诚实设计**：无网络/端点不可达 → fetch 失败 → 降级 C02 元数据行为（§4.5）+ 披露「正文提取失败，已保留元数据」——**不丢内容**（用户输入 URL 与元数据必落笔记）不报错崩溃（EARS C109 原文）；剪藏 = 在线功能定性（用户显式触发面），离线下降级元数据笔记 = 首版诚实承诺（prd L199「首版支持常见文章结构，通用性不承诺」同族披露）。
- 媒体下载边界：clip:save 媒体本地化 = 用户点击保存触发的图片下载面（触发语义承接剪藏动作）；预览面零网络（§4.6 裁定——远程图在预览中呈现占位，下载仅发生于保存动作）。

### 4.3 clip:fetch / clip:save 频道设计（spec L104）

| 频道 | 向 | 载荷 | 语义 |
|---|---|---|---|
| clip:fetch（invoke） | renderer→main | in: { url: string }；out: IpcResult<{ sourceUrl, title, favicon?, bodyHtml?: string（原始 HTML——提取在渲染层，§4.4）, degraded?: boolean, degradeReason?: string }> | 用户触发抓取——URL 校验（scheme 白名单 http/https——URL 构造校验，危险协议阻断坑 #8 族；私网地址不拦截——单人本地工具语义，link-fetcher 现状同族诚实登记）+ fetch（FETCH_MAX_BYTES/FETCH_TIMEOUT_MS 复用）+ 元数据提取（title/favicon——link-fetcher 词族复用）；正文提取失败 → degraded=true + 元数据面（C02 行为） |
| clip:save（invoke） | renderer→main | in: { sourceUrl, title, favicon?, bodyMarkdown, degradedImages?: string[]（渲染层提取期已标记）}；out: IpcResult<Note> | 落笔记编排（§4.5）——create（url 键既有复用）→ 媒体本地化 → body 重写 update；失败保内容（URL/元数据必落） |

- 零新推送频道：clip 面为两 invoke（fetch 单发 10s 上限；save 编排 = invoke 等待——对话框忙碌态承载 §4.6）；升级路径登记：媒体本地化长等待暴露时 clip:progress 推送频道 = 批 3+ 议题（首版范围控制——import:progress 族先例不在首版启用）。

### 4.4 正文提取与 Markdown 序列化（两层分离——renderer/lib/clip-extract.ts 新模块）

- **层 1 DOM 遍历**（渲染层 DOMParser——Chromium 内置零依赖）：clip:fetch 返回 bodyHtml → DOMParser 解析 → 正文候选选择器优先级（article → main → [role=main] → body 兜底）→ 噪音剥离（script/style/nav/footer/aside/form/noscript——常见结构集）→ 产出 Block[] 结构数组（heading{level}/paragraph/lists{ordered,items}/link/image/code{lang}/blockquote/table/html 兜底段落——常见文章结构集，通用性不承诺诚实口径 prd L199）。
- **层 2 Markdown 序列化**（纯函数同文件导出——node 可单测）：Block[] → Markdown 字符串（标题 #/列表 -/链接 [text](url)/图片 ![alt](src)/代码围栏/引用 >/段落空行分隔；围栏闭合口径 = FENCE_RE 副本族登记 iter-3 §9-3 先例——代码内容含围栏行的闭合防御）；表格 = GFM 管道表（remark-gfm 渲染侧既有——序列化面手写）；html 兜底 = 原样段落（零丢失纪律——提取失败面降级 §4.5）。
- 测试面：序列化纯函数 node 单测（Block 数组→MD 算术——桌面推演镜像脚本纪律 §0.4-① 应用面）；DOM 遍历层 = rig/人工走查面（vitest node 环境无 DOMParser——登记缺口，test-plan 体例）。
- 思源兼容：剪藏笔记 = 普通 Markdown 笔记（body 无自定语法——零退化面零披露义务；同步引擎字节透传零触碰——siyuan 族 192 零影响）。

### 4.5 媒体本地化与降级（clip:save 编排）

- 编排时序（写序登记——坑 #1 纪律承接）：① notes.create（type='note'，meta.url=sourceUrl 既有键复用，title=页面标题（空 → URL 兜底词族），body=来源披露首行 + 提取 Markdown 原文（远程图 URL 暂存））→ 得 noteId + mtime 基准；② 逐图：扫描 body 远程图 URL（http/https 图片语法）→ fetch 下载（FETCH_MAX_BYTES/timeout 复用 + AbortSignal 贯穿）→ media-service.saveImage 面本地化（<noteId>-<n>.<ext> 命名既有）→ 收集相对路径；③ body 重写（远程 URL → 本地相对路径）→ notes.update（mtime 乐观锁——create 响应基准 fresh，写成功后 best-effort 重读基准纪律）。
- 单图失败降级：该图保留远程 URL + degradedImages 数组披露（**不丢内容**——正文文本完整，图引用退化远程面；状态栏披露「N 张图片未能本地化，已保留原始链接」）。
- 降级笔记（degraded=true 面）：body = 来源披露 + 元数据（标题/URL/抓取时间）+「正文提取失败，已保留元数据——可手动编辑补充」披露文案；笔记创建必成功（EARS 不丢内容不崩溃）。
- front-matter 面核验：type/title/tags/url/favicon/createdAt/updatedAt 全既有键（**零新键——OQ7 面零触发**）；favicon 既有键（link-fetcher 提取面——有则携带）；tags 零自动打标（范围控制）。

### 4.6 剪藏对话框（模态 + 任务锁）

- 形态（spec L157）：模态（URL 输入 + 预览 + 保存三段）；overlayOpen 登记（模态族）；Esc 序表插位 = **importDialog 之后**（模态组末新插位——批 3 登记面，四处同步义务）；任务锁语义 = fetch/save 进行中不关（importDialog/backupDialog「锁定」族先例 shortcut-table.ts:60 序表 + tagsManage/renameConfirm「执行中不关」:63-65 同族口径）。
- 入口（D8 topbar 零新增纪律）：① 命令面板动作 clip.open（§6.5 动作表——palette 预算第二枚）；② LinkCollector 既有面板旁路按钮（既有区域面——「剪藏快照」入口词；topbar 零新增兑现）。
- 预览面零网络裁定：预览 = 提取结果 Markdown 渲染（react-markdown 既有管线——iter-3 §9-4 口径承接）；**远程图在预览中 = 占位/去记号文本呈现**（零预览网络面——下载仅发生于保存动作 §4.2 边界）；设计师面定稿占位词族。
- 状态披露：抓取中（按钮 loading + 锁）/ 成功（预览就绪 → 保存）/ 失败（降级面 + 披露文案 + 重试按钮——重试 = 重新 fetch）。

### 4.7 EARS 技术映射（spec §9 C109 条款 L200）

| EARS 条款 | 技术映射 |
|---|---|
| When 用户触发剪藏（用户显式网络行为），系统必须将正文级内容存为 Markdown 笔记（含来源链接；媒体本地化复用 C10 导入管线） | §4.2 边界（用户显式触发）+ §4.3 clip:fetch/save + §4.5 编排（meta.url 既有键 + media-service 本地化面） |
| If 正文提取失败，系统必须降级为既有 C02 元数据行为并披露、不得丢内容不得报错崩溃 | §4.3 degraded 面 + §4.5 降级笔记（元数据必落 + 披露文案）+ link-fetcher 失败返回 null 先例纪律 |
| 首版仅承诺常见文章结构（文案诚实披露） | §4.4 常见结构集 + 对话框披露文案 + prd L199 口径承接 |
| 批级：模态 overlayOpen + 任务锁 + 键盘全路径 | §4.6（Esc 序表 importDialog 后插位 + 锁族先例 + 对话框键盘可达） |

### 4.8 受保护基线影响与明确不做

- 受保护面影响：siyuan 族 192（零触碰——剪藏笔记普通 body 字节透传）；note-service 30（create/update 既有面零改动）；media-player 族（零触碰——媒体面零新增）；ipc-contract 59（两新频道通用断言自动入网 + 专属登记）。
- 明确不做：零 MCP 侧网络工具（只读优先 + 零出网——§4.2）；零系统剪贴板/本地文件投喂面（批 3+ 议题登记）；零 clip:progress 推送频道（首版 invoke + 忙碌态——升级路径登记）；零浏览器内嵌渲染（WebContents 剪藏面 = 范围外——DOMParser 提取面首版）；零 PDF/Office 剪藏（解析库红线 spec §3）；零全文快照承诺（正文级——常见结构集诚实口径）。

## 5. C102 全局收集窗（托盘 + 独立小窗）

### 5.1 现状锚点

- 单实例锁（实读）：main/index.ts:347 requestSingleInstanceLock + :351-356 second-instance 聚焦主窗（endgame 总账「单实例锁下第二实例秒退」教训面——次级窗口 = 同进程 BrowserWindow，**不得起第二实例进程**，spec L201 EARS 原文）。
- 主窗生命周期：createWindow :265-344（minWidth 960 :279 / close 握手 :320-335 C75 面 / closed 复位 :337-343）；before-quit MCP 回收族 :464-469。
- C44 收件箱语义（复用基线）：store.captureFragment（pickDailyNote 精确匹配 INBOX_TITLE → readNote fresh + appendCaptureLine + updateNote mtime 乐观锁 / createNote 首建 → refreshNotes → statusMessage「已收集」/失败 statusMessage error + return false 输入保留）；quick-capture.ts 纯函数（captureLine/appendCaptureLine/INBOX_TITLE='收件箱' :16）；QuickCaptureOverlay.tsx 51 行（非模态浮层——应用内 Ctrl+J 面既有）。
- watcher 泵：captureFragment 写 → vault-watcher → kb:changed → 主窗 store.refreshNotes 自动回流（C44 既有面——数据一致性零新机制）。

### 5.2 托盘面设计（main/tray-window.ts 新模块——主进程原生能力）

- **Tray 图标**（零依赖面）：仓库零既有图标资源（electron-builder.yml 实读——「无自定义图标」注释 + win.signAndEditExecutable:false；build/ 仅 installer.nsh）→ **vendored PNG base64 常量**（main/tray-icon.ts——代码级 vendoring：icon-paths path 常量 vendoring 先例同族，红线不破；nativeImage.createFromDataURL 消费——Electron 内置 API）；图形 = teal 单色几何形（收件箱/托盘语义——#0d9488 族 token 同源色值；P0：零 emoji 零紫粉；16×16/32×32 双档——高密度屏适配）；视觉质量走查 = rig 面登记。
- **Tray 行为**：左键点击 = 切换收集窗（显隐——§5.3）；右键菜单（Menu.buildFromTemplate——Electron 原生）：打开收集窗 / 显示主窗口 / 退出（app.quit()——isQuitting 既有面承接，before-quit 清理链零改动）。
- **托盘失败降级**（EARS C102「托盘注册失败，系统必须降级路径+披露（平台差异）」）：Tray 构造 try/catch → 失败 = 降级路径（全局快捷键 §5.4 + 主窗 C44 既有 Ctrl+J 入口仍可用——收集能力不中断）+ 披露（主窗在位 → 状态栏披露；主窗未起 → console.error 启动日志面）；Windows 平台 Tray API 稳定面（降级为防御登记非预期常态）。
- 生命周期：Tray 随 app 进程（whenReady 后创建一次）；主窗 close 退出语义**零变化**（C75 握手面零触碰——托盘不改退出语义；「主窗关闭最小化到托盘常驻」= 批 3+ 议题登记，本批零范围扩张——诚实披露：托盘服务态 = 应用非前台（最小化/后台）态）。

### 5.3 次级 BrowserWindow 设计（同进程 + preload 复用 + mode 分支）

- **窗口面**：createCaptureWindow()（main/tray-window.ts——零起第二进程：requestSingleInstanceLock 既有面 :347 零触碰）；尺寸 420×320（轻记录小窗——设计师面可调）；frame: true（小标题栏——系统关闭按钮面承接，零自定义 close 握手——C75 面主窗专属不扩展）；skipTaskbar: true（托盘族窗口语义——任务栏按钮重复抑制）；resizable: false（轻记录窗定性）；位置 = 屏幕居中（Electron 默认——零位置持久化 §5.5）。
- **渲染面（零构建链改动裁定）**：复用同一 renderer bundle + URL query mode 分支（?mode=capture——location.search 判定；App.tsx mode 分支 → CaptureWindow 模式组件）——electron-vite 三入口配置零改动（vs 独立 HTML 入口案：构建链改动面否决理由登记）。preload 复用（同 preload/index.js——window.kb 面可用；contextIsolation 同主窗配置）。
- **组件面**：CaptureWindow 模式 = 单输入 textarea（autofocus——QuickCaptureOverlay :19-23 先例）+ Enter 提交 + Esc 关窗（自有 keydown 面——独立窗口零主窗 shortcut-table 触达；「输入态 Esc 放行」注册表口径不适用——独立窗口自管）+ 状态披露行（「已收集」/失败文案——statusMessage 词族同源）+ 「打开主窗口」旁路链接（shell 面？——零：主窗在位则 focus，不在位则创建——主进程动作经 IPC？裁定：旁路 = window.close() 后 Tray/快捷键再开主窗零复杂化——或零旁路（Tray 菜单「显示主窗口」承载）——**裁定：零旁路**，Tray 菜单承载主窗唤回，收集窗保持极简）。
- **提交逻辑复用（零新逻辑面）**：Enter → store.captureFragment(text) 既有动作直用（C44 同函数——收件箱追加语义/幂等追加 EARS「幂等追加收件箱语义（C44 复用）」兑现；失败 return false → 输入保留红线 :5-6 先例同口径）；成功 → 输入清空保持焦点（连续录入心智 UNCLEAR-5 先例）+ 披露行「已收集」。
- 窗口关闭语义：关闭 = destroy（未提交输入即弃——§5.5 会话态边界诚实登记）；closed 清理（tray-window 模块级引用置 null——重开净态）。

### 5.4 全局快捷键面

- 机制：globalShortcut.register（Electron 内置——系统级全局快捷键面，C23 应用内快捷键体系零触碰：shortcuts.ts/ShortcutsConfig 零改动——系统级与应用级两平面分立裁定登记）。
- 键位：**固定键常量**（CAPTURE_WINDOW_ACCELERATOR——建议 'CommandOrControl+Shift+Space' 候选面；施工轮核定：globalShortcut.isRegistered 冲突预检义务 + 与既有系统热键避让；零配置面扩展——用户自定义键位 = 批 3+ 议题登记，范围控制）。
- 行为：注册成功 = 切换收集窗（同 Tray 左键语义）；注册失败（冲突/平台）= 降级披露（状态栏/console——Tray 主入口仍在，EARS 降级纪律同族）；unregister 时机 = before-quit（生命周期对称——main/index.ts 既有 quit 链增项）。

### 5.5 会话态/持久化边界与数据一致性（任务书命题显式裁定）

| 面 | 边界裁定 |
|---|---|
| 输入草稿 | **会话态**——组件 state；关窗即弃（零落盘；「失败保输入」= 提交失败输入保留 EARS 面承接，关窗语义独立登记——轻记录窗定性诚实披露） |
| 已提交内容 | **落盘**——收件箱笔记（captureFragment 既有写路径：NoteService 原子写 + mtime 乐观锁；首建 createNote/追加 updateNote） |
| 窗口开合态/位置 | **会话态**——零持久化（每次开启重建居中；PREFS_VERSION 零 bump 兑现 §0.1） |
| 托盘态 | **app 进程生命周期**——零持久化 |
| 与主窗数据一致性 | **watcher 既有泵零新面**：收集窗写收件箱 → vault-watcher → kb:changed → 主窗 store.refreshNotes 自动回流（C44 同款链路——零一致性新机制）；收集窗自身零笔记列表展示（纯输入面——一致性面零复杂度） |

### 5.6 EARS 技术映射（spec §9 C102 条款 L201）

| EARS 条款 | 技术映射 |
|---|---|
| When 应用非前台，托盘图标与独立小窗必须可收集（同进程次级 BrowserWindow——不得起第二实例进程，单实例锁纪律） | §5.2 Tray + §5.3 次级窗口（:347 锁面零触碰；同进程 BrowserWindow；mode 分支复用 bundle） |
| When 收集提交，系统必须幂等追加「收件箱」语义（C44 复用）；失败保输入 | §5.3 captureFragment 既有动作直用（追加语义/失败输入保留 :5-6 先例） |
| If 托盘注册失败，系统必须降级路径+披露（平台差异） | §5.2 try/catch 降级（快捷键 + C44 既有入口兜底 + 披露面） |
| 批级：单实例锁纪律 / 键盘全路径 | §5.1-5.3（锁面零触碰；输入框 autofocus + Enter/Esc 全键盘） |

### 5.7 受保护基线影响与明确不做

- 受保护面影响：ipc-contract 59（**零新频道**——通用断言零触发；C44 复用频道既有）；shortcuts 131（零触碰——globalShortcut 独立平面）；note-service 30（captureFragment 既有链）；main/index.ts 增量面（Tray 创建/unregister 接线 + 次级窗口工厂——增量 ≤40 行面，模块外提 tray-window.ts 承载）。
- 明确不做：零最小化到托盘常驻（批 3+ 议题——§5.2 披露）；零全局快捷键自定义配置面（固定键常量——批 3+ 议题）；零收集窗位置/大小持久化（会话态 §5.5）；零收集窗笔记列表/历史面（纯输入面——主窗承载）；零主窗 close 握手语义改动（C75 面零触碰）；零第二实例进程（EARS 硬约束——同进程次级窗口）。

## 6. 议题落位裁定建议（五节——编排者核定面）

### 6.1 议题 1：related-notes-service 双源落位（OPEN-DECISIONS L20）

- **在册现状**：OPEN-DECISIONS L20（2026-12-24 编排者裁定在册）——「批 3 C94 轮双端同源落位（架构师建议）；C-17 snippet 去记号同载批 3」；批 1 handler 直调纯函数现状 + 冷构建成本 §4.3 第 5 点承接（面板打开动作 + loading 态）。
- **裁定建议：双层拆分——「同源层」批 3 C94 落地，「增量缓存服务层」批 3 不落位（登记 + 升级路径）**。
  - 同源层（落地）：get_related handler 直调 shared/related-notes buildRelatedIndex/scoreRelated（§1.2）——**双端同源由 shared 纯函数承载**（EARS C94 原文「shared 纯函数复用」；C49/C66 先例证纯函数 = 同源机制本体；main note:related 与 MCP get_related 同函数同输出零漂移）。
  - 缓存服务层（不落位）：core/related-notes-service.ts 增量缓存服务批 3 不建。理由五条：① 冷构建成本 = 批 1 已裁定承接面（loading 态承接；MCP 侧只读工具单次冷构建可接受——10k 级 tokenize CPU 成本 §1.5 披露）；② MCP 侧缓存失效无跨进程协议（MCP 零 watcher——应用侧并发写陈旧窗口；mtime 新鲜度检查 = 逐篇 stat 热点路径冲突 spec §10「新功能默认不入热点路径」纪律）；③ 服务落位成本（新 core 服务 + 测试 + main watcher 接线 + MCP 装配）超出「工具面补强」特性边界（E=4 预算）；④ 施工序饱和（批 3 五特性 E 合计 25 + 议题五节 + 三搭载面）；⑤ iter-4 §9-3「不落地+登记+升级路径」裁决法先例族（多重硬约束叠加裁定方法）。
  - 升级路径登记：批 4+ 若真实库规模暴露 get_related/面板延迟 → 独立轮建服务（设计面预登记：main 侧 watcher 失效链 + MCP 侧 mtime 新鲜度双模；RelatedIndex.builtAt 既有字段 = 构建时刻披露面已备）。
- **OPEN-DECISIONS L20 处置建议（归编排者）**：「批 3 C94 轮双端同源落位」语义精确化 = 纯函数同源落位（批 3 C94 兑现）；增量缓存服务另立行（Resolves When = 批 4+ 触发轮）——就地更新或追加行归编排者铁律面。

### 6.2 议题 2：C-17 snippet 去记号（OPEN-DECISIONS L20 编排者已裁同载批 3）

- **现状**：检索 snippet（search/index.ts:225-244 生成——±60 字符 SNIPPET_RADIUS）含 Markdown 记号（链接语法/强调/行内代码/图片语法）；渲染层消费点 = ItemList 搜索行（snippet 12 处引用实读）+ SearchBar/advanced-filter/summary-view 词族。
- **设计（批 3 搭载——编排者 2026-12-24 已裁同载，本表面设计）**：shared/preview-text.ts += stripSnippetMarks(text) 纯函数（extractPreviewText 同族词族清洗口径子集：链接取锚文本/行内代码剥记号留文本/强调剥记号留文本/图片语法剥记号——约 20 行；批 2 §8.6 P2-3「extractPreviewText 同族纯函数 ~20 行；索引层零触碰」技术面认可口径承接）；消费点 = ItemList 搜索行渲染层应用（snippet 显示前剥离）。
- **纪律**：索引层零触碰（search/index.ts snippet 生成零改动——热路径纪律；MCP search_knowledge snippet 输出零变化——契约面零波及）；测试面 = preview-text.test 受控增项（新函数断言——21 → N 当轮实跑）+ ItemList 结构断言碰撞预检（item-list 族 4+4 案预检义务）。
- **载体建议（归编排者核定）**：批 3 施工序饱和（五特性满容量）——载体 = 任一迭代缓冲搭载（建议 C109 或 C102 迭代——成本近零非阻塞；或编排者独立小搭载裁定——C-17 同族 P2-3 先例口径「成本近零非阻塞」）。

### 6.3 议题 3：HeadingInfo lineIndex 升级路径（iter-4 §3-① 三重硬约束遗留）

- **在册现状**：iter-4 §3-①——headings.test 全对象 toEqual 形状（mk() 4 键构造）+ shared 零 renderer import 层向硬约束 + 授权清单外，三重叠加不落地；片段边界由 shared extractHeadingLines 自足承载（口径镜像）；升级路径「批 3+ headings shared 迁移轮（lineIndex + headings.test 受控更新走编排者授权）可一并处置」。
- **批 3 消费面核验（本设计轮实读）**：C94（工具面零 headings 消费）/C95（AI 面板零）/C96（选区 = selectionStart/End 字符偏移面 + DOM 选区 toString——零 lineIndex 消费）/C109（剪藏零）/C102（收集窗零）——**批 3 零 lineIndex 消费方**。
- **裁定建议：批 3 不排期迁移**（零消费方 + 施工序饱和——iter-4 §9-3 裁决法族）；**迁移轮设计面预登记**（未来轮消费）：五步 = ① renderer/lib/headings.ts → shared/headings.ts 模块迁移（纯文本解析零 DOM——shared 可达性天然成立；ipc-contract 层向断言零冲突）；② HeadingInfo += lineIndex: number（构建单点填充——ATX=标题行/Setext=段落起始行口径，batch2 §4.4 语义保留）；③ headings.test 随迁 + 全对象 toEqual 受控更新（**编排者授权链**——iter-4 三重约束之授权面解法）；④ 双侧归一细化落地（议题 4b 同轮——normalizeHeadingText 单源可达后 resolveBlockAnchor 消费）；⑤ import 面改址（大纲/折叠/目录消费面 + block-embed 消费面——grep 三族预检义务）。触发条件 = 真实消费方出现（块级消费者/大纲增强需求）或批 4+ 编排者治理排期。

### 6.4 议题 4：双源漂移两枚（iter-5 §3-⑥ / iter-4 §3-③）

- **4a BUILTIN_DESCRIPTIONS/customSummary 副本**（实读核验）：TemplateDialog.tsx:20-24 BUILTIN_DESCRIPTIONS + :27-31 customSummary（未导出）；SlashMenu.tsx:30-36 + :38 同语汇同口径副本（头注 :23「摘要词族承载登记」自证漂移面）——模板摘要词族双副本（文案变更须双处同步）。
  - **迁移设计**：单源化 lib/templates.ts（模板域模块——BUILTIN_TEMPLATES 同族）：export BUILTIN_DESCRIPTIONS + export customSummary（纯函数迁移——模板域语义归属）；TemplateDialog/SlashMenu 改 import（两文件 import 面改址——零行为变化）。测试面：templates.test（17 案）零断言碰撞预检（named import 面——iter-5 §9-3 三族法）；SlashMenu/TemplateDialog 组件断言面预检（template-slash 14 案零形状锁核验义务）。
  - **裁定建议**：批 3 小型搭载可做（成本近零——导出移置约 15 行 + 两文件 import 改址；与 C-17 同族「双源漂移治理小搭载」——编排者可否合并裁定同载）；非阻塞（不做则批 4+ 登记）。
- **4b normalizeHeadingText 双侧归一**（iter-4 §3-③）：细化前提 = headings.ts 单源 shared 可达——依赖议题 3 迁移轮。**裁定建议：批 3 不排期**（与议题 3 同轮处置——迁移轮设计面 §6.3 已含第④步）；批 3 现状口径（trim 全等 + 首匹配）零变化零回归（headings 34/block-anchor 16 绿自证）。

### 6.5 议题 5：命令面板 39 顶格（batch2 §6.5 零余量预警）

- **批 3 动作预算盘点（本设计轮定稿）**：ai.ask（C95——§2.6 表）+ clip.open（C109——§4.6 入口）= **2 枚**；C94（设置面零动作）/C96（选区触发 only——§3.6 明确不做）/C102（托盘+快捷键平面——§5.7 零 palette 动作）= 零枚。
- **裁定**：2 ≤ 3——**每批新增动作 ≤3 纪律达标，分组折叠评审不触发**（batch2 §6.5「批 3 >3 动作须分组折叠评审」条件未 met）；group 归属 = 既有「动作」组（零新顶层组——面板顶层组 ≤5 认知负荷红线零触碰）。
- **受控更新面**：bulk-pdf-plan.test 计数守护 39 → 41（第三触发族体例——describe 标题前插条目 + it 标题 + toHaveLength(41) + 行注释，iter-5 §9-4 直接援引）；commands.ts 头注增量行两枚（批 2 体例 :23-25 先例）；contract-guards 限额断言面联动复核（batch2 §6.5 QA §6-8 建议采纳——施工轮核验项登记）；动作定义表（id/label/keywords/group/when）= §2.6 表 + clip.open 表如下：

| 动作 id | label | keywords | group | when 守卫 |
|---|---|---|---|---|
| clip.open | 剪藏快照 | ['剪藏','网页','快照','抓取','clip','snapshot','web'] | 动作 | 恒可见（对话框自带 URL 输入——无选区/笔记前置） |

- 顶格预警延续：41 动作后批 4（C100/C99/C101/C105/C106）预算再核——批 4 派发前评审面（batch2 §6.5 预警链延续登记）。

## 7. IPC / 工具 / 存储受控登记面（批 3 终版）

### 7.1 新增频道全列登记（批 3 五枚：ai 三 + clip 两）

| 列 | ai:ask / ai:cancel / ai:stream | clip:fetch / clip:save |
|---|---|---|
| 频道名 | ai 域三枚（ai:ask/ai:cancel invoke + ai:stream 推送——第 8 条推送频道；命名合规 domain:verb 正则 :37 断言面） | clip 域两枚（invoke） |
| 载荷 | §2.3 表（AiAskPayload/AiCancelPayload/AiStreamEvent 类型面——shared/ipc.ts 受控登记） | §4.3 表（ClipFetchPayload/ClipSavePayload/ClipFetchResult 类型面） |
| 返回 | ai:ask = IpcResult<{requestId}>；ai:cancel = IpcResult<void>；ai:stream = 推送无信封 | IpcResult<ClipFetchResult> / IpcResult<Note> |
| 错误面 | VALIDATION（未配置/载荷非法）+ 流内 error 面（五 kind §2.3） | VALIDATION（URL 非法）+ INTERNAL（抓取/保存失败——降级面走 ok 信封 degraded 字段） |
| preload | aiAsk/aiCancel 白名单 + onAiStream 推送订阅（取消订阅函数先例） | clipFetch/clipSave 白名单 |
| 主进程 | ipc-handlers ai 域登记（ai-client 编排）+ 推送 broadcast | ipc-handlers clip 域登记（clip 编排） |
| 测试登记 | ipc-contract 通用断言自动入网（三频道）+ 专属受控登记断言（C75 先例形态） | 同左（两频道） |

### 7.2 类型面变更登记（非新频道同表受控）

| 变更 | 位置 | 性质 |
|---|---|---|
| McpConfig += allowWrites?: boolean | shared/types.ts:113-119 | 只增可选（零键增量——缺省 true 现状） |
| AppConfig += ai?: AiConfig（第十二段）+ AiConfig 接口 | shared/types.ts:231-260 族 | 只增可选段（window/templates/backup 三段先例） |
| ConfigPatch.ai += { baseUrl?/model?/enabled?/apiKey? } | shared/ipc.ts ConfigPatch 面 | 只增（apiKey = IPC 传输面字段——main 剥离不落 config 登记 §2.2） |
| AiStreamEvent/AiAskPayload 等类型导出 | shared/ipc.ts | 只增 |
| ToolContext += summaries?/storage?/writeToolsEnabled? | src/mcp/server.ts:31-44 | 只增可选（坑 #12 可选键条件增纪律） |
| RelatedItem 零变化 / SummaryCacheEntry 零变化 | shared + core | 零触碰（既有形状复用） |
| Note/NoteListPayload/FrontMatter | shared | **零变化**（批 3 零载荷扩展——C109 复用既有 url 键） |
| 常量追加段：AI_RAG_TOP_K/AI_MAX_QUESTION_CHARS/AI_FIRST_BYTE_TIMEOUT_MS/CAPTURE_WINDOW_ACCELERATOR/tray 图标常量 | shared/constants.ts 末尾追加段 + main/tray-icon.ts | 只增（追加段体例） |

### 7.3 逐特性既有频道复用清单（零新增佐证）

| 特性 | 复用频道 | 说明 |
|---|---|---|
| C94 | config:get/config:set（mcp 段扩展载荷）+ mcp:start/stop/status（重启面） | 零新频道；MCP 侧工具注册零频道面 |
| C95 | config:get/config:set（ai 段）+ note:create（存为笔记）+ locateIntent（渲染层既有模块零 IPC） | 三新频道为 §7.1 登记面；余零新增 |
| C96 | ai:ask/ai:cancel/ai:stream（C95 频道复用 mode='selection'）+ note:create（插入新笔记）+ note:update（草稿链替换） | 零自有新频道 |
| C109 | clip 两频道（§7.1）+ media:saveImage 词族面（本地化——或 main 内编排直调 media-service，施工轮择一登记）+ note:create/update | 零额外新频道 |
| C102 | note:create/note:read/note:update（captureFragment 既有链）+ kb:changed（watcher 泵） | **零新频道**（spec L108「C102（note:create 复用）」兑现） |

### 7.4 频道总数与推送面声明

- 频道总数 **84 → 89**（实测基线 84 口径披露见 §0.2——批 2 §7.4「82→83」勘正建议归编排者）；推送频道 7 → **8**（ai:stream——spec L103 锁定兑现）；architecture §2 IPC 契约面台账更新义务归编排者。
- MCP 面：工具 14 → 17（§1.2）；ToolContext 可选扩展（§7.2）；tools/list 稳定面（权限开关 = 调用期拒绝非列表过滤 §1.3）。

### 7.5 存储面登记（spec §6 批 3 行兑现）

| 存储 | 路径 | 结构要点 | 写权限/容错 |
|---|---|---|---|
| config ai 段 | userData/config.json | {baseUrl?, model?, enabled?}——**密钥不在此**（spec L133 锁定） | ConfigStore 四纪律 + validateAiPatch 保存期闸 |
| config mcp 段扩展 | userData/config.json | allowWrites?: boolean（零键增量缺省 true） | 同上 |
| AI 密钥密文 | userData/ai-secret.enc | safeStorage 密文单档（§8） | main/ai-key-store 独占写；原子写 + 损坏隔离 *.corrupt-<ts> + 清除披露；不入备份白名单（userData 面天然） |
| 剪藏笔记 | notes/*.md | type='note' + meta.url 既有键复用（**零 front-matter 新键——OQ7 零触发**） | NoteService 既有写路径（原子写/mtime 乐观锁/穿越防护） |
| 剪藏媒体 | media/images/ | <noteId>-<n>.<ext> 命名既有（media-service 面） | 既有管线零改动 |
| prefs.json | .kbmeta/prefs.json | **批 3 零新键零 bump**（PREFS_VERSION=3 不动） | PrefsService 独占写零触碰 |
| .kbmeta/summaries/ | .kbmeta/summaries/ | 零新结构（get_summaries 只读消费既有缓存面） | SummaryService main 独占写不变 |

## 8. OQ4 复核结论（safeStorage vs userData 终裁建议——实现面核验）

- **复核结论：OQ4 代理裁定（Electron safeStorage + 默认关闭 + 发送前披露）实现面复核通过，终裁建议 = safeStorage 主案确认**（OPEN-DECISIONS L11「待用户复核」状态延续——用户否决时影响 ≤2 特性契约且不改核心流程 = 小改面，spec 尾注口径）。
- 实现面核验四条（本轮源码实读支撑）：
  1. **API 可达性**：Electron 33 safeStorage（isEncryptionAvailable/encryptString/decryptString）内置——零依赖红线不破（architecture §1.1 Electron 33.4.11 能力面「Tray/safeStorage/node:crypto/MediaRecorder 均为内置能力」spec §4 锁定行互证）；Windows 10+ 平台 = DPAPI 后端（per-user 加密——**跨用户账户不可解密面诚实登记**：密钥档绑定当前 Windows 用户，多用户机器他账户读不到 = 安全属性非缺陷）。
  2. **存储位置终裁**：专档 userData/ai-secret.enc（**否决 config.json 敏感段案**）——理由：① config.json = 文本 JSON + .bak 上一版（密钥入内 = .bak 密钥副本面 + 文本配置混二进制污染）；② 专档单一职责（损坏隔离不影响配置面）；③ spec L91 原文「经 Electron safeStorage 加密后落 userData」语义直读（userData 位置锁定，文件形态设计自由度）。原子写 tmp+rename + 损坏隔离 *.corrupt-<ts> + 密钥清除披露（重进密钥）——prefs-service 隔离惯例族 userData 面应用。
  3. **渲染层永不见真实值**（思源 Token 脱敏先例同构）：toPublicConfig 派生面 ai.hasKey 布尔（config-store.ts 先例「真实 Token 只存在于主进程内存与磁盘，永不回渲染层」口径承接）；ConfigPatch.apiKey = IPC 传输一次性载荷（思源 Token 同族先例——输入即送 main，main 加密落档，永不回传渲染层）；「省略=保持、空串=清除」语义沿思源先例（ipc.ts:303-307）。
  4. **降级面诚实登记**：isEncryptionAvailable() false（Linux keyring 不可达面——本产品平台 Windows 10+ 为防御登记非预期常态）→ 会话内存密钥（进程生命周期）+ UI 披露「系统加密不可用，密钥仅本次会话有效」——零静默降级。
- **与思源 Token 现状对比披露**：思源 Token = config.json 明文（既有面零触达）；AI 密钥 = safeStorage 静态加密（**优于思源现状**）——统一敏感段治理（思源 Token 迁 safeStorage）= 批 3+ 议题登记（本批零范围扩张；CHANGELOG 披露面归 Phase 4）。
- **发送前披露交互确认**（OQ4「默认关闭与披露交互确认」面）：首次 enabled 切换 = 确认对话框硬闸（EARS 文案「内容将发送至你配置的端点」）+ 发送前预览面（可展开默认折叠——architecture §5「发送前请求预览」口径；设计师面定稿）+ 来源卡即显（§2.4 sources 流首）三层；默认关闭 = AiConfig.enabled 缺省 false（§2.2）。

## 9. 施工序建议（依赖链披露）

- **建议序 = spec/prd L234 锁定序维持：①C94 → ②C95 → ③C96 → ④C109 → ⑤C102**（零调整——依赖链核验通过披露如下）。
- 依赖链核验：C94 数据源依赖批 1 C88/C92 已就绪（shared 纯函数 + core 服务实读在位——§1.1 锚点）且**零依赖批 3 内其他特性**（MCP 面独立进程——先行落地 = 双端同源回环测试纪律首批兑现，spec L259「批 3 起必测」）；C95 独立（config/safeStorage/SSE/面板全自建面）；**C96 硬依赖 C95**（管线复用 mode='selection'——③ 在 ② 后序满足）；C109 独立（link-fetcher 先例复用——与 C95/C96 零耦合）；C102 独立（C44 既有复用——零批 3 内依赖）。
- 风险面披露：C95/C96 为本批最重（E=6/4——SSE 自解析 + safeStorage + 三频道为批 3 技术风险峰值面）；中段位（②③）前后各有 C94（低风险先行——纯函数复用面）与 C109/C102（独立面缓冲）——风险爬坡曲线平缓；C109 提取质量风险（prd C=50%）置 ④ 留 C94/C95 经验缓冲。
- 搭载面载体（归编排者核定）：C-17 snippet 去记号（§6.2）+ 议题 4a 模板摘要词族单源化（§6.4）= 两个成本近零小型搭载——建议载体 = C109 或 C102 迭代缓冲面（或编排者独立小搭载裁定；两者同族「双源治理小搭载」可否合并一轮归编排者）。
- 每迭代一特性一提交+推送纪律 + 受保护基线零弱化逐迭代门禁（批 2 先例体例）。

## 10. 性能预评与索引面落位（architecture §3 六维框架）

### 10.1 六维预评（逐特性）

| 特性 | 数据量 | 渲染 | IPC | 索引 | 内存 | 启动 | 总评 |
|---|---|---|---|---|---|---|---|
| C94 | get_related 冷构建 O(n·tokens) CPU（listAll 既有读零新增磁盘面）；get_summaries O(k) 缓存读；get_vault_stats readdir 级 + 可选 stat 遍历（显式启用） | 零渲染面（MCP 独立进程——应用零感知） | config:set mcp 段既有 | 零触碰（只读消费 ensureFresh 既有） | MCP 进程独立（应用主进程零增量） | 零 | 局部 |
| C95 | RAG 检索 = search.search O(top-k) 既有面（万条 <1s 验收线零退化——search-service.ts:141-149） | 流式渲染独立笔记主链（prd L197） | 三频道（ask 低频用户动作；stream 推送 chunk 泵） | 零触碰（只读） | 会话消息列表 KB 级（信号源） | 零（按需装配） | 局部 |
| C96 | 选区读取 O(选区) + 合成 O(body) 纯函数 | 浮层结果区（流式追加） | 复用 C95 三频道零新增 | 零触碰 | 信号源瞬态 | 零 | 局部 |
| C109 | fetch 1MB/10s 上限既有常量；提取 O(HTML)；媒体本地化 N 图下载（用户触发面忙碌态披露） | 剪藏对话框临时面（主窗渲染零影响） | 两 invoke | 零触碰 | DOMParser 临时 | 零 | 局部 |
| C102 | Tray/次级窗一次性创建（main 面毫秒级）；captureFragment 既有零新计算 | 收集窗极简面 | 零新频道 | 零触碰 | 窗口级 | 启动面一次性 Tray 创建（毫秒级登记） | 局部 |

- **批 3 零新增缓存/索引面声明**：零新 .kbmeta 目录（summaries 只读消费）；零索引版本变化；零 persist 面变化；ai-secret.enc = userData 面（非库内——§7.5）。
- 热路径三线零触碰（spec §10）：listAll 全量读（C94 get_related/get_vault_stats 经 listAll = 既有读路径复用零新频率——MCP 独立进程调用频率外部 Agent 决定，应用主进程零感知）/逐篇 stat（get_vault_stats storage 面 = MCP 进程内 stat 且显式启用——应用主进程零触碰）/索引 persist（零写端触达）/watcher 防抖窗（C102 收集窗写经既有泵——零新窗口）。

### 10.2 万级暴露诚实登记（批 4 C100 协同面）

- get_related 冷构建：10k 级库 tokenize CPU 秒级暴露（种子库 38 笔记毫秒级实证零暴露；真实库 38 笔记零暴露）——批 4 C100 大库性能专项协同面预登记（议题 1 升级路径同族——§6.1）。
- C94 get_vault_stats includeStorage=true：万级媒体文件 stat 遍历暴露（文件计数级开销——显式启用面诚实披露）。
- C95 流式渲染：长答案（万字级）流式追加渲染暴露 = 既有 Markdown 渲染面性能域（批 4 C100 长文分片协同——登记非本批债务）。

## 11. 已知坑与纪律对照（spec §11 十二坑表批 3 相关行）

| 坑 # | 批 3 涉及面 | 设计期硬约束落实 |
|---|---|---|
| 1 | 连续保存自冲突（C96 替换选区/C109 clip:save 两步写） | C96 替换 = 草稿态显式提交（零即时写）；C109 写序 create→本地化→update（mtime 基准 = create 响应 fresh + 写成功后 best-effort 重读基准纪律——§4.5） |
| 2 | 握手标志卡死（C102 收集窗关闭面） | 收集窗零 close 握手（C75 面主窗专属零扩展——§5.3）；主窗握手语义零触碰；Tray 退出走 app.quit isQuitting 既有面 |
| 3 | 窄窗挤压（AI 面板/剪藏对话框/收集窗） | 960px 硬边界走查面：右侧面板宽度与阅读列共存防御 + 对话框模态宽度既有族 + 收集窗独立窗口零主窗挤压；文本按钮 nowrap 纪律 |
| 4 | watcher 防抖竞态（C102 收集窗写回流） | 既有泵单路回流（C44 同款——零新窗口）；收集窗与主窗并发写收件箱 = readNote fresh 基准兜底（captureFragment 既有链） |
| 5 | CDP/React 测试伪象（C102 次级窗口自动化） | rig 面登记：次级窗口测试 = 独立 BrowserWindow 句柄面（WM_CLOSE 口径）；单实例锁秒退防假绿纪律承接（endgame 总账） |
| 6 | 可选段零键增量（config ai/mcp 段） | §7.2 零键增量纪律（缺省省略键——window/templates/backup 三段先例同族；allowWrites 缺省 true 现状零回归） |
| 7 | 下载取消不生效（C109 媒体本地化/C95 流取消） | AbortSignal 贯穿（media-service 先例 + video-fetcher :332 先例）；ai:cancel = controller.abort() + Map 清理（§2.3）；取消信号全链承载 |
| 8 | 自定义协议 href 被消毒剥离（C109 预览面/C95 来源卡） | 剪藏预览 = react-markdown 既有管线（kbSafeUrlTransform 白名单零改动——远程图 URL = https 天然合法）；来源卡 = locateIntent 既有面零新协议 |
| 9 | 测试计数凭记忆低报 | 本文全部计数实读取数（84 频道/node 脚本当轮；56 例 mcp-tools grep 当轮；39 动作 commands.ts id 计数当轮；2022 用例 = test-report §10.1 门禁 JSON 亲验面） |
| 10 | 生成式代码沉默逻辑错误（SSE 解析/序列化器/共现工具） | 桌面推演镜像脚本纪律（§0.4-①——C95 SSE chunk 边界/[DONE] 哨兵算术 + C109 Block→MD 算术 + C94 oracle 等价推演建件前执行）+ 错误/边界/超时分支穷举（§2.3 五 kind/§2.5 五态/§4.5 降级面）+ 独立验证者只看 diff |
| 12 | 大文件堆砌（MarkdownEditor 427/ViewerEditor 944/SettingsDialog 1083 增量面） | 新逻辑外提 lib 纯函数（C96 替换合成/ai-client/ai-key-store/clip-extract/tray-window 新模块分立）；组件增量 ≤50-60 行/特性纪律（批 2 先例体例） |

## 12. 端到端验证锚点（批 3 面——Phase 4 rig/e2e 执行参照，spec §12 体例）

- 基线：`npm run typecheck` 零错 + `npm test` 全绿（批 2 2022 例 + 批 3 新增文件红相位预写 → 全绿；受保护基线零弱化——siyuan 192/note-service 30/bulk 31/history 24/draft-guard 8/tokens 13/headings 34）。
- C94 链路：种子库起 MCP stdio → get_related（双链笔记 top-N + 理由 + builtAt）→ get_summaries（manual 优先/auto 携带/none 降级三形态）→ get_vault_stats（计数面 + includeStorage 字节面）→ 权限开关关闭 → save_note 拒写披露 → 应用端笔记零变化 → 开关回开写恢复 → **双端回环**（MCP save → 应用 watcher 可见；应用 update → MCP get_note 可见）。
- C95 链路：设置 ai 段配置（baseUrl/model/密钥——首次启用披露硬闸）→ 面板引导态（未配置）→ 配置后提问 → 流式渲染 + 取消 → 来源卡点击定位（locateIntent）→ 三分类错误（断网/错密钥/超时模拟）+ 重试 → 存为笔记显式动作 → 密钥脱敏核验（渲染层零真实值——config:get 返回 hasKey 面）→ 重启会话零残留。
- C96 链路：编辑态选区 → 动作菜单四选 → 流式预览 → 仅预览默认（关窗零写）→ 插入为新笔记（原文零触碰核验）→ 替换选区（确认对话框硬闸 + 草稿态 + 保存链）→ 阅读区替换禁用披露 → IME 组合期零触发。
- C109 链路：URL 输入 → 抓取（正文提取 + 预览零网络面）→ 保存（媒体本地化 + body 重写 + url 键落盘）→ 降级面（无效 URL/无正文结构 → 元数据笔记 + 披露）→ 单图失败降级（远程 URL 保留 + 计数披露）→ 任务锁（执行中不关）。
- C102 链路：Tray 点击/快捷键 → 收集窗浮现 → Enter 提交（收件箱追加 + 主窗 watcher 回流可见）→ 失败保输入 → Esc 关窗 → Tray 菜单退出链 → 托盘失败降级（模拟注册失败面）。
- 批级：960px 走查（AI 面板/对话框/收集窗）/ 暗色双底 / 键盘全路径（EARS 批级条款）/ MCP 17 工具零退化（既有 14 行为全等）/ 实库升级零迁移损坏（零 prefs bump 零索引版本变化——升级面零迁移）/ palette 41 动作守护。

## 13. ADR 草案（待编排者核定落盘——本文档零编辑 docs/decisions/* 纪律承接）

### 13.1 ADR-004 草案：C95 AI 通道架构（主进程代理面 + 密钥边界 + SSE 自解析）

- 状态草案：Accepted 候选（待编排者核定）；关联：OQ4（OPEN-DECISIONS L11）/ADR-001（零依赖）/architecture §5 形态②。
- 决策：AI 端点调用一律主进程代理（main/ai-client.ts）——密钥 safeStorage 专档（userData/ai-secret.enc）main 独占，渲染层零真实值（hasKey 派生面）；三频道（ai:ask/ai:cancel invoke + ai:stream 推送第 8 枚）；SSE 解析 = Node fetch + getReader + TextDecoder 行缓冲自研（零依赖）；错误五 kind 映射三分类语汇；RAG = 倒排 top-k snippet 级 + 显式选中全文级（发送面最小化）。
- 备选与否决：渲染层 fetch 案（否决——密钥必达渲染层违反「永不见真实值」）；MCP 通道承载案（否决——C95 为应用内即问即答体验，外部 Agent 拉取语义不同构——prd L197 去重论证）；第三方 SSE 库案（否决——红线 + 先例自研能力充足）。
- 后果：密钥静态加密优于思源 Token 明文现状（统一治理 = 批 3+ 议题）；流式渲染独立主链；会话态零落盘。

### 13.2 ADR-005 草案：C102 托盘与次级窗口（同进程 + 零新频道 + 会话态边界）

- 状态草案：Accepted 候选（待编排者核定）；关联：单实例锁纪律（endgame 总账）/C44 收件箱语义。
- 决策：托盘 + 全局快捷键 + 次级 BrowserWindow 全主进程原生能力（Tray/nativeImage.createFromDataURL/globalShortcut）；渲染面 = 同 bundle + ?mode=capture 分支（构建链零改动）；提交 = store.captureFragment 既有动作直用（零新频道零新逻辑）；输入草稿/窗口态会话化（零持久化——PREFS_VERSION 零 bump）；主窗 close 握手语义零触碰；托盘失败降级披露。
- 备选与否决：独立 HTML 入口案（否决——electron-vite 构建链改动面）；第二实例进程案（否决——单实例锁纪律 EARS 硬约束）；最小化到托盘常驻案（否决——本批零范围扩张，批 3+ 议题登记）。
- 后果：收集能力覆盖应用非前台态；主窗退出语义零变化；Tray 图标 = vendored PNG base64（代码级 vendoring 先例族）。

### 13.3 ADR-006 草案：C94 MCP 读写权限开关（CLI 参数传输 + 调用期拒绝）

- 状态草案：Accepted 候选（待编排者核定）；关联：architecture §1.5 隔离边界三保证/Notion 管控思想（prd [E-4.1]）。
- 决策：开关落 config mcp 段（allowWrites 零键增量缺省 true）；传输 = McpManager spawn CLI 参数 --no-write-tools（MCP 进程零接触应用配置——隔离边界不破）；生效 = 子进程重启即时（目录切换重启先例族）+ 状态栏披露；拒绝 = 写工具调用期 isError 披露（tools/list 稳定——agent 可预测面）；其余 mcp 段字段变更零自动重启（范围控制）。
- 备选与否决：MCP 直读 config.json 案（否决——隔离边界违反）；运行时 IPC 回查询案（否决——MCP 独立运行场景应用关闭即失效，spec L13 冲突）；注册期过滤案（否决——列表不稳定 + 「拒写并披露」语义不直读）。
- 后果：外部 Agent 写权限用户可控（Notion 管控叙事落地）；既有 14 工具行为零退化；逐工具粒度 = 批 3+ 议题。

## 14. RoleVerdict（回传编排者）

- **verdict: pass**（批 3 细化设计完成——五特性实现路线 + 议题五节裁定建议 + OQ4 复核结论 + ADR 草案三枚 + 施工序建议全数落盘；零阻塞项移交编排者核定与施工轮）
- **blocking**: []（无阻塞项。三项编排者核定面非阻塞：①§0.2 频道基线口径勘定（84 实测 vs 批 2 §7.4「82→83」）；②§2.2 ai 段 enabled 第三键细化披露（spec L133 两键面 → 三键，判小改面）；③§6 议题五节裁定建议核定（含 OPEN-DECISIONS L20 处置））
- **advisory**:
  1. 议题 1 裁定建议（§6.1）：同源层 = 纯函数直调批 3 C94 落地；增量缓存服务不落地 + 升级路径（批 4+ 触发）；OPEN-DECISIONS L20 语义精确化建议归编排者。
  2. 议题 2 载体建议（§6.2）：C-17 搭载载体 = C109/C102 迭代缓冲或独立小搭载（成本近零非阻塞——编排者已裁同载批 3，载体归核定）。
  3. 议题 3/4b 建议（§6.3/§6.4）：headings shared 迁移轮批 3 不排期（零消费方核验）；迁移轮五步设计面预登记；议题 4a 小型搭载可做（与 C-17 同族可否合并归编排者）。
  4. 议题 5 结论（§6.5）：批 3 动作 2 枚（ai.ask/clip.open）≤3 纪律达标——分组折叠评审不触发；bulk-pdf-plan 39→41 受控面 + contract-guards 限额断言联动复核登记。
  5. OQ4 复核（§8）：safeStorage 主案确认（四实现面核验 + 专档终裁 + 降级面登记 + 思源 Token 对比披露）；终裁建议待用户复核状态延续。
  6. ADR 草案三枚（§13）：ADR-004（AI 通道）/ADR-005（托盘次级窗）/ADR-006（权限开关）——待编排者核定落盘 docs/decisions/。
  7. 施工序（§9）：spec 锁定序维持（依赖链核验披露）；两个小型搭载载体归编排者调度。
  8. 万级暴露预登记（§10.2）：get_related 冷构建/get_vault_stats stat 遍历/流式长文渲染三面 = 批 4 C100 协同面（诚实披露非本批债务）。
- **evidence**:
  - artifact_ref: deliverables/expert-team-20/batch3/system-design.md（本文档；行数/字节/SHA256 随回传消息报告——自哈希无法内嵌）
  - 源码锚点全数实读核验（零改动，本轮 node 脚本实跑）：src/mcp/tools-read.ts:1-337（9 工具/guard/toSummary）、src/mcp/server.ts:1-60（ToolContext/ToolDef）、src/mcp/bin.ts:80-135（装配段）、src/mcp/__tests__/mcp-tools.test.ts（56 例 grep 实数）、src/shared/related-notes.ts:1-148（头注同源自证/buildRelatedIndex/scoreRelated/RelatedItem）、src/shared/summary.ts:1-40（头注复用面预留）、src/core/summary-service.ts:91-150（构造/读写面）、src/core/storage-service.ts:27-89（构造/inspect）、src/core/search/tokenizer.ts:12-20（Tokenizer API）、src/core/siyuan/siyuan-sync-planner.ts（noteFingerprint 七字段）、src/shared/ipc.ts（IPC 对象 84 频道字面量实数）、src/shared/types.ts:113-119/231-260/367-368（McpConfig/AppConfig/AppConfigPublic）、src/shared/constants.ts:46/58/60/70/163/202/207/209/219/225/228（版本常量族）、src/shared/preview-text.ts:106/137/193（extractPreviewText 词族）、src/main/ipc-handlers.ts（1157 行/note:related 直调面/relatedTokenizer 单例/ConfigSet 校验闸族）、src/main/index.ts:141-143/265-344/347-356/464-469（nodeToWebStream/窗口面/单实例锁/quit 链）、src/main/link-fetcher.ts:1-45/108-119（fetch+getReader 先例）、src/main/config-store.ts（toPublicConfig 脱敏先例）、src/main/summary-scheduler.ts:1-40（进度泵先例）、src/renderer/lib/commands.ts:1-50（39 动作实数/头注增量行体例）、src/renderer/lib/shortcut-table.ts:30-70（Esc 序表终态）、src/renderer/lib/quick-capture.ts:1-38（INBOX_TITLE/captureLine）、src/renderer/components/QuickCaptureOverlay.tsx:1-25、src/renderer/components/TemplateDialog.tsx:19-31（BUILTIN_DESCRIPTIONS/customSummary）、src/renderer/components/SlashMenu.tsx:7-38（副本面自证）、src/renderer/lib/templates.ts:27/220/241、src/renderer/components/MarkdownEditor.tsx:76-89/243-270/346-357/387、src/renderer/components/ViewerEditor.tsx:8-11/38、src/renderer/components/SettingsDialog.tsx:2/61、src/renderer/lib/search-truncation.ts:1-14、README.md:70-88（工具表 7 条实数）、package.json（v0.18.0/9 依赖实数）、electron-builder.yml（零图标资源实读）
  - 上游契约源：spec.md §2 批 3 表/§4-§7/§9-§12（L197-201 EARS 原文逐条映射）；prd.md L105-107/L194-200/L234/L343；architecture.md §1.5/§2/§3/§5/§7；batch2/system-design.md（格式先例 + §6.5/L660/L662 议题源 + §7.4 口径勘正建议）；batch2/test-report.md §9.2（批 3 议题面全表七项承接——本文覆盖 1/2/3/4/5 五项 + L110 死断言/四闸头注扩展/CSS 扫描域三项归批 3 QA 轮编排者台账面）；OPEN-DECISIONS.md L11/L20（只读承接）；b2-iter-1..5 迭代笔记 §教训/§偏差（十五枚教训承接 §0.4）

---

*本文档为批 3 实现级设计唯一交接依据。全部现状引用实读源码核验（文件:行号，本轮 node 脚本实跑口径）；设计不修改任何产品源代码；docs/decisions/* 零编辑（ADR 草案归编排者核定落盘）；与 Spec 冲突时以 Spec 与本文（数据/契约/编排面）裁决为准。*