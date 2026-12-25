/**
 * lib/review-session.ts — C105 闪卡复习会话五态信号源（0.21.0 expert-team-21 iter-3；
 * system-design §3.3 契约五态 + DESIGN §4.1 状态机——batch4 DESIGN L733 五态规划逐字承接）。
 *
 * 契约五态（零增量收敛——零第六态；空态/完成态由 phase + total + gradedCount 判别面承载，
 * 设计师 R11 单面收敛裁定承接）：idle / cardFront / cardBack / graded / sessionDone。
 *
 * 头注登记义务（AC-G5，spec §5 逐字）：会话局部键 1/2/3 + Space/Enter + Esc = ReviewView 组件
 * 局部 keydown 非注册面（SlashMenu 局部键先例族；shortcut-table 注册表 9 枚 = mod+f/mod+s/esc/?/
 * mod+k/mod+o/mod+e/mod+d/mod+j——裸数字键与裸 Space/Enter 零占用预检在册 DESIGN §4.3）；本模块
 * 零注册副作用（review-session.test 例13 自证承载）；零 overlayOpen 增量（会话态非浮层——
 * tryClose 不适用 §3.3；App.tsx 全局 keydown 面零触碰）。
 *
 * C-19 信号源族同构（note-key-dialog.ts 先例——状态直持 + listeners Set + notify 快照迭代防御
 * + setState 等值守卫 + useSyncExternalStore 引用稳定快照）；动作绑定层导入纪律（view-state.ts
 * :6-9 先例——允许 import store/kb 不得 import 组件）：本模块 import kb（srsDue/srsGrade 频道
 * 消费）+ KbError（stale 判别）零组件依赖零 store 触碰——statusMessage 轻提示承载面 = ReviewView
 * 组件 effect 消费 lastGrade/error（§3.3「lastGrade = statusMessage 数据源」；测试面 window.kb
 * 桩独租零 store 单例污染——review-session.test 14+1 例承载）。
 *
 * 状态机转移（§3.3 锁定）：idle → openReviewSession()（srs:due 拉取 → due.length>0 ? cardFront
 * （cursor=0）: sessionDone（total=0 → 空态判别面））；cardFront → flip()（Space/Enter →
 * cardBack）；cardBack → grade(g)（1/2/3 键或点击 → busy 置位 → kb.srsGrade → lastGrade 回显 +
 * phase=graded + total=dueRemaining 回写（终泵——零额外拉取）+ gradedCount++ → 停留 1.5s 窗口 →
 * 前进：queue 界内 cardFront : sessionDone）；graded → 自动前进（停留定时器或 Space/Enter/评分键
 * 提前——clearTimeout 零泄漏 + busy 期重复键零效果 guard）；任意态 → abort()（Esc 零确认 → idle；
 * 评分已落盘语义零回滚；未评分卡零写——cardFront/cardBack 态零 srs 写面；total 保留零清
 * ——StatusBar 到期位持续显示；busy 期零响应 §4.6 单 flight 纪律）；sessionDone → 重开
 * openReviewSession()（净态重拉）。
 *
 * 竞态与边缘防线：fetchSeq 序列号（abort/重开递增——在途 fetch 回包失效丢弃）；stale 评分边缘
 * （§3.7-4——NotFoundError「卡片不存在」词族 → 跳过前进零中止零 gradedCount 虚增；其余失败 →
 * 停留揭示面 + 近场错误面 + retryLastGrade 重试）；加密卡数据面排除归注册期（F-1 body='' 零
 * 围栏——§3.7-1 零额外判别代码，本模块零加密判别）；截断边缘（>SRS_DUE_MAX）队列尽 = sessionDone，
 * 重入净态重拉天然续queue（诚实局限登记 ITERATION-NOTES）。
 */
import { useSyncExternalStore } from 'react';
import type { SrsDueCardView, SrsGradeResult } from '../../shared/ipc';
import type { SrsGrade } from '../../shared/srs';
import { KbError, kb } from '../api/kb';

