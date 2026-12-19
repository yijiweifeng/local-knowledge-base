/**
 * 思源同步记录存储（设计 1.5）：<kbRoot>/.kbmeta/siyuan-sync.json。
 * - 原子写：SafeFs.atomicWrite（tmp + rename），进程被强杀不留半截 JSON；
 * - 损坏容错：解析失败或版本不符时把现场隔离为 *.corrupt-<时间戳>（不丢弃），
 *   重置为空记录并标记「身份不可信」——引擎须按设计 1.8 从思源侧
 *   custom-kb-vault-id 恢复归属后才能继续，绝不用新造的 vaultId 直接认领；
 * - 记录随知识库走（不含 Token、不含思源地址明文，只有地址指纹）；
 * - 纯 Node 实现，不依赖 electron；SafeFs 可注入以便测试。
 */
import { readFile, rename } from 'node:fs/promises';
import { join } from 'node:path';
import {
  META_DIR,
  SIYUAN_DOC_ID_PATTERN,
  SIYUAN_LAST_RUNS_MAX,
  SIYUAN_RECORD_VERSION,
  SIYUAN_SYNC_RECORD_FILE,
  UUID_PATTERN
} from '../../shared/constants';
import type { SyncAssociation, SyncRunSummary } from '../../shared/types';
import { SafeFs } from '../safe-fs';

/** 单篇笔记的同步状态项（设计 1.5 items[noteId]） */
export interface SyncItemRecord {
  /** 思源文档 ID（引擎在创建前生成，形态恒为 14 位时间戳-7 位随机） */
  docId: string;
  notebookId: string;
  /** 思源文档路径（hpath，界面徽标与来源展示用） */
  hPath: string;
  /** 关联来源：push=推送建立；pull=拉取建立 */
  origin: 'push' | 'pull';
  /** 单项生命周期状态（中断续跑按状态收敛，设计 1.4） */
  state: 'synced' | 'creating' | 'updating' | 'deleting-remote' | 'trashing-local';
  /** 上次同步时的本地内容指纹（SHA-256，字段顺序固定见设计 8） */
  syncedHash: string;
  /** 上次同步时思源侧的 updated（冲突判定基准） */
  syncedRemoteUpdated: string;
  /** 上次同步完成时间（ISO 8601 UTC） */
  syncedAt: string;
  /** 是否经 vault-id 恢复重建的关联（1.8） */
  rebuilt: boolean;
  flags: {
    /** 含不完整内容（降级转换，P0-14） */
    lossy: boolean;
    /** 媒体不完整（P0-19） */
    mediaIncomplete: boolean;
  };
}

/** 已推送媒体（assets[本地相对路径]）：下次同步据此判断是否需要重传 */
export interface SyncRecordAsset {
  sha256: string;
  size: number;
  mtimeMs: number;
  /** 思源侧资源路径（上传返回，可能因重名被内核调整） */
  remotePath: string;
}

/** 已拉取媒体（mediaLocal[思源资源路径]）：拉取方向的去重与复用依据 */
export interface SyncRecordMediaLocal {
  localRel: string;
  sha256: string;
  size: number;
}

/** 墓碑（tombstones[noteId]）：删除意图留痕，删除跟随确认与批量阈值判定用（设计 1.7） */
export interface SyncRecordTombstone {
  kind: 'local-deleted' | 'remote-deleted';
  at: string;
  /** 关联的思源文档 ID（local-deleted：待推送删除；remote-deleted：拉取侧已删） */
  docId: string;
}

/** 同步记录整体结构（version=SIYUAN_RECORD_VERSION） */
export interface SiyuanSyncRecord {
  version: number;
  /** 本知识库在思源侧的身份 ID（首次同步时生成；记录丢失后须按 1.8 恢复） */
  vaultId: string;
  /** 思源地址指纹（SHA-256，不含 Token）：换了实例即指纹不符 */
  endpointFp: string;
  /** 删除跟随信任开关（S3 初始为 false，用户确认过才置 true） */
  trust: {
    pushDeleteFollow: boolean;
    pullDeleteFollow: boolean;
  };
  /** 推送去向笔记本 ID（空串=尚未确认，命中 target-unconfirmed） */
  target: string;
  /** 拉取范围：勾选的笔记本 ID（P0-15） */
  pullScope: {
    notebookIds: string[];
  };
  items: Record<string, SyncItemRecord>;
  assets: Record<string, SyncRecordAsset>;
  mediaLocal: Record<string, SyncRecordMediaLocal>;
  tombstones: Record<string, SyncRecordTombstone>;
  /** 最近运行汇总（最多 SIYUAN_LAST_RUNS_MAX 条，含被中断的那次，P1-09） */
  lastRuns: SyncRunSummary[];
}

