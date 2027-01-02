/**
 * 模板斜杠菜单开合信号源（0.18.0 批 2 iter-5 C108；DESIGN §5.2/§5.4 + system-design §5.4——
 * lib/slash-menu.ts 信号源族：related-panel.ts/attributes-toggle.ts 先例同族；ADR-003 三档表
 * 「跨组件瞬态共享（同窗口）」档预登记落位面——命令面板 template.insert 与编辑态行首「/」
 * 双入口共享面（OQ9 双入口原则防行为分叉））。
 *
 * 导入纪律：动作绑定层同族（shortcut-table.ts:38-41 头注惯例——允许 import store/kb，不得
 * import 组件；ADR-003 裁定三由单点扩展为模块族——view-state.ts 同批先例）。store.ts 零触碰
 * 红线延续：菜单开合态为会话瞬态不落盘（uiux §5.4 判定表「组件本地 state」档——C83/C88 会话态
 * 不落盘先例），模块级发布订阅 + useSyncExternalStore 快照为唯一共享面；菜单高亮项 =
 * 组件内部 UI 态档（ADR-003 三档表第三档——MarkdownEditor/SlashMenu 本地态承载，本模块不辖）。
 *
 * pending 槽位机制（system-design §5.4）：信号先于编辑器挂载（命令面板入口触发时 MarkdownEditor
 * 未挂载）→ pending 保留至挂载消费（pendingEditorCursor 同款「先信号后消费」模式）。
 * 模板清单获取 = kb.templateList fire-and-forget（缓存至菜单关闭——TemplateDialog :92/:107
 * 空态/失败词族复用：「无匹配模板」/「自定义模板加载失败，请关闭后重试」；内置组常量直出不依赖 IPC）。
 *
 * keydown 状态机 reducer 外提纯函数（system-design §5.2「reducer 外提 lib/slash-menu.ts 纯函数」
 * ——MarkdownEditor 接线消费）：IME 守护 isComposing 零拦截 / ArrowUp/Down roving 线性 clamp
 * 首尾不回绕 / Enter 选中 / Tab 关 + 放行 / Esc 零拦截（全局注册表 closeTopLayer slashMenu 层
 * 单一入口——「浮层组件不得再添加自己的 window 级 Esc 监听」共享约定同口径）。
 * 纯模块零 DOM 零落盘；MarkdownEditor 挂载订阅（卸载自动退订 + 卸载清理关菜单——切笔记随卸载口径）。
 */
import { useSyncExternalStore } from 'react';
import type { TemplateEntry } from '../../shared/ipc';
import { kb } from '../api/kb';

/** 菜单状态切片（开合 + 自定义组缓存三态——loading ≠ empty ≠ failed 口径 DESIGN §5.4） */
export interface SlashMenuState {
  /** 菜单开态（双入口共享单一事实源） */
  open: boolean;
  /** 自定义组清单（template:list 拉取缓存——缓存至菜单关闭；内置组常量直出不在此面） */
  customTemplates: TemplateEntry[];
  /** 自定义组加载中（组区轻文本「正在加载模板…」——loading ≠ empty 口径） */
  loading: boolean;
  /** 自定义组加载失败（组内轻文本「自定义模板加载失败，请关闭后重试」+ 内置组照常） */
  failed: boolean;
}

const DEFAULT_STATE: SlashMenuState = { open: false, customTemplates: [], loading: false, failed: false };

/** 模块级当前切片（引用稳定：仅写入时整体替换——useSyncExternalStore getSnapshot 要求，view-state 同款） */
let current: SlashMenuState = DEFAULT_STATE;
const listeners = new Set<() => void>();

function notify(): void {
  // 快照迭代：监听器回调内再入（如退订）不破坏本次遍历（related-panel 同款防御）
  for (const listener of [...listeners]) {
    listener();
  }
}

function setState(patch: Partial<SlashMenuState>): void {
  current = { ...current, ...patch };
  notify();
}

/** 快照读取（useSyncExternalStore getSnapshot——引用稳定：仅写入面替换） */
export function getSlashMenuState(): SlashMenuState {
  return current;
}

