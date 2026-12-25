/**
 * WeeklyView — C101 周度回顾视图组件（0.21.0 expert-team-21 iter-2；DESIGN §3 / system-design §2）。
 * 死端消除承载面——viewMode==='weekly' 分支体外提（ItemList database 分支后插；DatabaseView 外提
 * 先例同族——坑 #12 纪律；分支链序 viewTrash→viewTodos→搜索→viewMode(calendar/database/weekly)→
 * 普通零改动，searchHits 优先于 viewMode 既有语义承用——清除搜索恢复周度背景视图）。
 *
 * 数据源（DESIGN §3.1/§3.2——内存零 IPC C01 先例）：ItemList filtered notes（侧过滤语义跨视图延续
 * 口径 CalendarView/DatabaseView 同款）+ store.recentIds（MRU 序零时间戳）+ todo-extract collectTodos
 * 聚合（ItemList.tsx:257 先例同谱——现状聚合面）。聚合 = lib/weekly-summary 纯函数（weekly-stats.ts
 * 零改动消费——computeWeekRange/countWeeklyActivity 单源）useMemo([notes, recentIds]) 单点（重算仅
 * notes/recentIds 变更——万级库 O(n) 扫描缓解；周界随计算时刻本地时区 ISO 8601 周一起半开窗）。
 *
 * 结构（DESIGN §3.2 纵向两段——340px 列表列原生面零修订）：计数卡区 2×2 网格（本周新增/本周编辑/
 * 最近回顾/待办完成——四计数零值诚实呈 0 非隐藏非破折号；待办完成卡「完成 x / 总计 y」现状态口径；
 * 卡 3/4 边界披露微行「最近回顾（现有数据源无周窗时间戳）」/「待办完成（现状态）」micro text-faint
 * 条件渲染——batch4 §3.3/D12 诚实双承载）+ 队列区（组头「随机回顾」micro 组头四 token + [随机回顾]
 * btn——view.randomReview 既有动作同信号源 OQ9；空池 = 状态栏轻提示既有链 C36 先例零 EmptyState 面）。
 *
 * 空态（DESIGN §3.6/§9.2 词族逐字——零自创文案）：四计数全零（新库/零活动周）= EmptyState 全表面——
 * calendar-days glyph lg（icon-paths objects 既有名复用零新增——批 4 DESIGN L320 定稿）+「本周还没有
 * 动静」+「新建一条笔记，或随机回顾已有笔记，让本周的计数动起来」+ actions [新建笔记]（createBlankNote
 * 既有动作）[随机回顾]（view.randomReview 同信号源）；卡区隐藏（零卡 + EmptyState 叠加冗余禁）。部分
 * 活动周 = 零值卡诚实呈现 + 队列区 [随机回顾] 行动通道恒在（边界态——DESIGN §3.6）。
 *
 * 计数卡零交互（DESIGN §3.3——只读聚合面：非 button 零 affordance 暗示；hover 零变化——只读卡语汇）。
 * a11y（DESIGN §3.8）：数字与标签文本通道恒在（零值 = 0 文本——零色-only 依赖）；键盘全路径 = 分段
 * 控件 Tab 序既有 + [随机回顾] Tab/Enter + palette view.weekly 双入口；空态四件全（glyph aria-hidden
 * 容器 EmptyState 既有口径）。全文零 emoji 字形（P0-1；图标 = Icon calendar-days 既有名唯一出口——
 * icon-paths 30 名锁定零新增）。窄窗（DESIGN §3.8/batch4 §3.11）：2×2 卡 ≈155px/卡（(340−20−10)/2
 * 算式——标签 4 字 ×11px + 数字 16px ×4 位零挤压零竖排）；队列区 flex-wrap 整块折行（Bug #4 口径）。
 */
import { useMemo } from 'react';
import type { Note } from '../../shared/types';
import { collectTodos } from '../../shared/todo-extract';
import { buildCommandActions } from '../lib/commands';
import { summarizeWeekly } from '../lib/weekly-summary';
import { createBlankNote, run, useApp } from '../state/store';
import { EmptyState } from './EmptyState';
import { Icon } from './Icon';

