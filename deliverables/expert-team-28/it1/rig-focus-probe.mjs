/**
 * expert-team-28 iter-1 rig 焦点走查探针（一次性，不入 src/ 与 git 提交范围）v2
 * Node ≥22 内置 WebSocket 零依赖 CDP 驱动：GET /json/list 取 page target →
 * Input.dispatchKeyEvent 真实键盘注入（Tab / Shift+Tab / Escape / Ctrl+K）+
 * Input.dispatchMouseEvent 真实点击（点击前 scrollIntoView 保证视口内）+
 * Runtime.evaluate 采样 document.activeElement 序列。
 *
 * 断言来源：deliverables/expert-team-28/design/DESIGN.md §2（T0–T3 时序 / 初始焦点
 * 优先级 / Tab 陷阱边界 / 回焦 / Esc 层序）+ src/renderer/components/DialogShell.tsx。
 * v1 教训修正：① CommandPalette.execute 先关面板再 run（面板预关闭，模板/确认的 T0
 * 可能记 null——按 §2.4 允许无回焦）；② 清空回收站按钮在设置对话框滚动区外，
 * 点击前必须 scrollIntoView；③ 嵌套 ConfirmDialog（设置之上）单独成场景验证。
 * 诚实披露：CDP 截图物理限制——本探针不做截图，只报告 activeElement 序列实测。
 *
 * 用法：先以 --remote-debugging-port=9225 --user-data-dir=<隔离目录> 启动 Electron，
 * 再 `node deliverables/expert-team-28/it1/rig-focus-probe.mjs`。
 * 退出码：全部断言 pass → 0；任一 fail → 1。结果 JSON 写入同目录 rig-focus-probe-results.json。
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CDP_HTTP = 'http://127.0.0.1:9225';
const OUT_JSON = join(dirname(fileURLToPath(import.meta.url)), 'rig-focus-probe-results.json');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- CDP 连接 ---------- */
async function getPageTarget() {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${CDP_HTTP}/json/list`);
      const targets = await res.json();
      const page = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
      if (page) return page;
    } catch { /* 端口未就绪，继续轮询 */ }
    await sleep(500);
  }
  throw new Error('CDP /json/list 在 30s 内未出现 page target');
}

let ws = null;
let nextId = 1;
const pending = new Map();
function send(method, params = {}) {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}
async function connect() {
  const target = await getPageTarget();
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(`${msg.error.message} (${msg.error.code})`));
      else resolve(msg.result);
    }
  });
  await send('Runtime.enable');
  await send('Page.enable');
}

/* ---------- 页面交互原语 ---------- */
async function evalJs(expression, awaitPromise = false) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise });
  if (r.exceptionDetails) throw new Error('evaluate 异常：' + JSON.stringify(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text));
  return r.result?.value;
}

const MOD = { shift: 8, ctrl: 2 };
async function keyEvent(type, { key, code, vk, modifiers = 0, text } = {}) {
  const params = { type, key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, modifiers };
  if (text !== undefined) params.text = text;
  await send('Input.dispatchKeyEvent', params);
}
async function pressKey({ key, code, vk, modifiers = 0, text }) {
  await keyEvent('keyDown', { key, code, vk, modifiers, text });
  await keyEvent('keyUp', { key, code, vk, modifiers });
}
const pressTab = () => pressKey({ key: 'Tab', code: 'Tab', vk: 9 });
const pressShiftTab = () => pressKey({ key: 'Tab', code: 'Tab', vk: 9, modifiers: MOD.shift });
const pressEscape = () => pressKey({ key: 'Escape', code: 'Escape', vk: 27 });
const pressCtrlK = () => pressKey({ key: 'k', code: 'KeyK', vk: 75, modifiers: MOD.ctrl, text: 'k' });
const pressEnter = () => pressKey({ key: 'Enter', code: 'Enter', vk: 13, text: '\r' });
async function insertText(text) {
  await send('Input.insertText', { text });
}
async function clickAt(x, y) {
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
}
/** 按文本定位按钮并真实点击：先 scrollIntoView 保证视口内，再取中心坐标点击 */
async function clickButtonByText(text, { scroll = true } = {}) {
  const rect = await evalJs(`(() => {
    const el = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === ${JSON.stringify(text)} || b.textContent.includes(${JSON.stringify(text)}));
    if (!el) return null;
    ${scroll ? 'el.scrollIntoView({ block: "center" });' : ''}
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, inViewport: r.top >= 0 && r.bottom <= innerHeight, visible: r.width > 0 && r.height > 0 };
  })()`);
  if (!rect || !rect.visible) throw new Error(`点击目标不可见/不存在：${text}`);
  if (!rect.inViewport) throw new Error(`点击目标仍在视口外：${text} (${JSON.stringify(rect)})`);
  await clickAt(rect.x, rect.y);
  await sleep(300);
  return rect;
}
async function waitFor(expression, timeoutMs = 10_000, intervalMs = 150) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await evalJs(`Boolean(${expression})`)) return true;
    await sleep(intervalMs);
  }
  return false;
}

/* ---------- 焦点采样 ---------- */
const sequence = [];
async function sample(label) {
  const snap = await evalJs(`(() => {
    const a = document.activeElement;
    const describe = (el) => el ? {
      tag: el.tagName,
      cls: el.className && typeof el.className === 'string' ? el.className : '',
      id: el.id || '',
      text: (el.textContent || '').trim().slice(0, 24),
      autofocus: el.hasAttribute('data-autofocus')
    } : null;
    const dialogs = [...document.querySelectorAll('[data-dialog-id]')].map((d) => d.getAttribute('data-dialog-id'));
    const top = document.querySelectorAll('[data-dialog-id]');
    const topDlg = top.length ? top[top.length - 1] : null;
    let focusables = [];
    if (topDlg) {
      focusables = Array.from(topDlg.querySelectorAll('button, [href], input, select, textarea, [tabindex]'))
        .filter((el) => el.tabIndex >= 0 && !el.disabled && el.getClientRects().length > 0)
        .map((el) => ({
          tag: el.tagName,
          cls: typeof el.className === 'string' ? el.className : '',
          text: (el.textContent || '').trim().slice(0, 24),
          autofocus: el.hasAttribute('data-autofocus')
        }));
    }
    return {
      active: describe(a),
      dialogs,
      topDialogId: topDlg ? topDlg.getAttribute('data-dialog-id') : null,
      activeInTopDialog: topDlg ? topDlg.contains(a) : false,
      focusables
    };
  })()`);
  snap.label = label;
  sequence.push(snap);
  console.log(`[${label}] dialogs=${JSON.stringify(snap.dialogs)} top=${snap.topDialogId} activeInTop=${snap.activeInTopDialog} active=${JSON.stringify(snap.active)}`);
  return snap;
}

/* ---------- 断言框架 ---------- */
const results = [];
function assert(id, name, pass, evidence) {
  results.push({ id, name, status: pass ? 'pass' : 'fail', evidence });
  console.log(`${pass ? 'PASS' : 'FAIL'} ${id} ${name} — ${evidence}`);
}
const isCls = (snap, cls) => snap?.active?.cls?.includes(cls) ?? false;
const topIs = (snap, dialogId) => snap?.topDialogId === dialogId;
const sameEl = (a, f) => !!a && !!f && a.cls === f.cls && a.text === f.text;

/* ---------- 主流程 ---------- */
async function main() {
  await connect();
  console.log('CDP 已连接，等待应用就绪…');
  const ready = await waitFor(`document.readyState === 'complete' && document.querySelectorAll('button').length > 3 && document.body.innerText.includes('新建笔记')`, 30_000);
  if (!ready) throw new Error('应用 30s 内未就绪');
  await sleep(500);
  await sample('boot');

  // ===== 场景 0：点击「新建笔记」→ 编辑器聚焦（确立可观测的 T0 触发元素）=====
  await clickButtonByText('新建笔记', { scroll: false });
  await sleep(400);
  const editorFocused = await sample('after-new-note');
  assert('A0', '前置：新建笔记后焦点在编辑器 textarea（后续面板 T0 触发元素）',
    isCls(editorFocused, 'editor-textarea'),
    `active=${JSON.stringify(editorFocused.active)}`);

  // ===== 场景 1：CommandPalette T1 + Esc T3（干净链路：面板未被预关闭）=====
  await pressCtrlK();
  await sleep(400);
  const paletteOpen = await sample('palette-open');
  assert('A1', 'T1 命令面板打开后焦点落在 [data-autofocus] .palette-input',
    topIs(paletteOpen, 'command-palette') && isCls(paletteOpen, 'palette-input') && paletteOpen.active?.autofocus === true,
    `top=${paletteOpen.topDialogId} active.cls=${paletteOpen.active?.cls} autofocus=${paletteOpen.active?.autofocus}`);

  await pressEscape();
  await sleep(400);
  const afterPaletteEsc = await sample('after-palette-esc');
  assert('A5', 'T3 Esc 关闭命令面板后焦点回到 T0 触发元素（编辑器 textarea）',
    afterPaletteEsc.dialogs.length === 0 && isCls(afterPaletteEsc, 'editor-textarea'),
    `dialogs=${JSON.stringify(afterPaletteEsc.dialogs)} active=${JSON.stringify(afterPaletteEsc.active)}`);

  // ===== 场景 2：非嵌套 ConfirmDialog（note.delete，danger）T1 + T2 =====
  await pressCtrlK();
  await sleep(400);
  await insertText('删除当前笔记');
  await sleep(350);
  await pressEnter();
  await sleep(500);
  const confirmOpen = await sample('confirm-open');
  assert('A6', 'T1 非嵌套危险确认打开后初始焦点在取消钮（.modal-actions 首个）',
    topIs(confirmOpen, 'confirm-dialog') && confirmOpen.active?.text === '取消' && confirmOpen.focusables[0]?.text === '取消',
    `top=${confirmOpen.topDialogId} active=${JSON.stringify(confirmOpen.active)} focusables[0]=${JSON.stringify(confirmOpen.focusables[0])}`);

  await pressTab();
  await sleep(150);
  const confirmTab1 = await sample('confirm-tab-1');
  await pressTab();
  await sleep(150);
  const confirmTab2 = await sample('confirm-tab-2');
  assert('A7', 'T2 确认框 Tab 在「取消/删除」间循环且末尾环绕回取消',
    topIs(confirmTab1, 'confirm-dialog') && confirmTab1.activeInTopDialog && confirmTab1.active?.text !== '取消' &&
      topIs(confirmTab2, 'confirm-dialog') && confirmTab2.active?.text === '取消',
    `tab1=${JSON.stringify(confirmTab1.active)} tab2=${JSON.stringify(confirmTab2.active)}`);

  // Esc 关闭确认框（T0 可能记 null——面板预关闭竞态，按 §2.4 允许无回焦，只断言关闭）
  await pressEscape();
  await sleep(400);
  const afterConfirmEsc = await sample('after-confirm-esc');
  assert('A7b', 'Esc 关闭确认框后对话框已卸载（回焦目标如实记录）',
    !afterConfirmEsc.dialogs.includes('confirm-dialog'),
    `dialogs=${JSON.stringify(afterConfirmEsc.dialogs)} active=${JSON.stringify(afterConfirmEsc.active)}`);

  // ===== 场景 3：TemplateDialog T1 + T2 陷阱 + Esc 关闭 =====
  await pressCtrlK();
  await sleep(400);
  await insertText('从模板新建');
  await sleep(350);
  await pressEnter();
  await sleep(450);
  const templateOpen = await sample('template-open');
  assert('A2', 'T1 模板对话框打开后焦点落在 [data-autofocus] .template-filter-input',
    topIs(templateOpen, 'template-dialog') && isCls(templateOpen, 'template-filter-input') && templateOpen.active?.autofocus === true,
    `top=${templateOpen.topDialogId} active.cls=${templateOpen.active?.cls} autofocus=${templateOpen.active?.autofocus}`);

  const firstF = templateOpen.focusables[0];
  const lastF = templateOpen.focusables[templateOpen.focusables.length - 1];
  await pressShiftTab();
  await sleep(150);
  const shiftBack = await sample('template-shift-tab');
  assert('A3b', 'T2 Shift+Tab 在首元素时环绕到末元素',
    topIs(shiftBack, 'template-dialog') && shiftBack.activeInTopDialog && sameEl(shiftBack.active, lastF),
    `active=${JSON.stringify(shiftBack.active)} expectedLast=${JSON.stringify(lastF)}`);

  const tabSeq = [];
  for (let i = 0; i < templateOpen.focusables.length + 1; i++) {
    await pressTab();
    await sleep(120);
    tabSeq.push(await sample(`template-tab-${i}`));
  }
  const allInside = tabSeq.every((s) => topIs(s, 'template-dialog') && s.activeInTopDialog);
  const wrapsLastToFirst = sameEl(tabSeq[0]?.active, firstF);
  const visitedAll = templateOpen.focusables.every((f) => tabSeq.some((s) => sameEl(s.active, f)));
  assert('A3', `T2 模板对话框 Tab 陷阱：${tabSeq.length} 次 Tab 全程在对话框内、末→首环绕且访问全部可聚焦`,
    allInside && wrapsLastToFirst && visitedAll,
    `focusables=${templateOpen.focusables.length} allInside=${allInside} wrapsLastToFirst=${wrapsLastToFirst} visitedAll=${visitedAll} seq=${tabSeq.map((s) => s.active?.cls || s.active?.text).join(' -> ')}`);

  await pressEscape();
  await sleep(400);
  const afterTemplateEsc = await sample('after-template-esc');
  assert('A4', 'Esc 关闭模板对话框后对话框已卸载（回焦目标如实记录）',
    !afterTemplateEsc.dialogs.includes('template-dialog'),
    `dialogs=${JSON.stringify(afterTemplateEsc.dialogs)} active=${JSON.stringify(afterTemplateEsc.active)}`);

  // ===== 场景 4：SettingsDialog（浏览型 T1）→ 嵌套 ConfirmDialog（danger）T1 + 遮罩 T3 =====
  await clickButtonByText('设置', { scroll: false });
  await sleep(400);
  const settingsOpen = await sample('settings-open');
  assert('A9', 'T1 浏览型设置对话框打开后焦点落在对话框内首个可聚焦元素（非 body）',
    topIs(settingsOpen, 'settings-dialog') && settingsOpen.activeInTopDialog && settingsOpen.active?.tag !== 'BODY',
    `top=${settingsOpen.topDialogId} active=${JSON.stringify(settingsOpen.active)}`);

  await clickButtonByText('清空回收站');
  await sleep(500);
  const nestedConfirm = await sample('nested-confirm-open');
  assert('A6n', 'T1 嵌套危险确认（设置之上）打开后初始焦点在取消钮',
    topIs(nestedConfirm, 'confirm-dialog') && nestedConfirm.active?.text === '取消',
    `dialogs=${JSON.stringify(nestedConfirm.dialogs)} active=${JSON.stringify(nestedConfirm.active)}`);

  // 遮罩点击关闭确认框 → 焦点应回到触发元素「清空回收站…」
  await clickAt(8, 8);
  await sleep(450);
  const afterMask = await sample('after-mask-close');
  assert('A8', 'T3 遮罩点击关闭嵌套确认框后焦点回到触发元素「清空回收站…」',
    !afterMask.dialogs.includes('confirm-dialog') && afterMask.active?.text?.includes('清空回收站'),
    `dialogs=${JSON.stringify(afterMask.dialogs)} active=${JSON.stringify(afterMask.active)}`);

  await pressEscape();
  await sleep(400);
  const finalSnap = await sample('final');
  assert('A10', 'Esc 关闭设置对话框后对话框已卸载',
    finalSnap.dialogs.length === 0,
    `dialogs=${JSON.stringify(finalSnap.dialogs)} active=${JSON.stringify(finalSnap.active)}`);

  const failed = results.filter((r) => r.status === 'fail');
  writeFileSync(OUT_JSON, JSON.stringify({ generatedAt: new Date().toISOString(), results, sequence }, null, 2), 'utf8');
  console.log(`\n=== 探针结束：${results.length - failed.length}/${results.length} pass，失败 ${failed.length} 条，结果写入 ${OUT_JSON} ===`);
  process.exit(failed.length > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error('探针异常终止：', err);
  try { writeFileSync(OUT_JSON, JSON.stringify({ error: String(err), results, sequence }, null, 2), 'utf8'); } catch { /* 忽略 */ }
  process.exit(2);
});
