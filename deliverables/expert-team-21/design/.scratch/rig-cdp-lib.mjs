/**
 * Phase 4 rig 轮 CDP 驱动 harness 库（expert-team-21 易用性专项）——零外部依赖（node 26 全局
 * WebSocket/ fetch；rig-0.20.0「CDP 驱动 node 26 全局 WebSocket 零依赖」先例承用）：
 * - launchApp：spawn electron（金丝雀 --user-data-dir 旗标直用 + --disable-features=
 *   CalculateNativeWinOcclusion + --disable-gpu 停帧族对策 + --remote-debugging-port）；
 * - cdpConnect：/json/list 取 page target → WebSocket 连接；
 * - evalJS/keyCombo/typeText/setViewport/screenshot/clickSelector 原语；
 * - killTree：PID-scoped taskkill /PID <pid> /T /F（严禁 /IM——坑四纪律）；
 * - 截图口径：fromSurface:false（visibilityState=hidden 停帧族对策——rig-0.19/0.20 在册）；
 * - 键盘口径：rawKeyDown + modifiers:2（Ctrl 相位——坑三：keyDown 相位修饰键不达全局派发）；
 * - 运行：node deliverables/expert-team-21/design/.scratch/rig-cdp-lib.mjs（自检：库加载零副作用）
 */
import { spawn, execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const PROJECT_ROOT = 'E:/workspace/商城/knowledge-base';
const ELECTRON_EXE = PROJECT_ROOT + '/node_modules/electron/dist/electron.exe';

/** 等待 CDP 端口可达（轮询 /json/version；超时 ms） */
export async function waitCdp(port, timeoutMs = 30000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (res.ok) return await res.json();
    } catch { /* 未就绪 */ }
      await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`CDP 端口 ${port} 等待超时（${timeoutMs}ms）`);
}

/** 启动 Electron 应用（金丝雀 userData + rig 旗标族） */
export function launchApp({ userData, port, vaultLabel }) {
  const args = [
    PROJECT_ROOT, // app 入口（package.json main = out/main/index.js）
    `--user-data-dir=${userData}`,
    '--disable-features=CalculateNativeWinOcclusion',
    '--disable-gpu',
    `--remote-debugging-port=${port}`,
  ];
  const child = spawn(ELECTRON_EXE, args, { cwd: PROJECT_ROOT, stdio: 'ignore', detached: false });
  return { child, pid: child.pid, port, vaultLabel };
}

/** CDP 连接：取 page target → WebSocket → {send, evalJS, close} */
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
  return {
    ws, send, evalJS,
    close: () => { try { ws.close(); } catch { /* noop */ } },
  };
}

/** Ctrl 组合键（rawKeyDown + modifiers:2 + keyUp——坑三纪律） */
export async function keyCombo(cdp, { key, code, vk, modifiers = 2 }) {
  const base = { key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, modifiers };
  await cdp.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...base });
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
}

/** 普通字符键（数字/字母局部键面；modifiers 可选——? 键 = Shift 相位） */
export async function pressKey(cdp, { key, code, vk, modifiers = 0 }) {
  const base = { key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, modifiers };
  await cdp.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...base });
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
}

/** 文本输入（Input.insertText——IME 等价口径） */
export async function typeText(cdp, text) {
  await cdp.send('Input.insertText', { text });
}

/** 视口仿真（Emulation.setDeviceMetricsOverride——坑九：CDP 无窗口方法） */
export async function setViewport(cdp, width, height) {
  await cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
}
export async function clearViewport(cdp) {
  await cdp.send('Emulation.clearDeviceMetricsOverride');
}

/** 截图（fromSurface:false——hidden 停帧族对策；rig-0.19/0.20 在册） */
export async function screenshot(cdp, filePath) {
  const r = await cdp.send('Page.captureScreenshot', { format: 'png', fromSurface: false });
  writeFileSync(filePath, Buffer.from(r.data, 'base64'));
  return filePath;
}

/** 元素点击（DOM click——坐标点击 stale-rect 伪差对策族） */
export async function clickSelector(cdp, selector) {
  return cdp.evalJS(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return 'MISSING'; el.click(); return 'OK'; })()`);
}

/** 等待条件（evalJS 轮询；超时 ms） */
export async function waitFor(cdp, expr, timeoutMs = 10000, intervalMs = 200) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    try {
      const v = await cdp.evalJS(expr);
      if (v) return v;
    } catch { /* 页面切换期容错 */ }
    await new Promise((r) => setTimeout(r, intervalMs));
  }
  return null;
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** PID-scoped 树杀（严禁 /IM——坑四纪律）+ 残留复查 */
export function killTree(pid) {
  try {
    execSync(`taskkill /PID ${pid} /T /F`, { stdio: 'pipe' });
    return 'killed';
  } catch (e) {
    return `kill-skip: ${String(e.message).slice(0, 80)}`;
  }
}

/** 进程残留复查（tasklist 按镜像名只读查询——非杀；residue 计数） */
export function residueCheck(imageName) {
  try {
    const out = execSync(`tasklist /FI "IMAGENAME eq ${imageName}" /NH`, { stdio: 'pipe' }).toString();
    const lines = out.split(/\r?\n/).filter((l) => l.toLowerCase().includes(imageName.toLowerCase()));
    return lines.length;
  } catch {
    return 0;
  }
}

/** 真实库只读元数据取证（walk path/size/mtimeMs 清单——不读内容不写面；AC-G4 全等校验载体） */
export async function walkMeta(dir, maxDepth = 3) {
  const { readdir, stat } = await import('node:fs/promises');
  const { join } = await import('node:path');
  const out = [];
  async function rec(p, depth) {
    let entries;
    try { entries = await readdir(p, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      const full = join(p, e.name);
      let st = null;
      try { st = await stat(full); } catch { /* broken junction 等 */ }
      out.push({ path: full, size: st ? st.size : -1, mtimeMs: st ? Math.round(st.mtimeMs) : -1, dir: e.isDirectory() });
      if (e.isDirectory() && depth < maxDepth) await rec(full, depth + 1);
    }
  }
  await rec(dir, 0);
  out.sort((a, b) => a.path.localeCompare(b.path));
  return out;
}