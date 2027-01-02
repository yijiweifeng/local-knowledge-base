/**
 * 阅读统计纯函数模块（expert-team-25 it2 v0.32.0——design §2；对标 Zettlr 字数统计）。
 * 零依赖零 DOM——node 环境直接单测。字数 = 非空白字符数（CJK 一字一计，空白/换行不计）；
 * 阅读时长 = 400 字/分钟中文默读速估算（max(1, round)——有字至少 1 分钟）。
 */

/** 阅读时长估算口径：字/分钟（design §4 文案面「约 {m} 分钟阅读」同源） */
export const CHARS_PER_MINUTE = 400;

export interface ReadingStats {
  /** 非空白字符数 */
  chars: number;
  /** 估算阅读分钟数（0 字 → 0；有字 ≥1） */
  minutes: number;
}

/** 计算笔记正文的阅读统计（纯函数——入参零改动） */
export function computeReadingStats(body: string): ReadingStats {
  const chars = body.replace(/\s/g, '').length;
  const minutes = chars === 0 ? 0 : Math.max(1, Math.round(chars / CHARS_PER_MINUTE));
  return { chars, minutes };
}