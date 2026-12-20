# 本地知识库 · 50 迭代计划 · 批次 1（v0.12.0 检索纵深与组织安心）系统设计

> 角色：S2 架构师（高见远）｜日期：2026-12-20｜状态：可交 S3/S4 实施
> 输入：`deliverables/iteration-50/batch1/prd.md`（522 行，C33–C42 十特性；§6 九条 OQ 均附代理裁定建议，其中 **OQ2（Esc 语义确认框）已获用户批准**——任务指令明示；§5 事实基线 14 条）、批次 3/4 设计先例（`iteration-20/batch3/system_design.md` 880 行、`batch4/system_design.md` 943 行——口径/共享约定/完成判定格式照此）、开工前对关键落点的源码再核实（本文所有行号与结论均基于 v0.11.0 已交付基线工作区 HEAD 78bd05b 实读）
> 附图说明：本批按任务指令**只产出本文档一个文件**——模块关系图（§1.2）、类图（§3）、时序图（§4）、任务依赖图（§9）全部内嵌 Mermaid，不另立 `.mermaid` 侧车文件（批次 3/4 侧车惯例在本批显式豁免）。
> 任务规模裁定：用户裁定本批 **10 任务 = 10 迭代 = 10 次提交**，突破技能默认 5 任务上限以用户裁定为准（批次 3/4 为 5 任务先例，本批 PRD §3.3 施工顺序即任务顺序）。

---

## Part A：系统设计

### 1. 实现方案

#### 1.1 范围与基线

- 批次范围：10 个迭代 = 10 次 git 提交（中文 conventional），按 PRD §3.3 施工顺序：①C33 列表排序方式（T01）→ ②C34 图片放大查看（T02）→ ③C35 字数与阅读时长（T03）→ ④C36 随机回顾（T04）→ ⑤C37 文内搜索（T05）→ ⑥C38 搜索段落定位与正文高亮（T06）→ ⑦C39 未保存更改保护（T07）→ ⑧C40 标签重命名与合并（T08）→ ⑨C41 每日笔记（T09）→ ⑩C42 待办聚合视图（T10）。排序原则沿用 PRD：低风险速赢先行（T01–T04 全 S 级）→ 地基先行（T05 定位/高亮机制 → T06/T10 复用）→ 行为变更与批量写库等高关注项后置（T07/T08）→ 最重视图改动置末（T10）。
- 基线：v0.11.0（20 迭代计划收官），全量测试 **972/972（45 个测试文件，本设计核数确认）**；Electron 33 + electron-vite + React 18 + TypeScript + vitest；`global.css` 单文件 2661 行（token 分区 L11–243 含 `[data-theme="dark"]` 覆盖分区 L155 起 + 微交互分区 L344 + 空态统一分区 L860）；渲染层自研 CSS；`useSyncExternalStore` 极简 store（`store.ts` 948 行）。
- 硬约束（全批次生效，PRD §3.0 逐字继承）：**零新增 npm 依赖**；**界面文案简体中文**（PRD 定稿逐字）；**配置只增不改**——本批仅 C33 新增 `list` 段一个配置段，其余九特性零 config 变更；**实时刷新**（watcher/store 链路，免重启）；**「清新高级」视觉基调**（新组件 100% token，分区外零字面量静态检查继续通过，兼容暗色覆盖分区，尊重 `prefers-reduced-motion`）；**库数据零新增目录、零 prefs 结构变更**（C40/C41 只经既有 NoteService 写路径触碰既有 `notes/` 文件）；**思源同步语义零破坏**（零新增 `custom-kb-*` 属性、零转换逻辑改动，`noteFingerprint`/`siyuan-sync.json` 结构零改动）。
- OQ 处置：九条 OQ 按代理裁定建议为默认方案推进；**OQ2（C39 Esc 脏草稿 → 确认框）已获用户批准**，本设计按批准态施工（T07 含 Esc 触发点）。其余八条为增量口径选择，无破坏性风险。
- 每迭代完成判定基线：`npm run typecheck` 通过 + `npm test` 全量绿（972 例基线不回归 + 本批新增用例逐迭代计数）+ 一次中文 conventional 提交 + 隔离手工验证项写入提交说明；迭代期间不动 `package.json` 版本号（批次末统一 v0.12.0，release_plan 阶段）。
- 验证 rig：系统 Temp 下 `kb-verify-b50-1` 隔离临时知识库 + 隔离 udd 惯例（PRD §7.4）；真实数据目录 `F:\tool\zsk\data` 与真实思源实例全程零触碰（红线）。

#### 1.2 总体方案与架构模式

批次 1 的十个特性沿用既有三层模式（渲染层「纯函数模块 lib/ + 组件 components/ + store 动作」；主进程「ipc-handlers 薄桥 + core 服务（可注入、无 electron 依赖）」），按特性性质落位：

1. **C33 列表排序（T01）**：`AppConfig.list` 配置段（normalizeConfig/mergeConfigPatch/defaultConfig 三处增量，siyuan/shortcuts/reading/theme 四度先例同款）+ 排序纯函数 `lib/note-sort.ts` + ItemList 头部三态控件（既有 `config:set` 通道变更即存，SettingsDialog applyPatch 先例 L93）+ 置顶组内排序接线。
2. **C34 图片放大（T02）**：`ImageLightbox` 全屏浮层组件 + store `lightboxSrc` 会话态 + ViewerEditor `img` 组件点击接线（MediaImage 既有失败重试/占位口径不变）+ overlayOpen/closeTopLayer 层序登记。**零写零 IPC**。
3. **C35 字数时长（T03）**：字数统计纯函数 `lib/word-count.ts`（OQ8 口径单测钉死）+ viewer-meta 行尾展示（空正文隐藏）。**零 IPC 零写文件**（数据源 = 内存 `Note.body`，C31 先例）。
4. **C36 随机回顾（T04）**：抽取纯函数 `lib/random-review.ts`（可注入随机源）+ 命令面板动作 `view.randomReview` + 空池状态栏轻提示。**零写零新增 IPC**。
5. **C37 文内搜索（T05）**：匹配规划纯函数 `lib/viewer-find.ts` + `ViewerFindBar` 下挂浮层 + **正文高亮 DOM 重放机制**（ViewerEditor useLayoutEffect 两遍确定性重放，折叠重放先例同款——本批共享地基，T06/T10 复用）+ `search.focus` 注册表 run 分派谓词扩展（OQ1）。**零写零新增 IPC**。
6. **C38 段落定位（T06）**：定位意图状态机 `lib/locate-intent.ts` + store `locateIntent` + `openNoteAndLocate` 动作 + ItemList 搜索命中行点击接线 + ViewerEditor 消费 effect（渲染完成 rAF 定位，OutlinePanel 先例；零命中降级）。**零写零新增 IPC**。
7. **C39 草稿保护（T07）**：脏检测纯函数 `lib/draft-guard.ts` + store 草稿镜像（editorDraft/editorBaseline）+ `UnsavedChangesDialog` 确认框模态 + `selectNote` 守卫拦截（单一入口全路径覆盖）+ `commitDraft` 提取（CONFLICT 流复用）。**零落盘**（渲染层；不改既有保存通道与 mtime 乐观锁语义）。
8. **C40 标签治理（T08）**：core 新服务 `TagGovernanceService`（纯 Node；新标签集纯函数 + 私有串行循环参照 runSerial 口径不复用代码——批次 4 D1 同款定夺）+ IPC 两频道 `tag:rename`/`tag:merge` + `TagManageDialog` 模态 + 命令面板动作 `tags.manage`。**本批唯一批量写库特性**（串行 + mtime 乐观锁 + issues 不中断 + 零快照噪音三重兜底），施工后置（T08）。
9. **C41 每日笔记（T09）**：日期标题与标题匹配纯函数 `lib/daily-note.ts`（`localDateStamp` 复用单一来源）+ store `openDailyNote` 动作（note:create 复用，C04/C10 先例纪律零新写路径）+ 命令面板动作 `note.daily` + P1 快捷键 `daily.open`（mod+d 注册表无冲突）。
10. **C42 待办聚合（T10）**：待办提取纯函数 `lib/todo-extract.ts`（行扫描正则口径，headings/wiki-links 先例）+ store `viewTodos` 会话态（viewTrash 先例同款不落盘）+ 侧栏「待办」入口（回收站分区之上）+ ItemList 待办形态列表 + 点击定位复用 T05/T06 机制。**零写零新增 IPC**（数据源 = 内存 notes 全量 body，C01 反链全量扫描先例）。

架构模式总结：渲染层三层不变；主进程延续薄桥 + core 服务惯例；**数据写路径一律经 NoteService 既有公共方法，零新写路径**（批次 3/4 同款纪律；本批仅 C40 批量 update 与 C41 复用 create，均为用户显式动作且落既有 `notes/` 目录）；新模态一律入 overlayOpen 名单与 Esc 固定层序（本批插入四层，终态见 §8）；浮层组件禁止自建 window Esc 监听（批次 1 约定延续）。

**模块关系图**（本批新增/触碰模块与既有体系的关系；`«新»` 为本批新增）：

```mermaid
flowchart LR
    subgraph renderer["渲染层"]
        subgraph libs["lib 纯函数模块（node 可单测）"]
            NS["«新» note-sort.ts"]
            WC["«新» word-count.ts"]
            RR["«新» random-review.ts"]
            VF["«新» viewer-find.ts"]
            LI["«新» locate-intent.ts"]
            DG["«新» draft-guard.ts"]
            DN["«新» daily-note.ts"]
            TE["«新» todo-extract.ts"]
            ST["shortcut-table.ts（改：谓词分支+四层序）"]
            CMD["commands.ts（改：+3 动作）"]
        end
        subgraph comps["components"]
            IL["ItemList.tsx（改：排序控件/待办视图/定位接线）"]
            VE["ViewerEditor.tsx（改：高亮重放/定位消费/放大接线/meta 行）"]
            VFB["«新» ViewerFindBar.tsx"]
            LBX["«新» ImageLightbox.tsx"]
            UCD["«新» UnsavedChangesDialog.tsx"]
            TMD["«新» TagManageDialog.tsx"]
            ME["MarkdownEditor.tsx（改：草稿镜像+commitDraft 委托）"]
            SB["Sidebar.tsx（改：待办入口）"]
            SBR["SearchBar.tsx（改：doSearch 互斥扩展）"]
        end
        STORE["store.ts（改：8 组增量字段与动作）"]
        APP["App.tsx（改：overlayOpen 名单+3 模态挂载）"]
    end
    subgraph main["主进程"]
        IPC["ipc-handlers.ts（改：tag 2 频道）"]
        PRE["preload/index.ts（改：tagRename/tagMerge）"]
    end
    subgraph core["core（纯 Node）"]
        TGS["«新» TagGovernanceService"]
        NOTESVC["NoteService（零改动，既有 update/create）"]
        HIST["HistoryService（零改动，body 去重天然零快照）"]
    end
    NS --> IL
    WC --> VE
    RR --> CMD
    VF --> VE
    VF --> VFB
    LI --> VE
    DG --> ME
    DG --> STORE
    DN --> STORE
    TE --> IL
    TE --> SB
    ST --> APP
    CMD --> STORE
    IL --> STORE
    VE --> STORE
    ME --> STORE
    SB --> STORE
    SBR --> STORE
    STORE --> PRE
    PRE --> IPC
    IPC --> TGS
    TGS --> NOTESVC
    NOTESVC --> HIST
    STORE -.config:set 既有通道.-> PRE
```

#### 1.3 关键设计问题定夺（D1–D6）

**D1 C37 文内搜索与既有 Ctrl/Cmd+F 的关系、Esc 层序插入位置与本批层序终态**（详见 1.8/1.9）：

- **同键两义的分派口径（OQ1 代理裁定采纳）**：注册表 `search.focus`（mod+f，shortcut-table.ts L107-116）**不加 when 守卫、run 内部分派**——快照有选中笔记且非编辑态 → 打开文内搜索栏（Typora/Obsidian/浏览器心智：笔记在场时页内查找优先）；无选中笔记或编辑态 → 维持现状（`searchFocusTick` 递增聚焦全局搜索框，SearchBar L34-38 消费不变）。用 run 分支而非 when 守卫的原因：when 谓词为假会整体拦截命令（连现状兜底路径也失去），分支式分派保证两态都可达且既有命令零回归。编辑态 mod+f 维持现状语义（编辑态文内搜索列 P1 不做，见 D2）。
- **文内搜索栏不入 overlayOpen 名单**：定位是「阅读区顶部下挂轻量条（非模态）」（PRD C37 P0），不遮挡正文、不应阻断 Ctrl+K/Ctrl+S 等全局快捷键（对照 advancedFilter 同为下挂但入名单——本条差异定夺：过滤面板是设置型面板打开即独占注意力，搜索栏是输入型会话且用户可能并行操作正文）；**入 closeTopLayer 层序**（PRD 明示「接入 closeTopLayer 层序登记」）。浮层组件禁止自建 window Esc 监听约定延续——栏内 ↑↓ 键为组件级 onKeyDown（arrowup/arrowdown 不在注册表，天然无冲突）。
- **本批 Esc 层序插入计划（四任务四层，三处同步纪律照批次 4）**：T02 lightbox（importDialog 之后）→ T05 inNoteFind（lightbox 之后）→ T07 unsavedChanges（inNoteFind 之后）→ T08 tagsManage（unsavedChanges 之后），全部位于浮层段末尾、焦点模式层之前。**本批插入后完整终态序表**（shortcut-table 头注序表 + closeTopLayer + App.tsx overlayOpen 名单 + shortcuts.test 清单四处同步）：

  > 浮层（commandPalette → quickSwitcher → shortcutHelp → settings → syncPanel → linkCollector → videoSaver → exportDialog（锁定）→ tagDialog（锁定）→ templateDialog → advancedFilter → backupDialog（锁定）→ importDialog（锁定）→ **lightbox → inNoteFind（非模态，不入 overlayOpen）→ unsavedChanges → tagsManage（锁定：执行中不关）**）→ 焦点模式 → 编辑态 → 搜索态

  overlayOpen 布尔名单（App.tsx L175-188 既有 13 项）+3 = **16 项**（lightboxSrc !== null、unsavedChangesOpen、tagsManageOpen；inNoteFindOpen 不入）。unsavedChanges 层位于编辑态层之前——确认框开着时 Esc 先关框（=「取消」语义），天然不会落入编辑态分支；tagsManage 经动作关闭保留执行期锁定（exportDialog/backupDialog 先例）。
- **编辑态 Esc 分支扩展（T07）**：closeTopLayer 编辑态分支（L94-97）由「直接 `editing: false`」改为「脏 → 打开确认框（intent=cancelEditing）；非脏 → 现状行为零回归」。

**D2 C37/C38/C42 正文高亮与定位的实现口径：DOM 后处理 vs rehype 插件；单文本节点匹配；定位意图状态机**（详见 1.8/1.9/1.13）：

- **高亮实现定夺 = DOM 后处理两遍确定性重放**，否 rehype 插件。理由：① 零新增依赖硬红线下，rehype 方案需手写 hast 文本节点切分与 span 注入，与既有 `rehypeRaw`/`rehypeCodeTables`/`rehypeHeadingAnchors` 插件栈及 `a`/`img` 组件拦截口径（ViewerEditor L356-399）深度纠缠，批次 3 D1 已以同款理由否决同类备选；② DOM 重放有在位先例——折叠重放 useLayoutEffect 两遍确定性重建（ViewerEditor L130-152：第一遍重置、第二遍按纯函数计划施加），本设计同构复制该模式：**第一遍 unwrap 全部既有 `.kb-find-hit` span 并对受影响父节点 `normalize()`（标准 DOM API，合并相邻文本节点、恢复 React 渲染原貌），第二遍以 TreeWalker 遍历文本节点 + `viewer-find.ts` 纯函数计划重新包裹**。重放触发依赖 `[body, 查询词, current, locateIntent, outlineCollapsed, editing]`，与折叠重放互不干扰（折叠只碰直接子元素 display/data 属性，高亮只碰文本节点层）。
- **匹配口径 = 渲染后 DOM 文本、大小写不敏感子串、单文本节点独立匹配**（PRD C37 P0「实现方案 S2 定夺——DOM 文本节点检索或源码映射，行为以本条为准」）：选 DOM 检索弃源码映射——渲染层口径自然满足「代码围栏内可见文本可命中」（PRD T05 手工验收明示），映射方案需渲染位置回源、复杂且脆弱。UTF-16 索引口径（DOM 文本节点即 UTF-16 字符串，indexOf 直接可用）；**跨内联元素边界的匹配不计**（如查询词恰好横跨 `<strong>` 两侧——单节点口径覆盖绝大多数场景，跨节点切分包裹复杂度高收益低，登记 UNCLEAR-1）。
- **共享抽象边界**：`lib/viewer-find.ts` 纯函数（node 可单测）承担全部可测逻辑——`planTextMatches(text, query)` 单文本匹配区间计划、`formatFindCount(current, total)` 计数文案（「{当前}/{总数}」/「未找到匹配内容」/空查询空串）、`nextCurrent/prevCurrent` 环绕流转；DOM 遍历与 span 包裹在 ViewerEditor 组件层（lib 零 DOM 约定不破——commands/shortcut-table 允许 import store 的先例下，DOM 工具仍留组件层最干净）。
- **C38 定位意图状态机（T06）**：store `locateIntent: { query } | null` 会话态；`lib/locate-intent.ts` 纯函数钉死时机语义——`createLocateIntent(query)`（trim 空 → null）、`reduceLocateIntent(intent, event)`（event ∈ consume|switchNote|newSearch|degrade；consume → 保留【OQ9：高亮持续至切换笔记或发起新搜索，无定时器淡出】；switchNote/newSearch/degrade → 清除）。接线：selectNote/clearSelection 置 null（切换笔记）；SearchBar doSearch 置 null（新搜索）；ViewerEditor 消费 effect 零命中走 degrade（降级正常打开）；**打开文内搜索栏 = 交接语义**——栏查询词预填 locateIntent.query 并清意图（P1「打开后搜索栏可直接续跳」的最简实现，登记 UNCLEAR-3）。
- **定位渲染时序**：消费 effect 依赖 `[locateIntent 引用, body, editing, selectedId]`，`requestAnimationFrame` 后执行（OutlinePanel jumpTo L57-68 先例）；scrollIntoView `behavior: reduce ? 'auto' : 'smooth'`（matchMedia prefers-reduced-motion，OutlinePanel 同款）；**仅阅读态定位**（编辑态 article 不渲染，bodyRef null 天然 no-op + effect 显式 editing 守卫双保险）；watcher 正文变化 → 重放 effect 重新施加高亮（OQ9 持续语义），命中消失（total=0）→ degrade 清除不定位；**滚动只在意图引用变化时触发**（body 更新重放高亮不重跳，防 watcher 刷新打断阅读位置，登记 UNCLEAR-6）。
- **C42 复用**：待办行点击 → `openNoteAndLocate(noteId, todo.text)`——与 C38 同一意图机制；同名/同文本歧义定位到首个匹配（PRD P1 口径，纯函数层 `planTextMatches` 首区间即首个，单测钉死）。

