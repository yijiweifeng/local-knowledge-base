/**
 * backup-status 纯函数单测（0.14.0 批次 3 C58，设计 1.6.2）：backupReminderText 固定时钟注入
 * （null 一次性教育文案 / 29·30·31 天边界钉死 / 新鲜静默 / 非法串静默 / 未来时间戳静默）；
 * formatLocalDateTime 零填充与本地时区形态。
 */
import { describe, it, expect } from 'vitest';
import { backupReminderText, formatLocalDateTime } from '../backup-status';
import { BACKUP_REMIND_DAYS } from '../../../shared/constants';

const MS_PER_DAY = 86_400_000;

/** 固定时钟基准（边界判定注入口径——now 显式传参零系统时钟依赖） */
const NOW = new Date('2026-06-15T12:00:00.000Z');

describe('backupReminderText（0.14.0 批次 3 C58 启动轻提示判定）', () => {
  it('lastBackupAt null → 尚未备份定稿文案（一次性教育）', () => {
    expect(backupReminderText(null, NOW)).toBe('尚未备份知识库，可在设置中「备份」。');
  });

  it(`足 24 小时 ${BACKUP_REMIND_DAYS - 1} 天（边界内）→ null 静默`, () => {
    const last = new Date(NOW.getTime() - (BACKUP_REMIND_DAYS - 1) * MS_PER_DAY).toISOString();
    expect(backupReminderText(last, NOW)).toBeNull();
  });

  it(`足 24 小时恰 ${BACKUP_REMIND_DAYS} 天（阈值等值不提醒——> 判定）→ null 静默`, () => {
    const last = new Date(NOW.getTime() - BACKUP_REMIND_DAYS * MS_PER_DAY).toISOString();
    expect(backupReminderText(last, NOW)).toBeNull();
  });

  it(`足 24 小时 ${BACKUP_REMIND_DAYS + 1} 天 → 定稿文案「距上次备份已 31 天，可在设置中「备份」。」`, () => {
    const last = new Date(NOW.getTime() - (BACKUP_REMIND_DAYS + 1) * MS_PER_DAY).toISOString();
    expect(backupReminderText(last, NOW)).toBe(`距上次备份已 ${BACKUP_REMIND_DAYS + 1} 天，可在设置中「备份」。`);
  });

  it('新鲜（1 天）→ null 静默（用户完成备份即静默口径）', () => {
    const last = new Date(NOW.getTime() - 1 * MS_PER_DAY).toISOString();
    expect(backupReminderText(last, NOW)).toBeNull();
  });

  it('未满 24 小时（23.9 小时）→ 足日计数为 0 → null 静默', () => {
    const last = new Date(NOW.getTime() - (24 * 3600_000 - 3600_000)).toISOString();
    expect(backupReminderText(last, NOW)).toBeNull();
  });

  it('非法时间串（解析失败）→ null 静默（防御——不崩溃不打扰）', () => {
    expect(backupReminderText('not-a-date', NOW)).toBeNull();
    expect(backupReminderText('', NOW)).toBeNull();
  });

  it('未来时间戳（负差）→ null 静默（时钟回拨防御）', () => {
    const last = new Date(NOW.getTime() + 5 * MS_PER_DAY).toISOString();
    expect(backupReminderText(last, NOW)).toBeNull();
  });

  it('大天数文案如实（100 天）', () => {
    const last = new Date(NOW.getTime() - 100 * MS_PER_DAY).toISOString();
    expect(backupReminderText(last, NOW)).toBe('距上次备份已 100 天，可在设置中「备份」。');
  });
});

describe('formatLocalDateTime（0.14.0 批次 3 C58 本地时区格式化）', () => {
  it('零填充：个位月/日/时/分补零（yyyy-MM-dd HH:mm 形态）', () => {
    // 本地时区构造（getMonth/getDate/getHours/getMinutes 为本地口径——与实现同族）
    const d = new Date(2026, 0, 5, 9, 3); // 2026-01-05 09:03
    expect(formatLocalDateTime(d)).toBe('2026-01-05 09:03');
  });

  it('两位数月/日/时/分原样；12 小时制外 24 小时形态（13:45）', () => {
    const d = new Date(2026, 11, 20, 13, 45); // 2026-12-20 13:45
    expect(formatLocalDateTime(d)).toBe('2026-12-20 13:45');
  });

  it('与设置面板「最近备份」行消费形态一致（yyyy-MM-dd HH:mm 全串）', () => {
    const d = new Date(2026, 8, 30, 0, 0); // 2026-09-30 00:00
    const text = formatLocalDateTime(d);
    expect(text).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
    expect(text).toBe('2026-09-30 00:00');
  });
});