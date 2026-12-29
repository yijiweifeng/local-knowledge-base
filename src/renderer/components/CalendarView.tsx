/**
 * CalendarView — C85 日历视图组件（0.18.0 批 2；DESIGN §1.2-1.8 / system-design §1.4）。
 *
 * 结构（DESIGN §1.2 纵向构成）：月头行（上月/下月/今天 + 月标题「2026年12月」）/ 星期头行
 * （周一起始——C-1 国内惯例）/ 月网格（7 列 CSS grid——日格 = 日期数字 + dot）/ 日面板
 * （所选日日题「12月23日 · N 篇」+ 当日列表滚动区）。数据源 = ItemList filtered notes
 * （内存零 IPC——C01 先例）；投影 = lib/calendar-view 纯函数（buildMonthGrid/projectDayNotes/
 * shiftMonth——calendar-view.test 12 案契约钉 updatedAt 本地日期切片口径，非 UTC）。
 *
 * 交互口径（DESIGN §1.2/§1.3）：两段式点日期——月格点击 = 日面板投影（零误创建面：点月格
 * 绝不创建）；日面板行点击 = selectNote 打开阅读区（两步零歧义——不自动打开单篇防打断浏览
 * 节奏）；月导航翻月（跨年正确 §1.4 边界）后选中清空（日面板回落提示轻文本——防残留上月
 * 选中错位）；「今天」= 回当前月并选中今日（system-design §1.6）。视图态 = lib/view-state
 * 信号源（分段控件与命令面板 view.calendar 双入口同函数——OQ9）；浏览月份/选中日期 =
 * 组件本地瞬态不落盘（uiux §5.4 纯 UI 瞬态档——§1.1 锁定）。
 *
 * a11y（DESIGN §1.6）：网格容器 role="grid" + 周行 role="row" + 格 = button 语义（Enter/Space
 * 原生激活 + Tab 序——roving tabindex 方向键流转 = rig 走查面扩展登记）；格 aria-label 双通道
 * （日期 + 笔记数/今天——不靠颜色单通道）；今天 = accent 浅染 + 600 字重双披露；他月日
 * aria-disabled 弱化不可点。焦点环 :focus-visible 全局规则自动覆盖（global.css 既有）。
 *
 * 图标面（0.18.0 批 2 iter-1g 治理搭载——DESIGN §1.2/§1.4/§1.6 定稿落地，iter-1 偏差④归位）：
 * 月导航 = Icon chevron-left/chevron-right 16px sm 档纯图标按钮（btn-sm 族 + btn-icon 居中同配方
 * + title/aria-label 双全「上一月」/「下一月」；「今天」保持纯文本按钮零改动）；日面板空态
 * glyph = Icon calendar-days 24px lg 档（原 file-text 占位升级——批 2 §6.3 新登记名已落常量表
 * 29 名）；全文零 emoji 字形（P0-1）。ViewModeSwitch 分段控件同文件导出（ItemList 增量 ≈30-50 行
 * 纪律——分支 + import + viewSignature 增项预算内；坑 #12 分支体外提）。
 */
import { useMemo, useState } from 'react';
import type { ListViewMode, Note } from '../../shared/types';
import { buildMonthGrid, projectDayNotes, shiftMonth, type CalendarCell } from '../lib/calendar-view';
import { localDateStamp } from '../lib/templates';
import { setViewMode, useViewState } from '../lib/view-state';
import { openDailyNote, run, selectNote, useApp } from '../state/store';
import { EmptyState } from './EmptyState';
import { Icon } from './Icon';

/** 类型徽标文案（ItemList TYPE_LABEL 同族文案——模块私有 const 零导出，同值本地定义 §1.2 当日列表行徽标） */
const TYPE_LABEL: Record<Note['meta']['type'], string> = {
  note: '图文',
  link: '链接',
  video: '视频',
  music: '音乐'
};

/** 星期头标签（周一首列——C-1 国内惯例；DESIGN §1.2） */
const WEEKDAY_LABELS = ['一', '二', '三', '四', '五', '六', '日'];

/** dateStamp（YYYY-MM-DD）→「M月D日」（日面板头/月格 aria-label 日期表述——本地切片词族同构） */
function monthDayLabel(stamp: string): string {
  const parts = stamp.split('-');
  return `${Number(parts[1])}月${Number(parts[2])}日`;
}

/** dateStamp → 本地午夜 Date（「创建每日笔记」动作入参——§1.5 openDailyNote(date?) 参数化面；
 *  本地构造器零 UTC 漂移——ISO 字符串解析会落 UTC 午夜；非法值由 openDailyNote isNaN 守卫回落今日） */
function stampToLocalDate(stamp: string): Date {
  const parts = stamp.split('-');
  return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
}

