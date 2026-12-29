/**
 * CR-08 通用确认对话框组件（expert-team-27 it1 v0.37.0）：modal-mask + modal 家族既有形态
 * （RenameConfirmDialog 先例）；message 多行经 .confirm-message white-space:pre-line 承接
 * （原 window.confirm \n 文案零改动迁移——文案单点纪律 lib/* 纯函数源不变）；
 * 遮罩点击/Esc（closeTopLayer 层首）= 取消；danger 态确认钮 btn-danger（SettingsDialog
 * 清空回收站先例同款）。role="dialog" aria-modal 语义自本对话框起（CR-11 面首批承接）。
 */
import { resolveConfirm, useConfirmDialogState } from '../lib/confirm-dialog';

export function ConfirmDialog(): JSX.Element | null {
  const state = useConfirmDialogState();
  if (!state.open) return null;

  return (
    <div className="modal-mask" onClick={() => resolveConfirm(false)}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={state.title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-title">{state.title}</div>
        <div className="form-row">
          <div className="form-hint confirm-message">{state.message}</div>
        </div>
        <div className="modal-actions">
          <button className="btn" autoFocus onClick={() => resolveConfirm(false)}>
            {state.cancelText}
          </button>
          <button
            className={state.danger ? 'btn btn-danger' : 'btn btn-primary'}
            onClick={() => resolveConfirm(true)}
          >
            {state.confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}