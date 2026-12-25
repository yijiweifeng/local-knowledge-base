/**
 * C94 MCP 工具面补强（14→17）— 测试先写（v0.19.0 批 3；QA「严过关」撰写，写测试角色 ≠ 写代码角色）。
 * 三新工具 get_related / get_summaries / get_vault_stats + 读写权限开关 + 双端同源回环守护。
 *
 * 依据（EARS 回溯，spec.md §9 C94 + §12 步 4「MCP 双端同源回环（批 3 起必测）」+ §2 批 3 表①）：
 * - ①「When 外部 Agent 调用 get_related/get_summaries/get_vault_stats，系统必须返回与桌面端同源数据
 *   （shared 纯函数复用，14→17 工具）」——oracle 等价断言承载（C87 query-block oracle 先例同族：
 *   handler 输出 vs shared 纯函数直调输出逐位一致——复用证明的独立自证，非产品逻辑复述）。
 * - ②「When 读写权限开关关闭写工具，MCP 端必须拒写并披露」——机制两读（handler 级拒绝 vs 注册级缺席）
 *   登记 test-plan §7.2；本案钉调用级可观测契约（库零写入不变量 + isError 拒绝时披露文案非空）。
 * - ③「While 工具扩展，mcp-tools.test.ts 契约断言与 README 工具清单必须同步更新」——mcp-tools.test
 *   为受保护面（56 绿零触碰纪律），其 L91「14 工具」钉死断言的 14→17 受控更新属编排者授权通道
 *   （碰撞表预登记 test-plan §5）；README 工具表同步（7 条陈旧→17）归文档面迭代/Phase 4（§5 预登记）。
 *
 * 契约（QA 提案口径——模块落位与 API 签名为设计轮/架构域确认项；批 1 D-1 纪律：设计锁定文本与本案
 * 冲突时断言机械改址/改名，语义零改动）：
 * - 三新工具落位 tools-read.ts 扩展（只读优先——C94 标题口径；或新 tools-batch3.ts 建件，import 面
 *   机械改址预授权同批 2 C86 先例）；返回形态提案：get_related = { id, total, items: RelatedItem[] }
 *   （get_backlinks { id, total, backlinks } 同族）/ get_summaries = { total, summaries: [{ id, title,
 *   text, degraded }] }（list_notes total+条目同族）/ get_vault_stats = { noteCount, trashCount,
 *   tagCount, byType: { note, link, video, music } }（VALID_NOTE_TYPES 四键全携含零值）。
 * - 双端同源消费面：get_related 复用 shared/related-notes buildRelatedIndex/scoreRelated（桌面侧
 *   ipc-handlers.ts L65/L459 同纯函数——OPEN-DECISIONS L20「批 3 C94 轮双端同源落位」议题承载面）；
 *   get_summaries 复用 shared/summary extractSummary（桌面侧 ipc-handlers L87/L220 + summary-scheduler
 *   L38/L254 同纯函数）；TokenizeFn 注入口径单一来源 = core/search/tokenizer（2-gram——桌面侧
 *   relatedTokenize/summaryTokenize 注入同款纪律）。
 * - 权限开关：机制 = CLI 参数传输（编排者 2026-12-24 架构师裁定在案——C94 零新频道；config 段
 *   → mcp-manager spawn 传参 → bin.ts 解析 → ToolContext 装配端点链，architecture §1.5-3「MCP 进程
 *   只拿 --root 不触应用 config」纪律下唯一合法通道）；QA 提案 ToolContext 扩展字段
 *   writeToolsEnabled（缺省 true 零回归；字段命名为提案面——设计锁定后机械改址 D-1）。
 *
 * 夹具算术披露（桌面算术联立验算——批 1/批 2 夹具互检纪律固化；三轮 scratch 脚本 node 实跑核验，
 * 2026-12-24，真实 Tokenizer/buildLinkGraph/scoreRelated/createTestEnv 装配非手算）：
 * - get_related 夹具族（A 目标/B 共标签/C 共链/D 仅 token/E 无关/T 链接目标）scoreRelated 实算值：
 *   C = score 6 strong [shared-link, token-overlap]（共引用 1 篇 + 词面重叠 4 处）；T = score 4 weak
 *   [token-overlap]（词面重叠 4 处——链接文本「目标/标笔/笔记/引用」共现族，目标笔记 token 兜底如实）；
 *   B = score 3 medium [shared-tag]（共标签：矿物）；D = score 3 weak [token-overlap]（词面重叠 3 处
 *   = 紫水/水晶/形成）；E 零候选排除（A∩E token 集 = ∅ 实算钉死）；A 自身排除。全序 = C > T > B > D。
 * - 第一轮验算教训修正登记：B 标题初版「树木年轮笔记」含「笔记」token 与 A 链接文本共现（A∩B=["笔记"]
 *   实算显形）→ 修正为「树木年轮记录」（A∩B=∅ 复算钉死）——批 2「红相位掩盖族」教训预防性执行
 *   （互斥维度 disjoint 在登记前暴露而非实现落地后）。
 * - limit 截断实算：limit=2 → top-2 = [C(6), T(4)]（分数唯一头部——tie-break 无关稳定）；缺省
 *   RELATED_TOP_N=8（constants.ts:202）> 全候选 4 → 零截断；limit=0 → 0 条（scoreRelated max(0,limit) 口径）。
 * - get_summaries 单句夹具实算：body「紫水晶洞的形成需要高温高压环境。」→ extractSummary text =
 *   「紫水晶洞的形成需要高温高压环境」（尾句号经分句符集剥除——实算值非原句全等，夹具按实算钉死）；
 *   空 body → { text: '', degraded: true }（C92-② 降级口径实算）。
 * - get_vault_stats 夹具实算（createTestEnv 真装配）：甲(note,矿物)/乙(note,矿物+宝石)/丙(link,url,链接)/
 *   丁(note)→delete → noteCount=3 / trashCount=1 / tagCount=3（矿物2+宝石1+链接1）/ byType note2+link1
 *   +video0+music0。
 * - 落盘回环保真（第三轮验算）：夹具 body/tags/title 经 NoteService.create→read 往返零改写（含链接
 *   文本「引用见[[目标笔记]]。」与空 body 形态）；T 存在时 A 出链解析命中（buildLinkGraph 回环 OK）。
 * - SSE/选区/摘要码点算术面本文件零适用（披露于 ai-sse/ai-selection/ai-answer 头注）。
 *
 * 夹具互检披露（批 1 两枚同根因教训固化——四闸口径 + disjoint 键空间；批 2 六文件先例承用）：
 * - 合法性闸：夹具笔记 id 全部 UUID 形态（UUID_PATTERN 实算核验——NoteService.create assertValidId
 *   盘上路径闸前置）；权限开关夹具 id 同族。
 * - 存在性闸：get_related 链接维度依赖 T（目标笔记）真实落盘存在（buildLinkGraph 解析命中前提——
 *   noteExists stat 族语义）；T 缺席夹具与 T 在场夹具为互斥前提分 fixture 用例（不混用）。
 * - 剪枝/容量闸：本文件零适用面判定（批 3 C94 无 recent/prefs 写路径夹具、无容量/配额写路径——
 *   防后续批误读为遗漏，批 2 报告 §7-1 容量闸零适用先例同口径披露）。
 * - disjoint 键空间：权限开（it17/it18 夹具笔记「权限开写测试」）vs 权限关（it16 零写入不变量——
 *   关态夹具笔记永不落盘）夹具键空间互斥；get_related 维度夹具（B 共标签/C 共链/D token/E 无关）
 *   五组 token/标签/链接键空间两两 disjoint（A∩B=∅ / A∩E=∅ 实算钉死；C/T 链接文本共现族为
 *   同族有意共现非矛盾——断言面按维度 presence 分用例不交叉）；三工具 describe 组夹具各自独立
 *   seed（beforeEach 全量新 env——跨用例零状态泄漏）。
 *
 * 红绿预期：本文件可收集侧（import 面全既有模块——零 TS2307/TS2305）；预期红 16 例（三新工具未注册/
 * 权限开关未建/MCP 侧消费面未接线——Phase 3 C94 迭代建件转绿，迭代责任表 test-plan §5）；绿守护 5 例
 * （既有 14 工具零回归/权限开默认写可用/关态读可用/桌面侧 related+summary 消费面现状——当前即绿激活，
 * Phase 3 施工破坏即回归）。零真实网络（MCP 进程内直调 handler——无 fetch 无端口监听）；零真实库
 * （createTestEnv = os.tmpdir 隔离夹具，E:\tool\zsk\data 零触达）；零 git 操作。
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { readdir, readFile, access } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Tokenizer } from '../../core/search/tokenizer';
import { createTestEnv, type TestEnv } from '../../core/__tests__/fixtures';
import { registerReadTools, type ToolResult } from '../tools-read';
import { registerWriteTools } from '../tools-write';
import { buildRelatedIndex, scoreRelated } from '../../shared/related-notes';
import { extractSummary } from '../../shared/summary';
import type { ToolContext, ToolDef } from '../server';
import type { Note } from '../../shared/types';

const HERE = dirname(fileURLToPath(import.meta.url));
/** src 根（src/mcp/__tests__ 上溯两级）——桌面侧消费面源码守护路径基 */
const SRC = join(HERE, '..', '..');

