/**
 * 全局快捷键纯逻辑层（C23，v0.8.0 批次 1）：
 * 组合键 spec 解析/规范化/匹配、ShortcutRegistry（注册/冲突检测/枚举）、formatCombo 平台显示、裸键判定。
 * 硬约定：零 DOM、零 store、零 electron 依赖（node 可单测）；命令表与动作绑定在 shortcut-table.ts。
 *
 * 组合键 spec 语法：'mod+k' | 'esc' | '?'（首期单键；多键以空格分隔为未来扩展位，本期无 remap UI）。
 * mod 宽容匹配：spec 的 mod 命中条件为 ctrlKey || metaKey 任一（保留两编辑器现状行为，跨平台不分叉）。
 */

/** 事件形状（KeyboardEvent 的结构子集；纯逻辑模块只认这个形状，便于单测伪造） */
export interface KeyboardEventLike {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
}

/** 帮助面板分组（固定四类，组内按注册序） */
export type ShortcutCategory = '导航' | '编辑' | '面板' | '其他';

/** 单条快捷键定义（id 全局唯一，点分命名；keys 为组合键 spec） */
export interface ShortcutDef {
  /** 全局唯一 id，点分命名：'palette.open' / 'search.focus' / 'editor.save' / 'overlay.close' */
  id: string;
  /** 组合键 spec：'mod+k' | 'esc' | '?'（首期单键） */
  keys: string;
  /** 简体中文描述（帮助面板行文案） */
  label: string;
  /** 帮助面板分组 */
  category: ShortcutCategory;
  /** 条件谓词（接线层注入 store 读取；如 editor.save 仅编辑态）；缺省恒可响应 */
  when?: () => boolean;
  /** 动作 */
  run: () => void;
}

/** 匹配上下文（接线层从 store 快照与 document.activeElement 构造） */
export interface ShortcutContext {
  /** 总开关：config.shortcuts.enabled（config 未加载时缺省 true） */
  enabled: boolean;
  /** 任一浮层打开（只放行 Esc） */
  overlayOpen: boolean;
  /** 焦点在 input/textarea/contenteditable */
  inInput: boolean;
}

/** 组合键 spec 解析结果：修饰键前缀 + 主键 */
export interface ParsedCombo {
  /** 修饰键（'mod' | 'alt' | 'shift'，按 spec 书写序） */
  mods: string[];
  /** 主键（'k' / 'esc' / '?' 等） */
  key: string;
}

/** 合法修饰键前缀集合 */
const MOD_PREFIXES = new Set(['mod', 'alt', 'shift']);

/**
 * 解析组合键 spec：'mod+shift+p' → { mods: ['mod','shift'], key: 'p' }；'?'/  'esc' → 无修饰。
 * 非空校验：spec 为空或缺主键时抛中文错误（开发期失败）。
 */
export function parseCombo(spec: string): ParsedCombo {
  const trimmed = spec.trim();
  if (trimmed.length === 0) {
    throw new Error(`快捷键 spec 不能为空（收到「${spec}」）`);
  }
  const parts = trimmed.split('+');
  const key = parts[parts.length - 1];
  if (key.length === 0) {
    throw new Error(`快捷键 spec 缺少主键（收到「${spec}」）`);
  }
  const mods: string[] = [];
  for (const part of parts.slice(0, -1)) {
    if (!MOD_PREFIXES.has(part)) {
      throw new Error(`快捷键 spec 含非法修饰键「${part}」（收到「${spec}」；合法前缀：mod/alt/shift）`);
    }
    mods.push(part);
  }
  return { mods, key };
}

/**
 * 规范化键盘事件为组合键字符串（与 spec 同构，供查表）：
 * - Escape → 'esc'；
 * - 单字符符号键（如 '?'，非字母数字）→ 键本身（忽略修饰键位——字符本身已蕴含 shift 状态）；
 * - 其余 → (ctrlKey||metaKey ? 'mod+' : '') + (altKey ? 'alt+' : '') + (shiftKey && key.length > 1 ? 'shift+' : '') + key.toLowerCase()。
 */
export function normalizeCombo(event: KeyboardEventLike): string {
  if (event.key === 'Escape') return 'esc';
  // 单字符符号键：字符本身已蕴含 shift 状态（如 US 布局 '?' 必带 shift），忽略修饰键位
  if (event.key.length === 1 && !/[\p{L}\p{N}]/u.test(event.key)) return event.key;
  let combo = '';
  if (event.ctrlKey || event.metaKey) combo += 'mod+';
  if (event.altKey) combo += 'alt+';
  if (event.shiftKey && event.key.length > 1) combo += 'shift+';
  return combo + event.key.toLowerCase();
}

