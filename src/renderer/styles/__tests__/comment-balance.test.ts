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

  it('iter-2 分区恰一对注释标记（分区头注唯一）', async () => {
    const css = await readCss();
    const markerIdx = css.indexOf('iter-2 v0.41.0 窄窗响应式三档分区');
    const segment = css.slice(css.lastIndexOf('/*', markerIdx));
    expect([...segment.matchAll(/\/\*/g)]).toHaveLength(1);
    expect([...segment.matchAll(/\*\//g)]).toHaveLength(1);
  });
});
