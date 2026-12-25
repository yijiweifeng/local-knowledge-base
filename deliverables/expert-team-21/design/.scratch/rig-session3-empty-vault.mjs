/**
 * Phase 4 rig 会话 3——空库冷启动功能地图走查 + 空态词族渲染（量化轨指标②承载）
 * （userdata-empty 金丝雀 + vault-empty 空库；诚实口径：单人产品无外部测试用户——
 * 脚本化走查替代，test-plan §7.3 指标②：从零知识出发仅凭应用内引导完成四事）：
 * - S3-0 冷启动计时（launch→CDP 可达→status-bar 就绪三段 ms）+ 入态盘点（StatusBar 0 条语义）；
 * - S3-0b 空态词族渲染盘点（列表空态/周度「本周还没有动静」/复习「今天没有要复习的卡片」/
 *   日历日面板提示/数据库——EmptyState 统一形态 C16 先例 + R11 单面收敛文案逐字 dump）；
 * - S3-1 四事①建笔记（探索点击数/键击数/耗时——应用内引导面：顶栏「新建笔记」+ 空态行动按钮判别）；
 * - S3-2 四事②搜索（空库搜索态 + 建笔记后复搜命中）；
 * - S3-3 四事③切视图（分段五段逐段空态/内容面）；
 * - S3-4 四事④进复习入口（palette 路径——双入口同达判别）；
 * - C122 冷态发现性面：search-kbd 提示/palette 空查询行/StatusBar 快捷键暴露。
 * 纪律：金丝雀 userdata-empty；PID-scoped 树杀；真实库零触达；源码零改动。
 * 运行：node deliverables/expert-team-21/design/.scratch/rig-session3-empty-vault.mjs
 */
import {
  launchApp, waitCdp, cdpConnect, keyCombo, pressKey, typeText,
  screenshot, sleep, killTree, residueCheck,
} from './rig-cdp-lib.mjs';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const RIG = 'C:/Users/87110/AppData/Local/Temp/kb-rig-0.21.0';
const USERDATA = join(RIG, 'userdata-empty');
const SHOTS = 'E:/workspace/商城/knowledge-base/deliverables/expert-team-21/rig-0.21.0/shots';
const EVID = 'E:/workspace/商城/knowledge-base/deliverables/expert-team-21/rig-0.21.0/evidence';
const PORT = 9228;
const ev = { session: 'session3-empty-vault', steps: [], startedAt: new Date().toISOString() };
const step = (name, data) => { ev.steps.push({ name, ...data }); console.log(`[step] ${name}: ${JSON.stringify(data).slice(0, 240)}`); };
const shot = async (cdp, name) => { const p = join(SHOTS, name); await screenshot(cdp, p); step('shot', { name }); return p; };
const run = async (name, fn) => { try { await fn(); } catch (e) { step(`${name}-ERROR`, { error: String(e?.message ?? e).slice(0, 300) }); } };

const K = {
  esc: { key: 'Escape', code: 'Escape', vk: 27 },
  enter: { key: 'Enter', code: 'Enter', vk: 13 },
  s: { key: 's', code: 'KeyS', vk: 83 },
  k: { key: 'k', code: 'KeyK', vk: 75 },
  f: { key: 'f', code: 'KeyF', vk: 70 },
};
const ctrl = (c, k) => keyCombo(c, { ...k, modifiers: 2 });
const plain = (c, k) => pressKey(c, k);
const segClick = (cdp, label) => cdp.evalJS(`(() => { const b = [...document.querySelectorAll('.list-view-switch-seg')].find(x => x.textContent.trim() === ${JSON.stringify(label)}); if (b) { b.click(); return 'clicked'; } return 'missing'; })()`);

