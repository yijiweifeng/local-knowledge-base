/**
 * C04 笔记模板纯函数单测（批次 3 T03，设计 1.11 表 T03 行；node 环境零 DOM）：
 * 占位符四枚替换、{{cursor}} 偏移记录与移除、无标记偏移 0、未知占位符原样保留、
 * 多占位符共存、中文内容不切断（码点偏移）；内置集 3 套常量含必备占位符断言。
 */
import { describe, it, expect } from 'vitest';
import { applyPlaceholders, BUILTIN_TEMPLATES, findDefaultTemplate, localDateStamp, localTimeLabel } from '../templates';

const CTX = { date: '2026-12-19', time: '09:05', title: '晨会纪要' };

describe('applyPlaceholders 占位符替换', () => {
  it('{{date}}/{{time}}/{{title}} 全局替换；无 {{cursor}} 偏移 0（正文起始）', () => {
    const r = applyPlaceholders('# {{title}}\n{{date}} {{time}}', CTX);
    expect(r.body).toBe('# 晨会纪要\n2026-12-19 09:05');
    expect(r.cursorOffset).toBe(0);
  });

  it('{{cursor}} 记录首现码点偏移并从正文移除', () => {
    const r = applyPlaceholders('front{{cursor}}back', CTX);
    expect(r.body).toBe('frontback');
    expect(r.cursorOffset).toBe(5);
  });

  it('{{cursor}} 多枚仅记首现（后续保留字面——首现口径）', () => {
    const r = applyPlaceholders('a{{cursor}}b{{cursor}}c', CTX);
    expect(r.body).toBe('ab{{cursor}}c');
    expect(r.cursorOffset).toBe(1);
  });

  it('未知 {{xxx}} 原样保留（正则只匹配已知四枚，天然不吞）', () => {
    const r = applyPlaceholders('{{unknown}} {{date}} {{cursor2}} {{Date}}', CTX);
    expect(r.body).toBe('{{unknown}} 2026-12-19 {{cursor2}} {{Date}}');
    expect(r.cursorOffset).toBe(0);
  });

  it('多占位符共存正确（替换后偏移按最终文本计）', () => {
    const r = applyPlaceholders('{{date}} {{time}} {{title}} 于 {{cursor}} 结束', CTX);
    expect(r.body).toBe('2026-12-19 09:05 晨会纪要 于  结束');
    expect(r.cursorOffset).toBe(Array.from('2026-12-19 09:05 晨会纪要 于 ').length);
  });

  it('中文内容不切断（码点偏移口径）', () => {
    const r = applyPlaceholders('中文内容{{cursor}}尾部', CTX);
    expect(r.body).toBe('中文内容尾部');
    expect(r.cursorOffset).toBe(4); // 4 个中文字符 = 4 码点
  });

  it('空正文 → 空产出偏移 0', () => {
    const r = applyPlaceholders('', CTX);
    expect(r.body).toBe('');
    expect(r.cursorOffset).toBe(0);
  });
});

describe('BUILTIN_TEMPLATES 内置集', () => {
  it('3 套常量（会议纪要/周报/读书笔记）且各含 {{date}}/{{time}}/{{cursor}}', () => {
    expect(BUILTIN_TEMPLATES).toHaveLength(3);
    expect(BUILTIN_TEMPLATES.map((t) => t.name)).toEqual(['会议纪要', '周报', '读书笔记']);
    for (const t of BUILTIN_TEMPLATES) {
      expect(t.body, `${t.name} 缺 {{date}}`).toContain('{{date}}');
      expect(t.body, `${t.name} 缺 {{time}}`).toContain('{{time}}');
      expect(t.body, `${t.name} 缺 {{cursor}}`).toContain('{{cursor}}');
      // 结构化小节（至少一个二级标题）
      expect(t.body, `${t.name} 缺结构化小节`).toContain('## ');
    }
  });

  it('内置模板替换冒烟：三套替换后无标记残留、光标偏移非负', () => {
    for (const t of BUILTIN_TEMPLATES) {
      const r = applyPlaceholders(t.body, { date: '2026-01-02', time: '03:04', title: t.name });
      expect(r.body, `${t.name} 残留占位符`).not.toContain('{{');
      expect(r.cursorOffset).toBeGreaterThanOrEqual(0);
      expect(r.cursorOffset).toBeLessThanOrEqual(Array.from(r.body).length);
    }
  });
});

describe('本地时区 date/time 格式化', () => {
  it('localDateStamp → YYYY-MM-DD（本地时区，月日补零）', () => {
    expect(localDateStamp(new Date(2026, 11, 19, 9, 5))).toBe('2026-12-19');
    expect(localDateStamp(new Date(2026, 0, 2, 0, 0))).toBe('2026-01-02');
  });

  it('localTimeLabel → HH:mm（补零）', () => {
    expect(localTimeLabel(new Date(2026, 11, 19, 9, 5))).toBe('09:05');
    expect(localTimeLabel(new Date(2026, 11, 19, 23, 59))).toBe('23:59');
  });
});
// ---- C80 默认模板查找序（0.16.0 批次 5 T06，设计 D6②——内置优先自定义次之）----

describe('findDefaultTemplate 查找序（C80）', () => {
  const builtin = [
    { name: '会议纪要', body: '内置骨架 A' },
    { name: '周报', body: '内置骨架 B' }
  ];
  const custom = [
    { name: '我的模板', body: '自定义骨架' },
    { name: '周报-定制', body: '定制骨架' }
  ];

  it('内置命中：精确名 → TemplateDef 原样', () => {
    expect(findDefaultTemplate('会议纪要', builtin, custom)).toEqual({ name: '会议纪要', body: '内置骨架 A' });
  });

  it('自定义命中：内置未含名 → 自定义组同序查找', () => {
    expect(findDefaultTemplate('我的模板', builtin, custom)).toEqual({ name: '我的模板', body: '自定义骨架' });
  });

  it('内置优先：同名双存在 → 内置常量先查（TemplateDialog 分组序同源）', () => {
    const dup = [{ name: '会议纪要', body: '自定义同名' }];
    expect(findDefaultTemplate('会议纪要', builtin, dup)).toEqual({ name: '会议纪要', body: '内置骨架 A' });
  });

  it('未命中回落 null：模板已删/名字非法（编排层空白静默语义）', () => {
    expect(findDefaultTemplate('已删除模板', builtin, custom)).toBeNull();
  });

  it('空名/纯空白名 → null（防御——调用侧 config 已过滤双保险）', () => {
    expect(findDefaultTemplate('', builtin, custom)).toBeNull();
    expect(findDefaultTemplate('   ', builtin, custom)).toBeNull();
  });

  it('大小写敏感精确匹配（C01 口径——近似名不命中）；name 首尾空白 trim 后匹配', () => {
    expect(findDefaultTemplate('meeting-notes', builtin, custom)).toBeNull();
    expect(findDefaultTemplate(' 周报 ', builtin, custom)).toEqual({ name: '周报', body: '内置骨架 B' }); // trim 口径命中
  });
});
