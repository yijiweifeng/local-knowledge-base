/**
 * expert-team-23 iter-1 QA rig 走查定向补测脚本 v5（单进程全程持有；v4 根因修复 + 主题受控重拍）。
 * v5 修复清单（v4 实证根因）：
 * - G1 面板开启溢出菜单路径（RC5）：面板关闭时常驻钮不入标题栏（ViewerEditor:1221 gate
 *   headings.length>0 && outlineOpen），藏于「展开更多操作」溢出菜单（buildOverflowGroups:775
 *   panelItems title 显示大纲面板/显示版本历史面板；OverflowMenu:81 button.overflow-menu-item）
 *   → openPanel 增路径B：直接钮缺 → 点 展开更多操作 → 点 .overflow-menu button[title] → waitFor 面板；
 * - G2 advisory 守卫（RC6）：v4 成功路径 R.advisory.iter11 赋值前无 R.advisory={} 守卫
 *   （仅 catch 路径有）→ readJson 既有对象无 advisory 键 → TypeError 击杀 P4 后半
 *   → v5 启动即全子对象守卫（advisory/obs1/face1-5/closing/shots）；
 * - G3 主题受控（v4 暗底根因）：系统偏好暗色（osPrefersDark:true）→ 应用启动即暗底，
 *   v4 P1-P4 未显式切浅色致全部「light」截图实为暗底 → v5 setTheme() 显式控制
 *   （P1 浅色 / P6 深色 / P8 浅色回切），每阶段 dataTheme 实证登记；
 * - G4 视频任务序列重排：暗底 videotask 截图在任务 running 窗内捕获（advisory/cancelStopProp
 *   取消任务置于全部截图之后）——免暗底档重启解析失败面（v4 P5 实证）；
 * - G5 焦点环受控测量：tabReach 键盘落达（:focus-visible 激活）后测 computed outline +
 *   el.matches(':focus-visible') 实证 + 截图同窗（v4 .focus() 程序焦点 :focus-visible 不确定面）；
 * - G6 face5 补测：collapseStopProp / outlinePaddingHotzone / cancelStopProp（v4 P2/P4 中断丢失）。
 * 段序（定向补测——P3 tabbar/chips/bulk/obs1 沿用 v4 绿值零重跑防 vault 漂移）：
 *   P1 启动+浅色主题+归属 / P2 statuslink 环 / P3 大纲面 / P4 历史面 / P5 视频任务+浅色视频环 /
 *   P6 暗底四照 / P7 advisory+cancelStopProp / P8 960 档 / P9 收尾（树杀+残留+配置+双根+npm test）。
 * 纪律：用户驻留实例豁免登记绝禁触；PID-scoped 树杀仅限 rig 自身树；结果增量落 verdict-data.json。
 */
