/**
 * 相关笔记面板（0.17.0 批次 1 C88；DESIGN §4 阅读区 · 相关面板）：阅读区右侧悬浮
 * （.app-body 内绝对定位——link-panel 同配方 z-index 45 族；互斥组第五成员——开一必关其余
 * 经 setViewerPanel(null) + ViewerEditor 反向收起 effect，store.ts 零触碰口径；同槽位
 * z-45/240px 几何重叠事实由互斥语义杜绝——DESIGN §4.1/system-design §4.5 裁定）。
 *
 * 数据 = note:related 只读信封（kb.noteRelated——api/kb.ts KbError 惯例拆封；相关计算零写
 * 笔记只读纪律）；面板打开期间 kb:changed 订阅重取（EARS C88-② 增量更新——编辑后刷新；
 * App.tsx 刷新泵同址语义之组件自足实现，App.tsx 零触碰）。
 *
 * 状态五态（DESIGN §4.4；loading ≠ empty 语义区分）：
 * - 加载：note:related 未返回 → 轻文本「正在计算相关笔记…」（非 EmptyState）；
 * - 空：计算完成零结果 → EmptyState（network glyph 24px + 定稿文案）；
 * - 错误：计算失败 → 轻文本「相关笔记计算失败」+「重试」btn-sm 内联 + 状态栏分类披露
 *   「相关笔记计算失败：{原因}」（中文不暴露技术细节——信封消息即中文）；
 * - 有值：top-N 列表两项结构（行1 标题 ellipsis + 行2 理由微行 caption/text-dim）；
 * - 边界：满列表 max-height 滚动 / 标题超长 ellipsis / 弱关联披露 / 库内仅此一篇空态
 *   （相关计算排除自身——纯函数架构纪律）。
 *
 * 理由微行文案口径（§4.3 定稿）：共链 {n} / 共标签 {名1} {名2}（最多列 2，超出「等 {n} 个」）/
 * 正文词重叠 {n} 词；多维度「 · 」分隔；弱关联（仅 token 重叠档）追加「关联较弱」。
 * 数据源 = RelatedReason.detail（shared 纯函数中文明细——system-design §4.2 形态）；逐维口径
 * 转换为渲染层展示决策（数字按维度口径自 detail 提取；转换失败回落原始 detail——同迭代
 * 双端口径自含，无跨批漂移面）。
 *
 * a11y（§4.6 键盘全路径——新面板 P1 欠账零顺延，uiux §6.2 升级口径）：容器 role="region"
 * aria-label「相关笔记」；Tab 入面板（roving tabindex 当前项为 tab 停靠点）；ArrowUp/
 * ArrowDown 移动当前项（高亮 = accent-softer 浅染——history-item-active 同族）；Enter 打开
 * 目标笔记（原生按钮激活 → selectNote 单一入口）；Esc 关闭 + 焦点回还「相关」按钮由
 * ViewerEditor 经 lib/related-panel 关闭通道承载（closeTopLayer relatedPanel 层——§4.5）。
 * 列表项按钮语义（HitPreviewPanel 先例——§4.6「role=list/listitem 或按钮语义，前端按
 * 既有面板族惯例落地」）。空态/加载文本：文本通道完整（非仅图标语义——双通道纪律）。
 */
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { RelatedItem, RelatedReason } from '../../shared/related-notes';
import { KbError, kb } from '../api/kb';
import { run, selectNote, store } from '../state/store';
import { EmptyState } from './EmptyState';
import { Icon } from './Icon';

/** 共链维度 detail 数字提取（system-design §4.2 形态「共引用 {n} 篇笔记」→ §4.3 展示「共链 {n}」） */
function formatSharedLink(reason: RelatedReason): string {
  const matched = /共引用 (\d+) 篇笔记/.exec(reason.detail);
  return matched !== null ? `共链 ${matched[1]}` : reason.detail;
}

/** 共标签维度：detail「共标签：{名1}、{名2}…」→ §4.3 展示（最多列 2 个，超出「等 {n} 个」） */
function formatSharedTags(reason: RelatedReason): string {
  const names = reason.detail.replace(/^共标签：/, '').split('、').filter((name) => name.length > 0);
  if (names.length <= 2) return `共标签 ${names.join(' ')}`;
  return `共标签 ${names.slice(0, 2).join(' ')} 等 ${names.length} 个`;
}

/** token 重叠维度 detail 数字提取（「词面重叠 {n} 处」→ §4.3 展示「正文词重叠 {n} 词」） */
function formatTokenOverlap(reason: RelatedReason): string {
  const matched = /词面重叠 (\d+) 处/.exec(reason.detail);
  return matched !== null ? `正文词重叠 ${matched[1]} 词` : reason.detail;
}

/** 理由微行整行文案（§4.3：维度文案「 · 」分隔；弱关联档追加「关联较弱」——EARS ③ 披露） */
function formatReasons(item: RelatedItem): string {
  const parts = item.reasons.map((reason) => {
    if (reason.dimension === 'shared-link') return formatSharedLink(reason);
    if (reason.dimension === 'shared-tag') return formatSharedTags(reason);
    return formatTokenOverlap(reason);
  });
  if (item.strength === 'weak') parts.push('关联较弱');
  return parts.join(' · ');
}

