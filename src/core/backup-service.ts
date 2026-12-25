/**
 * BackupService：一键全库备份与保守还原（0.11.0 批次 4 C06）。纯 Node 实现，不依赖 electron
 * （ipc-contract 显式断言钉死，prefs/history 先例同款）；NoteService/HistoryService 构造注入
 * （依赖倒置惯例）——还原写库仅经既有公共路径（create/update/readWithMtime + history.create），
 * 零新写路径；备份全程对库只读（只读流，零写零删零 rename——watcher 不触发、同步指纹不变）。
 *
 * 备份 = 字节级白名单递归复制（忠实副本，不解析不改写，坏文件也原样保留现场）：
 * - 白名单（OQ2 裁定清单）：notes/ 整树（.md）+ media/ 整树（全部文件，含孤儿媒体）+
 *   .kbmeta/siyuan-sync.json + .kbmeta/prefs.json + .kbmeta/templates/ 整树；
 * - 排除：.kbmeta/history/（不枚举即排除——快照是本地安全网不随备份）、.trash/（库根下不在白名单）、
 *   userData config.json（天然不在库根，含思源 Token 敏感且绑机）、文件名含 .corrupt- 的隔离现场（枚举滤除）；
 * - 枚举序确定性：notes → media → .kbmeta（各类内相对路径字典序）；
 * - 产物 = <用户目录>/<库根目录名>-backup-<yyyyMMdd-HHmmss>[-序号]/，目录树按相对路径镜像；
 * - manifest 写入时机：复制循环完整跑完（未取消）才原子写 backup-manifest.json——取消或任务级
 *   致命失败（枚举崩溃/目标目录不可写）不写（不完整产物无身份）；单文件失败计 failCount/issues
 *   但不阻断 manifest（忠实副本语义：失败如实披露）；
 * - P1 自检：manifest 写入后重扫产物目录（文件数与字节和）与 manifest 计数/字节比对，
 *   差异入 selfCheck.diff 披露（仅披露不修正）。
 *
 * 还原 = 保守合并（只触碰 notes/ 与 media/，四重兜底，本批唯一大规模写库特性）：
 * - manifest 门禁（存在/可解析/必备字段齐 version/createdAt/noteCount + notes/ 子目录存在，
 *   否则拒绝「该目录不是有效的备份」）→ 渲染层确认框（文案 PRD 定稿）→ 逐篇执行；
 * - 逐篇：codec 解析（坏文件跳过计 issues「文件损坏，已跳过」）→ id 已存在 →
 *   history.create(noteId, 'safety')（经注入方法写入，不直接触碰目录——头注写权限归属惯例；
 *   history 未注入 → 该篇 fail「无法保证可回退，已跳过」，安全快照是还原前置条件不静默降级）→
 *   notes.readWithMtime → notes.update(patch, mtimeMs, { history: 'skip' })（防双份快照 +
 *   mtime 乐观锁 + ConflictError 中文透传不强覆；id/type/createdAt 不可变由既有 update 保证）；
 *   id 不存在 → notes.create 保留原 id 与 createdAt（type 防御校验非法回落 'note'，同库血统）；
 * - 媒体：同名跳过（不覆盖现有字节）、缺失才流式复制（可取消）；先笔记后媒体（PRD 文案顺序同款）；
 * - 永不删除：备份未包含的当前笔记保留不删；不恢复 prefs/同步记录/模板（确认框文案明示）；
 * - 取消保留已完成部分；终态如实报告。
 *
 * 编排口径参照 BulkService.runSerial 而不复用代码（private + 耦合批量域类型，PRD §5-13 裁定）：
 * 私有串行驱动逐条检查取消（取消即停、已完成保留）、单条失败计 issues 不中断、
 * onProgress 推 n/N + 当前条目 + 字节。单任务锁：备份与还原互斥（占用中发起另一任务 →
 * ValidationError 中文「已有备份/还原任务进行中」）；取消 = AbortController 信号（cancel() 触发，
 * 外部 ctx.signal 亦接线汇聚——测试直 abort 与 backup:cancel 双路径兼容）。
 */
