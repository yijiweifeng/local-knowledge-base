# Spec - LocalKnowledgeBase 易用性专项 v0.21.0（expert-team-21）

> 生成日期：2026-12-25
> 基于：PRD（expert-team-21/docs/prd.md）+ 架构评估（architecture.md）+ UIUX 对标（uiux.md）
> 状态：已生成（迭代计划=编排者代理裁定·待用户复核——用户未响应确认交互，按 expert-team-20 OQ 先例推进，否决=打回修正）
> 基线：v0.20.0（124 测试文件/约 2200 例全绿+typecheck 0；装机版）

---

## 1. 产品定义

- **一句话描述**：对已装机的本地优先笔记应用做易用性专项迭代——把「能力在、用户不可见」的断点接成可见可用的体验：五件延期组件 UI 补全、键位发现性、死端零容忍、感知性能接线、轻面引导。
- **目标用户**：技术型个人知识工作者（单人自用，即产品所有者）；键盘重度偏好；多任务并排意愿（批 4 C99 需求侧已确认）。
- **核心问题**：v0.20.0 能力面完备（IPC 93/MCP 18/palette 44）但批 4 施工轮承载延期留下五处「纯函数/频道/入口已建、组件缺席」断点 + 三个死端入口（view.weekly/view.review/note.encrypt）+ 键位不可见（kbd 提示全仓仅一处）+ 性能纯函数零接入。

## 2. MVP 范围（锁定——不在此列表的功能一律不做）

> 5 迭代单批 v0.21.0；施工序=架构师依赖序骨架（热区串行纪律代码实证）+ PM RICE 高分注入（代理裁定，DECISION-LOG Phase 1 条目）。

| 迭代 | 优先级 | 功能 | 验收标准摘要 | 量级 |
|---|---|---|---|---|
| iter-1 | P0 | **NoteKeyDialog 全链接线**（R1 死入口修复）：组件三态表单+App 挂载+动作行双入口+锁定态渲染+badge-enc 徽标+kb.ts 双包装 | palette「加密笔记」点击→对话框可见可用；加密/解锁/解密三态；错误三分类披露；徽标独立类名零触碰 lock-badge 钉 | M（S~M） |
| iter-1 | P0 | **C122 键位提示体系**：palette/快速切换器条目 kbd 徽章+快捷键表第二暴露面+高频动作键位覆盖审计 | 有绑定者显示 kbd 徽章（search-kbd 样式族或 Phase 2 键帽族新案）；无绑定者不显假徽章；纯键盘「搜索→打开→文内搜索」全程零鼠标 | S（E=2） |
| iter-2 | P0 | **WeeklyView 周度回顾组件**：组件本体+ItemList weekly 分支+四计数聚合+空态词族+入口双轨 | view.weekly 死端消除——palette/分段控件进入即见周度内容；零活动周空态+行动引导；周窗 ISO 8601 契约 | S |
| iter-3 | P0 | **ReviewView 复习卡 UI（含 C126 到期披露）**：review-session.ts 五态信号源+卡片组件+1/2/3 局部键+Esc 会话语义+kb.ts 包装+review 分支+StatusBar 到期位 | view.review 死端消除；记忆→揭示→评分三步范式；评分后披露下次复习时间；今日到期计数可见；零到期空态 | L |
| iter-4 | P1 | **TabBar 多标签 UI 接线**：TabBar 组件+selectNote 伴生接线+溢出承载+关闭/激活交互 | 多标签可见可用；tabId=noteId#instanceSeq 双开合法；closeTab 右邻优先契约；960px 溢出承载无挤压 | L（含分屏） |
| iter-4 | P1 | **分屏双 pane UI 接线**（滑落守卫：超支则滑 v0.22，TabBar 保底）：view-state split 切片+App 布局重构+ViewerEditor 实例参数化+view.split 动作 44→45 受控+D6 独立裁定 | split.enabled 双 pane 渲染；ratio 持久化（prefs v4 已钉）；双开冲突走既有乐观锁；shouldLoadContent 降载 | L 内含 |
| iter-5 | P1 | **长文分片渲染接线 C121**（保护位 RICE 2.80）：ViewerEditor 首屏优先分片+requestIdleCallback 增量+底部追加零跳动+进度披露 | ≥2 万字夹具首屏不被全文阻塞（先测后改基线入迭代笔记）；围栏跨分片原子；短笔记零劣化 | M（内含） |
| iter-5 | P2 | **虚拟滚动 ItemList 接线 C120**（容量位——超支滑落 v0.22）：行窗口化 ≤50 行+行高常量族 CSS 实测标定+rAF 节流+搜索分支受控更新 | computeWindow/spacer 技法接入；item-list-search.test.ts:27 受控更新零弱化；普通+搜索两模式 | M 内含 |
| iter-5 | P1 | **实测基线三点**（buildAll/persist/listAll 插桩）+ **引导轻面增强**（空态行动引导审计+状态栏引导位） | 基线数据表入迭代笔记+CHANGELOG；空态文案「行动引导」达成审计 | 微 |

