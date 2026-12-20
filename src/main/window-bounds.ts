/**
 * 窗口边界钳制纯函数（0.16.0 批次 5 C79，T04，设计 D4④——主进程域，node 可单测零 DOM）。
 * 防御面（多显示器断开/DPI 缩放变化/脏配置数据）：
 * - workArea 交集钳制：超屏尺寸收窄至 workArea；坐标钳制到「窗口完整落在 workArea 内」
 *   （workArea 小于窗口时贴 workArea 原点——保证至少部分可见）；
 * - width/height 下限：minWidth/minHeight（960/600——与 BrowserWindow 配置同源）；
 * - 坐标缺失回落：不传 x/y → 返回形态省略键（Electron 默认居中——首启零回归）；
 * - 非法值防御：NaN/非有限数/非正 → width/height 回落现状默认（1280×840），坐标省略；
 * - bounds undefined（无记录）→ 现状默认 { width: 1280, height: 840 }（无 x/y = 居中）。
 */
import type { WindowBounds } from '../shared/types';

/** 现状默认窗口尺寸（main/index.ts createWindow 原固定值——首启零回归锚点） */
export const DEFAULT_WINDOW_WIDTH = 1280;
export const DEFAULT_WINDOW_HEIGHT = 840;

/** Electron screen workArea 形态（{x, y, width, height} 结构子集——可注入单测） */
export interface WorkAreaLike {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** 钳制结果（x/y 省略 = Electron 默认居中语义） */
export type ClampedWindowBounds = { x?: number; y?: number; width: number; height: number };

function isValidDimension(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

function isValidCoordinate(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/** 坐标钳制：窗口完整落在 workArea 内；workArea 不足以容纳窗口时贴原点（部分可见兜底） */
function clampCoordinate(value: number, workAreaMin: number, workAxisSize: number, windowSize: number): number {
  const max = workAreaMin + workAxisSize - windowSize;
  if (max <= workAreaMin) return workAreaMin; // 窗口 ≥ workArea → 贴原点
  return Math.min(Math.max(value, workAreaMin), max);
}

/**
 * 钳制窗口边界（纯函数）。
 * @param bounds 上次记录（undefined = 无记录 → 现状默认零回归）
 * @param workArea 目标屏幕工作区（screen.getPrimaryDisplay().workArea——多屏断开回落主屏语义由调用侧保证）
 * @param minWidth / minHeight 窗口最小尺寸下限（960/600）
 */
export function clampWindowBounds(
  bounds: WindowBounds | undefined,
  workArea: WorkAreaLike,
  minWidth: number,
  minHeight: number
): ClampedWindowBounds {
  const width = isValidDimension(bounds?.width)
    ? Math.max(minWidth, Math.min(bounds.width, workArea.width))
    : Math.max(minWidth, DEFAULT_WINDOW_WIDTH);
  const height = isValidDimension(bounds?.height)
    ? Math.max(minHeight, Math.min(bounds.height, workArea.height))
    : Math.max(minHeight, DEFAULT_WINDOW_HEIGHT);
  const result: ClampedWindowBounds = { width, height };
  // 坐标缺失/非法 → 省略（Electron 默认居中——首启零回归口径）
  if (isValidCoordinate(bounds?.x)) {
    result.x = clampCoordinate(bounds.x, workArea.x, workArea.width, width);
  }
  if (isValidCoordinate(bounds?.y)) {
    result.y = clampCoordinate(bounds.y, workArea.y, workArea.height, height);
  }
  return result;
}