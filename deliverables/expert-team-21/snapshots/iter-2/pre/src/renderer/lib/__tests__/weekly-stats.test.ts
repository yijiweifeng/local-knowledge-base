/**
 * C101 周度回顾视图——renderer/lib/weekly-stats.ts 只读聚合纯函数面测试先写（受控更新对齐版；v0.20.0
 * 批 4 第二十一枚受控面）。原 weekly-review.test.ts 改址 weekly-stats.test.ts：模块改址
 * renderer/lib/weekly-stats.ts（架构师 system-design §3 锁定——聚合纯函数；ListViewMode += 'weekly'
 * 值域扩展零 bump §2.4 裁定理由③）。QA「严过关」撰写，写测试角色 ≠ 写代码角色。
 *
 * 受控更新对齐要点（任务书 A/H 清单；头注自证口径「机械改址，语义零改动」）：
 * - A 模块改址：../weekly-stats（原 ../weekly-review）；函数名 computeWeekRange/countWeeklyActivity
 *   设计面未锁定 = 保留并登记（D-1：施工轮锁定签名后机械改址，语义零改动）。
 * - H 语义两线已对齐零改动（任务书清单）：周界周一锚定半开区间/重叠双计/空集/不可变例逐字保留——
 *   本批仅模块改址，零断言弱化零期望值漂移（周界语义碰撞面零触——任务书零触面清单「周界语义」逐字零动）。
 * - 桌面推演复核（b4p2r-desksim 周界族承 b4p2-desksim C0-C7 已验——TZ=GMT+0800 周一锚定/跨年/跨月实算）。
 *
 * 职责（EARS 回溯 spec.md §9 行 204 C101 + 架构师 §3 数据源边界裁定）：
 * - 「When 进入周度回顾视图，系统必须展示本周新增/编辑/回顾计数+待办完成+随机回顾队列入口（数据源全
 *   既有：history/prefs.recent/random-review/todo-extract，只读聚合）」——周界计算（computeWeekRange
 *   周一锚定/跨年/跨月/边界）+ 周计数聚合（countWeeklyActivity 新增/编辑）本文件承载；「回顾计数/待办
 *   完成」数据源映射（§3 数据源边界裁定——新增/编辑 = listAll createdAt/updatedAt 周窗精确；回顾 =
 *   prefs.recent/random-review 族）与队列入口接线 = 组件施工域 + rig（缺口 test-plan §7.1）。
 * - 「空态必须接 EmptyState 体系并给行动引导」——EmptyState 组件体系与行动引导文案 = rig 走查（§7.1）；
 *   本批钉空集零计数安全面（countWeeklyActivity([]) 双零）。
 *
 * 契约（QA 提案口径——D-1：设计锁定文本与本案冲突时断言机械改址/改名，语义零改动）：
 * - 模块落位锁定：renderer/lib/weekly-stats.ts（§3——聚合纯函数；输入 notes/recent/todos → 输出计数对象，
 *   零新存储零新频道声明 §108 兑现）。函数签名提案 computeWeekRange(now: Date) → {start: Date; end: Date}
 *   + countWeeklyActivity(notes, range) → {created, updated}（§3 未锁定逐字签名——D-1 登记）。
 * - 周界口径：周一锚定（ISO 8601 周起）本地时区；半开区间 {start: 周一 00:00 本地, end: 下周一 00:00 本地}
 *   （end exclusive——周日 23:00 界内/下周一 00:30 界外夹具判别力）；周日归本周（back=6）。
 * - 夹具时区纪律：计数夹具一律本地 Date 构造经 toISOString 落 ISO 串（TZ 相对构造——周界与夹具同时区
 *   锚定，任意 TZ 下相对位置不变；批 3「HH:mm 本地时区」纪律族承用）。
 *
 * 碰撞面预登记（零测试体编辑——test-plan §5 同步）：history-service 24（本周编辑若经 history 快照源——
 * 既有受保护零触，本批聚合函数注入数组承载零 history 断言）；random-review/todo-extract 既有纯函数受保护
 * 零触零复用断言（避免双源耦合误读）；prefs.recent 剪枝面 prefs-service 65 受保护零触。
 *
 * 夹具互检披露（四闸口径 + disjoint 键空间）：
 * - 零盘上夹具零写路径（纯函数聚合面）；四闸零适用面判定如实披露。
 * - disjoint 断言面：周界族（computeWeekRange 五例）与计数族（countWeeklyActivity 四例）函数面互不重叠；
 *   计数族内「界内夹具」与「界外夹具」互斥；跨年例与跨月例日期夹具互异（零共享断言）。
 * - 全部实算值经仓外 scratch 桌面验算（gate b4p2-desksim.js C0-C7 八枚全过 + 边界夹具本地构造复验：
 *   周日 23:00 界内/下周一 00:30 界外——D-7；TZ=GMT+0800 亲验）。
 *
 * 红绿预期：模块未建（../weekly-stats）——本文件收集失败即红相位预期红（套件级红 + TS2307 预登记）；
 * Phase 3 C101 迭代建件后全数参与红绿。零真实网络；零真实库；零 git 操作。
 */
import { describe, it, expect } from 'vitest';
import { computeWeekRange, countWeeklyActivity } from '../weekly-stats';

