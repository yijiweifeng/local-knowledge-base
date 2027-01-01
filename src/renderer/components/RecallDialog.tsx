/**
 * RecallDialog：回顾面板模态（expert-team-25 it2 v0.32.0——design §2/§4；对标 flomo
 * 随机回顾 / Readwise Daily Review「当天在历史上」）。两段列表：当天在历史上（往年同月
 * 同日，最近年份优先）+ 随机回顾 6 篇（换一批重抽，排除当天段 id 防双显）；行点击 =
 * selectNote 跳转 + 关框（GraphView 单击跳转同口径 void run(() => selectNote(id))）。
 *
 * 骨架 = modal-mask/modal 家族（UnsavedChangesDialog 先例）；零自建 window Esc 监听
 * （共享约定——Esc 经 closeTopLayer recallDialog 层）；零任务锁（纯浏览面即关）。
 * 数据面 = lib/recall buildRecallSets 纯函数 + 组件本地 state（重开净态——clipDialog
 * 表单态同族心智）；开合态 = lib/recall-dialog 信号源（App 挂载条件同源）。
 * a11y：家族对话框先例零 role 声明（一致性优先）；行 = 原生 button 键盘可达。
 */
import { useEffect, useState } from 'react';
import { closeRecallDialog, useRecallDialogState } from '../lib/recall-dialog';
import { buildRecallSets, type RecallSets } from '../lib/recall';
import { run, selectNote, useApp } from '../state/store';
import { DialogShell } from './DialogShell';

const EMPTY_SETS: RecallSets = { onThisDay: [], random: [] };

export function RecallDialog(): JSX.Element | null {
  const { open } = useRecallDialogState();
  const notes = useApp((s) => s.notes);
  const [sets, setSets] = useState<RecallSets>(EMPTY_SETS);

  // 开框/笔记变更 → 重算两段（本地 Date = 调用方历面；random 缺省 Math.random——换一批重抽）
  useEffect(() => {
    if (open) setSets(buildRecallSets(notes, new Date()));
  }, [open, notes]);

  if (!open) return null;

  /** 换一批：同量重抽（当天段历面不变恒重算——零副作用纯函数） */
  const reroll = (): void => {
    setSets(buildRecallSets(notes, new Date()));
  };

  /** 行点击：跳转阅读区 + 关框（selectNote 单一入口——最近访问联动预期内） */
  const pick = (id: string): void => {
    void run(() => selectNote(id));
    closeRecallDialog();
  };

  const renderList = (items: typeof sets.onThisDay, withYear: boolean): JSX.Element => (
    <div className="recall-list">
      {items.map((n) => (
        <button key={n.meta.id} className="recall-item" onClick={() => pick(n.meta.id)}>
          <span className="recall-item-title">{n.meta.title}</span>
          {withYear && <span className="recall-year">{n.meta.createdAt.slice(0, 4)}</span>}
        </button>
      ))}
    </div>
  );

  return (
    <DialogShell id="recall-dialog" title="回顾面板">
        <div className="modal-title">回顾面板</div>
        {notes.length === 0 ? (
          <p className="form-hint">暂无笔记可回顾。</p>
        ) : (
          <>
            <div className="recall-section">
              <div className="recall-section-title">
                当天在历史上{sets.onThisDay.length > 0 ? `（${sets.onThisDay.length}）` : ''}
              </div>
              {sets.onThisDay.length === 0 ? (
                <div className="form-hint">没有往年今天的笔记。</div>
              ) : (
                renderList(sets.onThisDay, true)
              )}
            </div>
            <div className="recall-section">
              <div className="recall-section-head">
                <span className="recall-section-title">随机回顾</span>
                <button className="btn btn-sm" onClick={reroll}>
                  换一批
                </button>
              </div>
              {sets.random.length === 0 ? (
                <div className="form-hint">没有可随机抽取的笔记。</div>
              ) : (
                renderList(sets.random, false)
              )}
            </div>
          </>
        )}
    </DialogShell>
  );
}