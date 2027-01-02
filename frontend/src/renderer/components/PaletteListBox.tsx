/**
 * PaletteListBox——命令面板 / 快速切换器共享列表框（expert-team-29 iter-1 v0.42.0 壳层收敛，
 * DESIGN §1.1）。收敛面 = 「壳 + 输入框 + 键盘导航 + 列表容器 + 空态插槽」；数据构建与行渲染
 * 归各调用方（分组 vs 扁平是产品差异，非重复——不合并渲染形态）。
 *
 * 纪律：DialogShell 内部 T0–T3 时序零改动（本轮不触 DialogShell.tsx）；onKeyDown 只处理
 * 方向键循环 + Enter，Esc 不处理（继续走全局 closeTopLayer 单一入口——共享约定）；
 * entryCount === 0 时方向键 / Enter no-op；零 window 级监听；data-autofocus 保留（et-28 E9 口径）。
 */
import { type ReactNode } from 'react';
import { DialogShell } from './DialogShell';

/** 结果上限（与历史 CommandPalette/QuickSwitcher 同口径，收敛单点） */
export const PALETTE_RESULT_LIMIT = 50;

export interface PaletteListBoxProps {
  /** DialogShell id（command-palette / quick-switcher） */
  dialogId: 'command-palette' | 'quick-switcher';
  dialogTitle: string;
  /** DialogShell className（'command-palette' / 'command-palette quick-switcher'） */
  dialogClassName: string;
  inputPlaceholder: string;
  query: string;
  onQueryChange: (q: string) => void;
  /** 扁平展示序条目数（键盘导航边界）；0 时方向键 / Enter no-op */
  entryCount: number;
  /** 高亮索引更新（调用方传 setState updater；模长循环在共享层计算） */
  onActiveIndexChange: (updater: (i: number) => number) => void;
  /** Enter：调用方以 entries[activeIndex] 执行（先关面板再 run 顺序由调用方承载） */
  onExecuteActive: () => void;
  /** 遮罩点击关闭（store.set 关闭信号，调用方保留） */
  onClose: () => void;
  /** 列表体（分组 / 行渲染 / 空态）由调用方提供 */
  children: ReactNode;
}

export function PaletteListBox({
  dialogId,
  dialogTitle,
  dialogClassName,
  inputPlaceholder,
  query,
  onQueryChange,
  entryCount,
  onActiveIndexChange,
  onExecuteActive,
  onClose,
  children
}: PaletteListBoxProps): JSX.Element {
  return (
    <DialogShell id={dialogId} title={dialogTitle} className={dialogClassName} onMaskClick={onClose}>
      <input
        data-autofocus
        className="palette-input"
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        onKeyDown={(e) => {
          // 组件本地只处理方向键循环 + Enter；Esc 走全局注册表分层（共享约定）
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (entryCount > 0) onActiveIndexChange((i) => (i + 1) % entryCount);
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (entryCount > 0) onActiveIndexChange((i) => (i - 1 + entryCount) % entryCount);
          } else if (e.key === 'Enter') {
            e.preventDefault();
            if (entryCount > 0) onExecuteActive();
          }
        }}
        placeholder={inputPlaceholder}
      />
      <div className="palette-results">{children}</div>
    </DialogShell>
  );
}
