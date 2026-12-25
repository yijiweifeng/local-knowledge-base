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
 */
import { useSyncExternalStore } from 'react';
import type { DbSubView, ListViewMode } from '../../shared/types';
import { kb } from '../api/kb';
import { store } from '../state/store';

/** 视图态切片（viewMode + dbSubView——C85/C84 共用 prefs:setViewState 单频道两字段） */
export interface ViewStateSlice {
  /** 列表视图模式（list/calendar/database；缺省 list = 现状列表视图零回归） */
  viewMode: ListViewMode;
  /** 数据库子视图（table/board；缺省 table——C84 表格/看板子视图缺省表格） */
  dbSubView: DbSubView;
}

/** 默认切片（零键增量惯例：键缺失 = list/table——prefs 服务端 normalize 同款口径） */
const DEFAULT_VIEW_MODE: ListViewMode = 'list';
const DEFAULT_DB_SUB_VIEW: DbSubView = 'table';

/** 模块级当前切片（引用稳定：仅写入时整体替换——useSyncExternalStore getSnapshot 要求） */
let current: ViewStateSlice = { viewMode: DEFAULT_VIEW_MODE, dbSubView: DEFAULT_DB_SUB_VIEW };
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
 * 激活态与背景视图实时一致（免重启）。
 */
export function recordViewStateSlice(
  viewState: { viewMode?: ListViewMode; dbSubView?: DbSubView } | undefined
): void {
  current = {
    viewMode: viewState?.viewMode ?? DEFAULT_VIEW_MODE,
    dbSubView: viewState?.dbSubView ?? DEFAULT_DB_SUB_VIEW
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

/** 消费面 hook（ItemList 日历分支/CalendarView/分段控件——引用稳定快照 + 自动退订） */
export function useViewState(): ViewStateSlice {
  return useSyncExternalStore(subscribeViewState, getViewState);
}