/**
 * TagService：标签抽取 / 枚举 / 按标签过滤。
 * 标签存于 front-matter tags[]（设计假设 2：扁平 notes/ + 多标签，不用目录即分类）。
 */
import type { Note } from '../shared/types';
import { NoteService } from './note-service';

export class TagService {
  constructor(private readonly notes: NoteService) {}

  /** 枚举全部标签（去重、按拼音无关的字典序排序） */
  async listAll(): Promise<string[]> {
    const all = await this.notes.listAll();
    const set = new Set<string>();
    for (const note of all) {
      for (const tag of note.meta.tags) {
        set.add(tag);
      }
    }
    return [...set].sort((a, b) => a.localeCompare(b, 'zh-Hans-CN'));
  }

  /**
   * 按标签过滤笔记。
   * 语义：AND —— 笔记必须同时包含全部指定标签；空数组返回全量。
   * （单标签点击场景下 AND/OR 等价，多标签 AND 更符合筛选直觉。）
   */
  async filterByTags(tags: string[]): Promise<Note[]> {
    const cleaned = tags.map((t) => t.trim()).filter((t) => t.length > 0);
    if (cleaned.length === 0) {
      return this.notes.listAll();
    }
    const all = await this.notes.listAll();
    return all.filter((note) => cleaned.every((tag) => note.meta.tags.includes(tag)));
  }

  /** 标签 → 条目数映射（设置页/侧栏展示用） */
  async countByTag(): Promise<Map<string, number>> {
    const all = await this.notes.listAll();
    const counts = new Map<string, number>();
    for (const note of all) {
      for (const tag of note.meta.tags) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    return counts;
  }
}