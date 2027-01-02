/**
 * 命令面板动作目录（C22，v0.8.0 批次 1）：buildCommandActions() 每次打开面板时重建，
 * 动态反映笔记/标签/选中态（when 可见性谓词读 store 快照）。
 * 允许 import store（动作绑定层），不得 import 组件；思源推拉动作常驻清单、点击时走 gate
 * （siyuan-gate.ts 单一来源，提示文案与顶栏逐字一致）。
 * 「打开笔记（模糊）」为面板内建笔记组，不在动作目录。
 * T05 增量：prefs.pin.toggle（置顶/取消置顶当前笔记）、view.recent（显示最近）。
 * 批次 2 T01 增量：outline.toggle（切换大纲面板）、outline.collapseAll（折叠/展开全部章节）。
 * 批次 2 T03 增量：view.focus（切换焦点模式）。
 * 批次 3 T01 增量：links.toggle（切换链接面板）；outline.toggle 改接 setViewerPanel（三面板互斥）。
 * 批次 3 T03 增量：template.new（从模板新建）、template.save（保存为模板，同名覆盖确认流）。
 * 批次 3 T05 增量：adv.filter.toggle（切换高级过滤面板，P1）。
 * 批次 4 T01 增量：data.backup（备份与恢复——打开 BackupDialog 模态）。
 * 批次 4 T02 增量：data.import（导入 Markdown——打开 ImportDialog 模态；T04 空态按钮接线复用）。
 * 批次 4 T03 增量：note.exportHtml（导出当前笔记为 HTML，P1；与 ViewerEditor「⇗ 导出」同动作）。
 * 批次 5-1 T04 增量：view.randomReview（随机回顾——均匀随机抽取旧笔记打开，空池状态栏轻提示）。
 * 批次 5-1 T08 增量：tags.manage（标签管理——打开 TagManageDialog 模态，本批唯一批量写库特性入口）。
 * 批次 5-2 T03 增量：note.reveal / note.copyPath（C52——与 ViewerEditor 操作行两按钮同动作，OQ9 双入口）。
 * 批次 5-2 T08 增量：note.capture / note.openInbox（C44 快速收集——浮层唤起与收件箱直达；29→31 动作）。
 * 批次 5 T05 增量：note.duplicate（C82 创建副本——与 ViewerEditor「创建副本」按钮同动作；33→34 动作，OQ9 双入口）。
 * 批 1 增量：note.attributes（0.17.0 C83 属性分区开合——与 ViewerEditor「属性」按钮同信号源；34→35 动作，OQ9 双入口）。
 * 批 1 增量：note.related（0.17.0 C88 相关面板开合——与 ViewerEditor「相关」按钮同信号源 lib/related-panel；35→36 动作，OQ9 双入口）。
 * 批 2 增量：view.calendar（0.18.0 C85 日历视图——与 list-header 分段控件同信号源 lib/view-state setViewMode；36→37 动作，OQ9 双入口）。
 * 批 2 增量：view.database（0.18.0 C84 数据库视图——与 list-header 分段控件同信号源 lib/view-state setViewMode；37→38 动作，OQ9 双入口）。
 * 批 2 增量：template.insert（0.18.0 C108 模板斜杠——与编辑态行首「/」触发同信号源 lib/slash-menu requestSlashMenuOpen；38→39 动作，OQ9 双入口）。
 * 批 3 增量：ai.ask（0.19.0 C95 AI 问答面板开合——与 ViewerEditor 动作行「AI」按钮同信号源 lib/ai-view-state；39→40 动作，OQ9 双入口；bulk-pdf-plan 计数守护随批受控更新②）。
 * 批 3 增量：clip.open（0.19.0 C109 网页剪藏快照——与 LinkCollector「剪藏为笔记」旁路同信号源 lib/clip-dialog openClipDialog；40→41 动作；bulk-pdf-plan 计数守护随批受控更新③）。
 * 批 4 iter-3 增量：view.weekly（0.20.0 C101 周度回顾视图——与 list-header 分段控件同信号源 lib/view-state setViewMode + weekly-stats.ts 聚合纯函数面；41→42 动作，OQ9 双入口；bulk-pdf-plan 计数守护随批受控更新）。
 * 批 4 iter-4 增量：view.review（0.20.0 C105 复习视图——与 list-header 分段控件同信号源 lib/view-state setViewMode + shared/srs.ts SM-2 简化调度纯函数面；42→43 动作，OQ9 双入口；bulk-pdf-plan 计数守护随批受控更新）。
 * 批 4 iter-5 增量：note.encrypt（0.20.0 C106 笔记加密——与 NoteKeyDialog 同信号源 lib/note-key-dialog openNoteKeyDialog；43→44 动作 D6 裁定顶格，任务书预登记；bulk-pdf-plan 计数守护随批受控更新）。
 * 批 5 iter-4 增量：view.split（0.21.0 expert-team-21 C116 分屏布局——lib/view-state setSplitEnabled 编排单点同信号源 + TabBar 条尾按钮双入口 OQ9；44→45 动作任务书 D6 独立裁定纳入（spec §5「不得援引批 4 先例自动放行——架构师 advisory」独立登记纪律）；bulk-pdf-plan 计数钉 + kbd-hints 例7 顶格钉同轮受控登记三点套）。
 * 0.32.0 增量：recall.open（expert-team-25 it2 回顾面板——与侧栏「回顾」分区按钮同信号源 lib/recall-dialog openRecallDialog；46→47 动作，OQ9 双入口；bulk-pdf-plan 计数钉 + kbd-hints 例7 顶格钉同轮受控登记三点套）。
 */