import { createReadStream, createWriteStream, promises as fsp } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import {
  BACKUP_DIR_SUFFIX,
  BACKUP_MANIFEST_FILE,
  MEDIA_DIR,
  META_DIR,
  NOTES_DIR,
  NOTE_FILE_EXT,
  PREFS_FILE_NAME,
  SIYUAN_SYNC_RECORD_FILE,
  TEMPLATES_DIR,
  UUID_PATTERN,
  VALID_NOTE_TYPES
} from '../shared/constants';
import type {
  BackupManifest,
  BackupRunContext,
  BackupRunResult,
  FrontMatter,
  Note,
  RestorePreview,
  RestoreResult
} from '../shared/types';
import { CANCELLED_MESSAGE } from '../shared/cancel';
import { CoreError, SafeFs, ValidationError } from './safe-fs';
import { FrontmatterCodec } from './frontmatter';
import type { HistoryService } from './history-service';
import type { NoteService } from './note-service';
import type { PrefsService } from './prefs-service';

/** 隔离现场文件名特征（*.corrupt-<时间戳>；枚举时滤除，不读不写不复制） */
const CORRUPT_MARKER = '.corrupt-';

/** 文件是否存在（不存在返回 false） */
async function fileExists(file: string): Promise<boolean> {
  try {
    await fsp.stat(file);
    return true;
  } catch {
    return false;
  }
}

/** 目录是否存在（不存在或非目录返回 false） */
async function dirExists(dir: string): Promise<boolean> {
  try {
    const stat = await fsp.stat(dir);
    return stat.isDirectory();
  } catch {
    return false;
  }
}

/** 当前时间 → 产物目录时间戳部（yyyyMMdd-HHmmss，本地时间；字典序即时间序） */
function tsStamp(date: Date): string {
  const pad = (value: number, width = 2): string => String(value).padStart(width, '0');
  return (
    `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}` +
    `-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`
  );
}

/** 错误 → 简体中文原因（bulk-service issueMessage 同口径：CoreError 中文透传，其余包中文外壳） */
function issueMessage(err: unknown, action: string): string {
  if (err instanceof CoreError) return err.message;
  const detail = err instanceof Error ? err.message : String(err);
  return detail.length > 0 ? `${action}失败：${detail}` : `${action}失败`;
}

/** 串行驱动单条产出：ok=false 且 skipped=true = 跳过（不计失败）；bytes = 本条复制字节 */
interface SerialStepOutcome {
  ok: boolean;
  skipped?: boolean;
  message?: string;
  bytes?: number;
}

/** 串行驱动终态汇总 */
interface SerialAgg {
  cancelled: boolean;
  doneCount: number;
  failCount: number;
  skipCount: number;
  bytesCopied: number;
  issues: Array<{ path: string; message: string }>;
}

/** 备份枚举项（rel = 库根相对 POSIX 路径；kind 供 manifest 分类计数） */
interface BackupItem {
  rel: string;
  kind: 'note' | 'media' | 'meta';
}

/** 还原条目（rel = 备份内相对 POSIX 路径；kind 决定笔记/媒体分路） */
interface RestoreItem {
  rel: string;
  kind: 'note' | 'media';
}

export class BackupService {
  private readonly kbRoot: string;
  private readonly notes: NoteService;
  /** 还原安全快照依赖（装配必注入；null 时还原逐篇 fail「无法保证可回退，已跳过」——严格口径不静默降级） */
  private readonly history: HistoryService | null;
  private readonly appVersion: string;
  private readonly safeFs: SafeFs;
  private readonly codec: FrontmatterCodec;
  /** prefs 依赖（0.14.0 批次 3 C58，D3）：备份成功终态 best-effort 记录 lastBackupAt——
   *  可选注入（未注入静默跳过——测试夹具旧装配兼容）；core 服务间装配零新增 IPC */
  private readonly prefs: PrefsService | null;
  /** 单任务锁（备份与还原互斥） */
  private busy = false;
  /** 当前运行的取消控制器（cancel() 触发；运行结束置 null——cancel 幂等） */
  private controller: AbortController | null = null;

