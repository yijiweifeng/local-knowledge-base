/**
 * expert-team-23 iter-2 B1 微迭代施工轮——改后标定主脚本（[H-1] 三步标定第三步 GUI 实测面；
 * 产物 = 对照截图明暗承载 + verdict-data-b1.json 结构化实测值）。
 * rig-iter2-walk.mjs harness 模式全量承用：隔离 userData kb-rig-et23-iter2b1 + CDP 独立端口 9226 +
 * 归属三证（marker/窗口标题 base64-UTF16/status-path vault）+ 设置弹层 radio 真实机制驱动 +
 * 截图 fromSurface:false + PID-scoped 树杀严禁 /IM + 用户驻留实例禁杀共存。
 *
 * 测量面（B1 改后标定）：
 * ① 三档 computed h1 font-size 实测（期望 1.45em × reader 三档 = 20.3/21.75/23.2px ±0.05 容差）
 * ② viewer-title 22px 三档恒定实测（倒挂收敛对照基线）
 * ③ 倒挂解除判定：compact/默认档 h1 < viewer-title 成立；大档残余 +1.2px 按 audit-iter2.md §三登记卡在册
 * ④ 邻接零触旁证：h2 1.35em / h3 1.15em / body 基值三档不变（em 基口径 = §8.7 坑 C 承用——em 以自身字号为基）
 * ⑤ 暗档正交旁证：dark/medium h1 = light/medium h1（字号链与主题正交）+ 明暗对照截图各一承载
 *
 * 进程纪律：启动前 electron 残留预检（rig 轮残留先 PID-scoped 树杀再重跑——§8.7 坑 D 单实例锁）；
 * 用户实例（LocalKnowledgeBase.exe）绝禁杀绝禁注入；收尾树杀净 + 用户 PID 完好 + config SHA 前后全等。
 */
import { execFileSync } from 'node:child_process';
import { readdirSync, statSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import * as L from '../../iter-1/scripts/rig-cdp-lib.mjs';

const RIG_DIR2B1 = 'C:/Users/87110/AppData/Local/Temp/kb-rig-et23-iter2b1';
const PORT = 9226;
const SHOTS = 'E:/workspace/商城/knowledge-base/deliverables/expert-team-23/rig/iter-2-b1/shots';
const VERDICT = 'E:/workspace/商城/knowledge-base/deliverables/expert-team-23/rig/iter-2-b1/verdict-data-b1.json';
const USER_CONFIG = 'C:/Users/87110/AppData/Roaming/local-knowledge-base/config.json';
const REAL_ROOTS = ['E:/tool/zsk', 'E:/workspace/笔记本知识库/知识库数据'];
const LONG_SAMPLE = '排印走查长文样本';
const TOL = 0.05; // px 浮点容差
const BASE = { compact: 14, medium: 15, large: 16 }; // reader 三档基值（:205-207 零触红线）
const EXPECT_H1 = { compact: 20.3, medium: 21.75, large: 23.2 }; // 1.45em × 三档（B1 登记卡换算面）

const R = {
  round: 'iter-2 B1 微迭代施工轮——改后标定（[H-1] 三步标定第三步）',
  date: new Date().toISOString(),
  meta: { port: PORT, userData: join(RIG_DIR2B1, 'userdata'), rigDir: RIG_DIR2B1, expectH1: EXPECT_H1, tol: TOL },
  attribution: {},
  userInstancesPre: [],
  electronResiduePre: [],
  configSha: {},
  tiers: [],
  darkOrthogonality: null,
  summary: null,
  residue: null,
  blocked: [],
};

function save() { writeFileSync(VERDICT, JSON.stringify(R, null, 2), 'utf8'); }
function ps(cmd) {
  const buf = execFileSync('powershell', ['-NoProfile', '-Command', `[Console]::OutputEncoding=[Text.Encoding]::UTF8; ${cmd}`], { stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 10 * 1024 * 1024 });
  return buf.toString('utf8').trim();
}
function pidsOf(name) {
  try {
    const out = ps(`Get-Process -Name ${name} -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Id`);
    return out ? out.split(/\r?\n/).map((s) => s.trim()).filter(Boolean).map(Number) : [];
  } catch { return []; }
}
function userPids() { return pidsOf('LocalKnowledgeBase'); }
function configSha() {
  try { return execFileSync('sha256sum', [USER_CONFIG], { stdio: ['ignore', 'pipe', 'pipe'] }).toString().split(' ')[0]; } catch { return null; }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function normPx(v) {
  if (v == null) return null;
  const n = parseFloat(v);
  return Number.isFinite(n) ? +n.toFixed(2) : v;
}
function cmpVal(theo, act) {
  if (theo == null || act == null) return 'N/A';
  const tn = parseFloat(theo);
  const an = parseFloat(act);
  if (Number.isFinite(tn) && Number.isFinite(an)) return Math.abs(tn - an) <= TOL ? 'MATCH' : `DRIFT(${theo} vs ${act})`;
  return String(theo) === String(act) ? 'MATCH' : `DRIFT(${theo} vs ${act})`;
}

/** 设置弹层开合 + radio 驱动（iter-1 G3 口径承用——显式控制勿依赖系统状态；setRadio 已选态直返 + disabled 重试） */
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
    await sleep(500);
  }
  return false;
}
async function openNote(cdp, title) {
  const r = await cdp.evalJS(`(() => { const rows = [...document.querySelectorAll('.list-item')]; const row = rows.find(x => (x.querySelector('.list-item-title')?.textContent || '').includes(${JSON.stringify(title)})); if (!row) return 'MISSING'; row.click(); return 'OK'; })()`);
  if (r !== 'OK') return false;
  return !!(await L.waitFor(cdp, `(() => { const t = document.querySelector('.viewer-title'); return t && t.textContent.includes(${JSON.stringify(title)}); })()`, 10000));
}

