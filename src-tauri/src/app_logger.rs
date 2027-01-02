//! CR-05 主进程日志模块（expert-team-27 it3 v0.39.0——Electron src/main/app-logger.ts 移植）。
//!
//! 零依赖落盘 + 大小轮转（决策 #4：1MB 阈值 + 4 代轮转件 = 5 文件封顶）。
//! best-effort 纪律：写失败/轮转失败静默吞错——日志永不崩溃应用（可用性优先）。
//! 轮转判定/序列纯函数零 IO 单测；真目录回环沿小阈值注入驱动轮转链（TS 同构）。
//!
//! 消费面（Rust 接线登记）：setup 启动 info + panic 钩子 error（Electron
//! uncaughtException/unhandledRejection 同族）+ report_error 命令渲染层报错通道
//! （Electron ipc-handlers经 AppContext.logger 注入消费同位）。偏差登记：
//! render-process-gone/child-process-gone 无 Tauri 对等钩子（panic 钩子承载主面）。

use std::fs;
use std::io::Write;
use std::path::PathBuf;

/// 日志目录名（应用数据子目录/logs——与 kb/index/engines 同族）。
pub const LOG_DIR_NAME: &str = "logs";
/// 当前日志文件名。
pub const LOG_FILE_NAME: &str = "app.log";
/// 大小阈值（字节）：当前文件 ≥ 阈值触发轮转。
pub const LOG_MAX_BYTES: u64 = 1024 * 1024;
/// 保留轮转代数（.1~.4；连同当前文件共 5 文件封顶——决策 #4 登记）。
pub const LOG_KEEP_GENERATIONS: usize = 4;
/// 消息截断上限（日志膨胀防御——字符口径，JS slice UTF-16 单元 BMP 等价）。
pub const LOG_MESSAGE_MAX_CHARS: usize = 1000;
/// 堆栈续行截断上限。
pub const LOG_STACK_MAX_CHARS: usize = 4000;

/// 纯函数：轮转判定（当前文件字节数 ≥ 阈值即轮转；缺失文件调用侧视为 0 不轮转）。
pub fn needs_rotation(size_bytes: u64, max_bytes: u64) -> bool {
    size_bytes >= max_bytes
}

/// 纯函数：轮转改名序列（旧→新序，防改名碰撞——最老代先让位）：
/// .{g-1}→.{g}（g 自 generations-1 递减至 1）+ 当前→.1；最老代 .{generations}
/// 由调用侧先行删除（不在序列内——删除与改名分步诚实登记）。
pub fn rotation_plan(file_name: &str, generations: usize) -> Vec<(String, String)> {
    let mut plan: Vec<(String, String)> = Vec::new();
    for g in (1..generations).rev() {
        plan.push((format!("{file_name}.{g}"), format!("{file_name}.{}", g + 1)));
    }
    plan.push((file_name.to_string(), format!("{file_name}.1")));
    plan
}

/// 截断（字符口径——JS String.slice 语义等价：BMP 字符 1:1）。
fn trunc(s: &str, max_chars: usize) -> String {
    s.chars().take(max_chars).collect()
}

/// 日志器（best-effort 全链吞错——构造零 IO，写时建目录/轮转/追加）。
pub struct AppLogger {
    dir: PathBuf,
    file_name: String,
    max_bytes: u64,
    generations: usize,
}

impl AppLogger {
    /// 默认档（1MB×4 代×app.log——决策 #4 常量面）。
    pub fn new(user_data_dir: impl Into<PathBuf>) -> Self {
        Self::with_options(user_data_dir, LOG_MAX_BYTES, LOG_KEEP_GENERATIONS, LOG_FILE_NAME)
    }

    /// 参数化档（测试小阈值注入回环轮转链——TS options 同构）。
    pub fn with_options(
        user_data_dir: impl Into<PathBuf>,
        max_bytes: u64,
        generations: usize,
        file_name: &str,
    ) -> Self {
        Self {
            dir: user_data_dir.into().join(LOG_DIR_NAME),
            file_name: file_name.to_string(),
            max_bytes,
            generations,
        }
    }

    pub fn info(&self, scope: &str, message: &str) {
        self.write("INFO", scope, message, None);
    }

    // 移植 API 面（Electron AppLogger info/warn/error 三级别）：warn 级生产接线面暂无消费点，
    // 测试 it6 在跑——allow 登记防 dead_code 误报（零警告纪律）
    #[allow(dead_code)]
    pub fn warn(&self, scope: &str, message: &str) {
        self.write("WARN", scope, message, None);
    }

    pub fn error(&self, scope: &str, message: &str, extra: Option<&str>) {
        self.write("ERROR", scope, message, extra);
    }

