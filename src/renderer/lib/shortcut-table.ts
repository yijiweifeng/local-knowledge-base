/**
 * 快捷键命令表（C23 绑定层，v0.8.0 批次 1）：把纯逻辑注册表与 store 动作绑定。
 * 允许 import store（动作绑定层），不得 import 组件；跨组件触达走 store 计数字段惯例
 * （searchFocusTick / editorSaveTick，先例 syncAutoStart：初值 0、只增不清零）。
 * 首期命令表随迭代增量演进：T02 四条 → T03 增 palette.open（search.focus 迁 mod+f）→ T04 增 switcher.open
 * → 批次 2 T03 增 focus.toggle（mod+e 焦点模式）+ Esc 分层插入焦点层（浮层 → 焦点 → 编辑态 → 搜索态）
 * → 批次 3 T03 Esc 分层插入模板对话框层（tagDialog 之后，设计 §8 固定序表同步）
 * → 批次 3 T05 Esc 分层插入高级过滤面板层（templateDialog 之后，最终序表同步）
 * → 批次 4 T01 Esc 分层插入备份对话框层（advancedFilter 之后、焦点层之前，锁定语义：运行中不关）
 * → 批次 4 T02 Esc 分层插入导入对话框层（backupDialog 之后，最终序表同步）
 * → 批次 5-1 T02 Esc 分层插入图片放大浮层（importDialog 之后、焦点层之前，设计 §8 序表同步）
 * → 批次 5-1 T05 Esc 分层插入文内搜索栏（lightbox 之后，非模态不入 overlayOpen——D1 定夺）
 * → 批次 5-1 T07 Esc 分层插入未保存更改确认框（inNoteFind 之后；编辑态分支增加脏检查——OQ2 已批准）
 * → 批次 5-1 T08 Esc 分层插入标签管理对话框（unsavedChanges 之后，任务锁语义——本批四层至此齐备）
 * → 批次 5-1 T09 增命令 daily.open（mod+d 每日笔记；注册表无冲突，OQ4 代理裁定 P1 做）。
 * → 批次 5-2 T04 Esc 分层插入标签色板浮卡（advancedFilter 之后、backupDialog 之前——
 *   非模态不入 overlayOpen；本批四层插入之一，设计 D6/§8 序表同步）。
 * → 批次 5-2 T07 Esc 分层插入命中预览面板（inNoteFind 之后、unsavedChanges 之前——
 *   阅读区会话浮层族，设计 D6/§8 序表同步）。
 * → 批次 5-2 T08 增命令 capture.open（mod+j 快速收集——注册表无冲突核实；captureOverlay 层
 *   插入 hitsPreview 之后、unsavedChanges 之前，设计 D6/§8 序表同步）。
 * → 批次 5-2 T10 Esc 分层插入重命名确认框（tagsManage 之后、焦点模式之前——PRD 明示插入位，
 *   模态入 overlayOpen 名单 16→17，任务锁语义，设计 D6/§8 序表同步——本批四层至此齐备）。
 * → 0.14.0 批次 3 T02 Esc 分层 tagColorPicker 检查移至浮层组末（renameConfirm 之后——
 *   修复 TagManageDialog 内打开色板时 Esc 层序错误：z100 对话框视觉恒在上先关上层正确，
 *   C62/D6 定夺；overlayOpen 名单 17 项不变——色板非模态先例；序表四处同步）。
 * → C62/D6 修复（rig kb-verify-i50b3 实探）：组末位移的前提（色板 z44/45 恒在对话框之下）
 *   在对话框内场景不成立——C62 提层 CSS 使对话框内色板 z101/102 视觉恒在 z100 对话框之上，
 *   且条件卸载保证同开态色板必为对话框副本；组末位移反使 tagsManage 检查先于色板、
 *   同开态成先关对话框。修正：tagsManage 检查之前增同开态前置专检——先关色板留对话框
 *   （先关上层），第二次 Esc 关框；组末色板检查保留（侧栏色板与其他 z100 对话框同开
 *   仍先关对话框——正确）。
 * → 0.17.0 批次 1 C88 Esc 分层插入相关笔记面板（hitsPreview 之后、captureOverlay 之前——
 *   阅读区会话浮层族；非模态不入 overlayOpen；开合态组件本地瞬态 store.ts 零触碰——
 *   开态经 lib/related-panel 信号源读取，注册即开态；DESIGN §4.5 四处同步之①②③
 *   （④设计文档序表摘录已含本行——deliverables 禁触面，编排者侧同步）。
 * → 0.18.0 批 2 C108 Esc 分层插入模板斜杠菜单（slashMenu tagColorPicker 之后组末——编辑态
 *   作用域非模态浮层；不入 overlayOpen（非模态，inNoteFind/hitsPreview 同办）；无执行态、Esc
 *   即关（hitsPreview 同口径）；开合态经 lib/slash-menu 信号源——注册即开态零 store 触达面；
 *   DESIGN §5.9/§10 组末新插位，四处同步义务①头注（本行）②closeTopLayer 实现插位本文件
 *   承载（③overlayOpen 零改动确认④DESIGN §10 摘录编排者侧同步）。
 * → 0.19.0 批 3 C95 Esc 分层插入 AI 问答面板（hitsPreview 之后、relatedPanel 之前——
 *   DESIGN §2.1 序表 D7 插位（任务书施工面 #8）；阅读区会话浮层族（hitsPreview/relatedPanel
 *   同族）；非模态不入 overlayOpen（relatedPanel 先例同办）；无执行态、Esc 即关；开合态经
 *   lib/ai-view-state 信号源——注册即开态（ViewerEditor 仅面板打开期间注册关闭通道）；
 *   四处同步义务①头注（本行）②closeTopLayer 实现插位本文件承载③overlayOpen 零改动确认
 *   ④DESIGN §2.1 序表摘录编排者侧同步）。
 * → 0.19.0 批 3 C96 Esc 分层插入替换选区确认框（mergeConfirm 之后、tagColorPicker 之前——
 *   确认框族相邻 DESIGN §11；模态入 overlayOpen 名单 18→19——C-19 模块级信号源裁定承接
 *   App.tsx 消费 isAiReplaceConfirmOpen()；任务锁：写入运行中不关 renameConfirm 同纪律；
 *   Esc = 取消语义）与选区 AI 浮层（slashMenu 之后浮层组末、焦点模式之前——菜单类瞬态面
 *   同族段；非模态不入 overlayOpen slashMenu 同办；phase-aware 关闭：菜单态关菜单选区
 *   保留/结果态关卡/自定义输入态回菜单清空——信号源注册通道承载；开合态经 lib/selection-ai
 *   信号源——注册即开态）；四处同步义务①头注（本行 + 序表注释）②closeTopLayer 实现插位
 *   本文件承载（双块）③overlayOpen 名单增项（App.tsx——aiReplaceConfirm 一枚；selectionAi
 *   不入）④DESIGN §11 序表摘录编排者侧同步。
 * → 0.19.0 批 3 iter-4 C109 Esc 分层插入网页剪藏对话框（importDialog 之后 lightbox 之前——
 *   工具对话框族段末 DESIGN §11（importDialog 同「外部数据入库」语义；lightbox 展示族不
 *   穿插）+ 插位理由登记；模态入 overlayOpen 名单 19→20——C-19 模块级信号源裁定承接
 *   App.tsx isClipDialogOpen() 消费）；任务锁：抓取/保存运行中不关（importDialog/
 *   backupDialog「锁定」族先例同口径——closeClipDialog busy 内部 no-op + 层消费语义
 *   renameConfirm 先例）；Esc = 取消/关闭语义；开合态经 lib/clip-dialog 信号源（aiReplaceConfirm
 *   同族——状态直持非注册即开态）；四处同步义务①头注（本行 + 序表注释）②closeTopLayer
 *   实现插位本文件承载③overlayOpen 名单增项（App.tsx——clipDialog 一枚）④DESIGN §11 序表
 *   摘录编排者侧同步。
 * → 0.20.0 批 4 iter-5 C106 Esc 分层插入笔记密钥对话框（clipDialog 之后 lightbox 之前——
 *   工具对话框族段末新插位 system-design §5.5 verbatim：importDialog → clipDialog →
 *   noteKeyDialog → lightbox；模态入 overlayOpen 名单 20→21——C-19 模块级信号源裁定承接
 *   App.tsx isNoteKeyDialogOpen() 消费——钉碰撞模板第六实例候选 L49 预登记在册）；任务锁：
 *   密钥处理中不关（clipDialog/importDialog「锁定」族先例同口径——closeNoteKeyDialog busy
 *   内部 no-op + 层消费语义 renameConfirm 先例）；Esc = 取消/关闭语义（零写面）；开合态经
 *   lib/note-key-dialog 信号源（clip-dialog 同族——状态直持非注册即开态；NoteKeyDialog
 *   组件施工轮承载）；四处同步义务①头注（本行 + 序表注释）②closeTopLayer 实现插位本文件
 *   承载③overlayOpen 名单增项（App.tsx——noteKeyDialog 一枚）④DESIGN §11 序表摘录编排者侧同步。
 * → 0.24.0 expert-team-22 iter-3 U03 Esc 分层插入溢出菜单（浮层组末 selectionAi 之后、焦点
 *   模式之前——菜单类瞬态面同族段语义链 slashMenu/selectionAi 同纪律；Path A 模态受控终裁
 *   DESIGN §3.5——overlayOpen 名单 21→22；零任务锁（OverflowMenu 零写面——hitsPreview/
 *   slashMenu 同口径 Esc 即关）；Esc = 关闭 + 焦点回还「更多」钮（ViewerEditor 注册通道
 *   承载）；开合态经 lib/overflow-menu 信号源——注册即开态（related-panel 同族）；四处同步
 *   义务①信号源 lib/overflow-menu 新建注册即开态②App.tsx overlayOpen 名单增项
 *   （isOverflowMenuOpen 一枚——keydown 时刻 plain 读取零订阅）③closeTopLayer 实现插位
 *   本文件承载（头注本行 + 序表注释）④shortcuts.test :1145 计数钉受控更新 22 + :1128
 *   标题链登记（期望值溯源 spec §5 契约面——反作弊禁④纪律同轮原子）。
 * → expert-team-27 it1 v0.37.0 CR-08 Esc 分层插入通用确认对话框（浮层组首插位——通用确认面
 *   可浮于任意流程（设置/备份/模板等皆可 raise）层序必须最顶；overlayOpen 名单 23→24——
 *   C-19 模块级信号源裁定承接 App.tsx isConfirmDialogOpen() 消费；Esc/遮罩 = 取消语义
 *   resolveConfirm(false)；四处同步义务①头注（本行 + 序表注释）②closeTopLayer 实现插位
 *   本文件承载③overlayOpen 名单增项（App.tsx——isConfirmDialogOpen 一枚）④shortcuts.test
 *   计数钉受控更新 23→24（期望值溯源 it1 PRD 唯一增量 = 通用确认对话框；反作弊禁④纪律同轮原子）。
 * → expert-team-27 it2 v0.38.0 CR-04 Esc 分层插入关于对话框（settingsOpen 之前插位——主入口
 *   在设置面「关于」分区（SettingsDialog about-entry 按钮），关于面浮于设置面之上：Esc 先关
 *   关于再关设置（上层先关语义链）；确认对话框保持浮层组首零扰动（CR-08 通用确认面可浮于
 *   任意流程既有裁定不动）；overlayOpen 名单 24→25——C-19 模块级信号源裁定承接 App.tsx
 *   isAboutDialogOpen() 消费；零任务锁纯浏览面 Esc 即关（recallDialog 零锁族同口径）；四处同步
 *   义务①头注（本行 + 序表注释）②closeTopLayer 实现插位本文件承载③overlayOpen 名单增项
 *   （App.tsx——isAboutDialogOpen 一枚）④shortcuts.test 计数钉受控更新 24→25 + batch6 canary
 *   :144 期望串同轮同步（C106 同类第七实例登记；期望值溯源 it2 PRD 唯一增量 = 关于对话框）。
 */
