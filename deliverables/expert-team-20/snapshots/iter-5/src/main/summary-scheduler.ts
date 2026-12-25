/**
 * SummaryScheduler：摘录式摘要首算调度器（0.17.0 批次 1 C92，system-design §5.4 锁定设计）。
 * main 层系统能力（定时器/进程态；core 保持纯 Node 零 Electron，架构 §1.3 边界纪律——
 * BackupScheduler 同族先例：deps 全闭包注入、rebuildVault 后不持陈旧引用）。
 *
 * 机制摘要（§5.4 逐条落地）：
 * - 触发：应用启动（窗口 ready + 首次列表加载后 start()）自动评估——条件 = 库非空且存在
 *   「无有效缓存且非降级标记」笔记（首装/新笔记积压/失效积压统一走此队列）。无手动入口
 *   （批 1 范围克制；队列自愈——spec 未锁手动触发）。
 * - 分片循环：待算队列排序（无缓存者优先——队列成员即全无缓存，组内 updatedAt 降序、
 *   id 升序 tie-break 确定性）；SHARD_SIZE = 10 篇/片；片间 setTimeout(0) 让出事件循环
 *   （单线程主进程礼貌性——UI/IPC 响应优先）；单篇 = notes.readWithMtime（取 body+mtime）
 *   → extractSummary（注入 Tokenizer 2-gram 口径）→ summaries.set（原子写）。
 * - 进度泵（零新频道——Spec §5 C92 复用锁定）：片完成 → 节流泵（≥2s 间隔，SIYUAN_PROGRESS_
 *   THROTTLE_MS=300 节流常量同族思想放大）经既有 kb:changed 推送标记路径 '.kbmeta/summaries/'
 *   ——渲染层 App.tsx onKbChanged → refreshNotes 泵即进度泵：note:list 载荷携带
 *   summaryGen{done,total} + 增量 autoSummaries → 状态栏指示位更新 + 列表卡摘要渐进出现
 *   （无需任何新频道/新轮询定时器——常驻定时器零：空闲态本调度器无任何计时器挂账）。
 * - 取消语义：无取消按钮（设计师 C-8 裁定：系统内部计算非用户批量操作）；应用退出 =
 *   stop() 任务终止，缓存已写部分天然保留（逐篇原子写，中断零半态）；下次启动队列续算
 *   （「无有效缓存」判定天然幂等续传）。
 * - 自愈联动：onNotesChanged（watcher 失效链完成后续算通知——main/index.ts 同址编排）——
 *   运行中置 dirty 轮末重估；空闲时按变更 id 增量入队（新建笔记/失效笔记会话内即得摘要，
 *   不等重启）。笔记已删除（readWithMtime NotFoundError）静默跳过不算生成失败。
 * - 失败披露（DESIGN §5.5 错误态——kb:changed 标记路径族，零新频道）：单篇失败 → 该篇
 *   无缓存条目（摘要行天然隐藏/回落，阅读不阻断）+ 一次性标记披露（每轮首败一次防刷屏）；
 *   全库首算异常 → 分类标记披露（展示面降级隐藏不呈半态）。
 *
 * 并发边界（§5.4）：生成期与用户编辑并发——生成只读笔记 + 写 .kbmeta（watcher 不可见，
 *  无回环）；编辑经 watcher → invalidateChanged 删陈旧缓存 → 本调度器 onNotesChanged 入队
 *  重算。竞态窗口最坏呈现 = 陈旧摘要短暂可见（失效先于转发时序 + 读侧 mtime 兜底——§5.2）。
 *
 * 可测试性：deps 全注入（getServices/pushProgress——BackupScheduler 同款替身约束面）；
 * 片间让出为标准 setTimeout（fake timers 可冲刷）；stop() 清挂账计时器并释放让出中 Promise
 * ——测试结束零残留定时器。单测注入成本高 → test-plan §7 登记 rig/e2e 缺口面（本批无单测）。
 */
