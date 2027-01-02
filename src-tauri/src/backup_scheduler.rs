//! BackupScheduler：定时备份调度器（阶段 4 批 4，移植 Electron src/main/backup-scheduler.ts）。
//! main 层系统能力（定时器/进程态；core 保持纯域零 Tauri，架构边界纪律）。
//!
//! 机制摘要：
//! - 定时器：30s tick + 注册后立即首查一次（应用启动于计划时刻之后当次补齐）；tick 内判定全内存
//!   （config 内存态 + prefs），策略未启用时零 IO 开销；stop() 停线程（应用退出清理面）。
//! - 计划到期判定 = 截止时刻制（日界/周界越过即到期，非定点时刻制）：daily 到期 ⟺ lastAt 无记录
//!   或本地日期(lastAt) < 本地日期(now)；weekly 到期 ⟺ lastAt < 本周一 00:00。锚点 = prefs.lastBackupAt。
//! - 执行前三道门：门1 备份任务占用（BackupService is_busy）/ 门2 写任务占用（bulk 运行态——后续批扩
//!   sync/import）/ 门3 编辑活跃信号（.kbmeta/history 快照文件名 ts 距今 <60s）；避让 = 推迟至下一
//!   tick + 一次性披露（周期键去重防 30s 刷屏）。
//! - 执行：过三门后调 backup.start({ dir }, ctx)——与手动备份同一路径；自动来源判别 = 终态 message
//!   自带「自动备份」前缀；重试 = 失败按周期键入内存失败集（同周期不重试、下次计划自动重试）。
//! - 保留 N 代滚动淘汰：成功终态后且 retention 存在——命名式匹配 + manifest 身份门禁 + 字典序保留最近 N。
//!
//! 可测试性：时钟以系统本地时钟为准（截止时刻制 = 用户本机本地时钟）；deps 全注入（lib.rs 组装层
//! 以闭包装配，rebuildVault 后不持陈旧引用）。

use std::collections::HashSet;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::mpsc;
use std::sync::Arc;

use serde::Serialize;

use kb_core::backup::{is_backup_dir_valid, BackupRunContext, BackupService};
use kb_core::error::CoreError;

/// tick 间隔（毫秒）：30s
const TICK_MS: u64 = 30_000;
/// 编辑活跃窗口（毫秒）：history 快照 ts 距今 < 60s 判定用户近一分钟内有保存动作（门3）
const EDIT_ACTIVE_WINDOW_MS: i64 = 60_000;
/// 备份目录产物命名后缀（与 kb-core backup 常量同口径）
const BACKUP_DIR_SUFFIX: &str = "-backup";
/// 备份清单文件名
const BACKUP_MANIFEST_FILE: &str = "backup-manifest.json";

// ---- IPC 推送载荷（backup-progress 频道；与 Electron BackupProgressEvent 对齐）----

/// backup-progress 推送载荷（phase=running/done/cancelled/error；result 为终态结果透传）
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BackupProgressRust {
    pub phase: &'static str,
    pub done: u64,
    pub total: u64,
    pub bytes_copied: u64,
    pub title: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub result: Option<serde_json::Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub message: Option<String>,
}

// ---- 调度器依赖（lib.rs 组装层闭包注入）----

/// 备份调度配置视图（config.backup 切片 + kbRoot 由 get_config 一并返回）
#[derive(Debug, Clone)]
pub struct BackupScheduleView {
    pub enabled: bool,
    pub frequency: String, // "daily" | "weekly"
    pub retention: Option<u32>,
    pub dir: String,
}

