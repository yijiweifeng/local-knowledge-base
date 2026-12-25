/**
 * C96 AI 选区处理——选区菜单/结果卡状态机 + 选区快照 + 替换确认信号源
 * （0.19.0 批 3 iter-3；DESIGN §3 / system-design §3.2-§3.4 / ADR-003 三档表档一
 * 「跨组件瞬态共享」——slash-menu/ai-view-state/related-panel 先例族）。
 *
 * 三段职责（任务书施工面 #7/#8——C-19 模块级信号源裁定承接）：
 * ① 选区浮层状态机（菜单态/自定义输入态/处理中/结果态 + 选区快照 = 模块态瞬态档；
 *    菜单选中动作 → 同锚位变换为结果卡——零跳变锚位稳定 DESIGN §3.2）；开合信号
 *    （closeTopLayer selectionAi 层 slashMenu 后插位——注册即开态；aiReplaceConfirm
 *    确认模态信号——mergeConfirm 后插位 + overlayOpen 名单增项，模态纪律）；
 * ② 流事件路由（routeSelectionAiEvent——App.tsx App 级常驻订阅 onAiStream 到达，
 *    requestId 关联写入；非当前请求事件忽略——C95 面板/C96 选区多路复用并行
 *    system-design §2.3/§3.4；ai-view-state routeAiStreamEvent 同构预登记面兑现）；
 * ③ 发送编排（sendSelectionAction/retrySelectionAsk——ai:ask mode='selection' 复用
 *    C95 管线零新频道；kb fire-and-forget——slash-menu kb.templateList 先例同族）。
 *
 * store.ts 零触碰红线延续（C83/C88/C95 先例同族——模块级发布订阅为唯一共享面；
 * statusMessage/refreshNotes 等 store 触达归组件层——AiReplaceConfirmDialog/SelectionAi
 * 承载）。菜单高亮项 = 组件内部 UI 态档（ADR-003 第三档——SlashMenu slashHighlight
 * 先例：MarkdownEditor 本地态承载，本模块不辖）。
 *
 * 关闭语义（DESIGN §3.2/§3.4 + 任务书施工面 #8）：
 * - 菜单态 Esc/塌缩 = 关菜单（选区保留——浏览器原生选区零干预）；结果态 Esc/x = 关卡
 *   （显式关闭纪律——选区塌缩不自动销毁结果卡）；自定义输入态 Esc = 回菜单清空输入
 *   （phase-aware 关闭——system-design §3.4「输入态 Esc 放行」注册表单一入口承接，
 *   组件零自拦截「浮层组件不得再添加自己的 window 级 Esc 监听」共享约定）；
 * - 处理中关闭 = aiCancel 在途流（资源诚实——登记裁定：关即弃语义延伸，零原文触碰不变）；
 * - 切笔记/组件卸载 = closeSelectionAi 代际作废（requestId 置 null → 路由守卫忽略
 *   陈旧事件 + 在途取消——iter-5 §9-6 代际守卫组合承接）。
 *
 * 纯模块纪律：状态机/路由/信号零 DOM 零落盘（DOM 选区读取归 ViewerEditor 触发面）；
 * kb 仅 aiAsk/aiCancel fire-and-forget（slash-menu 先例）；store 零触达。
 */
import { useSyncExternalStore } from 'react';
import type { AiAskPayload, AiStreamEvent } from '../../shared/ipc';
import { kb, KbError } from '../api/kb';

/** 选区浮层作用域（阅读区/编辑区双触发面——同刻仅一挂载：editing 分支互斥天然保证） */
export type SelectionAiScope = 'editor' | 'viewer';

/** 浮层相位（菜单/自定义输入/处理中/结果——DESIGN §3.2 状态机四态 + 输入变换态） */
export type SelectionAiPhase = 'menu' | 'custom' | 'processing' | 'result';

/** 结果终态（streaming 流式中/done 完成/stopped 已停止/error 错误/empty 空结果） */
export type SelectionResultState = 'streaming' | 'done' | 'stopped' | 'error' | 'empty';

/** 选区动作类型四值（AiAskPayload.actionType 同口径单一来源——摘要/扩写/翻译/自定义） */
export type SelectionActionType = NonNullable<AiAskPayload['actionType']>;

/** 动作序（菜单行渲染序/键盘 roving 序单一来源——DESIGN §3.7 定稿表行序） */
export const SELECTION_ACTION_ORDER: readonly SelectionActionType[] = ['summarize', 'expand', 'translate', 'custom'];

