/**
 * export-html.ts：单篇笔记 HTML 导出组装纯函数模块（0.11.0 批次 4 C11，设计 1.6）。
 * 零 DOM、零 store、零 electron（node 可单测）；渲染接线（kbmedia fetch / renderToStaticMarkup
 * 调用）在 store 动作与组件层（§8 共享约定）。
 *
 * 模板 CSS 取舍（设计 1.3-D3 定夺②）：不采运行时 getComputedStyle 读 token（暗色主题污染 +
 * 离线快照复杂度反超），采手写内嵌浅色样式表——取值为 global.css 浅色 token 分区快照
 * （纸白画布 #fafaf9 / 墨色文字 #24292f / 青绿主色 #0d9488 / 发丝边框 #e6e8ec）；
 * token 值日后调整需手工同步本文件（§8 共享约定登记 + 单测断言关键值存在）。
 * 导出产物为静态浅色文件、不随应用主题（PRD 口径，状态栏说明承担）。
 *
 * 零外链红线：产物无 <link rel=stylesheet>、无 <script>、无 @import、无 url(http 资源引用；
 * 正文中的外部超链接 <a href="https://…"> 属用户内容，保留——非资源加载。
 * 三形态正则族镜像 core ExportNaming 约定（渲染层不跨层 import core，§8 登记口径重复）。
 */

/** 图片内嵌大小护栏：单图超过该字节数不内嵌（data URI 膨胀失控防护）→ 占位说明 */
export const EXPORT_HTML_IMAGE_MAX_BYTES = 8 * 1024 * 1024;

/** 媒体处理四态：站内图片内嵌 data URI / 音视频 file:// 可点击链接 / 缺失或过大占位 / 外部或未识别原样 */
export type ExportMediaAction =
  | { kind: 'embed'; dataUri: string }
  | { kind: 'link'; url: string }
  | { kind: 'placeholder'; text: string }
  | { kind: 'keep' };

