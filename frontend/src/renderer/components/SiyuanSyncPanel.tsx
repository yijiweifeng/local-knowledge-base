/**
 * 思源同步面板（设计 1.17 ①–⑤）：非模态右侧抽屉，可随时关闭（关闭不打断进行中的运行，
 * 顶栏状态入口继续显示进度）。职责：
 * - 动作与拉取范围：笔记本勾选（已关闭/已加密置灰标注；未勾选不可开始拉取，P0-15；记住上次勾选）
 * - 预览与确认：篇数汇总、删除单列、内部块引用逐篇明细（S11「继续覆盖」）、冲突取舍（P0-11）、
 *   去向选择与「新建专用笔记本」（P0-07，仅用户点击时创建）、不完整内容「仍然覆盖」（S8）
 * - 进行中：进度条、速度、剩余时间、取消（P0-21）
 * - 结果：汇总与可点击定位的问题项；自动推送常驻提示（S10/S11）
 * 文案全部简体中文；按钮/输入复用全局 btn / form-row / editor-input / progress-* 样式。
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { SiyuanConfirmDecision, SiyuanConfirmPayload } from '../../shared/ipc';
import type { SiyuanNotebook, SiyuanSyncDirection, SyncRunSnapshot, SyncRunState } from '../../shared/types';
import { kb } from '../api/kb';
import { closeSyncPanel, refreshSyncOverview, run, selectNote, store, useApp } from '../state/store';

/** 上次勾选的笔记本（记住勾选，面板重开即恢复） */
const SELECTION_STORAGE_KEY = 'kb.siyuan.selectedNotebooks';

const STATE_TEXT: Record<SyncRunState, string> = {
  prechecking: '预检中',
  'waiting-confirm': '等待确认',
  running: '进行中',
  completed: '已完成',
  cancelled: '已取消',
  failed: '失败',
  interrupted: '已中断'
};

function isTerminal(state: SyncRunState): boolean {
  return state === 'completed' || state === 'cancelled' || state === 'failed' || state === 'interrupted';
}

/** ISO 时间 → 「MM-DD HH:mm」（与列表页一致的轻量格式） */
function fmtTime(iso: string): string {
  return iso.slice(5, 16).replace('T', ' ');
}

function fmtBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

