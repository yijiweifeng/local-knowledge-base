/**
 * DatabaseView — C84 数据库轻量视图组件（0.18.0 批 2 iter-2；DESIGN §2.1-§2.9 /
 * system-design §2.1-§2.5）。OQ2 收窄：零配置只读投影（表格/看板双子视图）+ 行内编辑仅限
 * C83 自定义属性值——对象模型/关系/汇总/自动化/列定义一律不出现（产物键集形状锁 = database-view.test）。
 *
 * 结构（DESIGN §2.2/§2.3）：表格视图 = 原生 table 语义（§2.7——列头行 micro 组头四 token +
 * sticky top；标题列 sticky left surface 底 + border-right 1px 发丝分隔——绝对禁令①豁免面：
 * 发丝分隔非彩色强调；数据行 nowrap 横向滚动承载 §2.9）；看板视图 = 类型固定四列（C-8 裁定——
 * 列宽 240px 结构字面量⑥哲学一次性结构值；列头 = 类型名 + 计数；卡片 = button 语义可访问名
 * 标题；空列「暂无笔记」弱文本 text-faint micro）。数据源 = ItemList filtered notes（内存零 IPC
 * C01 先例——侧过滤语义跨视图延续口径 CalendarView 同款）；派生链 = useMemo：sortNotes 'updated'
 * 固定口径（§2.1 行序——排序控件在数据库视图隐藏：投影视图固定序零排序配置面；不依赖 store.notes
 * 现序假设坑 #10）→ lib/database-view 投影纯函数（watcher 刷新自动重算——防全量重渲内存侧前提）。
 *
 * 行内编辑写路径（system-design §2.2——read-modify-write NoteAttributesSection save 先例族）：
 * applyInlineEdit 同源闸（行防御/固定列拒/既有键校验/validateAttrValue 第一闸——C83 双层校验
 * 第一闸同口径）→ kb.readNote fresh（mtime 乐观锁基准——坑 #1 基准重读纪律天然承载）→ custom
 * 目标键改值（parseAttributeValue 标量识别）→ kb.updateNote 全量提交 → 成功 statusMessage
 * 「属性已保存」同文案族；CONFLICT/VALIDATION → 格近场 form-hint-error 微行（值回落上一合法值
 * 零写半态——C83 §3.4 同口径）；值未变零提交防御（防空写面——updateNote 无变更不发起）；
 * 编辑中全局键状态机不受扰（input stopPropagation——斜杠菜单状态机同族纪律）。watcher 刷新泵：
 * 自身写入经 vault-watcher debounce 泵自动回流 store.notes——投影自动反映零新刷新面。
 *
 * a11y（DESIGN §2.7）：列头行可见列签（scope=col——C83 列头双通道同法）；属性单元格编辑态
 * aria-label「{键名} 值」行语义（placeholder 不作唯一 label 红线）；行/卡片 Tab 序流转 + Enter
 * 打开（表格行经标题列格锚点承载）；属性单元格 Tab 可达 + Enter 进入编辑 + Esc 取消；首版方向键
 * 二维流转登记为增强项（Tab 基线全路径达标——诚实登记非欠账顺延）。
 *
 * 图标面：本屏零图标（DESIGN §2.6 密度纪律登记——分段控件与表格/看板全文本形态；空态借既有
 * file-text 注册名 lg 档）。全文零 emoji 字形（P0-1；码位引用一律 U+ 记法——iter-1g 注释面纪律）。
 * 窄窗防御（DESIGN §2.9）：表格容器 overflow-x 横滚 + 标题列 sticky 不随横滚移出视野 + 列
 * min-width 防挤压竖排（数据行禁折行）；看板列整块横滚（Bug #4 同哲学——列不压缩）；分段控件
 * list-header flex-wrap 整块折行；编辑态输入宽度随单元格 min-width:0 可缩不撑破行。
 */
import { useMemo, useRef, useState } from 'react';
import type { Note } from '../../shared/types';
import { kb, KbError } from '../api/kb';
import { parseAttributeValue } from '../lib/attribute-rows';
import {
  applyInlineEdit,
  buildDatabaseTable,
  groupBoardByType,
  type BoardColumn,
  type DatabaseTable
} from '../lib/database-view';
import { localDateStamp, localTimeLabel } from '../lib/templates';
import { sortNotes } from '../lib/note-sort';
import { setDbSubView, useViewState } from '../lib/view-state';
import { createBlankNote, openImportDialog, run, selectNote, store, useApp } from '../state/store';
import { EmptyState } from './EmptyState';
import { Icon } from './Icon';

/** 类型徽标文案（lib/database-view TYPE_LABEL 同语汇——模块私有 const 零导出同值本地定义；
 *  CalendarView/CommandPalette/HoverPreviewCard 先例纪律——看板列头/卡片徽标消费面） */
