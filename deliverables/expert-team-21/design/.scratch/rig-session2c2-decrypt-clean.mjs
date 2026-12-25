/**
 * Phase 4 rig 会话 2c2——解密态表单 dump 补证 + 库面清洁复原（单实例）
 * 背景（缺陷登记续）：2c 实例因 (i) 切换器以原标题「加密走查」检索零命中（加密后 listAll 占位标题
 * 「加密笔记」为索引/切换器可见面——原标题零残留语义正确面）与 (ii) evalJS 页内表达式 node 变量
 * 简写泄漏（{ clickRes }/{ loc, dec }——本脚本一律纯页内表达式 + node 侧组装）致解密态表单 dump 缺证。
 * 本承载：
 * - C-1 切换器「加密笔记」占位标题族选笔记 → unlock 自动面 dump（三态表单②unlock：title/hints/
 *   inputs/空口令禁用/会话披露行逐字）；
 * - C-2 错误口令近场披露复核（encTarget/占位族载体）；
 * - C-3 正确口令解锁 → 可读 + 加密态动作行计数；
 * - C-4 入口④解密 → 解密态表单 dump（三态表单③decrypt：title/hints×1/inputs/零披露行面）→ 提交 → 复原；
 * - C-5 余留加密笔记循环解密清洁（badge 行逐条——unlock 面按需）→ 末态 badge 0；
 * - C-6 置顶复原重试（更长观测窗 3s+6×500ms——2b-3 观测窗内未落问题复核）。
 * 纪律：金丝雀；PID-scoped 树杀；真实库零触达；源码零改动。
 * 运行：node deliverables/expert-team-21/design/.scratch/rig-session2c2-decrypt-clean.mjs
 */
import {
  launchApp, waitCdp, keyCombo, pressKey, typeText,
  screenshot, sleep, killTree, residueCheck,
} from './rig-cdp-lib.mjs';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const RIG = 'C:/Users/87110/AppData/Local/Temp/kb-rig-0.21.0';
const USERDATA = join(RIG, 'userdata');
const SHOTS = 'E:/workspace/商城/knowledge-base/deliverables/expert-team-21/rig-0.21.0/shots';
const EVID = 'E:/workspace/商城/knowledge-base/deliverables/expert-team-21/rig-0.21.0/evidence';
const PORT = 9230;
const PASS = 'rig-pass-0225';
const ev = { session: 'session2c2-decrypt-clean', steps: [], startedAt: new Date().toISOString() };
const step = (name, data) => { ev.steps.push({ name, ...data }); console.log(`[step] ${name}: ${JSON.stringify(data).slice(0, 240)}`); };
const shot = async (cdp, name) => { const p = join(SHOTS, name); await screenshot(cdp, p); step('shot', { name }); return p; };
const run = async (name, fn) => { try { await fn(); } catch (e) { step(`${name}-ERROR`, { error: String(e?.message ?? e).slice(0, 300) }); } };
const K = { esc: { key: 'Escape', code: 'Escape', vk: 27 }, enter: { key: 'Enter', code: 'Enter', vk: 13 }, k: { key: 'k', code: 'KeyK', vk: 75 }, o: { key: 'o', code: 'KeyO', vk: 79 } };
const ctrl = (c, k) => keyCombo(c, { ...k, modifiers: 2 });
const plain = (c, k) => pressKey(c, k);

const switchSelect = async (cdp, fragment) => {
  await ctrl(cdp, K.o); await sleep(400); await typeText(cdp, fragment); await sleep(450); await plain(cdp, K.enter); await sleep(900);
};
const modalDump = (cdp) => cdp.evalJS(`(() => {
  const modal = document.querySelector('.modal');
  const hints = [...(modal?.querySelectorAll('.form-hint') ?? [])].map(h => h.textContent.trim());
  const inputs = [...(modal?.querySelectorAll('input[type=password]') ?? [])].map(i => i.id);
  const btn = modal?.querySelector('.modal-actions .btn-primary');
  return { modalPresent: modal !== null, title: modal?.querySelector('.modal-title')?.textContent ?? null,
           hints, hintCount: hints.length, inputs, submitDisabledEmpty: btn?.disabled ?? null, btnText: btn?.textContent ?? null };
})()`);
const submitWithPass = async (cdp) => {
  await cdp.evalJS(`document.getElementById('note-key-secret-input')?.focus()`);
  await typeText(cdp, PASS);
  await sleep(250);
  await cdp.evalJS(`document.querySelector('.modal-actions .btn-primary')?.click()`);
  await sleep(1400);
};

