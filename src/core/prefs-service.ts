/**
 * PrefsService（0.8.0 C25 置顶与最近）：<kbRoot>/.kbmeta/prefs.json。
 * - 结构 {version, pins[], recent[], tagColors{}}（PREFS_VERSION=2 版本化；写权限归本服务独占；
 *   0.13.0 批次 5-2 C46：v1→v2 读齐迁移 + 立即回写——quarantine 仅真损坏/真未知版本，
 *   v1 读路径必须兼容，误伤 = 用户置顶/最近丢失红线，OQ3/D3）；
 * - 原子写：SafeFs.atomicWrite（tmp + rename，目录自动创建）——与 SiyuanSyncStore.save() 同惯例；
 * - 损坏容错（复刻 sync-store 隔离惯例，用户无感）：JSON 解析失败 / 顶层非对象 / 版本不符 →
 *   现场隔离为 *.corrupt-<时间戳>（失败也不阻断）+ 静默降级空态；缺失 → 空态；
 *   其余 IO 错误（占用/权限）向上抛 → IPC 信封 → 渲染层静默 catch（不打扰主流程）；
 * - 剪枝口径：recent 中 id 对应 notes/<id>.md 不存在即剔除（入回收站/被删均剪枝；
 *   还原后不再自动回最近——重新打开即回来）；读（get）与写（togglePin/recordRecent 落盘前）都剪枝；
 *   pins 不剪枝（笔记入回收站后还原可恢复置顶，UNCLEAR-2 裁定）；
 * - 串行化：进程内 promise 链包裹读改写，防双击/连击竞态；
 * - 纯 Node 实现，不依赖 electron（ipc-contract 显式断言钉死）；SafeFs 可注入以便测试。
 */
import { readFile, rename, stat } from 'node:fs/promises';
import { join } from 'node:path';
import {
  META_DIR,
  NOTES_DIR,
  NOTE_FILE_EXT,
  PREFS_FILE_NAME,
  PREFS_VERSION,
  QUERY_HISTORY_MAX,
  RECENT_MAX,
  TAG_COLOR_KEYS,
  UUID_PATTERN
} from '../shared/constants';
import { pushQuery, removeQuery } from '../shared/query-history';
import type { DbSubView, ListViewMode, PrefsData, SmartFolder } from '../shared/types';
import { SafeFs, ValidationError } from './safe-fs';

/** 空态数据（缺失/损坏降级共用） */
function emptyPrefs(): PrefsData {
  return {
    version: PREFS_VERSION,
    pins: [],
    recent: [],
    tagColors: {},
    noteColors: {},
    queries: [],
    lastBackupAt: null,
    locks: [],
    mediaPositions: {}, // iter50-post5：媒体播放位置记忆（v2 只增不 bump——字段补齐）
    mediaVolume: 1, // iter50-post5：上次媒体音量（默认 1=现状零回归）
    smartFolders: [] // expert-team-25 it3：智能文件夹（字段只增不 bump——C46/C55 先例族）
  };
}

/** lastBackupAt 字段级 normalize（0.14.0 批次 3 C58，D3）：非字符串值（含意外形态）回落 null
 *  （宽松口径——时间串格式不校验，展示层格式化容错；backupReminderText 解析失败静默防御同款） */
function normalizeLastBackupAt(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

/** 字段级 normalize（config normalizeConfig 惯例同款）：tagColors 逐键校验——
 *  键为非空字符串原样保留（陈旧标签色项不剪枝——标签回归即恢复颜色，克制）；
 *  值 ∉ TAG_COLOR_KEYS → 剔除该键（回落无色）；非对象/缺失 → 空 {} */
function normalizeTagColors(value: unknown): Record<string, string> {
  if (!isPlainObject(value)) return {};
  const result: Record<string, string> = {};
  for (const [key, val] of Object.entries(value)) {
    if (key.length === 0) continue;
    if (typeof val === 'string' && (TAG_COLOR_KEYS as readonly string[]).includes(val)) {
      result[key] = val;
    }
  }
  return result;
}

/** noteColors 字段级 normalize（0.35.0 expert-team-25 it5）：normalizeTagColors 镜像——
 *  键 = 笔记 id（非空字符串原样保留；陈旧笔记色项不剪枝——笔记回归即恢复颜色，克制）；
 *  值 ∉ TAG_COLOR_KEYS → 剔除该键（回落无色）；非对象/缺失 → 空 {} */
function normalizeNoteColors(value: unknown): Record<string, string> {
  if (!isPlainObject(value)) return {};
  const result: Record<string, string> = {};
  for (const [key, val] of Object.entries(value)) {
    if (key.length === 0) continue;
    if (typeof val === 'string' && (TAG_COLOR_KEYS as readonly string[]).includes(val)) {
      result[key] = val;
    }
  }
  return result;
}

/** queries 字段级 normalize（0.13.0 批次 5-2 C47）：pushQuery 同口径——trim 空项剔除、
 *  大小写敏感去重（首见保留）、上限 QUERY_HISTORY_MAX 截断；非数组/缺失 → 空 [] */
function normalizeQueries(value: unknown): string[] {
  const items = toStringArray(value);
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of items) {
    const trimmed = item.trim();
    if (trimmed.length === 0 || seen.has(trimmed)) continue;
    seen.add(trimmed);
    result.push(trimmed);
    if (result.length >= QUERY_HISTORY_MAX) break;
  }
  return result;
}

