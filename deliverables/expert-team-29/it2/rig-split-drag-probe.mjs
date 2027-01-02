/**
 * expert-team-29 iter-2 rig 分屏拖拽走查探针（一次性，不入 src/ 与 git 提交范围）
 * 断言来源：deliverables/expert-team-29/design/test-plan.md E45 ①–⑦ + 源码 SplitDivider.tsx。
 * Node ≥22 内置 WebSocket 零依赖 CDP 驱动：Input.dispatchMouseEvent 真实指针注入
 * （pointerdown/move/up 序列 + setPointerCapture 浏览器原生路由）+ dispatchKeyEvent 真实键盘
 * + Browser.setWindowBounds 真实改窗（历史坑 Electron CDP Browser 域 -32601 退
 * Emulation.setDeviceMetricsOverride，仅改渲染视口）。pointercancel 无 CDP 注入面——
 * 合成 PointerEvent 派发（pointerId 经注入监听器捕获真实值），诚实登记于报告。
 *
 * 用法：探针自启 Electron（--remote-debugging-port=9227 --user-data-dir=<隔离目录>），
 * 结束时 taskkill /PID <根PID> /T /F 只杀自己启动的进程树。
 * 退出码：全部断言 pass → 0；任一 fail → 1；探针异常 → 2。
 * 结果 JSON 写入同目录 rig-split-drag-probe-results.json。
 */
import { spawn, execFile } from 'node:child_process';
import { writeFileSync, rmSync, mkdirSync, openSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = resolve(HERE, '..', '..', '..');
const CDP_HTTP = 'http://127.0.0.1:9227';
const OUT_JSON = join(HERE, 'rig-split-drag-probe-results.json');
const USER_DATA_DIR = join(HERE, 'rig-userdata-drag');
const ELECTRON_EXE = join(PROJECT_ROOT, 'node_modules', 'electron', 'dist', 'electron.exe');
const HEIGHT = 900;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const results = [];
function assert(id, name, pass, evidence) {
  results.push({ id, name, status: pass ? 'pass' : 'fail', evidence });
  console.log(`${pass ? 'PASS' : 'FAIL'} ${id} ${name} — ${evidence}`);
}

/* ---------- Electron 启停（只杀自己启动的 PID 树） ---------- */
let electronProc = null;
async function startElectron() {
  rmSync(USER_DATA_DIR, { recursive: true, force: true });
  mkdirSync(USER_DATA_DIR, { recursive: true });
  const logFd = openSync(join(HERE, 'rig-electron.log'), 'w');
  electronProc = spawn(ELECTRON_EXE, ['.', '--remote-debugging-port=9227', `--user-data-dir=${USER_DATA_DIR}`], {
    cwd: PROJECT_ROOT,
    stdio: ['ignore', logFd, logFd],
    windowsHide: false,
  });
  electronProc.on('error', (e) => console.error('Electron 启动错误：', e));
  console.log(`Electron 已启动，根 PID=${electronProc.pid}`);
}
async function stopElectron() {
  if (!electronProc || electronProc.pid == null) return 'no-process';
  const pid = electronProc.pid;
  await new Promise((res) => {
    execFile('taskkill', ['/PID', String(pid), '/T', '/F'], () => res());
  });
  await sleep(600);
  const remaining = await new Promise((res) => {
    execFile('tasklist', ['/FI', 'IMAGENAME eq electron.exe'], (err, stdout) => {
      res(!err && /electron\.exe/i.test(stdout) ? stdout.trim().split('\n').length - 1 : 0);
    });
  });
  console.log(`进程清理：taskkill /PID ${pid} /T /F 已执行，残留 electron.exe 行数=${remaining}`);
  return `taskkill /PID ${pid} /T /F; 残留行数=${remaining}`;
}

/* ---------- CDP ---------- */
async function fetchJson(path) {
  const res = await fetch(`${CDP_HTTP}${path}`);
  return res.json();
}
async function getPageTarget() {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    try {
      const targets = await fetchJson('/json/list');
      const page = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
      if (page) return page;
    } catch { /* 端口未就绪 */ }
    await sleep(500);
  }
  throw new Error('CDP /json/list 在 30s 内未出现 page target');
}
class CdpClient {
  constructor(url) { this.url = url; this.id = 1; this.pending = new Map(); }
  async connect() {
    this.ws = new WebSocket(this.url);
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(`${msg.error.message} (${msg.error.code})`));
        else resolve(msg.result);
      }
    });
  }
  send(method, params = {}) {
    const id = this.id++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  close() { try { this.ws.close(); } catch { /* 忽略 */ } }
}
let page = null;
async function evalJs(expression, awaitPromise = false) {
  const r = await page.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise });
  if (r.exceptionDetails) throw new Error('evaluate 异常：' + JSON.stringify(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text));
  return r.result?.value;
}
async function waitFor(expression, timeoutMs = 10_000, intervalMs = 150) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await evalJs(`Boolean(${expression})`)) return true;
    await sleep(intervalMs);
  }
  return false;
}
const MOD = { shift: 8 };
async function keyEvent(type, { key, code, vk, modifiers = 0, text } = {}) {
  const params = { type, key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, modifiers };
  if (text !== undefined) params.text = text;
  await page.send('Input.dispatchKeyEvent', params);
}
async function pressKey(opts) {
  await keyEvent('keyDown', opts);
  await keyEvent('keyUp', { ...opts, text: undefined });
}
async function mouseAt(type, x, y, extra = {}) {
  await page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseMoved' ? 1 : (type === 'mouseReleased' ? 0 : 1), clickCount: 1, ...extra });
}
async function clickAt(x, y) {
  await mouseAt('mousePressed', x, y);
  await mouseAt('mouseReleased', x, y);
  await sleep(250);
}
async function clickByText(text) {
  const rect = await evalJs(`(() => {
    const el = [...document.querySelectorAll('button')].find((b) => (b.textContent || '').includes(${JSON.stringify(text)}));
    if (!el) return null;
    el.scrollIntoView({ block: 'center' });
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  })()`);
  if (!rect) throw new Error(`点击目标不存在：${text}`);
  await clickAt(rect.x, rect.y);
  return rect;
}

