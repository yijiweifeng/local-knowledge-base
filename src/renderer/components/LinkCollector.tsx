/**
 * 链接收藏弹窗：粘贴 URL → 自动抓取标题/摘要/favicon → 可修正 → 保存。
 * 抓取失败自动降级为手动填写（title 必填，url 必填）。
 */
import { useCallback, useEffect, useState } from 'react';
import type { FetchMeta } from '../../shared/types';
import { kb } from '../api/kb';
import { refreshNotes, run, store, useApp } from '../state/store';

export function LinkCollector(): JSX.Element {
  const open = useApp((s) => s.linkCollectorOpen);
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [favicon, setFavicon] = useState('');
  const [fetching, setFetching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fetchedOnce, setFetchedOnce] = useState(false);

  const close = useCallback((): void => {
    store.set({ linkCollectorOpen: false });
  }, []);

  // 打开时重置表单
  useEffect(() => {
    if (open) {
      setUrl('');
      setTitle('');
      setSummary('');
      setTagsText('');
      setFavicon('');
      setFetching(false);
      setSaving(false);
      setFetchedOnce(false);
    }
  }, [open]);

  if (!open) {
    return <></>;
  }

  /** 抓取元信息并填充（用户已填字段不覆盖） */
  const doFetch = useCallback(async (): Promise<void> => {
    const trimmed = url.trim();
    if (trimmed.length === 0) return;
    setFetching(true);
    setFetchedOnce(true);
    try {
      const meta: FetchMeta | null = await kb.fetchLinkMeta(trimmed);
      if (meta) {
        setTitle((prev) => (prev.trim().length > 0 ? prev : meta.title));
        setSummary((prev) => (prev.trim().length > 0 ? prev : meta.summary ?? ''));
        setFavicon((prev) => (prev.trim().length > 0 ? prev : meta.favicon ?? ''));
      } else {
        store.set({ statusMessage: { kind: 'error', text: '网页抓取失败，请手动填写标题等信息' } });
      }
    } finally {
      setFetching(false);
    }
  }, [url]);

  /** 保存链接条目 */
  const doSave = useCallback(async (): Promise<void> => {
    const trimmedUrl = url.trim();
    if (trimmedUrl.length === 0 || title.trim().length === 0) return;
    setSaving(true);
    try {
      const tags = tagsText.split(/[,，\s]+/).map((t) => t.trim()).filter((t) => t.length > 0);
      await kb.saveLink(trimmedUrl, {
        title: title.trim(),
        tags,
        ...(summary.trim().length > 0 ? { summary: summary.trim() } : {}),
        ...(favicon.trim().length > 0 ? { favicon: favicon.trim() } : {})
      });
      await refreshNotes();
      store.set({ linkCollectorOpen: false, statusMessage: { kind: 'info', text: '链接已收藏' } });
    } catch (err) {
      store.set({ statusMessage: { kind: 'error', text: err instanceof Error ? err.message : String(err) } });
    } finally {
      setSaving(false);
    }
  }, [url, title, tagsText, summary, favicon]);

  return (
    <div className="modal-mask" onClick={close}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-title">收藏链接</div>

        <div className="form-row">
          <label className="form-label">URL</label>
          <div className="form-inline">
            <input
              className="editor-input"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://…"
              onKeyDown={(e) => { if (e.key === 'Enter') void run(doFetch); }}
              autoFocus
            />
            <button className="btn" disabled={fetching || url.trim().length === 0} onClick={() => void run(doFetch)}>
              {fetching ? '抓取中…' : '抓取信息'}
            </button>
          </div>
        </div>

        <div className="form-row">
          <label className="form-label">标题 *</label>
          <input className="editor-input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="链接标题" />
        </div>

        <div className="form-row">
          <label className="form-label">摘要</label>
          <textarea className="editor-textarea editor-textarea-short" value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="可选" />
        </div>

        <div className="form-row">
          <label className="form-label">标签</label>
          <input className="editor-input" value={tagsText} onChange={(e) => setTagsText(e.target.value)} placeholder="逗号分隔" />
        </div>

        {fetchedOnce && (
          <div className="form-row">
            <label className="form-label">favicon</label>
            <input className="editor-input" value={favicon} onChange={(e) => setFavicon(e.target.value)} placeholder="可选" />
          </div>
        )}

        <div className="modal-actions">
          <button
            className="btn btn-primary"
            disabled={saving || url.trim().length === 0 || title.trim().length === 0}
            onClick={() => void run(doSave)}
          >
            {saving ? '保存中…' : '保存'}
          </button>
          <button className="btn" disabled={saving} onClick={close}>取消</button>
        </div>
      </div>
    </div>
  );
}