/**
 * VideoFetcher：链接一键下载视频（引擎 = yt-dlp + ffmpeg，均为官方渠道开源二进制）。
 * - ensureEngines：首次使用时把引擎下载到 userData/engines/（yt-dlp.exe 单文件；
 *   ffmpeg 用 gyan.dev 静态构建 zip，tar 解包后仅取 bin/ffmpeg.exe + ffprobe.exe），此后离线可用
 * - parseVideo：yt-dlp -J 解析视频元数据（标题/上传者/时长/简介）
 * - downloadVideo：下载并合并为 MP4 到系统临时目录，返回成品路径（入库复制与清理由调用方负责）
 * - downloadAudio：下载并提取为 MP3 到系统临时目录（音乐条目），返回成品路径
 * - cancel：中断进行中的引擎下载 / 解析 / 视频或音频下载。引擎是 PyInstaller 单文件，
 *   spawn 拿到的是引导外壳，真正下载的是它的工作子进程：cancel 会按 PID 结束整棵
 *   进程树（见 process-tree.ts），并在宽限期内强制结束任务 Promise，不等待继承管道释放。
 * 本模块不依赖 Electron（emit 与目录全部注入），可被 vitest 直接单测。
 */
import { spawn, type ChildProcess } from 'node:child_process';
import { createWriteStream, existsSync, mkdirSync, promises as fsp } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { CoreError } from '../core/safe-fs';
import { CANCELLED_MESSAGE } from '../shared/cancel';
import { formatUploadDate } from '../shared/video-note';
import type { VideoInfo, VideoProgress } from '../shared/types';
import { TaskCancellation, type ProcessTreeOptions } from './process-tree';

/** 任务取消后，等待子进程真正退出（close 事件）的宽限期：超时就主动结束任务，
 *  不再依赖继承的管道是否被释放（孤儿工作进程握着句柄时 close 永不触发） */
const CANCEL_EXIT_GRACE_MS = 3_000;
/** 取消后清理临时目录的重试窗口与间隔（工作进程可能还握着文件句柄） */
const CLEANUP_RETRY_MS = 1_500;
const CLEANUP_RETRY_INTERVAL_MS = 200;

/**
 * 引擎下载源列表（按顺序尝试，前一个失败/停滞自动切换下一个）。
 * yt-dlp 官方源在 GitHub，国内网络常直连不可达，故附公共加速镜像兜底；
 * ffmpeg 选 gyan.dev 静态构建，无 DLL 依赖且国内可直连。
 */
const YTDLP_GITHUB_URL = 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe';
export const YTDLP_EXE_URLS = [
  YTDLP_GITHUB_URL,
  `https://ghfast.top/${YTDLP_GITHUB_URL}`,
  `https://ghproxy.net/${YTDLP_GITHUB_URL}`
];
export const FFMPEG_ZIP_URLS = ['https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-essentials.zip'];

/** 单个下载源的超时（约 100MB，弱网放宽） */
const ENGINE_TIMEOUT_MS = 10 * 60_000;
/** 停滞判定：连续这么久没收到任何字节即放弃当前源，切换下一个 */
const ENGINE_STALL_TIMEOUT_MS = 20_000;
/** 元数据解析超时 */
const PARSE_TIMEOUT_MS = 120_000;
/** 抖音解析结果缓存有效期（play_addr 直链有时效，取保守值） */
const DOUYIN_CACHE_TTL_MS = 10 * 60_000;
/** stdout 缓冲上限（-J 的 JSON 可能较大，防御性截断） */
const STDOUT_CAP = 64 * 1024 * 1024;

/**
 * 格式选择：优先 H.264+AAC 的 MP4（浏览器 <video> 兼容性最好），
 * 其次任意 best 合并转 MP4 容器，再退回 avc1 优先的单文件档，最后才是最佳单文件。
 * 倒数第二档为 avc1 护栏：抖音 play_addr 是单文件流且 vcodec 可能 h265/bytevc1，
 * Electron <video> 无 h265 解码（下载成功但预览黑屏），故单文件档也优先 avc1。
 */
const FORMAT_SPEC =
  'bv*[vcodec^=avc1][ext=mp4]+ba[acodec^=mp4a][ext=m4a]/bv*[ext=mp4]+ba[ext=m4a]/b[vcodec^=avc1][ext=mp4]/b';

/** 从 yt-dlp 输出行解析出的进度更新（无进度信息返回 null） */
export interface YtDlpLineUpdate {
  phase: 'download' | 'merge';
  percent?: number;
  speed?: string;
  eta?: string;
  message?: string;
}

