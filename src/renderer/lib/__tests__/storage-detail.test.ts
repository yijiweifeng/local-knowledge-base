/**
 * 存储体检展示纯函数单测（0.15.0 批次 4 C71，迭代 32/T02；设计 §1.5）：
 * formatBytes 口径（B/KB/MB 三档——SettingsDialog 既有口径收编单一来源）+
 * formatMediaDetailLine 三值组合（全零 0 B 诚实展示 OQ8④ / 大数格式化）。
 * 类型契约断言：StorageReport.mediaDetail 只增可选字段（源码级——types.ts 静态钉死）。
 */
import { describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { formatBytes, formatMediaDetailLine } from '../storage-detail';

const here = dirname(fileURLToPath(import.meta.url));

describe('formatBytes（体检既有口径收编）', () => {
  it('< 1024 → N B', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(512)).toBe('512 B');
  });
  it('< 1MB → N.N KB（一位小数）', () => {
    expect(formatBytes(1024)).toBe('1.0 KB');
    expect(formatBytes(1536)).toBe('1.5 KB');
  });
  it('≥ 1MB → N.NN MB（两位小数）', () => {
    expect(formatBytes(1024 * 1024)).toBe('1.00 MB');
    expect(formatBytes(1024 * 1024 * 8.4)).toBe('8.40 MB');
  });
});

describe('formatMediaDetailLine（媒体细分行值组合——PRD 定稿逐字）', () => {
  it('三值组合「图片 {x} · 视频 {y} · 音频 {z}」', () => {
    expect(formatMediaDetailLine(1200, 8600, 300)).toBe('图片 1.2 KB · 视频 8.4 KB · 音频 300 B');
  });
  it('全零 → 0 B 三值诚实展示（OQ8④ 恒渲染口径）', () => {
    expect(formatMediaDetailLine(0, 0, 0)).toBe('图片 0 B · 视频 0 B · 音频 0 B');
  });
  it('大数格式化沿用 formatBytes 口径（GB 级字节 → MB 两位小数）', () => {
    expect(formatMediaDetailLine(1024 * 1024 * 1024, 0, 0)).toBe('图片 1024.00 MB · 视频 0 B · 音频 0 B');
  });
});

describe('StorageReport.mediaDetail 类型契约（只增可选字段——history? 先例同款）', () => {
  it('types.ts 源码级钉死 mediaDetail? 可选字段形态', async () => {
    const typesSrc = await readFile(join(here, '..', '..', '..', 'shared', 'types.ts'), 'utf8');
    expect(typesSrc).toContain('mediaDetail?: { images: number; videos: number; audio: number }');
  });
});