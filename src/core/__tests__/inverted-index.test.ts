/**
 * InvertedIndex 单元测试：构建/查询（AND 语义、得分、片段）/增量更新/持久化往返。
 * 依据：设计 C2（按知识库分库、持久化）与 C4（<1s 检索）。
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { InvertedIndex } from '../search/index';
import type { Doc } from '../../shared/types';

let indexDir: string;
const KB_ROOT = 'F:\\some\\kb-root';

function doc(id: string, title: string, content: string): Doc {
  return { id, title, content, updatedAt: '2025-01-01T00:00:00.000Z' };
}

beforeEach(async () => {
  indexDir = await mkdtemp(join(tmpdir(), 'kb-index-'));
});

afterEach(async () => {
  await rm(indexDir, { recursive: true, force: true });
});

describe('InvertedIndex 构建与查询', () => {
  it('buildAll 后中文关键词可命中并生成片段', async () => {
    const index = new InvertedIndex(indexDir, KB_ROOT);
    await index.buildAll([
      doc('d1', '松果体钙化', '影像可见松果体区钙化灶，属常见变异。'),
      doc('d2', '高血压管理', '每日监测血压并记录。')
    ]);
    const hits = index.query('松果体');
    expect(hits).toHaveLength(1);
    expect(hits[0].id).toBe('d1');
    expect(hits[0].snippet).toContain('松果体');
    expect(hits[0].score).toBeGreaterThan(0);
  });

  it('拉丁词命中且不区分大小写', async () => {
    const index = new InvertedIndex(indexDir, KB_ROOT);
    await index.buildAll([doc('d1', 'Git Guide', 'how to use git rebase')]);
    expect(index.query('GIT').map((h) => h.id)).toEqual(['d1']);
  });

  it('多 token AND 语义：缺任一 token 的文档不命中', async () => {
    const index = new InvertedIndex(indexDir, KB_ROOT);
    await index.buildAll([
      doc('d1', 'a', '知识库检索系统'),
      doc('d2', 'b', '只有知识库')
    ]);
    // "知识库检索" 的 2-gram：知识/识库/库检/检索 —— d2 缺"库检/检索"相关 token
    expect(index.query('知识库检索').map((h) => h.id)).toEqual(['d1']);
    expect(index.query('识库')).toHaveLength(2);
  });

  it('标题命中得分高于仅正文命中', async () => {
    const index = new InvertedIndex(indexDir, KB_ROOT);
    await index.buildAll([
      doc('title-hit', '检索优化', '正文无关内容甲乙丙'),
      doc('body-hit', '无关标题', '正文提到检索优化技术')
    ]);
    const hits = index.query('检索优化');
    expect(hits.length).toBeGreaterThanOrEqual(1);
    expect(hits[0].id).toBe('title-hit');
    const titleScore = hits.find((h) => h.id === 'title-hit')!.score;
    const bodyHit = hits.find((h) => h.id === 'body-hit');
    if (bodyHit) {
      expect(titleScore).toBeGreaterThan(bodyHit.score);
    }
  });

  it('空查询/无命中返回空数组', async () => {
    const index = new InvertedIndex(indexDir, KB_ROOT);
    await index.buildAll([doc('d1', 't', 'content')]);
    expect(index.query('')).toEqual([]);
    expect(index.query('不存在的词zzz')).toEqual([]);
  });
});

describe('InvertedIndex 增量更新', () => {
  it('upsert 替换旧内容：旧词不再命中，新词命中', async () => {
    const index = new InvertedIndex(indexDir, KB_ROOT);
    await index.buildAll([doc('d1', '标题', '旧内容苹果')]);
    expect(index.query('苹果').map((h) => h.id)).toEqual(['d1']);

    index.upsert(doc('d1', '标题', '新内容香蕉'));
    expect(index.query('苹果')).toEqual([]);
    expect(index.query('香蕉').map((h) => h.id)).toEqual(['d1']);
  });

  it('remove 后文档从索引消失，全部移除后 isEmpty', async () => {
    const index = new InvertedIndex(indexDir, KB_ROOT);
    await index.buildAll([doc('d1', 't', '内容')]);
    index.remove('d1');
    expect(index.hasDoc('d1')).toBe(false);
    expect(index.isEmpty()).toBe(true);
    expect(index.query('内容')).toEqual([]);
    // 重复 remove 不报错
    expect(() => index.remove('d1')).not.toThrow();
  });

  it('stamp 记录与读取', () => {
    const index = new InvertedIndex(indexDir, KB_ROOT);
    expect(index.getStamp('x')).toBe(-1);
    index.setStamp('x', 12345);
    expect(index.getStamp('x')).toBe(12345);
  });
});

describe('InvertedIndex 持久化（persist / load）', () => {
  it('persist 后新实例 load 可恢复查询与 stamp', async () => {
    const index = new InvertedIndex(indexDir, KB_ROOT);
    await index.buildAll([doc('d1', '笔记标题', '中文内容 apple')]);
    index.setStamp('d1', 999);
    await index.persist();

    const restored = new InvertedIndex(indexDir, KB_ROOT);
    expect(await restored.load()).toBe(true);
    expect(restored.hasDoc('d1')).toBe(true);
    expect(restored.getStamp('d1')).toBe(999);
    expect(restored.query('apple').map((h) => h.id)).toEqual(['d1']);
    expect(restored.query('中文').length).toBe(1);
  });

  it('按知识库路径分库：不同 kbRoot 生成不同索引文件', async () => {
    const a = new InvertedIndex(indexDir, 'F:\\kb-a');
    const b = new InvertedIndex(indexDir, 'F:\\kb-b');
    expect(a.dbPath).not.toBe(b.dbPath);
    // 路径大小写/尾斜杠归一化：同一库两种写法应指向同一文件
    const c = new InvertedIndex(indexDir, 'f:/kb-a/');
    expect(a.dbPath).toBe(c.dbPath);
  });

  it('索引文件损坏时 load 返回 false（调用方应全量重建）', async () => {
    const index = new InvertedIndex(indexDir, KB_ROOT);
    await index.buildAll([doc('d1', 't', 'c')]);
    await index.persist();
    await writeFile(index.dbPath, '{ 损坏的 JSON !!!', 'utf8');
    const restored = new InvertedIndex(indexDir, KB_ROOT);
    expect(await restored.load()).toBe(false);
  });

  it('版本不符时 load 返回 false', async () => {
    const index = new InvertedIndex(indexDir, KB_ROOT);
    await index.buildAll([doc('d1', 't', 'c')]);
    await index.persist();
    const raw = JSON.parse(await (await import('node:fs/promises')).readFile(index.dbPath, 'utf8'));
    raw.version = 99999;
    await writeFile(index.dbPath, JSON.stringify(raw), 'utf8');
    const restored = new InvertedIndex(indexDir, KB_ROOT);
    expect(await restored.load()).toBe(false);
  });

  it('文件不存在时 load 返回 false', async () => {
    const index = new InvertedIndex(indexDir, KB_ROOT);
    expect(await index.load()).toBe(false);
  });
});