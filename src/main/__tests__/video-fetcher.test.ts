/**
 * video-fetcher 单测：
 * - 纯函数：yt-dlp 输出行解析（进度/合并/错误/成品路径）、链接校验、错误信息截断
 * - 取消编排：用 node 自身 spawn 一个挂起子进程 + 注入的进程树操作（不碰真实引擎、不访问网络），
 *   验证「取消后任务必定结束」「旧取消不影响新任务」「无任务时取消为空操作」
 */
import { describe, expect, it } from 'vitest';
import { parseYtDlpLine, tail, validateHttpUrl, VideoFetcher } from '../video-fetcher';
import type { ProcessTreeOptions } from '../process-tree';

describe('parseYtDlpLine', () => {
  it('解析百分比进度行（含速度与 ETA）', () => {
    const upd = parseYtDlpLine('[download]  45.2% of 100.00MiB at  1.23MiB/s ETA 00:12');
    expect(upd).not.toBeNull();
    expect(upd?.phase).toBe('download');
    expect(upd?.percent).toBe(45.2);
    expect(upd?.speed).toBe('1.23MiB/s');
    expect(upd?.eta).toBe('00:12');
  });

  it('解析无速度信息的进度行', () => {
    const upd = parseYtDlpLine('[download] 100% of 10.50MiB');
    expect(upd?.percent).toBe(100);
    expect(upd?.speed).toBeUndefined();
  });

  it('百分比超过 100 时钳制', () => {
    const upd = parseYtDlpLine('[download] 150.0% of 1.00MiB');
    expect(upd?.percent).toBe(100);
  });

  it('解析 HLS 分片行（百分比按分片数换算）', () => {
    const upd = parseYtDlpLine('[download] Fragment 3 of 10');
    expect(upd?.phase).toBe('download');
    expect(upd?.percent).toBe(30);
    expect(upd?.message).toContain('3/10');
  });

  it('识别合并/转 MP4 阶段', () => {
    const upd = parseYtDlpLine('[Merger] Merging formats into "download.mp4"');
    expect(upd?.phase).toBe('merge');
    expect(upd?.message).toContain('MP4');
  });

  it('识别音频提取阶段（音乐条目 -x --audio-format mp3）', () => {
    const upd = parseYtDlpLine('[ExtractAudio] Destination: /tmp/kb-audio-xxx/audio.mp3');
    expect(upd?.phase).toBe('merge');
    expect(upd?.message).toContain('MP3');
  });

  it('提取 ERROR 行内容', () => {
    const upd = parseYtDlpLine('[ERROR]: unable to download webpage: HTTP Error 403');
    expect(upd?.message).toContain('HTTP Error 403');
  });

  it('成品路径行不产生进度（由调用方单独识别）', () => {
    expect(parseYtDlpLine('C:\\Users\\test\\Downloads\\download.mp4')).toBeNull();
    expect(parseYtDlpLine('/tmp/kb-video-abc/download.mp4')).toBeNull();
  });

  it('无关输出行返回 null', () => {
    expect(parseYtDlpLine('[info] Requesting raw json')).toBeNull();
    expect(parseYtDlpLine('')).toBeNull();
    expect(parseYtDlpLine('some random log line')).toBeNull();
  });
});

describe('validateHttpUrl', () => {
  it('放行 http/https 链接并去首尾空白', () => {
    expect(validateHttpUrl('  https://example.com/video/1  ')).toBe('https://example.com/video/1');
    expect(validateHttpUrl('http://a.b/c?d=1')).toBe('http://a.b/c?d=1');
  });

  it('拒绝非 http(s) 协议与非法 URL', () => {
    expect(() => validateHttpUrl('ftp://example.com/a.mp4')).toThrowError(/合法的视频链接/);
    expect(() => validateHttpUrl('file:///C:/a.mp4')).toThrowError(/合法的视频链接/);
    expect(() => validateHttpUrl('not a url')).toThrowError(/合法的视频链接/);
    expect(() => validateHttpUrl('')).toThrowError(/合法的视频链接/);
  });
});

describe('tail', () => {
  it('短文本原样返回（去首尾空白）', () => {
    expect(tail('  boom  ')).toBe('boom');
  });

  it('超长文本保留尾部并加省略号前缀', () => {
    const long = 'x'.repeat(500);
    const t = tail(long, 100);
    expect(t.startsWith('…')).toBe(true);
    expect(t.length).toBe(101);
    expect(t.endsWith('x')).toBe(true);
  });
});