async function main() {
  const { child, pid } = launchApp({ userData: USERDATA, port: PORT, vaultLabel: 'vault-ui' });
  step('launch', { pid, port: PORT });
  try {
    await waitCdp(PORT, 45000);
    const cdp = await (async () => { const { cdpConnect } = await import('./rig-cdp-lib.mjs'); return cdpConnect(PORT); })();
    for (let i = 0; i < 150; i++) { try { if (await cdp.evalJS(`document.querySelector('.status-bar') !== null`)) break; } catch { /* 容错 */ } await sleep(200); }
    await sleep(1500);

    // C-1 unlock 自动面 dump（占位标题族检索）
    await run('C-1-unlock-dialog-dump', async () => {
      await switchSelect(cdp, '加密笔记');
      const dlg = await modalDump(cdp);
      await shot(cdp, 's2c2-01-unlock-dialog.png');
      step('C-1-unlock-dialog-dump', dlg);
    });
    // C-2 错误口令近场
    await run('C-2-wrong-pass', async () => {
      await cdp.evalJS(`document.getElementById('note-key-secret-input')?.focus()`);
      await typeText(cdp, 'wrong-pass-xyz');
      await sleep(250);
      await cdp.evalJS(`document.querySelector('.modal-actions .btn-primary')?.click()`);
      await sleep(900);
      const err = await cdp.evalJS(`(() => { const e = document.querySelector('.form-hint-error'); return { errorText: e?.textContent?.trim() ?? null, dialogStill: document.querySelector('.modal') !== null }; })()`);
      await shot(cdp, 's2c2-02-wrong-pass.png');
      step('C-2-wrong-pass', err);
    });
    // C-3 解锁可读 + 动作行计数
    await run('C-3-unlock-ok', async () => {
      await cdp.evalJS(`(() => { const i = document.getElementById('note-key-secret-input'); if (i) { i.focus(); i.select(); } return 'ok'; })()`);
      await typeText(cdp, PASS);
      await sleep(250);
      await cdp.evalJS(`document.querySelector('.modal-actions .btn-primary')?.click()`);
      await sleep(1300);
      const st = await cdp.evalJS(`(() => {
        const v = document.querySelector('.viewer');
        const acts = [...document.querySelectorAll('.viewer-actions button')];
        return { dialogClosed: document.querySelector('.modal') === null,
                 viewerHasBody: (v?.innerText ?? '').length > 60,
                 actionBtnCount: acts.length,
                 metaBadgeEnc: document.querySelector('.viewer-meta .badge-enc') !== null,
                 metaDecryptBtn: document.querySelector('.viewer-meta button[title^="解除加密"]') !== null };
      })()`);
      await shot(cdp, 's2c2-03-unlocked.png');
      step('C-3-unlock-ok', st);
    });
    // C-4 解密态表单 dump + 提交复原
    await run('C-4-decrypt-dialog', async () => {
      const clicked = await cdp.evalJS(`(() => { const b = document.querySelector('.viewer-meta button[title^="解除加密"]'); if (b) { b.click(); return 'clicked'; } return 'missing'; })()`);
      await sleep(800);
      const dlg = await modalDump(cdp);
      await shot(cdp, 's2c2-04-decrypt-dialog.png');
      step('C-4-decrypt-dialog', { clicked, ...dlg });
      await submitWithPass(cdp);
      const after = await cdp.evalJS(`(() => ({ badgeEncCount: document.querySelectorAll('.item-list .badge-enc').length, dialogClosed: document.querySelector('.modal') === null, statusMsg: document.querySelector('.status-msg')?.textContent?.trim() ?? null }))()`);
      step('C-4b-decrypt-after', after);
    });
    // C-5 余留加密笔记循环解密清洁
    await run('C-5-decrypt-loop', async () => {
      const log = [];
      for (let iter = 0; iter < 4; iter++) {
        const cnt = await cdp.evalJS(`document.querySelectorAll('.item-list .badge-enc').length`);
        if (cnt === 0) { log.push({ iter, badgeCount: cnt, done: true }); break; }
        const clicked = await cdp.evalJS(`(() => { const rows = [...document.querySelectorAll('.list-item')]; const enc = rows.filter(r => r.querySelector('.badge-enc')); if (enc.length) { enc[0].click(); return 'clicked'; } return 'none'; })()`);
        await sleep(1300);
        const mTitle = await cdp.evalJS(`document.querySelector('.modal-title')?.textContent ?? null`);
        if (mTitle === '笔记已加密') { await submitWithPass(cdp); }
        const hasDec = await cdp.evalJS(`(() => { const b = document.querySelector('.viewer-meta button[title^="解除加密"]'); if (b) { b.click(); return 'clicked'; } return 'missing'; })()`);
        await sleep(800);
        if (hasDec === 'clicked') { await submitWithPass(cdp); }
        log.push({ iter, badgeBefore: cnt, clicked, mTitle, hasDec });
      }
      const finalCnt = await cdp.evalJS(`document.querySelectorAll('.item-list .badge-enc').length`);
      step('C-5-decrypt-loop', { log, finalBadgeCount: finalCnt });
    });
    // C-6 置顶复原重试（长观测窗）
    await run('C-6-unpin-retry', async () => {
      await switchSelect(cdp, '置顶走查');
      await ctrl(cdp, K.k); await sleep(400); await typeText(cdp, '取消置顶'); await sleep(450);
      const clicked = await cdp.evalJS(`(() => { const r = [...document.querySelectorAll('.palette-results > *')].find(x => (x.textContent || '').includes('取消置顶')); if (r) { r.click(); return 'clicked'; } return 'missing'; })()`);
      await sleep(1500);
      let gone = await cdp.evalJS(`document.querySelector('.pin-section-title') === null`);
      for (let i = 0; i < 6 && !gone; i++) { await sleep(500); gone = await cdp.evalJS(`document.querySelector('.pin-section-title') === null`); }
      await plain(cdp, K.esc); await sleep(300);
      step('C-6-unpin-retry', { clicked, pinSectionGone: gone, windowMs: 4500 });
    });
    ev.finishedAt = new Date().toISOString();
    cdp.close();
  } catch (e) {
    ev.fatal = String(e?.message ?? e).slice(0, 400);
    console.error('FATAL:', e);
  } finally {
    const k = killTree(pid);
    await sleep(1500);
    ev.residue = residueCheck('electron.exe');
    writeFileSync(join(EVID, 'session2c2-decrypt-clean.json'), JSON.stringify(ev, null, 1), 'utf8');
    console.log(`[done] session2c2 → session2c2-decrypt-clean.json ｜ kill=${k} ｜ residue=${ev.residue}`);
  }
}

void main();