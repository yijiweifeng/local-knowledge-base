/**
 * C42 待办提取纯函数单测（50 迭代计划批次 1 T10，设计 1.13.1/D5 口径逐项钉死）：
 * `- [ ]`/`- [x]`/`[X]`/`*`/`+` 变体；围栏排除（三反引号/~~~、开闭长度、未闭合至文档尾）；
 * 行内代码形态排除（行首反引号）；空文本跳过；缩进折算（tab=2 空格、floor(/2)、多层嵌套）；
 * orderIndex 文档序；text 原样保留反引号（UNCLEAR-9）；collectTodos 多篇收集与单条目缓存。
 */
import { describe, it, expect } from 'vitest';
import { collectTodos, extractTodos, groupTodosByCompletion } from '../todo-extract';
import type { Note } from '../../../shared/types';

/** 构造测试用最小笔记 */
function note(id: string, body: string): Note {
  return {
    meta: { id, type: 'note', title: `笔记${id}`, tags: [], createdAt: '', updatedAt: '' },
    body,
    relativePath: `notes/${id}.md`
  };
}

describe('extractTodos（GFM 任务行提取）', () => {
  it('`- [ ]` / `- [x]` / `- [X]` 三态与 checked 判定（大小写仅 x/X 两态）', () => {
    const items = extractTodos('n1', '- [ ] 未完成\n- [x] 已完成\n- [X] 大写完成');
    expect(items.map((t) => t.text)).toEqual(['未完成', '已完成', '大写完成']);
    expect(items.map((t) => t.checked)).toEqual([false, true, true]);
  });

  it('`*` / `+` 标记变体同容', () => {
    const items = extractTodos('n1', '* [ ] 星号\n+ [x] 加号');
    expect(items.map((t) => t.text)).toEqual(['星号', '加号']);
    expect(items.map((t) => t.checked)).toEqual([false, true]);
  });

  it('围栏排除：三反引号与 ~~~ 内任务行不提取', () => {
    expect(extractTodos('n1', '```\n- [ ] 围栏内\n```')).toEqual([]);
    expect(extractTodos('n1', '~~~\n- [ ] 波浪围栏内\n~~~')).toEqual([]);
    // 围栏外正常提取
    const items = extractTodos('n1', '- [ ] 围栏前\n```\n- [ ] 围栏内\n```\n- [ ] 围栏后');
    expect(items.map((t) => t.text)).toEqual(['围栏前', '围栏后']);
  });

  it('闭围栏须同字符且长度 ≥ 开围栏；未闭合围栏至文档尾全部排除', () => {
    // 开 4 反引号、闭 3 反引号不构成闭围栏 → 后续任务行仍在围栏内
    expect(extractTodos('n1', '````\n- [ ] 仍在围栏\n```\n- [ ] 仍未出围栏')).toEqual([]);
    // ~~~ 开、``` 闭不构成闭围栏
    expect(extractTodos('n1', '~~~\n- [ ] a\n```\n- [ ] b')).toEqual([]);
    // 未闭合：至文档尾排除
    expect(extractTodos('n1', '- [ ] 外部\n```\n- [ ] 未闭合围栏内')).toEqual(
      expect.arrayContaining([{ noteId: 'n1', text: '外部', checked: false, indentLevel: 0, orderIndex: 0 }])
    );
    expect(extractTodos('n1', '- [ ] 外部\n```\n- [ ] 未闭合围栏内')).toHaveLength(1);
  });

  it('行内代码形态排除：行首反引号不匹配（行首锚定天然达成）', () => {
    expect(extractTodos('n1', '`- [ ] 假项`')).toEqual([]);
    expect(extractTodos('n1', '文本 `- [ ] 假项` 结束')).toEqual([]);
  });

  it('空文本项跳过（`] ` 后无内容或纯空白——噪音口径）', () => {
    expect(extractTodos('n1', '- [ ] \n- [x]   \n- [ ] 有效项')).toHaveLength(1);
    expect(extractTodos('n1', '- [ ] 有效项')).toHaveLength(1);
    // orderIndex 跳过空项后连续（文档序 = 提取结果序）
    expect(extractTodos('n1', '- [ ]  \n- [ ] 甲\n- [ ]   \n- [ ] 乙').map((t) => t.orderIndex)).toEqual([0, 1]);
  });

  it('缩进折算：tab=2 空格、floor(/2)、多层嵌套无上限', () => {
    const items = extractTodos('n1', [
      '- [ ] 零级',
      '  - [ ] 两级空格=1',
      '    - [ ] 四级空格=2',
      '\t- [ ] tab=1',
      '      - [ ] 六级空格=3',
      '        - [ ] 八级空格=4'
    ].join('\n'));
    expect(items.map((t) => t.indentLevel)).toEqual([0, 1, 2, 1, 3, 4]);
  });

  it('orderIndex 单篇内文档序从 0 起', () => {
    const items = extractTodos('n1', '- [ ] 甲\n- [ ] 乙\n- [ ] 丙');
    expect(items.map((t) => t.orderIndex)).toEqual([0, 1, 2]);
    expect(items.every((t) => t.noteId === 'n1')).toBe(true);
  });

  it('text 原样保留反引号等语法字符（UNCLEAR-9：定位失败自然降级兜底）', () => {
    const items = extractTodos('n1', '- [ ] 参见 `note.md` 与 **强调**');
    expect(items[0].text).toBe('参见 `note.md` 与 **强调**');
  });

  it('非任务行不提取（普通列表/标题/无标记括号等）', () => {
    expect(extractTodos('n1', '- 普通列表项\n# 标题\n- [abc] 非任务\n[x] 无标记')).toEqual([]);
  });
});