import { closeBackupDialog, closeCaptureOverlay, closeExportDialog, closeHitsPreview, closeImportDialog, closeInNoteFind, closeLightbox, closeMergeConfirm, closeRenameConfirm, closeSyncPanel, closeTagColorPicker, closeTagDialog, closeTagManageDialog, closeUnsavedChanges, openCaptureOverlay, openDailyNote, openInNoteFind, run, store, toggleFocusMode } from '../state/store';
import { ShortcutRegistry, type ShortcutDef } from './shortcuts';
import { tryCloseAiPanel } from './ai-view-state';
import { tryCloseAiReplaceConfirm, tryCloseSelectionAi } from './selection-ai';
import { isClipDialogOpen, tryCloseClipDialog } from './clip-dialog';
import { isNoteKeyDialogOpen, tryCloseNoteKeyDialog } from './note-key-dialog';
import { isRecallDialogOpen, tryCloseRecallDialog } from './recall-dialog';
// CR-08 通用确认对话框（expert-team-27 it1 v0.37.0——closeTopLayer 浮层组首插位消费面）
import { isConfirmDialogOpen, resolveConfirm } from './confirm-dialog';
// 关于对话框（expert-team-27 it2 v0.38.0 CR-04——closeTopLayer settingsOpen 之前插位消费面）
import { tryCloseAboutDialog } from './about-dialog';
import { isDraftDirty } from './draft-guard';
import { tryCloseRelatedPanel } from './related-panel';
import { tryCloseSlashMenu } from './slash-menu';
import { tryCloseOverflowMenu } from './overflow-menu';

