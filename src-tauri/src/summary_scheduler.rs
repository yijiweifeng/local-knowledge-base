//! C92 SummaryScheduler——摘录式摘要首算调度器（Electron src/main/summary-scheduler.ts 移植）。
//!
//! main 层系统能力（Rust 线程 + 状态锁；core 保持纯逻辑零 Electron——BackupScheduler 同族先例：
//! deps 全闭包注入、rebuildVault 后不持陈旧引用经 getServices 语义由闭包承载）。
//!
//! 机制摘要（§5.4 逐条落地）：
//! - 触发：应用启动自动评估——条件 = 库非空且存在「无有效缓存且非降级标记」笔记。无手动入口；
//!   队列自愈（「无有效缓存」判定天然幂等续传）。
//! - 分片循环：待算队列排序（无缓存者优先——组内 updatedAt 降序、id 升序 tie-break 确定性）；
//!   SHARD_SIZE = 10 篇/片；单篇 = read_note（body+mtime 基准）→ extract_summary（Tokenizer
//!   2-gram 口径）→ summary_set（原子写）。片间让出偏差登记：Electron setTimeout(0) 让出事件
//!   循环——Rust 调度器独立线程天然不阻 UI/IPC（语义等价零 sleep）。
//! - 进度泵（零新频道——Spec §5 C92 复用锁定）：片完成 → 节流泵（≥2s）经既有 kb-changed 推送
//!   标记路径 '.kbmeta/summaries/'——渲染层 onKbChanged → refreshNotes 泵即进度泵；
//!   note:list 载荷携带 summaryGen{done,total} + 增量 autoSummaries。
//! - 取消语义：无取消按钮；应用退出 = stop() 任务终止，缓存已写部分天然保留（逐篇原子写，
//!   中断零半态）；下次启动队列续算。
//! - 自愈联动：on_notes_changed（watcher 失效链完成后续算通知）——运行中置 dirty 轮末重估；
//!   空闲时按变更 id 增量入队。笔记已删除（NotFound）静默跳过不算生成失败。
//! - 失败披露：单篇失败 → 一次性标记披露（每轮首败一次防刷屏）；全库首算异常 → 分类标记披露。
//!
//! 可测试性：deps 全注入 + spawn 缝（实机 = std::thread::spawn；测试 = 同步执行钉死编排——
//! Electron「片间让出为标准 setTimeout（fake timers 可冲刷）」同款纪律）；run_evaluation
//! 同步体直调，测试结束零残留线程。

use std::sync::{Arc, Mutex};
use std::time::Instant;

use kb_core::summary_extract::extract_summary;
use kb_core::summary_service::SummaryCacheEntry;
use kb_core::tokenizer::tokenize;
use kb_core::types::Note;
use kb_core::CoreError;

/// 分片大小（篇/片——§5.4 锁定）。
const SHARD_SIZE: usize = 10;
/// 进度泵节流下限（毫秒——≥2s；SIYUAN_PROGRESS_THROTTLE_MS=300 节流常量同族思想放大）。
const PUMP_MIN_INTERVAL_MS: u128 = 2000;
/// 进度标记路径（kb-changed 载荷——库内元数据变更语义诚实；.kbmeta 写不触 watcher 无回环）。
const PROGRESS_MARKER: &str = ".kbmeta/summaries/";
/// 单篇失败一次性披露标记（constants.ts SUMMARY_FAIL_MARKER_NOTE 同值）。
const SUMMARY_FAIL_MARKER_NOTE: &str = ".kbmeta/summaries/!fail-note";
/// 全库失败分类披露标记（constants.ts SUMMARY_FAIL_MARKER_VAULT 同值）。
const SUMMARY_FAIL_MARKER_VAULT: &str = ".kbmeta/summaries/!fail-vault";

/// UUID 形态判别（incremental 队列文件名 discrimination——UUID_PATTERN 既有正则口径；
/// uuid crate parse 为保守超集：连字符形态全覆盖，裸 hex 形态 watcher 文件名不可达）。
fn is_uuid_stem(s: &str) -> bool {
    uuid::Uuid::parse_str(s).is_ok()
}

