/**
 * export-html 纯函数模块测试（0.11.0 批次 4 T03，设计 1.11 表 T03 行；node 环境零 DOM）：
 * rewriteBodyForExport 三形态改写四态（embed/link/placeholder/keep）+ 外部 URL 原样 +
 * 同目标多处改写 + 占位文本替换；toFileUrl Windows 盘符/反斜杠归一/逐段编码/中文文件名；
 * buildExportHtml 模板结构（doctype/lang/charset/title 转义）+ meta 行 + 内嵌样式表关键值 +
 * 零外链断言（正文外部超链接保留）；extractExportMediaRefs media/ 归一/外部排除/去重；
 * 图片大小护栏常量断言。
 */
import { describe, it, expect } from 'vitest';
import {
  buildExportHtml,
  extractExportMediaRefs,
  rewriteBodyForExport,
  toFileUrl,
  EXPORT_HTML_IMAGE_MAX_BYTES,
  type ExportMediaAction
} from '../export-html';

/** 固定映射 resolver（测试用：media/images/a.png → embed，media/videos/b.mp4 → link，其余缺失占位） */
const FIXED_MAP: Record<string, ExportMediaAction> = {
  'media/images/a.png': { kind: 'embed', dataUri: 'data:image/png;base64,AAAA' },
  'media/videos/b.mp4': { kind: 'link', url: 'file:///C:/kb/media/videos/b.mp4' }
};

function fixedResolver(action?: ExportMediaAction) {
  return (ref: { target: string; form: 'image' | 'link' | 'html' }): ExportMediaAction =>
    FIXED_MAP[ref.target] ?? action ?? { kind: 'placeholder', text: `（媒体缺失：${ref.target}）` };
}

describe('extractExportMediaRefs（三形态提取，镜像 ExportNaming 约定）', () => {
  it('图片/链接/HTML src 三形态提取；./media/ 与 /media/ 归一为 media/；按出现顺序去重', () => {
    const body = [
      '![图](./media/images/a.png)',
      '[链](/media/images/a.png)',
      '<img src="media/images/c.png">',
      '<video src="media/videos/b.mp4"></video>',
      '![重复](media/images/a.png)'
    ].join('\n');
    expect(extractExportMediaRefs(body)).toEqual([
      'media/images/a.png',
      'media/images/c.png',
      'media/videos/b.mp4'
    ]);
  });

  it('外部 URL 与非 media/ 路径不提取', () => {
    const body = [
      '![外链](https://example.com/x.png)',
      '[协议](file:///C:/x.png)',
      '[锚点](#sec)',
      '![相对](./img/local.png)',
      '<img src="assets/y.png">'
    ].join('\n');
    expect(extractExportMediaRefs(body)).toEqual([]);
  });

  it('反斜杠目标归一为 POSIX', () => {
    expect(extractExportMediaRefs('![x](media\\images\\a.png)')).toEqual(['media/images/a.png']);
  });
});

describe('rewriteBodyForExport（三形态改写四态）', () => {
  it('图片语法：embed → data URI；link → 降级普通链接；placeholder → 整段替换；keep → 原样', () => {
    const body = [
      '![图一](media/images/a.png)',
      '![视频图](media/videos/b.mp4)',
      '![缺失](media/images/none.png)',
      '![外链](https://example.com/x.png)'
    ].join('\n');
    const out = rewriteBodyForExport(body, fixedResolver());
    expect(out).toContain('![图一](data:image/png;base64,AAAA)');
    // 图片形态的音视频引用降级为普通链接文本
    expect(out).toContain('[视频图](file:///C:/kb/media/videos/b.mp4)');
    expect(out).not.toContain('![视频图]');
    // 缺失占位：整个引用替换为占位文本
    expect(out).toContain('（媒体缺失：media/images/none.png）');
    expect(out).not.toContain('![缺失]');
    // 外部 URL 原样
    expect(out).toContain('![外链](https://example.com/x.png)');
  });

  it('图片语法保留 title 串（"…" 尾缀）', () => {
    const out = rewriteBodyForExport('![图](media/images/a.png "标题")', fixedResolver());
    expect(out).toBe('![图](data:image/png;base64,AAAA "标题")');
  });

  it('链接语法：embed/link 目标替换；placeholder 整段替换', () => {
    const body = [
      '[文档](media/images/a.png)',
      '[视频](media/videos/b.mp4)',
      '[缺失](media/images/none.png)'
    ].join('\n');
    const out = rewriteBodyForExport(body, fixedResolver());
    expect(out).toContain('[文档](data:image/png;base64,AAAA)');
    expect(out).toContain('[视频](file:///C:/kb/media/videos/b.mp4)');
    expect(out).toContain('（媒体缺失：media/images/none.png）');
    expect(out).not.toContain('[缺失]');
  });

  it('HTML src：embed/link → src 值替换；placeholder → 开始标签替换为占位文本；keep → 原样', () => {
    const body = [
      '<img src="media/images/a.png" alt="x">',
      '<video src="media/videos/b.mp4" controls></video>',
      '<img src="media/images/none.png" alt="y">',
      '<img src="https://example.com/ext.png" alt="z">'
    ].join('\n');
    const out = rewriteBodyForExport(body, fixedResolver());
    expect(out).toContain('<img src="data:image/png;base64,AAAA" alt="x">');
    expect(out).toContain('<video src="file:///C:/kb/media/videos/b.mp4" controls></video>');
    expect(out).toContain('（媒体缺失：media/images/none.png）');
    // 外部 src 原样（keep）
    expect(out).toContain('<img src="https://example.com/ext.png" alt="z">');
  });

  it('同目标多处出现全部改写（三形态混合 + ./ 前缀归一）', () => {
    const body = '![一](./media/images/a.png)\n\n![二](media/images/a.png)\n\n<img src="media/images/a.png">';
    const out = rewriteBodyForExport(body, fixedResolver());
    expect(out).toContain('![一](data:image/png;base64,AAAA)');
    expect(out).toContain('![二](data:image/png;base64,AAAA)');
    expect(out).toContain('<img src="data:image/png;base64,AAAA">');
    expect(out).not.toContain('media/images/a.png');
  });

  it('keep 态原样不动（resolver 全 keep）', () => {
    const body = '![外链](https://example.com/x.png)\n\n[普通](https://example.com)';
    const out = rewriteBodyForExport(body, () => ({ kind: 'keep' }));
    expect(out).toBe(body);
  });
});

