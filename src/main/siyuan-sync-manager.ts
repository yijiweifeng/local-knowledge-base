/**
 * 思源同步管理器（设计 1.4 / siyuan-sync-manager.ts 类图）。
 * 职责：单任务约束、引擎装配、进度推送、自动推送 30 秒防抖（连续改动合并为一次）、
 * 自动推送常驻提示（getOverview.autoPushHint）。不依赖 electron；
 * 进度推送经 pushProgress 注入（主进程提供窗口广播）。
 * Token 只在本进程内经 getConfig() 读取，不回传渲染层、不打日志、不进同步记录（S7）。
 */
import {
  SIYUAN_AUTO_PUSH_DEBOUNCE_MS
} from '../shared/constants';
import type { SiyuanCancelPayload, SiyuanConfirmPayload, SiyuanStartPayload } from '../shared/ipc';
import type {
  AppConfig,
  SiyuanConnectionResult,
  SiyuanNotebook,
  SiyuanSyncMode,
  SyncAssociation,
  SyncOverview,
  SyncProgress,
  SyncRunSnapshot,
  SyncRunSummary
} from '../shared/types';
import { SiyuanClient, siyuanEndpointFp, siyuanTestedFp } from '../core/siyuan/siyuan-client';
import { SiyuanSyncEngine, type SyncEngineDecision, type SyncEngineOptions } from '../core/siyuan/siyuan-sync-engine';
import { SiyuanSyncStore } from '../core/siyuan/siyuan-sync-store';
import { ValidationError } from '../core/safe-fs';
import type { MediaService } from '../core/media-service';
import type { NoteService } from '../core/note-service';
import type { VaultService } from '../core/vault';

/** 同步引擎所需的核心服务子集（与 CoreServiceBundle 结构兼容；根目录切换后字段原地替换） */
export interface SyncServices {
  vault: VaultService;
  notes: NoteService;
  media: MediaService;
}

export interface SiyuanSyncManagerDeps {
  /** 当前配置（始终为最近一次成功保存的值） */
  getConfig: () => AppConfig;
  /** 持久化配置（整体替换；落盘失败抛错） */
  saveConfig: (next: AppConfig) => void;
  /** 进度推送（主进程注入窗口广播；节流至多每 300ms 一条由引擎侧保证，P0-20） */
  pushProgress: (progress: SyncProgress) => void;
  /** 核心服务包（每次装配引擎时读取，kbRoot 切换后自动跟随） */
  services: SyncServices;
  /** 自动推送防抖毫秒（默认 SIYUAN_AUTO_PUSH_DEBOUNCE_MS=30 秒；测试可注入短值） */
  autoPushDebounceMs?: number;
}

/** 运行是否已到终态（终态后释放单任务占用） */
function isTerminal(state: SyncRunSnapshot['state']): boolean {
  return state === 'completed' || state === 'cancelled' || state === 'failed' || state === 'interrupted';
}

/** 最近一次运行汇总 → 快照（无引擎内存态时的兜底展示） */
function snapshotFromSummary(summary: SyncRunSummary): SyncRunSnapshot {
  return {
    runId: summary.runId,
    direction: summary.direction,
    mode: summary.mode,
    state: summary.state,
    startedAt: summary.startedAt,
    finishedAt: summary.finishedAt,
    confirmReasons: [],
    counts: summary.counts,
    docsWithInboundRefs: 0,
    inboundRefCount: 0,
    message: summary.message
  };
}

/** 当前进行中的运行（预检中 runId 尚未知；waiting-confirm 期间保持占用，单任务约束） */
interface ActiveRun {
  engine: SiyuanSyncEngine;
  runId: string | null;
  mode: SiyuanSyncMode;
}

export class SiyuanSyncManager {
  private readonly deps: SiyuanSyncManagerDeps;
  private active: ActiveRun | null = null;
  private autoTimer: ReturnType<typeof setTimeout> | null = null;
  /** 最近一次运行快照（getOverview 用；引擎释放后仍可展示） */
  private lastSnapshot: SyncRunSnapshot | null = null;
  /** 自动推送常驻提示（最近一次自动运行的 pending；重启后由启动调度的自动推送重算） */
  private lastAutoPending: string[] | null = null;