**D3 C39 确认框与 Esc 层序/编辑态状态机的交互；草稿镜像与 commitDraft 提取**（详见 1.10）：

- **拦截点定夺 = store 层守卫，非逐调用点改造**：selectNote（store.ts L313）是全应用「打开他篇笔记」的单一入口（列表行/命令面板/快速切换器/最近分区/侧栏/内链/每日笔记全部经它——L316 注释自证），在函数顶部加守卫即全路径覆盖：`editing && selectedId !== null && selectedId !== id && isDraftDirty(...)` → 打开确认框（intent=select+targetId）并 return（selectNote 返回类型 `Promise<void>` → `Promise<boolean>`，true=已选中、false=被守卫拦截——只增不改，既有调用方忽略返回值零回归）。**同篇重选不拦截**（PRD 触发点①限定「切换选中另一篇笔记」；同篇重选维持现状行为，登记 UNCLEAR-4）。
- **草稿可达性 = store 镜像**：确认框「保存并继续」需要在 store 层拿到草稿（草稿现为 MarkdownEditor 组件本地 useState L36-39）——定夺：MarkdownEditor 以 useEffect 将 `{title, tagsText, summary, body}` 镜像到 store `editorDraft`（仅编辑态非 null；卸载 effect 清空镜像与基线——单点清理覆盖一切退出路径）；挂载 effect 捕获 `editorBaseline`（进入编辑时快照，[] 依赖防 watcher 刷新 note prop 污染基线）。代价评估：每次击键一次 store.set——useSyncExternalStore 通知全订阅者，但 editorDraft 仅 MarkdownEditor 订阅、其余组件 selector 返回原语引用稳定不重渲染，击键本就要重渲染编辑器，可接受。
- **脏口径 = 逐字段 trim 后比对**（PRD「纯空白差异口径 S2 定夺，倾向 trim 后比对」——采纳 trim：行尾空白/首尾空格差异属录入噪音，不应触发打断；单测钉死）。纯函数 `isDraftDirty(baseline, draft)` 落 `lib/draft-guard.ts`（null 安全：任一为 null → false）。
- **commitDraft 提取（行为等价重构）**：现 doSave 的 CONFLICT window.confirm「覆盖保存/放弃」流（MarkdownEditor L71-100）提取为 store 动作 `commitDraft(draft): Promise<'saved'|'discarded'|'failed'>`——确认文案逐字不变、放弃分支重载磁盘+退编辑语义不变、错误落状态栏不变；MarkdownEditor.doSave 变为薄委托（setSaving 包裹），行为零变化（DOM 层无单测，隔离手工覆盖）。确认框「保存并继续」复用 commitDraft：failed → **不执行原意图**、留在编辑态（错误已在状态栏）；saved/discarded → 执行原意图。
- **「放弃更改」的守卫自锁解除**：执行原意图前 `store.set({ editorDraft: null })`（清镜像 → 守卫 isDraftDirty 判 false → selectNote 畅通）——否则守卫会对同一脏状态无限弹窗。
- **三意图编排**：select（targetId）/cancelEditing（保存成功后 `editing: false` 退出——草稿已存，退编辑安全）/delete（P1：保存成功后走 deleteSelected 既有 window.confirm 删除确认）。确认框自身 Esc = 「取消」（关框留编辑态，closeTopLayer unsavedChanges 层先于编辑态层命中）。
- **应用关闭保护（P1）本批不做**：before-quit 钩点（main/index.ts L339）现执行为同步 dispose 三连（vaultWatcher/mcpManager/syncManager/bulkManager），渲染层脏状态需新增 IPC 上报通道 + 异步协调（webContents.send → 等待渲染层应答 → 决定 preventDefault），与 dispose 时序交互复杂；P0 双触发点（切换/Esc）+ P1 删除前确认已闭环主要丢失路径。定夺：**顺延登记观察**（UNCLEAR-5），不为 P1 引入主进程新 IPC 面。

**D4 C40 串行写库 + 乐观锁 + 零快照噪音的实现口径**（详见 1.11）：

- **服务落位**：core 新 `TagGovernanceService`（纯 Node 零 electron，ipc-contract 显式断言钉死，fixtures tmpdir 可单测）——不扩展现有 TagService（其职责 = 枚举/过滤/计数只读面；治理是写编排，混入会污染只读服务契约）。构造注入 `(notes: NoteService, codec: FrontmatterCodec)`。
- **串行编排 = 私有循环参照 runSerial 口径不复用代码**（批次 4 D1 同款定夺）：BulkService.runSerial 为 private 且签名耦合批量域类型（BulkOutcome/BulkIssue/StepResult），参数化泛型改造收益低于耦合成本；TagGovernanceService 内一份私有串行循环（逐条检查、单条失败计 issues 简体中文不中断、已完成部分保留）。**P0 无取消频道**（PRD 未要求；单人工具规模下执行秒级，取消收益低——登记 UNCLEAR-7）；**单任务锁**（busy 标志，占用中发起 → ValidationError「已有标签治理任务进行中」，backup/import 先例同款）。
- **零快照噪音 = 既有去重规则天然达成，零改动**：逐篇 `readWithMtime` 取磁盘当前态 → `computeNextTags` 纯函数算新标签集 → `update(id, {...fresh, meta: {...fresh.meta, tags: nextTags}}, mtimeMs)`——patch.body 传 fresh.body（readWithMtime 刚读取，无竞态窗口）→ NoteService.update 的 historyHook（L154-160）收到 nextBody === previousContent 解析 body → **HistoryService 去重规则②（纯元数据变更跳过，history-service.ts L231-232）天然不产生快照**（事实基线 §5-13/§5-10 印证）。测试以 fixtures 断言「治理前后 `.kbmeta/history/<id>/` 零新增条目」。
- **逐篇用 readWithMtime 的 fresh 态重算标签**（而非 listAll 快照）：listAll 与 update 之间文件可能被外部修改——fresh 重算保证 computeNextTags 作用于磁盘真实态；mtime 乐观锁兜底（readWithMtime 与 update 间被改 → ConflictError 中文计 issues 不中断）。
- **同源合并语义（OQ5 代理裁定采纳）**：rename 时 target 已存在于全量标签集 → **自动转 merge 语义**（预览文案如实披露影响篇数）；两动作共用 computeNextTags 纯函数（替换：source → target 原位替换保序；去重：笔记已含 target 则仅移除 source——sanitizeTags trim/去空/去重保序口径，**不排序**——frontmatter.ts L111 实证 sanitizeTags 无排序，PRD「排序沿用 sanitizeTags 口径」读作「规范化口径沿用」，登记 UNCLEAR-8）；校验：source/target 非空且不同（渲染层对话框校验 + core 防御性 ValidationError 双层）。
- **预览计数零 IPC**：「将为 N 篇笔记更新标签。」的 N = 渲染层 store.notes 内存计算含 source 标签篇数（与 core 扫描口径一致：notes 活跃区全量、含 source 者）——不新增预览频道。
- **思源零破坏**：tags 在 noteFingerprint 内（siyuan-sync-planner.ts L132-143 实证）→ 受影响笔记下次同步按「本地改动」重推（既有语义）；`siyuan-sync.json` 结构不变；零新增属性；只改 tags 字段（body/id/type/createdAt 不变，updatedAt 更新为内容操作的合理语义与既有 update 一致）；置顶/最近（prefs.json）零触碰。
- **终态结果**：`TagGovernResult { successCount, failCount, issues: Array<{ id, title?, message }> }`（镜像 BulkIssue 形态 types.ts L484-491）；结果面板文案定稿「更新完成：成功 N 篇 · 失败 M 篇」+ 失败原因逐条；执行完 `refreshNotes` + `refreshTags`（watcher 亦触发，双保险即时一致——handleBulkProgress 终态刷新先例）。

**D5 C42 待办解析：行扫描正则 vs Markdown AST；围栏/行内代码排除；缩进折算**（详见 1.13）：

