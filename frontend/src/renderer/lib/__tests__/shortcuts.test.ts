/**
 * 全局快捷键体系单测（C23，T02；node 环境——shortcuts.ts 零 DOM/store 依赖硬约定 + shortcut-table 经 store 绑定）：
 * 组合键解析/规范化（Escape→esc、符号键忽略修饰位、mod 宽容 Ctrl/Cmd）、注册冲突抛错、
 * 三档互斥判定序（总开关/浮层/输入态）、when 谓词、formatCombo 平台文案、命令表无冲突与必备 id。
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  ShortcutRegistry,
  formatCombo,
  isBareDef,
  normalizeCombo,
  normalizeSpec,
  parseCombo,
  type KeyboardEventLike,
  type ShortcutContext,
  type ShortcutDef
} from '../shortcuts';
import { buildShortcutTable, shortcutRegistry } from '../shortcut-table';
import { bulkExportPdfSelected, bulkTrashSelected, clearSelection, closeInNoteFind, closeMergeConfirm, closeUnsavedChanges, confirmMergeNotes, createBlankNote, dismissPdfBatchResult, duplicateCurrentNote, handleWindowCloseRequest, openMergeConfirm, respondQuitHandshake, startEditing, store, toggleInNoteFindCaseSensitive, toggleInNoteFindRegex, toggleShowCompletedTodos, toggleTodoView } from '../../state/store';
import { buildCommandActions } from '../commands';
import type { BulkProgress, BulkResult, Note } from '../../../shared/types';
import type { PdfBatchResult } from '../bulk-pdf-plan';

/** 测试用最小笔记对象（focus.toggle when 守卫的「有选中」断言用） */
const TEST_NOTE: Note = {
  meta: { id: 'test-note', type: 'note', title: '测试笔记', tags: [], createdAt: '', updatedAt: '' },
  body: '',
  relativePath: 'notes/test-note.md'
};

/** 伪造键盘事件（KeyboardEventLike 结构子集） */
function ev(key: string, opts: Partial<Pick<KeyboardEventLike, 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey'>> = {}): KeyboardEventLike {
  return { key, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, ...opts };
}

/** 构造匹配上下文（缺省全开：总开关开、无浮层、非输入态） */
function ctx(opts: Partial<ShortcutContext> = {}): ShortcutContext {
  return { enabled: true, overlayOpen: false, inInput: false, ...opts };
}

/** 构造测试用快捷键定义 */
function def(id: string, keys: string, opts: Partial<ShortcutDef> = {}): ShortcutDef {
  return { id, keys, label: `测试-${id}`, category: '其他', run: () => undefined, ...opts };
}

describe('组合键 spec 解析（parseCombo）', () => {
  it("'mod+k' / 'esc' / '?' / 'mod+shift+p' 解析为修饰键前缀 + 主键", () => {
    expect(parseCombo('mod+k')).toEqual({ mods: ['mod'], key: 'k' });
    expect(parseCombo('esc')).toEqual({ mods: [], key: 'esc' });
    expect(parseCombo('?')).toEqual({ mods: [], key: '?' });
    expect(parseCombo('mod+shift+p')).toEqual({ mods: ['mod', 'shift'], key: 'p' });
    expect(parseCombo('alt+f')).toEqual({ mods: ['alt'], key: 'f' });
  });

  it('空 spec / 缺主键 / 非法修饰键抛中文错误（开发期失败）', () => {
    expect(() => parseCombo('')).toThrow(/不能为空/);
    expect(() => parseCombo('mod+')).toThrow(/缺少主键/);
    expect(() => parseCombo('ctrl+k')).toThrow(/非法修饰键/);
  });
});

describe('事件规范化（normalizeCombo）', () => {
  it('Escape → esc；大小写混合的多字符键小写化', () => {
    expect(normalizeCombo(ev('Escape'))).toBe('esc');
    expect(normalizeCombo(ev('Enter'))).toBe('enter');
    expect(normalizeCombo(ev('F2'))).toBe('f2');
  });

  it('单字符符号键忽略修饰键位（字符本身已蕴含 shift 状态）', () => {
    expect(normalizeCombo(ev('?'))).toBe('?');
    expect(normalizeCombo(ev('?', { shiftKey: true }))).toBe('?');
    expect(normalizeCombo(ev('?', { ctrlKey: true, shiftKey: true }))).toBe('?');
  });

  it('mod 宽容匹配：Ctrl 或 Cmd 任一都归一为 mod+', () => {
    expect(normalizeCombo(ev('k', { ctrlKey: true }))).toBe('mod+k');
    expect(normalizeCombo(ev('k', { metaKey: true }))).toBe('mod+k');
    expect(normalizeCombo(ev('k', { ctrlKey: true, metaKey: true }))).toBe('mod+k');
    expect(normalizeCombo(ev('s', { metaKey: true }))).toBe('mod+s');
  });

  it('裸键与 alt/shift 前缀拼装', () => {
    expect(normalizeCombo(ev('k'))).toBe('k');
    expect(normalizeCombo(ev('k', { altKey: true }))).toBe('alt+k');
    expect(normalizeCombo(ev('Enter', { shiftKey: true }))).toBe('shift+enter');
    expect(normalizeCombo(ev('p', { shiftKey: true, ctrlKey: true }))).toBe('mod+p');
  });

  it('normalizeSpec 与 normalizeCombo 输出同构（小写去空白）', () => {
    expect(normalizeSpec(' MOD+K ')).toBe('mod+k');
    expect(normalizeSpec('Esc')).toBe('esc');
  });
});

describe('裸键判定（isBareDef）', () => {
  it('不含 mod/alt/shift 即裸键', () => {
    expect(isBareDef(def('a', 'esc'))).toBe(true);
    expect(isBareDef(def('b', '?'))).toBe(true);
    expect(isBareDef(def('c', 'mod+k'))).toBe(false);
    expect(isBareDef(def('d', 'alt+f'))).toBe(false);
  });
});

describe('ShortcutRegistry 注册与冲突检测', () => {
  it('注册后可枚举（注册序）与按 spec 查找', () => {
    const reg = new ShortcutRegistry();
    reg.register(def('x', 'mod+k'));
    reg.register(def('y', 'esc'));
    expect(reg.list().map((d) => d.id)).toEqual(['x', 'y']);
    expect(reg.findCombo('mod+k')?.id).toBe('x');
    expect(reg.findCombo('MOD+K')?.id).toBe('x'); // spec 大小写不敏感
    expect(reg.findCombo('mod+o')).toBeUndefined();
  });

  it('重复组合键注册抛中文冲突错误（不覆盖、不去重）', () => {
    const reg = new ShortcutRegistry();
    reg.register(def('search.focus', 'mod+k'));
    expect(() => reg.register(def('palette.open', 'mod+k'))).toThrow(/快捷键冲突/);
    expect(reg.list()).toHaveLength(1); // 冲突注册不改变注册表
  });

  it('重复 id 注册抛中文冲突错误', () => {
    const reg = new ShortcutRegistry();
    reg.register(def('editor.save', 'mod+s'));
    expect(() => reg.register(def('editor.save', 'mod+alt+s'))).toThrow(/快捷键冲突/);
  });

  it('unregister 后组合键可被复用；clear 清空', () => {
    const reg = new ShortcutRegistry();
    reg.register(def('a', 'mod+k'));
    reg.unregister('a');
    expect(() => reg.register(def('b', 'mod+k'))).not.toThrow();
    reg.unregister('not-exist'); // 不存在时静默
    reg.register(def('c', 'esc'));
    reg.clear();
    expect(reg.list()).toHaveLength(0);
    expect(() => reg.register(def('d', 'esc'))).not.toThrow();
  });

  it('非法 spec 在注册期即抛错', () => {
    const reg = new ShortcutRegistry();
    expect(() => reg.register(def('bad', 'ctrl+k'))).toThrow(/非法修饰键/);
  });
});

describe('match 互斥判定序（设计 1.5.3）', () => {
  const reg = new ShortcutRegistry();
  reg.register(def('search.focus', 'mod+k'));
  reg.register(def('editor.save', 'mod+s', { when: () => store.getSnapshot().editing === true }));
  reg.register(def('overlay.close', 'esc'));
  reg.register(def('help.open', '?'));

  it('总开关关：全部静默（含 Esc/S/K/?）', () => {
    expect(reg.match(ev('Escape'), ctx({ enabled: false }))).toBeNull();
    expect(reg.match(ev('s', { ctrlKey: true }), ctx({ enabled: false }))).toBeNull();
    expect(reg.match(ev('k', { ctrlKey: true }), ctx({ enabled: false }))).toBeNull();
    expect(reg.match(ev('?'), ctx({ enabled: false }))).toBeNull();
  });

  it('未注册组合返回 null', () => {
    expect(reg.match(ev('j', { ctrlKey: true }), ctx())).toBeNull();
  });

  it('浮层开：只放行 Esc，其余组合静默', () => {
    expect(reg.match(ev('Escape'), ctx({ overlayOpen: true }))?.id).toBe('overlay.close');
    expect(reg.match(ev('k', { ctrlKey: true }), ctx({ overlayOpen: true }))).toBeNull();
    expect(reg.match(ev('?'), ctx({ overlayOpen: true }))).toBeNull();
  });

  it('输入态：裸键 ? 被拦；Esc 与带修饰键组合放行', () => {
    expect(reg.match(ev('?'), ctx({ inInput: true }))).toBeNull();
    expect(reg.match(ev('Escape'), ctx({ inInput: true }))?.id).toBe('overlay.close');
    // editor.save 带 when 谓词（仅编辑态）：输入态 + 编辑态下带修饰键组合放行
    store.set({ editing: true });
    try {
      expect(reg.match(ev('s', { ctrlKey: true }), ctx({ inInput: true }))?.id).toBe('editor.save');
      expect(reg.match(ev('k', { metaKey: true }), ctx({ inInput: true }))?.id).toBe('search.focus');
    } finally {
      store.set({ editing: false });
    }
  });

  it('when 谓词为假不响应（editor.save 仅编辑态）', () => {
    store.set({ editing: false });
    expect(reg.match(ev('s', { ctrlKey: true }), ctx())).toBeNull();
    store.set({ editing: true });
    try {
      expect(reg.match(ev('s', { ctrlKey: true }), ctx())?.id).toBe('editor.save');
    } finally {
      store.set({ editing: false });
    }
  });

  it('浮层开 + 输入态叠加：Esc 仍放行（浮层只放行 Esc 优先）', () => {
    expect(reg.match(ev('Escape'), ctx({ overlayOpen: true, inInput: true }))?.id).toBe('overlay.close');
  });
});

describe('formatCombo 平台文案（帮助面板与 chip 共用单一来源）', () => {
  it('mod 组合键按平台显示 Ctrl / ⌘', () => {
    expect(formatCombo('mod+k', false)).toBe('Ctrl K');
    expect(formatCombo('mod+k', true)).toBe('⌘ K');
    expect(formatCombo('mod+shift+p', false)).toBe('Ctrl Shift P');
    expect(formatCombo('alt+f', true)).toBe('⌥ F');
  });

  it('esc 与符号键的平台无关文案', () => {
    expect(formatCombo('esc', false)).toBe('Esc');
    expect(formatCombo('esc', true)).toBe('Esc');
    expect(formatCombo('?', false)).toBe('?');
    expect(formatCombo('?', true)).toBe('?');
  });
});

