/**
 * CR-17 窄窗响应式三档（expert-team-28 iter-2 v0.41.0，test-plan E25–E33/E35/E36/E41/E42）：
 * 阈值唯一源 lib/breakpoints.ts + tierForWidth 纯函数边界 + global.css 三档分区同源守卫。
 * 语义：@media (max-width: Npx) 含界与 tierForWidth 的 <= 含界对齐
 * （1280 → compact / 1100 → list-narrow / 960 → drawer）；820 档否决、minWidth 960 保持。
 */
import { describe, it, expect } from 'vitest';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BREAKPOINTS, tierForWidth } from '../breakpoints';

const here = dirname(fileURLToPath(import.meta.url));
const cssPath = join(here, '..', '..', 'styles', 'global.css');

async function readCss(): Promise<string> {
  return readFile(cssPath, 'utf8');
}

/** 提取单个 @media 块文本（花括号配对至块尾——防末档块贪婪吞入后续非 media 内容；
 *  expert-team-29 iter-1：EOF 追加新分区后，960 末档块若切至 EOF 会误吞新分区致 E41/E42 误报；
 *  expert-team-29 iter-2 E44：前缀参数化——pointer: coarse 块同口径扫描接入） */
function mediaBlockByPrefix(css: string, prefix: string): string {
  const start = css.indexOf(prefix);
  if (start < 0) throw new Error(`${prefix} 块缺失`);
  const open = css.indexOf('{', start);
  if (open < 0) return css.slice(start);
  let depth = 0;
  for (let i = open; i < css.length; i++) {
    if (css[i] === '{') depth++;
    else if (css[i] === '}') {
      depth--;
      if (depth === 0) return css.slice(start, i + 1);
    }
  }
  return css.slice(start);
}

function mediaBlock(css: string, px: number): string {
  return mediaBlockByPrefix(css, `@media (max-width: ${px}px)`);
}

describe('BREAKPOINTS 唯一源（E35）', () => {
  it('阈值钉死 1280 / 1100 / 960（820 档否决）', () => {
    expect(BREAKPOINTS.readingCompact).toBe(1280);
    expect(BREAKPOINTS.listNarrow).toBe(1100);
    expect(BREAKPOINTS.drawer).toBe(960);
    expect(Object.values(BREAKPOINTS)).not.toContain(820);
  });

  it('CSS @media max-width 值集合 == BREAKPOINTS 值集合', async () => {
    const css = await readCss();
    const values = [...css.matchAll(/@media \(max-width: (\d+)px\)/g)].map((m) => Number(m[1]));
    expect([...new Set(values)].sort((a, b) => a - b)).toEqual(
      [...Object.values(BREAKPOINTS)].sort((a, b) => a - b)
    );
  });
});

describe('tierForWidth 四 tier 边界（E36）', () => {
  it('>1280 full；1280 含界 compact', () => {
    expect(tierForWidth(1920)).toBe('full');
    expect(tierForWidth(1281)).toBe('full');
    expect(tierForWidth(1280)).toBe('compact');
    expect(tierForWidth(1101)).toBe('compact');
  });

  it('1100 含界 list-narrow；961 仍 list-narrow', () => {
    expect(tierForWidth(1100)).toBe('list-narrow');
    expect(tierForWidth(961)).toBe('list-narrow');
  });

  it('960 含界 drawer；更窄亦 drawer', () => {
    expect(tierForWidth(960)).toBe('drawer');
    expect(tierForWidth(959)).toBe('drawer');
    expect(tierForWidth(0)).toBe('drawer');
  });
});