/// 变更文件名 → 笔记 id（watcher 监听形态；非 UUID 裸名 null——notes/ 前缀路径 stem 含
/// 斜杠 UUID 判别必败，与 Electron noteIdFromChangedFile 逐字同口径）。
fn note_id_from_changed_file(file: &str) -> Option<String> {
    let normalized = file.replace('\\', "/");
    let stem = normalized.strip_suffix(".md").unwrap_or(&normalized);
    if is_uuid_stem(stem) { Some(stem.to_string()) } else { None }
}

/// 调度器依赖（BackupSchedulerDeps 同构——全闭包注入，测试以替身约束）。
/// +Send+Sync 界：tauri manage(Arc<SummaryScheduler>) 要求 Send+Sync+'static
/// （Arc<T> 的自动 traits 由 T 决定——裸 dyn Fn 不带 Send/Sync 传播）。
pub struct SummarySchedulerDeps {
    /// 全量笔记清单（队列构建——listAll）。
    pub list_all: Arc<dyn Fn() -> Result<Vec<Note>, CoreError> + Send + Sync>,
    /// 单篇读取（body + mtime 基准——readWithMtime）。
    pub read_note: Arc<dyn Fn(&str) -> Result<(Note, u64), CoreError> + Send + Sync>,
    /// 缓存查询（null = 无有效缓存——队列判定；降级标记 text='' 亦为有效命中）。
    pub summary_get: Arc<dyn Fn(&str) -> Option<SummaryCacheEntry> + Send + Sync>,
    /// 缓存原子写（(noteId, text, generatedAt, sourceMtimeMs)——set 侧车）。
    pub summary_set: Arc<dyn Fn(&str, &str, &str, u64) -> Result<(), CoreError> + Send + Sync>,
    /// 进度/失败披露推送（kb-changed 既有频道零新增；窗口销毁守卫在注入侧闭包）。
    pub push_progress: Arc<dyn Fn(Vec<String>) + Send + Sync>,
    /// 轮次执行缝（实机 = std::thread::spawn；测试 = 同步执行——零残留线程纪律）。
    pub spawn: Arc<dyn Fn(Box<dyn FnOnce() + Send>) + Send + Sync>,
}

/// 调度器状态（锁保护面——SchedState 全字段单锁）。
#[derive(Default)]
struct SchedState {
    running: bool,
    stopped: bool,
    /// 运行中变更挂账（轮末重估——自愈「下轮队列重估」§5.4 并发边界口径）。
    dirty: bool,
    /// 待算队列（笔记 id——原句序无意义，排序在构建期一次完成）。
    queue: Vec<String>,
    done: usize,
    total: usize,
    /// 首算进度（note:list 载荷 summaryGen 数据源；None = 空闲无任务——指示位自清）。
    progress: Option<(usize, usize)>,
    last_pump: Option<Instant>,
    /// 单篇失败一次性披露标志（每轮复位——防多败刷屏）。
    note_fail_disclosed: bool,
}

/// 摘要首算调度器（start/on_notes_changed 内部经 spawn 缝起轮次线程——本体 &self 方法面）。
pub struct SummaryScheduler {
    deps: Arc<SummarySchedulerDeps>,
    state: Mutex<SchedState>,
    /// 自身 Arc 引用（spawn 缝 'static 闭包载体——new() 构造后一次性写入 OnceLock）。
    self_arc: std::sync::OnceLock<Arc<SummaryScheduler>>,
}

impl SummaryScheduler {
    pub fn new(deps: SummarySchedulerDeps) -> Arc<Self> {
        let s = Arc::new(Self {
            deps: Arc::new(deps),
            state: Mutex::new(SchedState::default()),
            self_arc: std::sync::OnceLock::new(),
        });
        let _ = s.self_arc.set(s.clone());
        s
    }

    /// 自身 Arc（spawn 闭包 'static 载体）。
    fn arc(&self) -> Arc<Self> {
        self.self_arc.get().expect("self_arc 必在 new() 写入").clone()
    }

