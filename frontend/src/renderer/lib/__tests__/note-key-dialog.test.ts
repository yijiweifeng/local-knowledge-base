/**
 * C106 笔记密钥对话框信号源单测（0.21.0 expert-team-21 易用性专项 iter-1——已建面补测；
 * test-plan §2.2 AC-01 九例 + §1.3 B 档信号源直测口径；体例 = tab-state.test.ts 信号源纯核面
 * 先例同族）。
 *
 * 零改动纪律：lib/note-key-dialog.ts 源码 122 行零触碰（spec §7 视图清单「note-key-dialog.ts
 * 信号源（零改动）」——本文件纯消费方）；§1.5 已建面补测例外口径——import 面全既有零 TS2307，
 * 断言现值行为即绿或红显形缺陷（红 = 缺陷登记打回非预期红；R1 死入口修复数据面自证）。
 *
 * 模块级信号源状态跨例持久面——beforeEach resetToClosed 复位纪律保证例序独立；零 window 依赖
 * （源码仅 react import——test-plan §1.1 结论 2 探针实证可收集）。
 */
import { describe, it, expect, beforeEach } from 'vitest';
import {
  getNoteKeyDialogState,
  subscribeNoteKeyDialog,
  isNoteKeyDialogOpen,
  openNoteKeyDialog,
  closeNoteKeyDialog,
  setNoteKeyBusy,
  tryCloseNoteKeyDialog
} from '../note-key-dialog';

/** 任务锁期先解除再关闭的复位（模块级状态跨例持久——例序独立纪律） */
function resetToClosed(): void {
  if (getNoteKeyDialogState().busy) setNoteKeyBusy(false);
  closeNoteKeyDialog();
}

beforeEach(() => {
  resetToClosed();
});

