/**
 * C31 悬浮预览摘要纯函数模块（批次 2 T04，设计 1.7.1）：零依赖、零 DOM、零 IPC——
 * node 环境直接单测。数据源 = 内存 Note.body（列表数据已含全文，零 IPC 读文件）；
 * 纯文本摘要不加载媒体（无 kbmedia:// 请求、无 img/video/audio 渲染）。
 *
 * 常量单一来源（共享约定 §8）：HOVER_DELAY_MS / PREVIEW_MAX_CHARS / PREVIEW_EMPTY_TEXT。
 * 剥离管线顺序固定（单测逐项钉死）：代码围栏 → 图片 → HTML 标签 → 链接（保留锚文本）
 * → 块记号/强调记号/表格竖线 → 空白折叠 → 码点级截断。
 *
 * 0.18.0 批 2 iter-2 增量（C84 数据库视图，system-design §2.1/§7.2 只增登记）：countMediaReferences
 * 媒体引用计数（见文末 C84 分区）——constants 内部 import（VIDEO_EXTS/AUDIO_EXTS 单一来源复用；
 * shared/search-syntax.ts → ./constants 同族先例：零外部依赖/零 DOM/零 IPC 三零口径不变）。
 * 0.19.0 批 3 iter-3g 增量（治理搭载 C-17 snippet 去记号，system-design §6.2）：stripSnippetMarks——
 * extractPreviewText 同族词族清洗口径子集（四记号族；见文末 iter-3g 分区）；链接/行内代码正则提为
 * 文件级共享常量（单一口径纪律——函数本体逻辑零改动，21 例基线自证）。
 * 0.20.0 批 4 iter-5g 收敛轮增量（P2-4 治理）：stripSnippetMarks heading 记号族扩展（第五族——
 * HEADING_RE 提为文件级共享常量，源文逐字同；见文末 iter-3g 分区 stripSnippetMarks 注记）。
 */
import { AUDIO_EXTS, VIDEO_EXTS } from './constants';

/** 悬停延迟（PRD ~400ms 口径常量；ItemList 计时器消费） */
export const HOVER_DELAY_MS = 400;
/** 摘要截断长度（码点级；超长加「…」） */
export const PREVIEW_MAX_CHARS = 200;
/** 空摘要文案（提取返回空串时组件层显示） */
export const PREVIEW_EMPTY_TEXT = '暂无正文预览';

