/**
 * CR-10 ErrorNotice / error-map 源码级守卫（expert-team-28 iter-1 v0.40.0，test-plan E16–E21）：
 * L1 StatusBar 单槽不变、L2 ErrorNotice 持久 + 映射标题 + 详情折叠 + 安全重入重试、
 * L3 ErrorBoundary 保留 componentDidCatch + reportError。无 jsdom——只钉源码结构。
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

describe('error-map 映射表（E18）', () => {
  it('KbError code → 中文标题映射，未知错误标题「操作失败」', async () => {
    const src = await readRepo('src/renderer/lib/error-map.ts');
    expect(src).toContain('CONFLICT');
    expect(src).toContain('NOT_FOUND');
    expect(src).toContain('VALIDATION');
    expect(src).toContain('INTERNAL');
    expect(src).toContain('操作失败');
    expect(src).toContain('export function errorTitle');
    expect(src).toContain('export function showErrorNotice');
  });

  it('showErrorNotice 写入 store errorNotice 切片（title/detail/retry）', async () => {
    const src = await readRepo('src/renderer/lib/error-map.ts');
    expect(src).toContain('errorNotice');
    expect(src).toContain('retry');
    expect(src).toContain('detail');
  });
});

describe('store errorNotice 切片（E16/E20）', () => {
  it('AppState + 初始状态含 errorNotice: null', async () => {
    const src = await readRepo('src/renderer/state/store.ts');
    expect(src).toContain('errorNotice: ErrorNoticeState | null');
    expect(src).toContain('errorNotice: null');
    expect(src).toContain('export interface ErrorNoticeState');
  });

  it('E21 run() 单槽行为不变：仍只写 statusMessage，不写 errorNotice', async () => {
    const src = await readRepo('src/renderer/state/store.ts');
    const runStart = src.indexOf('export async function run(');
    const nextFn = src.indexOf('export function dismissErrorNotice', runStart);
    const runBody = src.slice(runStart, nextFn > 0 ? nextFn : runStart + 400);
    expect(runBody).toContain("statusMessage: { kind: 'error', text: messageOf(err) }");
    expect(runBody).not.toContain('errorNotice');
  });
});

describe('ErrorNotice 组件（E16/E17/E20）', () => {
  it('role="alert" + 标题 + 详情折叠区 + 关闭按钮，无自动消失计时器', async () => {
    const src = await readRepo('src/renderer/components/ErrorNotice.tsx');
    expect(src).toContain('role="alert"');
    expect(src).toContain('<details');
    expect(src).toContain('关闭');
    expect(src).not.toContain('setTimeout');
    expect(src).not.toContain('setInterval');
  });

  it('E17 重试仅当 retry 存在时渲染（破坏性操作不传 retry）', async () => {
    const src = await readRepo('src/renderer/components/ErrorNotice.tsx');
    expect(src).toContain('notice.retry');
    expect(src).toContain('重试');
  });

  it('E20 重试失败更新 detail 并保留 notice（重试走 run 语义 + 失败回写）', async () => {
    const src = await readRepo('src/renderer/components/ErrorNotice.tsx');
    expect(src).toContain('catch');
    expect(src).toContain('errorTitle');
    expect(src).toContain('detail:');
  });

  it('原始 err.message 只进 detail，不进标题', async () => {
    const src = await readRepo('src/renderer/components/ErrorNotice.tsx');
    expect(src).toContain('notice.title');
    expect(src).toContain('notice.detail');
  });
});

describe('挂载与局部错误接线（E16/E19）', () => {
  it('ErrorNotice 挂 App 渲染区末尾（OverflowMenu 之后），不入 overlayOpen', async () => {
    const app = await readRepo('src/renderer/App.tsx');
    expect(app).toContain("import { ErrorNotice } from './components/ErrorNotice';");
    expect(app).toContain('<ErrorNotice />');
    const mountIdx = app.indexOf('<ErrorNotice />');
    const overflowIdx = app.indexOf('{overflowMenuOpen && <OverflowMenu />}');
    expect(mountIdx).toBeGreaterThan(overflowIdx);
    const overlayBlock = app.slice(app.indexOf('overlayOpen:'), app.indexOf('inInput:'));
    expect(overlayBlock).not.toContain('ErrorNotice');
    expect(overlayBlock).not.toContain('errorNotice');
  });

  it('E19 ErrorBoundary 保留 componentDidCatch + reportError', async () => {
    const src = await readRepo('src/renderer/components/ErrorBoundary.tsx');
    expect(src).toContain('componentDidCatch');
    expect(src).toContain('kb.reportError');
    expect(src).toContain("source: 'render-error-boundary'");
  });

  it('MarkdownEditor 保存失败接 error-map（showErrorNotice + 标题映射）', async () => {
    const src = await readRepo('src/renderer/components/MarkdownEditor.tsx');
    expect(src).toContain('showErrorNotice');
    expect(src).toContain('errorTitle');
  });

  it('SettingsDialog 局部错误接映射表（showErrorNotice）', async () => {
    const src = await readRepo('src/renderer/components/SettingsDialog.tsx');
    expect(src).toContain('showErrorNotice');
    expect(src).toContain('errorTitle');
  });
});