describe('VideoFetcher 取消编排（node 挂起子进程 + 注入进程树操作）', () => {
  /** 构造注入假进程树操作的 VideoFetcher */
  function makeFetcher(hooks: Partial<ProcessTreeOptions> = {}) {
    const opts: ProcessTreeOptions = {
      listChildren: hooks.listChildren ?? (async () => []),
      killTree: hooks.killTree ?? (async () => undefined),
      exists: hooks.exists ?? (() => false),
      sleep: hooks.sleep ?? (async () => undefined),
      now: hooks.now ?? (() => Date.now()),
      platform: hooks.platform ?? 'win32'
    };
    return new VideoFetcher('unused-engines-dir', () => undefined, opts);
  }

  /** runTask 的私有访问器（测试专用） */
  type RunTaskFn = (bin: string, args: string[], onLine?: (line: string) => void, timeoutMs?: number, workerExe?: string) => Promise<{ code: number; stdout: string; stderr: string }>;
  const runTaskOf = (f: VideoFetcher): RunTaskFn =>
    (f as unknown as { runTask: RunTaskFn }).runTask.bind(f) as RunTaskFn;

  /** 挂起子进程参数：node -e 里 setTimeout 永不退出，stdout 保持打开 */
  const HANG_ARGS = ['-e', 'setTimeout(() => {}, 60000)'];

  it('无任务时 cancel() 是空操作且不抛错（重复取消同样静默）', () => {
    const fetcher = makeFetcher();
    expect(() => {
      fetcher.cancel();
      fetcher.cancel();
    }).not.toThrow();
  });

  it('取消后任务在宽限期内以「已取消」结束（close 永不到来也兜底）', async () => {
    const fetcher = makeFetcher();
    const task = runTaskOf(fetcher)(process.execPath, HANG_ARGS);
    // 等子进程真正启动并完成 begin 登记
    await new Promise((r) => setTimeout(r, 300));
    fetcher.cancel();
    // close 永不到来（模拟孤儿工作进程握着管道句柄）：宽限 3 秒后任务必须结束
    await expect(task).rejects.toMatchObject({ message: '已取消', code: 'VALIDATION' });
  });

  it('取消后立刻开始的新任务不受上一次取消影响（令牌级判定）', async () => {
    const fetcher = makeFetcher();
    const first = runTaskOf(fetcher)(process.execPath, HANG_ARGS);
    await new Promise((r) => setTimeout(r, 300));
    fetcher.cancel();
    await expect(first).rejects.toMatchObject({ message: '已取消' });

    // 新任务：上一次取消的标记不得误伤。close 未到时任务应保持挂起（不被立即取消）
    const second = runTaskOf(fetcher)(process.execPath, HANG_ARGS);
    let settled = false;
    second.then(
      () => {
        settled = true;
      },
      () => {
        settled = true;
      }
    );
    await new Promise((r) => setTimeout(r, 500));
    expect(settled).toBe(false);
    // 收尾：手动结束第二个任务（直接取消它，避免残留 node 进程）
    fetcher.cancel();
    await expect(second).rejects.toMatchObject({ message: '已取消' });
  });

  it('cancel 登记整树终止：listChildren 被调用且 killTree 至少一次（按 PID）', async () => {
    const listCalls: number[] = [];
    const killCalls: number[] = [];
    const fetcher = makeFetcher({
      listChildren: async (pid) => {
        listCalls.push(pid);
        return [];
      },
      killTree: async (pid) => {
        killCalls.push(pid);
      }
    });
    const task = runTaskOf(fetcher)(process.execPath, HANG_ARGS);
    await new Promise((r) => setTimeout(r, 300));
    fetcher.cancel();
    await expect(task).rejects.toMatchObject({ message: '已取消' });
    // 整树终止走异步兜底：等它完成
    await new Promise((r) => setTimeout(r, 300));
    expect(listCalls.length).toBeGreaterThan(0);
    expect(killCalls.length).toBeGreaterThan(0);
    // 所有调用都必须是具体 PID（>0），不得出现按名称的调用形态
    for (const pid of [...listCalls, ...killCalls]) {
      expect(Number.isInteger(pid) && pid > 0).toBe(true);
    }
  });
});