- **定夺 = 手写行扫描正则口径，不引 AST/remark 插件**。理由：① 零新增依赖硬红线——既有 remark-gfm 只经 ReactMarkdown 渲染管线消费（hast 遍历需另引 unified/remark-parse 系 API 面，仓库未使用且属新增依赖面）；② GFM 任务列表语法简单固定（行首标记 + `[ ]`/`[x]`/`[X]`），行扫描 + 围栏状态机完全覆盖；③ 先例成熟——headings.ts/wiki-links.ts/preview-text.ts 三个纯函数模块均为行扫描口径且单测钉死。
- **围栏排除 = headings.ts 同款状态机**（L95-115 实证口径）：开围栏 ≤3 前导空格 + ≥3 连续 `` ` `` 或 `~`；闭围栏须同字符且长度 ≥ 开围栏；未闭合围栏至文档尾全部排除。围栏内任务行不提取。
- **行内代码排除 = 行首锚定天然达成**：任务标记正则锚定「行首（≤前导空白）+ 标记」——行内代码跨度（成对反引号之间）的内容不会出现在行首标记位置（如 `` `- [ ] 假项` `` 行首是反引号，不匹配）；wiki-links.ts 的成对反引号跨度配对口径作为防御性登记（文本段内的反引号不影响任务判定）。**任务文本原样保留反引号**（不剥离——定位查询词与渲染 DOM 文本可能不一致 → 定位失败自然降级正常打开，D2 降级口径兜底，登记 UNCLEAR-9）。
- **缩进折算口径（单测钉死）**：前导空白折算空格数（tab = 2 空格），`indentLevel = floor(折算空格数 / 2)`；无上限（嵌套多深算多深）。checked 判定：`[x]`/`[X]` → true，`[ ]` → false（大小写仅 x/X 两态，GFM 口径）。空文本项（`- [ ]` 后无内容或纯空白）跳过（噪音口径，PRD 明示）。
- **收集与缓存**：`collectTodos(notes)` 模块级单条目引用缓存（以 notes 数组引用为键，buildLinkGraph 单条目缓存先例 §1.3-D1 批次 3）——watcher 刷新新引用才重算，O(Σ body) 毫秒级（C01 先例已验证个人库规模可行）；**仅活跃区**（trashNotes 不扫描——待办视图数据源 = store.notes）；orderIndex = 单篇内文档序从 0 起。
- **P1 裁量**：侧栏未完成计数徽标**做**（侧栏类型计数先例 L34-38 同款 useMemo，成本低发现性高）；「显示已完成」开关**顺延**（PRD P1「应该」项非承诺——视图语义「还要做什么」已由 P0 仅未完成钉死，开关留观察，登记 UNCLEAR-10）。

**D6 C35 字数统计的剥离管线与 OQ8 口径落地**（详见 1.6）：

- **不复用 extractPreviewText**：preview-text.ts 剥离管线①整段移除代码围栏（L103 stripFences）且截断 200 码点——与 C35「代码围栏内容保留为文本」口径直接冲突；且摘要截断会少计。**新落 `lib/word-count.ts` 独立管线**，剥离正则集镜像 preview-text 同款（IMAGE_SYNTAX_RE L22 口径、链接锚文本保留 L109 同款正则——lib 层零依赖原则本地登记，preview-text 先例注释 L31 同款手法）。
- **管线顺序（单测逐项钉死）**：① 代码围栏——围栏标记行（三反引号或 ~~~ 开闭行本身）移除、**围栏内容行保留为文本**（未闭合围栏内容保留至文档尾）；② 图片语法整段移除（`![alt](target)` 与 `![alt][ref]` 两形态）；③ 链接语法 → 保留锚文本（`[锚](url)` → `锚`）；④ 计数——CJK 字符逐字计（`\p{Script=Han}` 码点口径）+ 连续非 CJK 字母/数字串计 1 词（`/[A-Za-z0-9]+/g`）；标点/空白/符号不计（天然落入两规则之外）；⑤ `minutes = chars === 0 ? 0 : Math.ceil(chars / 400)`（OQ8 代理裁定：中文阅读速度 400 字/分向上取整）。
- **HTML 标签不剥离**：PRD 口径明文「剥离图片语法与链接语法（保留锚文本）后的可见文本」仅列两项剥离——按字面执行；边缘：`<font color=red>` 类标签的字母段会计入词数（符号不计）——登记 UNCLEAR-11（若主理人要求严格「可见文本」，管线④前加一行标签剥离即可，改动面一处）。
- **展示口径**：viewer-meta 行尾（既有 viewer-time「更新于」span 之后——ViewerEditor L337 实证 meta 行实际末尾；PRD 线框「来源：… 约 1234 字」语义一致）追加「约 {n} 字 · 阅读约 {m} 分钟」；`n = 0` 整段隐藏；`useMemo([body])` 零 IPC；编辑态不显示（P0 仅阅读态——editing 分支整个替换为 MarkdownEditor，天然不渲染）。千分位格式化列 P1 不做（PRD「若做则文案定稿含千分位逗号」——本批不做则 P0 文案「约 {n} 字」不变，登记 UNCLEAR-12）。

#### 1.4 C33 列表排序方式（T01）

##### 1.4.1 配置段与契约（只增不改，四度先例同款）

```ts
// src/shared/types.ts（AppConfig 第八段）
/** 列表排序方式（0.12.0 批次 5-1 C33 新增；normalizeConfig 保证补默认，必选） */
export type ListSortMode = 'updated' | 'created' | 'title';
export interface ListConfig { sort: ListSortMode }
// AppConfig += list: ListConfig（注释惯例：旧版本配置文件缺失该段时补默认值，不改动已有设置）
```

- `normalizeConfig`（config-store.ts L80）：`listRaw = isPlainObject(raw['list']) ? raw['list'] : {}`；`sort ∈ {'updated','created','title'}` 原样采纳、缺失/非法回落 `defaults.list.sort`（reading/theme 段同款三值枚举写法 L136-152）。
- `mergeConfigPatch`（L154）：`list: { ...current.list, ...(patch.list ?? {}) }`（按字段合并，reading/theme 同款）；`ConfigPatch`（shared/ipc.ts L255）增 `list?: Partial<ListConfig>`。
- `defaultConfig()`（main/index.ts L63）：`list: { sort: 'updated' }`——**默认档 = 现状（updatedAt 倒序）零回归**。
- IPC 契约：`config:set` 既有频道零改动（ConfigPatch 类型增量经 ipc-contract 既有循环覆盖；如契约测试对 ConfigPatch 有显式字段断言则同步增量——实施时以测试现状为准）。

##### 1.4.2 排序纯函数（`src/renderer/lib/note-sort.ts`）

```ts
export function sortNotes(notes: Note[], mode: ListSortMode): Note[];
```

- `updated`：updatedAt 倒序——比较器 `(a, b) => a.meta.updatedAt < b.meta.updatedAt ? 1 : a.meta.updatedAt > b.meta.updatedAt ? -1 : 0`（**相等返 0**，依赖 ES2019 稳定排序保持原序——与既有 listAll 的 `< ? 1 : -1` 写法（note-service.ts L261）相比是严格改良，同时间戳并列稳定口径单测钉死）；`created`：createdAt 同构倒序；`title`：`localeCompare('zh-Hans-CN')` 升序（tag-service.ts L20 先例口径）。
- 永不原地排序（`[...notes].sort()`）；空列表/单元素直返；默认档输出与输入同序（listAll 已按 updatedAt 倒序——零回归断言）。

##### 1.4.3 UI 接线（ItemList + store）

- store 动作 `setListSort(mode: ListSortMode)`：`kb.setConfig({ list: { sort: mode } })` → `store.set({ config: next })`（SettingsDialog applyPatch L93-101 既有通道同款：变更即存即效免重启）→ 失败落状态栏（run 包裹）。
- ItemList 普通列表模式（L419-456 分支）：头部 `list-header list-header-bulk` 行（L421-424）「共 N 条」与 BulkHeaderControls 之间插入排序控件——`排序:` 标签 + 原生 `<select>`（三 option：更新时间/创建时间/标题，文案定稿逐字）+ token 化样式（global.css 增量块）。**仅普通列表模式渲染**：搜索模式（L359 头部，得分序）与回收站视图（L311 头部）不显示、行为不变。
- 排序接线：`sortMode = useApp(s => s.config?.list?.sort ?? 'updated')`（防御式缺省与默认档一致）；`sorted = useMemo(() => sortNotes(filtered, sortMode), [filtered, sortMode])`——置顶分组在 sorted 上 filter（置顶组恒显顶部、**组内按所选字段排序**；L412-417 分组结构不变，pinnedNotes/restNotes 各保持组内序）。watcher 刷新 notes 新引用 → filtered/sorted 自动重算（实时保持）。
- `computeVisibleIds`（store.ts L516）**零改动**——排序不改变可见集合，批量「选中 ∩ 可见」口径不变；viewSignature（ItemList L184）不含排序（排序切换不清选择集——视图未变）。

#### 1.5 C34 图片放大查看（T02）

- **store**：`lightboxSrc: string | null`（会话态不落盘；null = 关闭）+ 动作 `openLightbox(src)` / `closeLightbox()`。
- **接线**：ViewerEditor `MediaImage`（L34-56）与外部 URL 图片同组件——`img` 元素加 `onClick`（cursor: zoom-in 样式）→ `openLightbox(src)`；失败占位分支（img-fallback span）无 img 元素天然不可点。站内媒体与外部 URL 同一组件处理（P1 全覆盖达成）；`isMediaSrc`/`toMediaUrl` 字节路径口径零改动。
- **ImageLightbox 组件**：全屏遮罩（`.lightbox-mask` token 暗遮罩）+ 居中 `<img>`（`object-fit: contain` 等比适配窗口，max-width/max-height 走 token 布局族）+「关闭」按钮（文案定稿）；关闭路径三选一：点击遮罩 / Esc（closeTopLayer lightbox 层）/ 关闭按钮；**禁止自建 window Esc 监听**（共享约定）。加载失败：lightbox 内 img onError → 占位文案「图片加载失败」（与既有 img-fallback 口径一致）。多图独立开合：单一 lightboxSrc 状态，关闭即清、再开即新（无状态残留）。
- **层序登记（三处同步 + 测试清单）**：closeTopLayer 在 importDialog 之后、焦点模式之前插入 lightbox 层（`s.lightboxSrc !== null → closeLightbox`）；App.tsx overlayOpen 名单 +`lightboxSrc !== null`；shortcuts.test 增量断言（入层 + overlayOpen 名单源码级静态断言先例 L537-544 同款）。
- **零写零 IPC**：图片字节走既有 kbmedia:// 协议 / 外部 URL 原样；放大前后笔记 `.md` 字节 hash 不变（隔离手工 DevTools 核验）；`prefers-reduced-motion` 下无入场动画（批次 4 微交互分区全局归零规则天然覆盖，如添加入场则走既有动效 token 档）。
- P2（滚轮缩放/拖拽平移/上下张导航）本批不承诺（PRD 明示）。

#### 1.6 C35 字数与阅读时长（T03）

- **纯函数（`src/renderer/lib/word-count.ts`）**：

```ts
export const READING_SPEED_CPM = 400;   // OQ8 代理裁定：中文阅读速度 400 字/分
export interface WordCountResult { chars: number; minutes: number }
export function countWords(body: string): WordCountResult;
```

管线与口径见 D6（围栏内容保留为文本/图片语法剥离/链接保留锚文本/CJK 逐字 + 非 CJK 词段计 1/标点不计/⌈n/400⌉）。
- **展示接线（ViewerEditor viewer-meta L323-338）**：行尾（viewer-time span 之后）追加 `<span className="viewer-words">约 {n} 字 · 阅读约 {m} 分钟</span>`；`wc = useMemo(() => countWords(body), [body])`（watcher 改正文实时跟随）；`wc.chars === 0` 整段隐藏不显示；link/video/music 类型同用 body 口径（body 空则隐藏——四类型统一）。编辑态不显示（editing 分支不渲染 meta 行，天然达成）。
- 零 IPC 零写文件（数据源 = 内存 Note.body）；P1 编辑态实时字数/千分位不做（登记 UNCLEAR-12）；P2 全库统计范围外。

#### 1.7 C36 随机回顾（T04）

- **纯函数（`src/renderer/lib/random-review.ts`）**：

```ts
/** 均匀随机抽取：排除当前选中笔记；空池返回 null；random 可注入（默认 Math.random）供固定种子单测 */
export function pickRandomNote(notes: Note[], excludeId: string | null, random: () => number = Math.random): string | null;
```

实现：候选 = excludeId 过滤后集合（null → 全量）；空 → null；`index = Math.floor(random() * len)`（clamp 防御 `Math.min(index, len - 1)`）；返回候选 id。均匀性 = 等概率区间划分（固定种子 LCG 注入单测频率断言，容差口径）。
- **命令面板动作（commands.ts）**：`view.randomReview`「随机回顾」（group 动作；keywords：回顾/复习/随机/重访；when 恒真——空池经状态栏提示不拦截动作可见性）。run：快照读 notes + selectedId → `pickRandomNote` → null → `statusMessage`「暂无可回顾的笔记」（statusMessage 先例，5s 自动清除 StatusBar L18 既有）；非 null → `void run(() => selectNote(id))`（走既有路径，最近访问记录为预期联动——selectNote L316-320 单一记录点天然覆盖）。再次执行可重抽（无会话状态）。
- P1 加权口径（越旧越易抽中）不做（均匀随机先跑通，登记观察）；P2 回顾标记/侧栏入口不做（prefs 结构演进红线 + 克制）。零写文件零新增 IPC。

#### 1.8 C37 文内搜索（T05）

##### 1.8.1 匹配纯函数（`src/renderer/lib/viewer-find.ts`）

```ts
/** 单文本大小写不敏感子串匹配计划：返回 [start, end) UTF-16 偏移区间数组（文档序）；空查询 → [] */
export function planTextMatches(text: string, query: string): Array<[number, number]>;
export function countTextMatches(text: string, query: string): number;
/** 计数文案：空查询 → ''；total=0 且查询非空 → '未找到匹配内容'；否则 '{current+1}/{total}'（文案定稿「3/17」形态） */
export function formatFindCount(current: number, total: number): string;
/** 环绕流转（total=0 → 原值；↑/↓ 共用） */
export function nextCurrent(current: number, total: number): number;
export function prevCurrent(current: number, total: number): number;
```

实现：`toLowerCase()` 双侧归一 + `indexOf` 循环（ItemList Highlighted 组件 L121-138 同款口径——该组件是搜索列表 `<mark>` 高亮的既有单一来源，本模块是正文高亮的对应物，口径一致）。

##### 1.8.2 store 会话态与注册表分派

- store：`inNoteFindOpen: boolean`（初值 false）、`inNoteFindQuery: string`（初值 ''）、`inNoteFindCurrent: number`（初值 0）——会话态不落盘（批次 3 outlineCollapsed/exportLastDir 会话态先例注释同款登记；与本 PRD OQ2 无关）；动作 `openInNoteFind()`（= Ctrl+F run 分派体：已开 no-op；预填 `locateIntent?.query ?? ''` 并清意图——D2 交接语义）、`closeInNoteFind()`（关 + 重置 query/current）、`setInNoteFindQuery(q)`（query 变更 → current 重置 0）、`stepInNoteFind(dir: 1 | -1)`（next/prev 流转）。**selectNote/clearSelection 的 store.set 补丁增加三项重置**（切换笔记/清除选中即关闭并重置——PRD P0 会话态口径，L315/L325 两处增量）。
- 注册表 `search.focus`（shortcut-table.ts）：keys/label 更新——label 改「文内搜索 / 聚焦搜索框」（帮助面板 ShortcutHelpDialog 从注册表渲染 label，文案同步天然达成；SearchBar kbd chip 仅显示组合键无文案，零改动）；run 分派见 D1。`overlay.close` label 追加文内搜索层文案（L132 先例惯例）。
- Esc：closeTopLayer 在 lightbox 之后、unsavedChanges 之前插入 inNoteFind 层（`s.inNoteFindOpen → closeInNoteFind()`）。**不入 overlayOpen 名单**（D1 定夺）。

##### 1.8.3 ViewerFindBar 组件与高亮重放（ViewerEditor）

- **ViewerFindBar.tsx**：阅读区顶部下挂轻量条（viewer-header 之下 sticky 下挂、随正文滚动不消失——实施以 .viewer 既有滚动容器结构为准；z-index 45 族与大纲面板同族）：输入框（占位文案定稿「在笔记中查找…」，打开即 autofocus）+ 计数区（`formatFindCount(inNoteFindCurrent, total)`——「3/17」/「未找到匹配内容」/空查询空串）+「↑」「↓」按钮（字符图标零资源；prevCurrent/nextCurrent）+「✕」关闭按钮。输入 onChange → setInNoteFindQuery（实时重算）；onKeyDown ArrowUp/ArrowDown → step（组件级处理，注册表无 arrow 定义天然不冲突）。
- **total 计算与高亮重放（ViewerEditor 内共享 effect，D2 口径）**：

```
useLayoutEffect([body, inNoteFindOpen, inNoteFindQuery, inNoteFindCurrent, locateIntent, outlineCollapsed, editing]):
  第一遍：unwrap 全部 .kb-find-hit span + 受影响父节点 normalize()（恢复 React 渲染原貌）
  第二遍：决议活动计划——inNoteFindOpen && query 非空 → 文内搜索计划（全部命中弱化底色 span.kb-find-hit，
          第 current 处追加 .kb-find-hit-current 主色强调）；
          否则 locateIntent 非空 → 定位计划（全部弱化 + 首个强调）；否则无高亮
  施加：TreeWalker 遍历 .viewer-body 文本节点 → 逐节点 planTextMatches → 区间切分包裹 span（UTF-16 偏移）
  滚动：文内搜索模式 current 引用变化 / 定位模式意图引用变化 → rAF + scrollIntoView
        （behavior: reduce ? 'auto' : 'smooth'，OutlinePanel L65-66 同款；body 更新重放高亮不重跳——UNCLEAR-6）
```

  与折叠重放（L130-152）共存：折叠只碰直接子元素 display/data 属性、高亮只碰文本节点层，互不干扰；重放幂等（依赖变化即全量重建）。编辑态 article 不渲染 → bodyRef null → no-op。
- **会话生命周期**：切换笔记/清除选中 → selectNote/clearSelection 重置三项（关栏清词）；零写文件零新增 IPC（渲染层）；P1 编辑态 textarea 搜索不做（D2/行为不残缺：阅读态 P0 闭环）；P2 区分大小写/全词开关不做（克制）。

#### 1.9 C38 搜索段落定位与正文高亮（T06）

- **纯函数（`src/renderer/lib/locate-intent.ts`）**：

```ts
export interface LocateIntent { query: string }
/** trim 后空 → null（空查询不产生定位意图） */
export function createLocateIntent(query: string): LocateIntent | null;
export type LocateEvent = 'consume' | 'switchNote' | 'newSearch' | 'degrade';
/** 时机语义单一来源（OQ9 代理裁定）：consume → 保留（高亮持续至切换笔记或发起新搜索）；其余 → 清除 */
export function reduceLocateIntent(intent: LocateIntent | null, event: LocateEvent): LocateIntent | null;
```

- **store**：`locateIntent: LocateIntent | null`（会话态不落盘）；动作 `openNoteAndLocate(id: string, query: string)`：

```
const intent = createLocateIntent(query);           // 空查询 → null → 普通打开
const selected = await selectNote(id);              // 返回 boolean（T07 增签名；守卫拦截 → false）
if (!selected) return;                              // 脏草稿确认框接管切换，定位意图不设（UNCLEAR-4 关联）
store.set({ locateIntent: intent });
```

  selectNote/clearSelection 既有 store.set 补丁增加 `locateIntent: null`（switchNote 时机）；SearchBar doSearch 的 set（L58）增加 `locateIntent: null`（newSearch 时机）。
- **ItemList 接线**：搜索模式命中行 onClick（L385）由 `rowClick(hit.id)` 改接 `openNoteAndLocate(hit.id, searchQuery)`——rowClick 既有签名保留（普通/回收站/批量模式行为零回归），搜索分支单独走定位入口（查询词 = searchQuery，口径与 C37 一致：大小写不敏感子串、首个正文命中）。
- **ViewerEditor 消费**：定位计划经 D2 共享重放 effect 施加（全部命中弱化 + 首个强调 + scrollIntoView 首个）；**零命中降级**：`store.set({ locateIntent: reduceLocateIntent(locateIntent, 'degrade') })`（= null）→ 正常打开不定位（标题/标签/meta 命中而正文无命中天然零命中——现状行为零回归）；watcher 正文变化后命中消失同走 degrade（OQ9）。
- **P1**：多命中状态栏轻提示「正文命中 N 处」（消费 effect 内 total > 1 时 statusMessage，一次性——意图消费后清除防重复提示）；搜索栏续跳联动 = D2 交接语义（打开文内搜索栏预填意图查询词）。
- 互斥口径：定位仅阅读态发生（编辑态进入不触发——effect 守卫）；焦点模式下不受干扰（焦点模式隐藏侧栏/列表但阅读区保留，定位照常——无互斥必要）；零写文件零新增 IPC；定位前后笔记 `.md` 字节 hash 不变。P2 思源式命中段落预览列表本批不承诺。

#### 1.10 C39 未保存更改保护（T07）

##### 1.10.1 纯函数（`src/renderer/lib/draft-guard.ts`）

```ts
/** 编辑器草稿四字段（镜像 store.editorDraft / editorBaseline 同构） */
export interface EditorDraft { title: string; tagsText: string; summary: string; body: string }
/** 脏判定：逐字段 trim 后比对（D3 口径）；任一为 null → false（无镜像不判脏） */
export function isDraftDirty(baseline: EditorDraft | null, draft: EditorDraft | null): boolean;
/** 草稿 tagsText → 标签数组（MarkdownEditor 既有 parseTags 口径提取单一来源：逗号/中文逗号/空格分隔） */
export function parseDraftTags(tagsText: string): string[];
```

##### 1.10.2 store 状态机（D3 定夺落地）

- 新增字段：`editorDraft: EditorDraft | null`（初值 null）、`editorBaseline: EditorDraft | null`（初值 null）、`unsavedChangesOpen: boolean`（初值 false，入 overlayOpen 名单与 Esc 层序）、`unsavedPendingIntent: { kind: 'select'; targetId: string } | { kind: 'cancelEditing' } | { kind: 'delete' } | null`（初值 null）。
- **MarkdownEditor 接线**：挂载 effect（[] 依赖）捕获 baseline = `{ title: note.meta.title, tagsText: note.meta.tags.join(', '), summary: note.meta.summary ?? '', body: note.body }` → store.set；草稿四 state 变化 useEffect 镜像 → `store.set({ editorDraft: {...} })`；**卸载 effect 清镜像与基线**（单点清理覆盖一切退出路径：保存/取消/Esc/切换）。parseTags useCallback 改委托 `parseDraftTags`（口径单一来源，行为零变化）。
- **doSave 委托 commitDraft**（行为等价重构，D3）：`commitDraft(draft): Promise<DraftCommitOutcome>` 落 store——CONFLICT window.confirm 文案逐字沿用（L78「该笔记已被其他程序（或 MCP 客户端）修改。\n\n确定「覆盖保存」？取消则放弃本次修改并重新加载。」）、覆盖分支重读 mtime + store.set({ selectedMtimeMs }) + 重试、放弃分支重载磁盘 + editing:false、错误落状态栏——全部既有语义原样搬移。doSave = setSaving 包裹 commitDraft。
- **selectNote 守卫**（D3）：顶部拦截（editing && 他篇 && 脏 → `store.set({ unsavedChangesOpen: true, unsavedPendingIntent: { kind: 'select', targetId: id } })` → return false）；返回类型 `Promise<boolean>`。
- **closeTopLayer 编辑态分支**：`if (s.editing) { if (isDraftDirty(s.editorBaseline, s.editorDraft)) { store.set({ unsavedChangesOpen: true, unsavedPendingIntent: { kind: 'cancelEditing' } }); return; } store.set({ editing: false }); return; }`——非脏路径现状零回归（OQ2 已批准的行为变更仅作用于脏路径）。
- **deleteSelected 扩展（P1）**：入口增加脏检查 → 同确认框（intent=delete）；非脏路径既有 window.confirm 流程零回归。
- **确认框三按钮编排**（UnsavedChangesDialog 组件内）：
  - 「保存并继续」→ `commitDraft(editorDraft)`：failed → 不执行原意图、留编辑态（错误已在状态栏）；saved/discarded → 关框 → 执行原意图（select → selectNote(targetId)；cancelEditing → store.set({ editing: false })；delete → deleteSelected()）。
  - 「放弃更改」→ `store.set({ editorDraft: null })`（解除守卫自锁，D3）→ 关框 → 执行原意图（selectNote 守卫判非脏放行；丢弃语义 = 现状行为）。
  - 「取消」/ 框自身 Esc（closeTopLayer unsavedChanges 层）→ 仅关框，留编辑态什么都不做。
- **任务锁语义**：commitDraft 执行期间禁用三按钮与关闭（防重复提交；无后台任务，await 即终态——比 backupDialog 锁定简单，登记说明）。
- **应用关闭保护（P1）本批不做**（D3 定夺：before-quit 同步 dispose 交互 + 新 IPC 面成本，P0 双触发点 + P1 删除确认已闭环主路径；顺延观察 UNCLEAR-5）。P2 脏标记视觉/自动保存草稿明确不做（PRD 范围外）。

##### 1.10.3 UnsavedChangesDialog 与层序

- 模态（`modal-mask` + `modal` 家族，`--layout-modal-width`）：标题「有未保存的更改」；提示「当前笔记的修改尚未保存。」；三按钮（文案定稿逐字，按视觉序 [取消] [放弃更改] [保存并继续]——PRD 线框同款；「保存并继续」btn-primary）。
- store：`unsavedChangesOpen` / 动作 `openUnsavedChanges(intent)` / `closeUnsavedChanges()`；App.tsx 挂载 + overlayOpen 名单；closeTopLayer 在 inNoteFind 之后、tagsManage 之前插入 unsavedChanges 层（Esc = 取消语义）。
- 零落盘（确认框为渲染层）；不改既有保存通道与 mtime 乐观锁语义。

#### 1.11 C40 标签重命名与合并（T08）

##### 1.11.1 core 服务（`src/core/tag-governance-service.ts`，纯 Node 零 electron）

```ts
/** 新标签集纯函数：source 原位替换为 target（保序）；笔记已含 target → 仅移除 source（去重）；
 *  规范化沿用 sanitizeTags 口径（trim/去空/去重保序，不排序——D4）；normalize 后无变化 → null */