/** 单组合测量（h1 主靶 + 邻接零触旁证 + viewer-title 对照基线） */
async function measureTier(cdp, size) {
  const row = { size, dataTheme: null, dataFontSize: null, computed: {}, theory: {}, theoryCheck: {}, b1: null };
  row.dataTheme = await cdp.evalJS(`document.documentElement.getAttribute('data-theme')`);
  row.dataFontSize = await cdp.evalJS(`document.documentElement.getAttribute('data-font-size')`);
  const base = BASE[size];
  const h1fs = 1.45 * base; // em 基口径（§8.7 坑 C）：h1 自身字号 = 1.45 × reader 基值
  const sel = {
    h1: ['.markdown-body h1', ['fontSize', 'lineHeight', 'marginTop', 'marginBottom', 'fontWeight']],
    h2: ['.markdown-body h2', ['fontSize']],
    h3: ['.markdown-body h3', ['fontSize']],
    body: ['.markdown-body', ['fontSize']],
    viewerTitle: ['.viewer-title', ['fontSize', 'fontWeight']],
  };
  for (const [key, [s, props]] of Object.entries(sel)) {
    row.computed[key] = {};
    for (const p of props) row.computed[key][p] = normPx(await L.computedOf(cdp, s, p).catch(() => null));
  }
  const px = (n) => `${+n.toFixed(2)}px`;
  row.theory = {
    h1: { fontSize: px(h1fs), lineHeight: px(1.4 * h1fs), marginTop: '0px', marginBottom: px(0.6 * h1fs), fontWeight: '650' },
    h2: { fontSize: px(1.35 * base) },
    h3: { fontSize: px(1.15 * base) },
    body: { fontSize: px(base) },
    viewerTitle: { fontSize: '22px', fontWeight: '650' },
  };
  for (const [key, props] of Object.entries(row.theory)) {
    for (const [p, tv] of Object.entries(props)) {
      if (row.computed[key] && row.computed[key][p] !== undefined) row.theoryCheck[`${key}.${p}`] = cmpVal(tv, row.computed[key][p]);
    }
  }
  const driftKeys = Object.entries(row.theoryCheck).filter(([, v]) => v !== 'MATCH').map(([k]) => k);
  row.theoryDriftCount = driftKeys.length;
  row.theoryDriftKeys = driftKeys;
  // B1 判定面：viewer-title 22 对照基线 + 倒挂解除（h1 < vt）+ delta 实测
  const vt = parseFloat(row.computed.viewerTitle?.fontSize);
  const h1 = parseFloat(row.computed.h1?.fontSize);
  row.b1 = {
    viewerTitlePx: vt,
    h1Px: h1,
    expectH1: EXPECT_H1[size],
    nominalOk: Math.abs(h1 - EXPECT_H1[size]) <= TOL && Math.abs(vt - 22) <= TOL,
    inversionResolved: h1 < vt,
    deltaPx: +(h1 - vt).toFixed(2),
  };
  return row;
}