  constructor(
    kbRoot: string,
    deps: {
      notes: NoteService;
      history: HistoryService | null;
      appVersion?: string;
      safeFs?: SafeFs;
      /** prefs 注入（0.14.0 批次 3 C58；缺省未注入时终态记录静默跳过） */
      prefs?: PrefsService | null;
    }
  ) {
    this.kbRoot = kbRoot;
    this.notes = deps.notes;
    this.history = deps.history;
    this.appVersion = deps.appVersion ?? '';
    this.safeFs = deps.safeFs ?? new SafeFs();
    this.codec = new FrontmatterCodec();
    this.prefs = deps.prefs ?? null;
  }

  // ---- 公开 API ----

  /** 发起备份（dir 空校验先于锁；占用中抛 ValidationError 中文） */
  async start(payload: { dir: string }, ctx: BackupRunContext): Promise<BackupRunResult> {
    const dir = this.prepareDir(payload);
    return this.withLock(ctx, (innerCtx) => this.startInner(dir, innerCtx));
  }

  /** 还原预览（manifest 门禁 + 统计；只读不触碰库；不占任务锁） */
  async restorePreview(dir: string): Promise<RestorePreview> {
    const target = typeof dir === 'string' ? dir.trim() : '';
    if (target.length === 0) {
      throw new ValidationError('备份目录不能为空');
    }
    const manifest = await this.readManifest(target);
    const backupNotesDir = join(target, NOTES_DIR);
    if (manifest === null || !(await dirExists(backupNotesDir))) {
      return {
        valid: false,
        reason: '该目录不是有效的备份',
        overwriteCount: 0,
        newCount: 0,
        mediaTotal: 0,
        mediaToCopy: 0
      };
    }
    // 备份 notes/ 全部 .md：codec 解析取 id（坏文件/非 UUID id 计入不可恢复披露）
    const backupNoteAbs = await this.listFilesRecursive(
      backupNotesDir,
      (name) => name.toLowerCase().endsWith(NOTE_FILE_EXT)
    );
    const backupIds = new Set<string>();
    let badCount = 0;
    for (const abs of backupNoteAbs) {
      try {
        const raw = await fsp.readFile(abs, 'utf8');
        const id = this.codec.parseFull(raw).meta.id;
        if (UUID_PATTERN.test(id)) backupIds.add(id);
        else badCount += 1;
      } catch {
        badCount += 1;
      }
    }
    // 当前库 id 集合（notes/ 目录枚举，UUID 形态文件名）
    const currentNoteAbs = await this.listFilesRecursive(
      join(this.kbRoot, NOTES_DIR),
      (name) => name.toLowerCase().endsWith(NOTE_FILE_EXT)
    );
    const currentIds = new Set<string>();
    for (const abs of currentNoteAbs) {
      const id = basename(abs, NOTE_FILE_EXT);
      if (UUID_PATTERN.test(id)) currentIds.add(id);
    }
    let overwriteCount = 0;
    let newCount = 0;
    for (const id of backupIds) {
      if (currentIds.has(id)) overwriteCount += 1;
      else newCount += 1;
    }
    // media 枚举 → 总数 / 当前库缺失待复制数（按库根相对路径比对存在性）
    const backupMediaAbs = await this.listFilesRecursive(join(target, MEDIA_DIR));
    let mediaToCopy = 0;
    for (const abs of backupMediaAbs) {
      const rel = this.toRel(target, abs);
      if (rel !== null && !(await fileExists(join(this.kbRoot, rel)))) mediaToCopy += 1;
    }
    const preview: RestorePreview = {
      valid: true,
      backupCreatedAt: manifest.createdAt,
      overwriteCount,
      newCount,
      mediaTotal: backupMediaAbs.length,
      mediaToCopy
    };
    if (badCount > 0) preview.badCount = badCount;
    return preview;
  }

  /** 发起还原（dir 空校验先于锁；占用中抛 ValidationError 中文；manifest 门禁不过抛中文校验错误） */
  async restore(payload: { dir: string }, ctx: BackupRunContext): Promise<RestoreResult> {
    const dir = this.prepareDir(payload);
    return this.withLock(ctx, (innerCtx) => this.restoreInner(dir, innerCtx));
  }

  /** 取消进行中的任务（备份/还原共用；无运行时为空操作——幂等） */
  cancel(): void {
    this.controller?.abort();
  }

