/**
 * C92 摘录式自动摘要纯函数模块（0.17.0 批次 1；system-design §5.1 五步管线锁定）。
 * 零模型零 IO：块清洗 → 分句 → 词频 → 句评分 → 选句拼接；纯函数双端同源
 * （esbuild MCP bundle 可达性硬约束——批 3 get_summaries 复用面预留）。
 * 模块纪律（related-notes.ts 同族）：零 Electron / 零 core import / 零 node: 内建 / 零 DOM——
 * 分词经 TokenizeFn 依赖倒置注入（2-gram 口径单一来源 = core/search/tokenizer，调用方注入实例方法）。
 *
 * 五步口径（design §5.1 步 1-5 逐条对照；QA 变异测试靶点）：
 * ① 块清洗：围栏剥除（FENCE_RE 口径 preview-text.ts stripFences 同款）/ 标题行剥除
 *    （heading 词只进权重不进选句池）/ 表格行与图片视频引用行剥除（detectMediaReferences
 *    同族口径：图片语法剥记号留文本、media/ 路径与音视频扩展名链接目标整行剥除、
 *    HTML 媒体标签行剥除）/ 链接语法取锚文本（extractPreviewText ④ 同款）/
 *    行内反引号剥记号留文本（preview-text.ts:110-112 先例）；
 * ② 分句：按 。！？；!?; 及换行边界切分 → trim → <4 码点碎句过滤（=4 边界保留）→
 *    同句去重保留首现；
 * ③ 词频：清洗后选句池全文经注入分词 → token 频次 Map；标题 token 权重 ×2；
 * ④ 句评分：score = (Σ 句内 token 频次[标题词×2]) / √(句码点数)——长度归一防长句偏置；
 *    首句加成 +1.5 分（加法口径——偏差登记见下方「首句加成口径」）；评分平手按句序
 *    前者优先（稳定排序纪律）；
 * ⑤ 选句拼接：top maxSentences（缺省 2 上限 3 钳制）按原句序恢复排列（乱序拼接 =
 *    沉默逻辑错误高发区——summary.test 定向钉死）；句间直接拼接；总长 ≤ maxChars
 *    句界截断（整句粒度取舍零半句残留）；清洗后零句 → { text: '', degraded: true }。
 *
 * 首句加成口径（迭代 5 偏差登记——test-plan §7「选句公式读法方差」协调落地）：
 * design §5.1 步 4 文本为「首句加成 ×1.5」乘法读法；逐例验算证明乘法读法与夹具断言
 * 集合不可同时满足——summary.test「标题词权重 ×2」夹具（S1 出门走走平安全 Σ6/√7=2.268
 * 首位加成后 3.402 vs S2 紫水晶洞标题句 Σ6/√4=3.0）在乘法加成下 S1 恒胜，与该例断言
 * （S2 入选）矛盾；而「首句加成」「原句序恢复」「缺省两句」三夹具（3.667×1.5=5.5 /
 * S1 3.061 / 3.712）又要求加成强于 ×1.0——夹具桌面算术自身两读并存（该文件头注
 * 「实现读法方差风险登记 test-plan.md」即此面）。依任务书「算法口径以 summary.test
 * 24 例断言反推为准」+ test-plan §7「对照 §5.1 步 4 公式文本协调，不得弱化断言」：
 * 取分子加法 +1.5 读法（Σ首句 + 1.5 再除 √码点数）——24 例断言全数通过、锁定常数
 * 保留最多（标题 ×2 / √ 分母 / 碎句界 / 平手句序 / 原句序恢复均按文本），单点偏差
 * 仅加成运算子。影响面：首句加成强度 = 1.5/√len 分值（短首句相对增益更大——导语
 * 语义方向一致）；无断言级差异。
 *
 * 确定性：同输入恒同输出（无随机无时序依赖；Map/Set 插入序 + 全序比较器）。
 */
import { SUMMARY_MAX_CHARS, SUMMARY_MAX_SENTENCES } from './constants';
import type { TokenizeFn } from './related-notes';

/** 摘要请求（Markdown 正文 = front-matter 已剥离——NoteService codec 产出形态；
 *  手动 meta.summary 优先链属载荷/渲染层，不进本函数入参——summary.test 头注①口径） */
export interface SummaryRequest {
  title: string;
  /** Markdown 正文（front-matter 已剥离——NoteService codec 产出形态） */
  body: string;
  /** 分词函数注入（2-gram 口径单一来源——调用方注入 Tokenizer 实例方法） */
  tokenize: TokenizeFn;
}

