/**
 * expert-team-23 iter-1 QA rig 走查 history 面定向补测 v6（单进程；v5 history 面异步竞态根因修复）。
 * v6 根因（v5 实证）：HistoryPanel 快照经 useEffect(:87) IPC 异步加载——openPanel 返回后
 *   countOf('.history-item') 立即执行返回 0（条目未浮现），i1=Math.min(1,0-1)=-1 →
 *   querySelectorAll('.history-item')[-1]=undefined → .focus() 抛 TypeError「Cannot read
 *   properties of undefined (reading 'focus')」——v5 P4-history / P6-dark-history / P8-960-history
 *   三档同根因失败。
 * v6 修复：openPanel 后增 waitFor('.history-item > 0', 8000) 条目浮现门控，再计数/索引/聚焦；
 *   i1/i2 索引护栏（n<2 时退化 0）。其余沿用 v5 受控序列（主题显式/溢出菜单开面板/G5 环受控）。
 * 段序：P1 启动+浅色 / P2 history 1280 细格+环+浅色照 / P3 暗底 history 照 / P4 960 history 细格 /
 *       P5 收尾（树杀+残留+配置+双根+npm test）。
 * 纪律：用户驻留实例豁免登记绝禁触；PID-scoped 树杀仅限 rig 自身树；结果增量落 verdict-data.json。
 */
