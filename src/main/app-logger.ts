/**
 * CR-05 主进程日志模块（expert-team-27 it3 v0.39.0）：零依赖落盘（node:fs/node:path）
 * + 大小轮转。决策登记（it3 #4）：轮转策略 = 大小阈值 1MB + 保留 4 代轮转件
 * （app.log 当前 + app.log.1~.4 共 5 文件封顶）——简单场景功能等价 electron-log
 * （DECISION-LOG #1 零依赖自建裁定承接）。
 *
 * best-effort 纪律：写失败/轮转失败静默吞错——日志永不崩溃应用（主进程可用性优先）；
 * 轮转判定纯函数 needsRotation/rotationPlan 单测可注入（真目录回环沿 config-store.test
 * 先例——mkdtempSync 真实临时目录）。
 *
 * 消费面（CR-05 在册）：主进程启动/崩溃钩子（uncaughtException/unhandledRejection/
 * render-process-gone/child-process-gone）+ 渲染层报错通道 kb:reportError（ipc-handlers
 * 经 AppContext.logger 注入消费）——三处均经本模块统一落盘 userData/logs/。
 */
import { appendFileSync, existsSync, mkdirSync, renameSync, statSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';

/** 日志目录名（userData/logs——与 kb/index/engines 同族应用数据子目录） */
export const LOG_DIR_NAME = 'logs';
/** 当前日志文件名 */
export const LOG_FILE_NAME = 'app.log';
/** 大小阈值（字节）：当前文件 ≥ 阈值触发轮转 */
export const LOG_MAX_BYTES = 1024 * 1024;
/** 保留轮转代数（.1~.4；连同当前文件共 5 文件封顶——决策 #4 登记） */
export const LOG_KEEP_GENERATIONS = 4;
/** 消息/堆栈截断上限（日志膨胀防御——上报面载荷截断后落盘） */
export const LOG_MESSAGE_MAX_CHARS = 1000;
export const LOG_STACK_MAX_CHARS = 4000;

/** 日志级别（三档——info 启动面 / warn 子进程退出面 / error 崩溃与上报面） */
export type LogLevel = 'INFO' | 'WARN' | 'ERROR';

/** 日志器接口（main/index.ts 模块级引用 + ipc-handlers AppContext 注入消费） */
export interface AppLogger {
  info(scope: string, message: string): void;
  warn(scope: string, message: string): void;
  error(scope: string, message: string, extra?: string): void;
}

/**
 * 纯函数：轮转判定（当前文件字节数 ≥ 阈值即轮转；node 零 IO 可单测）。
 * @param sizeBytes 当前日志文件字节数（缺失文件调用侧视为 0 不轮转）
 * @param maxBytes 阈值（缺省 LOG_MAX_BYTES——单测注入小值回环轮转链）
 */
export function needsRotation(sizeBytes: number, maxBytes: number = LOG_MAX_BYTES): boolean {
  return sizeBytes >= maxBytes;
}

/**
 * 纯函数：轮转改名序列（旧→新序，防改名碰撞——最老代先让位）：
 * .{g-1}→.{g}（g 自 generations-1 递减至 1）+ 当前→.1；最老代 .{generations}
 * 由调用侧先行删除（不在序列内——删除与改名分步诚实登记）。
 */
export function rotationPlan(fileName: string = LOG_FILE_NAME, generations: number = LOG_KEEP_GENERATIONS): Array<{ from: string; to: string }> {
  const plan: Array<{ from: string; to: string }> = [];
  for (let g = generations - 1; g >= 1; g--) {
    plan.push({ from: `${fileName}.${g}`, to: `${fileName}.${g + 1}` });
  }
  plan.push({ from: fileName, to: `${fileName}.1` });
  return plan;
}

/** 创建日志器（userDataDir 注入——真目录/临时目录皆可测；best-effort 全链吞错） */
export function createAppLogger(
  userDataDir: string,
  options?: { maxBytes?: number; generations?: number; fileName?: string }
): AppLogger {
  const maxBytes = options?.maxBytes ?? LOG_MAX_BYTES;
  const generations = options?.generations ?? LOG_KEEP_GENERATIONS;
  const fileName = options?.fileName ?? LOG_FILE_NAME;
  const dir = join(userDataDir, LOG_DIR_NAME);
  const file = join(dir, fileName);

  function write(level: LogLevel, scope: string, message: string, extra?: string): void {
    try {
      if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
      // 轮转：当前文件 ≥ 阈值 → 删最老代 → 序列改名（旧→新序零碰撞）→ 新当前文件从空白起
      let size = 0;
      try {
        size = statSync(file).size;
      } catch {
        size = 0; // 文件缺失 = 首写零轮转
      }
      if (needsRotation(size, maxBytes)) {
        const oldest = join(dir, `${fileName}.${generations}`);
        try {
          if (existsSync(oldest)) unlinkSync(oldest);
        } catch {
          /* best-effort */
        }
        for (const { from, to } of rotationPlan(fileName, generations)) {
          const fromPath = join(dir, from);
          try {
            if (existsSync(fromPath)) renameSync(fromPath, join(dir, to));
          } catch {
            /* best-effort——单步失败不阻断后续 */
          }
        }
      }
      const line = `[${new Date().toISOString()}] [${level}] [${scope}] ${message.slice(0, LOG_MESSAGE_MAX_CHARS)}${extra !== undefined && extra.length > 0 ? `\n${extra.slice(0, LOG_STACK_MAX_CHARS)}` : ''}\n`;
      appendFileSync(file, line, 'utf8');
    } catch {
      // best-effort 纪律：日志写失败静默——永不崩溃应用
    }
  }

  return {
    info: (scope, message) => write('INFO', scope, message),
    warn: (scope, message) => write('WARN', scope, message),
    error: (scope, message, extra) => write('ERROR', scope, message, extra)
  };
}