describe('命令表（shortcut-table.ts）', () => {
  it('buildShortcutTable() 全量注册无冲突（新注册表逐一注册不抛错）', () => {
    const reg = new ShortcutRegistry();
    expect(() => {
      for (const d of buildShortcutTable()) reg.register(d);
    }).not.toThrow();
    expect(reg.list()).toHaveLength(buildShortcutTable().length);
  });

  it('必备 id 齐全且键位符合当前迭代命令表（T03：search.focus 迁 mod+f、palette.open 占 mod+k）', () => {
    const table = buildShortcutTable();
    const byId = new Map(table.map((d) => [d.id, d]));
    expect(byId.get('search.focus')?.keys).toBe('mod+f'); // T03 起：Ctrl/Cmd+K 让位命令面板
    expect(byId.get('editor.save')?.keys).toBe('mod+s');
    expect(byId.get('overlay.close')?.keys).toBe('esc');
    expect(byId.get('help.open')?.keys).toBe('?');
    expect(byId.get('palette.open')?.keys).toBe('mod+k'); // T03 接管 Ctrl/Cmd+K
    expect(byId.get('editor.save')?.category).toBe('编辑');
    expect(byId.get('search.focus')?.category).toBe('导航');
    expect(byId.get('palette.open')?.category).toBe('面板');
  });

  it('T03 增量：mod+k 命中命令面板打开动作（search.focus 已迁 mod+f，不再占用）', () => {
    const reg = new ShortcutRegistry();
    for (const d of buildShortcutTable()) reg.register(d);
    expect(reg.match(ev('k', { ctrlKey: true }), ctx())?.id).toBe('palette.open');
    expect(reg.match(ev('k', { metaKey: true }), ctx())?.id).toBe('palette.open');
    expect(reg.match(ev('f', { ctrlKey: true }), ctx())?.id).toBe('search.focus');
  });

  it('T03 增量：palette.open 动作打开面板（互斥断言：切换器字段 T04 落地后补双向）', () => {
    const palette = buildShortcutTable().find((d) => d.id === 'palette.open')!;
    store.set({ commandPaletteOpen: false });
    palette.run();
    expect(store.getSnapshot().commandPaletteOpen).toBe(true);
    store.set({ commandPaletteOpen: false });
  });

  it('T04 增量：switcher.open 占 mod+o（导航类），注册表 mod+o 命中切换器', () => {
    const table = buildShortcutTable();
    const switcher = table.find((d) => d.id === 'switcher.open');
    expect(switcher).toBeDefined();
    expect(switcher!.keys).toBe('mod+o');
    expect(switcher!.category).toBe('导航');
    const reg = new ShortcutRegistry();
    for (const d of table) reg.register(d);
    expect(reg.match(ev('o', { ctrlKey: true }), ctx())?.id).toBe('switcher.open');
    expect(reg.match(ev('o', { metaKey: true }), ctx())?.id).toBe('switcher.open');
  });

  it('T04 增量：面板/切换器打开动作互斥双向断言（开一个必关另一个）', () => {
    const byId = new Map(buildShortcutTable().map((d) => [d.id, d]));
    // 开面板必关切换器
    store.set({ commandPaletteOpen: false, quickSwitcherOpen: true });
    byId.get('palette.open')!.run();
    expect(store.getSnapshot().commandPaletteOpen).toBe(true);
    expect(store.getSnapshot().quickSwitcherOpen).toBe(false);
    // 开切换器必关面板
    store.set({ commandPaletteOpen: true, quickSwitcherOpen: false });
    byId.get('switcher.open')!.run();
    expect(store.getSnapshot().quickSwitcherOpen).toBe(true);
    expect(store.getSnapshot().commandPaletteOpen).toBe(false);
    store.set({ commandPaletteOpen: false, quickSwitcherOpen: false });
  });

  it('T04 增量：Esc 分层序——面板在切换器之前（先关最上层，关闭即止）', () => {
    const close = buildShortcutTable().find((d) => d.id === 'overlay.close')!;
    store.set({ commandPaletteOpen: true, quickSwitcherOpen: true });
    close.run();
    expect(store.getSnapshot().commandPaletteOpen).toBe(false);
    expect(store.getSnapshot().quickSwitcherOpen).toBe(true); // 关闭即止：不动下一层
    close.run();
    expect(store.getSnapshot().quickSwitcherOpen).toBe(false);
  });

  it('T03 增量：Esc 分层最上层为命令面板（面板开着先关面板）', () => {
    const close = buildShortcutTable().find((d) => d.id === 'overlay.close')!;
    store.set({ commandPaletteOpen: true, shortcutHelpOpen: true });
    close.run();
    expect(store.getSnapshot().commandPaletteOpen).toBe(false);
    expect(store.getSnapshot().shortcutHelpOpen).toBe(true); // 关闭即止：不动下一层
    store.set({ shortcutHelpOpen: false });
  });

  it('每条定义 label 非空（帮助面板行文案）且单例注册表与命令表一致', () => {
    for (const d of buildShortcutTable()) {
      expect(d.label.length, `${d.id} label 为空`).toBeGreaterThan(0);
    }
    expect(shortcutRegistry.list().map((d) => d.id)).toEqual(buildShortcutTable().map((d) => d.id));
  });

  it('search.focus / editor.save 动作经 store 计数字段触达（只增不清零）', () => {
    const table = new Map(buildShortcutTable().map((d) => [d.id, d]));
    const before = store.getSnapshot().searchFocusTick;
    table.get('search.focus')!.run();
    expect(store.getSnapshot().searchFocusTick).toBe(before + 1);
    const saveBefore = store.getSnapshot().editorSaveTick;
    table.get('editor.save')!.run();
    expect(store.getSnapshot().editorSaveTick).toBe(saveBefore + 1);
  });

  it('overlay.close 分层：帮助面板开着先关面板，其次退出编辑，最后清搜索态', () => {
    const close = buildShortcutTable().find((d) => d.id === 'overlay.close')!;
    // 层 1：浮层
    store.set({ shortcutHelpOpen: true, editing: true, searchQuery: 'x', searchHits: [] });
    close.run();
    expect(store.getSnapshot().shortcutHelpOpen).toBe(false);
    expect(store.getSnapshot().editing).toBe(true); // 关闭即止：不动下一层
    // 层 2：编辑态
    close.run();
    expect(store.getSnapshot().editing).toBe(false);
    // 层 3：搜索态
    expect(store.getSnapshot().searchQuery).toBe('x');
    close.run();
    expect(store.getSnapshot().searchHits).toBeNull();
    expect(store.getSnapshot().searchQuery).toBe('');
    // 全空：静默无副作用
    expect(() => close.run()).not.toThrow();
  });

  it('help.open 动作打开帮助面板', () => {
    const open = buildShortcutTable().find((d) => d.id === 'help.open')!;
    store.set({ shortcutHelpOpen: false });
    open.run();
    expect(store.getSnapshot().shortcutHelpOpen).toBe(true);
    store.set({ shortcutHelpOpen: false });
  });

  // ---- 批次 2 T03 增量：C20 焦点模式（设计 §8 固定序表同步：浮层 → 焦点 → 编辑态 → 搜索态）----

  it('T03 增量：mod+e 注册 focus.toggle（全表无冲突，Ctrl/Cmd+E 均命中）', () => {
    const table = buildShortcutTable();
    const focus = table.find((d) => d.id === 'focus.toggle');
    expect(focus).toBeDefined();
    expect(focus!.keys).toBe('mod+e');
    expect(focus!.label).toBe('切换焦点模式');
    expect(focus!.category).toBe('导航');
    const reg = new ShortcutRegistry();
    for (const d of table) reg.register(d); // 全表注册不抛错：mod+e 与既有 k/o/f/s/?/Esc 无冲突
    // when 守卫要求有选中且非编辑态：先置 store 状态再断言 match 命中
    store.set({ selected: TEST_NOTE, selectedId: TEST_NOTE.meta.id, editing: false, bulkProgress: null, focusMode: false });
    try {
      expect(reg.match(ev('e', { ctrlKey: true }), ctx())?.id).toBe('focus.toggle');
      expect(reg.match(ev('e', { metaKey: true }), ctx())?.id).toBe('focus.toggle');
    } finally {
      store.set({ selected: null, selectedId: null, focusMode: false });
    }
  });

  it('T03 增量：focus.toggle when 守卫——无选中/编辑态/批量运行中不响应', () => {
    const focus = buildShortcutTable().find((d) => d.id === 'focus.toggle')!;
    store.set({ selected: null, selectedId: null, editing: false, bulkProgress: null, focusMode: false });
    // 无选中 → 不响应
    expect(focus.when!()).toBe(false);
    // 有选中 + 编辑态 → 不响应
    store.set({ selected: TEST_NOTE, selectedId: TEST_NOTE.meta.id, editing: true });
    expect(focus.when!()).toBe(false);
    // 有选中 + 批量任务运行中 → 不响应（when 守卫与动作内守卫双保险）
    store.set({
      editing: false,
      bulkProgress: { runId: 'r1', operation: 'trash', state: 'running', current: 0, total: 1, successCount: 0, skipCount: 0, failCount: 0 }
    });
    expect(focus.when!()).toBe(false);
    // 有选中 + 非编辑态 + 无批量运行 → 响应
    store.set({ bulkProgress: null });
    expect(focus.when!()).toBe(true);
    store.set({ selected: null, selectedId: null });
  });

  it('T03 增量：focus.toggle run——切换 focusMode；进入顺带清批量态，运行中 no-op 静默', () => {
    const focus = buildShortcutTable().find((d) => d.id === 'focus.toggle')!;
    store.set({
      selected: TEST_NOTE, selectedId: TEST_NOTE.meta.id, editing: false, bulkProgress: null,
      focusMode: false, bulkMode: true, bulkSelectedIds: ['a', 'b']
    });
    focus.run(); // 进入：顺带退出批量管理（与 toggleBulkMode 关闭同语义）
    expect(store.getSnapshot().focusMode).toBe(true);
    expect(store.getSnapshot().bulkMode).toBe(false);
    expect(store.getSnapshot().bulkSelectedIds).toEqual([]);
    focus.run(); // 再点退出
    expect(store.getSnapshot().focusMode).toBe(false);
    // 批量任务运行中：no-op 静默（动作内守卫）
    store.set({ bulkProgress: { runId: 'r2', operation: 'tag', state: 'running', current: 0, total: 2, successCount: 0, skipCount: 0, failCount: 0 } });
    focus.run();
    expect(store.getSnapshot().focusMode).toBe(false);
    store.set({ selected: null, selectedId: null, bulkProgress: null });
  });

  it('T03 增量：Esc 分层新序——浮层 → 焦点 → 编辑态 → 搜索态（关闭即止，OQ4 裁定）', () => {
    const close = buildShortcutTable().find((d) => d.id === 'overlay.close')!;
    // 层 1：浮层开着先关浮层（焦点不动）
    store.set({ commandPaletteOpen: true, focusMode: true, editing: false });
    close.run();
    expect(store.getSnapshot().commandPaletteOpen).toBe(false);
    expect(store.getSnapshot().focusMode).toBe(true);
    // 层 2：无浮层有焦点先退焦点（编辑态不动）
    store.set({ editing: true });
    close.run();
    expect(store.getSnapshot().focusMode).toBe(false);
    expect(store.getSnapshot().editing).toBe(true);
    // 层 3：退编辑态
    close.run();
    expect(store.getSnapshot().editing).toBe(false);
    // 层 4：清搜索态
    store.set({ searchQuery: 'x', searchHits: [] });
    close.run();
    expect(store.getSnapshot().searchHits).toBeNull();
    expect(store.getSnapshot().searchQuery).toBe('');
  });

  it('T03 增量：overlay.close label 含焦点层文案；startEditing 自动退出焦点（互斥单向收敛）', () => {
    const close = buildShortcutTable().find((d) => d.id === 'overlay.close')!;
    expect(close.label).toContain('退出焦点模式');
    // startEditing 顺带清 focusMode（设计 1.3-D3：互斥收敛为单向，避免 Esc 层序歧义）
    store.set({ focusMode: true, editing: false });
    startEditing();
    expect(store.getSnapshot().editing).toBe(true);
    expect(store.getSnapshot().focusMode).toBe(false);
    store.set({ editing: false, focusMode: false });
  });

  // ---- 批次 3 T03 增量：C04 模板对话框层（设计 §8 固定序表同步：
  // 浮层（… tagDialog → templateDialog）→ 焦点模式 → 编辑态 → 搜索态）----

  it('T03 增量（批次 3）：templateDialog 入 Esc 层序——tagDialog 之后、焦点模式之前', () => {
    const close = buildShortcutTable().find((d) => d.id === 'overlay.close')!;
    // 命令面板在模板对话框之上：先关面板（关闭即止，templateDialog 不动）
    store.set({ commandPaletteOpen: true, templateDialogOpen: true, focusMode: false });
    close.run();
    expect(store.getSnapshot().commandPaletteOpen).toBe(false);
    expect(store.getSnapshot().templateDialogOpen).toBe(true);
    // tagDialog 在 templateDialog 之前：两者同开先关 tagDialog
    store.set({ tagDialogMode: 'add', templateDialogOpen: true });
    close.run();
    expect(store.getSnapshot().tagDialogMode).toBeNull();
    expect(store.getSnapshot().templateDialogOpen).toBe(true);
    // 无上层浮层：templateDialog 先于焦点模式关闭
    store.set({ tagDialogMode: null, templateDialogOpen: true, focusMode: true });
    close.run();
    expect(store.getSnapshot().templateDialogOpen).toBe(false);
    expect(store.getSnapshot().focusMode).toBe(true); // 关闭即止：不动下一层
    store.set({ focusMode: false });
  });

  it('T03 增量（批次 3）：App.tsx overlayOpen 布尔名单含 templateDialogOpen（源码级静态断言）', async () => {
    const { readFile } = await import('node:fs/promises');
    const { dirname, join } = await import('node:path');
    const { fileURLToPath } = await import('node:url');
    const here = dirname(fileURLToPath(import.meta.url));
    const src = await readFile(join(here, '..', '..', 'App.tsx'), 'utf8');
    expect(src).toContain('s.templateDialogOpen');
  });

  // ---- 批次 3 T05 增量：C28 高级过滤层（设计 §8 最终固定序表同步：
  // 浮层（… templateDialog → advancedFilter）→ 焦点模式 → 编辑态 → 搜索态）----

  it('T05 增量（批次 3）：advancedFilter 入 Esc 层序——templateDialog 之后、焦点模式之前', () => {
    const close = buildShortcutTable().find((d) => d.id === 'overlay.close')!;
    // templateDialog 在 advancedFilter 之上：两者同开先关模板对话框
    store.set({ templateDialogOpen: true, advancedFilterOpen: true, focusMode: false });
    close.run();
    expect(store.getSnapshot().templateDialogOpen).toBe(false);
    expect(store.getSnapshot().advancedFilterOpen).toBe(true); // 关闭即止：不动下一层
    // 无上层浮层：advancedFilter 先于焦点模式关闭
    store.set({ advancedFilterOpen: true, focusMode: true });
    close.run();
    expect(store.getSnapshot().advancedFilterOpen).toBe(false);
    expect(store.getSnapshot().focusMode).toBe(true);
    // 最终序走查：焦点 → 编辑态 → 搜索态
    store.set({ focusMode: false, editing: true });
    close.run();
    expect(store.getSnapshot().editing).toBe(false);
    store.set({ editing: false, searchQuery: 'x', searchHits: [] });
    close.run();
    expect(store.getSnapshot().searchHits).toBeNull();
    expect(store.getSnapshot().searchQuery).toBe('');
  });

  it('T05 增量（批次 3）：App.tsx overlayOpen 布尔名单含 advancedFilterOpen（源码级静态断言）', async () => {
    const { readFile } = await import('node:fs/promises');
    const { dirname, join } = await import('node:path');
    const { fileURLToPath } = await import('node:url');
    const here = dirname(fileURLToPath(import.meta.url));
    const src = await readFile(join(here, '..', '..', 'App.tsx'), 'utf8');
    expect(src).toContain('s.advancedFilterOpen');
  });

  it('T05 增量（批次 3）：overlay.close label 含过滤面板文案；命令表全量注册无冲突', () => {
    const close = buildShortcutTable().find((d) => d.id === 'overlay.close')!;
    expect(close.label).toContain('过滤面板');
    const reg = new ShortcutRegistry();
    expect(() => {
      for (const d of buildShortcutTable()) reg.register(d);
    }).not.toThrow();
  });

  // ---- 批次 4 T01 增量：C06 备份对话框层（设计 §8 固定序表同步：
  // 浮层（… advancedFilter → backupDialog）→ 焦点模式 → 编辑态 → 搜索态；锁定语义：运行中不关）----

  it('T01 增量（批次 4）：backupDialog 入 Esc 层序——advancedFilter 之后、焦点模式之前', () => {
    const close = buildShortcutTable().find((d) => d.id === 'overlay.close')!;
    // advancedFilter 在 backupDialog 之上：两者同开先关高级过滤面板
    store.set({ advancedFilterOpen: true, backupDialogOpen: true, focusMode: false });
    close.run();
    expect(store.getSnapshot().advancedFilterOpen).toBe(false);
    expect(store.getSnapshot().backupDialogOpen).toBe(true); // 关闭即止：不动下一层
    // 无上层浮层：backupDialog 先于焦点模式关闭
    store.set({ backupDialogOpen: true, focusMode: true });
    close.run();
    expect(store.getSnapshot().backupDialogOpen).toBe(false);
    expect(store.getSnapshot().focusMode).toBe(true); // 关闭即止：不动下一层
    store.set({ focusMode: false });
  });

  it('T01 增量（批次 4）：backupDialog 任务锁——运行中（backupRunning）Esc 不关，终态后可关', () => {
    const close = buildShortcutTable().find((d) => d.id === 'overlay.close')!;
    store.set({ backupDialogOpen: true, backupRunning: true });
    close.run();
    expect(store.getSnapshot().backupDialogOpen).toBe(true); // 运行中：Esc 不关（取消只能经【取消】按钮）
    store.set({ backupRunning: false });
    close.run();
    expect(store.getSnapshot().backupDialogOpen).toBe(false); // 终态后恢复可关
  });

  it('T01 增量（批次 4）：App.tsx overlayOpen 布尔名单含 backupDialogOpen（源码级静态断言）', async () => {
    const { readFile } = await import('node:fs/promises');
    const { dirname, join } = await import('node:path');
    const { fileURLToPath } = await import('node:url');
    const here = dirname(fileURLToPath(import.meta.url));
    const src = await readFile(join(here, '..', '..', 'App.tsx'), 'utf8');
    expect(src).toContain('s.backupDialogOpen');
  });

  it('T01 增量（批次 4）：overlay.close label 含备份文案；命令表全量注册无冲突', () => {
    const close = buildShortcutTable().find((d) => d.id === 'overlay.close')!;
    expect(close.label).toContain('备份');
    const reg = new ShortcutRegistry();
    expect(() => {
      for (const d of buildShortcutTable()) reg.register(d);
    }).not.toThrow();
  });

  // ---- 批次 4 T02 增量：C10 导入对话框层（设计 §8 最终固定序表同步：
  // 浮层（… backupDialog → importDialog）→ 焦点模式 → 编辑态 → 搜索态；锁定语义：运行中不关）----

  it('T02 增量（批次 4）：importDialog 入 Esc 层序——backupDialog 之后、焦点模式之前', () => {
    const close = buildShortcutTable().find((d) => d.id === 'overlay.close')!;
    // backupDialog 在 importDialog 之上：两者同开先关备份对话框
    store.set({ backupDialogOpen: true, importDialogOpen: true, focusMode: false });
    close.run();
    expect(store.getSnapshot().backupDialogOpen).toBe(false);
    expect(store.getSnapshot().importDialogOpen).toBe(true); // 关闭即止：不动下一层
    // 无上层浮层：importDialog 先于焦点模式关闭
    store.set({ importDialogOpen: true, focusMode: true });
    close.run();
    expect(store.getSnapshot().importDialogOpen).toBe(false);
    expect(store.getSnapshot().focusMode).toBe(true); // 关闭即止：不动下一层
    store.set({ focusMode: false });
  });

  it('T02 增量（批次 4）：importDialog 任务锁——运行中（importRunning）Esc 不关，终态后可关', () => {
    const close = buildShortcutTable().find((d) => d.id === 'overlay.close')!;
    store.set({ importDialogOpen: true, importRunning: true });
    close.run();
    expect(store.getSnapshot().importDialogOpen).toBe(true); // 运行中：Esc 不关
    store.set({ importRunning: false });
    close.run();
    expect(store.getSnapshot().importDialogOpen).toBe(false); // 终态后恢复可关
  });

  it('T02 增量（批次 4）：App.tsx overlayOpen 布尔名单含 importDialogOpen（源码级静态断言）', async () => {
    const { readFile } = await import('node:fs/promises');
    const { dirname, join } = await import('node:path');
    const { fileURLToPath } = await import('node:url');
    const here = dirname(fileURLToPath(import.meta.url));
    const src = await readFile(join(here, '..', '..', 'App.tsx'), 'utf8');
    expect(src).toContain('s.importDialogOpen');
  });

  it('T02 增量（批次 4）：overlay.close label 含导入文案；命令表全量注册无冲突', () => {
    const close = buildShortcutTable().find((d) => d.id === 'overlay.close')!;
    expect(close.label).toContain('导入');
    const reg = new ShortcutRegistry();
    expect(() => {
      for (const d of buildShortcutTable()) reg.register(d);
    }).not.toThrow();
  });

  // ---- 批次 5-1 T02 增量：C34 图片放大浮层（设计 §8 序表同步：
  // 浮层（… backupDialog → importDialog → lightbox）→ 焦点模式 → 编辑态 → 搜索态）----

  it('T02 增量（批次 5-1）：lightbox 入 Esc 层序——importDialog 之后、焦点模式之前', () => {
    const close = buildShortcutTable().find((d) => d.id === 'overlay.close')!;
    // importDialog 在 lightbox 之上：两者同开先关导入对话框
    store.set({ importDialogOpen: true, lightboxSrc: 'kbmedia://kb/media/a.png', focusMode: false });
    close.run();
    expect(store.getSnapshot().importDialogOpen).toBe(false);
    expect(store.getSnapshot().lightboxSrc).toBe('kbmedia://kb/media/a.png'); // 关闭即止：不动下一层
    // 无上层浮层：lightbox 先于焦点模式关闭
    store.set({ importDialogOpen: false, lightboxSrc: 'kbmedia://kb/media/a.png', focusMode: true });
    close.run();
    expect(store.getSnapshot().lightboxSrc).toBeNull();
    expect(store.getSnapshot().focusMode).toBe(true); // 关闭即止：不动下一层
    store.set({ focusMode: false });
  });

  it('T02 增量（批次 5-1）：App.tsx overlayOpen 布尔名单含 lightboxSrc（源码级静态断言）', async () => {
    const { readFile } = await import('node:fs/promises');
    const { dirname, join } = await import('node:path');
    const { fileURLToPath } = await import('node:url');
    const here = dirname(fileURLToPath(import.meta.url));
    const src = await readFile(join(here, '..', '..', 'App.tsx'), 'utf8');
    expect(src).toContain('s.lightboxSrc !== null');
  });

  it('T02 增量（批次 5-1）：overlay.close label 含放大文案；命令表全量注册无冲突', () => {
    const close = buildShortcutTable().find((d) => d.id === 'overlay.close')!;
    expect(close.label).toContain('放大');
    const reg = new ShortcutRegistry();
    expect(() => {
      for (const d of buildShortcutTable()) reg.register(d);
    }).not.toThrow();
  });

  // ---- 批次 5-1 T05 增量：C37 文内搜索（search.focus 两态分派 + inNoteFind 层序 + label；
  // 设计 §8 序表同步：浮层（… importDialog → lightbox → inNoteFind）→ 焦点 → 编辑态 → 搜索态。
  // 注：locateIntent 交接预填与清除断言随字段落地归 T06（设计将 locateIntent 字段列入 T06，
  // T05 openInNoteFind 暂无意图源可预填——语义不变，测试时点后移一格）----

  it('T05 增量（批次 5-1）：search.focus 两态分派——有选中且非编辑态 → 打开文内搜索栏（已开 no-op）', () => {
    const focus = buildShortcutTable().find((d) => d.id === 'search.focus')!;
    // 有选中 + 非编辑态 → openInNoteFind（不动 searchFocusTick）
    store.set({ selectedId: TEST_NOTE.meta.id, selected: TEST_NOTE, editing: false, inNoteFindOpen: false, searchFocusTick: 0 });
    const tickBefore = store.getSnapshot().searchFocusTick;
    focus.run();
    expect(store.getSnapshot().inNoteFindOpen).toBe(true);
    expect(store.getSnapshot().searchFocusTick).toBe(tickBefore); // 分派不触达现状路径
    // 已开 → no-op（查询/current 不重置——续输场景）
    store.set({ inNoteFindQuery: '报销', inNoteFindCurrent: 2 });
    focus.run();
    expect(store.getSnapshot().inNoteFindQuery).toBe('报销');
    expect(store.getSnapshot().inNoteFindCurrent).toBe(2);
    store.set({ selected: null, selectedId: null, inNoteFindOpen: false, inNoteFindQuery: '', inNoteFindCurrent: 0 });
  });

  it('T05 增量（批次 5-1）：search.focus 无选中/编辑态 → searchFocusTick 递增维持现状（既有命令零回归）', () => {
    const focus = buildShortcutTable().find((d) => d.id === 'search.focus')!;
    // 无选中 → 现状路径（聚焦全局搜索框）
    store.set({ selectedId: null, selected: null, editing: false, inNoteFindOpen: false });
    const before = store.getSnapshot().searchFocusTick;
    focus.run();
    expect(store.getSnapshot().searchFocusTick).toBe(before + 1);
    expect(store.getSnapshot().inNoteFindOpen).toBe(false);
    // 有选中但编辑态 → 维持现状语义（D1：编辑态文内搜索列 P1 不做）
    store.set({ selectedId: TEST_NOTE.meta.id, selected: TEST_NOTE, editing: true });
    focus.run();
    expect(store.getSnapshot().searchFocusTick).toBe(before + 2);
    expect(store.getSnapshot().inNoteFindOpen).toBe(false);
    store.set({ selected: null, selectedId: null, editing: false });
  });

  it('T05 增量（批次 5-1）：inNoteFind 入 Esc 层序——lightbox 之后、焦点模式之前（关闭即止 + 关 + 重置）', () => {
    const close = buildShortcutTable().find((d) => d.id === 'overlay.close')!;
    // lightbox 在 inNoteFind 之上：两者同开先关 lightbox
    store.set({ lightboxSrc: 'kbmedia://kb/a.png', inNoteFindOpen: true, focusMode: false });
    close.run();
    expect(store.getSnapshot().lightboxSrc).toBeNull();
    expect(store.getSnapshot().inNoteFindOpen).toBe(true); // 关闭即止：不动下一层
    // 无上层浮层：inNoteFind 先于焦点模式关闭（经动作关闭 = 关 + 重置查询/current）
    store.set({ lightboxSrc: null, inNoteFindOpen: true, inNoteFindQuery: '报销', inNoteFindCurrent: 1, focusMode: true });
    close.run();
    expect(store.getSnapshot().inNoteFindOpen).toBe(false);
    expect(store.getSnapshot().inNoteFindQuery).toBe('');
    expect(store.getSnapshot().inNoteFindCurrent).toBe(0);
    expect(store.getSnapshot().focusMode).toBe(true); // 关闭即止：不动下一层
    store.set({ focusMode: false });
  });

  it('T05 增量（批次 5-1）：overlay.close label 含文内搜索文案；search.focus label 两义同步；命令表全量注册无冲突', () => {
    const table = buildShortcutTable();
    const close = table.find((d) => d.id === 'overlay.close')!;
    expect(close.label).toContain('文内搜索');
    const focus = table.find((d) => d.id === 'search.focus')!;
    expect(focus.label).toBe('文内搜索 / 聚焦搜索框'); // 帮助面板从注册表渲染 label——文案同步天然达成
    const reg = new ShortcutRegistry();
    expect(() => {
      for (const d of table) reg.register(d);
    }).not.toThrow();
  });

  // ---- 批次 5-1 T06 增量：C38 定位意图交接语义（T05 登记时点后移的断言在此落地——
  // locateIntent 字段随 T06 落地，openInNoteFind 交接预填与清除语义钉死）----

  it('T06 增量（批次 5-1）：openInNoteFind 交接语义——预填定位意图查询词并清意图（D2/UNCLEAR-3）', async () => {
    const { openInNoteFind } = await import('../../state/store');
    // 意图存在 → 打开搜索栏预填查询词并清意图（续跳最简实现）
    store.set({ locateIntent: { query: '报销' }, inNoteFindOpen: false, inNoteFindQuery: '', inNoteFindCurrent: 0 });
    openInNoteFind();
    expect(store.getSnapshot().inNoteFindOpen).toBe(true);
    expect(store.getSnapshot().inNoteFindQuery).toBe('报销');
    expect(store.getSnapshot().inNoteFindCurrent).toBe(0);
    expect(store.getSnapshot().locateIntent).toBeNull();
    // 无意图 → 预填空串（普通打开）
    store.set({ inNoteFindOpen: false, inNoteFindQuery: '', locateIntent: null });
    openInNoteFind();
    expect(store.getSnapshot().inNoteFindOpen).toBe(true);
    expect(store.getSnapshot().inNoteFindQuery).toBe('');
    store.set({ inNoteFindOpen: false, inNoteFindQuery: '', inNoteFindCurrent: 0 });
  });

  // ---- 批次 5-1 T07 增量：C39 未保存更改保护（编辑态 Esc 脏检查 + unsavedChanges 层序 + label；
  // 设计 §8 序表同步：浮层（… inNoteFind → unsavedChanges）→ 焦点 → 编辑态（脏 → 确认框）→ 搜索态）----

  it('T07 增量（批次 5-1）：编辑态 Esc 两态——脏 → 确认框（intent=cancelEditing）；非脏（含纯空白差异）→ 现状 editing:false', () => {
    const close = buildShortcutTable().find((d) => d.id === 'overlay.close')!;
    // 脏：正文变更 → 打开确认框，不退编辑态（OQ2 已批准的行为变更）
    store.set({
      editing: true,
      lightboxSrc: null,
      inNoteFindOpen: false,
      unsavedChangesOpen: false,
      unsavedPendingIntent: null,
      focusMode: false,
      editorBaseline: { title: 'A', tagsText: '', summary: '', body: '正文' },
      editorDraft: { title: 'A', tagsText: '', summary: '', body: '正文改了' }
    });
    close.run();
    expect(store.getSnapshot().editing).toBe(true); // 关框即止：编辑态保留
    expect(store.getSnapshot().unsavedChangesOpen).toBe(true);
    expect(store.getSnapshot().unsavedPendingIntent).toEqual({ kind: 'cancelEditing' });
    // 非脏（纯空白差异 trim 口径不判脏）：现状行为 editing:false 零回归
    store.set({
      unsavedChangesOpen: false,
      unsavedPendingIntent: null,
      editorDraft: { title: 'A', tagsText: '', summary: '', body: '  正文  ' }
    });
    close.run();
    expect(store.getSnapshot().editing).toBe(false);
    expect(store.getSnapshot().unsavedChangesOpen).toBe(false);
    // 无镜像（非编辑态挂载前路径）：不判脏直通现状
    store.set({ editorBaseline: null, editorDraft: null });
  });

  it('T07 增量（批次 5-1）：unsavedChanges 入 Esc 层序——inNoteFind 之后、焦点模式之前（Esc = 取消：仅关框）', () => {
    const close = buildShortcutTable().find((d) => d.id === 'overlay.close')!;
    // inNoteFind 在 unsavedChanges 之上：两者同开先关搜索栏
    store.set({ inNoteFindOpen: true, unsavedChangesOpen: true, focusMode: false });
    close.run();
    expect(store.getSnapshot().inNoteFindOpen).toBe(false);
    expect(store.getSnapshot().unsavedChangesOpen).toBe(true); // 关闭即止：不动下一层
    // 无上层浮层：unsavedChanges 先于焦点模式关闭；Esc = 取消（编辑态与意图不动）
    store.set({
      inNoteFindOpen: false,
      unsavedChangesOpen: true,
      unsavedPendingIntent: { kind: 'cancelEditing' },
      editing: true,
      focusMode: true
    });
    close.run();
    expect(store.getSnapshot().unsavedChangesOpen).toBe(false);
    expect(store.getSnapshot().unsavedPendingIntent).toBeNull();
    expect(store.getSnapshot().editing).toBe(true); // 取消语义：留编辑态什么都不做
    expect(store.getSnapshot().focusMode).toBe(true); // 关闭即止：不动下一层
    store.set({ editing: false, focusMode: false, unsavedPendingIntent: null });
  });

  it('T07 增量（批次 5-1）：App.tsx overlayOpen 布尔名单含 unsavedChangesOpen（源码级静态断言）', async () => {
    const { readFile } = await import('node:fs/promises');
    const { dirname, join } = await import('node:path');
    const { fileURLToPath } = await import('node:url');
    const here = dirname(fileURLToPath(import.meta.url));
    const src = await readFile(join(here, '..', '..', 'App.tsx'), 'utf8');
    expect(src).toContain('s.unsavedChangesOpen');
  });

  it('T07 增量（批次 5-1）：overlay.close label 含未保存更改文案；命令表全量注册无冲突', () => {
    const close = buildShortcutTable().find((d) => d.id === 'overlay.close')!;
    expect(close.label).toContain('未保存更改');
    const reg = new ShortcutRegistry();
    expect(() => {
      for (const d of buildShortcutTable()) reg.register(d);
    }).not.toThrow();
  });

  // ---- 批次 5-1 T08 增量：C40 标签管理对话框（设计 §8 最终序表：
  // 浮层（… inNoteFind → unsavedChanges → tagsManage（锁定））→ 焦点模式 → 编辑态 → 搜索态）----

  it('T08 增量（批次 5-1）：tagsManage 入 Esc 层序——unsavedChanges 之后、焦点模式之前', () => {
    const close = buildShortcutTable().find((d) => d.id === 'overlay.close')!;
    // unsavedChanges 在 tagsManage 之上：两者同开先关确认框
    store.set({ unsavedChangesOpen: true, tagManageOpen: true, focusMode: false });
    close.run();
    expect(store.getSnapshot().unsavedChangesOpen).toBe(false);
    expect(store.getSnapshot().tagManageOpen).toBe(true); // 关闭即止：不动下一层
    // 无上层浮层：tagsManage 先于焦点模式关闭
    store.set({ unsavedChangesOpen: false, tagManageOpen: true, tagGovernRunning: false, focusMode: true });
    close.run();
    expect(store.getSnapshot().tagManageOpen).toBe(false);
    expect(store.getSnapshot().focusMode).toBe(true); // 关闭即止：不动下一层
    store.set({ focusMode: false });
  });

  it('T08 增量（批次 5-1）：tagsManage 任务锁——执行中（tagGovernRunning）Esc 不关，终态后可关', () => {
    const close = buildShortcutTable().find((d) => d.id === 'overlay.close')!;
    store.set({ tagManageOpen: true, tagGovernRunning: true, focusMode: false });
    close.run();
    expect(store.getSnapshot().tagManageOpen).toBe(true); // 运行中：Esc 不关（取消只能经对话框按钮）
    store.set({ tagGovernRunning: false });
    close.run();
    expect(store.getSnapshot().tagManageOpen).toBe(false); // 终态后恢复可关
  });

  it('T08 增量（批次 5-1）：App.tsx overlayOpen 布尔名单含 tagManageOpen（源码级静态断言）', async () => {
    const { readFile } = await import('node:fs/promises');
    const { dirname, join } = await import('node:path');
    const { fileURLToPath } = await import('node:url');
    const here = dirname(fileURLToPath(import.meta.url));
    const src = await readFile(join(here, '..', '..', 'App.tsx'), 'utf8');
    expect(src).toContain('s.tagManageOpen');
  });

  it('T08 增量（批次 5-1）：overlay.close label 含标签管理文案；命令表全量注册无冲突', () => {
    const close = buildShortcutTable().find((d) => d.id === 'overlay.close')!;
    expect(close.label).toContain('标签管理');
    const reg = new ShortcutRegistry();
    expect(() => {
      for (const d of buildShortcutTable()) reg.register(d);
    }).not.toThrow();
  });

  // ---- 批次 5-1 T09 增量：C41 每日笔记快捷键 daily.open（mod+d，OQ4 代理裁定 P1 做）----

  it('T09 增量（批次 5-1）：daily.open 占 mod+d（导航类），全表注册无冲突且 Ctrl/Cmd+D 均命中', () => {
    const table = buildShortcutTable();
    const daily = table.find((d) => d.id === 'daily.open');
    expect(daily).toBeDefined();
    expect(daily!.keys).toBe('mod+d');
    expect(daily!.label).toBe('每日笔记');
    expect(daily!.category).toBe('导航');
    const reg = new ShortcutRegistry();
    for (const d of table) reg.register(d); // 全表注册不抛错：mod+d 与既有 k/o/f/s/e/?/Esc 无冲突
    expect(reg.match(ev('d', { ctrlKey: true }), ctx())?.id).toBe('daily.open');
    expect(reg.match(ev('d', { metaKey: true }), ctx())?.id).toBe('daily.open');
  });

  it('T09 增量（批次 5-1）：daily.open 派发触达 openDailyNote（既有篇分支——node 环境 kb 缺失落状态栏即触达证明）', async () => {
    const { localDateStamp } = await import('../templates');
    const today = localDateStamp(new Date());
    // 预置今日标题笔记 → openDailyNote 走「打开既有篇」分支 → selectNote → node 环境
    // window.kb 缺失抛 KbError 经 run 落状态栏——状态栏消息即派发触达的确定性证明
    store.set({
      notes: [{ meta: { id: 'daily-test', type: 'note', title: today, tags: [], createdAt: '', updatedAt: '' }, body: '', relativePath: 'notes/daily-test.md' }],
      statusMessage: null
    });
    const daily = buildShortcutTable().find((d) => d.id === 'daily.open')!;
    daily.run();
    // run() 异步包裹：等宏任务节拍让 KbError 链路（selectNote → openDailyNote → run catch）落定
    await new Promise((resolve) => setTimeout(resolve, 0));
    const msg = store.getSnapshot().statusMessage;
    expect(msg).not.toBeNull();
    expect(msg!.kind).toBe('error');
    store.set({ notes: [], statusMessage: null });
  });
});
describe('showCompletedTodos 会话态开关（0.13.0 批次 5-2 C51，设计 1.5；node 直测 store 动作——先例成立）', () => {
  it('toggleShowCompletedTodos 翻转：false → true → false（会话态不落盘）', () => {
    store.set({ showCompletedTodos: false, viewTodos: false });
    toggleShowCompletedTodos();
    expect(store.getSnapshot().showCompletedTodos).toBe(true);
    toggleShowCompletedTodos();
    expect(store.getSnapshot().showCompletedTodos).toBe(false);
  });

  it('toggleTodoView 退出即重置：viewTodos 取反关视图时 showCompletedTodos 同置 false', () => {
    store.set({ viewTodos: true, showCompletedTodos: true });
    toggleTodoView();
    const s = store.getSnapshot();
    expect(s.viewTodos).toBe(false);
    expect(s.showCompletedTodos).toBe(false);
    // 再进入待办视图：初值口径同款（进入即关）
    toggleTodoView();
    expect(store.getSnapshot().viewTodos).toBe(true);
    expect(store.getSnapshot().showCompletedTodos).toBe(false);
    // 复位现场，避免污染后续用例
    store.set({ viewTodos: false, showCompletedTodos: false });
  });

  it('退出点机械扩展：commands view.all / view.trash 路径 showCompletedTodos 同置 false（源码级契约同款语义）', () => {
    const actions = buildCommandActions();
    // view.trash：进入回收站退出待办视图 + C51 重置
    store.set({ viewTodos: true, showCompletedTodos: true, viewTrash: false });
    const trash = actions.find((a) => a.id === 'view.trash')!;
    trash.run();
    expect(store.getSnapshot().viewTrash).toBe(true);
    expect(store.getSnapshot().showCompletedTodos).toBe(false);
    // view.all：清过滤 + 退出回收站/待办视图 + C51 重置
    store.set({ viewTrash: false, showCompletedTodos: true, filterType: 'note' });
    const all = actions.find((a) => a.id === 'view.all')!;
    all.run();
    expect(store.getSnapshot().showCompletedTodos).toBe(false);
    store.set({ viewTrash: false, viewTodos: false, showCompletedTodos: false, filterType: null, filterTag: null, searchHits: null, searchQuery: '' });
  });
});

