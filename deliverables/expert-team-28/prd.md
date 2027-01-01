# expert-team-28 PRD — P0 两迭代验证轮（iter-1 v0.40.0 可达性地基 + iter-2 v0.41.0 窄窗响应式）

> 日期：2027-01-01 ｜ 角色：S1 产品经理（许清楚线）｜ 基线：v0.39.1（测试 2481 绿，装机版）
> 前置裁定：DECISION-LOG.md（2027-01-01 Phase 0，用户明示「先只做 P0 两迭代验证后再扩」）
> 证据源：expert-team-26/improvement-list.md（CR-10/11/17/28 原文）、expert-team-27/FINAL-REPORT.md §4、
> App.tsx / ConfirmDialog.tsx / ErrorBoundary.tsx / global.css 只读实测（行号以本轮实读为准）
> 纪律：只读盘点 + 写文档；不改任何 src/ 源码；不做 git 提交/推送；仅打包不装机。

## 0. 事实基线（只读实测，施工轮以此为锚）

| 面 | 实测事实 | 位置 |
|---|---|---|
| 版本/测试基线 | v0.39.1；2481 例全绿（et27 §7 附记：2479→2481，viewer-hook-order-guard +2） | package.json:3；FINAL-REPORT §7 |
| 模态语义现状 | 全 renderer 仅 ConfirmDialog 有 `role="dialog"` + `aria-modal="true"`；其余 24 壳零命中 | ConfirmDialog.tsx:18-19；全仓 grep |
| 初始焦点现状 | ConfirmDialog 取消钮 `autoFocus`；无焦点陷阱、无关闭回焦；先例仅 OverflowMenu/SelectionAi 部分焦点处理，ReviewView 有 restoreFocusRef 先例 | ConfirmDialog.tsx:28；SelectionAi.tsx:136；ReviewView.tsx:161 |
| 错误单槽现状 | `run()` 异常统一落 `statusMessage` 单槽；`messageOf()` 非 KbError 直出 `err.message`；StatusBar 5s 自清 | store.ts:514-530；StatusBar.tsx:33-38 |
| ErrorBoundary 现状 | 已有兜底 UI（role="alert"）+ reportError 上报；恢复路径仅 `window.location.reload()`，无局部重试/状态复位 | ErrorBoundary.tsx:37-57 |
| overlayOpen 计数 | 实测 **25 项**（18 个 store 标志 + 7 个 lib 信号源），App.tsx 中 `overlayOpen` 出现 35 行 | App.tsx:313-359 |
| 顶栏窄窗 | JS `TOPBAR_NARROW_WIDTH = 960`，`window.innerWidth <= 960` resize 监听；零新 CSS 断点 | App.tsx:108、467-472 |
| CSS 断点现状 | 全文件唯一 `@media` 是 `prefers-reduced-motion: reduce`（469-474）；宽度断点零 | global.css:469 |
| 布局固定宽 | `--layout-sidebar-width: 200px`、`--layout-list-width: 340px` | global.css:222-223 |
| BulkActionBar | `.bulk-bar` `position:absolute; left:200px token; bottom:10px; width:340px token`，锚点 `.main` relative | global.css:2140-2154 |
| 分屏 | `.viewer-panes` + `data-split-ratio` 只读等分（50/50），divider 常驻；拖拽把手未建 | App.tsx:549-560 |
| 最小窗口 | 主窗 `minWidth: 960, minHeight: 600` | src/main/index.ts:293-294 |
| badge 对比度 | light `--badge-video-fg #b45309 / --badge-video-bg #fdf0d5` 实测 4.45；`--badge-lock #e7ebf0`（fg 走 --text-dim）实测 4.15；dark 档已达标 | global.css:69-75、318-323、5684 |
| token 分区 | 唯一允许字面量视觉参数的区域为 :11-364（:root + [data-theme="dark"] 覆盖）；`--duration-slow` 不增（fast/base 双档） | global.css:11-364、231-238 |
| 计数漂移 | CR-11 原文称「23 个浮层」；本任务简报称「22 壳层」；实测 25。22/23 均为历史时点口径（22 = U03 溢出菜单入列时点，23 = et26 审计时点），非 DECISION-LOG 钉值 | App.tsx:313-359 注释链 |

> 结论：计数以实测 25 为准，22/23 记为过期口径，S2 设计与 QA 须以 grep 复核为准，不得沿用旧数。
> 本 PRD 不因此改动 CR 范围；若施工轮复核出第 26 项，属计数钉同步义务（DECISION-LOG Phase 0），非范围变更。

## 1. 范围与非范围

### 1.1 P0 两迭代清单（本轮唯一施工范围）

