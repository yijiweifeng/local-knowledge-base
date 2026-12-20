/**
 * C37 文内搜索栏（50 迭代计划批次 1 T05，设计 1.8.3）：阅读区顶部下挂轻量条（非模态，
 * 不入 overlayOpen 名单——D1 定夺；入 closeTopLayer 层序）。输入框（占位文案定稿
 * 「在笔记中查找…」，打开即 autofocus）+ 计数区（formatFindCount——「3/17」/「未找到匹配内容」/
 * 空查询空串）+「↑」「↓」按钮（字符图标零资源）+「✕」关闭（文案零资源）。
 * ↑↓ 键为组件级 onKeyDown（arrowup/arrowdown 不在注册表，天然无冲突）；
 * 浮层组件禁止自建 window Esc 监听（共享约定）——Esc 关闭走 closeTopLayer inNoteFind 层。
 * total 由 ViewerEditor 高亮重放 effect 计算传入（store 无命中数字段——D2 口径）。
 */
import { useEffect, useRef } from 'react';
import { closeInNoteFind, setInNoteFindQuery, stepInNoteFind, useApp } from '../state/store';
import { formatFindCount } from '../lib/viewer-find';

export function ViewerFindBar({ total }: { total: number }): JSX.Element {
  const query = useApp((s) => s.inNoteFindQuery);
  const current = useApp((s) => s.inNoteFindCurrent);
  const inputRef = useRef<HTMLInputElement>(null);

  // 打开即 autofocus + 全选（续输即换词；设计 1.8.3）
  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  /** 计数展示口径：空查询（trim 空）→ 空串；current 夹取进 [0, total-1]（body 变化后防越界显示） */
  const trimmed = query.trim();
  const displayCurrent = total > 0 ? Math.min(Math.max(current, 0), total - 1) : 0;
  const countText = trimmed.length === 0 ? '' : formatFindCount(displayCurrent, total);

  const step = (dir: 1 | -1): void => {
    stepInNoteFind(dir, total);
  };

  return (
    <div className="viewer-find-bar">
      <input
        ref={inputRef}
        className="viewer-find-input"
        value={query}
        onChange={(e) => setInNoteFindQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowUp') {
            e.preventDefault();
            step(-1);
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            step(1);
          }
        }}
        placeholder="在笔记中查找…"
      />
      <span className="viewer-find-count">{countText}</span>
      <span className="viewer-find-nav">
        <button className="btn btn-sm viewer-find-step" title="上一处（↑）" onClick={() => step(-1)}>↑</button>
        <button className="btn btn-sm viewer-find-step" title="下一处（↓）" onClick={() => step(1)}>↓</button>
        <button className="btn btn-sm viewer-find-close" title="关闭（Esc）" onClick={closeInNoteFind}>✕</button>
      </span>
    </div>
  );
}