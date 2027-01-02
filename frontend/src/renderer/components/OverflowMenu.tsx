/**
 * OverflowMenu——溢出菜单纯展示组件（0.24.0 expert-team-22 iter-3；DESIGN §3.4 视觉规格终稿
 * 承载 + contract-design §3.1/§3.2 契约承用——SlashMenu 同族纪律：组件面零开合态自建零
 * 键盘监听，开合态/分组描述符/锚定全由 lib/overflow-menu 信号源 + ViewerEditor 施工面承载；
 * ~100 行级预算面 spec §7 锁定）。
 *
 * 挂载面 = App 挂载区尾（NoteKeyDialog 挂载行之后——contract-design §2.2 ③：DOM 尾 = z45
 * 族同阶最上 paint 层 §2.4 证明面）；定位面 = fixed + 锚视口坐标内联（DOM 尾挂载物理后果
 * 施工侧承载裁定——DESIGN §3.4 relative 容器形态与尾挂载物理不相容，偏差登记；裁切面核验
 * = .viewer overflow-y auto 在位 fixed 零裁切）。
 *
 * 行为面四通道（DESIGN §3.4）：Esc 关 = closeTopLayer overflowMenu 层（shortcut-table 浮层
 * 组末插位——组件零自建 window keydown 监听共享约定 App.tsx:249 不违）/ click-outside 关
 * （document 级 mousedown 组件本地事件面——锚钮豁免 = 「更多」钮 toggle 语义让位 click
 * （mousedown 先于 click 竞态防 toggle 重开）；菜单内部豁免）/ 行点击 = 执行既有动作闭包 +
 * 关（palette execute 同谱）/「更多」钮 toggle 关（ViewerEditor 施工面）。
 *
 * a11y 最小面（DESIGN §3.4——contract-design §3.6 设计师终裁面最小面采纳）：原生 button 行
 * Tab 可达 + 点击即执行 + title/aria-label 双全纪律（CalendarView.tsx:213 同形先例）；
 * 「更多」钮 aria-expanded 承载 = ViewerEditor 施工面；开启零自动聚焦（下拉菜单无输入面——
 * palette 输入框语义不同族）；键盘 roving 高亮 = 增强候选登记零落码（零死 CSS——.active
 * 规则不落，palette-row.active/slash-menu-item-active 先例族未来面）。
 */
import { useEffect, useRef } from 'react';
import { closeOverflowMenu, getOverflowMenuState, type OverflowMenuGroup } from '../lib/overflow-menu';
import { Icon } from './Icon';

/** 组件 props 契约（contract-design §3.2 建议面——可选化承载裁定：it6 canary 锚零参挂载
 *  字面量 `{overflowMenuOpen && <OverflowMenu />}` 定稿；全缺省 = 信号源内部读取面
 *  （getOverflowMenuState plain read——非 hook 零 hooks 状态纪律保持，SlashMenu.tsx:20-21
 *  同族）；显式注入面 = 测试/施工扩展预留） */
export interface OverflowMenuProps {
  /** 分组描述符（缺省 = 信号源读取面——ViewerEditor 打开时刻注入态） */
  groups?: ReadonlyArray<OverflowMenuGroup>;
  /** 关闭回调（缺省 = 信号源 closeOverflowMenu——焦点回还通道统一触发面） */
  onClose?: () => void;
}

export function OverflowMenu({ groups, onClose }: OverflowMenuProps = {}): JSX.Element {
  const state = getOverflowMenuState();
  const menuGroups: ReadonlyArray<OverflowMenuGroup> = groups ?? state.groups;
  const anchor = state.anchor;
  const close = onClose ?? closeOverflowMenu;
  const menuRef = useRef<HTMLDivElement | null>(null);

  // click-outside 关闭（document 级 mousedown 组件本地事件面——DESIGN §3.4 行为面；零 Esc
  // 自建——共享约定 App.tsx:249）。锚钮豁免 = 「更多」钮 toggle 语义让位 click（mousedown
  // 先于 click 竞态防 toggle 重开）；菜单内部豁免（行点击 run + close 编排组件面）；监听
  // 组件生命周期安装/卸载——零 window 级共享约定不违（it6 canary 锚：mousedown 非 keydown）
  useEffect(() => {
    const onDocMouseDown = (event: MouseEvent): void => {
      const target = event.target as Node | null;
      if (target === null) return;
      if (anchor !== null && anchor.el.contains(target)) return;
      if (menuRef.current !== null && menuRef.current.contains(target)) return;
      close();
    };
    document.addEventListener('mousedown', onDocMouseDown);
    return () => {
      document.removeEventListener('mousedown', onDocMouseDown);
    };
  }, [anchor, close]);

  return (
    <div
      ref={menuRef}
      className="overflow-menu"
      style={
        anchor !== null
          ? { top: `calc(${anchor.bottom}px + var(--space-2xs))`, right: `${window.innerWidth - anchor.right}px` }
          : undefined
      }
    >
      {menuGroups.map((group) => (
        <div key={group.title}>
          <div className="overflow-menu-group">{group.title}</div>
          {group.items.map((item) => (
            <button
              key={item.id}
              type="button"
              className="overflow-menu-item"
              title={item.title}
              aria-label={item.title}
              onClick={() => {
                item.run();
                close();
              }}
            >
              {item.icon !== undefined && <Icon name={item.icon} size="md" />}
              {item.label}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}