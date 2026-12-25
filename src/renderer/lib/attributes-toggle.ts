/**
 * 属性分区开合信号（0.17.0 批次 1 C83；DESIGN §3.1 双入口纪律）：命令面板动作
 * note.attributes 与 ViewerEditor 动作行「属性」按钮双入口共享同一信号源（OQ9 双入口
 * 原则——防行为分叉）。分区开合态为会话瞬态不落盘（§3.1 uiux 判定表「组件本地 state」档
 * ——store.ts 零触碰纪律下模块级发布订阅为唯一共享面）。
 * 纯模块零 DOM 零 IPC 零落盘；ViewerEditor 挂载订阅（卸载自动退订）。
 */

type ToggleListener = () => void;

/** 订阅者集合（ViewerEditor 挂载订阅；Set 天然去重同引用） */
const listeners = new Set<ToggleListener>();

/** 订阅开合信号，返回退订函数（useEffect 挂载订阅模式——App.tsx 推送订阅同款形态） */
export function onToggleAttributesSection(listener: ToggleListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** 发出开合信号（双入口共享同一函数入口：命令面板动作 / 动作行按钮） */
export function toggleAttributesSection(): void {
  // 快照迭代：监听器回调内再入（如退订）不破坏本次遍历
  for (const listener of [...listeners]) {
    listener();
  }
}