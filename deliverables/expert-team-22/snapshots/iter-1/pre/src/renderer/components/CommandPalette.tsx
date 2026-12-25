/**
 * 命令面板（C22，v0.8.0 批次 1）：Ctrl/Cmd+K 打开的模态浮层。
 * - 顶部输入框（自动聚焦）+ 分组结果列表；分组显示序：动作 → 视图 → 笔记（组内按分数降序）；
 * - 空查询默认内容「置顶笔记 → 最近笔记 → 常用动作」（空节自动跳过；0.8.0 C25 接入置顶/最近切片）；
 * - 查询非空：笔记按标题、动作按 label+keywords 模糊匹配，跨组合计上限 50 条（按分数取前 50 后按组渲染）；
 * - 键盘：U+2191/U+2193 循环移动高亮、Enter/点击行执行（先关面板再 run）；Esc 由全局注册表分层处理
 *   （共享约定：浮层组件不加本地 window 级 Esc 监听，本组件只处理输入框内方向键/Enter/输入）。
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Note } from '../../shared/types';
import { buildCommandActions, type CommandAction } from '../lib/commands';
import { fuzzyRank } from '../lib/fuzzy';
// C122 kbd 徽章数据源（0.21.0 expert-team-21 iter-1——actionBindingFor = shortcut-table.ts
// 同域新导出（system-design §1.7① 落位裁定）；formatCombo = lib/shortcuts 平台判别单点
// ——零手写键位字符串纪律）
import { formatCombo } from '../lib/shortcuts';
import { actionBindingFor } from '../lib/shortcut-table';
import { EmptyState } from './EmptyState';
import { Icon } from './Icon';
import { run, selectNote, store, useApp } from '../state/store';

/** 结果上限（跨组合计，设计 1.6.3） */
const RESULT_LIMIT = 50;

/** 平台判定（与 ShortcutHelpDialog :11/SearchBar 同口径——.kbd 徽章 formatCombo 平台判别
 *  消费面；Win/Mac 两形产出族） */
const IS_MAC = /mac|iphone|ipad/i.test(navigator.userAgent);

/** 类型徽标文案（与 ItemList TYPE_LABEL 同口径） */
const TYPE_LABEL: Record<Note['meta']['type'], string> = {
  note: '图文',
  link: '链接',
  video: '视频',
  music: '音乐'
};

/** 查询模式分组显示序（线框图：动作在前） */
const GROUP_ORDER: ReadonlyArray<'动作' | '视图' | '笔记'> = ['动作', '视图', '笔记'];

/** 面板条目（扁平展示序；note 与 action 二选一携带） */
interface PaletteEntry {
  key: string;
  group: '动作' | '视图' | '笔记';
  label: string;
  note: Note | null;
  action: CommandAction | null;
}