/** 既有 14 工具清单（mcp-tools.test L93-95 同源钉死——批 3 增量零回归基线） */
const EXISTING_TOOLS = [
  'delete_note', 'get_backlinks', 'get_forwardlinks', 'get_note', 'list_notes', 'list_tags',
  'list_todos', 'list_trash', 'random_note', 'rename_tag', 'restore_note', 'save_note',
  'search_knowledge', 'update_note'
];
/** 批 3 三新工具（EARS C94-① 14→17） */
const BATCH3_TOOLS = ['get_related', 'get_summaries', 'get_vault_stats'];
/** 批 4 一新工具（C105 17→18——list_due_cards 只读；iter-4 任务书预登记 + system-design §4.7） */
const BATCH4_TOOLS = ['list_due_cards'];

/** get_related 载荷条目视图（RelatedItem 形状面——提案 { id, total, items } 的 items 元素） */
interface RelatedItemView {
  id: string;
  title: string;
  score: number;
  strength: string;
  reasons: Array<{ dimension: string; detail: string }>;
}

let env: TestEnv;
let tools: Map<string, ToolDef>;
const tk = new Tokenizer();
/** TokenizeFn 注入（2-gram 口径单一来源 = core/search/tokenizer——桌面侧同款纪律） */
const tok = (text: string): string[] => tk.tokenize(text);

