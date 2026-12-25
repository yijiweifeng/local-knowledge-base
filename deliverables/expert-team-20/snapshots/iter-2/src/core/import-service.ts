/**
 * ImportService：外部 Markdown 导入生态（0.11.0 批次 4 C10）。纯 Node 实现，不依赖 electron
 * （ipc-contract 显式断言钉死）；NoteService/MediaService/FrontmatterCodec 构造注入（依赖倒置惯例）
 * ——导入落盘仅经既有公共路径（NoteService.create / MediaService.saveImage/saveVideoByCopy/saveAudioByCopy），
 * 零新写路径；源文件夹只读；既有笔记零触碰（纯新增零合并，OQ5 裁定）。
 *
 * 扫描（scan）：递归枚举 .md（扩展名大小写不敏感，.md/.markdown 均收）；跳过点号开头隐藏目录
 * （.git/.trash/.kbmeta/node_modules 等——遍历每层先滤 name.startsWith('.')，防回收站笔记与隐藏资产卷入）；
 * 结果按相对路径字典序（确定性）；insideVault = 选中目录（规范化、Windows 大小写不敏感）位于 kbRoot 内
 * → 预览警示「导入将产生重复笔记」（警示不拦截——纯新增可逆）。
 *
 * 宽限解析（定夺 1.3-D2）：外部文件通常无 id，FrontmatterCodec.parseFull 严格校验不适用——
 * 直接消费 gray-matter（既有依赖，零新增）：解析成功且为对象 → 字段级逐个采纳
 * （title 非空字符串；type ∈ VALID_NOTE_TYPES 否则回落 'note'；tags 经 codec.sanitizeTags 同口径；
 * url/summary/favicon 非空字符串；非法字段忽略不整文件拒绝）；YAML 语法错误或非对象 →
 * 全文件作 body、元数据字段全空（永不丢内容）。
 *
 * 标题四级回退链：frontmatter.title → 正文首个 H1（extractFirstH1 围栏感知行扫描，口径镜像
 * headings.ts——core 不跨层 import 渲染层，重复登记 §8 共享约定并单测钉死）→ 文件名主干
 * （ExportNaming.sanitizeFileStem 清洗口径，core 同层直接复用）→ 「未命名笔记」（非空兜底）。
 * 时间戳 = 导入时间（buildMeta 补全语义；id 恒新 UUID）。
 *
 * 媒体本地化（导出媒体复制的逆操作）：三形态引用提取（图片语法/链接语法/HTML src——正则族镜像
 * ExportNaming 约定，但不限 media/ 前缀：源文件相对引用 ./img/a.png、assets/x.png 也要收；
 * 外部 URL（带协议 scheme:// 与 #锚点与 data:）不收）按源 .md 所在目录 path.resolve 解析；
 * 识别与落盘委托 MediaService 单一事实源——图片扩展名 → 读 buffer → saveImage（内部魔数五类探测，
 * 非图片抛 ValidationError → 捕获后引用原样保留计未识别不中断）；视频/音频扩展名（VIDEO_EXTS/
 * AUDIO_EXTS 白名单——media-service 两枚 const 增 export）→ saveVideoByCopy/saveAudioByCopy
 * （流式 + 取消信号）；缺失 → 引用原样保留 + 缺失计数披露；命中 → 返回值（库根相对 POSIX 路径）
 * 改写原引用目标（同目标多处出现全部改写）。
 *
 * 执行（run）：dir 或 file 二选一（dir 模式重读保证一致性——scan 只读源不缓存）；私有串行驱动
 * （口径参照 BulkService.runSerial 不复用代码，与 BackupService 同款骨架）：读文件失败/编码异常 →
 * fail issue「读取失败：<原因>」不中断 → 宽限解析 → 标题回退链 → buildMeta → 媒体本地化 →
 * body 引用改写 → notes.create（纯新增；同 id 冲突理论上不可能——新 UUID）。
 * 取消 = AbortController 信号（cancel() 触发；取消后已完成部分保留、终态 cancelled 如实报告）。
 * 单任务锁：ImportService 自身互斥（占用中发起 → ValidationError 中文）。
 */
