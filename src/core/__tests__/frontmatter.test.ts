/**
 * FrontmatterCodec 单元测试：解析 / 序列化 / buildMeta / 标签规范化。
 * 依据：设计 Part B 数据格式约定（front-matter 键固定、ISO 8601、POSIX 路径）。
 */
import { describe, it, expect } from 'vitest';
import { randomUUID } from 'node:crypto';
import { FrontmatterCodec } from '../frontmatter';
import { ValidationError } from '../safe-fs';
import type { FrontMatter } from '../../shared/types';

const codec = new FrontmatterCodec();

function validMeta(overrides: Partial<FrontMatter> = {}): FrontMatter {
  return {
    id: randomUUID(),
    type: 'note',
    title: '测试标题',
    tags: ['a', 'b'],
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-02T00:00:00.000Z',
    ...overrides
  };
}

describe('FrontmatterCodec.parseFull', () => {
  it('解析合法 front-matter + 正文', () => {
    const raw = [
      '---',
      `id: ${randomUUID()}`,
      'type: note',
      'title: 我的笔记',
      'tags: ["x", "y"]',
      'createdAt: "2025-01-01T00:00:00.000Z"',
      'updatedAt: "2025-01-02T00:00:00.000Z"',
      '---',
      '',
      '正文第一行',
      '正文第二行'
    ].join('\n');
    const { meta, body } = codec.parseFull(raw);
    expect(meta.title).toBe('我的笔记');
    expect(meta.type).toBe('note');
    expect(meta.tags).toEqual(['x', 'y']);
    expect(body).toBe('正文第一行\n正文第二行');
  });

  it('缺少 id 抛 ValidationError', () => {
    const raw = [
      '---',
      'type: note',
      'title: t',
      'createdAt: 2025-01-01T00:00:00.000Z',
      'updatedAt: 2025-01-01T00:00:00.000Z',
      '---',
      ''
    ].join('\n');
    expect(() => codec.parse(raw)).toThrow(ValidationError);
    try {
      codec.parse(raw);
    } catch (err) {
      expect((err as ValidationError).code).toBe('VALIDATION');
    }
  });

  it('type 非法抛 ValidationError', () => {
    const raw = [
      '---',
      `id: ${randomUUID()}`,
      'type: bookmark',
      'title: t',
      'createdAt: 2025-01-01T00:00:00.000Z',
      'updatedAt: 2025-01-01T00:00:00.000Z',
      '---',
      ''
    ].join('\n');
    expect(() => codec.parse(raw)).toThrow(/type 非法/);
  });

  it('title 为空抛 ValidationError', () => {
    const raw = [
      '---',
      `id: ${randomUUID()}`,
      'type: note',
      'title: "   "',
      'createdAt: 2025-01-01T00:00:00.000Z',
      'updatedAt: 2025-01-01T00:00:00.000Z',
      '---',
      ''
    ].join('\n');
    expect(() => codec.parse(raw)).toThrow(/title/);
  });

  it('createdAt 非 ISO 时间抛 ValidationError', () => {
    const raw = [
      '---',
      `id: ${randomUUID()}`,
      'type: note',
      'title: t',
      'createdAt: 不是时间',
      'updatedAt: 2025-01-01T00:00:00.000Z',
      '---',
      ''
    ].join('\n');
    expect(() => codec.parse(raw)).toThrow(/createdAt/);
  });

  it('Date 容错：未引号 ISO 时间戳被 gray-matter 解析为 Date，归一化为 ISO 字符串', () => {
    const raw = [
      '---',
      `id: ${randomUUID()}`,
      'type: note',
      'title: t',
      'createdAt: 2025-01-01T00:00:00.000Z',
      'updatedAt: 2025-01-02T00:00:00.000Z',
      '---',
      ''
    ].join('\n');
    const meta = codec.parse(raw);
    // gray-matter/js-yaml 将未引号的 ISO 时间戳解析为 Date 对象
    // normalizeTimestamp 将其归一化为 ISO 字符串
    expect(meta.createdAt).toBe('2025-01-01T00:00:00.000Z');
    expect(meta.updatedAt).toBe('2025-01-02T00:00:00.000Z');
    // 验证：Date 对象被正确转换为 ISO 字符串
    expect(typeof meta.createdAt).toBe('string');
    expect(Date.parse(meta.createdAt)).not.toBeNaN();
  });

  it('可选键 url/summary/favicon 仅非空字符串时保留', () => {
    const raw = [
      '---',
      `id: ${randomUUID()}`,
      'type: link',
      'title: t',
      'url: https://example.com',
      'summary: ""',
      'favicon: ""',
      'createdAt: "2025-01-01T00:00:00.000Z"',
      'updatedAt: "2025-01-01T00:00:00.000Z"',
      '---',
      ''
    ].join('\n');
    const meta = codec.parse(raw);
    expect(meta.url).toBe('https://example.com');
    expect('summary' in meta).toBe(false);
    expect('favicon' in meta).toBe(false);
  });
});

