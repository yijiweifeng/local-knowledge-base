/**
 * MarkdownConverter：本地 Markdown ↔ 思源 Markdown 的内容转换（设计 1.10，纯函数）。
 *
 * 硬约束（设计 8 / T02 完成判定）：本文件不得 import 任何做 IO 的模块——
 * 本文件零 import，全部规则以集中常量表呈现（风险 R8：真实环境取样后只改这里）。
 * 转换失败不抛错：原位置留占位、逐条列入 issues（简体中文），不连坐其他内容（P0-19）。
 */

// ---- 规则表（R8：集中管理，取样后调整只改这里） ----

/** 视频扩展名（小写，不含点）；与 MediaService 的视频白名单一致 */
const VIDEO_EXTS = new Set(['mp4', 'webm', 'mov', 'mkv', 'avi', 'm4v']);
/** 音频扩展名（小写，不含点） */
const AUDIO_EXTS = new Set(['mp3', 'wav', 'm4a', 'ogg', 'opus', 'aac', 'flac']);
/** 图片扩展名（小写，不含点）；其余附件一律按「其他」处理 */
const IMAGE_EXTS = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'ico', 'avif']);

/** 零宽与不可见字符（标题清洗用）：软连字符/ZWSP/ZWNJ/ZWJ/LRM/RLM/word-joiner 系列/BOM */
const INVISIBLE_CHARS_RE = /[\u00AD\u200B-\u200F\u2060-\u2064\uFEFF]/g;
/** 私用区字符（标题清洗用）：BMP 私用区 + 两个补充私用区 */
const PRIVATE_USE_RE = /[\uE000-\uF8FF]|[\u{F0000}-\u{FFFFD}]|[\u{100000}-\u{10FFFD}]/gu;
/** 思源文档标题上限（码点；内核规范化限制 512，设计 1.10） */
const TITLE_MAX_CODEPOINTS = 512;
/** 标签内逗号 → 「、」（P0-05：思源按逗号切分标签） */
const TAG_COMMA_RE = /[,，]/g;

/** Markdown 图片语法：![alt](target "title")；target 不允许含空白与右括号（本应用的媒体路径均无空格） */
const IMAGE_RE = /!\[([^\]]*)\]\(([^()\s]+)(?:\s+"[^"]*")?\)/g;
/** Markdown 链接语法（排除图片：前面不是 !） */
const LINK_RE = /(?<!!)\[([^\]]*)\]\(([^()\s]+)(?:\s+"[^"]*")?\)/g;
/** HTML 的 src 属性（video/audio/img/iframe/source；仅提取用） */
const HTML_SRC_RE = /<(video|audio|img|iframe|source)\b[^>]*?\bsrc\s*=\s*"([^"]+)"/gi;
/** 完整的 <video> 元素（转换用：整标签替换为本地图片语法引用） */
const HTML_VIDEO_RE = /<video\b[^>]*\bsrc\s*=\s*"([^"]+)"[^>]*>(?:\s*<\/video>)?/gi;
/** 完整的 <audio> 元素（转换用） */
const HTML_AUDIO_RE = /<audio\b[^>]*\bsrc\s*=\s*"([^"]+)"[^>]*>(?:\s*<\/audio>)?/gi;
/** 思源资源路径：assets/ 开头（导出形态可能带前导 / 或 ./） */
const ASSETS_PATH_RE = /^\.?\/?assets\//i;

// ---- 公开类型 ----

/** 媒体映射：本地相对路径 ↔ 思源资源路径（引擎在上传/下载成功后写入；失败时带中文原因） */
export interface MediaMapping {
  /** 本地相对路径（POSIX，如 media/images/<笔记ID>-1.png） */
  localRel: string;
  /** 思源资源路径（上传返回的 succFiles[].path 或导出中的 assets 路径）；成功时给出 */
  remotePath?: string;
  /** 失败原因（简体中文，如「上传失败」「下载失败」）；失败时给出 */
  error?: string;
}

/** 转换结果：产物 + 结果条目 + 两个不完整标记 */
export interface ConversionResult {
  /** 转换产物 */
  markdown: string;
  /** 结果条目（简体中文，逐条进预览/结果列表：占位、被清洗的标题与标签、外部引用等） */
  issues: string[];
  /** 媒体不完整（上传/下载失败留了占位，P0-19） */
  mediaIncomplete: boolean;
  /** 含不完整内容（降级转换：块引用等思源专有形态按可读文本保留，P0-14） */
  lossy: boolean;
}