describe('C52 命令面板动作增量（0.13.0 批次 5-2 T03，设计 1.6；27→29 动作口径）', () => {
  it('note.reveal / note.copyPath 注册在位：label 文案定稿、when = 有选中守卫', () => {
    store.set({ selected: null, selectedId: null, editing: false });
    const actions = buildCommandActions();
    const reveal = actions.find((a) => a.id === 'note.reveal');
    const copyPath = actions.find((a) => a.id === 'note.copyPath');
    expect(reveal).toBeDefined();
    expect(copyPath).toBeDefined();
    expect(reveal!.label).toBe('在文件夹中显示');
    expect(copyPath!.label).toBe('复制路径');
    // when 守卫：无选中 → false（置灰口径）
    expect(reveal!.when!()).toBe(false);
    expect(copyPath!.when!()).toBe(false);
    // 有选中 → true（编辑态不拦——两动作与编辑态无冲突语义）
    store.set({ selected: TEST_NOTE, selectedId: TEST_NOTE.meta.id });
    expect(reveal!.when!()).toBe(true);
    expect(copyPath!.when!()).toBe(true);
    store.set({ selected: null, selectedId: null });
  });
});

// ---- 批次 5-2 T04 增量：C46 标签色板浮卡（设计 D6/§8 序表；0.14.0 批次 3 T02/C62 受控联动：
// tagColorPicker 检查移至浮层组末——浮层（… tagsManage → renameConfirm → tagColorPicker）→
// 焦点模式 → …；非模态不入 overlayOpen，inNoteFind 先例。C62/D6 修复受控增量：tagManage 同开态
// 前置专检——先关色板留对话框（条件卸载保证同开色板必为对话框副本，提层 z102 视觉恒在上））----

