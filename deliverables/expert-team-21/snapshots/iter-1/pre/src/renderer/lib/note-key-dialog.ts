/**
 * C106 笔记密钥对话框——开合态/模式/任务锁模块级信号源（0.20.0 批 4 iter-5；system-design
 * §5.5——clip-dialog.ts 105 行先例同族 C-19 裁定承接：状态直持 + tryClose 层消费 +
 * useSyncExternalStore 消费面；aiReplaceConfirm/clipDialog 同族先例逐字承用）。
 *
 * 职责边界（store.ts 零触碰红线延续——C83/C88/C95/C96/C109 先例同族）：
 * - open/mode/busy/noteId 四键状态直持；
 * - mode 三态一对话框（§5.5）：encrypt = 口令输入 + 确认口令复输 + 不可恢复性披露硬闸文案
 *   （§5.2「密钥丢失将无法恢复此笔记」词族设计师线定稿）+ 口令强度披露；unlock = 口令输入 +
 *   锁定披露（「笔记已加密——输入密钥解锁（本会话有效）」）；decrypt = 口令输入 + 明文落盘
 *   确认（「解密后笔记将以明文保存」）；
 * - busy = 任务锁（密钥处理中不关——decrypting 面 importDialog/clipDialog 锁定族先例
 *   shortcut-table.ts 序表同纪律）；组件面 setNoteKeyBusy 置位/解除；
 * - 对话框表单态（口令输入/确认复输/相位）= 组件本地 state（条件挂载天然重开净态）；
 *   信号源仅辖开合/模式/锁/目标。
 *
 * 层序登记（DESIGN §5.5 四处同步之②③）：closeTopLayer noteKeyDialog 层 clipDialog 之后
 * lightbox 之前插位（工具对话框族段末新插位——importDialog → clipDialog → noteKeyDialog →
 * lightbox；§5.5 verbatim）；overlayOpen 名单第 21 项（App.tsx isNoteKeyDialogOpen() keydown
 * 时刻 plain 读取零订阅——isClipDialogOpen 同款消费面）。
 *
 * NoteKeyDialog.tsx 组件 = 施工轮承载登记（iter-5 交付面 = 信号源 + Esc 层 + overlayOpen 项 +
 * palette note.encrypt 入口 + IPC 双频道；组件/阅读区锁定态/列表徽标渲染面随施工轮——
 * iter-4 ReviewView 组件施工轮承载先例同构）。
 */
import { useSyncExternalStore } from 'react';

/** 密钥对话框模式（§5.5 三态一对话框） */
export type NoteKeyDialogMode = 'encrypt' | 'unlock' | 'decrypt';

/** 密钥对话框状态切片（引用稳定：仅写入时整体替换——useSyncExternalStore getSnapshot 要求） */
export interface NoteKeyDialogState {
  /** 开合态（App.tsx 挂载条件 + overlayOpen 名单消费） */
  open: boolean;
  /** 模式（encrypt=加密口令输入 / unlock=解锁 / decrypt=文件级解密落盘） */
  mode: NoteKeyDialogMode;
  /** 任务锁：密钥处理中——按钮禁用 + 遮罩/Esc 不关（setNoteKeyBusy 置位/解除） */
  busy: boolean;
  /** 目标笔记 id（encrypt 面 = 当前选中笔记；unlock/decrypt 面 = 锁定态笔记——组件消费面） */
  noteId: string;
}

const INITIAL_STATE: NoteKeyDialogState = { open: false, mode: 'encrypt', busy: false, noteId: '' };

let current: NoteKeyDialogState = INITIAL_STATE;
const listeners = new Set<() => void>();

function notify(): void {
  // 快照迭代：监听器回调内再入（如退订）不破坏本次遍历（clip-dialog/selection-ai 同款防御）
  for (const listener of [...listeners]) {
    listener();
  }
}

function setState(next: NoteKeyDialogState): void {
  if (
    current.open === next.open &&
    current.mode === next.mode &&
    current.busy === next.busy &&
    current.noteId === next.noteId
  ) {
    return;
  }
  current = next;
  notify();
}

/** 快照读取（useSyncExternalStore getSnapshot——引用稳定：仅写入面替换） */
export function getNoteKeyDialogState(): NoteKeyDialogState {
  return current;
}

/** 订阅（App.tsx 挂载条件/dialog 消费共用——组件卸载自动退订零泄漏） */
export function subscribeNoteKeyDialog(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** 消费面 hook（App.tsx 挂载条件 + NoteKeyDialog 任务锁/模式读写——施工轮组件消费） */
export function useNoteKeyDialogState(): NoteKeyDialogState {
  return useSyncExternalStore(subscribeNoteKeyDialog, getNoteKeyDialogState);
}

/** overlayOpen 名单消费面（App.tsx 快捷键上下文——keydown 时刻 plain 读取零订阅；
 *  isClipDialogOpen/isAiReplaceConfirmOpen 同款） */
export function isNoteKeyDialogOpen(): boolean {
  return current.open;
}

/** 打开密钥对话框（palette note.encrypt / 阅读区动作行「加密」按钮 / 锁定态自动面解锁浮层
 *  多入口——OQ9 双入口原则防行为分叉；已开 busy 期 no-op 任务锁族） */
export function openNoteKeyDialog(mode: NoteKeyDialogMode, noteId: string): void {
  if (current.open && current.busy) return; // 已开且执行中——任务锁族 no-op
  setState({ open: true, mode, busy: false, noteId });
}

/** 关闭密钥对话框（任务锁：busy 期不关——importDialog/clipDialog 同纪律；取消/落地完成/Esc
 *  共用路径；已关早退零通知） */
export function closeNoteKeyDialog(): void {
  if (current.busy) return;
  setState(INITIAL_STATE);
}

/** 任务锁置位（密钥处理中——按钮禁用文案 + 遮罩/Esc 不关；setClipBusy 同款。
 *  关框后调用零效防御：open=false 早退） */
export function setNoteKeyBusy(busy: boolean): void {
  if (!current.open) return;
  setState({ ...current, busy });
}

/**
 * closeTopLayer 尝试关闭密钥对话框（Esc 序表工具对话框族段末——clipDialog 之后 lightbox
 * 之前；DESIGN §5.5）：true = 曾打开且已消费（序层语义——任务锁 busy 期 closeNoteKeyDialog
 * 内部 no-op 但层已消费，clipDialog/renameConfirm 先例同口径）；false = 未打开。
 */
export function tryCloseNoteKeyDialog(): boolean {
  if (!current.open) return false;
  closeNoteKeyDialog();
  return true;
}