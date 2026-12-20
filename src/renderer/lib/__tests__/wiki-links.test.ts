/**
 * C01 双向链接解析纯函数单测（批次 3 T01，设计 1.11 表 T01 行；node 环境零 DOM）：
 * 提取（wiki/Markdown/排除口径）、标题解析（trim/歧义/大小写）、围栏与行内代码排除、
 * transformWikiLinks 预处理、resolveNoteHref、buildLinkGraph（入/出链/自引用/空库/缓存）、
 * 零侵入断言（解析前后 fixtures 库 notes/*.md 字节 hash 不变）。
 */
import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Note, NoteType } from '../../../shared/types';
import {
  buildLinkGraph,
  extractBodyLinks,
  KBNOTE_SCHEME,
  KBUNRESOLVED_SCHEME,
  resolveNoteHref,
  transformWikiLinks
} from '../wiki-links';

/** 测试用固定 UUID（UUID_PATTERN 合法形态） */
const ID_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const ID_B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const ID_C = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const ID_STALE = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';

/** 构造最小笔记对象（工厂函数：每次调用产新数组/新对象，规避单条目缓存干扰） */
function makeNote(id: string, title: string, body: string, type: NoteType = 'note'): Note {
  return {
    meta: {
      id,
      type,
      title,
      tags: [],
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-02T03:04:05.000Z'
    },
    body,
    relativePath: `notes/${id}.md`
  };
}

describe('extractBodyLinks · wiki 链接提取', () => {
  it('[[标题]] 提取：kind/target/anchorText/orderIndex/lineIndex', () => {
    const raws = extractBodyLinks('详见 [[笔记B]] 了解');
    expect(raws).toHaveLength(1);
    expect(raws[0]).toMatchObject({ kind: 'wiki', target: '笔记B', anchorText: '笔记B', orderIndex: 0, lineIndex: 0 });
  });

  it('![[嵌入块]] 排除（前一字符为 ! 不提取，保留字面）', () => {
    expect(extractBodyLinks('![[笔记B]]')).toHaveLength(0);
    expect(extractBodyLinks('前文 ![[笔记B]] 后文')).toHaveLength(0);
  });

  it('[[x|y]] 别名语法不提取（含 | 即跳过，UNCLEAR-1）', () => {
    expect(extractBodyLinks('[[笔记B|别名]]')).toHaveLength(0);
    expect(extractBodyLinks('[[笔记B|别名]] [[笔记C]]')).toHaveLength(1); // 普通链接仍提取
  });

  it('多链接 orderIndex 同类内从 0 起连续', () => {
    const raws = extractBodyLinks('[[A]] 与 [[B]] 与 [[A]]');
    expect(raws.map((r) => r.target)).toEqual(['A', 'B', 'A']);
    expect(raws.map((r) => r.orderIndex)).toEqual([0, 1, 2]);
  });

  it('wiki 与 Markdown 各自独立计数（同类内从 0 起）', () => {
    const raws = extractBodyLinks(`[[A]] 和 [x](notes/${ID_B}.md) 和 [[B]] 和 [y](notes/${ID_C}.md)`);
    const wiki = raws.filter((r) => r.kind === 'wiki');
    const md = raws.filter((r) => r.kind === 'markdown');
    expect(wiki.map((r) => r.orderIndex)).toEqual([0, 1]);
    expect(md.map((r) => r.orderIndex)).toEqual([0, 1]);
  });

  it('lineIndex 为命中行号（多行文档）', () => {
    const raws = extractBodyLinks('第一行\n第二行 [[笔记B]]\n第三行');
    expect(raws).toHaveLength(1);
    expect(raws[0].lineIndex).toBe(1);
  });
});

