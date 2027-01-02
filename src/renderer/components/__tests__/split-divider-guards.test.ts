/**
 * 分屏把手源码级守卫（expert-team-29 iter-2 v0.43.0 CR-30，test-plan E33–E42）：
 * 组件结构（role/aria/键盘）+ 指针捕获链调用点与顺序 + 拖拽层零 clamp 纪律 + 窄档守卫 +
 * App 接线（--split-ratio / 挂载镜像零改 / 退化零改 / PREFS_VERSION 零 bump）+ CSS 分区。
 * 运行时拖拽行为（真实指针/键盘序列）留 rig 9227 走查（E45）——零 jsdom 基建豁免口径。
 */
import { describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(here, '..', '..', '..', '..');

async function readRepo(relativePath: string): Promise<string> {
  return readFile(join(repoRoot, relativePath), 'utf8');
}

/** 截取 SplitDivider 源码中两个标记之间的段（handler 体定向检查用） */
function segment(src: string, from: string, to: string): string {
  const i = src.indexOf(from);
  const j = src.indexOf(to, i + 1);
  if (i < 0 || j < 0) throw new Error(`段标记缺失：${from} → ${to}`);
  return src.slice(i, j);
}

describe('SplitDivider 组件结构（E34）', () => {
  it('role="separator" + aria-orientation + valuemin/max/now（百分比整数）+ tabIndex 条件 + aria-label', async () => {
    const src = await readRepo('src/renderer/components/SplitDivider.tsx');
    expect(src).toContain('className="split-divider"');
    expect(src).toContain('role="separator"');
    expect(src).toContain('aria-orientation="vertical"');
    expect(src).toContain('aria-valuemin={20}');
    expect(src).toContain('aria-valuemax={80}');
    expect(src).toMatch(/aria-valuenow=\{Math\.round\(ratio \* 100\)\}/);
    expect(src).toContain('tabIndex={narrow ? -1 : 0}'); // 宽档 0 可聚焦（E34）；窄档 -1 出 tab 序
    expect(src).toContain('aria-label="分屏比例"');
  });

  it('K1 hook 序纪律：零条件早退（hook 数恒定）+ narrow 派生居全部 hook 之后', async () => {
    const src = await readRepo('src/renderer/components/SplitDivider.tsx');
    expect(src, '组件零 return null 早退（React #310 结构消除——narrow 走属性条件面）').not.toContain('return null');
    const lastHook = Math.max(
      src.lastIndexOf('useNarrowTier()'),
      src.lastIndexOf('useRef<'),
      src.lastIndexOf('useCallback('),
      src.lastIndexOf('useEffect(')
    );
    const narrowDerive = src.indexOf("const narrow = tier === 'list-narrow' || tier === 'drawer';");
    expect(narrowDerive, 'narrow 派生行在场').toBeGreaterThan(-1);
    expect(narrowDerive, 'narrow 派生居全部 hook 之后').toBeGreaterThan(lastHook);
  });
});

describe('指针捕获链（E35/E40 裁定 4）', () => {
  it('onPointerDown：preventDefault + setPointerCapture + startRatio 记录 + is-dragging 加类', async () => {
    const src = await readRepo('src/renderer/components/SplitDivider.tsx');
    const down = segment(src, 'const onPointerDown', 'const onPointerMove');
    expect(down).toContain('e.preventDefault()');
    expect(down).toContain('setPointerCapture(e.pointerId)');
    expect(down).toContain('startRatio: ratio');
    expect(down).toContain("classList.add('is-dragging')");
  });

  it('onPointerMove：只写 setSplitInSession 会话镜像（零 setSplitEnabled/零 prefs 写）', async () => {
    const src = await readRepo('src/renderer/components/SplitDivider.tsx');
    const move = segment(src, 'const onPointerMove', 'const endDrag');
    expect(move).toContain('setSplitInSession(');
    expect(move).toContain('ratioFromPointerX(');
    expect(move).not.toContain('setSplitEnabled');
    expect(move).not.toContain('prefsSetViewState');
  });

  it('pointerup/pointercancel 一次性 setSplitEnabled（调用点与顺序钉死；窄档条件摘除形态）', async () => {
    const src = await readRepo('src/renderer/components/SplitDivider.tsx');
    expect(src).toContain('onPointerUp={narrow ? undefined : (e) => endDrag(e, false)}');
    expect(src).toContain('onPointerCancel={narrow ? undefined : (e) => endDrag(e, true)}');
    const end = segment(src, 'const endDrag', 'const onKeyDown');
    expect(end).toContain('setSplitEnabled(');
  });

  it('E40 pointercancel 回滚：startRatio 记录 + cancel 分支 setSplitEnabled({ ratio: drag.startRatio })', async () => {
    const src = await readRepo('src/renderer/components/SplitDivider.tsx');
    const end = segment(src, 'const endDrag', 'const onKeyDown');
    expect(end).toMatch(/if \(cancel\)[\s\S]*setSplitEnabled\(\{ ratio: drag\.startRatio \}\)/);
    expect(end).toContain("classList.remove('is-dragging')");
  });
});

describe('键盘微调（E36 裁定 5）', () => {
  it('ArrowLeft/Right ±步长 + Shift 粗步长 + Home/End 端点 + preventDefault + 每键单写', async () => {
    const src = await readRepo('src/renderer/components/SplitDivider.tsx');
    const key = segment(src, 'const onKeyDown', 'return (');
    expect(key).toContain("e.key === 'ArrowLeft'");
    expect(key).toContain("e.key === 'ArrowRight'");
    expect(key).toContain("e.key === 'Home'");
    expect(key).toContain("e.key === 'End'");
    expect(key).toContain('e.shiftKey');
    expect(key).toContain('stepRatio(ratio');
    expect(key).toContain('e.preventDefault()');
    expect(key).toContain('setSplitEnabled({ ratio: next })');
    // 步长字面量唯一源 = lib/split-drag（组件零字面量双写）
    const lib = await readRepo('src/renderer/lib/split-drag.ts');
    expect(lib).toContain('export const KEY_STEP = 0.02;');
    expect(lib).toContain('export const KEY_STEP_COARSE = 0.1;');
    expect(lib).toContain('export const KEY_HOME_RATIO = 0.2;');
    expect(lib).toContain('export const KEY_END_RATIO = 0.8;');
  });
});

describe('拖拽层零 clamp 纪律（E33）', () => {
  it('SplitDivider 零 SPLIT_RATIO_MIN/MAX import、零 Math.min/max', async () => {
    const src = await readRepo('src/renderer/components/SplitDivider.tsx');
    expect(src).not.toContain('SPLIT_RATIO_MIN');
    expect(src).not.toContain('SPLIT_RATIO_MAX');
    expect(src).not.toMatch(/Math\.(min|max)\(/);
  });

  it('split-drag 纯函数核零 clamp（换算/叠加不截断——clamp 归 setSplit 纯核）', async () => {
    const lib = await readRepo('src/renderer/lib/split-drag.ts');
    expect(lib).not.toContain('SPLIT_RATIO');
    expect(lib).not.toMatch(/Math\.(min|max)\(/);
  });
});

describe('窄档守卫 + 卸载清理（E38/E39）', () => {
  it('消费 useNarrowTier + 窄档处理器摘除/tabIndex -1/aria-hidden（JS 守卫面——元素保留 DOM，CSS 隐藏双保险）', async () => {
    const src = await readRepo('src/renderer/components/SplitDivider.tsx');
    expect(src).toContain("import { useNarrowTier } from '../hooks/useNarrowTier';");
    expect(src).toContain('const tier = useNarrowTier();');
    expect(src).toContain("const narrow = tier === 'list-narrow' || tier === 'drawer';");
    expect(src).toContain('aria-hidden={narrow ? true : undefined}');
    expect(src).toContain('onPointerDown={narrow ? undefined : onPointerDown}');
    expect(src).toContain('onPointerMove={narrow ? undefined : onPointerMove}');
    expect(src).toContain('onPointerUp={narrow ? undefined : (e) => endDrag(e, false)}');
    expect(src).toContain('onPointerCancel={narrow ? undefined : (e) => endDrag(e, true)}');
    expect(src).toContain('onKeyDown={narrow ? undefined : onKeyDown}');
  });

  it('is-dragging 容器加类/移除类 + 卸载兜底清理（防拖拽中卸载类残留）', async () => {
    const src = await readRepo('src/renderer/components/SplitDivider.tsx');
    expect(src).toContain("classList.add('is-dragging')");
    expect(src).toContain('dragRef.current?.container.classList.remove(\'is-dragging\')');
  });
});

describe('App 接线（E37/E41/E42）', () => {
  it('App 写 --split-ratio 变量 + data-split-ratio 披露保留 + SplitDivider 替换裸 div', async () => {
    const app = await readRepo('src/renderer/App.tsx');
    expect(app).toMatch(/'--split-ratio':\s*split\.ratio/);
    expect(app).toContain('data-split-ratio={split.ratio}');
    expect(app).toContain('<SplitDivider ratio={split.ratio} />');
    expect(app).toContain("import { SplitDivider } from './components/SplitDivider';");
    expect(app).not.toContain('<div className="split-divider" />');
  });

  it('E41 启动镜像同步零改：挂载 effect 既有行在场 + PREFS_VERSION 零 bump', async () => {
    const app = await readRepo('src/renderer/App.tsx');
    expect(app).toContain('setSplitInSession({ enabled: diskSplit.enabled, ratio: diskSplit.ratio });');
    const constants = await readRepo('src/shared/constants.ts');
    expect(constants).toContain('export const PREFS_VERSION = 4;');
  });

  it('E42 退化零回归：split.enabled && tabs.length > 0 条件 + paneBNoteId null 守卫零改', async () => {
    const app = await readRepo('src/renderer/App.tsx');
    expect(app).toContain('split.enabled && tabs.length > 0');
    expect(app).toContain('paneBNoteId !== null ?');
  });

  it('E37 CSS 变量驱动：paneA flex-basis calc 规则在场（iter-2 分区）', async () => {
    const css = await readRepo('src/renderer/styles/global.css');
    expect(css).toMatch(
      /\.viewer-panes\s*>\s*\.viewer:first-child\s*\{\s*flex:\s*0 0 calc\(var\(--split-ratio,\s*0\.5\)\s*\*\s*100%\);\s*\}/
    );
    expect(css).toContain('expert-team-29 iter-2 v0.43.0 分屏把手拖拽分区');
  });

  it('E39 is-dragging CSS：容器 user-select none + pane overflow hidden/touch-action none', async () => {
    const css = await readRepo('src/renderer/styles/global.css');
    expect(css).toMatch(/\.viewer-panes\.is-dragging\s*\{[^}]*user-select:\s*none/);
    const dragPanes = css.slice(css.indexOf('.viewer-panes.is-dragging .viewer'));
    expect(dragPanes).toMatch(/overflow:\s*hidden/);
    expect(dragPanes).toMatch(/touch-action:\s*none/);
  });

  it('E38 窄档单 pane 全宽修复：≤1100 paneA flex:1（rig D6 实测 paneA 530/680 空白带根因——flex-basis 零 grow）', async () => {
    const css = await readRepo('src/renderer/styles/global.css');
    // iter-2 分区内第二处 1100 块（既有 et28 1100 块零触——append-only；本规则 paneA 全宽承接）
    const second1100 = css.indexOf('@media (max-width: 1100px)', css.indexOf('expert-team-29 iter-2 v0.43.0 分屏把手拖拽分区'));
    expect(second1100, 'iter-2 分区内 1100 块在场').toBeGreaterThan(-1);
    const block = css.slice(second1100, css.indexOf('}', css.indexOf('flex: 1', second1100)) + 1);
    expect(block).toMatch(/\.viewer-panes\s*>\s*\.viewer:first-child\s*\{\s*flex:\s*1;\s*\}/);
  });
});