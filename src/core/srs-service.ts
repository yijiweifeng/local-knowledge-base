/**
 * SrsService：C105 闪卡进度侧车服务（0.20.0 批 4 iter-4；架构师 system-design §4.4 锁定设计——
 * SummaryService 先例体例）。.kbmeta/srs.json 单文件侧车——独占写纪律（PrefsService/HistoryService/
 * TemplateService/SummaryService 先例族；main 编排层不直接触碰目录）。core 纯 Node 零 Electron
 * （架构 §1.3 边界纪律——MCP 独立进程同款装配 bin.ts）。
 *
 * 红线（spec §6 L128「SRS_VERSION=1；卡片标记在正文、进度在侧车」+ OQ5 代理裁定）：卡片标记 =
 * 笔记正文 ```srs 围栏（shared/srs.ts parseSrsCards 解析面），进度只落本侧车；本服务对 notes/
 * 目录零写入零 front-matter 触碰（srs-service.test「进度写入零触碰 notes/」字节全等用例钉死；
 * 写期调和仅只读笔记文件——标记 ordinal 集判定，零字节改动）。思源同步零影响（srs.json 零
 * noteFingerprint 触达——三重隔离天然：watcher 不监听 .kbmeta / 倒排索引不枚举 .kbmeta /
 * MCP listAll 走 notes/——summary-service 头注 :12-14 同构）。
 *
 * 写权限纪律（§4.4 + iter-3 F-1 案 B 延展登记）：grade 排期写 main 独占（SrsService main 装配
 * 单例——ipc-handlers createCoreServices；MCP 侧零 grade 暴露 §4.7 不变）；标记卡注册调和写
 * 双端同谱（iter-3 F-1 修复——system-design §3.2 案 B：srs:due handler 与 MCP list_due_cards
 * 同调 registerCardsFromMark，C94 双端同源零漂移；原子写 + 幂等注册双防线收敛跨进程竞态——
 * summaries「写面仍 main 独占」先例 :22-23 口径的注册面延展）。
 *
 * 容错纪律（L92 三件套——原子写/损坏隔离/服务独占写直读）：JSON 解析失败/顶层非对象/版本不符
 * （SRS_VERSION 唯一合法值）→ 隔离改名 *.corrupt-<ts> 保留现场后空态降级（prefs-service/summary-
 * service 隔离惯例族——不丢弃不抛错）；侧车缺失 → 空集零抛错（缺失 = 空态先例族）。原子写走
 * SafeFs.atomicWrite（tmp+rename 中断零半态；零 tmp 残渣——srs-service.test 目录清单用例钉死）。
 *
 * 串行化收敛（丢失更新防线——enqueue 链纪律）：grade 同步内存先行（并发调用读最新态）+ persist
 *  promise 链排队（单次失败不断链——调用方收自身 persist 结果透传错误信封）。
 *
 * 写期调和（§4.2 prune 纪律——grade 内 best-effort 执行）：笔记文件在位 → parseSrsCards ordinal
 * 集 → 同笔记 stale entry（ordinal ∉ 集）剔除（标记删除/移动 = 旧卡 prune 诚实面）；笔记缺失/
 * 读取失败 → 零 prune 跳过（宽容——回收站笔记卡片恢复语义 §4.2 + 首算窗口期同族）。全库调和
 * 注册链（due 拉取期逐笔记扫描）= 深化候选登记（srs-service.test 头注「行为回环归施工轮/rig」
 * test-plan §7.1 缺口口径承接）。
 */
import { promises as fsp } from 'node:fs';
import { join } from 'node:path';
import { META_DIR, NOTES_DIR, SRS_DUE_MAX, SRS_VERSION } from '../shared/constants';
import { filterDueCards, parseSrsCards, scheduleCard, type SrsCardState, type SrsDueCard, type SrsFile, type SrsGrade } from '../shared/srs';
import { NotFoundError, type SafeFs } from './safe-fs';

/** 侧车文件名（.kbmeta/ 下——history/templates/siyuan-sync.json 独立文件先例族 uiux L376；
 *  目录名常量复用 META_DIR，文件名模块私有承载——SUMMARIES_DIR 目录常量同族纪律的单文件形态） */
