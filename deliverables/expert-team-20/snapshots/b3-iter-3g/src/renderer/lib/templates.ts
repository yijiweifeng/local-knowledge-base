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
 *
 * C108 增量（0.18.0 批 2 iter-5）：斜杠面纯函数三枚 findSlashTrigger / filterSlashTemplates /
 * applyTemplateInsert（DESIGN §5 / system-design §5——落位提案 = templates.ts 扩展，C04 模板域
 * 纯函数族中枢同层域聚；test-plan §5 iter-5 行授权面）。过滤复用同层 fuzzy.ts fuzzyRank 同口径
 * （TemplateDialog.tsx:60-64 先例）——「零依赖」口径 = 零 DOM/零 IPC/零 store，同层纯函数模块
 * 复用不破坏 node 直接单测面（fuzzy.ts 头注同款零依赖声明）。
 *
 * 批 3 iter-3g 增量（0.19.0 治理搭载 4a，system-design §6.4）：BUILTIN_DESCRIPTIONS / customSummary
 * 单源化（模板域语义归属——摘要词族前 TemplateDialog/SlashMenu 逐模块双副本退役，两消费面 import
 * 改址零行为变化；文案与截断口径 verbatim 迁出）。
 */
import { fuzzyRank } from './fuzzy';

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

/** 内置模板摘要描述（单源——批 3 iter-3g 治理搭载 4a：前 TemplateDialog/SlashMenu 逐模块双副本退役；
 * 模板域语义归属 = BUILTIN_TEMPLATES 邻近区；文案 verbatim 与双副本现值实测一致） */
export const BUILTIN_DESCRIPTIONS: Record<string, string> = {
  会议纪要: '日期 / 参会人 / 议题结论 / 行动项结构化记录',
  周报: '本周完成、问题风险与下周计划',
  读书笔记: '核心观点、摘录与思考'
};

/** 自定义模板摘要：正文首个非空行（40 码点截断 Array.from 防代理对——单源 verbatim 迁出，iter-3g 4a） */
export function customSummary(body: string): string {
  const line = body.split('\n').map((l) => l.trim()).find((l) => l.length > 0) ?? '';
  const chars = Array.from(line);
  return chars.length > 40 ? `${chars.slice(0, 40).join('')}…` : line;
}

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

// ---- C108 模板斜杠命令与变量增强（0.18.0 批 2 iter-5；DESIGN §5 / system-design §5）----

/** 斜杠触发命中（findSlashTrigger 产出）：触发「/」码点偏移 + 过滤词（「/」后至光标文本——§5.1 零独立输入框） */
export interface SlashTrigger {
  /** 触发「/」的码点偏移（行首判定命中位——applyTemplateInsert 插入锚点） */
  slashIndex: number;
  /** 过滤词 = 「/」后至光标文本（含空格——§5.4 边界：「/」后输入空格 = 过滤词字符） */
  filter: string;
}

/** 斜杠菜单分组产物（filterSlashTemplates 产出——分组序 TemplateDialog 同源：内置组先/自定义组后） */
export interface SlashTemplateGroups {
  /** 内置组过滤产物（BUILTIN_TEMPLATES 常量面——fuzzyRank 同口径） */
  builtin: TemplateDef[];
  /** 自定义组过滤产物（template:list 拉取面——fuzzyRank 同口径） */
  custom: Array<{ name: string; body: string }>;
}

/** 菜单过滤 limit（TemplateDialog.tsx:61/65 limit 50 先例同口径——模板量级零截断） */
const SLASH_MENU_TEMPLATE_LIMIT = 50;

/**
 * 行首「/」触发判定纯函数（C108-①；DESIGN §5.1/C-11——行首 = 行内首个非空白字符位，
 * 防行中误触：路径「E:/tool」、分数「3/4」等行中「/」高频存在；Notion/Logseq 行首触发同族惯例）：
 * 码点偏移口径（Array.from 防代理对切断——applyPlaceholders cursorOffset/fuzzy.ts 同族）；
 * 当前行内后扫最近「/」且其为行内首个非空白字符位 → 命中（行首语义 = 同一行内判定——
 * 扫描不越行界，跨行零触发）；filter = 「/」后至光标文本（含空格——§5.4 边界）。
 * 单点判定边缘口径（测试头注登记披露）：同行多「/」取后扫最近者，非行内首个非空白位 →
 * null（菜单开合生命周期 = 组件状态机面承载——本函数 = 单点触发判定证据面）。
 */