/** 月格 aria-label（DESIGN §1.6 双通道——日期 + 笔记数/今天文本通道；dot/色值为辅助非唯一信息源） */
function cellAriaLabel(cell: CalendarCell): string {
  const notesPart = cell.hasNotes ? `${cell.noteCount} 篇笔记` : '没有笔记';
  const todayPart = cell.isToday ? '，今天' : '';
  return `${monthDayLabel(cell.dateStamp)}，${notesPart}${todayPart}`;
}

/**
 * 视图分段控件（0.18.0 批 2 C85，DESIGN §1.1/§1.2——五段「列表/日历/数据库/周度回顾/复习视图」；
 * 容器 = 1px border + radius-sm + space-3xs padding；段按钮 = btn-sm 族纯文本同构；激活段 = 中性强调
 * bg-alt 底 + text 主色 + 600 字重——radio-group 中性态惯例 + accent 配额保护（§11 核算附录 C-7）；
 * 非激活段 = text-dim；hover = bg-hover）。档数增量登记（§2.4 五段联动裁定承接）：「数据库」段功能
 * iter-2 已落地（C84 DatabaseView）、「周度回顾」段 iter-2 落地（C101 WeeklyView——段标签 = palette
 * view.weekly label 逐字 commands.ts:192）、「复习视图」段 iter-3 落地（C105——段标签 = palette
 * view.review label 逐字 commands.ts:207；ListViewMode 值域 'review' shared/types.ts:189 iter-2 F-2
 * 已扩——类型面零再触；分支体 ReviewView.tsx 外提 + ItemList review 分支 §3.6）。双入口同信号源
 * （OQ9——命令面板 view.calendar/view.weekly/view.review 同函数 lib/view-state setViewMode；互斥收敛
 * store.set({viewTrash:false,viewTodos:false}) 编排单点内聚）。
 */
export function ViewModeSwitch(): JSX.Element {
  const { viewMode } = useViewState();
  const segments: Array<{ mode: ListViewMode; label: string }> = [
    { mode: 'list', label: '列表' },
    { mode: 'calendar', label: '日历' },
    { mode: 'database', label: '数据库' },
    { mode: 'weekly', label: '周度回顾' },
    { mode: 'review', label: '复习视图' },
    { mode: 'graph', label: '图谱' } // expert-team-25 it1 v0.31.0——research Cand-1（六段；OQ9 双入口=命令面板 view.graph 同信号源）
  ];
  return (
    <span className="list-view-switch" role="group" aria-label="视图切换">
      {segments.map((seg) => (
        <button
          key={seg.mode}
          type="button"
          className={`list-view-switch-seg${viewMode === seg.mode ? ' active' : ''}`}
          aria-pressed={viewMode === seg.mode}
          onClick={() => setViewMode(seg.mode)}
        >
          {seg.label}
        </button>
      ))}
    </span>
  );
}

/** 日面板（DESIGN §1.2——所选日日题 + 当日列表滚动区；选中清空 = 提示轻文本 §1.3「选择日期查看
 * 当日笔记」防错位；该日无笔记 = EmptyState §1.4 定稿文案——「创建每日笔记」→ openDailyNote
 * (selectedDate)（§1.5 参数化面——非今日日期 statusMessage 日期表述）；行点击 = selectNote 阅读区
 * §1.3 两步零歧义） */
