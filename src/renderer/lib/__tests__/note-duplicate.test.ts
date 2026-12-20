/**
 * uniqueCopyTitle 纯函数单测（0.16.0 批次 5 C82，T05，设计 §1.3-OQ10/§1.7）：
 * 无冲突首选「（复制）」/ 冲突递增「（复制 2）」「（复制 3）」… / 序号边界 / 空集首选即得 /
 * 大小写敏感精确匹配（C01 口径）/ trim 口径（标题与既有集双侧 trim）。
 * 分支来源口径（batch2 P3-2 纪律）：首选/递增分支以返回标题逐字区分。
 */
import { describe, it, expect } from 'vitest';
import { uniqueCopyTitle } from '../note-duplicate';

describe('uniqueCopyTitle（C82 副本标题递增）', () => {
  it('无冲突：首选「base（复制）」（全角括号——snapshotToTrash 文化一致）', () => {
    expect(uniqueCopyTitle(['X', 'Y'], 'X')).toBe('X（复制）');
    expect(uniqueCopyTitle([], 'X')).toBe('X（复制）'); // 空集首选即得
  });

  it('冲突递增：（复制）占用 →（复制 2）；再占用 →（复制 3）', () => {
    expect(uniqueCopyTitle(['X', 'X（复制）'], 'X')).toBe('X（复制 2）');
    expect(uniqueCopyTitle(['X', 'X（复制）', 'X（复制 2）'], 'X')).toBe('X（复制 3）');
    expect(uniqueCopyTitle(['X（复制 2）', 'X（复制 4）'], 'X')).toBe('X（复制）'); // 空洞不回填错序——2/4 占用不影响首选
  });

  it('大小写敏感精确匹配（C01 口径）：x（复制）不占用 X（复制）', () => {
    expect(uniqueCopyTitle(['X（复制）'], 'x')).toBe('x（复制）');
    expect(uniqueCopyTitle(['x（复制）'], 'X')).toBe('X（复制）');
  });

  it('trim 口径：base 与既有集双侧 trim 后精确比对', () => {
    expect(uniqueCopyTitle([' X（复制） '], 'X')).toBe('X（复制 2）'); // 既有集含空白包裹的占用项
    expect(uniqueCopyTitle(['X'], ' X ')).toBe('X（复制）'); // base 含空白 → trim 后首选
  });

  it('近似不占用：半角括号/不同文案不干扰全角精确匹配', () => {
    expect(uniqueCopyTitle(['X(复制)', 'X（复制2）', 'X 复制'], 'X')).toBe('X（复制）');
  });

  it('长序边界：连续 1..5 占用 →（复制 6）', () => {
    const taken = ['X（复制）', 'X（复制 2）', 'X（复制 3）', 'X（复制 4）', 'X（复制 5）'];
    expect(uniqueCopyTitle(taken, 'X')).toBe('X（复制 6）');
  });
});