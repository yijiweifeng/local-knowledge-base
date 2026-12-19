/**
 * ExportNaming 纯函数测试（设计 1.11 测试表）：
 * 文件名清洗/去重、三形态媒体引用提取、归一与外部 URL 豁免、includeMedia 开关两态。
 */
import { describe, it, expect } from 'vitest';
import { ExportNaming } from '../export-naming';

describe('ExportNaming.sanitizeFileStem（文件名主干清洗）', () => {
  it('Windows 非法字符 \\ / : * ? " < > | 替换为 _', () => {
    expect(ExportNaming.sanitizeFileStem('a\\b/c:d*e?f"g<h>i|j', 'id-x')).toBe('a_b_c_d_e_f_g_h_i_j');
  });

  it('控制字符（<0x20，含 TAB/换行）替换为 _', () => {
    expect(ExportNaming.sanitizeFileStem('标题\t换行\n结束', 'id-x')).toBe('标题_换行_结束');
    expect(ExportNaming.sanitizeFileStem('a\x01b', 'id-x')).toBe('a_b');
  });

  it('去首尾空白', () => {
    expect(ExportNaming.sanitizeFileStem('  前后有空格  ', 'id-x')).toBe('前后有空格');
  });

  it('标题为空回退笔记 id', () => {
    expect(ExportNaming.sanitizeFileStem('', 'abc-123')).toBe('abc-123');
  });

  it('清洗后为空（纯空白）回退笔记 id', () => {
    expect(ExportNaming.sanitizeFileStem('   ', 'abc-123')).toBe('abc-123');
  });
});

describe('ExportNaming.uniqueFileName（同名去重）', () => {
  it('无冲突 → <stem>.md', () => {
    expect(ExportNaming.uniqueFileName('笔记', new Set())).toBe('笔记.md');
  });

  it('同名冲突追加序号 (2)、(3)……', () => {
    const taken = new Set(['笔记.md']);
    expect(ExportNaming.uniqueFileName('笔记', taken)).toBe('笔记 (2).md');
    taken.add('笔记 (2).md');
    expect(ExportNaming.uniqueFileName('笔记', taken)).toBe('笔记 (3).md');
  });

  it('大小写不敏感比较（适配 Windows）', () => {
    // taken 内为小写形态；stem 含大写仍判冲突
    const taken = new Set(['foo.md', 'foo (2).md']);
    expect(ExportNaming.uniqueFileName('Foo', taken)).toBe('Foo (3).md');
    // 反向：taken 含大写形态时，本函数按小写基准比对——调用方负责存入小写
    expect(ExportNaming.uniqueFileName('BAR', new Set(['bar.md']))).toBe('BAR (2).md');
  });

  it('本函数不修改 taken（调用方负责登记规划名）', () => {
    const taken = new Set<string>();
    ExportNaming.uniqueFileName('笔记', taken);
    expect(taken.size).toBe(0);
  });

  // ---- 0.11.0 批次 4 C11 增量：扩展名参数只增（缺省零回归；HTML 导出传 .html）----

  it('扩展名参数缺省与显式 .md：行为与现状完全一致（零回归断言）', () => {
    expect(ExportNaming.uniqueFileName('笔记', new Set(), '.md')).toBe('笔记.md');
    const taken = new Set(['笔记.md', '笔记 (2).md']);
    expect(ExportNaming.uniqueFileName('笔记', taken, '.md')).toBe('笔记 (3).md');
  });

  it('.html 扩展名：无冲突直出、同名追加序号 (2)/(3)', () => {
    expect(ExportNaming.uniqueFileName('周报 W51', new Set(), '.html')).toBe('周报 W51.html');
    const taken = new Set(['周报 w51.html']); // 小写形态（调用方约定）
    expect(ExportNaming.uniqueFileName('周报 W51', taken, '.html')).toBe('周报 W51 (2).html');
    taken.add('周报 w51 (2).html'); // 小写形态登记（比较基准）
    expect(ExportNaming.uniqueFileName('周报 W51', taken, '.html')).toBe('周报 W51 (3).html');
  });

  it('.html 大小写不敏感比较（与 .md 同口径）', () => {
    const taken = new Set(['note.html', 'note (2).html']);
    expect(ExportNaming.uniqueFileName('Note', taken, '.html')).toBe('Note (3).html');
  });
});

