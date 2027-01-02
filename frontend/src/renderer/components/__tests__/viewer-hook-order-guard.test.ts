/**
 * ViewerEditor hook 序纪律守护（v0.39.1 #310 修复轮——源码级 readFile 断言，
 * 无 jsdom 基建豁免口径沿 brand-legal-guards/commercial-hardening-guards 先例）。
 *
 * 背景：装机版用户实测「新建笔记」点击 → ErrorBoundary 兜底 React #310
 * （Rendered more hooks than during the previous render）。根因 = !ready/!selected
 * 早退之后仍挂 6 枚打字机族 hook（viewerMainRef/twRaf/updateTypewriter/
 * scheduleTypewriter + 2 effects，expert-team-25 it4 遗留）：selected=null 早退路径
 * 跳过这些 hook，新建笔记后 selected 非空全量执行 → hook 数随路径变化即崩溃。
 * 修复 = 6 hook 整块上移至早退之前（hook 体仅引用 bodyRef/focusMode/body，
 * 零 selected 派生依赖，语义零变化）。
 *
 * 守护面：全部 useXxx( hook 调用必须位于首个早退 `if (!ready) {` 之前——
 * 早退后追加 hook 即回归本缺陷族（C106 同类「结构性违规静态钉」体例）。
 */
import { describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

async function readViewerEditor(): Promise<string> {
  return readFile(join(here, '..', 'ViewerEditor.tsx'), 'utf8');
}

describe('ViewerEditor hook 序纪律（#310 修复轮守护）', () => {
  it('首个早退 if (!ready) 在场（锚点漂移即测试失效，先钉锚点）', async () => {
    const src = await readViewerEditor();
    expect(src.indexOf('if (!ready) {')).toBeGreaterThan(-1);
  });

  it('全部 hook 调用位于 !ready 早退之前——早退后零 hook（#310 根因面钉死）', async () => {
    const src = await readViewerEditor();
    const readyIdx = src.indexOf('if (!ready) {');
    // 泛型 ref 形态（useRef<HTMLElement | null>(）一并纳入：useXxx + 可选泛型段 + 调用括号
    const hookRe = /\buse[A-Z][A-Za-z]*\s*(<[^>]*>)?\s*\(/g;
    const after: string[] = [];
    let m: RegExpExecArray | null;
    while ((m = hookRe.exec(src)) !== null) {
      if (m.index > readyIdx) after.push(m[0]);
    }
    expect(after).toEqual([]);
  });
});