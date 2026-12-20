/**
 * MCP 只读工具：search_knowledge / get_note / list_notes / list_tags / list_trash / list_todos。
 * 所有工具返回 { content: [{type:'text', text: JSON}] }；
 * core 业务异常（NotFound/Conflict/InvalidPath/Validation）转为 isError 结果，
 * 其余异常向上抛出交由 SDK 处理。
 */
import { z } from 'zod';
import { SEARCH_DEFAULT_LIMIT } from '../shared/constants';
import { extractTodos } from '../shared/todo-extract';
import type { Note, NoteType } from '../shared/types';
import { CoreError } from '../core/safe-fs';
import type { ToolContext, ToolDef, ToolHandler } from './server';

/** MCP 工具统一返回结构（SDK CallToolResult 的子集） */
export interface ToolResult {
  content: Array<{ type: 'text'; text: string }>;
  isError?: boolean;
}

/** 成功结果：对象序列化为 JSON 文本 */
export function textResult(data: unknown): ToolResult {
  return { content: [{ type: 'text', text: typeof data === 'string' ? data : JSON.stringify(data, null, 2) }] };
}

/** core 业务异常 → isError 结果；非业务异常返回 null（应继续抛出） */
export function businessErrorResult(err: unknown): ToolResult | null {
  if (err instanceof CoreError) {
    return {
      content: [{ type: 'text', text: `操作失败（${err.code}）：${err.message}` }],
      isError: true
    };
  }
  return null;
}

/** 包裹 handler：业务异常转错误结果，其他异常透传 */
export function guard(handler: ToolHandler): ToolHandler {
  return async (args) => {
    try {
      return await handler(args);
    } catch (err) {
      const result = businessErrorResult(err);
      if (result) return result;
      throw err;
    }
  };
}

/** 列表用笔记摘要（不含正文，控制返回体积） */
interface NoteSummary {
  id: string;
  type: NoteType;
  title: string;
  tags: string[];
  url?: string;
  summary?: string;
  updatedAt: string;
}

function toSummary(note: Note): NoteSummary {
  return {
    id: note.meta.id,
    type: note.meta.type,
    title: note.meta.title,
    tags: note.meta.tags,
    ...(note.meta.url !== undefined ? { url: note.meta.url } : {}),
    ...(note.meta.summary !== undefined ? { summary: note.meta.summary } : {}),
    updatedAt: note.meta.updatedAt
  };
}

