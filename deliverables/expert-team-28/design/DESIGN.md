# expert-team-28 设计文档 — P0 两迭代（iter-1 v0.40.0 可达性地基 + iter-2 v0.41.0 窄窗响应式）

> 角色：S2 视觉设计师（「颜好看」线沿用）。日期：2027-01-01。基线：v0.39.1，测试 2481 绿。
> 裁定来源：`deliverables/expert-team-28/DECISION-LOG.md`（Phase 0：仅 P0 两迭代，P1/P2 冻结）；
> 需求来源：`deliverables/expert-team-26/improvement-list.md` 的 CR-11（模态语义与焦点管理）、
> CR-10（错误披露系统升级）、CR-28（无障碍临界两枚豁免复验）、CR-17（窄窗响应式断点）。
> 本文档只读盘点后撰写，未修改任何 `src/` 源码、未做 git 提交/推送。实施时一切落码以本文
> 为施工口径；与现状冲突处见 §1.3 事实勘误表，实施前必须先处理勘误而非按旧账施工。

## 0. 守线总表（两迭代共同红线）

| 红线 | 口径 | 违反即停 |
|---|---|---|
| 零新增 npm 依赖 | 焦点陷阱、错误面、断点全手写；不引入 focus-trap / toast / 响应式库 | 是 |
| append-only | `global.css` 只在 EOF 追加新分区；既有规则与 token 值零改动（CR-28 复验失败按 §4.4 裁定例外除外） | 是 |
| 测试基线只增不减 | 2481 → 只增；删除/弱化既有断言需编排者放行 | 是 |
| 颜色/token 色值零改动 | 仅 CR-28 复验失败时按 §4.4 修复 badge token（light 侧 fg，dark 侧不动） | 否（按裁定走） |
| 计数钉同步 | 新增/删除 overlay 面、快捷键、palette 动作、icon 名时同轮 grep 全仓计数并同步守卫 | 是 |
| DEF-1 注释平衡 | 每新增 CSS 分区恰一对 `/*` `*/`；注释内禁未转义闭合序列（见 §7.3） | 是 |
| 仅打包不装机 | git 推送与装机留收官用户裁定；`E:\tool\zsk` 保护区零触碰 | 是 |

## 1. 现状盘点（只读实测，2027-01-01）

### 1.1 浮层与模态家族

- `src/renderer/components/` 下 22 个文件使用 `className="modal-mask"`，共 23 个 DOM 遮罩点
  （`VideoSaver.tsx` 第 232、263 行各一处，分别对应解析态与任务态视图）。
- 22 个文件清单（按文件名排序）：AboutDialog、AiReplaceConfirmDialog、BackupDialog、
  ClipDialog、CommandPalette、ConfirmDialog、ErrorBoundary、ExportDialog、ImportDialog、
  LinkCollector、MergeConfirmDialog、NoteKeyDialog、QuickSwitcher、RecallDialog、
  RenameConfirmDialog、SettingsDialog、ShortcutHelpDialog、TagBatchDialog、TagManageDialog、
  TemplateDialog、UnsavedChangesDialog、VideoSaver。
- `App.tsx:569-627` 条件挂载 25 个浮层组件（与 `overlayOpen` 名单 25 项同数但不等同：
  QuickCaptureOverlay 非模态不入 `overlayOpen`，OverflowMenu 入名单第 22 项；ImageLightbox
  用 `lightbox-mask`、SiyuanSyncPanel 用 `sync-panel`、OverflowMenu 用 `overflow-menu`，
  三者不在 modal-mask 家族内，见 §2.5 边界表）。
- `global.css:1644` `.modal-mask`（fixed inset 0、z-index 100、kb-fade-in）；
  `:1659` `.modal`（`--layout-modal-width` 480px、max-height 86vh）；`.modal-wide` 620px。
- 现有 `role="dialog"` / `aria-modal` 仅 `ConfirmDialog.tsx:18-19` 一处（CR-08 首批承接，
  含 `autoFocus` 于取消按钮）。其余 21 个 modal-mask 文件零 dialog 语义。
- `ErrorBoundary.tsx:40` 用 `role="alert"`（非 dialog），属兜底面，见 §3.3。

### 1.2 焦点与 Esc 现状

- 全局 `:focus-visible` 环在 `global.css:461-464`（`--accent` 2px）；reduced-motion 全局
  归零在 `:469-475`（全文件唯一 `@media`，见 §5.1）。
