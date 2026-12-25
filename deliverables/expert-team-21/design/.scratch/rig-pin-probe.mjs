/**
 * Phase 4 rig——取消置顶观测窗未落 机制判别探针（advisory 定性用；GUI 链串行毕后单实例短走查）
 * 背景：S13b/2b-3/C-6 三次复现「取消置顶执行后 .pin-section-title 观测窗（≤4.5s）内不消失」；
 * 源码静态面已核：palette 行 click 接线在册（CommandPalette.tsx:172 execute(en)）、动作 id 解析
 * 正确（commands.ts:428-433 selected.meta.id）、store 切片 set 正确（store.ts:1354-1356）；
 * pin 标题行渲染为虚拟窗承载（ItemList.tsx:778 showPinTitle = start=0 && P>0）。
 * 本探针判别两假设：
 * - H1 产品滞后/未生效：Enter 键盘路径执行后 pin 标题行仍全窗存续（单承载面亦然）；
 * - H2 split 双承载面残影：split ON 持久态下 paneA/paneB 双 .item-list，unpin 后仅一承载面消失
 *   （querySelector 全局命中残影面 → 历次 pinSectionGone=false 为观测面伪影而非产品缺陷）。
 * 判别面：entry 态（split/pane 计数/pin 标题计数）→ 切换器选置顶笔记 → palette「取消置顶」
 * Enter 路径 → 1.5s/4.5s 双观测窗 dump（pin 标题计数 + 逐承载面归属 + 分栏面类名）。
 * 纪律：金丝雀 userdata；PID-scoped 树杀；真实库零触达；源码零改动。
 * 运行：node deliverables/expert-team-21/design/.scratch/rig-pin-probe.mjs
 */
import {
  launchApp, waitCdp, cdpConnect, keyCombo, pressKey, typeText,
  screenshot, sleep, killTree, residueCheck,
} from './rig-cdp-lib.mjs';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const RIG = 'C:/Users/87110/AppData/Local/Temp/kb-rig-0.21.0';
const USERDATA = join(RIG, 'userdata');
const SHOTS = 'E:/workspace/商城/knowledge-base/deliverables/expert-team-21/rig-0.21.0/shots';
const EVID = 'E:/workspace/商城/knowledge-base/deliverables/expert-team-21/rig-0.21.0/evidence';
const PORT = 9231;
const ev = { session: 'pin-probe', steps: [], startedAt: new Date().toISOString() };
const step = (name, data) => { ev.steps.push({ name, ...data }); console.log(`[step] ${name}: ${JSON.stringify(data).slice(0, 240)}`); };
const K = { esc: { key: 'Escape', code: 'Escape', vk: 27 }, enter: { key: 'Enter', code: 'Enter', vk: 13 }, o: { key: 'o', code: 'KeyO', vk: 79 }, k: { key: 'k', code: 'KeyK', vk: 75 } };
const ctrl = (c, key) => keyCombo(c, { ...key, modifiers: 2 });
const plain = (c, key) => pressKey(c, key);

const pinDump = (cdp) => cdp.evalJS(`(() => {
  const titles = [...document.querySelectorAll('.pin-section-title')];
  const lists = [...document.querySelectorAll('.item-list')];
  const splitOn = document.querySelector('[class*=split]') !== null || lists.length > 1;
  return {
    pinTitleCount: titles.length,
    listCount: lists.length,
    splitOn,
    pinOwners: titles.map(t => (t.closest('[class*=pane]')?.className ?? t.parentElement?.className ?? 'root').slice(0, 40)),
    statusMsg: document.querySelector('.status-msg')?.textContent?.trim() ?? null,
  };
})()`);

