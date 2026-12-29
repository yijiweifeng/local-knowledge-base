/**
 * 备份与恢复对话框（0.11.0 批次 4 C06，设计 1.4.5）：模态、复用 modal 家族与既有表单/进度/结果类。
 * 两路径：
 * - 「立即备份」：目录经系统对话框选定（dialog:chooseDir 复用，标题「选择备份目录」、
 *   defaultPath = 会话记忆 backupLastDir 选定回写不落盘）→【开始备份】→ 进度 n/N + 已复制字节 +
 *   【取消】→ 结果卡（篇数/媒体数/字节/耗时/目录 + 【打开目录】(bulk:reveal 复用) + 【完成】）；
 *   取消/失败终态明示「不完整，请勿当作完整备份」。
 * - 「从备份恢复…」（P1 全链，四重兜底）：选目录 →【校验并预览】(backup:restorePreview manifest 门禁 +
 *   统计) → 统计预览行 →【开始恢复】→ window.confirm 文案逐项明示（PRD 定稿）→ 执行 → 结果卡。
 * 任务锁语义：运行中 Esc 与遮罩点击不关闭（store.backupRunning + closeBackupDialog 守卫，
 * exportDialog 先例同款）；取消只能经【取消】按钮。进度/终态为本组件本地态
 * （onBackupProgress effect 订阅——瞬态 UI 态惯例，不入全局 store）。
 */
import { useEffect, useState } from 'react';
import type { BackupProgressEvent, BackupRunResult, RestorePreview, RestoreResult } from '../../shared/types';
import { KbError, kb } from '../api/kb';
import { closeBackupDialog, refreshNotes, run, store, useApp } from '../state/store';
// CR-08 通用确认对话框（expert-team-27 it1 v0.37.0——还原确认模态化）
import { openConfirm } from '../lib/confirm-dialog';

/** 还原确认框文案（PRD 定稿逐项明示——设计 1.4.2 步骤 2） */
const RESTORE_CONFIRM_TEXT = [
  '确认从该备份恢复？',
  '· 覆盖前每篇自动保存安全快照到版本历史（可回退）',
  '· 备份未包含的当前笔记将保留、不会删除',
  '· 媒体同名不覆盖、缺失才复制',
  '· 恢复后的内容变化将被思源同步视为本地改动',
  '· 置顶/最近/同步记录/模板不恢复'
].join('\n');

/** 运行终态（备份/还原两种结果判别联合） */
type RunTerminal =
  | { kind: 'backup'; result: BackupRunResult }
  | { kind: 'restore'; result: RestoreResult };

/** 字节数 → 人类可读（与主进程终态摘要同档：MB/KB 一档精度） */
function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
}

/** 错误对象 → 可展示文案（KbError 中文原因优先） */
function messageOf(err: unknown): string {
  if (err instanceof KbError) return err.message;
  if (err instanceof Error) return err.message;
  return String(err);
}

