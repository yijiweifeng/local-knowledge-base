//! MCP 子进程生命周期管理（Electron src/main/mcp-manager.ts 对等移植）。
//!
//! 契约要点：
//! - start 幂等（已运行 → 直接返回当前状态）；stdio spawn 即就绪，http 轮询 TCP 127.0.0.1:port
//!   （150ms 间隔 / 8s 截止，子进程先死则提前失败并附 exitReason）。
//! - stop：先清子进程引用再 kill（主动停止不写 exitReason）→ 等 3s → 仍未退则强杀。
//! - stop_immediate：关 stdin + kill，不等待（应用退出钩子用）。
//! - status：懒回收（try_wait）——子进程自行退出且 code≠0 时记
//!   `子进程退出(code=..., signal=null): {stderr尾部}`；尾部常驻最近 400 字符（读线程截断）。
//! - follow：配置变更后若运行中则重启（kbRoot/布局重建、写权限开关变化）；失败只记日志不阻断。

use std::io::{BufRead, Write};
use std::net::TcpStream;
use std::process::{Child, Command, Stdio};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

use crate::McpStatusRust;

const START_TIMEOUT_MS: u64 = 8000;
const PROBE_INTERVAL_MS: u64 = 150;
const STOP_TIMEOUT_MS: u64 = 3000;
const STDERR_TAIL_CHARS: usize = 400;

pub struct McpManager {
    child: Option<Child>,
    /// 最近一次 start 的传输方式（未启动时默认 stdio——Electron buildStatus 同口径）。
    transport: String,
    port: u16,
    /// 非空 = 异常退出原因（detail 承载）；主动 stop 不写。
    exit_reason: String,
    /// stderr 最近 400 字符（exitReason 尾部来源；读线程维护）。
    stderr_tail: Arc<Mutex<String>>,
}

impl McpManager {
    pub fn new() -> Self {
        McpManager {
            child: None,
            transport: "stdio".into(),
            port: 0,
            exit_reason: String::new(),
            stderr_tail: Arc::new(Mutex::new(String::new())),
        }
    }

    fn tail_snapshot(&self) -> String {
        self.stderr_tail.lock().unwrap().clone()
    }

    /// 懒回收：子进程已退 → 清引用并记 exitReason（code≠0 才记；Electron exit 事件同语义）。
    fn reap(&mut self) {
        let Some(mut child) = self.child.take() else { return };
        match child.try_wait() {
            Ok(None) => {
                // 仍在运行——放回引用
                self.child = Some(child);
            }
            Ok(Some(status)) => {
                let code = status.code().unwrap_or(-1);
                if code != 0 {
                    // stderr 读线程此时已收尾（pipe 随子进程退出关闭）——竞态窗口内尾部
                    // 可能略少于实际，best-effort 口径（Electron 异步事件同样非原子）。
                    let tail = self.tail_snapshot();
                    let tail = tail.trim_end_matches('\n').trim_end();
                    if tail.is_empty() {
                        self.exit_reason = format!("子进程退出(code={code}, signal=null)");
                    } else {
                        self.exit_reason = format!("子进程退出(code={code}, signal=null): {tail}");
                    }
                } else {
                    self.exit_reason = String::new();
                }
            }
            Err(_) => {
                self.exit_reason = "子进程状态查询失败".into();
            }
        }
    }

    fn is_running(&mut self) -> bool {
        self.reap();
        self.child.is_some()
    }

    pub fn build_status(&mut self) -> McpStatusRust {
        let running = self.is_running();
        let pid = self.child.as_ref().map(|c| c.id() as u64);
        McpStatusRust {
            running,
            transport: self.transport.clone(),
            port: if running && self.transport == "http" { Some(self.port) } else { None },
            pid: if running { pid } else { None },
            detail: if running || self.exit_reason.is_empty() { None } else { Some(self.exit_reason.clone()) },
        }
    }

    /// 启动（幂等）。Err = 对外披露的启动失败消息（http 超时 / kbRoot 为空）；
    /// stdio spawn 失败不 Err——返回 running=false + detail（Electron 同口径）。
    pub fn start(
        &mut self,
        kb_root: &str,
        index_dir: &str,
        transport: &str,
        port: u16,
        allow_writes: Option<bool>,
    ) -> std::result::Result<McpStatusRust, String> {
        if self.is_running() {
            return Ok(self.build_status());
        }
        if kb_root.trim().is_empty() {
            return Err("知识库根目录为空，无法启动 MCP".into());
        }
        self.exit_reason.clear();
        *self.stderr_tail.lock().unwrap() = String::new();
        self.transport = transport.to_string();
        self.port = port;

        let bin = mcp_binary_path()?;
        let mut cmd = Command::new(&bin);
        cmd.arg("--root").arg(kb_root)
            .arg("--index-dir").arg(index_dir)
            .arg("--transport").arg(transport);
        if transport == "http" {
            cmd.arg("--port").arg(port.to_string());
        }
        if allow_writes == Some(false) {
            cmd.arg("--no-write-tools");
        }
        cmd.stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::piped());
        #[cfg(windows)]
        {
            use std::os::windows::process::CommandExt;
            const CREATE_NO_WINDOW: u32 = 0x08000000;
            cmd.creation_flags(CREATE_NO_WINDOW);
        }

