/**
 * C105 复习会话五态信号源单测（0.21.0 expert-team-21 易用性专项 iter-3——test-plan §3 iter-3
 * AC-05 B 档主承载；体例 = note-key-dialog.test C-19 信号源族同构先例 + tab-state 双跑同构纪律
 * + kb-wrap window.kb 信封桩手法）。
 *
 * 桩手法：window.kb 信封桩（kb-wrap.test installWindowStub 先例同款——savedWindow 保存还原
 * beforeEach/afterEach）；review-session 经 kb.srsDue/srsGrade 消费频道（api() 调用时刻读取
 * window.kb——桩先于动作安装即生效）；零真实网络零真实库零磁盘写入。
 *
 * 模块级信号源状态跨例持久面——beforeEach abort() 复位纪律保证例序独立（note-key-dialog
 * resetToClosed 同款）；total 保留语义（abort 零清）跨例承载——各例 total 断言以例内 open
 * 覆写为基准（首例例外 = 模块新鲜态 INITIAL_STATE）。busy 残留防线：各例评分旅程收尾落地/
 * abort 清定时器（advanceTimer 零泄漏跨例）。
 *
 * 例数登记（偏差承接 ITERATION-NOTES）：test-plan §3 iter-3 计划 14 例 + 只增追加 2 例
 * （例15 评分失败双路径——§3.7-4 stale 跳过 / §4.6 错误停留 + retryLastGrade 承载面；
 * 例16 fetchDueTotal 轻拉——StatusBar 到期位数据面 §3.3）= 16 例（扩展只增零弱化——
 * 反作弊五禁合规；删改零触既有面）。
 *
 * 设计分歧承接登记（断言口径权威 = system-design §3.3/§3.5 > test-plan 速记）：
 * - 例7 零到期 → sessionDone（test-plan 例7「idle + 空标记」= 设计侧速记；§3.3/§3.5 权威：
 *   total=0 + gradedCount=0 = 空态判别面 R11 单面收敛——零第六态）；
 * - 例10 加密边界 → 会话面零判别透传（§3.7-1 数据面闭合归注册期 registerCardsFromMark
 *   body='' 零围栏——srs-service.test F-1 例5 承载；本模块零加密判别零额外代码）。
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { IpcResult, SrsDueCardView, SrsDueResult, SrsGradeResult } from '../../../shared/ipc';
import type { SrsGrade } from '../../../shared/srs';
import {
  abort,
  advance,
  fetchDueTotal,
  flip,
  GRADE_KEY_TO_LINE,
  grade,
  getReviewSessionState,
  openReviewSession,
  retryLastGrade,
  subscribeReviewSession
} from '../review-session';

const HERE = dirname(fileURLToPath(import.meta.url));
/** lib 根（src/renderer/lib/__tests__ 上一级——review-session.ts 同目录） */
const LIB = join(HERE, '..');

/** 队列卡夹具（SrsDueCardView 全形状——SrsDueCard 七字段 + 呈现面 noteTitle/questionExcerpt join） */
function cardFixture(noteId: string, ordinal: number, over?: Partial<SrsDueCardView>): SrsDueCardView {
  return {
    cardId: `${noteId}#${ordinal}`,
    noteId,
    ordinal,
    nextDue: '2026-12-25',
    interval: 0,
    repetitions: 0,
    lapses: 0,
    noteTitle: `笔记 ${noteId}`,
    questionExcerpt: `问题 ${ordinal}`,
    ...over
  };
}

function dueFixture(cards: SrsDueCardView[], total?: number): SrsDueResult {
  return { due: cards, total: total ?? cards.length, generatedAt: '2026-12-25T08:00:00.000Z' };
}

function ok<T>(data: T): IpcResult<T> {
  return { ok: true, data };
}

function fail(code: 'NOT_FOUND' | 'INTERNAL' | 'VALIDATION', message: string): IpcResult<never> {
  return { ok: false, error: { code, message } };
}

/** 缺省双卡队列（两卡——前进/耗尽旅程承载） */
const TWO_CARD_QUEUE = (): SrsDueResult => dueFixture([cardFixture('note-1', 0), cardFixture('note-1', 1)]);