const TYPE_LABEL: Record<Note['meta']['type'], string> = {
  note: '图文',
  link: '链接',
  video: '视频',
  music: '音乐'
};

/** 卡片时间微行标签（表格时间列同语汇——localDateStamp/localTimeLabel 单源词族本地切片） */
function cardTimeLabel(iso: string): string {
  const d = new Date(iso);
  return `${localDateStamp(d)} ${localTimeLabel(d)}`;
}

/**
 * 数据库子视图分段控件（DESIGN §2.1——「表格 / 看板」二段；list-view-switch 族类复用零新 CSS
 * （ViewModeSwitch 落位纪律同族——iter-1 偏差⑩先例：ItemList 增量预算不含控件本体，同文件导出
 * 保 ItemList 精瘦）；双入口同信号源 OQ9——setDbSubView 编排单点（prefs:setViewState 同频道持久化，
 * 回落 table——iter-1 已建零触碰）；flex-wrap 整块折行窄窗防御在位（list-header 既有）。
 */
export function DbSubViewSwitch(): JSX.Element {
  const { dbSubView } = useViewState();
  const segments: Array<{ sub: 'table' | 'board'; label: string }> = [
    { sub: 'table', label: '表格' },
    { sub: 'board', label: '看板' }
  ];
  return (
    <span className="list-view-switch" role="group" aria-label="数据库子视图">
      {segments.map((seg) => (
        <button
          key={seg.sub}
          type="button"
          className={`list-view-switch-seg${dbSubView === seg.sub ? ' active' : ''}`}
          aria-pressed={dbSubView === seg.sub}
          onClick={() => setDbSubView(seg.sub)}
        >
          {seg.label}
        </button>
      ))}
    </span>
  );
}

/** 属性单元格 props（单格组件本地态——system-design §2.5：编辑不引发全局重渲染） */
interface AttributeCellProps {
  /** 所属笔记（rowId + custom 既有键面数据源） */
  note: Note;
  /** 属性列键（门闸 + aria-label 行语义消费面） */
  colKey: string;
  /** 当前格展示值（稀疏表 = 空串——编辑态输入初值承接） */
  value: string;
  /** 投影笔记全集（applyInlineEdit 门闸数据源——渲染时真相；写基准 = 提交时 fresh 读取） */
  notes: Note[];
}

/**
 * 属性单元格（行内编辑仅限 C83 自定义属性值——OQ2 锁定面）。展示态 = 只读文本 + hover
 * affordance 渐进披露（bg-hover + cursor:text——DESIGN §2.2 可编辑暗示；固定维度列零暗示）；
 * 编辑态 = editor-input 族单行输入（attr-value-input 同族单行编辑形态——NoteAttributesSection
 * 先例）；Enter/blur = 提交、Esc = 取消还原；状态机：格点击或 Enter 进入编辑（input 承接当前值）。
 */
