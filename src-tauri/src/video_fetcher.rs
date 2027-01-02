//! VideoFetcher：链接一键下载视频（Electron src/main/video-fetcher.ts + process-tree.ts 对等移植）。
//!
//! 引擎 = yt-dlp + ffmpeg（官方渠道开源二进制，首次使用下载到 <appConfigDir>/engines/）。
//! 纯函数面（yt-dlp 行解析/链接校验/错误中文映射）在 kb-core::video；本模块承载编排：
//! 引擎下载（ureq 流式 + 多源回退 + 停滞/取消）、子进程任务（行回调 + 超时 + 令牌级取消）、
//! 解析/视频/音频下载、临时目录成品识别与清理重试。
//!
//! 取消契约（Electron 同口径）：cancel() 三动作——引擎下载中断标志、当前子进程任务取消标志、
//! 入库复制中断标志；任务级取消按 PID taskkill /T /F 整树终止（yt-dlp 是 PyInstaller 引导外壳
//! + 工作子进程两层结构，只杀外壳会留孤儿握管道）。宽限 3s 内子进程未退也强制结束任务。
//! 偏差登记：①Electron「先杀工作进程让外壳优雅收尾」优化未移植（直接整树强杀——PyInstaller
//! 解压目录清理略过，临时目录面无契约影响）；②引擎解压 tar 窗口不支持取消（数秒级）；
//! ③引擎下载取消生效滞后 ≤ 读超时（20s）——阻塞读无法即时中断（Electron abort 即时）。

use std::io::{BufRead, Read, Write};
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::sync::atomic::{AtomicBool, AtomicUsize, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

use kb_core::video::{
    CANCELLED_MESSAGE, DouyinResolved, FORMAT_SPEC, VideoInfo, VideoProgress, error_line_message,
    format_upload_date, is_douyin_url, is_printed_path, map_video_error, normalize_douyin_url,
    parse_yt_dlp_line, tail, validate_http_url,
};

/// 抖音视频 CDN 下载所需 Referer（无 Referer 偶发 403；Electron DOUYIN_REFERER 同款）
pub const DOUYIN_REFERER: &str = "https://www.douyin.com/";

/// 引擎下载源（按序尝试，失败/停滞自动切换；Electron YTDLP_EXE_URLS/FFMPEG_ZIP_URLS 同款）
const YTDLP_EXE_URLS: [&str; 3] = [
    "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe",
    "https://ghfast.top/https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe",
    "https://ghproxy.net/https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe",
];
const FFMPEG_ZIP_URLS: [&str; 1] = ["https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-essentials.zip"];

const ENGINE_TIMEOUT_MS: u64 = 10 * 60_000;
/// 停滞判定：连续这么久没收到任何字节即放弃当前源，切换下一个
const ENGINE_STALL_TIMEOUT_MS: u64 = 20_000;
const PARSE_TIMEOUT_MS: u64 = 120_000;
/// 抖音解析结果缓存有效期（play_addr 直链有时效，取保守值）
const DOUYIN_CACHE_TTL: Duration = Duration::from_millis(10 * 60_000);
/// stdout 缓冲上限（-J 的 JSON 可能较大，防御性截断）
const STDOUT_CAP: usize = 64 * 1024 * 1024;
const STDERR_CAP: usize = 64 * 1024;
const STDERR_KEEP: usize = 32 * 1024;
/// 取消后等待子进程真正退出的宽限期（超时主动结束任务，不依赖继承管道释放）
const CANCEL_EXIT_GRACE_MS: u64 = 3_000;
/// 子进程退出后等读线程收尾的宽限（EOF 竞态——孤儿握管道时 best-effort 放弃）
const READER_GRACE_MS: u64 = 500;
/// 取消后清理临时目录的重试窗口与间隔（工作进程可能还握着文件句柄）
const CLEANUP_RETRY_MS: u64 = 1_500;
const CLEANUP_RETRY_INTERVAL_MS: u64 = 200;

/// 任务输出（Electron runTask resolve 形态）
pub struct TaskOutput {
    pub code: i32,
    pub stdout: String,
    pub stderr: String,
}

/// 视频面错误（Electron CoreError 中文案 + code 映射）
#[derive(Debug)]
pub enum VideoErr {
    Validation(String),
    Internal(String),
}

impl VideoErr {
    pub fn code(&self) -> &'static str {
        match self {
            VideoErr::Validation(_) => "VALIDATION",
            VideoErr::Internal(_) => "INTERNAL",
        }
    }
    pub fn message(&self) -> &str {
        match self {
            VideoErr::Validation(m) | VideoErr::Internal(m) => m,
        }
    }
}

type EmitFn = Arc<dyn Fn(VideoProgress) + Send + Sync>;
type CookieProvider = Arc<dyn Fn() -> Option<String> + Send + Sync>;
type DouyinResolver = Arc<dyn Fn(&str, &dyn Fn()) -> Option<DouyinResolved> + Send + Sync>;
type LineCb = Arc<dyn Fn(&str) + Send + Sync>;

pub struct VideoFetcher {
    engines_dir: PathBuf,
    emit: EmitFn,
    /// 引擎下载中断标志（Electron engineAbort 同款）
    engine_cancel: Arc<AtomicBool>,
    /// 入库复制阶段中断标志（Electron saveAbort 同款；video_cancel 一并触发）
    save_abort: Arc<AtomicBool>,
    /// 当前子进程任务的取消标志（令牌级：新任务换新标志，旧取消不误伤）
    task: Arc<Mutex<Option<Arc<AtomicBool>>>>,
    /// 引擎下载串行锁（Electron engineTask 共享任务去重的等价面——并发调用排队，语义等效）
    engine_lock: Mutex<()>,
    douyin_cache: Mutex<Vec<(String, DouyinResolved, Instant)>>,
    cookie_provider: Option<CookieProvider>,
    douyin_resolver: Option<DouyinResolver>,
}