/**
 * Esc 分层处理器（单一事实源：注册表动作 overlay.close；设计 1.5.5 固定层序 + 批次 2 C20 焦点层插入
 * + 批次 3 T03 模板对话框层插入 + 批次 3 T05 高级过滤面板层插入 + 批次 4 T01 备份对话框层插入
 * + 批次 4 T02 导入对话框层插入，关闭即止）：
 * 浮层（固定层序取最上层一个）→ 焦点模式（0.9.0 C20，OQ4 裁定）→ 编辑态退出 → 搜索态清空。
 * 浮层组件不得再添加自己的 window 级 Esc 监听（共享约定），Esc 关闭只走这一个入口；
 * 焦点模式不进 overlayOpen 口径（非浮层：浮层可在焦点模式上打开，Esc 仍按层序先关浮层）。
 * 完整终态序表（0.14.0 批次 3 T02 位移后——设计 D6/§8；批次 5-2 四层插入 + C62 色板组末；
 * 0.17.0 批 1 C88 relatedPanel 插位；0.18.0 批 2 C108 slashMenu 组末插位；0.19.0 批 3 C95
 * aiPanel hitsPreview 后插位；0.19.0 批 3 iter-4 C109 clipDialog importDialog 后插位；
 * 0.20.0 批 4 iter-5 C106 noteKeyDialog clipDialog 后插位；0.24.0 expert-team-22 iter-3
 * U03 overflowMenu selectionAi 后插位；expert-team-25 it2 recallDialog noteKeyDialog 后
 * 插位）：
 * 浮层（commandPalette → quickSwitcher → shortcutHelp → aboutDialog（expert-team-27 it2
 * v0.38.0 CR-04 插位——settingsOpen 之前：主入口在设置面「关于」分区，关于面浮于设置面
 * 之上上层先关；零任务锁 Esc 即关——overlayOpen 名单第 25 项）→ settings → syncPanel → linkCollector →
 * videoSaver → exportDialog（锁定）→ tagDialog（锁定）→ templateDialog → advancedFilter →
 * backupDialog（锁定）→ importDialog（锁定）→ clipDialog（锁定——C109 iter-4 工具对话框族段末
 * 新插位：importDialog 之后 lightbox 之前）→ noteKeyDialog（锁定——C106 iter-5 工具对话框族段末
 * 新插位：clipDialog 之后 lightbox 之前，DESIGN §5.5 verbatim）→ recallDialog（expert-team-25 it2 v0.32.0 工具对话框族段末新插位：noteKeyDialog 之后 lightbox 之前；零任务锁 Esc 即关——overlayOpen 名单第 23 项）→ lightbox →
 * inNoteFind（非模态，不入 overlayOpen）→ hitsPreview（非模态，C48）→
 * aiPanel（非模态，C95——阅读区会话浮层族；关闭 = 互斥组第六成员语义 + 焦点回还「AI」按钮）→
 * relatedPanel（非模态，C88——阅读区会话浮层族；关闭 = 互斥组语义 + 焦点回还「相关」按钮）→
 * captureOverlay（非模态，C44）→ unsavedChanges → tagsManage（锁定：执行中不关；
 * 与 tagColorPicker 同开态前置专检：先关色板留对话框——C62/D6 修复）→
 * renameConfirm（C43，锁定：执行中不关）→ mergeConfirm（0.16.0 批次 5 T10 C73 插入，锁定：
 * 执行中不关——确认框族相邻）→ aiReplaceConfirm（0.19.0 批 3 C96 插入，锁定：写入运行中
 * 不关——确认框族相邻 DESIGN §11；模态入 overlayOpen 名单 18→19 信号源消费）→
 * tagColorPicker（非模态，C46——浮层组末：
 * 侧栏色板与其他层同开先关上层））→ slashMenu（非模态，C108——编辑态作用域浮层组末新插位：
 * Esc 先关菜单再触发编辑态脏检查，DESIGN §5.9/§10）→ selectionAi（非模态，0.19.0 批 3
 * C96——浮层组末 slashMenu 之后焦点模式之前：菜单类瞬态面同族段；phase-aware 关闭
 * DESIGN §3.2/§3.4）→ overflowMenu（非模态，0.24.0 expert-team-22 iter-3 U03——浮层组末
 * selectionAi 之后焦点模式之前：菜单类瞬态面同族段语义链；Path A 模态受控 DESIGN §3.5——
 * overlayOpen 名单第 22 项；零任务锁 Esc 即关 + 焦点回还「更多」钮）→ 焦点模式 → 编辑态 → 搜索态。
 */
