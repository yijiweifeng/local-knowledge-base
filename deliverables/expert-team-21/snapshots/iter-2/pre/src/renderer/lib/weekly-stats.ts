/**
 * C101 周度回顾——只读聚合纯函数面（0.20.0 批 4 iter-3；架构师 system-design §3 锁定落位
 * renderer/lib/weekly-stats.ts）。数据源全既有只读聚合——零新存储面/零新频道/零写入零副作用
 * （EARS spec §9 L204「数据源全既有：history/prefs.recent/random-review/todo-extract，只读聚合」
 * + spec L108「C100/C101（零 IPC 或只读复用）」兑现）。
 *
 * 职责边界（测试契约权威——weekly-stats.test.ts 九例；QA「严过关」撰写角色 ≠ 写代码角色）：
 * - computeWeekRange：周界计算（周一锚定 ISO 8601 周起 / 本地时区 / 半开区间 {start, end}）——
 *   §3.1 本地日期算术先例承接（batch2 §1.4「本地日历算术只用本地构造器/getter（new Date(y,m,d)）
 *   + 时区纪律」——周窗口起点算术同族口径：本地构造器锚定 + 本地 getter 读取，零 UTC 硬算）。
 * - countWeeklyActivity：周计数聚合（本周新增 createdAt ∈ 周窗 / 本周编辑 updatedAt ∈ 周窗——
 *   §3.2 数据源边界裁定「新增/编辑 = listAll createdAt/updatedAt 周窗精确」；重叠双计口径：
 *   上周建本周改 = created 零计 + updated 计）。
 * - 空集零计数安全面（countWeeklyActivity([]) → 双零）= EmptyState 体系接入的 weekly-stats 侧
 *   数据面安全（§3.4「空态判据」的聚合侧承载；EmptyState 组件体系 + 行动引导文案 + 队列入口接线
 *   = 组件施工域 + rig 走查——test-plan §7.1，本模块零涉入）。
 *
 * 签名登记（D-1——测试头注「§3 未锁定逐字签名 = 提案承载」）：computeWeekRange(now: Date) →
 * WeekRange{start,end} + countWeeklyActivity(notes, range) → WeeklyActivityCounts{created,updated}
 * 为测试契约锁定形态（语义零改动）；§3 数据源边界裁定表「回顾计数/待办完成」映射（prefs.recent
 * 现状计数 / todo-extract 现状聚合）与随机回顾队列入口（pickRandomNote 既有动作）= 组件施工域，
 * 非本模块面（避免双源耦合——测试头注碰撞面预登记同纪律）。
 *
 * 只读红线（EARS 数据面）：聚合全程零原地改动（for…of 读取 + 计数累加，filter 语义零 mutation）；
 * 入参数组与元素深相等保持（测试第 9 例钉死）。零新依赖（9 runtime 红线）；node 可单测（无 DOM 依赖）。
 *
 * 深化候选登记（§3.2 诚实披露——非本批面）：history 快照级编辑痕迹聚合（per-note history.list =
 * N 次 IPC 热点路径纪律否决首版；主侧 .kbmeta/history readdir 聚合面预登记 batch 4+）；周窗回顾/
 * 完成增量（回顾时刻侧车 = 新存储面——EARS「零新存储面」纪律否决首版）；字数变化/标签分布/活跃日
 * 可视化（计数卡文本面定性——图表/趋势渲染批 4+ 观察池 §3.6）。
 */

/** 周窗口（半开区间——start inclusive / end exclusive；本地时区午夜锚定） */
export interface WeekRange {
  /** 本周一起点（本地 00:00——含）；ISO 8601 周起（周日属本周 back=6 回退） */
  start: Date;
  /** 下周一止点（本地 00:00——不含）；半开 end exclusive（周日 23:00 界内 / 下周一 00:30 界外） */
  end: Date;
}

