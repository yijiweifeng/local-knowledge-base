/**
 * C109 网页剪藏正文提取——层 1 DOM 遍历（0.19.0 批 3 iter-4；system-design §4.4 两层分离
 * 之渲染层侧；落位裁定登记：设计 §4.4 言本模块承载提取，测试契约钉 shared/clip-snapshot.ts
 * 承载可单测纯函数面——Block 类型 + 层 2 序列化在 shared，DOM 遍历层留渲染层本模块，
 * 任务书 §3 偏差裁定 QA 编写面权威）。
 *
 * DOMParser = Chromium 内置零依赖（红线零新增依赖面；fetch 归 main/clip-service——本模块
 * 纯 DOM 遍历零网络）。测试缺口登记（test-plan 体例）：vitest node 环境无 DOMParser——
 * 本模块 = rig/人工走查面（C109 链路 §12：URL 输入 → 抓取 → 正文提取 → 预览零网络面），
 * 非施工阻塞；序列化层 node 单测面归 shared/clip-snapshot（clip-snapshot.test 10 例契约）。
 *
 * 提取口径（常见文章结构集——通用性不承诺诚实口径 prd L199 / DESIGN 常驻披露行同族）：
 * - 正文候选选择器优先级：article → main → [role=main] → body 兜底（§4.4 verbatim）；
 * - 噪音剥离：script/style/nav/footer/aside/form/noscript（常见结构集）；
 * - 块族映射：h1-h6 → heading / p → paragraph / ul·ol → list（li 嵌套展平——登记）/
 *   pre>code → code{lang}（language-*·lang-* 词族）/ blockquote → blockquote / table →
 *   table（th 首行 header，无 th 首行升 header）/ 直挂 a → link / 直挂 img → image /
 *   hr·iframe·video·audio·object·embed → 跳过（装饰分隔与媒体嵌入非正文级——登记）/
 *   容器族（div·section 等）递归 / 其余文本兜底 → html 原样段落（零丢失纪律）；
 * - 行内处理：a → [text](href)（http/https 可解析面——危险/不可解析协议降级纯文本
 *   坑 #8 族同构）/ img → ![alt](src)（baseUrl 解析；data: 内联透传零丢失——膨胀面诚实
 *   登记）/ code → 反引号行内 / br → 空格；
 * - URL 解析：new URL(raw, baseUrl)——相对路径归一绝对；解析失败/非 http(s) 链接目标
 *   丢弃（文本保留）；图片 src 不可解析剪枝（零有效引用面）。
 */
import type { ClipBlock } from '../../shared/clip-snapshot';

/** 噪音剥离选择器集（常见结构集 §4.4 verbatim 族） */
const NOISE_SELECTOR = 'script, style, nav, footer, aside, form, noscript';

/** 正文候选选择器优先级（article → main → [role=main] → body 兜底） */
const ROOT_SELECTORS = ['article', 'main', '[role="main"]'];

/** 媒体嵌入/装饰族（非正文级提取面——跳过登记：DOMParser 提取面首版零媒体嵌入解析） */
const SKIP_TAGS = new Set(['hr', 'iframe', 'video', 'audio', 'object', 'embed', 'source', 'track', 'map', 'area', 'canvas', 'svg', 'input', 'button', 'select', 'textarea']);

