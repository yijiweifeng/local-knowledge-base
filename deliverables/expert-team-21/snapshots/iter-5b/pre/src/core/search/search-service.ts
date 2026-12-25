/**
 * SearchService：组合倒排索引与笔记服务，供 UI 与 MCP 复用。
 * - 写入端：实现 IndexWriter 接口，NoteService 保存/删除后回调 reindexDoc（增量）
 * - 只读端（独立 MCP 进程）：查询前 ensureFresh() 按文件 mtime 增量刷新，容忍陈旧（设计 C2）
 */
import { promises as fsp } from 'node:fs';
import { basename } from 'node:path';
import { NOTE_FILE_EXT, SEARCH_DEFAULT_LIMIT } from '../../shared/constants';
import type { Doc, Note, SearchHit } from '../../shared/types';
import { NotFoundError } from '../safe-fs';
import { FrontmatterCodec } from '../frontmatter';
import { IndexWriter, NoteService } from '../note-service';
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
   */
  async reindexDoc(id: string): Promise<void> {
    try {
      const note = await this.notes.read(id);
      this.index.upsert(this.toDoc(note));
      const stat = await fsp.stat(this.vault.resolveSafe(this.vault.noteRelPath(id))).catch(() => null);
      if (stat) {
        this.index.setStamp(id, stat.mtimeMs);
      }
    } catch (err) {
      if (err instanceof NotFoundError) {
        this.index.remove(id);
      } else {
        throw err;
      }
    }
    await this.index.persist();
    this.loaded = true;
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
      try {
        const raw = await fsp.readFile(abs, 'utf8');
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