describe('extractBodyLinks · Markdown 链接与排除口径', () => {
  it('UUID basename / notes/ 段 / ./ 与 ../ 变体均提取为目标原文', () => {
    const raws = extractBodyLinks(`[一](${ID_B}.md) [二](notes/${ID_C}.md) [三](./${ID_B}.md) [四](../notes/${ID_C}.md)`);
    expect(raws.map((r) => r.target)).toEqual([`${ID_B}.md`, `notes/${ID_C}.md`, `./${ID_B}.md`, `../notes/${ID_C}.md`]);
    expect(raws.every((r) => r.kind === 'markdown')).toBe(true);
  });

  it('锚文本提取（[锚文本](目标) 的锚文本）', () => {
    const raws = extractBodyLinks(`[点击这里](notes/${ID_B}.md)`);
    expect(raws[0].anchorText).toBe('点击这里');
  });

  it('图片语法整体排除（! 前缀）', () => {
    expect(extractBodyLinks(`![alt](notes/${ID_B}.md)`)).toHaveLength(0);
    expect(extractBodyLinks('![alt](media/images/x.png)')).toHaveLength(0);
  });

  it('外链排除（http/https/mailto 等 scheme）', () => {
    expect(extractBodyLinks('[a](http://example.com) [b](https://example.com) [c](mailto:x@y.z)')).toHaveLength(0);
  });

  it('页内锚点排除（# 前缀）', () => {
    expect(extractBodyLinks('[a](#section) [b](#)')).toHaveLength(0);
  });

  it('代码围栏排除（``` 与 ~~~；闭围栏须同字符且长度 ≥ 开围栏）', () => {
    expect(extractBodyLinks('```\n[[A]]\n```')).toHaveLength(0);
    expect(extractBodyLinks('~~~\n[[A]]\n~~~')).toHaveLength(0);
    // 闭围栏字符不同不闭合：[[A]] 与 [[B]] 均在围栏内
    expect(extractBodyLinks('```\n[[A]]\n~~~\n[[B]]\n```')).toHaveLength(0);
    // 开围栏长度 4：长度 3 的 ~ 不闭合，长度 4 的 ` 才闭合
    expect(extractBodyLinks('````\n[[A]]\n~~~\n[[B]]\n````')).toHaveLength(0);
    // 未闭合围栏至文档尾：后续行全部排除
    expect(extractBodyLinks('```\n[[A]]\n[[B]]')).toHaveLength(0);
  });

  it('围栏外行正常提取（围栏状态机正确退出）', () => {
    const raws = extractBodyLinks('```\ncode\n```\n[[A]]');
    expect(raws).toHaveLength(1);
    expect(raws[0].target).toBe('A');
    expect(raws[0].lineIndex).toBe(3);
  });

  it('行内代码成对反引号排除', () => {
    expect(extractBodyLinks('`[[A]]`')).toHaveLength(0);
    expect(extractBodyLinks('见 `[[A]]` 与 [[B]]')).toHaveLength(1); // 仅 B
    expect(extractBodyLinks('``[A](x.md)``')).toHaveLength(0);
  });

  it('行内代码未闭合反引号至行尾视为代码（保守口径）', () => {
    expect(extractBodyLinks('文本 ` [[A]]')).toHaveLength(0);
    expect(extractBodyLinks('[[A]] 后 ` [[B]]')).toHaveLength(1); // 仅 A（反引号在行中后）
  });
});

