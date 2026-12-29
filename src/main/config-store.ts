/**
 * ConfigStore：应用配置的读写与内存态管理（userData/config.json）。
 * 设计目标——版本更新与运行期异常都不得改动或丢失用户已有设置：
 * - 内存态与磁盘态一致：每次保存先落盘、成功后才更新内存；get() 永远返回最新值，
 *   后续保存都以最新值为基底合并（杜绝「启动时的旧快照」把新设置覆盖回去）；
 * - 原子写：先写临时文件再 rename 覆盖，进程被强杀/断电时不会留下半截 JSON；
 * - 上一版备份：覆盖前把当前可解析的配置留作 config.json.bak，主文件损坏时自动回退；
 * - 未知键保留：本版本不认识的键原样写回，版本升降级不丢其他版本写入的设置。
 * 不依赖 electron，可用临时目录直接单测。
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CONFIG_FILE_NAME } from '../shared/constants';
import { siyuanTestedFp } from '../core/siyuan/siyuan-client';
import { toAiConfigPublic } from '../shared/ai-key';
import type { ConfigPatch } from '../shared/ipc';
import type { AiConfig, AppConfig, AppConfigPublic, BackupScheduleConfig } from '../shared/types';

/** 配置读写用到的同步文件操作（默认 node:fs；测试可注入以模拟落盘失败等场景） */
export interface ConfigFs {
  exists(file: string): boolean;
  readText(file: string): string;
  writeText(file: string, text: string): void;
  copy(from: string, to: string): void;
  rename(from: string, to: string): void;
  remove(file: string): void;
  mkdir(dir: string): void;
}

/** node:fs 同步实现 */
export const nodeConfigFs: ConfigFs = {
  exists: (file) => existsSync(file),
  readText: (file) => readFileSync(file, 'utf8'),
  writeText: (file, text) => writeFileSync(file, text, 'utf8'),
  copy: (from, to) => copyFileSync(from, to),
  rename: (from, to) => renameSync(from, to),
  remove: (file) => rmSync(file, { force: true }),
  mkdir: (dir) => mkdirSync(dir, { recursive: true })
};

/** 上一版配置备份文件后缀（config.json.bak） */
export const CONFIG_BACKUP_SUFFIX = '.bak';
const TEMP_SUFFIX = '.tmp';
/** 损坏的主文件被隔离时的命名中缀（config.json.corrupt-<时间戳>） */
const CORRUPT_INFIX = '.corrupt-';

