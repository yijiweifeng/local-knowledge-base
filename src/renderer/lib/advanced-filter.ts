/**
 * C28 高级搜索组合过滤纯函数模块（批次 3 T05，设计 1.8.1）：零依赖、零 DOM、零 store、
 * 零 IPC——node 环境直接单测（同层互引仅允许 preview-text 正则集，设计 §8）。
 *
 * 组合语义 = AND 叠加：全文命中/全量列表经内存 notes join 补齐 type/tags/updatedAt/媒体
 * （SearchHit 无 meta，事实基线 §5-9），再与侧栏 filterType/filterTag、视图规则求交。
 * 时间边界为本地时区：today = 今日 00:00 起（至当日 23:59:59.999，含当日）；
 * 7d/30d = 自 now 起向前推 7/30 个 24h 滚动窗；custom = from 日 00:00 至 to 日
 * 23:59:59.999（含两端当日；单侧缺失即该侧不限）。
 * 标签口径 = 含任一即过（与侧栏单选语义对齐的多选并集，UNCLEAR 裁定单测钉死）。
 * 陈旧搜索命中（noteById 查不到）→ 剔除（无法验证 meta 的命中不进入组合结果，UNCLEAR-11）。
 */
import type { Note, NoteType, SearchHit } from '../../shared/types';
import { detectMediaReferences } from '../../shared/preview-text';

/** 媒体三态：全部 / 含媒体 / 不含媒体 */
export type MediaMode = 'all' | 'with' | 'without';

/** 时间预设：今天 / 近 7 天 / 近 30 天 / 自定义 */
export type TimePreset = 'today' | '7d' | '30d' | 'custom';

/** 高级过滤状态（会话态不落盘——P2 组合记忆亦不做；store.advFilter 初值 = EMPTY_ADV_FILTER） */
export interface AdvancedFilterState {
  /** 类型多选（空 = 不限） */
  types: NoteType[];
  /** 标签多选（空 = 不限；含任一即过） */
  tags: string[];
  /** 时间预设（null = 不限） */
  timePreset: TimePreset | null;
  /** 自定义起始（YYYY-MM-DD，本地日界 00:00） */
  customFrom: string | null;
  /** 自定义结束（YYYY-MM-DD，本地日界含当日 23:59:59.999） */
  customTo: string | null;
  /** 媒体三态（默认 'all'） */
  media: MediaMode;
}

/** 空过滤态（全维度不限；只读常量——setAdvFilter 浅合并恒产新对象，不存在原地突变） */
export const EMPTY_ADV_FILTER: AdvancedFilterState = {
  types: [],
  tags: [],
  timePreset: null,
  customFrom: null,
  customTo: null,
  media: 'all'
};

/** 侧栏过滤切片（与 ItemList/BulkActionBar 的 filterType/filterTag 同口径） */
export interface SidebarFilterSlice {
  filterType: NoteType | null;
  filterTag: string | null;
}

/** 一天毫秒数（滚动窗口径） */
const DAY_MS = 24 * 60 * 60 * 1000;

/** 类型 chip 标签（与侧栏 TYPE_ITEMS / 命令面板 TYPE_FILTER_LABELS 同语义同文案） */
const TYPE_LABELS: Record<NoteType, string> = {
  note: '图文',
  link: '链接',
  video: '视频',
  music: '音乐'
};

/** YYYY-MM-DD 形态校验（自定义日期入参防御——非法形态视为未提供） */
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** 过滤是否全空（chip 行与「清除全部」可见性判定） */
export function isFilterEmpty(f: AdvancedFilterState): boolean {
  return (
    f.types.length === 0 &&
    f.tags.length === 0 &&
    f.timePreset === null &&
    f.media === 'all'
  );
}

/** 本地时区某日 00:00:00.000 的毫秒值（YYYY-MM-DD 合法形态前提） */
function localDayStart(value: string): number {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0).getTime();
}

/**
 * 时间边界（本地时区毫秒）：null = 不限。
 * today = 今日 00:00 至当日 23:59:59.999；7d/30d = 自 now 向前滚动窗；
 * custom = from 日 00:00 至 to 日 23:59:59.999（含两端当日；单侧缺失该侧不限，
 * 双侧缺失 → null 不限）。
 */
export function timeRangeBounds(f: AdvancedFilterState, now: Date): [number, number] | null {
  if (f.timePreset === null) return null;
  const nowMs = now.getTime();
  if (f.timePreset === 'today') {
    const start = localDayStart(localDateKey(now));
    return [start, start + DAY_MS - 1];
  }
  if (f.timePreset === '7d') return [nowMs - 7 * DAY_MS, nowMs];
  if (f.timePreset === '30d') return [nowMs - 30 * DAY_MS, nowMs];
  // custom
  const from = f.customFrom !== null && DATE_RE.test(f.customFrom) ? localDayStart(f.customFrom) : null;
  const to = f.customTo !== null && DATE_RE.test(f.customTo) ? localDayStart(f.customTo) + DAY_MS - 1 : null;
  if (from === null && to === null) return null;
  return [from ?? Number.NEGATIVE_INFINITY, to ?? Number.POSITIVE_INFINITY];
}

