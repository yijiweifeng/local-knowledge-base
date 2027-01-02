/**
 * 分屏把手拖拽纯函数核（expert-team-29 iter-2 v0.43.0 CR-30，DECISION-LOG 裁定 4/5）：
 * 指针 x → ratio 线性换算 + 键盘步进叠加。零 clamp 纪律——clamp [0.2, 0.8] 归
 * tab-state setSplit 纯核（界值常量模块私有零 export），拖拽层不自写 clamp
 * （E33 源码守卫：本文件与把手组件零界值常量 import）；非法输入统一回落 0.5
 * （= 缺省界值同值，与 setSplit 非有限回落语义对齐）。
 */

/** 指针 x → ratio 线性换算：(clientX - rectLeft) / rectWidth，零 clamp（越界输出合法，
 *  clamp 归 setSplit 纯核）；rect 无效（width ≤0 / 非有限）回落 0.5 */
export function ratioFromPointerX(clientX: number, rectLeft: number, rectWidth: number): number {
  if (!Number.isFinite(rectWidth) || rectWidth <= 0) return 0.5;
  return (clientX - rectLeft) / rectWidth;
}

/** 键盘步进叠加：current + delta（负 delta 合法——左移/收窄）；current 非有限回落 0.5 */
export function stepRatio(current: number, delta: number): number {
  if (!Number.isFinite(current)) return 0.5;
  return current + delta;
}

/** 键盘微调步长常量（E36 裁定 5）：Arrow ±0.02 / Shift ±0.10 */
export const KEY_STEP = 0.02;
export const KEY_STEP_COARSE = 0.1;

/** 键盘端点（E36）：Home → 0.2 / End → 0.8（= clamp 界值同值字面量——零 import
 *  纯核界值常量，E33 纪律；越界叠加由 setSplit 纯核 clamp 承接） */
export const KEY_HOME_RATIO = 0.2;
export const KEY_END_RATIO = 0.8;