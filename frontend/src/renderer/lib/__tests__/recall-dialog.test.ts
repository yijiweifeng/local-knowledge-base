/**
 * 回顾面板信号源单测（expert-team-25 it2 v0.32.0——design §6；体例 = note-key-dialog.test.ts
 * C106 信号源直测先例同族）。零任务锁面（纯浏览单键 {open}）——busy 族例不适用零涉。
 * 模块级状态跨例持久——beforeEach closeRecallDialog 复位纪律保证例序独立；零 window 依赖。
 */
import { describe, it, expect, beforeEach } from 'vitest';
import {
  getRecallDialogState,
  subscribeRecallDialog,
  isRecallDialogOpen,
  openRecallDialog,
  closeRecallDialog,
  tryCloseRecallDialog
} from '../recall-dialog';

beforeEach(() => {
  closeRecallDialog();
});

describe('回顾面板信号源（lib/recall-dialog——C-19 模块级）', () => {
  it('例1 open/close 状态直持：openRecallDialog 写入 true / closeRecallDialog 回落 false', () => {
    expect(getRecallDialogState().open).toBe(false);
    openRecallDialog();
    expect(getRecallDialogState().open).toBe(true);
    closeRecallDialog();
    expect(getRecallDialogState().open).toBe(false);
  });

  it('例2 tryCloseRecallDialog 层语义：关→false 零消费；开→true 且已关（Esc 序表层消费）', () => {
    expect(tryCloseRecallDialog(), '关框态 false（未打开零消费）').toBe(false);
    openRecallDialog();
    expect(tryCloseRecallDialog(), '打开态 true（Esc 序表工具对话框族段末消费）').toBe(true);
    expect(isRecallDialogOpen(), '消费后已关闭').toBe(false);
  });

  it('例3 isRecallDialogOpen = overlayOpen 第 23 项消费面（App.tsx keydown 时刻 plain 读取同源）', () => {
    expect(isRecallDialogOpen()).toBe(false);
    openRecallDialog();
    expect(isRecallDialogOpen(), '打开态 true（App overlayOpen 名单第 23 项读取面）').toBe(true);
    closeRecallDialog();
    expect(isRecallDialogOpen(), '关闭后回落 false').toBe(false);
  });

  it('例4 快照引用稳定 + 订阅通知计数：零写入同引用；开恰一次；已开再入同值零通知；退订后零通知', () => {
    const a = getRecallDialogState();
    const b = getRecallDialogState();
    expect(a, '零写入两次读取同引用（useSyncExternalStore getSnapshot 要求）').toBe(b);
    let notifyCount = 0;
    const unsubscribe = subscribeRecallDialog(() => {
      notifyCount += 1;
    });
    try {
      openRecallDialog();
      expect(notifyCount, '首次写入 notify 恰一次').toBe(1);
      openRecallDialog(); // 已开同值——setState 等值守卫零通知
      expect(notifyCount, '同值写入等值守卫零通知（引用稳定语义）').toBe(1);
      unsubscribe();
      closeRecallDialog();
      expect(notifyCount, '退订后零通知（零泄漏）').toBe(1);
    } finally {
      unsubscribe(); // 双保险退订（delete 幂等）
    }
  });

  it('例5 关框态 close 零效防御：已关再关零通知零状态漂移', () => {
    let notifyCount = 0;
    const unsubscribe = subscribeRecallDialog(() => {
      notifyCount += 1;
    });
    try {
      closeRecallDialog(); // 关框态同值守卫早退——零效零通知
      expect(notifyCount).toBe(0);
      expect(getRecallDialogState()).toEqual({ open: false });
    } finally {
      unsubscribe();
    }
  });

  it('例6 开→关旅程终态深相等初始态（{ open: false } 字面量口径）', () => {
    openRecallDialog();
    closeRecallDialog();
    expect(getRecallDialogState()).toEqual({ open: false });
  });
});