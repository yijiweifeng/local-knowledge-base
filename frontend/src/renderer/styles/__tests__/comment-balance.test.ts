/**
 * DEF-1 CSS 注释平衡守卫（expert-team-28 iter-2 v0.41.0，test-plan E38–E40）：
 * 全文开闭注释标记计数平衡且扫描时深度恒非负（禁注释体内未转义闭合序列提前闭合吞规则）；
 * EOF 分区顺序 iter-1 在前、iter-2 在后，且 iter-2 分区恰一对注释标记。
 */
import { describe, it, expect } from 'vitest';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const cssPath = join(here, '..', 'global.css');

async function readCss(): Promise<string> {
  return readFile(cssPath, 'utf8');
}

/** 逐字符扫描：返回注释深度序列校验结果（深度恒 ≥0、结尾归零、注释体零未转义闭合） */
function scanComments(css: string): { opens: number; closes: number; strayClose: boolean; unterminated: boolean } {
  let depth = 0;
  let opens = 0;
  let closes = 0;
  let strayClose = false;
  let unterminated = false;
  for (let i = 0; i < css.length - 1; i++) {
    if (css[i] === '/' && css[i + 1] === '*') {
      if (depth === 0) opens++;
      depth++;
      i++;
    } else if (css[i] === '*' && css[i + 1] === '/') {
      if (depth === 0) strayClose = true;
      depth--;
      closes++;
      i++;
    }
  }
  if (depth !== 0) unterminated = true;
  return { opens, closes, strayClose, unterminated };
}

describe('DEF-1 注释平衡（E39/E40）', () => {
  it('全文 /* 计数 == */ 计数且扫描深度恒 ≥0、无未闭合注释', async () => {
    const css = await readCss();
    const r = scanComments(css);
    expect(r.opens, '/* 计数应等于 */ 计数').toBe(r.closes);
    expect(r.strayClose, '存在注释外 */（提前闭合吞规则嫌疑）').toBe(false);
    expect(r.unterminated, '存在未闭合 /*').toBe(false);
  });
});

describe('EOF 分区顺序与唯一性（E38）', () => {
  it('iter-1 分区在前、iter-2 分区在后，各恰一处标记', async () => {
    const css = await readCss();
    const it1 = 'iter-1 v0.40.0 DialogShell / ErrorNotice 分区';
    const it2 = 'iter-2 v0.41.0 窄窗响应式三档分区';
    expect(css.split(it1)).toHaveLength(2);
    expect(css.split(it2)).toHaveLength(2);
    expect(css.indexOf(it1)).toBeLessThan(css.indexOf(it2));
  });

  it('iter-2 v0.41.0 分区恰一对注释标记（分区头注唯一——段尾界于 et-29 分区头注）', async () => {
    const css = await readCss();
    const markerIdx = css.indexOf('iter-2 v0.41.0 窄窗响应式三档分区');
    // et-29 iter-1 分区接其后——段尾界于 et-29 分区头注的开括号（EOF 追加顺序，防跨分区误计）
    const et29Marker = css.indexOf('iter-1 v0.42.0 壳层收敛 / 加载态 / 空态分区');
    expect(et29Marker).toBeGreaterThan(markerIdx);
    const et29Open = css.lastIndexOf('/*', et29Marker);
    const segment = css.slice(css.lastIndexOf('/*', markerIdx), et29Open);
    expect([...segment.matchAll(/\/\*/g)]).toHaveLength(1);
    expect([...segment.matchAll(/\*\//g)]).toHaveLength(1);
  });

  // expert-team-29 iter-1 v0.42.0：et-29 分区接在 et-28 v0.41.0 分区之后（EOF 追加顺序）
  // iter-2 v0.43.0 分区接其后——段尾界于 iter-2 分区头注的开括号（防跨分区误计）
  it('et-29 iter-1 分区在 et-28 v0.41.0 分区之后且恰一对注释标记', async () => {
    const css = await readCss();
    const et29 = 'iter-1 v0.42.0 壳层收敛 / 加载态 / 空态分区';
    const it2v41 = 'iter-2 v0.41.0 窄窗响应式三档分区';
    expect(css.split(et29)).toHaveLength(2);
    expect(css.indexOf(et29)).toBeGreaterThan(css.indexOf(it2v41));
    const markerIdx = css.indexOf(et29);
    const et29it2Marker = css.indexOf('iter-2 v0.43.0 分屏把手拖拽分区');
    expect(et29it2Marker).toBeGreaterThan(markerIdx);
    const et29it2Open = css.lastIndexOf('/*', et29it2Marker);
    const segment = css.slice(css.lastIndexOf('/*', markerIdx), et29it2Open);
    expect([...segment.matchAll(/\/\*/g)]).toHaveLength(1);
    expect([...segment.matchAll(/\*\//g)]).toHaveLength(1);
  });

  // expert-team-29 iter-2 v0.43.0：分屏把手拖拽分区接在 iter-1 分区之后（EOF 追加顺序）
  it('et-29 iter-2 分区在 iter-1 分区之后且恰一对注释标记（段尾界于 v2 分区头注）', async () => {
    const css = await readCss();
    const et29it1 = 'iter-1 v0.42.0 壳层收敛 / 加载态 / 空态分区';
    const et29it2 = 'iter-2 v0.43.0 分屏把手拖拽分区';
    expect(css.split(et29it2)).toHaveLength(2);
    expect(css.indexOf(et29it2)).toBeGreaterThan(css.indexOf(et29it1));
    const markerIdx = css.indexOf(et29it2);
    const v2Marker = css.indexOf('媒体播放器 v2 自定义控制条');
    expect(v2Marker).toBeGreaterThan(markerIdx);
    const v2Open = css.lastIndexOf('/*', v2Marker);
    const segment = css.slice(css.lastIndexOf('/*', markerIdx), v2Open);
    expect([...segment.matchAll(/\/\*/g)]).toHaveLength(1);
    expect([...segment.matchAll(/\*\//g)]).toHaveLength(1);
  });

  // 播放器 v2 升级轮（2027-01-02）：v2 分区接在 et-29 iter-2 分区之后（EOF 追加顺序）
  it('媒体播放器 v2 分区在 et-29 iter-2 分区之后且恰一对注释标记（段尾至 EOF）', async () => {
    const css = await readCss();
    const et29it2 = 'iter-2 v0.43.0 分屏把手拖拽分区';
    const v2 = '媒体播放器 v2 自定义控制条';
    expect(css.split(v2)).toHaveLength(2);
    expect(css.indexOf(v2)).toBeGreaterThan(css.indexOf(et29it2));
    const markerIdx = css.indexOf(v2);
    const segment = css.slice(css.lastIndexOf('/*', markerIdx));
    expect([...segment.matchAll(/\/\*/g)]).toHaveLength(1);
    expect([...segment.matchAll(/\*\//g)]).toHaveLength(1);
  });
});
