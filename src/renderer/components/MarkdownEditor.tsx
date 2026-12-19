/**
 * Markdown 编辑器：标题/标签/摘要/正文编辑 + 图片粘贴/拖拽入库。
 * - 图片：粘贴或拖入 → kb.saveImage 落盘到 media/ → 光标处插入 ![](相对路径)
 * - 保存：带 mtime 乐观锁提交；CONFLICT 时询问「覆盖 / 放弃」
 * - Ctrl/Cmd+S 保存，Esc 取消
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Note } from '../../shared/types';
import { KbError, kb } from '../api/kb';
import { run, saveSelected, store, useApp } from '../state/store';

/** 从剪贴板/文件列表中提取图片文件 */
function extractImages(items: FileList | File[] | null | undefined): File[] {
  if (!items) return [];
  const result: File[] = [];
  for (let i = 0; i < items.length; i++) {
    const file = items[i];
    if (file.type.startsWith('image/')) result.push(file);
  }
  return result;
}

/** 依据 MIME 推断扩展名 */
function extFromMime(mime: string): string | undefined {
  switch (mime) {
    case 'image/png': return 'png';
    case 'image/jpeg': return 'jpg';
    case 'image/gif': return 'gif';
    case 'image/webp': return 'webp';
    case 'image/bmp': return 'bmp';
    default: return undefined;
  }
}

