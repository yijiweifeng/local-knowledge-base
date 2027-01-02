/**
 * C105 闪卡与间隔重复——SM-2 简化调度 + ```srs 围栏解析 shared 纯函数模块（0.20.0 批 4 iter-4；
 * 架构师 system-design §4.2/§4.3/§4.4 + ADR-008 草案锁定设计）。
 *
 * 三端同源声明（C49/C66/C94 纯函数同源纪律先例——related-notes/wiki-links/search-syntax 迁移族）：
 * 本模块 = main SrsService（core/srs-service.ts 评分调度 scheduleCard + 队列 filterDueCards）
 * + MCP list_due_cards（只读第 18 工具——队列过滤 filterDueCards/解析 parseSrsCards 同源）
 * + 渲染层 ReviewView（施工轮承载——队列消费/呈现；srs:due 频道 ipc-handlers 编排同源）三端
 * 消费面，零漂移（oracle 等价断言面 = rig/e2e spec §12 步 4 体例，§6.6 登记）。
 *
 * 纪律：零依赖零 DOM 零 IO——node 环境直接单测（srs.test.ts 15 例契约面）；确定性零 Date.now
 * 依赖（todayISO 字符串注入——scheduleCard/filterDueCards 纯函数面）；日期算术本地时区口径
 * （weekly-stats.ts computeWeekRange 同族——本地构造器午夜锚定 + setDate 借位跨年/跨月/闰年）。
 *
 * SM-2 简化调度口径（§4.3 锁定表 + L50 澄清登记「EF 先行序」）：
 * - 三档映射：again=q1 lapse（repetitions=0/interval=1/lapses++/EF 不变——经典 q<3 纪律）；
 *   hard=q3 通过（EF−0.14 floor 1.3——经典公式 EF + (0.1−(5−3)×(0.08+(5−3)×0.02)) 直读）；
 *   good=q5 通过（EF+0.1 cap 3.0 floor 1.3——cap 简化裁定防无限增长）。
 * - EF 先行序（L50 澄清登记携带）：EF 先更新（clamp 后），再计算 interval = round(prevInterval
 *   × EF_new)——b4p2r/b4i4 desksim 实算钉死：rep3 = round(6×2.8) = 17 / rep4 = round(17×2.9) = 49。
 * - 间隔公式（经典 SM-2 直读）：q≥3 时 repetitions===1 → 1 日；===2 → 6 日；else → round(prev×EF)。
 * - nextDue = 今日 + interval 日（本地日期语义——与周窗算术同族时区纪律）。
 *
 * 围栏解析口径（§4.2 锁定——OQ5 代理裁定「标记载体=正文」）：```srs 围栏两段式（问题面/答案面
 * 以独立 --- 分隔行分界——Anki basic 卡片语义）+ 单段降级容错（无分隔 = 合法降级 answer null，
 * 非无效仅降级——C87 无效查询错误态对照登记）+ 空围栏无效卡跳过（零崩溃，ordinal 不占文档序）
 * + 未闭合围栏至文档尾整段卡面宽容；FENCE_RE 状态机同口径（todo-extract.ts:38 先例——围栏内
 * 零嵌套 srs 判定，闭围栏须同字符 ≥ 开长度）；info-string === 'srs' 判定面（components.pre
 * 拦截同族——ViewerEditor 头注 C87 query 围栏先例）；思源侧退化 = 明文代码块（零崩溃优雅降级）。
 *
 * cardId 组合约定（§4.2）：cardId = `${noteId}#${ordinal}`（ordinal = srs 围栏有效卡文档序 0 起）；
 * 写期调和 prune 纪律归 SrsService（core 面——本模块零 IO 零笔记触达）。
 */
import { SRS_DUE_MAX } from './constants';

/** 三档评分线名（§4.3 锁定——srs:grade 频道契约值域 §4.6；UI 文案映射 忘记/模糊/掌握 = D8 裁定
 *  渲染层承载面；TS 字面量联合类型编译期强制 + handler 运行时值域防御双层） */
