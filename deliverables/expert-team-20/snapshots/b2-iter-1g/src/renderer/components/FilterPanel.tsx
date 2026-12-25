/**
 * C28 高级过滤内联下挂面板（批次 3 T05，设计 1.8.2）：搜索栏下方非模态浮层
 * （绝对定位、z-index 45 族；点击遮罩外不关闭——Esc 与「过滤」按钮（Icon chevron-down——原 U+25BE 字符形批 2 iter-1g 迁移）再点关闭）。
 * 四维度控件：类型多选（checkbox）/ 标签多选（chip 式已选）/ 时间（radio 预设 +
 * 自定义双日期）/ 媒体（radio 三态）；变更即 setAdvFilter（纯内存即时重算，无防抖）。
 * 与命令面板过滤动作的关系 = 叠加不替代（侧栏 filterType/filterTag 与 filter.* 动作原样保留）。
 */
import type { NoteType } from '../../shared/types';
import { setAdvFilter, useApp } from '../state/store';
import { EmptyState } from './EmptyState';
import { Icon } from './Icon';
import type { MediaMode, TimePreset } from '../lib/advanced-filter';

/** 类型多选项（与侧栏 TYPE_ITEMS / 命令面板 TYPE_FILTER_LABELS 同语义同文案） */
const TYPE_ITEMS: Array<{ type: NoteType; label: string }> = [
  { type: 'note', label: '图文' },
  { type: 'link', label: '链接' },
  { type: 'video', label: '视频' },
  { type: 'music', label: '音乐' }
];

/** 时间预设 radio 项（null = 不限） */
const TIME_ITEMS: Array<{ value: TimePreset | null; label: string }> = [
  { value: null, label: '不限' },
  { value: 'today', label: '今天' },
  { value: '7d', label: '近 7 天' },
  { value: '30d', label: '近 30 天' },
  { value: 'custom', label: '自定义' }
];

/** 媒体三态 radio 项 */
const MEDIA_ITEMS: Array<{ value: MediaMode; label: string }> = [
  { value: 'all', label: '全部' },
  { value: 'with', label: '含媒体' },
  { value: 'without', label: '不含媒体' }
];

export function FilterPanel(): JSX.Element {
  const advFilter = useApp((s) => s.advFilter);
  const tags = useApp((s) => s.tags);

  /** 类型多选切换（选中集增删） */
  const toggleType = (type: NoteType): void => {
    const types = advFilter.types.includes(type)
      ? advFilter.types.filter((t) => t !== type)
      : [...advFilter.types, type];
    setAdvFilter({ types });
  };

  /** 标签多选切换（chip 式已选高亮） */
  const toggleTag = (tag: string): void => {
    const next = advFilter.tags.includes(tag)
      ? advFilter.tags.filter((t) => t !== tag)
      : [...advFilter.tags, tag];
    setAdvFilter({ tags: next });
  };

  return (
    <div className="filter-panel">
      <div className="filter-section">
        <div className="filter-section-title">类型</div>
        <div className="filter-options">
          {TYPE_ITEMS.map(({ type, label }) => (
            <label key={type} className="filter-check">
              <input
                type="checkbox"
                checked={advFilter.types.includes(type)}
                onChange={() => toggleType(type)}
              />
              {label}
            </label>
          ))}
        </div>
      </div>

      <div className="filter-section">
        <div className="filter-section-title">标签</div>
        {/* P1 统一形态（0.11.0 批次 4 C16，设计 1.7.3）：无行动按钮；C110 批 1 站点 B10：
            glyph = Icon tag 24px 独立档（原 U+1F3F7 字符形退役） */}
        {tags.length === 0 && <EmptyState className="filter-empty" iconNode={<Icon name="tag" size="lg" />} title="暂无标签" />}
        <div className="filter-chips">
          {tags.map((tag) => (
            <button
              key={tag}
              type="button"
              className={`filter-tag-chip${advFilter.tags.includes(tag) ? ' filter-tag-chip-active' : ''}`}
              onClick={() => toggleTag(tag)}
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      <div className="filter-section">
        <div className="filter-section-title">时间</div>
        <div className="filter-options">
          {TIME_ITEMS.map(({ value, label }) => (
            <label key={label} className="filter-check">
              <input
                type="radio"
                name="filter-time-preset"
                checked={advFilter.timePreset === value}
                onChange={() => setAdvFilter({ timePreset: value })}
              />
              {label}
            </label>
          ))}
        </div>
        {advFilter.timePreset === 'custom' && (
          <div className="filter-custom-dates">
            <input
              type="date"
              className="filter-date-input"
              value={advFilter.customFrom ?? ''}
              onChange={(e) => setAdvFilter({ customFrom: e.target.value.length > 0 ? e.target.value : null })}
              aria-label="自定义起始日期"
            />
            <span className="filter-date-sep">至</span>
            <input
              type="date"
              className="filter-date-input"
              value={advFilter.customTo ?? ''}
              onChange={(e) => setAdvFilter({ customTo: e.target.value.length > 0 ? e.target.value : null })}
              aria-label="自定义结束日期"
            />
          </div>
        )}
      </div>

      <div className="filter-section">
        <div className="filter-section-title">媒体</div>
        <div className="filter-options">
          {MEDIA_ITEMS.map(({ value, label }) => (
            <label key={value} className="filter-check">
              <input
                type="radio"
                name="filter-media-mode"
                checked={advFilter.media === value}
                onChange={() => setAdvFilter({ media: value })}
              />
              {label}
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}