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
import { NotFoundError } from '../safe-fs';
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

/**
 * iter-3 F-1 注册链 registerCardsFromMark 例族（append-only 新 describe——既有 9 例零触碰零弱化；
 * system-design §3.2 案 B「core 层注册方法 + handler 装配」测试面 §3.2-5 逐项落地：新卡注册/
 * 重复注册幂等/零围栏零注册/加密占位零注册/注册后 getDue 含新卡（行为回环——批 4 头注「行为回环
 * 归施工轮/rig」缺口闭合）/grade-absent NotFoundError 补位（头注 :37「提案」登记落地）。
 * 增补两面诚实登记：多卡 ordinal 文档序（空围栏跳过零占位——srs.test F4 族注册层联动）+ 注册
 * 落盘读回（fire-and-forget persist 写面纪律同 grade——有界等待承载）。
 * 夹具互检：registerCardsFromMark 例族笔记夹具（n1/n2/n-enc）与既有 describe 夹具 disjoint 键空间
 * 延续（beforeEach 每例新 env——os.tmpdir 隔离，E:\tool\zsk 真实库零触达）。
 */
describe('iter-3 F-1 注册链 registerCardsFromMark（§3.2 案 B——due 拉取期全库调和装配承载；行为例只增）', () => {
  /** 落盘有界等待（registerCardsFromMark 同步方法 fire-and-forget persist——atomicWrite tmp+rename
   *  毫秒级；轮询 srs.json 在位 + 目标卡键出现；超时即败诚实披露——零静默吞等） */
  async function waitForPersistedCard(cardId: string): Promise<Record<string, unknown>> {
    for (let i = 0; i < 100; i += 1) {
      try {
        const parsed = JSON.parse(await readFile(srsPath(), 'utf8')) as {
          cards?: Record<string, Record<string, unknown>>;
        };
        const card = parsed.cards?.[cardId];
        if (card !== undefined) return card;
      } catch {
        // 尚未落盘（侧车缺失 = 零注册安静面同款读取失败形态）——继续有界等待
      }
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    throw new Error(`srs.json 落盘等待超时: ${cardId}`);
  }

  /** ```srs 围栏夹具正文（两段式——srs.test F 族同口径；前后普通文本行零采集自证） */
  const FENCE_BODY = '前言\n```srs\n什么是间隔重复？\n---\n间隔重复是复习排期算法\n```\n后记';

  it('新卡注册：缺失 cardId 以新卡缺省态注册（nextDue=今日 + 九字段缺省形——Anki 语义逐字）+ 返回注册数', async () => {
    const srs = new SrsService(env.root, env.safeFs);
    await srs.load();
    const registered = srs.registerCardsFromMark('n1', FENCE_BODY, TODAY);
    expect(registered, '两段式围栏单卡 → 注册数 1').toBe(1);
    const card = srs.getCard('n1#0');
    expect(card, 'cardId = noteId#ordinal 组合约定 §4.2').not.toBeNull();
    expect(
      [card!.noteId, card!.ordinal, card!.repetitions, card!.easeFactor, card!.interval, card!.nextDue, card!.lastGrade, card!.lastReviewed, card!.lapses],
      '新卡缺省九字段形（rep 0/EF 2.5/interval 0/nextDue=注入日/lastGrade null/lastReviewed null/lapses 0）'
    ).toEqual(['n1', 0, 0, 2.5, 0, TODAY, null, null, 0]);
  });

  it('多卡 ordinal 文档序 + 空围栏跳过零占位：两有效卡夹一空围栏 → cardId #0/#1（无效卡 ordinal 不占位）', async () => {
    const srs = new SrsService(env.root, env.safeFs);
    await srs.load();
    const body = '```srs\n卡一问题\n---\n卡一答案\n```\n```srs\n\n```\n```srs\n卡二问题\n---\n卡二答案\n```';
    expect(srs.registerCardsFromMark('n1', body, TODAY), '两有效卡注册（空围栏无效卡跳过——零崩溃）').toBe(2);
    expect(srs.getCard('n1#0'), '首有效卡 #0 在位').not.toBeNull();
    expect(srs.getCard('n1#1'), '次有效卡 #1 在位（空围栏零占位——ordinal = 有效卡文档序）').not.toBeNull();
    expect(srs.getCard('n1#2'), '零 #2（空围栏不占 ordinal——srs.test F4 族注册层联动）').toBeNull();
  });

  it('重复注册幂等：已存在 cardId 零触碰（既有进度保全——grade 后排程不被注册覆写；只增不删）', async () => {
    await seedSrs({
      'n1#0': cardState('n1', 0, '2026-12-20', {
        repetitions: 2,
        interval: 6,
        easeFactor: 2.8,
        lastGrade: 'good',
        lastReviewed: '2026-12-18',
        lapses: 1
      })
    });
    const srs = new SrsService(env.root, env.safeFs);
    await srs.load();
    const registered = srs.registerCardsFromMark('n1', FENCE_BODY, TODAY);
    expect(registered, '已存在 cardId → 注册数 0（幂等——prune 面 reconcileNote 零交叉）').toBe(0);
    const card = srs.getCard('n1#0');
    expect(
      [card!.repetitions, card!.interval, card!.easeFactor, card!.nextDue, card!.lastGrade, card!.lastReviewed, card!.lapses],
      '既有进度七动态字段零覆写（注册只增不删——既有进度保全纪律）'
    ).toEqual([2, 6, 2.8, '2026-12-20', 'good', '2026-12-18', 1]);
  });

  it('零围栏零注册：纯文本正文（零 ```srs 围栏）→ 注册数 0 + 侧车零写入（有界等待后恒缺席安静面）', async () => {
    const srs = new SrsService(env.root, env.safeFs);
    await srs.load();
    expect(srs.registerCardsFromMark('n1', '# 标题\n\n普通正文段落，无任何围栏。\n', TODAY), '零围栏 → 注册数 0').toBe(0);
    expect(srs.getCards(), '零注册零卡集变更').toEqual([]);
    await new Promise((resolve) => setTimeout(resolve, 30)); // 有界等待：零注册 → 零 enqueuePersist → 恒无落盘
    await expect(readFile(srsPath(), 'utf8'), '零注册零落盘（侧车安静面——注册写面仅 dirty 触发）').rejects.toThrow();
  });

  it('加密占位空 body 零注册（AC-06 数据面——密文卡不入队天然闭合；零额外判别代码 §3.7-1）', async () => {
    const srs = new SrsService(env.root, env.safeFs);
    await srs.load();
    // note-service encryptedPlaceholder 形态：body=''（密文正文零明文围栏可达——解析面零命中）
    expect(srs.registerCardsFromMark('n-enc', '', TODAY), '加密占位空正文 → 注册数 0').toBe(0);
    expect(srs.getCards(), '密文卡 noteId 零入册（队列面 = 明文卡面——AC-06 While 条款数据面）').toEqual([]);
  });

  it('注册后 getDue 含新卡（行为回环——批 4 头注缺口闭合；nextDue=注入日当日入队 + 排序口径）', async () => {
    const srs = new SrsService(env.root, env.safeFs);
    await srs.load();
    srs.registerCardsFromMark('n1', FENCE_BODY, TODAY); // 新卡 nextDue=今日
    srs.registerCardsFromMark('n2', '```srs\n第二笔记问题\n---\n第二笔记答案\n```', '2026-12-20'); // 逾期卡注入日
    const due = srs.getDue(TODAY);
    expect(due.map((c) => c.cardId), '（nextDue asc, noteId asc）排序——n2 逾期（12-20）首位、n1 今日（12-24）次位').toEqual([
      'n2#0',
      'n1#0'
    ]);
    expect(due[1].nextDue, '新卡 nextDue = 注册注入日（当日入队 Anki 语义——F-1 死端消除核心）').toBe(TODAY);
    expect(due[0].nextDue, '逾期卡 nextDue = 注入日（≤ 今日入队含逾期——每日队列语义）').toBe('2026-12-20');
  });

  it('F-1 死端链闭合：grade-absent NotFoundError（头注 :37 提案落地）→ 注册后同 cardId 评分可达', async () => {
    const srs = new SrsService(env.root, env.safeFs);
    await srs.load();
    // 死端现状：唯一写入点 grade 的前置存在性校验——未注册 cardId 抛 NotFoundError 中文信封族
    const err = await srs.grade('n1#0', 'good', TODAY).catch((e: unknown) => e);
    expect(err, '未注册 cardId → NotFoundError（§4.4 校验链——头注 :37「提案」登记落地）').toBeInstanceOf(NotFoundError);
    expect((err as NotFoundError).message, '中文信封 message 逐字（cardId 插值）').toBe('卡片不存在: n1#0');
    // 注册装配后：同 cardId 评分可达（F-1 修复链——grade ← registerCardsFromMark 前置闭合）
    expect(srs.registerCardsFromMark('n1', FENCE_BODY, TODAY), '注册 1 卡').toBe(1);
    const graded = await srs.grade('n1#0', 'good', TODAY);
    expect([graded.repetitions, graded.interval, graded.nextDue], '注册后评分可达：good 首评 rep=1 间隔 1 日（SM-2 锁定表）').toEqual([
      1,
      1,
      '2026-12-25'
    ]);
  });

  it('注册落盘读回：enqueuePersist 原子写——新实例读回注册卡（写面纪律同 grade；fire-and-forget 有界等待）', async () => {
    const srs = new SrsService(env.root, env.safeFs);
    await srs.load();
    srs.registerCardsFromMark('n1', FENCE_BODY, TODAY);
    const persisted = await waitForPersistedCard('n1#0');
    expect([persisted['noteId'], persisted['ordinal'], persisted['nextDue']], '落盘卡态 = 注册缺省形（新实例读回一致前提）').toEqual([
      'n1',
      0,
      TODAY
    ]);
    const reloaded = new SrsService(env.root, env.safeFs);
    await reloaded.load();
    expect(reloaded.getCard('n1#0'), '新实例读回注册卡（进度侧车唯一口径——SRS_VERSION=1 结构零变更）').not.toBeNull();
  });
});
