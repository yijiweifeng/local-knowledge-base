/**
 * Phase 4 rig 会话 4——大库响应浏览器面复测（量化轨指标③承载；vault-perf 10000 条种子库）
 * 对账口径：iter-5 节点面登记读数（listAll 111.9/555.3/1105.8ms｜buildAll 160.1/876.3/2146.0ms｜
 * search 33.21/187.52/375.48ms 三档 1000/5000/10000）——本会话承载浏览器面偏差登记（GUI 渲染链
 * 增量：IPC 信封+store 派发+虚拟窗布局+rAF 提交）；节点面三档复测由 iter5-baseline-measure.ts
 * 重跑另行承载（串行避让 CPU 竞争）。
 * - S4-0 冷启动计时三段（launch→CDP→status-bar）+ 首行渲染观测；
 * - S4-1 listAll IPC 面计时（window.kb.noteList 信封解包——performance.now 单跑×3 取中位）；
 * - S4-2 虚拟窗盘点（DOM 行数 vs 10000 总量——C120 窗口化承载自证）+ scrollHeight 量级；
 * - S4-3 搜索 GUI 面计时（SearchBar 实输 → IPC searchQuery 计时 + 行渲染落达观测）；
 * - S4-4 滚动流畅度代理（rAF 帧间隔分布——>50ms 掉帧计数 2s 窗）；
 * - S4-5 StatusBar 万条语义 + 截图族。
 * 纪律：userdata-perf 金丝雀；PID-scoped 树杀；真实库零触达；源码零改动。
 * 运行：node deliverables/expert-team-21/design/.scratch/rig-session4-perf-vault.mjs
 */
import {
  launchApp, waitCdp, cdpConnect, keyCombo, pressKey, typeText,
  screenshot, sleep, killTree, residueCheck,
} from './rig-cdp-lib.mjs';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const RIG = 'C:/Users/87110/AppData/Local/Temp/kb-rig-0.21.0';
const USERDATA = join(RIG, 'userdata-perf');
const SHOTS = 'E:/workspace/商城/knowledge-base/deliverables/expert-team-21/rig-0.21.0/shots';
const EVID = 'E:/workspace/商城/knowledge-base/deliverables/expert-team-21/rig-0.21.0/evidence';
const PORT = 9229;
const ev = { session: 'session4-perf-vault', steps: [], startedAt: new Date().toISOString() };
const step = (name, data) => { ev.steps.push({ name, ...data }); console.log(`[step] ${name}: ${JSON.stringify(data).slice(0, 240)}`); };
const shot = async (cdp, name) => { const p = join(SHOTS, name); await screenshot(cdp, p); step('shot', { name }); return p; };
const run = async (name, fn) => { try { await fn(); } catch (e) { step(`${name}-ERROR`, { error: String(e?.message ?? e).slice(0, 300) }); } };

const K = { esc: { key: 'Escape', code: 'Escape', vk: 27 }, f: { key: 'f', code: 'KeyF', vk: 70 } };
const ctrl = (c, k) => keyCombo(c, { ...k, modifiers: 2 });
const plain = (c, k) => pressKey(c, k);

