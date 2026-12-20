/**
 * bulkExportPdfSelected 编排单测（0.15.0 批次 4 C69，迭代 39/T09；设计 D4①③④/§1.9）：
 * window.kb（preload 原始 API）信封桩注入（title-collision.test 先例同款）——
 * 目录对话框取消 no-op / 成功路径（dir 载荷 + pdfLastDir 回写 + 终态文案）/ 进度双呈现
 * （导出时刻 pdfBatchProgressText 捕获）/ 篇间取消检查点 / 单篇失败不中断（failReasons）/
 * 守卫族（三向互斥 + 空选中）/ startBulkRun 互斥守卫一行 / cancelBulkPdf/dismissPdfBatchResult。
 * 真实窗口与打印管线为隔离手工验证项（mock 面豁免口径——pdf-export.test 同款）。
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  bulkExportPdfSelected,
  bulkTrashSelected,
  cancelBulkPdf,
  dismissPdfBatchResult,
  store
} from '../../state/store';
import type { Note } from '../../../shared/types';

/** 构造测试笔记（无媒体引用——assembleExportHtml 纯路径 node 可跑） */
function mkNote(id: string, title: string): Note {
  return {
    meta: { id, type: 'note', title, tags: [], createdAt: '', updatedAt: '2025-01-01T00:00:00.000Z' },
    body: '纯文本正文',
    relativePath: `notes/${id}.md`
  };
}

interface Harness {
  chooseDirResult: string | null;
  failOnNoteIds: Set<string>;
  exportCalls: Array<{ payload: Record<string, unknown>; progressTextAtCall: string }>;
}

let harness: Harness;
const savedWindow = (globalThis as unknown as { window?: unknown }).window;

beforeEach(() => {
  harness = { chooseDirResult: '/out-dir', failOnNoteIds: new Set(), exportCalls: [] };
  const ok = <T>(data: T) => Promise.resolve({ ok: true as const, data });
  const kb = {
    noteList: () => ok([] as Note[]),
    tagList: () => ok([] as string[]),
    noteListTrash: () => ok([] as Note[]),
    prefsGet: () => ok({ version: 2, pins: [], recent: [], tagColors: {}, queries: [], lastBackupAt: null, locks: [] }),
    bulkStart: () => ok({ runId: 'r1', total: 0 }),
    dialogChooseDir: async () => ok(harness.chooseDirResult),
    noteExportPdf: async (payload: Record<string, unknown>) => {
      harness.exportCalls.push({ payload, progressTextAtCall: store.getSnapshot().pdfBatchProgressText });
      const noteId = payload['noteId'] as string;
      if (harness.failOnNoteIds.has(noteId)) {
        return Promise.resolve({ ok: false as const, error: { code: 'INTERNAL' as const, message: 'PDF 导出失败：磁盘只读' } });
      }
      return ok({ fileName: 'x.pdf' });
    }
  };
  (globalThis as unknown as { window: unknown }).window = { kb, confirm: () => true };
  store.set({
    notes: [],
    bulkSelectedIds: [],
    bulkMode: true,
    bulkProgress: null,
    bulkResult: null,
    pendingBulkRequest: null,
    statusMessage: null,
    viewTrash: false,
    viewTodos: false,
    searchHits: null,
    filterType: null,
    filterTag: null,
    pdfLastDir: '',
    pdfBatchRunning: false,
    pdfCancelRequested: false,
    pdfBatchProgressText: '',
    pdfBatchResult: null
  });
});

afterEach(() => {
  (globalThis as unknown as { window?: unknown }).window = savedWindow;
});

function seedNotes(...titles: string[]): void {
  const notes = titles.map((t, i) => mkNote(`n${i}`, t));
  store.set({ notes, bulkSelectedIds: notes.map((n) => n.meta.id) });
}

