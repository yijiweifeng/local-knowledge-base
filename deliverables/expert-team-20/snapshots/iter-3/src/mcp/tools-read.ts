/**
 * MCP 只读工具：search_knowledge / get_note / list_notes / list_tags / list_todos / list_trash /
 * get_backlinks / random_note（后两者 0.14.0 批次 3 C57 第二批——全只读，工具 11→13）。
 * 所有工具返回 { content: [{type:'text', text: JSON}] }；
 * core 业务异常（NotFound/Conflict/InvalidPath/Validation）转为 isError 结果，
 * 其余异常向上抛出交由 SDK 处理。
 */
import { z } from 'zod';
import { SEARCH_DEFAULT_LIMIT } from '../shared/constants';
import { extractTodos } from '../shared/todo-extract';
import { buildLinkGraph } from '../shared/wiki-links';
import { pickRandomNote } from '../shared/random-review';
import { parseSearchSyntax, filterHitsBySyntax, buildOperatorHits } from '../shared/search-syntax';
import type { CustomAttrValue, Note, NoteType, SearchHit } from '../shared/types';
import { CoreError, NotFoundError } from '../core/safe-fs';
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
  /** 自定义属性（0.17.0 批次 1 C83 §3.7——仅非空时携带；list_notes/list_trash 共用本摘要） */
  customAttributes?: Record<string, CustomAttrValue>;
  updatedAt: string;
}

/** 自定义属性输出判据（C83 §3.7）：仅非空时携带——只增可选字段缺省零回归
 *  （url/summary 可选键先例同构纪律；undefined 值经 JSON.stringify 天然省略） */
function nonEmptyCustomAttributes(custom: Record<string, CustomAttrValue> | undefined): Record<string, CustomAttrValue> | undefined {
  if (custom === undefined || Object.keys(custom).length === 0) return undefined;
  return custom;
}

function toSummary(note: Note): NoteSummary {
  const customAttributes = nonEmptyCustomAttributes(note.meta.custom);
  return {
    id: note.meta.id,
    type: note.meta.type,
    title: note.meta.title,
    tags: note.meta.tags,
    ...(note.meta.url !== undefined ? { url: note.meta.url } : {}),
    ...(note.meta.summary !== undefined ? { summary: note.meta.summary } : {}),
    ...(customAttributes !== undefined ? { customAttributes } : {}),
    updatedAt: note.meta.updatedAt
  };
}

