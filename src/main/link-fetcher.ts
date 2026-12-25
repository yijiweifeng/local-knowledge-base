/**
 * 主进程内网页抓取：Node 内置 fetch + 正则提取 title / meta 摘要 / favicon。
 * 零新增依赖（设计 C6）；任何失败返回 null，由调用方触发手动填写降级。
 */
import { FETCH_MAX_BYTES, FETCH_TIMEOUT_MS } from '../shared/constants';
import type { FetchMeta } from '../shared/types';
import type { LinkFetcher } from '../core/link-service';

/** HTML 实体解码（常见集合，够用即可） */
function decodeEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code: string) => {
      const n = Number(code);
      return Number.isFinite(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : _;
    })
    .replace(/&nbsp;/g, ' ');
}

/** 压缩连续空白 */
function squash(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/** 提取 <meta> 内容：优先 name，其次 property */
function extractMeta(html: string, key: string): string | null {
  const patterns = [
    new RegExp(`<meta[^>]+(?:name|property)\\s*=\\s*["']?${key}["']?[^>]+content\\s*=\\s*["']([^"']*)["'][^>]*>`, 'i'),
    new RegExp(`<meta[^>]+content\\s*=\\s*["']([^"']*)["'][^>]+(?:name|property)\\s*=\\s*["']?${key}["']?[^>]*>`, 'i')
  ];
  for (const re of patterns) {
    const m = html.match(re);
    if (m && m[1] && squash(decodeEntities(m[1])).length > 0) {
      return squash(decodeEntities(m[1]));
    }
  }
  return null;
}

/** 提取 <title>（0.19.0 批 3 C109 export 提升——clip-service 词族复用零行为变化；
 *  私有词族 decodeEntities/squash/extractMeta 不提升——消费面收束纪律） */
export function extractTitle(html: string): string | null {
  const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (m && squash(decodeEntities(m[1])).length > 0) {
    return squash(decodeEntities(m[1]));
  }
  return null;
}

/** 提取 favicon：link[rel*=icon] 优先，失败回退站点根 /favicon.ico
 *  （0.19.0 批 3 C109 export 提升——clip-service 词族复用零行为变化） */
export function extractFavicon(html: string, pageUrl: URL): string {
  const m = html.match(/<link[^>]+rel\s*=\s*["']?[^"'>]*icon[^"'>]*["']?[^>]*>/i);
  if (m) {
    const hrefMatch = m[0].match(/href\s*=\s*["']([^"']+)["']/i);
    if (hrefMatch && hrefMatch[1]) {
      try {
        return new URL(decodeEntities(hrefMatch[1]), pageUrl).href;
      } catch {
        // 非法 href，回退默认
      }
    }
  }
  return `${pageUrl.origin}/favicon.ico`;
}

/** 从响应头/内容推断字符集并解码（兼容 GBK 等中文站点；0.19.0 批 3 C109 export 提升——
 *  clip-service 词族复用零行为变化） */
export function decodeBody(buffer: Buffer, contentType: string | null): string {
  let charset: string | null = null;
  const headerMatch = contentType?.match(/charset=([\w-]+)/i);
  if (headerMatch) charset = headerMatch[1];
  if (!charset) {
    const head = buffer.subarray(0, 4096).toString('latin1');
    const metaMatch = head.match(/<meta[^>]+charset\s*=\s*["']?([\w-]+)/i);
    if (metaMatch) charset = metaMatch[1];
  }
  if (!charset) return buffer.toString('utf8');
  try {
    return new TextDecoder(charset).decode(buffer);
  } catch {
    // 未知字符集回退 utf-8
    return buffer.toString('utf8');
  }
}

export class LinkFetcherImpl implements LinkFetcher {
  /**
   * 抓取网页元信息。
   * @returns 成功返回 {title, summary, favicon}；任何失败（网络/超时/非 HTML）返回 null
   */
  async fetchMeta(url: string): Promise<FetchMeta | null> {
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      return null;
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      const res = await fetch(parsed.href, {
        signal: controller.signal,
        redirect: 'follow',
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; LocalKnowledgeBase/0.1)',
          Accept: 'text/html,application/xhtml+xml'
        }
      });
      if (!res.ok) return null;

      // 限长读取，防御超大页面
      const reader = res.body?.getReader();
      let buffer: Buffer;
      if (reader) {
        const chunks: Uint8Array[] = [];
        let total = 0;
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            chunks.push(value);
            total += value.byteLength;
            if (total >= FETCH_MAX_BYTES) break;
          }
        }
        reader.releaseLock();
        buffer = Buffer.concat(chunks).subarray(0, FETCH_MAX_BYTES);
      } else {
        const ab = await res.arrayBuffer();
        buffer = Buffer.from(ab).subarray(0, FETCH_MAX_BYTES);
      }

      const contentType = res.headers.get('content-type');
      if (contentType && !/text\/html|application\/xhtml/i.test(contentType)) {
        // 非 HTML 资源：仅回标题为域名
        return { title: parsed.hostname, favicon: extractFavicon('', parsed) };
      }

      const html = decodeBody(buffer, contentType);
      const title = extractTitle(html) ?? extractMeta(html, 'og:title') ?? parsed.hostname;
      const summary = extractMeta(html, 'og:description') ?? extractMeta(html, 'description') ?? undefined;
      return { title, summary, favicon: extractFavicon(html, parsed) };
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }
}