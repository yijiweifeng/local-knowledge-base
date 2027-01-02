/**
 * 快速收集输入浮层（0.13.0 批次 5-2 C44，设计 1.11/D4）：非模态输入浮层（App.tsx 挂载；
 * fixed 定位居中偏上、z-index 45 族、modal 家族 --shadow-lg/--radius-lg 视觉语言）；
 * 单行输入 autofocus + 占位「想到什么，随手记下…」（文案定稿）。
 * Enter → captureFragment：true → 清空输入保持焦点（连续捕获心智 UNCLEAR-5）；
 * false → 输入保留（失败不丢输入红线；空内容 no-op 同为 false——零副作用）；
 * Esc → 注册表 closeTopLayer captureOverlay 层关闭（禁自建 window Esc 监听共享约定；
 * 输入框聚焦态 Esc 经注册表放行命中层序——「输入态 Esc 放行」既有断言天然覆盖）；
 * 打开即清残留输入（重开净态——组件挂载即「打开」，useEffect 清零 + focus）。
 * 浮层不触 selectNote/编辑态（后台追加语义——与主界面并存）。
 */
import { useEffect, useRef, useState } from 'react';
import { captureFragment } from '../state/store';

export function QuickCaptureOverlay(): JSX.Element {
  const [text, setText] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  // 打开即清残留输入（重开净态）+ autofocus
  useEffect(() => {
    setText('');
    inputRef.current?.focus();
  }, []);

  /** Enter：捕获并连续录入（成功清输入保持焦点；失败/空内容输入保留——浮层不清空不关） */
  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === 'Enter') {
      e.preventDefault();
      void captureFragment(text).then((ok) => {
        if (ok) {
          setText(''); // 成功分支清空为设计定夺（UNCLEAR-5）——flomo 连续捕获心智
          inputRef.current?.focus();
        }
        // false：输入保留（失败不丢输入 / 空内容 no-op），焦点不动
      });
    }
  };

  return (
    <div className="quick-capture-overlay">
      <input
        ref={inputRef}
        className="quick-capture-input"
        value={text}
        placeholder="想到什么，随手记下…"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={onKeyDown}
      />
    </div>
  );
}