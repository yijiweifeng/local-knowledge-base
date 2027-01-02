/**
 * 侧栏：类型过滤（全部/图文/链接/视频/音乐）+ 标签云 + 最近分区 + 回收站入口。
 * 点击项写入 store 过滤器，ItemList 据此展示；选择类型/标签即退出回收站视图。
 * 最近分区（0.8.0 C25）：展示 recentIds 前 10（渲染时按现有 notes 二次过滤陈旧 id——双保险）；
 * 空列表时整分区隐藏（UNCLEAR-5 裁定）；分区 id 供命令面板「显示最近」动作 scrollIntoView 定位。
 */
import { useEffect, useMemo, useState } from 'react';
import { openTagColorPicker, run, selectNote, store, toggleTodoView, useApp } from '../state/store';
import { openRecallDialog } from '../lib/recall-dialog';
// 智能文件夹（expert-team-25 it3 v0.33.0）：模块级信号源（C-19 承接 view-state 族——加载搭车
// kb.prefsGet 一次性，写全量替换 fire-and-forget；应用面 store.set 过滤三元组消费）
import {
  addSmartFolder,
  applySmartFolder,
  hasActiveFilter,
  loadSmartFolders,
  matchesActiveFilter,
  removeSmartFolder,
  summarizeFolder,
  useSmartFoldersState,
  type FilterSnapshot
} from '../lib/smart-folders';
import { SIDEBAR_RECENT_SECTION_ID } from '../lib/commands';
import { collectTodos } from '../../shared/todo-extract';
import { EmptyState } from './EmptyState';
import { Icon } from './Icon';
import { TagColorPicker } from './TagColorPicker';
import type { Note, NoteType } from '../../shared/types';

/** 类型过滤按钮定义 */
const TYPE_ITEMS: Array<{ key: NoteType | null; label: string }> = [
  { key: null, label: '全部' },
  { key: 'note', label: '图文' },
  { key: 'link', label: '链接' },
  { key: 'video', label: '视频' },
  { key: 'music', label: '音乐' }
];

/** 最近分区展示条数上限（存储上限 RECENT_MAX=20，侧栏仅展示前 10） */
const RECENT_SECTION_LIMIT = 10;

