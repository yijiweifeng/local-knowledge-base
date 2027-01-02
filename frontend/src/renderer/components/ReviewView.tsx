/**
 * ReviewView — C105 闪卡复习视图组件（0.21.0 expert-team-21 iter-3；DESIGN §4 / system-design §3.5）。
 * 死端消除承载面——viewMode==='review' 分支体外提（ItemList weekly 分支后插；DatabaseView/
 * WeeklyView 外提先例同族——坑 #12 纪律）。
 *
 * 数据源（§3.3/§3.5）：会话态 = lib/review-session 信号源（useReviewSession——srs:due 队列 +
 * 五态转移 + grade 终泵）；卡面 answer = 渲染层 parseSrsCards 直解（三端同源声明承载面——
 * shared/srs.ts:5-9 头注「渲染层 ReviewView（施工轮承载）」逐字；store notes 内存 body 优先
 * 直解，未命中 kb.readNote 回退既有通道——note-service 零触碰纪律）。
 *
 * 局部键面（R12 合规——spec §5 逐字）：根容器 tabIndex=0 + 挂载 autofocus → onKeyDown 合成
 * 事件分派（1/2/3 评分 / Space/Enter 翻面与提前前进 / Esc 中止）——零 window 级监听（SlashMenu
 * 局部键先例族）；Esc/动作键局部消费 stopPropagation（closeTopLayer 尾链零误触——App.tsx 全局
 * keydown 面零触碰）；原生按钮激活优先去重（按钮聚焦态 Space/Enter = 原生 click 容器面零双效
 * ——DESIGN §4.1 语义锁翻面单效）；busy 期键零效果（信号源 busy guard 同源）。
 *
 * 状态五面（DESIGN §4.7/§4.8 文案表定稿逐字——零自创文案零 emoji）：加载轻文本「正在加载队列…」
 * （loading≠empty）/ 空态 R11 单面收敛（check-square glyph lg +「今天没有要复习的卡片」+ 标记卡
 * 引导 description + 零动作）/ 终态面（「今日复习完成」+「本次完成 {n} 次评分 · 今日队列已清空」
 * + [退出复习]）/ 错误近场 form-hint-error + [重试] btn-sm inline（RelatedPanel 先例同族）/
 * 会话面三段屏（表面头 + 卡面 + 键位提示）。
 *
 * 加密卡边界（AC-06 §4.5-②）：questionExcerpt=null 卡 = 边界卡面——noteTitle +「笔记已加密——
 * 解锁后复习」+ [解锁查看] btn-sm（openNoteKeyDialog('unlock') 同信号源）+ 零评分行零 [显示答案]
 * 零密文内容渲染（零披露纪律）；密文卡零入队数据面归注册期（F-1 body='' 零围栏——§3.7-1）。
 *
 * a11y（§4.9）：role="region" aria-label「闪卡复习」；Tab 序 [显示答案] → 评分三枚 → [退出复习]；
 * 状态微行色点 + 文本双通道（零色-only 依赖）；焦点回还（挂载期 activeElement 记录 + 退出恢复）。
 * 全文零 emoji 字形（P0-1；图标 = Icon check-square 既有名唯一出口——icon-paths 30 名锁定零新增）。
 */
import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { SrsDueCardView } from '../../shared/ipc';
import { parseSrsCards, todayISO } from '../../shared/srs';
import { kb } from '../api/kb';
import { openNoteKeyDialog } from '../lib/note-key-dialog';
import { formatNextDueLabel } from '../lib/srs-due-hint';
import {
  abort,
  advance,
  flip,
  GRADE_KEY_TO_LINE,
  grade,
  openReviewSession,
  retryLastGrade,
  useReviewSession
} from '../lib/review-session';
import { setViewMode } from '../lib/view-state';
import { store, useApp } from '../state/store';
import { EmptyState } from './EmptyState';
import { Icon } from './Icon';
import { LoadingState } from './LoadingState';

/** 卡面状态三态派生（§4.2 行1——色点 + 文本双通道；spec §8 锁定映射：掌握 --ok / 即将到期
 *  --warn / 逾期 --danger；新卡零状态行——首评前无态诚实登记）。派生口径（施工侧承载登记
 *  ITERATION-NOTES——队列面携带字段 nextDue/repetitions/lapses，零 easeFactor/lastGrade）：
 *  新卡（interval 0 且 rep 0 且 lapses 0）→ 零状态行；nextDue < 今日 → 逾期；rep ≥ 2 且
 *  零遗忘 → 掌握（健康排期）；其余已学卡 → 即将到期（早期学习档）。 */
