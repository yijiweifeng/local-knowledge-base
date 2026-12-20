/**
 * 测试 fixture：在 os.tmpdir() 下创建隔离的知识库环境，测试后清理。
 * 仅供 __tests__ 使用，不属于产品代码。
 */
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { VaultService } from '../vault';
import { SafeFs } from '../safe-fs';
import { NoteService } from '../note-service';
import { HistoryService } from '../history-service';
import { SearchService } from '../search/search-service';
import { TagService } from '../tag-service';
import { MediaService } from '../media-service';
import { StorageService } from '../storage-service';
import { SiyuanSyncStore } from '../siyuan/siyuan-sync-store';
import { BulkService } from '../bulk/bulk-service';
import { ExportService } from '../bulk/export-service';
import { PrefsService } from '../prefs-service';
import { TemplateService } from '../template-service';
import { BackupService } from '../backup-service';
import { ImportService } from '../import-service';
import { TagGovernanceService } from '../tag-governance-service';
import { RenameRefsService } from '../rename-refs-service';
import { FrontmatterCodec } from '../frontmatter';

export interface TestEnv {
  /** 知识库根目录（绝对路径） */
  root: string;
  /** 索引目录（模拟 userData/index） */
  indexDir: string;
  vault: VaultService;
  safeFs: SafeFs;
  notes: NoteService;
  search: SearchService;
  tags: TagService;
  media: MediaService;
  storage: StorageService;
  /** 同步记录存储（.kbmeta/siyuan-sync.json；引擎测试与管理器测试共用） */
  syncStore: SiyuanSyncStore;
  /** 批量服务（移入回收站/打标/还原/回收站计数；0.7.0 增量装配） */
  bulk: BulkService;
  /** 批量导出服务（0.7.0 增量装配；导出目录由测试另建 os.tmpdir() 临时目录） */
  exporter: ExportService;
  /** 置顶与最近存储（.kbmeta/prefs.json；0.8.0 C25 增量装配） */
  prefs: PrefsService;
  /** 版本历史快照（.kbmeta/history/；0.10.0 C05 增量装配，钩子已晚注入 notes） */
  history: HistoryService;
  /** 笔记模板（.kbmeta/templates/；0.10.0 C04 增量装配） */
  templates: TemplateService;
  /** 一键全库备份与还原（0.11.0 批次 4 C06 增量装配；notes/history 注入，备份目录由测试另建 os.tmpdir() 临时目录） */
  backup: BackupService;
  /** 导入生态（0.11.0 批次 4 C10 增量装配；notes/media/codec 注入，导入源目录由测试另建 os.tmpdir() 临时目录） */
  importer: ImportService;
  /** 标签治理（0.12.0 批次 5-1 C40 增量装配；notes/codec 注入——与 main/ipc-handlers 装配同源） */
  tagGovernance: TagGovernanceService;
  /** 重命名引用同步（0.13.0 批次 5-2 C43 增量装配；notes 注入——与 main/ipc-handlers 装配同源） */
  renameRefs: RenameRefsService;
  /** 删除临时目录 */
  cleanup(): Promise<void>;
}

/** 创建完整的临时知识库环境（core 服务全量装配，与 ipc-handlers.createCoreServices 一致） */
export async function createTestEnv(): Promise<TestEnv> {
  const root = await mkdtemp(join(tmpdir(), 'kb-qa-test-'));
  const indexDir = join(root, '.qa-index');
  const vault = new VaultService(root);
  await vault.init();
  const safeFs = new SafeFs();
  const notes = new NoteService(vault, safeFs);
  const search = new SearchService(vault, notes, indexDir);
  notes.setIndexWriter(search);
  // 版本历史快照装配（0.10.0 C05；与 ipc-handlers.createCoreServices 同序：notes 先建、history 后建、晚注入）
  const history = new HistoryService(root, notes);
  notes.setHistoryHook(history);
  const tags = new TagService(notes);
  const media = new MediaService(vault, safeFs);
  const storage = new StorageService(vault, history);
  const syncStore = new SiyuanSyncStore(root);
  await syncStore.load();
  // 批量操作服务装配（0.7.0；与 main/ipc-handlers 的 BulkManager 装配同源：vault/notes/safeFs 注入）
  // 0.10.0 C27 增量：history 传参注入（打标任务前快照与撤销还原；与 BulkManager.makeServices 同源）
  const bulk = new BulkService(vault, notes, history);
  const exporter = new ExportService(vault, notes, safeFs);
  // 笔记模板装配（0.10.0 C04；与 main/ipc-handlers 的 createCoreServices 装配同源）
  const templates = new TemplateService(root);
  // 置顶与最近存储装配（0.8.0 C25；与 main/ipc-handlers 的 createCoreServices 装配同源）
  const prefs = new PrefsService(root);
  await prefs.load();
  // 一键全库备份装配（0.11.0 C06；与 main/ipc-handlers 的 createCoreServices 装配同源——notes/history 注入，
  // appVersion 以测试值替代 app.getVersion()）；0.14.0 批次 3 C58：prefs 注入同步（成功终态
  // lastBackupAt 记录编排可测——与 createCoreServices 装配同源纪律）
  const backup = new BackupService(root, { notes, history, appVersion: 'test', safeFs, prefs });
  // 导入生态装配（0.11.0 C10；与 main/ipc-handlers 的 createCoreServices 装配同源——notes/media/codec 注入）
  const importer = new ImportService(root, { notes, media, codec: new FrontmatterCodec() });
  // 标签治理装配（0.12.0 批次 5-1 C40；与 main/ipc-handlers 的 createCoreServices 装配同源——notes/codec 注入）
  const tagGovernance = new TagGovernanceService(notes, new FrontmatterCodec());
  // 重命名引用同步装配（0.13.0 批次 5-2 C43；与 main/ipc-handlers 的 createCoreServices 装配同源——notes 注入）
  const renameRefs = new RenameRefsService(notes);
  return {
    root,
    indexDir,
    vault,
    safeFs,
    notes,
    search,
    tags,
    media,
    storage,
    syncStore,
    bulk,
    exporter,
    prefs,
    history,
    templates,
    backup,
    importer,
    tagGovernance,
    renameRefs,
    cleanup: async () => {
      await rm(root, { recursive: true, force: true, maxRetries: 3 }).catch(() => undefined);
    }
  };
}