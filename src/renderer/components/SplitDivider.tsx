/**
 * 分屏把手（expert-team-29 iter-2 v0.43.0 CR-30，DECISION-LOG 裁定 4/5/6）：
 * ① 指针捕获拖拽（裁定 4）——pointermove 只写 setSplitInSession 会话镜像（零 prefs 写），
 *    pointerup 一次性 setSplitEnabled 落盘；pointercancel 回滚拖拽前 ratio 并落盘回滚值（E40）。
 * ② 键盘微调（裁定 5）——Arrow ±0.02 / Shift ±0.10 / Home 0.2 / End 0.8，每键单写。
 * ③ 窄窗守卫（裁定 6）——list-narrow（≤1100）/ drawer（≤960）档不可见且不可交互
 *    （JS 守卫：处理器摘除 + tabIndex -1 + aria-hidden；元素保留 DOM——既有 1100 档
 *    CSS display:none 与 :nth-child(3) 退化规则依赖 divider 在场，et28 窄窗断言零回归；
 *    双保险语义，宽档恢复）。
 * 零 clamp 纪律（E33）：本组件零纯核界值常量 import、零 Math.min/max——clamp 归
 * setSplit 纯核。hook 序纪律（K1 同族）：零条件早退，hook 数恒定；narrow 派生居全部 hook 之后。
 */
import { useCallback, useEffect, useRef } from 'react';
import { useNarrowTier } from '../hooks/useNarrowTier';
import { setSplitInSession } from '../lib/tab-state';
import { setSplitEnabled } from '../lib/view-state';
import {
  KEY_END_RATIO,
  KEY_HOME_RATIO,
  KEY_STEP,
  KEY_STEP_COARSE,
  ratioFromPointerX,
  stepRatio,
} from '../lib/split-drag';

interface SplitDividerProps {
  /** 当前分屏比例（会话态——拖拽中由 setSplitInSession 驱动重渲染实时更新） */
  ratio: number;
}

/** 拖拽会话记录：pointerId + 起始 ratio（cancel 回滚源）+ 容器矩形 + 容器元素（卸载清理面） */
interface DragSession {
  pointerId: number;
  startRatio: number;
  rectLeft: number;
  rectWidth: number;
  container: HTMLElement;
}

export function SplitDivider({ ratio }: SplitDividerProps) {
  const tier = useNarrowTier();
  const dragRef = useRef<DragSession | null>(null);

  // 卸载清理（拖拽中窄档守卫切换 → 组件卸载：容器 is-dragging 类兜底移除，防 pane 锁定残留）
  useEffect(
    () => () => {
      dragRef.current?.container.classList.remove('is-dragging');
    },
    []
  );

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      const container = e.currentTarget.parentElement; // .viewer-panes 容器（is-dragging 类承载面 E39）
      if (!container) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      dragRef.current = {
        pointerId: e.pointerId,
        startRatio: ratio,
        rectLeft: container.getBoundingClientRect().left,
        rectWidth: container.getBoundingClientRect().width,
        container,
      };
      container.classList.add('is-dragging');
    },
    [ratio]
  );

  const onPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    // 裁定 4：拖拽中只写会话镜像（零 prefs 写——落盘归 pointerup/cancel 一次性写）
    setSplitInSession({ ratio: ratioFromPointerX(e.clientX, drag.rectLeft, drag.rectWidth) });
  }, []);

  const endDrag = useCallback(
    (e: React.PointerEvent<HTMLDivElement>, cancel: boolean) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== e.pointerId) return;
      dragRef.current = null;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
      drag.container.classList.remove('is-dragging');
      if (cancel) {
        // E40：pointercancel 回滚——回滚到拖拽前 ratio 并落盘回滚值
        setSplitEnabled({ ratio: drag.startRatio });
      } else {
        // 裁定 4：pointerup 一次性落盘（会话镜像终值 = props ratio 最新渲染值）
        setSplitEnabled({ ratio });
      }
    },
    [ratio]
  );

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      let next: number | null = null;
      if (e.key === 'ArrowLeft') next = stepRatio(ratio, e.shiftKey ? -KEY_STEP_COARSE : -KEY_STEP);
      else if (e.key === 'ArrowRight') next = stepRatio(ratio, e.shiftKey ? KEY_STEP_COARSE : KEY_STEP);
      else if (e.key === 'Home') next = KEY_HOME_RATIO;
      else if (e.key === 'End') next = KEY_END_RATIO;
      if (next === null) return;
      e.preventDefault();
      setSplitEnabled({ ratio: next }); // 每键单写（E36）——clamp 归 setSplit 纯核（越界叠加零自写）
    },
    [ratio]
  );

  // 窄窗守卫（裁定 6）：list-narrow/drawer 档把手不可见且不可交互——处理器摘除 + tabIndex -1
  // + aria-hidden（JS 守卫面）；元素保留 DOM（既有 1100 档 CSS display:none 与 :nth-child(3)
  // 退化规则依赖 divider 在场——et28 窄窗断言零回归），CSS 隐藏双保险，宽档恢复。
  // 零条件早退（K1 hook 序纪律：hook 数恒定，narrow 派生居全部 hook 之后）
  const narrow = tier === 'list-narrow' || tier === 'drawer';

  return (
    <div
      className="split-divider"
      role="separator"
      aria-orientation="vertical"
      aria-valuemin={20}
      aria-valuemax={80}
      aria-valuenow={Math.round(ratio * 100)}
      aria-label="分屏比例"
      aria-hidden={narrow ? true : undefined}
      tabIndex={narrow ? -1 : 0}
      onPointerDown={narrow ? undefined : onPointerDown}
      onPointerMove={narrow ? undefined : onPointerMove}
      onPointerUp={narrow ? undefined : (e) => endDrag(e, false)}
      onPointerCancel={narrow ? undefined : (e) => endDrag(e, true)}
      onKeyDown={narrow ? undefined : onKeyDown}
    />
  );
}