describe('buildLinkGraph · 引用图构建', () => {
  it('titleToId / noteIds / ambiguousTitles 三集正确', () => {
    const notes = [makeNote(ID_A, '笔记A', ''), makeNote(ID_B, '笔记B', '')];
    const graph = buildLinkGraph(notes);
    expect(graph.titleToId.get('笔记A')).toBe(ID_A);
    expect(graph.titleToId.get('笔记B')).toBe(ID_B);
    expect(graph.noteIds.has(ID_A)).toBe(true);
    expect(graph.ambiguousTitles.size).toBe(0);
  });

  it('重名标题入 ambiguousTitles 且不入 titleToId', () => {
    const notes = [makeNote(ID_A, '重复标题', ''), makeNote(ID_B, '重复标题', ''), makeNote(ID_C, '其他', '')];
    const graph = buildLinkGraph(notes);
    expect(graph.ambiguousTitles.has('重复标题')).toBe(true);
    expect(graph.titleToId.has('重复标题')).toBe(false);
  });

  it('出链/入链映射正确（A 链 B → outBySource[A] 与 inByTarget[B]）', () => {
    const notes = [makeNote(ID_A, '笔记A', '详见 [[笔记B]]'), makeNote(ID_B, '笔记B', '')];
    const graph = buildLinkGraph(notes);
    const out = graph.outBySource.get(ID_A) ?? [];
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ targetId: ID_B, kind: 'wiki', orderIndex: 0 });
    const inb = graph.inByTarget.get(ID_B) ?? [];
    expect(inb).toHaveLength(1);
    expect(inb[0]).toMatchObject({ sourceId: ID_A, sourceTitle: '笔记A', sourceType: 'note' });
  });

  it('自引用在出链与入链两节均出现（忠实口径，UNCLEAR-2）', () => {
    const notes = [makeNote(ID_A, '笔记A', '链接自己 [[笔记A]]')];
    const graph = buildLinkGraph(notes);
    expect(graph.outBySource.get(ID_A)).toHaveLength(1);
    const inb = graph.inByTarget.get(ID_A) ?? [];
    expect(inb).toHaveLength(1);
    expect(inb[0].sourceId).toBe(ID_A);
  });

  it('空库 → 空图', () => {
    const graph = buildLinkGraph([]);
    expect(graph.noteIds.size).toBe(0);
    expect(graph.titleToId.size).toBe(0);
    expect(graph.outBySource.size).toBe(0);
    expect(graph.inByTarget.size).toBe(0);
  });

  it('标题 trim 精确命中（[[  笔记B  ]] 解析成功）', () => {
    const notes = [makeNote(ID_A, '笔记A', '[[  笔记B  ]]'), makeNote(ID_B, '笔记B', '')];
    const graph = buildLinkGraph(notes);
    expect(graph.outBySource.get(ID_A)?.[0]?.targetId).toBe(ID_B);
  });

  it('重名歧义不建链（宁缺勿错：出链为空）', () => {
    const notes = [
      makeNote(ID_A, '笔记A', '[[重复标题]]'),
      makeNote(ID_B, '重复标题', ''),
      makeNote(ID_C, '重复标题', '')
    ];
    const graph = buildLinkGraph(notes);
    expect(graph.outBySource.get(ID_A)).toBeUndefined();
  });

  it('未解析标题不建链（目标不存在）', () => {
    const notes = [makeNote(ID_A, '笔记A', '[[不存在]]')];
    const graph = buildLinkGraph(notes);
    expect(graph.outBySource.get(ID_A)).toBeUndefined();
  });

  it('大小写敏感口径（[[abc]] 不命中标题 ABC）', () => {
    const notes = [makeNote(ID_A, '笔记A', '[[abc]]'), makeNote(ID_B, 'ABC', '')];
    const graph = buildLinkGraph(notes);
    expect(graph.outBySource.get(ID_A)).toBeUndefined();
  });

  it('Markdown 目标解析：UUID basename / notes/ 段 / ./ 与 ../ 变体', () => {
    const notes = [
      makeNote(ID_A, '笔记A', `[一](${ID_B}.md) [二](notes/${ID_C}.md) [三](./${ID_B}.md) [四](../notes/${ID_C}.md)`),
      makeNote(ID_B, '笔记B', ''),
      makeNote(ID_C, '笔记C', '')
    ];
    const graph = buildLinkGraph(notes);
    const out = graph.outBySource.get(ID_A) ?? [];
    expect(out.map((l) => l.targetId)).toEqual([ID_B, ID_C, ID_B, ID_C]);
    // 反向：B 与 C 各收 2 条入链
    expect(graph.inByTarget.get(ID_B)).toHaveLength(2);
    expect(graph.inByTarget.get(ID_C)).toHaveLength(2);
  });

  it('Markdown 目标不存在不建链（陈旧 id 剔除）', () => {
    const notes = [makeNote(ID_A, '笔记A', `[陈旧](${ID_STALE}.md) [存在](notes/${ID_B}.md)`, ), makeNote(ID_B, '笔记B', '')];
    const graph = buildLinkGraph(notes);
    const out = graph.outBySource.get(ID_A) ?? [];
    expect(out).toHaveLength(1);
    expect(out[0].targetId).toBe(ID_B);
  });

  it('媒体路径与外链不建链', () => {
    const notes = [makeNote(ID_A, '笔记A', `[图](media/images/x.png) [外](https://example.com)`)];
    const graph = buildLinkGraph(notes);
    expect(graph.outBySource.get(ID_A)).toBeUndefined();
  });

  it('excerpt 为命中行纯文本摘录（剥离语法；超 80 码点截断加「…」）', () => {
    const longLine = `详见 [[笔记B]] ${'长'.repeat(120)}`;
    const notes = [makeNote(ID_A, '笔记A', `# 标题\n${longLine}`), makeNote(ID_B, '笔记B', '')];
    const graph = buildLinkGraph(notes);
    const out = graph.outBySource.get(ID_A) ?? [];
    expect(out).toHaveLength(1);
    const chars = Array.from(out[0].excerpt);
    expect(chars.length).toBeLessThanOrEqual(81); // 80 码点 + 「…」
    if (chars.length === 81) expect(out[0].excerpt.endsWith('…')).toBe(true);
    // 剥离语法后不含标题记号与链接括号残渣（extractPreviewText 口径）
    expect(out[0].excerpt).not.toContain('#');
  });

  it('单条目引用缓存：引用相同返回同一对象（O(1)），新引用重算', () => {
    const notes = [makeNote(ID_A, '笔记A', '[[笔记B]]'), makeNote(ID_B, '笔记B', '')];
    const g1 = buildLinkGraph(notes);
    const g2 = buildLinkGraph(notes);
    expect(g1).toBe(g2); // 同引用直返缓存
    const notesCopy = [...notes]; // 新数组引用（watcher 刷新语义）
    const g3 = buildLinkGraph(notesCopy);
    expect(g3).not.toBe(g1);
    expect(g3.titleToId.get('笔记B')).toBe(ID_B); // 重算结果一致
  });
});