    /// 当前首算进度（None = 空闲）——note:list 载荷 summaryGen 消费面。
    pub fn get_progress(&self) -> Option<(usize, usize)> {
        self.state.lock().unwrap().progress
    }

    /// 启动评估（应用启动调用一次；队列空 → 空闲零泵——幂等可重入）。
    pub fn start(&self) {
        let (spawn, stopped) = {
            let st = self.state.lock().unwrap();
            (self.deps.spawn.clone(), st.stopped)
        };
        if stopped {
            return;
        }
        let this = self.arc();
        spawn(Box::new(move || this.run_evaluation(true, vec![])));
    }

    /// watcher 联动自愈通知（invalidateChanged 完成后同址调用）：
    /// 运行中 → dirty 挂账轮末重估；空闲 → 变更 id 增量入队（会话内新建/失效笔记即得摘要）。
    pub fn on_notes_changed(&self, files: &[String]) {
        {
            let mut st = self.state.lock().unwrap();
            if st.stopped {
                return;
            }
            if st.running {
                st.dirty = true;
                return;
            }
        }
        let mut ids: Vec<String> = Vec::new();
        for file in files {
            if let Some(id) = note_id_from_changed_file(file) {
                if !ids.contains(&id) {
                    ids.push(id);
                }
            }
        }
        if ids.is_empty() {
            return; // 非笔记面变更（媒体等）：摘要队列零涉及
        }
        let spawn = self.deps.spawn.clone();
        let this = self.arc();
        spawn(Box::new(move || this.run_evaluation(false, ids)));
    }

    /// 停止（before-quit 清理面）：置停止位——分片循环守卫退出；幂等。
    /// （Electron shardTimer/shardResolve 清理面 = Rust 独立线程 stopped 守卫对等——零计时器挂账。）
    pub fn stop(&self) {
        self.state.lock().unwrap().stopped = true;
    }

    /// 全库失败分类披露（一次性标记——展示面降级隐藏不呈半态；主进程日志留分类细节）。
    fn report_vault_failure(&self) {
        {
            let st = self.state.lock().unwrap();
            if st.stopped {
                return;
            }
        }
        (self.deps.push_progress)(vec![SUMMARY_FAIL_MARKER_VAULT.to_string()]);
    }

    /// 队列构建：full = 启动全量评估（listAll −（有效缓存 ∪ 降级标记）——排序：组内
    /// updatedAt 降序、id 升序 tie-break）；incremental = 变更 id 增量（get 判定同一口径）。
    fn build_queue(&self, full: bool, changed_ids: &[String]) -> Result<Vec<String>, CoreError> {
        if !full {
            let mut queue: Vec<String> = Vec::new();
            for id in changed_ids {
                if (self.deps.summary_get)(id).is_none() && !queue.contains(id) {
                    queue.push(id.clone());
                }
            }
            return Ok(queue);
        }
        let notes = (self.deps.list_all)()?;
        let mut pending: Vec<(String, String)> = Vec::new(); // (id, updatedAt)
        for note in &notes {
            // 有效缓存命中（含降级标记 text=''）→ 跳过：「无有效缓存且非降级标记」队列口径
            if (self.deps.summary_get)(&note.meta.id).is_none() {
                pending.push((note.meta.id.clone(), note.meta.updated_at.clone()));
            }
        }
        // updatedAt 降序（ISO 字符串序单调——TS 字典序比较同构）；id 升序 tie-break（确定性）
        pending.sort_by(|a, b| b.1.cmp(&a.1).then_with(|| a.0.cmp(&b.0)));
        Ok(pending.into_iter().map(|(id, _)| id).collect())
    }

