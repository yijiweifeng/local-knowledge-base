/**
 * rehype 插件：把 CSDN 等网页转换笔记中保留的「伪代码表格」
 * （<table><tbody><tr><td><p>代码行…</p>…</td></tr></tbody></table>）
 * 归一化为 <pre><code> 代码块。
 *
 * 背景：这类单单元格巨表内联样式、嵌套深、单篇笔记可展开到 2 万余像素，
 * Chromium 对其光栅化易失败产生空白渲染块（阅读区「纯白」问题）；
 * 转换为语义正确的代码块后布局大幅简化，渲染稳定。
 * 仅转换「单个 td 且子元素全为 <p>、且不含链接/图片」的表格，真实多列表格不受影响。
 */
import type { Root, Element, ElementContent, Text } from 'hast';

function isLinkOrImage(node: ElementContent): boolean {
  if (node.type === 'element') {
    if (node.tagName === 'a' || node.tagName === 'img' || node.tagName === 'video') return true;
    return (node.children ?? []).some(isLinkOrImage);
  }
  return false;
}

function textOf(node: ElementContent): string {
  if (node.type === 'text') return (node as Text).value;
  if (node.type === 'element') return (node.children ?? []).map(textOf).join('');
  return '';
}

export function rehypeCodeTables() {
  return (tree: Root): void => {
    const walk = (node: Root | Element): void => {
      if (!node.children) return;
      for (let i = 0; i < node.children.length; i++) {
        const child = node.children[i];
        if (child.type !== 'element') continue;
        if (child.tagName === 'table') {
          const tds: Element[] = [];
          const collect = (n: Element): void => {
            for (const c of n.children ?? []) {
              if (c.type === 'element' && c.tagName === 'td') tds.push(c);
              else if (c.type === 'element') collect(c);
            }
          };
          collect(child);
          const td = tds[0];
          const isCodeTable =
            tds.length === 1 &&
            (td?.children ?? []).length > 0 &&
            (td?.children ?? []).every((p) => p.type === 'element' && p.tagName === 'p') &&
            !(td?.children ?? []).some(isLinkOrImage);
          if (isCodeTable && td) {
            const code: Element = {
              type: 'element',
              tagName: 'code',
              properties: {},
              children: [{ type: 'text', value: (td.children ?? []).map((p) => textOf(p)).join('\n') }]
            };
            const pre: Element = { type: 'element', tagName: 'pre', properties: {}, children: [code] };
            node.children[i] = pre;
            continue;
          }
        }
        if (child.type === 'element') walk(child);
      }
    };
    walk(tree);
  };
}