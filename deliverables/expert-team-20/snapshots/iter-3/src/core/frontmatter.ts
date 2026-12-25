/**
 * YAML front-matter 解析与序列化（core 侧，供 NoteService 用）。
 * 序列化按键序手工生成 YAML（保证 diff 稳定、无三方序列化怪癖），
 * 解析用 gray-matter。媒体相对路径规范见设计 Part B 第 8 节。
 */
import matter, { type GrayMatterFile } from 'gray-matter';
import { randomUUID } from 'node:crypto';
import {
  FRONTMATTER_KEYS,
  VALID_NOTE_TYPES,
  CUSTOM_ATTR_KEY_PATTERN,
  CUSTOM_ATTR_KEY_MIN_LEN,
  CUSTOM_ATTR_KEY_MAX_LEN,
  CUSTOM_ATTR_VALUE_MAX_LEN,
  CUSTOM_ATTR_MAX_COUNT,
  CUSTOM_ATTR_NUMBER_MAX,
  CUSTOM_ATTR_RESERVED_PREFIX,
  CUSTOM_ATTR_CONTROL_CHAR_RE
} from '../shared/constants';
import type { CustomAttrValue, FrontMatter, NoteType } from '../shared/types';
import { ValidationError } from './safe-fs';

/** parseFull 的返回结构：front-matter 元数据 + 正文 */
export interface ParsedNoteFile {
  meta: FrontMatter;
  body: string;
}

