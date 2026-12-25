/**
 * MCP 读写工具测试（真实临时知识库 + 真实 core 服务，直接调用 handler）：
 * save_note / get_note / update_note / delete_note / restore_note / search_knowledge / list_notes / list_tags /
 * list_trash / list_todos / rename_tag（历批）+ get_backlinks / random_note / list_todos includeCompleted
 * （0.14.0 批次 3 C57 第二批——工具 11→13 全只读）。
 * 依据：PRD P0 MCP 读/写工具验收标准（4.4/4.5 流程、写入即刻可检索、业务异常转 isError）。
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { access, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { NoteService } from '../../core/note-service';
import { VaultService } from '../../core/vault';
import { SafeFs } from '../../core/safe-fs';
import { registerReadTools, type ToolResult } from '../tools-read';
import { registerWriteTools } from '../tools-write';
import { buildLinkGraph } from '../../shared/wiki-links'; // C57 get_backlinks 口径一致性断言（同源复用）
import type { ToolContext, ToolDef } from '../server';
import { createTestEnv, type TestEnv } from '../../core/__tests__/fixtures';

let env: TestEnv;
let tools: Map<string, ToolDef>;

/** 可识别假 Token（模拟「应用已配置思源」状态；S7：Token 只存在于应用配置，MCP 永不接触） */
const FAKE_TOKEN = 'fake-siyuan-token-9f8e7d6c';

/** 合法的思源文档 ID（形态：14 位时间戳-7 位随机，与 SIYUAN_DOC_ID_PATTERN 一致） */
const FAKE_DOC_ID = '20260101120000-abc1234';

/** 向同步记录写入一条已同步关联（结构与引擎落盘一致），并落盘 */
async function seedAssociation(noteId: string, hPath = '工作笔记/项目/某文档'): Promise<void> {
  const record = env.syncStore.getRecord();
  record.items[noteId] = {
    docId: FAKE_DOC_ID,
    notebookId: '20260101120000-notebk',
    hPath,
    origin: 'push',
    state: 'synced',
    syncedHash: 'sha256:0123456789abcdef',
    syncedRemoteUpdated: '20260101T120000',
    syncedAt: '2026-01-01T12:00:00.000Z',
    rebuilt: false,
    flags: { lossy: true, mediaIncomplete: false }
  };
  await env.syncStore.save();
}

function parseResult(result: ToolResult): Record<string, unknown> {
  expect(result.isError).toBeUndefined();
  return JSON.parse(result.content[0].text) as Record<string, unknown>;
}

async function call(name: string, args: Record<string, unknown>): Promise<ToolResult> {
  const def = tools.get(name);
  if (!def) throw new Error(`工具未注册: ${name}`);
  return def.handler(args);
}

