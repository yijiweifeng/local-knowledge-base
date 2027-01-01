/**
 * 导入对话框（0.11.0 批次 4 C10，设计 1.5.4）：模态、复用 modal 家族与既有表单/进度/结果类。
 * 两路径：
 * - 【选择文件夹…】：dialog:chooseDir 复用（标题「选择导入文件夹」、defaultPath = 会话记忆
 *   importLastDir 选定回写不落盘）→ import:scan 预览确认面板（文件数 + 前 10 条标题样本含相对路径 +
 *   媒体引用统计 + 同名计数 + >500 警示 + 库内目录警示——警示不拦截）→【开始导入】；
 * - 【选择 .md 文件…】：import:pickFile（media:pickVideo 先例形态）→ 直接 importRun（无预览）→
 *   终态另落状态栏轻提示（statusMessage 先例）。
 * 运行中：进度「导入中 n/N」+【取消】（任务锁：Esc/遮罩不关——store.importRunning + closeImportDialog 守卫）；
 * 终态：结果清单（新增 N / 失败 M 逐条原因 / 缺失媒体计数 / 同名提示）+【完成】。
 * 纯新增零合并：重复导入产生新副本（回收站可清）；导入落盘经 NoteService.create → watcher/索引天然联动。
 */
import { useEffect, useState } from 'react';
import type { ImportProgressEvent, ImportRunResult, ImportScanResult } from '../../shared/types';
import { KbError, kb } from '../api/kb';
import { closeImportDialog, run, store, useApp } from '../state/store';
import { Icon } from './Icon';
import { DialogShell } from './DialogShell';

/** 错误对象 → 可展示文案（KbError 中文原因优先） */
function messageOf(err: unknown): string {
  if (err instanceof KbError) return err.message;
  if (err instanceof Error) return err.message;
  return String(err);
}

