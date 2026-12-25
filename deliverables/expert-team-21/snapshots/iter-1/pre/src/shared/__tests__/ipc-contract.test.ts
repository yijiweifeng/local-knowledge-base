/**
 * IPC 契约静态一致性检查（main ↔ preload ↔ shared）：
 * 1. shared/ipc.ts 定义的每个频道，preload 与 main/ipc-handlers 都必须出现（无遗漏/无孤儿频道）
 * 2. 错误码集合与 core 层 CoreErrorCode 对齐（CONFLICT / INVALID_PATH / NOT_FOUND / VALIDATION / INTERNAL）
 * 3. preload 不泄漏 Node/Electron 原生对象（仅 contextBridge + ipcRenderer.invoke）
 * 说明：main/preload 依赖 Electron 无法直接 import，故做源码级静态断言。
 */
import { describe, it, expect } from 'vitest';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { IPC } from '../ipc';

const here = dirname(fileURLToPath(import.meta.url));
const srcRoot = join(here, '..', '..');

async function readSrc(rel: string): Promise<string> {
  return readFile(join(srcRoot, rel), 'utf8');
}

/** main → renderer 推送频道（无 ipcMain.handle，由主进程 webContents.send 发送） */
// C75 受控登记（T08）：WindowCloseRequest 为推送频道（webContents.send——无 handle 注册）
const PUSH_CHANNELS = new Set(['KbChanged', 'WindowCloseRequest']);
/** main/index.ts 本地注册频道（窗口生命周期域握手——不进 ipc-handlers.ts，D5④ 单文件单点约定；
 *  0.16.0 批次 5 T08 C75 受控登记：频道对 window:closeRequest/window:closeResponse 之二） */
const MAIN_LOCAL_CHANNELS = new Set(['WindowCloseResponse']);

