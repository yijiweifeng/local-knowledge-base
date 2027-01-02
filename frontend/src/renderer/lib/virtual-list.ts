/**
 * C100 大库性能——虚拟滚动窗口计算纯函数模块（v0.20.0 批 4 iter-1；system-design §1.2
 * 锁定签名逐字——computeWindow + spacer 撑开技法）：零 IPC 零 store 零 DOM 零副作用——
 * 纯函数 node 可测体例（block-embed 同族纪律；renderer/lib 层可 import shared——方向
 * 正常，反向零触碰）。
 *
 * 窗口公式（桌面推演 b4i1-desksim A1-A9 全过钉死——测试契约面 virtual-list.test.ts
 * 窗口族九例；§1.2 锁定文本逐字）：
 * - firstVisible = floor(scrollTop/rowHeight)；visibleCount = ceil(viewportHeight/rowHeight)；
 * - start = max(0, firstVisible−overscan)；end = min(itemCount, firstVisible+visibleCount+overscan)；
 * - padTop = start×rowHeight；padBottom = (itemCount−end)×rowHeight。
 *
 * spacer 撑开技法（§1.2——零绝对定位）：top/bottom padding 撑开全量高度——滚动容器
 * 原生滚动语义/滚动条/键盘翻页全保留（vs transform 平移案否决理由：绝对定位脱离文档流
 * 破坏 section 内既有布局族——list-header/EmptyState/truncation-hint 邻接面零扰动优先）。
 * 高度守恒恒等：padTop + (end−start)×rowHeight + padBottom = itemCount×rowHeight（全量
 * 高度零丢失——A9 推演钉）。
 *
 * 边界防御（测试契约面九例钉死）：空库（itemCount=0 → [0,0) 零渲染零抛错）；底部钳制
 * （end min itemCount——末端不越界）；小库截断（窗口容量大于总量 → 全量渲染）；视口
 * 小于行高（visibleCount ceil ≥1）；非整数 scrollTop（floor 语义）。越界 scrollTop 防御
 * 面登记：滚动容器原生语义 scrollTop ≤ scrollMax（浏览器钳制）——纯函数面零额外钳制
 * （§1.2 锁定公式零偏离；ItemList 接线面归施工轮承载）。
 *
 * 施工轮承载面登记（§1.2——本轮零预置零接线）：ItemList 接线增量 ≤50 行（两模式
 * section onScroll 既有挂点叠加窗口重算 + rAF 节流 + 全量数组 .slice(start, end) 渲染
 * 切片）——结构断言碰撞预检在册（item-list-search.test.ts:27 全量 .map 结构断言存在 →
 * 受控更新登记只增不改，施工轮预检清单面）；行高常量族 VIRTUAL_ROW_HEIGHT_COMPACT/
 * STANDARD/LOOSE = 施工轮 CSS 实测标定义务（§1.2 诚实设计——可变行高防御 = meta 行
 * flex-wrap 多标签行高溢出经 overscan 缓冲吸收 + 首版恒定行高假设诚实登记）。
 */
import { VIRTUAL_OVERSCAN } from '../../shared/constants';

/** 窗口计算入参（§1.2 锁定接口逐字——键名 itemHeight→rowHeight/totalItems→itemCount
 *  机械改名 D-1 登记：语义零改动；overscan 缺省 VIRTUAL_OVERSCAN=5 constants 追加段） */
export interface VirtualWindowInput {
  /** 滚动容器 scrollTop */
  scrollTop: number;
  /** 容器可视高（clientHeight——resize 观测面施工轮登记） */
  viewportHeight: number;
  /** 行高常量（密度档映射——施工轮 CSS 实测标定面） */
  rowHeight: number;
  /** 全量行数 */
  itemCount: number;
  /** 上下过扫行数（缺省 VIRTUAL_OVERSCAN=5——可变行高缓冲吸收面） */
  overscan?: number;
}

/** 窗口出参（§1.2 锁定四键——visibleCount 出参退役：有界性改以 end−start 断言承载，
 *  语义零弱化——D-1/B 受控对齐登记） */
export interface VirtualWindow {
  /** 起始索引（含——渲染切片 .slice(start, end) 数据面） */
  start: number;
  /** 结束索引（不含——末端 min(itemCount) 钳制） */
  end: number;
  /** 顶部占位高度（start×rowHeight——spacer 撑开全量高度） */
  padTop: number;
  /** 底部占位高度 ((itemCount−end)×rowHeight——spacer 撑开全量高度) */
  padBottom: number;
}

/**
 * 虚拟滚动窗口计算（§1.2 纯函数：零 DOM 零副作用）：列表项高度 × 滚动位置 → 可见窗口
 * 范围（start/end 索引 + padTop/padBottom spacer 占位）。万级行渲染压力常数级——窗口
 * 规模有界 = visibleCount + 2×overscan（EARS「列表支持万级行」数据面；overscan 缺省
 * VIRTUAL_OVERSCAN——入参显式值优先，解构缺省仅 undefined 触发）。
 */
export function computeWindow(input: VirtualWindowInput): VirtualWindow {
  const { scrollTop, viewportHeight, rowHeight, itemCount, overscan = VIRTUAL_OVERSCAN } = input;
  const firstVisible = Math.floor(scrollTop / rowHeight);
  const visibleCount = Math.ceil(viewportHeight / rowHeight);
  const start = Math.max(0, firstVisible - overscan);
  const end = Math.min(itemCount, firstVisible + visibleCount + overscan);
  return {
    start,
    end,
    padTop: start * rowHeight,
    padBottom: (itemCount - end) * rowHeight
  };
}