  constructor(deps: SiyuanSyncManagerDeps) {
    this.deps = deps;
  }

  /** 运行态只读查询（0.17.0 批次 1 C91——自动备份避让门2 判定；active 单任务占用语义同源，
   *  waiting-confirm 期间保持占用同口径） */
  isBusy(): boolean {
    return this.active !== null;
  }

  /** 按当前配置构造客户端；未配置地址抛中文校验错误（未配置时不发任何网络请求） */
  private makeClient(): SiyuanClient {
    const cfg = this.deps.getConfig().siyuan;
    const baseUrl = cfg.baseUrl.trim();
    if (baseUrl.length === 0) {
      throw new ValidationError('请先在设置中填写思源地址');
    }
    return new SiyuanClient({
      baseUrl,
      tokenProvider: () => this.deps.getConfig().siyuan.token
    });
  }

  /** 按当前配置装配同步引擎（每次运行新实例：store 读当前 kbRoot，服务包跟随重建）。
   *  captureRunId：首条进度事件即回传 runId——常规运行的 precheck 直到终态才 resolve，
   *  若等 resolve 才登记 runId，运行期间 getOverview 只能拿到旧快照（顶栏无法显示进行中）。 */
  private makeEngine(captureRunId?: (runId: string) => void): SiyuanSyncEngine {
    const services = this.deps.services;
    return new SiyuanSyncEngine({
      store: new SiyuanSyncStore(this.deps.getConfig().kbRoot),
      client: this.makeClient(),
      notes: services.notes,
      media: services.media,
      vault: services.vault,
      onProgress: (progress) => {
        captureRunId?.(progress.runId);
        this.deps.pushProgress(progress);
      }
    });
  }

  /** 引擎选项：阈值与地址指纹都按当前配置计算（endpointFp 只含地址，守卫 endpointMatches 用） */
  private engineOptions(
    direction: SyncRunSnapshot['direction'],
    mode: SiyuanSyncMode,
    notebookIds?: string[]
  ): SyncEngineOptions {
    const cfg = this.deps.getConfig().siyuan;
    return {
      direction,
      mode,
      notebookIds,
      thresholds: cfg.thresholds,
      endpointFp: siyuanEndpointFp(cfg.baseUrl.trim())
    };
  }

  /** 运行收尾：记快照；终态释放单任务占用；自动运行刷新常驻提示 */
  private track(snap: SyncRunSnapshot, mode: SiyuanSyncMode): SyncRunSnapshot {
    this.lastSnapshot = snap;
    if (isTerminal(snap.state)) {
      // 常驻提示只在自动运行后重算（手动运行不清除：待手动推送事项仍在，下一次自动推送会再评估）
      if (mode === 'auto') this.lastAutoPending = snap.pending ?? null;
      this.active = null;
    }
    return snap;
  }

  // ---- 连接与笔记本（T01 起为真实实现） ----

  /** 测试连接（用已保存的地址与 Token）：结果分类见设计 1.13，并持久化连接状态 */
  async testConnection(): Promise<SiyuanConnectionResult> {
    const cfg = this.deps.getConfig().siyuan;
    const baseUrl = cfg.baseUrl.trim();
    if (baseUrl.length === 0) {
      return { ok: false, kind: 'unreachable', message: '无法连接思源：请先在设置中填写思源地址。' };
    }
    let client: SiyuanClient;
    try {
      client = new SiyuanClient({
        baseUrl,
        tokenProvider: () => this.deps.getConfig().siyuan.token
      });
    } catch {
      return {
        ok: false,
        kind: 'unreachable',
        message: '无法连接思源：请检查地址与端口是否正确、思源是否已启动。'
      };
    }
    const caps = await client.probeCapabilities();
    const result = SiyuanClient.buildConnectionResult(caps);
    this.persistConnection(baseUrl, cfg.token, result);
    return result;
  }

