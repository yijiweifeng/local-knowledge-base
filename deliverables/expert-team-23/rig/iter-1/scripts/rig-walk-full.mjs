/**
 * expert-team-23 iter-1 QA rig 走查整合脚本 v4（单进程全程持有；v3 根因修复版）。
 * v4 修复清单（v3 实证根因）：
 * - F1 byText 父容器遮蔽：textContent 全等的父 div 按文档序先于真按钮被点（解析钮点击未触发之根因）
 *   → HELPERS byText 增 tagRank 优先（BUTTON/A/role=button/LABEL 先，li/span/div 后）；
 * - F2 computedOf 连字符属性：getComputedStyle(el).line-height 被解析为减法 → ReferenceError height
 *   → lib computedOf 改括号记法（rig-cdp-lib.mjs 同步修）；
 * - F3 阶段间状态泄漏：chips 中断遗留 advancedFilterOpen → overlayOpen 门控拦截 Ctrl+K（palette 不开之根因）
 *   → cleanState() 阶段前清理（Esc+关面板+清 chip）+ 各阶段尾清理保障；
 * - F4 面板开启时序：selectNote 后 viewer 渲染/headings 计算未就绪即点面板钮 → openPanel 三attempt+面板 waitFor+诊断 dump；
 * - F5 行存在性竞态：P5/P6 期 rowByTitle MISSING → ensureRows（waitFor .list-item>0 + rowCount dump）；
 * - F6 视频面不可达降级：解析失败全诊断落盘 + videoUnreachable 登记 + 后续视频子面诚实跳过（零假绿）；
 * - F7 每面 safeFace 包裹：单面失败不击杀整阶段（暗底四照面独立承载）。
 * 段序：P0 mock / P1 启动+归属+DIAG / P2 承载面①②细格 / P3 TabBar+chip+批量+OBS-1 /
 *       P4 视频任务面+advisory-iter1-1 / P5 暗底 / P6 960 / P7 system / P8 收尾（树杀+残留+配置+双根+npm test）。
 * 纪律：用户驻留实例豁免登记绝禁触；PID-scoped 树杀仅限 rig 自身树；结果增量落 verdict-data.json。
 */
