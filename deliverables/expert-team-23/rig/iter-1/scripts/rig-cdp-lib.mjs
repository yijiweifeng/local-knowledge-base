/**
 * expert-team-23 iter-1 QA rig 轮 CDP 驱动 harness 库——ET-21 rig-cdp-lib.mjs 方法论承用 +
 * iter-1 键盘三元组/焦点探测扩展。零外部依赖（node 26 全局 WebSocket/fetch）。
 * 纪律注入（Cognee 在册）：
 * - 杀进程 = execFileSync 参数数组（避 Git Bash /IM 转义坑）；PID-scoped /T /F（严禁 /IM；用户驻留实例禁杀）
 * - 截图 = Page.captureScreenshot fromSurface:false（hidden 停帧族对策）
 * - 键盘三元组 = Enter: rawKeyDown+char('\r')+keyUp / Space: rawKeyDown(' ')+keyUp（key 值 ' ' 非「Space」——e.key 判定面字节对齐；单件合成事件=假阴性坑防再犯）
 * - 文本输入 = Input.insertText（合成 input 事件不触发 onChange 坑在册）
 * - 隔离 userData = --user-data-dir 启动参数（SHGetKnownFolderPath 坑：APPDATA 环境变量注入无效）
 */
import { spawn, execFileSync } from 'node:child_process';
import { writeFileSync, readFileSync } from 'node:fs';

export const PROJECT_ROOT = 'E:/workspace/商城/knowledge-base';
export const ELECTRON_EXE = PROJECT_ROOT + '/node_modules/electron/dist/electron.exe';
export const RIG_DIR = 'C:/Users/87110/AppData/Local/Temp/kb-rig-et23-iter1';
export const RIG_PORT = 9223;
export const MOCK_PORT = 9321;
export const USER_PIDs_PRE = [6168, 2964, 20436, 15096, 24784]; // 启动前预检登记（tasklist 实测 2026-12-25 20:18 窗——豁免面，绝禁杀）

export async function waitCdp(port, timeoutMs = 40000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (res.ok) return await res.json();
    } catch { /* 未就绪 */ }
    await sleep(300);
  }
  throw new Error(`CDP 端口 ${port} 等待超时（${timeoutMs}ms）`);
}

/** 启动 rig 实例（electron.exe + 项目根——ET-21 launchApp 同口径；隔离 userData + CDP + 停帧族对策旗标） */
export function launchApp({ userData, port = RIG_PORT, extraArgs = [] }) {
  const args = [
    PROJECT_ROOT,
    `--user-data-dir=${userData}`,
    '--disable-features=CalculateNativeWinOcclusion',
    '--disable-gpu',
    `--remote-debugging-port=${port}`,
    ...extraArgs,
  ];
  const child = spawn(ELECTRON_EXE, args, { cwd: PROJECT_ROOT, stdio: 'ignore', detached: false });
  return { child, pid: child.pid, port };
}

export async function cdpConnect(port) {
  const listRes = await fetch(`http://127.0.0.1:${port}/json/list`);
  const targets = await listRes.json();
  const page = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
  if (!page) throw new Error(`端口 ${port} 无 page target：${JSON.stringify(targets.map((t) => t.type))}`);
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
  let nextId = 1;
  const pending = new Map();
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(typeof ev.data === 'string' ? ev.data : Buffer.from(ev.data).toString('utf8'));
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(`${msg.error.message} (${msg.error.code})`));
      else resolve(msg.result);
    }
  });
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
      setTimeout(() => {
        if (pending.has(id)) {
          pending.delete(id);
          reject(new Error(`CDP ${method} 超时（30s）`));
        }
      }, 30000);
    });
  const evalJS = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(`evalJS 异常：${JSON.stringify(r.exceptionDetails).slice(0, 300)}`);
    return r.result?.value;
  };
  return { ws, send, evalJS, close: () => { try { ws.close(); } catch { /* noop */ } } };
}

// ---- 键盘注入原语（三元组口径——头部在册 verbatim）----
const EV = (type, key, code, vk, extra = {}) => ({ type, key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, modifiers: 0, ...extra });

/** Enter 三元组：rawKeyDown + char('\r') + keyUp（坑防：单件合成事件注入=假阴性） */
export async function dispatchEnter(cdp) {
  await cdp.send('Input.dispatchKeyEvent', EV('rawKeyDown', 'Enter', 'Enter', 13));
  await cdp.send('Input.dispatchKeyEvent', EV('char', 'Enter', 'Enter', 13, { text: '\r' }));
  await cdp.send('Input.dispatchKeyEvent', EV('keyUp', 'Enter', 'Enter', 13));
}

/** Space 注入：rawKeyDown(' ') + keyUp（在册口径——key 值 ' ' 非「Space」字符串；与 onKeyDown e.key===' ' 判定面字节对齐） */
export async function dispatchSpace(cdp) {
  await cdp.send('Input.dispatchKeyEvent', EV('rawKeyDown', ' ', 'Space', 32));
  await cdp.send('Input.dispatchKeyEvent', EV('keyUp', ' ', 'Space', 32));
}

