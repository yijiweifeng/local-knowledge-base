/**
 * SafeFs 单元测试：路径穿越防护、原子写、mtime 读取、进程内写锁、userData 推算。
 * 依据：设计 Part B 安全约定 + C3（原子写）。
 */
import { describe, it, expect, afterEach } from 'vitest';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  assertNoTraversal,
  toPosix,
  SafeFs,
  InvalidPathError,
  ConflictError,
  NotFoundError,
  ValidationError,
  CoreError,
  defaultUserDataDir
} from '../safe-fs';

const safeFs = new SafeFs();
const tempRoots: string[] = [];

async function tempDir(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'kb-safefs-'));
  tempRoots.push(dir);
  return dir;
}

afterEach(async () => {
  while (tempRoots.length > 0) {
    const dir = tempRoots.pop();
    if (dir) await rm(dir, { recursive: true, force: true }).catch(() => undefined);
  }
  delete process.env['KB_USER_DATA_DIR'];
});

describe('assertNoTraversal（路径穿越防护）', () => {
  it('放行正常相对路径', () => {
    expect(() => assertNoTraversal('notes/abc.md')).not.toThrow();
    expect(() => assertNoTraversal('media/images/a.png')).not.toThrow();
  });

  it('拒绝空路径', () => {
    expect(() => assertNoTraversal('')).toThrow(InvalidPathError);
  });

  it('拒绝 .. 穿越段', () => {
    expect(() => assertNoTraversal('../etc/passwd')).toThrow(InvalidPathError);
    expect(() => assertNoTraversal('notes/../../secret.md')).toThrow(InvalidPathError);
    expect(() => assertNoTraversal('notes\\..\\..\\secret.md')).toThrow(InvalidPathError);
  });

  it('拒绝绝对路径（POSIX 与 Windows 盘符）', () => {
    expect(() => assertNoTraversal('/etc/passwd')).toThrow(InvalidPathError);
    expect(() => assertNoTraversal('C:\\Windows\\system32')).toThrow(InvalidPathError);
  });

  it('拒绝非法字符（<>:"|?* 与控制字符）', () => {
    expect(() => assertNoTraversal('notes/we<ird>.md')).toThrow(InvalidPathError);
    expect(() => assertNoTraversal('notes/bad*name.md')).toThrow(InvalidPathError);
  });

  it('拒绝 Windows 保留设备名', () => {
    expect(() => assertNoTraversal('notes/con.md')).toThrow(InvalidPathError);
    expect(() => assertNoTraversal('notes/nul')).toThrow(InvalidPathError);
    expect(() => assertNoTraversal('notes/com1.txt')).toThrow(InvalidPathError);
  });

  it('错误码为 INVALID_PATH', () => {
    try {
      assertNoTraversal('../x');
      expect.unreachable();
    } catch (err) {
      expect(err).toBeInstanceOf(InvalidPathError);
      expect((err as CoreError).code).toBe('INVALID_PATH');
    }
  });
});

describe('toPosix', () => {
  it('反斜杠转正斜杠', () => {
    expect(toPosix('media\\images\\a.png')).toBe('media/images/a.png');
  });
});

describe('SafeFs.atomicWrite', () => {
  it('写文件并自动创建目录，内容正确', async () => {
    const dir = await tempDir();
    const file = join(dir, 'sub', 'dir', 'a.md');
    await safeFs.atomicWrite(file, '# 内容');
    expect(await readFile(file, 'utf8')).toBe('# 内容');
  });

  it('覆盖已有文件且不留 tmp 残留', async () => {
    const dir = await tempDir();
    const file = join(dir, 'a.md');
    await safeFs.atomicWrite(file, 'first');
    await safeFs.atomicWrite(file, 'second');
    expect(await readFile(file, 'utf8')).toBe('second');
    const entries = await readdir(dir);
    expect(entries.filter((n) => n.endsWith('.tmp'))).toEqual([]);
  });

  it('writeBufferAtomic 写二进制内容', async () => {
    const dir = await tempDir();
    const file = join(dir, 'b.bin');
    const buf = Buffer.from([0x89, 0x50, 0x4e, 0x47]);
    await safeFs.writeBufferAtomic(file, buf);
    const data = await readFile(file);
    expect([...data]).toEqual([...buf]);
  });
});

describe('SafeFs.readWithMtime', () => {
  it('返回内容与 mtimeMs', async () => {
    const dir = await tempDir();
    const file = join(dir, 'a.md');
    await safeFs.atomicWrite(file, 'hello');
    const { content, mtimeMs } = await safeFs.readWithMtime(file);
    expect(content).toBe('hello');
    expect(typeof mtimeMs).toBe('number');
    expect(mtimeMs).toBeGreaterThan(0);
  });
});

describe('SafeFs 进程内写锁', () => {
  it('同 key 第二次获取失败，释放后可再获取', async () => {
    expect(await safeFs.acquireLock('k1', 5_000)).toBe(true);
    expect(await safeFs.acquireLock('k1', 5_000)).toBe(false);
    safeFs.releaseLock('k1');
    expect(await safeFs.acquireLock('k1', 5_000)).toBe(true);
  });

  it('TTL 过期后锁自动可获取', async () => {
    const fs2 = new SafeFs();
    expect(await fs2.acquireLock('k2', 20)).toBe(true);
    expect(await fs2.acquireLock('k2', 20)).toBe(false);
    await new Promise((r) => setTimeout(r, 50));
    expect(await fs2.acquireLock('k2', 20)).toBe(true);
  });
});

describe('错误类型', () => {
  it('ConflictError 携带 CONFLICT 码与当前 mtime', () => {
    const err = new ConflictError('冲突', 123);
    expect(err.code).toBe('CONFLICT');
    expect(err.currentMtimeMs).toBe(123);
    expect(err).toBeInstanceOf(CoreError);
  });

  it('NotFoundError / ValidationError 错误码正确', () => {
    expect(new NotFoundError('x').code).toBe('NOT_FOUND');
    expect(new ValidationError('x').code).toBe('VALIDATION');
  });
});

describe('defaultUserDataDir', () => {
  it('KB_USER_DATA_DIR 环境变量优先', () => {
    process.env['KB_USER_DATA_DIR'] = join(tmpdir(), 'kb-override');
    expect(defaultUserDataDir()).toBe(join(tmpdir(), 'kb-override'));
  });

  it('默认返回应用名子目录', () => {
    const dir = defaultUserDataDir('some-app');
    expect(dir.endsWith('some-app')).toBe(true);
  });
});