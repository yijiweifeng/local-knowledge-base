/**
 * C102 全局收集窗主进程模块（0.19.0 批 3 iter-5——system-design §5.2/§5.3/§5.4）：
 * Tray + 全局快捷键 + 次级 BrowserWindow 工厂。独立模块外提承载 main/index.ts 增量
 * ≤40 行纪律（§5.7 受保护面——index.ts 仅存接线增量）。
 *
 * 纪律登记（受保护面零碰撞）：
 * - 零第二实例进程（EARS 硬约束）：次级窗口 = 同进程 BrowserWindow——requestSingleInstanceLock
 *   （index.ts:352）+ second-instance（:356-361）面零触碰；
 * - 零新频道：提交 = 渲染层 store.captureFragment 既有链（收集窗复用同 bundle 同 preload）；
 *   本模块零 ipcMain/webContents.send 面；
 * - 零主窗 close 握手语义改动：C75 握手面（index.ts:325-348）零触碰——托盘「退出」= app.quit()
 *   既有退出链承接（close 拦截/首段握手纪律零改动——DESIGN C-15 新入口面不绕过）；
 * - 零 prefs 持久化：窗口开合态/位置 = 会话态（§5.5——PREFS_VERSION 零 bump；开 = 重建居中）；
 * - 两平面分立：globalShortcut 系统级平面——C23 应用内快捷键体系（shortcuts.ts/ShortcutsConfig）
 *   零触碰；键位 = C-18 裁定锁定（CAPTURE_WINDOW_ACCELERATOR——constants 追加段）；
 * - 托盘失败降级（EARS C102「降级路径+披露（平台差异）」）：构造 try/catch → 降级路径
 *   （全局快捷键 + 主窗 C44 既有 Ctrl+J 入口仍可用——收集能力不中断）+ console.error 启动
 *   日志披露；Windows 平台 Tray API 稳定面（降级为防御登记非预期常态）。状态栏一次性 info
 *   面 = 零新频道硬约束下不可达（8 推送频道皆强类型业务载荷；kb:changed 标记路径族有渲染层
 *   订阅时序竞态）——批 3+ 议题登记（披露收敛口径详见 ITERATION-NOTES §6）。
 *
 * Tray/快捷键运行时行为 = rig 走查面（vitest node 环境零 Tray——capture-inbox.test 10 例 =
 * 纯函数/逻辑面；批 3 Phase 4 rig 第二波核验登记）。
 */
import { BrowserWindow, Menu, Tray, app, globalShortcut, nativeImage, screen } from 'electron';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { CAPTURE_WINDOW_ACCELERATOR } from '../shared/constants';
import { TRAY_ICON_DATA_URL_HIGH_DPI, TRAY_ICON_DATA_URL_STANDARD } from './tray-icon';

/** 次级窗口结构常量（DESIGN §5.2 主进程结构常量——非 CSS token；420×320 轻记录小窗） */
const CAPTURE_WINDOW_WIDTH = 420;
const CAPTURE_WINDOW_HEIGHT = 320;
/** 托盘 tooltip（悬浮披露——主进程原生面零渲染层） */
const TRAY_TOOLTIP = '本地知识库 — 快速收集';

let tray: Tray | null = null;
let captureWindow: BrowserWindow | null = null;
let shortcutRegistered = false;

/** 接线依赖面（index.ts 闭包注入——mainWindow 模块级引用读缝同族 C79 D4⑤先例） */
export interface TrayCaptureDeps {
  /** 主窗访问器（托盘菜单「显示主窗口」——在位 → restore+focus；不在位 → createMainWindow） */
  getMainWindow: () => BrowserWindow | null;
  /** 主窗重建（activate 面同族——void createWindow() 语义由 index.ts 侧承载） */
  createMainWindow: () => void;
}

