/**
 * 回顾面抽取纯函数模块（expert-team-25 it2 v0.32.0——design §2；对标 flomo 随机回顾 /
 * Readwise Daily Review「当天在历史上」）。零依赖、零 DOM、零 store——node 环境直接单测
 * （random-review.ts C36 同族口径承用）。
 *
 * 日期口径：createdAt 为 ISO 字符串——月日/年份走字符串 slice（零 Date 解析零时区漂移）；
 * 「今天」月日由调用方（组件面）以本地 Date 格式化传入。随机面 = 部分 Fisher-Yates
 * （random 可注入默认 Math.random；random()===1 越界 clamp 防御——random-review.ts 同款）。
 */
import type { Note } from '../../shared/types';

/** 随机回顾默认样本量（design §4——换一批重抽同量） */
export const RANDOM_SAMPLE_SIZE = 6;

/** 回顾面板两段数据面（当天段 + 随机段——随机段已排除当天段 id 防同笔记双显） */
export interface RecallSets {
  onThisDay: Note[];
  random: Note[];
}

/**
 * 「当天在历史上」：createdAt 月日 == monthDay（'MM-DD' 本地历面）且年份 < year（同年排除
 * ——「历史」语义）；最近年份优先（createdAt 降序）。filter 新数组——入参零改动。
 */
export function pickOnThisDay(notes: Note[], monthDay: string, year: number): Note[] {
  return notes
    .filter((n) => {
      const created = n.meta.createdAt;
      return created.slice(5, 7) + '-' + created.slice(8, 10) === monthDay && Number(created.slice(0, 4)) < year;
    })
    .sort((a, b) => b.meta.createdAt.localeCompare(a.meta.createdAt));
}

/**
 * 均匀随机抽样：候选 = 排除 exclude 集后集合；部分 Fisher-Yates 取前 count 位（无重复）；
 * 池不足 count 全量返回；空池空数组。永不原地排序/改动入参（候选副本上洗牌）。
 */
export function pickRandomSample(
  notes: Note[],
  count: number,
  exclude: ReadonlySet<string>,
  random: () => number = Math.random
): Note[] {
  const candidates = notes.filter((n) => !exclude.has(n.meta.id));
  const len = candidates.length;
  const take = Math.min(count, len);
  const pool = [...candidates];
  for (let i = 0; i < take; i++) {
    // clamp 防御：random() 返回 1（或异常越界）时收敛到本段末位，不越界（random-review.ts 同口径）
    const j = i + Math.min(Math.floor(random() * (len - i)), len - i - 1);
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  return pool.slice(0, take);
}

/**
 * 回顾面板组合面：当天段（本地历月日 + 年）+ 随机段（排除当天段 id）。now 仅取本地
 * 月日/年（调用方传 new Date()）；random 可注入（单测确定性）。
 */
export function buildRecallSets(notes: Note[], now: Date, random: () => number = Math.random): RecallSets {
  const monthDay = `${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const onThisDay = pickOnThisDay(notes, monthDay, now.getFullYear());
  const exclude = new Set(onThisDay.map((n) => n.meta.id));
  return { onThisDay, random: pickRandomSample(notes, RANDOM_SAMPLE_SIZE, exclude, random) };
}