import { META_DIR, SUMMARY_FAIL_MARKER_NOTE, SUMMARY_FAIL_MARKER_VAULT, UUID_PATTERN } from '../shared/constants';
import { extractSummary } from '../shared/summary';
import { Tokenizer } from '../core/search/tokenizer';
import { NotFoundError } from '../core/safe-fs';
import type { Note } from '../shared/types';
import type { NoteWithMtime } from '../core/note-service';
import type { SummaryCacheEntry } from '../core/summary-service';

/** 分片大小（篇/片——§5.4 锁定；片间让出事件循环） */
const SHARD_SIZE = 10;
/** 进度泵节流下限（毫秒——≥2s；SIYUAN_PROGRESS_THROTTLE_MS=300 节流常量同族思想放大，
 *  万级库 listAll 重取的最坏间隔有界；38 笔记实库单次 listAll 毫秒级泵开销可忽略——§5.3 披露） */
const PUMP_MIN_INTERVAL_MS = 2000;
/** 进度标记路径（kb:changed 载荷——库内元数据变更语义诚实；.kbmeta 写不触 watcher 无回环） */
const PROGRESS_MARKER = `${META_DIR}/summaries/`;

/** C92 摘要分词器单例（2-gram 口径单一来源——core/search/tokenizer；ipc-handlers
 *  relatedTokenizer 同款先例：无状态实例复用零重建成本） */
const summaryTokenizer = new Tokenizer();
const summaryTokenize = (text: string): string[] => summaryTokenizer.tokenize(text);

/** 笔记服务端口（调度面只读消费——listAll 队列构建 + readWithMtime 单篇生成） */
export interface SchedulerNotesPort {
  listAll(): Promise<Note[]>;
  readWithMtime(id: string): Promise<NoteWithMtime>;
}

/** 摘要缓存服务端口（get 队列判定 + set 原子写——SummaryService 实现面） */
export interface SchedulerSummariesPort {
  get(noteId: string): Promise<SummaryCacheEntry | null>;
  set(noteId: string, entry: Omit<SummaryCacheEntry, 'version'>): Promise<void>;
}

/** 调度器依赖（BackupSchedulerDeps 同构——全闭包注入，测试以替身约束） */
export interface SummarySchedulerDeps {
  /** 当前服务容器访问器（kbRoot 切换 rebuildVault 后不持陈旧引用——main/index.ts 先例） */
  getServices: () => { notes: SchedulerNotesPort; summaries: SchedulerSummariesPort };
  /** 进度/失败披露推送（main/index.ts 以 mainWindow.webContents.send(IPC.KbChanged, files)
   *  注入——既有推送频道零新增；窗口销毁守卫在注入侧闭包） */
  pushProgress: (files: string[]) => void;
}

/** 变更文件名 → 笔记 id（watcher notes/ 目录监听 basename 形态；非 UUID 裸名 null——
 *  与 core/summary-service invalidateChanged 路径口径同族：进度/失败标记路径零触碰） */
function noteIdFromChangedFile(file: string): string | null {
  const normalized = file.replace(/\\/g, '/');
  const stem = normalized.endsWith('.md') ? normalized.slice(0, -3) : normalized;
  return UUID_PATTERN.test(stem) ? stem : null;
}

export class SummaryScheduler {
  private running = false;
  private stopped = false;
  /** 待算队列（笔记 id——原句序无意义，排序在构建期一次完成） */
  private queue: string[] = [];
  private done = 0;
  private total = 0;
  /** 首算进度（note:list 载荷 summaryGen 数据源；null = 空闲无任务——渲染层指示位自清） */
  private progress: { done: number; total: number } | null = null;
  private lastPumpMs = 0;
  /** 片间让出计时器挂账（stop() 清理面——测试结束零残留定时器纪律） */
  private shardTimer: ReturnType<typeof setTimeout> | null = null;
  private shardResolve: (() => void) | null = null;
  /** 单篇失败一次性披露标志（每轮复位——防多败刷屏；StatusBar 5s 自清既有机制配合） */
  private noteFailDisclosed = false;
  /** 运行中变更挂账（轮末重估——自愈「下轮队列重算」§5.4 并发边界口径） */
  private dirty = false;

