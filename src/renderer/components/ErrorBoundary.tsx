/**
 * CR-07 渲染层错误边界（expert-team-27 it1 v0.37.0）：渲染崩溃兜底——此前任何组件渲染
 * 异常击穿整窗白屏零恢复路径（main.tsx 直接 createRoot 实读）。兜底 UI = modal-mask 家族
 * 形态（与 ConfirmDialog 同族视觉）：错误摘要 + 数据安全感文案（笔记已落盘）+ 重载按钮；
 * componentDidCatch console 留痕 + reportError 上报（it1 登记「it3 CR-05 日志落盘面接线后
 * 升级 reportError 通道」——it3 v0.39.0 兑现：window-error/unhandled-rejection 同族第三
 * 捕获面，主进程日志落盘 userData/logs/）。getDerivedStateFromError 同步捕获 + 边界内状态隔离。
 */
import { Component, createRef, type ErrorInfo, type ReactNode } from 'react';
import { kb } from '../api/kb';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };
  /** CR-11 豁免面（expert-team-28 iter-1）：兜底出现时聚焦「重新加载界面」，不做焦点陷阱 */
  private reloadRef = createRef<HTMLButtonElement>();

  componentDidUpdate(_prevProps: ErrorBoundaryProps, prevState: ErrorBoundaryState): void {
    if (prevState.error === null && this.state.error !== null) {
      this.reloadRef.current?.focus({ preventScroll: true });
    }
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[renderer] 未捕获渲染异常：', error, info.componentStack);
    // CR-05 报错通道上报（it3 v0.39.0——fire-and-forget 零抛错：上报失败不影响兜底 UI 呈现）
    kb.reportError({
      source: 'render-error-boundary',
      message: error.message,
      stack: error.stack ?? info.componentStack ?? undefined
    });
  }

  render(): ReactNode {
    if (this.state.error === null) return this.props.children;
    return (
      <div className="modal-mask">
        <div className="modal" role="alert">
          <div className="modal-title">界面出了点问题</div>
          <div className="form-row">
            <div className="form-hint">
              界面遇到了未捕获的异常。您的笔记是安全的——所有已保存的内容均已落盘。
            </div>
            <div className="form-hint text-dim confirm-message">{this.state.error.message}</div>
          </div>
          <div className="modal-actions">
            <button ref={this.reloadRef} className="btn btn-primary" onClick={() => window.location.reload()}>
              重新加载界面
            </button>
          </div>
        </div>
      </div>
    );
  }
}