**E 合计**：约 19-21（M+S+L+L+M；架构师 L 级核定口径——PM 原估 18 按 M 档，采架构师代码实证上调）。

## 3. 明确不做（Out-of-Scope — 锁定）

| 不做的功能 | 原因 | 何时考虑 |
|---|---|---|
| C123 列表与搜索键盘流（ItemList ↑↓/Enter/HitPreview 顺延项） | ItemList 热区已四迭代触碰（R2）；键盘流与窗口化同批施工更优 | v0.22 候选组（与分屏使用反馈合并评估） |
| C125 首启引导/功能地图重 tour | overlayOpen 21→22 受控+closeTopLayer 插位成本非零；单人自用产品引导边际价值低（PM/架构师双侧一致） | 触发条件：rig 启发式评估发现性痛点实证 ≥2 处或用户明确提出 |
| 键位 remap/vim 式深度自定义 | 范围纪律——本轮以既有键位发现性为限 | 观察池 |
| 新 IPC 频道/新 MCP 工具/新存储面 | 零新增为设计目标——五件频道/侧车/prefs 键全在位（架构师 §7 总裁决） | 不做 |
| 分屏拖拽把手高级交互（若 Phase 2 裁定只读比例） | 设计师面裁定 D4；首版范围克制 | Phase 2 定稿后定 |
| 移动端/多人协作/插件生态 | 沿往轮定位排除项，不翻案 | 不做 |
| 图标库扩充/新 token/新动效 token | 设计师核定零新增（icon-paths 30 名/tokens 既有分区） | 不做 |

## 4. 技术架构（锁定 — 含版本锚定；零新增依赖红线 9 runtime）

| 层 | 技术 | 实际版本 | 锁定原因 |
|---|---|---|---|
| 桌面壳 | Electron | ^33.0.0 | 现网装机面；零变更 |
| 前端 | React + react-dom | ^18.3.1 | useSyncExternalStore 信号源族承接（tab-state/note-key-dialog 先例） |
| 语言 | TypeScript | ^5.5.0 | typecheck 0 错基线 |
| 构建 | electron-vite + Vite | ^2.3.0 / ^5.4.0 | 现网工具链 |
| 测试 | Vitest | ^2.1.9 | 2200 例基线；node 环境可单测纪律 |
| 打包 | electron-builder | ^24.13.0 | portable+setup 双产物先例 |
| Markdown 渲染 | react-markdown + remark-gfm + rehype-raw + remark-frontmatter + gray-matter | ^9/^4/^7/^5/^4 | 分片渲染 per-chunk 管线复用零改动（架构师 §2.3） |
| 图标 | 仓库内 vendoring icon-paths（Tabler MIT + Lucide ISC） | 30 名锁定 | ADR-002 先例；零 npm 依赖；本轮零新增名 |
| 状态管理 | 模块级信号源族（ADR-003 三档表；store.ts 零触碰红线） | 既有 | review-session/tab 伴生接线按 L149 择一登记 |

## 5. 契约清单（锁定 — 本轮零新增为设计目标；唯一潜在增量=view.split 动作受控）

