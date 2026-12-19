/**
 * 对照实验：用与阅读区完全相同的管线（react-markdown + remarkGfm + rehypeRaw）
 * 服务端渲染笔记正文，套应用 global.css 输出静态 HTML，供无头浏览器截图比对。
 * 图片引用映射为 file:// 直接读库内文件，排除 kbmedia 协议变量。
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import matter from 'gray-matter';

const KB = 'C:/Users/87110/AppData/Roaming/local-knowledge-base/kb';
const css = readFileSync(new URL('../src/renderer/styles/global.css', import.meta.url), 'utf8');

function renderNote(id, extraPlugins = []) {
  const { content } = matter(readFileSync(`${KB}/notes/${id}.md`, 'utf8'));
  return renderToStaticMarkup(
    React.createElement(
      ReactMarkdown,
      {
        remarkPlugins: [remarkGfm],
        rehypePlugins: [rehypeRaw, ...extraPlugins],
        components: {
          img: ({ src, alt }) => {
            const raw = typeof src === 'string' ? src : '';
            if (raw.startsWith('media/') || raw.startsWith('./media/')) {
              const rel = raw.replace(/^\.?\//, '');
              return React.createElement('img', {
                src: 'file:///' + `${KB}/${rel}`.split('\\').join('/'),
                alt: alt ?? ''
              });
            }
            return React.createElement('img', { src: raw, alt: alt ?? '' });
          }
        }
      },
      content
    )
  );
}

/** A/B 对照：把 CSDN 的「伪代码表格」(<table><tbody><tr><td><p>代码行…</p></td></tr></tbody></table>)
 *  转换为 <pre><code>，验证白块是否由这类超长内联样式表格的布局/光栅化失败导致 */
function codeTablesToPre() {
  return (tree) => {
    const walk = (node) => {
      if (!node.children) return;
      for (const child of node.children) {
        if (child.tagName === 'table') {
          const tds = [];
          const collect = (n) => {
            for (const c of n.children ?? []) {
              if (c.tagName === 'td') tds.push(c);
              else collect(c);
            }
          };
          collect(child);
          const allP = tds.length === 1 && (tds[0].children ?? []).length > 0
            && (tds[0].children ?? []).every((p) => p.tagName === 'p');
          if (allP) {
            const text = tds[0].children.map((p) => {
              let s = '';
              const grab = (n) => { for (const c of n.children ?? []) s += c.value ?? (c.tagName ? grab(c) : ''); };
              grab(p);
              return s.replace(/ /g, ' ');
            }).join('\n');
            const pre = { type: 'element', tagName: 'pre', properties: {}, children: [{ type: 'element', tagName: 'code', properties: {}, children: [{ type: 'text', value: text }] }] };
            node.children.splice(node.children.indexOf(child), 1, pre);
            continue;
          }
        }
        walk(child);
      }
    };
    walk(tree);
  };
}

const SHELL = (body, extra = '') => `<!doctype html><html><head><meta charset="utf-8">
<style>${css}</style>
<style>body{background:#fff;margin:0}.viewer{padding:16px 24px;max-width:860px}</style>
</head><body><main class="viewer"><article class="viewer-body markdown-body">${body}</article></main>${extra}</body></html>`;

const SCROLL_LIST = `<script>addEventListener('load',()=>{const h=[...document.querySelectorAll('h5,h4,h3')].find((el)=>el.textContent.includes('List 类型操作'));if(h)h.scrollIntoView();});</script>`;

const notes = {
  'redis-top': '7fa5bad3-7989-4820-b26d-270d960448bc',
  'se80-top': '637e657f-d150-4814-adfc-5ba87c69f569'
};
for (const [name, id] of Object.entries(notes)) {
  writeFileSync(new URL(`../tools/harness-${name}.html`, import.meta.url), SHELL(renderNote(id)));
  console.log('wrote', name);
}
writeFileSync(new URL('../tools/harness-redis-scroll.html', import.meta.url), SHELL(renderNote(notes['redis-top']), SCROLL_LIST));
console.log('wrote redis-scroll');
writeFileSync(new URL('../tools/harness-redis-fixed.html', import.meta.url), SHELL(renderNote(notes['redis-top'], [codeTablesToPre])));
writeFileSync(new URL('../tools/harness-redis-scroll-fixed.html', import.meta.url), SHELL(renderNote(notes['redis-top'], [codeTablesToPre]), SCROLL_LIST));
console.log('wrote redis-fixed / redis-scroll-fixed');