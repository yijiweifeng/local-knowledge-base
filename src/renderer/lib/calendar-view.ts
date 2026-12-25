/**
 * C85 日历视图纯函数模块（0.18.0 批 2 施工序①；DESIGN §1 + system-design §1.1）：零依赖、零 DOM、
 * 零 store——node 环境直接单测（calendar-view.test.ts 先写契约，写测试角色 ≠ 写代码角色）。
 *
 * 投影字段 = updatedAt 本地日期切片（设计师 C-2 锁定）：localDateStamp 单一来源（templates.ts:140
 * 既有词族复用——daily-note.ts:3-4/12 同口径先例）；updatedAt 为 ISO 8601 UTC（types.ts Note.meta），
 * 本地日期 = 时区正确语义。时区纪律：本地日历算术只用本地构造器/getter（new Date(y, m, d) /
 * getDay / getDate），禁 getUTC* 直出（system-design §1.1）——UTC 朴素切片读法（toISOString().
 * slice(0,10)）被 calendar-view.test 判别夹具钉死必红。
 *
 * 月格构建（system-design §1.1）：当月天数 = new Date(y, m + 1, 0).getDate()（闰年 2/28-29 自然
 * 覆盖——本地日历算术零特判）；前置空白 = (new Date(y, m, 1).getDay() + 6) % 7（周一起始 C-1）；
 * 5-6 行动态（月跨度）；他月日经 JS Date 构造器自动跨月滚动（new Date(y, m, 0) / new Date(y, m, dim+1)）。
 */
import type { Note } from '../../shared/types';
import { localDateStamp } from './templates';

/** 月格单格（DESIGN §1.2：日期数字 + dot + 今天/选中态数据面——渲染层 CalendarView 消费） */
export interface CalendarCell {
  /** 本地日期 YYYY-MM-DD（localDateStamp 同款——月界日归属本月格，首尾他月日跨月滚动） */
  dateStamp: string;
  /** 日号（1-31；他月日为其滚动后日期的日号——getDate 直出） */
  day: number;
  /** 是否本月日（false = 他月日弱化 text-faint 且不可点——首版零导航复杂度 §1.2） */
  inMonth: boolean;
  /** 有笔记（dot --text-dim 形状通道数据面——a11y 双通道 §1.6；非 accent——配额保护 §1.2） */
  hasNotes: boolean;
  /** 当日笔记数（dot 计数数据面——零笔记日 0） */
  noteCount: number;
  /** 是否今天（accent 浅染配额 1 处数据面——isToday 全格唯一 §11 核算；他月零标记不越界） */
  isToday: boolean;
}

/** 月格（weeks = 周一首列 C-1 国内惯例；行数动态 5-6 随月跨度——31 天月且 1 日周六 = 6 行） */
export interface CalendarMonthGrid {
  /** 年（anchor 年） */
  year: number;
  /** 月 1-12 制（QA 提案口径——8 月 = 8；test-plan §7.2 待定项 8 按 system-design §1 裁定执行） */
  month: number;
  /** 月格行（每行恒 7 格；行数 = ceil((lead + 当月天数) / 7) 动态 5-6） */
  weeks: CalendarCell[][];
}

/**
 * 月格投影纯函数（零 IO 零 DOM）：anchor = 浏览月内任意日期（浏览月不落盘 §1.2——组件本地瞬态）；
 * today = 注入的今日（固定时钟可单测纪律——daily-note.ts:12 先例）。点阵 Map<dateStamp, count>
 * 单次遍历（O(n)，n = 笔记数——千级规模性能无虞 §10）。
 */
export function buildMonthGrid(notes: Note[], anchor: Date, today: Date): CalendarMonthGrid {
  const year = anchor.getFullYear();
  const month = anchor.getMonth() + 1; // 1-12 制（对外契约）
  const monthIndex = anchor.getMonth(); // 0 基（Date 构造器入参）
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate(); // 当月天数（次月第 0 日 = 本月末日）
  const lead = (new Date(year, monthIndex, 1).getDay() + 6) % 7; // 前置空白（周一起始：周日 getDay=0 → lead 6）
  const rows = Math.ceil((lead + daysInMonth) / 7); // 动态 5-6 行

  // 点阵计数：dateStamp → 当日笔记数（localDateStamp 本地切片——C-2 口径；单次遍历 O(n)）
  const counts = new Map<string, number>();
  for (const note of notes) {
    const stamp = localDateStamp(new Date(note.meta.updatedAt));
    counts.set(stamp, (counts.get(stamp) ?? 0) + 1);
  }
  const todayStamp = localDateStamp(today);

  const weeks: CalendarCell[][] = [];
  for (let r = 0; r < rows; r += 1) {
    const week: CalendarCell[] = [];
    for (let c = 0; c < 7; c += 1) {
      const dayOffset = r * 7 + c - lead; // 相对月首日偏移（-lead .. rows*7-1-lead）
      const date = new Date(year, monthIndex, dayOffset + 1); // JS 构造器自动跨月滚动（零特判）
      const dateStamp = localDateStamp(date);
      const inMonth = dayOffset >= 0 && dayOffset < daysInMonth;
      const noteCount = counts.get(dateStamp) ?? 0;
      week.push({
        dateStamp,
        day: date.getDate(),
        inMonth,
        hasNotes: noteCount >= 1,
        noteCount,
        // 今天格唯一：inMonth 前提（他月日零标记不越界——accent 配额 §11；今日不在浏览月 = 全格零 isToday）
        isToday: inMonth && dateStamp === todayStamp
      });
    }
    weeks.push(week);
  }
  return { year, month, weeks };
}

/**
 * 当日投影：updatedAt 本地日期切片命中 dateStamp 的笔记（filter 语义保输入序——store.notes 现序
 * updatedAt 倒序同族，QA 提案口径披露 test-plan §7.2 待定项 8「当日投影排序」按输入序保持裁定）。
 * 投影字段 = updatedAt 非 createdAt（C-2 裁定活动历法语义三理由；createdAt 备选已登记——单字段
 * 切换零几何改动，用户反馈后另批评估）。空数组 = 当日分区 EmptyState「该日没有笔记」数据前提。
 */
export function projectDayNotes(notes: Note[], dateStamp: string): Note[] {
  return notes.filter((note) => localDateStamp(new Date(note.meta.updatedAt)) === dateStamp);
}

/**
 * 月导航翻月（DESIGN §1.4 边界跨年正确：12月→1月 进位 / 1月→12月 借位）：month 1-12 制；
 * delta 可负/零/大于 1（整年翻月）。归一化经 total = year*12 + (month-1) + delta 线性轴。
 */
export function shiftMonth(year: number, month: number, delta: number): { year: number; month: number } {
  const total = year * 12 + (month - 1) + delta;
  return { year: Math.floor(total / 12), month: (total % 12) + 1 };
}