function closeTopLayer(): void {
  const s = store.getSnapshot();
  // ---- CR-08 通用确认对话框（expert-team-27 it1 v0.37.0——浮层组首插位：通用确认面可浮于
  // 任意流程之上层序必须最顶；Esc/遮罩 = 取消语义 resolveConfirm(false)——四处同步义务②）----
  if (isConfirmDialogOpen()) {
    resolveConfirm(false);
    return;
  }
  // ---- 浮层（固定层序取最上层一个，关闭即止）----
  if (s.commandPaletteOpen) {
    store.set({ commandPaletteOpen: false });
    return;
  }
  if (s.quickSwitcherOpen) {
    store.set({ quickSwitcherOpen: false });
    return;
  }
  if (s.shortcutHelpOpen) {
    store.set({ shortcutHelpOpen: false });
    return;
  }
  // ---- 关于对话框（expert-team-27 it2 v0.38.0 CR-04 插入层：settingsOpen 之前插位——主入口
  // 在设置面「关于」分区（about-entry 按钮），关于面浮于设置面之上：Esc 先关关于再关设置
  // （上层先关语义链）；确认对话框浮层组首零扰动（CR-08 既有裁定不动）；零任务锁纯浏览面
  // Esc 即关（recallDialog 零锁族同口径）；overlayOpen 名单第 25 项——C-19 模块级信号源
  // 裁定承接（lib/about-dialog 状态直持——recall-dialog 同族；App.tsx isAboutDialogOpen()
  // 消费）；四处同步义务② ----
  if (tryCloseAboutDialog()) {
    return;
  }
  if (s.settingsOpen) {
    store.set({ settingsOpen: false });
    return;
  }
  if (s.syncPanelOpen) {
    closeSyncPanel();
    return;
  }
  if (s.linkCollectorOpen) {
    store.set({ linkCollectorOpen: false });
    return;
  }
  if (s.videoSaverOpen) {
    store.set({ videoSaverOpen: false });
    return;
  }
  if (s.exportDialogOpen) {
    closeExportDialog(); // 经动作关闭：保留执行期锁定语义（0.7.0 裁定）
    return;
  }
  if (s.tagDialogMode !== null) {
    closeTagDialog(); // 同上：锁定语义保留
    return;
  }
  // ---- 模板对话框（0.10.0 批次 3 C04 插入层：设计 §8 固定序表同步——
  // 浮层（… tagDialog → templateDialog）→ 焦点模式 → 编辑态 → 搜索态）----
  if (s.templateDialogOpen) {
    store.set({ templateDialogOpen: false });
    return;
  }
  // ---- 高级过滤面板（0.10.0 批次 3 C28 插入层：设计 §8 最终固定序表同步——
  // 浮层（… templateDialog → advancedFilter）→ 焦点模式 → 编辑态 → 搜索态）----
  if (s.advancedFilterOpen) {
    store.set({ advancedFilterOpen: false });
    return;
  }
  // ---- 备份对话框（0.11.0 批次 4 T01 插入层：设计 §8 固定序表同步——
  // 浮层（… advancedFilter → backupDialog）→ 焦点模式 → 编辑态 → 搜索态；
  // 经动作关闭：保留任务锁语义（运行中不关，取消只能经【取消】按钮）----
  if (s.backupDialogOpen) {
    closeBackupDialog();
    return;
  }
  // ---- 导入对话框（0.11.0 批次 4 T02 插入层：设计 §8 最终固定序表同步——
  // 浮层（… backupDialog → importDialog）→ 焦点模式 → 编辑态 → 搜索态；
  // 经动作关闭：保留任务锁语义（运行中不关，取消只能经【取消】按钮）----
  if (s.importDialogOpen) {
    closeImportDialog();
    return;
  }
  // ---- 网页剪藏对话框（0.19.0 批 3 iter-4 C109 插入层：DESIGN §11——浮层（… backupDialog →
  // importDialog → clipDialog）→ lightbox → …；工具对话框族段末（importDialog 同「外部数据
  // 入库」语义，lightbox 展示族不穿插）+ 任务锁纪律；模态入 overlayOpen 名单 19→20——C-19
  // 模块级信号源裁定承接（lib/clip-dialog 状态直持——aiReplaceConfirm 同族；App.tsx
  // isClipDialogOpen() 消费）；任务锁：抓取/保存运行中不关（closeClipDialog busy 内部
  // no-op——importDialog/backupDialog 同纪律；层消费语义 renameConfirm 同口径）；
  // Esc = 取消/关闭语义 ----
  if (isClipDialogOpen()) {
    tryCloseClipDialog();
    return;
  }
  // ---- 笔记密钥对话框（0.20.0 批 4 iter-5 C106 插入层：DESIGN §5.5——浮层（… backupDialog →
  // importDialog → clipDialog → noteKeyDialog）→ lightbox → …；工具对话框族段末新插位
  // （clipDialog 同族段——密钥输入敏感操作确认语义，lightbox 展示族不穿插）+ 任务锁纪律；
  // 模态入 overlayOpen 名单 20→21——C-19 模块级信号源裁定承接（lib/note-key-dialog 状态直持
  // ——clip-dialog 同族；App.tsx isNoteKeyDialogOpen() 消费）；任务锁：密钥处理中不关
  // （closeNoteKeyDialog busy 内部 no-op——clipDialog/importDialog 同纪律；层消费语义
  // renameConfirm 同口径）；Esc = 取消/关闭语义（零写面）----
  if (isNoteKeyDialogOpen()) {
    tryCloseNoteKeyDialog();
    return;
  }
  // ---- 回顾面板（expert-team-25 it2 v0.32.0 插入层：浮层（… importDialog → clipDialog →
  // noteKeyDialog → recallDialog）→ lightbox → …；工具对话框族段末新插位（noteKeyDialog
  // 同族段——纯浏览面零任务锁 Esc 即关，lightbox 展示族不穿插）；overlayOpen 名单 22→23——
  // C-19 模块级信号源裁定承接（lib/recall-dialog 状态直持——clip-dialog 同族；App.tsx
  // isRecallDialogOpen() 消费）；Esc = 关闭语义 ----
  if (isRecallDialogOpen()) {
    tryCloseRecallDialog();
    return;
  }
  // ---- 图片放大浮层（0.12.0 批次 5-1 T02 插入层：设计 §8 序表同步——
  // 浮层（… backupDialog → importDialog → lightbox）→ 焦点模式 → 编辑态 → 搜索态）----
  if (s.lightboxSrc !== null) {
    closeLightbox();
    return;
  }
  // ---- 文内搜索栏（0.12.0 批次 5-1 T05 插入层：设计 §8 序表同步——
  // 浮层（… importDialog → lightbox → inNoteFind）→ 焦点模式 → 编辑态 → 搜索态；
  // 非模态不入 overlayOpen 名单（D1 定夺）；经动作关闭 = 关 + 重置查询/current）----
  if (s.inNoteFindOpen) {
    closeInNoteFind();
    return;
  }
  // ---- 命中预览面板（0.13.0 批次 5-2 C48 插入层：设计 D6/§8 序表同步——
  // 浮层（… inNoteFind → hitsPreview）→ unsavedChanges → …；阅读区会话浮层族；
  // 非模态不入 overlayOpen；无执行态、Esc 即关；与面板 U+2715 关闭按钮（批 2 iter-1g 迁 Icon x）双入口）----
  if (s.hitsOpen) {
    closeHitsPreview();
    return;
  }
  // ---- AI 问答面板（0.19.0 批 3 C95 插入层：DESIGN §2.1 序表 D7 插位——
  // 浮层（… inNoteFind → hitsPreview → aiPanel → relatedPanel）→ captureOverlay → …；
  // 阅读区会话浮层族（hitsPreview/relatedPanel 同族）；非模态不入 overlayOpen（relatedPanel
  // 先例）；无执行态、Esc 即关；关闭 = 互斥组第六成员语义（开一必关其余）+ 焦点回还「AI」
  // 按钮（DESIGN §2.5）。开合态组件本地瞬态（store.ts 零触碰——C83/C88 先例）：经
  // lib/ai-view-state 信号源读开态（ViewerEditor 仅面板打开期间注册关闭通道——注册即开态；
  // relatedPanel 同族模式）----
  if (tryCloseAiPanel()) {
    return;
  }
  // ---- 相关笔记面板（0.17.0 批次 1 C88 插入层：DESIGN §4.5/§7 序表——
  // 浮层（… inNoteFind → hitsPreview → relatedPanel）→ captureOverlay → unsavedChanges → …；
  // 阅读区会话浮层族（hitsPreview 同族）；非模态不入 overlayOpen（inNoteFind 先例）；
  // 无执行态、Esc 即关；关闭 = 互斥组第五成员语义（开一必关其余）+ 焦点回还「相关」按钮
  // （§4.6 P1 零顺延）。开合态组件本地瞬态（store.ts 零触碰——C83 先例）：经 lib/related-panel
  // 信号源读开态（ViewerEditor 仅打开期间注册关闭通道——注册即开态；attributes-toggle 同族模式）----
  if (tryCloseRelatedPanel()) {
    return;
  }
  // ---- 快速收集输入浮层（0.13.0 批次 5-2 C44 插入层：设计 D6/§8 序表同步——
  // 浮层（… hitsPreview → captureOverlay）→ unsavedChanges → …；输入型会话浮层族段末；
  // 非模态不入 overlayOpen；无执行态、Esc 即关；输入框聚焦态 Esc 经注册表放行命中本层）----
  if (s.captureOverlayOpen) {
    closeCaptureOverlay();
    return;
  }
  // ---- 未保存更改确认框（0.12.0 批次 5-1 T07 插入层：设计 §8 序表同步——
  // 浮层（… lightbox → inNoteFind → unsavedChanges）→ 焦点模式 → 编辑态 → 搜索态；
  // 框自身 Esc = 「取消」语义（关框留编辑态；经动作关闭——意图随框清除）----
  if (s.unsavedChangesOpen) {
    closeUnsavedChanges();
    return;
  }
  // ---- 标签管理对话框 + 色板同开态前置专检（C62/D6 修复）：Sidebar 条件卸载（tagManageOpen
  // 期间不渲染）保证同开态色板必为对话框自身副本，局部提层 z102 视觉恒在 z100 对话框之上——
  // 先关上层色板留对话框（管理会话不丢），第二次 Esc 经下方 tagsManage 检查关框（任务锁
  // 语义不变）；侧栏色板与其他 z100 对话框同开不受影响（tagManageOpen 为假不落本专检，
  // 那些层检查仍在组末色板检查之前——先关对话框正确）----
  if (s.tagManageOpen && s.tagColorPickerTag !== null) {
    closeTagColorPicker();
    return;
  }
  // ---- 标签管理对话框（0.12.0 批次 5-1 T08 插入层：设计 §8 最终序表同步——
  // 浮层（… unsavedChanges → tagsManage）→ 焦点模式 → 编辑态 → 搜索态；
  // 经动作关闭：保留任务锁语义（运行中不关，取消只能经对话框自身按钮）----
  if (s.tagManageOpen) {
    closeTagManageDialog();
    return;
  }
  // ---- 重命名确认框（0.13.0 批次 5-2 C43 插入层：设计 D6/§8 终态序表——
  // 浮层（… tagsManage → renameConfirm）→ 焦点模式 → 编辑态 → 搜索态（PRD 明示插入位）；
  // 经动作关闭：保留任务锁语义（执行中不关，取消只能经对话框按钮终态后）；
  // 二次 Esc 关框后落编辑态分支（脏检查 → unsavedChanges——链路自然正确，D6）----
  if (s.renameConfirm !== null) {
    closeRenameConfirm();
    return;
  }
  // ---- 合并确认对话框（0.16.0 批次 5 T10 C73 插入层：设计 D7⑥——浮层（… tagsManage →
  // renameConfirm → mergeConfirm）→ 焦点模式 → 编辑态 → 搜索态（确认框族相邻——PRD 建议位采纳）；
  // 经动作关闭：保留任务锁语义（执行中不关，取消只能经对话框按钮终态后）----
  if (s.mergeConfirm !== null) {
    closeMergeConfirm();
    return;
  }
  // ---- C96 替换选区确认框（0.19.0 批 3 iter-3 插入层：DESIGN §11——浮层（… mergeConfirm →
  // aiReplaceConfirm → tagColorPicker）→ 焦点模式 → …；确认框族相邻（renameConfirm/mergeConfirm
  // 同族）+ 色板组末语义零扰动；模态入 overlayOpen 名单 18→19——C-19 模块级信号源裁定承接
  // （App.tsx isAiReplaceConfirmOpen() 消费——本块经信号源 tryClose 承载，store 零触达）；
  // 任务锁：写入运行中不关（closeReplaceConfirm running 内部 no-op——层消费语义 renameConfirm
  // 同口径）；Esc = 取消语义 ----
  if (tryCloseAiReplaceConfirm()) {
    return;
  }
  // ---- 标签色板浮卡（0.13.0 批次 5-2 C46 插入层；0.14.0 批次 3 C62/D6 移至浮层组末——
  // 浮层（… tagsManage → renameConfirm → tagColorPicker）→ 焦点模式 → …；tagManage 同开态
  // 已由前置专检处理（先关色板留对话框——C62/D6 修复）——本检查承接侧栏色板与其他层同开：
  // 那些层检查在前先关（z100 对话框视觉恒在 z44/45 色板之上），无色板上层时 Esc 即关；
  // 非模态不入 overlayOpen（inNoteFind 先例）；无执行态、Esc 即关）----
  if (s.tagColorPickerTag !== null) {
    closeTagColorPicker();
    return;
  }
  // ---- 模板斜杠菜单（0.18.0 批 2 C108 插入层：DESIGN §5.9/§10 组末新插位——tagColorPicker 之后、
  // 终态三段（焦点模式/编辑态/搜索态）之前；编辑态作用域非模态浮层不入 overlayOpen（inNoteFind 先例）；
  // 无执行态、Esc 即关（hitsPreview 同口径）——「Esc 先关菜单再触发编辑态脏检查」前插语义；
  // 开合态经 lib/slash-menu 信号源（注册即开态——closeTopLayer 零 store 触达面，C88 relatedPanel 同族）----
  if (tryCloseSlashMenu()) {
    return;
  }
  // ---- C96 选区 AI 浮层（0.19.0 批 3 iter-3 插入层：DESIGN §3.2/§3.4/§11——浮层组末
  // slashMenu 之后、焦点模式之前；菜单类瞬态面组末（slashMenu 同族段——「Esc 先关菜单再
  // 触发焦点/编辑态」语义链零扰动）；非模态不入 overlayOpen（slashMenu 同办）；phase-aware
  // 关闭（SelectionAi 注册通道承载）：菜单态 Esc 关菜单选区保留 / 结果态 Esc 关卡 /
  // 自定义输入态 Esc 回菜单清空输入（system-design §3.4「输入态 Esc 放行」注册表单一
  // 入口——组件零自拦截共享约定）；处理中关闭 = 取消在途流（资源诚实登记裁定）；
  // 开合态经 lib/selection-ai 信号源（注册即开态——closeTopLayer 零 store 触达面）----
  if (tryCloseSelectionAi()) {
    return;
  }
  // ---- U03 溢出菜单（0.24.0 expert-team-22 iter-3 插入层：DESIGN §3.5 Path A 模态受控终裁——
  // 浮层组末 selectionAi 之后、焦点模式之前；菜单类瞬态面组末（slashMenu/selectionAi 同族段——
  // 「Esc 先关菜单再触发焦点/编辑态」语义链零扰动）；Path A：overlayOpen 名单第 22 项
  // （App.tsx isOverflowMenuOpen() 消费——键盘抑制真增益）；零任务锁（OverflowMenu 零写面——
  // hitsPreview/slashMenu 同口径 Esc 即关）；Esc = 关闭 + 焦点回还「更多」钮（ViewerEditor
  // onRequestOverflowMenuClose 注册通道承载——closeOverflowMenu 全路径统一触发）；开合态经
  // lib/overflow-menu 信号源（注册即开态——closeTopLayer 零 store 触达面）----
  if (tryCloseOverflowMenu()) {
    return;
  }
  // ---- 焦点模式（0.9.0 批次 2 C20 插入层：浮层 → 焦点 → 编辑态 → 搜索态，OQ4 裁定；设计 §8 固定序表同步）----
  if (s.focusMode) {
    store.set({ focusMode: false });
    return;
  }
  // ---- 编辑态退出（迁移自 MarkdownEditor 原 window 监听行为；批次 5-1 T07 脏检查扩展——
  // 脏 → 打开确认框（intent=cancelEditing，OQ2 已批准的行为变更）；非脏 → 现状行为零回归）----
  if (s.editing) {
    if (isDraftDirty(s.editorBaseline, s.editorDraft)) {
      store.set({ unsavedChangesOpen: true, unsavedPendingIntent: { kind: 'cancelEditing' } });
      return;
    }
    store.set({ editing: false });
    return;
  }
  // ---- 搜索态清空（SearchBar 输入框内 Esc 为组件级行为，与此天然幂等）----
  if (s.searchQuery !== '' || s.searchHits !== null) {
    store.set({ searchHits: null, searchQuery: '' });
  }
}

