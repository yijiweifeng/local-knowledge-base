/**
 * EmptyState：统一空态组件（0.11.0 批次 4 C16，设计 1.7.1；0.17.0 批 1 C110 图标通道改型）。
 * 纯展示：图标节点 + 主/副文案（PRD §3.1 定稿逐字）+ 行动按钮插槽（按钮组由接入方组装，
 * 复用 .btn 家族——组件零动作逻辑零 IPC 零落盘）。
 * C110 改型（system-design §1.4 单轨切换）：图标通道改 iconNode: ReactNode——批 1 起一律
 * <Icon name="…" size="lg" />（24px 独立档，52px 渐变容器内 glyph）；旧 Unicode 字符图标
 * 通道（原 icon 属性，U+ 码位先例族）同批移除，不留双轨——11 处调用点全部在批 1 迁移名单内，
 * 渲染层内部组件无外部消费者，改型零波及。glyph 色 = 容器 color（--text-dim，global.css
 * 空态分区登记；accent 配额保护 + 暗色一致性，DESIGN §1.4 裁定）。
 * className = 布局槽位兼容：原空态类名挂接点保留（list-empty/viewer-empty/history-empty/
 * palette-empty/sidebar-empty/filter-empty），槽位不变纯形态升级；样式见 global.css
 * 「空态统一分区」（.empty-state 族，全 token 引用，暗色 [data-theme="dark"] 自动适配）。
 * 边界：加载态（loading ≠ empty 语义区分）不入本组件——「加载中…」「正在初始化…」保持轻文本。
 */
import { type ReactNode } from 'react';

export interface EmptyStateProps {
  /** 图标节点（批 1 起一律 <Icon name="…" size="lg" />；52px 容器内 glyph 落 24px 独立档——D5） */
  iconNode: ReactNode;
  /** 主文案（定稿，简体中文） */
  title: string;
  /** 副文案（定稿；缺省或空串不渲染） */
  description?: string;
  /** 行动按钮插槽（由接入方组装；缺省不渲染——七处 P0 中四处无按钮） */
  actions?: ReactNode;
  /** 布局槽位兼容（原空态类名挂接点保留，槽位不变纯形态升级） */
  className?: string;
}

export function EmptyState({ iconNode, title, description, actions, className }: EmptyStateProps): JSX.Element {
  const rootClass = className !== undefined && className.length > 0 ? `empty-state ${className}` : 'empty-state';
  return (
    <div className={rootClass}>
      {/* 装饰性容器 aria-hidden（既有基线保留）：空态语义由 title/description 文本通道承载，
          glyph 不重复朗读（DESIGN §1.5 a11y——Icon 不带 label，装饰双模缺省分支） */}
      <div className="empty-state-icon" aria-hidden="true">{iconNode}</div>
      <div className="empty-state-title">{title}</div>
      {description !== undefined && description.length > 0 && <div className="empty-state-desc">{description}</div>}
      {actions !== undefined && actions !== null && <div className="empty-state-actions">{actions}</div>}
    </div>
  );
}