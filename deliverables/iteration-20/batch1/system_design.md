# 本地知识库 · 批次 1（v0.8.0 效率与地基）系统设计

> 角色：S2 架构师（高见远）｜日期：2026-12-19｜状态：可交 S3/S4 实施
> 输入：`deliverables/iteration-20/batch1/prd.md`（Open Questions 已全部裁定，§6 决策记录为最终依据）、`deliverables/iteration-20/roadmap.md`、开工前源码核实（本文所有行号与结论均基于基线提交 `7e5a319` 之后的工作区实读）
> 同目录附图：`class-diagram.mermaid`（§3 类图独立文件）、`sequence-diagram.mermaid`（§4 主干时序独立文件）

---

## Part A：系统设计

### 1. 实现方案

#### 1.1 范围与基线

- 批次范围：5 个迭代 = 5 次 git 提交，按施工顺序 ①C13 设计 token 系统（T01）→ ②C23 全局快捷键体系（T02）→ ③C22 命令面板 Ctrl+K（T03）→ ④C24 快速切换器 Ctrl+O（T04）→ ⑤C25 最近访问与置顶收藏 + 集成（T05）。
- 基线：v0.7.0（`7e5a319`），Electron 33 + electron-vite + React 18 + TypeScript + vitest；全量测试 563 例 / 29 文件；渲染层无测试基建（纯逻辑必须放 node 可单测位置）；`global.css` 单文件 1553 行。
- 硬约束（全批次生效）：零新增 npm 依赖；界面文案简体中文；不更改用户既有设置（config 只新增段）；watcher 实时刷新零改动；不破坏思源同步（front-matter 往返、`noteFingerprint`、`custom-kb-*` 属性）与 MCP（9 工具）；笔记 `.md` 文件字节不变；迭代期不动版本号（批次末统一 0.8.0 归 S5，`package.json`/`CHANGELOG.md` 本批设计与实现均不碰）。
- 每迭代完成判定基线：`npm run typecheck` 通过 + `npm test` 全量绿（563 基线用例不回归 + 本批新增用例）+ 一次中文 conventional 提交。

#### 1.2 总体方案与架构模式

批次 1 的四条主线各自独立、经共享机制耦合，总体策略是「纯逻辑下沉、接线层上浮、存储走既有惯例」：

1. **token 系统（T01）**：纯 CSS 层改造。`global.css` 顶部建立带边界注释的「设计 token 分区」（`:root` 整组语义变量），正文全文**机械等值替换**为 `var(--*)` 引用——不改选择器、不改属性、不改布局结构、不动任何 TS/TSX。`.bulk-bar` 的 `left: 200px; width: 340px` 镜像收敛为 `--layout-sidebar-width` / `--layout-list-width` 两个列宽 token 的单一来源。新增静态检查测试（node 环境 fs+正则，仿 `ipc-contract.test.ts` 的源码级断言惯例）钉死「token 分区外零字面量」。
2. **快捷键体系（T02）**：三层结构——**纯逻辑注册表** `src/renderer/lib/shortcuts.ts`（组合键解析/规范化/匹配/冲突检测，零 DOM 零 store 依赖，node 可单测）＋ **命令表** `src/renderer/lib/shortcut-table.ts`（把注册表与 store 动作绑定的首期命令清单，随迭代增量演进）＋ **接线**（`App.tsx` 单一 window keydown 监听，从 store 快照与 `document.activeElement` 构造上下文，命中即 `preventDefault` 并执行）。既有散落监听（`SearchBar.tsx` L21-31 的 Ctrl+K、`MarkdownEditor.tsx` L120-131 的 Ctrl+S/Esc）迁入注册表后**删除**；跨组件触达采用 store 计数字段惯例（`searchFocusTick` / `editorSaveTick`，先例：`syncAutoStart` 用后即清）。
3. **命令面板与快速切换器（T03/T04）**：模糊匹配纯函数模块 `src/renderer/lib/fuzzy.ts`（码点级子序列/子串/前缀打分，node 可单测）为两者共享；动作目录 `src/renderer/lib/commands.ts`（`buildCommandActions()` 每次打开时重建，动态反映笔记/标签/选中态；思源推拉动作复用从 `App.tsx` 抽出的 `siyuan-gate.ts` 门槛函数，提示文案与顶栏逐字一致）。浮层状态沿用 store 布尔字段惯例（`commandPaletteOpen` / `quickSwitcherOpen`），互斥由打开动作显式保证（开一个必关另一个）。
4. **置顶与最近（T05）**：core 层新增 `PrefsService`（`.kbmeta/prefs.json`，结构 `{version, pins[], recent[]}`，版本化 + `SafeFs.atomicWrite` 原子写 + 损坏隔离降级，完全复刻 `SiyuanSyncStore` 惯例）；挂入 `CoreServiceBundle`（`createCoreServices` 装配、`rebuildVault` 随 kbRoot 切换自动跟随，先例：syncStore 按当前 kbRoot 装配）。IPC 新增 3 频道（`prefs:get` / `prefs:togglePin` / `prefs:recordRecent`），三处同步注册（shared/ipc.ts + preload + ipc-handlers）。store 新增 `pinnedIds` / `recentIds` 切片；记录时机 = `selectNote` 成功路径（fire-and-forget，失败静默）；剪枝联动点 = `refreshNotes` 末尾顺带拉取 prefs（watcher/删除/批量终态全走此路径）。UI：阅读区置顶按钮（`ViewerEditor` viewer-actions）、列表置顶分组（`ItemList` 仅普通列表模式，OQ7 规则）、侧栏最近分区（`Sidebar` 标签分区之下）。

架构模式总结：渲染层「纯函数模块（lib/）+ 组件（components/）+ store 动作（state/）」三层不变；主进程延续「ipc-handlers 薄桥 + core 服务（可注入、无 electron 依赖）」；新数据形态一律 `.kbmeta/` 随库走、笔记零侵入。

#### 1.3 关键设计问题定夺（对应主理人 9 问）

**D1 token 架构**：保留既有 25 个 `:root` 变量名不改名（`--bg`/`--accent`/`--radius-sm` 等已是语义命名，改名会制造无谓 diff 与回归风险），按既有命名风格**增补**新 token 补齐缺口（详见 1.4 清单表）。替换口径 = 等值映射表逐值替换（一个硬编码值对应且仅对应一个 token），diff 可逐行审查；视觉零回归由「静态检查测试（零字面量断言）+ 隔离手工逐视图截图像素比对」双重保证。结构性尺寸按 PRD P1 裁量：列宽（200/340）与顶栏高/阅读列宽/模态宽收编为 `--layout-*` token；一次性结构微调值（5/7/9/22/28/40/48/64px 等）保留字面量并加注释（登记为豁免，不进静态检查清单）。

**D2 快捷键注册表**：`shortcuts.ts` 纯逻辑（类型 + 解析/规范化/匹配 + `ShortcutRegistry` 类），命令表与动作绑定放 `shortcut-table.ts`（允许 import store）。互斥规则收敛为纯函数 `match(event, ctx)`：总开关关 → 全部静默；浮层开 → 只放行 Esc；输入态 → 带修饰键组合放行、裸键（`?`）拦截、**Esc 始终放行**（不受任何互斥限制）；`when` 谓词为假 → 不响应。冲突 = 注册时重复 id 或重复组合键直接抛中文错误（开发期失败）+ 单测断言。mod 键宽容匹配（Ctrl 或 Cmd 任一即命中，保留两编辑器现状行为）。首期只做总开关（`shortcuts.enabled`，默认开，旧配置补默认），注册表数据结构以「spec 字符串」承载组合键，为未来 remap 留扩展位（本期无 remap UI）。

**D3 命令面板**：模糊匹配放 `src/renderer/lib/fuzzy.ts`（vitest 无配置文件、默认收集 `src/**/*.test.ts` 且默认 node 环境——已核实——渲染层 lib 纯函数可直接单测，无需引入 jsdom）。动作目录 `buildCommandActions()` 返回带 `when` 可见性谓词的动作数组（编辑/删除当前笔记需有选中；置顶类动作 T05 增量）；思源推拉动作**常驻清单**、点击时走 gate（与顶栏按钮同构：未配置/未过测试 → 状态栏中文提示 + 打开设置）。结果上限 50 条（跨组合计），分组顺序「动作 → 视图 → 笔记」，空查询显示默认内容（置顶 → 最近 → 常用动作；T03 时点置顶/最近为空则自动跳过半程）。Ctrl+K 接管：T02 时语义暂不变（聚焦搜索框），T03 面板上线时切换为开面板并新增 Ctrl/Cmd+F 聚焦搜索框，`SearchBar` kbd chip 与 `?` 帮助文案同步。

**D4 快速切换器**：复用 `fuzzy.ts`（仅对笔记标题匹配，不含动作）；`QuickSwitcher.tsx` 组件 + store 字段 `quickSwitcherOpen`；Ctrl/Cmd+O 注册进同一注册表；互斥与面板一致（打开动作显式关另一个浮层）；条目行显示类型徽标与更新时间（P1，帮助同名笔记区分）；Enter → 关闭 + `selectNote(id)`（因此新打开的笔记会正常进入「最近」，符合 OQ5「被打开即记录」口径）。

**D5 PrefsService**：core 层 `src/core/prefs-service.ts`，构造参数 `(kbRoot, opts?)`（与 `SiyuanSyncStore(kbRoot)` 先例一致），文件路径 `join(kbRoot, '.kbmeta', 'prefs.json')`；原子写复用 `SafeFs.atomicWrite`（tmp + rename，目录自动创建）；容量常量 `RECENT_MAX = 20`（shared/constants，主进程剪枝与渲染层共用同一口径）；recent 剪枝 = 按 `notes/<id>.md` 文件存在性过滤（≤20 次 stat，廉价；不解析 front-matter），**读与写都剪枝**；pins 不剪枝（笔记入回收站后还原可恢复置顶，见 UNCLEAR-2）；损坏/版本不符 → 隔离为 `prefs.json.corrupt-<时间戳>` + 静默降级空态（复刻 sync-store 隔离惯例，用户无感）；缺失 → 空态。进程内以 promise 链串行化读改写（防双击竞态，5 行成本）。装配进 `CoreServiceBundle.prefs`，`rebuildVault` 自动跟随 kbRoot。

**D6 IPC 契约**：3 个新频道 `prefs:get` / `prefs:togglePin` / `prefs:recordRecent`（匹配 `^[a-z]+:[a-zA-Z]+$`）；载荷与响应：get 无参返回 `PrefsData`；togglePin/recordRecent 载荷为 `{ id: string }`，返回更新后的 `PrefsData`（渲染层一次 set 两个切片）。三处同步注册惯例（shared/ipc.ts 常量+KbApi、preload 白名单、ipc-handlers `handle()` 包装委托 `ctx.services.prefs`）；`ipc-contract.test.ts` 的既有循环自动覆盖新频道，另按 0.7.0 bulk 先例追加「prefs 频道显式断言」describe 块钉死线名与委托关系。

**D7 测试设计**：仿 0.6.0/0.7.0 设计 1.11 风格成表（见 1.11）；新增测试全部落 node 可跑位置——渲染层纯逻辑 `src/renderer/lib/__tests__/`、样式静态检查 `src/renderer/styles/__tests__/`、core 用 `createTestEnv` 临时库惯例（fixtures 增装 `prefs`）。

**D8 文件清单**：新增 13 文件、修改 20 文件（分迭代标注见 §2）；零新增依赖；`package.json`/`CHANGELOG.md`/思源同步文件/MCP 文件/`vault.ts`/`note-service.ts` 全批不改。

