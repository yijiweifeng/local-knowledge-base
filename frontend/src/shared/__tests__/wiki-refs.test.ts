/**
 * C43 引用扫描与改写纯函数单测（0.13.0 批次 5-2 T10，D1 口径逐项钉死）：
 * countWikiTitleRefs（精确/别名前段/trim/大小写敏感/围栏排除/行内代码排除/`![[` 排除/多篇计数）；
 * scanWikiTitleRefs（去重保序/含自身/空库）；rewriteWikiTitleRefs（整段替换别名丢弃/
 * 排除口径一致/replaced 计数/无命中 body 原样）。
 */
import { describe, it, expect } from 'vitest';
import { countWikiTitleRefs, rewriteWikiTitleRefs, scanWikiTitleRefs } from '../wiki-refs';
import type { Note } from '../types';

/** 构造测试用最小笔记 */
function note(id: string, title: string, body: string): Note {
  return {
    meta: { id, type: 'note', title, tags: [], createdAt: '', updatedAt: '' },
    body,
    relativePath: `notes/${id}.md`
  };
}

describe('countWikiTitleRefs（0.13.0 批次 5-2 C43 引用计数，D1 口径）', () => {
  it('`[[旧标题]]` 精确匹配：内文本 trim 全等（大小写敏感）计数', () => {
    expect(countWikiTitleRefs('详见 [[工作笔记]] 了解', '工作笔记')).toBe(1);
    expect(countWikiTitleRefs('[[工作笔记]] 与 [[工作笔记]]', '工作笔记')).toBe(2);
    // 内文本空白 trim 归一：'[[ 工作笔记 ]]' 命中
    expect(countWikiTitleRefs('[[  工作笔记  ]]', '工作笔记')).toBe(1);
    // 大小写敏感：'work note' ≠ 'Work Note'
    expect(countWikiTitleRefs('[[work note]]', 'Work Note')).toBe(0);
    expect(countWikiTitleRefs('[[Work Note]]', 'Work Note')).toBe(1);
  });

  it('`[[旧标题|别名]]` 前段匹配：首 | 前段 trim 全等命中', () => {
    expect(countWikiTitleRefs('[[工作笔记|我的笔记]]', '工作笔记')).toBe(1);
    expect(countWikiTitleRefs('[[ 工作笔记 |别名 ]]', '工作笔记')).toBe(1);
    // 前段不等不命中（别名相同也不救）
    expect(countWikiTitleRefs('[[工作|工作笔记]]', '工作笔记')).toBe(0);
    // 多段 | ：仅首段为标题候选
    expect(countWikiTitleRefs('[[工作笔记|a|b]]', '工作笔记')).toBe(1);
  });

  it('代码围栏排除：``` 与 ~~~ 内引用不计数（未闭合至文档尾）', () => {
    expect(countWikiTitleRefs('```\n[[工作笔记]]\n```\n[[工作笔记]]', '工作笔记')).toBe(1);
    expect(countWikiTitleRefs('~~~\n[[工作笔记]]\n~~~\n[[工作笔记]]', '工作笔记')).toBe(1);
    expect(countWikiTitleRefs('[[工作笔记]]\n```\n[[工作笔记]]', '工作笔记')).toBe(1); // 未闭合
  });

  it('行内代码排除：反引号跨度内引用不计数；成对反引号外正常', () => {
    expect(countWikiTitleRefs('`[[工作笔记]]`', '工作笔记')).toBe(0);
    expect(countWikiTitleRefs('见 `[[工作笔记]]` 与 [[工作笔记]]', '工作笔记')).toBe(1);
    // 未闭合反引号至行尾保守口径
    expect(countWikiTitleRefs('` [[工作笔记]]', '工作笔记')).toBe(0);
  });

  it('`![[` 嵌入块排除：前一字符 ! 不计数', () => {
    expect(countWikiTitleRefs('![[工作笔记]]', '工作笔记')).toBe(0);
    expect(countWikiTitleRefs('![[工作笔记]]\n[[工作笔记]]', '工作笔记')).toBe(1);
  });

  it('零命中：无引用/仅歧义前缀不匹配 → 0', () => {
    expect(countWikiTitleRefs('普通正文无链接', '工作笔记')).toBe(0);
    expect(countWikiTitleRefs('[[工作笔记集]]', '工作笔记')).toBe(0); // 前缀超集不算
  });
});

