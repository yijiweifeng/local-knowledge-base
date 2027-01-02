/**
 * kbSafeUrlTransform 白名单扩展纯函数单测（0.13.0 BugFix · C01 内链/C45 点击创建修复；node 环境零 DOM）：
 * 站内协议（kbnote:// / kbunresolved://）原样放行、大小写不敏感；
 * 相对路径 / #fragment / 默认白名单协议（http/https/irc/ircs/mailto/xmpp）与
 * defaultUrlTransform 逐例一致（组合复用实证）；
 * 危险协议（javascript:/data:/vbscript:）阻断为 ''；
 * 空串安全；transformWikiLinks 合成产物 → 消毒 → href 保留的字符串级链路断言
 * （a 组件分支命中的集成语义替代——无 jsdom 基建）。
 */
import { describe, it, expect } from 'vitest';
import { defaultUrlTransform } from 'react-markdown';
import type { Note, NoteType } from '../../../shared/types';
import { buildLinkGraph, KBNOTE_SCHEME, KBUNRESOLVED_SCHEME, transformWikiLinks } from '../../../shared/wiki-links';
import { kbSafeUrlTransform } from '../url-sanitize';

/** 测试用固定 UUID（UUID_PATTERN 合法形态） */
const ID_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const ID_B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

/** 构造最小笔记对象（同 wiki-links.test 工厂口径） */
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

describe('kbSafeUrlTransform · 站内自定义协议放行', () => {
  it('kbnote://<uuid> 原样返回（C01 内链合成 href 完整到达 a 组件分支①）', () => {
    const url = `${KBNOTE_SCHEME}${ID_A}`;
    expect(kbSafeUrlTransform(url)).toBe(url);
  });

  it('kbnote://<encodeURIComponent(含特殊字符 id)> 原样返回', () => {
    const url = `${KBNOTE_SCHEME}${encodeURIComponent('a b&c=d')}`;
    expect(kbSafeUrlTransform(url)).toBe(url);
  });

  it('kbunresolved://<encodeURIComponent(中文标题)> 原样返回（C45 点击创建合成 href）', () => {
    const title = '未解析的中文标题';
    const url = `${KBUNRESOLVED_SCHEME}${encodeURIComponent(title)}`;
    expect(kbSafeUrlTransform(url)).toBe(url);
  });

  it('协议大小写不敏感：KBNOTE:// / KbUnresolved:// 亦放行（默认 safeProtocol /i 同口径）', () => {
    expect(kbSafeUrlTransform(`KBNOTE://${ID_A}`)).toBe(`KBNOTE://${ID_A}`);
    expect(kbSafeUrlTransform(`KBUNRESOLVED://${encodeURIComponent('标题')}`)).toBe(
      `KBUNRESOLVED://${encodeURIComponent('标题')}`
    );
    expect(kbSafeUrlTransform('KbNote://x')).toBe('KbNote://x');
  });

  it('仅前缀命中即放行：kbnote 系路径不二次校验（a 组件分支内再解码，宁宽勿错）', () => {
    expect(kbSafeUrlTransform(`${KBNOTE_SCHEME}${ID_B}`)).toBe(`${KBNOTE_SCHEME}${ID_B}`);
  });
});