| 契约面 | 现值（钉死） | 本轮约束 |
|---|---|---|
| IPC 频道 | 93（batch4-contract-guards.test.ts:107 钉） | **零新增**——srs:due/srs:grade/note:encrypt/note:decrypt 全在位 |
| palette 动作 | 44（bulk-pdf-plan.test.ts:57 toHaveLength(44) 钉） | 零新增为目标；**view.split 若入批=44→45 受控更新+本轮独立 D6 裁定**（不得援引批 4 先例自动放行——架构师 advisory） |
| overlayOpen 层序 | 21 项（noteKeyDialog 第 21 项已在 App.tsx:259） | **零新增**——NoteKeyDialog 挂载即用既有槽位；ReviewView 会话态非浮层（组件局部 keydown，SlashMenu 先例族） |
| 应用内快捷键 | 9 枚（shortcut-table.ts:344-452；shortcuts 131 例零弱化） | ReviewView 1/2/3=会话局部键非注册面；TabBar 切换键族若增=注册表冲突预检义务（R7） |
| MCP 工具 | 18（tools-read.ts:513） | **零增量需求** |
| 版本常量 | PREFS_VERSION=4 / INDEX_FILE_VERSION=1 / SRS_VERSION=1 | **零触**——split 子键 v4 读齐已建成；虚拟滚动/分片=只优化读路径 |
| 渲染层 API 包装 | renderer/api/kb.ts | srsDue/srsGrade/noteEncrypt/noteDecrypt 四包装方法缺位=施工轮增量（preload 白名单已在 :124-130） |

## 6. 存储清单（锁定 — 零新存储面）

