/**
 * C105 闪卡与间隔重复——core/srs-service.ts .kbmeta/srs.json 进度持久化面测试先写（受控更新对齐版；
 * v0.20.0 批 4 第二十一枚受控面）。与 shared/__tests__/srs.test.ts（SM-2 调度纯函数面）构成分层两文件
 * ——C92「summary（shared 纯函数）+ summary-service（core 持久化）」两文件拆分先例同构。QA「严过关」
 * 撰写，写测试角色 ≠ 写代码角色。
 *
 * 受控更新对齐要点（任务书 C 清单 + 架构师 system-design §4.4 锁定；头注自证口径「机械改址/改名，语义
 * 零改动」）：
 * - C 字段形对齐 §4.4：SrsCardState {noteId, ordinal, repetitions, easeFactor, interval, nextDue, lastGrade,
 *   lastReviewed, lapses}（原 intervalDays/dueAt 机械改名 interval/nextDue + 形状差登记——lapses/lastReviewed/
 *   ordinal 新字段形）；srs.json 结构 {version:1, cards: Record<cardId, SrsCardState>}（key=cardId=noteId#ordinal
 *   §4.2 组合约定）。
 * - C 方法名对齐 §4.4：grade（cardId 校验存在性 NotFoundError 中文信封族 → scheduleCard → persist）/getDue
 *   （filterDueCards 只读）/load/persist/reconcile（ordinal 调和写期执行 §4.2）——原 gradeCard/getDueCards
 *   机械改名 grade/getDue；D-1 登记：getCards/getCard 读面 + todayISO 注入签名为提案（§4.4 未锁定逐字签名）。
 * - 桌面推演复核（b4p2r-desksim E/G 族承 srs.test 已验——scheduleCard 锁定表 + filterDueCards 排序实算）。
 *
 * 职责（EARS 回溯 spec.md §9 行 205 C105 + §6 L128 存储行 + OQ5 代理裁定 + 架构师 §4.4）：
 * - 「进度落 .kbmeta/srs.json」——SrsService 持久化主体：grade 排期更新落盘 + 新实例读回一致 + getDue
 *   今日队列服务级查询（filterDueCards 同源——nextDue ≤ 今日）。
 * - §6 存储纪律「SRS_VERSION=1；服务独占写；原子写+损坏隔离」——损坏隔离两例（非法 JSON / 未知版本 →
 *   *.corrupt-<ts> 改名 + 空载零抛错——prefs-service L279-281 / summary-service 先例族）+ 原子写收尾
 *   （零 *.tmp 残留）+ SRS_VERSION=1 常量钉归 batch4-contract-guards it9（零触面）。
 * - OQ5「单机自洽，思源侧退化披露」——srs.json 侧车本地独占（零同步面）；```srs 标记对思源管线为明文
 *   代码块退化呈现（§4.9 零排除零披露新义务——siyuan 族碰撞零判定 test-plan §5.2 ③面）。
 * - 「front-matter 零新键」（OQ5/OQ7 批 4 复核面 §8.3）——卡片标记=正文 ```srs 围栏（srs.test 解析面承载），
 *   进度侧车零 front-matter 写回：本文件零笔记触碰红线例（笔记文件字节前后全等——summary-service L189-205
 *   先例同构）+ batch4-contract-guards it11 FRONTMATTER_KEYS 九键序绿守护承载（零触面）。
 * - 三重隔离族（architecture §1.7）——侧车状态串不入倒排检索（cardId 探针 search 零命中——summary-service
 *   L207-218 先例同构）；MCP 侧只读 getDue（写面 main 独占 §4.4——bin.ts 装配只读面）。
 *
 * 契约（QA 提案口径——D-1：设计锁定文本与本案冲突时断言机械改址/改名，语义零改动）：
 * - 模块落位锁定：core/srs-service.ts（§4.4——SummaryService 先例体例；构造 kbRoot+safeFs）。方法面提案：
 *   load() / getCards(): SrsCardState[] / getCard(cardId): SrsCardState|null / grade(cardId, grade, todayISO):
 *   Promise<SrsCardState>（NotFoundError 中文信封族 cardId 不存在）/ getDue(todayISO, limit?): SrsDueCard[] /
 *   reconcile(noteId): ordinal 调和写期（§4.2——本批缺口登记 test-plan §7.1，行为回环归施工轮/rig）。
 * - grade 存在性语义提案：cardId  absent → NotFoundError（§4.4 中文信封族）——本批持久化例经直写 srs.json
 *   种子卡承载（免 reconcile 依赖——reconcile 注册链归施工轮）；todayISO 注入（确定性零 Date.now §4.3）。
 *
 * 碰撞面预登记（零测试体编辑——test-plan §5 同步）：note-service 30（srs 面零笔记写入——标记笔记 = 普通
 * 笔记 §4.9；零笔记触碰例自证）；siyuan 族 192 + sync-manager 17（srs.json 侧车零同步面 OQ5 单机自洽——
 * planner/convert 对 ```srs 标记与 .kbmeta 侧车零特判零消费零碰撞）；search-service（侧车不入索引三重隔离
 * 既有纪律——零触碰 search 源码仅消费查询面探针）。
 *
 * 夹具互检披露（四闸口径 + disjoint 键空间；桌面验算拦截纪律延续）：
 * - 四闸适用面：合法性闸 = 直写 srs.json 夹具形状 {version:1, cards:Record<cardId,SrsCardState>}（SrsCardState
 *   全字段形——getDue 查询前提）+ cardId=noteId#ordinal 组合；存在性闸 = 零笔记触碰例 notes/<id>.md 真实落盘
 *   （env.notes.create——summary-service L190-196 先例）；剪枝/容量闸 = 零适用面判定如实披露（SRS 卡无 recent/
 *   pins 剪枝交互；cards 容量上限设计待定 §7 登记）。
 * - disjoint 键空间：cardId 探针夹具（zz-srs-probe#0——索引面例独占）与持久化主体夹具（n1#0）与零触碰例
 *   笔记夹具 disjoint；「损坏隔离」与「正常读写」夹具互斥（损坏例零正常断言）；串行化例与单次 grade 例 disjoint。
 * - createTestEnv os.tmpdir 隔离（E:\tool\zsk 真实库零触达——批 2/批 3 同口径）。
 *
 * 红绿预期：模块未建（../srs-service）——本文件收集失败即红相位预期红（套件级红 + TS2307 预登记）；
 * Phase 3 C105 迭代建件后全数参与红绿。零真实网络；零 git 操作。
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { SrsService } from '../srs-service';
import { createTestEnv, type TestEnv } from './fixtures';

let env: TestEnv;

beforeEach(async () => {
  env = await createTestEnv();
});

afterEach(async () => {
  await env.cleanup();
});

const TODAY = '2026-12-24';

function srsPath(): string {
  return join(env.root, '.kbmeta', 'srs.json');
}

async function sha256(file: string): Promise<string> {
  return createHash('sha256').update(await readFile(file)).digest('hex');
}

/** 卡态夹具（§4.4 SrsCardState 字段形——interval/nextDue 锁定名；cardId = noteId#ordinal 组合约定） */
function cardState(noteId: string, ordinal: number, nextDue: string, overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return { noteId, ordinal, repetitions: 0, easeFactor: 2.5, interval: 0, nextDue, lastGrade: null, lastReviewed: null, lapses: 0, ...overrides };
}