/// 调度器依赖（全闭包注入，测试以替身约束）
pub struct BackupSchedulerDeps {
    /// 读取当前备份配置 + kbRoot（lib.rs 以 AppState 闭包装配——rebuildVault 后不持陈旧引用）
    pub get_config: Arc<dyn Fn() -> (Option<BackupScheduleView>, String) + Send + Sync>,
    /// 读取 prefs.lastBackupAt（到期判定锚点——单一事实源）
    pub get_last_backup_at: Arc<dyn Fn() -> Option<String> + Send + Sync>,
    /// 备份服务获取器（start 同路径复用 + is_busy 门1 查询；getter 口径——rebuildVault 后不持陈旧引用）
    pub get_backup: Arc<dyn Fn() -> Arc<BackupService> + Send + Sync>,
    /// 写任务占用（门2：bulk.is_busy——后续批扩 sync/import）
    pub is_write_task_busy: Arc<dyn Fn() -> bool + Send + Sync>,
    /// 披露广播（backup-progress 推送）
    pub broadcast: Arc<dyn Fn(BackupProgressRust) + Send + Sync>,
}

// ---- 调度器 ----

pub struct BackupScheduler {
    // Mutex 包裹：mpsc::Sender 仅 Send 非 Sync，Mutex<Sender> 满足 Tauri manage 的 Send+Sync 要求
    stop_tx: std::sync::Mutex<mpsc::Sender<()>>,
}

impl BackupScheduler {
    /// 启动：派生后台线程，立即首查一次 + 每 30s tick（幂等由调用方保证——setup 单次调用）
    pub fn start(deps: BackupSchedulerDeps) -> Self {
        let (tx, rx) = mpsc::channel();
        std::thread::Builder::new()
            .name("backup-scheduler".into())
            .spawn(move || scheduler_loop(deps, rx))
            .expect("backup-scheduler 线程启动失败");
        Self { stop_tx: std::sync::Mutex::new(tx) }
    }

    /// 停止：通知线程退出（应用退出清理面——与 MCP 停止 / bulk dispose 并列）；幂等
    pub fn stop(&self) {
        if let Ok(tx) = self.stop_tx.lock() {
            let _ = tx.send(());
        }
    }
}

fn scheduler_loop(deps: BackupSchedulerDeps, rx: mpsc::Receiver<()>) {
    // 避让/提示一次性披露集（周期键+判定 id 复合——每 occurrence 一次防 30s 刷屏）
    let mut disclosed: HashSet<String> = HashSet::new();
    // 内存失败集（周期键——同周期不重试、下次计划自动重试；重启清空 = 重启即再试）
    let mut failed_periods: HashSet<String> = HashSet::new();
    loop {
        handle_due(&deps, &mut disclosed, &mut failed_periods);
        match rx.recv_timeout(std::time::Duration::from_millis(TICK_MS)) {
            Ok(_) => break,
            Err(mpsc::RecvTimeoutError::Disconnected) => break,
            Err(mpsc::RecvTimeoutError::Timeout) => continue,
        }
    }
}

/// 单次判定（首查与每 tick 同路径）：策略未启用零 IO 跳过 → 失败集 → 到期 → 执行闸 → 三门 → 执行
fn handle_due(
    deps: &BackupSchedulerDeps,
    disclosed: &mut HashSet<String>,
    failed_periods: &mut HashSet<String>,
) {
    let (cfg, kb_root) = (deps.get_config)();
    let cfg = match cfg {
        Some(c) => c,
        None => return,
    };
    // 首行判定全内存（enabled 严格 true / frequency / dir 缺一即跳过零 IO）
    if !cfg.enabled || cfg.frequency.is_empty() || cfg.dir.is_empty() {
        return;
    }
    let now_ms = now_ms();
    let period_key = period_key_of(&cfg.frequency, now_ms);
    if failed_periods.contains(&period_key) {
        return; // 同周期不重试（下次计划时刻自动重试）
    }
    // 截止时刻制到期判定（锚点 = prefs.lastBackupAt；非法时间串防御视为从未备份——保守补齐）
    let last_at = (deps.get_last_backup_at)();
    if !is_due(&cfg.frequency, last_at.as_deref(), now_ms) {
        return;
    }
    // 执行期 dir 复核（第二闸——kbRoot 可经配置切换，每次以当前值重跑同一校验；周期键去重披露）
    if !is_backup_dir_valid(&kb_root, &cfg.dir) {
        disclose_once(deps, disclosed, &format!("dir:{period_key}"), "备份目录已位于知识库内或不可用，请重新设置");
        return;
    }
    // 三道门（占用避让——推迟至下一 tick；披露一次性去重）
    if (deps.get_backup)().is_busy() {
        disclose_once(deps, disclosed, &format!("gate1:{period_key}"), "手动备份进行中，自动备份已推迟");
        return;
    }
    if (deps.is_write_task_busy)() {
        disclose_once(deps, disclosed, &format!("gate2:{period_key}"), "知识库正在执行批量任务，自动备份已推迟");
        return;
    }
    if is_edit_active(&kb_root) {
        disclose_once(deps, disclosed, &format!("gate3:{period_key}"), "知识库正在编辑中，自动备份已推迟");
        return;
    }
    run_backup(deps, &cfg.dir, &period_key, cfg.retention, failed_periods);
}

