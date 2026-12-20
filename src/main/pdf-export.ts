/**
 * PDF 导出编排（0.14.0 批次 3 C60，设计 1.12/D5 定夺）：主进程功能模块——「Electron 能力留在
 * 主进程」纪律强化（ipc-handlers 已 900+ 行薄桥保持精简；本模块为独立主进程功能模块先例）。
 * 依赖注入缝（deps 可选 Partial）为可测性而设：单测以 mock deps 钉死编排（取消静默/失败中文/
 * busy 互斥/清理必达三路径/命名/printToPDF 参数口径）；实机为隔离手工验证项（PRD 口径）。
 *
 * 编排链（OQ8 批准主案）：
 * 模块级 busy 布尔（单任务锁——占用中抛 ValidationError 中文「已有 PDF 导出任务进行中」，
 * 备份/还原任务锁同款语义；渲染层 exportPdfRunning 锁双保险）→ 渲染层已生成自包含 HTML
 * （assembleExportHtml 抽取共享——buildExportHtml 0.11.0 资产/图片 data URI 内嵌/8MB 护栏）→
 * 临时文件 join(tmpdir(), 'kb-export-<pid>-<ts>.html') 写入 → new BrowserWindow({ show: false,
 * webPreferences: {} })（loadFile 本地文件、无 preload/无 node 集成——打印源为自包含静态 HTML，
 * 最小面 UNCLEAR-11 S4 安全走查项）→ await win.loadFile(tmp)（loadFile Promise 语义 ≡
 * did-finish-load——Electron 33 官方口径，UNCLEAR-10 等价达成登记）→
 * webContents.printToPDF({ printBackground: true, pageSize: 'A4', displayHeaderFooter: false })
 * （背景保留 = 「接近阅读区」口径；纸张/边距预设 P1 观察）→ 命名职责留主进程（ExportNaming.
 * sanitizeFileStem + lastDir 目录扫描 .pdf 同名集合小写不敏感 + uniqueFileName——export:html
 * 先例同源；渲染层无目录扫描能力）→ dialog.showSaveDialog({ defaultPath: join(lastDir ?? home,
 * fileName), filters: [{ name: 'PDF', extensions: ['pdf'] }] }) → 取消 → return null（静默——
 * dialog cancel 语义不落错误）；确认 → writeFile Buffer 落盘 → 返回 { fileName } →
 * finally：隐藏窗口 destroy + 临时文件 rm（成功/失败/取消三路径清理必达红线——防窗口泄漏，
 * PRD P0 验收项；实机任务管理器/临时目录核验为隔离手工验证项）。
 *
 * 失败口径：printToPDF/loadFile/落盘异常 → CoreError 中文「PDF 导出失败：{原因}」（INTERNAL——
 * BulkReveal/C52 错误口径先例）经 ipc-handlers handle 信封透传渲染层 run 落状态栏；busy 占用
 * ValidationError 中文直抛；取消不走错误信封（null 静默）。
 */
import { app, BrowserWindow, dialog } from 'electron';
import { promises as fsp } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ExportNaming } from '../core/bulk/export-naming';
import { CoreError, ValidationError } from '../core/safe-fs';

/** printToPDF 参数定稿（OQ8②：背景保留 =「接近阅读区」口径；displayHeaderFooter 关闭先行） */
export interface PdfPrintOptions {
  printBackground: boolean;
  pageSize: 'A4';
  displayHeaderFooter: boolean;
}

/** 隐藏窗口注入缝（createWindow 默认实现返回：加载/打印/销毁三面） */
export interface PdfWindowHandle {
  loadFile(path: string): Promise<void>;
  printToPDF(options: PdfPrintOptions): Promise<Buffer>;
  destroy(): void;
}

/** 依赖注入缝（缺省真实实现；单测 mock 钉死编排——窗口创建/加载/打印/保存框/目录扫描/落盘/清理六面） */
export interface PdfExportDeps {
  /** 隐藏窗口创建（缺省：new BrowserWindow({ show: false, webPreferences: {} })） */
  createWindow(): PdfWindowHandle;
  /** 保存对话框（缺省：dialog.showSaveDialog——取消 → { canceled: true }） */
  showSaveDialog(options: {
    defaultPath: string;
    filters: Array<{ name: string; extensions: string[] }>;
  }): Promise<{ canceled: boolean; filePath?: string }>;
  /** 文件写入（缺省：fsp.writeFile——临时 HTML 与 PDF 产物两消费面） */
  writeFile(path: string, data: string | Buffer): Promise<void>;
  /** 临时文件清理（缺省：fsp.rm force——finally 必达红线） */
  rmTmp(path: string): Promise<void>;
  /** 目录枚举（缺省：fsp.readdir——同名集合扫描；失败按空集容错 export:html 同款） */
  scanDir(dir: string): Promise<string[]>;
  /** 用户主目录（缺省：app.getPath('home')——lastDir 缺省回退） */
  homeDir(): string;
}

/** 模块级单任务锁（备份/还原任务锁同款语义；占用中拒绝——finally 必释放） */
let busy = false;

