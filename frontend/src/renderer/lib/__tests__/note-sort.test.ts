/**
 * C33 排序纯函数单测（50 迭代计划批次 1 T01，设计 1.4.2 口径逐项钉死）：
 * 三档排序（updated/created 倒序、title localeCompare zh-Hans-CN 升序）、
 * 同时间戳/同标题并列稳定（比较器相等返 0 + ES2019 稳定排序保持原序）、
 * 空列表/单元素、默认档输出与输入同序（零回归）、不原地排序断言。
 */
import { describe, it, expect } from 'vitest';
import { sortNotes } from '../note-sort';
import type { Note } from '../../../shared/types';

/** 构造测试用最小笔记（只关心 meta 三字段与 id） */
function note(id: string, title: string, updatedAt: string, createdAt = updatedAt): Note {
  return {
    meta: { id, type: 'note', title, tags: [], createdAt, updatedAt },
    body: '',
    relativePath: `notes/${id}.md`
  };
}

describe('sortNotes（C33 三档排序）', () => {
  it('updated 档：updatedAt 倒序（新在前）', () => {
    const notes = [
      note('a', '甲', '2026-01-01T00:00:00.000Z'),
      note('b', '乙', '2026-06-01T00:00:00.000Z'),
      note('c', '丙', '2026-03-01T00:00:00.000Z')
    ];
    expect(sortNotes(notes, 'updated').map((n) => n.meta.id)).toEqual(['b', 'c', 'a']);
  });

  it('created 档：createdAt 倒序（与 updatedAt 无关）', () => {
    const notes = [
      note('a', '甲', '2026-01-01T00:00:00.000Z', '2026-05-01T00:00:00.000Z'),
      note('b', '乙', '2026-09-01T00:00:00.000Z', '2026-02-01T00:00:00.000Z'),
      note('c', '丙', '2026-03-01T00:00:00.000Z', '2026-07-01T00:00:00.000Z')
    ];
    expect(sortNotes(notes, 'created').map((n) => n.meta.id)).toEqual(['c', 'a', 'b']);
  });

  it('title 档：localeCompare zh-Hans-CN 升序', () => {
    const notes = [
      note('a', '周报', '2026-01-01T00:00:00.000Z'),
      note('b', '安排', '2026-01-01T00:00:00.000Z'),
      note('c', '报销', '2026-01-01T00:00:00.000Z')
    ];
    const sorted = sortNotes(notes, 'title');
    // zh-Hans-CN 拼音序：安排 < 报销 < 周报（localeCompare 先例口径，tag-service.ts L20 同函数）
    expect(sorted.map((n) => n.meta.title)).toEqual(['安排', '报销', '周报']);
    expect(sorted.map((n) => n.meta.title)).toEqual(
      [...notes.map((n) => n.meta.title)].sort((x, y) => x.localeCompare(y, 'zh-Hans-CN'))
    );
  });

  it('同时间戳并列稳定：updated 档相等返 0，保持原序（比较器改良钉死）', () => {
    const ts = '2026-06-01T00:00:00.000Z';
    const notes = [note('a', '甲', ts), note('b', '乙', ts), note('c', '丙', ts)];
    expect(sortNotes(notes, 'updated').map((n) => n.meta.id)).toEqual(['a', 'b', 'c']);
    // 原序打乱后并列仍保持传入序（稳定排序语义）
    const shuffled = [note('c', '丙', ts), note('a', '甲', ts), note('b', '乙', ts)];
    expect(sortNotes(shuffled, 'updated').map((n) => n.meta.id)).toEqual(['c', 'a', 'b']);
  });

  it('同标题并列稳定：title 档 localeCompare 相等保持原序', () => {
    const notes = [
      note('a', '同名', '2026-01-01T00:00:00.000Z'),
      note('b', '同名', '2026-02-01T00:00:00.000Z')
    ];
    expect(sortNotes(notes, 'title').map((n) => n.meta.id)).toEqual(['a', 'b']);
  });

  it('空列表直返空数组；单元素直返', () => {
    expect(sortNotes([], 'updated')).toEqual([]);
    const single = [note('a', '甲', '2026-01-01T00:00:00.000Z')];
    expect(sortNotes(single, 'created')).toEqual(single);
    expect(sortNotes(single, 'title')).toEqual(single);
  });

  it('默认档零回归：输入已按 updatedAt 倒序（listAll 现状口径）→ 输出与输入同序', () => {
    const notes = [
      note('a', '甲', '2026-06-01T00:00:00.000Z'),
      note('b', '乙', '2026-03-01T00:00:00.000Z'),
      note('c', '丙', '2026-01-01T00:00:00.000Z')
    ];
    expect(sortNotes(notes, 'updated')).toEqual(notes);
  });

  it('永不原地排序：输入数组序不被改动', () => {
    const notes = [
      note('a', '甲', '2026-01-01T00:00:00.000Z'),
      note('b', '乙', '2026-09-01T00:00:00.000Z')
    ];
    const inputOrder = notes.map((n) => n.meta.id);
    const sorted = sortNotes(notes, 'updated');
    expect(notes.map((n) => n.meta.id)).toEqual(inputOrder); // 输入不动
    expect(sorted).not.toBe(notes); // 返回新数组
    expect(sorted.map((n) => n.meta.id)).toEqual(['b', 'a']);
  });
});