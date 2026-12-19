/**
 * MarkdownConverter 单元测试（设计 1.10 / 1.16）：
 * 四类笔记（note/link/video/music）的媒体写法互转、HTML 块包裹、标题与标签清洗、
 * 占位与结果条目、思源导出的 front-matter 剥离、siyuan:// 降级、文档 ID 生成，
 * 以及 T02 完成判定第 2 条（本文件不 import 任何做 IO 的模块——以源码 import 列表断言）。
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { SIYUAN_DOC_ID_PATTERN } from '../../../shared/constants';
import {
  composeSiyuanBody,
  extractLocalMediaRefs,
  extractRemoteAssetRefs,
  fromSiyuanMarkdown,
  newDocId,
  sanitizeDocTitle,
  sanitizeTags,
  toSiyuanMarkdown,
  type MediaMapping
} from '../siyuan-convert';

describe('toSiyuanMarkdown：本地 → 思源（四类笔记的媒体写法）', () => {
  it('note：图片引用替换为思源资源路径', () => {
    const media: MediaMapping[] = [{ localRel: 'media/images/n1-1.png', remotePath: 'assets/20261213/x.png' }];
    const r = toSiyuanMarkdown('看图：![示意图](media/images/n1-1.png)', media);
    expect(r.markdown).toBe('看图：![示意图](assets/20261213/x.png)');
    expect(r.mediaIncomplete).toBe(false);
    expect(r.issues).toHaveLength(0);
  });

  it('video：图片语法引用视频 → 独占一行的 <video> 块', () => {
    const media: MediaMapping[] = [{ localRel: 'media/videos/n1-1.mp4', remotePath: 'assets/20261213/v.mp4' }];
    const r = toSiyuanMarkdown('![](media/videos/n1-1.mp4)', media);
    expect(r.markdown).toBe('<video src="assets/20261213/v.mp4"></video>');
    expect(r.mediaIncomplete).toBe(false);
  });

  it('video：链接语法指向视频同样转 <video> 块', () => {
    const media: MediaMapping[] = [{ localRel: 'media/videos/n1-1.mp4', remotePath: 'assets/20261213/v.mp4' }];
    const r = toSiyuanMarkdown('[看视频](media/videos/n1-1.mp4)', media);
    expect(r.markdown).toBe('<video src="assets/20261213/v.mp4"></video>');
  });

  it('video：链接语法指向图片保持链接（不转块）', () => {
    const media: MediaMapping[] = [{ localRel: 'media/images/n1-1.png', remotePath: 'assets/20261213/x.png' }];
    const r = toSiyuanMarkdown('[附图](media/images/n1-1.png)', media);
    expect(r.markdown).toBe('[附图](assets/20261213/x.png)');
  });

  it('music：音频引用转 <audio> 块', () => {
    const media: MediaMapping[] = [{ localRel: 'media/audio/n1-1.mp3', remotePath: 'assets/20261213/a.mp3' }];
    const r = toSiyuanMarkdown('![](media/audio/n1-1.mp3)', media);
    expect(r.markdown).toBe('<audio src="assets/20261213/a.mp3"></audio>');
  });

  it('上传失败：原位置留「图片缺失」占位、标 mediaIncomplete 并列入结果', () => {
    const media: MediaMapping[] = [{ localRel: 'media/images/n1-1.png', error: '上传失败：磁盘已满' }];
    const r = toSiyuanMarkdown('![图](media/images/n1-1.png)', media);
    expect(r.markdown).toBe('> 图片缺失：media/images/n1-1.png（上传失败：磁盘已满）');
    expect(r.mediaIncomplete).toBe(true);
    expect(r.issues.some((s) => s.includes('图片缺失') && s.includes('磁盘已满'))).toBe(true);
  });

  it('上传失败不连坐：同一篇其他内容原样保留', () => {
    const media: MediaMapping[] = [{ localRel: 'media/images/n1-1.png', error: '网络中断' }];
    const r = toSiyuanMarkdown('正文段落\n\n![图](media/images/n1-1.png)\n\n结尾段落', media);
    expect(r.markdown).toContain('正文段落');
    expect(r.markdown).toContain('结尾段落');
    expect(r.markdown).toContain('> 图片缺失：media/images/n1-1.png（网络中断）');
  });

  it('未提供映射的本地媒体引用：占位并标「原因未知」', () => {
    const r = toSiyuanMarkdown('![图](media/images/n1-1.png)', []);
    expect(r.markdown).toBe('> 图片缺失：media/images/n1-1.png（原因未知）');
    expect(r.mediaIncomplete).toBe(true);
  });

  it('file:// 外部引用的视频：原样保留为文本 + 一行外部引用说明', () => {
    const r = toSiyuanMarkdown('[外部视频](file:///F:/videos/demo.mp4)', []);
    expect(r.markdown).toBe('[外部视频](file:///F:/videos/demo.mp4)\n> 该视频为外部引用，未同步');
    expect(r.issues.some((s) => s.includes('外部引用'))).toBe(true);
    expect(r.mediaIncomplete).toBe(false);
  });

  it('http(s) 外链原样保留', () => {
    const r = toSiyuanMarkdown('![网图](https://example.com/a.png) [站](https://example.com)', []);
    expect(r.markdown).toBe('![网图](https://example.com/a.png) [站](https://example.com)');
    expect(r.issues).toHaveLength(0);
  });
});

describe('toSiyuanMarkdown：原始 HTML 块包裹', () => {
  it('不以 <div/<video/<audio/<iframe 开头的块整包进 <div>', () => {
    const r = toSiyuanMarkdown('前文\n<span>原始</span>\n后文', []);
    expect(r.markdown).toBe('前文\n<div>\n<span>原始</span>\n</div>\n后文');
    expect(r.issues.some((s) => s.includes('HTML'))).toBe(true);
  });

  it('多行 HTML 块整体包裹一次', () => {
    const r = toSiyuanMarkdown('<table>\n<tr><td>1</td></tr>\n</table>', []);
    expect(r.markdown).toBe('<div>\n<table>\n<tr><td>1</td></tr>\n</table>\n</div>');
  });

  it('<div>/<video>/<audio>/<iframe> 开头的块不包裹', () => {
    for (const src of ['<div>x</div>', '<video src="a"></video>', '<audio src="a"></audio>', '<iframe src="a"></iframe>']) {
      const r = toSiyuanMarkdown(src, []);
      expect(r.markdown).toBe(src);
    }
  });

  it('普通 Markdown 不受影响', () => {
    const src = '# 标题\n\n- 列表\n\n**粗体**';
    expect(toSiyuanMarkdown(src, []).markdown).toBe(src);
  });
});

describe('composeSiyuanBody：link 类型的 url 与摘要', () => {
  it('正文首行 [原文链接](url)，摘要在其下作引用块', () => {
    const r = composeSiyuanBody({ type: 'link', body: '正文内容', url: 'https://e.com/a', summary: '摘要一句话' });
    expect(r).toBe('[原文链接](https://e.com/a)\n> 摘要一句话\n\n正文内容');
  });

  it('多行摘要逐行成引用块', () => {
    const r = composeSiyuanBody({ type: 'link', body: '', url: 'https://e.com/a', summary: '第一行\n第二行' });
    expect(r).toBe('[原文链接](https://e.com/a)\n> 第一行\n> 第二行');
  });

  it('无 url 无摘要时原样返回', () => {
    expect(composeSiyuanBody({ type: 'link', body: '正文' })).toBe('正文');
  });

  it('非 link 类型原样返回（即使带 url）', () => {
    expect(composeSiyuanBody({ type: 'note', body: '正文', url: 'https://e.com/a' })).toBe('正文');
  });
});

describe('fromSiyuanMarkdown：思源 → 本地', () => {
  it('思源导出的 front-matter 被剥离', () => {
    const r = fromSiyuanMarkdown('---\ntitle: 文档\ncustom-kb: x\n---\n\n正文内容', []);
    expect(r.markdown).toBe('正文内容');
  });

  it('图片：assets 引用 → 下载后的本地 media 路径', () => {
    const media: MediaMapping[] = [{ localRel: 'media/images/n1-1.png', remotePath: '/assets/20261213/x.png' }];
    const r = fromSiyuanMarkdown('![alt](assets/20261213/x.png)', media);
    expect(r.markdown).toBe('![](media/images/n1-1.png)');
    expect(r.mediaIncomplete).toBe(false);
  });

  it('视频：<video src="assets/…"> → 本地 media/videos 引用', () => {
    const media: MediaMapping[] = [{ localRel: 'media/videos/n1-1.mp4', remotePath: 'assets/20261213/v.mp4' }];
    const r = fromSiyuanMarkdown('<video src="assets/20261213/v.mp4"></video>', media);
    expect(r.markdown).toBe('![](media/videos/n1-1.mp4)');
  });

  it('音频：<audio src="assets/…"> → 本地 media/audio 引用', () => {
    const media: MediaMapping[] = [{ localRel: 'media/audio/n1-1.mp3', remotePath: 'assets/20261213/a.mp3' }];
    const r = fromSiyuanMarkdown('<audio src="assets/20261213/a.mp3"></audio>', media);
    expect(r.markdown).toBe('![](media/audio/n1-1.mp3)');
  });

  it('下载失败：原位置留占位并计入结果，不连坐其他内容（P0-19）', () => {
    const media: MediaMapping[] = [{ localRel: '', remotePath: 'assets/x.png', error: '下载失败：网络中断' }];
    const r = fromSiyuanMarkdown('段落一\n\n![图](assets/x.png)\n\n段落二', media);
    expect(r.markdown).toContain('段落一');
    expect(r.markdown).toContain('段落二');
    expect(r.markdown).toContain('> 媒体缺失：assets/x.png（下载失败：网络中断）');
    expect(r.mediaIncomplete).toBe(true);
    expect(r.issues.some((s) => s.includes('下载失败'))).toBe(true);
  });

  it('非媒体附件：原位置留「附件未同步」占位并列入结果', () => {
    const r = fromSiyuanMarkdown('[年度报告](assets/2026/report.pdf)', []);
    expect(r.markdown).toBe('> 附件未同步：report.pdf（本地知识库仅同步图片、视频、音频）');
    expect(r.mediaIncomplete).toBe(true);
    expect(r.issues.some((s) => s.includes('附件未同步') && s.includes('report.pdf'))).toBe(true);
  });

  it('siyuan:// 块引用：保留锚文本为可读文本并标 lossy', () => {
    const r = fromSiyuanMarkdown('见[某段](siyuan://blocks/20240101-abcdef1)结束', []);
    expect(r.markdown).toBe('见某段结束');
    expect(r.lossy).toBe(true);
    expect(r.issues.some((s) => s.includes('块引用'))).toBe(true);
  });

  it('无锚文本的 siyuan:// 引用：以「块引用 + 地址」保留', () => {
    const r = fromSiyuanMarkdown('[](siyuan://blocks/20240101-abcdef1)', []);
    expect(r.markdown).toBe('块引用 siyuan://blocks/20240101-abcdef1');
    expect(r.lossy).toBe(true);
  });

  it('http 外链与普通文本不受影响、不标 lossy', () => {
    const r = fromSiyuanMarkdown('见[站点](https://e.com/a)与 ![](https://e.com/b.png)', []);
    expect(r.markdown).toBe('见[站点](https://e.com/a)与 ![](https://e.com/b.png)');
    expect(r.lossy).toBe(false);
    expect(r.mediaIncomplete).toBe(false);
  });
});

describe('extractLocalMediaRefs / extractRemoteAssetRefs', () => {
  it('提取本地媒体引用：图片/视频/音频分类、按出现顺序去重、外链不收', () => {
    const src = [
      '![a](media/images/1.png)',
      '[v](media/videos/2.mp4)',
      '<audio src="media/audio/3.mp3"></audio>',
      '![a](media/images/1.png)',
      '[外](https://x/y.png)',
      '[文](file:///z/w.mp4)'
    ].join('\n');
    expect(extractLocalMediaRefs(src)).toEqual([
      { ref: 'media/images/1.png', kind: 'image' },
      { ref: 'media/videos/2.mp4', kind: 'video' },
      { ref: 'media/audio/3.mp3', kind: 'audio' }
    ]);
  });

  it('提取思源资源引用：/assets、./assets、assets 三种写法都认，按扩展名分类', () => {
    const src = '![a](assets/1.png) [b](/assets/2.pdf) <video src="./assets/3.mp4"></video> ![a](assets/1.png)';
    expect(extractRemoteAssetRefs(src)).toEqual([
      { remotePath: 'assets/1.png', kind: 'image' },
      { remotePath: '/assets/2.pdf', kind: 'other' },
      { remotePath: './assets/3.mp4', kind: 'video' }
    ]);
  });

  it('非 assets 路径与外链不收', () => {
    expect(extractRemoteAssetRefs('![a](media/x.png) [b](https://e/x.png)')).toEqual([]);
  });
});

describe('sanitizeDocTitle：标题清洗', () => {
  it('干净标题不调整', () => {
    const r = sanitizeDocTitle('正常标题');
    expect(r.title).toBe('正常标题');
    expect(r.adjusted).toBe(false);
    expect(r.issue).toBeUndefined();
    expect(r.fallbackTitle).toBeUndefined();
  });

  it('去零宽字符与私用区字符', () => {
    const r = sanitizeDocTitle('标\u200B题\uE000内容');
    expect(r.title).toBe('标题内容');
    expect(r.adjusted).toBe(true);
    expect(r.issue).toContain('不可见字符');
  });

  it('去首尾空白不算实质调整', () => {
    const r = sanitizeDocTitle('  空格  ');
    expect(r.title).toBe('空格');
    expect(r.adjusted).toBe(false);
  });

  it('`.` 与 `..` 用「未命名」', () => {
    expect(sanitizeDocTitle('.').title).toBe('未命名');
    expect(sanitizeDocTitle('..').title).toBe('未命名');
    expect(sanitizeDocTitle('.').adjusted).toBe(true);
  });

  it('空标题用「未命名」', () => {
    const r = sanitizeDocTitle('   ');
    expect(r.title).toBe('未命名');
    expect(r.adjusted).toBe(true);
  });

  it('截断到 512 码点（按码点而非 UTF-16 单元）', () => {
    const r = sanitizeDocTitle('a'.repeat(600));
    expect([...r.title]).toHaveLength(512);
    expect(r.issue).toContain('截断');
    const emoji = sanitizeDocTitle('𠮷'.repeat(600));
    expect([...emoji.title]).toHaveLength(512);
  });

  it('兜底标题：思源仍判 invalidTitle 时只保留字母、数字、汉字与空格', () => {
    const r = sanitizeDocTitle('标题（测试）!@#');
    expect(r.fallbackTitle).toBe('标题测试');
    const clean = sanitizeDocTitle('纯汉字abc123');
    expect(clean.fallbackTitle).toBeUndefined();
  });
});

describe('sanitizeTags：标签清洗（P0-05）', () => {
  it('英文逗号与中文逗号替换为「、」并逐条列入结果', () => {
    const r = sanitizeTags(['a,b', '中文，标签', '干净']);
    expect(r.tags).toEqual(['a、b', '中文、标签', '干净']);
    expect(r.issues).toEqual([
      '标签「a,b」含逗号，已替换为「、」',
      '标签「中文，标签」含逗号，已替换为「、」'
    ]);
  });

  it('去首尾空白、剔除空标签、不报调整', () => {
    const r = sanitizeTags(['  空格  ', '', '   ']);
    expect(r.tags).toEqual(['空格']);
    expect(r.issues).toHaveLength(0);
  });
});

describe('newDocId：思源文档 ID 生成', () => {
  it('形态恒为 14 位时间戳-7 位小写字母数字（与 S9 校验同源）', () => {
    const id = newDocId(new Date(2026, 0, 2, 3, 4, 5), 'seed');
    expect(id).toMatch(/^\d{14}-[0-9a-z]{7}$/);
    expect(SIYUAN_DOC_ID_PATTERN.test(id)).toBe(true);
    expect(id.startsWith('20260102030405-')).toBe(true);
  });

  it('同一时刻 + 同一 entropy 得到同一 ID（幂等重试用）', () => {
    const now = new Date(2026, 11, 13, 10, 0, 0);
    expect(newDocId(now, 'entropy-a')).toBe(newDocId(now, 'entropy-a'));
    expect(newDocId(now, 'entropy-a')).not.toBe(newDocId(now, 'entropy-b'));
  });

  it('省略 entropy 时用随机数，形态仍合法', () => {
    const id = newDocId(new Date());
    expect(SIYUAN_DOC_ID_PATTERN.test(id)).toBe(true);
  });
});

describe('T02 完成判定 2：siyuan-convert.ts 不 import 任何做 IO 的模块', () => {
  it('源码没有任何 import 语句（零依赖纯函数）', () => {
    const src = readFileSync(fileURLToPath(new URL('../siyuan-convert.ts', import.meta.url)), 'utf8');
    const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
    const imports = [...code.matchAll(/\bimport\b[^;]*?from\s*'([^']+)'/g)].map((m) => m[1]);
    expect(imports).toEqual([]);
    // 直接断言：源码中不出现任何 IO 模块名
    for (const bad of ['node:fs', 'node:net', 'node:http', 'node:https', 'electron', 'safe-fs', 'siyuan-client', 'siyuan-sync-store']) {
      expect(code.includes(bad)).toBe(false);
    }
  });
});