/**
 * 窄窗档位 hook（expert-team-28 iter-2 v0.41.0 CR-17）：
 * resize 监听派生 NarrowTier（阈值唯一源 lib/breakpoints.ts）。
 * 仅供 JS 决策面消费（顶栏 4 钮收起、抽屉钮显隐、窄态 hint）；纯布局一律 CSS。
 */
import { useEffect, useState } from 'react';
import { tierForWidth, type NarrowTier } from '../lib/breakpoints';

export function useNarrowTier(): NarrowTier {
  const [tier, setTier] = useState<NarrowTier>(() => tierForWidth(window.innerWidth));
  useEffect(() => {
    const onResize = (): void => setTier(tierForWidth(window.innerWidth));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return tier;
}