function note(id: string, title: string, tags: string[], body: string, type: Note['meta']['type'] = 'note', url?: string): Note {
  return {
    meta: {
      id, type, title, tags,
      ...(url !== undefined ? { url } : {}),
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z'
    },
    body,
    relativePath: '',
    absolutePath: undefined
  };
}

/** get_related 夹具族（三轮验算钉死值——A 目标/B 共标签/C 共链/D token/E 无关/T 链接目标） */
const FX = {
  a: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  b: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  c: 'cccccccc-cccc-cccc-cccc-cccccccccccc',
  d: 'dddddddd-dddd-dddd-dddd-dddddddddddd',
  e: 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
  t: 'ffffffff-ffff-ffff-ffff-ffffffffffff'
};
const relatedFixtures = (): Note[] => [
  note(FX.a, '紫水晶洞', ['矿物'], '紫水晶洞在高温高压下形成。引用见[[目标笔记]]。'),
  note(FX.b, '树木年轮记录', ['矿物', '宝石'], '树木与年轮记录水文变化。'),
  note(FX.c, '同样引用目标者', [], '同样引用了[[目标笔记]]这篇。'),
  note(FX.d, '紫水晶的形成', [], '紫水晶的形成过程。'),
  note(FX.e, '咖啡冲煮', ['饮品'], '咖啡烘焙与冲煮参数。'),
  note(FX.t, '目标笔记', [], '这是一篇被引用的目标笔记。')
];

async function seedRelatedFixtures(): Promise<void> {
  for (const n of relatedFixtures()) await env.notes.create(n);
}

function parseResult(result: ToolResult): Record<string, unknown> {
  expect(result.isError, '成功结果不得携带 isError').toBeUndefined();
  return JSON.parse(result.content[0].text) as Record<string, unknown>;
}