impl VideoFetcher {
    pub fn new(
        engines_dir: PathBuf,
        emit: EmitFn,
        cookie_provider: Option<CookieProvider>,
        douyin_resolver: Option<DouyinResolver>,
    ) -> Self {
        VideoFetcher {
            engines_dir,
            emit,
            engine_cancel: Arc::new(AtomicBool::new(false)),
            save_abort: Arc::new(AtomicBool::new(false)),
            task: Arc::new(Mutex::new(None)),
            engine_lock: Mutex::new(()),
            douyin_cache: Mutex::new(Vec::new()),
            cookie_provider,
            douyin_resolver,
        }
    }

    fn emit(&self, p: VideoProgress) {
        (self.emit)(p);
    }

    /// 入库复制阶段的中断标志（MediaService save_*_by_copy 的 cancel 参数载体）
    pub fn save_abort_flag(&self) -> Arc<AtomicBool> {
        self.save_abort.clone()
    }

    /// 每次入库保存开始时复位中断标志（Electron saveAbort 每次保存新建 AbortController 同口径——
    /// 上一次取消不得误伤下一次保存）
    pub fn begin_copy(&self) {
        self.save_abort.store(false, Ordering::SeqCst);
    }

    /// 向渲染层推送一条进度事件（入库复制等阶段复用；Electron reportProgress 同款）
    pub fn report_progress(&self, progress: VideoProgress) {
        self.emit(progress);
    }

    /// 取消进行中的任务（引擎下载 / 解析 / 视频下载 / 入库复制）；无任务时静默。
    /// 令牌级取消：本次取消只影响当前任务，下一个任务不受影响。
    pub fn cancel(&self) {
        self.engine_cancel.store(true, Ordering::SeqCst);
        self.save_abort.store(true, Ordering::SeqCst);
        if let Some(flag) = self.task.lock().unwrap().as_ref() {
            flag.store(true, Ordering::SeqCst);
        }
    }

    // ---- 引擎目录与就绪 ----

    fn ytdlp_exe(&self) -> PathBuf {
        self.engines_dir.join("yt-dlp").join("yt-dlp.exe")
    }
    fn ffmpeg_dir(&self) -> PathBuf {
        self.engines_dir.join("ffmpeg").join("bin")
    }
    fn engines_ready(&self) -> bool {
        self.ytdlp_exe().exists() && self.ffmpeg_dir().join("ffmpeg.exe").exists()
    }

    /// 确保引擎就绪（已就绪立即返回；并发调用串行排队——首下载完成后复核就绪即返回）
    pub fn ensure_engines(&self) -> Result<(), VideoErr> {
        if !cfg!(windows) {
            return Err(VideoErr::Validation("链接视频下载目前仅支持 Windows".into()));
        }
        let _guard = self.engine_lock.lock().unwrap();
        if self.engines_ready() {
            return Ok(());
        }
        // 新一轮下载尝试 = 新任务：复位引擎中断标志（Electron 每次下载新建 AbortController 同口径，
        // 上一次取消不得误伤下一次下载）
        self.engine_cancel.store(false, Ordering::SeqCst);
        std::fs::create_dir_all(&self.engines_dir)
            .map_err(|e| VideoErr::Internal(format!("引擎目录创建失败：{e}")))?;

        let ytdlp = self.ytdlp_exe();
        if !ytdlp.exists() {
            self.emit(VideoProgress::new("engine").with_message("首次使用：正在下载视频引擎 yt-dlp…"));
            let tmp = PathBuf::from(format!("{}.{}.tmp", ytdlp.display(), std::process::id()));
            if let Some(parent) = tmp.parent() {
                let _ = std::fs::create_dir_all(parent);
            }
            if let Err(e) = self.download_with_fallback(&YTDLP_EXE_URLS, &tmp, "yt-dlp") {
                let _ = std::fs::remove_file(&tmp);
                return Err(e);
            }
            std::fs::rename(&tmp, &ytdlp).map_err(|e| VideoErr::Internal(format!("yt-dlp 就位失败：{e}")))?;
        }

        let ffmpeg_dir = self.ffmpeg_dir();
        if !ffmpeg_dir.join("ffmpeg.exe").exists() {
            self.emit(
                VideoProgress::new("engine")
                    .with_message("首次使用：正在下载视频引擎 ffmpeg（约 80MB）…"),
            );
            let zip_tmp = self.engines_dir.join(format!("ffmpeg.{}.tmp.zip", std::process::id()));
            let extract_dir = mkdtemp("kb-ffmpeg-");
            let result = self.extract_ffmpeg(&zip_tmp, &extract_dir);
            let _ = std::fs::remove_file(&zip_tmp);
            let _ = remove_dir_all_retry(&extract_dir);
            result?;
        }

        self.write_engine_version();
        Ok(())
    }

