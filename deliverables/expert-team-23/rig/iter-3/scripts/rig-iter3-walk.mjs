/**
 * expert-team-23 iter-3 QA rig 门禁轮主走查脚本（零施工权——只测不改；产物 = 截图 +
 * verdict-data-iter3.json 结构化数据）。iter-1 rig-cdp-lib.mjs 方法论承用（CDP 驱动/截图
 * fromSurface:false/PID-scoped 树杀/键盘三元组/Input.insertText）+ iter-2 G3 显式控制口径。
 *
 * 范围权威 = test-ledger §4.4（iter-3 专项四面）+ §4.1 公共纪律七件：
 * ① 时序对照：矩阵五类代表面同参截图 × 明暗双底（modal 入场 kb-rise-in / 面板入场
 *    kb-rise-sm-in / chip 淡入 kb-fade-in / hover 过渡 / 按压 scale 0.98）+ 960/1280 双宽
 *    + system 态 + Animation 域事件运行时证据；
 * ② 台账 GUI 对账：ShortcutHelpDialog/CommandPalette/QuickSwitcher 可达面 computed 采样 +
 *    UnsavedChangesDialog mask 无 close 行为面实证（脏草稿切换拦截）；
 * ③ reduced-motion 补走查：Emulation.setEmulatedMedia reduce 匹配态 CSS 面零动效 computed
 *    采样 + JS 面 matchMedia auto 路径 + OutlinePanel jumpTo 滚动差量（auto vs smooth 实证）；
 * ④ OBS-1 搭车复测（spec §9.3③ 取消置顶落达布尔）+ 双根 mtime-in-window 终审（窗起
 *    2026-12-25T13:58:00Z = 上轮末写 21:57:23+08 与本轮首写之间）。
 *
 * 纪律：用户驻留 6 PID 禁杀（PowerShell Get-Process 权威）；归属三证全过禁注入；隔离
 * userData --user-data-dir；occluded 节流对策 setFocusEmulationEnabled+bringToFront；
 * 合成 input 不触发 onChange 须 Input.insertText；evalJS 禁 node 变量简写（全 JSON.stringify）。
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import * as L from '../../iter-1/scripts/rig-cdp-lib.mjs';

const RIG_DIR3 = 'C:/Users/87110/AppData/Local/Temp/kb-rig-et23-iter3';
const PORT = 9227;
const SHOTS = 'E:/workspace/商城/knowledge-base/deliverables/expert-team-23/rig/iter-3/shots';
const VERDICT = 'E:/workspace/商城/knowledge-base/deliverables/expert-team-23/rig/iter-3/verdict-data-iter3.json';
const USER_CONFIG = 'C:/Users/87110/AppData/Roaming/local-knowledge-base/config.json';
const REAL_ROOTS = ['E:/tool/zsk', 'E:/workspace/笔记本知识库/知识库数据'];
const WINDOW_START_MS = Date.parse('2026-12-25T13:58:00Z'); // 窗起 = 上轮末写(21:57:23+08)与本轮首写之间
const LONG_SAMPLE = '时序走查长样本';
const PIN_NOTE = '置顶走查笔记';
const USER_PIDS_EXPECT = [2964, 6168, 15096, 20436, 24784, 28460];

const R = {
  round: 'iter-3 QA rig 门禁轮（GUI 实证面）',
  date: new Date().toISOString(),
  meta: { port: PORT, userData: join(RIG_DIR3, 'userdata'), rigDir: RIG_DIR3, windowStartMs: WINDOW_START_MS, windowStartIso: new Date(WINDOW_START_MS).toISOString() },
  attribution: {},
  userInstancesPre: [],
  configSha: {},
  timing: { faces: [], widthPasses: [], systemState: null },
  ledgerGui: {},
  reducedMotion: {},
  obs1: null,
  unsavedDialogFace: null,
  dualRoot: null,
  residue: null,
  blocked: [],
  advisory: {},
};

function save() { writeFileSync(VERDICT, JSON.stringify(R, null, 2), 'utf8'); }
function ps(cmd) {
  const buf = execFileSync('powershell', ['-NoProfile', '-Command', `[Console]::OutputEncoding=[Text.Encoding]::UTF8; ${cmd}`], { stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 10 * 1024 * 1024 });
  return buf.toString('utf8').trim();
}
function userPids() {
  try {
    const out = ps('Get-Process -Name LocalKnowledgeBase -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Id');
    return out ? out.split(/\r?\n/).map((s) => s.trim()).filter(Boolean).map(Number) : [];
  } catch { return []; }
}
function configSha() {
  try { return execFileSync('sha256sum', [USER_CONFIG], { stdio: ['ignore', 'pipe', 'pipe'] }).toString().split(' ')[0]; } catch { return null; }
}
function countElectron() {
  try {
    const out = ps('Get-Process -Name electron -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Id');
    return out ? out.split(/\r?\n/).filter(Boolean).length : 0;
  } catch { return 0; }
}

// ---- CDP 扩展原语（mouseMoved / emulatedMedia / Animation 域 / 焦点模拟）----
const mouseMoved = (cdp, x, y) => cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
const setEmulatedMotion = (cdp, value) => cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value }] });
async function focusEmulation(cdp) {
  try { await cdp.send('Page.setFocusEmulationEnabled', { enabled: true }); } catch { /* noop */ }
  try { await cdp.send('Page.bringToFront'); } catch { /* noop */ }
}
/** Animation 域事件收集（animationCreated/Started 运行时证据——CSS 动画生命周期实证面） */
function attachAnimCollector(cdp) {
  const events = [];
  cdp.ws.addEventListener('message', (ev) => {
    try {
      const msg = JSON.parse(typeof ev.data === 'string' ? ev.data : Buffer.from(ev.data).toString('utf8'));
      if (msg.method === 'Animation.animationCreated' || msg.method === 'Animation.animationStarted') {
        const a = msg.params && msg.params.animation;
        events.push({
          t: Date.now(),
          method: msg.method,
          name: a && a.name != null ? a.name : null,
          duration: a && a.duration != null ? a.duration : null,
          raw: JSON.stringify(msg.params).slice(0, 300),
        });
      }
    } catch { /* 非 JSON/非目标事件 */ }
  });
  return events;
}
async function enableAnimDomain(cdp) {
  try { await cdp.send('Animation.enable'); return true; } catch { return false; }
}
/** 选择器动效属性采样（animation/transition 全族——规则表落点实证面） */
const sampleAnim = (cdp, sel) => cdp.evalJS(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return null; const cs = getComputedStyle(el); return { animationName: cs.animationName, animationDuration: cs.animationDuration, animationTimingFunction: cs.animationTimingFunction, animationFillMode: cs.animationFillMode, transitionProperty: cs.transitionProperty, transitionDuration: cs.transitionDuration, transitionTimingFunction: cs.transitionTimingFunction, transform: cs.transform }; })()`);
const rectCenter = (cdp, sel) => cdp.evalJS(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height }; })()`);