/** load() 结果 */
export interface SyncLoadResult {
  record: SiyuanSyncRecord;
  /** 身份不可信（记录损坏被重置）：引擎须先按 1.8 恢复 vaultId 归属 */
  identityUntrusted: boolean;
  /** 损坏记录的隔离文件路径（未损坏为 null） */
  quarantinedPath: string | null;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** 空记录（首次使用或损坏重置后的落点） */
export function emptyRecord(): SiyuanSyncRecord {
  return {
    version: SIYUAN_RECORD_VERSION,
    vaultId: '',
    endpointFp: '',
    trust: { pushDeleteFollow: false, pullDeleteFollow: false },
    target: '',
    pullScope: { notebookIds: [] },
    items: {},
    assets: {},
    mediaLocal: {},
    tombstones: {},
    lastRuns: []
  };
}

const ITEM_STATES: ReadonlyArray<SyncItemRecord['state']> = [
  'synced',
  'creating',
  'updating',
  'deleting-remote',
  'trashing-local'
];

/** 规范化单项：docId 形态不合法即丢弃该篇（下次同步会重建关联，宁可重扫不可错删） */
function normalizeItem(raw: Record<string, unknown>): SyncItemRecord | null {
  const docId = typeof raw['docId'] === 'string' ? raw['docId'] : '';
  if (!SIYUAN_DOC_ID_PATTERN.test(docId)) return null;
  const state = ITEM_STATES.includes(raw['state'] as SyncItemRecord['state'])
    ? (raw['state'] as SyncItemRecord['state'])
    : 'synced';
  const flags = isPlainObject(raw['flags']) ? raw['flags'] : {};
  return {
    docId,
    notebookId: typeof raw['notebookId'] === 'string' ? raw['notebookId'] : '',
    hPath: typeof raw['hPath'] === 'string' ? raw['hPath'] : '',
    origin: raw['origin'] === 'pull' ? 'pull' : 'push',
    state,
    syncedHash: typeof raw['syncedHash'] === 'string' ? raw['syncedHash'] : '',
    syncedRemoteUpdated: typeof raw['syncedRemoteUpdated'] === 'string' ? raw['syncedRemoteUpdated'] : '',
    syncedAt: typeof raw['syncedAt'] === 'string' ? raw['syncedAt'] : '',
    rebuilt: raw['rebuilt'] === true,
    flags: {
      lossy: flags['lossy'] === true,
      mediaIncomplete: flags['mediaIncomplete'] === true
    }
  };
}

/** 规范化整份记录：逐段校验，非法条目丢弃、缺失键补默认（容错不抛错） */
function normalizeRecord(raw: Record<string, unknown>): SiyuanSyncRecord {
  const items: Record<string, SyncItemRecord> = {};
  if (isPlainObject(raw['items'])) {
    for (const [noteId, value] of Object.entries(raw['items'])) {
      if (!UUID_PATTERN.test(noteId) || !isPlainObject(value)) continue;
      const item = normalizeItem(value);
      if (item) items[noteId] = item;
    }
  }
  const assets: Record<string, SyncRecordAsset> = {};
  if (isPlainObject(raw['assets'])) {
    for (const [relPath, value] of Object.entries(raw['assets'])) {
      if (relPath.length === 0 || relPath.includes('..') || !isPlainObject(value)) continue;
      const remotePath = typeof value['remotePath'] === 'string' ? value['remotePath'] : '';
      if (remotePath.length === 0) continue;
      assets[relPath] = {
        sha256: typeof value['sha256'] === 'string' ? value['sha256'] : '',
        size: typeof value['size'] === 'number' ? value['size'] : 0,
        mtimeMs: typeof value['mtimeMs'] === 'number' ? value['mtimeMs'] : 0,
        remotePath
      };
    }
  }
  const mediaLocal: Record<string, SyncRecordMediaLocal> = {};
  if (isPlainObject(raw['mediaLocal'])) {
    for (const [remotePath, value] of Object.entries(raw['mediaLocal'])) {
      if (remotePath.length === 0 || !isPlainObject(value)) continue;
      const localRel = typeof value['localRel'] === 'string' ? value['localRel'] : '';
      if (localRel.length === 0) continue;
      mediaLocal[remotePath] = {
        localRel,
        sha256: typeof value['sha256'] === 'string' ? value['sha256'] : '',
        size: typeof value['size'] === 'number' ? value['size'] : 0
      };
    }
  }
  const tombstones: Record<string, SyncRecordTombstone> = {};
  if (isPlainObject(raw['tombstones'])) {
    for (const [noteId, value] of Object.entries(raw['tombstones'])) {
      if (!UUID_PATTERN.test(noteId) || !isPlainObject(value)) continue;
      const kind = value['kind'] === 'remote-deleted' ? 'remote-deleted' : value['kind'] === 'local-deleted' ? 'local-deleted' : null;
      if (kind === null) continue;
      tombstones[noteId] = {
        kind,
        at: typeof value['at'] === 'string' ? value['at'] : '',
        docId: typeof value['docId'] === 'string' ? value['docId'] : ''
      };
    }
  }
  const pullScopeRaw = isPlainObject(raw['pullScope']) ? raw['pullScope'] : {};
  const trustRaw = isPlainObject(raw['trust']) ? raw['trust'] : {};
  const lastRuns = Array.isArray(raw['lastRuns'])
    ? raw['lastRuns'].filter(isPlainObject).slice(-SIYUAN_LAST_RUNS_MAX)
    : [];
  return {
    version: SIYUAN_RECORD_VERSION,
    vaultId: typeof raw['vaultId'] === 'string' ? raw['vaultId'] : '',
    endpointFp: typeof raw['endpointFp'] === 'string' ? raw['endpointFp'] : '',
    trust: {
      pushDeleteFollow: trustRaw['pushDeleteFollow'] === true,
      pullDeleteFollow: trustRaw['pullDeleteFollow'] === true
    },
    target: typeof raw['target'] === 'string' ? raw['target'] : '',
    pullScope: {
      notebookIds: Array.isArray(pullScopeRaw['notebookIds'])
        ? pullScopeRaw['notebookIds'].filter((id): id is string => typeof id === 'string' && id.length > 0)
        : []
    },
    items,
    assets,
    mediaLocal,
    tombstones,
    lastRuns: lastRuns as unknown as SyncRunSummary[]
  };
}

export class SiyuanSyncStore {
  private readonly filePath: string;
  private readonly fs: SafeFs;
  private record: SiyuanSyncRecord = emptyRecord();
  private untrusted = false;