const SRS_FILE = 'srs.json';

/** 盘上 JSON → 文件结构校验（顶层对象/version === SRS_VERSION/cards Record 形——「JSON 解析
 *  失败/顶层非对象/版本不符」同待遇隔离面 §4.4；条目级全字段校验——SummaryService normalizeEntry
 *  同族纪律，任一条目不符整文件隔离）；不符 → null（调用方 quarantine + 空态降级） */
function normalizeFile(parsed: unknown): Record<string, SrsCardState> | null {
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;
  const record = parsed as Record<string, unknown>;
  if (record['version'] !== SRS_VERSION) return null; // 版本不符 = 前向损坏防线（SRS_VERSION=1 唯一合法）
  const cardsRaw = record['cards'];
  if (typeof cardsRaw !== 'object' || cardsRaw === null || Array.isArray(cardsRaw)) return null;
  const out: Record<string, SrsCardState> = {};
  for (const [key, val] of Object.entries(cardsRaw as Record<string, unknown>)) {
    const state = normalizeCard(val);
    if (state === null) return null;
    out[key] = state; // key = cardId 查找面（noteId#ordinal 组合约定一致性宽松——键为查找索引非校验面）
  }
  return out;
}

/** 条目级校验（§4.4 SrsCardState 全字段形——noteId/ordinal/repetitions/easeFactor/interval/
 *  nextDue/lastGrade/lastReviewed/lapses；数值有限性 + 线名档值域双层）；不符 → null */
function normalizeCard(val: unknown): SrsCardState | null {
  if (typeof val !== 'object' || val === null || Array.isArray(val)) return null;
  const r = val as Record<string, unknown>;
  if (typeof r['noteId'] !== 'string' || r['noteId'].length === 0) return null;
  if (typeof r['ordinal'] !== 'number' || !Number.isInteger(r['ordinal']) || r['ordinal'] < 0) return null;
  if (typeof r['repetitions'] !== 'number' || !Number.isFinite(r['repetitions'])) return null;
  if (typeof r['easeFactor'] !== 'number' || !Number.isFinite(r['easeFactor'])) return null;
  if (typeof r['interval'] !== 'number' || !Number.isFinite(r['interval'])) return null;
  if (typeof r['nextDue'] !== 'string') return null;
  const lastGrade = r['lastGrade'];
  if (lastGrade !== null && lastGrade !== 'again' && lastGrade !== 'hard' && lastGrade !== 'good') return null;
  const lastReviewed = r['lastReviewed'];
  if (lastReviewed !== null && typeof lastReviewed !== 'string') return null;
  if (typeof r['lapses'] !== 'number' || !Number.isFinite(r['lapses'])) return null;
  return {
    noteId: r['noteId'],
    ordinal: r['ordinal'],
    repetitions: r['repetitions'],
    easeFactor: r['easeFactor'],
    interval: r['interval'],
    nextDue: r['nextDue'],
    lastGrade: lastGrade as SrsGrade | null,
    lastReviewed: lastReviewed as string | null,
    lapses: r['lapses']
  };
}

/** SRS 进度侧车服务（.kbmeta/srs.json 独占写；构造零 IO——load 显式调用面，srs-service.test
 *  契约锁定：new SrsService(env.root, env.safeFs) + await srs.load() 两段式） */
export class SrsService {
  private cards: Record<string, SrsCardState> = {};
  /** persist 排队链（串行化收敛——grade 同步内存先行 + 落盘链排队；单失败不断链） */
  private persistQueue: Promise<void> = Promise.resolve();

  constructor(
    private readonly kbRoot: string,
    private readonly safeFs: SafeFs
  ) {}

  private sidecarFile(): string {
    return join(this.kbRoot, META_DIR, SRS_FILE);
  }

  /** 笔记文件绝对路径（写期调和只读面——notes/<noteId>.md 主形态；零写入零字节触达） */
  private noteFile(noteId: string): string {
    return join(this.kbRoot, NOTES_DIR, `${noteId}.md`);
  }

