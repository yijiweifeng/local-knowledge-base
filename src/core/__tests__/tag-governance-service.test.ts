/**
 * TagGovernanceService 集成测试（真实临时文件系统，createTestEnv 惯例；0.12.0 批次 5-1 C40，设计 1.11 测试表）：
 * computeNextTags 纯函数（替换保序/去重/无变化 null/trim 口径）；rename 转合并（OQ5）；
 * 空/同名校验；受影响笔记全中；单条失败 issues 不中断（中文原因）；乐观锁冲突路径；
 * 纯标签变更零快照断言（.kbmeta/history/ 零新增条目）；body/id/type/createdAt 字节级不变（除 tags）；
 * 单任务锁互斥；置顶/最近/prefs 与 siyuan-sync.json 零触碰；库内零新增目录。
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { promises as fsp } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { computeNextTags, TagGovernanceService } from '../tag-governance-service';
import { FrontmatterCodec } from '../frontmatter';
import { ValidationError } from '../safe-fs';
import { createTestEnv, type TestEnv } from './fixtures';
import type { Note } from '../../shared/types';

let env: TestEnv;
let svc: TagGovernanceService;
const codec = new FrontmatterCodec();

beforeEach(async () => {
  env = await createTestEnv();
  svc = env.tagGovernance;
});

afterEach(async () => {
  await env.cleanup();
});

/** 建测试笔记（指定标签集） */
async function makeNote(title: string, tags: string[], body = '正文内容'): Promise<Note> {
  return env.notes.create({
    meta: {
      id: randomUUID(),
      type: 'note',
      title,
      tags,
      createdAt: '2025-01-01T00:00:00.000Z',
      updatedAt: '2025-01-01T00:00:00.000Z'
    },
    body,
    relativePath: ''
  });
}

/** .kbmeta/history/<id>/ 下快照条目数（目录缺失 = 0） */
async function historyFileCount(noteId: string): Promise<number> {
  const dir = join(env.root, '.kbmeta', 'history', noteId);
  try {
    return (await fsp.readdir(dir)).length;
  } catch {
    return 0;
  }
}

describe('computeNextTags（新标签集纯函数，D4/UNCLEAR-8）', () => {
  it('source 原位替换为 target（保序）', () => {
    expect(computeNextTags(['a', 'b', 'c'], 'b', 'x')).toEqual(['a', 'x', 'c']);
    expect(computeNextTags(['中文', '工作笔记', '日报'], '工作笔记', '工作')).toEqual(['中文', '工作', '日报']);
  });

  it('笔记已含 target → 仅移除 source（去重——替换后 sanitizeTags 去重天然达成）', () => {
    expect(computeNextTags(['a', 'b', 'x'], 'b', 'x')).toEqual(['a', 'x']);
    expect(computeNextTags(['x', 'b'], 'b', 'x')).toEqual(['x']);
  });

  it('规范化后无变化 → null（source 不在标签集：并发已改/陈旧快照——调用方计 skip）', () => {
    expect(computeNextTags(['a', 'b'], 'z', 'x')).toBeNull();
    expect(computeNextTags([], 'a', 'x')).toBeNull();
  });

  it('trim/去空/去重口径沿用 sanitizeTags（不排序——UNCLEAR-8）', () => {
    // 带空白标签同样按 trim 后匹配替换；结果经 sanitizeTags 规范化
    expect(computeNextTags([' a ', 'b'], 'a', 'x')).toEqual(['x', 'b']);
    // 源标签重复出现：全部原位替换后去重
    expect(computeNextTags(['b', 'a', 'a'], 'a', 'x')).toEqual(['b', 'x']);
  });
});

