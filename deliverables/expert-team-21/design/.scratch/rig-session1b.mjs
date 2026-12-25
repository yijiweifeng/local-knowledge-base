/**
 * Phase 4 rig 会话 1b——会话 1 断点续查（S13-S16 补跑 + E 档补测 + C122 mod+j 面 + paneB/溢出登记）
 * 背景：会话 1（rig-session1-walk.mjs）S1-S12 全绿落证，S13 因模板字符串缺陷（'clicked-' + ${density}
 * 未引号化 → ReferenceError）中断；本会话以逐段 try/catch 续跑 S13-S16 并补 E 档义务缺测面：
 * - S17a/C122：mod+f 无选中态语义 → 全局 SearchBar 聚焦（同键两义 run 内分派——shortcut-table :347 双分支）+ search-kbd 键帽提示面；
 * - S17b/C122：mod+j 快速收集 → QuickCaptureOverlay + Esc 注册表关闭（零鼠标路径第四件）；
 * - S13：行高四值浏览器实测标定（compact/standard/loose 三密度 + 置顶标题 26 常量）±20% 偏差判定；
 * - S13c：五段 header（.list-view-switch 五 seg）单行宽度实测（E 档 266px<308px 算式面）+ 960px StatusBar 逐项累计宽度；
 * - S14：C121 100k 长文浏览器面（rAF 探针首屏/稳定时刻 + 滚动追加零跳动）；
 * - S15：ViewerEditor 动作行 17→18 拥挤面 + NoteKeyDialog 加密三态实流（空口令禁用/复输不一致禁用=防错/ busy 锁定/badge-enc）；
 * - S15d+S16：陈旧窗口实证笔记 GUI 加密 → 立即搜索旧标题/明文片段（GUI 面陈旧泄漏判定——core 级实证已另行承载）；
 * - S18：split 双 pane（ratio 0.5 只读 + paneBNoteId 零授权扩展面登记——tab-state :289 注释口径）；
 * - S18b：TabBar 溢出承载（§5.4 主承载 = 单行水平滚动；wrapped/下拉/pin 三式否决面）多标签实测。
 * 纪律：金丝雀 userdata 承用；PID-scoped 树杀；真实库零触达；源码零改动；末态密度恢复 standard。
 * 运行：node deliverables/expert-team-21/design/.scratch/rig-session1b.mjs
 */