describe('scanWikiTitleRefs（全量扫描——D1 自引用口径）', () => {
  it('去重保 notes 序；含被改名笔记自身（自引用在场）', () => {
    const notes = [
      note('a', '工作笔记', '正文引用 [[周报]] 与自身 [[工作笔记]]'), // 自身命中（自引用）+ 他篇不计
      note('b', '周报', '引用 [[工作笔记]] 两次 [[工作笔记]]'),
      note('c', '无关', '没有引用'),
      note('d', '另一篇', '引用 [[工作笔记]]')
    ];
    const ids = scanWikiTitleRefs(notes, '工作笔记');
    expect(ids).toEqual(['a', 'b', 'd']); // a 因自引用入列（含自身口径）；c 无引用不入
  });

  it('空库 → []；零命中库 → []', () => {
    expect(scanWikiTitleRefs([], '工作笔记')).toEqual([]);
    expect(scanWikiTitleRefs([note('a', '甲', '正文')], '工作笔记')).toEqual([]);
  });

  it('同 id 去重（防御式——正常库 id 唯一）', () => {
    const notes = [note('a', '甲', '[[旧]] [[旧]]')];
    expect(scanWikiTitleRefs(notes, '旧')).toEqual(['a']);
  });
});

describe('rewriteWikiTitleRefs（引用改写——UNCLEAR-2 别名丢弃）', () => {
  it('`[[旧]]` → `[[新]]` 整段替换；`[[旧|别名]]` → `[[新]]`（别名丢弃）', () => {
    const r = rewriteWikiTitleRefs('见 [[旧题]] 与 [[旧题|别名]] 结束', '旧题', '新题');
    expect(r.body).toBe('见 [[新题]] 与 [[新题]] 结束');
    expect(r.replaced).toBe(2);
  });

  it('trim 归一化：`[[ 旧题 ]]` → `[[新]]`（内文本空格归一）', () => {
    const r = rewriteWikiTitleRefs('[[  旧题  ]]', '旧题', '新题');
    expect(r.body).toBe('[[新题]]');
    expect(r.replaced).toBe(1);
  });

  it('排除口径与扫描一致：围栏内/行内代码/`![[` 不改写', () => {
    const body = '```\n[[旧题]]\n```\n`[[旧题]]`\n![[旧题]]\n[[旧题]]';
    const r = rewriteWikiTitleRefs(body, '旧题', '新题');
    expect(r.body).toBe('```\n[[旧题]]\n```\n`[[旧题]]`\n![[旧题]]\n[[新题]]');
    expect(r.replaced).toBe(1);
  });

  it('replaced 计数与多处替换；无命中 body 原样（同引用返回）', () => {
    const r = rewriteWikiTitleRefs('[[旧]] [[旧|a]] [[旧]] 与 [[新]] 无关', '旧', '新');
    expect(r.replaced).toBe(3);
    expect(r.body).toBe('[[新]] [[新]] [[新]] 与 [[新]] 无关');
    const none = rewriteWikiTitleRefs('无引用正文 [[别的]]', '旧', '新');
    expect(none.replaced).toBe(0);
    expect(none.body).toBe('无引用正文 [[别的]]'); // 原样（body 字段恒等）
  });

  it('大小写敏感：前缀超集/大小写不同不改写', () => {
    expect(rewriteWikiTitleRefs('[[旧题集]] [[OLD]]', '旧题', '新').replaced).toBe(0);
    expect(rewriteWikiTitleRefs('[[old]]', 'OLD', 'new').replaced).toBe(0);
  });

  it('scan 与 rewrite 口径联动：scan 命中的笔记 rewrite 必 replaced > 0', () => {
    const notes = [note('a', '旧题', '见 [[旧题]]'), note('b', '他篇', '见 [[旧题|别名]]')];
    const ids = scanWikiTitleRefs(notes, '旧题');
    expect(ids).toEqual(['a', 'b']);
    for (const n of notes) {
      const r = rewriteWikiTitleRefs(n.body, '旧题', '新题');
      expect(r.replaced).toBeGreaterThan(0);
    }
  });
});