/** 构建首期命令表（每次调用返回新数组；动作闭包经 store.getSnapshot() 读最新状态） */
export function buildShortcutTable(): ShortcutDef[] {
  return [
    {
      id: 'search.focus',
      keys: 'mod+f', // T03 起：Ctrl/Cmd+K 让位命令面板（palette.open），聚焦搜索框迁 mod+f
      label: '文内搜索 / 聚焦搜索框',
      category: '导航',
      // 批次 5-1 T05（OQ1 代理裁定，D1 定夺）：同键两义 run 内分派——不加 when 守卫
      //（when 为假会整体拦截命令，连现状兜底路径也失去；分支式分派两态皆可达、既有命令零回归）：
      // 快照有选中笔记且非编辑态 → 打开文内搜索栏（Typora/Obsidian/浏览器心智：笔记在场页内查找优先）；
      // 无选中或编辑态 → 维持现状（searchFocusTick 递增聚焦全局搜索框，SearchBar 消费不变）。
      // 编辑态文内搜索列 P1 不做（D2）。
      run: () => {
        const s = store.getSnapshot();
        if (s.selectedId !== null && !s.editing) {
          openInNoteFind();
          return;
        }
        const tick = s.searchFocusTick;
        store.set({ searchFocusTick: tick + 1 });
      }
    },
    {
      id: 'editor.save',
      keys: 'mod+s',
      label: '保存当前编辑',
      category: '编辑',
      when: () => store.getSnapshot().editing === true,
      run: () => {
        // MarkdownEditor 监听 tick 调 doSave（CONFLICT 确认流保留在组件内）
        const tick = store.getSnapshot().editorSaveTick;
        store.set({ editorSaveTick: tick + 1 });
      }
    },
    {
      id: 'overlay.close',
      keys: 'esc',
      label: '关闭浮层/对话框（含备份与恢复/导入/网页剪藏/笔记密钥/图片放大/标签管理/重命名确认）/文内搜索栏/命中预览/AI 问答面板/相关笔记面板/快速收集/未保存更改确认框 / 过滤面板 / 标签色板 / 模板斜杠菜单 / 选区 AI 菜单 / 替换选区确认 / 退出焦点模式 / 退出编辑 / 清空搜索',
      category: '其他',
      run: closeTopLayer
    },
    {
      id: 'help.open',
      keys: '?',
      label: '快捷键帮助',
      category: '其他',
      run: () => {
        store.set({ shortcutHelpOpen: true });
      }
    },
    {
      id: 'palette.open',
      keys: 'mod+k', // T03 接管 Ctrl/Cmd+K（PRD §6-1 裁定）
      label: '打开命令面板',
      category: '面板',
      run: () => {
        // 互斥由打开动作显式保证：开一个必关另一个
        store.set({ commandPaletteOpen: true, quickSwitcherOpen: false });
      }
    },
    {
      id: 'switcher.open',
      keys: 'mod+o', // T04：快速切换器（仅笔记直达）
      label: '打开快速切换器',
      category: '导航',
      run: () => {
        store.set({ quickSwitcherOpen: true, commandPaletteOpen: false });
      }
    },
    {
      id: 'focus.toggle',
      keys: 'mod+e', // 批次 2 C20：与既有 k/o/f/s/?/Esc 无冲突（注册表冲突检测开发期钉死）
      label: '切换焦点模式',
      category: '导航',
      // when 守卫（设计 1.6）：有选中 && 非编辑态 && 无批量任务运行；总开关关时经 match 第 1 步静默失效
      when: () => {
        const s = store.getSnapshot();
        return s.selected !== null && !s.editing && s.bulkProgress === null;
      },
      run: () => {
        toggleFocusMode();
      }
    },
    {
      id: 'daily.open',
      keys: 'mod+d', // 批次 5-1 T09：与既有 k/o/f/s/e/?/Esc 均不撞（OQ4 代理裁定 P1 做；注册冲突检测开发期钉死）
      label: '每日笔记',
      category: '导航',
      // 与命令面板 note.daily 动作同语义：今日笔记存在则打开、不存在则新建并进编辑态（幂等）
      run: () => {
        void run(openDailyNote);
      }
    },
    {
      id: 'capture.open',
      keys: 'mod+j', // 批次 5-2 T08（C44）：注册表 8→9 命令——mod+j 未占用核实无误（k/o/f/s/e/d/?/Esc 均不撞）；冲突检测单测钉死
      label: '快速收集',
      category: '导航',
      // 无 when 守卫：编辑态亦可唤起（后台追加语义天然兼容——浮层与主界面并存）；
      // 输入态 mod 组合放行既有判定覆盖；已开 no-op（openCaptureOverlay 内守卫）
      run: () => {
        openCaptureOverlay();
      }
    }
  ];
}