/** 注册全部只读工具，返回工具定义列表 */
export function registerReadTools(ctx: ToolContext): ToolDef[] {
  return [
    {
      name: 'search_knowledge',
      description:
        '全文检索本地知识库（倒排索引，中文按双字切分，多词 AND 语义）。返回命中条目的 id、得分、片段与文件相对路径。',
      inputSchema: {
        query: z.string().min(1, 'query 不能为空').describe('检索关键词，支持中英文'),
        limit: z.number().int().min(1).max(200).optional().describe('最大返回条数，默认 50')
      },
      handler: guard(async (args) => {
        const query = args['query'] as string;
        const limit = (args['limit'] as number | undefined) ?? SEARCH_DEFAULT_LIMIT;
        const hits = await ctx.search.search(query, limit);
        // 溯源：为每条命中补相对路径（并发读取失败的条目省略路径而非整体失败）
        const enriched = await Promise.all(
          hits.map(async (hit) => {
            let relativePath: string | undefined;
            try {
              relativePath = await ctx.notes.findPathById(hit.id);
            } catch {
              relativePath = undefined;
            }
            return { id: hit.id, score: hit.score, snippet: hit.snippet, relativePath };
          })
        );
        return textResult({ query, total: enriched.length, hits: enriched });
      })
    },
    {
      name: 'get_note',
      description:
        '按 id 读取笔记全文（front-matter 元数据 + Markdown 正文 + 相对路径）；已同步笔记附带 siyuan 关联信息（来源路径等），未同步为 null。',
      inputSchema: {
        id: z.string().min(1).describe('笔记 id（UUID）')
      },
      handler: guard(async (args) => {
        const id = args['id'] as string;
        const note = await ctx.notes.read(id);
        // 思源关联信息（P1-11）：只读同步记录；未同步（或无读取器）返回 null
        const association = ctx.syncReader?.getAssociation(id) ?? null;
        return textResult({
          id: note.meta.id,
          type: note.meta.type,
          title: note.meta.title,
          tags: note.meta.tags,
          url: note.meta.url,
          summary: note.meta.summary,
          favicon: note.meta.favicon,
          createdAt: note.meta.createdAt,
          updatedAt: note.meta.updatedAt,
          relativePath: note.relativePath,
          body: note.body,
          siyuan: association
        });
      })
    },
    {
      name: 'list_notes',
      description: '列出笔记摘要（按更新时间倒序），可按类型与标签过滤。',
      inputSchema: {
        type: z.enum(['note', 'link', 'video', 'music']).optional().describe('按类型过滤：note=图文笔记，link=收藏链接，video=视频条目，music=音乐条目'),
        tag: z.string().optional().describe('按标签过滤（精确匹配）'),
        limit: z.number().int().min(1).max(500).optional().describe('最大返回条数，默认 100')
      },
      handler: guard(async (args) => {
        const type = args['type'] as NoteType | undefined;
        const tag = args['tag'] as string | undefined;
        const limit = (args['limit'] as number | undefined) ?? 100;
        let notes = await ctx.notes.listAll();
        if (type) notes = notes.filter((n) => n.meta.type === type);
        if (tag) notes = notes.filter((n) => n.meta.tags.includes(tag));
        const total = notes.length;
        return textResult({ total, notes: notes.slice(0, limit).map(toSummary) });
      })
    },
    {
      name: 'list_tags',
      description: '列出全部标签及使用计数（按计数降序）。',
      inputSchema: {},
      handler: guard(async () => {
        const counter = await ctx.tags.countByTag();
        const items = [...counter.entries()]
          .map(([tag, count]) => ({ tag, count }))
          .sort((a, b) => (b.count !== a.count ? b.count - a.count : a.tag.localeCompare(b.tag, 'zh')));
        return textResult({ total: items.length, tags: items });
      })
    },
    {
      name: 'list_todos',
      description:
        '汇总全部活跃笔记（不含回收站）的未完成 GFM 清单项，可按类型与标签过滤。零写入。',
      inputSchema: {
        type: z.enum(['note', 'link', 'video', 'music']).optional().describe('按类型过滤'),
        tag: z.string().optional().describe('按标签过滤（精确匹配）')
      },
      handler: guard(async (args) => {
        const type = args['type'] as NoteType | undefined;
        const tag = args['tag'] as string | undefined;
        let notes = await ctx.notes.listAll();
        if (type) notes = notes.filter((n) => n.meta.type === type);
        if (tag) notes = notes.filter((n) => n.meta.tags.includes(tag));
        // P0 仅未完成项（!checked——与 C51 桌面待办视图口径联动说明；includeCompleted 参数列 P1）；
        // 提取口径 = shared/todo-extract 纯函数（迁移后两端同源——围栏排除/缩进折算一致）；
        // 回收站天然不含（listAll 活跃区）；noteTitle 经 id→title 映射补全
        const todos: Array<{ noteId: string; noteTitle: string; text: string; checked: boolean; indentLevel: number; orderIndex: number }> = [];
        for (const note of notes) {
          for (const item of extractTodos(note.meta.id, note.body)) {
            if (item.checked) continue;
            todos.push({
              noteId: note.meta.id,
              noteTitle: note.meta.title,
              text: item.text,
              checked: item.checked,
              indentLevel: item.indentLevel,
              orderIndex: item.orderIndex
            });
          }
        }
        return textResult({ total: todos.length, todos });
      })
    },
    {
      name: 'list_trash',
      description: '列出回收站笔记摘要（.trash/ 软删除落点，按更新时间倒序），可按类型与标签过滤。',
      inputSchema: {
        type: z.enum(['note', 'link', 'video', 'music']).optional().describe('按类型过滤'),
        tag: z.string().optional().describe('按标签过滤（精确匹配）'),
        limit: z.number().int().min(1).max(500).optional().describe('最大返回条数，默认 100')
      },
      handler: guard(async (args) => {
        const type = args['type'] as NoteType | undefined;
        const tag = args['tag'] as string | undefined;
        const limit = (args['limit'] as number | undefined) ?? 100;
        let notes = await ctx.notes.listTrash();
        if (type) notes = notes.filter((n) => n.meta.type === type);
        if (tag) notes = notes.filter((n) => n.meta.tags.includes(tag));
        const total = notes.length;
        return textResult({ total, notes: notes.slice(0, limit).map(toSummary) });
      })
    }
  ];
}