export function computeNextTags(tags: string[], source: string, target: string): string[] | null;
export interface TagGovernResult {
  successCount: number;
  failCount: number;
  issues: Array<{ id: string; title?: string; message: string }>;  // 镜像 BulkIssue 形态；简体中文原因
}
export class TagGovernanceService {
  constructor(notes: NoteService, codec: FrontmatterCodec);
  /** 重命名：target 已存在于全量标签集 → 自动转合并语义（OQ5）；source/target 空或相同 → ValidationError */
  async rename(payload: { source: string; target: string }): Promise<TagGovernResult>;
  /** 合并：source 在每篇中被 target 替换（已含 target 者仅移除 source）；同校验 */
  async merge(payload: { source: string; target: string }): Promise<TagGovernResult>;
}
```

- 执行序列（rename/merge 共用私有 `govern(source, target)`）：单任务锁 busy（占用中 → ValidationError「已有标签治理任务进行中」）→ `notes.listAll()` 活跃区全量 → rename 转合并判定（取 listAll 全量 tags 并集判 target 是否已存在——零新增 IPC）→ 受影响集 = tags 含 source 者（保 listAll 序）→ 私有串行循环逐篇：`readWithMtime` → `computeNextTags(fresh.meta.tags, source, target)`（null → 计 skip 不计 fail——并发已改）→ `notes.update(fresh.meta.id, { ...fresh, meta: { ...fresh.meta, tags: nextTags } }, mtimeMs)`（**body 传 fresh.body → historyHook 去重规则②天然跳过 → 零快照噪音**，D4）→ 成功 successCount++；单条异常（ConflictError/NotFoundError 等）计 fail + issues `{ id, title, message: 中文原因 }` 不中断 → 终态 TagGovernResult。
- **零侵入红线**：只改 tags 字段（body/id/type/createdAt 不变；updatedAt 更新为内容操作合理语义与既有 update 一致）；置顶/最近（prefs.json）零触碰；`siyuan-sync.json` 结构不变；零新增 `custom-kb-*` 属性零转换逻辑；tags ∈ noteFingerprint → 受影响笔记下次同步按「本地改动」重推（既有语义非破坏）。
- P1 执行进度（n/N）本批不做（P0 结果面板覆盖正确性；单人工具规模秒级——UNCLEAR-7）；P2 撤销/使用统计范围外。

##### 1.11.2 IPC 契约（两频道，`<域>:<动作>` 惯例，tag 域既有 tag:list 同族）

| 频道 | 载荷 → 响应 | handlers 委托 |
|---|---|---|
| `tag:rename` | `{ source, target }` → `TagGovernResult` | `ctx.services.tagGovernance.rename(payload)` |
| `tag:merge` | `{ source, target }` → `TagGovernResult` | `ctx.services.tagGovernance.merge(payload)` |

- `shared/types.ts`：TagGovernResult；`shared/ipc.ts`：IPC 常量 2 枚（TagRename/TagMerge）+ KbApi 方法 `tagRename/tagMerge` + 载荷类型 `TagGovernPayload`；`CoreServiceBundle` 增 `tagGovernance`；装配 `createCoreServices`（或 ipc-handlers bundle 构造处——以现有装配点为准，notes/codec 先建后注入惯例）；preload 白名单 2 方法（纯 invoke 转发）；ipc-handlers 2 个 handle（信封 L244 既有）；`ipc-contract.test.ts` 循环自动覆盖 + 显式断言 describe（线名钉死、委托 `ctx.services.tagGovernance.*`、`core/tag-governance-service.ts` 不 import electron——history/backup/import 先例同款）；fixtures.ts TestEnv 装配 tagGovernance。
- 校验信封：source/target 空或相同 → ValidationError 中文（渲染层对话框校验前置 + core 防御双层）；busy 冲突 → ValidationError 中文。

##### 1.11.3 TagManageDialog 与入口

- 命令面板动作 `tags.manage`「标签管理」（group 动作；keywords：标签/重命名/合并/治理/tag；when 恒真）→ store `tagManageOpen: true`（会话态）+ `tagGovernRunning: boolean`（执行锁，任务锁语义照 exportDialog/backupDialog 先例）。
- **TagManageDialog.tsx**（模态，modal 家族）：标签列表（store.tags 全量 + 计数——`useMemo` 以 store.notes 内存计算含各标签篇数，**零 IPC**，D4）；选中源标签 → 模式切换「重命名…」（新标签名输入框，占位文案定稿「新标签名」）/「合并到…」（目标标签下拉，排除源标签自身）；实时预览「将为 N 篇笔记更新标签。」（N = notes 含 source 篇数内存计算；rename 转合并时预览如实披露——OQ5）；【执行】→ `kb.tagRename/tagMerge`（running 锁定：禁用关闭与执行，Esc 不关——closeTopLayer tagsManage 层经动作关闭保留锁定语义）→ 终态结果面板「更新完成：成功 N 篇 · 失败 M 篇」+ 失败原因逐条 → `refreshNotes` + `refreshTags`（watcher 亦触发，双保险列表/侧栏/搜索实时一致）。
- 层序登记：closeTopLayer 在 unsavedChanges 之后、焦点模式之前插入 tagsManage 层；App.tsx overlayOpen +tagsManageOpen；shortcuts.test 增量。
- P1 侧栏标签分区「管理」小入口不做（发现性增强留后续批次协同——PRD OQ5 口径）；一次多选源标签合并范围外。

#### 1.12 C41 每日笔记（T09）

- **纯函数（`src/renderer/lib/daily-note.ts`）**：

```ts
import { localDateStamp } from './templates';   // 本地时区 YYYY-MM-DD 单一来源（templates.ts L117 既有）
/** 今日标题（固定时钟注入可单测；本地时区非 UTC） */
export function dailyNoteTitle(now: Date): string;
/** 标题精确匹配（大小写敏感、去首尾空格口径）→ 命中多篇取 updatedAt 最新（ISO 字符串比较）；无命中 → null */
export function pickDailyNote(notes: Note[], title: string): Note | null;
```

- **store 动作 `openDailyNote()`**：

```
const title = dailyNoteTitle(new Date());
const existing = pickDailyNote(store.getSnapshot().notes, title);
if (existing !== null) { await selectNote(existing.meta.id); return; }   // 幂等：同日重复执行不产生重复笔记
const note = await kb.createNote({ meta: { id: '', type: 'note', title, tags: [], createdAt: '', updatedAt: '' },
  body: '', relativePath: '', absolutePath: undefined });                 // OQ4 代理裁定 P0 空正文克制口径；note:create 复用零新写路径
