/**
 * C28 高级搜索组合过滤纯函数单测（批次 3 T05，设计 1.11 表 T05 行；node 环境零 DOM）：
 * AND 叠加语义；类型/标签多选（标签任一命中口径）；时间预设与自定义边界（当日 0 点、
 * 跨月、跨年、含两端）；媒体三态；与侧栏 filterType/filterTag 交集；无查询仅过滤模式；
 * 陈旧命中剔除；chip 描述与 removeFilterChip 状态机。
 */
import { describe, it, expect, beforeEach } from 'vitest';
import type { Note, NoteType, SearchHit } from '../../../shared/types';
import {
  EMPTY_ADV_FILTER,
  activeFilterChips,
  filterHitsByAdvanced,
  filterNotesByAdvanced,
  isFilterEmpty,
  matchesAdvancedFilter,
  timeRangeBounds,
  type AdvancedFilterState
} from '../advanced-filter';
import { clearAdvFilter, removeFilterChip, setAdvFilter, store } from '../../state/store';

/** 固定「现在」：2026-12-19 本地正午（时间边界断言的确定性基准） */
const NOW = new Date(2026, 11, 19, 12, 0, 0, 0);

/** 构造最小笔记对象 */
function makeNote(
  id: string,
  opts: { type?: NoteType; tags?: string[]; updatedAt?: string; body?: string } = {}
): Note {
  return {
    meta: {
      id,
      type: opts.type ?? 'note',
      title: `笔记-${id}`,
      tags: opts.tags ?? [],
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: opts.updatedAt ?? new Date(2026, 11, 19, 8, 0, 0).toISOString()
    },
    body: opts.body ?? '',
    relativePath: `notes/${id}.md`
  };
}

function hitOf(id: string): SearchHit {
  return { id, snippet: `片段-${id}`, score: 1 };
}

function f(partial: Partial<AdvancedFilterState>): AdvancedFilterState {
  return { ...EMPTY_ADV_FILTER, ...partial };
}

const NO_SIDEBAR = { filterType: null, filterTag: null };

describe('isFilterEmpty 空态判定', () => {
  it('全维度缺省 → true', () => {
    expect(isFilterEmpty(EMPTY_ADV_FILTER)).toBe(true);
  });

  it('任一维度激活 → false（含 custom 预设双日期未填）', () => {
    expect(isFilterEmpty(f({ types: ['note'] }))).toBe(false);
    expect(isFilterEmpty(f({ tags: ['x'] }))).toBe(false);
    expect(isFilterEmpty(f({ timePreset: 'today' }))).toBe(false);
    expect(isFilterEmpty(f({ media: 'with' }))).toBe(false);
    expect(isFilterEmpty(f({ timePreset: 'custom' }))).toBe(false);
  });
});

describe('timeRangeBounds 时间边界（本地时区）', () => {
  it('timePreset null → 不限（null）', () => {
    expect(timeRangeBounds(EMPTY_ADV_FILTER, NOW)).toBeNull();
  });

  it('today = 今日 00:00:00.000 至 23:59:59.999（含当日）', () => {
    const bounds = timeRangeBounds(f({ timePreset: 'today' }), NOW);
    expect(bounds).not.toBeNull();
    expect(bounds![0]).toBe(new Date(2026, 11, 19, 0, 0, 0, 0).getTime());
    expect(bounds![1]).toBe(new Date(2026, 11, 19, 23, 59, 59, 999).getTime());
  });

  it('7d/30d = 自 now 向前滚动窗', () => {
    const day = 24 * 60 * 60 * 1000;
    const b7 = timeRangeBounds(f({ timePreset: '7d' }), NOW)!;
    expect(b7[0]).toBe(NOW.getTime() - 7 * day);
    expect(b7[1]).toBe(NOW.getTime());
    const b30 = timeRangeBounds(f({ timePreset: '30d' }), NOW)!;
    expect(b30[0]).toBe(NOW.getTime() - 30 * day);
  });

  it('custom 含两端当日（from 日 00:00 至 to 日 23:59:59.999）', () => {
    const bounds = timeRangeBounds(f({ timePreset: 'custom', customFrom: '2026-12-01', customTo: '2026-12-31' }), NOW);
    expect(bounds![0]).toBe(new Date(2026, 11, 1, 0, 0, 0, 0).getTime());
    expect(bounds![1]).toBe(new Date(2026, 11, 31, 23, 59, 59, 999).getTime());
  });

  it('custom 单侧缺失该侧不限；双侧缺失 → null', () => {
    const onlyFrom = timeRangeBounds(f({ timePreset: 'custom', customFrom: '2026-12-01' }), NOW)!;
    expect(onlyFrom[1]).toBe(Number.POSITIVE_INFINITY);
    const onlyTo = timeRangeBounds(f({ timePreset: 'custom', customTo: '2026-12-31' }), NOW)!;
    expect(onlyTo[0]).toBe(Number.NEGATIVE_INFINITY);
    expect(timeRangeBounds(f({ timePreset: 'custom' }), NOW)).toBeNull();
  });

  it('非法日期形态视为未提供（防御式）', () => {
    expect(timeRangeBounds(f({ timePreset: 'custom', customFrom: '2026/12/01' }), NOW)).toBeNull();
    // 单侧合法 + 另一侧非法 → 非法侧视为不限（±Infinity）
    const bounds = timeRangeBounds(f({ timePreset: 'custom', customFrom: '2026-12-01', customTo: 'bad' }), NOW)!;
    expect(bounds[0]).toBe(new Date(2026, 11, 1, 0, 0, 0, 0).getTime());
    expect(bounds[1]).toBe(Number.POSITIVE_INFINITY);
  });
});