/** 缺省隐藏窗口（最小面：show false + 空 webPreferences——无 preload/无 node 集成 UNCLEAR-11） */
function createRealWindow(): PdfWindowHandle {
  const win = new BrowserWindow({ show: false, webPreferences: {} });
  return {
    loadFile: (path: string): Promise<void> => win.loadFile(path),
    printToPDF: (options: PdfPrintOptions): Promise<Buffer> =>
      win.webContents.printToPDF(options),
    destroy: (): void => {
      if (!win.isDestroyed()) win.destroy();
    }
  };
}

/** 错误 → 中文原因（BulkReveal/C52 错误口径：CoreError 中文透传，其余包中文外壳） */
function pdfFailureMessage(err: unknown): string {
  const detail = err instanceof Error ? err.message : String(err);
  return detail.length > 0 ? `PDF 导出失败：${detail}` : 'PDF 导出失败';
}

/**
 * PDF 导出编排入口（ipc-handlers note:exportPdf 薄委托）。
 * @param opts 渲染层装配产物（title 命名基准 / noteId 回退基准 / html 自包含文档 / lastDir 会话记忆）
 * @param deps 依赖注入缝（缺省真实实现；单测 mock 面）
 * @returns { fileName } 成功落盘；null = 用户取消保存对话框（静默）
 */
export async function exportPdfFromHtml(
  opts: { title: string; noteId: string; html: string; lastDir?: string },
  deps?: Partial<PdfExportDeps>
): Promise<{ fileName: string } | null> {
  if (busy) {
    throw new ValidationError('已有 PDF 导出任务进行中'); // 单任务锁（占用中文拒绝）
  }
  busy = true;
  const d: PdfExportDeps = {
    createWindow: createRealWindow,
    showSaveDialog: async (options) => {
      const result = await dialog.showSaveDialog(options);
      return { canceled: result.canceled, ...(result.filePath !== undefined ? { filePath: result.filePath } : {}) };
    },
    writeFile: (path: string, data: string | Buffer): Promise<void> => fsp.writeFile(path, data),
    rmTmp: (path: string): Promise<void> => fsp.rm(path, { force: true }),
    scanDir: async (dir: string): Promise<string[]> => fsp.readdir(dir).catch(() => [] as string[]),
    homeDir: (): string => app.getPath('home'),
    ...deps
  };
  const tmpPath = join(tmpdir(), `kb-export-${process.pid}-${Date.now()}.html`);
  let win: PdfWindowHandle | null = null;
  try {
    // ① 临时文件写入（渲染层已生成自包含 HTML——装配段共享 assembleExportHtml）
    await d.writeFile(tmpPath, opts.html);
    // ② 隐藏窗口加载（loadFile Promise ≡ did-finish-load——UNCLEAR-10）
    win = d.createWindow();
    await win.loadFile(tmpPath);
    // ③ printToPDF（A4 + 背景保留 + 页眉页脚关闭——参数口径单测钉死）
    const pdf = await win.printToPDF({ printBackground: true, pageSize: 'A4', displayHeaderFooter: false });
    // ④ 命名职责留主进程（export:html 同源口径：标题清洗 + 同名集合小写不敏感 + 序号）
    const stem = ExportNaming.sanitizeFileStem(opts.title, opts.noteId);
    const lastDir = typeof opts.lastDir === 'string' ? opts.lastDir.trim() : '';
    const dir = lastDir.length > 0 ? lastDir : d.homeDir();
    const existing = await d.scanDir(dir);
    const taken = new Set(
      existing.filter((name) => name.toLowerCase().endsWith('.pdf')).map((name) => name.toLowerCase())
    );
    const fileName = ExportNaming.uniqueFileName(stem, taken, '.pdf');
    // ⑤ 保存对话框（defaultPath = lastDir ?? home + 规划文件名；PDF 过滤器）
    const saved = await d.showSaveDialog({
      defaultPath: join(dir, fileName),
      filters: [{ name: 'PDF', extensions: ['pdf'] }]
    });
    if (saved.canceled) return null; // 用户取消 → 静默（dialog cancel 语义——不落错误）
    // ⑥ Buffer 落盘（filePath 缺省回退规划路径——防御式）
    await d.writeFile(saved.filePath ?? join(dir, fileName), pdf);
    return { fileName };
  } catch (err) {
    if (err instanceof CoreError) throw err; // 中文信封透传（busy 在锁前已抛，不达此处）
    throw new CoreError(pdfFailureMessage(err), 'INTERNAL'); // 打印/加载/写入异常 → 状态栏中文
  } finally {
    // 清理必达红线：隐藏窗口 destroy + 临时文件 rm（成功/失败/取消三路径——防窗口泄漏）
    if (win !== null) {
      try {
        win.destroy();
      } catch {
        // 静默：清理失败不改变终态（窗口 destroy 防御式）
      }
    }
    await d.rmTmp(tmpPath).catch(() => undefined);
    busy = false; // 单任务锁必释放
  }
}