async function call(name: string, args: Record<string, unknown>): Promise<ToolResult> {
  const def = tools.get(name);
  if (!def) throw new Error(`工具未注册: ${name}`);
  return def.handler(args);
}

async function countNoteFiles(): Promise<number> {
  try {
    const entries = await readdir(join(env.root, 'notes'));
    return entries.filter((f) => f.endsWith('.md')).length;
  } catch {
    return 0;
  }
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
    tagGovernance: env.tagGovernance,
    syncReader: env.syncStore
  };
  const defs = [...registerReadTools(ctx), ...registerWriteTools(ctx)];
  tools = new Map(defs.map((d) => [d.name, d]));
});

afterEach(async () => {
  await env.cleanup();
});

describe('C94-①/C105 工具注册完整性（14→17→18 契约面——mcp-tools.test 受保护面零触碰，本文件承载批 3+批 4 增量）', () => {
  it('既有 14 工具全数在位零回归（spec §10 兼容性「MCP 14 工具行为零退化（新工具只增）」——批 3 视角加守；mcp-tools.test L91 同族钉的增量守护非替代）', () => {
    for (const name of EXISTING_TOOLS) {
      expect(tools.has(name), `既有工具缺失: ${name}（批 3 只增纪律——删除即回归）`).toBe(true);
    }
  });

  it('注册全部 18 个工具：既有 14 + get_related/get_summaries/get_vault_stats + list_due_cards（EARS C94-①「14→17 工具」+ C105「17→18」——预期红：Phase 3 C94/C105 迭代建件转绿）', () => {
    expect(tools.size, '批 3+4 工具总数应为 18（14+3+1——EARS C94-①/C105；mcp-tools.test 17 钉的受控更新碰撞面预登记 test-plan §5）').toBe(18);
    expect([...tools.keys()].sort(), '工具名单 = 既有 14 + 批 3 三新 + 批 4 一新（排序族纪律——mcp-tools.test L93 同款口径）')
      .toEqual([...EXISTING_TOOLS, ...BATCH3_TOOLS, ...BATCH4_TOOLS].sort());
  });
});

