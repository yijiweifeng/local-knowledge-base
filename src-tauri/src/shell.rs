//! C102 全局收集窗 + C75 退出握手外壳模块（批 8d——Electron tray-window.ts/tray-icon.ts
//! + index.ts C75 段移植）。模块外提承载 lib.rs 接线增量（tray-window.ts「模块外提 ≤40 行
//! 纪律」同构——lib.rs 仅存接线增量）。
//!
//! 纪律登记（受保护面零碰撞）：
//! - 零第二实例进程：次级窗口 = 同进程 WebviewWindow；单实例锁 = tauri-plugin-single-instance
//!   （二次启动聚焦既有主窗——Electron requestSingleInstanceLock/second-instance 同构）；
//! - 零新频道：提交 = 渲染层 store.captureFragment 既有链（收集窗复用同 bundle ?mode=capture）；
//!   本模块零 emit 新面（C75 window-close-request = bridge 既有订阅约定）；
//! - 托盘「退出」= 主窗 close() 经 C75 既有退出链承接（DESIGN C-15 新入口面不绕过）；
//! - 零 prefs 持久化：收集窗开合态 = 会话态（§5.5——开 = 重建居中，零 bounds 记忆）；
//! - 托盘失败降级（EARS C102）：构造失败 eprintln 披露 → 降级路径（全局快捷键 + 主窗
//!   C44 既有 Ctrl+J 入口仍可用——收集能力不中断）。
//!
//! 偏差登记：
//! - 全局快捷键冲突预检（Electron globalShortcut.isRegistered）→ 插件注册失败降级披露面合并
//!   （Tray 主入口仍在——EARS 降级纪律同族）；
//! - 收集窗定位 .center() 语义（Electron 显式屏幕居中坐标——单屏等价；多屏 monitor 归属差异）；
//! - Tray/快捷键退出清理 = Tauri 插件生命周期自动承载（Electron teardown 显式面——进程退出语义等价）。

