/**
 * 窄窗响应式断点唯一源（expert-team-28 iter-2 v0.41.0 CR-17）：
 * JS（useNarrowTier）与 CSS（global.css EOF 三档分区）同源阈值，禁双写漂移。
 * 三档可达（主窗 minWidth 960 × minHeight 600 保持，820 档否决）：
 * >1280 全三栏 / ≤1280 阅读 compact / ≤1100 列表 280 + bulk 流式 / ≤960 侧栏抽屉。
 * @media (max-width: Npx) 含界与 tierForWidth 的 <= 含界对齐。
 */
export const BREAKPOINTS = {
  /** 阅读列 compact 阈值（≤1280 收至 --layout-reader-width-compact 680px） */
  readingCompact: 1280,
  /** 列表列收窄阈值（≤1100 收至 --layout-list-width-compact 280px，bulk 流式） */
  listNarrow: 1100,
  /** 侧栏抽屉阈值（≤960 侧栏转抽屉，顶栏次级 4 钮收起） */
  drawer: 960
} as const;

export type NarrowTier = 'full' | 'compact' | 'list-narrow' | 'drawer';

/** 宽度 → 档位（含界与 CSS max-width 对齐：恰等于阈值即落入窄档） */
export function tierForWidth(width: number): NarrowTier {
  if (width > BREAKPOINTS.readingCompact) return 'full';
  if (width > BREAKPOINTS.listNarrow) return 'compact';
  if (width > BREAKPOINTS.drawer) return 'list-narrow';
  return 'drawer';
}