describe('transformWikiLinks · fence 感知预处理', () => {
  it('已解析 wiki 链接替换为 kbnote:// 合成 Markdown 链接', () => {
    const notes = [makeNote(ID_A, '笔记A', ''), makeNote(ID_B, '笔记B', '')];
    const graph = buildLinkGraph(notes);
    expect(transformWikiLinks('详见 [[笔记B]] 了解', graph)).toBe(`详见 [笔记B](${KBNOTE_SCHEME}${ID_B}) 了解`);
  });

  it('多处出现全部替换；标题含空格正常', () => {
    const notes = [makeNote(ID_A, '笔记A', ''), makeNote(ID_B, 'My Note', '')];
    const graph = buildLinkGraph(notes);
    const out = transformWikiLinks('[[My Note]] 与 [[My Note]]', graph);
    expect(out).toBe(`[My Note](${KBNOTE_SCHEME}${ID_B}) 与 [My Note](${KBNOTE_SCHEME}${ID_B})`);
  });

  // 受控更新（批次 5-2 C45，D2/UNCLEAR-16 登记例外）：「保留字面」契约升级为
  // 「保留字面 + 未解析样式」——未解析且无重名合成 kbunresolved:// 标记链接（点击创建入口）
  it('未解析合成 kbunresolved:// 标记链接（C45 契约升级；不造 kbnote 假链）', () => {
    const notes = [makeNote(ID_A, '笔记A', '')];
    const graph = buildLinkGraph(notes);
    expect(transformWikiLinks('[[不存在]]', graph)).toBe(
      `[不存在](${KBUNRESOLVED_SCHEME}${encodeURIComponent('不存在')})`
    );
    // 内文本 trim 归一（与解析口径一致）
    expect(transformWikiLinks('[[  不存在  ]]', graph)).toBe(
      `[不存在](${KBUNRESOLVED_SCHEME}${encodeURIComponent('不存在')})`
    );
  });

  it('重名歧义保留字面', () => {
    const notes = [makeNote(ID_A, '笔记A', '[[重复]]'), makeNote(ID_B, '重复', ''), makeNote(ID_C, '重复', '')];
    const graph = buildLinkGraph(notes);
    expect(transformWikiLinks('[[重复]]', graph)).toBe('[[重复]]');
  });

  it('代码围栏内零替换（``` 与 ~~~）', () => {
    const notes = [makeNote(ID_A, '笔记A', ''), makeNote(ID_B, '笔记B', '')];
    const graph = buildLinkGraph(notes);
    const fence = '```';
    const expected = `${fence}\n[[笔记B]]\n${fence}\n[笔记B](${KBNOTE_SCHEME}${ID_B})`;
    expect(transformWikiLinks(`${fence}\n[[笔记B]]\n${fence}\n[[笔记B]]`, graph)).toBe(expected);
    expect(transformWikiLinks('~~~\n[[笔记B]]\n~~~', graph)).toBe('~~~\n[[笔记B]]\n~~~');
  });

  it('行内代码内零替换', () => {
    const notes = [makeNote(ID_A, '笔记A', ''), makeNote(ID_B, '笔记B', '')];
    const graph = buildLinkGraph(notes);
    expect(transformWikiLinks('`[[笔记B]]`', graph)).toBe('`[[笔记B]]`');
    expect(transformWikiLinks('见 `[[笔记B]]` 与 [[笔记B]]', graph)).toBe(`见 \`[[笔记B]]\` 与 [笔记B](${KBNOTE_SCHEME}${ID_B})`);
  });

  it('![[嵌入块]] 与 [[x|y]] 别名保留字面', () => {
    const notes = [makeNote(ID_A, '笔记A', ''), makeNote(ID_B, '笔记B', '')];
    const graph = buildLinkGraph(notes);
    expect(transformWikiLinks('![[笔记B]]', graph)).toBe('![[笔记B]]');
    expect(transformWikiLinks('[[笔记B|别名]]', graph)).toBe('[[笔记B|别名]]');
  });

  it('Markdown 链接不被预处理触碰（仅 wiki 语法替换）', () => {
    const notes = [makeNote(ID_A, '笔记A', ''), makeNote(ID_B, '笔记B', '')];
    const graph = buildLinkGraph(notes);
    const md = `[x](notes/${ID_B}.md)`;
    expect(transformWikiLinks(md, graph)).toBe(md);
  });
});

