/**
 * TagService 集成测试：标签枚举 / AND 过滤 / 计数。
 * 依据：PRD P0「条目可打多个标签，按标签筛选」。
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { randomUUID } from 'node:crypto';
import { createTestEnv, type TestEnv } from './fixtures';
import type { Note } from '../../shared/types';

let env: TestEnv;

beforeEach(async () => {
  env = await createTestEnv();
});

afterEach(async () => {
  await env.cleanup();
});

async function createNote(tags: string[]): Promise<Note> {
  return env.notes.create({
    meta: {
      id: randomUUID(),
      type: 'note',
      title: '笔记',
      tags,
      createdAt: '2025-01-01T00:00:00.000Z',
      updatedAt: '2025-01-01T00:00:00.000Z'
    },
    body: '',
    relativePath: ''
  });
}

describe('TagService.listAll', () => {
  it('枚举全部标签（去重）', async () => {
    await createNote(['医学', '健康']);
    await createNote(['健康', '编程']);
    const tags = await env.tags.listAll();
    expect(new Set(tags)).toEqual(new Set(['医学', '健康', '编程']));
    expect(tags).toHaveLength(3);
  });

  it('无笔记时返回空数组', async () => {
    expect(await env.tags.listAll()).toEqual([]);
  });
});

describe('TagService.filterByTags', () => {
  it('单标签过滤出全部关联条目', async () => {
    const a = await createNote(['健康']);
    const b = await createNote(['健康', '医学']);
    await createNote(['编程']);
    const hits = await env.tags.filterByTags(['健康']);
    expect(hits.map((n) => n.meta.id).sort()).toEqual([a.meta.id, b.meta.id].sort());
    expect(hits).toHaveLength(2);
  });

  it('多标签为 AND 语义', async () => {
    await createNote(['健康', '医学']);
    await createNote(['健康']);
    const hits = await env.tags.filterByTags(['健康', '医学']);
    expect(hits).toHaveLength(1);
    expect(hits[0].meta.tags).toEqual(expect.arrayContaining(['健康', '医学']));
  });

  it('空标签列表返回全量', async () => {
    await createNote(['a']);
    await createNote(['b']);
    expect(await env.tags.filterByTags([])).toHaveLength(2);
    expect(await env.tags.filterByTags(['  ', ''])).toHaveLength(2);
  });
});

describe('TagService.countByTag', () => {
  it('标签 → 条目数映射正确', async () => {
    await createNote(['x', 'y']);
    await createNote(['x']);
    const counts = await env.tags.countByTag();
    expect(counts.get('x')).toBe(2);
    expect(counts.get('y')).toBe(1);
  });
});