import type { NoteType } from '../../shared/types';
import { sanitizeTemplateFileName } from '../../shared/template-name';
import { KbError, kb } from '../api/kb';
import { copyNotePath, createBlankNote, deleteSelected, duplicateCurrentNote, exportCurrentHtml, exportCurrentPdf, openBackupDialog, openCaptureOverlay, openDailyNote, openImportDialog, openInboxNote, openSyncPanel, openTagManageDialog, revealNoteFile, run, selectNote, setLock, setViewerPanel, startEditing, store, toggleAdvancedFilterPanel, toggleFocusMode, togglePin } from '../state/store';
import { extractHeadings } from './headings';
import { pickRandomNote } from '../../shared/random-review';
import { gateSiyuan } from './siyuan-gate';
import { toggleAttributesSection } from './attributes-toggle';
// CR-08 通用确认对话框（expert-team-27 it1 v0.37.0——模板同名覆盖确认模态化）
import { openConfirm } from './confirm-dialog';
import { toggleRelatedPanel } from './related-panel';
import { toggleAiPanel } from './ai-view-state';
import { setSplitEnabled, setViewMode } from './view-state';
import { getTabState } from './tab-state';
import { requestSlashMenuOpen } from './slash-menu';
import { openClipDialog } from './clip-dialog';
import { openNoteKeyDialog } from './note-key-dialog';
import { openRecallDialog } from './recall-dialog';

/** 侧栏「最近」分区 DOM id（Sidebar 渲染锚点；view.recent 动作 scrollIntoView 定位用） */
export const SIDEBAR_RECENT_SECTION_ID = 'sidebar-recent-section';

/** 命令面板动作定义 */
export interface CommandAction {
  /** 全局唯一 id（点分命名：'note.create' / 'view.trash' / 'filter.type.link' / 'siyuan.push' …） */
  id: string;
  /** 简体中文标签（面板行文案） */
  label: string;
  /** 检索辅助词（模糊匹配的额外文本源） */
  keywords: string[];
  /** 显示分组（分组显示序：动作 → 视图 → 笔记） */
  group: '动作' | '视图';
  /** 动作（调用方经 run() 包裹，失败落状态栏） */
  run: () => void;
  /** 可见性谓词（读 store 快照；缺省恒可见） */
  when?: () => boolean;
}

/** 类型过滤标签（与侧栏 TYPE_ITEMS 同语义同文案） */
const TYPE_FILTER_LABELS: Array<{ type: NoteType; label: string }> = [
  { type: 'note', label: '图文' },
  { type: 'link', label: '链接' },
  { type: 'video', label: '视频' },
  { type: 'music', label: '音乐' }
];

