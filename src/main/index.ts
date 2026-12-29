/**
 * Electron 主进程入口：app 生命周期、窗口创建、IPC 注册、MCP 子进程管理。
 * 数据流：UI → preload → IPC → core → 文件系统；主进程自身不直接触碰知识库文件。
 */
import { app, BrowserWindow, ipcMain, Menu, protocol, screen, shell } from 'electron';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { Readable } from 'node:stream';
import type { AppConfig, BackupProgressEvent, McpConfig } from '../shared/types';
import type { WindowCloseResponsePayload } from '../shared/ipc';
import { IPC } from '../shared/ipc';
import {
  DEFAULT_MCP_PORT,
  ENGINES_DIR_NAME,
  INDEX_DIR_NAME,
  SIYUAN_BATCH_DELETE_COUNT,
  SIYUAN_BATCH_DELETE_RATIO,
  SIYUAN_LARGE_CREATE_COUNT,
  SIYUAN_LARGE_UPDATE_COUNT
} from '../shared/constants';
import { InvalidPathError, assertNoTraversal } from '../core/safe-fs';
import { VaultWatcher } from '../core/vault-watcher';
import type { CoreServiceBundle } from './ipc-handlers';
import { BulkManager } from './bulk-manager';
import { McpManager } from './mcp-manager';
import { ConfigStore } from './config-store';
import { clampWindowBounds } from './window-bounds';
import { SiyuanSyncManager } from './siyuan-sync-manager';
import { BackupScheduler } from './backup-scheduler';
import { SummaryScheduler } from './summary-scheduler';
import { AiClient } from './ai-client';
import { AiKeyStore } from './ai-key-store';
// CR-05 主进程日志（expert-team-27 it3 v0.39.0——userData/logs/ 大小轮转；best-effort 零抛错）
import { createAppLogger, type AppLogger } from './app-logger';
import { broadcastAiStream, broadcastBackupProgress, broadcastBulkProgress, broadcastSiyuanProgress, createCoreServices, registerIpcHandlers, type AppContext } from './ipc-handlers';
// C102 全局收集窗（0.19.0 批 3 iter-5——system-design §5.2-§5.4：Tray/快捷键/次级窗口工厂
// 模块外提 tray-window.ts 承载增量 ≤40 行纪律——index.ts 仅存接线增量）
import { setupTrayAndCapture, teardownTrayAndCapture } from './tray-window';

// 部分 GPU 驱动对超长文档的瓦片光栅化会失败，留下空白（纯白）渲染块；
// 光栅化改走软件实现（GPU 合成不受影响，文本类应用代价可忽略）
app.commandLine.appendSwitch('disable-gpu-rasterization');

/** 当前知识库根目录（kbmedia 协议处理器动态读取，支持设置中切换后即时生效） */
let currentKbRoot = '';
let mainWindow: BrowserWindow | null = null;
/** ConfigStore 模块级引用（0.16.0 批次 5 T04 C79，设计 D4⑤——mainWindow 同族模式；
 *  createWindow 读缝 + activate 重建路径同缝可达；whenReady 内实例化后赋值） */
let configStoreRef: ConfigStore | null = null;

// ---- 退出路径草稿保护（0.16.0 批次 5 T08 C75，设计 D5——本批唯一新增 IPC 面）----
/** 首段握手超时（3s——OQ3④ 定稿：仅约束首段同步裁决；对话框阶段用户驱动无超时；
 *  渲染层无响应极端场景默认放行——退出可用性优先，草稿丢失风险如实登记） */
const CLOSE_HANDSHAKE_TIMEOUT_MS = 3000;
/** isQuitting 重入标志（allow 应答/超时后再次 close 放行——preventDefault 跳过） */
let isQuitting = false;
/** 首段握手在途标志（请求已发出、应答/超时未达期间——该窗口内重复 close 忽略不重复请求不重启定时器；
 *  BugFix #2：allow=false 应答即复位——对话框阶段不占用该标志，下次 close 重新拦截） */