/** 订阅（useSyncExternalStore subscribe——组件卸载自动退订零泄漏，view-state/summary-state 同款） */
export function subscribeSlashMenu(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** 消费面 hook（MarkdownEditor——引用稳定快照 + 自动退订） */
export function useSlashMenuState(): SlashMenuState {
  return useSyncExternalStore(subscribeSlashMenu, getSlashMenuState);
}

// ---- pending 槽位（信号先于编辑器挂载——system-design §5.4；pendingEditorCursor 同款先信号后消费）----

let pendingOpen = false;

/** 消费 pending 开态信号（MarkdownEditor 挂载 effect 一次性消费——true = 曾有 pending 信号且已消费） */
export function consumePendingSlashMenuOpen(): boolean {
  if (!pendingOpen) return false;
  pendingOpen = false;
  return true;
}

// ---- 自定义组清单拉取（fire-and-forget + 代际守卫——关闭/重开陈旧响应零写入）----

let fetchGeneration = 0;

function fetchCustomTemplates(): void {
  const generation = ++fetchGeneration;
  setState({ loading: true, failed: false });
  kb.templateList()
    .then((list) => {
      if (generation !== fetchGeneration) return; // 陈旧响应（菜单已关/已重开）丢弃
      setState({ customTemplates: list, loading: false });
    })
    .catch(() => {
      if (generation !== fetchGeneration) return;
      setState({ customTemplates: [], loading: false, failed: true }); // 组内轻文本披露面（内置组照常）
    });
}

/**
 * 请求开菜单（双入口共享单一函数入口——OQ9：命令面板 template.insert 动作 / 编辑态行首「/」
 * 触发同经此面）：开态置位 + 自定义组拉取 fire-and-forget；订阅者为零（编辑器未挂载）记
 * pending 槽位（挂载消费——先信号后消费模式）。已开 no-op（openCaptureOverlay 守卫同款）。
 */
export function requestSlashMenuOpen(): void {
  if (current.open) return; // 已开 no-op（过滤词累积 = 触发判定重算面承载，零重复拉取）
  pendingOpen = listeners.size === 0;
  setState({ open: true });
  fetchCustomTemplates();
}

/** 菜单关闭（选中插入/Esc/Tab/切笔记卸载共用——关闭 = 状态复位 + 缓存清零「缓存至菜单关闭」口径） */
export function closeSlashMenu(): void {
  fetchGeneration++; // 在途拉取响应作废（关闭后陈旧响应零写入——代际守卫）
  pendingOpen = false;
  setState({ open: false, customTemplates: [], loading: false, failed: false });
}

/**
 * closeTopLayer 尝试关闭斜杠菜单（Esc 序表 slashMenu 层消费——tagColorPicker 之后组末插位，
 * DESIGN §5.9/§10；「Esc 先关菜单再触发编辑态脏检查」前插语义）：true = 曾打开且已关闭
 * （序层消费，后续层不触发）；false = 未打开（序表续下——焦点模式/编辑态脏检查流）。
 */
export function tryCloseSlashMenu(): boolean {
  if (!current.open) return false;
  closeSlashMenu();
  return true;
}

// ---- keydown 状态机 reducer（纯函数外提——system-design §5.2 状态机表逐行映射）----

/** 状态机动作：高亮移动 / 选中插入 / 关闭 / 无操作（零拦截透传） */
export type SlashMenuKeyAction = 'highlight-prev' | 'highlight-next' | 'select' | 'close' | 'none';

/** reducer 产出：拦截判定 + 动作 + roving clamp 后新高亮索引 */
export interface SlashMenuKeydownResult {
  /** 是否拦截事件（preventDefault）——false = 放行（其余键正常透传零输入侵入 DESIGN §5.1） */
  intercept: boolean;
  action: SlashMenuKeyAction;
  /** roving 线性 clamp 后高亮索引（首尾不回绕——回绕为前端自由，登记非契约 §5.2） */
  highlightIndex: number;
}

/**
 * 菜单开启期 keydown 状态机 reducer（MarkdownEditor textarea onKeyDown 消费）：
 * - IME 守护：isComposing（组合期）→ 零拦截（中文输入法组合期零触发——system-design §5.2
 *   「textarea keydown 既有面」守护口径）；
 * - ArrowUp/ArrowDown → roving 高亮线性 clamp 拦截（首尾不回绕）；
 * - Enter → 选中高亮项（默认首匹配）拦截（插入 + 关菜单由调用面执行——纯函数零副作用）；
 * - Tab → 关菜单 + 事件放行（焦点序既有语义零劫持——intercept false）；
 * - Esc → 零拦截放行（全局注册表 closeTopLayer slashMenu 层单一入口——先关菜单再触发编辑态
 *   脏检查；组件自拦截会致单次 Esc 穿透后续层，「浮层组件不得再添加自己的 window 级 Esc 监听」
 *   共享约定同口径）；
 * - 可打印字符（含空格）/Backspace 等 → 零拦截放行（字符正常入正文——过滤累积 = onChange
 *   触发判定重算面承载，正文零侵入；过滤串空时 Backspace 亦放行——菜单随触发判定失效自然闭合）。
 */
export function reduceSlashMenuKeydown(
  key: string,
  isComposing: boolean,
  itemCount: number,
  highlightIndex: number
): SlashMenuKeydownResult {
  if (isComposing) return { intercept: false, action: 'none', highlightIndex };
  const last = Math.max(itemCount - 1, 0);
  switch (key) {
    case 'ArrowUp':
      return { intercept: true, action: 'highlight-prev', highlightIndex: Math.max(highlightIndex - 1, 0) };
    case 'ArrowDown':
      return { intercept: true, action: 'highlight-next', highlightIndex: Math.min(highlightIndex + 1, last) };
    case 'Enter':
      return { intercept: true, action: 'select', highlightIndex };
    case 'Tab':
      return { intercept: false, action: 'close', highlightIndex };
    default:
      return { intercept: false, action: 'none', highlightIndex };
  }
}