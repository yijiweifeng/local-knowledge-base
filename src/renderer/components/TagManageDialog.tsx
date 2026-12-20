/**
 * C40 标签管理对话框（50 迭代计划批次 1 T08，设计 1.11.3）：模态（modal-mask + modal 家族）。
 * 标签列表（store.tags 全量 + 计数——useMemo 以 store.notes 内存计算含各标签篇数，零 IPC，D4）；
 * 选中源标签 → 模式切换「重命名…」（新标签名输入框，占位文案定稿「新标签名」）/「合并到…」
 * （目标标签下拉，排除源标签自身）；实时预览「将为 N 篇笔记更新标签。」（N = notes 含 source
 * 篇数内存计算，与 core 扫描口径一致；rename 转合并时预览如实披露影响篇数——OQ5）；
 * 【执行】→ kb.tagRename/tagMerge（running 锁定：禁用关闭与执行，Esc 不关——closeTopLayer
 * tagsManage 层经动作关闭保留锁定语义）→ 终态结果面板「更新完成：成功 N 篇 · 失败 M 篇」
 * + 失败原因逐条 → refreshNotes + refreshTags（watcher 亦触发，双保险实时一致）。
 * 校验（渲染层前置 + core 防御双层）：source/target 空或相同 → 提示不执行。
 */
import { useMemo, useState } from 'react';
import type { TagGovernResult } from '../../shared/types';
import { kb } from '../api/kb';
import { closeTagManageDialog, refreshNotes, refreshTags, store, useApp } from '../state/store';

type GovernMode = 'rename' | 'merge';