describe('三档 CSS 分区（E25–E33）', () => {
  it('E25 ≤1280 阅读列 compact 680，列表列不覆写', async () => {
    const block = mediaBlock(await readCss(), 1280);
    expect(block).toMatch(/\.viewer\s*>\s*\./);
    expect(block).toMatch(/max-width:\s*var\(--layout-reader-width-compact\)/);
    expect(block).not.toContain('.list-column');
    expect(block).not.toContain('--layout-list-width-compact');
  });

  it('E26 ≤1100 列表列 280 token', async () => {
    const block = mediaBlock(await readCss(), 1100);
    expect(block).toMatch(/\.list-column\s*\{[^}]*width:\s*var\(--layout-list-width-compact\)/);
    expect(block).toMatch(/\.list-column\s*>\s*\.item-list\s*\{[^}]*width:\s*var\(--layout-list-width-compact\)/);
  });

  it('E32 ≤1100 bulk-bar fixed 居中流式（z-index 46）', async () => {
    const block = mediaBlock(await readCss(), 1100);
    const bulk = block.match(/\.bulk-bar\s*\{[^}]*\}/);
    expect(bulk, '.bulk-bar 规则缺失').not.toBeNull();
    expect(bulk![0]).toMatch(/position:\s*fixed/);
    expect(bulk![0]).toMatch(/left:\s*var\(--space-3xl\)/);
    expect(bulk![0]).toMatch(/right:\s*var\(--space-3xl\)/);
    expect(bulk![0]).toMatch(/width:\s*auto/);
    expect(bulk![0]).toMatch(/max-width:\s*560px/);
    expect(bulk![0]).toMatch(/z-index:\s*46/);
  });

  it('E28 ≤1100 状态栏路径位隐藏', async () => {
    const block = mediaBlock(await readCss(), 1100);
    expect(block).toMatch(/\.status-path\s*\{[^}]*display:\s*none/);
  });

  it('E29 ≤1100 分屏退化单 pane（divider + 第三子隐藏）', async () => {
    const block = mediaBlock(await readCss(), 1100);
    expect(block).toMatch(/\.viewer-panes\s*>\s*\.split-divider\s*\{[^}]*display:\s*none/);
    expect(block).toMatch(/\.viewer-panes\s*>\s*:nth-child\(3\)\s*\{[^}]*display:\s*none/);
  });

  it('E27 ≤960 侧栏抽屉 + scrim + 抽屉钮显隐', async () => {
    const block = mediaBlock(await readCss(), 960);
    expect(block).toMatch(/\.sidebar\s*\{[^}]*position:\s*fixed/);
    expect(block).toMatch(/\.sidebar\s*\{[^}]*transform:\s*translateX\(-100%\)/);
    expect(block).toMatch(/\.sidebar\s*\{[^}]*z-index:\s*48/);
    expect(block).toMatch(/\[data-sidebar-open="true"\]\s*\.sidebar\s*\{[^}]*transform:\s*translateX\(0\)/);
    expect(block).toMatch(/\.sidebar-scrim\s*\{[^}]*z-index:\s*47/);
    expect(block).toMatch(/\.sidebar-toggle\s*\{[^}]*display:\s*inline-flex/);
  });

  it('E33 ≤960 bulk-bar 不隐藏（无 display: none 的 bulk 规则）', async () => {
    const block = mediaBlock(await readCss(), 960);
    expect(block).not.toMatch(/\.bulk-bar\s*\{[^}]*display:\s*none/);
  });

  it('E41/E42 断点块只覆写布局类属性：零颜色/字号/间距声明与 hex/rgba', async () => {
    const css = await readCss();
    for (const px of [1280, 1100, 960]) {
      const block = mediaBlock(css, px);
      expect(block, `${px} 块含 color/font-size/padding/margin/gap 声明`).not.toMatch(
        /(?:^|\s)(?:color|font-size|padding|margin|gap)\s*:/m
      );
      expect(block, `${px} 块含 hex/rgba 字面量`).not.toMatch(/#[0-9a-fA-F]{3,8}|\brgba?\(/);
    }
  });

  it('E44 iter-2 coarse hit area 块同口径扫描（只许布局类属性——既有三档零回归）', async () => {
    const css = await readCss();
    const coarse = mediaBlockByPrefix(css, '@media (pointer: coarse)');
    expect(coarse, 'coarse 块含 color/font-size/padding/margin/gap 声明').not.toMatch(
      /(?:^|\s)(?:color|font-size|padding|margin|gap)\s*:/m
    );
    expect(coarse, 'coarse 块含 hex/rgba 字面量').not.toMatch(/#[0-9a-fA-F]{3,8}|\brgba?\(/);
    expect(coarse, 'coarse 块命中把手 hit area 24px').toMatch(/\.split-divider\s*\{[^}]*width:\s*24px/);
    // max-width 值集合零回归（coarse 块不入 max-width 集合）
    const values = [...css.matchAll(/@media \(max-width: (\d+)px\)/g)].map((m) => Number(m[1]));
    expect([...new Set(values)].sort((a, b) => a - b)).toEqual([960, 1100, 1280]);
  });

  it('T2 --layout-list-width-compact: 280px 定义于 token 分区', async () => {
    const css = await readCss();
    const section = css.slice(css.indexOf(':root {'), css.indexOf('/* ==================== token 分区结束'));
    expect(section).toMatch(/--layout-list-width-compact:\s*280px\s*;/);
  });
});