**D9 任务切分**：5 任务 = 5 迭代（T01→T05 按 PRD 施工顺序），依赖边见 §9；每任务完成判定含 typecheck + vitest 全量绿。注意：T01 按 PRD 迭代 1 交付边界仅含 2 个文件（global.css + tokens.test.ts），低于「每任务 ≥3 文件」的粒度护栏——这是 PRD 边界使然而非伪分解（护栏意图是防「一文件一任务」，T01 是单一内聚改造），在 §7 与 G1 自检中显式说明。

#### 1.4 C13 设计 token 系统（T01）

##### 1.4.1 分区结构与命名约定

`global.css` 顶部以边界注释包裹 token 分区（静态检查测试以该注释为界）：

```css
/* ==================== 设计 token 分区（唯一允许字面量视觉参数的区域） ==================== */
:root { /* ……全部 token 定义，按下列分组注释组织…… */ }
/* ==================== token 分区结束 ==================== */
```

分区内按 6 组注释组织：**颜色**（表面/文字/主色/语义色/徽标色/滚动条/遮罩）、**圆角**、**阴影**、**字号**、**间距**、**布局与动效**。命名规则：沿用既有短名风格（角色名，非数值名）；新颜色 token 用「角色-变体」式（如 `--accent-deep`、`--badge-link-fg`）；圆角沿用 `--radius-*` 家族；布局用 `--layout-*`；动效预留 `--duration-*` / `--ease-*`。换肤约定（写给批次 2 C14）：深色模式只需新增 `[data-theme="dark"] { …整组覆盖… }`，不改任何组件选择器。

##### 1.4.2 既有 token（保留不改名，26 个）

`--bg` `--surface` `--bg-alt` `--bg-hover` `--border` `--border-strong` `--text` `--text-dim` `--text-faint` `--accent` `--accent-strong` `--accent-soft` `--accent-softer` `--danger` `--danger-soft` `--ok` `--mark` `--mark-text` `--radius`(10px) `--radius-sm`(8px) `--radius-pill`(999px) `--shadow-sm` `--shadow-md` `--shadow-lg` `--ring` `--font-mono`。

##### 1.4.3 等值替换清单（新增 token ← 硬编码值 → 用途）

**颜色（新增 37 个）**——左列为 token 名与精确值（等值，禁改），右列为现文件中的使用位置类型：

| token | 值 | 替换的硬编码 |
|---|---|---|
| `--on-accent` | `#fff` | 主按钮文字（L288） |
| `--accent-deep` | `#115e56` | 主按钮按下态（L297） |
| `--accent-bright` | `#2dd4bf` | 品牌渐变亮端（L167） |
| `--brand-gradient` | `linear-gradient(135deg, var(--accent-bright) 0%, var(--accent) 55%, var(--accent-strong) 100%)` | 品牌 logo 渐变（L167，用既有 token 组装等值） |
| `--accent-border` | `rgba(13,148,136,0.35)` | 按钮悬停边（L322）、tab 下边线（L839 同值异源见 `--accent-strong-border`）、pulse 关键帧始（L1255） |
| `--accent-border-strong` | `rgba(13,148,136,0.5)` | 还原按钮悬停边（L328） |
| `--accent-strong-border` | `rgba(15,118,110,0.35)` | 编辑器 tab 下边线（L839） |
| `--accent-ring` | `rgba(13,148,136,0.22)` | 选中项内描边（L464） |
| `--accent-selection` | `rgba(13,148,136,0.18)` | `::selection`（L67） |
| `--accent-pulse` | `rgba(13,148,136,0.12)` | pulse 关键帧末（L1258） |
| `--danger-border` | `rgba(229,72,77,0.35)` | 危险按钮悬停边（L301）、同步警示边（L1309） |
| `--danger-border-strong` | `rgba(229,72,77,0.5)` | 危险按钮按下边（L307） |
| `--danger-ring` | `rgba(229,72,77,0.14)` | 状态点错误光环（L1249） |
| `--ok-ring` | `rgba(47,158,99,0.18)` | 状态点成功光环（L1182、L1244） |
| `--warn` | `#d97706` | 状态点警示（L1238） |
| `--warn-ring` | `rgba(217,119,6,0.16)` | 状态点警示光环（L1239） |
| `--warn-border` | `rgba(217,119,6,0.4)` | 同步警示框边（L1318） |
| `--warn-bg` | `#fdf6e8` | 同步警示框底（L1319） |
| `--warn-fg` | `#92600a` | 同步警示框字（L1320） |
| `--warn-badge-bg` | `#fdf0d5` | 警示徽标底（badge-warn，L1377 区） |
| `--warn-badge-fg` | `#b45309` | 警示徽标字 |
| `--badge-note-bg` | `#e6f6f3` | 图文徽标底（字色已是 `--accent-strong`） |
| `--badge-link-bg` | `#e3f1fd` ／ `--badge-link-fg` | `#0b6bcb` | 链接徽标底/字 |
| `--badge-video-bg` | `#fdf0d5` ／ `--badge-video-fg` | `#b45309` | 视频徽标底/字（与 warn 徽标同值异角，各自成 token 供深色模式分治） |
| `--badge-music-bg` | `#fde8f0` ／ `--badge-music-fg` | `#be185d` | 音乐徽标底/字 |
| `--scrollbar-thumb` | `#cfd6dd` | 滚动条（L85、L95） |
| `--scrollbar-thumb-hover` | `#b6bfc9` | 滚动条悬停（L101） |
| `--code-bg` | `#f8fafc` | Markdown 代码块底（L775） |
| `--code-fg` | `#475467` | 行内代码字（L786） |
| `--code-fg-strong` | `#364154` | 代码块内代码字（L795） |
| `--quote-bg` | `#f4faf9` | 引用块底（L806） |
| `--input-bg` | `#fbfcfd` | 编辑器文本域底（L903） |
| `--sheen` | `rgba(255,255,255,0.35)` | 顶栏内高光（L168） |
| `--mask-bg` | `rgba(15,23,32,0.42)` | 模态遮罩（L943） |

注：上表按「值」归并 token（同值多处共用一个 token）；实施时以本文 1.4.3 清单为准逐处替换，`grep -n` 核对每处上下文语义与表内一致后方可动笔（值相同但角色不同时——如 `#fdf0d5` 同时是视频徽标与警示徽标——必须拆成两个 token 分别引用，保证深色模式可分治）。

**圆角（新增 5 个）**：`--radius-2xs: 3px`（L523）、`--radius-xs: 6px`（×7 处）、`--radius-lg: 14px`（模态，L958）、`--radius-xl: 16px`（阅读区空态图标，L618）、`--radius-circle: 50%`（状态点/圆点，L1177、L1228）。加上既有 `--radius-sm: 8px`、`--radius: 10px`（即 md 档）、`--radius-pill: 999px`（L1059、L1066 两处字面量改引用），形成 2xs/xs/sm/md/lg/xl/pill/circle 全档位；PRD 建议的 xs/sm/md/lg/pill 全部覆盖，扩展档（2xs/xl/circle）为等值替换所需。

**阴影（新增 1 个）**：`--shadow-xs: 0 1px 3px rgba(16,24,40,0.08)`（L752）；既有 sm/md/lg/ring 保留。

**字号（新增 9 个）**：`--font-size-micro: 11px`（×6，徽标/计数）、`--font-size-caption: 12px`（×24，次要文本）、`--font-size-caption-lg: 12.5px`（×2，同步结果列表）、`--font-size-body: 13px`（×10，列表/按钮/输入等主 UI 文本）、`--font-size-body-lg: 13.5px`（×3，阅读区空态等）、`--font-size-base: 14px`（×2，全局基线）、`--font-size-lg: 15px`（×3，品牌/小节标题）、`--font-size-xl: 16px`（×1）、`--font-size-2xl: 22px`（×1，大标题）。中间档（12.5/13.5）以角色名收编而非四舍五入——等值红线。

**间距（标准刻度 10 档，新增 10 个）**：`--space-3xs: 2px`、`--space-2xs: 3px`、`--space-xs: 4px`、`--space-sm: 6px`、`--space-md: 8px`、`--space-lg: 10px`、`--space-xl: 12px`、`--space-2xl: 14px`、`--space-3xl: 16px`、`--space-4xl: 24px`。padding/gap/margin 中落在这 10 档的值全部替换（覆盖约 92% 出现次数）。

**布局（新增 5 个，PRD P0 列宽 + P1 裁量）**：`--layout-sidebar-width: 200px`、`--layout-list-width: 340px`、`--layout-topbar-height: 52px`、`--layout-reader-width: 840px`、`--layout-modal-width: 480px`。**`.bulk-bar` 收敛（PRD 点名）**：`left: 200px` → `left: var(--layout-sidebar-width)`、`width: 340px` → `width: var(--layout-list-width)`，`.sidebar`/`.item-list` 宽度同源引用，注释「调整时需同步」随之删除（单一来源达成）。T03 新增命令面板宽 560px 时按同族追加 `--layout-palette-width: 560px`。

**动效（预留 C18，新增 3 个）**：`--duration-fast: 0.15s`、`--duration-base: 0.25s`、`--ease-standard: ease`——现有 transition 的 `0.15s ease`（×5 处）与 `0.25s ease`（×1 处）替换为 token；关键帧动画时长（`1.2s ease-in-out infinite`，pulse/slide 两处）属结构性字面量，保留并注释（豁免）。`prefers-reduced-motion` 全局规则（L125-129）原样保留。

**明确不在收编范围（登记豁免，静态检查清单不含）**：边框宽度（1px/2px/3px solid）、结构性尺寸字面量（图标 22px、textarea min-height 240px、空态 padding 48px、阅读区 padding 28px 40px 64px、toast bottom 40px、结果列表 max-height 200px、一次性间距 5px×2/7px/9px/22px、负 margin 配方 `-10px -10px 8px`）、`z-index` 层级数。原则：PRD P1「结构性尺寸字面量可保留，由架构师定夺」——本设计定夺为保留 + 注释，理由是这些值与组件结构强绑定、无换肤/换列宽诉求，强行 token 化只增加噪音。

##### 1.4.4 机械替换操作口径（视觉零回归保障）

1. 先落 token 分区（只增不改：既有变量名与值一律不动），再按 1.4.3 清单**逐值**替换正文引用；一个值一个 token，禁止合并不同角色的同值（徽标 vs 警示）、禁止就近取整。
2. 替换只动「值」，不动选择器、属性名、声明顺序；复合值（如 `padding: 3px 10px`）按分量替换（`padding: var(--space-2xs) var(--space-lg)`）。
3. 完成后跑静态检查测试（1.11 表 tokens 行）+ `npm run build`，再做隔离手工逐视图截图比对（顶栏/侧栏/列表/阅读/编辑/设置/同步面板/批量操作栏/回收站/各类对话框，要求像素级零差异；`prefers-reduced-motion` 行为不变）。

#### 1.5 C23 全局快捷键体系（T02）

##### 1.5.1 三层结构与文件职责

| 文件 | 层 | 职责 | 依赖 |
|---|---|---|---|
| `src/renderer/lib/shortcuts.ts` | 纯逻辑 | 组合键 spec 解析/规范化/匹配、`ShortcutRegistry`（注册/冲突检测/枚举）、`formatCombo` 平台显示、裸键判定 | 零（无 DOM、无 store、无 electron） |
| `src/renderer/lib/shortcut-table.ts` | 绑定层 | `buildShortcutTable(): ShortcutDef[]` 首期命令表（动作绑 store）；导出单例 `shortcutRegistry` 供接线与帮助面板消费；测试断言表内无冲突、必备 id 齐全 | shortcuts.ts + store |
| `App.tsx` 接线 | 组件层 | 单一 `window.addEventListener('keydown')`：构造上下文（store 快照 + `document.activeElement`）→ `registry.match` → 命中则 `preventDefault()` + `run()`；挂载 `ShortcutHelpDialog` | 上两者 + store |

##### 1.5.2 核心数据结构（详见 §3 类图）

