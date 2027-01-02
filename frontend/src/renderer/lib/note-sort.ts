/**
 * C33 列表排序纯函数模块（50 迭代计划批次 1 T01，设计 1.4.2）：零依赖、零 DOM、零 store——
 * node 环境直接单测。
 *
 * 口径定夺（单测逐项钉死）：
 * - updated = updatedAt 倒序（现状口径；note-service listAll 同构比较器的严格改良——
 *   相等返 0 而非 -1，依赖 ES2019 稳定排序保持原序，同时间戳并列稳定）；
 * - created = createdAt 同构倒序；
 * - title = localeCompare('zh-Hans-CN') 升序（tag-service.ts L20 先例口径）。
 * 永不原地排序（拷贝后 sort）；空列表/单元素直返拷贝。
 */
import type { ListSortMode, Note } from '../../shared/types';

/** 时间戳倒序比较器（ISO 8601 UTC 字符串可直接字典序比较；相等返 0——稳定排序保持原序） */
function byTimestampDesc(a: Note, b: Note, key: 'updatedAt' | 'createdAt'): number {
  const av = a.meta[key];
  const bv = b.meta[key];
  if (av < bv) return 1;
  if (av > bv) return -1;
  return 0;
}

/**
 * 按排序模式返回新数组（永不原地排序）：
 * updated/created = 对应时间戳倒序；title = 标题 localeCompare('zh-Hans-CN') 升序。
 */
export function sortNotes(notes: Note[], mode: ListSortMode): Note[] {
  const result = [...notes];
  if (mode === 'title') {
    result.sort((a, b) => a.meta.title.localeCompare(b.meta.title, 'zh-Hans-CN'));
    return result;
  }
  result.sort((a, b) => byTimestampDesc(a, b, mode === 'created' ? 'createdAt' : 'updatedAt'));
  return result;
}