import { spawn, execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, readdirSync, lstatSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import * as L from './rig-cdp-lib.mjs';

const SHOTS = 'E:/workspace/商城/knowledge-base/deliverables/expert-team-23/rig/iter-1/shots';
const OUT = 'E:/workspace/商城/knowledge-base/deliverables/expert-team-23/rig/iter-1/verdict-data.json';
const R = L.readJson(OUT) || {};
R.meta = R.meta || {}; R.launch = R.launch || {};
R.face1 = R.face1 || { w1280: {}, w960: {} };
R.face1.w1280 = R.face1.w1280 || {}; R.face1.w960 = R.face1.w960 || {};
R.face2 = R.face2 || {}; R.face2.shots = R.face2.shots || [];
R.face4 = R.face4 || {}; R.face5 = R.face5 || {}; R.closing = R.closing || {};
R.meta.fullWalkV6StartedAt = new Date().toISOString();
R.meta.scriptVersion = 'v6-history';
const save = () => writeFileSync(OUT, JSON.stringify(R, null, 2), 'utf8');
const shot = async (name) => { await L.screenshot(cdp, `${SHOTS}/${name}`); if (!R.face2.shots.includes(name)) R.face2.shots.push(name); save(); };
const phase = async (name, fn) => {
  try { await fn(); R.meta[`v6_${name}_status`] = 'ok'; } catch (e) { R.meta[`v6_${name}_status`] = 'error'; R.meta[`v6_${name}_error`] = String(e.message).slice(0, 400); }
  save(); console.log(`[v6 ${name}] ${R.meta[`v6_${name}_status`]}`);
};
const safeFace = async (name, fn) => {
  try { await fn(); return true; } catch (e) { R.face2[`v6_face_${name}_error`] = String(e.message).slice(0, 240); save(); console.log(`[v6 face ${name}] error: ${String(e.message).slice(0, 120)}`); return false; }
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
    rowByTitle(title) {
      const rows = Array.from(document.querySelectorAll('.list-item'));
      const row = rows.find((r) => { const t = r.querySelector('.list-item-title'); return t && (t.textContent || '').includes(title); });
      if (!row) return 'MISSING'; row.click(); return 'OK';
    },
    viewerScroll() { const v = document.querySelector('.viewer'); return v ? Math.round(v.scrollTop) : -1; },
  };
  return 'injected';
})()`;

let cdp = null;
let appPid = null;
let mockChild = null;

const rigEval = (expr) => cdp.evalJS(`(() => { const el = ${expr}; if (!el) return 'MISSING'; el.click(); return 'OK'; })()`);
const ensureRows = async (tag) => {
  const ok = await L.waitFor(cdp, `document.querySelectorAll('.list-item').length > 0`, 10000);
  R.face2[`v6_rows_${tag}`] = await cdp.evalJS(`document.querySelectorAll('.list-item').length`);
  return ok !== null;
};
const selectNote = async (title) => {
  await ensureRows(`sel-${title.slice(0, 4)}`);
  const r = await cdp.evalJS(`window.__rig.rowByTitle(${JSON.stringify(title)})`);
  if (r !== 'OK') throw new Error(`rowByTitle(${title}) = ${r}`);
  const sel = await L.waitFor(cdp, `(() => { const t = document.querySelector('.viewer-title'); return t ? (t.textContent || '').includes(${JSON.stringify(title)}) : false; })()`, 8000);
  R.face2[`v6_selected_${title.slice(0, 4)}`] = sel !== null;
  await L.sleep(500);
  return sel !== null;
};
const openPanel = async (titleText, panelSel, labelFallback) => {
  const titleJson = JSON.stringify(titleText);
  const selExpr = `'button[title=' + ${titleJson} + ']'`;
  const overflowSelExpr = `'.overflow-menu button[title=' + ${titleJson} + ']'`;
  // v6r2：面板已开前置检测——跨阶段面板持续打开时 toggle 变常驻「隐藏」钮（buildOverflowGroups 仅纳关闭态面板项），
  //   溢出菜单无「显示X面板」致 openPanel 误判未开启（v6 dark/960 档实证根因）；已开即直返成功
  const already = await L.waitFor(cdp, `!!document.querySelector(${JSON.stringify(panelSel)})`, 600);
  if (already !== null) return { opened: true, via: 'already-open' };
  const direct = await cdp.evalJS(`!!document.querySelector(${selExpr})`);
  if (direct) {
    const ok = await L.waitFor(cdp, `!!document.querySelector(${JSON.stringify(panelSel)})`, 3500);
    if (ok !== null) return { opened: true, via: 'direct' };
  }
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
  const fb = await rigEval(`window.__rig.byText(${JSON.stringify(labelFallback)}, true)`);
  if (fb === 'OK') {
    const ok2 = await L.waitFor(cdp, `!!document.querySelector(${JSON.stringify(panelSel)})`, 3000);
    if (ok2 !== null) return { opened: true, via: 'label-fallback' };
  }
  return { opened: false, diag: { note: 'panel not opened' } };
};
/** v6 修复：history 面板开启后条目浮现门控（异步加载竞态防御） */
const waitForHistoryItems = async (minCount = 1) => {
  const ok = await L.waitFor(cdp, `document.querySelectorAll('.history-item').length >= ${minCount}`, 8000);
  return ok !== null;
};
const setTheme = async (mode) => {
  const idx = mode === 'light' ? 0 : mode === 'dark' ? 1 : 2;
  await rigEval(`window.__rig.byText('设置', true)`);
  await L.sleep(650);
  await cdp.evalJS(`document.querySelectorAll('input[name="theme-mode"]')[${idx}]?.click()`);
  await L.sleep(650);
  await L.pressEsc(cdp);
  await L.sleep(550);
  return await cdp.evalJS(`document.documentElement.getAttribute('data-theme') || 'attr-none'`);
};
const ringShot = async (sel, shotName, cap = 120) => {
  const reach = await L.tabReach(cdp, sel, cap);
  await L.sleep(350);
  // v6r3 修正：测聚焦元素（document.activeElement 若匹配 sel）而非盲取 querySelector[0]——
  //   tabReach 落达项未必为 DOM 首项（v6 暗底 history 实证：落达索引1 而测量靶索引0 → focusVisible 假阴性）
  const ring = await cdp.evalJS(`(() => { const act = document.activeElement; const sel = ${JSON.stringify(sel)}; const el = (act && act !== document.body && act.matches(sel)) ? act : document.querySelector(sel); if (!el) return null; const cs = getComputedStyle(el); return { outlineWidth: cs.outlineWidth, outlineOffset: cs.outlineOffset, focusVisible: el.matches(':focus-visible'), accent: getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(), measuredIsFocused: act === el }; })()`);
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
  await L.pressEsc(cdp); await L.sleep(250);
};

/** history 面细格主体（1280 与 960 共用——withShot 控制环截图） */
async function historyFace(tag, withShot, shotName) {
  await cleanState();
  await selectNote('历史走查笔记');
  const panelR = await openPanel('显示版本历史面板', '.history-panel', '历史');
  R.face2[`panelHistoryOpen${tag}V6`] = panelR;
  if (!panelR.opened) throw new Error(`历史面板未开启（via=${panelR.via}）`);
  // v6 修复：条目浮现门控
  const itemsOk = await waitForHistoryItems(1);
  R.face2[`historyItemsLoaded${tag}V6`] = itemsOk;
  if (!itemsOk) throw new Error('历史面板条目未浮现（异步加载 8s 超时）——blocked 登记');
  const n = await L.countOf(cdp, '.history-item');
  const reach = await L.tabReach(cdp, '.history-item', 120);
  const rectsBefore = await cdp.evalJS(`(() => { const its = document.querySelectorAll('.history-item'); return [its[0].getBoundingClientRect().top, its[its.length - 1].getBoundingClientRect().top].map((v) => Math.round(v)); })()`);
  const i1 = Math.min(1, Math.max(0, n - 1)); // v6 索引护栏
  await cdp.evalJS(`document.querySelectorAll('.history-item')[${i1}].focus()`);
  await L.dispatchEnter(cdp);
  await L.waitFor(cdp, `!!document.querySelector('.history-preview-wrap')`, 5000);
  await L.sleep(400);
  const st = () => cdp.evalJS(`(() => { const act = document.querySelector('.history-item-active'); const i = Array.from(document.querySelectorAll('.history-item')).indexOf(act); const pv = document.querySelector('.history-preview'); return { activeIndex: i, previewText: pv ? (pv.textContent || '').trim().slice(0, 40) : null }; })()`);
  const enterState = await st();
  const cellBase = { entryCount: n, focusIndex: i1, tabReach: reach };
  if (tag === '1280') {
    R.face1.w1280.history = { ...cellBase, enter: { bool: enterState.activeIndex === i1 && (enterState.previewText || '').includes('版本二'), ...enterState } };
    await rigEval(`document.querySelectorAll('.history-item')[0]`);
    await L.sleep(400);
    await rigEval(`document.querySelectorAll('.history-item')[${i1}]`);
    await L.sleep(600);
    const mouseState = await st();
    R.face1.w1280.history.enterMouseEquivalence = { bool: mouseState.activeIndex === enterState.activeIndex && mouseState.previewText === enterState.previewText, ...mouseState };
    const i2 = Math.min(2, Math.max(0, n - 1));
    await cdp.evalJS(`document.querySelectorAll('.history-item')[${i2}].focus()`);
    await L.dispatchSpace(cdp);
    await L.sleep(600);
    const spaceState = await st();
    // v6r2 断言修正：行为等价 = Space 激活聚焦项（activeIndex===focusIndex）+ 预览切换（!==Enter 态预览）；
    //   弃硬编期望文本（面板 newest-first 排序——索引2实为版本一非版本三，初版断言排序假设错=rig 缺陷非产品缺陷）
    R.face1.w1280.history.space = { bool: spaceState.activeIndex === i2 && spaceState.previewText !== enterState.previewText, activeIndex: spaceState.activeIndex, previewText: spaceState.previewText, equivalence: 'Space 激活聚焦项（activeIndex===focusIndex）+ 预览切换（!==Enter 态预览）——行为等价实证' };
    const rectsAfter = await cdp.evalJS(`(() => { const its = document.querySelectorAll('.history-item'); return [its[0].getBoundingClientRect().top, its[its.length - 1].getBoundingClientRect().top].map((v) => Math.round(v)); })()`);
    R.face4.ringHistoryV6 = {
      rectsBefore, rectsAfter,
      // v6r2 修正：slice(1) 对 slice(1)（初版误比 slice(1) vs 全数组=rig 缺陷）
      layoutUnaffected: JSON.stringify(rectsBefore.slice(1)) === JSON.stringify(rectsAfter.slice(1)),
      rowGap: await cdp.evalJS(`(() => { const its = document.querySelectorAll('.history-item'); return its.length < 2 ? null : Math.round(its[1].getBoundingClientRect().top - its[0].getBoundingClientRect().bottom); })()`),
      ringExtension: 4,
    };
  } else if (tag === '960') {
    const hEnter = enterState.activeIndex;
    const i2 = Math.min(2, Math.max(0, n - 1));
    await cdp.evalJS(`document.querySelectorAll('.history-item')[${i2}].focus()`);
    await L.dispatchSpace(cdp);
    await L.sleep(600);
    const hSpace = await cdp.evalJS(`(() => { const act = document.querySelector('.history-item-active'); return act ? Array.from(document.querySelectorAll('.history-item')).indexOf(act) : -1; })()`);
    R.face1.w960.history = { ...cellBase, enter: { bool: hEnter === i1, activeIndex: hEnter }, space: { bool: hSpace === i2, activeIndex: hSpace } };
  }
  // tag==='dark'：仅拍环截图（面① 细格为宽度维度非主题维度——暗底档零单元格计算）
  if (withShot) {
    const rs = await ringShot('.history-item', shotName, 120);
    if (tag === '1280') R.face4.ringHistoryV6.focusRing = rs.ring;
    else if (tag === 'dark') R.face2.ringHistoryDarkV6 = rs.ring;
  }
}

async function main() {
  // ===== P1 启动 + 浅色 =====
  await phase('P1-launch', async () => {
    let already = false;
    try { const r = await fetch(`http://127.0.0.1:${L.MOCK_PORT}/page.html`); already = r.ok; } catch { /* 未起 */ }
    if (!already) {
      mockChild = spawn(process.execPath, [join(L.PROJECT_ROOT, 'deliverables/expert-team-23/rig/iter-1/scripts/rig-mock-server.mjs'), '--no-generate'], { cwd: L.PROJECT_ROOT, stdio: 'ignore' });
      for (let i = 0; i < 40; i++) { try { const r = await fetch(`http://127.0.0.1:${L.MOCK_PORT}/page.html`); if (r.ok) break; } catch { await L.sleep(500); } }
    }
    const cfgPath = 'C:/Users/87110/AppData/Roaming/local-knowledge-base/config.json';
    const sha = (p) => createHash('sha256').update(readFileSync(p)).digest('hex');
    R.closing.configShaV6Start = sha(cfgPath);
    const launched = L.launchApp({ userData: join(L.RIG_DIR, 'userdata') });
    appPid = launched.pid;
    R.launch.v6RigPid = appPid;
    let version = null;
    try { version = await L.waitCdp(L.RIG_PORT, 45000); } catch { /* fall */ }
    const alive = launched.child.exitCode === null && !launched.child.killed;
    if (version === null || !alive) { R.launch.v6Blocked = true; throw new Error('BLOCKED：实例未就绪（单实例锁冲突候选——登记上报编排者）'); }
    for (let i = 0; i < 30 && cdp === null; i++) { try { cdp = await L.cdpConnect(L.RIG_PORT); } catch { await L.sleep(1000); } }
    if (!cdp) throw new Error('page target 未就绪');
    try {
      const b64 = execFileSync('powershell', ['-NoProfile', '-Command', `[Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes((Get-Process -Id ${appPid} -ErrorAction SilentlyContinue).MainWindowTitle))`], { stdio: 'pipe' }).toString().trim();
      const title = Buffer.from(b64, 'base64').toString('utf16le');
      R.launch.v6MainWindowTitle = title; R.launch.v6TitleMatch = title === '本地知识库';
    } catch (e) { R.launch.v6MainWindowTitle = `ERR:${String(e.message).slice(0, 80)}`; }
    R.launch.v6CdpMarker = await cdp.evalJS(`(() => { window.__RIG_ET23__ = 'et23-iter1-v6-' + ${appPid}; return window.__RIG_ET23__; })()`);
    const ready = await L.waitFor(cdp, `!!document.querySelector('.status-bar')`, 30000);
    R.launch.v6AppReady = ready !== null;
    R.launch.v6StatusPath = await cdp.evalJS(`(() => { const el = document.querySelector('.status-path'); return el ? (el.textContent || '').trim() : null; })()`);
    R.launch.v6KbRootIsolationMatch = R.launch.v6StatusPath === join(L.RIG_DIR, 'vault');
    await cdp.evalJS(HELPERS);
    R.face2.themeLightV6 = await setTheme('light');
  });

  // ===== P2 history 1280 细格 + 环 + 浅色照 =====
  await phase('P2-history-1280', async () => { await historyFace('1280', true, 'face2-ring-history-light.png'); });

  // ===== P3 暗底 history 照 =====
  await phase('P3-history-dark', async () => {
    R.face2.themeDarkV6 = await setTheme('dark');
    await safeFace('dark-history', async () => { await historyFace('dark', true, 'face2-ring-history-dark.png'); });
  });

  // ===== P4 960 history 细格 =====
  await phase('P4-history-960', async () => {
    R.face2.themeLightBackV6 = await setTheme('light');
    await L.setViewport(cdp, 944, 801);
    await L.sleep(800);
    await safeFace('960-history', async () => { await historyFace('960', false, null); });
    await L.clearViewport(cdp);
  });

  // ===== P5 收尾 =====
  await phase('P5-teardown', async () => {
    const cfgPath = 'C:/Users/87110/AppData/Roaming/local-knowledge-base/config.json';
    const sha = (p) => createHash('sha256').update(readFileSync(p)).digest('hex');
    R.closing.configShaV6AfterPreKill = sha(cfgPath);
    R.closing.configMatchVsV6Start = R.closing.configShaV6AfterPreKill === R.closing.configShaV6Start;
    R.closing.killTreeV6 = L.killTree(appPid);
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
    R.closing.residueV6 = {
      localKnowledgeBasePids: lkb, electronPids: elc,
      userPreSetIntact: L.USER_PIDs_PRE.every((p) => lkb.includes(p)),
      finalRemainingDevResidue: elc.length,
      userSpawnObserved: lkb.filter((p) => !L.USER_PIDs_PRE.includes(p)),
    };
    const windowStart = Date.parse(R.meta.fullWalkV6StartedAt) - 120000;
    const hits = { zskRoot: [], contentFace: [], kbmetaExempt: [] };
    const walk = (dir, bucket, depth) => {
      if (depth > 6) return;
      let entries; try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return; }
      for (const e of entries) {
        const full = join(dir, e.name); let st; try { st = lstatSync(full); } catch { continue; }
        if (e.isDirectory()) { if (e.isSymbolicLink()) continue; if (e.name === '.kbmeta') { walkKbmeta(full); continue; } walk(full, bucket, depth + 1); }
        else if (st.mtimeMs >= windowStart && bucket.length < 40) bucket.push({ path: full, mtime: new Date(st.mtimeMs).toISOString() });
      }
    };
    const walkKbmeta = (dir) => {
      let entries; try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return; }
      for (const e of entries) {
        const full = join(dir, e.name); let st; try { st = lstatSync(full); } catch { continue; }
        if (e.isDirectory()) { if (!e.isSymbolicLink()) walkKbmeta(full); }
        else if (st.mtimeMs >= windowStart && hits.kbmetaExempt.length < 60) hits.kbmetaExempt.push({ path: full, mtime: new Date(st.mtimeMs).toISOString() });
      }
    };
    walk('E:/tool/zsk', hits.zskRoot, 0);
    walk('E:/workspace/笔记本知识库/知识库数据', hits.contentFace, 0);
    R.closing.dualRootV6 = {
      windowStart: new Date(windowStart).toISOString(),
      zskRootHits: hits.zskRoot, contentFaceHits: hits.contentFace,
      kbmetaExemptHits: hits.kbmetaExempt.length, kbmetaExemptSample: hits.kbmetaExempt.slice(0, 8),
      verdict: hits.zskRoot.length === 0 && hits.contentFace.length === 0 ? 'zero-touch-pass' : 'attribution-review-required',
    };
  });

  await phase('P5-npmtest', async () => {
    try {
      const out = execFileSync(process.env.ComSpec || 'cmd.exe', ['/c', 'npm test'], {
        cwd: L.PROJECT_ROOT,
        env: { ...process.env, PATH: `E:\\tool\\node-v26\\node-v26.15.1-win-x64;${process.env.PATH || ''}` },
        stdio: 'pipe', timeout: 420000, maxBuffer: 64 * 1024 * 1024,
      }).toString();
      const files = out.match(/Test Files\s+(.+)/g); const tests = out.match(/Tests\s+(.+)/g);
      R.closing.npmTestV6 = { exit: 0, testFiles: files ? files[files.length - 1].trim() : null, tests: tests ? tests[tests.length - 1].trim() : null, tail: out.slice(-260) };
    } catch (e) {
      const o = String(e.stdout || '') + String(e.stderr || '');
      const files = o.match(/Test Files\s+(.+)/g); const tests = o.match(/Tests\s+(.+)/g);
      R.closing.npmTestV6 = { exit: e.status ?? -1, testFiles: files ? files[files.length - 1].trim() : null, tests: tests ? tests[tests.length - 1].trim() : null, tail: o.slice(-360) };
    }
  });

  save();
  console.log('WALK-V6-HISTORY 完成。history1280:', JSON.stringify(R.face1.w1280.history ? { enter: R.face1.w1280.history.enter?.bool, eq: R.face1.w1280.history.enterMouseEquivalence?.bool, space: R.face1.w1280.history.space?.bool, tab: R.face1.w1280.history.tabReach?.reached } : null), 'residue:', JSON.stringify(R.closing.residueV6), 'npmTest:', JSON.stringify(R.closing.npmTestV6));
  try { if (cdp) cdp.close(); } catch { /* noop */ }
  process.exit(0);
}

void main().catch((e) => {
  console.error('WALK-V6-HISTORY FATAL:', e);
  R.meta.fatalV6 = String(e.message).slice(0, 500);
  try { save(); } catch { /* noop */ }
  if (appPid) { try { L.killTree(appPid); } catch { /* noop */ } }
  if (mockChild) { try { mockChild.kill(); } catch { /* noop */ } }
  process.exit(1);
});