/** mediaPositions 字段级 normalize（iter50-post5）：键为非空字符串、值为有限非负数才收
 *  （脏数据剔除——负值/NaN/非数值键值对不收；陈旧 key 无害保留不剪枝，locks 同口径克制）；
 *  非对象/缺失 → 空 {}（v2 文件缺字段补默认天然达成） */
function normalizeMediaPositions(value: unknown): Record<string, number> {
  if (!isPlainObject(value)) return {};
  const result: Record<string, number> = {};
  for (const [key, val] of Object.entries(value)) {
    if (key.length === 0) continue;
    if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
      result[key] = val;
    }
  }
  return result;
}

/** mediaVolume 字段级 normalize（iter50-post5）：[0,1] 有限数原样收；其余（含缺失/非数值/越界）
 *  回落默认 1（默认音量=现状零回归；老 prefs 无新键回落现状的字段级达成） */
function normalizeMediaVolume(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1 ? value : 1;
}

// ---- 视图态 viewState 字段级 normalize（0.18.0 批 2 C85/C84，batch2 设计 §1.2；PREFS_VERSION 2→3；
//      0.20.0 批 4 C99 split 子键扩展——批 4 system-design §2.4 键设计锁定；PREFS_VERSION 3→4）----

/** 视图态默认值（零键增量惯例：键缺失 = list/table 现状零回归——C46 tagColors 先例口径） */
/** 智能文件夹项 normalize（expert-team-25 it3——字段只增不 bump C46/C47/C55/iter50-post5
 *  先例族宽松口径：非数组回落 []；项形态非法（id/name trim 空）剔除；name trim；type 域外
 *  →null；tag 非字符串/空串→null；query 非字符串→''（静默回落非报错中断——normalizeTagColors
 *  同族纪律）；读取侧保序零重排（MRU 序心智——写入侧顶插） */
function normalizeSmartFolders(value: unknown): SmartFolder[] {
  if (!Array.isArray(value)) return [];
  const folders: SmartFolder[] = [];
  for (const item of value) {
    if (!isPlainObject(item)) continue;
    const id = typeof item['id'] === 'string' ? item['id'] : '';
    const name = typeof item['name'] === 'string' ? item['name'].trim() : '';
    if (id.length === 0 || name.length === 0) continue;
    const type = item['type'];
    const tag = item['tag'];
    const query = item['query'];
    folders.push({
      id,
      name,
      type: type === 'note' || type === 'link' || type === 'video' || type === 'music' ? type : null,
      tag: typeof tag === 'string' && tag.length > 0 ? tag : null,
      query: typeof query === 'string' ? query : ''
    });
  }
  return folders;
}

const DEFAULT_VIEW_MODE: ListViewMode = 'list';
const DEFAULT_DB_SUB_VIEW: DbSubView = 'table';

/** split 规范化值形态（0.20.0 批 4 C99——§2.4 键设计规范化面：盘上/载荷面可选字段经 normalize
 *  后必填形态；renderer/lib/tab-state.ts TabSplitState 同构副本——渲染层不得反向 import core） */
interface SplitLayout {
  enabled: boolean;
  ratio: number;
}

/** split ratio 界值（§2.3 分隔条拖拽 0.2-0.8 clamp + §2.4 缺省/非法 0.5——键设计锁定） */
const SPLIT_RATIO_MIN = 0.2;
const SPLIT_RATIO_MAX = 0.8;
const SPLIT_RATIO_DEFAULT = 0.5;

/** ratio 有限数钳制 [0.2, 0.8]（越界钳制非拒绝——§2.3 分隔条拖拽界） */
function clampSplitRatio(ratio: number): number {
  return Math.min(SPLIT_RATIO_MAX, Math.max(SPLIT_RATIO_MIN, ratio));
}

/** split 盘读面 normalize（0.20.0 批 4 C99——§2.4 ②「version===4 字段级 normalize：split 键在
 *  则读齐」；v3 迁移分支同款）：enabled 非布尔回落 false / ratio 非有限数回落 0.5 / 有限数
 *  clamp [0.2,0.8]——C46 宽容口径静默回落非 ValidationError 中断（normalize 族头注 L48-102
 *  同构）；非对象输入 → 全回落默认（mediaPositions 同款防御）。零键增量惯例：split 键缺失
 *  时调用方（normalizeViewState）不触本函数——getData 读齐回落默认面。 */
function normalizeSplitFromDisk(value: unknown): SplitLayout {
  if (!isPlainObject(value)) return { enabled: false, ratio: SPLIT_RATIO_DEFAULT };
  const enabled = value['enabled'];
  const ratio = value['ratio'];
  return {
    enabled: typeof enabled === 'boolean' ? enabled : false,
    ratio: typeof ratio === 'number' && Number.isFinite(ratio) ? clampSplitRatio(ratio) : SPLIT_RATIO_DEFAULT
  };
}

/** split 写合并面 normalize（setViewState split 子载荷——部分合并语义：提供字段规范化写入 /
 *  省略字段保持现值（viewMode 同频道 provided 判定先例同构 §2.4）；提供非法值回落默认非保持
 *  （非有限 ratio → 0.5 / 非布尔 enabled → false——C46 宽容口径测试契约面）；current 缺省 =
 *  默认面 {false, 0.5}；非对象输入 → 保持现值/默认（无可用字段——setMediaState 宽松同款）。
 *  current 入参容 PrefsData 盘形可选字段（内存不变式下恒为规范化全字段形态——防御性宽容）。 */
