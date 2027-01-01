/**
 * DialogShell（CR-11，expert-team-28 iter-1 v0.40.0）：22 个 modal-mask 对话框的统一
 * 焦点管理壳层。零依赖、零业务态——props 不含 open / running（开合由各对话框既有信号源
 * 条件挂载；任务锁 running 的遮罩/Esc no-op 守卫仍逐文件保留在本组件之外）。
 *
 * 焦点时序（DESIGN §2）：
 * - T0 挂载 effect 记录 document.activeElement（null / body → 记 null，关闭时不回焦）；
 * - T1 rAF 内按优先级聚焦：[data-autofocus] → dangerConfirm 时 .modal-actions 首个
 *   可聚焦（取消钮恒左置）→ 首个 input/textarea/select → 首个可见可聚焦 → 对话框根；
 * - T2 keydown Tab 陷阱：边界每次 Tab 按 DOM 序实时重算（tabIndex >= 0、非 disabled、
 *   可见），首尾环绕 preventDefault；
 * - T3 document focusin 兜底：仅栈顶实例行动，焦点逃出对话框时拉回首个可聚焦；
 * - 关闭卸载 cleanup：rAF 内回焦 T0 触发元素（仍在文档内、非 disabled、可见时），
 *   否则静默 no-op。
 * Esc 仍只走 App window keydown → closeTopLayer（本壳零 Esc 处理、零 window 监听）。
 * 嵌套时仅顶层对话框拥有陷阱：模块级挂载栈 dialogStack 记录挂载顺序，onFocusIn
 * 兜底与 Tab 陷阱仅当本实例为栈顶（栈末元素）时行动——下层监听在上层打开期间
 * 挂起；卸载时按引用从栈中删除（不假设 LIFO 卸载顺序）。
 */
import { useEffect, useRef, type ReactNode } from 'react';

export interface DialogShellProps {
  /** 对话框标识（data-dialog-id 锚点） */
  id: string;
  /** aria-label 文案（优先）；缺省时用 labelledBy */
  title?: string;
  /** aria-labelledby 目标 id（title 缺省时用） */
  labelledBy?: string;
  /** 遮罩点击回调（任务锁 no-op 守卫由调用方逐文件保留） */
  onMaskClick?: () => void;
  /** 危险确认框：初始焦点落在 .modal-actions 首个可聚焦（取消钮） */
  dangerConfirm?: boolean;
  /** 对话框根 className（默认 'modal'；如 'modal modal-wide' / 'command-palette'） */
  className?: string;
  /** 遮罩 className（默认 'modal-mask'；如 'modal-mask tag-manage-modal'） */
  maskClassName?: string;
  /** 渲染在对话框根之后、遮罩内的兄弟节点（如 TagManageDialog 色板阻断容器） */
  maskChildren?: ReactNode;
  children: ReactNode;
}

/** 可聚焦判定：tabIndex >= 0、非 disabled、可见（有渲染盒） */
function isFocusable(el: Element): el is HTMLElement {
  if (!(el instanceof HTMLElement)) return false;
  if (el.tabIndex < 0) return false;
  if (el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement || el instanceof HTMLButtonElement) {
    if (el.disabled) return false;
  }
  if ((el as HTMLElement).getClientRects().length === 0) return false;
  return true;
}

/** 对话框内全部可聚焦元素（DOM 序，每次调用实时重算） */
function collectFocusable(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(
    'button, [href], input, select, textarea, [tabindex]'
  )).filter(isFocusable);
}

function firstInput(root: HTMLElement): HTMLElement | null {
  for (const el of root.querySelectorAll<HTMLElement>('input, textarea, select')) {
    if (isFocusable(el)) return el;
  }
  return null;
}

/** 模块级挂载栈：记录 DialogShell 实例的挂载顺序，栈末元素为当前栈顶（顶层对话框） */
const dialogStack: object[] = [];

