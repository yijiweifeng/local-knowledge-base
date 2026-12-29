import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'electron-vite';
import react from '@vitejs/plugin-react';

/**
 * electron-vite 三入口构建配置：
 * - main    → out/main（Electron 主进程，Node 环境）
 * - preload → out/preload（安全桥，CJS）
 * - renderer → out/renderer（React 渲染层，index.html 在项目根）
 * MCP 独立入口由 build:mcp 脚本（esbuild）单独产出 dist-mcp/bin.js。
 *
 * v0.38.0 CR-04：renderer define 注入 __APP_VERSION__（package.json version 单一来源
 * 构建期读取——AboutDialog 版本号显示面零新 IPC 频道；src/types/app-version.d.ts
 * 全局声明件承载 TS 面）。
 */
const pkg = JSON.parse(readFileSync(resolve(__dirname, 'package.json'), 'utf8')) as { version: string };

export default defineConfig({
  main: {},
  preload: {},
  renderer: {
    root: '.',
    define: {
      __APP_VERSION__: JSON.stringify(pkg.version)
    },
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