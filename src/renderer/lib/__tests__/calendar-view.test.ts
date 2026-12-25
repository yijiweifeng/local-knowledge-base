/**
 * C85 日历视图 — renderer/lib/calendar-view.ts 纯函数测试先写（v0.18.0 批 2；QA「严过关」撰写，
 * 写测试角色 ≠ 写代码角色）。月格投影（笔记 → 日历日期轴）+ 当日投影 + 月导航翻月。
 *
 * 依据（EARS 回溯，spec.md §9 C85 + batch2/DESIGN.md §1）：
 * - ①「When 进入日历视图，系统必须按笔记日期投影月格，有笔记日期加 dot 标记，今天标记在 accent 配额内。」
 *   —— DESIGN §1.2：dot = --text-dim（零 accent 消耗）、今天 = accent 浅染族（配额 1 处 §11 核算）；
 *   数据面 = hasNotes/noteCount/isToday 三标志字段，isToday 全格唯一 = accent 配额数据面。
 * - ②「When 点击日期，系统必须跳转当日笔记（无笔记呈空态引导创建每日笔记）。」—— DESIGN §1.3 落实裁定：
 *   两段式同屏（点日期 = 当日分区投影，非切换视图）；行点击 selectNote 阅读区 = 渲染层 rig 面（缺口披露）；
 *   空态引导 = EmptyState 数据前提（该日笔记空数组）+「该日没有笔记」/「创建每日笔记」文案（C-3 advisory：
 *   非今日日期的创建动作语义待架构锁定——dailyNoteTitle 日期参数化变体建议在册，缺口披露 test-plan §7）。
 * - ③「While 视图切换，系统必须在 prefs 记忆视图态（字段级 normalize）；跨时区/跨月正确。」—— 持久化面
 *   归 core/__tests__/prefs-view-state.test.ts（同批文件，viewMode/dbSubView normalize）；「跨时区/跨月正确」
 *   = 本文件投影字段 updatedAt 本地时区切片（localDateStamp 非 UTC 口径——DESIGN §1.3/C-2 解释性裁定）
 *   + 月界/跨年/闰年夹具族。
 *
 * 契约（QA 提案口径——模块落位与 API 签名为设计轮/架构域确认项；批 1 D-1 纪律：设计锁定文本与本案
 * 冲突时断言机械改址/改名，语义零改动）：
 * - buildMonthGrid(notes, anchor: Date, today: Date): CalendarMonthGrid——月格投影纯函数（零 IO 零 DOM；
 *   anchor = 浏览月内任意日期（浏览月不落盘 §1.1——组件本地瞬态）；today = 注入的今日（固定时钟可单测
 *   纪律——daily-note.ts:12 先例））。CalendarMonthGrid = { year, month(1-12), weeks: CalendarCell[][] }；
 *   weeks = 周一首列（C-1 国内惯例），行数动态 5-6（31 天月且 1 日周六 = 6 行——桌面算术验算夹具）。
 * - CalendarCell = { dateStamp(YYYY-MM-DD 本地), day(日号), inMonth(他月日 false=弱化不可点 §1.2),
 *   hasNotes(dot), noteCount, isToday(accent 配额 1 处) }。
 * - projectDayNotes(notes, dateStamp): Note[]——当日投影 = updatedAt 本地日期切片命中（filter 语义
 *   保输入序——store.notes 现序 updatedAt 倒序同族，QA 提案口径披露）。投影字段 = updatedAt 非 createdAt
 *   （C-2 裁定：活动历法语义三理由；createdAt 备选已登记）。
 * - shiftMonth(year, month(1-12), delta): { year, month }——月导航翻月（跨年正确 §1.4 边界）。
 *
 * 夹具算术披露（桌面算术联立验算——批 1 夹具互检纪律固化；2026-12-23/24 node 实跑核验，UTC+8 机器）：
 * - 时区口径判别样本：new Date(2026,1,1,0,30)（本地 2月1日 00:30）→ ISO '2026-01-31T16:30:00.000Z'——
 *   本地切片 '2026-02-01' ≠ UTC 切片 '2026-01-31'：投影若误用 UTC 切片（toISOString().slice(0,10) 朴素读法）
 *   该夹具必红（判别力钉死）；TZ-robust：夹具以本地 Date 构造器生成，任意机器时区下本地切片恒 '2026-02-01'。
 * - 月格算术（周一首列 lead = (getDay()+6)%7；rows = ceil((lead+dim)/7)；trailing = rows*7-lead-dim）：
 *   2026-12：1日周二 lead 1 / 31 天 / 5 行 / trailing 3 格 = 2027-01-01..03；
 *   2026-08：1日周六 lead 5 / 31 天 / 6 行（6 行动态判别月）/ trailing 6 格 = 2026-09-01..06；weeks[0][0]=2026-07-27（周一）；
 *   2026-01：1日周四 lead 3 = 2025-12-29..31 / 5 行；2026-02：1日周日 lead 6 / 28 天 / 5 行；
 *   2028-02：闰年 29 天（02-29 存在，1日周二）；2026-02 无 02-29（末日 = 02-28 周六）。
 * - 跨年翻月：shiftMonth(2026,12,+1)={2027,1}；(2027,1,-1)={2026,12}；(2026,1,-1)={2025,12}。
 * - 光标/偏移码点算术不适用本文件（无插入面——C108 侧披露于 template-slash.test）。
 * - 零分词链接目标技巧不适用（本文件无评分断言面——dot/计数为日期切片语义非 token 语义）。
 * - 夹具互检（批 1 两枚同根因教训）：同日多笔记与邻日笔记的目标日互斥 disjoint（02-01 与 01-31 两组
 *   断言不同夹具不同目标日，无同键空间互斥）；isToday 唯一性与「今日在他月」零标记为互斥前提分夹具
 *   （今日在月内/不在月内两 anchor 独立），无同输入双断言矛盾。
 *
 * 红绿预期：calendar-view.ts 未建——本文件收集失败即红相位预期红（TS2307 同族 typecheck 噪声纪律：
 * 禁删 import/删测试消除）；Phase 3 建模块后按本契约转绿。视觉面（月格 grid/今天 accent 浅染/dot 色值/
 * 960px 窄窗/暗色双底/键盘 roving）= rig 走查面（缺口披露 test-plan §7；DESIGN 附录 B 走查清单 1）。
 */