| 迭代 | 版本 | CR | 内容一句话 | 成本（et26 口径） |
|---|---|---|---|---|
| iter-1 | v0.40.0 | CR-11 | 模态焦点管理：25 壳统一 dialog 语义 + 焦点陷阱/初始焦点/关闭回焦 | M |
| iter-1 | v0.40.0 | CR-10 | 错误披露与重试：统一错误面 + ErrorBoundary 可恢复 + 局部错误清单 | M |
| iter-1 | v0.40.0 | CR-28 | badge-video/badge-lock 对比度复验裁定（实测 <4.5:1 则修 token） | S |
| iter-2 | v0.41.0 | CR-17 | 窄窗响应式：断点 + 列表列折叠 + BulkActionBar 改流 + 顶栏阈值对齐 + 分屏窄窗 + 960×600 钳制 | M-L |

两迭代串行：iter-1 闭合（QA 六路门禁）后才启动 iter-2；每迭代 S1 PRD → S2 设计 → 实现 → QA → 发布
（bump + CHANGELOG + 打包）。验证通过（两迭代均 IS_PASS）后才讨论扩围，P1/P2 不得提前施工。

### 1.2 P1 冻结项（逐条登记，验证通过前一律不动）

| CR | 项 | 冻结理由 |
|---|---|---|
| CR-12 | 智能文件夹删除确认 | P1 批次二；依赖 CR-08 模态体系已建，但本轮不扩 |
| CR-13 | 搜索加载指示 | P1；加载态族整体留 P1 |
| CR-14 | autosave 草稿保险 | P1；保存语义高风险面，单独立项 |
| CR-15 | 功能发现引导 + 应用内版本号入口 | P1 余量（关于面已承接版本号，引导部分冻结） |
| CR-16 | ffmpeg 国内镜像源 | P1；与可达性/窄窗无关 |
| CR-18 | 同步文件夹风险警示 + BYO 同步指南 | P1；叙事面 |
| CR-19 | 导出口径叙事 | P1；叙事面 |
| CR-20 | 剪藏合规文案 | P1；D3 已预置官网，应用内文案冻结 |
| — | 壳层收敛（overlay 壳层基类化之外的合并/删减） | DECISION-LOG Phase 0 列 P1；iter-1 只做焦点语义统一，不合并壳层 |
| — | 分屏拖拽（CR-30） | DECISION-LOG Phase 0 列 P1；iter-2 只做窄窗下的只读等分退化，不建拖拽 |
| — | 密度全局化、尺寸 token 补完 | 仅在支撑断点实现时按需最小化触碰，不作独立目标 |

### 1.3 P2 冻结项（逐条登记）

| CR | 项 | 备注 |
|---|---|---|
| CR-21 | CSP 收紧 | 批次三 |
| CR-22 | sandbox 显式 + 收集窗 handler | 批次三 |
| CR-23 | 平台键位文案统一 | 批次三 |
| CR-24 | QuickSwitcher 空态补接 | 批次三 |
| CR-25 | 加载态骨架/spinner | 批次三（与 CR-13 同族，整体冻结） |
| CR-26 | package.json 元数据补全 | 批次三 |
| CR-27 | release/ 历史产物清理 | 批次三；破坏性动作需用户确认 |
| CR-29 | 图谱键盘遍历 | 批次三；canvas 无障碍硬课题 |
| CR-31 | 大库性能台账闭项 | 批次三；先测基线 |
| CR-32 | i18n 口径声明 | 批次三 |
| CR-33 | portable 版说明面 | 批次三 |
| CR-34 | 列表手动排序拖拽 | 批次三；观望位 |

已闭项不在冻结表：CR-07（it1 已建 ErrorBoundary，本轮仅做可恢复升级）、CR-08（it1 已模态化）、
CR-09（it1 已键盘可达）、CR-01/04/05/03/06（it2/it3 已闭）。CR-02 签名按 D1 暂缓，台账在册，不在本轮。

## 2. iter-1 需求 — v0.40.0 可达性地基

### 2.1 CR-11 模态焦点管理

**问题**（et26 CR-11 原文）：23 个浮层零 `role="dialog"`/`aria-modal`（实测：24 壳零，唯 ConfirmDialog
已有语义）；打开不捕获焦点、Tab 穿透到遮罩后、关闭不还原焦点。**目标**：25 壳统一四件套——
`role="dialog"` + `aria-modal="true"` + 初始焦点 + 焦点陷阱 + 关闭回焦；零新增 npm 依赖，
复用 ConfirmDialog 既有语义先例与 ReviewView restoreFocusRef 先例，不引第三方焦点库。

**25 壳盘点表**（实测 App.tsx:313-359 overlayOpen 名单 + 挂载区 569-627；`语义` 列 = 现状是否已有
dialog 语义；`焦点` 列 = 现状初始焦点/回焦情况；施工轮须逐行复核并回填实测值）

