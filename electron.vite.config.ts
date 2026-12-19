import { resolve } from 'node:path';
import { defineConfig } from 'electron-vite';
import react from '@vitejs/plugin-react';

/**
 * electron-vite 三入口构建配置：
 * - main    → out/main（Electron 主进程，Node 环境）
 * - preload → out/preload（安全桥，CJS）
 * - renderer → out/renderer（React 渲染层，index.html 在项目根）
 * MCP 独立入口由 build:mcp 脚本（esbuild）单独产出 dist-mcp/bin.js。
 */
export default defineConfig({
  main: {},
  preload: {},
  renderer: {
    root: '.',
    resolve: {
      alias: {
        '@renderer': resolve(__dirname, 'src/renderer')
      }
    },
    plugins: [react()],
    build: {
      outDir: 'out/renderer',
      rollupOptions: {
        input: resolve(__dirname, 'index.html')
      }
    }
  }
});