describe('tagColorPicker 层序与登记（0.13.0 批次 5-2 T04；0.14.0 批次 3 T02 层序位移 + C62/D6 同开态修复联动）', () => {
  it('tagColorPicker 入 Esc 层序——advancedFilter 之后（两者同开先关过滤面板）、焦点模式之前', () => {
    const close = buildShortcutTable().find((d) => d.id === 'overlay.close')!;
    // advancedFilter 在 tagColorPicker 之上（组末位仍在其后）：两者同开先关高级过滤面板
    store.set({ advancedFilterOpen: true, tagColorPickerTag: '工作', focusMode: false });
    close.run();
    expect(store.getSnapshot().advancedFilterOpen).toBe(false);
    expect(store.getSnapshot().tagColorPickerTag).toBe('工作'); // 关闭即止：不动下一层
    // 无上层浮层：tagColorPicker 先于焦点模式关闭（Esc 即关——非模态无执行态）
    store.set({ advancedFilterOpen: false, tagColorPickerTag: '工作', focusMode: true });
    close.run();
    expect(store.getSnapshot().tagColorPickerTag).toBeNull();
    expect(store.getSnapshot().focusMode).toBe(true); // 关闭即止：不动下一层
    store.set({ focusMode: false });
  });

  it('tagColorPicker 同开态层序——与 tagsManage 同开先关色板留对话框（C62/D6 修复），与 renameConfirm 同开先关确认框', () => {
    const close = buildShortcutTable().find((d) => d.id === 'overlay.close')!;
    // tagManage + 色板同开：条件卸载（Sidebar tagManageOpen 期间不渲染）保证色板必为对话框
    // 自身副本，提层 z102 视觉恒在 z100 对话框之上——先关上层色板留对话框（管理会话不丢）
    store.set({ tagManageOpen: true, tagGovernRunning: false, tagColorPickerTag: '工作', renameConfirm: null, focusMode: false });
    close.run();
    expect(store.getSnapshot().tagManageOpen).toBe(true); // 对话框留存（C62/D6 修复——原组末位移反成先关对话框）
    expect(store.getSnapshot().tagColorPickerTag).toBeNull(); // 先关上层色板（关闭即止）
    // 第二次 Esc 关对话框（任务锁语义不变：终态可关）
    store.set({ tagManageOpen: true, tagGovernRunning: false, tagColorPickerTag: null, focusMode: false });
    close.run();
    expect(store.getSnapshot().tagManageOpen).toBe(false);
    // 执行中同开态：先关色板（专检无锁），再 Esc 对话框任务锁不关——取消只能经按钮终态后
    store.set({ tagManageOpen: true, tagGovernRunning: true, tagColorPickerTag: '工作', focusMode: false });
    close.run();
    expect(store.getSnapshot().tagColorPickerTag).toBeNull(); // 色板先关（无执行态）
    expect(store.getSnapshot().tagManageOpen).toBe(true); // 对话框执行中留存
    close.run();
    expect(store.getSnapshot().tagManageOpen).toBe(true); // 任务锁：运行中 Esc 不关
    // renameConfirm 同规则：两者同开先关重命名确认框（z100 对话框视觉恒在组末色板之上——先关上层正确）
    store.set({
      tagManageOpen: false,
      tagGovernRunning: false, // 复位上一阶段执行中态（防泄漏后续断言）
      tagColorPickerTag: '工作',
      renameConfirm: { oldTitle: '旧题', newTitle: '新题', refIds: ['a'], duplicateTitle: false },
      renameRefsRunning: false,
      focusMode: false
    });
    close.run();
    expect(store.getSnapshot().renameConfirm).toBeNull();
    expect(store.getSnapshot().tagColorPickerTag).toBe('工作'); // 色板保留（关闭即止）
    store.set({ tagColorPickerTag: null });
  });

  it('overlay.close label 含色板文案；tagColorPicker 非模态不入 App.tsx overlayOpen 名单（源码级静态断言）', async () => {
    const close = buildShortcutTable().find((d) => d.id === 'overlay.close')!;
    expect(close.label).toContain('标签色板');
    const { readFile } = await import('node:fs/promises');
    const { dirname, join } = await import('node:path');
    const { fileURLToPath } = await import('node:url');
    const here = dirname(fileURLToPath(import.meta.url));
    const src = await readFile(join(here, '..', '..', 'App.tsx'), 'utf8');
    // 非模态浮卡不入 overlayOpen 布尔名单（inNoteFind 先例——不阻断全局快捷键）
    expect(src).not.toContain('tagColorPickerTag');
  });
});

// ---- 批次 5-2 T07 增量：C48 命中预览面板（设计 D6/§8 序表：
// 浮层（… inNoteFind → hitsPreview）→ unsavedChanges → …；非模态不入 overlayOpen）----

