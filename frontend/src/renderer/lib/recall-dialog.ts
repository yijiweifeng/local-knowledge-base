/**
 * 回顾面板对话框——开合态模块级信号源（expert-team-25 it2 v0.32.0；design §3——C-19
 * 模块级信号源裁定承接，clip-dialog.ts 体例逐字承用简化：单键 {open} 状态直持 +
 * tryClose 层消费 + useSyncExternalStore 消费面）。
 *
 * 职责边界（store.ts 零触碰红线延续——C83/C88/C95/C109 先例同族）：
 * - 信号源仅辖开合一键——零任务锁（纯浏览面零异步，closeTopLayer 即关——overflowMenu
 *   零锁族同口径）；零 prefill 移交（双入口同态：侧栏按钮/palette recall.open 同开）；
 * - 面板数据面（当天/随机两段）= 组件本地 state（条件挂载天然重开净态——clipDialog
 *   表单态同族心智）；信号源不辖。
 *
 * 层序登记（design §3 四处同步之①②）：closeTopLayer recallDialog 层 noteKeyDialog 之后
 * lightbox 之前插位（工具对话框族段末——noteKeyDialog 同族段，lightbox 展示族不穿插）；
 * overlayOpen 名单第 23 项（App.tsx isRecallDialogOpen() keydown 时刻 plain 读取零订阅
 * ——isOverflowMenuOpen 同款消费面）。
 */
import { useSyncExternalStore } from 'react';

/** 回顾面板状态切片（引用稳定：仅写入时整体替换——useSyncExternalStore getSnapshot 要求） */
export interface RecallDialogState {
  /** 开合态（App.tsx 挂载条件 + overlayOpen 名单消费） */
  open: boolean;
}

const INITIAL_STATE: RecallDialogState = { open: false };

let current: RecallDialogState = INITIAL_STATE;
const listeners = new Set<() => void>();

function notify(): void {
  // 快照迭代：监听器回调内再入（如退订）不破坏本次遍历（clip-dialog/selection-ai 同款防御）
  for (const listener of [...listeners]) {
    listener();
  }
}

function setState(next: RecallDialogState): void {
  if (current.open === next.open) return;
  current = next;
  notify();
}

/** 快照读取（useSyncExternalStore getSnapshot——引用稳定：仅写入面替换） */
export function getRecallDialogState(): RecallDialogState {
  return current;
}

/** 订阅（App.tsx 挂载条件/RecallDialog 消费共用——组件卸载自动退订零泄漏） */
export function subscribeRecallDialog(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** 消费面 hook（App.tsx 挂载条件 + RecallDialog 开合读取） */
export function useRecallDialogState(): RecallDialogState {
  return useSyncExternalStore(subscribeRecallDialog, getRecallDialogState);
}

/** overlayOpen 名单消费面（App.tsx 快捷键上下文——keydown 时刻 plain 读取零订阅；
 *  isOverflowMenuOpen 同款） */
export function isRecallDialogOpen(): boolean {
  return current.open;
}

/** 打开回顾面板（侧栏「回顾」分区按钮 / palette recall.open 双入口——OQ9 双入口原则
 *  防行为分叉；已开再入同值零通知） */
export function openRecallDialog(): void {
  setState({ open: true });
}

/** 关闭回顾面板（遮罩外 Esc/行点击跳转后共用路径；已关早退零通知——零任务锁即关） */
export function closeRecallDialog(): void {
  setState(INITIAL_STATE);
}

/**
 * closeTopLayer 尝试关闭回顾面板（Esc 序表工具对话框族段末——noteKeyDialog 之后
 * lightbox 之前；design §3）：true = 曾打开且已消费（层消费语义——overflowMenu 零锁族
 * 同口径）；false = 未打开。
 */
export function tryCloseRecallDialog(): boolean {
  if (!current.open) return false;
  closeRecallDialog();
  return true;
}