/** 菜单行文案（DESIGN §3.7 定稿表逐字：摘要/扩写/翻译/自定义指令…） */
export const SELECTION_ACTION_LABELS: Record<SelectionActionType, string> = {
  summarize: '摘要',
  expand: '扩写',
  translate: '翻译',
  custom: '自定义指令…'
};

/** 结果名映射（DESIGN §3.3 标题公式「AI {结果名}」——摘要/扩写/翻译/自定义指令→结果） */
export const SELECTION_RESULT_NAMES: Record<SelectionActionType, string> = {
  summarize: '摘要',
  expand: '扩写',
  translate: '翻译',
  custom: '结果'
};

/** 阅读区锚点（选区矩形锚定——fixed 定位语义；editor 作用域 null = CSS 底缘下挂） */
export interface SelectionAnchor {
  x: number;
  y: number;
  /** 下方空间不足翻转上方（DESIGN §3.1——不超视口区域 + 不遮挡选区语义锁定） */
  placement: 'below' | 'above';
}

/** 浮层状态切片（引用稳定：仅写入时整体替换——useSyncExternalStore getSnapshot 要求） */
export interface SelectionAiState {
  open: boolean;
  phase: SelectionAiPhase;
  scope: SelectionAiScope;
  anchor: SelectionAnchor | null;
  /** 选区快照（模块态瞬态档——阅读区 = 渲染文本面 / 编辑区 = textarea 源码面 DESIGN §3.5） */
  selectionText: string;
  /** 编辑区选区偏移快照（UTF-16 code unit——替换手术 selectionStart/End 同口径；阅读区 null） */
  selectionRange: { start: number; end: number } | null;
  noteId: string;
  noteTitle: string;
  actionType: SelectionActionType | null;
  /** 自定义指令草稿（输入态承载——回菜单清空 DESIGN §3.1） */
  instruction: string;
  requestId: string | null;
  resultText: string;
  resultState: SelectionResultState;
  errorKind: string | null;
  errorMessage: string | null;
}

const INITIAL_STATE: SelectionAiState = {
  open: false,
  phase: 'menu',
  scope: 'editor',
  anchor: null,
  selectionText: '',
  selectionRange: null,
  noteId: '',
  noteTitle: '',
  actionType: null,
  instruction: '',
  requestId: null,
  resultText: '',
  resultState: 'streaming',
  errorKind: null,
  errorMessage: null
};

let current: SelectionAiState = INITIAL_STATE;
const listeners = new Set<() => void>();

function notify(): void {
  // 快照迭代：监听器回调内再入（如退订）不破坏本次遍历（related-panel/slash-menu 同款防御）
  for (const listener of [...listeners]) {
    listener();
  }
}

function setState(patch: Partial<SelectionAiState>): void {
  current = { ...current, ...patch };
  notify();
}

/** 快照读取（useSyncExternalStore getSnapshot——引用稳定：仅写入面替换） */
export function getSelectionAiState(): SelectionAiState {
  return current;
}

