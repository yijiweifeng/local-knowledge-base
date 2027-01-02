/**
 * C95 AI 问答面板——状态推导纯函数 + 模块级信号源 + 会话态（0.19.0 批 3；DESIGN §2 /
 * system-design §2.5-§2.6 / ADR-003 三档表档一「跨组件瞬态共享」）。
 *
 * 三段职责（任务书施工面 #7——C-19 模块级信号源，slash-menu/summary-state 先例族）：
 * ① deriveAiPanelState 纯函数（ai-native 5 态推导——ai-view-state.test 8 例契约面：
 *    unconfigured/loading/error/ready/empty；「边界」为覆盖维度非枚举成员 spec L182）；
 * ② 开合信号源（related-panel.ts 同族——双入口共享：动作行「AI」按钮 + 命令面板 ai.ask
 *    动作（OQ9 双入口原则防行为分叉）+ Esc 关闭通道（closeTopLayer aiPanel 层——
 *    shortcut-table 序表 hitsPreview 后插位 D7；注册即开态，ViewerEditor 仅面板打开
 *    期间注册关闭通道）；互斥组第六成员语义——开合态 ViewerEditor 组件本地态承载
 *    （relatedOpen 同族），本模块零开合态存储）；
 * ③ 会话态（消息流 + 输入草稿 + 在途 requestId——模块级信号源：关闭面板不丢会话与
 *    草稿重开恢复；应用重启归零——「会话态不落盘」EARS 承载，零 prefs 落盘（uiux §5.4
 *    判定表档一——C88 先例；guards it8 PREFS_VERSION=3 零 bump 纪律零触碰））。
 *
 * store.ts 零触碰红线延续（C83/C88 组件本地瞬态先例同族——模块级发布订阅为唯一共享面）。
 * AiStreamEvent 路由（routeAiStreamEvent）：App.tsx App 级常驻订阅 onAiStream 到达
 * （onBulkProgress 先例同款）→ 按 requestId 关联写入会话态（多路复用——C95 面板单飞
 * 面；非当前请求事件忽略，C96 选区卡 iter-3 自有路由面预登记）。
 *
 * 纯模块纪律：deriveAiPanelState/routeAiStreamEvent 零 DOM 零 IPC 零落盘（node 环境
 * 直接单测——ai-view-state.test 仅 import 本模块单未建面零扩散）；AiErrorKind 类型经
 * shared/ai-sse import（renderer→shared 合法方向——建件时接线头注契约承用）。
 */
import { useSyncExternalStore } from 'react';
import type { AiErrorKind } from '../../shared/ai-sse';
import type { AiSourceRef, AiStreamEvent } from '../../shared/ipc';

// ==================== ① 状态推导纯函数（测试契约面——优先级序钉死） ====================

/**
 * 面板状态五枚举（spec L182 ai-native 四态 + 未配置引导态；「边界」为覆盖维度非枚举
 * 成员——映射口径披露 test-plan §4）：
 * unconfigured=引导态（未启用/未配置——L182「而非报错」最高优先）/ loading=加载（流式
 * 渲染中）/ error=错误（三分类族——aborted 除外）/ ready=有值 / empty=会话空。
 */
export type AiPanelState = 'unconfigured' | 'loading' | 'error' | 'ready' | 'empty';

/** 推导输入（组件面从 config + 会话态派生——单变量翻转夹具键空间 disjoint） */
export interface AiPanelStateInput {
  /** 端点配置齐备（baseUrl/model 非空——组件面派生；hasKey 缺席兼容面：本地无密钥端点） */
  configured: boolean;
  /** ai 段启用态（enabled 缺省 false——opt-in 纪律：未启用与未配置同归引导态） */
  enabled: boolean;
  /** 在途请求（单飞——requestId 非 null） */
  loading: boolean;
  /** 当前答案文本（末条 assistant 消息 text；无 assistant 消息 = null） */
  answer: string | null;
  /**
   * 错误分类输入——值域 = AiErrorKind 族（shared/ai-sse 类型接线）；推导按值判别
   * （≠null ∧ ≠'aborted' → error）。string|null 宽容登记：测试夹具 baseInput 为
   * string|null 定型（spread 透传面）——值判别语义等价（D-1 测试契约权威面）。
   */
  errorKind: string | null;
}

/**
 * 面板状态推导（优先级序——ai-view-state.test it7 disjoint 钉死）：
 * ① !configured || !enabled → unconfigured（引导态最高优先——L182「而非报错」）；
 * ② loading → loading（流式优先——再入不呈旧值）；
 * ③ errorKind ∉ {null, 'aborted'} → error（错误态压旧答案——重试按钮数据面）；
 * ④ answer 非 null 且 trim 非空 → ready；
 * ⑤ 其余 → empty。
 * aborted 归用户动作非错误（EARS「可取消」）——回落答案基分流（it5 契约面：
 * aborted+无答案 → empty；aborted+既有答案 → ready）。
 */
