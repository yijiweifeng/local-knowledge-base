/**
 * CR-07/08/09 源码级结构守护（expert-team-27 it1 v0.37.0——无 jsdom 基建豁免口径沿
 * bulk-action-bar.test/tag-manage-dialog.test readFile 先例）：
 * ① CR-07 main.tsx ErrorBoundary 包裹钉死（渲染兜底入口零回归）；
 * ② CR-08 生产面 window.confirm 调用零命中（7 文件调用语法钉——confirm-dialog.ts
 *    回退路径豁免：无 UI 环境契约承载件；注释提及非调用语法不在钉面）；
 * ③ CR-09 ItemList listbox/键盘锚点钉死（role/aria/行标/键盘 handler 四锚）。
 */
import { describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const rendererRoot = join(here, '..', '..');

async function readSrc(relativePath: string): Promise<string> {
  return readFile(join(rendererRoot, relativePath), 'utf8');
}

describe('CR-07 ErrorBoundary 渲染兜底（main.tsx 包裹钉死）', () => {
  it('main.tsx：ErrorBoundary import + <ErrorBoundary> 包裹 <App />', async () => {
    const src = await readSrc('main.tsx');
    expect(src).toContain("import { ErrorBoundary } from './components/ErrorBoundary';");
    expect(src).toContain('<ErrorBoundary>');
    expect(src.indexOf('<ErrorBoundary>')).toBeLessThan(src.indexOf('<App />'));
    expect(src).toContain('</ErrorBoundary>');
  });
});

describe('CR-08 window.confirm 生产面零调用（调用语法钉）', () => {
  const guardedFiles = [
    'state/store.ts',
    'components/BackupDialog.tsx',
    'components/BulkActionBar.tsx',
    'components/SettingsDialog.tsx',
    'components/HistoryPanel.tsx',
    'lib/commands.ts'
  ];

  it.each(guardedFiles)('%s 无 window.confirm( 调用语法', async (relativePath) => {
    const src = await readSrc(relativePath);
    expect(src).not.toContain('window.confirm(');
  });

  it('confirm-dialog.ts 回退路径承载件在场（唯一 window.confirm( 消费面——契约注释自证）', async () => {
    const src = await readSrc('lib/confirm-dialog.ts');
    expect(src).toContain('window.confirm(options.message)');
    expect(src).toContain("typeof document === 'undefined'");
  });

  it('ConfirmDialog 组件结清面钉死（resolveConfirm 双钮 + 遮罩取消——expert-team-28 iter-1 CR-11 DialogShell 迁移：遮罩取消经 onMaskClick，role/aria-modal 归 DialogShell）', async () => {
    const src = await readSrc('components/ConfirmDialog.tsx');
    expect(src).toContain('resolveConfirm(false)');
    expect(src).toContain('resolveConfirm(true)');
    expect(src).toContain("from './DialogShell'");
    expect(src).toContain('onMaskClick={() => resolveConfirm(false)}');
    const shell = await readSrc('components/DialogShell.tsx');
    expect(shell).toContain('role="dialog"');
    expect(shell).toContain('aria-modal="true"');
  });
});

describe('CR-09 列表键盘可达锚点（ItemList listbox 语义钉死）', () => {
  it('四分支 section 挂 listbox 语义 + onKeyDown', async () => {
    const src = await readSrc('components/ItemList.tsx');
    expect(src).toContain('role="listbox" aria-label="笔记列表"');
    expect(src).toContain('role="listbox" aria-label="回收站列表"');
    expect(src).toContain('role="listbox" aria-label="待办列表"');
    expect(src).toContain('role="listbox" aria-label={`搜索结果');
    const keydownCount = (src.match(/onKeyDown=\{listKeyDown\}/g) ?? []).length;
    expect(keydownCount).toBe(4); // 回收站/待办/搜索/普通四分支
  });

  it('行语义 + 键盘行标 + 导航 handler 在场', async () => {
    const src = await readSrc('components/ItemList.tsx');
    expect(src).toContain('const listKeyDown = (e: KeyboardEvent<HTMLElement>)');
    expect(src).toContain('keyboardNavRef');
    expect(src).toContain('data-kb-row');
    const optionCount = (src.match(/role="option"/g) ?? []).length;
    expect(optionCount).toBe(4); // 普通/回收站/待办/搜索四行族
  });
});