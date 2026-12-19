/**
 * YAML front-matter 解析与序列化（core 侧，供 NoteService 用）。
 * 序列化按键序手工生成 YAML（保证 diff 稳定、无三方序列化怪癖），
 * 解析用 gray-matter。媒体相对路径规范见设计 Part B 第 8 节。
 */
import matter, { type GrayMatterFile } from 'gray-matter';
import { randomUUID } from 'node:crypto';
import {
  FRONTMATTER_KEYS,
  VALID_NOTE_TYPES
} from '../shared/constants';
import type { FrontMatter, NoteType } from '../shared/types';
import { ValidationError } from './safe-fs';

/** parseFull 的返回结构：front-matter 元数据 + 正文 */
export interface ParsedNoteFile {
  meta: FrontMatter;
  body: string;
}

/** YAML 字符串值转义（双引号风格） */
function yamlQuote(value: string): string {
  return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\r/g, '\\r').replace(/\n/g, '\\n')}"`;
}

/** 生成单个 front-matter YAML 行 */
function yamlLine(key: string, value: unknown): string {
  if (Array.isArray(value)) {
    // 标签等数组用 flow 风格：tags: ["a", "b"]
    return `${key}: [${value.map((v) => yamlQuote(String(v))).join(', ')}]`;
  }
  return `${key}: ${yamlQuote(String(value))}`;
}

export class FrontmatterCodec {
  /**
   * 解析 .md 原文，仅返回 front-matter 元数据（严格校验）。
   * 需要正文时使用 parseFull。
   */
  parse(raw: string): FrontMatter {
    return this.parseFull(raw).meta;
  }

  /** 解析 .md 原文，返回元数据 + 正文 */
  parseFull(raw: string): ParsedNoteFile {
    let parsed: GrayMatterFile<string>;
    try {
      parsed = matter(raw);
    } catch (err) {
      throw new ValidationError(`front-matter 解析失败: ${err instanceof Error ? err.message : String(err)}`);
    }
    return { meta: this.normalizeMeta(parsed.data), body: parsed.content.replace(/^\r?\n/, '') };
  }

  /** 校验并规范化 front-matter 数据（缺 id/createdAt 时可由 buildMeta 补全，此处要求完整） */
  private normalizeMeta(data: unknown): FrontMatter {
    if (typeof data !== 'object' || data === null) {
      throw new ValidationError('front-matter 缺失或不是对象');
    }
    const raw = data as Record<string, unknown>;

    const id = raw['id'];
    if (typeof id !== 'string' || id.length === 0) {
      throw new ValidationError('front-matter 缺少 id');
    }
    const type = raw['type'];
    if (typeof type !== 'string' || !VALID_NOTE_TYPES.includes(type as NoteType)) {
      throw new ValidationError(`front-matter type 非法: ${String(type)}`);
    }
    const title = raw['title'];
    if (typeof title !== 'string' || title.trim().length === 0) {
      throw new ValidationError('front-matter 缺少 title');
    }

    const createdAt = this.normalizeTimestamp(raw['createdAt'], 'createdAt');
    const updatedAt = this.normalizeTimestamp(raw['updatedAt'], 'updatedAt');

    const meta: FrontMatter = {
      id,
      type: type as NoteType,
      title: title.trim(),
      tags: this.normalizeTags(raw['tags']),
      createdAt,
      updatedAt
    };
    // 可选键：仅在为字符串时保留
    for (const key of ['url', 'summary', 'favicon'] as const) {
      const v = raw[key];
      if (typeof v === 'string' && v.length > 0) {
        meta[key] = v;
      }
    }
    return meta;
  }

  /**
   * 时间戳容错归一化：外部文件未加引号的 ISO 时间戳会被 js-yaml 解析成 Date，
   * 自动转回 ISO 8601 字符串；字符串则校验可解析（非法抛 ValidationError）。
   */
  private normalizeTimestamp(value: unknown, label: string): string {
    if (value instanceof Date) {
      return value.toISOString();
    }
    if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) {
      throw new ValidationError(`front-matter ${label} 非法（应为 ISO 8601）`);
    }
    return value;
  }

  /** 标签规范化（公开）：字符串数组 → trim、去空、去重 */
  sanitizeTags(tags: string[]): string[] {
    return this.normalizeTags(tags);
  }

  /** 标签规范化：字符串数组 → 去空、去重、trim */
  private normalizeTags(value: unknown): string[] {
    if (!Array.isArray(value)) {
      return [];
    }
    const result: string[] = [];
    for (const item of value) {
      if (typeof item !== 'string') continue;
      const tag = item.trim();
      if (tag.length > 0 && !result.includes(tag)) {
        result.push(tag);
      }
    }
    return result;
  }

  /**
   * 序列化笔记文件：YAML front-matter + Markdown 正文。
   * 键顺序固定为 FRONTMATTER_KEYS，未定义的可选键自动省略。
   */
  serialize(meta: FrontMatter, body: string): string {
    const source = meta as unknown as Record<string, unknown>;
    const lines: string[] = ['---'];
    for (const key of FRONTMATTER_KEYS) {
      const value = source[key];
      if (value === undefined) continue;
      lines.push(yamlLine(key, value));
    }
    lines.push('---', '');
    const normalizedBody = body.replace(/^\r\n/, '').replace(/^\n/, '');
    return `${lines.join('\n')}\n${normalizedBody}`;
  }

  /**
   * 构造完整 front-matter：补齐 id / 时间戳 / 类型默认值，规范化标签。
   * 供 NoteService.create 与 MCP save_note 使用。
   */
  buildMeta(partial: Partial<FrontMatter> & { title: string; type?: NoteType }): FrontMatter {
    const now = new Date().toISOString();
    const tags = this.normalizeTags(partial.tags ?? []);
    const title = typeof partial.title === 'string' ? partial.title.trim() : '';
    if (title.length === 0) {
      throw new ValidationError('笔记标题不能为空');
    }
    if (partial.type !== undefined && !VALID_NOTE_TYPES.includes(partial.type)) {
      throw new ValidationError(`非法的笔记类型: ${partial.type}`);
    }
    const meta: FrontMatter = {
      id: partial.id && partial.id.length > 0 ? partial.id : randomUUID(),
      type: partial.type ?? 'note',
      title,
      tags,
      // 空串视同未提供（渲染层/MCP 可能传空占位），统一补当前时间
      createdAt: partial.createdAt && partial.createdAt.length > 0 ? partial.createdAt : now,
      updatedAt: now
    };
    for (const key of ['url', 'summary', 'favicon'] as const) {
      const v = partial[key];
      if (typeof v === 'string' && v.length > 0) {
        meta[key] = v;
      }
    }
    return meta;
  }
}