/** Date → 本地 YYYY-MM-DD（timeRangeBounds today 分支内部用） */
function localDateKey(now: Date): string {
  const pad = (value: number): string => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** 单条笔记是否命中高级过滤（AND 叠加四维度；媒体检测经 detectMediaReferences） */
export function matchesAdvancedFilter(note: Note, f: AdvancedFilterState, now: Date = new Date()): boolean {
  // 类型：命中 types 任一即过（空 = 全过）
  if (f.types.length > 0 && !f.types.includes(note.meta.type)) return false;
  // 标签：note.tags 含任一选中即过（空 = 全过；多选并集口径）
  if (f.tags.length > 0 && !f.tags.some((tag) => note.meta.tags.includes(tag))) return false;
  // 时间：updatedAt（ISO UTC）∈ 本地时区边界
  const bounds = timeRangeBounds(f, now);
  if (bounds !== null) {
    const ts = Date.parse(note.meta.updatedAt);
    if (Number.isNaN(ts)) return false; // 非法时间戳：不命中（防御式）
    if (ts < bounds[0] || ts > bounds[1]) return false;
  }
  // 媒体三态
  if (f.media !== 'all') {
    const hasMedia = detectMediaReferences(note.body);
    if (f.media === 'with' && !hasMedia) return false;
    if (f.media === 'without' && hasMedia) return false;
  }
  return true;
}

/** 侧栏过滤交集判定（filterType/filterTag；null = 不限） */
function matchesSidebar(note: Note, sidebar: SidebarFilterSlice): boolean {
  if (sidebar.filterType !== null && note.meta.type !== sidebar.filterType) return false;
  if (sidebar.filterTag !== null && !note.meta.tags.includes(sidebar.filterTag)) return false;
  return true;
}

/**
 * 搜索命中组合过滤（设计 1.8.1）：hits 逐条经 noteById join 补齐 meta——
 * 陈旧命中（笔记不存在）剔除（UNCLEAR-11 裁定）；再经高级过滤与侧栏 filterType/filterTag
 * 交集（PRD「∩ 既有侧栏过滤」明示——UNCLEAR-10 行为增量）。snippet 保留（命中行渲染复用）。
 */
export function filterHitsByAdvanced(
  hits: SearchHit[],
  noteById: Map<string, Note>,
  f: AdvancedFilterState,
  sidebar: SidebarFilterSlice,
  now: Date = new Date()
): SearchHit[] {
  if (isFilterEmpty(f) && sidebar.filterType === null && sidebar.filterTag === null) return hits;
  const result: SearchHit[] = [];
  for (const hit of hits) {
    const note = noteById.get(hit.id);
    if (note === undefined) continue; // 陈旧命中剔除
    if (!matchesAdvancedFilter(note, f, now)) continue;
    if (!matchesSidebar(note, sidebar)) continue;
    result.push(hit);
  }
  return result;
}

/**
 * 全量列表组合过滤（仅过滤模式——无文本查询时高级过滤单独作用于全量列表的独立价值）。
 * 普通列表模式与侧栏过滤经同一纯函数收敛（侧栏语义零变化：原内联 filterType/filterTag
 * 判定即 matchesSidebar 的同构表达）。
 */
export function filterNotesByAdvanced(
  notes: Note[],
  f: AdvancedFilterState,
  sidebar: SidebarFilterSlice,
  now: Date = new Date()
): Note[] {
  if (isFilterEmpty(f) && sidebar.filterType === null && sidebar.filterTag === null) return notes;
  return notes.filter((note) => matchesAdvancedFilter(note, f, now) && matchesSidebar(note, sidebar));
}

/** chip 描述键前缀（removeFilterChip 状态机解析用） */
export const CHIP_TYPE_PREFIX = 'type:';
export const CHIP_TAG_PREFIX = 'tag:';
export const CHIP_TIME_KEY = 'time';
export const CHIP_MEDIA_KEY = 'media';

/** 激活条件 chip 描述（chip 行渲染与 removeFilterChip 单一来源：key 标识移除目标） */
export function activeFilterChips(f: AdvancedFilterState): Array<{ key: string; label: string }> {
  const chips: Array<{ key: string; label: string }> = [];
  for (const type of f.types) {
    chips.push({ key: `${CHIP_TYPE_PREFIX}${type}`, label: `类型：${TYPE_LABELS[type]}` });
  }
  for (const tag of f.tags) {
    chips.push({ key: `${CHIP_TAG_PREFIX}${tag}`, label: `标签：${tag}` });
  }
  if (f.timePreset !== null) {
    let label: string;
    if (f.timePreset === 'today') label = '今天';
    else if (f.timePreset === '7d') label = '近 7 天';
    else if (f.timePreset === '30d') label = '近 30 天';
    else {
      // custom：单侧/双侧形态
      if (f.customFrom !== null && f.customTo !== null) label = `自定义：${f.customFrom} ~ ${f.customTo}`;
      else if (f.customFrom !== null) label = `自定义：${f.customFrom} 起`;
      else if (f.customTo !== null) label = `自定义：至 ${f.customTo}`;
      else label = '自定义时间';
    }
    chips.push({ key: CHIP_TIME_KEY, label });
  }
  if (f.media === 'with') chips.push({ key: CHIP_MEDIA_KEY, label: '含媒体' });
  else if (f.media === 'without') chips.push({ key: CHIP_MEDIA_KEY, label: '不含媒体' });
  return chips;
}