/** 复习会话五态（§3.3 契约——零第六态；设计侧 loading/active/done/error 四态映射：loading =
 *  idle + 在途拉取（组件面 fetching 承载）、active = cardFront/cardBack/graded、done =
 *  sessionDone、error = error 字段近场面——DESIGN §4.1 表设计侧概念模型） */
export type ReviewPhase = 'idle' | 'cardFront' | 'cardBack' | 'graded' | 'sessionDone';

/** 会话状态切片（§3.3 七键 + error 披露键——偏差登记：test-plan 例14「会话态披露标记」+
 *  DESIGN §4.7 近场错误面承载；判别数据面同族 lastGrade——phase 五态零增） */
export interface ReviewSessionState {
  phase: ReviewPhase;
  /** srs:due 拉取队列（limit 缺省 = 主侧 SRS_DUE_MAX=200——上界单一来源主侧承载） */
  queue: SrsDueCardView[];
  /** 当前卡索引（queue 内） */
  cursor: number;
  /** 今日到期总数（截断前口径——StatusBar 到期位数据源；grade 终泵 dueRemaining 回写） */
  total: number;
  /** 本会话已评分卡数（sessionDone 空态/完成态判别面 + 终态面「本次完成 {n} 次评分」数据源） */
  gradedCount: number;
  /** grade 在途锁（单 flight 防重——重复评分零效果；busy 期 Esc/键零响应 §4.6） */
  busy: boolean;
  /** 排期回显面（nextDue 披露——statusMessage「下次复习：{M月d日}」数据源 §3.3） */
  lastGrade: SrsGradeResult | null;
  /** 近场错误披露（'队列加载失败'/'评分保存失败' 词族 §4.7——下次动作起始清除） */
  error: string | null;
}

/** graded 停留窗口（§3.3——1.5s 自动前进；微交互参数设计面标定让渡，Space/Enter/评分键可提前） */
const ADVANCE_DELAY_MS = 1500;

/** 数字键 → 三档线名映射单点（§3.3——1=again 忘记 / 2=hard 模糊 / 3=good 掌握；D8 裁定渲染层
 *  承载，ipc.ts:836-838 + srs.ts:36-37 注释逐字；按钮横排顺序左起同序认知一致 DESIGN §4.3） */
export const GRADE_KEY_TO_LINE: Record<string, SrsGrade> = { '1': 'again', '2': 'hard', '3': 'good' };

/** 近场错误文案（§4.8 文案表定稿逐字——拉取/评分失败两词族；状态栏分类披露同文组件面承载） */
const ERROR_FETCH_TEXT = '队列加载失败';
const ERROR_GRADE_TEXT = '评分保存失败';

const INITIAL_STATE: ReviewSessionState = {
  phase: 'idle',
  queue: [],
  cursor: 0,
  total: 0,
  gradedCount: 0,
  busy: false,
  lastGrade: null,
  error: null
};

/** 模块级当前切片（引用稳定：仅写入时整体替换——useSyncExternalStore getSnapshot 要求） */
let current: ReviewSessionState = INITIAL_STATE;
const listeners = new Set<() => void>();

/** 拉取序列号（abort/重开递增——在途 srs:due 回包失效丢弃竞态防线） */
let fetchSeq = 0;

/** graded 停留定时器（clearTimeout 零泄漏纪律——abort/前进/重开三面清理） */
let advanceTimer: ReturnType<typeof setTimeout> | null = null;

/** 最近评分尝试（失败重试面——grade 入口记录；成功落地后清除；retryLastGrade 消费） */
let lastAttempt: { cardId: string; grade: SrsGrade } | null = null;

function notify(): void {
  // 快照迭代：监听器回调内再入（如退订）不破坏本次遍历（note-key-dialog/clip-dialog 同款防御）
  for (const listener of [...listeners]) {
    listener();
  }
}

function setState(patch: Partial<ReviewSessionState>): void {
  const next: ReviewSessionState = { ...current, ...patch };
  if (
    next.phase === current.phase &&
    next.queue === current.queue &&
    next.cursor === current.cursor &&
    next.total === current.total &&
    next.gradedCount === current.gradedCount &&
    next.busy === current.busy &&
    next.lastGrade === current.lastGrade &&
    next.error === current.error
  ) {
    return; // 等值守卫——零冗余通知（note-key-dialog setState 同款纪律）
  }
  current = next;
  notify();
}