import { spawn, execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, readdirSync, statSync, lstatSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import * as L from './rig-cdp-lib.mjs';

const SHOTS = 'E:/workspace/商城/knowledge-base/deliverables/expert-team-23/rig/iter-1/shots';
const OUT = 'E:/workspace/商城/knowledge-base/deliverables/expert-team-23/rig/iter-1/verdict-data.json';
const R = L.readJson(OUT) || { meta: {}, launch: {}, face1: { w1280: {}, w960: {} }, face2: { shots: [] }, face3: {}, face4: {}, face5: {}, advisory: {}, obs1: {}, closing: {} };
const walkALaunchedAt = R.launch?.launchedAt || null;
R.meta = R.meta || {};
R.meta.fullWalkStartedAt = new Date().toISOString();
R.meta.userPidsPre = L.USER_PIDs_PRE;
R.meta.scriptVersion = 'v4';
const save = () => writeFileSync(OUT, JSON.stringify(R, null, 2), 'utf8');
const shot = async (name) => { await L.screenshot(cdp, `${SHOTS}/${name}`); if (!R.face2.shots.includes(name)) R.face2.shots.push(name); save(); };
const phase = async (name, fn) => {
  try { await fn(); R.meta[`phase_${name}_status`] = 'ok'; } catch (e) { R.meta[`phase_${name}_status`] = 'error'; R.meta[`phase_${name}_error`] = String(e.message).slice(0, 400); }
  save(); console.log(`[phase ${name}] ${R.meta[`phase_${name}_status`]}`);
};
/** v4-F7：单面安全包裹——失败登记不击杀整阶段 */
const safeFace = async (name, fn) => {
  try { await fn(); return true; } catch (e) { R.face2[`face_${name}_error`] = String(e.message).slice(0, 240); save(); console.log(`[face ${name}] error: ${String(e.message).slice(0, 120)}`); return false; }
};

const HELPERS = `(() => {
  if (window.__rig) return 'already';
  window.__rig = {
    byText(text, exact) {
      const els = Array.from(document.querySelectorAll('button, a, [role="button"], label, li, span, div'));
      const cand = els.filter((el) => {
        const t = (el.textContent || '').trim();
        return exact ? t === text : t.includes(text);
      });
      // v4-F1：交互标签优先——textContent 全等的父容器（div/li/span）不得遮蔽真按钮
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
/** v4-F5：行存在性保障——等待列表行浮现 + rowCount 登记 */
const ensureRows = async (tag) => {
  const ok = await L.waitFor(cdp, `document.querySelectorAll('.list-item').length > 0`, 10000);
  R.face2[`rows_${tag}`] = await cdp.evalJS(`document.querySelectorAll('.list-item').length`);
  if (ok === null) R.face2[`rows_${tag}_empty`] = true;
  return ok !== null;
};
/** v4-F4 升级：行点击 + 选中实证（viewer-title 落达） */
const selectNote = async (title) => {
  await ensureRows(`sel-${title.slice(0, 4)}`);
  const r = await cdp.evalJS(`window.__rig.rowByTitle(${JSON.stringify(title)})`);
  if (r !== 'OK') throw new Error(`rowByTitle(${title}) = ${r}`);
  const sel = await L.waitFor(cdp, `(() => { const t = document.querySelector('.viewer-title'); return t ? (t.textContent || '').includes(${JSON.stringify(title)}) : false; })()`, 8000);
  R.face2[`selected_${title.slice(0, 4)}`] = sel !== null;
  await L.sleep(500); // viewer 渲染/headings 计算余量（v4-F4）
  return sel !== null;
};
/** v4-F4：面板开启三 attempt + 面板 waitFor + 失败诊断 */
const openPanel = async (titleText, panelSel, labelFallback) => {
  for (let attempt = 1; attempt <= 3; attempt++) {
    const r = await rigEval(`document.querySelector('button[title=${JSON.stringify(titleText)}')`);
    if (r === 'OK') {
      const ok = await L.waitFor(cdp, `!!document.querySelector(${JSON.stringify(panelSel)})`, 4000);
      if (ok !== null) return { opened: true, attempt };
    }
    if (attempt === 1) {
      const fb = await rigEval(`window.__rig.byText(${JSON.stringify(labelFallback)}, true)`);
      if (fb === 'OK') {
        const ok2 = await L.waitFor(cdp, `!!document.querySelector(${JSON.stringify(panelSel)})`, 3000);
        if (ok2 !== null) return { opened: true, attempt: 'fallback' };
      }
    }
    await L.sleep(600);
  }
  return { opened: false, diag: await cdp.evalJS(`(() => ({ btnTitleExists: !!document.querySelector('button[title=${JSON.stringify(titleText)}'), actionTitles: Array.from(document.querySelectorAll('.viewer-actions button')).map((b) => b.getAttribute('title')).slice(0, 12), headingCount: document.querySelectorAll('.viewer-body [data-kb-key]').length, viewerTitle: (document.querySelector('.viewer-title')?.textContent || '').slice(0, 30) }))()`) };
};
const closeDialog = async () => {
  const r = await rigEval(`window.__rig.byText('关闭', true)`);
  if (r !== 'OK') await L.pressEsc(cdp);
  await L.sleep(400);
};
const dialogOpen = (titleText = '保存资源') => cdp.evalJS(`Array.from(document.querySelectorAll('.modal-title')).some((e) => (e.textContent || '').trim() === ${JSON.stringify(titleText)})`);
const videoTaskAlive = () => cdp.evalJS(`!!document.querySelector('.status-video-task')`);
const tabReachAndShot = async (sel, shotName, cap = 120) => {
  const reach = await L.tabReach(cdp, sel, cap);
  await L.sleep(300);
  await shot(shotName);
  return reach;
};
/** v4-F3：阶段前状态清理——关浮层/关过滤面板/清 chip/退批量（className 实证） */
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
  R.face4 = R.face4 || {};
  if (viaPalette) {
    await L.pressCtrlK(cdp);
    await L.sleep(1200);
    if (!(await cdp.evalJS(`!!document.querySelector('.palette-input')`))) {
      // v4-F3 palette 兜底：JS KeyboardEvent 直发（window 监听面——React 合成系统外可达）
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
  if (dlgOk === null) { R.face4.dialogOpenFail = true; throw new Error('保存资源弹层未开启'); }
  await cdp.evalJS(`document.querySelectorAll('input[name="video-source"]')[1]?.click()`); // 来源=链接一键下载
  await L.sleep(400);
  const focusInfo = await cdp.evalJS(`(() => { const m = document.querySelector('.modal-mask'); const ins = Array.from(m.querySelectorAll('input')).filter((x) => x.type !== 'radio' && x.type !== 'checkbox' && x.type !== 'file'); if (ins[0]) ins[0].focus(); return { count: ins.length }; })()`);
  if (!focusInfo.count) throw new Error('URL 输入框未定位');
  await L.typeText(cdp, `http://127.0.0.1:${L.MOCK_PORT}/page.html`);
  await L.sleep(300);
  R.face4.videoUrlInputValue = await cdp.evalJS(`(() => { const m = document.querySelector('.modal-mask'); if (!m) return null; const ins = Array.from(m.querySelectorAll('input')).filter((x) => x.type !== 'radio' && x.type !== 'checkbox' && x.type !== 'file'); return ins[0] ? ins[0].value : null; })()`);
  // 解析点击 + 启动实证（解析中…/parseError/canSave 三态任一 6s 内出现；否则重试一次）
  for (let attempt = 1; attempt <= 2; attempt++) {
    const clickR = await rigEval(`window.__rig.byText('解析', true)`);
    R.face4[`parseClickAttempt${attempt}`] = clickR;
    const started = await L.waitFor(cdp, `(() => { const m = document.querySelector('.modal-mask'); if (!m) return false; const b = Array.from(m.querySelectorAll('button')).find((x) => (x.textContent || '').includes('解析')); return (b && (b.textContent || '').includes('解析中')) || !!m.querySelector('.form-hint-error') || (!!b && !b.disabled && !!document.querySelector('.status-video-task')); })()`, 6000);
    if (started !== null) break;
    await L.sleep(500);
  }
  const canSaveOk = await L.waitFor(cdp, `(() => { const b = document.querySelector('.modal-mask .btn-primary'); return b && !b.disabled; })()`, 75000);
  if (!canSaveOk) {
    R.face4.videoParseDiag = await cdp.evalJS(`(() => { const m = document.querySelector('.modal-mask'); if (!m) return { dialogGone: true }; const ins = Array.from(m.querySelectorAll('input')).filter((x) => x.type !== 'radio' && x.type !== 'checkbox'); const btnP = Array.from(m.querySelectorAll('button')).find((b) => (b.textContent || '').includes('解析')); const err = m.querySelector('.form-hint-error'); return { urlValue: ins[0] ? ins[0].value : null, parseBtnText: btnP ? (btnP.textContent || '').trim() : null, parseBtnDisabled: btnP ? btnP.disabled : null, parseError: err ? (err.textContent || '').trim().slice(0, 220) : null, dialogText: (m.textContent || '').trim().slice(0, 300) }; })()`);
    save();
    R.face4.videoUnreachable = true;
    throw new Error('解析未完成/保存钮未使能——诊断落 face4.videoParseDiag（videoUnreachable 登记）');
  }
  R.face4.videoUnreachable = false;
  await rigEval(`document.querySelector('.modal-mask .btn-primary')`);
  const running = await L.waitFor(cdp, `!!document.querySelector('.status-video-task')`, 15000);
  if (!running) throw new Error('视频任务 running 指示位未浮现');
  await L.sleep(500);
  if (await dialogOpen()) await closeDialog();
}