| # | 壳层 | 组件 | 触发标志 | 语义现状 | 焦点现状 | iter-1 要求 |
|---|---|---|---|---|---|---|
| 1 | 重命名确认 | RenameConfirmDialog | renameConfirm | 无 | 无 | 四件套 |
| 2 | 命令面板 | CommandPalette | commandPaletteOpen | 无 | 输入框 focus() | 补语义+陷阱+回焦 |
| 3 | 快速切换 | QuickSwitcher | quickSwitcherOpen | 无 | 输入框 focus() | 补语义+陷阱+回焦 |
| 4 | 快捷键帮助 | ShortcutHelpDialog | shortcutHelpOpen | 无 | 无 | 四件套 |
| 5 | 设置 | SettingsDialog | settingsOpen | 无 | 无 | 四件套（任务锁期间不关） |
| 6 | 思源同步面板 | SiyuanSyncPanel | syncPanelOpen | 无 | 无 | 四件套 |
| 7 | 链接收集 | LinkCollector | linkCollectorOpen | 无 | 无 | 四件套 |
| 8 | 视频保存 | VideoSaver | videoSaverOpen | 无 | 无 | 四件套 |
| 9 | 导出 | ExportDialog | exportDialogOpen | 无 | 无 | 四件套 |
| 10 | 标签批量 | TagBatchDialog | tagDialogMode | 无 | 无 | 四件套 |
| 11 | 模板 | TemplateDialog | templateDialogOpen | 无 | 无 | 四件套 |
| 12 | 高级过滤 | （ItemList 内） | advancedFilterOpen | 无 | 无 | 四件套（挂载面施工轮复核） |
| 13 | 备份 | BackupDialog | backupDialogOpen | 无 | 无 | 四件套 |
| 14 | 导入 | ImportDialog | importDialogOpen | 无 | 无 | 四件套 |
| 15 | 图片放大 | ImageLightbox | lightboxSrc | 无 | 无 | 四件套 |
| 16 | 未保存更改 | UnsavedChangesDialog | unsavedChangesOpen | 无 | 无 | 四件套（任务锁） |
| 17 | 标签管理 | TagManageDialog | tagManageOpen | 无 | 无 | 四件套（任务锁） |
| 18 | 合并确认 | MergeConfirmDialog | mergeConfirm | 无 | 无 | 四件套（任务锁） |
| 19 | 替换选区确认 | AiReplaceConfirmDialog | isAiReplaceConfirmOpen() | 无 | 无 | 四件套（任务锁） |
| 20 | 网页剪藏 | ClipDialog | isClipDialogOpen() | 无 | 无 | 四件套（任务锁） |
| 21 | 笔记密钥 | NoteKeyDialog | isNoteKeyDialogOpen() | 无 | 无 | 四件套（任务锁） |
| 22 | 溢出菜单 | OverflowMenu | isOverflowMenuOpen() | 无 | 部分先例 | 补语义+陷阱+回焦 |
| 23 | 回顾面板 | RecallDialog | isRecallDialogOpen() | 无 | 无 | 四件套 |
| 24 | 通用确认 | ConfirmDialog | isConfirmDialogOpen() | **已有** | autoFocus 取消钮 | 补陷阱+回焦（语义零改） |
| 25 | 关于 | AboutDialog | isAboutDialogOpen() | 无 | 无 | 四件套 |

非模态排除（不入四件套，施工轮不得误纳）：QuickCaptureOverlay（captureOverlayOpen，非模态先例）、
inNoteFind 文内查找、SelectionAi 选区浮层、SlashMenu、RelatedPanel、ViewerFindBar——它们不入
overlayOpen 名单；如 S2 评估其键盘逃逸问题，单列 OQ，不扩 iter-1 范围。

**统一规则**：
- R-11.1 语义：每个模态根元素 `role="dialog"` + `aria-modal="true"` + `aria-label`（取标题文案单点）；
  ConfirmDialog 既有写法为模板，零改其语义属性。
- R-11.2 初始焦点：打开后焦点落首个可聚焦控件（优先输入框/主操作钮）；ConfirmDialog 保持取消钮
  autoFocus（既有安全默认，零改）；禁止落遮罩或 body。
- R-11.3 焦点陷阱：Tab/Shift+Tab 在模态内循环；焦点逃逸到遮罩后元素时拉回模态首/末可聚焦控件。
- R-11.4 关闭回焦：关闭后焦点还原到打开前的触发元素（打开时记录 `document.activeElement`，关闭时
  `focus()` 回写；触发元素已卸载时回落到最近可聚焦祖先或 body，零抛错）。
- R-11.5 任务锁：任务锁壳（#5/#16/#17/#18/#19/#20/#21）执行中 Esc/遮罩点击不关（既有纪律零改），
  焦点陷阱仍生效；锁释放后恢复 Esc 关闭。
- R-11.6 Esc 层序：`closeTopLayer` 既有层序零改，只补焦点回焦，不重排层序。
- R-11.7 实现形态：S2 定夺「共享 hook / 壳层基类」二选一；零新增依赖；不得改 overlayOpen 名单
  结构与四处同步纪律（挂载条件/挂载区/keydown 消费/Esc 层序）。