use tauri::{AppHandle, Emitter, Manager};
use tauri::menu::{Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::{MouseButton, TrayIconBuilder, TrayIconEvent};
use base64::{engine::general_purpose::STANDARD as B64, Engine as _};
use tauri_plugin_global_shortcut::{Code, Modifiers, Shortcut};

/// 次级窗口结构常量（DESIGN §5.2——420×320 轻记录小窗）。
pub const CAPTURE_WINDOW_WIDTH: f64 = 420.0;
pub const CAPTURE_WINDOW_HEIGHT: f64 = 320.0;
pub const CAPTURE_WINDOW_LABEL: &str = "capture";
/// 托盘 tooltip（悬浮披露——主进程原生面零渲染层）。
pub const TRAY_TOOLTIP: &str = "本地知识库 — 快速收集";

/// 托盘图标 vendored base64（tray-icon.ts 双档常量逐字——teal #0d9488 几何形；
/// data URL 前缀剥离，B64 解码消费；16×16 标准档 / 32×32 高密度 2× 档）。
pub const TRAY_ICON_STANDARD_B64: &str = "iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAALElEQVR42mNgoCXgndLxH4SHoAEwjeiYIkMGJgyGGCDWvzjVDSMDiMVUC3wANxJjMZti+SoAAAAASUVORK5CYII=";
pub const TRAY_ICON_HIGH_DPI_B64: &str = "iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAARklEQVR42mNgGAVkAt4pHf+R8agDRh0w/B2AbiEhPPwcQKxDBjwqRnPBKBgFo2DQZS+SzRt1wKgDRh0w6BxAbTz4HTDiAACC9ozQaDIGbgAAAABJRU5ErkJggg==";

/// C75 握手态（主进程窗口生命周期域——index.ts isQuitting/closeHandshakePending
/// 模块级两标志同构）。
#[derive(Debug, Default)]
pub struct CloseHandshake {
    /// isQuitting：重入放行（allow 应答/超时路径的二次 close prevent 跳过）。
    pub quitting: bool,
    /// 首段握手在途（请求已发出、应答/超时未达——该窗口内重复 close 忽略不重复请求）。
    pub pending: bool,
}

/// C75 退出握手超时（CLOSE_HANDSHAKE_TIMEOUT_MS 同值——超时默认放行：退出可用性优先 OQ3④）。
pub const CLOSE_HANDSHAKE_TIMEOUT_MS: u64 = 3000;

/// C75 close 裁决（纯函数面——close 事件入口裁决，零 IO 可测）。
#[derive(Debug, Clone, Copy, PartialEq)]
pub enum CloseDecision {
    /// quitting 重入放行（不 prevent——窗口关闭 proceed）。
    Pass,
    /// 首段在途重复（prevent 但不重请不重启动时）。
    DuplicateIgnored,
    /// 首段请求（pending 置位 + prevent + 超时线程 + 请求推送）。
    Request,
}

/// 纯函数裁决：quitting 优先于 pending（重入语义先于首段守卫——index.ts close 段同序）。
pub fn close_decision(hs: &mut CloseHandshake) -> CloseDecision {
    if hs.quitting {
        CloseDecision::Pass
    } else if hs.pending {
        CloseDecision::DuplicateIgnored
    } else {
        hs.pending = true;
        CloseDecision::Request
    }
}

/// Tray + 收集窗接线（setup 调用一次——构造失败降级：eprintln 披露，兜底 = 快捷键 + C44 入口）。
pub fn setup_tray(app: &AppHandle) {
    // 高密度屏适配：scaleFactor ≥1.5 → 32×32 档；否则 16×16 档（tray-icon 双档常量）。
    let scale = app.primary_monitor().ok().flatten().map(|m| m.scale_factor()).unwrap_or(1.0);
    let b64 = if scale >= 1.5 { TRAY_ICON_HIGH_DPI_B64 } else { TRAY_ICON_STANDARD_B64 };
    let Ok(bytes) = B64.decode(b64) else {
        eprintln!("[tray] 图标资产解码失败，托盘面降级（快捷键与主窗入口仍可用）");
        return;
    };
    let Ok(icon) = tauri::image::Image::from_bytes(&bytes) else {
        eprintln!("[tray] 图标载荷解析失败，托盘面降级（快捷键与主窗入口仍可用）");
        return;
    };
    // 菜单三项构造（None 加速键零失败面——expect 兜底编程错误态）
    let open_item = MenuItem::with_id(app, "open-capture", "打开收集窗", true, None::<&str>)
        .expect("托盘菜单项构造（零加速键零失败面）");
    let show_item = MenuItem::with_id(app, "show-main", "显示主窗口", true, None::<&str>)
        .expect("托盘菜单项构造（零加速键零失败面）");
    let separator = PredefinedMenuItem::separator(app).expect("托盘分隔项构造");
    let quit_item = MenuItem::with_id(app, "quit", "退出", true, None::<&str>)
        .expect("托盘菜单项构造（零加速键零失败面）");
    let menu = Menu::with_items(app, &[&open_item, &show_item, &separator, &quit_item])
        .expect("托盘菜单构造");
    // 左键 = 切换收集窗（显示+聚焦 / 隐藏——§5.3）；右键菜单三项 + 分隔（退出 = 主窗 close()
    // 经 C75 既有退出链承接——窗口不在位防御 → 直接 exit）。
    let tray = TrayIconBuilder::new()
        .tooltip(TRAY_TOOLTIP)
        .icon(icon)
        .menu(&menu)
        .on_menu_event(|app, event| match event.id.as_ref() {
            "open-capture" => toggle_capture_window(app),
            "show-main" => show_main_window(app),
            "quit" => match app.get_webview_window("main") {
                Some(w) => {
                    let _ = w.close();
                }
                None => app.exit(0),
            },
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click { button: MouseButton::Left, .. } = event {
                let app = tray.app_handle().clone();
                toggle_capture_window(&app);
            }
        })
        .build(app);
    match tray {
        // manage 持活 TrayIcon（drop = destroy；进程退出自动清理）
        Ok(icon) => {
            app.manage(icon);
        }
        Err(e) => eprintln!(
            "[tray] 系统托盘注册失败，全局收集降级（全局快捷键与应用内 Ctrl+J 快速收集入口仍可用）: {e}"
        ),
    }
}

/// 主窗唤回：unminimize+show+focus（Electron restore+focus 同构——Tauri 窗口不在 conf
/// 生命周期内不可重建，get 缺席即无操作）。
fn show_main_window(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.unminimize();
        let _ = w.show();
        let _ = w.set_focus();
    }
}

