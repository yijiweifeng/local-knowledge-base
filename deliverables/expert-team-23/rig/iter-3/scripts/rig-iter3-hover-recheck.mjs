/**
 * expert-team-23 iter-3 QA rig 门禁轮·专项①面 D 补充复核脚本（hover 背景差量——非激活行承载）。
 * 缘起：主走查面 D 采样目标 = 首个 .list-item = 当前选中激活行（active 态背景优先于 hover 态，
 * mid/settled 差量不显）——过渡族结构证据（五属性 0.15s + 缓动族）已在主走查成立，本脚本补
 * 非激活行的 background-color mid/settled 运行时差量实证（hover 过渡面视觉差承载）。
 * 纪律沿册：隔离 userData + CDP 9227 + 归属三证 + PID-scoped 树杀 + 用户 6 PID 禁杀。
 * 运行：cd 项目根 && node deliverables/expert-team-23/rig/iter-3/scripts/rig-iter3-hover-recheck.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import * as L from '../../iter-1/scripts/rig-cdp-lib.mjs';

const RIG_DIR3 = 'C:/Users/87110/AppData/Local/Temp/kb-rig-et23-iter3';
const PORT = 9227;
const VERDICT = 'E:/workspace/商城/knowledge-base/deliverables/expert-team-23/rig/iter-3/verdict-data-iter3.json';
const SHOT = 'E:/workspace/商城/knowledge-base/deliverables/expert-team-23/rig/iter-3/shots/timing-hover-recheck.png';

const mouseMoved = (cdp, x, y) => cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });

async function main() {
  const { child, pid } = L.launchApp({ userData: RIG_DIR3 + '/userdata', port: PORT });
  console.log('[recheck] rig pid =', pid);
  await L.waitCdp(PORT, 45000);
  const cdp = await L.cdpConnect(PORT);
  try { await cdp.send('Page.setFocusEmulationEnabled', { enabled: true }); } catch { /* noop */ }
  try { await cdp.send('Page.bringToFront'); } catch { /* noop */ }
  await L.sleep(2500);
  // 归属三证复核（防误操作用户真实库）
  const title = await cdp.evalJS(`(() => { const el = document.querySelector('.status-path'); return el ? (el.textContent || '').trim() : null; })()`);
  const titleOk = !!(title || '').replace(/\\/g, '/').includes('kb-rig-et23-iter3/vault');
  if (!titleOk) { console.log('[recheck] 归属失败，禁注入:', title); try { cdp.close(); } catch {} L.killTree(pid); process.exitCode = 1; return; }
  // 打开长样本（行 1 = 激活行；行 2 = 非激活复核目标）
  const opened = await cdp.evalJS(`(() => { const rows = [...document.querySelectorAll('.list-item')]; const row = rows.find(x => (x.querySelector('.list-item-title')?.textContent || '').includes('时序走查长样本')); if (!row) return 'MISSING'; row.click(); return 'OK'; })()`);
  if (opened !== 'OK') { console.log('[recheck] 打开长样本失败'); try { cdp.close(); } catch {} L.killTree(pid); process.exitCode = 1; return; }
  await L.waitFor(cdp, `!!document.querySelector('.viewer-title')`, 8000);
  await L.sleep(500);
  // 行 2 几何（非激活行——置顶走查笔记）
  const row2 = await cdp.evalJS(`(() => { const rows = [...document.querySelectorAll('.list-item')]; const el = rows[1]; if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, isActive: el.matches('.list-item-active'), title: (el.querySelector('.list-item-title')?.textContent || '').trim() }; })()`);
  if (!row2) { console.log('[recheck] 行 2 缺失'); try { cdp.close(); } catch {} L.killTree(pid); process.exitCode = 1; return; }
  // 中性位（阅读区）→ 基线采样 → hover 行 2 → mid/settled 采样
  await mouseMoved(cdp, 632, 400);
  await L.sleep(300);
  const bgBefore = await cdp.evalJS(`(() => { const rows = [...document.querySelectorAll('.list-item')]; return getComputedStyle(rows[1]).backgroundColor; })()`);
  await mouseMoved(cdp, Math.round(row2.x), Math.round(row2.y));
  await L.sleep(60);
  const bgMid = await cdp.evalJS(`(() => { const rows = [...document.querySelectorAll('.list-item')]; return getComputedStyle(rows[1]).backgroundColor; })()`);
  await L.sleep(400);
  const bgAfter = await cdp.evalJS(`(() => { const rows = [...document.querySelectorAll('.list-item')]; return getComputedStyle(rows[1]).backgroundColor; })()`);
  await L.screenshot(cdp, SHOT);
  const dataTheme = await cdp.evalJS(`document.documentElement.getAttribute('data-theme')`);
  const result = {
    note: '面 D 补充复核——非激活行 hover 背景差量（主走查采样行 = 激活行 active 背景优先差量不显）',
    targetRow: row2, dataTheme, bgBefore, bgMid, bgAfter,
    midDiffersFromBase: bgMid !== bgBefore,
    settledDiffersFromBase: bgAfter !== bgBefore,
    screenshot: SHOT,
  };
  console.log('[recheck]', JSON.stringify(result, null, 1));
  // verdict JSON 追加 hoverRecheck 字段
  try {
    const v = JSON.parse(readFileSync(VERDICT, 'utf8'));
    v.hoverRecheck = result;
    writeFileSync(VERDICT, JSON.stringify(v, null, 2), 'utf8');
    console.log('[recheck] verdict-data-iter3.json 已追加 hoverRecheck');
  } catch (e) { console.log('[recheck] verdict 追加失败:', String(e).slice(0, 120)); }
  try { cdp.close(); } catch { /* noop */ }
  L.killTree(pid);
  await L.sleep(1500);
}

main().catch((e) => { console.error('[recheck FATAL]', e); process.exitCode = 1; });