/* ---------- 宽度切换（Browser 域优先，Emulation 兜底） ---------- */
let browserClient = null;
let currentWindowId = null;
let widthMode = 'unknown';
async function initWidthMode(pageTarget) {
  try {
    const version = await fetchJson('/json/version');
    if (!version.webSocketDebuggerUrl) throw new Error('无 browser WS 端点');
    browserClient = new CdpClient(version.webSocketDebuggerUrl);
    await browserClient.connect();
    const win = await browserClient.send('Browser.getWindowForTarget', { targetId: pageTarget.id });
    currentWindowId = win.windowId;
    widthMode = 'Browser.setWindowBounds';
    console.log(`宽度模式：Browser.setWindowBounds（windowId=${win.windowId}）`);
  } catch (e) {
    widthMode = 'Emulation.setDeviceMetricsOverride';
    console.log(`宽度模式：Emulation 视口覆盖（Browser 域不可用：${e.message}）`);
    if (browserClient) { browserClient.close(); browserClient = null; }
  }
}
async function setWidth(w) {
  if (widthMode === 'Browser.setWindowBounds' && browserClient) {
    await browserClient.send('Browser.setWindowBounds', { windowId: currentWindowId, bounds: { width: w, height: HEIGHT, left: 0, top: 0 } });
  } else {
    await page.send('Emulation.setDeviceMetricsOverride', { width: w, height: HEIGHT, deviceScaleFactor: 1, mobile: false });
  }
  await waitFor(`window.innerWidth === ${w}`, 4_000, 120);
  await sleep(450);
  return evalJs('window.innerWidth');
}

/* ---------- 分屏面采样与拖拽 ---------- */
const splitState = () => evalJs(`(() => {
  const panes = document.querySelector('.viewer-panes');
  if (!panes) return null;
  const divider = panes.querySelector('.split-divider');
  const paneA = panes.querySelector('.viewer');
  return {
    ratioAttr: panes.getAttribute('data-split-ratio'),
    cssVar: panes.style.getPropertyValue('--split-ratio'),
    childCount: panes.children.length,
    isDragging: panes.classList.contains('is-dragging'),
    dividerDisplay: divider ? getComputedStyle(divider).display : null,
    dividerTabIndex: divider ? divider.tabIndex : null,
    dividerAriaHidden: divider ? divider.getAttribute('aria-hidden') : null,
    containerWidth: panes.offsetWidth,
    paneAWidth: paneA ? paneA.offsetWidth : null,
    thirdDisplay: panes.children[2] ? getComputedStyle(panes.children[2]).display : null,
  };
})()`);
async function dragDividerTo(targetFraction, { release = true, steps = 6 } = {}) {
  const geo = await evalJs(`(() => {
    const panes = document.querySelector('.viewer-panes');
    const divider = panes.querySelector('.split-divider');
    const pr = panes.getBoundingClientRect();
    const dr = divider.getBoundingClientRect();
    return { left: pr.left, width: pr.width, dx: dr.left + dr.width / 2, dy: dr.top + dr.height / 2 };
  })()`);
  await mouseAt('mousePressed', geo.dx, geo.dy);
  await sleep(150);
  const targetX = geo.left + geo.width * targetFraction;
  for (let i = 1; i <= steps; i++) {
    const x = geo.dx + (targetX - geo.dx) * (i / steps);
    await mouseAt('mouseMoved', x, geo.dy);
    await sleep(60);
  }
  await sleep(200);
  const mid = await splitState();
  if (release) {
    await mouseAt('mouseReleased', targetX, geo.dy);
    await sleep(300);
  }
  return { mid, geo, targetX };
}

