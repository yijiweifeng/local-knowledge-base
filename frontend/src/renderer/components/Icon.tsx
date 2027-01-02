/**
 * Icon.tsx — C110 图标组件（0.17.0 批 1；UI 功能图标唯一出口）。
 *
 * 渲染契约（ADR-002 锁定参数，组件内恒定）：viewBox 24 / fill none / stroke currentColor /
 * stroke-width 1.5（24 viewBox 基准，三档同比缩放不另设参数）/ round cap+join。图标内禁写死
 * 色值（P0-3）——激活态走既有按钮态类族（btn-outline-active/btn-panel-active/btn-focus-active/
 * btn-pin-active），图标随父级 color 流动：暗色 currentColor 自动适配零额外色值（C110 EARS）。
 *
 * 尺寸三档（spec §8 必增 token）：sm 16px 行内（列表行标/文内控件）/ md 20px 按钮内（动作行
 * 「图标+文字」/工具条）/ lg 24px 独立（EmptyState 52px 容器内 glyph/独立图标按钮）。尺寸一律
 * 经 --icon-size-* token 引用，禁裸 px 字面量（分区外零字面量纪律同构）；禁 18px 等中间档
 * 一次性值（DESIGN §1.2 档位边界）。
 *
 * a11y 双模（C110 EARS）：缺省装饰语义 aria-hidden="true"（图标+文字按钮/空态 glyph——按钮
 * 文字或容器承载可访问名）；label 提供 → role="img" + aria-label + <title>（纯图标按钮
 * title+aria-label 双全之组件侧支撑；按钮 title 由调用方产出，双全纪律见 DESIGN §1.5）。
 *
 * 数据源：icon-paths.ts 常量表（path 常量 vendoring + 双层 attribution）；IconName = keyof
 * typeof ICON_PATHS 编译期白名单。本文件持有全 renderer 唯一 <svg> 模板（组件唯一出口纪律，
 * icon-governance 结构断言）；接入方禁止另造裸内联 svg。
 */
import { ICON_PATHS, type IconName } from './icon-paths';

export type { IconName };

/** 尺寸档（三档禁中间档一次性值；16/20/24px → var(--icon-size-*)） */
export type IconSize = 'sm' | 'md' | 'lg';

export interface IconProps {
  /** kebab-case 语义名（IconName 联合类型 = 常量表键集，编译期白名单） */
  name: IconName;
  /** 尺寸档，缺省 'md'（按钮内 20px 为最高频档） */
  size?: IconSize;
  /** 布局槽位类（接入方组装，组件零样式决策） */
  className?: string;
  /** 可访问名：提供 → role="img" + aria-label + <title>；缺省 → 装饰语义 aria-hidden="true" */
  label?: string;
}

/** 三档尺寸 → CSS token 映射（尺寸一律经 token，禁裸 px——system-design §1.2/§1.7） */
const SIZE_TOKEN: Record<IconSize, string> = {
  sm: 'var(--icon-size-sm)',
  md: 'var(--icon-size-md)',
  lg: 'var(--icon-size-lg)'
};

export function Icon({ name, size = 'md', className, label }: IconProps): JSX.Element {
  const sizeToken = SIZE_TOKEN[size];
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={label ? undefined : 'true'}
      aria-label={label}
      role={label ? 'img' : undefined}
      focusable="false"
      className={className}
      style={{ width: sizeToken, height: sizeToken }}
    >
      {label ? <title>{label}</title> : null}
      {ICON_PATHS[name].d.map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  );
}