### 2.2 CR-10 错误披露与重试

**问题**（et26 CR-10 原文）：所有异常落 `statusMessage` 单槽，StatusBar 5s 即焚，新消息覆盖旧消息；
原始 `err.message` 直通（Node fs/IPC 英文栈进状态栏）。**目标**：统一错误面 + 持久级错误可重试 +
用户面零原始英文栈。

- R-10.1 统一错误面：`run()` 失败不再只写单槽——持久级错误（备份/保存/同步/导入等用户可行动的
  失败）落错误堆叠面（可堆叠、可逐条关闭）；瞬时 info 仍走 StatusBar 5s 自清（既有机制零改）。
  堆叠面形态（toast 族）由 S2 定，零新增依赖自建。
- R-10.2 错误映射：扩展 `mapVideoError` 先例——建立错误映射表（已知错误码/异常类 → 中文可行动文案）；
  未命中兜底「未知错误 + 详情可展开」（原始 message 只进可展开详情，不直出主文案）；`messageOf()`
  非 KbError 直出路径须收敛到映射表。
- R-10.3 重试入口：持久级错误带「重试」按钮（复用 ReviewView 重试先例形态）；重试成功后错误条目
  移除并落 info；重试失败保留条目并更新文案，不得静默吞掉。
- R-10.4 ErrorBoundary 可恢复：保留既有兜底 UI（role="alert" + 数据安全感文案 + reportError 上报）；
  新增「重试渲染」按钮——复位 `error` 状态尝试重新渲染子树（不 reload）；「重新加载界面」
  （window.location.reload）保留为次级按钮。重试仍抛错时回到兜底 UI，不得死循环自动重试。
- R-10.5 局部错误清单（施工轮须逐条核实并回填，PRD 只登记已知面）：
  | 位置 | 现状 | iter-1 要求 |
  |---|---|---|
  | store.ts `run()` / `messageOf()` | 单槽 + 直出 | 接 R-10.1/R-10.2 |
  | StatusBar.tsx:33-38 | 5s 自清 | 瞬时 info 零改；持久错误不经此面 |
  | MarkdownEditor.tsx:192 | 原始错误面 | 接错误映射 + 局部错误条 |
  | SettingsDialog.tsx:448 | 原始错误面 | 接错误映射 + 局部错误条 |
  | store.ts:985/995 等直出点 | `err.message` 直通 | 收敛到映射表 |
  | ReviewView | 已有重试先例 | 作重试形态模板，零改其行为 |
  | mapVideoError（video-fetcher.ts） | 8 分支中文映射 | 作映射表模板，零改其行为 |

### 2.3 CR-28 badge-video / badge-lock 对比度复验裁定

**问题**（et26 CR-28 原文）：badge-video light 4.45 / badge-lock light 4.15 临界豁免待复核；
否决则总档降回 Bronze。dark 档两枚已达标（global.css:318-323）。

- R-28.1 复验方法：按 WCAG 2.x 相对亮度公式用零依赖脚本实测 light/dark 双主题两枚徽标
  （fg/bg 逐对，含 badge-lock 的 --text-dim fg × --badge-lock bg）；实测值落 DECISION-LOG，
  不得只引历史登记值（4.45/4.15）直接裁定。
- R-28.2 裁定规则（实测 <4.5:1 则修 token）：
  - badge-video light <4.5 → 只调 light 侧 token（`--badge-video-fg` 加深或 `--badge-video-bg`
    浅化，二选一，保同色相），dark 零触；修后复测 ≥4.5:1 才算闭项。
  - badge-lock light <4.5 → 只调 light 侧 `--badge-lock`（fg 走既有 --text-dim 零改），
    修后复测 ≥4.5:1；不得为凑数改 --text-dim（影响面过大）。
  - 任一枚修后仍 <4.5 → 不得豁免入库，转 OQ-4 用户裁定。
- R-28.3 豁免否决则总档降 Bronze 的登记口径：若用户复验否决豁免且 token 未达 4.5:1，
  无障碍总档由 Silver 口径降为 Bronze，并在 DECISION-LOG 登记「CR-28 未闭 + 总档 Bronze」；
  iter-1 发布说明须披露该降档，不得以「豁免通过」措辞掩盖。反之两枚均 ≥4.5:1 时，
  CR-28 闭项、豁免撤销、总档口径维持 Silver 并登记复测证据。
- R-28.4 守卫：token 值改动须同步 COLOR_TOKENS 名单钉（global.css:73-75 注释先例）与 tokens.test；
  dark 覆盖分区零触发时须显式登记豁免理由。

## 3. iter-2 需求 — v0.41.0 窄窗响应式（CR-17）