function normalizeSplitPatch(
  patch: { enabled?: boolean; ratio?: number } | undefined,
  current: { enabled?: boolean; ratio?: number } | undefined
): SplitLayout {
  const curRatio =
    current !== undefined && typeof current.ratio === 'number' && Number.isFinite(current.ratio) ? current.ratio : undefined;
  const base: SplitLayout = {
    enabled: current !== undefined && current.enabled === true,
    ratio: curRatio !== undefined ? clampSplitRatio(curRatio) : SPLIT_RATIO_DEFAULT
  };
  if (!isPlainObject(patch)) return { ...base }; // split 子载荷非对象：无可用字段 → 保持现值/默认
  const enabled = patch.enabled;
  const ratio = patch.ratio;
  return {
    enabled: enabled === undefined ? base.enabled : typeof enabled === 'boolean' ? enabled : false,
    ratio:
      ratio === undefined
        ? base.ratio
        : typeof ratio === 'number' && Number.isFinite(ratio)
          ? clampSplitRatio(ratio)
          : SPLIT_RATIO_DEFAULT
  };
}

/** viewMode 字段级 normalize：∉ {list,calendar,database,weekly,review,graph} → 回落 list（宽松静默——零
 *  VALIDATION 面，setMediaState 同款纪律；写路径「回落默认 vs 保持现值」两读在现值=默认下观测等价
 *  test-plan §7.2-5）。0.21.0 expert-team-21 iter-2 F-2 修复（system-design §2.5）：值域三→五值
 *  （'weekly'/'review' 同入——与 shared/types.ts:189 ListViewMode 类型域对齐，normalize 校验收敛
 *  类型域单一来源语义）；越界值仍回落 DEFAULT_VIEW_MODE='list' 宽容口径不变；PREFS_VERSION=4 零
 *  bump（值域放宽 = 读侧 normalize 松弛非结构增量——batch4-contract-guards 三理由钉零触碰面）；
 *  iter-3 review 值已同谱落地，零再触此面（同函数域串行纪律）；expert-team-25 it1（v0.31.0）
 *  值域五→六（'graph' 同入——types.ts:189 类型域单一来源语义对齐；PREFS_VERSION 零 bump 同族）。 */
function normalizeViewMode(value: unknown): ListViewMode {
  return value === 'list' || value === 'calendar' || value === 'database' || value === 'weekly' || value === 'review' || value === 'graph' ? value : DEFAULT_VIEW_MODE;
}

/** dbSubView 字段级 normalize：∉ {table,board} → 回落 table（C84 表格/看板子视图缺省表格 §2.1） */
function normalizeDbSubView(value: unknown): DbSubView {
  return value === 'table' || value === 'board' ? value : DEFAULT_DB_SUB_VIEW;
}

/** viewState 字段级 normalize（读齐）：非对象/缺失 → 默认 {list,table}；对象 → 逐字段 normalize
 *  （v2 文件缺 viewState 键 → normalizeViewState(undefined) = 默认，零键增量语义天然达成）。
 *  split 子键（0.20.0 批 4 C99）：键在 → normalizeSplitFromDisk 读齐（v3 迁移/v4 路径同款）；
 *  键缺 → 零键增量不补（getData 读齐回落默认 {false,0.5}——§2.4 ③「v3 文件迁移零主动补写」
 *  惯例同款；首次 setViewState({split}) 写即自然落盘） */
function normalizeViewState(value: unknown): { viewMode: ListViewMode; dbSubView: DbSubView; split?: SplitLayout } {
  if (!isPlainObject(value)) {
    return { viewMode: DEFAULT_VIEW_MODE, dbSubView: DEFAULT_DB_SUB_VIEW };
  }
  const result: { viewMode: ListViewMode; dbSubView: DbSubView; split?: SplitLayout } = {
    viewMode: normalizeViewMode(value['viewMode']),
    dbSubView: normalizeDbSubView(value['dbSubView'])
  };
  if (value['split'] !== undefined) {
    result.split = normalizeSplitFromDisk(value['split']);
  }
  return result;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** 字符串数组防御性提取（仅收非空字符串项；非数组返回空） */
function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is string => typeof v === 'string' && v.length > 0);
}

/** id 校验：非 UUID 形态抛 ValidationError（IPC 信封 VALIDATION 码） */
function assertValidId(id: string): void {
  if (typeof id !== 'string' || !UUID_PATTERN.test(id)) {
    throw new ValidationError(`笔记 id 非法（须为 UUID 形态）：${String(id)}`);
  }
}

export class PrefsService {
  private readonly filePath: string;
  private readonly notesDir: string;
  private readonly fs: SafeFs;
  private data: PrefsData = emptyPrefs();
  /** 串行化 promise 链：读改写排队执行（链尾恒 resolve，单次失败不断后续） */
  private queue: Promise<unknown> = Promise.resolve();

  constructor(kbRoot: string, opts?: { fs?: SafeFs }) {
    this.filePath = join(kbRoot, META_DIR, PREFS_FILE_NAME);
    this.notesDir = join(kbRoot, NOTES_DIR);
    this.fs = opts?.fs ?? new SafeFs();
  }