export type MediaKind = 'image' | 'video' | 'audio';

/** 本地媒体引用（extractLocalMediaRefs 产物；引擎据此上传，P0-18 去重） */
export interface LocalMediaRef {
  /** 原文中书写的相对路径 */
  ref: string;
  /** 媒体种类（按扩展名判定） */
  kind: MediaKind;
}

/** 思源资源引用（extractRemoteAssetRefs 产物；引擎据此下载） */
export interface RemoteAssetRef {
  /** 原文中的资源路径（assets/… 形态，原样保留） */
  remotePath: string;
  /** 媒体种类（按扩展名判定；非图片/视频/音频为 other，留「附件未同步」占位） */
  kind: MediaKind | 'other';
}

/** 标题清洗结果（设计 1.10 标题行） */
export interface TitleResult {
  /** 清洗后的标题 */
  title: string;
  /** 是否做过实质调整（清除不可见字符 / 点号改名 / 空标题改名 / 截断）；调整过要逐条列入结果 */
  adjusted: boolean;
  /** 调整说明（简体中文，进结果条目） */
  issue?: string;
  /**
   * 退一步的兜底标题：只保留字母、数字、汉字与空格。
   * 思源仍判 invalidTitle 时引擎用它重试（设计 1.10）；与清洗后标题相同或为空时为 undefined。
   */
  fallbackTitle?: string;
}

/** 标签清洗结果（P0-05） */
export interface TagsResult {
  /** 清洗后的标签列表（逗号已替换为「、」，空白标签已剔除） */
  tags: string[];
  /** 逐条替换说明（简体中文，进结果列表） */
  issues: string[];
}

// ---- 内部工具 ----

/** 取扩展名（小写，不含点）；无扩展名返回空串 */
function extOf(path: string): string {
  const base = path.split(/[\\/]/).pop() ?? '';
  const dot = base.lastIndexOf('.');
  return dot >= 0 ? base.slice(dot + 1).toLowerCase() : '';
}

/** 按扩展名判定媒体种类；未知扩展名返回 other（调用方决定兜底） */
function kindByExt(path: string): MediaKind | 'other' {
  const ext = extOf(path);
  if (VIDEO_EXTS.has(ext)) return 'video';
  if (AUDIO_EXTS.has(ext)) return 'audio';
  if (IMAGE_EXTS.has(ext)) return 'image';
  return 'other';
}