/** 空白压缩（行内单行纪律——块文本面） */
function squash(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/** URL 解析（baseUrl 归一；失败 null——调用方按族降级） */
function resolveUrl(raw: string | null, baseUrl: string): string | null {
  const trimmed = (raw ?? '').trim();
  if (trimmed.length === 0) return null;
  try {
    const resolved = new URL(trimmed, baseUrl);
    return resolved.protocol === 'http:' || resolved.protocol === 'https:' ? resolved.href : null;
  } catch {
    return null;
  }
}

/** 图片 src 解析：http/https 归一 + data: 内联透传（零丢失——膨胀面登记）；其余 null 剪枝 */
function resolveImageSrc(raw: string | null, baseUrl: string): string | null {
  const trimmed = (raw ?? '').trim();
  if (trimmed.length === 0) return null;
  if (/^data:/i.test(trimmed)) return trimmed;
  return resolveUrl(trimmed, baseUrl);
}

/** 行内 Markdown 合成（a/img/code/br 行内记号化；余子树递归——段落/列表项/引用文本面） */
function inlineMarkdown(el: Element, baseUrl: string): string {
  let out = '';
  for (const node of Array.from(el.childNodes)) {
    if (node.nodeType === 3) { // TEXT_NODE
      out += node.textContent ?? '';
      continue;
    }
    if (node.nodeType !== 1) continue; // 非元素节点（注释等）零承载
    const child = node as Element;
    const tag = child.tagName.toLowerCase();
    if (tag === 'a') {
      const href = resolveUrl(child.getAttribute('href'), baseUrl);
      const text = inlineMarkdown(child, baseUrl);
      // 可解析 http/https → 链接记号；不可解析/危险协议 → 纯文本降级（坑 #8 族同构零 javascript: 产出）
      out += href !== null ? `[${text}](${href})` : text;
    } else if (tag === 'img') {
      const src = resolveImageSrc(child.getAttribute('src'), baseUrl);
      if (src !== null) out += `![${child.getAttribute('alt') ?? ''}](${src})`;
      // src 不可解析：剪枝（零有效引用——alt 装饰面零丢失语义豁免登记）
    } else if (tag === 'code') {
      out += '`' + (child.textContent ?? '') + '`';
    } else if (tag === 'br') {
      out += ' ';
    } else {
      out += inlineMarkdown(child, baseUrl);
    }
  }
  return out;
}

/** 容器递归遍历（块族映射 + 容器递归 + html 文本兜底——§4.4 常见结构集） */
function walkContainer(container: Element, baseUrl: string): ClipBlock[] {
  const blocks: ClipBlock[] = [];
  for (const node of Array.from(container.childNodes)) {
    if (node.nodeType === 3) {
      const text = squash(node.textContent ?? '');
      if (text.length > 0) blocks.push({ kind: 'paragraph', text });
      continue;
    }
    if (node.nodeType !== 1) continue;
    const el = node as Element;
    const tag = el.tagName.toLowerCase();
    if (/^h[1-6]$/.test(tag)) {
      blocks.push({ kind: 'heading', level: Number(tag[1]), text: squash(inlineMarkdown(el, baseUrl)) });
    } else if (tag === 'p') {
      const text = squash(inlineMarkdown(el, baseUrl));
      if (text.length > 0) blocks.push({ kind: 'paragraph', text });
    } else if (tag === 'ul' || tag === 'ol') {
      const items = Array.from(el.children)
        .filter((li) => li.tagName.toLowerCase() === 'li')
        .map((li) => squash(inlineMarkdown(li, baseUrl)))
        .filter((text) => text.length > 0);
      if (items.length > 0) blocks.push({ kind: 'list', ordered: tag === 'ol', items });
    } else if (tag === 'pre') {
      const codeEl = el.querySelector('code');
      const raw = (codeEl ?? el).textContent ?? '';
      const langMatch = (codeEl ?? el).getAttribute('class')?.match(/(?:language|lang)-([\w+-]+)/i);
      blocks.push({ kind: 'code', ...(langMatch ? { lang: langMatch[1] } : {}), text: raw.replace(/\r\n/g, '\n') });
    } else if (tag === 'blockquote') {
      const text = squash(inlineMarkdown(el, baseUrl));
      if (text.length > 0) blocks.push({ kind: 'blockquote', text });
    } else if (tag === 'table') {
      const table = parseTable(el);
      if (table !== null) blocks.push(table);
    } else if (tag === 'a') {
      const href = resolveUrl(el.getAttribute('href'), baseUrl);
      const text = squash(inlineMarkdown(el, baseUrl));
      if (href !== null) blocks.push({ kind: 'link', text, href });
      else if (text.length > 0) blocks.push({ kind: 'paragraph', text }); // 链接目标不可解析 → 文本保留
    } else if (tag === 'img') {
      const src = resolveImageSrc(el.getAttribute('src'), baseUrl);
      if (src !== null) blocks.push({ kind: 'image', alt: el.getAttribute('alt') ?? '', src });
    } else if (SKIP_TAGS.has(tag)) {
      // 装饰分隔/媒体嵌入/表单控件——非正文级跳过（登记：首版 DOMParser 提取面零媒体嵌入解析）
    } else {
      // 容器族（div/section/article 嵌套等）递归；零产出回退文本兜底（html 原样段落零丢失）
      const nested = walkContainer(el, baseUrl);
      if (nested.length > 0) {
        blocks.push(...nested);
      } else {
        const text = squash(el.textContent ?? '');
        if (text.length > 0) blocks.push({ kind: 'html', text });
      }
    }
  }
  return blocks;
}

/** 表格解析：tr 全取（thead/tbody 包装透明）；th 首行 header，无 th 首行升 header；
 *  单元格 textContent squash（管道转义/折叠归序列化层——单一口径 shared/clip-snapshot） */
function parseTable(table: Element): ClipBlock | null {
  const trs = Array.from(table.querySelectorAll('tr'));
  if (trs.length === 0) return null;
  let header: string[] | null = null;
  const rows: string[][] = [];
  for (const tr of trs) {
    const cells = Array.from(tr.querySelectorAll('th, td')).map((c) => squash(c.textContent ?? ''));
    const isHeaderRow = tr.querySelector('th') !== null;
    if (isHeaderRow && header === null) {
      header = cells;
    } else {
      rows.push(cells);
    }
  }
  if (header === null && rows.length > 0) {
    header = rows.shift() ?? [];
  }
  if (header === null || header.every((c) => c.length === 0)) {
    if (rows.length === 0) return null;
    // header 全空且仍有数据行：以首个非全空行升 header（零信息表剪枝面）
    const idx = rows.findIndex((r) => r.some((c) => c.length > 0));
    if (idx < 0) return null;
    header = rows.splice(idx, 1)[0];
  }
  return { kind: 'table', header, rows };
}

/**
 * 层 1 入口：原始 HTML → Block[]（DOMParser 解析 → 噪音剥离 → 候选根选择 → 容器遍历）。
 * 调用方（ClipDialog）try/catch 承载——提取异常/零块 → 降级卡面（EARS 提取失败降级链路）。
 */
export function extractBlocksFromHtml(html: string, baseUrl: string): ClipBlock[] {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  for (const noise of Array.from(doc.querySelectorAll(NOISE_SELECTOR))) {
    noise.remove();
  }
  let root: Element | null = null;
  for (const selector of ROOT_SELECTORS) {
    root = doc.querySelector(selector);
    if (root !== null) break;
  }
  if (root === null) root = doc.body;
  if (root === null) return [];
  return walkContainer(root, baseUrl);
}