/// 到期判定（截止时刻制；lastAt 无记录即到期 = 启动补齐语义；非法时间串防御视为无备份）
fn is_due(frequency: &str, last_at: Option<&str>, now_ms: i64) -> bool {
    let last_str = match last_at {
        Some(s) => s,
        None => return true,
    };
    let last_ms = match chrono::DateTime::parse_from_rfc3339(last_str) {
        Ok(d) => d.timestamp_millis(),
        Err(_) => return true, // 非法时间串防御：视为无备份记录（保守补齐）
    };
    if frequency == "daily" {
        match (day_start_ms(last_ms), day_start_ms(now_ms)) {
            (Some(l), Some(n)) => l < n, // 本地日历日界越过即到期
            _ => true,
        }
    } else {
        match week_start_ms(now_ms) {
            Some(w) => last_ms < w, // 本周一 00:00 周界越过即到期
            None => true,
        }
    }
}

/// 编辑活跃信号（门3——history 快照文件名 ts 距今 <60s；目录缺失/不可读 → 无信号）
fn is_edit_active(kb_root: &str) -> bool {
    let history_dir = Path::new(kb_root).join(".kbmeta").join("history");
    let note_dirs = match fs::read_dir(&history_dir) {
        Ok(e) => e,
        Err(_) => return false,
    };
    let now = now_ms();
    for entry in note_dirs.flatten() {
        let path = entry.path();
        if !path.is_dir() {
            continue;
        }
        let files = match fs::read_dir(&path) {
            Ok(e) => e,
            Err(_) => continue, // 单目录不可读跳过（有界扫描）
        };
        for f in files.flatten() {
            let name = f.file_name().to_string_lossy().to_string();
            if let Some(head) = snapshot_head(&name) {
                if let Some(ts) = parse_stamp_ms(&head) {
                    if now - ts < EDIT_ACTIVE_WINDOW_MS {
                        return true;
                    }
                }
            }
        }
    }
    false
}

/// 快照文件名解析（`<ts>__<source>.md`，source ∈ auto/manual/bulk/safety）→ ts 部（head）
fn snapshot_head(name: &str) -> Option<String> {
    let stem = name.strip_suffix(".md")?;
    let idx = stem.rfind("__")?;
    let head = &stem[..idx];
    let source = &stem[idx + 2..];
    if matches!(source, "auto" | "manual" | "bulk" | "safety") && !head.is_empty() {
        Some(head.to_string())
    } else {
        None
    }
}