interface SrsStub {
  dueCalls: Array<{ limit?: number } | undefined>;
  gradeCalls: Array<{ cardId: string; grade: string }>;
  dueHandler: () => Promise<IpcResult<SrsDueResult>>;
  gradeHandler: (call: { cardId: string; grade: string }) => Promise<IpcResult<SrsGradeResult>>;
}

let stub: SrsStub;
const savedWindow = (globalThis as unknown as { window?: unknown }).window;

function installWindowStub(): void {
  stub = {
    dueCalls: [],
    gradeCalls: [],
    dueHandler: () => Promise.resolve(ok(TWO_CARD_QUEUE())),
    gradeHandler: (call) =>
      Promise.resolve(
        ok({ cardId: call.cardId, nextDue: '2026-12-26', interval: 1, repetitions: 1, dueRemaining: 0 })
      )
  };
  const kbStub = {
    srsDue: (payload?: { limit?: number }) => {
      stub.dueCalls.push(payload);
      return stub.dueHandler();
    },
    srsGrade: (payload: { cardId: string; grade: string }) => {
      stub.gradeCalls.push(payload);
      return stub.gradeHandler(payload);
    }
  };
  (globalThis as unknown as { window: unknown }).window = { kb: kbStub };
}

beforeEach(() => {
  installWindowStub();
  abort(); // 模块级状态复位（idle——前例评分残留/定时器清零纪律；total 保留语义跨例承载）
});

afterEach(() => {
  if (savedWindow === undefined) {
    delete (globalThis as unknown as { window?: unknown }).window;
  } else {
    (globalThis as unknown as { window?: unknown }).window = savedWindow;
  }
});

/** 微任务链冲刷（fire-and-forget 承载面——retryLastGrade void grade 内部链落地等待；
 *  setTimeout(0) 宏任务前置排干全部微任务——grade 链全 microtask 承载） */