describe('IPC 频道契约（shared/ipc.ts ↔ preload ↔ main）', () => {
  const preloadSrc = readSrc('preload/index.ts');
  const handlersSrc = readSrc('main/ipc-handlers.ts');
  const mainSrc = readSrc('main/index.ts');

  it('preload 覆盖全部 IPC 频道', async () => {
    const preload = await preloadSrc;
    for (const [key, channel] of Object.entries(IPC)) {
      expect(preload, `preload 缺少频道引用: ${key}=${channel}`).toContain(`IPC.${key}`);
      expect(channel).toMatch(/^[a-z]+:[a-zA-Z]+$/);
    }
  });

  it('main/ipc-handlers 注册全部请求频道，推送频道由主进程发送', async () => {
    const [handlers, main] = await Promise.all([handlersSrc, mainSrc]);
    for (const [key, channel] of Object.entries(IPC)) {
      if (PUSH_CHANNELS.has(key)) {
        expect(main, `主进程缺少推送频道发送: ${key}=${channel}`).toContain(`IPC.${key}`);
      } else if (MAIN_LOCAL_CHANNELS.has(key)) {
        // C75 受控：握手应答 ipcMain.handle 注册于 main/index.ts（窗口生命周期域单点——D5④）
        expect(main, `主进程缺少本地频道注册: ${key}=${channel}`).toContain(`IPC.${key}`);
      } else {
        expect(handlers, `ipc-handlers 缺少频道注册: ${key}=${channel}`).toContain(`IPC.${key}`);
      }
    }
  });

  it('C75 退出握手频道对受控登记（0.16.0 批次 5 T08——本批唯一新增 IPC 面：推送 + 应答白名单双覆盖）', async () => {
    const [preload, main] = await Promise.all([preloadSrc, mainSrc]);
    // 频道值定稿（命名冲突防线——正则断言天然覆盖）
    expect(IPC.WindowCloseRequest).toBe('window:closeRequest');
    expect(IPC.WindowCloseResponse).toBe('window:closeResponse');
    // main：推送发送 + 应答 handle 注册
    expect(main).toContain('IPC.WindowCloseRequest'); // webContents.send 推送
    expect(main).toContain('ipcMain.handle(IPC.WindowCloseResponse'); // 应答注册
    // preload：订阅白名单 + invoke 应答（双通道）
    expect(preload).toContain('ipcRenderer.on(IPC.WindowCloseRequest');
    expect(preload).toContain('invoke(IPC.WindowCloseResponse');
  });

  it('频道值全局唯一（无重复注册冲突）', () => {
    const values = Object.values(IPC);
    expect(new Set(values).size).toBe(values.length);
  });

  it('preload 仅暴露白名单：不导入 Node/Electron 原生模块之外内容', async () => {
    const preload = await preloadSrc;
    // 只允许 import electron 与 shared/ipc
    const imports = [...preload.matchAll(/from\s+'([^']+)'/g)].map((m) => m[1]);
    for (const imp of imports) {
      expect(['electron', '../shared/ipc']).toContain(imp);
    }
    // 不得直接暴露 require/process/fs
    expect(preload).not.toMatch(/\brequire\s*\(/);
    expect(preload).not.toMatch(/\bprocess\./);
  });
});

describe('错误码契约', () => {
  it('IPC 错误码文档约定齐全（CONFLICT/INVALID_PATH/NOT_FOUND）', async () => {
    const ipcSrc = await readSrc('shared/ipc.ts');
    for (const code of ['CONFLICT', 'INVALID_PATH', 'NOT_FOUND', 'VALIDATION', 'INTERNAL']) {
      expect(ipcSrc).toContain(code);
    }
  });

  it('core 层错误码与 IPC 错误码字符串集合一致', async () => {
    // core/safe-fs.ts 的 CoreErrorCode 联合类型应包含全部 IPC 码
    const coreSrc = await readSrc('core/safe-fs.ts');
    const match = coreSrc.match(/export type CoreErrorCode = ([^;]+);/);
    expect(match).not.toBeNull();
    const coreCodes = match![1]
      .split('|')
      .map((s) => s.trim().replace(/'/g, ''))
      .sort();
    expect(coreCodes).toEqual(['CONFLICT', 'INTERNAL', 'INVALID_PATH', 'NOT_FOUND', 'VALIDATION']);
  });
});

describe('批量操作频道显式断言（0.7.0；上方循环已自动覆盖，此处防回归钉死契约）', () => {
  it('5 个频道线名固定（bulk:start / bulk:cancel / bulk:trashCounts / bulk:reveal / bulk:progress）', () => {
    expect(IPC.BulkStart).toBe('bulk:start');
    expect(IPC.BulkCancel).toBe('bulk:cancel');
    expect(IPC.BulkTrashCounts).toBe('bulk:trashCounts');
    expect(IPC.BulkReveal).toBe('bulk:reveal');
    expect(IPC.BulkProgress).toBe('bulk:progress');
  });

  it('bulk:progress 为推送频道：经 handlers 内 broadcastBulkProgress 发送，不注册 ipcMain.handle', async () => {
    const handlers = await readSrc('main/ipc-handlers.ts');
    expect(handlers).toContain('export function broadcastBulkProgress');
    expect(handlers).toContain('win.webContents.send(IPC.BulkProgress, progress)');
    expect(handlers).not.toMatch(/ipcMain\.handle\(\s*IPC\.BulkProgress/);
  });

  it('4 个批量请求频道在 handlers 注册并委托 BulkManager / shell', async () => {
    const handlers = await readSrc('main/ipc-handlers.ts');
    for (const key of ['BulkStart', 'BulkCancel', 'BulkTrashCounts', 'BulkReveal'] as const) {
      expect(handlers).toContain(`IPC.${key}`);
    }
    expect(handlers).toContain('ctx.bulk.start(payload)');
    expect(handlers).toContain('ctx.bulk.cancel(payload.runId)');
    expect(handlers).toContain('ctx.bulk.trashCounts()');
    // shell.openPath 属 Electron 能力，只出现在 ipc-handlers（不进 core 与 manager）
    expect(handlers).toContain('shell.openPath(dir)');
  });

  it('批量 core 模块不依赖 electron（共享知识硬约定）', async () => {
    for (const file of ['core/bulk/bulk-service.ts', 'core/bulk/export-service.ts', 'core/bulk/export-naming.ts', 'main/bulk-manager.ts']) {
      const src = await readSrc(file);
      expect(src, `${file} 不得 import electron`).not.toMatch(/from\s+'electron'/);
    }
  });

  it('dialog:chooseDir options 扩展契约：可选参数、缺省标题不变、defaultPath 透传（0.7.0 增量向后兼容）', async () => {
    const handlers = await readSrc('main/ipc-handlers.ts');
    const ipcSrc = await readSrc('shared/ipc.ts');
    // KbApi 签名：options 为可选参数（既有无参调用方不受影响）
    expect(ipcSrc).toMatch(/dialogChooseDir\(options\?: DialogChooseDirOptions\)/);
    // 处理器：可选参数接收；缺省时标题回退既有文案「选择知识库根目录」（不得改变）
    expect(handlers).toMatch(/IPC\.DialogChooseDir,\s*handle\(async \(_e, options\?: DialogChooseDirOptions\)/);
    expect(handlers).toContain(`options?.title ?? '选择知识库根目录'`);
    // defaultPath 非空才透传（导出面板 P1-02 会话内记住上次目录）
    expect(handlers).toContain('options?.defaultPath');
  });
});

describe('置顶与最近频道显式断言（0.8.0 C25；上方循环已自动覆盖，此处防回归钉死契约）', () => {
  it('3 个频道线名固定（prefs:get / prefs:togglePin / prefs:recordRecent）', () => {
    expect(IPC.PrefsGet).toBe('prefs:get');
    expect(IPC.PrefsTogglePin).toBe('prefs:togglePin');
    expect(IPC.PrefsRecordRecent).toBe('prefs:recordRecent');
  });

  it('3 个 prefs 频道在 handlers 注册并委托 ctx.services.prefs.*', async () => {
    const handlers = await readSrc('main/ipc-handlers.ts');
    for (const key of ['PrefsGet', 'PrefsTogglePin', 'PrefsRecordRecent'] as const) {
      expect(handlers).toContain(`IPC.${key}`);
    }
    expect(handlers).toContain('ctx.services.prefs.get()');
    expect(handlers).toContain('ctx.services.prefs.togglePin(payload.id)');
    expect(handlers).toContain('ctx.services.prefs.recordRecent(payload.id)');
  });

  it('prefs:setTagColor 线名固定 + handlers 委托 ctx.services.prefs.setTagColor（0.13.0 批次 5-2 C46 增量）', async () => {
    expect(IPC.PrefsSetTagColor).toBe('prefs:setTagColor');
    const handlers = await readSrc('main/ipc-handlers.ts');
    expect(handlers).toContain('IPC.PrefsSetTagColor');
    expect(handlers).toContain('ctx.services.prefs.setTagColor(payload.tag, payload.colorKey)');
    const preload = await readSrc('preload/index.ts');
    expect(preload).toContain('prefsSetTagColor: (payload) => invoke(IPC.PrefsSetTagColor, payload)');
  });

  it('prefs:recordQuery 线名固定 + handlers 委托 ctx.services.prefs.recordQuery（0.13.0 批次 5-2 C47 增量）', async () => {
    expect(IPC.PrefsRecordQuery).toBe('prefs:recordQuery');
    const handlers = await readSrc('main/ipc-handlers.ts');
    expect(handlers).toContain('IPC.PrefsRecordQuery');
    expect(handlers).toContain("ctx.services.prefs.recordQuery(payload.query ?? '', payload.clear === true)");
    const preload = await readSrc('preload/index.ts');
    expect(preload).toContain('prefsRecordQuery: (payload) => invoke(IPC.PrefsRecordQuery, payload)');
  });

  it('prefs:removeQuery 线名固定 + handlers 委托 ctx.services.prefs.removeQuery（0.14.0 批次 3 C61 增量）', async () => {
    expect(IPC.PrefsRemoveQuery).toBe('prefs:removeQuery');
    const handlers = await readSrc('main/ipc-handlers.ts');
    expect(handlers).toContain('IPC.PrefsRemoveQuery');
    expect(handlers).toContain('ctx.services.prefs.removeQuery(payload.query)');
    const preload = await readSrc('preload/index.ts');
    expect(preload).toContain('prefsRemoveQuery: (payload) => invoke(IPC.PrefsRemoveQuery, payload)');
  });

  it('prefs:setLock 线名固定 + handlers 委托 ctx.services.prefs.setLock（0.14.0 批次 3 C55 增量）', async () => {
    expect(IPC.PrefsSetLock).toBe('prefs:setLock');
    const handlers = await readSrc('main/ipc-handlers.ts');
    expect(handlers).toContain('IPC.PrefsSetLock');
    expect(handlers).toContain('ctx.services.prefs.setLock(payload.id, payload.locked)');
    const preload = await readSrc('preload/index.ts');
    expect(preload).toContain('prefsSetLock: (payload) => invoke(IPC.PrefsSetLock, payload)');
  });

  it('prefs:setMediaState 线名固定 + handlers 委托 ctx.services.prefs.setMediaState（iter50-post5 增量——受控例外唯一新频道，C75 先例登记）', async () => {
    expect(IPC.PrefsSetMediaState).toBe('prefs:setMediaState');
    const handlers = await readSrc('main/ipc-handlers.ts');
    expect(handlers).toContain('IPC.PrefsSetMediaState');
    expect(handlers).toContain('ctx.services.prefs.setMediaState({ positions: payload?.positions, volume: payload?.volume })');
    const preload = await readSrc('preload/index.ts');
    expect(preload).toContain('prefsSetMediaState: (payload) => invoke(IPC.PrefsSetMediaState, payload)');
  });

  it('core/prefs-service.ts 不依赖 electron（共享知识硬约定，bulk 先例同款）', async () => {
    const src = await readSrc('core/prefs-service.ts');
    expect(src, 'core/prefs-service.ts 不得 import electron').not.toMatch(/from\s+'electron'/);
  });
});

describe('重命名引用同步频道显式断言（0.13.0 批次 5-2 C43；上方循环已自动覆盖，此处防回归钉死契约）', () => {
  it('note:rewriteRefs 线名固定 + handlers 委托 ctx.services.renameRefs.rewrite', async () => {
    expect(IPC.NoteRewriteRefs).toBe('note:rewriteRefs');
    const handlers = await readSrc('main/ipc-handlers.ts');
    expect(handlers).toContain('IPC.NoteRewriteRefs');
    expect(handlers).toContain('ctx.services.renameRefs.rewrite(payload)');
    const preload = await readSrc('preload/index.ts');
    expect(preload).toContain('noteRewriteRefs: (payload) => invoke(IPC.NoteRewriteRefs, payload)');
  });

  it('core/rename-refs-service.ts 不依赖 electron（共享知识硬约定，tag-governance 先例同款）', async () => {
    const src = await readSrc('core/rename-refs-service.ts');
    expect(src, 'core/rename-refs-service.ts 不得 import electron').not.toMatch(/from\s+'electron'/);
  });
});

describe('在文件夹中显示与复制路径频道显式断言（0.13.0 批次 5-2 C52；上方循环已自动覆盖，此处防回归钉死契约）', () => {
  it('2 个频道线名固定（note:reveal / note:copyPath）', () => {
    expect(IPC.NoteReveal).toBe('note:reveal');
    expect(IPC.NoteCopyPath).toBe('note:copyPath');
  });

  it('2 个频道在 handlers 注册：notes.read 取 absolutePath + shell.showItemInFolder / clipboard.writeText 委托', async () => {
    const handlers = await readSrc('main/ipc-handlers.ts');
    for (const key of ['NoteReveal', 'NoteCopyPath'] as const) {
      expect(handlers).toContain(`IPC.${key}`);
    }
    expect(handlers).toContain('ctx.services.notes.read(id)');
    // shell/clipboard 属 Electron 能力，只出现在 ipc-handlers（BulkReveal「Electron 能力留主进程」纪律）
    expect(handlers).toContain('shell.showItemInFolder(filePath)');
    expect(handlers).toContain('clipboard.writeText(filePath)');
    expect(handlers).toContain('笔记文件路径不可用');
  });

  it('preload 白名单转发 2 方法（载荷 = id 字符串直传，note:delete 同构）', async () => {
    const preload = await readSrc('preload/index.ts');
    expect(preload).toContain('noteReveal: (id) => invoke(IPC.NoteReveal, id)');
    expect(preload).toContain('noteCopyPath: (id) => invoke(IPC.NoteCopyPath, id)');
  });
});

describe('本地版本历史频道显式断言（0.10.0 批次 3 C05；上方循环已自动覆盖，此处防回归钉死契约）', () => {
  it('4 个频道线名固定（history:list / history:read / history:create / history:restore）', () => {
    expect(IPC.HistoryList).toBe('history:list');
    expect(IPC.HistoryRead).toBe('history:read');
    expect(IPC.HistoryCreate).toBe('history:create');
    expect(IPC.HistoryRestore).toBe('history:restore');
  });

  it('4 个 history 频道在 handlers 注册并委托 ctx.services.history.*', async () => {
    const handlers = await readSrc('main/ipc-handlers.ts');
    for (const key of ['HistoryList', 'HistoryRead', 'HistoryCreate', 'HistoryRestore'] as const) {
      expect(handlers).toContain(`IPC.${key}`);
    }
    expect(handlers).toContain('ctx.services.history.list(payload.noteId)');
    expect(handlers).toContain('ctx.services.history.read(payload.noteId, payload.file)');
    expect(handlers).toContain('ctx.services.history.create(payload.noteId, payload.source)');
    expect(handlers).toContain('ctx.services.history.restore(payload.noteId, payload.file)');
  });

  it('core/history-service.ts 不依赖 electron（共享知识硬约定，prefs 先例同款）', async () => {
    const src = await readSrc('core/history-service.ts');
    expect(src, 'core/history-service.ts 不得 import electron').not.toMatch(/from\s+'electron'/);
  });
});

describe('笔记模板频道显式断言（0.10.0 批次 3 C04；上方循环已自动覆盖，此处防回归钉死契约）', () => {
  it('2 个频道线名固定（template:list / template:create）', () => {
    expect(IPC.TemplateList).toBe('template:list');
    expect(IPC.TemplateCreate).toBe('template:create');
  });

  it('2 个 template 频道在 handlers 注册并委托 ctx.services.templates.*', async () => {
    const handlers = await readSrc('main/ipc-handlers.ts');
    expect(handlers).toContain('IPC.TemplateList');
    expect(handlers).toContain('IPC.TemplateCreate');
    expect(handlers).toContain('ctx.services.templates.list()');
    expect(handlers).toContain('ctx.services.templates.create(payload.name, payload.content, payload.overwrite)');
  });

  it('core/template-service.ts 不依赖 electron（共享知识硬约定，prefs 先例同款）', async () => {
    const src = await readSrc('core/template-service.ts');
    expect(src, 'core/template-service.ts 不得 import electron').not.toMatch(/from\s+'electron'/);
  });
});

describe('批量撤销频道显式断言（0.10.0 批次 3 C27；上方循环已自动覆盖，此处防回归钉死契约）', () => {
  it('bulk:undo 线名固定', () => {
    expect(IPC.BulkUndo).toBe('bulk:undo');
  });

  it('bulk:undo 在 handlers 注册并委托 ctx.bulk.undo（终态经 bulk:progress 推送口径不变）', async () => {
    const handlers = await readSrc('main/ipc-handlers.ts');
    expect(handlers).toContain('IPC.BulkUndo');
    expect(handlers).toContain('ctx.bulk.undo(payload)');
    // 撤销不新开推送频道：终态复用 bulk:progress（broadcastBulkProgress 既有发送点）
    expect(handlers).toContain('export function broadcastBulkProgress');
  });

  it('bulk-manager.ts 不依赖 electron（共享知识硬约定，bulk 先例同款）', async () => {
    const src = await readSrc('main/bulk-manager.ts');
    expect(src, 'main/bulk-manager.ts 不得 import electron').not.toMatch(/from\s+'electron'/);
  });
});

describe('一键全库备份频道显式断言（0.11.0 批次 4 C06；上方循环已自动覆盖，此处防回归钉死契约）', () => {
  it('5 个频道线名固定（backup:start / backup:cancel / backup:progress / backup:restorePreview / backup:restore）', () => {
    expect(IPC.BackupStart).toBe('backup:start');
    expect(IPC.BackupCancel).toBe('backup:cancel');
    expect(IPC.BackupProgress).toBe('backup:progress');
    expect(IPC.BackupRestorePreview).toBe('backup:restorePreview');
    expect(IPC.BackupRestore).toBe('backup:restore');
  });

  it('backup:progress 为推送频道：经 handlers 内 broadcastBackupProgress 发送，不注册 ipcMain.handle', async () => {
    const handlers = await readSrc('main/ipc-handlers.ts');
    expect(handlers).toContain('export function broadcastBackupProgress');
    expect(handlers).toContain('win.webContents.send(IPC.BackupProgress, progress)');
    expect(handlers).not.toMatch(/ipcMain\.handle\(\s*IPC\.BackupProgress/);
  });

  it('4 个 backup 请求频道在 handlers 注册并委托 ctx.services.backup.*；打开目录复用 bulk:reveal 不新增', async () => {
    const handlers = await readSrc('main/ipc-handlers.ts');
    for (const key of ['BackupStart', 'BackupCancel', 'BackupRestorePreview', 'BackupRestore'] as const) {
      expect(handlers).toContain(`IPC.${key}`);
    }
    expect(handlers).toContain('ctx.services.backup.start(payload,');
    expect(handlers).toContain('ctx.services.backup.cancel()');
    expect(handlers).toContain("ctx.services.backup.restorePreview(payload?.dir ?? '')");
    expect(handlers).toContain('ctx.services.backup.restore(payload,');
    // 通道归属定夺：【打开目录】复用 bulk:reveal → shell.openPath（避免 backup:reveal 重复建设）
    expect(handlers).toContain('shell.openPath(dir)');
  });

  it('core/backup-service.ts 不依赖 electron（共享知识硬约定，prefs/history 先例同款）', async () => {
    const src = await readSrc('core/backup-service.ts');
    expect(src, 'core/backup-service.ts 不得 import electron').not.toMatch(/from\s+'electron'/);
  });
});

describe('导入生态频道显式断言（0.11.0 批次 4 C10；上方循环已自动覆盖，此处防回归钉死契约）', () => {
  it('5 个频道线名固定（import:scan / import:run / import:cancel / import:progress / import:pickFile）', () => {
    expect(IPC.ImportScan).toBe('import:scan');
    expect(IPC.ImportRun).toBe('import:run');
    expect(IPC.ImportCancel).toBe('import:cancel');
    expect(IPC.ImportProgress).toBe('import:progress');
    expect(IPC.ImportPickFile).toBe('import:pickFile');
  });

  it('import:progress 为推送频道：经 handlers 内 broadcastImportProgress 发送，不注册 ipcMain.handle', async () => {
    const handlers = await readSrc('main/ipc-handlers.ts');
    expect(handlers).toContain('export function broadcastImportProgress');
    expect(handlers).toContain('win.webContents.send(IPC.ImportProgress, progress)');
    expect(handlers).not.toMatch(/ipcMain\.handle\(\s*IPC\.ImportProgress/);
  });

  it('4 个 import 请求频道在 handlers 注册并委托 ctx.services.import.*；pickFile 过滤器契约钉死', async () => {
    const handlers = await readSrc('main/ipc-handlers.ts');
    for (const key of ['ImportScan', 'ImportRun', 'ImportCancel', 'ImportPickFile'] as const) {
      expect(handlers).toContain(`IPC.${key}`);
    }
    expect(handlers).toContain('ctx.services.import.scan(payload?.dir ?? \'\')');
    expect(handlers).toContain('ctx.services.import.run(payload,');
    expect(handlers).toContain('ctx.services.import.cancel()');
    // pickFile 过滤器契约（media:pickVideo 先例形态：openFile + Markdown 过滤 + 所有文件兜底）
    expect(handlers).toContain("title: '选择 Markdown 文件'");
    expect(handlers).toContain("extensions: ['md', 'markdown']");
  });

  it('core/import-service.ts 不依赖 electron（共享知识硬约定，prefs/history 先例同款）', async () => {
    const src = await readSrc('core/import-service.ts');
    expect(src, 'core/import-service.ts 不得 import electron').not.toMatch(/from\s+'electron'/);
  });

  it('media-service 白名单 const 已增 export（ImportService 单一事实源引用，纯增量零行为变化）', async () => {
    const src = await readSrc('core/media-service.ts');
    expect(src).toMatch(/export const VIDEO_EXTS/);
    expect(src).toMatch(/export const AUDIO_EXTS/);
  });

  it('白名单单一来源迁 shared/constants（0.14.0 批次 3 C59/D4——media-service 别名再导出保引用路径，双端同源）', async () => {
    const constants = await readSrc('shared/constants.ts');
    expect(constants).toMatch(/export const VIDEO_EXTS = new Set/);
    expect(constants).toMatch(/export const AUDIO_EXTS = new Set/);
    const mediaSvc = await readSrc('core/media-service.ts');
    expect(mediaSvc).toMatch(/from '\.\.\/shared\/constants'/); // 单一来源 import 方向合法（core → shared）
  });
});

describe('拖拽媒体 bytes 落盘频道显式断言（0.14.0 批次 3 C59；上方循环已自动覆盖，此处防回归钉死契约）', () => {
  it('media:saveMediaBytes 线名固定', () => {
    expect(IPC.MediaSaveMediaBytes).toBe('media:saveMediaBytes');
  });

  it('handlers 注册：kind 分派 saveVideoBytes/saveAudioBytes（Buffer.from 结构化克隆 saveImage 同款）', async () => {
    const handlers = await readSrc('main/ipc-handlers.ts');
    expect(handlers).toContain('IPC.MediaSaveMediaBytes');
    expect(handlers).toContain('ctx.services.media.saveVideoBytes(payload.noteRel, Buffer.from(payload.data), payload.fileName)');
    expect(handlers).toContain('ctx.services.media.saveAudioBytes(payload.noteRel, Buffer.from(payload.data), payload.fileName)');
  });

  it('preload 白名单转发 + KbApi 契约（MediaSaveMediaBytesPayload → string 相对路径信封）', async () => {
    const preload = await readSrc('preload/index.ts');
    expect(preload).toContain('mediaSaveMediaBytes: (payload) => invoke(IPC.MediaSaveMediaBytes, payload)');
    const ipcSrc = await readSrc('shared/ipc.ts');
    expect(ipcSrc).toMatch(/mediaSaveMediaBytes\(payload: MediaSaveMediaBytesPayload\): Promise<IpcResult<string>>/);
  });
});

describe('单篇 HTML 导出频道显式断言（0.11.0 批次 4 C11；上方循环已自动覆盖，此处防回归钉死契约）', () => {
  it('export:html 线名固定', () => {
    expect(IPC.ExportHtml).toBe('export:html');
  });

  it('export:html 在 handlers 注册：载荷 {dir,noteId,title,html} → {fileName}；命名 ExportNaming 同源 + SafeFs 原子写', async () => {
    const handlers = await readSrc('main/ipc-handlers.ts');
    expect(handlers).toContain('IPC.ExportHtml');
    // 命名规划与导出域同源（sanitizeFileStem + uniqueFileName .html 扩展参数）
    expect(handlers).toContain('ExportNaming.sanitizeFileStem(title, noteId)');
    expect(handlers).toContain("ExportNaming.uniqueFileName(stem, taken, '.html')");
    // 原子写 SafeFs 惯例（tmp + rename）
    expect(handlers).toContain('new SafeFs().atomicWrite(join(dir, fileName), html)');
  });

  it('uniqueFileName 扩展名参数缺省零回归（export-naming 只增契约：ext 缺省 .md）', async () => {
    const naming = await readSrc('core/bulk/export-naming.ts');
    expect(naming).toMatch(/uniqueFileName\(stem: string, taken: Set<string>, ext: string = '\.md'\)/);
  });
});

describe('标签治理频道显式断言（0.12.0 批次 5-1 C40；上方循环已自动覆盖，此处防回归钉死契约）', () => {
  it('2 个频道线名固定（tag:rename / tag:merge；<域>:<动作> 惯例，tag 域 tag:list 同族）', () => {
    expect(IPC.TagRename).toBe('tag:rename');
    expect(IPC.TagMerge).toBe('tag:merge');
  });

  it('2 个 tag 治理频道在 handlers 注册并委托 ctx.services.tagGovernance.*', async () => {
    const handlers = await readSrc('main/ipc-handlers.ts');
    expect(handlers).toContain('IPC.TagRename');
    expect(handlers).toContain('IPC.TagMerge');
    expect(handlers).toContain('ctx.services.tagGovernance.rename(payload)');
    expect(handlers).toContain('ctx.services.tagGovernance.merge(payload)');
  });

  it('core/tag-governance-service.ts 不依赖 electron（共享知识硬约定，prefs/history 先例同款）', async () => {
    const src = await readSrc('core/tag-governance-service.ts');
    expect(src, 'core/tag-governance-service.ts 不得 import electron').not.toMatch(/from\s+'electron'/);
  });

  it('KbApi 两方法契约（tagRename/tagMerge 载荷 TagGovernPayload → TagGovernResult）', async () => {
    const ipcSrc = await readSrc('shared/ipc.ts');
    expect(ipcSrc).toMatch(/tagRename\(payload: TagGovernPayload\): Promise<IpcResult<TagGovernResult>>/);
    expect(ipcSrc).toMatch(/tagMerge\(payload: TagGovernPayload\): Promise<IpcResult<TagGovernResult>>/);
  });
});

describe('单篇 PDF 导出频道显式断言（0.14.0 批次 3 C60；上方循环已自动覆盖，此处防回归钉死契约）', () => {
  it('note:exportPdf 线名固定（<域>:<动作> 惯例——note 域 exportHtml 同族）', () => {
    expect(IPC.NoteExportPdf).toBe('note:exportPdf');
  });

  it('handlers 注册：薄委托 exportPdfFromHtml（Electron 能力留主进程纪律强化——模块本身即主进程模块）+ html 空校验 export:html 同款', async () => {
    const handlers = await readSrc('main/ipc-handlers.ts');
    expect(handlers).toContain('IPC.NoteExportPdf');
    // C69 受控登记（批次 4 T09）：import 行扩展 exportPdfToDir（一频道两态分流——零新频道）
    expect(handlers).toContain("import { exportPdfFromHtml, exportPdfToDir } from './pdf-export'");
    expect(handlers).toContain('exportPdfFromHtml({');
    expect(handlers).toContain('exportPdfToDir({');
    expect(handlers).toContain("导出内容为空"); // export:html 同款校验口径
    // lastDir trim 非空才透传（缺省模块内 homeDir 回退）
    expect(handlers).toMatch(/payload\.lastDir\.trim\(\)/);
  });

  it('main/pdf-export.ts 模块依赖面：electron + ExportNaming 同源（主进程模块——无 renderer 依赖）', async () => {
    const src = await readSrc('main/pdf-export.ts');
    expect(src).toMatch(/from 'electron'/);
    expect(src).toMatch(/from '\.\.\/core\/bulk\/export-naming'/);
    expect(src, 'main 模块不得 import renderer').not.toMatch(/from '\.\.\/renderer/);
  });

  it('preload 白名单转发 + KbApi 契约（NoteExportPdfPayload → NoteExportPdfResult | null；null = 用户取消静默）', async () => {
    const preload = await readSrc('preload/index.ts');
    expect(preload).toContain('noteExportPdf: (payload) => invoke(IPC.NoteExportPdf, payload)');
    const ipcSrc = await readSrc('shared/ipc.ts');
    expect(ipcSrc).toMatch(/noteExportPdf\(payload: NoteExportPdfPayload\): Promise<IpcResult<NoteExportPdfResult \| null>>/);
  });

  it('C69 载荷两态受控登记（批次 4 T09）：NoteExportPdfPayload.dir? 只增——一频道两态零新频道（recordQuery 先例）', async () => {
    const ipcSrc = await readSrc('shared/ipc.ts');
    // dir? 可选字段在位（两态语义：有值 = 目录写入分支；缺省 = 保存对话框分支零回归）
    expect(ipcSrc).toMatch(/dir\?: string;/);
    // 频道名单零增量：NoteExportPdf 频道名不变 + preload 白名单零改动（上行断言已覆盖）
    expect(IPC.NoteExportPdf).toBe('note:exportPdf');
  });
});