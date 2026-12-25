/**
 * 命中预览面板（0.13.0 批次 5-2 C48，设计 1.10.2）：阅读区右侧悬浮（.app-body 内绝对定位——
 * OutlinePanel 同族形态 z-index 45 族；setViewerPanel 互斥组第四成员杜绝与大纲重叠——D6）。
 * 头部「命中预览（{N} 段）」+ 关闭按钮（Icon x——原 U+2715 字符形批 2 iter-1g 退役）；项列表 = 摘录（首命中 <mark> 高亮）+ 命中数徽标；
 * 点击项 → store.locateHitPreview（cumulativeBefore → targetHitIndex 定位该段首命中）；
 * 可滚动（max-height token 族）。键盘 U+2191/U+2193 流转/当前定位项高亮联动 = P1 顺延。
 * Esc 关闭走注册表 closeTopLayer hitsPreview 层（禁自建 window Esc 监听共享约定）。
 */
import type { HitParagraph } from '../lib/hit-preview';
import { closeHitsPreview, locateHitPreview } from '../state/store';
import { Icon } from './Icon';

/** 摘录内首命中区间 <mark> 高亮渲染（excerptMarks 单区间——splitHitParagraphs 产出契约） */
function renderExcerpt(p: HitParagraph): JSX.Element {
  const [start, end] = p.excerptMarks[0] ?? [0, 0];
  if (start === end) return <>{p.excerpt}</>;
  return (
    <>
      {p.excerpt.slice(0, start)}
      <mark>{p.excerpt.slice(start, end)}</mark>
      {p.excerpt.slice(end)}
    </>
  );
}

export function HitPreviewPanel({ paragraphs }: { paragraphs: HitParagraph[] }): JSX.Element {
  return (
    <div className="hit-preview-panel">
      <div className="hit-preview-head">
        <span className="hit-preview-title">命中预览（{paragraphs.length} 段）</span>
        {/* C110 批 2 治理站点：Icon x 16px sm 档（原 U+2715 字符形退役）；title 不变（Esc 文本通道） */}
        <button className="hit-preview-close btn-icon" title="关闭命中预览（Esc）" onClick={closeHitsPreview}>
          <Icon name="x" size="sm" />
        </button>
      </div>
      <div className="hit-preview-list">
        {paragraphs.map((p) => (
          <button
            key={`${p.startLine}-${p.index}`}
            className="hit-preview-item"
            title="定位到该段首个命中"
            onClick={() => locateHitPreview(p)}
          >
            {/* C110 批 2 治理站点：Icon caret-right 16px sm 档（原 U+25B8 字符形退役；aria-hidden 装饰面不变） */}
            <span className="hit-preview-arrow" aria-hidden="true"><Icon name="caret-right" size="sm" /></span>
            <span className="hit-preview-excerpt">{renderExcerpt(p)}</span>
            <span className="hit-preview-count">[{p.hitCount}]</span>
          </button>
        ))}
      </div>
    </div>
  );
}