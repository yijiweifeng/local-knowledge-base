/**
 * MarkdownEditor onPaste 分支顺序结构断言（0.16.0 批次 5 C78，T03，设计 D3/§1.7）：
 * 媒体分支先行零回归红线——extractMedia 命中即 preventDefault + return（现状语义逐字保留）；
 * 链接分支 = 媒体未命中后追加（buildSelectionLinkPaste 单一来源判定 + rAF 光标落位同族手法）。
 * 手法：源码级结构断言（tag-manage-dialog.test 先例；无 jsdom 基建豁免口径沿历批）。
 * 分支来源口径：干预/零干预以 body 字节级隔离手工断言区分（零新文案 = 无状态栏面特征）。
 */
import { describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const src = await readFile(join(here, '..', 'MarkdownEditor.tsx'), 'utf8');

describe('MarkdownEditor onPaste 分支顺序（C78 结构断言）', () => {
  it('媒体分支先行：extractMedia 命中 preventDefault + handleDroppedMedia 后 return（零回归红线）', () => {
    const iMedia = src.indexOf('const groups = extractMedia(files);');
    const iMediaPd = src.indexOf('void run(async () => { await handleDroppedMedia(files); });');
    expect(iMedia).toBeGreaterThan(-1);
    expect(iMediaPd).toBeGreaterThan(iMedia);
    // 媒体分支内 return（链接分支仅媒体未命中可达）
    const iLink = src.indexOf('buildSelectionLinkPaste(');
    expect(iLink).toBeGreaterThan(iMediaPd);
    const between = src.slice(iMediaPd, iLink);
    expect(between).toContain('return;');
  });

  it('链接分支单一来源：buildSelectionLinkPaste 导入 + 调用（组件内零内联判定逻辑）', () => {
    expect(src).toContain("import { buildSelectionLinkPaste } from '../lib/paste-link';");
    const calls = src.match(/buildSelectionLinkPaste\(/g) ?? [];
    expect(calls).toHaveLength(1); // 调用恰一次（import 行无调用括号形态）
  });

  it('光标落位同族手法：rAF 焦点归还 + setSelectionRange（insertAtCursor 手法同款）', () => {
    const iLink = src.indexOf('buildSelectionLinkPaste(');
    const after = src.slice(iLink, iLink + 800);
    expect(after).toContain('requestAnimationFrame');
    expect(after).toContain('setSelectionRange(pos, pos)');
    expect(after).toContain('el.focus()');
  });

  it('零干预恒等：null → return（默认粘贴行为现状——不 preventDefault）', () => {
    const iLink = src.indexOf('buildSelectionLinkPaste(');
    const after = src.slice(iLink, iLink + 800);
    expect(after).toContain('if (link === null) return;');
  });
});