/**
 * C43 重命名确认框（0.13.0 批次 5-2 T10，D1 编排——OQ1 已批准）：模态（modal-mask + modal
 * 家族 --layout-modal-width）。MarkdownEditor doSave 标题变更检测触发（有引用才弹——零引用
 * 零弹窗零回归）；提示「另有 {n} 篇笔记引用了 [[旧标题]]。」（文案定稿，n = refIds.length，
 * 自引用在场时含本篇——UNCLEAR-1 文案微瑕定稿优先）；重名警示行（C01 歧义不建链口径如实
 * 披露，不阻断执行——用户自决）；P1 引用清单（refIds → store.notes 标题映射，可滚动
 * max-height token）；三按钮视觉序 [取消] [仅改标题] [同步更新引用]（btn-primary 右置——
 * PRD 线框同款）。
 * 状态机：confirming（三按钮可用）→ running（renameRefsRunning 任务锁：按钮禁用 + Esc/遮罩
 * 不关——closeTagManageDialog 先例）→ result（「引用更新完成：成功 {n} 篇 · 失败 {m} 篇」+
 * 失败逐条 id/标题/原因 + 「关闭」按钮——C40 结果面板先例）；关闭 → 清
 * renameConfirm/renameRefsResult。层序：overlayOpen 名单 17 项 + closeTopLayer renameConfirm
 * 层（tagsManage 之后、焦点模式之前——D6/§8 终态序表）。
 */
import { closeRenameConfirm, confirmRenameWithRefs, titleOnlyRename, useApp } from '../state/store';
import { DialogShell } from './DialogShell';

export function RenameConfirmDialog(): JSX.Element | null {
  const confirm = useApp((s) => s.renameConfirm);
  const running = useApp((s) => s.renameRefsRunning);
  const result = useApp((s) => s.renameRefsResult);
  const notes = useApp((s) => s.notes);

  if (confirm === null) return null;

  const n = confirm.refIds.length;
  /** P1 引用清单：refIds → 标题映射（陈旧 id 防御式降级显示 id；可滚动 max-height token） */
  const refTitles = confirm.refIds.map((id) => {
    const found = notes.find((note) => note.meta.id === id);
    return { id, title: found?.meta.title ?? id };
  });

  return (
    <DialogShell
      id="rename-confirm"
      title="重命名笔记"
      dangerConfirm
      onMaskClick={() => { if (!running) closeRenameConfirm(); }}
    >
        <div className="modal-title">重命名笔记</div>

        {result === null && (
          <>
            <div className="form-row">
              <div className="form-hint">另有 {n} 篇笔记引用了 [[{confirm.oldTitle}]]。</div>
              {confirm.duplicateTitle && (
                <div className="form-hint form-hint-error">
                  库中已存在同名笔记，更新后相关链接将无法自动解析。
                </div>
              )}
              {/* P1 引用清单（可滚动；与 refIds 同源零 IPC） */}
              <div className="rename-ref-list">
                {refTitles.map((item) => (
                  <div key={item.id} className="rename-ref-item" title={item.id}>
                    {item.title}
                  </div>
                ))}
              </div>
            </div>
            <div className="modal-actions">
              <button className="btn" disabled={running} onClick={closeRenameConfirm}>取消</button>
              <button className="btn" disabled={running} onClick={() => void titleOnlyRename()}>仅改标题</button>
              <button
                className="btn btn-primary"
                disabled={running}
                onClick={() => void confirmRenameWithRefs()}
              >
                {running ? '同步中…' : '同步更新引用'}
              </button>
            </div>
          </>
        )}

        {result !== null && (
          <>
            {/* 终态结果面板（C40 结果面板先例）：成功/失败计数 + 失败逐条 id/标题/原因 */}
            <div className="form-row">
              <div className="form-hint">
                引用更新完成：成功 {result.successCount} 篇 · 失败 {result.failCount} 篇
              </div>
              {result.issues.length > 0 && (
                <ul className="rename-ref-issues">
                  {result.issues.map((issue) => (
                    <li key={issue.id}>
                      {issue.title !== undefined ? `${issue.title}（${issue.id}）` : issue.id}：{issue.message}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="modal-actions">
              <button className="btn btn-primary" disabled={running} onClick={closeRenameConfirm}>关闭</button>
            </div>
          </>
        )}
    </DialogShell>
  );
}