  constructor(kbRoot: string, fs: SafeFs = new SafeFs()) {
    this.filePath = join(kbRoot, META_DIR, SIYUAN_SYNC_RECORD_FILE);
    this.fs = fs;
  }

  /** 记录文件路径（.kbmeta/siyuan-sync.json） */
  getFilePath(): string {
    return this.filePath;
  }

  /**
   * 加载同步记录：
   * - 文件不存在 → 空记录（全新知识库，身份正常，首次同步生成 vaultId）；
   * - 解析失败 / 版本不符 → 隔离现场为 *.corrupt-<时间戳>（不丢弃），
   *   重置空记录并标记身份不可信；
   * - 其余文件错误（占用/权限）→ 抛错，不猜测内容。
   */
  async load(): Promise<SyncLoadResult> {
    let text: string | null = null;
    try {
      text = await readFile(this.filePath, 'utf8');
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err;
      text = null;
    }
    if (text === null) {
      this.record = emptyRecord();
      this.untrusted = false;
      return { record: this.record, identityUntrusted: false, quarantinedPath: null };
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
    if (
      !isPlainObject(parsed) ||
      parsed['version'] !== SIYUAN_RECORD_VERSION
    ) {
      const moved = await this.quarantine();
      this.record = emptyRecord();
      this.untrusted = true;
      return { record: this.record, identityUntrusted: true, quarantinedPath: moved };
    }
    this.record = normalizeRecord(parsed);
    this.untrusted = false;
    return { record: this.record, identityUntrusted: false, quarantinedPath: null };
  }

  /** 把损坏/版本不符的记录移到 *.corrupt-<时间戳>（保留现场）；失败返回 null */
  private async quarantine(): Promise<string | null> {
    const target = `${this.filePath}.corrupt-${new Date().toISOString().replace(/[:.]/g, '-')}`;
    try {
      await rename(this.filePath, target);
      return target;
    } catch {
      return null;
    }
  }

  /** 原子写盘（tmp + rename）；version 恒为当前结构版本 */
  async save(): Promise<void> {
    this.record.version = SIYUAN_RECORD_VERSION;
    await this.fs.atomicWrite(this.filePath, JSON.stringify(this.record, null, 2));
  }

  /**
   * 当前记录（内部对象引用）：调用方可直接修改，改完必须 save() 落盘；
   * 需要隔离副本时自行 structuredClone。
   */
  getRecord(): SiyuanSyncRecord {
    return this.record;
  }

  /** 笔记 → 思源关联（界面徽标与 MCP 只读返回用；无关联返回 undefined） */
  getAssociation(noteId: string): SyncAssociation | undefined {
    const item = this.record.items[noteId];
    if (!item || item.docId.length === 0) return undefined;
    return {
      docId: item.docId,
      notebookId: item.notebookId,
      hPath: item.hPath,
      origin: item.origin,
      syncedAt: item.syncedAt,
      lossy: item.flags.lossy,
      mediaIncomplete: item.flags.mediaIncomplete
    };
  }

  /** 身份是否不可信（记录损坏重置后为 true，引擎恢复 vaultId 归属后调 markIdentityTrusted） */
  isIdentityUntrusted(): boolean {
    return this.untrusted;
  }

  /** 引擎完成 vaultId 恢复（1.8）后标记身份可信 */
  markIdentityTrusted(): void {
    this.untrusted = false;
  }
}