function CalendarDayPanel({ stamp, notes }: { stamp: string | null; notes: Note[] }): JSX.Element {
  const selectedId = useApp((s) => s.selectedId);
  if (stamp === null) {
    return <div className="form-hint calendar-day-hint">选择日期查看当日笔记</div>;
  }
  return (
    <div className="calendar-day-panel">
      <div className="calendar-day-header">
        {monthDayLabel(stamp)} · {notes.length} 篇
      </div>
      {notes.length === 0 ? (
        <EmptyState
          className="calendar-empty"
          /* C110 批 2 治理搭载：空态 glyph calendar-days 24px lg 档（DESIGN §1.4——原 file-text 占位升级，批 2 §6.3 新登记名） */
          iconNode={<Icon name="calendar-days" size="lg" />}
          title="该日没有笔记"
          description="为这天创建每日笔记，或在月格中选择其他日期"
          actions={
            <button
              type="button"
              className="btn"
              onClick={() => void run(() => openDailyNote(stampToLocalDate(stamp)))}
            >
              创建每日笔记
            </button>
          }
        />
      ) : (
        <div className="calendar-day-list">
          {notes.map((note) => (
            <div
              key={note.meta.id}
              className={`list-item${selectedId === note.meta.id ? ' active' : ''}`}
              onClick={() => void run(() => selectNote(note.meta.id))}
            >
              <div className="list-item-title">
                <span className={`badge badge-${note.meta.type}`}>{TYPE_LABEL[note.meta.type]}</span>
                {note.meta.title}
              </div>
              <div className="list-item-meta">
                <span className="list-item-time">{note.meta.updatedAt.slice(0, 16).replace('T', ' ')}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** C85 日历视图主体（ItemList viewMode==='calendar' 分支挂接——分支体外提新组件文件坑 #12；
 *  notes = ItemList filtered 侧过滤后笔记——侧栏过滤语义跨视图延续口径） */
export function CalendarView({ notes }: { notes: Note[] }): JSX.Element {
  /** 浏览月（组件本地瞬态不落盘——§1.1/uiux §5.4；初始 = 当前月；跨日自然翻转经「今天」按钮/翻月交互） */
  const [anchor, setAnchor] = useState(() => {
    const t = new Date();
    return { year: t.getFullYear(), month: t.getMonth() + 1 };
  });
  /** 选中日期（初始 = 今天——§1.1 默认选中日期；翻月后 = null → 日面板提示轻文本 §1.3） */
  const [selectedStamp, setSelectedStamp] = useState<string | null>(() => localDateStamp(new Date()));

  /** 月格投影（同步内存计算 O(n)——§1.4 零独立加载态；今日基准时钟 = memo 重算时点 new Date()
   *  ——跨日自然翻转随下次 notes/anchor 变化生效，待办视图 useMemo([notes]) 先例同款口径） */
  const grid = useMemo(
    () => buildMonthGrid(notes, new Date(anchor.year, anchor.month - 1, 1), new Date()),
    [notes, anchor]
  );
  /** 日面板投影（filter 保输入序——store.notes 现序 updatedAt 倒序同族；选中清空 = 空数组 → 提示轻文本） */
  const dayNotes = useMemo(
    () => (selectedStamp === null ? [] : projectDayNotes(notes, selectedStamp)),
    [notes, selectedStamp]
  );

  /** 月导航翻月（§1.3——跨年正确 §1.4 边界 shiftMonth 线性轴；翻月后选中清空防残留上月错位） */
  const shiftBy = (delta: number): void => {
    setAnchor((a) => shiftMonth(a.year, a.month, delta));
    setSelectedStamp(null);
  };

  /** 「今天」= 回当前月并选中今天（system-design §1.6 EARS 月导航条款） */
  const goToday = (): void => {
    const t = new Date();
    setAnchor({ year: t.getFullYear(), month: t.getMonth() + 1 });
    setSelectedStamp(localDateStamp(t));
  };

  /** 月格点击 = 选中该日（两段式 §1.2——日面板刷新零误创建面；他月日不可点 §1.2 首版零导航复杂度） */
  const selectDay = (cell: CalendarCell): void => {
    if (!cell.inMonth) return;
    setSelectedStamp(cell.dateStamp);
  };

  return (
    <div className="calendar-view">
      <div className="calendar-month-header">
        <span className="calendar-month-title">
          {anchor.year}年{anchor.month}月
        </span>
        <span className="calendar-month-nav">
          {/* C110 批 2 治理搭载（DESIGN §1.2/§1.6——iter-1 偏差④顺延归位）：纯图标按钮
              title/aria-label 双全「上一月」/「下一月」；Icon chevron-left/right 16px sm 档
              （btn-sm 族 + btn-icon 居中同配方）；「今天」保持纯文本按钮（零改动） */}
          <button type="button" className="btn btn-sm btn-icon" title="上一月" aria-label="上一月" onClick={() => shiftBy(-1)}>
            <Icon name="chevron-left" size="sm" />
          </button>
          <button type="button" className="btn btn-sm btn-icon" title="下一月" aria-label="下一月" onClick={() => shiftBy(1)}>
            <Icon name="chevron-right" size="sm" />
          </button>
          <button type="button" className="btn btn-sm" onClick={goToday}>
            今天
          </button>
        </span>
      </div>
      <div className="calendar-weekdays" aria-hidden="true">
        {WEEKDAY_LABELS.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>
      <div className="calendar-grid" role="grid" aria-label="日历月格">
        {grid.weeks.map((week, weekIndex) => (
          <div className="calendar-week" role="row" key={weekIndex}>
            {week.map((cell) => {
              const cellClass = [
                'calendar-cell',
                cell.inMonth ? '' : 'calendar-cell-outside',
                cell.isToday ? 'calendar-cell-today' : '',
                selectedStamp === cell.dateStamp ? 'calendar-cell-selected' : ''
              ]
                .filter((c) => c.length > 0)
                .join(' ');
              return (
                <button
                  type="button"
                  key={cell.dateStamp}
                  className={cellClass}
                  aria-disabled={cell.inMonth ? undefined : 'true'}
                  aria-pressed={selectedStamp === cell.dateStamp ? true : undefined}
                  aria-label={cellAriaLabel(cell)}
                  onClick={() => selectDay(cell)}
                >
                  <span className="calendar-cell-day">{cell.day}</span>
                  {cell.hasNotes && <span className="calendar-cell-dot" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <CalendarDayPanel stamp={selectedStamp} notes={dayNotes} />
    </div>
  );
}