/**
 * C109 网页剪藏主进程编排（0.19.0 批 3 iter-4；system-design §4.3 频道面/§4.5 写序——
 * ipc-handlers clip 域薄委托，编排落本模块（坑 #12 新逻辑外提纪律——ipc-handlers 仅
 * handle 注册行 + 头注））。
 *
 * fetch 面（clip:fetch）：URL 校验（scheme 白名单 http/https——URL 构造校验，危险协议
 * 阻断坑 #8 族；私网地址不拦截——单人本地工具语义，link-fetcher 现状同族诚实登记）+
 * Node fetch（FETCH_TIMEOUT_MS/FETCH_MAX_BYTES 常量复用——link-fetcher 限读同纪律管线
 * 副本，video-fetcher :337 同族先例）+ 元数据提取（link-fetcher 词族复用：decodeBody/
 * extractTitle/extractFavicon——export 提升零行为变化）+ 任何失败降级 ok 信封
 * （degraded/degradeReason 中文原因——错误面仅 URL 校验 VALIDATION；EARS「不得报错
 * 崩溃」数据面：降级零抛错）。失败面 title 空 = 元数据零收获（渲染层错误态判别数据面）；
 * 非 HTML/空正文 = title  hostname 兜底携带（降级卡面——link-fetcher :143 同族词族）。
 *
 * save 面（clip:save——§4.5 写序编排，坑 #1 纪律承接）：
 * ① notes.create（type='note'，meta.url=sourceUrl 既有键复用零 front-matter 新键 OQ7
 *    零触发；favicon 既有键有则携带；tags 零自动打标；body=来源披露首行+提取 Markdown
 *    原文（远程图 URL 暂存））→ 得 noteId + mtime 基准（create 响应不携 mtime——create
 *    后即读 readWithMtime fresh 基准）；
 * ② 逐图：扫描 body 远程图 URL（shared/clip-snapshot scanRemoteImageUrls http/https
 *    图片语法——degradedImages 预标记跳过）→ fetch 下载（FETCH_MAX_BYTES/timeout 复用
 *    + AbortSignal 贯穿——坑 #7）→ media-service.saveImage 面本地化（<noteId>-<n>.<ext>
 *    命名既有——媒体面选型登记 §7.3：main 内编排直调 media-service，非 media:saveImage
 *    频道往返——网络与落盘同进程零渲染层出网面）→ 收集相对路径；
 * ③ body 重写（rewriteRemoteImages 远程 URL→本地相对路径）→ notes.update（mtime 乐观
 *    锁——基准 fresh；写成功后 best-effort 重读基准纪律——失败零阻断 update 响应兜底）。
 * 单图失败降级：该图保留远程 URL + 计数（不丢内容——正文文本完整；渲染层按返回 body
 * 剩余远程图计数状态栏披露「N 张图片未能本地化，已保留原始链接」——零信封扩展零新
 * 推送频道，clip:progress 批 3+ 议题升级路径在册）。
 * 降级笔记（degraded——payload 零 degraded 键，空 bodyMarkdown 推断面登记）：buildClipNote
 * → link 型 C02 元数据笔记（笔记创建必成功——EARS 不丢内容不崩溃）；零图本地化（空 body）。
 * 零图零改动面：skip update（零 pointless write 零历史快照噪音——C05 语义诚实）。
 *
 * fetchedAt 口径登记：payload 零 fetchedAt 键（§4.3 verbatim）——保存编排时刻为快照
 * fetchedAt（抓取时刻不携带；披露项登记 ITERATION-NOTES §6）。
 */
import { FETCH_MAX_BYTES, FETCH_TIMEOUT_MS } from '../shared/constants';
import type { ClipFetchPayload, ClipFetchResult, ClipSavePayload } from '../shared/ipc';
import {
  buildClipNote,
  rewriteRemoteImages,
  scanRemoteImageUrls,
  type ClipSnapshot
} from '../shared/clip-snapshot';
import type { Note } from '../shared/types';
import { ValidationError } from '../core/safe-fs';
import { decodeBody, extractFavicon, extractTitle } from './link-fetcher';
import type { CoreServiceBundle } from './ipc-handlers';