export type SrsGrade = 'again' | 'hard' | 'good';

/** 卡片进度状态（§4.4 SrsCardState 字段形——盘上面 = .kbmeta/srs.json cards 值；新卡缺省排期
 *  nextDue=今日 Anki 语义——零复习历史当日入队） */
export interface SrsCardState {
  noteId: string;
  /** srs 围栏文档序（有效卡 0 起——空围栏跳过不占位；cardId 组合件 §4.2） */
  ordinal: number;
  /** 学习次数（SM-2 repetitions——again 归零 lapse 语义） */
  repetitions: number;
  /** 易度因子 EF（缺省 2.5 经典初值；floor 1.3 cap 3.0 钳制域） */
  easeFactor: number;
  /** 当前间隔日数（缺省 0——新卡未排期） */
  interval: number;
  /** 下次到期日（ISO yyyy-MM-dd 本地日期语义——字典序比较即时序） */
  nextDue: string;
  lastGrade: SrsGrade | null;
  /** 最近评分日（ISO yyyy-MM-dd；null = 零复习历史） */
  lastReviewed: string | null;
  /** 遗忘次数（again lapse 累加计数——lapses++） */
  lapses: number;
}

/** .kbmeta/srs.json 盘上结构（§4.4——SRS_VERSION=1；key = cardId = noteId#ordinal 组合约定） */
export interface SrsFile {
  version: 1;
  cards: Record<string, SrsCardState>;
}

/** 围栏解析卡标记（§4.2 锁定返回形——SrsCardMark；answer null = 单段降级合法形态） */
export interface SrsCardMark {
  /** 有效卡文档序 0 起（空围栏跳过不占位——srs.test F4 族钉死） */
  ordinal: number;
  /** 问题面文本（两段式 = --- 分隔前段；单段降级 = 整块；块内 \n 保留） */
  question: string;
  /** 答案面文本（单段降级 null——复习侧单段呈现 + 评分宽容族） */
  answer: string | null;
  /** 围栏内容原文（未 trim——解析现场保全披露面） */
  raw: string;
}

/** 今日队列卡（filterDueCards 输出——进度面字段集 §4.3/§4.6 族；呈现面 noteTitle/questionExcerpt
 *  join = 消费端承载（ipc-handlers srs:due SrsDueCardView / MCP list_due_cards 同口径编排——
 *  shared/ipc.ts §7.1 受控登记面）；纯函数面零 IO 零笔记触达——ordinal 携带为 excerpt join 前提） */
export interface SrsDueCard {
  cardId: string;
  noteId: string;
  ordinal: number;
  nextDue: string;
  interval: number;
  repetitions: number;
  lapses: number;
}

// ---- SM-2 常量（§4.3 锁定表——模块私有面；EF floor/cap 精确钳制 Math.min/max 字面量纪律）----
/** EF 上限（good 连续递升 cap 3.0——简化裁定登记防无限增长；toBe 精确断言面 = 钳制字面量） */
const EF_CAP = 3.0;
/** EF 下限（hard 连续递降 floor 1.3——经典 SM-2 纪律） */
const EF_FLOOR = 1.3;
/** good 档 EF 增量（q=5 经典公式项 EF + 0.1） */
const EF_GOOD_DELTA = 0.1;
/** hard 档 EF 减量（q=3 经典公式直读：0.1 − (5−3)×(0.08+(5−3)×0.02) = −0.14） */
const EF_HARD_DELTA = 0.14;

