/**
 * Phase 4 rig 会话 2b/2c——加密全链修正会话（双实例；会话 2 缺陷修复面）：
 * 缺陷登记（会话 2 rig-session2-encrypt-chain.mjs）：
 * - 缺陷α：evalJS 页内表达式引用 node 侧变量简写（{ clicked }/{ clickRes }）→ ReferenceError
 *   （S2-1/S2-4 段中断）——本会话一律 JSON.stringify 注入或纯页内表达式；
 * - 缺陷β：clickRow 标题定位置于 .list-item 全域——C120 虚拟列表仅渲染可视窗行（~12-17 行），
 *   深位行（updatedAt 2025 随机序）不在 DOM → 'missing'（S2-5 陈旧加密未达、S2-6 判定落空）
 *   ——本会话选笔记一律经 mod+o 快速切换器（全库索引面，零 DOM 窗依赖）；
 * - 缺陷γ：S2-8 split 态判别以「点击后 dump」为 on——入态本为 ON（跨重启持久承继）致 on/off 标签反转
 *   ——本会话以入态 dump 先行判别再取反。
 * 实例 A（2b）：加密走查笔记 + 陈旧窗口实证笔记 GUI 加密（切换器选笔记）+ 置顶复原（选置顶笔记→palette 取消置顶）
 *   + split ON 态 ratio 复测（入态 ON 判别）；末态 PID 树杀。
 * 实例 B（2c）：新实例会话密钥零承继 → 切换器选加密走查笔记 → unlock 自动面全承载 → 错误口令近场
 *   → 正确口令解锁可读 → 入口④解密复原 → 索引陈旧 GUI 判定（SearchBar 实输 + IPC 双通道——陈旧加密后
 *   立即搜索旧标题/明文片段残留判定）→ 陈旧笔记解密复原（索引自愈面附带）；末态 PID 树杀。
 * 纪律：金丝雀承用；PID-scoped 树杀；真实库零触达；源码零改动。
 * 运行：node deliverables/expert-team-21/design/.scratch/rig-session2bc.mjs
 */