/** 错误原因中文提取（KbError 信封消息即中文——不暴露技术细节；非信封异常防御回落） */
function errorReason(err: unknown): string {
  return err instanceof KbError ? err.message : '未知原因';
}

export function RelatedPanel({ noteId }: { noteId: string }): JSX.Element {
  /** 请求结果（noteId+tick 标识请求身份——键/重试变化即回落加载态，防陈旧帧闪现） */
  const [result, setResult] = useState<{ noteId: string; tick: number; items: RelatedItem[] | null; error: string | null }>({
    noteId, tick: 0, items: null, error: null
  });
  /** 重试/库变更重取 tick（共用同一重取通道） */
  const [tick, setTick] = useState(0);
  /** 键盘当前项索引（roving tabindex 停靠点 + 高亮——§4.6） */
  const [activeIndex, setActiveIndex] = useState(0);
  const listRef = useRef<HTMLDivElement | null>(null);

  /** 当前请求身份的结果（不匹配 = 加载相位——noteId 切换/重试瞬间无陈旧数据帧） */
  const current = result.noteId === noteId && result.tick === tick ? result : null;
  const items = current?.items ?? null;
  const errorMsg = current?.error ?? null;

  // ---- 数据请求（noteId 切换 / 重试 / 库变更重取共用；竞态 cancelled 守卫）----
  useEffect(() => {
    let cancelled = false;
    kb.noteRelated(noteId)
      .then((list) => {
        if (cancelled) return;
        setResult({ noteId, tick, items: list, error: null });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const reason = errorReason(err);
        setResult({ noteId, tick, items: null, error: reason });
        // 状态栏分类披露（§4.4：中文不暴露技术细节——信封消息即中文）
        store.set({ statusMessage: { kind: 'error', text: `相关笔记计算失败：${reason}` } });
      });
    return () => {
      cancelled = true;
    };
  }, [noteId, tick]);

  // ---- 库变更联动（EARS C88-②：面板打开期间编辑 → 重取增量刷新；组件自足订阅）----
  useEffect(() => kb.onKbChanged(() => setTick((t) => t + 1)), []);

  // 键变/重取时键盘当前项复位（新结果集首项为停靠点）
  useEffect(() => {
    setActiveIndex(0);
  }, [noteId, tick]);

  /** 点击/回车跳转：selectNote 单一入口（LinkPanel rowClick 先例；互斥/焦点模式口径经 run 包裹） */
  const jump = (id: string): void => {
    void run(() => selectNote(id));
  };

  // ---- 键盘全路径（§4.6）：ArrowUp/ArrowDown 移动当前项（高亮 + 焦点随动）；Enter 原生按钮激活 ----
  const handleKeyDown = (e: KeyboardEvent<HTMLElement>): void => {
    if (items === null || items.length === 0) return;
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const delta = e.key === 'ArrowDown' ? 1 : -1;
    const next = Math.min(Math.max(activeIndex + delta, 0), items.length - 1);
    setActiveIndex(next);
    const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>('.related-item');
    if (buttons !== undefined && next < buttons.length) buttons[next].focus();
  };

  return (
    <aside className="related-panel" role="region" aria-label="相关笔记" onKeyDown={handleKeyDown}>
      <div className="related-panel-title">相关笔记</div>
      {/* 加载态（loading ≠ empty——轻文本非 EmptyState；ViewerEditor「正在初始化…」同族口径） */}
      {items === null && errorMsg === null && <div className="related-status">正在计算相关笔记…</div>}
      {/* 错误态：轻文本 + 重试 btn-sm 内联（点击 = 重新请求）；状态栏披露已在 catch 落 */}
      {items === null && errorMsg !== null && (
        <div className="related-status">
          <span>相关笔记计算失败</span>
          <button type="button" className="btn btn-sm" title="重新计算相关笔记" onClick={() => setTick((t) => t + 1)}>
            重试
          </button>
        </div>
      )}
      {/* 空态（EmptyState 统一形态——network glyph 24px 独立档 + 定稿文案 §4.4） */}
      {items !== null && items.length === 0 && (
        <EmptyState
          className="related-empty"
          iconNode={<Icon name="network" size="lg" />}
          title="暂无相关笔记"
          description="有共同链接、共同标签或正文词高度重叠的笔记会出现在这里"
        />
      )}
      {/* 有值态：top-N 两行结构列表项（标题 ellipsis + 理由微行）；当前项高亮浅染（roving tabindex） */}
      {items !== null && items.length > 0 && (
        <div className="related-list" ref={listRef}>
          {items.map((item, index) => (
            <button
              key={item.id}
              type="button"
              className={`related-item${index === activeIndex ? ' related-item-active' : ''}`}
              tabIndex={index === activeIndex ? 0 : -1}
              title={item.title}
              onClick={() => {
                setActiveIndex(index);
                jump(item.id);
              }}
            >
              <span className="related-item-title">{item.title}</span>
              <span className="related-item-reason">{formatReasons(item)}</span>
            </button>
          ))}
        </div>
      )}
    </aside>
  );
}