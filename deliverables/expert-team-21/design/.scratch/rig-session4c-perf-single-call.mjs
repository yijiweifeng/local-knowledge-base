/**
 * Phase 4 rig 会话 4c——大库单调用承载面终证（会话 4 S4-1/S4-3 超时 + 4b R-0b 超时的判别承载）
 * 判别目标：10k 库浏览器面 listAll/search 单调用真实时长 vs iter-5 节点面（listAll 1105.8ms /
 * search 375.48ms）——区分三种解释：
 * - H1 启动索引构建窗饥饿：boot 行落达滞后长（数十秒），构建完成后单调用秒级 → 浏览器面偏差=启动窗；
 * - H2 单调用自身慢：行落达快但单 noteList/searchQuery 仍数十秒 → IPC 主进程面承载缺陷（大库响应门槛项登记）；
 * - H3 全窗不可用：行落达亦不可达 → 大库启动面阻断级登记。
 * 承载：boot 行落达轮询（200ms 档 DOM 轻调用，≤60s）→ 自定义 120s 窗单调用 noteList（页内 performance.now）
 * → 自定义 120s 窗单调用 searchQuery('索引') → 三读数落证。
 * 纪律：userdata-perf 金丝雀；PID-scoped 树杀；真实库零触达；源码零改动。
 * 运行：node deliverables/expert-team-21/design/.scratch/rig-session4c-perf-single-call.mjs
 */
import {
  launchApp, waitCdp, cdpConnect, sleep, killTree, residueCheck,
} from './rig-cdp-lib.mjs';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const RIG = 'C:/Users/87110/AppData/Local/Temp/kb-rig-0.21.0';
const USERDATA = join(RIG, 'userdata-perf');
const EVID = 'E:/workspace/商城/knowledge-base/deliverables/expert-team-21/rig-0.21.0/evidence';
const PORT = 9233;
const ev = { session: 'session4c-perf-single-call', steps: [], startedAt: new Date().toISOString() };
const step = (name, data) => { ev.steps.push({ name, ...data }); console.log(`[step] ${name}: ${JSON.stringify(data).slice(0, 240)}`); };

async function main() {
  const tLaunch = Date.now();
  const { child, pid } = launchApp({ userData: USERDATA, port: PORT, vaultLabel: 'vault-perf' });
  step('launch', { pid, port: PORT });
  try {
    await waitCdp(PORT, 60000);
    const cdp = await cdpConnect(PORT);
    // 自定义超时窗单调用 evaluate（绕 rig-cdp-lib send 30s 硬窗；ws 消息面自管 id 配对）
    const evLong = async (expr, tmo) => {
      const id = Math.floor(Math.random() * 1e6);
      const p = new Promise((resolve, reject) => {
        const onMsg = (me) => {
          const msg = JSON.parse(me.data);
          if (msg.id === id) { cdp.ws.removeEventListener('message', onMsg); clearTimeout(timer); if (msg.error) reject(new Error(`${msg.error.message}`)); else resolve(msg.result); }
        };
        const timer = setTimeout(() => { cdp.ws.removeEventListener('message', onMsg); reject(new Error(`custom evaluate timeout ${tmo}ms`)); }, tmo);
        cdp.ws.addEventListener('message', onMsg);
        cdp.ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression: expr, returnByValue: true, awaitPromise: true } }));
      });
      const r = await p;
      if (r.exceptionDetails) throw new Error(`evalJS exception: ${JSON.stringify(r.exceptionDetails).slice(0, 200)}`);
      return r.result?.value;
    };
    let tBar = null;
    for (let i = 0; i < 300; i++) { try { if (await cdp.evalJS(`document.querySelector('.status-bar') !== null`)) { tBar = Date.now(); break; } } catch { /* 容错 */ } await sleep(100); }
    step('C-0-bar', { totalMs: (tBar ?? Date.now()) - tLaunch });

    // boot 行落达轮询（DOM 轻调用 200ms 档）
    let tRows = null;
    for (let i = 0; i < 300; i++) {
      try { const n = await cdp.evalJS(`document.querySelectorAll('.list-item').length`); if (n > 0) { tRows = Date.now(); break; } } catch { /* 容错 */ }
      await sleep(200);
    }
    step('C-1-boot-rows-ready', { rowsLatencyMs: tRows ? tRows - (tBar ?? tLaunch) : null, totalMs: tRows ? tRows - tLaunch : null });

    // 单调用 noteList（120s 窗）
    const t2 = Date.now();
    try {
      const r = await evLong(`(async () => { const t0 = performance.now(); const res = await window.kb.noteList({}); const dt = performance.now() - t0; return { ms: +dt.toFixed(1), count: Array.isArray(res && res.ok ? res.data : null) ? res.data.length : null }; })()`, 120000);
      step('C-2-listall-single', { ...r, wallMs: Date.now() - t2 });
    } catch (e) { step('C-2-listall-single-ERROR', { error: String(e?.message ?? e).slice(0, 200), wallMs: Date.now() - t2 }); }

    // 单调用 searchQuery（120s 窗）
    const t3 = Date.now();
    try {
      const r = await evLong(`(async () => { const t0 = performance.now(); const res = await window.kb.searchQuery('索引'); const dt = performance.now() - t0; return { ms: +dt.toFixed(1), count: Array.isArray(res && res.ok ? res.data : null) ? res.data.length : null }; })()`, 120000);
      step('C-3-search-single', { ...r, wallMs: Date.now() - t3 });
    } catch (e) { step('C-3-search-single-ERROR', { error: String(e?.message ?? e).slice(0, 200), wallMs: Date.now() - t3 }); }
    ev.finishedAt = new Date().toISOString();
    cdp.close();
  } catch (e) {
    ev.fatal = String(e?.message ?? e).slice(0, 400);
    console.error('FATAL:', e);
  } finally {
    const k = killTree(pid);
    await sleep(1500);
    ev.residue = residueCheck('electron.exe');
    writeFileSync(join(EVID, 'session4c-perf-single-call.json'), JSON.stringify(ev, null, 1), 'utf8');
    console.log(`[done] session4c → session4c-perf-single-call.json ｜ kill=${k} ｜ residue=${ev.residue}`);
  }
}

void main();