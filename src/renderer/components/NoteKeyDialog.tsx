/**
 * C106 笔记密钥对话框组件（0.21.0 expert-team-21 易用性专项 iter-1——R1 死入口修复承载件；
 * DESIGN §1.2 三态表单 / §1.3 错误三分类 / §1.6 文案表定稿逐字承接 + system-design §1.2
 * 挂载/busy 锁/成功三面）。
 *
 * 形态三态（mode 消费信号源——lib/note-key-dialog.ts :14 表单态纪律 = 组件本地 useState
 * 条件挂载天然重开净态）：encrypt = 口令双输入 + 不可恢复性披露硬闸 + 边界披露行；unlock =
 * 密钥输入 + 边界/会话披露行（placeholder + autofocus——CaptureWindow/QuickCaptureOverlay
 * 同谱）；decrypt = 密钥复输（明文落盘确认安全姿态显式——DESIGN §1.2 decrypt 结构框零披露行
 * 面，§1.6「三态通用」标注分歧登记 ITERATION-NOTES）。壳 = modal-mask + modal 480px 标准档
 * （零 modal-wide——ClipDialog 宽档变体例外面不适用）+ modal-title + modal-actions 族配方。
 *
 * 任务锁（setNoteKeyBusy 信号源内建纪律——组件零 guard 代码）：busy 期遮罩/Esc 不关
 * （closeNoteKeyDialog :101-104 busy 不关 + tryClose :118-122 busy no-op）；Enter = 提交
 * （输入框惯例）；busy 期按钮文案「加密中…/解锁中…/解密中…」+ 禁用。
 *
 * 错误三分类披露（§1.3 映射表——kind→文案映射单点承载 classifyKeyError）：wrong-passphrase/
 * VALIDATION「密钥不正确」→ 近场 form-hint-error「密钥不正确，请重新输入。」输入保留；
 * corrupt/INTERNAL「密文数据损坏」→「密文数据损坏，无法解密。」（零重试语义）；
 * unsupported-version/INTERNAL「不支持的加密版本」→「不支持的加密版本。」；其他（IO 类/
 * VALIDATION 残余词族——再加密拒绝/明文拒绝/空密钥）→ statusMessage 分类披露（messageOf
 * 中文既有消息族同纪律）。失败零写面——密文文件零触达零半成品落盘（batch4 §5.5）。
 *
 * 成功三面（system-design §1.2 :77——既有链零新增）：encrypt = 关框 + statusMessage
 * 「已加密，已排除出思源同步范围」+ badge-enc 经 watcher kb:changed 泵即时呈现（listAll
 * 占位刷新——零 refreshNotes 调用面）；unlock = 关框 + selectNote 重试联动（会话密钥已注册
 * → toNoteWithCrypto 透明解密可达——§1.4 单点承载）；decrypt = 关框 + statusMessage
 * 「已解密，笔记恢复为明文存储」（徽标消失经 watcher 泵同链）。
 *
 * 入口四路（OQ9——DESIGN §1.1 四路表）：① palette note.encrypt（commands.ts :387-398 既有
 * 零改动——死入口修复 = 本组件）② 动作行双态按钮（ViewerEditor 锁定/解锁邻位）③ selectNote
 * 错误路由 unlock 自动触发（store.ts §1.4 增量）④ viewer-meta badge-enc 邻位 [解密] btn-sm。
 * 零自建 window Esc 监听（closeTopLayer noteKeyDialog 层——importDialog → clipDialog →
 * noteKeyDialog → lightbox 序表既有，DESIGN §11）。
 */
import { useCallback, useState } from 'react';
import { kb, KbError } from '../api/kb';
import { run, selectNote, store } from '../state/store';
import { closeNoteKeyDialog, setNoteKeyBusy, useNoteKeyDialogState } from '../lib/note-key-dialog';
import { DialogShell } from './DialogShell';

/** 错误三分类近场文案映射（§1.3 表单点承载——主侧 NoteCryptoError kind→code + 中文 message
 *  词族判别；null = 非三分类 → 调用方落 statusMessage 分类披露） */