- 初始焦点先例：`CommandPalette.tsx:65`、`QuickSwitcher.tsx:35`、`QuickCaptureOverlay.tsx:22`
  等以 `inputRef.focus()` 挂载聚焦；`ConfirmDialog.tsx:28`、`AiReplaceConfirmDialog.tsx:130`、
  `NoteKeyDialog.tsx:141/178`、`ClipDialog.tsx:221`、`LinkCollector.tsx:109`、
  `TemplateDialog.tsx:74` 用 `autoFocus`。无统一规则、无关闭回焦（除 ViewerEditor 内
  related/ai/more 三个按钮的显式 `focus()` 回还先例，`ViewerEditor.tsx:501/522/544`）。
- Esc 单一入口：`App.tsx:307-369` window keydown → `shortcut-table.ts` 的 `closeTopLayer()`
  （`:152` 起，浮层组首为 ConfirmDialog，末段焦点模式 → 编辑态 → 搜索态）。浮层组件
  零自建 window Esc 监听是既有共享约定，iter-1 必须保持。
- `overlayOpen` 25 项在 `App.tsx:313-359` 逐项 plain 读取；`shortcut-table.ts` 共 9 条
  ShortcutDef（`search.focus`、`editor.save`、`overlay.close`、`help.open`、`palette.open`、
  `switcher.open`、`focus.toggle`、`daily.open`、`capture.open`）。

### 1.3 事实勘误表（与历史账面不符，实施前先校）

| # | 历史账面说法 | 只读实测 | 施工口径 |
|---|---|---|---|
| K1 | 「23 个浮层零 role=dialog」（CR-11） | 仅 ConfirmDialog 已有 role/aria-modal；modal-mask 文件实为 22 个（23 个 DOM 点） | 迁移以 22 文件为准；ConfirmDialog 作为已达标样板不重写 |
| K2 | 「全 CSS 零 @media 宽度断点，仅 960 JS 阈值」（CR-17） | `@media` 仅 1 处（reduced-motion）；顶栏 JS 阈值 `App.tsx:108` `TOPBAR_NARROW_WIDTH = 960` | iter-2 引入宽度断点须与该 JS 阈值去重，见 §6.4 |
| K3 | badge 临界值 4.45 / 4.15 | 用 §4.1 口径实算：light video 4.45、light lock 4.15、dark video 8.79、dark lock 5.54，全部吻合 `global.css:5684` 登记 | CR-28 复验可直接引用实算，不需重测环境 |
| K4 | 「22 处 modal-mask」 | 22 个文件、23 个 className 点（VideoSaver 双遮罩） | 盘点表按文件计 22、DOM 点计 23，守卫测试按文件数钉 |

### 1.4 布局现状

- token：`--layout-sidebar-width: 200px`、`--layout-list-width: 340px`、
  `--layout-topbar-height: 52px`、`--layout-reader-width: 840px`（`global.css:222-226`）。
- `.sidebar`（`:721`）、`.item-list`（`:974`）、`.list-column`（`:5302`）、`.bulk-bar`
  （`:2140`，`position: absolute; left: var(--layout-sidebar-width); width: var(--layout-list-width)`）、
  `.split-divider`（`:5449`，1px 只读竖线）、`.status-bar`（`:1860`，高 30px）。
- `.app.focus-mode`（`:2554-2556`）隐藏 sidebar/item-list/bulk-bar，是既有窄化先例但非
  响应式：它由 `focus.toggle`（mod+e）手动触发，不随窗口宽变化。

### 1.5 错误面现状

- `store.ts:514-530`：`messageOf()` 对非 KbError 直接取 `err.message`；`run()` 异常统一落
  单槽 `statusMessage`。`StatusBar.tsx:28-33` 5 秒自动清除，新消息覆盖旧消息。
- `ErrorBoundary.tsx` 已存在（CR-07 交付）：`role="alert"` 兜底 + `kb.reportError` 上报 +
  「重新加载界面」按钮；无重试分级、无错误映射兜底。

---

## 2. iter-1 §A：焦点管理时序规范（CR-11）

### 2.1 打开时序（T0–T3）

| 时点 | 动作 | 规则 |
|---|---|---|
| T0 打开请求 | 记录触发元素 `document.activeElement` 到 DialogShell 栈顶记录 | 记录必须在条件渲染挂载前同步取；触发元素为 null 或 body 时记录 `null`（关闭时不回焦，见 §2.4） |
| T1 挂载后首帧 | 计算初始焦点目标（§2.2），`requestAnimationFrame` 后 `.focus({ preventScroll: true })` | 禁用 `autoFocus` 属性（迁移后删除）；rAF 保证 DOM 已布局；`preventScroll` 防阅读区滚动跳动 |
| T2 焦点确认 | 校验 `document.activeElement` 落在 dialog 内；未落则回退到 dialog 根（`tabIndex={-1}`） | 校验失败只记日志面不抛错，dialog 仍可 Tab 陷阱兜底 |
| T3 陷阱就绪 | 挂载 keydown 捕获监听（Tab / Shift+Tab），边界见 §2.3 | 监听挂在 dialog 根元素上（非 window），卸载即移除 |

