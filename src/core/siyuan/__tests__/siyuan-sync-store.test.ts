/**
 * 同步记录存储单元测试（设计 1.5）：原子写读回一致、损坏隔离与身份不可信、
 * 缺省补全、非法条目丢弃、vaultId 稳定、关联查询、lastRuns 上限。
 * 全部在系统临时目录中进行，不触碰真实应用数据目录。
 */
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { META_DIR, SIYUAN_SYNC_RECORD_FILE } from '../../../shared/constants';
import { SiyuanSyncStore, emptyRecord, type SyncItemRecord } from '../siyuan-sync-store';

let root: string;

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), 'kb-siyuan-store-'));
});

afterAll(() => {
  rmSync(root, { recursive: true, force: true });
});

function freshDir(name: string): string {
  return mkdtempSync(join(root, name));
}

function recordPath(dir: string): string {
  return join(dir, META_DIR, SIYUAN_SYNC_RECORD_FILE);
}

function writeRaw(dir: string, text: string): void {
  mkdirSync(join(dir, META_DIR), { recursive: true });
  writeFileSync(recordPath(dir), text, 'utf8');
}

const NOTE_ID = '00000000-0000-4000-8000-000000000001';
const DOC_ID = '20261213000000-abc1234';

function sampleItem(overrides: Partial<SyncItemRecord> = {}): SyncItemRecord {
  return {
    docId: DOC_ID,
    notebookId: 'nb-1',
    hPath: '/笔记A',
    origin: 'push',
    state: 'synced',
    syncedHash: 'hash-1',
    syncedRemoteUpdated: '',
    syncedAt: '2026-12-13T00:00:00.000Z',
    rebuilt: false,
    flags: { lossy: false, mediaIncomplete: false },
    ...overrides
  };
}

describe('SiyuanSyncStore 读写', () => {
  it('记录不存在：空记录且身份正常（全新知识库）', async () => {
    const dir = freshDir('fresh-');
    const store = new SiyuanSyncStore(dir);
    const result = await store.load();
    expect(result.record).toEqual(emptyRecord());
    expect(result.identityUntrusted).toBe(false);
    expect(result.quarantinedPath).toBeNull();
    expect(store.isIdentityUntrusted()).toBe(false);
  });

  it('save 后 load：内容一致，目录自动创建，无 .tmp 残留', async () => {
    const dir = freshDir('atomic-');
    const store = new SiyuanSyncStore(dir);
    await store.load();
    const rec = store.getRecord();
    rec.vaultId = 'vault-1';
    rec.endpointFp = 'fp-1';
    rec.items[NOTE_ID] = sampleItem();
    await store.save();

    expect(existsSync(recordPath(dir))).toBe(true);
    const store2 = new SiyuanSyncStore(dir);
    const result = await store2.load();
    expect(result.identityUntrusted).toBe(false);
    expect(result.record.vaultId).toBe('vault-1');
    expect(result.record.endpointFp).toBe('fp-1');
    expect(result.record.items[NOTE_ID]).toEqual(sampleItem());
    const leftovers = readdirSync(join(dir, META_DIR)).filter((f) => f.endsWith('.tmp'));
    expect(leftovers).toHaveLength(0);
  });

  it('vaultId 与 trust 开关读写不漂移', async () => {
    const dir = freshDir('stable-');
    const store = new SiyuanSyncStore(dir);
    await store.load();
    const rec = store.getRecord();
    rec.vaultId = 'vault-stable';
    rec.trust = { pushDeleteFollow: true, pullDeleteFollow: false };
    rec.target = 'nb-target';
    rec.pullScope = { notebookIds: ['nb-1', 'nb-2'] };
    await store.save();

    const store2 = new SiyuanSyncStore(dir);
    const result = await store2.load();
    expect(result.record.vaultId).toBe('vault-stable');
    expect(result.record.trust).toEqual({ pushDeleteFollow: true, pullDeleteFollow: false });
    expect(result.record.target).toBe('nb-target');
    expect(result.record.pullScope).toEqual({ notebookIds: ['nb-1', 'nb-2'] });
  });

  it('getAssociation：有关联返回映射，无关联返回 undefined', async () => {
    const dir = freshDir('assoc-');
    const store = new SiyuanSyncStore(dir);
    await store.load();
    store.getRecord().items[NOTE_ID] = sampleItem({ flags: { lossy: true, mediaIncomplete: false } });
    expect(store.getAssociation(NOTE_ID)).toEqual({
      docId: DOC_ID,
      notebookId: 'nb-1',
      hPath: '/笔记A',
      origin: 'push',
      syncedAt: '2026-12-13T00:00:00.000Z',
      lossy: true,
      mediaIncomplete: false
    });
    expect(store.getAssociation('00000000-0000-4000-8000-000000000009')).toBeUndefined();
  });

  it('墓碑与媒体记录读写一致，非法条目丢弃', async () => {
    const dir = freshDir('tomb-');
    const store = new SiyuanSyncStore(dir);
    await store.load();
    const rec = store.getRecord();
    rec.tombstones[NOTE_ID] = { kind: 'local-deleted', at: '2026-12-13T00:00:00.000Z', docId: DOC_ID };
    rec.assets['media/images/a.png'] = { sha256: 's1', size: 10, mtimeMs: 1, remotePath: '/assets/a.png' };
    await store.save();

    // 手工混入非法数据再读
    const raw = JSON.parse(readFileSync(recordPath(dir), 'utf8')) as Record<string, unknown>;
    const rawRec = raw as { tombstones: Record<string, unknown>; assets: Record<string, unknown> };
    rawRec['tombstones']['00000000-0000-4000-8000-000000000002'] = { kind: 'weird', at: 'x', docId: 'y' };
    rawRec['assets']['bad..path'] = { sha256: 's', size: 1, mtimeMs: 1, remotePath: '/x' };
    writeRaw(dir, JSON.stringify(raw));

    const store2 = new SiyuanSyncStore(dir);
    const result = await store2.load();
    expect(result.record.tombstones[NOTE_ID]).toEqual({
      kind: 'local-deleted',
      at: '2026-12-13T00:00:00.000Z',
      docId: DOC_ID
    });
    expect(Object.keys(result.record.tombstones)).toHaveLength(1);
    expect(result.record.assets['media/images/a.png'].remotePath).toBe('/assets/a.png');
    expect(Object.keys(result.record.assets)).toHaveLength(1);
  });

  it('lastRuns 超过上限只保留最近 20 条', async () => {
    const dir = freshDir('runs-');
    writeRaw(
      dir,
      JSON.stringify({
        version: 1,
        lastRuns: Array.from({ length: 25 }, (_, i) => ({
          runId: `run-${i}`,
          direction: 'push',
          mode: 'manual',
          state: 'completed',
          startedAt: '2026-12-13T00:00:00.000Z',
          counts: { added: 0, updated: 0, deleted: 0, conflicts: 0, skipped: 0, mediaCount: 0, mediaBytes: 0 }
        }))
      })
    );
    const store = new SiyuanSyncStore(dir);
    const result = await store.load();
    expect(result.record.lastRuns).toHaveLength(20);
    expect(result.record.lastRuns[0]?.['runId']).toBe('run-5');
    expect(result.record.lastRuns[19]?.['runId']).toBe('run-24');
  });
});

