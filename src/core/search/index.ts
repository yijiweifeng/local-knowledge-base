/**
 * InvertedIndex：进程内常驻内存倒排索引。
 * - 冷启动全量重建（buildAll），万级 Markdown < 1s（设计 C4）
 * - 序列化到 userData/index/<hashOfKbRoot>.idx.json（按知识库路径分库，设计 C2）
 * - 写入端增量更新（upsert/remove + persist），只读端容忍陈旧、按需刷新
 */
import { createHash } from 'node:crypto';
import { promises as fsp } from 'node:fs';
import { join } from 'node:path';
import { INDEX_FILE_VERSION, SNIPPET_RADIUS } from '../../shared/constants';
import type { Doc, SearchHit } from '../../shared/types';
import { Tokenizer } from './tokenizer';

/** 索引文件磁盘结构 */
interface IndexFile {
  version: number;
  /** 构建时间（ISO），用于陈旧检测 */
  builtAt: string;
  /** id → 文档 */
  docs: Record<string, Doc>;
  /** id → 文件 mtime（毫秒），用于增量刷新对比 */
  stamps: Record<string, number>;
  /** token → 文档 id 列表 */
  postings: Record<string, string[]>;
}

/** 查询内部命中（含得分明细） */
interface ScoredDoc {
  id: string;
  score: number;
}

export class InvertedIndex {
  /** 倒排表：token → 文档 id 集合 */
  private postings = new Map<string, Set<string>>();
  /** 文档存储：id → Doc（片段生成用） */
  private docs = new Map<string, Doc>();
  /** 文件 mtime 戳：id → mtimeMs（增量刷新判断用） */
  private stamps = new Map<string, number>();
  /** 索引文件绝对路径（userData/index/<hash>.idx.json） */
  readonly dbPath: string;

  private readonly tokenizer = new Tokenizer();

  constructor(
    indexDir: string,
    kbRoot: string
  ) {
    this.dbPath = join(indexDir, `${InvertedIndex.hashKey(kbRoot)}.idx.json`);
  }

  /** 知识库路径 → 索引文件名 hash（FNV 风格的 sha256 前 16 位） */
  private static hashKey(value: string): string {
    const normalized = value.replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase();
    return createHash('sha256').update(normalized).digest('hex').slice(0, 16);
  }

  /** 全量重建索引（写入端：应用启动 / 手动重建） */
  async buildAll(docs: Doc[]): Promise<void> {
    this.postings.clear();
    this.docs.clear();
    this.stamps.clear();
    for (const doc of docs) {
      this.addDocLocked(doc);
    }
  }

  /** 单文档加入倒排表 */
  private addDocLocked(doc: Doc): void {
    this.docs.set(doc.id, doc);
    const tokens = this.tokenizer.tokenize(`${doc.title}\n${doc.content}`);
    const seen = new Set(tokens);
    for (const token of seen) {
      let set = this.postings.get(token);
      if (!set) {
        set = new Set<string>();
        this.postings.set(token, set);
      }
      set.add(doc.id);
    }
  }

  /**
   * 尝试从磁盘加载索引。
   * @returns true=加载成功；false=文件缺失/损坏/版本不符（调用方应全量重建）
   */
  async load(): Promise<boolean> {
    try {
      const raw = await fsp.readFile(this.dbPath, 'utf8');
      const parsed = JSON.parse(raw) as IndexFile;
      if (parsed.version !== INDEX_FILE_VERSION || typeof parsed.docs !== 'object' || parsed.docs === null) {
        return false;
      }
      this.postings.clear();
      this.docs.clear();
      this.stamps.clear();
      for (const [id, doc] of Object.entries(parsed.docs)) {
        if (doc && typeof doc.id === 'string') {
          this.docs.set(id, doc);
        }
      }
      for (const [token, ids] of Object.entries(parsed.postings ?? {})) {
        this.postings.set(token, new Set(ids));
      }
      for (const [id, mtime] of Object.entries(parsed.stamps ?? {})) {
        this.stamps.set(id, mtime);
      }
      this.builtAt = typeof parsed.builtAt === 'string' ? parsed.builtAt : '';
      return true;
    } catch {
      return false;
    }
  }

  /** 增量更新单文档（写入端：笔记保存后回调） */
  upsert(doc: Doc): void {
    this.remove(doc.id);
    this.addDocLocked(doc);
  }

  /** 从索引移除文档（写入端：笔记删除后回调） */
  remove(id: string): void {
    if (!this.docs.delete(id)) {
      return;
    }
    this.stamps.delete(id);
    for (const [token, set] of this.postings) {
      if (set.delete(id) && set.size === 0) {
        this.postings.delete(token);
      }
    }
  }