    /// ffmpeg zip 解包（Windows 自带 bsdtar）→ 仅取 ffmpeg.exe + ffprobe.exe 复制入库
    fn extract_ffmpeg(&self, zip_tmp: &Path, extract_dir: &Path) -> Result<(), VideoErr> {
        self.download_with_fallback(&FFMPEG_ZIP_URLS, zip_tmp, "ffmpeg")?;
        let mut tar = Command::new("tar");
        tar.args(["-xf", &zip_tmp.to_string_lossy(), "-C", &extract_dir.to_string_lossy()])
            .stdout(Stdio::null())
            .stderr(Stdio::null());
        #[cfg(windows)]
        {
            use std::os::windows::process::CommandExt;
            tar.creation_flags(0x08000000);
        }
        let status = tar.status().map_err(|e| VideoErr::Internal(format!("无法启动 tar：{e}")))?;
        if !status.success() {
            return Err(VideoErr::Internal("ffmpeg 引擎包解压失败".into()));
        }
        let (ffmpeg_exe, ffprobe_exe) = match (find_file(extract_dir, "ffmpeg.exe", 0), find_file(extract_dir, "ffprobe.exe", 0)) {
            (Some(a), Some(b)) => (a, b),
            _ => {
                return Err(VideoErr::Internal(
                    "ffmpeg 引擎包结构异常（未找到 ffmpeg.exe），请删除 engines 目录后重试".into(),
                ))
            }
        };
        let ffmpeg_dir = self.ffmpeg_dir();
        std::fs::create_dir_all(&ffmpeg_dir)
            .map_err(|e| VideoErr::Internal(format!("ffmpeg 目录创建失败：{e}")))?;
        std::fs::copy(&ffmpeg_exe, ffmpeg_dir.join("ffmpeg.exe"))
            .map_err(|e| VideoErr::Internal(format!("ffmpeg.exe 复制失败：{e}")))?;
        std::fs::copy(&ffprobe_exe, ffmpeg_dir.join("ffprobe.exe"))
            .map_err(|e| VideoErr::Internal(format!("ffprobe.exe 复制失败：{e}")))?;
        Ok(())
    }

    /// 记录引擎版本信息（best-effort，失败不影响使用）
    fn write_engine_version(&self) {
        let ytdlp_out = self.run_task(&self.ytdlp_exe().to_string_lossy(), &["--version"], None, Some(8_000)).ok();
        let ffmpeg_out = self
            .run_task(&self.ffmpeg_dir().join("ffmpeg.exe").to_string_lossy(), &["-version"], None, Some(8_000))
            .ok();
        let ytdlp = ytdlp_out
            .map(|o| tail(o.stdout.lines().next().unwrap_or(""), 40))
            .unwrap_or_else(|| "unknown".into());
        let ffmpeg = ffmpeg_out
            .map(|o| {
                let first = o.stdout.lines().next().unwrap_or("");
                let first = first.split("Copyright").next().unwrap_or("").trim();
                tail(first, 60)
            })
            .unwrap_or_else(|| "unknown".into());
        let json = serde_json::json!({
            "ytdlp": ytdlp,
            "ffmpeg": ffmpeg,
            "installedAt": chrono::Utc::now().format("%Y-%m-%dT%H:%M:%S%.3fZ").to_string(),
        });
        let _ = std::fs::write(
            self.engines_dir.join("version.json"),
            serde_json::to_string_pretty(&json).unwrap_or_default(),
        );
    }

    /// 按源列表依次尝试下载：失败或停滞自动切换下一个源；用户取消立即中止
    fn download_with_fallback(&self, urls: &[&str], dest: &Path, label: &str) -> Result<(), VideoErr> {
        let mut errors: Vec<String> = Vec::new();
        for (i, url) in urls.iter().enumerate() {
            match self.download_to_file(url, dest, label) {
                Ok(()) => return Ok(()),
                Err(e) => {
                    // 用户主动取消（或链接非法）：不再尝试下一个源
                    if matches!(e, VideoErr::Validation(_)) {
                        return Err(e);
                    }
                    errors.push(e.message().to_string());
                    if i + 1 < urls.len() {
                        self.emit(VideoProgress::new("engine").with_message(&format!(
                            "下载源 {}/{} 不可用，正在切换备用源（{}/{}）…",
                            i + 1,
                            urls.len(),
                            i + 2,
                            urls.len()
                        )));
                    }
                }
            }
        }
        Err(VideoErr::Internal(format!(
            "引擎 {label} 下载失败（已尝试 {} 个下载源）：{}。请检查网络后重试",
            urls.len(),
            tail(&errors.join("；"), 200)
        )))
    }