async function main() {
  mkdirSync(SHOTS, { recursive: true });
  // ---- Phase 0 预检（用户实例豁免面 + electron 残留预检——§8.7 坑 D 单实例锁先树杀再重跑）----
  R.userInstancesPre = userPids();
  const electronPre = pidsOf('electron');
  R.electronResiduePre = electronPre;
  for (const p of electronPre) { L.killTree(p); console.log('[P0] 预检 electron 残留树杀 pid =', p); }
  if (electronPre.length) await sleep(1500);
  R.configSha.pre = configSha();
  R.meta.t0 = Date.now();
  save();
  console.log('[P0] 用户实例 PID（豁免面，绝禁杀）:', R.userInstancesPre.join(','), '| electron 残留:', electronPre.length, '| config SHA pre:', R.configSha.pre);

  // ---- Phase 1 启动 rig（隔离 userData + CDP 独立端口 9226）----
  const { child, pid } = L.launchApp({ userData: join(RIG_DIR2B1, 'userdata'), port: PORT });
  R.meta.rigPid = pid;
  save();
  console.log('[P1] rig 启动 pid =', pid);
  const ver = await L.waitCdp(PORT, 45000);
  console.log('[P1] CDP 就绪:', ver?.Browser);

  // ---- Phase 2 归属三证（注入前确认——防误操作用户真实库）----
  R.attribution.cdpMarker = await cdpMarkerSet(pid);
  await sleep(2500); // 主窗口浮现
  R.attribution.windowTitle = readWindowTitle(pid);
  const cdp = await L.cdpConnect(PORT);
  R.attribution.statusPath = await cdp.evalJS(`(() => { const el = document.querySelector('.status-path'); return el ? (el.textContent || '').trim() : null; })()`);
  R.attribution.vaultExpected = join(RIG_DIR2B1, 'vault');
  R.attribution.windowTitleOk = (R.attribution.windowTitle || '').includes('本地知识库');
  R.attribution.statusPathOk = !!(R.attribution.statusPath || '').replace(/\\/g, '/').includes('kb-rig-et23-iter2b1/vault');
  save();
  console.log('[P2] 三证:', JSON.stringify({ marker: R.attribution.cdpMarker, title: R.attribution.windowTitle, titleOk: R.attribution.windowTitleOk, statusPath: R.attribution.statusPath, statusPathOk: R.attribution.statusPathOk }));
  if (!R.attribution.windowTitleOk || !R.attribution.statusPathOk) {
    R.blocked.push('归属三证未全过——禁继续注入（防误操作用户真实库）');
    save();
    try { cdp.close(); } catch { /* noop */ }
    L.killTree(pid);
    throw new Error('attribution failed');
  }

  // ---- Phase 3 主题受控（G3 显式控制——light 为测量底）+ 打开长文样本 ----
  if (!(await openSettings(cdp))) { R.blocked.push('设置弹层打开失败（主题受控）'); }
  else {
    await setRadio(cdp, 'theme-mode', 0, 'data-theme', 'light');
    if (!(await closeSettings(cdp))) R.blocked.push('设置弹层关闭失败（主题受控）');
  }
  const noteOk = await openNote(cdp, LONG_SAMPLE);
  if (!noteOk) { R.blocked.push('长文样本笔记打开失败'); save(); try { cdp.close(); } catch { /* noop */ } L.killTree(pid); throw new Error('open note failed'); }
  await L.waitFor(cdp, `!!document.querySelector('.markdown-body h1')`, 10000);
  console.log('[P3] 长文样本笔记已打开（light 测量底）');

  // ---- Phase 4a 三档实测（compact/medium/large——light 底）----
  const combos = [['compact', 0], ['medium', 1], ['large', 2]];
  for (const [size, fsIdx] of combos) {
    if (!(await openSettings(cdp))) { R.blocked.push(`设置弹层打开失败 ${size}`); save(); continue; }
    const fOk = await setRadio(cdp, 'reading-font-size', fsIdx, 'data-font-size', size);
    if (!(await closeSettings(cdp))) R.blocked.push(`设置弹层关闭失败 ${size}`);
    await sleep(700); // 渲染稳定（iter-1 批4 坑④主题切换应用延迟坑防承用）
    const row = await measureTier(cdp, size);
    row.radioOk = { fontSize: fOk };
    if (size === 'medium') {
      const shot = join(SHOTS, 'b1-light-medium.png');
      await L.screenshot(cdp, shot);
      row.screenshot = shot;
    }
    R.tiers.push(row);
    save();
    console.log(`[P4a] ${size}: h1=${row.b1.h1Px}px（期望 ${EXPECT_H1[size]}）vt=${row.b1.viewerTitlePx}px 倒挂解除=${row.b1.inversionResolved} delta=${row.b1.deltaPx} drift=${row.theoryDriftCount} ${row.screenshot || ''}`);
  }

  // ---- Phase 4b 暗档正交旁证 + 暗底对照截图（medium 档——明暗各一承载）----
  {
    if (await openSettings(cdp)) {
      await setRadio(cdp, 'theme-mode', 1, 'data-theme', 'dark');
      await setRadio(cdp, 'reading-font-size', 1, 'data-font-size', 'medium');
      if (!(await closeSettings(cdp))) R.blocked.push('设置弹层关闭失败（暗档）');
    } else {
      R.blocked.push('设置弹层打开失败（暗档）');
    }
    await sleep(700);
    const darkRow = await measureTier(cdp, 'medium');
    darkRow.label = 'dark/medium（正交旁证）';
    const shot = join(SHOTS, 'b1-dark-medium.png');
    await L.screenshot(cdp, shot);
    darkRow.screenshot = shot;
    R.tiers.push(darkRow);
    const lightMedium = R.tiers.find((t) => t.size === 'medium' && t.dataTheme === 'light');
    R.darkOrthogonality = {
      darkH1: darkRow.b1.h1Px,
      lightH1: lightMedium ? lightMedium.b1.h1Px : null,
      equal: lightMedium ? Math.abs(darkRow.b1.h1Px - lightMedium.b1.h1Px) <= TOL : null,
      darkDataTheme: darkRow.dataTheme,
      darkDataFontSize: darkRow.dataFontSize,
    };
    save();
    console.log(`[P4b] dark/medium: h1=${darkRow.b1.h1Px}px vt=${darkRow.b1.viewerTitlePx}px 正交=${JSON.stringify(R.darkOrthogonality.equal)} shot=${shot.split('/').pop()}`);
  }

  // ---- 汇总判定 ----
  const lightTiers = R.tiers.filter((t) => t.dataTheme === 'light' && ['compact', 'medium', 'large'].includes(t.size));
  const nominalConfirmedB1 = lightTiers.length === 3 && lightTiers.every((t) => t.b1.nominalOk);
  const inv = Object.fromEntries(lightTiers.map((t) => [t.size, t.b1.inversionResolved]));
  const largeRow = lightTiers.find((t) => t.size === 'large');
  const driftTotal = R.tiers.reduce((a, t) => a + (t.theoryDriftCount || 0), 0);
  R.summary = {
    nominalConfirmedB1,
    inversionResolved: inv,
    inversionResolvedCompactDefault: inv.compact === true && inv.medium === true,
    largeResidualPx: largeRow ? largeRow.b1.deltaPx : null,
    largeResidualRegistered: '大档残余 1.2px 按 audit-iter2.md §三登记卡在册——零越权补偿（编排者裁定）',
    adjacentZeroTouch: lightTiers.every((t) => t.theoryCheck['h2.fontSize'] === 'MATCH' && t.theoryCheck['h3.fontSize'] === 'MATCH' && t.theoryCheck['body.fontSize'] === 'MATCH'),
    theoryDriftTotal: driftTotal,
    viewerTitleConstant22: lightTiers.every((t) => Math.abs(t.b1.viewerTitlePx - 22) <= TOL),
  };
  save();
  console.log('[汇总]', JSON.stringify(R.summary));

  // ---- Phase 5 收尾（PID-scoped 树杀——严禁 /IM；用户实例绝禁杀）----
  try { cdp.close(); } catch { /* noop */ }
  L.killTree(pid);
  await sleep(1800);
  R.residue = {
    electronRemaining: pidsOf('electron').length,
    userPidsPost: userPids(),
    userPreSetIntact: R.userInstancesPre.every((p) => userPids().includes(p)),
  };
  R.configSha.post = configSha();
  R.configSha.match = R.configSha.pre === R.configSha.post;
  R.dualRoot = dualRootScan(R.meta.t0 - 5000);
  save();
  console.log('[P5] 收尾:', JSON.stringify({ residue: R.residue, configMatch: R.configSha.match, dualRootZeroTouch: R.dualRoot.zeroTouchPass }));
}

async function cdpMarkerSet(pid) {
  try {
    const c = await L.cdpConnect(PORT);
    const v = await c.evalJS(`window.__RIG_ET23_B1__ = 'et23-iter2b1-${pid}'; window.__RIG_ET23_B1__`);
    try { c.close(); } catch { /* noop */ }
    return v;
  } catch (e) { return `MARKER-FAIL: ${String(e).slice(0, 120)}`; }
}
function readWindowTitle(pid) {
  try { return ps(`(Get-Process -Id ${pid} -ErrorAction SilentlyContinue).MainWindowTitle`); } catch { return null; }
}

/** 双根扫描（mtime-in-window；.kbmeta 剥除豁免——计数登记不算命中） */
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