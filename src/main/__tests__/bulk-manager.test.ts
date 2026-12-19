/**
 * BulkManager 测试（设计 1.11 测试表 + T02 完成判定 4）：
 * 单任务约束、start 立即返回、进度推送序列（running×N → 终态附 result）、
 * cancel 未知 runId 空操作、dispose 取消进行中、载荷校验、四类操作经管理器直调走通。
 * 全部在 createTestEnv 临时知识库上执行，不触碰真实数据目录。
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { promises as fsp } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { BulkProgress } from '../../shared/types';
import type { BulkStartPayload } from '../../shared/ipc';
import { createTestEnv, type TestEnv } from '../../core/__tests__/fixtures';
import { NoteService } from '../../core/note-service';
import { SafeFs } from '../../core/safe-fs';
import { BulkManager } from '../bulk-manager';

/** 删除可延迟的 NoteService 子类：为「执行中再发起」与取消场景制造确定性的时间窗 */
class SlowDeleteNoteService extends NoteService {
  public delayMs = 30;
  async delete(id: string): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, this.delayMs));
    return super.delete(id);
  }
}

interface Harness {
  env: TestEnv;
  manager: BulkManager;
  progress: BulkProgress[];
  exportDir: string;
  /** 替换默认 notes 服务（慢删除场景） */
  useSlowNotes(): SlowDeleteNoteService;
}

let h: Harness;

async function createNote(title: string, body = ''): Promise<string> {
  const note = await h.env.notes.create({
    meta: { id: '', type: 'note', title, tags: [], createdAt: '', updatedAt: '' },
    body,
    relativePath: '',
    absolutePath: undefined
  });
  return note.meta.id;
}

beforeEach(async () => {
  const env = await createTestEnv();
  const exportDir = await mkdtemp(join(tmpdir(), 'kb-bulk-mgr-'));
  const progress: BulkProgress[] = [];
  let notesRef: NoteService = env.notes;
  const manager = new BulkManager({
    // services 按引用读取字段：useSlowNotes 原地替换 notesRef 即可生效
    get services() {
      return { vault: env.vault, notes: notesRef };
    },
    pushProgress: (p: BulkProgress): void => {
      progress.push(p);
    }
  });
  h = {
    env,
    manager,
    progress,
    exportDir,
    useSlowNotes: (): SlowDeleteNoteService => {
      const slow = new SlowDeleteNoteService(env.vault, new SafeFs());
      notesRef = slow;
      return slow;
    }
  };
});

afterEach(async () => {
  h.manager.dispose();
  await rm(h.exportDir, { recursive: true, force: true, maxRetries: 3 }).catch(() => undefined);
  await h.env.cleanup();
});

/** 等待终态推送出现（轮询 progress 数组；超时抛错防挂死） */
async function waitForTerminal(timeoutMs = 5000): Promise<BulkProgress> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const last = h.progress[h.progress.length - 1];
    if (last !== undefined && last.state !== 'running') return last;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error('等待批量任务终态超时');
}

function trashPayload(ids: string[]): BulkStartPayload {
  return { operation: 'trash', ids };
}

describe('BulkManager 单任务约束与立即返回', () => {
  it('执行中再 start 返回校验错误「已有批量操作正在进行」', async () => {
    h.useSlowNotes().delayMs = 40;
    const id = await createNote('单任务笔记');
    const first = h.manager.start(trashPayload([id])); // 不 await：让第一个任务在途
    await expect(h.manager.start(trashPayload([id]))).rejects.toThrow('已有批量操作正在进行');
    await first;
    await waitForTerminal();
  });

  it('start 立即返回 runId+total（不等执行完成）', async () => {
    h.useSlowNotes().delayMs = 60;
    const ids = [await createNote('快返一'), await createNote('快返二'), await createNote('快返三')];
    const started = Date.now();
    const result = await h.manager.start(trashPayload(ids));
    const elapsed = Date.now() - started;
    expect(result.runId).toMatch(/^[0-9a-f-]{36}$/i);
    expect(result.total).toBe(3);
    // start 未被 3×60ms 的串行执行阻塞
    expect(elapsed).toBeLessThan(50);
    // 此刻尚无任何条目完成（progress 为空或至多第一条在途）
    await waitForTerminal();
    expect(h.progress.filter((p) => p.state === 'running')).toHaveLength(3);
  });

  it('终态后单任务占用释放，可再次发起', async () => {
    const id = await createNote('连续任务');
    await h.manager.start(trashPayload([id]));
    const terminal = await waitForTerminal();
    expect(terminal.state).toBe('completed');
    const id2 = await createNote('连续任务二');
    const result = await h.manager.start(trashPayload([id2]));
    expect(result.total).toBe(1);
    await waitForTerminal();
  });
});

