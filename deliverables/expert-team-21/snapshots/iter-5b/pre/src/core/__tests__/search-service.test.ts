/**
 * SearchService 集成测试（真实临时文件系统）：
 * reindexAll / 增量 reindexDoc / ensureFresh 跨进程增量刷新 / search 端到端。
 * 依据：设计 C2（跨进程索引一致性）、4.4/4.5 流程。
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { promises as fsp } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { createTestEnv, type TestEnv } from './fixtures';
import { FrontmatterCodec } from '../frontmatter';
import type { Note } from '../../shared/types';

let env: TestEnv;
const codec = new FrontmatterCodec();

beforeEach(async () => {
  env = await createTestEnv();
});

afterEach(async () => {
  await env.cleanup();
});

function draftNote(title: string, body: string, extra: Partial<Note> = {}): Note {
  return {
    meta: {
      id: randomUUID(),
      type: 'note',
      title,
      tags: [],
      createdAt: '2025-01-01T00:00:00.000Z',
      updatedAt: '2025-01-01T00:00:00.000Z'
    },
    body,
    relativePath: '',
    ...extra
  };
}

describe('SearchService 端到端检索', () => {
  it('保存的笔记可被全文检索命中（含标题/摘要/标签/URL）', async () => {
    const n = draftNote('高血压饮食', '低盐饮食有助于控制血压。');
    n.meta.tags = ['健康', '医学'];
    n.meta.summary = '关于高血压的日常管理';
    const created = await env.notes.create(n);

    // 首次 search 触发懒加载全量重建
    const hits = await env.search.search('高血压');
    expect(hits.map((h) => h.id)).toContain(created.meta.id);

    // 标签参与索引
    const tagHits = await env.search.search('医学');
    expect(tagHits.map((h) => h.id)).toContain(created.meta.id);
  });

  it('search 尊重 limit 参数；空查询返回空', async () => {
    for (let i = 0; i < 3; i++) {
      await env.notes.create(draftNote(`笔记${i}`, '共同关键词甲乙'));
    }
    const limited = await env.search.search('共同关键词', 2);
    expect(limited).toHaveLength(2);
    expect(await env.search.search('   ')).toEqual([]);
  });

  it('命中片段包含关键词上下文', async () => {
    const created = await env.notes.create(draftNote('x', '前置铺垫内容。松果体钙化是常见影像表现。后续内容。'));
    const hits = await env.search.search('松果体');
    const hit = hits.find((h) => h.id === created.meta.id);
    expect(hit).toBeDefined();
    expect(hit!.snippet).toContain('松果体');
  });
});

describe('SearchService 增量与跨进程刷新（设计 C2）', () => {
  it('删除笔记后增量移除：检索不再命中', async () => {
    const created = await env.notes.create(draftNote('临时笔记', '唯一词 松果体钙化'));
    expect((await env.search.search('松果体')).length).toBe(1);

    await env.notes.delete(created.meta.id);
    expect(await env.search.search('松果体')).toEqual([]);
  });

  it('外部进程直接改写文件后，ensureFresh 增量同步新内容', async () => {
    // 模拟只读端进程：新建独立的 SearchService 实例（同一索引目录）
    const created = await env.notes.create(draftNote('原始笔记', '原始内容'));
    await env.search.search('原始'); // 确保索引已建立

    // 另一进程（如 MCP/文本编辑器）直接改写文件
    const rewritten = codec.serialize(
      { ...created.meta, title: '外部修改的标题', updatedAt: new Date().toISOString() },
      '外部新增的独特词汇 紫罗兰'
    );
    await fsp.writeFile(created.absolutePath!, rewritten, 'utf8');
    // 确保 mtime 与索引戳不同
    await new Promise((r) => setTimeout(r, 20));
    await fsp.writeFile(created.absolutePath!, rewritten, 'utf8');

    // 新实例（模拟只读端进程冷启动）
    const { SearchService } = await import('../search/search-service');
    const reader = new SearchService(env.vault, env.notes, env.indexDir);
    const hits = await reader.search('紫罗兰');
    expect(hits.map((h) => h.id)).toContain(created.meta.id);

    // 旧内容已不在索引中
    const stale = await reader.search('原始内容');
    expect(stale.map((h) => h.id)).not.toContain(created.meta.id);
  });

  it('外部删除文件后，ensureFresh 将文档从索引移除', async () => {
    const created = await env.notes.create(draftNote('将删除', '内容 独一无二词'));
    expect((await env.search.search('独一无二')).length).toBe(1);

    await fsp.unlink(created.absolutePath!);
    const hits = await env.search.search('独一无二');
    expect(hits).toEqual([]);
  });

  it('索引持久化到磁盘（模拟应用数据目录分库）', async () => {
    await env.notes.create(draftNote('持久化', '内容'));
    await env.search.search('持久化'); // 触发 persist
    const files = await fsp.readdir(env.indexDir);
    expect(files.some((f) => f.endsWith('.idx.json'))).toBe(true);
  });
});