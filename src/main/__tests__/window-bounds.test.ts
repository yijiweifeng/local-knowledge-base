/**
 * clampWindowBounds 纯函数单测（0.16.0 批次 5 C79，T04，设计 D4④/§1.7——全形态钉死）：
 * 正常值透传 / undefined 无记录回落现状默认（首启零回归）/ 超屏尺寸收窄 / 负坐标与越界钳制 /
 * 多屏 workArea 偏移 / 坐标缺失省略（Electron 居中语义）/ 最小尺寸下限 / NaN 与非正非法防御 /
 * workArea 小于窗口贴原点兜底。
 * 分支来源口径（batch2 P3-2 纪律）：首启默认/常规恢复/钳制/下限以返回 bounds 逐字段断言区分归属。
 */
import { describe, it, expect } from 'vitest';
import { clampWindowBounds, DEFAULT_WINDOW_WIDTH, DEFAULT_WINDOW_HEIGHT, type WorkAreaLike } from '../window-bounds';

/** 主屏 workArea 夹具（1920×1080 常见桌面） */
const PRIMARY: WorkAreaLike = { x: 0, y: 0, width: 1920, height: 1080 };
const MIN_W = 960;
const MIN_H = 600;

describe('clampWindowBounds（C79 窗口边界钳制）', () => {
  it('常量锚点：现状默认 1280×840（createWindow 原固定值零回归）', () => {
    expect(DEFAULT_WINDOW_WIDTH).toBe(1280);
    expect(DEFAULT_WINDOW_HEIGHT).toBe(840);
  });

  it('无记录（undefined）→ 现状默认 1280×840 且无 x/y（Electron 默认居中——首启零回归）', () => {
    expect(clampWindowBounds(undefined, PRIMARY, MIN_W, MIN_H)).toEqual({ width: 1280, height: 840 });
  });

  it('正常值（workArea 内完整落位）→ 原样透传', () => {
    expect(clampWindowBounds({ x: 100, y: 50, width: 1280, height: 800 }, PRIMARY, MIN_W, MIN_H)).toEqual({
      x: 100,
      y: 50,
      width: 1280,
      height: 800
    });
  });

  it('超屏尺寸收窄至 workArea；下限优先（收窄后仍 ≥ minWidth/minHeight）', () => {
    // 宽 3000 > 1920 → 1920；高 2000 > 1080 → 1080
    expect(clampWindowBounds({ width: 3000, height: 2000 }, PRIMARY, MIN_W, MIN_H)).toEqual({ width: 1920, height: 1080 });
    // 宽 500 < 960 → 下限 960
    expect(clampWindowBounds({ width: 500, height: 300 }, PRIMARY, MIN_W, MIN_H)).toEqual({ width: 960, height: 600 });
  });

  it('负坐标与越界坐标 → 钳制到「窗口完整落在 workArea 内」', () => {
    // x = -200 → 0（贴左缘）
    expect(clampWindowBounds({ x: -200, y: -100, width: 1280, height: 800 }, PRIMARY, MIN_W, MIN_H).x).toBe(0);
    expect(clampWindowBounds({ x: -200, y: -100, width: 1280, height: 800 }, PRIMARY, MIN_W, MIN_H).y).toBe(0);
    // x = 1800 → 1920-1280 = 640（贴右缘）
    expect(clampWindowBounds({ x: 1800, y: 0, width: 1280, height: 800 }, PRIMARY, MIN_W, MIN_H).x).toBe(640);
    // 右下双越界 → 双贴缘
    expect(clampWindowBounds({ x: 5000, y: 5000, width: 1280, height: 800 }, PRIMARY, MIN_W, MIN_H)).toEqual({
      x: 640,
      y: 280,
      width: 1280,
      height: 800
    });
  });

  it('多屏 workArea 偏移（副屏 x=1920）→ 坐标在偏移 workArea 内钳制', () => {
    const SECONDARY: WorkAreaLike = { x: 1920, y: 0, width: 1920, height: 1080 };
    expect(clampWindowBounds({ x: 1920, y: 0, width: 1280, height: 800 }, SECONDARY, MIN_W, MIN_H)).toEqual({
      x: 1920,
      y: 0,
      width: 1280,
      height: 800
    });
    expect(clampWindowBounds({ x: 300, y: 0, width: 1280, height: 800 }, SECONDARY, MIN_W, MIN_H).x).toBe(1920); // 主屏残留坐标 → 副屏贴左缘
  });

  it('坐标缺失（仅 width/height）→ x/y 键省略（Electron 默认居中语义保留）', () => {
    const r = clampWindowBounds({ width: 1000, height: 700 }, PRIMARY, MIN_W, MIN_H);
    expect(r).toEqual({ width: 1000, height: 700 });
    expect('x' in r).toBe(false);
    expect('y' in r).toBe(false);
  });

  it('非法值防御：width/height NaN/非正/字符串 → 回落现状默认；坐标 NaN → 省略', () => {
    expect(clampWindowBounds({ width: NaN, height: 800 }, PRIMARY, MIN_W, MIN_H)).toEqual({ width: 1280, height: 800 });
    expect(clampWindowBounds({ width: -100, height: 0 }, PRIMARY, MIN_W, MIN_H)).toEqual({ width: 1280, height: 840 }); // 非正 → 回落默认
    expect(clampWindowBounds({ width: 500.5, height: 700 }, PRIMARY, MIN_W, MIN_H)).toEqual({ width: 960, height: 700 }); // 小数宽容（正数即合法——下限钳制 960 兜底）
    expect(clampWindowBounds({ x: NaN, y: Infinity, width: 1200, height: 800 }, PRIMARY, MIN_W, MIN_H)).toEqual({
      width: 1200,
      height: 800
    });
    expect(clampWindowBounds({ x: '300' as unknown as number, width: 1200, height: 800 }, PRIMARY, MIN_W, MIN_H)).toEqual({
      width: 1200,
      height: 800
    });
  });

  it('workArea 小于窗口（最小尺寸下限场景）→ 坐标贴 workArea 原点（部分可见兜底）', () => {
    const TINY: WorkAreaLike = { x: 10, y: 20, width: 800, height: 500 };
    expect(clampWindowBounds({ x: 500, y: 400, width: 960, height: 600 }, TINY, MIN_W, MIN_H)).toEqual({
      x: 10,
      y: 20,
      width: 960,
      height: 600
    });
  });
});