export function WeeklyView({ notes }: { notes: Note[] }): JSX.Element {
  /** 最近访问 id 集（store.recentIds——MRU 序；recordRecent 链单一记录点覆盖——reviewed 计数数据源） */
  const recentIds = useApp((s) => s.recentIds);

  /**
   * 四计数聚合（useMemo 单点——重算仅 notes/recentIds 变更；周界 computeWeekRange 随计算时刻本地时区）。
   * notes.map 扁平时间面（NoteActivityTimes——weekly-stats 头注「组件施工域映射」承载）+ collectTodos
   * 现状聚合（ItemList.tsx:257 先例同谱——单条目缓存 O(1) 命中）。
   */
  const summary = useMemo(() => {
    const times = notes.map((n) => ({ createdAt: n.meta.createdAt, updatedAt: n.meta.updatedAt }));
    return summarizeWeekly({ notes: times, recentIds, todos: collectTodos(notes) });
  }, [notes, recentIds]);

  /**
   * 随机回顾 = view.randomReview 既有动作同信号源（OQ9 双入口——动作 run 面复用零新逻辑；commands.ts
   * :250-257 pickRandomNote 既有——空池返回 null → 状态栏轻提示既有链 C36；抽取成功 = openNote 阅读区
   * 呈现既有语义零改动；零 SRS 耦合——随机回顾 C36 无排期 vs 闪卡复习 C105 排期队列两语义面零耦合）。
   */
  const runRandomReview = (): void => {
    const action = buildCommandActions().find((a) => a.id === 'view.randomReview');
    action?.run();
  };

  /**
   * 空态判据（DESIGN §3.6/§9.2——四计数全零 = 新库/零活动周）：created/updated/reviewed/todoDone 全零
   * 且待办总计零（待办完成卡零值 = 零待办项——有待办项时卡面诚实呈「完成 0 / 总计 y」非空态，零数据
   * 隐藏违背「零值诚实呈 0」原则——实现口径登记 ITERATION-NOTES）。
   */
  const isEmpty =
    summary.created === 0 &&
    summary.updated === 0 &&
    summary.reviewed === 0 &&
    summary.todoDone === 0 &&
    summary.todoTotal === 0;

  if (isEmpty) {
    return (
      <div className="weekly-view">
        <EmptyState
          iconNode={<Icon name="calendar-days" size="lg" />}
          title="本周还没有动静"
          description="新建一条笔记，或随机回顾已有笔记，让本周的计数动起来"
          actions={
            <>
              <button className="btn" onClick={() => { void run(async () => { await createBlankNote(); }); }}>
                新建笔记
              </button>
              <button className="btn" onClick={runRandomReview}>
                随机回顾
              </button>
            </>
          }
        />
      </div>
    );
  }

  return (
    <div className="weekly-view">
      <div className="weekly-card-grid">
        <div className="weekly-card">
          <div className="weekly-card-label">本周新增</div>
          <div className="weekly-card-value">{summary.created}</div>
        </div>
        <div className="weekly-card">
          <div className="weekly-card-label">本周编辑</div>
          <div className="weekly-card-value">{summary.updated}</div>
        </div>
        <div className="weekly-card">
          <div className="weekly-card-label">最近回顾</div>
          <div className="weekly-card-value">{summary.reviewed}</div>
          <div className="weekly-note">最近回顾（现有数据源无周窗时间戳）</div>
        </div>
        <div className="weekly-card">
          <div className="weekly-card-label">待办完成</div>
          <div className="weekly-card-value">完成 {summary.todoDone} / 总计 {summary.todoTotal}</div>
          <div className="weekly-note">待办完成（现状态）</div>
        </div>
      </div>
      <div className="weekly-queue">
        {/* 队列区组头复用 .weekly-card-label（micro 组头四 token 同配方——§9.4 表七类零增量纪律；
            组头 = 卡标签同配方族，零新类） */}
        <span className="weekly-card-label">随机回顾</span>
        <button className="btn" onClick={runRandomReview}>
          随机回顾
        </button>
      </div>
    </div>
  );
}