/** 订阅（useSyncExternalStore subscribe——组件卸载自动退订零泄漏，view-state 同款） */
export function subscribeSelectionAi(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** 消费面 hook（SelectionAi——引用稳定快照 + 自动退订） */
export function useSelectionAiState(): SelectionAiState {
  return useSyncExternalStore(subscribeSelectionAi, getSelectionAiState);
}

// ==================== ① 开合与触发面 ====================

/** 触发入参（双触发面共用——阅读区矩形锚定 / 编辑区底缘下挂零锚） */
export interface SelectionOpenParams {
  scope: SelectionAiScope;
  selectionText: string;
  selectionRange: { start: number; end: number } | null;
  noteId: string;
  noteTitle: string;
  anchor: SelectionAnchor | null;
}

/**
 * 打开/更新选区菜单（双触发面共用单一入口——选区成立即浮现 DESIGN §3.1）：
 * - 处理中在途守卫 no-op（单飞纪律——C95 生成中发送 no-op 同族；避免孤儿流）；
 * - 结果态新选区触发 = 重置回菜单态（新意图取代旧预览——仅预览语义零写面不变，
 *   登记裁定：卡随显式 vs 新触发取代的边界口径）；
 * - 菜单态更新快照 + 锚（选区拖拽扩展实时随动）。
 */
export function openSelectionMenu(params: SelectionOpenParams): void {
  if (current.open && current.phase === 'processing') return; // 在途守卫（单飞）
  setState({
    open: true,
    phase: 'menu',
    scope: params.scope,
    anchor: params.anchor,
    selectionText: params.selectionText,
    selectionRange: params.selectionRange,
    noteId: params.noteId,
    noteTitle: params.noteTitle,
    actionType: null,
    instruction: '',
    requestId: null,
    resultText: '',
    resultState: 'streaming',
    errorKind: null,
    errorMessage: null
  });
}

/**
 * 自定义指令输入框持焦判定（iter-1g P1-1 修复——批 4 架构师线 §6.1 最小设计建议消费，
 * 零新机制）：phase='custom' 输入框 autoFocus 挂载聚焦 → 文档选区上下文被输入面接管
 * （getSelection() 返回输入框空选区/anchorNode 脱离 article 宿主面）→ 宿主选区评估判空
 * 触发自关族——输入态开启即自毁（rig-0.19.0 c96-evidence customInstructionDefect
 * 鼠标+键盘双路径复现在册）。塌缩源于焦点接管非用户清除选区——输入框持焦即跳过自关
 * （语义修正）。输入面标识 = selection-ai-custom 类名单源耦合（SelectionAi 自定义输入
 * 唯一面——SelectionAi.tsx 输入框 className 同源）；只读 DOM 焦点查询——状态机零 DOM
 * 写入纪律不变（选区读取仍归宿主触发面 ViewerEditor/MarkdownEditor）。
 */
function customInstructionInputHoldsFocus(): boolean {
  const active: Element | null = document.activeElement;
  return active instanceof HTMLElement && active.classList.contains('selection-ai-custom');
}

/**
 * 选区塌缩菜单族自关（瞬态面自清 DESIGN §3.1——用户点击他处/选择清除）：
 * 仅菜单/自定义输入态自关；结果卡存续（显式关闭纪律——卡随显式与菜单随选区区分）；
 * 处理中/结果态零干预。
 *
 * 焦点保持守卫（iter-1g P1-1——批 4 P1 治理修复）：custom 态输入框持焦时跳过自关——
 * autoFocus 焦点接管塌缩 ≠ 用户清除选区（语义修正；焦点离开浮层输入面——点击他处等
 * ——自关如前，瞬态面自清语义不变）。menu 态既有自关语义零触碰（摘要/扩写/翻译/
 * 替换确认影响面保持——rig-0.19.0 走查面在册口径）。
 */
export function dismissSelectionMenuIfCollapsed(): void {
  if (!current.open) return;
  if (current.phase === 'menu') {
    closeSelectionAi();
    return;
  }
  if (current.phase === 'custom' && !customInstructionInputHoldsFocus()) closeSelectionAi();
}

/** 自定义输入态 → 回菜单清空输入（Esc 回退 DESIGN §3.1——phase-aware 关闭消费面） */
export function backToSelectionMenu(): void {
  if (current.phase !== 'custom') return;
  setState({ phase: 'menu', instruction: '' });
}

/**
 * 关闭浮层（菜单态关菜单/结果态关卡/处理中取消在途流共用——x 按钮/落地完成/Esc/
 * 切笔记/卸载共用路径）：处理中关闭 = aiCancel 在途（资源诚实——登记裁定）；
 * requestId 置 null → 路由守卫忽略陈旧事件（代际作废语义）。已关早退零通知。
 */
export function closeSelectionAi(): void {
  if (!current.open) return;
  if (current.phase === 'processing' && current.requestId !== null) {
    const requestId = current.requestId;
    void kb.aiCancel({ requestId }).catch(() => undefined); // 取消失败静默——终态事件流面仍达
  }
  setState(INITIAL_STATE);
}

/** 自定义指令行选中 → 菜单变换为输入形态（DESIGN §3.1——输入框展宽至结果卡同族宽度
 *  即时变换零动画密度纪律；草稿清零「回菜单清空输入」对称面） */
export function enterCustomInstruction(): void {
  if (!current.open) return;
  if (current.phase !== 'menu') return;
  setState({ phase: 'custom', instruction: '' });
}

/** 自定义指令草稿写入（输入 onChange——等值短路零通知克制，setAiDraft 同款） */
export function setSelectionInstruction(instruction: string): void {
  if (current.instruction === instruction) return;
  setState({ instruction });
}

// ---- Esc 关闭通道（closeTopLayer selectionAi 层——注册即开态；ai-view-state 同族） ----

type CloseListener = () => void;
let closeListener: CloseListener | null = null;

/** 注册 Esc 关闭通道（SelectionAi 挂载注册；返回退订函数——同 listener 判定防误清） */
export function onRequestSelectionAiClose(listener: CloseListener): () => void {
  closeListener = listener;
  return () => {
    if (closeListener === listener) closeListener = null;
  };
}

/**
 * closeTopLayer 尝试关闭选区浮层（Esc 序表 slashMenu 后组末插位——DESIGN §11）：
 * phase-aware 关闭归组件注册通道（custom 回菜单/菜单关卡/结果卡关卡——语义集中在
 * SelectionAi 关闭处理器）；true = 曾打开且已消费（序层语义）；false = 未打开。
 */
export function tryCloseSelectionAi(): boolean {
  if (!current.open) return false;
  if (closeListener !== null) {
    closeListener();
  } else {
    closeSelectionAi(); // 防御面：开态无注册通道（理论不可达——挂载即注册）
  }
  return true;
}

// ==================== ② 发送编排（ai:ask mode='selection' 复用——零新频道） ====================

/** aiAsk 载荷发射（send/retry 共用——custom 携 instruction；question 空串占位必填字段） */
function fireSelectionAsk(requestId: string, actionType: SelectionActionType, instruction: string): void {
  const payload: AiAskPayload = {
    requestId,
    question: '', // 选区路径不消费 question（校验闸模式分支——main/ai-client C96 面）
    mode: 'selection',
    selectionText: current.selectionText,
    actionType
  };
  if (actionType === 'custom') payload.instruction = instruction;
  void kb
    .aiAsk(payload)
    .catch((err: unknown) => {
      // 受理失败面（invoke 信封 KbError 中文——VALIDATION 族；陈旧守卫：requestId 匹配才落）
      failSelectionAsk(requestId, err instanceof KbError ? err.message : '选区处理提交失败');
    });
}

/**
 * 发送选区动作（菜单行点击/键盘 Enter/自定义输入 Enter 共用单一入口）：
 * 菜单/输入态守卫（处理中/结果态零发送——单飞）；custom 空指令 no-op；
 * 相位 → processing + 占位终态字段清零（思考态判据 = resultText 空）。
 */
export function sendSelectionAction(actionType: SelectionActionType, instruction?: string): void {
  if (!current.open) return;
  if (current.phase !== 'menu' && current.phase !== 'custom') return;
  const trimmedInstruction = (instruction ?? '').trim();
  if (actionType === 'custom' && trimmedInstruction.length === 0) return; // 空指令 no-op
  const requestId = crypto.randomUUID();
  setState({
    phase: 'processing',
    actionType,
    instruction: trimmedInstruction,
    requestId,
    resultText: '',
    resultState: 'streaming',
    errorKind: null,
    errorMessage: null
  });
  fireSelectionAsk(requestId, actionType, trimmedInstruction);
}

/**
 * 重试（错误态/空结果态 [重试]——以原选区快照重发 DESIGN §3.6）：结果态守卫；
 * 占位重置回 processing（同 requestId 语义的新请求——原选区快照不变）。
 */
export function retrySelectionAsk(): void {
  if (current.phase !== 'result') return;
  if (current.resultState !== 'error' && current.resultState !== 'empty') return;
  const actionType = current.actionType;
  if (actionType === null) return;
  const requestId = crypto.randomUUID();
  setState({
    phase: 'processing',
    requestId,
    resultText: '',
    resultState: 'streaming',
    errorKind: null,
    errorMessage: null
  });
  fireSelectionAsk(requestId, actionType, current.instruction);
}

/** 受理失败面（陈旧守卫：requestId 匹配才落 error——ai-view-state failAsk 同构） */
export function failSelectionAsk(requestId: string, message: string): void {
  if (current.requestId !== requestId) return;
  setState({ phase: 'result', resultState: 'error', errorKind: 'unknown', errorMessage: message, requestId: null });
}

/**
 * 流事件路由（App.tsx App 级常驻订阅 onAiStream 到达——requestId 关联写入）：
 * delta 增量累积 / done 终态（空结果判别 → empty）/ error 分类面（aborted → stopped
 * 取消语义非错误——EARS「可取消」；余四 kind → error）。非当前请求事件忽略
 * （多路复用——C95 面板面并行；sources 事件选区面防御忽略——main 选区路径零推送）。
 */
export function routeSelectionAiEvent(event: AiStreamEvent): void {
  if (current.requestId === null || current.requestId !== event.requestId) return;
  if (event.sources !== undefined) return; // 选区面零 sources（防御忽略——检索上下文 = 选区全文）
  if (event.delta !== undefined) {
    setState({ resultText: current.resultText + event.delta });
    return;
  }
  if (event.done === true) {
    const empty = current.resultText.trim().length === 0;
    setState({ phase: 'result', resultState: empty ? 'empty' : 'done', requestId: null });
    return;
  }
  if (event.error !== undefined) {
    const { kind, message } = event.error;
    setState({
      phase: 'result',
      resultState: kind === 'aborted' ? 'stopped' : 'error',
      errorKind: kind,
      errorMessage: message,
      requestId: null
    });
  }
}

/**
 * 落地定位失败披露（替换选区阅读区定位失败/编辑区选区漂移——DESIGN §3.4 诚实纪律）：
 * 卡错误态弱文本承载（errorKind null → 重试闸不呈——原文已变化重发无意义语义）；
 * 不强替换零写入。
 */
export function markSelectionLandingFailed(message: string): void {
  setState({ phase: 'result', resultState: 'error', errorKind: null, errorMessage: message });
}

// ==================== ③ 替换确认信号源（aiReplaceConfirm——C-19 模块级；模态纪律） ====================

/** 替换确认态切片（独立信号实例——App/dialog 订阅面与流式 delta 渲染解耦零无关重渲染） */
export interface AiReplaceConfirmState {
  open: boolean;
  /** 任务锁：写入运行中（note:update 乐观锁在途/编辑区手术在途）——按钮禁用 + 遮罩/Esc 不关 */
  running: boolean;
}

let replaceCurrent: AiReplaceConfirmState = { open: false, running: false };
const replaceListeners = new Set<() => void>();

function notifyReplace(): void {
  for (const listener of [...replaceListeners]) {
    listener();
  }
}

function setReplaceState(next: AiReplaceConfirmState): void {
  if (replaceCurrent.open === next.open && replaceCurrent.running === next.running) return;
  replaceCurrent = next;
  notifyReplace();
}

/** 快照读取（useSyncExternalStore getSnapshot） */
export function getAiReplaceConfirmState(): AiReplaceConfirmState {
  return replaceCurrent;
}

/** 订阅（App 挂载条件/dialog 消费共用） */
export function subscribeAiReplaceConfirm(listener: () => void): () => void {
  replaceListeners.add(listener);
  return () => {
    replaceListeners.delete(listener);
  };
}

/** 消费面 hook（App.tsx 挂载条件 + AiReplaceConfirmDialog） */
export function useAiReplaceConfirmState(): AiReplaceConfirmState {
  return useSyncExternalStore(subscribeAiReplaceConfirm, getAiReplaceConfirmState);
}

/** overlayOpen 名单消费面（App.tsx 快捷键上下文——keydown 时刻 plain 读取零订阅） */
export function isAiReplaceConfirmOpen(): boolean {
  return replaceCurrent.open;
}

/** 打开替换确认框（结果卡 [替换选区] 点击——DESIGN §3.4 显式确认硬闸 EARS 承载） */
export function openReplaceConfirm(): void {
  if (replaceCurrent.open) return; // 已开 no-op
  setReplaceState({ open: true, running: false });
}

/** 关闭替换确认框（任务锁：running 期不关——renameConfirm 同纪律；取消/Esc/遮罩共用） */
export function closeReplaceConfirm(): void {
  if (replaceCurrent.running) return;
  setReplaceState({ open: false, running: false });
}

/** 任务锁置位（写入运行中——[替换选区] 按钮禁用「替换中…」+ 遮罩/Esc 不关） */
export function setReplaceRunning(running: boolean): void {
  setReplaceState({ open: replaceCurrent.open, running });
}

/**
 * closeTopLayer 尝试关闭替换确认框（Esc 序表确认框族相邻——mergeConfirm 之后
 * tagColorPicker 之前；DESIGN §11）：true = 曾打开且已消费（序层语义——任务锁
 * running 期 closeReplaceConfirm 内部 no-op 但层已消费，renameConfirm 先例同口径）。
 */
export function tryCloseAiReplaceConfirm(): boolean {
  if (!replaceCurrent.open) return false;
  closeReplaceConfirm();
  return true;
}

// ---- 编辑区替换手术处理器注册（MarkdownEditor 挂载注册——确认框消费面跨组件桥） ----

/** 编辑区手术处理器：true = 手术成功（草稿替换完成）；false = 选区漂移失败路径 */
export type EditorSelectionReplaceHandler = (resultText: string) => Promise<boolean> | boolean;

let editorReplaceHandler: EditorSelectionReplaceHandler | null = null;

/** 注册/注销编辑区替换手术处理器（MarkdownEditor 挂载注册随 body 刷新；卸载注销） */
export function registerEditorSelectionReplace(handler: EditorSelectionReplaceHandler | null): void {
  editorReplaceHandler = handler;
}

/** 处理器读取（AiReplaceConfirmDialog 确认面消费——scope='editor' 路径） */
export function getEditorSelectionReplaceHandler(): EditorSelectionReplaceHandler | null {
  return editorReplaceHandler;
}