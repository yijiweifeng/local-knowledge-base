/**
 * C41 每日笔记纯函数模块（50 迭代计划批次 1 T09，设计 1.12）：零依赖、零 DOM、零 store——
 * node 环境直接单测。本地时区日期单一来源 = templates.ts localDateStamp（YYYY-MM-DD，非 UTC；
 * 同层纯函数互引先例：advanced-filter ↔ preview-text）。
 *
 * P1 内置骨架「## 今天」不做（OQ4：P0 空正文克制口径，骨架待用户偏好裁定——UNCLEAR-13）。
 */
import type { Note } from '../../shared/types';
import { localDateStamp } from './templates';

/**
 * 今日标题（本地时区 YYYY-MM-DD 非 UTC；固定时钟注入可单测——月末/年末/闰日边界钉死）。
 */
export function dailyNoteTitle(now: Date): string {
  return localDateStamp(now);
}

/**
 * 标题精确匹配（大小写敏感、去首尾空格口径）→ 命中多篇取 updatedAt 最新（ISO 字符串比较，
 * 同日重复执行幂等打开既有篇）；无命中 → null（调用方走新建分支）。
 */
export function pickDailyNote(notes: Note[], title: string): Note | null {
  const target = title.trim();
  let best: Note | null = null;
  for (const note of notes) {
    if (note.meta.title.trim() !== target) continue;
    if (best === null || note.meta.updatedAt > best.meta.updatedAt) best = note;
  }
  return best;
}