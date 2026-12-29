/**
 * video-cookies 隐窗 cookie 引导 + VideoFetcher cookieProvider 注入单测（v0.30.0，test-first 先写）。
 * 写测试角色 ≠ 写代码角色：本文件只钉契约，实现（src/main/video-cookies.ts 新模块 + 构造注入）
 * 由 Phase 3 工程师按本文件转绿。
 *
 * 依据（契约回溯）：
 * - spec.md §5 IPC 表：cookieProvider（内部依赖注入）＝VideoFetcher 构造时注入隐窗 cookie 提供者。
 * - spec.md §10 边界：隐窗加载 douyin.com 失败/超时返回 null 交降级，不阻断主路线、不弹用户窗。
 * - architecture.md §4：video-cookies.ts 隐窗 BrowserWindow 加载 douyin.com，session.cookies 导出
 *   Netscape cookies.txt；失败返回 null 交降级。
 *
 * 手法：vi.mock('electron') 注入 BrowserWindow（vi.hoisted 控制器切换 成功/失败/挂起 三态），
 * 不碰真实 Electron；注入面 mock node:child_process 捕获 yt-dlp 参数断言 --cookies 透传/降级。
 *
 * 红绿预期：红相位预期红（video-cookies.ts 与构造第 4 参尚未落地）；Phase 3 落码即绿。
 * 禁止删测试/弱化断言/加 skip 转绿（测试完整性反作弊门第 1/2/3 类）。
 */
import { EventEmitter } from 'node:events';
import { existsSync, mkdtempSync, readFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

const ctl = vi.hoisted(() => ({
  mode: 'success' as 'success' | 'fail' | 'hang',
  cookies: [] as Array<{ name: string; value: string; domain: string }>,
  loadUrls: [] as string[],
  bwOpts: [] as Array<Record<string, unknown>>
}));

vi.mock('electron', () => {
  class BrowserWindow {
    webContents: EventEmitter & { session: { cookies: { get: (q?: unknown) => Promise<Array<{ name: string; value: string; domain: string }>> } } };
    constructor(opts: Record<string, unknown>) {
      ctl.bwOpts.push(opts);
      const wc = new EventEmitter() as BrowserWindow['webContents'];
      wc.session = { cookies: { get: async () => ctl.cookies } };
      this.webContents = wc;
    }
    loadURL(url: string): Promise<void> {
      ctl.loadUrls.push(url);
      if (ctl.mode === 'fail') return Promise.reject(new Error('net::ERR_CONNECTION_RESET'));
      if (ctl.mode === 'hang') return new Promise<void>(() => undefined);
      this.webContents.emit('did-finish-load', { url });
      return Promise.resolve();
    }
  }
  return { BrowserWindow };
});

vi.mock('node:child_process', () => ({ spawn: vi.fn() }));

import { spawn } from 'node:child_process';
import { exportDouyinCookies } from '../video-cookies';
import { resolveDouyin, extractDouyinAwemeId } from '../video-douyin';
import { VideoFetcher, isDouyinUrl } from '../video-fetcher';
import type { ProcessTreeOptions } from '../process-tree';

const spawnMock = vi.mocked(spawn);

const treeOpts: ProcessTreeOptions = {
  listChildren: async () => [],
  killTree: async () => undefined,
  exists: () => false,
  sleep: async () => undefined,
  now: () => Date.now(),
  platform: 'win32'
};

function mkEnginesDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'kb-v030-ck-engines-'));
  mkdirSync(join(dir, 'yt-dlp'), { recursive: true });
  mkdirSync(join(dir, 'ffmpeg', 'bin'), { recursive: true });
  writeFileSync(join(dir, 'yt-dlp', 'yt-dlp.exe'), '');
  writeFileSync(join(dir, 'ffmpeg', 'bin', 'ffmpeg.exe'), '');
  return dir;
}

/** 假子进程：close 排队至监听器挂载后回放（runTask 在 await 链后才挂监听，即时投递会丢 close 致挂起） */
function fakeChild(code: number): EventEmitter & { pid: number; stdout: EventEmitter; stderr: EventEmitter; kill: () => boolean } {
  const child = new EventEmitter() as EventEmitter & { pid: number; stdout: EventEmitter; stderr: EventEmitter; kill: () => boolean };
  child.pid = 4343;
  child.stdout = new EventEmitter();
  child.stderr = new EventEmitter();
  child.kill = () => true;
  let closeArmed = false;
  const on = child.on.bind(child);
  child.on = ((ev: string, fn: (code: number) => void) => {
    const r = on(ev, fn);
    if (ev === 'close' && !closeArmed) {
      closeArmed = true;
      child.emit('close', code);
    }
    return r;
  }) as typeof child.on;
  return child;
}

const cleanupDirs: string[] = [];
afterEach(() => {
  vi.useRealTimers();
  spawnMock.mockReset();
  ctl.mode = 'success';
  ctl.cookies = [];
  ctl.loadUrls = [];
  ctl.bwOpts = [];
  while (cleanupDirs.length) {
    const dir = cleanupDirs.pop();
    if (dir) rmSync(dir, { recursive: true, force: true });
  }
});