const RE_PROGRESS_PCT = /\[download\]\s+([\d.]+)%/;
const RE_SPEED = /\bat\s+([\d.]+\s*[KMGT]i?B\/s)/i;
const RE_ETA = /ETA\s+([\d:-]+)/;
const RE_FRAGMENT = /\[download\]\s+Fragment\s+(\d+)\s+of\s+(\d+)/;
const RE_MERGE = /\[(Merger|Merging formats|XWorker)\]/i;
/** ffmpeg 提取音频（-x --audio-format）后处理行：映射到 merge 阶段 */
const RE_EXTRACT_AUDIO = /\[ExtractAudio\]/i;
const RE_ERROR = /^\s*\[ERROR\]:\s*(.+)$/;
/** `--print after_move:filepath` 的输出：裸绝对路径（Windows 盘符或 POSIX 根） */
const RE_PRINTED_PATH = /^(?:[A-Za-z]:[\\/].*|^\/.*).\.[A-Za-z0-9]{2,4}$/;

/**
 * 解析 yt-dlp 单行输出为进度事件（纯函数，导出供单测）。
 * 覆盖：百分比进度行、HLS 分片行、合并/转码行、ERROR 行（message 透传）。
 */
export function parseYtDlpLine(line: string): YtDlpLineUpdate | null {
  if (RE_PRINTED_PATH.test(line.trim())) return null; // 成品路径由调用方单独识别
  const fragment = line.match(RE_FRAGMENT);
  if (fragment) {
    const cur = Number(fragment[1]);
    const total = Number(fragment[2]);
    return {
      phase: 'download',
      percent: total > 0 ? Math.round((cur / total) * 100) : undefined,
      message: `下载分片 ${cur}/${total}`
    };
  }
  const pct = line.match(RE_PROGRESS_PCT);
  if (pct) {
    const value = Number.parseFloat(pct[1]);
    if (Number.isFinite(value)) {
      return {
        phase: 'download',
        percent: Math.min(100, Math.round(value * 10) / 10),
        speed: line.match(RE_SPEED)?.[1],
        eta: line.match(RE_ETA)?.[1]
      };
    }
  }
  if (RE_EXTRACT_AUDIO.test(line)) {
    return { phase: 'merge', percent: 100, message: '提取音频并转 MP3…' };
  }
  if (RE_MERGE.test(line)) {
    return { phase: 'merge', percent: 100, message: '合并音视频并转 MP4…' };
  }
  const err = line.match(RE_ERROR);
  if (err) {
    return { phase: 'download', message: err[1].trim() };
  }
  return null;
}

/** 校验 http(s) 链接，非法抛 VALIDATION 错误（导出供单测） */
export function validateHttpUrl(raw: string): string {
  const url = raw.trim();
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error('protocol');
    }
    return parsed.href;
  } catch {
    throw new CoreError('请输入合法的视频链接（http/https）', 'VALIDATION');
  }
}

/** 抖音 modal 链归一：任意 douyin.com 路径带 ?modal_id=<id>（如 /jingxuan、/user/self、/discover）
 *  → www.douyin.com/video/<id>（DouyinIE _VALID_URL 仅匹配 /video/<id>，其余形态直递报 Unsupported URL）；
 *  非该形态原样返回。 */
export function normalizeDouyinUrl(raw: string): string {
  try {
    const u = new URL(raw);
    if (u.hostname === 'www.douyin.com' || u.hostname === 'douyin.com' || u.hostname === 'm.douyin.com') {
      const mid = u.searchParams.get('modal_id');
      if (mid && /^\d+$/.test(mid)) return `https://www.douyin.com/video/${mid}`;
    }
  } catch {
    /* 非法 URL 交给 validateHttpUrl */
  }
  return raw;
}

/** 是否抖音域名链接（douyin.com 及子域；短链 v.douyin.com 同域） */
export function isDouyinUrl(url: string): boolean {
  try {
    return /(^|\.)douyin\.com$/.test(new URL(url).hostname);
  } catch {
    return false;
  }
}

/** 抖音自写解析结果（由注入的 douyinResolver 产出；video-fetcher 不依赖 Electron） */
export interface DouyinResolved {
  awemeId: string;
  title: string;
  author?: string;
  durationSeconds?: number;
  uploadDate?: string;
  description?: string;
  webpageUrl: string;
  /** play_addr 无水印直链（可能多条 CDN，取首条） */
  playUrls: string[];
}

/** 取文本尾部（错误信息展示用，避免超长 stderr 刷屏） */
export function tail(text: string, max = 300): string {
  const t = text.trim();
  return t.length <= max ? t : `…${t.slice(-max)}`;
}

/**
 * yt-dlp 英文报错 → 中文可行动文案（纯函数，导出供单测）。
 * 文案与 uiux.md §2 定稿、architecture.md §3 表逐字一致；命中返回中文原因，
 * 未命中返回 null（调用方保留原文，不吞错）。分支顺序即优先级：小红书 300031
 * 的报错也含「302」，必须先于抖音短链 redirect 分支判定，避免误归抖音。
 */