```ts
/** 事件形状（KeyboardEvent 的结构子集，纯逻辑模块只认这个形状，便于单测伪造） */
export interface KeyboardEventLike { key: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean; shiftKey: boolean }

export type ShortcutCategory = '导航' | '编辑' | '面板' | '其他';

export interface ShortcutDef {
  id: string;                  // 全局唯一，点分命名：'palette.open' / 'search.focus' / 'editor.save' / 'nav.trash'? 首期表见 1.5.4
  keys: string;                // 组合键 spec：'mod+k' | 'esc' | '?'（多键以空格分隔留扩展位，首期单键）
  label: string;               // 简体中文描述（帮助面板行文案）
  category: ShortcutCategory;  // 帮助面板分组
  when?: () => boolean;        // 条件谓词（接线层注入 store 读取；如 editor.save 仅编辑态）
  run: () => void;             // 动作
}

export interface ShortcutContext {
  enabled: boolean;      // 总开关：config.shortcuts.enabled（config 未加载时缺省 true）
  overlayOpen: boolean;  // 任一浮层打开（9 个布尔字段任一，见 1.5.5）
  inInput: boolean;      // 焦点在 input/textarea/contenteditable
}
```

`ShortcutRegistry` API：`register(def)`（重复 id 或重复 keys → 抛 `Error('快捷键冲突：…' Chinese)`，开发期即失败）、`unregister(id)`、`clear()`、`list(): readonly ShortcutDef[]`、`match(event: KeyboardEventLike, ctx: ShortcutContext): ShortcutDef | null`、`findCombo(keys): ShortcutDef | undefined`。

##### 1.5.3 组合键规范化与匹配规则（纯函数，单测重点）

- `normalizeCombo(event)`：`key === 'Escape'` → `'esc'`；单字符符号键（如 `'?'`）→ 键本身（**忽略修饰键位**——字符本身已蕴含 shift 状态）；其余 → `(ctrlKey||metaKey ? 'mod+' : '') + (altKey ? 'alt+' : '') + (shiftKey && key.length > 1 ? 'shift+' : '') + key.toLowerCase()`。
- **mod 宽容匹配**：spec 的 `mod` 命中条件为 `ctrlKey || metaKey` 任一（保留 `SearchBar`/`MarkdownEditor` 现状「Ctrl 或 Cmd 均可」的行为，跨平台不分叉）。
- `isBareDef(def)`：spec 不含 mod/alt/shift 即裸键（`'esc'`、`'?'`）。
- `match(event, ctx)` 判定序（短路）：
  1. `!ctx.enabled` → `null`（总开关关：全部静默，含 Esc/S/K/?，PRD 验收「全部全局快捷键失效」优先；兜底交互见 1.5.6）；
  2. 按规范化 combo 查表，无命中 → `null`；
  3. `ctx.overlayOpen && 非 Esc` → `null`（浮层只放行 Esc；浮层自身按键——↑↓/Enter/输入——由组件本地处理，不经注册表）；
  4. `ctx.inInput && 裸键 && 非 Esc` → `null`（`?` 在输入态被拦；**Esc 与带修饰键组合不受输入态限制**）；
  5. `def.when` 存在且为假 → `null`；否则返回 def。
- `formatCombo(spec, isMac)`：`'mod+k'` → isMac ? `'⌘ K'` : `'Ctrl K'`；`'esc'` → `'Esc'`；`'?'` → `'?'`（帮助面板与 SearchBar chip 共用，平台文案单一来源）。

##### 1.5.4 首期命令表（shortcut-table.ts，按迭代演进）

| id | keys | label（帮助面板文案） | 分类 | when | run | 引入迭代 |
|---|---|---|---|---|---|---|
| `search.focus` | `mod+k`→T03 改 `mod+f` | 聚焦搜索框 | 导航 | — | `store.set({ searchFocusTick: +1 })` | T02（k）/T03（迁 f） |
| `editor.save` | `mod+s` | 保存当前编辑 | 编辑 | `editing === true` | `store.set({ editorSaveTick: +1 })`（MarkdownEditor 监听 tick 调 doSave，保留 CONFLICT 确认流在组件内） | T02 |
| `overlay.close` | `esc` | 关闭浮层 / 退出编辑 / 清空搜索（分层） | 其他 | — | 分层处理器，见 1.5.5 | T02 |
| `help.open` | `?` | 快捷键帮助 | 其他 | — | `store.set({ shortcutHelpOpen: true })` | T02 |
| `palette.open` | `mod+k` | 打开命令面板 | 面板 | — | `store.set({ commandPaletteOpen: true, quickSwitcherOpen: false })` | T03（接管 k） |
| `switcher.open` | `mod+o` | 打开快速切换器 | 导航 | — | `store.set({ quickSwitcherOpen: true, commandPaletteOpen: false })` | T04 |

**T02 迁移时序（PRD §6-1 裁定）**：T02 提交时 `mod+k` 仍是 `search.focus`（语义不变），`SearchBar.tsx` L21-31 独立监听删除、改走 `searchFocusTick`；T03 提交时把 `search.focus` 的 keys 改为 `mod+f`、新增 `palette.open` 占 `mod+k`，chip 文案改 `formatCombo('mod+f')`。两迭代各自全量测试绿。

**跨组件触达惯例**：`searchFocusTick` / `editorSaveTick` 为 store 计数字段（初值 0，只增不清零，先例 `syncAutoStart`）；`SearchBar` 以 `useEffect([searchFocusTick])` 监听并 `focus()+select()`（首渲染 tick=0 不触发：以「tick>0 且变化」为条件）；`MarkdownEditor` 同理监听 tick 调 `doSave()`。此惯例避免注册表反向持有组件 ref，保持注册表纯逻辑。

##### 1.5.5 Esc 分层处理器（单一事实源：注册表动作）

优先级自上而下（确定性顺序，可单测）：

1. 浮层（按固定层序取最上层一个，关闭即止）：`commandPaletteOpen` → `quickSwitcherOpen` → `shortcutHelpOpen` → `settingsOpen` → `syncPanelOpen` → `linkCollectorOpen` → `videoSaverOpen` → `exportDialogOpen`（**经 `closeExportDialog()` 动作**，保留执行期锁定语义）→ `tagDialogMode !== null`（**经 `closeTagDialog()`**，同锁定语义）；
2. `editing === true` → `store.set({ editing: false })`（迁移自 MarkdownEditor 现行为）；
3. 搜索态（`searchQuery !== '' || searchHits !== null`）→ `store.set({ searchHits: null, searchQuery: '' })`。

**配套约定（写入共享知识）**：浮层组件（面板/切换器/帮助/各对话框）**不得**再添加自己的 window 级 Esc 监听——Esc 关闭只走注册表分层这一个入口，避免双重处理竞态；组件本地只处理「自身输入框内的方向键/Enter/输入」。既有例外保留：`SearchBar` 输入框内 Esc 清空（组件级 `onKeyDown`，L77-82，非浮层、先于 window 触发且同步清态，与分层第 3 步天然幂等）。

**行为变化登记**：现状设置/收藏/资源/导出/打标/同步面板等浮层**没有** Esc 关闭（仅遮罩点击或按钮，已核实全组件无 Escape 监听）；本设计按 PRD Esc 语义「关闭最上层浮层」补齐——对话框内有未提交输入时 Esc 会丢弃输入（与点遮罩关闭同语义，可接受）。总开关关闭时 Esc 亦静默（含编辑态退出——「取消」按钮仍在；搜索框内 Esc 为组件级行为不受开关影响）。

##### 1.5.6 总开关与配置段（只新增不改旧，siyuan 段先例）

- `shared/types.ts`：新增 `export interface ShortcutsConfig { enabled: boolean }`；`AppConfig` 新增字段 `shortcuts: ShortcutsConfig`（必选——`normalizeConfig` 保证补默认）。
- `main/config-store.ts`：`normalizeConfig` 增 `shortcuts` 段（缺失/非法 → `{ enabled: true }`，旧配置补默认、不碰已有字段）；`mergeConfigPatch` 增 `shortcuts: { ...current.shortcuts, ...(patch.shortcuts ?? {}) }`；`writeConfig` 的未知键保留逻辑天然覆盖新段（顶层 spread）。
- `main/index.ts`：`defaultConfig()` 增 `shortcuts: { enabled: true }`。
- `shared/ipc.ts`：`ConfigPatch` 增 `shortcuts?: Partial<ShortcutsConfig>`；`toPublicConfig` 经顶层 spread 自动透出（无敏感字段）。
- `SettingsDialog.tsx`：思源段之前新增「通用」小节：复选框「启用全局快捷键」+ 提示「关闭后所有全局快捷键（Ctrl/Cmd 组合键、? 、Esc 分层）静默失效，鼠标操作不受影响」。变更即持久化（沿用 `applyPatch` 惯例）。
- 渲染层读取：接线处 `ctx.enabled = s.config?.shortcuts?.enabled ?? true`（防御式缺省开）。
- `config-store.test.ts` 增用例：旧配置（无 shortcuts 段）→ 规范化补 `{enabled:true}` 且其余字段原样；patch 只动 enabled 不碰 siyuan/mcp；`writeConfig` 往返保留未知键。

##### 1.5.7 `?` 帮助面板（ShortcutHelpDialog.tsx）

模态浮层（复用 `modal-mask`/`modal` 类 + token），标题「快捷键」；内容 = `shortcutRegistry.list()` 按 `category` 分组（导航/编辑/面板/其他，组内按注册序），每行「label + `<kbd>` formatCombo(spec, isMac)」；关闭 = 遮罩点击 / 关闭按钮 / 全局 Esc（分层第 1 步）。入口：`?` 键（T02）+ 命令面板动作（T03 起，动作目录含「快捷键帮助」）。开关关闭时 `?` 静默（match 第 1 步），不弹提示（PRD P1 克制）。

#### 1.6 C22 命令面板（T03）

##### 1.6.1 模糊匹配模块（`src/renderer/lib/fuzzy.ts`，纯函数）

```ts
export interface FuzzyItem<T> { text: string; value: T }
export interface FuzzyMatch<T> { item: T; score: number }

/** 打分：null=不匹配；数值越大越优先。空查询返回 0（基线，调用方自定默认内容） */
export function fuzzyScore(query: string, target: string): number | null;
/** 排序截断：按 score 降序（同分稳定保持输入序），返回前 limit 条 */
export function fuzzyRank<T>(query: string, items: FuzzyItem<T>[], limit: number): FuzzyMatch<T>[];
```

打分细则（**操作码点数组 `Array.from`**，防代理对切断中文/emoji；两侧 `toLowerCase()`；query `trim()`）：

| 层级 | 条件 | 分数 |
|---|---|---|
| 全等 | `q === t` | `100000 - (t.length - q.length)` |
| 前缀 | `t.startsWith(q)` | `90000 - (t.length - q.length)` |
| 子串 | `t.includes(q)` | `80000 - idx * 100 - (t.length - q.length)` |
| 子序列 | 贪心左到右全命中 | `70000 - firstIdx * 100 - gaps * 10 - (t.length - q.length)` |
| 不匹配 | — | `null` |

（idx = 首次命中位置，gaps = 子序列跳过字符数；层级差 ≫ 位置/长度罚分，保证「前缀 > 子串 > 子序列」次序恒成立。中文标题按字符子序列天然适用。单测断言**次序关系**而非绝对分值。）

##### 1.6.2 动作目录（`src/renderer/lib/commands.ts`）

```ts
export interface CommandAction {
  id: string;             // 'note.create' / 'view.trash' / 'filter.type.link' / 'siyuan.push' …
  label: string;          // 简体中文
  keywords: string[];     // 检索辅助词（如 ['新建','note','blank']）
  group: '动作' | '视图';
  run: () => void;
  when?: () => boolean;   // 可见性谓词（读 store 快照）
}
export function buildCommandActions(): CommandAction[];  // 每次打开面板时调用（动态反映 tags/selected）
```