    /// 流式下载文件到目标路径（带进度推送、停滞检测、超时/取消中断；ureq 读超时即停滞判据）
    fn download_to_file(&self, url: &str, dest: &Path, label: &str) -> Result<(), VideoErr> {
        if self.engine_cancel.load(Ordering::SeqCst) {
            return Err(VideoErr::Validation(CANCELLED_MESSAGE.into()));
        }
        let agent = ureq::AgentBuilder::new()
            .timeout_connect(Duration::from_millis(ENGINE_STALL_TIMEOUT_MS))
            .timeout_read(Duration::from_millis(ENGINE_STALL_TIMEOUT_MS))
            .build();
        let start = Instant::now();
        let resp = match agent.get(url).call() {
            Ok(r) => r,
            Err(ureq::Error::Status(code, _)) => {
                return Err(VideoErr::Internal(format!("引擎下载失败（HTTP {code}）：{url}")))
            }
            Err(e) => {
                let msg = e.to_string();
                if msg.contains("timed out") {
                    return Err(VideoErr::Internal(format!("下载源长时间无响应：{url}")));
                }
                return Err(VideoErr::Internal(format!("引擎 {label} 下载失败：{msg}")));
            }
        };
        let total = resp
            .header("content-length")
            .and_then(|s| s.parse::<u64>().ok())
            .filter(|n| *n > 0);
        let mut reader = resp.into_reader();
        let file = std::fs::File::create(dest)
            .map_err(|e| VideoErr::Internal(format!("引擎 {label} 下载失败：{e}")))?;
        let mut writer = std::io::BufWriter::new(file);
        let mut buf = vec![0u8; 64 * 1024];
        let mut received: u64 = 0;
        let mut last_emit = Instant::now()
            .checked_sub(Duration::from_millis(301))
            .unwrap_or_else(Instant::now);
        let outcome: Result<(), VideoErr> = loop {
            if self.engine_cancel.load(Ordering::SeqCst) {
                break Err(VideoErr::Validation(CANCELLED_MESSAGE.into()));
            }
            if start.elapsed() >= Duration::from_millis(ENGINE_TIMEOUT_MS) {
                break Err(VideoErr::Internal(format!("引擎 {label} 下载超时，请检查网络后重试")));
            }
            match reader.read(&mut buf) {
                Ok(0) => break Ok(()),
                Ok(n) => {
                    if let Err(e) = writer.write_all(&buf[..n]) {
                        break Err(VideoErr::Internal(format!("引擎 {label} 下载失败：{e}")));
                    }
                    received += n as u64;
                    let now = Instant::now();
                    if now.duration_since(last_emit) >= Duration::from_millis(300) {
                        last_emit = now;
                        let mb = |x: u64| format!("{:.1}", x as f64 / 1_048_576.0);
                        let message = match total {
                            Some(t) if t > 0 => format!("正在下载引擎 {label}… {}MB / {}MB", mb(received), mb(t)),
                            _ => format!("正在下载引擎 {label}… 已下载 {}MB", mb(received)),
                        };
                        let percent = total
                            .filter(|t| *t > 0)
                            .map(|t| (received as f64 / t as f64 * 100.0).round().min(99.0));
                        self.emit(VideoProgress::new("engine").with_percent(percent).with_message(&message));
                    }
                }
                Err(e) => {
                    if self.engine_cancel.load(Ordering::SeqCst) {
                        break Err(VideoErr::Validation(CANCELLED_MESSAGE.into()));
                    }
                    if e.kind() == std::io::ErrorKind::TimedOut {
                        break Err(VideoErr::Internal(format!("下载源长时间无响应：{url}")));
                    }
                    break Err(VideoErr::Internal(format!("引擎 {label} 下载失败：{e}")));
                }
            }
        };
        match outcome {
            Ok(()) => {
                if let Err(e) = writer.flush() {
                    let _ = std::fs::remove_file(dest);
                    return Err(VideoErr::Internal(format!("引擎 {label} 下载失败：{e}")));
                }
                self.emit(
                    VideoProgress::new("engine")
                        .with_percent(Some(100.0))
                        .with_message(&format!("引擎 {label} 下载完成")),
                );
                Ok(())
            }
            Err(e) => {
                let _ = std::fs::remove_file(dest);
                Err(e)
            }
        }
    }

    // ---- 子进程任务 ----

