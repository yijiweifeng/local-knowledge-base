/**
 * C96 AI 选区处理浮层（0.19.0 批 3 iter-3；DESIGN §3.1-§3.3 主视觉面 / system-design §3.2-§3.3）：
 * 阅读区 + 编辑区双挂载（作用域 prop 判别——同刻仅一挂载：editing 分支互斥天然保证），
 * 同一浮层状态机同锚位变换零跳变（菜单 → 处理中 → 结果卡；锚位稳定 DESIGN §3.2）。
 *
 * 状态机承载 = lib/selection-ai 模块级信号源（选区快照 + 相位 + 流事件路由——App.tsx
 * 常驻订阅 onAiStream 到达 routeSelectionAiEvent；本组件零 IPC 订阅同 AiPanel 纪律）；
 * 菜单高亮 = 组件内部 UI 态档（ADR-003 第三档——编辑态受控 prop 由 MarkdownEditor
 * slashHighlight 同族本地态承载，阅读态内部态承载）。
 *
 * 触发面（接线归宿主组件——本组件零触发判定）：
 * - 编辑区 = MarkdownEditor textarea mouseup/select → 选区非空（extractSelectionText
 *   纯函数判别——shared/ai-selection 契约面消费）→ 编辑容器下挂（textarea 底缘附着
 *   SlashMenu 同形零光标像素计算）；
 * - 阅读区 = ViewerEditor markdown-body 选区观察（selectionchange/mouseup 组件级）→
 *   选区矩形锚定（getBoundingClientRect + clamp + 翻转归宿主 computeViewerAnchor）。
 *
 * 默认不改原文双暗示（DESIGN §3.7 文案表 + EARS「默认不得改动原文」）：
 * ① 状态微行「预览 · 未改动原文」常驻（处理中 + 终态，至落地动作发生）；
 * ② 按钮层级——落地三枚全 btn-sm 中性零 primary（附录 C-9 裁定），替换选区置末位
 *   （远离误点 + 末位「需谨慎」位置暗示）+ title「用 AI 结果替换原文中的选中内容（需确认）」。
 *
 * 落地三态（EARS 硬闸承载）：仅预览 = 缺省姿态（关闭即弃零写入——SELECTION_LANDING_DEFAULT
 * 数据面）；插入为新笔记 = note:create 既有链（标题公式「{源标题}（AI {结果名}）」+ 正文
 * 首行「> 来源：[[{源标题}]]」wiki-link + 零新 front-matter 键——guards it8 九键序纪律；
 * 不自动打开新笔记克制）；替换选区 = aiReplaceConfirm 显式确认对话框（App 挂载——本组件
 * [替换选区] 仅 openReplaceConfirm 信号）+ 阅读区即时写/编辑区草稿手术分面（§3.5）。
 *
 * 交互纪律：菜单开 mousedown preventDefault（选区保持——浮层交互零清除）；IME 守护
 * （组合同文键零触发——C108 先例）；Esc 零组件自拦截（closeTopLayer selectionAi 层
 * phase-aware 单一入口——「浮层组件不得再添加自己的 window 级 Esc 监听」共享约定）；
 * 结果卡显式关闭（x + Esc——选区塌缩不自动销毁与菜单态区分）；点击卡外不关（附录 C-10）。
 *
 * a11y（DESIGN §3.9）：菜单 role="listbox" aria-label「选区 AI 操作」+ option aria-selected
 * （SlashMenu 同族）；结果卡 role="region" aria-label「AI 结果」；关闭 x title + aria-label
 * 双全；键盘全路径（阅读态容器 tabIndex + Arrow/Enter；编辑态 textarea keydown 经宿主）；
 * 双通道（默认暗示 = 文本微行 + 按钮层级；错误/空/已停止全文本通道）。
 */
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { isAiErrorRetryable, type AiErrorKind } from '../../shared/ai-sse';
import { kb } from '../api/kb';
import { refreshNotes, run, store } from '../state/store';
import { kbSafeUrlTransform } from '../lib/url-sanitize';
import {
  SELECTION_ACTION_LABELS,
  SELECTION_ACTION_ORDER,
  SELECTION_RESULT_NAMES,
  backToSelectionMenu,
  closeSelectionAi,
  enterCustomInstruction,
  getSelectionAiState,
  onRequestSelectionAiClose,
  openReplaceConfirm,
  retrySelectionAsk,
  sendSelectionAction,
  setSelectionInstruction,
  useSelectionAiState,
  type SelectionAiScope,
  type SelectionActionType
} from '../lib/selection-ai';
import { Icon } from './Icon';