首期动作清单（OQ6 裁定全集；「打开笔记（模糊）」为面板内建笔记组，不在动作目录）：

| id | label | 组 | when | run 要点 |
|---|---|---|---|---|
| `note.create` | 新建笔记 | 动作 | — | `createBlankNote()`（经 `run()` 包裹） |
| `link.collect` | 收藏链接 | 动作 | — | `linkCollectorOpen: true` |
| `resource.save` | 保存资源 | 动作 | — | `videoSaverOpen: true` |
| `view.all` | 显示全部笔记 | 视图 | — | `{ filterType: null, filterTag: null, viewTrash: false }` + 清搜索态（`searchHits: null, searchQuery: ''`） |
| `view.trash` | 进入回收站 | 视图 | — | `{ viewTrash: true }`（与侧栏入口同语义） |
| `view.notes` | 返回笔记列表 | 视图 | `viewTrash` | `{ viewTrash: false }` |
| `filter.type.note/link/video/music` | 按类型过滤：图文/链接/视频/音乐 | 视图 | — | `{ filterType: <类型>, viewTrash: false }`（与侧栏 TYPE_ITEMS 同语义；「全部」即 `view.all`） |
| `filter.tag.<标签>` | 过滤标签：<标签> | 视图 | — | 动态生成（侧栏现有标签全量）：`{ filterTag: <标签>, viewTrash: false }` |
| `note.edit` | 编辑当前笔记 | 动作 | `selected && !editing` | `startEditing()` |
| `note.delete` | 删除当前笔记 | 动作 | `selected` | `deleteSelected()`（走既有确认流程） |
| `app.settings` | 打开设置 | 动作 | — | `settingsOpen: true` |
| `help.open` | 快捷键帮助 | 动作 | — | `shortcutHelpOpen: true` |
| `siyuan.push` | 推送到思源 | 动作 | — | `gateSiyuan()` 通过 → `openSyncPanel('push', true)`；不通过 → 与顶栏一致的提示 + 打开设置 |
| `siyuan.pull` | 从思源拉取 | 动作 | — | `gateSiyuan()` 通过 → `openSyncPanel('pull')`；否则同上 |

**思源 gate 抽取**：`src/renderer/lib/siyuan-gate.ts` 导出 `gateSiyuan(): boolean`——逻辑逐字搬自 `App.tsx` L154-168（未配置 → 「请先在设置中配置思源地址与 Token」+ `settingsOpen: true`；只读 → 只读文案；未测试 → 未通过文案），`App.tsx` 的 `onPushClick/onPullClick` 改 import 该函数（顶栏行为零变化），commands.ts 共用（PRD「复用顶栏既有 gate 门槛与提示文案」的落点）。

**T05 增量**（迭代 5 追加进目录）：`prefs.pin.toggle`「置顶/取消置顶当前笔记」（when `selected`，label 随状态切换，run → `togglePin(selectedId)`）、`view.recent`「显示最近」（run → 侧栏最近分区 `scrollIntoView`，P1 最小实现，见 UNCLEAR-4）。

##### 1.6.3 CommandPalette 组件与交互

- 落位：`App.tsx` 条件渲染惯例 `{commandPaletteOpen && <CommandPalette />}`；store 字段 `commandPaletteOpen: boolean`（默认 false）。
- 结构：`modal-mask`（点击关闭）> 面板容器（新类 `.command-palette`：宽 `var(--layout-palette-width)`=560px、`--radius-lg`、`--shadow-lg`、`--surface` 底，全部 token 化）；顶部输入框（自动聚焦、`--bg-alt` 底）+ 分组结果列表。
- 结果构建（`useMemo`，随 query/notes/tags/actions 变化）：query 为空 → 默认内容顺序「置顶笔记 → 最近笔记 → 常用动作」（置顶/最近取 store 切片映射标题，空则跳过该节）；query 非空 → 笔记按标题 `fuzzyRank`、动作按 `label + keywords.join(' ')` `fuzzyRank`，**跨组合计上限 50 条**（按分数取前 50 后按组渲染）。
- 分组显示序：**动作 → 视图 → 笔记**（线框图动作在前；组内按分数降序）。笔记行 = 标题 + 类型徽标 + 更新时间；动作行 = label。
- 键盘：↑↓ 移动高亮（循环环绕）、Enter 执行（**先关面板再 run**，避免动作与浮层互斥语义纠缠）、Esc 由全局分层处理（组件不加本地 Esc 监听，1.5.5 约定）。点击行 = 同 Enter。
- 空态：「无匹配的笔记或动作」+ 提示「可输入笔记标题或命令关键字」（P1）。
- 无障碍/焦点：打开时焦点在输入框；关闭后焦点归还由浏览器默认处理（不额外管理，克制）。

##### 1.6.4 Ctrl+K 接管与 SearchBar 迁移

- `shortcut-table.ts`：`search.focus` keys `mod+k` → `mod+f`（T03），新增 `palette.open`（`mod+k`）。
- `SearchBar.tsx`：kbd chip 文案改 `formatCombo('mod+f', IS_MAC)`（「Ctrl F」/「⌘ F」）；L21-31 的 Ctrl+K 监听已在 T02 删除（走 tick），T03 无残留改动。
- `?` 帮助面板经注册表自动反映新表（无需改代码，文案同步达成）。
- 功能不丢失核对：面板笔记组覆盖「搜索框直达」场景；搜索框鼠标使用保留。

#### 1.7 C24 快速切换器（T04）

- `src/renderer/components/QuickSwitcher.tsx`：与 CommandPalette 同族交互（`modal-mask` + 输入框 + 列表 + ↑↓/Enter/Esc），**仅笔记**：`fuzzyRank(query, notes.map(标题), 50)`；条目行 = 标题 + 类型徽标 + 更新时间（P1，区分同名）。
- 空查询：显示全部笔记前 50 条（notes 本身 updatedAt 倒序；UNCLEAR-6 假设）。
- Enter → 关闭 + `selectNote(id)`（经 `run()`；进入阅读区并触发 T05 的最近记录——T04 时点该记录尚未落地，T05 集成后自然生效）。
- store 字段 `quickSwitcherOpen`；注册表新增 `switcher.open`（`mod+o`，打开时显式关面板）；面板打开动作对称关切换器（1.5.4 表）。互斥一致性单测：两打开动作互斥断言（shortcut-table 测试）。
- 样式：复用 `.command-palette` 家族类（切换器无分组标题，类名 `.quick-switcher` 仅微调内边距），全部 token。

#### 1.8 C25 置顶与最近（T05）

##### 1.8.1 存储层：`src/core/prefs-service.ts`

```ts
/** 文件结构（.kbmeta/prefs.json） */
export interface PrefsData { version: number; pins: string[]; recent: string[] }
// 常量（shared/constants.ts）：PREFS_FILE_NAME = 'prefs.json'；PREFS_VERSION = 1；RECENT_MAX = 20

export class PrefsService {
  constructor(kbRoot: string, opts?: { fs?: SafeFs });
  async load(): Promise<void>;                    // 缺失→空态；损坏/版本不符→隔离 *.corrupt-<ts> + 空态（静默）
  getData(): PrefsData;                           // 内存快照副本
  async get(): Promise<PrefsData>;                // recent 剪枝（notes/<id>.md 存在性）后返回副本
  async togglePin(id: string): Promise<PrefsData>;    // UUID 校验→增删→串行化落盘→返回
  async recordRecent(id: string): Promise<PrefsData>; // UUID 校验→MRU 去重前置→截断 RECENT_MAX→剪枝→落盘→返回
}
```

- **原子写**：复用 `SafeFs.atomicWrite`（tmp + rename，目录自动创建）——与 `SiyuanSyncStore.save()` 同惯例。
- **剪枝口径**：recent 中 id 对应 `join(kbRoot, 'notes', <id>.md)` 不存在即剔除（入回收站/被删均剪枝；还原后不再自动回最近——重新打开即回来）；**读（get）与写（togglePin/recordRecent 落盘前）都剪枝**（PRD「读取与写入时剪枝」）。pins 不剪枝（见 UNCLEAR-2）。
- **损坏降级**：JSON 解析失败 / 顶层非对象 / `version !== 1` → 隔离现场（rename 为 `prefs.json.corrupt-<时间戳>`，失败也不阻断）+ 空态，全程无用户可见报错（P1「静默降级」+ sync-store 隔离先例）。其余 IO 错误（占用/权限）向上抛 → IPC 信封 → 渲染层静默 catch（不打扰主流程）。
- **串行化**：内部 promise 链（`private queue`）包裹读改写，防双击/连击竞态。
- **装配**：`CoreServiceBundle` 增字段 `prefs: PrefsService`；`createCoreServices` 内 `const prefs = new PrefsService(kbRoot); await prefs.load();`；`rebuildVault` 经 `createCoreServices` 自动随 kbRoot 重建（与 vault/notes 同 lifecycle）。`main/index.ts` 无需改动。
- **写权限归属**（PRD 事实基线 4 点名）：`.kbmeta/prefs.json` 归 PrefsService 独占；`bulk-service.ts`「不写 .kbmeta/」明细指同步记录，不受影响；MCP 不暴露 prefs（零改动）。

##### 1.8.2 IPC 通道与接线

| 频道 | 载荷 → 响应 | handlers 委托 |
|---|---|---|
| `prefs:get` | 无参 → `PrefsData` | `ctx.services.prefs.get()` |
| `prefs:togglePin` | `{ id: string }` → `PrefsData` | `ctx.services.prefs.togglePin(id)` |
| `prefs:recordRecent` | `{ id: string }` → `PrefsData` | `ctx.services.prefs.recordRecent(id)` |

- `shared/ipc.ts`：IPC 常量 3 枚 + `KbApi` 方法 `prefsGet()/prefsTogglePin(id)/prefsRecordRecent(id)`；载荷类型 `PrefsIdPayload { id: string }`；`PrefsData` 定义在 `shared/types.ts`（跨进程契约）。
- `preload/index.ts`：3 个白名单方法（纯 invoke 转发，惯例）。
- `main/ipc-handlers.ts`：3 个 `handle()` 注册（信封/错误码透传惯例）；id 非法（非 UUID）由 PrefsService 抛 `ValidationError` → 信封 `VALIDATION`。
- `ipc-contract.test.ts`：既有循环自动覆盖（命名正则/唯一性/三处出现性）+ 追加显式断言 describe（仿 bulk 先例）：线名钉死、handlers 委托 `ctx.services.prefs.*`、`core/prefs-service.ts` 不 import electron。
- `renderer/api/kb.ts`：`prefsGet/prefsTogglePin/prefsRecordRecent` 类型化包装（unwrap 惯例）。

##### 1.8.3 store 接线（`state/store.ts`）

- `AppState` 新增：`pinnedIds: string[]`（初值 `[]`）、`recentIds: string[]`（初值 `[]`）。
- `bootstrap`（App.tsx）：`Promise.all` 增 `kb.prefsGet().catch(() => ({ version: PREFS_VERSION, pins: [], recent: [] }))`（仿 overview 静默先例，失败不阻塞首屏）。
- `selectNote` 成功后记录最近（OQ5 裁定口径）：`store.set(...)` 之后 fire-and-forget——`void kb.prefsRecordRecent(id).then((d) => store.set({ recentIds: d.recent })).catch(() => undefined)`（不阻塞选笔记、失败静默）。所有打开路径（列表/搜索/面板/切换器/最近分区/新建后选中）都经 `selectNote`，单一记录点天然全覆盖。
- `refreshNotes` 末尾联动：并行拉 `kb.prefsGet()`（静默 catch，失败保持现状不清空）→ patch `pinnedIds/recentIds`。watcher 刷新/删除/批量终态/设置变更全走 `refreshNotes`，置顶与最近视图实时一致（含剪枝跟随）。
- 新动作 `togglePin(id)`：`kb.prefsTogglePin(id)` → 一次 set 两切片；调用方经 `run()` 包裹（失败落状态栏）。

