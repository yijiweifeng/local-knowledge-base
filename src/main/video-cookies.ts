/**
 * 抖音 cookie 隐窗引导（v0.30.0 方案 B，仅 main 进程使用）。
 *
 * 背景：抖音 Argus 校验要求真实浏览器 JS 生成的 cookie（ttwid/UIFID 等），纯 HTTP
 * 引导（伪 cookie 头 / 首页 Set-Cookie）不过，无 cookie 时 yt-dlp 必报
 * "Fresh cookies (not necessarily logged in) are needed"（见 spec §11 已知坑）。
 *
 * 做法：隐藏 BrowserWindow（show:false，不弹用户窗）加载 douyin.com，待页面加载
 * 完成后从 session.cookies 导出 Netscape cookies.txt 到临时路径，供 yt-dlp
 * --cookies 透传。失败/超时/无 cookie 一律返回 null 交降级——不阻断主路线、不弹窗。
 *
 * 本模块依赖 Electron（隐窗为内置 API），故独立成文件，不进 video-fetcher.ts
 * （后者保持零 Electron 依赖、可被 vitest 直接单测）。
 */
import { BrowserWindow } from 'electron';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/** 引导页：抖音首页（页面 JS 会设 ttwid/UIFID 等 Argus 所需 cookie） */
const DOUYIN_URL = 'https://www.douyin.com';
/** 隐窗加载默认超时（弱网放宽；超时即降级，不等页面） */
const DEFAULT_TIMEOUT_MS = 20_000;

/** Netscape cookies.txt 单条记录（字段取自 Electron session.cookies.get 返回项） */
interface NetscapeCookie {
  name: string;
  value: string;
  domain: string;
  path?: string;
  secure?: boolean;
  expirationDate?: number;
}

/** 单条 cookie → Netscape 格式行（制表符分隔：域/子域标志/路径/secure/过期/名/值） */
function toNetscapeLine(c: NetscapeCookie): string {
  const includeSubdomains = c.domain.startsWith('.') ? 'TRUE' : 'FALSE';
  const expiration = typeof c.expirationDate === 'number' && Number.isFinite(c.expirationDate)
    ? Math.floor(c.expirationDate)
    : 0;
  return [c.domain, includeSubdomains, c.path ?? '/', c.secure ? 'TRUE' : 'FALSE', expiration, c.name, c.value].join('\t');
}

/**
 * 加载 douyin.com 并等待就绪：did-finish-load / did-fail-load / loadURL 拒绝三者先到为准，
 * 超时定时器兜底（hang 场景不挂起）。任一失败即 reject，由调用方降级。
 */
function loadWithTimeout(win: BrowserWindow, url: string, timeoutMs: number): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    const wc = win.webContents;
    let done = false;
    const timer = setTimeout(() => {
      if (done) return;
      done = true;
      reject(new Error('cookie 引导加载超时'));
    }, timeoutMs);
    const finish = (err?: Error): void => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      wc.removeListener('did-finish-load', onFinish);
      wc.removeListener('did-fail-load', onFail);
      if (err) reject(err);
      else resolve();
    };
    const onFinish = (): void => finish();
    const onFail = (_e: unknown, errorCode: number, errorDescription: string): void =>
      finish(new Error(errorDescription || `did-fail-load (${errorCode})`));
    wc.once('did-finish-load', onFinish);
    wc.once('did-fail-load', onFail);
    win.loadURL(url).catch((err: Error) => finish(err));
  });
}

/** Argus 校验关键 cookie 名（页面 JS 异步设置，did-finish-load 后仍可能未落地） */
const ARGUS_COOKIE_NAMES = ['s_v_web_id', 'ttwid'];
/** 加载完成后额外等待 JS cookie 落地的轮询上限 */
const COOKIE_WAIT_MS = 6_000;
/** 轮询间隔 */
const COOKIE_POLL_MS = 300;

/** 轮询 cookie getter 直至出现 Argus 关键 cookie 或超时（返回最终 cookie 集） */
async function waitForArgusCookies(
  get: (filter: object) => Promise<NetscapeCookie[]>,
  timeoutMs: number
): Promise<NetscapeCookie[]> {
  const deadline = Date.now() + timeoutMs;
  let cookies: NetscapeCookie[] = [];
  for (;;) {
    cookies = await get({});
    if (cookies.some((c) => ARGUS_COOKIE_NAMES.includes(c.name))) return cookies;
    if (Date.now() >= deadline) return cookies;
    await new Promise((r) => setTimeout(r, COOKIE_POLL_MS));
  }
}

/**
 * 隐窗加载 douyin.com 并导出 cookie 为 Netscape cookies.txt。
 * @param options.timeoutMs 加载超时（默认 20s）
 * @returns cookies.txt 绝对路径；加载失败/超时/无 cookie 时返回 null（交降级，不抛错）
 */
export async function exportDouyinCookies(options?: { timeoutMs?: number }): Promise<string | null> {
  const timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  let win: BrowserWindow | null = null;
  try {
    win = new BrowserWindow({ show: false });
    await loadWithTimeout(win, DOUYIN_URL, timeoutMs);
    // did-finish-load 后 JS 仍异步设 Argus cookie，轮询等待落地再导出（防导出太早拿不到）
    const cookies = await waitForArgusCookies(
      async (f) => (await win!.webContents.session.cookies.get(f)) as NetscapeCookie[],
      COOKIE_WAIT_MS
    );
    if (cookies.length === 0) return null;
    const dir = await mkdtemp(join(tmpdir(), 'kb-douyin-cookies-'));
    const file = join(dir, 'cookies.txt');
    const header = '# Netscape HTTP Cookie File\n# 由 exportDouyinCookies 隐窗引导导出（抖音 Argus 凭证）';
    await writeFile(file, `${header}\n${cookies.map(toNetscapeLine).join('\n')}\n`, 'utf8');
    return file;
  } catch {
    // 失败/超时一律降级：不阻断主路线，yt-dlp 无 --cookies 仍走既有链路
    return null;
  } finally {
    // 隐窗用完即毁；可选调用防 mock 环境（无 destroy）误伤
    win?.destroy?.();
  }
}