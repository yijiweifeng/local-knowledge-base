/**
 * 渲染层挂载入口。
 */
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles/global.css';

const container = document.getElementById('root');
if (!container) {
  throw new Error('渲染层挂载失败：未找到 #root 节点');
}

createRoot(container).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);