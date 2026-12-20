/**
 * 选区 URL 粘贴链接化判定纯函数单测（0.16.0 批次 5 C78，T03，设计 D3/§1.7）：
 * 四条件全形态——http/https 触发；ftp/mailto/无协议/含空格文本零干预；选区空/纯空白/
 * 多行（\n 与 \r）/含 []() 零干预；trim 边界；URL 尾部空白；拼接串形态逐字。
 * 分支来源口径（batch2 P3-2 纪律）：干预/零干预以返回值逐字区分（触发串形态 vs null）。
 */
import { describe, it, expect } from 'vitest';
import { buildSelectionLinkPaste } from '../paste-link';

describe('buildSelectionLinkPaste 判定纯函数（C78 四条件）', () => {
  it('触发形态：http/https URL + 普通选区 → `[sel](url)` 拼接串（逐字）', () => {
    expect(buildSelectionLinkPaste('季度总结', 'https://example.com/q')).toBe('[季度总结](https://example.com/q)');
    expect(buildSelectionLinkPaste('官网', 'http://a.b/c')).toBe('[官网](http://a.b/c)');
  });

  it('trim 边界：选区与 URL 双 trim 后拼接（URL 尾部空白容错）', () => {
    expect(buildSelectionLinkPaste('  季度总结  ', ' https://example.com/q  ')).toBe('[季度总结](https://example.com/q)');
    expect(buildSelectionLinkPaste('x', 'https://e.com\n')).toBe('[x](https://e.com)');
  });

  it('非 URL 剪贴板零干预：ftp/mailto/无协议/普通文本/含空格文本', () => {
    expect(buildSelectionLinkPaste('x', 'ftp://a.b/c')).toBeNull();
    expect(buildSelectionLinkPaste('x', 'mailto:a@b.c')).toBeNull();
    expect(buildSelectionLinkPaste('x', 'example.com/q')).toBeNull();
    expect(buildSelectionLinkPaste('x', 'https://example.com/my page')).toBeNull(); // \S+ 口径（UNCLEAR-6）
    expect(buildSelectionLinkPaste('x', '普通文本')).toBeNull();
    expect(buildSelectionLinkPaste('x', '')).toBeNull();
    expect(buildSelectionLinkPaste('x', '   ')).toBeNull();
  });

  it('选区边界零干预：空选区/纯空白/多行（\\n 与 \\r）', () => {
    expect(buildSelectionLinkPaste('', 'https://a.b')).toBeNull();
    expect(buildSelectionLinkPaste('   ', 'https://a.b')).toBeNull();
    expect(buildSelectionLinkPaste('第一行\n第二行', 'https://a.b')).toBeNull();
    expect(buildSelectionLinkPaste('第一行\r\n第二行', 'https://a.b')).toBeNull();
  });

  it('含括号选区零干预：[ ] ( ) 四字符任一命中（不猜语法意图）', () => {
    expect(buildSelectionLinkPaste('甲[乙', 'https://a.b')).toBeNull();
    expect(buildSelectionLinkPaste('甲]乙', 'https://a.b')).toBeNull();
    expect(buildSelectionLinkPaste('甲(乙', 'https://a.b')).toBeNull();
    expect(buildSelectionLinkPaste('甲)乙', 'https://a.b')).toBeNull();
  });

  it('大小写协议宽容：HTTPS:// 前缀形态零干预（正则小写口径——诚实克制不猜）', () => {
    expect(buildSelectionLinkPaste('x', 'HTTPS://A.B')).toBeNull();
  });
});