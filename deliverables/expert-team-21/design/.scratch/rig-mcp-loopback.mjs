/**
 * Phase 4 rig——MCP 双端同源回环回归（spec §12 步 4 承载；本轮零 MCP 增量回归）
 * - 实例 1（缺省写权限）：StdioClientTransport 拉起 dist-mcp/bin.js --root vault-ui --index-dir
 *   rig 临时索引目录 → tools/list 零增量核对（基线 18：读 13 + 写 5）→ list_due_cards 真实队列
 *   （F-1 修复 registerCardsFromMark 承载面——vault-ui 种子 srs 围栏卡到期队列）→ get_vault_stats 面；
 * - 实例 2（--no-write-tools）：tools/list 稳定（拒写非列表隐藏——C94/ADR-006 口径）→ 写工具调用
 *   → isError + 披露文案「写权限已关闭：该工具需要写入权限，请在 设置 → MCP 服务 中开启。」逐字核对；
 * - 零触纪律：--root 指向 rig 种子库（真实库零触达）；--index-dir 落 rig 临时目录（零真实 userData）；
 *   零网络（stdio 本地进程）；零写副作用（实例 2 拒写面）；运行毕子进程随 transport close 终结。
 * 运行：node deliverables/expert-team-21/design/.scratch/rig-mcp-loopback.mjs
 */
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const PROJECT = 'E:/workspace/商城/knowledge-base';
const RIG = 'C:/Users/87110/AppData/Local/Temp/kb-rig-0.21.0';
const VAULT_UI = join(RIG, 'vault-ui');
const BIN = join(PROJECT, 'dist-mcp', 'bin.js');
const EVID = join(PROJECT, 'deliverables/expert-team-21/rig-0.21.0/evidence');
const BASELINE_TOOLS = 18;
const DENIED_TEXT = '写权限已关闭：该工具需要写入权限，请在 设置 → MCP 服务 中开启。';
const ev = { session: 'mcp-loopback', steps: [], startedAt: new Date().toISOString() };
const step = (name, data) => { ev.steps.push({ name, ...data }); console.log(`[step] ${name}: ${JSON.stringify(data).slice(0, 300)}`); };

async function connect(extraArgs, tag) {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [BIN, '--root', VAULT_UI, '--transport', 'stdio', '--index-dir', join(RIG, `index-mcp-${tag}`), ...extraArgs],
    cwd: PROJECT,
  });
  const client = new Client({ name: 'rig-loopback', version: '0.0.0' }, { capabilities: {} });
  await client.connect(transport);
  return { client, transport };
}

const textOf = (res) => (res?.content ?? []).map((c) => c.text ?? '').join('\n');

async function main() {
  // ---- 实例 1：缺省写权限 ----
  {
    const { client, transport } = await connect([], 'default');
    try {
      const listed = await client.listTools();
      const names = (listed.tools ?? []).map((t) => t.name).sort();
      step('tools-list', { count: names.length, baseline: BASELINE_TOOLS, zeroIncrement: names.length === BASELINE_TOOLS, names });
      const due = await client.callTool({ name: 'list_due_cards', arguments: {} });
      step('list-due-cards', { isError: due.isError ?? false, textHead: textOf(due).slice(0, 400) });
      const stats = await client.callTool({ name: 'get_vault_stats', arguments: {} });
      step('get-vault-stats', { isError: stats.isError ?? false, textHead: textOf(stats).slice(0, 300) });
    } finally {
      try { await client.close(); } catch { /* noop */ }
      try { await transport.close(); } catch { /* noop */ }
    }
  }
  // ---- 实例 2：--no-write-tools 拒写披露面 ----
  {
    const { client, transport } = await connect(['--no-write-tools'], 'nowrite');
    try {
      const listed = await client.listTools();
      const names = (listed.tools ?? []).map((t) => t.name).sort();
      step('tools-list-nowrite', { count: names.length, listStable: names.length === BASELINE_TOOLS, writeToolsStillListed: ['save_note', 'update_note', 'delete_note', 'rename_tag', 'restore_note'].every((n) => names.includes(n)) });
      const denied = await client.callTool({ name: 'save_note', arguments: { title: 'rig-拒写探针', content: '不应落盘' } });
      step('write-denied', { isError: denied.isError ?? false, text: textOf(denied).slice(0, 200), matchesFinalCopy: textOf(denied).includes(DENIED_TEXT) });
      const denied2 = await client.callTool({ name: 'delete_note', arguments: { id: 'x' } });
      step('write-denied-2', { isError: denied2.isError ?? false, matchesFinalCopy: textOf(denied2).includes(DENIED_TEXT) });
    } finally {
      try { await client.close(); } catch { /* noop */ }
      try { await transport.close(); } catch { /* noop */ }
    }
  }
  ev.finishedAt = new Date().toISOString();
  writeFileSync(join(EVID, 'mcp-loopback.json'), JSON.stringify(ev, null, 1), 'utf8');
  console.log('[done] mcp-loopback → mcp-loopback.json');
}

void main().catch((e) => {
  console.error('FATAL:', e);
  ev.fatal = String(e?.message ?? e).slice(0, 300);
  writeFileSync(join(EVID, 'mcp-loopback.json'), JSON.stringify(ev, null, 1), 'utf8');
  process.exitCode = 1;
});