// ---- UI 驱动原语（iter-2 G3 口径承用）----
async function openSettings(cdp) {
  const r = await cdp.evalJS(`(() => { const b = [...document.querySelectorAll('header button.btn')].find(x => x.textContent.trim() === '设置'); if (!b) return 'MISSING'; b.click(); return 'OK'; })()`);
  if (r !== 'OK') return false;
  return !!(await L.waitFor(cdp, `!!document.querySelector('.modal-mask .modal-title')`, 8000));
}
async function closeSettings(cdp) {
  await L.pressEsc(cdp);
  return !!(await L.waitFor(cdp, `!document.querySelector('.modal-mask')`, 8000));
}
async function setRadio(cdp, name, index, attr, expect) {
  const cur = await cdp.evalJS(`document.documentElement.getAttribute(${JSON.stringify(attr)})`);
  if (cur === expect) return true;
  for (let attempt = 0; attempt < 4; attempt++) {
    const r = await cdp.evalJS(`(() => { const rs = document.querySelectorAll('input[name=${JSON.stringify(name)}]'); const el = rs[${index}]; if (!el) return 'MISSING'; if (el.disabled) return 'DISABLED'; el.click(); return 'CLICKED'; })()`);
    if (r === 'CLICKED') {
      const ok = await L.waitFor(cdp, `document.documentElement.getAttribute(${JSON.stringify(attr)}) === ${JSON.stringify(expect)}`, 10000);
      if (ok) return true;
    }
    await L.sleep(500);
  }
  return false;
}
async function openNote(cdp, title) {
  const r = await cdp.evalJS(`(() => { const rows = [...document.querySelectorAll('.list-item')]; const row = rows.find(x => (x.querySelector('.list-item-title')?.textContent || '').includes(${JSON.stringify(title)})); if (!row) return 'MISSING'; row.click(); return 'OK'; })()`);
  if (r !== 'OK') return false;
  return !!(await L.waitFor(cdp, `(() => { const t = document.querySelector('.viewer-title'); return t && t.textContent.includes(${JSON.stringify(title)}); })()`, 10000));
}
/** 大纲面板收尾关闭（常驻开关钮 title 隐藏大纲面板——跨主题轮残留态清理：溢出菜单大纲项
 *  仅在 !outlineOpen 条件渲染，dark 轮面 B 前置必须确认关闭态） */
async function closeOutlineIfOpen(cdp) {
  const open = await cdp.evalJS(`!!document.querySelector('.outline-panel')`);
  if (!open) return 'ALREADY-CLOSED';
  const r = await cdp.evalJS(`(() => { const b = [...document.querySelectorAll('.viewer-actions button')].find(x => (x.getAttribute('title') || '') === '隐藏大纲面板'); if (!b) return 'NO-TOGGLE'; b.click(); return 'OK'; })()`);
  if (r === 'OK') await L.waitFor(cdp, `!document.querySelector('.outline-panel')`, 5000);
  return r;
}
/** 更多钮 → 溢出菜单 → 指定面板项（大纲/历史入口——ViewerEditor 溢出组承载面） */
async function openPanelViaOverflow(cdp, itemText) {
  const more = await cdp.evalJS(`(() => { const b = [...document.querySelectorAll('button.btn')].find(x => (x.getAttribute('title') || '') === '展开更多操作'); if (!b) return 'MISSING'; b.click(); return 'OK'; })()`);
  if (more !== 'OK') return { step: 'moreButton', result: more };
  if (!(await L.waitFor(cdp, `!!document.querySelector('.overflow-menu')`, 6000))) return { step: 'overflowMenu', result: 'NOT-OPEN' };
  const clicked = await cdp.evalJS(`(() => { const items = [...document.querySelectorAll('.overflow-menu-item')]; const it = items.find(x => (x.textContent || '').includes(${JSON.stringify(itemText)})); if (!it) return 'MISSING'; it.click(); return 'OK'; })()`);
  if (clicked !== 'OK') return { step: 'menuItem', result: clicked };
  return { step: 'done', result: 'OK' };
}