describe('TagGovernanceService.rename / merge（fixtures 集成）', () => {
  it('受影响笔记全中：tags 含 source 者逐篇替换；不含者零触碰', async () => {
    const n1 = await makeNote('甲', ['工作笔记', '日报']);
    const n2 = await makeNote('乙', ['工作笔记']);
    const n3 = await makeNote('丙', ['生活']);
    const result = await svc.rename({ source: '工作笔记', target: '工作' });
    expect(result.successCount).toBe(2);
    expect(result.failCount).toBe(0);
    expect(result.issues).toEqual([]);
    expect((await env.notes.read(n1.meta.id)).meta.tags).toEqual(['工作', '日报']);
    expect((await env.notes.read(n2.meta.id)).meta.tags).toEqual(['工作']);
    // 不含 source 者字节级零触碰
    expect((await env.notes.read(n3.meta.id)).meta.tags).toEqual(['生活']);
  });

  it('rename 转合并（OQ5）：target 已存在于全量标签集 → 双标签笔记去重（仅移除 source）', async () => {
    await makeNote('甲', ['旧标签', '新标签']); // 双标签笔记
    await makeNote('乙', ['新标签']);
    await makeNote('丙', ['旧标签']);
    const result = await svc.rename({ source: '旧标签', target: '新标签' });
    expect(result.successCount).toBe(2); // 甲（去重）+ 丙（替换）
    const all = await env.notes.listAll();
    const jia = all.find((n) => n.meta.title === '甲')!;
    const bing = all.find((n) => n.meta.title === '丙')!;
    expect(jia.meta.tags).toEqual(['新标签']); // 已含 target → 仅移除 source
    expect(bing.meta.tags).toEqual(['新标签']);
  });

  it('merge 语义同构：源标签因无引用自然消失（TagService 枚举无空标签残留）', async () => {
    await makeNote('甲', ['旧标签']);
    await makeNote('乙', ['旧标签', '保留']);
    const result = await svc.merge({ source: '旧标签', target: '保留' });
    expect(result.successCount).toBe(2);
    const tags = await env.tags.listAll();
    expect(tags).not.toContain('旧标签');
    expect(tags).toContain('保留');
  });

  it('空/同名校验（core 防御层）：ValidationError 中文', async () => {
    await expect(svc.rename({ source: '  ', target: 'x' })).rejects.toThrow(ValidationError);
    await expect(svc.rename({ source: 'a', target: '' })).rejects.toThrow(/目标标签不能为空/);
    await expect(svc.rename({ source: 'a', target: ' a ' })).rejects.toThrow(/不能相同/);
    await expect(svc.merge({ source: '', target: 'x' })).rejects.toThrow(/源标签不能为空/);
  });

  it('纯标签变更零快照断言：治理前后 .kbmeta/history/ 零新增条目（historyHook 去重规则②天然达成）', async () => {
    const n1 = await makeNote('甲', ['工作笔记'], '# 正文\n不变的内容');
    const n2 = await makeNote('乙', ['工作笔记']);
    expect(await historyFileCount(n1.meta.id)).toBe(0);
    expect(await historyFileCount(n2.meta.id)).toBe(0);
    await svc.rename({ source: '工作笔记', target: '工作' });
    // 零快照噪音：body 未变 → 去重规则②跳过 → history 目录零新增
    expect(await historyFileCount(n1.meta.id)).toBe(0);
    expect(await historyFileCount(n2.meta.id)).toBe(0);
  });

  it('零侵入红线：body/id/type/createdAt 字节级不变（除 tags 与 updatedAt）', async () => {
    const n1 = await makeNote('甲', ['工作笔记'], '# 正文\n多行\n内容');
    const beforeRaw = await fsp.readFile(n1.absolutePath!, 'utf8');
    const before = codec.parseFull(beforeRaw);
    await svc.rename({ source: '工作笔记', target: '工作' });
    const afterRaw = await fsp.readFile(n1.absolutePath!, 'utf8');
    const after = codec.parseFull(afterRaw);
    expect(after.body).toBe(before.body); // 正文字节级不变
    expect(after.meta.id).toBe(before.meta.id);
    expect(after.meta.type).toBe(before.meta.type);
    expect(after.meta.createdAt).toBe(before.meta.createdAt);
    expect(after.meta.title).toBe(before.meta.title);
    expect(after.meta.tags).toEqual(['工作']); // 仅 tags 变更
    // updatedAt 更新为内容操作的合理语义（与既有 update 一致）
    expect(after.meta.updatedAt).not.toBe(before.meta.updatedAt);
  });

  it('单条失败 issues 不中断：乐观锁冲突（readWithMtime 后外部改动）计 fail 中文原因，其余篇继续', async () => {
    const n1 = await makeNote('甲', ['工作笔记']);
    const n2 = await makeNote('乙', ['工作笔记']);
    // 注入：首篇 readWithMtime 返回后模拟外部改动（内容追加 + utimes 强制 mtime 前进——
    // 规避文件系统时间戳粒度竞态，update 的乐观锁比对必失败 → ConflictError）
    const originalRead = env.notes.readWithMtime.bind(env.notes);
    let injected = false;
    env.notes.readWithMtime = async (id: string) => {
      const result = await originalRead(id);
      if (!injected && id === n1.meta.id) {
        injected = true;
        await fsp.appendFile(n1.absolutePath!, '\n<!-- 外部改动 -->');
        const future = new Date(Date.now() + 60_000);
        await fsp.utimes(n1.absolutePath!, future, future);
      }
      return result;
    };
    const result = await svc.rename({ source: '工作笔记', target: '工作' });
    expect(result.failCount).toBe(1);
    expect(result.successCount).toBe(1); // 单条失败不中断：乙篇照常完成
    expect(result.issues).toHaveLength(1);
    expect(result.issues[0].id).toBe(n1.meta.id);
    expect(result.issues[0].message).toContain('笔记已被其他进程修改'); // 简体中文原因（ConflictError 中文透传）
    // 成功篇标签已更新
    expect((await env.notes.read(n2.meta.id)).meta.tags).toEqual(['工作']);
  });

  it('单任务锁互斥：执行中再次发起 → ValidationError「已有标签治理任务进行中」；终态后恢复', async () => {
    await makeNote('甲', ['a']);
    const running = svc.rename({ source: 'a', target: 'b' });
    // busy 置位发生在首个 await 让出点之前（JS 单线程同步段）——立即二次发起必被拒
    await expect(svc.merge({ source: 'a', target: 'c' })).rejects.toThrow('已有标签治理任务进行中');
    await running;
    // 终态后锁释放：再次治理可执行（首轮已把 a → b，此处治理 b → d 验证真实执行）
    const again = await svc.rename({ source: 'b', target: 'd' });
    expect(again.successCount).toBe(1);
    const all = await env.notes.listAll();
    expect(all[0].meta.tags).toEqual(['d']);
  });

  it('置顶/最近（prefs.json）与 siyuan-sync.json 零触碰；库内零新增目录', async () => {
    await makeNote('甲', ['工作笔记']);
    const prefsBefore = await env.prefs.get();
    const syncFile = join(env.root, '.kbmeta', 'siyuan-sync.json');
    const syncBefore = await fsp.readFile(syncFile, 'utf8').catch(() => null);
    const metaBefore = (await fsp.readdir(join(env.root, '.kbmeta'))).sort();
    await svc.rename({ source: '工作笔记', target: '工作' });
    // prefs 零变更（置顶/最近不受影响）
    expect(await env.prefs.get()).toEqual(prefsBefore);
    // 同步记录文件零触碰
    const syncAfter = await fsp.readFile(syncFile, 'utf8').catch(() => null);
    expect(syncAfter).toBe(syncBefore);
    // .kbmeta 白名单零新增目录
    expect((await fsp.readdir(join(env.root, '.kbmeta'))).sort()).toEqual(metaBefore);
  });
});