/**
 * LinkService：链接条目 CRUD。
 * 抓取能力通过 LinkFetcher 接口注入（core 不依赖主进程实现，MCP 进程可传 null 跳过抓取）。
 * 抓取失败由调用方降级为 fallbackManual 手动填写（PRD 默认决策）。
 */
import { randomUUID } from 'node:crypto';
import type { FetchMeta, FrontMatter, Note } from '../shared/types';
import { NotFoundError, ValidationError } from './safe-fs';
import { NoteService } from './note-service';

/** 网页抓取器接口（main/link-fetcher 实现；MCP 独立进程可不注入） */
export interface LinkFetcher {
  /** 抓取 URL 元信息；失败/超时返回 null（触发手动降级） */
  fetchMeta(url: string): Promise<FetchMeta | null>;
}

/** URL 基本合法性校验 */
function isValidUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export class LinkService {
  constructor(
    private readonly notes: NoteService,
    private readonly fetcher: LinkFetcher | null = null
  ) {}

  /**
   * 从 URL 收藏链接：优先用 fetcher 抓取补全标题/摘要/favicon，
   * 抓取结果与用户已填字段合并（用户输入优先）。
   */
  async saveFromUrl(url: string, meta: Partial<FrontMatter>): Promise<Note> {
    const trimmed = url.trim();
    if (!isValidUrl(trimmed)) {
      throw new ValidationError(`非法的链接地址: ${url}`);
    }

    let fetched: FetchMeta | null = null;
    if (this.fetcher) {
      fetched = await this.fetcher.fetchMeta(trimmed);
    }

    const note: Note = {
      meta: {
        id: meta.id && meta.id.length > 0 ? meta.id : randomUUID(),
        type: 'link',
        title: (meta.title && meta.title.trim()) || fetched?.title || trimmed,
        tags: meta.tags ?? [],
        url: trimmed,
        summary: meta.summary ?? fetched?.summary,
        favicon: meta.favicon ?? fetched?.favicon,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      body: meta.summary ? `> ${meta.summary.split('\n').join('\n> ')}\n` : '',
      relativePath: '',
      absolutePath: undefined
    };
    if (note.meta.title.trim().length === 0) {
      throw new ValidationError('链接标题不能为空');
    }
    return this.notes.create(note);
  }

  /**
   * 手动降级保存：抓取失败时由用户填写标题/摘要后调用。
   * type 固定为 link；url 必填。
   */
  async fallbackManual(meta: FrontMatter): Promise<Note> {
    if (!meta.url || !isValidUrl(meta.url)) {
      throw new ValidationError('手动收藏链接必须提供合法 URL');
    }
    const note: Note = {
      meta: {
        ...meta,
        id: meta.id && meta.id.length > 0 ? meta.id : randomUUID(),
        type: 'link',
        title: meta.title.trim(),
        tags: meta.tags ?? [],
        createdAt: meta.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      body: meta.summary ? `> ${meta.summary.split('\n').join('\n> ')}\n` : '',
      relativePath: '',
      absolutePath: undefined
    };
    if (note.meta.title.trim().length === 0) {
      throw new ValidationError('链接标题不能为空');
    }
    return this.notes.create(note);
  }

  /** 按 id 更新链接条目的标签/摘要/备注 */
  async updateLinkMeta(id: string, patch: { tags?: string[]; summary?: string; title?: string }): Promise<Note> {
    const existing = await this.notes.read(id).catch((err: unknown) => {
      if (err instanceof NotFoundError) throw err;
      throw err;
    });
    return this.notes.update(
      id,
      {
        ...existing,
        meta: {
          ...existing.meta,
          ...(patch.title !== undefined ? { title: patch.title } : {}),
          ...(patch.tags !== undefined ? { tags: patch.tags } : {}),
          ...(patch.summary !== undefined ? { summary: patch.summary } : {})
        }
      },
      // 调用方未持有 mtime 时，用刚读到的文件状态作为基准（读-改窗口极小）
      await this.currentMtimeOf(id)
    );
  }

  /** 读取笔记当前文件 mtime（update 乐观锁基准） */
  private async currentMtimeOf(id: string): Promise<number> {
    const { mtimeMs } = await this.notes.readWithMtime(id);
    return mtimeMs;
  }
}