/** 结果卡头动作名（菜单行「自定义指令…」省略号不入卡头——卡头干净名；微裁定登记） */
const ACTION_CARD_NAMES: Record<SelectionActionType, string> = {
  summarize: '摘要',
  expand: '扩写',
  translate: '翻译',
  custom: '自定义指令'
};

/** 错误弱文本文案（三分类同 C95 §2.6 同族逐字 + errorKind null 落地失败原文 verbatim 族） */
function cardErrorText(errorKind: string | null, errorMessage: string | null): string {
  if (errorKind === null) return errorMessage ?? '处理失败';
  if (errorKind === 'invalid-key') return '请求失败：密钥无效，请在设置中检查 API 密钥';
  if (errorKind === 'timeout') return '请求失败：请求超时';
  if (errorKind === 'unreachable') return '请求失败：端点不可达';
  return errorMessage !== null && errorMessage.length > 0 ? `请求失败：${errorMessage}` : '请求失败';
}

export interface SelectionAiProps {
  scope: SelectionAiScope;
  /** 编辑态受控高亮索引（MarkdownEditor slashHighlight 同族本地态——键盘 roving 承载者） */
  highlightIndex?: number;
  onHighlightIndex?: (index: number) => void;
  /** 编辑态关闭焦点回还（textarea focus——DESIGN §3.9 焦点纪律；阅读态缺省 body 回落） */
  onRefocusEditor?: () => void;
}