function flushMicrotasks(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

describe('C105 review-session 五态信号源（AC-05 主承载——test-plan §3 iter-3 14 例 + 只增追加 2 例）', () => {
  it('例1 初始 idle 态：未拉取队列（C-19 信号源族「状态直持」缺省面——零队列零卡面零评分）', () => {
    // 首例 = 模块新鲜态前提（vitest 文件内声明序执行——INITIAL_STATE total=0；abort 保留语义下
    // 跨例 total 非零——本例断言以新鲜态为基准）
    const s = getReviewSessionState();
    expect(s.phase, '五态起点 idle').toBe('idle');
    expect(s.queue).toHaveLength(0);
    expect(s.cursor).toBe(0);
    expect(s.total).toBe(0);
    expect(s.gradedCount).toBe(0);
    expect(s.busy).toBe(false);
    expect(s.lastGrade).toBeNull();
    expect(s.error).toBeNull();
    expect(stub.dueCalls, '零拉取调用（未 openReviewSession）').toHaveLength(0);
  });

  it('例2 队列拉取 → cardFront：srs:due 消费 SrsDueCardView 全形状透传 + limit 缺省（上界单一来源主侧承载）', async () => {
    await openReviewSession();
    const s = getReviewSessionState();
    expect(s.phase, 'due.length>0 → cardFront').toBe('cardFront');
    expect(s.queue).toHaveLength(2);
    expect(
      s.queue[0],
      '全形状透传（cardId/noteId/ordinal/nextDue/interval/repetitions/lapses + noteTitle/questionExcerpt——顺序零重排：filterDueCards 主侧口径消费，srs 15 例受保护零触）'
    ).toEqual(cardFixture('note-1', 0));
    expect(s.cursor).toBe(0);
    expect(s.total).toBe(2);
    expect(s.gradedCount).toBe(0);
    expect(s.busy).toBe(false);
    expect(s.error).toBeNull();
    // limit 缺省零键——SRS_DUE_MAX=200 上界校验单一来源主侧承载（constants.ts:275——渲染层零
    // limit 键；architecture §1.4 接线方案：normalizeSrsLimit/filterDueCards 主侧单点）
    expect(stub.dueCalls, 'srs:due 恰一次').toHaveLength(1);
    expect(stub.dueCalls[0], 'limit 缺省 → 载荷 {}').toEqual({});
    expect(stub.dueCalls[0], '零 limit 键（上界主侧承载——渲染层不设防）').not.toHaveProperty('limit');
  });

  it('例3 cardFront → 揭示 → cardBack（三步范式记忆——思源范式 spec §3.5 证据锚点；翻面单效 C73-C82）', async () => {
    // idle 期翻面零效（他态早退——cardFront 专属转移）
    flip();
    expect(getReviewSessionState().phase, 'idle 期 flip 零效').toBe('idle');
    await openReviewSession();
    flip();
    expect(getReviewSessionState().phase, 'cardFront → cardBack 合法转移').toBe('cardBack');
    // 翻面单效：cardBack 期再翻零效（揭示面停留——评分走 1/2/3 或点击）
    flip();
    expect(getReviewSessionState().phase, 'cardBack 期 flip 零效（翻面 = 即时终态）').toBe('cardBack');
    expect(stub.dueCalls, '翻面零 IPC').toHaveLength(1);
  });

  it('例4 cardBack 评分三档 → graded：srs:grade {cardId, grade} 透传 + 排期回显零客户端复算 + GRADE_KEY_TO_LINE 映射单点', async () => {
    stub.dueHandler = () =>
      Promise.resolve(
        ok(dueFixture([cardFixture('note-1', 0), cardFixture('note-1', 1), cardFixture('note-1', 2)]))
      );
    stub.gradeHandler = (call) =>
      Promise.resolve(
        ok({ cardId: call.cardId, nextDue: '2026-12-26', interval: 1, repetitions: 1, dueRemaining: 2 })
      );
    await openReviewSession(); // 3 卡队列 total=3
    // 档一 again（忘记——lapse 语义主侧排期；回显透传）
    flip();
    await grade('again');
    let s = getReviewSessionState();
    expect(s.phase, 'cardBack → graded').toBe('graded');
    expect(
      s.lastGrade,
      'SrsGradeResult 回显透传（零客户端算法复写——nextDue = 主侧 scheduleCard 排期面返回 §4.4）'
    ).toEqual({ cardId: 'note-1#0', nextDue: '2026-12-26', interval: 1, repetitions: 1, dueRemaining: 2 });
    expect(s.total, 'dueRemaining 终泵回写（3 → 2）').toBe(2);
    expect(s.gradedCount).toBe(1);
    expect(s.busy, '单 flight 落地解锁').toBe(false);
    expect(stub.gradeCalls[0], 'cardId 组合件 noteId#ordinal + 线名 again').toEqual({
      cardId: 'note-1#0',
      grade: 'again'
    });
    // 档二 hard / 档三 good（队列前进后连续评分——cursor 推进 + 计数累积）
    advance();
    expect(getReviewSessionState().cursor).toBe(1);
    flip();
    await grade('hard');
    expect(stub.gradeCalls[1]).toEqual({ cardId: 'note-1#1', grade: 'hard' });
    expect(getReviewSessionState().gradedCount).toBe(2);
    advance();
    expect(getReviewSessionState().cursor).toBe(2);
    flip();
    await grade('good');
    expect(stub.gradeCalls[2]).toEqual({ cardId: 'note-1#2', grade: 'good' });
    expect(getReviewSessionState().gradedCount).toBe(3);
    // 键盘映射单点（D8 裁定渲染层承载——DECISION-LOG L55 延期项兑现；按钮横排左起同序）
    expect(GRADE_KEY_TO_LINE['1'], '1 = again').toBe('again');
    expect(GRADE_KEY_TO_LINE['2'], '2 = hard').toBe('hard');
    expect(GRADE_KEY_TO_LINE['3'], '3 = good').toBe('good');
  });

  it('例5 graded → 排期披露 + 停留窗自动前进（1.5s 定时器——Space/Enter/评分键可提前 §3.3）', async () => {
    vi.useFakeTimers();
    try {
      await openReviewSession();
      flip();
      await grade('good');
      const s = getReviewSessionState();
      expect(s.phase, 'graded 停留面').toBe('graded');
      expect(
        s.lastGrade?.nextDue,
        '排期披露数据面（statusMessage「下次复习：{M月d日}」源——§4.4 R10）'
      ).toBe('2026-12-26');
      vi.advanceTimersByTime(1500); // ADVANCE_DELAY_MS 停留窗满 → 自动前进
      const after = getReviewSessionState();
      expect(after.phase, '自动前进 → 下一卡').toBe('cardFront');
      expect(after.cursor).toBe(1);
      expect(after.lastGrade, '前进清零回显面').toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('例6 队列耗尽 → sessionDone（终态单面纪律；dueRemaining 终泵 = 今日队列清空口径）', async () => {
    stub.dueHandler = () => Promise.resolve(ok(dueFixture([cardFixture('note-1', 0)])));
    await openReviewSession();
    flip();
    await grade('good'); // 缺省 dueRemaining=0
    const graded = getReviewSessionState();
    expect(graded.phase).toBe('graded');
    expect(graded.total, '终泵 dueRemaining = 0（今日队列清空）').toBe(0);
    advance(); // cursor 1 ≥ queue.length 1 → sessionDone（queue 界外终态）
    const s = getReviewSessionState();
    expect(s.phase, '队列耗尽终态').toBe('sessionDone');
    expect(s.gradedCount).toBe(1);
  });

  it('例7 零到期 → 空态判别面（sessionDone + total=0 + gradedCount=0——R11 单面收敛 §3.3/§3.5 权威口径）', async () => {
    stub.dueHandler = () => Promise.resolve(ok(dueFixture([])));
    await openReviewSession();
    const s = getReviewSessionState();
    // 权威分歧登记：test-plan 例7「idle + 空标记」= 设计侧速记；system-design §3.3/§3.5 =
    // 零到期 → sessionDone（total=0 && gradedCount=0 = 空态判别面——EmptyState 数据面承载；
    // srs:due 数据面不可区分「零卡」与「有卡零到期」诚实收敛）
    expect(s.phase, '零到期 → sessionDone（非 idle——五态零第六态；空态由判别面承载）').toBe('sessionDone');
    expect(s.total).toBe(0);
    expect(s.gradedCount).toBe(0);
    expect(s.queue).toHaveLength(0);
    expect(stub.gradeCalls, '零评分调用').toHaveLength(0);
  });

  it('例8 Esc 中止 → idle 零确认；未评分卡零写 + busy 期零响应（§4.6 单 flight 纪律）', async () => {
    await openReviewSession(); // 2 卡
    abort(); // Esc 语义（ReviewView exitReview 消费同函数——零确认）
    const s = getReviewSessionState();
    expect(s.phase, '任意态 → idle 零确认').toBe('idle');
    expect(s.queue).toHaveLength(0);
    expect(s.cursor).toBe(0);
    expect(s.gradedCount).toBe(0);
    expect(s.total, 'total 保留零清（StatusBar 到期位持续显示——§3.3）').toBe(2);
    expect(stub.gradeCalls, '未评分卡零写（cardFront/cardBack 态零 srs 写面）').toHaveLength(0);

    // busy 期零响应：在途评分锁定期 abort/重复评分零效（§4.6——短事务毫秒级零体验压力）
    let resolveGrade: (v: IpcResult<SrsGradeResult>) => void = () => undefined;
    stub.gradeHandler = () =>
      new Promise((resolve) => {
        resolveGrade = resolve;
      });
    await openReviewSession();
    flip();
    const inFlight = grade('good'); // 在途——busy 同步置位（setState 先行）
    expect(getReviewSessionState().busy, '评分在途 busy 锁').toBe(true);
    abort(); // busy 期零响应
    expect(getReviewSessionState().busy, 'busy 期 abort 零响应').toBe(true);
    expect(getReviewSessionState().phase, 'busy 期未中止').toBe('cardBack');
    await grade('hard'); // busy 期重复评分零效（单 flight——grade 入口 guard）
    expect(stub.gradeCalls, 'busy 期零新增 grade 调用').toHaveLength(1);
    resolveGrade(ok({ cardId: 'note-1#0', nextDue: '2026-12-26', interval: 1, repetitions: 1, dueRemaining: 1 }));
    await inFlight; // 落地
    expect(getReviewSessionState().phase, '落地 graded').toBe('graded');
    expect(getReviewSessionState().busy).toBe(false);
    abort(); // 收尾清停留定时器（跨例零泄漏）
  });

  it('例9 评分值域防御：档外输入 no-op + cardFront 期零效（TS 编译期 + 运行时双层——srs.test 数字档退役先例口径承用）', async () => {
    await openReviewSession();
    flip();
    // 档外输入（'forgot' 非 SrsGrade 值域）——运行时防御 no-op（string 宽化 cast 承载——
    // TS 编译期值域已强制，运行时双层防御验证面）
    const outOfDomain: string = 'forgot';
    await grade(outOfDomain as SrsGrade);
    expect(getReviewSessionState().phase, '档外输入零状态变更').toBe('cardBack');
    expect(stub.gradeCalls, '档外输入零 grade 调用').toHaveLength(0);
    const empty: string = '';
    await grade(empty as SrsGrade);
    expect(stub.gradeCalls).toHaveLength(0);
    // cardFront 期评分零效（翻面前零渲染 §4.2——cardFront 期键零效）
    abort();
    await openReviewSession();
    await grade('good');
    expect(getReviewSessionState().phase, 'cardFront 期 grade 零效').toBe('cardFront');
    expect(stub.gradeCalls, 'cardFront 期零 grade 调用').toHaveLength(0);
  });

  it('例10 加密笔记边界：会话面零判别透传（密文卡零入队闭合归注册期数据面——§3.7-1 三层防线映射）', async () => {
    // 边界卡夹具（questionExcerpt null = 加密/缺失标记残留卡 §3.7-2——先标记后加密时序面）
    const boundary = cardFixture('note-enc', 0, { questionExcerpt: null, noteTitle: '加密笔记' });
    stub.dueHandler = () => Promise.resolve(ok(dueFixture([boundary], 1)));
    await openReviewSession();
    const s = getReviewSessionState();
    // 会话模块零加密判别零额外代码（§3.7-1）——密文卡零入队的数据面闭合 = 注册期
    // registerCardsFromMark body='' 零围栏（srs-service.test F-1 例5「加密占位空 body 零注册」
    // 承载——note-service.ts:367-369 加密占位）；本模块对 srs:due 回包透传零过滤——
    // 披露边界承载归 ReviewView 卡面（§4.5-② 边界卡面：noteTitle + 解锁引导 + 零密文渲染）
    expect(s.phase).toBe('cardFront');
    expect(s.queue[0], '边界卡透传（零判别零过滤——questionExcerpt null 原样承载）').toEqual(boundary);
    expect(s.queue[0].questionExcerpt).toBeNull();
  });

  it('例11 双跑同构：同操作序列确定性（零随机零落盘——tab-state.test it4 同纪律）', async () => {
    async function runSequence(): Promise<Array<ReturnType<typeof getReviewSessionState>>> {
      const snaps: Array<ReturnType<typeof getReviewSessionState>> = [];
      abort();
      await openReviewSession();
      snaps.push({ ...getReviewSessionState() });
      flip();
      snaps.push({ ...getReviewSessionState() });
      await grade('good');
      snaps.push({ ...getReviewSessionState() });
      advance();
      snaps.push({ ...getReviewSessionState() });
      return snaps;
    }
    const runA = await runSequence();
    const runB = await runSequence();
    expect(runB, '同序列双跑逐帧深相等（信号源壳确定性——可测前提；total 轨迹同基准）').toEqual(runA);
  });

  it('例12 信号源订阅面：notify/退订零泄漏 + 快照引用稳定 + 早退零冗余通知（note-key-dialog.test 同族）', async () => {
    let notifyCount = 0;
    const unsubscribe = subscribeReviewSession(() => {
      notifyCount += 1;
    });
    try {
      const snap1 = getReviewSessionState();
      expect(getReviewSessionState(), '零变更读读同引用（getSnapshot 契约——useSyncExternalStore）').toBe(snap1);
      expect(notifyCount).toBe(0);
      await openReviewSession();
      expect(notifyCount, '状态变更 notify').toBeGreaterThan(0);
      const afterOpen = getReviewSessionState();
      expect(getReviewSessionState(), '写后读读同引用（引用稳定——仅写入面替换）').toBe(afterOpen);
      const beforeFlip = notifyCount;
      flip();
      expect(notifyCount, '合法转移 notify').toBeGreaterThan(beforeFlip);
      const beforeReFlip = notifyCount;
      flip(); // cardBack 期早退——零变更零通知（守卫面零冗余）
      expect(notifyCount, '他态早退零冗余通知').toBe(beforeReFlip);
    } finally {
      unsubscribe();
    }
    const afterUnsub = notifyCount;
    abort(); // 退订后状态变更——监听器零触发（退订零泄漏）
    expect(notifyCount, '退订后零通知').toBe(afterUnsub);
  });

  it('例13 会话局部键零注册面自证（R12——1/2/3 组件局部 keydown 非注册面；AC-G5 头注登记义务承载）', async () => {
    const src = await readFile(join(LIB, 'review-session.ts'), 'utf8');
    // 零 window 级监听（App.tsx:223-269 全局面零触碰——组件局部 keydown SlashMenu 先例族）
    expect(src, '零 addEventListener（window 级监听零安装）').not.toMatch(/addEventListener/);
    // 零注册表/commands 模块依赖（1/2/3 非注册面——shortcut-table 九枚零漂移联动 batch5 it5；
    // 头注「shortcut-table」字样 = 登记文案非依赖——import 语句面判别）
    expect(src, '零 shortcut-table 模块依赖').not.toMatch(/from '\.\.\/lib\/shortcut-table'/);
    expect(src, '零 commands 模块依赖').not.toMatch(/from '\.\.\/lib\/commands'/);
    // C-19 信号源族三件套在位（状态直持 + 订阅 + hook——note-key-dialog 同构）
    expect(src).toContain('useSyncExternalStore');
    expect(src).toContain('export function subscribeReviewSession');
    expect(src).toContain('export function getReviewSessionState');
    expect(src).toContain('export function useReviewSession');
  });

  it('例14 srs:due 失败降级披露（「暂不可用披露而非静默」PRD §10）+ 在途回包失效丢弃（fetchSeq 竞态防线）', async () => {
    const totalBefore = getReviewSessionState().total;
    // 失败信封 → idle + error 近场披露（ERROR_FETCH_TEXT 词族单点——§4.8 文案表）
    stub.dueHandler = () => Promise.resolve(fail('INTERNAL', '内部错误'));
    await openReviewSession();
    let s = getReviewSessionState();
    expect(s.phase, '失败 → idle（五态零第六态——error 字段承载）').toBe('idle');
    expect(s.error, '「队列加载失败」词族逐字').toBe('队列加载失败');
    expect(s.queue).toHaveLength(0);
    expect(s.total, '失败零 total 污染（保留语义）').toBe(totalBefore);

    // 在途失效：abort 递增 fetchSeq——旧回包丢弃零覆写（竞态防线）
    let resolveDue: (v: IpcResult<SrsDueResult>) => void = () => undefined;
    stub.dueHandler = () =>
      new Promise((resolve) => {
        resolveDue = resolve;
      });
    const inFlight = openReviewSession(); // 在途（phase 保持 idle——拉取中零第六态）
    expect(getReviewSessionState().phase).toBe('idle');
    abort(); // 中止（fetchSeq 递增——在途回包失效）
    resolveDue(ok(dueFixture([cardFixture('note-1', 0)], 1)));
    await inFlight;
    s = getReviewSessionState();
    expect(s.phase, '在途回包失效丢弃（零覆写）').toBe('idle');
    expect(s.error, '重开净态已清除前例 error').toBeNull();
    expect(s.queue).toHaveLength(0);
  });

  // ---- 只增追加 2 例（test-plan 14 例外的设计面承载——偏差登记 ITERATION-NOTES）----

  it('例15 评分失败双路径（追加例——§3.7-4 stale 跳过 / §4.6 错误停留 + retryLastGrade 重试面）', async () => {
    await openReviewSession(); // 2 卡
    // (a) stale NotFoundError（评分时卡已删）→ 跳过前进零中止零 gradedCount 虚增
    //     （静默——轻提示词族承载面让渡登记：跳过前进即诚实行为 §3.7-4）
    stub.gradeHandler = () => Promise.resolve(fail('NOT_FOUND', '卡片不存在: note-1#0'));
    flip();
    await grade('good');
    let s = getReviewSessionState();
    expect(s.phase, 'stale → 跳过前进（cursor 界内推进 cardFront）').toBe('cardFront');
    expect(s.cursor, 'cursor 0 → 1').toBe(1);
    expect(s.gradedCount, 'stale 零 gradedCount 虚增').toBe(0);
    expect(s.error, 'stale 静默跳过（error 零披露）').toBeNull();
    expect(s.busy).toBe(false);

    // (b) 其余失败 → 停留 cardBack + error 近场披露 + [重试] 承载（§4.6）
    stub.gradeHandler = () => Promise.resolve(fail('INTERNAL', '内部错误'));
    flip(); // cursor 1 卡（note-1#1）
    await grade('good');
    s = getReviewSessionState();
    expect(s.phase, '非 stale 失败 → 停留揭示面').toBe('cardBack');
    expect(s.error, '「评分保存失败」词族逐字（§4.8）').toBe('评分保存失败');
    expect(s.busy).toBe(false);
    expect(s.cursor, '停留零前进').toBe(1);

    // 重试面：lastAttempt 记忆 → retryLastGrade 重提交落地（先失败后成功桩序）
    stub.gradeHandler = () =>
      Promise.resolve(
        ok({ cardId: 'note-1#1', nextDue: '2026-12-27', interval: 2, repetitions: 1, dueRemaining: 0 })
      );
    retryLastGrade(); // fire-and-forget（void grade(lastAttempt.grade)——模块内记忆面）
    await flushMicrotasks();
    s = getReviewSessionState();
    expect(s.phase, '重试落地 graded').toBe('graded');
    expect(s.lastGrade?.cardId).toBe('note-1#1');
    expect(stub.gradeCalls, '三次 grade 调用（stale/失败/重试）').toHaveLength(3);
    expect(stub.gradeCalls[2], '重试重提交同载荷（lastAttempt 记忆）').toEqual({
      cardId: 'note-1#1',
      grade: 'good'
    });
    abort(); // 收尾清停留定时器
  });

  it('例16 fetchDueTotal 轻拉面（追加例——limit=1 仅取 total：StatusBar 到期位数据面 §3.3；idle-only 写入 + 失败静默）', async () => {
    // idle 期轻拉 → total 写入（到期位初值——应用挂载一次语义；limit=1 截断形态）
    stub.dueHandler = () => Promise.resolve(ok(dueFixture([cardFixture('note-1', 0)], 7)));
    await fetchDueTotal();
    expect(getReviewSessionState().total, 'idle 期 total 写入（截断前全量口径——ipc handler 实读）').toBe(7);
    expect(stub.dueCalls[0], 'limit=1 轻拉形态').toEqual({ limit: 1 });

    // 会话 active 期零覆写（终泵 dueRemaining 权威——§3.3 phase !== 'idle' 早退）
    await openReviewSession();
    expect(getReviewSessionState().phase).toBe('cardFront');
    expect(getReviewSessionState().total).toBe(7); // open 覆写（同值基准）
    stub.dueHandler = () => Promise.resolve(ok(dueFixture([], 99)));
    await fetchDueTotal();
    expect(getReviewSessionState().total, 'active 期零覆写（终泵权威）').toBe(7);

    // 失败静默（零抛出零状态变更——到期位零渲染噪声纪律；近场披露归会话面）
    abort(); // → idle（total 保留 7）
    stub.dueHandler = () => Promise.resolve(fail('INTERNAL', '内部错误'));
    await expect(fetchDueTotal()).resolves.toBeUndefined();
    expect(getReviewSessionState().phase, '失败静默零状态变更').toBe('idle');
    expect(getReviewSessionState().total, '失败零 total 污染').toBe(7);
  });
});