describe('kbSafeUrlTransform · 非站内协议与 defaultUrlTransform 一致（组合复用实证）', () => {
  const sharedCases: string[] = [
    // 相对路径（transformWikiLinks 分支② 的 notes/<id>.md、媒体资源等）
    'notes/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.md',
    'media/2026/photo.png',
    'media/video/demo.mp4',
    './relative/path.md',
    '#fragment-only',
    '#section-2',
    // 默认白名单协议
    'https://example.com/a?b=1#c',
    'http://example.com',
    'mailto:dev@example.com',
    'ircs://irc.example.com',
    'xmpp:user@example.com',
    // 危险协议（阻断）
    'javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:msgbox(1)',
    'file:///c:/windows/win.ini',
    // 边界形态
    '',
    'no-colon-here',
    'path/with:colon/inside', // colon 在 slash 之后 → 相对路径放行
    'q?x=1:y', // colon 在 questionMark 之后 → 相对路径放行
    'f#x:1' // colon 在 numberSign 之后 → 相对路径放行
  ];

  it.each(sharedCases)('「%s」与 defaultUrlTransform 输出逐字节一致', (url) => {
    expect(kbSafeUrlTransform(url)).toBe(defaultUrlTransform(url));
  });

  it('危险协议阻断为空串（与默认行为一致）', () => {
    expect(kbSafeUrlTransform('javascript:alert(1)')).toBe('');
    expect(kbSafeUrlTransform('data:text/html;base64,PHNjcmlwdD4=')).toBe('');
    expect(kbSafeUrlTransform('vbscript:msgbox(1)')).toBe('');
  });

  it('空串安全返回（不抛异常）', () => {
    expect(kbSafeUrlTransform('')).toBe('');
  });
});

describe('kbSafeUrlTransform · 字符串级链路断言（transformWikiLinks → 消毒 → href 保留）', () => {
  it('wiki 内链合成 kbnote:// href 经消毒后完整保留（a 组件分支① startsWith 可命中）', () => {
    const notes: Note[] = [
      makeNote(ID_A, '笔记甲', '正文甲'),
      makeNote(ID_B, '笔记乙', `参见 [[笔记甲]] 与 [[未存在的标题]]`)
    ];
    const graph = buildLinkGraph(notes);
    const rendered = transformWikiLinks('参见 [[笔记甲]] 与 [[未存在的标题]]', graph);

    // 合成产物含两协议链接
    const kbnoteMatch = rendered.match(/\]\((kbnote:\/\/[^)]+)\)/);
    const unresolvedMatch = rendered.match(/\]\((kbunresolved:\/\/[^)]+)\)/);
    expect(kbnoteMatch).not.toBeNull();
    expect(unresolvedMatch).not.toBeNull();

    // 消毒后 href 原样保留 → a 组件 startsWith(KBNOTE_SCHEME) / startsWith(KBUNRESOLVED_SCHEME) 必命中
    const kbnoteHref = kbnoteMatch![1];
    const unresolvedHref = unresolvedMatch![1];
    expect(kbSafeUrlTransform(kbnoteHref)).toBe(kbnoteHref);
    expect(kbSafeUrlTransform(unresolvedHref)).toBe(unresolvedHref);
    expect(kbSafeUrlTransform(kbnoteHref).startsWith(KBNOTE_SCHEME)).toBe(true);
    expect(kbSafeUrlTransform(unresolvedHref).startsWith(KBUNRESOLVED_SCHEME)).toBe(true);

    // 解码往返：a 组件 decodeURIComponent 语义可还原目标 id / 中文标题
    expect(decodeURIComponent(kbnoteHref.slice(KBNOTE_SCHEME.length))).toBe(ID_A);
    expect(decodeURIComponent(unresolvedHref.slice(KBUNRESOLVED_SCHEME.length))).toBe('未存在的标题');
  });

  it('回归对照：默认消毒下同链路 href 被剥离为空串（缺陷根因钉死）', () => {
    const notes: Note[] = [
      makeNote(ID_A, '笔记甲', '正文甲'),
      makeNote(ID_B, '笔记乙', '参见 [[笔记甲]]')
    ];
    const graph = buildLinkGraph(notes);
    const rendered = transformWikiLinks('参见 [[笔记甲]]', graph);
    const href = rendered.match(/\]\((kbnote:\/\/[^)]+)\)/)![1];
    // 默认实现剥离（复现缺陷）；扩展实现保留（修复生效）
    expect(defaultUrlTransform(href)).toBe('');
    expect(kbSafeUrlTransform(href)).toBe(href);
  });
});