/**
 * 应用根组件：三栏布局（侧栏过滤 / 条目列表 / 阅读编辑区）+ 顶栏 + 状态栏。
 * 启动时加载配置、笔记、标签、MCP 状态与同步总览；订阅同步进度推送。
 * 顶栏思源入口：「推送到思源」一次点击直达预检（P0-24）、「从思源拉取」打开拉取范围；
 * 右侧状态点显示上次结果摘要与进行中进度。
 */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { kb } from './api/kb';
import type { SyncOverview, SyncProgress } from '../shared/types';
import { PREFS_VERSION, SUMMARY_FAIL_MARKER_NOTE, SUMMARY_FAIL_MARKER_VAULT } from '../shared/constants';
import {
  createBlankNote,
  handleBulkProgress,
  handleVideoProgress,
  handleWindowCloseRequest,
  openSyncPanel,
  refreshNotes,
  refreshSyncOverview,
  run,
  store,
  useApp
} from './state/store';
import type { ShortcutContext } from './lib/shortcuts';
import { shortcutRegistry } from './lib/shortcut-table';
import { gateSiyuan } from './lib/siyuan-gate';
import { autoBackupStatus, backupReminderText } from './lib/backup-status';
import { routeAiStreamEvent } from './lib/ai-view-state';
import { isAiReplaceConfirmOpen, routeSelectionAiEvent, useAiReplaceConfirmState } from './lib/selection-ai';
// C109 网页剪藏（0.19.0 批 3 iter-4——开合态/任务锁模块级信号源；C-19 裁定 aiReplaceConfirm 同族承接）
import { isClipDialogOpen, useClipDialogState } from './lib/clip-dialog';
// C106 笔记密钥对话框（0.20.0 批 4 iter-5——开合态/模式/任务锁模块级信号源；C-19 裁定
// clipDialog 同族承接；NoteKeyDialog 组件施工轮承载——overlayOpen 名单消费面本轮在位）
import { isNoteKeyDialogOpen, useNoteKeyDialogState } from './lib/note-key-dialog';
// U03 溢出菜单（0.24.0 expert-team-22 iter-3——开合态/分组描述符/锚定模块级信号源；C-19
// 裁定承接 note-key-dialog 同族——overlayOpen 名单第 22 项 keydown 时刻 plain 读取消费面 +
// 挂载区尾挂载条件同源 useOverflowMenuState）
import { isOverflowMenuOpen, useOverflowMenuState } from './lib/overflow-menu';
// 回顾面板（expert-team-25 it2 v0.32.0——开合态模块级信号源；C-19 裁定承接 note-key-dialog
// 同族——overlayOpen 名单第 23 项 keydown 时刻 plain 读取消费面 + 挂载条件同源
// useRecallDialogState；零任务锁纯浏览面）
import { isRecallDialogOpen, useRecallDialogState } from './lib/recall-dialog';
// CR-08 通用确认对话框（expert-team-27 it1 v0.37.0——生产面 window.confirm 家族模态化；
// C-19 裁定承接 recall-dialog 同族——overlayOpen 名单第 24 项 keydown 时刻 plain 读取消费面 +
// 挂载条件同源 useConfirmDialogState）
import { isConfirmDialogOpen, useConfirmDialogState } from './lib/confirm-dialog';
// 关于对话框（expert-team-27 it2 v0.38.0 CR-04——版本号/隐私政策/第三方声明面；C-19 裁定
// 承接 recall-dialog 同族——overlayOpen 名单第 25 项 keydown 时刻 plain 读取消费面 +
// 挂载条件同源 useAboutDialogState；零任务锁纯浏览面）
import { isAboutDialogOpen, useAboutDialogState } from './lib/about-dialog';
// C99 标签会话镜像 + split 编排（0.21.0 expert-team-21 iter-4——system-design §4.4：右区双 pane
// 容器唯一订阅点 useTabState().split + 挂载镜像同步 setSplitInSession(getViewState().split)；
// lib→组件方向 = 消费合法（view-state setSplitEnabled 同族消费面先例））
import { setSplitInSession, useTabState } from './lib/tab-state';
import { getViewState } from './lib/view-state';
import { Sidebar } from './components/Sidebar';
import { ItemList } from './components/ItemList';
// C99 TabBar 标签条（0.21.0 expert-team-21 iter-4——.app-body 中栏顶部落位，§4.3/DESIGN §5）
import { TabBar } from './components/TabBar';
import { ViewerEditor } from './components/ViewerEditor';
import { PaneBPicker } from './components/PaneBPicker';
import { SplitDivider } from './components/SplitDivider';
import { SearchBar } from './components/SearchBar';
import { BulkActionBar } from './components/BulkActionBar';
import { ExportDialog } from './components/ExportDialog';
import { TagBatchDialog } from './components/TagBatchDialog';
import { LinkCollector } from './components/LinkCollector';
import { VideoSaver } from './components/VideoSaver';
import { SettingsDialog } from './components/SettingsDialog';
import { SiyuanSyncPanel } from './components/SiyuanSyncPanel';
import { ShortcutHelpDialog } from './components/ShortcutHelpDialog';
import { CommandPalette } from './components/CommandPalette';
import { QuickSwitcher } from './components/QuickSwitcher';
import { TemplateDialog } from './components/TemplateDialog';
import { BackupDialog } from './components/BackupDialog';
import { ImportDialog } from './components/ImportDialog';
import { ImageLightbox } from './components/ImageLightbox';
import { UnsavedChangesDialog } from './components/UnsavedChangesDialog';
import { TagManageDialog } from './components/TagManageDialog';
import { QuickCaptureOverlay } from './components/QuickCaptureOverlay';
import { RenameConfirmDialog } from './components/RenameConfirmDialog';
import { MergeConfirmDialog } from './components/MergeConfirmDialog';
import { AiReplaceConfirmDialog } from './components/AiReplaceConfirmDialog';
import { ClipDialog } from './components/ClipDialog';
// C106 笔记密钥对话框组件（0.21.0 expert-team-21 iter-1——R1 死入口修复承载件；DESIGN §1.2）
import { NoteKeyDialog } from './components/NoteKeyDialog';
// 回顾面板组件（expert-team-25 it2 v0.32.0——工具对话框族段末挂载；零 props = 信号源内部读取面）
import { RecallDialog } from './components/RecallDialog';
// CR-08 通用确认对话框组件（expert-team-27 it1 v0.37.0——window.confirm 家族模态化承载件）
import { ConfirmDialog } from './components/ConfirmDialog';
// 关于对话框组件（expert-team-27 it2 v0.38.0 CR-04——CR-15 版本号显示面提前承接；
// 挂载位 = ConfirmDialog 之后（DOM 序在 SettingsDialog 后——同 z100 族 paint 在上））
import { AboutDialog } from './components/AboutDialog';
// U03 溢出菜单组件（0.24.0 expert-team-22 iter-3——纯展示组件；挂载区尾 = DOM 尾 z45 族最上
// paint 层承载 contract-design §2.2 ③；零 props 挂载 = 信号源内部读取面）
import { OverflowMenu } from './components/OverflowMenu';
// L2 持久错误通知（CR-10，expert-team-28 iter-1）：挂载计数 25→26——ErrorNotice 不入
// overlayOpen 名单（无 Esc 层序语义），z-index: 90 结构值豁免登记 tokens.test 断言⑥
import { ErrorNotice } from './components/ErrorNotice';
import { StatusBar } from './components/StatusBar';
// C102 全局收集窗（0.19.0 批 3 iter-5——?mode=capture 分支模式组件；system-design §5.3）
import { CaptureWindow } from './components/CaptureWindow';
import { Icon } from './components/Icon';
// CR-17 窄窗三档（expert-team-28 iter-2）：档位唯一源 lib/breakpoints + useNarrowTier
import { useNarrowTier } from './hooks/useNarrowTier';

