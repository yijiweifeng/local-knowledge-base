/**
 * LinkService 集成测试：URL 收藏（抓取合并 / 降级）、手动兜底、元信息更新。
 * 依据：PRD P0「链接收藏 + 抓取失败降级手动填写（默认决策）」、设计 4.3 流程。
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { randomUUID } from 'node:crypto';
import { createTestEnv, type TestEnv } from './fixtures';
import { LinkService, type LinkFetcher } from '../link-service';
import { NotFoundError, ValidationError } from '../safe-fs';
import type { FetchMeta, FrontMatter } from '../../shared/types';

let env: TestEnv;

beforeEach(async () => {
  env = await createTestEnv();
});

afterEach(async () => {
  await env.cleanup();
});

function mockFetcher(meta: FetchMeta | null): LinkFetcher {
  return {
    fetchMeta: async () => meta
  };
}

function fullMeta(url: string, overrides: Partial<FrontMatter> = {}): FrontMatter {
  return {
    id: randomUUID(),
    type: 'link',
    title: '手动标题',
    tags: ['收藏'],
    url,
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
    ...overrides
  };
}

describe('LinkService.saveFromUrl（抓取 + 合并）', () => {
  it('抓取成功：标题/摘要/favicon 补全，type=link，URL 保存', async () => {
    const svc = new LinkService(env.notes, mockFetcher({ title: '抓取的标题', summary: '抓取的摘要', favicon: 'https://x/favicon.ico' }));
    const note = await svc.saveFromUrl('https://example.com/a', { tags: ['t1'] });
    expect(note.meta.type).toBe('link');
    expect(note.meta.title).toBe('抓取的标题');
    expect(note.meta.summary).toBe('抓取的摘要');
    expect(note.meta.favicon).toBe('https://x/favicon.ico');
    expect(note.meta.url).toBe('https://example.com/a');
    expect(note.meta.tags).toEqual(['t1']);
    // 落盘可回读
    const reread = await env.notes.read(note.meta.id);
    expect(reread.meta.url).toBe('https://example.com/a');
  });

  it('用户已填字段优先于抓取结果', async () => {
    const svc = new LinkService(env.notes, mockFetcher({ title: '抓取标题', summary: '抓取摘要' }));
    const note = await svc.saveFromUrl('https://example.com', { title: '用户标题' });
    expect(note.meta.title).toBe('用户标题');
  });

  it('抓取失败（null）时标题降级为 URL，保存不阻塞', async () => {
    const svc = new LinkService(env.notes, mockFetcher(null));
    const note = await svc.saveFromUrl('https://example.com/page', {});
    expect(note.meta.title).toBe('https://example.com/page');
    expect(note.meta.type).toBe('link');
  });

  it('无 fetcher（MCP 独立进程场景）也可保存', async () => {
    const svc = new LinkService(env.notes, null);
    const note = await svc.saveFromUrl('https://example.com', { title: 'T' });
    expect(note.meta.title).toBe('T');
  });

  it('非法 URL 抛 ValidationError', async () => {
    const svc = new LinkService(env.notes, null);
    await expect(svc.saveFromUrl('not a url', {})).rejects.toThrow(ValidationError);
    await expect(svc.saveFromUrl('ftp://example.com', {})).rejects.toThrow(ValidationError);
    await expect(svc.saveFromUrl('javascript:alert(1)', {})).rejects.toThrow(ValidationError);
  });
});

describe('LinkService.fallbackManual（手动降级兜底）', () => {
  it('手动填写保存为 link 条目', async () => {
    const svc = new LinkService(env.notes, null);
    const note = await svc.fallbackManual(fullMeta('https://example.com/manual'));
    expect(note.meta.type).toBe('link');
    expect(note.meta.title).toBe('手动标题');
    expect(note.meta.url).toBe('https://example.com/manual');
    // 摘要写入正文引用块
    const withSummary = await svc.fallbackManual(fullMeta('https://b.com', { summary: '备注内容' }));
    expect(withSummary.body).toContain('备注内容');
  });

  it('URL 非法/缺失抛 ValidationError', async () => {
    const svc = new LinkService(env.notes, null);
    await expect(svc.fallbackManual(fullMeta('bad'))).rejects.toThrow(ValidationError);
    await expect(svc.fallbackManual(fullMeta(''))).rejects.toThrow(ValidationError);
  });

  it('标题为空抛 ValidationError', async () => {
    const svc = new LinkService(env.notes, null);
    await expect(svc.fallbackManual(fullMeta('https://a.com', { title: '  ' }))).rejects.toThrow(ValidationError);
  });
});

describe('LinkService.updateLinkMeta', () => {
  it('更新标签/摘要/标题成功', async () => {
    const svc = new LinkService(env.notes, null);
    const note = await svc.fallbackManual(fullMeta('https://example.com'));
    const updated = await svc.updateLinkMeta(note.meta.id, {
      tags: ['新标签'],
      summary: '新摘要',
      title: '新标题'
    });
    expect(updated.meta.tags).toEqual(['新标签']);
    expect(updated.meta.summary).toBe('新摘要');
    expect(updated.meta.title).toBe('新标题');
    expect(updated.meta.url).toBe('https://example.com');
  });

  it('更新不存在的条目抛 NotFoundError', async () => {
    const svc = new LinkService(env.notes, null);
    await expect(svc.updateLinkMeta(randomUUID(), { tags: [] })).rejects.toThrow(NotFoundError);
  });
});