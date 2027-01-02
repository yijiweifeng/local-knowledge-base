/**
 * C37 文内搜索栏（50 迭代计划批次 1 T05，设计 1.8.3）：阅读区顶部下挂轻量条（非模态，
 * 不入 overlayOpen 名单——D1 定夺；入 closeTopLayer 层序）。输入框（占位文案定稿
 * 「在笔记中查找…」，打开即 autofocus）+ 计数区（formatFindCount——「3/17」/「未找到匹配内容」/
 * 空查询空串）+ 上一处/下一处/关闭按钮（批 2 iter-1g Icon 迁移：chevron-up/chevron-down/x——
 * 原 U+2191/U+2193/U+2715 字符图标退役；title 键位提示括注 U+ 码位转写记法——渲染文案零变化）。
 * U+2191/U+2193 键为组件级 onKeyDown（arrowup/arrowdown 不在注册表，天然无冲突）；
 * 浮层组件禁止自建 window Esc 监听（共享约定）——Esc 关闭走 closeTopLayer inNoteFind 层。
 * total 由 ViewerEditor 高亮重放 effect 计算传入（store 无命中数字段——D2 口径）。
 *
 * 0.14.0 批次 3 C54 扩展（设计 1.9.2）：「Aa」「.*」两枚切换按钮插入位 = 计数区与 U+2191/U+2193 nav 之间
 * （字符图标零资源同族；title 定稿「区分大小写」「正则表达式」）；激活态 = aria-pressed +
 * data-active 属性 + --find-toggle-active token 主色浅染类（机器可区分——OQ2 口径服务
 * 分支来源断言）；计数区：query 非空 && regex && !validateFindQuery → 「正则表达式无效」
 * 文案定稿（total 按 0 处理——U+2191/U+2193 nextCurrent/prevCurrent total<=0 天然 no-op 零额外代码）。
 */
import { useEffect, useRef } from 'react';
import {
  closeInNoteFind,
  setInNoteFindQuery,
  stepInNoteFind,
  toggleInNoteFindCaseSensitive,
  toggleInNoteFindRegex,
  useApp
} from '../state/store';
import { formatFindCount, validateFindQuery } from '../lib/viewer-find';
import { Icon } from './Icon';

export function ViewerFindBar({ total }: { total: number }): JSX.Element {
  const query = useApp((s) => s.inNoteFindQuery);
  const current = useApp((s) => s.inNoteFindCurrent);
  /** 大小写敏感开关（0.14.0 C54 Aa）：会话态——切换即重算（ViewerEditor effect 依赖联动） */
  const caseSensitive = useApp((s) => s.inNoteFindCaseSensitive);
  /** 正则开关（0.14.0 C54 .*）：会话态——无效正则计数区文案判定消费 */
  const regex = useApp((s) => s.inNoteFindRegex);
  const inputRef = useRef<HTMLInputElement>(null);

  // 打开即 autofocus + 全选（续输即换词；设计 1.8.3）
  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  /** 计数展示口径：空查询（trim 空）→ 空串；无效正则（regex 开且构造失败）→「正则表达式无效」
   *  文案定稿（validateFindQuery 单一来源）；current 夹取进 [0, total-1]（body 变化后防越界显示） */
  const trimmed = query.trim();
  const displayCurrent = total > 0 ? Math.min(Math.max(current, 0), total - 1) : 0;
  const countText =
    trimmed.length === 0
      ? ''
      : regex && !validateFindQuery(query, { regex: true, caseSensitive })
        ? '正则表达式无效'
        : formatFindCount(displayCurrent, total);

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
      {/* Aa/.* 切换按钮（0.14.0 批次 3 C54）：计数区与 U+2191/U+2193 nav 之间；激活态 aria-pressed +
          data-active 机器可区分（OQ2——分支来源断言口径）+ token 浅染类 */}
      <button
        className={`btn btn-sm viewer-find-toggle${caseSensitive ? ' viewer-find-toggle-active' : ''}`}
        title="区分大小写"
        aria-pressed={caseSensitive}
        data-active={caseSensitive ? 'true' : 'false'}
        onClick={toggleInNoteFindCaseSensitive}
      >
        Aa
      </button>
      <button
        className={`btn btn-sm viewer-find-toggle${regex ? ' viewer-find-toggle-active' : ''}`}
        title="正则表达式"
        aria-pressed={regex}
        data-active={regex ? 'true' : 'false'}
        onClick={toggleInNoteFindRegex}
      >
        .*
      </button>
      <span className="viewer-find-nav">
        {/* C110 批 2 治理站点（trio 同按钮组；DESIGN 批 2 §6.1 行 7）：Icon chevron-up/chevron-down/x
            16px sm 档（原 U+2191/U+2193/U+2715 字符形退役——D4 边界：U+2191/2193 作功能按钮用形不豁免）；
            title 键位提示括注转 U+ 码位转写记法（\u 转义入源零字形字面量——渲染文案零变化，
            「迁移站点 aria/语义零变化」纪律兑现；D4 文本提示豁免语境 uiux §4.9） */}
        <button className="btn btn-sm btn-icon viewer-find-step" title={'上一处（\u2191）'} onClick={() => step(-1)}><Icon name="chevron-up" size="sm" /></button>
        <button className="btn btn-sm btn-icon viewer-find-step" title={'下一处（\u2193）'} onClick={() => step(1)}><Icon name="chevron-down" size="sm" /></button>
        <button className="btn btn-sm btn-icon viewer-find-close" title="关闭（Esc）" onClick={closeInNoteFind}><Icon name="x" size="sm" /></button>
      </span>
    </div>
  );
}