/**
 * C04 笔记模板纯函数模块（批次 3 T03，设计 1.6.1）：零依赖、零 DOM、零 IPC——
 * node 环境直接单测。
 *
 * 内置集 = 代码常量（3 套骨架含结构化小节与 {{date}}/{{time}}/{{cursor}} 占位符，零落盘）；
 * 自定义模板 = .kbmeta/templates/*.md 由 core TemplateService 扫描（本模块不涉及）。
 *
 * 占位符最小集（正则只匹配已知四枚，未知 {{xxx}} 天然原样保留）：
 * {{date}} → 本地时区 YYYY-MM-DD；{{time}} → HH:mm；{{title}} → 传入标题（= 模板名）；
 * {{cursor}} → 记录首个出现的码点偏移并从正文移除（无标记偏移 0 = 正文起始）。
 */

/** 内置模板成员（名称 + 骨架正文） */
export interface TemplateDef {
  name: string;
  body: string;
}

/** 内置 3 套模板常量（会议纪要 / 周报 / 读书笔记；零落盘——代码常量） */
export const BUILTIN_TEMPLATES: readonly TemplateDef[] = [
  {
    name: '会议纪要',
    body: [
      '# 会议纪要',
      '',
      '**日期**：{{date}} {{time}}',
      '',
      '## 参会人',
      '',
      '- ',
      '',
      '## 议题与结论',
      '',
      '- ',
      '',
      '## 行动项',
      '',
      '- [ ] {{cursor}}'
    ].join('\n')
  },
  {
    name: '周报',
    body: [
      '# 周报（{{date}} {{time}}）',
      '',
      '## 本周完成',
      '',
      '- ',
      '',
      '## 问题与风险',
      '',
      '- ',
      '',
      '## 下周计划',
      '',
      '- {{cursor}}'
    ].join('\n')
  },
  {
    name: '读书笔记',
    body: [
      '# 读书笔记：{{title}}',
      '',
      '**日期**：{{date}} {{time}}',
      '',
      '## 核心观点',
      '',
      '- ',
      '',
      '## 摘录',
      '',
      '> ',
      '',
      '## 我的思考',
      '',
      '{{cursor}}'
    ].join('\n')
  }
];

/** 占位符替换产出：最终正文 + 光标偏移（{{cursor}} 首现码点；无标记为 0） */
export interface TemplateDraft {
  body: string;
  cursorOffset: number;
}

/** 占位符替换上下文（date/time 由调用方按本地时区计算传入） */
export interface PlaceholderContext {
  date: string;
  time: string;
  title: string;
}

/**
 * 占位符替换纯函数（设计 1.6.1）：
 * {{date}}/{{time}}/{{title}} 全局替换；{{cursor}} 记录首个出现的码点偏移并从正文移除；
 * 未知 {{xxx}} 原样保留（正则只匹配已知四枚，天然不吞）；多占位符共存正确。
 */
export function applyPlaceholders(body: string, ctx: PlaceholderContext): TemplateDraft {
  let text = body;
  text = text.replace(/\{\{date\}\}/g, ctx.date);
  text = text.replace(/\{\{time\}\}/g, ctx.time);
  text = text.replace(/\{\{title\}\}/g, ctx.title);
  const marker = '{{cursor}}';
  const idx = text.indexOf(marker);
  if (idx < 0) {
    return { body: text, cursorOffset: 0 };
  }
  // 码点偏移：标记起点之前的码点数（Array.from 防代理对切断中文，fuzzy.ts 先例）；
  // 标记移除后该位置即光标落点（前文未变，索引天然对齐）
  const cursorOffset = Array.from(text.slice(0, idx)).length;
  text = text.slice(0, idx) + text.slice(idx + marker.length);
  return { body: text, cursorOffset };
}

/**
 * 默认模板查找（0.16.0 批次 5 T06 C80，设计 D6②——查找序 = 内置优先、自定义次之）：
 * BUILTIN_TEMPLATES 常量先查（name 精确匹配）→ 未命中查自定义 TemplateService 列表
 * （name 精确匹配——TemplateDialog 分组序同源：内置组先 + 自定义组后）→ 两级均未命中
 * （模板已删/名字非法）返回 null（回落空白笔记 + 静默——OQ8③ 零错误噪音，编排层语义）。
 * @param name 配置的默认模板名（trim 后非空——空名调用侧已过滤）
 * @param builtin 内置模板常量（BUILTIN_TEMPLATES 注入——node 可单测）
 * @param custom 自定义模板列表（kb.templateList() 产物；TemplateEntry 结构子集）
 */
export function findDefaultTemplate(
  name: string,
  builtin: readonly TemplateDef[],
  custom: ReadonlyArray<{ name: string; body: string }>
): TemplateDef | null {
  const key = name.trim();
  if (key.length === 0) return null; // 空名防御（调用侧 config 读取已过滤——双保险）
  const hitBuiltin = builtin.find((t) => t.name === key);
  if (hitBuiltin !== undefined) return hitBuiltin;
  const hitCustom = custom.find((t) => t.name === key);
  if (hitCustom !== undefined) return { name: hitCustom.name, body: hitCustom.body };
  return null; // 未命中回落（模板已删——空白笔记静默）
}

/** 本地时区日期 YYYY-MM-DD（{{date}} 替换值） */
export function localDateStamp(now: Date): string {
  const pad = (value: number): string => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** 本地时区时间 HH:mm（{{time}} 替换值） */
export function localTimeLabel(now: Date): string {
  const pad = (value: number): string => String(value).padStart(2, '0');
  return `${pad(now.getHours())}:${pad(now.getMinutes())}`;
}