describe('resolveNoteHref · a 组件拦截判定', () => {
  const notes = [makeNote(ID_A, '笔记A', ''), makeNote(ID_B, '笔记B', '')];
  const graph = buildLinkGraph([...notes]);

  it('UUID basename / notes/ 段 / ./ 与 ../ 变体命中返回 id', () => {
    expect(resolveNoteHref(`${ID_B}.md`, graph)).toBe(ID_B);
    expect(resolveNoteHref(`notes/${ID_B}.md`, graph)).toBe(ID_B);
    expect(resolveNoteHref(`./${ID_B}.md`, graph)).toBe(ID_B);
    expect(resolveNoteHref(`../notes/${ID_B}.md`, graph)).toBe(ID_B);
  });

  it('外链 / 锚点 / 媒体路径 / kbnote:// / 空串 → null', () => {
    expect(resolveNoteHref('https://example.com', graph)).toBeNull();
    expect(resolveNoteHref('http://example.com', graph)).toBeNull();
    expect(resolveNoteHref('mailto:x@y.z', graph)).toBeNull();
    expect(resolveNoteHref('#section', graph)).toBeNull();
    expect(resolveNoteHref('media/images/x.png', graph)).toBeNull();
    expect(resolveNoteHref(`${KBNOTE_SCHEME}${ID_B}`, graph)).toBeNull(); // 分支①单独处理
    expect(resolveNoteHref('', graph)).toBeNull();
  });

  it('目标不存在（陈旧 id）→ null', () => {
    expect(resolveNoteHref(`notes/${ID_STALE}.md`, graph)).toBeNull();
    expect(resolveNoteHref(`${ID_STALE}.md`, graph)).toBeNull();
  });
});

describe('零侵入验收（设计 1.4.4 / T01 完成判定 2）', () => {
  it('解析/反链/预处理全程零写文件：fixtures 库 notes/*.md 字节 hash 前后不变', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'kb-wiki-zero-'));
    try {
      // fixtures 库：两篇笔记落盘（含 wiki 与 Markdown 链接的正文）
      await mkdir(join(dir, 'notes'), { recursive: true });
      const bodyA = `正文 [[笔记B]] 与 [x](notes/${ID_B}.md)\n第二行 [[笔记B]]`;
      const bodyB = '被链接的笔记，无出链';
      const fileA = `---\nid: ${ID_A}\ntype: note\ntitle: 笔记A\ntags: []\ncreatedAt: 2026-01-01T00:00:00.000Z\nupdatedAt: 2026-01-02T00:00:00.000Z\n---\n\n${bodyA}\n`;
      const fileB = `---\nid: ${ID_B}\ntype: note\ntitle: 笔记B\ntags: []\ncreatedAt: 2026-01-01T00:00:00.000Z\nupdatedAt: 2026-01-02T00:00:00.000Z\n---\n\n${bodyB}\n`;
      await writeFile(join(dir, 'notes', `${ID_A}.md`), fileA, 'utf8');
      await writeFile(join(dir, 'notes', `${ID_B}.md`), fileB, 'utf8');

      const hashAll = async (): Promise<string> => {
        const hash = createHash('sha256');
        for (const name of [`${ID_A}.md`, `${ID_B}.md`]) {
          const bytes = await readFile(join(dir, 'notes', name));
          hash.update(bytes);
        }
        return hash.digest('hex');
      };
      const before = await hashAll();

      // 内存镜像笔记（与落盘内容同构）——解析/反链/预处理全链路
      const notes = [makeNote(ID_A, '笔记A', bodyA), makeNote(ID_B, '笔记B', bodyB)];
      const bodyASnapshot = notes[0].body;
      const graph = buildLinkGraph(notes);
      // 第一行 wiki + Markdown 各一条、第二行 wiki 一条 = 3 条出链（全部可解析）
      expect(graph.outBySource.get(ID_A)).toHaveLength(3);
      expect(graph.inByTarget.get(ID_B)).toHaveLength(3);
      transformWikiLinks(notes[0].body, graph);
      extractBodyLinks(notes[0].body);

      const after = await hashAll();
      expect(after).toBe(before); // 零写文件
      expect(notes[0].body).toBe(bodyASnapshot); // 入参笔记对象零突变
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});