describe('C94-① get_related 双端同源（oracle 等价——spec §12 步 4 批 3 起必测回环；C87 oracle 先例同族）', () => {
  it('get_related 注册 + inputSchema id 必填（zod 形状面——get_backlinks L256-258 同族先例；预期红）', () => {
    const def = tools.get('get_related');
    expect(def, 'get_related 应注册（EARS C94-① 三新工具枚 1）').toBeDefined();
    expect(Object.keys(def!.inputSchema), 'inputSchema 应含 id 必填参数（noteId UUID 形态——get_backlinks 同构）').toContain('id');
  });

  it('命中集与维度断言：C 共链+token / T 目标笔记兜底 / B 共标签 / D 仅 token / E 零候选排除 / A 自身排除（三轮实算钉死值；预期红）', async () => {
    await seedRelatedFixtures();
    const data = parseResult(await call('get_related', { id: FX.a }));
    expect(data['id'], '载荷 id 回显目标笔记').toBe(FX.a);
    const items = data['items'] as RelatedItemView[];
    expect(Array.isArray(items), 'items 应为数组（提案形状 { id, total, items }——get_backlinks 同族）').toBe(true);
    expect(data['total'], 'total = 候选数 4（B/C/D/T——E 零候选排除不得呈虚假关联）').toBe(4);
    const byId = new Map(items.map((r) => [r.id, r]));
    // C：共链 + 链接文本 token 共现 → 两维 strong（实算 score 6）
    expect(byId.get(FX.c)?.score, 'C score = 共链 1×2 + token 重叠 4×1 = 6（实算钉死）').toBe(6);
    expect(byId.get(FX.c)?.strength, 'C 两维 → strong').toBe('strong');
    expect(byId.get(FX.c)?.reasons.map((r) => r.dimension), 'C 维度序 = shared-link → token-overlap（§4.2 表序）')
      .toEqual(['shared-link', 'token-overlap']);
    // T：目标笔记 token 兜底（链接文本共现族——weak 如实披露档）
    expect(byId.get(FX.t)?.score, 'T score = token 重叠 4×1 = 4（实算钉死）').toBe(4);
    expect(byId.get(FX.t)?.strength, 'T 仅 token 维 → weak（孤立兜底披露档——C88-③ 口径）').toBe('weak');
    // B：共标签单维 medium（第一轮验算修正后 A∩B=∅ 复算钉死）
    expect(byId.get(FX.b)?.score, 'B score = 共标签 1×3 = 3（实算钉死）').toBe(3);
    expect(byId.get(FX.b)?.strength, 'B 恰 1 维非重叠 → medium').toBe('medium');
    expect(byId.get(FX.b)?.reasons.map((r) => r.dimension), 'B 维度 = shared-tag 单维').toEqual(['shared-tag']);
    // D：仅 token 重叠（紫水/水晶/形成 3 枚——实算钉死）
    expect(byId.get(FX.d)?.score, 'D score = token 重叠 3×1 = 3（实算钉死）').toBe(3);
    expect(byId.get(FX.d)?.strength, 'D 仅 token 维 → weak').toBe('weak');
    // E：零候选排除（A∩E token/标签/链接三维全空——不得呈虚假关联）
    expect(byId.has(FX.e), 'E 与 A 三维交集全空 → 零候选排除（EARS C88-③ 数据面）').toBe(false);
    // A：自身排除（含自指链接也不得入结果——DESIGN §4.2 架构纪律）
    expect(byId.has(FX.a), '目标笔记自身排除').toBe(false);
  });

  it('oracle 等价：handler 输出 === scoreRelated∘buildRelatedIndex 直调（同 env 同 Tokenizer——双端同源零漂移自证；预期红）', async () => {
    await seedRelatedFixtures();
    const result = parseResult(await call('get_related', { id: FX.a }));
    const handlerItems = result['items'] as RelatedItemView[];
    // 直调面：桌面侧同款编排（listAll → buildRelatedIndex(tokenize 注入) → scoreRelated——ipc-handlers L459 同构）
    const notes = await env.notes.listAll();
    const oracle = scoreRelated(buildRelatedIndex(notes, tok), FX.a);
    expect(handlerItems, 'MCP handler 与 shared 纯函数直调逐位一致（双端同源回环——spec §12 步 4 必测面）').toEqual(oracle);
  });

  it('limit 截断：limit=2 → top-2 = [C(6), T(4)]（分数唯一头部 tie-break 无关稳定；缺省 8 > 候选 4 零截断；预期红）', async () => {
    await seedRelatedFixtures();
    const data = parseResult(await call('get_related', { id: FX.a, limit: 2 }));
    const items = data['items'] as RelatedItemView[];
    expect(items.length, 'limit=2 → 2 条（忠实「最大返回条数」语义——search_knowledge limit 同族）').toBe(2);
    expect(items[0].id, 'top-1 = C（score 6 唯一头部）').toBe(FX.c);
    expect(items[1].id, 'top-2 = T（score 4 次头——实算钉死序）').toBe(FX.t);
  });

  it('笔记不存在 → NotFoundError 中文信封 isError + 「笔记不存在」文案（get_backlinks L264-267 逐字同源口径；预期红）', async () => {
    const result = await call('get_related', { id: '99999999-9999-9999-9999-999999999999' });
    expect(result.isError, '库内无此笔记 → isError（guard 业务异常转错误结果——tools-read L30-38 既有机制）').toBe(true);
    expect(result.content[0].text, '拒绝文案含「笔记不存在」（get_backlinks/get_forwardlinks 中文信封同源）').toContain('笔记不存在');
  });

  it('零写入：调用前后 notes/*.md 文件数不变（只读优先——C94 标题口径；反作弊零写入断言面；预期红）', async () => {
    await seedRelatedFixtures();
    const before = await countNoteFiles();
    expect(before, '前置夹具 6 篇落盘（存在性闸——T 在场前提）').toBe(6);
    await call('get_related', { id: FX.a });
    const after = await countNoteFiles();
    expect(after, 'get_related 只读零写入（文件数不变——EARS 只读优先纪律）').toBe(before);
  });
});