export function mapVideoError(detail: string): string | null {
  if (/may be deleted or geo-restricted/i.test(detail)) {
    return '视频不存在、已删除，或受地区/登录限制，请更换其他视频链接试试';
  }
  if (/300031|当前笔记暂时无法浏览/i.test(detail)) {
    return '该笔记暂无法浏览（链接缺少访问令牌或已下架），请粘贴 App 分享链接';
  }
  if (/No video formats/i.test(detail)) {
    return '该链接没有可下载的视频（图文笔记或视频已下架）';
  }
  if (/kuaishou/i.test(detail)) {
    return '暂不支持快手链接，抖音 / 小红书 / B 站 链接可正常下载';
  }
  if (/channels\.weixin|weixin\.qq\.com/i.test(detail)) {
    return '暂不支持微信视频号链接，抖音 / 小红书 / B 站 链接可正常下载';
  }
  if (/fresh cookies|cookies are needed|cookies are required/i.test(detail)) {
    return '抖音暂时需要登录校验，请稍后重试，或更换一条视频链接';
  }
  if (/signature expired|unable to refresh/i.test(detail)) {
    return '视频链接签名已过期，请重新复制抖音分享链接再试';
  }
  if (/v\.douyin\.com[^\n]*(?:redirect|302|location)|(?:redirect|302|location)[^\n]*v\.douyin\.com/i.test(detail)) {
    return '抖音短链接跳转失败，请检查网络后重试，或改用 www.douyin.com 长链接';
  }
  return null;
}

/** 递归查找文件（限深，防御异常目录树） */
async function findFile(dir: string, name: string, depth = 0): Promise<string | null> {
  if (depth > 4) return null;
  let entries: string[];
  try {
    entries = await fsp.readdir(dir);
  } catch {
    return null;
  }
  for (const entry of entries) {
    const abs = join(dir, entry);
    if (entry.toLowerCase() === name) return abs;
  }
  for (const entry of entries) {
    const abs = join(dir, entry);
    const stat = await fsp.stat(abs).catch(() => null);
    if (stat?.isDirectory()) {
      const found = await findFile(abs, name, depth + 1);
      if (found) return found;
    }
  }
  return null;
}

/** 在目录中找第一个指定扩展名的文件（下载成品兜底识别） */
async function findFirstByExt(dir: string, ext: string): Promise<string | null> {
  let entries: string[];
  try {
    entries = await fsp.readdir(dir);
  } catch {
    return null;
  }
  for (const entry of entries) {
    if (entry.toLowerCase().endsWith(ext)) return join(dir, entry);
  }
  return null;
}

/** 从 yt-dlp -J JSON 中安全取字符串字段 */
function strField(info: Record<string, unknown>, key: string): string | undefined {
  const v = info[key];
  return typeof v === 'string' && v.trim().length > 0 ? v.trim() : undefined;
}

export class VideoFetcher {
  /** 引擎下载的中断控制器 */
  private engineAbort: AbortController | null = null;
  /** 引擎准备去重：并发调用共享同一任务 */
  private engineTask: Promise<void> | null = null;
  /** 子进程任务的取消管理（任务令牌 + 整棵进程树终止；只按 PID 操作） */
  private readonly tasks: TaskCancellation;

  /**
   * @param enginesDir 引擎目录（userData/engines）
   * @param emit 进度事件推送回调（由 IPC 层转发到渲染层）
   * @param treeOptions 进程树操作注入点（仅测试用；生产不传）
   * @param cookieProvider 隐窗 cookie 引导（可选；返回 cookies.txt 路径，null 交降级。
   *   生产由 ipc-handlers 注入 exportDouyinCookies，见 video-cookies.ts）
   * @param douyinResolver 抖音自写解析（可选；隐窗抓页面 detail 取无水印直链，null 交回退。
   *   生产由 ipc-handlers 注入 resolveDouyin，见 video-douyin.ts）
   */
  constructor(
    private readonly enginesDir: string,
    private readonly emit: (p: VideoProgress) => void,
    treeOptions?: ProcessTreeOptions,
    private readonly cookieProvider?: () => Promise<string | null>,
    private readonly douyinResolver?: (
      url: string,
      opts?: { onCaptcha?: () => void }
    ) => Promise<DouyinResolved | null>
  ) {
    this.tasks = new TaskCancellation(treeOptions);
  }

  /** 抖音解析结果缓存（play_addr 直链有时效；parse/download 复用一次加载，减半风控触发） */
  private readonly douyinCache = new Map<string, { d: DouyinResolved; ts: number }>();

