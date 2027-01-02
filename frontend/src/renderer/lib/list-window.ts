/**
 * C120 ItemList 行窗口化——编排层纯函数（0.21.0 expert-team-21 iter-5；system-design §5.3
 * 统一索引空间单窗口口径：[置顶(0..P-1), 余量(P..P+R-1)]；落位 = test-plan D-1 #6 + §5.3
 * ——lib/list-window.ts 与 virtual-list.ts 同族纪律：纯函数 node 可测体例、零 IPC 零 store
 * 零 DOM、测试同族钉死）：
 * - computeWindow 纯核心零改动消费（virtual-list.test 16 例保护面——窗口算术不重复造轮
 *   不重复钉死；本层只做统一索引空间 → 两组切片映射 + 置顶标题行常量偏移 + spacer 透传）；
 * - 置顶组恒顶 + 组内排序对齐：统一索引 < P → pinnedNotes[idx]；≥ P → restNotes[idx−P]
 *   （P 偏移映射——两分支同谱：搜索分支 P=0 退化面 computeWindow 原始 pad 透传）；
 * - spacer 纪律（batch4 C100 视觉零差异契约逐字承接）：总高容器 = padTop spacer + 窗口行
 *   + padBottom spacer——零绝对定位零负 margin；padTop = computeWindow 透传 + (start>0 &&
 *   P>0 时置顶标题行高 H_TITLE 常量偏移)；padBottom 纯透传；
 * - 常量族消费面：VIRTUAL_PIN_TITLE_HEIGHT（constants 施工轮承载段落位，行高常量族同批
 *   rig 实测标定义务——估算值仅参考实测为准，ITERATION-NOTES 登记）。
 */
import type { VirtualWindow } from './virtual-list';

/** 行窗口布局（统一索引空间消费产物——ItemList 渲染面直挂；range 为 [起, 止) 半开区间，
 *  可直接 slice 消费——零越界防御归 computeWindow 钳制面） */
export interface RowWindowLayout {
  /** 置顶标题行是否随窗口渲染（start===0 && P>0——窗口含首行且存在置顶组；start>0 时标题
   *  行空间经 padTop H_TITLE 偏移吸收零跳动） */
  showPinTitle: boolean;
  /** 顶部 spacer 高度 px（computeWindow padTop 透传 + 置顶标题行常量偏移面） */
  padTop: number;
  /** 底部 spacer 高度 px（computeWindow padBottom 纯透传——零绝对定位纪律） */
  padBottom: number;
  /** 置顶组渲染切片 [起, 止)（pinnedNotes 索引空间——恒顶：start<P 时含 [start, min(end,P))） */
  pinnedRange: readonly [number, number];
  /** 余量组渲染切片 [起, 止)（restNotes 索引空间 = 统一索引 − P 偏移映射；P=0 退化面
   *  restNotes 即全量同谱零特判） */
  restRange: readonly [number, number];
}

/**
 * 统一索引空间 → 行窗口布局编排（纯函数零组件闭包；垃圾入参防御 virtual-list 同族——
 * 负值钳制零抛错）。win = computeWindow 产物（统一索引空间 [start, end) 窗口 + pad 透传）；
 * pinCount = 置顶组行数 P（0 = 搜索分支/无置顶退化面）；titleHeight = 置顶标题行高常量
 * （VIRTUAL_PIN_TITLE_HEIGHT——start>0 && P>0 时 padTop 偏移吸收标题行空间）。
 */
export function layoutRowWindow(win: VirtualWindow, pinCount: number, titleHeight: number): RowWindowLayout {
  const p = Math.max(0, Math.floor(pinCount));
  const h = Math.max(0, Math.floor(titleHeight));
  // 置顶组切片：[min(start, P), min(end, P))——start≥P 时置顶组全在窗外 [P,P) 空切片零渲染
  const pinnedTo = Math.min(win.end, p);
  const pinnedFrom = Math.min(win.start, pinnedTo);
  // 余量组切片：统一索引 ≥P 部分减 P 偏移映射回 restNotes 索引空间
  const restFrom = Math.max(win.start - p, 0);
  const restTo = Math.max(win.end - p, 0);
  // 置顶标题行偏移：窗口含首行（start=0）且 P>0 → 标题行随窗口原生渲染；start>0 && P>0 →
  // 标题行在窗外，其空间经 padTop 偏移吸收（否则窗口行起点错位标题行高 → 视觉跳动）
  const titleOffset = win.start > 0 && p > 0 ? h : 0;
  return {
    showPinTitle: win.start === 0 && p > 0,
    padTop: win.padTop + titleOffset,
    padBottom: win.padBottom,
    pinnedRange: [pinnedFrom, pinnedTo],
    restRange: [restFrom, restTo],
  };
}