  /** 单任务锁只读查询面（0.17.0 批次 1 C91——BackupScheduler 门1 避让判定；busy 语义与
   *  start/restore 互斥锁同源，零新状态零行为变更） */
  isBusy(): boolean {
    return this.busy;
  }

  // ---- 运行骨架 ----

  /** 载荷校验（dir 非空；占用检查与任务级前置在 withLock/inner 内） */
  private prepareDir(payload: { dir: string }): string {
    const dir = typeof payload?.dir === 'string' ? payload.dir.trim() : '';
    if (dir.length === 0) {
      throw new ValidationError('备份目录不能为空');
    }
    return dir;
  }

  /**
   * 单任务锁包裹：占用中抛中文校验错误；本次运行创建内部 AbortController，
   * 外部 ctx.signal 接线汇聚（cancel() 与外部直 abort 双路径同义）；终态释放锁。
   * task 收到内部上下文（signal = 本次运行控制器）——串行循环与流式复制统一消费内部信号。
   */
  private async withLock<T>(ctx: BackupRunContext, task: (innerCtx: BackupRunContext) => Promise<T>): Promise<T> {
    if (this.busy) {
      throw new ValidationError('已有备份/还原任务进行中');
    }
    this.busy = true;
    const controller = new AbortController();
    this.controller = controller;
    const forward = (): void => controller.abort();
    if (ctx.signal.aborted) forward();
    else ctx.signal.addEventListener('abort', forward, { once: true });
    try {
      return await task({ signal: controller.signal, onProgress: ctx.onProgress });
    } finally {
      ctx.signal.removeEventListener('abort', forward);
      this.busy = false;
      this.controller = null;
    }
  }

  // ---- 备份主链路 ----

  private async startInner(dir: string, ctx: BackupRunContext): Promise<BackupRunResult> {
    if (!(await dirExists(dir))) {
      throw new ValidationError('备份目录不存在，请重新选择');
    }
    const startedAt = Date.now();
    // 白名单枚举（任务级：枚举崩溃向上抛——不写 manifest，无身份产物）
    const items = await this.enumerateBackupItems();
    // 产物目录：<dir>/<库根目录名>-backup-<yyyyMMdd-HHmmss>[-序号]
    const vaultName = basename(this.kbRoot);
    const baseName = `${vaultName}${BACKUP_DIR_SUFFIX}-${tsStamp(new Date())}`;
    let targetDir = join(dir, baseName);
    for (let n = 2; ; n += 1) {
      if (!(await dirExists(targetDir))) break;
      targetDir = join(dir, `${baseName}-${n}`);
    }
    await fsp.mkdir(targetDir, { recursive: true }); // 不可写 → 任务级失败向上抛（不写 manifest）

    // 分类计数（manifest 与自检用；成功复制才计）
    let noteCopied = 0;
    let mediaCopied = 0;
    let metaCopied = 0;

    const agg = await this.runSerial(
      items,
      (item) => item.rel,
      ctx,
      async (item) => {
        const src = join(this.kbRoot, item.rel);
        const dest = join(targetDir, item.rel);
        try {
          const bytes = await this.streamCopy(src, dest, ctx.signal);
          if (item.kind === 'note') noteCopied += 1;
          else if (item.kind === 'media') mediaCopied += 1;
          else metaCopied += 1;
          return { ok: true, bytes };
        } catch (err) {
          if (ctx.signal.aborted) throw err; // 取消中途：驱动判定 cancelled（半截产物已由 streamCopy 删除）
          return { ok: false, message: issueMessage(err, '复制文件') };
        }
      }
    );

    // manifest 写入时机：循环完整跑完（未取消）才写；取消 → 不写（不完整产物无身份）
    let manifest: BackupManifest | null = null;
    let selfCheck: BackupRunResult['selfCheck'];
    if (!agg.cancelled) {
      manifest = {
        version: 1,
        createdAt: new Date().toISOString(),
        appVersion: this.appVersion,
        vaultName,
        noteCount: noteCopied,
        mediaCount: mediaCopied,
        bytes: agg.bytesCopied,
        durationMs: Date.now() - startedAt,
        failCount: agg.failCount,
        issues: agg.issues
      };
      await this.safeFs.atomicWrite(join(targetDir, BACKUP_MANIFEST_FILE), JSON.stringify(manifest, null, 2));
      // lastBackupAt 记录（0.14.0 批次 3 C58，D3）：仅备份成功终态（manifest 原子写成功后）——
      // best-effort（catch 吞错：备份成功不因 prefs 写失败而失败，UNCLEAR-6）；prefs 未注入
      // 静默跳过（测试夹具旧装配兼容）；取消/任务级失败不达此处（不写 manifest = 忠实口径）
      if (this.prefs !== null) {
        try {
          await this.prefs.setLastBackupAt(new Date().toISOString());
        } catch {
          // 静默：记录失败不阻断备份主流程（best-effort 语义）
        }
      }
      // P1 自检：重扫产物目录与 manifest 计数/字节比对（仅披露不修正）
      selfCheck = await this.selfCheck(targetDir, manifest, noteCopied + mediaCopied + metaCopied);
    }

    const result: BackupRunResult = {
      targetDir,
      cancelled: agg.cancelled,
      manifest,
      doneCount: agg.doneCount,
      totalCount: items.length,
      bytesCopied: agg.bytesCopied,
      issues: agg.issues
    };
    if (selfCheck !== undefined) result.selfCheck = selfCheck;
    return result;
  }

