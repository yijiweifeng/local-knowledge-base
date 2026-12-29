/**
 * video-fetcher 错误映射 + FORMAT_SPEC 护栏单测（链接下载多平台扩展 v0.30.0，test-first 先写）。
 * 写测试角色 ≠ 写代码角色：本文件只钉契约，实现由 Phase 3 工程师按本文件转绿。
 *
 * 依据（契约回溯，唯一验收依据 = spec.md §9 EARS + uiux.md §2 中文文案定稿 + architecture.md §3/§4）：
 * - AC-7 抖音风控：fresh cookies 类错误 → 中文可行动文案，不透传英文堆栈（uiux §2.1/§2.2）。
 * - AC-5 快手/视频号：Unsupported URL → 平台名 +「暂不支持」中文（uiux §2.3）。
 * - AC-4 小红书：300031 / No video formats → 中文原因，不出现英文原文（architecture §3 表）。
 * - AC-2 预览可播：FORMAT_SPEC 首档优先 avc1（防 h265/bytevc1 黑屏，architecture §1.3/§4）。
 * - 回归守护（零回归）：geo-restricted 既有映射（uiux §2.4）+ 非法链接 http/https（AC-6，uiux §2.4）。
 *
 * 手法：mock node:child_process 的 spawn，不碰真实引擎、不访问网络；引擎就绪用临时目录假 exe 满足
 * enginesReady（与 video-fetcher.test.ts 取消编排的注入纪律同款）。断言值全部取自 uiux.md §2 /
 * architecture.md §3 定稿逐字，绝不取自实现返回值（反作弊第 4 类：断言不得硬编码实现输出）。
 *
 * 红绿预期：错误映射/护栏用例红相位预期红（映射链与 avc1 首档护栏尚未落地）；Phase 3 落码即绿。
 * 禁止删测试/弱化断言/加 skip 转绿（测试完整性反作弊门第 1/2/3 类）。
 */
import { EventEmitter } from 'node:events';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('node:child_process', () => ({ spawn: vi.fn() }));

import { spawn } from 'node:child_process';
import { VideoFetcher, validateHttpUrl, normalizeDouyinUrl } from '../video-fetcher';
import type { ProcessTreeOptions } from '../process-tree';

const spawnMock = vi.mocked(spawn);

/** 临时引擎目录（假 exe 满足 enginesReady，避免触发真实下载） */
function mkEnginesDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'kb-v030-engines-'));
  mkdirSync(join(dir, 'yt-dlp'), { recursive: true });
  mkdirSync(join(dir, 'ffmpeg', 'bin'), { recursive: true });
  writeFileSync(join(dir, 'yt-dlp', 'yt-dlp.exe'), '');
  writeFileSync(join(dir, 'ffmpeg', 'bin', 'ffmpeg.exe'), '');
  return dir;
}

const treeOpts: ProcessTreeOptions = {
  listChildren: async () => [],
  killTree: async () => undefined,
  exists: () => false,
  sleep: async () => undefined,
  now: () => Date.now(),
  platform: 'win32'
};

/** 假子进程：stdout 数据与 close 均排队至监听器挂载后回放（runTask 只依赖 stdout/stderr/on/pid）。
 *  排队原因：parseVideo/downloadVideo 先 await（微任务或 libuv 宏任务如 mkdtemp）再进 runTask 挂监听，
 *  即时投递会抢在挂载前丢失 close 致任务永挂起（实测 5s 超时）。 */