export function CommandPalette(): JSX.Element {
  const notes = useApp((s) => s.notes);
  const pinnedIds = useApp((s) => s.pinnedIds);
  const recentIds = useApp((s) => s.recentIds);
  /** 标签颜色（0.14.0 批次 3 C62）：prefs tagColors 既有切片——filter.tag.* 项行内色点数据源
   *  （C46 联动零新增；命令动作结构零改动——色点为渲染层派生，不动 CommandAction 类型） */
  const tagColors = useApp((s) => s.tagColors);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // 动作目录每次打开面板时重建（动态反映 tags/selected 态），并按 when 可见性谓词过滤
  const actions = useMemo(() => buildCommandActions().filter((a) => a.when === undefined || a.when()), []);

  // 打开时焦点在输入框（关闭后焦点归还由浏览器默认处理，不额外管理——克制）
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const defaultMode = query.trim().length === 0;

  /** 空查询默认内容分区：置顶笔记 → 最近笔记 → 常用动作（空节自动跳过） */
  const defaultSections = useMemo<Array<{ title: string; entries: PaletteEntry[] }>>(() => {
    if (!defaultMode) return [];
    const byId = new Map(notes.map((n) => [n.meta.id, n]));
    const toNoteEntry = (note: Note, prefix: string): PaletteEntry => ({
      key: `${prefix}${note.meta.id}`,
      group: '笔记',
      label: note.meta.title,
      note,
      action: null
    });
    const sections: Array<{ title: string; entries: PaletteEntry[] }> = [];
    // 置顶/最近切片映射标题；陈旧 id（笔记已不存在）按现有 notes 过滤（双保险）
    const pinEntries = pinnedIds
      .map((id) => byId.get(id))
      .filter((n): n is Note => n !== undefined)
      .map((n) => toNoteEntry(n, 'pin.'));
    if (pinEntries.length > 0) sections.push({ title: '置顶', entries: pinEntries });
    const recentEntries = recentIds
      .map((id) => byId.get(id))
      .filter((n): n is Note => n !== undefined)
      .map((n) => toNoteEntry(n, 'recent.'));
    if (recentEntries.length > 0) sections.push({ title: '最近', entries: recentEntries });
    const actionEntries: PaletteEntry[] = actions.map((a) => ({
      key: a.id,
      group: a.group,
      label: a.label,
      note: null,
      action: a
    }));
    if (actionEntries.length > 0) sections.push({ title: '常用动作', entries: actionEntries });
    return sections;
  }, [defaultMode, notes, pinnedIds, recentIds, actions]);

  const entries = useMemo<PaletteEntry[]>(() => {
    if (defaultMode) {
      // 默认内容 = 分区平铺（平铺序 = 显示序，键盘导航同口径）
      return defaultSections.flatMap((s) => s.entries);
    }
    const noteMatches = fuzzyRank(query, notes.map((n) => ({ text: n.meta.title, value: n })), RESULT_LIMIT);
    const actionMatches = fuzzyRank(
      query,
      actions.map((a) => ({ text: `${a.label} ${a.keywords.join(' ')}`, value: a })),
      RESULT_LIMIT
    );
    // 跨组合计上限 50：两组候选合并后按分数降序取前 50，再按组渲染（组内保持分数序）
    const merged = [
      ...actionMatches.map((m) => ({
        entry: { key: m.item.id, group: m.item.group, label: m.item.label, note: null, action: m.item } as PaletteEntry,
        score: m.score
      })),
      ...noteMatches.map((m) => ({
        entry: { key: `note.${m.item.meta.id}`, group: '笔记' as const, label: m.item.meta.title, note: m.item, action: null } as PaletteEntry,
        score: m.score
      }))
    ]
      .sort((x, y) => y.score - x.score)
      .slice(0, RESULT_LIMIT);
    return GROUP_ORDER.flatMap((group) => merged.filter((m) => m.entry.group === group).map((m) => m.entry));
  }, [query, notes, actions, defaultMode, defaultSections]);

  // 查询变化重置高亮（避免陈旧索引越界）
  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  /** 展示序 → 索引映射（高亮定位用） */
  const indexByKey = useMemo(() => new Map(entries.map((en, i) => [en.key, i])), [entries]);

  const close = (): void => {
    store.set({ commandPaletteOpen: false });
  };

  /** 执行选中项：先关面板再 run（避免动作与浮层互斥语义纠缠） */
  const execute = (entry: PaletteEntry | undefined): void => {
    if (entry === undefined) return;
    close();
    const note = entry.note;
    const action = entry.action;
    if (action !== null) action.run();
    else if (note !== null) void run(() => selectNote(note.meta.id));
  };

  const renderRow = (en: PaletteEntry): JSX.Element => {
    const index = indexByKey.get(en.key) ?? -1;
    const note = en.note;
    // 行内色点（0.14.0 批次 3 C62）：filter.tag.* 动态项（id 前缀可判）且 tagColors[tag] 有色 →
    // label 前渲染色点（tag-color-dot 类族复用 ≤8px 行内 CSS 圆点零图片资源；无色标签项零变化）
    const action = en.action;
    const tagDotKey =
      action !== null && action.id.startsWith('filter.tag.')
        ? tagColors[action.id.slice('filter.tag.'.length)]
        : undefined;
    // .kbd 徽章数据（0.21.0 expert-team-21 iter-1 C122——actionBindingFor 四枚映射单点承载；
    // 有绑定者显徽章/无绑定者零渲染——防通胀纪律①假徽章禁令；QuickSwitcher = 零徽章面诚实
    // 登记（§2.3② 同谱——笔记条目零键位绑定非缺失））
    const binding = action !== null ? actionBindingFor(action.id) : null;
    return (
      <button
        key={en.key}
        type="button"
        className={`palette-row${index === activeIndex ? ' active' : ''}`}
        onClick={() => execute(en)}
      >
        {note !== null ? (
          <>
            <span className={`badge badge-${note.meta.type}`}>{TYPE_LABEL[note.meta.type]}</span>
            <span className="palette-row-title">{note.meta.title}</span>
            <span className="palette-row-time">{note.meta.updatedAt.slice(0, 16).replace('T', ' ')}</span>
          </>
        ) : (
          <>
            {tagDotKey !== undefined && (
              <span className={`tag-color-dot tag-color-${tagDotKey}`} aria-hidden="true" />
            )}
            <span className="palette-row-title">{en.label}</span>
            {/* kbd 徽章行尾（.palette-row-title flex:1 min-width:0 自然推至行尾——global.css
                :2284 既有零布局子类新增；kbd 语义元素——SearchBar :242 kbd 先例同谱；
                formatCombo 产出单点——零 title 新增必要（§2.6 a11y 文本通道已可读）） */}
            {binding !== null && <kbd className="kbd">{formatCombo(binding.keys, IS_MAC)}</kbd>}
          </>
        )}
      </button>
    );
  };

  return (
    <div className="modal-mask" onClick={close}>
      <div className="command-palette" onClick={(e) => e.stopPropagation()}>
        <input
          ref={inputRef}
          className="palette-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            // 组件本地只处理输入框内方向键/Enter/输入；Esc 走全局注册表分层（共享约定）
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              if (entries.length > 0) setActiveIndex((i) => (i + 1) % entries.length);
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              if (entries.length > 0) setActiveIndex((i) => (i - 1 + entries.length) % entries.length);
            } else if (e.key === 'Enter') {
              e.preventDefault();
              execute(entries[activeIndex]);
            }
          }}
          placeholder="输入笔记标题或命令关键字…"
        />
        <div className="palette-results">
          {entries.length === 0 && (
            /* P1 统一形态（0.11.0 批次 4 C16，设计 1.7.3）：文案沿用既有定稿，无行动按钮；
               C110 批 1 站点 B1：glyph = Icon search 24px 独立档（原 U+1F50D 字符形退役） */
            <EmptyState className="palette-empty" iconNode={<Icon name="search" size="lg" />} title="无匹配的笔记或动作" description="可输入笔记标题或命令关键字" />
          )}
          {defaultMode
            ? defaultSections.map((section) => (
                <div className="palette-group" key={section.title}>
                  <div className="palette-group-title">{section.title}</div>
                  {section.entries.map(renderRow)}
                </div>
              ))
            : GROUP_ORDER.map((group) => {
              const groupEntries = entries.filter((en) => en.group === group);
              if (groupEntries.length === 0) return null;
              return (
                <div className="palette-group" key={group}>
                  <div className="palette-group-title">{group}</div>
                  {groupEntries.map(renderRow)}
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}