  constructor(private readonly deps: SummarySchedulerDeps) {}

  /** 当前首算进度（null = 空闲）——note:list 载荷 summaryGen 消费面（ipc-handlers 经 AppContext 注入） */
  getProgress(): { done: number; total: number } | null {
    return this.progress;
  }

  /** 启动评估（应用启动调用一次；队列空 → 空闲零计时器零泵——幂等可重入） */
  start(): void {
    if (this.stopped) return;
    void this.evaluateAndRun(true).catch((err: unknown) => {
      console.error('[summary-scheduler] 首算评估异常:', err);
      this.reportVaultFailure();
    });
  }

  /** watcher 联动自愈通知（invalidateChanged 完成后同址调用——main/index.ts 编排）：
   *  运行中 → dirty 挂账轮末重估；空闲 → 变更 id 增量入队（会话内新建/失效笔记即得摘要） */
  onNotesChanged(files: string[]): void {
    if (this.stopped) return;
    if (this.running) {
      this.dirty = true;
      return;
    }
    const ids: string[] = [];
    for (const file of files) {
      const id = noteIdFromChangedFile(file);
      if (id !== null && !ids.includes(id)) ids.push(id);
    }
    if (ids.length === 0) return; // 非笔记面变更（媒体等）：摘要队列零涉及
    void this.evaluateAndRun(false, ids).catch((err: unknown) => {
      console.error('[summary-scheduler] 增量评估异常:', err);
      this.reportVaultFailure();
    });
  }

  /** 停止（before-quit 清理面——BackupScheduler.stop 同址先例）：置停止位 + 清片间计时器
   *  + 释放让出中 Promise（runShards 经 stopped 守卫退出）；幂等 */
  stop(): void {
    this.stopped = true;
    if (this.shardTimer !== null) {
      clearTimeout(this.shardTimer);
      this.shardTimer = null;
    }
    const resolve = this.shardResolve;
    this.shardResolve = null;
    resolve?.();
  }

  /** 全库失败分类披露（一次性标记——展示面降级隐藏不呈半态；主进程日志留分类细节） */
  private reportVaultFailure(): void {
    if (this.stopped) return;
    this.deps.pushProgress([SUMMARY_FAIL_MARKER_VAULT]);
  }

  /** 队列构建：full = 启动全量评估（listAll −（有效缓存 ∪ 降级标记）——排序：组内
   *  updatedAt 降序、id 升序 tie-break）；incremental = 变更 id 增量（get 判定同一口径） */
  private async buildQueue(full: boolean, changedIds: string[]): Promise<string[]> {
    const services = this.deps.getServices();
    if (!full) {
      const queue: string[] = [];
      for (const id of changedIds) {
        const entry = await services.summaries.get(id);
        if (entry === null && !queue.includes(id)) queue.push(id);
      }
      return queue;
    }
    const notes = await services.notes.listAll();
    const pending: Array<{ id: string; updatedAt: string }> = [];
    for (const note of notes) {
      const entry = await services.summaries.get(note.meta.id);
      if (entry === null) pending.push({ id: note.meta.id, updatedAt: note.meta.updatedAt });
      // 有效缓存命中（含降级标记 text=''）→ 跳过：「无有效缓存且非降级标记」队列口径（§5.4）
    }
    pending.sort((a, b) => {
      if (a.updatedAt !== b.updatedAt) return a.updatedAt < b.updatedAt ? 1 : -1; // updatedAt 降序
      return a.id < b.id ? -1 : a.id > b.id ? 1 : 0; // id 升序 tie-break（确定性）
    });
    return pending.map((p) => p.id);
  }