describe('C106 note-key-dialog 信号源（AC-01——R1 死入口修复数据面自证）', () => {
  it('例1 palette 动作同信号源：openNoteKeyDialog("encrypt", id) 四键逐键写入正确（commands.ts note.encrypt run 消费同函数——源码头注承载面）', () => {
    openNoteKeyDialog('encrypt', 'note-1');
    const s = getNoteKeyDialogState();
    expect(s.open, 'open 态写入').toBe(true);
    expect(s.mode, 'mode = encrypt（palette note.encrypt 入口态）').toBe('encrypt');
    expect(s.busy, 'busy 初始解除（任务锁零残留）').toBe(false);
    expect(s.noteId, 'noteId 目标笔记传递').toBe('note-1');
  });

  it('例2 三态入口：unlock/decrypt 模式与 noteId 正确传递（mode 三态一对话框——OQ9 多入口防行为分叉）', () => {
    openNoteKeyDialog('unlock', 'note-locked');
    expect(getNoteKeyDialogState().mode, 'unlock 态（selectNote 错误路由/锁定态自动面）').toBe('unlock');
    expect(getNoteKeyDialogState().noteId).toBe('note-locked');
    // 非 busy 期重开 = 模式/noteId 覆写转移（多入口切换面——:95 守卫仅拦 busy 期）
    openNoteKeyDialog('decrypt', 'note-decrypt');
    const s = getNoteKeyDialogState();
    expect(s.mode, 'decrypt 态（viewer-meta 徽标邻位入口④）').toBe('decrypt');
    expect(s.noteId).toBe('note-decrypt');
    expect(s.open).toBe(true);
  });

  it('例3 busy 任务锁：open 且 busy 时再入 openNoteKeyDialog no-op（:95 守卫——importDialog/clipDialog 任务锁族纪律）', () => {
    openNoteKeyDialog('encrypt', 'note-1');
    setNoteKeyBusy(true);
    openNoteKeyDialog('decrypt', 'note-2'); // busy 期再入——no-op（模式/目标零漂移）
    const s = getNoteKeyDialogState();
    expect(s.mode, 'busy 期模式锁定 encrypt').toBe('encrypt');
    expect(s.noteId, 'busy 期目标锁定 note-1').toBe('note-1');
    expect(s.busy).toBe(true);
  });

  it('例4 closeNoteKeyDialog busy 期不关（:102 早退——遮罩/Esc 不关纪律）；busy 解除后可关', () => {
    openNoteKeyDialog('unlock', 'note-1');
    setNoteKeyBusy(true);
    closeNoteKeyDialog();
    expect(isNoteKeyDialogOpen(), 'busy 期关闭被拒（层序 closeTopLayer 同纪律——tryClose 消费面）').toBe(true);
    setNoteKeyBusy(false);
    closeNoteKeyDialog();
    expect(isNoteKeyDialogOpen(), 'busy 解除后关闭成功').toBe(false);
  });

  it('例5 setNoteKeyBusy 关框后零效防御（:109 open=false 早退零通知——关框后调用零效面）', () => {
    let notifyCount = 0;
    const unsubscribe = subscribeNoteKeyDialog(() => {
      notifyCount += 1;
    });
    try {
      setNoteKeyBusy(true); // 关框态早退——零效零通知
      expect(getNoteKeyDialogState().busy, '关框后 busy 置位零效').toBe(false);
      expect(getNoteKeyDialogState().open).toBe(false);
      expect(notifyCount, '早退零通知（监听器零触发）').toBe(0);
    } finally {
      unsubscribe();
    }
  });

  it('例6 tryCloseNoteKeyDialog 层语义：开→关闭且 true；关→false；busy 期→true 但仍开（层消费语义——:113-116 头注）', () => {
    expect(tryCloseNoteKeyDialog(), '关框态 false（未打开零消费）').toBe(false);
    openNoteKeyDialog('encrypt', 'note-1');
    expect(tryCloseNoteKeyDialog(), '打开态 true（Esc 序表工具对话框族段末消费）').toBe(true);
    expect(isNoteKeyDialogOpen(), '消费后已关闭').toBe(false);
    // busy 期层消费语义：closeTopLayer 返回 true（层已消费——序表推进）但 closeNoteKeyDialog
    // 内部 no-op 仍开（clipDialog/renameConfirm 先例同口径——信号源头注 :113-116 逐字）
    openNoteKeyDialog('unlock', 'note-1');
    setNoteKeyBusy(true);
    expect(tryCloseNoteKeyDialog(), 'busy 期层消费返回 true').toBe(true);
    expect(isNoteKeyDialogOpen(), 'busy 期实际仍开（任务锁不关）').toBe(true);
  });

  it('例7 isNoteKeyDialogOpen = overlayOpen 第 21 项消费面（App.tsx keydown 时刻 plain 读取同源——21 项零增量自证）', () => {
    expect(isNoteKeyDialogOpen(), '关框态 false').toBe(false);
    openNoteKeyDialog('encrypt', 'note-1');
    expect(isNoteKeyDialogOpen(), '打开态 true（App overlayOpen 名单第 21 项读取面）').toBe(true);
    closeNoteKeyDialog();
    expect(isNoteKeyDialogOpen(), '关闭后回落 false').toBe(false);
  });

  it('例8 顺序状态旅程全路径：open → busy 置位 → close 被拒 → busy 解除 → close 成功回初始态深相等', () => {
    openNoteKeyDialog('decrypt', 'note-9');
    setNoteKeyBusy(true);
    closeNoteKeyDialog(); // busy 期被拒
    expect(isNoteKeyDialogOpen(), '旅程中段：仍开').toBe(true);
    setNoteKeyBusy(false);
    closeNoteKeyDialog(); // 解除后成功
    // 终态 = INITIAL_STATE 字面量深相等（源码 :43——INITIAL_STATE 未导出面，字面量口径登记；
    // closeNoteKeyDialog :103 setState(INITIAL_STATE) 全四键回落——mode 回缺省 'encrypt'）
    expect(getNoteKeyDialogState(), '旅程终态深相等初始态').toEqual({ open: false, mode: 'encrypt', busy: false, noteId: '' });
  });

  it('例9 快照引用稳定性 + 订阅通知计数（零写入同引用；写入恰一次；同值守卫零通知；退订后零通知零泄漏）', () => {
    const a = getNoteKeyDialogState();
    const b = getNoteKeyDialogState();
    expect(a, '零写入两次读取同引用（useSyncExternalStore getSnapshot 要求——:31 头注）').toBe(b);
    let notifyCount = 0;
    const unsubscribe = subscribeNoteKeyDialog(() => {
      notifyCount += 1;
    });
    try {
      openNoteKeyDialog('encrypt', 'note-1');
      expect(notifyCount, '首次写入 notify 恰一次').toBe(1);
      openNoteKeyDialog('encrypt', 'note-1'); // 同值写入——setState 等值守卫（:55-66）零通知
      expect(notifyCount, '同值写入等值守卫零通知（引用稳定语义）').toBe(1);
      unsubscribe();
      closeNoteKeyDialog();
      expect(notifyCount, '退订后零通知（零泄漏——组件卸载自动退订面）').toBe(1);
    } finally {
      unsubscribe(); // 双保险退订（delete 幂等——已退订零效）
    }
  });
});