  /** 记录/更新文档的文件 mtime 戳 */
  setStamp(id: string, mtimeMs: number): void {
    this.stamps.set(id, mtimeMs);
  }

  /** 读取文档 mtime 戳；无记录返回 -1 */
  getStamp(id: string): number {
    return this.stamps.get(id) ?? -1;
  }

  /** 索引中是否存在该文档 */
  hasDoc(id: string): boolean {
    return this.docs.has(id);
  }

  /** 索引是否为空（无文档且无倒排项） */
  isEmpty(): boolean {
    return this.docs.size === 0;
  }

  /** 索引内全部文档 id（增量刷新时对比磁盘用） */
  ids(): string[] {
    return [...this.docs.keys()];
  }

  /** 文档数 */
  get docCount(): number {
    return this.docs.size;
  }

  /** 索引构建时间（无索引返回空串） */
  getBuiltAt(): string {
    return this.builtAt;
  }

  private builtAt = '';

  /**
   * 查询：term 分词后按 AND 语义求交集；得分 = 命中的不同 token 数 + 标题命中加成。
   * @returns 命中列表（按得分降序、id 字典序稳定排序）
   */
  query(term: string): SearchHit[] {
    const tokens = [...new Set(this.tokenizer.tokenize(term))];
    if (tokens.length === 0) return [];

    // 逐 token 求交集，空则提前退出
    let candidates: Set<string> | null = null;
    for (const token of tokens) {
      const set = this.postings.get(token);
      if (!set || set.size === 0) {
        return [];
      }
      if (candidates === null) {
        candidates = new Set(set);
      } else {
        for (const id of candidates) {
          if (!set.has(id)) candidates.delete(id);
        }
      }
      if (candidates.size === 0) return [];
    }

    // 打分：token 命中数（交集语义下恒为 tokens.length）+ 标题包含加成
    if (candidates === null) return [];
    const scored: ScoredDoc[] = [];
    for (const id of candidates) {
      const doc = this.docs.get(id);
      if (!doc) continue;
      let score = tokens.length;
      const titleLower = doc.title.toLowerCase();
      for (const token of tokens) {
        if (titleLower.includes(token)) {
          score += 2;
          break;
        }
      }
      scored.push({ id, score });
    }

    scored.sort((a, b) => (b.score !== a.score ? b.score - a.score : a.id.localeCompare(b.id)));
    return scored.map((s) => {
      const doc = this.docs.get(s.id);
      return {
        id: s.id,
        score: s.score,
        snippet: doc ? InvertedIndex.buildSnippet(doc, tokens) : ''
      };
    });
  }

  /** 命中片段：定位首个命中 token，取前后 SNIPPET_RADIUS 字符上下文 */
  private static buildSnippet(doc: Doc, tokens: string[]): string {
    const content = doc.content;
    const lower = content.toLowerCase();
    let first = -1;
    for (const token of tokens) {
      const idx = lower.indexOf(token);
      if (idx >= 0 && (first === -1 || idx < first)) {
        first = idx;
      }
    }
    if (first === -1) {
      // 标题命中等场景：退化为文档开头片段
      return content.slice(0, SNIPPET_RADIUS * 2).replace(/\s+/g, ' ').trim();
    }
    const start = Math.max(0, first - SNIPPET_RADIUS);
    const end = Math.min(content.length, first + SNIPPET_RADIUS);
    const prefix = start > 0 ? '…' : '';
    const suffix = end < content.length ? '…' : '';
    return `${prefix}${content.slice(start, end).replace(/\s+/g, ' ').trim()}${suffix}`;
  }

  /** 持久化索引到磁盘（tmp + rename 原子写） */
  async persist(): Promise<void> {
    const docs: Record<string, Doc> = {};
    for (const [id, doc] of this.docs) {
      docs[id] = doc;
    }
    const stamps: Record<string, number> = {};
    for (const [id, mtime] of this.stamps) {
      stamps[id] = mtime;
    }
    const postings: Record<string, string[]> = {};
    for (const [token, set] of this.postings) {
      postings[token] = [...set];
    }
    const file: IndexFile = {
      version: INDEX_FILE_VERSION,
      builtAt: new Date().toISOString(),
      docs,
      stamps,
      postings
    };
    this.builtAt = file.builtAt;
    await fsp.mkdir(join(this.dbPath, '..'), { recursive: true });
    const tmp = `${this.dbPath}.${process.pid}.${Date.now()}.tmp`;
    await fsp.writeFile(tmp, JSON.stringify(file));
    try {
      await fsp.rename(tmp, this.dbPath);
    } catch (err) {
      await fsp.rm(tmp, { force: true }).catch(() => undefined);
      throw err;
    }
  }
}