/** 直写 srs.json 夹具（{version:1, cards:Record<cardId,SrsCardState>}——getDue/grade 查询面前提） */
async function seedSrs(cards: Record<string, Record<string, unknown>>): Promise<void> {
  await writeFile(srsPath(), JSON.stringify({ version: 1, cards }), 'utf8');
}

describe('C105 .kbmeta/srs.json 进度持久化（spec §9 L205「进度落 .kbmeta/srs.json」+ §6 L128 + 架构师 §4.4）', () => {
  it('新环境空载：无 srs.json → getCards=[] / getCard=null / getDue=[] 零抛错（缺失 = 空态先例）', async () => {
    const srs = new SrsService(env.root, env.safeFs);
    await srs.load();
    expect(srs.getCards(), '侧车缺失 = 空卡集（不抛错不隔离——缺失零 IO 先例族）').toEqual([]);
    expect(srs.getCard('n1#0'), '未注册卡 = null').toBe(null);
    expect(srs.getDue(TODAY), '空集零到期').toEqual([]);
  });

  it('grade 落盘 + 新实例读回一致（§4.4 grade→scheduleCard→persist——interval/nextDue 字段形锁定）', async () => {
    await seedSrs({ 'n1#0': cardState('n1', 0, TODAY) });
    const srs = new SrsService(env.root, env.safeFs);
    await srs.load();
    const graded = await srs.grade('n1#0', 'good', TODAY);
    expect([graded.repetitions, graded.interval, graded.nextDue], 'good 首评：rep=1 间隔 1 日 nextDue=today+1（SM-2 锁定表 shared 面同源）').toEqual([1, 1, '2026-12-25']);
    const reloaded = new SrsService(env.root, env.safeFs);
    await reloaded.load();
    expect(reloaded.getCard('n1#0')!.interval, '落盘持久化：新实例读回 interval 一致（进度侧车唯一口径）').toBe(1);
    expect(reloaded.getCard('n1#0')!.nextDue, 'nextDue 落盘读回一致').toBe('2026-12-25');
    expect(reloaded.getCards(), '卡集读回单成员').toHaveLength(1);
  });

  it('getDue 服务级到期筛选：nextDue ≤ 今日入队、未来排除（filterDueCards 同源——今日队列查询面）', async () => {
    await seedSrs({
      'n1#0': cardState('n1', 0, '2026-12-20', { repetitions: 2, interval: 6 }),
      'n2#0': cardState('n2', 0, '2026-12-25', { repetitions: 1, interval: 1 })
    });
    const srs = new SrsService(env.root, env.safeFs);
    await srs.load();
    const due = srs.getDue(TODAY);
    expect(due.map((c) => c.noteId), 'nextDue 12-20 ≤ today 入队；12-25 未来排除（每日队列成员资格）').toEqual(['n1']);
  });

  it('损坏隔离：非法 JSON srs.json → *.corrupt-* 改名 + 空载零抛错（prefs-service L279-281 先例族）', async () => {
    await writeFile(srsPath(), '{ this is not json', 'utf8');
    const srs = new SrsService(env.root, env.safeFs);
    await srs.load();
    expect(srs.getCards(), '损坏文件降级空态（零抛错——OQ3 数据丢失红线族容错口径）').toEqual([]);
    const files = await readdir(join(env.root, '.kbmeta'));
    expect(files.some((f) => /corrupt/.test(f)), '损坏现场应隔离改名 *.corrupt-<ts>（保留现场不静默删除）').toBe(true);
  });

  it('未知版本隔离：version 999 → 隔离 + 空载（版本不符隔离先例——SRS_VERSION=1 唯一合法）', async () => {
    await writeFile(srsPath(), JSON.stringify({ version: 999, cards: {} }), 'utf8');
    const srs = new SrsService(env.root, env.safeFs);
    await srs.load();
    expect(srs.getCards(), '未知版本隔离空载（前向损坏防线）').toEqual([]);
  });

  it('红线：进度写入零触碰 notes/——笔记文件字节前后全等 + notes/ 目录清单零变化（侧车唯一口径）', async () => {
    const created = await env.notes.create({
      meta: { id: '', type: 'note', title: '闪卡笔记', tags: [], createdAt: '', updatedAt: '' },
      body: '```srs\n什么是间隔重复？\n---\n间隔重复是复习排期算法\n```',
      relativePath: '',
      absolutePath: undefined
    });
    const noteFile = join(env.root, 'notes', `${created.meta.id}.md`);
    const notesBefore = (await readdir(join(env.root, 'notes'))).sort();
    const before = await sha256(noteFile);
    await seedSrs({ [`${created.meta.id}#0`]: cardState(created.meta.id, 0, TODAY) });
    const srs = new SrsService(env.root, env.safeFs);
    await srs.load();
    await srs.grade(`${created.meta.id}#0`, 'good', TODAY);
    const after = await sha256(noteFile);
    expect(after, '进度写入后笔记文件字节全等（front-matter 零新键——OQ5/OQ7 批 4 复核面数据自证）').toBe(before);
    const notesAfter = (await readdir(join(env.root, 'notes'))).sort();
    expect(notesAfter, '进度写入不向 notes/ 添加/删除任何文件（侧车目录独占）').toEqual(notesBefore);
  });

  it('三重隔离之索引面：侧车状态串不入倒排检索（cardId 探针 search 零命中——summary-service L207 先例）', async () => {
    await seedSrs({ 'zz-srs-probe#0': cardState('zz-srs-probe', 0, TODAY) });
    const srs = new SrsService(env.root, env.safeFs);
    await srs.load();
    const hits = await env.search.search('zz-srs-probe', 10);
    expect(hits, 'SRS 侧车内容不得进倒排索引（三重隔离——.kbmeta 对索引不可见）').toHaveLength(0);
  });

  it('原子写收尾：grade 后 .kbmeta 零 *.tmp 残留 + srs.json 在位（tmp+rename 纪律——config-store writeConfigText 同族）', async () => {
    await seedSrs({ 'n1#0': cardState('n1', 0, TODAY) });
    const srs = new SrsService(env.root, env.safeFs);
    await srs.load();
    await srs.grade('n1#0', 'good', TODAY);
    const files = await readdir(join(env.root, '.kbmeta'));
    expect(files, 'srs.json 落盘在位').toContain('srs.json');
    expect(files.filter((f) => /\.tmp$/.test(f)), '原子写零 tmp 残留（rename 收尾——写入三纪律族）').toEqual([]);
  });

  it('串行化收敛：并发双 grade 同卡排队执行终值 = 末次应用态（丢失更新防线——enqueue 链纪律）', async () => {
    await seedSrs({ 'n1#0': cardState('n1', 0, TODAY) });
    const srs = new SrsService(env.root, env.safeFs);
    await srs.load();
    await Promise.all([srs.grade('n1#0', 'good', TODAY), srs.grade('n1#0', 'good', TODAY)]);
    const data = srs.getCards().find((c) => c.noteId === 'n1');
    expect([data!.repetitions, data!.interval], '排队逐次应用：rep 0→1→2、间隔 1→6（终值 = 末次应用态——非并发丢失 rep=1）').toEqual([2, 6]);
  });
});