  /** 取抖音解析结果（命中缓存直接用；否则经注入 resolver 加载，验证码时推送提示） */
  private async resolveDouyinCached(url: string): Promise<DouyinResolved | null> {
    if (!this.douyinResolver) return null;
    const hit = this.douyinCache.get(url);
    if (hit && Date.now() - hit.ts < DOUYIN_CACHE_TTL_MS) return hit.d;
    const d = await this.douyinResolver(url, {
      onCaptcha: () =>
        this.emit({ phase: 'parse', percent: null, message: '抖音需要完成安全验证，请在弹出的窗口中完成验证…' })
    });
    if (d) this.douyinCache.set(url, { d, ts: Date.now() });
    return d;
  }

  /** 取 cookie 路径供 yt-dlp --cookies 透传；无 provider / 返回 null / provider 抛错均降级为 null */
  private async resolveCookiePath(): Promise<string | null> {
    if (!this.cookieProvider) return null;
    try {
      return (await this.cookieProvider()) ?? null;
    } catch {
      return null;
    }
  }

  private get ytdlpExe(): string {
    return join(this.enginesDir, 'yt-dlp', 'yt-dlp.exe');
  }

  private get ffmpegDir(): string {
    return join(this.enginesDir, 'ffmpeg', 'bin');
  }

  private enginesReady(): boolean {
    return existsSync(this.ytdlpExe) && existsSync(join(this.ffmpegDir, 'ffmpeg.exe'));
  }

  /** 确保引擎就绪（已就绪立即返回；并发调用共享同一下载任务） */
  ensureEngines(): Promise<void> {
    if (process.platform !== 'win32') {
      return Promise.reject(new CoreError('链接视频下载目前仅支持 Windows', 'VALIDATION'));
    }
    if (this.enginesReady()) return Promise.resolve();
    this.engineTask ??= this.doEnsureEngines().finally(() => {
      this.engineTask = null;
    });
    return this.engineTask;
  }

  private async doEnsureEngines(): Promise<void> {
    mkdirSync(this.enginesDir, { recursive: true });

    if (!existsSync(this.ytdlpExe)) {
      this.emit({ phase: 'engine', percent: null, message: '首次使用：正在下载视频引擎 yt-dlp…' });
      const tmp = `${this.ytdlpExe}.${process.pid}.tmp`;
      mkdirSync(dirname(tmp), { recursive: true });
      try {
        await this.downloadWithFallback(YTDLP_EXE_URLS, tmp, 'yt-dlp');
        await fsp.rename(tmp, this.ytdlpExe);
      } catch (err) {
        await fsp.rm(tmp, { force: true }).catch(() => undefined);
        throw err;
      }
    }

    if (!existsSync(join(this.ffmpegDir, 'ffmpeg.exe'))) {
      this.emit({ phase: 'engine', percent: null, message: '首次使用：正在下载视频引擎 ffmpeg（约 80MB）…' });
      const zipTmp = join(this.enginesDir, `ffmpeg.${process.pid}.tmp.zip`);
      const extractDir = await fsp.mkdtemp(join(tmpdir(), 'kb-ffmpeg-'));
      try {
        await this.downloadWithFallback(FFMPEG_ZIP_URLS, zipTmp, 'ffmpeg');
        // Windows 自带 bsdtar（System32\tar.exe）支持解 zip；无需第三方解压依赖
        await this.runTask('tar', ['-xf', zipTmp, '-C', extractDir], undefined, ENGINE_TIMEOUT_MS);
        const ffmpegExe = await findFile(extractDir, 'ffmpeg.exe');
        const ffprobeExe = await findFile(extractDir, 'ffprobe.exe');
        if (!ffmpegExe || !ffprobeExe) {
          throw new CoreError('ffmpeg 引擎包结构异常（未找到 ffmpeg.exe），请删除 engines 目录后重试', 'INTERNAL');
        }
        mkdirSync(this.ffmpegDir, { recursive: true });
        await fsp.copyFile(ffmpegExe, join(this.ffmpegDir, 'ffmpeg.exe'));
        await fsp.copyFile(ffprobeExe, join(this.ffmpegDir, 'ffprobe.exe'));
      } finally {
        await fsp.rm(extractDir, { recursive: true, force: true }).catch(() => undefined);
        await fsp.rm(zipTmp, { force: true }).catch(() => undefined);
      }
    }

    await this.writeEngineVersion();
  }