**问题**（et26 CR-17 原文）：sidebar 200px + list 340px 固定，窗口再窄阅读区被挤没；全 CSS 零
宽度断点（仅顶栏 960 JS 阈值 + 分段横滚两处局部）。**目标**：≥960 窗口下各档可用不塌缩，
功能全可达；零新增依赖；global.css append-only（新断点块只追加在文件尾部既有分区之后，
不回改既有选择器——如需改既有规则，须在 PRD 变更单中逐条登记并经 S2 裁定）。

### 3.1 断点候选依据（1280 / 1100 / 960 / 820）

三栏固定占用：sidebar 200 + list 340 = 540px；阅读区 `--layout-reader-width: 840px`（居中栏，
可收缩至 compact 680px）。候选推导：

| 候选 | 依据 | 结论 |
|---|---|---|
| 1280 | 200+340+840=1380 > 1280：全宽档在 1280 已不足以放满阅读居中栏 | 设为「紧凑档」起点：>1280 全宽；≤1280 阅读栏改 compact 680 居中 |
| 1100 | 200+340+680=1220 > 1100：list 340 在此档挤压阅读区 | 设为「列表收窄档」起点：≤1100 list 宽降至 280（token 追加档位，零改 340 默认值） |
| 960 | 既有顶栏 JS 阈值 + 主窗 minWidth 960：本轮响应式下限 | 设为「侧栏抽屉档」起点：≤960 sidebar 改抽屉/可折叠，list 维持 280，顶栏 JS 阈值与 CSS 断点对齐（见 3.4） |
| 820 | 低于 minWidth 960：当前钳制下不可达 | **候选否决（默认）**：除非 OQ-3 裁定降低 minWidth，否则不设 820 断点、不写死代码 |

断点一律用 `max-width` 语义，阈值取候选值本身（与 JS `<=960` 的 ≤ 语义对齐，见 3.4）。

### 3.2 列表列折叠策略

- ≤1280：list 维持 340，阅读栏 compact 680 居中；list 行内次级信息（meta 行）收敛为单行省略。
- ≤1100：list 宽 280（新档位 token，追加）；列表头批量控件收起为溢出入口（功能全可达，
  不得删控件）；搜索/过滤入口恒常驻。
- ≤960：sidebar 改抽屉（默认收起，顶栏入口唤出，遮罩外点击/Esc 关闭）；list 宽 280；
  阅读区 flex:1 占满剩余；抽屉打开时不遮挡 BulkActionBar（见 3.3）。
- 折叠态功能全可达为硬验收：所有侧栏入口（导航/智能文件夹/最近）在抽屉内可达，
  列表列全部控件（排序/过滤/批量）在收窄档可达，不得以隐藏代替收起。

### 3.3 BulkActionBar 绝对定位改流

现状 `.bulk-bar` 绝对定位 `left: var(--layout-sidebar-width)` + `width: var(--layout-list-width)`，
锚定 `.main` relative——sidebar 抽屉化后 left 偏移失效，list 收窄后 width 错位。
要求：窄窗档（≤1100）改为列表列内的流式定位（`position: static` 或列内 flex 占位），
跟随 list 实际宽度；>1100 保持既有绝对定位零回归；批量栏出现/消失不得引起列表滚动条跳动
（预留占位或 absolute→static 切换时列表区高度补偿由 S2 定）。

### 3.4 顶栏 JS 960 阈值与 CSS 断点关系

- JS `TOPBAR_NARROW_WIDTH = 960`（`<=` 语义）与 CSS `@media (max-width: 960px)`（含 960）语义一致，
  不得一侧改 `<` 一侧改 `<=` 造成 960 像素错位。
- 双源同步守卫：tokens.test / 合同守卫须钉死「JS 阈值常量值 == CSS 960 断点值」，
  任一侧改动未同步另一侧时测试失败。
- 顶栏收起次级 4 钮 + 一次性轻提示（TOPBAR_NARROW_HINT）既有行为零改；iter-2 只对齐
  阈值语义与断点，不新增顶栏收起项。

### 3.5 分屏窄窗行为

- 分屏只读等分（50/50）保持；≤1100 时双 pane 各半宽不足阅读时，paneB 退化为 PaneBPicker
  选择器（既有 v0.36.0 退化面先例），单 pane 全宽；≤960 时分屏自动退化为单 pane（保留
  split.enabled 状态，窗口放宽后恢复双 pane，零数据丢失）。
- `data-split-ratio` 披露面零改；拖拽把手（CR-30）冻结，不建。

### 3.6 最小窗口 960×600 钳制

- 主窗 `minWidth: 960, minHeight: 600` 保持（index.ts:293-294），iter-2 不下调；
  820 断点因此不可达（见 3.1 否决结论）。
- 窄窗档（960-1100）须在 960×600 下可用：顶栏/状态栏/列表列/阅读区无横向溢出，
  批量栏不遮挡列表末行；600 高度下模态（CR-11 四件套）可完整键盘操作。

## 4. EARS 验收标准