await refreshNotes();
await selectNote(note.meta.id);
store.set({ editing: true });                                              // 直接进入编辑态（模板新建先例 L456 同款）
store.set({ statusMessage: { kind: 'info', text: '已创建今日笔记' } });     // 文案定稿
```

  跨日自然翻转（明日 new Date() → 新标题 → 新建）。守卫交互边界：编辑脏草稿时执行本动作 → 新建分支的 selectNote 被守卫拦截（确认框接管切换；「保存并继续/放弃」后落于新笔记**阅读态**——进入编辑态语义让位草稿保护优先，边缘场景可接受）；打开已有篇分支同理由守卫自然覆盖，无特判。新建笔记无同步记录 → 下次推送按「新增」语义（C10 导入先例，零特殊处理）。
- **命令面板动作** `note.daily`「每日笔记」（group 动作；keywords：每日/日记/daily/今天/today）→ `void run(openDailyNote)`。
- **P1 快捷键 `daily.open`（mod+d）**：注册表增量（keys 'mod+d'——既有 k/o/f/s/e/?/Esc 均不撞，OQ4 代理裁定 P1 做；注册冲突检测开发期钉死）；label「每日笔记」category 导航；run = `void run(openDailyNote)`。shortcuts.test 增量（全表无冲突 + 派发断言）。
- P1 内置骨架「## 今天」不做（OQ4：P0 空正文，骨架待用户偏好裁定——UNCLEAR-13）；P2 昨日/明日导航与用户模板约定观察。零新增写路径（note:create 复用纪律）。

#### 1.13 C42 待办聚合视图（T10）

##### 1.13.1 提取纯函数（`src/renderer/lib/todo-extract.ts`）

```ts
export interface TodoItem {
  noteId: string;
  text: string;          // 任务项文本（`] ` 之后原样 trim；反引号不剥离——UNCLEAR-9）
  checked: boolean;      // [x]/[X] → true；[ ] → false
  indentLevel: number;   // 前导空白折算（tab=2 空格）floor(/2)——D5 口径
  orderIndex: number;    // 单篇内文档序从 0 起
}
/** 单篇提取：GFM 任务行 `^(前导空白)([-*+]) \[( |x|X)\] (.*)$`；围栏排除（headings.ts 同款状态机）；空文本跳过 */
export function extractTodos(noteId: string, body: string): TodoItem[];
/** 全量收集（活跃区 notes 序）；模块级单条目引用缓存（buildLinkGraph 先例）：notes 引用相同直返 */
export function collectTodos(notes: Note[]): TodoItem[];
```

- 口径要点（D5 定夺 + 单测钉死）：`- [ ]` / `- [x]` / `- [X]` 三态 + `*`/`+` 标记变体同容；缩进任意前导空白（列表嵌套多深算多深）；围栏内行一律不提取（三反引号/~~~ 开闭状态机，闭围栏同字符且 ≥ 开长度，未闭合至文档尾）；行首锚定天然排除行内代码形态（`` `- [ ] 假` `` 不提取）；空文本项（`- [ ]` 后纯空白）跳过；仅活跃区（trashNotes 不扫描）。
- **零写零 IPC**：数据源 = 内存 notes 全量 body（C01 反链全量扫描先例）；操作前后笔记 `.md` 字节 hash 不变。

##### 1.13.2 视图接线（store/Sidebar/ItemList）

- store：`viewTodos: boolean`（会话态不落盘——viewTrash L69-70 先例同款）；动作 `toggleTodoView()`（互斥收敛单点：`viewTodos = !cur, viewTrash = false`）；**互斥扩展（机械增量，逐点列明）**：Sidebar 类型项 onClick（L60）/标签项 onClick（L82）/回收站按钮（L115）三处 set 增加 `viewTodos: false`；commands.ts view.all（L96）/view.trash（L105）/filter.type.*（L150）/filter.tag.*（L161）四处同款；SearchBar doSearch（L58）同款——进入搜索即退出待办视图（与 viewTrash 退出规则完全对称）。
- **Sidebar「待办」入口**：回收站分区**之上**新增分区（PRD 线框建议位）：`type-item` 同族按钮「待办」（激活态 active；文案定稿）+ P1 未完成计数徽标（`collectTodos` → checked=false 计数，侧栏类型计数 L34-38 先例同款 useMemo）。onClick → toggleTodoView()。
- **ItemList 待办形态**：分支优先级 viewTrash（L308）→ **viewTodos（新）** → 搜索（L350）→ 普通（L419）——与搜索互斥（doSearch 已退出待办视图），顺序防御性排列。头部 `list-header list-header-bulk`：「待办 · N 项」+ **不渲染 BulkHeaderControls**（待办行非笔记，批量无意义——D5/UNCLEAR-10）；行 = 待办文本（单行截断 list-item-title 同族）+ 来源笔记标题 + 类型徽标（badge-* 家族）；点击行 → `openNoteAndLocate(todo.noteId, todo.text)`（复用 T05/T06 定位机制；歧义定位首个匹配口径）。
- **computeVisibleIds 扩展（防御）**：`viewTodos → []`（待办视图无批量语义；即使残留选择集交集为空「请先勾选要操作的笔记」兜底）；viewSignature（ItemList L184）增加 viewTodos 分量（视图切换清选择集惯例同款）。
- 空态：EmptyState 统一形态（C16 先例）——主「暂无待办」、副「笔记中未完成的清单事项会汇总在这里」（文案定稿逐字）。
- 实时性：useMemo([notes]) 随 watcher 刷新自动重算（collectTodos 单条目缓存）；进入待办视图无需额外刷新（notes 常驻内存，App.tsx viewTrash 刷新 effect L207-209 不扩展——待办视图零拉取需求）。
- P1「显示已完成」开关不做（UNCLEAR-10）；P2 分组展示/缩进视觉范围外；勾选回写源笔记明确出范围（PRD 红线）。

#### 1.14 零侵入与非回归策略

| 保护对象 | 策略 | 验证手段 |
|---|---|---|
| 笔记 `.md` 文件 | C33–C39/C41/C42 中仅 C40（tags 字段经 NoteService.update）与 C41（note:create 新建）触碰库——均为用户显式动作且落既有目录；其余八特性纯渲染层零写文件 | 每特性单测 fixtures hash 断言（C40：治理前后除受影响篇 tags 行外字节不变；C41：新建外既有篇不变）+ 隔离手工复核 |
| 思源同步 | 零新增属性零转换逻辑；C40 tags ∈ noteFingerprint → 「本地改动」重推（既有语义）；C41 新笔记无同步记录 → 「新增」推送（C10 先例）；`siyuan-sync.json` 结构不变 | T08 隔离思源实例验证重推语义；单测：同步记录文件不变、指纹输出随 tags 变化的既有断言 |
| watcher / 索引 / 倒排 | 库内零新增目录零 prefs 结构变更（全部会话态）；C40/C41 写 notes/ 经正常链 watcher 实时刷新、索引 reindexDoc 联动（既有语义） | 既有测试不改且通过；隔离手工列表实时一致走查 |
| 既有设置 | 仅 C33 新增 list 段（缺失补默认/非法回落/patch 合并/未知键保留）；其余特性零 config 变更 | config-store 单测增量（旧配置无 list 段行为不变断言）+ 既有断言不改且通过 |
| 既有快捷键与 Esc 层序 | 仅新增 mod+d 一条（daily.open，注册表无冲突）；Esc 层序插入四层（lightbox/inNoteFind/unsavedChanges/tagsManage），既有层相对序不变 | shortcuts.test 增量断言（新序表钉死 + overlayOpen 名单源码级静态断言先例）+ 既有断言不改且通过 |
| 编辑/保存通道 | C39 commitDraft 为行为等价提取（CONFLICT 文案/放弃重载/乐观锁语义逐字沿用）；doSave/保存 IPC/mtime 锁零语义变化 | 隔离手工：CONFLICT 场景沿用既有「覆盖/放弃」流；非脏路径零弹窗零回归 |
| 既有 token 与动效 | 新组件样式全 token 引用；暗色覆盖分区零改动（新类自动适配——颜色 token 已覆盖）；动效如添加入场走既有微交互分区 token 档（只增不改） | tokens.test 全断言零改动且通过（分区外零字面量/必备名单/豁免清单不动） |
| 测试基线 | v0.11.0 全量 972 例不回归；新增测试只增不改既有断言（config-store/shortcuts/ipc-contract/fixtures 为增量扩展） | 每迭代 `npm test` 全量绿 |

#### 1.15 框架与库选型及理由

- **零新增依赖**（硬约束，package.json dependencies/devDependencies 零变化）：排序/字数/随机/匹配规划/意图状态机/脏检测/日期标题/待办提取全部手写纯函数（口径需精确可控且可单测——headings/wiki-links/preview-text/advanced-filter 先例族）；高亮 = DOM 标准 API（TreeWalker/normalize/span 包裹），不引 rehype 插件；待办解析 = 行扫描正则，不引 remark/remark-parse AST 面；确认框/浮层 = 既有 modal 家族 CSS + React 条件渲染，不引 UI 库；随机 = Math.random 可注入，不引随机库。
- 落位理由：渲染层纯逻辑进 `src/renderer/lib/`（vitest node 环境收集 `src/**/*.test.ts` 无需 jsdom——批次 3 §1.10 现状）；core 治理服务进 `src/core/`（无 electron 依赖硬约定，ipc-contract 钉死，fixtures tmpdir 单测）；DOM 操作留组件层（lib 零 DOM 约定）；跨进程契约落 `shared/`（types/ipc/constants 惯例）。
- 不复用 preview-text 做字数统计：围栏整段移除口径与 C35「围栏内容保留为文本」冲突（D6）；不复用 Highlighted 组件（ItemList L121）做正文高亮：该组件服务 React 渲染树切片，正文高亮须 DOM 后处理（ReactMarkdown 产物不可控插节点）——口径镜像、实现分落。
- 不复用 BulkService.runSerial：private + 批量域类型耦合（D4，批次 4 D1 同款定夺）。

#### 1.16 测试设计（vitest，逐迭代成表；渲染层 DOM 交互无 jsdom 基建——批次 3 §1.10 先例，浮层/组件行为以隔离手工验证覆盖为准，纯逻辑一律下沉可单测层）

| 迭代 / 文件 | 关键用例 |
|------|----------|
| T01 `lib/__tests__/note-sort.test.ts`（新增） | 三档口径（updated/created 倒序、title localeCompare zh-Hans-CN 升序）；同时间戳/同标题并列稳定（比较器相等返 0 + 稳定排序保持原序）；空列表/单元素；默认档输出与输入同序（零回归）；不原地排序断言 |
| T01 `main/__tests__/config-store.test.ts`（增量） | 旧配置无 list 段补默认 'updated'；sort 非法值回落；mergeConfigPatch list 按字段合并（未提供沿用当前值）；writeConfig 未知键保留；既有断言不改且通过 |
| T02 `lib/__tests__/shortcuts.test.ts`（增量） | lightbox 入层序断言（importDialog 后、焦点前）；overlayOpen 名单含 lightboxSrc（源码级静态断言先例同款）；overlay.close label 含放大文案；命令表全量注册无冲突 |
| T03 `lib/__tests__/word-count.test.ts`（新增） | 中英混排（CJK 逐字 + 词段计 1）；代码围栏内容保留为文本（围栏标记行移除、未闭合至文档尾）；图片语法剥离（行内/引用式）；链接保留锚文本；标点/空白/符号不计；⌈n/400⌉ 取整；n=0 → chars 0 minutes 0；空正文 |
| T04 `lib/__tests__/random-review.test.ts`（新增） | 均匀性（固定种子 LCG 注入，大样本频率容差）；排除当前笔记；空池返回 null；单候选必中；excludeId null 全量；index clamp 防御 |
| T05 `lib/__tests__/viewer-find.test.ts`（新增） | 大小写不敏感子串；多命中区间计划（文档序/重叠口径——子串不重叠，连续命中）；空查询 → []；formatFindCount 三态（'3/17'/'未找到匹配内容'/''）；next/prev 环绕流转（total=0 原值/边界回绕）；CJK 与 UTF-16 偏移口径 |
| T05 `lib/__tests__/shortcuts.test.ts`（增量） | search.focus run 两态分派（有选中且非编辑态 → inNoteFindOpen；无选中/编辑态 → searchFocusTick 递增现状）；已开时 no-op；locateIntent 交接预填与清除；inNoteFind 入层序（lightbox 后）；overlay.close label 更新 |
| T06 `lib/__tests__/locate-intent.test.ts`（新增） | createLocateIntent（trim 空 → null/非空 → 对象）；reduceLocateIntent 时机（consume 保留；switchNote/newSearch/degrade 清除）；openNoteAndLocate 守卫拦截路径（selectNote false → 不设意图——store 层经隔离手工覆盖，纯函数层钉死语义） |
| T07 `lib/__tests__/draft-guard.test.ts`（新增） | 四字段各自变更判脏；纯空白差异（trim 口径）不判脏；baseline/draft null → false；parseDraftTags（逗号/中文逗号/空格分隔、trim 去空）；tagsText 顺序敏感口径 |
| T07 `lib/__tests__/shortcuts.test.ts`（增量） | 编辑态 Esc 脏 → unsavedChangesOpen + intent cancelEditing；非脏 → 现状 editing:false；unsavedChanges 入层序（inNoteFind 后、焦点前）且 Esc = 取消；overlayOpen 名单增量 |
| T08 `core/__tests__/tag-governance-service.test.ts`（新增，createTestEnv 惯例） | computeNextTags（原位替换保序/已含 target 仅移除 source 去重/无变化 null/trim 去重口径）；rename 转合并（target 存在 → merge 语义）；空/同名校验 ValidationError；受影响笔记全中；单条失败 issues 不中断（中文原因）；乐观锁冲突路径；**纯标签变更零快照断言（.kbmeta/history/ 零新增条目）**；body/id/type/createdAt 字节级不变（除 tags）；单任务锁互斥；置顶/最近/prefs 零触碰 |
| T08 `shared/__tests__/ipc-contract.test.ts`（增量） | tag:rename/tag:merge 显式断言（线名钉死、委托 ctx.services.tagGovernance.*、core/tag-governance-service.ts 不 import electron）；KbApi 两方法 |
| T08 `lib/__tests__/shortcuts.test.ts`（增量） | tagsManage 入层序（unsavedChanges 后、焦点前）；任务锁（tagGovernRunning 中 Esc 不关）；overlayOpen 名单增量 |
| T09 `lib/__tests__/daily-note.test.ts`（新增） | dailyNoteTitle 固定时钟注入（本地时区 YYYY-MM-DD、月末/年末/闰日边界）；pickDailyNote 精确匹配（大小写敏感/去首尾空格/无命中 null）；多篇同名取 updatedAt 最新；空 notes |
| T09 `lib/__tests__/shortcuts.test.ts`（增量） | daily.open mod+d 全表注册无冲突 + 派发断言（run → openDailyNote 触达） |
| T10 `lib/__tests__/todo-extract.test.ts`（新增） | `- [ ]`/`- [x]`/`- [X]`/`*`/`+` 变体；围栏排除（三反引号/~~~、开闭长度、未闭合至文档尾）；行内代码形态排除（行首反引号）；空文本跳过；缩进折算（tab=2 空格、floor(/2)、多层嵌套）；orderIndex 文档序；collectTodos 多篇收集与单条目缓存（同引用直返）；仅活跃区 |
| 既有回归（全批次） | note/media/history/bulk/siyuan/prefs/config-store/storage/template/tag 全部测试、mcp、shortcuts/fuzzy/headings/preview-text/wiki-links/advanced-filter/export-html 等既有测试不改且通过；渲染层无测试基建现状不破坏（新测试全部 node 可跑）；tokens.test 零改动全断言通过 |

---

### 2. 文件清单

标注：`[新增]` / `[修改]`；方括号内为归属迭代（跨迭代文件逐迭代标注）。路径相对项目根。**全批不改**：`package.json`、`CHANGELOG.md`（批次末 release_plan 阶段统一）、`README.md`、`electron.vite.config.ts`、`tsconfig*.json`、`src/core/vault.ts`、`src/core/vault-watcher.ts`、`src/core/safe-fs.ts`、`src/core/frontmatter.ts`、`src/core/note-service.ts`（C40 复用既有 create/update 路径，零签名变更）、`src/core/history-service.ts`（去重规则天然零快照，零改动）、`src/core/prefs-service.ts`（prefs 结构零变更）、`src/core/tag-service.ts`（只读面零触碰）、思源同步引擎/规划器/客户端/存储主体（语义零触碰）、MCP 工具主体、`src/renderer/lib/shortcuts.ts`（注册表本体零改动——本批仅新增一条 def）、`src/renderer/styles/__tests__/tokens.test.ts`（零改动，新类全 token 引用天然通过）、`src/renderer/components/SearchBar.tsx` 的 kbd chip（仅组合键显示零文案改动；其 doSearch 互斥扩展归 T10）。

```
knowledge-base/
└── src/
    ├── shared/
    │   ├── types.ts                       [修改][T01] ListSortMode / ListConfig / AppConfig.list
    │   │                                  [修改][T08] TagGovernResult
    │   ├── ipc.ts                         [修改][T01] ConfigPatch.list
    │   │                                  [修改][T08] tag:rename / tag:merge 频道 + KbApi + TagGovernPayload
    │   └── __tests__/
    │       └── ipc-contract.test.ts       [修改][T08] tag 2 频道显式断言（增量）
    ├── core/
    │   ├── tag-governance-service.ts      [新增][T08] TagGovernanceService + computeNextTags（纯 Node）
    │   └── __tests__/
    │       ├── fixtures.ts                [修改][T08] TestEnv 装配 tagGovernance
    │       └── tag-governance-service.test.ts [新增][T08]
    ├── main/
    │   ├── config-store.ts                [修改][T01] normalizeConfig list 段 + mergeConfigPatch
    │   ├── index.ts                       [修改][T01] defaultConfig list 段
    │   ├── ipc-handlers.ts                [修改][T08] bundle.tagGovernance 装配 + 2 频道注册
    │   └── __tests__/
    │       └── config-store.test.ts       [修改][T01] list 段增量用例
    ├── preload/
    │   └── index.ts                       [修改][T08] tagRename / tagMerge 白名单
    └── renderer/
        ├── api/
        │   └── kb.ts                      [修改][T08] tagRename / tagMerge 包装
        ├── state/
        │   └── store.ts                   [修改][T01] setListSort 动作
        │                                  [修改][T02] lightboxSrc + openLightbox/closeLightbox
        │                                  [修改][T05] inNoteFindOpen/Query/Current + open/close/setQuery/step 动作 + selectNote/clearSelection 重置接线
        │                                  [修改][T06] locateIntent + openNoteAndLocate + selectNote 返回 boolean + 清除接线
        │                                  [修改][T07] editorDraft/editorBaseline/unsavedChangesOpen/unsavedPendingIntent + selectNote 守卫 + commitDraft + deleteSelected 脏扩展
        │                                  [修改][T08] tagManageOpen/tagGovernRunning + open/close 动作
        │                                  [修改][T09] openDailyNote 动作
        │                                  [修改][T10] viewTodos + toggleTodoView + computeVisibleIds viewTodos 分支
        ├── App.tsx                        [修改][T02] overlayOpen 名单 + lightbox、ImageLightbox 挂载
        │                                  [修改][T07] overlayOpen 名单 + unsavedChanges、UnsavedChangesDialog 挂载
        │                                  [修改][T08] overlayOpen 名单 + tagsManage、TagManageDialog 挂载
        ├── lib/
        │   ├── note-sort.ts               [新增][T01] sortNotes 纯函数
        │   ├── word-count.ts              [新增][T03] countWords + READING_SPEED_CPM
        │   ├── random-review.ts           [新增][T04] pickRandomNote（可注入随机源）
        │   ├── viewer-find.ts             [新增][T05] planTextMatches/countTextMatches/formatFindCount/next/prevCurrent
        │   ├── locate-intent.ts           [新增][T06] createLocateIntent/reduceLocateIntent
        │   ├── draft-guard.ts             [新增][T07] isDraftDirty/parseDraftTags + EditorDraft
        │   ├── daily-note.ts              [新增][T09] dailyNoteTitle/pickDailyNote
        │   ├── todo-extract.ts            [新增][T10] extractTodos/collectTodos（单条目缓存）
        │   ├── commands.ts                [修改][T04] view.randomReview
        │   │                                  [修改][T08] tags.manage
        │   │                                  [修改][T09] note.daily
        │   │                                  [修改][T10] view.all/view.trash/filter.* 互斥扩展（viewTodos: false）
        │   ├── shortcut-table.ts          [修改][T02] closeTopLayer 插入 lightbox 层 + 头注序表 + overlay.close label
        │   │                                  [修改][T05] search.focus run 分派 + label + 插入 inNoteFind 层 + label
        │   │                                  [修改][T07] 编辑态分支脏检查 + 插入 unsavedChanges 层
        │   │                                  [修改][T08] 插入 tagsManage 层（任务锁）
        │   │                                  [修改][T09] daily.open（mod+d）
        │   └── __tests__/
        │       ├── note-sort.test.ts      [新增][T01]
        │       ├── word-count.test.ts     [新增][T03]
        │       ├── random-review.test.ts  [新增][T04]
        │       ├── viewer-find.test.ts    [新增][T05]
        │       ├── locate-intent.test.ts  [新增][T06]
        │       ├── draft-guard.test.ts    [新增][T07]
        │       ├── daily-note.test.ts     [新增][T09]
        │       ├── todo-extract.test.ts   [新增][T10]
        │       └── shortcuts.test.ts      [修改][T02][T05][T07][T08][T09] 层序/谓词/冲突增量（五次增量）
        └── components/
            ├── ImageLightbox.tsx          [新增][T02] 图片放大浮层（三路径关闭/失败占位）
            ├── ViewerFindBar.tsx          [新增][T05] 文内搜索栏（输入/计数/↑↓/✕）
            ├── UnsavedChangesDialog.tsx   [新增][T07] 未保存更改确认框（三按钮）
            ├── TagManageDialog.tsx        [新增][T08] 标签管理对话框（列表/计数/重命名/合并/预览/结果/任务锁）
            ├── ItemList.tsx               [修改][T01] 排序控件 + sortNotes 接线 + 置顶组内排序
            │                                  [修改][T06] 搜索命中行点击 → openNoteAndLocate
            │                                  [修改][T10] 待办视图形态 + EmptyState + 行点击定位 + viewSignature 扩展
            ├── ViewerEditor.tsx           [修改][T02] MediaImage/img onClick 接线
            │                                  [修改][T03] viewer-meta 行尾字数时长展示
            │                                  [修改][T05] 高亮重放 effect（两遍确定性重放）+ ViewerFindBar 挂载
            │                                  [修改][T06] 定位消费 effect（rAF/降级/P1 状态栏提示）
            ├── MarkdownEditor.tsx         [修改][T07] baseline 捕获 + 草稿镜像 + 卸载清理 + doSave 委托 commitDraft
            ├── Sidebar.tsx                [修改][T10] 「待办」入口（回收站分区之上）+ 计数徽标 + 互斥扩展三处
            ├── SearchBar.tsx              [修改][T06] doSearch 增加 locateIntent: null
            │                                  [修改][T10] doSearch 增加 viewTodos: false
            └── styles/
                └── global.css             [修改][T01] 排序控件样式（全 token）
                                           [修改][T02] lightbox 样式（遮罩/容器/关闭按钮，全 token 含暗色走查）
                                           [修改][T03] viewer-words 样式（全 token）
                                           [修改][T05] 搜索栏 + .kb-find-hit/.kb-find-hit-current 高亮样式（全 token）
                                           [修改][T07] 确认框样式（复用 modal 家族增量）
                                           [修改][T08] 标签管理对话框样式（复用 modal 家族增量）
                                           [修改][T10] 待办行样式（全 token）
```

合计（去重）：**新增 22 个文件**（8 个 lib 纯函数模块 + 8 个对应测试文件 + 4 个组件 + 1 个 core 服务 + 1 个 core 测试）、**修改 21 个文件**（跨迭代文件按各迭代分别计入 §7 任务行，任务行文件数合计 76 大于去重值 43）。零新增依赖；新增 IPC 频道 **2 枚**（tag:rename / tag:merge；C39 关闭保护顺延故零脏状态 IPC 面）。

---

### 3. 数据结构与接口

> 类图（`«模块»` = 纯函数模块，`«组件»` = React 组件，`«类型»` = 跨层契约类型）。

```mermaid
classDiagram
    direction LR

    %% ========== lib 纯函数模块（渲染层，node 可单测） ==========
    class NoteSortModule {
        <<模块 lib/note-sort.ts>>
        +sortNotes(notes: Note[], mode: ListSortMode) Note[]
    }
    class WordCountModule {
        <<模块 lib/word-count.ts>>
        +READING_SPEED_CPM number
        +countWords(body: string) WordCountResult
    }
    class RandomReviewModule {
        <<模块 lib/random-review.ts>>
        +pickRandomNote(notes, excludeId, random) string|null
    }
    class ViewerFindModule {
        <<模块 lib/viewer-find.ts>>
        +planTextMatches(text, query) Array~[number,number]~
        +countTextMatches(text, query) number
        +formatFindCount(current, total) string
        +nextCurrent(current, total) number
        +prevCurrent(current, total) number
    }
    class LocateIntentModule {
        <<模块 lib/locate-intent.ts>>
        +createLocateIntent(query) LocateIntent|null
        +reduceLocateIntent(intent, event) LocateIntent|null
    }
    class DraftGuardModule {
        <<模块 lib/draft-guard.ts>>
        +isDraftDirty(baseline, draft) boolean
        +parseDraftTags(tagsText) string[]
    }
    class DailyNoteModule {
        <<模块 lib/daily-note.ts>>
        +dailyNoteTitle(now: Date) string
        +pickDailyNote(notes, title) Note|null
    }
    class TodoExtractModule {
        <<模块 lib/todo-extract.ts>>
        +extractTodos(noteId, body) TodoItem[]
        +collectTodos(notes) TodoItem[]
    }

    %% ========== 跨层契约类型 ==========
    class ListSortMode {
        <<类型>>
        updated | created | title
    }
    class WordCountResult {
        +number chars
        +number minutes
    }
    class LocateIntent {
        +string query
    }
    class EditorDraft {
        +string title
        +string tagsText
        +string summary
        +string body
    }
    class TodoItem {
        +string noteId
        +string text
        +boolean checked
        +number indentLevel
        +number orderIndex
    }
    class TagGovernResult {
        +number successCount
        +number failCount
        +Array issues
    }

    %% ========== core 服务（T08） ==========
    class TagGovernanceService {
        -NoteService notes
        -FrontmatterCodec codec
        -boolean busy
        +rename(payload) Promise~TagGovernResult~
        +merge(payload) Promise~TagGovernResult~
        -govern(source, target) Promise~TagGovernResult~
    }
    class computeNextTags {
        <<纯函数 core>>
        +computeNextTags(tags, source, target) string[]|null
    }

    %% ========== 组件 ==========
    class ImageLightbox {
        <<组件 T02>>
        +src string|null
    }
    class ViewerFindBar {
        <<组件 T05>>
        +query string
        +current number
        +total number
    }
    class UnsavedChangesDialog {
        <<组件 T07>>
        +intent select|cancelEditing|delete
    }
    class TagManageDialog {
        <<组件 T08>>
        +mode rename|merge
        +running boolean
    }

    %% ========== store 增量切片 ==========
    class AppStateSlice5 {
        <<store.ts 增量字段>>
        +ListSortMode config.list.sort
        +string|null lightboxSrc
        +boolean inNoteFindOpen
        +string inNoteFindQuery
        +number inNoteFindCurrent
        +LocateIntent locateIntent
        +EditorDraft editorDraft
        +EditorDraft editorBaseline
        +boolean unsavedChangesOpen
        +object unsavedPendingIntent
        +boolean tagManageOpen
        +boolean tagGovernRunning
        +boolean viewTodos
    }

    NoteSortModule ..> ListSortMode : 入参
    WordCountModule ..> WordCountResult : 产出
    LocateIntentModule ..> LocateIntent : 产出/归约
    DraftGuardModule ..> EditorDraft : 入参
    TodoExtractModule ..> TodoItem : 产出
    TagGovernanceService ..> TagGovernResult : 产出
    TagGovernanceService o-- computeNextTags : 逐篇调用
    TagGovernanceService ..> NoteService : readWithMtime/update（body 不变→零快照）
    ImageLightbox ..> AppStateSlice5 : lightboxSrc
    ViewerFindBar ..> AppStateSlice5 : inNoteFind 三字段
    ViewerFindBar ..> ViewerFindModule : 计数/流转
    UnsavedChangesDialog ..> DraftGuardModule : commitDraft 前置
    TagManageDialog ..> TagGovernResult : 终态展示
    AppStateSlice5 ..> LocateIntent : locateIntent 会话态
    AppStateSlice5 ..> EditorDraft : 草稿镜像