describe('SiyuanSyncStore 容错（设计 1.5 / 1.8）', () => {
  it('JSON 损坏：隔离现场、重置空记录、身份不可信', async () => {
    const dir = freshDir('corrupt-');
    writeRaw(dir, '{ 这不是 JSON');
    const store = new SiyuanSyncStore(dir);
    const result = await store.load();
    expect(result.identityUntrusted).toBe(true);
    expect(store.isIdentityUntrusted()).toBe(true);
    expect(result.quarantinedPath).toBeTruthy();
    expect(readFileSync(result.quarantinedPath as string, 'utf8')).toBe('{ 这不是 JSON');
    expect(existsSync(recordPath(dir))).toBe(false);
    expect(result.record).toEqual(emptyRecord());
    // 引擎恢复归属后标记可信
    store.markIdentityTrusted();
    expect(store.isIdentityUntrusted()).toBe(false);
  });

  it('顶层不是对象：同样隔离重置', async () => {
    const dir = freshDir('array-');
    writeRaw(dir, '[1,2,3]');
    const store = new SiyuanSyncStore(dir);
    const result = await store.load();
    expect(result.identityUntrusted).toBe(true);
    expect(result.quarantinedPath).toBeTruthy();
  });

  it('版本不符：按损坏处理（隔离 + 身份不可信）', async () => {
    const dir = freshDir('version-');
    writeRaw(dir, JSON.stringify({ version: 99, vaultId: 'vault-old' }));
    const store = new SiyuanSyncStore(dir);
    const result = await store.load();
    expect(result.identityUntrusted).toBe(true);
    expect(result.record.vaultId).toBe('');
    expect(result.quarantinedPath).toBeTruthy();
  });

  it('合法 JSON 但字段缺失：逐段补默认值', async () => {
    const dir = freshDir('partial-');
    writeRaw(dir, JSON.stringify({ version: 1 }));
    const store = new SiyuanSyncStore(dir);
    const result = await store.load();
    expect(result.identityUntrusted).toBe(false);
    expect(result.record).toEqual(emptyRecord());
  });

  it('非法条目丢弃、合法字段保留', async () => {
    const dir = freshDir('entries-');
    writeRaw(
      dir,
      JSON.stringify({
        version: 1,
        vaultId: 'vault-x',
        items: {
          // docId 形态非法 → 丢弃
          '00000000-0000-4000-8000-000000000002': { docId: 'not-a-doc-id', notebookId: 'x' },
          // noteId 不是 UUID → 丢弃
          'not-a-uuid': { docId: DOC_ID },
          // 合法条目
          '00000000-0000-4000-8000-000000000003': {
            docId: '20261213000000-xyz9876',
            notebookId: 'nb-9',
            hPath: '/B',
            origin: 'pull',
            state: 'synced',
            syncedHash: 'h2',
            syncedRemoteUpdated: 'u',
            syncedAt: 't',
            rebuilt: true,
            flags: { lossy: true, mediaIncomplete: true }
          }
        }
      })
    );
    const store = new SiyuanSyncStore(dir);
    const result = await store.load();
    expect(result.identityUntrusted).toBe(false);
    expect(result.record.vaultId).toBe('vault-x');
    expect(Object.keys(result.record.items)).toEqual(['00000000-0000-4000-8000-000000000003']);
    expect(result.record.items['00000000-0000-4000-8000-000000000003']).toEqual({
      docId: '20261213000000-xyz9876',
      notebookId: 'nb-9',
      hPath: '/B',
      origin: 'pull',
      state: 'synced',
      syncedHash: 'h2',
      syncedRemoteUpdated: 'u',
      syncedAt: 't',
      rebuilt: true,
      flags: { lossy: true, mediaIncomplete: true }
    });
  });
});