/** 抓取 UA（link-fetcher :112 同族词族——管线 plumbing 非口径单源面，登记） */
const CLIP_FETCH_USER_AGENT = 'Mozilla/5.0 (compatible; LocalKnowledgeBase/0.1)';

/** URL 校验（fetch/save 两域共用前置）：URL 构造校验 + scheme 白名单 http/https——
 *  危险协议阻断坑 #8 族（javascript:/file:/data: 等构造可达但协议拒绝）；私网地址
 *  不拦截（单人本地工具语义——link-fetcher 现状同族诚实登记）。非法 → ValidationError
 *  中文（VALIDATION 信封——渲染层近场校验前置 + 主进程防御双层，LinkCollector 同构）。 */
function validateClipUrl(raw: string): URL {
  const trimmed = (raw ?? '').trim();
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new ValidationError('地址格式无效');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new ValidationError('仅支持 http/https 网页地址');
  }
  return parsed;
}

/** 限长读取（FETCH_MAX_BYTES 防御超大页面——link-fetcher :118-138 同纪律管线；
 *  reader 循环 plumbing 副本，video-fetcher :337 同族先例——常量单源 constants 复用） */
async function readCappedBody(res: Response): Promise<Buffer> {
  const reader = res.body?.getReader();
  if (!reader) {
    const ab = await res.arrayBuffer();
    return Buffer.from(ab).subarray(0, FETCH_MAX_BYTES);
  }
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
  return Buffer.concat(chunks).subarray(0, FETCH_MAX_BYTES);
}

/**
 * clip:fetch 编排——用户显式触发出网（§10 数据边界①：触发 = 用户输入 URL + 点击抓取，
 * 应用零主动行为）。任何失败降级 ok 信封（degraded=true + degradeReason 中文原因）零抛错；
 * 仅 URL 非法 VALIDATION 抛错面。bodyHtml = 原始 HTML（限长后全文——提取在渲染层 §4.4）。
 */
export async function fetchClipSnapshot(payload: ClipFetchPayload): Promise<ClipFetchResult> {
  const parsed = validateClipUrl(payload?.url ?? '');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(parsed.href, {
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'User-Agent': CLIP_FETCH_USER_AGENT,
        Accept: 'text/html,application/xhtml+xml'
      }
    });
    if (!res.ok) {
      return { sourceUrl: parsed.href, title: '', degraded: true, degradeReason: `HTTP ${res.status}` };
    }
    const contentType = res.headers.get('content-type');
    const buffer = await readCappedBody(res);
    if (contentType && !/text\/html|application\/xhtml/i.test(contentType)) {
      // 非 HTML 资源：元数据面携带（hostname 标题 + 默认 favicon——link-fetcher :143 同族），
      // 正文不可用降级（渲染层降级卡面——link 收藏元数据行为可达）
      return {
        sourceUrl: parsed.href,
        title: parsed.hostname,
        favicon: extractFavicon('', parsed),
        degraded: true,
        degradeReason: '目标不是 HTML 页面，正文不可用'
      };
    }
    const html = decodeBody(buffer, contentType);
    if (html.trim().length === 0) {
      return {
        sourceUrl: parsed.href,
        title: parsed.hostname,
        favicon: extractFavicon('', parsed),
        degraded: true,
        degradeReason: '页面正文为空'
      };
    }
    return {
      sourceUrl: parsed.href,
      title: extractTitle(html) ?? parsed.hostname,
      favicon: extractFavicon(html, parsed),
      bodyHtml: html
    };
  } catch {
    // 网络/超时/读取失败——降级元数据面（C02 行为基线）；title 空 = 渲染层错误态判别
    const reason = controller.signal.aborted ? '请求超时' : '网络不可达或请求失败';
    return { sourceUrl: parsed.href, title: '', degraded: true, degradeReason: reason };
  } finally {
    clearTimeout(timer);
  }
}

/** 单图下载（FETCH_TIMEOUT_MS/FETCH_MAX_BYTES 复用 + AbortSignal 贯穿——坑 #7；
 *  扩展名判定归 media-service.saveImage 魔数探测面——未识别格式抛错入失败降级计数） */