格式：WHEN/IF … THEN 系统 SHALL …；每条可测，含负向用例。编号 E-01 起，施工轮 QA 逐条勾选。

### 4.1 CR-11 模态焦点管理

- E-01 WHEN 打开任一 25 壳 THEN 系统 SHALL 在该壳根元素呈现 `role="dialog"` 且 `aria-modal="true"`。
- E-02 WHEN 打开模态 THEN 系统 SHALL 在打开后将焦点移入模态首个可聚焦控件（输入框优先）。
- E-03 WHEN 在模态内按 Tab 直到最后一个可聚焦控件 THEN 系统 SHALL 将焦点循环回第一个可聚焦控件，
  不逃逸到遮罩后元素。
- E-04 WHEN 在模态内按 Shift+Tab 直到第一个可聚焦控件 THEN 系统 SHALL 将焦点循环到最后一个可聚焦控件。
- E-05 WHEN 关闭模态 THEN 系统 SHALL 将焦点还原到打开前的触发元素。
- E-06 WHEN 打开 ConfirmDialog THEN 系统 SHALL 保持焦点在取消钮（既有 autoFocus 零改）。
- E-07 IF 任务锁壳执行中 THEN 系统 SHALL 忽略 Esc 与遮罩点击（不关闭），且焦点陷阱仍生效。
- E-08 IF 触发元素在关闭时已卸载 THEN 系统 SHALL 不抛错，并将焦点回落到最近可聚焦祖先或 body。
- E-09 WHEN 堆叠打开两个模态 THEN 系统 SHALL 只对最顶层模态做焦点陷阱，关闭顶层后焦点回到下层模态。
- E-10 WHEN 打开模态 THEN 系统 SHALL 使屏幕阅读器可感知模态边界（aria-label 取标题文案）。

### 4.2 CR-10 错误披露与重试

- E-11 WHEN `run()` 动作抛错且属持久级 THEN 系统 SHALL 在错误堆叠面呈现中文可行动文案，
  不只写 StatusBar 单槽。
- E-12 WHEN 错误命中映射表 THEN 系统 SHALL 呈现映射后的中文文案，而非原始 `err.message`。
- E-13 WHEN 错误未命中映射表 THEN 系统 SHALL 呈现「未知错误」主文案，原始 message 仅在可展开详情中。
- E-14 WHEN 用户点击持久级错误的「重试」THEN 系统 SHALL 重新执行原动作；成功后移除错误条目。
- E-15 WHEN 重试再次失败 THEN 系统 SHALL 保留错误条目并更新文案，不得静默吞掉。
- E-16 WHEN 渲染异常击穿 ErrorBoundary THEN 系统 SHALL 呈现兜底 UI（role="alert"）且主进程不崩。
- E-17 WHEN 用户点击兜底 UI 的「重试渲染」THEN 系统 SHALL 复位错误状态尝试重新渲染子树，不 reload。
- E-18 IF 重试渲染仍抛错 THEN 系统 SHALL 回到兜底 UI，且不自动无限重试。
- E-19 WHEN 瞬时 info 消息到达 THEN 系统 SHALL 维持 StatusBar 5s 自清行为零改。
- E-20 WHEN MarkdownEditor / SettingsDialog 局部操作失败 THEN 系统 SHALL 呈现映射后局部错误条，
  不直出原始英文栈。

### 4.3 CR-28 对比度复验

- E-21 WHEN 复验 badge-video light THEN 系统 SHALL 以 WCAG 2.x 公式实测 fg/bg 对比度并落 DECISION-LOG。
- E-22 IF 实测 <4.5:1 THEN 系统 SHALL 只调 light 侧 token，修后复测 ≥4.5:1 才闭项。
- E-23 WHEN 复验 badge-lock light THEN 系统 SHALL 实测 --text-dim × --badge-lock 对比度；
  IF <4.5:1 THEN 系统 SHALL 只调 --badge-lock，零改 --text-dim。
- E-24 IF 用户否决豁免且 token 未达 4.5:1 THEN 系统 SHALL 登记「CR-28 未闭 + 总档 Bronze」，
  发布说明披露降档。
- E-25 IF 两枚均 ≥4.5:1 THEN 系统 SHALL 撤销豁免并登记复测证据，CR-28 闭项。

### 4.4 CR-17 窄窗响应式