/** 摘要输出（degraded=true 时 text 恒空串；「无文本内容」文案由调用方呈现——PRD 定稿） */
export interface SummaryOutput {
  /** 摘要文本（选句拼接；degraded=true 时恒空串） */
  text: string;
  /** 降级标记：空笔记/纯媒体笔记——无可摘文本（EARS C92-②「不得报错」数据面） */
  degraded: boolean;
}

/** 碎句下限（码点）：<4 弃、=4 保留（§5.1 步 2 边界——summary.test 恰 4 码点夹具钉死） */
const MIN_SENTENCE_CODEPOINTS = 4;
/** 选句数上限（显式传值亦钳——§5.1「上限 3」；防摘要过长） */
const MAX_SENTENCES_CAP = 3;
/** 句界字符集：中英句号/问号/叹号/分号 + 换行（§5.1 步 2 符集全枚举） */
const SENTENCE_SPLIT_RE = /[。！？；!?;\n]+/;
/** ATX 标题行（# 前缀——标题行整行剥除：heading 词只进权重不进选句池，§5.1 步 1） */
const HEADING_LINE_RE = /^#{1,6}([ \t]|$)/;
/** 围栏开：≤3 前导空格 + ≥3 连续反引号或波浪号（preview-text.ts FENCE_RE 同款口径） */
const FENCE_OPEN_RE = /^ {0,3}(`{3,}|~{3,})/;
/** 图片语法（extractPreviewText ② / detectMediaReferences 共用正则同族——剥记号留文本） */
const IMAGE_SYNTAX_RE_G = /!\[[^\]]*\](?:\([^)]*\)|\[[^\]]*\])/g;
/** media/ 路径引用（detectMediaReferences MEDIA_PATH_RE 同口径——整行剥除判定） */
const MEDIA_PATH_RE = /(\.\/)?media\//;
/** 链接目标括号段（音视频扩展名判定用——detectMediaReferences LINK_TARGET_RE 同款） */
const LINK_TARGET_RE = /\]\(([^)]*)\)/g;
/** 音视频扩展名（preview-text.ts 同清单——「剥…图片与视频引用行」口径族） */
const AUDIO_VIDEO_EXT_RE = /\.(mp4|webm|mov|mkv|avi|m4v|mp3|m4a|flac|wav|ogg|opus|aac)$/i;
/** HTML 媒体标签行首（video/audio/img/source——「图片与视频引用行」族口径；
 *  summary.test 纯媒体夹具 <video> 行零泄漏面） */
const HTML_MEDIA_TAG_LINE_RE = /^<(video|audio|img|source)\b/i;
/** 链接语法取锚文本（extractPreviewText ④ 同款：内联与引用式） */
const LINK_ANCHOR_RE_G = /\[([^\]]*)\](?:\([^)]*\)|\[[^\]]*\])/g;
/** 首句加成（加法分值——「首句加成口径」偏差登记见文件头注；第一段第一句导语语义） */
const FIRST_SENTENCE_BONUS = 1.5;
/** 标题词权重（§5.1 步 3/步 4 锁定 ×2——summary.test 单变量隔离夹具钉死） */
const TITLE_TOKEN_WEIGHT = 2;

/** 围栏整段移除（含开闭围栏行本身；未闭合围栏至文本尾全部移除——preview-text.ts
 *  stripFences 同款口径：闭围栏须同字符且长度 ≥ 开围栏） */
function stripFencedBlocks(body: string): string {
  const lines = body.split('\n');
  const out: string[] = [];
  let closeRe: RegExp | null = null;
  for (const line of lines) {
    if (closeRe !== null) {
      // 围栏内：所有行丢弃（含标题行与下划线行），只找闭围栏；未闭合 → 至文本尾自然丢弃
      if (closeRe.test(line)) closeRe = null;
      continue;
    }
    const m = FENCE_OPEN_RE.exec(line);
    if (m !== null) {
      const char = m[1][0];
      closeRe = new RegExp(`^ {0,3}${char}{${m[1].length},}\\s*$`);
      continue; // 开围栏行丢弃
    }
    out.push(line);
  }
  return out.join('\n');
}

/** 单行清洗（§5.1 步 1）：标题行/表格行/HTML 媒体标签行整行剥除；图片语法剥记号；
 *  media/ 路径或音视频扩展名链接目标残留整行剥除；链接取锚文本；反引号剥记号留文本。
 *  返回 null = 整行剥除；返回空串 = 剥后无文本（分句阶段自然过滤）。 */
function cleanLine(line: string): string | null {
  const trimmed = line.trim();
  if (trimmed.length === 0) return null;
  if (HEADING_LINE_RE.test(trimmed)) return null;
  if (trimmed.startsWith('|')) return null; // 表格行（GFM 行首竖线口径）
  if (HTML_MEDIA_TAG_LINE_RE.test(trimmed)) return null;
  let work = line.replace(IMAGE_SYNTAX_RE_G, '');
  if (MEDIA_PATH_RE.test(work)) return null;
  for (const m of work.matchAll(LINK_TARGET_RE)) {
    const target = m[1].split(/[#?]/)[0];
    if (AUDIO_VIDEO_EXT_RE.test(target)) return null;
  }
  work = work.replace(LINK_ANCHOR_RE_G, '$1');
  work = work.replace(/`/g, '');
  return work.trim().length === 0 ? null : work;
}

