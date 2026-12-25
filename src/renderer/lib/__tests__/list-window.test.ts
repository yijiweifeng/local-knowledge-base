/**
 * iter-5 C120 ItemList 行窗口化——编排层测试族（0.21.0 expert-team-21；test-plan §2 AC-10
 * 六例 + §3 iter-5 行 list-window 6 例；A 级纯函数外提——lib/list-window.ts layoutRowWindow
 * 编排 + computeWindow 保护面消费；虚拟滚动族 virtual-list.test 同款纪律同谱）。
 *
 * 落位登记（test-plan D-1 #6 + system-design §5.3）：统一索引空间单窗口——[置顶(0..P-1),
 * 余量(P..P+R-1)]；computeWindow 纯核心零改动消费（virtual-list.test 16 例保护面——窗口
 * 算术不重复造轮不重复钉死）；本族 = 编排层（两组切片映射 + 置顶标题行常量偏移 + spacer
 * 透传）+ 源码结构联动面（例 ⑤⑥——搜索分支窗口化形态 + renderNoteRow 零改动自证）。
 *
 * 红绿预期：模块未建（../list-window 收集失败）——预期红；iter-5 施工件建后全绿
 * （test-plan §1.5 测试先落纪律）。零真实网络；零真实库；零 git。
 */
import { describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { computeWindow } from '../virtual-list';
import { layoutRowWindow } from '../list-window';
import { VIRTUAL_PIN_TITLE_HEIGHT, VIRTUAL_ROW_HEIGHT_STANDARD } from '../../../shared/constants';

const here = dirname(fileURLToPath(import.meta.url));
const itemListSrc = await readFile(join(here, '..', '..', 'components', 'ItemList.tsx'), 'utf8');

describe('list-window 统一索引空间编排（AC-10）', () => {
  it('① 置顶组恒顶 + 窗口跨界切片正确（统一索引 P 偏移映射——两组同谱零特判）', () => {
    const rh = VIRTUAL_ROW_HEIGHT_STANDARD;
    // P=3 置顶组 + 窗口 start=2 end=8 跨界：统一索引 2 → pinnedNotes[2]；3..7 → restNotes[0..4]
    const win = { start: 2, end: 8, padTop: 2 * rh, padBottom: 5 * rh };
    const layout = layoutRowWindow(win, 3, VIRTUAL_PIN_TITLE_HEIGHT);
    expect(layout.showPinTitle, 'start>0 → 标题行不在窗口内（padTop H_TITLE 偏移吸收面）').toBe(false);
    expect(layout.padTop, 'padTop = computeWindow 透传 + 置顶标题行常量偏移（§5.3 H_TITLE 面）').toBe(2 * rh + VIRTUAL_PIN_TITLE_HEIGHT);
    expect(layout.pinnedRange, '置顶组切片 [2,3)——统一索引 <P → pinnedNotes[idx]（恒顶组内排序对齐）').toEqual([2, 3]);
    expect(layout.restRange, '余量组切片 [0,5)——统一索引 ≥P → restNotes[idx−P]（P 偏移映射）').toEqual([0, 5]);
    // start=0 && P>0 → 标题行随窗渲染面
    const top = layoutRowWindow({ start: 0, end: 8, padTop: 0, padBottom: 0 }, 3, VIRTUAL_PIN_TITLE_HEIGHT);
    expect(top.showPinTitle, 'start=0 && P>0 → 标题行随窗口渲染').toBe(true);
    expect(top.padTop, 'start=0 → padTop 零偏移（标题行窗内原生位——spacer 零高度）').toBe(0);
    // P=0 退化面（无置顶/搜索分支同谱）：标题行零渲染零偏移
    const noPin = layoutRowWindow({ start: 0, end: 8, padTop: 0, padBottom: 0 }, 0, VIRTUAL_PIN_TITLE_HEIGHT);
    expect(noPin.showPinTitle, 'P=0 → 标题行零渲染').toBe(false);
    expect(noPin.pinnedRange, 'P=0 → 置顶组空切片 [0,0)').toEqual([0, 0]);
  });

  it('② 切片边界：顶/底/越界/空库四夹具 computeWindow 真实消费（16 例保护面零重复钉死——编排层映射核验）', () => {
    const rh = VIRTUAL_ROW_HEIGHT_STANDARD;
    // 顶夹具：scrollTop=0 → start=0（overscan 钳 0）
    const top = computeWindow({ scrollTop: 0, viewportHeight: 600, rowHeight: rh, itemCount: 13 });
    const topL = layoutRowWindow(top, 3, VIRTUAL_PIN_TITLE_HEIGHT);
    expect(topL.pinnedRange, '顶夹具：置顶组从 0 起').toEqual([0, Math.min(top.end, 3)]);
    // 底夹具：scrollTop 钳底 → end=itemCount，余量组尾 = R
    const bottom = computeWindow({ scrollTop: 12 * rh, viewportHeight: 600, rowHeight: rh, itemCount: 13 });
    const bottomL = layoutRowWindow(bottom, 3, VIRTUAL_PIN_TITLE_HEIGHT);
    expect(bottomL.restRange[1], '底夹具：end 钳 itemCount → 余量组尾 = R(10)').toBe(10);
    expect(bottomL.showPinTitle, '底夹具 start>0 → 标题行零渲染').toBe(false);
    // 越界 scrollTop：浏览器原生钳制语义面——纯函数 end min itemCount 零越界
    const oob = computeWindow({ scrollTop: 99999, viewportHeight: 600, rowHeight: rh, itemCount: 13 });
    const oobL = layoutRowWindow(oob, 3, VIRTUAL_PIN_TITLE_HEIGHT);
    expect(oobL.restRange[1], '越界 scrollTop：end min itemCount 钳制零溢出').toBe(10);
    // 空库夹具：[0,0) 零渲染零抛错（computeWindow 边界防御面承接）
    const empty = computeWindow({ scrollTop: 0, viewportHeight: 600, rowHeight: rh, itemCount: 0 });
    const emptyL = layoutRowWindow(empty, 0, VIRTUAL_PIN_TITLE_HEIGHT);
    expect(emptyL.pinnedRange, '空库：置顶组 [0,0) 零渲染').toEqual([0, 0]);
    expect(emptyL.restRange, '空库：余量组 [0,0) 零渲染').toEqual([0, 0]);
    expect(emptyL.showPinTitle, '空库 P=0 → 标题行零渲染').toBe(false);
    expect(emptyL.padTop, '空库：padTop 零').toBe(0);
    expect(emptyL.padBottom, '空库：padBottom 零').toBe(0);
  });

  it('③ spacer 透传面：padTop/padBottom 编排函数透传 + H_TITLE 偏移两面（零绝对定位纪律）', () => {
    // P=0 退化面（搜索分支同谱）：computeWindow pad 纯透传零偏移
    const pass = layoutRowWindow({ start: 5, end: 9, padTop: 500, padBottom: 300 }, 0, VIRTUAL_PIN_TITLE_HEIGHT);
    expect(pass, 'P=0 退化面：pad 透传零偏移 + restRange=[start,end) 全窗口').toEqual({
      showPinTitle: false,
      padTop: 500,
      padBottom: 300,
      pinnedRange: [0, 0],
      restRange: [5, 9],
    });
    // 偏移面：start>0 && P>0 → padTop + H_TITLE（标题行空间偏移吸收——窗口行起点零错位）
    const offset = layoutRowWindow({ start: 5, end: 9, padTop: 500, padBottom: 300 }, 3, 26);
    expect(offset.padTop, 'start>0 && P>0 → padTop = 透传 + H_TITLE').toBe(526);
    expect(offset.padBottom, 'padBottom 纯透传零偏移（底部 spacer 恒 computeWindow 原值）').toBe(300);
    expect(offset.showPinTitle, 'start>0 → 标题行不随窗').toBe(false);
  });

  it('④ 非窗口化面零变化：行数 < 窗口容量 → 全量渲染（slice 恒等零退化回归面）', () => {
    const win = computeWindow({ scrollTop: 0, viewportHeight: 600, rowHeight: 108, itemCount: 6 }); // 容量 11 > 6 → 全量
    const layout = layoutRowWindow(win, 2, VIRTUAL_PIN_TITLE_HEIGHT);
    expect(win.end, '小库 end=min(6,11)=6 全量口径（§1.2 小库截断边界防御承接）').toBe(6);
    expect(layout.pinnedRange, '置顶组全量 [0,2)').toEqual([0, 2]);
    expect(layout.restRange, '余量组全量 [0,4)——slice 恒等零退化').toEqual([0, 4]);
    expect(layout.padTop, '顶夹具 padTop=0（spacer 零高度零视觉扰动）').toBe(0);
    expect(layout.padBottom, '底夹具 padBottom=0').toBe(0);
    expect(layout.showPinTitle, 'start=0 && P=2 → 标题行随窗渲染').toBe(true);
  });

  it('⑤ 搜索分支窗口化面：visibleHits slice 形态登记 + 提示行落点语义保持（受控更新三点套——:27 锚点零变化面）', () => {
    // 新形态字面量登记（§5.3 接线方式 = 渲染名 visibleHits 保持：allHits 全量口径 + hitWin 窗口
    // slice——item-list-search.test :27 indexOf 锚点字面量字节稳定面，受控更新①锚点零改动落位）
    expect(itemListSrc, '搜索分支窗口切片形态在位（allHits → hitWin → visibleHits slice）').toContain(
      'const visibleHits = allHits.slice(hitWin.start, hitWin.end);'
    );
    expect(itemListSrc, '命中行 map 面零改动（:27 字面量钉锚点稳定——受控更新①锚点零变化面）').toContain(
      '{visibleHits.map((hit: SearchHit)'
    );
    // 语义保持自证（受控更新②——提示行落点先于命中行渲染结构零弱化：iNotice < iMap）
    const iNotice = itemListSrc.indexOf('search-trunc-hint');
    const iMap = itemListSrc.indexOf('{visibleHits.map((hit: SearchHit)');
    expect(iNotice, '提示行落点在位').toBeGreaterThan(-1);
    expect(iMap, '命中行 map 落点在位').toBeGreaterThan(-1);
    expect(iNotice, '提示行落点仍先于命中行 map（§5.3 DOM 序纪律：头 → 提示 → 窗口行面）').toBeLessThan(iMap);
    // spacer 与提示行零碰撞（受控更新③行为例——padTop spacer 落提示行后命中行 map 前）
    const iSpacer = itemListSrc.indexOf('height: hitWin.padTop');
    expect(iSpacer, '搜索分支 padTop spacer 在位').toBeGreaterThan(-1);
    expect(iSpacer, 'spacer 落提示行后（零碰撞——提示行独立块）').toBeGreaterThan(iNotice);
    expect(iSpacer, 'spacer 落命中行 map 前（窗口行面首位）').toBeLessThan(iMap);
  });

  it('⑥ renderNoteRow 零改动自证：行内徽标面零碰撞（lock-badge 4 例前置条件——slice 先 map 后行内不动）', () => {
    const fnStart = itemListSrc.indexOf('const renderNoteRow = (note: Note, pinned: boolean)');
    const fnEnd = itemListSrc.indexOf('const sectionClass');
    expect(fnStart, 'renderNoteRow 签名逐字在位（零改动）').toBeGreaterThan(-1);
    expect(fnEnd, '函数域界锚在位').toBeGreaterThan(fnStart);
    const region = itemListSrc.slice(fnStart, fnEnd);
    expect(region, '行内 badge-lock 挂载面在位（接入点数=3 前置——§6.3④ 零漂移）').toContain('badge badge-lock');
    expect(region, '行内 badge-enc 挂载面在位（iter-1 面零交叉——R6 独立类名 disjoint）').toContain('badge badge-enc');
    expect(region, '行 key 面零改动（note.meta.id——窗口切片 key 稳定数据面）').toContain('key={note.meta.id}');
    expect(region, 'isNoteLocked 同源消费面零改动（③例前置）').toContain('isNoteLocked(locks, note.meta.id)');
  });
});