import { describe, it, expect } from 'vitest';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildMonthGrid, projectDayNotes, shiftMonth } from '../calendar-view';
import type { CalendarCell } from '../calendar-view';
import type { Note } from '../../../shared/types';

const HERE = dirname(fileURLToPath(import.meta.url));
/** 仓库根（src/renderer/lib/__tests__ 上溯四级） */
const REPO_ROOT = join(HERE, '..', '..', '..', '..');

/** 笔记夹具（Note 模型直构；updatedAt = 本地 Date → ISO（投影口径 = 本地时区切片） */
function note(id: string, updatedAtLocal: Date): Note {
  return {
    meta: {
      id,
      type: 'note',
      title: `笔记-${id}`,
      tags: [],
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: updatedAtLocal.toISOString()
    },
    body: '',
    relativePath: `notes/${id}.md`
  };
}

/** 月格全格展平（weeks 行主序） */
function allCells(grid: { weeks: CalendarCell[][] }): CalendarCell[] {
  return grid.weeks.flat();
}

/** 本月格（inMonth=true）按 dateStamp 升序 */
function inMonthStamps(grid: { weeks: CalendarCell[][] }): string[] {
  return allCells(grid)
    .filter((cell) => cell.inMonth)
    .map((cell) => cell.dateStamp)
    .sort();
}

