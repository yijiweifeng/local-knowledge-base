/**
 * expert-team-23 iter-2 QA rig 门禁轮主走查脚本（零施工权——只测不改；产物 = 截图 +
 * verdict-data.json 结构化数据）。iter-1 rig-cdp-lib.mjs 方法论承用（CDP 驱动/截图
 * fromSurface:false/键盘三元组/PID-scoped 树杀）+ iter-1 八轮根因链注入（RC1 UUID 种子/
 * RC3 computedOf 括号记法/G3 setTheme 显式控制/v6 异步竞态 waitFor/ringShot 测量靶）。
 *
 * 范围权威 = test-ledger §4.3（iter-2 专项四面）：
 * ① 六组合截图（reader 三档 × 明暗双底——长文样本覆盖台账 17 行集全族）
 * ② B1 实证面（viewer-title 22px vs 正文 h1 1.65em×三档——层级违和视觉判定；rig 只测不改）
 * ③ 零几何触声明面（computed 实测 vs 台账理论值对账 + 截图目检）
 * ④ OBS-1 搭车复测（prd §8.1 置顶动作面回归——iter-1 reached 口径在位）
 * ⑤ 双根终审（E:/tool/zsk + 知识库数据——剥 .kbmeta 豁免；rig 窗内零新增写入）
 *
 * 纪律：用户实例禁杀（PID-scoped 树杀仅限 rig 自身）；归属三证注入前确认；隔离 userData；
 * 单实例锁冲突 → blocked 登记上报禁假绿。
 */
