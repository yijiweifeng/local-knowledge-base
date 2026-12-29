/**
 * 抖音视频解析（v0.30.3 自写方案，仅 main 进程使用）。
 *
 * 背景：抖音 detail API 现需 x-secsdk-web-signature（md5 签名），且对非浏览器 TLS 指纹
 * 直接回 SPA 壳；纯 cookie 引导 / 纯签名复现均拿不到 JSON（yt-dlp #9667 open）。
 *
 * 做法：隐藏 BrowserWindow（show:false）加载真实视频页，preload 在页面上下文拦截
 * fetch/XHR，捕获页面**自己收到**的 detail 响应（真浏览器指纹 + 页面自带签名，绕过一切
 * 校验），从中取 play_addr 无水印直链；下载交 yt-dlp generic + Referer（复用既有进度/取消）。
 * 失败/超时/无数据一律返回 null 交回退（yt-dlp + cookie 引导），不阻断、不弹窗。
 *
 * 依赖 Electron（隐窗/preload 为内置 API），独立成文件；video-fetcher 经构造注入使用，
 * 后者保持零 Electron 依赖、可被 vitest 直接单测。
 */
import { BrowserWindow } from 'electron';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DouyinResolved } from './video-fetcher';

/** 抖音 CDN 下载所需 Referer（无 Referer 偶发 403） */
export const DOUYIN_REFERER = 'https://www.douyin.com/';
/** 隐窗抓取 detail 响应的轮询上限（弱网放宽） */
const RESOLVE_TIMEOUT_MS = 20_000;
/** 出现验证码后交用户过验证的额外等待上限 */
const CAPTCHA_WAIT_MS = 180_000;
/** 轮询间隔 */
const POLL_MS = 300;

/**
 * preload 注入的页面上下文 hook：拦截 fetch/XHR，把 detail 响应体存到 window.__kbDetail。
 * contextIsolation:false 时 preload 与页面共享主世界，可直接改写 window.fetch。
 */
const HOOK_SRC = `window.__kbDetail = '';
try {
  var of = window.fetch;
  window.fetch = function () {
    var p = of.apply(this, arguments);
    p.then(function (r) { try { if (r.url && r.url.indexOf('aweme/v1/web/aweme/detail') >= 0) r.clone().text().then(function (t) { window.__kbDetail = t; }); } catch (e) {} });
    return p;
  };
  var oo = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (m, u) { this.__u = String(u); return oo.apply(this, arguments); };
  var os = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send = function () {
    this.addEventListener('load', function () { try { if (this.__u && this.__u.indexOf('aweme/v1/web/aweme/detail') >= 0 && this.responseType !== 'blob') window.__kbDetail = this.responseText; } catch (e) {} });
    return os.apply(this, arguments);
  };
} catch (e) {}
`;

let hookPath: string | null = null;
/** 把 hook 落到临时目录（一次性），返回绝对路径供 preload 使用 */
function ensureHook(): string {
  if (hookPath && existsSync(hookPath)) return hookPath;
  const dir = join(tmpdir(), 'kb-douyin-hook');
  mkdirSync(dir, { recursive: true });
  hookPath = join(dir, 'hook.js');
  writeFileSync(hookPath, HOOK_SRC, 'utf8');
  return hookPath;
}

/** 从抖音链接取 aweme id（/video/<id> 或 ?modal_id=<id>）；短链 v.douyin.com 无 id 返回 null */
export function extractDouyinAwemeId(url: string): string | null {
  try {
    const u = new URL(url);
    const m = u.pathname.match(/\/video\/(\d+)/);
    if (m) return m[1];
    const mid = u.searchParams.get('modal_id');
    if (mid && /^\d+$/.test(mid)) return mid;
  } catch {
    /* 非法 URL */
  }
  return null;
}

function strField(v: unknown): string | undefined {
  return typeof v === 'string' && v.length > 0 ? v : undefined;
}

