/**
 * 导出面板（设计 1.6 / 1.12，P0-04 + P1-02）：模态、沿用既有弹窗风格。
 * - 目录经系统目录对话框选定（dialog:chooseDir 扩展 options：标题「选择导出目录」、
 *   defaultPath = 会话内记住的上次目录 exportLastDir，不落盘）；
 * - 「包含关联媒体」默认开启；
 * - 【开始导出】→ 进度 n/N + 【取消】→ 结果：成功/失败（逐条原因）· 输出目录 ·
 *   【打开目录】（bulk:reveal → shell.openPath）· 【完成】；
 * - 50 篇中途取消 → 面板显示已完成数量（成功 + 失败 = 已处理数）。
 */
import { useState } from 'react';
import { kb } from '../api/kb';
import {
  bulkCancelRun,
  bulkExportSelected,
  bulkSelectedInVisible,
  closeExportDialog,
  run,
  store,
  useApp
} from '../state/store';
import { DialogShell } from './DialogShell';

export function ExportDialog(): JSX.Element {
  const count = useApp((s) => bulkSelectedInVisible(s).length);
  const bulkProgress = useApp((s) => s.bulkProgress);
  const bulkResult = useApp((s) => s.bulkResult);
  /** 打开面板时的会话记忆目录（仅作为初始展示值；defaultPath 取点击时刻的最新值） */
  const [dir, setDir] = useState(() => store.getSnapshot().exportLastDir);
  const [includeMedia, setIncludeMedia] = useState(true);
  const [started, setStarted] = useState(false);
  const [totalAtStart, setTotalAtStart] = useState(0);
  const [revealing, setRevealing] = useState(false);

  const running = bulkProgress !== null && bulkProgress.operation === 'export';
  const showResult = !running && started && bulkResult !== null && bulkResult.operation === 'export';

  /** 系统目录对话框（标题「选择导出目录」；defaultPath = 会话内上次目录，P1-02） */
  const doChooseDir = async (): Promise<void> => {
    const lastDir = store.getSnapshot().exportLastDir;
    const chosen = await kb.chooseDir({
      title: '选择导出目录',
      ...(lastDir.length > 0 ? { defaultPath: lastDir } : {})
    });
    if (chosen !== null) setDir(chosen);
  };

  const doStart = async (): Promise<void> => {
    const ok = await bulkExportSelected(dir, includeMedia);
    if (ok) {
      setTotalAtStart(count);
      setStarted(true);
    }
  };

  /** 打开导出目录（P1-02：bulk:reveal → 系统文件管理器；异常经 run() 落状态栏） */
  const doReveal = async (): Promise<void> => {
    const target = bulkResult?.exportDir;
    if (target === undefined || target.length === 0) return;
    setRevealing(true);
    try {
      await kb.bulkReveal(target);
    } finally {
      setRevealing(false);
    }
  };

  const closeClick = (): void => {
    closeExportDialog(); // 执行期间内部守卫：不关闭（进度与取消须可见直至终态）
  };

  return (
    <DialogShell id="export-dialog" title={`导出 ${count} 篇笔记`} onMaskClick={running ? undefined : closeClick}>
        <div className="modal-title">导出 {count} 篇笔记</div>

        {!running && !showResult && (
          <>
            <div className="form-row">
              <label className="form-label">导出目录</label>
              <div className="form-inline">
                <input
                  className="editor-input"
                  value={dir}
                  onChange={(e) => setDir(e.target.value)}
                  placeholder="未选择（点击右侧按钮经系统对话框选定）"
                />
                <button className="btn" onClick={() => void run(doChooseDir)}>
                  选择…
                </button>
              </div>
            </div>
            <div className="form-row">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={includeMedia}
                  onChange={(e) => setIncludeMedia(e.target.checked)}
                />
                包含关联媒体（复制到导出目录 media/ 下，引用改写为相对路径）
              </label>
            </div>
          </>
        )}

        {running && bulkProgress !== null && (
          <div className="bulk-progress">
            <span className="bulk-progress-text">
              导出中 {bulkProgress.current}/{bulkProgress.total}
              {bulkProgress.currentItem !== undefined ? ` · ${bulkProgress.currentItem}` : ''}
            </span>
            <button className="btn btn-sm" onClick={() => void run(bulkCancelRun)}>
              取消
            </button>
          </div>
        )}

        {showResult && bulkResult !== null && (
          <div className="bulk-result">
            <div className="bulk-result-head">
              <span className="bulk-result-title">
                导出结果：成功 {bulkResult.successCount} · 失败 {bulkResult.failCount}
                {totalAtStart > 0
                  ? `（已处理 ${bulkResult.successCount + bulkResult.failCount}/${totalAtStart}）`
                  : ''}
              </span>
            </div>
            {bulkResult.exportDir !== undefined && (
              <div className="bulk-result-meta">
                输出目录：{bulkResult.exportDir}
                {bulkResult.mediaCopied !== undefined ? ` · 已复制 ${bulkResult.mediaCopied} 个媒体文件` : ''}
                {bulkResult.mediaMissingNotes !== undefined && bulkResult.mediaMissingNotes > 0
                  ? ` · ${bulkResult.mediaMissingNotes} 篇缺失媒体（引用保留）`
                  : ''}
              </div>
            )}
            {bulkResult.issues.length > 0 && (
              <ul className="bulk-result-list">
                {bulkResult.issues.map((issue, index) => (
                  <li key={`${issue.id}-${index}`}>
                    {issue.title !== undefined ? `${issue.title}：` : ''}
                    {issue.message}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="modal-actions">
          {!running && !showResult && (
            <>
              <button
                className="btn btn-primary"
                disabled={dir.trim().length === 0 || count === 0}
                onClick={() => void run(doStart)}
              >
                开始导出
              </button>
              <button className="btn" onClick={closeClick}>
                取消
              </button>
            </>
          )}
          {showResult && (
            <>
              <button className="btn" disabled={revealing} onClick={() => void run(doReveal)}>
                {revealing ? '打开中…' : '打开目录'}
              </button>
              <button className="btn btn-primary" onClick={closeClick}>
                完成
              </button>
            </>
          )}
        </div>
    </DialogShell>
  );
}