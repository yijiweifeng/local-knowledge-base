/**
 * CR-08 confirm-dialog 信号源单测（expert-team-27 it1 v0.37.0——node 环境）：
 * ① 无 UI 环境回退路径（document undefined → window.confirm 桩——delete-confirm.test
 *    编排面先例同款 globalThis.window 注入测后恢复；既有测试零改动沿用的契约面）；
 * ② Promise 路径（document 桩模拟浏览器环境——resolveConfirm 结清/取消/重入旧结清）；
 * ③ overlayOpen 消费面 isConfirmDialogOpen 与状态同源；④ 订阅通知面。
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  getConfirmDialogState,
  isConfirmDialogOpen,
  openConfirm,
  resolveConfirm,
  subscribeConfirmDialog
} from '../confirm-dialog';

type GlobalRecord = { window?: unknown; document?: unknown };
const saved = {
  window: (globalThis as GlobalRecord).window,
  document: (globalThis as GlobalRecord).document
};

beforeEach(() => {
  // 每用例净态：清在途 promise（上一用例泄漏防御）
  resolveConfirm(false);
});

afterEach(() => {
  const record = globalThis as GlobalRecord;
  if (saved.window === undefined) delete record.window;
  else record.window = saved.window;
  if (saved.document === undefined) delete record.document;
  else record.document = saved.document;
});

describe('CR-08 无 UI 环境回退路径（node 测试契约——既有 window.confirm 桩零改动沿用）', () => {
  it('document undefined → 回退 window.confirm：message 原样透传，返回值直传', async () => {
    const captured: string[] = [];
    (globalThis as GlobalRecord).window = {
      confirm: (msg: string): boolean => {
        captured.push(msg);
        return true;
      }
    };
    delete (globalThis as GlobalRecord).document;
    const ok = await openConfirm({ title: '测试标题', message: '第一行\n第二行' });
    expect(ok).toBe(true);
    expect(captured).toEqual(['第一行\n第二行']);
    expect(isConfirmDialogOpen()).toBe(false); // 回退路径不入模态态
  });

  it('回退取消路径：window.confirm 返回 false → openConfirm resolve false', async () => {
    (globalThis as GlobalRecord).window = { confirm: (): boolean => false };
    delete (globalThis as GlobalRecord).document;
    const ok = await openConfirm({ title: 'T', message: 'M' });
    expect(ok).toBe(false);
  });
});

describe('CR-08 Promise 路径（document 在场——浏览器环境模态消费契约）', () => {
  beforeEach(() => {
    (globalThis as GlobalRecord).document = {};
  });

  it('open 置模态态 → resolveConfirm(true) 结清 true 并复位', async () => {
    const promise = openConfirm({ title: '清空回收站', message: '不可恢复。', confirmText: '清空', danger: true });
    expect(isConfirmDialogOpen()).toBe(true);
    const state = getConfirmDialogState();
    expect(state.title).toBe('清空回收站');
    expect(state.confirmText).toBe('清空');
    expect(state.danger).toBe(true);
    resolveConfirm(true);
    expect(await promise).toBe(true);
    expect(isConfirmDialogOpen()).toBe(false);
    expect(getConfirmDialogState().open).toBe(false);
  });

  it('resolveConfirm(false) 取消结清（Esc/遮罩语义）', async () => {
    const promise = openConfirm({ title: 'T', message: 'M' });
    resolveConfirm(false);
    expect(await promise).toBe(false);
  });

  it('重入纪律：在途 promise 未结清再次 open → 旧 promise 以 false 结清', async () => {
    const first = openConfirm({ title: 'A', message: 'a' });
    const second = openConfirm({ title: 'B', message: 'b' });
    expect(await first).toBe(false); // 旧结清 false
    expect(getConfirmDialogState().title).toBe('B'); // 新态在场
    resolveConfirm(true);
    expect(await second).toBe(true);
  });

  it('订阅通知面：open/resolve 各触发监听器', () => {
    let calls = 0;
    const unsubscribe = subscribeConfirmDialog(() => {
      calls += 1;
    });
    openConfirm({ title: 'T', message: 'M' });
    expect(calls).toBe(1);
    resolveConfirm(true);
    expect(calls).toBe(2);
    unsubscribe();
  });
});