    /// 启动子进程任务：逐行回调 stdout（进度解析用），收集输出，支持超时与取消。
    /// 取消退出路径（Electron 同口径三条）：①取消标志置位即走取消路径（杀进程 + taskkill 整树）；
    /// ②宽限 3s 内子进程未退也强制结束任务（不等继承管道释放）；③令牌级判定——旧取消不误伤新任务。
    fn run_task(
        &self,
        bin: &str,
        args: &[&str],
        on_line: Option<LineCb>,
        timeout_ms: Option<u64>,
    ) -> Result<TaskOutput, VideoErr> {
        let mut cmd = Command::new(bin);
        cmd.args(args).stdin(Stdio::null()).stdout(Stdio::piped()).stderr(Stdio::piped());
        #[cfg(windows)]
        {
            use std::os::windows::process::CommandExt;
            cmd.creation_flags(0x08000000);
        }
        let mut child = cmd
            .spawn()
            .map_err(|e| VideoErr::Internal(format!("无法启动 {bin}：{e}")))?;
        let pid = child.id();

        // 令牌登记（新任务换新标志——旧取消只触达登记时的那个任务）
        let cancel_flag = Arc::new(AtomicBool::new(false));
        *self.task.lock().unwrap() = Some(cancel_flag.clone());

        let stdout_acc = Arc::new(Mutex::new(String::new()));
        let stderr_acc = Arc::new(Mutex::new(String::new()));
        let stdout_done = Arc::new(AtomicBool::new(false));
        let stderr_done = Arc::new(AtomicBool::new(false));
        if let Some(out) = child.stdout.take() {
            let acc = stdout_acc.clone();
            let done = stdout_done.clone();
            std::thread::spawn(move || {
                for line in std::io::BufReader::new(out).lines() {
                    let line = match line {
                        Ok(l) => l,
                        Err(_) => break,
                    };
                    let line = line.trim_end_matches('\r').to_string();
                    {
                        let mut guard = acc.lock().unwrap();
                        if guard.len() < STDOUT_CAP {
                            guard.push_str(&line);
                            guard.push('\n');
                        }
                    }
                    if !line.is_empty() {
                        if let Some(f) = &on_line {
                            f(&line);
                        }
                    }
                }
                done.store(true, Ordering::SeqCst);
            });
        } else {
            stdout_done.store(true, Ordering::SeqCst);
        }
        if let Some(err) = child.stderr.take() {
            let acc = stderr_acc.clone();
            let done = stderr_done.clone();
            std::thread::spawn(move || {
                for line in std::io::BufReader::new(err).lines() {
                    let line = match line {
                        Ok(l) => l,
                        Err(_) => break,
                    };
                    let mut guard = acc.lock().unwrap();
                    if guard.len() < STDERR_CAP {
                        guard.push_str(&line);
                        guard.push('\n');
                    } else {
                        let skip = guard.chars().count() - STDERR_KEEP;
                        let kept: String = guard.chars().skip(skip).collect();
                        *guard = format!("{kept}{line}\n");
                    }
                }
                done.store(true, Ordering::SeqCst);
            });
        } else {
            stderr_done.store(true, Ordering::SeqCst);
        }

        let start = Instant::now();
        loop {
            if cancel_flag.load(Ordering::SeqCst) {
                let _ = child.kill();
                kill_tree_async(pid);
                let grace = Instant::now() + Duration::from_millis(CANCEL_EXIT_GRACE_MS);
                while Instant::now() < grace {
                    if child.try_wait().ok().flatten().is_some() {
                        break;
                    }
                    std::thread::sleep(Duration::from_millis(100));
                }
                self.deregister(&cancel_flag);
                return Err(VideoErr::Validation(CANCELLED_MESSAGE.into()));
            }
            match child.try_wait() {
                Ok(Some(status)) => {
                    // 读线程收尾宽限（EOF 竞态——正常退出管道即关，500ms 内必完成；
                    // 孤儿握管道时 best-effort 放弃，与「close 永不触发」同口径兜底）
                    let deadline = Instant::now() + Duration::from_millis(READER_GRACE_MS);
                    while Instant::now() < deadline {
                        if stdout_done.load(Ordering::SeqCst) && stderr_done.load(Ordering::SeqCst) {
                            break;
                        }
                        std::thread::sleep(Duration::from_millis(10));
                    }
                    self.deregister(&cancel_flag);
                    return Ok(TaskOutput {
                        code: status.code().unwrap_or(-1),
                        stdout: stdout_acc.lock().unwrap().clone(),
                        stderr: stderr_acc.lock().unwrap().clone(),
                    });
                }
                Ok(None) => {}
                Err(e) => {
                    self.deregister(&cancel_flag);
                    return Err(VideoErr::Internal(format!("无法运行 {bin}：{e}")));
                }
            }
            if let Some(t) = timeout_ms {
                if start.elapsed() >= Duration::from_millis(t) {
                    let _ = child.kill();
                }
            }
            std::thread::sleep(Duration::from_millis(100));
        }
    }

    fn deregister(&self, flag: &Arc<AtomicBool>) {
        let mut slot = self.task.lock().unwrap();
        if slot.as_ref().is_some_and(|f| Arc::ptr_eq(f, flag)) {
            *slot = None;
        }
    }

    // ---- 抖音/cookie 注入面 ----

    fn resolve_cookie_path(&self) -> Option<String> {
        let provider = self.cookie_provider.as_ref()?;
        provider() // provider 内部失败/超时一律返回 None（交降级）
    }

    /// 取抖音解析结果（命中缓存直接用；否则经注入 resolver 加载，验证码时推送提示）
    fn resolve_douyin_cached(&self, url: &str, resolver: &DouyinResolver) -> Result<Option<DouyinResolved>, VideoErr> {
        {
            let cache = self.douyin_cache.lock().unwrap();
            if let Some((_, d, ts)) = cache.iter().find(|(u, _, _)| u == url) {
                if ts.elapsed() < DOUYIN_CACHE_TTL {
                    return Ok(Some(d.clone()));
                }
            }
        }
        let emit = self.emit.clone();
        let on_captcha = move || {
            emit(VideoProgress::new("parse").with_message("抖音需要完成安全验证，请在弹出的窗口中完成验证…"));
        };
        let d = resolver(url, &on_captcha);
        if let Some(d) = &d {
            let mut cache = self.douyin_cache.lock().unwrap();
            cache.retain(|(u, _, _)| u != url);
            cache.push((url.to_string(), d.clone(), Instant::now()));
        }
        Ok(d)
    }

    // ---- 解析 / 下载 ----