    /// 评估 + 运行（重入守卫：运行中置 dirty；停止位短路）；全链异常 → 全库失败披露不静默。
    /// 同步体（Electron evaluateAndRun async 移植——线程编排在 start/on_notes_changed 侧）。
    fn run_evaluation(&self, full: bool, changed_ids: Vec<String>) {
        {
            let mut st = self.state.lock().unwrap();
            if st.stopped {
                return;
            }
            if st.running {
                st.dirty = true;
                return;
            }
            st.running = true;
        }
        let result = self.build_queue(full, &changed_ids);
        {
            let mut st = self.state.lock().unwrap();
            if st.stopped {
                st.running = false;
                return;
            }
        }
        match result {
            Err(_) => {
                {
                    let mut st = self.state.lock().unwrap();
                    st.running = false;
                    st.progress = None;
                }
                self.report_vault_failure();
            }
            Ok(queue) if queue.is_empty() => {
                // 空队列空闲：零泵零进度残留（指示位数据源天然 None——完成自清同口径）
                let mut st = self.state.lock().unwrap();
                st.running = false;
                st.progress = None;
            }
            Ok(queue) => {
                {
                    let mut st = self.state.lock().unwrap();
                    st.queue = queue;
                    st.total = st.queue.len();
                    st.done = 0;
                    st.note_fail_disclosed = false; // 每轮复位——单篇失败一次性披露语义
                    st.progress = Some((0, st.total));
                }
                self.run_shards();
            }
        }
    }

    /// 分片循环：SHARD_SIZE 篇/片 → 片完成节流泵；终态 finalize。
    /// 片间让出：Electron setTimeout(0) 事件循环让出——Rust 独立线程语义等价（偏差登记零 sleep）。
    fn run_shards(&self) {
        loop {
            let shard: Vec<String> = {
                let mut st = self.state.lock().unwrap();
                if st.stopped || st.queue.is_empty() {
                    break;
                }
                let n = SHARD_SIZE.min(st.queue.len());
                st.queue.drain(..n).collect()
            };
            for id in &shard {
                self.process_note(id);
            }
            {
                let mut st = self.state.lock().unwrap();
                st.done += shard.len();
                st.progress = Some((st.done, st.total));
            }
            self.pump_progress(false); // 片完成节流泵（≥2s——快库单次即终泵，见 finalize_run）
        }
        self.finalize_run();
    }

    /// 单篇生成（只读笔记 + 独占写侧车——§5.4 并发边界；NotFound = 队列竞态期笔记已删
    /// 静默跳过不算生成失败；其余失败 → 一次性披露）。
    fn process_note(&self, id: &str) {
        match (self.deps.read_note)(id) {
            Ok((note, mtime)) => {
                let out = extract_summary(&note.meta.title, &note.body, &tokenize);
                // 降级条目 text=''（有效标记——避免降级笔记每启动重复检测 §5.2）
                let generated_at = chrono::Utc::now().to_rfc3339_opts(chrono::SecondsFormat::Millis, true);
                if let Err(_) = (self.deps.summary_set)(id, &out.text, &generated_at, mtime) {
                    self.disclose_note_failure();
                }
            }
            Err(CoreError::NotFound(_)) => { /* 队列竞态期笔记已删（watcher/回收站）：非生成失败 */ }
            Err(_) => self.disclose_note_failure(),
        }
    }

    /// 单篇失败一次性披露（每轮首败一次——防多败刷屏；StatusBar 5s 自清既有机制配合）。
    fn disclose_note_failure(&self) {
        {
            let mut st = self.state.lock().unwrap();
            if st.note_fail_disclosed || st.stopped {
                return;
            }
            st.note_fail_disclosed = true;
        }
        (self.deps.push_progress)(vec![SUMMARY_FAIL_MARKER_NOTE.to_string()]);
    }

    /// 进度泵（节流 ≥2s；force = 终泵无视节流——完成自清语义：渲染层末次刷新拿到
    /// summaryGen None + 全量 autoSummaries，指示位条件渲染卸载即自清）。
    fn pump_progress(&self, force: bool) {
        {
            let mut st = self.state.lock().unwrap();
            if !force {
                if let Some(last) = st.last_pump {
                    if last.elapsed().as_millis() < PUMP_MIN_INTERVAL_MS {
                        return;
                    }
                }
            }
            if st.stopped {
                return;
            }
            st.last_pump = Some(Instant::now());
        }
        (self.deps.push_progress)(vec![PROGRESS_MARKER.to_string()]);
    }