/** Tray + 全局快捷键 + 次级窗口工厂接线（whenReady 后调用——Tray/快捷键创建一次） */
export function setupTrayAndCapture(deps: TrayCaptureDeps): void {
  // ---- Tray（§5.2——构造失败降级：托盘面零呈现 + console.error 披露；兜底 = 快捷键 + C44 入口） ----
  try {
    // 高密度屏适配：scaleFactor ≥1.5 → 32×32 档；否则 16×16 档（tray-icon 双档常量）
    const useHighDpi = screen.getPrimaryDisplay().scaleFactor >= 1.5;
    tray = new Tray(
      nativeImage.createFromDataURL(useHighDpi ? TRAY_ICON_DATA_URL_HIGH_DPI : TRAY_ICON_DATA_URL_STANDARD)
    );
    tray.setToolTip(TRAY_TOOLTIP);
    // 左键 = 切换收集窗（显示+聚焦 / 隐藏——§5.3；Quick Assistant 心智 prd L200 学习点）
    tray.on('click', () => {
      toggleCaptureWindow();
    });
    // 右键菜单（Menu.buildFromTemplate——Electron 原生；任务书 §2 三项 + 退出分隔——DESIGN C-15
    // 新入口面不绕过既有退出链：app.quit() 经 close 拦截/首段握手 C75 纪律零改动承接）
    tray.setContextMenu(
      Menu.buildFromTemplate([
        { label: '打开收集窗', click: () => { void openCaptureWindow(); } },
        { label: '显示主窗口', click: () => { showMainWindow(deps); } },
        { type: 'separator' },
        { label: '退出', click: () => { app.quit(); } }
      ])
    );
  } catch (err) {
    tray = null;
    console.error('[tray] 系统托盘注册失败，全局收集降级（全局快捷键与应用内 Ctrl+J 快速收集入口仍可用）:', err);
  }

  // ---- 全局快捷键（§5.4——C-18 锁定键位；isRegistered 冲突预检义务 + 系统级占用面诚实披露） ----
  try {
    if (globalShortcut.isRegistered(CAPTURE_WINDOW_ACCELERATOR)) {
      // 预检命中 = 已占用（同进程重复注册面）——跳过并披露，Tray 主入口仍在
      console.error('[shortcut] 全局快捷键已被占用，注册跳过（Tray 主入口仍在）:', CAPTURE_WINDOW_ACCELERATOR);
    } else if (
      globalShortcut.register(CAPTURE_WINDOW_ACCELERATOR, () => {
        toggleCaptureWindow();
      })
    ) {
      shortcutRegistered = true;
    } else {
      // register 返回 false = 系统级拒绝（占用面诚实披露——EARS 降级纪律同族）
      console.error('[shortcut] 全局快捷键注册失败（系统级占用面），Tray 主入口仍在:', CAPTURE_WINDOW_ACCELERATOR);
    }
  } catch (err) {
    console.error('[shortcut] 全局快捷键注册异常，Tray 主入口仍在:', err);
  }
}

/** 退出清理（before-quit 接线——生命周期对称：快捷键 unregister + Tray destroy + 次级窗口 destroy） */
export function teardownTrayAndCapture(): void {
  if (shortcutRegistered) {
    globalShortcut.unregister(CAPTURE_WINDOW_ACCELERATOR);
    shortcutRegistered = false;
  }
  if (tray !== null) {
    tray.destroy();
    tray = null;
  }
  const win = captureWindow;
  captureWindow = null;
  if (win !== null && !win.isDestroyed()) win.destroy();
}

/** 主窗唤回：在位 → restore+focus；不在位 → 重建（主进程原生面零 IPC——任务书 §2） */
function showMainWindow(deps: TrayCaptureDeps): void {
  const win = deps.getMainWindow();
  if (win !== null && !win.isDestroyed()) {
    if (win.isMinimized()) win.restore();
    win.focus();
    return;
  }
  deps.createMainWindow();
}

/** 切换收集窗（Tray 左键/全局快捷键同语义——§5.3 显隐切换；首开 = 创建） */
function toggleCaptureWindow(): void {
  const win = captureWindow;
  if (win !== null && !win.isDestroyed()) {
    if (win.isVisible()) {
      win.hide();
    } else {
      win.show();
      win.focus();
    }
    return;
  }
  void openCaptureWindow();
}

/** 次级 BrowserWindow 工厂（同进程——零第二实例；复用同 renderer bundle + ?mode=capture 分支） */
async function openCaptureWindow(): Promise<void> {
  // 位置 = 屏幕居中显式坐标（DESIGN §5.2「首次打开 = 屏幕居中」定稿面——Electron 默认
  // placement 非保证居中；零位置持久化 §5.5：开 = 重建居中，零 bounds 记忆）
  const { bounds } = screen.getPrimaryDisplay();
  const win = new BrowserWindow({
    width: CAPTURE_WINDOW_WIDTH,
    height: CAPTURE_WINDOW_HEIGHT,
    x: Math.round((bounds.width - CAPTURE_WINDOW_WIDTH) / 2),
    y: Math.round((bounds.height - CAPTURE_WINDOW_HEIGHT) / 2),
    title: '快速收集',
    frame: true, // 小标题栏——系统关闭按钮面承接（零自定义 close 握手——C75 面主窗专属不扩展）
    skipTaskbar: true, // 托盘族窗口语义（任务栏按钮重复抑制——任务书 §3 裁定）
    resizable: false, // 轻记录窗定性（任务书 §3 裁定）
    webPreferences: {
      // preload 复用（window.kb 面可用；contextIsolation 同主窗配置——index.ts:287-291 同谱）
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  captureWindow = win;
  // 关闭 = destroy（未提交输入即弃——§5.5 会话态边界诚实登记）；closed 清理 identity 守卫
  // （陈旧窗口 closed 不置空新引用）——重开净态
  win.on('closed', () => {
    if (captureWindow === win) captureWindow = null;
  });
  // 渲染面零构建链改动：dev = dev server URL + query 分支；prod = file URL + query
  // （electron-vite 三入口配置零改动——App.tsx location.search mode 分支 → CaptureWindow）
  const devUrl = process.env['ELECTRON_RENDERER_URL'];
  if (devUrl) {
    await win.loadURL(`${devUrl}${devUrl.includes('?') ? '&' : '?'}mode=capture`);
  } else {
    const fileUrl = pathToFileURL(join(__dirname, '../renderer/index.html')).href;
    await win.loadURL(`${fileUrl}?mode=capture`);
  }
}