function cardStatusTone(card: SrsDueCardView): { tone: 'ok' | 'warn' | 'danger'; label: string } | null {
  if (card.interval === 0 && card.repetitions === 0 && card.lapses === 0) return null;
  if (card.nextDue < todayISO()) return { tone: 'danger', label: '逾期' };
  if (card.repetitions >= 2 && card.lapses === 0) return { tone: 'ok', label: '掌握' };
  return { tone: 'warn', label: '即将到期' };
}

export function ReviewView(): JSX.Element {
  const session = useReviewSession();
  const notes = useApp((s) => s.notes);
  /** 在途拉取标记（组件本地——五态零第六态：loading = idle + fetching 判别面承载 §4.1） */
  const [fetching, setFetching] = useState(true);
  /** readNote 回退面（store 未命中边缘——{noteId, ordinal, answer} 身份匹配消费） */
  const [readBack, setReadBack] = useState<{ noteId: string; ordinal: number; answer: string | null } | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  /** 焦点回还记录（挂载期 activeElement——§3.3 退出恢复单点） */
  const restoreFocusRef = useRef<HTMLElement | null>(null);

  /** 分支挂载 effect（§3.6——viewMode 切入即拉取）+ 挂载焦点 + 被动卸载 abort（零确认；
   *  viewMode 已由切换方置位——段切换/palette view.* 切换路径） */
  useEffect(() => {
    let alive = true;
    restoreFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    containerRef.current?.focus();
    setFetching(true);
    void openReviewSession().finally(() => {
      if (alive) setFetching(false);
    });
    return () => {
      alive = false;
      abort();
    };
  }, []);

  /** 重试拉取（错误近场面 [重试] 消费——fetching 置位承载加载轻文本面；openReviewSession
   *  净态重拉复位 error/queue/gradedCount） */
  const retryFetch = (): void => {
    setFetching(true);
    void openReviewSession().finally(() => setFetching(false));
  };

  /** 排期轻提示（§4.4——lastGrade 身份变更单次触发；kind info 既有族 5s 自清 StatusBar 既有链；
   *  ISO →「M月d日」纯字符串切片 formatNextDueLabel 单点） */
  useEffect(() => {
    if (session.lastGrade === null) return;
    const label = formatNextDueLabel(session.lastGrade.nextDue);
    if (label !== null) {
      store.set({ statusMessage: { kind: 'info', text: `下次复习：${label}` } });
    }
  }, [session.lastGrade]);

  /** 错误分类披露（§4.7——状态栏同文承载；近场面主体承载；RelatedPanel :105 先例同谱） */
  useEffect(() => {
    if (session.error !== null) {
      store.set({ statusMessage: { kind: 'error', text: session.error } });
    }
  }, [session.error]);

  const card = session.queue[session.cursor];
  const note = useMemo(
    () => (card === undefined ? undefined : notes.find((n) => n.meta.id === card.noteId)),
    [notes, card]
  );

  /** store 未命中回退（kb.readNote 既有通道——会话中笔记删除/未装载边缘；失败 null 降级） */
  useEffect(() => {
    if (card === undefined || note !== undefined) return;
    let alive = true;
    const { noteId, ordinal } = card;
    void kb
      .readNote(noteId)
      .then((res) => {
        if (!alive) return;
        const mark = parseSrsCards(res.note.body).find((m) => m.ordinal === ordinal);
        setReadBack({ noteId, ordinal, answer: mark?.answer ?? null });
      })
      .catch(() => {
        if (alive) setReadBack({ noteId, ordinal, answer: null });
      });
    return () => {
      alive = false;
    };
  }, [card, note]);

  /** answer 面直解（三端同源——parseSrsCards 导出消费零新 IPC；ordinal 匹配 cardId 组合件） */
  const answer = useMemo(() => {
    if (card === undefined) return null;
    if (note !== undefined) {
      const mark = parseSrsCards(note.body).find((m) => m.ordinal === card.ordinal);
      return mark?.answer ?? null;
    }
    if (readBack !== null && readBack.noteId === card.noteId && readBack.ordinal === card.ordinal) {
      return readBack.answer;
    }
    return null; // 回退在途/失败——null 降级面承载（零崩溃诚实）
  }, [card, note, readBack]);

  /** 显式退出（Esc/[退出复习]——§4.1 转移：abort 零确认 + setViewMode('list') + 焦点回还；
   *  busy 期 abort 内守卫零响应 §4.6） */
  const exitReview = (): void => {
    abort();
    setViewMode('list');
    restoreFocusRef.current?.focus();
  };

  /** 局部 keydown 分派（R12——容器级合成事件；零 window 级监听零注册表插位） */
  const handleKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>): void => {
    // 原生按钮激活优先去重（§4.1——按钮聚焦态 Space/Enter = 原生 click，容器面零双效）
    const target = e.target instanceof HTMLElement ? e.target : null;
    if ((e.key === ' ' || e.key === 'Enter') && target?.tagName === 'BUTTON') return;
    if (session.busy) return; // busy 期键零效果（单 flight 纪律——信号源 guard 同源）
    switch (e.key) {
      case ' ':
      case 'Enter':
        e.preventDefault(); // Space 滚动抑制（容器聚焦面）
        e.stopPropagation(); // 局部消费——closeTopLayer 尾链零误触（§3.5）
        if (session.phase === 'cardFront') flip();
        else if (session.phase === 'graded') advance(); // 停留窗提前前进（§3.3）
        // cardBack 期 Space/Enter 零效（翻面单效——评分走 1/2/3 或点击）
        break;
      case '1':
      case '2':
      case '3':
        e.preventDefault();
        e.stopPropagation();
        if (session.phase === 'cardBack') void grade(GRADE_KEY_TO_LINE[e.key]); // 1/2/3 → 三档映射单点
        else if (session.phase === 'graded') advance(); // 评分键提前前进（§3.3）
        // cardFront 期数字键零效（翻面前零评分渲染 §4.2）
        break;
      case 'Escape':
        e.preventDefault();
        e.stopPropagation(); // 局部消费——App 全局 keydown 注册表面零误触（零插位）
        exitReview();
        break;
      default:
        break;
    }
  };

  const sessionAttrs = {
    ref: containerRef,
    tabIndex: 0,
    role: 'region' as const,
    'aria-label': '闪卡复习',
    onKeyDown: handleKeyDown
  };

  // ---- idle + 拉取失败：近场错误面（「队列加载失败」+ [重试]——§4.7 错误态；例14 披露面）----
  if (session.phase === 'idle' && session.error !== null) {
    return (
      <div className="review-session" {...sessionAttrs}>
        <div className="review-actions">
          <span className="form-hint form-hint-error">{session.error}</span>
          <button type="button" className="btn btn-sm" title="重新加载复习队列" onClick={retryFetch}>
            重试
          </button>
        </div>
      </div>
    );
  }

  // ---- idle：拉取在途 = 加载轻文本（loading≠empty——「正在加载队列…」§4.7；零 EmptyState 面）；
  //      中止后瞬态零渲染承载（exitReview/被动卸载 abort → 同事件批处理内卸载——不可见面诚实）----
  if (session.phase === 'idle') {
    return (
      <div className="review-session" {...sessionAttrs}>
        {fetching && <LoadingState className="form-hint" variant="list" rows={3} label="正在加载队列…" />}
      </div>
    );
  }

  // ---- sessionDone：终态单面（R11 空态 / 完成面判别——total===0 && gradedCount===0）----
  if (session.phase === 'sessionDone') {
    const isEmpty = session.total === 0 && session.gradedCount === 0;
    return (
      <div className="review-session" {...sessionAttrs}>
        {isEmpty ? (
          <EmptyState
            iconNode={<Icon name="check-square" size="lg" />}
            title="今天没有要复习的卡片"
            description="在笔记正文中以 srs 围栏块标记卡片，到期后系统会安排复习"
          />
        ) : (
          <EmptyState
            iconNode={<Icon name="check-square" size="lg" />}
            title="今日复习完成"
            description={`本次完成 ${session.gradedCount} 次评分 · 今日队列已清空`}
            actions={
              <button type="button" className="btn" onClick={exitReview}>
                退出复习
              </button>
            }
          />
        )}
      </div>
    );
  }

  // ---- cardFront / cardBack / graded：会话面三段屏（§4.2 布局——表面头 + 卡面 + 键位提示）----
  if (card === undefined) return <div className="review-session" {...sessionAttrs} />;
  const excerpt = card.questionExcerpt;
  const tone = cardStatusTone(card);
  const nextDueLabel = session.lastGrade === null ? null : formatNextDueLabel(session.lastGrade.nextDue);

  return (
    <div className="review-session" {...sessionAttrs}>
      {/* 表面头：组头 + 进度微行 + [退出复习]（三项 flex-wrap——窄列整块折行 Bug #4 口径 §4.2；
          进度分母 = gradedCount + total（截断前初始 total 合成——主侧 dueRemaining 真值 + 本地
          计数，零本地假推进 §4.5；派生口径登记 ITERATION-NOTES）） */}
      <div className="review-header">
        <span className="review-title">闪卡复习</span>
        <span className="review-progress">
          今日队列 · {session.gradedCount}/{session.gradedCount + session.total}
        </span>
        <button type="button" className="btn btn-sm" onClick={exitReview}>
          退出复习
        </button>
      </div>

      {/* 卡面：--surface 底 + 1px --border + --radius-lg + padding --space-3xl（340px 窄列 16px 档）
          + max-width ≤320px（§4.2 窄列适配修订登记——batch4 space-4xl 24px = 420px 阅读区口径） */}
      <div className="review-card">
        {excerpt === null ? (
          /* 加密/缺失标记边界卡面（AC-06 §4.5-②）：noteTitle + 边界微行 + [解锁查看]——零评分行
             零 [显示答案] 零密文内容渲染（零披露纪律——锁态面「内容不显示」同语义） */
          <>
            <div className="review-note">{card.noteTitle}</div>
            <div className="review-note">笔记已加密——解锁后复习</div>
            <div className="review-actions">
              <button type="button" className="btn btn-sm" onClick={() => openNoteKeyDialog('unlock', card.noteId)}>
                解锁查看
              </button>
            </div>
          </>
        ) : (
          <>
            {/* 行1 状态微行（三态色点 + 文本双通道；新卡零状态行——诚实登记） */}
            {tone !== null && (
              <div className="review-status">
                <span className={`review-status-dot review-status-dot-${tone.tone}`} aria-hidden="true" />
                <span>{tone.label}</span>
              </div>
            )}
            {/* 来源笔记微行（system-design §3.5 cardFront 三件套「noteTitle + questionExcerpt +
                翻面提示」承载——micro text-faint；落位 = 状态行与问题面之间 §4.2 线骨架零改动） */}
            <div className="review-note">{card.noteTitle}</div>
            {/* 行2 问题面（markdown-body 渲染族——同栈零新渲染栈 C73-C82 口径；回忆优先：答案零前置） */}
            <div className="markdown-body">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{excerpt}</ReactMarkdown>
            </div>
            {/* 行3 翻面前 [显示答案]；翻面后答案面（answer null 单段降级微行——评分三档仍可用零阻断） */}
            {session.phase === 'cardFront' ? (
              <div className="review-actions">
                <button type="button" className="btn" onClick={flip}>
                  显示答案
                </button>
              </div>
            ) : (
              <>
                {answer !== null ? (
                  <div className="markdown-body">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{answer}</ReactMarkdown>
                  </div>
                ) : (
                  <div className="review-note">单段卡片：无独立答案分隔行，问题即答案</div>
                )}
                {session.phase === 'graded' ? (
                  /* graded 停留窗：排期回显微行（§3.5——statusMessage 同谱双披露；1.5s 后自动前进） */
                  nextDueLabel !== null && <div className="review-note">下次复习：{nextDueLabel}</div>
                ) : (
                  <>
                    {/* 评分行（翻面后渲染——翻面 = 即时终态 C73-C82 承接；busy 期三档即时禁用防重 §4.6） */}
                    <div className="review-grade-row">
                      <button type="button" className="btn btn-sm" disabled={session.busy} onClick={() => void grade('again')}>
                        忘记
                      </button>
                      <button type="button" className="btn btn-sm" disabled={session.busy} onClick={() => void grade('hard')}>
                        模糊
                      </button>
                      <button type="button" className="btn btn-sm" disabled={session.busy} onClick={() => void grade('good')}>
                        掌握
                      </button>
                    </div>
                    {/* 键位提示微行（R8 案 B 键帽承载——使用点上下文披露；数字字面量零 formatCombo） */}
                    <div className="review-keys">
                      <span>快捷键</span>
                      <span className="kbd">1</span>
                      <span className="kbd">2</span>
                      <span className="kbd">3</span>
                      <span>评分</span>
                    </div>
                    {/* 评分失败近场面（§4.6——该卡停留 + [重试] lastAttempt 记忆面） */}
                    {session.error !== null && (
                      <div className="review-actions">
                        <span className="form-hint form-hint-error">{session.error}</span>
                        <button type="button" className="btn btn-sm" title="重新提交评分" onClick={retryLastGrade}>
                          重试
                        </button>
                      </div>
                    )}
                  </>
                )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}