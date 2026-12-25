/**
 * BackupScheduler：定时备份调度器（0.17.0 批次 1 C91，system-design §2.2-§2.5 锁定设计）。
 * main 层系统能力（定时器/进程态；core 保持纯 Node 零 Electron，架构 §1.3 边界纪律）。
 *
 * 机制摘要（design §2.2-§2.4 逐条落地）：
 * - 定时器：setInterval tick 30s（SIYUAN_AUTO_PUSH_DEBOUNCE_MS 同量级先例）+ 注册后立即首查一次
 *   （应用启动于计划时刻之后当次补齐）；tick 内判定全内存（config 内存态 + prefs 内存态），
 *   策略未启用时零 IO 开销；stop() 清定时器（before-quit 清理面——mcp-manager 回收同址先例）。
 * - 计划到期判定 = 截止时刻制（日界/周界越过即到期，非定点时刻制——Schema 无时刻键；
 *   时区口径 = 用户本机本地时钟）：daily 到期 ⟺ lastAt===null 或本地日期(lastAt) < 本地日期(now)；
 *   weekly 到期 ⟺ lastAt===null 或 lastAt < 本周一 00:00。锚点 = prefs.lastBackupAt（手动备份
 *   成功同刷——「本周期尚无备份则补齐」诚实口径，单一事实源无分叉，design §2.5 零新机制）。
 * - 执行前三道门（EARS-②单任务锁互斥——不并发写损坏）：门1 备份任务占用（BackupService busy）/
 *   门2 写任务占用（bulk/导入/思源拉取运行态）/ 门3 编辑活跃信号（.kbmeta/history 快照文件名 ts
 *   距今 <60s——磁盘侧影即编辑活跃度，零笔记内容读取，仅「已到期」事件时扫描一次 IO 有界）；
 *   避让 = 推迟至下一 tick + 一次性披露（周期键去重防 30s 刷屏）。
 * - 执行：过三门后调 services.backup.start({ dir }, ctx)——与手动备份同一路径（busy 锁/manifest/
 *   白名单/进度回调全复用，零新写路径）；自动来源判别 = 终态 message 自带「自动备份」前缀
 *   （载荷类型零变更，design §2.2）；重试 = 失败按周期键入内存失败集（同周期不重试、下次计划
 *   自动重试、不静默；应用重启失败集清空 = 重启即再试一次）。
 * - 保留 N 代滚动淘汰（§2.3）：成功终态后（manifest 已写 = 产物有身份）且 retention 存在——
 *   命名式匹配 + manifest 身份门禁（rm recursive 不可逆，身份不明不删）+ 字典序保留最近 N；
 *   删除失败 best-effort 不阻断（HISTORY_KEEP_MAX 淘汰先例）但一次性披露。
 * - dir 库外双闸之执行闸（§2.1 约束 1）：kbRoot 可经配置切换（rebuildVault 先例），每次执行前
 *   以当前 kbRoot 重跑 isBackupDirValid——失格不执行 + 披露（周期键去重）。
 *
 * 可测试性：时钟经 deps.now 注入（缺省 Date.now）；IO 全同步 node:fs（门3 扫描/保留淘汰——
 *  有界目录操作，fake timers 冲刷窗内确定性落地）；deps 全注入（getConfig/getServices/
 *  isWriteTaskBusy/broadcast——组装层 main/index.ts 以闭包装配，rebuildVault 后不持陈旧引用）。
 */
import { readdirSync, readFileSync, rmSync } from 'node:fs';
import { basename, isAbsolute, join, relative, resolve } from 'node:path';
import { BACKUP_DIR_SUFFIX, BACKUP_MANIFEST_FILE, HISTORY_DIR, META_DIR } from '../shared/constants';
import { CoreError } from '../core/safe-fs';
import type { AppConfig, BackupProgressEvent, BackupRunContext } from '../shared/types';

/** tick 间隔（毫秒）：30s——SIYUAN_AUTO_PUSH_DEBOUNCE_MS 同量级先例（进程内定时器族既有时基参照） */
const TICK_MS = 30_000;
/** 编辑活跃窗口（毫秒）：history 快照 ts 距今 < 60s 判定用户近一分钟内有保存动作（design §2.2 门3） */
const EDIT_ACTIVE_WINDOW_MS = 60_000;
/** 快照文件名解析（history-service ENTRY_RE 同源口径——<ts>__<source>.md，source 四值集合一致；
 *  ts 部宽提取兼容分隔符形态差异——见 parseStampMs 注释；门3 只读文件名编码 ts，零笔记内容读取） */