  /**
   * 白名单枚举（OQ2 裁定清单，纯常量口径）：notes/ 整树（.md）→ media/ 整树（全部文件）→
   * .kbmeta 资产（siyuan-sync.json → prefs.json → templates/ 整树）。
   * 排除：.kbmeta/history/（不枚举即排除）、.trash/（不在白名单）、userData config.json（天然不在库根）、
   * 文件名含 .corrupt- 的隔离现场（枚举滤除）。枚举序确定性：各类内相对路径字典序。
   */
  private async enumerateBackupItems(): Promise<BackupItem[]> {
    const out: BackupItem[] = [];
    const notCorrupt = (name: string): boolean => !name.includes(CORRUPT_MARKER);
    const isMd = (name: string): boolean => name.toLowerCase().endsWith(NOTE_FILE_EXT);
    // notes/ 整树（.md，大小写不敏感）
    const noteFiles = await this.listFilesRecursive(
      join(this.kbRoot, NOTES_DIR),
      (name) => isMd(name) && notCorrupt(name)
    );
    for (const abs of noteFiles) out.push({ rel: this.toRel(this.kbRoot, abs) as string, kind: 'note' });
    // media/ 整树（全部文件，含孤儿媒体——忠实副本）
    const mediaFiles = await this.listFilesRecursive(join(this.kbRoot, MEDIA_DIR), notCorrupt);
    for (const abs of mediaFiles) out.push({ rel: this.toRel(this.kbRoot, abs) as string, kind: 'media' });
    // .kbmeta 白名单资产（顺序：siyuan-sync.json → prefs.json → templates/ 整树）
    const syncFile = join(this.kbRoot, META_DIR, SIYUAN_SYNC_RECORD_FILE);
    if (await fileExists(syncFile)) out.push({ rel: this.toRel(this.kbRoot, syncFile) as string, kind: 'meta' });
    const prefsFile = join(this.kbRoot, META_DIR, PREFS_FILE_NAME);
    if (await fileExists(prefsFile)) out.push({ rel: this.toRel(this.kbRoot, prefsFile) as string, kind: 'meta' });
    const templateFiles = await this.listFilesRecursive(join(this.kbRoot, META_DIR, TEMPLATES_DIR), notCorrupt);
    for (const abs of templateFiles) out.push({ rel: this.toRel(this.kbRoot, abs) as string, kind: 'meta' });
    return out;
  }

  // ---- 还原全链路 ----