describe('bulkExportPdfSelected 编排（C69 渲染层串行——守卫/目录/循环/取消/终态）', () => {
  it('目录对话框取消 → no-op 零状态变更（pdfLastDir/pdfBatchRunning/pdfBatchResult 全不动）', async () => {
    harness.chooseDirResult = null;
    seedNotes('甲');
    await bulkExportPdfSelected();
    const s = store.getSnapshot();
    expect(s.pdfLastDir).toBe('');
    expect(s.pdfBatchRunning).toBe(false);
    expect(s.pdfBatchResult).toBeNull();
    expect(harness.exportCalls).toHaveLength(0);
    expect(s.statusMessage).toBeNull();
  });

  it('成功路径：dir 两态载荷 + pdfLastDir 会话回写 + 终态文案定稿 + 进度双呈现', async () => {
    seedNotes('甲', '乙');
    await bulkExportPdfSelected();
    const s = store.getSnapshot();
    expect(s.pdfLastDir).toBe('/out-dir'); // 会话回写
    expect(s.pdfBatchRunning).toBe(false);
    expect(s.pdfBatchResult).toEqual({ okCount: 2, failCount: 0, failReasons: [], dir: '/out-dir' });
    expect(s.statusMessage?.text).toBe('PDF 导出完成：成功 2 个 · 失败 0 个');
    // dir 两态载荷（每篇 dir 字段在位——主进程目录写入分支判据）
    expect(harness.exportCalls).toHaveLength(2);
    expect(harness.exportCalls.every((c) => c.payload['dir'] === '/out-dir')).toBe(true);
    // 进度双呈现（导出时刻 pdfBatchProgressText 与状态栏同源——「正在导出 PDF {i}/{N}…」）
    expect(harness.exportCalls[0].progressTextAtCall).toBe('正在导出 PDF 1/2…');
    expect(harness.exportCalls[1].progressTextAtCall).toBe('正在导出 PDF 2/2…');
  });

  it('篇间取消检查点：置位后当前篇完成即终态（「已取消：已完成部分保留」C25 纪律）', async () => {
    seedNotes('甲', '乙', '丙');
    // 首篇导出时刻置位取消请求（第二篇前检查点生效——第三篇不执行）
    const orig = harness.exportCalls;
    void orig;
    const noteExportSpy = (globalThis as unknown as { window: { kb: { noteExportPdf: (p: Record<string, unknown>) => Promise<unknown> } } }).window.kb.noteExportPdf;
    (globalThis as unknown as { window: { kb: { noteExportPdf: (p: Record<string, unknown>) => Promise<unknown> } } }).window.kb.noteExportPdf = async (p: Record<string, unknown>) => {
      const r = await noteExportSpy(p);
      store.set({ pdfCancelRequested: true }); // 首篇完成后置位 → 篇间检查点
      return r;
    };
    await bulkExportPdfSelected();
    const s = store.getSnapshot();
    expect(harness.exportCalls).toHaveLength(1); // 第三篇不执行
    expect(s.pdfBatchResult).toEqual({ okCount: 1, failCount: 0, failReasons: [], dir: '/out-dir' });
    expect(s.statusMessage?.text).toBe('已取消：已完成部分保留（已导出 1 个文件）');
    expect(s.pdfBatchRunning).toBe(false);
    expect(s.pdfCancelRequested).toBe(false); // 终态复位
  });

  it('单篇失败不中断：failReasons 逐条 + 成功计数正确 + 完成文案（runSerial 口径同款）', async () => {
    seedNotes('甲', '乙');
    harness.failOnNoteIds.add('n1'); // 第二篇失败
    await bulkExportPdfSelected();
    const s = store.getSnapshot();
    expect(s.pdfBatchResult?.okCount).toBe(1);
    expect(s.pdfBatchResult?.failCount).toBe(1);
    expect(s.pdfBatchResult?.failReasons).toEqual([{ title: '乙', reason: 'PDF 导出失败：磁盘只读' }]);
    expect(s.statusMessage?.text).toBe('PDF 导出完成：成功 1 个 · 失败 1 个');
  });

  it('守卫族：三向互斥（bulkProgress 占用）拒绝 + 空选中提示', async () => {
    store.set({ bulkProgress: { runId: 'x', operation: 'tag', state: 'running', current: 1, total: 1, successCount: 0, skipCount: 0, failCount: 0 } });
    seedNotes('甲');
    await bulkExportPdfSelected();
    expect(store.getSnapshot().statusMessage?.text).toBe('已有 PDF 导出任务进行中');
    expect(harness.exportCalls).toHaveLength(0);
    // 空选中 → 提示（不触达目录对话框）
    store.set({ bulkProgress: null, bulkSelectedIds: [] });
    await bulkExportPdfSelected();
    expect(store.getSnapshot().statusMessage?.text).toBe('请先勾选要操作的笔记');
    expect(harness.exportCalls).toHaveLength(0);
  });

  it('startBulkRun 互斥守卫一行：批量 PDF 运行中拒绝既有批量操作发起（D4③）', async () => {
    store.set({ pdfBatchRunning: true });
    seedNotes('甲', '乙', '丙');
    await bulkTrashSelected(); // ≤20 直通 startBulkRun → 守卫拒绝
    expect(store.getSnapshot().statusMessage?.text).toBe('已有 PDF 导出任务进行中');
    expect(store.getSnapshot().pendingBulkRequest).toBeNull(); // 未登记未发起
  });

  it('pdfLastDir 会话记忆：二次发起 defaultPath 携带上次目录（stub 捕获 options）', async () => {
    seedNotes('甲');
    await bulkExportPdfSelected();
    expect(store.getSnapshot().pdfLastDir).toBe('/out-dir');
    // 二次发起：dialogChooseDir options.defaultPath 携带（经第二次调用路径验证）
    let seenDefault: string | undefined;
    const kb = (globalThis as unknown as { window: { kb: Record<string, unknown> } }).window.kb;
    const origChoose = kb['dialogChooseDir'];
    kb['dialogChooseDir'] = async (options?: { defaultPath?: string }) => {
      seenDefault = options?.defaultPath;
      return (origChoose as (o?: unknown) => Promise<unknown>)(options);
    };
    await bulkExportPdfSelected();
    expect(seenDefault).toBe('/out-dir');
  });

  it('cancelBulkPdf/dismissPdfBatchResult：篇间检查点置位与终态卡关闭', async () => {
    store.set({ pdfBatchRunning: true });
    cancelBulkPdf();
    expect(store.getSnapshot().pdfCancelRequested).toBe(true);
    // 非运行中置位防御（no-op）
    store.set({ pdfBatchRunning: false, pdfCancelRequested: false });
    cancelBulkPdf();
    expect(store.getSnapshot().pdfCancelRequested).toBe(false);
    // 终态卡关闭
    store.set({ pdfBatchResult: { okCount: 1, failCount: 0, failReasons: [], dir: '/d' } });
    dismissPdfBatchResult();
    expect(store.getSnapshot().pdfBatchResult).toBeNull();
  });
});