describe('C85-① 月格投影与标记（spec §9 C85-①；DESIGN §1.2——dot/今天/accent 配额数据面）', () => {
  it('月格形状：周一首列（C-1）+ 7 列 × 动态行数（2026-08 周六首 31 天月 = 6 行判别夹具；2026-12 = 5 行）+ 本月 31 天全覆盖', () => {
    const august = buildMonthGrid([], new Date(2026, 7, 15), new Date(2026, 7, 15));
    expect(august.year, '2026 年 8 月锚点应产出 year=2026').toBe(2026);
    expect(august.month, 'month 应为 1-12 制（QA 提案口径——8 月 = 8）').toBe(8);
    expect(august.weeks.length, '2026-08：1 日周六 → 前导 5 格 + 31 天 = 36 格 → 6 行动态（桌面算术验算在册）').toBe(6);
    for (const week of august.weeks) {
      expect(week.length, '每行恒 7 格（7 列与 1fr 为结构值不入 token——§0.1）').toBe(7);
    }
    expect(august.weeks[0]![0]!.dateStamp, '周一首列（C-1）：2026-08-01 周六 → 首格 = 2026-07-27 周一（他月日）').toBe('2026-07-27');
    expect(inMonthStamps(august), '本月格 = 2026-08-01..31 共 31 天全覆盖（月界日归属本月格）').toHaveLength(31);
    expect(inMonthStamps(august)[0], '月首 = 08-01').toBe('2026-08-01');
    expect(inMonthStamps(august)[30], '月末 = 08-31').toBe('2026-08-31');
    const december = buildMonthGrid([], new Date(2026, 11, 15), new Date(2026, 11, 15));
    expect(december.weeks.length, '2026-12：1 日周二 lead 1 + 31 天 = 32 格 → 5 行').toBe(5);
  });

  it('他月日 inMonth=false 弱化不可点数据面（2026-12 尾 3 格 = 2027-01-01..03；2026-01 首 3 格 = 2025-12-29..31——DESIGN §1.2 首尾行非本月格）', () => {
    const december = buildMonthGrid([], new Date(2026, 11, 15), new Date(2026, 11, 15));
    const tail = december.weeks[december.weeks.length - 1]!.slice(4).map((cell) => cell.dateStamp);
    expect(tail, '12 月格尾行 trailing 3 格 = 2027-01-01..03（桌面算术验算：5×7-1-31=3）').toEqual(['2027-01-01', '2027-01-02', '2027-01-03']);
    const tailCells = december.weeks[december.weeks.length - 1]!.slice(4);
    for (const cell of tailCells) {
      expect(cell.inMonth, '他月日 inMonth=false（弱化 text-faint 且不可点——首版零导航复杂度 §1.2）').toBe(false);
    }
    const january = buildMonthGrid([], new Date(2026, 0, 15), new Date(2026, 0, 15));
    const head = january.weeks[0]!.slice(0, 3).map((cell) => cell.dateStamp);
    expect(head, '2026-01：1 日周四 lead 3 = 2025-12-29（周一）..31').toEqual(['2025-12-29', '2025-12-30', '2025-12-31']);
    expect(january.weeks[0]![3]!.dateStamp, '首行第 4 格 = 2026-01-01（周四 → 周一首列索引 3）').toBe('2026-01-01');
    expect(january.weeks[0]![3]!.inMonth, '本月日 inMonth=true').toBe(true);
  });

  it('今天标记 isToday 全格唯一（accent 配额 1 处数据面——§11 核算；今日在他月 = 零标记不越界）', () => {
    const grid = buildMonthGrid([], new Date(2026, 11, 15), new Date(2026, 11, 24));
    const todayCells = allCells(grid).filter((cell) => cell.isToday);
    expect(todayCells, '浏览月内含今日 → isToday=true 恰 1 格（accent 每屏 ≤2 配额内今天占 1——§1.2/§11）').toHaveLength(1);
    expect(todayCells[0]!.dateStamp, '今天标记落今日格 2026-12-24').toBe('2026-12-24');
    const otherMonth = buildMonthGrid([], new Date(2026, 11, 15), new Date(2027, 2, 5));
    expect(allCells(otherMonth).filter((cell) => cell.isToday), '今日（2027-03-05）不在浏览月内 → 全格零 isToday（标记不越月）').toHaveLength(0);
  });

  it('有笔记 dot：hasNotes/noteCount（当日 3 篇 → 3/true；零笔记日 → 0/false；今日且有笔记同格双标记并存不互斥）', () => {
    const notes = [
      note('n1', new Date(2026, 11, 24, 9, 0)),
      note('n2', new Date(2026, 11, 24, 12, 30)),
      note('n3', new Date(2026, 11, 24, 18, 45)),
      note('n4', new Date(2026, 11, 23, 10, 0))
    ];
    const grid = buildMonthGrid(notes, new Date(2026, 11, 15), new Date(2026, 11, 24));
    const cellOf = (stamp: string): CalendarCell => {
      const hit = allCells(grid).find((cell) => cell.dateStamp === stamp);
      expect(hit, `dateStamp ${stamp} 格应存在于月格`).toBeDefined();
      return hit!;
    };
    const today = cellOf('2026-12-24');
    expect(today.noteCount, '12-24 三篇笔记 → noteCount=3（dot 计数数据面）').toBe(3);
    expect(today.hasNotes, '有笔记日 hasNotes=true（dot --text-dim 形状通道——a11y 双通道 §1.6）').toBe(true);
    expect(today.isToday, '今日格 isToday=true——与 dot 同格并存（今天 accent + 有笔记 dot 双标记不互斥 §1.2）').toBe(true);
    const yesterday = cellOf('2026-12-23');
    expect(yesterday.noteCount, '12-23 一篇 → 1').toBe(1);
    expect(yesterday.hasNotes, '有笔记日 dot 标记').toBe(true);
    expect(yesterday.isToday, '非今日格零 accent 标记').toBe(false);
    const tomorrow = cellOf('2026-12-25');
    expect(tomorrow.hasNotes, '零笔记日 hasNotes=false（无 dot）').toBe(false);
    expect(tomorrow.noteCount, '零笔记日 noteCount=0').toBe(0);
  });

  it('库全空月格结构常驻（零 dot 零计数但 7 列行数与本月日覆盖不变——§1.4 空态「结构常驻零 dot」；isToday 仍标记独立于笔记）', () => {
    const grid = buildMonthGrid([], new Date(2026, 11, 15), new Date(2026, 11, 24));
    expect(grid.weeks.length, '空库月格仍 5 行（结构常驻——月格渲染零笔记依赖）').toBe(5);
    expect(inMonthStamps(grid), '空库本月 31 天格照常').toHaveLength(31);
    expect(allCells(grid).filter((cell) => cell.hasNotes), '空库全格零 dot').toHaveLength(0);
    expect(allCells(grid).filter((cell) => cell.isToday), '空库今天标记照常（独立于笔记存在）').toHaveLength(1);
  });
});

