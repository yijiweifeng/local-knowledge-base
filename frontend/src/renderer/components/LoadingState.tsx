/**
 * LoadingState——统一加载态组件（expert-team-29 iter-1 v0.42.0 CR-25，DESIGN §2）。
 * 三 variant：list（N 行骨架）/ block（标题条 + 正文条 ×3）/ spinner（CSS 圆环）。
 * 零新依赖纯 CSS；容器 role="status" + aria-busy="true" + aria-live="polite"；
 * 骨架/圆环装饰层 aria-hidden（语义由文本通道承载）；文案逐字保留各站点定稿。
 *
 * 硬纪律（DESIGN §2.2）：loading ≠ empty——本组件永不渲染 EmptyState，空态永不渲染骨架；
 * 加载完成即卸载（零关闭态残留分支）；短时操作禁用本组件（沿用轻文本/按钮禁用态）。
 * reduced-motion：全局归零段（global.css @media prefers-reduced-motion）自动覆盖扫光/旋转，
 * 骨架变静态灰块、spinner 变静态圆环，文案仍可读——零逐组件处理。
 */

export interface LoadingStateProps {
  /** 形态：列表骨架 / 阅读区块骨架 / 圆环（默认 spinner） */
  variant?: 'list' | 'block' | 'spinner';
  /** 轻文本文案（各站点定稿逐字，如「加载中…」「正在检索…」） */
  label: string;
  /** 布局槽位兼容（list-empty / viewer-empty / query-block-loading / form-hint 等） */
  className?: string;
  /** 列表骨架行数（默认 3；ItemList 传 4） */
  rows?: number;
}

export function LoadingState({ variant = 'spinner', label, className, rows = 3 }: LoadingStateProps): JSX.Element {
  const rootClass = className !== undefined && className.length > 0 ? `loading-state ${className}` : 'loading-state';
  return (
    <div className={rootClass} role="status" aria-busy="true" aria-live="polite">
      <span className="loading-state-label">{label}</span>
      {variant === 'list' && (
        <div className="loading-state-skeleton" aria-hidden="true">
          {Array.from({ length: rows }, (_, i) => (
            <div className="skeleton-row" key={i} />
          ))}
        </div>
      )}
      {variant === 'block' && (
        <div className="loading-state-skeleton" aria-hidden="true">
          <div className="skeleton-title" />
          <div className="skeleton-line" />
          <div className="skeleton-line" />
          <div className="skeleton-line" />
        </div>
      )}
      {variant === 'spinner' && <div className="loading-state-spinner" aria-hidden="true" />}
    </div>
  );
}