/** 配置文件损坏（不是合法 JSON，或顶层不是对象） */
export class ConfigCorruptError extends Error {
  constructor(
    readonly file: string,
    reason: string
  ) {
    super(`${file}: ${reason}`);
    this.name = 'ConfigCorruptError';
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** 解析配置文本；不是合法 JSON 或顶层不是对象时抛 ConfigCorruptError */
function parseConfigText(file: string, text: string): Record<string, unknown> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (err) {
    throw new ConfigCorruptError(file, `JSON 解析失败（${err instanceof Error ? err.message : String(err)}）`);
  }
  if (!isPlainObject(parsed)) {
    throw new ConfigCorruptError(file, '顶层不是对象');
  }
  return parsed;
}

/**
 * 规范化：已知键逐个校验，缺失或非法的回落默认值（容错，不抛错）。
 * 注意：配置字段更名或语义变更时，必须在这里把旧值迁移到新字段，
 * 保证旧版本写入的设置在新版本下原样生效。
 */
export function normalizeConfig(raw: Record<string, unknown>, defaults: AppConfig): AppConfig {
  const kbRoot = typeof raw['kbRoot'] === 'string' ? raw['kbRoot'].trim() : '';
  const mcp = isPlainObject(raw['mcp']) ? raw['mcp'] : {};
  const port = mcp['port'];
  const siyuanRaw = isPlainObject(raw['siyuan']) ? raw['siyuan'] : {};
  const thresholdsRaw = isPlainObject(siyuanRaw['thresholds']) ? siyuanRaw['thresholds'] : {};
  const connectionRaw = isPlainObject(siyuanRaw['connection']) ? siyuanRaw['connection'] : {};
  const shortcutsRaw = isPlainObject(raw['shortcuts']) ? raw['shortcuts'] : {};
  const readingRaw = isPlainObject(raw['reading']) ? raw['reading'] : {};
  const themeRaw = isPlainObject(raw['theme']) ? raw['theme'] : {};
  const listRaw = isPlainObject(raw['list']) ? raw['list'] : {};
  const windowRaw = isPlainObject(raw['window']) ? raw['window'] : null;
  const templatesRaw = isPlainObject(raw['templates']) ? raw['templates'] : null;
  const backupRaw = isPlainObject(raw['backup']) ? raw['backup'] : null;
  const defaultThresholds = defaults.siyuan.thresholds;
  const posInt = (value: unknown): number | null =>
    typeof value === 'number' && Number.isInteger(value) && value > 0 ? value : null;
  const ratio = (value: unknown): number | null =>
    typeof value === 'number' && Number.isFinite(value) && value > 0 && value <= 1 ? value : null;
  // 定时备份段字段级宽容归一（0.17.0 批次 1 C91——system-design §2.1：非法字段省略键不抛错（ConfigStore
  // 容错惯例）；空段/全非法/非对象 → 整段键省略（零键增量——window/templates 段同款纪律）。
  // 读侧宽容、写侧严格：保存期校验闸在 ipc-handlers validateBackupPatch（双闸分工）；
  // dir trim 口径与 dir 键「非空字符串保留」测试契约一致
  const backupEnabled = backupRaw !== null && typeof backupRaw['enabled'] === 'boolean' ? backupRaw['enabled'] : null;
  const backupFrequencyRaw = backupRaw !== null ? backupRaw['frequency'] : null;
  const backupFrequency = backupFrequencyRaw === 'daily' ? 'daily' : backupFrequencyRaw === 'weekly' ? 'weekly' : null;
  const backupRetentionRaw = backupRaw !== null ? backupRaw['retention'] : null;
  const backupRetention =
    typeof backupRetentionRaw === 'number' &&
    Number.isInteger(backupRetentionRaw) &&
    backupRetentionRaw >= 1 &&
    backupRetentionRaw <= 99
      ? backupRetentionRaw
      : null;
  const backupDirRaw = backupRaw !== null ? backupRaw['dir'] : null;
  const backupDir = typeof backupDirRaw === 'string' && backupDirRaw.trim().length > 0 ? backupDirRaw.trim() : null;
  // 显式类型标注（字面量联合防 widening——条件展开无上下文时 'daily'|'weekly' 会扩为 string）
  const backupSegment: BackupScheduleConfig | null =
    backupRaw === null
      ? null
      : {
          ...(backupEnabled !== null ? { enabled: backupEnabled } : {}),
          ...(backupFrequency !== null ? { frequency: backupFrequency } : {}),
          ...(backupRetention !== null ? { retention: backupRetention } : {}),
          ...(backupDir !== null ? { dir: backupDir } : {})
        };
  // AI 问答段字段级宽容归一（0.19.0 批 3 C95——backup 段同款纪律：非法字段省略键不抛错；
  // 段缺失/全非法/非对象 → 整段键省略（零键增量——window/templates 段同纪律）。
  // apiKey 例外：密钥传输面字段绝不从 config.json 读取（OQ4/safeStorage 专档
  // userData/ai-secret.enc 面——盘上残留 apiKey 读侧零摄取，写侧剥离为第二闸）
  const aiRaw = isPlainObject(raw['ai']) ? raw['ai'] : null;
  const aiEnabled = aiRaw !== null && typeof aiRaw['enabled'] === 'boolean' ? aiRaw['enabled'] : null;
  const aiBaseUrlRaw = aiRaw !== null ? aiRaw['baseUrl'] : null;
  const aiBaseUrl = typeof aiBaseUrlRaw === 'string' && aiBaseUrlRaw.trim().length > 0 ? aiBaseUrlRaw.trim() : null;
  const aiModelRaw = aiRaw !== null ? aiRaw['model'] : null;
  const aiModel = typeof aiModelRaw === 'string' && aiModelRaw.trim().length > 0 ? aiModelRaw.trim() : null;
  const aiSegment: AiConfig | null =
    aiRaw === null
      ? null
      : {
          ...(aiEnabled !== null ? { enabled: aiEnabled } : {}),
          ...(aiBaseUrl !== null ? { baseUrl: aiBaseUrl } : {}),
          ...(aiModel !== null ? { model: aiModel } : {})
        };
  // window 段坐标合法性（0.16.0 批次 5 T04 C79——数值有限即合法；负坐标为多屏语义如实保留，clamp 兜底）
  const isValidCoordinate = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
  return {
    kbRoot: kbRoot.length > 0 ? kbRoot : defaults.kbRoot,
    mediaLayout: raw['mediaLayout'] === 'flat' ? 'flat' : 'fixed',
    mcp: {
      transport: mcp['transport'] === 'http' ? 'http' : 'stdio',
      port:
        typeof port === 'number' && Number.isInteger(port) && port > 0 && port < 65536
          ? port
          : defaults.mcp.port,
      autoStart: mcp['autoStart'] === true,
      // C94 读写权限开关零键增量（ADR-006）：仅布尔值拾取——键缺失/非布尔 = 键省略
      // （消费端 ?? true 兜底 = 缺省允许写；backup 段读侧宽容同款纪律——重启往返存活前提）
      ...(typeof mcp['allowWrites'] === 'boolean' ? { allowWrites: mcp['allowWrites'] } : {})
    },
    siyuan: {
      // 旧版本配置文件缺失 siyuan 段时整体补默认值，不改动已有设置（设计 1.14）
      baseUrl: typeof siyuanRaw['baseUrl'] === 'string' ? siyuanRaw['baseUrl'].trim() : '',
      token: typeof siyuanRaw['token'] === 'string' ? siyuanRaw['token'] : '',
      autoPush: siyuanRaw['autoPush'] === true,
      thresholds: {
        largeUpdateCount: posInt(thresholdsRaw['largeUpdateCount']) ?? defaultThresholds.largeUpdateCount,
        largeCreateCount: posInt(thresholdsRaw['largeCreateCount']) ?? defaultThresholds.largeCreateCount,
        batchDeleteCount: posInt(thresholdsRaw['batchDeleteCount']) ?? defaultThresholds.batchDeleteCount,
        batchDeleteRatio: ratio(thresholdsRaw['batchDeleteRatio']) ?? defaultThresholds.batchDeleteRatio
      },
      connection: {
        testedFp: typeof connectionRaw['testedFp'] === 'string' ? connectionRaw['testedFp'] : '',
        version: typeof connectionRaw['version'] === 'string' ? connectionRaw['version'] : '',
        notebookCount:
          typeof connectionRaw['notebookCount'] === 'number' && connectionRaw['notebookCount'] >= 0
            ? connectionRaw['notebookCount']
            : 0,
        readonly: connectionRaw['readonly'] === true,
        testedAt: typeof connectionRaw['testedAt'] === 'string' ? connectionRaw['testedAt'] : ''
      }
    },
    shortcuts: {
      // 旧版本配置文件缺失 shortcuts 段（或字段非法）时补默认值（设计 1.5.6：只新增不改旧，siyuan 段先例）
      enabled:
        typeof shortcutsRaw['enabled'] === 'boolean' ? shortcutsRaw['enabled'] : defaults.shortcuts.enabled
    },
    reading: {
      // 旧版本配置文件缺失 reading 段（或档位非法）时补默认值（0.9.0 批次 2 C19：只新增不改旧，shortcuts 段先例）
      fontSize:
        readingRaw['fontSize'] === 'compact' ||
        readingRaw['fontSize'] === 'medium' ||
        readingRaw['fontSize'] === 'large'
          ? readingRaw['fontSize']
          : defaults.reading.fontSize,
      // 阅读行宽档位（expert-team-25 it4——字段只增不 bump：老 config 缺该键/非法档位回落默认
      // medium = 840px 现状零回归；fontSize 同款三值枚举写法，C50 density 第二字段先例同构）
      lineWidth:
        readingRaw['lineWidth'] === 'compact' ||
        readingRaw['lineWidth'] === 'medium' ||
        readingRaw['lineWidth'] === 'wide'
          ? readingRaw['lineWidth']
          : defaults.reading.lineWidth
    },
    theme: {
      // 旧版本配置文件缺失 theme 段（或 mode 非法）时回落 light（0.9.0 批次 2 C14：只新增不改旧，
      // shortcuts/reading 段先例；旧 config 升级后行为与 v0.8.0 完全一致）
      mode:
        themeRaw['mode'] === 'light' || themeRaw['mode'] === 'dark' || themeRaw['mode'] === 'system'
          ? themeRaw['mode']
          : defaults.theme.mode
    },
    list: {
      // 旧版本配置文件缺失 list 段（或 sort/density 非法）时补默认（0.12.0 批次 5-1 C33：
      // 只新增不改旧，reading/theme 段先例；默认档 = 现状 updatedAt 倒序零回归；
      // 0.13.0 批次 5-2 C50 第二字段 density：sort 同款三值枚举写法，默认 standard = 现状零回归）
      sort:
        listRaw['sort'] === 'updated' || listRaw['sort'] === 'created' || listRaw['sort'] === 'title'
          ? listRaw['sort']
          : defaults.list.sort,
      density:
        listRaw['density'] === 'compact' || listRaw['density'] === 'standard' || listRaw['density'] === 'loose'
          ? listRaw['density']
          : defaults.list.density
    },
    // 窗口尺寸记忆段（0.16.0 批次 5 T04 C79，设计 D4①——可选段口径与「必选补默认」族的语义差异）：
    // 段缺失或 width/height 非法 → 键整体省略（不补默认键——「无记录」自然表达首启 1280×840 现状默认
    // 零回归）；x/y 数值可缺省（回落 Electron 默认居中）；width/height 正整数校验防脏数据（D4③）
    ...(windowRaw !== null && posInt(windowRaw['width']) !== null && posInt(windowRaw['height']) !== null
      ? {
          window: {
            ...(isValidCoordinate(windowRaw['x']) ? { x: windowRaw['x'] } : {}),
            ...(isValidCoordinate(windowRaw['y']) ? { y: windowRaw['y'] } : {}),
            width: posInt(windowRaw['width']) as number,
            height: posInt(windowRaw['height']) as number
          }
        }
      : {}),
    // 模板配置段（0.16.0 批次 5 T06 C80，设计 D6①——名字引用口径；可选段同款纪律）：
    // 段缺失或 defaultTemplate 非「非空 trim 字符串」→ 键整体省略（undefined/空串 = 无默认零回归）
    ...(templatesRaw !== null && typeof templatesRaw['defaultTemplate'] === 'string' && templatesRaw['defaultTemplate'].trim().length > 0
      ? { templates: { defaultTemplate: (templatesRaw['defaultTemplate'] as string).trim() } }
      : {}),
    // 定时备份段（0.17.0 批次 1 C91——可选段零键增量同款纪律）：段缺失/空对象/全字段非法/非对象
    // → 键整体省略（不落空对象——「无记录」以键不存在表达，naive 补默认即违规）
    ...(backupSegment !== null && Object.keys(backupSegment).length > 0 ? { backup: backupSegment } : {}),
    // AI 问答段（0.19.0 批 3 C95——可选段零键增量同款纪律：段缺失/全非法 → 键整体省略；
    // 缺省 = 未启用（EARS「默认关闭」）现状本地特性行为零回归）
    ...(aiSegment !== null && Object.keys(aiSegment).length > 0 ? { ai: aiSegment } : {})
  };
}

/** 把设置页提交的补丁合并到当前配置上（补丁未提供的字段沿用当前值） */
export function mergeConfigPatch(current: AppConfig, patch: ConfigPatch): AppConfig {
  const kbRoot = typeof patch.kbRoot === 'string' ? patch.kbRoot.trim() : '';
  const siyuanPatch = patch.siyuan ?? {};
  // AI 段按字段合并（0.19.0 批 3 C95——templates/backup 段同款语义：未提供的字段沿用当前值；
  // apiKey = IPC 传输面字段在此剥离不落盘（密钥 → ai-key-store 专档 ai-secret.enc——config.json
  // 零密钥红线 OQ4 终裁；传输面三分支「省略=保持、空串=清除」语义在 ConfigSet handler 前置
  // resolveAiKeyPatch 完成）；两侧均无 → 键省略保持「未启用」干净形态，不落空对象）
  const aiPatchRaw = patch.ai;
  const aiPatch: Partial<AiConfig> | undefined =
    aiPatchRaw === undefined
      ? undefined
      : {
          ...(aiPatchRaw.enabled !== undefined ? { enabled: aiPatchRaw.enabled } : {}),
          ...(aiPatchRaw.baseUrl !== undefined ? { baseUrl: aiPatchRaw.baseUrl } : {}),
          ...(aiPatchRaw.model !== undefined ? { model: aiPatchRaw.model } : {})
        };
  const aiMerged: AiConfig | undefined =
    current.ai === undefined && aiPatch === undefined ? undefined : { ...current.ai, ...aiPatch };
  return {
    kbRoot: kbRoot.length > 0 ? kbRoot : current.kbRoot,
    mediaLayout: patch.mediaLayout ?? current.mediaLayout,
    mcp: { ...current.mcp, ...(patch.mcp ?? {}) },
    siyuan: {
      ...current.siyuan,
      ...siyuanPatch,
      // Token 语义（设计 1.14）：省略=保持当前值；空串=清除。渲染层永远拿不到真实 Token，
      // 因此「保持」分支必须显式走当前值，不能被展开覆盖成 undefined。
      token: siyuanPatch.token === undefined ? current.siyuan.token : siyuanPatch.token.trim(),
      thresholds: { ...current.siyuan.thresholds, ...(siyuanPatch.thresholds ?? {}) },
      connection: { ...current.siyuan.connection, ...(siyuanPatch.connection ?? {}) }
    },
    // 全局快捷键段按字段合并（0.8.0 C23：未提供的字段沿用当前值）
    shortcuts: { ...current.shortcuts, ...(patch.shortcuts ?? {}) },
    // 阅读排版段按字段合并（0.9.0 批次 2 C19：未提供的字段沿用当前值）
    reading: { ...current.reading, ...(patch.reading ?? {}) },
    // 主题段按字段合并（0.9.0 批次 2 C14：未提供的字段沿用当前值）
    theme: { ...current.theme, ...(patch.theme ?? {}) },
    // 列表排序段按字段合并（0.12.0 批次 5-1 C33：未提供的字段沿用当前值）
    list: { ...current.list, ...(patch.list ?? {}) },
    // 窗口段保留（0.16.0 批次 5 T04 C79，设计 D4①③：主进程专属段不入 ConfigPatch——渲染层零改动；
    // mergeConfigPatch 为设置保存路径，window 由主进程 writeWindowSegment 专管，此处仅防陈旧覆盖）
    ...(current.window !== undefined ? { window: current.window } : {}),
    // 模板配置段按字段合并（0.16.0 批次 5 T06 C80，设计 D6①：未提供的字段沿用当前值——SettingsDialog 保存链路；
    // 两侧均无 → 键省略保持「无默认」干净形态，不落空对象）
    ...((current.templates !== undefined || patch.templates !== undefined)
      ? { templates: { ...current.templates, ...(patch.templates ?? {}) } }
      : {}),
    // 定时备份段按字段合并（0.17.0 批次 1 C91——templates 段同款语义：未提供的字段沿用当前值；
    // 两侧均无 → 键省略保持「定时关闭」干净形态，不落空对象（零键增量惯例））
    ...((current.backup !== undefined || patch.backup !== undefined)
      ? { backup: { ...current.backup, ...(patch.backup ?? {}) } }
      : {}),
    // AI 问答段按字段合并（0.19.0 批 3 C95——aiMerged 已剥离 apiKey 传输面字段；
    // 两侧均无/合并后空段 → 键省略（零键增量惯例——apiKey-only 补丁不落空对象））
    ...(aiMerged !== undefined && Object.keys(aiMerged).length > 0 ? { ai: aiMerged } : {})
  };
}

/** 配置来源：主文件 / 备份（主文件损坏时回退）/ 默认值（首次运行或无可用配置） */
export type ConfigSource = 'primary' | 'backup' | 'default';

export interface LoadedConfig {
  /** 规范化后的当前配置 */
  config: AppConfig;
  /** 磁盘上的原始对象（含本版本不认识的键，保存时原样带回） */
  raw: Record<string, unknown>;
  source: ConfigSource;
  /** 主文件存在但读不出来（占用/权限）：不能确认其内容，本次拒绝保存以免覆盖 */
  saveBlocked: boolean;
  /** 主文件损坏时的恢复说明（损坏文件已隔离保留，未丢弃） */
  recovered?: string;
}

type ReadResult = { raw: Record<string, unknown> } | { corrupt: ConfigCorruptError } | { unreadable: true } | null;

/** 读取一个配置文件：不存在返回 null；存在但读不出来返回 unreadable（不抛错） */
function tryRead(file: string, fs: ConfigFs): ReadResult {
  if (!fs.exists(file)) return null;
  let text: string;
  try {
    text = fs.readText(file);
  } catch {
    return { unreadable: true };
  }
  try {
    return { raw: parseConfigText(file, text) };
  } catch (err) {
    return { corrupt: err as ConfigCorruptError };
  }
}

/** 原子写配置对象：临时文件落盘后 rename 覆盖；失败时清理临时文件并抛错 */
function writeConfigText(file: string, data: Record<string, unknown>, fs: ConfigFs): void {
  const tmp = `${file}${TEMP_SUFFIX}`;
  fs.writeText(tmp, JSON.stringify(data, null, 2));
  try {
    fs.rename(tmp, file);
  } catch (err) {
    try {
      fs.remove(tmp);
    } catch {
      // 残留临时文件不影响下次写入
    }
    throw err;
  }
}

/** 把损坏的主文件移到 config.json.corrupt-<时间戳>（保留现场，不丢弃）；返回隔离路径，失败返回 null */
function quarantineCorrupt(file: string, fs: ConfigFs): string | null {
  const target = `${file}${CORRUPT_INFIX}${new Date().toISOString().replace(/[:.]/g, '-')}`;
  try {
    fs.rename(file, target);
    return target;
  } catch {
    return null;
  }
}

/**
 * 读取配置：主文件 → 备份 → 默认值。
 * - 主文件损坏：隔离为 .corrupt-<时间戳>（不丢弃），有备份则用备份并把主文件修复为备份内容；
 * - 主文件读不出来：内容未知，本次禁止保存（saveBlocked），避免用旧值或默认值覆盖它；
 * - 首次运行：返回默认值且不写盘。
 */
export function loadConfig(dir: string, defaults: AppConfig, fs: ConfigFs = nodeConfigFs): LoadedConfig {
  const file = join(dir, CONFIG_FILE_NAME);
  const primary = tryRead(file, fs);
  if (primary && 'raw' in primary) {
    return { config: normalizeConfig(primary.raw, defaults), raw: primary.raw, source: 'primary', saveBlocked: false };
  }

  const backup = primary ? tryRead(`${file}${CONFIG_BACKUP_SUFFIX}`, fs) : null;
  const fromBackup = backup && 'raw' in backup ? backup.raw : null;

  if (primary && 'corrupt' in primary) {
    // 主文件损坏：隔离现场（损坏内容仍在 .corrupt-* 文件里）
    const moved = quarantineCorrupt(file, fs);
    const kept = moved ? `已隔离为 ${moved}` : '原文件已保留';
    if (fromBackup) {
      try {
        // 用备份把主文件修复成「上一次已知良好」的内容；写回失败不影响本次启动
        writeConfigText(file, fromBackup, fs);
      } catch {
        // 下次保存时会重建主文件
      }
      return {
        config: normalizeConfig(fromBackup, defaults),
        raw: fromBackup,
        source: 'backup',
        saveBlocked: false,
        recovered: `主配置文件损坏（${primary.corrupt.message}），${kept}，并已从备份恢复`
      };
    }
    return {
      config: defaults,
      raw: {},
      source: 'default',
      saveBlocked: false,
      recovered: `主配置文件损坏（${primary.corrupt.message}），${kept}；无可用备份，已按首次运行处理`
    };
  }

  if (primary) {
    // 存在但读不出来：内容未知
    if (fromBackup) {
      return { config: normalizeConfig(fromBackup, defaults), raw: fromBackup, source: 'backup', saveBlocked: true };
    }
    return { config: defaults, raw: {}, source: 'default', saveBlocked: true };
  }

  // 首次运行
  return { config: defaults, raw: {}, source: 'default', saveBlocked: false };
}

/**
 * AI 段 raw 子键 apiKey 剥离（写侧防御——0.19.0 批 3 C95/OQ4 红线：密钥传输面字段
 * 绝不落 config.json；其余未知子键保留同 mcp/siyuan/backup 段纪律不丢设置）。
 */
function stripRawAiKey(rawAi: Record<string, unknown>): Record<string, unknown> {
  const rest: Record<string, unknown> = { ...rawAi };
  delete rest['apiKey'];
  return rest;
}

/**
 * 持久化：已知键取 config，本版本不认识的键从 raw 原样带回（含 mcp 对象内的未知子键）。
 * 覆盖前把当前主文件留作备份（尽力而为，失败不阻断保存）。返回写回后的原始对象。
 */
export function writeConfig(
  dir: string,
  raw: Record<string, unknown>,
  config: AppConfig,
  fs: ConfigFs = nodeConfigFs
): Record<string, unknown> {
  const file = join(dir, CONFIG_FILE_NAME);
  const rawSiyuan = isPlainObject(raw['siyuan']) ? raw['siyuan'] : {};
  const rawBackup = isPlainObject(raw['backup']) ? raw['backup'] : null;
  const rawAi = isPlainObject(raw['ai']) ? stripRawAiKey(raw['ai']) : null;
  const merged: Record<string, unknown> = {
    ...raw,
    ...config,
    mcp: { ...(isPlainObject(raw['mcp']) ? raw['mcp'] : {}), ...config.mcp },
    // siyuan 段同样保留未知子键（含 thresholds/connection 内的未知键），版本升降级不丢设置
    siyuan: {
      ...rawSiyuan,
      ...config.siyuan,
      thresholds: {
        ...(isPlainObject(rawSiyuan['thresholds']) ? rawSiyuan['thresholds'] : {}),
        ...config.siyuan.thresholds
      },
      connection: {
        ...(isPlainObject(rawSiyuan['connection']) ? rawSiyuan['connection'] : {}),
        ...config.siyuan.connection
      }
    },
    // backup 段保留未知子键（0.17.0 批次 1 C91——mcp/siyuan 段同款纪律：raw 未知子键 + config 已知字段合并，
    // 版本升降级不丢设置；两侧均无 → 键省略（零键增量——不落空对象））
    ...(rawBackup !== null || config.backup !== undefined
      ? { backup: { ...(rawBackup ?? {}), ...(config.backup ?? {}) } }
      : {}),
    // ai 段（0.19.0 批 3 C95——未知子键保留同 mcp/siyuan/backup 段纪律，唯 apiKey 例外：
    // 密钥绝不落 config.json（OQ4 专档 ai-secret.enc 面）——rawAi 已经 stripRawAiKey 剥离
    // （外部篡改/旧版残留盘上 apiKey 写侧防御）；config.ai 经 mergeConfigPatch 剥离同源保证；
    // 两侧均无 → 键省略（零键增量——不落空对象）
    ...(rawAi !== null || config.ai !== undefined
      ? { ai: { ...(rawAi ?? {}), ...(config.ai ?? {}) } }
      : {})
  };
  fs.mkdir(dir);
  if (fs.exists(file)) {
    try {
      fs.copy(file, `${file}${CONFIG_BACKUP_SUFFIX}`);
    } catch {
      // 备份失败不阻断保存
    }
  }
  writeConfigText(file, merged, fs);
  return merged;
}

/**
 * 渲染层可见的配置视图（S7 / 设计 1.14）：siyuan.token 恒为空串，另附 hasToken。
 * 真实 Token 只存在于主进程内存与磁盘，永不回渲染层。
 * 0.19.0 批 3 C95：ai 段同款掩码派生（toAiConfigPublic——apiKey 恒空串 + hasKey 布尔；
 * 真实密钥只存在于主进程 safeStorage 专档 userData/ai-secret.enc，永不回渲染层）。
 * @param aiKeys 密钥面结构收窄（AiKeyStore 注入——load 解密现值 + encryptionDegraded
 *  降级标志；缺省 = 无密钥面「未配置」形态，ConfigGet/ConfigSet handler 注入生产面）
 */
export function toPublicConfig(
  config: AppConfig,
  aiKeys?: { load(): string | null; readonly encryptionDegraded: boolean }
): AppConfigPublic {
  const { baseUrl, token, connection } = config.siyuan;
  // 已保存 Token 且指纹与当前「地址 + Token」一致才算通过；只读实例同样视为未通过（P0-02/P0-03）
  const connectionPassed =
    token.length > 0 &&
    connection.testedFp === siyuanTestedFp(baseUrl.trim(), token) &&
    !connection.readonly;
  return {
    ...config,
    // ai 段掩码派生（keyDegraded 附加面：系统加密不可用降级登记——零静默降级披露，
    // system-design §8 终裁建议第 4 条；Windows DPAPI 常态缺席）
    ai: {
      ...toAiConfigPublic({ ...(config.ai ?? {}), apiKey: aiKeys?.load() ?? '' }),
      ...(aiKeys?.encryptionDegraded === true ? { keyDegraded: true } : {})
    },
    siyuan: {
      baseUrl,
      token: '',
      hasToken: token.length > 0,
      connectionPassed,
      autoPush: config.siyuan.autoPush,
      thresholds: { ...config.siyuan.thresholds },
      connection: { ...connection }
    }
  };
}

export class ConfigStore {
  private current: AppConfig;
  private raw: Record<string, unknown>;
  private readonly blocked: boolean;
  /** 本次加载的来源与恢复说明（启动日志 / 诊断用） */
  readonly loaded: LoadedConfig;

