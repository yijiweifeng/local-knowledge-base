/**
 * ItemList 搜索分支截断提示行结构断言（0.16.0 批次 5 C76，T02，设计 D2/§1.7）：
 * 无 jsdom 基建——源码级结构断言钉死提示行落点与形态（tag-manage-dialog.test 手法先例）：
 * ① 提示行落点 = list-header 之后、命中行之前（结果区顶部）；
 * ② 类名双特征 = form-hint（弱化小字族）+ search-trunc-hint（结构类，机器可区分分支归属）；
 * ③ 触发判定单一来源 = lib/search-truncation 纯函数（ItemList 零内联判定逻辑）；
 * ④ CSS 结构类间距 token 纪律（分区外零字面量——tokens.test 静态检查配套）。
 * 分支来源口径：提示显示/不显示/操作符抑制由 buildTruncationNotice 单测矩阵覆盖（逐字断言），
 * 本断言仅钉呈现面形态——禁止仅凭「有结果」跨分支通过。
 */
import { describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const itemListSrc = await readFile(join(here, '..', 'ItemList.tsx'), 'utf8');
const cssSrc = await readFile(join(here, '..', '..', 'styles', 'global.css'), 'utf8');

describe('ItemList 搜索分支截断提示行（C76 结构断言）', () => {
  it('提示行落点：list-header 之后（结果区顶部）且经纯函数单一来源判定', () => {
    expect(itemListSrc).toContain("import { buildTruncationNotice } from '../lib/search-truncation';");
    const iHeader = itemListSrc.indexOf('list-header list-header-bulk');
    const iNotice = itemListSrc.indexOf('search-trunc-hint');
    expect(iHeader).toBeGreaterThan(-1);
    expect(iNotice).toBeGreaterThan(iHeader); // 落点 = header 后（命中行 map 之前——见下条）
    const iMap = itemListSrc.indexOf('{visibleHits.map((hit: SearchHit)');
    expect(iNotice).toBeLessThan(iMap);
  });

  it('类名双特征：form-hint 弱化小字族 + search-trunc-hint 结构类（分支归属可测特征）', () => {
    expect(itemListSrc).toContain('className="form-hint search-trunc-hint"');
  });

  it('ItemList 零内联判定：提示条件不在组件内展开（buildTruncationNotice 调用恰一次）', () => {
    const calls = itemListSrc.match(/buildTruncationNotice\(/g) ?? [];
    expect(calls).toHaveLength(1); // import 行不含调用括号形态——命中即调用点
  });

  it('CSS 结构类间距 token 纪律：.search-trunc-hint 全 var() 引用（分区外零字面量）', () => {
    const m = /\.search-trunc-hint\s*\{([^}]*)\}/.exec(cssSrc);
    expect(m).not.toBeNull();
    expect(m?.[1]).toContain('var(--space-sm)');
    expect(/[\dh]\s*px|\d+px/.test(m?.[1] ?? '')).toBe(false); // 零 px 字面量
  });
});