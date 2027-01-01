/**
 * C39 未保存更改确认框（50 迭代计划批次 1 T07，设计 1.10.3）：模态（modal-mask + modal 家族，
 * --layout-modal-width）。标题「有未保存的更改」；提示「当前笔记的修改尚未保存。」；
 * 三按钮按视觉序 [取消] [放弃更改] [保存并继续]（PRD 线框同款；「保存并继续」btn-primary，
 * 文案定稿逐字）。框自身 Esc = 「取消」（closeTopLayer unsavedChanges 层先于编辑态层命中）。
 *
 * 三意图编排（D3）：
 * - 保存并继续 → commitDraft(editorDraft)：failed → 不执行原意图、留编辑态（错误已在状态栏）；
 *   saved/discarded → 关框 → 执行原意图（select → selectNote(targetId)；cancelEditing → editing:false；
 *   delete → deleteSelected()）；
 * - 放弃更改 → 先清 editorDraft 镜像（解除守卫自锁——否则 selectNote 守卫对同一脏状态无限弹窗）
 *   → 关框 → 执行原意图（丢弃语义 = 现状行为）；
 * - 取消 / 框自身 Esc → 仅关框，留编辑态什么都不做。
 * C75 退出意图扩展（0.16.0 批次 5 T08，设计 D5⑤——'quit' 只增）：意图映射三按钮文案
 * [取消] [放弃并退出] [保存并退出]（btn-primary = 保存并退出——视觉序 C39 先例；既有三意图
 * 文案逐字零回归）；标题「有未保存的更改」/提示「当前笔记的修改尚未保存。」复用；
 * 终态编排：保存并退出 saved → 应答 allow=true 退出 / failed → 应答 allow=false 留应用
 * （状态栏既有错误消息 C39 failed 口径同款）；放弃并退出 → 先清 editorDraft 镜像（解除守卫
 * 自锁 C39 口径同款）→ 应答 allow=true；取消/Esc → 应答 allow=false（closeUnsavedChanges
 * quit 分支幂等防双答）。任务锁 busy 同款；overlayOpen 名单 17 项零增量（复用 unsavedChanges 层）。
 * 任务锁：commitDraft 执行期间禁用三按钮（防重复提交；无后台任务 await 即终态——比 backupDialog
 * 锁定简单，设计登记说明；busy 为组件本地态不入 store——设计字段清单外零新增）。
 * 零落盘（确认框为渲染层）；不改既有保存通道与 mtime 乐观锁语义。
 */
import { useState } from 'react';
import { closeUnsavedChanges, commitDraft, deleteSelected, respondQuitHandshake, run, selectNote, store, useApp, type UnsavedPendingIntent } from '../state/store';
import { DialogShell } from './DialogShell';

export function UnsavedChangesDialog(): JSX.Element | null {
  const open = useApp((s) => s.unsavedChangesOpen);
  const intent = useApp((s) => s.unsavedPendingIntent);
  const draft = useApp((s) => s.editorDraft);
  const [busy, setBusy] = useState(false);

  if (!open || intent === null) return null;

  /** 关框后执行原意图（三意图编排 + C75 quit 分支；调用前框已关闭） */
  const executeIntent = (target: UnsavedPendingIntent): void => {
    if (target.kind === 'select') {
      const targetId = target.targetId;
      void run(() => selectNote(targetId));
    } else if (target.kind === 'cancelEditing') {
      store.set({ editing: false });
    } else if (target.kind === 'quit') {
      // C75：退出路径——应答已在终态编排完成（saved/放弃 → allow=true 经 respondQuitHandshake），
      // 本分支零动作（窗口关闭由 main 侧重入放行——executeIntent 语义让位应答通道）
    } else {
      void run(deleteSelected);
    }
  };

  /** C75 三按钮文案按意图映射（D5⑤：既有三意图逐字零回归；quit → 退出族定稿） */
  const isQuit = intent.kind === 'quit';
  const discardLabel = isQuit ? '放弃并退出' : '放弃更改';
  const saveLabel = isQuit ? '保存并退出' : '保存并继续';

  /** 保存并继续：commitDraft 终态编排（failed 不执行原意图） */
  const onSaveAndContinue = async (): Promise<void> => {
    if (busy) return;
    if (draft === null) {
      // 防御：无镜像（理论上不可达——确认框仅脏路径打开）直接按非脏执行原意图
      closeUnsavedChanges();
      executeIntent(intent);
      return;
    }
    setBusy(true);
    try {
      const outcome = await commitDraft(draft);
      if (outcome === 'failed') {
        // 不执行原意图、留编辑态（错误已在状态栏 C39 口径同款）；C75 quit：应答 allow=false 保持窗口
        if (intent.kind === 'quit') respondQuitHandshake(false);
        return;
      }
      const pending = intent;
      if (pending.kind === 'quit') respondQuitHandshake(true); // saved → 放行退出（先应答后关框——幂等防双答）
      closeUnsavedChanges();
      executeIntent(pending);
    } finally {
      setBusy(false);
    }
  };

  /** 放弃更改/放弃并退出：先清镜像解除守卫自锁（D3/C39 口径同款）→ 关框 → 执行原意图 */
  const onDiscard = (): void => {
    if (busy) return;
    store.set({ editorDraft: null });
    const pending = intent;
    if (pending.kind === 'quit') respondQuitHandshake(true); // 放弃 → 放行退出（重开无变更——镜像已清）
    closeUnsavedChanges();
    executeIntent(pending);
  };

  /** 取消（或框自身 Esc 经 closeTopLayer）：仅关框，留编辑态什么都不做 */
  const onCancel = (): void => {
    if (busy) return;
    closeUnsavedChanges();
  };

  return (
    <DialogShell id="unsaved-changes" title="有未保存的更改" dangerConfirm>
        <div className="modal-title">有未保存的更改</div>
        <p className="form-hint unsaved-hint">当前笔记的修改尚未保存。</p>
        <div className="modal-actions">
          <button className="btn" disabled={busy} onClick={onCancel}>取消</button>
          <button className="btn" disabled={busy} onClick={onDiscard}>{discardLabel}</button>
          <button className="btn btn-primary" disabled={busy} onClick={() => void onSaveAndContinue()}>{saveLabel}</button>
        </div>
    </DialogShell>
  );
}