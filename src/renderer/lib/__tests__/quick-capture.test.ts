/**
 * C44 快速收集追加行纯函数单测（0.13.0 批次 5-2 T08，设计 1.11/D4 口径逐项钉死）：
 * 固定时钟注入（HH:mm 本地时区零填充/23:59 边界/跨零点）、空文本 null、`- ` 普通行形态、
 * appendCaptureLine 空 body 直返/尾空行归一/连续追加行距、普通行不污染待办联动断言。
 */
import { describe, it, expect } from 'vitest';
import { appendCaptureLine, captureLine, INBOX_TITLE } from '../quick-capture';
import { collectTodos } from '../../../shared/todo-extract';
import type { Note } from '../../../shared/types';

/** 构造测试用最小笔记 */
function note(id: string, body: string): Note {
  return {
    meta: { id, type: 'note', title: `笔记${id}`, tags: [], createdAt: '', updatedAt: '' },
    body,
    relativePath: `notes/${id}.md`
  };
}

describe('captureLine（0.13.0 批次 5-2 C44 捕获行格式化，固定时钟注入）', () => {
  it('HH:mm 本地时区零填充：- {HH:mm} {text} 形态（个位数小时/分钟补零）', () => {
    expect(captureLine(new Date(2026, 11, 20, 9, 5), '报销口径待确认')).toBe('- 09:05 报销口径待确认');
    expect(captureLine(new Date(2026, 11, 20, 23, 59), '深夜碎片')).toBe('- 23:59 深夜碎片');
    expect(captureLine(new Date(2026, 11, 20, 0, 0), '零点')).toBe('- 00:00 零点');
  });

  it('跨零点边界：23:59 与 00:00 各自独立成行（日期无关——HH:mm 单值）', () => {
    const before = captureLine(new Date(2026, 11, 20, 23, 59), 'a');
    const after = captureLine(new Date(2026, 11, 21, 0, 1), 'b');
    expect(before).toBe('- 23:59 a');
    expect(after).toBe('- 00:01 b');
  });

  it('text trim 空 → null（空内容 no-op：空串/纯空白/全空格）', () => {
    const now = new Date(2026, 11, 20, 14, 32);
    expect(captureLine(now, '')).toBeNull();
    expect(captureLine(now, '   ')).toBeNull();
    expect(captureLine(now, '\t ')).toBeNull();
  });

  it('text trim 后入列：前后空白剥离、内部空格原样保留', () => {
    expect(captureLine(new Date(2026, 11, 20, 14, 32), '  报销 口径  ')).toBe('- 14:32 报销 口径');
  });

  it('普通 `- ` 列表行形态：不污染待办视图（collectTodos 对捕获行零提取——跨模块口径联动）', () => {
    const line = captureLine(new Date(2026, 11, 20, 14, 32), '整理思路') as string;
    expect(line.startsWith('- ')).toBe(true);
    expect(line).not.toContain('- [ ]');
    // collectTodos 正则 `- [ ]` 形态不命中普通列表行
    const todos = collectTodos([note('inbox', `${line}\n- 普通项\n* 星号项`)]);
    expect(todos).toEqual([]);
  });
});

describe('appendCaptureLine（追加拼接与行距归一）', () => {
  it('body 空 → 直返 line（首次捕获）', () => {
    expect(appendCaptureLine('', '- 14:32 碎片')).toBe('- 14:32 碎片');
  });

  it('body 纯空白（行尾归一后为空）→ 直返 line', () => {
    expect(appendCaptureLine('   ', '- 14:32 碎片')).toBe('- 14:32 碎片');
    expect(appendCaptureLine('\n  \n', '- 14:32 碎片')).toBe('- 14:32 碎片');
  });

  it('非空 body：去尾部空行 + \\n + line（连续捕获行距稳定——尾随空行不累积）', () => {
    expect(appendCaptureLine('已有内容', '- 14:32 碎片')).toBe('已有内容\n- 14:32 碎片');
    // 尾随空行/空白行归一：两种尾态产出一致
    const base = appendCaptureLine('已有内容\n\n', '- 14:32 碎片');
    expect(base).toBe('已有内容\n- 14:32 碎片');
    expect(appendCaptureLine('已有内容\n  \n\t\n', '- 14:32 碎片')).toBe(base);
    // 连续追加：行距恒为单 \n
    const twice = appendCaptureLine(appendCaptureLine('内容', '- 14:32 一'), '- 14:33 二');
    expect(twice).toBe('内容\n- 14:32 一\n- 14:33 二');
  });

  it('幂等联动：同日多次捕获 = 追加不新建（拼接后仍是单 body——收件箱一篇）', () => {
    let body = '';
    body = appendCaptureLine(body, captureLine(new Date(2026, 11, 20, 9, 0), '一') as string);
    body = appendCaptureLine(body, captureLine(new Date(2026, 11, 20, 15, 0), '二') as string);
    body = appendCaptureLine(body, captureLine(new Date(2026, 11, 20, 22, 30), '三') as string);
    expect(body).toBe('- 09:00 一\n- 15:00 二\n- 22:30 三');
  });
});

describe('INBOX_TITLE（收件箱约定值）', () => {
  it('常量定稿「收件箱」（OQ2 代理裁定——pickDailyNote 精确匹配口径的标题来源）', () => {
    expect(INBOX_TITLE).toBe('收件箱');
  });
});