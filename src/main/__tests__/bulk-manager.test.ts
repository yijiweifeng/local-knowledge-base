/**
 * BulkManager 测试（设计 1.11 测试表 + T02 完成判定 4）：
 * 单任务约束、start 立即返回、进度推送序列（running×N → 终态附 result）、
 * cancel 未知 runId 空操作、dispose 取消进行中、载荷校验、四类操作经管理器直调走通。
 * 全部在 createTestEnv 临时知识库上执行，不触碰真实数据目录。
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { promises as fsp } from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { BulkProgress, Note } from '../../shared/types';
import type { BulkStartPayload } from '../../shared/ipc';
import { createTestEnv, type TestEnv } from '../../core/__tests__/fixtures';
import { NoteService, type WriteOptions } from '../../core/note-service';
import { HistoryService } from '../../core/history-service';
import { ConflictError, SafeFs } from '../../core/safe-fs';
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
  /** 0.10.0 C27 增量：替换 notes 服务（慢还原等撤销编排场景） */
  useNotes(next: NoteService): void;
  /** 0.10.0 C27 增量：替换 history 服务（撤销还原冲突注入场景） */
  useHistory(next: HistoryService): void;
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
  // 0.10.0 C27 增量：BulkServices.history 必选字段——测试夹具补默认 env.history（与 createCoreServices 装配同源）
  let historyRef: HistoryService = env.history;
  const manager = new BulkManager({
    // services 按引用读取字段：useSlowNotes/useNotes/useHistory 原地替换即可生效
    get services() {
      return { vault: env.vault, notes: notesRef, history: historyRef };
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
    },
    useNotes: (next: NoteService): void => {
      notesRef = next;
    },
    useHistory: (next: HistoryService): void => {
      historyRef = next;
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

/**
 * 等待 mark 之后出现的新终态推送（0.10.0 C27 撤销编排用例专用）：
 * 同一测试内先后两个任务（如 trash → undo）时，waitForTerminal 会读到上一任务的旧终态——
 * 以发起前记录的 progress 长度为界，只认新推送（running 跳过、终态即返）。
 */
async function waitForTerminalAfter(mark: number, timeoutMs = 5000): Promise<BulkProgress> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    for (let i = mark; i < h.progress.length; i += 1) {
      const p = h.progress[i];
      if (p.state !== 'running') return p;
    }
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error('等待新终态推送超时');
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

// ---- 批次 3 T04 增量（0.10.0 C27）：BulkManager.undo 撤销编排 ----

/** 还原可延迟的 NoteService 子类（撤销取消场景的确定性时间窗；SlowDeleteNoteService 同款先例） */
class SlowRestoreNoteService extends NoteService {
  public delayMs = 30;
  async restore(id: string): Promise<Note> {
    await new Promise((resolve) => setTimeout(resolve, this.delayMs));
    return super.restore(id);
  }
}

describe('BulkManager.undo 撤销编排（0.10.0 批次 3 C27，设计 1.7.2）', () => {
  it('trash 撤销：逐 id 移回活跃区，终态 operation=undo 附 result 与中文摘要', async () => {
    const ids: string[] = [];
    for (let i = 0; i < 3; i += 1) ids.push(await createNote(`撤销笔记 ${i}`));
    await h.manager.start(trashPayload(ids));
    await waitForTerminal();
    expect(await h.env.vault.listTrashFiles()).toHaveLength(3);

    const mark = h.progress.length;
    const res = await h.manager.undo({ operation: 'trash', ids, snapshots: [] });
    expect(res.total).toBe(3);
    const terminal = await waitForTerminalAfter(mark);
    expect(terminal.state).toBe('completed');
    expect(terminal.operation).toBe('undo');
    expect(terminal.result?.operation).toBe('undo');
    expect(terminal.result?.successCount).toBe(3);
    expect(terminal.message).toContain('已移回 3 条');
    // 文件事实：回到 notes/、.trash/ 清空（id 不变）
    expect(await h.env.vault.listNoteFiles()).toHaveLength(3);
    expect(await h.env.vault.listTrashFiles()).toHaveLength(0);
  });

  it('trash 撤销：活跃区同 id 冲突计 skip 并报告（不覆盖，与回收站手动还原单条语义一致）', async () => {
    const id = await createNote('冲突笔记');
    await h.manager.start(trashPayload([id]));
    await waitForTerminal();
    // 模拟其他程序以同 id 重新写入活跃区（手动落盘合法 front-matter）
    await writeFile(
      join(h.env.root, 'notes', `${id}.md`),
      `---\nid: "${id}"\ntype: "note"\ntitle: "同 id 新笔记"\ntags: []\ncreatedAt: "2026-01-01T00:00:00.000Z"\nupdatedAt: "2026-01-01T00:00:00.000Z"\n---\n\n新内容\n`,
      'utf8'
    );
    const mark = h.progress.length;
    await h.manager.undo({ operation: 'trash', ids: [id], snapshots: [] });
    const terminal = await waitForTerminalAfter(mark);
    expect(terminal.state).toBe('completed');
    expect(terminal.result?.successCount).toBe(0);
    expect(terminal.result?.skipCount).toBe(1);
    expect(terminal.result?.issues[0].message).toContain('笔记已存在');
    // 活跃区内容未被覆盖
    const raw = await fsp.readFile(join(h.env.root, 'notes', `${id}.md`), 'utf8');
    expect(raw).toContain('新内容');
  });

  it('tag 撤销：任务前快照逐篇还原 + undoSnapshots 随打标终态透传 + safety 快照生成', async () => {
    const id = await createNote('打标笔记');
    await h.manager.start({ operation: 'tag', ids: [id], tags: ['工作'], tagMode: 'add' });
    const tagTerminal = await waitForTerminal();
    expect(tagTerminal.result?.operation).toBe('tag');
    // undoSnapshots 透传（渲染层撤销记录的唯一还原依据）
    expect(tagTerminal.result?.undoSnapshots).toHaveLength(1);
    expect(tagTerminal.result?.undoSnapshots?.[0].id).toBe(id);
    expect((await h.env.notes.read(id)).meta.tags).toEqual(['工作']);

    const mark = h.progress.length;
    await h.manager.undo({ operation: 'tag', ids: [id], snapshots: tagTerminal.result!.undoSnapshots! });
    const terminal = await waitForTerminalAfter(mark);
    expect(terminal.operation).toBe('undo');
    expect(terminal.result?.successCount).toBe(1);
    expect(terminal.message).toContain('撤销完成：还原 1 篇');
    // 标签回到操作前 + 还原前安全快照留档
    expect((await h.env.notes.read(id)).meta.tags).toEqual([]);
    const entries = await h.env.history.list(id);
    expect(entries.filter((e) => e.source === 'safety')).toHaveLength(1);
    expect(entries.filter((e) => e.source === 'bulk')).toHaveLength(1);
  });

  it('tag 撤销：还原窗口 mtime 冲突 → 该篇 fail「笔记已被其他程序修改」中文', async () => {
    /** update 首次抛 ConflictError 的 NoteService 子类（模拟还原窗口内被并发修改） */
    class ConflictOnceNoteService extends NoteService {
      public failNextUpdate = false;
      async update(id: string, patch: Note, baseMtimeMs: number, options?: WriteOptions): Promise<Note> {
        if (this.failNextUpdate) {
          this.failNextUpdate = false;
          throw new ConflictError('笔记已被其他进程修改（基准 mtime=1，当前=2），请重新加载后再保存', 2);
        }
        return super.update(id, patch, baseMtimeMs, options);
      }
    }
    const conflict = new ConflictOnceNoteService(h.env.vault, new SafeFs());
    h.useHistory(new HistoryService(h.env.root, conflict));
    const id = await createNote('打标笔记');
    await h.manager.start({ operation: 'tag', ids: [id], tags: ['工作'], tagMode: 'add' });
    const tagTerminal = await waitForTerminal();
    expect(tagTerminal.result?.successCount).toBe(1);
    conflict.failNextUpdate = true;
    const mark = h.progress.length;
    await h.manager.undo({ operation: 'tag', ids: [id], snapshots: tagTerminal.result!.undoSnapshots! });
    const terminal = await waitForTerminalAfter(mark);
    expect(terminal.operation).toBe('undo');
    expect(terminal.result?.failCount).toBe(1);
    expect(terminal.result?.issues[0].message).toBe('笔记已被其他程序修改');
    // 标签未被覆盖（打标结果保持）
    expect((await h.env.notes.read(id)).meta.tags).toEqual(['工作']);
  });

  it('部分取消：只撤成功部分（取消在条目边界生效，已完成保留）', async () => {
    const slow = new SlowRestoreNoteService(h.env.vault, new SafeFs());
    slow.delayMs = 30;
    h.useNotes(slow);
    const ids: string[] = [];
    for (let i = 0; i < 4; i += 1) ids.push(await createNote(`撤销笔记 ${i}`));
    await h.manager.start(trashPayload(ids));
    await waitForTerminal();
    expect(await h.env.vault.listTrashFiles()).toHaveLength(4);

    const mark = h.progress.length;
    const { runId } = await h.manager.undo({ operation: 'trash', ids, snapshots: [] });
    // 等到至少 1 条撤销完成后取消（窗口内 doneCount ∈ [1,3]）
    const deadline = Date.now() + 5000;
    while (h.progress.filter((p) => p.operation === 'undo' && p.state === 'running').length < 1 && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    await h.manager.cancel(runId);
    const terminal = await waitForTerminalAfter(mark);
    expect(terminal.state).toBe('cancelled');
    expect(terminal.operation).toBe('undo');
    const done = terminal.result ? terminal.result.successCount + terminal.result.skipCount + terminal.result.failCount : 0;
    expect(done).toBeGreaterThanOrEqual(1);
    expect(done).toBeLessThan(4); // 只撤成功部分
    expect(terminal.message).toContain('已取消');
    // 文件事实与计数一致：已移回的回到 notes/，剩余的留在 .trash/
    expect(await h.env.vault.listNoteFiles()).toHaveLength(done);
    expect(await h.env.vault.listTrashFiles()).toHaveLength(4 - done);
  });

  it('单任务锁互斥：批量运行中 undo 被拒；undo 运行中 start 被拒', async () => {
    // 方向一：批量（慢删除）运行中发起 undo
    h.useSlowNotes().delayMs = 40;
    const id1 = await createNote('互斥笔记一');
    const startPromise = h.manager.start(trashPayload([id1]));
    await expect(h.manager.undo({ operation: 'trash', ids: [id1], snapshots: [] })).rejects.toThrow('已有批量操作正在进行');
    await startPromise;
    await waitForTerminal();
    // 方向二：undo（慢还原）运行中发起批量
    const id2 = await createNote('互斥笔记二');
    await h.env.notes.delete(id2); // 先入回收站供撤销移回
    const slow = new SlowRestoreNoteService(h.env.vault, new SafeFs());
    slow.delayMs = 40;
    h.useNotes(slow);
    const mark = h.progress.length;
    await h.manager.undo({ operation: 'trash', ids: [id2], snapshots: [] });
    await expect(h.manager.start(trashPayload([id1]))).rejects.toThrow('已有批量操作正在进行');
    await waitForTerminalAfter(mark); // undo 终态 = 单任务占用已释放
    // 终态后占用释放：可再次发起
    const id3 = await createNote('互斥笔记三');
    const res = await h.manager.start(trashPayload([id3]));
    expect(res.total).toBe(1);
    const mark2 = h.progress.length;
    await waitForTerminalAfter(mark2);
  });

  it('undo 载荷校验：operation 非 trash/tag、trash 空 ids、tag 空 snapshots → ValidationError', async () => {
    await expect(
      h.manager.undo({ operation: 'export' as unknown as 'trash' | 'tag', ids: ['a'], snapshots: [] })
    ).rejects.toThrow('不支持的撤销操作类型');
    await expect(h.manager.undo({ operation: 'trash', ids: [], snapshots: [] })).rejects.toThrow('没有可撤销的笔记');
    await expect(h.manager.undo({ operation: 'tag', ids: ['a'], snapshots: [] })).rejects.toThrow('任务前快照缺失，无法撤销');
    // 校验失败不占用单任务名额
    const id = await createNote('校验后笔记');
    const res = await h.manager.start(trashPayload([id]));
    expect(res.total).toBe(1);
    await waitForTerminal();
  });

  it('bulk:start 仍拒 undo（VALID_OPERATIONS 不变，撤销只经 bulk:undo）', async () => {
    await expect(h.manager.start({ operation: 'undo', ids: ['x'] })).rejects.toThrow('不支持的批量操作类型');
  });
});