/// 快照文件名 ts 部宽提取 → 本地毫秒；不可解析返回 None（无信号）。
/// 口径：取 __ 前段剔分隔符留数字——17 位数字（yyyyMMddHHmmssSSS）取前 17；不足 14 位视为不可解析。
fn parse_stamp_ms(head: &str) -> Option<i64> {
    let digits: String = head.chars().filter(|c| c.is_ascii_digit()).collect();
    if digits.len() < 14 {
        return None;
    }
    let core: String = digits.chars().take(17).collect();
    let year: i32 = core.get(0..4)?.parse().ok()?;
    let month: u32 = core.get(4..6)?.parse().ok()?;
    let day: u32 = core.get(6..8)?.parse().ok()?;
    let hour: u32 = core.get(8..10)?.parse().ok()?;
    let minute: u32 = core.get(10..12)?.parse().ok()?;
    let second: u32 = core.get(12..14)?.parse().ok()?;
    let ms: u32 = if core.len() >= 17 {
        core.get(14..17).and_then(|s| s.parse().ok()).unwrap_or(0)
    } else {
        0
    };
    let naive = chrono::NaiveDate::from_ymd_opt(year, month, day)?.and_hms_milli_opt(hour, minute, second, ms)?;
    naive.and_local_timezone(chrono::Local).single().map(|d| d.timestamp_millis())
}

/// 一次性披露（周期键去重——每 occurrence 一次防 30s 刷屏；相位 running：避让/提示类非终态）
fn disclose_once(deps: &BackupSchedulerDeps, disclosed: &mut HashSet<String>, key: &str, message: &str) {
    if disclosed.contains(key) {
        return;
    }
    disclosed.insert(key.to_string());
    (deps.broadcast)(BackupProgressRust {
        phase: "running",
        done: 0,
        total: 0,
        bytes_copied: 0,
        title: String::new(),
        result: None,
        message: Some(message.to_string()),
    });
}

/// 执行（与手动备份同一路径——busy 锁/manifest/白名单/进度回调全复用）+ 终态披露 + 保留淘汰
fn run_backup(
    deps: &BackupSchedulerDeps,
    dir: &str,
    period_key: &str,
    retention: Option<u32>,
    failed_periods: &mut HashSet<String>,
) {
    let on_progress = {
        let broadcast = deps.broadcast.clone();
        Arc::new(move |done: u64, total: u64, bytes: u64, title: String| {
            broadcast(BackupProgressRust {
                phase: "running",
                done,
                total,
                bytes_copied: bytes,
                title,
                result: None,
                message: None,
            });
        })
    };
    let ctx = BackupRunContext { on_progress };
    match (deps.get_backup)().start(dir, &ctx) {
        Ok(result) => {
            if result.cancelled {
                // 取消终态：如实披露；产物无身份不触保留淘汰
                (deps.broadcast)(BackupProgressRust {
                    phase: "cancelled",
                    done: result.done_count,
                    total: result.total_count,
                    bytes_copied: result.bytes_copied,
                    title: String::new(),
                    result: serde_json::to_value(&result).ok(),
                    message: Some(format!(
                        "自动备份已取消：已复制 {}/{}) 条，产物不完整（无 manifest），请勿当作完整备份",
                        result.done_count, result.total_count
                    )),
                });
                return;
            }
            // 成功终态披露（「自动备份」前缀 = 来源判别，载荷类型零变更）
            let manifest = result.manifest.as_ref();
            let fail_count = manifest.map(|m| m.fail_count).unwrap_or(0);
            let note_count = manifest.map(|m| m.note_count).unwrap_or(0);
            let media_count = manifest.map(|m| m.media_count).unwrap_or(0);
            let bytes_copied = result.bytes_copied;
            let mut message = format!(
                "自动备份完成：笔记 {note_count} · 媒体 {media_count} · {}",
                format_bytes_short(bytes_copied)
            );
            if fail_count > 0 {
                message.push_str(&format!("；失败 {fail_count} 条（详见清单）"));
            }
            (deps.broadcast)(BackupProgressRust {
                phase: "done",
                done: result.done_count,
                total: result.total_count,
                bytes_copied,
                title: String::new(),
                result: serde_json::to_value(&result).ok(),
                message: Some(message),
            });
            // 保留 N 代滚动淘汰（成功终态后且 manifest 已写 = 产物有身份；retention 缺省零淘汰）
            if manifest.is_some() {
                if let Some(ret) = retention {
                    let (_, kb_root) = (deps.get_config)();
                    let vault_name = Path::new(&kb_root)
                        .file_name()
                        .map(|n| n.to_string_lossy().to_string())
                        .unwrap_or_default();
                    apply_retention(deps, dir, &vault_name, ret);
                }
            }
        }
        Err(e) => {
            // 失败分类披露（不静默）+ 周期键入失败集（同周期不重试——下次计划自动重试）
            failed_periods.insert(period_key.to_string());
            (deps.broadcast)(BackupProgressRust {
                phase: "error",
                done: 0,
                total: 0,
                bytes_copied: 0,
                title: String::new(),
                result: None,
                message: Some(classify_backup_failure(&e)),
            });
        }
    }
}