##### 1.8.4 UI 落位

- **阅读区置顶按钮**（`ViewerEditor.tsx` viewer-actions，现「复制正文/编辑/删除」之后）：按钮「★ 置顶」/「★ 已置顶」（已置顶加 `.btn-pin-active` 主色态，`--accent` 系），title「将当前笔记置顶」/「取消置顶」；点击 `void run(() => togglePin(id))`。★ 字符图标零资源（PRD）。
- **列表置顶分组**（`ItemList.tsx`，仅普通列表分支）：显示条件 = `!viewTrash && searchHits === null && filterType === null && filterTag === null && pinnedIds.length > 0`（OQ7：任何过滤/搜索/回收站视图下隐藏，列表回既有行为）。内容 = `notes`（本身 updatedAt 倒序）中 `pinnedIds` 命中者置顶成组（组头「置顶」+ ★ 行标），其余笔记保持原序在其下；行标记与批量复选框沿用现有 list-item 结构（可在文件内提取局部行渲染子函数，禁跨文件结构重构）。**computeVisibleIds 兼容**：普通无过滤模式下可见 id = 全部笔记 id，置顶组 id ⊂ 可见 id，批量「选中 ∩ 可见」口径不变、无需改 `computeVisibleIds`；置顶组隐藏时（有过滤）分组本就不渲染，交集口径同不受扰。
- **侧栏最近分区**（`Sidebar.tsx`，「标签」与「回收站」分区之间）：标题「最近」；`recentIds.slice(0, 10)` 映射 `notes` 标题渲染（渲染时再按现有 notes 过滤一次陈旧 id——双保险，廉价）；点击 `void run(() => selectNote(id))`；空列表时整分区隐藏（UNCLEAR-5 假设）；行样式复用 `type-item` 家族 + 少量新类。
- **命令面板增量动作**：`prefs.pin.toggle` / `view.recent` 收录进 `buildCommandActions()`（1.6.2）。
- 新样式类控制在最小集（`.command-palette`/`.palette-*`、`.quick-switcher`、`.pin-section`、`.pin-star`、`.sidebar-recent-*`、`.btn-pin-active`、`.shortcut-help` 两列清单），全部消费 token；`prefers-reduced-motion` 全局规则天然覆盖新浮层。

#### 1.9 零侵入与非回归策略

| 保护对象 | 策略 | 验证手段 |
|---|---|---|
| 笔记 `.md` 文件 | 置顶/最近只写 `.kbmeta/prefs.json`；`FRONTMATTER_KEYS`、codec、NoteService、思源属性映射、MCP 全部零改动 | 迭代 5 单测：切换置顶/记录最近前后，`notes/*.md` 逐字节 hash 不变；`noteFingerprint` 输出不变 |
| 思源同步 | `siyuan-sync.json` 与同步引擎/规划器/客户端零改动；prefs 为 `.kbmeta/` 下独立新文件，写权限归 PrefsService（1.8.1） | 单测：prefs 操作前后 `siyuan-sync.json` 逐字节不变；隔离环境置顶操作不触发推送预检差异（手工） |
| watcher 实时刷新 | 机制零改动；置顶/最近经 `refreshNotes` 联动点跟随（1.8.3） | 手工：外部改动/删除后列表与置顶组、最近分区实时一致 |
| 用户既有设置 | config 只新增 `shortcuts` 段（normalize 补默认、merge 只合并新段、writeConfig 未知键保留惯例天然生效） | config-store.test 新用例 + 既有测试不改且通过 |
| 既有快捷键行为 | Ctrl+S 保存（含 CONFLICT 确认流）、编辑态 Esc 退出、Ctrl+K（T02 阶段）聚焦搜索——迁移后行为逐条一致 | 迭代 2 隔离手工对照基线 |
| MCP / 渲染层既有组件 | MCP 9 工具零接触；SearchBar/MarkdownEditor 仅按迁移方案动监听相关行，其余零改动 | 既有测试 + 手工抽查 |
| 测试基线 | 563 例 / 29 文件全量不回归；新增测试只增不改既有断言（fixtures/ipc-contract/config-store 测试为增量扩展） | 每迭代 `npm test` 全量绿 |

#### 1.10 框架与库选型及理由

- **零新增依赖**（硬约束）：模糊匹配/快捷键解析全部手写纯函数（算法简单、行为需精确可控且可单测，引库反而增加审计面）；无状态管理库（沿用 `useSyncExternalStore` 极简 store）；无图标库（★ 字符 + 既有类）。
- 落位理由：渲染层纯逻辑进 `src/renderer/lib/`（目录已存在，先例 `rehype-code-tables.ts`）；vitest 无配置文件、默认收集 `src/**/*.test.ts` 且默认 node 环境（已核实 `electron.vite.config.ts` 无 test 段、package.json 无 vitest 配置）——lib 下测试无需 jsdom 即可跑；core 服务进 `src/core/`（无 electron 依赖硬约定，ipc-contract 测试已钉死 bulk 先例，prefs 照此办理）。
- 不复用 SearchService 做面板检索：面板是标题级模糊直达（本地内存即时过滤），与全文倒排索引检索（跨进程、分词、片段）目标不同；混用会引入 IPC 往返与语义错配。

#### 1.11 测试设计（vitest，仿 0.6.0 设计 1.11 风格）

| 模块 / 文件 | 关键用例 |
|------|----------|
| `styles/__tests__/tokens.test.ts`（T01，node fs+正则） | ① token 分区结束标记之外：零 `#hex` 字面量、零 `rgba?(` 字面量；② 必备 token 名单在分区内全部定义（按 1.4.3 清单枚举名）；③ 正文 `border-radius:`/`font-size:`/`box-shadow:` 声明值均为 `var(--*)` 引用（允许 `0` 与 var 混排分量）；④ 间距属性外零标准刻度裸字面量（2/3/4/6/8/10/12/14/16/24px）；⑤ `.sidebar`/`.item-list`/`.bulk-bar` 宽度与 left 用 `--layout-sidebar-width`/`--layout-list-width`（选择器块正则）；⑥ 豁免清单（5/7/9/22/28/40/48/64px、边框宽、z-index）不在断言范围 |
| `lib/__tests__/shortcuts.test.ts`（T02） | 组合键解析：`mod+k`/`esc`/`?`/`mod+shift+p` spec 解析与规范化（Escape→esc、符号键忽略修饰位、mod 宽容 Ctrl/Cmd）；冲突：重复 keys 注册抛错、重复 id 抛错（单测断言）；互斥：浮层开只放行 Esc、裸键 `?` 在输入态被拦、`mod+s` 输入态放行、Esc 输入态放行；总开关关全静默；`when` 假不响应；`formatCombo` 平台文案；命令表：`buildShortcutTable()` 全量注册无冲突、T02 必备 id 齐全、（T03/T04 增量）面板/切换器打开动作互斥断言 |
| `lib/__tests__/fuzzy.test.ts`（T03） | 打分次序：全等 > 前缀 > 子串 > 子序列；大小写不敏感；中文标题字符子序列（含混合中英）；空查询返回基线不截断；`fuzzyRank` limit 截断与同分稳定序；不匹配返回 null；代理对字符不切断 |
| `core/__tests__/prefs-service.test.ts`（T05，createTestEnv 惯例） | 读写往返（get/togglePin/recordRecent 落盘再 load 一致）；原子写（无半截文件、tmp 清理）；MRU 去重前置、容量 20 淘汰最旧；剪枝（回收站/删除 id 读出即剔除；写入也剪枝）；损坏文件 → 隔离 `*.corrupt-*` + 空态静默；版本不符 → 同降级；缺失 → 空态；非法 id → ValidationError；**零侵入断言**：操作前后 `notes/*.md` 字节 hash 不变、`siyuan-sync.json`（经 fixtures syncStore 写入）不变、`noteFingerprint`（siyuan-sync-planner 导出）输出不变；串行化：并发 toggle 结果收敛无丢失 |
| `main/__tests__/config-store.test.ts`（T02，增量） | 旧配置无 shortcuts 段 → 补 `{enabled:true}` 且既有字段原样；patch 仅动 shortcuts 不碰 siyuan/mcp/kbRoot；writeConfig 未知键保留回归 |
| `shared/__tests__/ipc-contract.test.ts`（T05，增量） | 既有循环自动覆盖 3 新频道（命名正则/唯一性/三处出现性）；显式断言：线名 `prefs:get`/`prefs:togglePin`/`prefs:recordRecent` 钉死、handlers 委托 `ctx.services.prefs.*`、`core/prefs-service.ts` 不 import electron |
| 既有回归（全批次） | note-service/storage-service/siyuan 全部/mcp/bulk/config-store 既有测试不改且通过；563 基线不回归；渲染层无测试基建现状不破坏（新测试全部 node 可跑） |

---

### 2. 文件清单

标注：`[新增]` / `[修改]`；方括号内为归属迭代。路径相对项目根。**全批不改**：`package.json`、`CHANGELOG.md`、`README.md`、`electron.vite.config.ts`、`tsconfig*.json`、思源同步全部文件（`src/core/siyuan/*`、`src/main/siyuan-sync-manager.ts`）、MCP 全部文件（`src/mcp/*`、`src/main/mcp-*.ts`）、`src/core/vault.ts`、`src/core/note-service.ts`、`src/core/vault-watcher.ts`、`src/core/safe-fs.ts`、`src/core/frontmatter.ts`。

```
knowledge-base/
└── src/
    ├── shared/
    │   ├── types.ts                       [修改][T02] ShortcutsConfig + AppConfig.shortcuts
    │   │                                  [修改][T05] PrefsData / PrefsIdPayload 契约类型
    │   ├── constants.ts                   [修改][T05] PREFS_FILE_NAME / PREFS_VERSION / RECENT_MAX
    │   ├── ipc.ts                         [修改][T02] ConfigPatch.shortcuts
    │   │                                  [修改][T05] prefs 3 频道 + KbApi 方法 + 载荷类型
    │   └── __tests__/
    │       └── ipc-contract.test.ts       [修改][T05] prefs 频道显式断言（循环自动覆盖之外的钉死）
    ├── core/
    │   ├── prefs-service.ts               [新增][T05] .kbmeta/prefs.json 读写（版本化/原子写/剪枝/降级/串行化）
    │   └── __tests__/
    │       ├── fixtures.ts                [修改][T05] TestEnv 装配 prefs: PrefsService
    │       └── prefs-service.test.ts      [新增][T05]
    ├── main/
    │   ├── config-store.ts                [修改][T02] normalize/merge 增 shortcuts 段
    │   ├── index.ts                       [修改][T02] defaultConfig 增 shortcuts 段
    │   ├── ipc-handlers.ts                [修改][T05] CoreServiceBundle.prefs 装配 + 3 频道注册
    │   └── __tests__/
    │       └── config-store.test.ts       [修改][T02] shortcuts 段用例（增量）
    ├── preload/
    │   └── index.ts                       [修改][T05] prefsGet / prefsTogglePin / prefsRecordRecent
    └── renderer/
        ├── api/
        │   └── kb.ts                      [修改][T05] prefs 三方法类型化包装
        ├── state/
        │   └── store.ts                   [修改][T02] searchFocusTick / editorSaveTick / shortcutHelpOpen
        │                                  [修改][T03] commandPaletteOpen
        │                                  [修改][T04] quickSwitcherOpen
        │                                  [修改][T05] pinnedIds / recentIds + selectNote 记录 + refreshNotes 联动 + togglePin 动作
        ├── App.tsx                        [修改][T02] 全局 keydown 接线 + 帮助面板挂载
        │                                  [修改][T03] gateSiyuan 改 import + 面板挂载
        │                                  [修改][T04] 切换器挂载
        │                                  [修改][T05] bootstrap 拉 prefs
        ├── lib/
        │   ├── shortcuts.ts               [新增][T02] 纯逻辑注册表（解析/匹配/冲突/格式化）
        │   ├── shortcut-table.ts          [新增][T02] 命令表与 store 绑定（T03/T04 增量演进）
        │   ├── siyuan-gate.ts             [新增][T03] gateSiyuan 抽取（App 与动作目录共用）
        │   ├── fuzzy.ts                   [新增][T03] 模糊匹配纯函数
        │   ├── commands.ts                [新增][T03] 命令面板动作目录（T05 增量收录置顶/最近动作）
        │   └── __tests__/
        │       ├── shortcuts.test.ts      [新增][T02]（T03/T04 增量断言）
        │       └── fuzzy.test.ts          [新增][T03]
        ├── components/
        │   ├── SearchBar.tsx              [修改][T02] 删 Ctrl+K 独立监听→tick；[T03] chip 改 Ctrl F
        │   ├── MarkdownEditor.tsx         [修改][T02] 删 window 监听→tick/Esc 分层接管
        │   ├── SettingsDialog.tsx         [修改][T02] 「全局快捷键」开关
        │   ├── ShortcutHelpDialog.tsx     [新增][T02] ? 帮助面板
        │   ├── CommandPalette.tsx         [新增][T03] 命令面板浮层
        │   ├── QuickSwitcher.tsx          [新增][T04] 快速切换器浮层
        │   ├── ItemList.tsx               [修改][T05] 置顶分组（OQ7 规则）
        │   ├── Sidebar.tsx                [修改][T05] 最近分区（前 10）
        │   └── ViewerEditor.tsx           [修改][T05] viewer-actions 置顶按钮
        └── styles/
            ├── global.css                 [修改][T01] token 分区 + 全文等值替换 + bulk-bar 列宽收敛
            │                              [修改][T03] 面板/帮助样式（token 化）；[T04] 切换器微调；[T05] 置顶组/最近/星标样式
            └── __tests__/
                └── tokens.test.ts         [新增][T01] 样式静态检查
```