时序约束：T0→T1 之间不允许任何中间 `focus()` 调用（现有 `autoFocus` 与 `inputRef.focus()`
在 effect 里重复聚焦会互相覆盖，迁移时统一收敛为 DialogShell 单点）。

### 2.2 初始焦点规则（优先级自上而下，命中即止）

1. 显式声明：对话框 `data-autofocus` 属性指向的后代元素（仅输入型对话框用，如
   ClipDialog 的 URL 输入、NoteKeyDialog 的密钥输入）。
2. 首个 `data-autofocus` 兜底：`[data-autofocus]` 任意后代（保留现有 `autoFocus` 语义迁移点）。
3. 危险确认类（ConfirmDialog、RenameConfirmDialog、MergeConfirmDialog、AiReplaceConfirmDialog、
   UnsavedChangesDialog）：**默认聚焦取消/次要按钮**，与 ConfirmDialog 现状一致——Enter
   直接确认是数据丢失事故的高发路径，焦点默认不落在确认钮。
4. 输入型（CommandPalette、QuickSwitcher、QuickCaptureOverlay、LinkCollector、
   TemplateDialog、NoteKeyDialog、ClipDialog）：聚焦主输入框。
5. 浏览型（AboutDialog、RecallDialog、ShortcutHelpDialog、SettingsDialog 等）：聚焦首个
   可见可聚焦元素（`button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])`，
   且 `offsetParent !== null`）；无可聚焦元素时聚焦 dialog 根。
6. 任务锁型（BackupDialog、ImportDialog、TagManageDialog、ExportDialog）：运行中
   （`running`）时聚焦首个未禁用按钮；运行结束焦点规则不变（不自动跳）。

### 2.3 Tab 陷阱边界

- 边界集合 = dialog 根内所有 `tabIndex >= 0` 且未 `disabled` 且可见的元素，**按 DOM 顺序**；
  动态集合：每次 Tab 事件实时重算（列表类对话框内容会增删，如 TagManageDialog 的标签行）。
- Tab 在最后一个元素上 → `preventDefault` 并聚焦第一个；Shift+Tab 在第一个上 → 聚焦最后一个。
- 焦点逃逸兜底：`focusin` 事件若目标不在 dialog 内，立即拉回当前边界内最近元素
  （与 Tab 陷阱双保险，覆盖程序化 `focus()` 与浏览器自动聚焦）。
- 嵌套 dialog：栈顶 dialog 独占陷阱；下层 dialog 的监听在上层打开期间挂起
  （`aria-modal` 语义天然如此）。当前仅 ConfirmDialog 可浮于任意流程之上（closeTopLayer
  浮层组首），嵌套只发生在「ConfirmDialog 之上」这一层，不做多层通用栈——若未来出现
  第二个上层 dialog，须先修订本节再施工。
- 任务锁期间（`running`）：陷阱不变，但遮罩点击与 Esc 均 no-op（既有 `closeClick` /
  `close*Dialog` busy 守卫保留，DialogShell 不得绕过）。

### 2.4 关闭回焦

- 关闭时（任一路径：按钮、遮罩点击、Esc、程序关闭）先读 T0 记录的触发元素；
  触发元素仍在文档中且未 `disabled` 且可见 → `.focus({ preventScroll: true })`；
  否则回退：`document.activeElement` 若为 body 则不做任何聚焦（不强抢焦点）。
- 回焦时序：卸载后下一帧（`requestAnimationFrame`），避免与新挂载的浮层抢焦点
  （ConfirmDialog 浮于其他 dialog 之上关闭时，下层 dialog 的 T1 尚未完成）。
- 触发元素被卸载的已知情形：列表行触发打开后列表刷新。回焦失败不报错、不降级为
  聚焦 body——静默接受（焦点留在 body 是键盘用户可恢复的自然态）。

### 2.5 Esc 层序与现有全局 Esc 的关系

- **不改 `closeTopLayer()` 层序**。DialogShell 只负责打开/关闭时的焦点，Esc 仍走
  `App.tsx` window keydown → `shortcut-table.ts` 单一入口（既有共享约定）。
- DialogShell 暴露 `onRequestClose` 回调语义给各 dialog 的既有 `close*` 动作；
  Esc 关闭后由 closeTopLayer 触发的关闭路径同样执行 §2.4 回焦（回焦逻辑挂在
  DialogShell 的 `useEffect` cleanup 与关闭动作同源，不依赖 Esc 专属分支）。