let closeHandshakePending = false;
let closeHandshakeTimer: ReturnType<typeof setTimeout> | null = null;

function clearCloseHandshakeTimer(): void {
  if (closeHandshakeTimer !== null) {
    clearTimeout(closeHandshakeTimer);
    closeHandshakeTimer = null;
  }
}

/** 放行退出：清定时器 + isQuitting 置位 + close 重入（close 事件二次触发经守卫跳过 preventDefault） */
function allowWindowClose(win: BrowserWindow): void {
  clearCloseHandshakeTimer();
  isQuitting = true;
  win.close();
}
let mcpManager: McpManager | null = null;
let vaultWatcher: VaultWatcher | null = null;
let syncManager: SiyuanSyncManager | null = null;
let bulkManager: BulkManager | null = null;
/** 定时备份调度器（0.17.0 批次 1 C91——whenReady 内实例化；before-quit stop 清理定时器） */
let backupScheduler: BackupScheduler | null = null;
/** 摘要调度器（0.17.0 批次 1 C92——whenReady 内实例化；before-quit stop 清理片间计时器；
 *  watcher 失效链与进度泵同址编排——system-design §5.2/§5.4；空闲态零定时器事件驱动） */
let summaryScheduler: SummaryScheduler | null = null;
/** AI 客户端（0.19.0 批 3 C95——whenReady 内实例化（ADR-004 主进程代理面）；before-quit
 *  abortAll 在途流全量中止——取消信号全链承载坑 #7；密钥库 AiKeyStore 同址 whenReady 实例化 */
let aiClient: AiClient | null = null;
/** 主进程日志器（expert-team-27 it3 v0.39.0 CR-05——whenReady 内实例化；崩溃钩子与
 *  createWindow 事件监听经模块级引用可达——mainWindow/configStoreRef 同族模式） */
let appLogger: AppLogger | null = null;

/** 挂载知识库目录监听：外部变更（MCP/其他进程写入）→ 推送渲染层实时刷新；同步管理器知悉（自动推送 T03 接入）；
 *  C92 失效主链同址（system-design §5.2 双保险①——先失效后转发时序固定）：best-effort 删除陈旧摘要缓存
 *  （失败静默——读侧 mtime 比对兜底），完成后链调度器自愈重算通知；转发链（KbChanged/syncManager）
 *  时序零改动——rm 毫秒级并行窗口见 §5.2 竞态诚实登记 */
function attachWatcher(services: CoreServiceBundle): void {
  vaultWatcher?.stop();
  vaultWatcher = new VaultWatcher(services.vault, ({ files }) => {
    void services.summaries
      .invalidateChanged(files)
      .catch(() => undefined)
      .then(() => summaryScheduler?.onNotesChanged(files));
    mainWindow?.webContents.send(IPC.KbChanged, files);
    syncManager?.notifyLocalChanged(files);
  });
  vaultWatcher.start();
}

// kbmedia 自定义协议：渲染层用它加载知识库内媒体文件，
// 统一 dev（http 页面）与生产（file 页面）两种场景，且 CSP 只放行该协议。
// stream: true 必须开启——否则 Chromium 将响应视为不可流式资源，
// <video>/<audio> 直接报错（MEDIA_ELEMENT_ERROR: Format error）。
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'kbmedia',
    privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true }
  }
]);

