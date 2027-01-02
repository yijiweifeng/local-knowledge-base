/**
 * C85/C84 视图态动作绑定层模块（0.18.0 批 2；ADR-003 三档表「跨组件瞬态共享（同窗口）」档 +
 * prefs 频道「跨会话持久」档两级组合）：模块级信号源（viewMode/dbSubView）+ useSyncExternalStore
 * 订阅族（lib/summary-state.ts 先例同族）+ prefs:setViewState 写（fire-and-forget best-effort）。
 *
 * 导入纪律：本模块属「动作绑定层」同族（shortcut-table.ts:38-41 头注惯例——允许 import store/kb，
 * 不得 import 组件）；该惯例由 shortcut-table 单点扩为模块族（ADR-003 登记）。store.ts 零触碰红线
 * 延续——本模块仅经 store.set 做覆盖层互斥收敛（动作语义收敛非共享状态面触碰，ADR-003 动作层受控
 * 增项面第二例）。
 *
 * 数据流：分段控件/命令面板 view.calendar → setViewMode 编排单点 → 模块态变更 + 互斥收敛 + prefs 写
 * （fire-and-forget）；应用启动 prefsGet 拆包 → recordViewStateSlice 记录面（api/kb.ts 搭车，store
 * 零涉入——summary-state recordNoteListSummary 同款拆包记录面）。浏览月份/选中日期为组件本地瞬态
 * 不落盘（uiux §5.4 纯 UI 瞬态档——本模块不涉，CalendarView 组件本地态承载）。
 *
 * iter-4 split 切片增量（0.21.0 expert-team-21——R13 断链修复，system-design §4.4 编排/写面 +
 * 启动快照）：ViewStateSlice += split（启动快照面——recordViewStateSlice 拆包读齐；消费面 =
 * 镜像同步源非反应面）；setSplitEnabled 编排单点（tab-state 信号源壳镜像写 + prefs fire-and-forget
 * 持久双面板——setViewMode :75-80 先例逐字同构；commands.ts view.split 动作 + TabBar 条尾按钮
 * 双入口同信号源 OQ9）。lib→lib import 方向合法（view-state 头注 :6-9「允许 import store/kb 禁
 * import 组件」——lib 间 import 无禁面；零循环：tab-state 零 view-state import）。反应式消费面
 * 唯一 = useTabState().split（App 右区容器唯一订阅点——双反应源分歧风险面消除纪律 §4.4）。
 */
import { useSyncExternalStore } from 'react';
import type { DbSubView, ListViewMode } from '../../shared/types';
import { kb } from '../api/kb';
import { store } from '../state/store';
import type { TabSplitState } from './tab-state';
import { setSplitInSession } from './tab-state';

/** 视图态切片（viewMode + dbSubView + split——C85/C84 共用 prefs:setViewState 单频道两字段；
 *  split = iter-4 R13 断链修复增量 §4.4 启动快照面） */
export interface ViewStateSlice {
  /** 列表视图模式（list/calendar/database；缺省 list = 现状列表视图零回归） */
  viewMode: ListViewMode;
  /** 数据库子视图（table/board；缺省 table——C84 表格/看板子视图缺省表格） */
  dbSubView: DbSubView;
  /** 分屏布局启动快照（iter-4——§4.4：消费面 = 启动快照读取（App 挂载镜像同步源）；反应式消费面
   *  唯一 = useTabState().split（双反应源分歧风险面消除——单一订阅点纪律）；形 = TabSplitState
   *  同型引用（lib→lib 合法零新类型面） */
  split: TabSplitState;
}

/** 默认切片（零键增量惯例：键缺失 = list/table——prefs 服务端 normalize 同款口径） */
const DEFAULT_VIEW_MODE: ListViewMode = 'list';
const DEFAULT_DB_SUB_VIEW: DbSubView = 'table';

/** 模块级当前切片（引用稳定：仅写入时整体替换——useSyncExternalStore getSnapshot 要求；
 *  split 缺省 {enabled:false, ratio:0.5}——§2.4 零键增量惯例；0.5 = SPLIT_RATIO_DEFAULT 同口径
 *  副本（tab-state 模块私有界值零 export 触碰纯核面——prefs-service normalizeSplit 族同口径
 *  副本先例族同纪律） */
let current: ViewStateSlice = { viewMode: DEFAULT_VIEW_MODE, dbSubView: DEFAULT_DB_SUB_VIEW, split: { enabled: false, ratio: 0.5 } };
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