- 非 modal-mask 家族三件（ImageLightbox、SiyuanSyncPanel、OverflowMenu）本迭代**不**接入
  DialogShell：它们已有各自的关闭/焦点先例（OverflowMenu 关闭回「更多」钮），
  保持现状；QuickCaptureOverlay 非模态（不入 overlayOpen），只做初始焦点规范化
  （已 `inputRef.focus()`，保留），不做陷阱。
- `overlay.close`（Esc）命中时若栈顶 dialog 为任务锁型，closeTopLayer 既有 busy no-op
  保留；DialogShell 不得在 Esc 时直接卸载。

---

## 3. iter-1 §B：DialogShell 统一壳层规范

### 3.1 DOM 结构（目标形态）

```tsx
<div className="modal-mask" onClick={onMaskClick}>
  <div
    className="modal"
    role="dialog"
    aria-modal="true"
    aria-label={title}          // 标题型；无标题用 aria-labelledby 指向标题节点
    data-dialog-id={id}
    tabIndex={-1}
    onClick={(e) => e.stopPropagation()}
  >
    {/* 现有内容原样迁入：.modal-title / 表单 / .modal-actions */}
  </div>
</div>
```

- `aria-label` 优先；无独立标题文本时用 `aria-labelledby` 指向 `.modal-title` 的 id
  （id 形如 `dlg-{id}-title`，`id` 取对话框标识，如 `settings`）。
- `aria-describedby`：仅当对话框有持久提示文案（`.form-hint`）时指向它；无则不写。
- `.modal-wide` / `.tag-manage-modal` / `.shortcut-help` 等变体类保留在 dialog 根上，
  壳层只接管 `role`/`aria-*`/`tabIndex`/`onClick` 停止冒泡，其余视觉类零改动。
- mask 点击关闭语义不变：`running` 时 `onClick={undefined}`（既有守卫逐文件保留）。

### 3.2 组件形态

- 新增 `src/renderer/components/DialogShell.tsx`（零新依赖，手写约 120 行）：
  props = `{ id, title?, labelledBy?, onClose, maskClick?: boolean, children, className? }`。
- DialogShell 内部持有：T0 触发元素记录、T1 初始焦点、Tab 陷阱监听、focusin 兜底、
  关闭回焦。**不持有**业务状态（open/running 由各 dialog 既有信号源管理）。
- 现有 `autoFocus` / `inputRef.focus()` 在迁移文件内删除，改由 §2.2 规则接管；
  保留 `data-autofocus` 标记位给输入型对话框。

### 3.3 渐进迁移顺序（22 文件分 4 批，每批独立验证）

| 批 | 文件 | 理由 |
|---|---|---|
| M1 | ConfirmDialog（已达标，补 DialogShell 包裹验证）+ RenameConfirmDialog + MergeConfirmDialog + AiReplaceConfirmDialog + UnsavedChangesDialog | 确认框族：初始焦点规则 §2.2-3 统一，风险最低 |
| M2 | CommandPalette + QuickSwitcher + QuickCaptureOverlay（仅初始焦点）+ LinkCollector + TemplateDialog | 输入型：初始焦点规则 §2.2-4 |
| M3 | SettingsDialog + AboutDialog + RecallDialog + ShortcutHelpDialog + NoteKeyDialog + ClipDialog | 浏览/工具型：§2.2-5，含 NoteKey/Clip 的 data-autofocus 声明 |
| M4 | BackupDialog + ImportDialog + ExportDialog + TagBatchDialog + TagManageDialog + VideoSaver（双遮罩各包一层） | 任务锁型：§2.2-6，running 守卫最复杂，最后做 |
| 豁免 | ErrorBoundary | 兜底面非用户打开的 dialog：保留 `role="alert"`，只补「重新加载」按钮的初始焦点（挂载后聚焦该按钮），不做陷阱（渲染崩溃时陷阱可能反而困住恢复路径） |

每批完成后跑全量测试 + rig 走查该批代表对话框（见 test-plan.md §3）；M4 完成前
不允许宣称 iter-1 焦点部分完成。

---

## 4. iter-1 §C：统一错误面规范（CR-10）

### 4.1 错误组件结构（`ErrorNotice`，零新依赖）

现状三段式散落：`run()` 单槽 `statusMessage`（5 秒即焚）+ 对话框内局部错误行 +
ErrorBoundary 兜底。目标：新增 `src/renderer/components/ErrorNotice.tsx`，三层分工：