export function SelectionAi({ scope, highlightIndex, onHighlightIndex, onRefocusEditor }: SelectionAiProps): JSX.Element | null {
  const state = useSelectionAiState();
  const [innerHighlight, setInnerHighlight] = useState(0);
  const highlight = highlightIndex !== undefined ? highlightIndex : innerHighlight;
  const setHighlight = onHighlightIndex !== undefined ? onHighlightIndex : setInnerHighlight;
  const onRefocusRef = useRef(onRefocusEditor);
  onRefocusRef.current = onRefocusEditor;
  const containerRef = useRef<HTMLDivElement | null>(null);

  const isViewer = scope === 'viewer';
  const menuPhase = state.phase === 'menu' || state.phase === 'custom';

  // Esc 关闭通道（closeTopLayer selectionAi 层——注册即开态；phase-aware 关闭：
  // 自定义输入态回菜单清空 / 菜单态关菜单选区保留 / 结果态关卡 / 处理中取消在途）
  useEffect(
    () =>
      onRequestSelectionAiClose(() => {
        const st = getSelectionAiState();
        if (st.phase === 'custom') {
          backToSelectionMenu();
        } else {
          closeSelectionAi();
        }
        onRefocusRef.current?.();
      }),
    [scope]
  );

  // 卸载清理：本作用域浮层关闭（切笔记/编辑态切换/组件卸载——SlashMenu 卸载同口径；
  // 处理中关闭经 closeSelectionAi 取消在途流——代际作废）
  useEffect(
    () => () => {
      const st = getSelectionAiState();
      if (st.open && st.scope === scope) closeSelectionAi();
    },
    [scope]
  );

  // 菜单相位高亮复位（开菜单/回菜单归首项——SlashMenu 触发复位同族）
  useEffect(() => {
    if (state.open && state.phase === 'menu') setInnerHighlight(0);
  }, [state.open, state.phase]);

  // 阅读态菜单开 = 容器聚焦（键盘 roving 可达——编辑态焦点在 textarea 零干预）
  useEffect(() => {
    if (isViewer && state.open && state.phase === 'menu') containerRef.current?.focus();
  }, [isViewer, state.open, state.phase]);

  // 错误状态栏分类披露（转移检测 false→true 每错误幕次一次——AiPanel 同纪律；落地失败
  // 定位披露原文 verbatim 承载）
  const prevErrorRef = useRef(false);
  const errorText = cardErrorText(state.errorKind, state.errorMessage);
  useEffect(() => {
    const isError = state.phase === 'result' && state.resultState === 'error';
    if (isError && !prevErrorRef.current) {
      store.set({ statusMessage: { kind: 'error', text: errorText } });
    }
    prevErrorRef.current = isError;
  });

  /** 动作选择（菜单行点击/键盘 Enter 共用——自定义行变换输入态，余者直发） */
  const choose = (actionType: SelectionActionType): void => {
    if (actionType === 'custom') {
      enterCustomInstruction();
      return;
    }
    sendSelectionAction(actionType);
  };

  // 阅读态菜单键盘（ArrowUp/Down roving 线性 clamp 首尾不回绕 + Enter 选中——SlashMenu
  // reducer 同口径组件内联承载；IME 守护组合同文键零触发；Esc 零拦截放行注册表）
  const handleMenuKeyDown = (e: KeyboardEvent<HTMLDivElement>): void => {
    if (state.phase !== 'menu') return;
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlight(Math.max(highlight - 1, 0));
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlight(Math.min(highlight + 1, SELECTION_ACTION_ORDER.length - 1));
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      choose(SELECTION_ACTION_ORDER[highlight] ?? SELECTION_ACTION_ORDER[0]);
    }
  };

  // 自定义输入 keydown（Enter 发送 IME 守护；Esc 零拦截放行——closeTopLayer phase-aware
  // 回菜单单一入口；其余键放行）
  const handleCustomKeyDown = (e: KeyboardEvent<HTMLInputElement>): void => {
    if (e.key !== 'Enter') return;
    if (e.nativeEvent.isComposing) return;
    e.preventDefault();
    sendSelectionAction('custom', state.instruction);
  };

  /** 停止（处理中 [停止]——ai:cancel 同频道幂等；取消终态经流面 aborted → stopped 承载） */
  const stop = (): void => {
    const requestId = state.requestId;
    if (requestId === null) return;
    void kb.aiCancel({ requestId }).catch(() => undefined);
  };

  /** 插入为新笔记（落地①——note:create 既有链；标题公式 + 来源 wiki-link 首行 + 零新
   *  front-matter 键；不自动打开新笔记克制；成功状态栏「已插入为新笔记」+ 关卡） */
  const insertAsNote = (): void => {
    void run(async () => {
      const st = getSelectionAiState();
      if (st.resultText.trim().length === 0) return; // 空结果零插入（防御面——按钮 done/stopped 有值态显）
      const resultName = st.actionType !== null ? SELECTION_RESULT_NAMES[st.actionType] : '结果';
      const stem = st.noteTitle.trim();
      const title = stem.length > 0 ? `${stem}（AI ${resultName}）` : `AI ${resultName}`;
      // 来源披露首行（wiki-link 形态双链族天然反链；零新 front-matter 键——OQ7 复核面回避）；
      // 源标题缺失边界防御披露（实践近不可达——标题非空校验链；诚实登记不造名）
      const sourceLine = stem.length > 0 ? `> 来源：[[${stem}]]` : '> 来源：原笔记（标题缺失）';
      await kb.createNote({
        meta: { id: '', type: 'note', title, tags: [], createdAt: '', updatedAt: '' },
        body: `${sourceLine}\n\n${st.resultText}`,
        relativePath: '',
        absolutePath: undefined
      });
      await refreshNotes();
      store.set({ statusMessage: { kind: 'info', text: '已插入为新笔记' } });
      closeSelectionAi(); // 落地 → 菜单关（DESIGN §3.2 状态机落地态）
      onRefocusRef.current?.();
    });
  };

  /** 复制结果（copyBody 先例词族——navigator.clipboard 渲染层 API 零 IPC；成功/失败状态栏） */
  const copyResult = (): void => {
    void (async () => {
      try {
        await navigator.clipboard.writeText(state.resultText);
        store.set({ statusMessage: { kind: 'info', text: '已复制结果' } });
      } catch {
        store.set({ statusMessage: { kind: 'error', text: '复制失败：浏览器剪贴板不可用' } });
      }
    })();
  };

  /** 关闭卡（x 按钮——显式关闭纪律；焦点回还编辑态 textarea） */
  const closeCard = (): void => {
    closeSelectionAi();
    onRefocusRef.current?.();
  };

  if (!state.open || state.scope !== scope) return null;

  // ---- 菜单族（菜单态四行 / 自定义输入态——同锚位变换零跳变） ----
  if (menuPhase) {
    const viewerStyle =
      isViewer && state.anchor !== null
        ? {
            left: state.anchor.x,
            top: state.anchor.y,
            ...(state.anchor.placement === 'above' ? { transform: 'translateY(-100%)' } : {})
          }
        : undefined;
    return (
      <div
        ref={containerRef}
        className={`selection-ai selection-ai--${scope} selection-ai--menu${state.phase === 'custom' ? ' selection-ai--custom-phase' : ''}`}
        style={viewerStyle}
        role={state.phase === 'menu' ? 'listbox' : undefined}
        aria-label={state.phase === 'menu' ? '选区 AI 操作' : undefined}
        tabIndex={isViewer ? 0 : undefined}
        onMouseDown={(e) => {
          e.preventDefault(); // 选区保持（浮层交互零清除——阅读区 DOM 选区/编辑区 textarea 选区）
        }}
        onKeyDown={isViewer ? handleMenuKeyDown : undefined}
      >
        {state.phase === 'menu'
          ? SELECTION_ACTION_ORDER.map((actionType, index) => (
              <div
                key={actionType}
                role="option"
                aria-selected={index === highlight}
                className={`template-item selection-ai-item${index === highlight ? ' selection-ai-item-active' : ''}`}
                onClick={() => choose(actionType)}
                onMouseEnter={() => setHighlight(index)}
              >
                <span className="template-item-name">{SELECTION_ACTION_LABELS[actionType]}</span>
              </div>
            ))
          : (
              <input
                className="editor-input selection-ai-custom"
                autoFocus
                value={state.instruction}
                placeholder="输入指令，例如：改写成更口语的语气"
                onChange={(e) => setSelectionInstruction(e.target.value)}
                onKeyDown={handleCustomKeyDown}
              />
            )}
      </div>
    );
  }

  // ---- 结果卡族（处理中/结果态——同锚位；卡头组头 + 默认暗示微行常驻） ----
  const actionName = state.actionType !== null ? ACTION_CARD_NAMES[state.actionType] : '';
  const retryable =
    state.resultState === 'error' &&
    state.errorKind !== null &&
    isAiErrorRetryable(state.errorKind as AiErrorKind);
  const landingVisible = state.phase === 'result' && (state.resultState === 'done' || state.resultState === 'stopped');
  const viewerStyle =
    isViewer && state.anchor !== null
      ? {
          left: state.anchor.x,
          top: state.anchor.y,
          ...(state.anchor.placement === 'above' ? { transform: 'translateY(-100%)' } : {})
        }
      : undefined;
  return (
    <div
      ref={containerRef}
      className={`selection-ai selection-ai--${scope} selection-ai--card`}
      style={viewerStyle}
      role="region"
      aria-label="AI 结果"
      onMouseDown={(e) => {
        e.preventDefault(); // 选区保持（结果卡交互期选区语境零清除——阅读区替换定位前提）
      }}
    >
      <div className="selection-ai-card-head">
        <span className="selection-ai-title">AI 结果 · {actionName}</span>
      </div>
      {/* 默认不改原文视觉暗示①（micro text-faint 常驻——处理中 + 终态至落地动作发生） */}
      <div className="selection-ai-hint">预览 · 未改动原文</div>
      <div className="selection-ai-body">
        {state.phase === 'processing' && state.resultText.length === 0 && (
          <div className="selection-ai-thinking">正在思考…</div>
        )}
        {state.resultText.length > 0 && (
          <div className="selection-ai-md markdown-body">
            <ReactMarkdown remarkPlugins={[remarkGfm]} urlTransform={kbSafeUrlTransform}>
              {state.resultText}
            </ReactMarkdown>
            {/* 流式光标（accent 静态块零新无限循环动效——AiPanel 同纪律 tokens 断言⑥） */}
            {state.phase === 'processing' && <span className="selection-ai-cursor" aria-hidden="true" />}
          </div>
        )}
        {state.phase === 'result' && state.resultState === 'stopped' && (
          <div className="selection-ai-stopped">已停止生成</div>
        )}
        {state.phase === 'result' && state.resultState === 'empty' && (
          <div className="selection-ai-error">
            <span className="form-hint-error">模型返回了空内容</span>
            <button type="button" className="btn btn-sm" onClick={retrySelectionAsk}>
              重试
            </button>
          </div>
        )}
        {state.phase === 'result' && state.resultState === 'error' && (
          <div className="selection-ai-error">
            <span className="form-hint-error">{errorText}</span>
            {retryable && (
              <button type="button" className="btn btn-sm" title="以原选区快照重新发送" onClick={retrySelectionAsk}>
                重试
              </button>
            )}
          </div>
        )}
      </div>
      {state.phase === 'processing' && (
        <div className="selection-ai-actions">
          <button type="button" className="btn btn-sm" onClick={stop}>
            停止
          </button>
        </div>
      )}
      {landingVisible && (
        <div className="selection-ai-actions">
          {/* 默认不改原文视觉暗示②（附录 C-9：三枚全 btn-sm 中性零 primary；替换置末位） */}
          <button type="button" className="btn btn-sm" onClick={insertAsNote}>
            插入为新笔记
          </button>
          <button type="button" className="btn btn-sm" onClick={copyResult}>
            复制
          </button>
          <button
            type="button"
            className="btn btn-sm"
            title="用 AI 结果替换原文中的选中内容（需确认）"
            onClick={openReplaceConfirm}
          >
            替换选区
          </button>
          <button type="button" className="btn btn-icon btn-sm" title="关闭" aria-label="关闭" onClick={closeCard}>
            <Icon name="x" size="sm" />
          </button>
        </div>
      )}
    </div>
  );
}