/** C102 收集窗模式判定（0.19.0 批 3 iter-5——system-design §5.3 渲染面零构建链改动裁定：
 *  复用同一 renderer bundle + URL query ?mode=capture 分支——location.search 判定；
 *  次级窗口（main/tray-window.ts 工厂 ?mode=capture 加载）挂载独立模式组件；
 *  主窗加载零 query = 恒 false 零回归） */
const IS_CAPTURE_MODE = new URLSearchParams(window.location.search).get('mode') === 'capture';

/** 窄窗披露提示文案（DESIGN §3.6 d1 定稿 verbatim——命令面板入口事实；键位不虚构零虚构；
 *  StatusBar 5s 自清既有机制一次性轻提示——备份轻提示 C58 同族） */
const TOPBAR_NARROW_HINT = '窄窗口下部分按钮已收起，可用命令面板调用全部操作';

/** 焦点是否位于可编辑元素（input/textarea/contenteditable）：输入态裸键拦截规则用（设计 1.5.3） */
function isInInput(el: Element | null): boolean {
  if (el === null) return false;
  const tag = el.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') return true;
  return (el as HTMLElement).isContentEditable === true;
}

/** 首屏数据加载 */
async function bootstrap(): Promise<void> {
  const [config, tags, mcpStatus, overview, prefs] = await Promise.all([
    kb.getConfig(),
    kb.listTags(),
    kb.mcpStatus(),
    kb.siyuanGetOverview().catch(() => null), // 从未同步过时也返回 null，不阻塞首屏
    // 置顶与最近（0.8.0 C25）：失败不阻塞首屏（仿 overview 静默先例），空态兜底
    kb.prefsGet().catch(() => ({ version: PREFS_VERSION, pins: [], recent: [] }))
  ]);
  store.set({ config, tags, mcpStatus, syncOverview: overview, pinnedIds: prefs.pins, recentIds: prefs.recent, ready: true });
  await refreshNotes();
  // 备份轻提示（0.14.0 批次 3 C58，设计 1.6.2/D3）：每次启动至多一次（bootstrap 单次执行天然
  // 达成）；非模态状态栏轻提示不弹窗不打断；lastBackupAt 读本次拉取 prefs 并 ?? null 防御
  //（降级兜底对象缺该字段——tagColors/queries 同款既有缺失，§1.1-⑯）；判定异常 try/catch 静默
  // 不影响既有启动链路
  try {
    const lastBackupAt = (prefs as { lastBackupAt?: string | null }).lastBackupAt ?? null;
    const reminder = backupReminderText(lastBackupAt, new Date());
    if (reminder !== null) {
      store.set({ statusMessage: { kind: 'info', text: reminder } });
    }
  } catch {
    // 静默：轻提示失败不影响启动链路
  }
}

/** 同步阶段中文名 */
const PHASE_TEXT: Record<string, string> = {
  connect: '连接中',
  scan: '扫描中',
  media: '媒体处理',
  write: '写入中',
  verify: '校验中',
  done: '收尾'
};

