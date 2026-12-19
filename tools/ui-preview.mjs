/**
 * UI 视觉自检 harness：静态复刻渲染层 DOM 结构（顶栏/侧栏/列表/阅读区/状态栏/弹窗），
 * 引用真实 global.css，供无头浏览器截图做设计走查。不启动应用本体。
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const CSS = '../src/renderer/styles/global.css';

const topbar = `
    <header class="topbar">
      <div class="topbar-brand">本地知识库</div>
      <div class="search-bar">
        <input class="search-input" placeholder="全文检索（中文/英文，多词为且关系）…" />
        <kbd class="search-kbd">Ctrl K</kbd>
      </div>
      <div class="topbar-actions">
        <button class="btn btn-primary">新建笔记</button>
        <button class="btn">收藏链接</button>
        <button class="btn">保存视频</button>
        <button class="btn">设置</button>
      </div>
    </header>`;

const sidebar = `
    <aside class="sidebar">
      <div class="sidebar-section">
        <div class="sidebar-title">类型</div>
        <div class="type-list">
          <button class="type-item">全部<span class="type-count">16</span></button>
          <button class="type-item active">图文<span class="type-count">14</span></button>
          <button class="type-item">链接<span class="type-count">1</span></button>
          <button class="type-item">视频<span class="type-count">1</span></button>
        </div>
      </div>
      <div class="sidebar-section">
        <div class="sidebar-title">标签</div>
        <div class="tag-list">
          <button class="tag-item">不限</button>
          <button class="tag-item active">Redis</button>
          <button class="tag-item">消息队列</button>
          <button class="tag-item">Spring</button>
          <button class="tag-item">MySQL</button>
          <button class="tag-item">JVM</button>
        </div>
      </div>
    </aside>`;

const listItems = [
  {
    badge: 'note', label: '图文', active: true,
    title: 'Spring Boot 整合 Redis 与消息队列实战笔记',
    snippet: '本文记录 Spring Boot 2.7 整合 Redis（Lettuce）与 RabbitMQ 的完整配置、连接池参数与常用 API 示例…',
    tags: ['Redis', '消息队列'], time: '2026-12-10 21:03'
  },
  {
    badge: 'note', label: '图文', active: false,
    title: 'SE80 对象导航与调试技巧汇总',
    snippet: 'SE80 是 ABAP 开发的核心导航入口，本文整理对象浏览、断点调试与变量监视的常用操作路径…',
    tags: ['ABAP', 'SAP'], time: '2026-12-09 18:44'
  },
  {
    badge: 'link', label: '链接', active: false,
    title: 'React 官方文档 — Hooks 参考',
    snippet: 'https://react.dev/reference/react/hooks',
    tags: ['React'], time: '2026-12-08 10:12'
  },
  {
    badge: 'video', label: '视频', active: false,
    title: 'MySQL 索引优化实战演示',
    snippet: 'media/videos/mysql-index.mp4 · 仅保存路径引用',
    tags: ['MySQL'], time: '2026-12-07 15:30'
  }
];

const itemList = `
    <section class="item-list">
      <div class="list-header">共 4 条</div>
      ${listItems.map((it) => `
      <div class="list-item${it.active ? ' active' : ''}">
        <div class="list-item-title"><span class="badge badge-${it.badge}">${it.label}</span><span>${it.title}</span></div>
        <div class="list-item-snippet">${it.snippet}</div>
        <div class="list-item-meta">${it.tags.map((t) => `<span class="tag-chip">${t}</span>`).join('')}<span class="list-item-time">${it.time}</span></div>
      </div>`).join('')}
    </section>`;

const viewer = `
    <main class="viewer">
      <header class="viewer-header">
        <h2 class="viewer-title">Spring Boot 整合 Redis 与消息队列实战笔记</h2>
        <div class="viewer-actions">
          <button class="btn">编辑</button>
          <button class="btn btn-danger">删除</button>
        </div>
      </header>
      <div class="viewer-meta">
        <span class="badge badge-note">note</span>
        <span class="tag-chip">Redis</span>
        <span class="tag-chip">消息队列</span>
        <span class="viewer-time">更新于 2026-12-10 21:03:11（UTC）</span>
      </div>
      <article class="viewer-body markdown-body">
        <h2>一、环境准备</h2>
        <p>依赖 <code>spring-boot-starter-data-redis</code> 与 <code>spring-boot-starter-amqp</code>，版本对应关系如下表。</p>
        <table>
          <thead><tr><th>组件</th><th>版本</th><th>说明</th></tr></thead>
          <tbody>
            <tr><td>Redis</td><td>7.2</td><td>开启 AOF 持久化</td></tr>
            <tr><td>RabbitMQ</td><td>3.13</td><td>管理端口 15672</td></tr>
          </tbody>
        </table>
        <h2>二、核心配置</h2>
        <pre><code>spring:
  redis:
    host: 127.0.0.1
    port: 6379
    lettuce:
      pool:
        max-active: 16</code></pre>
        <blockquote><p>生产环境务必开启密码与 ACL，避免 Redis 裸奔。</p></blockquote>
        <ul>
          <li>连接池按 QPS 与 RT 估算 <code>max-active</code>；</li>
          <li>序列化统一 <mark>Jackson JSON</mark>，避免 JDK 序列化的兼容问题。</li>
        </ul>
        <p>延伸阅读：<a href="#">Spring Data Redis 官方参考</a>。</p>
      </article>
    </main>`;

const statusbar = `
    <footer class="status-bar">
      <span class="status-item">16 条笔记</span>
      <span class="status-item">标签过滤：Redis</span>
      <span class="status-item status-path">C:\\Users\\87110\\AppData\\Roaming\\local-knowledge-base\\kb</span>
      <span class="status-spacer"></span>
      <span class="status-item"><span class="mcp-dot on"></span>MCP 运行中</span>
    </footer>`;

function page(body) {
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<link rel="stylesheet" href="${CSS}" />
<title>UI 预览</title>
<style>html,body,#root{height:100%;}</style>
</head>
<body>
<div class="app">
${body}
</div>
</body>
</html>`;
}

const modal = `
    ${topbar}
    <div class="app-body">
${sidebar}
${itemList}
${viewer}
    </div>
    ${statusbar}
    <div class="modal-mask">
      <div class="modal">
        <div class="modal-title">设置</div>
        <div class="form-row">
          <label class="form-label">知识库根目录</label>
          <div class="form-inline">
            <input class="editor-input" value="C:\\Users\\87110\\AppData\\Roaming\\local-knowledge-base\\kb" readOnly />
            <button class="btn">更换…</button>
          </div>
          <div class="form-hint">笔记存于 notes/，媒体存于 media/；更换后列表自动刷新。</div>
        </div>
        <div class="form-row">
          <label class="form-label">媒体目录布局</label>
          <div class="radio-group">
            <label><input type="radio" name="layout" checked /> 固定子目录（images/、videos/）</label>
            <label><input type="radio" name="layout" /> 平铺</label>
          </div>
        </div>
        <div class="settings-divider"></div>
        <div class="modal-actions">
          <button class="btn btn-primary">关闭</button>
        </div>
      </div>
    </div>`;

writeFileSync(join(here, 'ui-preview-main.html'), page(`
${topbar}
    <div class="app-body">
${sidebar}
${itemList}
${viewer}
    </div>
${statusbar}`));

writeFileSync(join(here, 'ui-preview-modal.html'), page(modal));
console.log('preview html written');