function AttributeCell({ note, colKey, value, notes }: AttributeCellProps): JSX.Element {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  /** 提交重入锁（ref 同步面——Enter/blur 双路提交去重防御；state 异步面竞态防护） */
  const committing = useRef(false);

  const startEdit = (): void => {
    setDraft(value); // 编辑态 input 承接当前值（system-design §2.2 交互态机）
    setError(null);
    setEditing(true);
  };

  const cancel = (): void => {
    // Esc = 取消还原（§2.2——退出编辑态即展示回落 store 值；零写面）
    setEditing(false);
    setError(null);
  };

  const commit = async (): Promise<void> => {
    if (committing.current) return;
    const text = draft;
    // 值未变零提交防御（防空写面——system-design §2.2：updateNote 无变更不发起）
    if (text.trim() === value.trim()) {
      setEditing(false);
      return;
    }
    // applyInlineEdit 同源闸（行防御 → 固定列拒 → 该笔记既有键校验 → validateAttrValue 第一闸——
    // C83 双层校验第一闸同口径；主进程 validateCustom 终闸兜底纵深防御）
    const gate = applyInlineEdit(notes, note.meta.id, colKey, text);
    if (!gate.ok) {
      // 近场披露（form-hint-error 微行数据面）+ 值回落上一合法值（退出编辑态零写半态——C83 同口径）
      setError(gate.message);
      setEditing(false);
      return;
    }
    committing.current = true;
    setSaving(true);
    try {
      // read-modify-write（NoteAttributesSection save 先例族——fresh mtime 乐观锁基准；坑 #1 纪律）
      const { note: fresh, mtimeMs } = await kb.readNote(note.meta.id);
      await kb.updateNote(
        note.meta.id,
        { ...fresh, meta: { ...fresh.meta, custom: { ...(fresh.meta.custom ?? {}), [colKey]: parseAttributeValue(text) } } },
        mtimeMs
      );
      store.set({ statusMessage: { kind: 'info', text: '属性已保存' } }); // NoteAttributesSection 同文案族
      setEditing(false);
      setError(null);
    } catch (err) {
      // CONFLICT/VALIDATION → 格近场文案族（system-design §2.2 + NoteAttributesSection catch 面同款）；
      // 其余 → statusMessage error 级（同款编排）
      if (err instanceof KbError && err.code === 'CONFLICT') {
        setError('保存失败：笔记已被其他进程修改，请重试');
      } else if (err instanceof KbError && err.code === 'VALIDATION') {
        setError(`保存失败：${err.message}，请修正后重试`);
      } else {
        store.set({ statusMessage: { kind: 'error', text: err instanceof Error ? err.message : String(err) } });
      }
      setEditing(false); // 值回落上一合法值（零写半态——C83 §3.4 同口径）
    } finally {
      committing.current = false;
      setSaving(false);
    }
  };

  if (editing) {
    return (
      <td className="db-td db-td-editing" onClick={(e) => e.stopPropagation()}>
        <input
          type="text"
          className="editor-input db-cell-input"
          value={draft}
          aria-label={`${colKey} 值`}
          disabled={saving}
          autoFocus
          onChange={(e) => setDraft(e.target.value)}
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => {
            // 编辑中全局键状态机不受扰（input stopPropagation——斜杠菜单状态机同族纪律）
            e.stopPropagation();
            if (e.key === 'Enter') {
              e.preventDefault();
              void commit();
            } else if (e.key === 'Escape') {
              e.preventDefault();
              cancel();
            }
          }}
          onBlur={() => void commit()}
        />
        {error !== null && <div className="form-hint form-hint-error db-cell-error">{error}</div>}
      </td>
    );
  }
  return (
    <td
      className="db-td db-td-editable"
      tabIndex={0}
      title={value.length > 0 ? value : undefined}
      onClick={(e) => {
        e.stopPropagation(); // 行双触发防（BulkRowCheck 同款纪律——编辑入口不冒泡 selectNote）
        startEdit();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          e.stopPropagation();
          startEdit();
        }
      }}
    >
      <span className="db-cell-ellipsis">{value}</span>
      {error !== null && <div className="form-hint form-hint-error db-cell-error">{error}</div>}
    </td>
  );
}

/**
 * 表格视图（DESIGN §2.2——列结构：标题|类型|标签|时间|媒体 + [属性键列…]；原生 table 语义
 * §2.7；行高 = data-density 密度档同族驱动 CSS；行点击 = selectNote 打开——属性单元格编辑态
 * stopPropagation 防双触发）。标题列 = 行键盘入口锚点（Tab 可达 + Enter 打开——§2.7 键盘全路径）。
 */