  /** 加载侧车：缺失 → 空集零抛错；损坏/版本不符 → 隔离 *.corrupt-<ts> + 空态降级（§4.4 三件套） */
  async load(): Promise<void> {
    const file = this.sidecarFile();
    let raw: string;
    try {
      raw = await fsp.readFile(file, 'utf8');
    } catch {
      this.cards = {}; // 缺失 = 空态（零 IO 先例族——新库/首算窗口期常态）
      return;
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      await this.quarantine(file);
      this.cards = {};
      return;
    }
    const normalized = normalizeFile(parsed);
    if (normalized === null) {
      await this.quarantine(file);
      this.cards = {};
      return;
    }
    this.cards = normalized;
  }

  /** 全卡集（Object.values 插入序——持久化单成员/查找面消费契约） */
  getCards(): SrsCardState[] {
    return Object.values(this.cards);
  }

  /** 单卡读取（cardId = noteId#ordinal 组合约定 §4.2；未注册 null 不抛错） */
  getCard(cardId: string): SrsCardState | null {
    return this.cards[cardId] ?? null;
  }

  /** 今日队列（filterDueCards 同源只读——nextDue ≤ 今日 + 排序 + limit 截断 SRS_DUE_MAX 缺省；
   *  活跃笔记过滤面归消费端编排 §4.2——桌面 srs:due/MCP list_due_cards join listAll 承载，
   *  本方法零笔记触达 srs-service.test 零笔记夹具契约直读） */
  getDue(todayISOStr: string, limit: number = SRS_DUE_MAX): SrsDueCard[] {
    return filterDueCards(this.getCards(), todayISOStr, limit);
  }

  /**
   * 三档评分保存（§4.4 grade 链——NotFoundError 中文信封族校验 → scheduleCard 同步内存先行 →
   * 写期调和 prune → persist 链排队落盘 → 返回评分后卡态）。
   * 串行化收敛：并发双 grade 同卡排队执行终值 = 末次应用态（srs-service.test 钉死——同步段
   * 读最新内存态 rep 0→1→2/间隔 1→6，非并发丢失）。
   */
  async grade(cardId: string, grade: SrsGrade, todayISOStr: string): Promise<SrsCardState> {
    const prev = this.cards[cardId];
    if (prev === undefined) {
      throw new NotFoundError(`卡片不存在: ${cardId}`);
    }
    const next = scheduleCard(prev, grade, todayISOStr);
    this.cards[cardId] = next; // 同步内存先行（并发防线——后续 grade 读最新态）
    await this.reconcileNote(prev.noteId); // 写期调和（§4.2 prune——best-effort 零阻断）
    await this.enqueuePersist();
    return next;
  }

