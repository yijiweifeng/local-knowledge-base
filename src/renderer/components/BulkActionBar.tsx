/**
 * 底部批量操作栏（设计 1.12，P0-01/P0-05/P0-06）：选中 ≥1、执行中或有终态汇总时
 * 浮出于列表列底部（CSS 绝对定位对齐列表列，见 global.css .bulk-bar）。
 * - 普通/搜索视图：已选 N 条 │ [移入回收站] [添加标签] [移除标签] [导出]；
 * - 回收站视图：已选 N 条 │ [还原所选] [清空回收站…]；
 * - 执行中：按钮禁用，显示 n/N 进度与【取消】（UNCLEAR 10 裁定：执行期间一律显示）；
 * - 终态后：显示结果汇总（成功/跳过/失败 + 逐条原因，可关闭）；
 * - 撤销（0.10.0 批次 3 C27）：lastBulkUndo 存在且 operation 匹配时结果汇总显示「撤销」按钮
 *   + P1 提示文案；点击 → window.confirm 明示影响 → bulkUndo（终态经 bulk:progress 推送，
 *   结果栏显示撤销终态清单、撤销按钮消失——一次性语义）。
 */
import { useMemo } from 'react';
import type { BulkOperation, BulkResult } from '../../shared/types';
import {
  bulkCancelRun,
  bulkExportPdfSelected,
  bulkRestoreSelected,
  bulkTrashSelected,
  bulkUndo,
  cancelBulkPdf,
  computeVisibleIds,
  dismissBulkResult,
  dismissPdfBatchResult,
  emptyTrashWithConfirm,
  openExportDialog,
  openMergeConfirm,
  openTagDialog,
  run,
  useApp
} from '../state/store';
import { kb } from '../api/kb';
import { buildDoneText, buildFailReasonLines } from '../lib/bulk-pdf-plan';
import { undoConfirmText, undoHintText } from '../lib/bulk-undo';
import { buildBulkTrashResultLine } from '../lib/delete-confirm';
// CR-08 通用确认对话框（expert-team-27 it1 v0.37.0——撤销确认模态化）
import { openConfirm } from '../lib/confirm-dialog';

/** 操作类型中文名（进度行与结果汇总共用；0.10.0 C27 增 undo） */
const OPERATION_LABEL: Record<BulkOperation, string> = {
  trash: '移入回收站',
  tag: '打标签',
  restore: '还原',
  export: '导出',
  undo: '撤销'
};

