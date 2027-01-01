/**
 * 错误映射表（CR-10，expert-team-28 iter-1 v0.40.0）：KbError code → 中文标题，
 * 未知错误统一「操作失败」。原始 err.message 只进 ErrorNotice 详情折叠区，标题永不
 * 透传原始消息。L2 触发点（保存 / 备份 / 同步 / 导入 / 导出 / 批量）显式调用
 * showErrorNotice；run() 单槽状态栏行为不变。
 */
import { KbError } from '../api/kb';
import { store, type ErrorNoticeState } from '../state/store';

const TITLE_BY_CODE: Record<string, string> = {
  CONFLICT: '保存冲突',
  NOT_FOUND: '未找到目标',
  INVALID_PATH: '路径无效',
  VALIDATION: '输入校验失败',
  INTERNAL: '内部错误'
};

/** 错误 → 中文标题（KbError 按 code 映射；其余错误统一「操作失败」） */
export function errorTitle(err: unknown): string {
  if (err instanceof KbError) return TITLE_BY_CODE[err.code] ?? '操作失败';
  return '操作失败';
}

/** 错误 → 详情文案（原始 message，仅供折叠区） */
function errorDetail(err: unknown): string {
  if (err instanceof Error) return err.message;
  return String(err);
}

export interface ShowErrorNoticeOptions {
  /** 显式标题；缺省时由 err 经 errorTitle 映射 */
  title?: string;
  /** 显式详情；缺省时由 err 取原始 message（仅 err 提供时） */
  detail?: string;
  /** 触发错误（缺省 title / detail 的来源） */
  err?: unknown;
  /** 安全重入重试（保存 / 刷新类）；破坏性操作不传 */
  retry?: ErrorNoticeState['retry'];
}

/** 呈现 L2 持久错误通知（单槽：覆盖旧通知；无自动消失计时器） */
export function showErrorNotice(options: ShowErrorNoticeOptions): void {
  const notice: ErrorNoticeState = {
    title: options.title ?? (options.err !== undefined ? errorTitle(options.err) : '操作失败'),
    ...(options.detail !== undefined || options.err !== undefined
      ? { detail: options.detail ?? (options.err !== undefined ? errorDetail(options.err) : undefined) }
      : {}),
    ...(options.retry !== undefined ? { retry: options.retry } : {})
  };
  store.set({ errorNotice: notice });
}