function loadSelection(): string[] {
  try {
    const raw = window.localStorage.getItem(SELECTION_STORAGE_KEY);
    if (raw === null) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function saveSelection(ids: string[]): void {
  try {
    window.localStorage.setItem(SELECTION_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // 存储不可用时仅本次会话记忆
  }
}

export function SiyuanSyncPanel(): JSX.Element {
  const direction = useApp((s) => s.syncDirection);
  const overview = useApp((s) => s.syncOverview);
  const progress = useApp((s) => s.syncProgress);
  const autoStart = useApp((s) => s.syncAutoStart);

  const [notebooks, setNotebooks] = useState<SiyuanNotebook[]>([]);
  const [notebooksError, setNotebooksError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>(loadSelection);
  const [snap, setSnap] = useState<SyncRunSnapshot | null>(null);
  const [starting, setStarting] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [activeRunId, setActiveRunId] = useState<string | null>(null);
  const [targetNotebookId, setTargetNotebookId] = useState('');
  const [newNbName, setNewNbName] = useState('');
  const [conflictChoice, setConflictChoice] = useState<'local' | 'siyuan' | null>(null);
  const [overwriteLossy, setOverwriteLossy] = useState(false);
  const [showInboundDocs, setShowInboundDocs] = useState(false);
  const startingRef = useRef(false);
  startingRef.current = starting;

  // 笔记本列表：面板打开时拉取（已关闭/已加密置灰标注）；勾选与现存笔记本求交集
  const loadNotebooks = useCallback(async (): Promise<void> => {
    try {
      const list = await kb.siyuanListNotebooks();
      setNotebooks(list);
      setNotebooksError(null);
      setSelectedIds((prev) => {
        const usable = new Set(list.filter((n) => !n.closed && !n.encrypted).map((n) => n.id));
        const next = prev.filter((id) => usable.has(id));
        saveSelection(next);
        return next;
      });
    } catch (err) {
      setNotebooksError(err instanceof Error ? err.message : String(err));
    }
  }, []);

  // 笔记本列表：面板打开时拉取（已关闭/已加密置灰标注）；勾选与现存笔记本求交集。
  // 思源地址变更（如面板开着时在设置里改了地址）也要重新拉取：
  // 否则勾选范围里是旧实例的笔记本 ID，开始同步后会因 ID 对不上而静默空跑。
  const siyuanBaseUrl = useApp((s) => s.config?.siyuan.baseUrl ?? '');
  useEffect(() => {
    void loadNotebooks();
  }, [loadNotebooks, siyuanBaseUrl]);

  // 运行中捕获 runId（取消按钮用：start 未 resolve 前快照里还没有 runId）
  useEffect(
    () =>
      kb.onSyncProgress((p) => {
        if (startingRef.current) setActiveRunId(p.runId);
      }),
    []
  );

  // 恢复未终态的运行：面板关闭再打开（组件重挂、本地快照丢失）时，从总览取回
  // 进行中的运行（如 waiting-confirm——单任务占用期间必须有可见的确认/取消入口）；
  // 方向单选同步为运行方向，避免预览与所选方向错位
  useEffect(() => {
    if (snap !== null) return;
    const run = overview?.run;
    if (run !== null && run !== undefined && !isTerminal(run.state)) {
      setSnap(run);
      store.set({ syncDirection: run.direction });
    }
  }, [overview, snap]);

  /** 发起同步（顶栏「推送到思源」一次点击直达：autoStart 标记消费后立即清除） */
  const doStart = useCallback(async (dir: SiyuanSyncDirection): Promise<void> => {
    setStarting(true);
    try {
      const next = await kb.siyuanStart({
        direction: dir,
        mode: 'manual',
        notebookIds: dir === 'pull' ? selectedIds : undefined
      });
      setSnap(next);
      setConflictChoice(null);
      setOverwriteLossy(false);
      setShowInboundDocs(false);
      await refreshSyncOverview();
    } catch (err) {
      store.set({ statusMessage: { kind: 'error', text: err instanceof Error ? err.message : String(err) } });
    } finally {
      setStarting(false);
      setActiveRunId(null);
    }
  }, [selectedIds]);

  useEffect(() => {
    if (autoStart === 'push') {
      store.set({ syncAutoStart: null });
      void doStart('push');
    }
  }, [autoStart, doStart]);

  /** 确认 waiting-confirm 的运行：decision 按 1.7 按钮语义；inbound-refs 命中时一律带「继续覆盖」标记（S11） */
  const doConfirm = useCallback(
    async (decision: SiyuanConfirmDecision): Promise<void> => {
      if (snap === null) return;
      setBusy(true);
      setConfirming(true);
      try {
        const reasons = snap.confirmReasons;
        const payload: SiyuanConfirmPayload = { runId: snap.runId, decision };
        if (reasons.includes('inbound-refs')) payload.overwriteWithRefs = true;
        if (conflictChoice !== null) payload.conflictChoice = conflictChoice;
        if (overwriteLossy) payload.overwriteLossy = true;
        if (reasons.includes('target-unconfirmed') && targetNotebookId !== '') {
          payload.targetNotebookId = targetNotebookId;
        }
        const next = await kb.siyuanConfirm(payload);
        setSnap(next);
        await refreshSyncOverview();
      } catch (err) {
        // 校验失败（缺去向/缺冲突取舍/缺「继续覆盖」）：运行保持 waiting-confirm，原因进状态栏
        store.set({ statusMessage: { kind: 'error', text: err instanceof Error ? err.message : String(err) } });
      } finally {
        setBusy(false);
        setConfirming(false);
      }
    },
    [snap, conflictChoice, overwriteLossy, targetNotebookId]
  );

  /** 取消运行（幂等；waiting-confirm 与 running 都适用） */
  const doCancel = useCallback(async (): Promise<void> => {
    const runId = snap?.runId ?? activeRunId;
    if (runId === null || runId === undefined) return;
    try {
      await kb.siyuanCancel(runId);
      await refreshSyncOverview();
      const latest = store.getSnapshot().syncOverview?.run;
      if (latest !== null && latest !== undefined) setSnap(latest);
    } catch (err) {
      store.set({ statusMessage: { kind: 'error', text: err instanceof Error ? err.message : String(err) } });
    }
  }, [snap, activeRunId]);

  /** 新建专用笔记本（P0-07 唯一入口：仅用户点击时调用；成功后选中，不自动开始同步） */
  const doCreateNotebook = useCallback(async (): Promise<void> => {
    const name = newNbName.trim();
    if (name === '') {
      store.set({ statusMessage: { kind: 'error', text: '请输入新笔记本名称' } });
      return;
    }
    setBusy(true);
    try {
      const nb = await kb.siyuanCreateNotebook(name);
      setNotebooks((prev) => [...prev.filter((n) => n.id !== nb.id), nb]);
      setTargetNotebookId(nb.id);
      setNewNbName('');
    } catch (err) {
      store.set({ statusMessage: { kind: 'error', text: err instanceof Error ? err.message : String(err) } });
    } finally {
      setBusy(false);
    }
  }, [newNbName]);

  /** 问题项/引用文档点击定位：选中对应笔记（面板保持打开） */
  const locateNote = (noteId: string | undefined): void => {
    if (noteId === undefined || noteId === '') return;
    void run(async () => {
      await selectNote(noteId);
    });
  };

  const toggleNotebook = (id: string): void => {
    setSelectedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      saveSelection(next);
      return next;
    });
  };

  const switchDirection = (dir: SiyuanSyncDirection): void => {
    store.set({ syncDirection: dir });
  };

  // ---- 展示推导 ----
  const usableNotebooks = notebooks.filter((n) => !n.closed && !n.encrypted);
  // 进行中 = 发起中 / 确认执行中 / 快照为非终态的运行中（确认执行期间 snap 仍是 waiting-confirm，需单独标记）
  const runActive = starting || confirming || (snap !== null && !isTerminal(snap.state) && snap.state !== 'waiting-confirm');
  const reasons = snap?.confirmReasons ?? [];
  const hasDelete = reasons.includes('has-delete');
  const batchDelete = reasons.includes('batch-delete');
  const hasRefs = reasons.includes('inbound-refs');
  const hasConflict = reasons.includes('conflict') || (snap?.counts.conflicts ?? 0) > 0;
  const lossySkipped = snap?.issues?.some((i) => i.message.includes('含不完整内容')) === true;
  const canPull = selectedIds.length > 0;
  const counts = snap?.counts;
  const lastRuns = overview?.lastRuns ?? [];

  return (
    <aside className="sync-panel" aria-label="思源同步面板">
      <div className="sync-panel-head">
        <span className="sync-panel-title">思源同步</span>
        <button className="btn btn-sm" onClick={closeSyncPanel}>
          关闭
        </button>
      </div>

      <div className="sync-panel-body">
        {/* 自动推送常驻提示（S10/S11）：待手动推送事项持续可见 */}
        {overview?.autoPushHint !== null && overview?.autoPushHint !== undefined && (
          <div className="sync-alert sync-alert-warn">{overview.autoPushHint}</div>
        )}

        {/* ① 动作与方向 */}
        <div className="form-row">
          <div className="radio-group">
            <label>
              <input
                type="radio"
                name="sync-direction"
                checked={direction === 'push'}
                onChange={() => switchDirection('push')}
              />
              推送到思源
            </label>
            <label>
              <input
                type="radio"
                name="sync-direction"
                checked={direction === 'pull'}
                onChange={() => switchDirection('pull')}
              />
              从思源拉取
            </label>
          </div>
        </div>

        {/* 拉取范围：笔记本勾选（已关闭/已加密置灰标注；未勾选不可开始，P0-15） */}
        {direction === 'pull' && (
          <div className="form-row">
            <label className="form-label">拉取范围（勾选笔记本）</label>
            {notebooksError !== null && (
              <div className="form-hint form-hint-error">
                {notebooksError}{' '}
                <button className="btn btn-sm" onClick={() => void loadNotebooks()}>
                  重试
                </button>
              </div>
            )}
            <ul className="sync-scope-list">
              {notebooks.map((nb) => {
                const disabled = nb.closed || nb.encrypted;
                return (
                  <li key={nb.id}>
                    <label className={`checkbox-label${disabled ? ' checkbox-disabled' : ''}`}>
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(nb.id)}
                        disabled={disabled}
                        onChange={() => toggleNotebook(nb.id)}
                      />
                      {nb.name}
                      {nb.closed && <span className="badge badge-warn">已关闭</span>}
                      {nb.encrypted && <span className="badge badge-warn">已加密</span>}
                    </label>
                  </li>
                );
              })}
              {notebooks.length === 0 && notebooksError === null && <li className="form-hint">正在加载笔记本…</li>}
            </ul>
            <div className="form-hint">已关闭与已加密的笔记本不参与拉取。</div>
          </div>
        )}

        {/* ④ 进行中：进度条、速度、剩余时间、取消 */}
        {runActive && (
          <div className="form-row">
            <div className="progress-track">
              <div
                className={`progress-fill${progress?.percent === null || progress?.percent === undefined ? ' indeterminate' : ''}`}
                style={
                  progress?.percent === null || progress?.percent === undefined
                    ? undefined
                    : { width: `${progress.percent}%` }
                }
              />
            </div>
            <div className="progress-row">
              <span className="progress-text">
                {progress !== null
                  ? `${progress.current}/${progress.total}${progress.speed !== undefined ? ` · ${progress.speed}` : ''}${progress.eta !== undefined ? ` · 剩余 ${progress.eta}` : ''}`
                  : '正在连接思源…'}
              </span>
              <button className="btn btn-sm" onClick={() => void doCancel()}>
                取消
              </button>
            </div>
            {progress?.message !== undefined && <div className="progress-text">{progress.message}</div>}
            {progress?.currentItem !== undefined && <div className="progress-text">当前：{progress.currentItem}</div>}
          </div>
        )}

        {/* ② 预览与确认（waiting-confirm；确认执行中改为显示进度，隐藏预览） */}
        {snap !== null && snap.state === 'waiting-confirm' && counts !== undefined && !confirming && (
          <div className="form-row">
            <label className="form-label">
              预览（{snap.direction === 'push' ? '推送到思源' : '从思源拉取'}）
            </label>
            <div className="form-inline">
              <span>新增 {counts.added}</span>
              <span>更新 {counts.updated}</span>
              <span>删除 {counts.deleted}</span>
              <span>冲突 {counts.conflicts}</span>
              <span>跳过 {counts.skipped}</span>
              {snap.direction === 'push' && counts.mediaCount > 0 && (
                <span>
                  媒体 {counts.mediaCount} 个 · {fmtBytes(counts.mediaBytes)}
                </span>
              )}
            </div>

            {/* 将删除的数量单列一行（1.17 ②） */}
            {counts.deleted > 0 && (
              <div className="form-hint">
                {snap.direction === 'push'
                  ? `将删除思源侧文档 ${counts.deleted} 篇（受删除保护约束，默认不删除）`
                  : `将把思源中已删除文档对应的本地笔记移入回收站 ${counts.deleted} 篇（可还原）`}
              </div>
            )}

            {/* 内部块被引用：醒目提示 + 逐篇明细（S11，文案与 PRD P0-06 验收一致） */}
            {hasRefs && (
              <>
                <div className="sync-alert">
                  {snap.docsWithInboundRefs} 篇文档的内部块被其他文档引用，覆盖后这些块引用会失效；指向文档本身的引用不受影响。
                  {counts.conflicts > 0 && ` 其中 ${counts.conflicts} 篇是冲突文档，选择「以本地为准」时才会覆盖。`}
                </div>
                <div className="form-hint">
                  能检测到的是块引用和单块嵌入。已关闭笔记本中的引用、以链接形式指向段落的内容无法检测。
                </div>
                <div className="form-inline">
                  <span>内部块被引用：{snap.docsWithInboundRefs} 篇 · 共 {snap.inboundRefCount} 处</span>
                  {(snap.inboundDocs?.length ?? 0) > 0 && (
                    <button className="btn btn-sm" onClick={() => setShowInboundDocs((v) => !v)}>
                      {showInboundDocs ? '收起逐篇明细' : '展开逐篇明细'}
                    </button>
                  )}
                </div>
                {showInboundDocs && (
                  <ul className="sync-result-list">
                    {(snap.inboundDocs ?? []).map((d) => (
                      <li
                        key={d.docId ?? d.noteId ?? d.title}
                        className={d.noteId !== undefined && d.noteId !== '' ? 'sync-result-clickable' : undefined}
                        onClick={() => locateNote(d.noteId)}
                        title={d.noteId !== undefined && d.noteId !== '' ? '点击定位到本地笔记' : undefined}
                      >
                        {d.title ?? d.docId ?? '（未知文档）'} · 被引用 {d.refCount} 处
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}

            {/* 冲突取舍（P0-11）：一次选择作用于本次全部冲突篇 */}
            {hasConflict && (
              <div className="form-row">
                <label className="form-label">两侧都改过的文档，请选择取舍</label>
                <div className="radio-group">
                  <label>
                    <input
                      type="radio"
                      name="conflict-choice"
                      checked={conflictChoice === 'local'}
                      onChange={() => setConflictChoice('local')}
                    />
                    以本地为准（覆盖思源）
                  </label>
                  <label>
                    <input
                      type="radio"
                      name="conflict-choice"
                      checked={conflictChoice === 'siyuan'}
                      onChange={() => setConflictChoice('siyuan')}
                    />
                    以思源为准（覆盖本地，旧版本入回收站）
                  </label>
                </div>
              </div>
            )}

            {/* S8：含不完整内容的笔记默认不回推，勾选后才覆盖 */}
            {lossySkipped && (
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={overwriteLossy}
                  onChange={(e) => setOverwriteLossy(e.target.checked)}
                />
                仍然覆盖含不完整内容的笔记（默认不回推）
              </label>
            )}

            {/* ③ 去向选择（仅命中去向未确认时出现，P0-07） */}
            {reasons.includes('target-unconfirmed') && (
              <div className="form-row">
                <label className="form-label">选择去向笔记本</label>
                <div className="form-inline">
                  <select
                    className="editor-input editor-input-short"
                    value={targetNotebookId}
                    onChange={(e) => setTargetNotebookId(e.target.value)}
                  >
                    <option value="">请选择去向笔记本</option>
                    {usableNotebooks.map((nb) => (
                      <option key={nb.id} value={nb.id}>
                        {nb.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-inline">
                  <input
                    className="editor-input editor-input-short"
                    placeholder="新笔记本名称"
                    value={newNbName}
                    onChange={(e) => setNewNbName(e.target.value)}
                  />
                  <button className="btn btn-sm" disabled={busy} onClick={() => void doCreateNotebook()}>
                    新建专用笔记本
                  </button>
                </div>
                <div className="form-hint">首次推送需指定去向；新建后自动选中，不会自动开始同步。</div>
              </div>
            )}

            {/* 确认按钮组（1.7 按钮语义 + S11「继续覆盖」） */}
            <div className="form-inline">
              {hasRefs ? (
                <button className="btn btn-primary" disabled={busy} onClick={() => void doConfirm('confirm')}>
                  继续覆盖
                </button>
              ) : (
                <button className="btn btn-primary" disabled={busy} onClick={() => void doConfirm('confirm')}>
                  确认同步
                </button>
              )}
              {hasDelete && (
                <button className="btn" disabled={busy} onClick={() => void doConfirm('skip-deletes')}>
                  不删除，其余继续
                </button>
              )}
              {hasDelete && batchDelete && (
                <button className="btn btn-danger" disabled={busy} onClick={() => void doConfirm('proceed-with-delete')}>
                  仍然删除
                </button>
              )}
              <button className="btn" disabled={busy} onClick={() => void doCancel()}>
                取消
              </button>
            </div>
            {hasDelete && batchDelete && (
              <div className="form-hint">删除数量达到批量阈值：「确认同步」不删除，需要删除请点「仍然删除」。</div>
            )}
            {hasRefs && (
              <div className="form-hint">点击「继续覆盖」前，两侧零写入。</div>
            )}
          </div>
        )}

        {/* 发起按钮（无进行中/等待确认的运行时可点；运行期间隐藏，避免重复发起） */}
        {(snap === null || isTerminal(snap.state)) && !runActive ? (
          <div className="form-row">
            {direction === 'push' ? (
              <>
                <button
                  className="btn btn-primary"
                  disabled={busy || starting || notebooksError !== null}
                  onClick={() => void doStart('push')}
                >
                  开始推送
                </button>
                <div className="form-hint">把本地笔记推送到思源笔记本；命中保护条件时会先停下等待确认。</div>
              </>
            ) : (
              <>
                <button
                  className="btn btn-primary"
                  disabled={busy || starting || !canPull || notebooks.length === 0}
                  onClick={() => void doStart('pull')}
                >
                  开始拉取
                </button>
                {!canPull && notebooks.length > 0 && (
                  <div className="form-hint">请至少勾选一个笔记本再开始拉取。</div>
                )}
              </>
            )}
          </div>
        ) : null}

        {/* ⑤ 结果（终态快照）：汇总、说明、待处理事项、可点击定位的问题项 */}
        {snap !== null && isTerminal(snap.state) && (
          <div className="form-row">
            <label className="form-label">
              上次运行：{STATE_TEXT[snap.state]}（{snap.direction === 'push' ? '推送' : '拉取'} ·{' '}
              {snap.mode === 'auto' ? '自动' : '手动'}）
            </label>
            {snap.state === 'failed' && <div className="sync-alert">{snap.message ?? '同步失败'}</div>}
            {snap.state === 'completed' && counts !== undefined && (
              <div className="form-inline">
                <span>新增 {counts.added}</span>
                <span>更新 {counts.updated}</span>
                <span>删除 {counts.deleted}</span>
                <span>冲突 {counts.conflicts}</span>
                <span>跳过 {counts.skipped}</span>
                {snap.direction === 'push' && counts.mediaCount > 0 && (
                  <span>
                    媒体 {counts.mediaCount} 个 · {fmtBytes(counts.mediaBytes)}
                  </span>
                )}
              </div>
            )}
            {snap.message !== undefined && snap.message !== '' && snap.state !== 'failed' && (
              <div className="form-hint">{snap.message}</div>
            )}
            {snap.pending !== undefined && snap.pending.length > 0 && (
              <ul className="sync-result-list">
                {snap.pending.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            )}
            {snap.issues !== undefined && snap.issues.length > 0 && (
              <ul className="sync-result-list">
                {snap.issues.map((issue, idx) => (
                  <li
                    key={`${issue.noteId ?? issue.docId ?? idx}`}
                    className={issue.noteId !== undefined && issue.noteId !== '' ? 'sync-result-clickable' : undefined}
                    onClick={() => locateNote(issue.noteId)}
                    title={issue.noteId !== undefined && issue.noteId !== '' ? '点击定位到本地笔记' : undefined}
                  >
                    {issue.title !== undefined && issue.title !== '' ? `${issue.title}：` : ''}
                    {issue.message}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* 最近同步（最近 5 次） */}
        {lastRuns.length > 0 && (
          <div className="form-row">
            <label className="form-label">最近同步</label>
            <ul className="sync-result-list">
              {lastRuns
                .slice(0, 5) // lastRuns 新→旧存储：取最近 5 次
                .reverse()
                .map((r) => (
                  <li key={r.runId}>
                    {r.direction === 'push' ? '推送' : '拉取'} · {STATE_TEXT[r.state]} · {fmtTime(r.startedAt)} · 新增{' '}
                    {r.counts.added} / 更新 {r.counts.updated}
                    {r.counts.deleted > 0 ? ` / 删除 ${r.counts.deleted}` : ''}
                    {r.message !== undefined && r.message !== '' ? ` · ${r.message}` : ''}
                  </li>
                ))}
            </ul>
          </div>
        )}
      </div>
    </aside>
  );
}