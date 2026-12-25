/**
 * ItemList 搜索分支截断提示行结构断言（0.16.0 批次 5 C76，T02，设计 D2/§1.7）：
 * 无 jsdom 基建——源码级结构断言钉死提示行落点与形态（tag-manage-dialog.test 手法先例）：
 * ① 提示行落点 = list-header 之后、命中行之前（结果区顶部）；
 * ② 类名双特征 = form-hint（弱化小字族）+ search-trunc-hint（结构类，机器可区分分支归属）；
 * ③ 触发判定单一来源 = lib/search-truncation 纯函数（ItemList 零内联判定逻辑）；
 * ④ CSS 结构类间距 token 纪律（分区外零字面量——tokens.test 静态检查配套）。
 * 分支来源口径：提示显示/不显示/操作符抑制由 buildTruncationNotice 单测矩阵覆盖（逐字断言），
 * 本断言仅钉呈现面形态——禁止仅凭「有结果」跨分支通过。
 *
 * iter-5 受控更新登记（0.21.0 expert-team-21 C120 窗口化——test-plan §6.1 三点套法执行记录）：
 * ① 锚点字面量零改动——窗口化接线方式 = 渲染名 visibleHits 保持（allHits 全量口径 + hitWin
 *    窗口 slice；:27 indexOf 锚点 `{visibleHits.map((hit: SearchHit)` 字节稳定面——优先落位，
 *    §8「锚点更新」受控面由本接线方式吸收零执行；偏差登记 ITERATION-NOTES）；
 * ② 语义保持自证——「截断提示行落点先于命中行渲染」断言判别力零弱化（:21-29 结构零改动 +
 *    行为例①链序复核）；
 * ③ 行为例只增——+2 例（窗口化落点链序 + spacer 形态零碰撞，§6.1③）；既有 4 例零触碰零弱化
 *    （五禁②③零违反面）。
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

  // ---- iter-5 窗口化行为例（受控更新③行为例只增——§6.1③；既有 4 例零触碰零弱化）----
  it('iter-5 窗口化行为例①：窗口化后提示行落点仍先于命中行 map（受控更新②语义保持自证面）', () => {
    // DOM 序纪律（§5.3）：header「N 条命中」→ 截断提示行 → 窗口行面（padTop spacer → slice 行 → padBottom spacer）
    const iHeader = itemListSrc.indexOf('list-header list-header-bulk');
    const iNotice = itemListSrc.indexOf('search-trunc-hint');
    const iSpacer = itemListSrc.indexOf('height: hitWin.padTop');
    const iMap = itemListSrc.indexOf('{visibleHits.map((hit: SearchHit)');
    expect(iHeader, 'header 锚在位（首现 = 既有结构面零改动）').toBeGreaterThan(-1);
    expect(iNotice, '提示行落点先于 header 后结果区顶部面零改动').toBeGreaterThan(iHeader);
    expect(iSpacer, 'padTop spacer 落提示行后（窗口行面首位——提示行与 spacer 零碰撞）').toBeGreaterThan(iNotice);
    expect(iMap, '命中行 map 随 spacer 后——提示行落点语义零改动（既有 :28 断言面链序复核）').toBeGreaterThan(iSpacer);
  });

  it('iter-5 窗口化行为例②：spacer 与提示行零碰撞（inline style 结构值面——C-20 豁免口径登记）', () => {
    // spacer = inline style height 结构值（§5.3——width/height 族非 tokens.test ④治理面；
    // 零新 CSS 类零新规则；list-window 族 spacer 同构面同款口径）
    expect(itemListSrc, 'padTop spacer inline 形态在位').toContain('style={{ height: hitWin.padTop }}');
    expect(itemListSrc, 'padBottom spacer inline 形态在位').toContain('style={{ height: hitWin.padBottom }}');
    // 提示行独立块零嵌套：截断提示行条件块与 spacer 同级序列（form-hint 结构类名面零碰撞）
    const iNotice = itemListSrc.indexOf('className="form-hint search-trunc-hint"');
    const iSpacer = itemListSrc.indexOf('style={{ height: hitWin.padTop }}');
    expect(iNotice, '提示行独立块在位（既有②类名双特征面零碰撞）').toBeGreaterThan(-1);
    expect(iSpacer, 'spacer 与提示行零碰撞（提示行落窗口行面之前——DOM 序纪律面）').toBeGreaterThan(iNotice);
  });
});