// ---- 专项① 五类代表面（单主题单次执行——返回采样族）----
async function walkTimingFaces(cdp, theme, animEvents) {
  const faceOut = { theme, modalEntry: null, panelEntry: null, chipFadeIn: null, hoverTransition: null, pressScale: null };

  // 面 A modal 入场（SettingsDialog 承载——mask kb-fade-in fast :1630 + 面板 kb-rise-in base :1643）
  const evMark = animEvents.length;
  if (await openSettings(cdp)) {
    await L.sleep(400); // 入场动画窗（0.25s base）后采样——animationName computed  persists 终态
    const mask = await sampleAnim(cdp, '.modal-mask');
    const panel = await sampleAnim(cdp, '.modal-mask .modal');
    const shot = join(SHOTS, `timing-modal-entry-${theme}.png`);
    await L.screenshot(cdp, shot);
    faceOut.modalEntry = {
      mask, panel, screenshot: shot,
      animEventsDuringOpen: animEvents.slice(evMark).map((e) => ({ name: e.name, duration: e.duration })),
      theory: { mask: 'kb-fade-in 0.15s ease-out both（:1630）', panel: 'kb-rise-in 0.25s ease-out both（:1643）' },
    };
    await closeSettings(cdp);
  } else {
    faceOut.modalEntry = { error: 'OPEN-SETTINGS-FAILED' };
    R.blocked.push(`设置弹层打开失败（${theme}/modal 面）`);
  }

  // 面 B 面板入场（outline-panel :2446 kb-rise-sm-in base——更多→大纲路径；面板保持打开供专项③复用）
  // 前置：跨主题轮残留态清理（light 轮面 B 后大纲仍开 → dark 轮溢出菜单无大纲项——条件渲染面）
  await closeOutlineIfOpen(cdp);
  const evMark2 = animEvents.length;
  const overflowRes = await openPanelViaOverflow(cdp, '大纲');
  if (overflowRes.result === 'OK') {
    if (!(await L.waitFor(cdp, `!!document.querySelector('.outline-panel')`, 6000))) {
      faceOut.panelEntry = { error: 'OUTLINE-PANEL-NOT-OPEN' };
    } else {
      await L.sleep(350);
      const panel = await sampleAnim(cdp, '.outline-panel');
      const overflowSample = await sampleAnim(cdp, '.overflow-menu');
      const shot = join(SHOTS, `timing-panel-entry-${theme}.png`);
      await L.screenshot(cdp, shot);
      faceOut.panelEntry = {
        panel, overflowMenuSample: overflowSample, screenshot: shot,
        animEventsDuringOpen: animEvents.slice(evMark2).map((e) => ({ name: e.name, duration: e.duration })),
        theory: 'kb-rise-sm-in 0.25s ease-out both（:2446——4px 位移次级档）；overflow-menu :5491 同族',
      };
    }
  } else {
    faceOut.panelEntry = { error: `OVERFLOW-PATH: ${JSON.stringify(overflowRes)}` };
    R.blocked.push(`面板入场路径失败（${theme}）：${JSON.stringify(overflowRes)}`);
  }

  // 面 C chip 淡入（search-chip :3112 kb-fade-in fast——过滤→图文 checkbox 路径）
  const evMark3 = animEvents.length;
  const filterBtn = await cdp.evalJS(`(() => { const b = document.querySelector('.search-filter-btn'); if (!b) return 'MISSING'; b.click(); return 'OK'; })()`);
  if (filterBtn === 'OK' && (await L.waitFor(cdp, `!!document.querySelector('.filter-panel')`, 6000))) {
    const cb = await cdp.evalJS(`(() => { const labels = [...document.querySelectorAll('.filter-panel label')]; const lb = labels.find(x => (x.textContent || '').trim() === '图文'); if (!lb) return 'MISSING'; const input = lb.querySelector('input[type=checkbox]') || lb; input.click(); return 'OK'; })()`);
    if (cb === 'OK' && (await L.waitFor(cdp, `!!document.querySelector('.search-chip')`, 6000))) {
      await L.sleep(250);
      const chip = await sampleAnim(cdp, '.search-chip');
      const filterPanelSample = await sampleAnim(cdp, '.filter-panel');
      const shot = join(SHOTS, `timing-chip-fadein-${theme}.png`);
      await L.screenshot(cdp, shot);
      faceOut.chipFadeIn = {
        chip, filterPanelSample, screenshot: shot,
        animEventsDuringOpen: animEvents.slice(evMark3).map((e) => ({ name: e.name, duration: e.duration })),
        theory: 'search-chip kb-fade-in 0.15s ease-out both（:3112）；filter-panel kb-rise-sm-in fast 档（:3157）',
      };
      // 清理：清除全部 + 关闭过滤面板
      await cdp.evalJS(`(() => { const b = document.querySelector('.search-chip-clear'); if (b) b.click(); return 'OK'; })()`);
      await L.sleep(200);
      await cdp.evalJS(`(() => { const b = document.querySelector('.search-filter-btn'); if (b) b.click(); return 'OK'; })()`);
      await L.waitFor(cdp, `!document.querySelector('.filter-panel')`, 4000);
    } else {
      faceOut.chipFadeIn = { error: `CHIP-PATH: filterBtn=${filterBtn} checkbox=${cb}` };
      R.blocked.push(`chip 面路径失败（${theme}）`);
      await cdp.evalJS(`(() => { const b = document.querySelector('.search-filter-btn'); if (b) b.click(); return 'OK'; })()`).catch(() => {});
    }
  } else {
    faceOut.chipFadeIn = { error: `FILTER-PANEL-NOT-OPEN: ${filterBtn}` };
    R.blocked.push(`过滤面板打开失败（${theme}）`);
  }

  // 面 D hover 过渡（.list-item :445-450 过渡族——background-color  mid/settled 差量采样）
  const rowRect = await rectCenter(cdp, '.list-item');
  if (rowRect) {
    const neutral = { x: Math.round((await cdp.evalJS('window.innerWidth')) / 2), y: 400 }; // 中性位 = 阅读区（非过渡族选择器面）
    await mouseMoved(cdp, neutral.x, neutral.y);
    await L.sleep(300);
    const bgBefore = await cdp.evalJS(`(() => { const el = document.querySelector('.list-item'); return el ? getComputedStyle(el).backgroundColor : null; })()`);
    const trans = await cdp.evalJS(`(() => { const el = document.querySelector('.list-item'); if (!el) return null; const cs = getComputedStyle(el); return { transitionProperty: cs.transitionProperty, transitionDuration: cs.transitionDuration, transitionTimingFunction: cs.transitionTimingFunction }; })()`);
    await mouseMoved(cdp, Math.round(rowRect.x), Math.round(rowRect.y));
    await L.sleep(60); // mid-transition 窗（0.15s 内）
    const bgMid = await cdp.evalJS(`(() => { const el = document.querySelector('.list-item'); return el ? getComputedStyle(el).backgroundColor : null; })()`);
    await L.sleep(400);
    const bgAfter = await cdp.evalJS(`(() => { const el = document.querySelector('.list-item'); return el ? getComputedStyle(el).backgroundColor : null; })()`);
    const shot = join(SHOTS, `timing-hover-${theme}.png`);
    await L.screenshot(cdp, shot);
    faceOut.hoverTransition = {
      transition: trans, bgBefore, bgMid, bgAfter, screenshot: shot,
      midDiffersFromSettled: bgMid !== bgAfter,
      theory: '过渡族六选择器 :445-450——五属性 0.15s；四属性 ease-standard + transform 项 ease-out（:451-452）',
    };
    await mouseMoved(cdp, neutral.x, neutral.y);
  } else {
    faceOut.hoverTransition = { error: 'LIST-ITEM-MISSING' };
    R.blocked.push(`list-item 缺失（${theme}/hover 面）`);
  }

  // 面 E 按压 scale 0.98（.btn:active :475-477——header 设置钮 mousePressed 持压采样）
  const btnRect = await cdp.evalJS(`(() => { const b = [...document.querySelectorAll('header button.btn')].find(x => x.textContent.trim() === '设置'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height }; })()`);
  if (btnRect) {
    await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: Math.round(btnRect.x), y: Math.round(btnRect.y), button: 'left', clickCount: 1 });
    await L.sleep(300); // 过渡窗 0.15s 后终态
    const pressed = await cdp.evalJS(`(() => { const b = [...document.querySelectorAll('header button.btn')].find(x => x.textContent.trim() === '设置'); if (!b) return null; const cs = getComputedStyle(b); return { transform: cs.transform, matchesActive: b.matches(':active') }; })()`);
    const shot = join(SHOTS, `timing-press-${theme}.png`);
    await L.screenshot(cdp, shot);
    await mouseMoved(cdp, Math.round(btnRect.x), Math.round(btnRect.y + 300)); // 移开 neutral（防 click 落达）
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: Math.round(btnRect.x), y: Math.round(btnRect.y + 300), button: 'left', clickCount: 1 });
    await L.sleep(200);
    const noDialog = await cdp.evalJS(`!document.querySelector('.modal-mask')`);
    faceOut.pressScale = {
      pressedSample: pressed, screenshot: shot, releaseOutsideNoClick: noDialog,
      expectTransform: 'matrix(0.98, 0, 0, 0.98, 0, 0)——scale(var(--motion-scale-press) 0.98)（:238/:476）',
    };
  } else {
    faceOut.pressScale = { error: 'HEADER-BTN-MISSING' };
    R.blocked.push(`header btn 缺失（${theme}/按压面）`);
  }

  R.timing.faces.push(faceOut);
  save();
  return faceOut;
}