  private async restoreInner(dir: string, ctx: BackupRunContext): Promise<RestoreResult> {
    // manifest 门禁（与 restorePreview 同口径；restore 时再验一次——预览与执行之间目录可能被改动）
    const manifest = await this.readManifest(dir);
    const backupNotesDir = join(dir, NOTES_DIR);
    if (manifest === null || !(await dirExists(backupNotesDir))) {
      throw new ValidationError('该目录不是有效的备份');
    }
    const result: RestoreResult = {
      cancelled: false,
      updatedCount: 0,
      createdCount: 0,
      mediaCopied: 0,
      mediaSkipped: 0,
      issues: []
    };
    // 先笔记后媒体（PRD 文案顺序同款）：单一串行列表保证全局 done/total 与顺序语义
    const backupNoteAbs = await this.listFilesRecursive(
      backupNotesDir,
      (name) => name.toLowerCase().endsWith(NOTE_FILE_EXT)
    );
    const backupMediaAbs = await this.listFilesRecursive(join(dir, MEDIA_DIR));
    const items: RestoreItem[] = [];
    for (const abs of backupNoteAbs) {
      items.push({ rel: this.toRel(dir, abs) as string, kind: 'note' });
    }
    for (const abs of backupMediaAbs) {
      items.push({ rel: this.toRel(dir, abs) as string, kind: 'media' });
    }
    const agg = await this.runSerial(
      items,
      (item) => item.rel,
      ctx,
      async (item) =>
        item.kind === 'note'
          ? this.restoreOneNote(dir, item.rel, result, ctx.signal)
          : this.restoreOneMedia(dir, item.rel, result, ctx.signal)
    );
    result.cancelled = agg.cancelled;
    return result;
  }

  /**
   * 还原单篇笔记（设计 1.4.2 步骤 3）：codec 解析（坏文件跳过计 issues）→ id 已存在走
   * safety 快照 + update（history:'skip' 防双份 + mtime 乐观锁 + ConflictError 中文透传不强覆）；
   * id 不存在走 create 保留原 id 与 createdAt。失败路径逐条计 result.issues 不中断；
   * 取消异常向上抛由驱动判定 cancelled。
   */
  private async restoreOneNote(
    dir: string,
    rel: string,
    result: RestoreResult,
    signal: AbortSignal
  ): Promise<SerialStepOutcome> {
    try {
      let meta: FrontMatter;
      let body: string;
      try {
        const raw = await fsp.readFile(join(dir, rel), 'utf8');
        const parsed = this.codec.parseFull(raw);
        meta = parsed.meta;
        body = parsed.body;
      } catch {
        // 坏文件跳过计 issues 不中断（忠实披露）
        const message = '文件损坏，已跳过';
        result.issues.push({ path: rel, message });
        return { ok: false, skipped: true, message };
      }
      if (!UUID_PATTERN.test(meta.id)) {
        const message = '文件损坏，已跳过';
        result.issues.push({ path: rel, message });
        return { ok: false, skipped: true, message };
      }
      const id = meta.id;
      const exists = await fileExists(join(this.kbRoot, NOTES_DIR, `${id}${NOTE_FILE_EXT}`));
      if (exists) {
        // 覆盖路径：安全快照是还原的前置条件（history 未注入 → 该篇 fail，不静默降级——UNCLEAR-9 严格口径）
        if (this.history === null) {
          const message = '无法保证可回退，已跳过';
          result.issues.push({ path: rel, message });
          return { ok: false, message };
        }
        try {
          await this.history.create(id, 'safety');
        } catch (err) {
          const message = `安全快照失败：${issueMessage(err, '快照')}`;
          result.issues.push({ path: rel, message });
          return { ok: false, message };
        }
        const { mtimeMs } = await this.notes.readWithMtime(id);
        const patch: Note = {
          meta,
          body,
          relativePath: `${NOTES_DIR}/${id}${NOTE_FILE_EXT}`,
          absolutePath: undefined
        };
        try {
          // history:'skip' 防双份快照（安全快照已覆盖当前态）；ConflictError 中文透传计 fail 不强覆
          await this.notes.update(id, patch, mtimeMs, { history: 'skip' });
          result.updatedCount += 1;
          return { ok: true };
        } catch (err) {
          const message = issueMessage(err, '写入笔记');
          result.issues.push({ path: rel, message });
          return { ok: false, message };
        }
      }
      // 新增路径：create 保留原 id 与 createdAt（同库血统）；type 防御校验非法回落 'note'
      const type = VALID_NOTE_TYPES.includes(meta.type) ? meta.type : 'note';
      try {
        await this.notes.create({
          meta: { ...meta, type },
          body,
          relativePath: '',
          absolutePath: undefined
        });
        result.createdCount += 1;
        return { ok: true };
      } catch (err) {
        const message = issueMessage(err, '写入笔记');
        result.issues.push({ path: rel, message });
        return { ok: false, message };
      }
    } catch (err) {
      if (signal.aborted) throw err; // 取消中途：驱动判定 cancelled
      const message = issueMessage(err, '还原笔记');
      result.issues.push({ path: rel, message });
      return { ok: false, message };
    }
  }