describe('matchesAdvancedFilter AND 叠加语义', () => {
  it('类型：空 = 全过；多选命中任一即过', () => {
    const note = makeNote('a', { type: 'link' });
    expect(matchesAdvancedFilter(note, f({}), NOW)).toBe(true);
    expect(matchesAdvancedFilter(note, f({ types: ['link'] }), NOW)).toBe(true);
    expect(matchesAdvancedFilter(note, f({ types: ['note', 'link'] }), NOW)).toBe(true);
    expect(matchesAdvancedFilter(note, f({ types: ['video', 'music'] }), NOW)).toBe(false);
  });

  it('标签：含任一选中即过（多选并集口径，单测钉死）', () => {
    const note = makeNote('a', { tags: ['工作', '归档'] });
    expect(matchesAdvancedFilter(note, f({}), NOW)).toBe(true);
    expect(matchesAdvancedFilter(note, f({ tags: ['归档'] }), NOW)).toBe(true);
    expect(matchesAdvancedFilter(note, f({ tags: ['归档', '其他'] }), NOW)).toBe(true);
    expect(matchesAdvancedFilter(note, f({ tags: ['其他'] }), NOW)).toBe(false);
  });

  it('时间：today 含当日 0 点整；昨日排除', () => {
    const preset = f({ timePreset: 'today' });
    const atMidnight = makeNote('a', { updatedAt: new Date(2026, 11, 19, 0, 0, 0, 0).toISOString() });
    const yesterday = makeNote('b', { updatedAt: new Date(2026, 11, 18, 23, 59, 59).toISOString() });
    expect(matchesAdvancedFilter(atMidnight, preset, NOW)).toBe(true);
    expect(matchesAdvancedFilter(yesterday, preset, NOW)).toBe(false);
  });

  it('时间：7d 滚动窗边界（now-7d 整含、now-8d 排除）', () => {
    const day = 24 * 60 * 60 * 1000;
    const preset = f({ timePreset: '7d' });
    expect(
      matchesAdvancedFilter(makeNote('a', { updatedAt: new Date(NOW.getTime() - 7 * day).toISOString() }), preset, NOW)
    ).toBe(true);
    expect(
      matchesAdvancedFilter(makeNote('a', { updatedAt: new Date(NOW.getTime() - 6 * day).toISOString() }), preset, NOW)
    ).toBe(true);
    expect(
      matchesAdvancedFilter(makeNote('a', { updatedAt: new Date(NOW.getTime() - 8 * day).toISOString() }), preset, NOW)
    ).toBe(false);
  });

  it('时间：custom 含两端当日（to 日 23:59:59.999 含、次日 00:00 排除；from 前一日排除）', () => {
    const preset = f({ timePreset: 'custom', customFrom: '2026-12-10', customTo: '2026-12-15' });
    expect(matchesAdvancedFilter(makeNote('a', { updatedAt: new Date(2026, 11, 15, 23, 59, 59, 999).toISOString() }), preset, NOW)).toBe(true);
    expect(matchesAdvancedFilter(makeNote('a', { updatedAt: new Date(2026, 11, 16, 0, 0, 0, 0).toISOString() }), preset, NOW)).toBe(false);
    expect(matchesAdvancedFilter(makeNote('a', { updatedAt: new Date(2026, 11, 10, 0, 0, 0, 0).toISOString() }), preset, NOW)).toBe(true);
    expect(matchesAdvancedFilter(makeNote('a', { updatedAt: new Date(2026, 11, 9, 23, 59, 59, 999).toISOString() }), preset, NOW)).toBe(false);
  });

  it('时间：跨月边界（11-30 ~ 12-02 含 12-01，排除 11-29）', () => {
    const preset = f({ timePreset: 'custom', customFrom: '2026-11-30', customTo: '2026-12-02' });
    expect(matchesAdvancedFilter(makeNote('a', { updatedAt: new Date(2026, 11, 1, 12, 0).toISOString() }), preset, NOW)).toBe(true);
    expect(matchesAdvancedFilter(makeNote('a', { updatedAt: new Date(2026, 10, 29, 12, 0).toISOString() }), preset, NOW)).toBe(false);
  });

  it('时间：跨年边界（2025-12-31 ~ 2026-01-02 含 2026-01-01，排除 2025-12-30）', () => {
    const preset = f({ timePreset: 'custom', customFrom: '2025-12-31', customTo: '2026-01-02' });
    expect(matchesAdvancedFilter(makeNote('a', { updatedAt: new Date(2026, 0, 1, 12, 0).toISOString() }), preset, NOW)).toBe(true);
    expect(matchesAdvancedFilter(makeNote('a', { updatedAt: new Date(2025, 11, 30, 12, 0).toISOString() }), preset, NOW)).toBe(false);
  });

  it('媒体三态：含图片 body 在 with/all 过、without 不过；纯文本反之', () => {
    const withMedia = makeNote('a', { body: '看图 ![x](media/images/a.png)' });
    const plain = makeNote('b', { body: '纯文本' });
    expect(matchesAdvancedFilter(withMedia, f({ media: 'all' }), NOW)).toBe(true);
    expect(matchesAdvancedFilter(withMedia, f({ media: 'with' }), NOW)).toBe(true);
    expect(matchesAdvancedFilter(withMedia, f({ media: 'without' }), NOW)).toBe(false);
    expect(matchesAdvancedFilter(plain, f({ media: 'all' }), NOW)).toBe(true);
    expect(matchesAdvancedFilter(plain, f({ media: 'with' }), NOW)).toBe(false);
    expect(matchesAdvancedFilter(plain, f({ media: 'without' }), NOW)).toBe(true);
  });

  it('AND 叠加：类型过但标签不过 → 整体不过', () => {
    const note = makeNote('a', { type: 'note', tags: ['工作'] });
    expect(matchesAdvancedFilter(note, f({ types: ['note'], tags: ['归档'] }), NOW)).toBe(false);
    expect(matchesAdvancedFilter(note, f({ types: ['note'], tags: ['工作'] }), NOW)).toBe(true);
  });
});

