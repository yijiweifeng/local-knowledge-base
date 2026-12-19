/**
 * buildMcpCommand 单测：MCP 子进程命令行组装（打包/开发环境、传输方式与端口参数）。
 */
import { describe, expect, it } from 'vitest';
import { join } from 'node:path';
import { buildMcpCommand, type McpRuntime } from '../mcp-command';
import type { McpConfig } from '../../shared/types';

const rt: McpRuntime = {
  isPackaged: false,
  execPath: 'C:\\app\\LocalKnowledgeBase.exe',
  resourcesPath: 'C:\\app\\resources',
  projectRoot: 'F:\\proj',
  exists: () => true
};

const STDIO: McpConfig = { transport: 'stdio', port: 37321, autoStart: true };
const HTTP: McpConfig = { transport: 'http', port: 40000, autoStart: true };

describe('buildMcpCommand', () => {
  it('打包环境：以 ELECTRON_RUN_AS_NODE 运行 resources/mcp/bin.js，带知识库目录与索引目录', () => {
    const cmd = buildMcpCommand({ ...rt, isPackaged: true }, 'F:\\kb', 'C:\\appdata\\index', STDIO);
    expect(cmd.command).toBe('C:\\app\\LocalKnowledgeBase.exe');
    expect(cmd.args).toEqual([
      join('C:\\app\\resources', 'mcp', 'bin.js'),
      '--root',
      'F:\\kb',
      '--index-dir',
      'C:\\appdata\\index',
      '--transport',
      'stdio'
    ]);
    expect(cmd.env).toEqual({ ELECTRON_RUN_AS_NODE: '1' });
  });

  it('启动参数取本次要启动的配置：首次以 http 启动时必须带 --transport http 与端口', () => {
    // 回归：此前取「上一次启动的配置」，首次以 http 启动时实际拉起的是 stdio，随后等端口超时
    const cmd = buildMcpCommand({ ...rt, isPackaged: true }, 'F:\\kb', 'C:\\appdata\\index', HTTP);
    expect(cmd.args.slice(-4)).toEqual(['--transport', 'http', '--port', '40000']);
  });

  it('stdio 模式不带 --port', () => {
    const cmd = buildMcpCommand({ ...rt, isPackaged: true }, 'F:\\kb', 'C:\\appdata\\index', STDIO);
    expect(cmd.args).not.toContain('--port');
  });

  it('开发环境：有 esbuild 产物时运行产物', () => {
    const cmd = buildMcpCommand(rt, 'F:\\kb', 'C:\\appdata\\index', STDIO);
    expect(cmd.args[0]).toBe(join('F:\\proj', 'dist-mcp', 'bin.js'));
    expect(cmd.env).toEqual({ ELECTRON_RUN_AS_NODE: '1' });
  });

  it('开发环境：无产物时回退 tsx 直跑 TS 源码', () => {
    const cmd = buildMcpCommand({ ...rt, exists: () => false }, 'F:\\kb', 'C:\\appdata\\index', HTTP);
    expect(cmd.args.slice(0, 2)).toEqual([
      join('F:\\proj', 'node_modules', 'tsx', 'dist', 'cli.mjs'),
      join('F:\\proj', 'src', 'mcp', 'bin.ts')
    ]);
    expect(cmd.args.slice(-4)).toEqual(['--transport', 'http', '--port', '40000']);
  });
});