/** 构建动作目录（OQ6 裁定全集 + T05 增量：置顶切换/显示最近；每次打开面板时调用） */
export function buildCommandActions(): CommandAction[] {
  // 置顶切换动作的 label 随状态切换（构建时刻读取：面板每次打开重建目录）
  const buildState = store.getSnapshot();
  const selectedPinned =
    buildState.selected !== null && buildState.pinnedIds.includes(buildState.selected.meta.id);
  // 锁定切换动作的 label 随锁定态切换（0.14.0 批次 3 C55 P1——selectedPinned 同款动态 label 先例）
  const selectedLocked =
    buildState.selected !== null && buildState.locks.includes(buildState.selected.meta.id);
  // 折叠全部/展开全部动作的 label 随折叠集状态切换（同构建时刻读取惯例，设计 1.4.5）
  const collapseAllLabel = buildState.outlineCollapsed.length === 0 ? '折叠全部章节' : '展开全部章节';
  return [
    {
      id: 'note.create',
      label: '新建笔记',
      keywords: ['新建', '笔记', 'note', 'blank', 'create'],
      group: '动作',
      run: () => {
        void run(async () => {
          await createBlankNote();
        });
      }
    },
    {
      id: 'note.daily',
      label: '每日笔记',
      keywords: ['每日', '日记', 'daily', '今天', 'today'],
      group: '动作',
      // 0.12.0 批次 5-1 T09（设计 1.12）：今日笔记存在则打开（最近更新篇）；不存在则新建
      // （标题 = 本地日期、空正文）并进编辑态；幂等（P1 快捷键 daily.open mod+d 同动作）
      run: () => {
        void run(openDailyNote);
      }
    },
    {
      id: 'link.collect',
      label: '收藏链接',
      keywords: ['收藏', '链接', 'link', 'url'],
      group: '动作',
      run: () => {
        store.set({ linkCollectorOpen: true });
      }
    },
    {
      id: 'resource.save',
      label: '保存资源',
      keywords: ['资源', '视频', '保存', 'video', 'download'],
      group: '动作',
      run: () => {
        store.set({ videoSaverOpen: true });
      }
    },
    {
      // 网页剪藏快照（0.19.0 批 3 iter-4 C109；DESIGN 提示词 4 入口——与 LinkCollector
      // 「剪藏为笔记」旁路同信号源 lib/clip-dialog openClipDialog（OQ9 双入口原则防行为
      // 分叉；外部数据入库族 link.collect/resource.save 邻位）；when 恒可见（对话框自带
      // URL 输入——无选区/笔记前置，system-design §6.5 动作表 verbatim）；keywords 定稿
      // 七枚 §6.5；动作表 40→41（bulk-pdf-plan 计数守护随批受控更新登记③——C95 先例同纪律）
      id: 'clip.open',
      label: '剪藏快照',
      keywords: ['剪藏', '网页', '快照', '抓取', 'clip', 'snapshot', 'web'],
      group: '动作',
      run: () => {
        openClipDialog();
      }
    },
    {
      id: 'view.all',
      label: '显示全部笔记',
      keywords: ['全部', '所有', '笔记', 'all', '清除过滤'],
      group: '视图',
      run: () => {
        // 清过滤 + 退出回收站/待办视图（批次 5-1 T10 互斥扩展）+ 清搜索态（SearchBar 输入框随 searchHits=null 自动同步清空）
        store.set({ filterType: null, filterTag: null, viewTrash: false, viewTodos: false, searchHits: null, searchQuery: '', showCompletedTodos: false }); // C51 退出点重置
      }
    },
    {
      id: 'view.trash',
      label: '进入回收站',
      keywords: ['回收站', 'trash', '已删除'],
      group: '视图',
      run: () => {
        store.set({ viewTrash: true, viewTodos: false, showCompletedTodos: false }); // 互斥收敛（批次 5-1 T10）：进入回收站退出待办视图；C51 退出点重置
      }
    },
    {
      // 日历视图（0.18.0 批 2 C85；DESIGN §1.1 入口——与 list-header 分段控件同信号源 lib/view-state
      // setViewMode（OQ9 双入口原则防行为分叉）；互斥收敛：进入日历退出回收站/待办/搜索态——view.trash
      // 先例 commands.ts 同族；§1.3 setViewMode 编排单点）；动作表 36→37（bulk-pdf-plan 计数守护随批
      // 受控更新登记——C88 先例同纪律）
      id: 'view.calendar',
      label: '日历视图',
      keywords: ['日历', '日期', '月历', 'calendar', 'date'],
      group: '视图',
      run: () => {
        setViewMode('calendar');
      }
    },
    {
      // 数据库视图（0.18.0 批 2 C84；DESIGN §2.1 入口——与 list-header 分段控件同信号源 lib/view-state
      // setViewMode（OQ9 双入口原则防行为分叉）；互斥收敛：进入数据库退出回收站/待办/搜索态——view.trash
      // 先例同族；§2.4 setViewMode 编排单点）；动作表 37→38（bulk-pdf-plan 计数守护随批受控更新
      // 登记——C85 先例同纪律）
      id: 'view.database',
      label: '数据库视图',
      keywords: ['数据库', '表格', '看板', '投影', 'database', 'table', 'kanban'],
      group: '视图',
      run: () => {
        setViewMode('database');
      }
    },
    {
      // 周度回顾视图（0.20.0 批 4 iter-3 C101；DESIGN §3.3 入口——与 list-header 分段控件同信号源
      // lib/view-state setViewMode（OQ9 双入口原则防行为分叉）；互斥收敛：进入周度退出回收站/待办/
      // 搜索态——view.trash 先例同族；§3.3 setViewMode 编排单点 + weekly-stats.ts 聚合纯函数面承载
      // 只读统计）；when 恒可见（§6.7 动作表「互斥收敛同族」）；keywords 定稿五枚 §6.7；动作表
      // 41→42（bulk-pdf-plan 计数守护随批受控更新登记——C85/C84 先例同纪律）
      id: 'view.weekly',
      label: '周度回顾',
      keywords: ['周度', '回顾', '周报', 'weekly', 'review'],
      group: '视图',
      run: () => {
        setViewMode('weekly');
      }
    },
    {
      // 复习视图（0.20.0 批 4 iter-4 C105；system-design §4.5 入口——与 list-header 分段控件同
      // 信号源 lib/view-state setViewMode（OQ9 双入口原则防行为分叉）；互斥收敛：进入复习退出
      // 回收站/待办/搜索态——view.trash 先例同族；§4.5 setViewMode 编排单点 + shared/srs.ts
      // SM-2 简化调度纯函数面承载（```srs 围栏载体 + .kbmeta/srs.json 侧车——ReviewView 组件 =
      // 施工轮承载）；when 恒可见（§6.7 动作表「互斥收敛同族」）；keywords 定稿六枚 §6.7；
      // 动作表 42→43（bulk-pdf-plan 计数守护随批受控更新登记——C85/C84/C101 先例同纪律）
      id: 'view.review',
      label: '复习视图',
      keywords: ['复习', '闪卡', '卡片', 'review', 'flashcard', 'srs'],
      group: '视图',
      run: () => {
        setViewMode('review');
      }
    },
    {
      // 图谱视图（expert-team-25 it1 v0.31.0——research Cand-1：view.graph 唯一增量 45→46 受控更新
      // （bulk-pdf-plan :57 计数钉 + kbd-hints 例7 顶格钉同轮登记——C116 三点套先例同纪律）；
      // OQ9 双入口（分段控件 + 命令面板同信号源 setViewMode——view.calendar 同谱）；零键位绑定
      // 诚实登记（kbd-hints actionBindingFor null 同族——view.weekly/review 先例）；互斥收敛 =
      // setViewMode 编排单点既有（进入图谱退出回收站/待办——覆盖层优先链零新逻辑）
      id: 'view.graph',
      label: '图谱视图',
      keywords: ['图谱', '关系', '连接', '网络', 'graph', 'network'],
      group: '视图',
      run: () => {
        setViewMode('graph');
      }
    },
    {
      // 分屏布局（0.21.0 expert-team-21 iter-4 C116——任务书 D6 独立裁定纳入：spec §5「view.split
      // 若入批 = 44→45 受控更新 + 本轮独立 D6 裁定（不得援引批 4 先例自动放行——架构师
      // advisory）」；system-design §4.6 推荐纳入四理由承接：可发现性主表面纪律/零标签退化面
      // 入口保留（TabBar 隐藏态 palette 入口独立）/OQ9 双入口（条尾按钮同信号源）/受控成本
      // 已登记三点套）；when 恒可见（零守卫——布局开关独立于选择态：零选中启 split = 双空态
      // 退化合法面 §4.6 verbatim；互斥收敛面 = 非 viewMode 动作零 setViewMode 互斥——view.trash/
      // viewTodos 收敛族不适用，C94 写权限开关同族「零确认——可逆非破坏开关」）；零键位绑定 →
      // palette 行零 kbd 徽章（AC-03 防通胀纪律①——DESIGN §6.3 预登记承接；view.split 非注册表
      // 面成员 = kbd-hints 例7 交集面 {help.open} 唯一枚零漂移）；信号源 = setSplitEnabled 编排
      // 单点（§4.4——tab-state 会话镜像写 + prefs fire-and-forget 持久化；当前态 = 会话镜像
      // 同步读取——反应式真值面）；动作表 44→45（三点套：本动作 + bulk-pdf-plan :57 计数钉 +
      // kbd-hints 例7 顶格钉同轮受控登记——§6.2 协议① 独立登记纪律）
      id: 'view.split',
      label: '分屏',
      keywords: ['分屏', '双栏', '窗格', 'pane', 'split'],
      group: '视图',
      run: () => {
        setSplitEnabled({ enabled: !getTabState().split.enabled });
      }
    },
    {
      id: 'view.notes',
      label: '返回笔记列表',
      keywords: ['笔记', '列表', '返回', 'notes'],
      group: '视图',
      when: () => store.getSnapshot().viewTrash === true,
      run: () => {
        store.set({ viewTrash: false });
      }
    },
    {
      id: 'view.recent',
      label: '显示最近',
      keywords: ['最近', '近期', 'recent', '打开过'],
      group: '视图',
      run: () => {
        // P1 最小实现（UNCLEAR-3 裁定）：滚动定位到侧栏「最近」分区，不做新视图；
        // 分区隐藏（最近为空）时静默无操作
        document.getElementById(SIDEBAR_RECENT_SECTION_ID)?.scrollIntoView({ block: 'nearest' });
      }
    },
    {
      id: 'view.focus',
      label: '切换焦点模式',
      keywords: ['焦点', '沉浸', '专注', 'focus', 'immersion'],
      group: '视图',
      // when 守卫与 focus.toggle 快捷键同款（设计 1.6）：有选中 && 非编辑态 && 无批量任务运行
      when: () => {
        const s = store.getSnapshot();
        return s.selected !== null && !s.editing && s.bulkProgress === null;
      },
      run: () => {
        toggleFocusMode();
      }
    },
    {
      id: 'view.randomReview',
      label: '随机回顾',
      keywords: ['回顾', '复习', '随机', '重访', 'review', 'random'],
      group: '动作',
      // when 恒真（设计 1.7）：空池经状态栏轻提示不拦截动作可见性；再次执行可重抽（无会话状态）
      run: () => {
        const state = store.getSnapshot();
        const id = pickRandomNote(state.notes, state.selectedId);
        if (id === null) {
          store.set({ statusMessage: { kind: 'info', text: '暂无可回顾的笔记' } });
          return;
        }
        // 走既有 selectNote 单一入口（最近访问记录为预期联动——L316-320 单一记录点天然覆盖）
        void run(() => selectNote(id));
      }
    },
    {
      // 回顾面板（expert-team-25 it2 v0.32.0——research Cand-3 对标 flomo 随机回顾/Readwise
      // Daily Review；侧栏「回顾」分区按钮同信号源 lib/recall-dialog openRecallDialog（OQ9
      // 双入口原则防行为分叉）；when 恒可见（对话框自带空态轻提示——无笔记前置，
      // view.randomReview 同族口径）；与 view.randomReview（单次随机直开 1 篇）并存不替换
      // （零回归——标签「回顾面板」vs「随机回顾」区分）；动作表 46→47（bulk-pdf-plan 计数
      // 守护随批受控更新登记——view.graph 同轮三点套纪律）
      id: 'recall.open',
      label: '回顾面板',
      keywords: ['回顾', '面板', '随机', '当天', '历史上', 'recall'],
      group: '动作',
      run: () => {
        openRecallDialog();
      }
    },
    ...TYPE_FILTER_LABELS.map(
      ({ type, label }): CommandAction => ({
        id: `filter.type.${type}`,
        label: `按类型过滤：${label}`,
        keywords: ['类型', '过滤', 'type', label],
        group: '视图',
        run: () => {
          store.set({ filterType: type, viewTrash: false, viewTodos: false, showCompletedTodos: false }); // 互斥扩展（批次 5-1 T10）；C51 退出点重置
        }
      })
    ),
    ...store.getSnapshot().tags.map(
      (tag): CommandAction => ({
        id: `filter.tag.${tag}`,
        label: `过滤标签：${tag}`,
        keywords: ['标签', '过滤', 'tag', tag],
        group: '视图',
        run: () => {
          store.set({ filterTag: tag, viewTrash: false, viewTodos: false, showCompletedTodos: false }); // 互斥扩展（批次 5-1 T10）；C51 退出点重置
        }
      })
    ),
    {
      id: 'note.edit',
      label: '编辑当前笔记',
      keywords: ['编辑', '修改', 'edit'],
      group: '动作',
      when: () => {
        const s = store.getSnapshot();
        return s.selected !== null && !s.editing;
      },
      run: () => {
        startEditing();
      }
    },
    {
      // 属性分区开合（0.17.0 批次 1 C83；DESIGN §3.1 双入口——与动作行「属性」按钮同信号源
      // lib/attributes-toggle（OQ9 双入口原则防行为分叉）；when 守卫 = 有选中且非编辑态
      // （note.exportHtml 同款先例；附录 C-2 裁定：编辑态属性入口本批不做，若需要另批评估）；
      // 动作表 34→35（bulk-pdf-plan 计数守护随批受控更新登记——C82 先例同纪律）
      id: 'note.attributes',
      label: '编辑当前笔记属性',
      keywords: ['属性', '自定义属性', 'frontmatter', 'attributes', 'properties'],
      group: '动作',
      when: () => {
        const s = store.getSnapshot();
        return s.selected !== null && !s.editing;
      },
      run: () => {
        toggleAttributesSection();
      }
    },
    {
      // 相关面板开合（0.17.0 批次 1 C88；DESIGN §4.2 双入口——与动作行「相关」按钮同信号源
      // lib/related-panel（OQ9 双入口原则防行为分叉；attributes-toggle 同族先例）；when 守卫 =
      // 有选中且非编辑态（note.attributes 同款）；keywords 定稿 DESIGN §4.2；动作表 35→36
      //（bulk-pdf-plan 计数守护随批受控更新登记——C83 先例同纪律）
      id: 'note.related',
      label: '切换相关笔记面板',
      keywords: ['相关', '关联', '相似', 'related', 'similar'],
      group: '动作',
      when: () => {
        const s = store.getSnapshot();
        return s.selected !== null && !s.editing;
      },
      run: () => {
        toggleRelatedPanel();
      }
    },
    {
      // AI 问答面板开合（0.19.0 批 3 C95；DESIGN §2.1/§2.7/§6.1 双入口——与动作行「AI」按钮
      // 同信号源 lib/ai-view-state（OQ9 双入口原则防行为分叉；note.related 同族先例）；when
      // 守卫 = 有选中且非编辑态（note.related 同款守卫 commands.ts:276-279 原行号口径——
      // 编辑态面板让位会话存续于模块信号源）；keywords 定稿 DESIGN §2.7；动作表 39→40
      //（bulk-pdf-plan 计数守护随批受控更新登记②——C83/C88 先例同纪律）
      id: 'ai.ask',
      label: 'AI 问答面板',
      keywords: ['AI', '问答', '提问', '智能', 'ask', 'ai', 'chat'],
      group: '动作',
      when: () => {
        const s = store.getSnapshot();
        return s.selected !== null && !s.editing;
      },
      run: () => {
        toggleAiPanel();
      }
    },
    {
      id: 'note.delete',
      label: '删除当前笔记',
      keywords: ['删除', '移除', 'delete'],
      group: '动作',
      when: () => store.getSnapshot().selected !== null,
      run: () => {
        void run(deleteSelected); // 走既有确认流程（window.confirm）
      }
    },
    {
      // 锁定切换（0.14.0 批次 3 C55 P1 做）：label 动态「锁定当前笔记」/「解锁当前笔记」
      //（selectedPinned 同款动态 label 先例）；when = 有选中守卫；失败经 run 落状态栏
      id: 'note.lockToggle',
      label: selectedLocked ? '解锁当前笔记' : '锁定当前笔记',
      keywords: ['锁定', '解锁', '保护', 'lock'],
      group: '动作',
      when: () => store.getSnapshot().selected !== null,
      run: () => {
        const current = store.getSnapshot();
        if (current.selected !== null) {
          const isLocked = current.locks.includes(current.selected.meta.id);
          void run(() => setLock(current.selected!.meta.id, !isLocked));
        }
      }
    },
    {
      // 加密笔记（0.20.0 批 4 iter-5 C106；D6 裁定顶格——system-design §5.5④ 首案「零 palette
      // 动作（低频敏感操作面——动作行+自动浮层承载）」vs 任务书 D6 裁定 note.encrypt 动作增量
      // （批 4 预算 44 顶格位）：任务书权威承接，同信号源 lib/note-key-dialog openNoteKeyDialog
      //（OQ9 双入口原则防行为分叉——clip.open 先例同构；阅读区动作行「加密」按钮施工轮承载
      // 同信号源双入口）；when 守卫 = 有选中（加密前置目标笔记——note.lockToggle 同族）；
      // NoteKeyDialog 组件 = 施工轮承载（信号源/Esc 层/overlayOpen 项/palette 入口本轮在位）；
      // 动作表 43→44（bulk-pdf-plan 计数守护随批受控更新登记——D6 顶格；C101/C105/C109 先例同纪律）
      id: 'note.encrypt',
      label: '加密笔记',
      keywords: ['加密', '密钥', '密文', 'encrypt', 'crypto', 'passphrase'],
      group: '动作',
      when: () => store.getSnapshot().selected !== null,
      run: () => {
        const current = store.getSnapshot();
        if (current.selected !== null) {
          openNoteKeyDialog('encrypt', current.selected.meta.id);
        }
      }
    },
    {
      id: 'prefs.pin.toggle',
      label: selectedPinned ? '取消置顶当前笔记' : '置顶当前笔记',
      keywords: ['置顶', '取消置顶', 'pin', '星标'],
      group: '动作',
      when: () => store.getSnapshot().selected !== null,
      run: () => {
        const current = store.getSnapshot();
        if (current.selected !== null) {
          const id = current.selected.meta.id;
          void run(() => togglePin(id));
        }
      }
    },
    {
      id: 'outline.toggle',
      label: '切换大纲面板',
      keywords: ['大纲', '目录', 'outline', 'toc'],
      group: '动作',
      when: () => {
        const s = store.getSnapshot();
        return s.selected !== null && !s.editing;
      },
      run: () => {
        // 批次 3 T01 改接 setViewerPanel 助手（三面板互斥：开一个必关其余）
        setViewerPanel(store.getSnapshot().outlineOpen ? null : 'outline');
      }
    },
    {
      id: 'outline.collapseAll',
      label: collapseAllLabel,
      keywords: ['折叠', '展开', '章节', 'collapse', 'expand', 'outline'],
      group: '动作',
      // when 与 outline.toggle 同款（不依赖 headings——无标题笔记动作仍可见但 run 空集 no-op，UNCLEAR-9）
      when: () => {
        const s = store.getSnapshot();
        return s.selected !== null && !s.editing;
      },
      run: () => {
        const s = store.getSnapshot();
        if (s.selected === null) return;
        if (s.outlineCollapsed.length > 0) {
          store.set({ outlineCollapsed: [] });
          return;
        }
        // 折叠全部（UNCLEAR-2 字面执行）：全部标题 key 入折叠集；无标题笔记天然空集
        store.set({ outlineCollapsed: extractHeadings(s.selected.body).map((h) => h.key) });
      }
    },
    {
      id: 'links.toggle',
      label: '切换链接面板',
      keywords: ['链接', '反链', '双向链接', 'links', 'backlinks'],
      group: '动作',
      // when 与 outline.toggle 同款（设计 1.4.5）；不引入 graph 依赖——
      // 无链接笔记经本动作打开面板时显示空态（按钮隐藏口径的面板侧兜底，克制原则）
      when: () => {
        const s = store.getSnapshot();
        return s.selected !== null && !s.editing;
      },
      run: () => {
        setViewerPanel(store.getSnapshot().linkPanelOpen ? null : 'links');
      }
    },
    {
      id: 'template.new',
      label: '从模板新建',
      keywords: ['模板', 'template', '新建', '从模板'],
      group: '动作',
      run: () => {
        // 模态对话框（TemplateDialog 纳入 overlayOpen 口径与 Esc 层序——tagDialog 之后插入，设计 1.6.3）
        store.set({ templateDialogOpen: true });
      }
    },
    {
      id: 'template.save',
      label: '保存为模板',
      keywords: ['模板', '保存', 'template', 'save'],
      group: '动作',
      when: () => store.getSnapshot().selected !== null,
      run: () => {
        void run(async () => {
          const current = store.getSnapshot();
          if (current.selected === null) return;
          const title = current.selected.meta.title;
          const body = current.selected.body;
          // 清洗标题（失败抛 TemplateNameError → run 落状态栏；主进程侧同源二次清洗防御）
          const cleanName = sanitizeTemplateFileName(title);
          try {
            await kb.templateCreate(cleanName, body);
          } catch (err) {
            // 同名覆盖确认（唯一潜在破坏点有确认框兜底，设计 1.6.3）：CONFLICT → 确认对话框
            // （CR-08 模态化——expert-team-27 it1，文案零改动迁移）→ overwrite:true 重试
            if (err instanceof KbError && err.code === 'CONFLICT') {
              const overwriteTemplate = await openConfirm({
                title: '覆盖模板',
                message: `将覆盖同名模板：「${cleanName}」，是否继续？`
              });
              if (!overwriteTemplate) return;
              await kb.templateCreate(cleanName, body, true);
            } else {
              throw err;
            }
          }
          store.set({ statusMessage: { kind: 'info', text: '已保存为模板' } });
        });
      }
    },
    {
      // 模板斜杠插入（0.18.0 批 2 iter-5 C108；DESIGN §5.2 命令面板双入口——与编辑态行首「/」触发
      // 同信号源 lib/slash-menu requestSlashMenuOpen（OQ9 双入口原则防行为分叉）；语义 = 确保编辑态
      // （非编辑态先 startEditing）+ 打开斜杠菜单（pending 槽位——编辑器挂载消费，system-design §5.4）；
      // when 守卫 = 有选中笔记（note.attributes 同款先例）；keywords 定稿六枚 DESIGN §6.4（模板/插入/
      // 斜杠/template/insert/slash——template.new 既有「模板」枚不具判别力，取 distinctive 枚）；
      // 动作表 38→39（bulk-pdf-plan 计数守护随批受控更新登记——C85/C84 先例同纪律）
      id: 'template.insert',
      label: '从模板插入',
      keywords: ['模板', '插入', '斜杠', 'template', 'insert', 'slash'],
      group: '动作',
      when: () => store.getSnapshot().selected !== null,
      run: () => {
        if (!store.getSnapshot().editing) startEditing(); // 确保编辑态（锁定拦截 → 状态栏已告知）
        // 重读编辑态再发开信号：锁定拦截未进编辑态 → 零 pending 置位（防陈旧槽位——MarkdownEditor 不挂载）
        if (store.getSnapshot().editing) requestSlashMenuOpen();
      }
    },
    {
      id: 'adv.filter.toggle',
      label: '切换高级过滤',
      keywords: ['过滤', '高级', '筛选', 'filter', 'advanced'],
      group: '视图',
      // P1（设计 1.8.2）：与 SearchBar「过滤」按钮（Icon chevron-down——原 U+25BE 字符形批 2 iter-1g 迁移）同一动作入口（toggleAdvancedFilterPanel）
      run: () => {
        toggleAdvancedFilterPanel();
      }
    },
    {
      id: 'data.backup',
      label: '备份与恢复',
      keywords: ['备份', '恢复', 'backup', '还原', '数据安全'],
      group: '动作',
      // 0.11.0 批次 4 T01（设计 1.4.5）：打开备份与恢复对话框（模态，入 overlayOpen 口径与 Esc 层序）
      run: () => {
        openBackupDialog();
      }
    },
    {
      id: 'data.import',
      label: '导入 Markdown',
      keywords: ['导入', 'import', 'markdown', '文件夹'],
      group: '动作',
      // 0.11.0 批次 4 T02（设计 1.5.4）：打开导入对话框（模态；T04 空态【导入 Markdown】按钮接线复用本动作）
      run: () => {
        openImportDialog();
      }
    },
    {
      id: 'note.exportHtml',
      label: '导出当前笔记为 HTML',
      keywords: ['导出', 'HTML', 'export', '分享', '自包含'],
      group: '动作',
      // 0.11.0 批次 4 T03（设计 1.6.3 P1）：与 ViewerEditor「⇗ 导出」按钮同一动作（守卫同构：有选中且非编辑态）
      when: () => {
        const s = store.getSnapshot();
        return s.selected !== null && !s.editing;
      },
      run: () => {
        void run(exportCurrentHtml);
      }
    },
    {
      // PDF 导出（0.14.0 批次 3 C60，OQ9 双入口之二）：与 ViewerEditor「导出 PDF」按钮同一动作；
      // when 守卫 note.exportHtml 同款（有选中且非编辑态——无选中置灰口径）；动作表 32→33
      id: 'note.exportPdf',
      label: '导出 PDF',
      keywords: ['导出', 'pdf', 'PDF', 'export'],
      group: '动作',
      when: () => {
        const s = store.getSnapshot();
        return s.selected !== null && !s.editing;
      },
      run: () => {
        void run(() => exportCurrentPdf());
      }
    },
    {
      id: 'note.reveal',
      label: '在文件夹中显示',
      keywords: ['文件夹', '定位', '资源管理器', 'reveal', '文件'],
      group: '动作',
      // 0.13.0 批次 5-2 T03（C52，OQ9 双入口）：与 ViewerEditor「在文件夹中显示」按钮同一动作；
      // when = 有选中（无选中置灰口径沿面板既有守卫机制）；失败经 run 落状态栏简体中文
      when: () => {
        const s = store.getSnapshot();
        return s.selected !== null;
      },
      run: () => {
        void run(revealNoteFile);
      }
    },
    {
      id: 'note.copyPath',
      label: '复制路径',
      keywords: ['路径', '复制', '剪贴板', '绝对路径', 'copy'],
      group: '动作',
      // 0.13.0 批次 5-2 T03（C52，OQ9 双入口）：与 ViewerEditor「复制路径」按钮同一动作；成功状态栏「已复制文件路径」
      when: () => {
        const s = store.getSnapshot();
        return s.selected !== null;
      },
      run: () => {
        void run(copyNotePath);
      }
    },
    {
      id: 'note.capture',
      label: '快速收集',
      keywords: ['收集', '碎片', '收件箱', '随手记', 'capture', 'inbox'],
      group: '动作',
      // 0.13.0 批次 5-2 T08（C44，D4）：唤起收集输入浮层（已开 no-op——openCaptureOverlay 内守卫）
      run: () => {
        openCaptureOverlay();
      }
    },
    {
      id: 'note.openInbox',
      label: '打开收件箱',
      keywords: ['收件箱', 'inbox', '打开', '碎片'],
      group: '动作',
      // 0.13.0 批次 5-2 T08（C44 P1 做）：直达 selectNote + 编辑态；未命中状态栏提示不代建
      run: () => {
        void run(openInboxNote);
      }
    },
    {
      // 创建副本（0.16.0 批次 5 T05，C82——OQ9 双入口之一）：与 ViewerEditor「创建副本」按钮同一动作；
      // when 守卫 note.exportHtml 同款（有选中且非编辑态——无选中置灰口径）；动作表 33→34
      id: 'note.duplicate',
      label: '创建副本',
      keywords: ['副本', '复制', 'duplicate', '复制笔记', '创建副本'],
      group: '动作',
      when: () => {
        const s = store.getSnapshot();
        return s.selected !== null && !s.editing;
      },
      run: () => {
        void run(duplicateCurrentNote);
      }
    },
    {
      id: 'tags.manage',
      label: '标签管理',
      keywords: ['标签', '重命名', '合并', '治理', 'tag'],
      group: '动作',
      // 0.12.0 批次 5-1 T08（设计 1.11.3）：打开标签管理对话框（模态，入 overlayOpen 口径与 Esc 层序；
      // 任务锁语义——执行中不关）
      run: () => {
        openTagManageDialog();
      }
    },
    {
      id: 'app.settings',
      label: '打开设置',
      keywords: ['设置', '配置', 'settings'],
      group: '动作',
      run: () => {
        store.set({ settingsOpen: true });
      }
    },
    {
      id: 'help.open',
      label: '快捷键帮助',
      keywords: ['快捷键', '帮助', 'shortcut', 'help', '?'],
      group: '动作',
      run: () => {
        store.set({ shortcutHelpOpen: true });
      }
    },
    {
      id: 'siyuan.push',
      label: '推送到思源',
      keywords: ['思源', '推送', 'siyuan', 'push', 'sync'],
      group: '动作',
      run: () => {
        if (!gateSiyuan()) return; // 门槛未过：状态栏提示 + 打开设置（与顶栏逐字一致）
        openSyncPanel('push', true); // 一次点击直达预检（与顶栏 P0-24 同语义）
      }
    },
    {
      id: 'siyuan.pull',
      label: '从思源拉取',
      keywords: ['思源', '拉取', 'siyuan', 'pull', 'sync'],
      group: '动作',
      run: () => {
        if (!gateSiyuan()) return;
        openSyncPanel('pull'); // 打开拉取范围勾选（与顶栏 P0-15 同语义）
      }
    }
  ];
}