describe('toFileUrl（file:// 构造）', () => {
  it('Windows 盘符 + 反斜杠归一 + 逐段编码（中文/空格安全）', () => {
    expect(toFileUrl('C:\\Users\\测试', 'media/images/a b.png')).toBe(
      'file:///C:/Users/%E6%B5%8B%E8%AF%95/media/images/a%20b.png'
    );
  });

  it('Windows 盘符正斜杠形态与尾部分隔符容忍', () => {
    expect(toFileUrl('D:/kb/', 'media/videos/b.mp4')).toBe('file:///D:/kb/media/videos/b.mp4');
  });

  it('POSIX 绝对路径 → file:/// 前缀', () => {
    expect(toFileUrl('/home/user/kb', 'media/audio/c.mp3')).toBe('file:///home/user/kb/media/audio/c.mp3');
  });

  it('中文文件名逐段 encodeURIComponent', () => {
    const url = toFileUrl('C:\\kb', 'media/images/笔记 一.png');
    expect(url.startsWith('file:///C:/kb/media/images/')).toBe(true);
    expect(url).toContain('%E7%AC%94%E8%AE%B0');
    expect(url).not.toContain(' ');
  });
});

describe('buildExportHtml（自包含模板）', () => {
  const baseInput = {
    title: '周报 W51',
    typeLabel: '图文',
    tags: ['工作', '周报'],
    updatedAt: '2026-12-20 09:30',
    bodyHtml: '<p>正文片段</p>'
  };

  it('模板结构：doctype / lang=zh-CN / charset / viewport / 转义 title', () => {
    const html = buildExportHtml(baseInput);
    expect(html.startsWith('<!DOCTYPE html>')).toBe(true);
    expect(html).toContain('<html lang="zh-CN">');
    expect(html).toContain('<meta charset="utf-8">');
    expect(html).toContain('<meta name="viewport"');
    expect(html).toContain('<title>周报 W51</title>');
    expect(html).toContain('<h1>周报 W51</h1>');
    expect(html).toContain('</html>');
  });

  it('标题转义：< & " 注入不破坏结构', () => {
    const html = buildExportHtml({ ...baseInput, title: '<script>alert("x")</script> & 更多' });
    expect(html).toContain('&lt;script&gt;');
    expect(html).not.toContain('<script>alert');
    expect(html).toContain('&amp; 更多');
  });

  it('meta 行：类型徽标 · 标签 · 更新时间；空标签过滤', () => {
    const html = buildExportHtml(baseInput);
    expect(html).toContain('图文 · 工作 · 周报 · 更新于 2026-12-20 09:30');
    const noTags = buildExportHtml({ ...baseInput, tags: [] });
    expect(noTags).toContain('图文 · 更新于 2026-12-20 09:30');
  });

  it('内嵌样式表关键值断言：纸白画布与青绿主色存在（token 值快照口径）', () => {
    const html = buildExportHtml(baseInput);
    expect(html).toContain('<style>');
    expect(html).toContain('#fafaf9'); // 纸白画布（设计 1.6.1 定夺值）
    expect(html).toContain('#0d9488'); // 青绿主色（--accent 快照）
    expect(html).toContain('#24292f'); // 墨色文字（--text 快照）
    expect(html).toContain('@media print'); // 打印友好
  });

  it('零外链断言：无 link/script/@import/url(http；正文外部超链接保留（用户内容）', () => {
    const html = buildExportHtml({
      ...baseInput,
      bodyHtml: '<p>引用 <a href="https://example.com/doc">外部文档</a> 与 <img src="data:image/png;base64,AA"></p>'
    });
    expect(html).not.toContain('<link');
    expect(html).not.toMatch(/<script\b/);
    expect(html).not.toContain('@import');
    expect(html).not.toContain('url(http');
    expect(html).not.toMatch(/<img[^>]+src="http/);
    // 外部超链接属用户内容——保留
    expect(html).toContain('<a href="https://example.com/doc">外部文档</a>');
  });

  it('P1 类型感知：linkUrl 突出块与 summary 摘要段', () => {
    const withLink = buildExportHtml({ ...baseInput, linkUrl: 'https://example.com/page', summary: '这是摘要' });
    expect(withLink).toContain('<p class="link-url"><a href="https://example.com/page">https://example.com/page</a></p>');
    expect(withLink).toContain('<p class="summary">这是摘要</p>');
    // 缺省不渲染块（样式表类定义恒在——断言对象为 HTML 块而非类名）
    const plain = buildExportHtml(baseInput);
    expect(plain).not.toContain('<p class="link-url">');
    expect(plain).not.toContain('<p class="summary">');
  });

  it('纸面说明小字与脚注（来源应用名/导出时间）', () => {
    const html = buildExportHtml(baseInput);
    expect(html).toContain('导出于浅色纸面，不随应用主题');
    expect(html).toContain('由「本地知识库」导出');
  });
});

describe('常量断言', () => {
  it('图片大小护栏 = 8MB', () => {
    expect(EXPORT_HTML_IMAGE_MAX_BYTES).toBe(8 * 1024 * 1024);
  });
});