/** 代码围栏开：≤3 前导空格 + ≥3 个连续 ` 或 ~ */
const FENCE_RE = /^ {0,3}(`{3,}|~{3,})/;

/** 标题记号：行首 ≤3 空格 + # 串后随空白或行尾（ATX 同口径；'#hashtag' 类字面保留——stripBlockMarkers
 * 标题行与 stripSnippetMarks 族⑤共用；0.20.0 批 4 iter-5g 收敛轮 P2-4 自函数内联正则提升，源文逐字同——单一口径纪律） */
const HEADING_RE = /^ {0,3}#{1,6}(?=[ \t]|$)[ \t]*/;

/** 图片语法（剥离管线②与媒体检测共用——口径单一来源） */
const IMAGE_SYNTAX_RE_G = /!\[[^\]]*\](?:\([^)]*\)|\[[^\]]*\])/g;
const IMAGE_SYNTAX_RE = /!\[[^\]]*\](?:\([^)]*\)|\[[^\]]*\])/;

/** 链接语法（内联与引用式——extractPreviewText 步④与 stripSnippetMarks 族①共用；iter-3g 自函数内联正则提升，源文逐字同——单一口径纪律） */
const LINK_SYNTAX_RE_G = /\[([^\]]*)\](?:\([^)]*\)|\[[^\]]*\])/g;

/** 行内代码反引号（extractPreviewText 步⑤与 stripSnippetMarks 族②共用——headings.ts 同口径；iter-3g 自函数内联正则提升，源文逐字同） */
const INLINE_CODE_RE = /`/g;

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
    // 标题记号：行首 ≤3 空格 + # 串（后随空白或行尾，ATX 同口径；'#hashtag' 类字面保留——HEADING_RE 共享常量）
    out = out.replace(HEADING_RE, '');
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
  // ④ 链接保留锚文本（内联与引用式；正则 iter-3g 提升为共享常量 LINK_SYNTAX_RE_G——源文逐字同，逻辑零改动）
  text = text.replace(LINK_SYNTAX_RE_G, '$1');
  // ⑤ 行内代码反引号（与 headings.ts 同口径；设计 ⑤ 枚举未列此项，按任务口径
  //    「剥离 Markdown 语法取纯文本摘要」实施——预览卡不留反引号残渣，偏差已记录）
  text = text.replace(INLINE_CODE_RE, '');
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

// ---- C84 数据库轻量视图 · 媒体引用计数（0.18.0 批 2 iter-2；system-design §2.1/§7.2 只增登记）----
// detectMediaReferences 布尔 API 零变更（C28 媒体三态判定消费面 advanced-filter 零回归——上方函数体
// 零 diff）；本节为同源派生计数。引用枚举三形态 = extractLocalMediaRefs 同族口径（core/siyuan/
// siyuan-convert.ts 族源：图片语法/链接语法/HTML src——database-view.test 夹具披露面）；外链零计数
// （isExternalUrl 同族）；本地判定 = media/ 目录前缀或裸音视频扩展名（constants VIDEO_EXTS/AUDIO_EXTS
// 同源复用——架构 §2.1 verbatim 面；图片裸扩展名无常量清单位，应用内媒体命名均带 media/ 前缀，
// 裸图片形态属边缘登记 ITERATION-NOTES）；围栏剥离同纪律（代码示例中媒体语法不算真实引用——
// detectMediaReferences 同款口径）；计数口径 = 出现次数（展示语义「N 项」；去重口径属上传场景
// P0-18，test-plan §7.2 待定项 6 登记族——本函数不做去重）。

/** 图片语法（目标捕获组 2——extractLocalMediaRefs IMAGE_RE 同族形态；与链接语法 (?<!!) 互斥零双计） */
const COUNT_IMAGE_RE = /!\[([^\]]*)\]\(([^()\s]+)(?:\s+"[^"]*")?\)/g;
/** 链接语法（图片前缀排除——COUNT_IMAGE_RE 互斥同族；目标捕获组 2） */
const COUNT_LINK_RE = /(?<!!)\[([^\]]*)\]\(([^()\s]+)(?:\s+"[^"]*")?\)/g;
/** HTML src 属性（video/audio/img/iframe/source——extractLocalMediaRefs HTML_SRC_RE 同族形态面） */
const COUNT_HTML_SRC_RE = /<(video|audio|img|iframe|source)\b[^>]*?\bsrc\s*=\s*"([^"]+)"/gi;

/** 路径 basename 小写扩展名（含点；无扩展名空串——siyuan-convert extOf 同族形态） */
function mediaExtOf(target: string): string {
  const base = target.replace(/\\/g, '/').split(/[\\/]/).pop() ?? '';
  const dot = base.lastIndexOf('.');
  return dot < 0 ? '' : base.slice(dot).toLowerCase();
}

/** 是否外部 URL（协议前缀绝对 URL / 页内锚点——siyuan-convert isExternalUrl 同族口径） */
function isExternalMediaTarget(target: string): boolean {
  return /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(target) || target.startsWith('#');
}

