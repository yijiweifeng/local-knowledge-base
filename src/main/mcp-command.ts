/**
 * MCP 子进程启动参数组装（纯函数，不依赖 electron，可直接单测）。
 * 打包环境：Electron 可执行文件 + ELECTRON_RUN_AS_NODE=1 运行 extraResources/mcp/bin.js；
 * 开发环境：优先运行 esbuild 产物 dist-mcp/bin.js，缺失时回退 tsx 直跑 TS 源码。
 */
import { join } from 'node:path';
import type { McpConfig } from '../shared/types';

/** 运行环境事实（由主进程在调用时采集） */
export interface McpRuntime {
  isPackaged: boolean;
  /** 当前可执行文件（打包后即 Electron 主程序，以 ELECTRON_RUN_AS_NODE 当纯 Node 用） */
  execPath: string;
  /** 应用 resources 目录（打包环境） */
  resourcesPath: string;
  /** 项目根目录（开发环境） */
  projectRoot: string;
  exists(file: string): boolean;
}

export interface McpCommand {
  command: string;
  args: string[];
  env: Record<string, string>;
}

/**
 * 组装子进程命令行。
 * cfg 为「本次要启动的配置」——启动参数必须取它，不能取上一次启动时的配置
 * （否则改了传输方式/端口后，首次启动仍按旧值拉起）。
 */
export function buildMcpCommand(
  rt: McpRuntime,
  kbRoot: string,
  indexDir: string,
  cfg: McpConfig
): McpCommand {
  const args = ['--root', kbRoot, '--index-dir', indexDir, '--transport', cfg.transport];
  if (cfg.transport === 'http') {
    args.push('--port', String(cfg.port));
  }
  // C94 读写权限开关传输面（ADR-006）：allowWrites=false → --no-write-tools CLI 参数
  // （MCP 进程零接触应用配置——architecture §1.5 隔离边界三保证；零键增量——
  // 键缺失/true = 零附加参数现状零回归）
  if (cfg.allowWrites === false) {
    args.push('--no-write-tools');
  }

  if (rt.isPackaged) {
    return {
      command: rt.execPath,
      args: [join(rt.resourcesPath, 'mcp', 'bin.js'), ...args],
      env: { ELECTRON_RUN_AS_NODE: '1' }
    };
  }

  const bundlePath = join(rt.projectRoot, 'dist-mcp', 'bin.js');
  if (rt.exists(bundlePath)) {
    return { command: rt.execPath, args: [bundlePath, ...args], env: { ELECTRON_RUN_AS_NODE: '1' } };
  }
  // 无 esbuild 产物时回退 tsx 直跑 TS 源码（依赖 devDependencies）
  const tsxCli = join(rt.projectRoot, 'node_modules', 'tsx', 'dist', 'cli.mjs');
  const entry = join(rt.projectRoot, 'src', 'mcp', 'bin.ts');
  return { command: rt.execPath, args: [tsxCli, entry, ...args], env: { ELECTRON_RUN_AS_NODE: '1' } };
}
