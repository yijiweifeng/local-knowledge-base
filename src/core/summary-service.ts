/**
 * SummaryService：摘录式摘要缓存服务（0.17.0 批次 1 C92；system-design §5.2 锁定设计）。
 * .kbmeta/summaries/<noteId>.json 侧车缓存——独占写纪律（PrefsService/HistoryService/
 * TemplateService 先例族；main 编排层不直接触碰目录——history-service.ts:16 口径推论同款）。
 * core 纯 Node 零 Electron（架构 §1.3 边界纪律）。
 *
 * 红线（OQ7 复核裁定——OPEN-DECISIONS.md）：摘要数据只落本侧车；禁止向笔记 front-matter
 * 写 summary 键（summary 参与 noteFingerprint → 误推送风暴 + 覆盖思源侧属性——红线级否决）。
 * 手动 meta.summary 为既有只读消费面零回归，本服务对 notes/ 目录零触碰（summary-service.test
 * 「缓存写入零触碰 notes/」字节全等用例钉死）。
 *
 * 三重隔离自动成立（architecture §1.7 .kbmeta 口径推论——零额外代码）：watcher 不监听
 * .kbmeta（vault-watcher 仅 notes/ 与 .trash/——缓存写不触发刷新风暴）；倒排索引不枚举
 * .kbmeta（摘要不进检索）；MCP listAll 走 notes/（不被误读）。
 *
 * mtime 失效链（EARS「笔记 mtime 变化必须失效缓存重算；不得呈陈旧摘要」——§5.2 双保险）：
 * 写侧条目携带 sourceMtimeMs（生成时 stat 为准）；失效侧 ① 主链 = watcher 联动
 * invalidateChanged（main/index.ts KbChanged 转发点同址调用——先失效后转发时序）；
 * ② 兜底 = 读侧比对（note:read 详情路径消费 get() 后比对——编排属 ipc-handlers）。
 *
 * 容错纪律：JSON 解析失败/结构非法 → 隔离改名 *.corrupt-<ts> 保留现场后返回 null
 * （prefs-service.ts:217-219 损坏隔离惯例族——不丢弃）；缓存缺失 → null 不抛错
 * （「不得报错」EARS 同构——首算窗口期常态）。原子写走 SafeFs.atomicWrite（tmp+rename，
 * 中断零半态；零 tmp 残渣——summary-service.test 目录清单用例钉死）。
 */
import { promises as fsp } from 'node:fs';
import { join } from 'node:path';
import {
  META_DIR,
  NOTES_DIR,
  SUMMARIES_DIR,
  SUMMARY_CACHE_VERSION,
  UUID_PATTERN
} from '../shared/constants';
import type { SafeFs } from './safe-fs';

/** 摘要缓存条目（盘上 JSON 结构；text 空串 = 降级标记条目——该笔记无可摘文本，
 *  有效缓存非错误，避免降级笔记每启动重复检测（§5.2 注释锁定）） */
export interface SummaryCacheEntry {
  /** 结构版本恒 SUMMARY_CACHE_VERSION（读侧校验；不符 = 结构非法隔离） */
  version: number;
  noteId: string;
  /** 摘要文本；空串 = 降级标记（渲染层「无文本内容」/ snippet 隐藏数据源） */
  text: string;
  /** 生成时间 ISO 8601 UTC（载荷 generatedAt 供「自动生成」标注悬浮态——§5.3） */
  generatedAt: string;
  /** 源笔记文件 mtime——失效判定基准（毫秒精度保全；读侧比对消费） */
  sourceMtimeMs: number;
}

/** 变更路径 → 笔记 id：notes/<id>.md 主形态（测试钉死面）；裸 <uuid>.md = watcher
 *  notes/ 目录监听的 basename 形态（VaultChangeInfo.files 实态）。其余路径一律 null
 *  no-op——media/、.trash/、.kbmeta/（含「.kbmeta/summaries/」进度标记与失败标记路径）、
 *  根文件（README.md 等非 UUID 裸名）：进度标记误删全缓存即 P0 回归（§5.4 防线）。 */
function noteIdFromChangedPath(rel: string): string | null {
  const normalized = rel.replace(/\\/g, '/');
  const notesPrefix = `${NOTES_DIR}/`;
  if (normalized.startsWith(notesPrefix) && normalized.endsWith('.md')) {
    const id = normalized.slice(notesPrefix.length, -3);
    return id.length > 0 ? id : null;
  }
  if (normalized.endsWith('.md')) {
    const stem = normalized.slice(0, -3);
    // 裸名仅 UUID 形态（真实笔记 id——UUID_PATTERN 单一来源）才视为笔记变更
    return UUID_PATTERN.test(stem) ? stem : null;
  }
  return null;
}

