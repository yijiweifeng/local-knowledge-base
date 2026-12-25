/**
 * Phase 4 rig 会话 2——加密全链走查 + 索引陈旧 GUI 面判定 + 五操作表⑤ palette 路径实测
 * （vault-ui 承继态：加密走查笔记=已加密（会话 1b S15）、陈旧窗口实证笔记=明文（1b S15d 中断未加密）、
 * 置顶走查笔记=置顶态（1b S13b 复原未达）、split=OFF（1b S18 取反后持久）、density=standard）：
 * - S2-0 入态盘点（badge-enc/pin-section/split 钮态——兼 S13b 置顶标题高 26 常量补测）；
 * - S2-1 加密笔记点开 → unlock 对话框自动面（store.ts :603-615 词族路由——「ViewerEditor 零新
 *   锁定占位渲染（R10 热区保护）；unlock 对话框 = 锁定态全承载」语义实证）；
 * - S2-2 错误口令 → 近场三分类披露（classifyKeyError :43-56「密钥不正确，请重新输入。」族）；
 * - S2-3 正确口令 → 解锁 → 可读 + 提交成功路径重试联动（selection 语义）+ 加密态动作行计数（17→18 面）；
 * - S2-4 解密（viewer-meta badge-enc 邻位 [解密] btn-sm = 入口④）→ 明文复原 + badge 消失；
 * - S2-5 陈旧窗口实证笔记 GUI 加密（1b S15d 补跑——evalJS 变量作用域缺陷修复版）；
 * - S2-6 索引陈旧 GUI 判定（IPC 信封 {ok,data} 解包修复 + SearchBar 实输双通道——旧标题/明文片段残留判定）；
 * - S2-7 置顶复原（palette 行 DOM 点击避歧——取消置顶当前笔记）；
 * - S2-8 split ON 复测（ratio 0.5 + 容器 + 钮态；OFF 复原——跨重启持久性证据已在 1b S18 登记）；
 * - S2-9 五操作表⑤ palette 加密路径步数实测（载体=本周活动笔记 4；键击/点击分列）+ busy 60ms 捕获重试；
 *   S2-9b 同载体 palette 路径外解密复原（动作行入口②）。
 * 纪律：金丝雀承用；PID-scoped 树杀；真实库零触达；源码零改动；evalJS 注入一律 JSON.stringify。
 * 运行：node deliverables/expert-team-21/design/.scratch/rig-session2-encrypt-chain.mjs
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
const PORT = 9225;
const PASS = 'rig-pass-0225';
const ev = { session: 'session2-encrypt-chain', steps: [], startedAt: new Date().toISOString() };
const step = (name, data) => { ev.steps.push({ name, ...data }); console.log(`[step] ${name}: ${JSON.stringify(data).slice(0, 240)}`); };
const shot = async (cdp, name) => { const p = join(SHOTS, name); await screenshot(cdp, p); step('shot', { name }); return p; };
const run = async (name, fn) => { try { await fn(); } catch (e) { step(`${name}-ERROR`, { error: String(e?.message ?? e).slice(0, 300) }); } };

const K = {
  esc: { key: 'Escape', code: 'Escape', vk: 27 },
  enter: { key: 'Enter', code: 'Enter', vk: 13 },
  k: { key: 'k', code: 'KeyK', vk: 75 },
  f: { key: 'f', code: 'KeyF', vk: 70 },
};
const ctrl = (c, k) => keyCombo(c, { ...k, modifiers: 2 });
const plain = (c, k) => pressKey(c, k);
const clickRow = (cdp, text) => cdp.evalJS(`(() => { const t = [...document.querySelectorAll('.list-item')].find(r => r.textContent.includes(${JSON.stringify(text)})); if (t) { t.click(); return 'clicked'; } return 'missing'; })()`);
const fillNoteKey = async (cdp, pass, confirm) => {
  await cdp.evalJS(`document.getElementById('note-key-pass-input')?.focus()`);
  await typeText(cdp, pass);
  if (confirm !== undefined) {
    await cdp.evalJS(`document.getElementById('note-key-confirm-input')?.focus()`);
    await typeText(cdp, confirm);
  }
};

async function main() {
  const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
  const staleId = manifest.vaultUi?.ids?.stale ?? null;
  const { child, pid } = launchApp({ userData: USERDATA, port: PORT, vaultLabel: 'vault-ui' });
  step('launch', { pid, port: PORT, staleId, entryState: 'encTarget=encrypted(1b), stale=plaintext, pinned=置顶走查笔记, split=off, density=standard' });
  try {
    await waitCdp(PORT, 45000);
    const cdp = await cdpConnect(PORT);
    ev.cdpConnected = true;
    for (let i = 0; i < 150; i++) {
      try { if (await cdp.evalJS(`document.querySelector('.status-bar') !== null`)) break; } catch { /* 启动容错 */ }
      await sleep(200);
    }
    await sleep(1500);

    // ---- S2-0 入态盘点 + 置顶标题高补测（常量 26）----
    await run('S2-0-entry-state', async () => {
      const st = await cdp.evalJS(`(() => {
        const rows = [...document.querySelectorAll('.list-item')];
        const badges = [...document.querySelectorAll('.item-list .badge-enc')];
        const pin = document.querySelector('.pin-section-title');
        const split = document.querySelector('.tab-bar-split');
        return { rowCount: rows.length, badgeEncCount: badges.length,
                 badgeRowTitles: badges.map(b => b.closest('.list-item')?.querySelector('.list-item-title')?.textContent?.trim().slice(0, 20) ?? null),
                 pinTitle: pin ? { h: Math.round(pin.getBoundingClientRect().height * 10) / 10, text: pin.textContent.trim() } : null,
                 splitTitle: split?.getAttribute('title') ?? null, splitPressed: split?.getAttribute('aria-pressed') ?? null };
      })()`);
      step('S2-0-entry-state', { ...st, pinTitleDeviationPct: st.pinTitle ? +(((st.pinTitle.h - 26) / 26) * 100).toFixed(1) : null, pinTitleConstant: 26 });
    });

    // ---- S2-1 加密笔记点开 → unlock 自动面（锁定态全承载语义）----
    await run('S2-1-unlock-auto', async () => {
      const clicked = await cdp.evalJS(`(() => { const r = [...document.querySelectorAll('.list-item')].find(x => x.querySelector('.badge-enc')); if (r) { r.click(); return 'clicked-badge-row'; } return 'missing'; })()`);
      await sleep(1000);
      const dlg = await cdp.evalJS(`(() => {
        const modal = document.querySelector('.modal');
        return { clicked, modalPresent: modal !== null,
                 title: modal?.querySelector('.modal-title')?.textContent ?? null,
                 hints: [...(modal?.querySelectorAll('.form-hint') ?? [])].map(h => h.textContent.trim()),
                 inputIds: [...(modal?.querySelectorAll('input[type=password]') ?? [])].map(i => i.id),
                 submitDisabledEmpty: modal?.querySelector('.modal-actions .btn-primary')?.disabled ?? null,
                 viewerStillOldNote: (document.querySelector('.viewer')?.innerText ?? '').slice(0, 40) };
      })()`);
      await shot(cdp, 's2-01-unlock-dialog.png');
      step('S2-1-unlock-auto', { ...dlg, semantics: 'store.ts :603-615——readNote 抛「笔记已加密」→ openNoteKeyDialog(unlock) + return false 选择态零变更（R10 热区保护：ViewerEditor 零新锁定占位渲染，unlock 对话框=锁定态全承载）' });
    });

    // ---- S2-2 错误口令 → 近场三分类披露 ----
    await run('S2-2-wrong-pass', async () => {
      await cdp.evalJS(`document.getElementById('note-key-secret-input')?.focus()`);
      await typeText(cdp, 'wrong-pass-xyz');
      await sleep(250);
      const pre = await cdp.evalJS(`(() => { const b = document.querySelector('.modal-actions .btn-primary'); return { disabled: b?.disabled ?? null, text: b?.textContent ?? null }; })()`);
      await cdp.evalJS(`document.querySelector('.modal-actions .btn-primary')?.click()`);
      await sleep(900);
      const err = await cdp.evalJS(`(() => {
        const e = document.querySelector('.form-hint-error');
        return { errorText: e?.textContent?.trim() ?? null, dialogStill: document.querySelector('.modal') !== null,
                 inputRetained: (document.getElementById('note-key-secret-input')?.value ?? '').length };
      })()`);
      await shot(cdp, 's2-02-wrong-pass-error.png');
      step('S2-2-wrong-pass', { ...pre, ...err, expectedFamily: '密钥不正确，请重新输入。（classifyKeyError wrong-passphrase 近场文案）' });
    });

    // ---- S2-3 正确口令 → 解锁可读 + 动作行加密态计数 ----
    await run('S2-3-unlock-ok', async () => {
      await cdp.evalJS(`(() => { const i = document.getElementById('note-key-secret-input'); if (i) { i.focus(); i.select(); } return 'ok'; })()`);
      await typeText(cdp, PASS);
      await sleep(250);
      await cdp.evalJS(`document.querySelector('.modal-actions .btn-primary')?.click()`);
      await sleep(1200);
      const st = await cdp.evalJS(`(() => {
        const viewer = document.querySelector('.viewer');
        const acts = [...document.querySelectorAll('.viewer-actions button')];
        return { dialogClosed: document.querySelector('.modal') === null,
                 viewerBodyHasPlaintext: (viewer?.innerText ?? '').includes('加密走查明文'),
                 viewerSnippet: (viewer?.innerText ?? '').slice(0, 60),
                 actionBtnCount: acts.length,
                 actionLabelsTail: acts.slice(-4).map(b => (b.getAttribute('title') ?? b.textContent.trim()).slice(0, 18)),
                 metaBadgeEnc: document.querySelector('.viewer-meta .badge-enc') !== null,
                 metaDecryptBtn: document.querySelector('.viewer-meta button[title^="解除加密"]') !== null,
                 statusMsg: document.querySelector('.status-msg')?.textContent?.trim() ?? null };
      })()`);
      await shot(cdp, 's2-03-unlocked-readable.png');
      step('S2-3-unlock-ok', { ...st, row17to18Registration: 'iter-1 ITERATION-NOTES :27/:48——JSX 静态计数 pre 17 → post 18（实跑 DOM 计数对照）' });
    });

    // ---- S2-4 解密（入口④ viewer-meta 邻位）→ 明文复原 ----
    await run('S2-4-decrypt', async () => {
      const clickRes = await cdp.evalJS(`(() => { const b = document.querySelector('.viewer-meta button[title^="解除加密"]'); if (b) { b.click(); return 'clicked-meta-entry4'; } return 'missing'; })()`);
      await sleep(800);
      const dlg = await cdp.evalJS(`(() => {
        const modal = document.querySelector('.modal');
        return { clickRes, title: modal?.querySelector('.modal-title')?.textContent ?? null,
                 hints: [...(modal?.querySelectorAll('.form-hint') ?? [])].map(h => h.textContent.trim()),
                 hintCount: (modal?.querySelectorAll('.form-hint') ?? []).length,
                 inputIds: [...(modal?.querySelectorAll('input[type=password]') ?? [])].map(i => i.id) };
      })()`);
      await shot(cdp, 's2-04-decrypt-dialog.png');
      step('S2-4a-decrypt-dialog', dlg);
      await cdp.evalJS(`document.getElementById('note-key-secret-input')?.focus()`);
      await typeText(cdp, PASS);
      await sleep(250);
      await cdp.evalJS(`document.querySelector('.modal-actions .btn-primary')?.click()`);
      await sleep(1500);
      const after = await cdp.evalJS(`(() => {
        const rows = [...document.querySelectorAll('.list-item')];
        const restored = rows.find(r => r.textContent.includes('加密走查笔记'));
        const badges = [...document.querySelectorAll('.item-list .badge-enc')];
        return { rowRestoredTitle: restored?.querySelector('.list-item-title')?.textContent?.trim()?.slice(0, 20) ?? null,
                 badgeEncCountList: badges.length,
                 dialogClosed: document.querySelector('.modal') === null,
                 viewerBodyHasPlaintext: (document.querySelector('.viewer')?.innerText ?? '').includes('加密走查明文'),
                 statusMsg: document.querySelector('.status-msg')?.textContent?.trim() ?? null };
      })()`);
      await shot(cdp, 's2-05-after-decrypt.png');
      step('S2-4b-decrypt-after', after);
    });

    // ---- S2-5 陈旧窗口实证笔记 GUI 加密（1b S15d 补跑）----
    await run('S2-5-encrypt-stale', async () => {
      const clicked = await clickRow(cdp, '陈旧窗口实证笔记');
      await sleep(800);
      const encClick = await cdp.evalJS(`(() => { const b = [...document.querySelectorAll('.viewer-actions button')].find(x => (x.getAttribute('title') ?? '').startsWith('加密笔记')); if (b) { b.click(); return 'clicked'; } return 'missing'; })()`);
      await sleep(750);
      await fillNoteKey(cdp, PASS, PASS);
      await sleep(300);
      const preSubmit = await cdp.evalJS(`(() => { const b = document.querySelector('.modal-actions .btn-primary'); return { disabled: b?.disabled ?? null, text: b?.textContent ?? null }; })()`);
      await cdp.evalJS(`document.querySelector('.modal-actions .btn-primary')?.click()`);
      await sleep(60);
      const busy = await cdp.evalJS(`(() => { const b = document.querySelector('.modal-actions .btn-primary'); return { text: b?.textContent ?? null, disabled: b?.disabled ?? null, passDisabled: document.getElementById('note-key-pass-input')?.disabled ?? null }; })()`);
      await sleep(2600);
      const after = await cdp.evalJS(`(() => {
        const badges = [...document.querySelectorAll('.item-list .badge-enc')];
        return { badgeEncCount: badges.length, dialogClosed: document.querySelector('.modal') === null,
                 statusMsg: document.querySelector('.status-msg')?.textContent?.trim() ?? null,
                 staleRowNow: [...document.querySelectorAll('.list-item')].some(r => (r.textContent || '').includes('陈旧窗口实证')) };
      })()`);
      await shot(cdp, 's2-06-stale-encrypted.png');
      step('S2-5-encrypt-stale', { clicked, encClick, preSubmit, busy, ...after });
    });

    // ---- S2-6 索引陈旧 GUI 判定（IPC 信封解包 + SearchBar 双通道）----
    await run('S2-6-index-stale-gui', async () => {
      const ipcFrag = await cdp.evalJS(`window.kb.searchQuery('甲午机密').then(r => { const hits = r && r.ok ? r.data : null; return { ok: r?.ok ?? null, error: r?.ok ? null : (r?.error ?? null), count: Array.isArray(hits) ? hits.length : null, ids: Array.isArray(hits) ? hits.map(h => h.id) : null, snippets: Array.isArray(hits) ? hits.map(h => (h.snippet ?? '').slice(0, 70)) : null }; })`);
      const ipcTitle = await cdp.evalJS(`window.kb.searchQuery('陈旧窗口实证').then(r => { const hits = r && r.ok ? r.data : null; return { ok: r?.ok ?? null, count: Array.isArray(hits) ? hits.length : null, ids: Array.isArray(hits) ? hits.map(h => h.id) : null, snippets: Array.isArray(hits) ? hits.map(h => (h.snippet ?? '').slice(0, 70)) : null }; })`);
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
      await shot(cdp, 's2-07-gui-stale-search.png');
      await plain(cdp, K.esc);
      await sleep(400);
      step('S2-6-index-stale-gui', {
        staleId, ipcFragmentQuery: ipcFrag, ipcTitleQuery: ipcTitle, guiRows,
        leakIpc, leakGui: guiRows.rowTextHasFragment,
        verdict: leakIpc || guiRows.rowTextHasFragment ? 'GUI_LEAK_CONFIRMED' : 'no-leak-observed',
        note: '加密后未经 reindex 的搜索残留——GUI 面（core 级确定性实证 = rig-forensic-stale.ts：leakConfirmed true / selfHealOnDecrypt true / 密文 parseFull 抛「front-matter 缺少 id」）',
      });
    });

    // ---- S2-7 置顶复原（palette 行 DOM 点击避歧）----
    await run('S2-7-unpin-restore', async () => {
      await ctrl(cdp, K.k);
      await sleep(400);
      await typeText(cdp, '取消置顶');
      await sleep(450);
      const rowsDump = await cdp.evalJS(`(() => [...document.querySelectorAll('.palette-results > *')].map(r => ({ title: r.querySelector('.palette-row-title')?.textContent?.trim() ?? r.textContent.slice(0, 16), kbd: r.querySelector('kbd.kbd')?.textContent ?? null })))()`);
      const clicked = await cdp.evalJS(`(() => { const r = [...document.querySelectorAll('.palette-results > *')].find(x => (x.textContent || '').includes('取消置顶')); if (r) { r.click(); return 'clicked'; } return 'missing'; })()`);
      await sleep(800);
      let gone = await cdp.evalJS(`document.querySelector('.pin-section-title') === null`);
      for (let i = 0; i < 3 && !gone; i++) { await sleep(400); gone = await cdp.evalJS(`document.querySelector('.pin-section-title') === null`); }
      await plain(cdp, K.esc);
      await sleep(300);
      step('S2-7-unpin-restore', { rowsDump, clicked, pinSectionGone: gone });
    });

    // ---- S2-8 split ON 复测（ratio 0.5 + 容器 + 钮态）----
    await run('S2-8-split-on', async () => {
      const before = await cdp.evalJS(`(() => { const b = document.querySelector('.tab-bar-split'); return { title: b?.getAttribute('title') ?? null, pressed: b?.getAttribute('aria-pressed') ?? null }; })()`);
      await cdp.evalJS(`document.querySelector('.tab-bar-split')?.click()`);
      await sleep(700);
      const on = await cdp.evalJS(`(() => {
        const panes = document.querySelector('.viewer-panes');
        const b = document.querySelector('.tab-bar-split');
        return { panesPresent: panes !== null, ratio: panes?.getAttribute('data-split-ratio') ?? null,
                 viewerCount: document.querySelectorAll('.viewer').length,
                 title: b?.getAttribute('title') ?? null, pressed: b?.getAttribute('aria-pressed') ?? null };
      })()`);
      await shot(cdp, 's2-08-split-on.png');
      await cdp.evalJS(`document.querySelector('.tab-bar-split')?.click()`);
      await sleep(500);
      const off = await cdp.evalJS(`(() => { const b = document.querySelector('.tab-bar-split'); return { title: b?.getAttribute('title') ?? null, pressed: b?.getAttribute('aria-pressed') ?? null }; })()`);
      step('S2-8-split-on', { before, on, offRestored: off, persistenceNote: '1b S18 before 态 = pressed true 承继会话 1 末态 → split 跨重启持久装载实证（iter-4 AC「ratio 持久→重启装载」rig 面）' });
    });

    // ---- S2-9 五操作表⑤ palette 加密路径（载体=本周活动笔记 4）----
    await run('S2-9-op5-palette-encrypt', async () => {
      const t0 = Date.now();
      const counts = { clicks: 0, combos: 0, chars: 0, enters: 0 };
      // 前置：选中载体笔记（1 点击）
      const sel = await clickRow(cdp, '本周活动笔记 4');
      await sleep(700);
      counts.clicks += 1;
      // 步 1：mod+k 命令面板
      await ctrl(cdp, K.k); await sleep(400); counts.combos += 1;
      // 步 2：输入「加密」过滤
      await typeText(cdp, '加密'); await sleep(450); counts.chars += 2;
      const rowsDump = await cdp.evalJS(`(() => [...document.querySelectorAll('.palette-results > *')].map(r => ({ title: r.querySelector('.palette-row-title')?.textContent?.trim() ?? r.textContent.slice(0, 16), kbd: r.querySelector('kbd.kbd')?.textContent ?? null })))()`);
      // 步 3：Enter 选中加密动作（行序判别——dump 后 Enter）
      await plain(cdp, K.enter); await sleep(750); counts.enters += 1;
      const dlgOpen = await cdp.evalJS(`(() => { const m = document.querySelector('.modal'); return { title: m?.querySelector('.modal-title')?.textContent ?? null, mode: m ? 'open' : 'closed' }; })()`);
      // 步 4：口令输入（autoFocus 已在 pass 框）
      await typeText(cdp, PASS); counts.chars += PASS.length; await sleep(200);
      await cdp.evalJS(`document.getElementById('note-key-confirm-input')?.focus()`);
      await typeText(cdp, PASS); counts.chars += PASS.length; await sleep(200);
      // 步 5：Enter 提交（输入框惯例 Enter=提交）
      await cdp.evalJS(`document.getElementById('note-key-confirm-input')?.focus()`);
      await plain(cdp, K.enter); await sleep(60); counts.enters += 1;
      const busy = await cdp.evalJS(`(() => { const b = document.querySelector('.modal-actions .btn-primary'); return { text: b?.textContent ?? null, disabled: b?.disabled ?? null }; })()`);
      await sleep(2600);
      const after = await cdp.evalJS(`(() => {
        const badges = [...document.querySelectorAll('.item-list .badge-enc')];
        return { badgeEncCount: badges.length, dialogClosed: document.querySelector('.modal') === null,
                 statusMsg: document.querySelector('.status-msg')?.textContent?.trim() ?? null };
      })()`);
      const elapsed = Date.now() - t0;
      await shot(cdp, 's2-09-op5-palette-encrypt.png');
      step('S2-9-op5-palette-encrypt', { sel, rowsDump, dlgOpen, busy60ms: busy, ...after, counts, elapsedMs: elapsed,
        caliber: '键击/点击分列（test-plan §7.3 测量法）；载体现有明文笔记（避免新建路径变量——新建面归会话 3 功能地图）' });
    });

    // ---- S2-9b 载体解密复原（动作行入口②双态「解密」）----
    await run('S2-9b-restore-carrier', async () => {
      // 载体定位判别：S2-9 提交后选中态仍在载体（加密零选择变更）——先试当前 viewer 动作行；
      // 回退面：sort=updated 倒序 → 载体（updatedAt=种子 now 最新）= 首条 badge 行（陈旧笔记 2025 随机序深位）
      let st = await cdp.evalJS(`(() => {
        const v = document.querySelector('.viewer');
        const acts = [...document.querySelectorAll('.viewer-actions button')];
        const dec = acts.find(b => (b.getAttribute('title') ?? '').startsWith('解除加密'));
        return { decryptBtnPresent: dec !== null, bodySnippet: (v?.innerText ?? '').slice(0, 50) };
      })()`);
      let found = st.decryptBtnPresent ? 'current-selection' : 'fallback';
      if (!st.decryptBtnPresent) {
        found = await cdp.evalJS(`(() => {
          const rows = [...document.querySelectorAll('.list-item')];
          const enc = rows.filter(r => r.querySelector('.badge-enc'));
          if (enc.length) { enc[0].click(); return 'clicked-first-badge-row'; }
          return 'no-badge-rows';
        })()`);
        await sleep(1200); // 点开可能触发 unlock 自动面（会话密钥零渲染层——readNote 抛密文路由）
        st = await cdp.evalJS(`(() => {
          const modal = document.querySelector('.modal');
          const v = document.querySelector('.viewer');
          const acts = [...document.querySelectorAll('.viewer-actions button')];
          const dec = acts.find(b => (b.getAttribute('title') ?? '').startsWith('解除加密'));
          return { decryptBtnPresent: dec !== null, modalTitle: modal?.querySelector('.modal-title')?.textContent ?? null,
                   bodySnippet: (v?.innerText ?? '').slice(0, 50) };
        })()`);
        // 若落入 unlock 面（readNote 密文路由）：先解锁再走动作行解密
        if (st.modalTitle === '笔记已加密') {
          await cdp.evalJS(`document.getElementById('note-key-secret-input')?.focus()`);
          await typeText(cdp, PASS);
          await sleep(250);
          await cdp.evalJS(`document.querySelector('.modal-actions .btn-primary')?.click()`);
          await sleep(1200);
          st = await cdp.evalJS(`(() => {
            const acts = [...document.querySelectorAll('.viewer-actions button')];
            const dec = acts.find(b => (b.getAttribute('title') ?? '').startsWith('解除加密'));
            return { decryptBtnPresent: dec !== null };
          })()`);
        }
      }
      if (st.decryptBtnPresent) {
        await cdp.evalJS(`(() => { const b = [...document.querySelectorAll('.viewer-actions button')].find(x => (x.getAttribute('title') ?? '').startsWith('解除加密')); b?.click(); return 'ok'; })()`);
        await sleep(750);
        await cdp.evalJS(`document.getElementById('note-key-secret-input')?.focus()`);
        await typeText(cdp, PASS);
        await sleep(250);
        await cdp.evalJS(`document.querySelector('.modal-actions .btn-primary')?.click()`);
        await sleep(1500);
      }
      const final = await cdp.evalJS(`(() => {
        const badges = [...document.querySelectorAll('.item-list .badge-enc')];
        return { badgeEncCount: badges.length, dialogClosed: document.querySelector('.modal') === null,
                 carrierRowRestored: [...document.querySelectorAll('.list-item')].some(r => r.textContent.includes('本周活动笔记 4')) };
      })()`);
      await shot(cdp, 's2-10-carrier-restored.png');
      step('S2-9b-restore-carrier', { found, st, ...final, expect: 'badge 余 1（陈旧笔记保持加密——S2-6 证据面保留）+ 载行标题复原' });
    });

    ev.finishedAt = new Date().toISOString();
    cdp.close();
  } catch (e) {
    ev.fatal = String(e?.message ?? e).slice(0, 400);
    console.error('FATAL:', e);
  } finally {
    const killRes = killTree(pid);
    ev.kill = killRes;
    await sleep(1500);
    ev.residue = residueCheck('electron.exe');
    writeFileSync(join(EVID, 'session2-encrypt-chain.json'), JSON.stringify(ev, null, 1), 'utf8');
    console.log(`\n[done] session2 → session2-encrypt-chain.json ｜ kill=${killRes} ｜ residue=${ev.residue}`);
  }
}

void main();