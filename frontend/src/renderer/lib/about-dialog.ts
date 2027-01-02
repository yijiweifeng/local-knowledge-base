/**
 * 关于对话框——开合态模块级信号源（expert-team-27 it2 v0.38.0 CR-04；C-19 模块级信号源
 * 裁定承接 recall-dialog.ts 体例逐字：单键 {open} 状态直持 + tryClose 层消费 +
 * useSyncExternalStore 消费面）。
 *
 * 职责边界（store.ts 零触碰红线延续）：
 * - 信号源仅辖开合一键——零任务锁（纯浏览面零异步，closeTopLayer 即关——recallDialog
 *   零锁族同口径）；版本号/隐私政策/第三方声明数据面 = lib/legal-texts 常量 + vite define
 *   注入 __APP_VERSION__（组件本地消费——信号源不辖）。
 *
 * 层序登记（四处同步之①②）：closeTopLayer aboutDialog 层插位于 settingsOpen 之前
 * （shortcutHelp 之后）——主入口在设置面「关于」分区（SettingsDialog 按钮），关于面浮于
 * 设置面之上：Esc 先关关于再关设置（上层先关语义链）；确认对话框保持浮层组首零扰动
 * （CR-08 通用确认面可浮于任意流程——既有裁定不动）。overlayOpen 名单第 25 项
 * （App.tsx isAboutDialogOpen() keydown 时刻 plain 读取零订阅——isRecallDialogOpen 同款）。
 */
import { useSyncExternalStore } from 'react';

/** 关于对话框状态切片（引用稳定：仅写入时整体替换——useSyncExternalStore getSnapshot 要求） */
export interface AboutDialogState {
  /** 开合态（App.tsx 挂载条件 + overlayOpen 名单消费） */
  open: boolean;
}

const INITIAL_STATE: AboutDialogState = { open: false };

let current: AboutDialogState = INITIAL_STATE;
const listeners = new Set<() => void>();

function notify(): void {
  // 快照迭代：监听器回调内再入（如退订）不破坏本次遍历（recall-dialog/clip-dialog 同款防御）
  for (const listener of [...listeners]) {
    listener();
  }
}

function setState(next: AboutDialogState): void {
  if (current.open === next.open) return;
  current = next;
  notify();
}

/** 快照读取（useSyncExternalStore getSnapshot——引用稳定：仅写入面替换） */
export function getAboutDialogState(): AboutDialogState {
  return current;
}

/** 订阅（App.tsx 挂载条件/AboutDialog 消费共用——组件卸载自动退订零泄漏） */
export function subscribeAboutDialog(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** 消费面 hook（App.tsx 挂载条件 + AboutDialog 开合读取） */
export function useAboutDialogState(): AboutDialogState {
  return useSyncExternalStore(subscribeAboutDialog, getAboutDialogState);
}

/** overlayOpen 名单消费面（App.tsx 快捷键上下文——keydown 时刻 plain 读取零订阅；
 *  isRecallDialogOpen 同款） */
export function isAboutDialogOpen(): boolean {
  return current.open;
}

/** 打开关于对话框（设置面「关于」分区按钮单入口——登记：不挂 palette（关于面低频
 *  非工作流动线，OQ9 双入口原则不适用单入口面）；已开再入同值零通知） */
export function openAboutDialog(): void {
  setState({ open: true });
}

/** 关闭关于对话框（Esc/遮罩外关闭按钮共用路径；已关早退零通知——零任务锁即关） */
export function closeAboutDialog(): void {
  setState(INITIAL_STATE);
}

/**
 * closeTopLayer 尝试关闭关于对话框（Esc 序表 settingsOpen 之前插位——关于面浮于设置面
 * 之上上层先关；design 四处同步之②）：true = 曾打开且已消费（层消费语义——recallDialog
 * 零锁族同口径）；false = 未打开。
 */
export function tryCloseAboutDialog(): boolean {
  if (!current.open) return false;
  closeAboutDialog();
  return true;
}