/** 盘上 JSON → 条目结构校验（version 恒量/noteId/text/generatedAt 字符串/sourceMtimeMs
 *  有限数——「JSON 解析失败/结构非法」同待遇隔离面；任一不符 → null） */
function normalizeEntry(parsed: unknown): SummaryCacheEntry | null {
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;
  const record = parsed as Record<string, unknown>;
  if (record['version'] !== SUMMARY_CACHE_VERSION) return null;
  if (typeof record['noteId'] !== 'string') return null;
  if (typeof record['text'] !== 'string') return null;
  if (typeof record['generatedAt'] !== 'string') return null;
  const mtime = record['sourceMtimeMs'];
  if (typeof mtime !== 'number' || !Number.isFinite(mtime)) return null;
  return {
    version: SUMMARY_CACHE_VERSION,
    noteId: record['noteId'],
    text: record['text'],
    generatedAt: record['generatedAt'],
    sourceMtimeMs: mtime
  };
}

/** 摘要缓存服务（.kbmeta/summaries/ 独占写；构造零 IO——目录首写自动创建） */
export class SummaryService {
  constructor(
    private readonly kbRoot: string,
    private readonly safeFs: SafeFs
  ) {}

  private cacheFile(noteId: string): string {
    return join(this.kbRoot, META_DIR, SUMMARIES_DIR, `${noteId}.json`);
  }

  /** 原子写（SafeFs tmp+rename；version 恒 SUMMARY_CACHE_VERSION）；目录不存在自动创建 */
  async set(noteId: string, entry: Omit<SummaryCacheEntry, 'version'>): Promise<void> {
    const record = {
      version: SUMMARY_CACHE_VERSION,
      noteId,
      text: entry.text,
      generatedAt: entry.generatedAt,
      sourceMtimeMs: entry.sourceMtimeMs
    };
    await this.safeFs.atomicWrite(this.cacheFile(noteId), JSON.stringify(record));
  }

  /** 读缓存：命中返回条目（text 空串降级标记同为有效命中）；缺失返回 null 不抛错；
   *  损坏（JSON 解析失败/结构非法）→ 隔离改名 *.corrupt-<ts> 后返回 null（不丢弃） */
  async get(noteId: string): Promise<SummaryCacheEntry | null> {
    const file = this.cacheFile(noteId);
    let raw: string;
    try {
      raw = await fsp.readFile(file, 'utf8');
    } catch {
      return null; // 缺失 → null（首算窗口期常态——渲染层回落链数据面）
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      await this.quarantine(file);
      return null;
    }
    const entry = normalizeEntry(parsed);
    if (entry === null) {
      await this.quarantine(file);
      return null;
    }
    return entry;
  }

  /** 批量读（note:list 载荷合并消费面）：缺失/损坏条目跳过不报错——部分失效不拖垮整批 */
  async getMany(ids: string[]): Promise<Map<string, SummaryCacheEntry>> {
    const map = new Map<string, SummaryCacheEntry>();
    for (const id of ids) {
      const entry = await this.get(id);
      if (entry !== null) map.set(id, entry);
    }
    return map;
  }

  /** watcher 联动失效（主链）：删除 notes/<id>.md 对应缓存文件；best-effort——失败静默
   *  （下次读侧 mtime 比对兜底）。非笔记路径 no-op（进度/失败标记路径零触碰——P0 防线）。 */
  async invalidateChanged(relPaths: string[]): Promise<void> {
    for (const rel of relPaths) {
      const noteId = noteIdFromChangedPath(rel);
      if (noteId === null) continue;
      try {
        await fsp.rm(this.cacheFile(noteId), { force: true });
      } catch {
        // 失败静默纪律（§5.2）：删除失败不阻断转发链——读侧兜底比对天然覆盖
      }
    }
  }

  /** 隔离改名 *.corrupt-<ts> 保留现场（prefs-service.ts:219 同款时间戳格式）；
   *  失败静默不阻断（降级 null——下次读重试隔离） */
  private async quarantine(file: string): Promise<void> {
    const target = `${file}.corrupt-${new Date().toISOString().replace(/[:.]/g, '-')}`;
    try {
      await fsp.rename(file, target);
    } catch {
      // 隔离失败不阻断（get 已返回 null——best-effort 降级口径）
    }
  }
}