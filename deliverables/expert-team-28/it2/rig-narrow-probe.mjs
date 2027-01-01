/**
 * expert-team-28 iter-2 rig 窄窗响应式走查探针（一次性，不入 src/ 与 git 提交范围）
 * Node >=22 内置 WebSocket 零依赖 CDP 驱动（同 it1 rig-focus-probe.mjs 先例）。
 *
 * 断言来源：deliverables/expert-team-28/design/DESIGN.md §5/§6（机制重映射三档，
 * 见 it2/design.md）+ src/renderer/lib/breakpoints.ts（1280/1100/960 单一源）
 * + src/renderer/styles/global.css:6223 起 iter-2 EOF 分区 + App.tsx useNarrowTier 接线。
 *
 * 宽度切换：优先 Browser.setWindowBounds（browser WS，真实改窗）；历史坑
 * （Electron CDP Browser 域 -32601，见知识库沉淀）若失败则如实标注并退
 * Emulation.setDeviceMetricsOverride（仅改渲染视口，innerWidth 随之变化）。
 * useNarrowTier 未向 window 暴露：档位以 DOM 副作用间接验证——顶栏次级 4 钮
 * 条件渲染（JS tier==='drawer' 直证）、其余为 CSS 媒体查询实测（局限见报告）。
 *
 * 诚实披露：CDP 截图物理限制——本探针不做截图，只报告 getComputedStyle /
 * offsetWidth / classList / data 属性实测。真实键盘/鼠标经 Input.dispatch*
 * 注入（点击前 scrollIntoView 保证视口内，it1 教训）。
 *
 * 用法：`node deliverables/expert-team-28/it2/rig-narrow-probe.mjs`
 * 探针自启 Electron（--remote-debugging-port=9226 --user-data-dir=<隔离目录>），
 * 结束时 taskkill /PID <根PID> /T /F 只杀自己启动的进程树。
 * 退出码：全部断言 pass → 0；任一 fail → 1；探针异常 → 2。
 * 结果 JSON 写入同目录 rig-narrow-probe-results.json。
 */
