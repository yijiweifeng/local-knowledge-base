/**
 * 右栏阅读/编辑区：
 * - 阅读模式：react-markdown 渲染正文（GFM），图片走 kbmedia:// 协议，视频扩展名转 <video>
 * - link 类型：突出显示 URL 与摘要，支持一键用系统浏览器打开
 * - 编辑模式：切换到 MarkdownEditor
 * - 大纲与折叠（0.9.0 批次 2 C03）：rehypeHeadingAnchors 渲染期注入标题锚点属性；
 *   折叠 = 整文档渲染 + DOM 级隐藏（useLayoutEffect 确定性重放，设计 1.3-D1 方案 A）；
 *   大纲面板为 .app-body 内右侧绝对定位悬浮层（不挤压 840px 阅读列）
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import { deleteSelected, run, startEditing, store, toggleFocusMode, togglePin, useApp } from '../state/store';
import { isAudioRelPath, isVideoRelPath, kb, toMediaUrl } from '../api/kb';
import { rehypeCodeTables } from '../lib/rehype-code-tables';
import { rehypeHeadingAnchors } from '../lib/rehype-heading-anchors';
import { computeCollapseSpans, escapeSelectorAttrValue, extractHeadings, type HeadingInfo } from '../lib/headings';
import { MarkdownEditor } from './MarkdownEditor';
import { OutlinePanel } from './OutlinePanel';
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

  // ---- 大纲与折叠（0.9.0 批次 2 C03）----
  const outlineOpen = useApp((s) => s.outlineOpen);
  const outlineCollapsed = useApp((s) => s.outlineCollapsed);
  /** 焦点模式（0.9.0 批次 2 C20）：阅读区焦点按钮状态；编辑态下 header 整体被编辑器替换，按钮天然不可见 */
  const focusMode = useApp((s) => s.focusMode);
  /** 阅读区正文容器（折叠 DOM 级隐藏的行走锚点；编辑态/空态不渲染，ref 为 null） */
  const bodyRef = useRef<HTMLElement | null>(null);
  const body = selected?.body ?? '';
  /** 标题提取（watcher 正文变化 → selected 更新 → useMemo 重算，大纲实时跟随） */
  const headings = useMemo<HeadingInfo[]>(() => (selected === null ? [] : extractHeadings(selected.body)), [selected]);

  // 折叠重放（设计 1.4.4）：每次渲染后确定性重建——第一遍重置全部子元素 display 与
  // 折叠标识属性（防 React 复用节点残留），第二遍按 computeCollapseSpans 区间兄弟序隐藏。
  // 依赖含 editing：编辑态切换会重挂载 article，ref 变化不触发 effect，须显式重放。
  useLayoutEffect(() => {
    const root = bodyRef.current;
    if (root === null) return;
    for (const child of Array.from(root.children)) {
      const el = child as HTMLElement;
      el.style.display = '';
      el.removeAttribute('data-kb-collapsed');
    }
    if (outlineCollapsed.length === 0) return;
    for (const span of computeCollapseSpans(headings, outlineCollapsed)) {
      const startEl = root.querySelector(`:scope > [data-kb-key="${escapeSelectorAttrValue(span.startKey)}"]`);
      if (startEl === null) continue; // 提取器保守漏检/标题非直接子元素：no-op（UNCLEAR-1）
      (startEl as HTMLElement).setAttribute('data-kb-collapsed', '');
      let node: Element | null = startEl.nextElementSibling;
      while (node !== null) {
        // 非标题元素（段落/列表/原始 HTML 块）一并隐藏——属被折叠内容
        if (span.stopKey !== null && node.matches(`[data-kb-key="${escapeSelectorAttrValue(span.stopKey)}"]`)) break;
        (node as HTMLElement).style.display = 'none';
        if (span.stopKey === null) break; // 至文档尾
        node = node.nextElementSibling;
      }
    }
  }, [body, outlineCollapsed, headings, editing]);

  // 陈旧折叠 key 修剪（设计 1.4.4）：watcher 正文变化后 headings 重算——
  // 不在现大纲中的 key 从折叠集过滤（「不保留过期折叠锚点」口径；收敛后不再触发 set）
  useEffect(() => {
    if (outlineCollapsed.length === 0) return;
    const valid = new Set(headings.map((h) => h.key));
    const pruned = outlineCollapsed.filter((k) => valid.has(k));
    if (pruned.length !== outlineCollapsed.length) store.set({ outlineCollapsed: pruned });
  }, [headings, outlineCollapsed]);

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

  const { meta } = selected;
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
    <>
      <main className="viewer">
        <header className="viewer-header">
          <h2 className="viewer-title">{meta.title}</h2>
          <div className="viewer-actions">
            {/* 大纲（0.9.0 C03）：☰ 字符图标零资源；无标题笔记不显示入口（OQ1 裁定）；激活态主色系 */}
            {headings.length > 0 && (
              <button
                className={`btn${outlineOpen ? ' btn-outline-active' : ''}`}
                title={outlineOpen ? '隐藏大纲面板' : '显示大纲面板'}
                onClick={() => store.set({ outlineOpen: !outlineOpen })}
              >
                ☰ 大纲
              </button>
            )}
            {/* 焦点（0.9.0 C20）：⛶ 字符图标零资源；激活态主色系；批量任务运行中点击 no-op 静默（动作内守卫） */}
            <button
              className={`btn${focusMode ? ' btn-focus-active' : ''}`}
              title={focusMode ? '退出焦点模式（Esc）' : '进入焦点模式（Ctrl/Cmd+E）'}
              onClick={() => toggleFocusMode()}
            >
              ⛶ {focusMode ? '退出焦点' : '焦点'}
            </button>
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

        <article className="viewer-body markdown-body" ref={bodyRef}>
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            // 渲染正文中内嵌的原始 HTML（如 CSDN 文章转换保留的 <font>/<table> 标签）；
            // 再将 CSDN 的「单单元格伪代码巨表」归一化为代码块，规避其光栅化空白问题；
            // 最后为 h1–h6 注入 data-kb-key 等锚点属性（0.9.0 C03，大纲跳转与折叠的 DOM 依据）
            rehypePlugins={[rehypeRaw, rehypeCodeTables, rehypeHeadingAnchors]}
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
      {/* 大纲悬浮面板：.app-body 内右侧绝对定位（ViewerEditor 是 .app-body 直接子元素）；无标题不渲染（双保险） */}
      {outlineOpen && headings.length > 0 && <OutlinePanel headings={headings} />}
    </>
  );
}