describe('BulkManager 进度推送序列', () => {
  it('running×N → 终态附 result（计数与文件事实一致）', async () => {
    const ids = [await createNote('进度一'), await createNote('进度二'), await createNote('进度三')];
    await h.manager.start(trashPayload(ids));
    const terminal = await waitForTerminal();
    const running = h.progress.filter((p) => p.state === 'running');
    expect(running).toHaveLength(3);
    expect(running.map((p) => p.current)).toEqual([1, 2, 3]);
    for (const p of running) {
      expect(p.total).toBe(3);
      expect(p.state).toBe('running');
      expect(p.result).toBeUndefined();
    }
    expect(terminal.state).toBe('completed');
    expect(terminal.current).toBe(3);
    expect(terminal.result).toBeDefined();
    expect(terminal.result?.operation).toBe('trash');
    expect(terminal.result?.successCount).toBe(3);
    expect(terminal.result?.failCount).toBe(0);
    expect(terminal.message).toContain('已移入回收站 3 条');
    // 文件事实：3 条全部入回收站
    expect(await h.env.vault.listTrashFiles()).toHaveLength(3);
  });

  it('逐条失败计入 result.issues（中文原因），整体仍为 completed', async () => {
    const ok = await createNote('成功条目');
    const ghost = '00000000-0000-4000-8000-000000000000'; // 合法形态但不存在
    await h.manager.start(trashPayload([ok, ghost]));
    const terminal = await waitForTerminal();
    expect(terminal.state).toBe('completed');
    expect(terminal.result?.successCount).toBe(1);
    expect(terminal.result?.failCount).toBe(1);
    expect(terminal.result?.issues[0].id).toBe(ghost);
    expect(terminal.result?.issues[0].message).toContain('笔记不存在');
  });
});

