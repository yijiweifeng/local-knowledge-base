/**
 * pdf-export 编排单测（0.14.0 批次 3 C60，设计 1.12/D5——mock deps 钉死编排）：
 * 成功路径（临时文件写入/隐藏窗口加载/printToPDF 参数口径定稿/产物落盘/返回 { fileName}）/
 * 取消（showSaveDialog canceled）静默 null/失败中文（printToPDF 异常 CoreError「PDF 导出失败：…」）/
 * busy 互斥（导出中再进入拒绝「已有 PDF 导出任务进行中」+ 终态释放可再发起）/
 * finally 清理必达三路径（窗口 destroy + 临时文件 rm 调用断言——成功/失败/取消）/
 * 命名（sanitizeFileStem + lastDir 同名集合大小写不敏感扫描 + .pdf 同名序号 + defaultPath 组合
 * ——ExportNaming 既有单测联动）/ homeDir 回退 / title 空回退 noteId。
 * Electron 模块以 vi.mock 工厂注入（node 环境无 Electron 运行时——本测试面全 mock deps，
 * 缺省真实实现不消费；实机窗口与打印管线为隔离手工验证项，PRD 口径）。
 */
import { describe, it, expect, vi } from 'vitest';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

vi.mock('electron', () => ({
  app: { getPath: (_key: string): string => '/mock-home' },
  BrowserWindow: class {
    // 测试面全量注入 mock deps——缺省窗口构造不消费（类体占位满足模块 import）
  },
  dialog: {
    showSaveDialog: async (): Promise<{ canceled: boolean }> => ({ canceled: true })
  }
}));

import { exportPdfFromHtml, type PdfExportDeps, type PdfWindowHandle } from '../pdf-export';
import { CoreError } from '../../core/safe-fs';

/** 编排调用记录面（mock deps 消费轨迹——清理必达/参数口径断言基础） */
interface Recorded {
  tmpWritten: Array<{ path: string; data: unknown }>;
  loaded: string[];
  printed: object[];
  dialogOptions: Array<{ defaultPath: string; filters: Array<{ name: string; extensions: string[] }> }>;
  removed: string[];
  destroyed: number;
  scanned: string[];
}

interface DepsOptions {
  /** 保存对话框结果（缺省取消） */
  saved?: { canceled: boolean; filePath?: string };
  /** printToPDF 注入异常（失败中文路径用） */
  printError?: Error;
  /** lastDir 扫描既有名（同名序号用例） */
  existing?: string[];
  /** showSaveDialog 挂起闸门（busy 互斥用例） */
  dialogGate?: Promise<{ canceled: boolean }>;
}

/** 构造全 mock deps + 记录面 */
function makeDeps(opts: DepsOptions = {}): { deps: PdfExportDeps; rec: Recorded } {
  const rec: Recorded = { tmpWritten: [], loaded: [], printed: [], dialogOptions: [], removed: [], destroyed: 0, scanned: [] };
  const win: PdfWindowHandle = {
    loadFile: async (path: string): Promise<void> => {
      rec.loaded.push(path);
    },
    printToPDF: async (options: object): Promise<Buffer> => {
      rec.printed.push(options);
      if (opts.printError !== undefined) throw opts.printError;
      return Buffer.from('%PDF-1.4 fake payload');
    },
    destroy: (): void => {
      rec.destroyed += 1;
    }
  };
  const deps: PdfExportDeps = {
    createWindow: (): PdfWindowHandle => win,
    showSaveDialog: async (options): Promise<{ canceled: boolean; filePath?: string }> => {
      rec.dialogOptions.push(options);
      if (opts.dialogGate !== undefined) return opts.dialogGate;
      return opts.saved ?? { canceled: true };
    },
    writeFile: async (path: string, data: string | Buffer): Promise<void> => {
      rec.tmpWritten.push({ path, data });
    },
    rmTmp: async (path: string): Promise<void> => {
      rec.removed.push(path);
    },
    scanDir: async (dir: string): Promise<string[]> => {
      rec.scanned.push(dir);
      return opts.existing ?? [];
    },
    homeDir: (): string => '/mock-home'
  };
  return { deps, rec };
}

const OPTS = { title: '笔记标题', noteId: 'id-x', html: '<html><body>正文</body></html>' };

