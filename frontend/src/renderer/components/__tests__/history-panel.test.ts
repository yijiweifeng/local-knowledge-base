/**
 * HistoryPanel 差异对照结构断言（0.16.0 批次 5 C74，T09，设计 §1.4/§1.7——源码级手法，
 * tag-manage-dialog.test 先例；无 jsdom 基建豁免口径沿历批）：
 * ① 「与当前对比」/「收起对比」文案切换按钮在位（「还原到此版本」相邻同族）；
 * ② diff-add/diff-del 类名 + 前缀 +/− 双特征（分支归属机器可区分——batch2 P3-2 纪律）；
 * ③ 计数行/图例行经 text-diff 单一来源（零内联文案）；
 * ④ 还原 confirm 流零变化（互不干扰）；⑤ 当前 body = store.notes 订阅（实时性）；
 * ⑥ CSS 着色全 token（--ok/--ok-ring/--danger/--danger-soft——零新增 token）。
 */
import { describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const src = await readFile(join(here, '..', 'HistoryPanel.tsx'), 'utf8');
const cssSrc = await readFile(join(here, '..', '..', 'styles', 'global.css'), 'utf8');

describe('HistoryPanel 差异对照（C74 结构断言）', () => {
  it('切换按钮在位：文案切换定稿「与当前对比」/「收起对比」（还原按钮相邻同族 .btn）', () => {
    const iRestore = src.indexOf('还原到此版本');
    const iToggle = src.indexOf("{diffMode ? '收起对比' : '与当前对比'}");
    expect(iRestore).toBeGreaterThan(-1);
    expect(iToggle).toBeGreaterThan(iRestore); // 相邻（同 preview-head 容器）
    expect(src).toContain("className=\"btn btn-sm\"");
  });

  it('diff 行渲染：diff-add（+ 前缀）/diff-del（− 前缀）/同文原样——类名+前缀双特征', () => {
    expect(src).toContain('className="diff-row diff-add">+ {row.text}</div>');
    expect(src).toContain('className="diff-row diff-del">− {row.text}</div>');
    expect(src).toContain('className="diff-row">{row.text}</div>');
  });

  it('计数行/图例行经 text-diff 单一来源（buildDiffSummaryLine/DIFF_LEGEND_LINE——零内联文案）', () => {
    expect(src).toContain('import { buildDiffSummaryLine, DIFF_LEGEND_LINE, lineDiff }');
    expect(src).toContain('{buildDiffSummaryLine(diff.added, diff.removed)}');
    expect(src).toContain('{DIFF_LEGEND_LINE}');
  });

  it('还原 confirm 流零变化（window.confirm 文案原样——与差异功能互不干扰）', () => {
    expect(src).toContain('还原到 ${formatTs(entry.ts)} 版本？当前内容将被覆盖；还原前会自动保存当前版本为安全快照。');
    expect(src).toContain('await restoreFromHistory(noteId, entry.file);'); // 还原链原样
  });

  it('当前 body = store.notes 订阅（watcher 实时——零新 IPC）', () => {
    expect(src).toContain("s.notes.find((n) => n.meta.id === noteId)?.body ?? ''");
  });

  it('条目切换与面板重开复位差异视图（基线重算语义）', () => {
    const resets = src.match(/setDiffMode\(false\)/g) ?? [];
    expect(resets.length).toBeGreaterThanOrEqual(2); // reload effect + selectEntry 双复位点
  });

  it('CSS 着色全 token：diff-add --ok/--ok-ring、diff-del --danger/--danger-soft（零新增 token）', () => {
    const addRule = /\.diff-add\s*\{([^}]*)\}/.exec(cssSrc);
    const delRule = /\.diff-del\s*\{([^}]*)\}/.exec(cssSrc);
    expect(addRule?.[1]).toContain('var(--ok)');
    expect(addRule?.[1]).toContain('var(--ok-ring)');
    expect(delRule?.[1]).toContain('var(--danger)');
    expect(delRule?.[1]).toContain('var(--danger-soft)');
  });
});