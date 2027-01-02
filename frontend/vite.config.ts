import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * 渲染层构建（与 Electron 版 electron.vite.config.ts renderer 段同源）：
 * - __APP_VERSION__ define 注入（package.json version 单一来源，AboutDialog 版本号显示面）；
 * - 入口 index.html（/src/renderer/main.tsx）；产物 dist/ → Tauri frontendDist。
 * window.kb shim 为 public/kb-bridge.js（传统 script，不经打包，index.html 先于 bundle 加载）。
 */
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version)
  },
  plugins: [react()],
  build: {
    outDir: 'dist'
  }
});