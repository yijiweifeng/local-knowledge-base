/**
 * C101 周度回顾——四计数聚合只读面测试（expert-team-21 iter-2；test-plan §2.2 AC-04 七例契约权威）。
 * weekly-stats.ts 零改动消费纪律——本文件钉 weekly-summary.ts 消费面（双源对齐/空集/不可变/防御/
 * 周界集成/随机回顾入口），weekly-stats 九例受保护零触（消费面集成断言同夹具同周界——非重复钉）。
 * QA「严过关」撰写，写测试角色 ≠ 写代码角色。
 *
 * 职责（test-plan §2.2 AC-04 + spec §7 视图清单 WeeklyView 行「四计数」口径 + weekly-stats 头注登记
 * 「组件施工域三项承用」）：本周新增/本周编辑（countWeeklyActivity 周窗精确——单源消费零双源漂移）+
 * 最近回顾（prefs.recentIds 现状条数——零时间戳面诚实口径 batch4 §3.2/D12）+ 待办完成（todo-extract
 * 「完成 x / 总计 y」现状态——零完成时刻字段）+ 随机回顾队列入口（view.randomReview 既有动作同源）。
 *
 * 夹具时区纪律（weekly-stats.test 同谱承用）：计数夹具一律本地 Date 构造经 toISOString 落 ISO 串
 * （TZ 相对构造——周界与夹具同时区锚定，任意 TZ 下相对位置不变；批 3「HH:mm 本地时区」纪律族）。
 *
 * 碰撞面预登记（零测试体编辑——test-plan §5/§6 同步）：weekly-stats 九例受保护零触（本文件消费面集成
 * 断言 disjoint——同夹具双函数结果相等，非重钉周界语义）；commands.ts/WeeklyView.tsx 源码断言面 = D-1
 * 「源码断言二阶段」预授权（例6 随机回顾入口——readFile 正则，batch5 守护族同谱；零测试体编辑既有文件）。
 *
 * 红绿预期：模块未建（../weekly-summary）——本文件收集失败即红相位预期红（套件级红 + TS2307 预登记）；
 * iter-2 建件后全数参与红绿（落位即绿——施工序「源码施工先行 → 测试落码即绿」单迭代压缩，iter-1 先例
 * 同谱）。零真实网络；零真实库；零 git 操作。
 */
import { describe, it, expect } from 'vitest';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { computeWeekRange, countWeeklyActivity } from '../weekly-stats';
import { summarizeWeekly } from '../weekly-summary';

const HERE = dirname(fileURLToPath(import.meta.url));
/** src 根（src/renderer/lib/__tests__ 上溯三级——源码断言面路径基；batch5 守护族同款口径） */
const SRC = join(HERE, '..', '..', '..');

/** 本地时区夹具构造（TZ 相对——周界与夹具同时区锚定；weekly-stats.test 同款纪律） */
function localIso(year: number, month: number, day: number, hour = 10): string {
  return new Date(year, month - 1, day, hour, 0, 0).toISOString();
}

/** TodoItem 最小夹具构造（checked 现状态——todo-extract 契约面五字段形；结构 assignable TodoItem） */
function todo(checked: boolean): { noteId: string; text: string; checked: boolean; indentLevel: number; orderIndex: number } {
  return { noteId: 'n', text: 't', checked, indentLevel: 0, orderIndex: 0 };
}