async function main() {
  const tLaunch = Date.now();
  const { child, pid } = launchApp({ userData: USERDATA, port: PORT, vaultLabel: 'vault-empty' });
  step('launch', { pid, port: PORT });
  try {
    await waitCdp(PORT, 45000);
    const tCdp = Date.now();
    const cdp = await cdpConnect(PORT);
    let tBar = null;
    for (let i = 0; i < 150; i++) {
      try { if (await cdp.evalJS(`document.querySelector('.status-bar') !== null`)) { tBar = Date.now(); break; } } catch { /* 容错 */ }
      await sleep(100);
    }
    await sleep(1200);
    step('S3-0-cold-start', {
      launchToCdpMs: tCdp - tLaunch, cdpToStatusBarMs: tBar ? tBar - tCdp : null, totalMs: (tBar ?? Date.now()) - tLaunch,
    });

    // ---- S3-0b 空态词族盘点（建笔记前）----
    await run('S3-0b-empty-family', async () => {
      const entry = await cdp.evalJS(`(() => {
        const sb = [...(document.querySelectorAll('.status-bar .status-item') ?? [])].map(s => s.textContent.trim());
        const empty = document.querySelector('.list-empty');
        const topBtns = [...(document.querySelectorAll('.top-bar button, header button') ?? [])].map(b => b.textContent.trim()).filter(Boolean).slice(0, 10);
        return { statusBarItems: sb, listEmptyText: empty?.textContent?.trim() ?? null,
                 listEmptyButtons: [...(empty?.querySelectorAll('button') ?? [])].map(b => b.textContent.trim()),
                 searchKbdHint: document.querySelector('.search-kbd')?.textContent ?? null, topBtns };
      })()`);
      await shot(cdp, 's3-01-cold-empty-list.png');
      step('S3-0b-entry', entry);
      const weekly = await (async () => { await segClick(cdp, '周度回顾'); await sleep(700); return cdp.evalJS(`(() => { const w = document.querySelector('.weekly-view'); return { present: w !== null, text: (w?.innerText ?? '').slice(0, 200) }; })()`); })();
      await shot(cdp, 's3-02-weekly-empty.png');
      step('S3-0b-weekly-empty', weekly);
      const review = await (async () => { await segClick(cdp, '复习视图'); await sleep(900); return cdp.evalJS(`(() => { const r = document.querySelector('.review-session, [class*=review]'); return { present: r !== null, text: (r?.innerText ?? '').slice(0, 200) }; })()`); })();
      await shot(cdp, 's3-03-review-empty.png');
      step('S3-0b-review-empty', review);
      const cal = await (async () => { await segClick(cdp, '日历'); await sleep(600); return cdp.evalJS(`(() => { const c = document.querySelector('.calendar-view'); return { present: c !== null, hint: (c?.innerText ?? '').slice(0, 120) }; })()`); })();
      step('S3-0b-calendar', cal);
      const db = await (async () => { await segClick(cdp, '数据库'); await sleep(600); return cdp.evalJS(`(() => { const d = document.querySelector('[class*=database]'); return { present: d !== null, text: (d?.innerText ?? '').slice(0, 120) }; })()`); })();
      step('S3-0b-database', db);
      await segClick(cdp, '列表');
      await sleep(500);
    });

    // ---- S3-1 四事①：建笔记（应用内引导面）----
    await run('S3-1-create-note', async () => {
      const t0 = Date.now();
      const counts = { clicks: 0, combos: 0, chars: 0, saves: 0 };
      // 引导面判别：顶栏「新建笔记」主按钮（首见可见）
      const guideDump = await cdp.evalJS(`(() => {
        const btn = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === '新建笔记');
        const empty = document.querySelector('.list-empty');
        return { topNewBtn: btn !== null, emptyActionButtons: [...(empty?.querySelectorAll('button') ?? [])].map(b => b.textContent.trim()) };
      })()`);
      await cdp.evalJS(`(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === '新建笔记'); if (b) b.click(); return 'ok'; })()`);
      counts.clicks += 1;
      await sleep(800);
      const editorState = await cdp.evalJS(`(() => {
        const ed = document.querySelector('.markdown-editor, .editor, textarea');
        return { editorPresent: ed !== null, cls: ed?.className ?? null, editing: document.body.innerText.includes('保存') };
      })()`);
      // 输入标题+正文（首行标题惯例面）
      await typeText(cdp, '功能地图载体笔记');
      counts.chars += 8;
      await typeText(cdp, '\n\n这是空库冷启动功能地图走查的载体正文。');
      counts.chars += 22;
      // 保存：mod+s（快捷键表 editor.save）
      await ctrl(cdp, K.s);
      counts.combos += 1; counts.saves += 1;
      await sleep(1200);
      const after = await cdp.evalJS(`(() => {
        const rows = [...document.querySelectorAll('.list-item')];
        return { rowCount: rows.length, firstTitle: rows[0]?.querySelector('.list-item-title')?.textContent?.trim() ?? null,
                 statusMsg: document.querySelector('.status-msg')?.textContent?.trim() ?? null,
                 listEmptyGone: document.querySelector('.list-empty') === null };
      })()`);
      await shot(cdp, 's3-04-after-create.png');
      step('S3-1-create-note', { guideDump, editorState, ...after, counts, elapsedMs: Date.now() - t0 });
    });

    // ---- S3-2 四事②：搜索（mod+f 无选中态 → 全局 SearchBar）----
    await run('S3-2-search', async () => {
      const t0 = Date.now();
      const counts = { combos: 0, chars: 0 };
      await ctrl(cdp, K.f);
      counts.combos += 1;
      await sleep(400);
      const focus = await cdp.evalJS(`(() => { const a = document.activeElement; return { cls: a?.className ?? null, isSearch: (a?.className ?? '').includes('search-input') }; })()`);
      await typeText(cdp, '功能地图');
      counts.chars += 4;
      await sleep(900);
      const hits = await cdp.evalJS(`(() => {
        const rows = [...document.querySelectorAll('.list-item')];
        return { hitCount: rows.length, firstTitle: rows[0]?.querySelector('.list-item-title')?.textContent?.trim() ?? null };
      })()`);
      // 零命中面：再搜不存在词族
      await typeText(cdp, 'ZZZ不存在词族');
      counts.chars += 7;
      await sleep(900);
      const zero = await cdp.evalJS(`(() => {
        const rows = [...document.querySelectorAll('.list-item')];
        const empty = document.querySelector('.list-empty, [class*=empty]');
        return { hitCount: rows.length, emptyText: empty?.textContent?.trim()?.slice(0, 60) ?? null };
      })()`);
      await shot(cdp, 's3-05-search-hit.png');
      await plain(cdp, K.esc);
      await sleep(300);
      await shot(cdp, 's3-06-search-zero.png');
      step('S3-2-search', { focus, hits, zero, counts, elapsedMs: Date.now() - t0 });
    });

    // ---- S3-4 四事④：进复习入口（palette 路径——双入口同达）----
    await run('S3-4-review-entry', async () => {
      const t0 = Date.now();
      const counts = { combos: 0, chars: 0, enters: 0 };
      await ctrl(cdp, K.k);
      counts.combos += 1;
      await sleep(400);
      await typeText(cdp, '复习视图');
      counts.chars += 4;
      await sleep(400);
      const palRows = await cdp.evalJS(`(() => [...document.querySelectorAll('.palette-results > *')].map(r => r.querySelector('.palette-row-title')?.textContent?.trim() ?? r.textContent.slice(0, 16)))()`);
      await plain(cdp, K.enter);
      counts.enters += 1;
      await sleep(1000);
      const rv = await cdp.evalJS(`(() => { const r = document.querySelector('.review-session, [class*=review]'); return { present: r !== null, text: (r?.innerText ?? '').slice(0, 160) }; })()`);
      await shot(cdp, 's3-07-review-via-palette.png');
      await plain(cdp, K.esc);
      await sleep(400);
      step('S3-4-review-entry', { palRows, ...rv, counts, elapsedMs: Date.now() - t0 });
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
    writeFileSync(join(EVID, 'session3-empty-vault.json'), JSON.stringify(ev, null, 1), 'utf8');
    console.log(`[done] session3 → session3-empty-vault.json ｜ kill=${k} ｜ residue=${ev.residue}`);
  }
}

void main();