/**
 * C92 摘要载荷切片 observable（0.17.0 批次 1——store.ts 零触碰纪律下的共享面）。
 *
 * 架构口径（system-design §5.3「渲染层 api/kb.ts 拆包」×任务书红线「store.ts 零触碰」）：
 * note:list 载荷扩展（autoSummaries/summaryGen）由 api/kb.ts 拆包时记录于本模块级信号源；
 * 组件经 useSummaryViewState 订阅消费（ItemList 列表卡数据源链 / ViewerEditor 详情摘要行 /
 * StatusBar 指示位）。C83 attributes-toggle / C88 related-panel 组件本地瞬态先例同族
 * （store 切片之外的共享面惯例——组件签名零改动、App.tsx 零 props 下钻）。
 *
 * 数据流：refreshNotes（store 既有）→ kb.listNotes 拆包 → 记录面全量替换（listAll 为
 * 单一事实源）；kb.readNote → 详情路径单条目覆盖（读侧 mtime 兜底产出——较列装载新，
 * 覆盖重算写回窗口期）。零新增 IPC 零新增拉取路径（既有两调用面搭车）。
 */
import { useSyncExternalStore } from 'react';
import type { AutoSummaryEntry } from '../../shared/ipc';

/** 摘要展示切片（note:list 载荷 autoSummaries/summaryGen 的记录面形态） */
export interface SummaryViewState {
  /** key = noteId；仅有效缓存条目（降级条目 text='' 同携——渲染层显示链判定消费 §5.3） */
  autoSummaries: Record<string, AutoSummaryEntry>;
  /** 首算进度（null = 调度器空闲——状态栏指示位条件渲染卸载即自清 §5.5 加载态） */
  summaryGen: { done: number; total: number } | null;
}

/** 初始空切片（bootstrap 前/旧形状信封记录后——消费面回落链天然零回归） */
let current: SummaryViewState = { autoSummaries: {}, summaryGen: null };
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

/** 快照读取（useSyncExternalStore getSnapshot——引用稳定：仅记录面替换） */
export function getSummaryViewState(): SummaryViewState {
  return current;
}

/** 订阅（useSyncExternalStore subscribe——组件卸载自动退订零泄漏） */
export function subscribeSummaryView(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** 记录面（api/kb.ts listNotes 拆包）：note:list 载荷切片全量替换——旧形状信封
 *  （既有测试 mock 登记面）以空参记录 = 空切片回落，行为零回归 */
export function recordNoteListSummary(payload: {
  autoSummaries?: Record<string, AutoSummaryEntry>;
  summaryGen?: { done: number; total: number } | null;
}): void {
  current = {
    autoSummaries: payload.autoSummaries ?? {},
    summaryGen: payload.summaryGen ?? null
  };
  notify();
}

/** 记录面（api/kb.ts readNote）：详情路径单条目覆盖——null = 删除单条目
 *  （失效/重算失败：陈旧摘要零呈报，显示链回落）；旧形状信封（无 autoSummary 键）
 *  调用方不进本面（缺键零记录——mock 登记面回归零） */
export function recordNoteReadSummary(noteId: string, entry: AutoSummaryEntry | null): void {
  const next: Record<string, AutoSummaryEntry> = { ...current.autoSummaries };
  if (entry === null) delete next[noteId];
  else next[noteId] = entry;
  current = { ...current, autoSummaries: next };
  notify();
}

/** 消费面 hook（ItemList/ViewerEditor/StatusBar——引用稳定快照 + 自动退订） */
export function useSummaryViewState(): SummaryViewState {
  return useSyncExternalStore(subscribeSummaryView, getSummaryViewState);
}