function clearAdvanceTimer(): void {
  if (advanceTimer !== null) {
    clearTimeout(advanceTimer);
    advanceTimer = null;
  }
}

/** 快照读取（useSyncExternalStore getSnapshot——引用稳定：仅写入面替换） */
export function getReviewSessionState(): ReviewSessionState {
  return current;
}

/** 订阅（组件卸载自动退订零泄漏——summary-state/view-state 同款；例12 承载） */
export function subscribeReviewSession(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** 消费面 hook（ReviewView/StatusBar 到期位——引用稳定快照 + 自动退订） */
export function useReviewSession(): ReviewSessionState {
  return useSyncExternalStore(subscribeReviewSession, getReviewSessionState);
}

/**
 * 会话开启（净态重拉——§3.3：idle/sessionDone 共用入口；队列拉取 = 分支挂载 effect 触发 §3.6）。
 * 拉取中 phase 保持 idle（五态零第六态——loading = 组件面 fetching 承载）；total 飞行期保留
 * （StatusBar 到期位零闪没）；回包竞态失效丢弃（fetchSeq）；失败 → idle + error 近场披露
 * （例14「暂不可用披露而非静默」——PRD §10 错误状态行）。
 */
export async function openReviewSession(): Promise<void> {
  const seq = ++fetchSeq;
  clearAdvanceTimer();
  lastAttempt = null;
  setState({ phase: 'idle', queue: [], cursor: 0, gradedCount: 0, busy: false, lastGrade: null, error: null });
  try {
    const res = await kb.srsDue(); // limit 缺省——上界单一来源主侧 normalizeSrsLimit/SRS_DUE_MAX（§3.4）
    if (seq !== fetchSeq) return; // 竞态失效（abort/重开后在途回包丢弃）
    if (res.due.length > 0) {
      setState({ phase: 'cardFront', queue: res.due, cursor: 0, total: res.total, gradedCount: 0 });
    } else {
      // 零到期 → sessionDone（total=0 + gradedCount=0 = 空态判别面 §3.3/§3.5——R11 单面收敛）
      setState({ phase: 'sessionDone', queue: [], cursor: 0, total: res.total, gradedCount: 0 });
    }
  } catch {
    if (seq !== fetchSeq) return;
    setState({ phase: 'idle', error: ERROR_FETCH_TEXT });
  }
}

/**
 * 到期总数轻拉面（§3.3——srs:due limit=1 仅取 total；limit 只截断 due 数组，total = 截断前
 * 全量口径 ipc handler 实读）。调用时机 = 应用挂载一次（StatusBar 挂载 effect——到期位初值）
 * + 会话 open（队列拉取同次回写）；零轮询零 watcher 新增。会话 active 期零覆写（终泵
 * dueRemaining 权威——phase !== 'idle' 早退）；失败静默（到期位零渲染 = total 缺省 0 噪声
 * 纪律——近场披露归会话面）。
 */
export async function fetchDueTotal(): Promise<void> {
  try {
    const res = await kb.srsDue(1);
    if (current.phase !== 'idle') return; // 会话 active 期零覆写（队列终泵权威）
    setState({ total: res.total });
  } catch {
    // 轻拉失败静默——到期位零渲染（C-8 零噪音纪律；会话面近场披露承载）
  }
}

/** 翻面（cardFront → cardBack——翻面 = 即时终态零回翻 C73-C82 承接；他态早退零效） */
export function flip(): void {
  if (current.phase !== 'cardFront' || current.busy) return;
  setState({ phase: 'cardBack', error: null });
}

/** graded 停留窗前进（queue 界内 cardFront : sessionDone——§3.3 转移；他态早退零效；
 *  定时器先行清理零泄漏） */
function advanceInternal(): void {
  clearAdvanceTimer();
  if (current.phase !== 'graded') return;
  const next = current.cursor + 1;
  if (next < current.queue.length) {
    setState({ phase: 'cardFront', cursor: next, lastGrade: null });
  } else {
    setState({ phase: 'sessionDone', lastGrade: null });
  }
}

/** 提前前进（graded 停留窗内 Space/Enter/评分键触发——§3.3「停留 1.5s 定时器或提前前进」） */
export function advance(): void {
  advanceInternal();
}

/**
 * 三档评分（cardBack 专属——翻面前零渲染 §4.2；busy 单 flight 防重；值域运行时防御 no-op
 * 例19——TS 字面量联合编译期 + 运行时双层，srs.test 数字档退役先例口径承用）。
 * 成功链：lastGrade 回显 + phase=graded + total=dueRemaining 终泵回写 + gradedCount++ →
 * 停留窗口定时器（§3.3）。失败链（§3.7-4/§4.6 双口径收敛）：NotFoundError stale（卡片不存在
 * ——评分时卡已删）→ 跳过前进零中止零 gradedCount 虚增（轻提示词族承载面让渡登记
 * ITERATION-NOTES——跳过前进即诚实行为）；其余失败 → 停留揭示面 + error 近场 + retryLastGrade。
 */
export async function grade(g: SrsGrade): Promise<void> {
  if (current.busy) return; // 单 flight 纪律——重复评分零效果（§4.6）
  if (current.phase !== 'cardBack') return; // 评分仅揭示面（翻面前零渲染——cardFront 期键零效）
  if (g !== 'again' && g !== 'hard' && g !== 'good') return; // 值域防御 no-op（例9 承载）
  const card = current.queue[current.cursor];
  if (card === undefined) return;
  const cardId = `${card.noteId}#${card.ordinal}`; // cardId 组合件抽取单点（noteId#ordinal §4.2）
  lastAttempt = { cardId, grade: g };
  setState({ busy: true, error: null });
  try {
    const res = await kb.srsGrade({ cardId, grade: g });
    lastAttempt = null; // 成功落地清除重试面
    setState({ busy: false, phase: 'graded', lastGrade: res, total: res.dueRemaining, gradedCount: current.gradedCount + 1 });
    clearAdvanceTimer();
    advanceTimer = setTimeout(advanceInternal, ADVANCE_DELAY_MS); // 停留窗口（1.5s 自动前进）
  } catch (err) {
    const stale = err instanceof KbError && err.code === 'NOT_FOUND';
    if (stale) {
      // §3.7-4 stale 边缘：评分时卡已删 → 跳过前进（cursor 界内推进零中止；gradedCount 零增）
      lastAttempt = null;
      const next = current.cursor + 1;
      setState({
        busy: false,
        phase: next < current.queue.length ? 'cardFront' : 'sessionDone',
        cursor: next
      });
      return;
    }
    setState({ busy: false, error: ERROR_GRADE_TEXT }); // 停留揭示面 + 近场错误 + [重试]（§4.6）
  }
}

/** 最近评分重试（失败近场面 [重试] 消费——lastAttempt 记忆面；无尝试/他态早退零效） */
export function retryLastGrade(): void {
  if (lastAttempt === null) return;
  void grade(lastAttempt.grade);
}

/**
 * 中止（Esc/[退出复习]/被动卸载共用——§3.3 任意态 → idle：零确认；评分已落盘语义零回滚
 * （srs:grade 经 enqueuePersist 即时落盘）；未评分卡零写（cardFront/cardBack 态零 srs 写面）；
 * total 保留零清（StatusBar 到期位持续显示）；busy 期零响应（§4.6 单 flight 纪律——短事务
 * 毫秒级零体验压力诚实登记）。fetchSeq 递增失效在途拉取 + 停留定时器清理零泄漏。
 * 焦点回还承载 = ReviewView 组件面（activeElement 挂载期记录/恢复单点 §3.3）。
 */
export function abort(): void {
  if (current.busy) return; // 锁定期零响应（§4.6——note-key-dialog busy guard 同款纪律）
  fetchSeq += 1; // 在途 fetch 回包失效
  clearAdvanceTimer();
  lastAttempt = null;
  setState({ phase: 'idle', queue: [], cursor: 0, gradedCount: 0, busy: false, lastGrade: null, error: null });
}