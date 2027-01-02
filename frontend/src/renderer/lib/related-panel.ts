/**
 * 相关面板开合信号（0.17.0 批次 1 C88；DESIGN §4.2/§4.5/§4.6）：命令面板动作
 * note.related 与 ViewerEditor 动作行「相关」按钮双入口共享同一信号源（OQ9 双入口
 * 原则——防行为分叉；attributes-toggle 同族先例）。面板开合态为会话瞬态不落盘
 * （uiux §5.4 判定表「组件本地 state」档——C83 会话态不落盘先例，store.ts 零触碰
 * 纪律下模块级发布订阅为唯一共享面）。
 *
 * 互斥组第五成员语义（DESIGN §4.1 / system-design §4.5 裁定；互斥行为由 ViewerEditor
 * 承载）：开本面板必关其余四（setViewerPanel(null) 既有互斥语义零新逻辑）；其余四
 * 任一打开经 ViewerEditor effect 反向收起本面板（双向互斥——同槽位 z-45/240px 几何）。
 *
 * Esc 关闭：closeTopLayer 序表 relatedPanel 层（hitsPreview 之后 captureOverlay 之前——
 * §4.5 插位）经本信号源读开态并请求关闭（注册即开态：ViewerEditor 仅在面板打开期间
 * 注册关闭通道，关闭/卸载自动退订）；关闭伴随焦点回还「相关」按钮（§4.6 P1 零顺延）。
 * 纯模块零 DOM 零 IPC 零落盘；ViewerEditor 挂载订阅（卸载自动退订）。
 */

type ToggleListener = () => void;
type CloseListener = () => void;

/** 开合信号订阅者集合（ViewerEditor 挂载订阅；Set 天然去重同引用） */
const toggleListeners = new Set<ToggleListener>();

/** Esc 关闭通道监听（单槽位：ViewerEditor 仅面板打开期间注册——注册即开态） */
let closeListener: CloseListener | null = null;

/** 订阅开合信号，返回退订函数（useEffect 挂载订阅模式——attributes-toggle 同款形态） */
export function onToggleRelatedPanel(listener: ToggleListener): () => void {
  toggleListeners.add(listener);
  return () => {
    toggleListeners.delete(listener);
  };
}

/** 发出开合信号（双入口共享同一函数入口：命令面板动作 / 动作行按钮） */
export function toggleRelatedPanel(): void {
  // 快照迭代：监听器回调内再入（如退订）不破坏本次遍历
  for (const listener of [...toggleListeners]) {
    listener();
  }
}

/** 注册 Esc 关闭通道（ViewerEditor 仅面板打开期间注册；返回退订函数——同 listener 判定防误清） */
export function onRequestRelatedPanelClose(listener: CloseListener): () => void {
  closeListener = listener;
  return () => {
    if (closeListener === listener) closeListener = null;
  };
}

/** closeTopLayer 尝试关闭相关面板：true = 曾打开且已请求关闭（序层消费）；false = 未打开（序表续下） */
export function tryCloseRelatedPanel(): boolean {
  if (closeListener === null) return false;
  closeListener();
  return true;
}