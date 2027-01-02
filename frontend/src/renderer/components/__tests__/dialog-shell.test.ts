/**
 * CR-11 DialogShell 源码级守卫（expert-team-28 iter-1 v0.40.0，test-plan E1–E15 源码可断言部分）：
 * 仓库无 jsdom/@testing-library（vitest 纯 node）——焦点运行时行为（T0 记录 / rAF 初始焦点 /
 * Tab 陷阱边界实时重算 / focusin 兜底 / 关闭回焦）留 rig CDP 9225 真实键盘注入验证；
 * 本文件只钉源码结构：壳本体机制锚点 + 22 文件迁移形态 + 豁免面 + 残留清理。
 * 惯例仿 tokens.test.ts / brand-legal-guards.test.ts 的 readFile 源码级断言。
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

/** 22 个 modal-mask 文件（DECISION-LOG Phase 1 壳层口径；ErrorBoundary 豁免另行钉） */
const MIGRATED_FILES = [
  'ConfirmDialog', 'RenameConfirmDialog', 'MergeConfirmDialog', 'AiReplaceConfirmDialog',
  'UnsavedChangesDialog', 'LinkCollector',
  'TemplateDialog', 'SettingsDialog', 'AboutDialog', 'RecallDialog',
  'ShortcutHelpDialog', 'NoteKeyDialog', 'ClipDialog', 'BackupDialog',
  'ImportDialog', 'ExportDialog', 'TagBatchDialog', 'TagManageDialog', 'VideoSaver'
] as const;

/** expert-team-29 iter-1 壳层收敛：CommandPalette / QuickSwitcher 改经 PaletteListBox 共享
 *  列表框接入 DialogShell（不再直接 import）——单列钉死「经共享壳」形态，防收敛回退。 */
const PALETTE_LISTBOX_FILES = ['CommandPalette', 'QuickSwitcher'] as const;

/** 危险确认五件：默认焦点落在取消钮（DialogShell dangerConfirm 分支） */
const DANGER_CONFIRM_FILES = [
  'ConfirmDialog', 'RenameConfirmDialog', 'MergeConfirmDialog', 'AiReplaceConfirmDialog',
  'UnsavedChangesDialog'
] as const;

/** 输入型六件：主输入 data-autofocus */
const INPUT_FILES = [
  'LinkCollector', 'TemplateDialog',
  'NoteKeyDialog', 'ClipDialog'
] as const;

describe('DialogShell 本体（E12/E15 + T0–T3 机制锚点）', () => {
  it('E15 props 不含 open / running（壳只持焦点状态，零业务态）', async () => {
    const src = await readRepo('src/renderer/components/DialogShell.tsx');
    expect(src).toContain('interface DialogShellProps');
    const iface = src.slice(src.indexOf('interface DialogShellProps'), src.indexOf('interface DialogShellProps') + 800);
    expect(iface).not.toMatch(/\bopen\s*\??:/);
    expect(iface).not.toMatch(/\brunning\s*\??:/);
  });

  it('E12 对话框根 tabIndex={-1} + 内部点击 stopPropagation（mask 不误关）', async () => {
    const src = await readRepo('src/renderer/components/DialogShell.tsx');
    expect(src).toContain('tabIndex={-1}');
    expect(src).toContain('e.stopPropagation()');
    expect(src).toContain('role="dialog"');
    expect(src).toContain('aria-modal="true"');
    expect(src).toContain('data-dialog-id');
  });

  it('T0 记录触发元素 + rAF 初始焦点（next-frame）+ 关闭回焦', async () => {
    const src = await readRepo('src/renderer/components/DialogShell.tsx');
    expect(src).toContain('document.activeElement');
    expect(src).toContain('requestAnimationFrame');
    expect(src).toContain('preventScroll: true');
  });

  it('T2 Tab 陷阱：keydown 拦截 + 边界实时重算（tabIndex / disabled / 可见性）', async () => {
    const src = await readRepo('src/renderer/components/DialogShell.tsx');
    expect(src).toContain("e.key === 'Tab'");
    expect(src).toContain('e.preventDefault()');
    expect(src).toContain('tabIndex');
    expect(src).toContain('disabled');
  });

  it('T3 focusin 兜底：焦点逃逸拉回对话框内', async () => {
    const src = await readRepo('src/renderer/components/DialogShell.tsx');
    expect(src).toContain("'focusin'");
    expect(src).toContain('contains');
  });

  it('嵌套栈顶感知：模块级挂载栈 + onFocusIn/onKeyDown 仅栈顶行动 + cleanup 按引用 pop（A6n 修复）', async () => {
    const src = await readRepo('src/renderer/components/DialogShell.tsx');
    // 模块级挂载栈存在（非组件内状态）
    expect(src).toMatch(/const dialogStack:\s*object\[\]\s*=\s*\[\]/);
    // 挂载 push 本实例 token
    expect(src).toContain('dialogStack.push(');
    // 栈顶判定：栈末元素 === 本实例 token
    expect(src).toContain('dialogStack[dialogStack.length - 1] === stackToken');
    // onFocusIn 兜底栈顶守卫：非栈顶直接 return
    const focusIn = src.slice(src.indexOf('const onFocusIn'), src.indexOf('document.addEventListener'));
    expect(focusIn).toContain('if (!isTop()) return;');
    // onKeyDown Tab 陷阱栈顶守卫：非栈顶直接 return
    const keyDownStart = src.indexOf('const onKeyDown');
    const keyDown = src.slice(keyDownStart, src.indexOf('return (\n    <div', keyDownStart));
    expect(keyDown).toContain('dialogStack[dialogStack.length - 1] !== stackTokenRef.current');
    // cleanup 按引用出栈（indexOf + splice，非假设 LIFO 的 pop）
    const cleanup = src.slice(src.indexOf('return () => {'), src.indexOf('// 挂载即接管'));
    expect(cleanup).toContain('dialogStack.indexOf(stackToken)');
    expect(cleanup).toContain('dialogStack.splice(idx, 1)');
    expect(cleanup).not.toContain('dialogStack.pop()');
  });

  it('初始焦点优先级：data-autofocus → dangerConfirm → input → 首个可聚焦 → 根', async () => {
    const src = await readRepo('src/renderer/components/DialogShell.tsx');
    expect(src).toContain('[data-autofocus]');
    expect(src).toContain('dangerConfirm');
    expect(src).toContain("'input, textarea, select'");
  });
});

