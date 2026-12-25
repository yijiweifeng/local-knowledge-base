/**
 * C109 网页剪藏对话框——开合态/任务锁模块级信号源（0.19.0 批 3 iter-4；DESIGN 提示词 4 /
 * system-design §4.6——C-19 模块级信号源裁定承接，aiReplaceConfirm 同族先例
 * selection-ai.ts §③ 模式逐字承用：状态直持 + tryClose 层消费 + useSyncExternalStore 消费面）。
 *
 * 职责边界（store.ts 零触碰红线延续——C83/C88/C95/C96 先例同族）：
 * - open/busy/prefillUrl 三键状态直持（LinkCollector「剪藏为笔记」旁路移交 URL 预填面——
 *   关收藏链接框 + 开剪藏框预填不自动抓取 DESIGN 提示词 4 移交语义）；
 * - busy = 任务锁（抓取/保存进行中不关——importDialog/backupDialog「锁定」族先例
 *   shortcut-table.ts:60 序表 + tagsManage/renameConfirm「执行中不关」:63-65 同族口径；
 *   组件面 setClipBusy 置位/解除——AiReplaceConfirmDialog setReplaceRunning 同款）；
 * - 对话框表单态（URL 输入/相位/预览 Markdown/标题草稿）= 组件本地 state（条件挂载
 *   天然重开净态——LinkCollector 打开重置表单同族心智）；信号源仅辖开合与锁。
 *
 * 层序登记（DESIGN §11 四处同步之②③）：closeTopLayer clipDialog 层 importDialog 之后
 * lightbox 之前插位（工具对话框族段末——importDialog 同「外部数据入库」语义，lightbox
 * 展示族不穿插）；overlayOpen 名单第 20 项（App.tsx isClipDialogOpen() keydown 时刻
 * plain 读取零订阅——isAiReplaceConfirmOpen 同款消费面）。
 */
import { useSyncExternalStore } from 'react';

/** 剪藏对话框状态切片（引用稳定：仅写入时整体替换——useSyncExternalStore getSnapshot 要求） */
export interface ClipDialogState {
  /** 开合态（App.tsx 挂载条件 + overlayOpen 名单消费） */
  open: boolean;
  /** 任务锁：抓取/保存运行中——按钮禁用「抓取中…/保存中…」+ 遮罩/Esc 不关 */
  busy: boolean;
  /** 移交预填 URL（LinkCollector 旁路携带——命令面板入口空串；打开即携零自动抓取） */
  prefillUrl: string;
}

const INITIAL_STATE: ClipDialogState = { open: false, busy: false, prefillUrl: '' };

let current: ClipDialogState = INITIAL_STATE;
const listeners = new Set<() => void>();

function notify(): void {
  // 快照迭代：监听器回调内再入（如退订）不破坏本次遍历（selection-ai/slash-menu 同款防御）
  for (const listener of [...listeners]) {
    listener();
  }
}

function setState(next: ClipDialogState): void {
  if (current.open === next.open && current.busy === next.busy && current.prefillUrl === next.prefillUrl) return;
  current = next;
  notify();
}

/** 快照读取（useSyncExternalStore getSnapshot——引用稳定：仅写入面替换） */
export function getClipDialogState(): ClipDialogState {
  return current;
}

/** 订阅（App.tsx 挂载条件/dialog 消费共用——组件卸载自动退订零泄漏） */
export function subscribeClipDialog(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** 消费面 hook（App.tsx 挂载条件 + ClipDialog 任务锁读写） */
export function useClipDialogState(): ClipDialogState {
  return useSyncExternalStore(subscribeClipDialog, getClipDialogState);
}

/** overlayOpen 名单消费面（App.tsx 快捷键上下文——keydown 时刻 plain 读取零订阅；
 *  isAiReplaceConfirmOpen 同款） */
export function isClipDialogOpen(): boolean {
  return current.open;
}

/** 打开剪藏对话框（命令面板 clip.open / LinkCollector「剪藏为笔记」移交双入口——OQ9
 *  双入口原则防行为分叉；已开 busy 期 no-op 任务锁族；prefillUrl 移交预填不自动抓取） */
export function openClipDialog(prefillUrl?: string): void {
  if (current.open && current.busy) return; // 已开且执行中——任务锁族 no-op
  setState({ open: true, busy: false, prefillUrl: prefillUrl ?? '' });
}

/** 关闭剪藏对话框（任务锁：busy 期不关——importDialog/backupDialog 同纪律；取消/遮罩/
 *  落地完成/Esc 共用路径；已关早退零通知） */
export function closeClipDialog(): void {
  if (current.busy) return;
  setState(INITIAL_STATE);
}

/** 任务锁置位（抓取/保存运行中——按钮禁用文案 + 遮罩/Esc 不关；setReplaceRunning 同款。
 *  关框后调用零效防御：open=false 早退） */
export function setClipBusy(busy: boolean): void {
  if (!current.open) return;
  setState({ ...current, busy });
}

/**
 * closeTopLayer 尝试关闭剪藏对话框（Esc 序表工具对话框族段末——importDialog 之后
 * lightbox 之前；DESIGN §11）：true = 曾打开且已消费（序层语义——任务锁 busy 期
 * closeClipDialog 内部 no-op 但层已消费，renameConfirm/importDialog 先例同口径）；
 * false = 未打开。
 */
export function tryCloseClipDialog(): boolean {
  if (!current.open) return false;
  closeClipDialog();
  return true;
}