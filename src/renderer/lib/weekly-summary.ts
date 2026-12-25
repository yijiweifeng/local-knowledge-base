/**
 * C101 周度回顾——四计数聚合只读面（0.21.0 expert-team-21 iter-2；system-design §2.3 逐计数源诚实
 * 登记承接 + DESIGN §3.2/§3.3 数据源裁定 + batch4 §3.3/D12 收敛承接）。weekly-stats.ts 零改动消费
 * 纪律——computeWeekRange/countWeeklyActivity 既有纯核单源消费（零双源漂移；测试第 2 例双计口径对齐
 * 钉死）；「最近回顾/待办完成」两项 = weekly-stats 头注登记之「组件施工域」承载面（§3 数据源边界裁定
 * ——prefs.recent 现状计数 / todo-extract 现状聚合；本模块即该承载面落位）。
 *
 * 职责边界（test-plan §2.2 AC-04 七例契约）：
 * - created/updated：countWeeklyActivity 周窗精确计数（本周新增 = createdAt ∈ 周窗 / 本周编辑 =
 *   updatedAt ∈ 周窗——ISO 8601 周一起半开窗；NaN 零计入既有纯核语义；重叠双计 = 上周建本周改）。
 * - reviewed：prefs.recentIds 现状条数（零时间戳面——「最近回顾」词义 = 最近访问集合计数诚实口径，
 *   batch4 §3.2/D12 裁定逐字承接，非「本周回顾」；RECENT_MAX=20 上限快照——边界披露微行承载）。
 * - todoDone/todoTotal：todo-extract 聚合「完成 x / 总计 y」现状态口径（TodoItem 零完成时刻字段——
 *   边界披露微行承载，batch4 §3.7 定稿承接；无「本周」前缀 = 存量语义诚实）。
 * - 随机回顾队列入口 = view.randomReview 既有动作同信号源（commands.ts pickRandomNote——组件面
 *   buildCommandActions 消费，本模块零涉入；OQ9 双入口原则）。
 *
 * 只读红线（weekly-stats 同纪律）：聚合全程零原地改动（for…of 读取 + 计数累加；Array.length 读取）；
 * 入参数组与元素深相等保持（测试第 4 例钉死）。零新依赖（9 runtime 红线）；node 可单测（TodoItem 仅
 * type-only import——运行时零涉入；无 DOM 依赖）。
 *
 * 深化候选登记（非本批面——诚实披露）：周窗回顾/完成增量（回顾时刻侧车 = 新存储面——EARS「零新存储
 * 面」纪律否决首版，weekly-stats 头注同谱）；history 快照级编辑痕迹聚合（per-note history.list = N 次
 * IPC 热点路径纪律否决首版）；待办完成时刻字段（todo-extract 契约面零字段——现状计数裁定承接）。
 */
import type { TodoItem } from '../../shared/todo-extract';
import { computeWeekRange, countWeeklyActivity, type NoteActivityTimes } from './weekly-stats';

/** 四计数聚合输出（DESIGN §3.2 计数卡面——本周新增/本周编辑/最近回顾/待办完成 + 待办总计分母） */
export interface WeeklySummaryCounts {
  /** 本周新增（createdAt ∈ 周窗——countWeeklyActivity 单源；零值诚实呈 0） */
  created: number;
  /** 本周编辑（updatedAt ∈ 周窗——含上周建本周改重叠双计；零值诚实呈 0） */
  updated: number;
  /** 最近回顾（prefs.recentIds 现状条数——零时间戳面诚实口径；边界披露微行承载） */
  reviewed: number;
  /** 待办完成（todo-extract checked 计数——「完成 x」现状态；边界披露微行承载） */
  todoDone: number;
  /** 待办总计（todo-extract 全量——「总计 y」分母面；待办完成卡「完成 x / 总计 y」承载） */
  todoTotal: number;
}

/** 四计数聚合输入（组件施工域映射 store.notes/preferences/todo 至此扁平面——本模块零涉入 Note 全形状） */
export interface WeeklySummaryInput {
  /** 笔记时间面只读集（NoteActivityTimes——组件面 Note.meta.createdAt/updatedAt 映射；weekly-stats 同形） */
  notes: ReadonlyArray<NoteActivityTimes>;
  /** 最近访问 id 集（store.recentIds——MRU 序零时间戳；计数 = 现状条数） */
  recentIds: ReadonlyArray<string>;
  /** 待办项集（todo-extract collectTodos 产出——checked 现状态；零完成时刻字段） */
  todos: ReadonlyArray<TodoItem>;
  /** 参照时刻（缺省 = new Date()——测试可控日期注入面；周界以 now 所在自然周计算，本地时区） */
  now?: Date;
}

/**
 * 四计数聚合（只读——零写入零副作用；weekly-stats 单源消费 + 现状计数两域承载）。
 *
 * 口径（test-plan §2.2 AC-04 七例契约锁定）：
 * - created/updated = countWeeklyActivity(notes, computeWeekRange(now)) 周窗精确计数（单源零双源）；
 * - reviewed = recentIds.length 现状条数（零时间戳面——「最近回顾」词义诚实口径）；
 * - todoDone = todos 中 checked===true 计数（for…of 读取累加——零原地改动）；
 * - todoTotal = todos.length（分母面——「完成 x / 总计 y」承载）；
 * - now 缺省 new Date()（周界随计算时刻本地时区——computeWeekRange 周一锚定半开窗）。
 *
 * @param input 聚合输入（notes/recentIds/todos + 可选 now）
 * @returns 四计数对象 {created, updated, reviewed, todoDone, todoTotal}
 */
export function summarizeWeekly(input: WeeklySummaryInput): WeeklySummaryCounts {
  const range = computeWeekRange(input.now ?? new Date());
  const activity = countWeeklyActivity(input.notes, range);
  let todoDone = 0;
  for (const todo of input.todos) {
    if (todo.checked) todoDone += 1;
  }
  return {
    created: activity.created,
    updated: activity.updated,
    reviewed: input.recentIds.length,
    todoDone,
    todoTotal: input.todos.length
  };
}