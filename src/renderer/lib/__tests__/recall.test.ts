/**
 * recall 回顾面抽取纯函数测试（expert-team-25 it2 v0.32.0——design §6 测试设计）。
 * 确定性红线：random 注入固定种子 LCG（random-review.ts C36 单测口径承用）；笔记日期
 * 走字符串 slice 口径（零 Date 解析零时区漂移）；「今天」以本地 Date 构造注入。
 */
import { describe, expect, it } from 'vitest';
import type { Note } from '../../../shared/types';
import { RANDOM_SAMPLE_SIZE, buildRecallSets, pickOnThisDay, pickRandomSample } from '../recall';

function makeNote(id: string, createdAt: string): Note {
  return { meta: { id, type: 'note', title: id, tags: [], createdAt, updatedAt: createdAt }, body: '', relativePath: '' };
}

/** 固定种子 LCG（random-review.ts 单测口径承用——确定性断言） */
function lcg(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

describe('pickOnThisDay（当天在历史上）', () => {
  it('往年同月日命中 / 同年排除 / 异月日排除', () => {
    const notes = [
      makeNote('y2024', '2024-12-29T08:00:00.000Z'),
      makeNote('y2025', '2025-12-29T08:00:00.000Z'),
      makeNote('today', '2026-12-29T08:00:00.000Z'), // 同年排除（「历史」语义）
      makeNote('other', '2024-12-30T08:00:00.000Z'), // 异月日排除
      makeNote('other2', '2023-12-28T08:00:00.000Z')
    ];
    const hits = pickOnThisDay(notes, '12-29', 2026);
    expect(hits.map((n) => n.meta.id).sort()).toEqual(['y2024', 'y2025']);
  });

  it('最近年份优先（createdAt 降序）+ 入参零改动', () => {
    const notes = [
      makeNote('a', '2024-12-29T00:00:00.000Z'),
      makeNote('b', '2026-12-29T00:00:00.000Z'), // 同年不入集
      makeNote('c', '2025-12-29T00:00:00.000Z')
    ];
    const snapshot = notes.map((n) => n.meta.id);
    const hits = pickOnThisDay(notes, '12-29', 2026);
    expect(hits.map((n) => n.meta.id)).toEqual(['c', 'a']); // 2025 先于 2024
    expect(notes.map((n) => n.meta.id)).toEqual(snapshot); // filter/sort 新数组零触入参
  });

  it('空池空返回', () => {
    expect(pickOnThisDay([], '12-29', 2026)).toEqual([]);
  });
});

describe('pickRandomSample（随机回顾抽取）', () => {
  const pool = Array.from({ length: 20 }, (_, i) => makeNote(`n${i}`, '2026-01-01T00:00:00.000Z'));

  it('count 截断 + 无重复 + 排除集生效', () => {
    const exclude = new Set(['n0', 'n1', 'n2']);
    const picked = pickRandomSample(pool, 6, exclude, lcg(42));
    expect(picked).toHaveLength(6);
    expect(new Set(picked.map((n) => n.meta.id)).size).toBe(6); // 无重复
    expect(picked.some((n) => exclude.has(n.meta.id))).toBe(false); // 排除集
  });

  it('池不足 count 全量返回 / 空池空返回 / 入参零改动', () => {
    const small = pool.slice(0, 3);
    expect(pickRandomSample(small, 6, new Set(), lcg(7))).toHaveLength(3);
    expect(pickRandomSample([], 6, new Set(), lcg(7))).toEqual([]);
    expect(pool).toHaveLength(20); // 候选副本洗牌零触入参
  });

  it('固定种子确定性：同种子两次抽取逐 id 一致', () => {
    const a = pickRandomSample(pool, 6, new Set(), lcg(123)).map((n) => n.meta.id);
    const b = pickRandomSample(pool, 6, new Set(), lcg(123)).map((n) => n.meta.id);
    expect(a).toEqual(b);
  });

  it('random()=1 越界 clamp 防御（末位收敛不抛不越界）', () => {
    const picked = pickRandomSample(pool, 6, new Set(), () => 1);
    expect(picked).toHaveLength(6);
    expect(new Set(picked.map((n) => n.meta.id)).size).toBe(6);
  });
});

describe('buildRecallSets（组合面）', () => {
  it('随机段排除当天段 id（双显防）+ 默认样本量 RANDOM_SAMPLE_SIZE', () => {
    const notes = [
      makeNote('hist', '2024-12-29T00:00:00.000Z'),
      ...Array.from({ length: 10 }, (_, i) => makeNote(`x${i}`, '2026-06-15T00:00:00.000Z'))
    ];
    const now = new Date(2026, 11, 29); // 本地历 12-29（getMonth/getDate 口径）
    const sets = buildRecallSets(notes, now, lcg(9));
    expect(sets.onThisDay.map((n) => n.meta.id)).toEqual(['hist']);
    expect(sets.random).toHaveLength(Math.min(RANDOM_SAMPLE_SIZE, 10));
    expect(sets.random.filter((n) => n.meta.id === 'hist')).toHaveLength(0); // 当天段 id 不入随机段
  });

  it('空库两段皆空（零抛）', () => {
    const sets = buildRecallSets([], new Date(2026, 11, 29), lcg(9));
    expect(sets.onThisDay).toEqual([]);
    expect(sets.random).toEqual([]);
  });
});