import { spawn, execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, readdirSync, statSync, lstatSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import * as L from './rig-cdp-lib.mjs';

const SHOTS = 'E:/workspace/商城/knowledge-base/deliverables/expert-team-23/rig/iter-1/shots';
const OUT = 'E:/workspace/商城/knowledge-base/deliverables/expert-team-23/rig/iter-1/verdict-data.json';
const R = L.readJson(OUT) || {};
// ---- G2：全子对象守卫（readJson 既有对象可能缺键——v4 RC6 根因防御）----
R.meta = R.meta || {};
R.launch = R.launch || {};
R.face1 = R.face1 || { w1280: {}, w960: {} };
R.face1.w1280 = R.face1.w1280 || {};
R.face1.w960 = R.face1.w960 || {};
R.face2 = R.face2 || {};
R.face2.shots = R.face2.shots || [];
R.face3 = R.face3 || {};
R.face4 = R.face4 || {};
R.face5 = R.face5 || {};
R.advisory = R.advisory || {};
R.obs1 = R.obs1 || {};
R.closing = R.closing || {};
R.meta.fullWalkV5StartedAt = new Date().toISOString();
R.meta.userPidsPre = L.USER_PIDs_PRE;
R.meta.scriptVersion = 'v5';
const save = () => writeFileSync(OUT, JSON.stringify(R, null, 2), 'utf8');
const shot = async (name) => { await L.screenshot(cdp, `${SHOTS}/${name}`); if (!R.face2.shots.includes(name)) R.face2.shots.push(name); save(); };
const phase = async (name, fn) => {
  try { await fn(); R.meta[`v5_${name}_status`] = 'ok'; } catch (e) { R.meta[`v5_${name}_status`] = 'error'; R.meta[`v5_${name}_error`] = String(e.message).slice(0, 400); }
  save(); console.log(`[v5 ${name}] ${R.meta[`v5_${name}_status`]}`);
};
const safeFace = async (name, fn) => {
  try { await fn(); return true; } catch (e) { R.face2[`v5_face_${name}_error`] = String(e.message).slice(0, 240); save(); console.log(`[v5 face ${name}] error: ${String(e.message).slice(0, 120)}`); return false; }
};

const HELPERS = `(() => {
  if (window.__rig) return 'already';
  window.__rig = {
    byText(text, exact) {
      const els = Array.from(document.querySelectorAll('button, a, [role="button"], label, li, span, div'));
      const cand = els.filter((el) => { const t = (el.textContent || '').trim(); return exact ? t === text : t.includes(text); });
      const tagRank = (el) => { const tag = el.tagName; return (tag === 'BUTTON' || tag === 'A') ? 0 : (tag === 'LABEL' || el.getAttribute('role') === 'button') ? 1 : 2; };
      cand.sort((a, b) => tagRank(a) - tagRank(b) || (a.textContent || '').length - (b.textContent || '').length);
      return cand[0] || null;
    },
    clickText(text, exact) { const el = window.__rig.byText(text, exact); if (!el) return 'MISSING'; el.click(); return 'OK'; },
    rowByTitle(title) {
      const rows = Array.from(document.querySelectorAll('.list-item'));
      const row = rows.find((r) => { const t = r.querySelector('.list-item-title'); return t && (t.textContent || '').includes(title); });
      if (!row) return 'MISSING'; row.click(); return 'OK';
    },
    active() { const a = document.activeElement; return a === document.body ? 'BODY' : (a.tagName + '.' + String(a.className).split(' ')[0]); },
    matches(sel) { const a = document.activeElement; return !!a && a !== document.body && a.matches(sel); },
    rectOf(sel) { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right) }; },
    comp(sel, prop) { const el = document.querySelector(sel); return el ? getComputedStyle(el)[prop] : null; },
    viewerScroll() { const v = document.querySelector('.viewer'); return v ? Math.round(v.scrollTop) : -1; },
    topHeadingText() {
      const v = document.querySelector('.viewer'); if (!v) return null;
      const els = Array.from(v.querySelectorAll('.viewer-body [data-kb-key]'));
      let best = null, bestD = 1e9;
      for (const el of els) { const d = Math.abs(el.getBoundingClientRect().top - v.getBoundingClientRect().top); if (d < bestD) { bestD = d; best = el; } }
      return best ? (best.textContent || '').trim().slice(0, 30) : null;
    },
    modalTitles() { return Array.from(document.querySelectorAll('.modal-mask .modal-title')).map((e) => (e.textContent || '').trim()); },
  };
  return 'injected';
})()`;

let cdp = null;
let appPid = null;
let mockChild = null;

const rigEval = (expr) => cdp.evalJS(`(() => { const el = ${expr}; if (!el) return 'MISSING'; el.click(); return 'OK'; })()`);
const ensureRows = async (tag) => {
  const ok = await L.waitFor(cdp, `document.querySelectorAll('.list-item').length > 0`, 10000);
  R.face2[`v5_rows_${tag}`] = await cdp.evalJS(`document.querySelectorAll('.list-item').length`);
  if (ok === null) R.face2[`v5_rows_${tag}_empty`] = true;
  return ok !== null;
};
const selectNote = async (title) => {
  await ensureRows(`sel-${title.slice(0, 4)}`);
  const r = await cdp.evalJS(`window.__rig.rowByTitle(${JSON.stringify(title)})`);
  if (r !== 'OK') throw new Error(`rowByTitle(${title}) = ${r}`);
  const sel = await L.waitFor(cdp, `(() => { const t = document.querySelector('.viewer-title'); return t ? (t.textContent || '').includes(${JSON.stringify(title)}) : false; })()`, 8000);
  R.face2[`v5_selected_${title.slice(0, 4)}`] = sel !== null;
  await L.sleep(500);
  return sel !== null;
};
/** G1：面板开启——路径A 常驻钮 / 路径B 溢出菜单（RC5 主路径）/ 路径C label 兜底；失败 dump 菜单项 title 族。
 *  titleJson 注入法：titleText 经 JSON.stringify 成含引号字符串字面量，以 'button[title=' + X + ']' 拼接注入浏览器代码——
 *  避 v4/v5 初版模板内嵌套选择器引号歧义（missing ) 语法坑）。 */
const openPanel = async (titleText, panelSel, labelFallback) => {
  const titleJson = JSON.stringify(titleText); // 如 "显示大纲面板"（含引号，直接作浏览器侧字符串字面量）
  const selExpr = `'button[title=' + ${titleJson} + ']'`;
  const overflowSelExpr = `'.overflow-menu button[title=' + ${titleJson} + ']'`;
  // 路径A：常驻钮（面板已开态）
  const direct = await cdp.evalJS(`!!document.querySelector(${selExpr})`);
  if (direct) {
    const ok = await L.waitFor(cdp, `!!document.querySelector(${JSON.stringify(panelSel)})`, 3500);
    if (ok !== null) return { opened: true, via: 'direct' };
  }
  // 路径B：溢出菜单（RC5 主路径——面板关闭时常驻钮藏于 展开更多操作）
  const ob = await cdp.evalJS(`!!document.querySelector('button[title="展开更多操作"]')`);
  if (ob) {
    await cdp.evalJS(`document.querySelector('button[title="展开更多操作"]').click()`);
    await L.sleep(500);
    const itemTitles = await cdp.evalJS(`Array.from(document.querySelectorAll('.overflow-menu button')).map((b) => b.getAttribute('title'))`);
    const hasItem = await cdp.evalJS(`!!document.querySelector(${overflowSelExpr})`);
    if (hasItem) {
      await cdp.evalJS(`document.querySelector(${overflowSelExpr}).click()`);
      const ok = await L.waitFor(cdp, `!!document.querySelector(${JSON.stringify(panelSel)})`, 4000);
      if (ok !== null) return { opened: true, via: 'overflow-menu' };
    }
    await L.pressEsc(cdp); await L.sleep(300);
    return { opened: false, diag: { overflowItemTitles: itemTitles, panelNotAppeared: true } };
  }
  // 路径C：label 兜底
  const fb = await rigEval(`window.__rig.byText(${JSON.stringify(labelFallback)}, true)`);
  if (fb === 'OK') {
    const ok2 = await L.waitFor(cdp, `!!document.querySelector(${JSON.stringify(panelSel)})`, 3000);
    if (ok2 !== null) return { opened: true, via: 'label-fallback' };
  }
  const diag = await cdp.evalJS(`(() => ({
    directBtn: !!document.querySelector(${selExpr}),
    overflowBtn: !!document.querySelector('button[title="展开更多操作"]'),
    actionTitles: Array.from(document.querySelectorAll('.viewer-actions button')).map((b) => b.getAttribute('title')).slice(0, 12),
    headingCount: document.querySelectorAll('.viewer-body [data-kb-key]').length,
    viewerTitle: (document.querySelector('.viewer-title')?.textContent || '').slice(0, 30)
  }))()`);
  return { opened: false, diag };
};
const closeDialog = async () => {
  const r = await rigEval(`window.__rig.byText('关闭', true)`);
  if (r !== 'OK') await L.pressEsc(cdp);
  await L.sleep(400);
};
const dialogOpen = (titleText = '保存资源') => cdp.evalJS(`Array.from(document.querySelectorAll('.modal-title')).some((e) => (e.textContent || '').trim() === ${JSON.stringify(titleText)})`);
const videoTaskAlive = () => cdp.evalJS(`!!document.querySelector('.status-video-task')`);
/** G3：主题显式控制——设置弹层 theme-mode 单选（0 浅色/1 深色/2 跟随系统）+ dataTheme 实证 */
const setTheme = async (mode) => {
  const idx = mode === 'light' ? 0 : mode === 'dark' ? 1 : 2;
  await rigEval(`window.__rig.byText('设置', true)`);
  await L.sleep(650);
  await cdp.evalJS(`document.querySelectorAll('input[name="theme-mode"]')[${idx}]?.click()`);
  await L.sleep(650);
  await L.pressEsc(cdp);
  await L.sleep(550);
  const t = await cdp.evalJS(`document.documentElement.getAttribute('data-theme') || document.body.getAttribute('data-theme') || 'attr-none'`);
  return t;
};
/** G5：焦点环受控——tabReach 键盘落达（:focus-visible 激活）→ computed outline + focus-visible 实证 + 同窗截图 */
const ringShot = async (sel, shotName, cap = 120) => {
  const reach = await L.tabReach(cdp, sel, cap);
  await L.sleep(350);
  const ring = await cdp.evalJS(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return null; const cs = getComputedStyle(el); return { outlineWidth: cs.outlineWidth, outlineOffset: cs.outlineOffset, focusVisible: el.matches(':focus-visible'), accent: getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() }; })()`);
  await shot(shotName);
  return { reach, ring };
};
const cleanState = async () => {
  await L.pressEsc(cdp); await L.sleep(250);
  await L.pressEsc(cdp); await L.sleep(250);
  const filterOpen = await cdp.evalJS(`!!document.querySelector('.search-filter-drop')`);
  if (filterOpen) { await rigEval(`window.__rig.byText('过滤', true)`); await L.sleep(300); }
  const chipClear = await cdp.evalJS(`!!document.querySelector('.search-chip-clear')`);
  if (chipClear) { await rigEval(`document.querySelector('.search-chip-clear')`); await L.sleep(300); }
  const bulkOn = await cdp.evalJS(`(() => { const b = window.__rig.byText('批量管理', true); return b ? b.className.includes('btn-primary') : false; })()`);
  if (bulkOn) { await rigEval(`window.__rig.byText('批量管理', true)`); await L.sleep(300); }
  await L.pressEsc(cdp); await L.sleep(250);
};

async function startVideoTask(viaPalette) {
  if (viaPalette) {
    await L.pressCtrlK(cdp);
    await L.sleep(1200);
    if (!(await cdp.evalJS(`!!document.querySelector('.palette-input')`))) {
      await cdp.evalJS(`(() => { const e = new KeyboardEvent('keydown', { key: 'k', code: 'KeyK', ctrlKey: true, bubbles: true, cancelable: true }); document.body.dispatchEvent(e); return 'dispatched'; })()`);
      await L.sleep(800);
    }
    await L.waitFor(cdp, `!!document.querySelector('.palette-input')`, 4000);
    await cdp.evalJS(`document.querySelector('.palette-input')?.focus()`);
    await L.typeText(cdp, '保存资源');
    await L.sleep(600);
    await rigEval(`window.__rig.byText('保存资源', false)`);
  } else {
    await rigEval(`window.__rig.byText('保存资源', true)`);
  }
  const dlgOk = await L.waitFor(cdp, `Array.from(document.querySelectorAll('.modal-title')).some((e) => (e.textContent || '').trim() === '保存资源')`, 6000);
  if (dlgOk === null) throw new Error('保存资源弹层未开启');
  await cdp.evalJS(`document.querySelectorAll('input[name="video-source"]')[1]?.click()`);
  await L.sleep(400);
  const focusInfo = await cdp.evalJS(`(() => { const m = document.querySelector('.modal-mask'); const ins = Array.from(m.querySelectorAll('input')).filter((x) => x.type !== 'radio' && x.type !== 'checkbox' && x.type !== 'file'); if (ins[0]) ins[0].focus(); return { count: ins.length }; })()`);
  if (!focusInfo.count) throw new Error('URL 输入框未定位');
  await L.typeText(cdp, `http://127.0.0.1:${L.MOCK_PORT}/page.html`);
  await L.sleep(300);
  R.face4.videoUrlInputValue = await cdp.evalJS(`(() => { const m = document.querySelector('.modal-mask'); if (!m) return null; const ins = Array.from(m.querySelectorAll('input')).filter((x) => x.type !== 'radio' && x.type !== 'checkbox' && x.type !== 'file'); return ins[0] ? ins[0].value : null; })()`);
  for (let attempt = 1; attempt <= 2; attempt++) {
    const clickR = await rigEval(`window.__rig.byText('解析', true)`);
    R.face4[`v5_parseClickAttempt${attempt}`] = clickR;
    const started = await L.waitFor(cdp, `(() => { const m = document.querySelector('.modal-mask'); if (!m) return false; const b = Array.from(m.querySelectorAll('button')).find((x) => (x.textContent || '').includes('解析')); return (b && (b.textContent || '').includes('解析中')) || !!m.querySelector('.form-hint-error') || (!!b && !b.disabled && !!document.querySelector('.status-video-task')); })()`, 6000);
    if (started !== null) break;
    await L.sleep(500);
  }
  const canSaveOk = await L.waitFor(cdp, `(() => { const b = document.querySelector('.modal-mask .btn-primary'); return b && !b.disabled; })()`, 75000);
  if (!canSaveOk) {
    R.face4.v5_videoParseDiag = await cdp.evalJS(`(() => { const m = document.querySelector('.modal-mask'); if (!m) return { dialogGone: true }; const ins = Array.from(m.querySelectorAll('input')).filter((x) => x.type !== 'radio' && x.type !== 'checkbox'); const btnP = Array.from(m.querySelectorAll('button')).find((b) => (b.textContent || '').includes('解析')); const err = m.querySelector('.form-hint-error'); return { urlValue: ins[0] ? ins[0].value : null, parseBtnText: btnP ? (btnP.textContent || '').trim() : null, parseBtnDisabled: btnP ? btnP.disabled : null, parseError: err ? (err.textContent || '').trim().slice(0, 220) : null, dialogText: (m.textContent || '').trim().slice(0, 300) }; })()`);
    save();
    R.face4.videoUnreachable = true;
    throw new Error('解析未完成/保存钮未使能——诊断落 face4.v5_videoParseDiag（videoUnreachable 登记）');
  }
  R.face4.videoUnreachable = false;
  await rigEval(`document.querySelector('.modal-mask .btn-primary')`);
  const running = await L.waitFor(cdp, `!!document.querySelector('.status-video-task')`, 15000);
  if (!running) throw new Error('视频任务 running 指示位未浮现');
  await L.sleep(500);
  if (await dialogOpen()) await closeDialog();
}