/** 图片语法：![alt](target "title"?)（镜像 ExportNaming 约定） */
const IMAGE_RE = /!\[([^\]]*)\]\(([^()\s]+)((?:\s+"[^"]*")?)\)/g;

/** 链接语法（排除图片语法）：[alt](target "title"?) */
const LINK_RE = /(?<!!)\[([^\]]*)\]\(([^()\s]+)((?:\s+"[^"]*")?)\)/g;

/** HTML src 属性（video/audio/img/iframe/source）：组1=前缀（含标签名与 src=），组2=目标 */
const HTML_SRC_RE = /(<(?:video|audio|img|iframe|source)\b[^>]*?\bsrc\s*=\s*)"([^"]+)"/gi;

/** 是否外部 URL：带协议的绝对 URL（file://、http(s)://、siyuan:// 等）或页内锚点或 data: URI */
function isExternalUrl(target: string): boolean {
  return /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(target) || target.startsWith('#') || /^data:/i.test(target);
}

/** 路径归一：统一反斜杠、去前导 ./ 与 /（与 ExportNaming.normPath / siyuan-convert.normPath 同规则） */
function normPath(p: string): string {
  return p.replace(/\\/g, '/').replace(/^\.\//, '').replace(/^\//, '');
}

/** 站内媒体引用判定：归一后以 media/ 开头（fixed 与 flat 布局都在 media/ 下） */
function isMediaRef(target: string): boolean {
  if (isExternalUrl(target)) return false;
  return normPath(target).startsWith('media/');
}

/**
 * 站内媒体引用提取（镜像 ExportNaming.extractMediaRefs 约定）：
 * 图片语法 / 链接语法 / HTML src 三形态；按出现顺序去重；`./media/…` 与 `/media/…` 归一为 `media/…`；
 * 外部 URL 与非 media/ 路径不提取。
 * @returns 归一后的库根相对路径（media/… 形态），可直接构造 kbmedia:// URL 或 file:// 链接
 */
export function extractExportMediaRefs(body: string): string[] {
  const refs: string[] = [];
  const seen = new Set<string>();
  const collect = (target: string): void => {
    if (!isMediaRef(target)) return;
    const norm = normPath(target);
    if (seen.has(norm)) return;
    seen.add(norm);
    refs.push(norm);
  };
  for (const m of body.matchAll(IMAGE_RE)) collect(m[2]);
  for (const m of body.matchAll(LINK_RE)) collect(m[2]);
  for (const m of body.matchAll(HTML_SRC_RE)) collect(m[2]);
  return refs;
}

/**
 * 正文媒体引用改写（设计 1.6.2）：三形态逐出现调用 resolver（target 已归一为库根相对 media/ 形态，
 * 与 extractExportMediaRefs 输出同口径——预解析映射可直接命中；外部/未提取目标 miss → keep）。
 * 四态落位：
 * - 图片语法：embed → data URI；link → 降级为普通链接文本 `[alt](file://…)`；placeholder → 整段替换为占位文本；
 * - 链接语法：embed/link → 目标替换；placeholder → 整段替换为占位文本；
 * - HTML src：embed/link → src 值替换（浏览器本地播放尝试，UNCLEAR-4）；placeholder → 整个开始标签替换为占位文本；
 * - keep → 原样（外部 URL/未识别）。
 */
export function rewriteBodyForExport(
  body: string,
  resolve: (ref: { target: string; form: 'image' | 'link' | 'html' }) => ExportMediaAction
): string {
  // 外部 URL/锚点/data: 一律原样（不送 resolver——图片形态降级为链接后 file:// 目标在链接形态
  // 二次扫描中亦不得被占位/改写；「外部超链接属用户内容保留」红线）
  let out = body.replace(IMAGE_RE, (whole, alt: string, target: string, title: string) => {
    if (isExternalUrl(target)) return whole;
    const action = resolve({ target: normPath(target), form: 'image' });
    if (action.kind === 'embed') return `![${alt}](${action.dataUri}${title})`;
    if (action.kind === 'link') return `[${alt}](${action.url}${title})`;
    if (action.kind === 'placeholder') return action.text;
    return whole;
  });
  out = out.replace(LINK_RE, (whole, alt: string, target: string, title: string) => {
    if (isExternalUrl(target)) return whole;
    const action = resolve({ target: normPath(target), form: 'link' });
    if (action.kind === 'embed') return `[${alt}](${action.dataUri}${title})`;
    if (action.kind === 'link') return `[${alt}](${action.url}${title})`;
    if (action.kind === 'placeholder') return action.text;
    return whole;
  });
  out = out.replace(HTML_SRC_RE, (whole, prefix: string, target: string) => {
    if (isExternalUrl(target)) return whole;
    const action = resolve({ target: normPath(target), form: 'html' });
    if (action.kind === 'embed') return `${prefix}"${action.dataUri}"`;
    if (action.kind === 'link') return `${prefix}"${action.url}"`;
    if (action.kind === 'placeholder') return action.text;
    return whole;
  });
  return out;
}

/**
 * 知识库内媒体相对路径 → file:// 绝对 URL（音视频不内嵌转可点击链接用，设计 1.6.2）：
 * Windows 盘符（C:/… → file:///C:/…）、反斜杠归一、逐段 encodeURIComponent（中文/空格安全）。
 */
export function toFileUrl(kbRoot: string, mediaRel: string): string {
  const norm = (p: string): string => p.replace(/\\/g, '/');
  const root = norm(kbRoot).replace(/\/+$/, '');
  const rel = norm(mediaRel).replace(/^\/+/, '');
  const abs = `${root}/${rel}`;
  const drive = /^([a-zA-Z]):\//.exec(abs);
  const tail = drive !== null ? abs.slice(drive[0].length) : abs.replace(/^\/+/, '');
  const segments = tail.split('/').map((s) => encodeURIComponent(s)).join('/');
  return drive !== null ? `file:///${drive[1]}:/${segments}` : `file:///${segments}`;
}

/** HTML 文本转义（标题/meta/链接/摘要注入模板前转义） */
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** 本地时间 → yyyy-MM-dd HH:mm（脚注导出时间） */
function localStamp(date: Date): string {
  const pad = (value: number): string => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** buildExportHtml 入参（linkUrl/summary 为 P1 类型感知模板可选入参，设计 1.6.3） */
export interface ExportHtmlInput {
  /** 笔记标题（转义后注入 <title> 与 h1） */
  title: string;
  /** 类型徽标文本（图文/链接/视频/音乐） */
  typeLabel: string;
  /** 标签列表（空标签过滤；' · ' 连接） */
  tags: string[];
  /** 更新时间展示串（调用方预格式化，如「2026-12-20 01:00」） */
  updatedAt: string;
  /** 正文 HTML 片段（ReactMarkdown + renderToStaticMarkup 产物，已含媒体改写） */
  bodyHtml: string;
  /** P1 类型感知：link 类型原始 URL（meta 行下突出展示，可点击） */
  linkUrl?: string;
  /** P1 类型感知：link/video/music 摘要（正文前独立段落） */
  summary?: string;
}

/**
 * 自包含 HTML 文档组装（设计 1.6.1 模板）：<!DOCTYPE html> + <html lang="zh-CN"> +
 * <head>（charset + viewport + 转义 <title> + 内嵌浅色样式表）+ <body><article>
 * （h1 标题转义 + meta 行「类型 · 标签 · 更新于」+ 纸面说明小字 + 可选 link/summary 块 + 正文片段）
 * + </article> + 紧凑脚注（来源应用名/导出时间）。零外链：样式表无任何外部资源引用。
 */
export function buildExportHtml(input: ExportHtmlInput): string {
  const title = escapeHtml(input.title);
  const typeLabel = escapeHtml(input.typeLabel);
  const updatedAt = escapeHtml(input.updatedAt);
  const tags = input.tags.filter((t) => t.trim().length > 0).map(escapeHtml).join(' · ');
  const metaBits = [typeLabel, tags, `更新于 ${updatedAt}`].filter((s) => s.length > 0).join(' · ');
  const linkBlock =
    input.linkUrl !== undefined && input.linkUrl.length > 0
      ? `<p class="link-url"><a href="${escapeHtml(input.linkUrl)}">${escapeHtml(input.linkUrl)}</a></p>`
      : '';
  const summaryBlock =
    input.summary !== undefined && input.summary.trim().length > 0
      ? `<p class="summary">${escapeHtml(input.summary.trim())}</p>`
      : '';
  const exportedAt = localStamp(new Date());
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>
/* 内嵌浅色样式表——global.css 浅色 token 分区值快照（纸白画布/墨色文字/青绿主色/发丝边框）；
   token 调整时手工同步本文件（§8 共享约定）；导出产物为静态浅色文件、不随应用主题 */
:root { color-scheme: light; }
* { box-sizing: border-box; }
body { margin: 0; background: #fafaf9; color: #24292f; font: 15px/1.75 -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif; }
article { max-width: 720px; margin: 0 auto; padding: 48px 24px 32px; }
h1 { font-size: 26px; line-height: 1.4; margin: 0 0 8px; }
h2 { font-size: 20px; margin: 32px 0 12px; padding-bottom: 6px; border-bottom: 1px solid #e6e8ec; }
h3 { font-size: 17px; margin: 24px 0 8px; }
h4, h5, h6 { font-size: 15px; margin: 20px 0 6px; }
p { margin: 0 0 12px; }
a { color: #0d9488; text-decoration: none; }
a:hover { text-decoration: underline; }
.meta { color: #667085; font-size: 13px; margin: 0 0 4px; }
.theme-note { color: #98a2b3; font-size: 12px; margin: 0 0 24px; }
.link-url { margin: 0 0 12px; word-break: break-all; }
.summary { color: #667085; background: #f4faf9; border-left: 3px solid #0d9488; padding: 8px 12px; margin: 0 0 16px; font-size: 14px; }
img { max-width: 100%; height: auto; }
video, audio { max-width: 100%; }
blockquote { margin: 12px 0; padding: 8px 16px; background: #f4faf9; border-left: 3px solid #e6e8ec; color: #667085; }
code { font-family: Consolas, "Cascadia Mono", ui-monospace, "SF Mono", Menlo, monospace; background: #f8fafc; color: #475467; padding: 1px 5px; border-radius: 4px; font-size: 13.5px; }
pre { background: #f8fafc; border: 1px solid #e6e8ec; border-radius: 8px; padding: 12px 16px; overflow-x: auto; }
pre code { background: none; padding: 0; color: #364154; }
table { border-collapse: collapse; max-width: 100%; margin: 12px 0; }
th, td { border: 1px solid #e6e8ec; padding: 6px 10px; font-size: 14px; }
th { background: #f2f4f6; }
hr { border: none; border-top: 1px solid #e6e8ec; margin: 24px 0; }
ul, ol { padding-left: 24px; margin: 0 0 12px; }
footer { max-width: 720px; margin: 0 auto; padding: 16px 24px 40px; color: #98a2b3; font-size: 12px; text-align: center; border-top: 1px solid #e6e8ec; }
@media print {
  body { background: #ffffff; }
  article { padding: 0; max-width: none; }
  .theme-note, footer { display: none; }
  h2, h3 { break-after: avoid; }
  pre, table, blockquote { break-inside: avoid; }
  a { color: #24292f; }
}
</style>
</head>
<body>
<article>
<h1>${title}</h1>
<p class="meta">${metaBits}</p>
<p class="theme-note">导出于浅色纸面，不随应用主题。</p>
${linkBlock}
${summaryBlock}
${input.bodyHtml}
</article>
<footer>由「本地知识库」导出 · ${exportedAt}</footer>
</body>
</html>
`;
}