async function main() {
  const tLaunch = Date.now();
  const { child, pid } = launchApp({ userData: USERDATA, port: PORT, vaultLabel: 'vault-perf' });
  step('launch', { pid, port: PORT });
  try {
    await waitCdp(PORT, 60000);
    const tCdp = Date.now();
    const cdp = await cdpConnect(PORT);
    let tBar = null;
    for (let i = 0; i < 300; i++) {
      try { if (await cdp.evalJS(`document.querySelector('.status-bar') !== null`)) { tBar = Date.now(); break; } } catch { /* 容错 */ }
      await sleep(100);
    }
    await sleep(1500);
    step('S4-0-cold-start', { launchToCdpMs: tCdp - tLaunch, cdpToStatusBarMs: tBar ? tBar - tCdp : null, totalMs: (tBar ?? Date.now()) - tLaunch });

    // ---- S4-1 listAll IPC 计时 ×3 ----
    await run('S4-1-listall-timing', async () => {
      const runs = await cdp.evalJS(`(async () => {
        const out = [];
        for (let i = 0; i < 3; i++) {
          const t0 = performance.now();
          const r = await window.kb.noteList({});
          const dt = performance.now() - t0;
          const data = r && r.ok ? r.data : null;
          out.push({ ms: +dt.toFixed(1), count: Array.isArray(data) ? data.length : null });
        }
        return out;
      })()`);
      const ms = runs.map((r) => r.ms).sort((a, b) => a - b);
      step('S4-1-listall-timing', { runs, minMs: ms[0], medianMs: ms[1], maxMs: ms[2], noteCount: runs[0]?.count });
    });

    // ---- S4-2 虚拟窗盘点 ----
    await run('S4-2-virtual-window', async () => {
      const v = await cdp.evalJS(`(() => {
        const sec = document.querySelector('.item-list[data-density]');
        const rows = [...document.querySelectorAll('.list-item')];
        const scroller = sec?.closest('[class*=scroll]') ?? sec?.parentElement;
        return { domRowCount: rows.length, scrollH: sec?.scrollHeight ?? null, clientH: sec?.clientHeight ?? null,
                 statusCount: [...(document.querySelectorAll('.status-bar .status-item') ?? [])].map(s => s.textContent.trim()).filter(t => /条笔记/.test(t)) };
      })()`);
      await shot(cdp, 's4-01-perf-list.png');
      step('S4-2-virtual-window', v);
    });

    // ---- S4-3 搜索 GUI 面计时 ----
    await run('S4-3-search-timing', async () => {
      await ctrl(cdp, K.f);
      await sleep(400);
      await typeText(cdp, '索引');
      // IPC 计时（页内 performance 包裹 searchQuery）
      const ipc = await cdp.evalJS(`(async () => {
        const t0 = performance.now();
        const r = await window.kb.searchQuery('索引');
        const dt = performance.now() - t0;
        const hits = r && r.ok ? r.data : null;
        return { ms: +dt.toFixed(1), count: Array.isArray(hits) ? hits.length : null };
      })()`);
      await sleep(900);
      const rows = await cdp.evalJS(`(() => {
        const rs = [...document.querySelectorAll('.list-item')];
        return { renderedRows: rs.length, firstTitle: rs[0]?.querySelector('.list-item-title')?.textContent?.trim().slice(0, 20) ?? null };
      })()`);
      await shot(cdp, 's4-02-perf-search.png');
      await plain(cdp, K.esc);
      await sleep(300);
      step('S4-3-search-timing', { ipc, rows });
    });

    // ---- S4-4 滚动流畅度代理（rAF 帧间隔 2s 窗）----
    await run('S4-4-scroll-jank', async () => {
      const jank = await cdp.evalJS(`(async () => {
        const sec = document.querySelector('.item-list[data-density]');
        const scroller = sec?.closest('[class*=scroll]') ?? sec?.parentElement ?? sec;
        const deltas = [];
        let last = performance.now();
        let stop = false;
        const tick = () => {
          const now = performance.now();
          deltas.push(now - last);
          last = now;
          if (scroller) scroller.scrollTop = Math.min(scroller.scrollTop + 400, scroller.scrollHeight);
          if (!stop) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        await new Promise((r) => setTimeout(r, 2000));
        stop = true;
        const sorted = [...deltas].sort((a, b) => a - b);
        return { frameCount: deltas.length,
                 medianMs: +sorted[Math.floor(sorted.length / 2)].toFixed(1),
                 p95Ms: +sorted[Math.floor(sorted.length * 0.95)].toFixed(1),
                 maxMs: +sorted[sorted.length - 1].toFixed(1),
                 over50msCount: deltas.filter((d) => d > 50).length };
      })()`);
      step('S4-4-scroll-jank', jank);
    });

    ev.finishedAt = new Date().toISOString();
    cdp.close();
  } catch (e) {
    ev.fatal = String(e?.message ?? e).slice(0, 400);
    console.error('FATAL:', e);
  } finally {
    const k = killTree(pid);
    await sleep(1500);
    ev.residue = residueCheck('electron.exe');
    writeFileSync(join(EVID, 'session4-perf-vault.json'), JSON.stringify(ev, null, 1), 'utf8');
    console.log(`[done] session4 → session4-perf-vault.json ｜ kill=${k} ｜ residue=${ev.residue}`);
  }
}

void main();