  /** 评估 + 运行（重入守卫：运行中置 dirty；停止位短路）；全链异常 → 全库失败披露不静默 */
  private async evaluateAndRun(full: boolean, changedIds: string[] = []): Promise<void> {
    if (this.stopped) return;
    if (this.running) {
      this.dirty = true;
      return;
    }
    this.running = true;
    try {
      const queue = await this.buildQueue(full, changedIds);
      if (this.stopped) {
        this.running = false;
        return;
      }
      if (queue.length === 0) {
        // 空队列空闲：零计时器零泵零进度残留（指示位数据源天然 null——完成自清同口径）
        this.running = false;
        this.progress = null;
        return;
      }
      this.queue = queue;
      this.total = queue.length;
      this.done = 0;
      this.noteFailDisclosed = false; // 每轮复位——单篇失败一次性披露语义
      this.progress = { done: 0, total: this.total };
      await this.runShards();
    } catch (err) {
      console.error('[summary-scheduler] 首算执行异常:', err);
      this.running = false;
      this.progress = null;
      this.reportVaultFailure();
    }
  }

  /** 分片循环：SHARD_SIZE 篇/片 → 片间 setTimeout(0) 让出 → 片完成节流泵；终态 finalize */
  private async runShards(): Promise<void> {
    while (this.queue.length > 0 && !this.stopped) {
      const shard = this.queue.splice(0, SHARD_SIZE);
      for (const id of shard) {
        await this.processNote(id);
      }
      this.done += shard.length;
      this.progress = { done: this.done, total: this.total };
      this.pumpProgress(false); // 片完成节流泵（≥2s——快库单次即终泵，见 finalizeRun）
      if (this.queue.length > 0 && !this.stopped) {
        await this.yieldShard(); // 片间让出事件循环（UI/IPC 响应优先——§5.4）
      }
    }
    this.finalizeRun();
  }

  /** 片间让出（setTimeout(0)——挂账计时器 stop() 可清理；释放时清挂账） */
  private yieldShard(): Promise<void> {
    return new Promise<void>((resolve) => {
      this.shardResolve = resolve;
      this.shardTimer = setTimeout(() => {
        this.shardTimer = null;
        this.shardResolve = null;
        resolve();
      }, 0);
    });
  }

  /** 单篇生成（只读笔记 + 独占写侧车——§5.4 并发边界；NotFoundError = 笔记已删静默跳过） */
  private async processNote(id: string): Promise<void> {
    try {
      const services = this.deps.getServices();
      const { note, mtimeMs } = await services.notes.readWithMtime(id);
      const out = extractSummary({ title: note.meta.title, body: note.body, tokenize: summaryTokenize });
      await services.summaries.set(id, {
        noteId: id,
        text: out.text, // 降级条目 text=''（有效标记——避免降级笔记每启动重复检测 §5.2）
        generatedAt: new Date().toISOString(),
        sourceMtimeMs: mtimeMs
      });
    } catch (err) {
      if (err instanceof NotFoundError) return; // 队列竞态期笔记已删（watcher/回收站）：非生成失败
      // 单篇失败：摘要行天然隐藏（无缓存条目——阅读不阻断）+ 一次性披露（每轮首败一次）
      if (!this.noteFailDisclosed) {
        this.noteFailDisclosed = true;
        if (!this.stopped) this.deps.pushProgress([SUMMARY_FAIL_MARKER_NOTE]);
      }
    }
  }

  /** 进度泵（节流 ≥2s；force = 终泵无视节流——完成自清语义：渲染层末次刷新拿到
   *  summaryGen null + 全量 autoSummaries，指示位条件渲染卸载即自清） */
  private pumpProgress(force: boolean): void {
    const now = Date.now();
    if (!force && now - this.lastPumpMs < PUMP_MIN_INTERVAL_MS) return;
    this.lastPumpMs = now;
    if (this.stopped) return;
    this.deps.pushProgress([PROGRESS_MARKER]);
  }

  /** 轮终态：进度清零（指示位自清数据源）+ 终泵 + dirty 重估（自愈「下轮队列重算」） */
  private finalizeRun(): void {
    this.progress = null;
    this.running = false;
    this.pumpProgress(true); // 终泵（stopped 时 pumpProgress 内部短路——退出不披露）
    if (this.dirty && !this.stopped) {
      this.dirty = false;
      void this.evaluateAndRun(true).catch((err: unknown) => {
        console.error('[summary-scheduler] 轮末重估异常:', err);
        this.reportVaultFailure();
      });
    }
  }
}