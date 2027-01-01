/**
 * C96 替换选区确认框（0.19.0 批 3 iter-3；DESIGN §3.4——落地②显式确认硬闸 EARS 承载）。
 * aiReplaceConfirm = renameConfirm 同形 modal 家族（modal-mask + modal + modal-title +
 * form-row + modal-actions；RenameConfirmDialog.tsx:32-93 先例逐字承用）；App.tsx 挂载
 * （模态族挂载位惯例）；overlayOpen 名单第 19 项 + closeTopLayer 确认框族相邻插位
 * （mergeConfirm 之后 tagColorPicker 之前——DESIGN §11 四处同步）。
 *
 * 结构与文案（DESIGN §3.4/§3.7 定稿表逐字）：
 * - modal-title「替换选区」；
 * - form-hint 影响说明：阅读区面「将用 AI 结果替换原文中选中的 {N} 个字。此操作直接写入
 *   笔记，请确认。」/ 编辑区面变体「将替换草稿中选中的 {N} 个字，保存后生效。」
 *   （{N} = 选区文本码点数 Array.from 口径——「个字」计数登记）；
 * - 双摘录块（bg-alt 容器 + max 2 行 clamp——「所见即所换」对照；原文/结果微标签施工轮
 *   文案登记：DESIGN 结构未载标签，对照可辨性承载）；
 * - modal-actions [取消] btn（缺省焦点位——Esc = 取消语义 renameConfirm 同款）｜
 *   [替换选区] btn-primary 右置（确认框内用户已选定动作即 primary——先例逐字承用）。
 *
 * 任务锁（renameConfirm running 同纪律）：写入运行中 = 按钮禁用「替换中…」+ 遮罩/Esc
 * 不关（closeReplaceConfirm running 内部 no-op；closeTopLayer 层消费语义同口径）。
 *
 * 写入语义分面（DESIGN §3.5——登记附录 C-12）：
 * - 阅读区面 = 即时写路径：fresh 读取（kb.readNote mtime 乐观锁基准）+ 选区文本首次
 *   出现精确匹配定位（indexOf——渲染文本面 vs 源 body 口径差诚实登记：跨 Markdown
 *   格式选区定位失败降级披露不丢诚实）+ note:update 乐观锁 + refreshNotes；
 * - 编辑区面 = 草稿手术：MarkdownEditor 注册处理器（registerEditorSelectionReplace——
 *   textarea selectionStart/End 活体读取 + 快照等值漂移守卫 + applySelectionResult
 *   slice 合成纯函数消费——不自动保存，用户经既有保存链决策；draft-guard 脏检查覆盖）。
 *
 * 终态三分支：成功 = 状态栏「已替换选中内容」+ 关框 + 关卡（落地 → 菜单关）；定位
 * 失败/选区漂移 = 降级披露「原文已变化，未找到选中内容」+ 卡错误态（不强替换——诚实
 * 纪律，markSelectionLandingFailed）；CONFLICT/网络族 = 状态栏中文披露（run 族 messageOf
 * 口径）+ 关框（卡结果态存续——用户可再发起）。
 *
 * 层序：closeTopLayer aiReplaceConfirm 层（信号源 tryCloseAiReplaceConfirm 消费——
 * C-19 模块级信号源裁定承接）；零自建 window Esc 监听（共享约定）。
 */
import { kb } from '../api/kb';
import { refreshNotes, store } from '../state/store';
import {
  closeReplaceConfirm,
  closeSelectionAi,
  getEditorSelectionReplaceHandler,
  markSelectionLandingFailed,
  setReplaceRunning,
  useAiReplaceConfirmState,
  useSelectionAiState
} from '../lib/selection-ai';
import { DialogShell } from './DialogShell';

/** 定位失败降级披露文案（DESIGN §3.7 定稿表逐字） */
const LOCATE_FAILED_MESSAGE = '原文已变化，未找到选中内容';

export function AiReplaceConfirmDialog(): JSX.Element | null {
  const replace = useAiReplaceConfirmState();
  const state = useSelectionAiState();
  if (!replace.open) return null;

  const running = replace.running;
  const isEditor = state.scope === 'editor';
  const charCount = Array.from(state.selectionText).length; // {N} 个字 = 码点口径

  /** 终态关框（任务锁解除先于关闭——closeReplaceConfirm running 内部 no-op 语义承接） */
  const finish = (): void => {
    setReplaceRunning(false);
    closeReplaceConfirm();
  };

  /** 确认替换（写入编排——分面语义见头注；终态三分支） */
  const confirmReplace = (): void => {
    void (async () => {
      setReplaceRunning(true);
      try {
        if (isEditor) {
          // 编辑区面：草稿手术处理器（MarkdownEditor 挂载注册——活体选区 + 漂移守卫）
          const handler = getEditorSelectionReplaceHandler();
          const ok = handler !== null ? await handler(state.resultText) : false;
          if (!ok) {
            markSelectionLandingFailed(LOCATE_FAILED_MESSAGE); // 选区漂移 → 卡错误态（不强替换）
            finish();
            return;
          }
        } else {
          // 阅读区面：fresh 读取 + 首次出现精确匹配定位 + 乐观锁更新
          const fresh = await kb.readNote(state.noteId);
          const idx = fresh.note.body.indexOf(state.selectionText);
          if (idx < 0) {
            markSelectionLandingFailed(LOCATE_FAILED_MESSAGE); // 原文已被用户改动——诚实降级
            finish();
            return;
          }
          const nextBody =
            fresh.note.body.slice(0, idx) + state.resultText + fresh.note.body.slice(idx + state.selectionText.length);
          await kb.updateNote(state.noteId, { ...fresh.note, body: nextBody }, fresh.mtimeMs);
          await refreshNotes();
        }
        store.set({ statusMessage: { kind: 'info', text: '已替换选中内容' } });
        finish();
        closeSelectionAi(); // 落地 → 菜单关（DESIGN §3.2 状态机落地态）
      } catch (err) {
        // CONFLICT/网络族——状态栏中文披露（既有族）+ 关框（卡结果态存续可再发起）
        store.set({ statusMessage: { kind: 'error', text: err instanceof Error ? err.message : String(err) } });
        finish();
      }
    })();
  };

  return (
    <DialogShell
      id="ai-replace-confirm"
      title="替换选区"
      dangerConfirm
      onMaskClick={() => {
        if (!running) finish(); // 遮罩点击 = 取消语义（任务锁期不关——renameConfirm 同款）
      }}
    >
        <div className="modal-title">替换选区</div>
        <div className="form-row">
          <div className="form-hint">
            {isEditor
              ? `将替换草稿中选中的 ${charCount} 个字，保存后生效。`
              : `将用 AI 结果替换原文中选中的 ${charCount} 个字。此操作直接写入笔记，请确认。`}
          </div>
          {/* 双摘录块（「所见即所换」对照——bg-alt 容器 max 2 行 clamp；被替换内容可见） */}
          <div className="ai-replace-excerpts">
            <div className="ai-replace-excerpt-label">原文</div>
            <div className="ai-replace-excerpt">{state.selectionText}</div>
            <div className="ai-replace-excerpt-label">结果</div>
            <div className="ai-replace-excerpt">{state.resultText}</div>
          </div>
        </div>
        <div className="modal-actions">
          <button className="btn" disabled={running} onClick={finish}>
            取消
          </button>
          <button className="btn btn-primary" disabled={running} onClick={confirmReplace}>
            {running ? '替换中…' : '替换选区'}
          </button>
        </div>
    </DialogShell>
  );
}