/** 抖音 create_time（秒）→ YYYY-MM-DD */
function formatDate(ts: number): string {
  const d = new Date(ts * 1000);
  const p = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** 解析页面捕获的 detail JSON → 结构化结果；结构异常返回 null */
function parseDetail(raw: string, pageUrl: string): DouyinResolved | null {
  try {
    const j = JSON.parse(raw) as { aweme_detail?: Record<string, unknown> };
    const v = j.aweme_detail;
    if (!v) return null;
    const video = (v.video ?? {}) as Record<string, unknown>;
    const playAddr = video.play_addr as { url_list?: unknown } | undefined;
    const playUrls = Array.isArray(playAddr?.url_list)
      ? (playAddr.url_list as unknown[]).filter((u): u is string => typeof u === 'string' && u.length > 0)
      : [];
    const awemeId = strField(v.aweme_id as unknown) ?? extractDouyinAwemeId(pageUrl) ?? '';
    const author = v.author as { nickname?: unknown } | undefined;
    const desc = strField(v.desc);
    return {
      awemeId,
      title: desc ?? '抖音视频',
      author: strField(author?.nickname),
      durationSeconds: typeof v.duration === 'number' ? Math.round(v.duration / 1000) : undefined,
      uploadDate: typeof v.create_time === 'number' ? formatDate(v.create_time) : undefined,
      description: desc,
      webpageUrl: awemeId ? `https://www.douyin.com/video/${awemeId}` : pageUrl,
      playUrls
    };
  } catch {
    return null;
  }
}

/**
 * 隐窗加载抖音视频页并捕获 detail 响应，返回无水印直链等元数据。
 * 抖音风控可能返回「验证码中间页」（需人工过滑块，不会自动跳转）：检测到即显示窗口让用户
 * 完成验证（会话 cookie 持久化，后续少触发），并延长等待；验证后页面自动继续、detail 照常捕获。
 * @param url 抖音视频页链接（/video/<id>；短链由页面重定向后同样命中）
 * @param opts.timeoutMs 常规等待上限（默认 20s）
 * @param opts.onCaptcha 出现验证码时的回调（供上层推送提示，仅触发一次）
 * @returns 解析结果；加载失败/超时/无数据返回 null（交回退，不抛错）
 */
export async function resolveDouyin(
  url: string,
  opts?: { timeoutMs?: number; onCaptcha?: () => void }
): Promise<DouyinResolved | null> {
  const timeoutMs = opts?.timeoutMs ?? RESOLVE_TIMEOUT_MS;
  let win: BrowserWindow | null = null;
  try {
    const preload = ensureHook();
    win = new BrowserWindow({
      show: false,
      webPreferences: { contextIsolation: false, sandbox: false, preload }
    });
    const wc = win.webContents;
    // mock 环境/异常：无 executeJavaScript 即交回退（避免测试与降级路径挂起）
    if (typeof wc.executeJavaScript !== 'function') return null;
    // 拦截抖音页唤起外部 App（bytedance:// 等自定义协议）：验证通过后页面会尝试拉起抖音客户端，
    // Windows 无关联应用会弹「获取打开此链接的应用」系统框。多路兜底：
    // ① 主框架/子框架非 http(s) 导航一律 preventDefault；② window.open 拒绝；③ 会话级 webRequest 取消。
    const isExternal = (u: string): boolean => !/^(https?:|about:)/i.test(u);
    wc.on('will-navigate', (e, u) => {
      if (isExternal(u)) e.preventDefault();
    });
    // will-frame-navigate 运行时存在但 Electron 33 类型未收录，用结构化类型挂载（覆盖子框架导航）
    (wc as unknown as { on(ev: string, fn: (event: { preventDefault: () => void }, url: string) => void): void }).on(
      'will-frame-navigate',
      (event, url) => {
        if (isExternal(url)) event.preventDefault();
      }
    );
    if (typeof wc.setWindowOpenHandler === 'function') wc.setWindowOpenHandler(() => ({ action: 'deny' }));
    try {
      wc.session.webRequest.onBeforeRequest(
        { urls: ['bytedance://*', 'snssdk*://*', 'douyin://*', 'aweme://*', 'snssdk1128://*'] },
        (_details, callback) => callback({ cancel: true })
      );
    } catch {
      /* 会话不支持时忽略，仍有导航层兜底 */
    }
    try {
      await win.loadURL(url);
    } catch {
      /* 页面可能已部分加载，仍尝试读取 */
    }
    const start = Date.now();
    let deadline = start + timeoutMs;
    let captchaShown = false;
    let raw = '';
    while (Date.now() < deadline) {
      raw = (await wc.executeJavaScript('window.__kbDetail || ""')) as string;
      if (raw) break;
      // 抖音风控验证码中间页：显示窗口交用户过验证，并延长等待（验证后页面自动继续）
      if (!captchaShown && Date.now() - start > 3_000) {
        const title = (await wc
          .executeJavaScript('document.title || ""')
          .catch(() => '')) as string;
        if (title.includes('验证码')) {
          captchaShown = true;
          opts?.onCaptcha?.();
          try {
            win.show();
            win.focus();
          } catch {
            /* ignore */
          }
          deadline = Date.now() + CAPTCHA_WAIT_MS;
        }
      }
      await new Promise((r) => setTimeout(r, POLL_MS));
    }
    if (!raw) return null;
    return parseDetail(raw, url);
  } catch {
    // 失败/超时一律降级：交回退（yt-dlp + cookie 引导）
    return null;
  } finally {
    win?.destroy?.();
  }
}
