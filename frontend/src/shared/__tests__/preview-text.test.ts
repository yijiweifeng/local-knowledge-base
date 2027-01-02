/**
 * C31 悬浮预览摘要纯函数单测（批次 2 T04，设计 1.11 表 T04 行全覆盖；node 环境零 DOM）：
 * 剥离管线各步（图片/链接/围栏/HTML/块记号/强调/表格竖线/空白折叠）、码点级截断、
 * 空正文、常量单一来源、零侵入断言（对隔离夹具库 body 提取前后 notes/*.md 字节 hash 不变）。
 */
import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { HOVER_DELAY_MS, PREVIEW_EMPTY_TEXT, PREVIEW_MAX_CHARS, detectMediaReferences, extractPreviewText } from '../preview-text';

describe('常量单一来源（共享约定 §8）', () => {
  it('HOVER_DELAY_MS=400 / PREVIEW_MAX_CHARS=200 / PREVIEW_EMPTY_TEXT 文案', () => {
    expect(HOVER_DELAY_MS).toBe(400);
    expect(PREVIEW_MAX_CHARS).toBe(200);
    expect(PREVIEW_EMPTY_TEXT).toBe('暂无正文预览');
  });
});

describe('extractPreviewText · 剥离管线', () => {
  it('图片语法整段移除（含媒体相对路径引用——零媒体请求口径自然达成）', () => {
    expect(extractPreviewText('![alt](media/images/a.png)')).toBe('');
    expect(extractPreviewText('前 ![alt](media/a.png) 后')).toBe('前 后');
    expect(extractPreviewText('![引用式][ref]')).toBe('');
  });

  it('链接语法保留锚文本（内联与引用式）；自动链接 <url> 移除', () => {
    expect(extractPreviewText('[锚文本](http://example.com)')).toBe('锚文本');
    expect(extractPreviewText('见 [文档][doc] 了解')).toBe('见 文档 了解');
    expect(extractPreviewText('主页 <http://example.com> 完')).toBe('主页 完');
  });

  it('代码围栏整段移除（含开闭围栏行；未闭合围栏至文档尾）', () => {
    const body = ['# 标题', '', '```js', 'const a = 1;', '# 不是标题', '```', '', '后文'].join('\n');
    expect(extractPreviewText(body)).toBe('标题 后文');
    expect(extractPreviewText('~~~\n围栏内容\n# 假\n~~~\n真内容')).toBe('真内容');
    expect(extractPreviewText('前文\n```\n未闭合后全部移除')).toBe('前文');
    // 闭围栏长度不足/字符不匹配不闭合（与提取器同口径）
    expect(extractPreviewText('````\n开四\n```\n仍围栏内')).toBe('');
  });

  it('HTML 标签移除（防 rehypeRaw 内容泄漏标签文本）', () => {
    expect(extractPreviewText('<b>加粗</b> 与 <font color="red">红字</font>')).toBe('加粗 与 红字');
  });

  it('标题/引用/列表记号剥离（含组合前缀循环）', () => {
    expect(extractPreviewText('## 二级标题')).toBe('二级标题');
    expect(extractPreviewText('> 引用行')).toBe('引用行');
    expect(extractPreviewText('> > 嵌套引用')).toBe('嵌套引用');
    expect(extractPreviewText('- 无序项')).toBe('无序项');
    expect(extractPreviewText('* 星项')).toBe('星项');
    expect(extractPreviewText('1. 有序项')).toBe('有序项');
    expect(extractPreviewText('> # 引用套标题')).toBe('引用套标题');
    // 字面 #（ATX 无空格口径）保留
    expect(extractPreviewText('#话题')).toBe('#话题');
  });

  it('强调记号成对剥离；词内下划线保留（snake_case 与 CommonMark 渲染口径一致）', () => {
    expect(extractPreviewText('**粗体** 与 *斜体*')).toBe('粗体 与 斜体');
    expect(extractPreviewText('__下划线__ 与 ~~删除~~')).toBe('下划线 与 删除');
    expect(extractPreviewText('**嵌套 *内层* 粗**')).toBe('嵌套 内层 粗');
    expect(extractPreviewText('snake_case_word 保留')).toBe('snake_case_word 保留');
    expect(extractPreviewText('_词边界斜体_')).toBe('词边界斜体');
  });

  it('表格竖线换空格', () => {
    // 设计 ⑤ 口径：竖线换空格、折叠空白——分隔行的 --- 按字面保留
    expect(extractPreviewText('| 列一 | 列二 |\n| --- | --- |\n| 1 | 2 |')).toBe('列一 列二 --- --- 1 2');
  });

  it('折叠连续空白为单空格并 trim', () => {
    expect(extractPreviewText('a\t\tb\n\n\nc   d  ')).toBe('a b c d');
  });

  it('综合：多语法混合正文 → 单行纯文本摘要', () => {
    const body = [
      '# 周报 W51',
      '',
      '本周完成 **A 模块** 与 `接口联调`，见 [文档](http://x/doc)。',
      '',
      '- 事项一 ![图](media/a.png)',
      '- 事项二'
    ].join('\n');
    expect(extractPreviewText(body)).toBe('周报 W51 本周完成 A 模块 与 接口联调，见 文档。 事项一 事项二');
  });
});