/* ---------- 主流程 ---------- */
async function main() {
  // 预检：9227 端口空闲
  try {
    await fetchJson('/json/version');
    throw new Error('9227 端口已被占用（预检失败——须空闲）');
  } catch (e) {
    if (String(e.message).includes('9227')) throw e;
    /* fetch 失败 = 端口空闲，正常 */
  }
  await startElectron();
  const target = await getPageTarget();
  page = new CdpClient(target.webSocketDebuggerUrl);
  await page.connect();
  await page.send('Runtime.enable');
  await page.send('Page.enable');
  await initWidthMode(target);

  const ready = await waitFor(`document.readyState === 'complete' && document.body.innerText.includes('新建笔记')`, 30_000);
  if (!ready) throw new Error('应用未就绪（30s）');
  await setWidth(1400);

  // 前置：新建笔记 + 开分屏
  await clickByText('新建笔记');
  if (!(await waitFor(`document.querySelector('.viewer') !== null`, 8_000))) throw new Error('新建笔记后 .viewer 未出现');
  await clickByText('分屏');
  if (!(await waitFor(`document.querySelector('.viewer-panes') && document.querySelector('.viewer-panes').children.length === 3`, 8_000))) {
    throw new Error('分屏开启后 .viewer-panes 未就绪');
  }
  await sleep(400);
  const base = await splitState();
  console.log(`[基线 1400] ${JSON.stringify(base)}`);
  const baseRatio = Number(base.ratioAttr);

  // D1 ①：1400 档拖拽 → ratio 实时变化 + pane 宽度跟踪 + is-dragging 态
  const { mid: midDrag, targetX } = await dragDividerTo(0.65, { release: false });
  const midRatio = Number(midDrag.ratioAttr);
  const dy1 = await evalJs(`document.querySelector('.split-divider').getBoundingClientRect().top + 5`);
  await mouseAt('mouseReleased', targetX, dy1);
  await sleep(350);
  const afterDrag = await splitState();
  const afterRatio = Number(afterDrag.ratioAttr);
  assert('D1', '① 1400 档拖拽：ratio 实时变化（mid≠base）+ 终值≈0.65 + paneA 宽度跟踪 + is-dragging 加/脱',
    midRatio !== baseRatio && Math.abs(afterRatio - 0.65) < 0.06 &&
    Math.abs(afterDrag.paneAWidth - afterRatio * afterDrag.containerWidth) < 40 &&
    midDrag.isDragging === true && afterDrag.isDragging === false,
    `base=${baseRatio} mid=${midRatio}(isDragging=${midDrag.isDragging}) after=${afterRatio} paneA=${afterDrag.paneAWidth}/${afterDrag.containerWidth}`);

  // D2 ②：越界拖拽 clamp 20%/80%
  await dragDividerTo(-0.3); // 远左越界
  const leftClamp = Number((await splitState()).ratioAttr);
  await dragDividerTo(1.4); // 远右越界
  const rightClamp = Number((await splitState()).ratioAttr);
  assert('D2', '② 越界拖拽 clamp 至 0.2 / 0.8',
    leftClamp === 0.2 && rightClamp === 0.8,
    `左越界=${leftClamp} 右越界=${rightClamp}`);

  // D4 ④：键盘微调（先于 D3，避免 reload 干扰）——End→0.8 / ArrowLeft→0.78 / Shift+ArrowLeft→0.68 / Home→0.2
  await evalJs(`document.querySelector('.split-divider').focus()`);
  const focused = await evalJs(`document.activeElement === document.querySelector('.split-divider')`);
  await pressKey({ key: 'End', code: 'End', vk: 35 });
  await sleep(250);
  const kEnd = Number((await splitState()).ratioAttr);
  await pressKey({ key: 'ArrowLeft', code: 'ArrowLeft', vk: 37 });
  await sleep(250);
  const kLeft = Number((await splitState()).ratioAttr);
  await pressKey({ key: 'ArrowLeft', code: 'ArrowLeft', vk: 37, modifiers: MOD.shift });
  await sleep(250);
  const kShift = Number((await splitState()).ratioAttr);
  await pressKey({ key: 'Home', code: 'Home', vk: 36 });
  await sleep(250);
  const kHome = Number((await splitState()).ratioAttr);
  await pressKey({ key: 'End', code: 'End', vk: 35 });
  await sleep(250);
  const kEnd2 = Number((await splitState()).ratioAttr);
  assert('D4', '④ 键盘微调：End→0.8 / ArrowLeft −0.02 / Shift+ArrowLeft −0.10 / Home→0.2',
    focused && kEnd === 0.8 && Math.abs(kLeft - 0.78) < 1e-9 && Math.abs(kShift - 0.68) < 1e-9 && kHome === 0.2 && kEnd2 === 0.8,
    `focus=${focused} End=${kEnd} ArrowLeft=${kLeft} Shift=${kShift} Home=${kHome} End2=${kEnd2}`);

  // D3 ③：设定特征值 0.78 → reload → 持久化恢复（指针落盘 → prefs → 启动镜像）
  await pressKey({ key: 'ArrowLeft', code: 'ArrowLeft', vk: 37 }); // 0.8 → 0.78
  await sleep(300);
  const preReload = Number((await splitState()).ratioAttr);
  await page.send('Page.reload', { ignoreCache: false });
  const reReady = await waitFor(`document.readyState === 'complete' && document.body.innerText.includes('新建笔记')`, 30_000);
  if (!reReady) throw new Error('reload 后未就绪');
  // 标签不保证恢复：无 panes 则新建笔记触发（split.enabled 已持久化）
  const hasPanes = await evalJs(`document.querySelector('.viewer-panes') !== null`);
  if (!hasPanes) {
    await clickByText('新建笔记');
    await waitFor(`document.querySelector('.viewer-panes') !== null`, 8_000);
  }
  await sleep(500);
  const postReload = await splitState();
  assert('D3', '③ pointerup 落盘 → reload 后 ratio 恢复（持久化链）',
    Math.abs(Number(postReload.ratioAttr) - preReload) < 1e-9,
    `reload 前=${preReload} 后=${postReload.ratioAttr} cssVar=${postReload.cssVar}`);

  // D5 ⑤：pointercancel 回滚（合成 PointerEvent 派发——pointerId 经注入监听捕获）
  await evalJs(`(() => {
    const d = document.querySelector('.split-divider');
    d.addEventListener('pointerdown', (e) => { window.__pid = e.pointerId; }, { capture: true, once: true });
  })()`);
  const preCancel = Number((await splitState()).ratioAttr);
  const { mid: midCancel } = await dragDividerTo(0.5, { release: false });
  await evalJs(`(() => {
    const d = document.querySelector('.split-divider');
    d.dispatchEvent(new PointerEvent('pointercancel', { pointerId: window.__pid, bubbles: true, cancelable: true }));
  })()`);
  await sleep(400);
  const afterCancel = await splitState();
  assert('D5', '⑤ pointercancel 回滚：ratio 回拖拽前值 + is-dragging 脱除',
    Math.abs(Number(afterCancel.ratioAttr) - preCancel) < 1e-9 && afterCancel.isDragging === false,
    `cancel 前=${preCancel} mid=${midCancel.ratioAttr} 回滚后=${afterCancel.ratioAttr} isDragging=${afterCancel.isDragging}`);

  // D6 ⑥：960 档把手隐藏 + 单 pane
  await setWidth(960);
  const narrow = await splitState();
  assert('D6', '⑥ 960 档：把手 display:none + aria-hidden + tabIndex -1 + 单 pane（第三子隐藏）',
    narrow.dividerDisplay === 'none' && narrow.dividerAriaHidden === 'true' && narrow.dividerTabIndex === -1 &&
    narrow.thirdDisplay === 'none' && narrow.childCount === 3,
    JSON.stringify(narrow));

  // D7 ⑦：放宽 1400 恢复双 pane
  await setWidth(1400);
  const wide = await splitState();
  assert('D7', '⑦ 放宽 1400：把手可见可聚焦 + 双 pane 恢复',
    wide.dividerDisplay !== 'none' && wide.dividerTabIndex === 0 && wide.dividerAriaHidden === null &&
    wide.thirdDisplay !== 'none' && wide.childCount === 3,
    JSON.stringify(wide));
}

/* ---------- 运行 ---------- */
let exitCode = 0;
try {
  await main();
  exitCode = results.some((r) => r.status === 'fail') ? 1 : 0;
} catch (e) {
  console.error('探针异常：', e);
  results.push({ id: 'ERR', name: '探针异常', status: 'fail', evidence: String(e) });
  exitCode = 2;
} finally {
  const cleanup = await stopElectron();
  writeFileSync(OUT_JSON, JSON.stringify({ generatedAt: new Date().toISOString(), widthMode, cleanup, results }, null, 2));
  console.log(`结果写入 ${OUT_JSON}；exit=${exitCode}`);
}
process.exit(exitCode);