import {
  launchApp, waitCdp, cdpConnect, keyCombo, pressKey, typeText,
  setViewport, clearViewport, screenshot, sleep, killTree, residueCheck,
} from './rig-cdp-lib.mjs';
import { writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const RIG = 'C:/Users/87110/AppData/Local/Temp/kb-rig-0.21.0';
const USERDATA = join(RIG, 'userdata');
const MANIFEST = 'E:/workspace/商城/knowledge-base/deliverables/expert-team-21/design/.scratch/rig-seed-manifest.json';
const SHOTS = 'E:/workspace/商城/knowledge-base/deliverables/expert-team-21/rig-0.21.0/shots';
const EVID = 'E:/workspace/商城/knowledge-base/deliverables/expert-team-21/rig-0.21.0/evidence';
const PORT = 9224;
const PASS = 'rig-pass-0225';
const ev = { session: 'session1b-walk', steps: [], startedAt: new Date().toISOString() };
const step = (name, data) => { ev.steps.push({ name, ...data }); console.log(`[step] ${name}: ${JSON.stringify(data).slice(0, 240)}`); };
const shot = async (cdp, name) => { const p = join(SHOTS, name); await screenshot(cdp, p); step('shot', { name }); return p; };
const run = async (name, fn) => { try { await fn(); } catch (e) { step(`${name}-ERROR`, { error: String(e?.message ?? e).slice(0, 300) }); } };

// 键位常量（与会话 1 同谱）
const K = {
  esc: { key: 'Escape', code: 'Escape', vk: 27 },
  enter: { key: 'Enter', code: 'Enter', vk: 13 },
  space: { key: ' ', code: 'Space', vk: 32 },
  k: { key: 'k', code: 'KeyK', vk: 75 }, o: { key: 'o', code: 'KeyO', vk: 79 },
  f: { key: 'f', code: 'KeyF', vk: 70 }, j: { key: 'j', code: 'KeyJ', vk: 74 },
};
const ctrl = (c, k) => keyCombo(c, { ...k, modifiers: 2 });
const plain = (c, k) => pressKey(c, k);
const clickRow = (cdp, text) => cdp.evalJS(`(() => { const t = [...document.querySelectorAll('.list-item')].find(r => r.textContent.includes(${JSON.stringify(text)})); if (t) { t.click(); return 'clicked'; } return 'missing'; })()`);

async function main() {
  const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
  const staleId = manifest.vaultUi?.ids?.stale ?? null;
  const { child, pid } = launchApp({ userData: USERDATA, port: PORT, vaultLabel: 'vault-ui' });
  step('launch', { pid, userData: USERDATA, port: PORT, staleId });
  try {
    await waitCdp(PORT, 45000);
    const cdp = await cdpConnect(PORT);
    ev.cdpConnected = true;
    await waitFor0(cdp);

    // ---- S0 状态承继登记（会话 1 S13 部分点击遗留 density=compact）----
    await run('S0-config-state', async () => {
      const cfg = JSON.parse(readFileSync(join(USERDATA, 'config.json'), 'utf8'));
      step('S0-config-state', { density: cfg.list?.density ?? null, theme: cfg.theme?.mode ?? null, carriedFromSession1PartialS13: true });
    });

    // ---- S17a C122 零鼠标：mod+f 无选中态 → 全局 SearchBar（同键两义分派分支②）----
    await run('S17a-modf-global', async () => {
      await ctrl(cdp, K.f);
      await sleep(450);
      const sf = await cdp.evalJS(`(() => { const a = document.activeElement; return { cls: a?.className ?? null, tag: a?.tagName ?? null, isGlobalSearch: (a?.className ?? '').includes('search-input') }; })()`);
      const kbdHint = await cdp.evalJS(`document.querySelector('.search-kbd')?.textContent ?? null`);
      await shot(cdp, 's1b-01-modf-global-searchbar.png');
      step('S17a-modf-global', { ...sf, searchKbdHint: kbdHint, semantics: '无选中态分支 → searchFocusTick → SearchBar 聚焦（shortcut-table :347 双分支面②）' });
      await plain(cdp, K.esc);
      await sleep(300);
    });

    // ---- S17b C122 零鼠标：mod+j 快速收集 ----
    await run('S17b-modj-capture', async () => {
      await ctrl(cdp, K.j);
      await sleep(550);
      const cap = await cdp.evalJS(`(() => { const ov = document.querySelector('.quick-capture-overlay'); const inp = document.querySelector('.quick-capture-input'); return { overlayPresent: ov !== null, inputFocused: document.activeElement === inp, activeCls: document.activeElement?.className ?? null, inputVisible: inp ? inp.getBoundingClientRect().width > 0 : false }; })()`);
      await shot(cdp, 's1b-02-quick-capture.png');
      step('S17b-modj-capture', cap);
      await plain(cdp, K.esc);
      await sleep(450);
      const gone = await cdp.evalJS(`document.querySelector('.quick-capture-overlay') === null`);
      step('S17b-esc-close', { overlayGone: gone, closeChannel: '注册表 closeTopLayer captureOverlay 层（禁自建监听约定）' });
    });

    // ---- S13 行高四值浏览器实测标定 ----
    await run('S13-row-calibration', async () => {
      const measureRows = async (density) => {
        await cdp.evalJS(`(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === '设置'); if (b) b.click(); return 'ok'; })()`);
        await sleep(500);
        const r = await cdp.evalJS(`(() => {
          const radios = [...document.querySelectorAll('input[name="list-density"]')];
          const idx = { compact: 0, standard: 1, loose: 2 }['${density}'];
          if (radios[idx]) { radios[idx].click(); return 'clicked-${density}'; }
          return 'missing:' + radios.length;
        })()`);
        await sleep(600);
        await plain(cdp, K.esc);
        await sleep(500);
        const m = await cdp.evalJS(`(() => {
          const sec = document.querySelector('.item-list[data-density]');
          const rows = [...document.querySelectorAll('.list-item')];
          const h = (el) => el ? Math.round(el.getBoundingClientRect().height * 10) / 10 : null;
          const withSnip = rows.filter(x => { const s = x.querySelector('.list-item-snippet'); return s && getComputedStyle(s).display !== 'none'; });
          const noSnip = rows.filter(x => { const s = x.querySelector('.list-item-snippet'); return !s || getComputedStyle(s).display === 'none'; });
          return { densityAttr: sec?.getAttribute('data-density') ?? null, rowCount: rows.length,
                   rowHeightsFirst8: rows.slice(0, 8).map(h),
                   withSnippetH: h(withSnip[0]), withoutSnippetH: h(noSnip[0]),
                   snippetHiddenCount: noSnip.length };
        })()`);
        return { density, radio: r, ...m };
      };
      const rowCal = [];
      for (const d of ['compact', 'standard', 'loose']) rowCal.push(await measureRows(d));
      const CONST = { COMPACT: 64, STANDARD: 108, LOOSE: 116, PIN_TITLE: 26 };
      // 偏差判定（±20% 义务面）：以「无摘要行高」对 COMPACT/LOOSE、「含摘要行高」对 STANDARD（standard 摘要行在位为默认形态）
      const judge = (measured, constant) => (measured == null ? null : +(((measured - constant) / constant) * 100).toFixed(1));
      const compactRow = rowCal[0]?.withoutSnippetH ?? rowCal[0]?.withSnippetH;
      const stdRow = rowCal[1]?.withSnippetH ?? rowCal[1]?.withoutSnippetH;
      const looseRow = rowCal[2]?.withSnippetH ?? rowCal[2]?.withoutSnippetH;
      step('S13-row-height-calibration', {
        rows: rowCal,
        constants: CONST,
        deviationPct: { compact: judge(compactRow, CONST.COMPACT), standard: judge(stdRow, CONST.STANDARD), loose: judge(looseRow, CONST.LOOSE) },
        withinPlusMinus20: [judge(compactRow, CONST.COMPACT), judge(stdRow, CONST.STANDARD), judge(looseRow, CONST.LOOSE)].every((v) => v !== null && Math.abs(v) <= 20),
      });
      await shot(cdp, 's1b-03-row-loose.png');
    });

    // ---- S13b 置顶标题高（常量 26）+ 置顶组渲染 ----
    await run('S13b-pin-title', async () => {
      await clickRow(cdp, '置顶走查笔记');
      await sleep(600);
      await ctrl(cdp, K.k); await sleep(350); await typeText(cdp, '置顶'); await sleep(400); await plain(cdp, K.enter); await sleep(900);
      const pin = await cdp.evalJS(`(() => { const p = document.querySelector('.pin-section-title'); return p ? { h: Math.round(p.getBoundingClientRect().height * 10) / 10, text: p.textContent.trim() } : null; })()`);
      await shot(cdp, 's1b-03b-pin-section.png');
      step('S13b-pin-title', { ...pin, constant: 26, deviationPct: pin ? +(((pin.h - 26) / 26) * 100).toFixed(1) : null });
      // 复原：取消置顶（palette 动作 label 随状态切换——取消置顶当前笔记）
      await ctrl(cdp, K.k); await sleep(350); await typeText(cdp, '取消置顶'); await sleep(400); await plain(cdp, K.enter); await sleep(700);
      const unpinned = await cdp.evalJS(`document.querySelector('.pin-section-title') === null`);
      step('S13b-unpin-restore', { pinSectionGone: unpinned });
    });

    // ---- S13c 五段 header 单行 + 960 StatusBar 累计宽度 ----
    await run('S13c-header-960', async () => {
      const segDump = () => cdp.evalJS(`(() => {
        const sw = document.querySelector('.list-view-switch');
        const segs = [...(sw?.querySelectorAll('.list-view-switch-seg') ?? [])];
        const tops = [...new Set(segs.map(s => Math.round(s.getBoundingClientRect().top)))];
        const parent = sw?.parentElement;
        return { segCount: segs.length, labels: segs.map(s => s.textContent.trim()),
                 switchW: sw ? Math.round(sw.getBoundingClientRect().width * 10) / 10 : null,
                 switchH: sw ? Math.round(sw.getBoundingClientRect().height) : null,
                 segWidths: segs.map(s => Math.round(s.getBoundingClientRect().width)),
                 singleLine: tops.length === 1, topTops: tops,
                 parentCls: parent?.className ?? null,
                 parentW: parent ? Math.round(parent.getBoundingClientRect().width) : null };
      })()`);
      const at1280 = await segDump();
      step('S13c-segments-1280', at1280);
      await setViewport(cdp, 960, 800);
      await sleep(800);
      const at960 = await segDump();
      const sb960 = await cdp.evalJS(`(() => {
        const bar = document.querySelector('.status-bar');
        const items = [...(bar?.querySelectorAll('.status-item') ?? [])].map(s => ({ text: s.textContent.trim().slice(0, 24), w: Math.round(s.getBoundingClientRect().width) }));
        const sum = items.reduce((a, b) => a + b.w, 0);
        return { barW: bar ? Math.round(bar.getBoundingClientRect().width) : null, barH: bar ? Math.round(bar.getBoundingClientRect().height) : null,
                 clientW: bar?.clientWidth ?? null, scrollW: bar?.scrollWidth ?? null,
                 items, itemsSumW: sum, fitsNoOverflow: sum <= (bar?.clientWidth ?? 0),
                 pageOverflowX: document.documentElement.scrollWidth > window.innerWidth + 2 };
      })()`);
      await shot(cdp, 's1b-04-narrow-960-header-statusbar.png');
      step('S13c-segments-960', at960);
      step('S13c-statusbar-960-widths', sb960);
      await clearViewport(cdp);
      await sleep(400);
    });

    // ---- S14 C121 100k 长文浏览器面 ----
    await run('S14-c121-100k', async () => {
      await clickRow(cdp, '待办走查');
      await sleep(800);
      await cdp.evalJS(`(() => {
        window.__rigProbe = { t0: null, samples: [], firstPaint: null };
        const tick = () => {
          const v = document.querySelector('.viewer');
          const txtLen = v ? (v.innerText || '').length : 0;
          const t = performance.now();
          if (window.__rigProbe.t0 === null && txtLen > 0) window.__rigProbe.t0 = t;
          if (window.__rigProbe.t0 !== null) {
            window.__rigProbe.samples.push({ t: Math.round(t - window.__rigProbe.t0), txtLen });
            if (window.__rigProbe.firstPaint === null && txtLen > 200) window.__rigProbe.firstPaint = Math.round(t - window.__rigProbe.t0);
          }
          if (window.__rigProbe.samples.length < 1200) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        return 'probe-armed';
      })()`);
      await sleep(200);
      const clicked = await clickRow(cdp, '十万字长文');
      await sleep(8000);
      const c121 = await cdp.evalJS(`(() => {
        const p = window.__rigProbe; if (!p || !p.samples.length) return { probe: 'empty' };
        const s = p.samples; const last = s[s.length - 1];
        const finalLen = last.txtLen;
        const stableIdx = s.findIndex(x => x.txtLen >= finalLen * 0.95);
        const stepN = Math.max(1, Math.floor(s.length / 12));
        const downsampled = []; for (let i = 0; i < s.length; i += stepN) downsampled.push(s[i]);
        return { firstPaintMs: p.firstPaint, sampleCount: s.length, downsampled, lastSample: last,
                 stableMs: stableIdx >= 0 ? s[stableIdx].t : null, finalTxtLen: finalLen,
                 viewerTextSnippet: (document.querySelector('.viewer')?.innerText ?? '').slice(0, 50) };
      })()`);
      await shot(cdp, 's1b-05-c121-100k.png');
      const scrollDump = await cdp.evalJS(`(() => {
        const v = document.querySelector('.viewer');
        let scroller = null;
        const cands = [v, v?.parentElement, v?.closest('.viewer-panes'), document.querySelector('.app-body')].filter(Boolean);
        for (const c of cands) { if (c.scrollHeight > c.clientHeight + 10) { scroller = c; break; } }
        scroller = scroller ?? v;
        const before = { top: scroller?.scrollTop ?? null, h: scroller?.scrollHeight ?? null };
        if (scroller) scroller.scrollTop = scroller.scrollHeight;
        return { before, cls: scroller?.className ?? null };
      })()`);
      await sleep(900);
      const afterScroll = await cdp.evalJS(`(() => {
        const v = document.querySelector('.viewer');
        let scroller = null;
        const cands = [v, v?.parentElement, v?.closest('.viewer-panes'), document.querySelector('.app-body')].filter(Boolean);
        for (const c of cands) { if (c.scrollHeight > c.clientHeight + 10) { scroller = c; break; } }
        scroller = scroller ?? v;
        return { top: scroller?.scrollTop ?? null, h: scroller?.scrollHeight ?? null };
      })()`);
      step('S14-c121-100k-browser', { clicked, ...c121, scrollBefore: scrollDump.before, scrollerCls: scrollDump.cls, afterScroll });
    });

    // ---- S15 ViewerEditor 动作行 + NoteKeyDialog 加密实流（加密走查笔记）----
    await run('S15-encrypt-flow', async () => {
      await clickRow(cdp, '加密走查笔记');
      await sleep(800);
      const acts = await cdp.evalJS(`(() => {
        const row = document.querySelector('.viewer-actions');
        const bs = [...(row?.querySelectorAll('button') ?? [])];
        return { count: bs.length, labels: bs.map(b => (b.getAttribute('title') ?? b.textContent.trim()).slice(0, 16)),
                 rowW: row ? Math.round(row.getBoundingClientRect().width) : null,
                 rowH: row ? Math.round(row.getBoundingClientRect().height) : null,
                 btnSumW: bs.reduce((a, b) => a + b.getBoundingClientRect().width, 0) };
      })()`);
      await shot(cdp, 's1b-06-viewer-actions.png');
      step('S15-viewer-actions', acts);
      const encClick = await cdp.evalJS(`(() => {
        const b = [...document.querySelectorAll('.viewer-actions button')].find(x => (x.getAttribute('title') ?? '').startsWith('加密笔记'));
        if (b) { b.click(); return 'clicked:' + b.getAttribute('title'); } return 'missing';
      })()`);
      await sleep(750);
      const dlg = await cdp.evalJS(`(() => {
        const modal = document.querySelector('.modal');
        return { modalPresent: modal !== null,
                 title: modal?.querySelector('.modal-title')?.textContent ?? null,
                 hints: [...(modal?.querySelectorAll('.form-hint') ?? [])].map(h => h.textContent.trim()),
                 pwInputIds: [...(modal?.querySelectorAll('input[type=password]') ?? [])].map(i => i.id),
                 submitDisabledEmpty: modal?.querySelector('.modal-actions .btn-primary')?.disabled ?? null };
      })()`);
      await shot(cdp, 's1b-07-notekey-dialog-encrypt.png');
      step('S15b-notekey-dialog', { encClick, ...dlg });
      // 防错面①：复输不一致 → 提交禁用
      await cdp.evalJS(`document.getElementById('note-key-pass-input')?.focus()`);
      await typeText(cdp, PASS);
      await cdp.evalJS(`document.getElementById('note-key-confirm-input')?.focus()`);
      await typeText(cdp, 'mismatch-xyz');
      await sleep(300);
      const mismatchDisabled = await cdp.evalJS(`document.querySelector('.modal-actions .btn-primary')?.disabled ?? null`);
      // 防错面②：复输一致 → 提交使能 → 点击 → busy 锁定
      await cdp.evalJS(`(() => { const i = document.getElementById('note-key-confirm-input'); if (i) { i.focus(); i.select(); } return 'ok'; })()`);
      await typeText(cdp, PASS);
      await sleep(300);
      const enabledNow = await cdp.evalJS(`(() => { const b = document.querySelector('.modal-actions .btn-primary'); return { disabled: b?.disabled ?? null, text: b?.textContent ?? null }; })()`);
      await cdp.evalJS(`document.querySelector('.modal-actions .btn-primary')?.click()`);
      await sleep(160);
      const busy1 = await cdp.evalJS(`(() => { const b = document.querySelector('.modal-actions .btn-primary'); return { text: b?.textContent ?? null, disabled: b?.disabled ?? null, passDisabled: document.getElementById('note-key-pass-input')?.disabled ?? null }; })()`);
      await shot(cdp, 's1b-08-notekey-busy.png');
      await sleep(2800);
      const afterEnc = await cdp.evalJS(`(() => {
        const badges = [...document.querySelectorAll('.badge-enc')];
        const rowOfBadge = badges[0]?.closest('.list-item');
        return { badgeEncCount: badges.length, badgeText: badges[0]?.textContent ?? null,
                 rowTitleText: rowOfBadge?.querySelector('.list-item-title')?.textContent?.trim()?.slice(0, 30) ?? null,
                 dialogClosed: document.querySelector('.modal') === null,
                 statusMsg: document.querySelector('.status-msg')?.textContent?.trim() ?? null };
      })()`);
      await shot(cdp, 's1b-09-after-encrypt-badge.png');
      step('S15c-encrypt-flow', { mismatchDisabled, enabledNow, busy1, ...afterEnc });
    });

    // ---- S15d 陈旧窗口实证笔记 GUI 加密（S16 前置）----
    await run('S15d-encrypt-stale', async () => {
      const clicked = await clickRow(cdp, '陈旧窗口实证笔记');
      await sleep(800);
      const encClick = await cdp.evalJS(`(() => {
        const b = [...document.querySelectorAll('.viewer-actions button')].find(x => (x.getAttribute('title') ?? '').startsWith('加密笔记'));
        if (b) { b.click(); return 'clicked'; } return 'missing';
      })()`);
      await sleep(750);
      await cdp.evalJS(`document.getElementById('note-key-pass-input')?.focus()`);
      await typeText(cdp, PASS);
      await cdp.evalJS(`document.getElementById('note-key-confirm-input')?.focus()`);
      await typeText(cdp, PASS);
      await sleep(300);
      await cdp.evalJS(`document.querySelector('.modal-actions .btn-primary')?.click()`);
      await sleep(3000);
      const state = await cdp.evalJS(`(() => {
        const badges = [...document.querySelectorAll('.badge-enc')];
        return { clickedRow: ${JSON.stringify('clicked')}, encClick, badgeEncCount: badges.length,
                 dialogClosed: document.querySelector('.modal') === null,
                 statusMsg: document.querySelector('.status-msg')?.textContent?.trim() ?? null };
      })()`);
      await shot(cdp, 's1b-10-stale-encrypted.png');
      step('S15d-encrypt-stale', { ...state, clicked });
    });

    // ---- S16 索引陈旧窗口 GUI 面判定（加密后立即搜索旧标题/明文片段）----
    await run('S16-index-stale-gui', async () => {
      // (a) IPC 面：window.kb.searchQuery（preload 白名单——与 SearchBar 同 IPC 通道）
      const ipcFrag = await cdp.evalJS(`window.kb.searchQuery('甲午机密').then(hits => ({ count: hits.length, ids: hits.map(h => h.id), snippets: hits.map(h => (h.snippet ?? '').slice(0, 70)) }))`);
      const ipcTitle = await cdp.evalJS(`window.kb.searchQuery('陈旧窗口实证').then(hits => ({ count: hits.length, ids: hits.map(h => h.id), snippets: hits.map(h => (h.snippet ?? '').slice(0, 70)) }))`);
      const leakIpc = (ipcFrag?.snippets ?? []).some(s => s.includes('甲午机密')) || (ipcFrag?.ids ?? []).includes(staleId);
      // (b) GUI 面：全局 SearchBar 实输（聚焦 → 输入 → 行渲染判定）
      await cdp.evalJS(`document.querySelector('.search-input')?.focus()`);
      await sleep(200);
      await typeText(cdp, '甲午机密');
      await sleep(1100);
      const guiRows = await cdp.evalJS(`(() => {
        const rows = [...document.querySelectorAll('.list-item')];
        return { hitCount: rows.length,
                 titles: rows.map(r => r.querySelector('.list-item-title')?.textContent?.trim().slice(0, 24)).slice(0, 6),
                 rowTextHasFragment: rows.some(r => (r.textContent || '').includes('甲午机密')),
                 badgeEncInHits: rows.some(r => r.querySelector('.badge-enc') !== null) };
      })()`);
      await shot(cdp, 's1b-11-gui-stale-search.png');
      await plain(cdp, K.esc);
      await sleep(400);
      // (c) 列表面新鲜度对照：陈旧笔记行 = 占位标题 + badge-enc（listAll 新鲜 vs 搜索索引陈旧）
      const contrast = await cdp.evalJS(`(() => {
        const badges = [...document.querySelectorAll('.badge-enc')];
        return { badgeCount: badges.length, rowsWithBadge: badges.map(b => b.closest('.list-item')?.querySelector('.list-item-title')?.textContent?.trim().slice(0, 20) ?? null) };
      })()`);
      step('S16-index-stale-gui', {
        staleId, ipcFragmentQuery: ipcFrag, ipcTitleQuery: ipcTitle, guiRows, contrast,
        leakIpc, leakGui: guiRows.rowTextHasFragment,
        verdict: leakIpc || guiRows.rowTextHasFragment ? 'GUI_LEAK_CONFIRMED' : 'no-leak-observed',
        note: '加密后未经 reindex 的搜索残留判定——GUI 面（core 级确定性实证 = rig-forensic-stale.ts 已承载：leakConfirmed true）',
      });
    });

    // ---- S18 split 双 pane + paneBNoteId 登记 ----
    await run('S18-split', async () => {
      const before = await cdp.evalJS(`(() => { const b = document.querySelector('.tab-bar-split'); return { title: b?.getAttribute('title') ?? null, pressed: b?.getAttribute('aria-pressed') ?? null }; })()`);
      await cdp.evalJS(`document.querySelector('.tab-bar-split')?.click()`);
      await sleep(700);
      const after = await cdp.evalJS(`(() => {
        const panes = document.querySelector('.viewer-panes');
        const b = document.querySelector('.tab-bar-split');
        return { panesPresent: panes !== null, ratio: panes?.getAttribute('data-split-ratio') ?? null,
                 viewerCount: document.querySelectorAll('.viewer').length,
                 btnTitle: b?.getAttribute('title') ?? null, pressed: b?.getAttribute('aria-pressed') ?? null };
      })()`);
      await shot(cdp, 's1b-12-split-panes.png');
      step('S18-split', { before, ...after,
        paneBRegistration: 'paneBNoteId 用户手势面 = 扩展面登记（tab-state.ts :281-287 零独立 paneB 选择器 UI 口径；App :456 守卫 null → 单 pane 退化）——本轮双 pane 验证面 = 容器/ratio/钮态三件',
      });
      await cdp.evalJS(`document.querySelector('.tab-bar-split')?.click()`);
      await sleep(400);
    });

    // ---- S18b TabBar 溢出承载多标签实测 ----
    await run('S18b-tabbar-overflow', async () => {
      for (const t of ['复习卡笔记 1', '本周活动笔记 3', '架构', '索引']) {
        const r = await clickRow(cdp, t);
        await sleep(500);
        if (r !== 'clicked') step('S18b-open-miss', { title: t, result: r });
      }
      await sleep(600);
      const tb = await cdp.evalJS(`(() => {
        const bar = document.querySelector('.tab-bar');
        const tabs = [...(bar?.querySelectorAll('[role=tab]') ?? [])];
        const split = bar?.querySelector('.tab-bar-split');
        const barR = bar?.getBoundingClientRect();
        return { tabCount: tabs.length, titles: tabs.map(t => t.textContent.trim().slice(0, 12)),
                 scrollW: bar?.scrollWidth ?? null, clientW: bar?.clientWidth ?? null,
                 overflowScroll: (bar?.scrollWidth ?? 0) > (bar?.clientWidth ?? 0),
                 singleRowH: barR ? Math.round(barR.height) : null,
                 splitAtTail: split ? Math.round(split.getBoundingClientRect().right - barR.right) : null,
                 closeBtns: [...(bar?.querySelectorAll('button') ?? [])].filter(b => (b.getAttribute('aria-label') ?? '').includes('关闭')).length };
      })()`);
      await shot(cdp, 's1b-13-tabbar-overflow.png');
      step('S18b-tabbar-overflow', { ...tb, overflowModeRuling: '§5.4 主承载裁定 = 单行水平滚动（容量算式 ≈2.3 枚 → 3 枚起溢出常态）；wrapped/下拉/pin 三式否决论证在册' });
    });

    // ---- 末态复原：密度 standard（默认档）----
    await run('restore-density', async () => {
      await cdp.evalJS(`(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === '设置'); if (b) b.click(); return 'ok'; })()`);
      await sleep(500);
      await cdp.evalJS(`(() => { const radios = [...document.querySelectorAll('input[name="list-density"]')]; if (radios[1]) { radios[1].click(); return 'standard'; } return 'missing'; })()`);
      await sleep(500);
      await plain(cdp, K.esc);
      await sleep(300);
      const cfg = JSON.parse(readFileSync(join(USERDATA, 'config.json'), 'utf8'));
      step('restore-density', { finalDensity: cfg.list?.density ?? null });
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
    writeFileSync(join(EVID, 'session1b-walk.json'), JSON.stringify(ev, null, 1), 'utf8');
    console.log(`\n[done] session1b → session1b-walk.json ｜ kill=${killRes} ｜ residue=${ev.residue}`);
  }
}

async function waitFor0(cdp) {
  for (let i = 0; i < 150; i++) {
    try { if (await cdp.evalJS(`document.querySelector('.status-bar') !== null`)) { await sleep(1200); return; } } catch { /* 启动期容错 */ }
    await sleep(200);
  }
  throw new Error('status-bar 等待超时');
}

void main();