describe('extractPreviewText · 截断（码点级）', () => {
  it('超过 200 字符截断并加「…」；恰好 200 不截断', () => {
    const exact = 'x'.repeat(200);
    expect(extractPreviewText(exact)).toBe(exact);
    const over = 'x'.repeat(250);
    const result = extractPreviewText(over);
    expect(result).toHaveLength(201); // 200 字符 + 「…」
    expect(result.endsWith('…')).toBe(true);
    expect(Array.from(result).slice(0, 200).join('')).toBe(exact);
  });

  it('中文/emoji/代理对字符不切断（Array.from 码点级切片）', () => {
    const cjk = extractPreviewText('中'.repeat(205));
    expect(Array.from(cjk)).toHaveLength(201);
    expect(cjk.endsWith('…')).toBe(true);
    const emoji = extractPreviewText('🎉'.repeat(205));
    expect(Array.from(emoji)).toHaveLength(201); // 200 个完整码点 + 「…」，代理对未切断
    expect(Array.from(emoji).slice(0, 200).join('')).toBe('🎉'.repeat(200));
    const astral = extractPreviewText('𠀀'.repeat(205)); // BMP 外字符（单码点）
    expect(Array.from(astral)).toHaveLength(201);
    expect(astral.endsWith('…')).toBe(true);
    expect(Array.from(astral).slice(0, 200).join('')).toBe('𠀀'.repeat(200));
  });

  it('maxChars 参数可覆盖默认截断长度', () => {
    expect(extractPreviewText('abcdef', 3)).toBe('abc…');
  });
});

describe('extractPreviewText · 空态', () => {
  it('空正文/纯记号正文 → 空串（组件层显示 PREVIEW_EMPTY_TEXT）', () => {
    expect(extractPreviewText('')).toBe('');
    expect(extractPreviewText('   \n\t \n')).toBe('');
    expect(extractPreviewText('```\n只有围栏\n```')).toBe('');
    expect(extractPreviewText('![图](media/a.png)')).toBe('');
  });
});

describe('extractPreviewText · 零侵入断言（笔记 .md 字节不变）', () => {
  it('对隔离夹具库 body 提取前后 notes/*.md 字节 hash 不变（提取只读字符串参数，零写文件）', () => {
    // 隔离夹具库（os.tmpdir() 临时目录；真实数据目录零触碰——硬约定）
    const dir = mkdtempSync(join(tmpdir(), 'kb-preview-'));
    try {
      mkdirSync(join(dir, 'notes'));
      const body = [
        '---',
        'id: fixture',
        '---',
        '# 标题',
        '',
        '正文 **加粗** 与 `code` 与 ![图](media/a.png) 与 [链](http://x)',
        '',
        '```',
        '围栏 const a = 1;',
        '```',
        ''
      ].join('\n');
      const files = ['notes/fixture-a.md', 'notes/fixture-b.md'];
      for (const f of files) writeFileSync(join(dir, f), body, 'utf8');
      const hashAll = (): string[] =>
        files.map((f) => createHash('sha256').update(readFileSync(join(dir, f))).digest('hex'));
      const before = hashAll();
      // 提取全程只读字符串参数（纯函数口径）：无文件读取写入、无媒体请求路径
      for (const f of files) {
        const text = readFileSync(join(dir, f), 'utf8');
        expect(extractPreviewText(text)).toContain('标题');
      }
      expect(hashAll()).toEqual(before);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
// ---- 批次 3 T05 增量（0.10.0 C28）：detectMediaReferences 媒体引用检测 ----

describe('detectMediaReferences 媒体引用检测（0.10.0 批次 3 C28，设计 1.8.1）', () => {
  it('图片语法命中（复用剥离管线②同一正则——口径单一来源）', () => {
    expect(detectMediaReferences('![alt](media/images/x.png)')).toBe(true);
    expect(detectMediaReferences('![alt](x.png)')).toBe(true);
  });

  it('media/ 路径引用命中（含 ./ 前缀形态）', () => {
    expect(detectMediaReferences('见 media/videos/a.mp4 详情')).toBe(true);
    expect(detectMediaReferences('引用 ./media/x')).toBe(true);
  });

  it('音视频扩展名链接目标命中（大小写不敏感）', () => {
    expect(detectMediaReferences('[视频](media/videos/a.mp4)')).toBe(true);
    expect(detectMediaReferences('[音频](media/audio/b.mp3)')).toBe(true);
    expect(detectMediaReferences('[v](x.MOV)')).toBe(true);
    expect(detectMediaReferences('[v](media/x.webm#t=1)')).toBe(true); // hash 剥离后按扩展名判定
  });

  it('无媒体 → false', () => {
    expect(detectMediaReferences('纯文本内容')).toBe(false);
    expect(detectMediaReferences('[链接](https://example.com)')).toBe(false);
    expect(detectMediaReferences('')).toBe(false);
  });

  it('代码围栏内媒体语法不算（stripFences 同口径先行剥离）', () => {
    expect(detectMediaReferences('```\n![a](media/x.png)\n```')).toBe(false);
    expect(detectMediaReferences('~~~\nmedia/videos/a.mp4\n~~~')).toBe(false);
  });

  it('围栏外与围栏内混合：围栏外命中即 true', () => {
    expect(detectMediaReferences('```\ncode\n```\n![a](b.png)')).toBe(true);
  });
});