  /**
   * 加载判定链（0.13.0 批次 5-2 C46，D3 定夺；0.18.0 批 2 C85 扩展 v2 迁移分支；0.20.0 批 4 C99
   * 扩展 v3 迁移分支）：缺失 → 空态；JSON 解析失败/顶层非对象 → 隔离 *.corrupt-<时间戳> + 空态
   * （不变）；version===1 → 迁移分支：pins/recent 经既有 toStringArray 原样读入、tagColors 回落 {}、
   * 内存置当前版本 → 立即 save() 回写（best-effort：回写失败不阻断——内存已升级，下次写操作自然落盘）；
   * version===2 → 迁移分支（0.18.0 批 2 C85，batch2 设计 §1.2）：既有字段 normalize 照旧读齐 +
   * viewState 键不主动补写（零键增量惯例——键缺失 = 默认 list/table 天然成立）+ version 回写 3 +
   * 回写失败非阻塞；version===3 → 迁移分支（0.20.0 批 4 C99，批 4 system-design §2.4 迁移四件套）：
   * 既有字段 normalize 照旧读齐 + viewState.split 子键零主动补写（键缺失 = 默认 false/0.5 天然成立，
   * getData 读齐回落）+ version 回写 4 + 回写失败非阻塞；version===PREFS_VERSION（4）→ 字段级
   * normalize（含 viewState 键在则读齐——split 子键在则 normalizeSplitFromDisk）；其余版本
   * （0/99/5/缺失）→ 隔离 + 空态（不变）。
   * 其余 IO 错误（占用/权限）向上抛（不猜测内容，sync-store 同款分层）。
   * quarantine 红线：迁移分支（v1/v2/v3）必须先于版本等值判定——v1/v2/v3 文件零 *.corrupt-* 产生
   * （OQ3 用户置顶/最近/视图态丢失红线族）。降级面诚实登记：v0.17.0（PREFS_VERSION=2）读 v4 文件
   * → version!==2 → 隔离 + 空档；v0.19.0（PREFS_VERSION=3）读 v4 文件 → version!==3 → 隔离 + 空档
   * （批 2 先例同族已接受口径——备份白名单已含 prefs.json 可恢复 + CHANGELOG 登记）。
   */
  async load(): Promise<void> {
    let text: string | null = null;
    try {
      text = await readFile(this.filePath, 'utf8');
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err;
      text = null;
    }
    if (text === null) {
      this.data = emptyPrefs();
      return;
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
    if (!isPlainObject(parsed)) {
      await this.quarantine();
      this.data = emptyPrefs();
      return;
    }
    if (parsed['version'] === 1) {
      // v1 → 当前版本迁移分支（0.18.0 批 2 C85 扩展至 v3 形状直达读齐；0.20.0 批 4 C99 承先例
      // 扩展至 v4 形状直达读齐——version 回写 PREFS_VERSION 常量面；先于版本等值判定——quarantine
      // 不得误伤 v1 读路径，OQ3 红线）。viewState 键不主动补写（零键增量惯例同 v2 分支——getData
      // 读齐回落默认 list/table），既有字段读齐照旧。
      this.data = {
        version: PREFS_VERSION,
        pins: toStringArray(parsed['pins']),
        recent: toStringArray(parsed['recent']),
        tagColors: {},
        noteColors: {}, // 0.35.0 expert-team-25 it5：v1 迁移回落默认 {}（字段只增不 bump）
        queries: [], // T05 queries 同版本追加：v1 迁移回落默认 []
        lastBackupAt: null, // 0.14.0 批次 3 C58：v1 迁移回落默认 null（迁移语义零改动——字段补齐）
        locks: [], // 0.14.0 批次 3 C55：v1 迁移回落默认 []（同上——字段补齐）
        mediaPositions: {}, // iter50-post5：v1 迁移回落默认 {}（同上——字段补齐）
        mediaVolume: 1, // iter50-post5：v1 迁移回落默认 1（同上——字段补齐）
        smartFolders: [] // it3 字段补齐（字段只增不 bump——v1 迁移同族）
      };
      // 立即回写当前版本（原地升级，不留备份副本）；best-effort：失败不阻断，下次写操作自然落盘
      try {
        await this.save();
      } catch {
        // 静默：内存已升级，功能不受影响
      }
      return;
    }
    if (parsed['version'] === 2) {
      // v2 → 当前版本迁移分支（0.18.0 批 2 C85，batch2 设计 §1.2 + PREFS_VERSION 2→3 bump；
      // 0.20.0 批 4 C99 承先例扩展至 v4 形状直达读齐——version 回写 PREFS_VERSION 常量面）：读齐
      // （既有字段 normalize 照旧——零损）+ viewState 键不主动补写（零键增量惯例优先——键缺失 =
      // 默认 list/table 天然成立；首次 setViewState 写即自然落盘）+ version 字段回写当前版本 +
      // 写回失败非阻塞（下次写操作自然落盘——C46 v1→v2 先例族）。quarantine 红线：迁移分支先于
      // 版本等值判定——v2 文件零 *.corrupt-* 产生（OQ3 用户数据丢失红线族）。
      this.data = {
        version: PREFS_VERSION,
        pins: toStringArray(parsed['pins']),
        recent: toStringArray(parsed['recent']),
        tagColors: normalizeTagColors(parsed['tagColors']),
        noteColors: normalizeNoteColors(parsed['noteColors']),
        queries: normalizeQueries(parsed['queries']),
        lastBackupAt: normalizeLastBackupAt(parsed['lastBackupAt']),
        locks: toStringArray(parsed['locks']),
        mediaPositions: normalizeMediaPositions(parsed['mediaPositions']),
        mediaVolume: normalizeMediaVolume(parsed['mediaVolume']),
        smartFolders: [], // it3 字段补齐（字段只增不 bump——v2 迁移同族）
        // viewState 不主动补写：零键增量惯例（键缺失 = 默认读齐，getData 回落——首次 setViewState 落盘）
      };
      // 回写 version=当前版本（原地升级，不留备份副本——批 4 C99 承 PREFS_VERSION 常量面 = 4）；
      // best-effort：失败不阻断，下次写操作自然落盘
      try {
        await this.save();
      } catch {
        // 静默：内存已当前版本，功能不受影响
      }
      return;
    }
    if (parsed['version'] === 3) {
      // v3 → v4 迁移分支（0.20.0 批 4 C99，批 4 system-design §2.4 迁移四件套 + PREFS_VERSION
      // 3→4 bump）：读齐（既有字段 normalize 照旧——零损）+ viewState.split 子键零主动补写（零键
      // 增量惯例——键缺失 = 默认 false/0.5 天然成立，getData 读齐回落；首次 setViewState({split})
      // 写即自然落盘——「v2 文件读齐迁移不主动补写 viewState 键」types.ts 先例口径同款）+ version
      // 回写 4（best-effort：回写失败非阻塞——下次写操作自然落盘，C46 v1→v2 / 批 2 v2→v3 先例族）。
      // quarantine 红线：迁移分支先于版本等值判定——v3 文件零 *.corrupt-* 产生（OQ3 用户数据丢失
      // 红线族）。
      this.data = {
        version: PREFS_VERSION,
        pins: toStringArray(parsed['pins']),
        recent: toStringArray(parsed['recent']),
        tagColors: normalizeTagColors(parsed['tagColors']),
        noteColors: normalizeNoteColors(parsed['noteColors']),
        queries: normalizeQueries(parsed['queries']),
        lastBackupAt: normalizeLastBackupAt(parsed['lastBackupAt']),
        locks: toStringArray(parsed['locks']),
        mediaPositions: normalizeMediaPositions(parsed['mediaPositions']),
        mediaVolume: normalizeMediaVolume(parsed['mediaVolume']),
        viewState: parsed['viewState'] === undefined ? undefined : normalizeViewState(parsed['viewState']),
        smartFolders: [] // it3 字段补齐（字段只增不 bump——v3 迁移同族）
      };
      // 回写 version=4（原地升级，不留备份副本）；best-effort：失败不阻断，下次写操作自然落盘
      try {
        await this.save();
      } catch {
        // 静默：内存已 v4，功能不受影响
      }
      return;
    }
    if (parsed['version'] !== PREFS_VERSION) {
      await this.quarantine();
      this.data = emptyPrefs();
      return;
    }
    this.data = {
      version: PREFS_VERSION,
      pins: toStringArray(parsed['pins']),
      recent: toStringArray(parsed['recent']),
      tagColors: normalizeTagColors(parsed['tagColors']),
      noteColors: normalizeNoteColors(parsed['noteColors']),
      // queries 字段级 normalize（0.13.0 批次 5-2 C47）：pushQuery 同口径（trim/去重/截断）
      //（v2 文件缺字段补默认 []——toStringArray 非数组返回空天然达成）
      queries: normalizeQueries(parsed['queries']),
      // lastBackupAt 字段级 normalize（0.14.0 批次 3 C58）：非字符串回落 null
      //（v2 文件缺字段补默认 null——undefined 非字符串天然达成）
      lastBackupAt: normalizeLastBackupAt(parsed['lastBackupAt']),
      // locks 字段级 normalize（0.14.0 批次 3 C55）：toStringArray 同款（非字符串项剔除 +
      // 空串剔除）；陈旧 id 无害保留不剪枝（剪枝需删除路径挂钩收益低——口径单测钉死）；
      //（v2 文件缺字段补默认 []——toStringArray 非数组返回空天然达成）
      locks: toStringArray(parsed['locks']),
      // mediaPositions/mediaVolume 字段级 normalize（iter50-post5 媒体播放增强）：
      // 键值合法性校验剔脏 + 非有限非负回落默认（老 v2 文件缺新键 → {} / 1 = 回落现状零回归）
      mediaPositions: normalizeMediaPositions(parsed['mediaPositions']),
      mediaVolume: normalizeMediaVolume(parsed['mediaVolume']),
      // viewState 字段级 normalize（0.18.0 批 2 C85/C84；0.20.0 批 4 C99 split 子键读齐）：键在
      //（前次 setViewState 落盘）→ 读齐（split 键在 → normalizeSplitFromDisk / 键缺 → 零键增量
      // getData 读齐回落）；键缺（老文件/迁移后未设视图态）→ undefined（getData 读齐回落默认 +
      // save 零键增量不主动补写）
      viewState: parsed['viewState'] === undefined ? undefined : normalizeViewState(parsed['viewState']),
      // smartFolders 字段级 normalize（expert-team-25 it3——字段只增不 bump 先例族：
      // 老 v4 文件缺新键 → 非数组回落 [] = 现状零回归）
      smartFolders: normalizeSmartFolders(parsed['smartFolders'])
    };
  }

  /** 把损坏/版本不符的文件移到 *.corrupt-<时间戳>（保留现场）；失败返回 null（不阻断降级） */
  private async quarantine(): Promise<string | null> {
    const target = `${this.filePath}.corrupt-${new Date().toISOString().replace(/[:.]/g, '-')}`;
    try {
      await rename(this.filePath, target);
      return target;
    } catch {
      return null;
    }
  }

  /** 内存快照副本（不剪枝；选择器返回值引用稳定口径由调用方 set 时整体替换保证）；
   *  viewState 零键增量读齐——键缺失（迁移分支不主动补写）时回落默认 {list,table}，
   *  消费面恒得defined 视图态（C85 viewMode/dbSubView 读取零缺失防御）。
   *  split 子键读齐（0.20.0 批 4 C99——§2.4 ③ 零键增量惯例消费面）：viewState 键在而 split
   *  键缺 → 物化回落默认 {false,0.5}（v3 迁移文件零主动补写同族——消费面 split 读取零缺失
   *  防御；normalizeSplitPatch(undefined, …) = 保持现值/默认单一口径，返回新对象引用隔离）；
   *  viewState 整键缺回落面零 split 键（钉面 toEqual 形状零漂移——{viewMode,dbSubView} 现值） */
  getData(): PrefsData {
    return { version: this.data.version, pins: [...this.data.pins], recent: [...this.data.recent], tagColors: { ...this.data.tagColors }, noteColors: { ...this.data.noteColors }, queries: [...this.data.queries], lastBackupAt: this.data.lastBackupAt, locks: [...this.data.locks], mediaPositions: { ...this.data.mediaPositions }, mediaVolume: this.data.mediaVolume, smartFolders: [...this.data.smartFolders], viewState: this.data.viewState === undefined ? { viewMode: DEFAULT_VIEW_MODE, dbSubView: DEFAULT_DB_SUB_VIEW } : { ...this.data.viewState, split: normalizeSplitPatch(undefined, this.data.viewState.split) } };
  }

  /**
   * 获取（recent 剪枝后返回副本）：剪枝结果同步回内存（读操作不落盘——
   * 剪枝跟随写操作或下次 load 自然生效）。
   */
  async get(): Promise<PrefsData> {
    return this.enqueue(async () => {
      this.data = { ...this.data, recent: await this.pruneRecent(this.data.recent) };
      return this.getData();
    });
  }

  /** 切换置顶：UUID 校验 → 增删 → recent 剪枝 → 串行化落盘 → 返回更新数据 */
  async togglePin(id: string): Promise<PrefsData> {
    assertValidId(id);
    return this.enqueue(async () => {
      const pins = this.data.pins.includes(id)
        ? this.data.pins.filter((p) => p !== id)
        : [...this.data.pins, id];
      this.data = { ...this.data, pins, recent: await this.pruneRecent(this.data.recent) };
      await this.save();
      return this.getData();
    });
  }

  /** 记录最近：UUID 校验 → MRU 去重前置 → 截断 RECENT_MAX → 剪枝 → 落盘 → 返回更新数据 */
  async recordRecent(id: string): Promise<PrefsData> {
    assertValidId(id);
    return this.enqueue(async () => {
      const merged = [id, ...this.data.recent.filter((r) => r !== id)].slice(0, RECENT_MAX);
      this.data = { ...this.data, recent: await this.pruneRecent(merged) };
      await this.save();
      return this.getData();
    });
  }

  /**
   * 设置标签颜色（0.13.0 批次 5-2 C46）：tag trim 后空 → ValidationError「标签不能为空」；
   * colorKey null/空串 → 删除该键（清除无色）；非空且 ∉ TAG_COLOR_KEYS → ValidationError
   * 「无效的颜色键」；enqueue 串行化 + 原子写既有纪律 → 返回 PrefsData 全量（togglePin 同构）。
   * 笔记 .md / 思源指纹 / 同步记录零触碰（颜色仅存本地 prefs）。
   */
  async setTagColor(tag: string, colorKey: string | null): Promise<PrefsData> {
    const name = typeof tag === 'string' ? tag.trim() : '';
    if (name.length === 0) {
      throw new ValidationError('标签不能为空');
    }
    if (colorKey !== null && colorKey !== '') {
      if (!(TAG_COLOR_KEYS as readonly string[]).includes(colorKey)) {
        throw new ValidationError('无效的颜色键');
      }
    }
    return this.enqueue(async () => {
      const next: Record<string, string> = { ...this.data.tagColors };
      if (colorKey === null || colorKey === '') {
        delete next[name];
      } else {
        next[name] = colorKey;
      }
      this.data = { ...this.data, tagColors: next };
      await this.save();
      return this.getData();
    });
  }

  /**
   * 设置笔记颜色（0.35.0 expert-team-25 it5）：setTagColor 镜像——id trim 后空 → ValidationError
   * 「笔记 id 不能为空」；color null/空串 → 删除该键（清除无色）；非空且 ∉ TAG_COLOR_KEYS →
   * ValidationError「无效的颜色键」；enqueue 串行化 + 原子写既有纪律 → 返回 PrefsData 全量。
   * 笔记 .md / 思源指纹 / 同步记录零触碰（颜色仅存本地 prefs）。
   */
  async setNoteColor(id: string, color: string | null): Promise<PrefsData> {
    const noteId = typeof id === 'string' ? id.trim() : '';
    if (noteId.length === 0) {
      throw new ValidationError('笔记 id 不能为空');
    }
    if (color !== null && color !== '') {
      if (!(TAG_COLOR_KEYS as readonly string[]).includes(color)) {
        throw new ValidationError('无效的颜色键');
      }
    }
    return this.enqueue(async () => {
      const next: Record<string, string> = { ...this.data.noteColors };
      if (color === null || color === '') {
        delete next[noteId];
      } else {
        next[noteId] = color;
      }
      this.data = { ...this.data, noteColors: next };
      await this.save();
      return this.getData();
    });
  }

  /**
   * 记录搜索词 / 清除历史（0.13.0 批次 5-2 C47，设计 1.8.1）：
   * clear=true → queries 置空落盘（「清除记录」一频道两态，UNCLEAR-14）；
   * 否则 q trim 空 → 原样返回不落盘（空查询不写入）；非空 → pushQuery（trim/去重/置顶/
   * 截断 QUERY_HISTORY_MAX 单一口径）→ enqueue 串行 + save → getData()。
   */
  async recordQuery(q: string, clear = false): Promise<PrefsData> {
    if (clear) {
      return this.enqueue(async () => {
        this.data = { ...this.data, queries: [] };
        await this.save();
        return this.getData();
      });
    }
    const trimmed = typeof q === 'string' ? q.trim() : '';
    if (trimmed.length === 0) {
      return this.getData(); // 空查询不写入（原样返回，不落盘不入队）
    }
    return this.enqueue(async () => {
      this.data = { ...this.data, queries: pushQuery(this.data.queries, trimmed) };
      await this.save();
      return this.getData();
    });
  }

  /**
   * 设置最近备份时间（0.14.0 批次 3 C58，D3）：备份成功终态 best-effort 记录入口——
   * core 服务间直调场景（BackupService 注入 prefs），零新增 IPC 频道；无校验（宽松写入——
   * best-effort 语义，展示层格式化容错）；enqueue 串行 + 原子写既有纪律 → 返回 PrefsData 全量。
   * null 允许（语义保留位——当前仅成功终态写 ISO 串；调用方失败不记录即不调用本方法）。
   */
  async setLastBackupAt(iso: string | null): Promise<PrefsData> {
    return this.enqueue(async () => {
      this.data = { ...this.data, lastBackupAt: iso };
      await this.save();
      return this.getData();
    });
  }

  /**
   * 锁定/解锁笔记（0.14.0 批次 3 C55，设计 1.7.1）：id UUID 形态校验（ValidationError 中文——
   * togglePin 先例同款）；locked=true 且不在列 → push / false 且在列 → 剔除；幂等（重复锁定/
   * 解锁 no-op 仍落盘一致）；enqueue 串行 + 原子写既有纪律 → 返回 PrefsData 全量（setTagColor 同构）。
   * 锁定态仅存本地 prefs——笔记 .md / front-matter / noteFingerprint / 同步记录零触碰（思源零破坏红线）。
   */
  async setLock(id: string, locked: boolean): Promise<PrefsData> {
    assertValidId(id);
    return this.enqueue(async () => {
      const locks = this.data.locks.includes(id)
        ? (locked ? this.data.locks : this.data.locks.filter((l) => l !== id))
        : (locked ? [...this.data.locks, id] : this.data.locks);
      this.data = { ...this.data, locks };
      await this.save();
      return this.getData();
    });
  }

  /**
   * 设置媒体播放状态（iter50-post5 媒体播放增强，受控例外唯一新频道 prefs:setMediaState 的服务端入口）：
   * 部分合并语义——positions 提供 → 整体替换 mediaPositions；volume 提供且为 [0,1] 有限数 →
   * 置 mediaVolume（越界/非数值静默忽略该字段，宽松写入与 setLastBackupAt 同口径）；两者皆缺 →
   * 原样返回不落盘（空写入零 IO——removeQuery trim 空同款防御）。enqueue 串行 + 原子写既有纪律 →
   * 返回 PrefsData 全量（setLock/setTagColor 同构）。媒体状态仅存本地 prefs——笔记 .md/指纹/同步记录零触碰。
   */
  async setMediaState(patch: { positions?: Record<string, number>; volume?: number }): Promise<PrefsData> {
    const positions = patch.positions !== undefined ? normalizeMediaPositions(patch.positions) : null;
    const volume =
      typeof patch.volume === 'number' && Number.isFinite(patch.volume) && patch.volume >= 0 && patch.volume <= 1
        ? patch.volume
        : null;
    if (positions === null && volume === null) {
      return this.getData(); // 两字段皆缺/皆非法：原样返回不落盘（零 IO）
    }
    return this.enqueue(async () => {
      this.data = {
        ...this.data,
        ...(positions !== null ? { mediaPositions: positions } : {}),
        ...(volume !== null ? { mediaVolume: volume } : {})
      };
      await this.save();
      return this.getData();
    });
  }

  /**
   * 设置视图态（0.18.0 批 2 C85/C84，batch2 设计 §1.2；批 2 唯一新增频道 prefs:setViewState 的
   * 服务端入口；0.20.0 批 4 C99 split 子载荷扩展——批 4 system-design §2.4「setViewState 频道
   * 扩展（零新频道）」spec §5 L101「分屏布局（字段级 normalize）」原文兑现）：部分合并语义——
   * viewMode 提供 → normalizeViewMode 写入 / dbSubView 提供 → normalizeDbSubView 写入 / split
   * 提供 → normalizeSplitPatch 写入（enabled 非布尔回落 false / ratio 非有限数回落 0.5、有限数
   * clamp [0.2,0.8]——§2.3 分隔条拖拽界）；省略字段保持现值（PrefsSetMediaStatePayload 先例——
   * 「省略 = 保持」）；三字段皆缺 → 原样返回不落盘（空写入零 IO——setMediaState 皆缺同款防御）。
   * 非法值字段级回落默认（list/table + split false/0.5，宽松静默零 VALIDATION 面——setMediaState
   * 同款纪律；「回落 vs 保持现值」两读在现值=默认下观测等价 test-plan §7.2-5）。split 零键增量：
   * 省略且无现值 → 不写键（getData 读齐回落默认——§2.4 ③ 惯例）。enqueue 串行 + 原子写既有
   * 纪律 → 返回 PrefsData 全量（setLock/setTagColor 同构）。视图态仅存本地 prefs——笔记 .md/
   * 指纹/同步记录零触碰；浏览月份/选中日期为组件本地瞬态不落盘（uiux §5.4 纯 UI 瞬态档——
   * 本方法不涉）。
   */
  async setViewState(patch: { viewMode?: ListViewMode; dbSubView?: DbSubView; split?: { enabled?: boolean; ratio?: number } }): Promise<PrefsData> {
    const viewModeProvided = patch.viewMode !== undefined;
    const dbSubViewProvided = patch.dbSubView !== undefined;
    const splitProvided = patch.split !== undefined;
    if (!viewModeProvided && !dbSubViewProvided && !splitProvided) {
      return this.getData(); // 三字段皆缺：原样返回不落盘（零 IO——setMediaState 皆缺同款防御）
    }
    return this.enqueue(async () => {
      const current: { viewMode?: ListViewMode; dbSubView?: DbSubView; split?: { enabled?: boolean; ratio?: number } } =
        this.data.viewState ?? { viewMode: DEFAULT_VIEW_MODE, dbSubView: DEFAULT_DB_SUB_VIEW };
      const nextViewState: { viewMode?: ListViewMode; dbSubView?: DbSubView; split?: { enabled?: boolean; ratio?: number } } = {
        viewMode: viewModeProvided ? normalizeViewMode(patch.viewMode) : current.viewMode,
        dbSubView: dbSubViewProvided ? normalizeDbSubView(patch.dbSubView) : current.dbSubView
      };
      // split 子载荷（0.20.0 批 4 C99）：提供 → normalizeSplitPatch 合并写入；省略但有现值 →
      // 保持（部分合并——viewMode 同频道 provided 判定先例同构）；皆无 → 不写键（零键增量——
      // getData 读齐回落默认）
      if (splitProvided || current.split !== undefined) {
        nextViewState.split = normalizeSplitPatch(patch.split, current.split);
      }
      this.data = { ...this.data, viewState: nextViewState };
      await this.save();
      return this.getData();
    });
  }

  /**
   * 设置智能文件夹（expert-team-25 it3 v0.33.0——探针门控降级执行 OQ-25-01；受控新频道
   * prefs:setSmartFolders 服务端入口，PrefsSetViewState/PrefsSetMediaState 先例族登记）：
   * 全量替换语义（渲染层 lib/smart-folders 增删两面皆全量写——部分合并零收益）；服务端
   * normalizeSmartFolders 宽松 normalize（非法项剔除/trim——C46 宽容口径同族）；空数组合法
   * （= 清空全部——全量替换语义空数组为有效终态，零 IO 防御不适用）；enqueue 串行 + 原子写
   * 既有纪律 → 返回 PrefsData 全量。智能文件夹仅存本地 prefs——笔记 .md/指纹/同步记录零接触。
   */
  async setSmartFolders(folders: SmartFolder[]): Promise<PrefsData> {
    return this.enqueue(async () => {
      this.data = { ...this.data, smartFolders: normalizeSmartFolders(folders) };
      await this.save();
      return this.getData();
    });
  }

  /**
   * 删除单条搜索历史（0.14.0 批次 3 C61，设计 1.4.2）：q trim 后与历史项大小写敏感比对
   * （removeQuery 纯函数单一来源）；trim 空 → 原样返回不落盘（空写入零 IO）；不存在项 →
   * 原样返回不落盘（enqueue 内判定——串行化竞态安全）；命中 → 剔除 + save → getData()。
   */
  async removeQuery(q: string): Promise<PrefsData> {
    const trimmed = typeof q === 'string' ? q.trim() : '';
    if (trimmed.length === 0) {
      return this.getData(); // trim 空：no-op 原样返回（不入队不落盘）
    }
    return this.enqueue(async () => {
      if (!this.data.queries.includes(trimmed)) {
        return this.getData(); // 不存在项：原样返回不落盘（零 IO）
      }
      this.data = { ...this.data, queries: removeQuery(this.data.queries, trimmed) };
      await this.save();
      return this.getData();
    });
  }

  /** recent 剪枝：notes/<id>.md 不存在即剔除（≤RECENT_MAX 次 stat，廉价；不解析 front-matter） */
  private async pruneRecent(ids: string[]): Promise<string[]> {
    const result: string[] = [];
    for (const id of ids) {
      if (await this.noteExists(id)) result.push(id);
    }
    return result;
  }

  private async noteExists(id: string): Promise<boolean> {
    try {
      await stat(join(this.notesDir, `${id}${NOTE_FILE_EXT}`));
      return true;
    } catch {
      return false;
    }
  }

  /** 原子写盘（tmp + rename，目录自动创建）；version 恒为当前结构版本 */
  private async save(): Promise<void> {
    await this.fs.atomicWrite(this.filePath, JSON.stringify(this.data, null, 2));
  }

  /** promise 链串行化：包裹读改写，防双击/连击竞态 */
  private enqueue<T>(task: () => Promise<T>): Promise<T> {
    const next = this.queue.then(task, task);
    this.queue = next.catch(() => undefined);
    return next;
  }
}