describe('hitsPreview 层序与登记（0.13.0 批次 5-2 T07）', () => {
  it('hitsPreview 入 Esc 层序——inNoteFind 之后（先关文内搜索）、unsavedChanges 之前', () => {
    const close = buildShortcutTable().find((d) => d.id === 'overlay.close')!;
    // inNoteFind 在 hitsPreview 之上：两者同开先关文内搜索栏（关闭即止）
    store.set({ inNoteFindOpen: true, hitsOpen: true, unsavedChangesOpen: false });
    close.run();
    expect(store.getSnapshot().inNoteFindOpen).toBe(false);
    expect(store.getSnapshot().hitsOpen).toBe(true); // 关闭即止：不动下一层
    // 无上层浮层：hitsPreview 先于 unsavedChanges 关闭
    store.set({ inNoteFindOpen: false, hitsOpen: true, unsavedChangesOpen: true });
    close.run();
    expect(store.getSnapshot().hitsOpen).toBe(false);
    expect(store.getSnapshot().unsavedChangesOpen).toBe(true); // 关闭即止
    store.set({ unsavedChangesOpen: false });
  });

  it('overlay.close label 含命中预览文案；hitsPreview 非模态不入 App.tsx overlayOpen 名单（源码级静态断言）', async () => {
    const close = buildShortcutTable().find((d) => d.id === 'overlay.close')!;
    expect(close.label).toContain('命中预览');
    const { readFile } = await import('node:fs/promises');
    const { dirname, join } = await import('node:path');
    const { fileURLToPath } = await import('node:url');
    const here = dirname(fileURLToPath(import.meta.url));
    const src = await readFile(join(here, '..', '..', 'App.tsx'), 'utf8');
    // 非模态浮层不入 overlayOpen 布尔名单（inNoteFind 先例）
    expect(src).not.toContain('s.hitsOpen');
  });
});

// ---- 批次 5-2 T08 增量：C44 快速收集（capture.open mod+j + captureOverlay 层序；
// 设计 D6/§8 序表：浮层（… hitsPreview → captureOverlay）→ unsavedChanges → …；非模态不入 overlayOpen）----

describe('capture.open 与 captureOverlay 层序（0.13.0 批次 5-2 T08）', () => {
  it('capture.open 注册在位：mod+j 全表无冲突（注册即冲突检测）+ label 定稿 + 派发触达', () => {
    const table = buildShortcutTable();
    const capture = table.find((d) => d.id === 'capture.open');
    expect(capture).toBeDefined();
    expect(capture!.keys).toBe('mod+j');
    expect(capture!.label).toBe('快速收集');
    // 全表注册无冲突（mod+j 未占用——注册构造即抛错口径）
    const reg = new ShortcutRegistry();
    expect(() => {
      for (const d of table) reg.register(d);
    }).not.toThrow();
    expect(reg.list()).toHaveLength(table.length);
    // mod+j 事件命中 capture.open
    expect(reg.match(ev('j', { ctrlKey: true }), ctx())?.id).toBe('capture.open');
    // 派发：openCaptureOverlay → captureOverlayOpen true（已开 no-op 语义在动作内）
    store.set({ captureOverlayOpen: false });
    capture!.run();
    expect(store.getSnapshot().captureOverlayOpen).toBe(true);
    store.set({ captureOverlayOpen: false });
  });

  it('captureOverlay 入 Esc 层序——hitsPreview 之后（先关命中预览）、unsavedChanges 之前', () => {
    const close = buildShortcutTable().find((d) => d.id === 'overlay.close')!;
    // hitsPreview 在 captureOverlay 之上：两者同开先关命中预览（关闭即止）
    store.set({ hitsOpen: true, captureOverlayOpen: true, unsavedChangesOpen: false });
    close.run();
    expect(store.getSnapshot().hitsOpen).toBe(false);
    expect(store.getSnapshot().captureOverlayOpen).toBe(true); // 关闭即止
    // 无上层浮层：captureOverlay 先于 unsavedChanges 关闭
    store.set({ hitsOpen: false, captureOverlayOpen: true, unsavedChangesOpen: true });
    close.run();
    expect(store.getSnapshot().captureOverlayOpen).toBe(false);
    expect(store.getSnapshot().unsavedChangesOpen).toBe(true);
    store.set({ unsavedChangesOpen: false });
  });

  it('overlay.close label 含快速收集文案；命令面板 note.capture/note.openInbox 动作在位', async () => {
    const close = buildShortcutTable().find((d) => d.id === 'overlay.close')!;
    expect(close.label).toContain('快速收集');
    const actions = buildCommandActions();
    expect(actions.find((a) => a.id === 'note.capture')?.label).toBe('快速收集');
    expect(actions.find((a) => a.id === 'note.openInbox')?.label).toBe('打开收件箱');
    // 非模态不入 App.tsx overlayOpen 布尔名单（源码级静态断言）
    const { readFile } = await import('node:fs/promises');
    const { dirname, join } = await import('node:path');
    const { fileURLToPath } = await import('node:url');
    const here = dirname(fileURLToPath(import.meta.url));
    const src = await readFile(join(here, '..', '..', 'App.tsx'), 'utf8');
    expect(src).not.toContain('s.captureOverlayOpen ||');
  });
});

// ---- 批次 5-2 T10 增量：C43 重命名确认框（设计 D6/§8 终态序表：
// 浮层（… tagsManage → renameConfirm）→ 焦点模式 → 编辑态 → 搜索态；模态入 overlayOpen 17 项）----

describe('renameConfirm 层序与登记（0.13.0 批次 5-2 T10）', () => {
  const CONFIRM = { oldTitle: '旧题', newTitle: '新题', refIds: ['a'], duplicateTitle: false };

  it('renameConfirm 入 Esc 层序——tagsManage 之后（先关标签管理）、焦点模式之前（PRD 明示插入位）', () => {
    const close = buildShortcutTable().find((d) => d.id === 'overlay.close')!;
    // tagsManage 在 renameConfirm 之上：两者同开先关标签管理（关闭即止）
    store.set({ tagManageOpen: true, renameConfirm: CONFIRM, focusMode: false });
    close.run();
    expect(store.getSnapshot().tagManageOpen).toBe(false);
    expect(store.getSnapshot().renameConfirm).toEqual(CONFIRM); // 关闭即止：不动下一层
    // 无上层浮层：renameConfirm 先于焦点模式关闭
    store.set({ tagManageOpen: false, renameConfirm: CONFIRM, focusMode: true });
    close.run();
    expect(store.getSnapshot().renameConfirm).toBeNull();
    expect(store.getSnapshot().focusMode).toBe(true); // 关闭即止：不动下一层
    store.set({ focusMode: false });
  });

  it('任务锁：renameRefsRunning 中 Esc 不关（经动作关闭保留锁定语义——closeTagManageDialog 先例）', () => {
    const close = buildShortcutTable().find((d) => d.id === 'overlay.close')!;
    store.set({ renameConfirm: CONFIRM, renameRefsRunning: true, focusMode: false });
    close.run();
    expect(store.getSnapshot().renameConfirm).toEqual(CONFIRM); // 执行中不关
    store.set({ renameRefsRunning: false });
    close.run();
    expect(store.getSnapshot().renameConfirm).toBeNull(); // 终态后可关
    expect(store.getSnapshot().renameRefsResult).toBeNull(); // 关闭即清
  });

  it('overlayOpen 布尔名单 25 项（源码级静态断言——批次 5 T10 C73 mergeConfirm 受控更新 17→18 + 批 3 iter-3 C96 aiReplaceConfirm 受控同步 18→19 + 批 3 iter-4 C109 clipDialog 受控同步 19→20 + 批 4 iter-5 C106 noteKeyDialog 受控同步 20→21 + expert-team-22 iter-3 U03 overflowMenu 受控同步 21→22 + expert-team-25 it2 recallDialog 受控同步 22→23 + expert-team-27 it1 CR-08 confirmDialog 受控同步 23→24 + expert-team-27 it2 CR-04 aboutDialog 受控同步 24→25）+ label 含重命名确认文案', async () => {
    const close = buildShortcutTable().find((d) => d.id === 'overlay.close')!;
    expect(close.label).toContain('重命名确认');
    const { readFile } = await import('node:fs/promises');
    const { dirname, join } = await import('node:path');
    const { fileURLToPath } = await import('node:url');
    const here = dirname(fileURLToPath(import.meta.url));
    const src = await readFile(join(here, '..', '..', 'App.tsx'), 'utf8');
    // overlayOpen 表达式块（overlayOpen: 起至 inInput: 前）内 '||' 计数 + 1 = 名单项数
    const start = src.indexOf('overlayOpen:');
    const end = src.indexOf('inInput:', start);
    expect(start).toBeGreaterThan(-1);
    expect(end).toBeGreaterThan(start);
    const block = src.slice(start, end);
    expect(block).toContain('s.renameConfirm !== null'); // 17 项成员
    expect(block).toContain('s.mergeConfirm !== null'); // 18 项之新增成员（0.16.0 批次 5 T10 C73——受控更新登记）
    expect(block).toContain('isRecallDialogOpen()'); // 23 项之新增成员（expert-team-25 it2 回顾面板——受控同步登记）
    expect(block).toContain('isConfirmDialogOpen()'); // 24 项之新增成员（expert-team-27 it1 CR-08 通用确认对话框——受控同步登记）
    expect(block).toContain('isAboutDialogOpen()'); // 25 项之新增成员（expert-team-27 it2 CR-04 关于对话框——受控同步登记）
    const count = (block.match(/\|\|/g) ?? []).length + 1;
    expect(count).toBe(25); // 既有 24 项 + aboutDialog = 25（expert-team-27 it2 CR-04 受控同步——recallDialog 同族第七实例；四处同步义务④计数钉受控更新；期望值溯源 it2 PRD「24→25 受控（唯一增量=关于对话框）」反作弊禁④纪律；判别力零弱化精确计数保持）
    // 三非模态浮层不入名单（inNoteFind 先例——tagColorPicker/hitsPreview/captureOverlay）
    expect(src).not.toContain('s.tagColorPickerTag !== null ||');
    expect(src).not.toContain('s.hitsOpen ||');
    expect(src).not.toContain('s.captureOverlayOpen ||');
  });
});

// ---- 0.14.0 批次 3 T04 增量：C55 笔记锁定（设计 1.7.2/D2——tryBeginEditing 单一守卫入口状态机
// 经 startEditing 直测面 node 可测；四新建路径恒放行系结构性口径（新 id 不可能在 locks，
// 收编同守卫代码路径）+ 隔离手工核验；note.lockToggle 动作产出 label/when/keywords 定稿）----

describe('C55 笔记锁定守卫与动作（0.14.0 批次 3 T04）', () => {
  /** 复位现场（锁定测试后清理——避免污染后续用例） */
  function resetLockState(): void {
    store.set({ selected: null, selectedId: null, editing: false, focusMode: false, locks: [], statusMessage: null });
  }

  it('startEditing 锁定拦截：selected 在 locks → 不进编辑态 + 状态栏定稿文案（拦截分支）', () => {
    store.set({ selected: TEST_NOTE, selectedId: TEST_NOTE.meta.id, editing: false, focusMode: false, locks: [TEST_NOTE.meta.id], statusMessage: null });
    startEditing();
    expect(store.getSnapshot().editing).toBe(false); // 拦截：编辑态不置位（P0 本体——主误改路径）
    expect(store.getSnapshot().statusMessage).toEqual({ kind: 'error', text: '该笔记已锁定，请先解锁再编辑。' }); // 分支来源断言：拦截文案特征
    resetLockState();
  });

  it('startEditing 未锁定直通：不在 locks → 进编辑态 + 互斥收敛保持 + 无拦截文案（直通分支）', () => {
    store.set({ selected: TEST_NOTE, selectedId: TEST_NOTE.meta.id, editing: false, focusMode: true, locks: [], statusMessage: null });
    startEditing();
    expect(store.getSnapshot().editing).toBe(true); // 直通（未锁定全路径零回归）
    expect(store.getSnapshot().focusMode).toBe(false); // 互斥收敛保持（现行为）
    expect(store.getSnapshot().statusMessage).toBeNull(); // 直通分支无拦截文案（与拦截分支以文案特征区分——P3-2 纪律）
    resetLockState();
  });

  it('startEditing 无选中：防御式维持现状行为（editing 置位、无锁定判定——时序图 alt 分支）', () => {
    store.set({ selected: null, selectedId: null, editing: false, focusMode: false, locks: [TEST_NOTE.meta.id], statusMessage: null });
    startEditing();
    expect(store.getSnapshot().editing).toBe(true); // 现状行为保持（无 selected 无锁定判定）
    expect(store.getSnapshot().statusMessage).toBeNull();
    resetLockState();
  });

  it('note.lockToggle 动作注册在位：label 动态（锁定/解锁当前笔记）+ when 有选中守卫 + keywords 含锁定/解锁/保护', () => {
    // 无选中：when false（置灰口径）+ 默认 label「锁定当前笔记」
    store.set({ selected: null, selectedId: null, locks: [] });
    let lock = buildCommandActions().find((a) => a.id === 'note.lockToggle');
    expect(lock).toBeDefined();
    expect(lock!.label).toBe('锁定当前笔记');
    expect(lock!.group).toBe('动作');
    expect(lock!.keywords).toContain('锁定');
    expect(lock!.keywords).toContain('解锁');
    expect(lock!.keywords).toContain('保护');
    expect(lock!.when!()).toBe(false);
    // 有选中未锁定：when true + label「锁定当前笔记」
    store.set({ selected: TEST_NOTE, selectedId: TEST_NOTE.meta.id });
    lock = buildCommandActions().find((a) => a.id === 'note.lockToggle')!;
    expect(lock!.label).toBe('锁定当前笔记');
    expect(lock!.when!()).toBe(true);
    // 有选中已锁定：label 动态切「解锁当前笔记」（selectedPinned 同款动态 label 先例）
    store.set({ locks: [TEST_NOTE.meta.id] });
    lock = buildCommandActions().find((a) => a.id === 'note.lockToggle')!;
    expect(lock!.label).toBe('解锁当前笔记');
    resetLockState();
  });

  it('动作表增量口径：note.lockToggle 计入静态动作清单（31→32 联动——C60 exportPdf 再 32→33；批次 5 T05 C82 再 33→34 联动登记）', () => {
    store.set({ selected: null, selectedId: null, locks: [], tags: [] });
    const actions = buildCommandActions();
    const staticIds = actions.filter((a) => !a.id.startsWith('filter.tag.')).map((a) => a.id);
    expect(new Set(staticIds).size).toBe(staticIds.length); // id 全局唯一（lockToggle 无重名）
    expect(staticIds).toContain('note.lockToggle');
  });
});

// ---- 0.14.0 批次 3 T09 增量：C60 单篇 PDF 导出命令面板动作（设计 1.12——label/when 守卫/keywords
// 与 note.exportHtml 同款口径；run 经 kb 依赖 node 不可直测，隔离手工核验 rig kb-verify-i50b3）----

