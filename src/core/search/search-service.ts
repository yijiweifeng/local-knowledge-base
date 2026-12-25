/**
 * SearchService：组合倒排索引与笔记服务，供 UI 与 MCP 复用。
 * - 写入端：实现 IndexWriter 接口，NoteService 保存/删除后回调 reindexDoc（增量）
 * - 只读端（独立 MCP 进程）：查询前 ensureFresh() 按文件 mtime 增量刷新，容忍陈旧（设计 C2）
 *
 * iter-5b D-1 受控修复（OPEN-DECISIONS D-1 裁决「受控变更修复」——加密承诺披露窗口矛盾闭合）：
 * 加密笔记的索引终态语义 = 占位 doc（标题词族「加密笔记」/body 零明文），与 reindexAll→listAll
 * 占位面同形（system-design §1.5「占位 title 入索引面——零新增机制」核验登记面闭合）。三收敛点：
 * ① reindexDoc 加密面（会话密钥在透明解密 encrypted=true / 锁定态 EncryptedNoteError 零密钥面）
 * → 占位 doc，零明文入索引（闭合 encrypt 写路径 + updateEncrypted 再加密编辑路径双泄漏面）；
 * ② refreshChanged 密文面（哨兵先判，parseFull 对密文零触达——「front-matter 缺少 id」异常面在册）
 * → 占位 doc 替换陈旧明文条目 + stamp 推进至密文 mtime（闭合应用懒刷新面 + MCP 长驻进程内存陈旧面）；
 * ③ 非密文解析失败（损坏文件）仍零行为变化跳过（D-1 范围外不扩修复面）。
 * 披露词族「密文对外部工具与 MCP 不可读。」修复后为真（搜索/切换器/MCP 三面零陈旧明文片段）。
 */
import { promises as fsp } from 'node:fs';
import { basename } from 'node:path';
import { NOTE_FILE_EXT, SEARCH_DEFAULT_LIMIT } from '../../shared/constants';
import type { Doc, Note, SearchHit } from '../../shared/types';
import { NotFoundError } from '../safe-fs';
import { FrontmatterCodec } from '../frontmatter';
// iter-5b D-1 受控修复：加密哨兵判别 + 锁定态错误 + 占位 meta 单一来源（note-crypto 纯叶子模块
// 零循环依赖；encryptedPlaceholderMeta 与 note-service listAll 占位面同源——标题词族零双源漂移）
import { isEncryptedFile, EncryptedNoteError } from '../note-crypto';
import { IndexWriter, NoteService, encryptedPlaceholderMeta } from '../note-service';
import { VaultService } from '../vault';
import { InvertedIndex } from './index';

export class SearchService implements IndexWriter {
  private readonly index: InvertedIndex;
  /** 索引是否已从磁盘加载（懒加载） */
  private loaded = false;
  private readonly codec: FrontmatterCodec;

  constructor(
    private readonly vault: VaultService,
    private readonly notes: NoteService,
    indexDir: string
  ) {
    this.index = new InvertedIndex(indexDir, vault.getRootDir());
    this.codec = new FrontmatterCodec();
  }

  /** 暴露底层索引（MCP 状态展示等场景） */
  getIndex(): InvertedIndex {
    return this.index;
  }

  /** 笔记 → 索引文档：正文 + 标题/摘要/标签/URL 全部参与分词 */
  private toDoc(note: Note): Doc {
    const { meta, body } = note;
    const content = [meta.summary ?? '', meta.tags.join(' '), meta.url ?? '', body].join('\n');
    return { id: meta.id, title: meta.title, content, updatedAt: meta.updatedAt };
  }

  /** 全量重建索引并持久化 */
  async reindexAll(): Promise<void> {
    const notes = await this.notes.listAll();
    const docs = notes.map((n) => this.toDoc(n));
    await this.index.buildAll(docs);
    // 记录当前文件 mtime 戳，避免刷新时误判为已变更
    const files = await this.vault.listNoteFiles();
    for (const rel of files) {
      const id = basename(rel, NOTE_FILE_EXT);
      const stat = await fsp.stat(this.vault.resolveSafe(rel)).catch(() => null);
      if (stat) {
        this.index.setStamp(id, stat.mtimeMs);
      }
    }
    await this.index.persist();
    this.loaded = true;
  }