/** 注册全部只读工具，返回工具定义列表 */
export function registerReadTools(ctx: ToolContext): ToolDef[] {
  return [
    {
      name: 'search_knowledge',
      description:
        '全文检索本地知识库（倒排索引，中文按双字切分，多词 AND 语义）。支持 tag:/type:/task: 操作符与 "精确短语" 组合（同型 OR 跨型 AND，- 排除）。',
      inputSchema: {
        query: z.string().min(1, 'query 不能为空').describe('检索关键词，支持中英文与操作符语法'),
        limit: z.number().int().min(1).max(200).optional().describe('最大返回条数，默认 50')
      },
      handler: guard(async (args) => {
        const query = args['query'] as string;
        const limit = (args['limit'] as number | undefined) ?? SEARCH_DEFAULT_LIMIT;
        // C66 操作符感知（0.15.0 批次 4 T06，设计 §1.7——桌面三路径同源编排：shared/search-syntax
        // 迁移后 MCP 进程可达，matchesSyntax 单一来源双端零漂移；schema 零变更——query 串原生承载）
        const ast = parseSearchSyntax(query);
        let hits: SearchHit[];
        if (ast.emptyTag || ast.emptyType || ast.emptyExclude || ast.emptyTask) {
          hits = []; // 空候选集诚实——不发索引请求（桌面空短路 L89-91 同源）
        } else if (ast.textTokens.length > 0) {
          // token 路径：索引候选（limit 50 口径如实缩减同族）+ 内存后置过滤（桌面同源）
          const raw = await ctx.search.search(ast.textTokens.join(' '), limit);
          hits = filterHitsBySyntax(raw, await ctx.notes.listAll(), ast);
        } else {
          // 纯操作符路径：全活跃笔记过滤（桌面 buildOperatorHits 同源）——MCP limit 参数语义
          // 忠实「最大返回条数」slice 截断（桌面全量口径差异在案：参数语义使然非漂移，UNCLEAR-11）
          hits = buildOperatorHits(await ctx.notes.listAll(), ast).slice(0, limit);
        }
        // 溯源：为每条命中补相对路径（并发读取失败的条目省略路径而非整体失败；
        // 两路径统一适用——操作符路径 snippet 恒空串 relativePath 照补）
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
        '按 id 读取笔记全文（front-matter 元数据 + Markdown 正文 + 相对路径）；已同步笔记附带 siyuan 关联信息（来源路径等），未同步为 null；含自定义属性的笔记附带 customAttributes（本地元数据：不参与检索、不随思源同步推送）。',
      inputSchema: {
        id: z.string().min(1).describe('笔记 id（UUID）')
      },
      handler: guard(async (args) => {
        const id = args['id'] as string;
        const note = await ctx.notes.read(id);
        // 思源关联信息（P1-11）：只读同步记录；未同步（或无读取器）返回 null
        const association = ctx.syncReader?.getAssociation(id) ?? null;
        // 自定义属性（C83 §3.7 / EARS C83-④）：仅非空时携带——只增可选字段缺省零回归
        const customAttributes = nonEmptyCustomAttributes(note.meta.custom);
        return textResult({
          id: note.meta.id,
          type: note.meta.type,
          title: note.meta.title,
          tags: note.meta.tags,
          url: note.meta.url,
          summary: note.meta.summary,
          favicon: note.meta.favicon,
          ...(customAttributes !== undefined ? { customAttributes } : {}),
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
        '汇总全部活跃笔记（不含回收站）的 GFM 清单项（默认仅未完成项；includeCompleted=true 时含已完成项），可按类型与标签过滤。零写入。',
      inputSchema: {
        type: z.enum(['note', 'link', 'video', 'music']).optional().describe('按类型过滤'),
        tag: z.string().optional().describe('按标签过滤（精确匹配）'),
        includeCompleted: z.boolean().optional().describe('包含已完成项（缺省 false 仅未完成——C51 桌面待办视图口径）')
      },
      handler: guard(async (args) => {
        const type = args['type'] as NoteType | undefined;
        const tag = args['tag'] as string | undefined;
        // includeCompleted（0.14.0 批次 3 C57 增参）：true → 跳过 !checked 过滤（全量含已完成，
        // 字段契约不变）；缺省/false → 现状仅未完成零回归
        const includeCompleted = args['includeCompleted'] === true;
        let notes = await ctx.notes.listAll();
        if (type) notes = notes.filter((n) => n.meta.type === type);
        if (tag) notes = notes.filter((n) => n.meta.tags.includes(tag));
        // 默认仅未完成项（!checked——与 C51 桌面待办视图口径联动说明）；
        // 提取口径 = shared/todo-extract 纯函数（迁移后两端同源——围栏排除/缩进折算一致）；
        // 回收站天然不含（listAll 活跃区）；noteTitle 经 id→title 映射补全
        const todos: Array<{ noteId: string; noteTitle: string; text: string; checked: boolean; indentLevel: number; orderIndex: number }> = [];
        for (const note of notes) {
          for (const item of extractTodos(note.meta.id, note.body)) {
            if (item.checked && !includeCompleted) continue;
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
    },
    {
      // ---- 0.14.0 批次 3 C57 第二批（T10）：反链查询（全只读，工具 11→13 之 7）----
      name: 'get_backlinks',
      description:
        '查询某篇笔记的反链清单（哪些笔记以 [[标题]] 或 Markdown 链接引用了它）。去重笔记清单 + 每目标引用次数。零写入。',
      inputSchema: {
        id: z.string().min(1).describe('笔记 id（UUID）')
      },
      handler: guard(async (args) => {
        const id = args['id'] as string;
        const notes = await ctx.notes.listAll(); // 活跃区直读（list_todos 先例——非索引路径）
        const target = notes.find((n) => n.meta.id === id);
        if (target === undefined) {
          // NotFound 中文信封（note-service resolveNotePath 先例文案；guard 转 isError）——
          // 回收站笔记不可为目标（listAll 活跃区天然）
          throw new NotFoundError(`笔记不存在: ${id}`);
        }
        // buildLinkGraph 与 LinkPanel 同源复用（shared/wiki-links 迁移后 MCP 进程可达——
        // todo-extract C49 先例同款；围栏/![[/别名排除口径既有零改动；自引用忠实口径含入）
        const refs = buildLinkGraph(notes).inByTarget.get(id) ?? [];
        // 按来源笔记去重聚合（首现序保序 Map）：[{ noteId, noteTitle, refCount }]
        const counter = new Map<string, { noteId: string; noteTitle: string; refCount: number }>();
        for (const ref of refs) {
          const entry = counter.get(ref.sourceId);
          if (entry !== undefined) entry.refCount += 1;
          else counter.set(ref.sourceId, { noteId: ref.sourceId, noteTitle: ref.sourceTitle, refCount: 1 });
        }
        const backlinks = [...counter.values()];
        return textResult({ id, total: backlinks.length, backlinks });
      })
    },
    {
      // ---- 0.15.0 批次 4 C66 第三批（T06）：出链查询（全只读，工具 13→14 之 9 读枚）----
      name: 'get_forwardlinks',
      description:
        '查询某篇笔记的出链清单（它以 [[标题]] 或 Markdown 链接引用了哪些笔记）。去重笔记清单 + 每目标引用次数；未解析与歧义链接不建链（与链接面板同口径）。零写入。',
      inputSchema: {
        id: z.string().min(1).describe('笔记 id（UUID）')
      },
      handler: guard(async (args) => {
        const id = args['id'] as string;
        const notes = await ctx.notes.listAll(); // 活跃区直读（get_backlinks L228 先例）
        const target = notes.find((n) => n.meta.id === id);
        if (target === undefined) {
          // NotFound 中文信封（get_backlinks L233 先例逐字同源）——回收站笔记不可为目标
          throw new NotFoundError(`笔记不存在: ${id}`);
        }
        // outBySource 镜像消费（wiki-links L78 资产零改动——围栏/![[/别名排除口径既有；
        // 未解析/歧义不建链 L272 口径保证 targetId 必为已解析活跃笔记）；自引用忠实含入
        //（笔记链接自身——出链入链两节均现，UNCLEAR-2 口径 L277-281 同源）
        const links = buildLinkGraph(notes).outBySource.get(id) ?? [];
        const titleById = new Map(notes.map((n) => [n.meta.id, n.meta.title]));
        // 按目标聚合（首现序保序 Map——get_backlinks L240-247 counter 同款手法镜像；
        // anchorText 别名多样性丢失如实记录，OQ3③ 聚合口径）
        const counter = new Map<string, { targetId: string; targetTitle: string; refCount: number }>();
        for (const link of links) {
          const entry = counter.get(link.targetId);
          if (entry !== undefined) entry.refCount += 1;
          else counter.set(link.targetId, { targetId: link.targetId, targetTitle: titleById.get(link.targetId) ?? '', refCount: 1 });
        }
        const forwardlinks = [...counter.values()];
        return textResult({ id, total: forwardlinks.length, links: forwardlinks });
      })
    },
    {
      // ---- 0.14.0 批次 3 C57 第二批（T10）：随机回顾（全只读，第 8 工具）----
      name: 'random_note',
      description: '从全部活跃笔记（不含回收站）中均匀随机抽取一篇完整笔记用于回顾。零写入。',
      inputSchema: {},
      handler: guard(async () => {
        const notes = await ctx.notes.listAll(); // 活跃区直读（回收站天然排除——listAll 口径）
        // shared/random-review 迁移复用（C36 同源语义——均匀随机/excludeId null 全量/空池 null；
        // random 源缺省 Math.random，测试可 spy 注入固定种子）
        const picked = pickRandomNote(notes, null);
        if (picked === null) {
          // 空池 → isError 中文（与 C36 桌面状态栏文案同源——「暂无可回顾的笔记」）
          return { content: [{ type: 'text', text: '暂无可回顾的笔记' }], isError: true };
        }
        const note = notes.find((n) => n.meta.id === picked);
        if (note === undefined) {
          throw new NotFoundError(`笔记不存在: ${picked}`); // 防御分支（pickRandomNote 契约保证候选非空——不可达）
        }
        return textResult({ meta: note.meta, body: note.body }); // 完整笔记（get_note 返回形态同族）
      })
    }
  ];
}