function fakeChild(stdoutLines: string[], code: number): EventEmitter & { pid: number; stdout: EventEmitter; stderr: EventEmitter; kill: () => boolean } {
  const child = new EventEmitter() as EventEmitter & { pid: number; stdout: EventEmitter; stderr: EventEmitter; kill: () => boolean };
  child.pid = 4242;
  child.stdout = new EventEmitter();
  child.stderr = new EventEmitter();
  child.kill = () => true;
  const queued: string[] = [...stdoutLines];
  let dataArmed = false;
  const stdoutOn = child.stdout.on.bind(child.stdout);
  child.stdout.on = ((ev: string, fn: (chunk: Buffer) => void) => {
    const r = stdoutOn(ev as 'data', fn);
    if (ev === 'data' && !dataArmed) {
      dataArmed = true;
      for (const l of queued) child.stdout.emit('data', Buffer.from(`${l}\n`, 'utf8'));
      queued.length = 0;
    }
    return r;
  }) as typeof child.stdout.on;
  const stdoutEmit = child.stdout.emit.bind(child.stdout);
  child.stdout.emit = ((ev: string, ...args: unknown[]) => {
    if (ev === 'data' && !dataArmed) {
      queued.push(String(args[0]));
      return true;
    }
    return (stdoutEmit as (e: string, ...a: unknown[]) => boolean)(ev, ...args);
  }) as typeof child.stdout.emit;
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
function fetcher(): VideoFetcher {
  const dir = mkEnginesDir();
  cleanupDirs.push(dir);
  return new VideoFetcher(dir, () => undefined, treeOpts);
}

afterEach(() => {
  spawnMock.mockReset();
  while (cleanupDirs.length) {
    const dir = cleanupDirs.pop();
    if (dir) rmSync(dir, { recursive: true, force: true });
  }
});

/** 让 spawn 返回指定 stdout/退出码 */
function stubSpawn(stdoutLines: string[], code: number): void {
  spawnMock.mockReturnValue(fakeChild(stdoutLines, code) as never);
}

describe('解析阶段错误映射（AC-7/AC-5/AC-4，uiux §2.1-§2.3 逐字）', () => {
  it('抖音 fresh cookies → 中文可行动文案，不透传英文', async () => {
    stubSpawn(['ERROR: [Douyin] 7703565610995185238: Fresh cookies (not necessarily logged in) are needed'], 1);
    await expect(fetcher().parseVideo('https://www.douyin.com/video/7703565610995185238')).rejects.toMatchObject({
      message: '视频解析失败：抖音暂时需要登录校验，请稍后重试，或更换一条视频链接',
      code: 'VALIDATION'
    });
  });

  it('抖音签名过期 → 中文可行动文案，不透传英文', async () => {
    stubSpawn(['ERROR: [Douyin] 7703: play_addr signature expired unable to refresh'], 1);
    await expect(fetcher().parseVideo('https://www.douyin.com/video/7703')).rejects.toMatchObject({
      message: '视频解析失败：视频链接签名已过期，请重新复制抖音分享链接再试',
      code: 'VALIDATION'
    });
  });

  it('抖音短链跳转失败 → 中文可行动文案，不透传英文', async () => {
    stubSpawn(['ERROR: [Douyin] v.douyin.com redirect 302 location 跳转失败'], 1);
    await expect(fetcher().parseVideo('https://v.douyin.com/Eu9LqHod5lE/')).rejects.toMatchObject({
      message: '视频解析失败：抖音短链接跳转失败，请检查网络后重试，或改用 www.douyin.com 长链接',
      code: 'VALIDATION'
    });
  });

  it('快手链接 → 平台名+暂不支持中文，不透传 Unsupported URL', async () => {
    stubSpawn(['ERROR: Unsupported URL: https://v.kuaishou.com/abc'], 1);
    await expect(fetcher().parseVideo('https://v.kuaishou.com/abc')).rejects.toMatchObject({
      message: '视频解析失败：暂不支持快手链接，抖音 / 小红书 / B 站 链接可正常下载',
      code: 'VALIDATION'
    });
  });

  it('微信视频号链接 → 平台名+暂不支持中文，不透传 Unsupported URL', async () => {
    stubSpawn(['ERROR: Unsupported URL: https://channels.weixin.qq.com/x'], 1);
    await expect(fetcher().parseVideo('https://channels.weixin.qq.com/x')).rejects.toMatchObject({
      message: '视频解析失败：暂不支持微信视频号链接，抖音 / 小红书 / B 站 链接可正常下载',
      code: 'VALIDATION'
    });
  });

  it('小红书 300031 → 中文原因（缺令牌/已下架），不出现英文原文', async () => {
    stubSpawn(['ERROR: [XiaoHongShu] 68faf889: HTTP 302 /404/sec_ error_code=300031 当前笔记暂时无法浏览'], 1);
    await expect(fetcher().parseVideo('https://www.xiaohongshu.com/explore/68faf8890000000005002e0f')).rejects.toMatchObject({
      message: '视频解析失败：该笔记暂无法浏览（链接缺少访问令牌或已下架），请粘贴 App 分享链接',
      code: 'VALIDATION'
    });
  });

  it('小红书 No video formats → 中文原因（图文笔记/已下架），不出现英文原文', async () => {
    stubSpawn(['ERROR: [XiaoHongShu] 644f0a20: No video formats found!'], 1);
    await expect(fetcher().parseVideo('https://www.xiaohongshu.com/explore/644f0a20?xsec_token=x')).rejects.toMatchObject({
      message: '视频解析失败：该链接没有可下载的视频（图文笔记或视频已下架）',
      code: 'VALIDATION'
    });
  });
});

describe('下载阶段错误映射（AC-7，uiux §2.2 逐字）', () => {
  it('抖音下载期风控 → 视频下载失败中文文案，不透传英文', async () => {
    stubSpawn(['[ERROR]: Fresh cookies (not necessarily logged in) are needed'], 1);
    await expect(fetcher().downloadVideo('https://www.douyin.com/video/7703')).rejects.toMatchObject({
      message: '视频下载失败：抖音暂时需要登录校验，请稍后重试，或更换一条视频链接',
      code: 'INTERNAL'
    });
  });

  it('抖音下载期签名过期 → 视频下载失败中文文案，不透传英文', async () => {
    stubSpawn(['[ERROR]: play_addr signature expired'], 1);
    await expect(fetcher().downloadVideo('https://www.douyin.com/video/7703')).rejects.toMatchObject({
      message: '视频下载失败：视频链接签名已过期，请重新复制抖音分享链接再试',
      code: 'INTERNAL'
    });
  });
});

describe('FORMAT_SPEC avc1 护栏（AC-2 预览可播，architecture §1.3/§4）', () => {
  it('下载格式首档优先 avc1（防 h265/bytevc1 黑屏）', async () => {
    stubSpawn([], 1);
    await fetcher().downloadVideo('https://www.douyin.com/video/7703').catch(() => undefined);
    const call = spawnMock.mock.calls[0];
    const args = call[1] as string[];
    const fmt = args[args.indexOf('-f') + 1];
    expect(fmt).toBeDefined();
    // 首档（首个 / 之前）必须含 avc1 优先护栏；整串也必须出现 avc1
    expect(fmt.split('/')[0]).toContain('avc1');
    expect(fmt).toContain('avc1');
  });
});

describe('回归守护（零回归：既有映射逐字，uiux §2.4 / AC-6）', () => {
  it('geo-restricted 既有映射逐字不回归', async () => {
    stubSpawn(['ERROR: [Generic] may be deleted or geo-restricted'], 1);
    await expect(fetcher().parseVideo('https://www.youtube.com/watch?v=x')).rejects.toMatchObject({
      message: '视频解析失败：视频不存在、已删除，或受地区/登录限制，请更换其他视频链接试试',
      code: 'VALIDATION'
    });
  });

  it('非法链接 http/https 提示逐字不回归（AC-6）', () => {
    expect(() => validateHttpUrl('ftp://example.com/a.mp4')).toThrow('请输入合法的视频链接（http/https）');
    expect(() => validateHttpUrl('not a url')).toThrow('请输入合法的视频链接（http/https）');
  });
});

describe('抖音精选 modal 链归一（v0.30.1 修复：jingxuan?modal_id 不被 DouyinIE 匹配）', () => {
  it('jingxuan?modal_id=<id> 归一为 /video/<id>', () => {
    expect(normalizeDouyinUrl('https://www.douyin.com/jingxuan?modal_id=7720879889452141862')).toBe(
      'https://www.douyin.com/video/7720879889452141862'
    );
  });
  it('任意路径带 modal_id（/user/self、/discover 等）同样归一为 /video/<id>', () => {
    expect(
      normalizeDouyinUrl('https://www.douyin.com/user/self?from_tab_name=main&modal_id=7723200781658246436&showSubTab=')
    ).toBe('https://www.douyin.com/video/7723200781658246436');
    expect(normalizeDouyinUrl('https://www.douyin.com/discover?modal_id=123')).toBe('https://www.douyin.com/video/123');
  });
  it('非 modal 形态原样返回（/video/ 短链/他站不受影响）', () => {
    expect(normalizeDouyinUrl('https://www.douyin.com/video/123')).toBe('https://www.douyin.com/video/123');
    expect(normalizeDouyinUrl('https://v.douyin.com/abc/')).toBe('https://v.douyin.com/abc/');
    expect(normalizeDouyinUrl('https://www.bilibili.com/video/BV1')).toBe('https://www.bilibili.com/video/BV1');
  });
  it('modal_id 非纯数字或非法 URL 原样返回', () => {
    expect(normalizeDouyinUrl('https://www.douyin.com/jingxuan?modal_id=abc')).toBe(
      'https://www.douyin.com/jingxuan?modal_id=abc'
    );
    expect(normalizeDouyinUrl('not a url')).toBe('not a url');
  });
});