describe('C60 note.exportPdf 命令面板动作（0.14.0 批次 3 T09）', () => {
  it('动作注册在位：label 定稿「导出 PDF」+ keywords 含 导出/pdf/PDF/export + group 动作', () => {
    const action = buildCommandActions().find((a) => a.id === 'note.exportPdf');
    expect(action).toBeDefined();
    expect(action!.label).toBe('导出 PDF');
    expect(action!.group).toBe('动作');
    expect(action!.keywords).toContain('导出');
    expect(action!.keywords).toContain('pdf');
    expect(action!.keywords).toContain('PDF');
    expect(action!.keywords).toContain('export');
  });

  it('when 守卫：selected 存在且非编辑态才放行（note.exportHtml 同款守卫——编辑态导出无意义口径）', () => {
    // 无选中 → 置灰
    store.set({ selected: null, selectedId: null, editing: false });
    expect(buildCommandActions().find((a) => a.id === 'note.exportPdf')!.when!()).toBe(false);
    // 有选中非编辑态 → 放行
    store.set({ selected: TEST_NOTE, selectedId: TEST_NOTE.meta.id, editing: false });
    expect(buildCommandActions().find((a) => a.id === 'note.exportPdf')!.when!()).toBe(true);
    // 编辑态 → 置灰
    store.set({ editing: true });
    expect(buildCommandActions().find((a) => a.id === 'note.exportPdf')!.when!()).toBe(false);
    store.set({ selected: null, selectedId: null, editing: false });
  });

  it('动作表增量口径：note.exportPdf 计入静态动作清单（32→33 联动——与 lockToggle 无重名；批次 5 T05 C82 再 33→34 联动登记）', () => {
    store.set({ selected: null, selectedId: null, locks: [], tags: [] });
    const actions = buildCommandActions();
    const staticIds = actions.filter((a) => !a.id.startsWith('filter.tag.')).map((a) => a.id);
    expect(new Set(staticIds).size).toBe(staticIds.length); // id 全局唯一（exportPdf 无重名）
    expect(staticIds).toContain('note.exportPdf');
  });
});

// ---- 0.14.0 批次 3 T06 增量：C54 文内搜索切换会话态（设计 1.9.2——toggle 翻转/关栏重置/
// 切笔记重置；selectNote 经 kb 依赖 node 不可直测，同款重置补丁位以 clearSelection 直测 +
// 源码对称性钉死 + 隔离手工核验）----

describe('C54 文内搜索切换会话态（0.14.0 批次 3 T06）', () => {
  /** 复位现场（避免污染后续用例） */
  function resetFindState(): void {
    store.set({
      inNoteFindOpen: false, inNoteFindQuery: '', inNoteFindCurrent: 0,
      inNoteFindCaseSensitive: false, inNoteFindRegex: false
    });
  }

  it('toggle 翻转：Aa/.* 会话态翻转 + current 重置 0（查询变更实时重算同构链路）', () => {
    resetFindState();
    store.set({ inNoteFindCurrent: 5 });
    toggleInNoteFindCaseSensitive();
    expect(store.getSnapshot().inNoteFindCaseSensitive).toBe(true);
    expect(store.getSnapshot().inNoteFindCurrent).toBe(0); // 切换即重算——current 重置
    toggleInNoteFindCaseSensitive();
    expect(store.getSnapshot().inNoteFindCaseSensitive).toBe(false); // 再翻回
    toggleInNoteFindRegex();
    expect(store.getSnapshot().inNoteFindRegex).toBe(true);
    toggleInNoteFindRegex();
    expect(store.getSnapshot().inNoteFindRegex).toBe(false);
    resetFindState();
  });

  it('closeInNoteFind 重置：关栏两开关重置 false（缺省全关——会话态口径）', () => {
    store.set({ inNoteFindOpen: true, inNoteFindCaseSensitive: true, inNoteFindRegex: true });
    closeInNoteFind();
    expect(store.getSnapshot().inNoteFindOpen).toBe(false);
    expect(store.getSnapshot().inNoteFindCaseSensitive).toBe(false);
    expect(store.getSnapshot().inNoteFindRegex).toBe(false);
    resetFindState();
  });

  it('clearSelection 重置：取消选中两开关重置 false（selectNote 同款重置补丁位对称钉死）', () => {
    store.set({ selected: TEST_NOTE, selectedId: TEST_NOTE.meta.id, inNoteFindOpen: true, inNoteFindCaseSensitive: true, inNoteFindRegex: true });
    clearSelection();
    expect(store.getSnapshot().selected).toBeNull();
    expect(store.getSnapshot().inNoteFindCaseSensitive).toBe(false); // 切笔记/取消选中重置全关
    expect(store.getSnapshot().inNoteFindRegex).toBe(false);
    resetFindState();
  });
});

// ============================================================================
// C77 批量终态卡单面纪律（0.16.0 批次 5 T01，设计 D1——QA P3-2 转化）
// store 编排直测（window.kb 信封桩——bulk-trash-disclosure.test 先例同款注入）：
// PDF 发起清 bulkResult（D1①）/ 批量发起清 pdfBatchResult（D1② 对称卫生）/
// 互不污染矩阵 / 取消与守卫拒绝不清场现状（UNCLEAR-11）/ 既有终态流零回归。
// ============================================================================

const savedWindowC77 = (globalThis as unknown as { window?: unknown }).window;
/** 目录对话框应答（null = 用户取消） */
let pdfDirAnswer: string | null = 'D:\pdf-out';

/** C77 用两篇普通笔记（选中集 = 全部） */
function seedC77(): void {
  const notes: Note[] = [
    { meta: { id: 'c77-a', type: 'note', title: '甲', tags: [], createdAt: '', updatedAt: '' }, body: 'A', relativePath: 'notes/c77-a.md' },
    { meta: { id: 'c77-b', type: 'note', title: '乙', tags: [], createdAt: '', updatedAt: '' }, body: 'B', relativePath: 'notes/c77-b.md' }
  ];
  store.set({ notes, bulkSelectedIds: notes.map((n) => n.meta.id) });
}

const fakeBulkResult: BulkResult = {
  operation: 'trash',
  successCount: 1,
  skipCount: 0,
  failCount: 0,
  issues: []
};

const fakePdfResult: PdfBatchResult = {
  okCount: 1,
  failCount: 0,
  failReasons: [],
  dir: 'D:\old-out'
};

describe('C77 批量终态卡单面纪律（store 发起点互清编排）', () => {
  beforeEach(() => {
    pdfDirAnswer = 'D:\pdf-out';
    const ok = <T>(data: T) => Promise.resolve({ ok: true as const, data });
    const kb = {
      noteList: () => ok([] as Note[]),
      tagList: () => ok([] as string[]),
      noteListTrash: () => ok([] as Note[]),
      prefsGet: () => ok({ version: 2, pins: [], recent: [], tagColors: {}, queries: [], lastBackupAt: null, locks: [] }),
      bulkStart: () => ok({ runId: 'r1', total: 0 }),
      dialogChooseDir: () => ok(pdfDirAnswer),
      noteExportPdf: () => ok({ fileName: 'note.pdf' })
    };
    (globalThis as unknown as { window: unknown }).window = { kb };
    store.set({
      notes: [],
      bulkSelectedIds: [],
      bulkMode: true,
      bulkProgress: null,
      bulkResult: null,
      pendingBulkRequest: null,
      lastBulkUndo: null,
      statusMessage: null,
      viewTrash: false,
      viewTodos: false,
      searchHits: null,
      filterType: null,
      filterTag: null,
      pdfBatchRunning: false,
      pdfCancelRequested: false,
      pdfBatchProgressText: '',
      pdfBatchResult: null,
      exportPdfRunning: false
    });
  });

  afterEach(() => {
    (globalThis as unknown as { window?: unknown }).window = savedWindowC77;
  });

  it('PDF 发起 → 旧 bulkResult 清场（D1①）且终态 pdfBatchResult 置位链零变化', async () => {
    seedC77();
    store.set({ bulkResult: fakeBulkResult });
    await bulkExportPdfSelected();
    const s = store.getSnapshot();
    expect(s.bulkResult).toBeNull(); // 发起即清旧批量汇总卡（QA P3-2 遮蔽面消解）
    expect(s.pdfBatchRunning).toBe(false); // 终态复位
    expect(s.pdfBatchResult).not.toBeNull(); // 终态置位链零变化
    expect(s.pdfBatchResult?.okCount).toBe(2);
    expect(s.pdfBatchResult?.dir).toBe('D:\pdf-out');
  });

  it('批量发起（trash）→ 旧 pdfBatchResult 清场（D1② 对称卫生）且 bulkResult 清场现状保留', async () => {
    seedC77();
    store.set({ pdfBatchResult: fakePdfResult, bulkResult: fakeBulkResult });
    await bulkTrashSelected();
    const s = store.getSnapshot();
    expect(s.pdfBatchResult).toBeNull(); // 反向清场（本迭代增量）
    expect(s.bulkResult).toBeNull(); // 批量方向清场现状（既有行为零回归）
    expect(s.pendingBulkRequest?.operation).toBe('trash');
  });

  it('互不污染矩阵：批量发起不触碰 pdf 会话运行字段；PDF 发起不触碰批量会话字段', async () => {
    seedC77();
    store.set({ pdfBatchResult: fakePdfResult });
    await bulkTrashSelected();
    let s = store.getSnapshot();
    expect(s.pdfBatchRunning).toBe(false); // 运行字段零触碰
    expect(s.pdfCancelRequested).toBe(false);
    expect(s.pdfBatchProgressText).toBe('');
    store.set({ bulkResult: fakeBulkResult, pdfLastDir: 'D:\keep' });
    await bulkExportPdfSelected();
    s = store.getSnapshot();
    expect(s.pdfLastDir).toBe('D:\pdf-out'); // 目录回写既有行为
    expect(s.lastBulkUndo).toBeNull(); // 批量会话字段零污染（PDF 方向不重置撤销记录——反向由 startBulkRun 管理）
    expect(s.pendingBulkRequest?.operation).toBe('trash'); // PDF 方向不触碰批量发起登记（前值原样保留）
  });

  it('取消目录对话框 → no-op 不清场（UNCLEAR-11：清场与发起成功绑定）', async () => {
    seedC77();
    pdfDirAnswer = null;
    store.set({ bulkResult: fakeBulkResult });
    await bulkExportPdfSelected();
    const s = store.getSnapshot();
    expect(s.bulkResult).toEqual(fakeBulkResult); // 旧卡保留（任务未发起）
    expect(s.pdfBatchRunning).toBe(false);
    expect(s.pdfBatchResult).toBeNull();
  });

  it('守卫拒绝（已有批量任务/ PDF 任务运行中）→ 不清场现状', async () => {
    seedC77();
    store.set({ bulkResult: fakeBulkResult });
    const running: BulkProgress = { runId: 'r1', operation: 'trash', state: 'running', current: 1, total: 2, successCount: 0, skipCount: 0, failCount: 0 };
    store.set({ bulkProgress: running });
    await bulkExportPdfSelected(); // 守卫拒绝 → 状态栏错误
    expect(store.getSnapshot().bulkResult).toEqual(fakeBulkResult); // 零清场
    expect(store.getSnapshot().statusMessage?.text).toBe('已有 PDF 导出任务进行中');
    store.set({ bulkProgress: null, pdfBatchRunning: true });
    await bulkTrashSelected();
    expect(store.getSnapshot().pdfBatchResult).toBeNull(); // 本字段本就空
    expect(store.getSnapshot().statusMessage?.text).toBe('已有 PDF 导出任务进行中');
    store.set({ pdfBatchRunning: false });
  });

  it('既有终态流零回归：dismissPdfBatchResult 关闭终态卡（批量/ PDF 卡互清后关闭语义不变）', async () => {
    seedC77();
    await bulkExportPdfSelected();
    expect(store.getSnapshot().pdfBatchResult).not.toBeNull();
    dismissPdfBatchResult();
    expect(store.getSnapshot().pdfBatchResult).toBeNull();
    expect(store.getSnapshot().bulkResult).toBeNull(); // 清场后另一方向仍为空（互不复活）
  });
});

// ============================================================================
// C82 创建副本（0.16.0 批次 5 T05，设计 OQ10——note:create 复用零新 IPC + 动作表 33→34 受控）
// 动作注册断言 + duplicateCurrentNote 编排直测（window.kb 信封桩——C77 harness 同款注入）。
// 分支来源口径：首选/递增分支以新笔记标题逐字断言；状态栏文案以《》书名号特征区分既有族。
// ============================================================================