export function DialogShell(props: DialogShellProps): JSX.Element {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const stackTokenRef = useRef<object | null>(null);
  const { id, title, labelledBy, onMaskClick, dangerConfirm, className, maskClassName, maskChildren, children } = props;

  useEffect(() => {
    // 挂载栈入栈：本实例成为栈顶（挂载即栈顶，T1 rAF 初始焦点不受守卫影响）
    const stackToken: object = {};
    dialogStack.push(stackToken);
    stackTokenRef.current = stackToken;
    const isTop = (): boolean => dialogStack[dialogStack.length - 1] === stackToken;

    // T0：记录触发元素（null / body → 记 null，关闭时不回焦）
    const active = document.activeElement;
    triggerRef.current = active instanceof HTMLElement && active !== document.body ? active : null;

    const root = rootRef.current;
    if (root === null) {
      const idx = dialogStack.indexOf(stackToken);
      if (idx >= 0) dialogStack.splice(idx, 1);
      if (stackTokenRef.current === stackToken) stackTokenRef.current = null;
      return;
    }

    const focusInitial = (): void => {
      const marked = root.querySelector<HTMLElement>('[data-autofocus]');
      if (marked !== null && isFocusable(marked)) {
        marked.focus({ preventScroll: true });
        return;
      }
      if (dangerConfirm) {
        const actions = root.querySelector<HTMLElement>('.modal-actions');
        const first = actions !== null ? collectFocusable(actions)[0] : undefined;
        if (first !== undefined) {
          first.focus({ preventScroll: true });
          return;
        }
      }
      const input = firstInput(root);
      if (input !== null) {
        input.focus({ preventScroll: true });
        return;
      }
      const first = collectFocusable(root)[0];
      if (first !== undefined) {
        first.focus({ preventScroll: true });
        return;
      }
      root.focus({ preventScroll: true });
    };

    // T1：下一帧初始焦点（等待子节点布局完成）
    const raf = requestAnimationFrame(focusInitial);

    // T3：焦点逃逸兜底——focusin 落在对话框外时拉回；仅栈顶实例行动
    // （非栈顶直接 return：上层对话框打开期间，下层监听挂起，不拉回焦点）
    const onFocusIn = (e: FocusEvent): void => {
      if (!isTop()) return;
      const target = e.target as Node | null;
      if (target !== null && root.contains(target)) return;
      const first = collectFocusable(root)[0];
      if (first !== undefined) first.focus({ preventScroll: true });
      else root.focus({ preventScroll: true });
    };
    document.addEventListener('focusin', onFocusIn);

    return () => {
      // 挂载栈出栈：按引用删除（卸载顺序可能非逆序挂载，勿 pop 栈顶）
      const idx = dialogStack.indexOf(stackToken);
      if (idx >= 0) dialogStack.splice(idx, 1);
      if (stackTokenRef.current === stackToken) stackTokenRef.current = null;
      cancelAnimationFrame(raf);
      document.removeEventListener('focusin', onFocusIn);
      // 关闭回焦：下一帧执行；触发元素已卸载 / disabled / 不可见 → 静默 no-op
      const trigger = triggerRef.current;
      requestAnimationFrame(() => {
        if (trigger !== null && document.contains(trigger) && isFocusable(trigger)) {
          trigger.focus({ preventScroll: true });
        }
      });
    };
    // 挂载即接管、卸载即释放：仅依赖挂载时刻（dangerConfirm 挂载后不变）
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>): void => {
    if (e.key === 'Tab') {
      // 仅栈顶实例拥有 Tab 陷阱（非栈顶直接 return：上层对话框打开期间下层不拦截）
      if (stackTokenRef.current === null || dialogStack[dialogStack.length - 1] !== stackTokenRef.current) return;
      const root = rootRef.current;
      if (root === null) return;
      const focusables = collectFocusable(root);
      if (focusables.length === 0) {
        e.preventDefault();
        root.focus({ preventScroll: true });
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement as HTMLElement | null;
      if (e.shiftKey) {
        if (active === first || active === null || !root.contains(active)) {
          e.preventDefault();
          last.focus({ preventScroll: true });
        }
      } else if (active === last || active === null || !root.contains(active)) {
        e.preventDefault();
        first.focus({ preventScroll: true });
      }
    }
  };

  return (
    <div className={maskClassName ?? 'modal-mask'} onClick={onMaskClick}>
      <div
        ref={rootRef}
        className={className ?? 'modal'}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        aria-labelledby={labelledBy}
        data-dialog-id={id}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={onKeyDown}
      >
        {children}
      </div>
      {maskChildren}
    </div>
  );
}
