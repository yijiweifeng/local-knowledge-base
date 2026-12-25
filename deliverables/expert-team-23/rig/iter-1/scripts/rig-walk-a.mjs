/**
 * expert-team-23 iter-1 QA rig 走查 A 段：W0 启动+归属验证 / W1 亮底 / W2-W4 三静态承载面细格 /
 * W5 搜索-recent-chip / W6 批量打标对话框 / W7 TabBar 关闭钮 / W8 OBS-1 / 静态字形扫描 + 几何实测。
 * 纪律：用户驻留 5 PID 豁免登记绝禁触；绝禁向用户实例注入（CDP 9223 = rig 专属端口 + marker 双证）；
 * 结果增量落 verdict-data.json（先写盘后回传）。
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import * as L from './rig-cdp-lib.mjs';

const SHOTS = 'E:/workspace/商城/knowledge-base/deliverables/expert-team-23/rig/iter-1/shots';
const OUT = 'E:/workspace/商城/knowledge-base/deliverables/expert-team-23/rig/iter-1/verdict-data.json';
const R = {
  meta: { startedAt: new Date().toISOString(), rigPort: L.RIG_PORT, mockPort: L.MOCK_PORT, userPidsPre: L.USER_PIDs_PRE },
  launch: {}, face1: { w1280: {}, w960: {} }, face2: { shots: [] }, face3: {}, face4: {}, face5: {},
};
const save = () => writeFileSync(OUT, JSON.stringify(R, null, 2), 'utf8');
const shot = async (cdp, name) => { const p = `${SHOTS}/${name}`; await L.screenshot(cdp, p); R.face2.shots.push(name); save(); return p; };
const face = async (name, fn) => {
  try { R.face1.current = name; await fn(); } catch (e) { R.face1[`${name}_error`] = String(e.message).slice(0, 300); }
  save();
};

// ---- 页内助手（一次注入，复用）----
const HELPERS = `(() => {
  if (window.__rig) return 'already';
  window.__rig = {
    byText(text, exact) {
      const els = Array.from(document.querySelectorAll('button, a, [role="button"], label, li, span, div'));
      const cand = els.filter((el) => {
        const t = (el.textContent || '').trim();
        return exact ? t === text : t.includes(text);
      });
      cand.sort((a, b) => (a.textContent || '').length - (b.textContent || '').length);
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

async function injectHelpers(cdp) {
  return cdp.evalJS(HELPERS);
}
const rigClick = (cdp, expr) => cdp.evalJS(`(() => { const el = ${expr}; if (!el) return 'MISSING'; el.click(); return 'OK'; })()`);

async function main() {
  // ===== W0 启动 + 归属验证 =====
  const userdata = `${L.RIG_DIR}/userdata`;
  const { child, pid } = L.launchApp({ userData: userdata });
  R.launch = { rigPid: pid, launchedAt: new Date().toISOString() };
  save();
  let version = null;
  try { version = await L.waitCdp(L.RIG_PORT, 45000); } catch { /* fallthrough */ }
  const alive = child.exitCode === null && !child.killed;
  R.launch.cdpReady = version !== null;
  R.launch.processAliveAtCdpWait = alive;
  if (version === null || !alive) {
    R.launch.blocked = true;
    R.launch.blockReason = 'CDP 未就绪或进程秒退——单实例锁冲突候选面（用户驻留 5 实例在册）；BLOCKED 态登记，禁假绿禁杀用户实例，裁定归编排者';
    save();
    console.log('BLOCKED：', JSON.stringify(R.launch));
    process.exit(2);
  }
  // PID 归属三连证
  try {
    const title = execFileSync('powershell', ['-NoProfile', '-Command', `Get-Process -Id ${pid} | Select-Object -ExpandProperty MainWindowTitle`], { stdio: 'pipe' }).toString().trim();
    R.launch.mainWindowTitle = title;
  } catch (e) { R.launch.mainWindowTitle = `ERR:${String(e.message).slice(0, 80)}`; }
  try {
    const ns = execFileSync('netstat', ['-ano'], { stdio: 'pipe' }).toString();
    const lines = ns.split(/\r?\n/).filter((l) => l.includes(`:${L.RIG_PORT}`) && /LISTENING/i.test(l));
    R.launch.netstatOwners = lines.map((l) => l.trim().split(/\s+/).pop());
    R.launch.netstatPidMatch = R.launch.netstatOwners.includes(String(pid));
  } catch (e) { R.launch.netstat = `ERR:${String(e.message).slice(0, 80)}`; }
  let cdp = null;
  for (let i = 0; i < 30 && cdp === null; i++) {
    try { cdp = await L.cdpConnect(L.RIG_PORT); } catch { await L.sleep(1000); }
  }
  if (cdp === null) { R.launch.blocked = true; R.launch.blockReason = 'page target 30s 未就绪'; save(); console.log('BLOCKED：page target 未就绪'); process.exit(2); }
  R.launch.cdpMarker = await cdp.evalJS(`(() => { window.__RIG_ET23__ = 'et23-iter1-rig-' + ${pid}; return window.__RIG_ET23__; })()`);
  R.launch.userPidsStillAlive = L.residuePids().filter((p) => L.USER_PIDs_PRE.includes(p)).length;
  save();

  // 应用就绪等待：状态栏 8 条笔记 + kbRoot 隔离实证
  const ready = await L.waitFor(cdp, `(() => { const el = document.querySelector('.status-bar'); return el && (el.textContent || '').includes('8 条笔记'); })()`, 30000);
  R.launch.appReady = ready !== null;
  R.launch.statusPath = await cdp.evalJS(`(() => { const el = document.querySelector('.status-path'); return el ? (el.textContent || '').trim() : null; })()`);
  R.launch.expectedVault = 'C:\\Users\\87110\\AppData\\Local\\Temp\\kb-rig-et23-iter1\\vault';
  R.launch.kbRootIsolationMatch = R.launch.statusPath === R.launch.expectedVault;
  R.launch.innerViewport = await cdp.evalJS('({ w: window.innerWidth, h: window.innerHeight })');
  await shot(cdp, 'w0-launch-verify-1280-light-default.png');
  await injectHelpers(cdp);
  console.log('W0 完成：', JSON.stringify({ cdpReady: R.launch.cdpReady, title: R.launch.mainWindowTitle, netstatPidMatch: R.launch.netstatPidMatch, kbRootMatch: R.launch.kbRootIsolationMatch, marker: R.launch.cdpMarker }));

  // ===== W1 亮底设定 =====
  await face('W1-theme-light', async () => {
    await rigClick(cdp, `window.__rig.byText('设置', true)`);
    await L.sleep(600);
    await rigClick(cdp, `document.querySelectorAll('input[name="theme-mode"]')[0].click()`); // 浅色
    await L.sleep(500);
    await L.pressEsc(cdp);
    await L.sleep(400);
    R.face2.themeLight = await cdp.evalJS(`document.documentElement.getAttribute('data-theme') || document.body.getAttribute('data-theme') || 'attr-none'`);
  });

  // ===== W2 承载面① 大纲 =====
  await face('W2-outline', async () => {
    await rigClick(cdp, `window.__rig.rowByTitle('大纲走查笔记')`);
    await L.sleep(800);
    await rigClick(cdp, `(() => { const b = document.querySelector('button[title="显示大纲面板"]'); return b || window.__rig.byText('大纲', true); })()`);
    await L.waitFor(cdp, `!!document.querySelector('.outline-panel')`, 5000);
    const items = await L.countOf(cdp, '.outline-item-text');
    R.face1.w1280.outline = { itemCount: items };
    // Tab 落达
    const reach = await L.tabReach(cdp, '.outline-item-text', 100);
    R.face1.w1280.outline.tabReach = reach;
    // 激活目标 = 第 4 项（index 3——滚动可观测）
    const targetText = await cdp.evalJS(`(() => { const els = document.querySelectorAll('.outline-item-text'); return els[3] ? (els[3].textContent || '').trim() : null; })()`);
    R.face1.w1280.outline.targetItem = { index: 3, text: targetText };
    // Enter 激活（focus 后注入三元组）
    await cdp.evalJS(`document.querySelectorAll('.outline-item-text')[3].focus()`);
    await cdp.evalJS(`(() => { const v = document.querySelector('.viewer'); if (v) v.scrollTop = 0; })()`);
    await L.sleep(200);
    await L.dispatchEnter(cdp);
    await L.sleep(900);
    const enterTop = await cdp.evalJS(`window.__rig.topHeadingText()`);
    const enterScroll = await cdp.evalJS(`window.__rig.viewerScroll()`);
    R.face1.w1280.outline.enter = { bool: enterTop !== null && targetText !== null && enterTop.startsWith(targetText.slice(0, 12)), landingHeading: enterTop, scrollAfter: enterScroll };
    // 鼠标等价：重置滚动 → click 同行 div → 落点对比
    await cdp.evalJS(`(() => { const v = document.querySelector('.viewer'); if (v) v.scrollTop = 0; })()`);
    await L.sleep(200);
    await rigClick(cdp, `document.querySelectorAll('.outline-item')[3]`);
    await L.sleep(900);
    const mouseTop = await cdp.evalJS(`window.__rig.topHeadingText()`);
    R.face1.w1280.outline.enterMouseEquivalence = { bool: mouseTop === enterTop, mouseLanding: mouseTop };
    // Space 激活
    await cdp.evalJS(`(() => { const v = document.querySelector('.viewer'); if (v) v.scrollTop = 0; })()`);
    await cdp.evalJS(`document.querySelectorAll('.outline-item-text')[3].focus()`);
    await L.sleep(150);
    await L.dispatchSpace(cdp);
    await L.sleep(900);
    const spaceTop = await cdp.evalJS(`window.__rig.topHeadingText()`);
    R.face1.w1280.outline.space = { bool: spaceTop !== null && targetText !== null && spaceTop.startsWith(targetText.slice(0, 12)), landingHeading: spaceTop };
    // 折叠钮 stopPropagation（面⑤）：折叠不触发跳转
    await cdp.evalJS(`(() => { const v = document.querySelector('.viewer'); if (v) v.scrollTop = 0; })()`);
    await L.sleep(200);
    const scrollBefore = await cdp.evalJS(`window.__rig.viewerScroll()`);
    await rigClick(cdp, `document.querySelectorAll('.outline-collapse-btn')[0]`);
    await L.sleep(500);
    const scrollAfter = await cdp.evalJS(`window.__rig.viewerScroll()`);
    R.face5.collapseStopProp = { scrollBefore, scrollAfter, bool: scrollBefore === scrollAfter };
    await rigClick(cdp, `document.querySelectorAll('.outline-collapse-btn')[0]`); // 还原折叠态
    // padding 热区（面⑤）：行内非子元素点坐标点击 → 跳转仍落达（冒泡热区）
    await cdp.evalJS(`(() => { const v = document.querySelector('.viewer'); if (v) v.scrollTop = 0; })()`);
    await L.sleep(200);
    const probe = await cdp.evalJS(`(() => { const row = document.querySelectorAll('.outline-item')[4]; row.scrollIntoView({ block: 'center' }); const r = row.getBoundingClientRect(); const x = r.left + 2, y = r.top + r.height / 2; const el = document.elementFromPoint(x, y); return { x, y, hit: el ? (el.className || el.tagName) : null, inRow: row.contains(el) }; })()`);
    await L.sleep(300);
    await L.clickAt(cdp, probe.x, probe.y);
    await L.sleep(900);
    const hotScroll = await cdp.evalJS(`window.__rig.viewerScroll()`);
    R.face5.outlinePaddingHotzone = { probe, scrollAfter: hotScroll, bool: hotScroll > 0 };
    // 环几何（面④）：outline 行 gap + 环外扩
    await cdp.evalJS(`document.querySelectorAll('.outline-item-text')[0].focus()`);
    R.face4.ringOutline = await cdp.evalJS(`(() => { const el = document.querySelectorAll('.outline-item-text')[0]; const cs = getComputedStyle(el); const panel = document.querySelector('.outline-panel'); const pcs = getComputedStyle(panel); const item = document.querySelectorAll('.outline-item')[0]; const ics = getComputedStyle(item); return { outlineWidth: cs.outlineWidth, outlineOffset: cs.outlineOffset, extension: 4, panelGap: pcs.gap || pcs.rowGap, itemMarginBottom: ics.marginBottom }; })()`);
    // 面② 截图：真实 Tab 落达（focus-visible 真态）
    await L.tabReach(cdp, '.outline-item-text', 100);
    await shot(cdp, 'face2-ring-outline-light.png');
  });

  // ===== W3 承载面② 历史 =====
  await face('W3-history', async () => {
    await rigClick(cdp, `window.__rig.rowByTitle('历史走查笔记')`);
    await L.sleep(600);
    await rigClick(cdp, `document.querySelector('button[title="显示版本历史面板"]') || window.__rig.byText('历史', true)`);
    await L.waitFor(cdp, `!!document.querySelector('.history-panel')`, 5000);
    const n = await L.countOf(cdp, '.history-item');
    R.face1.w1280.history = { entryCount: n };
    const reach = await L.tabReach(cdp, '.history-item', 100);
    R.face1.w1280.history.tabReach = reach;
    // 邻行 rect 快照（布局零影响观察面）
    const rectsBefore = await cdp.evalJS(`(() => { const its = document.querySelectorAll('.history-item'); return [its[0].getBoundingClientRect().top, its[2].getBoundingClientRect().top].map((v) => Math.round(v)); })()`);
    // Enter 激活 entry[1]（手动源）
    await cdp.evalJS(`document.querySelectorAll('.history-item')[1].focus()`);
    await L.dispatchEnter(cdp);
    await L.waitFor(cdp, `!!document.querySelector('.history-preview-wrap')`, 5000);
    await L.sleep(400);
    const enterState = await cdp.evalJS(`(() => { const act = document.querySelector('.history-item-active'); const idx = Array.from(document.querySelectorAll('.history-item')).indexOf(act); const pv = document.querySelector('.history-preview'); return { activeIndex: idx, previewText: pv ? (pv.textContent || '').trim().slice(0, 40) : null }; })()`);
    R.face1.w1280.history.enter = { bool: enterState.activeIndex === 1 && (enterState.previewText || '').includes('版本二'), ...enterState };
    // 鼠标等价：先点 entry[0] 再点 entry[1] → 同态
    await rigClick(cdp, `document.querySelectorAll('.history-item')[0]`);
    await L.sleep(400);
    await rigClick(cdp, `document.querySelectorAll('.history-item')[1]`);
    await L.sleep(600);
    const mouseState = await cdp.evalJS(`(() => { const act = document.querySelector('.history-item-active'); const idx = Array.from(document.querySelectorAll('.history-item')).indexOf(act); const pv = document.querySelector('.history-preview'); return { activeIndex: idx, previewText: pv ? (pv.textContent || '').trim().slice(0, 40) : null }; })()`);
    R.face1.w1280.history.enterMouseEquivalence = { bool: mouseState.activeIndex === enterState.activeIndex && mouseState.previewText === enterState.previewText, ...mouseState };
    // Space 激活 entry[2]
    await cdp.evalJS(`document.querySelectorAll('.history-item')[2].focus()`);
    await L.dispatchSpace(cdp);
    await L.sleep(600);
    const spaceState = await cdp.evalJS(`(() => { const act = document.querySelector('.history-item-active'); const idx = Array.from(document.querySelectorAll('.history-item')).indexOf(act); const pv = document.querySelector('.history-preview'); return { activeIndex: idx, previewText: pv ? (pv.textContent || '').trim().slice(0, 40) : null }; })()`);
    R.face1.w1280.history.space = { bool: spaceState.activeIndex === 2 && (spaceState.previewText || '').includes('版本三'), ...spaceState };
    // 环几何 + 布局零影响观察面
    const rectsAfter = await cdp.evalJS(`(() => { const its = document.querySelectorAll('.history-item'); return [its[0].getBoundingClientRect().top, its[2].getBoundingClientRect().top].map((v) => Math.round(v)); })()`);
    R.face4.ringHistory = {
      rectsBefore, rectsAfter,
      layoutUnaffected: JSON.stringify(rectsBefore.slice(1)) === JSON.stringify(rectsAfter),
      rowGap: await cdp.evalJS(`(() => { const its = document.querySelectorAll('.history-item'); if (its.length < 2) return null; return Math.round(its[1].getBoundingClientRect().top - its[0].getBoundingClientRect().bottom); })()`),
      ringExtension: 4,
    };
    await L.tabReach(cdp, '.history-item', 100);
    await shot(cdp, 'face2-ring-history-light.png');
  });

  // ===== W4 承载面③ 快捷键链接 =====
  await face('W4-statuslink', async () => {
    const reach = await L.tabReach(cdp, '.status-link', 120);
    R.face1.w1280.statusLink = { tabReach: reach };
    const title = await L.titleOf(cdp, '.status-link');
    R.face5.titleVerbatim = { statusLinkTitle: title, statusLinkMatch: title === '查看键盘快捷键（? 键）' };
    // Enter → 弹层
    await cdp.evalJS(`document.querySelector('.status-link').focus()`);
    await L.dispatchEnter(cdp);
    await L.waitFor(cdp, `!!document.querySelector('.shortcut-help')`, 4000);
    const open1 = await cdp.evalJS(`!!document.querySelector('.shortcut-help')`);
    R.face1.w1280.statusLink.enter = { bool: open1 };
    await L.pressEsc(cdp); await L.sleep(400);
    // 鼠标等价：click → 弹层
    await rigClick(cdp, `document.querySelector('.status-link')`);
    await L.waitFor(cdp, `!!document.querySelector('.shortcut-help')`, 4000);
    const open2 = await cdp.evalJS(`!!document.querySelector('.shortcut-help')`);
    R.face1.w1280.statusLink.enterMouseEquivalence = { bool: open2 === true };
    await L.pressEsc(cdp); await L.sleep(400);
    // Space → 弹层
    await cdp.evalJS(`document.querySelector('.status-link').focus()`);
    await L.dispatchSpace(cdp);
    await L.waitFor(cdp, `!!document.querySelector('.shortcut-help')`, 4000);
    const open3 = await cdp.evalJS(`!!document.querySelector('.shortcut-help')`);
    R.face1.w1280.statusLink.space = { bool: open3 };
    await L.pressEsc(cdp); await L.sleep(300);
    // 环几何 + 截图（真实 Tab 落达）
    R.face4.ringStatusLink = await cdp.evalJS(`(() => { const el = document.querySelector('.status-link'); const cs = getComputedStyle(el); const bar = document.querySelector('.status-bar'); return { outlineWidth: cs.outlineWidth, outlineOffset: cs.outlineOffset, barGap: getComputedStyle(bar).gap }; })()`);
    await L.tabReach(cdp, '.status-link', 120);
    await shot(cdp, 'face2-ring-statuslink-light.png');
  });

  // ===== W5 搜索/recent/chip（面③④ 站点①② + recent-x）=====
  await face('W5-search-chips', async () => {
    await rigClick(cdp, `document.querySelector('.search-input')`);
    await L.typeText(cdp, '架构');
    await L.waitFor(cdp, `!!document.querySelector('.search-clear')`, 5000);
    await L.sleep(600); // doSearch 防抖 + recordQuery
    R.face3.site1 = { searchClearRect: await L.rectOf(cdp, '.search-clear'), display: await L.computedOf(cdp, '.search-clear', 'display') };
    await shot(cdp, 'face3-search-clear.png');
    // recent：清空输入 → 聚焦 → 下拉
    await rigClick(cdp, `document.querySelector('.search-clear')`);
    await L.sleep(400);
    await cdp.evalJS(`document.querySelector('.search-input').focus()`);
    await L.sleep(600);
    const recentCount = await L.countOf(cdp, '.search-recent-x');
    R.face3.site4Recent = { recentXCount: recentCount };
    await shot(cdp, 'face3-search-recent.png');
    await L.pressEsc(cdp); await L.sleep(300);
    // chip：过滤面板 → 选标签
    await rigClick(cdp, `window.__rig.byText('过滤', true)`);
    await L.sleep(500);
    const tagClicked = await rigClick(cdp, `(() => { const root = document.querySelector('.search-filter-drop'); if (!root) return null; const els = Array.from(root.querySelectorAll('button, label, span, div')); els.sort((a, b) => (a.textContent || '').length - (b.textContent || '').length); return els.find((el) => (el.textContent || '').trim() === '工作') || null; })()`);
    await L.waitFor(cdp, `document.querySelectorAll('.search-chip').length > 0`, 5000);
    await L.sleep(300);
    R.face3.site2 = {
      chipXCount: await L.countOf(cdp, '.search-chip-x'),
      chipRowLineHeight: await L.computedOf(cdp, '.search-chip', 'line-height'),
      chipXDisplay: await L.computedOf(cdp, '.search-chip-x', 'display'),
    };
    await shot(cdp, 'face3-search-chip.png');
    await rigClick(cdp, `document.querySelector('.search-chip-clear')`); // 清除全部
    await L.sleep(300);
    await rigClick(cdp, `window.__rig.byText('过滤', true)`); // 收面板
  });

  // ===== W6 批量打标（站点③ bulk-chip-remove + tag-chip 行盒）=====
  await face('W6-bulk-tag', async () => {
    await rigClick(cdp, `window.__rig.byText('批量管理', true)`);
    await L.sleep(500);
    await cdp.evalJS(`(() => { const cs = document.querySelectorAll('.bulk-check'); if (cs[0]) cs[0].click(); if (cs[1]) cs[1].click(); })()`);
    await L.sleep(400);
    await rigClick(cdp, `window.__rig.byText('添加标签', true)`);
    await L.waitFor(cdp, `!!document.querySelector('.tag-chip, .bulk-selected-tags')`, 5000);
    await L.sleep(300);
    // 选中标签（对话框内点既有标签词——工作；modal 作用域限定防列表行 tag 误命中）
    await rigClick(cdp, `(() => { const masks = document.querySelectorAll('.modal-mask'); const root = masks[masks.length - 1]; if (!root) return null; const els = Array.from(root.querySelectorAll('button, label, span, div')); els.sort((a, b) => (a.textContent || '').length - (b.textContent || '').length); return els.find((el) => (el.textContent || '').trim() === '工作') || null; })()`);
    await L.waitFor(cdp, `document.querySelectorAll('.tag-chip').length > 0`, 5000);
    await L.sleep(300);
    R.face3.site3 = { tagChipCount: await L.countOf(cdp, '.tag-chip'), bulkChipRemoveCount: await L.countOf(cdp, '.bulk-chip-remove') };
    R.face4.tagChipBaseline = await cdp.evalJS(`(() => { const chip = document.querySelector('.tag-chip'); const rm = document.querySelector('.bulk-chip-remove'); if (!chip || !rm) return null; const ccr = chip.getBoundingClientRect(); const rmr = rm.getBoundingClientRect(); const svg = rm.querySelector('svg'); const svgr = svg ? svg.getBoundingClientRect() : null; return { chipRect: { top: Math.round(ccr.top), h: Math.round(ccr.height) }, removeRect: { top: Math.round(rmr.top), h: Math.round(rmr.height) }, iconRect: svgr ? { top: Math.round(svgr.top), h: Math.round(svgr.height) } : null, verticalAlign: getComputedStyle(rm).verticalAlign, chipLineHeight: getComputedStyle(chip).lineHeight }; })()`);
    await shot(cdp, 'face3-bulk-chip.png');
    // 清理：关对话框（取消钮——modal 作用域）+ 退出批量
    await rigClick(cdp, `(() => { const masks = document.querySelectorAll('.modal-mask'); const root = masks[masks.length - 1]; if (!root) return null; const btns = Array.from(root.querySelectorAll('button')); return btns.find((b) => (b.textContent || '').trim() === '取消') || null; })()`);
    await L.sleep(400);
    await cdp.evalJS(`(() => { const cs = document.querySelectorAll('.bulk-check'); if (cs[0]) cs[0].click(); if (cs[1]) cs[1].click(); })()`);
    await rigClick(cdp, `window.__rig.byText('退出批量管理', true)`);
    await L.sleep(300);
  });

  // ===== W7 TabBar 关闭钮（五面同族目检第 5 面）=====
  await face('W7-tabbar-close', async () => {
    const reach = await L.tabReach(cdp, '[title="关闭标签"]', 100);
    R.face3.site5Tabbar = { tabReach: reach, closeBtnExists: await L.countOf(cdp, '[title="关闭标签"]') };
    await shot(cdp, 'face3-tabbar-close.png');
  });

  // ===== W8 OBS-1 palette 取消置顶 =====
  await face('W8-obs1', async () => {
    await rigClick(cdp, `window.__rig.rowByTitle('置顶走查笔记')`);
    await L.sleep(600);
    await rigClick(cdp, `document.querySelector('button[title="将当前笔记置顶"]')`);
    await L.sleep(500);
    const pinBtnAfter = await cdp.evalJS(`(() => { const b = document.querySelector('button[title="取消置顶"]') || window.__rig.byText('已置顶', false); return b ? (b.getAttribute('title') || (b.textContent || '').trim()) : null; })()`);
    // palette → 取消置顶动作（.modal-mask > .command-palette > .palette-input）
    await L.pressCtrlK(cdp);
    await L.waitFor(cdp, `!!document.querySelector('.palette-input')`, 5000);
    await cdp.evalJS(`(() => { const i = document.querySelector('.palette-input'); if (i) i.focus(); })()`);
    await L.typeText(cdp, '取消置顶');
    await L.sleep(700);
    const actFound = await cdp.evalJS(`!!window.__rig.byText('取消置顶当前笔记', false)`);
    await rigClick(cdp, `window.__rig.byText('取消置顶当前笔记', false)`);
    await L.sleep(700);
    const pinStateAfter = await cdp.evalJS(`(() => { const b = document.querySelector('button[title="将当前笔记置顶"]'); const b2 = document.querySelector('button[title="取消置顶"]'); return { pinnedBtnPresent: !!b2, unpinnedBtnPresent: !!b }; })()`);
    R.obs1 = { pinBtnAfterPin: pinBtnAfter, paletteActionFound: actFound, pinStateAfterUnpin: pinStateAfter, reached: actFound && pinStateAfterUnpin.unpinnedBtnPresent === true };
    await L.pressEsc(cdp); await L.sleep(300);
  });

  // ===== 静态字形扫描（面③——剥注释防自命中 + 三站点限定防 MediaPlayer 误报）=====
  await face('W9-static-glyph-scan', async () => {
    const X = '\u00D7';
    const strip = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
    const root = 'E:/workspace/商城/knowledge-base/src/renderer/components/';
    const files = ['SearchBar.tsx', 'TagBatchDialog.tsx', 'OutlinePanel.tsx', 'HistoryPanel.tsx', 'StatusBar.tsx', 'TabBar.tsx'];
    const counts = {};
    for (const f of files) {
      const src = readFileSync(root + f, 'utf8');
      counts[f] = { raw: (src.split(X).length - 1), stripped: (strip(src).split(X).length - 1) };
    }
    const mp = readFileSync(root + 'MediaPlayer.tsx', 'utf8').split(X).length - 1;
    R.face3.staticScan = { xCharCounts: counts, mediaPlayerExemptCount: mp, threeSitesZero: counts['SearchBar.tsx'].stripped === 0 && counts['TagBatchDialog.tsx'].stripped === 0 };
  });

  save();
  console.log('WALK-A 完成。verdict-data 已落盘。face1 errors:', JSON.stringify(Object.keys(R.face1).filter((k) => k.endsWith('_error'))));
  cdp.close();
  // 进程留存：B 段续用（app 保持运行——mock server 独立后台）
  console.log('RIG_PID=' + pid);
}

void main().catch((e) => { console.error('WALK-A FATAL:', e); save(); process.exit(1); });