    fn write(&self, level: &str, scope: &str, message: &str, extra: Option<&str>) {
        // best-effort 纪律：全链吞错——日志写失败静默，永不崩溃应用
        let _ = self.write_inner(level, scope, message, extra);
    }

    fn write_inner(&self, level: &str, scope: &str, message: &str, extra: Option<&str>) -> std::io::Result<()> {
        fs::create_dir_all(&self.dir)?;
        let file = self.dir.join(&self.file_name);
        // 轮转判定：当前文件字节数 ≥ 阈值（缺失 = 0 首写零轮转）
        let size = fs::metadata(&file).map(|m| m.len()).unwrap_or(0);
        if needs_rotation(size, self.max_bytes) {
            // 最老代先行删除（best-effort——不在改名序列内）
            let oldest = self.dir.join(format!("{}.{}", self.file_name, self.generations));
            let _ = fs::remove_file(&oldest);
            // 序列改名（旧→新序零碰撞；单步失败不阻断后续）
            for (from, to) in rotation_plan(&self.file_name, self.generations) {
                let from_path = self.dir.join(&from);
                if from_path.exists() {
                    let _ = fs::rename(&from_path, self.dir.join(&to));
                }
            }
        }
        let iso = chrono::Utc::now().to_rfc3339_opts(chrono::SecondsFormat::Millis, true);
        let mut line = format!("[{iso}] [{level}] [{scope}] {}\n", trunc(message, LOG_MESSAGE_MAX_CHARS));
        if let Some(extra) = extra.filter(|e| !e.is_empty()) {
            line.push_str(&trunc(extra, LOG_STACK_MAX_CHARS));
            line.push('\n');
        }
        let mut f = fs::OpenOptions::new().create(true).append(true).open(&file)?;
        f.write_all(line.as_bytes())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::Path;

    /// it1 阈值常量登记（决策 #4：1MB 阈值 + 4 代轮转件 = 5 文件封顶）。
    #[test]
    fn threshold_constants_registration() {
        assert_eq!(LOG_MAX_BYTES, 1024 * 1024);
        assert_eq!(LOG_KEEP_GENERATIONS, 4);
        assert_eq!(LOG_FILE_NAME, "app.log");
        assert_eq!(LOG_DIR_NAME, "logs");
    }

    /// it2 轮转判定边界（>= 含等；注入小阈值回环口径）。
    #[test]
    fn needs_rotation_boundary() {
        assert!(!needs_rotation(0, LOG_MAX_BYTES));
        assert!(!needs_rotation(1024, LOG_MAX_BYTES));
        assert!(!needs_rotation(LOG_MAX_BYTES - 1, LOG_MAX_BYTES));
        assert!(needs_rotation(LOG_MAX_BYTES, LOG_MAX_BYTES));
        assert!(needs_rotation(2 * LOG_MAX_BYTES, LOG_MAX_BYTES));
        assert!(!needs_rotation(99, 100));
        assert!(needs_rotation(100, 100));
    }

    /// it3 默认 4 代序列：最老代先让位（.3→.4, .2→.3, .1→.2, 当前→.1）。
    #[test]
    fn rotation_plan_default_four_generations() {
        assert_eq!(
            rotation_plan(LOG_FILE_NAME, LOG_KEEP_GENERATIONS),
            vec![
                ("app.log.3".to_string(), "app.log.4".to_string()),
                ("app.log.2".to_string(), "app.log.3".to_string()),
                ("app.log.1".to_string(), "app.log.2".to_string()),
                ("app.log".to_string(), "app.log.1".to_string()),
            ]
        );
    }

    /// it4 自定义文件名/代数参数化（注入回环口径）。
    #[test]
    fn rotation_plan_parameterized() {
        assert_eq!(
            rotation_plan("x.log", 2),
            vec![
                ("x.log.1".to_string(), "x.log.2".to_string()),
                ("x.log".to_string(), "x.log.1".to_string()),
            ]
        );
    }

    /// it5 首写建目录建文件：行格式 [ISO] [LEVEL] [scope] message（ISO 形态判别）。
    #[test]
    fn first_write_creates_dir_and_file() {
        let dir = tempfile::tempdir().unwrap();
        let logger = AppLogger::new(dir.path());
        logger.info("main", "应用启动 v0.39.0");
        let file = dir.path().join(LOG_DIR_NAME).join(LOG_FILE_NAME);
        assert!(file.exists(), "logs/app.log 建出");
        let text = fs::read_to_string(&file).unwrap();
        // ISO 形态：[yyyy-MM-ddTHH:mm:ss.SSSZ] 26 字符 bracket 前缀 + 行尾 \n
        assert!(text.ends_with("] [INFO] [main] 应用启动 v0.39.0\n"), "行格式尾段：{}", text);
        let prefix = &text[..26];
        assert!(prefix.starts_with('[') && prefix.ends_with(']'), "ISO bracket 前缀形态");
        let iso = &prefix[1..25];
        assert!(iso.contains('T') && iso.ends_with('Z'), "ISO T 分隔 + Z 后缀：{}", iso);
        assert_eq!(iso.len(), 24, "ISO 定长 24（yyyy-MM-ddTHH:mm:ss.SSSZ）");
    }

    /// it6 error 级携 extra 堆栈续行；三级别混写全落盘。
    #[test]
    fn error_extra_stack_continuation_and_three_levels() {
        let dir = tempfile::tempdir().unwrap();
        let logger = AppLogger::new(dir.path());
        logger.info("main", "启动");
        logger.warn("window", "子进程退出：type=GPU");
        logger.error("renderer", "渲染层错误 [window-error]: boom", Some("Error: boom\n    at x"));
        let text = fs::read_to_string(dir.path().join(LOG_DIR_NAME).join(LOG_FILE_NAME)).unwrap();
        assert!(text.contains("[WARN] [window] 子进程退出：type=GPU"));
        assert!(text.contains("[ERROR] [renderer] 渲染层错误 [window-error]: boom\nError: boom\n    at x\n"));
    }

    /// it7 大小轮转链：小阈值注入——超限触发轮转 + 当前文件重起 + 最老代删除封顶
    /// + 轮转件内容自证（改名链非空转）。行字节 ≈76（ISO 26+级别/scope 14+消息 34+\n）——
    /// maxBytes=120 → 单行不超限、两行超限（TS 回环字节算式同构）。
    #[test]
    fn size_rotation_chain_with_small_threshold() {
        let dir = tempfile::tempdir().unwrap();
        let logger = AppLogger::with_options(dir.path(), 120, 2, LOG_FILE_NAME);
        let log_dir = dir.path().join(LOG_DIR_NAME);
        let names = |d: &Path| -> Vec<String> {
            let mut v: Vec<String> = fs::read_dir(d)
                .unwrap()
                .filter_map(|e| e.ok())
                .map(|e| e.file_name().to_string_lossy().to_string())
                .collect();
            v.sort();
            v
        };
        // 首两行未超限（76/152——第二行写前判定 76 < 120 不轮转）：仅当前文件
        logger.info("main", &"a".repeat(34));
        logger.info("main", &"b".repeat(34));
        assert_eq!(names(&log_dir), vec!["app.log".to_string()]);
        // 第三行写前判定 152 ≥ 120 → 轮转：app.log→.1，新当前文件重起
        logger.info("main", &"c".repeat(34));
        assert_eq!(names(&log_dir), vec!["app.log".to_string(), "app.log.1".to_string()]);
        // 第四行未超限不轮转；第五行再超限 → .1→.2 + app.log→.1（三文件）
        logger.info("main", &format!("{}{}", "d".repeat(30), "b".repeat(8)));
        logger.info("main", &"e".repeat(34));
        assert_eq!(
            names(&log_dir),
            vec!["app.log".to_string(), "app.log.1".to_string(), "app.log.2".to_string()]
        );
        // 封顶验证：generations=2 → 最多 3 文件；继续写最老代 .2 删除重轮（零 .3 产生）
        logger.info("main", &"f".repeat(34));
        logger.info("main", &"g".repeat(34));
        assert_eq!(
            names(&log_dir),
            vec!["app.log".to_string(), "app.log.1".to_string(), "app.log.2".to_string()]
        );
        // 轮转件内容自证：改名链非空转——.1 = w5+w6 代（eeee）、.2 = w3+w4 代（cccc）
        assert!(fs::read_to_string(log_dir.join("app.log.1")).unwrap().contains("eeeeeeee"));
        assert!(fs::read_to_string(log_dir.join("app.log.2")).unwrap().contains("cccccccc"));
    }

    /// it8 best-effort 纪律：userDataDir 指向文件（logs 子目录必建失败）零抛错。
    #[test]
    fn best_effort_when_dir_is_file() {
        let dir = tempfile::tempdir().unwrap();
        let file_path = dir.path().join("not-a-dir");
        fs::write(&file_path, "x").unwrap();
        let logger = AppLogger::new(&file_path);
        logger.info("main", "should not throw");
        logger.error("main", "should not throw", Some("stack"));
        // 零抛错即过（写失败静默——可用性优先）
    }
}