describe('BulkManager 取消与 dispose', () => {
  it('cancel 后终态 cancelled：已完成部分保留、剩余未动', async () => {
    h.useSlowNotes().delayMs = 30;
    const ids: string[] = [];
    for (let i = 0; i < 5; i += 1) ids.push(await createNote(`取消笔记 ${i}`));
    await h.manager.start(trashPayload(ids));
    // 等到至少 2 条完成后取消（取消在条目边界生效，窗口内 doneCount ∈ {2,3}）
    const deadline = Date.now() + 5000;
    while (h.progress.filter((p) => p.state === 'running').length < 2 && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    const runId = h.progress[0].runId;
    await h.manager.cancel(runId);
    const terminal = await waitForTerminal();
    expect(terminal.state).toBe('cancelled');
    const done = terminal.result ? terminal.result.successCount + terminal.result.skipCount + terminal.result.failCount : 0;
    expect(done).toBeGreaterThanOrEqual(2);
    expect(done).toBeLessThanOrEqual(3);
    expect(terminal.message).toContain('已取消');
    // 文件事实与计数一致：已完成的入回收站，剩余的留在 notes/
    expect(await h.env.vault.listTrashFiles()).toHaveLength(done);
    expect(await h.env.vault.listNoteFiles()).toHaveLength(5 - done);
  });

  it('cancel 对未知 runId / 空闲状态为空操作（不抛错）', async () => {
    await expect(h.manager.cancel('不存在的-runId')).resolves.toBeUndefined();
    const id = await createNote('普通笔记');
    await h.manager.start(trashPayload([id]));
    await waitForTerminal();
    // 终态后再取消旧 runId：仍为空操作
    await expect(h.manager.cancel('另一个-runId')).resolves.toBeUndefined();
  });

  it('dispose 取消进行中任务（before-quit 语义）', async () => {
    h.useSlowNotes().delayMs = 40;
    const ids: string[] = [];
    for (let i = 0; i < 4; i += 1) ids.push(await createNote(`退出笔记 ${i}`));
    await h.manager.start(trashPayload(ids));
    h.manager.dispose();
    const terminal = await waitForTerminal();
    expect(terminal.state).toBe('cancelled');
    // dispose 后占用已释放：可立即发起新任务
    const id2 = await createNote('退出后笔记');
    const result = await h.manager.start(trashPayload([id2]));
    expect(result.total).toBe(1);
    await waitForTerminal();
  });
});

describe('BulkManager 载荷校验', () => {
  it('ids 为空 → 校验错误', async () => {
    await expect(h.manager.start({ operation: 'trash', ids: [] })).rejects.toThrow('请至少选择一条要操作的笔记');
  });

  it('操作类型非法 → 校验错误', async () => {
    await expect(
      h.manager.start({ operation: '未知操作' as unknown as BulkStartPayload['operation'], ids: ['x'] })
    ).rejects.toThrow('不支持的批量操作类型');
  });

  it('导出缺目录 → 校验错误', async () => {
    const id = await createNote('导出笔记');
    await expect(h.manager.start({ operation: 'export', ids: [id], dir: '' })).rejects.toThrow('请先选择导出目录');
  });

  it('打标缺标签 / 模式非法 → 校验错误', async () => {
    const id = await createNote('打标笔记');
    await expect(
      h.manager.start({ operation: 'tag', ids: [id], tags: ['  '], tagMode: 'add' })
    ).rejects.toThrow('请至少填写或选择一个标签');
    await expect(
      h.manager.start({ operation: 'tag', ids: [id], tags: ['工作'] })
    ).rejects.toThrow('打标模式无效');
  });

  it('校验失败不占用单任务名额（随后可正常发起）', async () => {
    await expect(h.manager.start({ operation: 'trash', ids: [] })).rejects.toThrow();
    const id = await createNote('校验后笔记');
    const result = await h.manager.start(trashPayload([id]));
    expect(result.total).toBe(1);
    await waitForTerminal();
  });

  it('tag 省略 tags 字段 → 校验错误（IPC 载荷不可信，缺省即非法）', async () => {
    const id = await createNote('打标笔记');
    await expect(
      h.manager.start({ operation: 'tag', ids: [id], tagMode: 'add' })
    ).rejects.toThrow('请至少填写或选择一个标签');
  });

  it('export dir 纯空白 → 校验错误；operation 缺省 → 不支持的操作类型', async () => {
    const id = await createNote('导出笔记');
    await expect(
      h.manager.start({ operation: 'export', ids: [id], dir: '   ' })
    ).rejects.toThrow('请先选择导出目录');
    await expect(
      h.manager.start({ operation: undefined as unknown as BulkStartPayload['operation'], ids: [id] })
    ).rejects.toThrow('不支持的批量操作类型');
  });
});

describe('BulkManager 四类操作全链路（临时库直调模拟 IPC）', () => {
  it('trash：移入回收站', async () => {
    const id = await createNote('trash 目标');
    await h.manager.start(trashPayload([id]));
    const terminal = await waitForTerminal();
    expect(terminal.state).toBe('completed');
    expect(terminal.result?.successCount).toBe(1);
    expect(await h.env.vault.listTrashFiles()).toHaveLength(1);
    expect(await h.env.vault.listNoteFiles()).toHaveLength(0);
  });

  it('tag：添加标签落盘', async () => {
    const id = await createNote('打标目标');
    await h.manager.start({ operation: 'tag', ids: [id], tags: [' 工作 ', '归档'], tagMode: 'add' });
    const terminal = await waitForTerminal();
    expect(terminal.state).toBe('completed');
    expect(terminal.result?.successCount).toBe(1);
    const note = await h.env.notes.read(id);
    expect(note.meta.tags).toEqual(['工作', '归档']);
  });

  it('restore：回收站笔记还原', async () => {
    const id = await createNote('还原目标');
    await h.env.notes.delete(id);
    await h.manager.start({ operation: 'restore', ids: [id] });
    const terminal = await waitForTerminal();
    expect(terminal.state).toBe('completed');
    expect(terminal.result?.successCount).toBe(1);
    expect(await h.env.vault.listNoteFiles()).toHaveLength(1);
  });

  it('export：导出 md 与媒体到指定目录', async () => {
    const mediaRel = 'media/images/mgr.png';
    const mediaAbs = join(h.env.root, ...mediaRel.split('/'));
    await fsp.mkdir(join(mediaAbs, '..'), { recursive: true });
    await fsp.writeFile(mediaAbs, 'mgr-png', 'utf8');
    const id = await createNote('导出目标', `![图](${mediaRel})`);
    await h.manager.start({
      operation: 'export',
      ids: [id],
      dir: h.exportDir,
      includeMedia: true
    });
    const terminal = await waitForTerminal();
    expect(terminal.state).toBe('completed');
    expect(terminal.result?.successCount).toBe(1);
    expect(terminal.result?.exportDir).toBe(h.exportDir);
    expect(terminal.result?.mediaCopied).toBe(1);
    expect(await fsp.readFile(join(h.exportDir, '导出目标.md'), 'utf8')).toContain(`![图](${mediaRel})`);
    expect(await fsp.readFile(mediaAbs.replace(join(h.env.root, 'media'), join(h.exportDir, 'media')), 'utf8')).toBe('mgr-png');
  });

  it('export 关闭媒体：引用保持原样', async () => {
    const id = await createNote('无媒体导出', '![图](./media/images/x.png)');
    await h.manager.start({
      operation: 'export',
      ids: [id],
      dir: h.exportDir,
      includeMedia: false
    });
    const terminal = await waitForTerminal();
    expect(terminal.state).toBe('completed');
    expect(terminal.message).toContain('未导出媒体，引用保持原样');
    const content = await fsp.readFile(join(h.exportDir, '无媒体导出.md'), 'utf8');
    expect(content).toContain('./media/images/x.png');
  });

  it('export 省略 includeMedia → 默认开启，媒体照常复制（设计 1.6 默认值）', async () => {
    const mediaRel = 'media/images/default-on.png';
    const mediaAbs = join(h.env.root, ...mediaRel.split('/'));
    await fsp.mkdir(join(mediaAbs, '..'), { recursive: true });
    await fsp.writeFile(mediaAbs, 'default-on-png', 'utf8');
    const id = await createNote('默认媒体笔记', `![图](${mediaRel})`);
    // 载荷不带 includeMedia 字段
    await h.manager.start({ operation: 'export', ids: [id], dir: h.exportDir });
    const terminal = await waitForTerminal();
    expect(terminal.state).toBe('completed');
    expect(terminal.result?.mediaCopied).toBe(1);
    expect(await fsp.readFile(join(h.exportDir, 'media', 'images', 'default-on.png'), 'utf8')).toBe('default-on-png');
    const content = await fsp.readFile(join(h.exportDir, '默认媒体笔记.md'), 'utf8');
    expect(content).toContain(`![图](${mediaRel})`);
  });
});

describe('BulkManager.trashCounts（回收站计数委托）', () => {
  it('笔记数与媒体数（含子目录、跳过 .tmp）', async () => {
    const id = await createNote('计数目标');
    await h.env.notes.delete(id);
    await fsp.writeFile(join(h.env.vault.trashMediaDir(), 'o1.png'), 'x');
    await fsp.mkdir(join(h.env.vault.trashMediaDir(), 'sub'), { recursive: true });
    await fsp.writeFile(join(h.env.vault.trashMediaDir(), 'sub', 'o2.png'), 'x');
    await fsp.writeFile(join(h.env.vault.trashMediaDir(), 'skip.tmp'), 'x');
    const counts = await h.manager.trashCounts();
    expect(counts.noteCount).toBe(1);
    expect(counts.mediaCount).toBe(2);
  });

  it('空回收站 → 0/0', async () => {
    expect(await h.manager.trashCounts()).toEqual({ noteCount: 0, mediaCount: 0 });
  });
});