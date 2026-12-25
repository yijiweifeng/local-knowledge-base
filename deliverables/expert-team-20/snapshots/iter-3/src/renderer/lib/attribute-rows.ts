/**
 * 属性分区键值行纯助手（0.17.0 批次 1 C83；DESIGN §3.2/§3.4——渲染层前端预检与 YAML
 * 标量自动识别）。严校验单一来源 = core FrontmatterCodec.validateCustom（主进程白名单
 * 终校）；本模块行级预检共享同一规则常量（shared/constants CUSTOM_ATTR_* 族）——
 * 「前端预检 + 主进程终校」双层纪律（system-design §3.4），规则单一来源防漂移。
 * 纯函数零 IO 零 DOM 零 store（renderer lib 纯函数族先例：backup-status / word-count /
 * viewer-find 同纪律）。
 */
import type { CustomAttrValue } from '../../shared/types';
import {
  CUSTOM_ATTR_KEY_PATTERN,
  CUSTOM_ATTR_KEY_MIN_LEN,
  CUSTOM_ATTR_KEY_MAX_LEN,
  CUSTOM_ATTR_VALUE_MAX_LEN,
  CUSTOM_ATTR_NUMBER_MAX,
  CUSTOM_ATTR_RESERVED_PREFIX,
  CUSTOM_ATTR_CONTROL_CHAR_RE,
  FRONTMATTER_KEYS
} from '../../shared/constants';

/** 固定键集合（属性名碰撞禁止判定——系统键名占用防；codec 侧 FIXED_KEY_SET 同源常量） */
const FIXED_KEY_SET: ReadonlySet<string> = new Set(FRONTMATTER_KEYS);

/** 键值行（组件本地编辑态——会话瞬态；值为单一文本框，保存时标量语义自动识别） */
export interface AttributeRow {
  /** 属性名（kebab-case；保存时 trim 形态提交） */
  key: string;
  /** 属性值（文本形态；保存时 trim 后自动识别 string/number/boolean） */
  value: string;
}

/** 标量 → 展示文本（number/boolean 经 String 原生形态——往返保真展示） */
export function attrValueToText(value: CustomAttrValue): string {
  return String(value);
}

/** front-matter custom → 行列表（分区初始化；文件序 = 字母序段序原样保留） */
export function customToRows(custom: Record<string, CustomAttrValue> | undefined): AttributeRow[] {
  if (custom === undefined) return [];
  return Object.keys(custom).map((key) => ({ key, value: attrValueToText(custom[key]) }));
}

/**
 * YAML 标量自动识别（DESIGN §3.2 类型提示口径——识别规则诚实披露，不做逐值类型下拉）：
 * 'true'/'false'（精确匹配）→ boolean；/plain decimal（可选符号、整数部无前导零、或
 * 前导点小数）且有限 → number；其余 → string（trim 形态）。指数形态/十六进制等歧义形不
 * 识别（保持 string——往返稳定优先：识别产物经 codec 序列化后 YAML 反解析类型必保真）。
 */
export function parseAttributeValue(text: string): CustomAttrValue {
  const trimmed = text.trim();
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  if (/^[-+]?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(trimmed) || /^[-+]?\.\d+$/.test(trimmed)) {
    const num = Number(trimmed);
    if (Number.isFinite(num)) return num;
  }
  return trimmed;
}

/** 行级属性名校验（§3.4 编辑态近场错误口径——空/过短/过长/非法字符/系统占用/重复）：
 *  返回中文错误消息或 null（合法）。判定规则与 codec isValidCustomKey 共享同源常量。 */
export function validateAttrKey(key: string, rows: AttributeRow[], index: number): string | null {
  const trimmed = key.trim();
  if (trimmed.length === 0) return '属性名不能为空';
  if (trimmed.length < CUSTOM_ATTR_KEY_MIN_LEN) return `属性名过短（至少 ${CUSTOM_ATTR_KEY_MIN_LEN} 字符）`;
  if (trimmed.length > CUSTOM_ATTR_KEY_MAX_LEN) return `属性名过长（上限 ${CUSTOM_ATTR_KEY_MAX_LEN} 字符）`;
  if (!CUSTOM_ATTR_KEY_PATTERN.test(trimmed)) return '属性名只能使用小写字母、数字与连字符';
  if (FIXED_KEY_SET.has(trimmed)) return '属性名为系统属性名，不能使用';
  if (trimmed.startsWith(CUSTOM_ATTR_RESERVED_PREFIX)) return '属性名使用系统保留前缀，不能使用';
  const duplicated = rows.some((row, i) => i !== index && row.key.trim() === trimmed);
  if (duplicated) return '属性名重复';
  return null;
}

/** 行级属性值校验（§3.4 编辑态近场错误口径——控制字符/超长/数值安全域）：
 *  返回中文错误消息或 null（合法）。 */
export function validateAttrValue(value: string): string | null {
  const trimmed = value.trim();
  if (CUSTOM_ATTR_CONTROL_CHAR_RE.test(trimmed)) {
    return '属性值不能包含控制字符或换行';
  }
  if ([...trimmed].length > CUSTOM_ATTR_VALUE_MAX_LEN) {
    return `属性值过长（上限 ${CUSTOM_ATTR_VALUE_MAX_LEN} 字）`;
  }
  const parsed = parseAttributeValue(trimmed);
  if (typeof parsed === 'number' && Math.abs(parsed) > CUSTOM_ATTR_NUMBER_MAX) {
    return `属性值超出数值安全域（绝对值不超过 ${CUSTOM_ATTR_NUMBER_MAX}）`;
  }
  return null;
}

/** 行列表 → custom 对象（保存时全量提交——§3.3「面板内编辑态即全量」；键取 trim 形态、
 *  值经标量自动识别；行级校验全过后方可调用——双层预检第一闸） */
export function rowsToCustom(rows: AttributeRow[]): Record<string, CustomAttrValue> {
  const custom: Record<string, CustomAttrValue> = {};
  for (const row of rows) {
    custom[row.key.trim()] = parseAttributeValue(row.value);
  }
  return custom;
}