/** 顶栏状态入口的展示推导：进行中 > 等待确认 > 常驻提示 > 上次结果 > 空闲 */
function syncStatusText(overview: SyncOverview | null, progress: SyncProgress | null): { dot: string; text: string; title?: string } {
  const run = overview?.run ?? null;
  if (run !== null && (run.state === 'prechecking' || run.state === 'running')) {
    const text =
      progress !== null && progress.total > 0
        ? `${PHASE_TEXT[progress.phase] ?? '进行中'} ${progress.current}/${progress.total}${progress.percent !== null ? ` · ${progress.percent}%` : ''}`
        : '进行中…';
    return { dot: 'running', text, title: progress?.message };
  }
  if (run?.state === 'waiting-confirm') {
    return { dot: 'warn', text: '同步等待确认', title: '打开面板查看预览并确认' };
  }
  // 自动推送常驻提示（S10/S11）：待手动推送事项持续可见
  if (overview?.autoPushHint) return { dot: 'warn', text: overview.autoPushHint, title: overview.autoPushHint };
  if (run !== null && isTerminalState(run.state)) {
    const c = run.counts;
    switch (run.state) {
      case 'completed':
        return {
          dot: 'ok',
          text: `上次同步完成：新增 ${c.added} · 更新 ${c.updated}${c.deleted > 0 ? ` · 删除 ${c.deleted}` : ''}${c.skipped > 0 ? ` · 跳过 ${c.skipped}` : ''}`,
          title: run.message
        };
      case 'failed':
        return { dot: 'err', text: '上次同步失败', title: run.message };
      case 'cancelled':
        return { dot: 'idle', text: '上次同步已取消', title: run.message };
      case 'interrupted':
        return { dot: 'err', text: '上次同步被中断，再次同步即续跑', title: run.message };
      default:
        return { dot: 'idle', text: '思源同步' };
    }
  }
  return { dot: 'idle', text: '思源同步：未运行' };
}

function isTerminalState(state: string): boolean {
  return state === 'completed' || state === 'cancelled' || state === 'failed' || state === 'interrupted';
}

