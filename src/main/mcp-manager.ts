/**
 * McpManager：主进程内的 MCP 子进程生命周期管理。
 * - 打包环境：process.execPath + ELECTRON_RUN_AS_NODE=1 运行 extraResources/mcp/bin.js
 * - 开发环境：优先运行 esbuild 产物 dist-mcp/bin.js，缺失时回退 node + tsx 直跑 TS 源码
 * - http 传输模式下轮询 127.0.0.1:port 等待就绪后才返回状态
 */
import { app } from 'electron';
import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createConnection } from 'node:net';
import { resolve } from 'node:path';
import type { McpConfig, McpStatus } from '../shared/types';
import { buildMcpCommand } from './mcp-command';

/** 子进程启动/就绪等待上限 */
const START_TIMEOUT_MS = 8000;
/** 优雅停止等待上限（超时后强杀） */
const STOP_TIMEOUT_MS = 3000;
/** http 端口就绪轮询间隔 */
const PROBE_INTERVAL_MS = 150;

/** 启动上下文（延迟求值：kbRoot 可能在设置中变更后被重建） */
export interface McpSpawnContext {
  kbRoot: string;
  indexDir: string;
}

export class McpManager {
  /** 当前子进程（null = 未运行） */
  private child: ChildProcessWithoutNullStreams | null = null;
  /** 最近一次启动使用的配置（状态展示用） */
  private lastConfig: McpConfig | null = null;
  /** 子进程意外退出原因（stderr 末尾片段） */
  private exitReason = '';
  /** 启动串行化锁（避免并发 start 双重 spawn） */
  private starting: Promise<McpStatus> | null = null;

  constructor(private readonly contextProvider: () => McpSpawnContext) {}

  /** 当前是否运行中 */
  private get isRunning(): boolean {
    return this.child !== null && this.child.exitCode === null && !this.child.killed;
  }

  /**
   * 启动 MCP 子进程。重复调用时若已在运行则直接返回当前状态（幂等）。
   */
  async start(cfg: McpConfig): Promise<McpStatus> {
    if (this.isRunning) {
      return this.buildStatus();
    }
    if (this.starting) {
      return this.starting;
    }
    this.starting = this.doStart(cfg).finally(() => {
      this.starting = null;
    });
    return this.starting;
  }

  /**
   * 以指定配置重启子进程（知识库目录等启动参数变更后调用，让 MCP 跟随新目录）。
   * 未运行时等同 start。
   */
  async restart(cfg: McpConfig): Promise<McpStatus> {
    await this.stop();
    return this.start(cfg);
  }

  /** 实际 spawn 流程 */
  private async doStart(cfg: McpConfig): Promise<McpStatus> {
    const { kbRoot, indexDir } = this.contextProvider();
    if (!kbRoot) {
      throw new Error('知识库根目录为空，无法启动 MCP');
    }
    const { command, args, env } = this.buildCommand(kbRoot, indexDir, cfg);

    const child = spawn(command, args, {
      stdio: ['pipe', 'pipe', 'pipe'],
      env: { ...process.env, ...env },
      windowsHide: true
    });
    this.child = child;
    this.lastConfig = cfg;
    this.exitReason = '';

    // 记录子进程 stderr 末尾片段，便于失败诊断（状态栏 detail 展示）
    let stderrTail = '';
    child.stderr.setEncoding('utf8');
    child.stderr.on('data', (chunk: string) => {
      stderrTail = (stderrTail + chunk).slice(-400);
    });

    child.on('exit', (code, signal) => {
      if (this.child === child) {
        this.child = null;
        this.exitReason =
          code !== 0 || signal !== null
            ? `子进程退出(code=${code ?? 'null'}, signal=${signal ?? 'null'})${stderrTail ? `: ${stderrTail.trim()}` : ''}`
            : '';
      }
    });
    child.on('error', (err) => {
      if (this.child === child) {
        this.child = null;
        this.exitReason = `子进程启动失败: ${err.message}`;
      }
    });

    // http 模式需等待端口真正可连接（stdio 模式 spawn 成功即视为就绪）
    if (cfg.transport === 'http') {
      const ok = await this.waitForPort(cfg.port, START_TIMEOUT_MS);
      if (!ok && !this.isRunning) {
        throw new Error(`MCP 服务未在 ${START_TIMEOUT_MS / 1000}s 内监听 127.0.0.1:${cfg.port}${this.exitReason ? `（${this.exitReason}）` : ''}`);
      }
    }
    return this.buildStatus();
  }

  /** 组装子进程命令行（区分打包/开发环境；参数取本次要启动的配置） */
  private buildCommand(
    kbRoot: string,
    indexDir: string,
    cfg: McpConfig
  ): { command: string; args: string[]; env: Record<string, string> } {
    return buildMcpCommand(
      {
        isPackaged: app.isPackaged,
        execPath: process.execPath,
        resourcesPath: process.resourcesPath,
        // 开发环境：项目根目录向上定位（out/main/ → 项目根）
        projectRoot: resolve(__dirname, '..', '..'),
        exists: existsSync
      },
      kbRoot,
      indexDir,
      cfg
    );
  }

  /** 轮询 TCP 端口直至可连接或超时 */
  private waitForPort(port: number, timeoutMs: number): Promise<boolean> {
    const deadline = Date.now() + timeoutMs;
    return new Promise<boolean>((resolvePromise) => {
      const attempt = (): void => {
        const socket = createConnection({ host: '127.0.0.1', port });
        const finish = (ok: boolean): void => {
          socket.destroy();
          if (ok || Date.now() >= deadline) {
            resolvePromise(ok);
          } else {
            setTimeout(attempt, PROBE_INTERVAL_MS);
          }
        };
        socket.once('connect', () => finish(true));
        socket.once('error', () => finish(false));
      };
      attempt();
    });
  }

  /**
   * 优雅停止：先杀进程并等待退出，超时则 SIGKILL 兜底。
   * 未运行时直接返回（幂等）。
   */
  async stop(): Promise<void> {
    const child = this.child;
    if (!child) return;
    this.child = null;
    child.kill('SIGTERM');
    await new Promise<void>((resolvePromise) => {
      let settled = false;
      const done = (): void => {
        if (!settled) {
          settled = true;
          resolvePromise();
        }
      };
      child.once('exit', done);
      setTimeout(() => {
        if (!settled) {
          child.kill('SIGKILL');
          done();
        }
      }, STOP_TIMEOUT_MS);
    });
  }

  /**
   * 立即回收子进程（app before-quit 场景）：同步 kill，不等待退出，
   * 避免退出流程被子进程挂起阻塞。
   */
  stopImmediate(): void {
    const child = this.child;
    if (!child) return;
    this.child = null;
    try {
      child.stdin.end();
    } catch {
      // stdin 已关闭时忽略
    }
    try {
      child.kill('SIGKILL');
    } catch {
      // 进程已退出时忽略
    }
  }

  /** 当前运行状态（状态栏 / 设置页展示） */
  async status(): Promise<McpStatus> {
    return this.buildStatus();
  }

  /** 同步组装状态对象 */
  private buildStatus(): McpStatus {
    const running = this.isRunning;
    const transport = this.lastConfig?.transport ?? 'stdio';
    return {
      running,
      transport,
      port: transport === 'http' ? this.lastConfig?.port : undefined,
      pid: running && this.child ? this.child.pid : undefined,
      detail: running ? undefined : this.exitReason || undefined
    };
  }
}