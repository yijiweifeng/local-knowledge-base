/**
 * MCP 只读工具：search_knowledge / get_note / list_notes / list_tags / list_todos / list_trash /
 * get_backlinks / random_note（后两者 0.14.0 批次 3 C57 第二批——全只读，工具 11→13）。
 * 所有工具返回 { content: [{type:'text', text: JSON}] }；
 * core 业务异常（NotFound/Conflict/InvalidPath/Validation）转为 isError 结果，
 * 其余异常向上抛出交由 SDK 处理。
 *
 * 0.19.0 批 3 C94 增量（全只读，工具 14→17 读面 9→12）：get_related / get_summaries /
 * get_vault_stats——三新工具同源消费面：related-notes 纯函数直调（main note:related IPC
 * 同函数——OPEN-DECISIONS L20 Resolution 同源层落地；C49/C66 迁移先例族）/ extractSummary
 * 纯函数（桌面 note:read 读侧兜底与 summary-scheduler 首算同纯函数）/ core 服务聚合 +
 * media/ 递归 readdir 扩展名分类（布局无关——MCP 隔离边界不触 mediaLayout 应用配置）。
 * 读写权限开关 = tools-write.ts 五写工具 handler 前置闸（ADR-006——写面见彼文件）。
 *
 * 0.20.0 批 4 iter-4 C105 增量（全只读，工具 17→18 读面 12→13）：list_due_cards——今日复习
 * 队列（SRS 到期卡片）：shared/srs filterDueCards/parseSrsCards 同源消费（main srs:due IPC
 * 同纯函数三端同源 C94 先例族——oracle 等价 rig/e2e 承载 §6.6）；进度侧车 .kbmeta/srs.json
 * 只读（写面仍 main 独占 §4.4——grade 零暴露）；队列面 = 仅活跃笔记（§4.2 裁定）。
 */
import { readdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { z } from 'zod';
import { SEARCH_DEFAULT_LIMIT, RELATED_TOP_N, VIDEO_EXTS, AUDIO_EXTS, MEDIA_DIR, SRS_DUE_MAX } from '../shared/constants';
import { extractTodos } from '../shared/todo-extract';
import { buildLinkGraph } from '../shared/wiki-links';
import { buildRelatedIndex, scoreRelated } from '../shared/related-notes';
import { extractSummary } from '../shared/summary';
import { filterDueCards, parseSrsCards, todayISO } from '../shared/srs';
import { pickRandomNote } from '../shared/random-review';
import { parseSearchSyntax, filterHitsBySyntax, buildOperatorHits } from '../shared/search-syntax';
import type { CustomAttrValue, Note, NoteType, SearchHit } from '../shared/types';
import { Tokenizer } from '../core/search/tokenizer';
import { CoreError, NotFoundError } from '../core/safe-fs';
import type { ToolContext, ToolDef, ToolHandler } from './server';

/** C94 相关/摘要分词器单例（main ipc-handlers relatedTokenizer/summaryTokenize 先例同款——
 * 2-gram 口径单一来源 = core/search/tokenizer；MCP 进程纯 Node bundle 可达；两工具共享同实例） */
const mcpTokenizer = new Tokenizer();
const mcpTokenize = (text: string): string[] => mcpTokenizer.tokenize(text);

/** 媒体图片扩展名白名单（get_vault_stats 分类）——siyuan-convert.ts IMAGE_EXTS 同口径词族
 * （该模块私有面零触碰——逐模块同口径副本先例族；点前缀归一与 VIDEO_EXTS/AUDIO_EXTS 常量对齐） */
const IMAGE_EXTS_LOCAL: ReadonlySet<string> = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.bmp', '.ico', '.avif']);

/** 媒体目录文件分类计数（get_vault_stats）——递归 readdir（withFileTypes 零 stat）+ 扩展名
 * 白名单分类；.tmp 跳过（StorageService TMP_SUFFIX 同口径）；目录缺失 = 全零（dirBytes
 * 缺失 = 0 同口径）。布局无关裁定：media/ 递归全扫 fixed/flat 两种布局同口径（MCP 隔离
 * 边界不触应用配置——mediaLayout 不可达）；白名单外文件计入 total（三分类为 total 子集——诚实口径）。 */
async function scanMediaFiles(mediaAbs: string): Promise<{ images: number; videos: number; audio: number; total: number }> {
  let images = 0;
  let videos = 0;
  let audio = 0;
  let total = 0;
  const walk = async (dir: string): Promise<void> => {
    const entries = await readdir(dir, { withFileTypes: true }).catch(() => null);
    if (entries === null) return;
    for (const entry of entries) {
      if (entry.name.toLowerCase().endsWith('.tmp')) continue;
      if (entry.isDirectory()) {
        await walk(join(dir, entry.name));
        continue;
      }
      if (!entry.isFile()) continue;
      total += 1;
      const ext = extname(entry.name).toLowerCase();
      if (VIDEO_EXTS.has(ext)) videos += 1;
      else if (AUDIO_EXTS.has(ext)) audio += 1;
      else if (IMAGE_EXTS_LOCAL.has(ext)) images += 1;
    }
  };
  await walk(mediaAbs);
  return { images, videos, audio, total };
}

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
    },
    {
      // ---- 0.19.0 批 3 C94（T）：智能相关笔记（全只读，工具 14→17 之读面第 10 枚）----
      // 同源机制 = shared 纯函数直调（main note:related IPC 同函数同输出零漂移——
      // OPEN-DECISIONS L20 Resolution 同源层落地；C49/C66 迁移先例族证纯函数 = 同源机制本体）；
      // 冷构建成本承接：只读工具单次冷构建可接受（system-design §1.5——builtAt 构建时刻诚实披露）
      name: 'get_related',
      description:
        '查询某篇笔记的智能相关笔记（共链/共标签/词面重叠三维共现加权评分，附可解释理由与强度；builtAt = 索引构建时刻披露）。零写入。',
      inputSchema: {
        id: z.string().min(1).describe('笔记 id（UUID）'),
        limit: z.number().int().min(1).max(50).optional().describe('最大返回条数，默认 8（RELATED_TOP_N 单一来源）')
      },
      handler: guard(async (args) => {
        const id = args['id'] as string;
        const limit = (args['limit'] as number | undefined) ?? RELATED_TOP_N;
        const notes = await ctx.notes.listAll(); // 活跃区直读（get_backlinks 先例——非索引路径）
        if (!notes.some((n) => n.meta.id === id)) {
          // NotFound 中文信封（note:related handler 同构消息族——ipc-handlers L458 同款；
          // 回收站笔记不可为目标——listAll 活跃区天然）
          throw new NotFoundError(`笔记不存在: ${id}`);
        }
        const index = buildRelatedIndex(notes, mcpTokenize);
        // 全候选排序（零截断）→ limit slice：total = 候选数（截断前口径——与
        // scoreRelated(limit) 直传数学等价，保留「total = 候选数」断言语义零漂移）
        const all = scoreRelated(index, id, Number.MAX_SAFE_INTEGER);
        const items = all.slice(0, limit);
        return textResult({ id, total: all.length, items, builtAt: index.builtAt });
      })
    },
    {
      // ---- 0.19.0 批 3 C94（T）：批量摘要读取（全只读，第 11 枚）——extractSummary 同源纯函数
      //（桌面 ipc-handlers note:read 读侧兜底单篇重算 / summary-scheduler 首算同纯函数——双端同源）；
      // 手动优先（EARS C92 口径复用）：meta.summary 非空 → manual 文本；写面仍 main 独占
      //（MCP 侧零缓存写零首算触发——缓存缺失回落读侧计算为桌面读侧兜底先例同款纪律）
      name: 'get_summaries',
      description:
        '批量读取笔记摘要（手动摘要优先；缺省时回落摘录式自动摘要——与桌面端同纯函数同源；空笔记返回降级条目不报错）。零写入。',
      inputSchema: {
        noteIds: z.array(z.string()).max(100).optional().describe('指定笔记 id 列表（至多 100；缺省 = 全部活跃笔记）'),
        limit: z.number().int().min(1).max(100).optional().describe('最大返回条数，默认 20')
      },
      handler: guard(async (args) => {
        const noteIds = args['noteIds'] as string[] | undefined;
        const limit = (args['limit'] as number | undefined) ?? 20;
        const notes = await ctx.notes.listAll(); // 活跃区（updatedAt 倒序——list_notes 同口径）
        let selected: Note[];
        if (noteIds !== undefined) {
          const byId = new Map(notes.map((n) => [n.meta.id, n]));
          // noteIds 给定向；缺失 id 跳过不报错（SummaryService.getMany「部分失效不拖垮整批」纪律同款）
          selected = noteIds.map((id) => byId.get(id)).filter((n): n is Note => n !== undefined);
        } else {
          selected = notes;
        }
        const summaries = selected.slice(0, limit).map((n) => {
          // 手动优先三态源语义承载（测试形状 { id, title, text, degraded } 键集锁面——
          // 迭代登记见 iter-1 笔记）：meta.summary 非空 → manual；否则 extractSummary
          // 同源计算（text 空 = degraded——C92-②「不得报错」降级口径）
          const manual = n.meta.summary;
          if (typeof manual === 'string' && manual.trim().length > 0) {
            return { id: n.meta.id, title: n.meta.title, text: manual, degraded: false };
          }
          const out = extractSummary({ title: n.meta.title, body: n.body, tokenize: mcpTokenize });
          return { id: n.meta.id, title: n.meta.title, text: out.text, degraded: out.degraded };
        });
        return textResult({ total: summaries.length, summaries });
      })
    },
    {
      // ---- 0.19.0 批 3 C94（T）：库统计（全只读，第 12 枚）——core 服务同数据源聚合 ----
      // 媒体计数 = media/ 递归 readdir 扩展名分类（布局无关——MCP 隔离边界不触 mediaLayout
      // 应用配置，fixed/flat 同口径）；includeStorage 显式启用（StorageService.inspect
      // stat 遍历昂贵面——缺省关闭诚实披露；MCP 独立进程应用主进程零感知）
      name: 'get_vault_stats',
      description:
        '库统计：活跃/回收站笔记数、标签唯一数、四类型分组计数、媒体目录文件分类计数；includeStorage=true 时附存储字节统计（需逐文件遍历，昂贵面显式启用）。零写入。',
      inputSchema: {
        includeStorage: z.boolean().optional().describe('true 时附存储字节统计（需遍历媒体目录，默认关闭）')
      },
      handler: guard(async (args) => {
        const includeStorage = args['includeStorage'] === true;
        const notes = await ctx.notes.listAll();
        const trash = await ctx.notes.listTrash();
        // byType 四类型键全携含零值（VALID_NOTE_TYPES 同源——形状锁面）
        const byType: Record<NoteType, number> = { note: 0, link: 0, video: 0, music: 0 };
        for (const n of notes) byType[n.meta.type] += 1;
        const tagCounter = await ctx.tags.countByTag();
        const media = await scanMediaFiles(ctx.vault.resolveSafe(MEDIA_DIR));
        // includeStorage 显式启用面：服务缺席 → null 披露（测试夹具可缺席——缺席容错设计 §1.2）
        let storage: { notesBytes: number; mediaBytes: number; trashBytes: number; totalBytes: number } | null | undefined;
        if (includeStorage) {
          if (ctx.storage !== undefined) {
            const report = await ctx.storage.inspect();
            storage = {
              notesBytes: report.dirSizes.notes,
              mediaBytes: report.dirSizes.media,
              trashBytes: report.dirSizes.trash,
              totalBytes: report.totalBytes
            };
          } else {
            storage = null;
          }
        }
        return textResult({
          noteCount: notes.length,
          trashCount: trash.length,
          tagCount: tagCounter.size,
          byType,
          media,
          ...(storage !== undefined ? { storage } : {}),
          generatedAt: new Date().toISOString()
        });
      })
    },
    {
      // ---- 0.20.0 批 4 iter-4 C105：今日复习队列（全只读，第 18 枚）——SM-2 简化调度
      // （shared/srs filterDueCards 同源——main srs:due IPC 同纯函数三端同源 C94 先例族）；
      // 进度侧车 .kbmeta/srs.json 只读（写面仍 main 独占 §4.4——grade 零暴露）；队列面 =
      // 仅活跃笔记（§4.2 裁定——回收站零入队，listAll 活跃区直读 get_backlinks 先例同族）；
      // questionExcerpt = 活跃笔记正文 ```srs 围栏解析问题面前 120 字符（标记缺失 = null
      // 宽容披露——加密笔记披露字段 = iter-5 C106 面登记 §4.7 边界文案同源）
      name: 'list_due_cards',
      description:
        '今日复习队列（SRS 到期卡片——SM-2 简化调度；nextDue ≤ 今日按（到期日升序，笔记 id 升序）排序 + limit 截断；卡面摘录 = 正文 ```srs 围栏解析）。零写入。',
      inputSchema: {
        limit: z.number().int().min(1).max(200).optional().describe('最大返回条数，默认 200（SRS_DUE_MAX 单一来源）')
      },
      handler: guard(async (args) => {
        if (ctx.srs === undefined) {
          // ToolContext 可选键缺席容错披露（§1.2 get_summaries/get_vault_stats 先例同款——夹具 ctx 可缺席）
          return { content: [{ type: 'text', text: 'SRS 服务不可用' }], isError: true };
        }
        const limit = (args['limit'] as number | undefined) ?? SRS_DUE_MAX;
        const today = todayISO();
        const notes = await ctx.notes.listAll(); // 活跃区直读（队列面 = 仅活跃笔记 §4.2——get_backlinks 先例同口径）
        const byId = new Map(notes.map((n) => [n.meta.id, n]));
        // F-1 注册装配（iter-3——system-design §3.2 案 B 双端同源收敛：与桌面 srs:due handler
        // 同谱同调 registerCardsFromMark（C94 双端零漂移）；扫描源 = listAll 内存流，加密占位
        // body='' 天然零围栏排除；注册 dirty → persist 排队 best-effort——grade 排期写仍 main
        // 独占零暴露 §4.7 不变；工具计数零增量——方法体内部增量）
        for (const n of notes) {
          ctx.srs.registerCardsFromMark(n.meta.id, n.body, today);
        }
        const active = ctx.srs.getCards().filter((s) => byId.has(s.noteId));
        // total = 全量到期数截断前口径（C76 截断披露先例语义）；due = limit 截断队列
        //（桌面 srs:due 同编排同源——oracle 等价断言 rig/e2e 承载 §6.6 登记）
        const dueAll = filterDueCards(active, today, Number.MAX_SAFE_INTEGER);
        const due = dueAll.slice(0, limit).map((c) => {
          const note = byId.get(c.noteId);
          const mark = note === undefined ? undefined : parseSrsCards(note.body).find((m) => m.ordinal === c.ordinal);
          return {
            ...c,
            noteTitle: note?.meta.title ?? '',
            questionExcerpt: mark === undefined ? null : mark.question.slice(0, 120)
          };
        });
        return textResult({ due, total: dueAll.length, generatedAt: new Date().toISOString() });
      })
    }
  ];
}