describe('隐窗 cookie 导出（AC-1 前置，spec §10 / architecture §4）', () => {
  it('成功：返回 cookies.txt 路径且文件落盘，隐窗 show:false 不弹窗，加载 douyin.com', async () => {
    ctl.mode = 'success';
    ctl.cookies = [{ name: 'ttwid', value: 'v1', domain: '.douyin.com' }];
    const path = await exportDouyinCookies();
    expect(typeof path).toBe('string');
    expect(existsSync(path as string)).toBe(true);
    expect(readFileSync(path as string, 'utf8')).toContain('.douyin.com');
    expect(ctl.bwOpts[0]).toMatchObject({ show: false });
    expect(ctl.loadUrls[0]).toContain('douyin.com');
  });

  it('失败：loadURL 拒绝 → 返回 null 交降级，不抛错', async () => {
    ctl.mode = 'fail';
    await expect(exportDouyinCookies()).resolves.toBeNull();
  });

  it('超时：加载迟迟不结束 → 返回 null 交降级，不挂起', async () => {
    ctl.mode = 'hang';
    vi.useFakeTimers();
    const pending = exportDouyinCookies({ timeoutMs: 5000 });
    let settled: string | null | undefined;
    void pending.then((v) => {
      settled = v;
    });
    await vi.advanceTimersByTimeAsync(6000);
    expect(settled).toBeNull();
  });
});

describe('VideoFetcher cookieProvider 注入（spec §5 IPC 表）', () => {
  it('provider 返回路径 → yt-dlp 参数透传 --cookies', async () => {
    const dir = mkEnginesDir();
    cleanupDirs.push(dir);
    const fetcher = new VideoFetcher(dir, () => undefined, treeOpts, async () => 'C:\\tmp\\kb-ck.txt');
    spawnMock.mockReturnValue(fakeChild(1) as never);
    await fetcher.downloadVideo('https://www.douyin.com/video/7703').catch(() => undefined);
    const args = spawnMock.mock.calls[0][1] as string[];
    expect(args).toContain('--cookies');
    expect(args[args.indexOf('--cookies') + 1]).toBe('C:\\tmp\\kb-ck.txt');
  });

  it('provider 返回 null → 不带 --cookies 降级继续（不阻断主路线）', async () => {
    const dir = mkEnginesDir();
    cleanupDirs.push(dir);
    const fetcher = new VideoFetcher(dir, () => undefined, treeOpts, async () => null);
    spawnMock.mockReturnValue(fakeChild(1) as never);
    await fetcher.downloadVideo('https://www.douyin.com/video/7703').catch(() => undefined);
    expect(spawnMock).toHaveBeenCalledOnce();
    const args = spawnMock.mock.calls[0][1] as string[];
    expect(args).not.toContain('--cookies');
  });
});

describe('抖音自写解析注入（v0.30.3，绕签名/TLS：隐窗抓 detail → play_addr 直链）', () => {
  it('resolver 返回直链 → 走 generic 下载：带 --referer + 直链，不带 -f FORMAT_SPEC', async () => {
    const dir = mkEnginesDir();
    cleanupDirs.push(dir);
    const fetcher = new VideoFetcher(dir, () => undefined, treeOpts, undefined, async () => ({
      awemeId: '1',
      title: 't',
      webpageUrl: 'https://www.douyin.com/video/1',
      playUrls: ['https://v.douyinvod.com/a.mp4']
    }));
    spawnMock.mockReturnValue(fakeChild(1) as never);
    await fetcher.downloadVideo('https://www.douyin.com/video/1').catch(() => undefined);
    const args = spawnMock.mock.calls[0][1] as string[];
    expect(args).toContain('--referer');
    expect(args[args.length - 1]).toBe('https://v.douyinvod.com/a.mp4');
    expect(args).not.toContain('-f');
  });

  it('resolver 返回 null → 回退 yt-dlp + cookie 路径（cookies:true，--cookies 与 -f 俱在）', async () => {
    const dir = mkEnginesDir();
    cleanupDirs.push(dir);
    const fetcher = new VideoFetcher(dir, () => undefined, treeOpts, async () => 'C:\\tmp\\kb-ck.txt', async () => null);
    spawnMock.mockReturnValue(fakeChild(1) as never);
    await fetcher.downloadVideo('https://www.douyin.com/video/1').catch(() => undefined);
    const args = spawnMock.mock.calls[0][1] as string[];
    expect(args).toContain('--cookies');
    expect(args).toContain('-f');
  });

  it('非抖音链接不触发 resolver（B 站直走 yt-dlp）', async () => {
    const dir = mkEnginesDir();
    cleanupDirs.push(dir);
    let called = 0;
    const fetcher = new VideoFetcher(dir, () => undefined, treeOpts, undefined, async () => {
      called++;
      return null;
    });
    spawnMock.mockReturnValue(fakeChild(1) as never);
    await fetcher.downloadVideo('https://www.bilibili.com/video/BV1').catch(() => undefined);
    expect(called).toBe(0);
  });

  it('纯函数：isDouyinUrl / extractDouyinAwemeId 口径', () => {
    expect(isDouyinUrl('https://www.douyin.com/video/1')).toBe(true);
    expect(isDouyinUrl('https://v.douyin.com/abc/')).toBe(true);
    expect(isDouyinUrl('https://www.bilibili.com/video/BV1')).toBe(false);
    expect(extractDouyinAwemeId('https://www.douyin.com/video/7720879889452141862')).toBe('7720879889452141862');
    expect(extractDouyinAwemeId('https://www.douyin.com/jingxuan?modal_id=123')).toBe('123');
    expect(extractDouyinAwemeId('https://v.douyin.com/abc/')).toBeNull();
  });

  it('mock 环境无 executeJavaScript → resolveDouyin 返回 null 交回退（不挂起）', async () => {
    await expect(resolveDouyin('https://www.douyin.com/video/1')).resolves.toBeNull();
  });
});