```

关键接口补充说明：

- `selectNote(id): Promise<boolean>`（T07 签名增量）——true = 已选中；false = 被脏草稿守卫拦截（确认框接管）。既有调用方忽略返回值零回归；`openNoteAndLocate` 消费该值。
- `commitDraft(draft: EditorDraft): Promise<'saved' | 'discarded' | 'failed'>`（store 动作，T07）——CONFLICT window.confirm 流既有语义原样搬移；MarkdownEditor.doSave 与确认框「保存并继续」共用。
- `TagGovernanceService` 构造 `(notes, codec)` 注入惯例（IndexWriter/HistoryService 装配同款）；`CoreServiceBundle.tagGovernance`；busy 单任务锁。
- `computeNextTags(tags, source, target): string[] | null`——null = 规范化后无变化（调用方计 skip）；替换保序、去重、trim/去空沿用 sanitizeTags 口径（不排序，D4/UNCLEAR-8）。
- `AppState` 增量字段全部沿用既有惯例：布尔浮层字段、会话态对象/字符串字段（exportLastDir/lastBulkUndo 先例注释登记）、不落盘；进度/执行态为组件本地态或轻量 store 布尔（tagGovernRunning）。
- `TodoItem.indentLevel` 口径：前导空白折算（tab=2 空格）floor(/2)；`orderIndex` 单篇文档序从 0；`collectTodos` 模块级单条目引用缓存。

---

### 4. 程序调用流程

> 关键特性时序：①C37 文内搜索链路 ②C38 搜索段落定位链路 ③C39 草稿保护链路 ④C40 标签治理链路（批量写库）。其余特性（T01 排序/T02 放大/T03 字数/T04 回顾/T09 每日/T10 待办）为单组件/单动作直达链路，以 §7 完成判定与隔离手工覆盖。

**时序一：C37 文内搜索（Ctrl/Cmd+F → 高亮 → 流转 → Esc）**

```mermaid
sequenceDiagram
    participant U as 用户
    participant A as App(keydown)
    participant R as ShortcutRegistry
    participant S as store
    participant VE as ViewerEditor
    participant BAR as ViewerFindBar
    participant DOM as viewer-body(DOM)

    U->>A: Ctrl/Cmd+F（有选中笔记且非编辑态）
    A->>R: match(mod+f)
    R->>S: search.focus run 分派
    S->>S: openInNoteFind()——inNoteFindOpen=true，query 预填 locateIntent（交接）并清意图
    VE->>BAR: 条件渲染挂载（autofocus）
    U->>BAR: 输入「报销」
    BAR->>S: setInNoteFindQuery（current 重置 0）
    VE->>DOM: 高亮重放 useLayoutEffect——第一遍 unwrap+normalize；第二遍 TreeWalker+planTextMatches 包裹 span（弱化/当前强调）
    VE->>DOM: rAF scrollIntoView 当前命中（reduced-motion→auto）
    BAR->>BAR: formatFindCount(current,total) →「1/17」实时
    U->>BAR: ↓ / ↓按钮
    BAR->>S: stepInNoteFind(1)（nextCurrent 环绕）
    S-->>VE: current 变化 → 重放 + 滚动当前命中
    U->>A: Esc
    A->>S: closeTopLayer → inNoteFind 层 → closeInNoteFind()（关+重置）
    Note over U,DOM: 切换笔记（selectNote）→ 三项重置；全程零写文件零新增 IPC
```

**时序二：C38 搜索段落定位（命中行点击 → 渲染完成 → 定位高亮）**

```mermaid
sequenceDiagram
    participant U as 用户
    participant IL as ItemList(搜索模式)
    participant S as store
    participant VE as ViewerEditor
    participant DOM as viewer-body(DOM)

    U->>IL: 点击命中行「报销流程整理」
    IL->>S: openNoteAndLocate(hit.id, searchQuery)
    S->>S: createLocateIntent(query)——trim 空则 null
    S->>S: await selectNote(id)（守卫非脏放行，返回 true；同时清旧 locateIntent/inNoteFind）
    S->>S: store.set({ locateIntent })
    VE->>VE: 渲染完成 effect（依赖 locateIntent 引用/body/editing）
    VE->>DOM: rAF（OutlinePanel 先例）
    VE->>DOM: 重放高亮——全部命中弱化 + 首个强调
    VE->>DOM: scrollIntoView 首个命中（reduce→auto）
    VE->>S: P1：total>1 → statusMessage「正文命中 N 处」
    alt 零命中（正文无命中/仅标题命中/watcher 后消失）
        VE->>S: reduceLocateIntent(intent,'degrade') → null——降级正常打开
    end
    Note over S,DOM: OQ9 高亮持续至切换笔记（selectNote 清）或发起新搜索（doSearch 清）或打开文内搜索栏（交接预填清）
```

**时序三：C39 草稿保护（脏检测 → 确认框 → 三意图编排）**

```mermaid
sequenceDiagram
    participant U as 用户
    participant ME as MarkdownEditor
    participant S as store
    participant DLG as UnsavedChangesDialog
    participant SVC as commitDraft(store)

    ME->>S: 挂载捕获 editorBaseline（进入编辑时快照）+ 镜像 editorDraft（击键同步）
    U->>IL: 触发①点击他篇笔记（或触发②编辑态按 Esc / P1 删除）
    IL->>S: selectNote(targetId)
    S->>S: 守卫：editing && 他篇 && isDraftDirty(baseline, draft)
    S->>DLG: unsavedChangesOpen=true + intent={kind:'select',targetId}（overlayOpen+层序生效）
    alt 「保存并继续」
        DLG->>SVC: commitDraft(editorDraft)
        alt CONFLICT
            SVC->>U: window.confirm「覆盖保存？」（既有文案逐字）
            SVC->>SVC: 覆盖→重读 mtime 重试 / 放弃→重载+editing:false
        end
        SVC-->>DLG: 'saved'|'discarded' → 关框 → 执行原意图（selectNote(target) / editing:false / deleteSelected()）
        SVC-->>DLG: 'failed' → 不执行原意图，留编辑态（错误已在状态栏）
    else 「放弃更改」
        DLG->>S: editorDraft=null（解除守卫自锁）→ 执行原意图（守卫判非脏放行）
    else 「取消」/ 框自身 Esc
        DLG->>S: 仅关框，留编辑态
    end
    ME->>S: 卸载 effect 清 editorDraft/editorBaseline（单点覆盖一切退出路径）
    Note over S: 非脏路径零弹窗零回归（closeTopLayer 编辑态分支/ selectNote 守卫均判非脏直通现状行为）
```

**时序四：C40 标签治理（预览 → 串行写库 → 零快照 → 实时一致）**

```mermaid
sequenceDiagram
    participant U as 用户
    participant TMD as TagManageDialog
    participant S as store
    participant IPC as ipc-handlers(tag:rename/merge)
    participant TGS as TagGovernanceService(core)
    participant NS as NoteService
    participant H as HistoryService(钩子)

    U->>TMD: 命令面板「标签管理」→ 选源标签 → 重命名/合并
    TMD->>S: 预览「将为 N 篇笔记更新标签。」（store.notes 内存计数，零 IPC）
    U->>TMD: 【执行】（tagGovernRunning=true 任务锁，Esc 不关）
    TMD->>IPC: kb.tagRename({source,target})
    IPC->>TGS: rename（target 已存在 → 自动转 merge 语义）
    TGS->>TGS: busy 锁 + listAll + 受影响集（tags 含 source）
    loop 串行逐篇
        TGS->>NS: readWithMtime(id) → fresh 态
        TGS->>TGS: computeNextTags(fresh.tags, source, target)（替换/去重；null→skip）
        TGS->>NS: update(id, {...fresh, meta.tags=next}, mtime)
        NS->>H: onBeforeOverwrite——nextBody===prevBody → 去重规则②跳过（零快照噪音）
        NS-->>TGS: ConflictError 等 → 计 issues 中文不中断
    end
    TGS-->>TMD: TagGovernResult → 结果面板「更新完成：成功 N 篇 · 失败 M 篇」+ 逐条原因
    TMD->>S: refreshNotes + refreshTags（watcher 亦触发，双保险实时一致）
    Note over TGS,NS: 零侵入：只改 tags；body/id/type/createdAt 不变；prefs/siyuan-sync.json 零触碰；下次同步按「本地改动」重推（既有语义）
```

---

### 5. Anything UNCLEAR（含所做假设与默认口径）

以下各条均已按「最贴近 PRD 裁定 + 最小实现」做出假设并落入上文设计；主理人若推翻任一条，改动面已在条目内注明。

1. **正文高亮单文本节点匹配口径**：查询词跨内联元素边界（如横跨 `<strong>` 两侧）的匹配不计——单节点 TreeWalker 口径覆盖绝大多数场景，跨节点切分包裹复杂度高。假设：可接受（PRD 未细化跨节点口径）；若要求支持，重放 effect 需改为「拼接全文 + 偏移映射回节点」方案（一处改造，纯函数层 planTextMatches 不变）。
2. **编辑态文内搜索（C37 P1）本批不做**：阅读态 P0 闭环（PRD 明示「若 S2 评估成本高可整段顺延 P1 内不做——行为不残缺」）。编辑态 Ctrl/Cmd+F 维持现状（聚焦全局搜索框）。假设：textarea setSelectionRange 定位留后续批次；若要求本批做，MarkdownEditor 增选区定位分支（成本集中于 textarea 滚动与选区高亮观感）。
3. **定位意图与文内搜索栏的交接语义**：打开文内搜索栏时预填 locateIntent.query 并清除意图（P1「搜索栏可直接续跳」的最简实现）；栏关闭后定位高亮不恢复（意图已消耗）。假设：交接后用户心智以搜索栏为准；若要求保留定位高亮，栏关闭时恢复意图一处改定（但会出现双高亮源共存，不推荐）。
4. **编辑态同篇重选不拦截**：selectNote 守卫仅拦截「切换到另一篇」（PRD 触发点①字面）；编辑态点击当前笔记自身仍维持现状（重读 + editing:false 静默退编辑——既有行为零回归）。假设：PRD 未覆盖同篇重选场景；若要求同篇重选也保护，守卫去掉 `selectedId !== id` 条件一处改定（但「点击自身刷新」的既有便利会受影响，倾向维持现状）。
5. **应用关闭保护（C39 P1）本批不做**：before-quit（main/index.ts L339）为同步 dispose 链，渲染层脏状态需新增 IPC 上报通道 + 异步应答协调，与 sync/bulk dispose 时序交互复杂；P0 双触发点（切换/Esc）+ P1 删除前确认已闭环主要丢失路径。假设：顺延登记观察池；若主理人要求本批做，增 `editor:dirty` 状态推送频道 + before-quit preventDefault 异步流（主进程改动面一个迭代级）。
6. **定位滚动只在意图引用变化时触发**：watcher 正文变化后重放高亮但不重跳（防外部刷新打断阅读位置；OQ9「高亮持续」语义保留）。假设：可接受；若要求正文刷新后重新定位到命中，消费 effect 依赖调整一处（竞态风险上升，倾向现状）。
7. **C40 P0 无取消/进度**：PRD P1「应该做执行进度」非承诺；单人工具规模受影响篇数通常 <100（秒级完成），P0 结果面板覆盖正确性。假设：顺延；若大库场景成痛点，runSerial 骨架 onItemDone 推送先例可低成本补 progress 频道（一迭代级增量）。
8. **computeNextTags「排序沿用 sanitizeTags 口径」读作规范化口径**：frontmatter.ts L111-125 实证 sanitizeTags = trim/去空/去重/保序（**无排序**）——故新标签集不做排序（替换保序 + 去重）。假设：PRD 语句中「排序」为「规范化」笔误或泛指；若要求字典序排序，computeNextTags 末尾加 sort 一行（但会与既有笔记 tags 存储序不一致，倾向现状）。
9. **待办文本原样保留反引号等语法字符**：`- [ ] 参见 \`note.md\`` 的 text 含反引号——定位查询词与渲染 DOM 文本（代码 span 无反引号）可能不一致 → 定位失败自然降级正常打开（D2 兜底）。假设：可接受（提取纯函数不引入语法剥离以保持 text 忠实）；若要求剥离后定位，extractTodos 增剥离分支（但显示文本也会变化，权衡后倾向现状）。
10. **C42「显示已完成」开关（P1）不做 + 待办视图无批量管理**：P0 仅未完成项已钉死视图语义；待办行非笔记实体，批量复选框语义不成立（computeVisibleIds viewTodos → [] 防御 + viewSignature 清理）。假设：顺延登记；若要求，开关为 ItemList 过滤一行增量（删除线样式 token 化）。
11. **C35 HTML 标签不剥离**：PRD 口径明文仅列「图片语法与链接语法」两项剥离——按字面执行；`<font color=red>` 类标签字母段会计入词数（符号不计）。假设：个人库 HTML 标签占比极低可接受；若要求严格可见文本，countWords 管线④前加一行标签剥离（改动面一处，单测补样例）。
12. **C35 千分位格式化（P1）不做**：本批文案维持 P0 定稿「约 {n} 字 · 阅读约 {m} 分钟」（PRD「若做则文案定稿含千分位逗号」——不做则 P0 文案不变，避免定稿口径漂移）。假设：顺延；若做，formatWordCount 一行 + 文案定稿更新。
13. **C41 内置骨架「## 今天」（P1）不做**：OQ4 代理裁定 P0 空正文克制口径；骨架待用户偏好裁定后定（成本增量极小——常量模板一行）。假设：空正文先跑通；若用户偏好骨架，dailyNoteTitle 旁增常量 + openDailyNote 一处传参。
14. **字符图标与视觉裁量**（lightbox 关闭按钮形态/待办 ☐ 字符/排序 select 原生控件样式微调）：零资源原则下的视觉裁量，S4 实施可在同族字符与既有 token 内微调（批次 3 UNCLEAR-14/批次 4 UNCLEAR-10 先例）。

---

## Part B：任务分解

### 6. 依赖包清单

```
（无新增——package.json dependencies / devDependencies 零变化）

复用既有能力：
- React 18 + useSyncExternalStore：store 与组件（既有，不引状态管理库）
- react-markdown 9 + remark-gfm + rehype-raw 既有渲染管线：正文渲染零改动（高亮为渲染后 DOM 后处理）
- DOM 标准 API：TreeWalker / Node.normalize / Range 切分包裹（高亮重放，零依赖）
- Electron 33 既有通道：config:set（C33 排序变更即存）/ note:create（C41 复用）/ note:update（C40 经 NoteService）
- Node fs / crypto：TagGovernanceService 经 NoteService 公共路径（零直接 IO）
- vitest：全量测试（node 环境默认收集 src/**/*.test.ts，已核实 45 文件基线）
- TypeScript（tsc --noEmit）：typecheck 门槛

手写/零依赖替代方案（零依赖原则）：
- 正文高亮：DOM 后处理两遍重放，不引 rehype-highlight 系插件（D2）
- 待办解析：行扫描正则 + 围栏状态机（headings.ts 口径），不引 remark/remark-parse AST 面（D5）
- 字数统计：剥离管线手写（preview-text 正则集镜像），不复用摘要函数（口径冲突，D6）
- 随机抽取：Math.random 可注入，不引随机库；排序：Array.sort 稳定语义，不引排序库
- 确认框/浮层：既有 modal 家族 CSS + React 条件渲染，不引 UI 库；字符图标零资源原则延续
- PDF/压缩/拖拽/图谱等：范围外（观察池，零依赖排除）
```

### 7. 任务列表（按依赖排序，共 10 个 = 10 个迭代 = 10 次提交 · 用户裁定突破 5 任务上限）

| Task ID | 名称 | 迭代（特性） | 文件数 | Dependencies | Priority | 预估规模 |
|---------|------|:--:|:--:|--------------|----------|------|
| T01 | C33 列表排序方式：list 配置段 + sortNotes 纯函数 + 头部三态控件 + 置顶组内排序 | 1 | 10 | 无 | P1 | S（~250 行增量） |
| T02 | C34 图片放大查看：ImageLightbox + img 点击接线 + 层序登记 | 2 | 7 | 无 | P1 | S（~200 行增量） |
| T03 | C35 字数与阅读时长：countWords 纯函数 + viewer-meta 行尾展示 | 3 | 3 | 无 | P2 | S（~150 行增量） |
| T04 | C36 随机回顾：pickRandomNote 纯函数 + 面板动作 + 空池提示 | 4 | 3 | 无 | P2 | S（~100 行增量） |
| T05 | C37 文内搜索：viewer-find 纯函数 + ViewerFindBar + 高亮重放机制 + search.focus 谓词分派 + 层序 | 5 | 8 | 无（注册表既有体系增量） | P0 | M（~450 行增量） |
| T06 | C38 搜索段落定位：locate-intent 状态机 + openNoteAndLocate + 消费 effect + 搜索行接线 | 6 | 6 | **T05**（高亮/定位机制） | P1 | M（~250 行增量） |
| T07 | C39 未保存更改保护：draft-guard + 草稿镜像 + 确认框 + selectNote 守卫 + commitDraft 提取 | 7 | 9 | 无前置（OQ2 已批准） | P0 | M（~400 行增量） |
| T08 | C40 标签重命名与合并：TagGovernanceService + IPC 2 频道 + TagManageDialog + 动作 + 层序 | 8 | 16 | 无（NoteService 既有体系；批量写库后置） | P1 | M（~500 行增量） |
| T09 | C41 每日笔记：daily-note 纯函数 + openDailyNote + 面板动作 + mod+d | 9 | 6 | 无 | P1 | M（~200 行增量） |
| T10 | C42 待办聚合视图：todo-extract 纯函数 + viewTodos + 侧栏入口 + 待办形态 + 定位接线 | 10 | 8 | **T05/T06**（定位机制） | P1 | M（~400 行增量） |

