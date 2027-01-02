/**
 * 分屏拖拽纯函数核守卫（expert-team-29 iter-2 v0.43.0 CR-30，test-plan E31/E32/E36 常量面）：
 * ratioFromPointerX 线性换算零 clamp（clamp 归 setSplit 纯核——E33）+ 非法输入回落 0.5 +
 * stepRatio 步进叠加（负 delta 合法）。E33 setSplit clamp [0.2,0.8] / 非有限回落既有
 * tab-state 测试承载零回归，本文件只钉拖拽层纯函数。
 */
import { describe, expect, it } from 'vitest';
import {
  KEY_END_RATIO,
  KEY_HOME_RATIO,
  KEY_STEP,
  KEY_STEP_COARSE,
  ratioFromPointerX,
  stepRatio,
} from '../split-drag';

describe('ratioFromPointerX（E31/E32）', () => {
  it('正常换算 (clientX-rectLeft)/rectWidth 零 clamp（越界不截断——clamp 归 setSplit 纯核）', () => {
    expect(ratioFromPointerX(550, 100, 1000)).toBeCloseTo(0.45, 10);
    expect(ratioFromPointerX(0, 100, 1000)).toBeCloseTo(-0.1, 10); // 负 ratio 零 clamp
    expect(ratioFromPointerX(1200, 100, 1000)).toBeCloseTo(1.1, 10); // >1 零 clamp
  });

  it('rectWidth ≤0 / 非有限回落 0.5', () => {
    expect(ratioFromPointerX(500, 0, 0)).toBe(0.5);
    expect(ratioFromPointerX(500, 0, -100)).toBe(0.5);
    expect(ratioFromPointerX(500, 0, NaN)).toBe(0.5);
    expect(ratioFromPointerX(500, 0, Infinity)).toBe(0.5);
  });

  it('E32 rectLeft/rectWidth 任意组合 + 有限 clientX → 输出有限数', () => {
    for (const left of [-500, 0, 100, 1920]) {
      for (const width of [1, 375, 1000, 4096]) {
        expect(Number.isFinite(ratioFromPointerX(640, left, width)), `left=${left} width=${width}`).toBe(true);
      }
    }
  });
});

describe('stepRatio（E31/E32）', () => {
  it('delta 叠加；负 delta 合法（零 clamp——收窄方向自由）', () => {
    expect(stepRatio(0.5, 0.02)).toBeCloseTo(0.52, 10);
    expect(stepRatio(0.5, -0.1)).toBeCloseTo(0.4, 10);
    expect(stepRatio(0.2, -0.02)).toBeCloseTo(0.18, 10); // 越下界零截断（clamp 归 setSplit）
  });

  it('current 非有限回落 0.5', () => {
    expect(stepRatio(NaN, 0.02)).toBe(0.5);
    expect(stepRatio(Infinity, 0.02)).toBe(0.5);
    expect(stepRatio(-Infinity, -0.02)).toBe(0.5);
  });
});

describe('键盘步长常量（E36 裁定 5）', () => {
  it('Arrow ±0.02 / Shift ±0.10 / Home 0.2 / End 0.8（界值同值字面量——零 SPLIT_RATIO_* import）', () => {
    expect(KEY_STEP).toBe(0.02);
    expect(KEY_STEP_COARSE).toBe(0.1);
    expect(KEY_HOME_RATIO).toBe(0.2);
    expect(KEY_END_RATIO).toBe(0.8);
  });
});