  /**
   * 持久化连接状态：testedFp 只在测试成功时写入（只读与版本过低同样视为未通过，P0-03）；
   * testedAt 含失败的测试（设置页展示用）。落盘失败不影响测试结果返回。
   */
  private persistConnection(baseUrl: string, token: string, result: SiyuanConnectionResult): void {
    try {
      const config = this.deps.getConfig();
      const current = config.siyuan;
      this.deps.saveConfig({
        ...config,
        siyuan: {
          ...current,
          connection: {
            testedFp: result.ok ? siyuanTestedFp(baseUrl, token) : current.connection.testedFp,
            version: result.version ?? current.connection.version,
            notebookCount: result.ok ? result.notebookCount ?? 0 : current.connection.notebookCount,
            readonly: result.kind === 'readonly' ? true : result.ok ? false : current.connection.readonly,
            testedAt: new Date().toISOString()
          }
        }
      });
    } catch {
      // 落盘失败不阻断：下次测试会再写
    }
  }

  /** 笔记本列表（同步面板打开时拉取；已关闭/已加密标记原样透出） */
  async listNotebooks(): Promise<SiyuanNotebook[]> {
    return this.makeClient().lsNotebooks();
  }

  /** 新建笔记本：唯一入口（P0-07），仅用户点击「新建专用笔记本」时经 IPC 到达；不经任何同步路径 */
  async createNotebook(name: string): Promise<SiyuanNotebook> {
    return this.makeClient().createNotebook(name);
  }

  // ---- 同步运行（单任务约束：预检、执行与等待确认期间都占用） ----

  /** 发起同步：预检后返回快照；命中保护时状态为 waiting-confirm（保持占用直到确认或取消） */
  async start(payload: SiyuanStartPayload): Promise<SyncRunSnapshot> {
    if (this.active !== null) {
      throw new ValidationError('已有同步任务在进行');
    }
    // runId 登记双通道：首条进度事件即捕获（预检阶段总览就能取到实时快照），precheck resolve 后兜底
    let handle: ActiveRun | null = null;
    const engine = this.makeEngine((runId) => {
      if (handle !== null && handle.runId === null) handle.runId = runId;
    });
    const active: ActiveRun = { engine, runId: null, mode: payload.mode };
    handle = active;
    this.active = active;
    try {
      const snap = await engine.precheck(this.engineOptions(payload.direction, payload.mode, payload.notebookIds));
      active.runId = snap.runId;
      return this.track(snap, payload.mode);
    } catch (err) {
      this.active = null;
      throw err;
    }
  }

  /** 确认 waiting-confirm 的运行：decision/targetNotebookId/overwriteWithRefs 的校验在引擎侧（中文文案） */
  async confirm(payload: SiyuanConfirmPayload): Promise<SyncRunSnapshot> {
    const active = this.active;
    if (active === null) {
      throw new ValidationError('当前没有等待确认的同步任务');
    }
    if (active.runId !== payload.runId) {
      throw new ValidationError('同步运行不存在或不在等待确认状态');
    }
    const decision: SyncEngineDecision = {
      decision: payload.decision,
      conflictChoice: payload.conflictChoice,
      overwriteLossy: payload.overwriteLossy,
      targetNotebookId: payload.targetNotebookId,
      overwriteWithRefs: payload.overwriteWithRefs
    };
    // 校验失败（缺去向/缺冲突取舍/缺「继续覆盖」）由引擎抛出，运行保持 waiting-confirm
    const snap = await active.engine.resume(payload.runId, decision);
    return this.track(snap, active.mode);
  }

  /** 取消运行：runId 不匹配或无运行时为空操作（幂等） */
  async cancel(payload: SiyuanCancelPayload): Promise<void> {
    const active = this.active;
    if (active === null || active.runId === null || active.runId !== payload.runId) return;
    active.engine.cancel(payload.runId);
    const snap = active.engine.getRun(payload.runId);
    if (snap !== undefined) {
      this.lastSnapshot = snap;
      if (isTerminal(snap.state)) this.active = null;
    }
  }