    /// 解析视频链接元数据（首次调用会自动准备引擎）。
    /// 抖音：优先自写解析（隐窗抓页面 detail，绕签名/TLS）；失败回退 yt-dlp + cookie 引导。
    pub fn parse_video(&self, raw: &str) -> Result<VideoInfo, VideoErr> {
        let url = normalize_douyin_url(&validate_http_url(raw).map_err(VideoErr::Validation)?);
        self.ensure_engines()?;
        self.emit(VideoProgress::new("parse").with_message("正在解析视频信息…"));
        if is_douyin_url(&url) {
            if let Some(resolver) = self.douyin_resolver.clone() {
                if let Some(d) = self.resolve_douyin_cached(&url, &resolver)? {
                    return Ok(VideoInfo {
                        url: url.clone(),
                        title: d.title,
                        uploader: d.author,
                        duration_seconds: d.duration_seconds,
                        upload_date: d.upload_date,
                        description: d.description,
                        webpage_url: Some(d.webpage_url),
                    });
                }
            }
        }
        // 抖音回退路径的 cookie 门槛：有隐窗导出路径则透传 --cookies（非抖音不开隐窗）
        let cookie_path = if is_douyin_url(&url) { self.resolve_cookie_path() } else { None };
        let mut args: Vec<String> = vec!["-J".into(), "--no-playlist".into(), "--no-warnings".into(), "--socket-timeout".into(), "20".into()];
        if let Some(c) = cookie_path {
            args.push("--cookies".into());
            args.push(c);
        }
        args.push(url.clone());
        let arg_refs: Vec<&str> = args.iter().map(|s| s.as_str()).collect();
        let res = self.run_task(&self.ytdlp_exe().to_string_lossy(), &arg_refs, None, Some(PARSE_TIMEOUT_MS))?;
        if res.code != 0 {
            // 常见失败原因转成用户能看懂的中文（yt-dlp 原始报错为英文；映射单点 map_video_error）
            let detail = if !res.stderr.is_empty() { res.stderr.clone() } else { res.stdout.clone() };
            let detail = tail(&detail, 300);
            let friendly = map_video_error(&detail).unwrap_or(&detail);
            return Err(VideoErr::Validation(format!("视频解析失败：{friendly}")));
        }
        let info: serde_json::Value = serde_json::from_str(&res.stdout)
            .map_err(|_| VideoErr::Validation("视频解析失败：无法读取站点返回的数据".into()))?;
        Ok(VideoInfo {
            url: url.clone(),
            title: str_key(&info, "title")
                .or_else(|| str_key(&info, "fulltitle"))
                .unwrap_or_else(|| url.clone()),
            uploader: str_key(&info, "uploader")
                .or_else(|| str_key(&info, "channel"))
                .or_else(|| str_key(&info, "uploader_id")),
            duration_seconds: info.get("duration").and_then(|v| v.as_f64()).filter(|x| x.is_finite()).map(|x| x as u64),
            upload_date: format_upload_date(info.get("upload_date").and_then(|v| v.as_str())),
            description: str_key(&info, "description"),
            webpage_url: str_key(&info, "webpage_url").or(Some(url)),
        })
    }

    /// 视频/音频下载共用编排：临时目录 → 执行 yt-dlp（进度行实时转发渲染层）→ 找成品。
    /// 失败/取消时清理临时目录（带短暂重试），清理失败不掩盖原始结果。
    fn download_media(&self, opts: MediaOpts) -> Result<String, VideoErr> {
        let url = normalize_douyin_url(&opts.url);
        let temp_dir = mkdtemp(opts.temp_prefix);
        self.emit(VideoProgress::new("download").with_message(opts.start_message));
        // 抖音回退路径的 cookie 门槛：有隐窗导出路径则透传 --cookies（非抖音不开隐窗）
        let cookie_path = if opts.cookies { self.resolve_cookie_path() } else { None };
        let mut args: Vec<String> = vec!["--no-playlist".into(), "--no-warnings".into()];
        if let Some(c) = cookie_path {
            args.push("--cookies".into());
            args.push(c);
        }
        // --progress 必须显式传：非 TTY（应用内 spawn）下 yt-dlp 默认不输出进度行，
        // 进度条会整个下载过程冻结在「开始下载…」，看起来像卡死
        args.push("--progress".into());
        args.push("--socket-timeout".into());
        args.push("30".into());
        args.push("--newline".into());
        args.push("--ffmpeg-location".into());
        args.push(self.ffmpeg_dir().to_string_lossy().to_string());
        args.extend(opts.args.iter().cloned());
        args.push("--no-part".into());
        args.push("-o".into());
        args.push(temp_dir.join("download.%(ext)s").to_string_lossy().to_string());
        args.push("--print".into());
        args.push("after_move:filepath".into());
        args.push(url.clone());

        let printed: Arc<Mutex<Vec<String>>> = Arc::new(Mutex::new(Vec::new()));
        let errors: Arc<Mutex<Vec<String>>> = Arc::new(Mutex::new(Vec::new()));
        let emit = self.emit.clone();
        let printed_cb = printed.clone();
        let errors_cb = errors.clone();
        let on_line: LineCb = Arc::new(move |line: &str| {
            let trimmed = line.trim();
            if is_printed_path(trimmed) {
                printed_cb.lock().unwrap().push(trimmed.to_string());
                return;
            }
            if let Some(msg) = error_line_message(trimmed) {
                errors_cb.lock().unwrap().push(msg);
                return;
            }
            if let Some(upd) = parse_yt_dlp_line(line) {
                emit(VideoProgress {
                    phase: upd.phase.to_string(),
                    percent: upd.percent,
                    speed: upd.speed,
                    eta: upd.eta,
                    message: upd.message,
                });
            }
        });
        let arg_refs: Vec<&str> = args.iter().map(|s| s.as_str()).collect();
        let res = match self.run_task(&self.ytdlp_exe().to_string_lossy(), &arg_refs, Some(on_line), None) {
            Ok(r) => r,
            Err(e) => {
                let _ = remove_dir_all_retry(&temp_dir);
                return Err(e);
            }
        };
        if res.code != 0 {
            // 下载期失败同样走中文映射单点（uiux §2.2：风控/签名过期等下载期复现分支）
            let raw = errors.lock().unwrap().first().cloned().unwrap_or_else(|| tail(&res.stderr, 300));
            let _ = remove_dir_all_retry(&temp_dir);
            return Err(VideoErr::Internal(format!(
                "{}：{}",
                opts.fail_label,
                map_video_error(&raw).unwrap_or(&raw)
            )));
        }
        let final_path = {
            let printed = printed.lock().unwrap().clone();
            printed
                .into_iter()
                .rev()
                .map(PathBuf::from)
                .find(|p| p.to_string_lossy().to_lowercase().ends_with(opts.final_ext))
                .or_else(|| find_first_by_ext(&temp_dir, opts.final_ext))
        };
        match final_path {
            Some(p) => Ok(p.to_string_lossy().to_string()),
            None => {
                let _ = remove_dir_all_retry(&temp_dir);
                Err(VideoErr::Internal(format!("{}：未找到输出文件", opts.fail_label)))
            }
        }
    }

