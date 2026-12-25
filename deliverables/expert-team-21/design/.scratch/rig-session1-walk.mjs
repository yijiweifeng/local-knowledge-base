/**
 * Phase 4 rig 会话 1——主走查（vault-ui 种子库；金丝雀 userdata；CDP 9223）
 * 体感轨承载：五组件 UI 走查 + kbd 三通道 + E 档视觉义务 + C122 零鼠标路径 + 五操作表①②③④⑤步数记录
 * + 行高标定（三密度）+ 置顶标题高 + C121 100k 浏览器面 + NoteKeyDialog 加密段 + 索引陈旧 GUI 初证
 * 纪律：每步 try/catch 登记不中断；末态 PID-scoped 树杀；证据 JSON + 截图落 rig-0.21.0/。
 */
import {
  launchApp, waitCdp, cdpConnect, keyCombo, pressKey, typeText,
  setViewport, clearViewport, screenshot, clickSelector, waitFor, sleep, killTree, residueCheck,
} from './rig-cdp-lib.mjs';
import { writeFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const RIG = 'C:/Users/87110/AppData/Local/Temp/kb-rig-0.21.0';
const USERDATA = join(RIG, 'userdata');
const SHOTS = 'E:/workspace/商城/knowledge-base/deliverables/expert-team-21/rig-0.21.0/shots';
const EVID = 'E:/workspace/商城/knowledge-base/deliverables/expert-team-21/rig-0.21.0/evidence';
const PORT = 9223;
const ev = { session: 'session1-walk', steps: [], startedAt: new Date().toISOString() };
const step = (name, data) => { ev.steps.push({ name, ...data }); console.log(`[step] ${name}: ${JSON.stringify(data).slice(0, 220)}`); };
const shot = async (cdp, name) => { const p = join(SHOTS, name); await screenshot(cdp, p); step('shot', { name }); return p; };

// 键位常量（windowsVirtualKeyCode 表）
const K = {
  esc: { key: 'Escape', code: 'Escape', vk: 27 },
  enter: { key: 'Enter', code: 'Enter', vk: 13 },
  space: { key: ' ', code: 'Space', vk: 32 },
  k: { key: 'k', code: 'KeyK', vk: 75 }, o: { key: 'o', code: 'KeyO', vk: 79 },
  f: { key: 'f', code: 'KeyF', vk: 70 }, j: { key: 'j', code: 'KeyJ', vk: 74 },
  q: { key: '?', code: 'Slash', vk: 191, modifiers: 8 },
  d1: { key: '1', code: 'Digit1', vk: 49 }, d2: { key: '2', code: 'Digit2', vk: 50 }, d3: { key: '3', code: 'Digit3', vk: 51 },
};
const ctrl = (c, k) => keyCombo(c, { ...k, modifiers: 2 });
const plain = (c, k) => pressKey(c, k);

async function main() {
  // ---- 启动 ----
  const { child, pid } = launchApp({ userData: USERDATA, port: PORT, vaultLabel: 'vault-ui' });
  step('launch', { pid, userData: USERDATA, port: PORT });
  try {
    await waitCdp(PORT, 45000);
    const cdp = await cdpConnect(PORT);
    ev.cdpConnected = true;

    // ---- S1 金丝雀验证 ----
    await waitFor(cdp, `document.querySelector('.status-bar') !== null`, 30000);
    await sleep(1200); // bootstrap 暖机（listAll + 索引）
    const canaryMarkers = readdirSync(USERDATA).filter((n) => /Cache|GPUCache|blob_storage|DevToolsActivePort|Network|Shared Dictionary|Code Cache|DawnGraphiteCache|DawnWebGPUCache|Crashpad|segmentation_platform/i.test(n));
    const seedTitles = await cdp.evalJS(`(() => {
      const t = document.body.innerText;
      return ['陈旧窗口实证笔记','复习卡笔记 1','本周活动笔记 1','置顶走查笔记','加密走查笔记','十万字长文走查笔记'].map(s => [s, t.includes(s)]);
    })()`);
    const statusPath = await cdp.evalJS(`document.querySelector('.status-path')?.textContent ?? null`);
    const statusPathTitle = await cdp.evalJS(`document.querySelector('.status-path')?.getAttribute('title') ?? null`);
    step('S1-canary', {
      markers: canaryMarkers, markerCount: canaryMarkers.length,
      seedTitles, statusPath, statusPathTitle,
      vaultIsTemp: statusPathTitle ? statusPathTitle.includes('kb-rig-0.21.0') : false,
      realVaultTouched: statusPathTitle ? statusPathTitle.includes('tool') : null,
    });
    const winMetrics = await cdp.evalJS(`({outer:[window.outerWidth,window.outerHeight],inner:[window.innerWidth,window.innerHeight],dpr:window.devicePixelRatio})`);
    step('S1-window', winMetrics);
    await shot(cdp, 's1-01-overview-light-1280.png');

    // ---- S2 palette kbd 徽章三通道①----
    await ctrl(cdp, K.k);
    await sleep(500);
    const paletteDump = await cdp.evalJS(`(() => {
      const rows = [...document.querySelectorAll('.palette-results > *')];
      const withKbd = rows.filter(r => r.querySelector('kbd.kbd'));
      const sample = rows.slice(0, 8).map(r => ({
        title: r.querySelector('.palette-row-title')?.textContent ?? r.textContent.slice(0, 20),
        kbd: r.querySelector('kbd.kbd')?.textContent ?? null,
      }));
      return { rowCount: rows.length, withKbdCount: withKbd.length, sample };
    })()`);
    await shot(cdp, 's1-02-palette-kbd-badges.png');
    // 输入过滤：分屏动作（view.split 零绑定 → 零徽章核验）
    await typeText(cdp, '分屏');
    await sleep(400);
    const splitRow = await cdp.evalJS(`(() => {
      const rows = [...document.querySelectorAll('.palette-results > *')];
      return rows.map(r => ({ title: r.querySelector('.palette-row-title')?.textContent ?? '', kbd: r.querySelector('kbd.kbd')?.textContent ?? null }));
    })()`);
    step('S2-palette-kbd', { ...paletteDump, splitFilterRows: splitRow });
    await shot(cdp, 's1-03-palette-split-nokbd.png');
    await plain(cdp, K.esc);
    await sleep(300);

    // ---- S3 ShortcutHelpDialog 键帽迁移（? 键）----
    await ctrl(cdp, K.q); // ? = Shift+/ （modifiers 8）
    await sleep(500);
    const helpDump = await cdp.evalJS(`(() => {
      const kbd = [...document.querySelectorAll('kbd.kbd')];
      const dialog = document.querySelector('.dialog-overlay, .modal-overlay, [class*=help]');
      return { kbdCount: kbd.length, kbdSample: kbd.slice(0, 6).map(k => k.textContent), hasDialog: dialog !== null,
               bodyHas: document.body.innerText.includes('快捷键') };
    })()`);
    await shot(cdp, 's1-04-shortcut-help-kbd.png');
    step('S3-help-dialog', helpDump);
    await plain(cdp, K.esc);
    await sleep(300);

    // ---- S4 StatusBar 快捷键第二暴露面 ----
    const sbDump = await cdp.evalJS(`(() => {
      const bar = document.querySelector('.status-bar');
      const items = [...(bar?.querySelectorAll('.status-item') ?? [])].map(s => s.textContent.trim());
      const link = bar?.querySelector('.status-link');
      return { items, linkText: link?.textContent ?? null, linkTitle: link?.getAttribute('title') ?? null,
               barRect: bar ? { w: Math.round(bar.getBoundingClientRect().width), h: Math.round(bar.getBoundingClientRect().height) } : null };
    })()`);
    await clickSelector(cdp, '.status-bar .status-link');
    await sleep(500);
    const helpViaStatus = await cdp.evalJS(`document.body.innerText.includes('快捷键') && document.querySelectorAll('kbd.kbd').length > 0`);
    await shot(cdp, 's1-05-statusbar-shortcut-entry.png');
    step('S4-statusbar-link', { ...sbDump, helpOpenedViaLink: helpViaStatus });
    await plain(cdp, K.esc);
    await sleep(300);

    // ---- S5 五操作表①：打开指定笔记（Ctrl+O → 标题 → Enter）----
    const t5 = Date.now();
    await ctrl(cdp, K.o);
    await sleep(400);
    const switcherDump = await cdp.evalJS(`(() => {
      const inp = document.querySelector('input[class*=switch], input[class*=quick], .palette-input');
      return { found: inp !== null, cls: inp?.className ?? null };
    })()`);
    await typeText(cdp, '置顶走查');
    await sleep(400);
    const switcherRows = await cdp.evalJS(`[...document.querySelectorAll('.palette-results > *')].length`);
    await plain(cdp, K.enter);
    await sleep(800);
    const openedTitle = await cdp.evalJS(`document.querySelector('.viewer-title, .viewer h1, .editor-title')?.textContent ?? document.body.innerText.slice(0,0)`);
    const opSteps1 = { keys: 'Ctrl+O(1 组合键)', text: '置顶走查(4 字符)', enter: 'Enter(1)', totalInputs: 3, ms: Date.now() - t5 };
    step('S5-op1-open-note', { ...switcherDump, switcherRows, openedTitleSnippet: openedTitle, stepRecord: opSteps1 });
    await shot(cdp, 's1-06-op1-note-opened.png');

    // ---- S6 五操作表②：搜索→打开命中→文内搜索（纯键盘）----
    const t6 = Date.now();
    await ctrl(cdp, K.f);
    await sleep(400);
    const searchFocus = await cdp.evalJS(`(() => {
      const inp = document.activeElement;
      return { activeCls: inp?.className ?? null, activeTag: inp?.tagName ?? null, isSearchBox: (inp?.className ?? '').includes('search') };
    })()`);
    await typeText(cdp, '索引');
    await sleep(700);
    const searchHits = await cdp.evalJS(`(() => {
      const sec = document.querySelector('.item-list, section[class*=item]');
      const rows = [...document.querySelectorAll('.list-item')];
      return { rowCount: rows.length, firstTitle: rows[0]?.querySelector('.list-item-title')?.textContent?.trim() ?? null,
               headerText: document.querySelector('.list-header, [class*=header]')?.textContent?.slice(0, 60) ?? null };
    })()`);
    await shot(cdp, 's1-07-op2-search-hits.png');
    await plain(cdp, K.esc); // 清搜索/退出
    await sleep(300);
    // 文内搜索面（ViewerEditor find bar——mod+f 在 viewer 聚焦态语义）
    const opSteps2 = { keys: 'Ctrl+F(1) + 索引(2 字符) + Esc(1)', searchHits: searchHits.rowCount, ms: Date.now() - t6 };
    step('S6-op2-search', { searchFocus, ...opSteps2 });

    // ---- S7 WeeklyView（palette 周度回顾）----
    await ctrl(cdp, K.k);
    await sleep(400);
    await typeText(cdp, '周度回顾');
    await sleep(400);
    await plain(cdp, K.enter);
    await sleep(800);
    const weeklyDump = await cdp.evalJS(`(() => {
      const w = document.querySelector('.weekly-view');
      const cards = [...(w?.querySelectorAll('.weekly-card') ?? [])].map(c => ({
        label: c.querySelector('.weekly-card-label')?.textContent, value: c.querySelector('.weekly-card-value')?.textContent,
        rect: (() => { const r = c.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; })(),
      }));
      const grid = w?.querySelector('.weekly-card-grid');
      const queue = w?.querySelector('.weekly-queue');
      return { present: w !== null, cards, gridCols: grid ? getComputedStyle(grid).gridTemplateColumns : null,
               queueText: queue?.textContent?.trim() ?? null,
               gridRect: grid ? (() => { const r = grid.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; })() : null };
    })()`);
    await shot(cdp, 's1-08-weekly-view-light.png');
    step('S7-weekly', weeklyDump);
    // 五段 header 宽度实测（E 档：266px < 308px 算式实证）
    const headerDump = await cdp.evalJS(`(() => {
      const hdr = document.querySelector('.list-header, [class*=view-mode], [class*=segment]');
      const segs = [...document.querySelectorAll('[class*=segment] button, .view-mode-switch button, [role=tablist] button')];
      const hdrEl = segs.length ? segs[0].closest('div') : hdr;
      return { segCount: segs.length, segLabels: segs.map(s => s.textContent.trim()),
               headerRect: hdrEl ? (() => { const r = hdrEl.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; })() : null,
               wrapLines: hdrEl ? Math.round(hdrEl.getBoundingClientRect().height / parseFloat(getComputedStyle(hdrEl).lineHeight || 20)) : null };
    })()`);
    step('S7b-header-segments', headerDump);

    // ---- S8 ReviewView（palette 复习视图——F-1 注册链 6 卡到期）----
    await ctrl(cdp, K.k);
    await sleep(400);
    await typeText(cdp, '复习视图');
    await sleep(400);
    await plain(cdp, K.enter);
    await sleep(1200);
    const reviewDump = await cdp.evalJS(`(() => {
      const rs = document.querySelector('.review-session');
      const card = rs?.querySelector('.review-card');
      const keys = [...(rs?.querySelectorAll('.review-keys kbd.kbd') ?? rs?.querySelectorAll('kbd.kbd') ?? [])].map(k => k.textContent);
      return { present: rs !== null, hasCard: card !== null,
               headerText: rs?.querySelector('.review-header')?.textContent?.trim() ?? null,
               progress: rs?.querySelector('.review-progress')?.textContent?.trim() ?? null,
               cardText: card?.textContent?.slice(0, 120) ?? null, keys,
               statusDue: [...document.querySelectorAll('.status-bar .status-item')].map(s => s.textContent.trim()).filter(t => t.includes('待复习')) };
    })()`);
    await shot(cdp, 's1-09-review-card-front.png');
    step('S8-review-front', reviewDump);
    // 揭示（Space）→ cardBack
    await plain(cdp, K.space);
    await sleep(600);
    const backDump = await cdp.evalJS(`(() => {
      const rs = document.querySelector('.review-session');
      const card = rs?.querySelector('.review-card');
      return { cardText: card?.textContent?.slice(0, 160) ?? null, hasAnswer: card?.textContent?.includes('EF') || card?.textContent?.includes('答案') || null,
               gradeRow: rs?.querySelector('.review-grade-row')?.textContent?.trim() ?? null };
    })()`);
    await shot(cdp, 's1-10-review-card-back.png');
    step('S8b-review-back', backDump);
    // 评分 2（模糊）→ graded 停留窗「下次复习：{M月d日}」
    const t8 = Date.now();
    await plain(cdp, K.d2);
    await sleep(500);
    const gradedDump = await cdp.evalJS(`(() => {
      const rs = document.querySelector('.review-session');
      const statusMsg = document.querySelector('.status-msg');
      return { cardText: rs?.querySelector('.review-card')?.textContent?.slice(0, 120) ?? null,
               statusMsg: statusMsg?.textContent?.trim() ?? null,
               bodyHasNextDue: document.body.innerText.match(/下次复习：[^\\n]{0,20}/)?.[0] ?? null };
    })()`);
    await shot(cdp, 's1-11-review-graded-nextdue.png');
    step('S8c-review-graded', { ...gradedDump, gradeLatencyMs: Date.now() - t8 });
    // 队列自动前进（停留窗 1.5s）→ 下一卡
    await sleep(2000);
    const nextCard = await cdp.evalJS(`(() => {
      const rs = document.querySelector('.review-session');
      return { progress: rs?.querySelector('.review-progress')?.textContent?.trim() ?? null,
               cardText: rs?.querySelector('.review-card')?.textContent?.slice(0, 80) ?? null };
    })()`);
    step('S8d-review-advance', nextCard);
    // Esc 中止（会话语义零确认）
    await plain(cdp, K.esc);
    await sleep(600);
    const afterEsc = await cdp.evalJS(`({ reviewGone: document.querySelector('.review-session') === null, viewMode: document.querySelector('.weekly-view, .review-session') === null ? 'list-ish' : 'still-view' })`);
    step('S8e-review-esc-abort', afterEsc);
    await shot(cdp, 's1-12-after-review-esc.png');

    // ---- S9 TabBar 多标签 ----
    // 开 3 篇笔记（快速切换器路径——S5 已开 1 篇，累计 4 标签）
    const openViaSwitcher = async (title) => {
      await ctrl(cdp, K.o); await sleep(350); await typeText(cdp, title); await sleep(350);
      await plain(cdp, K.enter); await sleep(700);
    };
    await openViaSwitcher('陈旧窗口');
    await openViaSwitcher('待办走查');
    await openViaSwitcher('本周活动笔记 2');
    const tabDump = await cdp.evalJS(`(() => {
      const bar = document.querySelector('.tab-bar');
      const tabs = [...(bar?.querySelectorAll('[role=tab]') ?? [])];
      return { present: bar !== null, tabCount: tabs.length,
               titles: tabs.map(t => t.textContent.trim()),
               active: tabs.map(t => t.getAttribute('aria-selected')),
               closeBtns: [...(bar?.querySelectorAll('button[aria-label=\\\"关闭标签\\\"]') ?? [])].length,
               barRect: bar ? (() => { const r = bar.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; })() : null };
    })()`);
    await shot(cdp, 's1-13-tabbar-3tabs.png');
    step('S9-tabbar', tabDump);

    // ---- S10 分屏钮 + 双 pane ----
    const splitBtnBefore = await cdp.evalJS(`(() => {
      const b = document.querySelector('.tab-bar-split, button[aria-pressed]');
      return { present: b !== null, title: b?.getAttribute('title') ?? null, pressed: b?.getAttribute('aria-pressed') ?? null, text: b?.textContent?.trim() ?? null };
    })()`);
    await clickSelector(cdp, '.tab-bar-split, button[aria-pressed]');
    await sleep(700);
    const splitAfter = await cdp.evalJS(`(() => {
      const panes = document.querySelector('.viewer-panes');
      const b = document.querySelector('.tab-bar-split, button[aria-pressed]');
      const viewers = [...document.querySelectorAll('.viewer')];
      return { panesPresent: panes !== null, ratio: panes?.getAttribute('data-split-ratio') ?? null,
               viewerCount: viewers.length,
               btnTitle: b?.getAttribute('title') ?? null, pressed: b?.getAttribute('aria-pressed') ?? null };
    })()`);
    await shot(cdp, 's1-14-split-enabled.png');
    step('S10-split', { splitBtnBefore, ...splitAfter });
    // 再取反 → title 回「显示分屏布局（双栏）」核验
    await clickSelector(cdp, '.tab-bar-split, button[aria-pressed]');
    await sleep(500);
    const splitBtnAfter2 = await cdp.evalJS(`(() => {
      const b = document.querySelector('.tab-bar-split, button[aria-pressed]');
      return { title: b?.getAttribute('title') ?? null, pressed: b?.getAttribute('aria-pressed') ?? null };
    })()`);
    step('S10b-split-title-toggle', splitBtnAfter2);
    await clickSelector(cdp, '.tab-bar-split, button[aria-pressed]'); // 恢复分屏开启态供后续
    await sleep(400);

    // ---- S11 960px 窄窗走查（E 档核心）----
    await setViewport(cdp, 960, 800);
    await sleep(800);
    const narrow960 = await cdp.evalJS(`(() => {
      const bar = document.querySelector('.tab-bar');
      const sb = document.querySelector('.status-bar');
      const hdr = document.querySelector('.list-header, [class*=segment]');
      const overflowX = document.documentElement.scrollWidth > window.innerWidth + 2;
      return {
        innerW: window.innerWidth,
        tabbar: bar ? { w: Math.round(bar.getBoundingClientRect().width), scrollW: bar.scrollWidth, overflowScroll: bar.scrollWidth > bar.clientWidth, h: Math.round(bar.getBoundingClientRect().height) } : null,
        statusbar: sb ? { w: Math.round(sb.getBoundingClientRect().width), h: Math.round(sb.getBoundingClientRect().height), items: sb.querySelectorAll('.status-item').length } : null,
        headerH: hdr ? Math.round(hdr.getBoundingClientRect().height) : null,
        pageOverflowX: overflowX,
        bodyScrollW: document.body.scrollWidth,
      };
    })()`);
    await shot(cdp, 's1-15-narrow-960-main.png');
    step('S11-narrow-960', narrow960);
    // 960 palette
    await ctrl(cdp, K.k); await sleep(400);
    await shot(cdp, 's1-16-narrow-960-palette.png');
    const palette960 = await cdp.evalJS(`(() => { const r = document.querySelector('.palette-results'); const p = r?.closest('[class*=palette], [class*=overlay], [class*=dialog]') ?? r; const rc = p.getBoundingClientRect(); return { w: Math.round(rc.width), overflow: rc.right > window.innerWidth + 2 }; })()`);
    await plain(cdp, K.esc); await sleep(300);
    step('S11b-palette-960', palette960);
    // 960 weekly + review
    await ctrl(cdp, K.k); await sleep(350); await typeText(cdp, '周度回顾'); await sleep(350); await plain(cdp, K.enter); await sleep(700);
    const weekly960 = await cdp.evalJS(`(() => {
      const grid = document.querySelector('.weekly-card-grid');
      const cards = [...document.querySelectorAll('.weekly-card')].map(c => Math.round(c.getBoundingClientRect().width));
      return { gridW: grid ? Math.round(grid.getBoundingClientRect().width) : null, cardWidths: cards, overflowX: document.documentElement.scrollWidth > window.innerWidth + 2 };
    })()`);
    await shot(cdp, 's1-17-narrow-960-weekly.png');
    step('S11c-weekly-960', weekly960);
    await ctrl(cdp, K.k); await sleep(350); await typeText(cdp, '复习视图'); await sleep(350); await plain(cdp, K.enter); await sleep(900);
    const review960 = await cdp.evalJS(`(() => {
      const card = document.querySelector('.review-card');
      const keys = document.querySelector('.review-keys');
      const gradeRow = document.querySelector('.review-grade-row');
      return { cardW: card ? Math.round(card.getBoundingClientRect().width) : null,
               keysW: keys ? Math.round(keys.getBoundingClientRect().width) : null,
               gradeRowW: gradeRow ? Math.round(gradeRow.getBoundingClientRect().width) : null,
               overflowX: document.documentElement.scrollWidth > window.innerWidth + 2 };
    })()`);
    await shot(cdp, 's1-18-narrow-960-review.png');
    step('S11d-review-960', review960);
    await plain(cdp, K.esc); await sleep(400);
    await clearViewport(cdp);
    await sleep(500);

    // ---- S12 暗底走查（设置 → 主题 dark）----
    await cdp.evalJS(`(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === '设置'); if (b) { b.click(); return 'clicked'; } return 'missing'; })()`);
    await sleep(600);
    const settingsOpen = await cdp.evalJS(`document.body.innerText.includes('列表密度') || document.body.innerText.includes('主题')`);
    // 主题 dark
    await cdp.evalJS(`(() => {
      const radios = [...document.querySelectorAll('input[name=\\\"theme-mode\\\"]')];
      const dark = radios[1]; if (dark) { dark.click(); return 'dark-clicked'; } return 'missing';
    })()`);
    await sleep(800);
    const themeAttr = await cdp.evalJS(`document.documentElement.getAttribute('data-theme')`);
    await cdp.evalJS(`(() => { const b = [...document.querySelectorAll('button')].find(x => /关闭|取消/.test(x.textContent) && x.className.includes('btn')); if (b) b.click(); return 'closed-attempt'; })()`);
    await sleep(400);
    await plain(cdp, K.esc); await sleep(400);
    // 暗底截图族
    await ctrl(cdp, K.k); await sleep(350); await typeText(cdp, '周度回顾'); await sleep(350); await plain(cdp, K.enter); await sleep(700);
    await shot(cdp, 's1-19-weekly-dark.png');
    const darkWeekly = await cdp.evalJS(`(() => {
      const card = document.querySelector('.weekly-card');
      const cs = card ? getComputedStyle(card) : null;
      return { theme: document.documentElement.getAttribute('data-theme'), cardBg: cs?.backgroundColor, cardBorder: cs?.borderColor };
    })()`);
    await ctrl(cdp, K.k); await sleep(350); await typeText(cdp, '复习视图'); await sleep(350); await plain(cdp, K.enter); await sleep(900);
    await shot(cdp, 's1-20-review-dark.png');
    // 恢复 light
    await plain(cdp, K.esc); await sleep(400);
    await cdp.evalJS(`(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === '设置'); if (b) b.click(); return 'ok'; })()`);
    await sleep(500);
    await cdp.evalJS(`(() => { const radios = [...document.querySelectorAll('input[name=\\\"theme-mode\\\"]')]; if (radios[0]) { radios[0].click(); return 'light'; } return 'missing'; })()`);
    await sleep(500);
    await plain(cdp, K.esc); await sleep(300);
    step('S12-dark-theme', { settingsOpen, themeAttr, ...darkWeekly, restored: await cdp.evalJS(`document.documentElement.getAttribute('data-theme')`) });

    // ---- S13 行高四值浏览器实测标定（三密度 + 置顶标题）----
    const measureRows = async (density) => {
      await cdp.evalJS(`(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === '设置'); if (b) b.click(); return 'ok'; })()`);
      await sleep(500);
      const r = await cdp.evalJS(`(() => {
        const radios = [...document.querySelectorAll('input[name=\\\"list-density\\\"]')];
        const idx = { compact: 0, standard: 1, loose: 2 }['${density}'];
        if (radios[idx]) { radios[idx].click(); return 'clicked-' + '${density}'; } return 'missing';
      })()`);
      await sleep(600);
      await plain(cdp, K.esc); await sleep(500);
      const m = await cdp.evalJS(`(() => {
        const sec = document.querySelector('.item-list, section[data-density]');
        const rows = [...document.querySelectorAll('.list-item')];
        const withSnip = rows.filter(x => x.querySelector('.list-item-snippet') && getComputedStyle(x.querySelector('.list-item-snippet')).display !== 'none');
        const noSnip = rows.filter(x => !x.querySelector('.list-item-snippet'));
        const h = (el) => el ? Math.round(el.getBoundingClientRect().height * 10) / 10 : null;
        return { density: sec?.getAttribute('data-density') ?? null, rowCount: rows.length,
                 rowHeightsAll: rows.slice(0, 12).map(h),
                 withSnippet: h(withSnip[0]), withoutSnippet: h(noSnip[0] ?? withSnip.find(x => !x.querySelector('.list-item-snippet'))),
                 pinTitle: h(document.querySelector('.pin-section-title')) };
      })()`);
      return { density, radio: r, ...m };
    };
    const rowCal = [];
    for (const d of ['compact', 'standard', 'loose']) rowCal.push(await measureRows(d));
    // 置顶标题高（palette 置顶当前笔记 → 量 .pin-section-title）
    await cdp.evalJS(`(() => { const rows = [...document.querySelectorAll('.list-item')]; const t = rows.find(r => r.textContent.includes('置顶走查笔记')); if (t) { t.click(); return 'selected'; } return 'missing'; })()`);
    await sleep(600);
    await ctrl(cdp, K.k); await sleep(350); await typeText(cdp, '置顶'); await sleep(350); await plain(cdp, K.enter); await sleep(700);
    const pinTitleH = await cdp.evalJS(`(() => { const p = document.querySelector('.pin-section-title'); return p ? Math.round(p.getBoundingClientRect().height * 10) / 10 : null; })()`);
    await shot(cdp, 's1-21-pin-title-standard.png');
    step('S13-row-height-calibration', { rows: rowCal, pinTitleMeasured: pinTitleH, constants: { COMPACT: 64, STANDARD: 108, LOOSE: 116, PIN_TITLE: 26 } });

    // ---- S14 C121 100k 长文浏览器面 ----
    // 先切到别的笔记（保证 100k 打开 = 笔记切换 → schedKey 重置 → 分片调度全程受观测）
    await cdp.evalJS(`(() => { const t = [...document.querySelectorAll('.list-item')].find(r => r.textContent.includes('待办走查')); if (t) { t.click(); return 'switched-away'; } return 'missing'; })()`);
    await sleep(800);
    // 注入探针：rAF 采样 viewer 文本量时间线（首屏时刻 = txtLen 首超阈值；稳定时刻 = 达最终 95%）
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
        if (window.__rigProbe.samples.length < 900) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      return 'probe-armed';
    })()`);
    await sleep(200);
    // 触发打开 100k 笔记（笔记切换 → 分片渲染开始）
    await cdp.evalJS(`(() => { const t = [...document.querySelectorAll('.list-item')].find(r => r.textContent.includes('十万字长文')); if (t) { t.click(); return 'clicked'; } return 'missing'; })()`);
    await sleep(8000); // 采样窗（100k 档 41 批 idle tick 全量达成预期数秒级）
    const c121 = await cdp.evalJS(`(() => {
      const p = window.__rigProbe; if (!p || !p.samples.length) return { probe: 'empty' };
      const s = p.samples; const last = s[s.length - 1];
      const finalLen = last.txtLen;
      const stableIdx = s.findIndex(x => x.txtLen >= finalLen * 0.95);
      const first5 = s.slice(0, 5);
      return { firstPaintMs: p.firstPaint, sampleCount: s.length, first5, lastSample: last,
               stableMs: stableIdx >= 0 ? s[stableIdx].t : null, finalTxtLen: finalLen,
               viewerTextSnippet: (document.querySelector('.viewer')?.innerText ?? '').slice(0, 60) };
    })()`);
    await shot(cdp, 's1-22-c121-100k-note.png');
    // 滚动至底 → 追加零跳动目检（scrollTop 稳定性 + scrollHeight 增长观测）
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
    await sleep(800);
    const afterScroll = await cdp.evalJS(`(() => {
      const v = document.querySelector('.viewer');
      let scroller = null;
      const cands = [v, v?.parentElement, v?.closest('.viewer-panes'), document.querySelector('.app-body')].filter(Boolean);
      for (const c of cands) { if (c.scrollHeight > c.clientHeight + 10) { scroller = c; break; } }
      scroller = scroller ?? v;
      return { top: scroller?.scrollTop ?? null, h: scroller?.scrollHeight ?? null };
    })()`);
    step('S14-c121-100k-browser', { ...c121, scrollDump, afterScroll });

    // ---- S15 NoteKeyDialog 加密段（动作行「加密」入口）----
    await cdp.evalJS(`(() => { const t = [...document.querySelectorAll('.list-item')].find(r => r.textContent.includes('加密走查笔记')); if (t) { t.click(); return 'selected'; } return 'missing'; })()`);
    await sleep(700);
    const viewerActions = await cdp.evalJS(`(() => {
      const acts = [...document.querySelectorAll('.viewer-actions button')];
      return { count: acts.length, labels: acts.map(b => (b.getAttribute('title') ?? b.textContent.trim()).slice(0, 14)) };
    })()`);
    await shot(cdp, 's1-23-viewer-actions-18.png');
    step('S15-viewer-actions', viewerActions);
    // 点击「加密」动作（title 定稿「加密笔记——整篇密文存储」——入口②）
    const encClick = await cdp.evalJS(`(() => {
      const b = [...document.querySelectorAll('.viewer-actions button')].find(x => (x.getAttribute('title') ?? '').startsWith('加密笔记'));
      if (b) { b.click(); return 'clicked:' + b.getAttribute('title'); } return 'missing';
    })()`);
    await sleep(700);
    const dlgDump = await cdp.evalJS(`(() => {
      const dlg = document.querySelector('[class*=note-key], [class*=dialog]');
      const hints = [...document.querySelectorAll('.form-hint')].map(h => h.textContent.trim());
      const inputs = [...document.querySelectorAll('input[type=password]')].map(i => i.id || i.placeholder || 'pw');
      const title = document.body.innerText.match(/加密笔记|密钥/)?.[0] ?? null;
      return { dlgPresent: dlg !== null, hints, pwInputs: inputs, titleHit: title,
               bodySnippet: document.body.innerText.slice(0, 0) };
    })()`);
    await shot(cdp, 's1-24-notekey-dialog-encrypt.png');
    step('S15b-notekey-dialog', { encClick, ...dlgDump });
    // 填口令 + 确认 → 提交
    await cdp.evalJS(`(() => { const ps = [...document.querySelectorAll('input[type=password]')]; if (ps[0]) { ps[0].focus(); } return ps.length; })()`);
    await typeText(cdp, 'rig-pass-0225');
    await sleep(200);
    await cdp.evalJS(`(() => { const ps = [...document.querySelectorAll('input[type=password]')]; if (ps[1]) { ps[1].focus(); } return ps.length; })()`);
    await typeText(cdp, 'rig-pass-0225');
    await sleep(200);
    const submitBtn = await cdp.evalJS(`(() => { const b = [...document.querySelectorAll('button.btn-primary')].find(x => x.offsetParent !== null); if (b) { const dis = b.disabled; b.click(); return { clicked: true, wasDisabled: dis }; } return { clicked: false }; })()`);
    await sleep(300);
    const busyDump = await cdp.evalJS(`(() => {
      const b = [...document.querySelectorAll('button.btn-primary')].find(x => x.offsetParent !== null);
      return { busyDisabled: b?.disabled ?? null, dlgStill: document.body.innerText.includes('密钥') };
    })()`);
    await shot(cdp, 's1-25-notekey-busy.png');
    await sleep(2800); // 加密落盘 + watcher 泵回流（kb:changed → listAll 占位刷新）暖机
    const afterEnc = await cdp.evalJS(`(() => {
      const badge = document.querySelector('.badge-enc');
      const dlgGone = ![...document.querySelectorAll('button.btn-primary')].some(x => x.offsetParent !== null && (x.textContent.includes('加密') || x.textContent.includes('解密')));
      return { badgeEncInList: badge !== null, badgeText: badge?.textContent ?? null, dialogClosed: dlgGone,
               statusMsg: document.querySelector('.status-msg')?.textContent?.trim() ?? null };
    })()`);
    await shot(cdp, 's1-26-badge-enc-after-encrypt.png');
    step('S15c-encrypt-flow', { submitBtn, busyDump, ...afterEnc });

    // ---- S16 索引陈旧 GUI 初证（加密后立即搜索旧标题/明文片段）----
    await ctrl(cdp, K.f); await sleep(400);
    await typeText(cdp, '甲午机密');
    await sleep(900);
    const staleSearch = await cdp.evalJS(`(() => {
      const rows = [...document.querySelectorAll('.list-item')];
      return { hitCount: rows.length,
               titles: rows.map(r => r.querySelector('.list-item-title')?.textContent?.trim()).slice(0, 5),
               snippets: rows.map(r => r.querySelector('.list-item-snippet')?.textContent?.slice(0, 60)).slice(0, 5),
               plaintextLeak: rows.some(r => (r.textContent || '').includes('甲午机密')) };
    })()`);
    await shot(cdp, 's1-27-stale-search-after-encrypt.png');
    step('S16-index-stale-gui', { query: '甲午机密', ...staleSearch, note: '加密后未经 reindex 的搜索残留判定——GUI 面初证（core 级确定性实证另行承载）' });
    await plain(cdp, K.esc); await sleep(300);

    // ---- 收尾 ----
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
    writeFileSync(join(EVID, 'session1-walk.json'), JSON.stringify(ev, null, 1), 'utf8');
    console.log(`\n[done] session1 → session1-walk.json ｜ kill=${killRes} ｜ residue=${ev.residue}`);
  }
}

void main();