export default function App(): JSX.Element {
  const linkCollectorOpen = useApp((s) => s.linkCollectorOpen);
  const videoSaverOpen = useApp((s) => s.videoSaverOpen);
  const settingsOpen = useApp((s) => s.settingsOpen);
  const ready = useApp((s) => s.ready);
  const config = useApp((s) => s.config);
  const syncPanelOpen = useApp((s) => s.syncPanelOpen);
  const syncOverview = useApp((s) => s.syncOverview);
  const syncProgress = useApp((s) => s.syncProgress);
  const exportDialogOpen = useApp((s) => s.exportDialogOpen);
  const tagDialogMode = useApp((s) => s.tagDialogMode);
  const viewTrash = useApp((s) => s.viewTrash);
  const shortcutHelpOpen = useApp((s) => s.shortcutHelpOpen);
  const commandPaletteOpen = useApp((s) => s.commandPaletteOpen);
  const quickSwitcherOpen = useApp((s) => s.quickSwitcherOpen);
  const templateDialogOpen = useApp((s) => s.templateDialogOpen);
  const backupDialogOpen = useApp((s) => s.backupDialogOpen);
  const importDialogOpen = useApp((s) => s.importDialogOpen);
  const lightboxSrc = useApp((s) => s.lightboxSrc);
  const unsavedChangesOpen = useApp((s) => s.unsavedChangesOpen);
  const tagManageOpen = useApp((s) => s.tagManageOpen);
  const captureOverlayOpen = useApp((s) => s.captureOverlayOpen); // 快速收集浮层（0.13.0 批次 5-2 C44；非模态不入 overlayOpen）
  const renameConfirm = useApp((s) => s.renameConfirm);
  const mergeConfirm = useApp((s) => s.mergeConfirm); // C73 合并确认计划（overlayOpen 第 18 项） // 重命名确认框（0.13.0 批次 5-2 C43；模态入 overlayOpen 名单 16→17）
  // C96 替换选区确认框开合态（0.19.0 批 3 iter-3——lib/selection-ai 模块级信号源 C-19 裁定
  // 承接；独立信号实例订阅面与流式 delta 解耦零无关重渲染；overlayOpen 名单第 19 项）
  const aiReplaceConfirm = useAiReplaceConfirmState();
  // C109 网页剪藏对话框开合态（0.19.0 批 3 iter-4——lib/clip-dialog 模块级信号源 C-19 裁定
  // 承接；overlayOpen 名单第 20 项）
  const clipDialog = useClipDialogState();
  // C106 笔记密钥对话框开合态（0.21.0 expert-team-21 iter-1——lib/note-key-dialog 模块级
  // 信号源 C-19 裁定承接；overlayOpen 名单第 21 项既有零增量——挂载条件消费面，
  // system-design §1.2「挂载即用既有槽位」）
  const noteKeyDialog = useNoteKeyDialogState();
  // 回顾面板开合态（expert-team-25 it2 v0.32.0——lib/recall-dialog 模块级信号源 C-19 裁定
  // 承接 noteKeyDialog 同族；overlayOpen 名单第 23 项）
  const recallDialog = useRecallDialogState();
  // CR-08 通用确认对话框开合态（expert-team-27 it1 v0.37.0——lib/confirm-dialog 模块级信号源
  // C-19 裁定承接 recall-dialog 同族；overlayOpen 名单第 24 项）
  const confirmDialogOpen = useConfirmDialogState().open;
  // 关于对话框开合态（expert-team-27 it2 v0.38.0 CR-04——lib/about-dialog 模块级信号源
  // C-19 裁定承接 recall-dialog 同族；overlayOpen 名单第 25 项；零任务锁纯浏览面）
  const aboutDialog = useAboutDialogState();
  // U03 溢出菜单开合态（0.24.0 expert-team-22 iter-3——lib/overflow-menu 模块级信号源 C-19
  // 裁定承接 C106 同族；overlayOpen 名单第 22 项 isOverflowMenuOpen() keydown 时刻 plain
  // 读取零订阅同源；挂载条件消费面——三面同源零漂移）
  const { open: overflowMenuOpen } = useOverflowMenuState();
  const focusMode = useApp((s) => s.focusMode);
  // C99 右区双 pane 容器唯一订阅点（0.21.0 expert-team-21 iter-4——system-design §4.4 反应式
  // 消费面唯一性纪律：useTabState().split = 分屏反应式真值；tabs/paneBNoteId = TabBar 渲染与
  // 关闭编排数据面；双反应源分歧零面——ViewStateSlice.split = 启动快照面非反应面）
  const tabState = useTabState();
  const { split, tabs, paneBNoteId } = tabState;

  useEffect(() => {
    void run(bootstrap);
  }, []);

  // split 启动镜像同步（iter-4 R13 修复面——§4.4 编排/写面 + 启动快照）：bootstrap ready 后
  // 一次性镜像写（磁盘真相 = view-state split 切片——recordViewStateSlice prefsGet 搭车拆包读齐
  // 链路 kb.ts 记录面；ready 门控 = 挂载 effect 与异步 bootstrap 竞态消解——prefsGet 未 resolve
  // 时快照尚为默认，ready false→true 单翻 = 一次性语义承载，构造轮登记细节）；盘缺省
  // false/零残留 → 纯核零变更原样引用 → 幂等零写零 notify（§4.4 verbatim）。
  useEffect(() => {
    if (!ready) return;
    const { split: diskSplit } = getViewState();
    setSplitInSession({ enabled: diskSplit.enabled, ratio: diskSplit.ratio });
  }, [ready]);

  // 根属性接线（0.9.0 批次 2）：阅读字号档位 → document.documentElement 的 data-font-size 属性。
  // 变更即保存 → store.config 更新 → 属性重设 → CSS 变量链即时生效（C19）；
  // bootstrap 前缺省 medium 与现状一致（默认档 var 等值链零回归；C14 data-theme 同区组织同惯例）
  const fontSize = useApp((s) => s.config?.reading?.fontSize);
  useEffect(() => {
    document.documentElement.setAttribute('data-font-size', fontSize ?? 'medium');
  }, [fontSize]);

  // 根属性接线（expert-team-25 it4）：阅读行宽档位 → data-line-width 属性（C19 data-font-size
  // 同款惯例；medium 为分区默认值——CSS 覆盖块仅 compact/wide 两块，medium 惰性零回归）。
  const lineWidth = useApp((s) => s.config?.reading?.lineWidth);
  useEffect(() => {
    document.documentElement.setAttribute('data-line-width', lineWidth ?? 'medium');
  }, [lineWidth]);

  // 主题接线（0.9.0 批次 2 C14，设计 1.3-D2/1.8.2）：theme.mode → document.documentElement 的
  // data-theme 属性（恒设置 light/dark 二值——light 无对应覆盖块完全惰性 → 浅色零回归）。
  // system 态经 matchMedia('(prefers-color-scheme: dark)') 实时监听跟随系统明暗（免重启）；
  // 挂载点选 html 而非 .app：body 背景/滚动条/原生控件 UA 样式（color-scheme）都挂在根上，
  // 且与 data-font-size 同一挂载惯例。有效主题 = mode==='dark' || (mode==='system' && mq.matches)。
  const themeMode = useApp((s) => s.config?.theme?.mode);
  useEffect(() => {
    const mode = themeMode ?? 'light';
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = (): void => {
      const dark = mode === 'dark' || (mode === 'system' && mq.matches);
      document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    };
    apply();
    // 跟随系统实时监听（mode 非 system 时监听器仍在但 apply 幂等无副作用）
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [themeMode]);

  // 全局快捷键接线（C23，T02）：单一 window keydown 监听——
  // 从 store 快照与 document.activeElement 构造上下文 → registry.match → 命中即 preventDefault + run。
  // 浮层组件不得再添加自己的 window 级 Esc 监听（共享约定）：Esc 关闭只走注册表分层处理器这一个入口。
  // C102 收集窗模式例外（任务书 §3）：独立窗口零主窗 shortcut-table 触达——注册表平面门控跳过；
  // 收集窗 Esc = CaptureWindow 自有 keydown 面自管（「输入态 Esc 放行」注册表口径不适用）
  useEffect(() => {
    if (IS_CAPTURE_MODE) return;
    const onKeyDown = (e: KeyboardEvent): void => {
      const s = store.getSnapshot();
      const ctx: ShortcutContext = {
        enabled: s.config?.shortcuts?.enabled ?? true, // 防御式缺省开（bootstrap 完成前 config=null 按启用处理）
        overlayOpen:
          s.renameConfirm !== null ||
          s.commandPaletteOpen ||
          s.quickSwitcherOpen ||
          s.shortcutHelpOpen ||
          s.settingsOpen ||
          s.syncPanelOpen ||
          s.linkCollectorOpen ||
          s.videoSaverOpen ||
          s.exportDialogOpen ||
          s.tagDialogMode !== null ||
          s.templateDialogOpen ||
          s.advancedFilterOpen ||
          s.backupDialogOpen ||
          s.importDialogOpen ||
          s.lightboxSrc !== null ||
          s.unsavedChangesOpen ||
          s.tagManageOpen ||
          s.mergeConfirm !== null ||
          // C96 替换选区确认框（0.19.0 批 3 iter-3——overlayOpen 名单第 19 项：模态纪律
          // renameConfirm/mergeConfirm 同族；C-19 模块级信号源裁定承接——App 侧信号源消费
          // 改造面，keydown 时刻 plain 读取零订阅；DESIGN §11 四处同步之③）
          isAiReplaceConfirmOpen() ||
          // C109 网页剪藏对话框（0.19.0 批 3 iter-4——overlayOpen 名单第 20 项：模态纪律
          // importDialog 同族工具对话框；lib/clip-dialog 模块级信号源 C-19 裁定承接——
          // keydown 时刻 plain 读取零订阅；DESIGN §11 四处同步之③）
          isClipDialogOpen() ||
          // C106 笔记密钥对话框（0.20.0 批 4 iter-5——overlayOpen 名单第 21 项：模态纪律
          // clipDialog 同族工具对话框；lib/note-key-dialog 模块级信号源 C-19 裁定承接——
          // keydown 时刻 plain 读取零订阅；DESIGN §5.5 四处同步之③——钉碰撞模板第六实例）
          isNoteKeyDialogOpen() ||
          // U03 溢出菜单（0.24.0 expert-team-22 iter-3——overlayOpen 名单第 22 项：Path A 模态
          // 受控终裁 DESIGN §3.5——lib/overflow-menu 模块级信号源 C-19 裁定承接 C106 同类
          // 第四实例；keydown 时刻 plain 读取零订阅；四处同步义务③）
          isOverflowMenuOpen() ||
          // 回顾面板（expert-team-25 it2 v0.32.0——overlayOpen 名单第 23 项：模态纪律
          // noteKeyDialog 同族工具对话框；lib/recall-dialog 模块级信号源 C-19 裁定承接——
          // keydown 时刻 plain 读取零订阅；零任务锁 Esc 即关——design §3 四处同步之③）
          isRecallDialogOpen() ||
          // CR-08 通用确认对话框（expert-team-27 it1 v0.37.0——overlayOpen 名单第 24 项：模态
          // 纪律 recallDialog 同族；lib/confirm-dialog 模块级信号源 C-19 裁定承接——keydown
          // 时刻 plain 读取零订阅；Esc = 取消语义 resolveConfirm(false)——四处同步之③）
          isConfirmDialogOpen() ||
          // 关于对话框（expert-team-27 it2 v0.38.0 CR-04——overlayOpen 名单第 25 项：模态纪律
          // recallDialog 同族；lib/about-dialog 模块级信号源 C-19 裁定承接——keydown 时刻
          // plain 读取零订阅；零任务锁 Esc 即关——四处同步之③）
          isAboutDialogOpen(),
        inInput: isInInput(document.activeElement)
      };
      const def = shortcutRegistry.match(e, ctx);
      if (def === null) return;
      e.preventDefault();
      def.run();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // 知识库目录发生外部变更（如 Agent 经 MCP 写入）时实时刷新列表，无需重启；
  // C92 摘要失败标记披露（0.17.0 批次 1——零新增频道：main/summary-scheduler 经既有
  // kb:changed 标记路径发送（system-design §5.4 标记路径语义诚实先例），命中落一次性
  // statusMessage（StatusBar 5s 自清既有机制——DESIGN §5.5 错误态：单篇失败「摘要生成
  // 失败」/全库首算中断分类披露两态；展示面降级隐藏不呈半态）；watcher 真实文件路径
  // 与标记零交集（UUID/notes 前缀形态不命中）——进度与刷新语义零改动
  useEffect(() => kb.onKbChanged((files) => {
    if (files.includes(SUMMARY_FAIL_MARKER_NOTE)) {
      store.set({ statusMessage: { kind: 'error', text: '摘要生成失败' } });
    } else if (files.includes(SUMMARY_FAIL_MARKER_VAULT)) {
      store.set({ statusMessage: { kind: 'error', text: '摘要生成失败，将在下次启动时重试' } });
    }
    void run(refreshNotes);
  }), []);

  // C75 退出路径草稿保护（0.16.0 批次 5 T08，设计 D5③）：窗口关闭裁决订阅接线——
  // 净态即时放行/脏态确认框三意图编排（store handleWindowCloseRequest 单一入口）
  useEffect(() => kb.onWindowCloseRequest(() => handleWindowCloseRequest()), []);

  // 进入回收站视图时刷新一次回收站列表（修复首开陈旧：启动时 viewTrash=false，
  // refreshNotes 仅在 viewTrash=true 时加载 trashNotes，切换过去会看到空列表直至
  // 下一次 watcher 事件；监听视图状态而非按钮点击，覆盖所有进入回收站的路径。
  // refreshNotes 既有条件分支语义不变，未触碰）
  useEffect(() => {
    if (viewTrash) void run(refreshNotes);
  }, [viewTrash]);

  // 批量操作进度推送 → store（设计 1.3（4）：running 逐条更新进度；
  // 终态清空选择、记录结果快照、状态栏摘要并主动刷新列表一次，handleBulkProgress 内完成）
  useEffect(() => kb.onBulkProgress(handleBulkProgress), []);

  // 视频下载进度推送 → 任务态（视频下载后台化 D1）：App 级常驻订阅——onBulkProgress 先例同款，
  // 存续与对话框开合/笔记切换无关（任务跨视图存活，AC-2/AC-3）；守卫在 handleVideoProgress
  // （仅任务 running 才写任务态——解析段事件被忽略，弹窗内解析进度仍走 VideoSaver 既有本地订阅）
  useEffect(() => kb.onVideoProgress(handleVideoProgress), []);

  // 自动备份状态栏镜像（0.17.0 批次 1 C91）：BackupScheduler 的终态/避让/淘汰提示经 backup:progress
  // 既有推送频道到达——App 级常驻订阅（onBulkProgress/onVideoProgress 同款先例，与 BackupDialog
  // 开合无关）；autoBackupStatus 纯函数按 message 来源标记判别（「自动备份」前缀纪律——手动备份
  // 消息与逐条进度零镜像，BackupDialog 自身终态订阅不受影响，双消费方互不干扰）；命中落一次性
  // statusMessage（StatusBar 5s 自清既有机制，EARS C91「经状态栏披露成败」渲染端点）
  useEffect(() => kb.onBackupProgress((event) => {
    const auto = autoBackupStatus(event.message);
    if (auto !== null) store.set({ statusMessage: auto });
  }), []);

  // 同步进度推送 → 全局状态（顶栏状态入口与面板共用；节流由主进程侧保证，P0-20）。
  // 进度事件同时驱动总览节流刷新（至多每秒一次）+ 停流后 800ms 尾刷：
  // 运行期间顶栏能从总览拿到 running 快照显示进度，运行结束后切到结果文案——
  // 面板关闭（甚至从未打开）时顶栏也保持反映运行状态与进度。
  useEffect(() => {
    let trailing: ReturnType<typeof setTimeout> | undefined;
    let lastRefresh = 0;
    const off = kb.onSyncProgress((progress) => {
      store.set({ syncProgress: progress });
      const now = Date.now();
      if (now - lastRefresh > 1000) {
        lastRefresh = now;
        void run(refreshSyncOverview);
      }
      if (trailing !== undefined) clearTimeout(trailing);
      trailing = setTimeout(() => {
        void run(refreshSyncOverview);
      }, 800);
    });
    return () => {
      if (trailing !== undefined) clearTimeout(trailing);
      off();
    };
  }, []);

  // AI 问答流式 chunk 推送 → 会话态路由（0.19.0 批 3 C95——第 8 条推送频道 ai:stream）：
  // App 级常驻订阅（onBulkProgress/onBackupProgress 同先例族）——requestId 关联经
  // lib/ai-view-state routeAiStreamEvent 路由（ai:ask 受理面与流面解耦：会话态存续于
  // 模块信号源与面板开合无关——关闭面板不丢会话 DESIGN §2.1；非当前请求事件忽略——
  // C96 选区卡多路复用预登记面 system-design §2.3 并发语义）
  // C96 选区卡路由（0.19.0 批 3 iter-3——多路复用兑现：routeSelectionAiEvent 同订阅
  // 双路由，各自 requestId 守卫互不串流；选区面零 sources 防御忽略归路由函数）
  useEffect(() => kb.onAiStream((event) => { routeAiStreamEvent(event); routeSelectionAiEvent(event); }), []);

  /** 思源入口前置门槛：抽取至 lib/siyuan-gate.ts（顶栏按钮与命令面板动作共用，提示文案逐字一致） */
  const onPushClick = (): void => {
    if (!gateSiyuan()) return;
    openSyncPanel('push', true); // 一次点击直达预检（P0-24）
  };

  const onPullClick = (): void => {
    if (!gateSiyuan()) return;
    openSyncPanel('pull'); // 打开拉取范围勾选（P0-15：未勾选不可开始）
  };

  // 顶栏披露面（CR-17 iter-2：useNarrowTier 三档唯一源——drawer 档（<=960）收起次级 4 钮
  // （收藏链接/保存资源/推送到思源/从思源拉取），新建笔记/sync-status/设置恒常驻 = 主操作组；
  // 首次进入 drawer 档落 statusMessage info 一次性轻提示；抽屉开合态纯会话零持久化，
  // 离开 drawer 档自动复位收起；hooks 全执行纪律——本块全 effect 先于早退照跑）
  const tier = useNarrowTier();
  const topbarNarrow = tier === 'drawer';
  const [sidebarOpen, setSidebarOpen] = useState(false);
  useEffect(() => {
    if (tier !== 'drawer') setSidebarOpen(false);
  }, [tier]);
  const topbarNarrowHintShown = useRef(false);
  useEffect(() => {
    if (IS_CAPTURE_MODE) return;
    if (!topbarNarrow || topbarNarrowHintShown.current) return;
    topbarNarrowHintShown.current = true;
    store.set({ statusMessage: { kind: 'info', text: TOPBAR_NARROW_HINT } });
  }, [topbarNarrow]);

  const status = syncStatusText(syncOverview, syncProgress);
  const blocked = config?.siyuan === undefined || !config.siyuan.connectionPassed;

  // C102 收集窗模式分支（0.19.0 批 3 iter-5——system-design §5.3）：hooks 全执行纪律——
  // bootstrap/主题/订阅面照跑（收集窗上下文得 config+data-theme+store.notes 就绪——
  // captureFragment 幂等追加语义数据前提：pickDailyNote 命中收件箱走追加不新建；
  // 任务书 §5 数据一致性 = watcher 既有泵零新面）；渲染面换独立模式组件（零主窗 UI 树挂载）
  if (IS_CAPTURE_MODE) {
    return <CaptureWindow />;
  }

  return (
    // 焦点模式（0.9.0 C20）：根类名 focus-mode 驱动 CSS 隐藏侧栏/列表/批量栏（顶栏/状态栏保留，OQ4 裁定）；
    // 不重排组件树，阅读区 flex:1 自动占满、840px 居中由既有 .viewer > * max-width 规则天然保持
    <div className={`app${focusMode ? ' focus-mode' : ''}`} data-sidebar-open={sidebarOpen ? 'true' : 'false'}>
      <header className="topbar">
        <button
          type="button"
          className="btn sidebar-toggle"
          aria-label="打开侧边栏"
          onClick={() => setSidebarOpen((v) => !v)}
        >
          <Icon name="menu-list" size="md" />
        </button>
        <div className="topbar-brand">本地知识库</div>
        <SearchBar />
        <div className="topbar-actions">
          <button
            className="btn btn-primary"
            disabled={!ready}
            onClick={() => void run(async () => { await createBlankNote(); })}
          >
            新建笔记
          </button>
          {/* 顶栏披露面（U03 d1 案 c——次级 4 钮条件渲染；新建笔记/sync-status/设置恒常驻 =
              主操作组 DESIGN §3.6；阈值承载 = topbarNarrow JS 面——零静默隐藏披露登记） */}
          {!topbarNarrow && (
            <>
              <button className="btn" disabled={!ready} onClick={() => store.set({ linkCollectorOpen: true })}>
                收藏链接
              </button>
              <button className="btn" disabled={!ready} onClick={() => store.set({ videoSaverOpen: true })}>
                保存资源
              </button>
              <button className={`btn${blocked ? ' btn-muted' : ''}`} disabled={!ready} onClick={onPushClick} title="推送本地改动到思源笔记">
                推送到思源
              </button>
              <button className={`btn${blocked ? ' btn-muted' : ''}`} disabled={!ready} onClick={onPullClick} title="从思源笔记拉取到本地知识库">
                从思源拉取
              </button>
            </>
          )}
          <button className="sync-status" onClick={() => openSyncPanel(syncOverview?.run?.direction ?? 'push')} title={status.title ?? '打开同步面板'}>
            <span className={`sync-dot ${status.dot}`} />
            <span className="sync-status-text">{status.text}</span>
          </button>
          <button className="btn" disabled={!ready} onClick={() => store.set({ settingsOpen: true })}>
            设置
          </button>
        </div>
      </header>

      <div className="app-body">
        <div className="sidebar-scrim" onClick={() => setSidebarOpen(false)} />
        <Sidebar />
        {/* 中栏包裹容器（iter-4 落位手术——system-design §4.3：TabBar 上 + ItemList 下 340px 同列；
            R2/D2 双源逐字 architecture.md:57 + spec §7；三列 flex 行布局零改动——侧栏/阅读区/
            BulkActionBar 零位移；.item-list 既有块零触，列族 scoped 补充规则承载 flex:1） */}
        <div className="list-column">
          <TabBar />
          <ItemList />
        </div>
        {/* 右区双 pane 容器（iter-4——§4.5：split.enabled 双 pane 面；零标签优先 = 空集合窗格面
            零渲染（§5.1/§5.5 退化——零标签语义优先）；paneB 渲染守卫 = paneBNoteId null → 单
            pane paneA 全宽 + divider 隐藏（§4.5 退化诚实面）；data-split-ratio = 盘读回披露面
            保留（E37）+ expert-team-29 iter-2 CR-30：--split-ratio 变量驱动双 pane 比例（EOF
            iter-2 分区 pane flex-basis 承接）+ SplitDivider 把手替换裸 div（拖拽扩展面建）；
            divider 落位两 pane 之间 = §6.1「视觉分隔面」语义校准（sketch 尾位偏差登记——
            ITERATION-NOTES） */}
        {split.enabled && tabs.length > 0 ? (
          <div className="viewer-panes" data-split-ratio={split.ratio} style={{ '--split-ratio': split.ratio } as CSSProperties}>
            <ViewerEditor />
            {/* v0.36.0 修复轮：divider 常驻 + paneB 空位 = PaneBPicker 独立选择器（原守卫
                paneBNoteId!==null 恒假致单 pane 像素级等宽单栏——分屏「点了没用」根因面） */}
            <SplitDivider ratio={split.ratio} />
            {paneBNoteId !== null ? (
              <ViewerEditor noteId={paneBNoteId} />
            ) : (
              <PaneBPicker />
            )}
          </div>
        ) : (
          <ViewerEditor />
        )}
        <BulkActionBar />
      </div>

      <StatusBar />

      {linkCollectorOpen && <LinkCollector />}
      {videoSaverOpen && <VideoSaver />}
      {settingsOpen && <SettingsDialog />}
      {syncPanelOpen && <SiyuanSyncPanel />}
      {exportDialogOpen && <ExportDialog />}
      {tagDialogMode !== null && <TagBatchDialog />}
      {shortcutHelpOpen && <ShortcutHelpDialog />}
      {commandPaletteOpen && <CommandPalette />}
      {quickSwitcherOpen && <QuickSwitcher />}
      {templateDialogOpen && <TemplateDialog />}
      {backupDialogOpen && <BackupDialog />}
      {importDialogOpen && <ImportDialog />}
      {/* 图片放大浮层（0.12.0 批次 5-1 C34）：入 overlayOpen 名单与 Esc 层序（importDialog 之后插入） */}
      {lightboxSrc !== null && <ImageLightbox />}
      {/* 未保存更改确认框（0.12.0 批次 5-1 C39）：入 overlayOpen 名单与 Esc 层序（inNoteFind 之后插入） */}
      {unsavedChangesOpen && <UnsavedChangesDialog />}
      {/* 标签管理对话框（0.12.0 批次 5-1 C40）：入 overlayOpen 名单与 Esc 层序（unsavedChanges 之后插入；任务锁） */}
      {tagManageOpen && <TagManageDialog />}
      {/* 快速收集输入浮层（0.13.0 批次 5-2 C44）：非模态不入 overlayOpen（inNoteFind 先例）；
          Esc 层序 captureOverlay 层（hitsPreview 之后插入——D6/§8 序表） */}
      {captureOverlayOpen && <QuickCaptureOverlay />}
      {/* 重命名确认框（0.13.0 批次 5-2 C43）：入 overlayOpen 名单（16→17）与 Esc 层序
          （tagsManage 之后、焦点模式之前——PRD 明示插入位；任务锁：执行中不关） */}
      {renameConfirm !== null && <RenameConfirmDialog />}
      {/* 合并确认对话框（0.16.0 批次 5 T10 C73）：入 overlayOpen 名单（17→18）与 Esc 层序
          （renameConfirm 之后、tagColorPicker 组末之前——确认框族相邻 D7⑥；任务锁：执行中不关） */}
      {mergeConfirm !== null && <MergeConfirmDialog />}
      {/* C96 替换选区确认框（0.19.0 批 3 iter-3）：入 overlayOpen 名单（18→19——信号源消费
          C-19 裁定承接）与 Esc 层序（mergeConfirm 之后、tagColorPicker 之前——确认框族相邻
          DESIGN §11；任务锁：写入运行中不关）；开合态 = lib/selection-ai 模块级信号源 */}
      {aiReplaceConfirm.open && <AiReplaceConfirmDialog />}
      {/* C109 网页剪藏对话框（0.19.0 批 3 iter-4）：入 overlayOpen 名单（19→20——信号源消费
          C-19 裁定承接）与 Esc 层序（importDialog 之后 lightbox 之前——工具对话框族段末
          DESIGN §11；任务锁：抓取/保存运行中不关）；开合态 = lib/clip-dialog 模块级信号源 */}
      {clipDialog.open && <ClipDialog />}
      {/* C106 笔记密钥对话框（0.21.0 expert-team-21 iter-1——R1 死入口修复承载件）：
          overlayOpen 名单第 21 项既有零增量（挂载即用既有槽位——spec §5 逐字）与 Esc 层序
          （clipDialog 之后 lightbox 之前——工具对话框族段末 DESIGN §11；任务锁：密钥处理中
          不关）；开合态 = lib/note-key-dialog 模块级信号源 */}
      {noteKeyDialog.open && <NoteKeyDialog />}
      {/* 回顾面板（expert-team-25 it2 v0.32.0）：overlayOpen 名单第 23 项（信号源消费
          C-19 裁定承接）与 Esc 层序（noteKeyDialog 之后 lightbox 之前——工具对话框族段末；
          零任务锁 Esc 即关）；开合态 = lib/recall-dialog 模块级信号源 */}
      {recallDialog.open && <RecallDialog />}
      {/* CR-08 通用确认对话框（expert-team-27 it1 v0.37.0）：overlayOpen 名单第 24 项
          （信号源消费 C-19 裁定承接 recallDialog 同族）与 Esc 层序（closeTopLayer 浮层组首
          ——通用确认面可浮于任意流程之上层序最顶；resolveConfirm(false) 取消语义） */}
      {confirmDialogOpen && <ConfirmDialog />}
      {/* 关于对话框（expert-team-27 it2 v0.38.0 CR-04）：overlayOpen 名单第 25 项（信号源
          消费 C-19 裁定承接）与 Esc 层序（closeTopLayer settingsOpen 之前插位——主入口在
          设置面「关于」分区，关于面浮于设置面之上上层先关；零任务锁 Esc 即关）；挂载位 =
          ConfirmDialog 之后（DOM 序 SettingsDialog 后——同 z100 族 paint 在上） */}
      {aboutDialog.open && <AboutDialog />}
      {/* U03 溢出菜单（0.24.0 expert-team-22 iter-3）：挂载区尾 = DOM 尾（z45 族最上 paint
          层——contract-design §2.2 ③/§2.4）；开合态 = lib/overflow-menu 信号源（挂载条件与
          overlayOpen 名单第 22 项同源）；Esc = closeTopLayer 浮层组末插位（shortcut-table
          ——selectionAi 后/焦点模式前）；零 props 挂载 = 信号源内部读取面（getOverflowMenuState
          plain read——SlashMenu 同族先例） */}
      {overflowMenuOpen && <OverflowMenu />}
      {/* L2 持久错误通知（CR-10，expert-team-28 iter-1）：渲染区末尾恒挂载（内部按
          errorNotice 切片判空）；不入 overlayOpen 名单——无 Esc 层序，手动关闭或重试
          成功后清除；z-index: 90 结构值豁免（tokens.test 断言⑥） */}
      <ErrorNotice />
    </div>
  );
}