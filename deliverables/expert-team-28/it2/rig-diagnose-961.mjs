// 一次性诊断：961px 宽度下 docScrollWidth=965 的溢出元素定位（CDP 9226，仅测量，不改源码）
import { spawn, execFileSync } from 'node:child_process';
import { rmSync, mkdirSync, openSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..', '..');
const PORT = 9226;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let proc = null;
const stopElectron = () => {
  if (!proc) return;
  try { execFileSync('taskkill', ['/PID', String(proc.pid), '/T', '/F'], { stdio: 'ignore' }); } catch {}
  proc = null;
};

const main = async () => {
  const userData = join(HERE, 'rig-userdata-diagnose');
  rmSync(userData, { recursive: true, force: true });
  mkdirSync(userData, { recursive: true });
  const logFd = openSync(join(HERE, 'rig-diagnose.log'), 'w');
  proc = spawn(join(ROOT, 'node_modules', 'electron', 'dist', 'electron.exe'),
    ['.', `--remote-debugging-port=${PORT}`, `--user-data-dir=${userData}`],
    { cwd: ROOT, stdio: ['ignore', logFd, logFd] });
  console.log('diagnose Electron PID=' + proc.pid);

  let wsUrl = null;
  for (let i = 0; i < 40; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      const list = await r.json();
      const page = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
      if (page) { wsUrl = page.webSocketDebuggerUrl; break; }
    } catch {}
    await sleep(500);
  }
  if (!wsUrl) throw new Error('CDP target 未就绪');
  const ws = new WebSocket(wsUrl);
  let seq = 0; const pending = new Map();
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++seq; pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
  await new Promise((res) => { ws.onopen = res; });
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) {
      const p = pending.get(m.id); pending.delete(m.id);
      m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result);
    }
  };
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 961, height: 900, deviceScaleFactor: 1, mobile: false });
  // 等 innerWidth 生效并稳定
  for (let i = 0; i < 30; i++) {
    const r = await send('Runtime.evaluate', { expression: 'window.innerWidth', returnByValue: true });
    if (r.result?.value === 961) break;
    await sleep(300);
  }
  await sleep(800);
  const expr = `(() => {
    const iw = window.innerWidth;
    const doc = document.documentElement;
    const overflowers = [];
    for (const el of document.querySelectorAll('*')) {
      const r = el.getBoundingClientRect();
      if (r.right > iw + 0.5 || r.left < -0.5) {
        overflowers.push({ tag: el.tagName, cls: el.className?.toString().slice(0, 80) || '',
          left: Math.round(r.left * 10) / 10, right: Math.round(r.right * 10) / 10,
          width: Math.round(r.width * 10) / 10, display: getComputedStyle(el).display,
          position: getComputedStyle(el).position, overflowX: getComputedStyle(el).overflowX });
      }
    }
    return {
      innerWidth: iw, docClientWidth: doc.clientWidth, docScrollWidth: doc.scrollWidth,
      bodyScrollWidth: document.body.scrollWidth,
      vScrollbarWidth: iw - doc.clientWidth,
      htmlOverflowX: getComputedStyle(doc).overflowX, bodyOverflowX: getComputedStyle(document.body).overflowX,
      overflowers: overflowers.slice(0, 30)
    };
  })()`;
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
  console.log(JSON.stringify(r.result.value, null, 2));
  ws.close();
};
try { await main(); } catch (e) { console.error('DIAG FAIL:', e.message); process.exitCode = 1; }
finally {
  stopElectron();
  try {
    const out = execFileSync('tasklist', ['/FI', 'IMAGENAME eq electron.exe'], { encoding: 'utf8' });
    const rows = out.split('\r\n').filter((l) => l.includes('electron.exe')).length;
    console.log(`进程清理确认：残留 electron.exe 行数=${rows}`);
  } catch { console.log('进程清理确认：tasklist 不可用'); }
}