  constructor(
    private readonly dir: string,
    defaults: AppConfig,
    private readonly fs: ConfigFs = nodeConfigFs
  ) {
    this.loaded = loadConfig(dir, defaults, fs);
    this.current = this.loaded.config;
    this.raw = this.loaded.raw;
    this.blocked = this.loaded.saveBlocked;
  }

  /** 当前配置（始终为最近一次成功保存的值；返回副本，调用方改动不影响内部状态） */
  get(): AppConfig {
    return structuredClone(this.current);
  }

  /**
   * 整体替换并持久化：先落盘，成功后才更新内存。
   * 落盘失败抛错且内存与磁盘都保持原值——下次保存仍以旧值为基底，不会出现半套设置。
   */
  replace(next: AppConfig): AppConfig {
    if (this.blocked) {
      throw new Error('配置文件暂时无法读取，为保护已有设置已拒绝保存；请重启应用后再试');
    }
    this.raw = writeConfig(this.dir, this.raw, next, this.fs);
    this.current = structuredClone(next);
    return this.get();
  }

  /**
   * 窗口段专用写缝（0.16.0 批次 5 T04 C79，设计 D4②——主进程防抖高频写适配）：
   * - 无 .bak 拷贝：窗口段非用户设置——「上一版配置备份」语义保留给真实设置变更（replace/writeConfig）；
   * - raw + current 双更新：内存态与磁盘态一致纪律——后续渲染层驱动 replace() 时
   *   `{...raw, ...config}` 展开不丢不旧（config 无 window 键时 raw.window 天然保留）；
   * - 原子写（writeConfigText temp+rename 复用）；
   * - blocked / 落盘失败 → 静默 false（best-effort——C58 lastBackupAt 防御纪律同款，窗口写噪声
   *   不得阻断或惊扰用户；replace() 的抛错语义不适配高频写）。
   * @returns 是否成功落盘（false = 静默失败，内存态保持原值）
   */
  writeWindowSegment(segment: AppConfig['window']): boolean {
    if (this.blocked || segment === undefined) return false;
    const nextRaw: Record<string, unknown> = { ...this.raw, window: segment };
    try {
      writeConfigText(join(this.dir, CONFIG_FILE_NAME), nextRaw, this.fs);
    } catch {
      return false; // 静默 best-effort（内存态不更新——下次写以旧值为基底）
    }
    this.raw = nextRaw;
    this.current = { ...this.current, window: { ...segment } };
    return true;
  }
}
