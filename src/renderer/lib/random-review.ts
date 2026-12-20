/**
 * C36 随机回顾抽取纯函数模块（50 迭代计划批次 1 T04，设计 1.7）：零依赖、零 DOM、零 store——
 * node 环境直接单测。
 *
 * 均匀随机抽取：候选 = 排除当前选中笔记后集合（excludeId null → 全量）；空池返回 null；
 * index = floor(random() * len)（clamp 防御 Math.min(index, len-1)）；均匀性 = 等概率区间划分
 * ——random 可注入（默认 Math.random），固定种子 LCG 注入单测频率断言（容差口径）。
 * P1 加权口径（越旧越易抽中）不做——P0 均匀随机先跑通（登记观察）。
 */
import type { Note } from '../../shared/types';

/**
 * 均匀随机抽取 1 篇笔记的 id（排除 excludeId；候选池为空返回 null——调用方走状态栏轻提示）。
 * 永不原地排序/改动入参（filter 产生新数组）。
 */
export function pickRandomNote(
  notes: Note[],
  excludeId: string | null,
  random: () => number = Math.random
): string | null {
  const candidates = excludeId === null ? notes : notes.filter((n) => n.meta.id !== excludeId);
  const len = candidates.length;
  if (len === 0) return null;
  // clamp 防御：random() 返回 1（或异常越界）时收敛到末位，不越界
  const index = Math.min(Math.floor(random() * len), len - 1);
  return candidates[index].meta.id;
}