/** 本地时区夹具构造（TZ 相对——周界与夹具同时区锚定；任意 TZ 相对位置不变） */
function localIso(year: number, month: number, day: number, hour = 10): string {
  return new Date(year, month - 1, day, hour, 0, 0).toISOString();
}

describe('C101 周界计算（spec §9 L204「本周」——周一锚定本地时区半开区间；零触面语义）', () => {
  it('周四 2026-12-24 → 本周一起点 12-21、下周一止点 12-28（半开 end exclusive）', () => {
    const r = computeWeekRange(new Date(2026, 11, 24));
    expect([r.start.getFullYear(), r.start.getMonth(), r.start.getDate()], '周一起点 2026-12-21').toEqual([2026, 11, 21]);
    expect([r.end.getFullYear(), r.end.getMonth(), r.end.getDate()], '止点 = 下周一 2026-12-28（exclusive）').toEqual([2026, 11, 28]);
  });

  it('周日 2026-12-27 → 归本周（同周一起点——ISO 周日属本周口径）', () => {
    const r = computeWeekRange(new Date(2026, 11, 27));
    expect([r.start.getFullYear(), r.start.getMonth(), r.start.getDate()], '周日 back=6 回退至周一').toEqual([2026, 11, 21]);
  });

  it('周一自身 2026-12-21 → 起点即当日（零回退）', () => {
    const r = computeWeekRange(new Date(2026, 11, 21));
    expect([r.start.getFullYear(), r.start.getMonth(), r.start.getDate()], '周一 = 周首').toEqual([2026, 11, 21]);
  });

  it('跨年 2027-01-01（周五）→ 周一起点落在上年 2026-12-28（跨年周界正确）', () => {
    const r = computeWeekRange(new Date(2027, 0, 1));
    expect([r.start.getFullYear(), r.start.getMonth(), r.start.getDate()], '跨年起点 2026-12-28').toEqual([2026, 11, 28]);
    expect([r.end.getFullYear(), r.end.getMonth(), r.end.getDate()], '止点 2027-01-04（跨年推进）').toEqual([2027, 0, 4]);
  });

  it('跨月 2026-03-01（周日）→ 周一起点落在上月 2026-02-23（跨月周界正确——C85 跨月纪律同族）', () => {
    const r = computeWeekRange(new Date(2026, 2, 1));
    expect([r.start.getFullYear(), r.start.getMonth(), r.start.getDate()], '跨月起点 2026-02-23').toEqual([2026, 1, 23]);
  });
});

describe('C101 周计数聚合（spec §9 L204「本周新增/编辑计数」——只读聚合零写入；零触面语义）', () => {
  it('常规周计数：本周建 1 + 上周建本周改 1 → created=1 / updated=2（重叠双计口径）', () => {
    const range = computeWeekRange(new Date(2026, 11, 24));
    const notes = [
      { createdAt: localIso(2026, 12, 21), updatedAt: localIso(2026, 12, 21) }, // 周一建本周改——双计
      { createdAt: localIso(2026, 12, 18), updatedAt: localIso(2026, 12, 22) }, // 上周建（界外）本周改（界内）
      { createdAt: localIso(2026, 12, 28), updatedAt: localIso(2026, 12, 28) }  // 下周一（界外）
    ];
    expect(countWeeklyActivity(notes, range), 'created=本周新建 1；updated=本周更新 2（含上周建本周改）').toEqual({ created: 1, updated: 2 });
  });

  it('半开区间边界：周日 23:00 界内计数、下周一 00:30 界外零计数（end exclusive 判别力）', () => {
    const range = computeWeekRange(new Date(2026, 11, 24));
    const notes = [
      { createdAt: localIso(2026, 12, 27, 23), updatedAt: localIso(2026, 12, 27, 23) }, // 周日 23:00 本地——界内
      // 下周一 00:30 本地——界外（分钟精度夹具直构 Date；桌面验算复验过相对位置 TZ 不变）
      { createdAt: new Date(2026, 11, 28, 0, 30).toISOString(), updatedAt: new Date(2026, 11, 28, 0, 30).toISOString() }
    ];
    expect(countWeeklyActivity(notes, range), '周日 23:00 界内计 1；下周一 00:30 界外零计').toEqual({ created: 1, updated: 1 });
  });

  it('空集零计数（EmptyState 数据面安全——零除零抛错）', () => {
    const range = computeWeekRange(new Date(2026, 11, 24));
    expect(countWeeklyActivity([], range), '空笔记集 = 双零（空态引导数据源——EmptyState 体系接入面）').toEqual({ created: 0, updated: 0 });
  });

  it('只读聚合不可变：入参数组与元素深相等保持（零原地改动——「只读聚合」EARS 数据面）', () => {
    const range = computeWeekRange(new Date(2026, 11, 24));
    const notes = [
      { createdAt: localIso(2026, 12, 22), updatedAt: localIso(2026, 12, 23) },
      { createdAt: localIso(2026, 12, 19), updatedAt: localIso(2026, 12, 20) }
    ];
    const snapshot = JSON.parse(JSON.stringify(notes));
    countWeeklyActivity(notes, range);
    expect(notes, '聚合后入参零改动（filter/计数语义——只读聚合红线）').toEqual(snapshot);
  });
});