  /**
   * IndexWriter 契约：单文档增量重建。
   * 笔记已删除时执行「从索引移除」（接口约定，见 note-service.ts）。
   * iter-5b D-1 受控修复：加密面收敛占位 doc 零明文入索引——会话密钥在（透明解密
   * note.encrypted=true：encrypt 写路径/updateEncrypted 再加密编辑路径）与锁定态
   * （EncryptedNoteError 零密钥面：MCP/他进程/锁定会话）双分支同收敛占位（设计终态语义
   * = 占位条目，与 reindexAll→listAll 同形零新增机制）。
   */
  async reindexDoc(id: string): Promise<void> {
    const rel = this.vault.noteRelPath(id);
    const abs = this.vault.resolveSafe(rel);
    try {
      const note = await this.notes.read(id);
      const stat = await fsp.stat(abs).catch(() => null);
      if (note.encrypted === true) {
        // 会话密钥在透明解密面——密文笔记零明文入索引（占位 doc 收敛）
        this.index.upsert(this.encryptedPlaceholderDoc(id, stat?.mtimeMs ?? Date.now(), rel, abs));
      } else {
        this.index.upsert(this.toDoc(note));
      }
      if (stat) {
        this.index.setStamp(id, stat.mtimeMs);
      }
    } catch (err) {
      if (err instanceof NotFoundError) {
        this.index.remove(id);
      } else if (err instanceof EncryptedNoteError) {
        // D-1：锁定态密文（零密钥面）——占位替换陈旧明文条目（零明文泄漏；与 encrypted=true 分支同收敛）
        const stat = await fsp.stat(abs).catch(() => null);
        this.index.upsert(this.encryptedPlaceholderDoc(id, stat?.mtimeMs ?? Date.now(), rel, abs));
        if (stat) {
          this.index.setStamp(id, stat.mtimeMs);
        }
      } else {
        throw err;
      }
    }
    await this.index.persist();
    this.loaded = true;
  }

  /**
   * iter-5b D-1 受控修复：加密占位 doc 单点构造（同步——调用方提供 mtime/rel/abs）。
   * meta 与 note-service.encryptedPlaceholder 同形（encryptedPlaceholderMeta 单一来源——标题
   * 词族「加密笔记」零双源漂移）；Doc 形状与 reindexAll→listAll→toDoc 同构（body='' 零明文
   * 分词面——system-design §1.5「占位 title 入索引面」核验登记面闭合）。
   */
  private encryptedPlaceholderDoc(id: string, mtimeMs: number, rel: string, abs: string): Doc {
    const iso = new Date(mtimeMs).toISOString();
    const meta = encryptedPlaceholderMeta(id, iso);
    return this.toDoc({ meta, body: '', relativePath: rel, absolutePath: abs });
  }

  /**
   * 确保索引新鲜：首次调用懒加载；之后按文件 mtime 增量同步
   * （新增/修改/删除）。供只读端（独立 MCP）在每次查询前调用。
   */
  async ensureFresh(): Promise<void> {
    if (!this.loaded) {
      this.loaded = true;
      const ok = await this.index.load();
      if (!ok || this.index.isEmpty()) {
        await this.reindexAll();
        return;
      }
    }
    await this.refreshChanged();
  }

  /** 按 mtime 戳对比，增量同步新增/修改/删除的文档 */
  private async refreshChanged(): Promise<void> {
    const files = await this.vault.listNoteFiles();
    const seen = new Set<string>();
    let dirty = false;

    for (const rel of files) {
      const id = basename(rel, NOTE_FILE_EXT);
      seen.add(id);
      const abs = this.vault.resolveSafe(rel);
      const stat = await fsp.stat(abs).catch(() => null);
      if (!stat) continue;
      if (this.index.getStamp(id) === stat.mtimeMs && this.index.hasDoc(id)) {
        continue;
      }
      let raw: string;
      try {
        raw = await fsp.readFile(abs, 'utf8');
      } catch {
        // 文件读取失败跳过，不阻断检索（零行为变化）
        continue;
      }
      // iter-5b D-1 受控修复：密文面占位替换陈旧明文条目——哨兵先判，parseFull 对密文零触达
      //（「front-matter 缺少 id」异常面在册——rig-forensic-stale 实证 cipherParseFullBehavior）；
      // stamp 推进至密文 mtime（占位 doc 后续刷新稳定 skip——重复刷新零 churn）。非密文解析失败
      //（损坏文件）仍零行为变化跳过（D-1 范围外不扩修复面）。闭合应用懒刷新面 + MCP 长驻进程
      // 内存陈旧面（共享索引目录 bin.ts:118——ensureFresh→refreshChanged 同谱收敛）。
      if (isEncryptedFile(raw)) {
        this.index.upsert(this.encryptedPlaceholderDoc(id, stat.mtimeMs, rel, abs));
        this.index.setStamp(id, stat.mtimeMs);
        dirty = true;
        continue;
      }
      try {
        const { meta, body } = this.codec.parseFull(raw);
        this.index.upsert(this.toDoc({ meta, body, relativePath: rel, absolutePath: abs }));
        this.index.setStamp(id, stat.mtimeMs);
        dirty = true;
      } catch {
        // 单个坏文件跳过，不阻断检索
        continue;
      }
    }

    // 磁盘已删除但索引仍存在的文档 → 移除
    for (const id of this.index.ids()) {
      if (!seen.has(id)) {
        this.index.remove(id);
        dirty = true;
      }
    }

    if (dirty) {
      await this.index.persist();
    }
  }

  /**
   * 全文检索：tokenize → 倒排交集 → 片段/得分。
   * 1 万条量级下为纯内存操作，满足 < 1s 验收（设计 C4）。
   */
  async search(q: string, limit: number = SEARCH_DEFAULT_LIMIT): Promise<SearchHit[]> {
    await this.ensureFresh();
    const trimmed = q.trim();
    if (trimmed.length === 0) return [];
    return this.index.query(trimmed).slice(0, limit);
  }
}