describe('C45 未解析判定六态（0.13.0 批次 5-2 T06，D2——transformWikiLinks 输出断言钉死）', () => {
  const UNRESOLVED = (title: string): string => `[${title}](${KBUNRESOLVED_SCHEME}${encodeURIComponent(title)})`;

  it('① 不存在（库内完全无此标题）→ kbunresolved 合成标记链接', () => {
    const notes = [makeNote(ID_A, '笔记A', '')];
    const graph = buildLinkGraph(notes);
    expect(transformWikiLinks('[[某概念]]', graph)).toBe(UNRESOLVED('某概念'));
  });

  it('② 唯一已解析 → kbnote 合成链接（既有行为零回归）', () => {
    const notes = [makeNote(ID_A, '笔记A', ''), makeNote(ID_B, '笔记B', '')];
    const graph = buildLinkGraph(notes);
    expect(transformWikiLinks('[[笔记B]]', graph)).toBe(`[笔记B](${KBNOTE_SCHEME}${ID_B})`);
  });

  it('③ 重名歧义 → 字面保留不可点击（宁缺勿错——点击创建仅对「库内完全无此标题」生效）', () => {
    const notes = [makeNote(ID_A, '重复', ''), makeNote(ID_B, '重复', '')];
    const graph = buildLinkGraph(notes);
    expect(transformWikiLinks('[[重复]]', graph)).toBe('[[重复]]');
  });

  it('④ 别名 [[x|y]] → 字面保留（提取侧别名不提取口径延续，点击创建范围外）', () => {
    const notes = [makeNote(ID_A, '笔记A', '')];
    const graph = buildLinkGraph(notes);
    expect(transformWikiLinks('[[不存在|别名]]', graph)).toBe('[[不存在|别名]]');
  });

  it('⑤ 代码围栏内 → 字面保留（围栏排除口径零改动）', () => {
    const notes = [makeNote(ID_A, '笔记A', '')];
    const graph = buildLinkGraph(notes);
    const fenced = ['```', '[[某概念]]', '```'].join('\n');
    expect(transformWikiLinks(fenced, graph)).toBe(fenced);
    expect(transformWikiLinks('`[[某概念]]`', graph)).toBe('`[[某概念]]`');
  });

  it('⑥ ![[ 嵌入块 → 字面保留（嵌入块范围外口径零改动）', () => {
    const notes = [makeNote(ID_A, '笔记A', '')];
    const graph = buildLinkGraph(notes);
    expect(transformWikiLinks('![[某概念]]', graph)).toBe('![[某概念]]');
  });

  it('混合形态：可解析/未解析/歧义同篇并存各自口径', () => {
    const notes = [makeNote(ID_A, '笔记A', ''), makeNote(ID_B, '笔记B', ''), makeNote(ID_C, '重复', ''), makeNote('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', '重复', '')];
    const graph = buildLinkGraph(notes);
    const out = transformWikiLinks('[[笔记B]] [[某概念]] [[重复]]', graph);
    expect(out).toBe(`[笔记B](${KBNOTE_SCHEME}${ID_B}) ${UNRESOLVED('某概念')} [[重复]]`);
  });
});
