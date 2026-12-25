/**
 * vitest 收集范围修正（2026-12-23，expert-team-20 批 1 迭代 2 · C91 施工序）。
 *
 * 修正缘由：仓库此前无 vitest 配置文件，npm test（vitest run）跑在纯默认配置下，
 * deliverables 交付区内 expert-team-20/snapshots 的测试快照副本（iter-1 tokens.test.ts 等）
 * 被误收集——实测 103 文件/1877 例，偏离真实基线 102 文件/1864 例（快照纪律产物
 * 不应参与产品测试计数）。electron.vite.config.ts 不被 vitest 读取且无 test 段，
 * 故新建本文件显式声明收集边界。
 *
 * 注意：test.exclude 显式配置会整体覆盖 vitest 2.1 默认排除项，必须全量重列默认项
 * （node_modules、dist、cypress、点目录、构建配置族），再追加本仓特有排除面：
 * deliverables（交付文档与迭代快照区，含测试文件副本，非产品测试）、
 * out 与 dist-mcp（electron-vite 与 esbuild 构建产物，防产物内测试副本误收集）。
 *
 * 全 src 零 @renderer 别名引用（编排者 2026-12-23 扫描确认），无需配置 resolve.alias。
 */
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    exclude: [
      // —— vitest 2.1 默认排除项（显式配置覆盖默认值，必须全量重列）——
      '**/node_modules/**',
      '**/dist/**',
      '**/cypress/**',
      '**/.{idea,git,cache,output,temp}/**',
      '**/{karma,rollup,webpack,vite,vitest,jest,ava,babel,nyc,cypress,tsup,build,eslint,prettier}.config.*',
      // —— 本仓追加排除面（快照区与构建产物区）——
      '**/deliverables/**',
      '**/out/**',
      '**/dist-mcp/**'
    ]
  }
});