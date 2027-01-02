/**
 * C41 每日笔记纯函数单测（50 迭代计划批次 1 T09，设计 1.12 口径钉死）：
 * dailyNoteTitle 固定时钟注入（本地时区 YYYY-MM-DD、月末/年末/闰日边界、个位数补零）；
 * pickDailyNote 精确匹配（大小写敏感/去首尾空格/无命中 null）；多篇同名取 updatedAt 最新；空 notes。
 */
import { describe, it, expect } from 'vitest';
import { dailyNoteTitle, pickDailyNote } from '../daily-note';
import type { Note } from '../../../shared/types';

/** 构造测试用最小笔记（标题 + updatedAt） */
function note(id: string, title: string, updatedAt: string): Note {
  return {
    meta: { id, type: 'note', title, tags: [], createdAt: '', updatedAt },
    body: '',
    relativePath: `notes/${id}.md`
  };
}

describe('dailyNoteTitle（本地时区固定时钟注入）', () => {
  it('本地时区 YYYY-MM-DD（非 UTC——本地月份/日期分量直接取用）', () => {
    // 本地构造（月份 0 起）：2026-12-20
    expect(dailyNoteTitle(new Date(2026, 11, 20))).toBe('2026-12-20');
    // UTC 与本地分歧场景：本地 2026-01-01 00:30 在 UTC 可能是上一年——本地分量仍为 2026-01-01
    expect(dailyNoteTitle(new Date(2026, 0, 1, 0, 30))).toBe('2026-01-01');
  });

  it('个位数月/日补零', () => {
    expect(dailyNoteTitle(new Date(2026, 8, 5))).toBe('2026-09-05');
    expect(dailyNoteTitle(new Date(2026, 2, 15))).toBe('2026-03-15');
  });

  it('月末/年末边界', () => {
    expect(dailyNoteTitle(new Date(2026, 1, 28))).toBe('2026-02-28'); // 平年二月末
    expect(dailyNoteTitle(new Date(2026, 11, 31))).toBe('2026-12-31'); // 年末
    expect(dailyNoteTitle(new Date(2027, 0, 1))).toBe('2027-01-01'); // 跨年
  });

  it('闰日边界：闰年 2-29 合法；平年 2-28 为二月末', () => {
    expect(dailyNoteTitle(new Date(2024, 1, 29))).toBe('2024-02-29'); // 闰年
    expect(dailyNoteTitle(new Date(2026, 1, 28))).toBe('2026-02-28'); // 平年
  });
});

describe('pickDailyNote（标题精确匹配 + 多篇兜底）', () => {
  it('精确命中（同日重复执行幂等打开既有篇）', () => {
    const notes = [note('a', '2026-12-20', '2026-12-20T08:00:00.000Z')];
    expect(pickDailyNote(notes, '2026-12-20')?.meta.id).toBe('a');
  });

  it('大小写敏感（拉丁字母标题场景）：大小写不同不匹配', () => {
    const notes = [note('a', 'Daily', '2026-12-20T08:00:00.000Z')];
    expect(pickDailyNote(notes, 'daily')).toBeNull();
  });

  it('去首尾空格口径：标题与查询各自 trim 后比对', () => {
    const notes = [note('a', ' 2026-12-20 ', '2026-12-20T08:00:00.000Z')];
    expect(pickDailyNote(notes, '2026-12-20')?.meta.id).toBe('a');
    expect(pickDailyNote(notes, '  2026-12-20  ')?.meta.id).toBe('a');
  });

  it('无命中 → null（调用方走新建分支）；空 notes → null', () => {
    expect(pickDailyNote([note('a', '2026-12-19', '2026-12-19T08:00:00.000Z')], '2026-12-20')).toBeNull();
    expect(pickDailyNote([], '2026-12-20')).toBeNull();
  });

  it('多篇同名取 updatedAt 最新（ISO 字符串比较）', () => {
    const notes = [
      note('old', '2026-12-20', '2026-12-20T08:00:00.000Z'),
      note('newest', '2026-12-20', '2026-12-20T18:30:00.000Z'),
      note('mid', '2026-12-20', '2026-12-20T12:00:00.000Z')
    ];
    expect(pickDailyNote(notes, '2026-12-20')?.meta.id).toBe('newest');
    // 乱序输入同口径
    expect(pickDailyNote([notes[2], notes[0], notes[1]], '2026-12-20')?.meta.id).toBe('newest');
  });
});