export function BackupDialog(): JSX.Element {
  const open = useApp((s) => s.backupDialogOpen);
  /** 路径：backup=立即备份（默认）；restore=从备份恢复（设置页入口切到备份路径即默认态） */
  const [mode, setMode] = useState<'backup' | 'restore'>('backup');
  /** 打开面板时的会话记忆目录（仅作为初始展示值；defaultPath 取点击时刻的最新值） */
  const [dir, setDir] = useState(() => store.getSnapshot().backupLastDir);
  /** 阶段：idle=可操作；running=任务执行中（任务锁）；preview=还原统计预览；done=终态结果卡 */
  const [phase, setPhase] = useState<'idle' | 'running' | 'preview' | 'done'>('idle');
  const [progress, setProgress] = useState<BackupProgressEvent | null>(null);
  const [terminal, setTerminal] = useState<RunTerminal | null>(null);
  const [preview, setPreview] = useState<RestorePreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [revealing, setRevealing] = useState(false);

  const running = phase === 'running';

  // 进度/终态订阅（瞬态 UI 态惯例：组件本地态，不入全局 store；任务锁经 store.backupRunning 供 Esc 层序守卫）
  useEffect(() => {
    if (!open) return undefined;
    const off = kb.onBackupProgress((event) => {
      if (event.phase === 'running') {
        setProgress(event);
        return;
      }
      // 终态：释放任务锁、落终态结果；0.14.0 批次 3 C58（设计 1.6.2）：备份成功/失败/取消终态
      // 均搭车 refreshNotes——prefsGet 联动即刷 lastBackupAt 切片（设置面板「最近备份」行同会话
      // 即时，P1 达成零新机制；fire-and-forget 静默失败先例同款）
      store.set({ backupRunning: false });
      void refreshNotes();
      setProgress(null);
      if (event.result !== undefined) {
        const result = event.result;
        setTerminal('manifest' in result ? { kind: 'backup', result } : { kind: 'restore', result });
        setPhase('done');
      } else {
        // error 阶段（任务级失败）：回 idle 并展示中文原因
        setPhase('idle');
        setError(event.message ?? '任务执行失败');
      }
    });
    return off;
  }, [open]);

  /** 系统目录对话框（标题「选择备份目录」；defaultPath = 会话内上次目录；选定成功回写 backupLastDir） */
  const doChooseDir = async (): Promise<void> => {
    const lastDir = store.getSnapshot().backupLastDir;
    const chosen = await kb.chooseDir({
      title: '选择备份目录',
      ...(lastDir.length > 0 ? { defaultPath: lastDir } : {})
    });
    if (chosen !== null) {
      setDir(chosen);
      store.set({ backupLastDir: chosen });
    }
  };

  /** 发起备份（终态经 progress 推送驱动；invoke 仅捕获校验/占用类错误） */
  const doStartBackup = async (): Promise<void> => {
    setError(null);
    setTerminal(null);
    setPhase('running');
    store.set({ backupRunning: true });
    try {
      await kb.backupStart({ dir: dir.trim() });
      // 终态已由 progress 事件落定；此处无需重复处理
    } catch (err) {
      store.set({ backupRunning: false });
      setPhase('idle');
      setError(messageOf(err));
    }
  };

  /** 取消任务（幂等；终态经 progress 推送表达——取消不走错误信封） */
  const doCancel = async (): Promise<void> => {
    try {
      await kb.backupCancel();
    } catch (err) {
      setError(messageOf(err));
    }
  };

  /** 还原校验与预览（manifest 门禁 + 统计；只读不触碰库） */
  const doPreview = async (): Promise<void> => {
    setError(null);
    try {
      const result = await kb.backupRestorePreview(dir.trim());
      if (!result.valid) {
        setPreview(null);
        setPhase('idle');
        setError(result.reason ?? '该目录不是有效的备份');
        return;
      }
      setPreview(result);
      setPhase('preview');
    } catch (err) {
      setError(messageOf(err));
    }
  };

  /** 开始还原（确认框明示影响后执行；取消不执行——四重兜底之确认框） */
  const doStartRestore = async (): Promise<void> => {
    // CR-08 模态化（expert-team-27 it1）：RESTORE_CONFIRM_TEXT 文案零改动迁移
    if (!(await openConfirm({ title: '还原备份', message: RESTORE_CONFIRM_TEXT }))) return;
    setError(null);
    setTerminal(null);
    setPhase('running');
    store.set({ backupRunning: true });
    try {
      await kb.backupRestore(dir.trim());
    } catch (err) {
      store.set({ backupRunning: false });
      setPhase('idle');
      setError(messageOf(err));
    }
  };

  /** 打开备份/还原产物目录（bulk:reveal 复用——通道归属定夺：不新增 backup:reveal） */
  const doReveal = async (): Promise<void> => {
    const target = terminal?.kind === 'backup' ? terminal.result.targetDir : dir.trim();
    if (target.length === 0) return;
    setRevealing(true);
    try {
      await kb.bulkReveal(target);
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setRevealing(false);
    }
  };

  const closeClick = (): void => {
    closeBackupDialog(); // 任务锁守卫在动作内：运行中不关闭
  };

  /** 路径切换（运行中禁用——任务锁语义） */
  const switchMode = (next: 'backup' | 'restore'): void => {
    if (running) return;
    setMode(next);
    setPhase('idle');
    setPreview(null);
    setTerminal(null);
    setError(null);
  };

  /** 终态结果卡内容（备份/还原分别渲染） */
  const renderTerminal = (): JSX.Element | null => {
    if (terminal === null) return null;
    if (terminal.kind === 'backup') {
      const r = terminal.result;
      const m = r.manifest;
      return (
        <div className="bulk-result">
          <div className="bulk-result-head">
            <span className="bulk-result-title">
              {r.cancelled
                ? `已取消：已复制 ${r.doneCount}/${r.totalCount} 条 · 产物不完整，请勿当作完整备份`
                : `备份完成：笔记 ${m?.noteCount ?? 0} · 媒体 ${m?.mediaCount ?? 0} · ${formatBytes(r.bytesCopied)}`}
            </span>
          </div>
          {!r.cancelled && m !== null && (
            <div className="bulk-result-meta">
              耗时 {(m.durationMs / 1000).toFixed(1)} 秒 · 目录 {r.targetDir}
              {m.failCount > 0 ? ` · 失败 ${m.failCount} 条` : ''}
            </div>
          )}
          {r.cancelled && <div className="bulk-result-meta">目录 {r.targetDir}（已复制部分保留）</div>}
          {r.selfCheck !== undefined && !r.selfCheck.ok && (
            <div className="bulk-result-meta">自检差异：{r.selfCheck.diff ?? ''}</div>
          )}
          {r.issues.length > 0 && (
            <ul className="bulk-result-list">
              {r.issues.map((issue, index) => (
                <li key={`${issue.path}-${index}`}>
                  {issue.path}：{issue.message}
                </li>
              ))}
            </ul>
          )}
        </div>
      );
    }
    const r = terminal.result;
    return (
      <div className="bulk-result">
        <div className="bulk-result-head">
          <span className="bulk-result-title">
            {r.cancelled
              ? `已取消：已完成部分保留（更新 ${r.updatedCount} · 新增 ${r.createdCount}）`
              : `还原完成：更新 ${r.updatedCount} · 新增 ${r.createdCount} · 媒体复制 ${r.mediaCopied} · 跳过 ${r.mediaSkipped}`}
          </span>
        </div>
        {r.issues.length > 0 && (
          <ul className="bulk-result-list">
            {r.issues.map((issue, index) => (
              <li key={`${issue.path}-${index}`}>
                {issue.path}：{issue.message}
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  };

  return (
    <div className="modal-mask" onClick={running ? undefined : closeClick}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-title">备份与恢复</div>

        {/* 路径切换（运行中禁用——取消只能经【取消】按钮） */}
        <div className="form-row">
          <div className="form-inline">
            <button
              className={`btn btn-sm${mode === 'backup' ? ' btn-primary' : ''}`}
              disabled={running}
              onClick={() => switchMode('backup')}
            >
              立即备份
            </button>
            <button
              className={`btn btn-sm${mode === 'restore' ? ' btn-primary' : ''}`}
              disabled={running}
              onClick={() => switchMode('restore')}
            >
              从备份恢复…
            </button>
          </div>
        </div>

        {/* 目录选择行（两路径共用 backupLastDir 会话记忆） */}
        {phase !== 'done' && (
          <div className="form-row">
            <label className="form-label">{mode === 'backup' ? '备份目录' : '备份所在目录'}</label>
            <div className="form-inline">
              <input
                className="editor-input"
                value={dir}
                onChange={(e) => setDir(e.target.value)}
                placeholder="未选择（点击右侧按钮经系统对话框选定）"
                disabled={running || phase === 'preview'}
              />
              <button className="btn" disabled={running || phase === 'preview'} onClick={() => void run(doChooseDir)}>
                选择…
              </button>
            </div>
          </div>
        )}

        {error !== null && <div className="form-hint form-hint-error">{error}</div>}

        {/* ---- 立即备份路径 ---- */}
        {mode === 'backup' && phase === 'idle' && (
          <>
            <div className="form-hint">
              内容：笔记 + 媒体 + 同步记录 + 置顶/最近 + 自定义模板（不含历史快照与回收站）
            </div>
            <div className="modal-actions">
              <button className="btn btn-primary" disabled={dir.trim().length === 0} onClick={() => void doStartBackup()}>
                开始备份
              </button>
              <button className="btn" onClick={closeClick}>
                取消
              </button>
            </div>
          </>
        )}

        {/* ---- 从备份恢复路径：统计预览 ---- */}
        {mode === 'restore' && phase === 'idle' && (
          <div className="modal-actions">
            <button className="btn btn-primary" disabled={dir.trim().length === 0} onClick={() => void doPreview()}>
              校验并预览
            </button>
            <button className="btn" onClick={closeClick}>
              取消
            </button>
          </div>
        )}
        {mode === 'restore' && phase === 'preview' && preview !== null && (
          <>
            <div className="bulk-result-meta">
              备份时间：{preview.backupCreatedAt ?? '未知'} · 将覆盖 {preview.overwriteCount} 篇 · 新增 {preview.newCount} 篇 ·
              媒体待复制 {preview.mediaToCopy}/{preview.mediaTotal}
              {preview.badCount !== undefined && preview.badCount > 0 ? ` · 不可恢复坏文件 ${preview.badCount} 个` : ''}
            </div>
            <div className="modal-actions">
              <button className="btn btn-primary" onClick={() => void doStartRestore()}>
                开始恢复
              </button>
              <button
                className="btn"
                onClick={() => {
                  setPhase('idle');
                  setPreview(null);
                }}
              >
                返回
              </button>
            </div>
          </>
        )}

        {/* ---- 运行中：进度 + 取消（任务锁：Esc/遮罩不关） ---- */}
        {running && (
          <div className="bulk-progress">
            <span className="bulk-progress-text">
              {mode === 'backup' ? '备份中' : '还原中'} {progress?.done ?? 0}/{progress?.total ?? 0}
              {mode === 'backup' && progress !== null ? ` · 已复制 ${formatBytes(progress.bytesCopied)}` : ''}
              {progress !== null && progress.title.length > 0 ? ` · ${progress.title}` : ''}
            </span>
            <button className="btn btn-sm" onClick={() => void doCancel()}>
              取消
            </button>
          </div>
        )}

        {/* ---- 终态结果卡 ---- */}
        {phase === 'done' && (
          <>
            {renderTerminal()}
            <div className="modal-actions">
              {terminal?.kind === 'backup' && (
                <button className="btn" disabled={revealing} onClick={() => void doReveal()}>
                  {revealing ? '打开中…' : '打开目录'}
                </button>
              )}
              <button className="btn btn-primary" onClick={closeClick}>
                完成
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}