describe('filterNotesByAdvanced 全量列表组合过滤', () => {
  const notes = [
    makeNote('a', { type: 'note', tags: ['工作'], updatedAt: new Date(2026, 11, 19, 9, 0).toISOString() }),
    makeNote('b', { type: 'link', tags: ['归档'], updatedAt: new Date(2026, 11, 10, 9, 0).toISOString() }),
    makeNote('c', { type: 'note', tags: ['归档'], updatedAt: new Date(2026, 11, 19, 8, 0).toISOString() })
  ];

  it('仅过滤模式（无文本查询）：高级过滤单独作用于全量列表', () => {
    const result = filterNotesByAdvanced(notes, f({ types: ['note'] }), NO_SIDEBAR, NOW);
    expect(result.map((n) => n.meta.id)).toEqual(['a', 'c']);
  });

  it('与侧栏 filterType/filterTag 交集', () => {
    const result = filterNotesByAdvanced(
      notes,
      f({ tags: ['归档'] }),
      { filterType: 'link', filterTag: null },
      NOW
    );
    expect(result.map((n) => n.meta.id)).toEqual(['b']);
    const byTag = filterNotesByAdvanced(notes, f({}), { filterType: null, filterTag: '工作' }, NOW);
    expect(byTag.map((n) => n.meta.id)).toEqual(['a']);
  });

  it('时间维度全量过滤', () => {
    const result = filterNotesByAdvanced(notes, f({ timePreset: 'today' }), NO_SIDEBAR, NOW);
    expect(result.map((n) => n.meta.id)).toEqual(['a', 'c']);
  });

  it('无任何激活条件 → 早退同引用（memo 稳定性）', () => {
    expect(filterNotesByAdvanced(notes, EMPTY_ADV_FILTER, NO_SIDEBAR, NOW)).toBe(notes);
  });
});