describe('FrontmatterCodec.serialize', () => {
  it('serialize → parseFull 往返稳定（元数据与正文无损）', () => {
    const meta = validMeta({ url: 'https://example.com', summary: '摘要' });
    const body = '## 标题\n\n- 项目一\n- 项目二';
    const raw = codec.serialize(meta, body);
    const parsed = codec.parseFull(raw);
    expect(parsed.meta).toEqual(meta);
    expect(parsed.body).toBe(body);
  });

  it('序列化按固定键顺序输出，未定义的可选键省略', () => {
    const meta = validMeta();
    delete (meta as Partial<FrontMatter>).url;
    const raw = codec.serialize(meta, 'body');
    const lines = raw.split('\n');
    expect(lines[0]).toBe('---');
    // 取两道 --- 围栏之间的键（序列化输出为 --- / 6 键 / --- / 空行 / 正文）
    const end = lines.indexOf('---', 1);
    const keys = lines
      .slice(1, end)
      .map((l) => l.split(':')[0])
      .filter((k) => k.length > 0);
    expect(keys).toEqual(['id', 'type', 'title', 'tags', 'createdAt', 'updatedAt']);
  });

  it('标题中的引号与换行转义后可正确往返', () => {
    const meta = validMeta({ title: '带"引号"的\n换行' });
    const raw = codec.serialize(meta, 'b');
    const parsed = codec.parseFull(raw);
    expect(parsed.meta.title).toBe('带"引号"的\n换行');
  });
});

describe('FrontmatterCodec.buildMeta', () => {
  it('补齐 id / 时间戳，默认 type=note，规范化标签', () => {
    const meta = codec.buildMeta({ title: '  新笔记  ', tags: [' a ', 'a', '', ' b '] });
    expect(meta.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
    expect(meta.title).toBe('新笔记');
    expect(meta.type).toBe('note');
    expect(meta.tags).toEqual(['a', 'b']);
    expect(Date.parse(meta.createdAt)).not.toBeNaN();
    expect(meta.updatedAt).toBe(meta.createdAt);
  });

  it('标题为空抛 ValidationError', () => {
    expect(() => codec.buildMeta({ title: '   ' })).toThrow(ValidationError);
  });

  it('非法 type 抛 ValidationError', () => {
    expect(() =>
      codec.buildMeta({ title: 't', type: 'bookmark' as unknown as FrontMatter['type'] })
    ).toThrow(ValidationError);
  });

  it('保留调用方提供的 id（MCP/应用指定 id 场景）', () => {
    const id = randomUUID();
    const meta = codec.buildMeta({ title: 't', id });
    expect(meta.id).toBe(id);
  });
});

describe('FrontmatterCodec.sanitizeTags', () => {
  it('trim、去空、去重且保持顺序', () => {
    expect(codec.sanitizeTags([' b ', 'a', 'b', '', '  ', 'a'])).toEqual(['b', 'a']);
  });

  it('非数组输入返回空数组（经 parse 路径）', () => {
    const raw = [
      '---',
      `id: ${randomUUID()}`,
      'type: note',
      'title: t',
      'tags: 不是数组',
      'createdAt: "2025-01-01T00:00:00.000Z"',
      'updatedAt: "2025-01-01T00:00:00.000Z"',
      '---',
      ''
    ].join('\n');
    expect(codec.parse(raw).tags).toEqual([]);
  });
});