> 文件数按 §2 清单归属迭代统计（跨迭代修改文件按各迭代分别计入，合计与 §2 去重总数有交叉，以清单为准）。硬依赖仅两条：**T05 → T06**（C38 定位复用 C37 高亮/定位机制——PRD 明示施工顺序保证）与 **T05/T06 → T10**（C42 点击定位复用同一机制，最重视图改动置末）；其余任务零代码依赖。共享追加面（global.css 各迭代独立块、store.ts 各迭代独立字段区、commands.ts 各迭代追加动作、shortcut-table.ts 五次层序/命令增量、shortcuts.test.ts 五次增量）均为纯追加式共存，提交顺序串行（迭代顺序）即无冲突。每任务文件数均 ≥3（最小 T03/T04 = 3），无一文件一任务伪分解。无「项目基础设施」任务——零新增依赖、仅 C33 一个配置段增量（归入 T01 特性任务），本批不存在独立基础设施面（批次 1–4 先例同款：T01 即特性任务）。用户裁定 10 任务突破技能默认 5 任务上限，以裁定为准（批次 3/4 为 5 任务先例，本批 PRD §3.3 十迭代十提交口径）。

**T01 · C33 列表排序方式（迭代 1）**

- 新增：`src/renderer/lib/note-sort.ts`、`src/renderer/lib/__tests__/note-sort.test.ts`
- 修改：`src/shared/types.ts`（ListSortMode/ListConfig/AppConfig.list）、`src/shared/ipc.ts`（ConfigPatch.list）、`src/main/config-store.ts`（normalizeConfig/mergeConfigPatch）、`src/main/index.ts`（defaultConfig）、`src/main/__tests__/config-store.test.ts`（增量）、`src/renderer/state/store.ts`（setListSort）、`src/renderer/components/ItemList.tsx`（控件+排序+置顶组）、`src/renderer/styles/global.css`（控件样式）
- 目标：列表头部三态排序（更新时间/创建时间/标题），仅普通列表模式，变更即存即效，置顶组内跟随。
- 验收（自动化）：config-store 单测（旧配置无 list 段补默认 'updated'/非法回落/patch 合并/未知键保留）；sortNotes 单测（三档口径/并列稳定/空列表/默认档同序零回归）；typecheck + 全量测试绿。
- 验收（隔离手工）：默认档与 v0.11.0 截图一致（零回归）；三档切换即时生效、重启记忆；置顶组内跟随；搜索模式/回收站视图控件隐藏且行为不变；批量「选中 ∩ 可见」不变；watcher 刷新排序实时保持；深色模式走查（全 token）。
- 测试策略：纯函数与 config 层全可单测；控件为 DOM 层豁免（隔离手工，历批口径）。

**T02 · C34 图片放大查看（迭代 2）**

- 新增：`src/renderer/components/ImageLightbox.tsx`
- 修改：`src/renderer/components/ViewerEditor.tsx`（img onClick）、`src/renderer/state/store.ts`（lightboxSrc）、`src/renderer/lib/shortcut-table.ts`（层序+label）、`src/renderer/App.tsx`（overlayOpen+挂载）、`src/renderer/lib/__tests__/shortcuts.test.ts`（增量）、`src/renderer/styles/global.css`
- 目标：点击正文图片全屏放大（等比适配），遮罩/Esc/「关闭」三路径退出。
- 验收（自动化）：Esc 层序断言更新（lightbox 入层，importDialog 后焦点前）；overlayOpen 名单静态断言；tokens.test 全断言继续通过；typecheck + 全量测试绿。
- 验收（隔离手工）：站内/外部图片点击放大等比适配；三路径退出；「图片加载失败」占位；多图独立开合；放大前后笔记 hash 不变、零 IPC（DevTools 核验）；深色遮罩正常；reduced-motion 无动画。
- 测试策略：层序/名单为 shortcuts.test 可测面；浮层 DOM 行为豁免手工。

**T03 · C35 字数与阅读时长（迭代 3）**

- 新增：`src/renderer/lib/word-count.ts`、`src/renderer/lib/__tests__/word-count.test.ts`
- 修改：`src/renderer/components/ViewerEditor.tsx`（viewer-meta 行尾）
- 目标：阅读区 meta 行「约 {n} 字 · 阅读约 {m} 分钟」，OQ8 口径，空正文隐藏。
- 验收（自动化）：countWords 单测（中英混排/围栏内容保留/图片链接剥离锚文本保留/标点不计/⌈n/400⌉/n=0）；typecheck + 全量测试绿。
- 验收（隔离手工）：四类型笔记展示正确；空正文不显示；编辑态不显示；深色对比度正常；watcher 改正文实时跟随。
- 测试策略：统计纯函数全可单测（样例钉死口径）；展示为 DOM 豁免。

**T04 · C36 随机回顾（迭代 4）**

- 新增：`src/renderer/lib/random-review.ts`、`src/renderer/lib/__tests__/random-review.test.ts`
- 修改：`src/renderer/lib/commands.ts`（view.randomReview）
- 目标：面板动作均匀随机抽取一篇旧笔记打开（排除当前），空池状态栏「暂无可回顾的笔记」。
- 验收（自动化）：抽取单测（固定种子均匀性/排除当前/空池 null/单候选必中/clamp）；typecheck + 全量测试绿。
- 验收（隔离手工）：动作打开跳转正确；重复执行可重抽；空库/仅一篇状态栏提示且不弹浮层；被回顾笔记进入「最近」（预期联动）。
- 测试策略：抽取纯函数全可单测（注入随机源）；动作为 DOM 豁免。

**T05 · C37 文内搜索（迭代 5）**

- 新增：`src/renderer/lib/viewer-find.ts`、`src/renderer/lib/__tests__/viewer-find.test.ts`、`src/renderer/components/ViewerFindBar.tsx`
- 修改：`src/renderer/lib/shortcut-table.ts`（search.focus run 分派+label+inNoteFind 层+overlay.close label）、`src/renderer/state/store.ts`（inNoteFind 三字段+四动作+selectNote/clearSelection 重置）、`src/renderer/components/ViewerEditor.tsx`（高亮重放 effect+栏挂载）、`src/renderer/lib/__tests__/shortcuts.test.ts`（增量）、`src/renderer/styles/global.css`（搜索栏+高亮样式）
- 目标：有选中笔记 Ctrl/Cmd+F 开文内搜索栏（无选中维持现状聚焦全局）；输入即「{当前}/{总数}」实时；↑↓/按钮流转；命中弱化高亮+当前主色强调+scrollIntoView；Esc 关闭重置；切换笔记关闭重置。**产出定位/高亮共享机制供 T06/T10 复用**。
- 验收（自动化）：注册表谓词单测（两态分派正确/已开 no-op/交接预填/既有命令不回归——全表注册无冲突）；匹配纯函数单测（大小写不敏感子串/计数/流转/空查询/formatFindCount 三态）；Esc 层序断言更新；typecheck + 全量测试绿。
- 验收（隔离手工）：有笔记选中 Ctrl F 开栏、输入见「i/n」、↑↓ 流转、当前命中主色+定位；无选中仍聚焦全局；Esc 先关搜索栏再走既有层序；切换笔记关闭重置；代码围栏内可见文本可命中（渲染层口径）；帮助面板 label 与搜索框 chip 文案同步；全程零写文件。
- 测试策略：匹配规划/流转/谓词全可单测；高亮 DOM 重放为豁免面（隔离手工 + 重放幂等性走查）。

**T06 · C38 搜索段落定位与正文高亮（迭代 6）**

- 新增：`src/renderer/lib/locate-intent.ts`、`src/renderer/lib/__tests__/locate-intent.test.ts`
- 修改：`src/renderer/state/store.ts`（locateIntent+openNoteAndLocate+selectNote 返回 boolean+清除接线）、`src/renderer/components/ItemList.tsx`（搜索行点击接线）、`src/renderer/components/ViewerEditor.tsx`（消费 effect+降级+P1 状态栏）、`src/renderer/components/SearchBar.tsx`（doSearch 清意图）
- 目标：搜索命中行打开笔记后自动定位首个正文命中并高亮（口径与 C37 一致）；高亮持续至切换笔记/新搜索（OQ9）；零命中降级正常打开。
- 验收（自动化）：意图状态机单测（create trim 空/reduce 四事件时机）；定位意图设置/消费/清除时机（store 层经隔离手工，纯函数层钉死）；watcher 正文变化命中消失不定位（降级路径）；typecheck + 全量测试绿。
- 验收（隔离手工）：搜索「报销」点开命中笔记自动滚到首个命中并高亮；高亮持续到切换笔记/新搜索；仅标题命中笔记正常打开不定位；焦点模式不受干扰；编辑态进入不触发定位；P1「正文命中 N 处」提示；打开搜索栏预填续跳。
- 测试策略：状态机纯函数可单测；渲染时序（rAF/滚动/降级）为 DOM 豁免面。

**T07 · C39 未保存更改保护（迭代 7）**

- 新增：`src/renderer/lib/draft-guard.ts`、`src/renderer/lib/__tests__/draft-guard.test.ts`、`src/renderer/components/UnsavedChangesDialog.tsx`
- 修改：`src/renderer/state/store.ts`（镜像/意图字段+selectNote 守卫+commitDraft+deleteSelected 扩展）、`src/renderer/components/MarkdownEditor.tsx`（baseline/镜像/卸载清理/doSave 委托）、`src/renderer/lib/shortcut-table.ts`（编辑态分支脏检查+unsavedChanges 层）、`src/renderer/App.tsx`（overlayOpen+挂载）、`src/renderer/lib/__tests__/shortcuts.test.ts`（增量）、`src/renderer/styles/global.css`
- 目标：脏草稿切换笔记/Esc 取消（OQ2 已批准）/删除（P1）前弹确认框「有未保存的更改」三选（保存并继续/放弃更改/取消）；非脏路径零回归。
- 验收（自动化）：脏检测单测（四字段变更/纯空白 trim 口径/null 安全/parseDraftTags）；确认框三按钮行为编排（保存失败不切换——DOM 层隔离手工 + 纯函数层钉死）；Esc 层序断言更新（unsavedChanges 入层且 Esc=取消；编辑态脏/非脏两态）；typecheck + 全量测试绿。
- 验收（隔离手工）：改标题/标签/摘要/正文任一后切换 → 确认框；「保存并继续」成功且切换、落盘正确；CONFLICT 沿用既有「覆盖/放弃」流；「放弃更改」切换且原文不变；「取消」留编辑态；Esc 脏草稿 → 同一确认框；非脏路径零弹窗；保存失败不切换错误落状态栏；删除前确认（P1）；应用关闭保护不做（UNCLEAR-5 登记）。
- 测试策略：脏检测纯函数可单测；确认框/编辑器交互为 DOM 豁免面（本批唯一有意行为变更，隔离手工逐项覆盖）。

**T08 · C40 标签重命名与合并（迭代 8 · 本批唯一批量写库，后置以预留兜底验证时间）**

- 新增：`src/core/tag-governance-service.ts`、`src/core/__tests__/tag-governance-service.test.ts`、`src/renderer/components/TagManageDialog.tsx`
- 修改：`src/shared/types.ts`（TagGovernResult）、`src/shared/ipc.ts`（2 频道+KbApi+载荷）、`src/main/ipc-handlers.ts`（装配+注册）、`src/preload/index.ts`（2 方法）、`src/renderer/api/kb.ts`（2 包装）、`src/core/__tests__/fixtures.ts`（装配）、`src/shared/__tests__/ipc-contract.test.ts`（显式断言）、`src/renderer/state/store.ts`（tagManageOpen/tagGovernRunning）、`src/renderer/lib/commands.ts`（tags.manage）、`src/renderer/lib/shortcut-table.ts`（tagsManage 层）、`src/renderer/App.tsx`（overlayOpen+挂载）、`src/renderer/lib/__tests__/shortcuts.test.ts`（增量）、`src/renderer/styles/global.css`
- 目标：标签管理对话框（列表+计数零 IPC/重命名/合并/预览「将为 N 篇笔记更新标签。」/结果面板）；同名转合并（OQ5）；串行+乐观锁+issues 不中断+零快照噪音；列表/侧栏/搜索实时一致。
- 验收（自动化）：computeNextTags 单测（替换保序/去重/同名转合并/空校验/无变化 null）；服务单测 fixtures——受影响笔记全中/单条失败 issues 不中断/乐观锁冲突路径/**纯标签变更零快照断言**/body 字节除 tags 外不变/单任务锁；ipc-contract 2 频道显式断言；层序断言更新；typecheck + 全量测试绿。
- 验收（隔离手工）：重命名 12 篇 → 预览计数正确 → 执行后列表/侧栏/搜索实时一致、源标签消失；合并到既有标签 → 双标签笔记去重正确；失败原因逐条简体中文；置顶/最近/同步记录不受影响；隔离思源实例标签变更后同步 → 「本地改动」重推、无异常删除、`siyuan-sync.json` 结构不变；全程零新增目录。
- 测试策略：core 服务与纯函数 fixtures 全可单测（本批可测面最大的任务）；对话框 DOM 豁免手工。

**T09 · C41 每日笔记（迭代 9）**

- 新增：`src/renderer/lib/daily-note.ts`、`src/renderer/lib/__tests__/daily-note.test.ts`
- 修改：`src/renderer/state/store.ts`（openDailyNote）、`src/renderer/lib/commands.ts`（note.daily）、`src/renderer/lib/shortcut-table.ts`（daily.open mod+d）、`src/renderer/lib/__tests__/shortcuts.test.ts`（增量）
- 目标：面板动作/快捷键——今日笔记存在则打开（最近更新篇），不存在则新建（标题=本地日期 YYYY-MM-DD、空正文）并进编辑态；幂等；状态栏「已创建今日笔记」。
- 验收（自动化）：日期纯函数单测（固定时钟注入/本地时区/月末年末边界）；标题精确匹配（大小写敏感/trim/多篇取最新）单测；幂等断言（同日两次=一篇——store 层隔离手工 + 纯函数层钉死）；注册表无冲突单测（mod+d）；typecheck + 全量测试绿。
- 验收（隔离手工）：首次执行新建+编辑态+提示；再次执行打开同一篇；库中已有同日标题笔记直接打开；跨日翻转新笔记；新笔记推送思源按「新增」语义（隔离实例核验）；模板/历史面板不受影响。
- 测试策略：日期/匹配纯函数可单测；动作编排为 store 层 DOM 豁免面。

**T10 · C42 待办聚合视图（迭代 10 · 最重视图改动置末）**

- 新增：`src/renderer/lib/todo-extract.ts`、`src/renderer/lib/__tests__/todo-extract.test.ts`
- 修改：`src/renderer/state/store.ts`（viewTodos+toggleTodoView+computeVisibleIds 分支）、`src/renderer/components/Sidebar.tsx`（待办入口+计数徽标+互斥三处）、`src/renderer/components/ItemList.tsx`（待办形态+EmptyState+行点击定位+viewSignature）、`src/renderer/lib/commands.ts`（view.all/view.trash/filter.* 互斥四处）、`src/renderer/components/SearchBar.tsx`（doSearch 互斥）、`src/renderer/styles/global.css`（待办行样式）
- 目标：侧栏「待办」入口（回收站分区之上）→ 待办视图汇总全部活跃笔记未完成 GFM 清单项（附来源笔记+类型徽标）；点击跳回源笔记并定位；watcher 实时重算；与回收站/搜索/过滤互斥；空态 EmptyState。
- 验收（自动化）：提取纯函数单测（`- [ ]`/`- [x]`/`- [X]`/`*`/`+` 变体/围栏排除/行内代码形态排除/空文本跳过/缩进折算/orderIndex/collectTodos 缓存）；视图互斥状态机（toggleTodoView/互斥扩展点——DOM 层隔离手工 + 纯函数层钉死）；定位歧义（同文本多篇/多条 → 首个匹配）口径单测；typecheck + 全量测试绿。
- 验收（隔离手工）：多笔记清单 → 汇总全部未完成项附来源；点击 → 打开源笔记定位到该项；watcher 改动（新增/勾选/删除）→ 实时重算；回收站笔记不扫描；与回收站互斥、过滤/搜索点击退出；空库空态文案逐字；侧栏计数徽标正确；P1「显示已完成」不做（UNCLEAR-10）；全程零写文件、笔记 hash 不变。
- 测试策略：提取纯函数全可单测；视图/互斥/定位为 DOM 豁免面（历批口径）。

### 8. 共享知识（跨文件约定）