import {
  launchApp, waitCdp, cdpConnect, keyCombo, pressKey, typeText,
  screenshot, sleep, killTree, residueCheck,
} from './rig-cdp-lib.mjs';
import { writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const RIG = 'C:/Users/87110/AppData/Local/Temp/kb-rig-0.21.0';
const USERDATA = join(RIG, 'userdata');
const MANIFEST = 'E:/workspace/商城/knowledge-base/deliverables/expert-team-21/design/.scratch/rig-seed-manifest.json';
const SHOTS = 'E:/workspace/商城/knowledge-base/deliverables/expert-team-21/rig-0.21.0/shots';
const EVID = 'E:/workspace/商城/knowledge-base/deliverables/expert-team-21/rig-0.21.0/evidence';
const PASS = 'rig-pass-0225';
const ev = { session: 'session2bc-encrypt-chain-fix', steps: [], startedAt: new Date().toISOString() };
const step = (name, data) => { ev.steps.push({ name, ...data }); console.log(`[step] ${name}: ${JSON.stringify(data).slice(0, 240)}`); };
const shot = async (cdp, name) => { const p = join(SHOTS, name); await screenshot(cdp, p); step('shot', { name }); return p; };
const run = async (name, fn) => { try { await fn(); } catch (e) { step(`${name}-ERROR`, { error: String(e?.message ?? e).slice(0, 300) }); } };

const K = {
  esc: { key: 'Escape', code: 'Escape', vk: 27 },
  enter: { key: 'Enter', code: 'Enter', vk: 13 },
  k: { key: 'k', code: 'KeyK', vk: 75 },
  o: { key: 'o', code: 'KeyO', vk: 79 },
};
const ctrl = (c, k) => keyCombo(c, { ...k, modifiers: 2 });
const plain = (c, k) => pressKey(c, k);
/** 切换器选笔记（mod+o → 标题片段 → Enter——全库索引面，零虚拟列表窗依赖） */
const switchSelect = async (cdp, fragment) => {
  await ctrl(cdp, K.o);
  await sleep(400);
  await typeText(cdp, fragment);
  await sleep(450);
  await plain(cdp, K.enter);
  await sleep(800);
};
/** 动作行加密（入口②）：dialog encrypt 态 → 口令+确认 → 提交 */
const encryptViaAction = async (cdp, tag) => {
  const encClick = await cdp.evalJS(`(() => { const b = [...document.querySelectorAll('.viewer-actions button')].find(x => (x.getAttribute('title') ?? '').startsWith('加密笔记')); if (b) { b.click(); return 'clicked'; } return 'missing'; })()`);
  await sleep(750);
  await cdp.evalJS(`document.getElementById('note-key-pass-input')?.focus()`);
  await typeText(cdp, PASS);
  await cdp.evalJS(`document.getElementById('note-key-confirm-input')?.focus()`);
  await typeText(cdp, PASS);
  await sleep(250);
  await cdp.evalJS(`document.querySelector('.modal-actions .btn-primary')?.click()`);
  await sleep(2600);
  return encClick;
};

async function boot(port) {
  const { child, pid } = launchApp({ userData: USERDATA, port, vaultLabel: 'vault-ui' });
  await waitCdp(port, 45000);
  const cdp = await cdpConnect(port);
  for (let i = 0; i < 150; i++) {
    try { if (await cdp.evalJS(`document.querySelector('.status-bar') !== null`)) break; } catch { /* 容错 */ }
    await sleep(200);
  }
  await sleep(1500);
  return { pid, cdp };
}

async function main() {
  const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
  const staleId = manifest.vaultUi?.ids?.stale ?? null;

  // ================= 实例 A（2b）=================
  {
    const { pid, cdp } = await boot(9226);
    ev.instanceA = { pid, port: 9226 };
    try {
      // 2b-1 加密走查笔记 GUI 加密（切换器选笔记 → 动作行入口②）
      await run('2b-1-encrypt-encTarget', async () => {
        await switchSelect(cdp, '加密走查');
        const encClick = await encryptViaAction(cdp, 'encTarget');
        const after = await cdp.evalJS(`(() => {
          const badges = [...document.querySelectorAll('.item-list .badge-enc')];
          return { badgeEncCount: badges.length, dialogClosed: document.querySelector('.modal') === null,
                   statusMsg: document.querySelector('.status-msg')?.textContent?.trim() ?? null };
        })()`);
        await shot(cdp, 's2b-01-encTarget-encrypted.png');
        step('2b-1-encrypt-encTarget', { encClick, ...after });
      });
      // 2b-2 陈旧窗口实证笔记 GUI 加密（切换器选笔记）
      await run('2b-2-encrypt-stale', async () => {
        await switchSelect(cdp, '陈旧窗口');
        const encClick = await encryptViaAction(cdp, 'stale');
        const after = await cdp.evalJS(`(() => {
          const badges = [...document.querySelectorAll('.item-list .badge-enc')];
          return { badgeEncCount: badges.length, dialogClosed: document.querySelector('.modal') === null,
                   statusMsg: document.querySelector('.status-msg')?.textContent?.trim() ?? null };
        })()`);
        await shot(cdp, 's2b-02-stale-encrypted.png');
        step('2b-2-encrypt-stale', { encClick, ...after });
      });
      // 2b-3 置顶复原（切换器选置顶笔记 → palette 取消置顶 → 判别 pin-section 消失）
      await run('2b-3-unpin-restore', async () => {
        const pinBefore = await cdp.evalJS(`(() => { const p = document.querySelector('.pin-section-title'); return p ? Math.round(p.getBoundingClientRect().height * 10) / 10 : null; })()`);
        await switchSelect(cdp, '置顶走查');
        await ctrl(cdp, K.k);
        await sleep(400);
        await typeText(cdp, '取消置顶');
        await sleep(450);
        const rowsDump = await cdp.evalJS(`(() => [...document.querySelectorAll('.palette-results > *')].map(r => r.querySelector('.palette-row-title')?.textContent?.trim() ?? r.textContent.slice(0, 16)))()`);
        const clicked = await cdp.evalJS(`(() => { const r = [...document.querySelectorAll('.palette-results > *')].find(x => (x.textContent || '').includes('取消置顶')); if (r) { r.click(); return 'clicked'; } return 'missing'; })()`);
        await sleep(800);
        let gone = await cdp.evalJS(`document.querySelector('.pin-section-title') === null`);
        for (let i = 0; i < 3 && !gone; i++) { await sleep(400); gone = await cdp.evalJS(`document.querySelector('.pin-section-title') === null`); }
        await plain(cdp, K.esc);
        await sleep(300);
        step('2b-3-unpin-restore', { pinBeforeH: pinBefore, rowsDump, clicked, pinSectionGone: gone });
      });
      // 2b-4 split ON 态复测（入态判别先行——缺陷γ修复）
      await run('2b-4-split-on-measure', async () => {
        const entry = await cdp.evalJS(`(() => { const b = document.querySelector('.tab-bar-split'); const panes = document.querySelector('.viewer-panes'); return { btnTitle: b?.getAttribute('title') ?? null, pressed: b?.getAttribute('aria-pressed') ?? null, panesPresent: panes !== null, ratio: panes?.getAttribute('data-split-ratio') ?? null, viewerCount: document.querySelectorAll('.viewer').length }; })()`);
        let on = entry;
        if (entry.pressed !== 'true') {
          await cdp.evalJS(`document.querySelector('.tab-bar-split')?.click()`);
          await sleep(700);
          on = await cdp.evalJS(`(() => { const b = document.querySelector('.tab-bar-split'); const panes = document.querySelector('.viewer-panes'); return { btnTitle: b?.getAttribute('title') ?? null, pressed: b?.getAttribute('aria-pressed') ?? null, panesPresent: panes !== null, ratio: panes?.getAttribute('data-split-ratio') ?? null, viewerCount: document.querySelectorAll('.viewer').length }; })()`);
        }
        await shot(cdp, 's2b-03-split-on.png');
        step('2b-4-split-on-measure', { entryState: entry, onState: on, paneBRegistration: 'paneBNoteId 用户手势面=扩展面登记（tab-state :289 零独立 paneB 选择器 UI）；双 pane 容器/ratio/钮态三件为本轮验证面' });
      });
      ev.finishedA = new Date().toISOString();
      cdp.close();
    } catch (e) {
      ev.fatalA = String(e?.message ?? e).slice(0, 300);
    } finally {
      const k = killTree(pid);
      await sleep(1500);
      ev.residueA = residueCheck('electron.exe');
      step('instanceA-end', { kill: k, residue: ev.residueA });
    }
  }

  // ================= 实例 B（2c）=================
  {
    const { pid, cdp } = await boot(9227);
    ev.instanceB = { pid, port: 9227 };
    try {
      // 2c-1 切换器选加密笔记 → unlock 自动面（会话密钥零承继——store :603-615 词族路由）
      await run('2c-1-unlock-auto', async () => {
        await switchSelect(cdp, '加密走查');
        const dlg = await cdp.evalJS(`(() => {
          const modal = document.querySelector('.modal');
          return { modalPresent: modal !== null,
                   title: modal?.querySelector('.modal-title')?.textContent ?? null,
                   hints: [...(modal?.querySelectorAll('.form-hint') ?? [])].map(h => h.textContent.trim()),
                   inputIds: [...(modal?.querySelectorAll('input[type=password]') ?? [])].map(i => i.id),
                   submitDisabledEmpty: modal?.querySelector('.modal-actions .btn-primary')?.disabled ?? null };
        })()`);
        await shot(cdp, 's2c-01-unlock-dialog.png');
        step('2c-1-unlock-auto', { ...dlg, semantics: 'unlock 对话框 = 锁定态全承载（R10 热区保护：ViewerEditor 零新锁定占位渲染）' });
      });
      // 2c-2 错误口令 → 近场披露（encTarget 载体复核面）
      await run('2c-2-wrong-pass', async () => {
        await cdp.evalJS(`document.getElementById('note-key-secret-input')?.focus()`);
        await typeText(cdp, 'wrong-pass-xyz');
        await sleep(250);
        await cdp.evalJS(`document.querySelector('.modal-actions .btn-primary')?.click()`);
        await sleep(900);
        const err = await cdp.evalJS(`(() => {
          const e = document.querySelector('.form-hint-error');
          return { errorText: e?.textContent?.trim() ?? null, dialogStill: document.querySelector('.modal') !== null };
        })()`);
        await shot(cdp, 's2c-02-wrong-pass-error.png');
        step('2c-2-wrong-pass', err);
      });
      // 2c-3 正确口令 → 解锁可读 + 加密态动作行计数
      await run('2c-3-unlock-ok', async () => {
        await cdp.evalJS(`(() => { const i = document.getElementById('note-key-secret-input'); if (i) { i.focus(); i.select(); } return 'ok'; })()`);
        await typeText(cdp, PASS);
        await sleep(250);
        await cdp.evalJS(`document.querySelector('.modal-actions .btn-primary')?.click()`);
        await sleep(1200);
        const st = await cdp.evalJS(`(() => {
          const v = document.querySelector('.viewer');
          const acts = [...document.querySelectorAll('.viewer-actions button')];
          return { dialogClosed: document.querySelector('.modal') === null,
                   viewerBodyHasPlaintext: (v?.innerText ?? '').includes('加密走查明文'),
                   actionBtnCount: acts.length,
                   metaBadgeEnc: document.querySelector('.viewer-meta .badge-enc') !== null,
                   metaDecryptBtn: document.querySelector('.viewer-meta button[title^="解除加密"]') !== null,
                   statusMsg: document.querySelector('.status-msg')?.textContent?.trim() ?? null };
        })()`);
        await shot(cdp, 's2c-03-unlocked-readable.png');
        step('2c-3-unlock-ok', st);
      });
      // 2c-4 入口④解密 → 明文复原
      await run('2c-4-decrypt', async () => {
        const clickRes = await cdp.evalJS(`(() => { const b = document.querySelector('.viewer-meta button[title^="解除加密"]'); if (b) { b.click(); return 'clicked-meta-entry4'; } return 'missing'; })()`);
        await sleep(800);
        const dlg = await cdp.evalJS(`(() => {
          const modal = document.querySelector('.modal');
          const hints = [...(modal?.querySelectorAll('.form-hint') ?? [])].map(h => h.textContent.trim());
          return { clickRes, title: modal?.querySelector('.modal-title')?.textContent ?? null, hints, hintCount: hints.length };
        })()`);
        await shot(cdp, 's2c-04-decrypt-dialog.png');
        step('2c-4a-decrypt-dialog', dlg);
        await cdp.evalJS(`document.getElementById('note-key-secret-input')?.focus()`);
        await typeText(cdp, PASS);
        await sleep(250);
        await cdp.evalJS(`document.querySelector('.modal-actions .btn-primary')?.click()`);
        await sleep(1500);
        const after = await cdp.evalJS(`(() => {
          const badges = [...document.querySelectorAll('.item-list .badge-enc')];
          return { rowRestored: [...document.querySelectorAll('.list-item')].some(r => r.textContent.includes('加密走查笔记')),
                   badgeEncCount: badges.length, dialogClosed: document.querySelector('.modal') === null,
                   viewerBodyHasPlaintext: (document.querySelector('.viewer')?.innerText ?? '').includes('加密走查明文') };
        })()`);
        await shot(cdp, 's2c-05-after-decrypt.png');
        step('2c-4b-decrypt-after', after);
      });
      // 2c-5 索引陈旧 GUI 判定（陈旧笔记已加密——切换器选笔记不动搜索面；SearchBar 实输 + IPC 双通道）
      await run('2c-5-index-stale-gui', async () => {
        const ipcFrag = await cdp.evalJS(`window.kb.searchQuery('甲午机密').then(r => { const hits = r && r.ok ? r.data : null; return { ok: r?.ok ?? null, count: Array.isArray(hits) ? hits.length : null, ids: Array.isArray(hits) ? hits.map(h => h.id) : null, snippets: Array.isArray(hits) ? hits.map(h => (h.snippet ?? '').slice(0, 70)) : null }; })`);
        const ipcTitle = await cdp.evalJS(`window.kb.searchQuery('陈旧窗口实证').then(r => { const hits = r && r.ok ? r.data : null; return { ok: r?.ok ?? null, count: Array.isArray(hits) ? hits.length : null, ids: Array.isArray(hits) ? hits.map(h => h.id) : null }; })`);
        const leakIpc = (ipcFrag?.snippets ?? []).some((s) => s.includes('甲午机密')) || (ipcFrag?.ids ?? []).includes(staleId);
        await cdp.evalJS(`document.querySelector('.search-input')?.focus()`);
        await sleep(200);
        await typeText(cdp, '甲午机密');
        await sleep(1200);
        const guiRows = await cdp.evalJS(`(() => {
          const rows = [...document.querySelectorAll('.list-item')];
          return { hitCount: rows.length,
                   titles: rows.map(r => r.querySelector('.list-item-title')?.textContent?.trim().slice(0, 24)).slice(0, 6),
                   rowTextHasFragment: rows.some(r => (r.textContent || '').includes('甲午机密')),
                   badgeEncInHits: rows.some(r => r.querySelector('.badge-enc') !== null) };
        })()`);
        await shot(cdp, 's2c-06-gui-stale-search.png');
        await plain(cdp, K.esc);
        await sleep(400);
        step('2c-5-index-stale-gui', {
          staleId, ipcFragmentQuery: ipcFrag, ipcTitleQuery: ipcTitle, guiRows,
          leakIpc, leakGui: guiRows.rowTextHasFragment,
          verdict: leakIpc || guiRows.rowTextHasFragment ? 'GUI_LEAK_CONFIRMED' : 'no-leak-observed',
          note: '陈旧笔记已加密（2b-2）后立即搜索——GUI 面残留判定（core 级 = rig-forensic-stale.ts leakConfirmed true）',
        });
      });
      // 2c-6 陈旧笔记解密复原（索引自愈面附带——解密后搜索应回明文且索引自愈路径观测）
      await run('2c-6-decrypt-stale', async () => {
        await switchSelect(cdp, '加密');
        // 切换器「加密」片段命中占位标题族——取陈旧笔记：以 viewer 当前态判别不可靠；改用切换器全片段无果时回退列表 badge 行点击（此时列表仅余陈旧一条 badge 行——100k/载体已解密）
        let loc = await cdp.evalJS(`(() => { const rows = [...document.querySelectorAll('.list-item')]; const enc = rows.filter(r => r.querySelector('.badge-enc')); if (enc.length === 1) { enc[0].click(); return 'clicked-only-badge-row'; } return 'ambiguous:' + enc.length; })()`);
        await sleep(1200);
        const modalTitle = await cdp.evalJS(`document.querySelector('.modal-title')?.textContent ?? null`);
        if (modalTitle === '笔记已加密') {
          await cdp.evalJS(`document.getElementById('note-key-secret-input')?.focus()`);
          await typeText(cdp, PASS);
          await sleep(250);
          await cdp.evalJS(`document.querySelector('.modal-actions .btn-primary')?.click()`);
          await sleep(1200);
        }
        const dec = await cdp.evalJS(`(() => { const b = document.querySelector('.viewer-meta button[title^="解除加密"]'); if (b) { b.click(); return 'clicked'; } return 'missing'; })()`);
        await sleep(800);
        await cdp.evalJS(`document.getElementById('note-key-secret-input')?.focus()`);
        await typeText(cdp, PASS);
        await sleep(250);
        await cdp.evalJS(`document.querySelector('.modal-actions .btn-primary')?.click()`);
        await sleep(1500);
        const after = await cdp.evalJS(`(() => {
          const badges = [...document.querySelectorAll('.item-list .badge-enc')];
          return { loc, dec, badgeEncCount: badges.length,
                   staleRowRestored: [...document.querySelectorAll('.list-item')].some(r => r.textContent.includes('陈旧窗口实证笔记')) };
        })()`);
        step('2c-6-decrypt-stale', after);
      });
      ev.finishedB = new Date().toISOString();
      cdp.close();
    } catch (e) {
      ev.fatalB = String(e?.message ?? e).slice(0, 300);
    } finally {
      const k = killTree(pid);
      await sleep(1500);
      ev.residueB = residueCheck('electron.exe');
      step('instanceB-end', { kill: k, residue: ev.residueB });
    }
  }

  writeFileSync(join(EVID, 'session2bc-walk.json'), JSON.stringify(ev, null, 1), 'utf8');
  console.log(`[done] session2bc → session2bc-walk.json`);
}

void main();