// ---- 专项③ jumpTo 滚动差量（auto vs smooth 实证——OutlinePanel :66-67 条款实证面）----
async function jumpMeasure(cdp, label) {
  const scrollTop = () => cdp.evalJS(`(() => { const v = document.querySelector('.viewer'); return v ? v.scrollTop : null; })()`);
  await cdp.evalJS(`(() => { const v = document.querySelector('.viewer'); if (v) v.scrollTop = 0; })()`);
  await L.sleep(250);
  const t0 = await scrollTop();
  const clicked = await cdp.evalJS(`(() => { const items = [...document.querySelectorAll('.outline-item')]; const it = items[items.length - 1]; if (!it) return 'MISSING'; it.click(); return 'OK'; })()`);
  if (clicked !== 'OK') return { label, error: 'OUTLINE-ITEM-MISSING' };
  await L.sleep(40);
  const t40 = await scrollTop();
  await L.sleep(560);
  const t600 = await scrollTop();
  return { label, t0, t40, t600, settled: t600 > 0, instantLike: t40 === t600 && t600 > 0 };
}

async function main() {
  mkdirSync(SHOTS, { recursive: true });
  // ---- Phase 0 预检 ----
  R.userInstancesPre = userPids();
  R.configSha.pre = configSha();
  R.meta.electronPre = countElectron();
  R.meta.t0 = Date.now();
  R.userInstancesPreMatch = USER_PIDS_EXPECT.every((p) => R.userInstancesPre.includes(p));
  save();
  console.log('[P0] 用户 PID:', R.userInstancesPre.join(','), '| 期望集吻合:', R.userInstancesPreMatch, '| electron 预检:', R.meta.electronPre, '| config SHA pre:', R.configSha.pre);
  if (R.meta.electronPre > 0) { R.blocked.push('启动前预检发现 electron 残留进程——禁启动（残留态假绿坑防）'); save(); throw new Error('electron residue pre-check failed'); }

  // ---- Phase 1 启动 rig ----
  const { child, pid } = L.launchApp({ userData: join(RIG_DIR3, 'userdata'), port: PORT });
  R.meta.rigPid = pid;
  save();
  console.log('[P1] rig 启动 pid =', pid);
  const ver = await L.waitCdp(PORT, 45000);
  console.log('[P1] CDP 就绪:', ver && ver.Browser);

  // ---- Phase 2 归属三证 + 焦点模拟 ----
  const cdp = await L.cdpConnect(PORT);
  R.attribution.cdpMarker = await cdp.evalJS(`window.__RIG_ET23__ = 'et23-iter3-${pid}'; window.__RIG_ET23__`);
  await focusEmulation(cdp); // occluded 窗口定时器节流对策（setFocusEmulationEnabled+bringToFront）
  await L.sleep(2500);
  try { R.attribution.windowTitle = ps(`(Get-Process -Id ${pid} -ErrorAction SilentlyContinue).MainWindowTitle`); } catch { R.attribution.windowTitle = null; }
  R.attribution.statusPath = await cdp.evalJS(`(() => { const el = document.querySelector('.status-path'); return el ? (el.textContent || '').trim() : null; })()`);
  R.attribution.vaultExpected = join(RIG_DIR3, 'vault');
  R.attribution.windowTitleOk = (R.attribution.windowTitle || '').includes('本地知识库');
  R.attribution.statusPathOk = !!(R.attribution.statusPath || '').replace(/\\/g, '/').includes('kb-rig-et23-iter3/vault');
  save();
  console.log('[P2] 三证:', JSON.stringify({ marker: R.attribution.cdpMarker, title: R.attribution.windowTitle, titleOk: R.attribution.windowTitleOk, statusPath: R.attribution.statusPath, statusPathOk: R.attribution.statusPathOk }));
  if (!R.attribution.windowTitleOk || !R.attribution.statusPathOk) {
    R.blocked.push('归属三证未全过——禁继续注入（防误操作用户真实库）');
    save();
    throw new Error('attribution failed');
  }

  // Animation 域事件收集器（运行时动效生命周期证据）
  const animEvents = attachAnimCollector(cdp);
  R.meta.animDomainEnabled = await enableAnimDomain(cdp);

  // ---- Phase 3 打开长样本 ----
  if (!(await openNote(cdp, LONG_SAMPLE))) { R.blocked.push('长样本笔记打开失败'); save(); throw new Error('open note failed'); }
  await L.waitFor(cdp, `!!document.querySelector('.markdown-body h1')`, 10000);
  console.log('[P3] 长样本笔记已打开');

  // ---- Phase 4 专项① 时序对照（1280 档主走查 × 明暗双底 → 960 档边界 → system 态）----
  // 默认窗尺寸登记 + 1280 档覆写（Cognee 在册：1280 档 = outer 1280×840 / inner 1264×801）
  R.timing.widthPasses.push({ pass: 'default', innerWidth: await cdp.evalJS('window.innerWidth'), innerHeight: await cdp.evalJS('window.innerHeight') });
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1264, height: 801, deviceScaleFactor: 1, mobile: false });
  R.timing.widthPasses.push({ pass: '1280-tier', override: '1264x801', innerWidth: await cdp.evalJS('window.innerWidth'), innerHeight: await cdp.evalJS('window.innerHeight') });

  for (const theme of ['light', 'dark']) {
    if (!(await openSettings(cdp))) { R.blocked.push(`设置弹层打开失败（${theme} 主题切换）`); save(); continue; }
    const themeIdx = theme === 'light' ? 0 : 1;
    const tOk = await setRadio(cdp, 'theme-mode', themeIdx, 'data-theme', theme);
    if (!tOk) R.blocked.push(`主题切换失败（${theme}）`);
    await closeSettings(cdp);
    await L.sleep(700); // 主题切换应用延迟坑防（iter-1 批4 坑④）
    const dataTheme = await cdp.evalJS(`document.documentElement.getAttribute('data-theme')`);
    console.log(`[P4] ${theme}: dataTheme=${dataTheme} radioOk=${tOk}`);
    await walkTimingFaces(cdp, theme, animEvents);
  }

  // 960 档边界走查（light 底——modal 入场 + chip 淡入两代表面）
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 960, height: 700, deviceScaleFactor: 1, mobile: false });
  R.timing.widthPasses.push({ pass: '960-tier', override: '960x700', innerWidth: await cdp.evalJS('window.innerWidth'), innerHeight: await cdp.evalJS('window.innerHeight') });
  if (await openSettings(cdp)) {
    await setRadio(cdp, 'theme-mode', 0, 'data-theme', 'light');
    await closeSettings(cdp);
    await L.sleep(500);
    if (await openSettings(cdp)) {
      await L.sleep(400);
      const mask = await sampleAnim(cdp, '.modal-mask');
      const panel = await sampleAnim(cdp, '.modal-mask .modal');
      const shot = join(SHOTS, 'timing-modal-entry-960-light.png');
      await L.screenshot(cdp, shot);
      R.timing.modalAt960 = { mask, panel, screenshot: shot, innerWidth: await cdp.evalJS('window.innerWidth') };
      await closeSettings(cdp);
    }
  }
  await cdp.send('Emulation.clearDeviceMetricsOverride');
  R.timing.widthPasses.push({ pass: 'cleared', innerWidth: await cdp.evalJS('window.innerWidth'), innerHeight: await cdp.evalJS('window.innerHeight') });

  // system 态（theme-mode radio index 2——系统选项在位实证 + data-theme 解析登记）
  if (await openSettings(cdp)) {
    const sysLabel = await cdp.evalJS(`(() => { const rs = document.querySelectorAll('input[name=theme-mode]'); const labels = [...rs].map((r, i) => { const lb = r.closest('label'); return lb ? (lb.textContent || '').trim() : null; }); return labels; })()`);
    const sOk = await cdp.evalJS(`(() => { const rs = document.querySelectorAll('input[name=theme-mode]'); const el = rs[2]; if (!el) return 'MISSING'; el.click(); return 'CLICKED'; })()`);
    await L.sleep(600);
    const dataThemeSys = await cdp.evalJS(`document.documentElement.getAttribute('data-theme')`);
    R.timing.systemState = { radioLabels: sysLabel, clickResult: sOk, dataThemeAfterSystem: dataThemeSys };
    await closeSettings(cdp);
    console.log('[P4] system 态:', JSON.stringify(R.timing.systemState));
  }
  save();

  // ---- Phase 5 专项② 台账 GUI 对账（可达对话框族 computed 采样）----
  // ShortcutHelpDialog（StatusBar title 入口——mask 多类组合形态 GUI 实证）
  const shClick = await cdp.evalJS(`(() => { const s = [...document.querySelectorAll('.status-item, span, div')].find(x => (x.getAttribute('title') || '') === '查看键盘快捷键（? 键）'); if (!s) return 'MISSING'; s.click(); return 'OK'; })()`);
  if (shClick === 'OK' && (await L.waitFor(cdp, `!!document.querySelector('.modal-mask.shortcut-help')`, 6000))) {
    await L.sleep(300);
    R.ledgerGui.shortcutHelp = {
      mask: await sampleAnim(cdp, '.modal-mask.shortcut-help'),
      panel: await sampleAnim(cdp, '.modal-mask .modal'),
      maskClassHasMulti: await cdp.evalJS(`document.querySelector('.modal-mask.shortcut-help') !== null`),
    };
    await L.pressEsc(cdp);
    await L.waitFor(cdp, `!document.querySelector('.modal-mask')`, 5000);
  } else { R.ledgerGui.shortcutHelp = { error: `SHORTCUT-HELP-PATH: ${shClick}` }; R.blocked.push('快捷键帮助对话框路径失败'); }

  // CommandPalette（Ctrl+K——mask 统一 + 面板面零动画现状登记 GUI 实证）
  await L.pressCtrlK(cdp);
  if (await L.waitFor(cdp, `!!document.querySelector('.command-palette')`, 6000)) {
    await L.sleep(300);
    R.ledgerGui.commandPalette = {
      mask: await sampleAnim(cdp, '.modal-mask'),
      panel: await sampleAnim(cdp, '.command-palette'),
    };
    await L.pressEsc(cdp);
    await L.waitFor(cdp, `!document.querySelector('.command-palette')`, 5000);
  } else { R.ledgerGui.commandPalette = { error: 'PALETTE-NOT-OPEN' }; R.blocked.push('命令面板未打开'); }

  // QuickSwitcher（Ctrl+O——同族面板面现状登记）
  const base = { key: 'o', code: 'KeyO', windowsVirtualKeyCode: 79, nativeVirtualKeyCode: 79, modifiers: 2 };
  await cdp.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...base });
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
  if (await L.waitFor(cdp, `!!document.querySelector('.command-palette.quick-switcher')`, 6000)) {
    await L.sleep(300);
    R.ledgerGui.quickSwitcher = {
      mask: await sampleAnim(cdp, '.modal-mask'),
      panel: await sampleAnim(cdp, '.command-palette.quick-switcher'),
    };
    await L.pressEsc(cdp);
    await L.waitFor(cdp, `!document.querySelector('.command-palette')`, 5000);
  } else { R.ledgerGui.quickSwitcher = { error: 'SWITCHER-NOT-OPEN' }; }
  save();
  console.log('[P5] 台账 GUI 对账:', JSON.stringify(Object.keys(R.ledgerGui)));

  // ---- Phase 6 专项③ reduced-motion 补走查 ----
  // 大纲面板此时应仍开（面 B 保持）——先确认；未开则重开
  if (!(await cdp.evalJS(`!!document.querySelector('.outline-panel')`))) {
    const re = await openPanelViaOverflow(cdp, '大纲');
    if (re.result !== 'OK') R.blocked.push(`大纲面板重开失败（reduced-motion 面前置）：${JSON.stringify(re)}`);
    await L.waitFor(cdp, `!!document.querySelector('.outline-panel')`, 6000);
  }
  // reduce 匹配态
  await setEmulatedMotion(cdp, 'reduce');
  R.reducedMotion.emulatedMedia = 'reduce';
  R.reducedMotion.matchMediaMatches = await cdp.evalJS(`window.matchMedia('(prefers-reduced-motion: reduce)').matches`);
  // CSS 面零动效声明核验（computed 采样——设置对话框承载面）
  if (await openSettings(cdp)) {
    await L.sleep(400);
    R.reducedMotion.cssFace = {
      mask: await sampleAnim(cdp, '.modal-mask'),
      panel: await sampleAnim(cdp, '.modal-mask .modal'),
      btn: await sampleAnim(cdp, 'header button.btn'),
      listItem: await sampleAnim(cdp, '.list-item'),
    };
    const shot = join(SHOTS, 'reduced-motion-modal.png');
    await L.screenshot(cdp, shot);
    R.reducedMotion.cssFaceScreenshot = shot;
    await closeSettings(cdp);
  } else { R.reducedMotion.cssFace = { error: 'OPEN-SETTINGS-FAILED' }; R.blocked.push('reduced-motion CSS 面设置弹层打开失败'); }
  // JS 面 jumpTo 差量（reduce 态 auto 路径）
  R.reducedMotion.jumpReduce = await jumpMeasure(cdp, 'reduce');
  // no-preference 对照（smooth 路径差量）
  await setEmulatedMotion(cdp, 'no-preference');
  R.reducedMotion.matchMediaAfterNoPref = await cdp.evalJS(`window.matchMedia('(prefers-reduced-motion: reduce)').matches`);
  R.reducedMotion.jumpNoPref = await jumpMeasure(cdp, 'no-preference');
  // 清除仿真
  await setEmulatedMotion(cdp, 'no-preference');
  R.reducedMotion.emulationCleared = true;
  R.reducedMotion.honestBoundary = 'CDP Emulation.setEmulatedMedia 仿真态承载——非系统级「显示动画」真实开关切换；matchMedia 匹配态实证在仿真态下成立，系统态切换面属 OS 级操作未在本轮执行（登记边界）';
  save();
  console.log('[P6] reduced-motion:', JSON.stringify({ mm: R.reducedMotion.matchMediaMatches, jumpReduce: R.reducedMotion.jumpReduce, jumpNoPref: R.reducedMotion.jumpNoPref }));

  // 大纲面板收尾关闭（常驻开关钮——title 含「大纲」的 viewer-actions 钮）
  const outlineClosed = await cdp.evalJS(`(() => { const btns = [...document.querySelectorAll('.viewer-actions button')]; const b = btns.find(x => (x.getAttribute('title') || '').includes('大纲')); if (!b) return 'NO-TOGGLE-BTN'; b.click(); return 'OK'; })()`);
  R.reducedMotion.outlinePanelClosed = outlineClosed;

  // ---- Phase 7 OBS-1 搭车复测（spec §9.3③——iter-2 reached 口径承用）----
  R.obs1 = await obs1Walk(cdp);
  save();
  console.log('[P7] OBS-1:', JSON.stringify(R.obs1));

  // ---- Phase 7b UnsavedChangesDialog mask 无 close 行为面（脏草稿切换拦截实证）----
  R.unsavedDialogFace = await unsavedWalk(cdp);
  save();
  console.log('[P7b] UnsavedChanges:', JSON.stringify(R.unsavedDialogFace));

  // ---- Phase 8 收尾 ----
  try { cdp.close(); } catch { /* noop */ }
  L.killTree(pid);
  await L.sleep(1800);
  R.residue = {
    electronRemaining: countElectron(),
    userPidsPost: userPids(),
    userPreSetIntact: USER_PIDS_EXPECT.every((p) => userPids().includes(p)),
    finalRemaining: countElectron(),
  };
  R.configSha.post = configSha();
  R.configSha.match = R.configSha.pre === R.configSha.post;
  R.dualRoot = dualRootScan(WINDOW_START_MS);
  save();
  console.log('[P8] 收尾:', JSON.stringify({ residue: R.residue, configMatch: R.configSha.match, dualRootPass: R.dualRoot.zeroTouchPass }));
}