    /// 下载视频并合并为 MP4，落在系统临时目录（成品复制入库与清理由调用方负责）。
    pub fn download_video(&self, raw: &str) -> Result<String, VideoErr> {
        let url = normalize_douyin_url(&validate_http_url(raw).map_err(VideoErr::Validation)?);
        self.ensure_engines()?;
        // 抖音：自写解析取 play_addr 无水印直链 → yt-dlp generic + Referer 下载（复用进度/取消/临时目录）
        if is_douyin_url(&url) {
            if let Some(resolver) = self.douyin_resolver.clone() {
                self.emit(VideoProgress::new("parse").with_message("正在解析视频信息…"));
                if let Some(d) = self.resolve_douyin_cached(&url, &resolver)? {
                    if !d.play_urls.is_empty() {
                        return self.download_media(MediaOpts {
                            url: d.play_urls[0].clone(),
                            args: vec!["--referer".into(), DOUYIN_REFERER.into()],
                            temp_prefix: "kb-video-",
                            start_message: "开始下载视频…",
                            fail_label: "视频下载失败",
                            final_ext: ".mp4",
                            cookies: false,
                        });
                    }
                }
            }
            // 回退：yt-dlp + cookie 引导（含未注入 resolver 的场景）
            return self.download_media(MediaOpts {
                url,
                args: vec!["-f".into(), FORMAT_SPEC.into(), "--merge-output-format".into(), "mp4".into()],
                temp_prefix: "kb-video-",
                start_message: "开始下载视频…",
                fail_label: "视频下载失败",
                final_ext: ".mp4",
                cookies: true,
            });
        }
        self.download_media(MediaOpts {
            url,
            args: vec!["-f".into(), FORMAT_SPEC.into(), "--merge-output-format".into(), "mp4".into()],
            temp_prefix: "kb-video-",
            start_message: "开始下载视频…",
            fail_label: "视频下载失败",
            final_ext: ".mp4",
            cookies: false,
        })
    }

    /// 下载链接音频并提取为 MP3（音乐条目），落在系统临时目录。
    pub fn download_audio(&self, raw: &str) -> Result<String, VideoErr> {
        let url = validate_http_url(raw).map_err(VideoErr::Validation)?;
        self.ensure_engines()?;
        self.download_media(MediaOpts {
            url,
            args: vec!["-f".into(), "bestaudio/best".into(), "-x".into(), "--audio-format".into(), "mp3".into(), "--audio-quality".into(), "0".into()],
            temp_prefix: "kb-audio-",
            start_message: "开始下载音频…",
            fail_label: "音频下载失败",
            final_ext: ".mp3",
            cookies: false,
        })
    }
}

/// download_media 参数束
struct MediaOpts {
    url: String,
    /// yt-dlp 格式与输出参数（不含 URL 与 --ffmpeg-location，由 download_media 统一拼接）
    args: Vec<String>,
    /// 临时目录前缀（kb-video- / kb-audio-）
    temp_prefix: &'static str,
    /// 下载开始时的进度消息
    start_message: &'static str,
    /// 失败信息前缀（「视频下载失败」/「音频下载失败」）
    fail_label: &'static str,
    /// 成品扩展名（.mp4 / .mp3）
    final_ext: &'static str,
    /// 是否启用 cookie 引导（仅抖音回退路径为 true；非抖音不开隐窗）
    cookies: bool,
}

// ---- 文件系统辅助 ----

/// 从 yt-dlp -J JSON 中安全取字符串字段（trim 后非空才算）
fn str_key(info: &serde_json::Value, key: &str) -> Option<String> {
    info.get(key)?
        .as_str()
        .map(|s| s.trim())
        .filter(|s| !s.is_empty())
        .map(|s| s.to_string())
}

/// mkdtemp 等价（前缀 + pid + 纳秒 + 尝试序号；create_dir_all 竞态重试）
pub(crate) fn mkdtemp(prefix: &str) -> PathBuf {
    static ATTEMPT: AtomicUsize = AtomicUsize::new(0);
    let nanos = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.subsec_nanos())
        .unwrap_or(0);
    for _ in 0..64 {
        let seq = ATTEMPT.fetch_add(1, Ordering::SeqCst);
        let dir = std::env::temp_dir().join(format!("{prefix}{}-{nanos}-{seq}", std::process::id()));
        if std::fs::create_dir_all(&dir).is_ok() {
            return dir;
        }
    }
    std::env::temp_dir().join(format!("{prefix}{nanos}"))
}

/// 递归查找文件（限深 4，防御异常目录树；文件名大小写不敏感）
fn find_file(dir: &Path, name: &str, depth: u32) -> Option<PathBuf> {
    if depth > 4 {
        return None;
    }
    let entries = std::fs::read_dir(dir).ok()?;
    let target = name.to_lowercase();
    let mut subdirs = Vec::new();
    for entry in entries.flatten() {
        let path = entry.path();
        if entry.file_name().to_string_lossy().to_lowercase() == target && path.is_file() {
            return Some(path);
        }
        if path.is_dir() {
            subdirs.push(path);
        }
    }
    for d in subdirs {
        if let Some(f) = find_file(&d, name, depth + 1) {
            return Some(f);
        }
    }
    None
}