async function main() {
  // ===== P1 mock 就绪 + 启动 + 浅色主题 + 归属 =====
  await phase('P1-launch', async () => {
    const mp4Bytes = statSync(join(L.RIG_DIR, 'mock', 'drip.mp4')).size;
    let already = false;
    try { const r = await fetch(`http://127.0.0.1:${L.MOCK_PORT}/page.html`); already = r.ok; } catch { /* 未起 */ }
    if (already) { R.meta.mockV5 = { port: L.MOCK_PORT, ready: true, source: 'reused-existing', mp4Bytes }; }
    else {
      mockChild = spawn(process.execPath, [join(L.PROJECT_ROOT, 'deliverables/expert-team-23/rig/iter-1/scripts/rig-mock-server.mjs'), '--no-generate'], { cwd: L.PROJECT_ROOT, stdio: 'ignore' });
      let ok = false;
      for (let i = 0; i < 40 && !ok; i++) { try { const r = await fetch(`http://127.0.0.1:${L.MOCK_PORT}/page.html`); ok = r.ok; } catch { await L.sleep(500); } }
      if (!ok) throw new Error('mock server 未就绪');
      R.meta.mockV5 = { port: L.MOCK_PORT, ready: true, source: 'spawned-child', mp4Bytes };
    }
    const cfgPath = 'C:/Users/87110/AppData/Roaming/local-knowledge-base/config.json';
    const sha = (p) => createHash('sha256').update(readFileSync(p)).digest('hex');
    R.closing.configShaV5Start = sha(cfgPath);
    const launched = L.launchApp({ userData: join(L.RIG_DIR, 'userdata') });
    appPid = launched.pid;
    R.launch.v5RigPid = appPid;
    let version = null;
    try { version = await L.waitCdp(L.RIG_PORT, 45000); } catch { /* fall */ }
    const alive = launched.child.exitCode === null && !launched.child.killed;
    if (version === null || !alive) {
      R.launch.v5Blocked = true;
      R.launch.v5BlockReason = 'CDP 未就绪或进程秒退——单实例锁冲突候选（用户驻留实例在册）；BLOCKED 登记，裁定归编排者';
      throw new Error('BLOCKED：实例未就绪');
    }
    for (let i = 0; i < 30 && cdp === null; i++) { try { cdp = await L.cdpConnect(L.RIG_PORT); } catch { await L.sleep(1000); } }
    if (!cdp) throw new Error('page target 未就绪');
    try {
      const b64 = execFileSync('powershell', ['-NoProfile', '-Command', `[Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes((Get-Process -Id ${appPid} -ErrorAction SilentlyContinue).MainWindowTitle))`], { stdio: 'pipe' }).toString().trim();
      const title = Buffer.from(b64, 'base64').toString('utf16le');
      R.launch.v5MainWindowTitle = title;
      R.launch.v5TitleMatch = title === '本地知识库';
    } catch (e) { R.launch.v5MainWindowTitle = `ERR:${String(e.message).slice(0, 80)}`; }
    R.launch.v5CdpMarker = await cdp.evalJS(`(() => { window.__RIG_ET23__ = 'et23-iter1-v5-' + ${appPid}; return window.__RIG_ET23__; })()`);
    const ready = await L.waitFor(cdp, `!!document.querySelector('.status-bar')`, 30000);
    R.launch.v5AppReady = ready !== null;
    R.launch.v5StatusPath = await cdp.evalJS(`(() => { const el = document.querySelector('.status-path'); return el ? (el.textContent || '').trim() : null; })()`);
    R.launch.v5ExpectedVault = join(L.RIG_DIR, 'vault');
    R.launch.v5KbRootIsolationMatch = R.launch.v5StatusPath === R.launch.v5ExpectedVault;
    await cdp.evalJS(HELPERS);
    // G3：显式浅色主题（系统偏好暗色——v4 根因防御）
    R.face2.themeLightV5 = await setTheme('light');
    R.diagV5 = await cdp.evalJS(`(() => { const sb = document.querySelector('.status-bar'); const rows = document.querySelectorAll('.list-item'); return { statusText: sb ? (sb.textContent || '').trim().slice(0, 140) : null, rowCount: rows.length, dataTheme: document.documentElement.getAttribute('data-theme') || 'attr-none', inner: { w: window.innerWidth, h: window.innerHeight } }; })()`);
    await shot('w0-launch-verify-1280-light-full.png');
  });

  // ===== P2 statuslink 承载面③ 焦点环（浅色）=====
  await phase('P2-statuslink-ring', async () => {
    await cleanState();
    const rs = await ringShot('.status-link', 'face2-ring-statuslink-light.png', 140);
    R.face4.ringStatusLinkV5 = rs.ring;
    R.face1.w1280.statusLinkRing = rs.reach;
  });

  // ===== P3 大纲承载面① 细格 + 面⑤ collapse/hotzone + 环（浅色，溢出菜单）=====
  await phase('P3-outline', async () => {
    await cleanState();
    await selectNote('大纲走查笔记');
    const panelR = await openPanel('显示大纲面板', '.outline-panel', '大纲');
    R.face2.panelOutlineOpenV5 = panelR;
    if (!panelR.opened) throw new Error(`大纲面板未开启（via=${panelR.via}）——诊断落 face2.panelOutlineOpenV5`);
    const items = await L.countOf(cdp, '.outline-item-text');
    const reach = await L.tabReach(cdp, '.outline-item-text', 120);
    const idx = Math.min(3, Math.max(0, items - 1));
    const targetText = await cdp.evalJS(`(() => { const els = document.querySelectorAll('.outline-item-text'); return els[${idx}] ? (els[${idx}].textContent || '').trim() : null; })()`);
    await cdp.evalJS(`document.querySelectorAll('.outline-item-text')[${idx}].focus()`);
    await cdp.evalJS(`(() => { const v = document.querySelector('.viewer'); if (v) v.scrollTop = 0; })()`);
    await L.sleep(250);
    await L.dispatchEnter(cdp);
    await L.sleep(1000);
    const enterTop = await cdp.evalJS(`window.__rig.topHeadingText()`);
    R.face1.w1280.outline = { itemCount: items, focusIndex: idx, tabReach: reach, targetItem: { index: idx, text: targetText }, enter: { bool: !!enterTop && !!targetText && enterTop.startsWith(targetText.slice(0, 10)), landingHeading: enterTop } };
    await cdp.evalJS(`(() => { const v = document.querySelector('.viewer'); if (v) v.scrollTop = 0; })()`);
    await L.sleep(250);
    await rigEval(`document.querySelectorAll('.outline-item')[${idx}]`);
    await L.sleep(1000);
    const mouseTop = await cdp.evalJS(`window.__rig.topHeadingText()`);
    R.face1.w1280.outline.enterMouseEquivalence = { bool: mouseTop === enterTop, mouseLanding: mouseTop };
    await cdp.evalJS(`(() => { const v = document.querySelector('.viewer'); if (v) v.scrollTop = 0; })()`);
    await cdp.evalJS(`document.querySelectorAll('.outline-item-text')[${idx}].focus()`);
    await L.sleep(200);
    await L.dispatchSpace(cdp);
    await L.sleep(1000);
    const spaceTop = await cdp.evalJS(`window.__rig.topHeadingText()`);
    R.face1.w1280.outline.space = { bool: !!spaceTop && !!targetText && spaceTop.startsWith(targetText.slice(0, 10)), landingHeading: spaceTop };
    // 面⑤：折叠钮 stopPropagation + padding 热区
    await cdp.evalJS(`(() => { const v = document.querySelector('.viewer'); if (v) v.scrollTop = 0; })()`);
    await L.sleep(250);
    const sb = await cdp.evalJS(`window.__rig.viewerScroll()`);
    await rigEval(`document.querySelectorAll('.outline-collapse-btn')[0]`);
    await L.sleep(500);
    const sa = await cdp.evalJS(`window.__rig.viewerScroll()`);
    R.face5.collapseStopProp = { scrollBefore: sb, scrollAfter: sa, bool: sb === sa };
    await rigEval(`document.querySelectorAll('.outline-collapse-btn')[0]`);
    await L.sleep(300);
    await cdp.evalJS(`(() => { const v = document.querySelector('.viewer'); if (v) v.scrollTop = 0; })()`);
    await L.sleep(250);
    const probe = await cdp.evalJS(`(() => { const row = document.querySelectorAll('.outline-item')[Math.min(4, document.querySelectorAll('.outline-item').length - 1)]; if (!row) return null; row.scrollIntoView({ block: 'center' }); const r = row.getBoundingClientRect(); const x = r.left + 2, y = r.top + r.height / 2; const el = document.elementFromPoint(x, y); return { x, y, hit: el ? String(el.className || el.tagName) : null, inRow: row.contains(el) }; })()`);
    if (probe) {
      await L.clickAt(cdp, probe.x, probe.y);
      await L.sleep(1000);
      const scrollAfterHot = await cdp.evalJS(`window.__rig.viewerScroll()`);
      R.face5.outlinePaddingHotzone = { probe, scrollAfter: scrollAfterHot, bool: scrollAfterHot > 0 };
    }
    // 环（G5 受控）+ 浅色截图
    const rs = await ringShot('.outline-item-text', 'face2-ring-outline-light.png', 120);
    R.face4.ringOutlineV5 = rs.ring;
  });

  // ===== P4 历史承载面② 细格 + 环（浅色，溢出菜单）=====
  await phase('P4-history', async () => {
    await cleanState();
    await selectNote('历史走查笔记');
    const panelR = await openPanel('显示版本历史面板', '.history-panel', '历史');
    R.face2.panelHistoryOpenV5 = panelR;
    if (!panelR.opened) throw new Error(`历史面板未开启（via=${panelR.via}）——诊断落 face2.panelHistoryOpenV5`);
    const n = await L.countOf(cdp, '.history-item');
    const reach = await L.tabReach(cdp, '.history-item', 120);
    const rectsBefore = await cdp.evalJS(`(() => { const its = document.querySelectorAll('.history-item'); return [its[0].getBoundingClientRect().top, its[its.length - 1].getBoundingClientRect().top].map((v) => Math.round(v)); })()`);
    const i1 = Math.min(1, n - 1);
    await cdp.evalJS(`document.querySelectorAll('.history-item')[${i1}].focus()`);
    await L.dispatchEnter(cdp);
    await L.waitFor(cdp, `!!document.querySelector('.history-preview-wrap')`, 5000);
    await L.sleep(400);
    const st = () => cdp.evalJS(`(() => { const act = document.querySelector('.history-item-active'); const i = Array.from(document.querySelectorAll('.history-item')).indexOf(act); const pv = document.querySelector('.history-preview'); return { activeIndex: i, previewText: pv ? (pv.textContent || '').trim().slice(0, 40) : null }; })()`);
    const enterState = await st();
    R.face1.w1280.history = { entryCount: n, focusIndex: i1, tabReach: reach, enter: { bool: enterState.activeIndex === i1 && (enterState.previewText || '').includes('版本二'), ...enterState } };
    await rigEval(`document.querySelectorAll('.history-item')[0]`);
    await L.sleep(400);
    await rigEval(`document.querySelectorAll('.history-item')[${i1}]`);
    await L.sleep(600);
    const mouseState = await st();
    R.face1.w1280.history.enterMouseEquivalence = { bool: mouseState.activeIndex === enterState.activeIndex && mouseState.previewText === enterState.previewText, ...mouseState };
    const i2 = Math.min(2, n - 1);
    await cdp.evalJS(`document.querySelectorAll('.history-item')[${i2}].focus()`);
    await L.dispatchSpace(cdp);
    await L.sleep(600);
    const spaceState = await st();
    R.face1.w1280.history.space = { bool: spaceState.activeIndex === i2 && (spaceState.previewText || '').includes('版本三'), ...spaceState };
    const rectsAfter = await cdp.evalJS(`(() => { const its = document.querySelectorAll('.history-item'); return [its[0].getBoundingClientRect().top, its[its.length - 1].getBoundingClientRect().top].map((v) => Math.round(v)); })()`);
    R.face4.ringHistoryV5 = {
      rectsBefore, rectsAfter,
      layoutUnaffected: JSON.stringify(rectsBefore.slice(1)) === JSON.stringify(rectsAfter),
      rowGap: await cdp.evalJS(`(() => { const its = document.querySelectorAll('.history-item'); return its.length < 2 ? null : Math.round(its[1].getBoundingClientRect().top - its[0].getBoundingClientRect().bottom); })()`),
      ringExtension: 4,
    };
    const rs = await ringShot('.history-item', 'face2-ring-history-light.png', 120);
    R.face4.ringHistoryV5.focusRing = rs.ring;
  });

  // ===== P5 视频任务面④ + 浅色视频环（任务起停序列起点——任务保持 running 供 P6 暗底照）=====
  await phase('P5-video', async () => {
    await cleanState();
    await ensureRows('video');
    await startVideoTask(false);
    R.face5.titleVerbatimVideoV5 = await cdp.evalJS(`(() => { const outer = document.querySelector('.status-video-task'); const btn = document.querySelector('.status-video-task button[title="取消当前下载任务"]'); const txt = document.querySelector('.status-video-task-text'); return { viewTitle: outer ? outer.getAttribute('title') : null, cancelTitle: btn ? btn.getAttribute('title') : null, cancelLabel: btn ? (btn.textContent || '').trim() : null, statusText: txt ? (txt.textContent || '').trim() : null }; })()`);
    R.face5.titleVerbatimVideoV5.constMatch = R.face5.titleVerbatimVideoV5.viewTitle === '查看下载进度' && R.face5.titleVerbatimVideoV5.cancelTitle === '取消当前下载任务' && R.face5.titleVerbatimVideoV5.cancelLabel === '取消';
    const hotProbe = await cdp.evalJS(`(() => { const outer = document.querySelector('.status-video-task'); const r = outer.getBoundingClientRect(); const x = r.left + 2, y = r.top + 2; const el = document.elementFromPoint(x, y); return { x, y, hit: el ? String(el.className || el.tagName) : null, inOuter: outer.contains(el) }; })()`);
    await L.clickAt(cdp, hotProbe.x, hotProbe.y);
    await L.sleep(700);
    const dlgHot = await dialogOpen();
    R.face5.videoOuterHotzoneV5 = { probe: hotProbe, dialogOpened: dlgHot };
    if (dlgHot) await closeDialog();
    // 承载面④三元组（浅色）
    const vReach = await L.tabReach(cdp, '.status-video-task-text', 120);
    R.face1.w1280.videoText.tabReach = vReach;
    await cdp.evalJS(`document.querySelector('.status-video-task-text')?.focus()`);
    await L.dispatchEnter(cdp);
    const dlg1 = await L.waitFor(cdp, `Array.from(document.querySelectorAll('.modal-title')).some((e) => (e.textContent || '').trim() === '保存资源')`, 5000);
    R.face1.w1280.videoText.enter = { bool: dlg1 !== null, mouseEquivalence: R.face5.videoOuterHotzoneV5.dialogOpened === true && dlg1 !== null };
    if (dlg1 !== null) await closeDialog();
    await cdp.evalJS(`document.querySelector('.status-video-task-text')?.focus()`);
    await L.dispatchSpace(cdp);
    const dlg2 = await L.waitFor(cdp, `Array.from(document.querySelectorAll('.modal-title')).some((e) => (e.textContent || '').trim() === '保存资源')`, 5000);
    R.face1.w1280.videoText.space = { bool: dlg2 !== null };
    if (dlg2 !== null) await closeDialog();
    // 浅色视频环截图（G5 受控——任务 running 窗内）
    const rs = await ringShot('.status-video-task-text', 'face2-ring-videotask-light.png', 120);
    R.face4.ringVideoTaskV5 = rs.ring;
    R.face1.w1280.videoTextRing = rs.reach;
  });

  // ===== P6 暗底四承载面环截图（G4：任务仍 running——videotask 暗底照免重启）=====
  await phase('P6-dark', async () => {
    await cleanState();
    R.face2.themeDarkV5 = await setTheme('dark');
    await safeFace('dark-statuslink', async () => { await ringShot('.status-link', 'face2-ring-statuslink-dark.png', 140); });
    await safeFace('dark-outline', async () => {
      await ensureRows('dark-outline');
      await selectNote('大纲走查笔记');
      const pr = await openPanel('显示大纲面板', '.outline-panel', '大纲');
      R.face2.panelOutlineOpenDarkV5 = pr;
      if (!pr.opened) throw new Error('大纲面板未开启');
      await ringShot('.outline-item-text', 'face2-ring-outline-dark.png', 120);
    });
    await safeFace('dark-history', async () => {
      await ensureRows('dark-history');
      await selectNote('历史走查笔记');
      const pr = await openPanel('显示版本历史面板', '.history-panel', '历史');
      R.face2.panelHistoryOpenDarkV5 = pr;
      if (!pr.opened) throw new Error('历史面板未开启');
      await ringShot('.history-item', 'face2-ring-history-dark.png', 120);
    });
    await safeFace('dark-videotask', async () => {
      if (!(await videoTaskAlive())) {
        if (R.face4?.videoUnreachable) { R.face2.videoDarkV5Skipped = 'videoUnreachable——暗底视频任务面不可达登记'; return; }
        await startVideoTask(false);
        R.face2.videoTaskRestartedForDarkShotV5 = true;
      }
      await ringShot('.status-video-task-text', 'face2-ring-videotask-dark.png', 120);
    });
  });

  // ===== P7 advisory-iter1-1 + cancelStopProp（取消任务置后——G4 序列）=====
  await phase('P7-advisory', async () => {
    await cleanState();
    if (!(await videoTaskAlive())) {
      await startVideoTask(false);
      R.advisory.taskRestartedForAdvisory = true;
    }
    // ---- advisory-iter1-1：取消钮聚焦 + Enter 三元组 → 双触发观察 ----
    const preAdvisory = { taskAlive: await videoTaskAlive() };
    await cdp.evalJS(`document.querySelector('.status-video-task button[title="取消当前下载任务"]')?.focus()`);
    await L.sleep(200);
    await L.dispatchEnter(cdp);
    await L.sleep(1200);
    const postAdvisory = await cdp.evalJS(`(() => { const dlg = Array.from(document.querySelectorAll('.modal-title')).some((e) => (e.textContent || '').trim() === '保存资源'); const btn = document.querySelector('.status-video-task button[title="取消当前下载任务"]'); const sb = document.querySelector('.status-bar'); const sbTxt = sb ? (sb.textContent || '') : ''; return { dialogOpen: dlg, cancelBtnDisabled: btn ? btn.disabled : null, taskAlive: !!document.querySelector('.status-video-task'), statusHasCancelled: sbTxt.includes('已取消') }; })()`);
    const cancelFired = postAdvisory.cancelBtnDisabled === true || postAdvisory.statusHasCancelled || postAdvisory.taskAlive === false;
    R.advisory.iter11 = {
      pre: preAdvisory, post: postAdvisory,
      dialogOpened: postAdvisory.dialogOpen, cancelFired,
      coexistence: postAdvisory.dialogOpen && cancelFired,
    };
    R.advisory.iter11.conclusion = R.advisory.iter11.coexistence
      ? '双触发实证——取消与弹层并存：登记证据+上报编排者裁定（施工侧零自改权）'
      : (!postAdvisory.dialogOpen && cancelFired
        ? '不实证双触发——仅取消触发（取消钮为包裹层 span 兄弟节点——包裹层 onKeyDown 不在其祖先链，DOM 拓扑 + 注入实测双通道印证 stopPropagation 生效）'
        : (postAdvisory.dialogOpen && !cancelFired
          ? '不实证双触发——仅弹层开启（包裹层 preventDefault 阻断路径候选）：登记实测结论'
          : '双通道均未观察——异常面登记（复核注入形态）'));
    if (postAdvisory.dialogOpen) await closeDialog();
    // ---- cancelStopProp：取消钮 click stopPropagation（面⑤）——任务若已被 advisory 取消则重启 ----
    if (!(await videoTaskAlive())) {
      await startVideoTask(false);
      R.advisory.taskRestartedForCancelTest = true;
    }
    const preCancel = await videoTaskAlive();
    await rigEval(`document.querySelector('.status-video-task button[title="取消当前下载任务"]')`);
    await L.sleep(1500);
    const postCancel = await cdp.evalJS(`(() => { const dlg = Array.from(document.querySelectorAll('.modal-title')).some((e) => (e.textContent || '').trim() === '保存资源'); const sb = document.querySelector('.status-bar'); const sbTxt = sb ? (sb.textContent || '') : ''; return { dialogOpen: dlg, taskAlive: !!document.querySelector('.status-video-task'), statusHasCancelled: sbTxt.includes('已取消') }; })()`);
    R.face5.cancelStopProp = {
      preCancel,
      dialogOpenedByCancelClick: postCancel.dialogOpen,
      cancelFired: postCancel.statusHasCancelled || postCancel.taskAlive === false,
      bool: postCancel.dialogOpen === false && (postCancel.statusHasCancelled || postCancel.taskAlive === false),
    };
    // 取消后清理任务态
    if (await videoTaskAlive()) { await rigEval(`document.querySelector('.status-video-task button[title="取消当前下载任务"]')`); await L.sleep(1200); }
  });

  // ===== P8 960 档细格（浅色回切——outline/history 溢出路径补测；statuslink/videoText 沿用 v4 绿值）=====
  await phase('P8-960', async () => {
    await cleanState();
    R.face2.themeLightBackV5 = await setTheme('light');
    await L.setViewport(cdp, 944, 801);
    await L.sleep(800);
    R.face1.w960.viewport = await cdp.evalJS('({ w: window.innerWidth, h: window.innerHeight })');
    await safeFace('960-outline', async () => {
      await ensureRows('960-outline');
      await selectNote('大纲走查笔记');
      const pr = await openPanel('显示大纲面板', '.outline-panel', '大纲');
      R.face2.panelOutlineOpen960V5 = pr;
      if (!pr.opened) throw new Error('大纲面板未开启');
      const items = await L.countOf(cdp, '.outline-item-text');
      const idx = Math.min(3, Math.max(0, items - 1));
      const oReach = await L.tabReach(cdp, '.outline-item-text', 140);
      const oTarget = await cdp.evalJS(`(() => { const els = document.querySelectorAll('.outline-item-text'); return els[${idx}] ? (els[${idx}].textContent || '').trim() : null; })()`);
      await cdp.evalJS(`document.querySelectorAll('.outline-item-text')[${idx}].focus()`);
      await cdp.evalJS(`(() => { const v = document.querySelector('.viewer'); if (v) v.scrollTop = 0; })()`);
      await L.sleep(250);
      await L.dispatchEnter(cdp);
      await L.sleep(1000);
      const oEnter = await cdp.evalJS(`window.__rig.topHeadingText()`);
      await cdp.evalJS(`(() => { const v = document.querySelector('.viewer'); if (v) v.scrollTop = 0; })()`);
      await cdp.evalJS(`document.querySelectorAll('.outline-item-text')[${idx}].focus()`);
      await L.sleep(200);
      await L.dispatchSpace(cdp);
      await L.sleep(1000);
      const oSpace = await cdp.evalJS(`window.__rig.topHeadingText()`);
      R.face1.w960.outline = { itemCount: items, focusIndex: idx, tabReach: oReach, enter: { bool: !!oEnter && !!oTarget && oEnter.startsWith(oTarget.slice(0, 10)), landing: oEnter }, space: { bool: !!oSpace && !!oTarget && oSpace.startsWith(oTarget.slice(0, 10)), landing: oSpace } };
    });
    await safeFace('960-history', async () => {
      await ensureRows('960-history');
      await selectNote('历史走查笔记');
      const pr = await openPanel('显示版本历史面板', '.history-panel', '历史');
      R.face2.panelHistoryOpen960V5 = pr;
      if (!pr.opened) throw new Error('历史面板未开启');
      const n = await L.countOf(cdp, '.history-item');
      const i1 = Math.min(1, n - 1); const i2 = Math.min(2, n - 1);
      const hReach = await L.tabReach(cdp, '.history-item', 140);
      await cdp.evalJS(`document.querySelectorAll('.history-item')[${i1}].focus()`);
      await L.dispatchEnter(cdp);
      await L.waitFor(cdp, `!!document.querySelector('.history-preview-wrap')`, 5000);
      await L.sleep(400);
      const hEnter = await cdp.evalJS(`(() => { const act = document.querySelector('.history-item-active'); return act ? Array.from(document.querySelectorAll('.history-item')).indexOf(act) : -1; })()`);
      await cdp.evalJS(`document.querySelectorAll('.history-item')[${i2}].focus()`);
      await L.dispatchSpace(cdp);
      await L.sleep(600);
      const hSpace = await cdp.evalJS(`(() => { const act = document.querySelector('.history-item-active'); return act ? Array.from(document.querySelectorAll('.history-item')).indexOf(act) : -1; })()`);
      R.face1.w960.history = { entryCount: n, tabReach: hReach, enter: { bool: hEnter === i1, activeIndex: hEnter }, space: { bool: hSpace === i2, activeIndex: hSpace } };
    });
    await shot('face1-960-overview.png');
    await L.clearViewport(cdp);
  });

  // ===== P9 收尾 =====
  await phase('P9-teardown', async () => {
    const cfgPath = 'C:/Users/87110/AppData/Roaming/local-knowledge-base/config.json';
    const sha = (p) => createHash('sha256').update(readFileSync(p)).digest('hex');
    R.closing.configShaV5AfterPreKill = sha(cfgPath);
    R.closing.configMatchVsV5Start = R.closing.configShaV5AfterPreKill === R.closing.configShaV5Start;
    R.closing.killTreeV5 = L.killTree(appPid);
    if (mockChild) { try { mockChild.kill(); } catch { /* noop */ } }
    await L.sleep(2500);
    const parsePids = (img) => {
      try {
        const out = execFileSync('tasklist', ['/FI', `IMAGENAME eq ${img}`, '/NH', '/FO', 'CSV'], { stdio: 'pipe' }).toString();
        return out.split(/\r?\n/).map((l) => (l.split(',')[1] || '').replace(/"/g, '')).filter((p) => /^\d+$/.test(p)).map(Number);
      } catch { return []; }
    };
    const lkb = parsePids('LocalKnowledgeBase.exe');
    const elc = parsePids('electron.exe');
    R.closing.residueV5 = {
      localKnowledgeBasePids: lkb,
      electronPids: elc,
      userPreSetIntact: L.USER_PIDs_PRE.every((p) => lkb.includes(p)),
      finalRemainingDevResidue: elc.length,
      userSpawnObserved: lkb.filter((p) => !L.USER_PIDs_PRE.includes(p)),
    };
    const startCandidates = [Date.parse(R.meta.fullWalkV5StartedAt), Date.parse(R.meta.fullWalkStartedAt || R.meta.fullWalkV5StartedAt)];
    const windowStart = Math.min(...startCandidates) - 120000;
    const hits = { zskRoot: [], contentFace: [], kbmetaExempt: [] };
    const walk = (dir, bucket, depth) => {
      if (depth > 6) return;
      let entries;
      try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return; }
      for (const e of entries) {
        const full = join(dir, e.name);
        let st;
        try { st = lstatSync(full); } catch { continue; }
        if (e.isDirectory()) {
          if (e.isSymbolicLink()) continue;
          if (e.name === '.kbmeta') { walkKbmeta(full); continue; }
          walk(full, bucket, depth + 1);
        } else if (st.mtimeMs >= windowStart) {
          if (bucket.length < 40) bucket.push({ path: full, mtime: new Date(st.mtimeMs).toISOString() });
        }
      }
    };
    const walkKbmeta = (dir) => {
      let entries;
      try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return; }
      for (const e of entries) {
        const full = join(dir, e.name);
        let st;
        try { st = lstatSync(full); } catch { continue; }
        if (e.isDirectory()) { if (!e.isSymbolicLink()) walkKbmeta(full); }
        else if (st.mtimeMs >= windowStart && hits.kbmetaExempt.length < 60) hits.kbmetaExempt.push({ path: full, mtime: new Date(st.mtimeMs).toISOString() });
      }
    };
    walk('E:/tool/zsk', hits.zskRoot, 0);
    walk('E:/workspace/笔记本知识库/知识库数据', hits.contentFace, 0);
    R.closing.dualRootV5 = {
      windowStart: new Date(windowStart).toISOString(),
      zskRootHits: hits.zskRoot, contentFaceHits: hits.contentFace,
      kbmetaExemptHits: hits.kbmetaExempt.length, kbmetaExemptSample: hits.kbmetaExempt.slice(0, 8),
      verdict: hits.zskRoot.length === 0 && hits.contentFace.length === 0 ? 'zero-touch-pass' : 'attribution-review-required',
    };
  });

  await phase('P9-npmtest', async () => {
    try {
      const out = execFileSync(process.env.ComSpec || 'cmd.exe', ['/c', 'npm test'], {
        cwd: L.PROJECT_ROOT,
        env: { ...process.env, PATH: `E:\\tool\\node-v26\\node-v26.15.1-win-x64;${process.env.PATH || ''}` },
        stdio: 'pipe', timeout: 420000, maxBuffer: 64 * 1024 * 1024,
      }).toString();
      const files = out.match(/Test Files\s+(.+)/g); const tests = out.match(/Tests\s+(.+)/g);
      R.closing.npmTestV5 = { exit: 0, testFiles: files ? files[files.length - 1].trim() : null, tests: tests ? tests[tests.length - 1].trim() : null, tail: out.slice(-300) };
    } catch (e) {
      const o = String(e.stdout || '') + String(e.stderr || '');
      const files = o.match(/Test Files\s+(.+)/g); const tests = o.match(/Tests\s+(.+)/g);
      R.closing.npmTestV5 = { exit: e.status ?? -1, testFiles: files ? files[files.length - 1].trim() : null, tests: tests ? tests[tests.length - 1].trim() : null, tail: o.slice(-400) };
    }
  });

  save();
  console.log('FULL-WALK-V5 完成。residue:', JSON.stringify(R.closing.residueV5), 'npmTest:', JSON.stringify(R.closing.npmTestV5));
  try { if (cdp) cdp.close(); } catch { /* noop */ }
  process.exit(0);
}

void main().catch((e) => {
  console.error('FULL-WALK-V5 FATAL:', e);
  R.meta.fatalV5 = String(e.message).slice(0, 500);
  try { save(); } catch { /* noop */ }
  if (appPid) { try { L.killTree(appPid); } catch { /* noop */ } }
  if (mockChild) { try { mockChild.kill(); } catch { /* noop */ } }
  process.exit(1);
});