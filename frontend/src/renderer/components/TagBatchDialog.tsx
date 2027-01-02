/**
 * 批量打标对话框（设计 1.5，P0-03 + P1-03）：添加/移除两种模式经同一对话框。
 * - 标签来源：现有标签列表（store.tags，可多选）+ 新建输入（trim、去重）；
 * - P1-03 执行前预览：按选中笔记的现有标签计算「将为 N 篇笔记添加/移除标签…，
 *   其中 M 篇零变化将被跳过」——逐篇判定口径（UNCLEAR 7），与执行结果计数一致；
 * - 不二次确认（裁定 5）；【开始】成功发起后关闭对话框，进度与结果在操作栏呈现。
 */
import { useMemo, useState } from 'react';
import type { Note } from '../../shared/types';
import {
  bulkTagSelected,
  closeTagDialog,
  computeVisibleIds,
  run,
  useApp
} from '../state/store';
import { Icon } from './Icon';
import { DialogShell } from './DialogShell';

export function TagBatchDialog(): JSX.Element {
  const tagDialogMode = useApp((s) => s.tagDialogMode);
  const mode = tagDialogMode ?? 'add';
  const tags = useApp((s) => s.tags);
  const notes = useApp((s) => s.notes);
  const viewTrash = useApp((s) => s.viewTrash);
  const viewTodos = useApp((s) => s.viewTodos);
  const trashNotes = useApp((s) => s.trashNotes);
  const filterType = useApp((s) => s.filterType);
  const filterTag = useApp((s) => s.filterTag);
  const searchHits = useApp((s) => s.searchHits);
  const bulkSelectedIds = useApp((s) => s.bulkSelectedIds);

  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [newTagText, setNewTagText] = useState('');

  /** 选中 ∩ 当前视图可见的笔记对象（与执行载荷同口径；批次 5-1 T10 待办视图 → [] 防御同步） */
  const selectedNotes = useMemo((): Note[] => {
    const visibleIds = computeVisibleIds({ viewTrash, viewTodos, notes, trashNotes, filterType, filterTag, searchHits });
    const visible = new Set(visibleIds);
    const ids = bulkSelectedIds.filter((id) => visible.has(id));
    const byId = new Map(notes.map((n) => [n.meta.id, n]));
    return ids.map((id) => byId.get(id)).filter((n): n is Note => n !== undefined);
  }, [viewTrash, viewTodos, notes, trashNotes, filterType, filterTag, searchHits, bulkSelectedIds]);

  /** P1-03 预览（逐篇判定，与执行结果计数同口径）：N = 有变化篇数，M = 零变化篇数 */
  const preview = useMemo(() => {
    let willChange = 0;
    let zeroChange = 0;
    for (const note of selectedNotes) {
      const existing = note.meta.tags;
      const changed =
        mode === 'add'
          ? selectedTags.some((t) => !existing.includes(t))
          : existing.some((t) => selectedTags.includes(t));
      if (changed) willChange += 1;
      else zeroChange += 1;
    }
    return { willChange, zeroChange };
  }, [selectedNotes, selectedTags, mode]);

  /** 新建标签：trim 后非空且未选才加入（清洗口径与 FrontmatterCodec.sanitizeTags 一致） */
  const addNewTag = (): void => {
    const tag = newTagText.trim();
    if (tag.length === 0) return;
    if (!selectedTags.includes(tag)) setSelectedTags([...selectedTags, tag]);
    setNewTagText('');
  };

  const toggleExistingTag = (tag: string): void => {
    setSelectedTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  };

  const doStart = async (): Promise<void> => {
    const ok = await bulkTagSelected(selectedTags, mode);
    if (ok) closeTagDialog(); // 发起失败（状态栏已提示）时保持对话框，便于修正标签
  };

  const title = mode === 'add' ? '添加标签' : '移除标签';
  const labels = selectedTags.length > 0 ? selectedTags.join('、') : '（未选择标签）';
  const previewText =
    mode === 'add'
      ? `将为 ${preview.willChange} 篇笔记添加标签「${labels}」，其中 ${preview.zeroChange} 篇零变化将被跳过`
      : `将从 ${preview.willChange} 篇笔记移除标签「${labels}」，其中 ${preview.zeroChange} 篇不含所选标签将被跳过`;

  return (
    <DialogShell id="tag-batch-dialog" title={`${title} · 已选 ${selectedNotes.length} 篇`} onMaskClick={closeTagDialog}>
        <div className="modal-title">
          {title} · 已选 {selectedNotes.length} 篇
        </div>

        <div className="form-row">
          <label className="form-label">现有标签（可多选）</label>
          {tags.length === 0 && <div className="bulk-progress-text">暂无现有标签，可在下方新建</div>}
          <div className="tag-picker-list">
            {tags.map((tag) => (
              <label key={tag} className="checkbox-label">
                <input
                  type="checkbox"
                  checked={selectedTags.includes(tag)}
                  onChange={() => toggleExistingTag(tag)}
                />
                {tag}
              </label>
            ))}
          </div>
        </div>

        <div className="form-row">
          <label className="form-label">新建标签</label>
          <div className="form-inline">
            <input
              className="editor-input"
              value={newTagText}
              onChange={(e) => setNewTagText(e.target.value)}
              placeholder="输入新标签名"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addNewTag();
                }
              }}
            />
            <button className="btn" disabled={newTagText.trim().length === 0} onClick={addNewTag}>
              添加
            </button>
          </div>
        </div>

        {selectedTags.length > 0 && (
          <div className="form-row">
            <label className="form-label">已选标签</label>
            <div className="bulk-selected-tags">
              {selectedTags.map((tag) => (
                // U02 站点③（expert-team-23 iter-1 字形纪律）：U+00D7 文本退役 → Icon x sm 档（button 容器
                // 原生语义保留零结构触碰；aria-label 模板字面量「移除标签」逐字零触；行盒基线候选
                // vertical-align:middle 登记 = rig 对照面默认零施工——design-advisory-4）
                <span key={tag} className="tag-chip">
                  {tag}
                  <button
                    className="bulk-chip-remove"
                    aria-label={`移除标签 ${tag}`}
                    onClick={() => setSelectedTags(selectedTags.filter((t) => t !== tag))}
                  >
                    <Icon name="x" size="sm" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="form-row bulk-preview">
          {previewText}
          {selectedTags.length === 0 && <span className="bulk-preview-hint">（请先选择或新建标签）</span>}
        </div>

        <div className="modal-actions">
          <button
            className="btn btn-primary"
            disabled={selectedTags.length === 0 || selectedNotes.length === 0}
            onClick={() => void run(doStart)}
          >
            开始
          </button>
          <button className="btn" onClick={closeTagDialog}>
            取消
          </button>
        </div>
    </DialogShell>
  );
}