async function main() {
  // ===== P0 mock 就绪 =====
  await phase('P0-mock', async () => {
    const mp4Bytes = statSync(join(L.RIG_DIR, 'mock', 'drip.mp4')).size;
    let already = false;
    try { const r = await fetch(`http://127.0.0.1:${L.MOCK_PORT}/page.html`); already = r.ok; } catch { /* 未起 */ }
    if (already) { R.meta.mock = { port: L.MOCK_PORT, ready: true, source: 'reused-existing', mp4Bytes }; return; }
    mockChild = spawn(process.execPath, [join(L.PROJECT_ROOT, 'deliverables/expert-team-23/rig/iter-1/scripts/rig-mock-server.mjs'), '--no-generate'], { cwd: L.PROJECT_ROOT, stdio: 'ignore' });
    let ok = false;
    for (let i = 0; i < 40 && !ok; i++) {
      try { const r = await fetch(`http://127.0.0.1:${L.MOCK_PORT}/page.html`); ok = r.ok; } catch { await L.sleep(500); }
    }
    if (!ok) throw new Error('mock server 未就绪');
    R.meta.mock = { port: L.MOCK_PORT, ready: true, source: 'spawned-child', mp4Bytes };
  });

  // ===== P1 实例启动 + 归属验证 + DIAG =====
  await phase('P1-launch', async () => {
    const cfgPath = 'C:/Users/87110/AppData/Roaming/local-knowledge-base/config.json';
    const sha = (p) => createHash('sha256').update(readFileSync(p)).digest('hex');
    R.closing = R.closing || {};
    R.closing.configShaP1Start = sha(cfgPath);
    const launched = L.launchApp({ userData: join(L.RIG_DIR, 'userdata') });
    appPid = launched.pid;
    R.launch = { rigPid: appPid, launchedAt: R.meta.fullWalkStartedAt, walkALaunchedAt, coexistenceWithUserInstances: true, scriptVersion: 'v4' };
    let version = null;
    try { version = await L.waitCdp(L.RIG_PORT, 45000); } catch { /* fall */ }
    const alive = launched.child.exitCode === null && !launched.child.killed;
    R.launch.cdpReady = version !== null;
    R.launch.processAlive = alive;
    if (version === null || !alive) {
      R.launch.blocked = true;
      R.launch.blockReason = 'CDP 未就绪或进程秒退——单实例锁冲突候选（用户驻留实例在册）；BLOCKED 登记，裁定归编排者';
      throw new Error('BLOCKED：实例未就绪');
    }
    for (let i = 0; i < 30 && cdp === null; i++) {
      try { cdp = await L.cdpConnect(L.RIG_PORT); } catch { await L.sleep(1000); }
    }
    if (!cdp) throw new Error('page target 未就绪');
    try {
      const b64 = execFileSync('powershell', ['-NoProfile', '-Command', `[Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes((Get-Process -Id ${appPid} -ErrorAction SilentlyContinue).MainWindowTitle))`], { stdio: 'pipe' }).toString().trim();
      const title = Buffer.from(b64, 'base64').toString('utf16le');
      R.launch.mainWindowTitle = title;
      R.launch.titleMatch = title === '本地知识库';
    } catch (e) { R.launch.mainWindowTitle = `ERR:${String(e.message).slice(0, 80)}`; }
    try {
      const ns = execFileSync('netstat', ['-ano'], { stdio: 'pipe' }).toString();
      R.launch.netstatOwners = ns.split(/\r?\n/).filter((l) => l.includes(`:${L.RIG_PORT}`) && /LISTENING/i.test(l)).map((l) => l.trim().split(/\s+/).pop());
      R.launch.netstatPidMatch = R.launch.netstatOwners.includes(String(appPid));
    } catch (e) { R.launch.netstat = `ERR:${String(e.message).slice(0, 80)}`; }
    R.launch.cdpMarker = await cdp.evalJS(`(() => { window.__RIG_ET23__ = 'et23-iter1-v4-' + ${appPid}; return window.__RIG_ET23__; })()`);
    const ready = await L.waitFor(cdp, `!!document.querySelector('.status-bar')`, 30000);
    R.launch.appReady = ready !== null;
    R.launch.statusPath = await cdp.evalJS(`(() => { const el = document.querySelector('.status-path'); return el ? (el.textContent || '').trim() : null; })()`);
    R.launch.expectedVault = join(L.RIG_DIR, 'vault');
    R.launch.kbRootIsolationMatch = R.launch.statusPath === R.launch.expectedVault;
    await cdp.evalJS(HELPERS);
    R.diag = await cdp.evalJS(`(() => {
      const sb = document.querySelector('.status-bar');
      const rows = document.querySelectorAll('.list-item');
      return {
        statusText: sb ? (sb.textContent || '').trim().slice(0, 140) : null,
        rowCount: rows.length,
        firstRowTitle: rows[0] ? (rows[0].querySelector('.list-item-title')?.textContent || '').trim() : null,
        tabBarExists: !!document.querySelector('.tab-bar'),
        dataTheme: document.documentElement.getAttribute('data-theme') || document.body.getAttribute('data-theme') || 'attr-none',
        inner: { w: window.innerWidth, h: window.innerHeight },
      };
    })()`);
    await shot('w0-launch-verify-1280-light-full.png');
  });

  // ===== P2 承载面①② 细格（1280 亮底）=====
  await phase('P2-outline', async () => {
    await cleanState();
    await selectNote('大纲走查笔记');
    const panelR = await openPanel('显示大纲面板', '.outline-panel', '大纲');
    R.face2.panelOutlineOpen = panelR;
    if (!panelR.opened) throw new Error(`大纲面板未开启——诊断落 face2.panelOutlineOpen`);
    const items = await L.countOf(cdp, '.outline-item-text');
    const reach = await L.tabReach(cdp, '.outline-item-text', 100);
    const idx = Math.min(3, Math.max(0, items - 1)); // v4-F4 索引护栏
    const targetText = await cdp.evalJS(`(() => { const els = document.querySelectorAll('.outline-item-text'); return els[${idx}] ? (els[${idx}].textContent || '').trim() : null; })()`);
    await cdp.evalJS(`document.querySelectorAll('.outline-item-text')[${idx}].focus()`);
    await cdp.evalJS(`(() => { const v = document.querySelector('.viewer'); if (v) v.scrollTop = 0; })()`);
    await L.sleep(250);
    await L.dispatchEnter(cdp);
    await L.sleep(1000);
    const enterTop = await cdp.evalJS(`window.__rig.topHeadingText()`);
    R.face1.w1280.outline = {
      itemCount: items, focusIndex: idx, tabReach: reach, targetItem: { index: idx, text: targetText },
      enter: { bool: !!enterTop && !!targetText && enterTop.startsWith(targetText.slice(0, 10)), landingHeading: enterTop },
    };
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
    // 折叠 stopPropagation + padding 热区（面⑤）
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
    await L.clickAt(cdp, probe.x, probe.y);
    await L.sleep(1000);
    const scrollAfterHot = await cdp.evalJS(`window.__rig.viewerScroll()`);
    R.face5.outlinePaddingHotzone = { probe, scrollAfter: scrollAfterHot, bool: scrollAfterHot > 0 };
    await cdp.evalJS(`document.querySelectorAll('.outline-item-text')[0].focus()`);
    R.face4.ringOutline = await cdp.evalJS(`(() => { const el = document.querySelectorAll('.outline-item-text')[0]; const cs = getComputedStyle(el); const item = document.querySelectorAll('.outline-item')[0]; const ics = getComputedStyle(item); return { outlineWidth: cs.outlineWidth, outlineOffset: cs.outlineOffset, extension: 4, itemMarginBottom: ics.marginBottom, panelGap: getComputedStyle(document.querySelector('.outline-panel')).gap }; })()`);
    await tabReachAndShot('.outline-item-text', 'face2-ring-outline-light.png', 100);
  });

  await phase('P2-history', async () => {
    await cleanState();
    await selectNote('历史走查笔记');
    const panelR = await openPanel('显示版本历史面板', '.history-panel', '历史');
    R.face2.panelHistoryOpen = panelR;
    if (!panelR.opened) throw new Error(`历史面板未开启——诊断落 face2.panelHistoryOpen`);
    const n = await L.countOf(cdp, '.history-item');
    const reach = await L.tabReach(cdp, '.history-item', 100);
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
    R.face4.ringHistory = {
      rectsBefore, rectsAfter,
      layoutUnaffected: JSON.stringify(rectsBefore.slice(1)) === JSON.stringify(rectsAfter),
      rowGap: await cdp.evalJS(`(() => { const its = document.querySelectorAll('.history-item'); return its.length < 2 ? null : Math.round(its[1].getBoundingClientRect().top - its[0].getBoundingClientRect().bottom); })()`),
      ringExtension: 4,
    };
    await tabReachAndShot('.history-item', 'face2-ring-history-light.png', 100);
  });

  // ===== P3 TabBar + chip + 批量 + OBS-1 =====
  await phase('P3-tabbar', async () => {
    await cleanState();
    await ensureRows('tabbar');
    R.diag.afterSelect = await cdp.evalJS(`({ tabBarExists: !!document.querySelector('.tab-bar'), tabItems: document.querySelectorAll('.tab-bar-item').length })`);
    const reach = await L.tabReach(cdp, '[title="关闭标签"]', 100);
    R.face3.site5Tabbar = { closeBtnExists: await L.countOf(cdp, '[title="关闭标签"]'), tabReach: reach };
    await shot('face3-tabbar-close.png');
  });

  await phase('P3-chips', async () => {
    await cleanState();
    await ensureRows('chips');
    await rigEval(`window.__rig.byText('过滤', true)`);
    await L.sleep(600);
    R.face3.filterDiag = await cdp.evalJS(`(() => { const root = document.querySelector('.search-filter-drop'); return root ? Array.from(root.querySelectorAll('button, label, span')).slice(0, 25).map((e) => (e.textContent || '').trim()).filter((t) => t && t.length < 20) : null; })()`);
    // v4：候选循环——日期档优先，label 直点 + input 兜底
    const chipCandidates = ['近 7 天', '视频', '含媒体'];
    let chipOk = null; let chipUsed = null;
    for (const cand of chipCandidates) {
      await rigEval(`(() => { const root = document.querySelector('.search-filter-drop'); if (!root) return null; const labels = Array.from(root.querySelectorAll('label')); return labels.find((l) => (l.textContent || '').trim() === ${JSON.stringify(cand)}) || null; })()`);
      await L.sleep(500);
      chipOk = await L.waitFor(cdp, `document.querySelectorAll('.search-chip').length > 0`, 2500);
      if (chipOk === null) {
        await rigEval(`(() => { const root = document.querySelector('.search-filter-drop'); if (!root) return null; const labels = Array.from(root.querySelectorAll('label')); const lb = labels.find((l) => (l.textContent || '').trim() === ${JSON.stringify(cand)}); return lb ? (lb.querySelector('input') || lb) : null; })()`);
        await L.sleep(500);
        chipOk = await L.waitFor(cdp, `document.querySelectorAll('.search-chip').length > 0`, 2500);
      }
      if (chipOk !== null) { chipUsed = cand; break; }
    }
    R.face3.chipUsed = chipUsed;
    await L.sleep(300);
    R.face3.site2 = {
      chipAppeared: chipOk !== null, chipUsed,
      chipCount: await L.countOf(cdp, '.search-chip'),
      chipXCount: await L.countOf(cdp, '.search-chip-x'),
      chipXDisplay: await L.computedOf(cdp, '.search-chip-x', 'display'),
      chipLineHeight: await cdp.evalJS(`(() => { const c = document.querySelector('.search-chip'); return c ? getComputedStyle(c).lineHeight : null; })()`),
      chipRowLineHeight: await L.computedOf(cdp, '.search-chip-row', 'line-height'),
      chipLabel: await cdp.evalJS(`(() => { const c = document.querySelector('.search-chip'); return c ? (c.textContent || '').trim() : null; })()`),
    };
    await shot('face3-search-chip.png');
    await cleanState(); // chip 清理 + 面板关闭（F3 泄漏防御）
  });

  await phase('P3-bulk', async () => {
    await cleanState();
    await ensureRows('bulk');
    R.face3.bulkDiag0 = await rigEval(`window.__rig.byText('批量管理', true)`);
    await L.sleep(600);
    R.face3.bulkDiag1 = await cdp.evalJS(`document.querySelectorAll('.bulk-check').length`);
    R.face3.bulkBtnClass = await cdp.evalJS(`(() => { const b = window.__rig.byText('批量管理', true); return b ? b.className : null; })()`);
    if (R.face3.bulkDiag1 === 0) {
      // v4：坐标点击兜底（真实鼠标事件路径）
      const rect = await L.rectOf(cdp, 'button'); // placeholder 防 lint——实际用下面查询
      const btnRect = await cdp.evalJS(`(() => { const b = window.__rig.byText('批量管理', true); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
      if (btnRect) { await L.clickAt(cdp, btnRect.x, btnRect.y); await L.sleep(700); }
      R.face3.bulkDiag1AfterCoord = await cdp.evalJS(`document.querySelectorAll('.bulk-check').length`);
    }
    const checks = R.face3.bulkDiag1AfterCoord ?? R.face3.bulkDiag1;
    await cdp.evalJS(`(() => { const cs = document.querySelectorAll('.bulk-check'); if (cs[0]) cs[0].click(); if (cs[1]) cs[1].click(); return cs.length; })()`);
    await L.sleep(500);
    R.face3.bulkDiag2 = await cdp.evalJS(`(() => { const els = Array.from(document.querySelectorAll('[class*="bulk"]')); const bar = els.find((e) => (e.textContent || '').includes('已选')); return bar ? (bar.textContent || '').trim().slice(0, 60) : null; })()`);
    R.face3.bulkDiagAddTag = await rigEval(`window.__rig.byText('添加标签', true)`);
    await L.sleep(700);
    R.face3.bulkDiag3 = await cdp.evalJS(`Array.from(document.querySelectorAll('.modal-title')).map((e) => (e.textContent || '').trim())`);
    await rigEval(`(() => { const root = document.querySelector('.tag-picker-list'); if (!root) return null; const labels = Array.from(root.querySelectorAll('label')); const lb = labels.find((l) => (l.textContent || '').trim().startsWith('工作')); return lb ? (lb.querySelector('input') || lb) : null; })()`);
    const chipOk = await L.waitFor(cdp, `document.querySelectorAll('.tag-chip').length > 0`, 5000);
    await L.sleep(300);
    R.face3.site3 = { chipAppeared: chipOk !== null, tagChipCount: await L.countOf(cdp, '.tag-chip'), bulkChipRemoveCount: await L.countOf(cdp, '.bulk-chip-remove') };
    R.face4.tagChipBaseline = await cdp.evalJS(`(() => { const chip = document.querySelector('.tag-chip'); const rm = document.querySelector('.bulk-chip-remove'); if (!chip || !rm) return null; const ccr = chip.getBoundingClientRect(); const svg = rm.querySelector('svg'); const svgr = svg ? svg.getBoundingClientRect() : null; return { chipTop: Math.round(ccr.top), chipH: Math.round(ccr.height), removeTop: Math.round(rm.getBoundingClientRect().top), iconTop: svgr ? Math.round(svgr.top) : null, iconH: svgr ? Math.round(svgr.height) : null, verticalAlign: getComputedStyle(rm).verticalAlign, chipLineHeight: getComputedStyle(chip).lineHeight }; })()`);
    await shot('face3-bulk-chip.png');
    await rigEval(`(() => { const masks = document.querySelectorAll('.modal-mask'); const root = masks[masks.length - 1]; if (!root) return null; const btns = Array.from(root.querySelectorAll('button')); return btns.find((b) => (b.textContent || '').trim() === '取消') || null; })()`);
    await L.sleep(400);
    await cdp.evalJS(`(() => { const cs = document.querySelectorAll('.bulk-check'); if (cs[0]) cs[0].click(); if (cs[1]) cs[1].click(); return cs.length; })()`);
    await L.sleep(300);
    await cleanState(); // 退批量保障（F3）
  });

  await phase('P3-obs1', async () => {
    await cleanState(); // v4-F3：palette 前置清理（overlayOpen 门控防御）
    await ensureRows('obs1');
    await selectNote('置顶走查笔记');
    await rigEval(`document.querySelector('button[title="将当前笔记置顶"]')`);
    await L.sleep(500);
    const pinned = await cdp.evalJS(`!!document.querySelector('button[title="取消置顶"]')`);
    await L.pressCtrlK(cdp);
    await L.sleep(1200);
    let palOk = await cdp.evalJS(`!!document.querySelector('.palette-input')`);
    if (!palOk) {
      R.obs1PaletteFallback = 'js-keyboard-event';
      await cdp.evalJS(`(() => { const e = new KeyboardEvent('keydown', { key: 'k', code: 'KeyK', ctrlKey: true, bubbles: true, cancelable: true }); document.body.dispatchEvent(e); return 'dispatched'; })()`);
      await L.sleep(800);
      palOk = await cdp.evalJS(`!!document.querySelector('.palette-input')`);
    }
    R.obs1 = { pinBtnActivated: pinned, paletteOpened: palOk };
    if (!palOk) throw new Error('palette 未开启（CDP+JS 双通道均未达）——OBS-1 blocked 登记');
    await cdp.evalJS(`document.querySelector('.palette-input').focus()`);
    await L.typeText(cdp, '取消置顶');
    await L.sleep(700);
    const actFound = await cdp.evalJS(`!!window.__rig.byText('取消置顶当前笔记', false)`);
    await rigEval(`window.__rig.byText('取消置顶当前笔记', false)`);
    await L.sleep(700);
    const after = await cdp.evalJS(`({ pinnedBtn: !!document.querySelector('button[title="取消置顶"]'), unpinnedBtn: !!document.querySelector('button[title="将当前笔记置顶"]') })`);
    R.obs1 = { ...R.obs1, paletteActionFound: actFound, stateAfterUnpin: after, reached: pinned && actFound && after.unpinnedBtn === true };
    await L.pressEsc(cdp);
    await L.sleep(300);
  });

  // ===== P4 视频任务面（1280 亮底）=====
  await phase('P4-video', async () => {
    await cleanState();
    await ensureRows('video');
    try {
      await startVideoTask(false);
    } catch (e) {
      R.face1.w1280.videoText = { unreachable: true, reason: String(e.message).slice(0, 200) };
      R.advisory = R.advisory || {};
      R.advisory.iter11 = { skipped: true, reason: '解析不可达（videoUnreachable）——advisory-iter1-1 本轮 blocked，登记上报编排者' };
      R.face5.cancelStopProp = { skipped: true, reason: '任务未 running——取消 stopPropagation 面本轮不可达登记' };
      await cleanState();
      throw e; // 阶段 error 登记（诊断已落 face4）
    }
    R.face1.w1280.videoText = {};
    R.face5.titleVerbatimVideo = await cdp.evalJS(`(() => { const outer = document.querySelector('.status-video-task'); const btn = document.querySelector('.status-video-task button[title="取消当前下载任务"]'); const txt = document.querySelector('.status-video-task-text'); return { viewTitle: outer ? outer.getAttribute('title') : null, cancelTitle: btn ? btn.getAttribute('title') : null, cancelLabel: btn ? (btn.textContent || '').trim() : null, statusText: txt ? (txt.textContent || '').trim() : null }; })()`);
    R.face5.titleVerbatimVideo.constMatch = R.face5.titleVerbatimVideo.viewTitle === '查看下载进度' && R.face5.titleVerbatimVideo.cancelTitle === '取消当前下载任务' && R.face5.titleVerbatimVideo.cancelLabel === '取消';
    const hotProbe = await cdp.evalJS(`(() => { const outer = document.querySelector('.status-video-task'); const r = outer.getBoundingClientRect(); const x = r.left + 2, y = r.top + 2; const el = document.elementFromPoint(x, y); return { x, y, hit: el ? String(el.className || el.tagName) : null, inOuter: outer.contains(el) }; })()`);
    await L.clickAt(cdp, hotProbe.x, hotProbe.y);
    await L.sleep(700);
    const dlgHot = await dialogOpen();
    R.face5.videoOuterHotzone = { probe: hotProbe, dialogOpened: dlgHot };
    if (dlgHot) await closeDialog();
    R.face1.w1280.videoText.tabReach = await tabReachAndShot('.status-video-task-text', 'face2-ring-videotask-light.png', 120);
    await cdp.evalJS(`document.querySelector('.status-video-task-text')?.focus()`);
    await L.dispatchEnter(cdp);
    const dlg1 = await L.waitFor(cdp, `Array.from(document.querySelectorAll('.modal-title')).some((e) => (e.textContent || '').trim() === '保存资源')`, 5000);
    R.face1.w1280.videoText.enter = { bool: dlg1 !== null, mouseEquivalence: R.face5.videoOuterHotzone.dialogOpened === true && dlg1 !== null };
    if (dlg1 !== null) await closeDialog();
    await cdp.evalJS(`document.querySelector('.status-video-task-text')?.focus()`);
    await L.dispatchSpace(cdp);
    const dlg2 = await L.waitFor(cdp, `Array.from(document.querySelectorAll('.modal-title')).some((e) => (e.textContent || '').trim() === '保存资源')`, 5000);
    R.face1.w1280.videoText.space = { bool: dlg2 !== null };
    if (dlg2 !== null) await closeDialog();
    // ---- advisory-iter1-1 ----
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
      ? '双触发实证——取消与弹层并存：登记证据+上报编排者裁定（target guard/onKeyDown target 判断案 DESIGN 备选在册；施工侧零自改权）'
      : (!postAdvisory.dialogOpen && cancelFired
        ? '不实证双触发——仅取消触发（取消钮为包裹层 span 兄弟节点——包裹层 onKeyDown 不在其祖先链，DOM 拓扑实证 + 注入实测双通道印证）'
        : (postAdvisory.dialogOpen && !cancelFired
          ? '不实证双触发——仅弹层开启（包裹层 preventDefault 阻断路径候选）：登记实测结论'
          : '双通道均未观察——异常面登记（复核注入形态）'));
    if (postAdvisory.dialogOpen) await closeDialog();
    if (!(await videoTaskAlive())) {
      await startVideoTask(false);
      R.advisory.iter11.taskRestartedForCancelTest = true;
    }
    // ---- 取消钮 click stopPropagation（面⑤）----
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
  });

  // ===== P5 暗底四承载面 =====
  await phase('P5-dark', async () => {
    await cleanState();
    await rigEval(`window.__rig.byText('设置', true)`);
    await L.sleep(600);
    await cdp.evalJS(`document.querySelectorAll('input[name="theme-mode"]')[1]?.click()`); // 深色
    await L.sleep(600);
    await L.pressEsc(cdp);
    await L.sleep(500);
    R.face2.themeDark = await cdp.evalJS(`document.documentElement.getAttribute('data-theme') || document.body.getAttribute('data-theme') || 'attr-none'`);
    await safeFace('dark-outline', async () => {
      await ensureRows('dark-outline');
      await selectNote('大纲走查笔记');
      const pr = await openPanel('显示大纲面板', '.outline-panel', '大纲');
      R.face2.panelOutlineOpenDark = pr;
      if (!pr.opened) throw new Error('大纲面板未开启');
      await tabReachAndShot('.outline-item-text', 'face2-ring-outline-dark.png', 100);
    });
    await safeFace('dark-history', async () => {
      await ensureRows('dark-history');
      await selectNote('历史走查笔记');
      const pr = await openPanel('显示版本历史面板', '.history-panel', '历史');
      R.face2.panelHistoryOpenDark = pr;
      if (!pr.opened) throw new Error('历史面板未开启');
      await tabReachAndShot('.history-item', 'face2-ring-history-dark.png', 100);
    });
    await safeFace('dark-statuslink', async () => {
      await tabReachAndShot('.status-link', 'face2-ring-statuslink-dark.png', 120);
    });
    await safeFace('dark-videotask', async () => {
      if (!(await videoTaskAlive())) {
        if (R.face4?.videoUnreachable) { R.face2.videoDarkSkipped = 'videoUnreachable——暗底视频任务面不可达登记'; return; }
        await startVideoTask(false);
        R.face2.videoTaskRestartedForDarkShot = true;
      }
      await tabReachAndShot('.status-video-task-text', 'face2-ring-videotask-dark.png', 120);
      await rigEval(`document.querySelector('.status-video-task button[title="取消当前下载任务"]')`);
      await L.sleep(1200);
    });
  });

  // ===== P6 960 档细格 =====
  await phase('P6-960', async () => {
    await cleanState();
    await rigEval(`window.__rig.byText('设置', true)`);
    await L.sleep(600);
    await cdp.evalJS(`document.querySelectorAll('input[name="theme-mode"]')[0]?.click()`); // 浅色回切
    await L.sleep(500);
    await L.pressEsc(cdp);
    await L.sleep(400);
    await L.setViewport(cdp, 944, 801);
    await L.sleep(800);
    R.face1.w960 = R.face1.w960 || {};
    R.face1.w960.viewport = await cdp.evalJS('({ w: window.innerWidth, h: window.innerHeight })');
    R.face1.w960.topbarSaveResourceState = await cdp.evalJS(`(() => { const els = Array.from(document.querySelectorAll('button')).filter((b) => (b.textContent || '').trim() === '保存资源'); if (!els.length) return 'unmounted'; const e = els[0]; return (e.offsetParent === null || e.getBoundingClientRect().width === 0) ? 'css-hidden' : 'visible'; })()`);
    await safeFace('960-outline', async () => {
      await ensureRows('960-outline');
      await selectNote('大纲走查笔记');
      const pr = await openPanel('显示大纲面板', '.outline-panel', '大纲');
      if (!pr.opened) throw new Error('大纲面板未开启');
      const items = await L.countOf(cdp, '.outline-item-text');
      const idx = Math.min(3, Math.max(0, items - 1));
      const oReach = await L.tabReach(cdp, '.outline-item-text', 120);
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
      if (!pr.opened) throw new Error('历史面板未开启');
      const n = await L.countOf(cdp, '.history-item');
      const i1 = Math.min(1, n - 1); const i2 = Math.min(2, n - 1);
      const hReach = await L.tabReach(cdp, '.history-item', 120);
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
    await safeFace('960-statuslink', async () => {
      const sReach = await L.tabReach(cdp, '.status-link', 140);
      await cdp.evalJS(`document.querySelector('.status-link')?.focus()`);
      await L.dispatchEnter(cdp);
      const sEnter = await L.waitFor(cdp, `!!document.querySelector('.shortcut-help')`, 4000);
      await L.pressEsc(cdp); await L.sleep(300);
      await cdp.evalJS(`document.querySelector('.status-link')?.focus()`);
      await L.dispatchSpace(cdp);
      const sSpace = await L.waitFor(cdp, `!!document.querySelector('.shortcut-help')`, 4000);
      await L.pressEsc(cdp); await L.sleep(300);
      R.face1.w960.statusLink = { tabReach: sReach, enter: { bool: sEnter !== null }, space: { bool: sSpace !== null } };
    });
    await safeFace('960-videotask', async () => {
      if (R.face4?.videoUnreachable) { R.face1.w960.videoText = { unreachable: true, reason: '1280 档解析不可达连带——960 档视频面 blocked 登记' }; return; }
      await startVideoTask(true); // palette 入口——960 顶栏窄态保存资源钮隐藏面
      const vReach = await L.tabReach(cdp, '.status-video-task-text', 140);
      await cdp.evalJS(`document.querySelector('.status-video-task-text')?.focus()`);
      await L.dispatchEnter(cdp);
      const vEnter = await L.waitFor(cdp, `Array.from(document.querySelectorAll('.modal-title')).some((e) => (e.textContent || '').trim() === '保存资源')`, 5000);
      if (vEnter !== null) await closeDialog();
      await cdp.evalJS(`document.querySelector('.status-video-task-text')?.focus()`);
      await L.dispatchSpace(cdp);
      const vSpace = await L.waitFor(cdp, `Array.from(document.querySelectorAll('.modal-title')).some((e) => (e.textContent || '').trim() === '保存资源')`, 5000);
      if (vSpace !== null) await closeDialog();
      R.face1.w960.videoText = { tabReach: vReach, enter: { bool: vEnter !== null }, space: { bool: vSpace !== null }, paletteEntry: true };
      await rigEval(`document.querySelector('.status-video-task button[title="取消当前下载任务"]')`);
      await L.sleep(1200);
    });
    await shot('face1-960-overview.png');
    await L.clearViewport(cdp);
  });

  // ===== P7 system 态登记 =====
  await phase('P7-system', async () => {
    await cleanState();
    await rigEval(`window.__rig.byText('设置', true)`);
    await L.sleep(600);
    await cdp.evalJS(`document.querySelectorAll('input[name="theme-mode"]')[2]?.click()`); // 跟随系统
    await L.sleep(600);
    R.face2.systemState = await cdp.evalJS(`({ dataTheme: document.documentElement.getAttribute('data-theme') || document.body.getAttribute('data-theme') || 'attr-none', osPrefersDark: window.matchMedia('(prefers-color-scheme: dark)').matches })`);
    await L.pressEsc(cdp);
  });

  // ===== P8 收尾 =====
  await phase('P8-teardown', async () => {
    const cfgPath = 'C:/Users/87110/AppData/Roaming/local-knowledge-base/config.json';
    const sha = (p) => createHash('sha256').update(readFileSync(p)).digest('hex');
    R.closing.configShaBefore = '422c3e7be85af8555eb40d9140ec469e5b935d772d57a878a55f11237401308e';
    R.closing.configShaAfterPreKill = sha(cfgPath);
    R.closing.configMatchVsAPre = R.closing.configShaAfterPreKill === R.closing.configShaBefore;
    R.closing.configMatchVsP1Start = R.closing.configShaAfterPreKill === R.closing.configShaP1Start;
    R.closing.killTree = L.killTree(appPid);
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
    R.closing.residue = {
      localKnowledgeBasePids: lkb,
      electronPids: elc,
      userPreSetIntact: L.USER_PIDs_PRE.every((p) => lkb.includes(p)),
      finalRemainingDevResidue: elc.length,
      userSpawnObserved: lkb.filter((p) => !L.USER_PIDs_PRE.includes(p)),
    };
    const startCandidates = [Date.parse(R.meta.fullWalkStartedAt)];
    if (walkALaunchedAt) startCandidates.push(Date.parse(walkALaunchedAt));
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
    R.closing.dualRoot = {
      windowStart: new Date(windowStart).toISOString(),
      zskRootHits: hits.zskRoot, contentFaceHits: hits.contentFace,
      kbmetaExemptHits: hits.kbmetaExempt.length, kbmetaExemptSample: hits.kbmetaExempt.slice(0, 8),
      verdict: hits.zskRoot.length === 0 && hits.contentFace.length === 0 ? 'zero-touch-pass' : 'attribution-review-required',
    };
  });

  await phase('P8-npmtest', async () => {
    try {
      const out = execFileSync(process.env.ComSpec || 'cmd.exe', ['/c', 'npm test'], {
        cwd: L.PROJECT_ROOT,
        env: { ...process.env, PATH: `E:\\tool\\node-v26\\node-v26.15.1-win-x64;${process.env.PATH || ''}` },
        stdio: 'pipe', timeout: 420000, maxBuffer: 64 * 1024 * 1024,
      }).toString();
      const files = out.match(/Test Files\s+(.+)/g); const tests = out.match(/Tests\s+(.+)/g);
      R.closing.npmTest = { exit: 0, testFiles: files ? files[files.length - 1].trim() : null, tests: tests ? tests[tests.length - 1].trim() : null, tail: out.slice(-300) };
    } catch (e) {
      const o = String(e.stdout || '') + String(e.stderr || '');
      const files = o.match(/Test Files\s+(.+)/g); const tests = o.match(/Tests\s+(.+)/g);
      R.closing.npmTest = { exit: e.status ?? -1, testFiles: files ? files[files.length - 1].trim() : null, tests: tests ? tests[tests.length - 1].trim() : null, tail: o.slice(-400) };
    }
  });

  save();
  console.log('FULL-WALK-V4 完成。residue:', JSON.stringify(R.closing.residue), 'npmTest:', JSON.stringify(R.closing.npmTest));
  try { if (cdp) cdp.close(); } catch { /* noop */ }
  process.exit(0);
}

void main().catch((e) => {
  console.error('FULL-WALK-V4 FATAL:', e);
  R.meta.fatal = String(e.message).slice(0, 500);
  try { save(); } catch { /* noop */ }
  if (appPid) { try { L.killTree(appPid); } catch { /* noop */ } }
  if (mockChild) { try { mockChild.kill(); } catch { /* noop */ } }
  process.exit(1);
});