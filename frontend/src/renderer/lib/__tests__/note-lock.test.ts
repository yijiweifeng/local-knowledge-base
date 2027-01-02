/**
 * note-lock 守卫纯函数单测（0.14.0 批次 3 C55，设计 1.7.2）：isNoteLocked 命中/未命中/
 * 空 locks/陈旧 id 保留语义；LOCK_BLOCKED_MESSAGE 文案常量定稿逐字。
 */
import { describe, it, expect } from 'vitest';
import { isNoteLocked, LOCK_BLOCKED_MESSAGE } from '../note-lock';

describe('isNoteLocked（0.14.0 批次 3 C55 锁定守卫判定）', () => {
  it('命中：id 在 locks 清单内 → true（编辑态入口拦截判定）', () => {
    expect(isNoteLocked(['id-a', 'id-b'], 'id-a')).toBe(true);
    expect(isNoteLocked(['id-a', 'id-b'], 'id-b')).toBe(true);
  });

  it('未命中：id 不在清单 → false（未锁定全路径直通零回归）', () => {
    expect(isNoteLocked(['id-a'], 'id-x')).toBe(false);
  });

  it('空 locks：恒 false（默认未锁定零回归——C55 默认态）', () => {
    expect(isNoteLocked([], 'id-a')).toBe(false);
  });

  it('陈旧 id 无害保留：清单含已删笔记 id 不影响其他判定（不剪枝口径——判定只按清单包含）', () => {
    // 陈旧 id（笔记已删）与存活 id 并存：存活判定互不干扰
    expect(isNoteLocked(['stale-deleted-id', 'live-id'], 'live-id')).toBe(true);
    expect(isNoteLocked(['stale-deleted-id'], 'other-id')).toBe(false);
  });

  it('大小写敏感精确比对（UUID 形态族一致性——不做大小写宽容）', () => {
    expect(isNoteLocked(['ABC'], 'abc')).toBe(false);
  });
});

describe('LOCK_BLOCKED_MESSAGE（拦截文案单一来源）', () => {
  it('PRD 定稿逐字：「该笔记已锁定，请先解锁再编辑。」', () => {
    expect(LOCK_BLOCKED_MESSAGE).toBe('该笔记已锁定，请先解锁再编辑。');
  });
});