describe('exportPdfFromHtml 编排（0.14.0 批次 3 C60，mock deps 钉死）', () => {
  it('成功路径：临时文件写入 + loadFile 同路径 + printToPDF 参数口径定稿 + 产物落盘 + 返回 { fileName } + 清理必达', async () => {
    const { deps, rec } = makeDeps({ saved: { canceled: false, filePath: join('/out', '笔记标题.pdf') } });
    const result = await exportPdfFromHtml(OPTS, deps);
    expect(result).toEqual({ fileName: '笔记标题.pdf' });
    // ① 临时文件：html 写入 kb-export-<pid>-<ts>.html（tmpdir）
    expect(rec.tmpWritten).toHaveLength(2); // 临时 HTML + 产物 PDF 两消费面
    const tmp = rec.tmpWritten[0];
    expect(String(tmp.path).startsWith(join(tmpdir(), 'kb-export-'))).toBe(true);
    expect(String(tmp.path).endsWith('.html')).toBe(true);
    expect(tmp.data).toBe(OPTS.html);
    // ② 隐藏窗口加载临时文件（loadFile Promise ≡ did-finish-load）
    expect(rec.loaded).toEqual([tmp.path]);
    // ③ printToPDF 参数口径定稿（OQ8②：背景保留/A4/页眉页脚关闭）
    expect(rec.printed).toEqual([{ printBackground: true, pageSize: 'A4', displayHeaderFooter: false }]);
    // ⑥ 产物落盘（Buffer）
    const out = rec.tmpWritten[1];
    expect(out.path).toBe(join('/out', '笔记标题.pdf'));
    expect(Buffer.isBuffer(out.data)).toBe(true);
    // 清理必达（成功路径）：窗口 destroy + 临时文件 rm
    expect(rec.destroyed).toBe(1);
    expect(rec.removed).toEqual([tmp.path]);
  });

  it('取消静默：showSaveDialog canceled → null（不落错误）+ 产物零写入 + 清理必达', async () => {
    const { deps, rec } = makeDeps({ saved: { canceled: true } });
    const result = await exportPdfFromHtml(OPTS, deps);
    expect(result).toBeNull();
    expect(rec.dialogOptions).toHaveLength(1); // 对话框已弹（打印先行口径——OQ8 编排链）
    // 产物零写入：仅临时 HTML 一次 writeFile（取消不落盘）
    expect(rec.tmpWritten).toHaveLength(1);
    // 清理必达（取消路径）
    expect(rec.destroyed).toBe(1);
    expect(rec.removed).toHaveLength(1);
  });

  it('失败中文：printToPDF 异常 → CoreError「PDF 导出失败：原因」+ 清理必达 + 对话框不触达', async () => {
    const { deps, rec } = makeDeps({ printError: new Error('boom') });
    await expect(exportPdfFromHtml(OPTS, deps)).rejects.toThrow(CoreError);
    await expect(exportPdfFromHtml(OPTS, deps)).rejects.toThrow(/PDF 导出失败：boom/);
    // 失败路径未达保存对话框（打印先行——异常在③）
    expect(rec.dialogOptions).toHaveLength(0);
    // 清理必达（失败路径）
    expect(rec.destroyed).toBeGreaterThanOrEqual(2); // 两次调用各清理一次
    expect(rec.removed).toHaveLength(2);
  });

  it('busy 互斥：导出中再进入拒绝「已有 PDF 导出任务进行中」；终态释放后可再发起', async () => {
    let release: ((value: { canceled: boolean }) => void) | null = null;
    const gate = new Promise<{ canceled: boolean }>((resolve) => {
      release = resolve;
    });
    const { deps } = makeDeps({ dialogGate: gate });
    const first = exportPdfFromHtml(OPTS, deps); // 挂起于保存对话框（busy 持锁）
    // 占用中二次进入：拒绝（中文单任务锁——备份/还原任务锁同款语义）
    await expect(exportPdfFromHtml(OPTS, deps)).rejects.toThrow('已有 PDF 导出任务进行中');
    // 首次调用取消终态 → 锁释放
    release!({ canceled: true });
    await expect(first).resolves.toBeNull();
    // 释放后可再发起（快速取消即终态）
    const { deps: deps2 } = makeDeps();
    await expect(exportPdfFromHtml(OPTS, deps2)).resolves.toBeNull();
  });

  it('命名：lastDir 同名集合大小写不敏感扫描 + .pdf 同名序号 + defaultPath/filters 组合', async () => {
    const { deps, rec } = makeDeps({
      saved: { canceled: false, filePath: join('/out', 'note (3).pdf') },
      existing: ['note.pdf', 'NOTE (2).PDF'] // 大小写混合既有名——小写不敏感集合
    });
    const result = await exportPdfFromHtml({ ...OPTS, title: 'note', lastDir: '/out' }, deps);
    expect(result).toEqual({ fileName: 'note (3).pdf' }); // note.pdf/note (2).pdf 占用 → 序号 3
    expect(rec.scanned).toEqual(['/out']); // lastDir 扫描（命名职责留主进程）
    expect(rec.dialogOptions[0]).toEqual({
      defaultPath: join('/out', 'note (3).pdf'),
      filters: [{ name: 'PDF', extensions: ['pdf'] }]
    });
  });

  it('lastDir 缺省 → homeDir 回退（app.getPath home 注入面）defaultPath 组合', async () => {
    const { deps, rec } = makeDeps({ saved: { canceled: false, filePath: join('/mock-home', '笔记标题.pdf') } });
    await exportPdfFromHtml(OPTS, deps); // 无 lastDir
    expect(rec.scanned).toEqual(['/mock-home']);
    expect(rec.dialogOptions[0].defaultPath).toBe(join('/mock-home', '笔记标题.pdf'));
  });

  it('title 空 → sanitizeFileStem 回退 noteId 主干（ExportNaming 同源口径）', async () => {
    const { deps, rec } = makeDeps({ saved: { canceled: false, filePath: '/out/id-x.pdf' } });
    const result = await exportPdfFromHtml({ ...OPTS, title: '   ', lastDir: '/out' }, deps);
    expect(result).toEqual({ fileName: 'id-x.pdf' }); // 标题清洗为空 → 回退笔记 id
    expect(rec.dialogOptions[0].defaultPath).toBe(join('/out', 'id-x.pdf'));
  });
});