async function downloadClipImage(url: string): Promise<Buffer> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: 'follow',
      headers: { 'User-Agent': CLIP_FETCH_USER_AGENT }
    });
    if (!res.ok) throw new ValidationError(`图片下载失败: HTTP ${res.status}`);
    const buffer = await readCappedBody(res);
    if (buffer.length === 0) throw new ValidationError('图片内容为空');
    return buffer;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * clip:save 编排（§4.5 写序——见头注；out IpcResult<Note>：正常 = note 型全文笔记，
 * 降级 = link 型 C02 元数据笔记。失败保内容：URL/元数据必落（create 必成功面）。
 */
export async function saveClipNote(services: CoreServiceBundle, payload: ClipSavePayload): Promise<Note> {
  const parsed = validateClipUrl(payload?.sourceUrl ?? '');
  const markdown = payload?.bodyMarkdown ?? '';
  // 空 body = 提取失败降级面推断（payload 零 degraded 键——§4.3 verbatim 契约内唯一诚实判别）
  const degraded = markdown.trim().length === 0;
  const fetchedAt = new Date().toISOString(); // 保存编排时刻口径（头注登记）
  const snapshot: ClipSnapshot = {
    url: parsed.href,
    title: payload?.title ?? '',
    fetchedAt,
    markdown,
    mediaRefs: scanRemoteImageUrls(markdown),
    degraded,
    ...(degraded ? { degradeReason: '正文提取失败' } : {})
  };
  const draft = buildClipNote(snapshot);
  // favicon 既有键有则携带（§4.5——零新键；buildClipNote 契约面外编排补充）
  const favicon = (payload?.favicon ?? '').trim();
  if (favicon.length > 0) draft.meta.favicon = favicon;

  if (degraded) {
    // 降级笔记：link 型元数据面——创建必成功（EARS）；零图本地化（空 body 零图可扫）
    return services.notes.create(draft);
  }

  // ① create——body = 来源披露首行 + 提取 Markdown 原文（远程图 URL 暂存；buildClipNote
  //    字节级透传契约不变——披露行在快照 markdown 组装期合成，非构造后改写）
  const composed = `> 来源：${parsed.href} · 剪藏时间：${fetchedAt}\n\n${markdown}`;
  draft.body = composed;
  const created = await services.notes.create(draft);
  const noteId = created.meta.id;
  const noteRel = created.relativePath;
  // mtime 基准（§4.5——create 响应不携 mtime：create 后即读 fresh 基准；图片下载窗口期
  // 外部写 → 乐观锁 CONFLICT 诚实信封坑 #1 纪律承载）
  const { mtimeMs } = await services.notes.readWithMtime(noteId);

  // ② 逐图本地化（预标记 degradedImages——渲染层提取期面 v1 零产出契约完整性预留：
  //    预标记图跳过下载保留远程并计入披露计数）
  const preMarked = new Set(payload?.degradedImages ?? []);
  const targets = scanRemoteImageUrls(composed).filter((url) => !preMarked.has(url));
  const mapping: Record<string, string> = {};
  for (const imageUrl of targets) {
    try {
      const buffer = await downloadClipImage(imageUrl);
      mapping[imageUrl] = await services.media.saveImage(noteRel, buffer);
    } catch {
      // 单图失败降级：保留远程 URL（不丢内容——正文文本完整图引用退化远程面 §4.5）
    }
  }
  // 零本地图 = body 零改动 → skip update（零 pointless write 零历史快照噪音；
  // 失败/预标记图保留远程由渲染层剩余计数披露承载）
  if (Object.keys(mapping).length === 0) {
    return created;
  }

  // ③ body 重写 + update（mtime 乐观锁——基准 fresh）
  const rewritten = rewriteRemoteImages(composed, mapping);
  const updated = await services.notes.update(noteId, { ...created, body: rewritten }, mtimeMs);
  // 写成功后 best-effort 重读基准纪律（§4.5——失败零阻断：update 响应为兜底真值）
  try {
    const fresh = await services.notes.readWithMtime(noteId);
    return fresh.note;
  } catch {
    return updated;
  }
}