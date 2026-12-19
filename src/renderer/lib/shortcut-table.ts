/**
 * 快捷键命令表（C23 绑定层，v0.8.0 批次 1）：把纯逻辑注册表与 store 动作绑定。
 * 允许 import store（动作绑定层），不得 import 组件；跨组件触达走 store 计数字段惯例
 * （searchFocusTick / editorSaveTick，先例 syncAutoStart：初值 0、只增不清零）。
 * 首期命令表随迭代增量演进：T02 四条 → T03 增 palette.open（search.focus 迁 mod+f）→ T04 增 switcher.open。
 */
import { closeExportDialog, closeSyncPanel, closeTagDialog, store } from '../state/store';
import { ShortcutRegistry, type ShortcutDef } from './shortcuts';

/**
 * Esc 分层处理器（单一事实源：注册表动作 overlay.close；设计 1.5.5 固定层序，关闭即止）：
 * 浮层（固定层序取最上层一个）→ 编辑态退出 → 搜索态清空。
 * 浮层组件不得再添加自己的 window 级 Esc 监听（共享约定），Esc 关闭只走这一个入口。
 */
function closeTopLayer(): void {
  const s = store.getSnapshot();
  // ---- 浮层（固定层序取最上层一个，关闭即止）----
  if (s.commandPaletteOpen) {
    store.set({ commandPaletteOpen: false });
    return;
  }
  if (s.quickSwitcherOpen) {
    store.set({ quickSwitcherOpen: false });
    return;
  }
  if (s.shortcutHelpOpen) {
    store.set({ shortcutHelpOpen: false });
    return;
  }
  if (s.settingsOpen) {
    store.set({ settingsOpen: false });
    return;
  }
  if (s.syncPanelOpen) {
    closeSyncPanel();
    return;
  }
  if (s.linkCollectorOpen) {
    store.set({ linkCollectorOpen: false });
    return;
  }
  if (s.videoSaverOpen) {
    store.set({ videoSaverOpen: false });
    return;
  }
  if (s.exportDialogOpen) {
    closeExportDialog(); // 经动作关闭：保留执行期锁定语义（0.7.0 裁定）
    return;
  }
  if (s.tagDialogMode !== null) {
    closeTagDialog(); // 同上：锁定语义保留
    return;
  }
  // ---- 编辑态退出（迁移自 MarkdownEditor 原 window 监听行为）----
  if (s.editing) {
    store.set({ editing: false });
    return;
  }
  // ---- 搜索态清空（SearchBar 输入框内 Esc 为组件级行为，与此天然幂等）----
  if (s.searchQuery !== '' || s.searchHits !== null) {
    store.set({ searchHits: null, searchQuery: '' });
  }
}

/** 构建首期命令表（每次调用返回新数组；动作闭包经 store.getSnapshot() 读最新状态） */
export function buildShortcutTable(): ShortcutDef[] {
  return [
    {
      id: 'search.focus',
      keys: 'mod+f', // T03 起：Ctrl/Cmd+K 让位命令面板（palette.open），聚焦搜索框迁 mod+f
      label: '聚焦搜索框',
      category: '导航',
      run: () => {
        const tick = store.getSnapshot().searchFocusTick;
        store.set({ searchFocusTick: tick + 1 });
      }
    },
    {
      id: 'editor.save',
      keys: 'mod+s',
      label: '保存当前编辑',
      category: '编辑',
      when: () => store.getSnapshot().editing === true,
      run: () => {
        // MarkdownEditor 监听 tick 调 doSave（CONFLICT 确认流保留在组件内）
        const tick = store.getSnapshot().editorSaveTick;
        store.set({ editorSaveTick: tick + 1 });
      }
    },
    {
      id: 'overlay.close',
      keys: 'esc',
      label: '关闭浮层 / 退出编辑 / 清空搜索',
      category: '其他',
      run: closeTopLayer
    },
    {
      id: 'help.open',
      keys: '?',
      label: '快捷键帮助',
      category: '其他',
      run: () => {
        store.set({ shortcutHelpOpen: true });
      }
    },
    {
      id: 'palette.open',
      keys: 'mod+k', // T03 接管 Ctrl/Cmd+K（PRD §6-1 裁定）
      label: '打开命令面板',
      category: '面板',
      run: () => {
        // 互斥由打开动作显式保证：开一个必关另一个
        store.set({ commandPaletteOpen: true, quickSwitcherOpen: false });
      }
    },
    {
      id: 'switcher.open',
      keys: 'mod+o', // T04：快速切换器（仅笔记直达）
      label: '打开快速切换器',
      category: '导航',
      run: () => {
        store.set({ quickSwitcherOpen: true, commandPaletteOpen: false });
      }
    }
  ];
}

/** 全局单例注册表（App 接线与帮助面板消费；构建即注册，冲突在开发期暴露） */
export const shortcutRegistry = new ShortcutRegistry();
for (const def of buildShortcutTable()) {
  shortcutRegistry.register(def);
}