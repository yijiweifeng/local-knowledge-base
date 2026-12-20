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