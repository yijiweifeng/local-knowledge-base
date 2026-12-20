/**
 * C36 随机回顾抽取纯函数单测（50 迭代计划批次 1 T04，设计 1.7 口径钉死）：
 * 均匀性（固定种子 LCG 注入，大样本频率容差）、排除当前笔记、空池返回 null、
 * 单候选必中、excludeId null 全量、index clamp 防御、不改动入参。
 */
import { describe, it, expect } from 'vitest';
import { pickRandomNote } from '../random-review';
import type { Note } from '../../../shared/types';

/** 构造测试用最小笔记 */
function note(id: string): Note {
  return {
    meta: { id, type: 'note', title: `笔记${id}`, tags: [], createdAt: '', updatedAt: '' },
    body: '',
    relativePath: `notes/${id}.md`
  };
}

/** 固定种子 LCG 随机源（Numerical Recipes 常数；均匀性频率断言用） */
function makeLcg(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

describe('pickRandomNote（C36 均匀随机抽取）', () => {
  it('均匀性：固定种子 LCG 大样本下各候选频率落在等概率容差内', () => {
    const notes = [note('a'), note('b'), note('c'), note('d')];
    const random = makeLcg(20261220);
    const counts: Record<string, number> = { a: 0, b: 0, c: 0, d: 0 };
    const trials = 4000;
    for (let i = 0; i < trials; i++) {
      const id = pickRandomNote(notes, null, random);
      expect(id).not.toBeNull();
      counts[id!] += 1;
    }
    const expected = trials / 4;
    // 等概率区间划分 → 每档期望 25%；LCG 大样本容差 ±15%（宽松防脆弱断言）
    for (const id of ['a', 'b', 'c', 'd']) {
      expect(counts[id], `${id} 频率偏离期望`).toBeGreaterThan(expected * 0.85);
      expect(counts[id], `${id} 频率偏离期望`).toBeLessThan(expected * 1.15);
    }
  });

  it('排除当前选中笔记：两篇库排除其一必中另一篇（大样本恒等）', () => {
    const notes = [note('a'), note('b')];
    const random = makeLcg(42);
    for (let i = 0; i < 100; i++) {
      expect(pickRandomNote(notes, 'a', random)).toBe('b');
      expect(pickRandomNote(notes, 'b', random)).toBe('a');
    }
  });

  it('空池返回 null：空数组 / 排除后仅剩空集', () => {
    expect(pickRandomNote([], null)).toBeNull();
    expect(pickRandomNote([note('a')], 'a')).toBeNull();
  });

  it('单候选必中（随机源任意值）', () => {
    expect(pickRandomNote([note('solo')], 'other', () => 0)).toBe('solo');
    expect(pickRandomNote([note('solo')], 'other', () => 0.99999)).toBe('solo');
  });

  it('excludeId null → 全量参与（单篇也命中）', () => {
    expect(pickRandomNote([note('only')], null, () => 0.5)).toBe('only');
  });

  it('index clamp 防御：random() 返回 1（越界）收敛末位不抛错；返回 0 命中首位', () => {
    const notes = [note('a'), note('b'), note('c')];
    expect(pickRandomNote(notes, null, () => 1)).toBe('c');
    expect(pickRandomNote(notes, null, () => 0)).toBe('a');
  });

  it('不改动入参数组序', () => {
    const notes = [note('a'), note('b'), note('c')];
    const before = notes.map((n) => n.meta.id);
    pickRandomNote(notes, 'a', () => 0.5);
    expect(notes.map((n) => n.meta.id)).toEqual(before);
  });
});