describe('C101 四计数聚合（test-plan §2.2 AC-04——weekly-summary 消费面；weekly-stats 零改动单源）', () => {
  it('例1 四计数常规面：created/updated/reviewed/todoDone 逐键断言（spec §7 四计数口径 + 待办总计分母）', () => {
    const now = new Date(2026, 11, 24); // 周四——周窗 12-21（周一）~ 12-28（下周一，exclusive）
    const notes = [
      { createdAt: localIso(2026, 12, 21), updatedAt: localIso(2026, 12, 22) }, // 周一建周二改——双计
      { createdAt: localIso(2026, 12, 23), updatedAt: localIso(2026, 12, 23) }, // 周三建周三改——双计
      { createdAt: localIso(2026, 12, 18), updatedAt: localIso(2026, 12, 24) } // 上周建（界外）周四改（界内）
    ];
    const recentIds = ['a', 'b', 'c'];
    const todos = [todo(true), todo(false), todo(true), todo(false), todo(false)];
    const s = summarizeWeekly({ notes, recentIds, todos, now });
    expect(s.created, '本周新增 = createdAt ∈ 周窗 2（12-21/12-23 界内；12-18 界外）').toBe(2);
    expect(s.updated, '本周编辑 = updatedAt ∈ 周窗 3（12-22/12-23/12-24 界内——含上周建本周改）').toBe(3);
    expect(s.reviewed, '最近回顾 = recentIds 现状条数 3（零时间戳面诚实口径——非「本周回顾」）').toBe(3);
    expect(s.todoDone, '待办完成 = checked 计数 2（「完成 x」现状态）').toBe(2);
    expect(s.todoTotal, '待办总计 = 全量 5（「总计 y」分母面——完成 x / 总计 y 承载）').toBe(5);
  });

  it('例2 双计口径对齐：created/updated 与 countWeeklyActivity 同夹具同结果（零双源漂移——单源消费）', () => {
    const now = new Date(2026, 11, 24);
    const range = computeWeekRange(now);
    const notes = [
      { createdAt: localIso(2026, 12, 21), updatedAt: localIso(2026, 12, 22) }, // 界内双计
      { createdAt: localIso(2026, 12, 18), updatedAt: localIso(2026, 12, 24) } // 上周建界外 + 本周改界内
    ];
    const direct = countWeeklyActivity(notes, range);
    const viaSummary = summarizeWeekly({ notes, recentIds: [], todos: [], now });
    expect(direct, '基线自身 {created:1, updated:2}（重叠双计口径——weekly-stats.test it2 联动）').toEqual({ created: 1, updated: 2 });
    expect(viaSummary.created, 'created 双源对齐（weekly-summary 单源消费 countWeeklyActivity——零漂移）').toBe(direct.created);
    expect(viaSummary.updated, 'updated 双源对齐（同夹具同周界同结果）').toBe(direct.updated);
  });

  it('例3 空集四零：空 notes/空 recent/空 todos → 全零计数（EmptyState 数据面安全——零除零抛错）', () => {
    const s = summarizeWeekly({ notes: [], recentIds: [], todos: [], now: new Date(2026, 11, 24) });
    expect(s, '空集 = 全零（「本周还没有动静」空态词族触发条件——DESIGN §3.6 四计数全零判据数据面）').toEqual({
      created: 0,
      updated: 0,
      reviewed: 0,
      todoDone: 0,
      todoTotal: 0
    });
  });

  it('例4 只读聚合不可变：入参数组与元素深相等保持（weekly-stats.test it4 同纪律——只读聚合红线）', () => {
    const now = new Date(2026, 11, 24);
    const notes = [
      { createdAt: localIso(2026, 12, 22), updatedAt: localIso(2026, 12, 23) },
      { createdAt: localIso(2026, 12, 19), updatedAt: localIso(2026, 12, 20) }
    ];
    const recentIds = ['a', 'b'];
    const todos = [todo(true), todo(false)];
    const snapNotes = JSON.parse(JSON.stringify(notes));
    const snapRecent = JSON.parse(JSON.stringify(recentIds));
    const snapTodos = JSON.parse(JSON.stringify(todos));
    summarizeWeekly({ notes, recentIds, todos, now });
    expect(notes, 'notes 聚合后零改动（for…of 读取 + 计数累加——零原地改动）').toEqual(snapNotes);
    expect(recentIds, 'recentIds 聚合后零改动（Array.length 读取）').toEqual(snapRecent);
    expect(todos, 'todos 聚合后零改动（checked 读取累加）').toEqual(snapTodos);
  });

  it('例5 NaN/无效日期防御对齐：全无效日期零计入不抛错（countWeeklyActivity NaN 零计口径消费）', () => {
    const now = new Date(2026, 11, 24);
    const notes = [
      { createdAt: 'not-a-date', updatedAt: '' }, // Date.parse NaN——宽松静默零计入
      { createdAt: '2026-13-45', updatedAt: 'garbage' } // 月 13 越界 NaN / 非法串 NaN
    ];
    const s = summarizeWeekly({ notes, recentIds: [], todos: [], now });
    expect(s.created, '全无效 createdAt 零计入（NaN 零计——weekly-stats 现值行为联动）').toBe(0);
    expect(s.updated, '全无效 updatedAt 零计入（Date.parse NaN 宽松静默——不抛错）').toBe(0);
  });

  it('例6 随机回顾队列入口面：view.randomReview 既有动作消费 pickRandomNote 同源（源码断言——WeeklyView 零新逻辑同信号源）', async () => {
    const commands = await readFile(join(SRC, 'renderer', 'lib', 'commands.ts'), 'utf8');
    expect(commands, 'view.randomReview 动作 run 消费 pickRandomNote（commands.ts :250-257 既有——零改动回归守护）').toMatch(
      /pickRandomNote\(state\.notes, state\.selectedId\)/
    );
    const weekly = await readFile(join(SRC, 'renderer', 'components', 'WeeklyView.tsx'), 'utf8');
    expect(weekly, 'WeeklyView 随机回顾按钮复用 view.randomReview 动作 run 面（OQ9 同信号源——既有命令执行导出面落位）').toContain('view.randomReview');
    expect(weekly, 'WeeklyView 经 buildCommandActions 命令导出面消费（零新逻辑——非绕动作面直连 pickRandomNote）').toContain('buildCommandActions');
    expect(weekly, 'WeeklyView 零直接 random-review 模块耦合（同信号源动作 run 面复用——避免双源耦合误读）').not.toContain('shared/random-review');
  });

  it('例7 周窗边界对齐：computeWeekRange 消费跨年/跨月夹具（ISO 8601 周一起契约——同夹具同周界集成断言）', () => {
    // 跨年：2027-01-01（周五）→ 周一起点 2026-12-28（weekly-stats.test 周界族同源——消费面集成非重钉）
    const nyNow = new Date(2027, 0, 1);
    const nyRange = computeWeekRange(nyNow);
    expect([nyRange.start.getFullYear(), nyRange.start.getMonth(), nyRange.start.getDate()], '跨年周界起点 2026-12-28').toEqual([2026, 11, 28]);
    const nyNotes = [
      { createdAt: localIso(2026, 12, 28), updatedAt: localIso(2026, 12, 28) }, // 界内（周一起点当日）
      { createdAt: localIso(2026, 12, 27), updatedAt: localIso(2026, 12, 27) } // 界外（上周日——跨年周界前）
    ];
    const nySummary = summarizeWeekly({ notes: nyNotes, recentIds: [], todos: [], now: nyNow });
    expect(nySummary.created, '跨年周窗：12-28 界内计 1，12-27 界外零计（setDate 借位跨年正确）').toBe(1);
    // 跨月：2026-03-01（周日）→ 周一起点 2026-02-23（C85 跨月纪律同族）
    const mNow = new Date(2026, 2, 1);
    const mRange = computeWeekRange(mNow);
    expect([mRange.start.getFullYear(), mRange.start.getMonth(), mRange.start.getDate()], '跨月周界起点 2026-02-23').toEqual([2026, 1, 23]);
    const mNotes = [{ createdAt: localIso(2026, 2, 23), updatedAt: localIso(2026, 2, 23) }]; // 界内（周一起点当日）
    const mSummary = summarizeWeekly({ notes: mNotes, recentIds: [], todos: [], now: mNow });
    expect(mSummary.created, '跨月周窗：02-23 界内计 1（setDate 越界借位跨月正确）').toBe(1);
  });
});