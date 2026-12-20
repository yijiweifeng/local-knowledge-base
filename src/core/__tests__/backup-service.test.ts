/**
 * BackupService 集成测试（0.11.0 批次 4 T01，设计 1.11 表 T01 行；createTestEnv 临时知识库惯例）：
 * 备份产物结构镜像与字节一致 / manifest 字段与计数核对 / 排除清单断言（history/.trash/corrupt 不入产物）/
 * 时间戳子目录命名与同名序号（假时钟确定性）/ 取消不写 manifest + 已完成保留 /
 * 单文件失败计 issues 不中断（rmSync 同步删除确定性触发）/ 单任务锁互斥 /
 * 还原门禁拒绝（无 manifest/坏 JSON/缺 notes/）/ 还原统计（覆盖/新增/媒体待复制/badCount）/
 * safety 快照生成与 history:'skip' 防双份 / id 冲突走 update、新 id 走 create（原 id/createdAt 保留）/
 * 媒体同名跳过缺失复制 / 坏 .md 跳过计 issues / mtime 冲突 ConflictError 中文透传不强覆 /
 * history 未注入严格口径 / 备份外笔记保留不删除 / 零侵入断言（备份前后库 .md 与 siyuan-sync.json 字节 hash 不变）/
 * P1 自检差异披露（rmSync 篡改确定性触发）/ 还原取消保留已完成部分 / 备份→还原全链闭环。
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createHash, randomUUID } from 'node:crypto';
import { readdirSync, rmSync } from 'node:fs';
import { copyFile, mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import type { Note } from '../../shared/types';
import { createTestEnv, type TestEnv } from './fixtures';
import { BackupService } from '../backup-service';
import { PrefsService } from '../prefs-service';
import { ValidationError } from '../safe-fs';

let env: TestEnv;
/** 备份产物落点（库外临时目录，测后清理） */
let backupRoot: string;

beforeEach(async () => {
  env = await createTestEnv();
  backupRoot = await mkdtemp(join(tmpdir(), 'kb-b4-backup-'));
});

afterEach(async () => {
  await env.cleanup();
  await rm(backupRoot, { recursive: true, force: true, maxRetries: 3 }).catch(() => undefined);
});

/** 建笔记（create 自动补 id 与时间戳） */
async function createNote(title: string, body: string): Promise<Note> {
  return env.notes.create({
    meta: { id: '', type: 'note', title, tags: [], createdAt: '', updatedAt: '' },
    body,
    relativePath: '',
    absolutePath: undefined
  });
}

/** 库内文件字节 hash（零侵入断言用） */
async function hashFile(abs: string): Promise<string> {
  const buf = await readFile(abs);
  return createHash('sha256').update(buf).digest('hex');
}

/** 递归收集目录内全部文件（返回相对路径，字典序） */
async function listFilesRel(dir: string): Promise<string[]> {
  const out: string[] = [];
  const walk = async (current: string, prefix: string): Promise<void> => {
    let entries: string[];
    try {
      entries = await readdir(current);
    } catch {
      return;
    }
    entries.sort();
    for (const name of entries) {
      const abs = join(current, name);
      const st = await stat(abs).catch(() => null);
      if (st === null) continue;
      if (st.isDirectory()) await walk(abs, `${prefix}${name}/`);
      else if (st.isFile()) out.push(`${prefix}${name}`);
    }
  };
  await walk(dir, '');
  return out;
}

/** 无进度回调的最小执行上下文 */
function plainCtx(signal?: AbortSignal) {
  return { signal: signal ?? new AbortController().signal };
}

/** PNG 1x1 最小合法图片（魔数探测 png） */
const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

/** 手工构造备份内笔记文件（指定 id/标题/正文——不经过当前库，还原走 create 路径用；
 *  正文不带尾部换行，与 FrontmatterCodec.serialize 输出约定一致） */
async function writeBackupNote(backupDir: string, id: string, title: string, body: string, createdAt?: string): Promise<void> {
  await mkdir(join(backupDir, 'notes'), { recursive: true });
  const created = createdAt ?? '2026-01-01T00:00:00.000Z';
  await writeFile(
    join(backupDir, 'notes', `${id}.md`),
    `---\nid: "${id}"\ntype: "note"\ntitle: "${title}"\ntags: []\ncreatedAt: "${created}"\nupdatedAt: "${created}"\n---\n\n${body}`,
    'utf8'
  );
}

