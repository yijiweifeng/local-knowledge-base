/**
 * BulkActionBar 渲染三元序结构断言（0.16.0 批次 5 C77/T01，设计 D1③——QA P3-2 遮蔽面钉死）：
 * 渲染序 running → pdfBatchRunning → bulkResult !== null → pdfBatchResult !== null → 按钮组
 * 为 C69 交付形态（0.15.0 批次 4）；C77 终态卡单面纪律以 store 发起点互清实现（旧卡清场后
 * 次序不敏感），本断言钉死「渲染序零变更」承诺——若后续误调序须同步登记设计偏差。
 * 手法：源码级结构断言（tag-manage-dialog.test readFile + 正则先例同款；无 jsdom 基建豁免口径沿历批）。
 */
import { describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const barSrc = await readFile(join(here, '..', 'BulkActionBar.tsx'), 'utf8');

describe('BulkActionBar 渲染三元序（C77 渲染序零变更钉死）', () => {
  it('三元序：running → pdfBatchRunning → bulkResult → pdfBatchResult → 按钮组（C69 交付形态零变更）', () => {
    const iRunning = barSrc.indexOf('{running ? (');
    const iPdfRunning = barSrc.indexOf(') : pdfBatchRunning ? (');
    const iBulkResult = barSrc.indexOf(') : bulkResult !== null ? (');
    const iPdfResult = barSrc.indexOf(') : pdfBatchResult !== null ? (');
    const iFallback = barSrc.indexOf(') : (\n        <div className="bulk-bar-buttons">{buttonGroup}</div>');
    expect(iRunning).toBeGreaterThan(-1);
    expect(iPdfRunning).toBeGreaterThan(iRunning);
    expect(iBulkResult).toBeGreaterThan(iPdfRunning);
    expect(iPdfResult).toBeGreaterThan(iBulkResult);
    expect(iFallback).toBeGreaterThan(iPdfResult);
  });

  it('QA P3-2 遮蔽面在案：bulkResult 分支先于 pdfBatchResult（清场纪律依赖此序语义登记）', () => {
    // 遮蔽面 = 旧 bulkResult 未关闭时 PDF 终态卡不呈现——C77 以发起点清 bulkResult 消解（store 编排单测覆盖）
    expect(barSrc.indexOf('bulkResult !== null')).toBeLessThan(barSrc.indexOf('pdfBatchResult !== null'));
  });

  it('BulkResultSummary 追加行消费面零变更（C67/C68 消费面钉死）', () => {
    expect(barSrc).toContain('<BulkResultSummary result={bulkResult} />');
  });

  it('终态卡关闭按钮面保留（dismissPdfBatchResult/dismissBulkResult 消费零回归）', () => {
    expect(barSrc).toContain('onClick={dismissPdfBatchResult}');
  });
});
describe('BulkActionBar 合并入口（C73——0.16.0 批次 5 T10，设计 D7①）', () => {
  it('「合并」按钮在位：「导出 PDF」后同族追加位 + title 定稿逐字', () => {
    const iPdf = barSrc.indexOf('导出 PDF\n          </button>');
    const iMerge = barSrc.indexOf('合并\n          </button>');
    expect(iPdf).toBeGreaterThan(-1);
    expect(iMerge).toBeGreaterThan(iPdf); // 追加位（导出 PDF 之后）
    expect(barSrc).toContain('title="将所选笔记合并为首选中的笔记，源笔记移入回收站（可还原）"');
  });

  it('disabled 口径逐字：running || pdfBatchRunning || mergeRunning || selectedCount < 2', () => {
    expect(barSrc).toContain('disabled={running || pdfBatchRunning || mergeRunning || selectedCount < 2}');
  });

  it('命令面板零新增动作口径：合并 = BulkActionBar 按钮非命令面板（动作表 34 维持——C69 同款登记）', () => {
    expect(barSrc).toContain('onClick={openMergeConfirm}'); // 入口 = 按钮直连
    expect(barSrc).not.toContain('note.merge'); // 零命令动作 id
  });
});