合计：**新增 13 个文件**（5 个 lib 模块 + 3 个浮层组件 + prefs-service + 4 个新测试文件）、**修改 20 个文件**。零新增依赖。

---

### 3. 数据结构与接口

> 完整类图见同目录 `class-diagram.mermaid`（内容与本节内嵌图一致）。类型注解以实际代码签名为准；`«模块»` 表示纯函数模块（无实例状态），`«组件»` 表示 React 组件。

```mermaid
classDiagram
    direction LR

    %% ========== 快捷键体系（T02～T04） ==========
    class KeyboardEventLike {
        +string key
        +boolean ctrlKey
        +boolean metaKey
        +boolean altKey
        +boolean shiftKey
    }
    class ShortcutDef {
        +string id
        +string keys
        +string label
        +ShortcutCategory category
        +Function when
        +Function run
    }
    class ShortcutContext {
        +boolean enabled
        +boolean overlayOpen
        +boolean inInput
    }
    class ShortcutRegistry {
        -Map byId
        -Map byCombo
        +register(def: ShortcutDef) void
        +unregister(id: string) void
        +clear() void
        +list() ShortcutDef[]
        +findCombo(keys: string) ShortcutDef
        +match(event: KeyboardEventLike, ctx: ShortcutContext) ShortcutDef
    }
    class ShortcutTableModule {
        <<模块 lib/shortcut-table.ts>>
        +buildShortcutTable() ShortcutDef[]
        +shortcutRegistry ShortcutRegistry
    }
    ShortcutRegistry o-- ShortcutDef : 注册表持有
    ShortcutTableModule ..> ShortcutRegistry : 构建并注册
    ShortcutTableModule ..> ShortcutDef : 产出命令表
    ShortcutRegistry ..> ShortcutContext : match 入参
    ShortcutRegistry ..> KeyboardEventLike : match 入参

    %% ========== 模糊匹配与命令面板（T03/T04） ==========
    class FuzzyModule {
        <<模块 lib/fuzzy.ts>>
        +fuzzyScore(query: string, target: string) number
        +fuzzyRank(query, items, limit) FuzzyMatch 数组
    }
    class CommandAction {
        +string id
        +string label
        +string[] keywords
        +string group
        +Function run
        +Function when
    }
    class CommandsModule {
        <<模块 lib/commands.ts>>
        +buildCommandActions() CommandAction[]
    }
    class SiyuanGateModule {
        <<模块 lib/siyuan-gate.ts>>
        +gateSiyuan() boolean
    }
    class CommandPalette {
        <<组件>>
        -string query
        -number activeIndex
        +open() void
        +close() void
    }
    class QuickSwitcher {
        <<组件>>
        -string query
        -number activeIndex
    }
    CommandsModule ..> CommandAction : 构建动作目录
    CommandsModule ..> SiyuanGateModule : 思源推拉 gate
    CommandPalette ..> FuzzyModule : 笔记/动作模糊匹配
    CommandPalette ..> CommandsModule : 动作清单
    QuickSwitcher ..> FuzzyModule : 仅标题匹配

    %% ========== 置顶与最近（T05） ==========
    class PrefsData {
        +number version
        +string[] pins
        +string[] recent
    }
    class PrefsService {
        -string filePath
        -SafeFs fs
        -PrefsData data
        -Promise queue
        +load() Promise~void~
        +getData() PrefsData
        +get() Promise~PrefsData~
        +togglePin(id: string) Promise~PrefsData~
        +recordRecent(id: string) Promise~PrefsData~
    }
    class KbApiPrefs {
        <<preload 白名单子集>>
        +prefsGet() Promise
        +prefsTogglePin(id) Promise
        +prefsRecordRecent(id) Promise
    }
    class AppStateSlice {
        <<store.ts AppState 增量字段>>
        +string[] pinnedIds
        +string[] recentIds
        +number searchFocusTick
        +number editorSaveTick
        +boolean shortcutHelpOpen
        +boolean commandPaletteOpen
        +boolean quickSwitcherOpen
    }
    PrefsService o-- PrefsData : 内存快照
    KbApiPrefs ..> PrefsService : IPC 委托（main）
    AppStateSlice ..> KbApiPrefs : 经 api/kb 包装调用
```

关键接口补充说明：

- `ShortcutRegistry.register` 冲突语义：`byId`/`byCombo` 任一命中已有项即抛 `Error`（中文消息含冲突 id 与组合键），**注册表不做容错降级**——开发期失败是 PRD 裁定（OQ4）。
- `PrefsService` 构造：`constructor(kbRoot: string, opts?: { fs?: SafeFs })`；文件路径 `join(kbRoot, META_DIR, PREFS_FILE_NAME)`；`load()` 语义三分——缺失→空态、损坏/版本不符→隔离+空态、其他 IO 错误→抛错（不猜测内容，sync-store 同款分层）。
- `AppState` 增量字段全部沿用既有惯例：浮层布尔字段（`settingsOpen` 先例）、计数字段（`syncAutoStart` 先例）、数组切片经 `set()` 浅合并整体替换（`bulkSelectedIds` 先例，选择器返回值引用稳定）。
- IPC 载荷：`PrefsIdPayload { id: string }`（togglePin/recordRecent 共用）；响应统一 `IpcResult<PrefsData>` 信封；错误码沿用 `VALIDATION`（非法 id）/`INTERNAL`。

---

### 4. 程序调用流程

> 主干时序（快捷键派发 → 命令面板 → 打开笔记 → 最近记录落盘）见同目录 `sequence-diagram.mermaid`。以下按关键操作给出完整序列。

**流程一：全局快捷键派发（T02 接线，贯穿 T02～T05）**

```mermaid
sequenceDiagram
    autonumber
    participant U as 用户
    participant W as window keydown 接线（App.tsx）
    participant R as ShortcutRegistry（lib/shortcuts.ts）
    participant S as store（AppState）
    participant C as 命令组件（面板/切换器/帮助/对话框）

    U->>W: 按下组合键（如 Ctrl+K）
    W->>S: getSnapshot()（config/浮层/编辑态）
    W->>W: 构造上下文 enabled=shortcuts.enabled、overlayOpen=9 布尔任一、inInput=activeElement 判定
    W->>R: match(event, ctx)
    alt 总开关关 / 浮层开且非 Esc / 输入态裸键 / when 为假
        R-->>W: null（静默，不 preventDefault 不提示）
    else 命中命令
        R-->>W: ShortcutDef
        W->>W: e.preventDefault()
        W->>S: def.run()（set 字段 / 计数字段 +1 / 分层处理器）
        S-->>C: 订阅通知（useSyncExternalStore）触发渲染或 tick 监听
    end
```

**流程二：命令面板打开 → 检索 → 执行（T03；Enter 打开笔记衔接流程三）**

```mermaid
sequenceDiagram
    autonumber
    participant U as 用户
    participant R as ShortcutRegistry
    participant S as store
    participant P as CommandPalette 组件
    participant F as fuzzy（lib/fuzzy.ts）
    participant A as commands（动作目录）

    U->>R: Ctrl/Cmd+K
    R-->>S: palette.open → set({ commandPaletteOpen: true, quickSwitcherOpen: false })
    S-->>P: 挂载浮层，输入框自动聚焦
    U->>P: 输入「报销」
    P->>F: fuzzyRank(query, 笔记标题集, 50) 与 fuzzyRank(query, 动作 label+keywords, 50)
    F-->>P: 分数降序结果（跨组合计上限 50）
    P->>P: 按 动作→视图→笔记 分组渲染（空查询=置顶→最近→常用动作）
    U->>P: ↑↓ 移动 / Enter 或点击执行
    P->>S: 先 close（commandPaletteOpen: false）再执行选中项
    alt 选中动作
        P->>S: def.run()（如 note.create → createBlankNote；siyuan.push → gateSiyuan 判定）
    else 选中笔记
        P->>S: selectNote(id)（进入流程三）
    end
```

**流程三：打开笔记 → 最近记录 → 置顶切换（T05 数据链路；含零侵入边界）**

```mermaid
sequenceDiagram
    autonumber
    participant U as 用户
    participant V as ViewerEditor / ItemList / Sidebar
    participant S as store 动作
    participant K as api/kb（渲染层包装）
    participant P as preload 白名单
    participant H as ipc-handlers（main）
    participant PS as PrefsService（core）
    participant FS as 文件系统

    Note over U,FS: 打开笔记（记录最近，fire-and-forget）
    U->>V: 点击条目 / 面板或切换器 Enter
    V->>S: selectNote(id)
    S->>K: readNote(id)
    K->>P: note:read
    P->>H: 委托 NoteService.readWithMtime
    H-->>S: note + mtimeMs → set({ selectedId, selected, editing: false })
    S--)K: prefsRecordRecent(id)（不阻塞、失败静默）
    K->>P: prefs:recordRecent
    P->>H: 委托 ctx.services.prefs
    H->>PS: recordRecent(id)（promise 链串行）
    PS->>PS: UUID 校验 → MRU 去重前置 → 截断 20 → 剪枝已删除 id
    PS->>FS: SafeFs.atomicWrite(.kbmeta/prefs.json，tmp+rename)
    PS-->>S: PrefsData → set({ recentIds })
    S-->>V: 侧栏「最近」分区实时刷新（前 10）

    Note over U,FS: 置顶切换（笔记 .md 零字节变化）
    U->>V: 阅读区「★ 置顶」按钮
    V->>S: run(() => togglePin(id))
    S->>K: prefsTogglePin(id)
    K->>P: prefs:togglePin → H → PS：增删 pins → atomicWrite
    PS-->>S: PrefsData → set({ pinnedIds, recentIds })
    S-->>V: ItemList 置顶分组实时重排（仅普通列表模式，OQ7）
    Note over FS: notes/*.md 字节 hash 不变、siyuan-sync.json 不变、noteFingerprint 不变（验收断言）
```

**流程四：配置开关与 watcher 联动（T02/T05 收尾链路）**

