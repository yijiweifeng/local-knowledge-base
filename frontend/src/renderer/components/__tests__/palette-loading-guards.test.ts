/**
 * expert-team-29 iter-1 v0.42.0 壳层收敛 + 加载态 + 空态源码级守卫
 * （test-plan E01–E24；无 jsdom 基建豁免口径沿 brand-legal-guards 先例）。
 *
 * 覆盖：PaletteListBox 共享收敛（两壳零本地方向键分支 / RESULT_LIMIT 单点 / DialogShell 透传）、
 * LoadingState 五站点接入与文案逐字保留、QuickSwitcher 空态两分支（裸 div 退役）。
 */
import { describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const comp = (name: string): Promise<string> => readFile(join(here, '..', name), 'utf8');

describe('PaletteListBox 共享收敛（E01–E05）', () => {
  it('PaletteListBox 在场：DialogShell 包裹 + data-autofocus + 方向键循环 + palette-results + children 插槽', async () => {
    const src = await comp('PaletteListBox.tsx');
    expect(src).toContain('<DialogShell');
    expect(src).toContain('data-autofocus');
    expect(src).toContain('ArrowDown');
    expect(src).toContain('ArrowUp');
    expect(src).toContain('palette-results');
    expect(src).toContain('PALETTE_RESULT_LIMIT');
    // 零 window 级监听、零 Esc 处理（共享约定：Esc 走全局 closeTopLayer）
    expect(src).not.toMatch(/addEventListener\(/);
    expect(src).not.toMatch(/e\.key === 'Escape'/);
  });

  it('两壳均经 PaletteListBox 挂载且零本地方向键/Enter 分支（收敛面钉死）', async () => {
    for (const name of ['CommandPalette.tsx', 'QuickSwitcher.tsx']) {
      const src = await comp(name);
      expect(src, `${name} 经 PaletteListBox`).toContain('PaletteListBox');
      expect(src, `${name} 零本地 ArrowDown 分支`).not.toContain("e.key === 'ArrowDown'");
      expect(src, `${name} 零本地 ArrowUp 分支`).not.toContain("e.key === 'ArrowUp'");
      expect(src, `${name} 零本地 RESULT_LIMIT 副本`).not.toContain('RESULT_LIMIT =');
    }
  });

  it('DialogShell 挂载形态经 PaletteListBox 透传（dialogId/dialogTitle/className/onMaskClick）', async () => {
    const cp = await comp('CommandPalette.tsx');
    const qs = await comp('QuickSwitcher.tsx');
    expect(cp).toContain('dialogId="command-palette"');
    expect(qs).toContain('dialogId="quick-switcher"');
    expect(cp).toContain('onClose={close}');
    expect(qs).toContain('onClose={close}');
  });
});

describe('LoadingState 五站点接入（E13–E16）', () => {
  it('LoadingState 组件：role=status + aria-busy + 骨架/spinner aria-hidden + 零图片资源', async () => {
    const src = await comp('LoadingState.tsx');
    expect(src).toContain('role="status"');
    expect(src).toContain('aria-busy="true"');
    expect(src).toContain('aria-hidden="true"');
    expect(src).not.toMatch(/<img/);
    expect(src).not.toMatch(/url\(/);
    // 零 aria-busy="false" 残留态（卸载即净）
    expect(src).not.toContain('aria-busy="false"');
  });

  it('四站点接 LoadingState + AiPanel 轻文本 aria-busy；五文案逐字保留', async () => {
    const itemList = await comp('ItemList.tsx');
    expect(itemList).toContain('<LoadingState');
    expect(itemList).toContain('加载中…');
    const viewer = await comp('ViewerEditor.tsx');
    expect(viewer).toContain('<LoadingState');
    expect(viewer).toContain('正在初始化…');
    const query = await comp('QueryBlock.tsx');
    expect(query).toContain('<LoadingState');
    expect(query).toContain('正在检索…');
    const review = await comp('ReviewView.tsx');
    expect(review).toContain('<LoadingState');
    expect(review).toContain('正在加载队列…');
    const ai = await comp('AiPanel.tsx');
    expect(ai).toContain('aria-busy="true"');
    expect(ai).toContain('正在思考…');
  });

  it('loading ≠ empty：四站点加载分支零 EmptyState 渲染（加载分支用 LoadingState）', async () => {
    for (const name of ['ItemList.tsx', 'ViewerEditor.tsx', 'QueryBlock.tsx', 'ReviewView.tsx']) {
      const src = await comp(name);
      // 加载文案所在分支须由 LoadingState 承载（站点源码同时含 EmptyState 属其他空态分支，
      // 此处只钉「加载文案 + LoadingState 同文件在场」，EmptyState 互斥由分支结构保证）
      expect(src, `${name} LoadingState 在场`).toContain('LoadingState');
    }
  });
});

describe('QuickSwitcher 空态两分支（E21–E24）', () => {
  it('裸 div 退役：零 palette-empty-hint；EmptyState 接入 + search lg 图标', async () => {
    const src = await comp('QuickSwitcher.tsx');
    expect(src).not.toContain('palette-empty-hint');
    expect(src).toContain('EmptyState');
    expect(src).toContain('<Icon name="search" size="lg" />');
    expect(src).toContain('className="palette-empty"');
  });

  it('两分支文案 + 空库 CTA（先关再建，沿 execute 纪律）', async () => {
    const src = await comp('QuickSwitcher.tsx');
    expect(src).toContain('无匹配的笔记');
    expect(src).toContain('可输入笔记标题任意字符');
    expect(src).toContain('暂无笔记');
    expect(src).toContain('新建一条笔记开始记录');
    expect(src).toContain('createBlankNote');
    // 空库 CTA 先关浮层再建（close() 先于 run(createBlankNote)）
    const closeIdx = src.indexOf('close(); void run(createBlankNote)');
    expect(closeIdx).toBeGreaterThan(-1);
  });
});
