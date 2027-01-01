/**
 * CR-28 badge 对比度复验（expert-team-28 iter-1 v0.40.0，test-plan E22–E24）：
 * WCAG 2.1 相对亮度公式实测五对（note / link / video / music / lock）双主题 ≥ 4.5:1。
 * 红相位：light video 4.45 / lock 4.15 未达标（修复前断言现状值锁定基线）；
 * 绿相位：修复后五对全 ≥ 4.5，且修复只动 light --badge-video-fg + 新增 --badge-lock-fg。
 * 颜色源：global.css token 分区解析（不硬编码期望值到被测对象外——期望阈值 4.5 为 WCAG 常数）。
 */
import { describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const cssPath = join(here, '..', 'global.css');

interface Rgb { r: number; g: number; b: number }

function hexToRgb(hex: string): Rgb {
  const h = hex.replace('#', '');
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16)
  };
}

function linearize(c: number): number {
  const v = c / 255;
  return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

function luminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
}

function contrast(fgHex: string, bgHex: string): number {
  const l1 = luminance(fgHex);
  const l2 = luminance(bgHex);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

/** 解析 token 分区：:root 块与 [data-theme="dark"] 块内 --name: #hex; */
async function parseTokens(): Promise<{ light: Record<string, string>; dark: Record<string, string> }> {
  const css = await readFile(cssPath, 'utf8');
  const lightBlock = css.slice(css.indexOf(':root {'), css.indexOf('[data-theme="dark"] {'));
  const darkBlock = css.slice(css.indexOf('[data-theme="dark"] {'), css.indexOf('/* ==================== token 分区结束'));
  const parse = (block: string): Record<string, string> => {
    const out: Record<string, string> = {};
    for (const m of block.matchAll(/(--[\w-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*;/g)) {
      out[m[1]] = m[2].toLowerCase();
    }
    return out;
  };
  return { light: parse(lightBlock), dark: parse(darkBlock) };
}

const PAIRS: Array<{ name: string; fg: string; bg: string }> = [
  { name: 'note', fg: '--accent-strong', bg: '--badge-note-bg' },
  { name: 'link', fg: '--badge-link-fg', bg: '--badge-link-bg' },
  { name: 'video', fg: '--badge-video-fg', bg: '--badge-video-bg' },
  { name: 'music', fg: '--badge-music-fg', bg: '--badge-music-bg' },
  { name: 'lock', fg: '--badge-lock-fg', bg: '--badge-lock' }
];

describe('CR-28 badge 对比度（WCAG 2.1，E22/E23）', () => {
  it('E22 light 五对 ≥ 4.5:1', async () => {
    const { light } = await parseTokens();
    for (const p of PAIRS) {
      const fg = light[p.fg];
      const bg = light[p.bg];
      expect(fg, `light ${p.fg} 应有定义`).toBeDefined();
      expect(bg, `light ${p.bg} 应有定义`).toBeDefined();
      const ratio = contrast(fg, bg);
      expect(ratio, `light ${p.name} 对比度 ${ratio.toFixed(2)} 应 ≥ 4.5`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('E23 dark 五对 ≥ 4.5:1', async () => {
    const { dark } = await parseTokens();
    for (const p of PAIRS) {
      const fg = dark[p.fg];
      const bg = dark[p.bg];
      expect(fg, `dark ${p.fg} 应有定义`).toBeDefined();
      expect(bg, `dark ${p.bg} 应有定义`).toBeDefined();
      const ratio = contrast(fg, bg);
      expect(ratio, `dark ${p.name} 对比度 ${ratio.toFixed(2)} 应 ≥ 4.5`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('E24 修复只动 light：dark video/lock 保持既有达标值，--text-dim 全局值零改', async () => {
    const css = await readFile(cssPath, 'utf8');
    const { light, dark } = await parseTokens();
    // dark video/lock 既有值（修复前实测达标，不得回改）
    expect(dark['--badge-video-fg']).toBe('#fbbf24');
    expect(dark['--badge-lock']).toBe('#2c343d');
    expect(dark['--text-dim']).toBe('#a3adb8');
    // light --text-dim 零改（lock 修复走新 token，不动全局值）
    expect(light['--text-dim']).toBe('#667085');
    // badge-lock 消费改走 --badge-lock-fg（不再用 --text-dim）
    const badgeLockBlock = css.slice(css.indexOf('.badge-lock {'), css.indexOf('.badge-lock {') + 200);
    expect(badgeLockBlock).toContain('var(--badge-lock-fg)');
    expect(badgeLockBlock).not.toContain('var(--text-dim)');
  });
});