/// 保留 N 代滚动淘汰：命名式 ^<库根名>-backup-<yyyyMMdd-HHmmss>[-序号]$ 匹配 → manifest 身份门禁
/// → 字典序 = 时间序保留最近 N → 其余删除。删除失败 best-effort 不阻断但一次性披露。
fn apply_retention(deps: &BackupSchedulerDeps, dir: &str, vault_name: &str, retention: u32) {
    let dir_path = PathBuf::from(dir);
    let entries = match fs::read_dir(&dir_path) {
        Ok(e) => e,
        Err(_) => return, // 目录不可读：本轮不淘汰（下次计划重跑）
    };
    let mut names: Vec<String> = Vec::new();
    for entry in entries.flatten() {
        let path = entry.path();
        if !path.is_dir() {
            continue;
        }
        let name = entry.file_name().to_string_lossy().to_string();
        if matches_backup_gen(&name, vault_name) {
            names.push(name);
        }
    }
    names.sort(); // 字典序 = 时间序（同秒序号后缀字典序自然成立）
    let mut candidates: Vec<String> = Vec::new();
    let mut anonymous = 0u64;
    for name in &names {
        if has_manifest(&dir_path.join(name)) {
            candidates.push(name.clone());
        } else {
            anonymous += 1;
        }
    }
    if anonymous > 0 {
        (deps.broadcast)(BackupProgressRust {
            phase: "running",
            done: 0,
            total: 0,
            bytes_copied: 0,
            title: String::new(),
            result: None,
            message: Some(format!("自动备份：发现 {anonymous} 个无备份清单的目录，未纳入滚动淘汰（身份不明不删除）")),
        });
    }
    let keep = retention as usize;
    let excess_count = candidates.len().saturating_sub(keep);
    let mut failed = 0u64;
    for name in candidates.iter().take(excess_count) {
        if fs::remove_dir_all(dir_path.join(name)).is_err() {
            failed += 1; // best-effort：不阻断不重试（下次计划重跑）
        }
    }
    if failed > 0 {
        (deps.broadcast)(BackupProgressRust {
            phase: "running",
            done: 0,
            total: 0,
            bytes_copied: 0,
            title: String::new(),
            result: None,
            message: Some("自动备份：部分旧备份未能删除".to_string()),
        });
    }
}

/// 产物目录命名式匹配：^<vault_name>-backup-\d{8}-\d{6}(-\d+)?$（vault_name 含正则特殊字符无碍——字面前缀）
fn matches_backup_gen(name: &str, vault_name: &str) -> bool {
    let prefix = format!("{vault_name}{BACKUP_DIR_SUFFIX}-");
    let rest = match name.strip_prefix(&prefix) {
        Some(r) => r,
        None => return false,
    };
    let parts: Vec<&str> = rest.split('-').collect();
    let is_digits = |s: &str| !s.is_empty() && s.chars().all(|c| c.is_ascii_digit());
    match parts.len() {
        2 => is_digits(parts[0]) && parts[0].len() == 8 && is_digits(parts[1]) && parts[1].len() == 6,
        3 => {
            is_digits(parts[0])
                && parts[0].len() == 8
                && is_digits(parts[1])
                && parts[1].len() == 6
                && is_digits(parts[2])
        }
        _ => false,
    }
}