describe('22 文件迁移形态（E8–E11/E13）', () => {
  it('全部 19 个迁移文件接入 DialogShell（VideoSaver 双遮罩独立成两个）', async () => {
    for (const name of MIGRATED_FILES) {
      const src = await readRepo(`src/renderer/components/${name}.tsx`);
      expect(src, `${name} 应 import DialogShell`).toContain("from './DialogShell'");
      expect(src, `${name} 应使用 <DialogShell`).toContain('<DialogShell');
    }
    const video = await readRepo('src/renderer/components/VideoSaver.tsx');
    expect(video.match(/<DialogShell/g)?.length ?? 0, 'VideoSaver 双遮罩各一 DialogShell').toBe(2);
  });

  it('expert-team-29 壳层收敛：CommandPalette/QuickSwitcher 经 PaletteListBox 接入（零直接 DialogShell import）', async () => {
    for (const name of PALETTE_LISTBOX_FILES) {
      const src = await readRepo(`src/renderer/components/${name}.tsx`);
      expect(src, `${name} 应 import PaletteListBox`).toContain('PaletteListBox');
      expect(src, `${name} 零直接 DialogShell import（收敛回退防线）`).not.toContain("from './DialogShell'");
    }
    const shell = await readRepo('src/renderer/components/PaletteListBox.tsx');
    expect(shell, 'PaletteListBox 是 DialogShell 消费者（共享壳单点）').toContain("from './DialogShell'");
    expect(shell, 'PaletteListBox 承载 data-autofocus（两壳输入焦点单点）').toContain('data-autofocus');
  });

  it('E10/E11 迁移后零自建 modal-mask 开标签（role/aria-modal 由壳统一承载）', async () => {
    for (const name of MIGRATED_FILES) {
      const src = await readRepo(`src/renderer/components/${name}.tsx`);
      expect(src, `${name} 不应残留自建 className="modal-mask"`).not.toContain('className="modal-mask"');
      expect(src, name + ' 不应残留自建模板字面量 modal-mask').not.toContain('className={' + '`' + 'modal-mask');
    }
  });

  it('E8 22 文件零自建 window Esc keydown（Esc 只走 App → closeTopLayer）', async () => {
    for (const name of [...MIGRATED_FILES, 'ErrorBoundary']) {
      const src = await readRepo(`src/renderer/components/${name}.tsx`);
      expect(src, `${name} 不应有 window keydown 监听`).not.toMatch(/addEventListener\(\s*['"]keydown/);
    }
  });

  it('E9 迁移后零 autoFocus 残留 + 零 inputRef.focus() 残留', async () => {
    for (const name of MIGRATED_FILES) {
      const src = await readRepo(`src/renderer/components/${name}.tsx`);
      expect(src, `${name} 不应残留 autoFocus`).not.toContain('autoFocus');
      expect(src, `${name} 不应残留 inputRef.focus()`).not.toContain('inputRef.current?.focus()');
    }
  });

  it('E2 危险确认五件走 dangerConfirm（取消钮默认焦点，确认钮无 autoFocus）', async () => {
    for (const name of DANGER_CONFIRM_FILES) {
      const src = await readRepo(`src/renderer/components/${name}.tsx`);
      expect(src, `${name} 应传 dangerConfirm`).toContain('dangerConfirm');
    }
  });

  it('E3 输入型六件主输入带 data-autofocus', async () => {
    for (const name of INPUT_FILES) {
      const src = await readRepo(`src/renderer/components/${name}.tsx`);
      expect(src, `${name} 主输入应带 data-autofocus`).toContain('data-autofocus');
    }
  });

  it('E14 ErrorBoundary 豁免：保留 role="alert" + 挂载聚焦「重新加载界面」+ 无陷阱', async () => {
    const src = await readRepo('src/renderer/components/ErrorBoundary.tsx');
    expect(src).toContain('role="alert"');
    expect(src).not.toContain('aria-modal');
    expect(src).not.toContain('DialogShell');
    expect(src).toContain('重新加载界面');
    expect(src).toContain('ref=');
    expect(src).toContain('.focus(');
    expect(src).not.toContain("e.key === 'Tab'");
  });

  it('任务锁守卫逐文件保留（running 时遮罩点击 no-op）', async () => {
    const rename = await readRepo('src/renderer/components/RenameConfirmDialog.tsx');
    expect(rename).toContain('if (!running)');
    const backup = await readRepo('src/renderer/components/BackupDialog.tsx');
    expect(backup).toContain('running ? undefined :');
    const tagManage = await readRepo('src/renderer/components/TagManageDialog.tsx');
    expect(tagManage).toContain('running ? undefined :');
    const clip = await readRepo('src/renderer/components/ClipDialog.tsx');
    expect(clip).toContain('if (!clip.busy)');
  });

  it('QuickCaptureOverlay 非模态：保留 inputRef.focus() 初始焦点（不接入 DialogShell）', async () => {
    const src = await readRepo('src/renderer/components/QuickCaptureOverlay.tsx');
    expect(src).not.toContain('DialogShell');
    expect(src).toContain('inputRef.current?.focus()');
  });
});
