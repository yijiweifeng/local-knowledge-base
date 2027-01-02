/**
 * 打字机纯核（expert-team-25 it4 v0.34.0——design §2；零 DOM 零 IO 可测）：
 * 活跃块选择 = 阅读线（滚动内容坐标）命中优先、间隙取块中心距最近（Bear focus /
 * MarkText typewriter 判据收敛——「居中」= 视口中心阅读线判据，非自动滚动居中，PRD §4 登记）。
 * 坐标换算（getBoundingClientRect 视口→内容坐标）与 classList 标记归 ViewerEditor 组件面。
 */

/** 块几何（滚动内容坐标系：top = 块顶距内容顶；height = 块高） */
export interface BlockRect {
  top: number;
  height: number;
}

/**
 * 选择活跃块索引：阅读线落在块区间 [top, top+height) 内 → 命中；全部未命中（间隙）→
 * 块中心距阅读线最近者；空表 → -1（调用方零标记）。线越界（首块前/末块后）自然落入
 * 最近中心分支——首尾块接管，无特判。
 */
export function pickActiveBlockIndex(rects: ReadonlyArray<BlockRect>, line: number): number {
  if (rects.length === 0) return -1;
  // 命中优先（文档序首个包含阅读线的块——区间不重叠前提下单调序列天然唯一）
  for (let i = 0; i < rects.length; i += 1) {
    const { top, height } = rects[i];
    if (line >= top && line < top + height) return i;
  }
  // 间隙：块中心距最近（平距取文档序先者——<= 严格小于即停）
  let best = 0;
  let bestDist = Math.abs(rects[0].top + rects[0].height / 2 - line);
  for (let i = 1; i < rects.length; i += 1) {
    const center = rects[i].top + rects[i].height / 2;
    const dist = Math.abs(center - line);
    if (dist < bestDist) {
      bestDist = dist;
      best = i;
    }
  }
  return best;
}