        let mut child = match cmd.spawn() {
            Ok(c) => c,
            Err(e) => {
                self.exit_reason = format!("子进程启动失败: {e}");
                if transport == "http" {
                    return Err(self.timeout_message(port));
                }
                return Ok(self.build_status());
            }
        };

        // stderr 尾部读线程（pipe 关闭即退出；truncate 到最近 400 字符）
        let tail = self.stderr_tail.clone();
        if let Some(stderr) = child.stderr.take() {
            std::thread::spawn(move || {
                let mut buf = String::new();
                for line in std::io::BufReader::new(stderr).lines() {
                    match line {
                        Ok(l) => {
                            buf.push_str(&l);
                            buf.push('\n');
                        }
                        Err(_) => break,
                    }
                    if buf.chars().count() > STDERR_TAIL_CHARS {
                        let skip = buf.chars().count() - STDERR_TAIL_CHARS;
                        buf = buf.chars().skip(skip).collect();
                    }
                    *tail.lock().unwrap() = buf.clone();
                }
                *tail.lock().unwrap() = buf;
            });
        }
        self.child = Some(child);

        if transport == "http" {
            let deadline = Instant::now() + Duration::from_millis(START_TIMEOUT_MS);
            loop {
                if TcpStream::connect_timeout(
                    &std::net::SocketAddr::from(([127, 0, 0, 1], port)),
                    Duration::from_millis(500),
                )
                .is_ok()
                {
                    return Ok(self.build_status());
                }
                if !self.is_running() || Instant::now() >= deadline {
                    return Err(self.timeout_message(port));
                }
                std::thread::sleep(Duration::from_millis(PROBE_INTERVAL_MS));
            }
        }
        Ok(self.build_status())
    }

    fn timeout_message(&self, port: u16) -> String {
        let secs = START_TIMEOUT_MS / 1000;
        if self.exit_reason.is_empty() {
            format!("MCP 服务未在 {secs}s 内监听 127.0.0.1:{port}")
        } else {
            format!("MCP 服务未在 {secs}s 内监听 127.0.0.1:{port}（{}）", self.exit_reason)
        }
    }

    /// 主动停止：先清引用再 kill（exitReason 保持空——「主动停止无 detail」口径）。
    pub fn stop(&mut self) {
        let Some(mut child) = self.child.take() else { return };
        let _ = child.kill();
        let deadline = Instant::now() + Duration::from_millis(STOP_TIMEOUT_MS);
        loop {
            match child.try_wait() {
                Ok(Some(_)) => break,
                Ok(None) => {
                    if Instant::now() >= deadline {
                        let _ = child.kill();
                        break;
                    }
                }
                Err(_) => break,
            }
            std::thread::sleep(Duration::from_millis(50));
        }
    }

    /// 立即停止（应用退出钩子）：关 stdin + kill，不等待。
    pub fn stop_immediate(&mut self) {
        let Some(mut child) = self.child.take() else { return };
        if let Some(mut stdin) = child.stdin.take() {
            let _ = stdin.flush();
        }
        let _ = child.kill();
    }

    /// 配置变更跟随：运行中 → 以新参数重启；未运行 → 无操作。失败由调用方记日志。
    pub fn follow(
        &mut self,
        kb_root: &str,
        index_dir: &str,
        transport: &str,
        port: u16,
        allow_writes: Option<bool>,
    ) -> std::result::Result<(), String> {
        if !self.is_running() {
            return Ok(());
        }
        self.stop();
        self.start(kb_root, index_dir, transport, port, allow_writes)?;
        Ok(())
    }
}

/// kb-mcp 可执行文件定位：KB_MCP_BIN 环境变量 → 当前 exe 同目录 kb-mcp[.exe] →
/// 同目录 sidecar 三后缀命名 kb-mcp-*.exe（NSIS externalBin 装机产物，v0.2.4 修复 os error 2）。
fn mcp_binary_path() -> std::result::Result<std::path::PathBuf, String> {
    if let Ok(override_path) = std::env::var("KB_MCP_BIN") {
        if !override_path.is_empty() {
            return Ok(std::path::PathBuf::from(override_path));
        }
    }
    let exe = std::env::current_exe().map_err(|e| format!("无法定位应用可执行文件: {e}"))?;
    let dir = exe.parent().ok_or_else(|| "无法定位应用可执行文件目录".to_string())?;
    let name = if cfg!(windows) { "kb-mcp.exe" } else { "kb-mcp" };
    let suffix = if cfg!(windows) { ".exe" } else { "" };
    let plain = dir.join(name);
    if plain.is_file() {
        return Ok(plain);
    }
    if let Ok(entries) = std::fs::read_dir(dir) {
        for entry in entries.flatten() {
            let path = entry.path();
            let file_name = path
                .file_name()
                .and_then(|n| n.to_str())
                .unwrap_or_default()
                .to_string();
            if file_name.starts_with("kb-mcp-") && file_name.ends_with(suffix) {
                return Ok(path);
            }
        }
    }
    Err(format!("未找到 kb-mcp 可执行文件（{}）", dir.display()))
}