  /** 应用启动时调度一次自动推送（UNCLEAR 11 裁定：覆盖应用关闭期间的改动）；开关关闭则不调度 */
  onAppReady(): void {
    if (!this.deps.getConfig().siyuan.autoPush) return;
    this.scheduleAutoPush();
  }

  /** watcher 外部变更通知（界面保存或 MCP 写入）：开关开启时进入 30 秒防抖（每次事件重置，连续改动合并为一次） */
  notifyLocalChanged(files: string[]): void {
    void files;
    if (!this.deps.getConfig().siyuan.autoPush) return;
    this.scheduleAutoPush();
  }

  private scheduleAutoPush(): void {
    if (this.autoTimer !== null) clearTimeout(this.autoTimer);
    const timer = setTimeout(() => {
      this.autoTimer = null;
      void this.runAutoPush();
    }, this.deps.autoPushDebounceMs ?? SIYUAN_AUTO_PUSH_DEBOUNCE_MS);
    // 退出前处置（dispose）由 before-quit 负责；unref 防抖定时器不阻塞事件循环收尾
    timer.unref?.();
    this.autoTimer = timer; // 必须记回句柄：否则 dispose/下一次事件无法 clearTimeout
  }

  /** 到点自动推送：单任务占用中或未配置时静默跳过（下一次 watcher 事件会重新调度） */
  private async runAutoPush(): Promise<void> {
    try {
      if (this.active !== null) return;
      const cfg = this.deps.getConfig().siyuan;
      if (cfg.baseUrl.trim().length === 0 || cfg.token.trim().length === 0) return; // 未配置不发网络请求
      // runId 登记双通道（同 start）：首条进度事件即捕获，precheck resolve 后兜底
      let handle: ActiveRun | null = null;
      const engine = this.makeEngine((runId) => {
        if (handle !== null && handle.runId === null) handle.runId = runId;
      });
      const active: ActiveRun = { engine, runId: null, mode: 'auto' };
      handle = active;
      this.active = active;
      const snap = await engine.precheck(this.engineOptions('push', 'auto', undefined));
      active.runId = snap.runId;
      this.track(snap, 'auto');
    } catch {
      // 自动推送失败不弹窗：原因进结果面板与常驻提示，下次事件重新调度
      this.active = null;
    }
  }

  // ---- 同步记录 ----

  private async loadStore(): Promise<SiyuanSyncStore> {
    const store = new SiyuanSyncStore(this.deps.getConfig().kbRoot);
    await store.load();
    return store;
  }

  /** 同步总览：运行态（进行中取引擎实时快照，否则取最近快照/汇总）+ 最近 20 次 + 自动推送常驻提示 */
  async getOverview(): Promise<SyncOverview> {
    const store = await this.loadStore();
    const lastRuns = store.getRecord().lastRuns;
    const latest = lastRuns[0]; // lastRuns 按新→旧存储（引擎 prepend），最近一次在头部
    const liveRun =
      this.active !== null && this.active.runId !== null
        ? this.active.engine.getRun(this.active.runId) ?? this.lastSnapshot
        : this.lastSnapshot;
    return {
      run: liveRun ?? (latest ? snapshotFromSummary(latest) : null),
      lastRuns,
      autoPushHint: this.lastAutoPending !== null && this.lastAutoPending.length > 0
        ? this.lastAutoPending.join('；')
        : null
    };
  }

  /** 批量取笔记的思源关联；未同步的笔记不在返回对象中 */
  async getAssociations(ids: string[]): Promise<Record<string, SyncAssociation>> {
    const store = await this.loadStore();
    const out: Record<string, SyncAssociation> = {};
    for (const id of ids) {
      const assoc = store.getAssociation(id);
      if (assoc) out[id] = assoc;
    }
    return out;
  }

  /** 应用退出前处置（before-quit）：清理防抖定时器；运行中任务记为 interrupted（下次启动可见、再次同步即续跑） */
  dispose(): void {
    if (this.autoTimer !== null) {
      clearTimeout(this.autoTimer);
      this.autoTimer = null;
    }
    const active = this.active;
    this.active = null;
    active?.engine.dispose();
  }
}