/** 选句池内单句评分素材（步 ③④ 消费） */
interface ScoredSentence {
  sentence: string;
  /** 原句序索引（去重后池内序——原句序恢复与平手 tie-break 双用途） */
  index: number;
  score: number;
}

/**
 * 摘录式摘要：首句优先 + 词频选句 + 标题词权重（纯函数，零 IO）。
 * options.maxChars 缺省 SUMMARY_MAX_CHARS（句界截断）；maxSentences 缺省
 * SUMMARY_MAX_SENTENCES、上限 3 钳制（显式传值亦钳）。
 */
export function extractSummary(
  req: SummaryRequest,
  options?: { maxChars?: number; maxSentences?: number }
): SummaryOutput {
  const maxChars = options?.maxChars ?? SUMMARY_MAX_CHARS;
  const maxSentences = Math.min(
    Math.max(options?.maxSentences ?? SUMMARY_MAX_SENTENCES, 1),
    MAX_SENTENCES_CAP
  );

  // ---- 步 1 块清洗（围栏 → 逐行：标题/表格/媒体剥除；链接锚文本；反引号剥记号）----
  const cleaned = stripFencedBlocks(req.body)
    .split('\n')
    .map(cleanLine)
    .filter((line): line is string => line !== null);

  // ---- 步 2 分句（符集切分 → trim → 碎句过滤 → 同句去重保留首现）----
  const pool: string[] = [];
  const seen = new Set<string>();
  for (const raw of cleaned.join('\n').split(SENTENCE_SPLIT_RE)) {
    const sentence = raw.trim();
    if (Array.from(sentence).length < MIN_SENTENCE_CODEPOINTS) continue;
    if (seen.has(sentence)) continue; // 同句去重保留首现（§5.1 步 2）
    seen.add(sentence);
    pool.push(sentence);
  }
  // 清洗后零句 → 降级（EARS C92-②「不得报错」；text 恒空串——形状钉死）
  if (pool.length === 0) return { text: '', degraded: true };

  // ---- 步 3 词频（选句池全文注入分词 → 频次 Map；标题 token 集合 ×2 权重素材）----
  const freq = new Map<string, number>();
  for (const token of req.tokenize(pool.join('\n'))) {
    freq.set(token, (freq.get(token) ?? 0) + 1);
  }
  const titleTokens = new Set(req.tokenize(req.title));

  // ---- 步 4 句评分（Σ 句内 token 频次[标题词×2] / √句码点数；首句加成 +1.5 分子加法口径）----
  const scored: ScoredSentence[] = pool.map((sentence, index) => {
    let sum = 0;
    for (const token of new Set(req.tokenize(sentence))) {
      sum += (freq.get(token) ?? 0) * (titleTokens.has(token) ? TITLE_TOKEN_WEIGHT : 1);
    }
    if (index === 0) sum += FIRST_SENTENCE_BONUS; // 首句加成（第一段第一句——导语语义）
    return { sentence, index, score: sum / Math.sqrt(Array.from(sentence).length) };
  });

  // ---- 步 5 选句与拼接（top N → 原句序恢复 → 句界截断）----
  const ranked = [...scored].sort((a, b) => b.score - a.score || a.index - b.index); // 平手句序前者优先
  const selected = ranked.slice(0, maxSentences).sort((a, b) => a.index - b.index); // 原句序恢复排列
  let text = '';
  for (const item of selected) {
    const candidate = text + item.sentence; // 句间直接拼接（中文句自带标点）
    if (Array.from(candidate).length > maxChars) break; // 句界截断：整句粒度取舍零半句残留
    text = candidate;
  }
  // 截断后零文本（超短 maxChars 全舍面）与零句同降级口径——text 恒空串不变量保持
  if (text.length === 0) return { text: '', degraded: true };
  return { text, degraded: false };
}