/// 切换收集窗（Tray 左键/全局快捷键同语义——§5.3 显隐切换；首开 = 创建）。
pub fn toggle_capture_window(app: &AppHandle) {
    match app.get_webview_window(CAPTURE_WINDOW_LABEL) {
        Some(win) => {
            if win.is_visible().unwrap_or(false) {
                let _ = win.hide();
            } else {
                let _ = win.show();
                let _ = win.set_focus();
            }
        }
        None => {
            if let Err(e) = open_capture_window(app) {
                eprintln!("[capture] 收集窗创建失败: {e}");
            }
        }
    }
}

/// 次级窗口工厂（同进程——零第二实例；复用同 renderer bundle + ?mode=capture 分支）。
/// 关闭 = 自动销毁按 label 注销（未提交输入即弃——会话态边界）；label 重获 = 零状态守卫
/// （Electron identity 守卫语义等价——窗口注销即引用清空）。
fn open_capture_window(app: &AppHandle) -> tauri::Result<()> {
    let win = tauri::WebviewWindowBuilder::new(
        app,
        CAPTURE_WINDOW_LABEL,
        tauri::WebviewUrl::App("index.html?mode=capture".into()),
    )
    .title("快速收集")
    .inner_size(CAPTURE_WINDOW_WIDTH, CAPTURE_WINDOW_HEIGHT)
    .resizable(false)
    .skip_taskbar(true) // 托盘族窗口语义（任务栏按钮重复抑制）
    .center() // 首次打开 = 屏幕居中（零位置持久化 §5.5：开 = 重建居中）
    .build()?;
    let _ = win.set_focus();
    Ok(())
}

/// 全局快捷键注册（C-18 锁定键位 Ctrl+Alt+J = CAPTURE_WINDOW_ACCELERATOR 同值；
/// 注册失败/系统级占用 → 披露降级，Tray 主入口仍在）。
pub fn register_capture_shortcut(app: &AppHandle) {
    use tauri_plugin_global_shortcut::GlobalShortcutExt;
    let shortcut = Shortcut::new(Some(Modifiers::CONTROL | Modifiers::ALT), Code::KeyJ);
    if let Err(e) = app.global_shortcut().register(shortcut) {
        eprintln!("[shortcut] 全局快捷键注册失败（系统级占用面），Tray 主入口仍在: {e}");
    }
}

/// C75 退出握手接线（主窗 CloseRequested 拦截 → 请求推送 + 3s 超时放行）。
/// 状态机（index.ts close 段逐条）：quitting 重入放行（不 prevent）；首段在途重复 close
/// 拦截不重请；否则 prevent + pending 置位 + 超时线程 + window-close-request 推送。
/// bounds 末次写由批 8c 监听器先行承载（T04 时序——拦截裁决前 bounds 落定）。
pub fn setup_close_handshake(app: &AppHandle) {
    let Some(win) = app.get_webview_window("main") else { return };
    let hs_app = app.clone(); // AppHandle clone——'static 闭包载体
    win.on_window_event(move |event| {
        let tauri::WindowEvent::CloseRequested { api, .. } = event else {
            return;
        };
        let st = hs_app.state::<std::sync::Mutex<CloseHandshake>>();
        let decision = {
            let mut g = st.lock().unwrap(); // 显式绑定（E0597 纪律）
            close_decision(&mut g)
        };
        match decision {
            CloseDecision::Pass => {} // 重入放行——不 prevent（窗口关闭 proceed）
            CloseDecision::DuplicateIgnored => api.prevent_close(), // 首段在途重复：拦截不重请
            CloseDecision::Request => {
                api.prevent_close();
                // 3s 超时：pending 仍在位（应答未达）→ 默认放行（退出可用性优先 OQ3④）；
                // allow=false 应答已复位 pending → 超时线程跳过（对话框阶段用户驱动无超时——D5④）。
                let t_app = hs_app.clone();
                std::thread::spawn(move || {
                    std::thread::sleep(std::time::Duration::from_millis(CLOSE_HANDSHAKE_TIMEOUT_MS));
                    let st2 = t_app.state::<std::sync::Mutex<CloseHandshake>>();
                    let mut g = st2.lock().unwrap();
                    if g.pending {
                        g.pending = false;
                        g.quitting = true;
                        drop(g);
                        if let Some(w) = t_app.get_webview_window("main") {
                            let _ = w.close(); // 重入 → quitting 守卫放行
                        }
                    }
                });
                // 请求推送（bridge 事件名 window-close-request——渲染层 handleWindowCloseRequest 消费）
                let _ = hs_app.emit("window-close-request", ());
            }
        }
    });
}

