/**
 * 智能文件夹模块级信号源（expert-team-25 it3 v0.33.0——探针门控降级执行 OQ-25-01 落册；
 * design §1——C-19 模块级信号源裁定承接 view-state/clip-dialog 族先例：状态直持 +
 * useSyncExternalStore 消费面 + prefs fire-and-forget best-effort 写（view-state 同口径））。
 *
 * 职责边界（store.ts 零触碰红线延续）：
 * - 文件夹列表态直持（加载 = kb.prefsGet 搭车一次性——store bootstrap 零触；写 =
 *   kb.prefsSetSmartFolders 全量替换 fire-and-forget 失败静默——best-effort 记忆语义）；
 * - 应用面 = store.set 既有过滤三元组消费（lib→store 消费合法——view-state setSplitEnabled
 *   同族先例；Sidebar 类型按钮回收站/待办退出同口径）；
 * - 命名行态 = 组件本地 state（Sidebar useState——零信号源辖）。
 */
import { useSyncExternalStore } from 'react';
import type { NoteType, SmartFolder } from '../../shared/types';
import { kb } from '../api/kb';
import { store } from '../state/store';

/** 类型徽标中文标签（Sidebar TYPE_ITEMS 同值域——summarize title 披露面） */
const TYPE_LABELS: Record<NoteType, string> = { note: '图文', link: '链接', video: '视频', music: '音乐' };

/** 过滤快照切片（store 既有过滤字段读取面——纯核入参零 store 依赖可单测） */
export interface FilterSnapshot {
  filterType: NoteType | null;
  filterTag: string | null;
  searchQuery: string;
}

/** 纯核：快照 → 文件夹三元组（id/name 生成归调用方——可测性零 IO） */
export function snapshotFromFilters(s: FilterSnapshot): Pick<SmartFolder, 'type' | 'tag' | 'query'> {
  return { type: s.filterType, tag: s.filterTag, query: s.searchQuery };
}

/** 纯核：活跃过滤判定（三元组任一非空；搜索纯空白不计——保存按钮禁用口径同源） */
export function hasActiveFilter(s: FilterSnapshot): boolean {
  return s.filterType !== null || s.filterTag !== null || s.searchQuery.trim().length > 0;
}

/** 纯核：行高亮判定（当前过滤与文件夹三元组全等——active 态） */
export function matchesActiveFilter(f: SmartFolder, s: FilterSnapshot): boolean {
  return f.type === s.filterType && f.tag === s.filterTag && f.query === s.searchQuery;
}

/** 纯核：行 title 披露文案（非空成分「 · 」连接；全空「无过滤」） */
export function summarizeFolder(f: SmartFolder): string {
  const parts: string[] = [];
  if (f.type !== null) parts.push(`类型: ${TYPE_LABELS[f.type]}`);
  if (f.tag !== null) parts.push(`标签: ${f.tag}`);
  if (f.query.length > 0) parts.push(`搜索: ${f.query}`);
  return parts.join(' · ') || '无过滤';
}

/** 纯核：构造文件夹（name trim；三元组快照拼装；id 调用方注入——单测确定性） */
export function makeSmartFolder(name: string, s: FilterSnapshot, id: string): SmartFolder {
  return { id, name: name.trim(), ...snapshotFromFilters(s) };
}

/** id 生成：crypto.randomUUID 优先，防御回退（file:// 安全上下文不确定性——随机串足够唯一） */
function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `sf-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

// ---- 信号源面（clip-dialog 体例承用；单键列表态——零任务锁零 prefill）----

interface SmartFoldersState {
  folders: SmartFolder[];
}

const INITIAL_STATE: SmartFoldersState = { folders: [] };

let current: SmartFoldersState = INITIAL_STATE;
let loaded = false;
const listeners = new Set<() => void>();

function notify(): void {
  // 快照迭代：监听器回调内再入（如退订）不破坏本次遍历（clip-dialog 同款防御）
  for (const listener of [...listeners]) {
    listener();
  }
}

function setState(next: SmartFoldersState): void {
  if (current.folders === next.folders) return;
  current = next;
  notify();
}

/** 快照读取（useSyncExternalStore getSnapshot——引用稳定：仅写入面替换） */
export function getSmartFoldersState(): SmartFoldersState {
  return current;
}

/** 订阅（Sidebar 消费——组件卸载自动退订零泄漏） */
export function subscribeSmartFolders(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** 消费面 hook（Sidebar 列表渲染 + active 高亮） */
export function useSmartFoldersState(): SmartFoldersState {
  return useSyncExternalStore(subscribeSmartFolders, getSmartFoldersState);
}

/**
 * 加载（Sidebar 挂载 useEffect 调用）：kb.prefsGet 搭车一次性（store bootstrap 零触——
 * 独立拉取一次 IPC）；loaded 前置置位并发去重；失败静默 = 空列表（best-effort——写路径
 * 不受影响；重开应用重挂重试）。
 */
export async function loadSmartFolders(): Promise<void> {
  if (loaded) return;
  loaded = true;
  try {
    const data = await kb.prefsGet();
    setState({ folders: data.smartFolders ?? [] });
  } catch {
    // 静默：加载失败 = 空列表（best-effort 记忆语义——view-state 同款）
  }
}

/** 全量写（乐观更新 + fire-and-forget 持久化——失败静默 best-effort） */
function persist(folders: SmartFolder[]): void {
  setState({ folders });
  void kb.prefsSetSmartFolders({ folders }).catch(() => undefined);
}

/** 新增（顶插——MRU 心智；name trim 空拒绝返回 false；当前过滤快照拼装） */
export function addSmartFolder(name: string, id: string = makeId()): boolean {
  const trimmed = name.trim();
  if (trimmed.length === 0) return false;
  const s = store.getSnapshot();
  const folder = makeSmartFolder(
    trimmed,
    { filterType: s.filterType, filterTag: s.filterTag, searchQuery: s.searchQuery },
    id
  );
  persist([folder, ...current.folders]);
  return true;
}

/** 删除（全量替换语义——不存在 id 幂等零漂移） */
export function removeSmartFolder(id: string): void {
  persist(current.folders.filter((f) => f.id !== id));
}

/** 应用（过滤三元组写入 + 退出回收站/待办——Sidebar 类型按钮 :75 同口径「恰一主视图」） */
export function applySmartFolder(f: SmartFolder): void {
  store.set({
    filterType: f.type,
    filterTag: f.tag,
    searchQuery: f.query,
    viewTrash: false,
    viewTodos: false,
    showCompletedTodos: false
  });
}