- E-26 WHEN 窗口宽 ≤1280 THEN 系统 SHALL 阅读栏改 compact 680 居中，list 维持 340。
- E-27 WHEN 窗口宽 ≤1100 THEN 系统 SHALL list 宽降至 280，BulkActionBar 改流式定位跟随 list 宽。
- E-28 WHEN 窗口宽 ≤960 THEN 系统 SHALL sidebar 改抽屉（默认收起、可唤出），顶栏次级 4 钮收起。
- E-29 WHEN 窗口宽 = 960 THEN 系统 SHALL JS 顶栏阈值与 CSS max-width:960 断点同时生效（无错位）。
- E-30 WHEN 窗口宽 ≤1100 且分屏开启 THEN 系统 SHALL paneB 退化为 PaneBPicker，单 pane 全宽。
- E-31 WHEN 窗口宽 ≤960 且分屏开启 THEN 系统 SHALL 退化为单 pane，窗口放宽后恢复双 pane 零数据丢失。
- E-32 WHEN 窗口宽 960×600 THEN 系统 SHALL 无横向溢出，批量栏不遮挡列表末行。
- E-33 WHEN 尝试将窗口缩小到 <960×600 THEN 系统 SHALL 由 minWidth/minHeight 钳制拒绝。
- E-34 IF 窄窗档下某侧栏/列表控件被收起 THEN 系统 SHALL 仍可经抽屉/溢出入口到达（功能全可达）。
- E-35 WHEN 窗口宽 >1280 THEN 系统 SHALL 保持全宽三栏与 BulkActionBar 绝对定位零回归。

### 4.5 守线与回归（两迭代共用）

- E-36 WHEN 任一迭代完成 THEN 系统 SHALL 测试基线 ≥2481（只增不减），typecheck 零错。
- E-37 WHEN 任一迭代完成 THEN 系统 SHALL 零新增 npm 依赖（package.json dependencies 零增）。
- E-38 WHEN 修改 global.css THEN 系统 SHALL 只追加新规则，token 分区 :11-364 零回改（除 R-28.2/R-28.4
  授权的 light token 修订），CSS 注释平衡断言（DEF-1）通过。
- E-39 WHEN 新增/删除 overlay 壳 THEN 系统 SHALL 同轮 grep 全仓计数并同步 batch 合同守卫与各钉面。
- E-40 WHEN 发布 THEN 系统 SHALL 仅打包不装机（装机/git 推送留收官用户裁定）。

## 5. RICE 评分表（程序化复算零误差）

评分口径：Reach=影响面（0-100，iter-1 影响全部 25 壳/全部错误路径）；Impact 1-3 档；
Confidence 0-1；Effort 以「人天」计。RICE = Reach × Impact × Confidence / Effort。

| CR | Reach | Impact | Confidence | Effort | RICE | 复算 |
|---|---|---|---|---|---|---|
| CR-11 | 80 | 3 | 0.8 | 3 | 64.0 | 80×3×0.8/3 = 192/3 = 64.0 |
| CR-10 | 70 | 3 | 0.9 | 2.5 | 75.6 | 70×3×0.9/2.5 = 189/2.5 = 75.6 |
| CR-28 | 15 | 1 | 1.0 | 0.5 | 30.0 | 15×1×1.0/0.5 = 15/0.5 = 30.0 |
| CR-17 | 60 | 2 | 0.7 | 4 | 21.0 | 60×2×0.7/4 = 84/4 = 21.0 |

复算校验：四行逐行代入公式，结果与表中 RICE 逐位一致，零误差。优先级：CR-10（75.6）>
CR-11（64.0）> CR-28（30.0）> CR-17（21.0）；但 iter-1 内 CR-11 与 CR-10 串行顺序由
焦点地基先行的依赖关系决定（错误面重试按钮亦需焦点陷阱），不按分数重排迭代归属。
CR-17 分数最低但为用户裁定的验证项第二迭代，冻结 P1/P2 不得挤占其排期。

## 6. OQ 决策问题登记（七字段：问题 / 选项 / 影响 / 默认 / 裁定人 / 状态 / 证据）

| # | 问题 | 选项 | 影响 | 默认 | 裁定人 | 状态 | 证据 |
|---|---|---|---|---|---|---|---|
| OQ-1 | CR-11 焦点管理实现形态：共享 hook 还是壳层基类组件？ | A 共享 useModalFocus hook；B 基类组件包裹 | 影响 25 壳改动量与回归面；B 更统一但侵入挂载区 | A（改动小、信号源纪律兼容） | S2 设计 | 待裁定 | App.tsx:313-359；ConfirmDialog.tsx:18-19 |
| OQ-2 | CR-10 错误堆叠面形态：toast 堆叠还是持久错误面板？ | A toast 堆叠（可堆叠/逐条关）；B 持久面板 | 影响 StatusBar 单槽的替换范围与可达性 | A（与 ReviewView 重试先例同族） | S2 设计 | 待裁定 | store.ts:514-530；StatusBar.tsx:33-38 |
| OQ-3 | 是否降低主窗 minWidth 以启用 820 断点？ | A 保持 960×600 钳制；B 降至 820×600 | B 需重估 820 档布局与顶栏阈值；A 则 820 候选否决 | A（钳制保持，820 否决） | 用户 | 待裁定 | src/main/index.ts:293-294 |
| OQ-4 | CR-28 两枚修后仍 <4.5:1 时是否接受豁免入库？ | A 接受豁免（总档降 Bronze）；B 拒绝豁免、延期闭项 | 影响无障碍总档口径与 iter-1 闭项判定 | B（先修 token，修不动再议） | 用户 | 待裁定 | global.css:69-75、5684；et26 CR-28 |
| OQ-5 | iter-2 ≤1100 list 收窄档位：280 还是 300？ | A 280；B 300 | 影响阅读区剩余宽度与列表行密度 | A（200+280+680=1160 仍 >1100，阅读区 flex 收缩可承） | S2 设计 | 待裁定 | global.css:222-223 |
| OQ-6 | 非模态浮层（QuickCaptureOverlay/SelectionAi 等）是否纳入焦点陷阱？ | A 纳入；B 维持排除、单列后续 | A 扩 iter-1 范围；B 保持 25 壳边界 | B（范围冻结） | S1 产品 | 待裁定 | App.tsx:587-589；SelectionAi.tsx:136 |