  /** 记录引擎版本信息（best-effort，失败不影响使用；便于诊断与后续升级提示） */
  private async writeEngineVersion(): Promise<void> {
    try {
      const [ytdlp, ffmpeg] = await Promise.all([
        this.runTask(this.ytdlpExe, ['--version'], undefined, 8_000).catch(() => null),
        this.runTask(join(this.ffmpegDir, 'ffmpeg.exe'), ['-version'], undefined, 8_000).catch(() => null)
      ]);
      const version = {
        ytdlp: ytdlp ? tail(ytdlp.stdout.split('\n')[0] ?? '', 40) : 'unknown',
        ffmpeg: ffmpeg ? tail((ffmpeg.stdout.split('\n')[0] ?? '').split('Copyright')[0].trim(), 60) : 'unknown',
        installedAt: new Date().toISOString()
      };
      await fsp.writeFile(join(this.enginesDir, 'version.json'), JSON.stringify(version, null, 2), 'utf8');
    } catch {
      // 版本记录失败可忽略
    }
  }

  /** 按源列表依次尝试下载：失败或停滞自动切换下一个源；用户取消立即中止 */
  private async downloadWithFallback(urls: string[], destAbs: string, label: string): Promise<void> {
    const errors: string[] = [];
    for (let i = 0; i < urls.length; i++) {
      try {
        await this.downloadToFile(urls[i], destAbs, label);
        return;
      } catch (err) {
        // 用户主动取消（或链接非法）：不再尝试下一个源
        if (err instanceof CoreError && (err.code === 'VALIDATION' || err.message === CANCELLED_MESSAGE)) {
          throw err;
        }
        errors.push(err instanceof Error ? err.message : String(err));
        if (i < urls.length - 1) {
          this.emit({
            phase: 'engine',
            percent: null,
            message: `下载源 ${i + 1}/${urls.length} 不可用，正在切换备用源（${i + 2}/${urls.length}）…`
          });
        }
      }
    }
    throw new CoreError(
      `引擎 ${label} 下载失败（已尝试 ${urls.length} 个下载源）：${tail(errors.join('；'), 200)}。请检查网络后重试`,
      'INTERNAL'
    );
  }

