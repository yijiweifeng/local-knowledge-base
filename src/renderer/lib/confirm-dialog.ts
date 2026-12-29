/**
 * CR-08 通用确认对话框信号源（expert-team-27 it1 v0.37.0——生产面 window.confirm 家族
 * 模态化：note-key-dialog/clip-dialog 同族 C-19 模块级信号源裁定承接；openConfirm
 * Promise 化 + 无 UI 环境回退）。
 *
 * 回退纪律（测试兼容硬约定）：node 测试环境 document undefined → 回退 window.confirm
 * 同步路径（delete-confirm.test/bulk-trash-disclosure.test/save-mtime.test 的
 * globalThis.window 桩零改动沿用——既有测试基线守恒）；浏览器环境 document 在场 →
 * Promise 路径（ConfirmDialog 组件消费 resolveConfirm）。
 *
 * 层序登记（四处同步之①②）：closeTopLayer 浮层组首插位（通用确认面可浮于任意流程
 * 之上——层序必须最顶，shortcut-table.ts 同步登记）；overlayOpen 名单第 24 项
 * （App.tsx isConfirmDialogOpen() keydown 时刻 plain 读取零订阅——recall-dialog 同款消费面）。
 *
 * 单实例纪律：openConfirm 重入时旧 promise 以 false 结清（现状调用面全串行，防御登记）。
 */
import { useSyncExternalStore } from 'react';

/** 确认选项（title 必填——模态标题；message 支持 \n 分段；danger 态确认钮 btn-danger） */
export interface ConfirmOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
}

/** 对话框状态切片（引用稳定：仅写入时整体替换——useSyncExternalStore getSnapshot 要求） */
export interface ConfirmDialogState {
  open: boolean;
  title: string;
  message: string;
  confirmText: string;
  cancelText: string;
  danger: boolean;
}

const INITIAL_STATE: ConfirmDialogState = {
  open: false,
  title: '',
  message: '',
  confirmText: '确定',
  cancelText: '取消',
  danger: false
};

let current: ConfirmDialogState = INITIAL_STATE;
const listeners = new Set<() => void>();
/** 在途 promise 结清器（单实例纪律：重入旧结清 false） */
let pendingResolver: ((ok: boolean) => void) | null = null;

function notify(): void {
  // 快照迭代：监听器回调内再入（如退订）不破坏本次遍历（note-key-dialog/clip-dialog 同款防御）
  for (const listener of [...listeners]) {
    listener();
  }
}

function setState(next: ConfirmDialogState): void {
  current = next;
  notify();
}

/** 快照读取（useSyncExternalStore getSnapshot） */
export function getConfirmDialogState(): ConfirmDialogState {
  return current;
}

/** 订阅（App.tsx 挂载条件/dialog 消费共用——组件卸载自动退订零泄漏） */
export function subscribeConfirmDialog(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** useSyncExternalStore 消费面（ConfirmDialog 组件用） */
export function useConfirmDialogState(): ConfirmDialogState {
  return useSyncExternalStore(subscribeConfirmDialog, getConfirmDialogState);
}

/** overlayOpen 名单消费面（App.tsx keydown 时刻 plain 读取——isRecallDialogOpen 同款） */
export function isConfirmDialogOpen(): boolean {
  return current.open;
}

/**
 * 打开通用确认对话框，返回用户选择（true=确认 / false=取消）。
 * 无 UI 环境（node 测试）回退 window.confirm 同步路径——既有测试桩零改动沿用。
 */
export function openConfirm(options: ConfirmOptions): Promise<boolean> {
  if (typeof document === 'undefined') {
    return Promise.resolve(window.confirm(options.message));
  }
  if (pendingResolver !== null) {
    const previous = pendingResolver;
    pendingResolver = null;
    previous(false);
  }
  setState({
    open: true,
    title: options.title,
    message: options.message,
    confirmText: options.confirmText ?? '确定',
    cancelText: options.cancelText ?? '取消',
    danger: options.danger === true
  });
  return new Promise<boolean>((resolve) => {
    pendingResolver = resolve;
  });
}

/** 结清在途确认（ConfirmDialog 组件按钮/遮罩/Esc 消费；false=取消路径） */
export function resolveConfirm(ok: boolean): void {
  const resolver = pendingResolver;
  pendingResolver = null;
  setState({ ...INITIAL_STATE });
  if (resolver !== null) {
    resolver(ok);
  }
}