describe('ExportNaming.extractMediaRefs（站内引用提取）', () => {
  it('图片语法提取', () => {
    expect(ExportNaming.extractMediaRefs('看图 ![截图](media/images/a.png) 完毕')).toEqual(['media/images/a.png']);
  });

  it('链接语法提取', () => {
    expect(ExportNaming.extractMediaRefs('[视频](media/videos/b.mp4)')).toEqual(['media/videos/b.mp4']);
  });

  it('HTML src 属性提取（img/video/audio/source/iframe）', () => {
    const body = '<img src="media/images/c.png"><video src="media/videos/d.mp4"></video><audio src="media/audio/e.mp3"></audio>';
    expect(ExportNaming.extractMediaRefs(body)).toEqual(['media/images/c.png', 'media/videos/d.mp4', 'media/audio/e.mp3']);
  });

  it('./media/ 与 /media/ 归一为 media/', () => {
    const body = '![a](./media/images/a.png) ![b](/media/images/b.png) ![c](media/images/c.png)';
    expect(ExportNaming.extractMediaRefs(body)).toEqual(['media/images/a.png', 'media/images/b.png', 'media/images/c.png']);
  });

  it('外部 URL 与锚点不提取', () => {
    const body = [
      '![net](http://example.com/media/images/x.png)',
      '![sec](https://example.com/media/y.png)',
      '![file](file:///C:/media/z.png)',
      '![sy](siyuan://assets/media/w.png)',
      '[anchor](#media/images/q.png)'
    ].join('\n');
    expect(ExportNaming.extractMediaRefs(body)).toEqual([]);
  });

  it('非 media/ 路径不提取', () => {
    expect(ExportNaming.extractMediaRefs('![a](assets/x.png) [b](docs/y.pdf)')).toEqual([]);
  });

  it('按出现顺序去重（归一后同一路径只收一次）', () => {
    const body = '![a](media/images/a.png) 再次 ![b](./media/images/a.png) 又 ![c](/media/images/a.png)';
    expect(ExportNaming.extractMediaRefs(body)).toEqual(['media/images/a.png']);
  });

  it('带标题后缀的图片语法仍可提取', () => {
    expect(ExportNaming.extractMediaRefs('![a](media/images/a.png "标题")')).toEqual(['media/images/a.png']);
  });
});

describe('ExportNaming.rewriteMediaRefs（引用改写）', () => {
  it('includeMedia=true：./media/ 与 /media/ 归一，media/ 原样', () => {
    const body = '![a](./media/images/a.png)\n[b](/media/images/b.png)\n[c](media/images/c.png)';
    const out = ExportNaming.rewriteMediaRefs(body, true);
    expect(out).toBe('![a](media/images/a.png)\n[b](media/images/b.png)\n[c](media/images/c.png)');
  });

  it('includeMedia=true：外部引用一律不处理', () => {
    const body = '![net](http://example.com/media/x.png)\n![file](file:///C:/media/y.png)\n[sy](siyuan://assets/z.png)\n[anchor](#media/q.png)';
    expect(ExportNaming.rewriteMediaRefs(body, true)).toBe(body);
  });

  it('includeMedia=true：HTML src 归一且保留其余属性', () => {
    const body = '<video controls src="./media/videos/v.mp4"></video>';
    expect(ExportNaming.rewriteMediaRefs(body, true)).toBe('<video controls src="media/videos/v.mp4"></video>');
  });

  it('includeMedia=true：alt 文本与链接标题保留', () => {
    const body = '![media/a.png](./media/a.png "说明") [链接](/media/b.pdf)';
    expect(ExportNaming.rewriteMediaRefs(body, true)).toBe('![media/a.png](media/a.png "说明") [链接](media/b.pdf)');
  });

  it('includeMedia=false：正文逐字不变（连归一也不做）', () => {
    const body = '![a](./media/images/a.png)\n<img src="/media/images/b.png">\n[外链](http://e.com/media/c.png)';
    expect(ExportNaming.rewriteMediaRefs(body, false)).toBe(body);
  });

  it('改写与提取互逆：归一后提取结果不再变化', () => {
    const body = '![a](./media/images/a.png) ![b](media/images/b.png)';
    const once = ExportNaming.rewriteMediaRefs(body, true);
    const twice = ExportNaming.rewriteMediaRefs(once, true);
    expect(twice).toBe(once);
  });
});