import { spawn, execFile } from 'node:child_process';
import { writeFileSync, rmSync, mkdirSync, openSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = resolve(HERE, '..', '..', '..');
const CDP_HTTP = 'http://127.0.0.1:9226';
const OUT_JSON = join(HERE, 'rig-narrow-probe-results.json');
const USER_DATA_DIR = join(HERE, 'rig-userdata-narrow');
const ELECTRON_EXE = join(PROJECT_ROOT, 'node_modules', 'electron', 'dist', 'electron.exe');
const HEIGHT = 900;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const results = [];
const snapshots = {};
let widthMode = 'unknown'; // 'Browser.setWindowBounds' | 'Emulation.setDeviceMetricsOverride'
let widthModeNote = '';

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
  electronProc = spawn(ELECTRON_EXE, ['.', '--remote-debugging-port=9226', `--user-data-dir=${USER_DATA_DIR}`], {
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
  // 复核：tasklist 是否还有 electron.exe 残留（本探针只启动过这一棵树）
  const remaining = await new Promise((res) => {
    execFile('tasklist', ['/FI', 'IMAGENAME eq electron.exe'], (err, stdout) => {
      res(!err && /electron\.exe/i.test(stdout) ? stdout.trim().split('\n').length - 1 : 0);
    });
  });
  console.log(`进程清理：taskkill /PID ${pid} /T /F 已执行，残留 electron.exe 行数=${remaining}`);
  return `taskkill /PID ${pid} /T /F; 残留行数=${remaining}`;
}

/* ---------- CDP 连接 ---------- */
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

/* ---------- 宽度切换 ---------- */
let browserClient = null;
async function initWidthMode(pageTarget) {
  try {
    const version = await fetchJson('/json/version');
    if (!version.webSocketDebuggerUrl) throw new Error('无 browser WS 端点');
    browserClient = new CdpClient(version.webSocketDebuggerUrl);
    await browserClient.connect();
    const win = await browserClient.send('Browser.getWindowForTarget', { targetId: pageTarget.id });
    const bounds = await browserClient.send('Browser.setWindowBounds', {
      windowId: win.windowId,
      bounds: { width: 1400, height: HEIGHT, left: 0, top: 0 },
    });
    widthMode = 'Browser.setWindowBounds';
    widthModeNote = `windowId=${win.windowId} 首测 bounds=${JSON.stringify(bounds)}`;
    console.log(`宽度模式：Browser.setWindowBounds 可用（${widthModeNote}）`);
    return true;
  } catch (e) {
    widthMode = 'Emulation.setDeviceMetricsOverride';
    widthModeNote = `Browser 域不可用（${e.message}），退 Emulation 视口覆盖（仅改渲染视口，innerWidth 随之变化）`;
    console.log(`宽度模式：${widthModeNote}`);
    if (browserClient) { browserClient.close(); browserClient = null; }
    return false;
  }
}
async function setWidth(w) {
  if (widthMode === 'Browser.setWindowBounds' && browserClient) {
    await browserClient.send('Browser.setWindowBounds', { windowId: currentWindowId, bounds: { width: w, height: HEIGHT, left: 0, top: 0 } });
  } else {
    await page.send('Emulation.setDeviceMetricsOverride', { width: w, height: HEIGHT, deviceScaleFactor: 1, mobile: false });
  }
  const ok = await waitFor(`window.innerWidth === ${w}`, 4_000, 120);
  await sleep(450); // 含 sidebar transform 过渡收敛
  const actual = await evalJs('window.innerWidth');
  console.log(`宽度设定 ${w}px → 实际 innerWidth=${actual}px（waitFor=${ok}）`);
  return { requested: w, actual, waitOk: ok };
}
let currentWindowId = null;
async function initWindowId() {
  if (widthMode !== 'Browser.setWindowBounds' || !browserClient) return;
  const target = await getPageTarget();
  const win = await browserClient.send('Browser.getWindowForTarget', { targetId: target.id });
  currentWindowId = win.windowId;
}

/* ---------- 真实鼠标注入 ---------- */
async function clickAt(x, y) {
  await page.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await page.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  await sleep(300);
}
async function clickByText(text) {
  const rect = await evalJs(`(() => {
    const el = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === ${JSON.stringify(text)} || b.textContent.includes(${JSON.stringify(text)}));
    if (!el) return null;
    el.scrollIntoView({ block: 'center' });
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, inViewport: r.top >= 0 && r.bottom <= innerHeight, visible: r.width > 0 && r.height > 0 };
  })()`);
  if (!rect || !rect.visible) throw new Error(`点击目标不可见/不存在：${text}`);
  if (!rect.inViewport) throw new Error(`点击目标仍在视口外：${text} (${JSON.stringify(rect)})`);
  await clickAt(rect.x, rect.y);
  await sleep(350);
  return rect;
}
async function clickBySelector(selector) {
  const rect = await evalJs(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) return null;
    el.scrollIntoView({ block: 'center' });
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, inViewport: r.top >= 0 && r.bottom <= innerHeight, visible: r.width > 0 && r.height > 0, display: getComputedStyle(el).display };
  })()`);
  if (!rect || !rect.visible) throw new Error(`选择器目标不可见/不存在：${selector} (${JSON.stringify(rect)})`);
  if (!rect.inViewport) throw new Error(`选择器目标在视口外：${selector} (${JSON.stringify(rect)})`);
  await clickAt(rect.x, rect.y);
  await sleep(350);
  return rect;
}

/* ---------- 布局采样 ---------- */
async function snapshot(label) {
  const snap = await evalJs(`(() => {
    const cs = (sel) => { const el = document.querySelector(sel); return el ? getComputedStyle(el) : null; };
    const ow = (sel) => { const el = document.querySelector(sel); return el ? el.offsetWidth : null; };
    const rectOf = (sel) => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); return { left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), bottom: Math.round(r.bottom), width: Math.round(r.width) }; };
    const btnTexts = [...document.querySelectorAll('.topbar-actions button')].map((b) => (b.textContent || '').trim());
    const readerEl = document.querySelector('.viewer > .viewer-body, .viewer > .editor, .viewer > .viewer-header');
    const panes = document.querySelector('.viewer-panes');
    const bulk = document.querySelector('.bulk-bar');
    const statusMsg = document.querySelector('.status-msg');
    return {
      label: ${JSON.stringify(label)},
      innerWidth: window.innerWidth, innerHeight: window.innerHeight,
      docScrollWidth: document.documentElement.scrollWidth,
      docClientWidth: document.documentElement.clientWidth,
      bodyScrollWidth: document.body.scrollWidth,
      hasHScroll: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      dataSidebarOpen: document.querySelector('.app')?.getAttribute('data-sidebar-open') ?? null,
      sidebar: { width: ow('.sidebar'), position: cs('.sidebar')?.position, transform: cs('.sidebar')?.transform, display: cs('.sidebar')?.display, rect: rectOf('.sidebar') },
      listColumn: { width: ow('.list-column'), computedWidth: cs('.list-column')?.width },
      itemList: { width: ow('.item-list') },
      reader: readerEl ? { tag: readerEl.className, maxWidth: getComputedStyle(readerEl).maxWidth, offsetWidth: readerEl.offsetWidth } : null,
      topbarButtons: btnTexts,
      secondaryPresent: {
        link: btnTexts.some((t) => t.includes('收藏链接')),
        save: btnTexts.some((t) => t.includes('保存资源')),
        push: btnTexts.some((t) => t.includes('推送到思源')),
        pull: btnTexts.some((t) => t.includes('从思源拉取')),
      },
      primaryPresent: { create: btnTexts.some((t) => t.includes('新建笔记')), settings: btnTexts.some((t) => t.includes('设置')) },
      sidebarToggle: { display: cs('.sidebar-toggle')?.display, offsetWidth: ow('.sidebar-toggle'), rect: rectOf('.sidebar-toggle') },
      scrim: { display: cs('.sidebar-scrim')?.display, position: cs('.sidebar-scrim')?.position, zIndex: cs('.sidebar-scrim')?.zIndex, offsetWidth: ow('.sidebar-scrim') },
      statusPath: { display: cs('.status-path')?.display, offsetWidth: ow('.status-path') },
      statusMsgText: statusMsg ? (statusMsg.textContent || '').trim() : null,
      split: panes ? {
        childCount: panes.children.length,
        dividerDisplay: panes.querySelector('.split-divider') ? getComputedStyle(panes.querySelector('.split-divider')).display : null,
        dividerWidth: panes.querySelector('.split-divider')?.offsetWidth ?? null,
        thirdDisplay: panes.children[2] ? getComputedStyle(panes.children[2]).display : null,
        thirdClass: panes.children[2] ? panes.children[2].className : null,
        viewerCount: panes.querySelectorAll(':scope > .viewer').length,
      } : null,
      bulkBar: bulk ? {
        position: getComputedStyle(bulk).position,
        left: getComputedStyle(bulk).left,
        right: getComputedStyle(bulk).right,
        width: getComputedStyle(bulk).width,
        maxWidth: getComputedStyle(bulk).maxWidth,
        zIndex: getComputedStyle(bulk).zIndex,
        rect: rectOf('.bulk-bar'),
      } : null,
    };
  })()`);
  snapshots[label] = snap;
  console.log(`[snap ${label}] w=${snap.innerWidth} sidebar=${JSON.stringify(snap.sidebar)} list=${snap.listColumn?.width} reader=${JSON.stringify(snap.reader)} secondary=${JSON.stringify(snap.secondaryPresent)} toggle=${snap.sidebarToggle.display} dataOpen=${snap.dataSidebarOpen} scrim=${snap.scrim.display} split=${JSON.stringify(snap.split)} bulk=${JSON.stringify(snap.bulkBar)} hScroll=${snap.hasHScroll} statusMsg=${JSON.stringify(snap.statusMsgText)}`);
  return snap;
}

const noHScroll = (s) => !s.hasHScroll && s.docScrollWidth <= s.docClientWidth + 1;

async function main() {
  await startElectron();
  const target = await getPageTarget();
  page = new CdpClient(target.webSocketDebuggerUrl);
  await page.connect();
  await page.send('Runtime.enable');
  await page.send('Page.enable');
  await initWidthMode(target);
  await initWindowId();

  const ready = await waitFor(`document.readyState === 'complete' && document.querySelectorAll('button').length > 3 && document.body.innerText.includes('新建笔记')`, 30_000);
  if (!ready) throw new Error('应用 30s 内未就绪');
  await sleep(400);

  // ===== 前置：宽窗 1400 新建笔记 + 开分屏 + 批量全选（bulk-bar 浮出）=====
  await setWidth(1400);
  await clickByText('新建笔记');
  await sleep(500);
  if (!(await waitFor(`document.querySelector('.viewer') !== null`, 8_000))) throw new Error('新建笔记后 .viewer 未出现');
  await clickByText('分屏');
  await sleep(400);
  if (!(await waitFor(`document.querySelector('.viewer-panes') !== null && document.querySelectorAll('.viewer-panes > *').length === 3`, 8_000))) {
    throw new Error('分屏开启后 .viewer-panes 三子节点未就绪');
  }
  await clickByText('批量管理');
  await sleep(350);
  await clickByText('全选');
  await sleep(450);
  if (!(await waitFor(`document.querySelector('.bulk-bar') !== null`, 8_000))) throw new Error('批量全选后 .bulk-bar 未浮出');

  // ===== F：full >1280（1400）=====
  const f = await snapshot('full-1400');
  assert('F1', 'full 1400：三栏完整、侧栏可见非抽屉态（position 非 fixed、transform none、宽 200）',
    f.sidebar.width === 200 && f.sidebar.position !== 'fixed' && f.sidebar.transform === 'none' && f.sidebar.rect.left >= 0,
    JSON.stringify(f.sidebar));
  assert('F2', 'full 1400：列表列 340px、阅读区 max-width 840px（非 compact）',
    f.listColumn.width === 340 && f.reader?.maxWidth === '840px',
    `list=${f.listColumn.width} reader=${JSON.stringify(f.reader)}`);
  assert('F3', 'full 1400：顶栏次级 4 钮全部可见 + 主操作组在场',
    Object.values(f.secondaryPresent).every(Boolean) && f.primaryPresent.create && f.primaryPresent.settings,
    JSON.stringify({ secondary: f.secondaryPresent, primary: f.primaryPresent, buttons: f.topbarButtons }));
  assert('F4', 'full 1400：sidebar-toggle 隐藏、data-sidebar-open=false、无横向滚动条',
    f.sidebarToggle.display === 'none' && f.dataSidebarOpen === 'false' && noHScroll(f),
    `toggle=${f.sidebarToggle.display} dataOpen=${f.dataSidebarOpen} docScroll=${f.docScrollWidth}/${f.docClientWidth}`);
  assert('F5', 'full 1400：分屏双 pane（divider 与第三子节点可见）+ bulk-bar absolute 锚定 left:200 width:340',
    f.split?.childCount === 3 && f.split.dividerDisplay !== 'none' && f.split.thirdDisplay !== 'none' &&
      f.bulkBar?.position === 'absolute' && f.bulkBar.left === '200px' && f.bulkBar.width === '340px' && f.bulkBar.zIndex === '5',
    `split=${JSON.stringify(f.split)} bulk=${JSON.stringify(f.bulkBar)}`);
  assert('F6', 'full 1400：状态栏路径位可见',
    f.statusPath.display !== 'none' && f.statusPath.offsetWidth > 0, JSON.stringify(f.statusPath));

  // ===== 边界 1281：仍 full =====
  await setWidth(1281);
  const b1281 = await snapshot('boundary-1281');
  assert('B1281', '边界 1281：阅读区仍 840px、列表 340px、次级 4 钮在场（未落 compact）',
    b1281.reader?.maxWidth === '840px' && b1281.listColumn.width === 340 && Object.values(b1281.secondaryPresent).every(Boolean),
    `reader=${JSON.stringify(b1281.reader)} list=${b1281.listColumn.width} secondary=${JSON.stringify(b1281.secondaryPresent)}`);

  // ===== C：compact 1280 =====
  await setWidth(1280);
  const c = await snapshot('compact-1280');
  assert('C1', 'compact 1280：阅读区收敛至 max-width 680px（< full 档 840）',
    c.reader?.maxWidth === '680px' && c.reader.offsetWidth <= 680,
    `reader=${JSON.stringify(c.reader)}`);
  assert('C2', 'compact 1280：列表列维持 340px、侧栏 200 非抽屉、次级 4 钮在场、无横向滚动条',
    c.listColumn.width === 340 && c.sidebar.position !== 'fixed' && Object.values(c.secondaryPresent).every(Boolean) && noHScroll(c),
    `list=${c.listColumn.width} sidebar=${JSON.stringify(c.sidebar)} hScroll=${c.hasHScroll}`);

  // ===== 边界 1101：仍 compact（列表未收）=====
  await setWidth(1101);
  const b1101 = await snapshot('boundary-1101');
  assert('B1101', '边界 1101：列表列仍 340px、bulk-bar 仍 absolute left:200 width:340、状态路径位可见、分屏双 pane',
    b1101.listColumn.width === 340 && b1101.bulkBar?.position === 'absolute' && b1101.bulkBar.left === '200px' && b1101.bulkBar.width === '340px' &&
      b1101.statusPath.display !== 'none' && b1101.split?.dividerDisplay !== 'none' && b1101.split?.thirdDisplay !== 'none',
    `list=${b1101.listColumn.width} bulk=${JSON.stringify(b1101.bulkBar)} statusPath=${JSON.stringify(b1101.statusPath)} split=${JSON.stringify(b1101.split)}`);

  // ===== L：list-narrow 1100 =====
  await setWidth(1100);
  const l = await snapshot('list-narrow-1100');
  assert('L1', 'list-narrow 1100：列表列 ≈280px（--layout-list-width-compact 实测，.list-column 与 .item-list 同源）',
    l.listColumn.width === 280 && l.itemList.width === 280,
    `listColumn=${JSON.stringify(l.listColumn)} itemList=${JSON.stringify(l.itemList)}`);
  assert('L2', 'list-narrow 1100：BulkActionBar 流式定位（fixed、left/right 16px、width auto、max-width 560、z-index 46，不再 left:200/width:340 钉死）',
    l.bulkBar?.position === 'fixed' && l.bulkBar.left === '16px' && l.bulkBar.right === '16px' && l.bulkBar.maxWidth === '560px' && l.bulkBar.zIndex === '46' &&
      l.bulkBar.rect.left >= 16 && l.bulkBar.rect.right <= l.innerWidth - 16,
    JSON.stringify(l.bulkBar));
  assert('L3', 'list-narrow 1100：状态栏路径位隐藏 + 分屏退化单 pane（divider 与第三子节点 display:none）+ 无横向滚动条',
    l.statusPath.display === 'none' && l.split?.dividerDisplay === 'none' && l.split?.thirdDisplay === 'none' && noHScroll(l),
    `statusPath=${JSON.stringify(l.statusPath)} split=${JSON.stringify(l.split)} docScroll=${l.docScrollWidth}/${l.docClientWidth}`);

  // ===== 边界 961：仍 list-narrow（抽屉未触发）=====
  await setWidth(961);
  const b961 = await snapshot('boundary-961');
  assert('B961', '边界 961：列表 280px、次级 4 钮仍在场、sidebar-toggle 隐藏、侧栏非 fixed（未落 drawer）、无横向滚动',
    b961.listColumn.width === 280 && Object.values(b961.secondaryPresent).every(Boolean) && b961.sidebarToggle.display === 'none' && b961.sidebar.position !== 'fixed' && !b961.hasHScroll,
    `list=${b961.listColumn.width} secondary=${JSON.stringify(b961.secondaryPresent)} toggle=${b961.sidebarToggle.display} sidebar=${JSON.stringify(b961.sidebar)} hScroll=${b961.hasHScroll} docScroll=${b961.docScrollWidth}/${b961.docClientWidth} bodyScroll=${b961.bodyScrollWidth}`);

  // ===== D：drawer 960 =====
  await setWidth(960);
  const d = await snapshot('drawer-960-default');
  assert('D1', 'drawer 960：侧栏抽屉化默认隐藏（fixed + translateX(-100%)，rect.right<=0）',
    d.sidebar.position === 'fixed' && d.sidebar.transform !== 'none' && d.sidebar.rect.right <= 0,
    JSON.stringify(d.sidebar));
  assert('D2', 'drawer 960：sidebar-toggle 显形（display 非 none 且有尺寸）、data-sidebar-open=false、scrim 隐藏',
    d.sidebarToggle.display !== 'none' && d.sidebarToggle.offsetWidth > 0 && d.dataSidebarOpen === 'false' && d.scrim.display === 'none',
    `toggle=${JSON.stringify(d.sidebarToggle)} dataOpen=${d.dataSidebarOpen} scrim=${JSON.stringify(d.scrim)}`);
  assert('D3', 'drawer 960：顶栏次级 4 钮收起（JS tier 副作用：全部缺席）、主操作组恒在',
    Object.values(d.secondaryPresent).every((v) => !v) && d.primaryPresent.create && d.primaryPresent.settings,
    JSON.stringify({ secondary: d.secondaryPresent, primary: d.primaryPresent, buttons: d.topbarButtons }));
  assert('D4', 'drawer 960：列表 280px、bulk-bar 仍流式（fixed、z-index 46 < scrim 47 < sidebar 48）、分屏单 pane、无横向滚动条',
    d.listColumn.width === 280 && d.bulkBar?.position === 'fixed' && d.bulkBar.zIndex === '46' && d.split?.thirdDisplay === 'none' && noHScroll(d),
    `list=${d.listColumn.width} bulk=${JSON.stringify(d.bulkBar)} split=${JSON.stringify(d.split)} hScroll=${d.hasHScroll}`);
  assert('H1', '首次进入 drawer 档一次性轻提示（status-msg 含「窄窗口下部分按钮已收起」）',
    (d.statusMsgText || '').includes('窄窗口下部分按钮已收起'),
    `statusMsg=${JSON.stringify(d.statusMsgText)}（5 秒自动清除口径，采样时序内实测）`);

  // ===== D：真实鼠标开抽屉 =====
  await clickBySelector('.sidebar-toggle');
  await sleep(550);
  const dOpen = await snapshot('drawer-960-open');
  assert('D5', 'sidebar-toggle 真实点击：data-sidebar-open=true、侧栏展开（rect.left=0）、scrim 显示',
    dOpen.dataSidebarOpen === 'true' && dOpen.sidebar.rect.left === 0 && dOpen.scrim.display === 'block',
    `dataOpen=${dOpen.dataSidebarOpen} sidebar=${JSON.stringify(dOpen.sidebar)} scrim=${JSON.stringify(dOpen.scrim)}`);

  // ===== D：scrim 真实点击关闭 =====
  const inner = await evalJs('({ w: window.innerWidth, h: window.innerHeight })');
  await clickAt(Math.round(inner.w * 0.75), Math.round(inner.h / 2));
  await sleep(550);
  const dClosed = await snapshot('drawer-960-scrim-close');
  assert('D6', 'scrim 真实点击关闭：data-sidebar-open=false、侧栏回隐藏、scrim 隐藏',
    dClosed.dataSidebarOpen === 'false' && dClosed.sidebar.rect.right <= 0 && dClosed.scrim.display === 'none',
    `dataOpen=${dClosed.dataSidebarOpen} sidebar=${JSON.stringify(dClosed.sidebar)} scrim=${JSON.stringify(dClosed.scrim)}`);

  // ===== 回归：抽屉打开态直接放大到 1400，effect 复位 + full 恢复 =====
  await clickBySelector('.sidebar-toggle');
  await sleep(550);
  const preWiden = await snapshot('drawer-960-reopen');
  assert('D7', '前置：再次打开抽屉（data-sidebar-open=true）后放大回归',
    preWiden.dataSidebarOpen === 'true', `dataOpen=${preWiden.dataSidebarOpen}`);
  await setWidth(1400);
  const r = await snapshot('regression-1400');
  assert('R1', '回归 1400：抽屉态无残留（data-sidebar-open 复位 false、侧栏非 fixed 可见、toggle 隐藏）',
    r.dataSidebarOpen === 'false' && r.sidebar.position !== 'fixed' && r.sidebar.rect.left >= 0 && r.sidebarToggle.display === 'none',
    `dataOpen=${r.dataSidebarOpen} sidebar=${JSON.stringify(r.sidebar)} toggle=${r.sidebarToggle.display}`);
  assert('R2', '回归 1400：阅读区回 840px、列表回 340px、次级 4 钮全回、分屏双 pane 恢复、bulk-bar 回 absolute 锚定',
    r.reader?.maxWidth === '840px' && r.listColumn.width === 340 && Object.values(r.secondaryPresent).every(Boolean) &&
      r.split?.dividerDisplay !== 'none' && r.split?.thirdDisplay !== 'none' &&
      r.bulkBar?.position === 'absolute' && r.bulkBar.left === '200px' && r.bulkBar.width === '340px' && noHScroll(r),
    `reader=${JSON.stringify(r.reader)} list=${r.listColumn.width} secondary=${JSON.stringify(r.secondaryPresent)} split=${JSON.stringify(r.split)} bulk=${JSON.stringify(r.bulkBar)} hScroll=${r.hasHScroll}`);

  const failed = results.filter((x) => x.status === 'fail');
  writeFileSync(OUT_JSON, JSON.stringify({ generatedAt: new Date().toISOString(), widthMode, widthModeNote, cleanup: null, results, snapshots }, null, 2), 'utf8');
  console.log(`\n=== 探针结束：${results.length - failed.length}/${results.length} pass，失败 ${failed.length} 条，结果写入 ${OUT_JSON} ===`);
  process.exitCode = failed.length > 0 ? 1 : 0;
}

main()
  .catch((err) => {
    console.error('探针异常终止：', err);
    try { writeFileSync(OUT_JSON, JSON.stringify({ error: String(err), widthMode, widthModeNote, results, snapshots }, null, 2), 'utf8'); } catch { /* 忽略 */ }
    process.exitCode = 2;
  })
  .finally(async () => {
    if (page) page.close();
    if (browserClient) browserClient.close();
    const cleanup = await stopElectron();
    console.log(`进程清理确认：${cleanup}`);
    // 补写 cleanup 字段
    try {
      const data = JSON.parse(await import('node:fs').then((fs) => fs.readFileSync(OUT_JSON, 'utf8')));
      data.cleanup = cleanup;
      writeFileSync(OUT_JSON, JSON.stringify(data, null, 2), 'utf8');
    } catch { /* 结果文件未生成时忽略 */ }
  });