/** 固定键集合（FRONTMATTER_KEYS 派生——C83 自定义键碰撞禁止判定；§3.1） */
const FIXED_KEY_SET: ReadonlySet<string> = new Set(FRONTMATTER_KEYS);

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
  // C83 自定义段标量保真（§3.2）：number/boolean 无引号原生标量——YAML 反解析类型保真
  // （读路径宽读按解析类型保留，往返闭环）；固定键值恒为 string/array，本分支对固定段
  // 零触达（现行序列化口径字节级不变——frontmatter-custom 零回归守护同构）
  if (typeof value === 'number' || typeof value === 'boolean') {
    return `${key}: ${String(value)}`;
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
    // 自定义属性宽读（C83 §3.2）：非固定键条目逐键宽判定——键名形态非法或值类型非法即剔除该键，
    // 不抛错不断整篇（数据可达性优先：外部手改/旧版本文件带非法自定义键时整篇不可读 = 可达性
    // 灾难，ImportService「宽限解析永不丢内容」哲学同族）。剔除即「不写回」——保存后该键消失。
    // 值类型保真：YAML 原生标量按解析类型保留（number/boolean 不带引号解析、string 一律保留；
    // 非有限数 .inf/.nan 与 object/array/null/Date 属值类型非法 → 剔除）。
    // 键名判定与严写校验共享 isValidCustomKey 单一来源（规则常量 shared/constants）。
    const custom: Record<string, CustomAttrValue> = {};
    for (const [key, value] of Object.entries(raw)) {
      if (FIXED_KEY_SET.has(key)) continue; // 固定键已被上方消费（碰撞禁止的读侧对应面）
      if (!this.isValidCustomKey(key)) continue;
      if (typeof value === 'string' || typeof value === 'boolean') {
        custom[key] = value;
      } else if (typeof value === 'number' && Number.isFinite(value)) {
        custom[key] = value;
      }
    }
    if (Object.keys(custom).length > 0) {
      meta.custom = custom;
    }
    return meta;
  }

  /**
   * 自定义属性严格校验（C83 写路径闸，system-design §3.1/§3.4）：非法即 ValidationError
   * （中文消息含键名与原因——VALIDATION 信封披露口径）；调用点须在 atomicWrite 之前
   * （不写半态，EARS C83-②）。undefined/{} 宽容不抛——「缺键 = 本次不动」语义由
   * NoteService 整对象替换承载（§3.3）。
   */
  validateCustom(custom: Record<string, CustomAttrValue> | undefined): void {
    if (custom === undefined) return;
    const keys = Object.keys(custom);
    if (keys.length > CUSTOM_ATTR_MAX_COUNT) {
      throw new ValidationError(`自定义属性数量超限（上限 ${CUSTOM_ATTR_MAX_COUNT}）`);
    }
    for (const key of keys) {
      if (!this.isValidCustomKey(key)) {
        throw new ValidationError(`属性键不合法: ${key}（须为小写字母数字连字符）`);
      }
      this.validateCustomValue(key, custom[key]);
    }
  }

  /**
   * 自定义键名合法性（§3.1 白名单四规则，严写校验与宽读剔除共享单一来源）：
   * kebab-case 小写 ASCII 形态 + 长度 2-64 + 固定键碰撞禁止 + 思源保留前缀禁止。
   */
  private isValidCustomKey(key: string): boolean {
    if (!CUSTOM_ATTR_KEY_PATTERN.test(key)) return false;
    if (key.length < CUSTOM_ATTR_KEY_MIN_LEN || key.length > CUSTOM_ATTR_KEY_MAX_LEN) return false;
    if (FIXED_KEY_SET.has(key)) return false;
    if (key.startsWith(CUSTOM_ATTR_RESERVED_PREFIX)) return false;
    return true;
  }

  /** 自定义属性单值严校验（§3.1 值规则）：string ≤500 码点无控制字符 / number 有限且
   *  |v| ≤ 1e15 / boolean；其余（object/array/null 等）非 v1 标量三型 → 拒。 */
  private validateCustomValue(key: string, value: CustomAttrValue): void {
    if (typeof value === 'string') {
      if ([...value].length > CUSTOM_ATTR_VALUE_MAX_LEN) {
        throw new ValidationError(`属性值超长: ${key}（上限 ${CUSTOM_ATTR_VALUE_MAX_LEN} 字）`);
      }
      if (CUSTOM_ATTR_CONTROL_CHAR_RE.test(value)) {
        throw new ValidationError(`属性值不合法: ${key}（不得包含控制字符——多行内容属正文）`);
      }
      return;
    }
    if (typeof value === 'number') {
      if (!Number.isFinite(value) || Math.abs(value) > CUSTOM_ATTR_NUMBER_MAX) {
        throw new ValidationError(`属性值不合法: ${key}（须为有限数且绝对值不超过 ${CUSTOM_ATTR_NUMBER_MAX}）`);
      }
      return;
    }
    if (typeof value === 'boolean') return;
    throw new ValidationError(`属性值不合法: ${key}（须为文本、数字或布尔）`);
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
   * C83 键序分区（§3.2）：自定义键段置固定键段之后、按字母序（ASCII 码位序——kebab-case
   * 小写键无 locale 歧义）；同键集恒同序 = diff 稳定纪律在自定义段同样成立（插入序随 UI
   * 操作路径漂移——字母序免疫）；空对象/未定义 = 零输出行（可选键省略惯例同款）。
   */
  serialize(meta: FrontMatter, body: string): string {
    const source = meta as unknown as Record<string, unknown>;
    const lines: string[] = ['---'];
    for (const key of FRONTMATTER_KEYS) {
      const value = source[key];
      if (value === undefined) continue;
      lines.push(yamlLine(key, value));
    }
    const custom = meta.custom;
    if (custom !== undefined) {
      for (const key of Object.keys(custom).sort()) {
        lines.push(yamlLine(key, custom[key]));
      }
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
    // 自定义属性（C83 §3.2 buildMeta 扩展）：create 路径与 update 路径校验同闸——
    // 经 validateCustom 严格校验（非法抛 ValidationError，不写半态），合法原样保留
    if (partial.custom !== undefined) {
      this.validateCustom(partial.custom);
      meta.custom = partial.custom;
    }
    return meta;
  }
}