/** OBS-1 搭车复测（iter-2 §obs1Walk verbatim 口径承用——回归性质） */
async function obs1Walk(cdp) {
  const out = { steps: {} };
  if (!(await openNote(cdp, PIN_NOTE))) { out.steps.openPinNote = 'MISSING'; return out; }
  out.steps.openPinNote = 'OK';
  const pinClicked = await cdp.evalJS(`(() => { const b = [...document.querySelectorAll('button.btn')].find(x => (x.getAttribute('title') || '') === '将当前笔记置顶'); if (!b) return 'MISSING'; b.click(); return 'OK'; })()`);
  out.steps.pinClicked = pinClicked;
  out.steps.pinActivated = !!(await L.waitFor(cdp, `!!document.querySelector('.btn-pin-active')`, 6000));
  await L.pressCtrlK(cdp);
  out.steps.paletteOpened = !!(await L.waitFor(cdp, `!!document.querySelector('.command-palette')`, 6000));
  if (!out.steps.paletteOpened) { await L.pressEsc(cdp).catch(() => {}); return out; }
  await L.typeText(cdp, '取消置顶');
  out.steps.actionFound = !!(await L.waitFor(cdp, `[...document.querySelectorAll('.palette-row-title')].some(x => (x.textContent || '').includes('取消置顶'))`, 6000));
  await L.dispatchEnter(cdp);
  await L.sleep(900);
  out.steps.stateAfterUnpin = await cdp.evalJS(`(() => { const active = !!document.querySelector('.btn-pin-active'); const b = [...document.querySelectorAll('button.btn')].find(x => ['将当前笔记置顶', '取消置顶'].includes(x.getAttribute('title') || '')); return { pinnedBtn: active, btnTitle: b ? b.getAttribute('title') : null }; })()`);
  out.steps.paletteClosed = !(await L.waitFor(cdp, `!!document.querySelector('.command-palette')`, 3000));
  await L.pressEsc(cdp).catch(() => {});
  out.steps.returnLongSample = await openNote(cdp, LONG_SAMPLE);
  out.reached = out.steps.pinActivated === true && out.steps.actionFound === true && out.steps.stateAfterUnpin?.pinnedBtn === false;
  return out;
}

