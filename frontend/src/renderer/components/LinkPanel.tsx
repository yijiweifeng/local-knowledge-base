/**
 * C01 链接悬浮面板（批次 3 T01，设计 1.4.3）：.app-body 内右侧绝对定位悬浮层，
 * 与大纲面板同款形态（--surface + --border + --radius-lg + --shadow-lg，
 * 宽度复用 --layout-outline-width，z-index 45 同族——三面板互斥经 setViewerPanel 防叠）。
 * 内容两节「入链（n）/ 出链（n）」：条目 = 标题 + 类型徽标（badge-* 家族）+ 更新时间
 * + excerpt（title 属性悬浮提示，P1）；点击 selectNote 跳转（单一入口）；
 * 空节显示「暂无入链」/「暂无出链」简体中文提示。不入 Esc 层序（非模态悬浮层先例，UNCLEAR-3）。
 */
import { useMemo } from 'react';
import type { Note } from '../../shared/types';
import { run, selectNote, useApp } from '../state/store';
import type { InLinkRef, ParsedLink } from '../../shared/wiki-links';

/** 类型徽标文案（与 ItemList / HoverPreviewCard 同语义同文案） */
const TYPE_LABEL: Record<Note['meta']['type'], string> = {
  note: '图文',
  link: '链接',
  video: '视频',
  music: '音乐'
};

export function LinkPanel({ inLinks, outLinks }: { inLinks: InLinkRef[]; outLinks: ParsedLink[] }): JSX.Element {
  const notes = useApp((s) => s.notes);
  /** 出链目标标题/徽标/时间反查（解析已保证目标存在于建图时笔记集；watcher 竞态下兜底锚文本） */
  const noteById = useMemo(() => {
    const map = new Map<string, Note>();
    for (const note of notes) map.set(note.meta.id, note);
    return map;
  }, [notes]);

  /** 点击跳转：复用既有 selectNote 单一入口（浮层/焦点模式互斥口径经 run 包裹） */
  const jump = (id: string): void => {
    void run(() => selectNote(id));
  };

  return (
    <aside className="link-panel">
      <div className="link-panel-title">链接</div>
      <div className="link-section">
        <div className="link-section-title">入链（{inLinks.length}）</div>
        {inLinks.length === 0 && <div className="link-empty">暂无入链</div>}
        {inLinks.map((ref, index) => (
          <div
            key={`${ref.sourceId}-${index}`}
            className="link-item"
            title={ref.excerpt}
            onClick={() => jump(ref.sourceId)}
          >
            <span className="link-item-title">{ref.sourceTitle}</span>
            <span className={`badge badge-${ref.sourceType}`}>{TYPE_LABEL[ref.sourceType]}</span>
            <span className="link-item-time">{ref.updatedAt.slice(0, 16).replace('T', ' ')}</span>
          </div>
        ))}
      </div>
      <div className="link-section">
        <div className="link-section-title">出链（{outLinks.length}）</div>
        {outLinks.length === 0 && <div className="link-empty">暂无出链</div>}
        {outLinks.map((link, index) => {
          const target = noteById.get(link.targetId);
          return (
            <div
              key={`${link.targetId}-${link.orderIndex}-${index}`}
              className="link-item"
              title={link.excerpt}
              onClick={() => jump(link.targetId)}
            >
              <span className="link-item-title">{target !== undefined ? target.meta.title : link.anchorText}</span>
              {target !== undefined && (
                <span className={`badge badge-${target.meta.type}`}>{TYPE_LABEL[target.meta.type]}</span>
              )}
              {target !== undefined && (
                <span className="link-item-time">{target.meta.updatedAt.slice(0, 16).replace('T', ' ')}</span>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}