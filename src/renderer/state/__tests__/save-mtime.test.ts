/**
 * saveSelected 保存后 mtime 乐观锁基准刷新单测（批次 5 P1 BugFix——连续保存自冲突）。
 * 缺陷机理：updateNote 成功后磁盘 mtime 已随本次写入推进，但 selectedMtimeMs 仍停留
 * selectNote 时置的旧基准——「编辑 → 保存（退编辑态）→ 再点编辑 → 再输入 → Ctrl+S」
 * 以旧基准比对已推进的磁盘 mtime → 假 ConflictError（core/note-service.update 精确比对），
 * commitDraft CONFLICT 分支 window.confirm「覆盖保存/放弃」嵌套循环阻塞渲染层。
 * 修复：saveSelected 成功路径 best-effort readNote 重读刷新基准（重读失败回落原基准）。
 * 直测口径（shortcuts.test 传递 import 先例）：vi.mock ../api/kb 捕获 IPC 调用面，
 * 本测试只锁渲染层基准刷新语义，主进程冲突检查语义零改动（外部变更检测行为不变）。
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';

vi.mock('../../api/kb', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/kb')>();
  return {
    ...actual,
    kb: {
      ...actual.kb,
      readNote: vi.fn(),
      updateNote: vi.fn(),
      listTags: vi.fn()
    }
  };
});

import { saveSelected, store } from '../store';
import { kb } from '../../api/kb';
import type { Note } from '../../../shared/types';

const NOTE_ID = 'note-mtime-a';
const BASE_MTIME = 1000; // selectNote 时置的初始基准
const NEXT_MTIME = 2000; // 第一次保存后磁盘推进到的 mtime

/** 构造测试用最小笔记对象 */
function makeNote(id: string, title: string, body: string): Note {
  return {
    meta: { id, type: 'note', title, tags: [], createdAt: '', updatedAt: '' },
    body,
    relativePath: `notes/${id}.md`
  };
}

describe('saveSelected 保存后乐观锁基准刷新（批次 5 P1 BugFix）', () => {
  beforeEach(() => {
    vi.mocked(kb.readNote).mockReset();
    vi.mocked(kb.updateNote).mockReset();
    vi.mocked(kb.listTags).mockReset();
    vi.mocked(kb.listTags).mockResolvedValue([]); // refreshTags 搭车调用静默清空
    store.set({ selected: null, selectedMtimeMs: 0, editing: false, notes: [], statusMessage: null });
  });

  it('保存成功后 selectedMtimeMs 刷新为 readNote 重读新值（连续保存自冲突主修复）', async () => {
    store.set({ selected: makeNote(NOTE_ID, '标题', '旧正文'), selectedMtimeMs: BASE_MTIME });
    const updated = makeNote(NOTE_ID, '标题', '新正文');
    vi.mocked(kb.updateNote).mockResolvedValue(updated);
    vi.mocked(kb.readNote).mockResolvedValue({ note: updated, mtimeMs: NEXT_MTIME });

    const result = await saveSelected({ title: '标题', tags: [], body: '新正文' });

    expect(result).toBe(updated); // 返回值语义不变
    // 提交时仍用旧基准（乐观锁提交语义不变——本用例只锁「成功后刷新」）
    expect(vi.mocked(kb.updateNote)).toHaveBeenCalledWith(NOTE_ID, expect.objectContaining({ body: '新正文' }), BASE_MTIME);
    expect(store.getSnapshot().selectedMtimeMs).toBe(NEXT_MTIME); // 关键断言：基准已刷新
    expect(store.getSnapshot().editing).toBe(false); // 保存成功退编辑态语义不变
    expect(store.getSnapshot().statusMessage).toEqual({ kind: 'info', text: '已保存' }); // 成功终态语义不变
  });

  it('readNote 重读失败：保存成功语义不变，基准回落保留原值（best-effort）', async () => {
    store.set({ selected: makeNote(NOTE_ID, '标题', '旧正文'), selectedMtimeMs: BASE_MTIME });
    const updated = makeNote(NOTE_ID, '标题', '新正文');
    vi.mocked(kb.updateNote).mockResolvedValue(updated);
    vi.mocked(kb.readNote).mockRejectedValue(new Error('IPC 断连'));

    const result = await saveSelected({ title: '标题', tags: [], body: '新正文' });

    expect(result).toBe(updated); // 保存成功语义不阻断
    expect(store.getSnapshot().selectedMtimeMs).toBe(BASE_MTIME); // 基准回落原值（不写入错误值）
    expect(store.getSnapshot().editing).toBe(false);
    expect(store.getSnapshot().statusMessage).toEqual({ kind: 'info', text: '已保存' });
  });

  it('连续保存同一篇不切换：第二次保存以刷新后基准提交（假 ConflictError 回归锁）', async () => {
    store.set({ selected: makeNote(NOTE_ID, '标题', 'v0'), selectedMtimeMs: BASE_MTIME });
    const v1 = makeNote(NOTE_ID, '标题', 'v1');
    const v2 = makeNote(NOTE_ID, '标题', 'v2');
    vi.mocked(kb.updateNote).mockResolvedValueOnce(v1).mockResolvedValueOnce(v2);
    // 第一次保存后磁盘推进 NEXT_MTIME、第二次推进 NEXT_MTIME+1（模拟 watcher 前的连续自写）
    vi.mocked(kb.readNote)
      .mockResolvedValueOnce({ note: v1, mtimeMs: NEXT_MTIME })
      .mockResolvedValueOnce({ note: v2, mtimeMs: NEXT_MTIME + 1 });

    await saveSelected({ title: '标题', tags: [], body: 'v1' }); // 第一次保存（基准 1000 → 刷新 2000）
    await saveSelected({ title: '标题', tags: [], body: 'v2' }); // 模拟「再点编辑 → 再输入 → Ctrl+S」

    expect(vi.mocked(kb.updateNote)).toHaveBeenCalledTimes(2);
    expect(vi.mocked(kb.updateNote)).toHaveBeenNthCalledWith(1, NOTE_ID, expect.objectContaining({ body: 'v1' }), BASE_MTIME);
    // 关键断言：第二次提交基准 = 第一次保存后刷新的值（修复前此处仍为 BASE_MTIME → 假 CONFLICT）
    expect(vi.mocked(kb.updateNote)).toHaveBeenNthCalledWith(2, NOTE_ID, expect.objectContaining({ body: 'v2' }), NEXT_MTIME);
    expect(store.getSnapshot().selectedMtimeMs).toBe(NEXT_MTIME + 1);
  });
});