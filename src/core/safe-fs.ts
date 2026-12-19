/**
 * 安全文件系统工具：原子写（tmp + rename）、路径穿越防护、进程内写锁、
 * 核心错误类型，以及跨进程共享的应用数据目录推算（供独立 MCP 进程使用）。
 * 纯 Node 实现，无 Electron 依赖。
 */
import { promises as fsp } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { APP_NAME } from '../shared/constants';

/** 核心错误码（与 IPC 错误码对齐） */
export type CoreErrorCode = 'CONFLICT' | 'INVALID_PATH' | 'NOT_FOUND' | 'VALIDATION' | 'INTERNAL';

/** 核心层错误基类：携带错误码，供 IPC / MCP 层映射 */
export class CoreError extends Error {
  constructor(
    message: string,
    public readonly code: CoreErrorCode
  ) {
    super(message);
    this.name = new.target.name;
  }
}

/** 并发写冲突：baseMtimeMs 与磁盘当前 mtime 不一致（设计假设 4：提示而非自动合并） */
export class ConflictError extends CoreError {
  constructor(
    message: string,
    /** 磁盘上当前文件的 mtime，UI 可据此提供「重新加载」 */
    public readonly currentMtimeMs: number
  ) {
    super(message, 'CONFLICT');
  }
}

/** 路径非法 / 穿越尝试 */
export class InvalidPathError extends CoreError {
  constructor(message: string) {
    super(message, 'INVALID_PATH');
  }
}

/** 目标不存在 */
export class NotFoundError extends CoreError {
  constructor(message: string) {
    super(message, 'NOT_FOUND');
  }
}

/** 入参 / 数据校验失败 */
export class ValidationError extends CoreError {
  constructor(message: string) {
    super(message, 'VALIDATION');
  }
}

/** Windows 保留设备名（不允许作为文件名首段） */
const RESERVED_NAME_RE = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i;

/** 文件名字符黑名单（Windows 非法字符 + 控制字符 + 空字节） */
const ILLEGAL_CHARS_RE = /[\x00-\x1f<>:"|?*]/;

/**
 * 断言相对路径安全：拒绝空路径、绝对路径、`..` 穿越、非法字符、Windows 保留名。
 * 所有外部/Agent 传入的路径必须先过本函数（设计 Part B 安全约定）。
 */
export function assertNoTraversal(rel: string): void {
  if (typeof rel !== 'string' || rel.length === 0) {
    throw new InvalidPathError('路径不能为空');
  }
  if (rel.includes('\0') || ILLEGAL_CHARS_RE.test(rel)) {
    throw new InvalidPathError(`路径包含非法字符: ${rel}`);
  }
  const normalized = rel.replace(/\\/g, '/');
  if (normalized.startsWith('/') || /^[a-zA-Z]:/.test(normalized)) {
    throw new InvalidPathError(`不允许绝对路径: ${rel}`);
  }
  const segments = normalized.split('/');
  for (const seg of segments) {
    if (seg === '..') {
      throw new InvalidPathError(`路径穿越被拒绝: ${rel}`);
    }
    if (seg === '.' || seg === '') {
      continue;
    }
    if (RESERVED_NAME_RE.test(seg)) {
      throw new InvalidPathError(`保留设备名被拒绝: ${seg}`);
    }
  }
}

/** 转为 POSIX 风格路径（媒体引用统一 POSIX，设计 C5） */
export function toPosix(p: string): string {
  return p.split('\\').join('/');
}

/** 文件系统安全工具集 */
export class SafeFs {
  /** 进程内写锁表：key → 过期时间戳（跨进程一致性由 mtime 乐观锁负责） */
  private locks = new Map<string, number>();

  /**
   * 原子写文本文件：先写同目录 *.tmp，再 rename 覆盖（设计 C3）。
   * 目录不存在时自动创建。
   */
  async atomicWrite(file: string, data: string): Promise<void> {
    await this.writeBufferAtomic(file, Buffer.from(data, 'utf8'));
  }

  /** 原子写二进制文件（图片/视频落盘同样走 tmp + rename） */
  async writeBufferAtomic(file: string, data: Buffer | Uint8Array): Promise<void> {
    await fsp.mkdir(dirname(file), { recursive: true });
    const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
    try {
      await fsp.writeFile(tmp, data);
      await fsp.rename(tmp, file);
    } catch (err) {
      await fsp.rm(tmp, { force: true }).catch(() => undefined);
      throw err;
    }
  }

  /** 读取文件内容与 mtime（乐观锁基准） */
  async readWithMtime(file: string): Promise<{ content: string; mtimeMs: number }> {
    const [content, stat] = await Promise.all([fsp.readFile(file, 'utf8'), fsp.stat(file)]);
    return { content, mtimeMs: stat.mtimeMs };
  }

  /**
   * 尝试获取进程内写锁（TTL 自动过期，防止死锁）。
   * @returns true=获取成功；false=锁被占用
   */
  async acquireLock(key: string, ttlMs: number): Promise<boolean> {
    const now = Date.now();
    const expireAt = this.locks.get(key);
    if (expireAt !== undefined && expireAt > now) {
      return false;
    }
    this.locks.set(key, now + ttlMs);
    return true;
  }

  /** 释放写锁 */
  releaseLock(key: string): void {
    this.locks.delete(key);
  }
}

/**
 * 推算 Electron 默认 userData 目录（不依赖 Electron，供独立 MCP 进程共享索引）。
 * 与 Electron app.getPath('userData') 规则一致：<平台配置目录>/<appName>。
 * 可用环境变量 KB_USER_DATA_DIR 覆盖（测试/特殊部署）。
 */
export function defaultUserDataDir(appName: string = APP_NAME): string {
  const override = process.env['KB_USER_DATA_DIR'];
  if (override && override.length > 0) {
    return override;
  }
  switch (process.platform) {
    case 'win32':
      return join(process.env['APPDATA'] ?? join(homedir(), 'AppData', 'Roaming'), appName);
    case 'darwin':
      return join(homedir(), 'Library', 'Application Support', appName);
    default:
      return join(process.env['XDG_CONFIG_HOME'] ?? join(homedir(), '.config'), appName);
  }
}