export function TagManageDialog(): JSX.Element | null {
  const open = useApp((s) => s.tagManageOpen);
  const running = useApp((s) => s.tagGovernRunning);
  const tags = useApp((s) => s.tags);
  const notes = useApp((s) => s.notes);
  // 组件本地态（关闭即卸载重挂载——天然复位；任务锁走 store.tagGovernRunning）
  const [source, setSource] = useState<string | null>(null);
  const [mode, setMode] = useState<GovernMode | null>(null);
  const [newName, setNewName] = useState('');
  const [mergeTarget, setMergeTarget] = useState('');
  const [result, setResult] = useState<TagGovernResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  /** 各标签篇数（store.notes 内存计算零 IPC——D4 预览计数口径；含 tags 表外陈旧引用防御） */
  const tagCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const note of notes) {
      for (const tag of note.meta.tags) {
        map.set(tag, (map.get(tag) ?? 0) + 1);
      }
    }
    return map;
  }, [notes]);

  if (!open) return null;

  /** 预览 N = notes 含 source 篇数（与 core 扫描口径一致：活跃区全量、含 source 者） */
  const affectedCount = source === null ? 0 : notes.filter((n) => n.meta.tags.includes(source)).length;
  const target = mode === 'rename' ? newName.trim() : mergeTarget;
  // 校验（渲染层前置；core 防御双层）：空或相同 → 提示不执行
  const validationError =
    mode === null
      ? null
      : target.length === 0
        ? mode === 'rename'
          ? '新标签名不能为空'
          : '请选择目标标签'
        : target === source
          ? '新标签名不能与源标签相同'
          : null;
  const canExecute = source !== null && mode !== null && validationError === null && !running && result === null;

  /** 选源标签（切换即复位模式/目标/终态——执行中禁用） */
  const pickSource = (tag: string): void => {
    if (running) return;
    setSource(tag);
    setMode(null);
    setNewName('');
    setMergeTarget('');
    setResult(null);
    setError(null);
  };

  const pickMode = (next: GovernMode): void => {
    if (running) return;
    setMode(next);
    setError(null);
  };

  /** 执行治理：running 锁定 → kb.tagRename/tagMerge → 结果面板 + 双保险刷新 */
  const onExecute = async (): Promise<void> => {
    if (!canExecute || source === null || mode === null) return;
    store.set({ tagGovernRunning: true });
    setResult(null);
    setError(null);
    try {
      const payload = { source, target };
      const res = mode === 'rename' ? await kb.tagRename(payload) : await kb.tagMerge(payload);
      setResult(res);
      // 终态刷新（watcher 亦触发，双保险列表/侧栏/搜索实时一致——handleBulkProgress 终态刷新先例）
      await refreshNotes();
      await refreshTags();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      store.set({ tagGovernRunning: false });
    }
  };

  return (
    <div className="modal-mask" onClick={running ? undefined : closeTagManageDialog}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-title">标签管理</div>

        {/* 标签列表（全量 + 计数；选中源标签高亮） */}
        <div className="form-row">
          <label className="form-label">标签</label>
          {tags.length === 0 ? (
            <div className="form-hint">暂无标签</div>
          ) : (
            <div className="tag-manage-list">
              {tags.map((tag) => (
                <button
                  key={tag}
                  className={`btn btn-sm tag-manage-item${source === tag ? ' btn-primary' : ''}`}
                  disabled={running}
                  onClick={() => pickSource(tag)}
                >
                  {tag}（{tagCounts.get(tag) ?? 0} 篇）
                </button>
              ))}
            </div>
          )}
        </div>

        {source !== null && (
          <>
            {/* 模式切换（文案定稿：重命名… / 合并到…） */}
            <div className="form-row form-inline">
              <button
                className={`btn btn-sm${mode === 'rename' ? ' btn-primary' : ''}`}
                disabled={running}
                onClick={() => pickMode('rename')}
              >
                重命名…
              </button>
              <button
                className={`btn btn-sm${mode === 'merge' ? ' btn-primary' : ''}`}
                disabled={running}
                onClick={() => pickMode('merge')}
              >
                合并到…
              </button>
            </div>

            {mode === 'rename' && (
              <div className="form-row">
                <input
                  className="editor-input"
                  value={newName}
                  disabled={running}
                  onChange={(e) => { setNewName(e.target.value); setError(null); }}
                  placeholder="新标签名"
                />
              </div>
            )}

            {mode === 'merge' && (
              <div className="form-row">
                <select
                  className="editor-input"
                  value={mergeTarget}
                  disabled={running}
                  onChange={(e) => { setMergeTarget(e.target.value); setError(null); }}
                >
                  <option value="">选择目标标签…</option>
                  {/* 目标标签下拉排除源标签自身 */}
                  {tags.filter((t) => t !== source).map((tag) => (
                    <option key={tag} value={tag}>{tag}</option>
                  ))}
                </select>
              </div>
            )}

            {/* 实时预览（文案定稿「将为 N 篇笔记更新标签。」；rename 转合并时 N 如实披露影响篇数——OQ5） */}
            {mode !== null && validationError === null && (
              <div className="form-hint">将为 {affectedCount} 篇笔记更新标签。</div>
            )}
            {validationError !== null && <div className="form-hint form-hint-error">{validationError}</div>}
            {error !== null && <div className="form-hint form-hint-error">{error}</div>}
          </>
        )}

        {/* 终态结果面板（文案定稿「更新完成：成功 N 篇 · 失败 M 篇」+ 失败原因逐条） */}
        {result !== null && (
          <div className="tag-manage-result">
            <div className="form-hint">
              更新完成：成功 {result.successCount} 篇 · 失败 {result.failCount} 篇
            </div>
            {result.issues.length > 0 && (
              <ul className="tag-manage-issues">
                {result.issues.map((issue, index) => (
                  <li key={`${issue.id}-${index}`}>
                    {issue.title !== undefined ? `${issue.title}：` : ''}{issue.message}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="modal-actions">
          <button className="btn" disabled={running} onClick={closeTagManageDialog}>取消</button>
          <button className="btn btn-primary" disabled={!canExecute} onClick={() => void onExecute()}>
            {running ? '执行中…' : '执行'}
          </button>
        </div>
      </div>
    </div>
  );
}