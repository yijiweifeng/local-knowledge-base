/**
 * Phase 4 rig 会话 4b——大库 listAll IPC 计时补证（会话 4 S4-1 超时补承载）
 * 背景：会话 4 S4-1 在索引构建未就绪窗内发起 noteList IPC → 主进程 CPU Bound 索引构建饥饿
 * 致 CDP evaluate 30s 超时（S4-2 紧随其后 StatusBar 10000 条自证索引就绪）。本承载：
 * - R-0 就绪窗探测：status-bar 就绪后以页内 Promise.race(4s) 轮询 noteList 首次完整返回，
 *   登记「status-bar→索引就绪」滞后 ms（大库冷启动真实承载面）；
 * - R-1 就绪后 listAll IPC 计时 ×3（信封解包，performance.now 单跑）vs iter-5 节点面 1105.8ms；
 * - R-2 虚拟窗行数复核（C120 窗口化）+ StatusBar 万条语义。
 * 纪律：userdata-perf 金丝雀；PID-scoped 树杀；真实库零触达；源码零改动。
 * 运行：node deliverables/expert-team-21/design/.scratch/rig-session4b-listall-reprobe.mjs
 */
import {
  launchApp, waitCdp, cdpConnect, screenshot, sleep, killTree, residueCheck,
} from './rig-cdp-lib.mjs';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const RIG = 'C:/Users/87110/AppData/Local/Temp/kb-rig-0.21.0';
const USERDATA = join(RIG, 'userdata-perf');
const SHOTS = 'E:/workspace/商城/knowledge-base/deliverables/expert-team-21/rig-0.21.0/shots';
const EVID = 'E:/workspace/商城/knowledge-base/deliverables/expert-team-21/rig-0.21.0/evidence';
const PORT = 9232;
const ev = { session: 'session4b-listall-reprobe', steps: [], startedAt: new Date().toISOString() };
const step = (name, data) => { ev.steps.push({ name, ...data }); console.log(`[step] ${name}: ${JSON.stringify(data).slice(0, 240)}`); };

async function main() {
  const { child, pid } = launchApp({ userData: USERDATA, port: PORT, vaultLabel: 'vault-perf' });
  step('launch', { pid, port: PORT });
  try {
    await waitCdp(PORT, 60000);
    const cdp = await cdpConnect(PORT);
    const tBar = Date.now();
    for (let i = 0; i < 300; i++) { try { if (await cdp.evalJS(`document.querySelector('.status-bar') !== null`)) break; } catch { /* 容错 */ } await sleep(100); }
    step('R-0-bar-ready', { msFromLaunchApprox: Date.now() - tBar });

    // R-0b 索引就绪窗探测（页内 race 4s 轮询 noteList 完整返回）
    const ready = await cdp.evalJS(`(async () => {
      const t0 = performance.now();
      for (let i = 0; i < 20; i++) {
        const probe = await Promise.race([
          (async () => { const t = performance.now(); const r = await window.kb.noteList({}); return { ok: !!(r && r.ok), n: Array.isArray(r && r.data) ? r.data.length : null, ms: +(performance.now() - t).toFixed(1) }; })(),
          new Promise((res) => setTimeout(() => res({ timeout: true }), 4000)),
        ]);
        if (probe && !probe.timeout) return { readyMs: +(performance.now() - t0).toFixed(0), probe, attempts: i + 1 };
        await new Promise((r) => setTimeout(r, 500));
      }
      return { readyMs: null, exhausted: true };
    })()`);
    step('R-0b-index-ready', ready);

    // R-1 就绪后计时 ×3
    const runs = await cdp.evalJS(`(async () => {
      const out = [];
      for (let i = 0; i < 3; i++) {
        const t0 = performance.now();
        const r = await window.kb.noteList({});
        out.push({ ms: +(performance.now() - t0).toFixed(1), count: Array.isArray(r && r.ok ? r.data : null) ? r.data.length : null });
      }
      return out;
    })()`);
    const ms = runs.map((r) => r.ms).sort((a, b) => a - b);
    step('R-1-listall-timing', { runs, minMs: ms[0], medianMs: ms[1], maxMs: ms[2], noteCount: runs[0]?.count });

    // R-2 虚拟窗复核
    const v = await cdp.evalJS(`(() => {
      const rows = [...document.querySelectorAll('.list-item')];
      const sec = document.querySelector('.item-list[data-density]');
      return { domRowCount: rows.length, scrollH: sec?.scrollHeight ?? null,
               statusCount: [...(document.querySelectorAll('.status-bar .status-item') ?? [])].map(s => s.textContent.trim()).filter(t => /条笔记/.test(t)) };
    })()`);
    await screenshot(cdp, join(SHOTS, 's4b-01-perf-ready.png'));
    step('R-2-virtual-window', v);
    ev.finishedAt = new Date().toISOString();
    cdp.close();
  } catch (e) {
    ev.fatal = String(e?.message ?? e).slice(0, 400);
    console.error('FATAL:', e);
  } finally {
    const k = killTree(pid);
    await sleep(1500);
    ev.residue = residueCheck('electron.exe');
    writeFileSync(join(EVID, 'session4b-listall-reprobe.json'), JSON.stringify(ev, null, 1), 'utf8');
    console.log(`[done] session4b → session4b-listall-reprobe.json ｜ kill=${k} ｜ residue=${ev.residue}`);
  }
}

void main();