export function Sidebar(): JSX.Element {
  const filterType = useApp((s) => s.filterType);
  const filterTag = useApp((s) => s.filterTag);
  /** 搜索词（expert-team-25 it3：智能文件夹保存快照第三元——只读切片零写侧） */
  const searchQuery = useApp((s) => s.searchQuery);
  const tags = useApp((s) => s.tags);
  const notes = useApp((s) => s.notes);
  const viewTrash = useApp((s) => s.viewTrash);
  const viewTodos = useApp((s) => s.viewTodos);
  const recentIds = useApp((s) => s.recentIds);
  /** 标签颜色（0.13.0 批次 5-2 C46）：prefs tagColors 切片——标签名前色点渲染与色板按钮状态 */
  const tagColors = useApp((s) => s.tagColors);
  /** 标签管理对话框开关（0.14.0 批次 3 C62，D6 三件配套之一）：tagManageOpen 期间本侧栏
   *  色板挂载点条件卸载——防对话框内复用时的双挂载双 backdrop */
  const tagManageOpen = useApp((s) => s.tagManageOpen);
  /** 色板浮卡锚点 rect（组件局部会话态——HoverPreviewCard 计时手法同族的定位数据；
   *  开合状态本身走 store.tagColorPickerTag（closeTopLayer 层序消费）） */
  const [pickerAnchor, setPickerAnchor] = useState<DOMRect | null>(null);
  /** 智能文件夹（expert-team-25 it3）：列表态走模块信号源；命名行开合与草稿 = 组件本地
   *  state（零模态零 overlayOpen 增量——design §1 裁定） */
  const folders = useSmartFoldersState().folders;
  const [savingFolder, setSavingFolder] = useState(false);
  const [folderNameDraft, setFolderNameDraft] = useState('');
  useEffect(() => {
    void loadSmartFolders();
  }, []);
  /** 当前过滤快照（保存/active 判定输入——只读切片零写侧） */
  const filterSnapshot: FilterSnapshot = { filterType, filterTag, searchQuery };
  /** 命名行确认/取消（addSmartFolder trim 空拒绝；Enter 与保存按钮同入口） */
  const confirmSaveFolder = (): void => {
    if (addSmartFolder(folderNameDraft)) {
      setSavingFolder(false);
      setFolderNameDraft('');
    }
  };
  const cancelSaveFolder = (): void => {
    setSavingFolder(false);
    setFolderNameDraft('');
  };

  /** 各类型条目数（侧栏计数，帮助用户预判筛选结果规模） */
  const counts = useMemo(() => {
    const map: Record<string, number> = { all: notes.length };
    for (const n of notes) map[n.meta.type] = (map[n.meta.type] ?? 0) + 1;
    return map;
  }, [notes]);

  /** 待办未完成计数徽标（批次 5-1 T10 P1：collectTodos → checked=false 计数；
   *  类型计数先例同款 useMemo，watcher 刷新 notes 新引用自动重算——单条目缓存 O(1) 命中） */
  const todoCount = useMemo(() => collectTodos(notes).filter((t) => !t.checked).length, [notes]);

  /** 最近分区条目：recentIds 前 10 → 按现有 notes 映射（渲染时二次过滤陈旧 id，双保险） */
  const recentNotes = useMemo(() => {
    const byId = new Map(notes.map((n) => [n.meta.id, n]));
    const result: Note[] = [];
    for (const id of recentIds.slice(0, RECENT_SECTION_LIMIT)) {
      const note = byId.get(id);
      if (note !== undefined) result.push(note);
    }
    return result;
  }, [recentIds, notes]);

  return (
    <aside className="sidebar">
      <div className="sidebar-section">
        <div className="sidebar-title">类型</div>
        <div className="type-list">
          {TYPE_ITEMS.map((item) => (
            <button
              key={item.label}
              className={`type-item${filterType === item.key ? ' active' : ''}`}
              onClick={() => store.set({ filterType: item.key, viewTrash: false, viewTodos: false, showCompletedTodos: false })}
            >
              {item.label}
              <span className="type-count">{counts[item.key ?? 'all'] ?? 0}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="sidebar-section">
        <div className="sidebar-title">标签</div>
        <div className="tag-list">
          <button
            className={`tag-item${filterTag === null ? ' active' : ''}`}
            onClick={() => store.set({ filterTag: null })}
          >
            不限
          </button>
          {tags.map((tag) => {
            const colorKey = tagColors[tag];
            return (
              <span className="tag-row" key={tag}>
                <button
                  className={`tag-item${filterTag === tag ? ' active' : ''}`}
                  onClick={() => store.set({ filterTag: filterTag === tag ? null : tag, viewTrash: false, viewTodos: false, showCompletedTodos: false })}
                >
                  {/* 标签名前色点（0.13.0 C46）：已着色者常态显色点（≤8px 圆点、全 token；
                      色点仅辅助非唯一信息通道——标签文本恒在，可访问性口径） */}
                  {colorKey !== undefined && (
                    <span className={`tag-color-dot tag-color-${colorKey}`} aria-hidden="true" />
                  )}
                  {tag}
                </button>
                {/* 悬停色点按钮（C46）：title 定稿「颜色」；已着色者显当前色、未着色者显空心点；
                    点击开色板浮卡（锚点 rect 供 TagColorPicker fixed 定位） */}
                <button
                  className="tag-color-btn"
                  title="颜色"
                  aria-label={`设置标签「${tag}」的颜色`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setPickerAnchor(e.currentTarget.getBoundingClientRect());
                    openTagColorPicker(tag);
                  }}
                >
                  {colorKey !== undefined ? (
                    <span className={`tag-color-dot tag-color-${colorKey}`} aria-hidden="true" />
                  ) : (
                    <span className="tag-color-dot tag-color-dot-empty" aria-hidden="true" />
                  )}
                </button>
              </span>
            );
          })}
          {/* P1 统一形态（0.11.0 批次 4 C16，设计 1.7.3）：无行动按钮；C110 批 1 站点 B9：
              glyph = Icon tag 24px 独立档（原 U+1F3F7 字符形退役） */}
          {tags.length === 0 && <EmptyState className="sidebar-empty" iconNode={<Icon name="tag" size="lg" />} title="暂无标签" />}
        </div>
      </div>

      {recentNotes.length > 0 && (
        <div className="sidebar-section" id={SIDEBAR_RECENT_SECTION_ID}>
          <div className="sidebar-title">最近</div>
          <div className="type-list">
            {recentNotes.map((note) => (
              <button
                key={note.meta.id}
                className="type-item sidebar-recent-item"
                title={note.meta.title}
                onClick={() => void run(() => selectNote(note.meta.id))}
              >
                <span className="sidebar-recent-title">{note.meta.title}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 待办入口（0.12.0 批次 5-1 T10，设计 1.13.2）：回收站分区之上（PRD 线框建议位）；
          P1 未完成计数徽标（类型计数先例同款）；互斥经 toggleTodoView 单点收敛 */}
      <div className="sidebar-section">
        <div className="sidebar-title">待办</div>
        <div className="type-list">
          <button
            className={`type-item${viewTodos ? ' active' : ''}`}
            onClick={toggleTodoView}
          >
            待办
            <span className="type-count">{todoCount}</span>
          </button>
        </div>
      </div>

      {/* 回顾入口（expert-team-25 it2 v0.32.0——research Cand-3 对标 flomo 随机回顾/
          Readwise Daily Review）：待办分区之后回收站分区之前；开合态经 lib/recall-dialog
          信号源（palette recall.open 同信号源——OQ9 双入口）；零新 CSS（既有族复用） */}
      <div className="sidebar-section">
        <div className="sidebar-title">回顾</div>
        <div className="type-list">
          <button className="type-item" onClick={() => openRecallDialog()}>
            回顾面板
          </button>
        </div>
        <div className="form-hint">往年今日重现 + 随机抽取旧笔记。</div>
      </div>

      {/* 智能文件夹分区（expert-team-25 it3 v0.33.0——探针门控降级执行 OQ-25-01 落册：
          Apple Notes 智能文件夹/Bear 智能分组对标）：回顾分区之后回收站分区之前；命名过滤
          快照（类型/标签/搜索三元组）——应用 = store.set 过滤三元组 + 退出回收站/待办
          （类型按钮同口径）；删除行尾 Icon x（既有图标）；命名行 = 本地 state（零模态零
          overlayOpen 增量——C-19 四处同步不触发） */}
      <div className="sidebar-section">
        <div className="sidebar-title">智能文件夹</div>
        <div className="type-list">
          {folders.map((f) => (
            <div className="smart-folder-row" key={f.id}>
              <button
                className={`type-item smart-folder-name${matchesActiveFilter(f, filterSnapshot) ? ' active' : ''}`}
                title={summarizeFolder(f)}
                onClick={() => applySmartFolder(f)}
              >
                {f.name}
              </button>
              <button className="smart-folder-del" title="删除智能文件夹" onClick={() => removeSmartFolder(f.id)}>
                <Icon name="x" size="sm" />
              </button>
            </div>
          ))}
        </div>
        {savingFolder ? (
          <div className="smart-folder-save-row">
            <input
              className="editor-input smart-folder-input"
              value={folderNameDraft}
              autoFocus
              placeholder="文件夹名称"
              onChange={(e) => setFolderNameDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') confirmSaveFolder();
                if (e.key === 'Escape') cancelSaveFolder();
              }}
            />
            <button className="btn btn-sm" disabled={folderNameDraft.trim().length === 0} onClick={confirmSaveFolder}>
              保存
            </button>
            <button className="btn btn-sm" onClick={cancelSaveFolder}>
              取消
            </button>
          </div>
        ) : (
          <button
            className="type-item smart-folder-save"
            disabled={!hasActiveFilter(filterSnapshot)}
            title={hasActiveFilter(filterSnapshot) ? '将当前类型/标签/搜索过滤存为智能文件夹' : '暂无过滤（先设类型/标签/搜索）'}
            onClick={() => setSavingFolder(true)}
          >
            保存当前过滤…
          </button>
        )}
        {folders.length === 0 && !savingFolder && (
          <div className="form-hint">
            {hasActiveFilter(filterSnapshot) ? '将当前过滤存为常用入口。' : '设置类型/标签/搜索过滤后可保存。'}
          </div>
        )}
      </div>

      <div className="sidebar-section">
        <div className="sidebar-title">回收站</div>
        <div className="type-list">
          <button
            className={`type-item${viewTrash ? ' active' : ''}`}
            onClick={() => store.set({ viewTrash: !viewTrash, viewTodos: false, showCompletedTodos: false })}
          >
            {viewTrash ? '返回笔记列表' : '查看回收站'}
          </button>
        </div>
        <div className="form-hint">删除的笔记移入 .trash/，可一键还原；卸载应用后数据仍存活。</div>
      </div>

      {/* 标签色板浮卡（0.13.0 批次 5-2 C46）：非模态浮卡不入 overlayOpen；Esc 经 closeTopLayer
          tagColorPicker 层关闭（禁自建 window Esc 监听共享约定）；锚点为组件局部会话态，
          浮卡关闭（tag=null）时组件返回 null——残留锚点无消费路径零影响。
          0.14.0 批次 3 C62（D6 三件配套之一）：tagManageOpen 期间条件卸载——TagManageDialog
          内复用色板时防双挂载双 backdrop（store.tagColorPickerTag 为唯一开合事实源，
          卸载期间对话框内挂载位正常消费） */}
      {!tagManageOpen && <TagColorPicker anchor={pickerAnchor} />}
    </aside>
  );
}