  /**
   * 标记卡注册（F-1 修复面——iter-3；system-design §3.2 案 B「core 层注册方法 + handler 装配」
   * 裁定：due 拉取期全库调和装配承载，批 4 头注「全库调和注册链 = 深化候选」缺口落地）。
   *
   * parseSrsCards(body) ordinal 集 → 缺失 cardId（noteId#ordinal 组合约定 §4.2）以新卡缺省态
   * 注册（repetitions 0 / easeFactor 2.5 / interval 0 / nextDue=todayISOStr / lastGrade null /
   * lastReviewed null / lapses 0——shared/srs.ts SrsCardState 头注「新卡缺省排期 nextDue=今日
   * Anki 语义——零复习历史当日入队」逐字）→ 返回注册数（0 = 零新卡幂等）；有注册 →
   * enqueuePersist（注册 = 写面，落盘纪律同 grade——原子写 tmp+rename + 排队链）；已存在
   * cardId 零触碰（既有进度保全——prune 面 reconcileNote 零交叉：本方法只增不删）。
   *
   * 同步纯内存方法（body 由调用方注入——零文件重读：listAll 内存 body 常驻证据 ipc-handlers
   * srsDueCardView helper 同谱；性能面 O(标记卡数) 而非 O(文件大小)）。加密卡自然排除：调用方
   * 扫描源 = listAll Note 流，加密占位 body=''（note-service encryptedPlaceholder）→
   * parseSrsCards 零围栏 → 零注册（零额外判别代码——AC-06「密文卡不入队」数据面天然闭合，
   * system-design §3.2 设计 1 逐字）。
   *
   * 写权限披露（§4.4 纪律延展登记）：F-1 案 B 双端同源——MCP list_due_cards 同谱同调本方法
   * （tools-read.ts 装配；C94 双端零漂移）；「main 独占写」纪律收敛为「grade 排期写 main 独占
   * （MCP 零 grade 暴露 §4.7 不变）+ 注册调和写双端同谱」——原子写 + 幂等注册（已存在 cardId
   * 零触碰）双防线收敛跨进程写竞态。
   */
  registerCardsFromMark(noteId: string, body: string, todayISOStr: string): number {
    let registered = 0;
    for (const mark of parseSrsCards(body)) {
      const cardId = `${noteId}#${mark.ordinal}`;
      if (this.cards[cardId] !== undefined) continue; // 已存在 cardId 零触碰（既有进度保全）
      this.cards[cardId] = {
        noteId,
        ordinal: mark.ordinal,
        repetitions: 0,
        easeFactor: 2.5,
        interval: 0,
        nextDue: todayISOStr,
        lastGrade: null,
        lastReviewed: null,
        lapses: 0
      };
      registered += 1;
    }
    if (registered > 0) {
      // 注册 = 写面——enqueuePersist 排队落盘（同步方法零 await：fire-and-forget + 静默 catch
      // 不断链纪律同 enqueuePersist 内链；失败下次 due 拉取注册幂等重试天然补偿）
      void this.enqueuePersist().catch(() => undefined);
    }
    return registered;
  }

  /**
   * 写期调和（§4.2 prune 纪律——grade 落盘前 best-effort 执行）：笔记文件在位 → parseSrsCards
   * ordinal 集 → 同笔记 stale entry（ordinal ∉ 集）剔除（标记删除/移动 = 旧卡 prune + 新
   * ordinal 新卡零进度诚实面）；笔记缺失/读取失败 → 零 prune 跳过（宽容——回收站笔记卡片恢复
   * 语义 §4.2：还原笔记卡片恢复天然承载 + 首算窗口期同族）。失败静默不阻断 grade persist。
   */
  private async reconcileNote(noteId: string): Promise<void> {
    let raw: string;
    try {
      raw = await fsp.readFile(this.noteFile(noteId), 'utf8');
    } catch {
      return; // 笔记缺失/不可读 → 零 prune 跳过（降级宽容面——诚实登记 ITERATION-NOTES）
    }
    const live = new Set(parseSrsCards(raw).map((m) => m.ordinal));
    for (const [cardId, state] of Object.entries(this.cards)) {
      if (state.noteId === noteId && !live.has(state.ordinal)) {
        delete this.cards[cardId];
      }
    }
  }

  /** persist 排队（enqueue 链纪律——单次失败不断链保后续写；调用方收自身结果透传错误信封） */
  private enqueuePersist(): Promise<void> {
    const next = this.persistQueue.then(() => this.persist());
    this.persistQueue = next.catch(() => undefined);
    return next;
  }

  /** 原子写落盘（SafeFs tmp+rename——config-store writeConfigText 同族手法；version 恒
   *  SRS_VERSION；目录不存在自动创建 atomicWrite 内置 mkdir recursive） */
  private async persist(): Promise<void> {
    const record: SrsFile = { version: SRS_VERSION, cards: this.cards };
    await this.safeFs.atomicWrite(this.sidecarFile(), JSON.stringify(record, null, 2));
  }

  /** 隔离改名 *.corrupt-<ts> 保留现场（prefs-service/summary-service 同款时间戳格式——不丢弃
   *  不静默删除）；失败静默不阻断（load 已空态降级——best-effort 口径） */
  private async quarantine(file: string): Promise<void> {
    const target = `${file}.corrupt-${new Date().toISOString().replace(/[:.]/g, '-')}`;
    try {
      await fsp.rename(file, target);
    } catch {
      // 隔离失败不阻断（load 空态降级已定——下次读重试隔离）
    }
  }
}