/** 全局单例注册表（App 接线与帮助面板消费；构建即注册，冲突在开发期暴露） */
export const shortcutRegistry = new ShortcutRegistry();
for (const def of buildShortcutTable()) {
  shortcutRegistry.register(def);
}

// ---- C122 kbd 徽章数据源（0.21.0 expert-team-21 易用性专项 iter-1——system-design §1.7①
// 落位裁定 = shortcut-table.ts 同域新导出：注册表域内聚（映射本质 = 注册表侧与动作侧跨域
// 关系）；commands.ts 44 动作表零触碰 = iter-4 view.split 同文件碰撞规避（串行纪律红利）；
// shortcut-table.test 守护面零触碰——新导出 additive 纪律；九枚注册面零增量——shortcuts
// 131 例受保护基线零触） ----

/** palette 动作 id → 注册表绑定 id 跨域映射（四枚——DESIGN §2.3① 语义映射表逐字承接：
 *  注册表 id 空间与 palette 动作 id 空间（commands.ts 44 枚）非同构，仅 help.open 同 id
 *  重合；其余三枚跨 id 映射；append-only 常量表——零注册表增量） */
const ACTION_BINDING_MAP: ReadonlyMap<string, string> = new Map([
  ['help.open', 'help.open'],
  ['view.focus', 'focus.toggle'],
  ['note.daily', 'daily.open'],
  ['note.capture', 'capture.open']
]);

/** palette 动作 id → 键位绑定查询（C122——CommandPalette renderRow 徽章消费面；无绑定返回
 *  null = 防通胀纪律①「有绑定者显徽章/无绑定者零渲染」数据面——假徽章禁令；keys 文本经
 *  formatCombo 单一来源消费（零手写键位字符串——纪律③）；表-注册表失配防御 = null
 *  （九枚单源 buildShortcutTable 同构不变面） */
export function actionBindingFor(paletteActionId: string): { keys: string } | null {
  const registryId = ACTION_BINDING_MAP.get(paletteActionId);
  if (registryId === undefined) return null;
  const def = shortcutRegistry.list().find((d) => d.id === registryId);
  return def === undefined ? null : { keys: def.keys };
}