/** 默认应用配置：知识库根目录放 userData/kb（设计假设 1）；仅在无配置文件或字段非法时补位 */
function defaultConfig(): AppConfig {
  return {
    kbRoot: join(app.getPath('userData'), 'kb'),
    mediaLayout: 'fixed',
    mcp: { transport: 'stdio', port: DEFAULT_MCP_PORT, autoStart: false },
    // 思源同步默认值（0.6.0 新增）：旧版本配置文件缺失该段时由此补位，不改动已有设置
    siyuan: {
      baseUrl: '',
      token: '',
      autoPush: false,
      thresholds: {
        largeUpdateCount: SIYUAN_LARGE_UPDATE_COUNT,
        largeCreateCount: SIYUAN_LARGE_CREATE_COUNT,
        batchDeleteCount: SIYUAN_BATCH_DELETE_COUNT,
        batchDeleteRatio: SIYUAN_BATCH_DELETE_RATIO
      },
      connection: { testedFp: '', version: '', notebookCount: 0, readonly: false, testedAt: '' }
    },
    // 全局快捷键默认值（0.8.0 C23 新增）：旧版本配置文件缺失该段时由此补位，不改动已有设置
    shortcuts: { enabled: true },
    // 阅读排版默认值（0.9.0 批次 2 C19 新增）：旧版本配置文件缺失该段时由此补位，不改动已有设置；
    // expert-team-25 it4：lineWidth 字段只增（medium = 840px 现状零回归，C50 density 先例同款）
    reading: { fontSize: 'medium', lineWidth: 'medium' },
    // 主题默认值（0.9.0 批次 2 C14 新增）：默认浅色 = 与现状一致；旧 config 无 theme 字段行为不变
    theme: { mode: 'light' },
    // 列表排序/密度默认值（0.12.0 批次 5-1 C33 + 0.13.0 批次 5-2 C50 新增）：默认 updated/standard = 现状零回归；
    // 旧 config 无 list 段或无 density 字段行为不变
    list: { sort: 'updated', density: 'standard' },
    // 窗口尺寸记忆（0.16.0 批次 5 T04 C79，设计 D4①）：可选段零键增量——「无记录」以键不存在表达
    // （首启 1280×840 现状默认零回归；normalizeConfig 缺省省略键不补默认——注释登记）
    // 模板配置（0.16.0 批次 5 T06 C80，设计 D6①）：可选段零键增量——undefined/空串 = 无默认
    // （新建笔记现状空白恒等零回归；normalizeConfig 缺省省略键同款纪律——注释登记）
  };
}

/** Node 可读流 → Web ReadableStream（供 Response 流式响应） */
function nodeToWebStream(node: Readable): ReadableStream<Uint8Array> {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      node.on('data', (chunk: Buffer) => controller.enqueue(new Uint8Array(chunk)));
      node.on('end', () => controller.close());
      node.on('error', (err) => controller.error(err));
    },
    cancel() {
      node.destroy();
    }
  });
}

/** 解析 bytes=a-b / bytes=a- / bytes=-n 形式的 Range 头；非法返回 null */
function parseByteRange(header: string, size: number): { start: number; end: number } | null {
  const m = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!m || (m[1] === '' && m[2] === '')) return null;
  let start: number;
  let end: number;
  if (m[1] === '') {
    // 后缀区间：最后 n 字节
    const suffix = parseInt(m[2], 10);
    if (!Number.isFinite(suffix) || suffix <= 0) return null;
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = parseInt(m[1], 10);
    end = m[2] === '' ? size - 1 : Math.min(parseInt(m[2], 10), size - 1);
  }
  if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= size) return null;
  return { start, end };
}