/// manifest 身份门禁：目录内存在可解析 backup-manifest.json（不存在/不可解析 → false 不删）
fn has_manifest(gen_dir: &Path) -> bool {
    fs::read_to_string(gen_dir.join(BACKUP_MANIFEST_FILE))
        .ok()
        .and_then(|raw| serde_json::from_str::<serde_json::Value>(&raw).ok())
        .is_some()
}

/// 失败分类披露（中文不暴露技术细节；磁盘空间不足 / 备份目录不可写 / 其余 CoreError 中文透传）
fn classify_backup_failure(err: &CoreError) -> String {
    let msg = err.to_string();
    let lower = msg.to_lowercase();
    if lower.contains("os error 112") || lower.contains("no space") || msg.contains("磁盘空间不足") {
        return "自动备份失败：磁盘空间不足".to_string();
    }
    if lower.contains("os error 5")
        || lower.contains("access is denied")
        || msg.contains("拒绝访问")
        || lower.contains("os error 32")
        || lower.contains("being used by another process")
    {
        return "自动备份失败：备份目录不可写".to_string();
    }
    match err {
        CoreError::Io(m) if m.is_empty() => "自动备份失败".to_string(),
        _ => format!("自动备份失败：{msg}"),
    }
}

/// 字节数 → 人类可读（备份终态摘要；ipc-handlers formatBytesShort 同口径）
pub fn format_bytes_short(bytes: u64) -> String {
    if bytes >= 1024 * 1024 {
        format!("{:.1} MB", bytes as f64 / 1024.0 / 1024.0)
    } else if bytes >= 1024 {
        format!("{:.1} KB", bytes as f64 / 1024.0)
    } else {
        format!("{bytes} B")
    }
}

// ---- 时间工具（截止时刻制 = 用户本机本地时钟）----

fn now_ms() -> i64 {
    chrono::Utc::now().timestamp_millis()
}

fn to_local(ms: i64) -> Option<chrono::DateTime<chrono::Local>> {
    chrono::DateTime::from_timestamp_millis(ms).map(|utc| utc.with_timezone(&chrono::Local))
}

/// 本地日界（当日 00:00 本地毫秒）
fn day_start_ms(ms: i64) -> Option<i64> {
    let dt = to_local(ms)?;
    let midnight = dt.date_naive().and_hms_opt(0, 0, 0)?;
    midnight.and_local_timezone(chrono::Local).single().map(|d| d.timestamp_millis())
}

/// 本周一 00:00（本地周界——weekly 到期判定锚；Mon=0..Sun=6 回退至周一）
fn week_start_ms(now_ms: i64) -> Option<i64> {
    use chrono::Datelike;
    let dt = to_local(now_ms)?;
    let since_monday: i64 = match dt.date_naive().weekday() {
        chrono::Weekday::Mon => 0,
        chrono::Weekday::Tue => 1,
        chrono::Weekday::Wed => 2,
        chrono::Weekday::Thu => 3,
        chrono::Weekday::Fri => 4,
        chrono::Weekday::Sat => 5,
        chrono::Weekday::Sun => 6,
    };
    let monday = dt.date_naive() - chrono::Duration::days(since_monday);
    let midnight = monday.and_hms_opt(0, 0, 0)?;
    midnight.and_local_timezone(chrono::Local).single().map(|d| d.timestamp_millis())
}

/// 计划周期键（失败集/避让去重的周期粒度——daily:yyyy-MM-dd；weekly = 周一日期）
fn period_key_of(frequency: &str, now_ms: i64) -> String {
    use chrono::Datelike;
    let base_ms = if frequency == "weekly" { week_start_ms(now_ms).unwrap_or(now_ms) } else { now_ms };
    match to_local(base_ms) {
        Some(dt) => format!("{}:{}-{:02}-{:02}", frequency, dt.year(), dt.month(), dt.day()),
        None => format!("{frequency}:unknown"),
    }
}