function TableView({
  table,
  notes,
  noteById,
  selectedId
}: {
  table: DatabaseTable;
  notes: Note[];
  noteById: Map<string, Note>;
  selectedId: string | null;
}): JSX.Element {
  return (
    <div className="db-table-scroll">
      <table className="db-table">
        <thead>
          <tr className="db-header-row">
            {table.columns.map((col) => (
              <th key={col.key} scope="col" className={`db-th${col.key === 'title' ? ' db-th-title' : ''}`}>
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row) => {
            const note = noteById.get(row.id);
            return (
              <tr
                key={row.id}
                className={`db-row${selectedId === row.id ? ' active' : ''}`}
                onClick={() => void run(() => selectNote(row.id))}
              >
                {table.columns.map((col) => {
                  const value = row.values[col.key] ?? '';
                  if (col.editable) {
                    // 属性列（editable=true——OQ2 锁定面：仅 custom 列）；笔记缺失防御回落只读文本
                    return note !== undefined ? (
                      <AttributeCell key={col.key} note={note} colKey={col.key} value={value} notes={notes} />
                    ) : (
                      <td key={col.key} className="db-td">{value}</td>
                    );
                  }
                  if (col.key === 'title') {
                    return (
                      <td
                        key={col.key}
                        className="db-td db-td-title"
                        tabIndex={0}
                        title={value.length > 0 ? value : undefined}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            e.stopPropagation();
                            void run(() => selectNote(row.id));
                          }
                        }}
                      >
                        <span className="db-cell-ellipsis">{value}</span>
                      </td>
                    );
                  }
                  if (col.key === 'type' && note !== undefined) {
                    return (
                      <td key={col.key} className="db-td">
                        <span className={`badge badge-${note.meta.type}`}>{value}</span>
                      </td>
                    );
                  }
                  if (col.key === 'tags') {
                    return (
                      <td key={col.key} className="db-td db-td-tags">
                        <span className="db-cell-ellipsis" title={value.length > 0 ? value : undefined}>
                          {value}
                        </span>
                      </td>
                    );
                  }
                  if (col.key === 'time' || col.key === 'media') {
                    // 时间/媒体微行（micro + text-dim；媒体零「—」弱化 text-faint——§2.2 verbatim 面）
                    const faint = col.key === 'media' && value === '—';
                    return (
                      <td key={col.key} className={`db-td db-td-micro${faint ? ' db-td-faint' : ''}`}>
                        {value}
                      </td>
                    );
                  }
                  return <td key={col.key} className="db-td">{value}</td>;
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/**
 * 看板视图（DESIGN §2.3——类型固定四列；列 = section region 语义 aria-label 类型名+计数 §2.7；
 * 列头 = 类型名 + 计数 micro 组头同族；卡片 = button 语义可访问名标题（badge-{type} + 时间微行 +
 * 属性计数「N 项属性」——有自定义属性时）；点击 = selectNote 既有动作；零拖拽——纯投影展示面；
 * 空列 = 列头照常 + 列身弱文本「暂无笔记」text-faint micro——C92 行级轻文本口径同族）。
 */
function BoardView({ board, selectedId }: { board: BoardColumn[]; selectedId: string | null }): JSX.Element {
  return (
    <div className="db-board">
      {board.map((col) => (
        <section
          key={col.type}
          className="db-board-col"
          aria-label={`${TYPE_LABEL[col.type]}，${col.notes.length} 篇`}
        >
          <header className="db-board-header">
            <span>{TYPE_LABEL[col.type]}</span>
            <span>{col.notes.length}</span>
          </header>
          <div className="db-board-body">
            {col.notes.length === 0 ? (
              <div className="db-board-empty">暂无笔记</div>
            ) : (
              col.notes.map((note) => {
                const attrCount = Object.keys(note.meta.custom ?? {}).length;
                return (
                  <button
                    type="button"
                    key={note.meta.id}
                    className={`db-board-card${selectedId === note.meta.id ? ' active' : ''}`}
                    aria-label={note.meta.title}
                    onClick={() => void run(() => selectNote(note.meta.id))}
                  >
                    <span className="db-card-title">
                      <span className={`badge badge-${note.meta.type}`}>{TYPE_LABEL[note.meta.type]}</span>
                      <span className="db-card-title-text">{note.meta.title}</span>
                    </span>
                    <span className="db-card-meta">
                      <span>{cardTimeLabel(note.meta.updatedAt)}</span>
                      {attrCount > 0 && <span>{attrCount} 项属性</span>}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </section>
      ))}
    </div>
  );
}

/**
 * C84 数据库视图主体（ItemList viewMode==='database' 分支挂接——分支体外提新组件文件坑 #12；
 * notes = ItemList filtered 侧过滤后笔记——侧栏过滤语义跨视图延续口径 CalendarView 同款；
 * 库全空空态 = 列表空态同源零新文案 §2.5——行动按钮复用既有动作零新逻辑 C16 纪律）。
 */
export function DatabaseView({ notes }: { notes: Note[] }): JSX.Element {
  const { dbSubView } = useViewState();
  const selectedId = useApp((s) => s.selectedId);
  /** 派生链（system-design §2.5——useMemo 单次遍历族：排序固定口径 → 投影映射；零逐渲染 IPC
   *  零 store 触碰；watcher 刷新 notes 新引用自动重算——待办视图同款） */
  const sorted = useMemo(() => sortNotes(notes, 'updated'), [notes]);
  const table = useMemo(() => buildDatabaseTable(sorted), [sorted]);
  const board = useMemo(() => groupBoardByType(sorted), [sorted]);
  const noteById = useMemo(() => {
    const map = new Map<string, Note>();
    for (const note of notes) map.set(note.meta.id, note);
    return map;
  }, [notes]);

  if (notes.length === 0) {
    return (
      <EmptyState
        className="db-empty"
        iconNode={<Icon name="file-text" size="lg" />}
        title="知识库还是空的"
        description="新建第一条笔记，或导入已有的 Markdown 文件"
        actions={
          <>
            <button type="button" className="btn" onClick={() => void run(async () => { await createBlankNote(); })}>
              新建笔记
            </button>
            <button type="button" className="btn" onClick={() => openImportDialog()}>
              导入 Markdown
            </button>
          </>
        }
      />
    );
  }
  return dbSubView === 'board' ? (
    <BoardView board={board} selectedId={selectedId} />
  ) : (
    <TableView table={table} notes={notes} noteById={noteById} selectedId={selectedId} />
  );
}