import { execFileSync } from 'node:child_process';
import { readdirSync, statSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import * as L from '../../iter-1/scripts/rig-cdp-lib.mjs';

const RIG_DIR2 = 'C:/Users/87110/AppData/Local/Temp/kb-rig-et23-iter2';
const PORT = 9225;
const SHOTS = 'E:/workspace/商城/knowledge-base/deliverables/expert-team-23/rig/iter-2/shots';
const VERDICT = 'E:/workspace/商城/knowledge-base/deliverables/expert-team-23/rig/iter-2/verdict-data.json';
const USER_CONFIG = 'C:/Users/87110/AppData/Roaming/local-knowledge-base/config.json';
const REAL_ROOTS = ['E:/tool/zsk', 'E:/workspace/笔记本知识库/知识库数据'];
const LONG_SAMPLE = '排印走查长文样本';
const PIN_NOTE = '置顶走查笔记';
const TOL = 0.05; // px 浮点容差

const R = {
  round: 'iter-2 QA rig 门禁轮',
  date: new Date().toISOString(),
  meta: { port: PORT, userData: join(RIG_DIR2, 'userdata'), rigDir: RIG_DIR2 },
  attribution: {},
  userInstancesPre: [],
  configSha: {},
  sixCombinations: [],
  b1Finding: null,
  obs1: null,
  dualRoot: null,
  residue: null,
  advisory: {},
  blocked: [],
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

// ---- 六组合 computed 测量面（台账 17 行族主值——audit-iter2.md §二）----
const MEASURE = [
  ['body', '.markdown-body', ['fontSize', 'lineHeight']],
  ['h1', '.markdown-body h1', ['fontSize', 'lineHeight', 'fontWeight', 'letterSpacing', 'marginTop', 'marginBottom']],
  ['h2', '.markdown-body h2', ['fontSize', 'paddingBottom', 'borderBottomWidth']],
  ['h3', '.markdown-body h3', ['fontSize']],
  ['h4', '.markdown-body h4', ['fontSize']],
  ['h5', '.markdown-body h5', ['fontSize']],
  ['h6', '.markdown-body h6', ['fontSize']],
  ['p', '.markdown-body p', ['marginTop', 'marginBottom', 'lineHeight']],
  ['ul', '.markdown-body ul', ['marginTop', 'paddingLeft']],
  ['li', '.markdown-body li', ['marginTop']],
  ['pre', '.markdown-body pre', ['fontSize', 'lineHeight', 'marginTop', 'paddingTop', 'paddingLeft']],
  ['inlineCode', '.markdown-body p code', ['fontSize', 'paddingTop', 'paddingLeft']],
  ['preCode', '.markdown-body pre code', ['fontSize']],
  ['table', '.markdown-body table', ['fontSize', 'marginTop']],
  ['th', '.markdown-body th', ['fontWeight', 'paddingTop', 'paddingLeft']],
  ['td', '.markdown-body td', ['paddingTop', 'paddingLeft']],
  ['blockquote', '.markdown-body blockquote', ['marginTop', 'paddingTop', 'paddingLeft', 'borderLeftWidth']],
  ['hr', '.markdown-body hr', ['marginTop', 'borderTopWidth']],
  ['img', '.markdown-body img', ['maxWidth', 'borderRadius']],
  ['imgFallback', '.markdown-body .img-fallback', ['fontSize', 'paddingTop', 'paddingLeft']],
  ['link', '.markdown-body a', ['color']],
  ['viewerTitle', '.viewer-title', ['fontSize', 'fontWeight', 'letterSpacing', 'lineHeight']],
  ['strong', '.markdown-body strong', ['fontWeight']],
  ['em', '.markdown-body em', ['fontWeight']],
];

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

/** 设置弹层开合 + radio 驱动（UI 真实机制——iter-1 G3 口径：显式控制勿依赖系统状态） */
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
  // 已在目标值直返（已选中 radio 点击不触发 change 坑防）+ disabled 重试（applyPatch busy 窗坑防）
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
/** 打开指定标题笔记（.list-item 行匹配点击——iter-1 §8.2 口径） */
async function openNote(cdp, title) {
  const r = await cdp.evalJS(`(() => { const rows = [...document.querySelectorAll('.list-item')]; const row = rows.find(x => (x.querySelector('.list-item-title')?.textContent || '').includes(${JSON.stringify(title)})); if (!row) return 'MISSING'; row.click(); return 'OK'; })()`);
  if (r !== 'OK') return false;
  return !!(await L.waitFor(cdp, `(() => { const t = document.querySelector('.viewer-title'); return t && t.textContent.includes(${JSON.stringify(title)}); })()`, 10000));
}

async function main() {
  mkdirSync(SHOTS, { recursive: true });
  // ---- Phase 0 预检 ----
  R.userInstancesPre = userPids(); // PowerShell Get-Process 权威（tasklist grep 静默空输出坑防再犯）
  R.configSha.pre = configSha();
  R.meta.t0 = Date.now();
  save();
  console.log('[P0] 用户实例 PID（豁免面）:', R.userInstancesPre.join(','), '| config SHA pre:', R.configSha.pre);

  // ---- Phase 1 启动 rig ----
  const { child, pid } = L.launchApp({ userData: join(RIG_DIR2, 'userdata'), port: PORT });
  R.meta.rigPid = pid;
  save();
  console.log('[P1] rig 启动 pid =', pid);
  const ver = await L.waitCdp(PORT, 45000);
  console.log('[P1] CDP 就绪:', ver?.Browser);

  // ---- Phase 2 归属三证 ----
  R.attribution.cdpMarker = await cdpMarkerSet(pid);
  await sleep(2500); // 主窗口浮现
  R.attribution.windowTitle = readWindowTitle(pid);
  const cdp = await L.cdpConnect(PORT);
  R.attribution.statusPath = await cdp.evalJS(`(() => { const el = document.querySelector('.status-path'); return el ? (el.textContent || '').trim() : null; })()`);
  R.attribution.vaultExpected = join(RIG_DIR2, 'vault');
  R.attribution.windowTitleOk = (R.attribution.windowTitle || '').includes('本地知识库');
  R.attribution.statusPathOk = !!(R.attribution.statusPath || '').replace(/\\/g, '/').includes('kb-rig-et23-iter2/vault');
  save();
  console.log('[P2] 三证:', JSON.stringify({ marker: R.attribution.cdpMarker, title: R.attribution.windowTitle, titleOk: R.attribution.windowTitleOk, statusPath: R.attribution.statusPath, statusPathOk: R.attribution.statusPathOk }));
  if (!R.attribution.windowTitleOk || !R.attribution.statusPathOk) {
    R.blocked.push('归属三证未全过——禁继续注入（防误操作用户真实库）');
    save();
    throw new Error('attribution failed');
  }

  // ---- Phase 3 打开长文样本笔记 ----
  const noteOk = await openNote(cdp, LONG_SAMPLE);
  if (!noteOk) { R.blocked.push('长文样本笔记打开失败'); save(); throw new Error('open note failed'); }
  await L.waitFor(cdp, `!!document.querySelector('.markdown-body h1')`, 10000);
  console.log('[P3] 长文样本笔记已打开');

  // ---- Phase 4 六组合走查（theme 外层 × fontSize 内层——G3 显式控制）----
  const combos = [
    ['light', 'compact', 0, '小（14px）'],
    ['light', 'medium', 1, '标准（15px，与当前观感一致）'],
    ['light', 'large', 2, '大（16px）'],
    ['dark', 'compact', 0, '小（14px）'],
    ['dark', 'medium', 1, '标准（15px，与当前观感一致）'],
    ['dark', 'large', 2, '大（16px）'],
  ];
  for (const [theme, size, fsIdx] of combos) {
    const entry = { theme, fontSize: size, screenshot: null, dataTheme: null, dataFontSize: null, computed: {}, b1: null, theoryCheck: {}, videoFace: null };
    // 设置弹层驱动（先主题后字号——radio index：theme-mode 0浅/1深/2系统；reading-font-size 0小/1标准/2大）
    if (!(await openSettings(cdp))) { R.blocked.push(`设置弹层打开失败 ${theme}/${size}`); save(); continue; }
    const themeIdx = theme === 'light' ? 0 : 1;
    const tOk = await setRadio(cdp, 'theme-mode', themeIdx, 'data-theme', theme);
    const fOk = await setRadio(cdp, 'reading-font-size', fsIdx, 'data-font-size', size);
    entry.radioOk = { theme: tOk, fontSize: fOk };
    if (!(await closeSettings(cdp))) R.blocked.push(`设置弹层关闭失败 ${theme}/${size}`);
    // 等渲染稳定（主题切换应用延迟坑防再犯——iter-1 批4 坑④）
    await L.sleep(700);
    entry.dataTheme = await cdp.evalJS(`document.documentElement.getAttribute('data-theme')`);
    entry.dataFontSize = await cdp.evalJS(`document.documentElement.getAttribute('data-font-size')`);
    // 视频族观察面（MediaPlayer 渲染——非 CSS 字面测量面）
    entry.videoFace = await cdp.evalJS(`(() => { const v = document.querySelectorAll('video').length; const mp = document.querySelectorAll('.markdown-body [class*="media"], .markdown-body video').length; return { videoEls: v, mediaWrapped: mp }; })()`).catch(() => null);
    // computed 测量（RC3 括号记法在册——lib computedOf 已安全）
    for (const [key, sel, props] of MEASURE) {
      const row = {};
      for (const p of props) row[p] = normPx(await L.computedOf(cdp, sel, p).catch(() => null));
      entry.computed[key] = row;
    }
    // B1 实证（viewer-title vs h1——名义对照 + 实测）
    const vt = parseFloat(entry.computed.viewerTitle?.fontSize);
    const h1 = parseFloat(entry.computed.h1?.fontSize);
    entry.b1 = {
      viewerTitlePx: vt, h1Px: h1,
      nominalViewerTitle: 22, nominalH1: { compact: 23.1, medium: 24.75, large: 26.4 }[size],
      inversion: h1 > vt, deltaPx: +(h1 - vt).toFixed(2),
    };
    // 台账理论值对账（零几何触声明面）
    const th = theoryFor(size);
    for (const [key, props] of Object.entries(th)) {
      if (!entry.computed[key]) continue;
      for (const [p, tv] of Object.entries(props)) {
        if (entry.computed[key][p] !== undefined) entry.theoryCheck[`${key}.${p}`] = cmpVal(tv, entry.computed[key][p]);
      }
    }
    const driftKeys = Object.entries(entry.theoryCheck).filter(([, v]) => v !== 'MATCH').map(([k]) => k);
    entry.theoryDriftCount = driftKeys.length;
    entry.theoryDriftKeys = driftKeys;
    // 截图（命名 = 组合语义）
    const shot = join(SHOTS, `reader-${theme}-${size}.png`);
    await L.screenshot(cdp, shot);
    entry.screenshot = shot;
    R.sixCombinations.push(entry);
    save();
    console.log(`[P4] ${theme}/${size}: dataTheme=${entry.dataTheme} dataFontSize=${entry.dataFontSize} h1=${h1}px vt=${vt}px drift=${driftKeys.length} shot=${shot.split('/').pop()}`);
  }

  // ---- B1 违和判定汇总 ----
  R.b1Finding = {
    measured: R.sixCombinations.map((c) => ({ theme: c.theme, size: c.fontSize, vt: c.b1?.viewerTitlePx, h1: c.b1?.h1Px, inversion: c.b1?.inversion, delta: c.b1?.deltaPx })),
    nominalConfirmed: R.sixCombinations.every((c) => c.b1 && Math.abs(c.b1.viewerTitlePx - 22) <= TOL && Math.abs(c.b1.h1Px - c.b1.nominalH1) <= TOL),
    inversionAllTiers: R.sixCombinations.every((c) => c.b1?.inversion === true),
  };
  save();
  console.log('[B1] 名义对照:', JSON.stringify(R.b1Finding.nominalConfirmed), '| 倒挂全档:', JSON.stringify(R.b1Finding.inversionAllTiers));

  // ---- Phase 5 OBS-1 搭车复测（prd §8.1 置顶动作面回归）----
  R.obs1 = await obs1Walk(cdp);
  save();
  console.log('[P5] OBS-1:', JSON.stringify(R.obs1));

  // ---- Phase 6 收尾 ----
  try { cdp.close(); } catch { /* noop */ }
  L.killTree(pid);
  await L.sleep(1800);
  R.residue = {
    electronRemaining: countElectron(),
    userPidsPost: userPids(),
    userPreSetIntact: R.userInstancesPre.every((p) => userPids().includes(p)),
  };
  R.configSha.post = configSha();
  R.configSha.match = R.configSha.pre === R.configSha.post;
  R.dualRoot = dualRootScan(R.meta.t0 - 5000);
  save();
  console.log('[P6] 收尾:', JSON.stringify({ residue: R.residue, configMatch: R.configSha.match, dualRoot: R.dualRoot }));
}

async function cdpMarkerSet(pid) {
  // marker 在 CDP 连接前经独立连接注入（启动早期即可写）
  try {
    const c = await L.cdpConnect(PORT);
    const v = await c.evalJS(`window.__RIG_ET23__ = 'et23-iter2-${pid}'; window.__RIG_ET23__`);
    try { c.close(); } catch { /* noop */ }
    return v;
  } catch (e) { return `MARKER-FAIL: ${String(e).slice(0, 120)}`; }
}

function readWindowTitle(pid) {
  try { return ps(`(Get-Process -Id ${pid} -ErrorAction SilentlyContinue).MainWindowTitle`); } catch { return null; }
}
function countElectron() {
  try {
    const out = ps('Get-Process -Name electron -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Id');
    return out ? out.split(/\r?\n/).filter(Boolean).length : 0;
  } catch { return 0; }
}

/** 台账理论值表（size → {selKey: {prop: 理论值}}）。
 *  em 换算口径（CSS 规范 + 台账规则链）：em 值以**元素自身 font-size** 为基（非 reader 基值）——
 *  h1 自身 1.65em×base → 其 margin/line-height 的 em 以 1.65×base 为基；
 *  h1.marginTop = 0 = markdown-body 首子元素 margin-top 重置（:1311-1313——audit-iter2.md §二标题族备注在册）；
 *  blockquote margin 1em 以 blockquote 自身字号（= reader 基值，随本体）为基；
 *  px 绝对档（pre 13 / table 13.5 / img-fallback 13 / viewer-title 22）三档同值。 */
function theoryFor(size) {
  const base = { compact: 14, medium: 15, large: 16 }[size];
  const px = (n) => `${+n.toFixed(2)}px`;
  const h1fs = 1.65 * base; // h1 自身字号
  const h2fs = 1.35 * base; // h2 自身字号
  return {
    body: { fontSize: px(base) },
    h1: { fontSize: px(h1fs), lineHeight: px(1.4 * h1fs), fontWeight: '650', marginTop: '0px', marginBottom: px(0.6 * h1fs) },
    h2: { fontSize: px(h2fs), paddingBottom: px(0.3 * h2fs), borderBottomWidth: '1px' },
    h3: { fontSize: px(1.15 * base) },
    h4: { fontSize: px(base) }, h5: { fontSize: px(base) }, h6: { fontSize: px(base) },
    p: { marginTop: px(0.8 * base), marginBottom: px(0.8 * base), lineHeight: px(1.8 * base) },
    ul: { marginTop: px(0.7 * base), paddingLeft: px(1.5 * base) },
    li: { marginTop: px(0.25 * base) },
    pre: { fontSize: '13px', lineHeight: '21.45px', marginTop: '13px', paddingTop: '14px', paddingLeft: '16px' },
    inlineCode: { fontSize: px(0.875 * base), paddingTop: '2px', paddingLeft: '6px' },
    preCode: { fontSize: '13px' },
    table: { fontSize: '13.5px', marginTop: '13.5px' },
    th: { fontWeight: '600', paddingTop: '7px', paddingLeft: '12px' },
    td: { paddingTop: '7px', paddingLeft: '12px' },
    blockquote: { marginTop: px(base), paddingTop: '10px', paddingLeft: '16px', borderLeftWidth: '3px' },
    hr: { marginTop: px(2 * base), borderTopWidth: '1px' },
    imgFallback: { fontSize: '13px', paddingTop: '12px', paddingLeft: '16px' },
    viewerTitle: { fontSize: '22px', fontWeight: '650' },
  };
}

/** OBS-1 搭车复测（iter-1 §8.7 reached 口径承用——回归性质） */
async function obs1Walk(cdp) {
  const out = { steps: {} };
  if (!(await openNote(cdp, PIN_NOTE))) { out.steps.openPinNote = 'MISSING'; return out; }
  out.steps.openPinNote = 'OK';
  // 置顶钮点击（title=将当前笔记置顶 → 取消置顶）
  const pinClicked = await cdp.evalJS(`(() => { const b = [...document.querySelectorAll('button.btn')].find(x => (x.getAttribute('title') || '') === '将当前笔记置顶'); if (!b) return 'MISSING'; b.click(); return 'OK'; })()`);
  out.steps.pinClicked = pinClicked;
  out.steps.pinActivated = !!(await L.waitFor(cdp, `!!document.querySelector('.btn-pin-active')`, 6000));
  // Ctrl+K palette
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
  // 回到长文样本（收尾态复位）
  out.steps.returnLongSample = await openNote(cdp, LONG_SAMPLE);
  out.reached = out.steps.pinActivated === true && out.steps.actionFound === true && out.steps.stateAfterUnpin?.pinnedBtn === false;
  return out;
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

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

main().catch((e) => {
  console.error('[FATAL]', e);
  R.blocked.push(String(e).slice(0, 300));
  save();
  process.exitCode = 1;
});