describe('C85 日期边界与时区口径（spec §9 C85-③「跨时区/跨月正确」；DESIGN §1.3/C-2——updatedAt 本地切片）', () => {
  it('月界日归属：1 日与 31 日均在本月格（2026-12-01 周二首行索引 1；2026-12-31 周四在尾行——月界零漏格）', () => {
    const grid = buildMonthGrid([], new Date(2026, 11, 15), new Date(2026, 11, 24));
    expect(grid.weeks[0]![1]!.dateStamp, '2026-12-01 周二 → 周一首列索引 1（非前导他月格）').toBe('2026-12-01');
    expect(grid.weeks[0]![1]!.inMonth, '月首日 inMonth=true').toBe(true);
    const stamps = inMonthStamps(grid);
    expect(stamps[0], '本月格最小日 = 12-01（无前溢）').toBe('2026-12-01');
    expect(stamps[30], '本月格最大日 = 12-31（无后溢）').toBe('2026-12-31');
    const lastRow = grid.weeks[grid.weeks.length - 1]!;
    expect(lastRow.slice(0, 4).map((cell) => cell.dateStamp), '尾行前 4 格 = 12-28..31（桌面算术：12-31 周四 → 周一首列索引 3）').toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31']);
  });

  it('跨年翻月：shiftMonth(2026,12,+1)={2027,1} / (2027,1,-1)={2026,12} / (2026,1,-1)={2025,12}（DESIGN §1.4 边界 12月→1月 正确）', () => {
    expect(shiftMonth(2026, 12, 1), '12 月 +1 → 次年 1 月（跨年进位）').toEqual({ year: 2027, month: 1 });
    expect(shiftMonth(2027, 1, -1), '1 月 -1 → 上年 12 月（跨年借位——翻月往返恒等）').toEqual({ year: 2026, month: 12 });
    expect(shiftMonth(2026, 1, -1), '2026-01 -1 → 2025-12（再跨年不越界）').toEqual({ year: 2025, month: 12 });
    expect(shiftMonth(2026, 6, 0), 'delta=0 恒等（防御面）').toEqual({ year: 2026, month: 6 });
    expect(shiftMonth(2026, 6, 12), '+12 → 同年月 +1 年（整年翻月）').toEqual({ year: 2027, month: 6 });
  });

  it('闰年边界：2028-02 格含 02-29（29 天）；2026-02 格无 02-29 且末日 = 02-28（DESIGN §1.4 闰年 2 月 28/29）', () => {
    const leap = buildMonthGrid([], new Date(2028, 1, 10), new Date(2028, 1, 10));
    const leapStamps = inMonthStamps(leap);
    expect(leapStamps, '2028 闰年 2 月 = 29 天').toHaveLength(29);
    expect(leapStamps).toContain('2028-02-29');
    expect(leapStamps[28], '闰月末日 = 02-29').toBe('2028-02-29');
    const common = buildMonthGrid([], new Date(2026, 1, 10), new Date(2026, 1, 10));
    const commonStamps = inMonthStamps(common);
    expect(commonStamps, '2026 平年 2 月 = 28 天').toHaveLength(28);
    expect(commonStamps).not.toContain('2026-02-29');
    expect(commonStamps[27], '平月末日 = 02-28').toBe('2026-02-28');
  });

  it('时区口径判别样本：本地 2月1日 00:30 瞬时（UTC 前日 16:30）命中目标日 2026-02-01 而非 2026-01-31（本地切片非 UTC——C-2；UTC 朴素切片读法必红判别力）', () => {
    // 夹具算术（桌面验算在册）：new Date(2026,1,1,0,30) 本地 = 2月1日；UTC+8 机器 ISO = '2026-01-31T16:30:00.000Z'
    // ——本地切片 '2026-02-01' ≠ UTC 切片 '2026-01-31'：投影误用 UTC 读法即翻红。
    const crossTimezone = note('tz-a', new Date(2026, 1, 1, 0, 30));
    const neighbor = note('tz-b', new Date(2026, 0, 31, 12, 0));
    const hitsFeb1 = projectDayNotes([crossTimezone, neighbor], '2026-02-01');
    expect(hitsFeb1.map((n) => n.meta.id), '本地 2月1日 00:30 的笔记命中 02-01（本地时区切片口径）').toEqual(['tz-a']);
    const hitsJan31 = projectDayNotes([crossTimezone, neighbor], '2026-01-31');
    expect(hitsJan31.map((n) => n.meta.id), '跨时区样本不命中 01-31（UTC 朴素切片会误含——判别面钉死）；本地 1月31日 12:00 样本命中').toEqual(['tz-b']);
  });

  it('当日投影 projectDayNotes：同日多笔记全命中 + 跨日零污染 + 输入序保持（filter 非排序——store.notes 现序同族，QA 提案口径）', () => {
    const notes = [
      note('d1', new Date(2026, 11, 20, 9, 0)),
      note('d2', new Date(2026, 11, 20, 12, 30)),
      note('d3', new Date(2026, 11, 20, 18, 45)),
      note('d4', new Date(2026, 11, 19, 23, 59))
    ];
    const sameDay = projectDayNotes(notes, '2026-12-20');
    expect(sameDay.map((n) => n.meta.id), '同日三篇全命中且保输入序（投影 = filter 语义零重排——列表行序 = store 现序）').toEqual(['d1', 'd2', 'd3']);
    const prevDay = projectDayNotes(notes, '2026-12-19');
    expect(prevDay.map((n) => n.meta.id), '邻日样本独立命中（跨日零污染——23:59 边界归当日）').toEqual(['d4']);
    const emptyDay = projectDayNotes(notes, '2026-12-18');
    expect(emptyDay, '无笔记日空数组').toEqual([]);
  });

  it('空态数据面（EARS-②「无笔记呈空态引导创建每日笔记」前提）：库全空与该日零笔记两形态均空数组（EmptyState「该日没有笔记」数据侧；引导动作 = 渲染层 rig 面）', () => {
    expect(projectDayNotes([], '2026-12-24'), '库全空 → 该日空数组（§1.4「该日确无笔记为真」——EmptyState 前提非错误态）').toEqual([]);
    const notes = [note('x1', new Date(2026, 11, 20, 9, 0))];
    expect(projectDayNotes(notes, '2026-12-24'), '库有笔记但该日零笔记 → 空数组（当日分区 EmptyState 数据前提）').toEqual([]);
  });
});

describe('批 2 命令面板动作契约钉（spec §7 通用纪律 ≤3/批；DESIGN §6.4 定稿——C85 侧 view.calendar）', () => {
  it('view.calendar 动作登记（commands.ts 源码守护——§6.4 定稿 label「日历视图」+ group 视图 + 分段控件同函数双入口 OQ9；36→39 顶格三枚之一）', async () => {
    const commands = await readFile(join(REPO_ROOT, 'src', 'renderer', 'lib', 'commands.ts'), 'utf8');
    expect(commands.includes("id: 'view.calendar'"), '命令面板应登记 view.calendar 动作（§6.4 定稿表——C85 入口双段之一；批 2 ≤3 动作限额内）').toBe(true);
    expect(commands.includes('日历视图'), 'view.calendar label 应逐字「日历视图」（§6.4 定稿源——文案逐字纪律）').toBe(true);
    expect(/view\.calendar[\s\S]{0,200}group: '视图'/.test(commands), 'view.calendar 应归 group 视图（§6.4 定稿——分组显示序 动作→视图→笔记）').toBe(true);
  });
});