/** 周计数聚合输出（§3.2 数据源边界裁定——新增/编辑周窗精确计数） */
export interface WeeklyActivityCounts {
  /** 本周新增（createdAt ∈ 周窗——店内存量数据单次遍历 O(n）） */
  created: number;
  /** 本周编辑（updatedAt ∈ 周窗——含上周建本周改重叠双计；updatedAt = 最后更新时刻既有面） */
  updated: number;
}

/** 周计数聚合输入的最小时间面（Note.meta.createdAt/updatedAt 同形——ISO 8601 UTC 串；
 *  组件施工域将 store.notes 映射至此扁平时间面，本模块零涉入 Note 全形状） */
export interface NoteActivityTimes {
  createdAt: string;
  updatedAt: string;
}

/**
 * 周界计算（周一锚定本地时区半开区间——ISO 8601 周起）。
 *
 * 口径（测试契约锁定 + §3.1 本地日期算术先例）：
 * - 周一锚定：getDay() 周日=0 回退 6 天（周日属本周）、周一=1 回退 0、周二…周六回退 1…5；
 * - 本地构造器：new Date(y, m, d) 本地午夜锚定（batch2 §1.4 时区纪律——零 UTC 硬算）；
 * - 半开区间：start = 本周一起点（含）/ end = 下周一止点（不含——end exclusive 判别力）；
 * - 跨年/跨月：setDate 负值/越界由 Date 自动进位借位（C85 跨月纪律同族）。
 *
 * @param now 参照时刻（任意本周内时刻——周界以 now 所在自然周计算）
 * @returns 半开周窗 {start: 周一 00:00 本地, end: 下周一 00:00 本地}
 */
export function computeWeekRange(now: Date): WeekRange {
  const day = now.getDay(); // 0=周日,1=周一…6=周六（本地时区 getter——§3.1 纪律）
  const back = day === 0 ? 6 : day - 1; // 周一锚定回退天数（ISO 周日属本周 back=6）
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()); // 本地午夜（零时分秒）
  start.setDate(start.getDate() - back); // 回退至本周周一（负值/越界 Date 自动借位——跨年/跨月）
  const end = new Date(start);
  end.setDate(end.getDate() + 7); // 下周一本地午夜（exclusive 止点）
  return { start, end };
}

/**
 * 周计数聚合（只读——零写入零副作用；§3.2 新增/编辑周窗精确计数）。
 *
 * 口径（测试契约锁定）：
 * - created = createdAt ∈ [start, end) 计数（本周新建；上周建界外零计）；
 * - updated = updatedAt ∈ [start, end) 计数（本周更新；上周建本周改 = created 零 + updated 计——
 *   重叠双计口径 §3.2「updatedAt = 最后更新时刻既有面」）；
 * - 半开 end exclusive：getTime() 毫秒比较（start ≤ t < end）；周日 23:00 界内 / 下周一 00:30 界外；
 * - 只读红线：for…of 读取 + 计数累加（零原地改动——入参数组与元素深相等保持）；
 * - 空集安全：[] → {created:0, updated:0}（EmptyState 接入数据面零除零抛错）；
 * - 防御：Date.parse 非法串（NaN）零计入（宽松静默——normalizeViewMode 同款纪律）。
 *
 * @param notes 笔记时间面只读集（NoteActivityTimes——组件施工域映射 store.notes.meta 至此）
 * @param range 周窗（computeWeekRange 产出）
 * @returns {created, updated} 周窗精确计数
 */
export function countWeeklyActivity(
  notes: ReadonlyArray<NoteActivityTimes>,
  range: WeekRange
): WeeklyActivityCounts {
  const startMs = range.start.getTime();
  const endMs = range.end.getTime();
  let created = 0;
  let updated = 0;
  for (const note of notes) {
    const c = Date.parse(note.createdAt);
    if (!Number.isNaN(c) && c >= startMs && c < endMs) created += 1;
    const u = Date.parse(note.updatedAt);
    if (!Number.isNaN(u) && u >= startMs && u < endMs) updated += 1;
  }
  return { created, updated };
}