export function MarkdownEditor({ note }: { note: Note }): JSX.Element {
  const [title, setTitle] = useState(note.meta.title);
  const [tagsText, setTagsText] = useState(note.meta.tags.join(', '));
  const [summary, setSummary] = useState(note.meta.summary ?? '');
  const [body, setBody] = useState(note.body);
  const [saving, setSaving] = useState(false);
  const [imageBusy, setImageBusy] = useState(false);
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  /** 标签输入 → 数组（逗号/中文逗号/空格分隔） */
  const parseTags = useCallback((text: string): string[] => {
    return text
      .split(/[,，\s]+/)
      .map((t) => t.trim())
      .filter((t) => t.length > 0);
  }, []);

  /** 在光标处插入文本并归还焦点 */
  const insertAtCursor = useCallback((insert: string): void => {
    const el = bodyRef.current;
    if (!el) {
      setBody((prev) => prev + insert);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const next = body.slice(0, start) + insert + body.slice(end);
    setBody(next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + insert.length;
      el.setSelectionRange(pos, pos);
    });
  }, [body]);

  /** 保存：CONFLICT 时提供「覆盖保存」（重新读取 mtime 后重试）选项 */
  const doSave = useCallback(async (): Promise<void> => {
    const draft = { title, tags: parseTags(tagsText), body, summary: summary.trim().length > 0 ? summary.trim() : undefined };
    setSaving(true);
    try {
      await saveSelected(draft);
    } catch (err) {
      if (err instanceof KbError && err.code === 'CONFLICT') {
        const overwrite = window.confirm('该笔记已被其他程序（或 MCP 客户端）修改。\n\n确定「覆盖保存」？取消则放弃本次修改并重新加载。');
        if (overwrite) {
          try {
            // 覆盖语义：以磁盘最新 mtime 为基准重新提交本编辑器内容
            const { mtimeMs } = await kb.readNote(note.meta.id);
            store.set({ selectedMtimeMs: mtimeMs });
            await saveSelected(draft);
          } catch (err2) {
            store.set({ statusMessage: { kind: 'error', text: err2 instanceof Error ? err2.message : String(err2) } });
          }
        } else {
          // 放弃：重新加载磁盘内容
          const { note: fresh } = await kb.readNote(note.meta.id);
          store.set({ selected: fresh });
          store.set({ editing: false });
        }
      } else {
        store.set({ statusMessage: { kind: 'error', text: err instanceof Error ? err.message : String(err) } });
      }
    } finally {
      setSaving(false);
    }
  }, [title, tagsText, body, summary, parseTags, note.meta.id]);

  /** 图片入库：逐张落盘并在光标处插入引用 */
  const handleImages = useCallback(async (files: File[]): Promise<void> => {
    if (files.length === 0) return;
    setImageBusy(true);
    try {
      for (const file of files) {
        const rel = await kb.saveImage(note.relativePath, file, extFromMime(file.type));
        insertAtCursor(`\n![](${rel})\n`);
      }
      store.set({ statusMessage: { kind: 'info', text: `已插入 ${files.length} 张图片（保存笔记后生效）` } });
    } catch (err) {
      store.set({ statusMessage: { kind: 'error', text: err instanceof Error ? err.message : String(err) } });
    } finally {
      setImageBusy(false);
    }
  }, [note.relativePath, insertAtCursor]);

  // 全局快捷键接线（C23，T02）：Ctrl/Cmd+S 保存与编辑态 Esc 退出均由 App 的注册表统一派发——
  // editor.save 命中后递增 editorSaveTick，本组件监听 tick 变化调 doSave（CONFLICT 确认流保留在组件内）。
  const editorSaveTick = useApp((s) => s.editorSaveTick);
  const lastSaveTickRef = useRef(editorSaveTick);
  useEffect(() => {
    if (editorSaveTick === lastSaveTickRef.current) return; // 首渲染与 doSave 重建不触发
    lastSaveTickRef.current = editorSaveTick;
    void doSave();
  }, [editorSaveTick, doSave]);

  // 模板新建光标落位（0.10.0 批次 3 C04，设计 1.6.3）：pendingEditorCursor 非 null（且编辑态已置）→
  // textarea focus + setSelectionRange 落位（滚动到视口）→ 一次性消费清字段；
  // 普通「新建」/「编辑」路径字段恒 null，零影响。
  const pendingEditorCursor = useApp((s) => s.pendingEditorCursor);
  useEffect(() => {
    if (pendingEditorCursor === null) return;
    const el = bodyRef.current;
    if (el === null) return; // 挂载未完成：字段保留，下次渲染再消费
    el.focus();
    // 偏移夹取进正文长度（模板清洗后光标标记已移除，理论不越界；防御式兜底）
    const offset = Math.min(Math.max(pendingEditorCursor, 0), el.value.length);
    el.setSelectionRange(offset, offset);
    store.set({ pendingEditorCursor: null });
  }, [pendingEditorCursor]);

  return (
    <div
      className="editor"
      onDragOver={(e) => { e.preventDefault(); }}
      onDrop={(e) => {
        e.preventDefault();
        void run(async () => { await handleImages(extractImages(e.dataTransfer.files)); });
      }}
    >
      <div className="editor-row">
        <label className="editor-label">标题</label>
        <input className="editor-input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="笔记标题" />
      </div>
      <div className="editor-row">
        <label className="editor-label">标签</label>
        <input className="editor-input" value={tagsText} onChange={(e) => setTagsText(e.target.value)} placeholder="逗号分隔，如：工作, 灵感" />
      </div>
      <div className="editor-row">
        <label className="editor-label">摘要</label>
        <input className="editor-input" value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="可选，一句话摘要" />
      </div>
      <div className="editor-row editor-row-body">
        <label className="editor-label">正文（支持粘贴/拖入图片）</label>
        <textarea
          ref={bodyRef}
          className="editor-textarea"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onPaste={(e) => {
            const images = extractImages(e.clipboardData?.files);
            if (images.length > 0) {
              e.preventDefault();
              void run(async () => { await handleImages(images); });
            }
          }}
          placeholder="Markdown 正文…（Ctrl+S 保存）"
          spellCheck={false}
        />
      </div>
      <div className="editor-actions">
        <button className="btn btn-primary" disabled={saving || imageBusy || title.trim().length === 0} onClick={() => void doSave()}>
          {saving ? '保存中…' : '保存（Ctrl+S）'}
        </button>
        <button className="btn" disabled={saving} onClick={() => store.set({ editing: false })}>取消</button>
        {imageBusy && <span className="editor-hint">图片入库中…</span>}
        {title.trim().length === 0 && <span className="editor-hint editor-hint-error">标题不能为空</span>}
      </div>
    </div>
  );
}