/** kbmedia://kb/<relpath> → 知识库内文件响应（路径穿越防护 + HTTP Range 支持） */
async function handleMediaRequest(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url);
    const rel = decodeURIComponent(url.pathname).replace(/^\/+/, '');
    if (!rel) return new Response('Not Found', { status: 404 });
    assertNoTraversal(rel);
    const root = resolve(currentKbRoot);
    const abs = resolve(root, rel);
    if (abs !== root && !abs.startsWith(root + sep)) {
      throw new InvalidPathError('媒体路径越界');
    }
    if (!existsSync(abs)) return new Response('Not Found', { status: 404 });
    const stat = statSync(abs);
    const contentType = extensionMime(abs) ?? 'application/octet-stream';
    // Range 请求（<video> 拖动进度条 / moov 元数据在文件尾部的 MP4 必需）→ 206 部分内容
    const rangeHeader = request.headers.get('range');
    if (rangeHeader) {
      const range = parseByteRange(rangeHeader, stat.size);
      if (range) {
        const length = range.end - range.start + 1;
        return new Response(nodeToWebStream(createReadStream(abs, { start: range.start, end: range.end })), {
          status: 206,
          headers: {
            'Content-Type': contentType,
            'Content-Length': String(length),
            'Content-Range': `bytes ${range.start}-${range.end}/${stat.size}`,
            'Accept-Ranges': 'bytes'
          }
        });
      }
    }
    return new Response(nodeToWebStream(createReadStream(abs)), {
      headers: {
        'Content-Type': contentType,
        'Content-Length': String(stat.size),
        'Accept-Ranges': 'bytes'
      }
    });
  } catch {
    return new Response('Not Found', { status: 404 });
  }
}

/** 按扩展名推断媒体 MIME 类型 */
function extensionMime(abs: string): string | undefined {
  const ext = abs.slice(abs.lastIndexOf('.') + 1).toLowerCase();
  const map: Record<string, string> = {
    mp4: 'video/mp4',
    webm: 'video/webm',
    mov: 'video/quicktime',
    mkv: 'video/x-matroska',
    avi: 'video/x-msvideo',
    m4v: 'video/x-m4v',
    mp3: 'audio/mpeg',
    m4a: 'audio/mp4',
    flac: 'audio/flac',
    wav: 'audio/wav',
    ogg: 'audio/ogg',
    opus: 'audio/ogg',
    aac: 'audio/aac',
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    gif: 'image/gif',
    webp: 'image/webp',
    svg: 'image/svg+xml',
    bmp: 'image/bmp',
    ico: 'image/x-icon'
  };
  return map[ext];
}

/** 窗口 bounds 防抖持久化（0.16.0 批次 5 T04 C79，设计 D4⑤——resize/move 500ms 合并写 + close 末次写双保险；
 *  写失败静默 best-effort——writeWindowSegment 内部口径） */
let boundsSaveTimer: ReturnType<typeof setTimeout> | null = null;

/** 立即落盘当前窗口 bounds（close 末次写；防抖挂账一并冲销——静默不阻断关闭） */
function persistWindowBoundsNow(win: BrowserWindow): void {
  if (boundsSaveTimer !== null) {
    clearTimeout(boundsSaveTimer);
    boundsSaveTimer = null;
  }
  const store = configStoreRef;
  if (store === null) return;
  const b = win.getBounds();
  store.writeWindowSegment({ x: b.x, y: b.y, width: b.width, height: b.height });
}