/** 快照读取（useSyncExternalStore getSnapshot——引用稳定：仅写入面替换） */
export function getViewState(): ViewStateSlice {
  return current;
}

/** 订阅（useSyncExternalStore subscribe——组件卸载自动退订零泄漏，summary-state 同款） */
export function subscribeViewState(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * 记录面（api/kb.ts prefsGet 拆包搭车）：prefs viewState 切片全量替换——缺键/旧形状信封回落默认
 * （零键增量——recordNoteListSummary 同款拆包记录面，store 零涉入）。启动装载持久视图态 → 分段控件
 * 激活态与背景视图实时一致（免重启）。split 拆包读齐（iter-4 R13——§4.4 启动快照面）：缺键/旧
 * 形状 = 默认 {enabled:false, ratio:0.5}（?? 现值行为同口径承接）；在位 = 透传（主侧
 * normalizeSplitFromDisk 值域权威——渲染层零重复 normalize，ADR-003 档二纪律）。
 */
export function recordViewStateSlice(
  viewState: { viewMode?: ListViewMode; dbSubView?: DbSubView; split?: { enabled?: boolean; ratio?: number } } | undefined
): void {
  current = {
    viewMode: viewState?.viewMode ?? DEFAULT_VIEW_MODE,
    dbSubView: viewState?.dbSubView ?? DEFAULT_DB_SUB_VIEW,
    split: {
      enabled: viewState?.split?.enabled ?? false,
      ratio: viewState?.split?.ratio ?? 0.5 // 键缺失 = 默认（SPLIT_RATIO_DEFAULT 同口径副本——见 current 初值注）
    }
  };
  notify();
}

/**
 * setViewMode 编排单点（DESIGN §1.1/§1.3；commands.ts view.calendar + list-header 分段控件双入口
 * 同信号源——OQ9 双入口原则防行为分叉）：模块态变更 + 互斥收敛（store.set({viewTrash:false,
 * viewTodos:false})——覆盖层互斥「任一时刻恰一主视图」，view.trash 先例同族）+ prefs:setViewState
 * 写 fire-and-forget best-effort（静默 catch——setMediaState 调用面先例：失败非阻塞，本地态已生效）。
 */
export function setViewMode(mode: ListViewMode): void {
  current = { ...current, viewMode: mode };
  notify();
  store.set({ viewTrash: false, viewTodos: false }); // 覆盖层互斥收敛（进入日历/数据库退出回收站/待办）
  void kb.prefsSetViewState({ viewMode: mode }).catch(() => undefined); // fire-and-forget best-effort
}

/**
 * setDbSubView 编排单点（C84 表格/看板子视图——§2.1 同频道持久化）：模块态变更 + prefs 写
 * fire-and-forget（dbSubView 不涉覆盖层互斥——数据库视图内子视图切换）。
 */
export function setDbSubView(sub: DbSubView): void {
  current = { ...current, dbSubView: sub };
  notify();
  void kb.prefsSetViewState({ dbSubView: sub }).catch(() => undefined);
}

/**
 * setSplitEnabled 编排单点（iter-4 R13 修复面——system-design §4.4 编排/写面；commands.ts
 * view.split 动作 + TabBar 条尾按钮双入口同信号源——OQ9 双入口原则防行为分叉）：tab-state 信号源
 * 壳 setSplit 纯核调用（会话镜像写 + notify——反应式消费唯一面，normalize/clamp 纯核承接）+
 * prefs:setViewState({split}) fire-and-forget best-effort（持久化——setViewMode 本地状态 + prefs
 * 持久双面板点先例逐字同构；静默 catch 失败非阻塞本地态已生效——C94 同族「即切即存零确认
 * 可逆非破坏」口径承接）。ViewStateSlice.split 不回写 = 启动快照面语义（§4.4：消费面 = 镜像
 * 同步源，启动一次性同步后会话镜像 = 运行真值——双反应源分歧零面）。
 */
export function setSplitEnabled(patch: { enabled?: boolean; ratio?: number }): void {
  setSplitInSession(patch); // 会话镜像写 + notify（tab-state 壳——纯核 setSplit 部分合并语义承接）
  void kb.prefsSetViewState({ split: patch }).catch(() => undefined); // fire-and-forget best-effort（setViewMode 同款）
}

/** 消费面 hook（ItemList 日历分支/CalendarView/分段控件——引用稳定快照 + 自动退订） */
export function useViewState(): ViewStateSlice {
  return useSyncExternalStore(subscribeViewState, getViewState);
}