/** UnsavedChangesDialog 行为面（编辑→脏草稿→切换选拦截→mask 点击不关闭实证→取消收尾） */
async function unsavedWalk(cdp) {
  const out = { steps: {} };
  if (!(await openNote(cdp, '常规笔记甲'))) { out.steps.openNoteA = 'MISSING'; return out; }
  out.steps.openNoteA = 'OK';
  const editClicked = await cdp.evalJS(`(() => { const b = [...document.querySelectorAll('.viewer-actions button.btn')].find(x => x.textContent.trim() === '编辑'); if (!b) return 'MISSING'; b.click(); return 'OK'; })()`);
  out.steps.editClicked = editClicked;
  if (editClicked !== 'OK' || !(await L.waitFor(cdp, `!!document.querySelector('.editor-textarea')`, 6000))) { out.steps.editor = 'NOT-OPEN'; return out; }
  out.steps.editor = 'OK';
  await cdp.evalJS(`(() => { const t = document.querySelector('.editor-textarea'); if (t) t.focus(); })()`);
  await L.typeText(cdp, 'rig走查草稿');
  await L.sleep(400); // React onChange → draft 脏判定面
  const clicked = await cdp.evalJS(`(() => { const rows = [...document.querySelectorAll('.list-item')]; const row = rows.find(x => (x.querySelector('.list-item-title')?.textContent || '').includes('常规笔记丙')); if (!row) return 'MISSING'; row.click(); return 'OK'; })()`);
  out.steps.clickNoteC = clicked;
  if (!(await L.waitFor(cdp, `!!document.querySelector('.modal-mask')`, 6000))) { out.steps.dialogOpened = false; return out; }
  out.steps.dialogOpened = true;
  out.steps.maskSample = await sampleAnim(cdp, '.modal-mask');
  out.steps.maskHasOnClickAttr = await cdp.evalJS(`(() => { const m = document.querySelector('.modal-mask'); return m ? m.hasAttribute('onclick') : null; })()`);
  // 行为面实证：mask 角落点击（z-100 覆盖层左上角——面板区外）不关闭
  await L.clickAt(cdp, 12, 12);
  await L.sleep(400);
  out.steps.stillOpenAfterMaskClick = !!(await cdp.evalJS(`!!document.querySelector('.modal-mask')`));
  const shot = join(SHOTS, 'unsaved-dialog-mask-noclose.png');
  await L.screenshot(cdp, shot);
  out.steps.screenshot = shot;
  const cancelClicked = await cdp.evalJS(`(() => { const b = [...document.querySelectorAll('.modal-mask .modal-actions button')].find(x => x.textContent.trim() === '取消'); if (!b) return 'MISSING'; b.click(); return 'OK'; })()`);
  out.steps.cancelClicked = cancelClicked;
  out.steps.dialogClosedAfterCancel = !(await L.waitFor(cdp, `!!document.querySelector('.modal-mask')`, 5000));
  return out;
}