async function main() {
  const { child, pid } = launchApp({ userData: USERDATA, port: PORT, vaultLabel: 'vault-ui' });
  step('launch', { pid, port: PORT });
  try {
    await waitCdp(PORT, 45000);
    const cdp = await cdpConnect(PORT);
    for (let i = 0; i < 150; i++) { try { if (await cdp.evalJS(`document.querySelector('.status-bar') !== null`)) break; } catch { /* 容错 */ } await sleep(200); }
    await sleep(1500);
    const entry = await pinDump(cdp);
    await screenshot(cdp, join(SHOTS, 's-pin-01-entry.png'));
    step('P-0-entry', entry);

    // P-4 数据库视图承载面补证（会话 3 选择器伪影 [class*=database] 不命中 db-* 类名族）——先于 pin 探针走查
    try {
      const seg = await cdp.evalJS(`(() => { const b = [...document.querySelectorAll('.list-view-switch-seg')].find(x => x.textContent.trim() === '数据库'); if (b) { b.click(); return 'clicked'; } return 'missing'; })()`);
      await sleep(800);
      const db = await cdp.evalJS(`(() => ({
        dbTablePresent: document.querySelector('.db-table') !== null,
        rowCount: document.querySelectorAll('.db-table tbody tr').length,
        thCount: document.querySelectorAll('.db-th').length,
        subSegs: [...(document.querySelectorAll('.list-view-switch-seg') ?? [])].map(s => s.textContent.trim()),
      }))()`);
      await screenshot(cdp, join(SHOTS, 's-pin-04-database.png'));
      step('P-4-database-face', { seg, ...db });
      await cdp.evalJS(`(() => { const b = [...document.querySelectorAll('.list-view-switch-seg')].find(x => x.textContent.trim() === '列表'); if (b) b.click(); return 'ok'; })()`);
      await sleep(400);
    } catch (e) { step('P-4-database-face-ERROR', { error: String(e?.message ?? e).slice(0, 200) }); }

    // 切换器选置顶载体笔记（键盘路径）
    await ctrl(cdp, K.o); await sleep(400); await typeText(cdp, '置顶走查'); await sleep(450);
    await plain(cdp, K.enter); await sleep(900);
    const selected = await cdp.evalJS(`(() => {
      const t = document.querySelector('.viewer-title, .viewer h1, .viewer-header');
      return { viewerTitle: (t?.textContent ?? '').trim().slice(0, 24), metaPinBtn: document.querySelector('.viewer-meta button[title="取消置顶"]') !== null };
    })()`);
    step('P-1-selected', selected);

    // palette「取消置顶」Enter 键盘路径
    await ctrl(cdp, K.k); await sleep(400); await typeText(cdp, '取消置顶'); await sleep(450);
    await plain(cdp, K.enter); await sleep(1500);
    const at15 = await pinDump(cdp);
    await screenshot(cdp, join(SHOTS, 's-pin-02-after-enter-1500.png'));
    step('P-2-after-enter-1500ms', at15);
    for (let i = 0; i < 6; i++) {
      if (at15.pinTitleCount === 0) break;
      await sleep(500);
      const d = await pinDump(cdp);
      if (d.pinTitleCount === 0) { step('P-3-gone-at-window', { atMs: (i + 2) * 500 + 1500, ...d }); ev.finishedAt = new Date().toISOString(); return; }
    }
    const at45 = await pinDump(cdp);
    step('P-3-still-present-4500ms', at45);
    await screenshot(cdp, join(SHOTS, 's-pin-03-still-4500.png'));
    ev.finishedAt = new Date().toISOString();
    cdp.close();
  } catch (e) {
    ev.fatal = String(e?.message ?? e).slice(0, 400);
    console.error('FATAL:', e);
  } finally {
    const k = killTree(pid);
    await sleep(1500);
    ev.residue = residueCheck('electron.exe');
    writeFileSync(join(EVID, 'pin-probe.json'), JSON.stringify(ev, null, 1), 'utf8');
    console.log(`[done] pin-probe → pin-probe.json ｜ kill=${k} ｜ residue=${ev.residue}`);
  }
}

void main();