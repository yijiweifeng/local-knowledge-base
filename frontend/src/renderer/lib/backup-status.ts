/**
 * 备份状态判定与时间格式化纯函数（0.14.0 批次 3 C58，设计 1.6.2/D3）：零依赖、零 DOM、零 store——
 * node 环境直接单测（固定时钟注入——now 参数显式传入）。阈值常量 BACKUP_REMIND_DAYS 单一来源
 * 在 shared/constants（双端同源纪律）。
 *
 * 口径（设计 D3 + UNCLEAR-5 钉死）：
 * - 「自然日差」= 足 24 小时计数：diffDays = Math.floor((now - t) / 86_400_000)；
 * - lastBackupAt null → 「尚未备份知识库，可在设置中「备份」。」（一次性教育文案）；
 * - diffDays > BACKUP_REMIND_DAYS(30) → 「距上次备份已 {n} 天，可在设置中「备份」。」；
 * - 否则（新鲜 ≤30 天）→ null 静默；非法时间串解析失败 → null 静默（防御——宽松口径
 *   与 prefs normalize「非字符串回落 null」同款容错哲学）；未来时间戳（负差）→ null 静默。
 *
 * 消费方：App.tsx bootstrap 启动轻提示（每次启动至多一次——bootstrap 单次执行天然达成；
 * 非模态状态栏轻提示不打断）与 SettingsDialog「最近备份」行（formatLocalDateTime）。
 */
import { BACKUP_REMIND_DAYS } from '../../shared/constants';

/** 一日毫秒数（足 24 小时计数口径） */
const MS_PER_DAY = 86_400_000;

/**
 * 本地时区 yyyy-MM-dd HH:mm 零填充格式化（templates.localTimeLabel 同族手法）。
 * @param d 日期对象（调用方负责解析；非法串防御在 backupReminderText/消费方守卫）
 * @returns 形如「2026-12-20 09:30」的本地时间串
 */
export function formatLocalDateTime(d: Date): string {
  const pad = (value: number): string => String(value).padStart(2, '0');
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ` +
    `${pad(d.getHours())}:${pad(d.getMinutes())}`
  );
}

/**
 * 启动轻提示判定（设计 1.6.2 文案定稿逐字）：
 * null → 尚未备份文案；足 24 小时天数差 > 阈值 → 距上次备份文案；新鲜/非法串/未来时间戳 → null 静默。
 * @param lastBackupAt prefs 切片（ISO 8601 UTC 串或 null）
 * @param now 当前时间（固定时钟注入单测口径）
 * @returns 状态栏轻提示文案或 null（静默）
 */
export function backupReminderText(lastBackupAt: string | null, now: Date): string | null {
  if (lastBackupAt === null) {
    return '尚未备份知识库，可在设置中「备份」。';
  }
  const last = new Date(lastBackupAt);
  if (Number.isNaN(last.getTime())) return null; // 非法时间串：静默防御
  const diffDays = Math.floor((now.getTime() - last.getTime()) / MS_PER_DAY);
  if (diffDays > BACKUP_REMIND_DAYS) {
    return `距上次备份已 ${diffDays} 天，可在设置中「备份」。`;
  }
  return null; // 新鲜（≤30 天）或未来时间戳（负差）：静默
}

/**
 * 自动备份状态栏镜像判定（0.17.0 批次 1 C91，system-design §2.2/§2.4 披露通道）：
 * BackupScheduler 的终态/避让/淘汰提示经 backup:progress 既有推送频道到达渲染层——来源判别
 * 走 message 文本标记（「自动备份」前缀纪律，载荷类型零变更；目录失格提示文案为调度器专属
 * ——手动备份的目录问题走错误信封不达广播面）。手动备份消息（「备份完成：」/「已取消：」/
 * CoreError 中文透传）与执行期逐条进度（message 缺省）不含标记 → null 静默，零镜像。
 * kind 口径：失败/不可用 → error；成功/避让推迟/淘汰提示 → info（StatusMessage 二值口径）。
 */
export function autoBackupStatus(message: string | undefined): { kind: 'info' | 'error'; text: string } | null {
  if (message === undefined || message.length === 0) return null;
  const isAuto = message.includes('自动备份') || message.startsWith('备份目录已位于知识库内');
  if (!isAuto) return null;
  const kind = message.includes('失败') || message.includes('不可用') ? 'error' : 'info';
  return { kind, text: message };
}