export function ImportDialog(): JSX.Element {
  const open = useApp((s) => s.importDialogOpen);
  /** 阶段：idle=未选源；preview=文件夹扫描预览；running=导入执行中（任务锁）；done=终态结果 */
  const [phase, setPhase] = useState<'idle' | 'preview' | 'running' | 'done'>('idle');
  const [scan, setScan] = useState<ImportScanResult | null>(null);
  const [progress, setProgress] = useState<ImportProgressEvent | null>(null);
  const [result, setResult] = useState<ImportRunResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** 单文件路径展示（直接执行模式） */
  const [singleFile, setSingleFile] = useState<string | null>(null);

  const running = phase === 'running';

  // 进度/终态订阅（瞬态 UI 态惯例：组件本地态，不入全局 store；任务锁经 store.importRunning 供 Esc 层序守卫）
  useEffect(() => {
    if (!open) return undefined;
    const off = kb.onImportProgress((event) => {
      if (event.phase === 'running') {
        setProgress(event);
        return;
      }
      // 终态：释放任务锁、落终态结果
      store.set({ importRunning: false });
      setProgress(null);
      if (event.result !== undefined) {
        setResult(event.result);
        setPhase('done');
        // 单文件导入终态另落状态栏轻提示（statusMessage 先例；文件夹路径结果卡已足够详尽不重复打扰）
        if (singleFile !== null) {
          const r = event.result;
          store.set({
            statusMessage: {
              kind: 'info',
              text: `已导入 1 篇笔记（新增 ${r.createdCount} · 失败 ${r.failedCount} · 缺失媒体 ${r.mediaMissing}）`
            }
          });
        }
      } else {
        // error 阶段（任务级失败）：回 idle 并展示中文原因
        setPhase('idle');
        setError(event.message ?? '导入执行失败');
      }
    });
    return off;
    // singleFile 入依赖：单文件路径选定后重订阅，终态回调读到最新值（重订阅成本可忽略）
  }, [open, singleFile]);

  /** 选择文件夹 → 扫描预览（文件夹导入一律经预览确认——防呆，BULK_BATCH_THRESHOLD 二次确认文化同款） */
  const doChooseFolder = async (): Promise<void> => {
    setError(null);
    const lastDir = store.getSnapshot().importLastDir;
    const chosen = await kb.chooseDir({
      title: '选择导入文件夹',
      ...(lastDir.length > 0 ? { defaultPath: lastDir } : {})
    });
    if (chosen === null) return;
    store.set({ importLastDir: chosen });
    setSingleFile(null);
    try {
      const scanned = await kb.importScan(chosen);
      setScan(scanned);
      setPhase('preview');
    } catch (err) {
      setError(messageOf(err));
      setPhase('idle');
    }
  };

  /** 选择单个 .md 文件 → 直接执行（无预览；终态落状态栏轻提示） */
  const doChooseFile = async (): Promise<void> => {
    setError(null);
    try {
      const picked = await kb.importPickFile();
      if (picked === null) return; // 取消选择：静默
      setSingleFile(picked);
      setScan(null);
      setResult(null);
      setPhase('running');
      store.set({ importRunning: true });
      await kb.importRun({ file: picked });
      // 终态已由 progress 事件落定；此处仅捕获校验/占用类错误
    } catch (err) {
      store.set({ importRunning: false });
      setPhase('idle');
      setError(messageOf(err));
    }
  };

  /** 开始导入（预览确认后） */
  const doStartImport = async (): Promise<void> => {
    if (scan === null) return;
    setError(null);
    setResult(null);
    setPhase('running');
    store.set({ importRunning: true });
    try {
      await kb.importRun({ dir: scan.dir });
    } catch (err) {
      store.set({ importRunning: false });
      setPhase('idle');
      setError(messageOf(err));
    }
  };

  /** 取消任务（幂等；终态经 progress 推送表达——取消不走错误信封） */
  const doCancel = async (): Promise<void> => {
    try {
      await kb.importCancel();
    } catch (err) {
      setError(messageOf(err));
    }
  };

  const closeClick = (): void => {
    closeImportDialog(); // 任务锁守卫在动作内：运行中不关闭
  };

  /** 终态结果（文件夹与单文件共用结果清单渲染） */
  const renderResult = (): JSX.Element | null => {
    if (result === null) return null;
    return (
      <div className="bulk-result">
        <div className="bulk-result-head">
          <span className="bulk-result-title">
            {result.cancelled
              ? `已取消：已导入 ${result.createdCount} 篇，已完成部分保留`
              : `导入结果：新增 ${result.createdCount} · 失败 ${result.failedCount}`}
          </span>
        </div>
        <div className="bulk-result-meta">
          媒体本地化 {result.mediaCopied} 处
          {result.mediaMissing > 0 ? ` · 缺失媒体 ${result.mediaMissing} 处（引用保留）` : ''}
          {scan !== null && scan.duplicateTitleCount > 0 ? ` · 与库内同名 ${scan.duplicateTitleCount} 篇（纯新增，可在回收站清理）` : ''}
        </div>
        {result.issues.length > 0 && (
          <ul className="bulk-result-list">
            {result.issues.map((issue, index) => (
              <li key={`${issue.source}-${index}`}>
                {issue.source}：{issue.message}
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  };

  return (
    <DialogShell id="import-dialog" title="导入 Markdown" onMaskClick={running ? undefined : closeClick}>
        <div className="modal-title">导入 Markdown</div>

        {/* 两路径入口（运行中禁用——任务锁语义） */}
        <div className="form-row">
          <div className="form-inline">
            <button className="btn" disabled={running} onClick={() => void run(doChooseFolder)}>
              选择文件夹…
            </button>
            <button className="btn" disabled={running} onClick={() => void run(doChooseFile)}>
              选择 .md 文件…
            </button>
          </div>
        </div>

        {error !== null && <div className="form-hint form-hint-error">{error}</div>}

        {/* ---- 文件夹扫描预览确认面板 ---- */}
        {phase === 'preview' && scan !== null && (
          <>
            <div className="form-hint">目录：{scan.dir}</div>
            <div className="form-hint">
              发现 {scan.fileCount} 个 Markdown 文件（含子目录，跳过隐藏目录）
            </div>
            {scan.samples.length > 0 && (
              <ul className="bulk-result-list">
                {scan.samples.map((sample) => (
                  <li key={sample.relPath}>
                    {sample.title}（{sample.relPath}）
                  </li>
                ))}
                {scan.fileCount > scan.samples.length && (
                  <li>… 仅显示前 {scan.samples.length} 条样本，共 {scan.fileCount} 个文件</li>
                )}
              </ul>
            )}
            <div className="form-hint">
              媒体引用 {scan.mediaRefCount} 处可本地化{scan.duplicateTitleCount > 0 ? ` · 与库内同名 ${scan.duplicateTitleCount} 篇` : ''}
            </div>
            {scan.tooManyFiles && <div className="form-hint form-hint-error">文件较多，请确认范围</div>}
            {scan.insideVault && (
              /* C110 批 2 治理站点：Icon alert-triangle 16px sm 档行内前缀（原 U+26A0 字符形退役；
                 错误文本通道不变——form-hint-error danger 色族随 currentColor） */
              <div className="form-hint form-hint-error"><Icon name="alert-triangle" size="sm" /> 该目录位于知识库内，导入将产生重复笔记</div>
            )}
            <div className="modal-actions">
              <button className="btn btn-primary" disabled={scan.fileCount === 0} onClick={() => void doStartImport()}>
                开始导入
              </button>
              <button
                className="btn"
                onClick={() => {
                  setPhase('idle');
                  setScan(null);
                }}
              >
                取消
              </button>
            </div>
          </>
        )}

        {/* ---- 单文件直接执行：路径展示 ---- */}
        {singleFile !== null && phase !== 'done' && (
          <div className="form-hint">{singleFile}</div>
        )}

        {/* ---- 运行中：进度 + 取消 ---- */}
        {running && (
          <div className="bulk-progress">
            <span className="bulk-progress-text">
              导入中 {progress?.done ?? 0}/{progress?.total ?? 0}
              {progress !== null && progress.title.length > 0 ? ` · ${progress.title}` : ''}
            </span>
            <button className="btn btn-sm" onClick={() => void doCancel()}>
              取消
            </button>
          </div>
        )}

        {/* ---- 终态结果清单 ---- */}
        {phase === 'done' && (
          <>
            {renderResult()}
            <div className="modal-actions">
              <button
                className="btn btn-primary"
                onClick={closeClick}
              >
                完成
              </button>
            </div>
          </>
        )}

        {/* ---- 空闲态提示（未选源） ---- */}
        {phase === 'idle' && error === null && (
          <div className="form-hint">
            导入为纯新增：既有笔记零触碰，重复导入产生新副本（可在回收站清理）。
          </div>
        )}
    </DialogShell>
  );
}