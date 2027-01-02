/**
 * CR-17 useNarrowTier 接入守卫（expert-team-28 iter-2 v0.41.0，test-plan E34/E36/E37/E30）：
 * 仓库无 jsdom —— 运行时 resize 行为由 rig 9226 走查；本测试只做源码级断言
 * （仿 dialog-shell / ipc-contract 惯例）：App 消费 useNarrowTier、零 TOPBAR_NARROW_WIDTH、
 * 抽屉开合态零持久化、hint 一次性守卫保留。
 */
import { describe, it, expect } from 'vitest';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const appPath = join(here, '..', '..', 'App.tsx');
const hookPath = join(here, '..', 'useNarrowTier.ts');

async function read(p: string): Promise<string> {
  return readFile(p, 'utf8');
}

describe('useNarrowTier hook（E36）', () => {
  it('hook 监听 resize 并以 tierForWidth 派生档位', async () => {
    const hook = await read(hookPath);
    expect(hook).toContain('tierForWidth');
    expect(hook).toMatch(/addEventListener\(\s*['"]resize['"]/);
    expect(hook).toMatch(/removeEventListener\(\s*['"]resize['"]/);
    expect(hook).toContain('window.innerWidth');
  });
});

describe('App.tsx 接入（E34/E37/E30）', () => {
  it('E34 App 消费 useNarrowTier 且零 TOPBAR_NARROW_WIDTH', async () => {
    const app = await read(appPath);
    expect(app).toMatch(/import\s*\{[^}]*useNarrowTier[^}]*\}\s*from\s*['"]\.\/hooks\/useNarrowTier['"]/);
    expect(app).not.toContain('TOPBAR_NARROW_WIDTH');
    expect(app).toMatch(/const\s+tier\s*=\s*useNarrowTier\(\)/);
    expect(app).toMatch(/topbarNarrow\s*=\s*tier\s*===\s*['"]drawer['"]/);
  });

  it('E37 窄态首次进入一次性 hint 守卫保留', async () => {
    const app = await read(appPath);
    expect(app).toContain('topbarNarrowHintShown');
    expect(app).toContain('TOPBAR_NARROW_HINT');
  });

  it('E27/E30 抽屉开合：data-sidebar-open + scrim + 零持久化', async () => {
    const app = await read(appPath);
    expect(app).toContain('data-sidebar-open');
    expect(app).toContain('sidebar-scrim');
    expect(app).toContain('sidebar-toggle');
    // 抽屉态零持久化：无 prefsSet/localStorage 针对 sidebar 态
    expect(app).not.toMatch(/prefsSet[A-Za-z]*\([^)]*sidebar/i);
    expect(app).not.toMatch(/localStorage\.[a-z]+\([^)]*sidebar/i);
  });
});