    /// 轮终态：进度清零（指示位自清数据源）+ 终泵 + dirty 重估（自愈「下轮队列重算」）。
    fn finalize_run(&self) {
        {
            let mut st = self.state.lock().unwrap();
            st.progress = None;
            st.running = false;
        }
        self.pump_progress(true); // 终泵（stopped 时 pump_progress 内部短路——退出不披露）
        let dirty = {
            let mut st = self.state.lock().unwrap();
            let d = st.dirty;
            st.dirty = false;
            d
        };
        if dirty {
            let stopped = self.state.lock().unwrap().stopped;
            if !stopped {
                let spawn = self.deps.spawn.clone();
                let this = self.arc();
                spawn(Box::new(move || this.run_evaluation(true, vec![])));
            }
        }
    }
}

// ---- 测试（替身 deps + 同步 spawn 缝——零残留线程零真实库；真库集成例为收尾面）----

#[cfg(test)]
mod tests {
    #![allow(non_snake_case)]

    use super::*;
    use kb_core::types::{FrontMatter, NoteType};

    /// 替身 deps 收集器（set 调用序 + 推送标记序）。
    struct Fake {
        sets: Arc<Mutex<Vec<(String, String, u64)>>>,   // (id, text, mtime)
        markers: Arc<Mutex<Vec<String>>>,
    }

    fn note(id: &str, title: &str, updated_at: &str, body: &str) -> Note {
        Note {
            meta: FrontMatter {
                id: id.into(),
                note_type: NoteType::Note,
                title: title.into(),
                tags: vec![],
                url: None,
                summary: None,
                favicon: None,
                created_at: "2026-01-01T00:00:00.000Z".into(),
                updated_at: updated_at.into(),
                custom: None,
            },
            body: body.into(),
            relative_path: String::new(),
            absolute_path: None,
            encrypted: None,
        }
    }

    fn fake_deps(notes: Vec<Note>, cached: Vec<String>, read_fail: bool) -> (SummarySchedulerDeps, Arc<Fake>) {
        let fake = Arc::new(Fake { sets: Arc::new(Mutex::new(Vec::new())), markers: Arc::new(Mutex::new(Vec::new())) });
        let cached_set: Arc<Mutex<Vec<String>>> = Arc::new(Mutex::new(cached));
        let notes_for_read = notes.clone(); // list_all move 前先行克隆（read_note 消费面）
        let deps = SummarySchedulerDeps {
            list_all: Arc::new(move || Ok(notes.clone())),
            read_note: Arc::new(move |id: &str| {
                if read_fail {
                    return Err(CoreError::Internal("读失败".into())); // CoreError 无 Clone——固定构造
                }
                notes_for_read
                    .iter()
                    .find(|n| n.meta.id == id)
                    .cloned()
                    .map(|n| (n, 12345u64))
                    .ok_or_else(|| CoreError::NotFound(id.into()))
            }),
            summary_get: {
                let cached = cached_set.clone();
                Arc::new(move |id: &str| {
                    cached.lock().unwrap().contains(&id.to_string()).then(|| SummaryCacheEntry {
                        version: 1,
                        note_id: id.into(),
                        text: "既有摘要".into(),
                        generated_at: "2026-01-01T00:00:00.000Z".into(),
                        source_mtime_ms: 1,
                    })
                })
            },
            summary_set: {
                let sets = fake.sets.clone();
                Arc::new(move |id: &str, text: &str, _gen: &str, mtime: u64| {
                    sets.lock().unwrap().push((id.into(), text.into(), mtime));
                    Ok(())
                })
            },
            push_progress: {
                let markers = fake.markers.clone();
                Arc::new(move |files: Vec<String>| markers.lock().unwrap().extend(files))
            },
            // 同步 spawn 缝——测试零残留线程纪律
            spawn: Arc::new(|f: Box<dyn FnOnce() + Send>| f()),
        };
        (deps, fake)
    }

