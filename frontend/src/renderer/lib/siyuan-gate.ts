/**
 * 思源入口前置门槛（C22，v0.8.0 批次 1；逻辑逐字抽取自 App.tsx 原 gateSiyuan，顶栏行为零变化）：
 * 未配置 → 提示并打开设置；未通过测试（含只读）→ 说明原因并打开设置。
 * 顶栏按钮（App.tsx onPushClick/onPullClick）与命令面板动作（commands.ts）共用——
 * 提示文案与顶栏逐字一致（PRD「复用顶栏既有 gate 门槛与提示文案」的落点）。
 */
import { store } from '../state/store';

/**
 * 思源操作门槛检查：通过返回 true；不通过返回 false（状态栏中文提示 + 打开设置，调用方无需重复提示）。
 * 配置从 store 快照读取（与顶栏按钮同一数据源，行为一致）。
 */
export function gateSiyuan(): boolean {
  const siyuan = store.getSnapshot().config?.siyuan;
  if (siyuan === undefined || siyuan.baseUrl.trim().length === 0 || !siyuan.hasToken) {
    store.set({ statusMessage: { kind: 'error', text: '请先在设置中配置思源地址与 Token' }, settingsOpen: true });
    return false;
  }
  if (!siyuan.connectionPassed) {
    const text = siyuan.connection.readonly
      ? '已连接，但该实例为只读模式：无法推送，也无法拉取。请关闭思源的只读模式后再试。'
      : '思源连接测试尚未通过，请先在设置中完成「测试连接」。';
    store.set({ statusMessage: { kind: 'error', text }, settingsOpen: true });
    return false;
  }
  return true;
}