/** Tab 单击（rawKeyDown + keyUp） */
export async function pressTab(cdp) {
  await cdp.send('Input.dispatchKeyEvent', EV('rawKeyDown', 'Tab', 'Tab', 9));
  await cdp.send('Input.dispatchKeyEvent', EV('keyUp', 'Tab', 'Tab', 9));
}

/** Esc 单击 */
export async function pressEsc(cdp) {
  await cdp.send('Input.dispatchKeyEvent', EV('rawKeyDown', 'Escape', 'Escape', 27));
  await cdp.send('Input.dispatchKeyEvent', EV('keyUp', 'Escape', 'Escape', 27));
}

/** Ctrl+K（palette——坑三：keyDown 相位修饰键经 modifiers 字段） */
export async function pressCtrlK(cdp) {
  const base = { key: 'k', code: 'KeyK', windowsVirtualKeyCode: 75, nativeVirtualKeyCode: 75, modifiers: 2 };
  await cdp.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...base });
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
}

export async function typeText(cdp, text) {
  await cdp.send('Input.insertText', { text });
}

// ---- 视口/截图/点击 ----
export async function setViewport(cdp, width, height) {
  await cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
}
export async function clearViewport(cdp) {
  await cdp.send('Emulation.clearDeviceMetricsOverride');
}
export async function screenshot(cdp, filePath) {
  const r = await cdp.send('Page.captureScreenshot', { format: 'png', fromSurface: false });
  writeFileSync(filePath, Buffer.from(r.data, 'base64'));
  return filePath;
}
export async function clickSelector(cdp, selector) {
  return cdp.evalJS(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return 'MISSING'; el.click(); return 'OK'; })()`);
}
/** 坐标点击（Input.dispatchMouseEvent——热区面承载） */
export async function clickAt(cdp, x, y) {
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
}

export async function waitFor(cdp, expr, timeoutMs = 10000, intervalMs = 200) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    try {
      const v = await cdp.evalJS(expr);
      if (v) return v;
    } catch { /* 页面切换期容错 */ }
    await sleep(intervalMs);
  }
  return null;
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- DOM 探测原语 ----
export const rectOf = (cdp, sel) => cdp.evalJS(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, top: r.top, right: r.right, bottom: r.bottom, left: r.left }; })()`);
export const computedOf = (cdp, sel, prop) => cdp.evalJS(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return null; return getComputedStyle(el)[${JSON.stringify(prop)}]; })()`);
export const countOf = (cdp, sel) => cdp.evalJS(`document.querySelectorAll(${JSON.stringify(sel)}).length`);
export const textOf = (cdp, sel) => cdp.evalJS(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); return el ? (el.textContent || '').trim() : null; })()`);
export const titleOf = (cdp, sel) => cdp.evalJS(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); return el ? el.getAttribute('title') : null; })()`);
export const activeDesc = (cdp) => cdp.evalJS(`(() => { const a = document.activeElement; if (!a || a === document.body) return 'BODY'; return (a.tagName || '?') + '.' + String(a.className || '').split(' ')[0] + '#' + (a.id || ''); })()`);
/** Tab 落达探测：从 body 中性起点按 maxPresses 次 Tab，命中 sel 即停——返回 {reached, presses, activeTrail?} */
export async function tabReach(cdp, sel, maxPresses = 100) {
  await cdp.evalJS(`(() => { const a = document.activeElement; if (a && a.blur) a.blur(); document.body.focus && document.body.focus(); })()`);
  for (let i = 1; i <= maxPresses; i++) {
    await pressTab(cdp);
    const hit = await cdp.evalJS(`(() => { const a = document.activeElement; return !!a && a.matches(${JSON.stringify(sel)}); })()`);
    if (hit) return { reached: true, presses: i };
  }
  return { reached: false, presses: maxPresses };
}

// ---- 进程纪律 ----
/** PID-scoped 树杀（execFileSync 参数数组——避 Git Bash 转义坑；严禁 /IM；仅限 rig 自身树） */
export function killTree(pid) {
  try {
    execFileSync('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'pipe' });
    return 'killed';
  } catch (e) {
    return `kill-skip: ${String(e.message).slice(0, 100)}`;
  }
}
export function residuePids(imageName = 'LocalKnowledgeBase.exe') {
  try {
    const out = execFileSync('tasklist', ['/FI', `IMAGENAME eq ${imageName}`, '/NH', '/FO', 'CSV'], { stdio: 'pipe' }).toString();
    return out.split(/\r?\n/).map((l) => l.split(',')[1]).filter((p) => p && /^\d+$/.test(p)).map(Number);
  } catch {
    return [];
  }
}
export function readJson(p) {
  try { return JSON.parse(readFileSync(p, 'utf8')); } catch { return null; }
}
export function writeJson(p, obj) {
  writeFileSync(p, JSON.stringify(obj, null, 2), 'utf8');
}