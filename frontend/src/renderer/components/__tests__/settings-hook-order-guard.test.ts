/**
 * SettingsDialog hook 序纪律守护（expert-team-29 iter-1 v0.42.0——K1 根因面，源码级
 * readFile 断言，无 jsdom 基建豁免口径沿 viewer-hook-order-guard 先例）。
 *
 * 背景：`if (!open || !config)` 早退原在 :153，其后 :169 起约 30 枚 useCallback——
 * config 异步到达前后 hook 数随渲染翻转变化，属 React #310 同类结构隐患（条件挂载
 * `{settingsOpen && …}` 掩盖 open 恒真，但 config 首载 null→非空仍触发）。
 * 修复 = 30 枚 hook 整块上移至早退之前（commitPort 的 config.mcp.port 改 config?.mcp.port
 * 空安全 + 依赖数组同步），早退后仅剩非 hook 派生与渲染。
 *
 * 守护面：全部 useXxx( hook 调用必须位于首个早退 `if (!open || !config) {` 之前。
 */
import { describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

async function readSettingsDialog(): Promise<string> {
  return readFile(join(here, '..', 'SettingsDialog.tsx'), 'utf8');
}

describe('SettingsDialog hook 序纪律（K1 修复守护）', () => {
  it('首个早退 if (!open || !config) 在场（锚点漂移即测试失效，先钉锚点）', async () => {
    const src = await readSettingsDialog();
    expect(src.indexOf('if (!open || !config) {')).toBeGreaterThan(-1);
  });

  it('全部 hook 调用位于 !open || !config 早退之前——早退后零 hook（#310 结构隐患钉死）', async () => {
    const src = await readSettingsDialog();
    const earlyIdx = src.indexOf('if (!open || !config) {');
    const hookRe = /\buse[A-Z][A-Za-z]*\s*(<[^>]*>)?\s*\(/g;
    const after: string[] = [];
    let m: RegExpExecArray | null;
    while ((m = hookRe.exec(src)) !== null) {
      if (m.index > earlyIdx) after.push(m[0]);
    }
    expect(after).toEqual([]);
  });

  it('commitPort 空安全：回调用 config?.mcp.port（早退上移后回调先于早退定义，零直接解引用）', async () => {
    const src = await readSettingsDialog();
    const start = src.indexOf('const commitPort = useCallback');
    expect(start, 'commitPort 回调在位（锚点漂移即测试失效）').toBeGreaterThan(-1);
    const end = src.indexOf('}, [portText', start);
    expect(end, 'commitPort 依赖数组收尾锚点在位').toBeGreaterThan(start);
    const block = src.slice(start, end);
    expect(block, 'commitPort 用 config?.mcp.port 空安全访问').toContain('config?.mcp.port');
    expect(block, 'commitPort 零 config.mcp.port 直接解引用').not.toMatch(/\bconfig\.mcp\.port\b/);
  });
});
