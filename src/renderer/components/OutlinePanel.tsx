/**
 * C03 大纲悬浮面板（批次 2 T01，设计 1.4.3）：.app-body 内右侧绝对定位悬浮层
 * （不挤压 840px 阅读列；z-index 45——低于同步面板 60 与遮罩 100、高于批量操作栏 5，
 * 阶梯登记见共享约定 §8）。
 * 条目按层级缩进（--outline-level 自定义属性传入，零字面量）；点击跳转定位
 * （目标处于折叠隐藏区间时先自动展开包含它的折叠 key——UNCLEAR-4：点击即意图到达）；
 * U+2023/U+25BE 折叠控件（批 2 iter-1g 迁 Icon caret-right/chevron-down——stopPropagation 防触发行点击跳转）；
 * scroll spy：.viewer 滚动监听 + rAF 节流 + 纯函数判定（computeActiveHeadingIndex，
 * 不选 IntersectionObserver——折叠隐藏会使 IO 根边距语义复杂化，UNCLEAR-5）。
 */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { store, useApp } from '../state/store';
import {
  computeActiveHeadingIndex,
  escapeSelectorAttrValue,
  findContainingCollapsedKeys,
  type HeadingInfo
} from '../lib/headings';
import { Icon } from './Icon';

/** scroll spy 判定阈值（px）：标题顶 ≤ 视口顶 + 阈值即视为「已读到」 */
const SPY_THRESHOLD = 24;

export function OutlinePanel({ headings }: { headings: HeadingInfo[] }): JSX.Element {
  const collapsed = useApp((s) => s.outlineCollapsed);
  const [activeIndex, setActiveIndex] = useState(0);
  const rafRef = useRef(0);

  // scroll spy：.viewer 滚动监听 + rAF 节流；折叠重放后重算
  // （outlineCollapsed 依赖：ViewerEditor 的 useLayoutEffect 重放先于本 effect 完成）
  useEffect(() => {
    const viewer = document.querySelector('.viewer');
    if (viewer === null) return;
    let ticking = false;
    const update = (): void => {
      ticking = false;
      const viewerTop = viewer.getBoundingClientRect().top;
      const els = viewer.querySelectorAll('.viewer-body [data-kb-key]');
      const tops: number[] = [];
      for (const el of Array.from(els)) tops.push(el.getBoundingClientRect().top);
      const spy = computeActiveHeadingIndex(tops, viewerTop, SPY_THRESHOLD);
      setActiveIndex(spy === -1 ? 0 : spy); // 无命中 → 高亮首项（设计 1.4.3）
    };
    const onScroll = (): void => {
      if (ticking) return;
      ticking = true;
      rafRef.current = requestAnimationFrame(update);
    };
    viewer.addEventListener('scroll', onScroll, { passive: true });
    update();
    return () => {
      viewer.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(rafRef.current);
    };
  }, [headings, collapsed]);

  /** 点击跳转定位：目标处于折叠隐藏区间先展开包含 key，rAF 后 scrollIntoView（等折叠重放完成） */
  const jumpTo = (key: string): void => {
    const containing = findContainingCollapsedKeys(key, collapsed, headings);
    if (containing.length > 0) {
      store.set({ outlineCollapsed: collapsed.filter((k) => !containing.includes(k)) });
    }
    requestAnimationFrame(() => {
      const el = document.querySelector(`.viewer-body [data-kb-key="${escapeSelectorAttrValue(key)}"]`);
      if (el === null) return; // 提取器保守漏检/标题非直接子元素：no-op（UNCLEAR-1）
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    });
  };

  /** 折叠切换：key 增删（DOM 级隐藏由 ViewerEditor 的 useLayoutEffect 重放） */
  const toggleCollapse = (key: string): void => {
    const next = collapsed.includes(key) ? collapsed.filter((k) => k !== key) : [...collapsed, key];
    store.set({ outlineCollapsed: next });
  };

  return (
    <aside className="outline-panel">
      <div className="outline-title">大纲</div>
      {headings.map((h, index) => {
        const isCollapsed = collapsed.includes(h.key);
        return (
          <div
            key={h.key}
            className={`outline-item${index === activeIndex ? ' outline-item-active' : ''}`}
            style={{ '--outline-level': String(h.level) } as CSSProperties}
            onClick={() => jumpTo(h.key)}
          >
            {/* U01 承载面①（expert-team-23 iter-1 键盘语义）：文本面升举三件套 role="button" + tabIndex={0} + onKeyDown——
                键盘激活 = 与 div onClick 同 jumpTo(h.key)（EARS ④ 等价面）；鼠标走 div 冒泡 / 键盘走 span——互斥分工零双触发
                （span 零 onClick）；Space preventDefault 防页面滚动；div 本体不加 role（内含真 button 折叠控制
                outline-collapse-btn——button-in-button ARIA 嵌套规避，DESIGN §1.2）；
                焦点环 = :focus-visible 全局规则（global.css iter-1 分区登记面）自动承载——零新 CSS */}
            <span
              className="outline-item-text"
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  jumpTo(h.key);
                }
              }}
            >
              {h.text.length > 0 ? h.text : '（空标题）'}
            </span>
            <button
              className="outline-collapse-btn btn-icon"
              title={isCollapsed ? '展开本节' : '折叠本节'}
              onClick={(e) => {
                e.stopPropagation();
                toggleCollapse(h.key);
              }}
            >
              {/* C110 批 2 治理站点：折叠/展开双态 Icon caret-right/chevron-down 16px sm 档
                  （原 U+2023/U+25BE 字符形退役——C-13 单名收敛：caret-right 折叠前缀/chevron-down 展开） */}
              {isCollapsed ? <Icon name="caret-right" size="sm" /> : <Icon name="chevron-down" size="sm" />}
            </button>
          </div>
        );
      })}
    </aside>
  );
}