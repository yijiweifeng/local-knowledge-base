/**
 * SiyuanSyncEngine：同步引擎编排（设计 1.4 / 1.6–1.12，T03）。
 *
 * 硬约束：
 * - 不 import electron；一切 IO 经构造函数注入（客户端、同步记录、笔记/媒体/目录服务、时钟、睡眠）。
 * - Token 不经过本模块（客户端内部经 tokenProvider 惰性取用）。
 * - 每个远端写操作先落盘意图（state）再发请求，完成后落盘结果（S5）。
 * - 覆盖前 createDocHistory + searchHistory 确认快照入索引，确认不了就不覆盖该篇（S1）。
 * - 删除前 getBlockAttrs 复核身份、含子文档不删（S2 与护栏）。
 * - 自动推送（mode=auto）永不删除；命中任何保护条件零写入并给出常驻提示（S10/S11）。
 * - 失败原因一律映射为简体中文，不透出思源的英文原始报错。
 */
import { createHash, randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import {
  SIYUAN_ATTR_CREATED_AT,
  SIYUAN_ATTR_NOTE_ID,
  SIYUAN_ATTR_SUMMARY,
  SIYUAN_ATTR_SYNCED_HASH,
  SIYUAN_ATTR_SYNCED_UPDATED,
  SIYUAN_ATTR_TYPE,
  SIYUAN_ATTR_URL,
  SIYUAN_ATTR_VAULT_ID,
  SIYUAN_DOC_ID_PATTERN,
  SIYUAN_LAST_RUNS_MAX,
  SIYUAN_SQL_IN_BATCH,
  UUID_PATTERN
} from '../../shared/constants';
import type {
  Note,
  NoteType,
  SiyuanNotebook,
  SiyuanSyncDirection,
  SiyuanSyncMode,
  SiyuanThresholds,
  SyncConfirmReason,
  SyncPlan,
  SyncPlanItem,
  SyncPhase,
  SyncProgress,
  SyncRunCounts,
  SyncRunIssue,
  SyncRunSnapshot,
  SyncRunSummary
} from '../../shared/types';
import type { SiyuanConfirmDecision } from '../../shared/ipc';
import { SiyuanError, SiyuanClient, type CreatedDocInfo } from './siyuan-client';
import { SiyuanSyncStore, type SiyuanSyncRecord, type SyncItemRecord } from './siyuan-sync-store';
import {
  buildIdInClause,
  computeDeletePermit,
  noteFingerprint,
  planSync,
  type DeleteGuardContext,
  type PlanInput,
  type PlanNotebook,
  type PlanRemoteDoc
} from './siyuan-sync-planner';
import {
  composeSiyuanBody,
  extractLocalMediaRefs,
  extractRemoteAssetRefs,
  fromSiyuanMarkdown,
  newDocId as makeDocId,
  sanitizeDocTitle,
  sanitizeTags,
  toSiyuanMarkdown,
  type ConversionResult,
  type MediaMapping,
  type RemoteAssetRef
} from './siyuan-convert';
import { ConflictError, ValidationError } from '../safe-fs';
import type { NoteService } from '../note-service';
import type { MediaService } from '../media-service';
import type { VaultService } from '../vault';

// ---- 对外类型 ----

/** 一次同步的发起参数（管理器从配置与面板输入汇总） */
export interface SyncEngineOptions {
  direction: SiyuanSyncDirection;
  mode: SiyuanSyncMode;
  /** 拉取范围：勾选的笔记本 ID（pull 必填；P0-15） */
  notebookIds?: string[];
  /** 保护阈值（来自配置，P1-05 可调） */
  thresholds: SiyuanThresholds;
  /** 当前思源地址指纹（守卫 endpointMatches 的输入；由主进程按配置计算） */
  endpointFp: string;
}

/** waiting-confirm 之后的用户决定（1.7 按钮映射 + 冲突取舍 + S8/S11 覆盖选项） */
export interface SyncEngineDecision {
  decision: SiyuanConfirmDecision;
  conflictChoice?: 'local' | 'siyuan';
  overwriteLossy?: boolean;
  targetNotebookId?: string;
  overwriteWithRefs?: boolean;
}

/** 引擎依赖（全部构造函数注入；测试以假思源与真实临时目录装配） */
export interface SyncEngineDeps {
  store: SiyuanSyncStore;
  client: SiyuanClient;
  notes: NoteService;
  media: MediaService;
  vault: VaultService;
  /** 时钟注入（时间戳与进度节流） */
  now?: () => Date;
  /** 文档 ID 生成（幂等重试以笔记 ID 作 entropy） */
  newDocId?: (now: Date, entropy?: string) => string;
  /** 毫秒睡眠（删除后等待历史索引提交；测试注入 0） */
  sleep?: (ms: number) => Promise<void>;
  /** 下载临时目录（默认系统临时目录） */
  tempDir?: string;
  onProgress: (progress: SyncProgress) => void;
  progressThrottleMs?: number;
}

// ---- 内部类型 ----

interface RunContext {
  runId: string;
  direction: SiyuanSyncDirection;
  mode: SiyuanSyncMode;
  options: SyncEngineOptions;
  snapshot: SyncRunSnapshot;
  /** 预检产出（waiting-confirm 时留存，确认后按用户选择重规划） */
  plan: SyncPlan | null;
  input: PlanInput | null;
  /** docId → 思源当前标题（改名比较，P0-06） */
  docTitles: Map<string, string>;
  noteTitles: Map<string, string>;
  /** scan 时的本地笔记快照（媒体预检与写入阶段复用） */
  notes: Note[];
  /** 本地回收站中的笔记 ID（trash-local 幂等判定） */
  trashNoteIds: string[];
  /** docId → 思源快照文档行（拉取建笔记与推送写回位置用） */
  remoteDocs: Map<string, PlanRemoteDoc>;
  /** 本次已删除的思源文档 ID（删除后数据历史复核用，S1） */
  deletedDocIds: string[];
  /** 本次写入触碰过的文档 ID（verify 阶段收尾用） */
  touchedDocIds: string[];
  tzOffsetMinutes: number;
  tzProbeFailed: boolean;
  notebooks: SiyuanNotebook[];
  /** 本次是否由思源侧重建（1.8） */
  rebuiltThisRun: boolean;
  identityUntrustedAtLoad: boolean;
  overwriteWithRefs: boolean;
  decision?: SyncEngineDecision;
  abort?: AbortController;
  issues: SyncRunIssue[];
  mediaCount: number;
  mediaBytes: number;
  /** 本次拉取命中的降级检测篇数（P0-14：结果消息汇总「N 篇含未能完整转换的内容」） */
  lossyDocCount: number;
  successCount: number;
  failCount: number;
  doneCount: number;
  totalWrite: number;
  phase: SyncPhase;
  lastProgressAt: number;
  startedAtMs: number;
  finished: boolean;
}

const DEFAULT_PROGRESS_THROTTLE_MS = 300;

// ---- 纯辅助 ----

/** 思源 14 位本地时间戳 → ISO 8601 UTC（按思源机器时区偏移换算，P0-17） */
export function stampToIso(stamp: string, offsetMinutes: number): string {
  if (!/^\d{14}$/.test(stamp)) return '';
  const y = Number(stamp.slice(0, 4));
  const mo = Number(stamp.slice(4, 6));
  const d = Number(stamp.slice(6, 8));
  const h = Number(stamp.slice(8, 10));
  const mi = Number(stamp.slice(10, 12));
  const s = Number(stamp.slice(12, 14));
  const localMs = Date.UTC(y, mo - 1, d, h, mi, s);
  return new Date(localMs - offsetMinutes * 60_000).toISOString();
}

/** ID 列表按单批上限切分（S9：每批 ≤ SIYUAN_SQL_IN_BATCH） */
function chunkIds(ids: string[]): string[][] {
  const out: string[][] = [];
  for (let i = 0; i < ids.length; i += SIYUAN_SQL_IN_BATCH) {
    out.push(ids.slice(i, i + SIYUAN_SQL_IN_BATCH));
  }
  return out;
}

/** S9：单 ID 拼入 SQL 前必须通过形态校验 */
function assertDocId(id: string): string {
  if (!SIYUAN_DOC_ID_PATTERN.test(id)) {
    throw new Error(`思源文档 ID 不合法，拒绝拼接 SQL：${id}`);
  }
  return id;
}

/** 引擎 SQL 模板（与假思源 simSql 的形态一一对应；IN 列表只经 buildIdInClause 校验拼接） */
const SqlTemplates = {
  docRowsByIds(ids: string[]): string {
    return (
      `SELECT id, updated, content AS title, box, hpath, parent_id FROM blocks ` +
      `WHERE type = 'd' AND id IN (${buildIdInClause(ids)}) ORDER BY id LIMIT ${SIYUAN_SQL_IN_BATCH}`
    );
  },
  docRowsByBoxes(boxIds: string[], offset: number): string {
    return (
      `SELECT id, updated, content AS title, box, hpath, parent_id FROM blocks ` +
      `WHERE type = 'd' AND box IN (${buildIdInClause(boxIds)}) ORDER BY id LIMIT ${SIYUAN_SQL_IN_BATCH} OFFSET ${offset}`
    );
  },
  attrsByName(name: string, offset: number): string {
    if (!/^custom-kb-[a-z-]+$/.test(name)) {
      throw new Error(`属性名不合法，拒绝拼接 SQL：${name}`);
    }
    return (
      `SELECT block_id, name, value FROM attributes WHERE name = '${name}' ` +
      `ORDER BY block_id LIMIT ${SIYUAN_SQL_IN_BATCH} OFFSET ${offset}`
    );
  },
  refsByDocIds(ids: string[]): string {
    return (
      `SELECT def_block_root_id AS doc_id, COUNT(DISTINCT block_id) AS ref_count FROM refs ` +
      `WHERE def_block_root_id IN (${buildIdInClause(ids)}) AND def_block_id <> def_block_root_id ` +
      `AND root_id <> def_block_root_id GROUP BY def_block_root_id ORDER BY def_block_root_id LIMIT ${SIYUAN_SQL_IN_BATCH}`
    );
  },
  childCount(docId: string): string {
    return `SELECT COUNT(*) AS child_count FROM blocks WHERE parent_id = '${assertDocId(docId)}' LIMIT 1`;
  },
  attrsByBlockIds(ids: string[]): string {
    return (
      `SELECT block_id, name, value FROM attributes WHERE block_id IN (${buildIdInClause(ids)}) ` +
      `ORDER BY block_id, name LIMIT ${SIYUAN_SQL_IN_BATCH}`
    );
  },
  // ---- P0-14 降级检测（设计 1.9，拉取时逐篇执行；三条语句集中在规则表，R8：真实取样后只改这里） ----
  /** ① 无法完整转换的块类型计数（blocks 表 root_id 列归属文档；类型清单见 LOSSY_BLOCK_TYPES） */
  lossyBlockTypeCounts(docId: string): string {
    const typeList = LOSSY_BLOCK_TYPES.map((t) => `'${t}'`).join(', ');
    return (
      `SELECT type AS block_type, COUNT(*) AS cnt FROM blocks ` +
      `WHERE root_id = '${assertDocId(docId)}' AND type IN (${typeList}) ` +
      `GROUP BY type ORDER BY type LIMIT ${LOSSY_BLOCK_TYPES.length}`
    );
  },
  /** ② 指向文档外的块引用计数（refs 表列语义见设计 1.2 3b：root_id=发起文档，def_block_root_id=被引用块所在文档） */
  outboundRefCount(docId: string): string {
    const id = assertDocId(docId);
    return (
      `SELECT COUNT(*) AS outbound_ref_count FROM refs ` +
      `WHERE root_id = '${id}' AND def_block_root_id <> '${id}' LIMIT 1`
    );
  },
  /** ③ 闪卡属性计数（attributes 表 name=闪卡属性、root_id=文档；属性名见 RIFF_DECK_ATTR） */
  riffDeckAttrCount(docId: string): string {
    if (!/^custom-[a-z-]+$/.test(RIFF_DECK_ATTR)) {
      throw new Error(`属性名不合法，拒绝拼接 SQL：${RIFF_DECK_ATTR}`);
    }
    return (
      `SELECT COUNT(*) AS riff_deck_count FROM attributes ` +
      `WHERE name = '${RIFF_DECK_ATTR}' AND root_id = '${assertDocId(docId)}' LIMIT 1`
    );
  }
};

// ---- P0-14 降级检测规则表（设计 1.9 / R8：集中可改，真实环境取样后只改这些常量与 SqlTemplates） ----

/** 无法用本地 Markdown 完整表达的块类型（思源 blocks 表 type 列取值；设计 1.9 逐字清单） */
const LOSSY_BLOCK_TYPES: readonly string[] = [
  's',
  'av',
  'iframe',
  'widget',
  'query_embed',
  'mindmap',
  'tabs',
  'callout'
];

/** 块类型 → 中文标签（正文说明与结果条目用；措辞取样后可集中调整） */
const LOSSY_BLOCK_TYPE_LABELS: Readonly<Record<string, string>> = {
  s: '超级块',
  av: '音视频块',
  iframe: '嵌入块',
  widget: '挂件',
  query_embed: '数据库',
  mindmap: '画板',
  tabs: '超级块分组',
  callout: '提示块'
};

/**
 * 闪卡属性名（设计 1.9：attributes 中 custom-riff-decks 的计数）。
 * v3.9.0 同期引入的新闪卡格式存储方式【未核实】，真实环境取样后在此调整（验证清单 C2）。
 */
const RIFF_DECK_ATTR = 'custom-riff-decks';

/** 正文顶部降级说明的固定标记（幂等识别：重复拉取或远端带回旧说明时替换而不是叠加） */
const LOSSY_NOTICE_MARKER = '【拉取降级说明】';

/** P0-14 降级检测结果（设计 1.9：三类汇总检测任一命中 → lossy） */
interface LossyDetection {
  /** 是否命中任意一项 */
  lossy: boolean;
  /** 命中明细（简体中文「类型：N 处」，进正文说明与结果条目） */
  details: string[];
}

/** 组装正文顶部的可见说明（设计 1.9：固定标记行 + 逐条类型与数量） */
function buildLossyNotice(details: string[]): string {
  const lines = [
    `> ${LOSSY_NOTICE_MARKER}本篇含未能完整转换的内容，已按可读文本保留；请在思源中核对原文，推送本篇默认会被跳过。`
  ];
  for (const d of details) lines.push(`> - ${d}`);
  return lines.join('\n');
}

/** 剥离正文顶部已有的降级说明（按固定标记识别；说明块 = 标记行起连续的引用行） */
function stripLossyNotice(markdown: string): string {
  const lines = markdown.split('\n');
  let i = 0;
  while (i < lines.length && lines[i].trim().length === 0) i++; // 跳过开头空行
  if (i >= lines.length || !lines[i].includes(LOSSY_NOTICE_MARKER)) return markdown;
  let j = i;
  while (j < lines.length && lines[j].trimStart().startsWith('>')) j++;
  const rest = lines.slice(j);
  let k = 0;
  while (k < rest.length && rest[k].trim().length === 0) k++; // 去掉说明块后残留的开头空行
  return rest.slice(k).join('\n');
}

/**
 * 统一说明条目：SQL 检测明细 + 静态识别兜底。
 * siyuan:// 超链接不进 refs 表（设计 1.9 边界表），refs 检测未覆盖时以静态计数补一行。
 */
function lossyNoticeParts(conv: ConversionResult, detection: LossyDetection): string[] {
  const parts: string[] = [...detection.details];
  const refCovered = detection.details.some((d) => d.startsWith('指向文档外的块引用'));
  if (conv.lossy && !refCovered) {
    const staticCount = conv.issues.filter((m) => m.startsWith('含思源块引用')).length;
    parts.push(staticCount > 0 ? `思源块引用/嵌入链接：${staticCount} 处` : '思源专有形态（块引用/嵌入等）');
  }
  return parts;
}

/** 结果列表的降级说明条目（设计 1.12 issues 通道；文案与既有降级说明风格一致） */
function lossyIssueMessage(parts: string[]): string {
  return `含未能完整转换的内容：${parts.join('；')}；正文顶部已加说明，推送本篇默认会被跳过`;
}

function emptyCounts(): SyncRunCounts {
  return { added: 0, updated: 0, deleted: 0, conflicts: 0, skipped: 0, mediaCount: 0, mediaBytes: 0 };
}

/** 思源侧标签串 → 本地标签列表（拉取方向；分隔符兼容「、」与逗号） */
function parseRemoteTags(raw: string | undefined): string[] {
  if (raw === undefined || raw.trim().length === 0) return [];
  return raw
    .split(/[、,]/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0);
}

/** custom-kb-type 属性 → 笔记类型（非法值回退 note） */
function parseNoteType(raw: string | undefined): NoteType {
  return raw === 'note' || raw === 'link' || raw === 'video' || raw === 'music' ? raw : 'note';
}

const defaultSleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

// ---- 引擎 ----

export class SiyuanSyncEngine {
  private readonly deps: SyncEngineDeps;
  private readonly contexts = new Map<string, RunContext>();
  private currentRunId: string | null = null;

  constructor(deps: SyncEngineDeps) {
    this.deps = deps;
  }

  private now(): Date {
    return this.deps.now ? this.deps.now() : new Date();
  }

  private nowIso(): string {
    return this.now().toISOString();
  }

  /** 是否有进行中的运行（管理器单任务约束用） */
  hasActiveRun(): boolean {
    return this.currentRunId !== null;
  }

  getRun(runId: string): SyncRunSnapshot | undefined {
    return this.contexts.get(runId)?.snapshot;
  }

  /** 当前运行 ID（管理器映射快照用） */
  getCurrentRunId(): string | null {
    return this.currentRunId;
  }

  // ---- 预检（设计 1.4：connect → scan；命中保护停 waiting-confirm，否则直接执行） ----

  async precheck(options: SyncEngineOptions): Promise<SyncRunSnapshot> {
    const runId = randomUUID();
    if (options.direction === 'pull' && (options.notebookIds === undefined || options.notebookIds.length === 0)) {
      throw new ValidationError('请至少勾选一个笔记本再开始拉取');
    }
    const ctx: RunContext = {
      runId,
      direction: options.direction,
      mode: options.mode,
      options,
      snapshot: {
        runId,
        direction: options.direction,
        mode: options.mode,
        state: 'prechecking',
        startedAt: this.nowIso(),
        confirmReasons: [],
        counts: emptyCounts(),
        docsWithInboundRefs: 0,
        inboundRefCount: 0
      },
      plan: null,
      input: null,
      docTitles: new Map(),
      noteTitles: new Map(),
      notes: [],
      trashNoteIds: [],
      remoteDocs: new Map(),
      deletedDocIds: [],
      touchedDocIds: [],
      tzOffsetMinutes: -this.now().getTimezoneOffset(),
      tzProbeFailed: false,
      notebooks: [],
      rebuiltThisRun: false,
      identityUntrustedAtLoad: false,
      overwriteWithRefs: false,
      issues: [],
      mediaCount: 0,
      mediaBytes: 0,
      lossyDocCount: 0,
      successCount: 0,
      failCount: 0,
      doneCount: 0,
      totalWrite: 0,
      phase: 'connect',
      lastProgressAt: 0,
      startedAtMs: Date.now(),
      finished: false
    };
    this.contexts.set(runId, ctx);
    this.currentRunId = runId;
    this.emit(ctx, 'connect', 0, 0, '正在连接思源…');

    try {
      // connect：探测能力（只读实例推送与拉取都不可发起，UNCLEAR 第 5 条）
      const caps = await this.deps.client.probeCapabilities();
      if (!caps.ok) {
        const result = SiyuanClient.buildConnectionResult(caps);
        throw new EngineAbort(result.ok ? '无法连接思源' : result.message, false);
      }
      if (caps.readonly) {
        throw new EngineAbort('已连接，但该实例为只读模式：无法推送，也无法拉取', false);
      }
      ctx.tzOffsetMinutes = caps.timezoneOffsetMinutes ?? -this.now().getTimezoneOffset();
      ctx.tzProbeFailed = caps.timezoneProbeFailed;
      ctx.notebooks = caps.notebooks;

      // scan：同步记录、本地清单、思源快照、保护上下文
      this.setPhase(ctx, 'scan');
      const scan = await this.scan(ctx);
      ctx.input = scan.input;
      const plan = planSync(scan.input);
      ctx.plan = plan;
      ctx.docTitles = scan.docTitles;

      // 裁定⑭：去向笔记本已被关闭或删除 → 引擎级 target-unconfirmed（计划器只管空去向）
      if (
        ctx.direction === 'push' &&
        scan.recordTarget !== '' &&
        !this.isNotebookUsable(ctx, scan.recordTarget)
      ) {
        if (!plan.confirmReasons.includes('target-unconfirmed')) {
          plan.confirmReasons = [...plan.confirmReasons, 'target-unconfirmed' as SyncConfirmReason].sort(
            (a, b) => REASON_ORDER.indexOf(a) - REASON_ORDER.indexOf(b)
          );
        }
      }

      this.applyPlanToSnapshot(ctx, plan, scan.rebuiltClaimed);
      // 推送方向的媒体预检：需要上传的文件数与总字节（预览与结果都展示）
      if (ctx.direction === 'push') {
        const planned = await this.countPlannedMedia(ctx, plan);
        ctx.mediaCount = planned.count;
        ctx.mediaBytes = planned.bytes;
        ctx.snapshot.counts = { ...ctx.snapshot.counts, mediaCount: planned.count, mediaBytes: planned.bytes };
      }
      const reasons = plan.confirmReasons;

      if (reasons.length === 0) {
        // 常规小范围变更：自动继续执行（P0-10「一次点击即完成」）
        return await this.execute(ctx);
      }
      if (ctx.mode === 'auto') {
        // S10/S11：自动推送命中任何保护 → 零写入 + 常驻提示
        return this.pauseAuto(ctx, plan);
      }
      // 等待确认：运行保持「进行中」（currentRunId 不清、不写 lastRuns），
      // 单任务约束与退出中断标记都依赖它；取消与确认路径各自收尾。
      ctx.snapshot.state = 'waiting-confirm';
      ctx.snapshot.finishedAt = undefined;
      ctx.snapshot.issues = this.previewIssues(ctx, plan);
      return { ...ctx.snapshot };
    } catch (err) {
      return this.failRun(ctx, err);
    }
  }

  // ---- 确认后续跑（waiting-confirm → running → completed） ----

  async resume(runId: string, decision: SyncEngineDecision): Promise<SyncRunSnapshot> {
    const ctx = this.contexts.get(runId);
    if (ctx === undefined || ctx.snapshot.state !== 'waiting-confirm' || ctx.plan === null || ctx.input === null) {
      throw new ValidationError('同步运行不存在或不在等待确认状态');
    }
    const plan = ctx.plan;
    const reasons = plan.confirmReasons;

    // S11：命中内部块引用必须带「继续覆盖」，否则拒绝并停留在 waiting-confirm
    if (reasons.includes('inbound-refs') && decision.overwriteWithRefs !== true) {
      throw new ValidationError('该运行包含内部块被引用的文档，请点击「继续覆盖」确认后才会写入');
    }
    // 冲突未取舍：必须选「以本地为准 / 以思源为准」（一次选择作用于全部冲突篇，P0-11）
    if (reasons.includes('conflict') && decision.conflictChoice === undefined) {
      throw new ValidationError('请选择冲突处理方向：以本地为准还是以思源为准');
    }
    // P0-07：去向未确认时必须带 targetNotebookId
    let targetNotebookId: string | undefined;
    if (reasons.includes('target-unconfirmed')) {
      const t = decision.targetNotebookId?.trim() ?? '';
      if (t.length === 0) throw new ValidationError('请选择去向笔记本');
      // ctx.notebooks 是预检时的快照：去向可能是预检之后新建的专用笔记本 → 查不到时刷新一次再复核
      if (!this.isNotebookUsable(ctx, t)) {
        ctx.notebooks = await this.deps.client.lsNotebooks();
      }
      if (!this.isNotebookUsable(ctx, t)) throw new ValidationError('去向笔记本不存在或已关闭，请重新选择');
      targetNotebookId = t;
    }
    // 删除决定映射（1.7 表）：skip-deletes 与阈值下的 confirm 都由 deletesExcluded 统一剔除
    const hasDeletes = plan.counts.deleted > 0;

    ctx.decision = { ...decision, targetNotebookId };
    ctx.overwriteWithRefs = decision.overwriteWithRefs === true;
    if (targetNotebookId !== undefined) {
      ctx.snapshot.message = undefined;
    }

    // 按用户选择重规划（计划器是纯函数，重放成本低）
    const replanInput: PlanInput = {
      ...ctx.input,
      record: {
        ...ctx.input.record,
        target: targetNotebookId ?? ctx.input.record.target
      },
      conflictChoice: decision.conflictChoice,
      overwriteLossy: decision.overwriteLossy === true ? true : ctx.input.overwriteLossy
    };
    const replanned = planSync(replanInput);
    ctx.plan = replanned;
    ctx.input = replanInput;
    this.applyPlanToSnapshot(ctx, replanned, ctx.rebuiltThisRun);

    // 删除项按决定剔除（skip-deletes / 阈值下的 confirm）
    if (hasDeletes && this.deletesExcluded(ctx)) {
      const removed = replanned.items.filter((i) => i.action === 'delete-remote' || i.action === 'trash-local');
      ctx.plan = {
        ...replanned,
        items: replanned.items.filter((i) => i.action !== 'delete-remote' && i.action !== 'trash-local')
      };
      const permitReason = this.deleteBlockedReason(ctx);
      for (const item of removed) {
        this.addIssue(ctx, item, permitReason ?? '按你的选择，本次未执行删除');
      }
      ctx.snapshot.counts = this.countsFromPlan(ctx.plan);
    } else if (!replanned.deleteAllowed && replanned.counts.deleted > 0) {
      // deleteAllowed=false：删除候选全部不执行，结果说明原因（保护①③④⑤）
      const permitReason = this.deleteBlockedReason(ctx);
      ctx.plan = {
        ...replanned,
        items: replanned.items.filter((i) => i.action !== 'delete-remote' && i.action !== 'trash-local')
      };
      for (const item of replanned.items) {
        if (item.action === 'delete-remote' || item.action === 'trash-local') {
          this.addIssue(ctx, item, permitReason ?? '本次未执行删除');
        }
      }
      ctx.snapshot.counts = this.countsFromPlan(ctx.plan);
    }

    return await this.execute(ctx);
  }

  /** 取消（幂等；waiting-confirm 与 running 都适用） */
  cancel(runId: string): void {
    const ctx = this.contexts.get(runId);
    if (ctx === undefined || ctx.finished) return;
    if (this.currentRunId === runId) this.currentRunId = null;
    if (ctx.snapshot.state === 'waiting-confirm') {
      ctx.snapshot.state = 'cancelled';
      ctx.snapshot.finishedAt = this.nowIso();
      ctx.snapshot.message = '已取消，两侧零写入';
      ctx.finished = true;
      this.persistRunSummary(ctx);
      return;
    }
    ctx.abort?.abort();
  }

  /** 应用退出前处置：运行落为 interrupted（下次启动可见，再次同步即续跑，1.12） */
  markInterrupted(): void {
    const runId = this.currentRunId;
    if (runId === null) return;
    const ctx = this.contexts.get(runId);
    if (ctx === undefined || ctx.finished) return;
    ctx.abort?.abort();
    ctx.snapshot.state = 'interrupted';
    ctx.snapshot.finishedAt = this.nowIso();
    ctx.snapshot.message = `上次同步被中断（已完成 ${ctx.doneCount}/${ctx.totalWrite}）`;
    ctx.finished = true;
    this.currentRunId = null;
    this.persistRunSummary(ctx);
    void this.deps.store.save().catch(() => undefined);
  }

  dispose(): void {
    this.markInterrupted();
    this.contexts.clear();
  }

  // ---- 进度与收尾 ----

  private setPhase(ctx: RunContext, phase: SyncPhase): void {
    ctx.phase = phase;
  }

  private emit(ctx: RunContext, phase: SyncPhase, current: number, total: number, message?: string, currentItem?: string): void {
    const throttle = this.deps.progressThrottleMs ?? DEFAULT_PROGRESS_THROTTLE_MS;
    const nowMs = Date.now();
    // 阶段切换与最后一帧不节流，常规进度每 300ms 至多一条（P0-20）
    if (!ctx.finished && nowMs - ctx.lastProgressAt < throttle && message === undefined) return;
    ctx.lastProgressAt = nowMs;
    const percent = total > 0 ? Math.min(100, Math.round((current / total) * 100)) : null;
    const progress: SyncProgress = {
      runId: ctx.runId,
      phase,
      current,
      total,
      percent,
      successCount: ctx.successCount,
      failCount: ctx.failCount,
      currentItem,
      message
    };
    ctx.snapshot.progress = progress;
    this.deps.onProgress(progress);
  }

  private applyPlanToSnapshot(ctx: RunContext, plan: SyncPlan, rebuiltClaimed: boolean): void {
    ctx.snapshot.confirmReasons = plan.confirmReasons;
    ctx.snapshot.counts = this.countsFromPlan(plan);
    ctx.snapshot.docsWithInboundRefs = plan.items.filter(
      (i) => (i.action === 'update' || i.conflict === true) && (i.inboundRefCount ?? 0) > 0
    ).length;
    ctx.snapshot.inboundRefCount = plan.items.reduce(
      (sum, i) => sum + ((i.action === 'update' || i.conflict === true) ? (i.inboundRefCount ?? 0) : 0),
      0
    );
    // 逐篇明细（预览可展开文档标题与引用处数、点击定位，S11）
    ctx.snapshot.inboundDocs = plan.items
      .filter((i) => (i.action === 'update' || i.conflict === true) && (i.inboundRefCount ?? 0) > 0)
      .map((i) => ({
        noteId: i.noteId,
        docId: i.docId,
        title: ctx.docTitles.get(i.docId ?? '') ?? ctx.noteTitles.get(i.noteId),
        refCount: i.inboundRefCount ?? 0
      }));
    if (rebuiltClaimed) {
      ctx.snapshot.message = undefined; // 预览提示文案由管理器汇总（UNCLEAR 第 3 条）
    }
  }

  private countsFromPlan(plan: SyncPlan): SyncRunCounts {
    const base = emptyCounts();
    return {
      ...base,
      added: plan.counts.added,
      updated: plan.counts.updated,
      deleted: plan.counts.deleted,
      conflicts: plan.counts.conflicts,
      skipped: plan.counts.skipped
    };
  }

  private addIssue(ctx: RunContext, item: { noteId?: string; docId?: string }, message: string): void {
    this.addIssueRaw(ctx, item, message);
    ctx.snapshot.counts = { ...ctx.snapshot.counts, skipped: ctx.snapshot.counts.skipped + 1 };
  }

  /** 只记问题、不计入跳过数（标题/标签清洗说明、转换降级说明等） */
  private addIssueRaw(ctx: RunContext, item: { noteId?: string; docId?: string }, message: string): void {
    ctx.issues.push({
      noteId: item.noteId,
      docId: item.docId,
      title: item.noteId !== undefined ? ctx.noteTitles.get(item.noteId) : undefined,
      message
    });
  }

  private isNotebookUsable(ctx: RunContext, notebookId: string): boolean {
    const nb = ctx.notebooks.find((n) => n.id === notebookId);
    return nb !== undefined && !nb.closed && !nb.encrypted;
  }

  /** 删除项是否被用户决定剔除（skip-deletes；阈值下 confirm 等同不删除） */
  private deletesExcluded(ctx: RunContext): boolean {
    const decision = ctx.decision?.decision;
    if (decision === 'skip-deletes') return true;
    if (decision === 'confirm' && ctx.plan?.batchDeleteProtected === true) return true;
    return false;
  }

  /** deleteAllowed=false 时的中文原因（复用计划器的许可判定） */
  private deleteBlockedReason(ctx: RunContext): string | undefined {
    if (ctx.input === null) return undefined;
    return computeDeletePermit(ctx.input.guards).reason;
  }

  private failRun(ctx: RunContext, err: unknown): SyncRunSnapshot {
    ctx.snapshot.state = 'failed';
    ctx.snapshot.finishedAt = this.nowIso();
    ctx.snapshot.message = mapErrorMessage(err);
    ctx.finished = true;
    this.currentRunId = ctx.runId === this.currentRunId ? null : this.currentRunId;
    this.persistRunSummary(ctx);
    void this.deps.store.save().catch(() => undefined);
    return { ...ctx.snapshot };
  }

  private persistRunSummary(ctx: RunContext): void {
    const summary: SyncRunSummary = {
      runId: ctx.runId,
      direction: ctx.direction,
      mode: ctx.mode,
      state: ctx.snapshot.state,
      startedAt: ctx.snapshot.startedAt,
      finishedAt: ctx.snapshot.finishedAt,
      counts: { ...ctx.snapshot.counts },
      message: ctx.snapshot.message
    };
    const rec = this.deps.store.getRecord();
    rec.lastRuns = [summary, ...rec.lastRuns].slice(0, SIYUAN_LAST_RUNS_MAX);
    void this.deps.store.save().catch(() => undefined);
  }

  /** 自动推送命中保护：零写入 + 常驻提示（S10/S11） */
  private pauseAuto(ctx: RunContext, plan: SyncPlan): SyncRunSnapshot {
    const pending: string[] = [];
    if (plan.counts.deleted > 0) pending.push(`${plan.counts.deleted} 篇删除待手动推送`);
    if (plan.counts.conflicts > 0) pending.push(`自动推送已暂停：${plan.counts.conflicts} 篇冲突待处理`);
    const docsWithRefs = plan.items.filter(
      (i) => (i.action === 'update' || i.conflict === true) && (i.inboundRefCount ?? 0) > 0
    ).length;
    if (docsWithRefs > 0) {
      pending.push(`自动推送已暂停：${docsWithRefs} 篇文档的内部段落被引用，待手动推送确认`);
    }
    if (plan.confirmReasons.includes('first-sync')) pending.push('自动推送已暂停：首次同步需手动确认');
    if (plan.confirmReasons.includes('target-unconfirmed')) pending.push('自动推送已暂停：请先确认推送去向笔记本');
    if (plan.confirmReasons.includes('large-scale')) {
      pending.push(`自动推送已暂停：变更规模较大（更新 ${plan.counts.updated} 篇 / 新增 ${plan.counts.added} 篇），需手动确认`);
    }
    ctx.snapshot.state = 'completed';
    ctx.snapshot.counts = emptyCounts();
    ctx.snapshot.pending = pending;
    ctx.snapshot.issues = this.previewIssues(ctx, plan);
    ctx.snapshot.message = pending[0] ?? '自动推送已暂停';
    ctx.finished = true;
    this.currentRunId = null;
    this.persistRunSummary(ctx);
    return { ...ctx.snapshot };
  }

  // ---- scan：本地清单、身份重建、思源快照、护栏上下文（设计 1.4/1.8/1.9，S2–S4） ----

  private async scan(
    ctx: RunContext
  ): Promise<{ input: PlanInput; docTitles: Map<string, string>; recordTarget: string; rebuiltClaimed: boolean }> {
    const deps = this.deps;
    const load = await deps.store.load();
    const rec = load.record;
    ctx.identityUntrustedAtLoad = load.identityUntrusted;
    // 首次同步生成本库身份 ID（P0-08：记录丢失后也是先新造、再按 1.8 尝试找回；
    // 找回失败就带着新 ID 继续，绝不认领未经确认的身份）
    if (rec.vaultId.length === 0) {
      rec.vaultId = randomUUID();
    }

    // 本地清单：列目录失败属整次同步失败（S4：清单不全不得删除）
    let notes: Note[];
    try {
      notes = await deps.notes.listAll();
    } catch {
      throw new EngineAbort('无法读取本地笔记目录，本次同步失败', true);
    }
    ctx.notes = notes;
    const trashFiles = await deps.vault.listTrashFiles();
    const trashNoteIds = trashFiles.map((rel) => path.basename(rel, '.md')).filter((id) => UUID_PATTERN.test(id));
    ctx.trashNoteIds = trashNoteIds;
    const activeIds = new Set(notes.map((n) => n.meta.id));
    for (const n of notes) ctx.noteTitles.set(n.meta.id, n.meta.title);
    // C106 范围排除（0.20.0 批 4 iter-5 system-design §5.6①②）：加密笔记剔除出计划器供给面
    // ——listAll 哨兵判别（core/note-crypto isEncryptedFile）加密行占位面 = n.encrypted 标志
    // 来源（NoteService 钩子面 §5.4）；encryptedIds 集入计划器上下文（S4 范围外删除护栏豁免集
    // ——加密期零删除触发，closed 先例同构承载）。ctx.notes/noteTitles/activeIds 维持全面：
    // skip 披露标题解析 + 身份重建可认领（1.8 标记匹配）+ S2 复核天然豁免（activeIds.has →
    // continue——加密笔记不产生 push 删除候选身份复核 API 调用）。解密恢复一致性（§5.6③）：
    // 解密 = 原始字节还原 → noteFingerprint 七字段与记录 syncedHash 全等 → 下次同步 skip 零误推送
    // （自然面零代码——指纹链既有）；同步记录零删除完整性：store 零触碰（加密期 docId↔noteId
    // 映射存续）。
    const encryptedIds = notes.filter((n) => n.encrypted === true).map((n) => n.meta.id);
    const plannerNotes = encryptedIds.length === 0 ? notes : notes.filter((n) => n.encrypted !== true);

    // 记录丢失/损坏 → 先按思源侧同步标记重建身份（1.8，P0-08），再取快照
    let rebuiltClaimed = false;
    if (load.identityUntrusted || Object.keys(rec.items).length === 0) {
      rebuiltClaimed = await this.recoverIdentity(ctx, rec, activeIds, new Set(trashNoteIds));
    }
    ctx.rebuiltThisRun = rebuiltClaimed;

    // 内容指纹（1.9：媒体 size+mtime 变化 → 视同笔记有变化，P0-04）
    const fingerprints: Record<string, string> = {};
    for (const note of notes) {
      let fp = noteFingerprint(note);
      const refs = extractLocalMediaRefs(note.body);
      if (refs.length > 0) {
        const changed: string[] = [];
        for (const r of refs) {
          const asset = rec.assets[r.ref];
          if (asset === undefined) continue;
          const st = await stat(deps.vault.resolveSafe(r.ref)).catch(() => null);
          if (st !== null && (st.size !== asset.size || st.mtimeMs !== asset.mtimeMs)) changed.push(r.ref);
        }
        if (changed.length > 0) {
          fp = createHash('sha256').update(`${fp}|${changed.join(',')}`).digest('hex');
        }
      }
      fingerprints[note.meta.id] = fp;
    }

    // 笔记本状态与本次勾选
    const selectedIds = new Set(ctx.direction === 'pull' ? (ctx.options.notebookIds ?? []) : []);
    const notebooks: PlanNotebook[] = ctx.notebooks.map((nb) => ({
      id: nb.id,
      closed: nb.closed,
      encrypted: nb.encrypted,
      selected: selectedIds.has(nb.id)
    }));

    // 思源快照：push 只查记录涉及的文档；pull 取全部已打开笔记本的完整清单（分页取全）
    const docTitles = ctx.docTitles;
    const remoteDocs: PlanRemoteDoc[] = [];
    let paginationComplete = true;
    if (ctx.direction === 'push') {
      const docIds = Object.values(rec.items)
        .map((i) => i.docId)
        .filter((id) => SIYUAN_DOC_ID_PATTERN.test(id));
      for (const batch of chunkIds(docIds)) {
        const res = await deps.client.sql(SqlTemplates.docRowsByIds(batch));
        if (res.truncated) paginationComplete = false;
        for (const row of res.rows) {
          const doc = this.rowToRemoteDoc(row, ctx.tzOffsetMinutes, docTitles);
          if (doc !== null) remoteDocs.push(doc);
        }
      }
    } else {
      const openBoxIds = ctx.notebooks.filter((nb) => !nb.closed && !nb.encrypted).map((nb) => nb.id);
      for (const batch of chunkIds(openBoxIds)) {
        let offset = 0;
        for (;;) {
          const res = await deps.client.sql(SqlTemplates.docRowsByBoxes(batch, offset));
          if (res.truncated) paginationComplete = false;
          for (const row of res.rows) {
            const doc = this.rowToRemoteDoc(row, ctx.tzOffsetMinutes, docTitles);
            if (doc !== null) remoteDocs.push(doc);
          }
          if (res.rows.length < SIYUAN_SQL_IN_BATCH) break;
          offset += SIYUAN_SQL_IN_BATCH;
        }
      }
      // custom-kb-note-id 标记（分页）：拉取的不复活判定与记录重建认领用
      const marks = new Map<string, string>();
      let offset = 0;
      for (;;) {
        const res = await deps.client.sql(SqlTemplates.attrsByName(SIYUAN_ATTR_NOTE_ID, offset));
        if (res.truncated) paginationComplete = false;
        for (const row of res.rows) {
          const blockId = typeof row['block_id'] === 'string' ? row['block_id'] : '';
          const value = typeof row['value'] === 'string' ? row['value'] : '';
          if (blockId.length > 0 && value.length > 0) marks.set(blockId, value);
        }
        if (res.rows.length < SIYUAN_SQL_IN_BATCH) break;
        offset += SIYUAN_SQL_IN_BATCH;
      }
      for (const doc of remoteDocs) doc.noteIdMark = marks.get(doc.docId);
    }
    const remoteByDoc = new Map(remoteDocs.map((d) => [d.docId, d]));
    ctx.remoteDocs = remoteByDoc;

    // 上次中断残留的单项状态收敛（1.4：再次同步即续跑）
    await this.normalizeInterrupted(ctx, rec, activeIds, new Set(trashNoteIds), remoteByDoc);

    // inbound-refs（仅 push）：只对「本地有变化且已有 docId」的文档查引用数（1.16，S11）；
    // 查询失败属整次预检失败（拿不到引用数就无法履行 S11 保护）。
    let inboundRefs: Record<string, number> | undefined;
    if (ctx.direction === 'push') {
      const candidates: string[] = [];
      for (const note of notes) {
        const item = rec.items[note.meta.id];
        if (item === undefined || item.docId.length === 0) continue; // 纯新增不发该查询
        if (fingerprints[note.meta.id] === item.syncedHash) continue; // 本地无变化不查
        candidates.push(item.docId);
      }
      if (candidates.length > 0) {
        inboundRefs = {};
        for (const batch of chunkIds(candidates)) {
          let res;
          try {
            res = await deps.client.sql(SqlTemplates.refsByDocIds(batch));
          } catch (err) {
            throw new EngineAbort(`内部块引用查询失败：${mapErrorMessage(err)}`, true);
          }
          if (res.truncated) paginationComplete = false;
          for (const row of res.rows) {
            const docId = typeof row['doc_id'] === 'string' ? row['doc_id'] : '';
            if (docId.length > 0) inboundRefs[docId] = Number(row['ref_count'] ?? 0);
          }
        }
      }
    }

    // S4：清单完整性（笔记本关闭/被删、分页未取全、truncated → false）
    let listComplete = paginationComplete;
    for (const boxId of new Set(Object.values(rec.items).map((i) => i.notebookId))) {
      if (boxId.length === 0) continue;
      const nb = ctx.notebooks.find((n) => n.id === boxId);
      if (nb === undefined || nb.closed) listComplete = false;
    }
    if (ctx.direction === 'pull') {
      for (const nbId of selectedIds) {
        const nb = ctx.notebooks.find((n) => n.id === nbId);
        if (nb === undefined || nb.closed || nb.encrypted) listComplete = false;
      }
    }

    // S2：push 删除候选逐一复核身份（笔记标记与本库标记都必须一致）；pull 无此复核
    let identitiesVerified = true;
    if (ctx.direction === 'push') {
      for (const [noteId, item] of Object.entries(rec.items)) {
        if (activeIds.has(noteId)) continue; // 只有本地已删的笔记才产生 push 删除候选
        const nb = ctx.notebooks.find((n) => n.id === item.notebookId);
        if (nb !== undefined && nb.closed) continue; // 已关闭笔记本不产生候选
        if (!remoteByDoc.has(item.docId)) continue; // 文档已不存在，无需删除
        try {
          const attrs = await deps.client.getBlockAttrs(item.docId);
          if (attrs[SIYUAN_ATTR_NOTE_ID] !== noteId || attrs[SIYUAN_ATTR_VAULT_ID] !== rec.vaultId) {
            identitiesVerified = false;
          }
        } catch {
          identitiesVerified = false;
        }
      }
    }

    const guards: DeleteGuardContext = {
      direction: ctx.direction,
      trustDeleteFollow: ctx.direction === 'push' ? rec.trust.pushDeleteFollow : rec.trust.pullDeleteFollow,
      rebuilt: ctx.rebuiltThisRun,
      endpointMatches: rec.endpointFp === ctx.options.endpointFp,
      listComplete,
      identitiesVerified
    };
    const input: PlanInput = {
      direction: ctx.direction,
      mode: ctx.mode,
      // C106 范围排除供给面：加密笔记剔除（encryptedIds 空集 = notes 原引用零回归快路径）
      notes: plannerNotes,
      encryptedIds,
      fingerprints,
      trashNoteIds,
      record: { target: rec.target, items: rec.items, tombstones: rec.tombstones },
      remoteDocs,
      notebooks,
      thresholds: ctx.options.thresholds,
      guards,
      inboundRefs,
      identityUntrusted: load.identityUntrusted || ctx.rebuiltThisRun
    };
    return { input, docTitles, recordTarget: rec.target, rebuiltClaimed };
  }

  /** 快照文档行 → PlanRemoteDoc（ID 非法的行跳过；标题进 docTitles 供改名比较） */
  private rowToRemoteDoc(
    row: Record<string, unknown>,
    tzOffsetMinutes: number,
    docTitles: Map<string, string>
  ): PlanRemoteDoc | null {
    const docId = typeof row['id'] === 'string' ? row['id'] : '';
    if (!SIYUAN_DOC_ID_PATTERN.test(docId)) return null;
    const title = typeof row['title'] === 'string' ? row['title'] : '';
    docTitles.set(docId, title);
    return {
      docId,
      notebookId: typeof row['box'] === 'string' ? row['box'] : '',
      hPath: typeof row['hpath'] === 'string' ? row['hpath'] : '',
      updated: stampToIso(typeof row['updated'] === 'string' ? row['updated'] : '', tzOffsetMinutes)
    };
  }

  /**
   * 记录丢失/损坏后的身份重建（设计 1.8，P0-08）：
   * 按思源文档上的 custom-kb-note-id 标记匹配本地笔记；匹配行的 custom-kb-vault-id
   * 只有唯一取值时才认领先份（写回 record.vaultId），否则一行都不认领、保留新造 ID。
   * 重建后 trust 两方向均置 false（本次绝不删除）；返回是否发生了认领。
   */
  private async recoverIdentity(
    ctx: RunContext,
    rec: SiyuanSyncRecord,
    activeIds: Set<string>,
    trashIds: Set<string>
  ): Promise<boolean> {
    const deps = this.deps;
    // 1. 分页取全部 custom-kb-note-id 标记行
    const marks: Array<{ blockId: string; noteId: string }> = [];
    let offset = 0;
    for (;;) {
      const res = await deps.client.sql(SqlTemplates.attrsByName(SIYUAN_ATTR_NOTE_ID, offset));
      for (const row of res.rows) {
        const blockId = typeof row['block_id'] === 'string' ? row['block_id'] : '';
        const value = typeof row['value'] === 'string' ? row['value'] : '';
        if (SIYUAN_DOC_ID_PATTERN.test(blockId) && value.length > 0) marks.push({ blockId, noteId: value });
      }
      if (res.rows.length < SIYUAN_SQL_IN_BATCH) break;
      offset += SIYUAN_SQL_IN_BATCH;
    }
    if (marks.length === 0) {
      deps.store.markIdentityTrusted();
      return false;
    }
    // 2. 先定归属再认领：与本地笔记（含回收站）对得上的行，vault-id 唯一取值才采用
    const matched = marks.filter((m) => activeIds.has(m.noteId) || trashIds.has(m.noteId));
    const attrsByDoc = new Map<string, Record<string, string>>();
    const validIds = [...new Set(matched.map((m) => m.blockId))];
    for (let i = 0; i < validIds.length; i += 40) {
      const batch = validIds.slice(i, i + 40); // 每批 40 个文档，属性行不会触及单批上限
      const res = await deps.client.sql(SqlTemplates.attrsByBlockIds(batch));
      for (const row of res.rows) {
        const blockId = typeof row['block_id'] === 'string' ? row['block_id'] : '';
        const name = typeof row['name'] === 'string' ? row['name'] : '';
        const value = typeof row['value'] === 'string' ? row['value'] : '';
        if (blockId.length === 0) continue;
        if (!attrsByDoc.has(blockId)) attrsByDoc.set(blockId, {});
        attrsByDoc.get(blockId)![name] = value;
      }
    }
    let adoptedVaultId: string | null = null;
    const vaultIds = new Set<string>();
    for (const m of matched) {
      const v = attrsByDoc.get(m.blockId)?.[SIYUAN_ATTR_VAULT_ID] ?? '';
      if (v.length > 0) vaultIds.add(v);
    }
    if (vaultIds.size === 1) adoptedVaultId = [...vaultIds][0];
    if (adoptedVaultId === null && rec.vaultId.length > 0 && Object.keys(rec.items).length > 0) {
      // 设计 1.8 第 2 步：记录已有身份且已有条目（部分丢失场景）→ 沿用原 vaultId
      adoptedVaultId = rec.vaultId;
    }
    if (adoptedVaultId === null) {
      // 找不回身份：保留新造 ID，一行都不认领（预览给出「未找回」提示）
      deps.store.markIdentityTrusted();
      return false;
    }
    rec.vaultId = adoptedVaultId;
    // 3. 认领 vault-id 与本库一致的标记行（笔记活跃 → 认领条目；在回收站 → 留墓碑）
    const claimedDocs = matched.filter(
      (m) => (attrsByDoc.get(m.blockId)?.[SIYUAN_ATTR_VAULT_ID] ?? '') === adoptedVaultId
    );
    if (claimedDocs.length === 0) {
      deps.store.markIdentityTrusted();
      return false;
    }
    const docRows = new Map<string, Record<string, unknown>>();
    for (const batch of chunkIds(claimedDocs.map((m) => m.blockId))) {
      const res = await deps.client.sql(SqlTemplates.docRowsByIds(batch));
      for (const row of res.rows) {
        const id = typeof row['id'] === 'string' ? row['id'] : '';
        if (id.length > 0) docRows.set(id, row);
      }
    }
    let claimed = 0;
    for (const m of claimedDocs) {
      const row = docRows.get(m.blockId);
      if (row === undefined) continue; // 标记对不上实际文档：不认领
      const attrs = attrsByDoc.get(m.blockId) ?? {};
      const updatedIso =
        attrs[SIYUAN_ATTR_SYNCED_UPDATED] !== undefined && attrs[SIYUAN_ATTR_SYNCED_UPDATED].length > 0
          ? attrs[SIYUAN_ATTR_SYNCED_UPDATED]
          : stampToIso(typeof row['updated'] === 'string' ? row['updated'] : '', ctx.tzOffsetMinutes);
      if (activeIds.has(m.noteId)) {
        rec.items[m.noteId] = {
          docId: m.blockId,
          notebookId: typeof row['box'] === 'string' ? row['box'] : '',
          hPath: typeof row['hpath'] === 'string' ? row['hpath'] : '',
          origin: 'push',
          state: 'synced',
          syncedHash: attrs[SIYUAN_ATTR_SYNCED_HASH] ?? '',
          syncedRemoteUpdated: updatedIso,
          syncedAt: this.nowIso(),
          rebuilt: true,
          flags: { lossy: false, mediaIncomplete: false }
        };
        claimed++;
      } else if (trashIds.has(m.noteId)) {
        rec.tombstones[m.noteId] = { kind: 'local-deleted', at: this.nowIso(), docId: m.blockId };
        claimed++;
      }
    }
    // 重建后删除跟随两方向均不信任（设计 1.8④）
    rec.trust.pushDeleteFollow = false;
    rec.trust.pullDeleteFollow = false;
    await deps.store.save();
    deps.store.markIdentityTrusted();
    return claimed > 0;
  }

  /** 上次中断残留的单项状态收敛（设计 1.4；push creating 与 deleting-remote 由计划器/执行幂等处理） */
  private async normalizeInterrupted(
    ctx: RunContext,
    rec: SiyuanSyncRecord,
    activeIds: Set<string>,
    trashIds: Set<string>,
    remoteByDoc: Map<string, PlanRemoteDoc>
  ): Promise<void> {
    const deps = this.deps;
    let changed = false;
    for (const [noteId, item] of Object.entries(rec.items)) {
      if (item.state === 'creating' && ctx.direction === 'pull') {
        if (!activeIds.has(noteId)) {
          // 笔记从未落盘：丢弃关联（拉取 noteId 是计划器新造的 UUID，丢弃安全，下次重拉）
          delete rec.items[noteId];
          changed = true;
        } else if (remoteByDoc.has(item.docId)) {
          // 笔记已落盘但记录未完成：幂等补全记录（不重复写内容）
          const note = await deps.notes.read(noteId).catch(() => null);
          if (note !== null) {
            const doc = remoteByDoc.get(item.docId);
            rec.items[noteId] = {
              ...item,
              state: 'synced',
              syncedHash: noteFingerprint(note),
              syncedRemoteUpdated: doc?.updated ?? item.syncedRemoteUpdated,
              syncedAt: this.nowIso()
            };
            changed = true;
          }
        } else {
          // 文档也不存在：视为从未同步，丢弃关联
          delete rec.items[noteId];
          changed = true;
        }
      } else if (item.state === 'trashing-local') {
        if (trashIds.has(noteId)) {
          // 笔记已移入回收站：补墓碑并移除关联
          rec.tombstones[noteId] = { kind: 'remote-deleted', at: this.nowIso(), docId: item.docId };
          delete rec.items[noteId];
          changed = true;
        }
        // 笔记仍活跃：保留条目，计划器会重新给出 trash-local
      }
    }
    if (changed) await deps.store.save();
  }

  // ---- 执行（设计 1.4：running → completed / cancelled / failed；逐篇兜底不连坐） ----

  private async execute(ctx: RunContext): Promise<SyncRunSnapshot> {
    const plan = ctx.plan;
    if (plan === null) throw new ValidationError('同步计划不存在');
    const deps = this.deps;
    const rec = deps.store.getRecord();
    const ctrl = new AbortController();
    ctx.abort = ctrl;
    const signal = ctrl.signal;
    ctx.snapshot.state = 'running';
    ctx.snapshot.finishedAt = undefined;
    // 用户决定落盘：push 去向（P0-07）与拉取范围（P0-15）
    if (ctx.direction === 'push' && ctx.decision?.targetNotebookId !== undefined && ctx.decision.targetNotebookId.length > 0) {
      rec.target = ctx.decision.targetNotebookId;
    }
    if (ctx.direction === 'pull' && ctx.options.notebookIds !== undefined) {
      rec.pullScope = { notebookIds: [...ctx.options.notebookIds] };
    }
    const writable = plan.items.filter((i) => i.action !== 'skip');
    // push「以思源为准」冲突：计划器给 skip，引擎执行本地覆盖（P0-13）
    const siyuanPriority =
      ctx.direction === 'push'
        ? plan.items.filter((i) => i.action === 'skip' && i.conflict === true && (i.reason ?? '').startsWith('以思源为准'))
        : [];
    const siyuanPriorityKeys = new Set(siyuanPriority.map((i) => `${i.noteId}:${i.docId ?? ''}`));
    ctx.totalWrite = writable.length + siyuanPriority.length;
    ctx.doneCount = 0;
    ctx.successCount = 0;
    ctx.failCount = 0;
    ctx.snapshot.counts = { ...emptyCounts() };
    try {
      // media 阶段（push）：上传新增/变化的媒体，逐文件落盘（P0-09）
      const mediaByNote = new Map<string, MediaMapping[]>();
      if (ctx.direction === 'push') {
        this.setPhase(ctx, 'media');
        ctx.mediaCount = 0;
        ctx.mediaBytes = 0;
        const planned = await this.countPlannedMedia(ctx, plan);
        this.emit(ctx, 'media', 0, planned.count, planned.count > 0 ? `正在上传 ${planned.count} 个媒体文件…` : undefined);
        for (const item of writable) {
          if (item.action !== 'create' && item.action !== 'update') continue;
          if (signal.aborted) break;
          const note = await deps.notes.read(item.noteId).catch(() => null);
          if (note === null) continue; // 笔记消失：write 阶段兜底记问题
          await this.uploadNoteMedia(ctx, note, mediaByNote, signal);
        }
        ctx.snapshot.counts = { ...ctx.snapshot.counts, mediaCount: ctx.mediaCount, mediaBytes: ctx.mediaBytes };
      }
      // write 阶段：逐篇执行，单篇失败不连坐（S5 意图先落盘）
      this.setPhase(ctx, 'write');
      this.emit(ctx, 'write', 0, ctx.totalWrite, ctx.totalWrite > 0 ? `正在写入 ${ctx.totalWrite} 篇…` : undefined);
      let index = 0;
      const runOne = async (item: SyncPlanItem, forceLocalUpdate = false): Promise<void> => {
        index++;
        this.emit(ctx, 'write', index, ctx.totalWrite, undefined, ctx.noteTitles.get(item.noteId));
        ctx.doneCount++;
        try {
          if (forceLocalUpdate) await this.applyLocalUpdate(ctx, item, signal);
          else await this.writeItem(ctx, item, mediaByNote, signal);
        } catch (err) {
          if (signal.aborted || (err instanceof SiyuanError && err.kind === 'aborted')) throw err;
          ctx.failCount++;
          this.addIssue(ctx, item, mapErrorMessage(err));
        }
      };
      for (const item of writable) {
        if (signal.aborted) break;
        await runOne(item);
      }
      for (const item of siyuanPriority) {
        if (signal.aborted) break;
        await runOne(item, true);
      }
      // 未写入的冲突/跳过计数（「以思源为准」已执行的除外）
      let plannerConflicts = 0;
      let plannerSkips = 0;
      for (const item of plan.items) {
        if (item.action !== 'skip') continue;
        if (siyuanPriorityKeys.has(`${item.noteId}:${item.docId ?? ''}`)) continue;
        if (item.conflict === true) plannerConflicts++;
        else plannerSkips++;
      }
      ctx.snapshot.counts = {
        ...ctx.snapshot.counts,
        conflicts: plannerConflicts,
        skipped: ctx.snapshot.counts.skipped + plannerSkips
      };
      // S1：删除后等历史索引提交，复核可在思源数据历史找回（复核不到给显著提示，不回滚）
      if (ctx.deletedDocIds.length > 0) {
        await (deps.sleep ?? defaultSleep)(3000);
        for (const docId of ctx.deletedDocIds) {
          let recoverable = false;
          try {
            recoverable = (await deps.client.countHistory(docId, 'delete', { signal })) > 0;
          } catch {
            recoverable = false;
          }
          if (!recoverable) {
            this.addIssueRaw(ctx, { docId }, '文档已删除，但未能在思源数据历史中复核到备份，请到思源中确认');
          }
        }
      }
      // 取消（5 秒内可停：逐篇检查信号 + 中止在途请求）
      if (signal.aborted) return this.cancelRun(ctx);
      // verify 阶段：刷新写队列后收尾
      this.setPhase(ctx, 'verify');
      this.emit(ctx, 'verify', ctx.totalWrite, ctx.totalWrite, '正在校验同步结果…');
      try {
        await deps.client.flushTransaction({ signal });
      } catch {
        // 每篇写入后已各自 flush，这里的兜底刷新失败不改变完成状态
      }
      // done
      this.setPhase(ctx, 'done');
      ctx.snapshot.state = 'completed';
      ctx.snapshot.finishedAt = this.nowIso();
      // S3：该方向完整成功一次才置删除跟随信任；失败/取消/中断不恢复
      rec.trust[ctx.direction === 'push' ? 'pushDeleteFollow' : 'pullDeleteFollow'] = ctx.failCount === 0;
      rec.endpointFp = ctx.options.endpointFp;
      ctx.snapshot.issues = this.collectIssues(ctx, plan, siyuanPriorityKeys);
      ctx.snapshot.message = this.resultMessage(ctx);
      await deps.store.save();
      ctx.finished = true;
      if (this.currentRunId === ctx.runId) this.currentRunId = null;
      this.persistRunSummary(ctx);
      return { ...ctx.snapshot };
    } catch (err) {
      if (signal.aborted || (err instanceof SiyuanError && err.kind === 'aborted')) return this.cancelRun(ctx);
      return this.failRun(ctx, err);
    }
  }

  private cancelRun(ctx: RunContext): SyncRunSnapshot {
    ctx.snapshot.state = 'cancelled';
    ctx.snapshot.finishedAt = this.nowIso();
    ctx.snapshot.message = `已取消，已完成 ${ctx.doneCount}/${ctx.totalWrite} 篇`;
    ctx.finished = true;
    if (this.currentRunId === ctx.runId) this.currentRunId = null;
    this.persistRunSummary(ctx);
    void this.deps.store.save().catch(() => undefined);
    return { ...ctx.snapshot };
  }

  private resultMessage(ctx: RunContext): string {
    const c = ctx.snapshot.counts;
    const parts = [`同步完成：新增 ${c.added} 篇、更新 ${c.updated} 篇、删除 ${c.deleted} 篇`];
    if (c.conflicts > 0) parts.push(`${c.conflicts} 篇冲突按你的选择未覆盖`);
    if (c.skipped > 0) parts.push(`${c.skipped} 篇跳过或失败（详见列表）`);
    // P0-14（设计 1.12）：拉取命中的降级篇数汇总；逐篇明细在问题列表可点击定位
    if (ctx.lossyDocCount > 0) parts.push(`${ctx.lossyDocCount} 篇含未能完整转换的内容`);
    if (c.mediaCount > 0) parts.push(`媒体 ${c.mediaCount} 个文件`);
    return parts.join('；');
  }

  /** 预览问题项：计划器的跳过/冲突/降级说明（预览与结果都展示，设计 1.12） */
  private previewIssues(ctx: RunContext, plan: SyncPlan): SyncRunIssue[] {
    return plan.items
      .filter((i) => i.action === 'skip' && (i.reason ?? '').length > 0)
      .map((i) => ({
        noteId: i.noteId,
        docId: i.docId,
        title: ctx.noteTitles.get(i.noteId),
        message: i.reason ?? ''
      }));
  }

  /** 最终问题列表：引擎运行问题 + 计划器跳过说明（去重；已执行的「以思源为准」除外） */
  private collectIssues(ctx: RunContext, plan: SyncPlan, excludeKeys: Set<string>): SyncRunIssue[] {
    const out: SyncRunIssue[] = [];
    const seen = new Set<string>();
    for (const issue of ctx.issues) {
      const key = `${issue.noteId ?? ''}:${issue.docId ?? ''}:${issue.message}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(issue);
    }
    for (const issue of this.previewIssues(ctx, plan)) {
      if (excludeKeys.has(`${issue.noteId ?? ''}:${issue.docId ?? ''}`)) continue;
      const key = `${issue.noteId ?? ''}:${issue.docId ?? ''}:${issue.message}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(issue);
    }
    return out;
  }

  // ---- 单项写入（顺序约定见设计 1.2；每步失败只影响该篇） ----

  private async writeItem(
    ctx: RunContext,
    item: SyncPlanItem,
    mediaByNote: Map<string, MediaMapping[]>,
    signal: AbortSignal
  ): Promise<void> {
    if (ctx.direction === 'push') {
      if (item.action === 'create') await this.applyRemoteCreate(ctx, item, mediaByNote, signal);
      else if (item.action === 'update') await this.applyRemoteUpdate(ctx, item, mediaByNote, signal);
      else if (item.action === 'delete-remote') await this.applyRemoteDelete(ctx, item, signal);
      return;
    }
    if (item.action === 'create') await this.applyLocalCreate(ctx, item, signal);
    else if (item.action === 'update') await this.applyLocalUpdate(ctx, item, signal);
    else if (item.action === 'trash-local') await this.applyLocalTrash(ctx, item, signal);
  }

  private async applyRemoteCreate(
    ctx: RunContext,
    item: SyncPlanItem,
    mediaByNote: Map<string, MediaMapping[]>,
    signal: AbortSignal
  ): Promise<void> {
    const deps = this.deps;
    const rec = deps.store.getRecord();
    const targetNotebookId = rec.target;
    if (targetNotebookId.length === 0 || !this.isNotebookUsable(ctx, targetNotebookId)) {
      throw new ValidationError('请先选择去向笔记本再同步');
    }
    let note: Note;
    try {
      note = await deps.notes.read(item.noteId);
    } catch {
      this.addIssue(ctx, item, '本地笔记已不存在，跳过');
      return;
    }
    const docId =
      item.docId !== undefined && item.docId.length > 0
        ? item.docId
        : deps.newDocId !== undefined
          ? deps.newDocId(this.now(), item.noteId)
          : makeDocId(this.now(), item.noteId);
    // S5：先落盘意图（state=creating）再发第一个远端写请求；中断重跑按同一 docId 幂等续传
    const existing = rec.items[item.noteId];
    rec.items[item.noteId] = {
      docId,
      notebookId: targetNotebookId,
      hPath: '',
      origin: 'push',
      state: 'creating',
      syncedHash: '',
      syncedRemoteUpdated: '',
      syncedAt: this.nowIso(),
      rebuilt: existing?.rebuilt ?? false,
      flags: existing?.flags ?? { lossy: false, mediaIncomplete: false }
    };
    await deps.store.save();

    const titleResult = sanitizeDocTitle(note.meta.title);
    const tagsResult = sanitizeTags(note.meta.tags);
    if (titleResult.adjusted && titleResult.issue !== undefined) this.addIssueRaw(ctx, item, titleResult.issue);
    for (const issue of tagsResult.issues) this.addIssueRaw(ctx, item, issue);
    const body = composeSiyuanBody({
      type: note.meta.type,
      body: note.body,
      url: note.meta.url,
      summary: note.meta.summary
    });
    const conv = toSiyuanMarkdown(body, mediaByNote.get(item.noteId) ?? []);
    for (const issue of conv.issues) this.addIssueRaw(ctx, item, issue);
    const tagsStr = tagsResult.tags.join(',');

    // 创建；invalidTitle 时用兜底标题重试一次（设计 1.10）；documentIDConflict 视为上次已创建
    const doCreate = async (title: string): Promise<CreatedDocInfo | null> => {
      try {
        return await deps.client.createDocByParent(
          {
            notebook: targetNotebookId,
            parentID: null,
            id: docId,
            title,
            markdown: conv.markdown,
            tags: tagsStr.length > 0 ? tagsStr : undefined
          },
          { signal }
        );
      } catch (err) {
        if (
          err instanceof SiyuanError &&
          (err.apiReason === 'documentIDConflict' || err.apiCommitState === 'documentIDConflict')
        ) {
          return null; // 幂等续跑：上次已创建，继续写属性
        }
        if (
          err instanceof SiyuanError &&
          err.apiReason === 'invalidTitle' &&
          titleResult.fallbackTitle !== undefined &&
          title !== titleResult.fallbackTitle
        ) {
          return await doCreate(titleResult.fallbackTitle);
        }
        throw err;
      }
    };
    const created = await doCreate(titleResult.title);

    await deps.client.flushTransaction({ signal });
    const updated = await this.rereadUpdated(ctx, docId, signal);
    const fp = item.localHash ?? noteFingerprint(note);
    // 身份与元数据属性（S7：不含任何 Token/地址信息）
    const attrs: Record<string, string> = {
      [SIYUAN_ATTR_NOTE_ID]: note.meta.id,
      [SIYUAN_ATTR_VAULT_ID]: rec.vaultId,
      [SIYUAN_ATTR_TYPE]: note.meta.type,
      [SIYUAN_ATTR_SYNCED_HASH]: fp,
      [SIYUAN_ATTR_SYNCED_UPDATED]: updated
    };
    if (tagsStr.length > 0) attrs['tags'] = tagsStr;
    if (note.meta.createdAt.length > 0) attrs[SIYUAN_ATTR_CREATED_AT] = note.meta.createdAt;
    if (note.meta.url !== undefined && note.meta.url.length > 0) attrs[SIYUAN_ATTR_URL] = note.meta.url;
    if (note.meta.summary !== undefined && note.meta.summary.length > 0) attrs[SIYUAN_ATTR_SUMMARY] = note.meta.summary;
    await deps.client.setBlockAttrs(docId, attrs, { signal });
    const displayPath = created?.document.displayPath ?? '';
    rec.items[item.noteId] = {
      docId,
      notebookId: targetNotebookId,
      hPath: displayPath.length > 0 ? displayPath : `/${titleResult.title}`,
      origin: 'push',
      state: 'synced',
      syncedHash: fp,
      syncedRemoteUpdated: updated,
      syncedAt: this.nowIso(),
      rebuilt: existing?.rebuilt ?? false,
      flags: { lossy: conv.lossy, mediaIncomplete: conv.mediaIncomplete }
    };
    await deps.store.save();
    ctx.successCount++;
    ctx.snapshot.counts = { ...ctx.snapshot.counts, added: ctx.snapshot.counts.added + 1 };
    ctx.touchedDocIds.push(docId);
  }

  private async applyRemoteUpdate(
    ctx: RunContext,
    item: SyncPlanItem,
    mediaByNote: Map<string, MediaMapping[]>,
    signal: AbortSignal
  ): Promise<void> {
    const deps = this.deps;
    const rec = deps.store.getRecord();
    const docId = item.docId;
    if (docId === undefined || !SIYUAN_DOC_ID_PATTERN.test(docId)) {
      throw new ValidationError('缺少有效的文档 ID，无法更新');
    }
    let note: Note;
    try {
      note = await deps.notes.read(item.noteId);
    } catch {
      this.addIssue(ctx, item, '本地笔记已不存在，跳过');
      return;
    }
    // S1：覆盖前确认历史快照已入索引；确认不了就不覆盖该篇
    const historyOk = await this.ensureHistory(docId, signal);
    if (!historyOk) {
      this.addIssue(ctx, item, '无法确认覆盖前快照（历史索引未收录），未覆盖该篇');
      return;
    }
    // S11：updateBlock 前再断言内部块引用保护
    if ((item.inboundRefCount ?? 0) > 0 && !ctx.overwriteWithRefs) {
      this.addIssue(ctx, item, '内部块被引用且未确认「继续覆盖」，该篇未写入');
      return;
    }
    // S5：先落盘意图
    const existing = rec.items[item.noteId];
    if (existing !== undefined) rec.items[item.noteId] = { ...existing, state: 'updating' };
    await deps.store.save();

    const titleResult = sanitizeDocTitle(note.meta.title);
    const tagsResult = sanitizeTags(note.meta.tags);
    if (titleResult.adjusted && titleResult.issue !== undefined) this.addIssueRaw(ctx, item, titleResult.issue);
    for (const issue of tagsResult.issues) this.addIssueRaw(ctx, item, issue);
    const body = composeSiyuanBody({
      type: note.meta.type,
      body: note.body,
      url: note.meta.url,
      summary: note.meta.summary
    });
    const conv = toSiyuanMarkdown(body, mediaByNote.get(item.noteId) ?? []);
    for (const issue of conv.issues) this.addIssueRaw(ctx, item, issue);
    const tagsStr = tagsResult.tags.join(',');

    await deps.client.updateBlock(docId, conv.markdown, { signal });

    // 标题变化 → 改名（P0-06：文档 ID 不变）；笔记本根文档不能改名；改名失败只记问题
    let renameFailed = false;
    const remoteDoc = ctx.remoteDocs.get(docId);
    const isNotebookRoot = remoteDoc !== undefined && docId === remoteDoc.notebookId;
    const snapshotTitle = ctx.docTitles.get(docId) ?? '';
    if (!isNotebookRoot && titleResult.title !== snapshotTitle) {
      try {
        await deps.client.renameDocByID(docId, titleResult.title, { signal });
      } catch (err) {
        let recovered = false;
        if (err instanceof SiyuanError && err.apiReason === 'invalidTitle' && titleResult.fallbackTitle !== undefined) {
          try {
            await deps.client.renameDocByID(docId, titleResult.fallbackTitle, { signal });
            recovered = true;
          } catch {
            recovered = false;
          }
        }
        if (!recovered) {
          renameFailed = true;
          this.addIssueRaw(ctx, item, `正文已更新、标题未更新：${mapErrorMessage(err)}`);
        }
      }
    }

    await deps.client.flushTransaction({ signal });
    // 先重读 updated 再写属性：setBlockAttrs 不刷新 updated，这样 synced-updated 镜像即最新值
    const updated = await this.rereadUpdated(ctx, docId, signal);
    const fp = item.localHash ?? noteFingerprint(note);
    // 改名失败：不写回 syncedHash（下次推送整篇重做，设计 1.6）
    const writeBackHash = renameFailed ? (existing?.syncedHash ?? '') : fp;
    const attrs: Record<string, string> = {
      [SIYUAN_ATTR_NOTE_ID]: note.meta.id,
      [SIYUAN_ATTR_VAULT_ID]: rec.vaultId,
      [SIYUAN_ATTR_TYPE]: note.meta.type,
      [SIYUAN_ATTR_SYNCED_HASH]: writeBackHash,
      [SIYUAN_ATTR_SYNCED_UPDATED]: updated
    };
    if (tagsStr.length > 0) attrs['tags'] = tagsStr;
    if (note.meta.createdAt.length > 0) attrs[SIYUAN_ATTR_CREATED_AT] = note.meta.createdAt;
    if (note.meta.url !== undefined && note.meta.url.length > 0) attrs[SIYUAN_ATTR_URL] = note.meta.url;
    if (note.meta.summary !== undefined && note.meta.summary.length > 0) attrs[SIYUAN_ATTR_SUMMARY] = note.meta.summary;
    await deps.client.setBlockAttrs(docId, attrs, { signal });

    // 位置以思源当前所在为准（P0-06）
    const loc = ctx.remoteDocs.get(docId);
    rec.items[item.noteId] = {
      ...(existing ?? {
        docId,
        notebookId: rec.target,
        hPath: `/${titleResult.title}`,
        origin: 'push' as const,
        state: 'synced' as const,
        syncedHash: '',
        syncedRemoteUpdated: '',
        syncedAt: '',
        rebuilt: false,
        flags: { lossy: false, mediaIncomplete: false }
      }),
      notebookId: loc?.notebookId ?? existing?.notebookId ?? rec.target,
      hPath: loc?.hPath ?? existing?.hPath ?? `/${titleResult.title}`,
      state: 'synced',
      syncedHash: writeBackHash,
      syncedRemoteUpdated: updated,
      syncedAt: this.nowIso(),
      flags: { lossy: conv.lossy, mediaIncomplete: conv.mediaIncomplete }
    };
    await deps.store.save();
    ctx.successCount++;
    ctx.snapshot.counts = { ...ctx.snapshot.counts, updated: ctx.snapshot.counts.updated + 1 };
    ctx.touchedDocIds.push(docId);
  }

  private async applyRemoteDelete(ctx: RunContext, item: SyncPlanItem, signal: AbortSignal): Promise<void> {
    const deps = this.deps;
    const rec = deps.store.getRecord();
    const noteId = item.noteId;
    const docId = item.docId;
    if (docId === undefined || !SIYUAN_DOC_ID_PATTERN.test(docId)) {
      this.addIssue(ctx, item, '缺少有效的文档 ID，未删除');
      return;
    }
    // 护栏：文档在思源中含子文档时不删（级联删除对用户不可恢复）
    const childRes = await deps.client.sql(SqlTemplates.childCount(docId), { signal });
    const childCount = Number(childRes.rows[0]?.['child_count'] ?? 0);
    if (childCount > 0) {
      this.addIssue(ctx, item, `该文档在思源中含有 ${childCount} 篇子文档，未删除，请手动处理`);
      return;
    }
    // S2：删除前复核身份属性（笔记标记与本库标记都必须一致）
    const attrs = await deps.client.getBlockAttrs(docId, { signal });
    if (attrs[SIYUAN_ATTR_NOTE_ID] !== noteId || attrs[SIYUAN_ATTR_VAULT_ID] !== rec.vaultId) {
      this.addIssue(ctx, item, '身份复核未通过（笔记标记或库标记不一致），未删除');
      return;
    }
    // S5：先落盘意图（deleting-remote 重做幂等）
    const existing = rec.items[noteId];
    if (existing !== undefined) rec.items[noteId] = { ...existing, state: 'deleting-remote' };
    await deps.store.save();
    try {
      await deps.client.removeDocByID(docId, { signal });
    } catch (err) {
      // 幂等续跑：快照里已没有该文档（上轮已删）→ 视为已删除
      const goneFromSnapshot = !ctx.remoteDocs.has(docId);
      if (!(err instanceof SiyuanError) || err.kind !== 'api' || !goneFromSnapshot) throw err;
    }
    // 删除记录条目：本地笔记与文档不再有关联
    delete rec.items[noteId];
    await deps.store.save();
    ctx.successCount++;
    ctx.snapshot.counts = { ...ctx.snapshot.counts, deleted: ctx.snapshot.counts.deleted + 1 };
    ctx.deletedDocIds.push(docId);
  }

  private async applyLocalTrash(ctx: RunContext, item: SyncPlanItem, signal: AbortSignal): Promise<void> {
    const deps = this.deps;
    const rec = deps.store.getRecord();
    const noteId = item.noteId;
    const docId = item.docId;
    if (docId === undefined || docId.length === 0) {
      this.addIssue(ctx, item, '缺少文档 ID，未移入回收站');
      return;
    }
    // 复核文档确实不存在（按 ID 在全部已打开笔记本复查；仍存在就不移入回收站）
    const res = await deps.client.sql(SqlTemplates.docRowsByIds([docId]), { signal });
    if (res.rows.length > 0) {
      this.addIssue(ctx, item, '文档仍存在于思源，未移入回收站');
      return;
    }
    // S5：先落盘意图（trashing-local 重做幂等）
    const existing = rec.items[noteId];
    if (existing !== undefined) rec.items[noteId] = { ...existing, state: 'trashing-local' };
    await deps.store.save();
    // 本地删除即进 .trash（可还原；原子 rename，不在 notes/ 留临时文件）
    if (!ctx.trashNoteIds.includes(noteId)) {
      await deps.notes.delete(noteId);
    }
    rec.tombstones[noteId] = { kind: 'remote-deleted', at: this.nowIso(), docId };
    delete rec.items[noteId];
    await deps.store.save();
    ctx.successCount++;
    ctx.snapshot.counts = { ...ctx.snapshot.counts, deleted: ctx.snapshot.counts.deleted + 1 };
  }

  private async applyLocalCreate(ctx: RunContext, item: SyncPlanItem, signal: AbortSignal): Promise<void> {
    const deps = this.deps;
    const rec = deps.store.getRecord();
    const noteId = item.noteId;
    const docId = item.docId;
    if (docId === undefined || !SIYUAN_DOC_ID_PATTERN.test(docId)) {
      throw new ValidationError('文档 ID 不合法，无法拉取');
    }
    const doc = ctx.remoteDocs.get(docId);
    if (doc === undefined) throw new ValidationError('文档在思源中不存在，无法拉取');
    const attrs = await deps.client.getBlockAttrs(docId, { signal });
    const exported = await deps.client.exportMdContent(docId, { signal });
    // P0-14 降级检测（设计 1.9 时序：导出后先检测，再下载资源）
    const detection = await this.detectLossy(docId, signal);
    const mappings = await this.downloadNoteAssets(noteId, extractRemoteAssetRefs(exported.content), signal);
    const conv = fromSiyuanMarkdown(exported.content, mappings);
    const lossy = conv.lossy || detection.lossy;
    const rawTitle = ctx.docTitles.get(docId) ?? doc.hPath.replace(/^\//, '').split('/')[0] ?? '';
    const titleResult = sanitizeDocTitle(rawTitle);
    if (titleResult.adjusted && titleResult.issue !== undefined) this.addIssueRaw(ctx, item, titleResult.issue);
    for (const issue of conv.issues) this.addIssueRaw(ctx, item, issue);
    // P0-17：updatedAt 取思源 updated（按思源时区换算），preserveUpdatedAt 防止本地时钟刷新
    const updatedAt = doc.updated.length > 0 ? doc.updated : this.nowIso();
    const url = attrs[SIYUAN_ATTR_URL];
    const summary = attrs[SIYUAN_ATTR_SUMMARY];
    const createdAt = attrs[SIYUAN_ATTR_CREATED_AT];
    // P0-14：先剥离顶部旧说明（远端可能带回曾被推回的说明），命中再在正文顶部加可见说明
    let body = stripLossyNotice(conv.markdown);
    if (lossy) {
      const parts = lossyNoticeParts(conv, detection);
      body = `${buildLossyNotice(parts)}\n\n${body}`;
      ctx.lossyDocCount++;
      this.addIssueRaw(ctx, item, lossyIssueMessage(parts));
    }
    const notePayload: Note = {
      meta: {
        id: noteId,
        type: parseNoteType(attrs[SIYUAN_ATTR_TYPE]),
        title: titleResult.title,
        tags: parseRemoteTags(attrs['tags']),
        url: url !== undefined && url.length > 0 ? url : undefined,
        summary: summary !== undefined && summary.length > 0 ? summary : undefined,
        createdAt: createdAt !== undefined && createdAt.length > 0 ? createdAt : this.nowIso(),
        updatedAt
      },
      body,
      relativePath: deps.vault.noteRelPath(noteId)
    };
    // S5：先落盘意图（state=creating）；中断重跑幂等
    let record: SyncItemRecord;
    const existing = rec.items[noteId];
    if (existing !== undefined && existing.docId === docId) {
      record = existing;
    } else {
      record = {
        docId,
        notebookId: doc.notebookId,
        hPath: doc.hPath,
        origin: 'pull',
        state: 'creating',
        syncedHash: '',
        syncedRemoteUpdated: '',
        syncedAt: this.nowIso(),
        rebuilt: false,
        flags: { lossy, mediaIncomplete: conv.mediaIncomplete }
      };
      rec.items[noteId] = record;
      await deps.store.save();
    }
    // 幂等兜底：笔记已落盘（上轮中断前写过）→ 走更新路径，不重复写一篇
    const noteAbs = deps.vault.resolveSafe(deps.vault.noteRelPath(noteId));
    const noteExists = (await stat(noteAbs).catch(() => null)) !== null;
    if (noteExists) {
      await this.applyLocalUpdate(ctx, { ...item, docId }, signal);
      return;
    }
    await deps.notes.create(notePayload, { preserveUpdatedAt: true });
    const fp = noteFingerprint(notePayload);
    // 镜像身份属性（note-id/vault-id/指纹/updated），记录丢失后据此重建（1.8）
    await deps.client.setBlockAttrs(
      docId,
      {
        [SIYUAN_ATTR_NOTE_ID]: noteId,
        [SIYUAN_ATTR_VAULT_ID]: rec.vaultId,
        [SIYUAN_ATTR_SYNCED_HASH]: fp,
        [SIYUAN_ATTR_SYNCED_UPDATED]: updatedAt
      },
      { signal }
    );
    await deps.client.flushTransaction({ signal });
    record.notebookId = doc.notebookId;
    record.hPath = doc.hPath;
    record.state = 'synced';
    record.syncedHash = fp;
    record.syncedRemoteUpdated = updatedAt;
    record.syncedAt = this.nowIso();
    record.flags = { lossy, mediaIncomplete: conv.mediaIncomplete };
    rec.items[noteId] = record;
    await deps.store.save();
    ctx.successCount++;
    ctx.snapshot.counts = { ...ctx.snapshot.counts, added: ctx.snapshot.counts.added + 1 };
    ctx.touchedDocIds.push(docId);
  }

  private async applyLocalUpdate(ctx: RunContext, item: SyncPlanItem, signal: AbortSignal): Promise<void> {
    const deps = this.deps;
    const rec = deps.store.getRecord();
    const noteId = item.noteId;
    const docId = item.docId;
    if (docId === undefined || !SIYUAN_DOC_ID_PATTERN.test(docId)) {
      throw new ValidationError('文档 ID 不合法，无法更新本地');
    }
    const doc = ctx.remoteDocs.get(docId);
    // 乐观锁基准先读（与用户编辑的竞争窗口最小化）
    const { note: existing, mtimeMs } = await deps.notes.readWithMtime(noteId);
    const exported = await deps.client.exportMdContent(docId, { signal });
    // P0-14 降级检测（设计 1.9 时序：导出后先检测，再下载资源）
    const detection = await this.detectLossy(docId, signal);
    const mappings = await this.downloadNoteAssets(noteId, extractRemoteAssetRefs(exported.content), signal);
    const conv = fromSiyuanMarkdown(exported.content, mappings);
    const lossy = conv.lossy || detection.lossy;
    let attrs: Record<string, string> = {};
    try {
      attrs = await deps.client.getBlockAttrs(docId, { signal });
    } catch {
      attrs = {}; // 属性读取失败不阻断正文更新（身份已由记录确认）
    }
    const titleResult = sanitizeDocTitle(ctx.docTitles.get(docId) ?? existing.meta.title);
    if (titleResult.adjusted && titleResult.issue !== undefined) this.addIssueRaw(ctx, item, titleResult.issue);
    for (const issue of conv.issues) this.addIssueRaw(ctx, item, issue);
    const updatedAt = doc !== undefined && doc.updated.length > 0 ? doc.updated : this.nowIso();
    // P0-14：先剥离顶部旧说明（重复拉取/远端带回旧说明时替换而不是叠加），命中再加新说明
    let body = stripLossyNotice(conv.markdown);
    if (lossy) {
      const parts = lossyNoticeParts(conv, detection);
      body = `${buildLossyNotice(parts)}\n\n${body}`;
      ctx.lossyDocCount++;
      this.addIssueRaw(ctx, item, lossyIssueMessage(parts));
    }
    // S1：覆盖前旧版本入回收站（可经界面还原；标签可检索）
    await deps.notes.snapshotToTrash(existing, '同步覆盖前的版本');
    const patch: Note = {
      meta: {
        id: noteId,
        type: existing.meta.type,
        title: titleResult.title,
        tags: attrs['tags'] !== undefined ? parseRemoteTags(attrs['tags']) : existing.meta.tags,
        url:
          attrs[SIYUAN_ATTR_URL] !== undefined && attrs[SIYUAN_ATTR_URL].length > 0
            ? attrs[SIYUAN_ATTR_URL]
            : existing.meta.url,
        summary:
          attrs[SIYUAN_ATTR_SUMMARY] !== undefined && attrs[SIYUAN_ATTR_SUMMARY].length > 0
            ? attrs[SIYUAN_ATTR_SUMMARY]
            : existing.meta.summary,
        createdAt: existing.meta.createdAt,
        updatedAt
      },
      body,
      relativePath: existing.relativePath
    };
    try {
      // history:'skip'（0.10.0 批次 3 C05 一行旁路）：拉取覆盖不产生版本历史自动快照——
      // 既有 snapshotToTrash 回收站快照独立保留（OQ5 裁定：两套快照语义并存互不干扰）
      await deps.notes.update(noteId, patch, mtimeMs, { preserveUpdatedAt: true, history: 'skip' });
    } catch (err) {
      if (err instanceof ConflictError) {
        // 用户正在编辑：不覆盖（已入回收站的快照保留了本次同步前状态，无害）
        this.addIssue(ctx, item, '本地编辑中，已跳过');
        return;
      }
      throw err;
    }
    // 指纹以实际落盘内容为准
    const written = await deps.notes.read(noteId);
    const fp = noteFingerprint(written);
    await deps.client.setBlockAttrs(
      docId,
      {
        [SIYUAN_ATTR_NOTE_ID]: noteId,
        [SIYUAN_ATTR_VAULT_ID]: rec.vaultId,
        [SIYUAN_ATTR_SYNCED_HASH]: fp,
        [SIYUAN_ATTR_SYNCED_UPDATED]: updatedAt
      },
      { signal }
    );
    await deps.client.flushTransaction({ signal });
    const base = rec.items[noteId];
    rec.items[noteId] = {
      docId,
      notebookId: doc?.notebookId ?? base?.notebookId ?? '',
      hPath: doc?.hPath ?? base?.hPath ?? '',
      origin: base?.origin ?? 'pull',
      state: 'synced',
      syncedHash: fp,
      syncedRemoteUpdated: updatedAt,
      syncedAt: this.nowIso(),
      rebuilt: base?.rebuilt ?? false,
      flags: { lossy, mediaIncomplete: conv.mediaIncomplete }
    };
    await deps.store.save();
    ctx.successCount++;
    ctx.snapshot.counts = { ...ctx.snapshot.counts, updated: ctx.snapshot.counts.updated + 1 };
    ctx.touchedDocIds.push(docId);
  }

  // ---- 降级检测（P0-14，设计 1.9） ----

  /**
   * 对本次拉取的一篇文档跑降级检测：三条汇总 SQL（SqlTemplates 集中管理，R8）——
   * ① 无法完整转换的块类型计数；② refs 表中指向文档外的块引用计数；③ 闪卡属性计数。
   * 任一命中 → lossy（调用方据此写标记与正文说明）。
   * 查询失败向上抛：由逐篇兜底记为失败、不写该篇——检测不了就不能确认「非降级」，
   * 静默放行会让未标记的降级笔记被回推覆盖思源原文（P0-14 的底线）。
   */
  private async detectLossy(docId: string, signal: AbortSignal): Promise<LossyDetection> {
    const details: string[] = [];
    const typeRes = await this.deps.client.sql(SqlTemplates.lossyBlockTypeCounts(docId), { signal });
    for (const row of typeRes.rows) {
      const type = typeof row['block_type'] === 'string' ? row['block_type'] : '';
      const cnt = Number(row['cnt'] ?? 0);
      if (type.length === 0 || !Number.isFinite(cnt) || cnt <= 0) continue;
      details.push(`${LOSSY_BLOCK_TYPE_LABELS[type] ?? type}：${cnt} 处`);
    }
    const refRes = await this.deps.client.sql(SqlTemplates.outboundRefCount(docId), { signal });
    const refCount = Number(refRes.rows[0]?.['outbound_ref_count'] ?? 0);
    if (Number.isFinite(refCount) && refCount > 0) details.push(`指向文档外的块引用：${refCount} 处`);
    const riffRes = await this.deps.client.sql(SqlTemplates.riffDeckAttrCount(docId), { signal });
    const riffCount = Number(riffRes.rows[0]?.['riff_deck_count'] ?? 0);
    if (Number.isFinite(riffCount) && riffCount > 0) details.push(`闪卡：${riffCount} 处`);
    return { lossy: details.length > 0, details };
  }

  // ---- 历史与重读 ----

  /** S1：覆盖前建历史快照并确认已入 searchHistory 索引；确认不了返回 false（调用方不得覆盖） */
  private async ensureHistory(docId: string, signal: AbortSignal): Promise<boolean> {
    const deps = this.deps;
    try {
      await deps.client.createDocHistory(docId, { signal });
    } catch {
      return false;
    }
    try {
      const total = await deps.client.countHistory(docId, 'all', { signal });
      return total > 0;
    } catch {
      return false;
    }
  }

  /** 重读思源 updated（调用前须已 flushTransaction），按思源时区换算为 ISO */
  private async rereadUpdated(ctx: RunContext, docId: string, signal: AbortSignal): Promise<string> {
    const res = await this.deps.client.sql(SqlTemplates.docRowsByIds([docId]), { signal });
    const row = res.rows[0];
    if (row === undefined) return '';
    const stamp = typeof row['updated'] === 'string' ? row['updated'] : '';
    return stampToIso(stamp, ctx.tzOffsetMinutes);
  }

  // ---- 媒体（设计 1.11：流式传输、逐文件落盘、失败留占位不连坐） ----

  /** 本次需要上传的媒体文件数与总字节（assets 命中且 size+mtime 未变的复用，不重传） */
  private async countPlannedMedia(ctx: RunContext, plan: SyncPlan): Promise<{ count: number; bytes: number }> {
    const deps = this.deps;
    const rec = deps.store.getRecord();
    const candidateIds = new Set(
      plan.items.filter((i) => i.action === 'create' || i.action === 'update').map((i) => i.noteId)
    );
    const refs = new Set<string>();
    for (const note of ctx.notes) {
      if (!candidateIds.has(note.meta.id)) continue;
      for (const r of extractLocalMediaRefs(note.body)) refs.add(r.ref);
    }
    let count = 0;
    let bytes = 0;
    for (const ref of refs) {
      const st = await stat(deps.vault.resolveSafe(ref)).catch(() => null);
      if (st === null) continue;
      const asset = rec.assets[ref];
      if (asset !== undefined && asset.remotePath.length > 0 && asset.size === st.size && asset.mtimeMs === st.mtimeMs) {
        continue; // 命中：不重传（P0-18）
      }
      count++;
      bytes += st.size;
    }
    return { count, bytes };
  }

  /** 上传一篇笔记的媒体：assets 记录命中即复用；每上传一个文件立即落盘记录（P0-09） */
  private async uploadNoteMedia(
    ctx: RunContext,
    note: Note,
    mediaByNote: Map<string, MediaMapping[]>,
    signal: AbortSignal
  ): Promise<void> {
    const deps = this.deps;
    const rec = deps.store.getRecord();
    const refs = extractLocalMediaRefs(note.body);
    const mappings: MediaMapping[] = [];
    if (refs.length === 0) {
      mediaByNote.set(note.meta.id, mappings);
      return;
    }
    for (const r of refs) {
      if (signal.aborted) throw new SiyuanError({ kind: 'aborted', message: '已取消' });
      const abs = deps.vault.resolveSafe(r.ref);
      const st = await stat(abs).catch(() => null);
      if (st === null) {
        mappings.push({ localRel: r.ref, error: '媒体文件不存在' });
        continue;
      }
      const asset = rec.assets[r.ref];
      if (
        asset !== undefined &&
        asset.remotePath.length > 0 &&
        asset.size === st.size &&
        asset.mtimeMs === st.mtimeMs
      ) {
        mappings.push({ localRel: r.ref, remotePath: asset.remotePath }); // 命中：不重传（P0-18）
        continue;
      }
      try {
        const sha = await this.fileSha256(abs);
        const up = await deps.client.uploadAsset({
          localPath: abs,
          signal,
          onProgress: () => {
            this.emit(ctx, 'media', ctx.mediaCount, ctx.mediaCount + 1, undefined, path.basename(r.ref));
          }
        });
        rec.assets[r.ref] = { sha256: sha, size: st.size, mtimeMs: st.mtimeMs, remotePath: up.path };
        await deps.store.save(); // 逐文件落盘：中断重跑不重传已完成文件（P0-09）
        ctx.mediaCount++;
        ctx.mediaBytes += st.size;
        mappings.push({ localRel: r.ref, remotePath: up.path });
      } catch (err) {
        if (signal.aborted || (err instanceof SiyuanError && err.kind === 'aborted')) throw err;
        // 上传失败：原位置留占位并计入结果，不连坐其他内容（P0-19）
        mappings.push({
          localRel: r.ref,
          error: err instanceof SiyuanError && err.message.length > 0 ? err.message : '上传失败'
        });
      }
    }
    mediaByNote.set(note.meta.id, mappings);
  }

  /** 下载一篇笔记引用的思源资源：mediaLocal 命中且本地文件存在即复用；失败留占位（P0-19） */
  private async downloadNoteAssets(
    noteId: string,
    refs: RemoteAssetRef[],
    signal: AbortSignal
  ): Promise<MediaMapping[]> {
    const deps = this.deps;
    const rec = deps.store.getRecord();
    const mappings: MediaMapping[] = [];
    if (refs.length === 0) return mappings;
    const noteRel = deps.vault.noteRelPath(noteId);
    const tempDir = await this.ensureTempDir();
    const seen = new Set<string>();
    for (const r of refs) {
      if (r.kind === 'other') continue; // 附件：转换器留「附件未同步」占位
      if (seen.has(r.remotePath)) continue;
      seen.add(r.remotePath);
      if (signal.aborted) throw new SiyuanError({ kind: 'aborted', message: '已取消' });
      // 已拉取过且本地文件存在：直接复用（P0-18）
      const local = rec.mediaLocal[r.remotePath];
      if (local !== undefined) {
        const st = await stat(deps.vault.resolveSafe(local.localRel)).catch(() => null);
        if (st !== null) {
          mappings.push({ localRel: local.localRel, remotePath: r.remotePath });
          continue;
        }
      }
      const tempPath = path.join(tempDir, path.basename(r.remotePath) || `asset-${seen.size}`);
      try {
        await deps.client.downloadFile(r.remotePath, tempPath, { signal });
        const st = await stat(tempPath);
        let rel = '';
        let sha = '';
        if (r.kind === 'image') {
          const buffer = await readFile(tempPath);
          rel = await deps.media.saveImage(noteRel, buffer, path.extname(r.remotePath));
          sha = createHash('sha256').update(buffer).digest('hex');
        } else if (r.kind === 'video') {
          rel = await deps.media.saveVideoByCopy(tempPath, noteRel, { signal });
          sha = await this.fileSha256(tempPath);
        } else {
          rel = await deps.media.saveAudioByCopy(tempPath, noteRel, { signal });
          sha = await this.fileSha256(tempPath);
        }
        rec.mediaLocal[r.remotePath] = { localRel: rel, sha256: sha, size: st.size };
        await deps.store.save(); // 逐文件落盘（P0-09 镜像）
        mappings.push({ localRel: rel, remotePath: r.remotePath });
      } catch (err) {
        if (signal.aborted || (err instanceof SiyuanError && err.kind === 'aborted')) throw err;
        mappings.push({
          localRel: '',
          remotePath: r.remotePath,
          error: err instanceof SiyuanError && err.message.length > 0 ? err.message : '下载失败'
        });
      } finally {
        // 临时文件不进 notes/（取消后 notes/ 无临时文件，1.16 用例）
        await rm(tempPath, { force: true }).catch(() => undefined);
      }
    }
    return mappings;
  }

  private async ensureTempDir(): Promise<string> {
    const dir = this.deps.tempDir ?? path.join(tmpdir(), `kb-siyuan-${randomUUID()}`);
    await mkdir(dir, { recursive: true });
    return dir;
  }

  /** 流式 SHA-256（大视频文件不进内存） */
  private async fileSha256(absPath: string): Promise<string> {
    const hash = createHash('sha256');
    await new Promise<void>((resolve, reject) => {
      const stream = createReadStream(absPath);
      stream.on('data', (chunk: string | Buffer) => hash.update(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
      stream.on('end', () => resolve());
      stream.on('error', (err: Error) => reject(err));
    });
    return hash.digest('hex');
  }
}

/** 引擎内部的整体性中止（连接失败、只读、清单不可读等：整次 failed） */
class EngineAbort extends Error {
  constructor(message: string, readonly holistic: boolean) {
    super(message);
    this.name = 'EngineAbort';
  }
}

/** confirmReasons 的固定顺序（与计划器一致，引擎追加裁定⑭的原因时排序用） */
const REASON_ORDER: SyncConfirmReason[] = [
  'first-sync',
  'conflict',
  'has-delete',
  'batch-delete',
  'large-scale',
  'target-unconfirmed',
  'inbound-refs'
];

/** 错误 → 简体中文用户可读说明（不透出思源英文原始报错，设计 8） */
function mapErrorMessage(err: unknown): string {
  if (err instanceof EngineAbort) return err.message;
  if (err instanceof SiyuanError) {
    switch (err.kind) {
      case 'auth':
        return '无法连接思源：Token 无效，请检查设置中的 API Token';
      case 'rate-limited':
        return '无法连接思源：认证失败次数过多，思源暂时拒绝了连接';
      case 'timeout':
        return '无法连接思源：请求超时，请检查思源地址与网络';
      case 'unreachable':
        return '无法连接思源：请检查地址与端口是否正确、思源是否已启动';
      case 'aborted':
        return '请求已取消';
      case 'api':
        return err.apiMsg && err.apiMsg.length > 0 ? `思源返回错误：${err.apiMsg}` : '思源接口返回错误';
      default:
        return `思源接口返回 HTTP ${err.httpStatus ?? '未知'}`;
    }
  }
  if (err instanceof ValidationError) return err.message;
  return err instanceof Error && err.message.length > 0 ? err.message : '同步失败：发生未知错误';
}