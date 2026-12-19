/**
 * 右栏阅读/编辑区：
 * - 阅读模式：react-markdown 渲染正文（GFM），图片走 kbmedia:// 协议，视频扩展名转 <video>
 * - link 类型：突出显示 URL 与摘要，支持一键用系统浏览器打开
 * - 编辑模式：切换到 MarkdownEditor
 */
import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import { deleteSelected, run, startEditing, store, togglePin, useApp } from '../state/store';
import { isAudioRelPath, isVideoRelPath, kb, toMediaUrl } from '../api/kb';
import { rehypeCodeTables } from '../lib/rehype-code-tables';
import { MarkdownEditor } from './MarkdownEditor';
import type { SyncAssociation } from '../../shared/types';

/** 带兜底的图片：加载失败先带缓存破坏参数重试一次，仍失败显示可见占位（不再无声留白） */
function MediaImage({ src, alt, loading }: { src: string; alt: string; loading?: 'lazy' | 'eager' }): JSX.Element {
  const [retried, setRetried] = useState(false);
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span className="img-fallback" title={src}>
        图片加载失败：{alt || src}
      </span>
    );
  }
  const url = retried ? `${src}${src.includes('?') ? '&' : '?'}retry=1` : src;
  return (
    <img
      src={url}
      alt={alt}
      loading={loading}
      onError={() => {
        if (!retried) setRetried(true);
        else setFailed(true);
      }}
    />
  );
}

/** 判断相对路径是否指向媒体文件（media/ 前缀或绝对 file:// 之外的站内路径） */
function isMediaSrc(src: string): boolean {
  return src.startsWith('media/') || src.startsWith('./media/');
}

export function ViewerEditor(): JSX.Element {
  const selected = useApp((s) => s.selected);
  const editing = useApp((s) => s.editing);
  const ready = useApp((s) => s.ready);
  const pinnedIds = useApp((s) => s.pinnedIds);

  // 思源关联信息（来源路径与徽标，P1-13/P0-14/P0-19）：选中笔记变化时拉取；
  // 未同步或拉取失败时为空（不显示来源行），同步完成后列表刷新会带新对象重拉
  const [association, setAssociation] = useState<SyncAssociation | null>(null);
  useEffect(() => {
    if (!selected) {
      setAssociation(null);
      return;
    }
    let cancelled = false;
    kb.siyuanGetAssociations([selected.meta.id])
      .then((map) => {
        if (!cancelled) setAssociation(map[selected.meta.id] ?? null);
      })
      .catch(() => {
        if (!cancelled) setAssociation(null);
      });
    return () => {
      cancelled = true;
    };
  }, [selected]);

  if (!ready) {
    return (
      <main className="viewer">
        <div className="viewer-empty">正在初始化…</div>
      </main>
    );
  }
  if (!selected) {
    return (
      <main className="viewer">
        <div className="viewer-empty">从左侧选择一条笔记，或点击「新建笔记」</div>
      </main>
    );
  }

  const { meta, body } = selected;
  const isLink = meta.type === 'link';
  /** 当前笔记是否已置顶（0.8.0 C25：阅读区置顶按钮状态） */
  const pinned = pinnedIds.includes(meta.id);

  /** 一键复制当前笔记的 Markdown 正文（阅读态下按钮可见；复制的是内存中当前 body） */
  const copyBody = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(body);
      store.set({ statusMessage: { kind: 'info', text: '已复制正文' } });
    } catch {
      store.set({ statusMessage: { kind: 'error', text: '复制失败：浏览器剪贴板不可用' } });
    }
  };

  if (editing) {
    return (
      <main className="viewer">
        <MarkdownEditor note={selected} />
      </main>
    );
  }

  return (
    <main className="viewer">
      <header className="viewer-header">
        <h2 className="viewer-title">{meta.title}</h2>
        <div className="viewer-actions">
          <button className="btn" onClick={() => void copyBody()}>复制正文</button>
          <button className="btn" onClick={() => startEditing()}>编辑</button>
          <button className="btn btn-danger" onClick={() => void run(() => deleteSelected())}>删除</button>
          {/* 置顶（0.8.0 C25）：★ 字符图标零资源；已置顶加主色态 */}
          <button
            className={`btn${pinned ? ' btn-pin-active' : ''}`}
            title={pinned ? '取消置顶' : '将当前笔记置顶'}
            onClick={() => void run(() => togglePin(meta.id))}
          >
            ★ {pinned ? '已置顶' : '置顶'}
          </button>
        </div>
      </header>

      <div className="viewer-meta">
        <span className={`badge badge-${meta.type}`}>{meta.type}</span>
        {meta.tags.map((tag) => (
          <span key={tag} className="tag-chip">{tag}</span>
        ))}
        {/* 已同步笔记：来源路径（P1-13）与状态徽标（P0-14 含不完整内容 / P0-19 媒体不完整） */}
        {association && (
          <>
            <span className="badge badge-sync">已同步</span>
            <span className="viewer-sync-path" title={association.hPath}>来源：{association.hPath}</span>
            {association.lossy && <span className="badge badge-warn">含不完整内容</span>}
            {association.mediaIncomplete && <span className="badge badge-warn">媒体不完整</span>}
          </>
        )}
        <span className="viewer-time">更新于 {meta.updatedAt.slice(0, 19).replace('T', ' ')}（UTC）</span>
      </div>

      {isLink && meta.url && (
        <div className="viewer-link">
          <a href={meta.url} target="_blank" rel="noreferrer">{meta.url}</a>
        </div>
      )}
      {isLink && meta.favicon && (
        <img className="viewer-favicon" src={meta.favicon} alt="" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
      )}

      <article className="viewer-body markdown-body">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          // 渲染正文中内嵌的原始 HTML（如 CSDN 文章转换保留的 <font>/<table> 标签）；
          // 再将 CSDN 的「单单元格伪代码巨表」归一化为代码块，规避其光栅化空白问题
          rehypePlugins={[rehypeRaw, rehypeCodeTables]}
          components={{
            // 站内媒体：media/ 相对路径 → kbmedia:// 协议；视频/音频扩展名 → <video>/<audio>
            img: ({ src, alt }) => {
              const raw = typeof src === 'string' ? src : '';
              if (!isMediaSrc(raw)) {
                return <MediaImage src={raw} alt={alt ?? ''} />;
              }
              if (isVideoRelPath(raw)) {
                return <video src={toMediaUrl(raw)} controls preload="metadata" />;
              }
              if (isAudioRelPath(raw)) {
                return <audio src={toMediaUrl(raw)} controls preload="metadata" />;
              }
              return <MediaImage src={toMediaUrl(raw)} alt={alt ?? ''} loading="lazy" />;
            },
            // 站内视频/音频文件链接同样内联播放
            a: ({ href, children }) => {
              if (href && isMediaSrc(href) && isVideoRelPath(href)) {
                return <video src={toMediaUrl(href)} controls preload="metadata" />;
              }
              if (href && isMediaSrc(href) && isAudioRelPath(href)) {
                return <audio src={toMediaUrl(href)} controls preload="metadata" />;
              }
              return <a href={href} target="_blank" rel="noreferrer">{children}</a>;
            }
          }}
        >
          {body}
        </ReactMarkdown>
      </article>
    </main>
  );
}