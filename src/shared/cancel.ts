/**
 * 「用户取消」的跨层共享契约：消息文案与错误码组合。
 * - 主进程（video-fetcher / media-service / ipc-handlers）用它构造取消错误；
 * - 渲染层（VideoSaver）用它把取消识别为正常操作（不弹红色错误）；
 * - 双方 import 同一常量，避免用散落的字符串字面量比对。
 * 纯常量模块，零依赖，main / renderer / 测试均可安全导入。
 */
import type { IpcErrorCode } from './ipc';

/** 用户主动取消时主进程抛出的错误消息（渲染层据此判定「已取消」） */
export const CANCELLED_MESSAGE = '已取消';

/** 该消息 + 错误码的组合 = 用户主动取消（唯一判定入口） */
export const CANCELLED_CODE: IpcErrorCode = 'VALIDATION';

/** 判定渲染层收到的错误是否为「用户取消」（KbError 携带 code 与 message） */
export function isCancelledError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  return err.message === CANCELLED_MESSAGE && err.code === CANCELLED_CODE;
}