| 层 | 承载 | 触发条件 | 保留时长 |
|---|---|---|---|
| L1 状态栏瞬时 | `statusMessage`（既有） | info 与可忽略的 error | 5 秒（不变） |
| L2 错误面 | `ErrorNotice`（新增） | 关键操作失败：保存、备份、同步、导入导出、批量 | 不自动消失，手动关闭或重试成功后消失 |
| L3 兜底面 | ErrorBoundary（既有） | 渲染异常 | 需用户点击「重新加载界面」 |

- L2 结构：`role="alert"` 容器 + 错误标题（中文映射）+ 可选详情（原始 `err.message`，
  默认折叠，点「详情」展开）+ 操作区：**重试**（仅当操作可安全重入时出现）+ **关闭**。
- L2 与 L1 的分流：`run()` 保持现状不变；关键操作点显式调用 `showErrorNotice({ title, detail, retry })`
  （新增 lib 纯函数 + store 切片 `errorNotice: { title, detail?, retry?: () => void } | null`）。
  不做 `run()` 重写——避免动既有 2481 绿的错误路径。
- 重试语义：`retry` 必须是幂等或可安全重入的操作（保存/刷新类）；破坏性操作
  （删除、清空）**不提供重试**，只提供关闭。重试失败时 ErrorNotice 更新详情并保留。
- 错误映射：新增 `lib/error-map.ts`，复用 `mapVideoError`（video-fetcher.ts:620）先例的
  分支映射思想：已知 `KbError` 码 → 中文标题；未知错误 → 标题「操作失败」+ 详情可展开
  （原始英文栈只进详情折叠区，不进标题与状态栏）。

### 4.2 与 ErrorBoundary 的关系

- ErrorBoundary 是 L3 最后一道防线，**不改其捕获与上报**（`kb.reportError` 保留）。
- L2 不捕获渲染异常（职责分离）；L2 出现时 ErrorBoundary 仍可独立工作。
- ErrorNotice 挂载位置：`App.tsx` 渲染区末尾（在所有浮层之后），z-index 低于 modal-mask
  （用既有 `--z` 阶梯：mask 100，ErrorNotice 用 90 档——若 z 阶梯无 90 档则追加
  `--z-error-notice` token？**否**：守线零改 token，复用 `position: fixed` + `z-index: 90`
  一次性结构值豁免注释登记，同 `bulk-bar` 的 z-index: 5 先例）。

### 4.3 badge 对比度复验方法（CR-28）

- **计算口径**：WCAG 2.1 相对亮度公式（sRGB 线性化：`c/12.92`（c ≤ 0.03928），否则
  `((c+0.055)/1.055)^2.4`；`L = 0.2126R + 0.7152G + 0.0722B`；对比度 `(L1+0.05)/(L2+0.05)`）。
  全部取 token 分区内 hex 字面量，不取计算样式（避免 CSS 变量解析误差）。
- **阈值**：正文级 AA = 4.5:1；大字/非文本 = 3:1。badge 文本为 `--font-size-micro`
  （12px 量级）属正文级，阈值 4.5:1。
- **复验对象**（light + dark 双侧）：badge-video（fg/bg）、badge-lock（`--text-dim` /
  `--badge-lock`）、badge-note（`--accent-strong` / `--badge-note-bg`）、badge-link、
  badge-music。复验脚本落 `src/renderer/styles/__tests__/contrast.test.ts`（红相位先写，
  见 test-plan.md），断言 light/dark 各 5 对 ≥ 4.5。
- **已知结果**（§1.3 K3 实算）：light video 4.45、light lock 4.15 **不达 4.5**；
  dark video 8.79、dark lock 5.54 富余；note/link/music 双侧均 ≥ 4.59。
- **裁定分支**：若用户裁定「修复 light 两枚」→ 只改 light 侧 `--badge-video-fg` 与
  `--text-dim` 的 badge 专用口径（**优先新增 `--badge-lock-fg` token** 而非改 `--text-dim`
  全局值，避免连带影响全部次级文字）；dark 侧不动；修复后 contrast.test 必须全绿。
  若裁定「维持豁免」→ 在 DECISION-LOG 登记豁免结论，contrast.test 对这两枚断言
  `>= 4.0` 并标注豁免（守卫钉死豁免面，防止后续误改）。

---

## 5. iter-2 §A：断点表（CR-17）

### 5.1 断点定义

现状：全 CSS 零宽度断点（唯一 `@media` 为 reduced-motion，`global.css:469`）；
唯一宽度逻辑是 `App.tsx:108` 的 JS 阈值 960（顶栏收 4 钮）。iter-2 引入 **3 个宽度
断点**，全部用 CSS `@media (max-width: …)` 承载，JS 阈值去重见 §6.4：