    fn taken(fake: &Fake) -> Vec<(String, String, u64)> {
        fake.sets.lock().unwrap().clone()
    }

    fn markers(fake: &Fake) -> Vec<String> {
        fake.markers.lock().unwrap().clone()
    }

    /// 全量首算：无缓存笔记全部入队生成（text 非空——摘要正文可摘）+ 终态 progress None + 泵标记在位。
    #[test]
    fn full_first_pass_generates_all() {
        let notes = vec![
            note("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa", "甲", "2026-01-02T00:00:00.000Z", "紫水晶洞在高温高压下形成。晶体结构稳定。"),
            note("bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb", "乙", "2026-01-01T00:00:00.000Z", "另一篇笔记正文。"),
        ];
        let (deps, fake) = fake_deps(notes, vec![], false);
        let sched = SummaryScheduler::new(deps);
        sched.run_evaluation(true, vec![]);
        let sets = taken(&fake);
        assert_eq!(sets.len(), 2, "两篇全无缓存 → 均生成");
        assert!(sets.iter().all(|(_, t, _)| !t.is_empty()), "text 非空（可摘正文）");
        assert!(sets.iter().all(|(_, _, m)| *m == 12345), "sourceMtime = read 基准");
        assert_eq!(sched.get_progress(), None, "终态 progress None（指示位自清）");
        assert!(markers(&fake).iter().any(|m| m == PROGRESS_MARKER), "片完成泵标记在位");
    }

    /// 队列排序确定性：updatedAt 降序、同值 id 升序 tie-break。
    #[test]
    fn queue_sort_deterministic() {
        let notes = vec![
            note("cccccccc-cccc-cccc-cccc-cccccccccccc", "新", "2026-01-03T00:00:00.000Z", "正文。"),
            note("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa", "旧甲", "2026-01-01T00:00:00.000Z", "正文。"),
            note("bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb", "旧乙", "2026-01-01T00:00:00.000Z", "正文。"),
        ];
        let (deps, fake) = fake_deps(notes, vec![], false);
        let sched = SummaryScheduler::new(deps);
        sched.run_evaluation(true, vec![]);
        let order: Vec<String> = taken(&fake).into_iter().map(|(id, _, _)| id).collect();
        assert_eq!(
            order,
            vec![
                "cccccccc-cccc-cccc-cccc-cccccccccccc",
                "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
                "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb"
            ],
            "updatedAt 降序 + 同值 id 升序 tie-break"
        );
    }

    /// 有效缓存跳过：cached 命中笔记零重算（降级标记 text='' 同属有效——get Some 即跳过）。
    #[test]
    fn valid_cache_skips() {
        let notes = vec![
            note("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa", "甲", "2026-01-02T00:00:00.000Z", "正文。"),
            note("bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb", "乙", "2026-01-01T00:00:00.000Z", "正文。"),
        ];
        let (deps, fake) = fake_deps(notes, vec!["aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa".into()], false);
        let sched = SummaryScheduler::new(deps);
        sched.run_evaluation(true, vec![]);
        let sets = taken(&fake);
        assert_eq!(sets.len(), 1, "cached 命中跳过——仅乙生成");
        assert_eq!(sets[0].0, "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb");
    }

    /// 增量入队：变更 id get 判定 null → 入队生成；已缓存 id 零涉及。
    #[test]
    fn incremental_enqueue() {
        let notes = vec![note("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa", "甲", "2026-01-02T00:00:00.000Z", "正文。")];
        let (deps, fake) = fake_deps(notes, vec![], false);
        let sched = SummaryScheduler::new(deps);
        sched.run_evaluation(false, vec!["aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa".into(), "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa".into()]);
        assert_eq!(taken(&fake).len(), 1, "重复变更 id 去重——单次生成");
    }