/** 本地日期 ISO 格式化（yyyy-MM-dd 零填充——字典序 = 时序比较前提；weekly-stats 同族本地口径） */
function formatISODate(d: Date): string {
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** 今日 ISO 日期（本地时区——handler 层 todayISO 注入源；缺省 new Date() 显式入参可覆盖，
 *  scheduleCard/filterDueCards 纯函数面零 Date 依赖纪律不受涉——本函数为编排层工具面 D-1 登记） */
export function todayISO(date: Date = new Date()): string {
  return formatISODate(date);
}

/** 日期加法（本地构造器午夜锚定 + setDate 借位进位——跨年/跨月/闰年日历算术 C85/weekly-stats 同族） */
function addDaysISO(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return formatISODate(dt);
}

/**
 * SM-2 简化调度纯函数（§4.3 锁定签名——scheduleCard(prev, grade, todayISO) → SrsCardState；
 * 确定性零 IO 零 Date.now——todayISO 注入）。
 *
 * EF 先行序（L50 澄清登记）：q≥3 档先更新 EF（clamp 后 EF_new），再计算 interval =
 * round(prevInterval × EF_new)——实算钉死 rep3 = round(6×2.8) = 17 / rep4 = round(17×2.9) = 49
 * （EF 浮点累加漂移 2.8000000000000003 经 round() 吸收——b4p2r/b4i4 desksim 互证）。
 */
export function scheduleCard(prev: SrsCardState, grade: SrsGrade, todayISOStr: string): SrsCardState {
  let easeFactor = prev.easeFactor;
  let repetitions: number;
  let interval: number;
  let lapses = prev.lapses;
  if (grade === 'again') {
    // q=1 lapse：归零重学（repetitions=0/interval=1/lapses++/EF 不变——经典 SM-2 q<3 纪律）
    repetitions = 0;
    interval = 1;
    lapses += 1;
  } else {
    repetitions = prev.repetitions + 1;
    // EF 先行序：先更新 clamp（good +0.1 cap 3.0 / hard −0.14 floor 1.3），后间隔计算
    easeFactor =
      grade === 'good'
        ? Math.min(easeFactor + EF_GOOD_DELTA, EF_CAP)
        : Math.max(easeFactor - EF_HARD_DELTA, EF_FLOOR);
    // 间隔公式（经典直读）：rep1=1 / rep2=6 / else round(prevInterval × EF_new)
    interval = repetitions === 1 ? 1 : repetitions === 2 ? 6 : Math.round(prev.interval * easeFactor);
  }
  return {
    noteId: prev.noteId,
    ordinal: prev.ordinal,
    repetitions,
    easeFactor,
    interval,
    nextDue: addDaysISO(todayISOStr, interval),
    lastGrade: grade,
    lastReviewed: todayISOStr,
    lapses
  };
}

/**
 * 今日队列过滤纯函数（§4.3 锁定签名——filterDueCards(cards, todayISO, limit) → SrsDueCard[]）。
 * nextDue ≤ 今日入队（含逾期——每日队列语义）+ 排序 (nextDue asc, noteId asc) + limit 截断
 * （SRS_DUE_MAX 缺省 200）；零原地改动（filter 新数组上 sort——入参深相等保持纪律）。
 * 队列成员资格 = 活跃笔记过滤归消费端编排（§4.2 裁定——SrsService.getDue/桌面 srs:due/
 * MCP list_due_cards 各自 join listAll 面；srs-service.test 零笔记夹具契约承载）。
 */
export function filterDueCards(cards: SrsCardState[], todayISOStr: string, limit: number = SRS_DUE_MAX): SrsDueCard[] {
  return cards
    .filter((c) => c.nextDue <= todayISOStr) // ISO yyyy-MM-dd 零填充字典序 = 时序（零 Date 解析）
    .sort((a, b) => {
      if (a.nextDue !== b.nextDue) return a.nextDue < b.nextDue ? -1 : 1;
      if (a.noteId !== b.noteId) return a.noteId < b.noteId ? -1 : 1;
      return 0;
    })
    .slice(0, limit)
    .map((c) => ({
      cardId: `${c.noteId}#${c.ordinal}`,
      noteId: c.noteId,
      ordinal: c.ordinal,
      nextDue: c.nextDue,
      interval: c.interval,
      repetitions: c.repetitions,
      lapses: c.lapses
    }));
}

/** 代码围栏开：≤3 前导空格 + ≥3 连续 ` 或 ~ + info-string 捕获（todo-extract.ts:38 FENCE_RE
 *  同口径——headings.ts/preview-text.ts 先例族；info === 'srs' 判定面 §4.2 components.pre 拦截同族） */
const FENCE_RE = /^ {0,3}(`{3,}|~{3,})\s*(.*)$/;

/** 围栏内容 → 卡标记（空围栏无效卡 null 跳过；两段式 --- 分隔首现界分；单段降级 answer null；
 *  空答案段降级 null 宽容同族——srs.test F 族 + F6c 边界登记） */
function buildSrsMark(content: string[], ordinal: number): SrsCardMark | null {
  const raw = content.join('\n');
  if (raw.trim().length === 0) return null; // 空围栏 = 无效卡解析跳过 + 计数披露词族（零崩溃；ordinal 不占位）
  const sepIdx = content.findIndex((l) => l.trim() === '---');
  if (sepIdx === -1) {
    // 单段降级容错：整块 = 单段卡面（合法降级零报错中断——C87 无效查询错误态对照：单段非无效仅降级）
    return { ordinal, question: raw.trim(), answer: null, raw };
  }
  const question = content.slice(0, sepIdx).join('\n').trim();
  const answerRaw = content.slice(sepIdx + 1).join('\n').trim();
  return { ordinal, question, answer: answerRaw.length > 0 ? answerRaw : null, raw };
}

/**
 * 正文 ```srs 围栏解析纯函数（§4.2 锁定签名——parseSrsCards(body) → SrsCardMark[]）。
 * FENCE_RE 状态机（todo-extract 同口径）：srs 围栏收内容行；非 srs 围栏零采集（围栏内零嵌套
 * srs 判定——闭围栏优先）；未闭合围栏至文档尾 = 整段卡面宽容；空串/纯文本零卡。
 * ordinal = 有效卡文档序（空围栏跳过不占位——srs.test F4 族钉死）；cardId = noteId#ordinal
 * 组合约定由消费端拼装（本函数零笔记面——noteId 由调用方语境携带 §4.2）。
 */
export function parseSrsCards(body: string): SrsCardMark[] {
  const lines = body.split('\n');
  const result: SrsCardMark[] = [];
  /** 围栏态：开围栏字符与长度（闭围栏须同字符且 ≥ 开长度；未闭合至文档尾——todo-extract 同款） */
  let fenceChar = '';
  let fenceLen = 0;
  let fenceCloseRe: RegExp | null = null;
  let inSrs = false;
  let content: string[] | null = null; // srs 围栏内容行收集（null = 围栏外或非 srs 围栏）

  for (const line of lines) {
    if (fenceChar !== '') {
      // ---- 围栏内：srs 围栏收行；非 srs 围栏零采集只等闭围栏 ----
      if (fenceCloseRe !== null && fenceCloseRe.test(line)) {
        if (inSrs && content !== null) {
          const mark = buildSrsMark(content, result.length);
          if (mark !== null) result.push(mark);
        }
        fenceChar = '';
        fenceLen = 0;
        fenceCloseRe = null;
        inSrs = false;
        content = null;
      } else if (inSrs && content !== null) {
        content.push(line);
      }
      continue;
    }
    const fence = FENCE_RE.exec(line);
    if (fence !== null) {
      const token = fence[1];
      fenceChar = token[0];
      fenceLen = token.length;
      fenceCloseRe = new RegExp(`^ {0,3}${fenceChar}{${fenceLen},}\\s*$`);
      inSrs = (fence[2] ?? '').trim() === 'srs';
      content = inSrs ? [] : null;
    }
    // 普通文本行：零解析（围栏外纯文本天然排除）
  }
  // 未闭合围栏容错：文档尾仍处 srs 围栏态 = 整段卡面宽容登记（§4.2——零崩溃降级族）
  if (fenceChar !== '' && inSrs && content !== null) {
    const mark = buildSrsMark(content, result.length);
    if (mark !== null) result.push(mark);
  }
  return result;
}