| 断点 | 宽度 | 布局行为 |
|---|---|---|
| D0 标准 | `> 1200px` | 三栏全开：侧栏 200 + 列表 340 + 阅读区 flex:1；分屏双 pane 可用；顶栏全钮；状态栏全位 |
| D1 紧凑 | `960px < w ≤ 1200px` | 侧栏 200 保留；列表列收至 280px（`--layout-list-width` 的断点覆写，见 §5.2）；顶栏收 4 钮（现有 JS 行为迁入 CSS，见 §6.4）；分屏可用但 divider 两侧 min-width 200px 保护 |
| D2 窄窗 | `768px < w ≤ 960px` | 侧栏改为抽屉（默认隐藏，顶栏汉堡钮唤出，见 §5.3）；列表列 280px；阅读区 flex:1；分屏自动退化单 pane（split 保留状态，恢复宽后自动回来）；BulkActionBar 流式化（§6.1） |
| D3 极窄 | `w ≤ 768px` | 列表列**折叠**（默认隐藏，列表钮唤出为覆盖层，见 §5.4）；阅读区独占；顶栏只留新建/搜索/设置；状态栏精简（隐藏路径位与字数位，保留消息/MCP）；分屏禁用 |

CR-17 验收口径「≤768 / ≤960 两档可用不塌缩」对应 D3 / D2；D1 是为 1200px 档
（笔记本半屏场景）补的过渡档，不在 CR-17 原文但属断点表完整性要求。

### 5.2 断点覆写纪律

- 断点块只允许覆写**布局类**属性：`width`、`display`、`flex`、`left`、`max-width`、
  `position`、`transform`。禁覆写颜色、字号、间距刻度（守 tokens.test 断言③④）。
- 列表列宽覆写用新 token `--layout-list-width-compact: 280px`（token 分区**只增**，
  暗色豁免同结构类先例）；`.list-column` 与 `.item-list` 与 `.bulk-bar` 的断点覆写
  必须三处同源（tokens.test ⑤ 断言的断点版扩展，见 test-plan.md）。
- `.bulk-bar` 的 `left` 断点覆写必须与 `.sidebar` 的断点形态联动（侧栏抽屉时 left=0，
  列表列折叠时 bulk-bar 随列表列一起隐藏）。

### 5.3 侧栏抽屉（D2）

- D2 时 `.sidebar` 改 `position: fixed; left: 0; top: var(--layout-topbar-height); bottom: 0;
  z-index: 45; transform: translateX(-100%)`；`.app[data-sidebar-open="true"] .sidebar`
  时 `transform: none` + 遮罩层 `.sidebar-scrim`（点击关闭）。
- 触发钮：顶栏新增汉堡钮（复用 Icon 既有 `menu` 图标——若 icon 名表无此名则属
  计数钉同步义务，见 §6.5；**优先复用现有 icon**）。状态存 `data-sidebar-open`
  属性（App 根 div），不进 store（纯布局态）。
- 抽屉打开时 Tab 不陷阱（非模态抽屉，Esc 关闭；Esc 层序插在 `closeTopLayer` 的
  浮层组末之前？**否**：抽屉 Esc 走顶栏钮的 `onKeyDown` 本地处理，不进 closeTopLayer，
  避免污染 25 项层序——但须在 test-plan 登记此例外）。

### 5.4 列表列折叠（D3）

- D3 时 `.list-column` `display: none`（默认）；列表钮（顶栏）切换
  `.app[data-list-open="true"] .list-column` 为 `position: fixed; left: 0; top: …;
  bottom: 0; width: 280px; z-index: 45; box-shadow: var(--shadow-lg)` 覆盖层形态。
- **触发**：顶栏列表钮（Icon `list` 复用）；**恢复**：再点列表钮、点阅读区、Esc、
  或窗口宽回到 > 768px（CSS 断点自动恢复，`data-list-open` 残留值在宽档无副作用）。
- **状态持久化口径**：`data-list-open` / `data-sidebar-open` **不持久化**（纯会话态，
  刷新即复位默认折叠）；窗口宽是唯一持久事实（浏览器/系统记住）。理由：持久化
  折叠态会在下次启动宽窗时误隐藏列表，违背「宽档恒全开」；CR-17 验收「折叠态功能
  全可达」只要求可达不要求记忆。与 split.ratio 的 prefs 持久化区分（split 是用户
  显式设置的比例，列表折叠是窗口宽的派生态）。