describe('collectTodos（多篇收集 + 单条目引用缓存）', () => {
  it('多篇收集按 notes 序拼接（活跃区口径：调用方传 store.notes）', () => {
    const notes = [note('a', '- [ ] 甲篇项'), note('b', '- [x] 乙篇项\n- [ ] 乙篇二')];
    const items = collectTodos(notes);
    expect(items.map((t) => [t.noteId, t.text])).toEqual([
      ['a', '甲篇项'],
      ['b', '乙篇项'],
      ['b', '乙篇二']
    ]);
  });

  it('单条目缓存：notes 引用相同直返同一数组（O(1)）；新引用重算', () => {
    const notes = [note('a', '- [ ] 缓存项')];
    const first = collectTodos(notes);
    expect(collectTodos(notes)).toBe(first); // 同引用直返
    const second = [note('a', '- [ ] 缓存项')]; // 新引用（内容同）→ 重算新数组
    const recomputed = collectTodos(second);
    expect(recomputed).not.toBe(first);
    expect(recomputed.map((t) => t.text)).toEqual(['缓存项']);
  });

  it('空 notes → 空数组', () => {
    expect(collectTodos([])).toEqual([]);
  });
});
describe('groupTodosByCompletion（0.13.0 批次 5-2 C51 分组纯函数，设计 1.5 / OQ8）', () => {
  it('未完成组在前、已完成组在后；组内保持输入序（collectTodos 输出序——笔记序 + orderIndex）', () => {
    const items = [
      { noteId: 'a', text: '甲未完成', checked: false, indentLevel: 0, orderIndex: 0 },
      { noteId: 'b', text: '乙已完成', checked: true, indentLevel: 0, orderIndex: 0 },
      { noteId: 'a', text: '甲未完成二', checked: false, indentLevel: 0, orderIndex: 1 },
      { noteId: 'c', text: '丙已完成二', checked: true, indentLevel: 0, orderIndex: 0 }
    ];
    const groups = groupTodosByCompletion(items);
    expect(groups.pending.map((t) => t.text)).toEqual(['甲未完成', '甲未完成二']);
    expect(groups.done.map((t) => t.text)).toEqual(['乙已完成', '丙已完成二']);
  });

  it('空数组 → 两组皆空', () => {
    const groups = groupTodosByCompletion([]);
    expect(groups.pending).toEqual([]);
    expect(groups.done).toEqual([]);
  });

  it('全完成 → pending 空、done 全量保序', () => {
    const items = [
      { noteId: 'a', text: '一', checked: true, indentLevel: 0, orderIndex: 0 },
      { noteId: 'a', text: '二', checked: true, indentLevel: 0, orderIndex: 1 }
    ];
    const groups = groupTodosByCompletion(items);
    expect(groups.pending).toEqual([]);
    expect(groups.done.map((t) => t.text)).toEqual(['一', '二']);
  });

  it('全未完成 → done 空、pending 全量保序', () => {
    const items = [
      { noteId: 'a', text: '一', checked: false, indentLevel: 0, orderIndex: 0 },
      { noteId: 'a', text: '二', checked: false, indentLevel: 0, orderIndex: 1 }
    ];
    const groups = groupTodosByCompletion(items);
    expect(groups.done).toEqual([]);
    expect(groups.pending.map((t) => t.text)).toEqual(['一', '二']);
  });

  it('不可变：输入数组与元素引用零改动（返回新数组）', () => {
    const items = [
      { noteId: 'a', text: '未完成', checked: false, indentLevel: 0, orderIndex: 0 },
      { noteId: 'a', text: '已完成', checked: true, indentLevel: 0, orderIndex: 1 }
    ];
    const snapshot = [...items];
    const groups = groupTodosByCompletion(items);
    expect(items).toEqual(snapshot); // 输入原样
    expect(groups.pending).not.toBe(items);
    expect(groups.done).not.toBe(items);
    expect(groups.pending[0]).toBe(items[0]); // 元素引用原样（零拷贝语义）
  });

  it('collectTodos 联动：混合勾选笔记收集后经分组，未完成口径 = 现状徽标口径', () => {
    const notes = [note('a', '- [ ] 待办一\n- [x] 完成一\n- [ ] 待办二')];
    const groups = groupTodosByCompletion(collectTodos(notes));
    expect(groups.pending.map((t) => t.text)).toEqual(['待办一', '待办二']);
    expect(groups.done.map((t) => t.text)).toEqual(['完成一']);
  });
});
