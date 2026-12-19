/**
 * EmptyState：统一空态组件（0.11.0 批次 4 C16，设计 1.7.1）。
 * 纯展示：字符图标（Unicode 零资源红线，☰🔗⟲💾⛶★ 先例族）+ 主/副文案（PRD §3.1 定稿逐字）
 * + 行动按钮插槽（按钮组由接入方组装，复用 .btn 家族——组件零动作逻辑零 IPC 零落盘）。
 * className = 布局槽位兼容：原空态类名挂接点保留（list-empty/viewer-empty/history-empty/
 * palette-empty/sidebar-empty/filter-empty），槽位不变纯形态升级；样式见 global.css
 * 「空态统一分区」（.empty-state 族，全 token 引用，暗色 [data-theme="dark"] 自动适配）。
 * 边界：加载态（loading ≠ empty 语义区分）不入本组件——「加载中…」「正在初始化…」保持轻文本。
 */
import { type ReactNode } from 'react';

export interface EmptyStateProps {
  /** Unicode 字符图标（零资源红线；🗒🔍🧹🗑⟲📋📖 定稿选型，P2 同族微调权在 S4） */
  icon: string;
  /** 主文案（定稿，简体中文） */
  title: string;
  /** 副文案（定稿；缺省或空串不渲染） */
  description?: string;
  /** 行动按钮插槽（由接入方组装；缺省不渲染——七处 P0 中四处无按钮） */
  actions?: ReactNode;
  /** 布局槽位兼容（原空态类名挂接点保留，槽位不变纯形态升级） */
  className?: string;
}

export function EmptyState({ icon, title, description, actions, className }: EmptyStateProps): JSX.Element {
  const rootClass = className !== undefined && className.length > 0 ? `empty-state ${className}` : 'empty-state';
  return (
    <div className={rootClass}>
      <div className="empty-state-icon" aria-hidden="true">{icon}</div>
      <div className="empty-state-title">{title}</div>
      {description !== undefined && description.length > 0 && <div className="empty-state-desc">{description}</div>}
      {actions !== undefined && actions !== null && <div className="empty-state-actions">{actions}</div>}
    </div>
  );
}