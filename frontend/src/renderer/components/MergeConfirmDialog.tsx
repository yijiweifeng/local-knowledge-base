/**
 * C73 合并确认对话框（0.16.0 批次 5 T10，设计 D7⑥——本批唯一新增模态；batch3 冒泡教训
 * 设计期盘点定稿）：modal-mask + modal 家族（--layout-modal-width/btn/btn-primary/--ring——
 * RenameConfirmDialog 同款）。mask 点击 = 取消（任务锁 mergeRunning 期间不关——renameConfirm
 * 同款守卫）；modal 容器 onClick stopPropagation（阻断内嵌冒泡）；**内嵌交互零枚**
 * （内容为静态文本行 + 两按钮 [取消] [确认合并]——无下拉/色板/输入控件；按钮点击不触发 mask）。
 * 文案定稿（PRD 逐字）：标题「合并笔记」/目标行/源笔记行（n = selectedCount − 1 全列——
 * UNCLEAR-14 全列 + modal 内滚动区既有 overflow 语义）/影响行 k>0|k=0 两态/快照行；
 * 层序四处同步：overlayOpen 17→18 + closeTopLayer renameConfirm 之后 tagColorPicker 之前 +
 * shortcuts.test 断言增量 + App.tsx 渲染分支（锁定语义「执行中不关」）。
 */
import { closeMergeConfirm, confirmMergeNotes, run, useApp } from '../state/store';
import { DialogShell } from './DialogShell';

export function MergeConfirmDialog(): JSX.Element | null {
  const plan = useApp((s) => s.mergeConfirm);
  const running = useApp((s) => s.mergeRunning);

  if (plan === null) return null;

  const n = plan.sourceIds.length;
  const sourceList = plan.sourceTitles.map((t) => `《${t}》`).join('');

  return (
    <DialogShell
      id="merge-confirm"
      title="合并笔记"
      dangerConfirm
      onMaskClick={() => { if (!running) closeMergeConfirm(); }}
    >
        <div className="modal-title">合并笔记</div>
        <div className="form-row">
          <div className="form-hint">将所选笔记合并入《{plan.targetTitle}》（首选中的笔记）。</div>
          <div className="form-hint">源笔记（{n} 篇）：{sourceList}</div>
          {plan.refCount > 0 ? (
            <div className="form-hint">合并后，库中 {plan.refCount} 篇笔记对源笔记的引用将改写为《{plan.targetTitle}》。</div>
          ) : (
            <div className="form-hint">库中无笔记引用源笔记，无需改写链接。</div>
          )}
          <div className="form-hint">源笔记将移入回收站（可逐条还原）；正文变更将自动生成版本快照。</div>
        </div>
        <div className="modal-actions">
          <button className="btn" disabled={running} onClick={closeMergeConfirm}>取消</button>
          <button className="btn btn-primary" disabled={running} onClick={() => void run(confirmMergeNotes)}>确认合并</button>
        </div>
    </DialogShell>
  );
}