```
分层与依赖方向
- src/renderer/lib/ 本批 8 个纯函数模块（note-sort/word-count/random-review/viewer-find/locate-intent/
  draft-guard/daily-note/todo-extract）：零 DOM、零 store、零 electron（node 可单测）；
  daily-note 允许 import templates（同层纯函数互引先例：advanced-filter ↔ preview-text）
- src/core/tag-governance-service.ts 不得 import electron（ipc-contract 显式断言钉死，history/backup/import 先例同款）；
  NoteService/FrontmatterCodec 经构造注入；数据写路径一律经 NoteService 公共方法，零新写路径纪律
- DOM 操作（高亮重放 TreeWalker/normalize/span 包裹）留组件层（ViewerEditor）；lib 零 DOM 约定不破
- Electron 能力只出现在 main 层；preload 只做白名单转发；渲染层跨组件触达走 store 计数字段/会话态惯例

正文高亮与定位（C37/C38/C42 共享地基，T05 产出 T06/T10 复用）
- 高亮实现 = DOM 后处理两遍确定性重放（第一遍 unwrap .kb-find-hit + normalize 恢复原貌；第二遍
  TreeWalker + planTextMatches 纯函数计划施加）——折叠重放 useLayoutEffect 先例同款模式；
  与折叠重放共存（折叠碰直接子元素 display/data、高亮碰文本节点层，互不干扰）
- 匹配口径 = 渲染后 DOM 文本、大小写不敏感子串（toLowerCase+indexOf，ItemList Highlighted 同款）、
  UTF-16 偏移、单文本节点独立匹配（跨内联元素不计，UNCLEAR-1）；代码围栏内可见文本可命中（渲染层口径自然成立）
- 高亮样式：.kb-find-hit（弱化底色 token）/.kb-find-hit-current（主色强调）；定位滚动 = rAF +
  scrollIntoView（behavior: reduce ? 'auto' : 'smooth'，OutlinePanel L65-66 同款）
- 定位意图 = store locateIntent 会话态（lib/locate-intent.ts 时机语义单一来源：consume 保留/
  switchNote/newSearch/degrade 清除）；打开文内搜索栏 = 交接（预填 query + 清意图）；
  零命中/正文无命中 → degrade 降级正常打开；滚动仅意图引用变化时触发（UNCLEAR-6）
- 高亮持续口径（OQ9）：至切换笔记或发起新搜索为止，无定时器淡出；watcher 刷新重放高亮、命中消失降级

草稿保护（C39）
- 草稿镜像：MarkdownEditor 击键 useEffect 同步 store.editorDraft（仅编辑态非 null）；挂载捕获 baseline
  （[] 依赖防 watcher 污染）；卸载 effect 清单点清理（覆盖一切退出路径）
- 脏口径 = 逐字段 trim 后比对（纯空白差异不判脏）；selectNote 守卫仅拦截「切换到他篇」（同篇重选现状零回归）
- selectNote 返回 Promise<boolean>（true=选中/false=守卫拦截，只增签名）；commitDraft 为 CONFLICT 流
  既有语义的行为等价提取（文案逐字不变），doSave 与确认框共用
- 「放弃更改」执行原意图前先清 editorDraft 镜像（解除守卫自锁）；保存失败（failed）不执行原意图
- 确认框三意图：select（targetId）/cancelEditing/delete（P1）；框自身 Esc = 取消；执行期按钮锁定

标签治理（C40）
- computeNextTags：source 原位替换 target 保序；已含 target 仅移除 source（去重）；规范化沿用 sanitizeTags
  口径（trim/去空/去重保序，不排序——UNCLEAR-8）；无变化 → null（调用方计 skip）
- 串行循环参照 runSerial 口径不复用代码（批次 4 D1 同款）：单条失败计 issues 简体中文不中断、已完成保留；
  P0 无取消（UNCLEAR-7）；busy 单任务锁（占用中 ValidationError 中文）
- 逐篇 readWithMtime 取 fresh 态重算（防 listAll 快照竞态）；update 传 fresh.body → historyHook 去重
  规则②天然跳过 → 零快照噪音（fixtures 断言 .kbmeta/history/ 零新增）；mtime 乐观锁 ConflictError 计 issues
- rename 时 target 已存在 → 自动转 merge 语义（OQ5）；预览计数 = 渲染层 store.notes 内存计算零 IPC；
  终态后 refreshNotes + refreshTags 双保险实时一致
- 零侵入：只改 tags 字段；置顶/最近/prefs/siyuan-sync.json 零触碰；下次同步按「本地改动」重推（既有语义）

每日笔记（C41）与待办（C42）
- 日期标题单一来源 = templates.ts localDateStamp（本地时区 YYYY-MM-DD，非 UTC）；标题匹配大小写敏感 + trim，
  多篇同名取 updatedAt 最新；幂等 = 同日重复执行打开既有篇；note:create 复用零新写路径（C04/C10 纪律）
- 待办提取 = 行扫描正则（行首锚定 + [-*+] 标记 + [ ]/[x]/[X]）；围栏排除 headings.ts 同款状态机；
  行内代码形态行首锚定天然排除；缩进折算 tab=2 空格 floor(/2)；空文本跳过；text 原样保留语法字符（UNCLEAR-9）
- collectTodos 单条目引用缓存（buildLinkGraph 先例）；仅活跃区（trashNotes 不扫描）；useMemo([notes]) 实时重算
- viewTodos 会话态不落盘（viewTrash 先例）；互斥收敛 = toggleTodoView 单点 + 既有 viewTrash:false 退出点
  机械扩展（Sidebar 三处/commands 四处/SearchBar doSearch）；待办视图无批量管理（computeVisibleIds → [] 防御）

Esc 分层固定序（本批四次更新，shortcuts.test 单测清单同步钉死）
- T02 后：浮层（… importDialog → lightbox）→ 焦点模式 → 编辑态 → 搜索态
- T05 后：浮层（… lightbox → inNoteFind）→ …（inNoteFind 非模态，不入 overlayOpen 名单——D1 定夺）
- T07 后：浮层（… inNoteFind → unsavedChanges）→ …；closeTopLayer 编辑态分支增加脏检查（脏 → 确认框）
- T08 后（最终序）：浮层（commandPalette → quickSwitcher → shortcutHelp → settings → syncPanel →
  linkCollector → videoSaver → exportDialog（锁定）→ tagDialog（锁定）→ templateDialog → advancedFilter
  → backupDialog（锁定）→ importDialog（锁定）→ lightbox → inNoteFind → unsavedChanges → tagsManage（锁定））
  → 焦点模式 → 编辑态 → 搜索态
- overlayOpen 布尔名单（App.tsx 上下文构造）同步 +lightboxSrc +unsavedChangesOpen +tagsManageOpen（共 16 项）；
  浮层组件禁止自建 window Esc 监听（批次 1 约定延续）；本批新增快捷键仅 mod+d（daily.open，注册表无冲突）

样式与 z-index
- 新组件样式一律消费 token（分区外零字面量静态检查持续生效）；深色模式兼容只新增 token 引用（颜色 token
  已被 [data-theme="dark"] 覆盖分区覆盖，新类自动适配）；prefers-reduced-motion 全局归零规则天然覆盖新浮层；
  如添加入场动效走既有微交互分区 token 档（只增不改，C18 先例）
- z-index 阶梯登记（既有 2/5/40/45/60/100 不动）：ViewerFindBar 45 族（阅读区下挂，大纲面板同族）；
  ImageLightbox 走遮罩族（modal-mask 100 族同层）；UnsavedChangesDialog/TagManageDialog 走 modal 家族 100 族
- 字符图标零资源原则延续：↑ ↓ ✕（搜索栏）/ ☐（待办行可选）；排序控件 = 原生 select（token 化样式）

现有约定（保持不变）
- front-matter 键集固定、时间戳 ISO 8601 UTC、媒体引用 POSIX 相对路径；既有目录（notes/、media/、.trash/、
  .kbmeta/*）与既有文件语义零触碰；库内零新增目录、零 prefs 结构变更（本批全部会话态 + C33 一个 config 段）
- watcher（300ms 防抖）实时刷新机制零改动；原子写一律 tmp+rename（SafeFs）；索引 reindexDoc 联动既有语义
- 界面文案全部简体中文（本设计引用处即 PRD 定稿逐字）；零新增依赖；迭代期不动 package.json 版本号与 CHANGELOG

验证与隔离（硬约定，沿用 0.6.0～0.11.0）
- 界面手工验证必须隔离：npm run build 后 npx electron . --user-data-dir=<系统临时目录新目录>；禁止用真实
  用户配置启动；禁读真实应用数据目录（F:\tool\zsk\data）与真实思源实例；本批 rig 建议名 kb-verify-b50-1；
  验证后清理自建临时目录（收尾清理沿用「待用户确认」口径）
- core 测试一律 createTestEnv/fixtures 临时知识库 + 测后 cleanup；渲染层纯逻辑测试放 lib/__tests__（node 环境）
- 每迭代提交前：typecheck + 全量 vitest 绿 + 中文 conventional 提交信息 + 隔离手工项写入提交说明
```

### 9. 任务依赖图

```mermaid
graph LR
    BASE["v0.11.0 基线（972 例测试 · token 分区 · Esc 层序 · NoteService/HistoryService/命令面板在位）"]
    BASE -.惯例复用.-> T01["T01 C33 列表排序（迭代1）"]
    BASE -.惯例复用.-> T02["T02 C34 图片放大（迭代2）"]
    BASE -.惯例复用.-> T03["T03 C35 字数时长（迭代3）"]
    BASE -.惯例复用.-> T04["T04 C36 随机回顾（迭代4）"]
    BASE -.注册表/高亮地基.-> T05["T05 C37 文内搜索（迭代5）"]
    T05 ==定位/高亮机制复用==> T06["T06 C38 段落定位（迭代6）"]
    BASE -.惯例复用.-> T07["T07 C39 草稿保护（迭代7）"]
    BASE -.NoteService 体系.-> T08["T08 C40 标签治理（迭代8）"]
    BASE -.note:create 复用.-> T09["T09 C41 每日笔记（迭代9）"]
    T05 ==定位机制复用==> T10["T10 C42 待办视图（迭代10）"]
    T06 ==定位机制复用==> T10
    T01 -.global.css/store/commands/shortcut-table 追加面串行.-> T02
    T08 -.shortcut-table 追加面串行.-> T09
    T02 -.global.css 追加面串行.-> T10
```

依赖说明：硬依赖仅两条边——**T05 → T06**（C38 定位/高亮复用 C37 机制，PRD 施工顺序保证）与 **T05/T06 → T10**（C42 点击定位复用同一机制，最重视图改动置末）；其余任务对基线为惯例复用（虚线：store/lib/组件模式、token 分区、Esc 层序机制、NoteService/note:create 公共路径）。共享追加面（global.css 独立块、store 独立字段区、commands 追加动作、shortcut-table 五次增量、shortcuts.test 五次增量）为纯追加式共存，提交顺序串行（迭代顺序 T01→T10）即无冲突，不构成等待依赖。提交顺序即迭代顺序（PRD §3.3 施工顺序）；最长耦合链 BASE→T05→T06→T10；每任务文件数 10/7/3/3/8/6/9/16/6/8，均 ≥3。

---

## 附：P0 需求覆盖矩阵

| 需求 | 设计落点 | 任务 | 备注 |
|------|----------|------|------|
| C33 AppConfig.list 段（补默认/回落/合并/未知键保留） | 1.4.1 | T01 | 四度先例同款；默认 'updated' 零回归 |
| C33 排序纯函数（三档口径/并列稳定） | 1.4.2 | T01 | 比较器相等返 0 + 稳定排序；localeCompare 先例 |
| C33 头部三态控件（仅普通列表/变更即存/即时生效） | 1.4.3 | T01 | config:set 既有通道；搜索/回收站不显示 |
| C33 置顶组内排序 + computeVisibleIds 零改动 | 1.4.3 | T01 | OQ7 先例沿用 |
| C34 Lightbox（等比适配/三路径关闭/关闭文案） | 1.5 | T02 | 遮罩/Esc/按钮；禁自建 Esc 监听 |
| C34 层序登记（overlayOpen + closeTopLayer 插入位） | 1.5、§8 序表 | T02 | importDialog 后、焦点前（PRD 倾向位采纳） |
| C34 零写零 IPC + 失败占位 + 暗色 + reduced-motion | 1.5 | T02 | hash 不变断言；img-fallback 口径一致 |
| C35 字数纯函数（OQ8 口径：剥离/围栏保留/计数/400 取整） | 1.6、D6 | T03 | 单测样例钉死；不复用 preview-text（口径冲突） |
| C35 meta 行尾展示 + 空正文隐藏 + 零 IPC + 编辑态不显示 | 1.6 | T03 | 四类型统一 body 口径 |
| C36 面板动作（均匀随机/排除当前/可重抽） | 1.7 | T04 | view.randomReview；selectNote 既有路径 |
| C36 空池状态栏提示 + 纯函数可注入单测 | 1.7 | T04 | 「暂无可回顾的笔记」；零写零 IPC |
| C37 search.focus 谓词扩展（OQ1：两态分派） | 1.8.2、D1 | T05 | run 分支非 when 守卫；既有命令零回归 |
| C37 搜索栏浮层（输入/计数/↑↓/Esc/层序登记） | 1.8.2/1.8.3 | T05 | 文案定稿逐字；非模态不入 overlayOpen（D1） |
| C37 匹配口径（DOM 文本/大小写不敏感子串/高亮/定位） | D2、1.8.1/1.8.3 | T05 | 两遍重放；reduced-motion → auto 先例 |
| C37 会话态（切换笔记关闭重置/实时重算/零写零 IPC） | 1.8.2 | T05 | selectNote/clearSelection 重置接线 |
| C38 命中行打开后自动定位首个正文命中并高亮 | 1.9、D2 | T06 | openNoteAndLocate；机制复用 T05 |
| C38 高亮保持口径（OQ9：至切换/新搜索；消失降级） | 1.9、D2 | T06 | reduceLocateIntent 时机单一来源 |
| C38 仅标题命中不定位 + 空查询/非搜索模式零影响 | 1.9 | T06 | 零命中 degrade 口径 |
| C38 零写零 IPC + hash 不变 + 互斥口径沿用 | 1.9 | T06 | 阅读态定位；焦点模式不受干扰 |
| C39 脏检测纯函数（四字段/trim 口径单测钉死） | 1.10.1 | T07 | lib/draft-guard.ts |
| C39 触发点①切换笔记（selectNote 守卫全路径覆盖） | 1.10.2、D3 | T07 | 单一入口拦截；返回 boolean 只增 |
| C39 触发点②Esc 取消（OQ2 已批准的行为变更） | 1.10.2 | T07 | closeTopLayer 编辑态分支脏检查 |
| C39 确认框（文案定稿/三按钮/层序登记/Esc=取消） | 1.10.3 | T07 | 保存并继续接 doSave/CONFLICT 流 |
| C39 保存失败不切换 + 非脏路径零回归 | 1.10.2、D3 | T07 | commitDraft 行为等价提取 |
| C39 零落盘 + 不改保存通道/乐观锁语义 | 1.10.2 | T07 | 渲染层确认框 |
| C40 标签管理对话框（列表/计数零 IPC/重命名/合并/预览/结果） | 1.11.3 | T08 | 文案定稿逐字；任务锁 |
| C40 重命名语义（空/同名校验；同名转合并 OQ5） | 1.11.1 | T08 | 渲染层校验 + core 防御双层 |
| C40 合并语义（替换/去重/源标签自然消失） | 1.11.1 | T08 | computeNextTags 纯函数单测 |
| C40 core 治理服务（串行/乐观锁/issues/零快照噪音） | 1.11.1、D4 | T08 | historyHook 去重规则②天然达成 |
| C40 IPC 2 频道 + preload + 契约测试 + 结果面板文案 | 1.11.2 | T08 | <域>:<动作> 惯例；tag 域同族 |
| C40 思源零破坏（零属性/指纹既有语义/结构不变） | 1.11.1 | T08 | 隔离实例验证「本地改动」重推 |
| C40 零侵入红线（只改 tags/prefs 零变更/置顶最近不影响） | 1.11.1、1.14 | T08 | 字节级断言 fixtures 钉死 |
| C41 面板动作（本地日期标题/精确匹配/新建/编辑态） | 1.12 | T09 | note:create 复用；localDateStamp 单一来源 |
| C41 幂等（同日不重复/跨日翻转）+ 零新增写路径 | 1.12 | T09 | 多篇同名取最近更新 |
| C41 状态栏提示 + 新增推送语义（C10 先例零特殊处理） | 1.12 | T09 | 「已创建今日笔记」 |
| C41 标题匹配口径（大小写敏感/trim/固定时钟单测） | 1.12 | T09 | pickDailyNote 纯函数 |
| C42 待办提取纯函数（GFM 变体/围栏排除/空跳过/缩进） | 1.13.1、D5 | T10 | 行扫描口径；headings 状态机同款 |
| C42 待办视图（侧栏入口/viewTodos/互斥/列表行/点击定位） | 1.13.2 | T10 | 回收站分区之上；定位复用 T05/T06 |
| C42 P0 仅未完成项（OQ7 代理裁定）+ 空态 EmptyState | 1.13.2 | T10 | 文案定稿逐字；C16 先例 |
| C42 实时性（内存全量 body/零 IPC/watcher 重算/回收站不扫描） | 1.13.1/1.13.2 | T10 | C01 先例；单条目缓存 |
| C42 零写零 IPC + hash 不变 | 1.13.1 | T10 | 纯内存计算 |
| 每迭代 typecheck + 全量测试绿 + 一提交 | §7 各完成判定、§8 | T01～T10 | 972 例基线不回归，增量逐迭代登记 |

### 批次级完成判定（IS_PASS 口径）

1. **迭代级（每迭代强制）**：`npm run typecheck` 通过；`npm test` 全量绿（972 例基线不回归 + 本迭代新增用例，计数登记 test_report 惯例）；一次中文 conventional 提交；渲染层无法自动化的部分在提交说明中列明「隔离手工验证项」；零侵入断言——特性操作前后库内既有 `.md` 字节 hash 不变（C40/C41 除外：其正常写库为特性本体，口径见各特性验收）。
2. **批次级 IS_PASS**：① 10 迭代 = 10 次提交全部完成且各自通过迭代级门槛；② 全量测试绿（基线 + 增量），既有测试断言零修改；③ Esc 层序终态四处同步钉死（shortcut-table 头注序表 + closeTopLayer + App.tsx overlayOpen 名单 + shortcuts.test 清单）；④ tokens.test 全断言零改动通过（新类全 token、分区外零字面量）；⑤ ipc-contract 增量显式断言通过（tag 2 频道）；⑥ config-store 旧配置兼容断言通过（无 list 段行为不变）；⑦ CHANGELOG v0.12.0 条目（Added 十特性；**Changed 如实登记 C39 Esc 语义变更**——OQ2 已批准）；⑧ 安装包批次末统一 v0.12.0（QA/release_plan 阶段职责，不在本设计范围）；⑨ 知识沉淀（Cognee 项目库交付状态条目 + 经验库按栈打标 ✅/⚠️ 两面，PRD §7.3 纪律）。
3. **回滚锚点**：0.11.0 安装包留盘（历批惯例）；每迭代独立可验收、独立可回退（迭代间范围隔离，PRD §3.3 排序原则④）。

---

*本设计为 50 迭代计划批次 1（v0.12.0）唯一架构侧交付物；主理人可交 S3/S4 实施。§7 各任务完成判定与 §8 共享约定为实施纪律基线；UNCLEAR 14 条均附默认口径与改动面，主理人复核推翻任一条按迭代范围隔离返工。*