/// 在目录中找第一个指定扩展名的文件（下载成品兜底识别）
fn find_first_by_ext(dir: &Path, ext: &str) -> Option<PathBuf> {
    let entries = std::fs::read_dir(dir).ok()?;
    for entry in entries.flatten() {
        let path = entry.path();
        if entry.file_name().to_string_lossy().to_lowercase().ends_with(ext) {
            return Some(path);
        }
    }
    None
}

/// 递归删除目录，带短暂重试：子进程可能还握着其中的文件句柄（Windows EBUSY/EPERM）。
/// 窗口用尽仍失败则放弃——调用方不得因此改变本次结果。
fn remove_dir_all_retry(dir: &Path) -> Result<(), ()> {
    let deadline = Instant::now() + Duration::from_millis(CLEANUP_RETRY_MS);
    loop {
        match std::fs::remove_dir_all(dir) {
            Ok(()) => return Ok(()),
            Err(_) => {
                if Instant::now() >= deadline {
                    return Err(());
                }
                std::thread::sleep(Duration::from_millis(CLEANUP_RETRY_INTERVAL_MS));
            }
        }
    }
}

/// 按 PID 整树终止（taskkill /T /F；只按 PID 操作，绝不按映像名称）。
/// exit 128（进程不存在）等失败均 best-effort——上层宽限期已保证任务结束。
fn kill_tree_async(pid: u32) {
    std::thread::spawn(move || {
        let mut cmd = Command::new("taskkill");
        cmd.args(["/PID", &pid.to_string(), "/T", "/F"])
            .stdout(Stdio::null())
            .stderr(Stdio::null());
        #[cfg(windows)]
        {
            use std::os::windows::process::CommandExt;
            cmd.creation_flags(0x08000000);
        }
        let _ = cmd.status();
    });
}

#[cfg(test)]
mod tests {
    #![allow(non_snake_case)]
    use super::*;

    fn test_fetcher() -> Arc<VideoFetcher> {
        Arc::new(VideoFetcher::new(
            PathBuf::from("unused-engines"),
            Arc::new(|_p: VideoProgress| {}),
            None,
            None,
        ))
    }

    /// 挂起子进程：cmd /C ping -n 30 127.0.0.1（约 29s 不退出，stdout 保持打开；
    /// 目标主机必填——无主机 ping 立即报「必须指定 IP 地址」退出，测不到挂起路径）
    const HANG_BIN: &str = "cmd";
    const HANG_ARGS: [&str; 5] = ["/C", "ping", "-n", "30", "127.0.0.1"];

    #[test]
    fn 无任务时cancel静默() {
        let f = test_fetcher();
        f.cancel();
        f.cancel();
    }

    #[test]
    fn 取消后任务以已取消结束() {
        let f = test_fetcher();
        let fh = f.clone();
        let (tx, rx) = std::sync::mpsc::channel();
        std::thread::spawn(move || {
            let r = fh.run_task(HANG_BIN, &HANG_ARGS, None, None);
            let _ = tx.send(r.map(|o| o.code).err());
        });
        std::thread::sleep(Duration::from_millis(400));
        f.cancel();
        let outcome = rx.recv_timeout(Duration::from_secs(10)).expect("任务应在宽限期内结束");
        let err = outcome.expect("挂起任务被取消后应为 Err");
        assert_eq!(err.message(), CANCELLED_MESSAGE);
        assert_eq!(err.code(), "VALIDATION");
    }

    #[test]
    fn 令牌级取消_旧取消不误伤新任务() {
        let f = test_fetcher();
        // 第一个任务：取消 → 已取消
        let fh1 = f.clone();
        let (tx1, rx1) = std::sync::mpsc::channel();
        std::thread::spawn(move || {
            let r = fh1.run_task(HANG_BIN, &HANG_ARGS, None, None);
            let _ = tx1.send(r.err().map(|e| e.message().to_string()));
        });
        std::thread::sleep(Duration::from_millis(400));
        f.cancel();
        assert_eq!(rx1.recv_timeout(Duration::from_secs(10)).ok().flatten().as_deref(), Some(CANCELLED_MESSAGE));

        // 第二个任务：上一次取消的标记不得误伤——0.6s 内应保持挂起
        let fh2 = f.clone();
        let (tx2, rx2) = std::sync::mpsc::channel();
        std::thread::spawn(move || {
            let r = fh2.run_task(HANG_BIN, &HANG_ARGS, None, None);
            let _ = tx2.send(r.err().map(|e| e.message().to_string()));
        });
        std::thread::sleep(Duration::from_millis(600));
        assert!(rx2.recv_timeout(Duration::from_millis(100)).is_err(), "新任务不应被旧取消立即终止");
        // 收尾：取消第二个任务，避免残留
        f.cancel();
        assert_eq!(rx2.recv_timeout(Duration::from_secs(10)).ok().flatten().as_deref(), Some(CANCELLED_MESSAGE));
    }

    #[test]
    fn 正常任务输出收集() {
        let f = test_fetcher();
        // echo 一行 → stdout 收集 + code 0
        let out = f.run_task("cmd", &["/C", "echo", "hello-video"], None, Some(8_000)).expect("echo 应成功");
        assert_eq!(out.code, 0);
        assert!(out.stdout.contains("hello-video"), "stdout={}", out.stdout);
    }
}