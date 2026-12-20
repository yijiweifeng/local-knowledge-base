/**
 * C35 字数与阅读时长纯函数模块（50 迭代计划批次 1 T03，设计 1.6/D6）：零依赖、零 DOM、
 * 零 store、零 IPC——node 环境直接单测；数据源 = 内存 Note.body（C31 先例）。
 *
 * 不复用 extractPreviewText（preview-text.ts）：其剥离管线①整段移除代码围栏且截断 200 码点，
 * 与本特性「代码围栏内容保留为文本」口径直接冲突（D6 定夺）——独立管线，剥离正则集镜像
 * preview-text 同款（IMAGE_SYNTAX_RE / 链接锚文本正则；lib 层零依赖原则本地登记，先例注释同款手法）。
 *
 * 管线顺序（单测逐项钉死，D6）：
 * ① 代码围栏——围栏标记行（三反引号或 ~~~ 开闭行本身）移除，围栏内容行保留为文本
 *    （未闭合围栏内容保留至文档尾）；
 * ② 图片语法整段移除（![alt](target) 与 ![alt][ref] 两形态）；
 * ③ 链接语法 → 保留锚文本（[锚](url) → 锚）；
 * ④ 计数——CJK 字符逐字计（\p{Script=Han} 码点口径）+ 连续非 CJK 字母/数字串计 1 词
 *    （/[A-Za-z0-9]+/g）；标点/空白/符号不计（天然落入两规则之外）；
 * ⑤ minutes = chars === 0 ? 0 : ceil(chars / READING_SPEED_CPM)（OQ8 代理裁定：400 字/分向上取整）。
 * HTML 标签不剥离（PRD 口径明文仅列图片与链接两项剥离——按字面执行，UNCLEAR-11）。
 */

/** 中文阅读速度（字/分钟；OQ8 代理裁定口径常量） */
export const READING_SPEED_CPM = 400;

/** 字数统计结果（chars = CJK 逐字 + 非 CJK 词段计数；minutes = 向上取整阅读分钟） */
export interface WordCountResult {
  chars: number;
  minutes: number;
}

/** 图片语法（行内与引用式两形态；preview-text.ts IMAGE_SYNTAX_RE 同口径） */
const IMAGE_SYNTAX_RE_G = /!\[[^\]]*\](?:\([^)]*\)|\[[^\]]*\])/g;

/** 链接语法 → 锚文本保留（行内与引用式两形态；preview-text.ts 管线④同款正则） */
const LINK_SYNTAX_RE_G = /\[([^\]]*)\](?:\([^)]*\)|\[[^\]]*\])/g;

/** 代码围栏开：≤3 前导空格 + ≥3 个连续 ` 或 ~（headings.ts/preview-text.ts 同口径） */
const FENCE_RE = /^ {0,3}(`{3,}|~{3,})/;

/** CJK 字符（码点口径；\p{Script=Han} 汉字脚本——标点不在内天然不计） */
const CJK_CHAR_RE = /\p{Script=Han}/gu;

/** 连续非 CJK 字母/数字串（英数词计 1；标点/空白/符号天然落入两规则之外不计） */
const LATIN_WORD_RE = /[A-Za-z0-9]+/g;

/**
 * ① 代码围栏标记行移除（闭围栏须同字符且长度 ≥ 开围栏——headings.ts 状态机同构）：
 * 围栏内容行全部保留为文本；未闭合围栏内容保留至文档尾。
 */
function stripFenceMarkers(body: string): string {
  const lines = body.split('\n');
  const out: string[] = [];
  let closeRe: RegExp | null = null;
  for (const line of lines) {
    if (closeRe !== null) {
      // 围栏内：内容行全部保留，只找闭围栏（未闭合 → 至文档尾自然保留）
      if (closeRe.test(line)) closeRe = null;
      out.push(line);
      continue;
    }
    const m = FENCE_RE.exec(line);
    if (m !== null) {
      const char = m[1][0];
      closeRe = new RegExp(`^ {0,3}${char}{${m[1].length},}\\s*$`);
      continue; // 围栏标记行本身移除（内容行保留为文本——与 preview-text stripFences 的口径差异点）
    }
    out.push(line);
  }
  return out.join('\n');
}

/**
 * 字数统计与阅读时长（管线见模块头注；空正文 → { chars: 0, minutes: 0 }）。
 */
export function countWords(body: string): WordCountResult {
  // ① 代码围栏标记行移除（内容保留为文本）
  let text = stripFenceMarkers(body);
  // ② 图片语法整段移除（含 alt 与目标——不计任何字符）
  text = text.replace(IMAGE_SYNTAX_RE_G, '');
  // ③ 链接语法保留锚文本
  text = text.replace(LINK_SYNTAX_RE_G, '$1');
  // ④ CJK 逐字 + 非 CJK 词段计 1
  const cjk = text.match(CJK_CHAR_RE)?.length ?? 0;
  const latinWords = text.match(LATIN_WORD_RE)?.length ?? 0;
  const chars = cjk + latinWords;
  // ⑤ 阅读时长（向上取整；chars=0 → 0 分钟）
  const minutes = chars === 0 ? 0 : Math.ceil(chars / READING_SPEED_CPM);
  return { chars, minutes };
}