#[cfg(test)]
mod tests {
    use super::*;

    /// it1 常量锚点：收集窗 420×320 / label / tooltip / 超时 3000ms（C75 同值）。
    #[test]
    fn constant_anchors() {
        assert_eq!(CAPTURE_WINDOW_WIDTH, 420.0);
        assert_eq!(CAPTURE_WINDOW_HEIGHT, 320.0);
        assert_eq!(CAPTURE_WINDOW_LABEL, "capture");
        assert_eq!(TRAY_TOOLTIP, "本地知识库 — 快速收集");
        assert_eq!(CLOSE_HANDSHAKE_TIMEOUT_MS, 3000);
    }

    /// it2 托盘图标双档资产自检：B64 可解码 + PNG 魔数（vendored 常量防回归）。
    #[test]
    fn tray_icon_assets_decodable() {
        for b64 in [TRAY_ICON_STANDARD_B64, TRAY_ICON_HIGH_DPI_B64] {
            let bytes = B64.decode(b64).expect("托盘图标 B64 可解码");
            assert!(!bytes.is_empty(), "图标载荷非空");
            assert_eq!(&bytes[..8], b"\x89PNG\r\n\x1a\n", "PNG 魔数");
        }
    }

    /// it3 初始态首次 close → Request + pending 置位（握手启动）。
    #[test]
    fn first_close_requests_and_sets_pending() {
        let mut hs = CloseHandshake::default();
        assert_eq!(close_decision(&mut hs), CloseDecision::Request);
        assert!(hs.pending && !hs.quitting);
    }

    /// it4 首段在途重复 close → DuplicateIgnored（拦截不重请，pending 不变）。
    #[test]
    fn duplicate_close_ignored() {
        let mut hs = CloseHandshake::default();
        close_decision(&mut hs);
        assert_eq!(close_decision(&mut hs), CloseDecision::DuplicateIgnored);
        assert!(hs.pending, "首段在途——不重请不重启动时");
    }

    /// it5 quitting 重入放行 → Pass（语义优先于 pending 守卫）。
    #[test]
    fn quitting_reentry_passes() {
        let mut hs = CloseHandshake::default();
        hs.quitting = true;
        hs.pending = true; // 假想在途态——quitting 语义优先
        assert_eq!(close_decision(&mut hs), CloseDecision::Pass);
    }

    /// it6 allow=false 应答复位 pending → 下次 close 重新 Request（BugFix #2 对话框阶段回环）。
    #[test]
    fn respond_false_resets_for_next_round() {
        let mut hs = CloseHandshake::default();
        close_decision(&mut hs); // 首段 Request
        hs.pending = false; // window_close_respond allow=false 复位
        assert_eq!(close_decision(&mut hs), CloseDecision::Request); // 第二段可再请求
    }

    /// it7 超时路径语义：pending 在位 → 复位 + quitting 置位 → 重入 close = Pass。
    #[test]
    fn timeout_path_sets_quitting() {
        let mut hs = CloseHandshake::default();
        hs.pending = true;
        // 超时线程语义（接线面同构）：pending 仍在 → 复位 + quitting 置位
        if hs.pending {
            hs.pending = false;
            hs.quitting = true;
        }
        assert_eq!(close_decision(&mut hs), CloseDecision::Pass);
    }
}