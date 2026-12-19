/**
 * 子进程树管理：终止本应用自己拉起的整棵进程（外壳 + 工作进程 + ffmpeg 等）。
 *
 * 背景：应用使用的 yt-dlp.exe 是 PyInstaller 单文件程序，spawn() 返回的进程只是
 * 引导外壳，真正干活的是它立即拉起的同名工作子进程（合并/提取音频时还会再启动
 * ffmpeg）。只结束外壳会让工作进程成为孤儿继续运行，且它持有继承来的管道句柄，
 * 导致父进程的 close 事件永不触发、任务永远挂起。
 *
 * 约束（硬性）：
 * - 只按 PID 操作；绝不按映像名称结束进程；绝不触碰不属于本应用进程树的进程。
 * - 查询失败/超时按「找不到」处理并回退到强杀外壳。
 * - PowerShell/taskkill 以参数数组传给 execFile，不经过 shell。
 */
import { execFile, type ChildProcess } from 'node:child_process';

/** 单个 PowerShell 查询/一次 taskkill 的超时 */
const QUERY_TIMEOUT_MS = 3_000;
const KILL_TIMEOUT_MS = 5_000;
/** 动作发出后等待进程退出的宽限期 */
const EXIT_GRACE_MS = 3_000;
/** 轮询间隔 */
const POLL_INTERVAL_MS = 100;

/** 进程信息（只含身份字段，不含命令行；命令行可能含用户 URL 等敏感内容） */
export interface TreeProcessInfo {
  pid: number;
  ppid: number;
  name: string;
  /** 可执行文件完整路径（查不到为 null） */
  exe: string | null;
}

export interface ProcessTreeOptions {
  /** 列出 rootPid 的全部直接子进程；实现失败必须抛错（调用方据此回退） */
  listChildren(rootPid: number): Promise<TreeProcessInfo[]>;
  /** 强制结束一棵进程树（rootPid 及其全部后代）；实现必须幂等 */
  killTree(rootPid: number): Promise<void>;
  /** 进程是否已存在（探测失败按存在处理，避免误判提前收工） */
  exists(pid: number): boolean;
  /** 等待（毫秒） */
  sleep(ms: number): Promise<void>;
  now(): number;
  /** 当前平台（默认取 process.platform；测试可注入） */
  platform?: NodeJS.Platform;
}

const defaultOptions: ProcessTreeOptions = {
  listChildren: listChildrenPs,
  killTree: killTreeWin,
  exists: pidAlive,
  sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  now: () => Date.now()
};

/** 进程是否存活：信号 0 探测；EPERM（存在但无权限）视为存活，ESRCH 视为不存在 */
function pidAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return (err as NodeJS.ErrnoException | undefined)?.code !== 'ESRCH';
  }
}

/** PowerShell 查询直接子进程（参数数组传递，不经过 shell） */
function listChildrenPs(rootPid: number): Promise<TreeProcessInfo[]> {
  // 脚本用单引号包裹（-Command 收到的是纯脚本），内部只出现 $ 与反引号转义，
  // 避免双引号嵌套与模板字符串里的引号歧义
  const script = [
    'Get-CimInstance Win32_Process -Filter "ParentProcessId=' + rootPid + '" |',
    'ForEach-Object { [string]$_.ProcessId + [char]9 + [string]$_.Name + [char]9 + [string]$_.ExecutablePath }'
  ].join(' ');
  return new Promise((resolve, reject) => {
    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-Command', script],
      { windowsHide: true, timeout: QUERY_TIMEOUT_MS, maxBuffer: 4 * 1024 * 1024 },
      (err, stdout) => {
        if (err) {
          reject(err);
          return;
        }
        const rows: TreeProcessInfo[] = [];
        for (const line of stdout.split(/\r?\n/)) {
          const parts = line.split('\t');
          const pid = Number.parseInt(parts[0] ?? '', 10);
          if (!Number.isFinite(pid) || pid <= 0) continue;
          rows.push({ pid, ppid: rootPid, name: parts[1] ?? '', exe: parts[2]?.trim() || null });
        }
        resolve(rows);
      }
    );
  });
}

/** taskkill /T /F：/T 连同后代一起结束；「进程不存在」（exit 128）视为成功 */
function killTreeWin(rootPid: number): Promise<void> {
  return new Promise((resolve, reject) => {
    execFile('taskkill', ['/PID', String(rootPid), '/T', '/F'], { windowsHide: true, timeout: KILL_TIMEOUT_MS }, (err, _stdout, stderr) => {
      if (!err) {
        resolve();
        return;
      }
      if ((err as { code?: unknown }).code === 128) {
        resolve();
        return;
      }
      reject(new Error(String(stderr ?? err).trim() || 'taskkill 失败'));
    });
  });
}

/** 在进程树（广度优先）中查找可执行路径（大小写不敏感）等于 expectedExe 的节点 */
function findByExe(root: TreeProcessInfo, children: TreeProcessInfo[], expectedExe: string): TreeProcessInfo | null {
  const target = expectedExe.toLowerCase();
  const queue: TreeProcessInfo[] = [root];
  while (queue.length > 0) {
    const node = queue.shift();
    if (!node) continue;
    if (node.exe && node.exe.toLowerCase() === target) return node;
    queue.push(...children.filter((c) => c.ppid === node.pid));
  }
  return null;
}

