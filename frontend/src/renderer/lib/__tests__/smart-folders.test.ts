/**
 * smart-folders 纯核测试（expert-team-25 it3 v0.33.0——design §5；IO 面（kb/store 消费层）
 * 零单测登记——view-state 信号源族同口径：纯核钉行为口径，IO 面归 rig 视觉核验）。
 */
import { describe, expect, it } from 'vitest';
import type { SmartFolder } from '../../../shared/types';
import { hasActiveFilter, makeSmartFolder, matchesActiveFilter, snapshotFromFilters, summarizeFolder } from '../smart-folders';

const SNAP = { filterType: 'note' as const, filterTag: '工作', searchQuery: '周报' };

describe('smart-folders 纯核（design §2）', () => {
  it('hasActiveFilter：三元组全空 false / 搜索纯空白不计 / 任一非空 true', () => {
    expect(hasActiveFilter({ filterType: null, filterTag: null, searchQuery: '' })).toBe(false);
    expect(hasActiveFilter({ filterType: null, filterTag: null, searchQuery: '  ' })).toBe(false);
    expect(hasActiveFilter(SNAP)).toBe(true);
    expect(hasActiveFilter({ filterType: null, filterTag: null, searchQuery: 'x' })).toBe(true);
    expect(hasActiveFilter({ filterType: 'link', filterTag: null, searchQuery: '' })).toBe(true);
  });

  it('snapshotFromFilters：三元组直通（id/name 零辖）', () => {
    expect(snapshotFromFilters(SNAP)).toEqual({ type: 'note', tag: '工作', query: '周报' });
  });

  it('makeSmartFolder：name trim + 三元组快照拼装 + id 注入', () => {
    expect(makeSmartFolder('  我的过滤  ', SNAP, 'id-1')).toEqual({
      id: 'id-1',
      name: '我的过滤',
      type: 'note',
      tag: '工作',
      query: '周报'
    });
  });

  it('matchesActiveFilter：三元组全等 true / 任一不符 false', () => {
    const f: SmartFolder = { id: 'x', name: 'n', type: 'note', tag: '工作', query: '周报' };
    expect(matchesActiveFilter(f, SNAP)).toBe(true);
    expect(matchesActiveFilter(f, { ...SNAP, searchQuery: 'other' })).toBe(false);
    expect(matchesActiveFilter(f, { ...SNAP, filterTag: null })).toBe(false);
    expect(matchesActiveFilter(f, { ...SNAP, filterType: null })).toBe(false);
  });

  it('summarizeFolder：非空成分「 · 」连接（中文标签）/ 全空「无过滤」', () => {
    expect(summarizeFolder({ id: 'x', name: 'n', type: 'note', tag: '工作', query: '周报' })).toBe('类型: 图文 · 标签: 工作 · 搜索: 周报');
    expect(summarizeFolder({ id: 'x', name: 'n', type: 'link', tag: null, query: '' })).toBe('类型: 链接');
    expect(summarizeFolder({ id: 'x', name: 'n', type: null, tag: 't', query: 'q' })).toBe('标签: t · 搜索: q');
    expect(summarizeFolder({ id: 'x', name: 'n', type: null, tag: null, query: '' })).toBe('无过滤');
  });
});