/** 路径归一：统一反斜杠、去前导 ./ 与 /，用于映射查表比较 */
function normPath(p: string): string {
  return p.replace(/\\/g, '/').replace(/^\.\//, '').replace(/^\//, '');
}

/** 是否外部 URL（带协议的绝对 URL、页内锚点、siyuan://） */
function isExternalUrl(target: string): boolean {
  return /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(target) || target.startsWith('#') || target.startsWith('siyuan://');
}

/** 是否本地媒体路径：media/ 目录开头（fixed 与 flat 布局都在 media/ 下），或裸的媒体扩展名文件 */
function isLocalMediaPath(target: string): boolean {
  const norm = normPath(target);
  if (norm.startsWith('media/')) return true;
  const ext = extOf(norm);
  return VIDEO_EXTS.has(ext) || AUDIO_EXTS.has(ext) || IMAGE_EXTS.has(ext);
}

/** 占位行文本（设计 1.10：`> 图片缺失：<路径>（原因）`，`<>` 为模板记号，实际不带尖括号） */
function placeholder(kindLabel: string, path: string, reason: string): string {
  return `> ${kindLabel}缺失：${path}（${reason}）`;
}

// ---- 标题与标签清洗 ----

/**
 * 思源文档标题清洗（设计 1.10 标题行）：
 * 去零宽字符与私用区字符 → 去首尾空白 → `.`/`..` 与空标题用「未命名」→ 截断到 512 码点。
 * 被实质调整的标题逐条列入结果（issue）；同时给出兜底标题（invalidTitle 重试用）。
 */
export function sanitizeDocTitle(rawTitle: string): TitleResult {
  const issues: string[] = [];
  let title = rawTitle;
  let adjusted = false;

  // 不可见字符与私用区字符：replace 后比较（.test 对 /g 正则有 lastIndex 状态，不用）
  const cleaned = title.replace(INVISIBLE_CHARS_RE, '').replace(PRIVATE_USE_RE, '');
  if (cleaned !== title) {
    title = cleaned;
    adjusted = true;
    issues.push('标题含不可见字符或私用区字符，已清除');
  }
  title = title.trim();
  if (title === '.' || title === '..') {
    title = '未命名';
    adjusted = true;
    issues.push('标题仅为点号，已改为「未命名」');
  } else if (title.length === 0) {
    title = '未命名';
    adjusted = true;
    issues.push('标题为空，已改为「未命名」');
  }
  const codepoints = [...title];
  if (codepoints.length > TITLE_MAX_CODEPOINTS) {
    title = codepoints.slice(0, TITLE_MAX_CODEPOINTS).join('');
    adjusted = true;
    issues.push(`标题过长，已截断到 ${TITLE_MAX_CODEPOINTS} 个字符`);
  }

  // 兜底标题：只保留字母、数字、汉字与空格（设计 1.10「退一步」重试）
  let fallbackTitle: string | undefined;
  const fallback = title
    .replace(/[^\p{L}\p{N} ]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (fallback.length > 0 && fallback !== title) {
    const fp = [...fallback];
    fallbackTitle = fp.length > TITLE_MAX_CODEPOINTS ? fp.slice(0, TITLE_MAX_CODEPOINTS).join('') : fallback;
  }

  return { title, adjusted, issue: issues.length > 0 ? issues.join('；') : undefined, fallbackTitle };
}

/**
 * 标签清洗（P0-05）：含英文或中文逗号的标签替换为「、」（思源按逗号切分标签），
 * 逐条列入结果；顺带去首尾空白、剔除空标签。
 */
export function sanitizeTags(tags: string[]): TagsResult {
  const issues: string[] = [];
  const result: string[] = [];
  for (const tag of tags) {
    const trimmed = tag.trim();
    if (trimmed.length === 0) continue;
    const replaced = trimmed.replace(TAG_COMMA_RE, '、');
    if (replaced !== trimmed) {
      issues.push(`标签「${trimmed}」含逗号，已替换为「、」`);
    }
    result.push(replaced);
  }
  return { tags: result, issues };
}

// ---- 引用提取 ----

/**
 * 提取本地媒体引用（引擎上传前调用；同一文件被多篇笔记引用只上传一次，P0-18）。
 * 只收相对路径的媒体引用；http(s)/file:// 外部引用与 siyuan:// 链接不收。
 * 按出现顺序去重。
 */
export function extractLocalMediaRefs(markdown: string): LocalMediaRef[] {
  const refs: LocalMediaRef[] = [];
  const seen = new Set<string>();
  const collect = (target: string): void => {
    if (isExternalUrl(target)) return;
    if (!isLocalMediaPath(target)) return;
    const key = normPath(target);
    if (seen.has(key)) return;
    seen.add(key);
    const kind = kindByExt(key);
    // 未知扩展名的本地文件按图片处理（本应用的媒体命名都带已知扩展名，这里是兜底）
    refs.push({ ref: target, kind: kind === 'other' ? 'image' : kind });
  };
  for (const m of markdown.matchAll(IMAGE_RE)) collect(m[2]);
  for (const m of markdown.matchAll(LINK_RE)) collect(m[2]);
  for (const m of markdown.matchAll(HTML_SRC_RE)) collect(m[2]);
  return refs;
}

/**
 * 提取思源导出中的资源引用（assets/… 形态；引擎下载前调用）。
 * 覆盖图片语法、链接语法与 HTML src 属性；按出现顺序去重。
 */
export function extractRemoteAssetRefs(markdown: string): RemoteAssetRef[] {
  const refs: RemoteAssetRef[] = [];
  const seen = new Set<string>();
  const collect = (target: string): void => {
    const norm = normPath(target);
    if (!ASSETS_PATH_RE.test(norm)) return;
    const key = `/${norm}`;
    if (seen.has(key)) return;
    seen.add(key);
    refs.push({ remotePath: target, kind: kindByExt(norm) });
  };
  for (const m of markdown.matchAll(IMAGE_RE)) collect(m[2]);
  for (const m of markdown.matchAll(LINK_RE)) collect(m[2]);
  for (const m of markdown.matchAll(HTML_SRC_RE)) collect(m[2]);
  return refs;
}

// ---- 本地 → 思源 ----

/**
 * 本地 Markdown → 思源 Markdown（设计 1.10 上半表）：
 * - `![alt](media/…)` 图片 → `![alt](<思源资源路径>)`；上传失败原位置留「图片缺失」占位并标 mediaIncomplete；
 * - 视频/音频（图片语法或链接语法指向媒体文件）→ `<video>`/`<audio>` 块（本应用用图片语法引用视频，思源需要视频块）；
 * - file:// 外部引用的视频/音频 → 原样保留为文本 + 一行「该视频/音频为外部引用，未同步」；
 * - 不以 <div/<video/<audio/<iframe 开头的原始 HTML 块 → 整块包进 <div>…</div>（1.2 的 6b）。
 *
 * 说明：「转换失败的标签逐条列入结果」需要思源侧实时反馈（哪些标签被内核拒绝），
 * 纯函数无法静态判定，由引擎在 createDocByParent/updateBlock 失败时按 reason 补记（T03）。
 */
export function toSiyuanMarkdown(markdown: string, media: MediaMapping[]): ConversionResult {
  const issues: string[] = [];
  let mediaIncomplete = false;
  const byLocal = new Map<string, MediaMapping>();
  for (const m of media) byLocal.set(normPath(m.localRel), m);

  /** file:// 外部引用的视频/音频：原样保留为文本 + 一行说明（引用模式保存的视频不在知识库内） */
  const externalNote = (target: string): string | null => {
    if (!target.toLowerCase().startsWith('file://')) return null;
    const kind = kindByExt(target);
    if (kind !== 'video' && kind !== 'audio') return null;
    const label = kind === 'video' ? '视频' : '音频';
    issues.push(`${label}为外部引用，未同步：${target}`);
    return `> 该${label}为外部引用，未同步`;
  };

  /**
   * 解析本地媒体引用目标：
   * - null = 非本地媒体引用（外链等），原样保留；
   * - { remotePath } = 上传成功，给出思源资源路径；
   * - { failReason, label } = 上传失败或未提供映射：原位置留占位（P0-19 不连坐），标 mediaIncomplete。
   */
  const resolveTarget = (target: string): { remotePath: string } | { failReason: string; label: string } | null => {
    if (isExternalUrl(target)) return null;
    if (!isLocalMediaPath(target)) return null;
    const mapping = byLocal.get(normPath(target));
    const kind = kindByExt(target);
    const label = kind === 'video' ? '视频' : kind === 'audio' ? '音频' : '图片';
    if (mapping && mapping.remotePath) return { remotePath: mapping.remotePath };
    mediaIncomplete = true;
    const failReason = mapping?.error ?? '原因未知';
    issues.push(`${label}缺失：${target}（${failReason}）`);
    return { failReason, label };
  };

  /** 按媒体种类组装替换文本：视频/音频转块元素，图片保持图片语法（isImageLink=false）或链接语法 */
  const build = (target: string, alt: string, resolved: { remotePath: string } | { failReason: string; label: string }, isImageLink: boolean): string => {
    if ('failReason' in resolved) return placeholder(resolved.label, target, resolved.failReason);
    const kind = kindByExt(target);
    if (kind === 'video') return `<video src="${resolved.remotePath}"></video>`;
    if (kind === 'audio') return `<audio src="${resolved.remotePath}"></audio>`;
    return isImageLink ? `![${alt}](${resolved.remotePath})` : `[${alt}](${resolved.remotePath})`;
  };

  // 第一遍：图片语法
  let out = markdown.replace(IMAGE_RE, (whole, alt: string, target: string) => {
    const note = externalNote(target);
    if (note !== null) return `${whole}\n${note}`;
    const resolved = resolveTarget(target);
    return resolved === null ? whole : build(target, alt, resolved, true);
  });
  // 第二遍：链接语法——指向视频/音频的转块元素；指向图片的保持链接语法、仅替换资源路径
  // （否则思源端留下指向不存在本地路径的死链）；其余外链原样保留
  out = out.replace(LINK_RE, (whole, alt: string, target: string) => {
    const note = externalNote(target);
    if (note !== null) return `${whole}\n${note}`;
    const resolved = resolveTarget(target);
    return resolved === null ? whole : build(target, alt, resolved, false);
  });

  // 第三遍：原始 HTML 块包裹（逐行扫描）
  out = wrapRawHtmlBlocks(out, issues);

  return { markdown: out, issues, mediaIncomplete, lossy: false };
}

/** 已是 HTML 块形态、思源会直接识别的标签（设计 1.10：不以这些开头的原始 HTML 块才需要包裹） */
const HTML_BLOCK_OK_RE = /^<(div|video|audio|iframe)[\s>/]/i;
/** HTML 块起始行：<字母 开头且不是上述四种 */
const HTML_BLOCK_START_RE = /^<[a-zA-Z]/;

/**
 * 把「不以 <div/<video/<audio/<iframe 开头」的原始 HTML 块整块包进 <div>…</div>。
 * 块 = 从 HTML 起始行开始的、以 < 开头的连续非空行段（其后混排正文的段落不动，避免误包）。
 */
function wrapRawHtmlBlocks(markdown: string, issues: string[]): string {
  const lines = markdown.split('\n');
  const out: string[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (HTML_BLOCK_START_RE.test(line) && !HTML_BLOCK_OK_RE.test(line)) {
      const block: string[] = [line];
      let j = i + 1;
      while (j < lines.length && lines[j].trim().length > 0 && lines[j].trimStart().startsWith('<')) {
        block.push(lines[j]);
        j++;
      }
      out.push('<div>', ...block, '</div>');
      i = j;
      continue;
    }
    out.push(line);
    i++;
  }
  const wrapped = out.join('\n');
  if (wrapped !== markdown) issues.push('含原始 HTML 块，已包进 <div> 以便思源识别');
  return wrapped;
}

/**
 * 推送正文组装（设计 1.10 link 类型行）：link 类型笔记正文首行 `[原文链接](url)`，
 * 摘要在其下作引用块；其余类型原样返回。custom-kb-* 属性由引擎另行写入（setBlockAttrs）。
 */
export function composeSiyuanBody(input: {
  type: string;
  body: string;
  url?: string;
  summary?: string;
}): string {
  if (input.type !== 'link') return input.body;
  const head: string[] = [];
  const url = input.url?.trim();
  if (url) head.push(`[原文链接](${url})`);
  const summary = input.summary?.trim();
  if (summary) head.push(summary.split('\n').map((l) => `> ${l}`).join('\n'));
  if (head.length === 0) return input.body;
  return input.body.trim().length > 0 ? `${head.join('\n')}\n\n${input.body}` : head.join('\n');
}

// ---- 思源 → 本地 ----

/** 思源导出可能带的 YAML front-matter（yfm=false 时一般没有，出现即剥离；1.16 用例；连同其后空行一起剥） */
const FRONT_MATTER_RE = /^---\r?\n[\s\S]*?\r?\n---\r?\n(?:\r?\n)?/;

/**
 * 思源导出 Markdown → 本地 Markdown（设计 1.10 下半表）：
 * - 剥离思源导出可能带的 front-matter；
 * - `![alt](assets/…)`、`<video src="assets/…">`、`<audio src="assets/…">` → 下载后写本地 media/ 路径（映射由引擎给出）；
 * - 下载失败的资源原位置留占位并计入结果（P0-19），不连坐其他内容；
 * - 图片/视频/音频之外的附件 → 「附件未同步」占位，标 mediaIncomplete；
 * - `[锚文本](siyuan://blocks/…)` 等思源专有链接 → 保留锚文本为可读文本，标 lossy
 *   （展开的嵌入块、静态表格、拍平的超级块、闪卡正文同样按可读文本保留；
 *   它们的 lossy 标记主要来自引擎侧的降级检测 SQL（1.9），此处只处理可静态识别的 siyuan:// 形态）；
 * - 画板占位规则待真实环境取样后补充（R8【未核实】，集中改这里）。
 */
export function fromSiyuanMarkdown(markdown: string, media: MediaMapping[]): ConversionResult {
  const issues: string[] = [];
  let mediaIncomplete = false;
  let lossy = false;
  const byRemote = new Map<string, MediaMapping>();
  for (const m of media) {
    if (m.remotePath) byRemote.set(normPath(m.remotePath), m);
  }

  // front-matter 剥离（只剥开头一块）
  let body = markdown.replace(FRONT_MATTER_RE, '');

  /** 查思源资源映射并生成替换；返回 null 表示原样保留 */
  const resolveRemote = (target: string): string | null => {
    const norm = normPath(target);
    if (!ASSETS_PATH_RE.test(norm)) return null;
    const mapping = byRemote.get(norm);
    const kind = kindByExt(norm);
    if (mapping && mapping.localRel) {
      // 成功：图片/视频/音频一律写本地图片语法引用（目标名 <笔记ID>-<n>.<ext> 由引擎在映射里给出）
      return `![](${mapping.localRel})`;
    }
    if (mapping && mapping.error) {
      // 下载失败：原位置留占位并计入结果（P0-19），不连坐其他内容
      mediaIncomplete = true;
      issues.push(`媒体下载失败：${target}（${mapping.error}）`);
      return placeholder('媒体', target, mapping.error);
    }
    if (kind === 'other') {
      // 非媒体附件：本地知识库只同步图片、视频、音频
      const name = norm.split('/').pop() ?? target;
      mediaIncomplete = true;
      issues.push(`附件未同步：${name}（本地知识库仅同步图片、视频、音频）`);
      return `> 附件未同步：${name}（本地知识库仅同步图片、视频、音频）`;
    }
    // 是媒体但引擎没给映射（漏下载）：留占位，标不完整
    mediaIncomplete = true;
    const label = kind === 'video' ? '视频' : kind === 'audio' ? '音频' : '图片';
    issues.push(`${label}未下载：${target}`);
    return placeholder(label, target, '未下载');
  };

  // <video>/<audio> 整元素 → 本地图片语法引用
  body = body.replace(HTML_VIDEO_RE, (whole, target: string) => {
    const replacement = resolveRemote(target);
    return replacement === null ? whole : replacement;
  });
  body = body.replace(HTML_AUDIO_RE, (whole, target: string) => {
    const replacement = resolveRemote(target);
    return replacement === null ? whole : replacement;
  });
  // 图片语法
  body = body.replace(IMAGE_RE, (whole, _alt: string, target: string) => {
    const replacement = resolveRemote(target);
    return replacement === null ? whole : replacement;
  });
  // 链接语法（assets 资源链接；siyuan:// 块引用单独处理）
  body = body.replace(LINK_RE, (whole, alt: string, target: string) => {
    if (target.startsWith('siyuan://')) {
      // 块引用/嵌入：保留锚文本为可读文本，标 lossy（设计 1.10）
      lossy = true;
      const text = alt.trim().length > 0 ? alt : `块引用 ${target}`;
      issues.push(`含思源块引用，已按可读文本保留：${target}`);
      return text;
    }
    const replacement = resolveRemote(target);
    return replacement === null ? whole : replacement;
  });

  if (lossy) issues.unshift('含思源专有形态（块引用/嵌入等），已按可读文本保留，内容可能不完整');

  return { markdown: body, issues, mediaIncomplete, lossy };
}

// ---- 文档 ID ----

/** 思源文档 ID 的随机段字符表（36 进制：0-9a-z，与内核 ID 形态一致） */
const ID_ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyz';

/**
 * 生成思源文档 ID（`yyyyMMddHHmmss-xxxxxxx`，本机时间 14 位 + 7 位随机；S9 的 ID 形态校验同源）。
 *
 * entropy 为调用方提供的随机串（如 crypto.randomUUID()）：给出时按确定性方式派生 7 个字符
 * ——同一时刻 + 同一 entropy 得到同一 ID，供幂等重试（1.8「中断后重试用同一 ID」）与测试使用；
 * 省略时用 Math.random。引擎在创建前先把 ID 写入记录（state=creating），中断后重读记录复用，
 * 因此幂等性由记录保证，不依赖本函数的确定性。
 */
export function newDocId(now: Date, entropy?: string): string {
  const pad = (n: number): string => String(n).padStart(2, '0');
  const stamp =
    `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}` +
    `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const chars: string[] = [];
  if (entropy !== undefined && entropy.length > 0) {
    // djb2 派生：确定性挑 7 个字符
    let h = 5381;
    for (let i = 0; i < entropy.length; i++) {
      h = ((h << 5) + h + entropy.charCodeAt(i)) >>> 0;
    }
    for (let i = 0; i < 7; i++) {
      h = ((h << 5) + h + i) >>> 0;
      chars.push(ID_ALPHABET[h % ID_ALPHABET.length]);
    }
  } else {
    for (let i = 0; i < 7; i++) {
      chars.push(ID_ALPHABET[Math.floor(Math.random() * ID_ALPHABET.length)]);
    }
  }
  return `${stamp}-${chars.join('')}`;
}