/** 是否本地媒体路径（media/ 目录前缀或裸音视频扩展名——extractLocalMediaRefs isLocalMediaPath 同族口径） */
function isLocalMediaTarget(target: string): boolean {
  const norm = target.replace(/\\/g, '/').replace(/^\.\//, '').replace(/^\//, '');
  if (norm.startsWith('media/')) return true;
  const ext = mediaExtOf(norm);
  return VIDEO_EXTS.has(ext) || AUDIO_EXTS.has(ext);
}

/**
 * 媒体引用计数（C84 数据库视图媒体列数据源；system-design §2.1——total = images+videos+audios）。
 * 口径链：stripFences 同纪律 → 三形态目标枚举（图片语法/链接语法/HTML src）→ hash/query 剥离
 * （detectMediaReferences 同纪律）→ 外链排除 → 本地判定 → 扩展名归类（音视频走 constants 白名单；
 * 其余按图片兜底——extractLocalMediaRefs「未知扩展名本地文件按图片处理」同族口径）。
 * 消费面：renderer/lib/database-view countMediaRefs（表格媒体列「N 项」/零「—」）。
 */
export function countMediaReferences(body: string): { images: number; videos: number; audios: number } {
  const text = stripFences(body);
  let images = 0;
  let videos = 0;
  let audios = 0;
  const collect = (target: string): void => {
    const cleaned = target.split(/[#?]/)[0];
    if (isExternalMediaTarget(cleaned)) return;
    if (!isLocalMediaTarget(cleaned)) return;
    const ext = mediaExtOf(cleaned);
    if (VIDEO_EXTS.has(ext)) videos += 1;
    else if (AUDIO_EXTS.has(ext)) audios += 1;
    else images += 1; // 兜底：未知扩展名本地媒体文件按图片处理（族源同口径）
  };
  for (const m of text.matchAll(COUNT_IMAGE_RE)) collect(m[2]);
  for (const m of text.matchAll(COUNT_LINK_RE)) collect(m[2]);
  for (const m of text.matchAll(COUNT_HTML_SRC_RE)) collect(m[2]);
  return { images, videos, audios };
}

// ---- 批 3 iter-3g 治理搭载 · C-17 snippet 去记号（0.19.0；system-design §6.2——双源漂移治理同族搭载） ----
// 消费点 = ItemList 搜索行渲染层（搜索命中行 raw snippet 记号泄漏面——剥离后传 Highlighted，高亮查询词口径不变）；
// 索引层零触碰红线：search/index.ts buildSnippet 零改动（热路径纪律）——MCP search_knowledge snippet 输出零变化契约面。
// 词族范围登记：SearchBar/advanced-filter/summary-view 词族不在本轮范围（披露——任务书纪律不扩大）。

/**
 * snippet 去记号纯函数（C-17——ItemList 搜索行渲染层消费：snippet 显示前剥离 Markdown 记号）：
 * extractPreviewText 同族词族清洗口径子集——五记号族 = ①链接语法取锚文本 / ②行内代码剥记号留文本 /
 * ③强调剥记号留文本 / ④图片语法剥记号 / ⑤标题语法剥记号留文本（⑤ = 0.20.0 批 4 iter-5g 收敛轮
 * P2-4 扩展——rig-0.19.0 登记 snippet 起首标题行 '#' heading 记号残留；块级 '#' 族单行面：
 * buildSnippet 空白折叠单行产物 ^ 锚 = snippet 起首；批 4 DESIGN §7.2 P2-4 渲染层治理扩展口径
 * endorse）。执行序承接 extractPreviewText 相对序 = 图片→链接→行内代码→标题→强调（图片先于链接
 * 为序必需：'![alt](u)' 形态链接族先行将耗 '[alt](u)' 留 '!' 残渣——桌面推演 b3i3g 序 e1/e2 实证；
 * 标题先于强调 = '**#** title' 形态字面 '#' 保留——extractPreviewText 块记号先于强调相对序承接）。
 * 正则/函数全部复用文件内既有（IMAGE_SYNTAX_RE_G/stripEmphasis/LINK_SYNTAX_RE_G/INLINE_CODE_RE/
 * HEADING_RE——单一口径纪律零第二份）。口径差登记（子集非全管线理由）：无围栏/无 HTML 标签/
 * 无引用列表记号/无空白折叠/无截断——snippet = search/index.ts buildSnippet ±60 字符单行面产物。
 */
export function stripSnippetMarks(text: string): string {
  let out = text.replace(IMAGE_SYNTAX_RE_G, ''); // 图片语法整段剥（与 extractPreviewText 步②同正则——族④）
  out = out.replace(LINK_SYNTAX_RE_G, '$1'); // 链接语法取锚文本（与步④同正则——族①）
  out = out.replace(INLINE_CODE_RE, ''); // 行内代码剥记号留文本（与步⑤同口径——族②）
  out = out.replace(HEADING_RE, ''); // 标题语法剥记号留文本（与 stripBlockMarkers 标题行同正则——族⑤，P2-4 收敛轮扩展）
  out = stripEmphasis(out); // 强调记号成对剥离（与步⑤同函数 stripEmphasis——族③）
  return out;
}