1. 设置在「全局快捷键」开关切换 → `applyPatch({ shortcuts: { enabled } })` → `config:set` → normalize/merge（只动新段）→ 原子写 userData/config.json（旧配置缺段补默认）→ 渲染层 `config` 更新 → 接线处 `ctx.enabled` 即时生效（无需重启）。
2. 外部/应用内笔记增删 → watcher → `kb:changed` 推送 → `refreshNotes()` → 列表刷新 + 末尾并行 `prefsGet()`（静默）→ `pinnedIds/recentIds` 跟随剪枝与变化 → 置顶组/最近分区实时一致。

---

### 5. Anything UNCLEAR（含所做假设）

以下各条均已按「最贴近 PRD 裁定 + 最小实现」做出假设并落入上文设计；主理人若推翻任一条，改动面已在条目内注明。

1. **T01 文件数为 2，低于「每任务 ≥3 文件」粒度护栏**：PRD 迭代 1 交付边界即「global.css token 分区 + 全文替换 + 静态检查测试」，无第三文件可增；护栏意图是防「一文件一任务」伪分解，T01 为单一内聚改造不受其害。**假设**：以 PRD 边界优先，G1 自检显式登记此偏差。
2. **置顶 id 不随笔记删除剪枝**：PRD 仅对「最近」规定剪枝；pins 保留则笔记从回收站还原后置顶状态自动恢复（对用户更友好），代价是永久删除的笔记会在 prefs.json 留陈旧 id（文件极小，无实害）。**假设**：pins 不剪枝；若主理人要求对称剪枝，PrefsService 复用同一存在性谓词一行改定。
3. **「显示最近」动作语义**：PRD P1 仅列动作名未定义行为。**假设**：滚动定位到侧栏「最近」分区（scrollIntoView），不做新视图；置顶/取消置顶当前笔记动作为完整实现。
4. **Esc 关闭全部浮层是行为增量**：现状设置/收藏/资源/导出/打标/同步面板无 Esc 响应（已核实全组件无 Escape 监听）；PRD Esc 语义明写「关闭最上层浮层」，本设计补齐，对话框内未提交输入随 Esc 丢弃（与遮罩点击关闭同语义）。**假设**：该增量符合 PRD 意图；执行期锁定的导出/打标对话框 Esc 仍被动作锁定语义挡住（不破坏 0.7.0 裁定）。
5. **总开关关闭时 Esc/S/K/? 全静默（含编辑态 Esc 退出）**：PRD 验收明写「开关关闭后全部全局快捷键失效」，优先于「编辑态 Esc 始终可用」的直觉；兜底交互保留（「取消」按钮、搜索框内组件级 Esc）。**假设**：验收口径优先。
6. **mod 键宽容匹配**：Ctrl 或 Cmd 任一即命中（保留 SearchBar/MarkdownEditor 现状行为，跨平台不分叉）。**假设**：延续既有行为优先于平台严格语义。
7. **命令面板分组显示序 = 动作 → 视图 → 笔记**：PRD 只列分组名（笔记/动作/视图）未定序，线框图「动作」在前。**假设**：按线框图；组内按分数降序。
8. **快速切换器空查询显示全部笔记前 50 条**：PRD 未规定。**假设**：notes 本身 updatedAt 倒序即最近优先，直接截断展示。
9. **侧栏「最近」分区空时整分区隐藏**：PRD 未规定空态。**假设**：隐藏（避免空分区噪音）；有 ≥1 条即显示。
10. **中间字号 token 命名**（12.5px→`--font-size-caption-lg`、13.5px→`--font-size-body-lg`）：PRD 建议档位（xs/sm/md/lg/pill）容不下 9 个实际字号且等值红线禁止就近取整。**假设**：以角色名扩展档位，命名可在家族约定内微调、值与覆盖集合不可变。
11. **macOS 平台组合键与系统/菜单默认绑定冲突未实测**（开发环境 win32；Electron 默认菜单未绑定 Ctrl/Cmd+O/F/K/S，已核实代码未定制菜单）：`preventDefault` 可拦截页面级默认行为。**假设**：无冲突；列入 mac 手工验证项（若有冲突再评估菜单定制，超出本批范围）。
12. **bootstrap 完成前（config=null）快捷键按启用处理**、**recordRecent/refreshNotes 的 prefs 拉取失败一律静默**（仿 syncOverview 静默惯例，不落状态栏）。**假设**：与既有「失败不打扰主流程」惯例一致。

---

## Part B：任务分解

### 6. 依赖包清单

```
（无新增——package.json dependencies / devDependencies 零变化）

复用既有能力：
- node:fs / node:path / node:os：PrefsService 文件读写与路径（经 SafeFs 与常量）
- React 18 + useSyncExternalStore：store 与组件（既有，不引状态管理库）
- vitest 2.1.9：全量测试（node 环境默认收集 src/**/*.test.ts，已核实无配置 restricting）
- TypeScript（tsc --noEmit）：typecheck 门槛
- Electron 33 既有通道：ipcMain.handle / ipcRenderer.invoke / contextBridge（不新增 Electron API 面）

手写纯函数替代方案（零依赖原则）：
- 模糊匹配（fuzzy.ts）：前缀/子串/子序列打分，不引 fuse.js 类库
- 快捷键解析（shortcuts.ts）：组合键规范化与匹配，不引 hotkeys 类库
- 样式静态检查（tokens.test.ts）：fs + 正则源码断言（仿 ipc-contract.test.ts 惯例）
```

### 7. 任务列表（按依赖排序，共 5 个 = 5 个迭代 = 5 次提交）

| Task ID | 名称 | 迭代 | 文件数 | Dependencies | Priority |
|---------|------|:--:|:--:|--------------|----------|
| T01 | C13 设计 token 系统：分区 + 全文等值替换 + 静态检查 | 1 | 2 | 无 | P0 |
| T02 | C23 全局快捷键体系：注册表 + 命令表 + 接线 + 帮助面板 + 设置开关 + 既有监听迁移 | 2 | 13 | T01 | P0 |
| T03 | C22 命令面板：模糊匹配 + 动作目录 + 面板浮层 + Ctrl+K 接管/Ctrl+F 迁移 | 3 | 10 | T01、T02 | P0 |
| T04 | C24 快速切换器：复用模糊模块 + Ctrl+O + 互斥一致 | 4 | 5 | T02、T03 | P0 |
| T05 | C25 置顶与最近 + 集成：PrefsService + IPC + store 切片 + 三处 UI + 面板增量动作 | 5 | 17 | T01、T02、T03 | P0 |

> 文件数按 §2 清单归属迭代统计（修改文件跨迭代时按「最后一次触碰」计，故合计与 §2 总数有交叉，以清单为准）。T01 仅 2 文件系 PRD 迭代 1 交付边界使然（UNCLEAR-1），非伪分解。

**T01 · C13 设计 token 系统（迭代 1）**

- 修改：`src/renderer/styles/global.css`（顶部 token 分区 + 边界注释；按 1.4.3 清单全文等值替换；`.bulk-bar` 列宽收敛为 `--layout-*` 引用；动效 duration/ease token 预留；豁免值加注释）
- 新增：`src/renderer/styles/__tests__/tokens.test.ts`（1.11 表①～⑥断言）
- 完成判定：
  1. `npm run typecheck` 与 `npm test` 全量绿（563 基线 + tokens 新用例）；
  2. 静态检查测试通过：token 分区外零 hex/rgba 字面量、必备 token 全定义、圆角/字号/阴影声明全 var 化、标准间距刻度零裸值、列宽三处同源；
  3. 隔离手工（提交说明列明）：改动前后逐视图截图比对像素级零差异（顶栏/侧栏/列表/阅读/编辑/设置/同步面板/批量操作栏/回收站/各类对话框）；`prefers-reduced-motion` 行为不变；
  4. 选择器、属性、TS/TSX 零改动（diff 审查确认）。

**T02 · C23 全局快捷键体系（迭代 2）**

- 新增：`src/renderer/lib/shortcuts.ts`、`src/renderer/lib/shortcut-table.ts`、`src/renderer/lib/__tests__/shortcuts.test.ts`、`src/renderer/components/ShortcutHelpDialog.tsx`
- 修改：`src/renderer/App.tsx`（keydown 接线 + 帮助面板挂载）、`src/renderer/components/SearchBar.tsx`（删 Ctrl+K 监听 → `searchFocusTick`）、`src/renderer/components/MarkdownEditor.tsx`（删 window 监听 → `editorSaveTick`/Esc 分层）、`src/renderer/state/store.ts`（三字段）、`src/shared/types.ts`（ShortcutsConfig）、`src/shared/ipc.ts`（ConfigPatch.shortcuts）、`src/main/config-store.ts`（normalize/merge）、`src/main/index.ts`（defaultConfig）、`src/renderer/components/SettingsDialog.tsx`（开关）、`src/main/__tests__/config-store.test.ts`（增量用例）
- 完成判定：
  1. `npm run typecheck` 与 `npm test` 全量绿；shortcuts 单测覆盖 1.11 表全部用例（解析/冲突抛错/三档互斥/总开关/formatCombo/命令表无冲突）；
  2. config-store 用例：旧配置补默认 `{enabled:true}` 且既有字段原样、patch 只动新段、未知键保留回归；
  3. 隔离手工（提交说明列明）：`?` 打开帮助面板且清单完整（分类分组 + 平台键位文案）；开关关闭后全部全局快捷键静默失效、鼠标功能不受影响；Ctrl+S 保存（含 CONFLICT 确认流）、编辑态 Esc 退出、Ctrl+K 聚焦搜索框与基线行为一致；设置旧配置文件（无 shortcuts 段）升级后既有设置逐项不变；
  4. 浮层组件零新增本地 Esc 监听（共享约定走查）；SearchBar chip 文案此迭代仍为「Ctrl K」（T03 才改）。

**T03 · C22 命令面板（迭代 3）**

- 新增：`src/renderer/lib/fuzzy.ts`、`src/renderer/lib/__tests__/fuzzy.test.ts`、`src/renderer/lib/commands.ts`、`src/renderer/lib/siyuan-gate.ts`、`src/renderer/components/CommandPalette.tsx`
- 修改：`src/renderer/lib/shortcut-table.ts`（`search.focus` → `mod+f`、新增 `palette.open` 占 `mod+k`、帮助动作）、`src/renderer/state/store.ts`（`commandPaletteOpen`）、`src/renderer/components/SearchBar.tsx`（chip 改 `formatCombo('mod+f')`）、`src/renderer/App.tsx`（gateSiyuan 改 import + 面板挂载）、`src/renderer/styles/global.css`（面板/帮助样式 + `--layout-palette-width`，全 token）
- 完成判定：
  1. `npm run typecheck` 与 `npm test` 全量绿；fuzzy 单测覆盖打分次序/大小写/中文/空查询/上限/稳定序；shortcuts 测试增量断言（面板动作互斥、表无冲突）；
  2. OQ6 动作清单逐条实现且 `when` 谓词正确（编辑/删除需选中；标签过滤动态全量）；
  3. 隔离手工（提交说明列明）：Ctrl+K 开面板、↑↓/Enter/Esc 全键盘流转、50 条上限、空态文案；清单逐条执行有效；思源两动作未过连接测试时给出与顶栏逐字一致的门槛提示并打开设置；Ctrl+F 聚焦搜索框且 chip 显示「Ctrl F/⌘ F」；`?` 帮助面板文案已同步新口径；
  4. 空查询默认内容在置顶/最近落地前（T05 前）自动跳过空节（走查确认不报错）。

**T04 · C24 快速切换器（迭代 4）**

