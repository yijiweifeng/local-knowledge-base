/**
 * 渲染层挂载入口。
 */
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
// CR-07 渲染层错误边界（expert-team-27 it1 v0.37.0——渲染崩溃兜底：此前异常击穿整窗白屏零恢复）
import { ErrorBoundary } from './components/ErrorBoundary';
// CR-05 渲染进程报错通道（expert-team-27 it3 v0.39.0——window.onerror/unhandledrejection
// 捕获 → kb:reportError 主进程日志落盘；ErrorBoundary componentDidCatch 同族第三捕获面）
import { kb } from './api/kb';
import './styles/global.css';

// CR-05 渲染进程报错通道接线（挂载前安装——捕获面先于组件树存在；fire-and-forget 零抛错，
// kb.reportError 包装内置 try/catch 防御 preload 未就绪极端场景）
window.addEventListener('error', (event) => {
  kb.reportError({
    source: 'window-error',
    message: event.message,
    stack: event.error instanceof Error ? event.error.stack : undefined
  });
});
window.addEventListener('unhandledrejection', (event) => {
  const reason = event.reason;
  kb.reportError({
    source: 'unhandled-rejection',
    message: reason instanceof Error ? reason.message : String(reason),
    stack: reason instanceof Error ? reason.stack : undefined
  });
});

const container = document.getElementById('root');
if (!container) {
  throw new Error('渲染层挂载失败：未找到 #root 节点');
}

createRoot(container).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);