async function fileExists(p: string): Promise<boolean> {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

beforeEach(async () => {
  env = await createTestEnv();
  const ctx: ToolContext = {
    vault: env.vault,
    notes: env.notes,
    search: env.search,
    tags: env.tags,
    tagGovernance: env.tagGovernance, // 0.13.0 批次 5-2 C49：必选装配（bin.ts 同款）
    syncReader: env.syncStore
  };
  const defs = [...registerReadTools(ctx), ...registerWriteTools(ctx)];
  tools = new Map(defs.map((d) => [d.name, d]));
});

afterEach(async () => {
  await env.cleanup();
});

describe('工具注册完整性（PRD 读/写工具清单）', () => {
  // 受控更新（批次 5-2 C49 特性本体）：9 → 11（list_todos / rename_tag 新增）；
  // 批次 3 C57 特性本体（登记例外）：11 → 13（get_backlinks / random_note 只读新增——全只读纪律）；
  // 批次 4 C66 特性本体（登记例外）：13 → 14（get_forwardlinks 只读新增——全只读纪律延续）；
  // 批 3 C94 特性本体（登记例外）：14 → 17（get_related / get_summaries / get_vault_stats 只读新增——
  // 全只读纪律延续 + 读写权限开关调用期拒绝闸；spec §5「工具数：14 → 17（批 3）」；iter-1 任务书 §五.1 授权）
  // 批 4 C105 特性本体（登记例外）：17 → 18（list_due_cards 只读新增——全只读纪律延续；spec §5
  // 「工具数：14 → 17（批 3）→ 18（批 4）」L120 自证；iter-4 任务书预登记——钉碰撞模板第五实例）
  it('注册全部 18 个工具', () => {
    expect(tools.size).toBe(18);
    expect([...tools.keys()].sort()).toEqual(
      ['delete_note', 'get_backlinks', 'get_forwardlinks', 'get_note', 'get_related', 'get_summaries', 'get_vault_stats', 'list_due_cards', 'list_notes', 'list_tags', 'list_todos', 'list_trash', 'random_note', 'rename_tag', 'restore_note', 'save_note', 'search_knowledge', 'update_note'].sort()
    );
  });
});

describe('save_note（MCP 写工具）', () => {
  it('新建笔记成功，返回 id 与相对路径，落盘为规范 Markdown', async () => {
    const result = await call('save_note', {
      title: '对话沉淀',
      content: '# 结论\nMCP 写入的知识',
      tags: ['agent', '沉淀']
    });
    const data = parseResult(result);
    expect(typeof data['id']).toBe('string');
    expect(data['title']).toBe('对话沉淀');
    expect(data['relativePath']).toBe(`notes/${data['id']}.md`);

    // 落盘内容遵循 Markdown + front-matter 规范（思源可导入）
    const raw = await readFile(`${env.root}/notes/${data['id']}.md`, 'utf8');
    expect(raw.startsWith('---')).toBe(true);
    expect(raw).toContain('# 结论');
  });

  it('写入即刻可被读工具检索（PRD 验收）', async () => {
    const saved = parseResult(await call('save_note', { title: '即刻检索', content: '紫水晶洞独特词汇' }));
    const search = parseResult(await call('search_knowledge', { query: '紫水晶洞' }));
    const hits = search['hits'] as Array<Record<string, unknown>>;
    const ids = hits.map((h) => h['id']);
    expect(ids).toContain(saved['id']);
    // 溯源：命中含相对路径
    const hit = hits.find((h) => h['id'] === saved['id'])!;
    expect(hit['relativePath']).toBe(`notes/${saved['id']}.md`);
  });

  it('title 为空被 schema 拒绝（zod min(1)）', async () => {
    const def = tools.get('save_note')!;
    const schema = (def.inputSchema as Record<string, any>)['title'] as { safeParse(v: unknown): { success: boolean } };
    expect(schema.safeParse('').success).toBe(false);
    expect(schema.safeParse('ok').success).toBe(true);
  });
});

describe('get_note / list_notes / list_tags / list_trash（MCP 读工具）', () => {
  it('get_note 返回全文与元数据', async () => {
    const saved = parseResult(await call('save_note', { title: '读全文', content: '正文内容XYZ', tags: ['t'] }));
    const data = parseResult(await call('get_note', { id: saved['id'] }));
    expect(data['title']).toBe('读全文');
    expect(data['body']).toBe('正文内容XYZ');
    expect(data['tags']).toEqual(['t']);
    expect(data['relativePath']).toBe(`notes/${saved['id']}.md`);
  });

  it('get_note 不存在的 id 返回 isError（NOT_FOUND）', async () => {
    const result = await call('get_note', { id: '00000000-0000-4000-8000-000000000000' });
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain('NOT_FOUND');
  });

  it('get_note 对已同步笔记返回 siyuan 关联信息（P1-11）', async () => {
    const saved = parseResult(await call('save_note', { title: '已同步笔记', content: '正文' }));
    const noteId = saved['id'] as string;
    await seedAssociation(noteId);
    const data = parseResult(await call('get_note', { id: noteId }));
    // 关联信息按 SyncAssociation 契约原样给出：文档 ID、笔记本、来源路径、来源方向、同步时间、旗标
    expect(data['siyuan']).toEqual({
      docId: FAKE_DOC_ID,
      notebookId: '20260101120000-notebk',
      hPath: '工作笔记/项目/某文档',
      origin: 'push',
      syncedAt: '2026-01-01T12:00:00.000Z',
      lossy: true,
      mediaIncomplete: false
    });
  });

  it('get_note 对未同步笔记返回 siyuan 为 null（空语义）', async () => {
    const saved = parseResult(await call('save_note', { title: '未同步笔记' }));
    const data = parseResult(await call('get_note', { id: saved['id'] }));
    expect(data['siyuan']).toBeNull();
  });

  it('list_notes 返回摘要列表，可按 type/tag 过滤', async () => {
    await call('save_note', { title: '笔记A', content: 'a', tags: ['alpha'] });
    await call('save_note', { title: '链接B', type: 'link', url: 'https://a.com' });
    const all = parseResult(await call('list_notes', {}));
    expect(all['total']).toBe(2);
    const links = parseResult(await call('list_notes', { type: 'link' }));
    expect(links['total']).toBe(1);
    const tagged = parseResult(await call('list_notes', { tag: 'alpha' }));
    expect(tagged['total']).toBe(1);
    // 摘要不含正文，控制体积
    const first = (all['notes'] as Array<Record<string, unknown>>)[0];
    expect(first).not.toHaveProperty('body');
  });

  it('save_note 的 favicon 透传落盘，get_note 可回读', async () => {
    const saved = parseResult(
      await call('save_note', {
        title: '带图标',
        type: 'link',
        url: 'https://a.com',
        favicon: 'https://a.com/favicon.ico'
      })
    );
    const data = parseResult(await call('get_note', { id: saved['id'] }));
    expect(data['favicon']).toBe('https://a.com/favicon.ico');
    // 落盘文件同样携带 favicon（front-matter 可选键）
    const raw = await readFile(`${env.root}/notes/${saved['id']}.md`, 'utf8');
    expect(raw).toContain('favicon: "https://a.com/favicon.ico"');
  });

  it('list_tags 返回标签及计数（降序）', async () => {
    await call('save_note', { title: 'n1', tags: ['高频', '低频'] });
    await call('save_note', { title: 'n2', tags: ['高频'] });
    const data = parseResult(await call('list_tags', {}));
    const tags = data['tags'] as Array<{ tag: string; count: number }>;
    expect(tags[0]).toEqual({ tag: '高频', count: 2 });
    expect(tags.find((t) => t.tag === '低频')).toEqual({ tag: '低频', count: 1 });
  });

  it('list_trash 返回回收站笔记摘要，可按 type/tag 过滤', async () => {
    const saved = parseResult(await call('save_note', { title: '笔记A', tags: ['alpha'] }));
    await call('delete_note', { id: saved['id'] });
    const all = parseResult(await call('list_trash', {}));
    expect(all['total']).toBe(1);
    const tagged = parseResult(await call('list_trash', { tag: 'alpha' }));
    expect(tagged['total']).toBe(1);
    // 摘要不含正文，控制体积
    const first = (all['notes'] as Array<Record<string, unknown>>)[0];
    expect(first).not.toHaveProperty('body');
  });
});

describe('update_note / delete_note / restore_note（MCP 写工具）', () => {
  it('update_note 修改标题/正文/标签，结果可回读', async () => {
    const saved = parseResult(await call('save_note', { title: '原标题', content: '原正文' }));
    const updated = parseResult(
      await call('update_note', { id: saved['id'], title: '新标题', content: '新正文', tags: ['u'] })
    );
    expect(updated['title']).toBe('新标题');
    const reread = parseResult(await call('get_note', { id: saved['id'] }));
    expect(reread['body']).toBe('新正文');
    expect(reread['tags']).toEqual(['u']);
  });

  it('update_note 未提供任何字段返回 isError（VALIDATION）', async () => {
    const saved = parseResult(await call('save_note', { title: 'x' }));
    const result = await call('update_note', { id: saved['id'] });
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain('VALIDATION');
  });

  it('update_note 不存在的 id 返回 isError（NOT_FOUND）', async () => {
    const result = await call('update_note', { id: '00000000-0000-4000-8000-000000000000', title: 't' });
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain('NOT_FOUND');
  });

  it('delete_note 软删除成功：文件移入 .trash/，此后不可读', async () => {
    const saved = parseResult(await call('save_note', { title: '将被删除' }));
    const del = parseResult(await call('delete_note', { id: saved['id'] }));
    expect(del['deleted']).toBe(saved['id']);
    // 软删除：文件移入 .trash/<id>.md，notes/ 内不再存在
    expect(await fileExists(`${env.root}/notes/${saved['id']}.md`)).toBe(false);
    expect(await fileExists(`${env.root}/.trash/${saved['id']}.md`)).toBe(true);
    const after = await call('get_note', { id: saved['id'] });
    expect(after.isError).toBe(true);
  });

  it('delete_note 不存在的 id 返回 isError', async () => {
    const result = await call('delete_note', { id: '00000000-0000-4000-8000-000000000000' });
    expect(result.isError).toBe(true);
  });

  it('restore_note 还原回收站笔记，文件移回 notes/', async () => {
    const saved = parseResult(await call('save_note', { title: '待还原' }));
    await call('delete_note', { id: saved['id'] });
    const restored = parseResult(await call('restore_note', { id: saved['id'] }));
    expect(restored['id']).toBe(saved['id']);
    expect(restored['title']).toBe('待还原');
    expect(restored['relativePath']).toBe(`notes/${saved['id']}.md`);
    // 还原后笔记重新可读
    const reread = await call('get_note', { id: saved['id'] });
    const data = parseResult(reread);
    expect(data['title']).toBe('待还原');
  });

  it('restore_note 回收站内不存在的 id 返回 isError（NOT_FOUND）', async () => {
    const result = await call('restore_note', { id: '00000000-0000-4000-8000-000000000000' });
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain('NOT_FOUND');
  });

  it('restore_note 活跃笔记已存在时返回 isError（VALIDATION）', async () => {
    // 手动构造：同一 id 同时存在于 notes/ 和 .trash/
    const id = randomUUID();
    await writeFile(`${env.root}/notes/${id}.md`, '活跃笔记');
    await writeFile(`${env.root}/.trash/${id}.md`, '回收站笔记');
    const result = await call('restore_note', { id });
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain('VALIDATION');
  });
});

describe('S7 Token 保密（设计 1.6 / F2 验收）', () => {
  /**
   * 语义说明（假设记录）：MCP 进程只拿 --root，不接触应用配置，Token 只存在于
   * 应用数据目录的 config.json（仅主进程持有）。本测试在临时目录模拟「应用已配置
   * 思源」的 config.json（含可识别假 Token），再对全部 14 个工具的返回值做全量检索，
   * 并断言知识库侧持久化产物（同步记录文件、笔记文件）同样不含该 Token——双重断言
   * 覆盖「工具返回值 0 命中」与「Token 不进知识库」两条不变量。
   */
  it('模拟已配置思源：全部 13 个工具返回值检索 Token 命中 0 处', async () => {
    const configDir = await mkdtemp(join(tmpdir(), 'kb-qa-token-'));
    try {
      await writeFile(join(configDir, 'config.json'), JSON.stringify({ siyuan: { token: FAKE_TOKEN } }));

      // 已同步笔记（同步记录含关联条目）+ 未同步笔记各一篇
      const synced = parseResult(await call('save_note', { title: '保密检查', content: '关键词内容' }));
      const syncedId = synced['id'] as string;
      await seedAssociation(syncedId);
      await call('save_note', { title: '未同步笔记' });

      // 全部 14 个工具各调用一次，收集返回值文本（批次 5-2 C49 受控更新：9 → 11；
      // 批次 3 C57 受控更新：11 → 13；批次 4 C66 受控更新：13 → 14——get_forwardlinks 自动覆盖）
      const texts: string[] = [];
      const push = (r: ToolResult): void => {
        texts.push(r.content[0].text);
      };
      push(await call('get_note', { id: syncedId }));
      push(await call('list_notes', {}));
      push(await call('list_tags', {}));
      push(await call('search_knowledge', { query: '关键词' }));
      push(await call('update_note', { id: syncedId, title: '保密检查2' }));
      push(await call('delete_note', { id: syncedId }));
      push(await call('list_trash', {}));
      push(await call('restore_note', { id: syncedId }));
      push(await call('save_note', { title: '临时笔记' }));
      push(await call('list_todos', {}));
      push(await call('rename_tag', { from: '旧标签', to: '新标签' }));
      push(await call('get_backlinks', { id: syncedId })); // C57：反链查询（无引用——空清单）
      push(await call('random_note', {})); // C57：随机回顾（活跃区非空——完整笔记返回）
      push(await call('get_forwardlinks', { id: syncedId })); // C66：出链查询（无出链——空清单）
      expect(texts).toHaveLength(14);

      // 断言一：每个工具返回值均不含假 Token
      for (const text of texts) {
        expect(text.includes(FAKE_TOKEN)).toBe(false);
      }
    } finally {
      await rm(configDir, { recursive: true, force: true });
    }
  });

  it('同步记录文件与笔记文件中不出现 Token（Token 不进知识库）', async () => {
    const saved = parseResult(await call('save_note', { title: '持久化检查', content: '正文' }));
    const noteId = saved['id'] as string;
    await seedAssociation(noteId);

    // 同步记录文件确实已落盘（避免「文件不存在导致断言空真」）
    expect(await fileExists(env.syncStore.getFilePath())).toBe(true);
    const recordText = await readFile(env.syncStore.getFilePath(), 'utf8');
    expect(recordText.includes(FAKE_TOKEN)).toBe(false);

    // 笔记文件（含 front-matter 与正文）同样不含 Token
    const noteText = await readFile(`${env.root}/notes/${noteId}.md`, 'utf8');
    expect(noteText.includes(FAKE_TOKEN)).toBe(false);
  });
});

describe('guard 异常处理边界', () => {
  it('非业务异常（如意外 Error）向上抛出而非吞掉', async () => {
    const boomCtx = {
      vault: env.vault,
      notes: {
        listAll: async () => {
          throw new Error('意外故障');
        }
      },
      search: env.search,
      tags: env.tags
    } as unknown as ToolContext;
    const defs = registerReadTools(boomCtx);
    const listNotes = defs.find((d) => d.name === 'list_notes');
    expect(listNotes, 'list_notes 应已注册').toBeDefined();
    await expect(listNotes!.handler({})).rejects.toThrow('意外故障');
  });
});

describe('MCP 与 UI 行为一致性（共用 NoteService）', () => {
  it('MCP 写入的笔记与 UI 端（NoteService）读到同一数据', async () => {
    const saved = parseResult(await call('save_note', { title: '双入口', content: '一致性验证' }));
    const viaService = await env.notes.read(saved['id'] as string);
    expect(viaService.meta.title).toBe('双入口');
    expect(viaService.body).toBe('一致性验证');
    // 独立构造的服务栈（模拟另一进程）也能读到
    const vault2 = new VaultService(env.root);
    const notes2 = new NoteService(vault2, new SafeFs());
    const read2 = await notes2.read(saved['id'] as string);
    expect(read2.meta.title).toBe('双入口');
  });
});
describe('list_todos（0.13.0 批次 5-2 C49 只读工具）', () => {
  it('汇总未完成清单项（与桌面待办视图口径一致：checked 项排除）+ 字段契约', async () => {
    const saved = parseResult(await call('save_note', {
      title: '清单笔记',
      content: '- [ ] 待办一\n- [x] 已完成项\n- [ ] 待办二'
    }));
    const id = saved['id'] as string;
    const result = parseResult(await call('list_todos', {}));
    expect(result['total']).toBe(2); // 仅未完成（P0 口径——checked 排除）
    const todos = result['todos'] as Array<Record<string, unknown>>;
    expect(todos.map((t) => t['text'])).toEqual(['待办一', '待办二']);
    expect(todos.every((t) => t['checked'] === false)).toBe(true);
    expect(todos[0]['noteId']).toBe(id);
    expect(todos[0]['noteTitle']).toBe('清单笔记');
    expect(typeof todos[0]['indentLevel']).toBe('number');
    expect(typeof todos[0]['orderIndex']).toBe('number');
  });

  it('回收站天然不含（listAll 活跃区口径）', async () => {
    const saved = parseResult(await call('save_note', { title: '待删清单', content: '- [ ] 将被删的待办' }));
    const id = saved['id'] as string;
    await call('delete_note', { id });
    const result = parseResult(await call('list_todos', {}));
    const todos = result['todos'] as Array<Record<string, unknown>>;
    expect(todos.some((t) => t['noteId'] === id)).toBe(false);
  });

  it('type/tag 过滤（list_notes 先例口径）；空库 total=0', async () => {
    await call('save_note', { title: '图文清单', tags: ['工作'], content: '- [ ] 甲项' });
    await call('save_note', { title: '链接清单', type: 'link', url: 'https://example.com', content: '- [ ] 乙项' });
    const byType = parseResult(await call('list_todos', { type: 'note' }));
    expect((byType['todos'] as unknown[]).map((t) => (t as Record<string, unknown>)['text'])).toEqual(['甲项']);
    const byTag = parseResult(await call('list_todos', { tag: '工作' }));
    expect((byTag['todos'] as unknown[])).toHaveLength(1);
    const none = parseResult(await call('list_todos', { tag: '不存在' }));
    expect(none['total']).toBe(0);
    expect((none['todos'] as unknown[])).toEqual([]);
  });

  it('零写入：调用前后 notes/ 目录清单不变', async () => {
    await call('save_note', { title: '只读检查', content: '- [ ] 项' });
    const { readdir } = await import('node:fs/promises');
    const notesDirBefore = (await readdir(join(env.root, 'notes'))).sort();
    await call('list_todos', {});
    const notesDirAfter = (await readdir(join(env.root, 'notes'))).sort();
    expect(notesDirAfter).toEqual(notesDirBefore);
  });
});

describe('rename_tag（0.13.0 批次 5-2 C49 写入工具——TagGovernanceService 复用）', () => {
  it('改名成功：受影响笔记标签原位替换，返回成功计数', async () => {
    const a = parseResult(await call('save_note', { title: '甲', tags: ['旧标签', '保留'], content: 'x' }));
    const b = parseResult(await call('save_note', { title: '乙', tags: ['旧标签'], content: 'y' }));
    const result = parseResult(await call('rename_tag', { from: '旧标签', to: '新标签' }));
    expect(result['successCount']).toBe(2);
    expect(result['failCount']).toBe(0);
    const notes = parseResult(await call('list_notes', {}));
    const list = notes['notes'] as Array<Record<string, unknown>>;
    const byId = new Map(list.map((n) => [n['id'] as string, n['tags'] as string[]]));
    expect(byId.get(a['id'] as string)).toEqual(['新标签', '保留']); // 原位替换保序
    expect(byId.get(b['id'] as string)).toEqual(['新标签']);
  });

  it('to 为既有标签自动转合并语义（C40 OQ5 口径——替换+去重）', async () => {
    await call('save_note', { title: '合并甲', tags: ['旧', '新'], content: 'x' });
    await call('save_note', { title: '合并乙', tags: ['旧'], content: 'y' });
    const result = parseResult(await call('rename_tag', { from: '旧', to: '新' }));
    expect(result['successCount']).toBe(2);
    const notes = parseResult(await call('list_notes', {}));
    const list = notes['notes'] as Array<Record<string, unknown>>;
    const tagsOf = (title: string): string[] => {
      const found = list.find((n) => n['title'] === title);
      expect(found).toBeDefined();
      return found!['tags'] as string[];
    };
    expect(tagsOf('合并甲')).toEqual(['新']); // 已含 target → 仅去重
    expect(tagsOf('合并乙')).toEqual(['新']); // 替换
  });

  it('空/同名校验 isError 中文（acquire 既有防御信封）', async () => {
    const empty = await call('rename_tag', { from: '', to: '新' });
    expect(empty.isError).toBe(true);
    expect(empty.content[0].text).toContain('源标签不能为空');
    const same = await call('rename_tag', { from: '同', to: '同' });
    expect(same.isError).toBe(true);
    expect(same.content[0].text).toContain('不能相同');
  });

  it('纯标签变更零快照噪音：rename 后 .kbmeta/history/ 零新增条目（C40 口径）', async () => {
    const saved = parseResult(await call('save_note', { title: '快照检查', tags: ['旧'], content: '正文不变' }));
    const id = saved['id'] as string;
    const historyDir = join(env.root, '.kbmeta', 'history', id);
    const beforeCount = await (async () => {
      try {
        return (await (await import('node:fs/promises')).readdir(historyDir)).length;
      } catch {
        return 0;
      }
    })();
    await call('rename_tag', { from: '旧', to: '新' });
    const afterCount = await (async () => {
      try {
        return (await (await import('node:fs/promises')).readdir(historyDir)).length;
      } catch {
        return 0;
      }
    })();
    expect(afterCount).toBe(beforeCount); // body 未变 → 去重规则②跳过（零快照噪音）
  });
});

// ---- 0.14.0 批次 3 C57（T10）第二批只读工具：get_backlinks / random_note + list_todos
// includeCompleted 增参（设计 1.13——全只读；真实临时知识库 + 真实 core 服务直调 handler）----

describe('get_backlinks（0.14.0 批次 3 C57 只读工具）', () => {
  it('去重聚合 + refCount：wiki 双引 + Markdown 链接形态同目标合并计数（首现序保序）', async () => {
    const b = parseResult(await call('save_note', { title: '反链目标', content: '目标正文' }));
    const bId = b['id'] as string;
    const a = parseResult(await call('save_note', {
      title: '来源笔记',
      content: `引用一 [[反链目标]]\n引用二 [[反链目标]]\n引用三 [链接形态](notes/${bId}.md)`
    }));
    const result = parseResult(await call('get_backlinks', { id: bId }));
    expect(result['id']).toBe(bId);
    expect(result['total']).toBe(1); // 三处引用 → 去重后 1 篇来源
    expect(result['backlinks']).toEqual([{ noteId: a['id'], noteTitle: '来源笔记', refCount: 3 }]);
  });

  it('自引用忠实口径含入（LinkPanel inByTarget 同源——自引 [[自身标题]] 计入）', async () => {
    const a = parseResult(await call('save_note', { title: '自引笔记', content: '自引一次 [[自引笔记]]' }));
    const aId = a['id'] as string;
    const result = parseResult(await call('get_backlinks', { id: aId }));
    expect(result['backlinks']).toEqual([{ noteId: aId, noteTitle: '自引笔记', refCount: 1 }]);
  });

  it('id 不存在 NotFound 中文信封（note-service 先例文案；guard 转 isError）', async () => {
    const result = await call('get_backlinks', { id: '00000000-0000-4000-8000-000000000000' });
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain('NOT_FOUND');
    expect(result.content[0].text).toContain('笔记不存在');
  });

  it('回收站不可为目标：删后目标 NotFound + 引用者侧宁缺勿错不建链（total=0）', async () => {
    const b = parseResult(await call('save_note', { title: '将被删目标', content: 'x' }));
    const bId = b['id'] as string;
    const a = parseResult(await call('save_note', { title: '引用者', content: '[[将被删目标]] 与 [[将被删目标]]' }));
    const aId = a['id'] as string;
    await call('delete_note', { id: bId });
    // 目标入回收站 → NotFound（listAll 活跃区天然）
    const missing = await call('get_backlinks', { id: bId });
    expect(missing.isError).toBe(true);
    expect(missing.content[0].text).toContain('笔记不存在');
    // 引用者侧：目标不在活跃集 → 不建链（宁缺勿错——wiki-links 既有口径）
    const fromA = parseResult(await call('get_backlinks', { id: aId }));
    expect(fromA['total']).toBe(0);
    expect(fromA['backlinks']).toEqual([]);
  });

  it('与 LinkPanel 口径一致：buildLinkGraph(notes).inByTarget 同源聚合等价断言', async () => {
    const b = parseResult(await call('save_note', { title: '一致性目标', content: 'x' }));
    const bId = b['id'] as string;
    await call('save_note', { title: '一致引用甲', content: `[[一致性目标]]` });
    await call('save_note', { title: '一致引用乙', content: `[[一致性目标]] 二次` });
    // 期望值 = 设计口径直算（shared/wiki-links 迁移后 MCP 侧同源可达——C49 先例）
    const notes = await env.notes.listAll();
    const refs = buildLinkGraph(notes).inByTarget.get(bId) ?? [];
    const expected = new Map<string, { noteId: string; noteTitle: string; refCount: number }>();
    for (const ref of refs) {
      const entry = expected.get(ref.sourceId);
      if (entry !== undefined) entry.refCount += 1;
      else expected.set(ref.sourceId, { noteId: ref.sourceId, noteTitle: ref.sourceTitle, refCount: 1 });
    }
    const result = parseResult(await call('get_backlinks', { id: bId }));
    expect(result['backlinks']).toEqual([...expected.values()]);
    expect(result['total']).toBe(2); // 甲乙各引一次（防直算空真）
  });

  it('零写入：调用前后 notes/ 目录清单不变（list_todos 先例同款）', async () => {
    const b = parseResult(await call('save_note', { title: '只读反链', content: 'x' }));
    await call('save_note', { title: '反链引用者', content: `[[只读反链]]` });
    const { readdir } = await import('node:fs/promises');
    const before = (await readdir(join(env.root, 'notes'))).sort();
    await call('get_backlinks', { id: b['id'] as string });
    await call('get_backlinks', { id: '00000000-0000-4000-8000-000000000000' }); // 失败路径同样零写入
    const after = (await readdir(join(env.root, 'notes'))).sort();
    expect(after).toEqual(before);
  });
});

describe('random_note（0.14.0 批次 3 C57 只读工具）', () => {
  it('空库 isError 中文「暂无可回顾的笔记」（C36 桌面状态栏文案同源）', async () => {
    const result = await call('random_note', {});
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toBe('暂无可回顾的笔记');
  });

  it('均匀性固定种子：可注入随机源三值索引互异 → 全量笔记各中一次（excludeId null 全量口径）', async () => {
    const ids: string[] = [];
    for (const t of ['均匀甲', '均匀乙', '均匀丙']) {
      ids.push(parseResult(await call('save_note', { title: t }))['id'] as string);
    }
    const spy = vi.spyOn(Math, 'random');
    try {
      const pickedIds: string[] = [];
      spy.mockReturnValueOnce(0); // floor(0×3)=0 → 首候选
      spy.mockReturnValueOnce(0.5); // floor(0.5×3)=1 → 次候选
      spy.mockReturnValueOnce(0.99); // floor(0.99×3)=2 → 末候选
      for (let i = 0; i < 3; i++) {
        const result = parseResult(await call('random_note', {}));
        const meta = result['meta'] as Record<string, unknown>;
        pickedIds.push(meta['id'] as string);
      }
      expect(new Set(pickedIds).size).toBe(3); // 三索引互异 → 三篇各中一次
      expect([...pickedIds].sort()).toEqual([...ids].sort());
    } finally {
      spy.mockRestore();
    }
  });

  it('回收站天然排除 + 完整笔记 {meta, body} 返回形态（get_note 同族）', async () => {
    const active = parseResult(await call('save_note', { title: '活跃笔记', content: '活跃正文' }));
    const doomed = parseResult(await call('save_note', { title: '将被删笔记', content: '删前正文' }));
    await call('delete_note', { id: doomed['id'] as string });
    const spy = vi.spyOn(Math, 'random').mockReturnValue(0); // 恒首候选（活跃区唯一 → 必中）
    try {
      const result = parseResult(await call('random_note', {}));
      const meta = result['meta'] as Record<string, unknown>;
      expect(meta['id']).toBe(active['id']); // 回收站笔记不可被抽中（listAll 活跃区）
      expect(meta['title']).toBe('活跃笔记');
      expect(result['body']).toBe('活跃正文'); // 完整笔记返回（含正文——回顾语义）
    } finally {
      spy.mockRestore();
    }
  });
});

describe('list_todos includeCompleted 增参（0.14.0 批次 3 C57）', () => {
  /** 现场种子：两未完成 + 一已完成 */
  async function seedTodoNote(): Promise<string> {
    const saved = parseResult(await call('save_note', {
      title: '开关清单',
      content: '- [ ] 待办一\n- [x] 已完成项\n- [ ] 待办二'
    }));
    return saved['id'] as string;
  }

  it('includeCompleted=true：全量含已完成项 + 字段契约不变（checked=true 条目在列）', async () => {
    const id = await seedTodoNote();
    const result = parseResult(await call('list_todos', { includeCompleted: true }));
    expect(result['total']).toBe(3);
    const todos = result['todos'] as Array<Record<string, unknown>>;
    expect(todos.map((t) => t['text'])).toEqual(['待办一', '已完成项', '待办二']); // 文档序
    const done = todos.find((t) => t['text'] === '已完成项')!;
    expect(done['checked']).toBe(true); // 已完成项在列（增参本体）
    expect(done['noteId']).toBe(id);
    expect(done['noteTitle']).toBe('开关清单');
    expect(typeof done['indentLevel']).toBe('number'); // 字段契约不变（与缺省口径同构）
    expect(typeof done['orderIndex']).toBe('number');
  });

  it('includeCompleted 缺省：仅未完成零回归（现状口径——既有断言同款）', async () => {
    await seedTodoNote();
    const result = parseResult(await call('list_todos', {}));
    expect(result['total']).toBe(2);
    const todos = result['todos'] as Array<Record<string, unknown>>;
    expect(todos.map((t) => t['text'])).toEqual(['待办一', '待办二']);
    expect(todos.every((t) => t['checked'] === false)).toBe(true);
  });

  it('includeCompleted=false 显式：与缺省同口径（仅未完成）', async () => {
    await seedTodoNote();
    const result = parseResult(await call('list_todos', { includeCompleted: false }));
    expect(result['total']).toBe(2);
    expect((result['todos'] as Array<Record<string, unknown>>).every((t) => t['checked'] === false)).toBe(true);
  });
});

// ---- 0.15.0 批次 4 C66（T06）第三批：search_knowledge 操作符编排 + get_forwardlinks ----

describe('search_knowledge 操作符编排（0.15.0 批次 4 C66——桌面三路径同源）', () => {
  it('empty 四态空集：tag:/type:非法/-/task: → total 0 hits []（不发索引请求——桌面空短路同源）', async () => {
    await call('save_note', { title: '任意笔记', content: '正文内容' });
    for (const q of ['tag:', 'type:不存在类型', '-', 'task:']) {
      const result = parseResult(await call('search_knowledge', { query: q }));
      expect(result['total']).toBe(0);
      expect(result['hits']).toEqual([]);
    }
  });

  it('token 路径过滤：tag:报销 -归档 跨族 AND（与桌面 filterHitsBySyntax 同源等价）', async () => {
    await call('save_note', { title: '含归档', content: '正文提及归档事项', tags: ['报销'] });
    await call('save_note', { title: '干净笔记', content: '正文干净', tags: ['报销'] });
    const result = parseResult(await call('search_knowledge', { query: 'tag:报销 -归档' }));
    const hits = result['hits'] as Array<{ id: string; relativePath?: string }>;
    expect(hits).toHaveLength(1);
    expect(hits[0].id).toBe((await env.notes.listAll()).find((n) => n.meta.title === '干净笔记')?.meta.id);
  });

  it('纯操作符路径：buildOperatorHits 全活跃过滤 + limit 截断（MCP 参数语义忠实——UNCLEAR-11）', async () => {
    for (const t of ['一', '二', '三']) await call('save_note', { title: `笔记${t}`, content: `正文${t}`, tags: ['集合x'] });
    const all = parseResult(await call('search_knowledge', { query: 'tag:集合x' }));
    expect(all['total']).toBe(3);
    const limited = parseResult(await call('search_knowledge', { query: 'tag:集合x', limit: 2 }));
    expect(limited['total']).toBe(2); // slice(0, limit)——桌面全量口径差异在案
    // 操作符路径 snippet 恒空串（C53 L134 同源）+ relativePath 照补（enrichment 统一）
    const hits = limited['hits'] as Array<{ snippet: string; relativePath?: string }>;
    expect(hits.every((h) => h.snippet === '')).toBe(true);
    expect(hits.every((h) => typeof h.relativePath === 'string')).toBe(true);
  });

  it('任务操作符双端同源：task-todo: 与桌面 matchesSyntax 同一纯函数（shared 天然可达）', async () => {
    await call('save_note', { title: '待办笔记', content: '- [ ] 报销差旅\n' });
    await call('save_note', { title: '完成笔记', content: '- [x] 报销完成\n' });
    const result = parseResult(await call('search_knowledge', { query: 'task-todo:报销' }));
    const hits = result['hits'] as Array<{ id: string }>;
    expect(hits).toHaveLength(1);
    expect(hits[0].id).toBe((await env.notes.listAll()).find((n) => n.meta.title === '待办笔记')?.meta.id);
  });

  it('普通查询恒等零回归：无操作符查询与既有行为一致（token 直通 + 溯源）', async () => {
    await call('save_note', { title: '恒等笔记', content: '关键词内容检索' });
    const result = parseResult(await call('search_knowledge', { query: '关键词内容' }));
    expect(result['total']).toBe(1);
    const hits = result['hits'] as Array<{ id: string; score: number; snippet: string; relativePath?: string }>;
    expect(hits[0].score).toBeGreaterThan(0);
    expect(typeof hits[0].relativePath).toBe('string');
  });
});

describe('get_forwardlinks（0.15.0 批次 4 C66 只读工具——outBySource 镜像）', () => {
  it('按目标聚合 + refCount：双引同目标合并计数（首现序保序——get_backlinks counter 镜像）', async () => {
    const b = parseResult(await call('save_note', { title: '出链目标', content: '目标正文' }));
    const bId = b['id'] as string;
    const a = parseResult(await call('save_note', {
      title: '出链来源',
      content: `引用一 [[出链目标]]\n引用二 [[出链目标]]\n引用三 [链接形态](notes/${bId}.md)`
    }));
    const result = parseResult(await call('get_forwardlinks', { id: a['id'] as string }));
    expect(result['id']).toBe(a['id']);
    expect(result['total']).toBe(1); // 三处引用 → 去重后 1 个目标
    expect(result['links']).toEqual([{ targetId: bId, targetTitle: '出链目标', refCount: 3 }]);
  });

  it('多目标各计其数：不同目标分别聚合（targetId 维度）', async () => {
    await call('save_note', { title: '目标甲', content: 'x' });
    await call('save_note', { title: '目标乙', content: 'x' });
    const a = parseResult(await call('save_note', { title: '多目标来源', content: '[[目标甲]] 与 [[目标乙]] 及 [[目标甲]] 再次' }));
    const result = parseResult(await call('get_forwardlinks', { id: a['id'] as string }));
    expect(result['total']).toBe(2);
    const links = result['links'] as Array<{ targetId: string; targetTitle: string; refCount: number }>;
    expect(links[0].targetTitle).toBe('目标甲');
    expect(links[0].refCount).toBe(2);
    expect(links[1].targetTitle).toBe('目标乙');
    expect(links[1].refCount).toBe(1);
  });

  it('自引用忠实口径含入（出链节现——UNCLEAR-2 与入链节对称）', async () => {
    const a = parseResult(await call('save_note', { title: '自引出链', content: '自引一次 [[自引出链]]' }));
    const result = parseResult(await call('get_forwardlinks', { id: a['id'] as string }));
    expect(result['links']).toEqual([{ targetId: a['id'], targetTitle: '自引出链', refCount: 1 }]);
  });

  it('id 不存在 NotFound 中文信封（get_backlinks L233 先例逐字同源）', async () => {
    const result = await call('get_forwardlinks', { id: '00000000-0000-4000-8000-000000000000' });
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain('NOT_FOUND');
    expect(result.content[0].text).toContain('笔记不存在');
  });

  it('回收站不可为目标/来源：删后来源侧不建链（宁缺勿错——wiki-links L272 口径）', async () => {
    const b = parseResult(await call('save_note', { title: '将删出链目标', content: 'x' }));
    const bId = b['id'] as string;
    const a = parseResult(await call('save_note', { title: '出链引用者', content: '[[将删出链目标]]' }));
    const aId = a['id'] as string;
    await call('delete_note', { id: bId });
    const missing = await call('get_forwardlinks', { id: bId });
    expect(missing.isError).toBe(true); // 目标入回收站 → NotFound
    const fromA = parseResult(await call('get_forwardlinks', { id: aId }));
    expect(fromA['total']).toBe(0);
    expect(fromA['links']).toEqual([]);
  });

  it('与 buildLinkGraph(notes).outBySource 同源聚合等价断言（防直算空真——get_backlinks L238 同款）', async () => {
    await call('save_note', { title: '一致出链目标', content: 'x' });
    await call('save_note', { title: '一致出链来源', content: '[[一致出链目标]] 与 [[一致出链目标]]' });
    const notes = await env.notes.listAll();
    const source = notes.find((n) => n.meta.title === '一致出链来源');
    expect(source).toBeDefined();
    const links = buildLinkGraph(notes).outBySource.get(source!.meta.id) ?? [];
    const expected = new Map<string, { targetId: string; targetTitle: string; refCount: number }>();
    const titleById = new Map(notes.map((n) => [n.meta.id, n.meta.title]));
    for (const link of links) {
      const entry = expected.get(link.targetId);
      if (entry !== undefined) entry.refCount += 1;
      else expected.set(link.targetId, { targetId: link.targetId, targetTitle: titleById.get(link.targetId) ?? '', refCount: 1 });
    }
    const result = parseResult(await call('get_forwardlinks', { id: source!.meta.id }));
    expect(result['links']).toEqual([...expected.values()]);
    expect(result['total']).toBe(1); // 防直算空真：确有一目标两引用
  });

  it('零写入：调用前后 notes/ 目录清单不变（全只读纪律）', async () => {
    const a = parseResult(await call('save_note', { title: '只读出链', content: '[[出链自身]]' }));
    const { readdir } = await import('node:fs/promises');
    const before = (await readdir(join(env.root, 'notes'))).sort();
    await call('get_forwardlinks', { id: a['id'] as string });
    await call('get_forwardlinks', { id: '00000000-0000-4000-8000-000000000000' }); // 失败路径同样零写入
    const after = (await readdir(join(env.root, 'notes'))).sort();
    expect(after).toEqual(before);
  });
});