- 新增：`src/renderer/components/QuickSwitcher.tsx`
- 修改：`src/renderer/lib/shortcut-table.ts`（`switcher.open` 占 `mod+o`）、`src/renderer/state/store.ts`（`quickSwitcherOpen`）、`src/renderer/App.tsx`（挂载）、`src/renderer/styles/global.css`（切换器微调样式）
- 完成判定：
  1. `npm run typecheck` 与 `npm test` 全量绿（无新算法——复用 T03 已测 fuzzy 模块；shortcuts 测试增量断言切换器动作）；
  2. 隔离手工（提交说明列明）：Ctrl+O 直达笔记并进入阅读区；与 Ctrl+K 交替使用不叠加浮层（互斥双向）；同名笔记经徽标/时间可区分；空查询显示前 50 条；
  3. 浮层零本地 Esc 监听约定保持（走查）。

**T05 · C25 置顶与最近 + 集成（迭代 5）**

- 新增：`src/core/prefs-service.ts`、`src/core/__tests__/prefs-service.test.ts`
- 修改：`src/core/__tests__/fixtures.ts`（TestEnv 装配 prefs）、`src/shared/constants.ts`（PREFS_FILE_NAME/PREFS_VERSION/RECENT_MAX）、`src/shared/types.ts`（PrefsData/PrefsIdPayload）、`src/shared/ipc.ts`（3 频道 + KbApi）、`src/shared/__tests__/ipc-contract.test.ts`（显式断言）、`src/preload/index.ts`（3 方法）、`src/main/ipc-handlers.ts`（bundle.prefs + 3 频道注册）、`src/renderer/api/kb.ts`（3 包装）、`src/renderer/state/store.ts`（pinnedIds/recentIds + selectNote 记录 + refreshNotes 联动 + togglePin）、`src/renderer/App.tsx`（bootstrap 拉 prefs）、`src/renderer/components/ItemList.tsx`（置顶分组）、`src/renderer/components/Sidebar.tsx`（最近分区）、`src/renderer/components/ViewerEditor.tsx`（置顶按钮）、`src/renderer/lib/commands.ts`（增量动作）、`src/renderer/styles/global.css`（置顶组/最近/星标样式）
- 完成判定：
  1. `npm run typecheck` 与 `npm test` 全量绿；PrefsService 单测覆盖 1.11 表全部用例（往返/原子写/容量/去重/剪枝读写两侧/损坏隔离降级/串行化/零侵入三断言）；ipc-contract 显式断言通过；
  2. **零侵入验收**：切换置顶/记录最近前后，笔记 `.md` 字节 hash 不变、`.kbmeta/siyuan-sync.json` 不变、`noteFingerprint` 输出不变（单测钉死 + 隔离手工复核）；
  3. 隔离手工（提交说明列明）：置顶 → 列表顶部置顶组恒显（组内 updatedAt 倒序）→ 重启持久；打开笔记 → 最近分区出现（前 10）→ 重启持久；回收站/已删除笔记不入最近；置顶分组在过滤/搜索/回收站视图下按 OQ7 隐藏、恢复普通列表即回；批量管理在含置顶组列表中「选中 ∩ 可见」口径不变；临时知识库下置顶操作不触发思源推送预检差异；
  4. 命令面板增量动作（置顶/取消置顶、显示最近）可用且 label 随状态切换；
  5. 回归：思源同步/MCP/批量/存储体检相关既有测试不改且通过；`.kbmeta/prefs.json` 损坏时应用正常启动（静默空态）。

### 8. 共享知识（跨文件约定）

```
分层与依赖方向
- src/renderer/lib/ 纯逻辑模块（shortcuts/fuzzy/commands/siyuan-gate/shortcut-table）：
  shortcuts.ts 与 fuzzy.ts 零 DOM、零 store、零 electron 依赖（node 可单测）；
  shortcut-table/commands/siyuan-gate 允许 import store（动作绑定层），但不得 import 组件
- src/core/prefs-service.ts 不得 import electron（ipc-contract 显式断言钉死，bulk 先例同款）；
  SafeFs/常量经构造注入或 shared 引用；.kbmeta/prefs.json 写权限归 PrefsService 独占
- Electron 能力（dialog/shell/ipcMain/webContents.send）只出现在 main 层；preload 只做白名单转发

快捷键
- 组合键 spec 语法：'mod+k' | 'esc' | '?'（首期单键；多键空格分隔为未来扩展位，本期无 remap UI）
- mod 宽容匹配（Ctrl 或 Cmd 任一）；符号键忽略修饰位；Escape 规范化为 'esc'
- 互斥判定序固定：总开关 → 查表 → 浮层只放行 Esc → 输入态拦裸键（Esc 与修饰键组合豁免）→ when 谓词
- 冲突 = 注册抛错（开发期失败），禁止运行期静默去重
- 浮层组件禁止添加自己的 window 级 Esc 监听；Esc 关闭只走注册表分层处理器这一个入口
- Esc 分层序固定：commandPalette → quickSwitcher → help → settings → syncPanel → linkCollector
  → videoSaver → exportDialog（closeExportDialog 锁定语义）→ tagDialog（closeTagDialog 锁定语义）
  → editing → 搜索态
- 跨组件触达用 store 计数字段惯例（searchFocusTick/editorSaveTick，先例 syncAutoStart）

命令面板与切换器
- 打开动作显式互斥（开一个必关另一个）；Enter 执行序 = 先关浮层再 run
- 结果上限 50 条跨组合计；分组显示序 动作 → 视图 → 笔记；组内分数降序、同分稳定保持输入序
- fuzzy 打分层级恒序：全等 > 前缀 > 子串 > 子序列（层级差 ≫ 位置/长度罚分）；码点级操作
- 思源推拉动作常驻清单、点击时 gate（siyuan-gate.ts 单一来源，文案与顶栏逐字一致）

置顶与最近
- 存储唯一落点 .kbmeta/prefs.json（version=1；pins[]；recent[] 上限 RECENT_MAX=20）；
  笔记 .md / front-matter / 思源属性 / MCP 零接触
- recent 读与写都按 notes/<id>.md 存在性剪枝；pins 不剪枝（还原可恢复置顶）
- 记录时机 = selectNote 成功路径唯一入口（fire-and-forget，失败静默）；
  实时联动 = refreshNotes 末尾顺带 prefsGet（watcher/删除/批量终态全走此路径）
- 置顶分组仅普通列表模式显示（无类型/标签过滤、非搜索、非回收站）；
  可见 id 口径 computeVisibleIds 零改动（置顶组 id ⊂ 普通模式可见集）
- 侧栏最近分区展示前 10、空则隐藏；渲染时按现有 notes 二次过滤陈旧 id（双保险）

配置与 IPC
- config 只新增段（shortcuts），旧配置缺失补默认、不改已有字段（siyuan 段先例）；
  writeConfig 未知键保留惯例天然覆盖新段
- 新频道命名 <域>:<动作> 匹配 ^[a-z]+:[a-zA-Z]+$；三处同步注册（shared/ipc.ts + preload + ipc-handlers）
- 响应统一 IpcResult 信封；错误消息简体中文；id 校验失败走 VALIDATION
- 渲染层 prefs 拉取失败一律静默（syncOverview 先例），不阻塞主流程、不落状态栏

样式
- T01 之后新组件样式一律消费 token（颜色/圆角/阴影/字号/间距/布局/动效），禁止新增字面量
  （tokens.test.ts 的零字面量断言对后续批次持续生效）
- 同值不同角色必须拆 token（徽标色 vs 警示色），保证深色模式可分治；
  换肤只允许 [data-theme] 整组覆盖，不改选择器与组件
- 新类最小集原则：复用既有 btn/badge/modal-mask/list-item/type-item/tag-chip 家族
- prefers-reduced-motion 全局规则保留，新浮层动效须经该规则天然降级

现有约定（保持不变）
- front-matter 键集固定 9 键、时间戳 ISO 8601 UTC、媒体引用 POSIX 相对路径
- watcher（300ms 防抖）实时刷新机制零改动；原子写一律 tmp+rename
- 界面文案全部简体中文；零新增依赖；迭代期不动 package.json 版本号与 CHANGELOG

验证与隔离（硬约定，沿用 0.6.0/0.7.0）
- 界面手工验证必须隔离：npm run build 后 npx electron . --user-data-dir=<系统临时目录新目录>；
  禁止用真实用户配置启动；禁读真实应用数据目录与真实思源；验证后清理自建临时目录
- core 测试一律 createTestEnv 临时知识库 + 测后 cleanup；渲染层纯逻辑测试放 lib/__tests__（node 环境）
- 每迭代提交前：typecheck + 全量 vitest 绿 + 中文 conventional 提交信息 + 隔离手工项写入提交说明
```

### 9. 任务依赖图

```mermaid
graph LR
    T01["T01 token 地基（迭代1）"] --> T02["T02 快捷键体系（迭代2）"]
    T01 --> T03["T03 命令面板（迭代3）"]
    T02 --> T03
    T02 --> T04["T04 快速切换器（迭代4）"]
    T03 --> T04
    T01 --> T05["T05 置顶与最近+集成（迭代5）"]
    T02 --> T05
    T03 --> T05
```

依赖说明：T01 是纯 CSS 改造，T02 逻辑上不依赖它，但 T02 起新组件样式（帮助面板）须消费 token，故排其后（亦为 PRD 施工顺序）；T03 依赖 T02 的注册表与命令表；T04 依赖 T03 的 fuzzy 模块与面板互斥先例；T05 依赖 T02（注册表无直接增量，但面板增量动作依赖 T03 目录）与 T03（动作目录增量）。提交顺序即迭代顺序（每迭代一提交），依赖边表达的是「后迭代复用前迭代产物」的真实耦合。最长耦合链 T01→T02→T03→T04/T05（T04 与 T05 无相互依赖）；不存在一文件一任务的伪分解（T01 的 2 文件例外见 UNCLEAR-1）；每任务文件数 2/13/10/5/17，除 T01 外均 ≥3。

---

## 附：P0 需求覆盖矩阵

| 需求 | 设计落点 | 任务 | 备注 |
|------|----------|------|------|
| C13 token 语义层 + 全量收编 + 列宽单一来源 | 1.4（分区/清单/口径）、1.11 tokens 测试 | T01 | 机械等值替换、视觉零回归、bulk-bar 收敛 |
| C23 注册表 + 冲突报错 + 互斥 + 迁移既有键 | 1.5.1～1.5.5 | T02 | 纯逻辑可单测；Ctrl+K 语义此迭代不变 |
| C23 ? 帮助面板 + 设置开关（默认开、补默认） | 1.5.6、1.5.7 | T02 | 只新增段；开关关全静默 |
| C22 面板浮层 + 模糊匹配 + 首期动作清单 | 1.6.1～1.6.4 | T03 | OQ6 全集；思源动作带 gate；上限 50 |
| C22 Ctrl+K 接管 + Ctrl+F 迁移 + chip/文案同步 | 1.6.4 | T03 | SearchBar 旧监听 T02 已删、T03 切语义 |
| C24 切换器复用匹配模块 + Ctrl+O + 互斥 | 1.7 | T04 | 徽标/时间 P1 一并落地 |
| C25 prefs.json（版本化/原子写/容量/剪枝/降级） | 1.8.1 | T05 | 笔记零侵入；损坏静默降级 |
| C25 IPC 3 频道 + preload 白名单 + store 切片 | 1.8.2、1.8.3 | T05 | 三处注册惯例 + 契约测试钉死 |
| C25 置顶按钮 + 置顶分组（OQ7）+ 最近分区（前 10） | 1.8.4 | T05 | computeVisibleIds 口径零改动 |
| C25 面板增量动作（置顶/显示最近） | 1.6.2、UNCLEAR-3 | T05 | P1 最小实现 |
| 零侵入验收（.md hash / 同步记录 / 指纹不变） | 1.9、1.11 | T05 | 单测钉死 + 隔离手工复核 |
| 每迭代 typecheck + 全量测试绿 + 一提交 | §7 各完成判定、第 8 节 | T01～T05 | 563 基线不回归 |