export function deriveAiPanelState(input: AiPanelStateInput): AiPanelState {
  if (!input.configured || !input.enabled) return 'unconfigured';
  if (input.loading) return 'loading';
  const errorKind = input.errorKind;
  if (errorKind !== null && errorKind !== 'aborted') return 'error';
  const answer = input.answer;
  if (answer !== null && answer.trim().length > 0) return 'ready';
  return 'empty';
}

// ==================== ② 会话态（模块级信号源——slash-menu/summary-state 先例族） ====================

/** assistant 消息终态：streaming=流式中（text 空 = 思考态「正在思考…」）/ done=完成 /
 *  stopped=已停止（aborted 取消语义——断点弱文本「已停止生成」诚实披露）/ error=错误 */
export type AiMessageState = 'streaming' | 'done' | 'stopped' | 'error';

/** 会话消息（用户泡 / AI 回答——双形态角色区分 DESIGN §2.2；零头像零标签 240px 密度纪律） */
export interface AiSessionMessage {
  role: 'user' | 'assistant';
  text: string;
  /** 来源清单（assistant 回答随附——流首一次性事件写入；用户消息恒空数组） */
  sources: AiSourceRef[];
  /** 终态（用户消息恒 done——落定即终态） */
  state: AiMessageState;
  /** 错误分类（stopped 面携 'aborted'——取消语义承载；推导侧回落答案基分流） */
  errorKind: AiErrorKind | null;
  /** 错误中文明细（unknown 分类/状态码披露面——form-hint-error 邻接承载） */
  errorMessage: string | null;
}

/** 会话态切片（引用稳定：仅写入时整体替换——useSyncExternalStore getSnapshot 要求） */
export interface AiSessionState {
  /** 消息流（会话零消息 = 空态判据——「问出你的第一个问题」引导） */
  messages: AiSessionMessage[];
  /** 输入草稿（关闭面板不丢会话与草稿重开恢复——DESIGN §2.1 会话态归属） */
  draft: string;
  /** 在途请求 id（单飞纪律——null = 空闲；[发送]/[停止] 状态切换判据源） */
  requestId: string | null;
}

const INITIAL_STATE: AiSessionState = { messages: [], draft: '', requestId: null };

let current: AiSessionState = INITIAL_STATE;
const listeners = new Set<() => void>();

function notify(): void {
  // 快照迭代：监听器回调内再入（如退订）不破坏本次遍历（related-panel/slash-menu 同款防御）
  for (const listener of [...listeners]) {
    listener();
  }
}

/** 快照读取（useSyncExternalStore getSnapshot——引用稳定：仅写入面替换） */
export function getAiSessionState(): AiSessionState {
  return current;
}

