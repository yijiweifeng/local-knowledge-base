/**
 * RenameRefsService 集成测试（真实临时文件系统，createTestEnv 惯例；0.13.0 批次 5-2 C43，
 * D1 设计 1.13.2 测试表）：空/同名校验 ValidationError；busy 锁互斥；受影响笔记全中改写；
 * 单条失败 issues 中文不中断；乐观锁冲突路径；replaced=0 计 skip；引用改写 body 有变 →
 * 自动快照合法触发断言（.kbmeta/history/ 新增条目）；非目标笔记字节 hash 不变；
 * 置顶/最近/prefs 零触碰；快照可还原性（历史面板还原语义的目录侧断言）。
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { promises as fsp } from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { RenameRefsService } from '../rename-refs-service';
import { ValidationError } from '../safe-fs';
import { createTestEnv, type TestEnv } from './fixtures';
import type { Note } from '../../shared/types';

let env: TestEnv;
let svc: RenameRefsService;

beforeEach(async () => {
  env = await createTestEnv();
  svc = env.renameRefs;
});

afterEach(async () => {
  await env.cleanup();
});

/** 构造并落盘测试笔记 */
async function makeNote(title: string, body: string): Promise<Note> {
  return env.notes.create({
    meta: { id: randomUUID(), type: 'note', title, tags: [], createdAt: '', updatedAt: '' },
    body,
    relativePath: ''
  });
}

/** 读取笔记文件绝对路径（冲突注入用） */
async function notePath(id: string): Promise<string> {
  const note = await env.notes.read(id);
  return note.absolutePath!;
}

/** sha256 文件字节（零侵入断言基准） */
async function sha256File(path: string): Promise<string> {
  return createHash('sha256').update(await fsp.readFile(path)).digest('hex');
}