describe('filterHitsByAdvanced 搜索命中组合过滤', () => {
  const noteA = makeNote('a', { type: 'note', tags: ['工作'] });
  const noteB = makeNote('b', { type: 'link', tags: ['归档'] });
  const noteById = new Map([
    [noteA.meta.id, noteA],
    [noteB.meta.id, noteB]
  ]);
  const hits = [hitOf('a'), hitOf('b')];

  it('无激活条件 → 早退同引用', () => {
    expect(filterHitsByAdvanced(hits, noteById, EMPTY_ADV_FILTER, NO_SIDEBAR, NOW)).toBe(hits);
  });

  it('陈旧命中剔除（noteById 查不到 → 不进组合结果，UNCLEAR-11）', () => {
    const stale = [...hits, hitOf('ghost')];
    const result = filterHitsByAdvanced(stale, noteById, f({ types: ['note'] }), NO_SIDEBAR, NOW);
    expect(result.map((h) => h.id)).toEqual(['a']);
  });

  it('高级过滤 + 侧栏交集 + snippet 保留（命中对象同引用）', () => {
    const result = filterHitsByAdvanced(hits, noteById, f({ types: ['link'] }), { filterType: null, filterTag: '归档' }, NOW);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('b');
    expect(result[0]).toBe(hits[1]); // 命中对象原样保留（snippet 渲染复用）
  });

  it('侧栏 filterType 与高级过滤 types 叠加（AND）', () => {
    const result = filterHitsByAdvanced(hits, noteById, f({ types: ['note', 'link'] }), { filterType: 'note', filterTag: null }, NOW);
    expect(result.map((h) => h.id)).toEqual(['a']);
  });
});

describe('activeFilterChips chip 描述', () => {
  it('空态 → 空数组', () => {
    expect(activeFilterChips(EMPTY_ADV_FILTER)).toEqual([]);
  });

  it('类型/标签多选逐条 chip（key 前缀供 removeFilterChip 解析）', () => {
    const chips = activeFilterChips(f({ types: ['note', 'video'], tags: ['工作'] }));
    expect(chips).toEqual([
      { key: 'type:note', label: '类型：图文' },
      { key: 'type:video', label: '类型：视频' },
      { key: 'tag:工作', label: '标签：工作' }
    ]);
  });

  it('时间 chip 文案：预设与自定义单/双侧形态', () => {
    expect(activeFilterChips(f({ timePreset: 'today' }))[0]).toEqual({ key: 'time', label: '今天' });
    expect(activeFilterChips(f({ timePreset: '7d' }))[0].label).toBe('近 7 天');
    expect(activeFilterChips(f({ timePreset: '30d' }))[0].label).toBe('近 30 天');
    expect(
      activeFilterChips(f({ timePreset: 'custom', customFrom: '2026-12-01', customTo: '2026-12-31' }))[0].label
    ).toBe('自定义：2026-12-01 ~ 2026-12-31');
    expect(activeFilterChips(f({ timePreset: 'custom', customFrom: '2026-12-01' }))[0].label).toBe('自定义：2026-12-01 起');
    expect(activeFilterChips(f({ timePreset: 'custom', customTo: '2026-12-31' }))[0].label).toBe('自定义：至 2026-12-31');
    expect(activeFilterChips(f({ timePreset: 'custom' }))[0].label).toBe('自定义时间');
  });

  it('媒体 chip 文案：with/without；all 无 chip', () => {
    expect(activeFilterChips(f({ media: 'with' }))).toEqual([{ key: 'media', label: '含媒体' }]);
    expect(activeFilterChips(f({ media: 'without' }))).toEqual([{ key: 'media', label: '不含媒体' }]);
    expect(activeFilterChips(f({ media: 'all' }))).toEqual([]);
  });
});

describe('removeFilterChip / clearAdvFilter 状态机（store 动作）', () => {
  beforeEach(() => {
    store.set({ advFilter: EMPTY_ADV_FILTER });
  });

  it('setAdvFilter 浅合并补丁', () => {
    setAdvFilter({ types: ['note'] });
    setAdvFilter({ media: 'with' });
    const state = store.getSnapshot().advFilter;
    expect(state.types).toEqual(['note']);
    expect(state.media).toBe('with');
  });

  it('type:/tag: chip 移除对应项，其余保留', () => {
    setAdvFilter({ types: ['note', 'video'], tags: ['工作', '归档'] });
    removeFilterChip('type:note');
    expect(store.getSnapshot().advFilter.types).toEqual(['video']);
    removeFilterChip('tag:工作');
    expect(store.getSnapshot().advFilter.tags).toEqual(['归档']);
  });

  it('time chip 移除清预设（自定义日期保留）；media chip 回 all', () => {
    setAdvFilter({ timePreset: 'custom', customFrom: '2026-12-01', media: 'without' });
    removeFilterChip('time');
    expect(store.getSnapshot().advFilter.timePreset).toBeNull();
    expect(store.getSnapshot().advFilter.customFrom).toBe('2026-12-01'); // 日期保留（重选 custom 即恢复）
    removeFilterChip('media');
    expect(store.getSnapshot().advFilter.media).toBe('all');
  });

  it('未知 key 静默 no-op；clearAdvFilter 重置全维度', () => {
    setAdvFilter({ types: ['note'], tags: ['工作'], timePreset: 'today', media: 'with' });
    removeFilterChip('unknown:key');
    expect(isFilterEmpty(store.getSnapshot().advFilter)).toBe(false);
    clearAdvFilter();
    expect(store.getSnapshot().advFilter).toEqual(EMPTY_ADV_FILTER);
  });
});