const SNAPSHOT_FILE_RE = /^(.+)__(auto|manual|bulk|safety)\.md$/;

/** 备份终态最小视图（BackupRunResult 只读子集——调度面仅消费取消位/manifest 计数/进度计数；
 *  测试镜像契约同构（backup-scheduler.test.ts RunResultLike/ManifestLike） */
export interface SchedulerRunView {
  cancelled: boolean;
  manifest: { noteCount?: number; mediaCount?: number; bytes?: number; failCount?: number } | null;
  doneCount?: number;
  totalCount?: number;
  bytesCopied?: number;
}

/** 备份服务端口（BackupService 实现——start 同路径复用 + isBusy 单任务锁只读查询面） */
export interface SchedulerBackupPort {
  start(payload: { dir: string }, ctx: BackupRunContext): Promise<SchedulerRunView>;
  isBusy(): boolean;
}

/** prefs 端口（同步切片——lastBackupAt 单一事实源：BackupService 成功终态 setLastBackupAt 同字段） */
export interface SchedulerPrefsPort {
  get(): { lastBackupAt: string | null };
}

/** 披露事件（backup:progress 推送载荷结构面——result 为 BackupRunResult 透传；
 *  组装层以 broadcastBackupProgress 注入，相位语义与手动编排同款：running/done/cancelled/error） */
export interface SchedulerBroadcastEvent {
  phase: BackupProgressEvent['phase'];
  done: number;
  total: number;
  bytesCopied: number;
  title: string;
  result?: unknown;
  message?: string;
}

/** 调度器依赖（design §2.2 deps 注入清单同构——全闭包注入，测试以替身约束） */
export interface BackupSchedulerDeps {
  /** ConfigStore 内存态读取（最新已存值为基底纪律——config-store.ts 头注） */
  getConfig: () => AppConfig;
  /** 当前服务容器访问器（kbRoot 切换 rebuildVault 后不持陈旧引用——main/index.ts 先例） */
  getServices: () => { backup: SchedulerBackupPort; prefs: SchedulerPrefsPort };
  /** 写任务占用（bulk/导入/思源拉取三管理器运行态闭包——门2 判定） */
  isWriteTaskBusy: () => boolean;
  /** 披露广播（broadcastBackupProgress 复用注入——backup:progress 既有推送频道零新增） */
  broadcast: (event: SchedulerBroadcastEvent) => void;
  /** 注入时钟（测试口径；缺省 Date.now——截止时刻制 = 本机本地时钟） */
  now?: () => number;
}

/**
 * 备份目录库外校验（§2.1 约束 1——保存期 validateBackupPatch 与执行期复核共用同一判定）：
 * 绝对路径硬约束；库外 ⟺ path.relative(kbRoot, dir) 以 .. 开头（向上穿越）或为绝对路径
 * （跨盘符情形 relative 返回绝对路径视为库外）；dir === kbRoot 或库内相对路径 = 库内失格。
 */
export function isBackupDirValid(kbRoot: string, dir: string): boolean {
  if (!isAbsolute(dir)) return false;
  const rel = relative(kbRoot, resolve(dir));
  if (rel.length === 0) return false; // dir === kbRoot：库内
  if (rel.startsWith('..')) return true; // 向上穿越：库外
  return isAbsolute(rel); // 跨盘符 = 库外；纯相对路径 = 库内
}

/** 正则元字符转义（库根目录名入命名式匹配前——用户目录名可含正则特殊字符） */
function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** 字节数 → 人类可读（备份终态摘要——ipc-handlers formatBytesShort 同口径；main 内互 import
 *  会成环（validateBackupPatch 接线方向），小函数同口径本地登记） */
function formatBytesShort(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
}

/** 快照文件名 ts 部宽提取 → 本地毫秒；不可解析返回 null（无信号）。
 *  口径：取 __ 前段剔分隔符留数字——history-service tsStamp 形态（yyyyMMdd-HHmmss-SSS，17 位数字）
 *  与逐段连字符变体形态（yyyyMMdd-HH-mm-ss-SSS，数字序列相同）双兼容；同毫秒冲突序号 -N 追加
 *  数字自然截断（取前 17 位）；数字不足 14 位（年月日时分秒不全）视为不可解析。
 *  门3 仅消费相对新鲜度（距今 <60s），分隔符形态差异不影响判定语义。 */