describe('RenameRefsService.rewrite（0.13.0 批次 5-2 C43）', () => {
  it('空 ids → {0,0,[]}；oldTitle/newTitle trim 后空或相同 → ValidationError 中文', async () => {
    const empty = await svc.rewrite({ ids: [], oldTitle: '旧', newTitle: '新' });
    expect(empty).toEqual({ successCount: 0, failCount: 0, issues: [] });
    await expect(svc.rewrite({ ids: ['x'], oldTitle: '', newTitle: '新' })).rejects.toThrow(ValidationError);
    await expect(svc.rewrite({ ids: ['x'], oldTitle: '旧', newTitle: '   ' })).rejects.toThrow(ValidationError);
    await expect(svc.rewrite({ ids: ['x'], oldTitle: '旧', newTitle: ' 旧 ' })).rejects.toThrow(ValidationError);
  });

  it('busy 锁互斥：执行中再发起 → ValidationError「已有引用同步任务进行中」', async () => {
    const n1 = await makeNote('甲', '见 [[旧题]]');
    // 首篇 readWithMtime 挂起窗口内并发发起第二次 → busy 拒绝
    const originalRead = env.notes.readWithMtime.bind(env.notes);
    let gate: (() => void) | null = null;
    const gatePromise = new Promise<void>((resolve) => { gate = resolve; });
    env.notes.readWithMtime = async (id: string) => {
      const result = await originalRead(id);
      if (id === n1.meta.id) await gatePromise; // 暂停在锁内
      return result;
    };
    const first = svc.rewrite({ ids: [n1.meta.id], oldTitle: '旧题', newTitle: '新题' });
    await expect(svc.rewrite({ ids: [n1.meta.id], oldTitle: '旧题', newTitle: '新题2' }))
      .rejects.toThrow('已有引用同步任务进行中');
    gate!();
    env.notes.readWithMtime = originalRead;
    const result = await first;
    expect(result.successCount).toBe(1);
  });

  it('受影响笔记全中改写：`[[旧]]`/`[[旧|别名]]` → `[[新]]`，成功计数与 body 断言', async () => {
    const a = await makeNote('旧题', '见 [[旧题]] 与 [[旧题|别名]]');
    const b = await makeNote('他篇', '引用 [[旧题]] 一次');
    const result = await svc.rewrite({ ids: [a.meta.id, b.meta.id], oldTitle: '旧题', newTitle: '新题' });
    expect(result).toEqual({ successCount: 2, failCount: 0, issues: [] });
    const bodyA = (await env.notes.read(a.meta.id)).body;
    const bodyB = (await env.notes.read(b.meta.id)).body;
    expect(bodyA).toBe('见 [[新题]] 与 [[新题]]');
    expect(bodyB).toBe('引用 [[新题]] 一次');
  });

  it('replaced=0 计 skip 不计 fail（并发已改——陈旧快照防御）', async () => {
    const a = await makeNote('甲', '正文无引用');
    const result = await svc.rewrite({ ids: [a.meta.id], oldTitle: '旧题', newTitle: '新题' });
    expect(result).toEqual({ successCount: 0, failCount: 0, issues: [] });
    expect((await env.notes.read(a.meta.id)).body).toBe('正文无引用'); // body 原样（零写）
  });

  it('单条失败 issues 中文不中断：乐观锁冲突（readWithMtime 后外部改动）计 fail，其余篇继续', async () => {
    const n1 = await makeNote('甲', '见 [[旧题]]');
    const n2 = await makeNote('乙', '见 [[旧题]]');
    // 注入：首篇 readWithMtime 返回后模拟外部改动（内容追加 + utimes 强制 mtime 前进——
    // 乐观锁比对必失败 → ConflictError；tag-governance-service.test 同款手法）
    const originalRead = env.notes.readWithMtime.bind(env.notes);
    let injected = false;
    env.notes.readWithMtime = async (id: string) => {
      const result = await originalRead(id);
      if (!injected && id === n1.meta.id) {
        injected = true;
        await fsp.appendFile(await notePath(n1.meta.id), '\n<!-- 外部改动 -->');
        const future = new Date(Date.now() + 60_000);
        await fsp.utimes(await notePath(n1.meta.id), future, future);
      }
      return result;
    };
    try {
      const result = await svc.rewrite({ ids: [n1.meta.id, n2.meta.id], oldTitle: '旧题', newTitle: '新题' });
      expect(result.successCount).toBe(1); // 乙篇继续成功
      expect(result.failCount).toBe(1);
      expect(result.issues).toHaveLength(1);
      expect(result.issues[0].id).toBe(n1.meta.id);
      expect(result.issues[0].message.length).toBeGreaterThan(0); // 中文原因（ConflictError 信封既有）
      // 乙篇照常改写
      expect((await env.notes.read(n2.meta.id)).body).toBe('见 [[新题]]');
    } finally {
      env.notes.readWithMtime = originalRead;
    }
  });

  it('引用改写 body 有变 → 自动快照合法触发（.kbmeta/history/<id>/ 新增条目——D1 辨析，可还原性）', async () => {
    const a = await makeNote('旧题', '见 [[旧题]]');
    const historyDir = join(env.root, '.kbmeta', 'history', a.meta.id);
    const beforeCount = await (async () => {
      try { return (await fsp.readdir(historyDir)).length; } catch { return 0; }
    })();
    await svc.rewrite({ ids: [a.meta.id], oldTitle: '旧题', newTitle: '新题' });
    const afterCount = await (async () => {
      try { return (await fsp.readdir(historyDir)).length; } catch { return 0; }
    })();
    expect(afterCount).toBe(beforeCount + 1); // body 有变 → 去重规则②不命中 → 快照合法触发
  });

  it('零侵入：非目标笔记字节 hash 不变；目标笔记除 body 外 meta 不可变（id/type/createdAt）', async () => {
    const target = await makeNote('旧题', '见 [[旧题]]');
    const bystander = await makeNote('旁观者', '无关正文 [[别的]]');
    const bystanderPath = await notePath(bystander.meta.id);
    const hashBefore = await sha256File(bystanderPath);
    const metaBefore = (await env.notes.read(target.meta.id)).meta;
    await svc.rewrite({ ids: [target.meta.id], oldTitle: '旧题', newTitle: '新题' });
    expect(await sha256File(bystanderPath)).toBe(hashBefore); // 非目标笔记字节不变
    const metaAfter = (await env.notes.read(target.meta.id)).meta;
    expect(metaAfter.id).toBe(metaBefore.id);
    expect(metaAfter.type).toBe(metaBefore.type);
    expect(metaAfter.createdAt).toBe(metaBefore.createdAt);
  });

  it('置顶/最近/prefs 零触碰；库内零新增目录', async () => {
    const prefsPath = join(env.root, '.kbmeta', 'prefs.json');
    await env.prefs.load();
    const beforeExists = await fsp.readFile(prefsPath, 'utf8').catch(() => null);
    const dirsBefore = (await fsp.readdir(join(env.root, '.kbmeta'))).sort();
    const a = await makeNote('旧题', '见 [[旧题]]');
    await svc.rewrite({ ids: [a.meta.id], oldTitle: '旧题', newTitle: '新题' });
    const afterExists = await fsp.readFile(prefsPath, 'utf8').catch(() => null);
    expect(afterExists).toBe(beforeExists); // prefs 文件字节不变（零触碰）
    // 零新增目录口径：仅允许白名单 history/ 因快照合法触发而创建（D1——可还原性优先）；无未知新增
    const dirsAfter = (await fsp.readdir(join(env.root, '.kbmeta'))).sort();
    const added = dirsAfter.filter((d) => !dirsBefore.includes(d));
    expect(added).toEqual(['history']);
  });
});