/** 等待 root 退出（宽限期内轮询） */
async function waitForExit(rootPid: number, opts: ProcessTreeOptions): Promise<boolean> {
  const deadline = opts.now() + EXIT_GRACE_MS;
  for (;;) {
    if (!opts.exists(rootPid)) return true;
    if (opts.now() >= deadline) return false;
    await opts.sleep(POLL_INTERVAL_MS);
  }
}

/**
 * 结束一棵进程树。返回时要么进程树已退出，要么宽限期已过（尽力而为，不无限等待）。
 *
 * @param rootPid     本应用 spawn() 直接持有的进程（外壳）
 * @param expectedExe 工作进程可执行文件的完整路径（大小写不敏感）。命中时先按 PID
 *                    结束「工作进程及其后代」，让外壳正常收尾（PyInstaller 外壳会顺带
 *                    清理自己的解压目录）；宽限期内外壳仍未退出，再回退为强杀外壳整棵树。
 * @returns 实际采取的动作：shell-exited（外壳自行退出）/ hard-killed（强杀外壳）
 */
export async function terminateProcessTree(rootPid: number, expectedExe: string | null, opts: ProcessTreeOptions = defaultOptions): Promise<'shell-exited' | 'hard-killed'> {
  const platform = opts.platform ?? process.platform;
  if (platform !== 'win32') {
    // 非 Windows：本应用不走引擎下载路径；直接对子进程发终止信号
    try {
      process.kill(rootPid, 'SIGTERM');
    } catch {
      // 已退出，忽略
    }
    return 'hard-killed';
  }

  try {
    const children = await opts.listChildren(rootPid);
    const root: TreeProcessInfo = { pid: rootPid, ppid: process.pid, name: 'unknown', exe: null };
    if (expectedExe !== null) {
      const worker = findByExe(root, children, expectedExe);
      if (worker) {
        await opts.killTree(worker.pid);
        if (await waitForExit(rootPid, opts)) return 'shell-exited';
      }
    }
  } catch {
    // 查询失败：直接走强杀回退
  }

  await opts.killTree(rootPid);
  await waitForExit(rootPid, opts);
  return 'hard-killed';
}

/**
 * 按「任务令牌」组织的取消执行器，供 VideoFetcher 使用：
 * - begin()：每个任务开始时登记（直接子进程 + 工作进程可执行路径），返回新令牌；
 * - cancelCurrent()：取消当前令牌的任务——先杀直接子进程，再异步执行整树终止兜底；
 *   无任务或重复取消时静默。
 * - isCancelled(token)：令牌级判定，旧任务的取消不会误伤下一个任务
 *   （替代「布尔标记 + setTimeout(0) 复位」的竞态写法）。
 */
export class TaskCancellation {
  private tokenSeq = 0;
  private currentToken: number | null = null;
  private currentRoot: number | null = null;
  private currentExe: string | null = null;
  private currentChild: ChildProcess | null = null;
  private cancelledTokens = new Set<number>();
  /** 令牌 → 取消回调（runTask 注册宽限定时器用） */
  private readonly cancelListeners = new Map<number, Array<() => void>>();
  private terminating: Promise<unknown> | null = null;

  constructor(private readonly opts: ProcessTreeOptions = defaultOptions) {}

  /** 任务开始时调用：登记子进程与工作进程路径，返回新令牌 */
  begin(child: ChildProcess, expectedExe: string | null): number {
    this.tokenSeq += 1;
    this.currentToken = this.tokenSeq;
    this.currentChild = child;
    this.currentRoot = child.pid ?? null;
    this.currentExe = expectedExe;
    return this.currentToken;
  }

  /** 任务结束时调用：释放登记（不影响取消判定） */
  end(token: number): void {
    this.cancelListeners.delete(token);
    if (this.currentToken === token) {
      this.currentToken = null;
      this.currentChild = null;
      this.currentRoot = null;
      this.currentExe = null;
    }
  }

  /** 令牌是否已被取消 */
  isCancelled(token: number): boolean {
    return this.cancelledTokens.has(token);
  }

  /**
   * 注册「令牌被取消」的回调（runTask 用它启动宽限定时器：close 迟迟不来时兜底结束任务）。
   * 令牌已被取消时立即触发。
   */
  onCancel(token: number, fn: () => void): void {
    const listeners = this.cancelListeners.get(token) ?? [];
    listeners.push(fn);
    this.cancelListeners.set(token, listeners);
    if (this.cancelledTokens.has(token)) {
      this.cancelListeners.delete(token);
      fn();
    }
  }

  /** 取消当前任务；无任务、重复取消时静默。终止动作在后台进行，调用方不等待。 */
  cancelCurrent(): void {
    const token = this.currentToken;
    if (token === null) return;
    this.cancelledTokens.add(token);
    // 先触发本任务的取消回调（runTask 启动宽限定时器）
    const listeners = this.cancelListeners.get(token) ?? [];
    this.cancelListeners.delete(token);
    for (const fn of listeners) fn();
    const child = this.currentChild;
    // 先对直接子进程发常规终止（覆盖「任务根本不是 yt-dlp 树」的场景）
    child?.kill();
    if (this.terminating || this.currentRoot === null) return;
    this.terminating = terminateProcessTree(this.currentRoot, this.currentExe, this.opts)
      .catch(() => undefined)
      .finally(() => {
        this.terminating = null;
      });
  }
}