| 存储 | 位置 | 本轮约束 |
|---|---|---|
| SRS 进度侧车 | .kbmeta/srs.json（SRS_VERSION=1） | ReviewView 只消费不直写（SrsService 独占写纪律） |
| prefs 视图态 | userData prefs.json（viewState.split{enabled,ratio} v4 已钉） | 分屏持久化后端已建成（prefs-service.ts:107-199/:560-591）；view-state.ts 增 split 消费/写面（R13 断链修复） |
| Tab 集合 | 会话态零持久化 | 批 4 裁定「重启零残留诚实口径」（system_design L200）——本轮沿用 |
| 笔记 front-matter | notes/*.md | **零新键**——加密=sentinel 整文件密文（%%kb-enc:v1%%），SRS=正文 ```srs 围栏，均零 fm 新键（OQ7 先例） |
| 行为统计（埋点） | userData 本地（默认 OFF） | PRD §12 适配版——若施工则绝不出网/不采集正文；本轮默认不建（观察项，避免范围蔓延） |

## 7. 视图清单（锁定 — 新增组件/面板/入口）

| 视图/组件 | 落位 | 核心交互 | 对应契约 | Esc/层序 |
|---|---|---|---|---|
| NoteKeyDialog | components/ 新建（对话框族先例同构 clip-dialog） | 三态表单（encrypt/unlock/decrypt）+busy 锁+错误三分类 | note:encrypt/decrypt 频道+note-key-dialog.ts 信号源（零改动） | overlayOpen 第 21 项已位在位 |
| kbd 徽章族 | CommandPalette/QuickSwitcher/ShortcutHelpDialog 条目行内 | 键位徽章（样式族 Phase 2 裁决：search-kbd 复用 vs 键帽族新案） | shortcutRegistry 既有绑定读取 | 非浮层 |
| 快捷键表第二暴露面 | StatusBar 或设置面（Phase 2 设计定） | help.open 双入口 | ShortcutHelpDialog 既有 | 非浮层 |
| WeeklyView | components/ 新建+ItemList viewMode==='weekly' 分支 | 四计数+随机回顾按钮+空态引导 | weekly-stats.ts 纯函数消费（零改动）+view.weekly 动作 | view-state 编排单点 |
| ReviewView | components/ 新建+ItemList viewMode==='review' 分支+lib/review-session.ts 新建 | 卡片正面→揭示→1/2/3 评分→队列前进+Esc 中止回 idle 零确认 | srs:due/srs:grade+shared/srs.ts（零改动） | 会话局部 keydown 非 window 级（R12 预检） |
| StatusBar 到期位 | StatusBar.tsx 增量 | 「今日 N 卡待复习」纯文本+palette 引导（C-8 零点击语义先例） | srs:due total 口径 | 非浮层 |
| TabBar | components/ 新建+App.tsx .app-body 中栏顶部 | 标签关闭/激活/溢出承载（VS Code 三式参照，Phase 2 选型） | tab-state.ts 六纯函数消费+selectNote 伴生接线（R11 L149 择一） | 非浮层 |
| 分屏双 pane | App.tsx 右区容器+ViewerEditor noteId prop 参数化（缺省分支零行为变化） | ratio 栅格+双开冲突 CONFLICT 披露 | setSplit/findDualPaneNote/shouldLoadContent+view.split 动作（若入批） | paneB 与 HoverPreviewCard 交互面核验（R10） |
| badge-enc 徽标 | ItemList 行 meta 区 | 「已加密」文本徽标 | note-crypto isEncryptedFile 判别 | **独立结构类名 badge-enc**（零触碰 item-list-lock-badge「接入点数=3」钉——R6） |

## 8. 设计 Token（锁定 — 零新增）

- **图标库**：仓库内 icon-paths vendoring **30 名**（icon-paths.ts:87 自证 17+12+1；PRD §11「29 名」陈旧已勘误）——本轮**零新增名**；WeeklyView iconNode=calendar-days 既有名复用（批 4 DESIGN L320 定稿）。
- **色板/字体/动效 token**：零新增——全引既有分区（global.css token 分区实读行号见 uiux.md evidence）。
- **kbd 键帽族**：Phase 2 裁决案 A（search-kbd 样式族复用）vs 案 B（新键帽族限数字键提示面——设计师推荐案 B 防键帽通胀）。
- **对标品牌**（易用性语汇参照，非视觉照搬）：VS Code（标签三式/分屏三通道/「?」发现性）、Raycast（键盘优先心智）、思源（复习卡三步范式/分段加载叙事）、Capacities/flomo（零配置上手话术）、Anki（评分即排期披露）。
- **主题**：明暗双底 tokens 纪律（只增不改，13 例受保护）——本轮零 token 增量天然合规。
- **空态**：EmptyState 体系（iconNode 24px lg 档+title/description 定稿逐字+actions 插槽）；文案=简体中文+行动引导，禁模板味。

## 9. 验收标准（锁定 — EARS；QA 测试以此为唯一依据）

### 9.1 批次级通用（每迭代必过）

| 编号 | EARS 验收标准 | 优先级 |
|---|---|---|
| AC-G1 | While 任一特性实现完成，When 执行 npm run typecheck + npm test 全量，系统必须零类型错误且测试全绿（受保护基线 note-service 30/bulk-service 31/siyuan 族 192/history-service 24/draft-guard 8/tokens 13/shortcuts 131/ipc-contract 59/contract-guards 族零弱化） | P0 |
| AC-G2 | While 任一新增 UI 存在，When 按 960px 最窄窗口走查，系统必须无竖排挤压/溢出遮挡，明暗双主题达标，图标为统一 SVG 模块（非 emoji） | P0 |
| AC-G3 | While 任一 palette 相关改动，When 核对动作计数，系统必须 44 顶格零新增（或 view.split 受控 45 且 D6 登记在册） | P0 |
| AC-G4 | While rig 走查执行，When 隔离 userData+种子库+PID-scoped 树杀，系统必须保证真实库 E:\tool\zsk 与其 data 目录前后全等 | P0 |
| AC-G5 | While 任一键盘面新增，When 执行注册表冲突预检，系统必须零 shortcuts 131 例弱化（局部键非注册面须头注登记） | P0 |

### 9.2 特性级（详表见 prd.md §9.2，Spec 锁定要点）

| 编号 | 功能 | EARS 验收标准 | 优先级 |
|---|---|---|---|
| AC-01 | NoteKeyDialog | When 用户经 palette「加密笔记」触发动作，系统必须显示可见对话框（三态表单）；If 口令错误，系统必须披露 wrong-passphrase 分类；If 文件损坏，系统必须披露 corrupt 分类 | P0 |
| AC-02 | NoteKeyDialog | When 加密成功，系统必须在 ItemList 行显示 badge-enc「已加密」徽标（独立类名，lock-badge 钉零触碰）；When 打开加密笔记且会话无密钥，系统必须显示 unlock 锁定态 | P0 |
| AC-03 | C122 键位提示 | When 用户浏览命令面板/快速切换器，系统必须为有键位绑定的条目显示 kbd 徽章，无绑定者不显示假徽章；When 完成「搜索→打开→文内搜索」纯键盘路径，系统必须全程零鼠标可达 | P0 |
| AC-04 | WeeklyView | When 用户经分段控件第四段或 palette「周度回顾」进入，系统必须显示本周新增/编辑计数与随机回顾入口（computeWeekRange/countWeeklyActivity 契约）；If 本周零活动，系统必须显示空态文案+行动引导 | P0 |
| AC-05 | ReviewView | When 今日有到期卡，系统必须显示队列与卡面正面；When 用户评分（1/2/3 键或点击），系统必须执行 srs:grade（SM-2 EF 先行序）并披露下次复习时间且队列自动前进；If 零到期，系统必须显示空态+标记卡引导 | P0 |
| AC-06 | ReviewView | When 到期卡数>0，系统必须在披露面（StatusBar/分段徽章）显示今日到期计数（C126）；While 加密笔记涉及 SRS，系统必须不将密文卡入队且披露边界 | P1 |
| AC-07 | TabBar | When 用户打开多篇笔记，系统必须显示标签栏（激活态可辨/关闭钮）；When 标签超出容纳量且窗口 960px，系统必须按 Phase 2 选型承载溢出；When 关闭末标签，系统必须按 closeTab 返回值编排回落（null→clearSelection 族）；While 零/单标签，系统必须呈现明确退化形态 | P1 |
| AC-08 | 分屏（守卫位） | When split.enabled，系统必须双 pane 渲染（paneA=激活 tab/paneB 独立选择）；When 同笔记双开冲突，系统必须走既有乐观锁 CONFLICT 披露（零新机制）；When 非激活 pane 存在，系统必须降载（shouldLoadContent 契约） | P1 |
| AC-09 | 长文分片 | When 打开 ≥2 万字笔记，系统必须首屏优先分片渲染（requestIdleCallback 增量）且首屏不被全文解析阻塞（先测后改：接入前基线读数入迭代笔记）；When 滚动至底部分片追加，系统必须零跳动；While 围栏代码块跨分片边界，系统必须保持原子（FENCE_RE 契约）；While 短笔记低于阈值，系统必须单次全量路径不劣化 | P1 |
| AC-10 | 虚拟滚动（守卫位） | When 列表渲染，系统必须按 computeWindow 窗口化（spacer padTop/padBottom）；While 搜索分支窗口化，系统必须保持 item-list-search.test.ts:27 受控更新后「提示行先于命中行」语义断言+行为例只增 | P2 |
| AC-11 | 基线三点 | When 冷启动/索引构建/列表读取执行，系统必须产出 buildAll/persist/listAll 耗时数据表（入迭代笔记+CHANGELOG 披露） | P1 |

### 9.3 双轨验收框架（体感+量化——用户既定口径）

- **体感轨**：rig 走查（隔离 userData+种子库+明暗双底×960/1024×600/1280×720 双档截图+P0 正则零命中+真实库前后全等）+ Nielsen 十项启发式评估（本轮重点五项映射：系统状态可见性/识别而非回忆/用户控制与自由/一致性与标准/防错——评估表 QA 轮产出，每特性映射其改善条目）。
- **量化轨**（三指标，prd.md §9.3 口径）：①关键操作步数五操作表（复习闭环 ≤4 步/周度 ≤2 步为本轮死端修复目标）；②首次上手时间=冷启动功能地图覆盖走查（仅凭应用内引导完成建笔记/搜索/切视图/进复习入口四事，记录探索点击数与耗时，C122 落地后同法复测下降）；③大库响应=种子库 1000/5000/10000 条+长文 2 万/5 万/10 万字夹具先测后改。

## 10. 边界与约束

- **窗口**：960px 硬边界（无竖排/溢出/遮挡）+ rig 双档 1024×600/1280×720。
- **性能**：万条笔记检索 <1s 基线零退化；新功能默认不入热点路径（listAll 全量读/逐篇 stat/watcher 防抖），入者先测后改并披露。
- **安全**：加密密钥纪律沿用（userData/会话内存，绝不入 .kbmeta/库根）；本轮零密钥面新增；passphrase 传输面即弃零渲染层密钥材料。
- **真实库红线**：E:\tool\zsk 与 E:\tool\zsk\data（33.3GB junction）零触达——rig 以 --user-data-dir 金丝雀+种子库执行（SET APPDATA 隔离无效教训在册）。
- **测试面**：零真实网络（mock/注入端点；回环 127.0.0.1 mock only）。
- **发布纪律**：每批仅打包不装机（v0.21.0 装机需用户另行确认）；零新增依赖；git 不可用——快照=回滚锚点（deliverables/expert-team-21/snapshots/ 每迭代源文件镜像强制）；不关机。
- **数据兼容**：PREFS_VERSION=4 已钉零 bump（split 子键 v4 读齐已建成）；INDEX_FILE_VERSION=1 零触；front-matter 零新键。

## 11. 内嵌已知坑（项目记忆+本轮评估拉取；开发派发时按技术栈指纹注入）

| 坑 | 技术栈指纹 | 根因 | 修法 |
|---|---|---|---|
| item-list-search.test.ts:27 源码字面量钉 | vitest+ItemList 窗口化 | 断言以 `{visibleHits.map((hit: SearchHit)` indexOf 钉截断提示行落点——slice 化改变字面量即碎 | 受控更新：锚点字面量更新+「提示行先于命中行」语义保持+行为例只增（R4） |
| badge-lock 类名复用碰撞 | ItemList 徽标 | item-list-lock-badge.test.ts「接入点数=3」钉——加密徽标若复用 badge-lock 类名触碰 4 例守护 | 独立结构类名 badge-enc（R6，架构师建议已采纳） |
| CDP Ctrl+K 不弹面板 | rig 走查 | keyDown 相位修饰键/默认动作未达全局 shortcut 派发 | type:'rawKeyDown'+modifiers:2（往轮实证） |
| 残留 electron 进程遮挡截图 | rig 走查 | Windows 遮挡检测使被覆盖窗口 visibilityState=hidden→captureScreenshot 挂起 | 启动旗标 --disable-features=CalculateNativeWinOcclusion+PID-scoped taskkill（严禁 /IM） |
| SET APPDATA 隔离无效 | rig 首启 | Electron app.getPath('appData') 走注册表已知文件夹不读环境变量 | --user-data-dir 旗标金丝雀实证（t+155ms Chromium 标记落 canary） |
| findstr 中文码页静默零命中 | 门禁扫描 | cmd 码页下中文正则在 Windows findstr 不可靠 | node -e 优先（UTF-8 显式）；产物以文件落盘为准 |
| npm notice 污染 JSON 输出 | vitest --reporter=json | npm 生命周期提示混入 stdout 致 require() 解析失败 | node 直跑或首 `{` 截取；便携 node v26 PATH 前例 |
| Windows 路径反斜杠折叠 | harness 脚本 | Write 工具落盘偶发丢分隔符（87110\AppData） | harness 脚本路径一律正斜杠 |
| 视口仿真替代窗口方法 | rig 窄窗走查 | CDP 无 Browser 域窗口方法（getWindowForTarget -32601） | Emulation.setDeviceMetricsOverride；窗口尺寸读 window.outerWidth |
| 源码字面量钉对 slice 化敏感 | 受保护基线 | 多处测试以源码字面量/结构断言钉死（本轮三处在册：search:27/pdf-plan:57/lock-badge） | 派发任务书附碰撞面清单；受控更新三族法（语义保持+只增） |

## 12. 端到端验证步骤（Phase 4 执行；rig 隔离纪律全程）

```bash
# 0. 基线（每迭代开工第一步，实跑记录）
npm run typecheck && npm test   # 期望：0 错 + 2200+ 例全绿（基线随迭代增长）

# 1. 构建
npm run build                    # electron-vite 三目标（main/preload/renderer）

# 2. 启动冒烟（rig 隔离 userData + 种子库，不触真实库）
#    --user-data-dir 金丝雀 + PID 记录 + 种子库夹具（1000/5000/10000 条+长文 2/5/10 万字）

# 3. 核心成功流（按迭代）
#    iter-1：palette「加密笔记」→对话框可见→加密成功→badge-enc 徽标→重开 unlock 态→解密
#            palette 条目 kbd 徽章可见；纯键盘「搜索→打开→文内搜索」零鼠标
#    iter-2：palette「周度回顾」→死端消除见周度内容；零活动周空态+引导
#    iter-3：palette「复习视图」→死端消除→到期队列→正面→揭示→1/2/3 评分→下次复习时间披露→队列前进；StatusBar 到期计数
#    iter-4：开多篇笔记→标签栏→关闭/激活→960px 溢出承载；split.enabled→双 pane→ratio 持久→重启装载
#    iter-5：≥2 万字长文→首屏分片（基线读数对比）→底部追加零跳动；列表窗口化流畅度；基线三点数据表

# 4. MCP 双端同源回环（本轮零 MCP 增量——回归即可）
#    list_due_cards 经真实 SDK 客户端调用（@modelcontextprotocol/sdk 回环先例）；写权限开关拒写披露

# 5. 窄窗走查（rig 截图）：960px 硬边界 + 1024×600/1280×720 双档

# 6. 双轨验收：体感（Nielsen 五启发式评估表）+ 量化（操作步数五操作表/功能地图走查/大库响应三指标）

# 7. P0 全量扫描（emoji 正则/紫粉渐变/AI 模板味）+ QA 反作弊门（五禁）+ 生产就绪评级（7 维×3 档）
```

## 13. 变更记录

| 日期 | 变更内容 | 原因 | 影响范围 |
|---|---|---|---|
| 2026-12-25 | 初版生成（12+1 章节） | Phase 1 三文档回流+一致性检查+代理裁定落册 | 全 Spec |
| 2026-12-25 | 迭代计划采合并方案（架构师串行骨架+C122 注入+NoteKeyDialog 升首件）；Effort 采架构师 L 级核定；图标计数勘误 29→30 | 用户未响应确认交互——按 expert-team-20 OQ 先例代理裁定·待用户复核 | §2/§8；用户可否决（否决=打回修正） |
| 2026-12-25 | Phase 2 门禁裁定受控更新三点：①iter-3 范围升级——SRS 注册链修复（F-1 源码级确认：srs-service 零注册路径→标记卡注册链断→srs:due 恒空→AC-05 真实流死端；修复=core registerCardsFromMark+srs:due 全库扫描前置装配+MCP tools-read 同源闭合，system-design §3.2 案 B）②iter-2 伴生必修——normalizeViewMode 值域三→五值（F-2 源码确认 :176-178：weekly/review 持久化回落 list 读回断链；PREFS_VERSION=4 零 bump 零碰撞）③D6 终决=纳入 view.split（44→45 受控三点套+零 kbd 徽章预登记；滑落守卫条件——分屏滑 v0.22 则动作不入 palette 恒 44） | Phase 2 设计门禁 PASS（P0 扫描 24 命中语境复核=文档审计记号+禁则引用）+编排者裁定（F-1/F-2 源码核验属实；DECISION-LOG Phase 2 条目） | §2 iter-2/iter-3 范围/§5 palette 契约/AC-05 可交付性前提 |