/** 规范化 spec 为查表键（去空白；与 normalizeCombo 输出同构） */
export function normalizeSpec(spec: string): string {
  return spec.trim().toLowerCase();
}

/** 裸键判定：spec 不含 mod/alt/shift 即裸键（'esc'、'?'） */
export function isBareDef(def: ShortcutDef): boolean {
  return parseCombo(def.keys).mods.length === 0;
}

/** Esc 定义判定（组合键规范化后为 'esc'）：浮层放行与输入态豁免的唯一依据 */
export function isEscDef(def: ShortcutDef): boolean {
  return normalizeSpec(def.keys) === 'esc';
}

/**
 * 平台键位文案（帮助面板与 SearchBar chip 共用，平台文案单一来源）：
 * 'mod+k' → isMac ? '⌘ K' : 'Ctrl K'；'esc' → 'Esc'；'?' → '?'。
 */
export function formatCombo(spec: string, isMac: boolean): string {
  const { mods, key } = parseCombo(spec);
  const parts: string[] = [];
  for (const mod of mods) {
    if (mod === 'mod') parts.push(isMac ? '⌘' : 'Ctrl');
    else if (mod === 'alt') parts.push(isMac ? '⌥' : 'Alt');
    else parts.push(isMac ? '⇧' : 'Shift');
  }
  const keyText = key === 'esc' ? 'Esc' : key.toUpperCase();
  parts.push(keyText);
  return parts.join(' ');
}

/**
 * 快捷键注册表：注册即校验冲突（重复 id 或重复组合键直接抛中文错误，开发期失败，禁止运行期静默去重）。
 * match 判定序（短路，设计 1.5.3）：
 * 1. 总开关关 → null（全部静默，含 Esc/S/K/?）；
 * 2. 按规范化 combo 查表，无命中 → null；
 * 3. 浮层开且非 Esc → null（浮层只放行 Esc；浮层自身按键由组件本地处理）；
 * 4. 输入态且裸键且非 Esc → null（Esc 与带修饰键组合不受输入态限制）；
 * 5. when 谓词为假 → null；否则返回 def。
 */
export class ShortcutRegistry {
  private readonly byId = new Map<string, ShortcutDef>();
  private readonly byCombo = new Map<string, ShortcutDef>();

  /** 注册一条快捷键；id 或组合键冲突时抛中文错误（不覆盖、不去重） */
  register(def: ShortcutDef): void {
    const existingId = this.byId.get(def.id);
    if (existingId !== undefined) {
      throw new Error(`快捷键冲突：id「${def.id}」已被注册（组合键「${existingId.keys}」），不能重复注册`);
    }
    const combo = normalizeSpec(def.keys);
    parseCombo(def.keys); // spec 合法性校验（非法修饰键/缺主键在注册期即抛错）
    const existingCombo = this.byCombo.get(combo);
    if (existingCombo !== undefined) {
      throw new Error(
        `快捷键冲突：组合键「${def.keys}」已被「${existingCombo.id}」（${existingCombo.label}）注册，不能重复注册「${def.id}」`
      );
    }
    this.byId.set(def.id, def);
    this.byCombo.set(combo, def);
  }

  /** 注销一条快捷键（不存在时静默） */
  unregister(id: string): void {
    const def = this.byId.get(id);
    if (def === undefined) return;
    this.byId.delete(id);
    this.byCombo.delete(normalizeSpec(def.keys));
  }

  /** 清空注册表 */
  clear(): void {
    this.byId.clear();
    this.byCombo.clear();
  }

  /** 枚举已注册快捷键（注册序） */
  list(): readonly ShortcutDef[] {
    return [...this.byId.values()];
  }

  /** 按组合键 spec 查找定义（不存在返回 undefined） */
  findCombo(keys: string): ShortcutDef | undefined {
    return this.byCombo.get(normalizeSpec(keys));
  }

  /** 事件匹配（判定序见类注释）；未命中或被互斥规则拦截返回 null */
  match(event: KeyboardEventLike, ctx: ShortcutContext): ShortcutDef | null {
    if (!ctx.enabled) return null;
    const def = this.byCombo.get(normalizeCombo(event));
    if (def === undefined) return null;
    if (ctx.overlayOpen && !isEscDef(def)) return null;
    if (ctx.inInput && isBareDef(def) && !isEscDef(def)) return null;
    if (def.when !== undefined && !def.when()) return null;
    return def;
  }
}