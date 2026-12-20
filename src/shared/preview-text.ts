/**
 * C31 悬浮预览摘要纯函数模块（批次 2 T04，设计 1.7.1）：零依赖、零 DOM、零 IPC——
 * node 环境直接单测。数据源 = 内存 Note.body（列表数据已含全文，零 IPC 读文件）；
 * 纯文本摘要不加载媒体（无 kbmedia:// 请求、无 img/video/audio 渲染）。
 *
 * 常量单一来源（共享约定 §8）：HOVER_DELAY_MS / PREVIEW_MAX_CHARS / PREVIEW_EMPTY_TEXT。
 * 剥离管线顺序固定（单测逐项钉死）：代码围栏 → 图片 → HTML 标签 → 链接（保留锚文本）
 * → 块记号/强调记号/表格竖线 → 空白折叠 → 码点级截断。
 */

/** 悬停延迟（PRD ~400ms 口径常量；ItemList 计时器消费） */
export const HOVER_DELAY_MS = 400;
/** 摘要截断长度（码点级；超长加「…」） */
export const PREVIEW_MAX_CHARS = 200;
/** 空摘要文案（提取返回空串时组件层显示） */
export const PREVIEW_EMPTY_TEXT = '暂无正文预览';

/** 代码围栏开：≤3 前导空格 + ≥3 个连续 ` 或 ~ */
const FENCE_RE = /^ {0,3}(`{3,}|~{3,})/;

/** 图片语法（剥离管线②与媒体检测共用——口径单一来源） */
const IMAGE_SYNTAX_RE_G = /!\[[^\]]*\](?:\([^)]*\)|\[[^\]]*\])/g;
const IMAGE_SYNTAX_RE = /!\[[^\]]*\](?:\([^)]*\)|\[[^\]]*\])/;

/** media/ 路径引用（含 ./ 前缀形态；存储体检 MEDIA_REF_PATTERN 同口径的宽松判定） */
const MEDIA_PATH_RE = /(\.\/)?media\//;

/** 链接/引用目标括号段（媒体扩展名判定用） */
const LINK_TARGET_RE = /\]\(([^)]*)\)/g;

/** 音视频扩展名（与 api/kb.ts 的 VIDEO_EXTENSIONS/AUDIO_EXTENSIONS 同清单——lib 层零依赖原则本地登记） */
const AUDIO_VIDEO_EXT_RE = /\.(mp4|webm|mov|mkv|avi|m4v|mp3|m4a|flac|wav|ogg|opus|aac)$/i;

/**
 * 代码围栏整段移除（含开闭围栏行本身）；未闭合围栏至文档尾全部移除。
 * 闭围栏须同字符且长度 ≥ 开围栏（与 headings.ts 提取器同口径）。
 */
function stripFences(body: string): string {
  const lines = body.split('\n');
  const out: string[] = [];
  let closeRe: RegExp | null = null;
  for (const line of lines) {
    if (closeRe !== null) {
      // 围栏内：所有行丢弃（含 # 行与下划线行），只找闭围栏；未闭合 → 至文档尾自然丢弃
      if (closeRe.test(line)) closeRe = null;
      continue;
    }
    const m = FENCE_RE.exec(line);
    if (m !== null) {
      const char = m[1][0];
      closeRe = new RegExp(`^ {0,3}${char}{${m[1].length},}\\s*$`);
      continue; // 开围栏行丢弃
    }
    out.push(line);
  }
  return out.join('\n');
}

/** 行首块记号剥离（循环至稳定：处理引用套标题、列表套引用等组合前缀） */
function stripBlockMarkers(line: string): string {
  let out = line;
  let prev = '';
  while (out !== prev) {
    prev = out;
    // 标题记号：行首 ≤3 空格 + # 串（后随空白或行尾，ATX 同口径；'#hashtag' 类字面保留）
    out = out.replace(/^ {0,3}#{1,6}(?=[ \t]|$)[ \t]*/, '');
    // 引用记号：行首 >（允许多级嵌套）
    out = out.replace(/^( {0,3}>[ \t]?)+/, '');
    // 列表记号：行首 - / * / + / 数字点（单次剥离，循环覆盖嵌套）
    out = out.replace(/^ {0,3}([-*+]|\d{1,9}[.)])[ \t]+/, '');
  }
  return out;
}

/**
 * 强调记号成对剥离（**粗** / __下__ / ~~删~~ / *斜* / _斜_）。
 * 下划线族带词边界 lookaround——词内 _（如 snake_case）在 CommonMark 下不构成强调，
 * 保留原文与渲染一致；星号族与删除线允许词内成对（与 CommonMark/GFM 渲染口径一致）。
 */
function stripEmphasis(text: string): string {
  let out = text;
  // 两遍：处理 **a *b* c** 类简单嵌套（外层先剥、内层次遍）
  for (let pass = 0; pass < 2; pass++) {
    out = out.replace(/\*\*([^*]+)\*\*/g, '$1');
    out = out.replace(/~~([^~]+)~~/g, '$1');
    out = out.replace(/\*([^*\n]+)\*/g, '$1');
    out = out.replace(/(?<!\w)__([^_]+)__(?!\w)/g, '$1');
    out = out.replace(/(?<!\w)_([^_\n]+)_(?!\w)/g, '$1');
  }
  return out;
}

/**
 * 从 Markdown 正文提取纯文本摘要（剥离管线顺序固定，设计 1.7.1）：
 * ① 代码围栏整段移除（含未闭合至文档尾）→ ② 图片语法整段移除（含媒体相对路径引用，
 * 零媒体请求口径自然达成）→ ③ HTML 标签移除（含 <url> 自动链接，防 rehypeRaw 内容泄漏标签文本）
 * → ④ 链接语法保留锚文本 → ⑤ 标题/引用/列表记号、强调记号成对剥离、表格竖线换空格
 * → ⑥ 折叠连续空白为单空格、trim → ⑦ 码点级截断（Array.from 防代理对切断中文/emoji，
 * fuzzy.ts 先例），超长加「…」。返回空串 → 组件层显示 PREVIEW_EMPTY_TEXT。
 */
export function extractPreviewText(body: string, maxChars = PREVIEW_MAX_CHARS): string {
  // ① 代码围栏
  let text = stripFences(body);
  // ② 图片语法整段弃（含媒体相对路径引用；与 detectMediaReferences 共用正则——口径单一来源）
  text = text.replace(IMAGE_SYNTAX_RE_G, '');
  // ③ HTML 标签（含自动链接 <url>）
  text = text.replace(/<[^>]+>/g, '');
  // ④ 链接保留锚文本（内联与引用式）
  text = text.replace(/\[([^\]]*)\](?:\([^)]*\)|\[[^\]]*\])/g, '$1');
  // ⑤ 行内代码反引号（与 headings.ts 同口径；设计 ⑤ 枚举未列此项，按任务口径
  //    「剥离 Markdown 语法取纯文本摘要」实施——预览卡不留反引号残渣，偏差已记录）
  text = text.replace(/`/g, '');
  // ⑤ 块记号（逐行）+ 强调记号（成对）+ 表格竖线（换空格）
  text = text
    .split('\n')
    .map((line) => stripBlockMarkers(line))
    .join('\n');
  text = stripEmphasis(text).replace(/\|/g, ' ');
  // ⑥ 折叠连续空白为单空格 + trim
  text = text.replace(/\s+/g, ' ').trim();
  // ⑦ 码点级截断（防代理对切断中文/emoji）
  const chars = Array.from(text);
  if (chars.length > maxChars) return `${chars.slice(0, maxChars).join('')}…`;
  return text;
}
/**
 * 媒体引用检测（0.10.0 批次 3 C28，设计 1.8.1）：图片语法 / media/ 路径引用 /
 * 音视频扩展名链接目标——复用本模块既有剥离正则集（口径单一来源）。
 * 代码围栏内先剥离（stripFences 同款口径）：代码示例中的媒体语法不算真实媒体引用。
 * C28 组合过滤的媒体三态判定消费；单测增量落 preview-text.test.ts。
 */
export function detectMediaReferences(body: string): boolean {
  const text = stripFences(body);
  if (IMAGE_SYNTAX_RE.test(text)) return true;
  if (MEDIA_PATH_RE.test(text)) return true;
  for (const m of text.matchAll(LINK_TARGET_RE)) {
    // 目标去 hash/query 后按扩展名判定（与 kb.ts isVideoRelPath/isAudioRelPath 同清单）
    const target = m[1].split(/[#?]/)[0];
    if (AUDIO_VIDEO_EXT_RE.test(target)) return true;
  }
  return false;
}
