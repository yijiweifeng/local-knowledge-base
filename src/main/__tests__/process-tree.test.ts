/**
 * process-tree 单测：进程树查询/终止全部注入（不启动真实进程），
 * 验证 terminateProcessTree 的两条路径与 TaskCancellation 的令牌语义。
 */
import { describe, expect, it } from 'vitest';
import { terminateProcessTree, TaskCancellation, type ProcessTreeOptions, type TreeProcessInfo } from '../process-tree';

/** 构造注入式选项；默认「子进程列表可控 + kill 记录调用」 */
function makeOpts(overrides: Partial<ProcessTreeOptions> = {}): ProcessTreeOptions & { killCalls: number[]; listCalls: number[] } {
  const killCalls: number[] = [];
  const listCalls: number[] = [];
  return {
    listChildren: async (pid) => {
      listCalls.push(pid);
      return [];
    },
    killTree: async (pid) => {
      killCalls.push(pid);
    },
    exists: () => false,
    sleep: async () => undefined,
    now: () => Date.now(),
    platform: 'win32',
    ...overrides,
    killCalls,
    listCalls
  };
}

/** 快速时钟：每次 now() 调用前进 500ms，sleep 空转——让宽限期轮询快速走完 */
function fastClock(): { now: () => number; sleep: () => Promise<void> } {
  let t = 0;
  return {
    now: () => (t += 500),
    sleep: async () => undefined
  };
}

describe('terminateProcessTree', () => {
  it('找到工作进程：先按 PID 终止工作进程树，外壳自行退出 → shell-exited', async () => {
    const worker: TreeProcessInfo = { pid: 2002, ppid: 2001, name: 'yt-dlp.exe', exe: 'C:\\engines\\yt-dlp\\yt-dlp.exe' };
    const opts = makeOpts({
      listChildren: async () => [worker],
      exists: (pid) => pid !== 2001 // 终止工作进程后外壳退出
    });
    const action = await terminateProcessTree(2001, 'C:\\engines\\yt-dlp\\yt-dlp.exe', opts);
    expect(action).toBe('shell-exited');
    expect(opts.killCalls).toEqual([2002]); // 只杀工作进程；外壳正常收尾，不需要强杀
  });

  it('工作进程不存在（查询结果为空）：回退强杀外壳 → hard-killed', async () => {
    const opts = makeOpts({ listChildren: async () => [] });
    const action = await terminateProcessTree(2001, 'C:\\engines\\yt-dlp\\yt-dlp.exe', opts);
    expect(action).toBe('hard-killed');
    expect(opts.killCalls).toEqual([2001]);
  });

  it('查询失败（listChildren 抛错）：直接强杀外壳 → hard-killed', async () => {
    const opts = makeOpts({
      listChildren: async () => {
        throw new Error('powershell timeout');
      }
    });
    const action = await terminateProcessTree(2001, 'C:\\engines\\yt-dlp\\yt-dlp.exe', opts);
    expect(action).toBe('hard-killed');
    expect(opts.killCalls).toEqual([2001]);
  });

  it('工作进程被杀但外壳宽限期内未退出：回退强杀外壳 → hard-killed', async () => {
    const worker: TreeProcessInfo = { pid: 2002, ppid: 2001, name: 'yt-dlp.exe', exe: 'c:\\a\\b\\yt-dlp.exe' };
    const clock = fastClock();
    const opts = makeOpts({
      listChildren: async () => [worker],
      exists: () => true, // 外壳一直存在
      now: clock.now,
      sleep: clock.sleep
    });
    const action = await terminateProcessTree(2001, 'C:\\A\\B\\yt-dlp.exe', opts); // 大小写不敏感匹配
    expect(action).toBe('hard-killed');
    expect(opts.killCalls).toEqual([2002, 2001]); // 先工作进程，后外壳
  });

  it('expectedExe 为 null：不找工作进程，直接强杀外壳（仍查询一次以便回退时掌握现场）', async () => {
    const opts = makeOpts();
    const action = await terminateProcessTree(2001, null, opts);
    expect(action).toBe('hard-killed');
    expect(opts.killCalls).toEqual([2001]);
    expect(opts.listCalls).toEqual([2001]);
  });

  it('非 Windows 平台：直接对子进程发终止信号，不查询不 taskkill', async () => {
    const opts = makeOpts({ platform: 'linux' });
    const action = await terminateProcessTree(2001, 'x', opts);
    expect(action).toBe('hard-killed');
    expect(opts.killCalls).toEqual([]);
    expect(opts.listCalls).toEqual([]);
  });

  it('孙进程（ffmpeg）随工作进程一起被 /T 终止：killTree 只调用工作进程 PID', async () => {
    const worker: TreeProcessInfo = { pid: 2002, ppid: 2001, name: 'yt-dlp.exe', exe: 'C:\\e\\yt-dlp.exe' };
    const grandchild: TreeProcessInfo = { pid: 3003, ppid: 2002, name: 'ffmpeg.exe', exe: 'C:\\e\\ffmpeg\\bin\\ffmpeg.exe' };
    const opts = makeOpts({
      listChildren: async (pid) => (pid === 2001 ? [worker] : pid === 2002 ? [grandchild] : []),
      exists: (pid) => pid !== 2001
    });
    const action = await terminateProcessTree(2001, 'C:\\e\\yt-dlp.exe', opts);
    expect(action).toBe('shell-exited');
    // taskkill /T 会连同孙进程一起结束，因此只需对工作进程调用一次
    expect(opts.killCalls).toEqual([2002]);
  });
});