  /** 流式下载文件到目标路径（带进度推送、停滞检测、超时/取消中断） */
  private async downloadToFile(url: string, destAbs: string, label: string): Promise<void> {
    const ctrl = new AbortController();
    this.engineAbort = ctrl;
    let stalled = false;
    let watchdog: ReturnType<typeof setTimeout> | null = null;
    // 看门狗：连续 ENGINE_STALL_TIMEOUT_MS 没收到任何字节即判定该源停滞，主动 abort 换源
    const armWatchdog = (): void => {
      if (watchdog) clearTimeout(watchdog);
      watchdog = setTimeout(() => {
        stalled = true;
        ctrl.abort();
      }, ENGINE_STALL_TIMEOUT_MS);
    };
    const timer = setTimeout(() => ctrl.abort(), ENGINE_TIMEOUT_MS);
    armWatchdog();
    try {
      const res = await fetch(url, { signal: ctrl.signal, redirect: 'follow' });
      if (!res.ok || !res.body) {
        throw new CoreError(`引擎下载失败（HTTP ${res.status}）：${url}`, 'INTERNAL');
      }
      const total = Number(res.headers.get('content-length') ?? 0) || null;
      const reader = res.body.getReader();
      const ws = createWriteStream(destAbs);
      let received = 0;
      let lastEmit = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          if (!ws.write(Buffer.from(value))) {
            await new Promise<void>((resolve) => ws.once('drain', resolve));
          }
          received += value.byteLength;
          armWatchdog();
          const now = Date.now();
          if (now - lastEmit >= 300) {
            lastEmit = now;
            const mb = (n: number): string => (n / 1048576).toFixed(1);
            this.emit({
              phase: 'engine',
              percent: total && total > 0 ? Math.min(99, Math.round((received / total) * 100)) : null,
              message:
                total && total > 0
                  ? `正在下载引擎 ${label}… ${mb(received)}MB / ${mb(total)}MB`
                  : `正在下载引擎 ${label}… 已下载 ${mb(received)}MB`
            });
          }
        }
      }
      await new Promise<void>((resolve, reject) => {
        ws.on('error', reject);
        ws.end(() => resolve());
      });
      this.emit({ phase: 'engine', percent: 100, message: `引擎 ${label} 下载完成` });
    } catch (err) {
      await fsp.rm(destAbs, { force: true }).catch(() => undefined);
      // ctrl.signal.aborted 只可能来自 cancel()（超时/停滞有独立判定），据此区分取消与失败
      if (ctrl.signal.aborted) {
        throw new CoreError(CANCELLED_MESSAGE, 'VALIDATION');
      }
      if (stalled) {
        throw new CoreError(`下载源长时间无响应：${url}`, 'INTERNAL');
      }
      if (ctrl.signal.aborted) {
        throw new CoreError(`引擎 ${label} 下载超时，请检查网络后重试`, 'INTERNAL');
      }
      throw err instanceof CoreError ? err : new CoreError(`引擎 ${label} 下载失败：${err instanceof Error ? err.message : String(err)}`, 'INTERNAL');
    } finally {
      clearTimeout(timer);
      if (watchdog) clearTimeout(watchdog);
      this.engineAbort = null;
    }
  }

  /**
   * 启动子进程任务：逐行回调 stdout（用于进度解析），收集输出，支持超时与取消。
   * 取消时以 CoreError(CANCELLED_MESSAGE, 'VALIDATION') 拒绝；超时/非零退出由调用方根据 code 判断。
   *
   * 取消的三条退出路径（任务必定结束，不依赖 close 是否触发）：
   * 1. 子进程正常退出（close）→ 读令牌判定取消；
   * 2. 宽限期内未收到 close → 主动销毁 stdio 流并以取消结束（工作进程握着继承的
   *    管道句柄时 close 永不触发，不能等）；
   * 3. 取消前已结束的任务不受影响（令牌级判定，旧取消不会误伤新任务）。
   */
  private runTask(
    bin: string,
    args: string[],
    onLine?: (line: string) => void,
    timeoutMs?: number,
    workerExe?: string
  ): Promise<{ code: number; stdout: string; stderr: string }> {
    return new Promise((resolve, reject) => {
      let child: ChildProcess;
      try {
        child = spawn(bin, args, { windowsHide: true });
      } catch (err) {
        reject(new CoreError(`无法启动 ${bin}：${err instanceof Error ? err.message : String(err)}`, 'INTERNAL'));
        return;
      }
      const token = this.tasks.begin(child, workerExe ?? null);
      /** 取消宽限定时器：close 迟迟不来时兜底结束任务 */
      let graceTimer: ReturnType<typeof setTimeout> | null = null;
      let settled = false;
      const finish = (fn: () => void): void => {
        if (settled) return;
        settled = true;
        if (timer) clearTimeout(timer);
        if (graceTimer) clearTimeout(graceTimer);
        this.tasks.end(token);
        fn();
      };
      let stdout = '';
      let stderr = '';
      let buf = '';
      child.stdout?.on('data', (chunk: Buffer) => {
        const text = chunk.toString('utf8');
        if (stdout.length < STDOUT_CAP) stdout += text;
        if (!onLine) return;
        buf += text;
        const lines = buf.split('\n');
        buf = lines.pop() ?? '';
        for (const l of lines) {
          const line = l.replace(/\r$/, '');
          if (line.length > 0) onLine(line);
        }
      });
      child.stderr?.on('data', (chunk: Buffer) => {
        if (stderr.length < 64 * 1024) stderr += chunk.toString('utf8');
        else stderr = stderr.slice(-32 * 1024) + chunk.toString('utf8').slice(-32 * 1024);
      });
      const timer = timeoutMs
        ? setTimeout(() => {
            child.kill();
          }, timeoutMs)
        : null;
      child.on('error', (err) => {
        finish(() => reject(new CoreError(`无法运行 ${bin}：${err.message}`, 'INTERNAL')));
      });      child.on('close', (code) => {
        finish(() => {
          if (this.tasks.isCancelled(token)) {
            reject(new CoreError(CANCELLED_MESSAGE, 'VALIDATION'));
            return;
          }
          resolve({ code: code ?? -1, stdout, stderr });
        });
      });
      // 取消后宽限期内没收到 close（管道句柄被孤儿工作进程握着）→ 主动结束任务
      const armGrace = (): void => {
        if (graceTimer || settled) return;
        graceTimer = setTimeout(() => {
          finish(() => {
            child.stdout?.destroy();
            child.stderr?.destroy();
            reject(new CoreError(CANCELLED_MESSAGE, 'VALIDATION'));
          });
        }, CANCEL_EXIT_GRACE_MS);
      };
      this.tasks.onCancel(token, armGrace);
    });
  }

  /**
   * 解析视频链接元数据（首次调用会自动准备引擎）。
   * @throws CoreError 链接非法 / 引擎失败 / 解析失败
   */
  async parseVideo(rawUrl: string): Promise<VideoInfo> {
    const url = normalizeDouyinUrl(validateHttpUrl(rawUrl));
    await this.ensureEngines();
    this.emit({ phase: 'parse', percent: null, message: '正在解析视频信息…' });
    // 抖音：优先自写解析（隐窗抓页面 detail，绕签名/TLS）；失败回退 yt-dlp + cookie 引导
    if (isDouyinUrl(url) && this.douyinResolver) {
      const d = await this.resolveDouyinCached(url);
      if (d) {
        return {
          url,
          title: d.title,
          uploader: d.author,
          durationSeconds: d.durationSeconds,
          uploadDate: d.uploadDate,
          description: d.description,
          webpageUrl: d.webpageUrl
        };
      }
    }
    // 抖音回退路径的 cookie 门槛：有隐窗导出路径则透传 --cookies（非抖音不开隐窗，避免无谓等待）
    const cookiePath = isDouyinUrl(url) ? await this.resolveCookiePath() : null;
    const args = ['-J', '--no-playlist', '--no-warnings', '--socket-timeout', '20'];
    if (cookiePath) args.push('--cookies', cookiePath);
    args.push(url);
    const res = await this.runTask(this.ytdlpExe, args, undefined, PARSE_TIMEOUT_MS);
    if (res.code !== 0) {
      const detail = tail(res.stderr || res.stdout);
      // 常见失败原因转成用户能看懂的中文（yt-dlp 原始报错为英文；映射单点 mapVideoError）
      const friendly = mapVideoError(detail) ?? detail;
      throw new CoreError(`视频解析失败：${friendly}`, 'VALIDATION');
    }
    let info: Record<string, unknown>;
    try {
      info = JSON.parse(res.stdout) as Record<string, unknown>;
    } catch {
      throw new CoreError('视频解析失败：无法读取站点返回的数据', 'VALIDATION');
    }
    return {
      url,
      title: strField(info, 'title') ?? strField(info, 'fulltitle') ?? url,
      uploader: strField(info, 'uploader') ?? strField(info, 'channel') ?? strField(info, 'uploader_id'),
      durationSeconds: typeof info.duration === 'number' && Number.isFinite(info.duration) ? info.duration : undefined,
      uploadDate: formatUploadDate(typeof info.upload_date === 'string' ? info.upload_date : undefined),
      description: strField(info, 'description'),
      webpageUrl: strField(info, 'webpage_url') ?? url
    };
  }

  /**
   * 视频/音频下载共用编排：临时目录 → 执行 yt-dlp（进度行实时转发渲染层）→ 找成品。
   * 失败/取消时清理临时目录，避免半成品堆积；清理带短暂重试（工作进程可能还握着
   * 文件句柄），清理失败不掩盖原始结果。
   */
  private async downloadMedia(opts: {
    url: string;
    /** yt-dlp 格式与输出参数（不含 URL 与 --ffmpeg-location，由本方法统一拼接） */
    args: string[];
    /** 临时目录前缀（kb-video- / kb-audio-） */
    tempPrefix: string;
    /** 下载开始时的进度消息 */
    startMessage: string;
    /** 失败信息前缀（「视频下载失败」/「音频下载失败」） */
    failLabel: string;
    /** 成品扩展名（.mp4 / .mp3） */
    finalExt: string;
    /** 是否启用 cookie 引导（仅抖音回退路径为 true；非抖音不开隐窗） */
    cookies?: boolean;
  }): Promise<string> {
    opts = { ...opts, url: normalizeDouyinUrl(opts.url) };
    const tempDir = await fsp.mkdtemp(join(tmpdir(), opts.tempPrefix));
    this.emit({ phase: 'download', percent: null, message: opts.startMessage });
    // 抖音回退路径的 cookie 门槛：有隐窗导出路径则透传 --cookies（非抖音不开隐窗）
    const cookiePath = opts.cookies ? await this.resolveCookiePath() : null;
    const args = [
      '--no-playlist',
      '--no-warnings',
      ...(cookiePath ? ['--cookies', cookiePath] : []),
      // --progress 必须显式传：非 TTY（应用内 spawn）下 yt-dlp 默认不输出进度行，
      // 进度条会整个下载过程冻结在「开始下载…」，看起来像卡死
      '--progress',
      // 连接停滞时让 yt-dlp 自行超时重试/报错，避免下载无限挂起
      '--socket-timeout',
      '30',
      '--newline',
      '--ffmpeg-location',
      this.ffmpegDir,
      ...opts.args,
      '--no-part',
      '-o',
      join(tempDir, 'download.%(ext)s'),
      '--print',
      'after_move:filepath',
      opts.url
    ];
    const printed: string[] = [];
    const errors: string[] = [];
    try {
      const res = await this.runTask(this.ytdlpExe, args, (line) => {
          const trimmed = line.trim();
          if (RE_PRINTED_PATH.test(trimmed)) {
            printed.push(trimmed);
            return;
          }
          const err = trimmed.match(RE_ERROR);
          if (err) {
            errors.push(err[1].trim());
            return;
          }
          const upd = parseYtDlpLine(line);
          if (upd) {
            this.emit({
              phase: upd.phase,
              percent: upd.percent ?? null,
              speed: upd.speed,
              eta: upd.eta,
              message: upd.message
            });
          }
        },
        undefined,
        // yt-dlp 是引导外壳 + 工作子进程的两层结构：取消时按工作进程的可执行路径定位并终止整棵树
        this.ytdlpExe
      );
      if (res.code !== 0) {
        // 下载期失败同样走中文映射单点（uiux §2.2：风控/签名过期等下载期复现分支）
        const raw = errors[0] ?? tail(res.stderr);
        throw new CoreError(`${opts.failLabel}：${mapVideoError(raw) ?? raw}`, 'INTERNAL');
      }
      const finalPath =
        [...printed].reverse().find((p) => p.toLowerCase().endsWith(opts.finalExt)) ??
        (await findFirstByExt(tempDir, opts.finalExt));
      if (!finalPath) {
        throw new CoreError(`${opts.failLabel}：未找到输出文件`, 'INTERNAL');
      }
      return finalPath;
    } catch (err) {
      // 失败/取消时清理半成品，避免临时目录堆积；句柄释放有延迟时短暂重试，
      // 清理失败不改变本次结果（取消/失败的原因必须原样抛给调用方）
      await removeDirWithRetry(tempDir);
      throw err;
    }
  }

  /**
   * 下载视频并合并为 MP4，落在系统临时目录。
   * @returns 成品 MP4 绝对路径（调用方负责复制入库后清理）
   */
  async downloadVideo(rawUrl: string): Promise<string> {
    const url = normalizeDouyinUrl(validateHttpUrl(rawUrl));
    await this.ensureEngines();
    // 抖音：自写解析取 play_addr 无水印直链 → yt-dlp generic + Referer 下载（复用进度/取消/临时目录）
    if (isDouyinUrl(url)) {
      if (this.douyinResolver) {
        this.emit({ phase: 'parse', percent: null, message: '正在解析视频信息…' });
        const d = await this.resolveDouyinCached(url);
        if (d && d.playUrls.length > 0) {
          return this.downloadMedia({
            url: d.playUrls[0],
            args: ['--referer', 'https://www.douyin.com/'],
            tempPrefix: 'kb-video-',
            startMessage: '开始下载视频…',
            failLabel: '视频下载失败',
            finalExt: '.mp4'
          });
        }
      }
      // 回退：yt-dlp + cookie 引导（含未注入 resolver 的场景）
      return this.downloadMedia({
        url,
        args: ['-f', FORMAT_SPEC, '--merge-output-format', 'mp4'],
        tempPrefix: 'kb-video-',
        startMessage: '开始下载视频…',
        failLabel: '视频下载失败',
        finalExt: '.mp4',
        cookies: true
      });
    }
    return this.downloadMedia({
      url,
      args: ['-f', FORMAT_SPEC, '--merge-output-format', 'mp4'],
      tempPrefix: 'kb-video-',
      startMessage: '开始下载视频…',
      failLabel: '视频下载失败',
      finalExt: '.mp4'
    });
  }

  /**
   * 下载链接音频并提取为 MP3（音乐条目），落在系统临时目录。
   * -f bestaudio/best 取最佳纯音频流；-x --audio-format mp3 交给 ffmpeg 转码，
   * 浏览器 <audio> 兼容性最好。@returns 成品 MP3 绝对路径（调用方负责复制入库后清理）
   */
  async downloadAudio(rawUrl: string): Promise<string> {
    const url = validateHttpUrl(rawUrl);
    await this.ensureEngines();
    return this.downloadMedia({
      url,
      args: ['-f', 'bestaudio/best', '-x', '--audio-format', 'mp3', '--audio-quality', '0'],
      tempPrefix: 'kb-audio-',
      startMessage: '开始下载音频…',
      failLabel: '音频下载失败',
      finalExt: '.mp3'
    });
  }

  /** 向渲染层推送一条进度事件（供 IPC 层在入库复制等阶段复用） */
  reportProgress(progress: VideoProgress): void {
    this.emit(progress);
  }

  /** 取消进行中的任务（引擎下载 / 解析 / 视频下载）；无任务时静默。
   *  令牌级取消：本次取消只影响当前任务，下一个任务不受影响（无定时器复位竞态）。 */
  cancel(): void {
    this.engineAbort?.abort();
    this.engineAbort = null;
    this.tasks.cancelCurrent();
  }
}

/** 递归删除目录，带短暂重试：子进程可能还握着其中的文件句柄（Windows 上 EBUSY/EPERM）。
 *  窗口用尽仍失败则放弃并返回 false——调用方不得因此改变本次结果。 */
async function removeDirWithRetry(dir: string): Promise<boolean> {
  const deadline = Date.now() + CLEANUP_RETRY_MS;
  for (;;) {
    try {
      await fsp.rm(dir, { recursive: true, force: true });
      return true;
    } catch {
      if (Date.now() >= deadline) return false;
      await new Promise((resolve) => setTimeout(resolve, CLEANUP_RETRY_INTERVAL_MS));
    }
  }
}