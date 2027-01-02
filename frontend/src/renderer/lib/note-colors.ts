/**
 * 笔记颜色信号源（0.35.0 expert-team-25 it5——it3 smart-folders 信号源体例镜像）：
 * 模块级 state 直持 + listeners Set + notify snapshot 迭代 + useSyncExternalStore；
 * 加载搭车 kb.prefsGet 一次性（ItemList/ViewerEditor 双消费共享单载）；写面 =
 * kb.prefsSetNoteColor 乐观更新 + fire-and-forget（失败静默 best-effort——smart-folders
 * 同口径）。store.ts 零触碰红线由信号源承载（C-19 先例族）。
 */
import { useEffect, useSyncExternalStore } from 'react';
import { kb } from '../api/kb';

/** 色键有序清单（溢出菜单组 8 项次序 = shared/constants.ts TAG_COLOR_KEYS 次序对齐） */
export const NOTE_COLOR_KEYS = ['red', 'orange', 'amber', 'green', 'sky', 'indigo', 'violet', 'pink'] as const;

/** 色键 → 中文名（design §4 verbatim 文案面） */
export const NOTE_COLOR_LABELS: Record<string, string> = {
  red: '红',
  orange: '橙',
  amber: '琥珀',
  green: '绿',
  sky: '天蓝',
  indigo: '靛',
  violet: '紫',
  pink: '粉'
};

let colors: Record<string, string> = {};
const listeners = new Set<() => void>();

function emit(): void {
  for (const fn of [...listeners]) fn();
}

function subscribe(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function getSnapshot(): Record<string, string> {
  return colors;
}

let loaded = false;

/** 搭车加载（首消费者触发 kb.prefsGet——noteColors 缺字段回落 {}；失败静默空态 best-effort） */
async function ensureLoaded(): Promise<void> {
  if (loaded) return;
  loaded = true;
  try {
    const data = await kb.prefsGet();
    colors = data.noteColors ?? {};
    emit();
  } catch {
    // 静默回落空态（best-effort——smart-folders 同口径；重载再触发不重试——克制）
  }
}

/** 订阅色表快照（useSyncExternalStore 体例——snapshot 引用稳定仅写面替换） */
export function useNoteColors(): Record<string, string> {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  useEffect(() => {
    void ensureLoaded();
  }, []);
  return snapshot;
}

/** 写面：乐观更新 + fire-and-forget（服务端 VALIDATION 拒绝静默——best-effort 口径，
 *  与 smart-folders addSmartFolder 同构；null/'' = 清除该笔记颜色） */
export function setNoteColor(id: string, color: string | null): void {
  const prev = colors;
  const next = { ...prev };
  if (color === null || color === '') delete next[id];
  else next[id] = color;
  colors = next;
  emit();
  void kb.prefsSetNoteColor(id, color).catch(() => {
    // 失败静默（best-effort——不回滚不重试；下次加载以磁盘为准）
  });
}