export function findSlashTrigger(text: string, cursorOffset: number): SlashTrigger | null {
  const cps = Array.from(text);
  const cursor = Math.min(Math.max(cursorOffset, 0), cps.length);
  // 当前行起点：光标前最近换行符之后（行首语义 = 同一行内判定——跨行零触发）
  let lineStart = cursor;
  while (lineStart > 0 && cps[lineStart - 1] !== '\n') lineStart--;
  // 行内首个非空白字符位（C-11 行首口径——逐字符 trim 判定，与「光标前文本 trim 为空」同源语义）
  let firstNonWs = -1;
  for (let i = lineStart; i < cursor; i++) {
    if (cps[i].trim().length > 0) {
      firstNonWs = i;
      break;
    }
  }
  // 后扫最近「/」（限当前行内——不越行界）
  let slashIndex = -1;
  for (let i = cursor - 1; i >= lineStart; i--) {
    if (cps[i] === '/') {
      slashIndex = i;
      break;
    }
  }
  if (slashIndex < 0) return null;
  if (firstNonWs !== slashIndex) return null; // 最近「/」非行内首个非空白位（行中防误触——C-11 理由②③）
  return { slashIndex, filter: cps.slice(slashIndex + 1, cursor).join('') };
}

/**
 * 模板集过滤纯函数（C108-①；DESIGN §5.1——内置组（BUILTIN_TEMPLATES 常量直出不依赖 IPC）+
 * 自定义组（template:list 既有频道拉取面）两组；fuzzyRank 同口径 TemplateDialog.tsx:60-64 先例：
 * 空词全集原序（基线分保持输入序）/层级序 全等 > 前缀 > 子串 > 子序列/不匹配剔除）。
 */
export function filterSlashTemplates(
  builtin: readonly TemplateDef[],
  custom: ReadonlyArray<{ name: string; body: string }>,
  keyword: string
): SlashTemplateGroups {
  return {
    builtin: fuzzyRank(keyword, builtin.map((t) => ({ text: t.name, value: t })), SLASH_MENU_TEMPLATE_LIMIT).map((m) => m.item),
    custom: fuzzyRank(keyword, custom.map((t) => ({ text: t.name, value: t })), SLASH_MENU_TEMPLATE_LIMIT).map((m) => m.item)
  };
}

/**
 * 模板插入合成纯函数（C108-②；DESIGN §5.2 四步）：
 * ① 触发「/」移除（命令前缀非内容——替换语义；EARS「插入语义不覆盖既有内容」指模板不覆盖正文
 * 既有文本，前缀移除为菜单语义）——slashIndex 码点位为「/」则移除，非「/」形态防御性原样保全
 * （零覆盖纪律）；② applyPlaceholders 变量渲染（既有纯函数零改动——{{date}}/{{time}} 本地时区
 * ctx 透传、{{title}} = 当前笔记 meta.title（C-12 调用方注入零模板名耦合）、{{cursor}} 落位）；
 * ③ 合成插入（既有内容前后字节保全）；④ cursorOffset = slashIndex + 模板内偏移（码点合成——
 * Array.from 口径同族）。无 {{cursor}} 模板的落位语义 = 设计待定（test-plan §7.2 登记——本函数
 * 只钉码点合成分布，无标记时 applyPlaceholders 既有 cursorOffset 0 口径天然承接）。
 */
export function applyTemplateInsert(
  body: string,
  slashIndex: number,
  templateBody: string,
  ctx: PlaceholderContext
): TemplateDraft {
  const cps = Array.from(body);
  const at = Math.min(Math.max(slashIndex, 0), cps.length); // 防御夹取（调用面契约内恒合法）
  const prefixRemoved = at < cps.length && cps[at] === '/';
  const head = cps.slice(0, at);
  const tail = prefixRemoved ? cps.slice(at + 1) : cps.slice(at);
  const draft = applyPlaceholders(templateBody, ctx); // ② 既有纯函数零改动
  return {
    body: head.join('') + draft.body + tail.join(''), // ③ 前后字节保全合成
    cursorOffset: at + draft.cursorOffset // ④ 码点合成
  };
}