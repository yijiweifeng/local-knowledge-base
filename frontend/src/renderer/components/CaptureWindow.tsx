/**
 * C102 全局收集窗模式组件（0.19.0 批 3 iter-5——system-design §5.3；App.tsx ?mode=capture
 * 分支挂载：独立次级窗口渲染面——同进程同 bundle 同 preload 复用，零构建链改动）：
 * 单输入 textarea（autofocus 重开净态——QuickCaptureOverlay :19-23 先例）+ Enter 提交
 * （任务书 §3 钉死；Shift+Enter 换行 = textarea 多行能力保留施工裁定登记）+ Esc 关窗
 * （自有 keydown 面——独立窗口零主窗 shortcut-table 触达；关闭 = destroy 未提交输入即弃
 * §5.5 会话态边界诚实登记）+ 状态披露行三态（默认「收集内容将追加到收件箱笔记 · Enter
 * 收集」——批 4 iter-1g D2#3 affordance 微行：默认文案追加 Enter 提示，buttonCount=0
 * 结构下文本通道承载提交语义，双通道纪律/成功「已收集」/失败「收集失败，输入已保留：
 * {原因中文}」——DESIGN §5.5 文案表定稿面；role=status aria-live=polite——DESIGN §5.7
 * a11y 双通道）。
 * 提交 = store.captureFragment 既有动作直用（C44 同函数 store.ts:1137——收件箱幂等追加
 * EARS 兑现；false → 输入保留红线 :5-6 先例同口径 + 原因经 store.statusMessage 同源透传
 * ——captureFragment 错误面同步置位后 return false，读取时序确定）；空内容 Enter no-op
 * 零副作用（trim 空守卫前置——C44 captureLine null 同族 DESIGN §5.4 边界维）。
 * 零旁路裁定（「打开主窗口」旁路 = 零——Tray 菜单「显示主窗口」承载主窗唤回，收集窗极简）。
 * 零持久化：输入草稿 = 会话态组件 state（关窗即弃——§5.5）；数据一致性 = watcher 既有泵
 * （收集窗写收件箱 → vault-watcher → kb:changed → 主窗 refreshNotes 自动回流——零新面；
 * 收集窗自身零笔记列表展示——纯输入面）。捕获条目格式面 = lib/capture-inbox 纯函数子集
 * （C44 同源 oracle——测试契约 10 例承载）。
 */
import { useEffect, useRef, useState } from 'react';
import { captureFragment, store } from '../state/store';

type CaptureStatus = { kind: 'ok' | 'err'; text: string } | null;

export function CaptureWindow(): JSX.Element {
  const [text, setText] = useState('');
  const [status, setStatus] = useState<CaptureStatus>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // 重开净态（挂载 = 打开——QuickCaptureOverlay :19-23 同纪律）+ autofocus（零摩擦捕获 DESIGN §5.2）
  useEffect(() => {
    setText('');
    inputRef.current?.focus();
  }, []);

  // Esc 关窗（自有 keydown 面——独立窗口自管：主窗 shortcut-table/closeTopLayer 层序零触达；
  // 「输入态 Esc 放行」注册表口径不适用——独立窗口自管；window.close → close = destroy
  // 未提交输入即弃——§5.5 会话态边界诚实登记）
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        e.preventDefault();
        window.close();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  const submit = (): void => {
    if (text.trim().length === 0) return; // 空内容 no-op 零副作用（C44 trim 空同族——DESIGN §5.4 边界维）
    void captureFragment(text).then((captured) => {
      if (captured) {
        setText(''); // 成功清空保持焦点（连续录入心智 UNCLEAR-5——QuickCaptureOverlay :29-33 先例同纪律）
        setStatus({ kind: 'ok', text: '已收集' });
        inputRef.current?.focus();
      } else {
        // 失败输入保留红线（:5-6 先例同口径——输入零改动）；原因中文经 store.statusMessage
        // 同源透传（captureFragment 错误面同步置位——messageOf 词族；防御回落固定文案）
        const message = store.getSnapshot().statusMessage;
        setStatus({
          kind: 'err',
          text: message !== null ? `收集失败，输入已保留：${message.text}` : '收集失败，输入已保留'
        });
      }
    });
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>): void => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault(); // Enter 提交（任务书 §3 钉死——Shift+Enter 换行 = textarea 多行能力保留裁定）
      submit();
    }
  };

  const onChange = (e: React.ChangeEvent<HTMLTextAreaElement>): void => {
    setText(e.target.value);
    // 成功态回落默认提示（用户再次输入即回落——DESIGN §5.4 有值态「状态行回落默认提示」；
    // 失败态保持近场披露至下次提交——错误可见性纪律）
    if (status !== null && status.kind === 'ok') setStatus(null);
  };

  return (
    <div className="capture-window">
      <textarea
        ref={inputRef}
        className="capture-window-input"
        value={text}
        placeholder="想到什么，随手记下…"
        onChange={onChange}
        onKeyDown={onKeyDown}
      />
      <p
        className={`capture-window-status${status?.kind === 'err' ? ' capture-window-status-error' : ''}`}
        role="status"
        aria-live="polite"
      >
        {status?.text ?? '收集内容将追加到收件箱笔记 · Enter 收集'}
      </p>
    </div>
  );
}