describe('C94-① get_summaries 双端同源（extractSummary 复用——桌面侧 ipc-handlers L220/summary-scheduler L254 同纯函数；预期红）', () => {
  it('注册 + 形状 { total, summaries: [{ id, title, text, degraded }] }（list_notes total+条目同族提案；设计待定 §7.2 登记）', async () => {
    const def = tools.get('get_summaries');
    expect(def, 'get_summaries 应注册（EARS C94-① 三新工具枚 2）').toBeDefined();
    await env.notes.create(note('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '形状夹具', [], '形状夹具正文内容。'));
    const data = parseResult(await call('get_summaries', {}));
    expect(Array.isArray(data['summaries']), 'summaries 应为数组（提案形状——设计轮锁定时机械改址 D-1）').toBe(true);
    const entries = data['summaries'] as Array<Record<string, unknown>>;
    expect(entries.length, 'total 与条目数一致').toBe(data['total']);
    for (const entry of entries) {
      expect(Object.keys(entry).sort(), '条目键集 = { degraded, id, text, title }（形状锁——database-view 形状即契约先例同族）')
        .toEqual(['degraded', 'id', 'text', 'title']);
    }
  });

  it('单句笔记 text === extractSummary 直调 oracle（尾句号剥除实算值「紫水晶洞的形成需要高温高压环境」；预期红）', async () => {
    const body = '紫水晶洞的形成需要高温高压环境。';
    await env.notes.create(note('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '水晶笔记', [], body));
    const data = parseResult(await call('get_summaries', {}));
    const entries = data['summaries'] as Array<{ id: string; title: string; text: string; degraded: boolean }>;
    const entry = entries.find((e) => e.title === '水晶笔记');
    expect(entry, '单句笔记应入 summaries（listAll 活跃区口径）').toBeDefined();
    expect(entry!.text, 'text = 实算值（分句符集剥尾句号——三轮验算钉死非原句全等）').toBe('紫水晶洞的形成需要高温高压环境');
    expect(entry!.degraded, '单句有效笔记非降级').toBe(false);
    // oracle 等价：桌面侧同款纯函数直调（ipc-handlers L220 编排同构）
    const read = await env.notes.read('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');
    const oracle = extractSummary({ title: read.meta.title, body: read.body, tokenize: tok });
    expect(entry!.text, 'oracle 等价：handler text === extractSummary 直调 text（双端同源零漂移）').toBe(oracle.text);
  });

  it('空 body 笔记 → degraded 条目（text 空串 + degraded true——C92-② 降级口径「不得报错」数据面同源；预期红）', async () => {
    await env.notes.create(note('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '空笔记', [], ''));
    const data = parseResult(await call('get_summaries', {}));
    const entries = data['summaries'] as Array<{ title: string; text: string; degraded: boolean }>;
    const entry = entries.find((e) => e.title === '空笔记');
    expect(entry, '空笔记应入 summaries（降级条目非缺失——EARS C92-②「不得报错」）').toBeDefined();
    expect(entry!.degraded, '空 body → degraded true（extractSummary 实算口径）').toBe(true);
    expect(entry!.text, 'degraded 条目 text 恒空串（SummaryOutput 形状钉死——summary.ts L52-58）').toBe('');
  });

  it('limit 截断：seed 2 篇 → limit=1 → 1 条（list_notes 默认 100 cap 500 先例口径提案；预期红）', async () => {
    await env.notes.create(note('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '截断甲', [], '甲正文内容示例。'));
    await env.notes.create(note('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '截断乙', [], '乙正文内容示例。'));
    const data = parseResult(await call('get_summaries', { limit: 1 }));
    const entries = data['summaries'] as Array<{ id: string }>;
    expect(entries.length, 'limit=1 → 1 条（忠实最大返回条数语义）').toBe(1);
    expect(['aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'], '条目为夹具集成员（序断言不钉——listAll 序口径设计待定）').toContain(entries[0].id);
  });
});

describe('C94-① get_vault_stats 双端同源（core 服务同数据源聚合——笔记/回收站/标签计数；预期红）', () => {
  it('注册 + 形状 { noteCount, trashCount, tagCount, byType{note,link,video,music} }（四类型键全携含零值；预期红）', async () => {
    const def = tools.get('get_vault_stats');
    expect(def, 'get_vault_stats 应注册（EARS C94-① 三新工具枚 3）').toBeDefined();
    const data = parseResult(await call('get_vault_stats', {}));
    for (const key of ['noteCount', 'trashCount', 'tagCount', 'byType']) {
      expect(data, `形状键 ${key} 应在位（提案形状——设计轮锁定 D-1）`).toHaveProperty(key);
    }
    const byType = data['byType'] as Record<string, number>;
    expect(Object.keys(byType).sort(), 'byType 四类型键全携（VALID_NOTE_TYPES 同源——零值键照常）')
      .toEqual(['link', 'music', 'note', 'video']);
  });

  it('计数 = core 服务直聚合（三轮实算夹具：3 活跃/1 回收站/3 标签/byType note2+link1；预期红）', async () => {
    await env.notes.create(note('11111111-1111-1111-1111-111111111111', '甲笔记', ['矿物'], '甲正文内容。'));
    await env.notes.create(note('22222222-2222-2222-2222-222222222222', '乙笔记', ['矿物', '宝石'], '乙正文内容。'));
    await env.notes.create(note('33333333-3333-3333-3333-333333333333', '丙链接', ['链接'], '', 'link', 'https://example.com/a'));
    const temp = await env.notes.create(note('44444444-4444-4444-4444-444444444444', '丁待删', [], '丁正文内容。'));
    await env.notes.delete(temp.meta.id);
    const data = parseResult(await call('get_vault_stats', {}));
    expect(data['noteCount'], 'noteCount = 活跃区 3（丁已软删除——listAll 活跃区口径）').toBe(3);
    expect(data['trashCount'], 'trashCount = 回收站 1（listTrash 口径）').toBe(1);
    expect(data['tagCount'], 'tagCount = 3（矿物2 + 宝石1 + 链接1——countByTag 口径）').toBe(3);
    const byType = data['byType'] as Record<string, number>;
    expect(byType['note'], 'byType.note = 2').toBe(2);
    expect(byType['link'], 'byType.link = 1').toBe(1);
    expect(byType['video'], 'byType.video = 0（零值键照常——四类型全携形状）').toBe(0);
    expect(byType['music'], 'byType.music = 0').toBe(0);
  });

  it('零写入：调用前后 notes/*.md 与 .trash/ 文件数不变（只读统计——反作弊零写入断言面；预期红）', async () => {
    await env.notes.create(note('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '统计夹具', [], '统计夹具正文。'));
    const beforeNotes = await countNoteFiles();
    const data = parseResult(await call('get_vault_stats', {}));
    expect(data['noteCount'], '前置 1 篇活跃').toBe(1);
    expect(await countNoteFiles(), 'get_vault_stats 只读零写入（文件数不变）').toBe(beforeNotes);
  });
});

describe('C94-② 读写权限开关（EARS「关闭写工具时 MCP 端必须拒写并披露」——机制两读 §7.2 登记）', () => {
  it('开关关 → 写被拒：库零写入不变量 + handler 在位时 isError=true 且披露文案非空（预期红——Phase 3 建件转绿）', async () => {
    // QA 提案：ToolContext 扩展字段 writeToolsEnabled（缺省 true 零回归）；变量展开零 TS 噪声（excess property check 规避）
    const baseCtx: ToolContext = {
      vault: env.vault, notes: env.notes, search: env.search, tags: env.tags,
      tagGovernance: env.tagGovernance, syncReader: env.syncStore
    };
    const ctxOff = { ...baseCtx, writeToolsEnabled: false };
    const defsOff = registerWriteTools(ctxOff);
    const def = defsOff.find((d) => d.name === 'save_note');
    const before = await countNoteFiles();
    let disclosure = '';
    if (def !== undefined) {
      const result = await def.handler({ title: '权限关写测试', content: '关态写入尝试' });
      expect(result.isError, 'handler 级拒绝读法：isError=true（注册级缺席读法由下行不变量承载——机制两读 §7.2）').toBe(true);
      disclosure = result.content[0]?.text ?? '';
    }
    const after = await countNoteFiles();
    expect(after, '开关关写被拒不变量：库零新增笔记文件（机制无关可观测契约——EARS「拒写」数据面）').toBe(before);
    if (def !== undefined) {
      expect(disclosure.trim().length, '拒写披露文案非空（EARS「拒写并披露」——文案措辞设计待定 §7.2）').toBeGreaterThan(0);
    }
  });

  it('开关开（默认）→ 写工具可用零回归：save_note 成功落盘（缺省值零回归声明——mcp-tools.test 受保护面同口径；绿守护）', async () => {
    const result = parseResult(await call('save_note', { title: '权限开写测试', content: '开态写入' }));
    expect(typeof result['id'], '默认开关开 → save_note 成功').toBe('string');
    expect(await fileExists(join(env.root, 'notes', `${result['id']}.md`)), '落盘文件在位（原子写链既有）').toBe(true);
  });

  it('开关关 → 读工具仍可用（只读优先——C94 标题口径；读面零回归于开关语义下；绿守护）', async () => {
    await env.notes.create(note('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '读面夹具', [], '读面夹具正文。'));
    const baseCtx: ToolContext = {
      vault: env.vault, notes: env.notes, search: env.search, tags: env.tags,
      tagGovernance: env.tagGovernance, syncReader: env.syncStore
    };
    const ctxOff = { ...baseCtx, writeToolsEnabled: false };
    const defsOff = [...registerReadTools(ctxOff)];
    const readTools = new Map(defsOff.map((d) => [d.name, d]));
    expect(readTools.has('search_knowledge'), '读工具注册不受写开关影响（只读优先）').toBe(true);
    const result = await readTools.get('list_notes')!.handler({});
    const data = parseResult(result);
    expect(data['total'], '读工具关态可调用：list_notes 命中夹具 1 篇').toBe(1);
  });
});

describe('C94-③ 双端同源源码守护（related-notes-service 双源落位议题承载——OPEN-DECISIONS L20 批 3 C94 轮消费 C88 纯函数）', () => {
  it('桌面侧现状绿守护：ipc-handlers note:related 直调 shared 纯函数（buildRelatedIndex/scoreRelated import + 调用在位——批 1 handler 直调面 L65/L459）', async () => {
    const src = await readFile(join(SRC, 'main', 'ipc-handlers.ts'), 'utf8');
    expect(src, '桌面侧 C88 消费面：shared/related-notes import（批 1 现状基线——破坏即回归）')
      .toContain("from '../shared/related-notes'");
    expect(src, '桌面侧 scoreRelated(buildRelatedIndex(...)) 编排调用在位（MCP 侧同源目标面基线）')
      .toContain('scoreRelated(buildRelatedIndex(');
  });

  it('MCP 侧消费面：src/mcp 源文件消费 shared/related-notes + shared/summary（C94 双端同源落位面——预期红：当前零命中）', async () => {
    const files = ['bin.ts', 'server.ts', 'tools-read.ts', 'tools-write.ts'];
    const sources: string[] = [];
    for (const f of files) {
      sources.push(await readFile(join(SRC, 'mcp', f), 'utf8'));
    }
    const combined = sources.join('\n');
    expect(combined, 'MCP 侧应消费 shared/related-notes（get_related 同源——related-notes.ts 头注「批 3 MCP get_related 同源消费」预留面兑现）')
      .toContain('shared/related-notes');
    expect(combined, 'MCP 侧应消费 shared/summary（get_summaries 同源——summary.ts 头注「批 3 get_summaries 复用面预留」兑现）')
      .toContain('shared/summary');
  });

  it('桌面侧摘要消费面现状绿守护：ipc-handlers + summary-scheduler extractSummary 同纯函数（get_summaries 同源目标面基线 L87/L220 + L38/L254）', async () => {
    const handlers = await readFile(join(SRC, 'main', 'ipc-handlers.ts'), 'utf8');
    expect(handlers, '桌面侧详情路径 extractSummary 消费在位（C92 现状基线）').toContain("from '../shared/summary'");
    const scheduler = await readFile(join(SRC, 'main', 'summary-scheduler.ts'), 'utf8');
    expect(scheduler, '桌面侧首算调度 extractSummary 消费在位（TokenizeFn 注入 2-gram 口径同族）').toContain('extractSummary');
  });
});