- 折叠态下 `.bulk-bar` 同步隐藏（bulk-bar 锚定列表列，列表列 `display: none` 时
  bulk-bar 的 absolute 定位会漂移——断点块内 `.bulk-bar { display: none }`，列表
  覆盖层打开时 bulk-bar 以覆盖层内相对定位呈现？**简化裁定**：D3 覆盖层打开时
  bulk-bar 仍隐藏，批量操作入口改为列表头部的批量钮（既有 `.list-header-bulk`）——
  批量功能零丢失，只是浮出栏不呈现）。

### 5.5 分屏与状态栏

- 分屏：D2 自动退化单 pane（CSS `.viewer-panes { display: contents }`？**否**——
  `display: contents` 会丢 divider 语义；改用 `.viewer-panes > .viewer:nth-child(2),
  .viewer-panes > .pane-b-picker, .split-divider { display: none }` 隐藏第二窗格与
  divider，`split.enabled` 状态保留，宽档自动恢复）。D3 禁用分屏入口（TabBar 的
  分屏钮 `disabled`，由 JS 读断点状态——见 §6.4 的 `useNarrowTier`）。
- 状态栏：D3 隐藏 `.status-path` 与字数位（`.status-item` 中含 `title` 字数位的
  span——用类名 `.status-reading` 追加标记，见 §7.2 落码）；保留消息位与 MCP 位。
  D2 隐藏字数位，保留路径位。

---

## 6. iter-2 §B：BulkActionBar 流式化 + JS/CSS 去重

### 6.1 BulkActionBar 流式化方案

现状：`.bulk-bar`（`global.css:2140`）`position: absolute; left: 200px; width: 340px;
bottom: 10px`，锚定 `.app-body`（`position: relative`，`:547`）。窄窗下 left 固定
200px 会与抽屉/折叠列脱锚。

方案：**断点内改为流式**，宽档零改动：

- D0/D1：保持 absolute 锚定（left/width token 同源不变）。
- D2：`.bulk-bar` 改 `position: fixed; left: var(--space-3xl); right: var(--space-3xl);
  width: auto; bottom: var(--space-3xl); z-index: 46`（浮于阅读区底部居中，
  `max-width: 560px; margin-inline: auto`）——不再锚定列表列，列表列抽屉化时
  bulk-bar 不漂移。`.bulk-bar-buttons` 既有 `flex-wrap: wrap` 承接换行。
- D3：`.bulk-bar { display: none }`（§5.4 裁定，批量入口回列表头）。
- 流式化只改定位属性，不改 `.bulk-bar` 的内部结构与按钮语义；`bulk-bar` 的
  `left/width` token 断言（tokens.test ⑤）在断点块内用选择器块正则**只查 D0 块**，
  断点块的 `left/right` 不纳入该断言（test-plan 同步修订断言作用域）。

### 6.2 列表列折叠交互细节

见 §5.4。补充：覆盖层打开时 `.list-column` 的 `flex-shrink: 0` 无效（fixed 定位），
`width: 280px` 固定；关闭动画用 `transform` 位移动画（opacity/transform 合成层红线，
reduced-motion 全局归零自动覆盖）。

### 6.3 CSS 断点与 JS 960 阈值去重方案

现状：顶栏 4 钮收起由 `App.tsx:467-479` 的 `topbarNarrow`（`window.innerWidth <= 960`）
JS 状态驱动。iter-2 引入 CSS 断点后，**双源会漂移**（resize 事件与 CSS 媒体查询
评估时序不同）。去重裁定：

1. **顶栏 4 钮收起迁入 CSS**：`.topbar-actions .btn-secondary-narrow`（给 4 个次级
   钮加此类）+ `@media (max-width: 960px) { .topbar-actions .btn-secondary-narrow { display: none } }`。
   删除 `App.tsx` 的 `topbarNarrow` state 与 resize 监听；`TOPBAR_NARROW_HINT` 轻提示
   改由 CSS 断点之外的 `matchMedia('(max-width: 960px)')` 一次性监听触发（保留
   「首次进入窄态一次性披露」语义，`topbarNarrowHintShown` ref 保留）。
2. **JS 只保留一处断点感知**：新增 `useNarrowTier()` hook（`matchMedia` 监听
   `>1200 / 960–1200 / 768–960 / ≤768` 四档），只供**必须由 JS 决策**的面消费：
   分屏钮 disabled（§5.5）、侧栏/列表抽屉钮的显隐。纯布局一律 CSS。
3. 断点阈值单源：`src/renderer/lib/breakpoints.ts` 导出 `BREAKPOINTS = { xl: 1200, lg: 960, md: 768 }`，
   CSS 断点块头注逐字登记「与 lib/breakpoints.ts 同源」，test-plan 加静态守卫：
   grep CSS `@media (max-width: Npx)` 的 N 集合必须等于 `BREAKPOINTS` 值集合。