/** 手工写 manifest（门禁有效形态） */
async function writeManifest(backupDir: string, noteCount: number): Promise<void> {
  await writeFile(
    join(backupDir, 'backup-manifest.json'),
    JSON.stringify({ version: 1, createdAt: '2026-12-20T00:00:00.000Z', noteCount }),
    'utf8'
  );
}

describe('备份主链路（start）', () => {
  it('产物结构镜像：notes/media/.kbmeta 相对路径与字节一致，manifest 字段与计数/字节核对一致', async () => {
    const note = await createNote('备份笔记', '正文内容');
    await env.media.saveImage(note.relativePath, PNG_1X1);
    // .kbmeta 白名单资产
    await writeFile(join(env.root, '.kbmeta', 'siyuan-sync.json'), '{"version":1}', 'utf8');
    await writeFile(join(env.root, '.kbmeta', 'prefs.json'), '{"version":1,"pins":[],"recent":[]}', 'utf8');
    await mkdir(join(env.root, '.kbmeta', 'templates'), { recursive: true });
    await writeFile(join(env.root, '.kbmeta', 'templates', 'tpl.md'), '# tpl', 'utf8');

    const service = new BackupService(env.root, { notes: env.notes, history: env.history, appVersion: '9.9.9-test' });
    const result = await service.start({ dir: backupRoot }, plainCtx());

    expect(result.cancelled).toBe(false);
    expect(result.manifest).not.toBeNull();
    const target = result.targetDir;
    expect(target.startsWith(backupRoot)).toBe(true);
    // 产物子目录命名：<库根目录名>-backup-<yyyyMMdd-HHmmss>
    const dirName = target.slice(backupRoot.length + 1);
    expect(dirName.startsWith(basename(env.root))).toBe(true);
    expect(dirName).toMatch(/-backup-\d{8}-\d{6}$/);
    // 镜像结构
    const files = await listFilesRel(target);
    expect(files).toContain(`notes/${note.meta.id}.md`);
    expect(files).toContain(`media/images/${note.meta.id}-0.png`);
    expect(files).toContain('.kbmeta/siyuan-sync.json');
    expect(files).toContain('.kbmeta/prefs.json');
    expect(files).toContain('.kbmeta/templates/tpl.md');
    expect(files).toContain('backup-manifest.json');
    // 字节一致
    const srcBytes = await readFile(join(env.root, 'notes', `${note.meta.id}.md`));
    const dstBytes = await readFile(join(target, 'notes', `${note.meta.id}.md`));
    expect(dstBytes.equals(srcBytes)).toBe(true);
    // manifest 核对
    const m = result.manifest!;
    expect(m.version).toBe(1);
    expect(m.appVersion).toBe('9.9.9-test');
    expect(m.vaultName).toBe(basename(env.root));
    expect(m.noteCount).toBe(1);
    expect(m.mediaCount).toBe(1);
    expect(m.failCount).toBe(0);
    expect(m.issues).toEqual([]);
    expect(m.durationMs).toBeGreaterThanOrEqual(0);
    expect(Number.isFinite(Date.parse(m.createdAt))).toBe(true);
    // 字节和 = notes + media + .kbmeta 三资产（全部按 UTF-8 字节计）
    const expectBytes =
      srcBytes.length +
      PNG_1X1.length +
      Buffer.byteLength('{"version":1}') +
      Buffer.byteLength('{"version":1,"pins":[],"recent":[]}') +
      Buffer.byteLength('# tpl');
    expect(m.bytes).toBe(expectBytes);
    expect(result.bytesCopied).toBe(expectBytes);
    expect(result.totalCount).toBe(5); // 1 note + 1 media + 3 meta
    // P1 自检通过
    expect(result.selfCheck?.ok).toBe(true);
  });

  it('排除清单：history/.trash/corrupt 不入产物；空库也可备份（产物仅 manifest）', async () => {
    const note = await createNote('快照笔记', '正文');
    // 产生历史快照目录（.kbmeta/history/<id>/…）
    await env.history.create(note.meta.id, 'manual');
    // 回收站笔记（.trash/<id>.md）
    await env.notes.delete(note.meta.id);
    // corrupt 隔离现场
    await writeFile(join(env.root, '.kbmeta', 'prefs.json.corrupt-2026-12-20'), '{"broken":', 'utf8');

    const service = new BackupService(env.root, { notes: env.notes, history: env.history });
    const result = await service.start({ dir: backupRoot }, plainCtx());
    const files = await listFilesRel(result.targetDir);
    // history/ 与 .trash/ 不入产物
    expect(files.some((f) => f.startsWith('.kbmeta/history/'))).toBe(false);
    expect(files.some((f) => f.startsWith('.trash/'))).toBe(false);
    // corrupt 现场不入产物
    expect(files.some((f) => f.includes('.corrupt-'))).toBe(false);
    // 回收站笔记不入产物（notes/ 只含活跃笔记——已软删除）
    expect(files).not.toContain(`notes/${note.meta.id}.md`);
    // 空笔记库：manifest 仍写（noteCount=0），产物仅 manifest
    expect(result.manifest?.noteCount).toBe(0);
    expect(files).toEqual(['backup-manifest.json']);
  });

  it('时间戳子目录：同秒同名冲突追加序号 -2（假时钟确定性验证）', async () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-12-20T02:00:00Z'));
      await createNote('笔记一', '正文');
      const service = new BackupService(env.root, { notes: env.notes, history: env.history });
      const first = await service.start({ dir: backupRoot }, plainCtx());
      const second = await service.start({ dir: backupRoot }, plainCtx());
      const firstName = basename(first.targetDir);
      const secondName = basename(second.targetDir);
      expect(firstName).toMatch(/-backup-\d{8}-\d{6}$/);
      expect(secondName).toBe(`${firstName}-2`); // 同秒同名 → 序号 -2
      // 多次备份并存
      expect((await readdir(backupRoot)).length).toBe(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it('取消：不写 manifest + 已完成部分保留 + 终态 cancelled', async () => {
    for (let i = 0; i < 5; i += 1) {
      await createNote(`笔记${i}`, `正文${i}`);
    }
    const service = new BackupService(env.root, { notes: env.notes, history: env.history });
    const abort = new AbortController();
    // 第 2 条完成后取消（取消粒度 = 逐文件：文件间检查信号）
    const result = await service.start({ dir: backupRoot }, {
      signal: abort.signal,
      onProgress: (e) => {
        if (e.done >= 2) abort.abort();
      }
    });
    expect(result.cancelled).toBe(true);
    expect(result.manifest).toBeNull(); // 不完整产物无身份
    expect(result.doneCount).toBe(2);
    expect(result.doneCount).toBeLessThan(result.totalCount);
    // 已完成部分保留（产物目录存在且含 2 个文件、无 manifest）
    const files = await listFilesRel(result.targetDir);
    expect(files).not.toContain('backup-manifest.json');
    expect(files.length).toBe(2);
  });

  it('cancel() 公开方法：外部触发取消（backup:cancel 语义——终态 cancelled、已完成保留、不写 manifest）', async () => {
    for (let i = 0; i < 5; i += 1) {
      await createNote(`笔记${i}`, `正文${i}`);
    }
    const service = new BackupService(env.root, { notes: env.notes, history: env.history });
    let triggered = false;
    const result = await service.start({ dir: backupRoot }, {
      // 外部信号不触发取消——专验 cancel() 内部控制器路径（与外部直 abort 双路径同义）
      signal: new AbortController().signal,
      onProgress: (e) => {
        if (!triggered && e.done >= 2) {
          triggered = true;
          service.cancel();
        }
      }
    });
    expect(result.cancelled).toBe(true);
    expect(result.manifest).toBeNull();
    expect(result.doneCount).toBe(2);
  });

  it('单文件复制失败计 issues 不中断；manifest 仍写（failCount/issues 如实披露）', async () => {
    const note = await createNote('笔记A', '正文A');
    const mediaRel = await env.media.saveImage(note.relativePath, PNG_1X1);
    const service = new BackupService(env.root, { notes: env.notes, history: env.history });
    let deleted = false;
    const result = await service.start({ dir: backupRoot }, {
      signal: new AbortController().signal,
      onProgress: (e) => {
        // 枚举已在 start 内部完成（先于串行循环）；首条完成后同步删除媒体源——
        // 媒体条目复制必 ENOENT（rmSync 同步删除，无竞态）
        if (!deleted) {
          deleted = true;
          void e;
          rmSync(join(env.root, mediaRel), { force: true });
        }
      }
    });
    expect(result.cancelled).toBe(false);
    expect(result.doneCount).toBe(result.totalCount); // 不中断
    const m = result.manifest;
    expect(m).not.toBeNull();
    expect(m!.failCount).toBe(1);
    expect(m!.issues.length).toBe(1);
    expect(m!.issues[0].path).toBe(mediaRel);
    expect(m!.issues[0].message).toContain('失败');
    expect(m!.noteCount).toBe(1); // 笔记成功
    expect(m!.mediaCount).toBe(0); // 媒体失败不计
    // 失败不阻断 manifest 写入（忠实副本语义：失败如实披露）
  });

  it('单任务锁互斥：备份运行中再发起备份/还原被拒（中文）；释放后可再发起', async () => {
    for (let i = 0; i < 3; i += 1) {
      await createNote(`锁笔记${i}`, '正文');
    }
    const service = new BackupService(env.root, { notes: env.notes, history: env.history });
    const abort = new AbortController();
    const running = service.start({ dir: backupRoot }, {
      signal: abort.signal,
      onProgress: (e) => {
        if (e.done >= 1) abort.abort();
      }
    });
    // 运行中（busy 已置位）：再发起备份/还原均拒绝
    await expect(service.start({ dir: backupRoot }, plainCtx())).rejects.toThrow(ValidationError);
    await expect(service.restore({ dir: backupRoot }, plainCtx())).rejects.toThrow('已有备份/还原任务进行中');
    const result = await running;
    expect(result.cancelled).toBe(true);
    // 释放后可再发起
    const after = await service.start({ dir: backupRoot }, plainCtx());
    expect(after.cancelled).toBe(false);
    expect(after.manifest).not.toBeNull();
  });

  it('零侵入：备份前后库内全部 .md 与 siyuan-sync.json 字节 hash 不变', async () => {
    const note = await createNote('只读笔记', '正文内容');
    await writeFile(join(env.root, '.kbmeta', 'siyuan-sync.json'), '{"version":1,"records":{}}', 'utf8');
    const before = await hashFile(join(env.root, 'notes', `${note.meta.id}.md`));
    const syncBefore = await hashFile(join(env.root, '.kbmeta', 'siyuan-sync.json'));
    const service = new BackupService(env.root, { notes: env.notes, history: env.history });
    await service.start({ dir: backupRoot }, plainCtx());
    const after = await hashFile(join(env.root, 'notes', `${note.meta.id}.md`));
    const syncAfter = await hashFile(join(env.root, '.kbmeta', 'siyuan-sync.json'));
    expect(after).toBe(before);
    expect(syncAfter).toBe(syncBefore);
  });

  it('dir 校验：空目录拒绝；不存在目录中文拒绝', async () => {
    const service = new BackupService(env.root, { notes: env.notes, history: env.history });
    await expect(service.start({ dir: '  ' }, plainCtx())).rejects.toThrow('备份目录不能为空');
    await expect(service.start({ dir: join(backupRoot, '不存在') }, plainCtx())).rejects.toThrow('备份目录不存在');
  });

  it('P1 自检：产物被外部篡改时差异披露（ok=false + diff 中文）', async () => {
    await createNote('自检笔记', '正文');
    const service = new BackupService(env.root, { notes: env.notes, history: env.history });
    let tampered = false;
    const result = await service.start({ dir: backupRoot }, {
      signal: new AbortController().signal,
      onProgress: (e) => {
        // 全部条目复制完成后（manifest 写入与自检之前）同步删除一个产物文件——自检必现计数差异
        if (!tampered && e.done === e.total && e.total > 0) {
          tampered = true;
          const dirs = readdirSync(backupRoot);
          expect(dirs.length).toBe(1);
          const notesDir = join(backupRoot, dirs[0], 'notes');
          const first = readdirSync(notesDir)[0];
          rmSync(join(notesDir, first), { force: true });
        }
      }
    });
    expect(result.manifest).not.toBeNull(); // 篡改不影响 manifest 写入（复制循环已完成）
    expect(result.selfCheck?.ok).toBe(false);
    expect(result.selfCheck?.diff).toContain('文件数');
  });
});

describe('还原门禁与统计（restorePreview / restore）', () => {
  it('门禁拒绝：无 manifest / 坏 JSON / 缺 notes/ 子目录 → valid:false 中文原因', async () => {
    const service = new BackupService(env.root, { notes: env.notes, history: env.history });
    // 无 manifest
    const empty = join(backupRoot, 'empty-dir');
    await mkdir(empty, { recursive: true });
    const p1 = await service.restorePreview(empty);
    expect(p1.valid).toBe(false);
    expect(p1.reason).toBe('该目录不是有效的备份');
    // 坏 JSON
    const badJson = join(backupRoot, 'bad-json');
    await mkdir(join(badJson, 'notes'), { recursive: true });
    await writeFile(join(badJson, 'backup-manifest.json'), '{broken', 'utf8');
    const p2 = await service.restorePreview(badJson);
    expect(p2.valid).toBe(false);
    // 缺 notes/ 子目录（manifest 有效）
    const noNotes = join(backupRoot, 'no-notes');
    await mkdir(noNotes, { recursive: true });
    await writeManifest(noNotes, 0);
    const p3 = await service.restorePreview(noNotes);
    expect(p3.valid).toBe(false);
    // 空 dir 校验
    await expect(service.restorePreview('')).rejects.toThrow('备份目录不能为空');
  });

  it('统计预览：覆盖/新增/媒体待复制计数正确（含坏文件 badCount 披露）', async () => {
    // 库内现有：N1（将被覆盖）与 N2（备份外）
    const n1 = await createNote('库内笔记', '库内正文');
    await createNote('库内笔记2', '正文');
    // 构造备份产物：N1（覆盖）+ 新 id 笔记（新增）+ 坏文件 + 媒体
    const backupDir = join(backupRoot, 'manual-backup');
    await mkdir(join(backupDir, 'notes'), { recursive: true });
    await mkdir(join(backupDir, 'media', 'images'), { recursive: true });
    await copyFile(join(env.root, 'notes', `${n1.meta.id}.md`), join(backupDir, 'notes', `${n1.meta.id}.md`));
    const freshId = randomUUID();
    await writeBackupNote(backupDir, freshId, '备份新增', '新增正文');
    await writeFile(join(backupDir, 'notes', 'broken.md'), '---\ntitle: "坏文件"\n---\n坏文件无 id', 'utf8');
    await writeFile(join(backupDir, 'media', 'images', 'a.png'), PNG_1X1);
    await writeManifest(backupDir, 2);

    const service = new BackupService(env.root, { notes: env.notes, history: env.history });
    const preview = await service.restorePreview(backupDir);
    expect(preview.valid).toBe(true);
    expect(preview.backupCreatedAt).toBe('2026-12-20T00:00:00.000Z');
    expect(preview.overwriteCount).toBe(1); // N1 id 交集
    expect(preview.newCount).toBe(1); // freshId 备份独有
    expect(preview.mediaTotal).toBe(1);
    expect(preview.mediaToCopy).toBe(1); // 当前库无此媒体
    expect(preview.badCount).toBe(1); // 坏文件（缺 id 解析失败）披露
  });

  it('还原执行：id 冲突走 update（safety 快照 + 防双份）、新 id 走 create（原 id/createdAt 保留）、备份外笔记保留', async () => {
    // 库内现状：N1（将被覆盖）、N2（备份外、保留不动）
    const n1 = await createNote('旧标题', '旧正文');
    const n2 = await createNote('库内独有', '独有正文');
    const n2Before = await hashFile(join(env.root, 'notes', `${n2.meta.id}.md`));
    // 备份产物：N1 新内容（覆盖路径）+ 新 id（新增路径）
    const backupDir = join(backupRoot, 'restore-src');
    await mkdir(join(backupDir, 'notes'), { recursive: true });
    await writeFile(
      join(backupDir, 'notes', `${n1.meta.id}.md`),
      `---\nid: "${n1.meta.id}"\ntype: "note"\ntitle: "新标题"\ntags: ["恢复"]\ncreatedAt: "${n1.meta.createdAt}"\nupdatedAt: "2026-01-01T00:00:00.000Z"\n---\n\n恢复后的正文`,
      'utf8'
    );
    const freshId = randomUUID();
    await writeBackupNote(backupDir, freshId, '还原新增', '新增正文', '2026-02-02T00:00:00.000Z');
    await writeManifest(backupDir, 2);

    const service = new BackupService(env.root, { notes: env.notes, history: env.history });
    const result = await service.restore({ dir: backupDir }, plainCtx());
    expect(result.cancelled).toBe(false);
    expect(result.updatedCount).toBe(1);
    expect(result.createdCount).toBe(1);
    expect(result.issues).toEqual([]);

    // N1 被覆盖：标题/正文/标签更新，id 与 createdAt 不变
    const updated = await env.notes.read(n1.meta.id);
    expect(updated.meta.title).toBe('新标题');
    expect(updated.body).toBe('恢复后的正文');
    expect(updated.meta.tags).toEqual(['恢复']);
    expect(updated.meta.createdAt).toBe(n1.meta.createdAt);
    // safety 快照生成（source=safety；history:'skip' 防双份——update 不产生 auto 快照）
    const entries = await env.history.list(n1.meta.id);
    expect(entries.some((e) => e.source === 'safety')).toBe(true);
    expect(entries.some((e) => e.source === 'auto')).toBe(false);
    // 新 id 走 create：原 id 与 createdAt 保留（同库血统）
    const created = await env.notes.read(freshId);
    expect(created.meta.id).toBe(freshId);
    expect(created.meta.createdAt).toBe('2026-02-02T00:00:00.000Z');
    expect(created.meta.title).toBe('还原新增');
    // N2 备份外笔记保留不删除（字节不变——永不删除）
    const n2After = await hashFile(join(env.root, 'notes', `${n2.meta.id}.md`));
    expect(n2After).toBe(n2Before);
  });

  it('媒体同名跳过、缺失才复制；坏 .md 跳过计 issues 不中断', async () => {
    const backupDir = join(backupRoot, 'media-src');
    await mkdir(join(backupDir, 'notes'), { recursive: true });
    await mkdir(join(backupDir, 'media', 'images'), { recursive: true });
    // 库内已有同名媒体（内容不同——同名跳过不覆盖现有字节）
    const existingRel = 'media/images/existing.png';
    await mkdir(join(env.root, 'media', 'images'), { recursive: true });
    await writeFile(join(env.root, existingRel), Buffer.from('existing-bytes'), 'utf8');
    await writeFile(join(backupDir, 'media', 'images', 'existing.png'), PNG_1X1);
    // 缺失媒体（库内无）
    await writeFile(join(backupDir, 'media', 'images', 'fresh.png'), PNG_1X1);
    // 坏笔记（codec 解析失败：缺 id）
    await writeFile(join(backupDir, 'notes', 'broken.md'), '---\ntitle: "坏文件"\n---\n\n正文\n', 'utf8');
    await writeManifest(backupDir, 0);

    const service = new BackupService(env.root, { notes: env.notes, history: env.history });
    const result = await service.restore({ dir: backupDir }, plainCtx());
    // 坏文件跳过计 issues 不中断
    expect(result.issues.length).toBe(1);
    expect(result.issues[0].message).toBe('文件损坏，已跳过');
    // 媒体：同名跳过 + 缺失复制
    expect(result.mediaSkipped).toBe(1);
    expect(result.mediaCopied).toBe(1);
    // 同名媒体字节未被覆盖
    const existingAfter = await readFile(join(env.root, existingRel), 'utf8');
    expect(existingAfter).toBe('existing-bytes');
    // 缺失媒体已复制
    const freshStat = await stat(join(env.root, 'media', 'images', 'fresh.png'));
    expect(freshStat.size).toBe(PNG_1X1.length);
  });

  it('mtime 冲突：ConflictError 中文透传计 fail 不强覆', async () => {
    const n1 = await createNote('冲突笔记', '原正文');
    const backupDir = join(backupRoot, 'conflict-src');
    await writeBackupNote(backupDir, n1.meta.id, '冲突标题', '冲突正文', n1.meta.createdAt);
    await writeManifest(backupDir, 1);
    // 注入陈旧 mtime 基准的 notes 包装（Object.create 保留原型方法链，仅覆写 readWithMtime）
    const staleNotes = Object.create(env.notes) as typeof env.notes;
    staleNotes.readWithMtime = async (id: string) => {
      const real = await env.notes.readWithMtime(id);
      return { ...real, mtimeMs: real.mtimeMs - 5_000 }; // 陈旧基准 → update 必 ConflictError
    };
    const service = new BackupService(env.root, { notes: staleNotes, history: env.history });
    const result = await service.restore({ dir: backupDir }, plainCtx());
    expect(result.updatedCount).toBe(0);
    expect(result.issues.length).toBe(1);
    expect(result.issues[0].message).toContain('笔记已被其他进程修改');
    // 笔记未被覆盖（原正文保留——不强覆）
    const untouched = await env.notes.read(n1.meta.id);
    expect(untouched.body).toBe('原正文');
  });

  it('history 未注入：覆盖路径该篇 fail「无法保证可回退，已跳过」（安全快照前置条件不静默降级）', async () => {
    const n1 = await createNote('无快照笔记', '原正文');
    const backupDir = join(backupRoot, 'nohist-src');
    await writeBackupNote(backupDir, n1.meta.id, '新标题', '新正文', n1.meta.createdAt);
    await writeManifest(backupDir, 1);
    const service = new BackupService(env.root, { notes: env.notes, history: null });
    const result = await service.restore({ dir: backupDir }, plainCtx());
    expect(result.updatedCount).toBe(0);
    expect(result.issues[0].message).toBe('无法保证可回退，已跳过');
    // 笔记未被触碰
    const untouched = await env.notes.read(n1.meta.id);
    expect(untouched.body).toBe('原正文');
  });

  it('还原取消：保留已完成部分（首篇笔记已还原、媒体段取消）', async () => {
    const n1 = await createNote('还原一', '正文一');
    const n2 = await createNote('还原二', '正文二');
    const backupDir = join(backupRoot, 'cancel-src');
    await mkdir(join(backupDir, 'notes'), { recursive: true });
    await mkdir(join(backupDir, 'media', 'images'), { recursive: true });
    for (const n of [n1, n2]) {
      await writeBackupNote(backupDir, n.meta.id, `取消${n.meta.title}`, n.body, n.meta.createdAt);
    }
    await writeFile(join(backupDir, 'media', 'images', 'm.png'), PNG_1X1);
    await writeManifest(backupDir, 2);
    const service = new BackupService(env.root, { notes: env.notes, history: env.history });
    const abort = new AbortController();
    const result = await service.restore({ dir: backupDir }, {
      signal: abort.signal,
      onProgress: (e) => {
        // 首篇笔记完成后取消（笔记段完成、媒体段取消——已完成部分保留）
        if (e.done >= 1 && e.title.startsWith('notes/')) abort.abort();
      }
    });
    expect(result.cancelled).toBe(true);
    expect(result.updatedCount).toBe(1); // 首篇已还原
    // 媒体未复制（取消落在媒体段前）
    expect(result.mediaCopied).toBe(0);
  });

  it('还原门禁：restore 时 manifest 缺失同样拒绝（中文校验错误）', async () => {
    const dir = join(backupRoot, 'gate-src');
    await mkdir(join(dir, 'notes'), { recursive: true });
    const service = new BackupService(env.root, { notes: env.notes, history: env.history });
    await expect(service.restore({ dir }, plainCtx())).rejects.toThrow('该目录不是有效的备份');
  });

  it('备份→还原全链闭环：备份产物直接还原到清空后的库，内容一致（原 id 保留）', async () => {
    const n1 = await createNote('闭环一', '正文一');
    const n2 = await createNote('闭环二', '正文二');
    const service = new BackupService(env.root, { notes: env.notes, history: env.history });
    const backup = await service.start({ dir: backupRoot }, plainCtx());
    // 清空当前库笔记（模拟灾难现场——直接删文件，不经回收站）
    await rm(join(env.root, 'notes'), { recursive: true, force: true });
    await mkdir(join(env.root, 'notes'), { recursive: true });
    // 还原
    const restored = await service.restore({ dir: backup.targetDir }, plainCtx());
    expect(restored.cancelled).toBe(false);
    expect(restored.createdCount).toBe(2);
    expect(restored.updatedCount).toBe(0);
    // 内容一致（原 id 保留）
    const r1 = await env.notes.read(n1.meta.id);
    expect(r1.meta.title).toBe('闭环一');
    expect(r1.body).toBe(n1.body);
    const r2 = await env.notes.read(n2.meta.id);
    expect(r2.body).toBe(n2.body);
  });
});

// ---- 0.14.0 批次 3 C58 增量：备份终态 lastBackupAt 记录（设计 1.6.1/D3——仅成功终态、
// best-effort 不阻断、未注入静默跳过；忠实口径：取消/失败不记录）----

describe('备份终态 lastBackupAt 记录（0.14.0 批次 3 C58）', () => {
  it('成功终态记录 lastBackupAt（ISO 8601 UTC 形态 + 落盘一致 + 重新 load 一致）', async () => {
    await createNote('备份笔记', '正文内容');
    const prefs = new PrefsService(env.root);
    await prefs.load();
    expect(prefs.getData().lastBackupAt).toBeNull(); // 初始从未备份
    const service = new BackupService(env.root, { notes: env.notes, history: env.history, prefs });
    const result = await service.start({ dir: backupRoot }, plainCtx());
    expect(result.cancelled).toBe(false);
    expect(result.manifest).not.toBeNull();
    const recorded = prefs.getData().lastBackupAt;
    expect(typeof recorded).toBe('string');
    expect(new Date(recorded as string).toISOString()).toBe(recorded); // ISO 8601 UTC 形态
    // 落盘一致（原子写纪律）：重新 load 读出同值
    const reloaded = new PrefsService(env.root);
    await reloaded.load();
    expect(reloaded.getData().lastBackupAt).toBe(recorded);
  });

  it('取消终态不记录（manifest 不写 = 忠实口径——lastBackupAt 保持 null）', async () => {
    for (let i = 0; i < 5; i += 1) await createNote(`笔记${i}`, `正文${i}`);
    const prefs = new PrefsService(env.root);
    await prefs.load();
    const service = new BackupService(env.root, { notes: env.notes, history: env.history, prefs });
    const abort = new AbortController();
    const result = await service.start({ dir: backupRoot }, {
      signal: abort.signal,
      onProgress: (e) => {
        if (e.done >= 2) abort.abort();
      }
    });
    expect(result.cancelled).toBe(true);
    expect(result.manifest).toBeNull(); // 不完整产物无身份
    expect(prefs.getData().lastBackupAt).toBeNull(); // 取消不记录
  });

  it('任务级失败（目标目录被文件阻断——mkdir 向上抛）不记录 lastBackupAt', async () => {
    await createNote('笔记', '正文');
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-12-20T02:00:00Z'));
      // 预测产物目录名（tsStamp 同口径：<库根目录名>-backup-<本地 yyyyMMdd-HHmmss>）——
      // 预置同名文件：dirExists=false（非目录）→ 唯一名循环不移位 → mkdir 撞文件抛（任务级失败向上抛）
      const d = new Date();
      const pad = (v: number): string => String(v).padStart(2, '0');
      const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
      await writeFile(join(backupRoot, `${basename(env.root)}-backup-${stamp}`), 'blocker', 'utf8');
      const prefs = new PrefsService(env.root);
      await prefs.load();
      const service = new BackupService(env.root, { notes: env.notes, history: env.history, prefs });
      await expect(service.start({ dir: backupRoot }, plainCtx())).rejects.toThrow();
      expect(prefs.getData().lastBackupAt).toBeNull(); // 失败不记录（manifest 不写）
    } finally {
      vi.useRealTimers();
    }
  });

  it('prefs 未注入静默跳过（测试夹具旧装配兼容——备份主链路正常完成）', async () => {
    await createNote('笔记', '正文');
    const service = new BackupService(env.root, { notes: env.notes, history: env.history });
    const result = await service.start({ dir: backupRoot }, plainCtx());
    expect(result.cancelled).toBe(false);
    expect(result.manifest).not.toBeNull();
  });

  it('记录失败不阻断备份（best-effort：setLastBackupAt 抛——主链路正常 + manifest 照写）', async () => {
    await createNote('笔记', '正文');
    // 故障注入 stub：记录必抛（真实场景 = prefs 占用/权限类 IO 失败）
    const boom = { setLastBackupAt: () => Promise.reject(new Error('模拟 prefs 落盘失败')) };
    const service = new BackupService(env.root, {
      notes: env.notes,
      history: env.history,
      prefs: boom as unknown as PrefsService
    });
    const result = await service.start({ dir: backupRoot }, plainCtx());
    expect(result.cancelled).toBe(false);
    expect(result.manifest).not.toBeNull(); // 备份成功不因 prefs 写失败而失败（UNCLEAR-6）
  });
});