function classifyKeyError(err: unknown): string | null {
  if (err instanceof KbError) {
    if (err.code === 'VALIDATION' && err.message.includes('密钥不正确')) return '密钥不正确，请重新输入。';
    if (err.code === 'INTERNAL' && err.message.includes('密文数据损坏')) return '密文数据损坏，无法解密。';
    if (err.code === 'INTERNAL' && err.message.includes('不支持的加密版本')) return '不支持的加密版本。';
  }
  return null;
}

export function NoteKeyDialog(): JSX.Element | null {
  const dlg = useNoteKeyDialogState();
  // 表单态 = 组件本地（条件挂载天然重开净态——信号源 :14 头注纪律；Esc/取消 = 清空密钥输入
  // 安全卫生零残留——batch4 附录 C-12 分立裁定：卸载天然达成零显式清理）
  const [passphrase, setPassphrase] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errorText, setErrorText] = useState('');

  // 提交闸：空口令不提交（主侧「密钥不能为空」VALIDATION 前置拦截）；encrypt 态确认复输
  // 不一致不提交（mismatch 近场文案设计师线零定稿——零虚构纪律，禁用态 = 诚实最小信号，
  // 登记 ITERATION-NOTES）
  const canSubmit = passphrase.trim().length > 0 && (dlg.mode !== 'encrypt' || confirm === passphrase);

  const submit = useCallback(async (): Promise<void> => {
    if (!canSubmit) return;
    setErrorText('');
    setNoteKeyBusy(true);
    const mode = dlg.mode;
    const noteId = dlg.noteId;
    try {
      if (mode === 'encrypt') {
        // 密钥材料原值传输面（零 trim——crypto 材料完整性；空闸仅 trim 判别；传输面即弃
        // 零持久 §5.2 纪律）→ 会话密钥注册（主侧 :1418——加密后本会话仍可读）
        await kb.noteEncrypt(noteId, passphrase);
        store.set({ statusMessage: { kind: 'info', text: '已加密，已排除出思源同步范围' } });
      } else if (mode === 'unlock') {
        // mode 缺省 'unlock'（文件保持密文；会话密钥注册——正文经 note:read 重读透明解密可达）
        await kb.noteDecrypt(noteId, passphrase);
      } else {
        // 文件级解密落盘（明文原始字节还原零内容丢失 + 会话密钥删除——明文态零驻留）
        await kb.noteDecrypt(noteId, passphrase, 'decrypt');
        store.set({ statusMessage: { kind: 'info', text: '已解密，笔记恢复为明文存储' } });
      }
      setNoteKeyBusy(false); // 解锁先于关框（ClipDialog finish 同款纪律——closeNoteKeyDialog busy 内部 no-op 承接）
      closeNoteKeyDialog();
      if (mode === 'unlock') {
        // unlock 成功重试联动（system-design §1.4——selectNote 重入：会话密钥已注册 →
        // 透明解密可达；关框先于此——选择态零变更纪律由路由分支承载，重试单点承载于此；
        // 失败落状态栏经 run 既有链）
        void run(() => selectNote(noteId));
      }
    } catch (err) {
      // 三分类近场 vs 状态栏分类披露（§1.3 映射表——输入保留零清空；失败零写面纪律）
      const near = classifyKeyError(err);
      if (near !== null) setErrorText(near);
      else store.set({ statusMessage: { kind: 'error', text: err instanceof Error ? err.message : String(err) } });
      setNoteKeyBusy(false);
    }
  }, [canSubmit, dlg.mode, dlg.noteId, passphrase]);

  // 早退置于全部 hooks 之后（hooks 规则——ClipDialog :193-194 同款纪律；App 条件挂载双闸）
  if (!dlg.open) return null;

  // 三态文案规格（§1.2 结构框 + §1.6 文案表逐字——标题/说明/主按钮/busy 文案单点承载）
  const spec =
    dlg.mode === 'encrypt'
      ? { title: '加密笔记', hint: '整篇笔记将被加密为密文存储。', primary: '加密', busy: '加密中…' }
      : dlg.mode === 'unlock'
        ? { title: '笔记已加密', hint: '笔记已加密——输入密钥解锁（本会话有效）', primary: '解锁', busy: '解锁中…' }
        : { title: '解密笔记', hint: '解密后笔记将以明文保存。', primary: '解密', busy: '解密中…' };

  return (
    <DialogShell id="note-key-dialog" title={spec.title} onMaskClick={() => closeNoteKeyDialog()}>
      {/* 遮罩点击 = 取消语义（任务锁期不关——closeNoteKeyDialog busy 内部 no-op 组件零 guard
          代码，system-design §1.2 信号源内建纪律承接） */}
        <div className="modal-title">{spec.title}</div>

        <div className="form-row">
          <div className="form-hint">{spec.hint}</div>
        </div>

        {dlg.mode === 'encrypt' ? (
          <>
            <div className="form-row">
              <label className="form-label" htmlFor="note-key-pass-input">
                口令
              </label>
              <input
                id="note-key-pass-input"
                className="editor-input"
                type="password"
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
                placeholder="设置一个口令"
                disabled={dlg.busy}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void submit(); // Enter = 提交（§1.2 任务锁段——输入框惯例）
                }}
                data-autofocus
              />
            </div>
            <div className="form-row">
              <label className="form-label" htmlFor="note-key-confirm-input">
                确认口令
              </label>
              <input
                id="note-key-confirm-input"
                className="editor-input"
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="再次输入口令"
                disabled={dlg.busy}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void submit();
                }}
              />
            </div>
          </>
        ) : (
          <div className="form-row">
            <label className="form-label" htmlFor="note-key-secret-input">
              密钥
            </label>
            <input
              id="note-key-secret-input"
              className="editor-input"
              type="password"
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              placeholder={dlg.mode === 'unlock' ? '输入加密时设置的密钥' : '再次输入密钥'}
              disabled={dlg.busy}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void submit();
              }}
              data-autofocus
            />
          </div>
        )}

        {errorText.length > 0 && (
          <div className="form-row">
            <div className="form-hint form-hint-error">{errorText}</div>
          </div>
        )}

        {dlg.mode === 'encrypt' && (
          <div className="form-row">
            {/* 不可恢复性披露硬闸常驻（§1.2——零后门词族逐字；「micro」标注 = micro 类不存在，
                ClipDialog 常驻披露 form-hint 同谱登记 ITERATION-NOTES；口令强度披露词族零定稿
                文案——零虚构纪律缺口登记） */}
            <div className="form-hint">密钥丢失将无法恢复此笔记。</div>
          </div>
        )}
        {dlg.mode !== 'decrypt' && (
          <div className="form-row">
            {/* 边界披露行（§1.6 文案表逐字——encrypt/unlock 两态常驻；decrypt 态零披露行面 =
                §1.2 decrypt 结构框承接，「三态通用」标注分歧登记） */}
            <div className="form-hint">加密笔记将排除出思源同步范围；密文对外部工具与 MCP 不可读。</div>
          </div>
        )}
        {dlg.mode === 'unlock' && (
          <div className="form-row">
            {/* 会话披露行（主案 = 会话内存——safeStorage 变体升级路径 batch 4+ ADR-007 候选
                登记，本轮零面） */}
            <div className="form-hint">密钥仅用于本次会话解密，不写入磁盘；应用重启后需重新输入。</div>
          </div>
        )}

        <div className="modal-actions">
          <button className="btn" disabled={dlg.busy} onClick={() => closeNoteKeyDialog()}>
            取消
          </button>
          <button className="btn btn-primary" disabled={dlg.busy || !canSubmit} onClick={() => void submit()}>
            {dlg.busy ? spec.busy : spec.primary}
          </button>
        </div>
    </DialogShell>
  );
}