---

## 7. iter-2 §C：append-only 落码分区规划

### 7.1 EOF 分区命名与顺序

`global.css` 当前 EOF 为 `.about-legal-text`（`:6169` 末行）。iter-1 / iter-2 全部新
CSS 只在 EOF 追加，分区顺序固定：

1. `/* ===== iter-1 v0.40.0 DialogShell / ErrorNotice 分区 ===== */`（iter-1 落码）
2. `/* ===== iter-2 v0.41.0 响应式断点分区 ===== */`（iter-2 落码，内含 D1/D2/D3
   三个 `@media` 块 + 抽屉/覆盖层规则 + BulkActionBar 流式化）
3. 断点相关 token（`--layout-list-width-compact` 等）**唯一例外**：token 分区只增
   一行（`:root` 内布局区），不算「改动既有规则」；暗色豁免同结构类先例。

分区内规则顺序：先基础覆写（`.list-column` 等），后抽屉/覆盖层（`.sidebar` /
`.list-column` fixed 形态），最后 BulkActionBar 流式化。分区之间空一行。

### 7.2 注释纪律（DEF-1）

- 每分区恰一对 `/*` `*/`（与 `.about-*` 分区 `:6141` 先例同构）；分区头注写明
  版本号、CR 编号、计数守恒基数（如「全局计数守恒 437→438」先例）。
- **注释内禁未转义闭合序列**：注释文本中不得出现 `*/`（含在示例代码、URL、
  「`/*` `*/`」字面描述里）。需要描述注释标记时写「开闭标记」而非字面序列；
  需要写 CSS 选择器示例时用行内代码但避免 `*/` 组合。违反即 DEF-1 断言红
  （test-plan §2.3 的 CSS 注释平衡守卫）。
- 分区内禁裸 hex / rgba（tokens.test ①）；间距用 `var(--space-*)`（断言④）；
  圆角/字号用 var（断言③）；`width` 覆写用 token 或断点专用 token。
- 断点块内 `.sidebar` / `.item-list` / `.bulk-bar` 的 `left`/`width` 断言作用域
  限定 D0 基础块（§6.1），断点块的 `left: var(--space-3xl)` 等豁免登记在分区头注。

### 7.3 计数钉同步清单（iter-2 触碰面）

| 触碰 | 钉面 | 同步动作 |
|---|---|---|
| 顶栏新增汉堡钮/列表钮 | icon 名表 | 复用现有 icon 时零增量；若新增 icon 名，同步 icon 计数守卫 |
| 顶栏 4 钮 CSS 收起 | `App.tsx` 的 `topbarNarrow` 删除 | 同步 `shortcuts.test.ts` / 顶栏相关守卫中对 `TOPBAR_NARROW_WIDTH` 的引用 |
| `useNarrowTier` 新增 | 无新 overlay/shortcut/palette | 零钉增量，登记 DECISION-LOG |
| 分屏钮 disabled | TabBar 相关守卫 | 断言分屏钮在 D3 禁用（新增守卫，不删旧断言） |

---

## 8. 实施顺序与验证门禁

1. iter-1：先写 test-plan 红相位（§2.3 守卫 + §4.3 contrast）→ DialogShell M1→M4
   → ErrorNotice → CR-28 裁定分支。门禁：2481 只增、tokens.test 全绿、rig 走查
   每批代表对话框（test-plan §3）。
2. iter-2：先写断点守卫（§6.3 阈值同源、§5.2 三处同源）→ CSS 断点分区 →
   `useNarrowTier` + 顶栏 CSS 迁移 → 抽屉/覆盖层 → BulkActionBar 流式化。
   门禁：`@media` 宽度断点集合 == `BREAKPOINTS`；D2/D3 rig resize 走查。
3. 两迭代均仅打包不装机；CHANGELOG 与 DECISION-LOG 同轮登记。

## 9. 未决与冻结

- P1（壳层收敛、加载态、分屏拖拽）与 P2（高对比、tooltip、onboarding）冻结，
  本文档不含其设计；DialogShell 本迭代只做焦点/语义壳层，不做组件合并
  （CommandPalette/QuickSwitcher 双实现合并属 iter-3 范围）。
- `--duration-slow`、密度全局化、尺寸 token 补完：仅在支撑断点时按需最小化触碰
  （DECISION-LOG Phase 0），不在本轮立项。
- ErrorNotice 的 L2 触发点清单（哪些操作升 L2）由 S1 PRD 在 iter-1 施工轮前
  定稿；本文只定结构与分流规则。