import matter from 'gray-matter';
import { promises as fsp } from 'node:fs';
import { basename, dirname, extname, join, resolve, sep } from 'node:path';
import {
  IMPORT_SCAN_SAMPLE_MAX,
  IMPORT_WARN_FILE_MAX,
  NOTES_DIR,
  NOTE_FILE_EXT,
  VALID_NOTE_TYPES
} from '../shared/constants';
import { CANCELLED_MESSAGE } from '../shared/cancel';
import type {
  ImportRunContext,
  ImportRunResult,
  ImportScanItem,
  ImportScanResult,
  NoteType
} from '../shared/types';
import { CoreError, ValidationError } from './safe-fs';
import { FrontmatterCodec } from './frontmatter';
import { ExportNaming } from './bulk/export-naming';
import { AUDIO_EXTS, VIDEO_EXTS, type MediaService } from './media-service';
import type { NoteService } from './note-service';

/** 可本地化的图片扩展名（魔数五类同族；落盘识别以 MediaService.saveImage 魔数探测为单一事实源） */
const IMAGE_EXTS: ReadonlySet<string> = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.bmp']);

/** 图片语法：![alt](target "title"?)（正则族镜像 ExportNaming 约定） */
const IMAGE_RE = /!\[([^\]]*)\]\(([^()\s]+)((?:\s+"[^"]*")?)\)/g;

/** 链接语法（排除图片语法）：[alt](target "title"?) */
const LINK_RE = /(?<!!)\[([^\]]*)\]\(([^()\s]+)((?:\s+"[^"]*")?)\)/g;

/** HTML src 属性（video/audio/img/iframe/source）：组1=前缀（含标签名与 src=），组2=目标 */
const HTML_SRC_RE = /(<(?:video|audio|img|iframe|source)\b[^>]*?\bsrc\s*=\s*)"([^"]+)"/gi;

/** ATX 标题行（H1–H6；≤3 前导空格——headings.ts 同口径） */
const ATX_RE = /^ {0,3}(#{1,6})(?=\s|$)/;

/** Setext H1 下划线行：≤3 前导空格 + 全 = + 可尾随空白 */
const SETEXT_H1_RE = /^ {0,3}=+\s*$/;

/** 代码围栏开：≤3 前导空格 + ≥3 个连续 ` 或 ~（headings.ts 同口径） */
const FENCE_RE = /^ {0,3}(`{3,}|~{3,})/;

/** 是否外部 URL：带协议的绝对 URL（file://、http(s)://、siyuan:// 等）、页内锚点或 data: URI */
function isExternalUrl(target: string): boolean {
  return /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(target) || target.startsWith('#') || /^data:/i.test(target);
}

/** Markdown 扩展名判定（大小写不敏感；.md 与 .markdown 均收） */
function isMarkdownFile(name: string): boolean {
  const ext = extname(name).toLowerCase();
  return ext === '.md' || ext === '.markdown';
}

/** 相对引用目标归一（映射键口径）：反斜杠统一、去前导 ./——'./img/a.png' 与 'img/a.png' 同一映射（同目标多处出现只复制一次、全部改写） */
function normTarget(target: string): string {
  return target.replace(/\\/g, '/').replace(/^\.\//, '');
}

/** 错误 → 简体中文原因（bulk-service issueMessage 同口径） */
function issueMessage(err: unknown, action: string): string {
  if (err instanceof CoreError) return err.message;
  const detail = err instanceof Error ? err.message : String(err);
  return detail.length > 0 ? `${action}失败：${detail}` : `${action}失败`;
}

/** 串行驱动单条产出 */
interface SerialStepOutcome {
  ok: boolean;
  message?: string;
}

/** 串行驱动终态汇总（导入域：done/fail/issues/cancelled） */
interface SerialAgg {
  cancelled: boolean;
  doneCount: number;
  failCount: number;
}

/** 单次 run 的可变累计状态（媒体计数与问题清单跨条目共享） */
interface ImportRunState {
  createdCount: number;
  failedCount: number;
  mediaCopied: number;
  mediaMissing: number;
  issues: Array<{ source: string; message: string }>;
}

/** 枚举到的源文件（abs = 绝对路径；rel = 相对选中目录的 POSIX 路径，进度与问题清单展示用） */
interface SourceFile {
  abs: string;
  rel: string;
}

export class ImportService {
  private readonly kbRoot: string;
  private readonly notes: NoteService;
  private readonly media: MediaService;
  private readonly codec: FrontmatterCodec;
  /** 单任务锁（自身互斥） */
  private busy = false;
  /** 当前运行的取消控制器（cancel() 触发；运行结束置 null——cancel 幂等） */
  private controller: AbortController | null = null;

  constructor(
    kbRoot: string,
    deps: {
      notes: NoteService;
      media: MediaService;
      codec: FrontmatterCodec;
    }
  ) {
    this.kbRoot = kbRoot;
    this.notes = deps.notes;
    this.media = deps.media;
    this.codec = deps.codec;
  }

  // ---- 公开 API ----

  /** 扫描导入源（只读；不占任务锁）：枚举 + 宽限解析统计 + 媒体引用计数 + 同名计数 */
  async scan(dir: string): Promise<ImportScanResult> {
    const target = typeof dir === 'string' ? dir.trim() : '';
    if (target.length === 0) {
      throw new ValidationError('请选择要导入的文件夹');
    }
    const stat = await fsp.stat(target).catch(() => null);
    if (stat === null || !stat.isDirectory()) {
      throw new ValidationError('文件夹不存在');
    }
    const files: SourceFile[] = (await this.listMarkdownFiles(target)).map((abs) => ({
      abs,
      rel: this.toRel(target, abs)
    }));
    // 全量读文件做统计（个人库 KB 级规模可承受；只读源、不缓存——run 重读保证一致性）
    const titles: string[] = [];
    const samples: ImportScanItem[] = [];
    let mediaRefCount = 0;
    for (const file of files) {
      let raw = '';
      try {
        raw = await fsp.readFile(file.abs, 'utf8');
      } catch {
        raw = ''; // 读取失败：标题走回退链（文件名主干兜底），媒体计数 0
      }
      const parsed = this.lenientParse(raw);
      const adopted = this.adoptFields(parsed.data);
      const title = this.resolveTitle(adopted, parsed.body, file.abs);
      titles.push(title);
      if (samples.length < IMPORT_SCAN_SAMPLE_MAX) {
        samples.push({ relPath: file.rel, title });
      }
      mediaRefCount += await this.countLocalizableRefs(parsed.body, file.abs);
    }
    // 同名计数：导入标题 ∩ 当前库标题集合（精确匹配，信息性披露——UNCLEAR-6）
    const vaultNotes = await this.notes.listAll();
    const vaultTitles = new Set(vaultNotes.map((n) => n.meta.title));
    let duplicateTitleCount = 0;
    for (const title of titles) {
      if (vaultTitles.has(title)) duplicateTitleCount += 1;
    }
    return {
      dir: target,
      insideVault: this.isInsideVault(target),
      fileCount: files.length,
      samples,
      mediaRefCount,
      duplicateTitleCount,
      tooManyFiles: files.length > IMPORT_WARN_FILE_MAX
    };
  }

  /** 发起导入（dir/file 二选一校验先于锁；占用中抛 ValidationError 中文） */
  async run(payload: { dir?: string; file?: string }, ctx: ImportRunContext): Promise<ImportRunResult> {
    const dir = typeof payload?.dir === 'string' ? payload.dir.trim() : '';
    const file = typeof payload?.file === 'string' ? payload.file.trim() : '';
    if ((dir.length === 0) === (file.length === 0)) {
      throw new ValidationError('请选择导入来源（文件夹或单个文件，二选一）');
    }
    if (this.busy) {
      throw new ValidationError('已有导入任务进行中');
    }
    this.busy = true;
    const controller = new AbortController();
    this.controller = controller;
    const forward = (): void => controller.abort();
    if (ctx.signal.aborted) forward();
    else ctx.signal.addEventListener('abort', forward, { once: true });
    try {
      // 内部上下文：取消信号统一为本次运行控制器（cancel() 与外部直 abort 经接线同义）
      const innerCtx: ImportRunContext = { signal: controller.signal, onProgress: ctx.onProgress };
      return await this.runInner(dir, file, innerCtx);
    } finally {
      ctx.signal.removeEventListener('abort', forward);
      this.busy = false;
      this.controller = null;
    }
  }

  /** 取消进行中的导入任务（无运行时为空操作——幂等） */
  cancel(): void {
    this.controller?.abort();
  }

  /** 单任务锁只读查询面（0.17.0 批次 1 C91——BackupScheduler 门2 写任务占用判定；busy 语义同源零新状态） */
  isBusy(): boolean {
    return this.busy;
  }

  // ---- 执行主体 ----

  private async runInner(dir: string, file: string, ctx: ImportRunContext): Promise<ImportRunResult> {
    // 枚举（dir 模式重读保证一致性；file 模式单条）
    let files: SourceFile[];
    if (file.length > 0) {
      const stat = await fsp.stat(file).catch(() => null);
      if (stat === null || !stat.isFile()) {
        throw new ValidationError('文件不存在');
      }
      files = [{ abs: file, rel: basename(file) }];
    } else {
      const stat = await fsp.stat(dir).catch(() => null);
      if (stat === null || !stat.isDirectory()) {
        throw new ValidationError('文件夹不存在');
      }
      const absList = await this.listMarkdownFiles(dir);
      files = absList.map((abs) => ({ abs, rel: this.toRel(dir, abs) }));
    }
    const state: ImportRunState = { createdCount: 0, failedCount: 0, mediaCopied: 0, mediaMissing: 0, issues: [] };
    const agg = await this.runSerial(files, ctx, async (item) => this.importOne(item, state, ctx.signal));
    const result: ImportRunResult = {
      cancelled: agg.cancelled,
      createdCount: state.createdCount,
      failedCount: state.failedCount,
      mediaCopied: state.mediaCopied,
      mediaMissing: state.mediaMissing,
      issues: state.issues
    };
    return result;
  }

  /**
   * 私有串行驱动（口径参照 runSerial 不复用代码，与 BackupService 同款骨架）：逐条检查取消信号
   * （取消即停、已完成保留）→ 单条异常捕获计 fail 不中断（取消中途异常判 cancelled 不计 fail）→
   * onProgress(done, total, title) 回调 → 终态汇总。
   */
  private async runSerial(
    items: SourceFile[],
    ctx: ImportRunContext,
    step: (item: SourceFile) => Promise<SerialStepOutcome>
  ): Promise<SerialAgg> {
    const agg: SerialAgg = { cancelled: false, doneCount: 0, failCount: 0 };
    const total = items.length;
    for (let i = 0; i < total; i += 1) {
      if (ctx.signal.aborted) {
        agg.cancelled = true;
        break;
      }
      const item = items[i];
      let outcome: SerialStepOutcome;
      try {
        outcome = await step(item);
      } catch (err) {
        if (ctx.signal.aborted) {
          agg.cancelled = true; // 取消落在条目中途：已完成部分保留，本条不计失败
          break;
        }
        outcome = { ok: false, message: issueMessage(err, '导入') };
      }
      agg.doneCount += 1;
      if (!outcome.ok) agg.failCount += 1;
      ctx.onProgress?.({ done: agg.doneCount, total, title: item.rel });
    }
    return agg;
  }

  /**
   * 导入单篇（设计 1.5.1）：读文件 → 宽限解析 → 标题回退链 → buildMeta（id 恒新 UUID、
   * 时间戳=导入时间）→ 媒体本地化与引用改写 → notes.create（纯新增）。
   * 失败路径逐条计 issues 不中断；取消异常向上抛由驱动判定 cancelled。
   */
  private async importOne(item: SourceFile, state: ImportRunState, signal: AbortSignal): Promise<SerialStepOutcome> {
    const fail = (message: string): SerialStepOutcome => {
      state.failedCount += 1;
      state.issues.push({ source: item.rel, message });
      return { ok: false, message };
    };
    try {
      // 读文件（失败/编码异常 → fail issue 不中断）
      let raw: string;
      try {
        raw = await fsp.readFile(item.abs, 'utf8');
      } catch (err) {
        const detail = err instanceof Error ? err.message : String(err);
        return fail(`读取失败：${detail}`);
      }
      // 宽限解析 + 标题四级回退链
      const parsed = this.lenientParse(raw);
      const adopted = this.adoptFields(parsed.data);
      const title = this.resolveTitle(adopted, parsed.body, item.abs);
      // buildMeta：id 恒新 UUID、createdAt/updatedAt = 导入时间（补全语义）；tags 经 sanitizeTags 同口径
      const meta = this.codec.buildMeta({
        title,
        ...(adopted.type !== undefined ? { type: adopted.type } : {}),
        ...(adopted.tags !== undefined ? { tags: adopted.tags } : {}),
        ...(adopted.url !== undefined ? { url: adopted.url } : {}),
        ...(adopted.summary !== undefined ? { summary: adopted.summary } : {}),
        ...(adopted.favicon !== undefined ? { favicon: adopted.favicon } : {})
      });
      const noteRel = `${NOTES_DIR}/${meta.id}${NOTE_FILE_EXT}`;
      // 媒体本地化（三形态提取 → 源目录解析 → MediaService 落位 → 引用改写；缺失计数）
      const body = await this.localizeMedia(parsed.body, noteRel, item.abs, state, signal);
      // 纯新增落盘（既有笔记零触碰；同 id 冲突理论上不可能——新 UUID）
      await this.notes.create({ meta, body, relativePath: '', absolutePath: undefined });
      state.createdCount += 1;
      return { ok: true };
    } catch (err) {
      if (signal.aborted) throw err; // 取消中途：驱动判定 cancelled
      return fail(issueMessage(err, '导入'));
    }
  }

  /**
   * 媒体本地化（设计 1.5.2）：三形态提取（不限 media/ 前缀；外部 URL/锚点/data: 不收）→
   * 按源 .md 所在目录解析 → 存在性检查（缺失计数 + 引用保留）→ 扩展名分路委托 MediaService
   * （图片魔数探测 / 视频音频白名单流式 + 取消）→ 命中改写（同目标多处出现全部改写）。
   * 取消异常向上抛（该篇剩余步骤停止、已完成部分保留）。
   */
  private async localizeMedia(
    body: string,
    noteRel: string,
    sourceAbs: string,
    state: ImportRunState,
    signal: AbortSignal
  ): Promise<string> {
    const refs = this.extractRefs(body);
    if (refs.length === 0) return body;
    const map = new Map<string, string>();
    /** 已处理归一键（'./img/a.png' 与 'img/a.png' 同文件只处理一次；改写阶段全部出现均映射） */
    const processed = new Set<string>();
    for (const target of refs) {
      if (signal.aborted) {
        throw Object.assign(new Error(CANCELLED_MESSAGE), { name: 'AbortError' });
      }
      // 解析按原始目标（path.resolve 自会归一），映射键按归一目标（'./' 前缀同文件同映射）
      const key = normTarget(target);
      if (processed.has(key)) continue;
      processed.add(key);
      const abs = resolve(dirname(sourceAbs), target);
      const stat = await fsp.stat(abs).catch(() => null);
      if (stat === null) {
        // 缺失 → 引用原样保留 + 缺失计数披露
        state.mediaMissing += 1;
        continue;
      }
      if (!stat.isFile()) continue; // 非文件（目录等）：引用保留不计数
      const ext = extname(abs).toLowerCase();
      try {
        if (IMAGE_EXTS.has(ext)) {
          // 不传 ext——落盘扩展名以 MediaService 内部魔数五类探测为单一事实源
          // （扩展名是图片但内容非图片 → saveImage 抛 ValidationError → 下方捕获保留引用计未识别）
          const buffer = await fsp.readFile(abs);
          const newRel = await this.media.saveImage(noteRel, buffer);
          map.set(key, newRel);
          state.mediaCopied += 1;
        } else if (VIDEO_EXTS.has(ext)) {
          const newRel = await this.media.saveVideoByCopy(abs, noteRel, { signal });
          map.set(key, newRel);
          state.mediaCopied += 1;
        } else if (AUDIO_EXTS.has(ext)) {
          const newRel = await this.media.saveAudioByCopy(abs, noteRel, { signal });
          map.set(key, newRel);
          state.mediaCopied += 1;
        }
        // 其余扩展名未识别 → 引用原样保留（不计数、不中断）
      } catch (err) {
        if (signal.aborted) throw err; // 取消：该篇剩余步骤停止
        if (err instanceof ValidationError && IMAGE_EXTS.has(ext)) {
          // 魔数探测不符（扩展名是图片但内容不是）→ 引用原样保留计未识别，不中断
          continue;
        }
        throw err; // 其余失败（源消失/磁盘错误）→ 该篇计 fail issue
      }
    }
    return this.rewriteRefs(body, map);
  }

  /** 三形态引用提取（去重按出现顺序；外部 URL/锚点/data: 不收——不限 media/ 前缀） */
  private extractRefs(body: string): string[] {
    const refs: string[] = [];
    const seen = new Set<string>();
    const collect = (target: string): void => {
      if (isExternalUrl(target)) return;
      if (seen.has(target)) return;
      seen.add(target);
      refs.push(target);
    };
    for (const m of body.matchAll(IMAGE_RE)) collect(m[2]);
    for (const m of body.matchAll(LINK_RE)) collect(m[2]);
    for (const m of body.matchAll(HTML_SRC_RE)) collect(m[2]);
    return refs;
  }

  /** 三形态正则回调映射改写（命中引用的归一目标 → 新 media/ 相对路径；同目标多处出现全部改写） */
  private rewriteRefs(body: string, map: Map<string, string>): string {
    if (map.size === 0) return body;
    let out = body.replace(IMAGE_RE, (whole, alt: string, target: string, title: string) => {
      const next = map.get(normTarget(target));
      return next === undefined ? whole : `![${alt}](${next}${title})`;
    });
    out = out.replace(LINK_RE, (whole, alt: string, target: string, title: string) => {
      const next = map.get(normTarget(target));
      return next === undefined ? whole : `[${alt}](${next}${title})`;
    });
    out = out.replace(HTML_SRC_RE, (whole, prefix: string, target: string) => {
      const next = map.get(normTarget(target));
      return next === undefined ? whole : `${prefix}"${next}"`;
    });
    return out;
  }

  /** 扫描期媒体引用计数（可本地化 = 存在 + 识别扩展名；按源目录解析） */
  private async countLocalizableRefs(body: string, sourceAbs: string): Promise<number> {
    const refs = this.extractRefs(body);
    let count = 0;
    for (const target of refs) {
      const abs = resolve(dirname(sourceAbs), target);
      const stat = await fsp.stat(abs).catch(() => null);
      if (stat === null || !stat.isFile()) continue;
      const ext = extname(abs).toLowerCase();
      if (IMAGE_EXTS.has(ext) || VIDEO_EXTS.has(ext) || AUDIO_EXTS.has(ext)) count += 1;
    }
    return count;
  }

  // ---- 解析助手 ----

  /** 宽限解析：gray-matter 直接消费（不走 codec.parseFull 严格 id 校验）；
   *  成功且为对象 → 字段数据 + front-matter 之后内容；YAML 错误或非对象 → 全文件作 body（永不丢内容） */
  private lenientParse(raw: string): { data: Record<string, unknown> | null; body: string } {
    try {
      const parsed = matter(raw);
      if (typeof parsed.data === 'object' && parsed.data !== null && !Array.isArray(parsed.data)) {
        return { data: parsed.data as Record<string, unknown>, body: parsed.content.replace(/^\r?\n/, '') };
      }
      return { data: null, body: raw };
    } catch {
      return { data: null, body: raw };
    }
  }

  /** 字段级采纳（非法字段忽略不整文件拒绝；type 非法回落由 buildMeta 缺省 'note' 承接） */
  private adoptFields(data: Record<string, unknown> | null): {
    title?: string;
    type?: NoteType;
    tags?: string[];
    url?: string;
    summary?: string;
    favicon?: string;
  } {
    if (data === null) return {};
    const out: { title?: string; type?: NoteType; tags?: string[]; url?: string; summary?: string; favicon?: string } = {};
    const rawTitle = data['title'];
    if (typeof rawTitle === 'string' && rawTitle.trim().length > 0) out.title = rawTitle.trim();
    const rawType = data['type'];
    if (typeof rawType === 'string' && VALID_NOTE_TYPES.includes(rawType as NoteType)) {
      out.type = rawType as NoteType;
    }
    if (Array.isArray(data['tags'])) {
      out.tags = this.codec.sanitizeTags(data['tags'].filter((t): t is string => typeof t === 'string'));
    }
    for (const key of ['url', 'summary', 'favicon'] as const) {
      const v = data[key];
      if (typeof v === 'string' && v.length > 0) out[key] = v;
    }
    return out;
  }

  /** 标题四级回退链：frontmatter.title → 正文首个 H1 → 文件名主干（清洗）→ 「未命名笔记」 */
  private resolveTitle(
    adopted: { title?: string },
    body: string,
    sourceAbs: string
  ): string {
    if (adopted.title !== undefined && adopted.title.length > 0) return adopted.title;
    const h1 = extractFirstH1(body);
    if (h1 !== null) return h1;
    // 文件名主干（ExportNaming.sanitizeFileStem 清洗口径，core 同层直接复用）；
    // id 兜底传 trim 后主干——纯空白/纯非法字符主干清洗为空时落入第四级「未命名笔记」
    const stemRaw = basename(sourceAbs, extname(sourceAbs));
    const stem = ExportNaming.sanitizeFileStem(stemRaw, stemRaw.trim());
    if (stem.length > 0) return stem;
    return '未命名笔记';
  }

  /** 绝对路径 → 相对基准目录的 POSIX 路径（枚举结果 rel 用） */
  private toRel(baseDir: string, abs: string): string {
    const rel = abs.startsWith(baseDir) ? abs.slice(baseDir.length) : abs;
    return rel.replace(/^[\\/]/, '').split('\\').join('/');
  }

  /** insideVault 判定：选中目录（规范化、Windows 大小写不敏感）位于 kbRoot 内（警示不拦截） */
  private isInsideVault(dir: string): boolean {
    const norm = (p: string): string => {
      const resolved = resolve(p);
      return process.platform === 'win32' ? resolved.toLowerCase() : resolved;
    };
    const root = norm(this.kbRoot);
    const target = norm(dir);
    return target === root || target.startsWith(root + sep);
  }

  /**
   * 递归枚举 Markdown 文件（绝对路径）：跳过点号开头隐藏目录与文件（.git/.trash/.kbmeta/node_modules 等）；
   * 结果按相对路径字典序（确定性）。
   */
  private async listMarkdownFiles(absDir: string): Promise<string[]> {
    const out: string[] = [];
    const walk = async (dir: string): Promise<void> => {
      let entries: string[];
      try {
        entries = await fsp.readdir(dir);
      } catch {
        return; // 目录不可读：空
      }
      for (const name of entries) {
        if (name.startsWith('.')) continue; // 点号开头隐藏目录/文件：每层先滤
        const abs = join(dir, name);
        const stat = await fsp.stat(abs).catch(() => null);
        if (stat === null) continue;
        if (stat.isDirectory()) await walk(abs);
        else if (stat.isFile() && isMarkdownFile(name)) out.push(abs);
      }
    };
    await walk(absDir);
    // 相对路径字典序（确定性）
    out.sort((a, b) => {
      const ra = this.toRel(absDir, a);
      const rb = this.toRel(absDir, b);
      return ra < rb ? -1 : ra > rb ? 1 : 0;
    });
    return out;
  }
}

/**
 * 正文首个 H1 提取（围栏感知行扫描，口径镜像渲染层 headings.ts——core 不跨层 import，
 * 重复登记 §8 共享约定并单测钉死，UNCLEAR-3）：
 * - ATX（`# 标题`，≤3 前导空格、后随空白或行尾、可带收尾 # 串）；
 * - Setext（段落行 + 全 = 下划线）；
 * - 代码围栏（```/~~~，闭围栏须同字符且长度 ≥ 开围栏）内所有行一律排除；
 * - 无 H1 返回 null（回退链下一档）。
 */
export function extractFirstH1(body: string): string | null {
  const lines = body.split('\n');
  /** 围栏态：开围栏字符与长度（闭围栏须同字符且 ≥ 开长度） */
  let fenceChar = '';
  let fenceLen = 0;
  let fenceCloseRe: RegExp | null = null;
  /** 连续段落行（Setext H1 候选；空行/其他结构即断） */
  let paraLines: string[] = [];

  for (const line of lines) {
    // ---- 围栏内：跳过直到闭围栏 ----
    if (fenceChar !== '' && fenceCloseRe !== null) {
      paraLines = [];
      if (fenceCloseRe.test(line)) {
        fenceChar = '';
        fenceLen = 0;
        fenceCloseRe = null;
      }
      continue;
    }
    // ---- 围栏开 ----
    const fence = FENCE_RE.exec(line);
    if (fence !== null) {
      const token = fence[1];
      fenceChar = token[0];
      fenceLen = token.length;
      fenceCloseRe = new RegExp(`^ {0,3}${fenceChar}{${fenceLen},}\\s*$`);
      paraLines = [];
      continue;
    }
    // ---- ATX 标题：H1 即候选；其余层级断段落 ----
    const atx = ATX_RE.exec(line);
    if (atx !== null) {
      if (atx[1].length === 1) {
        const text = line
          .slice(atx[0].length)
          .trim()
          .replace(/[ \t]+#+[ \t]*$/, '')
          .trim();
        if (text.length > 0) return text;
      }
      paraLines = [];
      continue;
    }
    // ---- Setext H1 下划线：上一行为段落行才判标题 ----
    if (SETEXT_H1_RE.test(line)) {
      if (paraLines.length > 0) {
        const text = paraLines.map((l) => l.trim()).join(' ');
        paraLines = [];
        if (text.length > 0) return text;
      }
      continue;
    }
    // ---- 其余：非空行记段落行（Setext 候选）；空行断开 ----
    if (line.trim().length > 0) paraLines.push(line);
    else paraLines = [];
  }
  return null;
}