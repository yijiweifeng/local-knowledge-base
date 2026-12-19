#!/usr/bin/env node
/**
 * 本地开发时用 tsx 直跑 MCP server 的 TS 源码，便于用 MCP Inspector 调试。
 * 用法：node scripts/dev-mcp.mjs --root <知识库根目录>
 * 配合 Inspector：npx @modelcontextprotocol/inspector node scripts/dev-mcp.mjs --root D:/my-kb
 */
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const tsxCli = join(projectRoot, 'node_modules', 'tsx', 'dist', 'cli.mjs');
const entry = join(projectRoot, 'src', 'mcp', 'bin.ts');

const child = spawn(process.execPath, [tsxCli, entry, ...process.argv.slice(2)], {
  stdio: 'inherit',
  cwd: projectRoot
});

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 0);
});