  /** 还原单个媒体（同名跳过不覆盖现有字节；缺失才流式复制——可取消） */
  private async restoreOneMedia(dir: string, rel: string, result: RestoreResult, signal: AbortSignal): Promise<SerialStepOutcome> {
    const targetAbs = join(this.kbRoot, rel);
    if (await fileExists(targetAbs)) {
      result.mediaSkipped += 1;
      return { ok: true, skipped: true };
    }
    try {
      const bytes = await this.streamCopy(join(dir, rel), targetAbs, signal);
      result.mediaCopied += 1;
      return { ok: true, bytes };
    } catch (err) {
      if (signal.aborted) throw err; // 取消中途：驱动判定 cancelled（半截产物已由 streamCopy 删除）
      const message = issueMessage(err, '复制媒体');
      result.issues.push({ path: rel, message });
      return { ok: false, message };
    }
  }

  // ---- 私有助手 ----

  /**
   * 私有串行驱动（备份/还原共用，参照 runSerial 口径不复用代码）：逐条检查取消信号
   * （取消即停、已完成保留）→ 单条异常捕获计 fail 不中断（取消中途异常判 cancelled 不计 fail）→
   * onProgress(done, total, bytesCopied, title) 回调 → 终态汇总。
   * titleOf：条目 → 进度/问题清单展示的相对路径。
   */
  private async runSerial<T>(
    items: T[],
    titleOf: (item: T) => string,
    ctx: BackupRunContext,
    step: (item: T) => Promise<SerialStepOutcome>
  ): Promise<SerialAgg> {
    const agg: SerialAgg = { cancelled: false, doneCount: 0, failCount: 0, skipCount: 0, bytesCopied: 0, issues: [] };
    const total = items.length;
    for (let i = 0; i < total; i += 1) {
      if (ctx.signal.aborted) {
        agg.cancelled = true;
        break;
      }
      const item = items[i];
      const title = titleOf(item);
      let outcome: SerialStepOutcome;
      try {
        outcome = await step(item);
      } catch (err) {
        if (ctx.signal.aborted) {
          // 取消落在条目中途：已完成部分保留，本条不计失败
          agg.cancelled = true;
          break;
        }
        outcome = { ok: false, message: issueMessage(err, '操作') };
      }
      agg.doneCount += 1;
      if (!outcome.ok) {
        if (outcome.skipped === true) {
          agg.skipCount += 1;
        } else {
          agg.failCount += 1;
          agg.issues.push({ path: title, message: outcome.message ?? '操作失败' });
        }
      }
      if (outcome.bytes !== undefined) agg.bytesCopied += outcome.bytes;
      ctx.onProgress?.({ done: agg.doneCount, total, bytesCopied: agg.bytesCopied, title });
    }
    return agg;
  }

  /**
   * 可取消的流式复制（备份与还原媒体复制统一走此助手）：createReadStream → createWriteStream，
   * 取消中断时销毁两端、等待流关闭后删除半截产物文件并抛「已取消」错误；返回复制字节数（成功后 stat）。
   */
  private async streamCopy(src: string, dest: string, signal?: AbortSignal): Promise<number> {
    const abortError = (): Error => Object.assign(new Error(CANCELLED_MESSAGE), { name: 'AbortError' });
    // 先查取消：已取消时连流都不创建，不落任何文件
    if (signal?.aborted) throw abortError();
    await fsp.mkdir(dirname(dest), { recursive: true });
    const reader = createReadStream(src);
    const writer = createWriteStream(dest);
    // 两端流都关闭的信号（取消路径下删半截产物前必须等到它——否则文件被重新创建/句柄占用）
    const bothClosed = new Promise<void>((resolve) => {
      let closed = 0;
      const onClosed = (): void => {
        closed += 1;
        if (closed >= 2) resolve();
      };
      reader.once('close', onClosed);
      writer.once('close', onClosed);
    });
    const abort = (): void => {
      reader.destroy();
      writer.destroy();
    };
    if (signal) signal.addEventListener('abort', abort, { once: true });
    try {
      await pipeline(reader, writer);
      const stat = await fsp.stat(dest);
      return stat.size;
    } catch (err) {
      // 取消/失败：等流关闭后删除半截产物（备份取消删半截；还原媒体同口径）
      await Promise.race([bothClosed, new Promise((resolve) => setTimeout(resolve, 1_000))]);
      await fsp.rm(dest, { force: true }).catch(() => undefined);
      if (signal?.aborted) throw abortError();
      throw err;
    } finally {
      if (signal) signal.removeEventListener('abort', abort);
    }
  }

