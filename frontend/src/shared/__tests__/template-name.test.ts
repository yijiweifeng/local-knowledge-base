/**
 * 模板文件名清洗纯函数单测（批次 3 T03，设计 1.11 表 T03 行）：
 * 路径分隔符/非法字符/控制符去除、超长截断（码点级防代理对切断）、空名抛错、前后空白。
 * 分层说明：shared 层 purity（零 Node 依赖）——空名抛 TemplateNameError（消息中文不变），
 * core 侧 TemplateService.create 捕获映射为 ValidationError（IPC 信封 VALIDATION 码不变，
 * template-service.test.ts 钉死）。
 */
import { describe, it, expect } from 'vitest';
import { sanitizeTemplateFileName, TemplateNameError, TEMPLATE_NAME_MAX } from '../template-name';

describe('sanitizeTemplateFileName 清洗口径', () => {
  it('常规名原样通过；前后空白 trim', () => {
    expect(sanitizeTemplateFileName('周报')).toBe('周报');
    expect(sanitizeTemplateFileName('  读书笔记  ')).toBe('读书笔记');
  });

  it('路径分隔符去除（../ 穿越形态清洗为普通字符；点号非非法字符保留）', () => {
    expect(sanitizeTemplateFileName('../../etc/passwd')).toBe('....etcpasswd');
    expect(sanitizeTemplateFileName('a/b\\c')).toBe('abc');
  });

  it('Windows 非法字符 <>:"/\\|?* 去除', () => {
    expect(sanitizeTemplateFileName('a<b>:c"d|e?f*g')).toBe('abcdefg');
    expect(sanitizeTemplateFileName('模板:名称')).toBe('模板名称');
  });

  it('控制字符（\\x00-\\x1f 含 \\n \\t）去除', () => {
    expect(sanitizeTemplateFileName('temp\x00name\x1f')).toBe('tempname');
    expect(sanitizeTemplateFileName('首行\n次行')).toBe('首行次行');
  });

  it('连续空白（含清洗后剩余空格）折叠为单空格', () => {
    expect(sanitizeTemplateFileName('my   template name')).toBe('my template name');
    expect(sanitizeTemplateFileName('  a  b  ')).toBe('a b');
  });

  it('超长截断至 60 码点（防代理对切断中文/emoji）', () => {
    const cleanedCjk = sanitizeTemplateFileName('字'.repeat(100));
    expect(Array.from(cleanedCjk)).toHaveLength(TEMPLATE_NAME_MAX);
    // emoji 每枚 1 码点（2 个 UTF-16 单元）：70 枚 > 60 → 截断后代理对完整不切断
    const emoji = '😀'.repeat(70);
    const cleanedEmoji = sanitizeTemplateFileName(emoji);
    expect(Array.from(cleanedEmoji)).toHaveLength(TEMPLATE_NAME_MAX);
    expect(cleanedEmoji).toBe('😀'.repeat(TEMPLATE_NAME_MAX));
  });

  it('恰好 60 码点不截断', () => {
    expect(Array.from(sanitizeTemplateFileName('名'.repeat(TEMPLATE_NAME_MAX)))).toHaveLength(TEMPLATE_NAME_MAX);
  });

  it('空名（清洗后无有效字符）抛 TemplateNameError（中文消息）', () => {
    expect(() => sanitizeTemplateFileName('')).toThrow(TemplateNameError);
    expect(() => sanitizeTemplateFileName('   ')).toThrow(TemplateNameError);
    expect(() => sanitizeTemplateFileName('<>:|?*')).toThrow(/模板名称不能为空/);
    expect(() => sanitizeTemplateFileName('\x00\x1f')).toThrow(TemplateNameError);
  });
});