/** 终态结果汇总：计数 + 导出特有信息 + 逐条原因（可关闭，设计 1.12）；撤销按钮与 P1 提示（C27） */
function BulkResultSummary({ result }: { result: BulkResult }): JSX.Element {
  const lastBulkUndo = useApp((s) => s.lastBulkUndo);
  /** 批量还原同名冲突篇数（0.15.0 批次 4 C67，设计 D3③——restore 特有追加行数据源；
   * export exportDir 特有行先例同族落点） */
  const bulkRestoreCollisions = useApp((s) => s.bulkRestoreCollisions);
  /** 批量移入回收站引用披露（0.15.0 批次 4 C68，设计 D6——trash 特有追加行：事后披露
   * 仅 ≤20 路径与取消路径渲染（>20 已事前确认行披露——每路径恰一次） */
  const bulkTrashRefCount = useApp((s) => s.bulkTrashRefCount);
  const bulkTrashPreDisclosed = useApp((s) => s.bulkTrashPreDisclosed);
  const failText = result.failCount > 0 ? ` · 失败 ${result.failCount}` : '';
  const skipText = result.skipCount > 0 ? ` · 跳过 ${result.skipCount}` : '';
  /** 撤销按钮可见条件：记录存在且 operation 匹配（仅最近一次已完成 trash/tag 任务） */
  const undoable = lastBulkUndo !== null && result.operation === lastBulkUndo.operation;
  const hint = undoable ? undoHintText(result) : null;

  /** 撤销点击：确认框明示影响（条数/冲突策略/安全快照提示）→ 确认才执行，取消不执行 */
  const onUndoClick = async (): Promise<void> => {
    if (lastBulkUndo === null) return;
    // CR-08 模态化（expert-team-27 it1）：undoConfirmText 文案零改动迁移
    const ok = await openConfirm({ title: '撤销批量操作', message: undoConfirmText(lastBulkUndo) });
    if (!ok) return;
    void run(async () => {
      await bulkUndo(lastBulkUndo);
    });
  };

  return (
    <div className="bulk-result">
      <div className="bulk-result-head">
        <span className="bulk-result-title">
          {OPERATION_LABEL[result.operation]}：成功 {result.successCount}
          {skipText}
          {failText}
        </span>
        <span className="bulk-result-actions">
          {undoable && (
            <button className="btn btn-sm" onClick={() => void onUndoClick()}>
              撤销
            </button>
          )}
          <button className="btn btn-sm" onClick={() => dismissBulkResult()}>
            关闭
          </button>
        </span>
      </div>
      {hint !== null && <div className="bulk-undo-hint">{hint}</div>}
      {result.operation === 'restore' && bulkRestoreCollisions > 0 && (
        <div className="bulk-result-meta">
          还原的笔记中有 {bulkRestoreCollisions} 篇存在同名笔记，其标题的相关链接将无法自动解析。
        </div>
      )}
      {result.operation === 'trash' && bulkTrashRefCount > 0 && !bulkTrashPreDisclosed && (
        <div className="bulk-result-meta">{buildBulkTrashResultLine(bulkTrashRefCount)}</div>
      )}
      {result.operation === 'export' && result.exportDir !== undefined && (
        <div className="bulk-result-meta">
          输出目录：{result.exportDir}
          {result.mediaCopied !== undefined ? ` · 已复制 ${result.mediaCopied} 个媒体文件` : ''}
          {result.mediaMissingNotes !== undefined && result.mediaMissingNotes > 0
            ? ` · ${result.mediaMissingNotes} 篇缺失媒体（引用保留）`
            : ''}
        </div>
      )}
      {result.issues.length > 0 && (
        <ul className="bulk-result-list">
          {result.issues.map((issue, index) => (
            <li key={`${issue.id}-${index}`}>
              {issue.title !== undefined ? `${issue.title}：` : ''}
              {issue.message}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function BulkActionBar(): JSX.Element {
  const bulkSelectedIds = useApp((s) => s.bulkSelectedIds);
  const bulkProgress = useApp((s) => s.bulkProgress);
  const bulkResult = useApp((s) => s.bulkResult);
  /** C69 批量 PDF 会话态（0.15.0 批次 4 T09，设计 D4④——进度区/终态卡渲染数据源；
   *  非模态汇总条零 mask 零关闭语义——overlayOpen 名单 17 项不变 D4⑥） */
  const pdfBatchRunning = useApp((s) => s.pdfBatchRunning);
  const pdfBatchProgressText = useApp((s) => s.pdfBatchProgressText);
  const pdfBatchResult = useApp((s) => s.pdfBatchResult);
  /** C73 合并任务锁（0.16.0 批次 5 T10，设计 D7①——pdfBatchRunning 族形态；执行期入口禁用） */
  const mergeRunning = useApp((s) => s.mergeRunning);
  const viewTrash = useApp((s) => s.viewTrash);
  const viewTodos = useApp((s) => s.viewTodos);
  const notes = useApp((s) => s.notes);
  const trashNotes = useApp((s) => s.trashNotes);
  const filterType = useApp((s) => s.filterType);
  const filterTag = useApp((s) => s.filterTag);
  const searchHits = useApp((s) => s.searchHits);

  /** 与 ItemList 同口径的可见 id 集（computeVisibleIds 单一来源；批次 5-1 T10 待办视图 → [] 防御同步） */
  const visibleIds = useMemo(
    () => computeVisibleIds({ viewTrash, viewTodos, notes, trashNotes, filterType, filterTag, searchHits }),
    [viewTrash, viewTodos, notes, trashNotes, filterType, filterTag, searchHits]
  );
  /** 「已选 N 条」与操作载荷同口径：选中 ∩ 当前视图可见（设计 1.3（1）） */
  const selectedCount = useMemo(() => {
    const visible = new Set(visibleIds);
    return bulkSelectedIds.filter((id) => visible.has(id)).length;
  }, [bulkSelectedIds, visibleIds]);

  const running = bulkProgress !== null;
  // 浮出条件：选中 ≥1 或执行中或终态汇总未关闭（设计 1.12）；C69 扩展：批量 PDF 运行中/终态卡未关闭
  if (!running && !pdfBatchRunning && selectedCount === 0 && bulkResult === null && pdfBatchResult === null) return <></>;

  const buttonGroup = (
    <>
      <span className="bulk-count">已选 {selectedCount} 条</span>
      {viewTrash ? (
        <>
          <button
            className="btn btn-sm"
            disabled={running || selectedCount === 0}
            onClick={() => void run(bulkRestoreSelected)}
          >
            还原所选
          </button>
          <button className="btn btn-sm btn-danger" disabled={running} onClick={() => void run(emptyTrashWithConfirm)}>
            清空回收站…
          </button>
        </>
      ) : (
        <>
          <button className="btn btn-sm btn-danger" disabled={running} onClick={() => void run(bulkTrashSelected)}>
            移入回收站
          </button>
          <button className="btn btn-sm" disabled={running} onClick={() => openTagDialog('add')}>
            添加标签
          </button>
          <button className="btn btn-sm" disabled={running} onClick={() => openTagDialog('remove')}>
            移除标签
          </button>
          <button className="btn btn-sm" disabled={running} onClick={() => openExportDialog()}>
            导出
          </button>
          {/* C69 批量 PDF 入口（0.15.0 批次 4 T09，设计 D4⑧——「导出」按钮后同族 .btn；
              title 提示定稿；disabled 口径同款 running || selectedCount === 0（C69 追加
              pdfBatchRunning 互斥）；命令面板零新增动作——动作表 33 维持 */}
          <button
            className="btn btn-sm"
            title="将所选笔记批量导出为 PDF 文件到选定目录"
            disabled={running || pdfBatchRunning || selectedCount === 0}
            onClick={() => void run(bulkExportPdfSelected)}
          >
            导出 PDF
          </button>
          {/* C73 合并入口（0.16.0 批次 5 T10，设计 D7①——「导出 PDF」后同族 .btn 追加位；
              title 定稿；disabled = running || pdfBatchRunning || mergeRunning || selectedCount < 2
              口径逐字——回收站视图不接入；命令面板零新增动作——动作表 34 维持零合并增量） */}
          <button
            className="btn btn-sm"
            title="将所选笔记合并为首选中的笔记，源笔记移入回收站（可还原）"
            disabled={running || pdfBatchRunning || mergeRunning || selectedCount < 2}
            onClick={openMergeConfirm}
          >
            合并
          </button>
        </>
      )}
    </>
  );

  return (
    <div className="bulk-bar">
      {running ? (
        <>
          <div className="bulk-bar-buttons">{buttonGroup}</div>
          <div className="bulk-progress">
            <span className="bulk-progress-text">
              {OPERATION_LABEL[bulkProgress.operation]}进行中 {bulkProgress.current}/{bulkProgress.total}
              {bulkProgress.currentItem !== undefined ? ` · ${bulkProgress.currentItem}` : ''}
            </span>
            <button className="btn btn-sm" onClick={() => void run(bulkCancelRun)}>
              取消
            </button>
          </div>
        </>
      ) : pdfBatchRunning ? (
        /* C69 批量 PDF 进度区（非模态——bulk-progress CSS 族复用；【取消】= 篇间检查点置位
           pdfCancelRequested，当前篇完成后终态「已取消：已完成部分保留」C25 纪律） */
        <>
          <div className="bulk-bar-buttons">{buttonGroup}</div>
          <div className="bulk-progress">
            <span className="bulk-progress-text">{pdfBatchProgressText}</span>
            <button className="btn btn-sm" onClick={cancelBulkPdf}>
              取消
            </button>
          </div>
        </>
      ) : bulkResult !== null ? (
        <BulkResultSummary result={bulkResult} />
      ) : pdfBatchResult !== null ? (
        /* C69 终态卡（非模态 bulk-result 族——BackupDialog 终态卡形态族参照：成功/失败计数 +
           失败原因逐条 +【打开目录】bulk:reveal 复用 +【完成】清会话字段；D4⑥ 零 mask 零层序） */
        <div className="bulk-result">
          <div className="bulk-result-head">
            <span className="bulk-result-title">{buildDoneText(pdfBatchResult.okCount, pdfBatchResult.failCount)}</span>
            <span className="bulk-result-actions">
              <button className="btn btn-sm" onClick={() => void run(async () => { await kb.bulkReveal(pdfBatchResult.dir); })}>
                打开目录
              </button>
              <button className="btn btn-sm" onClick={dismissPdfBatchResult}>
                完成
              </button>
            </span>
          </div>
          {pdfBatchResult.failReasons.length > 0 && (
            <ul className="bulk-result-list">
              {buildFailReasonLines(pdfBatchResult.failReasons).map((line, index) => (
                <li key={`pdf-fail-${index}`}>{line}</li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <div className="bulk-bar-buttons">{buttonGroup}</div>
      )}
    </div>
  );
}