/** 创建主窗口并加载渲染层 */
async function createWindow(): Promise<void> {
  // C79 窗口尺寸记忆（0.16.0 批次 5 T04，设计 D4⑤）：读 config.window → clamp（workArea 交集 +
  // 下限 + 坐标缺失回落）→ bounds；无记录/非法值 → 现状默认 1280×840 不传 x/y（Electron 默认居中零回归）
  const bounds = clampWindowBounds(
    configStoreRef?.get().window,
    screen.getPrimaryDisplay().workArea,
    960,
    600
  );
  mainWindow = new BrowserWindow({
    ...(bounds.x !== undefined ? { x: bounds.x } : {}),
    ...(bounds.y !== undefined ? { y: bounds.y } : {}),
    width: bounds.width,
    height: bounds.height,
    minWidth: 960,
    minHeight: 600,
    title: '本地知识库',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  // 外链一律交给系统浏览器，渲染层禁止开新窗口
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  // CR-05 崩溃事件钩子（expert-team-27 it3 v0.39.0——render-process-gone webContents 级
  // 日志落盘 userData/logs/；既有崩溃面零触碰——纯监听加性挂载，app-logger best-effort 零抛错。
  // child-process-gone 为 app 级事件（Electron 33 类型实证——「不含渲染进程」），接线见
  // whenReady 内 process 钩子同址）
  mainWindow.webContents.on('render-process-gone', (_event, details) => {
    appLogger?.error('window', `渲染进程退出：reason=${details.reason} exitCode=${details.exitCode}`);
  });

  const devUrl = process.env['ELECTRON_RENDERER_URL'];
  if (devUrl) {
    await mainWindow.loadURL(devUrl);
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  } else {
    await mainWindow.loadFile(join(__dirname, '../renderer/index.html'));
  }

  // C79 持久化接线（设计 D4⑤）：resize/move 防抖 500ms 合并写；close 末次写（挂账冲销）——
  // 渲染层零改动零新 IPC；T08（C75）close 拦截将包裹在本末次写之后（迭代时序 §1.1-⑱）
  const win = mainWindow;
  const scheduleBoundsSave = (): void => {
    if (boundsSaveTimer !== null) clearTimeout(boundsSaveTimer);
    boundsSaveTimer = setTimeout(() => {
      boundsSaveTimer = null;
      persistWindowBoundsNow(win);
    }, 500);
  };
  win.on('resize', scheduleBoundsSave);
  win.on('move', scheduleBoundsSave);
  // C75 close 拦截（0.16.0 批次 5 T08，设计 D5①④）：X 按钮/Alt+F4/默认菜单退出/任务栏关闭
  // 四面统一走 'close'（无自定义 Menu——§1.1-③ 实读）→ T04 bounds 末次写先行（迭代时序）→
  // 首段握手（推送裁决请求 + 3s 超时默认放行）；isQuitting 重入放行；首段在途重复 close 忽略
  win.on('close', (e) => {
    if (isQuitting) return; // 重入放行（allow 应答/超时路径的二次 close）
    e.preventDefault();
    persistWindowBoundsNow(win); // 末次写（T04 先行——bounds 落定先于拦截裁决）
    // BugFix #2 配对语义：本守卫仅约束「首段在途」（应答/超时未达）——对话框阶段 pending 已经
    // false 应答复位（Response 处理器），重复 close 走全新首段握手；渲染层对对话框在开时的重复
    // 请求应答 allow=false 即时清本侧定时器（store handleWindowCloseRequest——D5③ 语义升级登记）
    if (closeHandshakePending) return;
    closeHandshakePending = true;
    clearCloseHandshakeTimer();
    closeHandshakeTimer = setTimeout(() => {
      closeHandshakePending = false;
      allowWindowClose(win); // 超时默认放行（渲染层无响应极端场景——退出可用性优先 OQ3④）
    }, CLOSE_HANDSHAKE_TIMEOUT_MS);
    win.webContents.send(IPC.WindowCloseRequest);
  });

  win.on('closed', () => {
    mainWindow = null;
    // 握手会话态复位（窗口生命周期终结——activate 重建路径可重新拦截）
    isQuitting = false;
    closeHandshakePending = false;
    clearCloseHandshakeTimer();
  });
}

// 单实例：再次启动时聚焦已有窗口
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady()
    .then(async () => {
      // 移除默认应用菜单栏（File/Edit/View/Window/Help）：应用为全自定义 UI（自有工具栏/命令面板/
      // 快捷键），默认菜单冗余且占据一行标题栏下方空间。setApplicationMenu(null) 整行移除——
      // 渲染层自有快捷键（Ctrl+F/S/J/E、Esc 层序）为 keydown 处理不依赖菜单角色；输入框复制/
      // 粘贴/撤销为 Chromium 原生能力；窗口最小化/最大化/关闭走标题栏原生控件不受影响。
      Menu.setApplicationMenu(null);

      // CR-05 主进程日志落盘（expert-team-27 it3 v0.39.0——userData/logs/ 大小轮转 1MB×4 代；
      // 零依赖 node:fs；崩溃/异常钩子记录后继续运行——笔记应用可用性优先，单发异常不杀进程，
      // 决策登记 it3 #4）
      const logger = createAppLogger(app.getPath('userData'));
      appLogger = logger; // 模块级引用（createWindow 崩溃钩子经可选链可达——mainWindow 同族模式）
      logger.info('main', `应用启动 v${app.getVersion()}`);
      process.on('uncaughtException', (err: unknown) => {
        appLogger?.error('main', `未捕获异常：${err instanceof Error ? err.message : String(err)}`, err instanceof Error ? err.stack : undefined);
      });
      process.on('unhandledRejection', (reason: unknown) => {
        appLogger?.error('main', `未处理的 Promise 拒绝：${reason instanceof Error ? reason.message : String(reason)}`, reason instanceof Error ? reason.stack : undefined);
      });
      // child-process-gone（app 级——Electron 33 类型实证：子进程意外消失，不含渲染进程；
      // 渲染进程退出面由 createWindow webContents render-process-gone 承载）
      app.on('child-process-gone', (_event, details) => {
        appLogger?.warn('main', `子进程退出：type=${details.type} reason=${details.reason} exitCode=${details.exitCode}`);
      });

      protocol.handle('kbmedia', handleMediaRequest);

      // 配置读写集中在 ConfigStore：get() 始终返回最近一次成功保存的值
      const configStore = new ConfigStore(app.getPath('userData'), defaultConfig());
      configStoreRef = configStore; // C79 模块级读缝（createWindow/activate 重建同缝——D4⑤）
      if (configStore.loaded.source !== 'primary') {
        console.warn('[config] 本次未使用主配置文件:', configStore.loaded.recovered ?? configStore.loaded.source);
      }
      const config = configStore.get();
      currentKbRoot = config.kbRoot;
      const indexDir = join(app.getPath('userData'), INDEX_DIR_NAME);
      const services = await createCoreServices(config.kbRoot, config.mediaLayout, indexDir);
      mcpManager = new McpManager(() => ({ kbRoot: currentKbRoot, indexDir }));
      syncManager = new SiyuanSyncManager({
        getConfig: () => configStore.get(),
        saveConfig: (next) => {
          configStore.replace(next);
        },
        pushProgress: broadcastSiyuanProgress,
        services
      });
      // 批量操作管理器（0.7.0）：服务包引用与 syncManager 共享（kbRoot 切换后原地替换自动跟随）
      bulkManager = new BulkManager({
        services,
        pushProgress: broadcastBulkProgress
      });
      // 定时备份调度器（0.17.0 批次 1 C91，system-design §2.2）：deps 全闭包注入——getConfig 读
      // 最新已存值；getServices 经当前服务容器访问器（rebuildVault 原地替换后不持陈旧引用）；
      // prefs 端口同步切片 getData().lastBackupAt（单一事实源：BackupService 成功终态同字段——
      // 「最近备份」行与启动轻提示零新机制自动联动，§2.5）；isWriteTaskBusy 聚合三管理器运行态；
      // broadcast 复用 backup:progress 既有推送频道（零新增 IPC）
      backupScheduler = new BackupScheduler({
        getConfig: () => configStore.get(),
        getServices: () => ({
          backup: services.backup,
          prefs: { get: () => ({ lastBackupAt: services.prefs.getData().lastBackupAt }) }
        }),
        // 三管理器运行态聚合（模块级引用可空收窄不跨闭包——可选链 + === true 判定，null 视为空闲）
        isWriteTaskBusy: () => bulkManager?.isBusy() === true || syncManager?.isBusy() === true || services.import.isBusy(),
        broadcast: (event) => {
          broadcastBackupProgress(event as BackupProgressEvent);
        }
      });
      // 摘要调度器（0.17.0 批次 1 C92，system-design §5.4）：deps 注入与 BackupScheduler 同族——
      // getServices 经当前服务容器访问器（rebuildVault 原地替换后不持陈旧引用）；pushProgress
      // 复用 kb:changed 既有推送频道零新增（进度/失败标记路径语义诚实——窗口销毁守卫在闭包；
      // 调度器空闲态零定时器：事件驱动 start/onNotesChanged，非长驻服务）
      summaryScheduler = new SummaryScheduler({
        getServices: () => ({ notes: services.notes, summaries: services.summaries }),
        pushProgress: (files) => {
          const win = mainWindow;
          if (win !== null && !win.isDestroyed()) {
            win.webContents.send(IPC.KbChanged, files);
          }
        }
      });
      // AI 密钥库 + AI 客户端（0.19.0 批 3 C95——OQ4/safeStorage 专档 userData/ai-secret.enc
      // main 独占 + ADR-004 主进程代理面强制；deps 注入族 BackupScheduler/SummaryScheduler
      // 同款——getConfig 读最新已存值；search/readNote 经当前服务容器闭包访问器（rebuildVault
      // 原地替换后不持陈旧引用）；push 复用 broadcastAiStream（bulk:progress 先例同做法——
      // 第 8 推送频道发送路线 ipc-handlers 承载，PUSH_CHANNELS 硬编码集合零触碰）
      const aiKeys = new AiKeyStore(app.getPath('userData'));
      aiClient = new AiClient({
        getConfig: () => configStore.get(),
        search: (q, limit) => services.search.search(q, limit),
        readNote: (id) => services.notes.read(id),
        keys: aiKeys,
        push: broadcastAiStream
      });

      /** 知识库目录/布局切换后，让运行中的 MCP 子进程跟随新目录（未运行则不动；重启失败不阻断切换） */
      const followMcp = async (mcp: McpConfig): Promise<void> => {
        const manager = mcpManager;
        if (!manager) return;
        const status = await manager.status();
        if (!status.running) return;
        try {
          await manager.restart(mcp);
        } catch (err) {
          console.error('[mcp] 知识库目录变更后重启失败:', err);
        }
      };

      const ctx: AppContext = {
        getConfig: () => configStore.get(),
        saveConfig: (next) => {
          configStore.replace(next);
        },
        rebuildVault: async (next) => {
          // 先建新服务包：目录不可用等错误在此抛出，此时配置与内存态都未改动
          const bundle = await createCoreServices(next.kbRoot, next.mediaLayout, indexDir);
          configStore.replace(next);
          Object.assign(services, bundle);
          currentKbRoot = next.kbRoot;
          // 根目录切换后监听挂到新目录
          attachWatcher(services);
          await followMcp(next.mcp);
        },
        services,
        mcp: mcpManager,
        enginesDir: join(app.getPath('userData'), ENGINES_DIR_NAME),
        sync: syncManager,
        bulk: bulkManager,
        // C92 首算进度访问器（note:list 载荷 summaryGen 数据源——调度器空闲/未实例化回落 null）
        summaryGen: () => summaryScheduler?.getProgress() ?? null,
        // C95 AI 面（0.19.0 批 3——密钥库 + 客户端；whenReady 内实例化同址装配）
        aiKeys,
        aiClient,
        // CR-05 日志器（expert-team-27 it3 v0.39.0——kb:reportError 渲染层报错通道消费面；
        // whenReady 局部实例直传——AppContext.logger 必选面零可空收窄）
        logger
      };

      // C75 退出握手应答通道（main 侧协议 D5④：allow=true → isQuitting → close 重入放行；
      // allow=false → 复位首段握手标志 + 清定时器保持窗口——首段完成后对话框阶段仍可应答 true 直达放行（重试保存路径）；
      // 注册于 ipc-handlers 之外：握手态为主进程窗口生命周期域（index.ts 单文件单点——§8 约定）
      // BugFix #2（批次 5，主理人 rig s8 实锤）：allow=false 分支必须复位 closeHandshakePending——
      // 旧实现只清定时器，取消退出框后 pending 永挂 true → 后续每次 close 被重复守卫静默吞掉
      // （preventDefault 照发但请求不再发出）→ 「取消后应用关不掉」死锁。复位语义 = 首段握手会话
      // 结束，对话框阶段用户驱动无超时（D5④）；下次 close 重新拦截（重复 close 防护收窄为
      // 「首段在途——应答/超时未达」窗口，配对渲染层重复请求应答 false 消除超时强关边缘）。
      ipcMain.handle(IPC.WindowCloseResponse, (_event, payload: WindowCloseResponsePayload): void => {
        const win = mainWindow;
        if (win === null) return; // 防御：窗口不存在忽略
        if (payload?.allow === true) {
          allowWindowClose(win); // 终态经 close 重入 → 'closed' 复位全链（isQuitting/pending/定时器）
        } else {
          closeHandshakePending = false; // BugFix #2：首段握手完成复位（对话框阶段不占用该标志）
          clearCloseHandshakeTimer(); // 保持窗口（对话框阶段用户驱动——下次 close 可重新拦截）
        }
      });

      registerIpcHandlers(ctx);

      await createWindow();

      // 监听知识库目录外部变更，实现免重启实时刷新
      attachWatcher(services);

      // 自动推送开关已开启时，启动调度一次（覆盖应用关闭期间的改动，UNCLEAR 11 裁定）
      syncManager.onAppReady();

      // 定时备份调度器启动（0.17.0 批次 1 C91）：注册即首查一次——应用启动于计划时刻之后
      // 当次补齐备份（截止时刻制，system-design §2.2）；30s tick 判定全内存零 IO
      backupScheduler?.start();

      // 摘要调度器启动（0.17.0 批次 1 C92）：窗口 ready 后首次评估——首装/新笔记积压/失效
      // 积压统一走队列（§5.4 触发口径）；空队列 = 空闲零开销（零计时器零泵）
      summaryScheduler?.start();

      // 配置中勾选了自启动时拉起 MCP 子进程
      if (ctx.getConfig().mcp.autoStart) {
        await mcpManager.start(ctx.getConfig().mcp).catch((err: unknown) => {
          console.error('[mcp] 自启动失败:', err);
        });
      }

      // C102 全局收集窗接线（system-design §5.2-§5.4）：Tray + 全局快捷键 + 次级窗口工厂——
      // 模块外提 tray-window.ts 承载；主窗 close 退出语义零变化（C75 握手面零触碰——托盘
      // 「退出」= app.quit 既有退出链承接）；主窗唤回 = 在位 focus/不在位重建（原生面零 IPC）
      setupTrayAndCapture({
        getMainWindow: () => mainWindow,
        createMainWindow: () => {
          void createWindow();
        }
      });

      app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) void createWindow();
      });
    })
    .catch((err: unknown) => {
      console.error('[main] 启动失败:', err);
      app.quit();
    });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });

  // 退出前立即回收 MCP 子进程（同步 kill，避免子进程孤儿化）；同步与批量管理器一并处置
  app.on('before-quit', () => {
    vaultWatcher?.stop();
    mcpManager?.stopImmediate();
    syncManager?.dispose();
    bulkManager?.dispose();
    backupScheduler?.stop(); // 定时备份定时器清理（C91——定时器与 MCP 回收同址先例，system-design §2.2）
    summaryScheduler?.stop(); // 摘要调度器片间计时器清理（C92——同址先例；已写缓存逐篇原子保留）
    aiClient?.abortAll(); // AI 在途流全量中止（C95——取消信号全链承载坑 #7；system-design §2.3）
    teardownTrayAndCapture(); // C102 退出清理（快捷键 unregister + Tray destroy + 次级窗口 destroy——生命周期对称 §5.4）
  });
}