/** 双根扫描（mtime-in-window；.kbmeta 路径式豁免——find -L 口径的 node 等价实现） */
function dualRootScan(sinceTs) {
  const out = { sinceTs: new Date(sinceTs).toISOString(), roots: {} };
  for (const root of REAL_ROOTS) {
    const st = { total: 0, hits: [], kbmetaFiles: 0, kbmetaHits: 0 };
    if (!existsSync(root)) { st.error = 'ROOT-MISSING'; out.roots[root] = st; continue; }
    (function walk(dir, inKbmeta) {
      let entries;
      try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return; }
      for (const e of entries) {
        const p = join(dir, e.name);
        if (e.isDirectory()) {
          if (e.name === '.kbmeta' && !inKbmeta) { walk(p, true); continue; }
          walk(p, inKbmeta);
        } else {
          let m;
          try { m = statSync(p).mtimeMs; } catch { continue; }
          if (inKbmeta) { st.kbmetaFiles++; if (m > sinceTs) st.kbmetaHits++; }
          else { st.total++; if (m > sinceTs) st.hits.push(p); }
        }
      }
    })(root, false);
    out.roots[root] = st;
  }
  out.zeroTouchPass = Object.values(out.roots).every((r) => r.error || r.hits.length === 0);
  return out;
}

main().catch((e) => {
  console.error('[FATAL]', e);
  R.blocked.push(String(e).slice(0, 300));
  save();
  process.exitCode = 1;
});