## 7. 热区地图（施工轮必读）

| 热区 | 锚点 | 风险与纪律 |
|---|---|---|
| global.css token 分区 | :11-364（:root + [data-theme="dark"]） | 唯一字面量区域；append-only：新断点/新 token 只追加；COLOR_TOKENS 名单钉死；暗色覆盖豁免须登记理由 |
| global.css reduced-motion | :469-474 唯一 `@media (prefers-reduced-motion: reduce)` | 全文件唯一媒体查询；iter-2 新宽度断点只能追加，不得改此段归零规则；新动效自动被此段覆盖 |
| global.css 布局 | :222-223 固定宽 token；:721 sidebar；:2140-2154 bulk-bar | iter-2 改流式定位只追加窄窗档规则；>1100 绝对定位零回归 |
| App.tsx 顶栏 | :108 TOPBAR_NARROW_WIDTH；:467-472 resize 监听 | JS 阈值与 CSS 断点双源，须守卫钉死一致（E-29/E-39） |
| App.tsx overlayOpen | :313-359（25 项） | 四处同步纪律：挂载条件/挂载区 569-627/keydown 消费/Esc 层序；新增壳同轮同步计数钉 |
| App.tsx 分屏 | :549-560 viewer-panes | 只读等分；iter-2 只做退化，不建拖拽 |
| overlay 计数钉 | 全仓 grep `overlayOpen`（App.tsx 实测 35 行） | 新增/删除壳时同轮 grep 全仓并同步 batch 合同守卫（DECISION-LOG Phase 0 教训：et27 漏补钉） |
| batch 合同守卫 | tokens.test / batch 合同守卫（钉 overlay 计数与 token 名单） | 计数变更未同步守卫 = 门禁红；QA 六路门禁不信自报 |
| store 错误面 | store.ts:514-530 run/messageOf | iter-1 接映射表；不得破坏既有 info 单槽语义 |
| ErrorBoundary | ErrorBoundary.tsx:37-57 | 兜底 UI 零改；只加重试渲染按钮 |
| main 窗口钳制 | src/main/index.ts:293-294 | minWidth 960/minHeight 600，iter-2 不下调（OQ-3） |

## 8. 守线（全轮硬约束）

1. **零新增 npm 依赖**：iter-1/iter-2 均不得新增 dependencies（焦点陷阱、toast 堆叠、对比度脚本、
   断点 CSS 全部零依赖自建）；package.json 变更须经 S2 登记。
2. **append-only**：global.css 只追加新规则/新 token；既有选择器与 token 值零回改，
   唯一例外 = CR-28 授权的 light 侧 badge token 修订（须复测证据）；注释平衡断言（DEF-1）守恒。
3. **基线只增不减**：测试基线 2481 只增不减；typecheck 零错；六路门禁不信自报（QA 独立复跑）。
4. **仅打包不装机**：发布只做 bump + CHANGELOG + 打包；装机与 git 提交/推送留收官用户裁定；
   E:\tool\zsk 保护区零触碰。
5. **串行纪律**：全串行（热区 global.css/App.tsx/overlay 计数钉），并发 ≤2；iter-1 未 IS_PASS
   不启动 iter-2；P1/P2 冻结项验证通过前一律不动。

## 9. 交付与验收闭环

- iter-1 v0.40.0 交付：CR-11 四件套（25 壳）+ CR-10 错误面/重试/局部清单 + CR-28 复验裁定落
  DECISION-LOG；验收 = §4 E-01~E-25、E-36~E-40 全绿 + 基线只增不减。
- iter-2 v0.41.0 交付：CR-17 四档断点（1280/1100/960，820 否决或 OQ-3 裁定）+ BulkActionBar
  改流 + 顶栏阈值对齐 + 分屏窄窗退化 + 960×600 钳制；验收 = §4 E-26~E-35、E-36~E-40 全绿。
- 两迭代均 IS_PASS 后，向用户汇报验证结论，再讨论 P1/P2 扩围；本 PRD 不预设扩围结论。

（全文完）