describe('C82 note.duplicate 命令面板动作与副本编排（0.16.0 批次 5 T05）', () => {
  const savedWindowC82 = (globalThis as unknown as { window?: unknown }).window;
  let createCalls: Array<Record<string, unknown>>;

  describe('动作注册（commands.ts）', () => {
    it('label 定稿「创建副本」+ keywords 五枚 + group 动作（33→34 联动在位）', () => {
      const action = buildCommandActions().find((a) => a.id === 'note.duplicate');
      expect(action).toBeDefined();
      expect(action!.label).toBe('创建副本');
      expect(action!.group).toBe('动作');
      expect(action!.keywords).toEqual(['副本', '复制', 'duplicate', '复制笔记', '创建副本']);
    });

    it('when 守卫 note.exportHtml 同款：有选中且非编辑态才放行', () => {
      store.set({ selected: null, selectedId: null, editing: false });
      expect(buildCommandActions().find((a) => a.id === 'note.duplicate')!.when!()).toBe(false);
      store.set({ selected: TEST_NOTE, selectedId: TEST_NOTE.meta.id, editing: false });
      expect(buildCommandActions().find((a) => a.id === 'note.duplicate')!.when!()).toBe(true);
      store.set({ editing: true });
      expect(buildCommandActions().find((a) => a.id === 'note.duplicate')!.when!()).toBe(false);
      store.set({ selected: null, selectedId: null, editing: false });
    });
  });

  describe('duplicateCurrentNote 编排（store 直测）', () => {
    beforeEach(() => {
      createCalls = [];
      const ok = <T>(data: T) => Promise.resolve({ ok: true as const, data });
      const kb = {
        noteList: () => ok([] as Note[]),
        tagList: () => ok([] as string[]),
        noteListTrash: () => ok([] as Note[]),
        prefsGet: () => ok({ version: 2, pins: [], recent: [], tagColors: {}, queries: [], lastBackupAt: null, locks: [] }),
        noteCreate: (note: Note) => {
          createCalls.push(note as unknown as Record<string, unknown>);
          return ok({ ...note, meta: { ...note.meta, id: 'copy-1', createdAt: '2026-12-20T00:00:00.000Z' }, relativePath: 'notes/copy-1.md' });
        },
        prefsRecordRecent: () => ok({ version: 2, pins: [], recent: [], tagColors: {}, queries: [], lastBackupAt: null, locks: [] }),
        noteRead: (id: string) => {
          const n: Note = { meta: { id, type: 'note', title: '甲（复制）', tags: ['a'], createdAt: '', updatedAt: '' }, body: 'A 正文', relativePath: `notes/${id}.md` };
          return ok({ note: n, mtimeMs: 1 });
        }
      };
      (globalThis as unknown as { window: unknown }).window = { kb };
      store.set({
        notes: [],
        tags: [],
        selected: null,
        selectedId: null,
        editing: false,
        locks: [],
        editorDraft: null,
        editorBaseline: null,
        statusMessage: null,
        viewTrash: false
      });
    });

    afterEach(() => {
      (globalThis as unknown as { window?: unknown }).window = savedWindowC82;
    });

    it('首选分支：载荷字段逐项复制（type/tags/summary/body 原样 + 空串口径）+ 选中/编辑态/状态栏定稿', async () => {
      const source: Note = {
        meta: { id: 'src-1', type: 'link', title: '甲', tags: ['a', 'b'], url: 'https://e.com', summary: '摘要', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-02T00:00:00.000Z' },
        body: 'A 正文',
        relativePath: 'notes/src-1.md'
      };
      store.set({ notes: [source], selected: source, selectedId: 'src-1', editing: false });
      await duplicateCurrentNote();
      expect(createCalls).toHaveLength(1);
      const payload = createCalls[0] as unknown as Note;
      expect(payload.meta.id).toBe(''); // 空串既有口径（主进程生成 UUID）
      expect(payload.meta.type).toBe('link'); // 复制原类型
      expect(payload.meta.title).toBe('甲（复制）'); // 首选递增（全角）
      expect(payload.meta.tags).toEqual(['a', 'b']); // 复制
      expect(payload.meta.summary).toBe('摘要'); // 复制
      expect(payload.meta.createdAt).toBe('');
      expect(payload.meta.updatedAt).toBe('');
      expect(payload.body).toBe('A 正文'); // 原样复制
      const s = store.getSnapshot();
      expect(s.selectedId).toBe('copy-1'); // selectNote 新 id
      expect(s.editing).toBe(true); // 编辑态进入（即刻可改名）
      expect(s.statusMessage?.text).toBe('已创建副本《甲（复制）》。'); // 定稿逐字
    });

    it('递增分支：既有「甲（复制）」占用 → 标题「甲（复制 2）」', async () => {
      const source: Note = { meta: { id: 'src-2', type: 'note', title: '甲', tags: [], createdAt: '', updatedAt: '' }, body: '', relativePath: 'notes/src-2.md' };
      const taken: Note = { meta: { id: 'old-1', type: 'note', title: '甲（复制）', tags: [], createdAt: '', updatedAt: '' }, body: '', relativePath: 'notes/old-1.md' };
      store.set({ notes: [source, taken], selected: source, selectedId: 'src-2', editing: false });
      await duplicateCurrentNote();
      expect((createCalls[0] as unknown as Note).meta.title).toBe('甲（复制 2）');
      expect(store.getSnapshot().statusMessage?.text).toBe('已创建副本《甲（复制 2）》。');
    });

    it('无选中守卫：状态栏错误提示 + 零 createNote 调用', async () => {
      store.set({ selected: null, selectedId: null, editing: false });
      await duplicateCurrentNote();
      expect(createCalls).toHaveLength(0);
      expect(store.getSnapshot().statusMessage?.text).toBe('请先选中要创建副本的笔记');
    });
  });
});

// ============================================================================
// C80 新建笔记默认模板（0.16.0 批次 5 T06，设计 D6④——createBlankNote 接线编排直测）
// 分支来源口径：默认应用/无默认恒等/未命中回落/自定义查找失败回落以 createNote body 字节 +
// pendingEditorCursor 置位特征区分（batch2 P3-2 纪律——禁止仅凭「有笔记」跨分支通过）。
// ============================================================================

describe('createBlankNote 默认模板接线（C80 编排直测）', () => {
  const savedWindowC80 = (globalThis as unknown as { window?: unknown }).window;
  let createCalls: Array<Record<string, unknown>>;
  let templateListAnswer: (() => Promise<unknown>) | null;

  beforeEach(() => {
    createCalls = [];
    templateListAnswer = null;
    const ok = <T>(data: T) => Promise.resolve({ ok: true as const, data });
    const kb = {
      noteList: () => ok([] as Note[]),
      tagList: () => ok([] as string[]),
      noteListTrash: () => ok([] as Note[]),
      prefsGet: () => ok({ version: 2, pins: [], recent: [], tagColors: {}, queries: [], lastBackupAt: null, locks: [] }),
      prefsRecordRecent: () => ok({ version: 2, pins: [], recent: [], tagColors: {}, queries: [], lastBackupAt: null, locks: [] }),
      noteCreate: (note: Note) => {
        createCalls.push(note as unknown as Record<string, unknown>);
        return ok({ ...note, meta: { ...note.meta, id: 'new-1' }, relativePath: 'notes/new-1.md' });
      },
      noteRead: (id: string) => ok({ note: { meta: { id, type: 'note', title: '未命名笔记', tags: [], createdAt: '', updatedAt: '' }, body: '', relativePath: `notes/${id}.md` }, mtimeMs: 1 }),
      templateList: () => (templateListAnswer !== null ? templateListAnswer() : Promise.resolve({ ok: true as const, data: [] }))
    };
    (globalThis as unknown as { window: unknown }).window = { kb };
    store.set({
      notes: [], tags: [], selected: null, selectedId: null, editing: false, locks: [],
      editorDraft: null, editorBaseline: null, statusMessage: null, viewTrash: false,
      pendingEditorCursor: null, config: null
    });
  });

  afterEach(() => {
    (globalThis as unknown as { window?: unknown }).window = savedWindowC80;
  });

  it('无默认（config null / 段缺省 / 空串三形态）→ 现状空白恒等（body 字节级零回归 + 光标置位 0——U01 受控更新）', async () => {
    await createBlankNote(); // config null
    expect((createCalls[0] as unknown as Note).body).toBe('');
    // U01 iter-1 受控更新（2026-12-25）：普通新建路径置位 pendingEditorCursor: 0（caret 落位首行首列——
    // DESIGN.md §1.1 终稿 + OD-22-P1 小改裁定核准）；期望值溯源契约文档（spec §2 iter-1 行「置位
    // pendingEditorCursor: 0」）而非实现返回值（禁④纪律）；原「零光标置位」口径随 U01 退役——
    // 判别力零弱化（精确值钉保持：null/非零偏移均红）
    expect(store.getSnapshot().pendingEditorCursor).toBe(0);
    store.set({ config: { templates: undefined } as never }); // 段缺省
    await createBlankNote();
    expect((createCalls[1] as unknown as Note).body).toBe('');
    store.set({ config: { templates: { defaultTemplate: '  ' } } as never }); // 纯空白
    await createBlankNote();
    expect((createCalls[2] as unknown as Note).body).toBe('');
    expect(createCalls).toHaveLength(3);
  });

  it('内置命中：body 以模板骨架起始（{{date}}/{{time}}/{{title}} 渲染 + {{cursor}} 移除）+ pendingEditorCursor 置位', async () => {
    store.set({ config: { kbRoot: '', mediaLayout: 'fixed', mcp: { transport: 'stdio', port: 1, autoStart: false }, siyuan: {} as never, shortcuts: { enabled: true }, reading: { fontSize: 'medium' }, theme: { mode: 'light' }, list: { sort: 'updated', density: 'standard' }, templates: { defaultTemplate: '会议纪要' } } as never });
    await createBlankNote();
    const body = (createCalls[0] as unknown as Note).body;
    expect(body.startsWith('# 会议纪要')).toBe(true); // 骨架起始
    expect(body).not.toContain('{{'); // 占位符全消费（date/time/cursor）
    expect(body).toContain('参会人');
    const cursor = store.getSnapshot().pendingEditorCursor;
    expect(cursor).toBeGreaterThanOrEqual(0); // {{cursor}} 偏移置位（编辑态光标落位）
    expect(store.getSnapshot().editing).toBe(true);
  });

  it('自定义命中：templateList 提供名 → 骨架渲染（内置优先自定义次之链路）', async () => {
    templateListAnswer = () => Promise.resolve({ ok: true as const, data: [{ name: '我的模板', bytes: 5, body: '# 我的\n{{cursor}}' }] });
    store.set({ config: { templates: { defaultTemplate: '我的模板' } } as never });
    await createBlankNote();
    const body = (createCalls[0] as unknown as Note).body;
    expect(body.startsWith('# 我的')).toBe(true);
    expect(body).not.toContain('{{cursor}}');
  });

  it('未命中回落：模板已删 → 空白恒等 + 零错误噪音（状态栏无错误消息）', async () => {
    store.set({ config: { templates: { defaultTemplate: '已删除' } } as never });
    await createBlankNote();
    expect((createCalls[0] as unknown as Note).body).toBe('');
    expect(store.getSnapshot().statusMessage).toBeNull();
  });

  it('自定义查找 IPC 失败 → 回落空白静默（UNCLEAR-9——零错误噪音）', async () => {
    templateListAnswer = () => Promise.resolve({ ok: false, error: { code: 'INTERNAL', message: '炸了' } });
    store.set({ config: { templates: { defaultTemplate: '我的模板' } } as never });
    await createBlankNote();
    expect((createCalls[0] as unknown as Note).body).toBe('');
    expect(store.getSnapshot().statusMessage).toBeNull();
  });

  it('标题恒为「未命名笔记」（{{title}} 渲染口径 OQ8②——默认模板不改标题）', async () => {
    store.set({ config: { templates: { defaultTemplate: '读书笔记' } } as never });
    await createBlankNote();
    const note = createCalls[0] as unknown as Note;
    expect(note.meta.title).toBe('未命名笔记');
    expect(note.body).toContain('# 读书笔记：未命名笔记'); // {{title}} = 初始标题
  });
});

// ============================================================================
// C75 退出路径草稿保护（0.16.0 批次 5 T08，设计 D5③——渲染层裁决编排直测）
// window.kb 信封桩捕获 windowCloseRespond 调用序（分支来源口径——batch2 P3-2 纪律）：
// 净态即时放行/脏态对话框 + false/重复请求应答 false 保持（BugFix #2 语义升级——旧「忽略」口径
// 与 main 侧首段复位配对后产生超时强关边缘，受控例外登记见提交说明）/saved·放弃 true/
// failed·取消 false/既有三意图路径零触碰（零应答调用）——禁止仅凭「有弹窗」跨分支通过。
// 主进程 close 拦截为 Electron 生命周期面不可单测——隔离手工验证项如实登记。
// ============================================================================

describe('C75 退出握手裁决编排（store 直测）', () => {
  const savedWindowC75 = (globalThis as unknown as { window?: unknown }).window;
  let respondCalls: boolean[];

  beforeEach(() => {
    respondCalls = [];
    const ok = <T>(data: T) => Promise.resolve({ ok: true as const, data });
    const kb = {
      noteList: () => ok([] as Note[]),
      tagList: () => ok([] as string[]),
      noteListTrash: () => ok([] as Note[]),
      prefsGet: () => ok({ version: 2, pins: [], recent: [], tagColors: {}, queries: [], lastBackupAt: null, locks: [] }),
      windowCloseRespond: (payload: { allow: boolean }) => {
        respondCalls.push(payload.allow);
        return ok(undefined);
      }
    };
    (globalThis as unknown as { window: unknown }).window = { kb };
    store.set({
      editorBaseline: null,
      editorDraft: null,
      unsavedChangesOpen: false,
      unsavedPendingIntent: null,
      quitHandshakePending: false,
      statusMessage: null
    });
  });

  afterEach(() => {
    (globalThis as unknown as { window?: unknown }).window = savedWindowC75;
  });

  const dirtyBaseline = { title: '甲', tagsText: '', summary: '', body: '原文' };
  const dirtyDraft = { title: '甲', tagsText: '', summary: '', body: '改过的草稿' };

  it('净态（非编辑态/零脏）→ 即时应答 allow=true，零弹窗（现状零回归）', () => {
    handleWindowCloseRequest();
    expect(respondCalls).toEqual([true]);
    expect(store.getSnapshot().unsavedChangesOpen).toBe(false);
    expect(store.getSnapshot().quitHandshakePending).toBe(false);
  });

  it('脏态 → 首段应答 allow=false + 打开确认框（quit 意图）+ pending 置位', () => {
    store.set({ editorBaseline: dirtyBaseline, editorDraft: dirtyDraft });
    handleWindowCloseRequest();
    expect(respondCalls).toEqual([false]); // 首段应答 false（main 清定时器窗口保持）
    const s = store.getSnapshot();
    expect(s.unsavedChangesOpen).toBe(true);
    expect(s.unsavedPendingIntent).toEqual({ kind: 'quit' });
    expect(s.quitHandshakePending).toBe(true);
  });

  // 受控例外（BugFix #2，D5③ 语义升级「忽略不重复应答 → 应答 allow=false 保持」）：
  // main 侧首段标志经 false 应答复位后，对话框在开时再按 X → main 重发请求 + 重装 3s 定时器；
  // 旧「纯忽略」口径下无人应答 → 超时强关开着对话框，违背 D5④「对话框阶段用户驱动无超时」——
  // 新口径直接应答 false 即时清 main 定时器，窗口与对话框双保持。断言钉死：应答序 + 不重开
  // 对话框（intent/开态不变）+ 自身 pending 不复位（终态编排仍由对话框按钮驱动）。
  it('对话框已开重复请求 → 应答 allow=false 保持窗口（BugFix #2——不重开对话框/不复位自身 pending/超时强关消除）', () => {
    store.set({ editorBaseline: dirtyBaseline, editorDraft: dirtyDraft });
    handleWindowCloseRequest(); // 首段：false + 打开对话框 + pending 置位
    handleWindowCloseRequest(); // 重复 close 事件（对话框在开时再按 X）
    handleWindowCloseRequest();
    expect(respondCalls).toEqual([false, false, false]); // 首段 false + 每次重复应答 false 保持（main 侧定时器即时清——无超时强关）
    const s = store.getSnapshot();
    expect(s.unsavedChangesOpen).toBe(true); // 对话框保持打开（不重开不关闭）
    expect(s.unsavedPendingIntent).toEqual({ kind: 'quit' }); // 意图不变
    expect(s.quitHandshakePending).toBe(true); // 自身 pending 不复位（终态仍由对话框按钮驱动）
  });

  // BugFix #2 主复现路径回归钉死（rig s8 实锤场景渲染层半边）：脏草稿 → X → 框 → 取消 →
  // 再编辑 → 再 X → 框必须再现（main 侧 closeHandshakePending 复位配对——index.ts Response
  // allow=false 分支；Electron 生命周期面不可单测，此处钉死渲染层取消后重新拦截链路完整）。
  it('BugFix #2 回归：脏态 → 取消 → 再编辑 → 再请求 → 对话框再现（取消后应用可再关闭链路）', () => {
    store.set({ editorBaseline: dirtyBaseline, editorDraft: dirtyDraft });
    handleWindowCloseRequest(); // 首段：false + 打开对话框
    closeUnsavedChanges(); // 取消：应答 false + 关框 + pending 复位（main 侧同步复位首段标志）
    expect(respondCalls).toEqual([false, false]);
    expect(store.getSnapshot().unsavedChangesOpen).toBe(false);
    // 再次编辑（仍脏）→ 再按 X → 请求再次到达
    handleWindowCloseRequest();
    expect(respondCalls).toEqual([false, false, false]);
    const s = store.getSnapshot();
    expect(s.unsavedChangesOpen).toBe(true); // 对话框再现（首段守卫不再吞掉——main 侧 pending 已复位）
    expect(s.unsavedPendingIntent).toEqual({ kind: 'quit' });
    expect(s.quitHandshakePending).toBe(true);
  });

  it('保存并退出 saved → 应答 true + pending 复位；放弃并退出 → 清镜像后应答 true', () => {
    store.set({ editorBaseline: dirtyBaseline, editorDraft: dirtyDraft });
    handleWindowCloseRequest();
    respondQuitHandshake(true); // saved/放弃终态
    expect(respondCalls).toEqual([false, true]);
    expect(store.getSnapshot().quitHandshakePending).toBe(false);
    respondQuitHandshake(true); // 幂等：重复调用零应答（防双答）
    expect(respondCalls).toHaveLength(2);
  });

  it('保存失败/取消 → 应答 false 保持窗口（C39 failed 口径同款——错误已落状态栏）', () => {
    store.set({ editorBaseline: dirtyBaseline, editorDraft: dirtyDraft });
    handleWindowCloseRequest();
    respondQuitHandshake(false); // failed 分支
    expect(respondCalls).toEqual([false, false]);
    expect(store.getSnapshot().quitHandshakePending).toBe(false);
  });

  it('取消/Esc（closeUnsavedChanges quit 分支）→ 应答 false + 关框 + pending 复位', () => {
    store.set({ editorBaseline: dirtyBaseline, editorDraft: dirtyDraft });
    handleWindowCloseRequest();
    closeUnsavedChanges(); // onCancel/框自身 Esc 同款入口
    const s = store.getSnapshot();
    expect(respondCalls).toEqual([false, false]); // 首段 false + 取消 false
    expect(s.unsavedChangesOpen).toBe(false);
    expect(s.unsavedPendingIntent).toBeNull();
    expect(s.quitHandshakePending).toBe(false);
  });

  it('既有三意图路径零触碰：select/cancelEditing/delete 关框零应答调用', () => {
    store.set({ unsavedChangesOpen: true, unsavedPendingIntent: { kind: 'select', targetId: 'x' } });
    closeUnsavedChanges();
    store.set({ unsavedChangesOpen: true, unsavedPendingIntent: { kind: 'cancelEditing' } });
    closeUnsavedChanges();
    store.set({ unsavedChangesOpen: true, unsavedPendingIntent: { kind: 'delete' } });
    closeUnsavedChanges();
    expect(respondCalls).toHaveLength(0); // C39 三意图零回归
  });
});

// ============================================================================
// C73 笔记合并（0.16.0 批次 5 T10，设计 D7——四处同步层序断言 + 串行编排直测）
// 层序：mergeConfirm 插入位 renameConfirm 之后 tagColorPicker 之前（确认框族相邻）；
// 任务锁「执行中不关」renameConfirm 同款；编排 = 渲染层串行循环（C69 先例——mock kb 捕获调用序）。
// 分支来源口径（batch2 P3-2 纪律）：拦截/合并、空源跳过/正常追加、成功/失败中断、
// 取消/确认以状态栏文案 + 调用序 + body 字节特征区分——禁止仅凭「有提示」跨分支通过。
// ============================================================================

describe('C73 合并层序与登记（0.16.0 批次 5 T10——四处同步之 shortcuts.test 面）', () => {
  const PLAN = { targetId: 't', targetTitle: '目标', sourceIds: ['s1'], sourceTitles: ['源一'], refCount: 0 };

  it('mergeConfirm 入 Esc 层序——renameConfirm 之后（先关重命名确认框）、tagColorPicker 之前', () => {
    const close = buildShortcutTable().find((d) => d.id === 'overlay.close')!;
    // renameConfirm 在 mergeConfirm 之上：两者同开先关 renameConfirm（关闭即止）
    store.set({ renameConfirm: { oldTitle: '旧', newTitle: '新', refIds: [], duplicateTitle: false }, mergeConfirm: PLAN, tagColorPickerTag: null, focusMode: false });
    close.run();
    expect(store.getSnapshot().renameConfirm).toBeNull();
    expect(store.getSnapshot().mergeConfirm).toEqual(PLAN); // 关闭即止：不动下一层
    // 无上层浮层：mergeConfirm 先于 tagColorPicker 关闭（组末色板在其后）
    store.set({ renameConfirm: null, tagColorPickerTag: '工作' });
    close.run();
    expect(store.getSnapshot().mergeConfirm).toBeNull();
    expect(store.getSnapshot().tagColorPickerTag).toBe('工作'); // 关闭即止
    store.set({ tagColorPickerTag: null });
  });

  it('任务锁：mergeRunning 中 Esc 不关（执行中不关——renameConfirm 同款口径）', () => {
    const close = buildShortcutTable().find((d) => d.id === 'overlay.close')!;
    store.set({ mergeConfirm: PLAN, mergeRunning: true, focusMode: false });
    close.run();
    expect(store.getSnapshot().mergeConfirm).toEqual(PLAN); // 执行中不关
    store.set({ mergeRunning: false });
    close.run();
    expect(store.getSnapshot().mergeConfirm).toBeNull(); // 终态后可关
  });
});

describe('C73 合并编排（store 直测——mock kb 捕获调用序）', () => {
  const savedWindowC73 = (globalThis as unknown as { window?: unknown }).window;
  /** 调用序捕获（rewrite/read/update/delete/list 五通道） */
  let calls: string[];
  /** 可变笔记库（updateNote 原地更新——fresh read 语义模拟） */
  let library: Map<string, { note: Note; mtimeMs: number }>;

  function mkNote(id: string, title: string, body: string): Note {
    return { meta: { id, type: 'note', title, tags: [], createdAt: '', updatedAt: '' }, body, relativePath: `notes/${id}.md` };
  }

  let deleteOverride: ((id: string) => Promise<unknown>) | null = null;

  beforeEach(() => {
    calls = [];
    library = new Map();
    deleteOverride = null;
    const ok = <T>(data: T) => Promise.resolve({ ok: true as const, data });
    const kb = {
      noteList: () => { calls.push('list'); return ok([...library.values()].map((e) => e.note)); },
      tagList: () => ok([] as string[]),
      noteListTrash: () => ok([] as Note[]),
      prefsGet: () => ok({ version: 2, pins: [], recent: [], tagColors: {}, queries: [], lastBackupAt: null, locks: [] }),
      noteRewriteRefs: (payload: { ids: string[]; oldTitle: string; newTitle: string }) => {
        calls.push(`rewrite:${payload.oldTitle}->${payload.newTitle}`);
        return ok({ successCount: payload.ids.length, failCount: 0, issues: [] });
      },
      noteRead: (id: string) => {
        calls.push(`read:${id}`);
        return ok(library.get(id) ?? { note: mkNote(id, '缺失', ''), mtimeMs: 1 });
      },
      // noteUpdate 载荷形态 = {id, patch, baseMtimeMs} 单对象（kb.ts 包装实证）
      noteUpdate: (payload: { id: string; patch: Note; baseMtimeMs: number }) => {
        calls.push(`update:${payload.id}`);
        const entry = library.get(payload.id)!;
        const updated = { note: { ...payload.patch }, mtimeMs: entry.mtimeMs + 1 };
        library.set(payload.id, updated);
        return ok(updated.note);
      },
      noteDelete: (id: string) => {
        if (deleteOverride !== null) return deleteOverride(id);
        calls.push(`delete:${id}`);
        library.delete(id);
        return ok(undefined);
      }
    };
    (globalThis as unknown as { window: unknown }).window = { kb };
    store.set({
      notes: [], tags: [], bulkMode: true, bulkSelectedIds: [], bulkProgress: null, bulkResult: null,
      pdfBatchRunning: false, mergeRunning: false, mergeConfirm: null, statusMessage: null,
      viewTrash: false, viewTodos: false, searchHits: null, filterType: null, filterTag: null
    });
  });

  afterEach(() => {
    (globalThis as unknown as { window?: unknown }).window = savedWindowC73;
  });

  /** 播种库：目标 + 两源 + 外部引用者（引用两源） */
  function seedMerge(): void {
    const notes = [
      mkNote('t', '目标', '目标正文'),
      mkNote('s1', '源一', '源一正文'),
      mkNote('s2', '源二', '源二正文'),
      mkNote('ext', '引用者', '参见 [[源一]] 与 [[源二]]')
    ];
    for (const n of notes) library.set(n.meta.id, { note: n, mtimeMs: 1 });
    store.set({ notes, bulkSelectedIds: ['t', 's1', 's2'] }); // 目标 + 两源（选择序）
  }

  it('同名前置拦截：源间重复 → 状态栏定稿零写（mergeConfirm 不置位）', () => {
    seedMerge();
    const dup = mkNote('s3', '源一', '重名源'); // 与 s1 同名（trim 精确大小写敏感）
    library.set('s3', { note: dup, mtimeMs: 1 });
    store.set({ notes: [...store.getSnapshot().notes, dup], bulkSelectedIds: ['t', 's1', 's3'] });
    openMergeConfirm();
    expect(store.getSnapshot().mergeConfirm).toBeNull();
    expect(store.getSnapshot().statusMessage?.text).toBe('无法合并：所选笔记中存在同名笔记。');
    expect(calls).toHaveLength(0); // 零写零 IPC
  });

  it('守卫：<2 选中拒绝（状态栏中文——disabled 口径 store 层双保险）', () => {
    seedMerge();
    store.set({ bulkSelectedIds: ['t'] });
    openMergeConfirm();
    expect(store.getSnapshot().mergeConfirm).toBeNull();
    expect(store.getSnapshot().statusMessage?.text).toBe('请先勾选至少两篇笔记');
  });

  it('k 计数：并集去重 − 选中集自身（ext 引用两源 → k=1；首选中 = bulkSelectedIds[0]）', () => {
    seedMerge();
    openMergeConfirm();
    const plan = store.getSnapshot().mergeConfirm;
    expect(plan).not.toBeNull();
    expect(plan!.targetId).toBe('t');
    expect(plan!.targetTitle).toBe('目标');
    expect(plan!.sourceIds).toEqual(['s1', 's2']); // 选择序
    expect(plan!.sourceTitles).toEqual(['源一', '源二']);
    expect(plan!.refCount).toBe(1); // ext 一篇（并集去重 − 选中集）
  });

  it('k=0 零引用：refCount 0（影响行零引用口径——终态文案 k=0 态）', () => {
    const notes = [mkNote('t', '目标', ''), mkNote('s1', '源一', '正文一'), mkNote('s2', '源二', '正文二')];
    for (const n of notes) library.set(n.meta.id, { note: n, mtimeMs: 1 });
    store.set({ notes, bulkSelectedIds: ['t', 's1', 's2'] });
    openMergeConfirm();
    expect(store.getSnapshot().mergeConfirm?.refCount).toBe(0);
  });

  it('串行编排：逐源 rewrite→read→append→delete（调用序钉死；先改写后追加；空命中集零 rewrite IPC）', async () => {
    seedMerge();
    openMergeConfirm();
    await confirmMergeNotes();
    expect(calls).toEqual([
      'rewrite:源一->目标',
      'read:s1',
      'read:t',
      'update:t',
      'delete:s1',
      'rewrite:源二->目标', // ext 同时引用两源：第二源命中集非空（真实服务改写后 store 快照经
      'read:s2', // refreshNotes 方刷新——重扫以标题精确匹配，先改写后追加语义下追加入库内容引用已归一）
      'read:t',
      'update:t',
      'delete:s2',
      'list' // finally refreshNotes
    ]);
    // 目标 body：两段分隔追加逐字（分隔段定稿 OQ1②）
    const finalTarget = library.get('t')!.note.body;
    expect(finalTarget).toBe('目标正文\n\n---\n\n## 来源：源一\n\n源一正文\n\n---\n\n## 来源：源二\n\n源二正文');
    expect(store.getSnapshot().statusMessage?.text).toBe('合并完成：2 篇源笔记已合并入《目标》并移入回收站（可还原）；1 篇笔记的引用已同步改写。');
    expect(store.getSnapshot().mergeRunning).toBe(false); // finally 复位
    expect(store.getSnapshot().bulkSelectedIds).toEqual([]); // 终态清选
    expect(store.getSnapshot().mergeConfirm).toBeNull();
  });

  it('空源跳过：trim 空 body → 跳过分隔追加仍移回收站（n 计数含之 OQ1④）', async () => {
    const notes = [mkNote('t', '目标', '目标正文'), mkNote('s1', '源一', '   ')];
    for (const n of notes) library.set(n.meta.id, { note: n, mtimeMs: 1 });
    store.set({ notes, bulkSelectedIds: ['t', 's1'] });
    openMergeConfirm();
    await confirmMergeNotes();
    expect(calls).toEqual(['read:s1', 'delete:s1', 'list']); // 零 rewrite 零 update
    expect(library.get('t')!.note.body).toBe('目标正文'); // 目标零追加
    expect(store.getSnapshot().statusMessage?.text).toBe('合并完成：1 篇源笔记已合并入《目标》并移入回收站（可还原）。'); // k=0 态
  });

  it('失败中断：逐源中断保留已完成 + 终态文案定稿 + finally 复位清选', async () => {
    seedMerge();
    openMergeConfirm();
    // 第二源 delete 失败（第一源已完成——C25 纪律）
    deleteOverride = (id: string) => {
      calls.push(`delete:${id}`);
      if (id === 's2') return Promise.reject(new Error('模拟磁盘失败'));
      library.delete(id);
      return Promise.resolve({ ok: true as const, data: undefined });
    };
    await confirmMergeNotes();
    expect(calls).toContain('delete:s1'); // 第一源完成在案
    expect(store.getSnapshot().statusMessage?.kind).toBe('error');
    expect(store.getSnapshot().statusMessage?.text).toBe('合并失败：模拟磁盘失败（已完成部分保留）');
    expect(store.getSnapshot().mergeRunning).toBe(false); // finally 复位零锁残留
    expect(store.getSnapshot().bulkSelectedIds).toEqual([]); // 终态清选
  });

  it('取消路径：closeMergeConfirm 关框零写（确认前取消——零 IPC）', () => {
    seedMerge();
    openMergeConfirm();
    closeMergeConfirm();
    expect(store.getSnapshot().mergeConfirm).toBeNull();
    expect(calls).toHaveLength(0);
  });

  it('任务锁：mergeRunning 中重复确认拒绝（plan 已清 + 锁判定——零重入编排）', async () => {
    seedMerge();
    openMergeConfirm();
    store.set({ mergeRunning: true, mergeConfirm: null });
    await confirmMergeNotes();
    expect(calls).toHaveLength(0);
    store.set({ mergeRunning: false });
  });
});