    /// NotFound 静默跳过：队列竞态期笔记已删——非生成失败（零披露标记）。
    #[test]
    fn notfound_silent_skip() {
        let (deps, fake) = fake_deps(vec![], vec![], false);
        let sched = SummaryScheduler::new(deps);
        sched.run_evaluation(false, vec!["dddddddd-dddd-dddd-dddd-dddddddddddd".into()]);
        assert!(taken(&fake).is_empty());
        assert!(!markers(&fake).contains(&SUMMARY_FAIL_MARKER_NOTE.to_string()), "NotFound 零失败披露");
    }

    /// 单篇失败一次性披露：两篇同败 → 标记恰一次（每轮首败一次防刷屏）。
    #[test]
    fn note_fail_once_per_round() {
        let notes = vec![
            note("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa", "甲", "2026-01-02T00:00:00.000Z", "正文。"),
            note("bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb", "乙", "2026-01-01T00:00:00.000Z", "正文。"),
        ];
        let (deps, fake) = fake_deps(notes, vec![], true);
        let sched = SummaryScheduler::new(deps);
        sched.run_evaluation(true, vec![]);
        let fails = markers(&fake).into_iter().filter(|m| m == SUMMARY_FAIL_MARKER_NOTE).count();
        assert_eq!(fails, 1, "一次性披露——每轮首败一次");
    }

    /// 全库失败分类披露：listAll 异常 → VAULT 标记 + progress None + running 复位。
    #[test]
    fn vault_failure_disclosed() {
        let (deps, fake) = fake_deps(vec![], vec![], false);
        // list_all 异常替身：直接构造失败 deps
        let deps = SummarySchedulerDeps {
            list_all: Arc::new(|| Err(CoreError::Internal("索引损坏".into()))),
            ..deps
        };
        let sched = SummaryScheduler::new(deps);
        sched.run_evaluation(true, vec![]);
        assert!(markers(&fake).contains(&SUMMARY_FAIL_MARKER_VAULT.to_string()), "全库失败分类披露");
        assert_eq!(sched.get_progress(), None);
    }

    /// 空队列空闲：零笔记 → 零泵零进度残留。
    #[test]
    fn empty_queue_idle() {
        let (deps, fake) = fake_deps(vec![], vec![], false);
        let sched = SummaryScheduler::new(deps);
        sched.run_evaluation(true, vec![]);
        assert!(taken(&fake).is_empty());
        assert!(markers(&fake).is_empty(), "空队列零泵（首泵亦不触——终泵在 finalize 前置空队列分支外）");
        assert_eq!(sched.get_progress(), None);
    }

    /// 变更文件名判别：UUID 裸名 → id；notes/ 前缀路径 → null（Electron 逐字口径）；非笔记 → null。
    #[test]
    fn changed_file_id_discrimination() {
        let uuid = "eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee";
        assert_eq!(note_id_from_changed_file(&format!("{uuid}.md")).as_deref(), Some(uuid));
        assert_eq!(note_id_from_changed_file(uuid).as_deref(), Some(uuid));
        assert_eq!(note_id_from_changed_file(&format!("notes/{uuid}.md")), None, "notes/ 前缀 stem 含斜杠判别必败（Electron 同口径）");
        assert_eq!(note_id_from_changed_file("media/x.png"), None);
        assert_eq!(note_id_from_changed_file(".kbmeta/summaries/"), None, "进度标记路径零触碰");
    }

    /// 运行中变更 → dirty 挂账（轮末重估语义数据面）；停止后通知短路。
    #[test]
    fn running_dirty_and_stopped_shortcircuit() {
        let (deps, _fake) = fake_deps(vec![], vec![], false);
        let sched = SummaryScheduler::new(deps);
        sched.state.lock().unwrap().running = true;
        sched.on_notes_changed(&["ffffffff-ffff-ffff-ffff-ffffffffffff.md".into()]);
        assert!(sched.state.lock().unwrap().dirty, "运行中变更 → dirty 挂账");
        sched.stop();
        sched.on_notes_changed(&["aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa.md".into()]);
        // stop 后 on_notes_changed 短路——dirty 保持原值（零新增副作用）
        assert!(sched.state.lock().unwrap().stopped);
    }
}