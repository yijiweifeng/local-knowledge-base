//! 知识库目录监听器（移植 Electron 版 src/core/vault-watcher.ts）：监视 notes/ 与 .trash/
//! 目录的外部变更（MCP / 其他进程写入等），防抖合并后回调通知，使 UI 无需重启即可实时刷新。
//! TS 侧 fs.watch；Rust 侧 notify crate（Windows ReadDirectoryChangesW / inotify / FSEvents）。
//!
//! 防抖口径：窗口内多次文件事件合并为一次通知（默认 300ms）；原子写中间态（*.tmp）与
//! 非笔记文件（非 .md）不触发通知。回调在监听线程触发（调用方自行转发渲染层/事件总线）。

use std::collections::HashSet;
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::mpsc::{self, RecvTimeoutError};
use std::sync::Arc;
use std::thread::JoinHandle;
use std::time::Duration;

use notify::{Event, RecommendedWatcher, RecursiveMode, Watcher};

use crate::vault::VaultService;

/// 一次防抖窗口内的变更通知载荷。
#[derive(Debug, Clone)]
pub struct VaultChangeInfo {
    /// 本次窗口内发生变更的笔记文件名集合（仅 .md；排序稳定）。
    pub files: Vec<String>,
}

/// 变更回调（监听线程触发；须 Send + Sync）。
pub type ChangeCallback = Arc<dyn Fn(VaultChangeInfo) + Send + Sync>;

pub struct VaultWatcher {
    vault: VaultService,
    debounce_ms: u64,
    on_change: ChangeCallback,
    watcher: Option<RecommendedWatcher>,
    shutdown: Option<Arc<AtomicBool>>,
    handle: Option<JoinHandle<()>>,
}

impl VaultWatcher {
    pub fn new(vault: VaultService, debounce_ms: u64, on_change: ChangeCallback) -> Self {
        Self { vault, debounce_ms, on_change, watcher: None, shutdown: None, handle: None }
    }

    /// 开始监听（重复调用先停旧的）；目录不可用时静默降级为不监听。
    pub fn start(&mut self) {
        self.stop();
        let (tx, rx) = mpsc::channel::<Vec<PathBuf>>();
        let mut watcher = match notify::recommended_watcher(move |res: notify::Result<Event>| {
            if let Ok(ev) = res {
                if !ev.paths.is_empty() {
                    let _ = tx.send(ev.paths);
                }
            }
        }) {
            Ok(w) => w,
            Err(_) => return, // 监听器构建失败静默降级
        };
        // 目录被临时移除等错误不打扰用户；下次 start()/rewatch 会重建
        let _ = watcher.watch(&self.vault.notes_dir(), RecursiveMode::NonRecursive);
        let _ = watcher.watch(&self.vault.trash_dir(), RecursiveMode::NonRecursive);

        let debounce = Duration::from_millis(self.debounce_ms);
        let on_change = self.on_change.clone();
        let shutdown = Arc::new(AtomicBool::new(false));
        let shutdown_flag = shutdown.clone();
        let handle = std::thread::spawn(move || {
            let mut pending: HashSet<String> = HashSet::new();
            loop {
                if shutdown_flag.load(Ordering::SeqCst) {
                    break;
                }
                match rx.recv_timeout(debounce) {
                    Ok(paths) => {
                        for p in paths {
                            if let Some(name) = p.file_name() {
                                let name = name.to_string_lossy().to_string();
                                // 原子写中间态（*.tmp）与非笔记文件不触发通知
                                if name.ends_with(".md") && !name.ends_with(".tmp") {
                                    pending.insert(name);
                                }
                            }
                        }
                    }
                    Err(RecvTimeoutError::Timeout) => {
                        // 防抖窗口静默期满：flush 本窗口累积（空窗口不通知）
                        if !pending.is_empty() {
                            let mut files: Vec<String> = pending.drain().collect();
                            files.sort();
                            on_change(VaultChangeInfo { files });
                        }
                    }
                    Err(RecvTimeoutError::Disconnected) => break,
                }
            }
        });
        self.watcher = Some(watcher);
        self.shutdown = Some(shutdown);
        self.handle = Some(handle);
    }

    /// 知识库根目录切换后重新挂载（调用方先重建 services 再调用）。
    pub fn rewatch(&mut self) {
        self.start();
    }

    /// 停止监听并清空待通知状态（待通知不 flush——与 TS 侧 stop 口径一致）。
    pub fn stop(&mut self) {
        if let Some(flag) = &self.shutdown {
            flag.store(true, Ordering::SeqCst);
        }
        self.watcher = None; // drop 事件源
        if let Some(h) = self.handle.take() {
            let _ = h.join();
        }
        self.shutdown = None;
    }
}

impl Drop for VaultWatcher {
    fn drop(&mut self) {
        self.stop();
    }
}