  /** 读取备份清单（不存在/不可解析/必备字段不齐 version/createdAt/noteCount → null——门禁拒绝依据） */
  private async readManifest(dir: string): Promise<BackupManifest | null> {
    try {
      const raw = await fsp.readFile(join(dir, BACKUP_MANIFEST_FILE), 'utf8');
      const data = JSON.parse(raw) as Partial<BackupManifest>;
      if (
        typeof data?.version !== 'number' ||
        typeof data.createdAt !== 'string' ||
        data.createdAt.length === 0 ||
        typeof data.noteCount !== 'number'
      ) {
        return null;
      }
      return data as BackupManifest;
    } catch {
      return null;
    }
  }

  /** P1 自检：重扫产物目录（清单文件自身除外）与实际复制文件数、manifest 字节和比对（仅披露不修正） */
  private async selfCheck(targetDir: string, manifest: BackupManifest, copiedFileCount: number): Promise<{ ok: boolean; diff?: string }> {
    try {
      let files = 0;
      let bytes = 0;
      const walk = async (dir: string): Promise<void> => {
        const entries = await fsp.readdir(dir);
        for (const name of entries) {
          const abs = join(dir, name);
          const stat = await fsp.stat(abs).catch(() => null);
          if (stat === null) continue;
          if (stat.isDirectory()) {
            await walk(abs);
          } else if (stat.isFile()) {
            if (name === BACKUP_MANIFEST_FILE) continue; // 清单自身不参与比对
            files += 1;
            bytes += stat.size;
          }
        }
      };
      await walk(targetDir);
      const diffs: string[] = [];
      if (files !== copiedFileCount) diffs.push(`文件数：产物 ${files} / 预期 ${copiedFileCount}`);
      if (bytes !== manifest.bytes) diffs.push(`字节数：产物 ${bytes} / manifest ${manifest.bytes}`);
      return diffs.length === 0 ? { ok: true } : { ok: false, diff: diffs.join('；') };
    } catch (err) {
      return { ok: false, diff: `自检重扫失败：${err instanceof Error ? err.message : String(err)}` };
    }
  }

  /** 递归枚举目录下文件（绝对路径；每层按名称字典序保证确定性；filter 滤除；目录缺失/不可读 → 空） */
  private async listFilesRecursive(absDir: string, filter?: (name: string) => boolean): Promise<string[]> {
    const out: string[] = [];
    const walk = async (dir: string): Promise<void> => {
      let entries: string[];
      try {
        entries = await fsp.readdir(dir);
      } catch {
        return; // 目录缺失/不可读：空（忠实副本对缺失目录不报错）
      }
      entries.sort(); // 字典序确定性
      for (const name of entries) {
        if (filter !== undefined && !filter(name)) continue;
        const abs = join(dir, name);
        const stat = await fsp.stat(abs).catch(() => null);
        if (stat === null) continue;
        if (stat.isDirectory()) await walk(abs);
        else if (stat.isFile()) out.push(abs);
      }
    };
    await walk(absDir);
    return out;
  }

  /** 绝对路径 → 相对基准目录的 POSIX 路径（不在基准内返回 null） */
  private toRel(baseDir: string, abs: string): string | null {
    if (!abs.startsWith(baseDir)) return null;
    const rel = abs.slice(baseDir.length);
    return rel.replace(/^[\\/]/, '').split('\\').join('/');
  }
}