/** 订阅（useSyncExternalStore subscribe——组件卸载自动退订零泄漏，view-state 同款） */
export function subscribeAiSession(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** 消费面 hook（AiPanel——引用稳定快照 + 自动退订） */
export function useAiSessionState(): AiSessionState {
  return useSyncExternalStore(subscribeAiSession, getAiSessionState);
}

/** 末条消息原位替换（route/fail 写面共用——不可变更新纪律） */
function replaceLastMessage(messages: AiSessionMessage[], next: AiSessionMessage): AiSessionMessage[] {
  if (messages.length === 0) return messages;
  return [...messages.slice(0, -1), next];
}

/** 输入草稿写入（textarea onChange——发送后清空由 beginAsk 承载） */
export function setAiDraft(draft: string): void {
  if (current.draft === draft) return; // 等值短路零通知（输入每键——通知面克制）
  current = { ...current, draft };
  notify();
}

/**
 * 提问落定（发送时刻——双入口共用前置）：用户消息行落定 + assistant 占位（streaming
 * 空文本 = 思考态判据）+ 在途 requestId 置位 + 草稿清空（DESIGN §2.5「草稿不锁——
 * 发送后清空」）。
 */
export function beginAsk(requestId: string, question: string): void {
  current = {
    messages: [
      ...current.messages,
      { role: 'user', text: question, sources: [], state: 'done', errorKind: null, errorMessage: null },
      { role: 'assistant', text: '', sources: [], state: 'streaming', errorKind: null, errorMessage: null }
    ],
    draft: '',
    requestId
  };
  notify();
}

/**
 * 受理失败面（invoke 信封 KbError 中文——VALIDATION「AI 端点未配置或不可用」族）：
 * 末条 assistant 占位 → error 态（errorKind='unknown'——推导侧规则③ error 命中；
 * isAiErrorRetryable('unknown')=false 重试不呈——端点修正面语义对齐）。陈旧守卫：
 * requestId 不匹配（已终态/已再入）零写入。
 */
export function failAsk(requestId: string, message: string): void {
  if (current.requestId !== requestId) return;
  const last = current.messages[current.messages.length - 1];
  if (last === undefined || last.role !== 'assistant') {
    current = { ...current, requestId: null };
    notify();
    return;
  }
  current = {
    ...current,
    messages: replaceLastMessage(current.messages, {
      ...last,
      state: 'error',
      errorKind: 'unknown',
      errorMessage: message
    }),
    requestId: null
  };
  notify();
}

/**
 * 重试面（错误态 [重试]——DESIGN §2.6「流中断裂 = 断点错误态 + [重试]（重发该问）」）：
 * 末条 error assistant 消息原位替换为全新 streaming 占位（问题重发而用户泡不重复——
 * 聊天面「重新生成」族惯例；零内容空壳归零）+ 在途 requestId 置位。发起面归组件
 * （retryAssistant 后随 kb.aiAsk 同 requestId 发射；受理失败 failAsk 陈旧守卫同链闭合）。
 * 防御守卫：末条非 assistant/error → 零写入零通知（调用侧预检同前提——正常路径恒过）。
 */
export function retryAssistant(requestId: string): void {
  const last = current.messages[current.messages.length - 1];
  if (last === undefined || last.role !== 'assistant' || last.state !== 'error') return;
  current = {
    ...current,
    messages: replaceLastMessage(current.messages, {
      role: 'assistant',
      text: '',
      sources: [],
      state: 'streaming',
      errorKind: null,
      errorMessage: null
    }),
    requestId
  };
  notify();
}

/**
 * 流事件路由（App.tsx App 级常驻订阅 onAiStream 到达——requestId 关联写入）：
 * sources 流首一次性 / delta 增量累积 / done 终态 / error 分类面（aborted → stopped
 * 取消语义非错误——EARS「可取消」；余四 kind → error 态）。非当前请求事件忽略
 * （多路复用——C96 选区卡 iter-3 自有路由面预登记，system-design §2.3 并发语义）。
 */
export function routeAiStreamEvent(event: AiStreamEvent): void {
  if (current.requestId === null || current.requestId !== event.requestId) return;
  const last = current.messages[current.messages.length - 1];
  if (last === undefined || last.role !== 'assistant') return; // 防御面（beginAsk 不变式）
  if (event.sources !== undefined) {
    current = { ...current, messages: replaceLastMessage(current.messages, { ...last, sources: event.sources }) };
    notify();
    return;
  }
  if (event.delta !== undefined) {
    current = { ...current, messages: replaceLastMessage(current.messages, { ...last, text: last.text + event.delta }) };
    notify();
    return;
  }
  if (event.done === true) {
    current = {
      ...current,
      messages: replaceLastMessage(current.messages, { ...last, state: 'done' }),
      requestId: null
    };
    notify();
    return;
  }
  if (event.error !== undefined) {
    const { kind, message } = event.error;
    current = {
      ...current,
      messages: replaceLastMessage(current.messages, {
        ...last,
        state: kind === 'aborted' ? 'stopped' : 'error',
        errorKind: kind,
        errorMessage: message
      }),
      requestId: null
    };
    notify();
  }
}

// ==================== ③ 开合信号源（related-panel.ts 同族——双入口 + Esc 关闭通道） ====================

type ToggleListener = () => void;
type CloseListener = () => void;

/** 开合信号订阅者集合（ViewerEditor 挂载订阅；Set 天然去重同引用） */
const toggleListeners = new Set<ToggleListener>();

/** Esc 关闭通道监听（单槽位：ViewerEditor 仅面板打开期间注册——注册即开态） */
let closeListener: CloseListener | null = null;

/** 订阅开合信号，返回退订函数（useEffect 挂载订阅模式——related-panel/attributes-toggle 同款形态） */
export function onToggleAiPanel(listener: ToggleListener): () => void {
  toggleListeners.add(listener);
  return () => {
    toggleListeners.delete(listener);
  };
}

/** 发出开合信号（双入口共享同一函数入口：动作行「AI」按钮 / 命令面板 ai.ask 动作） */
export function toggleAiPanel(): void {
  // 快照迭代：监听器回调内再入（如退订）不破坏本次遍历
  for (const listener of [...toggleListeners]) {
    listener();
  }
}

/** 注册 Esc 关闭通道（ViewerEditor 仅面板打开期间注册；返回退订函数——同 listener 判定防误清） */
export function onRequestAiPanelClose(listener: CloseListener): () => void {
  closeListener = listener;
  return () => {
    if (closeListener === listener) closeListener = null;
  };
}

/** closeTopLayer 尝试关闭 AI 面板：true = 曾打开且已请求关闭（序层消费）；false = 未打开（序表续下） */
export function tryCloseAiPanel(): boolean {
  if (closeListener === null) return false;
  closeListener();
  return true;
}