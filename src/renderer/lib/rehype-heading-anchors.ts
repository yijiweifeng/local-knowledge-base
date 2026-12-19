/**
 * C03 标题锚点 rehype 插件（批次 2 T01，设计 1.4.2）：渲染期为每个 h1–h6 标题
 * 注入 data-kb-key / data-kb-level / data-kb-order 属性，与提取器（headings.ts）
 * 同口径 → 大纲条目 key 与 DOM 标题 key 一一对应。
 *
 * 零 import 的手写树遍历（不引 hast-util-*，「零新增依赖」按直接依赖口径从严）；
 * 仅类型导入（hast）与同层纯函数 headings 的 normalizeHeadingText/headingKey
 * （共享约定 §8：同层纯函数互引允许）。插件为 react-markdown 管线原生函数扩展点。
 */
import type { Element, ElementContent, Root, Text } from 'hast';
import { headingKey, normalizeHeadingText } from './headings';

/** 递归收集节点的文本内容（与 rehype-code-tables 的 textOf 同口径） */
function textOf(node: ElementContent): string {
  if (node.type === 'text') return (node as Text).value;
  if (node.type === 'element') return (node.children ?? []).map(textOf).join('');
  return '';
}

/** 收集到的标题（层级 + 归一化文本 + 原节点引用） */
interface CollectedHeading {
  node: Element;
  level: number;
  text: string;
}

/**
 * 构建标题锚点插件：深度优先按文档序收集 h1–h6，对每个节点计算 textContent →
 * normalizeHeadingText → 按 (level, text) 分组计 orderIndex（与提取器同口径）→
 * properties 直写注入属性（ReactMarkdown 渲染为 DOM 属性）。
 * 提取器保守漏检时 DOM 多出的 key 无大纲条目（无害）；提取器多检时点击 no-op。
 */
export function rehypeHeadingAnchors() {
  return (tree: Root): void => {
    const collected: CollectedHeading[] = [];
    const walk = (node: Root | Element): void => {
      for (const child of node.children ?? []) {
        if (child.type !== 'element') continue;
        const m = /^h([1-6])$/.exec(child.tagName);
        if (m !== null) {
          collected.push({
            node: child,
            level: Number(m[1]),
            text: normalizeHeadingText((child.children ?? []).map(textOf).join(''))
          });
        }
        walk(child);
      }
    };
    walk(tree);
    // orderIndex 按 (level, 归一化文本) 分组计出现次序（0 起，文档序）——与提取器同口径
    const counters = new Map<string, number>();
    for (const h of collected) {
      const group = `${h.level}|${h.text}`;
      const orderIndex = counters.get(group) ?? 0;
      counters.set(group, orderIndex + 1);
      // Properties 无索引签名（@types/hast），data-* 直写经类型断言；
      // hast-util-to-jsx-runtime 对 data- 前缀属性按 attribute 原名透传渲染
      const props = h.node.properties as unknown as Record<string, unknown>;
      props['data-kb-key'] = headingKey(h.level, h.text, orderIndex);
      props['data-kb-level'] = h.level;
      props['data-kb-order'] = orderIndex;
    }
  };
}