function parseStampMs(head: string): number | null {
  const digits = head.replace(/\D/g, '');
  if (digits.length < 14) return null;
  const core = digits.slice(0, 17);
  const year = Number(core.slice(0, 4));
  const month = Number(core.slice(4, 6));
  const day = Number(core.slice(6, 8));
  const hour = Number(core.slice(8, 10));
  const minute = Number(core.slice(10, 12));
  const second = Number(core.slice(12, 14));
  const ms = core.length >= 17 ? Number(core.slice(14, 17)) : 0;
  const date = new Date(year, month - 1, day, hour, minute, second, ms);
  return Number.isNaN(date.getTime()) ? null : date.getTime();
}

/** 本周一 00:00（本地周界——weekly 到期判定锚；getDay 周日=0 → (0+6)%7=6 回退至周一） */
function weekStartMs(nowMs: number): number {
  const d = new Date(nowMs);
  const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  monday.setHours(0, 0, 0, 0);
  return monday.getTime();
}

/** 计划周期键（失败集/避让去重的周期粒度——design §2.2 例 daily:2026-12-23；weekly = 周一日期） */
function periodKeyOf(frequency: 'daily' | 'weekly', nowMs: number): string {
  const pad = (value: number): string => String(value).padStart(2, '0');
  const base = frequency === 'daily' ? nowMs : weekStartMs(nowMs);
  const d = new Date(base);
  return `${frequency}:${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** 失败分类披露（§2.4 文案表——SafeFs 错误族对齐；中文不暴露技术细节，uiux §5.1 #4） */
function classifyBackupFailure(err: unknown): string {
  const code = typeof err === 'object' && err !== null && 'code' in err ? String((err as { code: unknown }).code) : '';
  if (code === 'ENOSPC') return '自动备份失败：磁盘空间不足';
  if (code === 'EPERM' || code === 'EACCES' || code === 'ENOTDIR' || code === 'ENOENT') {
    return '自动备份失败：备份目录不可写';
  }
  if (err instanceof CoreError) return `自动备份失败：${err.message}`;
  const detail = err instanceof Error ? err.message : String(err);
  return detail.length > 0 ? `自动备份失败：${detail}` : '自动备份失败';
}

export class BackupScheduler {
  private timer: ReturnType<typeof setInterval> | null = null;
  /** 避让/提示一次性披露集（周期键+判定 id 复合——每 occurrence 一次防 30s 刷屏，§2.2 门表） */
  private readonly disclosed = new Set<string>();
  /** 内存失败集（周期键——同周期不重试、下次计划自动重试；重启清空 = 重启即再试，§2.2 重试口径） */
  private readonly failedPeriods = new Set<string>();
  /** 运行中标记（tick 重入防护——上轮执行未终态时跳过；真实服务侧另有 busy 锁双保险） */
  private running = false;

  constructor(private readonly deps: BackupSchedulerDeps) {}

  /** 启动：注册 30s tick + 立即首查一次（启动于计划时刻之后当次补齐——§2.2）；幂等（已注册再调用无操作） */
  start(): void {
    if (this.timer !== null) return;
    this.timer = setInterval(() => {
      this.handleDue();
    }, TICK_MS);
    this.handleDue();
  }

  /** 停止：清定时器（before-quit 清理面——定时器与 MCP 回收同址先例）；幂等 */
  stop(): void {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private nowMs(): number {
    return this.deps.now !== undefined ? this.deps.now() : Date.now();
  }

  /** 单次判定（首查与每 tick 同路径）：策略未启用零 IO 跳过 → 失败集 → 到期 → 执行闸 → 三门 → 执行 */
  private handleDue(): void {
    if (this.running) return;
    try {
      const cfg = this.deps.getConfig().backup;
      // 首行判定全内存（零键增量「无记录」口径——enabled 严格 true / frequency / dir 缺一即跳过零 IO）
      if (cfg === undefined || cfg.enabled !== true || cfg.frequency === undefined || cfg.dir === undefined) return;
      const frequency = cfg.frequency;
      const nowMs = this.nowMs();
      const periodKey = periodKeyOf(frequency, nowMs);
      if (this.failedPeriods.has(periodKey)) return; // 同周期不重试（EARS-③——下次计划时刻自动重试）
      // 截止时刻制到期判定（锚点 = prefs.lastBackupAt；非法时间串防御视为从未备份——保守补齐）
      const lastAt = this.deps.getServices().prefs.get().lastBackupAt;
      if (!this.isDue(frequency, lastAt, nowMs)) return;
      // 执行期 dir 复核（第二闸——kbRoot 可经配置切换，每次以当前值重跑同一校验；周期键去重披露）
      const kbRoot = this.deps.getConfig().kbRoot;
      if (!isBackupDirValid(kbRoot, cfg.dir)) {
        this.discloseOnce(`dir:${periodKey}`, '备份目录已位于知识库内或不可用，请重新设置');
        return;
      }
      // 三道门（占用避让——推迟至下一 tick；披露一次性去重）
      const services = this.deps.getServices();
      if (services.backup.isBusy()) {
        this.discloseOnce(`gate1:${periodKey}`, '手动备份进行中，自动备份已推迟');
        return;
      }
      if (this.deps.isWriteTaskBusy()) {
        this.discloseOnce(`gate2:${periodKey}`, '知识库正在执行批量任务，自动备份已推迟');
        return;
      }
      if (this.isEditActive(kbRoot)) {
        this.discloseOnce(`gate3:${periodKey}`, '知识库正在编辑中，自动备份已推迟');
        return;
      }
      this.running = true;
      void this.runBackup(cfg.dir, periodKey, cfg.retention).catch((err: unknown) => {
        console.error('[backup-scheduler] 执行意外异常:', err);
      });
    } catch (err) {
      // 判定链防御兜底（getConfig/广播等注入面异常不致崩溃主进程）；下一 tick 重查
      console.error('[backup-scheduler] 判定异常:', err);
    }
  }

  /** 到期判定（截止时刻制——§2.2 语义裁定；lastAt===null 从未备份即到期=启动补齐语义） */
  private isDue(frequency: 'daily' | 'weekly', lastAt: string | null, nowMs: number): boolean {
    if (lastAt === null) return true;
    const last = new Date(lastAt);
    if (Number.isNaN(last.getTime())) return true; // 非法时间串防御：视为无备份记录（保守补齐）
    if (frequency === 'daily') {
      const dayStart = (ms: number): number => {
        const d = new Date(ms);
        return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
      };
      return dayStart(last.getTime()) < dayStart(nowMs); // 本地日历日界越过即到期
    }
    return last.getTime() < weekStartMs(nowMs); // 本周一 00:00 周界越过即到期
  }

  /** 编辑活跃信号（门3——history 快照文件名 ts 距今 <60s；目录缺失/不可读 → 无信号，fresh install 常态） */
  private isEditActive(kbRoot: string): boolean {
    const historyDir = join(kbRoot, META_DIR, HISTORY_DIR);
    let noteDirs: string[];
    try {
      noteDirs = readdirSync(historyDir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => join(historyDir, entry.name));
    } catch {
      return false;
    }
    const nowMs = this.nowMs();
    for (const dir of noteDirs) {
      let files: string[];
      try {
        files = readdirSync(dir);
      } catch {
        continue; // 单目录不可读跳过（有界扫描——IO 失败不阻断调度）
      }
      for (const file of files) {
        const match = SNAPSHOT_FILE_RE.exec(file);
        if (match === null) continue;
        const ts = parseStampMs(match[1]);
        if (ts !== null && nowMs - ts < EDIT_ACTIVE_WINDOW_MS) return true;
      }
    }
    return false;
  }

  /** 一次性披露（周期键去重——每 occurrence 一次防 30s 刷屏；相位 running：避让/提示类非终态，
   *  不触达 BackupDialog 终态分支——开对话框时手动任务 UI 态零干扰） */
  private discloseOnce(key: string, message: string): void {
    if (this.disclosed.has(key)) return;
    this.disclosed.add(key);
    this.deps.broadcast({ phase: 'running', done: 0, total: 0, bytesCopied: 0, title: '', message });
  }

  /** 执行（与手动备份同一路径——busy 锁/manifest/白名单/进度回调全复用，零新写路径）+ 终态披露 + 保留淘汰 */
  private async runBackup(dir: string, periodKey: string, retention: number | undefined): Promise<void> {
    try {
      const services = this.deps.getServices();
      const result = await services.backup.start(
        { dir },
        {
          // 取消语义沿用 backup:cancel 幂等（内部控制器）；外部信号仅契约必填项——手动编排同款
          signal: new AbortController().signal,
          onProgress: (e) => {
            this.deps.broadcast({ phase: 'running', ...e });
          }
        }
      );
      if (result.cancelled) {
        // 取消终态（用户经 backup:cancel 或退出路径）：如实披露；产物无身份不触保留淘汰
        this.deps.broadcast({
          phase: 'cancelled',
          done: result.doneCount ?? 0,
          total: result.totalCount ?? 0,
          bytesCopied: result.bytesCopied ?? 0,
          title: '',
          result,
          message: `自动备份已取消：已复制 ${result.doneCount ?? 0}/${result.totalCount ?? 0} 条，产物不完整（无 manifest），请勿当作完整备份`
        });
        return;
      }
      // 成功终态披露（「自动备份」前缀 = 来源判别，载荷类型零变更——§2.2；message 自由文本先例）
      const manifest = result.manifest;
      const failCount = manifest?.failCount ?? 0;
      const bytesCopied = result.bytesCopied ?? manifest?.bytes ?? 0;
      const message =
        `自动备份完成：笔记 ${manifest?.noteCount ?? 0} · 媒体 ${manifest?.mediaCount ?? 0} · ${formatBytesShort(bytesCopied)}` +
        (failCount > 0 ? `；失败 ${failCount} 条（详见清单）` : '');
      this.deps.broadcast({
        phase: 'done',
        done: result.doneCount ?? 0,
        total: result.totalCount ?? 0,
        bytesCopied,
        title: '',
        result,
        message
      });
      // 保留 N 代滚动淘汰（§2.3——成功终态后且 manifest 已写 = 产物有身份；retention 缺省零淘汰）
      if (manifest !== null && retention !== undefined) {
        this.applyRetention(dir, basename(this.deps.getConfig().kbRoot), retention);
      }
    } catch (err) {
      // 失败分类披露（不静默）+ 周期键入失败集（同周期不重试——下次计划自动重试，EARS-③）
      this.failedPeriods.add(periodKey);
      this.deps.broadcast({ phase: 'error', done: 0, total: 0, bytesCopied: 0, title: '', message: classifyBackupFailure(err) });
    } finally {
      this.running = false;
    }
  }

  /**
   * 保留 N 代滚动淘汰（§2.3）：命名式 ^<库根名>-backup-<yyyyMMdd-HHmmss>[-序号]$ 匹配（C06 产物
   * 命名先例零改动沿用）→ manifest 身份门禁（可解析 backup-manifest.json 才纳入候选——rm recursive
   * 不可逆，身份不明不删 + 一次性披露）→ 字典序 = 时间序（tsStamp 零填充）保留最近 N → 其余删除。
   * 删除失败 best-effort 不阻断（HISTORY_KEEP_MAX 先例）但一次性披露（用户磁盘可见面）。
   */
  private applyRetention(dir: string, vaultName: string, retention: number): void {
    const pattern = new RegExp(`^${escapeRegExp(vaultName)}${escapeRegExp(BACKUP_DIR_SUFFIX)}-\\d{8}-\\d{6}(?:-\\d+)?$`);
    let names: string[];
    try {
      names = readdirSync(dir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && pattern.test(entry.name))
        .map((entry) => entry.name);
    } catch {
      return; // 目录不可读：本轮不淘汰（下次计划重跑）
    }
    names.sort(); // 字典序 = 时间序（同秒序号后缀字典序自然成立）
    const candidates: string[] = [];
    let anonymous = 0;
    for (const name of names) {
      if (this.hasManifest(join(dir, name))) candidates.push(name);
      else anonymous += 1;
    }
    if (anonymous > 0) {
      this.deps.broadcast({
        phase: 'running',
        done: 0,
        total: 0,
        bytesCopied: 0,
        title: '',
        message: `自动备份：发现 ${anonymous} 个无备份清单的目录，未纳入滚动淘汰（身份不明不删除）`
      });
    }
    const excess = candidates.slice(0, Math.max(0, candidates.length - retention));
    let failed = 0;
    for (const name of excess) {
      try {
        rmSync(join(dir, name), { recursive: true, force: true });
      } catch {
        failed += 1; // best-effort：不阻断不重试（下次计划重跑）
      }
    }
    if (failed > 0) {
      this.deps.broadcast({ phase: 'running', done: 0, total: 0, bytesCopied: 0, title: '', message: '自动备份：部分旧备份未能删除' });
    }
  }

  /** manifest 身份门禁：目录内存在可解析 backup-manifest.json（不存在/不可解析 → false 不删） */
  private hasManifest(genDir: string): boolean {
    try {
      JSON.parse(readFileSync(join(genDir, BACKUP_MANIFEST_FILE), 'utf8'));
      return true;
    } catch {
      return false;
    }
  }
}