describe('TaskCancellation', () => {
  it('无任务时 cancelCurrent() 静默', () => {
    const tc = new TaskCancellation(makeOpts());
    expect(() => {
      tc.cancelCurrent();
      tc.cancelCurrent();
    }).not.toThrow();
  });

  it('begin 登记任务；cancelCurrent 后 isCancelled 为真；end 后令牌判定保留', async () => {
    const opts = makeOpts();
    const tc = new TaskCancellation(opts);
    const fake = { pid: 1001, kill: () => true } as never;
    const token = tc.begin(fake, 'C:\\e\\yt-dlp.exe');
    expect(tc.isCancelled(token)).toBe(false);
    tc.cancelCurrent();
    expect(tc.isCancelled(token)).toBe(true);
    tc.end(token);
    expect(tc.isCancelled(token)).toBe(true); // 取消判定不因 end 丢失
    // 新任务令牌不受影响
    const token2 = tc.begin({ pid: 1002, kill: () => true } as never, null);
    expect(tc.isCancelled(token2)).toBe(false);
    tc.cancelCurrent();
    expect(tc.isCancelled(token2)).toBe(true);
  });

  it('cancelCurrent 触发整树终止（按登记的工作进程路径）', async () => {
    const opts = makeOpts({ exists: () => false });
    const tc = new TaskCancellation(opts);
    const token = tc.begin({ pid: 1001, kill: () => true } as never, 'C:\\e\\yt-dlp.exe');
    tc.cancelCurrent();
    // 终止是异步的：等它完成
    await new Promise((r) => setTimeout(r, 50));
    expect(opts.listCalls).toEqual([1001]);
    // 查询结果为空 → 回退强杀外壳
    expect(opts.killCalls).toContain(1001);
    expect(tc.isCancelled(token)).toBe(true);
  });

  it('onCancel 回调：令牌被取消时触发；已取消的令牌注册即触发', () => {
    const tc = new TaskCancellation(makeOpts());
    const token = tc.begin({ pid: 1, kill: () => true } as never, null);
    let fired = 0;
    tc.onCancel(token, () => {
      fired += 1;
    });
    expect(fired).toBe(0);
    tc.cancelCurrent();
    expect(fired).toBe(1);
    // 重复取消不再重复触发（令牌已取消，监听器已消费）
    tc.cancelCurrent();
    expect(fired).toBe(1);
    // 对已取消的令牌再注册：立即触发
    let fired2 = 0;
    tc.onCancel(token, () => {
      fired2 += 1;
    });
    expect(fired2).toBe(1);
  });

  it('begin 覆盖当前任务：旧任务的取消不影响新令牌', async () => {
    const tc = new TaskCancellation(makeOpts());
    const oldToken = tc.begin({ pid: 1, kill: () => true } as never, null);
    const newToken = tc.begin({ pid: 2, kill: () => true } as never, null);
    tc.cancelCurrent();
    expect(tc.isCancelled(newToken)).toBe(true);
    expect(tc.isCancelled(oldToken)).toBe(false); // 旧令牌未被取消
    await new Promise((r) => setTimeout(r, 50));
  });
});
